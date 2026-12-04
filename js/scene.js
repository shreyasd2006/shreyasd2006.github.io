// One precision lens, modelled in code and rendered live.
// Scroll drives it: assemble → face you and stop down → explode into six elements →
// dock beside the reading → turn its focus ring through the work → dive through the glass.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement;
const canvas = document.getElementById('stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { root.classList.add('no-gl'); throw e; }
window.__glReady = true;
const narrowAtStart = innerWidth < 860;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, narrowAtStart ? 1.25 : 1.5));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0xebebee, 1);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 0.95;
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 100);

const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 7, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xc8d4ff, 1.4); rim.position.set(6, 2, -5); scene.add(rim);

/* ---------------- materials ---------------- */
const anod = new THREE.MeshPhysicalMaterial({ color: 0x17171b, metalness: 0.82, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.45 });
const anodHi = new THREE.MeshPhysicalMaterial({ color: 0x202026, metalness: 0.9, roughness: 0.26 });
const rubber = new THREE.MeshPhysicalMaterial({ color: 0x0d0d0f, metalness: 0.05, roughness: 0.82 });
const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe6e8ec, metalness: 1, roughness: 0.12 });
const blackEdge = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.9 });
const glass = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.55, ior: 1.62,
  iridescence: 0.85, iridescenceIOR: 1.38, iridescenceThicknessRange: [200, 560],
  clearcoat: 1, clearcoatRoughness: 0.02, attenuationColor: new THREE.Color(0xdfe8ff), attenuationDistance: 1.2,
  specularIntensity: 1, envMapIntensity: 1.35,
});

function printedBand(draw, w, h, size) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#17171b'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e9e9ee'; g.font = `600 ${size}px Switzer, Arial, sans-serif`; g.textBaseline = 'middle';
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------------- the lens ---------------- */
const lens = new THREE.Group(); scene.add(lens);
const body = new THREE.Group(); lens.add(body); // barrel, rings, iris, mount

const V2 = (x, y) => new THREE.Vector2(x, y);
// barrel shell: lathe around Y, turned so the optical axis is Z with the front at +Z
const shell = new THREE.Mesh(new THREE.LatheGeometry([
  V2(1.2, -1.95), V2(1.36, -1.95), V2(1.42, -1.88), V2(1.42, -1.62), V2(1.5, -1.56), V2(1.5, -0.62),
  V2(1.55, -0.58), V2(1.55, 0.92), V2(1.6, 0.97), V2(1.6, 1.56), V2(1.53, 1.63), V2(1.3, 1.63), V2(1.3, 1.5),
], 160), anod);
shell.rotation.x = Math.PI / 2; body.add(shell);
// blackened interior: a matte baffle and rear cap, so the glass refracts darkness and the coating shows
const baffleMat = new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.95, side: THREE.BackSide });
const baffle = new THREE.Mesh(new THREE.CylinderGeometry(1.285, 1.285, 3.45, 96, 1, true), baffleMat);
baffle.rotation.x = Math.PI / 2; baffle.position.z = -0.225; body.add(baffle);
const rearCap = new THREE.Mesh(new THREE.CircleGeometry(1.29, 64), new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.95 }));
rearCap.position.z = -1.92; body.add(rearCap);

// knurled focus ring
const focusRing = new THREE.Group(); focusRing.position.z = 0.36; body.add(focusRing);
{
  const g = new THREE.CylinderGeometry(1.6, 1.6, 0.92, 360, 1, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
    const k = 1 + 0.02 * Math.max(-0.6, Math.min(0.6, Math.sin(a * 72) * 2.5));
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, rubber); m.rotation.x = Math.PI / 2; focusRing.add(m);
}
// distance scale behind the grip
const distTex = printedBand((g, w, h) => {
  const marks = ['0.45', '0.5', '0.6', '0.7', '1', '1.5', '2', '3', '5', '10', '∞'];
  marks.forEach((m, i) => g.fillText(m, 40 + i * (w * 0.5 / marks.length), h / 2));
  g.fillStyle = '#d0021b'; g.fillText('m', 40 + marks.length * (w * 0.5 / marks.length), h / 2);
}, 2048, 64, 30);
const distRing = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.16, 180, 1, true), new THREE.MeshPhysicalMaterial({ map: distTex, metalness: 0.6, roughness: 0.45 }));
distRing.rotation.x = Math.PI / 2; distRing.position.z = -0.56; focusRing.add(distRing);

