/**
 * Sphere layers, the pure part (no three.js, no DOM): the layer list as the
 * material reads it, which frame a playing layer shows, how the layers share
 * the material's slots, and the page's texture budget.
 *
 * A layer is one or more equirectangular pictures wrapped round a sphere over
 * its `image`, blended in list order, first at the bottom. One picture (`src`)
 * stays still; several (`frames`) play as a loop, crossfading from one to the
 * next.
 *
 * Tests: tests/core/astro-layers.test.js.
 *
 * @module core/astrometrics/layers/layer-list
 */
import { LAYER_BLENDS, layerIds, catalogueLayerId } from '../names.js';
import { layerTime } from './frames.js';

/** Layer slots of one material (with the base map: nine of the sixteen texture units WebGL 2 promises) */
export const SLOTS = 8;
/** Default time on each picture of a loop, ms */
export const DEFAULT_INTERVAL = 400;
/** Default fade from one picture to the next, ms */
export const DEFAULT_CROSSFADE = 800;
/** A hidden layer gives its pictures back after this long, ms */
export const RELEASE_AFTER = 60_000;
/** The widest a layer picture is kept, and the width a loop falls back to when it would not fit */
export const FULL_WIDTH = 2048;
export const SMALL_WIDTH = 1024;
/** The page's texture budget, bytes of computed texture size (the spike: 24 pictures at 2048 wide) */
export const BUDGET_BYTES = 256 * 1024 * 1024;

/**
 * @typedef {Object} LayerDef
 * @property {string} id
 * @property {string[]} frames - picture sources, one for a still layer; none for a catalogue layer
 * @property {string | null} layer - a catalogue layer id: its pictures come from the weather layer service
 * @property {'clock' | 'latest' | number} time - a catalogue layer's frame: at the scene date, the newest, or a fixed time (ms)
 * @property {number} interval - ms on each picture of a loop
 * @property {number} crossfade - ms from one picture to the next (at most `interval` in a loop)
 * @property {number | null} opacity - 0..1 as configured; null: a catalogue layer's own default
 * @property {boolean} visible - as configured
 * @property {number} blend - index in LAYER_BLENDS
 * @property {boolean} lit - darkens on the night side with the body (`lighting: sun`)
 */

/** @param {any} v @param {number} d @returns {number} */
const number = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/**
 * A sphere's `layers` as the layer set reads them. An entry with no picture is left out
 * (its id still counts, so the others keep theirs).
 * @param {any} list
 * @returns {LayerDef[]}
 */
export function normalizeLayers(list) {
  if (!Array.isArray(list)) return [];
  const ids = layerIds(list);
  /** @type {LayerDef[]} */
  const out = [];
  const seen = new Set();
  list.forEach((l, i) => {
    if (!l || typeof l !== 'object') return;
    const frames = (Array.isArray(l.frames) ? l.frames : [l.src]).filter((s) => typeof s === 'string' && s !== '');
    // (a picture of the user's own wins over a catalogue layer named beside it)
    const layer = frames.length ? null : catalogueLayerId(l.layer) || null;
    const id = /** @type {string} */ (ids[i]);
    // (of two with one id, the first: a live key names one layer)
    if ((!frames.length && !layer) || seen.has(id)) return;
    seen.add(id);
    const interval = Math.max(50, number(l.interval, DEFAULT_INTERVAL));
    const fade = Math.max(0, number(l.crossfade, DEFAULT_CROSSFADE));
    out.push({
      id,
      frames,
      layer,
      time: layerTime(l.time),
      interval,
      crossfade: frames.length > 1 ? Math.min(fade, interval) : fade,
      opacity: layer && typeof l.opacity !== 'number' ? null : Math.min(1, Math.max(0, number(l.opacity, 1))),
      // (a visible that follows something and has no value yet is hidden: a hidden layer loads nothing)
      visible: l.visible === undefined || l.visible === true,
      blend: Math.max(0, LAYER_BLENDS.indexOf(l.blend)),
      lit: l.lit === true
    });
  });
  return out;
}

