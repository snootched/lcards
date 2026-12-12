/**
 * E10 spike (throwaway): true proportions with nested frames.
 * A galaxy (unit 1 ly) holds a star system (unit 1 km) at Sol; the system holds
 * planets at real sizes and distances and a station (the DS9 model, ~1.5 km).
 *
 * Modes (?mode=):
 *   naive    one frame in ly, camera at its real position (today's runtime)
 *   rtc      one frame in ly, floating origin (the camera at 0, everything relative), no nesting
 *   nested   floating origin + the camera kept in the deepest frame + depth slices (the proposal)
 *   logdepth like nested, but one pass with a logarithmic depth buffer instead of slices
 * Query: view=galaxy|sector|system|earth|station, dive=1, shot=1, bench=1.
 * Keys 1-5 fly to the views, d dives, drag orbits, wheel zooms, click picks.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const q = new URLSearchParams(location.search);
const MODES = ['naive', 'rtc', 'nested', 'logdepth', 'rebase'];
let mode = MODES.includes(q.get('mode')) ? q.get('mode') : 'nested';

const KM_PER_LY = 9.4607e12;
const AU = 1.495978707e8; // km
const SOL = [0, 20.8, 26000]; // ly from the galactic core
const SLICE_RATIO = 2e4; // far/near per depth slice (24-bit depth holds this easily)

// ---------------------------------------------------------------- frames
const galaxy = { name: 'galaxy', group: new THREE.Group() };
const system = { name: 'system', group: new THREE.Group(), radius: 200 * AU };
const FRAMES = [galaxy, system];

/** Origin of frame f, in frame ref's units (exact enough: these are doubles) */
function originOf(f, ref) {
  if (f === ref) return [0, 0, 0];
  return f === system ? SOL.slice() : SOL.map((v) => -v * KM_PER_LY);
}
/** One unit of f in ref's units */
const scaleOf = (f, ref) => (f === ref ? 1 : f === system ? 1 / KM_PER_LY : KM_PER_LY);
function convert(p, from, to) {
  if (from === to) return p.slice();
  return from === system ? p.map((v, i) => SOL[i] + v / KM_PER_LY) : p.map((v, i) => (v - SOL[i]) * KM_PER_LY);
}
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const len = (a) => Math.hypot(a[0], a[1], a[2]);

// ---------------------------------------------------------------- renderer
const host = document.getElementById('card');
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: mode === 'logdepth' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.autoClear = false;
host.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.add(galaxy.group, system.group);
const camera = new THREE.PerspectiveCamera(45, 1, 1, 10);
scene.add(camera);
function resize() {
  renderer.setSize(host.clientWidth, host.clientHeight);
  camera.aspect = host.clientWidth / host.clientHeight;
}
resize();
addEventListener('resize', resize);

