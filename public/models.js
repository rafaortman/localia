// Perfis dos modelos de imagem e montagem do grafo do ComfyUI (formato API).
// Os números dos nós vêm dos arquivos em /workflows.

export const DEFAULT_NEGATIVE = 'blurry, low quality, deformed, extra fingers, watermark, text';

export const SAMPLERS = [
  { label: 'dpmpp_2m + karras (padrão)', sampler: 'dpmpp_2m', scheduler: 'karras' },
  { label: 'euler_ancestral + normal', sampler: 'euler_ancestral', scheduler: 'normal' },
  { label: 'dpmpp_2m_sde + karras', sampler: 'dpmpp_2m_sde', scheduler: 'karras' },
];

export const MODELS = {
  zimage: {
    label: 'Z-Image Turbo (padrão)',
    family: 'zimage',
    files: { txt2img: 'zimage-txt2img', img2img: 'zimage-img2img', inpaint: 'zimage-inpaint' },
    note: 'Valores fixos do modelo: 8 steps, cfg 1 e sem prompt negativo.',
  },
  sdxl: {
    label: 'SDXL base',
    family: 'sdxl',
    ckpt: 'sd_xl_base_1.0.safetensors',
    files: { txt2img: 'txt2img', img2img: 'img2img', inpaint: 'inpaint' },
    note: 'O SDXL entende descrições (não instruções), não tem memória entre envios e funciona muito melhor em inglês.',
  },
  realvis: {
    label: 'RealVisXL V5.0 (SDXL, fotos)',
    family: 'sdxl',
    ckpt: 'RealVisXL_V5.0_fp16.safetensors',
    files: { txt2img: 'txt2img', img2img: 'img2img', inpaint: 'inpaint' },
    note: 'SDXL treinado para fotos realistas. Funciona melhor com prompts em inglês.',
  },
};

// LoRAs instaladas em models/loras, por família de modelo. strength = peso inicial sugerido.
export const LORAS = {
  zimage: [
    { file: 'fbb_zimage.safetensors', label: 'fbb (própria)', strength: 1 },
    { file: 'Z-Muscle-Slider-V2.safetensors', label: 'Muscle Slider V2', strength: 1 },
  ],
  sdxl: [
    { file: 'fbb_sdxl.safetensors', label: 'fbb (própria)', strength: 1 },
    { file: 'uberfit_lora_sdxl.safetensors', label: 'Uberfit', strength: 0.65 },
  ],
};

export const DEFAULTS = { steps: 15, cfg: 7, denoise: 0.8 };

export const PRESETS = [
  { label: 'Foto realista', text: 'photorealistic, natural light, 85mm photo, sharp focus, detailed skin texture' },
  { label: 'Cinematográfico', text: 'cinematic still, dramatic lighting, shallow depth of field, film grain, anamorphic lens' },
  { label: 'Ilustração', text: 'digital illustration, clean line art, vibrant colors, detailed, concept art' },
  { label: 'Aquarela', text: 'watercolor painting, soft pastel colors, delicate brushstrokes, paper texture' },
];

// Exemplos de prompt para o campo vazio. O SDXL responde melhor em inglês, então cada lista tem as duas versões.
const EXAMPLES = [
  ['um farol de pedra numa ilha rochosa ao amanhecer, névoa baixa sobre o mar, luz dourada, foto realista',
    'a stone lighthouse on a rocky island at dawn, low mist over the sea, golden light, photorealistic'],
  ['uma raposa-do-ártico dormindo na neve sob uma aurora boreal, cores suaves, ilustração detalhada',
    'an arctic fox sleeping in the snow under an aurora borealis, soft colors, detailed illustration'],
  ['uma biblioteca antiga com estantes altíssimas e raios de sol atravessando a poeira, atmosfera acolhedora, cinematográfico',
    'an old library with towering bookshelves and sunbeams cutting through the dust, cozy atmosphere, cinematic'],
  ['retrato de uma senhora idosa sorrindo, rugas marcadas, luz natural de janela, foto de 85 mm',
    'portrait of a smiling elderly woman, deep wrinkles, natural window light, 85mm photo'],
  ['uma rua de paralelepípedos em Lisboa depois da chuva, bondes amarelos, reflexos nas poças, fim de tarde',
    'a cobblestone street in Lisbon after the rain, yellow trams, reflections in the puddles, late afternoon'],
  ['uma cafeteria aconchegante vista de fora numa noite de inverno, janelas iluminadas, neve caindo, aquarela',
    'a cozy cafe seen from outside on a winter night, glowing windows, falling snow, watercolor'],
  ['um astronauta cultivando um jardim de girassóis num planeta vermelho, luz de pôr do sol, arte conceitual',
    'an astronaut tending a sunflower garden on a red planet, sunset light, concept art'],
  ['um violão de madeira apoiado numa parede de tijolos, luz suave da manhã, foco nítido, fotografia de produto',
    'a wooden acoustic guitar leaning against a brick wall, soft morning light, sharp focus, product photography'],
];

