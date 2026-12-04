// Coleção com busca por cor, formato e loja onde a peça está hoje.
import { $, cartao } from './ui.js';
import { MARCA, CANAIS } from './config.js';
import { CORES, FORMATOS } from './dados.js';
import { visiveis, de, total, aoMudar, nomeMarca } from './estoque.js';

const q = new URLSearchParams(location.search);
const f = { texto: q.get('q') || '', marca: q.get('marca') || '', tipo: q.get('tipo') || '', formato: q.get('formato') || '', cor: q.get('cor') || '', loja: q.get('loja') || '', extra: q.get('ver') || '' };
const FAMILIAS = [['azul', 'Azul', '#2f6fc0'], ['verde', 'Verde', '#5f9560'], ['tartaruga', 'Tartaruga', '#5b3d22'], ['amarelo', 'Amarelo', '#d9a640'], ['preto', 'Preto', '#262626']];
const OPCOES = {
  marca: [['', 'Todas'], ['illesteva', 'Illesteva'], ['propria', MARCA.nome]],
  tipo: [['', 'Todos'], ['Solar', 'Solar'], ['Receituário', 'Receituário e leitura']],
  formato: [['', 'Todos'], ...Object.entries(FORMATOS).map(([k, v]) => [k, v.nome])],
  cor: [['', 'Todas'], ...FAMILIAS],
  loja: [['', 'Tanto faz'], ...CANAIS.map((c) => [c.id, c.curto])],
  extra: [['', 'Tudo'], ['novo', 'Chegou hoje'], ['promo', 'Em promoção'], ['esgotado', 'Esgotados']],
};
const tira = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function filtros() {
  for (const [k, ops] of Object.entries(OPCOES)) {
    $(`[data-f=${k}] .ops`).innerHTML = ops.map(([v, r, c]) => `<button type="button" class="pilula" data-v="${v}" aria-pressed="${f[k] === v}">${c ? `<i style="--c:${c}"></i>` : ''}${r}</button>`).join('');
  }
}
function lista() {
  const termos = tira(f.texto).split(/\s+/).filter(Boolean);
  return visiveis().filter((p) => {
    const s = de(p.id), alvo = tira(`${p.nome} ${nomeMarca(p)} ${p.categoria} ${p.formato || ''} ${CORES[p.cor]?.familia || ''}`);
    return termos.every((t) => alvo.includes(t))
      && (!f.marca || p.marca === f.marca) && (!f.tipo || p.categoria === f.tipo) && (!f.formato || p.formato === f.formato)
      && (!f.cor || CORES[p.cor]?.familia === f.cor || (f.cor === 'tartaruga' && /tartaruga|havana|tortoise/i.test(p.nome)) || (f.cor === 'preto' && /black|preto/i.test(p.nome)))
      && (!f.loja || s[f.loja] > 0)
      && (!f.extra || (f.extra === 'novo' && s.novo) || (f.extra === 'promo' && s.promo > 0) || (f.extra === 'esgotado' && total(p.id) === 0));
  }).sort((a, b) => (de(b.id).destaque - de(a.id).destaque) || (de(b.id).novo - de(a.id).novo));
}
function pintar() {
  const l = lista();
  $('#col-grade').innerHTML = l.map((p) => cartao(p)).join('') || '<p class="nota" style="grid-column:1/-1;padding:40px 0">Nada encontrado com esses filtros. Tente tirar um deles.</p>';
  $('#col-conta').textContent = `${l.length} ${l.length === 1 ? 'peça' : 'peças'}${f.loja ? ' disponíveis hoje ' + CANAIS.find((c) => c.id === f.loja).frase : ''}`;
  const u = new URLSearchParams(); if (f.texto) u.set('q', f.texto); for (const k of ['marca', 'tipo', 'formato', 'cor', 'loja']) if (f[k]) u.set(k, f[k]); if (f.extra) u.set('ver', f.extra);
  const s = u.toString(); history.replaceState(null, '', 'colecao.html' + (s ? '?' + s : '') + location.hash);
}
$('#busca').addEventListener('click', (e) => { const b = e.target.closest('.pilula'); if (!b) return; f[b.closest('[data-f]').dataset.f] = b.dataset.v; filtros(); pintar(); });
$('#f-texto').value = f.texto;
$('#f-texto').addEventListener('input', (e) => { f.texto = e.target.value; pintar(); });
$('#col-limpar').addEventListener('click', () => { for (const k in f) f[k] = ''; $('#f-texto').value = ''; filtros(); pintar(); });
filtros(); pintar(); aoMudar(pintar);
