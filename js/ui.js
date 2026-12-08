// Peças comuns a todas as páginas: topo, rodapé, sacola de demonstração,
// transição em túnel entre os dois mundos, revelações por recorte e cartões.
import { MARCA, LOJAS, brl, whats } from './config.js';
import { selo, de, achar as porId, nomeMarca, precoHtml, precoFinal, banners, aoMudar } from './estoque.js';

export const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const CELULAR = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
export const temWebGL = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; } })();
// o módulo 3D é buscado só depois do primeiro desenho da página
export const carregar3D = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(() => ok(import('./oculos3d.js')), 0)));
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const MUNDO = document.body.dataset.mundo || 'visionari';
const nomeMin = MARCA.nome.toLowerCase();

// ---------- nome da marca: vem só de config.js ----------
export function aplicarMarca(raiz = document) {
  $$('[data-marca]', raiz).forEach((e) => (e.textContent = e.dataset.marca === 'min' ? nomeMin : MARCA.nome));
  $$('[data-marca-antiga]', raiz).forEach((e) => (e.textContent = MARCA.nomeAntigo));
}
document.title = document.title.replace(/\{marca\}/g, MARCA.nome);

// ---------- topo ----------
const ICONE = {
  busca: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  coracao: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
  sacola: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
};
function topo() {
  const h = document.createElement('header'); h.className = 'topo';
  const pag = document.body.dataset.pagina;
  const link = (href, txt, id, extra = '') => `<a href="${href}" ${pag === id ? 'aria-current="page"' : ''} ${extra}>${txt}</a>`;
  h.innerHTML = `${MUNDO === 'ozi' ? '' : '<a class="faixa" hidden></a>'}<div class="topo-barra">
    <a class="topo-logo" href="index.html" ${MUNDO === 'ozi' ? 'data-tunel="visionari"' : ''} aria-label="Visionari — início">
      <img src="img/marca/${MUNDO === 'ozi' ? 'logo-black' : 'logo-white'}.webp" alt="Visionari" width="640" height="227"></a>
    <nav class="topo-nav" aria-label="Principal">
      ${link('colecao.html', 'Coleção', 'colecao')}
      ${link('ozi.html', `<span class="logo-ozi">${nomeMin}</span><i>novo</i>`, 'ozi', MUNDO === 'ozi' ? '' : 'data-tunel="ozi"')}
      ${link('index.html#lojas', 'Onde estamos', 'lojas')}
      ${link('guia.html', 'Qual é o meu grau?', 'guia')}
    </nav>
    <div class="topo-acoes">
      <a href="colecao.html#busca" aria-label="Buscar por cor e formato">${ICONE.busca}</a>
      <button type="button" class="btn-fav" aria-label="Abrir favoritos">${ICONE.coracao}<b hidden>0</b></button>
      <button type="button" class="btn-sacola" aria-label="Abrir sacola">${ICONE.sacola}<b>0</b></button>
      <button type="button" class="btn-menu" aria-expanded="false" aria-label="Abrir menu"><span></span><span></span></button>
    </div></div>`;
  document.body.prepend(h);
  const faixa = () => {
    const f = $('.faixa', h), b = banners().faixa;
    if (f) { f.hidden = !(b.ativo && b.texto); f.textContent = b.texto; f.href = b.link || '#'; if (/ozi\.html/.test(b.link)) f.dataset.tunel = 'ozi'; else delete f.dataset.tunel; }
    document.documentElement.style.setProperty('--cabeca', h.offsetHeight + 'px');
  };
  faixa(); aoMudar(faixa); addEventListener('resize', faixa);
  const btn = $('.btn-menu', h);
  btn.addEventListener('click', () => { const a = h.classList.toggle('aberto'); btn.setAttribute('aria-expanded', a); document.documentElement.classList.toggle('travado', a); });
  $$('.topo-nav a', h).forEach((a) => a.addEventListener('click', () => { h.classList.remove('aberto'); document.documentElement.classList.remove('travado'); }));
  $('.btn-sacola', h).addEventListener('click', abrirSacola);
  let y0 = 0;
  addEventListener('scroll', () => { const y = scrollY; h.classList.toggle('rolou', y > 30); h.classList.toggle('some', y > y0 && y > 500 && !h.classList.contains('aberto')); y0 = y; }, { passive: true });
}

