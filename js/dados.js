// Catálogo do protótipo. Nomes, preços, graus e fotos são os que estão
// publicados em visionari.com.br (lidos em 04/12/2026). Nada foi inventado.
import { MARCA } from './config.js';

export const GRAUS = ['+1,00', '+1,50', '+2,00', '+2,50', '+3,00', '+3,50'];

export const FORMATOS = {
  redondo: { nome: 'Redondo' },
  panto: { nome: 'Panto' },
  quadrado: { nome: 'Quadrado' },
};

// hex = cor amostrada das fotos reais, usada nos seletores e no modelo 3D
export const CORES = {
  'azul-tartaruga': { nome: 'Azul cristal fosco com marrom tartaruga', curto: 'Azul + tartaruga', hex: '#2f6fc0', hex2: '#5a3a1e', familia: 'azul' },
  'tartaruga-marrom': { nome: 'Tartaruga marrom fosco', curto: 'Tartaruga marrom', hex: '#5b3d22', hex2: '#1d140d', familia: 'tartaruga' },
  'tartaruga-amarela': { nome: 'Tartaruga amarela leitosa fosca', curto: 'Tartaruga amarela', hex: '#d9a640', hex2: '#5a3414', familia: 'amarelo' },
  'verde-solido': { nome: 'Verde sólido fosco', curto: 'Verde sólido', hex: '#5f9560', familia: 'verde' },
  'verde-cristal': { nome: 'Verde cristal fosco', curto: 'Verde cristal', hex: '#929f35', familia: 'verde' },
  'preto': { nome: 'Preto fosco', curto: 'Preto', hex: '#262626', familia: 'preto' },
};

// combinações que existem hoje no site (formato -> cores)
const GRADE = {
  redondo: ['azul-tartaruga', 'tartaruga-marrom', 'verde-solido', 'verde-cristal'],
  panto: ['tartaruga-marrom', 'tartaruga-amarela', 'verde-solido', 'preto'],
  quadrado: ['tartaruga-marrom', 'tartaruga-amarela', 'verde-solido', 'preto'],
};

const arquivoCor = {
  'azul-tartaruga': 'azul-cristal-fosco-com-marrom-tartaruga', 'tartaruga-marrom': 'tartaruga-marrom-fosco',
  'tartaruga-amarela': 'tartaruga-amarela-leitosa-fosca', 'verde-solido': 'verde-solido-fosco',
  'verde-cristal': 'verde-cristal-fosco', 'preto': 'preto-fosco',
};

function fotosLight(formato, cor, tipo) {
  const c = arquivoCor[cor], base = 'img/light/';
  // no site, as fotos de kit do panto/quadrado "tartaruga marrom" têm outro nome de arquivo
  const kitCor = (cor === 'tartaruga-marrom' && formato !== 'redondo') ? 'marrom-leitoso-fosco' : c;
  const kit = `${base}${formato}-${kitCor}-${tipo}.webp`;
  if (formato === 'quadrado') return [`${base}quadrado-${c}-${tipo}-armacao.webp`, kit];
  return [kit];
}

const light = [];
for (const formato of Object.keys(GRADE)) for (const cor of GRADE[formato]) for (const tipo of ['leitura', 'sol']) {
  light.push({
    id: `${formato}-${cor}-${tipo}`,
    marca: 'propria', formato, cor, tipo,
    categoria: tipo === 'sol' ? 'Solar' : 'Receituário',
    nome: `${FORMATOS[formato].nome} — ${CORES[cor].nome} — ${tipo === 'sol' ? 'Sol' : 'Leitura'}`,
    preco: tipo === 'sol' ? 429 : 399,
    fotos: fotosLight(formato, cor, tipo),
    codigo: (formato === 'redondo' && cor === 'azul-tartaruga' && tipo === 'leitura') ? 'CRPKF21-06_C1' : null,
  });
}

const ill = [
  ['wynwood-ii-rose-gold-grey-flat', 'WYNWOOD II ROSE GOLD / GREY FLAT', 2750, 'Solar'],
  ['washington-black-grey-flat', 'WASHINGTON BLACK W/ GREY FLAT LENSES', 3150, 'Solar'],
  ['wilson-crystal-black-swarovski', 'WILSON CRYSTAL BLACK W/ SILVER SWAROVSKI CRYSTALS', 3150, 'Solar'],
  ['toscana-brown-optical', 'TOSCANA BROWN OPTICAL', 2950, 'Receituário'],
  ['tompkins-titanium-tortoise', 'TOMPKINS TITANIUM TORTOISE/MATTE SILVER / GREY', 4000, 'Solar'],
  ['tennessee-black-optical', 'TENNESSEE BLACK OPTICAL', 2530, 'Receituário'],
  ['telluride-bordeaux', 'TELLURIDE BORDEAUX', 1899, 'Solar'],
  ['telluride-havana-brown', 'TELLURIDE HAVANA W/ BROWN LENSES', 1899, 'Solar'],
  ['sydney-black-rose-mirror', 'SYDNEY BLACK W/ ROSE MIRROR', 1899, 'Solar'],
  ['sterling-matte-black-grey-flat', 'STERLING MATTE BLACK / GREY FLAT', 2950, 'Solar'],
].map(([arq, nome, preco, categoria]) => ({
  id: 'illesteva-' + arq, marca: 'illesteva', nome: 'ILLESTEVA ' + nome, preco, categoria,
  tipo: categoria === 'Solar' ? 'sol' : 'grau', fotos: [`img/illesteva/${arq}.webp`],
}));

export const PRODUTOS = [...light, ...ill];
export const porId = (id) => PRODUTOS.find((p) => p.id === id);
export const nomeMarca = (p) => (p.marca === 'illesteva' ? 'Illesteva' : MARCA.nome);
export const DESTAQUE_ID = 'redondo-azul-tartaruga-leitura';

// As seis cores do estudo de marca (brand book "seis cores") e a peça do
// catálogo atual mais próxima de cada uma. Vinho ainda não tem peça.
export const CORES_ESTUDO = [
  { id: 'azul', nome: 'Azul Cobalto', hex: '#1f4fa3', modelo: 'azul-solido', produto: 'redondo-azul-tartaruga-leitura', estojo: '#3b5f9b' },
  { id: 'tartaruga', nome: 'Tartaruga', hex: '#6b4423', modelo: 'tartaruga-marrom', produto: 'redondo-tartaruga-marrom-leitura', estojo: '#a59a8c' },
  { id: 'mostarda', nome: 'Mostarda', hex: '#e0a820', modelo: 'mostarda', produto: 'panto-tartaruga-amarela-leitura', estojo: '#e2a224' },
  { id: 'oliva', nome: 'Verde Oliva', hex: '#5a6b3e', modelo: 'oliva', produto: 'redondo-verde-solido-leitura', estojo: '#7c8a45' },
  { id: 'vinho', nome: 'Vinho', hex: '#6b1e32', modelo: 'vinho', produto: null, estojo: '#8a2a40' },
  { id: 'preto', nome: 'Preto', hex: '#1c1715', modelo: 'preto', produto: 'panto-preto-leitura', estojo: '#6f6f6f' },
];
