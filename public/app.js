import { MODELS, SAMPLERS, PRESETS, DEFAULTS, DEFAULT_NEGATIVE, LORAS, FACE_BLEND, UPSCALE_DENOISE, buildGraph, buildUpscaleGraph, randomExample } from './models.js';
import * as api from './api.js';
import { CATALOG, ATTRS, ETHNICITIES, AGES, composeFace, randomEthnicity } from './face.js';

const $ = (id) => document.getElementById(id);
const el = Object.fromEntries(['model', 'model-note', 'prompt', 'presets', 'drop', 'file', 'pick', 'drop-text', 'drop-preview', 'input-img', 'remove',
  'seed', 'new-seed', 'f-denoise', 'denoise', 'steps', 'cfg', 'sampler', 'negative', 'lora', 'f-lora-strength', 'lora-strength', 'lora2', 'f-lora2-strength', 'lora2-strength', 'face-prompt', 'face-denoise', 'face-file', 'face-pick', 'face-drop-text', 'face-preview', 'face-img', 'face-remove', 'mask-toggle', 'mask-box', 'mask-img', 'mask-canvas', 'mask-size', 'mask-clear', 'mask-state', 'go', 'cancel', 'bar', 'state', 'empty', 'current', 'out',
  'metrics', 'continue', 'upscale', 'download', 'history', 'chips', 'adjust', 'example-row', 'another'].map((id) => [id, $(id)]));

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);
const state = { busy: false, image: null, results: [], shown: -1, lastModel: null };

// ---------- formulário ----------
for (const [key, m] of Object.entries(MODELS)) el.model.add(new Option(m.label, key));
SAMPLERS.forEach((s, i) => el.sampler.add(new Option(s.label, i)));
el.steps.value = DEFAULTS.steps;
el.cfg.value = DEFAULTS.cfg;
el.negative.value = DEFAULT_NEGATIVE;
el.seed.value = randomSeed();

// Exemplos de prompt. O campo vazio mostra um exemplo (placeholder) e o botão o coloca no campo na hora.
// Enquanto o texto ainda for um exemplo sem edição, o botão vira "Outro exemplo" e troca o texto a cada clique.
// Se o texto for do próprio usuário, o botão some, para nunca apagar o que ele escreveu.
let example = '';    // exemplo mostrado no placeholder
let inserted = '';   // último exemplo colocado no campo
const family = () => MODELS[el.model.value].family;
const isExample = () => inserted !== '' && el.prompt.value.trim() === inserted;

function newExample() {
  example = randomExample(family(), inserted || example);
  el.prompt.placeholder = `Ex.: ${example}`;
}
function syncExampleRow() {
  const empty = el.prompt.value.trim() === '';
  el['example-row'].hidden = !empty && !isExample();
  el.another.textContent = isExample() ? 'Outro exemplo' : 'Usar um exemplo';
}
function insertExample(text) {
  inserted = text;
  el.prompt.value = text;
  newExample();
  syncExampleRow();
}
el.another.addEventListener('click', () => {
  insertExample(isExample() ? randomExample(family(), inserted) : example);
  el.prompt.focus();
});
el.prompt.addEventListener('input', syncExampleRow);

function onModelChange() {
  const m = MODELS[el.model.value];
  el['model-note'].textContent = m.note;
  document.querySelectorAll('.sdxl-only').forEach((n) => { n.hidden = m.family !== 'sdxl'; });
  // Cada família tem as suas LoRAs; trocar de modelo volta para "nenhuma".
  for (const n of ['lora', 'lora2']) {
    el[n].replaceChildren(new Option('Nenhuma', ''));
    for (const l of LORAS[m.family] || []) el[n].add(new Option(l.label, l.file));
    onLoraChange(n);
  }
  // Um exemplo ainda não editado acompanha o idioma do modelo (português no Z-Image, inglês no SDXL).
  if (isExample()) insertExample(randomExample(family(), ''));
  else newExample();
  syncExampleRow();
}
el.model.addEventListener('change', onModelChange);

