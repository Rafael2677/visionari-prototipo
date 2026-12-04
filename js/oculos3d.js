// Óculos em 3D, modelado por código a partir do que as imagens do cliente
// mostram: aro (redondo, panto ou quadrado), ponte, dois rebites de cada
// lado, hastes e o símbolo (o "o" com três tracinhos) gravado na haste.
// É um modelo ilustrativo: não substitui a foto oficial do produto.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

export const CELULAR = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
export const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DPR = Math.min(window.devicePixelRatio || 1, CELULAR ? 1.5 : 2);
export const temWebGL = (() => {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
})();

// ---------- acabamentos ----------
// Cores amostradas das fotos reais do catálogo (acetato fosco).
const ACAB = {
  'azul-tartaruga': { tipo: 'bicolor', a: '#2c6cc4', base: '#8a5522', mancha: '#1a0d06', haste: '#2c6cc4' },
  'tartaruga-marrom': { tipo: 'tartaruga', base: '#6e4019', mancha: '#120904' },
  'tartaruga-amarela': { tipo: 'tartaruga', base: '#e3a93a', mancha: '#3d220c' },
  'verde-solido': { tipo: 'solido', a: '#5f9560' },
  'verde-cristal': { tipo: 'cristal', a: '#8f9c33' },
  'preto': { tipo: 'solido', a: '#161616' },
  // cores do estudo de marca (brand book)
  'azul-solido': { tipo: 'solido', a: '#1f4fa3' },
  'mostarda': { tipo: 'cristal', a: '#e0a820' },
  'oliva': { tipo: 'solido', a: '#5a6b3e' },
  'vinho': { tipo: 'solido', a: '#6b1e32' },
  'sol': { tipo: 'solido', a: '#FFE600' },
  'terracota': { tipo: 'solido', a: '#D4643F' },
};

function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const texCache = {};
// acetato tartaruga: manchas escuras orgânicas em camadas sobre o âmbar
function texTartaruga(base, mancha, bicolor) {
  const k = base + mancha + (bicolor || '');
  if (texCache[k]) return texCache[k];
  const T = 512, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), r = rnd(11);
  g.fillStyle = base; g.fillRect(0, 0, T, T);
  // veios claros de mel
  for (let i = 0; i < 26; i++) { const x = r() * T, y = r() * T, rad = 30 + r() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,214,130,.28)'); gr.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  // manchas: cada uma é um punhado de elipses que se fundem
  const borra = (n, rmin, rmax, alfa) => { for (let i = 0; i < n; i++) {
    let x = r() * T, y = r() * T; const ang = r() * 3.14, nn = 2 + ((r() * 4) | 0);
    for (let j = 0; j < nn; j++) {
      const rad = rmin + r() * (rmax - rmin), gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, mancha + alfa); gr.addColorStop(0.5, mancha + alfa); gr.addColorStop(1, mancha + '00');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad, rad * (0.45 + r() * 0.4), ang + (r() - 0.5), 0, 7); g.fill();
      x += Math.cos(ang) * rad * 0.8 + (r() - 0.5) * rad; y += Math.sin(ang) * rad * 0.8 + (r() - 0.5) * rad;
    } } };
  borra(34, 26, 62, 'f2'); borra(40, 12, 30, 'd9'); borra(60, 4, 12, 'aa');
  if (bicolor) { // metade de cima lisa, como na peça azul + tartaruga
    const gr = g.createLinearGradient(0, 0, 0, T);
    gr.addColorStop(0, bicolor); gr.addColorStop(0.47, bicolor); gr.addColorStop(0.6, bicolor + '00');
    g.fillStyle = gr; g.fillRect(0, 0, T, T);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  t.repeat.set(0.62, 0.62); t.offset.set(0.5, 0.5);
  return (texCache[k] = t);
}
const matCache = {};
function materiais(cor) {
  if (matCache[cor]) return matCache[cor];
  const a = ACAB[cor] || ACAB.preto;
  // acetato fosco: difuso, com um verniz leve que pega os reflexos do estúdio
  const comum = { roughness: 0.58, metalness: 0, envMapIntensity: 1.0, clearcoat: 0.35, clearcoatRoughness: 0.55 };
  let aro;
  if (a.tipo === 'tartaruga') aro = new THREE.MeshPhysicalMaterial({ ...comum, map: texTartaruga(a.base, a.mancha), roughness: 0.5 });
  else if (a.tipo === 'bicolor') aro = new THREE.MeshPhysicalMaterial({ ...comum, map: texTartaruga(a.base, a.mancha, a.a), roughness: 0.5 });
  else if (a.tipo === 'cristal') aro = new THREE.MeshPhysicalMaterial({ ...comum, color: a.a, transparent: true, opacity: 0.8, roughness: 0.38, clearcoat: 0.6 });
  else aro = new THREE.MeshPhysicalMaterial({ ...comum, color: a.a });
  const haste = a.haste ? new THREE.MeshPhysicalMaterial({ ...comum, color: a.haste, transparent: true, opacity: 0.88, roughness: 0.42 }) : aro;
  return (matCache[cor] = { aro, haste });
}
const METAL = new THREE.MeshStandardMaterial({ color: '#dcdcdc', roughness: 0.22, metalness: 1 });
const OURO = new THREE.MeshStandardMaterial({ color: '#e3b65a', roughness: 0.28, metalness: 1 });