function rodape() {
  const f = document.createElement('footer'); f.className = 'rodape';
  f.innerHTML = `
    <div class="rodape-grade">
      <div><img src="img/marca/logo-white.webp" alt="Visionari" width="160" height="57" loading="lazy"><p>Para quem vê diferente.</p></div>
      <div><h4>Loja</h4><a href="colecao.html">Todos os produtos</a><a href="ozi.html" ${MUNDO === 'ozi' ? '' : 'data-tunel="ozi"'}>${MARCA.nome}</a><a href="guia.html">Qual é o meu grau?</a><a href="index.html#lojas">Onde estamos</a></div>
      <div><h4>Onde estamos</h4>${LOJAS.map((l) => `<p><b>${l.marca}</b> · ${l.local}</p>`).join('')}<p>Seg a sáb 10h–22h · dom e feriados 12h–20h</p></div>
      <div><h4>Contato</h4><a href="ozi.html#revenda">Revenda para óticas</a><a href="mailto:atendimento@visionari.com.br">atendimento@visionari.com.br</a></div>
    </div>
    <div class="rodape-base">
      <p>VISIONARI BR LTDA · CNPJ 62.092.504/0001-36</p>
      <p class="aviso-demo">Protótipo de navegação: estoque, sacola e reservas são de demonstração.</p>
      <p class="patron">Protótipo por Rafael Paterlini</p>
    </div>`;
  document.body.append(f);
}

// ---------- avisos e folhas ----------
let tAviso;
export function aviso(msg) {
  let a = $('.aviso'); if (!a) { a = document.createElement('div'); a.className = 'aviso'; a.setAttribute('role', 'status'); document.body.append(a); }
  a.textContent = msg; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3200);
}
export function folha(html, classe = '') {
  fecharFolha();
  const f = document.createElement('div'); f.className = 'folha ' + classe;
  f.innerHTML = `<div class="folha-fundo" data-fechar></div><div class="folha-caixa" role="dialog" aria-modal="true"><button class="folha-x" data-fechar aria-label="Fechar">×</button>${html}</div>`;
  document.body.append(f); document.documentElement.classList.add('travado');
  f.addEventListener('click', (e) => { if (e.target.closest('[data-fechar]')) fecharFolha(); });
  requestAnimationFrame(() => f.classList.add('on'));
  $('.folha-x', f).focus();
  return f;
}
export function fecharFolha() { const f = $('.folha'); if (f) { f.remove(); document.documentElement.classList.remove('travado'); } }
addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharFolha(); });

