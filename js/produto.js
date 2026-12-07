// Página de produto: giro 3D, opções, estoque por loja, reserva, presente, avise-me.
let THREE, criarOculos, trocarOculos, montar, quandoVisivel, sombraContato; // chegam com o módulo 3D
import { $, $$, CALMO, temWebGL, carregar3D, aviso, cartao, porNaSacola, aviseMe, mostrarReserva, observarRecortes, lerFavs } from './ui.js';
import { MARCA, LOJAS } from './config.js';
import { CORES, FORMATOS, GRAUS, DESTAQUE_ID } from './dados.js';
import { achar, todos, visiveis, canais, de, total, precoHtml, nomeMarca, aoMudar } from './estoque.js';

const id = new URLSearchParams(location.search).get('id') || DESTAQUE_ID;
let p = achar(id) || achar(DESTAQUE_ID);
const ehLinha = () => p.marca === 'propria' && !!p.formato && !!CORES[p.cor];
const est = { grau: null, qtd: 1, presente: false, vista: 'frente' };
const irmao = (m) => achar(`${m.formato ?? p.formato}-${m.cor ?? p.cor}-${m.tipo ?? p.tipo}`);

/* ============ 6 · 3D PRODUCT FLIP ============ */
const VISTAS = { frente: { ry: 0, rx: 0.04, z: 12.2, x: 0, y: 0 }, perfil: { ry: -Math.PI / 2, rx: 0, z: 12.2, x: 0, y: 0 }, haste: { ry: -Math.PI / 2 + 0.3, rx: 0.06, z: 4.8, x: 0, y: 0.2 } };
let visor = null;
function montarVisor() {
  const palco = $('.visor-palco'), canvas = $('.visor-gl');
  if (!temWebGL || !ehLinha()) { palco.classList.add('so-foto'); return; }
  let cena; try { cena = montar(canvas, { fov: 20 }); } catch { palco.classList.add('so-foto'); return; }
  const { renderer, scene, camera } = cena, pivo = new THREE.Group(); scene.add(pivo);
  const alvo = { ry: 0, rx: 0.04, z: 12.2, x: 0, y: 0 }, vel = { x: 0, y: 0 };
  const sombra = sombraContato(0x2a1c12, 0.34); sombra.position.set(0, -0.86, -0.4); scene.add(sombra);
  let o = criarOculos({ formato: p.formato, cor: p.cor, lente: p.tipo }); pivo.add(o);
  let pegou = false, ult = null;
  canvas.addEventListener('pointerdown', (e) => { pegou = true; ult = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); window.gsap?.killTweensOf(alvo); palco.classList.add('mexeu'); });
  canvas.addEventListener('pointermove', (e) => { if (!pegou) return; vel.y = (e.clientX - ult.x) * 0.011; vel.x = (e.clientY - ult.y) * 0.006; alvo.ry += vel.y; alvo.rx = Math.max(-0.7, Math.min(0.7, alvo.rx + vel.x)); ult = { x: e.clientX, y: e.clientY }; });
  const solta = () => { pegou = false; }; canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);
  quandoVisivel(palco, () => {
    if (!pegou) { alvo.ry += vel.y; vel.y *= 0.93; vel.x *= 0.9; }
    const estreito = camera.aspect < 1 ? 1.25 / Math.max(0.6, camera.aspect) : 1;
    pivo.rotation.y += (alvo.ry - pivo.rotation.y) * 0.16; pivo.rotation.x += (alvo.rx - pivo.rotation.x) * 0.16;
    camera.position.set(alvo.x, alvo.y, alvo.z * (alvo.z > 7 ? estreito : 1)); camera.lookAt(alvo.x, alvo.y, 0);
    const lado = Math.abs(Math.sin(pivo.rotation.y)); sombra.scale.set(3.4 - lado * 0.5, 0.42, 1); sombra.material.opacity = 0.34 * Math.min(1, Math.max(0, (alvo.z - 5) / 4)); // some no close da haste
    renderer.render(scene, camera);
  });
  palco.classList.add('com-gl');
  visor = {
    ir(v) {
      const d = { ...VISTAS[v] }; if (!VISTAS[v]) return;
      if (v === 'haste') { // mira a câmera no símbolo gravado na haste
        const sim = o.getObjectByName('simbolo');
        if (sim) { const p3 = sim.getWorldPosition(new THREE.Vector3()).applyQuaternion(pivo.quaternion.clone().invert()).applyEuler(new THREE.Euler(d.rx, d.ry, 0, 'XYZ')); d.x = p3.x + 0.25; d.y = p3.y; d.z = p3.z + 3.25; }
      }
      const voltas = Math.round((alvo.ry - d.ry) / (Math.PI * 2)) * Math.PI * 2; // caminho mais curto
      const fim = { ...d, ry: d.ry + voltas }; vel.y = 0;
      if (window.gsap && !CALMO) window.gsap.to(alvo, { ...fim, duration: 1.1, ease: 'power3.inOut' }); else Object.assign(alvo, fim);
    },
    trocar() { o = trocarOculos(pivo, { formato: p.formato, cor: p.cor, lente: p.tipo }); if (!CALMO && window.gsap) window.gsap.fromTo(alvo, { ry: alvo.ry - Math.PI * 2 }, { ry: alvo.ry, duration: 1.2, ease: 'power3.out' }); },
  };
  // apresentação: uma volta completa ao abrir
  if (!CALMO && window.gsap) window.gsap.fromTo(alvo, { ry: -Math.PI * 2 + 0.5, z: 17 }, { ry: -0.5, z: 12.2, duration: 1.8, ease: 'power3.out' }); else alvo.ry = -0.5;
}
function abas() {
  const el = $('#visor-abas'), palco = $('.visor-palco'), so = palco.classList.contains('so-foto');
  const itens = [...(so ? [] : [['frente', 'Frente'], ['perfil', 'Perfil'], ['haste', 'Haste e símbolo']]), ...p.fotos.map((f, i) => ['foto' + i, p.fotos.length > 1 ? (f.includes('armacao') ? 'Foto' : 'Foto do kit') : 'Foto'])];
  if (so && est.vista.indexOf('foto') !== 0) est.vista = 'foto0';
  el.innerHTML = itens.map(([v, r]) => `<button role="tab" type="button" data-v="${v}" aria-selected="${v === est.vista}">${r}</button>`).join('');
  const foto = est.vista.startsWith('foto');
  palco.classList.toggle('ver-foto', foto);
  if (foto) { const f = $('#visor-foto'); f.src = p.fotos[+est.vista.slice(4)] || p.fotos[0]; f.alt = p.nome; }
}
$('#visor-abas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; est.vista = b.dataset.v; abas(); if (!est.vista.startsWith('foto')) visor?.ir(est.vista); });

/* ============ ficha ============ */
function opcoes() {
  const el = $('#p-opcoes');
  if (!ehLinha()) { el.innerHTML = ''; return; }
  const formatos = Object.keys(FORMATOS), cores = [...new Set(todos().filter((x) => x.formato === p.formato && x.tipo === p.tipo && CORES[x.cor]).map((x) => x.cor))];
  el.innerHTML = `
    <fieldset><legend>Lente</legend><div class="chave" data-op="tipo">${[['leitura', 'Leitura'], ['sol', 'Sol']].map(([v, r]) => `<button type="button" data-v="${v}" aria-pressed="${v === p.tipo}" ${irmao({ tipo: v }) ? '' : 'disabled'}>${r}</button>`).join('')}</div></fieldset>
    <fieldset><legend>Formato</legend><div class="chave" data-op="formato">${formatos.map((f) => `<button type="button" data-v="${f}" aria-pressed="${f === p.formato}">${FORMATOS[f].nome}</button>`).join('')}</div></fieldset>
    <fieldset><legend>Cor <small>${CORES[p.cor].nome}</small></legend><div class="pontos" data-op="cor">${cores.map((c) => `<button type="button" data-v="${c}" style="--c:${CORES[c].hex};--c2:${CORES[c].hex2 || CORES[c].hex}" aria-label="${CORES[c].nome}" aria-pressed="${c === p.cor}"></button>`).join('')}</div></fieldset>
    ${p.tipo === 'leitura' ? `<fieldset><legend>Grau <a class="link" href="guia.html">Qual é o meu grau?</a></legend><div class="chave graus" data-op="grau">${GRAUS.map((g) => `<button type="button" data-v="${g}" aria-pressed="${g === est.grau}">${g}</button>`).join('')}</div></fieldset>` : ''}`;
}
$('#p-opcoes').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const op = b.closest('[data-op]').dataset.op, v = b.dataset.v;
  if (op === 'grau') { est.grau = v; pintar(); return; }
  let novo = irmao({ [op]: v });
  if (!novo && op === 'formato') novo = todos().find((x) => x.formato === v && x.tipo === p.tipo && CORES[x.cor]); // cor não existe nesse formato: pega a primeira
  if (!novo) return;
  p = novo; history.replaceState(null, '', `produto.html?id=${p.id}`);
  if (p.tipo !== 'leitura') est.grau = null;
  pintar(); visor?.trocar();
});