/** Everything the slicer and the labels know about: {obj, frame, center, radius, noDepth} */
const items = [];
const labels = [];
let rand = 12345;
const rnd = () => ((rand = (rand * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- galaxy (ly)
function starPoints(n, gen, size) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const p = gen(i);
    pos.set(p, i * 3);
    c.setHSL(0.55 + rnd() * 0.12 - (rnd() < 0.3 ? 0.45 : 0), 0.5, 0.65 + rnd() * 0.3);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
}
const disc = starPoints(70000, () => {
  const arm = rnd() < 0.5 ? 0 : Math.PI;
  const r = Math.pow(rnd(), 0.7) * 50000;
  const a = arm + r / 9000 + (rnd() - 0.5) * (0.9 - r / 90000);
  const h = (rnd() - 0.5) * 1400 * Math.exp(-r / 20000);
  return [Math.sin(a) * r, h, Math.cos(a) * r];
}, 1.6);
galaxy.group.add(disc);
items.push({ obj: disc, frame: galaxy, center: [0, 0, 0], radius: 52000, noDepth: true });
const local = starPoints(4000, () => {
  const r = Math.cbrt(rnd()) * 400, a = rnd() * Math.PI * 2, b = Math.acos(rnd() * 2 - 1);
  return [SOL[0] + r * Math.sin(b) * Math.cos(a), SOL[1] + r * Math.cos(b) * 0.3, SOL[2] + r * Math.sin(b) * Math.sin(a)];
}, 2.2);
galaxy.group.add(local);
items.push({ obj: local, frame: galaxy, center: SOL, radius: 400, noDepth: true });

labels.push(
  { text: 'GALACTIC CORE', frame: galaxy, pos: [0, 0, 0], min: 3000, max: Infinity, cls: 'major' },
  { text: 'SOL', frame: galaxy, pos: SOL, min: 0.003, max: Infinity, cls: 'major' },
  { text: 'ALPHA CENTAURI', frame: galaxy, pos: add(SOL, [-1.64, -1.37, 3.77]), min: 0.003, max: 900 },
  { text: 'VULCAN', frame: galaxy, pos: add(SOL, [7.2, -6.1, 13.4]), min: 0.003, max: 900 },
  { text: 'BAJOR', frame: galaxy, pos: add(SOL, [-38, 4, 35]), min: 0.003, max: 900 },
  { text: 'QO\'NOS', frame: galaxy, pos: add(SOL, [62, -9, 71]), min: 0.003, max: 900 }
);

// ---------------------------------------------------------------- system (km)
const img = (name) => new URL(`../../src/assets/images/${name}`, import.meta.url).href;
const texLoader = new THREE.TextureLoader();
const tex = (name) => { const t = texLoader.load(img(name)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const polar = (r, deg, y = 0) => [Math.cos(deg * Math.PI / 180) * r, y, Math.sin(deg * Math.PI / 180) * r];

system.group.add(new THREE.PointLight(0xffffff, 7, 0, 0), new THREE.AmbientLight(0xffffff, 0.06));
const sunR = 696340;
const sun = new THREE.Mesh(new THREE.SphereGeometry(sunR, 64, 32), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
sun.name = 'Sol';
const glowCanvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
{
  const g = glowCanvas.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#ffe6b0'); grad.addColorStop(0.15, '#ffcc6688'); grad.addColorStop(1, '#ff990000');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
}
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCanvas), blending: THREE.AdditiveBlending, depthWrite: false }));
glow.scale.setScalar(sunR * 14);
sun.add(glow);
system.group.add(sun);
items.push({ obj: sun, frame: system, center: [0, 0, 0], radius: sunR * 7 });
labels.push({ text: 'SOL', frame: system, pos: [0, 0, 0], min: 0, max: 400 * AU, cls: 'major' });

function ring(center, r, color = 0x9c9cff, opacity = 0.45) {
  const n = 4096, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([Math.cos(i / n * Math.PI * 2) * r, 0, Math.sin(i / n * Math.PI * 2) * r], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const line = new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  line.position.set(...center);
  system.group.add(line);
  items.push({ obj: line, frame: system, center, radius: r });
}

const PLANETS = [
  { name: 'MERCURY', a: 0.387, r: 2440, map: 'usgs-messenger-mercury-2048.webp', deg: 200 },
  { name: 'VENUS', a: 0.723, r: 6052, map: 'usgs-magellan-venus-2048.webp', deg: 120 },
  { name: 'EARTH', a: 1.0, r: 6371, map: 'nasa-blue-marble-earth-2048.webp', deg: 30 },
  { name: 'MARS', a: 1.524, r: 3390, map: 'usgs-viking-mars-2048.webp', deg: -40 },
  { name: 'JUPITER', a: 5.203, r: 69911, map: 'nasa-cassini-jupiter-2048.webp', deg: 75 }
];
const where = {};
for (const p of PLANETS) {
  // on a ring vertex, so the drawn orbit passes through the planet
  const deg = Math.round(p.deg / 360 * 4096) * 360 / 4096;
  const pos = polar(p.a * AU, deg);
  const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 96, 48), new THREE.MeshStandardMaterial({ map: tex(p.map), roughness: 1, metalness: 0 }));
  m.name = p.name;
  m.position.set(...pos);
  system.group.add(m);
  items.push({ obj: m, frame: system, center: pos, radius: p.r });
  ring([0, 0, 0], p.a * AU);
  labels.push({ text: p.name, frame: system, pos, min: 0, max: 60 * AU, cls: p.name === 'EARTH' ? 'major' : '' });
  where[p.name] = pos;
}
const earth = where.EARTH;
const moonPos = add(earth, polar(384400, 160, 20000));
const moon = new THREE.Mesh(new THREE.SphereGeometry(1737, 96, 48), new THREE.MeshStandardMaterial({ map: tex('nasa-lroc-moon-2048.webp'), roughness: 1 }));
moon.name = 'LUNA';
moon.position.set(...moonPos);
system.group.add(moon);
items.push({ obj: moon, frame: system, center: moonPos, radius: 1737 });
ring(earth, len(sub(moonPos, earth)), 0x9c9cff, 0.3);
labels.push({ text: 'LUNA', frame: system, pos: moonPos, min: 0, max: 0.2 * AU });