// aperture ring with f-numbers
const apRing = new THREE.Group(); apRing.position.z = -1.1; body.add(apRing);
const apTex = printedBand((g, w, h) => {
  ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'].forEach((m, i) => g.fillText(m, 60 + i * 120, h / 2));
}, 2048, 64, 32);
const apM = new THREE.Mesh(new THREE.CylinderGeometry(1.515, 1.515, 0.3, 180, 1, true), new THREE.MeshPhysicalMaterial({ map: apTex, metalness: 0.7, roughness: 0.38 }));
apM.rotation.x = Math.PI / 2; apRing.add(apM);
for (let i = 0; i < 48; i++) {
  const r = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.12), anodHi);
  const a = i / 48 * Math.PI * 2; r.position.set(Math.cos(a) * 1.522, Math.sin(a) * 1.522, -0.13); r.rotation.z = a; apRing.add(r);
}

// engraved front ring
const ringCanvas = document.createElement('canvas'); ringCanvas.width = ringCanvas.height = 1024;
function drawRing() {
  const g = ringCanvas.getContext('2d'); g.fillStyle = '#131317'; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = '#ececf1'; g.font = '600 34px Switzer, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = 'SHREYAS D  ·  ML RESEARCH  ·  1:1.4  50 mm  ·  BENGALURU  ·  Ø 77  ·  2026  ·  ';
  for (let i = 0; i < txt.length; i++) {
    const a = i / txt.length * Math.PI * 2 - Math.PI / 2;
    g.save(); g.translate(512 + Math.cos(a) * 452, 512 + Math.sin(a) * 452); g.rotate(a + Math.PI / 2); g.fillText(txt[i], 0, 0); g.restore();
  }
}
drawRing();
const ringTex = new THREE.CanvasTexture(ringCanvas); ringTex.colorSpace = THREE.SRGBColorSpace; ringTex.anisotropy = 8;
if (document.fonts) document.fonts.ready.then(() => { drawRing(); ringTex.needsUpdate = true; });
const front = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.6, 180, 1), new THREE.MeshPhysicalMaterial({ map: ringTex, metalness: 0.55, roughness: 0.45 }));
{ const uv = front.geometry.attributes.uv, p = front.geometry.attributes.position, s = 0.5 / 1.6 * (482 / 512); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) * s, 0.5 + p.getY(i) * s); }
front.position.z = 1.632; body.add(front);
// index mark
const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 12), new THREE.MeshStandardMaterial({ color: 0xd0021b, roughness: 0.35 }));
dot.position.set(0, 1.5, -0.7); dot.scale.set(1, 0.4, 1); body.add(dot);

// chrome bayonet mount and lugs
const mount = new THREE.Mesh(new THREE.LatheGeometry([V2(1.0, -2.2), V2(1.3, -2.2), V2(1.3, -1.95), V2(1.0, -1.95)], 120), chrome);
mount.rotation.x = Math.PI / 2; body.add(mount);
for (let i = 0; i < 3; i++) {
  const a = i / 3 * Math.PI * 2 + 0.3;
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.08), chrome);
  l.position.set(Math.cos(a) * 1.08, Math.sin(a) * 1.08, -2.24); l.rotation.z = a + Math.PI / 2; body.add(l);
}

// iris diaphragm: nine blades, clipped to the bore in the shader
const irisU = { uInv: { value: new THREE.Matrix4() } };
const bladeMat = new THREE.ShaderMaterial({
  uniforms: irisU, side: THREE.DoubleSide,
  vertexShader: `uniform mat4 uInv; varying vec3 vL; varying vec3 vN; varying vec3 vW;
    void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vL = (uInv * w).xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vL; varying vec3 vN; varying vec3 vW;
    void main(){ if (length(vL.xy) > 1.27) discard;
      vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), V)), 3.0);
      float sheen = 0.5 + 0.5 * sin(atan(vL.y, vL.x) * 9.0);
      vec3 c = vec3(0.13, 0.13, 0.145) + vec3(0.14) * f + vec3(0.05) * sheen;
      gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0); }`,
});
const iris = new THREE.Group(); iris.position.z = 0.05; body.add(iris);
const blades = [];
for (let i = 0; i < 9; i++) {
  const holder = new THREE.Group(); holder.rotation.z = i / 9 * Math.PI * 2; iris.add(holder);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), bladeMat);
  b.position.z = i * 0.0025; holder.add(b); blades.push(b);
}
function setIris(open) { // 1 = wide open, 0 = stopped right down
  const a = 0.14 + open * 1.2, tw = 0.42, half = 0.85;
  const c = (a + half) / Math.cos(tw);
  for (const b of blades) { b.position.x = Math.sin(tw) * c; b.position.y = Math.cos(tw) * c; b.rotation.z = -tw; }
}

