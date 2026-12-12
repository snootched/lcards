/**
 * Sky dome: sun and moon from the time and the home location, a day's
 * paths, compass ring; the time slider is a data change (render on demand).
 * Query: lat, lon, t (ISO), shot=1.
 */
import { Scene, PerspectiveCamera, WebGLRenderer, Group } from 'three';
import { CameraRig } from './lib/camera-rig.js';
import { Placements } from './lib/placement.js';
import { LabelLayer } from './lib/labels.js';
import { surfaceGeometry, gridFace, rgba, line, starfield, lineMaterials } from './lib/objects.js';
import { sunPosition, moonPosition } from './lib/sky.js';

const q = new URLSearchParams(location.search);
const LAT = +(q.get('lat') ?? 43.6535), LON = +(q.get('lon') ?? -79.3839);
const day0 = new Date(q.get('t') ?? '2026-10-25T00:00:00-04:00');
const R = 100, DEG = Math.PI / 180;
const host = document.getElementById('card'), out = document.getElementById('out'), hud = document.getElementById('hud');
const renderer = new WebGLRenderer({ canvas: out, antialias: true, alpha: true });
const scene = new Scene(), camera = new PerspectiveCamera(50, 1, 1, 1e5);

// Dome: altitude rings every 15, azimuth meridians every 15 (s: azimuth arc, t: altitude arc)
const dome = new Group(); dome.userData.radius = R;
const geo = surfaceGeometry(96, 24, (u, v) => {
  const az = u * 2 * Math.PI, al = v * Math.PI / 2;
  return [R * Math.cos(al) * Math.sin(az), R * Math.sin(al), -R * Math.cos(al) * Math.cos(az), az * R, al * R];
});
dome.add(gridFace(geo, { uPattern: 0, uCell: [R * 15 * DEG, R * 15 * DEG], uCount: [0, 0], uMajorRow: 0, uMajorCol: 6, uColor: rgba('#9c9cff', 0.28), uColorMajor: rgba('#9c9cff', 0.6), uBorder: false }, { back: 0.15 }));
scene.add(dome, starfield(1500, 3000));
const ring = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * 2 * Math.PI; ring.push(R * Math.sin(a), 0, -R * Math.cos(a)); }
scene.add(line(ring, { color: '#ff9966', width: 3 }));

const defs = {};
const places = new Placements(defs, { dome });
const labels = new LabelLayer(host);
for (const [n, az] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) {
  defs[n] = { altaz: [az, 0], on: 'dome', alt: 6 };
  labels.add({ id: n, text: n, point: () => places.get(n), tier: 'major', priority: 90, anchor: 'center' });
}
for (let az = 15; az < 360; az += 15) if (az % 90) {
  defs[`a${az}`] = { altaz: [az, 0], on: 'dome', alt: 5 };
  labels.add({ id: `a${az}`, text: String(az), point: () => places.get(`a${az}`), tier: 'tiny', priority: 10, anchor: 'center' });
}
defs.sun = { altaz: [0, 0], on: 'dome' };
defs.moon = { altaz: [0, 0], on: 'dome' };
labels.add({ id: 'sun', text: 'SOL', point: () => places.get('sun'), tier: 'minor', priority: 100, marker: 'reticle', color: '#ffcc66' });
labels.add({ id: 'moon', text: 'LUNA', point: () => places.get('moon'), tier: 'minor', priority: 100, marker: 'dot', color: '#d0d8ff' });

// Day paths (above the horizon only: clipped by the dome base)
const path = (fn, color) => {
  const pts = [];
  for (let m = 0; m <= 1440; m += 5) {
    const p = fn(new Date(day0.valueOf() + m * 60000), LAT, LON);
    const al = Math.max(-2, p.altitude);
    pts.push(R * Math.cos(al * DEG) * Math.sin(p.azimuth * DEG), R * Math.sin(al * DEG), -R * Math.cos(al * DEG) * Math.cos(p.azimuth * DEG));
  }
  scene.add(line(pts, { color, width: 1.5, dashed: true, dash: 3, gap: 2, opacity: 0.8 }));
};
path(sunPosition, '#ffcc66');
path(moonPosition, '#d0d8ff');

let raf = 0, W = 1, H = 1, frames = 0;
const request = () => { if (!raf) raf = requestAnimationFrame(frame); };
const rig = new CameraRig(camera, request);
Object.assign(rig.keys, { tx: 0, ty: 15, tz: 0, yaw: 180, tilt: 28, distance: 260, fov: 45 });
rig.attach(out);
new ResizeObserver(() => {
  const r = host.getBoundingClientRect(); W = r.width; H = r.height;
  renderer.setSize(W, H, false); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); camera.aspect = W / H;
  for (const m of lineMaterials) m.resolution.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
  request();
}).observe(host);

const slider = /** @type {HTMLInputElement} */ (document.getElementById('t'));
function setTime(min) {
  const t = new Date(day0.valueOf() + min * 60000);
  const s = sunPosition(t, LAT, LON), m = moonPosition(t, LAT, LON);
  defs.sun.altaz = [s.azimuth, s.altitude];
  defs.moon.altaz = [m.azimuth, m.altitude];
  document.getElementById('when').textContent = ` ${t.toLocaleString()}  sun az ${s.azimuth.toFixed(1)} alt ${s.altitude.toFixed(1)}  moon az ${m.azimuth.toFixed(1)} alt ${m.altitude.toFixed(1)} lit ${(m.fraction * 100).toFixed(0)}%`;
  request();
}
slider.oninput = () => setTime(+slider.value);
slider.value = String(q.get('min') ?? 600); setTime(+slider.value);

function frame() {
  raf = 0;
  const flying = rig.step(performance.now());
  rig.apply(); scene.updateMatrixWorld(); places.invalidate();
  renderer.render(scene, camera);
  labels.update(camera, W, H);
  frames++;
  if (flying) request();
  hud.textContent = `frames drawn ${frames}\nlabels shown ${labels.stats.visible}`;
}
await document.fonts.ready; labels.measure(); request();
if (q.get('shot') === '1') setTimeout(() => { window.__results = { frames }; }, 1200);
