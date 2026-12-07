// ESTADO DA LOJA EM DEMONSTRAÇÃO: estoque, produtos publicados pelo painel,
// promoções, banners e faixa de anúncio. Tudo fica no navegador (localStorage).
// As quantidades são fictícias. No projeto real, esta camada é trocada por
// um banco de dados e, na Fase 2, pela leitura do sistema das lojas.
import { PRODUTOS, DESTAQUE_ID } from './dados.js';
import { CANAIS, POUCAS, MARCA, brl } from './config.js';

const CHAVE = 'visionari-demo-loja-v3';
const EVENTO = 'loja-mudou';

function semente(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; }; }

export const BANNERS_PADRAO = {
  faixa: { ativo: true, texto: `${MARCA.nomeAntigo} agora é ${MARCA.nome}. Conheça a marca da casa`, link: 'ozi.html' },
  heroi: {
    olho: 'Curadoria de eyewear independente',
    titulo: 'Um olhar\ndiferente\ncomeça por aqui.',
    texto: 'Descubra uma curadoria de eyewear independente, autoral e feita para quem não precisa seguir o óbvio.',
    botao: 'Explorar coleção', link: 'colecao.html',
  },
  campanha: {
    ativo: true, olho: 'Lançamento', titulo: `Nossos reading glasses agora chamam-se ${MARCA.nome.toLowerCase()}.`,
    texto: 'Óculos de leitura e de sol em três formatos, com caixa, estojo de feltro e flanela.',
    botao: 'Ver a linha', link: 'colecao.html?marca=propria', imagem: 'img/estudos/estudo-kit-azul.webp',
  },
};

function inicial() {
  const e = {};
  for (const p of PRODUTOS) {
    const r = semente(p.id), il = p.marca === 'illesteva';
    e[p.id] = { cj: Math.floor(r() * (il ? 3 : 6)), ig: Math.floor(r() * (il ? 4 : 3)), on: Math.floor(r() * (il ? 3 : 9)), novo: r() > 0.86, destaque: false, oculto: false, promo: 0 };
  }
  // casos montados para a demonstração mostrar todos os estados
  const caso = (id, v) => (e[id] = { novo: false, destaque: false, oculto: false, promo: 0, ...v });
  caso(DESTAQUE_ID, { cj: 2, ig: 0, on: 5, novo: true, destaque: true });
  caso('redondo-verde-cristal-leitura', { cj: 0, ig: 0, on: 0 });
  caso('panto-tartaruga-amarela-leitura', { cj: 4, ig: 1, on: 7, novo: true, destaque: true });
  caso('illesteva-telluride-bordeaux', { cj: 1, ig: 3, on: 2, novo: true, destaque: true });
  caso('illesteva-tompkins-titanium-tortoise', { cj: 0, ig: 1, on: 0, destaque: true });
  return { estoque: e, extras: [], editados: {}, removidos: [], banners: structuredClone(BANNERS_PADRAO) };
}

let cache = null;
export function estado() {
  if (cache) return cache;
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)); } catch { salvo = null; }
  const base = inicial();
  // quem já tinha salvo banners antes da troca das imagens para WebP
  if (salvo?.banners?.campanha?.imagem) salvo.banners.campanha.imagem = salvo.banners.campanha.imagem.replace(/^(img\/estudos\/.+)\.jpg$/, '$1.webp');
  cache = salvo ? { ...base, ...salvo, estoque: { ...base.estoque, ...salvo.estoque }, banners: { ...base.banners, ...salvo.banners } } : base;
  return cache;
}
function gravar() {
  let ok = true;
  try { localStorage.setItem(CHAVE, JSON.stringify(cache)); } catch { ok = false; }
  dispatchEvent(new CustomEvent(EVENTO));
  return ok;
}
export function aoMudar(fn) {
  addEventListener(EVENTO, fn);
  // outra aba (painel aberto ao lado da vitrine) também atualiza na hora
  addEventListener('storage', (ev) => { if (ev.key === CHAVE) { cache = null; fn(); } });
}
export function resetar() { cache = inicial(); gravar(); }