// glass elements with blackened edges and thin retaining rings
function element(R, t, s1, s2) {
  const N = 44, top = [], bot = [];
  for (let i = 0; i <= N; i++) { const x = i / N * R; top.push(V2(x, t / 2 + s1 * (1 - (x / R) ** 2))); }
  for (let i = N; i >= 0; i--) { const x = i / N * R; bot.push(V2(x, -(t / 2 + s2 * (1 - (x / R) ** 2)))); }
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.LatheGeometry([...top, ...bot], 128), glass); m.rotation.x = Math.PI / 2; g.add(m);
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.004, R * 1.004, t * 0.98, 128, 1, true), blackEdge); edge.rotation.x = Math.PI / 2; g.add(edge);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.02, 0.026, 10, 128), anodHi); ring.position.z = t / 2; g.add(ring);
  return g;
}
const SPEC = [[1.24, 0.12, 0.24, 0.05], [1.12, 0.08, -0.06, 0.18], [1.02, 0.1, 0.16, 0.15], [0.94, 0.06, -0.1, 0.12], [0.99, 0.12, 0.2, 0.08], [1.06, 0.08, 0.06, 0.2]];
const Z0 = [1.36, 0.88, 0.5, -0.38, -0.82, -1.28];
const els = SPEC.map((s, i) => { const e = element(...s); e.position.z = Z0[i]; lens.add(e); return e; });

// soft contact shadow
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(20,20,26,.5)'); r.addColorStop(0.45, 'rgba(20,20,26,.2)'); r.addColorStop(1, 'rgba(20,20,26,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

/* ---------------- labels for the exploded view ---------------- */
const labelsEl = document.getElementById('labels');
const elSticky = document.querySelector('.elements .sticky');
const labels = [...document.querySelectorAll('.el-list li')].map((li, i) => {
  const d = document.createElement('div'); d.className = 'lab ' + (i % 2 ? 'below' : 'above');
  const name = li.querySelector('b').textContent, meta = li.querySelector('span').textContent;
  d.innerHTML = i % 2 ? `<i class="stem"></i><b>${name}</b><span>${meta}</span>` : `<b>${name}</b><span class="${i === 0 ? 'gold' : ''}">${meta}</span><i class="stem"></i>`;
  d.querySelector('.stem').dataset.tier = Math.floor(i / 2) % 2;
  labelsEl.appendChild(d); return d;
});

/* ---------------- scroll → scene progress ---------------- */
const sections = {};
document.querySelectorAll('[data-scene]').forEach(s => { sections[s.dataset.scene] = s; });
const T = { hero: 0, focus: 0, elements: 0, list: 0, numbers: 0, work: 0, kuttaka: 0, about: 0, contact: 0 };
const P = { ...T };
function measure() {
  const vh = innerHeight, y = scrollY;
  for (const k in sections) {
    const s = sections[k], top = s.offsetTop, h = s.offsetHeight;
    const sticky = s.classList.contains('pin') && getComputedStyle(s.querySelector('.sticky')).position === 'sticky';
    let v;
    if (k === 'hero') v = y / vh;
    else if (sticky) v = (y - top) / Math.max(1, h - vh);
    else v = (y - top + vh) / (h + vh);
    T[k] = Math.min(1, Math.max(0, v));
  }
}
addEventListener('scroll', measure, { passive: true });

let mx = 0, my = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); measure();
}
addEventListener('resize', resize);
resize(); Object.assign(P, T);

let pulse = 0;
document.addEventListener('pulverise', () => { pulse = 1; });

/* ---------------- choreography ---------------- */
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const L = THREE.MathUtils.lerp;
const v = new THREE.Vector3();
const intro0 = performance.now();