// n = 'lora' ou 'lora2': mostra o campo de peso com o peso sugerido da LoRA escolhida.
function onLoraChange(n) {
  const l = (LORAS[family()] || []).find((x) => x.file === el[n].value);
  el[`f-${n}-strength`].hidden = !l;
  if (l) el[`${n}-strength`].value = l.strength;
}
el.lora.addEventListener('change', () => onLoraChange('lora'));
el.lora2.addEventListener('change', () => onLoraChange('lora2'));
onModelChange();

for (const p of PRESETS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = p.label;
  b.addEventListener('click', () => {
    const cur = el.prompt.value.trim();
    el.prompt.value = cur ? `${cur}, ${p.text}` : p.text;
    el.prompt.focus();
    syncExampleRow();
  });
  el.presets.append(b);
}

el['new-seed'].addEventListener('click', () => { el.seed.value = randomSeed(); });

// ---------- imagem de partida ----------
// Reduz para ~1 MP com lados múltiplos de 64 (evita estourar a VRAM). Pode distorcer de leve a proporção.
async function fit(blob) {
  const bmp = await createImageBitmap(blob);
  const k = Math.sqrt(1048576 / (bmp.width * bmp.height));
  const side = (n) => Math.max(64, Math.round((n * k) / 64) * 64);
  const c = new OffscreenCanvas(side(bmp.width), side(bmp.height));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.convertToBlob({ type: 'image/png' });
}

async function setInput(blob) {
  let fitted = null;
  if (blob) {
    try {
      fitted = await fit(blob);
    } catch {
      say('Não foi possível ler essa imagem. Use um arquivo PNG, JPEG ou WebP.', true);
      return;   // mantém a imagem de partida que já estava
    }
  }
  if (state.image) URL.revokeObjectURL(state.image.url);
  if (!blob) {
    state.image = null;
  } else {
    state.image = { blob: fitted, url: URL.createObjectURL(fitted) };
    el['input-img'].src = state.image.url;
  }
  const has = Boolean(state.image);
  el['drop-text'].hidden = has;
  el['drop-preview'].hidden = !has;
  el['f-denoise'].hidden = !has;
  if (has) el.adjust?.setAttribute('open', '');
  resetMask();
}

// ---------- máscara (inpaint): pintar a área a refazer ----------
const mctx = el['mask-canvas'].getContext('2d');
function resetMask() {
  state.maskDirty = false;
  el['mask-box'].hidden = true;
  el['mask-state'].textContent = '';
  if (!state.image) return;
  el['mask-img'].src = state.image.url;
  createImageBitmap(state.image.blob).then((b) => {
    el['mask-canvas'].width = b.width;
    el['mask-canvas'].height = b.height;
    mctx.clearRect(0, 0, b.width, b.height);
  });
}
el['mask-toggle'].addEventListener('click', () => { el['mask-box'].hidden = !el['mask-box'].hidden; });
el['mask-clear'].addEventListener('click', () => {
  mctx.clearRect(0, 0, el['mask-canvas'].width, el['mask-canvas'].height);
  state.maskDirty = false;
  el['mask-state'].textContent = '';
});
let painting = null;
function paintAt(e) {
  const r = el['mask-canvas'].getBoundingClientRect();
  const k = el['mask-canvas'].width / r.width;
  const p = { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
  mctx.strokeStyle = 'rgb(255,0,0)';
  mctx.lineWidth = Number(el['mask-size'].value) * k;
  mctx.lineCap = mctx.lineJoin = 'round';
  mctx.beginPath();
  mctx.moveTo((painting || p).x, (painting || p).y);
  mctx.lineTo(p.x, p.y);
  mctx.stroke();
  painting = p;
  if (!state.maskDirty) {
    state.maskDirty = true;
    // Só a área pintada é refeita, então ela pode mudar bastante: denoise alto.
    if (Number(el.denoise.value) < 0.85) el.denoise.value = 0.9;
    el['mask-state'].textContent = `Área pintada: só ela será refeita (denoise ${el.denoise.value}).`;
  }
}
el['mask-canvas'].addEventListener('pointerdown', (e) => { el['mask-canvas'].setPointerCapture(e.pointerId); painting = null; paintAt(e); });
el['mask-canvas'].addEventListener('pointermove', (e) => { if (painting) paintAt(e); });
for (const ev of ['pointerup', 'pointercancel']) el['mask-canvas'].addEventListener(ev, () => { painting = null; });

// Máscara para o ComfyUI: branco (vermelho) onde foi pintado, preto no resto, com a borda suavizada.
function maskBlob() {
  const { width, height } = el['mask-canvas'];
  const c = new OffscreenCanvas(width, height);
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, width, height);
  g.filter = 'blur(6px)';
  g.drawImage(el['mask-canvas'], 0, 0);
  return c.convertToBlob({ type: 'image/png' });
}

