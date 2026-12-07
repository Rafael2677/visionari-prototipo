// Home da Visionari: cursor líquido, travessia 3D, estoque na hora (gênio) e o quiosque.
import { $, $$, CALMO, CELULAR, temWebGL, carregar3D, cartao, observarRecortes } from './ui.js';
let THREE, criarOculos, ambiente, luzes, DPR, quandoVisivel, quandoLivre, PIVO, centroLente; // chegam com o módulo 3D
import { LOJAS, HORARIO, CANAIS, whats } from './config.js';
import { de, visiveis, aoMudar, lerEstoque, banners } from './estoque.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (t) => t * t * (3 - 2 * t);

/* ============ 1 · LIQUID CURSOR REVEAL ============
   Duas cenas do mesmo óculos: por cima, em cinza e com lente de leitura;
   por baixo, em cor, com lente de sol, sobre o amarelo da marca nova.
   O cursor (ou o dedo) abre a de baixo como uma gota. */
function heroi() {
  const sec = $('.heroi'), canvas = $('.heroi-gl');
  if (!temWebGL) { sec.classList.add('sem-gl'); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { sec.classList.add('sem-gl'); return; }
  renderer.setPixelRatio(DPR);
  const env = ambiente(renderer);
  const cena = (fundo, opts) => { const s = new THREE.Scene(); s.background = new THREE.Color(fundo); s.environment = env; luzes(s); const o = criarOculos(opts); s.add(o); return { s, o }; };
  const A = cena('#0d0d0c', { formato: 'redondo', cor: 'azul-tartaruga', lente: 'leitura' });
  const B = cena('#FFE600', { formato: 'redondo', cor: 'azul-tartaruga', lente: 'sol' });
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const N = 10;
  const rt = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { samples: CELULAR ? 0 : 4 }));
  const uni = { tA: { value: rt[0].texture }, tB: { value: rt[1].texture }, uP: { value: Array.from({ length: N }, () => new THREE.Vector3(0.5, 0.5, 0)) }, uT: { value: 0 }, uAsp: { value: 1 } };
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: uni, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      precision highp float; varying vec2 vUv;
      uniform sampler2D tA, tB; uniform vec3 uP[${N}]; uniform float uT, uAsp;
      float campo(vec2 p){ float f = 0.; for (int i = 0; i < ${N}; i++){ vec2 d = p - uP[i].xy; d.x *= uAsp; f += uP[i].z * uP[i].z / (dot(d, d) + 1e-5); } return f; }
      void main(){
        vec2 p = vUv + .006 * vec2(sin(vUv.y * 22. + uT * 1.7), cos(vUv.x * 19. + uT * 1.3));
        float f = campo(p), e = .004;
        vec2 gr = vec2(campo(p + vec2(e, 0.)) - f, campo(p + vec2(0., e)) - f);
        vec2 dir = gr / (length(gr) + 1e-5);
        float m = smoothstep(.96, 1.04, f);
        float borda = smoothstep(.9, 1., f) * (1. - m);
        vec3 a = texture2D(tA, vUv + dir * borda * .03).rgb;
        a = vec3(dot(a, vec3(.3, .59, .11))) * 1.25;
        vec3 b = texture2D(tB, vUv - dir * (1. - smoothstep(1., 3., f)) * .022).rgb;
        vec3 c = mix(a, b, m);
        c += borda * borda * .16;                               // brilho na beira da gota
        c *= 1. - m * (1. - smoothstep(1., 1.5, f)) * .12;      // sombra interna
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  const sTela = new THREE.Scene(); sTela.add(tela); const camTela = new THREE.Camera();

  let W = 1, H = 1;
  const medir = () => {
    W = sec.clientWidth; H = sec.clientHeight; renderer.setSize(W, H, false);
    rt.forEach((r) => r.setSize(W * DPR, H * DPR));
    cam.aspect = W / H; cam.position.z = W < 760 ? 13.5 : 10; cam.updateProjectionMatrix(); uni.uAsp.value = W / H;
  };
  medir(); new ResizeObserver(medir).observe(sec);

  // trilha da gota
  const pts = uni.uP.value, alvo = { x: 0.7, y: 0.5 }, mouse = { x: 0, y: 0 };
  let ultimoToque = -1e9;
  const mover = (e) => { const r = sec.getBoundingClientRect(); alvo.x = (e.clientX - r.left) / r.width; alvo.y = 1 - (e.clientY - r.top) / r.height; mouse.x = alvo.x * 2 - 1; mouse.y = alvo.y * 2 - 1; ultimoToque = performance.now(); sec.classList.add('tocou'); };
  sec.addEventListener('pointermove', mover, { passive: true });
  sec.addEventListener('pointerdown', mover, { passive: true });
  pts.forEach((p) => p.set(alvo.x, alvo.y, 0));

  quandoVisivel(sec, (t) => {
    const retrato = W < 760;
    if (performance.now() - ultimoToque > 2600) { // sem mão no comando: a gota passeia sozinha
      alvo.x = (retrato ? 0.5 : 0.68) + Math.sin(t * 0.7) * (retrato ? 0.22 : 0.16); alvo.y = (retrato ? 0.62 : 0.5) + Math.sin(t * 1.1 + 1) * 0.1;
    }
    const raio = retrato ? 0.085 : 0.15;
    pts[0].x += (alvo.x - pts[0].x) * 0.2; pts[0].y += (alvo.y - pts[0].y) * 0.2; pts[0].z = raio * (1 + Math.sin(t * 2.2) * 0.06);
    for (let i = 1; i < N; i++) { const k = 0.3 - i * 0.02; pts[i].x += (pts[i - 1].x - pts[i].x) * k; pts[i].y += (pts[i - 1].y - pts[i].y) * k; pts[i].z = raio * (0.62 - i * 0.05); }
    uni.uT.value = t;
    for (const { o } of [A, B]) {
      o.position.set(retrato ? 0 : 1.95, retrato ? 1.7 : 0.1, 0); o.scale.setScalar(retrato ? 0.78 : 1);
      o.rotation.set(0.1 + Math.sin(t * 0.6) * 0.05 - mouse.y * 0.12, -0.55 + Math.sin(t * 0.4) * 0.12 + mouse.x * 0.25, Math.sin(t * 0.5) * 0.03);
      o.position.y += Math.sin(t * 0.9) * 0.06;
    }
    renderer.setRenderTarget(rt[0]); renderer.render(A.s, cam);
    renderer.setRenderTarget(rt[1]); renderer.render(B.s, cam);
    renderer.setRenderTarget(null); renderer.render(sTela, camTela);
  });
  sec.classList.add('com-gl');
}

