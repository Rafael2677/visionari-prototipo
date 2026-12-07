// Descoberta: favoritos, comparação lado a lado, "Encontre sua armação" e a
// curadoria pelo WhatsApp. Carregado só quando o visitante usa um deles.
import { $, $$, folha, fecharFolha, aviso, cartao, mostrarReserva, lerFavs, gravarFavs } from './ui.js';
import { whats, brl } from './config.js';
import { CORES, FORMATOS } from './dados.js';
import { achar, visiveis, canais, selo, total, precoFinal, nomeMarca } from './estoque.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lista = () => lerFavs().map(achar).filter(Boolean);

/* ---------- favoritos ---------- */
export function alternarFav(id) {
  const f = lerFavs(), i = f.indexOf(id);
  if (i >= 0) f.splice(i, 1); else f.unshift(id);
  gravarFavs(f); aviso(i >= 0 ? 'Tirado dos favoritos.' : 'Guardado nos favoritos.');
}
const msgFavs = (ps) => `Olá! Separei estas peças no site e gostaria de ver de perto:\n${ps.map((p) => `• ${p.nome}${p.codigo ? ` (cód. ${p.codigo})` : ''}`).join('\n')}\nPodem me dizer onde estão hoje?`;

let comparar = [];
export function abrirFavoritos() {
  const ps = lista(); comparar = comparar.filter((id) => ps.some((p) => p.id === id));
  const f = folha(ps.length ? `<h2>Favoritos</h2><p class="nota">Marque até três peças para comparar lado a lado.</p>
    <ul class="fav-lista">${ps.map((p) => { const s = selo(p.id); return `<li data-id="${p.id}">
      <a href="produto.html?id=${p.id}"><img src="${p.fotos[0]}" alt="" width="84" height="63" loading="lazy"></a>
      <div><small>${esc(nomeMarca(p))}</small><a href="produto.html?id=${p.id}"><b>${esc(p.nome)}</b></a><span>${brl(precoFinal(p))} · <em class="${s.estado}">${esc(s.texto)}</em></span></div>
      <label class="fav-comp"><input type="checkbox" ${comparar.includes(p.id) ? 'checked' : ''}><span>Comparar</span></label>
      <button data-tirar aria-label="Tirar dos favoritos">×</button></li>`; }).join('')}</ul>
    <button class="btn cheio largo" data-comparar ${comparar.length < 2 ? 'disabled' : ''}>Comparar ${comparar.length || ''}</button>
    <button class="btn whats largo" data-separar>Pedir para ver estas peças no quiosque</button>`
    : `<h2>Favoritos</h2><p>Toque no coração de uma peça para guardá-la aqui. A lista fica neste aparelho.</p>
    <a class="btn cheio" href="colecao.html">Ver a coleção</a><button class="btn" data-quiz>Encontre sua armação</button>`, 'lateral favs');
  f.addEventListener('change', (e) => {
    const li = e.target.closest('li'); if (!li) return; const id = li.dataset.id;
    if (e.target.checked) { if (comparar.length >= 3) { e.target.checked = false; aviso('Dá para comparar até três de cada vez.'); return; } comparar.push(id); } else comparar = comparar.filter((x) => x !== id);
    const b = $('[data-comparar]', f); b.disabled = comparar.length < 2; b.textContent = `Comparar ${comparar.length || ''}`;
  });
  f.addEventListener('click', (e) => {
    if (e.target.closest('[data-tirar]')) { alternarFav(e.target.closest('li').dataset.id); abrirFavoritos(); }
    else if (e.target.closest('[data-comparar]')) abrirComparacao();
    else if (e.target.closest('[data-separar]')) mostrarReserva(msgFavs(lista()), 'Suas peças, prontas para enviar');
  });
}

function abrirComparacao() {
  const ps = comparar.map(achar).filter(Boolean); if (ps.length < 2) return;
  const linha = (rot, fn) => `<tr><th scope="row">${rot}</th>${ps.map((p) => `<td>${fn(p)}</td>`).join('')}</tr>`;
  const f = folha(`<h2>Lado a lado</h2>
    <div class="comp-rolo"><table class="comp">
      <thead><tr><td></td>${ps.map((p) => `<th scope="col"><a href="produto.html?id=${p.id}"><img src="${p.fotos[0]}" alt="" width="240" height="180" loading="lazy"><b>${esc(p.nome)}</b></a></th>`).join('')}</tr></thead>
      <tbody>
        ${linha('Marca', (p) => esc(nomeMarca(p)))}
        ${linha('Preço', (p) => brl(precoFinal(p)))}
        ${linha('Para', (p) => esc(p.categoria))}
        ${linha('Formato', (p) => (FORMATOS[p.formato] ? FORMATOS[p.formato].nome : '—'))}
        ${linha('Cor', (p) => (CORES[p.cor] ? esc(CORES[p.cor].curto) : '—'))}
        ${linha('Onde tem hoje', (p) => canais(p.id).filter((c) => c.estado !== 'zero').map((c) => esc(c.curto)).join(', ') || 'Esgotado')}
      </tbody></table></div>
    <button class="btn" data-voltar>Voltar aos favoritos</button>`, 'larga');
  $('[data-voltar]', f).addEventListener('click', abrirFavoritos);
}