/**
 * Where a loop is at a time: the picture it shows, the one it fades to and how far.
 * It rests on each picture, then fades to the next over the last `crossfade` ms of the step.
 * @param {number} count - pictures in the loop
 * @param {number} interval @param {number} crossfade @param {number} elapsed - ms the loop has played
 * @returns {{ from: number, to: number, mix: number }}
 */
export function loopAt(count, interval, crossfade, elapsed) {
  if (count < 2) return { from: 0, to: 0, mix: 0 };
  const step = Math.floor(Math.max(0, elapsed) / interval);
  const from = step % count;
  const into = Math.max(0, elapsed) - step * interval;
  const fade = Math.min(crossfade, interval);
  const mix = fade > 0 ? Math.min(1, Math.max(0, (into - (interval - fade)) / fade)) : 0;
  return { from, to: (from + 1) % count, mix };
}

/**
 * What one layer asks of the material this frame.
 * @typedef {Object} LayerDraw
 * @property {number} weight - opacity times how visible it is, 0..1
 * @property {number} blend
 * @property {number} from - the picture shown @property {number} to - the one it fades to @property {number} mix - how far, 0..1
 */

/**
 * @typedef {Object} SlotUse
 * @property {number} layer - index in the draws @property {number} frame - which picture
 * @property {number} weight @property {number} blend
 */

/**
 * The layers shared out over the slots, bottom first. A layer in a crossfade takes two
 * slots (the picture it leaves, then the one it reaches); when the slots run out, the
 * lowest crossfading layers cut to their new picture. With `capacity` at least the
 * number of layers nothing is ever dropped.
 * The two weights of a crossfade are chosen so that blending them in turn gives the
 * same as blending the mixed picture once (exact for normal blending).
 * @param {LayerDraw[]} draws - in list order
 * @param {number} capacity - slots in all (SLOTS times the passes)
 * @returns {SlotUse[]}
 */
export function assignSlots(draws, capacity) {
  const shown = draws.map((d, layer) => ({ d, layer })).filter(({ d }) => d.weight > 0);
  const fading = (/** @type {LayerDraw} */ d) => d.mix > 0 && d.mix < 1 && d.from !== d.to;
  let need = shown.reduce((n, { d }) => n + (fading(d) ? 2 : 1), 0);
  /** @type {Set<number>} layers that cut */
  const cut = new Set();
  for (const { d, layer } of shown) {
    if (need <= capacity) break;
    if (fading(d)) { cut.add(layer); need--; }
  }
  /** @type {SlotUse[]} */
  const out = [];
  for (const { d, layer } of shown) {
    if (out.length >= capacity) break;
    if (!fading(d) || cut.has(layer)) {
      out.push({ layer, frame: d.mix >= 0.5 || cut.has(layer) ? d.to : d.from, weight: d.weight, blend: d.blend });
      continue;
    }
    const second = d.weight * d.mix;
    const first = second >= 1 ? 0 : (d.weight * (1 - d.mix)) / (1 - second);
    out.push({ layer, frame: d.from, weight: first, blend: d.blend });
    out.push({ layer, frame: d.to, weight: second, blend: d.blend });
  }
  return out;
}

/**
 * A texture's size on the GPU, bytes: four bytes a pixel, a third more with mipmaps.
 * @param {number} width @param {number} height @param {boolean} [mipmaps]
 */
export function textureBytes(width, height, mipmaps = true) {
  return Math.floor(width * height * 4 * (mipmaps ? 4 / 3 : 1));
}

/**
 * The width a layer's pictures load at: full, or small when its loop would not fit
 * in what the budget has left beside the pictures that are in use.
 * @param {number} count - pictures the layer keeps @param {number} inUse - bytes other layers hold in use
 * @param {number} [limit]
 */