function pintar() {
  if (!achar(p.id)) { p = achar(DESTAQUE_ID) || todos()[0]; }
  p = achar(p.id);
  document.title = `${p.nome} — Visionari`;
  $('#migalha').textContent = p.nome; $('#p-fav').dataset.fav = p.id; $('#p-fav').setAttribute('aria-pressed', lerFavs().includes(p.id));
  $('#p-marca').textContent = `${nomeMarca(p)}${p.marca === 'propria' && ehLinha() ? ` · hoje ${MARCA.nomeAntigo}` : ''} · ${p.categoria}`;
  $('#p-nome').textContent = p.nome; $('#p-codigo').textContent = p.codigo ? `Código ${p.codigo}` : ''; $('#p-preco').innerHTML = precoHtml(p) + (de(p.id).promo ? ` <span class="chip promo fixo">−${de(p.id).promo}%</span>` : '');
  $('#p-desc').textContent = p.descricao || (p.marca === 'propria' ? (p.tipo === 'leitura' ? 'Óculos de leitura prontos, com acabamento fosco. Escolha o grau antes de adicionar à sacola.' : 'Óculos de sol com acabamento fosco. Vem no kit: caixa, estojo de feltro e flanela.') : '');
  opcoes(); abas();
  const precisaGrau = ehLinha() && p.tipo === 'leitura', t = total(p.id), s = de(p.id);
  const btn = $('#p-sacola'); btn.disabled = s.on === 0; btn.textContent = s.on === 0 ? 'Indisponível on-line' : precisaGrau && !est.grau ? 'Escolha o grau' : 'Adicionar à sacola';
  $('#p-qtd').textContent = est.qtd;
  $('#p-canais').innerHTML = canais(p.id).map((c) => `<li class="${c.estado}"><i></i><b>${c.curto}</b><span>${c.texto}</span></li>`).join('');
  const lojasCom = s.cj + s.ig > 0 ? LOJAS : [];
  $('#p-reservar').hidden = lojasCom.length === 0; $('#p-avise').hidden = lojasCom.length > 0;
  $('#p-avise').textContent = t === 0 ? 'Avise-me quando chegar' : 'Avise-me quando chegar ao quiosque';
  const kit = $('#p-kit'), fk = p.fotos.find((f) => f.includes('img/light/') && !f.includes('armacao'));
  kit.hidden = !fk; if (fk) $('#p-kit-foto').src = fk;
  const rel = visiveis().filter((x) => x.id !== p.id && x.marca === p.marca && (p.formato ? x.formato === p.formato || x.cor === p.cor : true)).slice(0, 4);
  $('#p-rel').innerHTML = rel.map((x) => cartao(x)).join('');
}