// ---------- medidas (1 unidade ≈ 49 mm) ----------
// lente ~46–50 mm, ponte ~21 mm, aro ~3,7 mm, haste ~145 mm, como nas peças reais
const MED = {
  redondo: { a: 0.47, bt: 0.47, bb: 0.47, nt: 2, nb: 2 },
  panto: { a: 0.49, bt: 0.4, bb: 0.46, nt: 2.5, nb: 2.05 },
  quadrado: { a: 0.5, bt: 0.365, bb: 0.4, nt: 3.0, nb: 2.8 },
};
const GEO = {}, HASTES = {}, LENTES = {};
const fixa = (geo) => { geo.userData.fixa = true; return geo; };
const PECAS = { plaqueta: fixa(new THREE.SphereGeometry(1, 16, 12)), rebite: fixa(new THREE.SphereGeometry(0.0155, 12, 8)), dobradica: fixa(new THREE.CylinderGeometry(0.02, 0.02, 0.105, 12)) };
const ESP = 0.056, PROF = 0.08, PONTE = 0.215, CURVA = 0.055, HASTE = 2.9;
export const PIVO = 1.0;
export const centroLente = (formato = 'redondo') => (MED[formato] || MED.redondo).a + PONTE;
const curvar = (x) => -CURVA * x * x; // a frente acompanha a curva do rosto

