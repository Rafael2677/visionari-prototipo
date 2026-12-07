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
  const T = CELULAR ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), r = rnd(11);
  g.fillStyle = base; g.fillRect(0, 0, T, T);
  if (T > 512) g.scale(T / 512, T / 512); // mesmo desenho, com o dobro de definição
  { const T = 512; // daqui em diante as medidas são as do desenho original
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
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.repeat.set(0.62, 0.62); t.offset.set(0.5, 0.5);
  return (texCache[k] = t);
}
// grão do acetato fosco: quebra o brilho em microvariações, como o material lixado de verdade
let grao = null;
function texGrao() {
  if (grao) return grao;
  const T = 256, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), im = g.createImageData(T, T), r = rnd(7);
  for (let i = 0; i < T * T; i++) { const v = 196 + r() * 59; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  grao = new THREE.CanvasTexture(c); grao.wrapS = grao.wrapT = THREE.RepeatWrapping; grao.repeat.set(9, 9);
  return grao;
}
const clarear = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k);
const matCache = {};
function materiais(cor) {
  if (matCache[cor]) return matCache[cor];
  const a = ACAB[cor] || ACAB.preto;
  // acetato fosco: difuso, verniz acetinado, grão fino e um brilho suave nas quinas (sheen)
  const comum = { roughness: 0.5, roughnessMap: texGrao(), metalness: 0, envMapIntensity: 1.05, clearcoat: 0.3, clearcoatRoughness: 0.42, sheen: 0.35, sheenRoughness: 0.55, specularIntensity: 0.9 };
  // a tartaruga deixa passar luz nas partes claras: o mesmo desenho, bem fraco, como luz própria
  const tart = (t) => new THREE.MeshPhysicalMaterial({ ...comum, map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.09, sheenColor: new THREE.Color('#d9b27a'), roughness: 0.46 });
  let aro;
  if (a.tipo === 'tartaruga') aro = tart(texTartaruga(a.base, a.mancha));
  else if (a.tipo === 'bicolor') aro = tart(texTartaruga(a.base, a.mancha, a.a));
  else if (a.tipo === 'cristal') aro = new THREE.MeshPhysicalMaterial({ ...comum, color: a.a, emissive: a.a, emissiveIntensity: 0.1, sheenColor: clarear(a.a, 0.6), transparent: true, opacity: 0.8, roughness: 0.34, clearcoat: 0.65, clearcoatRoughness: 0.25 });
  else aro = new THREE.MeshPhysicalMaterial({ ...comum, color: a.a, sheenColor: clarear(a.a, 0.28) });
  const haste = a.haste ? new THREE.MeshPhysicalMaterial({ ...comum, color: a.haste, emissive: a.haste, emissiveIntensity: 0.08, sheenColor: clarear(a.haste, 0.6), transparent: true, opacity: 0.88, roughness: 0.38 }) : aro;
  return (matCache[cor] = { aro, haste });
}
const METAL = new THREE.MeshStandardMaterial({ color: '#e4e4e4', roughness: 0.16, metalness: 1, envMapIntensity: 1.3 });
const OURO = new THREE.MeshStandardMaterial({ color: '#e3b65a', roughness: 0.22, metalness: 1, envMapIntensity: 1.3 });