$$('.qtd button').forEach((b) => b.addEventListener('click', () => { est.qtd = Math.max(1, Math.min(9, est.qtd + +b.dataset.q)); $('#p-qtd').textContent = est.qtd; }));
$('#p-presente').addEventListener('change', (e) => { est.presente = e.target.checked; $('#p-cartao').hidden = !est.presente; });
$('#p-sacola').addEventListener('click', () => {
  if (ehLinha() && p.tipo === 'leitura' && !est.grau) { aviso('Escolha o grau antes de adicionar.'); $('[data-op=grau]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  porNaSacola({ id: p.id, grau: est.grau, qtd: est.qtd, presente: est.presente }); aviso('Adicionado à sacola (demonstração).');
});
$('#p-avise').addEventListener('click', () => aviseMe(p.nome));
$('#p-reservar').addEventListener('click', () => {
  const s = de(p.id), com = s.cj + s.ig > 0 ? LOJAS : []; if (!com.length) return;
  const msg = (l) => `Olá! Vi no site e gostaria de reservar para experimentar no quiosque:\n• ${p.nome}${p.codigo ? ` (cód. ${p.codigo})` : ''}\n${est.grau ? `• Grau ${est.grau}\n` : ''}• Onde: ${l.marca} — ${l.local}\n${est.presente ? '• É presente\n' : ''}${s.cj > 0 ? 'Podem separar para mim?' : 'Vi que está no acervo. Podem levar ao quiosque para eu experimentar?'}`;
  if (com.length === 1) { mostrarReserva(msg(com[0]), `Reservar no ${com[0].curto}`); return; }
  mostrarReserva(msg(com[0]), `Reservar no ${com[0].curto}`);
  const f = $('.folha-caixa'), troca = document.createElement('div'); troca.className = 'chave';
  troca.innerHTML = com.map((l, i) => `<button type="button" data-l="${l.id}" aria-pressed="${i === 0}">${l.curto}</button>`).join('');
  $('h2', f).after(troca);
  troca.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const l = com.find((x) => x.id === b.dataset.l);
    $$('button', troca).forEach((x) => x.setAttribute('aria-pressed', x === b)); $('h2', f).textContent = `Reservar no ${l.curto}`; $('#msg-reserva').textContent = msg(l);
    $('#abrir-zap').href = `https://wa.me/${$('#abrir-zap').href.split('wa.me/')[1].split('?')[0]}?text=${encodeURIComponent(msg(l))}`; });
});

pintar(); abas(); observarRecortes(); aoMudar(pintar);
// o 3D entra depois que a ficha do produto já está na tela
if (!temWebGL || !ehLinha()) { $('.visor-palco').classList.add('so-foto'); abas(); }
else carregar3D().then((m) => { ({ THREE, criarOculos, trocarOculos, montar, quandoVisivel, sombraContato } = m); montarVisor(); abas(); }).catch(() => { $('.visor-palco').classList.add('so-foto'); abas(); });
if (location.hash === '#reservar') setTimeout(() => $('#reservar').scrollIntoView({ block: 'center' }), 400);