/* ---------------- the studio around the lens: ghost type and loose optics ----------------
   Both live in camera space. Each item is tied to a section, sits at its own depth and moves
   with the scroll at its own rate, so they pass in front of and behind the lens. Ghost words are
   alpha-cut (opaque), so the lens glass really refracts them. */
scene.add(camera);
const TAN = Math.tan(THREE.MathUtils.degToRad(15));
const ghostMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, alphaToCoverage: true, toneMapped: false, depthWrite: true });
function ghostTexture(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const H = 360; g.font = `800 ${H * 0.8}px "Cabinet Grotesk", system-ui, sans-serif`;
  c.width = Math.ceil(g.measureText(text).width + H * 0.3); c.height = H;
  g.font = `800 ${H * 0.8}px "Cabinet Grotesk", system-ui, sans-serif`;
  g.fillStyle = '#dcdce1'; g.textBaseline = 'alphabetic'; g.fillText(text, H * 0.15, H * 0.78);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, aspect: c.width / c.height };
}
function filterRing() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 96, 1, true), anod); rim.rotation.x = Math.PI / 2; g.add(rim);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 10, 96), anodHi); lip.position.z = 0.08; g.add(lip);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.035, 96), glass); disc.rotation.x = Math.PI / 2; g.add(disc);
  return g;
}
function lensCap() {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.12, 96), anod); face.rotation.x = Math.PI / 2; g.add(face);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.3, 96, 1, true), rubber); skirt.rotation.x = Math.PI / 2; skirt.position.z = -0.12; g.add(skirt);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.018, 8, 96), anodHi); ring.position.z = 0.062; g.add(ring);
  return g;
}
const q = (sel) => document.querySelector(sel);
// el: anchor element · fx/fy: screen position (0–1) when the anchor reaches the top · d: depth · f: scroll rate · s: size
const STUDIO = [
  { ghost: 'error', el: q('.hero'), fx: 0.6, fy: 0.66, d: 30, f: 0.55, h: 0.5 },
  { ghost: '6', el: q('.runway'), fx: 0.52, fy: 0.56, d: 30, f: 0.5, h: 0.78 },
  { ghost: '±0.02', el: q('#numbers'), fx: 0.78, fy: 0.5, d: 30, f: 0.45, h: 0.34 },
  { ghost: 'shipped', el: q('#work'), fx: 0.8, fy: 0.5, d: 30, f: 0.45, h: 0.22 },
  { ghost: 'ax + c ≡ 0', el: q('#kuttaka'), fx: 0.8, fy: 0.75, d: 30, f: 0.48, h: 0.2 },
  { ghost: '9.00', el: q('#about'), fx: 0.78, fy: 0.55, d: 30, f: 0.45, h: 0.38 },
  // loose glass elements from the lens itself, crossing in front of it so it refracts them
  { obj: () => element(0.95, 0.1, 0.22, 0.08), el: q('.hero'), fx: 0.18, fy: 0.9, d: 6, f: 1.3, s: 1.3, spin: [0.2, 0.4, 0.1] },
  { obj: () => element(0.6, 0.06, 0.12, 0.08), el: q('.hero'), fx: 0.44, fy: 0.62, d: 11, f: 0.9, s: 0.7, spin: [0.5, 0.9, 0.2] },
  { obj: lensCap, el: q('.focus'), fx: 0.4, fy: 0.22, d: 10, f: 1.25, s: 0.55, spin: [0.5, 1.1, 0.2], dark: true },
  { obj: filterRing, el: q('.focus'), fx: 0.82, fy: 1.05, d: 8, f: 1.4, s: 0.6, spin: [0.8, 1.2, 0.3], dark: true },
  { obj: () => element(0.7, 0.07, 0.15, 0.1), el: q('.focus'), fx: 0.6, fy: 1.2, d: 6.5, f: 1.6, s: 0.8, spin: [1.4, 0.6, 0.9] },
  { obj: filterRing, el: q('.el-list'), fx: 0.86, fy: 0.32, d: 10, f: 1.15, s: 0.8, spin: [0.9, 1.4, 0.2], dark: true },
  { obj: () => element(0.7, 0.07, 0.15, 0.1), el: q('#numbers'), fx: 0.66, fy: 0.85, d: 7, f: 1.5, s: 0.85, spin: [1.1, 0.4, 1.3] },
  { obj: filterRing, el: q('#work'), fx: 0.8, fy: 0.95, d: 9, f: 1.3, s: 0.6, spin: [0.7, 1.2, 0.3], dark: true },
  { obj: () => element(0.95, 0.1, 0.22, 0.08), el: q('#kuttaka'), fx: 0.62, fy: 0.32, d: 8, f: 1.35, s: 0.55, spin: [0.2, 0.4, 0] },
  { obj: () => element(0.7, 0.07, 0.15, 0.1), el: q('#about'), fx: 0.62, fy: 0.9, d: 6.5, f: 1.6, s: 0.8, spin: [1.3, 0.7, 1.0] },
  // after the dive: the studio fills back in around the card
  { obj: () => element(0.9, 0.1, 0.2, 0.12), el: q('.contact'), fx: 0.16, fy: 0.3, d: 9, f: 0, s: 1.1, spin: [0.4, 1.0, 0.1], after: 0.6 },
  { obj: filterRing, el: q('.contact'), fx: 0.84, fy: 0.72, d: 8, f: 0, s: 0.9, spin: [0.6, 1.2, 0.2], after: 0.62, dark: true },
  { obj: lensCap, el: q('.contact'), fx: 0.8, fy: 0.24, d: 12, f: 0, s: 0.8, spin: [0.5, 0.8, 0.2], after: 0.64, dark: true },
].filter(it => it.el);
for (const it of STUDIO) {
  if (it.ghost) {
    it.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ visible: false }));
    const draw = () => { const { t, aspect } = ghostTexture(it.ghost); it.mesh.material = ghostMat(t); it.aspect = aspect; };
    (document.fonts ? document.fonts.load('800 100px "Cabinet Grotesk"').then(draw, draw) : Promise.resolve().then(draw));
    it.aspect = 2;
  } else { it.mesh = it.obj(); it.r0 = [Math.random() * 6, Math.random() * 6, Math.random() * 6]; }
  it.mesh.renderOrder = it.ghost ? -1 : 0;
  camera.add(it.mesh);
}
function placeStudio(t, now) {
  const vh = innerHeight, narrow = camera.aspect < 0.95, y = scrollY;
  const intro = reduce ? 1 : ss(400, 2400, now - intro0);
  for (const it of STUDIO) {
    const top = it.el.offsetTop, pinned = it.el.classList.contains('pin') || it.el.classList.contains('runway');
    const len = pinned ? Math.max(0, it.el.offsetHeight - vh) : 0, ls = y - top;
    const off = ls < 0 ? ls : ls > len ? ls - len : (ls / Math.max(1, len) - 0.5) * vh * 0.12;
    const sy = vh * it.fy - off * it.f;
    // phones have no free column: only the hero and exploded-view words stay behind the lens
    const gate = it.after ? ss(it.after, it.after + 0.1, P.contact) : 1;
    const m = it.mesh, on = gate > 0 && sy > -vh * 0.6 && sy < vh * 1.6 && !(narrow && it.ghost && it.f < 0.5) && !(narrow && it.dark);
    m.visible = on; if (!on) continue;
    const hh = it.d * TAN, hw = hh * camera.aspect;
    const fx = narrow ? (it.ghost ? 0.5 : (it.fx > 0.5 ? 0.88 : 0.12)) : it.fx;
    m.position.set((fx * 2 - 1) * hw, (1 - 2 * sy / vh) * hh, -it.d);
    if (it.ghost) {
      const hW = hh * 2 * it.h * (narrow ? 0.55 : 1);
      const gw = Math.min(hW * it.aspect, hw * 2 * 1.1) * gate;
      m.scale.set(gw, gw / it.aspect, 1);
      if (!narrow) m.position.x = Math.min(m.position.x, hw * 0.84 - gw / 2); // keep clear of the right edge and the rail
    } else {
      const k = it.s * (narrow ? 0.6 : 1) * (0.2 + 0.8 * intro) * gate;
      m.scale.setScalar(k);
      const sp = (y / vh) * 0.9, idle = reduce ? 0 : t * 0.12;
      m.rotation.set(it.r0[0] + sp * it.spin[0] + idle, it.r0[1] + sp * it.spin[1] + idle * 0.7, it.r0[2] + sp * it.spin[2]);
    }
  }
}
let last = performance.now();