el.pick.addEventListener('click', () => el.file.click());
el.file.addEventListener('change', () => { if (el.file.files[0]) setInput(el.file.files[0]); el.file.value = ''; });
el.remove.addEventListener('click', () => setInput(null));
el.drop.addEventListener('dragover', (e) => { e.preventDefault(); el.drop.classList.add('over'); });
el.drop.addEventListener('dragleave', () => el.drop.classList.remove('over'));
el.drop.addEventListener('drop', (e) => {
  e.preventDefault();
  el.drop.classList.remove('over');
  const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
  if (f) setInput(f);
});
document.addEventListener('paste', (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (f) setInput(f);
});

// ---------- rosto de referência (face swap) ----------
async function setFaceRef(blob) {
  let fitted = null;
  if (blob) {
    try { fitted = await fit(blob); } catch { say('Não foi possível ler essa imagem. Use um arquivo PNG, JPEG ou WebP.', true); return; }
  }
  if (state.faceRef) URL.revokeObjectURL(state.faceRef.url);
  state.faceRef = fitted ? { blob: fitted, url: URL.createObjectURL(fitted) } : null;
  if (state.faceRef) el['face-img'].src = state.faceRef.url;
  el['face-drop-text'].hidden = Boolean(state.faceRef);
  el['face-preview'].hidden = !state.faceRef;
}
el['face-pick'].addEventListener('click', () => el['face-file'].click());
el['face-file'].addEventListener('change', () => { if (el['face-file'].files[0]) setFaceRef(el['face-file'].files[0]); el['face-file'].value = ''; });
el['face-remove'].addEventListener('click', () => setFaceRef(null));

// ---------- geração ----------
function say(text, error = false) {
  el.state.textContent = text;
  el.state.classList.toggle('error', error);
}

function setBusy(busy) {
  state.busy = busy;
  el.go.disabled = busy;
  el.cancel.hidden = !busy;
  el.bar.hidden = !busy;
  if (!busy) el.bar.value = 0;
}

