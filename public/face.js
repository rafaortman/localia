// Aba "Rosto": catálogo de traços faciais que monta o prompt de um retrato (e o texto do campo Rosto).
// Cada opção tem o rótulo em português e a frase em inglês que vai para o prompt. As frases usam termos
// reforçados ("distinctly", "strikingly"), porque nos testes os termos suaves eram ignorados pelo Z-Image.
// A etnia é sempre definida: sem ela o Z-Image cai no padrão dele (mulher do leste asiático).
// Idade mínima de 25 anos: os rostos daqui viram personagens de imagens adultas.

const o = (label, text) => ({ label, text });

export const ETHNICITIES = [
  o('Norte-europeia', 'Northern European'), o('Leste europeu / eslava', 'Eastern European'),
  o('Mediterrânea', 'Mediterranean'), o('Ibérica', 'Iberian'), o('Britânica / irlandesa', 'Irish'),
  o('Latina', 'Latina'), o('Brasileira miscigenada', 'mixed-race Brazilian'),
  o('Indígena sul-americana', 'Indigenous South American'), o('Afro-americana', 'African American'),
  o('Oeste-africana', 'West African'), o('Leste-africana', 'East African'), o('Árabe / Oriente Médio', 'Middle Eastern'),
  o('Persa', 'Persian'), o('Sul-asiática (Índia)', 'South Asian'), o('Sudeste asiático', 'Southeast Asian'),
  o('Leste asiático', 'East Asian'), o('Japonesa', 'Japanese'), o('Coreana', 'Korean'),
  o('Polinésia', 'Polynesian'), o('Miscigenada', 'mixed-race'),
];

export const AGES = [
  o('25–29', 'in her late twenties'), o('30–34', 'in her early thirties'), o('35–39', 'in her late thirties'),
  o('40–49', 'in her forties'), o('50–59', 'in her fifties'), o('60+', 'in her sixties'),
];