function ponto(m, t, folga) {
  const c = Math.cos(t), s = Math.sin(t), e = s >= 0 ? m.nt : m.nb, b = (s >= 0 ? m.bt : m.bb) + folga;
  return new THREE.Vector2((m.a + folga) * Math.sign(c) * Math.abs(c) ** (2 / e), b * Math.sign(s) * Math.abs(s) ** (2 / e));
}
function contorno(formato, folga = 0, n = 96) {
  const m = MED[formato] || MED.redondo, pts = [];
  for (let i = 0; i < n; i++) pts.push(ponto(m, (i / n) * Math.PI * 2, folga));
  return pts;
}
const G = Math.PI / 180;
// frente inteira numa peça só: dois aros, ponte em sela e as duas charneiras
function formaFrente(formato) {
  const m = MED[formato] || MED.redondo, cx = m.a + PONTE;
  const tB = 166 * G, tT = 139 * G, t1 = 14 * G, t2 = 32 * G; // ponte (baixo, cima) e charneira (baixo, cima)
  const dir = []; // aro direito, anti-horário, de tB até tT pelo lado de fora
  const passo = 3 * G;
  for (let t = tB; t < 360 * G + t1 - 1e-6; t += passo) dir.push(ponto(m, t, ESP));
  const p1 = ponto(m, t1, ESP), p2 = ponto(m, t2, ESP), xl = m.a + ESP + 0.105;
  dir.push(p1, new THREE.Vector2(xl - 0.012, p1.y - 0.004), new THREE.Vector2(xl, p1.y + 0.014), new THREE.Vector2(xl, p2.y - 0.01), new THREE.Vector2(xl - 0.014, p2.y + 0.006), p2);
  for (let t = t2 + passo; t <= tT + 1e-6; t += passo) dir.push(ponto(m, t, ESP));
  const D = dir.map((p) => new THREE.Vector2(p.x + cx, p.y));
  const E = D.map((p) => new THREE.Vector2(-p.x, p.y)).reverse();
  const curva = (a, b, cy, n = 12) => { const o = []; for (let i = 1; i < n; i++) { const k = i / n, u = 1 - k; o.push(new THREE.Vector2(u * u * a.x + 2 * u * k * 0 + k * k * b.x, u * u * a.y + 2 * u * k * cy + k * k * b.y)); } return o; };
  const topoD = D[D.length - 1], baseD = D[0];
  const pts = [...D, ...curva(topoD, E[0], topoD.y - 0.035), ...E, ...curva(E[E.length - 1], baseD, baseD.y + 0.2)];
  const s = new THREE.Shape(pts);
  for (const lado of [-1, 1]) s.holes.push(new THREE.Path(contorno(formato, 0).map((p) => new THREE.Vector2(p.x + lado * cx, p.y)).reverse()));
  return { s, cx, yC: (p1.y + p2.y) / 2, xl: cx + xl };
}
function dobrar(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), ang = Math.atan(-2 * CURVA * x), c = Math.cos(ang), s = Math.sin(ang), nx = n.getX(i), nz = n.getZ(i);
    p.setZ(i, p.getZ(i) + curvar(x)); n.setX(i, nx * c - nz * s); n.setZ(i, nx * s + nz * c);
  }
  p.needsUpdate = true; n.needsUpdate = true; return geo;
}

// haste: perfil de lado, cantos arredondados, curvando para dentro na ponta
function geoHaste(lado) {
  const h = new THREE.Shape();
  h.moveTo(0, 0.068); h.lineTo(0.14, 0.066); h.lineTo(1.95, 0.05); h.quadraticCurveTo(2.5, 0.04, 2.82, -0.36);
  h.quadraticCurveTo(2.9, -0.5, 2.76, -0.47); h.quadraticCurveTo(2.44, -0.09, 1.95, -0.058); h.lineTo(0.14, -0.066); h.lineTo(0, -0.068); h.closePath();
  const gh = new THREE.ExtrudeGeometry(h, { depth: 0.036, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, steps: 1, curveSegments: 20 });
  gh.translate(0, 0, -0.018); gh.rotateY(Math.PI / 2); // o comprimento passa a ir para trás (-z)
  const pp = gh.attributes.position;
  for (let i = 0; i < pp.count; i++) { const k = Math.min(1, -pp.getZ(i) / HASTE); pp.setX(i, pp.getX(i) - lado * (0.2 * k * k * k + 0.02 * k)); }
  pp.needsUpdate = true; gh.computeVertexNormals();
  return gh;
}