// the station sits 42,164 km from Earth's centre, on the side facing the Sun
const stationPos = add(earth, mul(earth, -42164 / len(earth)));
const station = new THREE.Group();
station.name = 'DEEP SPACE 9';
station.position.set(...stationPos);
system.group.add(station);
const stationItem = { obj: station, frame: system, center: stationPos, radius: 1 };
items.push(stationItem);
labels.push({ text: 'DEEP SPACE 9', frame: system, pos: add(stationPos, [0, 0.9, 0]), min: 0, max: 3e6, cls: 'major' });
ring(earth, 42164, 0xff9966, 0.25);

let ready = false;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.load(new URL('../../custom_components/lcards/models/deep-space-nine.glb', import.meta.url).href, (gltf) => {
  const m = gltf.scene;
  const box = new THREE.Box3().setFromObject(m);
  const size = box.getSize(new THREE.Vector3());
  const ext = Math.max(size.x, size.y, size.z);
  // the generator writes metres; fit to the canon ~1.45 km across
  const s = 1.452 / ext;
  m.scale.setScalar(s);
  m.position.copy(box.getCenter(new THREE.Vector3()).multiplyScalar(-s));
  m.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshStandardMaterial({ color: 0xb8b2a8, roughness: 0.6, metalness: 0.3 }); } });
  station.add(m);
  stationItem.radius = 1.452 * 0.75;
  stationMeshes.push(...collectMeshes(m));
  station.userData.extentFile = ext;
  ready = true;
});
const stationMeshes = [];
const collectMeshes = (o) => { const out = []; o.traverse((c) => c.isMesh && out.push(c)); return out; };

// ---------------------------------------------------------------- camera state
const VIEWS = {
  galaxy: { frame: galaxy, target: [0, 0, 0], d: 120000, yaw: 20, tilt: 55 },
  sector: { frame: galaxy, target: SOL, d: 160, yaw: 30, tilt: 25 },
  system: { frame: system, target: [0, 0, 0], d: 14 * AU, yaw: 40, tilt: 35 },
  earth: { frame: system, target: earth, d: 70000, yaw: 225, tilt: 12 },
  station: { frame: system, target: stationPos, d: 4, yaw: 235, tilt: 14 }
};
const clone = (s) => ({ ...s, target: s.target.slice() });
let state = clone(VIEWS[q.get('view')] ?? VIEWS.galaxy);

function dir(yaw, tilt) {
  const y = yaw * Math.PI / 180, t = tilt * Math.PI / 180;
  return [Math.cos(t) * Math.sin(y), Math.sin(t), Math.cos(t) * Math.cos(y)];
}
const canNest = () => mode === 'nested' || mode === 'logdepth' || mode === 'rebase';
/** rebase: frames nest, but the camera sits at its real position in its frame (no per-frame floating origin) */
const absolute = () => mode === 'naive' || mode === 'rebase';

/** Keep the camera's coordinates in the deepest frame it is inside (a change of numbers, not of picture) */
function normalize(s) {
  if (!canNest()) {
    if (s.frame === system) { s.target = convert(s.target, system, galaxy); s.d /= KM_PER_LY; s.frame = galaxy; }
    return s;
  }
  if (s.frame === galaxy) {
    const t = convert(s.target, galaxy, system);
    if (len(t) < system.radius && s.d * KM_PER_LY < system.radius) { s.target = t; s.d *= KM_PER_LY; s.frame = system; }
  } else if (len(s.target) > 1.5 * system.radius || s.d > 1.5 * system.radius) {
    s.target = convert(s.target, system, galaxy); s.d /= KM_PER_LY; s.frame = galaxy;
  }
  return s;
}
normalize(state);