async function create() {
  if (state.busy) return;
  const prompt = el.prompt.value.trim();
  if (!prompt) return say('Escreva o que você quer ver.', true);

  const key = el.model.value;
  const model = MODELS[key];
  const mode = state.image ? (state.maskDirty ? 'inpaint' : 'img2img') : 'txt2img';
  const { sampler, scheduler } = SAMPLERS[Number(el.sampler.value)];
  // Valores fora da faixa (ou vazios) são corrigidos no próprio campo, para o usuário ver o que foi usado.
  const num = (input, { min, max, int = false, fallback }) => {
    let v = Number(input.value);
    if (input.value.trim() === '' || !Number.isFinite(v)) v = fallback;
    v = Math.min(max, Math.max(min, int ? Math.round(v) : v));
    input.value = v;
    return v;
  };
  const params = {
    prompt, negative: el.negative.value, sampler, scheduler,
    seed: num(el.seed, { min: 0, max: 2 ** 32 - 1, int: true, fallback: randomSeed() }),
    steps: num(el.steps, { min: 1, max: 100, int: true, fallback: DEFAULTS.steps }),
    cfg: num(el.cfg, { min: 1, max: 30, fallback: DEFAULTS.cfg }),
    denoise: num(el.denoise, { min: 0.05, max: 1, fallback: DEFAULTS.denoise }),
    // Retoque do rosto: só quando o campo do rosto tem texto.
    face: el['face-prompt'].value.trim()
      ? { prompt: el['face-prompt'].value.trim(), denoise: num(el['face-denoise'], { min: 0.1, max: 1, fallback: 0.8 }) }
      : null,
    // LoRAs em cadeia, na ordem dos seletores; "Nenhuma" fica de fora.
    loras: ['lora', 'lora2'].filter((n) => el[n].value)
      .map((n) => ({ file: el[n].value, strength: num(el[`${n}-strength`], { min: -100, max: 100, fallback: 1 }) })),
  };

  setBusy(true);
  try {
    let st = await api.status();
    // O servidor inicia o ComfyUI sozinho ao abrir; espera até ~90 s pela porta dele.
    for (let i = 0; !st.comfy && i < 45; i++) {
      say('Iniciando o ComfyUI...');
      await new Promise((r) => setTimeout(r, 2000));
      st = await api.status();
    }
    if (!st.comfy) throw new Error('O ComfyUI não iniciou. Confira o config.json (comfy.autostart).');
    if (st.mode !== 'image') { say('Trocando para o modo imagem...'); await api.setMode('image'); }
    if (state.image) params.image = await api.upload(state.image.blob, `localia_${Date.now()}.png`);
    if (mode === 'inpaint') params.mask = await api.upload(await maskBlob(), `localia_mascara_${Date.now()}.png`);
    if (state.faceRef) params.faceRef = await api.upload(state.faceRef.blob, `localia_rosto_${Date.now()}.png`);

    say(state.lastModel !== key ? `Carregando o modelo ${model.label}... a primeira imagem demora mais.` : 'Gerando...');
    const graph = await buildGraph(key, mode, params);
    const { blob, seconds } = await api.generate(graph, (v, max) => {
      el.bar.max = max;
      el.bar.value = v;
      say(`Gerando... passo ${v} de ${max}`);
    });
    state.lastModel = key;
    const url = URL.createObjectURL(blob);
    state.results.push({ blob, url, seconds, key, mode, params });
    show(state.results.length - 1);
    say('');
  } catch (e) {
    say(e.message, !e.cancelled);   // cancelar é uma escolha do usuário, não um erro
  } finally {
    setBusy(false);
  }
}

el.go.addEventListener('click', create);
el.prompt.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) create(); });
el.cancel.addEventListener('click', () => api.interrupt());

// ---------- resultado ----------
function show(i) {
  const r = state.results[i];
  state.shown = i;
  el.empty.hidden = true;
  el.current.hidden = false;
  el.out.src = r.url;
  el.download.href = r.url;
  const m = MODELS[r.key];
  const parts = [m.label, `${r.seconds.toFixed(1)} s`, `seed ${r.params.seed}`];
  if (m.family === 'sdxl') parts.push(`${r.params.steps} steps`, `cfg ${r.params.cfg}`, `${r.params.sampler} + ${r.params.scheduler}`);
  if (r.mode !== 'txt2img') parts.push(`${r.mode}, denoise ${r.params.denoise}`);
  if (r.params.faceRef) parts.push('face swap');
  if (r.params.face) parts.push(`rosto retocado ${r.params.faceRef ? FACE_BLEND : r.params.face.denoise}`);
  for (const l of r.params.loras || []) parts.push(`${l.file.replace(/\.safetensors$/, '')} ${l.strength}`);
  el.out.addEventListener('load', () => {
    el.metrics.textContent = [...parts, `${el.out.naturalWidth}×${el.out.naturalHeight}`].join(' · ');
  }, { once: true });
  el.go.textContent = 'Recriar imagem';
  renderHistory();
}