// grupos → aspectos → opções. weak: aspecto que costuma responder pouco (avisado na interface).
export const CATALOG = [
  { id: 'pose', label: 'Posição da cabeça', attrs: [
    { id: 'head', label: 'Posição', options: [
      o('De frente', 'front view, looking straight at the camera'),
      o('Três quartos, virada à esquerda', 'three-quarter view, head turned to her right'),
      o('Três quartos, virada à direita', 'three-quarter view, head turned to her left'),
      o('Perfil esquerdo', 'side profile view facing left'), o('Perfil direito', 'side profile view facing right'),
      o('Olhando para cima', 'chin raised, looking up'), o('Olhando para baixo', 'head tilted down, eyes looking down'),
      o('Cabeça inclinada', 'head slightly tilted to one side'),
      o('Olhando por cima do ombro', 'looking back over her shoulder at the camera'),
    ] },
    { id: 'gaze', label: 'Olhar', options: [
      o('Para a câmera', 'eyes looking directly at the camera'), o('Para o lado', 'eyes looking away to the side'),
      o('Para baixo', 'eyes downcast'), o('Para cima', 'eyes looking upward'),
    ] },
  ] },
  { id: 'expr', label: 'Expressão', attrs: [
    { id: 'expression', label: 'Expressão', options: [
      o('Neutra', 'neutral relaxed expression'), o('Sorriso leve, boca fechada', 'subtle closed-mouth smile'),
      o('Sorriso aberto', 'warm open smile showing teeth'), o('Gargalhada', 'laughing out loud, eyes crinkled'),
      o('Sorriso de canto', 'smirk, one corner of the mouth raised'), o('Séria', 'serious expression'),
      o('Intensa', 'intense piercing stare'), o('Sedutora', 'sultry expression, heavy-lidded eyes'),
      o('Pensativa', 'pensive thoughtful expression'), o('Surpresa', 'surprised expression, raised eyebrows'),
      o('Brava', 'angry expression, furrowed brows'), o('Triste', 'sad expression'),
      o('Desafiadora', 'defiant confident expression'), o('Tímida', 'shy expression, slight smile'),
      o('Concentrada', 'focused determined expression'),
    ] },
  ] },
  { id: 'struct', label: 'Estrutura do rosto', attrs: [
    { id: 'shape', label: 'Formato', options: [
      o('Oval', 'oval face'), o('Oval alongado', 'elongated oval face'), o('Redondo', 'round face'),
      o('Quadrado', 'square face'), o('Coração', 'heart-shaped face'), o('Diamante', 'diamond-shaped face'),
      o('Retangular', 'long rectangular face'), o('Triangular', 'triangular face with a wide jaw'),
    ] },
    { id: 'forehead', label: 'Testa', options: [
      o('Baixa', 'low forehead'), o('Média', 'medium forehead'), o('Alta', 'high forehead'),
      o('Larga', 'broad forehead'), o('Estreita', 'narrow forehead'),
    ] },
    { id: 'cheekbones', label: 'Maçãs do rosto', options: [
      o('Discretas', 'soft subtle cheekbones'), o('Altas', 'high cheekbones'),
      o('Muito altas e esculpidas', 'strikingly high sculpted cheekbones'), o('Largas', 'wide prominent cheekbones'),
      o('Cheias e arredondadas', 'full rounded apple cheeks'),
    ] },
    { id: 'cheeks', label: 'Bochechas', options: [
      o('Encovadas', 'hollow sunken cheeks'), o('Magras', 'lean cheeks'), o('Cheias', 'full cheeks'),
      o('Com covinhas', 'dimples in the cheeks'),
    ] },
    { id: 'jaw', label: 'Mandíbula', options: [
      o('Suave', 'soft jawline'), o('Definida', 'defined jawline'), o('Angulosa e marcada', 'sharp angular jawline'),
      o('Larga', 'wide strong jaw'), o('Estreita', 'narrow delicate jaw'),
    ] },
    { id: 'chin', label: 'Queixo', options: [
      o('Pontudo', 'narrow pointed chin'), o('Arredondado', 'rounded chin'), o('Quadrado', 'square chin'),
      o('Com covinha', 'cleft chin'), o('Recuado', 'small receding chin'), o('Proeminente', 'prominent strong chin'),
    ] },
  ] },
  { id: 'eyes', label: 'Olhos', attrs: [
    { id: 'eyeShape', label: 'Formato', options: [
      o('Amendoados', 'almond-shaped eyes'), o('Redondos', 'round eyes'), o('Encapuzados', 'hooded eyes'),
      o('Caídos nos cantos', 'downturned eyes'), o('Puxados para cima', 'upturned eyes'), o('Monolid', 'monolid eyes'),
      o('Profundos', 'deep-set eyes'), o('Saltados', 'prominent protruding eyes'), o('Felinos', 'feline cat-like eyes'),
    ] },
    { id: 'eyeSize', label: 'Tamanho', options: [
      o('Pequenos', 'small eyes'), o('Médios', 'medium-sized eyes'), o('Grandes', 'very large eyes'),
    ] },
    { id: 'eyeSpacing', label: 'Distância', weak: true, options: [
      o('Juntos', 'close-set eyes'), o('Médios', 'evenly spaced eyes'), o('Afastados', 'wide-set eyes'),
    ] },
    { id: 'eyeColor', label: 'Cor da íris', options: [
      o('Azul-gelo', 'pale icy blue eyes'), o('Azul', 'blue eyes'), o('Azul-acinzentado', 'blue-gray eyes'),
      o('Cinza', 'gray eyes'), o('Verde', 'green eyes'),
      o('Castanho-esverdeado', 'green eyes with a brown ring around the pupil'), o('Mel', 'honey-colored eyes'),
      o('Âmbar', 'amber eyes'), o('Castanho-claro', 'light brown eyes'), o('Castanho-escuro', 'dark brown eyes'),
      o('Quase preto', 'nearly black eyes'), o('Heterocromia', 'heterochromia, one blue eye and one brown eye'),
    ] },
    { id: 'lashes', label: 'Cílios', options: [
      o('Curtos', 'short sparse eyelashes'), o('Naturais', 'natural eyelashes'), o('Longos', 'long eyelashes'),
      o('Muito longos e volumosos', 'very long thick voluminous eyelashes'),
    ] },
  ] },
  { id: 'brows', label: 'Sobrancelhas', attrs: [
    { id: 'browThick', label: 'Espessura', options: [
      o('Finas', 'thin eyebrows'), o('Médias', 'medium eyebrows'), o('Grossas', 'thick eyebrows'),
      o('Muito grossas', 'very thick bold eyebrows'),
    ] },
    { id: 'browShape', label: 'Forma', weak: true, options: [
      o('Retas', 'straight flat eyebrows'), o('Arco suave', 'softly arched eyebrows'), o('Arco alto', 'high arched eyebrows'),
      o('Anguladas', 'sharply angled eyebrows'), o('Arredondadas', 'rounded eyebrows'),
      o('Descendentes', 'eyebrows sloping down at the outer ends'), o('Ascendentes', 'upward slanting eyebrows'),
    ] },
    { id: 'browStyle', label: 'Estilo', options: [
      o('Naturais e desarrumadas', 'natural bushy unkempt eyebrows'), o('Bem desenhadas', 'groomed well-defined eyebrows'),
      o('Esparsas', 'sparse eyebrows'), o('Quase unidas', 'eyebrows almost meeting in the middle'),
    ] },
    { id: 'browColor', label: 'Cor', options: [
      o('Pretas', 'black eyebrows'), o('Castanho-escuras', 'dark brown eyebrows'), o('Castanho-claras', 'light brown eyebrows'),
      o('Loiras', 'blonde eyebrows'), o('Ruivas', 'red eyebrows'),
    ] },
  ] },
  { id: 'nose', label: 'Nariz', attrs: [
    { id: 'noseShape', label: 'Forma', options: [
      o('Reto', 'straight nose'), o('Aquilino suave', 'slightly hooked aquiline nose'),
      o('Adunco', 'distinctly hooked nose'), o('Romano', 'Roman nose with a high prominent bridge'),
      o('Grego', 'Greek nose, perfectly straight bridge continuing from the forehead'),
      o('Arrebitado', 'upturned nose'), o('De botão', 'small button nose'), o('Nubiano', 'Nubian nose, long bridge and wide base'),
      o('Ondulado', 'wavy nose profile'), o('Com calombo no dorso', 'nose with a distinct bump on the bridge'),
      o('Achatado', 'flat nose with a low bridge'), o('Torto', 'slightly crooked nose'),
    ] },
    { id: 'noseWidth', label: 'Largura', options: [
      o('Fino', 'narrow nose'), o('Médio', 'medium-width nose'), o('Largo', 'wide nose'),
    ] },
    { id: 'noseLength', label: 'Comprimento', weak: true, options: [
      o('Curto', 'short nose'), o('Médio', 'medium-length nose'), o('Longo', 'long nose'),
    ] },
    { id: 'noseTip', label: 'Ponta', options: [
      o('Fina', 'refined narrow nose tip'), o('Arredondada', 'rounded nose tip'), o('Bulbosa', 'bulbous nose tip'),
      o('Arrebitada', 'upturned nose tip'), o('Caída', 'drooping nose tip'), o('Bífida', 'bifid nose tip'),
    ] },
  ] },
  { id: 'mouth', label: 'Boca', attrs: [
    { id: 'lipVolume', label: 'Volume dos lábios', options: [
      o('Finos', 'thin lips'), o('Médios', 'medium lips'), o('Cheios', 'full lips'), o('Muito cheios', 'very full plump lips'),
    ] },
    { id: 'lipBalance', label: 'Proporção', options: [
      o('Superior mais fino', 'thin upper lip and fuller lower lip'), o('Inferior mais fino', 'fuller upper lip and thinner lower lip'),
      o('Equilibrados', 'balanced upper and lower lips'),
    ] },
    { id: 'lipShape', label: 'Formato', options: [
      o('Arco do cupido marcado', 'pronounced cupid’s bow'), o('Arco do cupido suave', 'soft cupid’s bow'),
      o('Em coração', 'heart-shaped lips'), o('Cantos para cima', 'upturned mouth corners'),
      o('Cantos para baixo', 'downturned mouth corners'),
    ] },
    { id: 'mouthWidth', label: 'Largura', options: [
      o('Pequena', 'small mouth'), o('Média', 'medium-width mouth'), o('Larga', 'wide mouth'),
    ] },
    { id: 'lipColor', label: 'Cor dos lábios', options: [
      o('Natural', 'natural lip color'), o('Rosados', 'rosy pink lips'), o('Nude', 'nude lipstick'),
      o('Batom vermelho', 'red lipstick'), o('Batom escuro', 'dark berry lipstick'),
    ] },
  ] },
  { id: 'skin', label: 'Pele e maquiagem', attrs: [
    { id: 'skinTone', label: 'Tom', options: [
      o('Porcelana', 'porcelain skin'), o('Muito clara', 'very pale skin'), o('Clara', 'fair skin'),
      o('Clara bronzeada', 'lightly tanned skin'), o('Oliva', 'olive skin'), o('Morena clara', 'light brown skin'),
      o('Morena', 'brown skin'), o('Negra', 'dark brown skin'), o('Negra retinta', 'deep dark skin'),
    ] },
    { id: 'freckles', label: 'Sardas', options: [
      o('Nenhuma', 'no freckles'), o('Poucas e leves', 'a few light freckles'),
      o('No nariz e maçãs', 'freckles across the nose and cheeks'), o('Muitas', 'heavily freckled face'),
    ] },
    { id: 'marks', label: 'Marcas', options: [
      o('Pinta na bochecha', 'small beauty mark on the cheek'), o('Pinta acima do lábio', 'beauty mark above the lip'),
      o('Pequena cicatriz', 'small scar on the eyebrow'), o('Linhas de expressão', 'fine expression lines'),
    ] },
    { id: 'texture', label: 'Textura', options: [
      o('Lisa', 'smooth skin'), o('Natural com poros', 'natural skin texture with visible pores'),
      o('Com pequenas imperfeições', 'realistic skin with small imperfections'), o('Brilho de suor', 'dewy glowing skin'),
    ] },
    { id: 'makeup', label: 'Maquiagem', options: [
      o('Sem maquiagem', 'no makeup'), o('Natural', 'natural light makeup'), o('Olhos marcados', 'smoky eye makeup'),
      o('Delineado gatinho', 'winged eyeliner'), o('Glamour', 'full glamorous makeup'),
    ] },
  ] },
  { id: 'hair', label: 'Cabelo', attrs: [
    { id: 'hairType', label: 'Tipo', options: [
      o('Liso', 'straight hair'), o('Ondulado', 'wavy hair'), o('Cacheado', 'curly hair'), o('Crespo', 'coily afro-textured hair'),
    ] },
    { id: 'hairLength', label: 'Comprimento', options: [
      o('Raspado', 'shaved buzz cut'), o('Pixie', 'pixie cut'), o('Curto', 'short hair'), o('Na altura do queixo', 'chin-length bob'),
      o('Nos ombros', 'shoulder-length hair'), o('Longo', 'long hair'), o('Muito longo', 'very long hair'),
    ] },
    { id: 'hairColor', label: 'Cor', options: [
      o('Preto', 'black hair'), o('Castanho-escuro', 'dark brown hair'), o('Castanho', 'brown hair'),
      o('Castanho-claro', 'light brown hair'), o('Loiro escuro', 'dark blonde hair'), o('Loiro', 'blonde hair'),
      o('Platinado', 'platinum blonde hair'), o('Ruivo', 'red hair'), o('Ruivo acobreado', 'copper auburn hair'),
      o('Grisalho', 'salt-and-pepper hair'), o('Branco', 'white hair'),
    ] },
    { id: 'hairStyle', label: 'Penteado', options: [
      o('Solto', 'hair worn loose'), o('Preso para trás', 'hair tied back'), o('Coque', 'hair in a bun'),
      o('Rabo de cavalo', 'ponytail'), o('Tranças', 'braided hair'), o('Com franja', 'with bangs'),
      o('Molhado para trás', 'wet hair slicked back'), o('Repartido de lado', 'side-parted hair'),
    ] },
  ] },
];