export function criarOculos({ formato = 'redondo', cor = 'azul-tartaruga', lente = 'leitura' } = {}) {
  const g = new THREE.Group(); g.name = 'oculos';
  const m = MED[formato] || MED.redondo, mat = materiais(cor);
  const { s, cx, yC, xl } = formaFrente(formato);
  const B = 0.02; // raio do arredondado das quinas

  // frente
  // as geometrias pesadas são feitas uma vez por formato e reaproveitadas (só o material muda)
  const cache = GEO[formato] || (GEO[formato] = {});
  const gF = cache.f || (cache.f = fixa(dobrar(new THREE.ExtrudeGeometry(s, { depth: PROF - 2 * B, bevelEnabled: true, bevelSize: B * 0.6, bevelThickness: B, bevelSegments: 4, steps: 1, curveSegments: 12 }).translate(0, 0, -(PROF - 2 * B) / 2))));
  g.add(new THREE.Mesh(gF, mat.aro));

  // lentes
  const matLente = LENTES[lente] || (LENTES[lente] = lente === 'sol'
    ? new THREE.MeshPhysicalMaterial({ color: '#33231a', roughness: 0.16, metalness: 0, transparent: true, opacity: 0.93, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 0.5, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ color: '#eef6ff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.09, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }));
  for (const lado of [-1, 1]) {
    const gl = cache['l' + lado] || (cache['l' + lado] = fixa(dobrar(new THREE.ShapeGeometry(new THREE.Shape(contorno(formato, 0.012).map((p) => new THREE.Vector2(p.x + lado * cx, p.y)))))));
    const l = new THREE.Mesh(gl, matLente); l.renderOrder = 2; g.add(l);
  }

  for (const lado of [-1, 1]) {
    // plaqueta de nariz, do próprio acetato
    const pl = new THREE.Mesh(PECAS.plaqueta, mat.aro);
    pl.scale.set(0.038, 0.115, 0.05); pl.position.set(lado * (PONTE - 0.02), -0.1, -PROF / 2 - 0.028 + curvar(PONTE)); pl.rotation.set(0.25, lado * 0.5, lado * 0.28); g.add(pl);
    // rebites da frente
    for (const dx of [-0.078, -0.03]) {
      const x = lado * (xl + dx), rb = new THREE.Mesh(PECAS.rebite, METAL);
      rb.scale.z = 0.45; rb.position.set(x, yC, PROF / 2 + curvar(x) + 0.001); g.add(rb);
    }
    // dobradiça
    const xh = lado * (xl - 0.03), zh = -PROF / 2 + curvar(xh);
    const dob = new THREE.Mesh(PECAS.dobradica, METAL); dob.position.set(xh - lado * 0.028, yC, zh - 0.03); g.add(dob);

    const gh = HASTES[lado] || (HASTES[lado] = fixa(geoHaste(lado)));
    const haste = new THREE.Group(); haste.name = 'haste';
    haste.add(new THREE.Mesh(gh, mat.haste));
    const face = lado * 0.032;
    // símbolo na face de fora: o "o" e três tracinhos
    const zs = -0.5, o = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0075, 10, 30), OURO);
    o.rotation.y = Math.PI / 2; o.position.set(face, 0, zs); if (lado === 1) o.name = 'simbolo'; haste.add(o);
    [-0.15, 0.45, 1.05].forEach((ang) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.007), OURO);
      t.position.set(face, Math.cos(ang) * 0.058, zs + Math.sin(ang) * 0.058); t.rotation.x = ang; haste.add(t);
    });
    for (const dz of [-0.09, -0.15]) {
      const rb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), METAL);
      rb.scale.x = 0.45; rb.position.set(face, 0, dz); haste.add(rb);
    }
    haste.position.set(xh, yC, zh - 0.01);
    haste.rotation.y = lado * -0.03;
    g.add(haste);
  }

  g.children.forEach((c) => (c.position.z += PIVO)); // pivô perto do meio do óculos
  g.userData = { formato, cor, lente };
  return g;
}

export function trocarOculos(pai, opts) {
  const velho = pai.getObjectByName('oculos');
  const novo = criarOculos(opts);
  if (velho) { novo.rotation.copy(velho.rotation); novo.position.copy(velho.position); novo.scale.copy(velho.scale); pai.remove(velho); descartar(velho); }
  pai.add(novo); return novo;
}
export function descartar(obj) { obj.traverse((o) => { if (o.geometry && !o.geometry.userData.fixa) o.geometry.dispose(); }); }

// ---------- trabalho pesado sem travar a página ----------
const tarefas = []; let ocupado = false;
function proxima() {
  const f = tarefas.shift(); if (!f) { ocupado = false; return; }
  const ir = () => { try { f(); } finally { proxima(); } };
  if ('requestIdleCallback' in window) requestIdleCallback(ir, { timeout: 500 }); else setTimeout(ir, 40);
}
// roda uma tarefa por vez, nos intervalos em que o navegador está livre
export function quandoLivre(fn) { tarefas.push(fn); if (!ocupado) { ocupado = true; proxima(); } }
export const quadro = () => new Promise((r) => requestAnimationFrame(() => r()));
// só chama fn quando o elemento está chegando perto da tela
export function pertoDaTela(el, fn, margem = '100%') {
  if (!('IntersectionObserver' in window)) { fn(); return; }
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margem + ' 0px' }); io.observe(el);
}

