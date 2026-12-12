/**
 * Experiments 2 to 6 in one card-like page: fat lines, DOM labels, picking,
 * orbit + fly-to, render on demand, placements, all through the real shared
 * context (src three-runtime.js: offscreen render, bitmap into the card's
 * 2D canvas). Query: labels=N extra, orbits=N, direct=1 (own context),
 * subpixel=1, blend=additive, spin=0, bench=1.
 */
import { Scene, PerspectiveCamera, Raycaster, Vector2, WebGLRenderer } from 'three';
import { acquire, render as sharedRender } from '../../src/core/packs/backgrounds/webgl/three-runtime.js';
import { CameraRig } from './lib/camera-rig.js';
import { Placements } from './lib/placement.js';
import { LabelLayer } from './lib/labels.js';
import { disc, sectorVolume, sphere, line, beam, orbitPoints, starfield, glow, lineMaterials, setBlend } from './lib/objects.js';

const q = new URLSearchParams(location.search);
const N_EXTRA = +(q.get('labels') ?? 0), N_ORBITS = +(q.get('orbits') ?? 20);
const DIRECT = q.get('direct') === '1', SPIN = q.get('spin') !== '0';
setBlend(q.get('blend') === 'additive');

const host = document.getElementById('card');
const out = /** @type {HTMLCanvasElement} */ (document.getElementById('out'));
const hud = document.getElementById('hud');
const scene = new Scene();
const camera = new PerspectiveCamera(40, 1, 1, 1e5);

// Objects -------------------------------------------------------------
scene.add(starfield());
scene.add(glow());
scene.add(disc());
scene.add(line(orbitPoints({ a: 100, n: 256 }), { color: '#f2d5a0', width: 3, opacity: 0.9 }));
scene.add(line(orbitPoints({ a: 30, n: 128 }), { color: '#f2d5a0', width: 2, opacity: 0.8 }));
scene.add(line(orbitPoints({ a: 65, n: 192 }), { color: '#f2d5a0', width: 1, opacity: 0.5 }));
const volumes = [
  sectorVolume({ r0: 55, r1: 95, a0: 100, a1: 170, y0: -6, y1: 18, color: '#7ad7ff' }),
  sectorVolume({ r0: 70, r1: 92, a0: 120, a1: 150, y0: 18, y1: 30, color: '#7ad7ff', alpha: 0.35 }),
  sectorVolume({ r0: 18, r1: 42, a0: 330, a1: 360, y0: 0, y1: 40, color: '#5fd38a' }),
  sectorVolume({ r0: 72, r1: 84, a0: 250, a1: 262, y0: -4, y1: 8, color: '#b49cff' })
];
volumes.forEach((v) => scene.add(v));
scene.add(beam([-180, 0, 0], [180, 0, 0]));
scene.add(beam([0, 0, -180], [0, 0, 180], { color: '#cfe0ff', width: 10 }));
const planet = sphere({ radius: 7 });
planet.position.set(-60, 12, 40);
scene.add(planet);
scene.add(line(orbitPoints({ a: 14, b: 12, incl: 20, center: [-60, 12, 40] }), { color: '#9fd0ff', width: 1.5, opacity: 0.8 }));
scene.add(line(orbitPoints({ a: 19, incl: -35, node: 40, center: [-60, 12, 40] }), { color: '#9fd0ff', width: 1, opacity: 0.6, dashed: true, dash: 2, gap: 1.5 }));

