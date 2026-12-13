/**
 * The heart-monitor tracer's drawing (style.markers.tracer, 2026.12): a dot with
 * a fading tail that runs along a line's recent stretch, drawn on a small canvas
 * over the chart, not by ECharts.
 *
 * Why not ECharts' own `lines` effect: it repaints and blends its whole
 * chart-sized layer every frame for the tail, and a repeat beat needs a chart
 * update; measured on the laptop (headless, a run of 600 ms every 1.5 s) at
 * about 19% of the main thread, this layer at about 3%: each frame clears and
 * draws only the few pixels the dot and its tail cover, and a beat only runs
 * the dot again.
 *
 * Engine-neutral: it takes pixel paths (the card gets them from ChartHost).
 *
 * @module charts/chart-tracer
 */

/**
 * @typedef {Object} TracerPath
 * @property {Array<[number, number]>} pixels - the stretch, oldest to newest, in CSS px of the canvas
 * @property {string} color - the dot's colour (concrete)
 * @property {number} duration - one run, ms
 * @property {number} tail - the tail, as a share of the stretch (0 to 1)
 * @property {{x: number, y: number, width: number, height: number}|null} [clip] - the series' plot box
 */

/**
 * The distance along a path at each of its points (0 at the first).
 * @param {Array<[number, number]>} pixels
 * @returns {number[]}
 */
export function pathLengths(pixels) {
  const lengths = [0];
  for (let k = 1; k < pixels.length; k++) {
    lengths.push(lengths[k - 1] + Math.hypot(pixels[k][0] - pixels[k - 1][0], pixels[k][1] - pixels[k - 1][1]));
  }
  return lengths;
}

/**
 * The point at a distance along a path.
 * @param {Array<[number, number]>} pixels
 * @param {number[]} lengths - pathLengths(pixels)
 * @param {number} distance
 * @returns {[number, number]}
 */
export function pointAlong(pixels, lengths, distance) {
  if (!pixels.length) return [0, 0];
  if (distance <= 0) return pixels[0];
  const last = lengths.length - 1;
  if (distance >= lengths[last]) return pixels[last];
  let k = 1;
  while (k < last && lengths[k] < distance) k++;
  const span = lengths[k] - lengths[k - 1] || 1;
  const f = (distance - lengths[k - 1]) / span;
  return [pixels[k - 1][0] + f * (pixels[k][0] - pixels[k - 1][0]), pixels[k - 1][1] + f * (pixels[k][1] - pixels[k - 1][1])];
}

/** Steps the tail is drawn in. */
const TAIL_STEPS = 14;
/** The dot's radius, px. */
const DOT_RADIUS = 4;

/**
 * Runs tracers on a canvas laid over the chart. One run at a time: a new run
 * replaces the one in progress.
 */
export class TracerLayer {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    /** How many runs have started (tests read it). */
    this.runs = 0;
    /** @type {number|null} */
    this._frame = null;
    /** @type {Array<[number, number, number, number]>} the boxes drawn last frame, to clear */
    this._dirty = [];
  }

  /** Match the canvas to its box (CSS px) at the screen's pixel ratio. @private */
  _fit() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const ratio = globalThis.devicePixelRatio || 1;
    if (this.canvas.width !== Math.round(width * ratio) || this.canvas.height !== Math.round(height * ratio)) {
      this.canvas.width = Math.round(width * ratio);
      this.canvas.height = Math.round(height * ratio);
    }
    const g = this.canvas.getContext('2d');
    g?.setTransform(ratio, 0, 0, ratio, 0, 0);
    return g;
  }

  /**
   * Run the dot along each path once.
   * @param {TracerPath[]} paths
   */
  run(paths) {
    const usable = paths.filter((p) => p.pixels.length >= 2);
    if (!usable.length) return;
    this.stop();
    const g = this._fit();
    if (!g) return;
    this.runs++;
    const runs = usable.map((p) => ({ ...p, lengths: pathLengths(p.pixels) }));
    const longest = Math.max(...runs.map((r) => r.duration));
    const start = performance.now();
    const frame = (/** @type {number} */ now) => {
      this._clear(g);
      const elapsed = now - start;
      for (const r of runs) {
        const progress = Math.min(1, elapsed / r.duration);
        if (progress < 1) this._draw(g, r, progress);
      }
      this._frame = elapsed < longest ? requestAnimationFrame(frame) : null;
      if (this._frame === null) this._clear(g);
    };
    this._frame = requestAnimationFrame(frame);
  }

  /**
   * One frame of one path: the tail as segments growing brighter and wider to
   * the dot at the head.
   * @private
   * @param {CanvasRenderingContext2D} g
   * @param {TracerPath & {lengths: number[]}} r
   * @param {number} progress - 0 to 1
   */
  _draw(g, r, progress) {
    const total = r.lengths[r.lengths.length - 1];
    const head = progress * total;
    const from = Math.max(0, head - total * r.tail);
    g.save();
    if (r.clip) {
      g.beginPath();
      g.rect(r.clip.x, r.clip.y, r.clip.width, r.clip.height);
      g.clip();
    }
    g.strokeStyle = r.color;
    g.fillStyle = r.color;
    g.lineCap = 'round';
    let [px, py] = pointAlong(r.pixels, r.lengths, from);
    let minX = px, minY = py, maxX = px, maxY = py;
    if (head > from) {
      for (let s = 1; s <= TAIL_STEPS; s++) {
        const [x, y] = pointAlong(r.pixels, r.lengths, from + ((head - from) * s) / TAIL_STEPS);
        g.globalAlpha = (s / TAIL_STEPS) * 0.8;
        g.lineWidth = 1 + (s / TAIL_STEPS) * (DOT_RADIUS * 1.2);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(x, y);
        g.stroke();
        px = x; py = y;
        minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
    }
    const [hx, hy] = pointAlong(r.pixels, r.lengths, head);
    g.globalAlpha = 1;
    g.beginPath();
    g.arc(hx, hy, DOT_RADIUS, 0, Math.PI * 2);
    g.fill();
    g.restore();
    const pad = DOT_RADIUS + 4;
    this._dirty.push([Math.min(minX, hx) - pad, Math.min(minY, hy) - pad, Math.max(maxX, hx) - Math.min(minX, hx) + pad * 2, Math.max(maxY, hy) - Math.min(minY, hy) + pad * 2]);
  }

  /** Clear what the last frame drew. @private @param {CanvasRenderingContext2D} g */
  _clear(g) {
    for (const [x, y, w, h] of this._dirty) g.clearRect(x, y, w, h);
    this._dirty = [];
  }

  /** Stop the run in progress and clear it. */
  stop() {
    if (this._frame !== null) cancelAnimationFrame(this._frame);
    this._frame = null;
    const g = this.canvas.getContext('2d');
    if (g) this._clear(g);
  }

  /** Whether a run is in progress. */
  get running() {
    return this._frame !== null;
  }
}