export function randomExample(family, not) {
  const pool = EXAMPLES.map((e) => e[family === 'sdxl' ? 1 : 0]).filter((e) => e !== not);
  return pool[Math.floor(Math.random() * pool.length)];
}

// p: { prompt, negative, seed, steps, cfg, sampler, scheduler, denoise, image, loras: [{ file, strength }], face?: { prompt, denoise }, faceRef?: nome do retrato enviado, mask?: nome da máscara (inpaint) }
export async function buildGraph(key, mode, p) {
  const m = MODELS[key];
  const wf = await (await fetch(`/workflows/${m.files[mode]}.json`)).json();
  const edit = mode !== 'txt2img';
  if (m.family === 'zimage') {
    wf['4'].inputs.text = p.prompt;
    wf['8'].inputs.seed = p.seed;
    if (edit) { wf['11'].inputs.image = p.image; wf['8'].inputs.denoise = p.denoise; }
    if (mode === 'inpaint') wf['13'].inputs.image = p.mask;
  } else {
    const ks = edit ? '6' : '5';
    wf['1'].inputs.ckpt_name = m.ckpt;
    wf['2'].inputs.text = p.prompt;
    wf['3'].inputs.text = p.negative;
    Object.assign(wf[ks].inputs, { seed: p.seed, steps: p.steps, cfg: p.cfg, sampler_name: p.sampler, scheduler: p.scheduler });
    if (edit) { wf['4'].inputs.image = p.image; wf[ks].inputs.denoise = p.denoise; }
    if (mode === 'inpaint') wf['9'].inputs.image = p.mask;
  }
  const loras = p.loras || [];
  // Cada LoRA entra depois da anterior: nós 20, 21, ... ligados em cadeia a partir do carregador (nó 1).
  let src = '1';
  loras.forEach((l, i) => { src = addLora(wf, m.family, edit, l.file, l.strength, String(20 + i), src); });
  if (mode === 'inpaint') {
    // Fora da área pintada, devolve os pixels originais (a ida e volta pelo VAE alteraria um pouco a imagem).
    const save = Object.keys(wf).find((k) => wf[k].class_type === 'SaveImage');
    const z = m.family === 'zimage';
    wf['70'] = {
      class_type: 'ImageCompositeMasked',
      inputs: { destination: [z ? '11' : '4', 0], source: wf[save].inputs.images, x: 0, y: 0, resize_source: false, mask: [z ? '13' : '9', 0] },
    };
    wf[save].inputs.images = ['70', 0];
  }
  if (p.faceRef) addFaceSwap(wf, p.faceRef);
  if (p.face) addFaceDetail(wf, m.family, p);
  return wf;
}

// Insere a LoRA como nó `id`, ligada à saída de `src` (o carregador ou a LoRA anterior), e passa
// a alimentar quem consome o modelo. Devolve o id para a próxima LoRA da cadeia.
function addLora(wf, fam, edit, file, strength, id, src) {
  if (fam === 'zimage') {
    wf[id] = { class_type: 'LoraLoaderModelOnly', inputs: { lora_name: file, strength_model: strength, model: [src, 0] } };
    wf['6'].inputs.model = [id, 0];
  } else {
    wf[id] = { class_type: 'LoraLoader', inputs: { lora_name: file, strength_model: strength, strength_clip: strength, model: [src, 0], clip: [src, 1] } };
    wf[edit ? '6' : '5'].inputs.model = [id, 0];
    wf['2'].inputs.clip = [id, 1];
    wf['3'].inputs.clip = [id, 1];
  }
  return id;
}

