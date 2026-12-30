/**
 * group_by: bucket time-series points into fixed intervals. Pure; imports only
 * the duration parser.
 *
 * Scalar functions: avg, min, max, first, last, sum, median, delta (last - first
 * within the bucket), diff (bucket's last minus the previous bucket's last, for
 * cumulative counters).
 * Array functions (for range-style charts):
 *   minmax -> [min, max]                    rangeArea
 *   box    -> [min, q1, median, q3, max]    boxPlot
 *   ohlc   -> [first, max, min, last]       candlestick
 *
 * @module charts/chart-group-by
 */

import { parseDuration } from './chart-span.js';

export const ARRAY_FUNCS = new Set(['minmax', 'box', 'ohlc']);

/**
 * Quantile with linear interpolation on a sorted array.
 * @param {number[]} sorted
 * @param {number} q - 0..1
 * @returns {number}
 */
function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/**
 * Reduce one bucket's values (in time order).
 * @param {string} func
 * @param {number[]} values
 * @param {number|null} previousLast - Last value of the previous bucket (for diff)
 * @returns {number|number[]}
 */
function reduce(func, values, previousLast) {
  const first = values[0];
  const last = values[values.length - 1];
  switch (func) {
    case 'min': return Math.min(...values);
    case 'max': return Math.max(...values);
    case 'first': return first;
    case 'last': return last;
    case 'sum': return values.reduce((a, b) => a + b, 0);
    case 'median': return quantile([...values].sort((a, b) => a - b), 0.5);
    case 'delta': return last - first;
    case 'diff': return previousLast === null ? 0 : last - previousLast;
    case 'minmax': return [Math.min(...values), Math.max(...values)];
    case 'box': {
      const sorted = [...values].sort((a, b) => a - b);
      return [sorted[0], quantile(sorted, 0.25), quantile(sorted, 0.5), quantile(sorted, 0.75), sorted[sorted.length - 1]];
    }
    case 'ohlc': return [first, Math.max(...values), Math.min(...values), last];
    case 'avg':
    default:
      return values.reduce((a, b) => a + b, 0) / values.length;
  }
}

/**
 * Value used for an empty bucket.
 * @param {string} func
 * @param {'null'|'last'|'zero'} fill
 * @param {number|null} lastValue - Last raw value seen so far
 * @returns {number|number[]|null}
 */
function emptyValue(func, fill, lastValue) {
  if (fill === 'zero') {
    if (func === 'minmax') return [0, 0];
    if (func === 'box') return [0, 0, 0, 0, 0];
    if (func === 'ohlc') return [0, 0, 0, 0];
    return 0;
  }
  if (fill === 'last' && lastValue !== null) {
    if (func === 'delta' || func === 'diff' || func === 'sum') return 0;
    if (func === 'minmax') return [lastValue, lastValue];
    if (func === 'box') return [lastValue, lastValue, lastValue, lastValue, lastValue];
    if (func === 'ohlc') return [lastValue, lastValue, lastValue, lastValue];
    return lastValue;
  }
  return null;
}

/**
 * The average over a bucket whose own value is not one number (a box, a candle): each value counts for as long
 * as it was held, since history has a point per change.
 * @param {Array<{t: number, v: number}>} points - the bucket's @param {number|null} before - the value it starts with
 * @param {number} start @param {number} end
 * @returns {{avg: number, held: number}} held: for how long (ms) the average speaks
 */
function held(points, before, start, end) {
  const list = before === null ? points : [{ t: start, v: before }, ...points];
  let sum = 0, time = 0;
  for (let i = 0; i < list.length; i++) {
    const ms = Math.max(0, (list[i + 1]?.t ?? Math.max(end, list[i].t)) - list[i].t);
    sum += list[i].v * ms;
    time += ms;
  }
  return time ? { avg: sum / time, held: time } : { avg: list[list.length - 1].v, held: 1 };
}

/**
 * Bucket points into fixed intervals: on the clock for an hour or less (and whole hours under a day), else from the window start.
 *
 * Buckets run from `window.start` up to (not past) `window.end` and never into
 * the future (`now`). Each output point is stamped with its bucket start.
 * Points before the window seed the "last value" used by fill: 'last'.
 *
 * @param {Array<{t: number, v: number}>} points - Sorted by t
 * @param {{func?: string, duration: string|number, fill?: 'null'|'last'|'zero'}} groupBy
 * @param {{start: number, end: number}} window
 * @param {number} [now=Date.now()]
 * @returns {Array<{t: number, v: number|number[]|null}>}
 */
export function groupBy(points, groupBy, window, now = Date.now()) {
  const func = groupBy?.func ?? 'avg';
  const fill = groupBy?.fill ?? 'last';
  const size = parseDuration(groupBy?.duration);
  if (!size || size <= 0 || !Array.isArray(points)) return points ?? [];

  const limit = Math.min(window.end, now);
  const out = [];
  let index = 0;
  let lastValue = null;
  let previousLast = null;

  // Values before the window only seed fill/diff.
  while (index < points.length && points[index].t < window.start) {
    lastValue = points[index].v;
    index++;
  }
  previousLast = lastValue;

  // buckets of an hour or less (or whole hours under a day) start on the clock: hourly at :00,
  // 15 minutes at :00, :15, ... (from the window's start they fell on odd minutes)
  const HOUR = 3_600_000;
  const onClock = (size <= HOUR && HOUR % size === 0) || (size % HOUR === 0 && size < 24 * HOUR);
  const first = onClock ? Math.floor(window.start / size) * size : window.start;
  for (let bucketStart = first; bucketStart < limit; bucketStart += size) {
    const bucketEnd = bucketStart + size;
    const values = [], from = index;
    while (index < points.length && points[index].t < bucketEnd) {
      values.push(points[index].v);
      index++;
    }

    if (values.length) {
      out.push({ t: bucketStart, v: reduce(func, values, previousLast), ...(func === 'box' || func === 'ohlc' ? held(points.slice(from, index), lastValue, bucketStart, Math.min(bucketEnd, limit)) : {}) });
      lastValue = values[values.length - 1];
      previousLast = lastValue;
    } else {
      out.push({ t: bucketStart, v: emptyValue(func, fill, lastValue) });
    }
  }

  return out;
}
