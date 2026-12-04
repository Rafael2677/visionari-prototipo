// Painel da equipe: um lugar SEPARADO do site dos clientes (/equipe/), que o alimenta.
// Demonstração, sem login real: estoque, produtos, promoções,
// novidades e banners. Tudo grava no navegador e a vitrine reflete na hora.
import { MARCA, CANAIS, POUCAS, brl } from './config.js';
import { todos, achar, de, alterar, publicar, editar, remover, resetar, aoMudar, banners, salvarBanners, BANNERS_PADRAO, nomeMarca, precoFinal, somaCanal, visiveis } from './estoque.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const img = (f) => (f.startsWith('data:') ? f : '../' + f); // o painel mora em /equipe/
const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tira = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const curto = (p) => p.nome.split(' — ').slice(0, 2).join(' ');
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* segue */ } };
const lembra = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

// aviso com "Desfazer"
let tAviso;
function aviso(msg, desfazer) {
  let a = $('.eq-aviso'); if (!a) { a = document.createElement('div'); a.className = 'eq-aviso'; a.setAttribute('role', 'status'); document.body.append(a); }
  a.innerHTML = `<i></i><span>${esc(msg)}</span>${desfazer ? '<button type="button">Desfazer</button>' : ''}`;
  if (desfazer) $('button', a).addEventListener('click', () => { desfazer(); a.classList.remove('on'); });
  a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), desfazer ? 5200 : 3200);
}

// porta de entrada (demonstração, sem login real)
try { if (sessionStorage.getItem('visionari-demo-equipe')) $('#porta').remove(); } catch { /* segue */ }
$('#porta-entrar')?.addEventListener('click', () => {
  try { sessionStorage.setItem('visionari-demo-equipe', '1'); } catch { /* segue */ }
  const p = $('#porta'); p.classList.add('saindo'); setTimeout(() => p.remove(), CALMO ? 0 : 480);
});

let minha = lembra('visionari-demo-minha-loja') || 'cj';
let aba = 'estoque';

// ---------- o site dos clientes, ao vivo, ao lado ----------
const vit = $('#vitrine'), quadro = $('#quadro');
const URLS = { estoque: '../index.html#hoje', produtos: '../colecao.html', promos: '../colecao.html?ver=promo', banners: '../index.html' };
let quer = URLS.estoque, tPulso;
const vitrineAberta = () => !vit.hidden;
function levar(url) { if (url) quer = url; $('#vitrine-fora').href = quer; if (vitrineAberta() && quadro.dataset.em !== quer) { quadro.dataset.em = quer; quadro.src = quer; } }
function abrirVitrine(sim, url) {
  vit.hidden = !sim; document.body.classList.toggle('com-vitrine', sim);
  $('#ver-site').setAttribute('aria-expanded', sim); $('#ver-site span').textContent = sim ? 'Fechar o site' : 'Ver o site ao vivo';
  guarda('visionari-demo-vitrine', sim ? '1' : '0'); if (sim) levar(url);
}
$('#ver-site').addEventListener('click', () => abrirVitrine(!vitrineAberta()));
$('#vitrine-fechar').addEventListener('click', () => abrirVitrine(false));
document.addEventListener('click', (e) => { const a = e.target.closest('a[target=vitrine]'); if (!a) return; e.preventDefault(); abrirVitrine(true, a.getAttribute('href')); });
function pulso() { // mostra que a mudança chegou ao site
  for (const el of [$('#eq-vivo'), vit]) { el.classList.remove('pulso'); void el.offsetWidth; el.classList.add('pulso'); }
  $('#vitrine-estado').textContent = 'Atualizado agora'; clearTimeout(tPulso); tPulso = setTimeout(() => ($('#vitrine-estado').textContent = 'Site dos clientes · ao vivo'), 2200);
}