/** Camera-relative position (camera units) of a point in frame f */
const camPosOf = (s) => add(s.target, mul(dir(s.yaw, s.tilt), s.d));
function rel(s, f, p) {
  return sub(add(originOf(f, s.frame), mul(p, scaleOf(f, s.frame))), camPosOf(s));
}

/** Place the frames and the camera for state s */
function layout(s) {
  const cam = camPosOf(s);
  for (const f of FRAMES) {
    const o = originOf(f, s.frame);
    const k = scaleOf(f, s.frame);
    f.group.scale.setScalar(k);
    if (absolute()) f.group.position.set(...o);
    else f.group.position.set(...sub(o, cam));
  }
  if (absolute()) { camera.position.set(...cam); camera.lookAt(...s.target); }
  else { camera.position.set(0, 0, 0); camera.lookAt(...mul(dir(s.yaw, s.tilt), -s.d)); }
  scene.updateMatrixWorld();
}

// ---------------------------------------------------------------- rendering
function ranges(s) {
  const floor = s.d / 1000;
  return items.map((it) => {
    const dist = len(rel(s, it.frame, it.center));
    const r = it.radius * scaleOf(it.frame, s.frame);
    return { it, near: Math.max(dist - r, floor), far: dist + r };
  });
}
let lastSlices = [];
function project(n, f) { camera.near = n; camera.far = f; camera.updateProjectionMatrix(); }
function render(s) {
  layout(s);
  renderer.clear();
  if (mode === 'naive') {
    // today's rig
    project(s.d / 1000, s.d * 50 + 5000);
    for (const it of items) it.obj.visible = true;
    renderer.render(scene, camera);
    lastSlices = [[camera.near, camera.far]];
    return;
  }
  const rs = ranges(s);
  const depth = rs.filter((r) => !r.it.noDepth);
  const N = Math.min(...depth.map((r) => r.near)), F = Math.max(...rs.map((r) => r.far));
  if (mode === 'logdepth') {
    project(s.d / 1000, F * 1.1);
    for (const it of items) it.obj.visible = true;
    renderer.render(scene, camera);
    lastSlices = [[camera.near, camera.far]];
    return;
  }
  // background (no depth) pass, then depth slices far to near, depth cleared between
  for (const r of rs) r.it.obj.visible = !!r.it.noDepth;
  const bg = rs.filter((r) => r.it.noDepth);
  if (bg.length) { project(Math.min(...bg.map((r) => r.near)), Math.max(...bg.map((r) => r.far)) * 1.1); renderer.render(scene, camera); }
  const n = Math.max(1, Math.ceil(Math.log(F / N) / Math.log(SLICE_RATIO)));
  const edge = (i) => N * Math.pow(F / N, i / n);
  lastSlices = [];
  for (let i = n - 1; i >= 0; i--) {
    const a = edge(i), b = edge(i + 1);
    let any = false;
    for (const r of rs) { const on = !r.it.noDepth && r.far >= a && r.near <= b; r.it.obj.visible = on; any ||= on; }
    if (!any) continue;
    project(a, b);
    renderer.clearDepth();
    renderer.render(scene, camera);
    lastSlices.push([a, b]);
  }
}

// ---------------------------------------------------------------- labels (DOM, like the label layer)
const labelEls = labels.map((l) => {
  const el = document.createElement('div');
  el.className = `lbl ${l.cls ?? ''}`;
  el.textContent = l.text;
  host.append(el);
  return el;
});
const qInv = new THREE.Quaternion();
function layoutLabels(s) {
  qInv.copy(camera.quaternion).invert();
  const e = camera.projectionMatrix.elements, W = host.clientWidth, H = host.clientHeight;
  labels.forEach((l, i) => {
    const c = rel(s, l.frame, l.pos);
    const dist = len(c) / scaleOf(l.frame, s.frame);
    const v = new THREE.Vector3(...c).applyQuaternion(qInv);
    let a = v.z < 0 ? 1 : 0;
    if (dist > l.max) a *= Math.max(0, 1 - (dist / l.max - 1) / 0.1);
    if (dist < l.min) a *= Math.max(0, 1 - (1 - dist / l.min) / 0.1);
    const el = labelEls[i];
    const x = (e[0] * v.x / -v.z + 1) / 2 * W, y = (1 - e[5] * v.y / -v.z) / 2 * H;
    l.screen = [x, y];
    if (a <= 0.01) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.style.opacity = a;
    el.style.transform = `translate(${x.toFixed(2)}px, ${(y - 9).toFixed(2)}px)`;
  });
}