// ---------- ambiente de estúdio (reflexos) ----------
export function ambiente(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
  s.background = new THREE.Color(0.12, 0.12, 0.13);
  const luz = (w, h, x, y, z, i, cor = [1, 1, 1]) => { const mm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i * cor[0], i * cor[1], i * cor[2]), side: THREE.DoubleSide })); mm.position.set(x, y, z); mm.lookAt(0, 0, 0); s.add(mm); };
  luz(9, 5, 0, 8, 3, 9);                       // softbox grande, de cima
  luz(2.2, 9, -8, 1.5, 4, 6, [1, 0.97, 0.92]); // tira lateral quente
  luz(2.2, 9, 8, 1, -1, 5, [0.92, 0.96, 1]);   // tira lateral fria
  luz(7, 2.5, 0, 2.5, 9, 2.6);                 // preenchimento frontal
  luz(12, 12, 0, -7, 0, 0.55);                 // rebatedor no chão
  luz(4, 3, 0, 3, -9, 3.2);                    // contraluz
  const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}
export function luzes(scene) {
  const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(2, 4, 5); scene.add(d);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
}

// cena simples pronta: renderer + câmera + redimensionamento
export function montar(canvas, { alpha = true, fov = 30 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(DPR); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(); scene.environment = ambiente(renderer); luzes(scene);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const medir = () => {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    return { w, h };
  };
  medir(); new ResizeObserver(medir).observe(canvas);
  return { renderer, scene, camera, medir };
}

// só anima o que está na tela
export function quandoVisivel(el, fn) {
  let visivel = false, raf = 0, t0 = performance.now();
  const laco = (t) => { if (!visivel) return; fn((t - t0) / 1000, t); raf = requestAnimationFrame(laco); };
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting && !document.hidden;
    cancelAnimationFrame(raf); if (visivel) raf = requestAnimationFrame(laco);
  }, { rootMargin: '80px' }).observe(el);
}

// ---------- fotos geradas do modelo (para cartões e seletores) ----------
let estudio = null; const fotos = {};
export function fotografar(opts, cfg = {}) {
  if (!temWebGL) return null;
  const k = JSON.stringify([opts, cfg.w || 480, cfg.h || 320, cfg.vista || 'tres-quartos', cfg.zoom || 1]);
  if (fotos[k]) return fotos[k];
  return (fotos[k] = desenhar(opts, cfg).toDataURL('image/png'));
}
function desenhar(opts, { w = 480, h = 320, vista = 'tres-quartos', zoom = 1 } = {}) {
  if (!estudio) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const renderer = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    const scene = new THREE.Scene(); scene.environment = ambiente(renderer); luzes(scene);
    estudio = { c, renderer, scene, camera: new THREE.PerspectiveCamera(26, 1, 0.1, 50) };
  }
  const { c, renderer, scene, camera } = estudio;
  const esc = CELULAR ? 1.5 : 2; renderer.setPixelRatio(1); renderer.setSize(w * esc, h * esc, false);
  camera.aspect = w / h; camera.position.set(0, 0.02, 8.6 / zoom / Math.min(1, camera.aspect / 1.5)); camera.updateProjectionMatrix();
  const o = criarOculos(opts);
  if (vista === 'tres-quartos') o.rotation.set(0.14, -0.55, 0);
  else if (vista === 'frente') o.rotation.set(0.05, 0, 0);
  else if (vista === 'perfil') o.rotation.set(0, -Math.PI / 2, 0);
  scene.add(o); renderer.render(scene, camera); scene.remove(o); descartar(o);
  return c;
}
export const VAZIA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
// a foto é gerada depois, sem segurar a abertura da página
export function fotoDepois(img, opts, cfg = {}) {
  quandoLivre(() => {
    if (!temWebGL) return;
    const k = JSON.stringify([opts, cfg.w || 480, cfg.h || 320, cfg.vista || 'tres-quartos', cfg.zoom || 1]);
    if (fotos[k]) { img.src = fotos[k]; return; }
    desenhar(opts, cfg); // renderiza no estúdio; a compressão da imagem acontece fora da linha principal
    estudio.c.toBlob((b) => { if (b) img.src = fotos[k] = URL.createObjectURL(b); }, 'image/png');
  });
}