// ---------- sacola (demonstração) ----------
const CH_SACOLA = 'visionari-demo-sacola';
export const lerSacola = () => { try { return JSON.parse(localStorage.getItem(CH_SACOLA)) || []; } catch { return []; } };
function gravarSacola(itens) { try { localStorage.setItem(CH_SACOLA, JSON.stringify(itens)); } catch { /* sem armazenamento */ } contarSacola(); }
function contarSacola() { const b = $('.btn-sacola b'); if (b) { const n = lerSacola().reduce((s, i) => s + i.qtd, 0); b.textContent = n; b.hidden = n === 0; } }
export function porNaSacola(item) {
  const itens = lerSacola();
  const igual = itens.find((i) => i.id === item.id && i.grau === item.grau && !!i.presente === !!item.presente);
  if (igual) igual.qtd += item.qtd; else itens.push(item);
  gravarSacola(itens); $('.btn-sacola')?.classList.add('pulo'); setTimeout(() => $('.btn-sacola')?.classList.remove('pulo'), 600);
}
function abrirSacola() {
  const itens = lerSacola();
  const linhas = itens.map((i, n) => { const p = porId(i.id); if (!p) return ''; return `
    <li><img src="${p.fotos[0]}" alt="" width="72" height="54"><div><b>${p.nome}</b>
    <small>${[i.grau && 'Grau ' + i.grau, i.presente && 'Para presente', 'Qtd ' + i.qtd].filter(Boolean).join(' · ')}</small></div>
    <span>${brl(precoFinal(p) * i.qtd)}</span><button data-tirar="${n}" aria-label="Remover">×</button></li>`; }).join('');
  const tot = itens.reduce((s, i) => s + (porId(i.id) ? precoFinal(porId(i.id)) : 0) * i.qtd, 0);
  const f = folha(`<h2>Sacola</h2>${itens.length ? `<ul class="sacola-lista">${linhas}</ul>
    <p class="sacola-total"><span>Total</span><b>${brl(tot)}</b></p>
    <button class="btn whats largo" data-finalizar>Finalizar pelo WhatsApp</button>
    <p class="nota">O pedido abre no WhatsApp da Visionari, já escrito. A equipe confirma a peça, combina a entrega ou retirada e envia o pagamento.</p>` : '<p>Sua sacola está vazia.</p><a class="btn cheio" href="colecao.html">Ver a coleção</a>'}`, 'lateral');
  f.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tirar]'); if (t) { const it = lerSacola(); it.splice(+t.dataset.tirar, 1); gravarSacola(it); abrirSacola(); }
    if (e.target.closest('[data-finalizar]')) {
      const its = lerSacola().filter((i) => porId(i.id)); if (!its.length) return;
      const total = its.reduce((s, i) => s + precoFinal(porId(i.id)) * i.qtd, 0);
      const msg = 'Olá! Quero finalizar meu pedido pelo site:\n' + its.map((i) => { const p = porId(i.id);
        return `• ${p.nome}${p.codigo ? ` (cód. ${p.codigo})` : ''}${i.grau ? `, grau ${i.grau}` : ''} — ${i.qtd} un.${i.presente ? ' (é presente)' : ''} — ${brl(precoFinal(p) * i.qtd)}`; }).join('\n') + `\nTotal: ${brl(total)}\nComo combinamos o pagamento e a entrega?`;
      mostrarReserva(msg, 'Seu pedido, pronto para enviar', 'O pedido abre no WhatsApp da Visionari, já escrito. A equipe confirma a peça, combina a entrega ou retirada e envia o link de pagamento ou o Pix.');
    }
  });
}

// ---------- avise-me e reserva pelo WhatsApp ----------
export function aviseMe(oque) {
  const f = folha(`<h2>Avise-me quando chegar</h2><p>${oque}</p>
    <label class="campo"><span>Seu WhatsApp ou e-mail</span><input type="text" inputmode="email" placeholder="(11) 9…" autocomplete="off"></label>
    <button class="btn cheio largo" data-ok>Quero ser avisado</button>
    <p class="nota">Demonstração: nada é enviado nem guardado. No site final, o aviso sai sozinho quando a equipe marca "chegou hoje" no painel.</p>`);
  $('[data-ok]', f).addEventListener('click', () => { fecharFolha(); aviso('Pronto. Avisaremos assim que chegar (demonstração).'); });
}

export function mostrarReserva(msg, titulo = 'Sua reserva, pronta para enviar', texto = 'A mensagem abre no WhatsApp da Visionari, já escrita. A equipe confirma e separa a peça.') {
  folha(`<h2>${titulo}</h2><p>${texto}</p>
    <div class="bolha" id="msg-reserva"></div>
    <a class="btn whats largo" id="abrir-zap" target="_blank" rel="noopener" href="${whats(msg)}">Abrir o WhatsApp</a>
    <p class="nota">Protótipo: a mensagem é real, mas o estoque mostrado é de demonstração.</p>`);
  $('#msg-reserva').textContent = msg;
}


