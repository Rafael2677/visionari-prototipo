// Painel da equipe: um lugar SEPARADO do site dos clientes (/equipe/), que o alimenta.
// Demonstração, sem login real: estoque, produtos, promoções,
// novidades e banners. Tudo grava no navegador e a vitrine reflete na hora.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const img = (f) => (f.startsWith('data:') ? f : '../' + f); // o painel mora em /equipe/
let tAviso; function aviso(msg) { let a = $('.aviso'); if (!a) { a = document.createElement('div'); a.className = 'aviso'; a.setAttribute('role', 'status'); document.body.append(a); } a.textContent = msg; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3200); }
// porta de entrada (demonstração, sem login real)
try { if (sessionStorage.getItem('visionari-demo-equipe')) $('#porta').remove(); } catch { /* segue */ }
$('#porta-entrar')?.addEventListener('click', () => { try { sessionStorage.setItem('visionari-demo-equipe', '1'); } catch { /* segue */ } $('#porta').remove(); });
import { MARCA, CANAIS, brl } from './config.js';
import { todos, achar, de, alterar, publicar, editar, remover, resetar, aoMudar, banners, salvarBanners, BANNERS_PADRAO, nomeMarca, precoFinal, somaCanal } from './estoque.js';

const tira = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let minha = 'cj'; try { minha = localStorage.getItem('visionari-demo-minha-loja') || 'cj'; } catch { /* padrão */ }

// ---------- abas ----------
$('.painel-abas').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $$('.painel-abas button').forEach((x) => x.setAttribute('aria-selected', x === b));
  $$('.painel section').forEach((s) => (s.hidden = s.id !== 'aba-' + b.dataset.aba));
  scrollTo({ top: 0 });
});
$('#minha-loja').value = minha;
$('#minha-loja').addEventListener('change', (e) => { minha = e.target.value; try { localStorage.setItem('visionari-demo-minha-loja', minha); } catch { /* segue */ } estoque(); });

// ---------- estoque ----------
function estoque() {
  const termo = tira($('#e-busca').value).split(/\s+/).filter(Boolean);
  const lista = todos().filter((p) => termo.every((t) => tira(p.nome + ' ' + nomeMarca(p)).includes(t)));
  $('#e-lista').innerHTML = lista.map((p) => {
    const s = de(p.id);
    return `<article class="item ${s.oculto ? 'oculto' : ''}" data-id="${p.id}">
      <img src="${img(p.fotos[0])}" alt="" loading="lazy" width="64" height="52">
      <h3>${esc(p.nome)}<small>${nomeMarca(p)} · ${brl(precoFinal(p))}${s.promo ? ` (−${s.promo}%)` : ''}${s.oculto ? ' · escondido do site' : ''}</small></h3>
      <div class="passos-estoque">${CANAIS.map((c) => `<div class="passo-e ${c.id === minha ? 'minha' : ''}"><span>${c.curto}</span>
        <div><button type="button" data-c="${c.id}" data-d="-1" aria-label="Tirar uma de ${c.curto}">−</button><output class="${s[c.id] === 0 ? 'zero' : ''}">${s[c.id]}</output><button type="button" data-c="${c.id}" data-d="1" aria-label="Pôr uma em ${c.curto}">+</button></div></div>`).join('')}</div>
      <div class="marcas-item">
        <button type="button" class="liga" data-m="novo" aria-pressed="${!!s.novo}">Chegou hoje</button>
        <button type="button" class="liga" data-m="destaque" aria-pressed="${!!s.destaque}">Destacar</button>
        <button type="button" class="liga perigo" data-m="oculto" aria-pressed="${!!s.oculto}">${s.oculto ? 'Escondido' : 'Esconder'}</button>
      </div></article>`; }).join('') || '<p class="nota">Nenhuma peça com esse nome.</p>';
  $('#pe-resumo').innerHTML = `Hoje: ${CANAIS.map((c) => `${c.curto} <b>${somaCanal(c.id)}</b>`).join(' · ')}`;
}
$('#e-busca').addEventListener('input', estoque);
$('#e-lista').addEventListener('click', (e) => {
  const item = e.target.closest('.item'); if (!item) return; const id = item.dataset.id, s = de(id);
  const passo = e.target.closest('[data-c]'), liga = e.target.closest('[data-m]');
  if (passo) alterar(id, { [passo.dataset.c]: s[passo.dataset.c] + +passo.dataset.d });
  if (liga) alterar(id, { [liga.dataset.m]: !s[liga.dataset.m] });
});