// ---------- abas ----------
$('.painel-abas').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; aba = b.dataset.aba;
  $$('.painel-abas button').forEach((x) => x.setAttribute('aria-selected', x === b));
  $$('.painel section').forEach((s) => (s.hidden = s.id !== 'aba-' + aba));
  scrollTo({ top: 0 }); levar(URLS[aba]);
});
addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { const b = $(`#aba-${aba} input[type=search]`); if (b) { e.preventDefault(); b.focus(); } } });

// ---------- agora nas lojas (e "estou nesta loja") ----------
function conta(el, v) {
  const a = +el.dataset.v || 0; el.dataset.v = v;
  if (CALMO || a === v) { el.textContent = v; return; }
  const t0 = performance.now(), f = (t) => { const k = Math.min(1, (t - t0) / 500); el.textContent = Math.round(a + (v - a) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
$('#agora').innerHTML = CANAIS.map((c) => `<button type="button" class="loja-agora" data-loja="${c.id}" aria-pressed="false">
    <span class="la-nome">${c.curto}</span><span class="la-num"><b data-n>0</b> peças</span><span class="la-alerta" data-a></span><span class="la-aqui"></span></button>`).join('') +
  `<div class="loja-agora site"><span class="la-nome">No site agora</span><span class="la-num"><b data-n>0</b> à mostra</span><span class="la-alerta" data-a></span><span class="la-aqui" data-f></span></div>`;
$('#agora').addEventListener('click', (e) => { const b = e.target.closest('[data-loja]'); if (!b || b.dataset.loja === minha) return; minha = b.dataset.loja; guarda('visionari-demo-minha-loja', minha); filtro = 'todas'; tudo(); aviso(`Você está em: ${CANAIS.find((c) => c.id === minha).curto}.`); });
function agora() {
  const vis = visiveis();
  for (const c of CANAIS) {
    const el = $(`[data-loja=${c.id}]`), z = vis.filter((p) => de(p.id)[c.id] === 0).length, pc = vis.filter((p) => { const n = de(p.id)[c.id]; return n > 0 && n <= POUCAS; }).length;
    conta($('[data-n]', el), somaCanal(c.id)); el.setAttribute('aria-pressed', c.id === minha);
    $('[data-a]', el).innerHTML = `<em class="zero">${z} zeradas</em><em class="pouco">${pc} acabando</em>`;
    $('.la-aqui', el).textContent = c.id === minha ? 'Você está aqui' : 'Tocar para trocar';
  }
  const s = $('.loja-agora.site'), pr = vis.filter((p) => de(p.id).promo > 0).length, nv = vis.filter((p) => de(p.id).novo).length;
  conta($('[data-n]', s), vis.length); $('[data-a]', s).innerHTML = `<em>${pr} em promoção</em><em>${nv} novidades</em>`;
  $('[data-f]', s).textContent = banners().faixa.ativo ? 'Faixa de anúncio ligada' : 'Faixa de anúncio desligada';
  const zm = vis.filter((p) => de(p.id)[minha] === 0).length;
  $('#n-estoque').hidden = !zm; $('#n-estoque').textContent = zm; $('#n-promos').hidden = !pr; $('#n-promos').textContent = pr;
}

// ---------- estoque ----------
let filtro = 'todas'; const visto = new Map();
const FILTROS = [
  ['todas', 'Todas', () => true],
  ['pouco', 'Acabando aqui', (s) => s[minha] > 0 && s[minha] <= POUCAS],
  ['zero', 'Zeradas aqui', (s) => s[minha] === 0],
  ['novo', 'Chegou hoje', (s) => !!s.novo],
  ['promo', 'Em promoção', (s) => s.promo > 0],
  ['oculto', 'Escondidas', (s) => !!s.oculto],
];
const nivel = (n) => `<span class="nivel ${n === 0 ? 'zero' : n <= POUCAS ? 'pouco' : 'ok'}" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function estoque() {
  const termo = tira($('#e-busca').value).split(/\s+/).filter(Boolean);
  const base = todos().filter((p) => termo.every((t) => tira(p.nome + ' ' + nomeMarca(p)).includes(t)));
  $('#e-filtros').innerHTML = FILTROS.map(([id, r, f]) => `<button type="button" class="chip-f ${id}" data-f="${id}" aria-pressed="${id === filtro}">${r} <b>${base.filter((p) => f(de(p.id))).length}</b></button>`).join('');
  const f = FILTROS.find((x) => x[0] === filtro)[2], lista = base.filter((p) => f(de(p.id)));
  const foco = document.activeElement?.closest?.('#e-lista') ? [document.activeElement.closest('.peca')?.dataset.id, document.activeElement.dataset.c, document.activeElement.dataset.d, document.activeElement.dataset.m] : null;
  const partes = (p) => {
    const s = de(p.id), tot = s.cj + s.ig + s.on;
    const estado = s.oculto ? ['fora', 'Fora do site'] : tot === 0 ? ['zero', 'Esgotada no site'] : ['ok', 'No site'];
    return { oculto: !!s.oculto, sobre: `<span class="peca-estado ${estado[0]}"><i></i>${estado[1]}</span>
        <span class="peca-selos">${s.novo ? '<em>Chegou hoje</em>' : ''}${s.promo ? `<em class="promo">−${s.promo}%</em>` : ''}</span>`, dados: `<h3>${esc(p.nome)}<small>${nomeMarca(p)} · ${brl(precoFinal(p))}</small></h3>
      <div class="canais">${CANAIS.map((c) => `<div class="canal ${c.id === minha ? 'minha' : ''}"><span class="canal-nome">${c.curto}${c.id === minha ? ' <u>você</u>' : ''}${nivel(s[c.id])}</span>
        <button type="button" data-c="${c.id}" data-d="-1" aria-label="Tirar uma de ${c.curto}" ${s[c.id] === 0 ? 'disabled' : ''}>−</button><output data-k="${c.id}" class="${s[c.id] === 0 ? 'zero' : s[c.id] <= POUCAS ? 'pouco' : ''}">${s[c.id]}</output><button type="button" data-c="${c.id}" data-d="1" aria-label="Pôr uma em ${c.curto}">+</button></div>`).join('')}</div>
      <div class="marcas-item">
        <button type="button" class="liga" data-m="novo" aria-pressed="${!!s.novo}">Chegou hoje</button>
        <button type="button" class="liga" data-m="destaque" aria-pressed="${!!s.destaque}">Destacar</button>
        <button type="button" class="liga perigo" data-m="oculto" aria-pressed="${!!s.oculto}">${s.oculto ? 'Escondida' : 'Esconder'}</button>
      </div>` }; };
  const cartoes = $$('#e-lista .peca');
  if (lista.length && cartoes.length === lista.length && cartoes.every((c, i) => c.dataset.id === lista[i].id)) {
    cartoes.forEach((c, i) => { const p = lista[i], x = partes(p), f = $('.peca-foto img', c); c.classList.toggle('oculto', x.oculto); if (f.getAttribute('src') !== img(p.fotos[0])) f.src = img(p.fotos[0]); $('.peca-sobre', c).innerHTML = x.sobre; $('.peca-dados', c).innerHTML = x.dados; });
  } else $('#e-lista').innerHTML = lista.map((p) => { const x = partes(p); return `<article class="peca ${x.oculto ? 'oculto' : ''}" data-id="${p.id}"><div class="peca-foto"><img src="${img(p.fotos[0])}" alt="" loading="lazy" width="300" height="216"><span class="peca-sobre">${x.sobre}</span></div><div class="peca-dados">${x.dados}</div></article>`; }).join('') || '<p class="nota vazio">Nenhuma peça aqui. Troque o filtro ou a busca.</p>';
  // o número que mudou "salta", inclusive quando a mudança vem de outro aparelho/aba
  for (const p of lista) { const s = de(p.id), a = visto.get(p.id); if (a) for (const c of CANAIS) if (a[c.id] !== s[c.id]) $(`.peca[data-id="${CSS.escape(p.id)}"] output[data-k=${c.id}]`)?.classList.add(s[c.id] > a[c.id] ? 'sobe' : 'desce'); }
  for (const p of todos()) { const s = de(p.id); visto.set(p.id, { cj: s.cj, ig: s.ig, on: s.on }); }
  if (foco?.[0]) { const alvo = $(`.peca[data-id="${CSS.escape(foco[0])}"] ${foco[3] ? `[data-m=${foco[3]}]` : `[data-c=${foco[1]}][data-d="${foco[2]}"]`}`); if (alvo && !alvo.disabled) alvo.focus({ preventScroll: true }); }
}
$('#e-busca').addEventListener('input', estoque);
$('#e-filtros').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { filtro = b.dataset.f; estoque(); } });
const FALA = {
  novo: ['Selo "Chegou hoje" ligado no site.', 'Selo "Chegou hoje" desligado.'],
  destaque: ['Peça em destaque na vitrine.', 'Destaque retirado.'],
  oculto: ['Escondida: os clientes não veem mais esta peça.', 'A peça voltou a aparecer no site.'],
};
$('#e-lista').addEventListener('click', (e) => {
  const item = e.target.closest('.peca'); if (!item) return; const id = item.dataset.id, s = de(id);
  const passo = e.target.closest('[data-c]'), liga = e.target.closest('[data-m]');
  if (passo) {
    const c = passo.dataset.c, antes = s[c], depois = Math.max(0, Math.min(99, antes + +passo.dataset.d)); if (depois === antes) return;
    alterar(id, { [c]: depois });
    aviso(`${CANAIS.find((x) => x.id === c).curto}: ${antes} → ${depois}. Já está no site.`, () => alterar(id, { [c]: antes }));
  }
  if (liga) { const m = liga.dataset.m, v = !s[m]; alterar(id, { [m]: v }); aviso(FALA[m][v ? 0 : 1], () => alterar(id, { [m]: !v })); }
});

// ---------- produtos ----------
let fotoNova = null, editando = null;
function lerImagem(arquivo, max = 1100) {
  return new Promise((ok, erro) => {
    const im = new Image(), url = URL.createObjectURL(arquivo);
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82)); };
    im.onerror = erro; im.src = url;
  });
}
function cartaoPrevia() { // o cartão como vai aparecer no site, enquanto se digita
  const marca = { propria: MARCA.nome, illesteva: 'Illesteva', outra: 'Visionari' }[$('#np-marca').value], preco = parseFloat($('#np-preco').value);
  $('#np-c-nome').textContent = $('#np-nome').value.trim() || 'Nome do produto';
  $('#np-c-meta').textContent = `${marca} · ${preco > 0 ? brl(preco) : 'R$ 0,00'}`;
  $('#np-c-selo').hidden = !!editando || !$('#np-novo').checked;
}
$('#novo-produto').addEventListener('input', cartaoPrevia);
$('#np-foto').addEventListener('change', async (e) => { const a = e.target.files[0]; if (!a) return; try { fotoNova = await lerImagem(a); $('#np-previa').src = fotoNova; } catch { aviso('Não consegui ler essa imagem.'); } });
function limparForm() {
  editando = null; fotoNova = null; $('#novo-produto').reset(); $('#np-previa').src = '../img/marca/sem-foto.svg';
  $('#np-titulo').textContent = 'Publicar produto novo'; $('#np-publicar').textContent = 'Publicar no site'; $('#np-cancelar').hidden = true;
  $('#np-estoque-campos').hidden = false; $('#np-novo-linha').hidden = false; $('#novo-produto').classList.remove('editando'); cartaoPrevia();
}
$('#np-cancelar').addEventListener('click', limparForm);
$('#novo-produto').addEventListener('submit', () => {
  const nome = $('#np-nome').value.trim(), preco = parseFloat($('#np-preco').value);
  if (!nome || !(preco > 0)) { aviso('Preencha o nome e o preço.'); return; }
  const marca = $('#np-marca').value, cat = $('#np-cat').value, formato = $('#np-formato').value || undefined;
  const dados = { nome, preco, marca, categoria: cat, tipo: cat === 'Solar' ? 'sol' : 'leitura', descricao: $('#np-desc').value.trim() || undefined };
  if (formato) dados.formato = formato;
  if (fotoNova) dados.fotos = [fotoNova];
  if (editando) { const ok = editar(editando, dados); aviso(ok ? 'Produto atualizado no site.' : 'Atualizado, mas a foto é grande demais para a demonstração.'); }
  else {
    const id = publicar({ ...dados, estoque: { cj: +$('#np-cj').value || 0, ig: +$('#np-ig').value || 0, on: +$('#np-on').value || 0, novo: $('#np-novo').checked } });
    aviso(id ? 'Publicado. Já está na vitrine.' : 'Publicado, mas a foto é grande demais para guardar na demonstração.');
  }
  limparForm();
});
function produtos() {
  const termo = tira($('#p-busca').value).split(/\s+/).filter(Boolean);
  const lista = todos().filter((p) => termo.every((t) => tira(p.nome).includes(t)));
  $('#p-conta').textContent = `${todos().length} no total`;
  $('#p-lista').innerHTML = lista.map((p) => `<article class="peca mini" data-id="${p.id}">
    <div class="peca-foto"><img src="${img(p.fotos[0])}" alt="" loading="lazy" width="300" height="216"></div>
    <h3>${esc(p.nome)}<small>${nomeMarca(p)} · ${p.categoria} · ${brl(p.preco)}</small></h3>
    <div class="marcas-item"><button type="button" class="liga" data-a="editar">Editar</button><a class="liga" href="../produto.html?id=${p.id}" target="vitrine">Ver no site</a><button type="button" class="liga txt" data-a="tirar">Tirar do site</button></div></article>`).join('') || '<p class="nota vazio">Nenhum produto com esse nome.</p>';
}
$('#p-busca').addEventListener('input', produtos);
$('#p-lista').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return; const id = b.closest('.peca').dataset.id, p = achar(id);
  if (b.dataset.a === 'tirar') {
    if (b.dataset.certeza) { remover(id); aviso('Produto tirado do site.'); } else { b.dataset.certeza = 1; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { if (b.isConnected) { delete b.dataset.certeza; b.textContent = 'Tirar do site'; } }, 3500); }
    return;
  }
  editando = id; fotoNova = null;
  $('#np-titulo').textContent = 'Editar produto'; $('#np-publicar').textContent = 'Salvar alterações'; $('#np-cancelar').hidden = false;
  $('#np-nome').value = p.nome; $('#np-preco').value = p.preco; $('#np-marca').value = ['propria', 'illesteva'].includes(p.marca) ? p.marca : 'outra';
  $('#np-cat').value = p.categoria === 'Solar' ? 'Solar' : 'Receituário'; $('#np-formato').value = p.formato || ''; $('#np-desc').value = p.descricao || '';
  $('#np-previa').src = img(p.fotos[0]); $('#np-estoque-campos').hidden = true; $('#np-novo-linha').hidden = true;
  $('#novo-produto').classList.add('editando'); cartaoPrevia();
  if ($('#novo-produto').getBoundingClientRect().top < 0 || innerWidth < 980) { $('#novo-produto').scrollIntoView({ block: 'start' }); scrollBy(0, -130); }
});

// ---------- promoções e novidades ----------
function exemploPromo() {
  const alvo = $('#pr-alvo').value, pct = +$('#pr-pct').value; $('#pr-pct-v').textContent = pct;
  const lista = alvo.startsWith('marca:') ? todos().filter((p) => p.marca === alvo.slice(6)) : [achar(alvo)].filter(Boolean);
  const p = lista[0]; if (!p) { $('#pr-exemplo').textContent = ''; return; }
  $('#pr-exemplo').innerHTML = `${lista.length > 1 ? `${lista.length} peças. Exemplo: ` : ''}de <s>${brl(p.preco)}</s> por <b>${brl(Math.round(p.preco * (100 - pct)) / 100)}</b>`;
}
function promos() {
  const ops = `<option value="marca:propria">Toda a linha ${MARCA.nome}</option><option value="marca:illesteva">Toda a Illesteva</option>` + todos().map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('');
  for (const id of ['#pr-alvo', '#nv-alvo']) { const el = $(id), v = el.value; el.innerHTML = id === '#nv-alvo' ? todos().map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('') : ops; if (v) el.value = v; }
  const ativas = todos().filter((p) => de(p.id).promo > 0);
  $('#pr-conta').textContent = ativas.length ? `${ativas.length}` : 'nenhuma';
  $('#pr-lista').innerHTML = ativas.map((p) => `<article class="linha-p" data-id="${p.id}"><img src="${img(p.fotos[0])}" alt="" width="64" height="52">
    <h3>${esc(p.nome)}<small><b>−${de(p.id).promo}%</b> · de ${brl(p.preco)} por ${brl(precoFinal(p))}</small></h3>
    <button type="button" class="liga" data-fim>Encerrar</button></article>`).join('') || '<p class="nota">Nenhuma promoção no ar.</p>';
  exemploPromo();
}
$('#nova-promo').addEventListener('input', exemploPromo);
$('#nova-promo').addEventListener('submit', () => {
  const alvo = $('#pr-alvo').value, pct = Math.max(1, Math.min(90, +$('#pr-pct').value | 0));
  const lista = alvo.startsWith('marca:') ? todos().filter((p) => p.marca === alvo.slice(6)) : [achar(alvo)].filter(Boolean);
  if (!lista.length) return;
  lista.forEach((p) => alterar(p.id, { promo: pct }));
  if ($('#pr-faixa').checked) {
    const oque = alvo === 'marca:propria' ? `toda a linha ${MARCA.nome}` : alvo === 'marca:illesteva' ? 'toda a Illesteva' : curto(lista[0]);
    salvarBanners({ faixa: { ativo: true, texto: `${pct}% de desconto em ${oque}`, link: 'colecao.html?ver=promo' } });
  }
  aviso(`Promoção no ar em ${lista.length} ${lista.length === 1 ? 'peça' : 'peças'}.`);
});
$('#pr-lista').addEventListener('click', (e) => { if (e.target.closest('[data-fim]')) { alterar(e.target.closest('.linha-p').dataset.id, { promo: 0 }); aviso('Promoção encerrada. O preço voltou ao normal.'); } });
$('#nv-ok').addEventListener('click', () => {
  const p = achar($('#nv-alvo').value); if (!p) return;
  alterar(p.id, { novo: true, destaque: true, oculto: false });
  if ($('#nv-faixa').checked) salvarBanners({ faixa: { ativo: true, texto: `Chegou hoje: ${curto(p)}`, link: `produto.html?id=${p.id}` } });
  aviso('Novidade anunciada na vitrine.');
});

// ---------- banners ----------
const LINKS = [['colecao.html', 'Coleção inteira'], ['colecao.html?marca=propria', `Linha ${MARCA.nome}`], ['colecao.html?marca=illesteva', 'Illesteva'], ['colecao.html?ver=novo', 'O que chegou hoje'], ['colecao.html?ver=promo', 'Promoções'], ['ozi.html', `Mundo ${MARCA.nome}`], ['guia.html', 'Guia de grau'], ['index.html#lojas', 'Lojas']];
let fotoCamp = null;
function bannersForm() {
  const b = banners();
  $$('[data-links]').forEach((s) => { s.innerHTML = LINKS.map(([v, r]) => `<option value="${v}">${r}</option>`).join(''); });
  const por = (sel, link) => { if (![...sel.options].some((o) => o.value === link)) sel.insertAdjacentHTML('beforeend', `<option value="${esc(link)}">Página de um produto</option>`); sel.value = link; };
  $('#bf-ativo').checked = b.faixa.ativo; $('#bf-texto').value = b.faixa.texto; por($('#bf-link'), b.faixa.link);
  $('#bh-olho').value = b.heroi.olho; $('#bh-titulo').value = b.heroi.titulo; $('#bh-texto').value = b.heroi.texto; $('#bh-botao').value = b.heroi.botao; por($('#bh-link'), b.heroi.link);
  $('#bc-ativo').checked = b.campanha.ativo; $('#bc-olho').value = b.campanha.olho; $('#bc-titulo').value = b.campanha.titulo; $('#bc-texto').value = b.campanha.texto; $('#bc-botao').value = b.campanha.botao; por($('#bc-link'), b.campanha.link);
  $('#bc-previa').src = img(fotoCamp || b.campanha.imagem); previas();
}
function previas() {
  $('#bf-previa').textContent = ($('#bf-texto').value || '—') + ' →'; $('#bf-previa').style.opacity = $('#bf-ativo').checked ? 1 : 0.35;
  $('#bh-p-olho').textContent = $('#bh-olho').value; $('#bh-p-titulo').textContent = $('#bh-titulo').value; $('#bh-p-texto').textContent = $('#bh-texto').value;
}
$('#aba-banners').addEventListener('input', previas);
$('#bc-foto').addEventListener('change', async (e) => { const a = e.target.files[0]; if (!a) return; try { fotoCamp = await lerImagem(a, 1400); $('#bc-previa').src = fotoCamp; } catch { aviso('Não consegui ler essa imagem.'); } });
$('#b-faixa').addEventListener('submit', () => { salvarBanners({ faixa: { ativo: $('#bf-ativo').checked, texto: $('#bf-texto').value.trim(), link: $('#bf-link').value } }); aviso('Faixa atualizada no site.'); });
$('#b-heroi').addEventListener('submit', () => {
  const titulo = $('#bh-titulo').value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 3).join('\n');
  if (!titulo) { aviso('O título não pode ficar vazio.'); return; }
  salvarBanners({ heroi: { olho: $('#bh-olho').value.trim(), titulo, texto: $('#bh-texto').value.trim(), botao: $('#bh-botao').value.trim() || 'Explorar coleção', link: $('#bh-link').value } }); aviso('Abertura atualizada no site.');
});
$('#b-camp').addEventListener('submit', () => {
  const ok = salvarBanners({ campanha: { ativo: $('#bc-ativo').checked, olho: $('#bc-olho').value.trim(), titulo: $('#bc-titulo').value.trim(), texto: $('#bc-texto').value.trim(), botao: $('#bc-botao').value.trim() || 'Ver', link: $('#bc-link').value, imagem: fotoCamp || banners().campanha.imagem } });
  aviso(ok ? 'Campanha atualizada no site.' : 'Imagem grande demais para a demonstração; tente outra.'); fotoCamp = null;
});
$('#b-padrao').addEventListener('click', () => { fotoCamp = null; salvarBanners(structuredClone(BANNERS_PADRAO)); bannersForm(); aviso('Banners voltaram ao original.'); });

$('#pe-reset').addEventListener('click', (e) => {
  const b = e.currentTarget; if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { delete b.dataset.certeza; b.textContent = 'Recomeçar demo'; }, 3500); return; }
  delete b.dataset.certeza; b.textContent = 'Recomeçar demo'; resetar(); limparForm(); bannersForm(); aviso('Demonstração recomeçada.');
});

const tudo = () => { agora(); estoque(); produtos(); promos(); };
let primeira = true;
aoMudar(() => { tudo(); if (!primeira) pulso(); });
tudo(); bannersForm(); cartaoPrevia(); primeira = false;
// em tela larga o site ao vivo já abre ao lado; no resto, fica a um toque
if (lembra('visionari-demo-vitrine') === '1' ? innerWidth >= 900 : lembra('visionari-demo-vitrine') == null && innerWidth >= 1500) abrirVitrine(true);
