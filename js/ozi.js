// Mundo da marca própria: partículas, óculos com inércia, cilindro de cores, kit.
import { $, $$, CALMO, CELULAR, temWebGL, carregar3D, observarRecortes, aviseMe, mostrarReserva } from './ui.js';
let THREE, criarOculos, trocarOculos, montar, fotografar, fotoDepois, quandoLivre, pertoDaTela, quandoVisivel; // chegam com o módulo 3D
const VAZIA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
import { MARCA, PALETA, whats, brl } from './config.js';
import { CORES, CORES_ESTUDO, FORMATOS, GRAUS } from './dados.js';
import { achar, selo, canais, precoFinal, aoMudar, todos } from './estoque.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const nomeMin = MARCA.nome.toLowerCase();

/* ============ 4 · PARTICLE DISINTEGRATION ============
   "Visionari Light" se desfaz e os mesmos grãos montam o nome novo. */
async function troca() {
  const sec = $('.troca'), tela = $('.troca-tela'), g = tela.getContext('2d');
  try { await Promise.all([document.fonts.load('400 80px Anton'), document.fonts.load('700 80px Fredoka')]); } catch { /* usa a fonte reserva */ }
  let W, H, dpr, pts = [], t0 = 0, raf = 0, rodando = false;
  const cores = [PALETA.sol, PALETA.terracota, PALETA.oliva, PALETA.indigo, PALETA.vinho];

  function amostra(texto, fonte, alturaRel, passo) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); let tam = H * alturaRel;
    x.font = fonte.replace('TAM', tam); const larg = x.measureText(texto).width;
    if (larg > W * 0.88) tam *= (W * 0.88) / larg;
    x.font = fonte.replace('TAM', tam); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, W / 2, H * 0.46);
    const d = x.getImageData(0, 0, W, H).data, out = [];
    for (let y = 0; y < H; y += passo) for (let xx = 0; xx < W; xx += passo) if (d[(y * W + xx) * 4 + 3] > 128) out.push([xx, y]);
    return out;
  }
  function preparar() {
    dpr = Math.min(devicePixelRatio || 1, CELULAR ? 1.5 : 2);
    W = tela.width = Math.round(sec.clientWidth * dpr); H = tela.height = Math.round(tela.clientHeight * dpr);
    const passo = Math.max(3, Math.round((CELULAR ? 3 : 4) * dpr * (W > 2200 ? 1.3 : 1)));
    const a = amostra(MARCA.nomeAntigo.toUpperCase(), '400 TAMpx Anton, Impact, sans-serif', CELULAR ? 0.22 : 0.4, passo);
    const b = amostra(nomeMin, '700 TAMpx Fredoka, Arial Rounded MT Bold, sans-serif', CELULAR ? 0.5 : 0.78, passo);
    const n = Math.max(a.length, b.length), r = (l) => l[(Math.random() * l.length) | 0];
    a.sort(() => Math.random() - 0.5); b.sort(() => Math.random() - 0.5);
    pts = Array.from({ length: n }, (_, i) => {
      const p = a[i] || r(a), q = b[i] || r(b), ang = Math.random() * 6.283, f = (0.25 + Math.random() * 0.6) * Math.min(W, H);
      return { ax: p[0], ay: p[1], bx: q[0], by: q[1], mx: W / 2 + Math.cos(ang) * f * 1.5, my: H * 0.46 + Math.sin(ang) * f, at: Math.random() * 0.35, cor: cores[i % cores.length], s: passo * (0.75 + Math.random() * 0.5) };
    });
    return passo;
  }
  const facil = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function quadro(agora) {
    const t = (agora - t0) / 1000; g.clearRect(0, 0, W, H);
    // 0–0,9 s: nome antigo parado · 0,9–2,2 s: desfaz · 2,2–3,8 s: recompõe
    for (const p of pts) {
      const k1 = clamp((t - 0.9 - p.at) / 1.2), k2 = clamp((t - 2.1 - p.at) / 1.5), e1 = facil(k1), e2 = facil(k2);
      const x = p.ax + (p.mx - p.ax) * e1 + (p.bx - p.mx) * e2, y = p.ay + (p.my - p.ay) * e1 + (p.by - p.my) * e2 + Math.sin(t * 3 + p.ax) * 6 * e1 * (1 - e2);
      g.fillStyle = k1 <= 0 ? '#0d0d0c' : k2 >= 1 ? PALETA.tinta : p.cor;
      const s = p.s * (1 + e1 * (1 - e2) * 0.8);
      g.beginPath(); g.arc(x, y, s * 0.56, 0, 6.283); g.fill();
    }
    if (t < 4.2) raf = requestAnimationFrame(quadro); else { rodando = false; sec.classList.add('pronto'); }
  }
  function tocar(atraso = 0) {
    cancelAnimationFrame(raf); preparar(); sec.classList.remove('pronto');
    if (CALMO) { t0 = performance.now() - 9000; quadro(performance.now()); return; }
    rodando = true; t0 = performance.now() + atraso; raf = requestAnimationFrame(quadro);
  }
  let chegou = false; try { chegou = performance.getEntriesByType('navigation')[0]?.type !== 'reload' && document.referrer.includes('index'); } catch { /* nada */ }
  tocar(chegou ? 500 : 200);
  $('#de-novo').addEventListener('click', () => tocar());
  tela.addEventListener('click', () => { if (!rodando) tocar(); });
  let larg = innerWidth; addEventListener('resize', () => { if (innerWidth !== larg) { larg = innerWidth; tocar(); } });
}