function renderHistory() {
  el.history.replaceChildren(...state.results.map((r, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = `Imagem ${i + 1}`;
    b.classList.toggle('on', i === state.shown);
    const img = document.createElement('img');
    img.src = r.url;
    img.alt = `Imagem ${i + 1}`;
    b.append(img);
    b.addEventListener('click', () => show(i));
    return b;
  }));
}

// Ampliar 2× a imagem mostrada: modelo de upscale + o próprio modelo refazendo os detalhes em blocos de 1024.
// Usa o prompt e o modelo da imagem original, sem LoRAs (para não acumular o efeito delas).
el.upscale.addEventListener('click', async () => {
  const r = state.results[state.shown];
  if (!r || state.busy) return;
  setBusy(true);
  try {
    let st = await api.status();
    for (let i = 0; !st.comfy && i < 45; i++) { say('Iniciando o ComfyUI...'); await new Promise((ok) => setTimeout(ok, 2000)); st = await api.status(); }
    if (!st.comfy) throw new Error('O ComfyUI não iniciou. Confira o config.json (comfy.autostart).');
    if (st.mode !== 'image') { say('Trocando para o modo imagem...'); await api.setMode('image'); }
    const params = { ...r.params, loras: [], face: null, faceRef: null, mask: null, denoise: UPSCALE_DENOISE };
    params.image = await api.upload(r.blob, `localia_ampliar_${Date.now()}.png`);
    say('Ampliando... são 4 blocos, leva uns 2 minutos.');
    const graph = await buildUpscaleGraph(r.key, params);
    const { blob, seconds } = await api.generate(graph, (v, max) => {
      el.bar.max = max;
      el.bar.value = v;
      say(`Ampliando... passo ${v} de ${max}`);
    });
    state.lastModel = r.key;
    state.results.push({ blob, url: URL.createObjectURL(blob), seconds, key: r.key, mode: 'ampliada 2×', params });
    show(state.results.length - 1);
    say('');
  } catch (e) {
    say(e.message, !e.cancelled);
  } finally {
    setBusy(false);
  }
});

el.continue.addEventListener('click', () => {
  const r = state.results[state.shown];
  if (r) setInput(r.blob);
});

// ---------- estado dos serviços ----------
async function refreshStatus() {
  const chip = (label, ok, starting = false) => {
    const s = document.createElement('span');
    s.className = `chip ${ok ? 'ok' : starting ? 'warn' : 'bad'}`;
    s.textContent = `${label}: ${ok ? 'online' : starting ? 'iniciando...' : 'offline'}`;
    if (starting && !ok) s.title = 'O ComfyUI leva de 20 s a 1 min para iniciar.';
    return s;
  };
  try {
    const s = await api.status();
    el.chips.replaceChildren(chip('ComfyUI', s.comfy, s.comfyStarting), chip('Ollama', s.ollama));
  } catch {
    el.chips.replaceChildren(chip('Servidor', false));
  }
}
refreshStatus();
setInterval(refreshStatus, 5000);

// ---------- aba Rosto (facial mode) ----------
const fm = Object.fromEntries(['tab-gen', 'tab-face', 'gen-view', 'face-view', 'fm-ethnicity', 'fm-age', 'fm-groups', 'fm-reset',
  'fm-prompt', 'fm-seed', 'fm-new-seed', 'fm-go', 'fm-to-face', 'fm-state', 'fm-current', 'fm-out', 'fm-meta', 'fm-as-ref',
  'fm-download', 'fm-cal-attr', 'fm-cal-go', 'fm-cal-stop', 'fm-grid', 'fm-history'].map((id) => [id, $(id)]));

function setTab(face) {
  fm['gen-view'].hidden = face;
  fm['face-view'].hidden = !face;
  fm['tab-gen'].classList.toggle('on', !face);
  fm['tab-face'].classList.toggle('on', face);
}
fm['tab-gen'].addEventListener('click', () => setTab(false));
fm['tab-face'].addEventListener('click', () => setTab(true));

