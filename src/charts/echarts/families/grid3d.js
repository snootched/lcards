/**
 * What the 3D charts (bar3D, surface, scatter3D) share: the hour-by-day grid the
 * skyline and the surface draw, their row and hour names, and the 3D scene
 * (grid3D box, camera, light, axis look). style.grid3d.rows picks the rows: each
 * day of the window, or the days of the week averaged over the window (a punch
 * card); style.grid3d.rotate turns the scene slowly. Pure.
 *
 * @module charts/echarts/families/grid3d
 */

import { textBasics, aggregate, asArray } from '../style.js';
import { formatDate } from '../../chart-format.js';
import { zonedParts } from '../../chart-span.js';
import { useAmPm } from '../../chart-time-labels.js';
import { firstWeekdayIndex } from '../../../utils/ha-locale.js';
import { localNames } from './calendar.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';

const HOUR = 3_600_000;

/**
 * A row of the grid: a day (a time in it) or a day of the week (0 is Sunday).
 * @typedef {{time: number}|{weekday: number}} GridRow
 */

/**
 * Each series' values as [hour, row, value] cells on one set of rows. Rows are
 * the days the series have values on, oldest first, or with rows 'weekday' all
 * seven days of the week from weekStart, each hour combined over every week.
 * An hour's values combine by the series' func (average by default); an hour
 * without a reading, between a series' first and last, holds the value before it.
 * @param {Array<Array<{t: number, v: any}>|undefined>} pointsList
 * @param {string|undefined} timeZone - the browser's zone without one
 * @param {Array<string|undefined>} funcs - per series
 * @param {'day'|'weekday'} [rows]
 * @param {number} [weekStart] - 0 (Sunday) to 6
 * @returns {{cells: Array<Array<[number, number, number]>>, rows: GridRow[]}}
 */
export function hourGrid(pointsList, timeZone, funcs, rows = 'day', weekStart = 1) {
  const byWeekday = rows === 'weekday';
  /** @type {Map<string, number>} */
  const dayTimes = new Map();
  const buckets = pointsList.map(() => /** @type {Map<string, {row: string, hour: number, values: number[]}>} */ (new Map()));
  /** @param {number} t */
  const placeOf = (t) => {
    const parts = timeZone ? zonedParts(t, timeZone) : (() => {
      const d = new Date(t);
      return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), weekday: d.getDay() };
    })();
    const day = `${parts.year}-${parts.month}-${parts.day}`;
    const row = byWeekday ? String((parts.weekday - weekStart + 7) % 7) : day;
    if (!byWeekday && !(t >= /** @type {number} */ (dayTimes.get(row) ?? Infinity))) dayTimes.set(row, t);
    // slot: the calendar hour (one per hour of every day, also by weekday)
    return { row, hour: parts.hour, key: `${row}|${parts.hour}`, slot: `${day}|${parts.hour}` };
  };
  pointsList.forEach((points, i) => {
    const valid = (points ?? []).filter((p) => typeof p.v === 'number' && Number.isFinite(p.v)).sort((a, b) => a.t - b.t);
    // a source with no numbers (an area's switches, an entity with no history) adds nothing
    if (!valid.length) return;
    /** @type {Set<string>} */
    const read = new Set();
    /** @param {number} t @param {number} v */
    const add = (t, v) => {
      const { row, hour, key, slot } = placeOf(t);
      const bucket = buckets[i].get(key) ?? { row, hour, values: [] };
      bucket.values.push(v);
      buckets[i].set(key, bucket);
      return slot;
    };
    for (const p of valid) read.add(add(p.t, p.v));
    // a sensor reports on change: an hour without a reading kept the value before it
    // (from the first reading to the last)
    let next = 0;
    let value = valid[0].v;
    for (let t = valid[0].t; t <= valid[valid.length - 1].t; t += HOUR) {
      while (next < valid.length && valid[next].t <= t) value = valid[next++].v;
      if (!read.has(placeOf(t).slot)) read.add(add(t, value));
    }
  });
  const rowKeys = byWeekday
    ? ['0', '1', '2', '3', '4', '5', '6']
    : [...dayTimes.keys()].sort((a, b) => /** @type {number} */ (dayTimes.get(a)) - /** @type {number} */ (dayTimes.get(b)));
  const index = new Map(rowKeys.map((k, i) => [k, i]));
  const cells = buckets.map((map, i) => {
    /** @type {Array<[number, number, number]>} */
    const out = [];
    for (const bucket of map.values()) {
      const value = aggregate(bucket.values, funcs[i]);
      if (value !== null) out.push([bucket.hour, /** @type {number} */ (index.get(bucket.row)), value]);
    }
    return out;
  });
  return {
    cells,
    rows: rowKeys.map((k) => (byWeekday ? { weekday: (Number(k) + weekStart) % 7 } : { time: /** @type {number} */ (dayTimes.get(k)) }))
  };
}