/* ============ 2 · 3D PAGE FLYTHROUGH ============
   A rolagem leva a câmera por uma galeria escura, de piso espelhado:
   as peças reais (fotos recortadas, sem fundo) flutuam sob focos de luz,
   depois os óculos da linha da casa em 3D, e no fim a câmera atravessa
   a lente de um óculos gigante e sai no amarelo da marca nova. */
function voo() {
  const sec = $('.voo'), canvas = $('.voo-gl'), paradas = $$('.voo-parada', sec), barra = $('.voo-barra i', sec);
  if (!temWebGL || CALMO) { sec.classList.add('sem-voo'); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { sec.classList.add('sem-voo'); return; }
  renderer.setPixelRatio(DPR); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), ESCURO = new THREE.Color('#070707'), SOL = new THREE.Color('#FFE600');
  scene.background = ESCURO.clone(); scene.fog = new THREE.FogExp2(ESCURO.clone(), CELULAR ? 0.05 : 0.042);
  scene.environment = ambiente(renderer);
  const chave = new THREE.DirectionalLight(0xfff1dd, 2.2); chave.position.set(3, 6, 4); scene.add(chave);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const cam = new THREE.PerspectiveCamera(CELULAR ? 62 : 46, 1, 0.05, 140);
  const CHAO = -1.9;

  // texturas de luz desenhadas na hora (halo redondo e facho vertical)
  const tex = (w, h, pintar) => { const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const halo = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const facho = tex(64, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, 'rgba(255,255,255,.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 256); const s = g.createLinearGradient(0, 0, 64, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(0.5, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = s; g.fillRect(0, 0, 64, 256); });
  const luzAditiva = (map, cor, op) => new THREE.MeshBasicMaterial({ map, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const plano = new THREE.PlaneGeometry(1, 1);

  // piso escuro e polido
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 200), new THREE.MeshStandardMaterial({ color: '#060606', roughness: 0.42, metalness: 0.3, envMapIntensity: 0.12, transparent: true }));
  piso.rotation.x = -Math.PI / 2; piso.position.set(0, CHAO, -80); scene.add(piso);

  // foco de luz + poça no chão para cada peça
  function foco(x, y, z, larg, cor = 0xfff0d8) {
    const f = new THREE.Mesh(plano, luzAditiva(facho, cor, 0.11)); f.scale.set(larg * 1.5, 7, 1); f.position.set(x, y + 3.1, z - 0.05); scene.add(f);
    const p = new THREE.Mesh(plano, luzAditiva(halo, cor, 0.26)); p.rotation.x = -Math.PI / 2; p.scale.set(larg * 2.1, larg * 1.3, 1); p.position.set(x, CHAO + 0.01, z); scene.add(p);
    return f;
  }

  const flutuantes = [];
  // ---- A · peças reais, recortadas (sem fundo, sem moldura) ----
  const R = 'img/recortes/';
  const recortes = ['telluride-havana-brown', 'sterling-matte-black-grey-flat', 'wynwood-ii-rose-gold-grey-flat', 'telluride-bordeaux', 'toscana-brown-optical', 'tompkins-titanium-tortoise', 'sydney-black-rose-mirror', 'washington-black-grey-flat',
    'quadrado-tartaruga-amarela-leitosa-fosca-sol', 'quadrado-verde-solido-fosco-leitura', 'quadrado-tartaruga-marrom-fosco-sol', 'quadrado-tartaruga-amarela-leitosa-fosca-leitura', 'quadrado-verde-solido-fosco-sol', 'quadrado-tartaruga-marrom-fosco-leitura'];
  const usar = CELULAR ? recortes.filter((_, i) => i % 2 === 0) : recortes;
  const PA = CELULAR ? 6.4 : 3.6, loader = new THREE.TextureLoader();
  usar.forEach((nome, i) => {
    const lado = i % 2 ? 1 : -1, x = CELULAR ? lado * 0.55 : lado * (2.3 + (i % 3) * 0.75), y = CELULAR ? (i % 2 ? 1.75 : -1.15) : -0.35 + ((i * 53) % 9) / 9 * 1.5, z = -7 - i * PA, L = CELULAR ? 2.3 : 2.9;
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -lado * (CELULAR ? 0.12 : 0.34);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
    const m = new THREE.Mesh(plano, mat); g.add(m);
    const refl = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); g.add(refl);
    quandoLivre(() => loader.load(R + nome + '.webp', (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const a = t.image.height / t.image.width;
      mat.map = t; mat.opacity = 1; mat.needsUpdate = true; m.scale.set(L, L * a, 1);
      refl.material.map = t; refl.material.opacity = 0.13; refl.material.needsUpdate = true; refl.scale.set(L, -L * a, 1); refl.position.y = 2 * (CHAO - y);
    }));
    scene.add(g); foco(x, y, z, L);
    flutuantes.push({ o: g, y, fase: i * 1.7, giro: 0, bal: 0.07 });
  });
  const zA = -7 - usar.length * PA;

  // ---- B · a linha da casa em 3D de verdade ----
  const linha = [['redondo', 'azul-tartaruga', 'leitura'], ['panto', 'tartaruga-amarela', 'sol'], ['quadrado', 'verde-solido', 'leitura'], ['redondo', 'verde-cristal', 'sol'], ['panto', 'preto', 'leitura'], ['quadrado', 'tartaruga-marrom', 'sol'], ['redondo', 'tartaruga-marrom', 'leitura'], ['panto', 'verde-solido', 'sol']];
  const usar3d = CELULAR ? linha.slice(0, 5) : linha, PB = CELULAR ? 4.6 : 3.1;
  usar3d.forEach(([formato, cor, lente], i) => quandoLivre(() => { // um óculos por vez, sem travar a rolagem
    const lado = i % 2 ? 1 : -1, x = CELULAR ? lado * 0.5 : lado * (1.55 + (i % 3) * 0.6), y = CELULAR ? (i % 2 ? 1.6 : -1.0) : -0.25 + ((i * 31) % 7) / 7 * 1.2, z = zA - 3 - i * PB;
    const o = criarOculos({ formato, cor, lente }); o.scale.setScalar(CELULAR ? 0.62 : 0.72); o.position.set(x, y, z); o.rotation.set(0.1, -lado * 0.6, lado * 0.06); scene.add(o);
    foco(x, y, z, 2.2, 0xfff7c0);
    flutuantes.push({ o, y, fase: i * 2.3, giro: lado * 0.16, bal: 0.1 });
  }));
  const zB = zA - 3 - usar3d.length * PB;

  // ---- C · a porta: um óculos gigante; a câmera atravessa a lente ----
  const zFim = zB - 9, ESC = 3.4;
  const gigante = criarOculos({ formato: 'redondo', cor: 'azul-tartaruga', lente: 'leitura' }); gigante.scale.setScalar(ESC); gigante.position.set(0, 0.2, zFim); scene.add(gigante);
  const xLente = -centroLente('redondo') * ESC, zFrente = zFim + PIVO * ESC;
  // a luz da marca nova mora atrás das duas lentes; a neblina a esconde até a câmera chegar perto
  const matSol = new THREE.MeshBasicMaterial({ color: SOL, toneMapped: false });
  for (const lado of [-1, 1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.47 * ESC * 1.03, 64), matSol); d.position.set(lado * -xLente, 0.2, zFrente - 0.42); scene.add(d); }
  const brilho = new THREE.Mesh(plano, luzAditiva(halo, 0xffe600, 0.4)); brilho.scale.set(15, 9, 1); brilho.position.set(0, 0.2, zFrente - 1.6); scene.add(brilho);

  // poeira no ar, desfocada
  const np = CELULAR ? 260 : 700, pos = new Float32Array(np * 3);
  for (let i = 0; i < np; i++) { pos[i * 3] = (Math.random() - 0.5) * 18; pos[i * 3 + 1] = CHAO + Math.random() * 7; pos[i * 3 + 2] = 6 + Math.random() * (zFim - 6); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const poeira = new THREE.Points(pg, new THREE.PointsMaterial({ map: halo, color: 0xfff2dc, size: 0.11, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false }));
  scene.add(poeira);

  const medir = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  medir(); new ResizeObserver(medir).observe(canvas);
  const mouse = { x: 0, y: 0 }, m2 = { x: 0, y: 0 };
  sec.addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  let p = 0, pv = 0;
  const progresso = () => { const r = sec.getBoundingClientRect(); p = clamp(-r.top / (r.height - innerHeight)); };
  addEventListener('scroll', progresso, { passive: true }); progresso(); pv = p;
  const zIni = 3.5, zSai = zFrente - 0.7, P_FIM = 0.9; // a câmera cruza a lente aos 90% da rolagem

  quandoVisivel(sec, (t) => {
    pv += (p - pv) * 0.085; m2.x += (mouse.x - m2.x) * 0.05; m2.y += (mouse.y - m2.y) * 0.05;
    const z = zIni + (zSai - zIni) * Math.min(1, pv / P_FIM);
    const kPorta = suave(clamp((z - (zFim + 16)) / -13));      // 0 longe, 1 colado na lente
    const serp = Math.sin(pv * 11) * (CELULAR ? 0.12 : 0.55) * (1 - kPorta);
    cam.position.set((serp + m2.x * 0.9) * (1 - kPorta) + xLente * kPorta, (0.15 - m2.y * 0.5) * (1 - kPorta) + 0.2 * kPorta + Math.sin(t * 0.5) * 0.03, z);
    cam.rotation.set(-m2.y * 0.06 * (1 - kPorta), (-m2.x * 0.1 - Math.cos(pv * 11) * 0.05) * (1 - kPorta) + kPorta * (1 - kPorta) * 0.5, Math.sin(pv * 7) * 0.025 * (1 - kPorta));
    const kFim = clamp((z - (zFrente + 3.2)) / -3.2);
    scene.background.copy(ESCURO).lerp(SOL, kFim * kFim); scene.fog.color.copy(scene.background); scene.fog.density = (CELULAR ? 0.05 : 0.042) * (1 - kFim);
    gigante.rotation.y = Math.sin(t * 0.4) * 0.02 * (1 - kPorta); gigante.visible = z > zFrente - 0.35; piso.material.opacity = 1 - kFim;
    for (const f of flutuantes) { f.o.position.y = f.y + Math.sin(t * 0.7 + f.fase) * f.bal; if (f.giro) f.o.rotation.y += f.giro * 0.016; }
    poeira.rotation.y = Math.sin(t * 0.05) * 0.02;
    renderer.render(scene, cam);
    canvas.style.opacity = 1 - clamp((pv - 0.925) / 0.05); // entrega para o amarelo exato da página
    barra.style.transform = `scaleX(${pv})`;
    sec.classList.toggle('claro', kFim > 0.5);
    for (const el of paradas) {
      const a = +el.dataset.de, b = +el.dataset.ate, o = clamp((pv - a) / 0.05) * clamp((b - pv) / 0.05);
      el.style.opacity = o; el.style.transform = `translateY(${(1 - o) * (pv < (a + b) / 2 ? 30 : -30)}px)`;
      el.classList.toggle('ativa', o > 0.5);
    }
  });
  sec.classList.add('com-voo');
}

/* ============ 3 · ESTOQUE NA HORA + GENIE SCROLL ============
   Os cartões saem da aba da loja como o gênio da lâmpada e voltam para ela
   quando se troca de loja. A rolagem controla a saída. */
function hoje() {
  const abas = $('.hoje-abas'), grade = $('.hoje-grade');
  let canal = 'cj', tempo = 1, anim = 0;
  abas.innerHTML = CANAIS.map((c) => `<button role="tab" data-canal="${c.id}" aria-selected="${c.id === canal}"><span>${c.curto}</span><b>0</b></button>`).join('');
  const lista = () => visiveis().filter((p) => de(p.id)[canal] > 0)
    .sort((a, b) => (de(b.id).destaque - de(a.id).destaque) || (de(b.id).novo - de(a.id).novo) || (de(a.id)[canal] - de(b.id)[canal])).slice(0, CELULAR ? 6 : 8);
  const pintar = () => {
    const e = lerEstoque();
    $$('button', abas).forEach((b) => { const c = b.dataset.canal; $('b', b).textContent = visiveis().reduce((s, p) => s + e[p.id][c], 0); b.setAttribute('aria-selected', c === canal); });
    const l = lista();
    grade.innerHTML = l.length ? l.map((p) => cartao(p, { genio: true })).join('') : '<p class="vazio">Nada disponível aqui hoje. Fale com a equipe pelo WhatsApp.</p>';
    const h = $('#heroi-estoque'); if (h) h.textContent = 'Hoje: ' + CANAIS.map((c) => `${c.curto} ${visiveis().reduce((s, p) => s + e[p.id][c.id], 0)}`).join(' · ') + ' peças';
    genio();
  };
  function genio() {
    const cards = $$('[data-genio]', grade); if (!cards.length) return;
    if (CALMO) { cards.forEach((c) => { c.style.transform = c.style.clipPath = ''; c.style.opacity = 1; }); return; }
    const g = grade.getBoundingClientRect(), a = $(`[data-canal="${canal}"]`, abas).getBoundingClientRect();
    const ax = a.left + a.width / 2 - g.left, ay = a.bottom - g.top;
    const rol = clamp((innerHeight * 0.92 - g.top) / (innerHeight * 0.55));
    cards.forEach((c, i) => {
      const linha = c.offsetTop, e0 = clamp(rol * (1 + cards.length * 0.1) - i * 0.1 - linha / 4000) * tempo, e = suave(clamp(e0));
      if (e >= 0.999) { c.style.transform = c.style.clipPath = ''; c.style.opacity = 1; return; }
      const cx = c.offsetLeft + c.offsetWidth / 2, dx = (ax - cx) * (1 - e), dy = (ay - c.offsetTop) * (1 - e) ** 1.6;
      const t = (1 - e) * 46;
      c.style.transformOrigin = '50% 0';
      c.style.transform = `translate(${dx}px, ${dy}px) scale(${0.05 + 0.95 * e}, ${0.12 + 0.88 * e})`;
      c.style.clipPath = `polygon(${t}% 0, ${100 - t}% 0, ${100 - t * 0.62}% 22%, ${100 - t * 0.25}% 55%, 100% 100%, 0 100%, ${t * 0.25}% 55%, ${t * 0.62}% 22%)`;
      c.style.opacity = clamp(e * 4);
    });
  }
  abas.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b || b.dataset.canal === canal) return;
    cancelAnimationFrame(anim);
    if (CALMO) { canal = b.dataset.canal; pintar(); return; }
    const t0 = performance.now(); let trocou = false;
    (function passo(t) {
      const k = (t - t0) / 1000;
      if (k < 0.36) tempo = 1 - k / 0.36;            // suga para a aba antiga
      else { if (!trocou) { trocou = true; canal = b.dataset.canal; tempo = 0; pintar(); } tempo = clamp((k - 0.36) / 0.6); }
      genio(); if (k < 0.96) anim = requestAnimationFrame(passo); else { tempo = 1; genio(); }
    })(t0);
  });
  addEventListener('scroll', genio, { passive: true }); addEventListener('resize', genio);
  aoMudar(pintar); pintar();
}

