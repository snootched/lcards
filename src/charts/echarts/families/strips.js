/**
 * The drawings of a cartesian chart that have no height to read: `blocks` (a value held for a
 * time, darker to brighter, written where it changes) and `arrows` (a direction in degrees,
 * drawn along the foot of the plot the way it blows). Custom series on the chart's own time
 * axis; neither takes part in the value axis. Pure.
 *
 * @module charts/echarts/families/strips
 */
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { formatValue } from '../../chart-format.js';

/** px under the plot that arrows stand in */
export const ARROW_ROOM = 16;
/** px a block is high at most: a strip at the foot of the plot, not a wall */
const BLOCK_HEIGHT = 36;
/** px between two arrows at least */
const ARROW_GAP = 22;
const HOUR = 3_600_000;
/** How many hours apart arrows can stand: they fall on the same hours whatever the chart's width */
const ARROW_HOURS = [1, 2, 3, 6, 12, 24, 48, 96, 168];
/** An arrow that points up, its middle at 0, 0 (half its length each way) */
const ARROW = [[0, -6], [4, 6], [0, 3.5], [-4, 6]];

/** States that are no value, and words for a thing at rest */
const NO_WORD = new Set(['', 'unknown', 'unavailable']);
const RESTING = new Set(['off', 'closed', 'idle', 'standby', 'not_home', 'locked', 'docked', 'none', 'clear', 'no']);

/**
 * Where blocks are brightest without a scale of their own: the next round number (1, 2, 5, 10,
 * 20 ...), so small steps of a low index do not look like large ones.
 * @param {number} value
 */