function jeito() {
  const cores = [PALETA.sol, PALETA.terracota, PALETA.oliva, PALETA.indigo, PALETA.vinho, PALETA.tinta];
  $('#jeito').innerHTML = MARCA.personalidade.map((p, i) => `<li class="recorte" data-recorte="${i % 2 ? 'diagonal' : 'cima'}" style="--c:${cores[i]};--t:${i === 0 ? PALETA.tinta : '#fff'};transition-delay:${i * 0.08}s">${p}</li>`).join('');
}

/* ============ 3 · OBJECT CLICK MOMENTUM ============ */
function arena() {
  const canvas = $('.arena-gl'), wrap = $('.arena'), coresEl = $('#arena-cores');
  const opts = { formato: 'redondo', cor: 'azul-solido', lente: 'leitura' };
  coresEl.innerHTML = CORES_ESTUDO.map((c) => `<button type="button" data-cor="${c.modelo}" style="--c:${c.hex}" aria-label="${c.nome}" aria-pressed="${c.modelo === opts.cor}"></button>`).join('');
  if (!temWebGL) { wrap.classList.add('sem-gl'); return; }
  let cena; try { cena = montar(canvas, { fov: 32 }); } catch { wrap.classList.add('sem-gl'); return; }
  const { renderer, scene, camera } = cena; camera.position.z = 9;
  const pivo = new THREE.Group(); scene.add(pivo);
  let o = criarOculos(opts); pivo.add(o); o.rotation.set(0.15, -0.5, 0);
  // sombra de contato
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: 0x2a1a12, transparent: true, opacity: 0.13 }));
  sombra.scale.set(1, 0.22, 1); scene.add(sombra);

  const pos = new THREE.Vector2(), vel = new THREE.Vector2(), giro = new THREE.Vector3(0, 0.6, 0);
  const eixo = new THREE.Vector3(); let pegou = false, ult = null, andou = 0, tUlt = 0;
  const limites = () => { const h = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z, w = h * camera.aspect; return { w: Math.max(0.2, w - 1.5), h: Math.max(0.2, h - 0.9), esc: (2 * h) / canvas.clientHeight }; };
  const escala = () => { const l = limites(); pivo.scale.setScalar(clamp((l.w + 1.5) / 2.6, 0.5, 1.15)); };

  canvas.addEventListener('pointerdown', (e) => { pegou = true; andou = 0; ult = { x: e.clientX, y: e.clientY, t: performance.now() }; vel.set(0, 0); canvas.setPointerCapture(e.pointerId); wrap.classList.add('pegou', 'mexeu'); });
  canvas.addEventListener('pointermove', (e) => {
    if (!pegou) return; const agora = performance.now(), dt = Math.max(8, agora - ult.t) / 1000, { esc } = limites();
    const dx = e.clientX - ult.x, dy = e.clientY - ult.y; andou += Math.abs(dx) + Math.abs(dy);
    pos.x += dx * esc; pos.y -= dy * esc;
    vel.lerp(new THREE.Vector2((dx * esc) / dt, (-dy * esc) / dt), 0.5);
    giro.lerp(new THREE.Vector3((dy / dt) * 0.012, (dx / dt) * 0.012, 0), 0.5);
    ult = { x: e.clientX, y: e.clientY, t: agora };
  });
  const soltar = () => {
    if (!pegou) return; pegou = false; wrap.classList.remove('pegou');
    if (andou < 6) { giro.set((Math.random() - 0.5) * 9, (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 6), (Math.random() - 0.5) * 5); vel.y += 3.5; } // peteleco
    else if (performance.now() - ult.t > 90) { vel.set(0, 0); }
    giro.clampLength(0, 26); vel.clampLength(0, 24);
  };
  canvas.addEventListener('pointerup', soltar); canvas.addEventListener('pointercancel', soltar);

  quandoVisivel(wrap, (_, agora) => {
    const dt = Math.min(0.05, (agora - tUlt) / 1000 || 0.016); tUlt = agora; escala();
    const l = limites();
    if (!pegou) {
      pos.addScaledVector(vel, dt);
      vel.multiplyScalar(0.985); vel.x -= pos.x * 1.1 * dt; vel.y -= pos.y * 1.1 * dt; // volta devagar ao centro
      giro.multiplyScalar(0.988);
      if (giro.length() < 0.5) giro.y += (0.5 - giro.y) * 0.02;
      if (Math.abs(pos.x) > l.w) { pos.x = Math.sign(pos.x) * l.w; vel.x *= -0.72; giro.z += vel.y * 0.4; giro.y *= -0.8; }
      if (Math.abs(pos.y) > l.h) { pos.y = Math.sign(pos.y) * l.h; vel.y *= -0.72; giro.x *= -0.8; }
    } else { pos.x = clamp(pos.x, -l.w, l.w); pos.y = clamp(pos.y, -l.h, l.h); }
    const w = giro.length();
    if (w > 0.001) o.rotateOnWorldAxis(eixo.copy(giro).normalize(), w * dt);
    pivo.position.set(pos.x, pos.y, 0);
    sombra.position.set(pos.x, -l.h - 0.75, -0.5); sombra.material.opacity = 0.16 * clamp(1 - (pos.y + l.h) / (l.h * 2.4));
    renderer.render(scene, camera);
  });

  const trocar = () => { o = trocarOculos(pivo, opts); giro.y += 5; };
  coresEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; opts.cor = b.dataset.cor; $$('button', coresEl).forEach((x) => x.setAttribute('aria-pressed', x === b)); trocar(); });
  $$('.arena [data-lente]').forEach((b) => b.addEventListener('click', () => { opts.lente = b.dataset.lente; $$('.arena [data-lente]').forEach((x) => x.setAttribute('aria-pressed', x === b)); trocar(); }));
  if (CALMO) giro.set(0, 0, 0);
}