function lojas() {
  $('#lojas-grade').classList.toggle('uma', LOJAS.length === 1);
  $('#lojas-grade').innerHTML = LOJAS.map((l, i) => `
    <article class="loja surge" style="--d:${i * 0.1}s">
      <div class="recorte" data-recorte="${i ? 'diagonal' : 'cima'}"><img src="${l.foto}" alt="${l.marca}, ${l.local}" loading="lazy" width="1400" height="1050">${l.notaFoto ? `<small class="foto-nota">${l.notaFoto}</small>` : ''}</div>
      <div class="loja-texto">
        <p class="olho">${l.marca}</p><h3 class="d2">${l.local}</h3>
        <p>${l.desc}</p><p>${l.endereco}<br>${l.cep}</p>
        <dl>${HORARIO.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <div class="acoes"><a class="btn cheio" href="${l.mapa}" target="_blank" rel="noopener">Como chegar</a>
        <a class="btn whats" href="${whats('Olá! Gostaria de falar com a equipe da Visionari.')}" target="_blank" rel="noopener">Falar no WhatsApp</a>
        <a class="btn" href="colecao.html?loja=${l.id}">Ver o que tem hoje</a></div>
      </div>
    </article>`).join('');
  observarRecortes();
}

// Banners editáveis pelo painel: abertura e campanha
function faixas() {
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const pintar = () => {
    const { heroi: h, campanha: c } = banners(), sec = $('.heroi');
    $('[data-b=olho]', sec).textContent = h.olho;
    $('[data-b=titulo]', sec).innerHTML = h.titulo.split(String.fromCharCode(10)).filter(Boolean).map((l, i) => `<span style="--i:${i}">${esc(l)}</span>`).join('');
    $('[data-b=texto]', sec).textContent = h.texto;
    const b = $('[data-b=botao]', sec); b.textContent = h.botao; b.href = h.link;
    const s = $('#campanha'); s.hidden = !c.ativo;
    $('img', s).src = c.imagem; $('img', s).alt = c.titulo; $('.olho', s).textContent = c.olho; $('h2', s).textContent = c.titulo; $('.lead', s).textContent = c.texto;
    const a = $('a', s); a.textContent = c.botao; a.href = c.link; if (/ozi\.html/.test(c.link)) a.dataset.tunel = 'ozi'; else delete a.dataset.tunel;
  };
  pintar(); aoMudar(pintar);
}

faixas(); lojas(); hoje();
// As cenas 3D só são montadas depois que o texto já está na tela.
if (!temWebGL || CALMO) $('.voo').classList.add('sem-voo');
if (!temWebGL) $('.heroi').classList.add('sem-gl');
else carregar3D().then((m) => {
  ({ THREE, criarOculos, ambiente, luzes, DPR, quandoVisivel, quandoLivre, PIVO, centroLente } = m);
  heroi(); if (!CALMO) quandoLivre(voo);
}).catch(() => { $('.heroi').classList.add('sem-gl'); $('.voo').classList.add('sem-voo'); });
