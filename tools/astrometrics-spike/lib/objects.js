/**
 * Spike: scene objects built from the grid material, fat lines and points.
 * Every grid face is a tessellated surface with (s, t) surface coordinates in
 * scene units (no huge triangles: varying precision, see the parity test).
 */
import {
  BufferGeometry, BufferAttribute, Mesh, Group, Points, PointsMaterial, Sprite, SpriteMaterial,
  CanvasTexture, AdditiveBlending, Color, MeshBasicMaterial, Float32BufferAttribute
} from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { gridMaterials, gridUniforms } from './grid-material.js';

const DEG = Math.PI / 180;
/** Every LineMaterial, to update `resolution` on resize */
export const lineMaterials = new Set();
export let blendAdditive = false;
export function setBlend(additive) { blendAdditive = additive; }

/** A (nu x nv) patch: fn(u, v) => [x, y, z, s, t] with u, v in 0..1 */
export function surfaceGeometry(nu, nv, fn) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), surf = new Float32Array((nu + 1) * (nv + 1) * 2);
  let i = 0;
  for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++, i++) {
    const [x, y, z, s, t] = fn(k / nu, j / nv);
    pos.set([x, y, z], i * 3); surf.set([s, t], i * 2);
  }
  const idx = [];
  for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) {
    const a = j * (nu + 1) + k, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('surf', new BufferAttribute(surf, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** Grid face: two meshes (far side, near side) sharing uniforms */
export function gridFace(geo, uniforms, { kind = 1, back = 0.25 } = {}) {
  const u = gridUniforms(uniforms);
  const m = gridMaterials(u, { kind, back, additive: blendAdditive });
  const g = new Group();
  const b = new Mesh(geo, m.back); b.renderOrder = 1;
  const f = new Mesh(geo, m.front); f.renderOrder = 2;
  g.add(b, f);
  g.userData.uniforms = u;
  return g;
}

export const rgba = (hex, a) => { const c = new Color(hex); return [c.r, c.g, c.b, a]; };

/** Polar grid disc on the scene plane (y = 0) */
export function disc({ radius = 100, ring = 10, spokes = 36, color = '#f2d5a0', majorEvery = 3 } = {}) {
  const geo = surfaceGeometry(96, 48, (u, v) => {
    const a = u * 2 * Math.PI, r = v * radius;
    const x = r * Math.sin(a), z = r * Math.cos(a);
    return [x, 0, z, x, z];
  });
  return gridFace(geo, {
    uPattern: 6, uCell: [ring, ring], uSpokes: spokes, uMajorRow: majorEvery, uMajorCol: 3, uPolarC: [0, 0],
    uColor: rgba(color, 0.25), uColorMajor: rgba(color, 0.55), uWidthMinor: 1, uWidthMajor: 1.5
  }, { kind: 0, back: 1 });
}

/** Annular sector prism (territory volume), subdivided into cells */
export function sectorVolume({ r0, r1, a0, a1, y0, y1, ring = 10, step = 10, layer = 8, color = '#7ad7ff', alpha = 0.45 }) {
  const grp = new Group();
  const col = rgba(color, alpha), colM = rgba(color, Math.min(1, alpha * 1.8));
  const spokes = Math.round(360 / step);
  const na = Math.max(8, Math.ceil((a1 - a0) / 2));
  const cap = (y) => surfaceGeometry(na, 12, (u, v) => {
    const a = (a0 + u * (a1 - a0)) * DEG, r = r0 + v * (r1 - r0);
    const x = r * Math.sin(a), z = r * Math.cos(a);
    return [x, y, z, x, z];
  });
  const polar = { uPattern: 6, uCell: [ring, ring], uSpokes: spokes, uSpokeOff: 0, uMajorRow: 0, uMajorCol: 0, uPolarC: [0, 0], uColor: col, uColorMajor: colM, uBorder: false };
  grp.add(gridFace(cap(y0), polar, { kind: 0, back: 1 }), gridFace(cap(y1), polar, { kind: 0, back: 1 }));
  for (const r of [r0, r1]) {
    const geo = surfaceGeometry(na, 6, (u, v) => {
      const a = (a0 + u * (a1 - a0)) * DEG, y = y0 + v * (y1 - y0);
      return [r * Math.sin(a), y, r * Math.cos(a), a * r, y];
    });
    grp.add(gridFace(geo, { uPattern: 0, uCell: [r * step * DEG, layer], uCount: [0, 0], uMajorRow: 0, uMajorCol: 0, uColor: col, uColorMajor: colM, uBorder: false }, { back: 1 }));
  }
  for (const a of [a0, a1]) {
    const s = Math.sin(a * DEG), c = Math.cos(a * DEG);
    const geo = surfaceGeometry(8, 6, (u, v) => {
      const r = r0 + u * (r1 - r0), y = y0 + v * (y1 - y0);
      return [r * s, y, r * c, r, y];
    });
    grp.add(gridFace(geo, { uPattern: 0, uCell: [ring, layer], uCount: [0, 0], uMajorRow: 0, uMajorCol: 0, uColor: col, uColorMajor: colM, uBorder: false }, { back: 1 }));
  }
  // Edges as fat line segments
  const seg = [];
  const P = (r, a, y) => [r * Math.sin(a * DEG), y, r * Math.cos(a * DEG)];
  for (const y of [y0, y1]) for (const r of [r0, r1]) {
    for (let k = 0; k < na; k++) seg.push(...P(r, a0 + (k / na) * (a1 - a0), y), ...P(r, a0 + ((k + 1) / na) * (a1 - a0), y));
  }
  for (const y of [y0, y1]) for (const a of [a0, a1]) seg.push(...P(r0, a, y), ...P(r1, a, y));
  for (const r of [r0, r1]) for (const a of [a0, a1]) seg.push(...P(r, a, y0), ...P(r, a, y1));
  grp.add(segments(seg, { color, width: 1.5, opacity: 0.9 }));
  grp.userData.pickMeshes = grp.children.filter((c) => c.isGroup).flatMap((c) => c.children);
  return grp;
}

/** Wireframe sphere (planet) with a dark fill that hides what is behind it */
export function sphere({ radius = 6, color = '#9fd0ff', lat = 15, lon = 15 } = {}) {
  const grp = new Group();
  const geo = surfaceGeometry(64, 32, (u, v) => {
    const lo = u * 2 * Math.PI, la = (v - 0.5) * Math.PI;
    const x = radius * Math.cos(la) * Math.sin(lo), y = radius * Math.sin(la), z = radius * Math.cos(la) * Math.cos(lo);
    return [x, y, z, lo * radius, la * radius];
  });
  const fill = new Mesh(geo, new MeshBasicMaterial({ color: 0x02060c, transparent: true, opacity: 0.85, depthWrite: true }));
  fill.renderOrder = 0;
  grp.add(fill);
  grp.add(gridFace(geo, { uPattern: 0, uCell: [radius * lon * DEG, radius * lat * DEG], uCount: [0, 0], uMajorRow: 0, uMajorCol: 0, uColor: rgba(color, 0.55), uColorMajor: rgba(color, 0.9), uBorder: false }, { back: 0 }));
  grp.userData.radius = radius;
  return grp;
}

function lineMaterial({ color = '#ffffff', width = 1.5, dashed = false, dash = 3, gap = 2, opacity = 1, additive = false, vertexColors = false }) {
  const m = new LineMaterial({
    color: vertexColors ? 0xffffff : new Color(color).getHex(), linewidth: width, worldUnits: false,
    dashed, dashSize: dash, gapSize: gap, transparent: true, opacity, vertexColors, depthWrite: false
  });
  if (additive) m.blending = AdditiveBlending;
  lineMaterials.add(m);
  return m;
}

/** Polyline in px width; `colors` per vertex optional */
export function line(points, opts = {}) {
  const g = new LineGeometry();
  g.setPositions(points);
  if (opts.colors) g.setColors(opts.colors);
  const l = new Line2(g, lineMaterial({ ...opts, vertexColors: !!opts.colors }));
  if (opts.dashed) l.computeLineDistances();
  l.renderOrder = 3;
  return l;
}

export function segments(flat, opts = {}) {
  const g = new LineSegmentsGeometry();
  g.setPositions(flat);
  const l = new LineSegments2(g, lineMaterial(opts));
  l.renderOrder = 3;
  return l;
}

/** Ellipse in a plane tilted by `incl` about x, then turned `node` about y */
export function orbitPoints({ a, b = a, incl = 0, node = 0, n = 128, center = [0, 0, 0] }) {
  const out = [];
  const ci = Math.cos(incl * DEG), si = Math.sin(incl * DEG), cn = Math.cos(node * DEG), sn = Math.sin(node * DEG);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 * Math.PI;
    const x = a * Math.cos(t), z0 = b * Math.sin(t);
    const y = z0 * si, z = z0 * ci;
    out.push(center[0] + x * cn + z * sn, center[1] + y, center[2] - x * sn + z * cn);
  }
  return out;
}

/** Glowing beam: a wide faint additive line under a thin bright core */
export function beam(from, to, { color = '#ffe6b0', width = 14 } = {}) {
  const g = new Group();
  g.add(line([...from, ...to], { color, width, opacity: 0.12, additive: true }));
  g.add(line([...from, ...to], { color, width: width * 0.4, opacity: 0.25, additive: true }));
  g.add(line([...from, ...to], { color, width: 1.5, opacity: 0.9, additive: true }));
  return g;
}

/** Background stars on a shell */
export function starfield(n = 2500, r = 1500) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, th = rnd() * 2 * Math.PI, q = Math.sqrt(1 - u * u);
    pos.set([r * q * Math.cos(th), r * u, r * q * Math.sin(th)], i * 3);
    const b = 0.4 + rnd() * 0.6;
    col.set([b, b, b * (0.9 + rnd() * 0.2)], i * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  const p = new Points(g, new PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false }));
  p.renderOrder = -1;
  return p;
}

/** Soft core glow (procedural, no artwork) */
export function glow({ color = '#ffe2a8', size = 70 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(0.25, color + '88'); gr.addColorStop(1, '#00000000');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), blending: AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1);
  s.renderOrder = 0;
  return s;
}