function pose(t) {
  const narrow = camera.aspect < 0.95;
  const s = { x: 0, y: 0, rx: 0, ry: 0, ex: 0, open: 1, focus: 0, ap: 0, camZ: 12, camY: 0.45, lookY: 0, scale: 1 };
  // hero: three-quarter view, right of the name
  s.x = narrow ? 0 : 2.35; s.y = narrow ? -1.95 : -1.0; s.rx = 0.2; s.ry = -0.68; s.scale = narrow ? 0.4 : (camera.aspect > 1.9 ? 0.82 : 0.95);
  const idle = reduce ? 0 : 1;
  s.ry += Math.sin(t * 0.25) * 0.05 * idle + mx * 0.18 - P.hero * 0.35; s.rx += my * 0.08; s.y += Math.sin(t * 0.7) * 0.035 * idle;
  // focus: face the viewer, stop down, open again
  const f = P.focus, fIn = ss(0, 0.28, f);
  const hwF = 12 * TAN * camera.aspect; // place by screen fraction so wide, short windows keep the headline clear
  s.x = L(s.x, narrow ? 0 : hwF * 0.56, fIn); s.y = L(s.y, narrow ? 1.75 : 0.95, fIn); s.rx = L(s.rx, 0.04 + my * 0.05, fIn); s.ry = L(s.ry, mx * 0.12, fIn);
  s.scale = L(s.scale, narrow ? 0.4 : 0.85, fIn);
  s.open = 1 - ss(0.3, 0.55, f) * (1 - ss(0.68, 0.92, f));
  s.focus = f * Math.PI * 0.9; s.ap = (1 - s.open) * -1.2;
  // elements: side view, exploded along the axis
  const e = P.elements, eIn = ss(0, 0.16, e);
  // phones: the axis stands up and the elements rise out of the barrel, below the heading
  s.ry = L(s.ry, narrow ? 0.35 : -1.34 + mx * 0.08, eIn); s.rx = L(s.rx, narrow ? -1.2 : 0.12, eIn);
  s.y = L(s.y, narrow ? -3.1 : (camera.aspect > 1.9 ? -0.9 : -1.25), eIn); s.scale = L(s.scale, narrow ? 0.55 : 1, eIn);
  s.ex = ss(0.12, 0.42, e) * (1 - ss(0.86, 0.99, e));
  s.x = L(s.x, narrow ? 0 : 2.6, eIn);
  s.camZ = L(12, 22, s.ex);
  // docked beside the reading
  const dock = Math.max(ss(0.02, 0.22, P.list), ss(0, 0.18, P.numbers)) * (1 - ss(0.08, 0.32, P.contact));
  s.x = L(s.x, narrow ? 0 : 3.05, dock); s.y = L(s.y, narrow ? -9 : 0.2, dock);
  s.rx = L(s.rx, 0.22, dock); s.ry = L(s.ry, -0.9 + P.work * Math.PI * 1.1 + P.about * 0.6 + mx * 0.1, dock); s.scale = L(s.scale, 0.7, dock);
  if (!narrow) {
    // work: the lens comes forward, larger; about: it lies back and shrinks
    const wk = ss(0, 0.35, P.work) * (1 - ss(0, 0.3, P.kuttaka));
    s.scale = L(s.scale, 0.92, wk * dock); s.x = L(s.x, 3.55, wk * dock); s.y = L(s.y, -0.35, wk * dock); s.rx = L(s.rx, -0.08, wk * dock);
    const ab = ss(0.1, 0.5, P.about) * (1 - ss(0.08, 0.32, P.contact));
    s.scale = L(s.scale, 0.6, ab); s.y = L(s.y, 0.6, ab); s.rx = L(s.rx, 0.55, ab);
  }
  s.focus += P.work * Math.PI * 2.2 + P.numbers * Math.PI * 0.6;
  s.open = L(s.open, 1 - pulse * 0.85, dock);
  s.ap += pulse * -0.9 * dock;
  // Kuttaka: turn the front back to the viewer so the iris pulse is seen
  const kf = ss(0.05, 0.3, P.kuttaka) * (1 - ss(0.15, 0.55, P.about));
  s.ry = L(s.ry, -0.45 + mx * 0.1, kf * dock); s.rx = L(s.rx, 0.12, kf * dock);
  // contact: face the viewer and pass through the glass
  const c = P.contact, cIn = ss(0.06, 0.3, c);
  s.x = L(s.x, 0, cIn); s.y = L(s.y, 0.35, cIn); s.rx = L(s.rx, 0, cIn); s.ry = L(s.ry, 0, cIn); s.scale = L(s.scale, narrow ? 0.55 : 1, cIn);
  s.open = L(s.open, 1, cIn);
  s.camZ = L(s.camZ, -6, ss(0.3, 0.62, c)); s.camY = L(s.camY, 0.35, cIn); s.lookY = L(0, 0.35, cIn);
  return s;
}

