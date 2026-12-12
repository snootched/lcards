/**
 * Experiment 1: the mesh grid material against the analytic background
 * shader, same camera, same uniforms; pixel diff per case.
 */
import {
  WebGLRenderer, WebGLRenderTarget, Scene, Mesh, CylinderGeometry, SphereGeometry, PlaneGeometry,
  BufferAttribute, Matrix4, Vector3
} from 'three';
import { createScene } from '../../src/core/packs/backgrounds/webgl/scenes/grid.js';
import { GridEffect } from '../../src/core/packs/backgrounds/effects/GridEffect.js';
import { surfaceSize } from '../../src/core/packs/backgrounds/effects/grid-surface-model.js';
import { gridMaterials } from './lib/grid-material.js';

const W = 800, H = 500;
const CASES = [
  { name: 'cylinder-v', params: { surface: 'cylinder', surface_length: 1 }, grid: { pattern: 'both', lineSpacing: 40 } },
  { name: 'cylinder-v-noborder', params: { surface: 'cylinder', surface_length: 1 }, grid: { pattern: 'both', lineSpacing: 40, showBorderLines: false } },
  { name: 'cylinder-h', params: { surface: 'cylinder', surface_axis: 'horizontal', surface_length: 1, camera_tilt: 25 }, grid: { pattern: 'both', lineSpacing: 30 } },
  { name: 'sphere', params: { surface: 'sphere', camera_tilt: 20 }, grid: { pattern: 'both', lineSpacing: 30 } },
  { name: 'sphere-polar', params: { surface: 'sphere', camera_tilt: 30 }, grid: { pattern: 'polar', lineSpacing: 30, spokeCount: 24 } },
  { name: 'floor-rect', params: { view: 'floor', camera_tilt: 20 }, grid: { pattern: 'both', lineSpacing: 40 } },
  { name: 'floor-polar', params: { view: 'floor', camera_tilt: 30 }, grid: { pattern: 'polar', lineSpacing: 40, spokeCount: 36 } },
  { name: 'floor-hex', params: { view: 'floor', camera_tilt: 25 }, grid: { pattern: 'hexagonal', hexRadius: 30 } },
  { name: 'floor-rect-small', planeScale: 4, params: { view: 'floor', camera_tilt: 20 }, grid: { pattern: 'both', lineSpacing: 40 } },
  { name: 'floor-rect-64seg', planeSeg: 64, params: { view: 'floor', camera_tilt: 20 }, grid: { pattern: 'both', lineSpacing: 40 } },
  { name: 'flat-rect', params: { view: 'flat' }, grid: { pattern: 'both', lineSpacing: 40 } },
  { name: 'cylinder-v-64seg', segments: 64, params: { surface: 'cylinder', surface_length: 1 }, grid: { pattern: 'both', lineSpacing: 40 } }
];

const renderer = new WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true });
renderer.setSize(W, H, false);
renderer.setClearColor(0, 0);
const rtA = new WebGLRenderTarget(W, H);
const rtB = new WebGLRenderTarget(W, H);
const a = new Uint8Array(W * H * 4), b = new Uint8Array(W * H * 4);

/** Surface coordinates per vertex, as the analytic shader computes them */
function surfAttr(geo, fn) {
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const s = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const [x, y] = fn(pos.getX(i), pos.getY(i), pos.getZ(i), uv.getX(i), uv.getY(i));
    s[i * 2] = x; s[i * 2 + 1] = y;
  }
  geo.setAttribute('surf', new BufferAttribute(s, 2));
  return geo;
}

