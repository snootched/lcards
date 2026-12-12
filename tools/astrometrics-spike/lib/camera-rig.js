/**
 * Spike: camera keys (target, yaw, tilt, distance, fov) as plain numbers, so
 * anime.js can tween them (fly-to) and a pointer can drag them (orbit).
 * The camera is derived from the keys every frame; nothing else moves it.
 */
import { animate, utils } from 'animejs';

export const DEFAULT_KEYS = { tx: 0, ty: 0, tz: 0, yaw: 20, tilt: 35, distance: 260, fov: 40 };

export class CameraRig {
  /** @param {import('three').PerspectiveCamera} camera @param {() => void} onChange */
  constructor(camera, onChange) {
    this.camera = camera;
    this.keys = { ...DEFAULT_KEYS };
    this.onChange = onChange;
    this.limits = { tiltMin: 2, tiltMax: 89.9, distMin: 5, distMax: 2000 };
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** @type {any} */
    this.tween = null;
  }

  apply() {
    const k = this.keys;
    const t = (k.tilt * Math.PI) / 180, y = (k.yaw * Math.PI) / 180;
    this.camera.position.set(
      k.tx + k.distance * Math.cos(t) * Math.sin(y),
      k.ty + k.distance * Math.sin(t),
      k.tz + k.distance * Math.cos(t) * Math.cos(y)
    );
    this.camera.fov = k.fov;
    this.camera.near = Math.max(0.05, k.distance / 1000);
    this.camera.far = k.distance * 50 + 5000;
    this.camera.lookAt(k.tx, k.ty, k.tz);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  /** Fly to keys (partial). Shortest way round in yaw; reduced motion jumps. */
  flyTo(to, { duration = 1600, ease = 'inOutCubic' } = {}) {
    this.tween = null;
    const target = { ...to };
    if (target.yaw !== undefined) {
      let d = ((target.yaw - this.keys.yaw) % 360 + 540) % 360 - 180;
      target.yaw = this.keys.yaw + d;
    }
    if (this.reducedMotion || duration <= 0) {
      utils.set(this.keys, target);
      this.onChange();
      return Promise.resolve();
    }
    // Not on anime.js's own loop: the card's frame seeks it (see step), so
    // every drawn frame has fresh keys (requesting a frame from inside
    // anime's tick drew only every other vsync: 29 fps)
    this.tween = animate(this.keys, { ...target, duration, ease, autoplay: false });
    this.tweenStart = performance.now();
    this.tweenDur = duration;
    this.onChange();
    return new Promise((res) => { this.tweenDone = res; });
  }

  /** Advance the fly-to; true while it still runs (request another frame) */
  step(now) {
    if (!this.tween || this.tween.paused === undefined) return false;
    const t = Math.min(this.tweenDur, now - this.tweenStart);
    this.tween.seek(t);
    if (t >= this.tweenDur) { this.tween = null; this.tweenDone?.(); return false; }
    return true;
  }

  /** Drag to orbit, wheel and pinch to zoom */
  attach(el) {
    const pts = new Map();
    let pinch0 = 0, dist0 = 0;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
      this.tween = null;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = this.keys.distance; }
    });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) {
        this.keys.yaw -= dx * 0.3;
        this.keys.tilt = Math.min(this.limits.tiltMax, Math.max(this.limits.tiltMin, this.keys.tilt + dy * 0.3));
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.keys.distance = Math.min(this.limits.distMax, Math.max(this.limits.distMin, dist0 * pinch0 / Math.max(1, d)));
      }
      this.onChange();
    });
    const up = (e) => pts.delete(e.pointerId);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.keys.distance = Math.min(this.limits.distMax, Math.max(this.limits.distMin, this.keys.distance * Math.exp(e.deltaY * 0.001)));
      this.onChange();
    }, { passive: false });
  }
}