fm['fm-ethnicity'].add(new Option('Aleatória (sorteada a cada retrato)', 'random'));
ETHNICITIES.forEach((e, i) => fm['fm-ethnicity'].add(new Option(e.label, i)));
fm['fm-ethnicity'].value = '0';
AGES.forEach((a, i) => fm['fm-age'].add(new Option(a.label, i)));
fm['fm-seed'].value = randomSeed();
fm['fm-new-seed'].addEventListener('click', () => { fm['fm-seed'].value = randomSeed(); });

const fmSelects = {};
for (const g of CATALOG) {
  const d = document.createElement('details');
  d.open = ['pose', 'expr'].includes(g.id);
  d.innerHTML = `<summary>${g.label}</summary>`;
  for (const a of g.attrs) {
    const l = document.createElement('label');
    l.className = 'fm-attr';
    l.textContent = a.weak ? `${a.label} ◦` : a.label;
    const s = document.createElement('select');
    s.add(new Option('—', ''));
    a.options.forEach((op, i) => s.add(new Option(op.label, i)));
    s.addEventListener('change', fmCompose);
    fmSelects[a.id] = s;
    l.append(s);
    d.append(l);
    fm['fm-cal-attr'].add(new Option(`${g.label}: ${a.label}`, a.id));
  }
  fm['fm-groups'].append(d);
}
fm['fm-ethnicity'].addEventListener('change', fmCompose);
fm['fm-age'].addEventListener('change', fmCompose);
fm['fm-reset'].addEventListener('click', () => { for (const s of Object.values(fmSelects)) s.value = ''; fmCompose(); });

const ETH_TOKEN = '{etnia sorteada}';
function fmSelection(over = {}) {
  const sel = { age: fm['fm-age'].value };
  for (const [id, s] of Object.entries(fmSelects)) sel[id] = s.value;
  return Object.assign(sel, over);
}
const ethText = () => (fm['fm-ethnicity'].value === 'random' ? ETH_TOKEN : ETHNICITIES[Number(fm['fm-ethnicity'].value)].text);
function fmCompose() { fm['fm-prompt'].value = composeFace(fmSelection(), ethText()).portrait; }
fmCompose();

// Etnia aleatória: o marcador do texto vira uma etnia sorteada na hora de gerar.
function resolveEthnicity(text, eth = randomEthnicity()) {
  return { text: text.split(ETH_TOKEN).join(eth.text), eth };
}

function fmSay(t, err = false) { fm['fm-state'].textContent = t; fm['fm-state'].classList.toggle('error', err); }
function fmBusy(b) {
  setBusy(b);
  fm['fm-go'].disabled = b;
  fm['fm-cal-go'].disabled = b;
  fm['fm-cal-stop'].hidden = !b;
}

// Retrato: Z-Image puro, sem LoRAs, retoque ou face swap (o rosto sai só do texto).
async function generatePortrait(prompt, seed) {
  let st = await api.status();
  for (let i = 0; !st.comfy && i < 45; i++) { fmSay('Iniciando o ComfyUI...'); await new Promise((ok) => setTimeout(ok, 2000)); st = await api.status(); }
  if (!st.comfy) throw new Error('O ComfyUI não iniciou. Confira o config.json (comfy.autostart).');
  if (st.mode !== 'image') { fmSay('Trocando para o modo imagem...'); await api.setMode('image'); }
  const graph = await buildGraph('zimage', 'txt2img', { prompt, seed, loras: [], face: null, faceRef: null });
  const r = await api.generate(graph, (v, max) => fmSay(`Gerando... passo ${v} de ${max}`));
  state.lastModel = 'zimage';
  return r;
}

