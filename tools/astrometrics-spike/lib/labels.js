/**
 * Spike: DOM labels pinned to 3D points. Per frame: project, depth fade,
 * occlusion against spheres (analytic, no GPU readback), collision culling
 * by priority, then write only what changed (transform, opacity).
 */
import { Vector3 } from 'three';

const SYMBOLS = {
  dot: '<svg width="10" height="10" viewBox="-5 -5 10 10"><circle r="3.5" fill="currentColor"/></svg>',
  triangle: '<svg width="12" height="12" viewBox="-6 -6 12 12"><path d="M0 -5 L5 4 L-5 4Z" fill="currentColor"/></svg>',
  diamond: '<svg width="12" height="12" viewBox="-6 -6 12 12"><path d="M0 -5 L5 0 L0 5 L-5 0Z" fill="currentColor"/></svg>',
  reticle: '<svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M0 -11V-5M0 5V11M-11 0H-5M5 0H11" stroke="currentColor" stroke-width="1.5"/></svg>'
};

export class LabelLayer {
  constructor(host, { subpixel = false } = {}) {
    this.el = document.createElement('div');
    this.el.className = 'labels';
    host.append(this.el);
    this.items = [];
    this.subpixel = subpixel;
    /** @type {{ center: Vector3, radius: number }[]} */
    this.occluders = [];
    this.stats = { visible: 0, culled: 0, occluded: 0, ms: 0 };
  }

  /**
   * @param {{ id: string, text: string, point: () => Vector3 | null, tier?: 'title'|'major'|'minor'|'tiny',
   *   priority?: number, marker?: keyof typeof SYMBOLS, color?: string, fade?: [number, number], anchor?: 'right'|'center'|'above' }} o
   */
  add(o) {
    const el = document.createElement('div');
    el.className = `label ${o.tier ?? 'minor'} ${o.anchor ?? 'right'}`;
    if (o.color) el.style.color = o.color;
    el.innerHTML = (o.marker ? `<span class="mk">${SYMBOLS[o.marker]}</span>` : '') + `<span class="tx"></span>`;
    el.querySelector('.tx').textContent = o.text;
    this.el.append(el);
    this.items.push({ ...o, el, w: 0, h: 0, x: NaN, y: NaN, op: -1, sx: 0, sy: 0, vis: false, depth: 0 });
  }

  /** Measure sizes once (one forced layout for the whole batch) */
  measure() {
    for (const it of this.items) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; }
  }

  /** @param {import('three').PerspectiveCamera} camera */
  update(camera, w, h) {
    const t0 = performance.now();
    const v = new Vector3(), dir = new Vector3(), oc = new Vector3();
    const cam = camera.position;
    const live = [];
    let occluded = 0;
    for (const it of this.items) {
      const p = it.point();
      it.vis = false;
      if (!p) continue;
      v.copy(p).project(camera);
      if (v.z > 1 || v.z < -1 || v.x < -1.2 || v.x > 1.2 || v.y < -1.2 || v.y > 1.2) continue;
      it.sx = (v.x * 0.5 + 0.5) * w;
      it.sy = (-v.y * 0.5 + 0.5) * h;
      const dist = cam.distanceTo(p);
      it.depth = dist;
      // Occluded by a sphere between the camera and the point
      dir.copy(p).sub(cam).divideScalar(dist);
      let hidden = false;
      for (const s of this.occluders) {
        if (s.skip === it.id) continue;
        oc.copy(s.center).sub(cam);
        const tc = oc.dot(dir);
        if (tc <= 0 || tc >= dist - s.radius * 0.02) continue;
        const d2 = oc.lengthSq() - tc * tc;
        // in front of the point, the ray passes inside the sphere
        if (d2 < s.radius * s.radius && tc - Math.sqrt(s.radius * s.radius - d2) < dist - 1e-3) { hidden = true; break; }
      }
      if (hidden) { occluded++; continue; }
      const f = it.fade ?? [1e9, 2e9];
      it.alpha = 1 - Math.min(1, Math.max(0, (dist - f[0]) / (f[1] - f[0])));
      if (it.alpha <= 0.02) continue;
      live.push(it);
    }
    // Collision: higher priority first, then nearer; boxes in screen px
    live.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.depth - b.depth);
    const placed = [];
    let culled = 0;
    for (const it of live) {
      const x0 = it.anchor === 'center' ? it.sx - it.w / 2 : it.sx - 6;
      const y0 = it.sy - it.h / 2;
      const box = [x0, y0, x0 + it.w, y0 + it.h];
      let clash = false;
      for (const b of placed) if (box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]) { clash = true; break; }
      if (clash) { culled++; continue; }
      placed.push(box);
      it.vis = true;
    }
    // Writes: only what changed
    for (const it of this.items) {
      const op = it.vis ? +it.alpha.toFixed(2) : 0;
      if (op !== it.op) { it.el.style.opacity = String(op); it.op = op; }
      if (!it.vis) continue;
      const x = this.subpixel ? +it.sx.toFixed(2) : Math.round(it.sx);
      const y = this.subpixel ? +it.sy.toFixed(2) : Math.round(it.sy);
      if (x !== it.x || y !== it.y) { it.el.style.transform = `translate3d(${x}px, ${y}px, 0)`; it.x = x; it.y = y; }
    }
    this.stats = { visible: placed.length, culled, occluded, ms: performance.now() - t0 };
  }

  /** Nearest visible marker within r px of (x, y) */
  pick(x, y, r = 18) {
    let best = null, bd = r * r;
    for (const it of this.items) {
      if (!it.vis || !it.pickable) continue;
      const d = (it.sx - x) ** 2 + (it.sy - y) ** 2;
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
}