const ATTRS = CATALOG.flatMap((g) => g.attrs);
const FRAMING = ['head', 'gaze'];   // posição/olhar: valem para o retrato, não para o campo Rosto

// sel: { ethnicity, age, [attrId]: índice da opção | '' }. Devolve o prompt do retrato e o texto dos traços.
export function composeFace(sel, ethnicityText) {
  const pick = (a) => (sel[a.id] === '' || sel[a.id] == null ? null : a.options[Number(sel[a.id])]?.text);
  const age = AGES[Number(sel.age ?? 0)]?.text ?? AGES[0].text;
  const traits = ATTRS.filter((a) => !FRAMING.includes(a.id)).map(pick).filter(Boolean);
  const framing = ATTRS.filter((a) => FRAMING.includes(a.id)).map(pick).filter(Boolean);
  const who = `adult ${ethnicityText} woman ${age}`;
  const portrait = [`close-up portrait photo of an ${who}`, ...(framing.length ? framing : ['front view']), ...traits,
    'soft even studio lighting', 'plain gray background', 'photorealistic'].join(', ');
  const features = [`${ethnicityText} woman`, ...traits].join(', ');
  return { portrait, features };
}

export function randomEthnicity() {
  return ETHNICITIES[Math.floor(Math.random() * ETHNICITIES.length)];
}

export { ATTRS };