// Retoque do rosto (FaceDetailer, do Impact Pack): detecta o rosto na imagem pronta, recorta, refaz em
// resolução maior com o prompt do rosto e cola de volta. Usa o modelo base, sem as LoRAs, para que elas
// mexam só no corpo. Requer ComfyUI-Impact-Pack + Impact-Subpack e models/ultralytics/bbox/face_yolov8m.pt.
function addFaceDetail(wf, fam, p) {
  const save = Object.keys(wf).find((k) => wf[k].class_type === 'SaveImage');
  const z = fam === 'zimage';
  wf['50'] = { class_type: 'UltralyticsDetectorProvider', inputs: { model_name: 'bbox/face_yolov8m.pt' } };
  const clip = z ? ['2', 0] : ['1', 1];
  wf['51'] = { class_type: 'CLIPTextEncode', inputs: { text: p.face.prompt, clip } };
  if (z) {
    wf['52'] = { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['51', 0] } };
    wf['53'] = { class_type: 'ModelSamplingAuraFlow', inputs: { shift: wf['6'].inputs.shift, model: ['1', 0] } };
  } else {
    wf['52'] = { class_type: 'CLIPTextEncode', inputs: { text: p.negative || '', clip } };
  }
  wf['54'] = {
    class_type: 'FaceDetailer',
    inputs: {
      image: wf[save].inputs.images, model: z ? ['53', 0] : ['1', 0], clip, vae: z ? ['3', 0] : ['1', 2],
      guide_size: 512, guide_size_for: true, max_size: 1024,
      seed: p.seed, steps: z ? 8 : p.steps, cfg: z ? 1 : p.cfg,
      sampler_name: z ? 'res_multistep' : p.sampler, scheduler: z ? 'simple' : p.scheduler,
      positive: ['51', 0], negative: ['52', 0], denoise: p.faceRef ? FACE_BLEND : p.face.denoise,
      // Área e borda maiores que o padrão (10 e 5): o pescoço e o encaixe com o corpo entram no retoque.
      feather: 24, noise_mask: true, force_inpaint: true,
      bbox_threshold: 0.5, bbox_dilation: 32, bbox_crop_factor: 3,
      sam_detection_hint: 'center-1', sam_dilation: 0, sam_threshold: 0.93, sam_bbox_expansion: 0,
      sam_mask_hint_threshold: 0.7, sam_mask_hint_use_negative: 'False', drop_size: 10,
      bbox_detector: ['50', 0], wildcard: '', cycle: 1,
    },
  };
  wf[save].inputs.images = ['54', 0];
}

// Face swap (ReActor): troca o rosto da imagem pronta pelo do retrato de referência e restaura a nitidez com o
// GFPGAN. Se o campo do rosto também tiver texto, o retoque roda depois com força baixa (FACE_BLEND), só para
// fundir luz e pele sem apagar a identidade. Requer ComfyUI-ReActor, inswapper_128.onnx e GFPGANv1.4.pth.
export const FACE_BLEND = 0.35;
function addFaceSwap(wf, ref) {
  const save = Object.keys(wf).find((k) => wf[k].class_type === 'SaveImage');
  wf['60'] = { class_type: 'LoadImage', inputs: { image: ref } };
  wf['61'] = {
    class_type: 'ReActorFaceSwap',
    inputs: {
      enabled: true, input_image: wf[save].inputs.images, source_image: ['60', 0],
      swap_model: 'inswapper_128.onnx', facedetection: 'retinaface_resnet50',
      face_restore_model: 'GFPGANv1.4.pth', face_restore_visibility: 1, codeformer_weight: 0.5,
      detect_gender_input: 'no', detect_gender_source: 'no', input_faces_index: '0', source_faces_index: '0', console_log_level: 1,
    },
  };
  wf[save].inputs.images = ['61', 0];
}

// Ampliar 2×: UltimateSDUpscale (ComfyUI_UltimateSDUpscale) com o 4x-UltraSharp e o modelo da imagem refazendo
// blocos de 1024 px com denoise baixo. Parte do workflow de img2img do modelo, sem o KSampler dele.
export const UPSCALE_DENOISE = 0.3;
export async function buildUpscaleGraph(key, p) {
  const m = MODELS[key];
  const wf = await (await fetch(`/workflows/${m.files.img2img}.json`)).json();
  const z = m.family === 'zimage';
  const save = Object.keys(wf).find((k) => wf[k].class_type === 'SaveImage');
  if (z) {
    wf['4'].inputs.text = p.prompt;
    wf['11'].inputs.image = p.image;
    for (const k of ['8', '9', '12']) delete wf[k];
  } else {
    wf['1'].inputs.ckpt_name = m.ckpt;
    wf['2'].inputs.text = p.prompt;
    wf['3'].inputs.text = p.negative;
    wf['4'].inputs.image = p.image;
    for (const k of ['5', '6', '7']) delete wf[k];
  }
  wf['80'] = { class_type: 'UpscaleModelLoader', inputs: { model_name: '4x-UltraSharp.pth' } };
  wf['81'] = {
    class_type: 'UltimateSDUpscale',
    inputs: {
      image: [z ? '11' : '4', 0], model: z ? ['6', 0] : ['1', 0],
      positive: [z ? '4' : '2', 0], negative: [z ? '5' : '3', 0], vae: z ? ['3', 0] : ['1', 2],
      upscale_by: 2, seed: p.seed, steps: z ? 8 : p.steps, cfg: z ? 1 : p.cfg,
      sampler_name: z ? 'res_multistep' : p.sampler, scheduler: z ? 'simple' : p.scheduler, denoise: p.denoise,
      upscale_model: ['80', 0], mode_type: 'Chess', tile_width: 1024, tile_height: 1024, mask_blur: 16, tile_padding: 64,
      seam_fix_mode: 'None', seam_fix_denoise: 1, seam_fix_width: 64, seam_fix_mask_blur: 8, seam_fix_padding: 16,
      force_uniform_tiles: true, tiled_decode: false, batch_size: 1,
    },
  };
  wf[save].inputs.images = ['81', 0];
  return wf;
}