// Retratos da sessão (os gerados e os da calibração), em miniaturas abaixo do retrato atual, como na aba Gerar.
const fmHistory = [];
let fmLast = null;
function fmShow(blob, meta, features) {
  const entry = { blob, url: URL.createObjectURL(blob), meta, features };
  fmHistory.push(entry);
  fmSelect(fmHistory.length - 1);
  return entry;
}
function fmSelect(i) {
  fmLast = fmHistory[i];
  fm['fm-out'].src = fmLast.url;
  fm['fm-download'].href = fmLast.url;
  fm['fm-meta'].textContent = fmLast.meta;
  fm['fm-current'].hidden = false;
  fm['fm-history'].replaceChildren(...fmHistory.map((r, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = r.meta;
    b.classList.toggle('on', k === i);
    const img = document.createElement('img');
    img.src = r.url;
    img.alt = `Retrato ${k + 1}`;
    b.append(img);
    b.addEventListener('click', () => fmSelect(k));
    return b;
  }));
}

fm['fm-go'].addEventListener('click', async () => {
  if (state.busy) return;
  const seed = Number(fm['fm-seed'].value) || randomSeed();
  fm['fm-seed'].value = seed;
  const { text, eth } = resolveEthnicity(fm['fm-prompt'].value);
  const features = resolveEthnicity(composeFace(fmSelection(), ethText()).features, eth).text;
  fmBusy(true);
  try {
    const { blob, seconds } = await generatePortrait(text, seed);
    const ethNote = fm['fm-ethnicity'].value === 'random' ? ` · etnia sorteada: ${eth.label}` : '';
    fmShow(blob, `seed ${seed} · ${seconds.toFixed(1)} s${ethNote}`, features);
    fmSay('');
  } catch (e) {
    fmSay(e.message, !e.cancelled);
  } finally {
    fmBusy(false);
  }
});

fm['fm-to-face'].addEventListener('click', () => {
  const features = fmLast?.features ?? resolveEthnicity(composeFace(fmSelection(), ethText()).features).text;
  el['face-prompt'].value = features;
  setTab(false);
  say('Traços copiados para o campo Rosto.');
});

fm['fm-as-ref'].addEventListener('click', async () => {
  if (!fmLast) return;
  await setFaceRef(fmLast.blob);
  setTab(false);
  say('Retrato carregado como rosto de referência.');
});

// Calibração: uma geração por opção do aspecto escolhido, mesma seed, mesma etnia e mesmos outros traços.
let calStop = false;
fm['fm-cal-go'].addEventListener('click', async () => {
  if (state.busy) return;
  const attr = ATTRS.find((a) => a.id === fm['fm-cal-attr'].value);
  const seed = Number(fm['fm-seed'].value) || randomSeed();
  fm['fm-seed'].value = seed;
  const eth = fm['fm-ethnicity'].value === 'random' ? randomEthnicity() : ETHNICITIES[Number(fm['fm-ethnicity'].value)];
  fm['fm-grid'].replaceChildren();
  calStop = false;
  fmBusy(true);
  try {
    for (let i = 0; i < attr.options.length && !calStop; i++) {
      const sel = fmSelection({ [attr.id]: String(i) });
      const { portrait, features } = composeFace(sel, eth.text);
      fmSay(`Calibrando ${attr.label}: ${i + 1} de ${attr.options.length} (${attr.options[i].label})...`);
      const { blob } = await generatePortrait(portrait, seed);
      const entry = fmShow(blob, `seed ${seed} · ${attr.label}: ${attr.options[i].label} · etnia: ${eth.label}`, features);
      const f = document.createElement('figure');
      const img = document.createElement('img');
      img.src = entry.url;
      const cap = document.createElement('figcaption');
      cap.textContent = attr.options[i].label;
      f.append(img, cap);
      const k = fmHistory.length - 1;
      f.addEventListener('click', () => {
        fmSelects[attr.id].value = String(i);
        fmCompose();
        fmSelect(k);
      });
      fm['fm-grid'].append(f);
    }
    fmSay(calStop ? 'Calibração interrompida.' : 'Calibração pronta. Clique numa imagem para usar essa opção.');
  } catch (e) {
    fmSay(e.message, !e.cancelled);
  } finally {
    fmBusy(false);
  }
});
fm['fm-cal-stop'].addEventListener('click', () => { calStop = true; api.interrupt(); });