// Placements ------------------------------------------------------------
let seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const defs = {
  core: { xyz: [0, 0, 0] },
  sagittarius: { polar: [45, 300] }, perseus: { polar: [70, 225] }, outer: { polar: [92, 200] }, scutum: { polar: [38, 30] },
  federation: { polar: [75, 135], y: 22 }, borg: { polar: [30, 345], y: 44 }, dominion: { polar: [78, 256], y: 10 },
  planet: { at: 'core', offset: [-60, 12, 40] },
  'planet-north': { latlon: [70, 0], on: 'planet', alt: 0.5 },
  'away-team': { latlon: [10, 40], on: 'planet', alt: 0.3 },
  outpost: { latlon: [-20, 200], on: 'planet', alt: 0.3 }
};
const systems = [];
for (let i = 0; i < 60 + N_EXTRA; i++) {
  const name = i < 60 ? `${['Talos', 'Vega', 'Rigel', 'Deneb', 'Altair', 'Kessik', 'Qualor', 'Tagus', 'Ardana', 'Cestus'][i % 10]} ${['I', 'II', 'IV', 'Prime', 'B', 'Minor'][i % 6]}` : `XC-${1000 + i}`;
  defs[`sys${i}`] = { polar: [15 + rnd() * 85, rnd() * 360], y: (rnd() - 0.5) * 6 };
  systems.push({ id: `sys${i}`, name, kind: i % 7 === 0 ? 'triangle' : i % 11 === 0 ? 'diamond' : 'dot', tier: i < 60 ? (i % 4 === 0 ? 'minor' : 'tiny') : 'tiny' });
}
const objects = { planet };
const places = new Placements(defs, objects);

// Routes between systems (dashed, vertex colours)
for (let i = 0; i < 20; i++) {
  const A = places.get(`sys${i}`), B = places.get(`sys${(i * 7 + 3) % 60}`);
  const pts = [], cols = [];
  for (let k = 0; k <= 32; k++) {
    const t = k / 32, h = Math.sin(t * Math.PI) * 12;
    pts.push(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t + h, A.z + (B.z - A.z) * t);
    cols.push(1, 0.35 + 0.6 * t, 0.3 + 0.6 * t);
  }
  scene.add(line(pts, { colors: cols, width: 1.5, dashed: true, dash: 2, gap: 1.2, opacity: 0.85 }));
}
// Extra orbits (cost test)
for (let i = 0; i < N_ORBITS; i++) {
  scene.add(line(orbitPoints({ a: 8 + rnd() * 30, b: 6 + rnd() * 25, incl: rnd() * 60 - 30, node: rnd() * 360, center: [rnd() * 160 - 80, 0, rnd() * 160 - 80] }), { color: '#c0b0ff', width: 1, opacity: 0.35 }));
}

// Labels ------------------------------------------------------------------
const labels = new LabelLayer(host, { subpixel: q.get('subpixel') === '1' });
labels.occluders.push({ center: planet.position, radius: 7 });
const P = (name) => () => places.get(name);
labels.add({ id: 'core', text: 'GALACTIC CORE', point: P('core'), tier: 'title', priority: 100, anchor: 'center' });
for (const [id, text] of [['sagittarius', 'Sagittarius Arm'], ['perseus', 'Perseus Arm'], ['outer', 'Outer Arm'], ['scutum', 'Scutum-Centaurus Arm']])
  labels.add({ id, text, point: P(id), tier: 'major', priority: 80, anchor: 'center' });
for (const [id, text, color] of [['federation', 'FEDERATION', '#8fdcff'], ['borg', 'BORG SPACE', '#7fe39a'], ['dominion', 'DOMINION', '#c8b4ff']])
  labels.add({ id, text, point: P(id), tier: 'major', priority: 90, anchor: 'center', color });
for (let d = 0; d < 360; d += 10) {
  defs[`tick${d}`] = { polar: [106, d] };
  labels.add({ id: `tick${d}`, text: String(d), point: P(`tick${d}`), tier: 'minor', priority: 50, anchor: 'center' });
}
for (const s of systems) labels.add({ id: s.id, text: s.name, point: P(s.id), tier: s.tier, priority: s.tier === 'minor' ? 20 : 5, marker: s.kind, fade: [250, 420], pickable: true });
labels.add({ id: 'planet', text: 'NIMBUS III', point: P('planet'), tier: 'minor', priority: 60, marker: 'reticle', pickable: true });
for (const id of ['planet-north', 'away-team', 'outpost']) labels.add({ id, text: id.toUpperCase(), point: P(id), tier: 'tiny', priority: 70, marker: 'dot', color: '#ffb060', pickable: true });
labels.items.forEach((it) => { if (it.marker) it.pickable = it.pickable ?? true; });