// ---------------------------------------------------------------- fly-to: log distance, target coupled to zoom
let tween = null;
function flyTo(name, ms = 5000) {
  const v = VIEWS[name];
  return new Promise((resolve) => {
    const cf = canNest() ? ((state.frame === system || v.frame === system) ? system : galaxy) : galaxy;
    const a = convert(state.target, state.frame, cf), da = state.d * scaleOf(state.frame, cf);
    const b = convert(v.target, v.frame, cf), db = v.d * scaleOf(v.frame, cf);
    let dy = ((v.yaw - state.yaw) % 360 + 540) % 360 - 180;
    tween = { t0: performance.now(), ms, a, b, da, db, y0: state.yaw, dy, t0t: state.tilt, dt: v.tilt - state.tilt, cf, resolve };
  });
}
function stepTween(now) {
  const w = tween, t = Math.min(1, (now - w.t0) / w.ms);
  const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const d = Math.exp(Math.log(w.da) + (Math.log(w.db) - Math.log(w.da)) * e);
  let u = e;
  if (Math.abs(Math.log(w.db / w.da)) > 0.7) u = w.db < w.da ? (w.da - d) / (w.da - w.db) : (d - w.da) / (w.db - w.da);
  // b + (a - b)(1 - u): exact at the end, where precision matters
  const target = w.b.map((bv, i) => bv + (w.a[i] - bv) * (1 - u));
  state = normalize({ frame: w.cf, target, d, yaw: w.y0 + w.dy * e, tilt: w.t0t + w.dt * e });
  if (t >= 1) { tween = null; w.resolve(); }
}
async function dive() {
  for (const v of ['sector', 'system', 'earth', 'station']) { await flyTo(v); await wait(1200); }
  for (const v of ['earth', 'system', 'sector', 'galaxy']) { await flyTo(v); await wait(1200); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- input
let drag = null, picked = '';
renderer.domElement.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY, moved: 0 }; });
addEventListener('pointerup', (ev) => {
  if (drag && drag.moved < 4) pick(ev);
  drag = null;
});
addEventListener('pointermove', (ev) => {
  if (!drag) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  drag.x = ev.clientX; drag.y = ev.clientY;
  state.yaw -= dx * 0.3;
  state.tilt = Math.max(-89, Math.min(89, state.tilt + dy * 0.3));
});
renderer.domElement.addEventListener('wheel', (ev) => { ev.preventDefault(); state.d *= Math.exp(ev.deltaY * 0.0015); normalize(state); }, { passive: false });
addEventListener('keydown', (ev) => {
  const k = Object.keys(VIEWS)[+ev.key - 1];
  if (k) flyTo(k);
  if (ev.key === 'd') dive();
});
const raycaster = new THREE.Raycaster();
function pick(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  layout(state);
  raycaster.setFromCamera(new THREE.Vector2((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
  const meshes = items.filter((i) => !i.noDepth && i.obj.type !== 'LineLoop').map((i) => i.obj);
  for (const m of meshes) m.visible = true;
  const hit = raycaster.intersectObjects(meshes, true)[0];
  let o = hit?.object;
  while (o && !o.name) o = o.parent;
  picked = o ? `${o.name} at ${fmt(hit.distance, state.frame)}` : '(nothing)';
}

// ---------------------------------------------------------------- HUD + bar
function fmt(d, f) {
  const km = d * (f === system ? 1 : KM_PER_LY);
  if (km > 0.05 * KM_PER_LY) return `${(km / KM_PER_LY).toPrecision(4)} ly`;
  if (km > 0.01 * AU) return `${(km / AU).toPrecision(4)} AU`;
  if (km > 1) return `${km.toPrecision(5)} km`;
  return `${(km * 1000).toPrecision(4)} m`;
}
const bar = document.getElementById('bar');
for (const v of Object.keys(VIEWS)) {
  const b = document.createElement('button');
  b.textContent = v.toUpperCase();
  b.onclick = () => flyTo(v);
  bar.append(b);
}
{
  const b = document.createElement('button');
  b.className = 'dive';
  b.textContent = 'DIVE';
  b.onclick = () => dive();
  bar.append(b);
}
for (const m of MODES) {
  const a = document.createElement('a');
  a.href = `?mode=${m}`;
  a.textContent = m;
  if (m === mode) a.className = 'on';
  bar.append(a);
}
const hud = document.getElementById('hud');
let frames = 0, cpuMs = 0;
function hudText() {
  return `mode ${mode}   camera frame ${state.frame.name}\ndistance ${fmt(state.d, state.frame)}\n` +
    `depth passes ${lastSlices.length}${lastSlices.length ? `  ${lastSlices.map(([a, b]) => `[${a.toExponential(1)}, ${b.toExponential(1)}]`).join(' ')}` : ''}\n` +
    `cpu ${cpuMs.toFixed(2)} ms   picked ${picked}`;
}

function frame(now) {
  if (tween) stepTween(now);
  const t0 = performance.now();
  render(state);
  layoutLabels(state);
  cpuMs = cpuMs * 0.9 + (performance.now() - t0) * 0.1;
  if (frames++ % 10 === 0) hud.textContent = hudText();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (q.get('dive') === '1') setTimeout(dive, 800);

// ---------------------------------------------------------------- measurements
const f32 = Math.fround;
/** Screen px of local vertex v of mesh, as the GPU computes it (float32) or exactly (doubles) */
function screenOf(mesh, v, emulate) {
  const mv = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld).elements;
  const p = camera.projectionMatrix.elements;
  const r = emulate ? f32 : (x) => x;
  const x = r(v.x), y = r(v.y), z = r(v.z);
  const m = mv.map(r), pr = p.map(r);
  const vx = r(r(r(r(m[0] * x) + r(m[4] * y)) + r(m[8] * z)) + m[12]);
  const vy = r(r(r(r(m[1] * x) + r(m[5] * y)) + r(m[9] * z)) + m[13]);
  const vz = r(r(r(r(m[2] * x) + r(m[6] * y)) + r(m[10] * z)) + m[14]);
  const cx = r(pr[0] * vx + pr[8] * vz), cy = r(pr[5] * vy + pr[9] * vz), cw = r(-vz);
  return [(cx / cw + 1) / 2 * host.clientWidth, (1 - cy / cw) / 2 * host.clientHeight];
}
/** Orbit 3 degrees round a target in 60 steps; error of each mode against exact doubles */
function jitter(view, meshes) {
  const verts = [];
  for (const m of meshes) {
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i += Math.max(1, Math.floor(a.count / 6))) verts.push([m, new THREE.Vector3().fromBufferAttribute(a, i)]);
  }
  const saved = mode, out = {};
  const run = (md, emulate) => {
    mode = md;
    const track = [];
    for (let i = 0; i < 60; i++) {
      const s = normalize(clone({ ...VIEWS[view], yaw: VIEWS[view].yaw + i * 0.05 }));
      layout(s);
      project(s.d / 1000, s.d * 100);
      camera.updateMatrixWorld();
      track.push(verts.map(([m, v]) => screenOf(m, v, emulate)));
    }
    return track;
  };
  const ref = run('nested', false);
  for (const md of ['naive', 'rtc', 'nested', 'rebase']) {
    const tr = run(md, true);
    let err = 0, jit = 0;
    for (let i = 0; i < tr.length; i++) {
      for (let j = 0; j < verts.length; j++) {
        err = Math.max(err, Math.hypot(tr[i][j][0] - ref[i][j][0], tr[i][j][1] - ref[i][j][1]));
        if (i > 1) {
          // second difference against the exact one: how much a frame step is off a smooth path
          const d2 = (k) => tr[i][j][k] - 2 * tr[i - 1][j][k] + tr[i - 2][j][k] - (ref[i][j][k] - 2 * ref[i - 1][j][k] + ref[i - 2][j][k]);
          jit = Math.max(jit, Math.hypot(d2(0), d2(1)));
        }
      }
    }
    out[md] = { maxErrorPx: +err.toPrecision(3), maxJitterPx: +jit.toPrecision(3) };
  }
  mode = saved;
  return out;
}
/** Depth resolution (24 bits) at distance z for a pass [n, f], standard projection */
const depthStep = (z, n, f) => (z * z * (f - n)) / (n * f * 2 ** 24);

window.__scale = {
  get state() { return state; }, flyTo, dive, render, VIEWS, setView(v) { state = normalize(clone(VIEWS[v])); }, debug: () => ({ slices: lastSlices, frame: state.frame.name }),
  jitter() {
    return {
      station: jitter('station', stationMeshes.slice(0, 4)),
      earth: jitter('earth', [items.find((i) => i.obj.name === 'EARTH').obj])
    };
  },
  depth(view) {
    // depth step at Earth and at the Moon behind it, from the station view, per mode
    const s = normalize(clone(VIEWS[view]));
    const zE = len(rel(s, system, earth)) / scaleOf(system, s.frame), zM = len(rel(s, system, moonPos)) / scaleOf(system, s.frame);
    // today's rig works in the scene's unit (ly here): near d/1000, far d*50 + 5000
    const dLy = s.d / KM_PER_LY; // s is in the system frame (km)
    const naive = [dLy / 1000, dLy * 50 + 5000].map((x) => x * KM_PER_LY);
    mode = 'nested'; render(normalize(clone(VIEWS[view]))); const sl = lastSlices.map((p) => p.map((x) => x));
    const inSlice = (z) => sl.find(([a, b]) => z >= a && z <= b) ?? sl[0];
    return {
      earthKm: Math.round(zE), moonKm: Math.round(zM),
      naive: { earthStepKm: +depthStep(zE, ...naive).toPrecision(3), moonStepKm: +depthStep(zM, ...naive).toPrecision(3), farKm: +naive[1].toPrecision(3) },
      nested: { slices: sl.length, earthStepKm: +depthStep(zE, ...inSlice(zE)).toPrecision(3), moonStepKm: +depthStep(zM, ...inSlice(zM)).toPrecision(3) },
      logdepthRelStep: +(Math.log2(1e9 / 1e-3) / 2 ** 24).toPrecision(3)
    };
  },
  rebaseJump() {
    // the same camera in both frames, at the frame edge: label screen positions must agree
    const inSys = { frame: system, target: earth.slice(), d: system.radius * 0.9, yaw: 200, tilt: 30 };
    const inGal = { frame: galaxy, target: convert(earth, system, galaxy), d: inSys.d / KM_PER_LY, yaw: 200, tilt: 30 };
    const at = (st) => { layout(st); project(st.d / 1000, st.d * 100); camera.updateMatrixWorld(); layoutLabels(st); return labels.filter((l) => l.frame === system).map((l) => l.screen.slice()); };
    const a = at(inSys), b = at(inGal);
    return { maxJumpPx: +Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]))).toPrecision(3) };
  },
  async bench(view, n = 120) {
    state = normalize(clone(VIEWS[view]));
    const gl = renderer.getContext(), px = new Uint8Array(4), times = [];
    for (let i = 0; i < n; i++) {
      state.yaw += 0.2;
      const t0 = performance.now();
      render(state);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      times.push(performance.now() - t0);
      if (i % 10 === 0) await wait(0);
    }
    const s = times.slice(20).sort((a, b) => a - b);
    return { view, passes: lastSlices.length, p50: +s[s.length >> 1].toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2) };
  },
  ready: () => ready
};
if (q.get('shot') === '1') {
  const go = () => (ready ? setTimeout(() => { window.__results = { mode, view: q.get('view'), ...window.__scale.debug(), hud: hudText() }; }, 1500) : setTimeout(go, 100));
  go();
}