// adaptive quality: if a weak GPU can't hold ~40 fps early on, render at 1x
let perfN = 0, perfSum = 0, perfDone = false;
function frame(now) {
  const raw = now - last;
  const dt = Math.min(0.05, raw / 1000); last = now;
  if (!perfDone && !document.hidden) {
    if (++perfN > 30) perfSum += raw;
    if (perfN === 150) { perfDone = true; if (perfSum / 120 > 25 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false); } }
  }
  const t = now / 1000;
  const k = reduce ? 1 : 1 - Math.pow(0.002, dt); // frame-rate independent easing toward scroll
  for (const n in P) P[n] += (T[n] - P[n]) * k;
  pulse *= Math.pow(0.15, dt);

  const s = pose(t);
  const intro = reduce ? 1 : ss(0, 2000, now - intro0);
  const ie = 1 - Math.pow(1 - intro, 3);

  lens.position.set(s.x, s.y - (1 - ie) * 0.6, 0);
  lens.rotation.set(s.rx, s.ry - (1 - ie) * 1.5, 0);
  lens.scale.setScalar(s.scale);
  focusRing.rotation.z = s.focus + (1 - ie) * 2;
  apRing.rotation.z = s.ap;
  setIris(Math.max(0.02, s.open * ie + (1 - ie) * 0.15));
  els.forEach((m, i) => {
    const fly = reduce ? 0 : (1 - ss(0.12 + i * 0.07, 0.62 + i * 0.07, intro)) * (6 - i) * 1.5;
    m.position.z = Z0[i] + s.ex * ((5 - i) * 1.12 + 0.9) + fly;
  });
  body.position.z = -s.ex * 1.6;

  const through = ss(0.3, 0.5, P.contact);
  camera.position.set(mx * 0.35 * (1 - through), s.camY - my * 0.2 * (1 - through), s.camZ);
  camera.lookAt(0, s.lookY, s.camZ - 12);
  if (s.camZ > 3) camera.lookAt(0, s.lookY, 0);

  key.position.set(-4 + (reduce ? 0 : Math.sin(t * 0.3) * 3.5), 7, 5);
  lens.updateMatrixWorld();
  irisU.uInv.value.copy(lens.matrixWorld).invert();

  shadow.position.set(lens.position.x - s.ex * 1.1, lens.position.y - 1.75 * s.scale, 0);
  shadow.scale.set((5.2 + s.ex * 9.5) * s.scale, 3.2 * s.scale, 1);
  shadow.material.opacity = ie * (1 - ss(0.15, 0.35, P.contact)) * (lens.position.y < -5 ? 0 : 1) * (camera.aspect < 0.95 ? 1 - ss(0, 0.28, P.focus) : 1);

  placeStudio(t, now);
  renderer.render(scene, camera);

  // labels only while the elements section is actually on screen (not while easing past it on a jump)
  elSticky && elSticky.style.setProperty('--ex', s.ex.toFixed(3));
  const e = P.elements, show = innerWidth >= 860 && T.elements > 0.05 && T.elements < 0.95 && Math.abs(T.elements - e) < 0.25;
  labels.forEach((d, i) => {
    const a = show ? ss(0.3 + i * 0.035, 0.38 + i * 0.035, e) * (1 - ss(0.8, 0.86, e)) : 0;
    d.style.opacity = a.toFixed(3);
    if (a <= 0) return;
    els[i].getWorldPosition(v);
    v.y += (i % 2 ? -1 : 1) * 1.42 * lens.scale.x;
    v.project(camera);
    const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
    d.style.transform = `translate(${(x - 4).toFixed(1)}px, ${(i % 2 ? y : y - d.offsetHeight).toFixed(1)}px)`;
    const st = d.querySelector('.stem'); st.style.height = (+st.dataset.tier ? Math.min(132, innerHeight * 0.11) : 40) + 'px';
    st.style.transform = `scaleY(${a.toFixed(3)})`;
  });

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