/**
 * Cells on every hour of every row, in row order then hour (the order a surface
 * and a stack need), with `empty` where a series has no value.
 * @template E
 * @param {Array<[number, number, number]>} cells
 * @param {number} rowCount
 * @param {E} empty
 * @returns {Array<[number, number, number|E]>}
 */
export function fullGrid(cells, rowCount, empty) {
  const values = new Map(cells.map(([h, r, v]) => [r * 24 + h, v]));
  /** @type {Array<[number, number, number|E]>} */
  const out = [];
  for (let r = 0; r < rowCount; r++) {
    for (let h = 0; h < 24; h++) out.push([h, r, values.get(r * 24 + h) ?? empty]);
  }
  return out;
}

/**
 * Hour and row names in Home Assistant's language and clock.
 * @param {any} hass
 * @param {string|undefined} timeZone
 * @param {GridRow[]} rows
 */
export function gridNames(hass, timeZone, rows) {
  const amPm = useAmPm(hass);
  const weekdays = localNames(hass, 'weekday');
  const hour = (/** @type {number} */ h) => (amPm ? `${h % 12 || 12}${h < 12 ? 'a' : 'p'}` : String(h).padStart(2, '0'));
  return {
    hour,
    /** An hour on its own in a tooltip: 14:00, 2p */
    hourTitle: (/** @type {number} */ h) => `${hour(h)}${amPm ? '' : ':00'}`,
    row: (/** @type {number} */ r) => {
      const row = rows[r];
      if (!row) return '';
      return 'weekday' in row ? weekdays[row.weekday] : formatDate(row.time, 'ddd D', hass, timeZone);
    }
  };
}

/** The grid's rows setting and the first day of the week. */
export function gridRows(/** @type {import('../style.js').BuildContext} */ ctx) {
  return {
    rows: /** @type {'day'|'weekday'} */ (ctx.style.grid3d?.rows === 'weekday' ? 'weekday' : 'day'),
    weekStart: firstWeekdayIndex(ctx.hass)
  };
}

/** style.grid3d.camera_distance: 1 is the usual one, 2 twice as far @param {any} value */
const cameraDistance = (value) => (Number(value) > 0 ? Math.max(0.2, Math.min(4, Number(value))) : 1);

/**
 * The 3D scene: the box, the camera, the light, and the axis look.
 * @param {import('../style.js').BuildContext} ctx
 * @param {{width?: number, depth?: number, height?: number}} [box]
 */
export function scene3d(ctx, box = {}) {
  const near = cameraDistance(ctx.style.grid3d?.camera_distance);
  const text = textBasics(ctx);
  return {
    axisText: { color: text.axisColor, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 2) },
    axisName: { color: text.axisColor, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1) },
    axisLine: { lineStyle: { color: text.gridColor, opacity: 0.6 } },
    grid3D: {
      boxWidth: box.width ?? 200,
      boxDepth: box.depth ?? 100,
      boxHeight: box.height ?? 70,
      axisPointer: { show: false },
      splitLine: { lineStyle: { color: text.gridColor, opacity: 0.25 } },
      axisTick: { show: false },
      viewControl: {
        alpha: 28,
        beta: 35,
        distance: 260 * near,
        // (the box hangs low in the picture: a near camera looks at its foot, so the front corner stays in)
        ...(near < 1 && { center: [0, -25, 0] }),
        autoRotate: ctx.style.grid3d?.rotate === true && !ctx.reducedMotion,
        autoRotateSpeed: 6,
        damping: 0.85,
        // set straight away: an eased camera ignores the mouse while it moves
        animation: false
      },
      light: { main: { intensity: 1.1, shadow: false, alpha: 40, beta: 30 }, ambient: { intensity: 0.45 } }
    }
  };
}

/**
 * The colour ramp low to high: `style.grid3d.colors`, else blue, the series colour, red.
 * @param {import('../style.js').BuildContext} ctx
 * @param {string} base
 */
export function heatRamp(ctx, base) {
  const own = asArray(ctx.style.grid3d?.colors);
  if (own?.length) return (own.length > 1 ? own : [own[0], own[0]]).map((c) => ctx.color(c, base));
  return [ctx.color('var(--lcars-blue, #9999FF)'), base, ctx.color('var(--lcars-red, #CC6666)')];
}

/**
 * How solid a series is: its own opacity, else style.fill.opacity (1 when unset).
 * @param {import('../style.js').BuildContext} ctx
 * @param {Record<string, any>|undefined} s
 * @returns {number|undefined} undefined when solid
 */
export function opacityOf(ctx, s) {
  const value = s?.opacity ?? ctx.style.fill?.opacity;
  return value === undefined || value === null || Number(value) >= 1 ? undefined : Number(value);
}

/**
 * A colour along a ramp of evenly spaced stops.
 * @param {string[]} stops - concrete colours
 * @param {number} f - 0 (first stop) to 1 (last)
 * @returns {string}
 */
export function rampColor(stops, f) {
  if (stops.length < 2) return stops[0];
  const at = Math.max(0, Math.min(1, Number.isFinite(f) ? f : 1)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(at));
  return ColorUtils.mix(stops[i + 1], stops[i], at - i);
}