/* ---------- Encontre sua armação ---------- */
const PASSOS = [
  { id: 'uso', pergunta: 'Para que você quer os óculos?', ops: [['sol', 'Para o sol'], ['leitura', 'Para ler de perto'], ['grau', 'Armação para a minha receita'], ['', 'Ainda não sei']] },
  { id: 'formato', pergunta: 'Que desenho chama a sua atenção?', ops: [['redondo', 'Redondo'], ['panto', 'Panto'], ['quadrado', 'Quadrado'], ['', 'Me surpreenda']] },
  { id: 'cor', pergunta: 'E a cor?', ops: [['azul', 'Azul', '#2f6fc0'], ['verde', 'Verde', '#5f9560'], ['tartaruga', 'Tartaruga', '#5b3d22'], ['amarelo', 'Amarelo', '#d9a640'], ['preto', 'Preto', '#262626'], ['', 'Qualquer uma']] },
];
const serve = (p, r) =>
  (!r.uso || (r.uso === 'sol' ? p.tipo === 'sol' : r.uso === 'leitura' ? p.tipo === 'leitura' : p.categoria !== 'Solar')) &&
  (!r.formato || p.formato === r.formato) && (!r.cor || CORES[p.cor]?.familia === r.cor);
export function quiz() {
  const r = {}; let n = 0;
  const f = folha('<div class="quiz"></div>', 'quiz-folha'), el = $('.quiz', f);
  const passo = () => {
    const p = PASSOS[n];
    el.innerHTML = `<p class="olho">Encontre sua armação · ${n + 1} de ${PASSOS.length}</p><div class="quiz-barra"><i style="width:${((n + 1) / PASSOS.length) * 100}%"></i></div>
      <h2>${p.pergunta}</h2><div class="quiz-ops">${p.ops.map(([v, t, c]) => `<button type="button" data-v="${v}">${c ? `<i style="--c:${c}"></i>` : ''}${t}</button>`).join('')}</div>
      ${n ? '<button class="link" data-atras>Voltar</button>' : ''}`;
    $('.quiz-ops button', el).focus();
  };
  const fim = () => {
    const todosP = visiveis(), ordem = (a, b) => (total(b.id) > 0) - (total(a.id) > 0);
    let ps = todosP.filter((p) => serve(p, r)).sort(ordem), perto = false;
    if (!ps.length) { perto = true; ps = todosP.filter((p) => serve(p, { uso: r.uso, formato: r.formato })).sort(ordem); }
    if (!ps.length) ps = todosP.filter((p) => serve(p, { uso: r.uso })).sort(ordem);
    const q = new URLSearchParams(); if (r.uso) q.set('tipo', r.uso === 'sol' ? 'Solar' : 'Receituário'); if (r.formato) q.set('formato', r.formato); if (r.cor && !perto) q.set('cor', r.cor);
    const resumo = [r.uso && { sol: 'sol', leitura: 'leitura', grau: 'receituário' }[r.uso], r.formato && FORMATOS[r.formato].nome.toLowerCase(), r.cor].filter(Boolean).join(', ');
    el.innerHTML = `<p class="olho">Sua seleção</p><h2>${ps.length ? (perto ? 'Não há essa cor hoje. Veja o mais próximo.' : `${ps.length} ${ps.length === 1 ? 'peça combina' : 'peças combinam'} com você.`) : 'Nada parecido hoje.'}</h2>
      <div class="quiz-res">${ps.slice(0, 4).map((p) => cartao(p)).join('')}</div>
      <div class="quiz-pe">${ps.length > 4 ? `<a class="btn cheio seta" href="colecao.html?${q}">Ver as ${ps.length}</a>` : ''}
        <a class="btn whats" target="_blank" rel="noopener" href="${whats(`Olá! Fiz o "Encontre sua armação" no site${resumo ? ` (${resumo})` : ''} e queria uma sugestão da curadoria.`)}">Pedir sugestão à curadoria</a>
        <button class="link" data-de-novo>Recomeçar</button></div>`;
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.quiz-ops button');
    if (b) { r[PASSOS[n].id] = b.dataset.v; n++; if (n < PASSOS.length) passo(); else fim(); }
    else if (e.target.closest('[data-atras]')) { n--; passo(); }
    else if (e.target.closest('[data-de-novo]')) { n = 0; for (const k in r) delete r[k]; passo(); }
  });
  passo();
}

/* ---------- curadoria pelo WhatsApp ---------- */
export function concierge() {
  const favs = lista(), comFavs = favs.length ? `\nJá separei: ${favs.slice(0, 5).map((p) => p.nome).join('; ')}.` : '';
  const ops = [
    ['Quero ajuda para escolher', `Olá! Estou no site e queria ajuda da curadoria para escolher um óculos.${comFavs}`],
    ['Quero ver uma peça no quiosque', `Olá! Queria passar no quiosque para experimentar.${comFavs}\nQual o melhor horário?`],
    ['É para presente', 'Olá! Estou procurando um óculos para presentear e queria uma sugestão.'],
    ['Tenho uma receita de grau', 'Olá! Tenho uma receita e queria saber quais armações vocês indicam.'],
  ];
  folha(`<h2>Fale com a curadoria</h2><p>Quem responde é a equipe do quiosque, pelo WhatsApp. Escolha por onde começar: a mensagem já vai escrita.</p>
    <div class="conc-ops">${ops.map(([t, m]) => `<a target="_blank" rel="noopener" href="${whats(m)}"><span>${t}</span><i aria-hidden="true">→</i></a>`).join('')}</div>
    <button class="btn" data-quiz>Prefiro responder três perguntas</button>`, 'conc');
}
export { fecharFolha, $$ };