// ---------- produtos ----------
let fotoNova = null, editando = null;
function lerImagem(arquivo, max = 1100) {
  return new Promise((ok, erro) => {
    const img = new Image(), url = URL.createObjectURL(arquivo);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82)); };
    img.onerror = erro; img.src = url;
  });
}
$('#np-foto').addEventListener('change', async (e) => { const a = e.target.files[0]; if (!a) return; try { fotoNova = await lerImagem(a); $('#np-previa').src = fotoNova; } catch { aviso('Não consegui ler essa imagem.'); } });
function limparForm() {
  editando = null; fotoNova = null; $('#novo-produto').reset(); $('#np-previa').src = '../img/marca/sem-foto.svg';
  $('#np-titulo').textContent = 'Publicar produto novo'; $('#np-publicar').textContent = 'Publicar no site'; $('#np-cancelar').hidden = true;
  $('#np-estoque-campos').hidden = false; $('#np-novo-linha').hidden = false;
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
  $('#p-lista').innerHTML = lista.map((p) => `<article class="item" data-id="${p.id}" style="background:#f4f2ec">
    <img src="${img(p.fotos[0])}" alt="" loading="lazy" width="64" height="52">
    <h3>${esc(p.nome)}<small>${nomeMarca(p)} · ${p.categoria} · ${brl(p.preco)}</small></h3>
    <div class="marcas-item"><button type="button" class="liga" data-a="editar">Editar</button><a class="liga" style="display:inline-flex;align-items:center;text-decoration:none" href="../produto.html?id=${p.id}" target="vitrine">Ver no site</a><button type="button" class="liga txt" data-a="tirar">Tirar do site</button></div></article>`).join('');
}
$('#p-busca').addEventListener('input', produtos);
$('#p-lista').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return; const id = b.closest('.item').dataset.id, p = achar(id);
  if (b.dataset.a === 'tirar') {
    if (b.dataset.certeza) { remover(id); aviso('Produto tirado do site.'); } else { b.dataset.certeza = 1; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { if (b.isConnected) { delete b.dataset.certeza; b.textContent = 'Tirar do site'; } }, 3500); }
    return;
  }
  editando = id; fotoNova = null;
  $('#np-titulo').textContent = 'Editar produto'; $('#np-publicar').textContent = 'Salvar alterações'; $('#np-cancelar').hidden = false;
  $('#np-nome').value = p.nome; $('#np-preco').value = p.preco; $('#np-marca').value = ['propria', 'illesteva'].includes(p.marca) ? p.marca : 'outra';
  $('#np-cat').value = p.categoria === 'Solar' ? 'Solar' : 'Receituário'; $('#np-formato').value = p.formato || ''; $('#np-desc').value = p.descricao || '';
  $('#np-previa').src = img(p.fotos[0]); $('#np-estoque-campos').hidden = true; $('#np-novo-linha').hidden = true;
  $('#novo-produto').scrollIntoView({ block: 'start' }); scrollBy(0, -130);
});

// ---------- promoções e novidades ----------
function promos() {
  const ops = `<option value="marca:propria">Toda a linha ${MARCA.nome}</option><option value="marca:illesteva">Toda a Illesteva</option>` + todos().map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('');
  for (const id of ['#pr-alvo', '#nv-alvo']) { const el = $(id), v = el.value; el.innerHTML = id === '#nv-alvo' ? todos().map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('') : ops; if (v) el.value = v; }
  const ativas = todos().filter((p) => de(p.id).promo > 0);
  $('#pr-conta').textContent = ativas.length ? `${ativas.length}` : 'nenhuma';
  $('#pr-lista').innerHTML = ativas.map((p) => `<article class="item" data-id="${p.id}" style="background:#f4f2ec"><img src="${img(p.fotos[0])}" alt="" width="64" height="52">
    <h3>${esc(p.nome)}<small>−${de(p.id).promo}% · de ${brl(p.preco)} por ${brl(precoFinal(p))}</small></h3>
    <div class="marcas-item"><button type="button" class="liga txt" data-fim>Encerrar promoção</button></div></article>`).join('') || '<p class="nota">Nenhuma promoção no ar.</p>';
}
$('#nova-promo').addEventListener('submit', () => {
  const alvo = $('#pr-alvo').value, pct = Math.max(1, Math.min(90, +$('#pr-pct').value | 0));
  const lista = alvo.startsWith('marca:') ? todos().filter((p) => p.marca === alvo.slice(6)) : [achar(alvo)].filter(Boolean);
  lista.forEach((p) => alterar(p.id, { promo: pct }));
  if ($('#pr-faixa').checked) {
    const oque = alvo === 'marca:propria' ? `toda a linha ${MARCA.nome}` : alvo === 'marca:illesteva' ? 'toda a Illesteva' : lista[0].nome.split(' — ').slice(0, 2).join(' ');
    salvarBanners({ faixa: { ativo: true, texto: `${pct}% de desconto em ${oque}`, link: 'colecao.html?ver=promo' } });
  }
  aviso(`Promoção no ar em ${lista.length} ${lista.length === 1 ? 'peça' : 'peças'}.`);
});
$('#pr-lista').addEventListener('click', (e) => { if (e.target.closest('[data-fim]')) alterar(e.target.closest('.item').dataset.id, { promo: 0 }); });
$('#nv-ok').addEventListener('click', () => {
  const p = achar($('#nv-alvo').value); if (!p) return;
  alterar(p.id, { novo: true, destaque: true, oculto: false });
  if ($('#nv-faixa').checked) salvarBanners({ faixa: { ativo: true, texto: `Chegou hoje: ${p.nome.split(' — ').slice(0, 2).join(' ')}`, link: `produto.html?id=${p.id}` } });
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
  const b = e.currentTarget; if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Confirmar'; setTimeout(() => { delete b.dataset.certeza; b.textContent = 'Recomeçar demo'; }, 3500); return; }
  delete b.dataset.certeza; b.textContent = 'Recomeçar demo'; resetar(); limparForm(); bannersForm(); aviso('Demonstração recomeçada.');
});

const tudo = () => { estoque(); produtos(); promos(); };
aoMudar(tudo); tudo(); bannersForm();