/* ============ 9 · CYLINDER CAROUSEL ============ */
function cilindro() {
  const el = $('#cilindro'), eixo = $('.cilindro-eixo', el), nome = $('#cilindro-nome'), sec = $('.cores-sec');
  const N = CORES_ESTUDO.length, PASSO = 360 / N;
  eixo.innerHTML = CORES_ESTUDO.map((c, i) => {
    const p = c.produto && achar(c.produto), foto = temWebGL;
    return `<article class="face" style="--i:${i};--c:${c.hex}" data-i="${i}">
      <div class="face-foto">${foto ? `<img src="${VAZIA}" data-cor="${c.modelo}" alt="Óculos redondo ${c.nome} (modelo 3D)" width="480" height="300">` : `<span class="bola"></span>`}</div>
      <h3>${c.nome}</h3>
      ${p ? `<p>${p.nome.split(' — ').slice(0, 2).join(' · ')}</p><a class="btn marrom" href="produto.html?id=${p.id}">Ver a peça</a>`
        : `<p>Cor do estudo, ainda sem peça no catálogo.</p><button class="btn" type="button" data-avise="${c.nome}">Avise-me quando chegar</button>`}
    </article>`; }).join('');
  let ang = 0, vel = 0, alvo = null, pegou = false, x0 = 0, a0 = 0, ultX = 0, ultT = 0, arrastou = false, raf = 0;
  const raio = () => { const w = $('.face', eixo).offsetWidth; return Math.round((w / 2) / Math.tan(Math.PI / N) + 26); };
  const pintar = () => {
    eixo.style.transform = `translateZ(${-raio()}px) rotateY(${ang}deg)`;
    $$('.face', eixo).forEach((f) => { f.style.transform = `rotateY(${f.dataset.i * PASSO}deg) translateZ(${raio()}px)`; });
    const i = ((Math.round(-ang / PASSO) % N) + N) % N, c = CORES_ESTUDO[i];
    if (el.dataset.ativo !== String(i)) { el.dataset.ativo = i; nome.textContent = `${i + 1} / ${N} · ${c.nome}`; sec.style.setProperty('--cor', c.hex); $$('.face', eixo).forEach((f) => f.classList.toggle('ativa', +f.dataset.i === i)); }
  };
  const laco = () => {
    if (!pegou) {
      if (alvo === null) { ang += vel; vel *= 0.94; if (Math.abs(vel) < 0.25) alvo = Math.round(ang / PASSO) * PASSO; }
      else { ang += (alvo - ang) * 0.12; if (Math.abs(alvo - ang) < 0.05) { ang = alvo; pintar(); raf = 0; return; } }
    }
    pintar(); raf = requestAnimationFrame(laco);
  };
  const andar = () => { if (!raf) raf = requestAnimationFrame(laco); };
  el.addEventListener('pointerdown', (e) => { pegou = true; arrastou = false; x0 = ultX = e.clientX; a0 = ang; vel = 0; alvo = null; ultT = performance.now(); andar(); });
  addEventListener('pointermove', (e) => {
    if (!pegou) return; const dx = e.clientX - x0; if (Math.abs(dx) > 6) arrastou = true;
    ang = a0 + dx * (CELULAR ? 0.42 : 0.24); const agora = performance.now(); vel = ((e.clientX - ultX) * (CELULAR ? 0.42 : 0.24)) / Math.max(1, (agora - ultT) / 16.7); ultX = e.clientX; ultT = agora;
  }, { passive: true });
  const soltar = () => { if (!pegou) return; pegou = false; vel = clamp(vel, -22, 22); andar(); };
  addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  el.addEventListener('click', (e) => { if (arrastou) { e.preventDefault(); e.stopPropagation(); } const b = e.target.closest('[data-avise]'); if (b && !arrastou) aviseMe(b.dataset.avise); }, true);
  const girar = (d) => { alvo = (Math.round(ang / PASSO) - d) * PASSO; vel = 0; andar(); };
  $$('[data-giro]').forEach((b) => b.addEventListener('click', () => girar(+b.dataset.giro)));
  el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') girar(1); if (e.key === 'ArrowLeft') girar(-1); });
  addEventListener('resize', pintar); pintar();
  if (!CALMO) new IntersectionObserver(([en], io) => { if (en.isIntersecting) { vel = -9; alvo = null; andar(); io.disconnect(); } }, { threshold: 0.5 }).observe(el);
}