export function roundCeiling(value) {
  if (!(value > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find((n) => n * power >= value * (1 - 1e-9)) ?? 10) * power;
}

/**
 * A series' points as blocks: neighbours that read the same are one.
 * A word is a block too: brighter while it says that something is on, open or running.
 * @param {Array<{t: number, v: any}>} points
 * @param {(v: number) => string} text
 * @returns {Array<{start: number, end: number, value: number, text: string, level?: number}>}
 */
export function blocksOf(points, text) {
  /** @type {Array<{start: number, end: number, value: number, text: string, level?: number}>} */
  const out = [];
  let gap = HOUR;
  /** The run being held (none after a point with no value) @type {{start: number, end: number, value: number, text: string}|null} */
  let run = null;
  points.forEach((p, i) => {
    if (i) gap = p.t - points[i - 1].t;
    if (run) run.end = p.t;
    const word = typeof p.v === 'string' && !NO_WORD.has(p.v) ? p.v : null;
    if (word === null && (typeof p.v !== 'number' || !Number.isFinite(p.v))) { run = null; return; }
    const words = word === null ? text(p.v) : word.replace(/_/g, ' ').toUpperCase();
    if (run?.text === words) return;
    run = { start: p.t, end: p.t, value: word === null ? p.v : 0, text: words, ...(word !== null && { level: RESTING.has(word) ? 0 : 0.7 }) };
    out.push(run);
  });
  // (the last one holds: as long as the entry before it, for a forecast)
  const last = out[out.length - 1];
  if (last && last.end === last.start) last.end = last.start + gap;
  return out.filter((b) => b.end > b.start);
}

/**
 * @param {any} ctx - the chart's build context
 * @param {Object} args
 * @param {Record<string, any>} args.base - what every series of the chart has
 * @param {Array<{t: number, v: any}>} args.points
 * @param {string} args.color
 * @param {(v: number) => string|undefined} args.colorAt - a colour by value, when the source has one
 * @param {{min?: number, max?: number}} args.scale
 * @param {number|null} args.decimals
 * @param {{fontFamily: string, fontSize: number}} args.text
 */
export function blockSeries(ctx, { base, points, color, colorAt, scale, decimals, text }) {
  const blocks = blocksOf(points, (v) => formatValue(ctx.hass, v, { decimals }));
  const low = scale.min ?? 0;
  const high = scale.max ?? roundCeiling(Math.max(low, ...blocks.map((b) => b.value)));
  const font = `${Math.max(9, text.fontSize)}px ${text.fontFamily}`;
  const items = blocks.map((b) => {
    const level = b.level ?? Math.max(0, Math.min(1, high > low ? (b.value - low) / (high - low) : 1));
    const own = b.level === undefined ? colorAt(b.value) : undefined;
    return { ...b, fill: own ?? ColorUtils.alpha(color, 0.25 + 0.75 * level), ink: level > 0.55 || own ? ColorUtils.contrastColor(own ?? color) : ctx.color('var(--primary-text-color)', '#ffffff') };
  });
  return {
    ...base,
    type: 'custom',
    yAxisIndex: base.yAxisIndex ?? 0,
    // (over the nights and bands, which would dim the blocks' own shades)
    z: 4,
    clip: true,
    // (a y of its own with nothing in it: else the value axis takes these numbers in)
    encode: { x: [0, 2], y: 3, tooltip: 1 },
    data: items.map((b) => [b.start, b.value, b.end, NaN]),
    label: { show: false },
    renderItem: (/** @type {any} */ params, /** @type {any} */ api) => {
      const item = items[params.dataIndex];
      const plot = params.coordSys;
      if (!item) return null;
      const left = Math.max(plot.x, api.coord([item.start, 0])[0]);
      const right = Math.min(plot.x + plot.width, api.coord([item.end, 0])[0]);
      if (right <= left) return null;
      const width = right - left, height = Math.min(plot.height, BLOCK_HEIGHT);
      return {
        type: 'rect',
        shape: { x: left, y: plot.y + plot.height - height, width: Math.max(0.5, width - (width > 4 ? 1 : 0)), height },
        style: { fill: item.fill },
        ...(width >= item.text.length * text.fontSize * 0.5 + 8 && {
          textContent: { type: 'text', style: { text: item.text, fill: item.ink, font } },
          textConfig: { position: 'insideLeft', distance: 5 }
        })
      };
    }
  };
}

/**
 * The hours arrows stand at, and the way the wind (or whatever has a direction) goes at each.
 * @param {Array<{t: number, v: any}>} points - degrees it comes from, oldest first
 * @param {number} pxPerHour
 * @returns {Array<[number, number]>} time, degrees it goes to
 */
export function arrowsOf(points, pxPerHour) {
  const list = points.filter((p) => typeof p.v === 'number' && Number.isFinite(p.v));
  if (!list.length) return [];
  const step = (ARROW_HOURS.find((h) => h * pxPerHour >= ARROW_GAP) ?? 168) * HOUR;
  /** @type {Array<[number, number]>} */
  const out = [];
  let i = 0;
  for (let t = Math.ceil(list[0].t / step) * step; t <= list[list.length - 1].t; t += step) {
    while (i + 1 < list.length && list[i + 1].t <= t) i++;
    out.push([t, (list[i].v + 180) % 360]);
  }
  return out;
}

/**
 * @param {any} ctx
 * @param {{ base: Record<string, any>, points: Array<{t: number, v: any}>, color: string, plotWidth: number }} args
 */
export function arrowSeries(ctx, { base, points, color, plotWidth }) {
  const span = Number(ctx.axis?.max) - Number(ctx.axis?.min) || (points.length ? points[points.length - 1].t - points[0].t : HOUR);
  const arrows = arrowsOf(points, plotWidth / Math.max(1, span / HOUR));
  return {
    ...base,
    type: 'custom',
    yAxisIndex: base.yAxisIndex ?? 0,
    // (they stand under the plot)
    clip: false,
    silent: true,
    encode: { x: 0, y: 2 },
    tooltip: { show: false },
    label: { show: false },
    data: arrows.map(([t, to]) => [t, to, NaN]),
    renderItem: (/** @type {any} */ params, /** @type {any} */ api) => {
      const item = arrows[params.dataIndex];
      const plot = params.coordSys;
      if (!item) return null;
      const x = api.coord([item[0], 0])[0];
      if (x < plot.x || x > plot.x + plot.width) return null;
      return { type: 'polygon', shape: { points: ARROW }, x, y: plot.y + plot.height + ARROW_ROOM / 2, rotation: (-item[1] * Math.PI) / 180, style: { fill: color } };
    }
  };
}