// ---------- favoritos, comparação, quiz e curadoria (módulo à parte, sob demanda) ----------
const CH_FAVS = 'visionari-demo-favoritos';
export const lerFavs = () => { try { return JSON.parse(localStorage.getItem(CH_FAVS)) || []; } catch { return []; } };
export function gravarFavs(f) { try { localStorage.setItem(CH_FAVS, JSON.stringify(f)); } catch { /* sem armazenamento */ } pintarFavs(); }
function pintarFavs() {
  const f = lerFavs(), b = $('.btn-fav b'); if (b) { b.textContent = f.length; b.hidden = !f.length; }
  $$('[data-fav]').forEach((e) => e.setAttribute('aria-pressed', f.includes(e.dataset.fav)));
}
const descoberta = () => import('./descoberta.js');
function acaoDescoberta(e) {
  const alvo = (s) => e.target.closest(s);
  const fav = alvo('[data-fav]');
  if (fav) { e.preventDefault(); e.stopPropagation(); descoberta().then((m) => m.alternarFav(fav.dataset.fav)); return true; }
  if (alvo('.btn-fav')) { descoberta().then((m) => m.abrirFavoritos()); return true; }
  if (alvo('[data-quiz]')) { e.preventDefault(); descoberta().then((m) => m.quiz()); return true; }
  if (alvo('[data-concierge]')) { e.preventDefault(); descoberta().then((m) => m.concierge()); return true; }
  return false;
}
document.addEventListener('click', acaoDescoberta, true);
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('span[data-fav]')) acaoDescoberta(e); });
addEventListener('storage', (e) => { if (e.key === CH_FAVS) pintarFavs(); });
function botaoCuradoria() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'curadoria'; b.dataset.concierge = '';
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M4 19.5 5.2 15A8 8 0 1 1 9 18.8L4 19.5Z"/></svg><span>Fale com a curadoria</span>';
  document.body.append(b);
}

// ---------- cartão de produto ----------
export function cartao(p, { genio = false } = {}) {
  const s = selo(p.id), e = de(p.id);
  return `<a class="cartao" href="produto.html?id=${p.id}" data-id="${p.id}" ${genio ? 'data-genio' : ''}>
    <div class="cartao-foto ${p.fotos[0].includes('img/light/') && !p.fotos[0].includes('armacao') ? 'kitfoto' : ''}"><span class="fav" role="button" tabindex="0" data-fav="${p.id}" aria-pressed="${lerFavs().includes(p.id)}" aria-label="Guardar nos favoritos">${ICONE.coracao}</span><img src="${p.fotos[0]}" alt="${p.nome}" loading="lazy" width="600" height="430">
      <span class="chips">${e.novo ? '<span class="chip novo">Chegou hoje</span>' : ''}${e.promo ? `<span class="chip promo">−${e.promo}%</span>` : ''}${e.destaque ? '<span class="chip destaque">Destaque</span>' : ''}</span></div>
    <div class="cartao-info"><small>${nomeMarca(p)} · ${p.categoria}</small><h3>${p.nome}</h3>
      <p class="preco">${precoHtml(p)}</p><p class="selo ${s.estado}"><i></i>${s.texto}</p></div></a>`;
}

// ---------- revelações por recorte (clip-path) ----------
export function observarRecortes(raiz = document) {
  const els = $$('.recorte, .surge', raiz).filter((e) => !e.classList.contains('visto'));
  if (CALMO || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('visto')); return; }
  // um elemento totalmente recortado (clip-path) não "cruza" a tela para o observador:
  // por isso quem é observado é o pai do recorte.
  const grupos = new Map();
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { grupos.get(en.target).forEach((e) => e.classList.add('visto')); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  els.forEach((e) => { const a = e.classList.contains('recorte') ? e.parentElement : e; if (!grupos.has(a)) { grupos.set(a, []); io.observe(a); } grupos.get(a).push(e); });
}