// ---------- lentes ----------
// Cada lente tem duas camadas: a cor do vidro (absorção) e, por cima, só o reflexo
// (somado à imagem), com o leve verde-arroxeado do tratamento antirreflexo.
function texDegrade() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(30,19,13,.96)'); gr.addColorStop(0.55, 'rgba(44,29,20,.9)'); gr.addColorStop(1, 'rgba(74,50,33,.7)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function matLentes(lente) {
  if (LENTES[lente]) return LENTES[lente];
  const sol = lente === 'sol';
  const cor = sol
    ? new THREE.MeshBasicMaterial({ map: texDegrade(), transparent: true, depthWrite: false, side: THREE.DoubleSide })
    : new THREE.MeshBasicMaterial({ color: '#dfeaf6', transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const reflexo = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.03, metalness: 0, ior: 1.52, envMapIntensity: sol ? 0.85 : 0.42, specularIntensity: sol ? 1 : 0.6,
    clearcoat: sol ? 0.6 : 0, clearcoatRoughness: 0.02, iridescence: sol ? 0.15 : 0.85, iridescenceIOR: 1.38, iridescenceThicknessRange: [120, 300],
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    // soma só a cor: o alfa da tela fica como está (a página continua aparecendo através da lente)
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  return (LENTES[lente] = { cor, reflexo });
}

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

// lente abaulada: anéis do centro até o contorno, com a curva-base de uma lente real
const BOJO = 0.034;
function geoLente(formato, cx) {
  const m = MED[formato] || MED.redondo, N = 72, R = 8, cont = contorno(formato, 0.012, N);
  const pos = [cx, 0, curvar(cx) + BOJO], uv = [0.5, 0.5], idx = [], bm = Math.max(m.bt, m.bb);
  for (let r = 1; r <= R; r++) { const k = r / R; for (let i = 0; i < N; i++) {
    const x = cx + cont[i].x * k, y = cont[i].y * k;
    pos.push(x, y, curvar(x) + BOJO * (1 - k * k)); uv.push(0.5 + (cont[i].x * k) / (2 * m.a), 0.5 + y / (2 * bm));
  } }
  for (let i = 0; i < N; i++) idx.push(0, 1 + i, 1 + ((i + 1) % N));
  for (let r = 0; r < R - 1; r++) for (let i = 0; i < N; i++) {
    const a = 1 + r * N + i, b = 1 + r * N + ((i + 1) % N), c = a + N, d = b + N; idx.push(a, c, d, a, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

// haste: perfil de lado, cantos arredondados, curvando para dentro na ponta
function geoHaste(lado) {
  const h = new THREE.Shape();
  h.moveTo(0, 0.068); h.lineTo(0.14, 0.066); h.lineTo(1.95, 0.05); h.quadraticCurveTo(2.5, 0.04, 2.82, -0.36);
  h.quadraticCurveTo(2.9, -0.5, 2.76, -0.47); h.quadraticCurveTo(2.44, -0.09, 1.95, -0.058); h.lineTo(0.14, -0.066); h.lineTo(0, -0.068); h.closePath();
  const gh = new THREE.ExtrudeGeometry(h, { depth: 0.036, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: CELULAR ? 4 : 7, steps: 1, curveSegments: 24 });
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
  const gF = cache.f || (cache.f = fixa(dobrar(new THREE.ExtrudeGeometry(s, { depth: PROF - 2 * B, bevelEnabled: true, bevelSize: B * 0.7, bevelThickness: B, bevelSegments: CELULAR ? 5 : 8, steps: 1, curveSegments: 12 }).translate(0, 0, -(PROF - 2 * B) / 2))));
  const frente = new THREE.Mesh(gF, mat.aro); frente.castShadow = frente.receiveShadow = true; g.add(frente);

  // lentes: superfície abaulada (o reflexo do estúdio escorre por ela quando o óculos gira)
  const ml = matLentes(lente);
  for (const lado of [-1, 1]) {
    const gl = cache['l' + lado] || (cache['l' + lado] = fixa(geoLente(formato, lado * cx)));
    const l = new THREE.Mesh(gl, ml.cor); l.renderOrder = 2; g.add(l);
    const rf = new THREE.Mesh(gl, ml.reflexo); rf.renderOrder = 3; g.add(rf);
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
    // dobradiça de três corpos, como nas charneiras de metal
    for (const dy of [-0.037, 0, 0.037]) { const dob = new THREE.Mesh(PECAS.dobradica, METAL); dob.scale.y = 0.3; dob.position.set(xh - lado * 0.028, yC + dy, zh - 0.03); g.add(dob); }

    const gh = HASTES[lado] || (HASTES[lado] = fixa(geoHaste(lado)));
    const haste = new THREE.Group(); haste.name = 'haste';
    const mh = new THREE.Mesh(gh, mat.haste); mh.castShadow = true; haste.add(mh);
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
  // Estúdio de fotografia de produto, montado em código (faz o papel de um HDRI):
  // softboxes com a borda esfumada, que é o que dá o reflexo macio nas lentes e no metal.
  const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
  s.background = new THREE.Color(0.085, 0.085, 0.092);
  const T = 64, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), im = g.createImageData(T, T), sv = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const u = (x + 0.5) / T, v = (y + 0.5) / T, k = 255 * sv(Math.min(u, 1 - u) / 0.2) * sv(Math.min(v, 1 - v) / 0.2), i = (y * T + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = k; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const macio = new THREE.CanvasTexture(c);
  const luz = (w, h, x, y, z, i, cor = [1, 1, 1]) => { const mm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: macio, color: new THREE.Color(i * cor[0], i * cor[1], i * cor[2]), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); mm.position.set(x, y, z); mm.lookAt(0, 0, 0); s.add(mm); };
  luz(11, 6.5, 0, 8, 3.5, 10);                     // softbox principal, de cima e um pouco à frente
  luz(2.6, 10, -8, 1.5, 4, 7.5, [1, 0.96, 0.9]);   // tira lateral quente
  luz(2.6, 10, 8, 1, -1, 6, [0.9, 0.95, 1]);       // tira lateral fria
  luz(8, 3, 0, 2.2, 9, 2.4);                       // preenchimento frontal
  luz(14, 14, 0, -7, 0, 0.6, [1, 0.98, 0.95]);     // rebatedor no chão
  luz(5, 3.5, 0, 3.5, -9, 4.5);                    // contraluz, recorta o contorno
  luz(1.1, 1.1, 5, 7, 6, 26);                      // ponto pequeno e forte: a faísca no metal
  const t = pm.fromScene(s, 0.012).texture; pm.dispose(); macio.dispose(); return t;
}
export function luzes(scene, { sombras = false } = {}) {
  const d = new THREE.DirectionalLight(0xfff6ea, sombras ? 0.95 : 1.4); d.position.set(1.2, 5.2, 4.2); scene.add(d);
  if (sombras) { // a haste faz sombra na frente, e a frente nela mesma: é o que tira o ar de desenho
    d.castShadow = true; d.shadow.mapSize.set(CELULAR ? 1024 : 2048, CELULAR ? 1024 : 2048);
    Object.assign(d.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 16 });
    d.shadow.bias = -0.0006; d.shadow.normalBias = 0.012; d.shadow.radius = 9; d.shadow.blurSamples = 16;
  }
  const r = new THREE.DirectionalLight(0xdfe8ff, 0.5); r.position.set(-3, 1.5, -4); scene.add(r); // recorte por trás
  scene.add(new THREE.AmbientLight(0xffffff, sombras ? 0.22 : 0.14));
}
// sombra de contato: mancha macia que "pousa" o óculos numa superfície
export function sombraContato(cor = 0x1b120c, opacidade = 0.3) {
  const T = 128, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), gr = g.createRadialGradient(T / 2, T / 2, 0, T / 2, T / 2, T / 2);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#9a9a9a'); gr.addColorStop(0.65, '#2e2e2e'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, T, T);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: cor, alphaMap: new THREE.CanvasTexture(c), transparent: true, opacity: opacidade, depthWrite: false, toneMapped: false }));
  m.renderOrder = -1; return m;
}

// cena simples pronta: renderer + câmera + redimensionamento
export function montar(canvas, { alpha = true, fov = 30, sombras = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(DPR); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  if (sombras) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  const scene = new THREE.Scene(); scene.environment = ambiente(renderer); luzes(scene, { sombras });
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