function buildMesh(c, u, view) {
  const size = c.params.surface ? surfaceSize(c.params, W, H) : null;
  const R = size?.radius ?? 0;
  const around = u.uAround.value;
  const seg = c.segments ?? 256;
  let geo, kind = 1, rimLo = -1e9, rimHi = 1e9;
  const swap = u.uSwap.value;
  // (around, along), swapped like the analytic p when the axis is horizontal
  const sw = (ar, al) => (swap ? [al, ar] : [ar, al]);
  if (c.params.surface === 'cylinder') {
    // Pad the open ends by a world margin so the rim line can spill (half width)
    geo = new CylinderGeometry(R, R, 2 * size.halfLength, seg, 1, true);
    surfAttr(geo, (x, y, z, uvx) => sw((uvx * 2 * Math.PI) * R * around, y));
    rimLo = -size.halfLength; rimHi = size.halfLength;
  } else if (c.params.surface === 'sphere') {
    geo = new SphereGeometry(R, seg, seg / 2);
    surfAttr(geo, (x, y, z, uvx) => sw((uvx * 2 * Math.PI - Math.PI / 2) * R * around, Math.asin(Math.max(-1, Math.min(1, y / R))) * R));
  } else {
    kind = 0;
    geo = new PlaneGeometry(W * (c.planeScale ?? 40), W * (c.planeScale ?? 40), c.planeSeg ?? 1, c.planeSeg ?? 1);
    geo.rotateX(-Math.PI / 2);
    geo.translate(W / 2, 0, H / 2);
    surfAttr(geo, (x, y, z) => [x, z]);
  }
  const mats = gridMaterials(u, { kind, rimLo, rimHi, back: u.uBack.value });
  if (kind === 0) {
    const fwd = new Vector3(); view.getWorldDirection(fwd);
    for (const m of [mats.back, mats.front]) {
      m.uniforms.uFadeCam.value = view.position.toArray();
      m.uniforms.uFadeFwd.value = fwd.toArray();
      m.uniforms.uFade.value = [u.uDepth.value * 1.05, u.uDepth.value * 4];
    }
  }
  const scene = new Scene();
  const back = new Mesh(geo, mats.back); back.renderOrder = 0;
  const front = new Mesh(geo, mats.front); front.renderOrder = 1;
  // World = toLocal^T (uToLocal holds local = M * world)
  const m4 = new Matrix4().setFromMatrix3(u.uToLocal.value).transpose();
  for (const mesh of [back, front]) { mesh.matrixAutoUpdate = false; mesh.matrix.copy(m4); scene.add(mesh); }
  if (kind === 0) scene.remove(back);
  return scene;
}

function show(pixels, label) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.title = label;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(W, H);
  // GL rows are bottom-up
  for (let y = 0; y < H; y++) img.data.set(pixels.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  // black backdrop
  for (let i = 0; i < img.data.length; i += 4) img.data[i + 3] = 255;
  ctx.putImageData(img, 0, 0);
  return cv;
}

const results = [];
for (const c of CASES) {
  const analytic = createScene({ params: c.params, colors: {} });
  analytic.resize(W, H);
  const model = new GridEffect({ color: 'rgba(150, 200, 255, 0.5)', colorMajor: 'rgba(150, 200, 255, 0.9)', majorRowInterval: 4, majorColInterval: 4, lineWidthMinor: 1, lineWidthMajor: 2, scrollX: 0, scrollY: 0, ...c.grid });
  analytic.seek(0, { model, params: c.params });
  const u = analytic.material.uniforms;
  const meshScene = buildMesh(c, u, analytic.view);

  renderer.setRenderTarget(rtA); renderer.clear(); renderer.render(analytic.scene, analytic.camera);
  renderer.readRenderTargetPixels(rtA, 0, 0, W, H, a);
  const t0 = performance.now();
  renderer.setRenderTarget(rtB); renderer.clear(); renderer.render(meshScene, analytic.view);
  renderer.readRenderTargetPixels(rtB, 0, 0, W, H, b);
  const ms = performance.now() - t0;

  const d = new Uint8Array(W * H * 4);
  let n8 = 0, n32 = 0, max = 0, lit = 0, sa = 0, sb = 0;
  for (let i = 0; i < a.length; i += 4) {
    const m = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
    if (a[i + 3] > 8 || b[i + 3] > 8) lit++;
    sa += a[i + 3]; sb += b[i + 3];
    if (m > 8) n8++;
    if (m > 32) n32++;
    if (m > max) max = m;
    const v = Math.min(255, m * 4);
    d[i] = v; d[i + 1] = m > 32 ? 0 : v; d[i + 2] = m > 32 ? 0 : v; d[i + 3] = 255;
  }
  results.push({ case: c.name, litPx: lit, 'diff>8': n8, 'diff>32': n32, max, 'mesh/analytic alpha': +(sb / Math.max(1, sa)).toFixed(3), 'pct>32 of lit': +(100 * n32 / Math.max(1, lit)).toFixed(2), meshMs: +ms.toFixed(1) });
  const row = document.createElement('div');
  row.append(c.name, document.createElement('br'), show(a, 'analytic'), show(b, 'mesh'), show(d, 'diff x4 (red > 32)'));
  document.getElementById('out').append(row);
  analytic.dispose();
}
renderer.setRenderTarget(null);
document.getElementById('log').textContent = JSON.stringify(results, null, 1);
console.table(results);
window.__results = results;