// Render on demand ---------------------------------------------------------
const stats = { frames: 0, renderMs: 0, copyMs: 0, labelMs: 0, lastFrameMs: 0, samples: [] };
let raf = 0, W = 1, H = 1, dpr = 1;
const ctx2d = DIRECT ? null : out.getContext('2d');
const directRenderer = DIRECT ? new WebGLRenderer({ canvas: out, antialias: true, alpha: true }) : null;
const user = { onContextLost() { hud.textContent = 'context lost'; } };
const glr = DIRECT ? directRenderer : acquire(user);
// GPU time per frame (EXT_disjoint_timer_query_webgl2), read back a few frames later
const gl = glr.getContext();
const tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
const pending = [];
const gpuMs = [];
const request = () => { if (!raf) raf = requestAnimationFrame(frame); };
const rig = new CameraRig(camera, request);
rig.attach(out);

function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  const r = host.getBoundingClientRect();
  W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
  out.width = W; out.height = H;
  camera.aspect = W / H;
  for (const m of lineMaterials) m.resolution.set(W, H);
  directRenderer?.setSize(W, H, false);
  request();
}
new ResizeObserver(resize).observe(host);

let spinT = performance.now();
function frame(now) {
  raf = 0;
  const t0 = performance.now();
  if (SPIN) { planet.rotation.y += (now - spinT) * 0.0003; spinT = now; }
  const flying = rig.step(performance.now());
  rig.apply();
  scene.updateMatrixWorld();
  places.invalidate();
  const t1 = performance.now();
  const qy = tq ? gl.createQuery() : null;
  if (qy) gl.beginQuery(tq.TIME_ELAPSED_EXT, qy);
  if (DIRECT) directRenderer.render(scene, camera);
  else {
    const r = sharedRender(scene, camera, W, H);
    const t2 = performance.now();
    stats.renderMs = t2 - t1;
    if (r) {
      ctx2d.clearRect(0, 0, W, H);
      ctx2d.drawImage(r.source, 0, r.sy, W, H, 0, 0, W, H);
      r.done?.();
    }
    stats.copyMs = performance.now() - t2;
  }
  if (DIRECT) stats.renderMs = performance.now() - t1;
  if (qy) { gl.endQuery(tq.TIME_ELAPSED_EXT); pending.push(qy); }
  while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
    const done = pending.shift();
    if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) gpuMs.push(gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6);
    gl.deleteQuery(done);
    if (gpuMs.length > 600) gpuMs.shift();
  }
  const t3 = performance.now();
  labels.update(camera, W / dpr, H / dpr);
  stats.labelMs = performance.now() - t3;
  stats.lastFrameMs = performance.now() - t0;
  stats.frames++;
  stats.samples.push([stats.lastFrameMs, stats.renderMs, stats.copyMs, stats.labelMs]);
  if (stats.samples.length > 600) stats.samples.shift();
  hud.textContent = `frames drawn ${stats.frames}\nframe ${stats.lastFrameMs.toFixed(2)} ms (cpu)\n render ${stats.renderMs.toFixed(2)}  copy ${stats.copyMs.toFixed(2)}  labels ${stats.labelMs.toFixed(2)}\nlabels ${labels.items.length}: shown ${labels.stats.visible}  culled ${labels.stats.culled}  occluded ${labels.stats.occluded}\n${DIRECT ? 'own context' : 'shared context'}  ${q.get('blend') ?? 'normal'} blend`;
  if (SPIN || flying) request();
}

// Views, picking ------------------------------------------------------------
const VIEWS = {
  galaxy: { tx: 0, ty: 0, tz: 0, yaw: 20, tilt: 35, distance: 280, fov: 40 },
  map: { tx: 0, ty: 0, tz: 0, yaw: 0, tilt: 89.9, distance: 300, fov: 40 },
  dive: { tx: 10, ty: 2, tz: 20, yaw: 200, tilt: 4, distance: 90, fov: 55 },
  planet: { tx: -60, ty: 12, tz: 40, yaw: 60, tilt: 20, distance: 40, fov: 40 }
};
const bar = document.getElementById('bar');
for (const v of Object.keys(VIEWS)) {
  const b = document.createElement('button'); b.textContent = v.toUpperCase();
  b.onclick = () => rig.flyTo(VIEWS[v]); bar.append(b);
}
const info = document.createElement('span'); bar.append(info);
Object.assign(rig.keys, VIEWS[q.get('view') ?? 'galaxy']);