function formatos() {
  $('#formatos').innerHTML = Object.entries(FORMATOS).map(([id, f], i) => {
    const foto = temWebGL;
    const n = todos().filter((p) => p.formato === id).length;
    return `<a class="formato surge" style="--d:${i * 0.1}s" href="colecao.html?formato=${id}">${foto ? `<img src="${VAZIA}" data-f="${id}" data-c="${['oliva', 'tartaruga-marrom', 'vinho'][i]}" alt="Armação ${f.nome.toLowerCase()} (modelo 3D)" width="480" height="300">` : ''}<h3 class="o2">${f.nome}</h3><p>${n} peças no catálogo</p><span class="seta">Ver</span></a>`;
  }).join('');
}

/* ============ MONTE SEU KIT ============ */
function kit() {
  const est = { formato: 'redondo', cor: 'azul-tartaruga', grau: '+1,50', estojo: CORES_ESTUDO[0], presente: false };
  const coresDe = (f) => [...new Set(todos().filter((p) => p.formato === f && p.tipo === 'leitura' && CORES[p.cor]).map((p) => p.cor))];
  const chave = (el, itens, atual) => { el.innerHTML = itens.map(([v, r]) => `<button type="button" data-v="${v}" aria-pressed="${v === atual}">${r}</button>`).join(''); };
  const pintar = () => {
    const cs = coresDe(est.formato); if (!cs.includes(est.cor)) est.cor = cs[0];
    chave($('#kit-formato'), Object.entries(FORMATOS).map(([k, v]) => [k, v.nome]), est.formato);
    chave($('#kit-grau'), GRAUS.map((g) => [g, g]), est.grau);
    $('#kit-cor').innerHTML = cs.map((c) => `<button type="button" data-v="${c}" style="--c:${CORES[c].hex};--c2:${CORES[c].hex2 || CORES[c].hex}" aria-label="${CORES[c].nome}" aria-pressed="${c === est.cor}"></button>`).join('');
    $('#kit-estojo-cor').innerHTML = CORES_ESTUDO.map((c) => `<button type="button" data-v="${c.id}" style="--c:${c.estojo}" aria-label="Estojo ${c.nome}" aria-pressed="${c.id === est.estojo.id}"></button>`).join('');
    $('#kit-cor-nome').textContent = CORES[est.cor].nome; $('#kit-estojo-nome').textContent = est.estojo.nome;
    const p = achar(`${est.formato}-${est.cor}-leitura`);
    const foto = fotografar ? fotografar({ formato: est.formato, cor: est.cor, lente: 'leitura' }, { w: 480, h: 240, vista: 'frente', zoom: 1.5 }) : null;
    const img = $('#kit-oculos'); if (foto) img.src = foto; else if (p) img.src = p.fotos[0];
    $('#kit-estojo').style.setProperty('--c', est.estojo.estojo);
    $('.kit-laco').hidden = !est.presente; $('#kit-palco').classList.toggle('presente', est.presente);
    if (!p) return;
    $('#kit-nome').textContent = p.nome; $('#kit-valor').textContent = brl(precoFinal(p));
    const s = selo(p.id), se = $('#kit-selo'); se.className = 'selo ' + s.estado; $('span', se).textContent = s.texto;
    $('#kit-ver').href = `produto.html?id=${p.id}`;
    $('#kit-reservar').dataset.msg = `Olá! Montei um kit ${MARCA.nome} no site e gostaria de reservar:\n• ${p.nome}\n• Grau ${est.grau}\n• Estojo de feltro: ${est.estojo.nome}\n${est.presente ? '• É presente: embrulhar e incluir cartão\n' : ''}Podem confirmar a disponibilidade?`;
  };
  const ouvir = (id, fn) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { fn(b.dataset.v); pintar(); const pl = $('#kit-palco'); pl.classList.remove('troca'); void pl.offsetWidth; pl.classList.add('troca'); } });
  ouvir('#kit-formato', (v) => (est.formato = v)); ouvir('#kit-cor', (v) => (est.cor = v)); ouvir('#kit-grau', (v) => (est.grau = v));
  ouvir('#kit-estojo-cor', (v) => (est.estojo = CORES_ESTUDO.find((c) => c.id === v)));
  $('#kit-presente').addEventListener('change', (e) => { est.presente = e.target.checked; pintar(); });
  $('#kit-reservar').addEventListener('click', (e) => mostrarReserva(e.currentTarget.dataset.msg));
  aoMudar(pintar); pintar();
}
$('#revenda-zap').href = whats(`Olá! Tenho uma loja e gostaria de saber como revender a ${MARCA.nome}.`);
// Primeiro o que não depende do 3D: a troca de nome, os textos, o cilindro e os formatos.
jeito(); observarRecortes(); troca(); cilindro(); formatos(); observarRecortes();
const semGL = () => { $('.arena').classList.add('sem-gl'); kit(); };
if (!temWebGL) semGL();
else carregar3D().then((m) => {
  ({ THREE, criarOculos, trocarOculos, montar, fotografar, fotoDepois, quandoLivre, pertoDaTela, quandoVisivel } = m);
  // as fotos geradas do modelo entram uma a uma, nos intervalos livres
  $$('#cilindro img[data-cor]').forEach((img) => fotoDepois(img, { formato: 'redondo', cor: img.dataset.cor, lente: 'leitura' }, { w: 480, h: 300, zoom: 1.35 }));
  $$('#formatos img[data-f]').forEach((img) => fotoDepois(img, { formato: img.dataset.f, cor: img.dataset.c, lente: 'leitura' }, { w: 480, h: 300, vista: 'frente' }));
  pertoDaTela($('.arena'), arena); quandoLivre(kit);
}).catch(semGL);