export function loadWidth(count, inUse, limit = BUDGET_BYTES) {
  return count * textureBytes(FULL_WIDTH, FULL_WIDTH / 2) <= limit - inUse ? FULL_WIDTH : SMALL_WIDTH;
}

/** The widest a picture is ever loaded (a picture of a box, on a map) */
export const DETAIL_WIDTH = 4096;

/**
 * The width a picture of a box loads at where its detail shows (a map): its own
 * width when the pictures the layer keeps fit in what the budget has left, else `width`.
 * @param {number} width - what `loadWidth()` gave @param {number[] | null | undefined} size - the picture's own [width, height]
 * @param {number} count @param {number} inUse @param {number} [limit]
 */
export function detailWidth(width, size, count, inUse, limit = BUDGET_BYTES) {
  const own = Math.min(DETAIL_WIDTH, Math.floor(Number(size?.[0]) || 0));
  if (!(own > width) || width < FULL_WIDTH) return width;
  const height = Math.max(1, Math.round(own * ((Number(size?.[1]) || own / 2) / (Number(size?.[0]) || own))));
  return count * textureBytes(own, height) <= limit - inUse ? own : width;
}

/** The globe as a box in uv: corner, then 1 / size */
export const WHOLE_BOX = Object.freeze([0, 0, 1, 1]);

/**
 * Where a picture of a box lies on a body whose uv runs from 180 west and the south
 * pole: the box's corner in uv, then 1 / its size, as the layer shader reads it.
 * @param {any} extent - [west, south, east, north] in degrees; anything else is the globe
 * @returns {readonly number[]}
 */
export function boxUv(extent) {
  if (!Array.isArray(extent) || extent.length !== 4 || !extent.every((n) => typeof n === 'number' && Number.isFinite(n))) return WHOLE_BOX;
  const [west, south, east, north] = extent;
  if (!(east > west && north > south) || west < -180 || east > 180 || south < -90 || north > 90) return WHOLE_BOX;
  return [(west + 180) / 360, (south + 90) / 180, 360 / (east - west), 180 / (north - south)];
}

/**
 * One budget for every layer picture on the page: when the total passes the limit,
 * the pictures least recently used that nothing is showing are let go first.
 */
export class TextureBudget {
  /** @param {number} [limit] - bytes */
  constructor(limit = BUDGET_BYTES) {
    this.limit = limit;
    /** @type {Map<object, { bytes: number, used: number, inUse: boolean, release: () => void }>} */
    this._items = new Map();
    this._clock = 0;
  }

  /** Bytes held in all */
  get bytes() {
    let n = 0;
    for (const it of this._items.values()) n += it.bytes;
    return n;
  }

  /** Bytes held by pictures in use (shown, or part of a playing loop) */
  get inUse() {
    let n = 0;
    for (const it of this._items.values()) if (it.inUse) n += it.bytes;
    return n;
  }

  /**
   * A picture now on the GPU. `release` frees it and tells its layer; it is called when
   * the budget lets the picture go, never from remove().
   * @param {object} key @param {number} bytes @param {() => void} release @param {boolean} [inUse]
   */
  add(key, bytes, release, inUse = true) {
    this._items.set(key, { bytes, used: ++this._clock, inUse, release });
    this._trim();
  }

  /** @param {object} key @param {boolean} inUse */
  use(key, inUse) {
    const it = this._items.get(key);
    if (!it) return;
    it.inUse = inUse;
    if (inUse) it.used = ++this._clock;
    else this._trim();
  }

  /** The picture was freed by its owner @param {object} key */
  remove(key) {
    this._items.delete(key);
  }

  /** Let go of the least recently used pictures nothing shows, until the total fits */
  _trim() {
    let total = this.bytes;
    if (total <= this.limit) return;
    const idle = [...this._items.entries()].filter(([, it]) => !it.inUse).sort((a, b) => a[1].used - b[1].used);
    for (const [key, it] of idle) {
      if (total <= this.limit) break;
      this._items.delete(key);
      total -= it.bytes;
      it.release();
    }
  }
}