const ray = new Raycaster(), ndc = new Vector2();
let down = null, selected = null;
out.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
out.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
  const r = out.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const t0 = performance.now();
  const hit = labels.pick(x, y);
  const pickMs = performance.now() - t0;
  if (hit) {
    selected?.el.classList.remove('sel');
    selected = hit; hit.el.classList.add('sel');
    const p = hit.point();
    info.textContent = `${hit.text} (pick ${pickMs.toFixed(3)} ms)`;
    rig.flyTo({ tx: p.x, ty: p.y, tz: p.z, distance: Math.min(rig.keys.distance, 60) }, { duration: 1200 });
    return;
  }
  ndc.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const t1 = performance.now();
  const hits = ray.intersectObjects(volumes.flatMap((v) => v.userData.pickMeshes), false);
  info.textContent = `raycast ${(performance.now() - t1).toFixed(3)} ms: ${hits.length ? 'volume hit' : 'nothing'}`;
});

await document.fonts.ready;
labels.measure();
request();
if (q.get('shot') === '1') setTimeout(() => { window.__results = { view: q.get('view'), labels: { ...labels.stats } }; }, 1500);

// Bench -------------------------------------------------------------------
if (q.get('bench') === '1') {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pct = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return +s[Math.floor(p * (s.length - 1))].toFixed(2); };
  const summarise = (rows) => ({
    n: rows.length,
    frame_p50: pct(rows.map((r) => r[0]), 0.5), frame_p95: pct(rows.map((r) => r[0]), 0.95),
    render_p50: pct(rows.map((r) => r[1]), 0.5), copy_p50: pct(rows.map((r) => r[2]), 0.5), labels_p50: pct(rows.map((r) => r[3]), 0.5), labels_p95: pct(rows.map((r) => r[3]), 0.95)
  });
  await wait(500);
  // Orbit continuously for 3 s
  stats.samples = [];
  const end = performance.now() + 3000;
  await new Promise((res) => { const tick = () => { rig.keys.yaw += 0.6; request(); if (performance.now() < end) requestAnimationFrame(tick); else res(); }; tick(); });
  const orbit = summarise(stats.samples);
  const orbitLabels = { ...labels.stats };
  // Idle: frames drawn in 2 s with nothing changing
  const f0 = stats.frames;
  await wait(2000);
  const idleFrames = stats.frames - f0;
  // Fly-to (frames drawn, ms)
  const f1 = stats.frames, tf = performance.now();
  let updates = 0; const oc = rig.onChange; rig.onChange = () => { updates++; oc(); };
  await rig.flyTo(VIEWS.dive, { duration: 1000 });
  rig.onChange = oc;
  const fly = { frames: stats.frames - f1, updates, ms: Math.round(performance.now() - tf) };
  // Pick timing over 1000 taps
  const tp = performance.now();
  for (let i = 0; i < 1000; i++) labels.pick(Math.random() * W / dpr, Math.random() * H / dpr);
  const pickUs = +((performance.now() - tp)).toFixed(3);
  ndc.set(0.1, -0.2); ray.setFromCamera(ndc, camera);
  const tr = performance.now();
  for (let i = 0; i < 100; i++) ray.intersectObjects(volumes.flatMap((v) => v.userData.pickMeshes), false);
  const raycastMs = +((performance.now() - tr) / 100).toFixed(3);
  // GPU frame time while orbiting continuously (fresh samples)
  gpuMs.length = 0;
  const end2 = performance.now() + 2000;
  await new Promise((res) => { const tick = () => { rig.keys.yaw += 0.6; request(); if (performance.now() < end2) requestAnimationFrame(tick); else res(); }; tick(); });
  await wait(200); request(); await wait(100);
  const gpu = gpuMs.length ? { n: gpuMs.length, p50: pct(gpuMs, 0.5), p95: pct(gpuMs, 0.95) } : 'no timer query';
  window.__results = { gpu, size: [W, H], labels: labels.items.length, orbits: N_ORBITS, direct: DIRECT, spin: SPIN, orbit, orbitLabels, idleFrames, fly, pickUsPerTap: pickUs, raycastMs };
}