// ---------- catálogo (base do site + o que o painel publicou/editou) ----------
export function todos() {
  const s = estado();
  return [...s.extras, ...PRODUTOS.filter((p) => !s.removidos.includes(p.id)).map((p) => (s.editados[p.id] ? { ...p, ...s.editados[p.id] } : p))];
}
export const achar = (id) => todos().find((p) => p.id === id);
export const visiveis = () => todos().filter((p) => !de(p.id).oculto);
export const nomeMarca = (p) => (p.marca === 'illesteva' ? 'Illesteva' : p.marca === 'propria' ? MARCA.nome : p.marcaNome || 'Visionari');

export function publicar(dados) { // novo produto vindo do painel
  const s = estado(), id = 'novo-' + Date.now().toString(36);
  s.extras.unshift({ id, marca: 'propria', categoria: 'Receituário', tipo: 'leitura', fotos: ['img/marca/sem-foto.svg'], ...dados });
  s.estoque[id] = { cj: 0, ig: 0, on: 0, novo: true, destaque: false, oculto: false, promo: 0, ...(dados.estoque || {}) };
  delete s.extras[0].estoque;
  return gravar() ? id : null;
}
export function editar(id, patch) {
  const s = estado(), i = s.extras.findIndex((p) => p.id === id);
  if (i >= 0) s.extras[i] = { ...s.extras[i], ...patch }; else s.editados[id] = { ...s.editados[id], ...patch };
  return gravar();
}
export function remover(id) {
  const s = estado(); s.extras = s.extras.filter((p) => p.id !== id);
  if (PRODUTOS.some((p) => p.id === id)) s.removidos.push(id);
  gravar();
}

// ---------- estoque ----------
export const lerEstoque = () => estado().estoque;
export const de = (id) => estado().estoque[id] || { cj: 0, ig: 0, on: 0, promo: 0 };
export function alterar(id, patch) {
  const e = estado().estoque;
  e[id] = { ...de(id), ...patch };
  for (const c of ['cj', 'ig', 'on']) e[id][c] = Math.max(0, Math.min(99, e[id][c] | 0));
  e[id].promo = Math.max(0, Math.min(90, e[id].promo | 0));
  gravar();
}
export const total = (id) => { const s = de(id); return s.cj + s.ig + s.on; };
export const somaCanal = (c) => visiveis().reduce((s, p) => s + de(p.id)[c], 0);

export function canais(id) {
  const s = de(id);
  return CANAIS.map((c) => {
    const q = s[c.id];
    return { ...c, q, estado: q === 0 ? 'zero' : q <= POUCAS ? 'pouco' : 'ok',
      texto: q === 0 ? 'indisponível' : c.id === 'ig' ? 'sob pedido: levamos ao quiosque' : q === 1 ? 'última unidade' : q <= POUCAS ? `últimas ${q} unidades` : 'disponível hoje' };
  });
}
export function selo(id) {
  const s = de(id), t = s.cj + s.ig + s.on;
  if (t === 0) return { estado: 'zero', texto: 'Esgotado — avise-me' };
  if (s.cj) return { estado: s.cj <= POUCAS ? 'pouco' : 'ok', texto: s.cj <= POUCAS ? 'Últimas no quiosque' : 'Hoje no quiosque' };
  if (s.ig) return { estado: 'ok', texto: 'No acervo: levamos ao quiosque' };
  return { estado: 'ok', texto: 'Hoje: só on-line' };
}

// ---------- promoções ----------
export const precoFinal = (p) => { const d = de(p.id).promo || 0; return d ? Math.round(p.preco * (100 - d)) / 100 : p.preco; };
export function precoHtml(p) {
  const d = de(p.id).promo || 0;
  return d ? `<s>${brl(p.preco)}</s> <b class="promo">${brl(precoFinal(p))}</b>` : brl(p.preco);
}

// ---------- banners ----------
export const banners = () => estado().banners;
export function salvarBanners(patch) { const s = estado(); s.banners = { ...s.banners, ...patch }; return gravar(); }