// ---------- túnel entre Visionari e o mundo da marca própria ----------
const CORES_TUNEL = { ozi: ['#FFE600', '#D4643F', '#2E4E7E', '#F4E9DD', '#5A6B3E', '#6B1E32'], visionari: ['#ffffff', '#bdbdbd', '#f3f1ec', '#8a8a8a'] };
const FUNDO = { ozi: '#F4E9DD', visionari: '#0d0d0c' };
function desenharTunel(mundo, modo, fim) {
  const c = document.createElement('canvas'); c.className = 'tunel'; document.body.append(c);
  const g = c.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 1.5);
  const W = (c.width = innerWidth * dpr), H = (c.height = innerHeight * dpr), cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy);
  const cores = CORES_TUNEL[mundo], n = innerWidth < 760 ? 150 : 320;
  const est = Array.from({ length: n }, (_, i) => ({ a: Math.random() * 6.283, r: Math.random() * R, v: 0.4 + Math.random(), cor: cores[i % cores.length], l: 1 + Math.random() * 2.5 }));
  const dur = modo === 'entrar' ? 780 : 620, t0 = performance.now();
  const origem = FUNDO[mundo === 'ozi' ? 'visionari' : 'ozi'];
  (function quadro(t) {
    const k = Math.min(1, (t - t0) / dur);
    const vel = modo === 'entrar' ? 0.004 + k * k * 0.16 : 0.12 * (1 - k) ** 2 + 0.002;
    if (modo === 'entrar') { g.globalAlpha = 0.25 + k * 0.2; g.fillStyle = origem; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    else { g.clearRect(0, 0, W, H); g.globalAlpha = (1 - k) ** 1.5; g.fillStyle = FUNDO[mundo]; g.fillRect(0, 0, W, H); }
    for (const e of est) {
      const r0 = e.r; e.r *= 1 + vel * e.v; if (e.r > R * 1.1) { e.r = 4 + Math.random() * 40; continue; }
      const co = Math.cos(e.a), si = Math.sin(e.a);
      g.strokeStyle = e.cor; g.lineWidth = e.l * dpr * (0.4 + e.r / R * 2.2);
      g.beginPath(); g.moveTo(cx + co * r0, cy + si * r0); g.lineTo(cx + co * (e.r + 2), cy + si * (e.r + 2)); g.stroke();
    }
    if (modo === 'entrar' && k > 0.55) { // a boca do túnel abre na cor do destino
      const kk = (k - 0.55) / 0.45; g.fillStyle = FUNDO[mundo]; g.beginPath(); g.arc(cx, cy, R * 1.05 * kk ** 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    if (k < 1) requestAnimationFrame(quadro); else fim(c);
  })(t0);
}
export function tunel(destino, mundo) {
  try { sessionStorage.setItem('tunel', mundo); } catch { /* segue sem o efeito de chegada */ }
  if (CALMO) { location.href = destino; return; }
  document.documentElement.classList.add('travado');
  desenharTunel(mundo, 'entrar', () => { location.href = destino; });
}
function chegada() {
  let m = null; try { m = sessionStorage.getItem('tunel'); sessionStorage.removeItem('tunel'); } catch { /* nada */ }
  if (m !== MUNDO || CALMO) return;
  desenharTunel(MUNDO, 'sair', (c) => c.remove());
}
// se o visitante voltar pelo botão do navegador, a página não fica presa atrás do túnel
addEventListener('pageshow', (e) => { if (e.persisted) { $$('.tunel').forEach((c) => c.remove()); document.documentElement.classList.remove('travado'); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-tunel]'); if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); tunel(a.getAttribute('href'), a.dataset.tunel);
});

// ---------- partida ----------
topo(); rodape(); aplicarMarca(); contarSacola(); pintarFavs(); botaoCuradoria(); chegada(); observarRecortes();
// pré-busca das próximas páginas, quando o navegador estiver livre: o clique seguinte abre na hora
const livre = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 400));
livre(() => {
  if (navigator.connection?.saveData) return;
  const prox = MUNDO === 'ozi' ? ['index.html', 'colecao.html', 'js/home.js'] : ['ozi.html', 'colecao.html', 'produto.html', 'js/ozi.js', 'js/produto.js', 'js/colecao.js'];
  for (const u of prox) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.append(l); }
});
document.documentElement.classList.add('js');
