/**
 * Skyline (chart_type: bar3D): a 3D block of bars, hour of the day across, day
 * back into the scene, each bar as tall as that hour's value (averaged unless
 * the source's group_by.func says sum, max, min or last) and shaded low to high.
 * One source; graph_span sets how many days. Drag to turn it; style.bar3d.rotate
 * turns it slowly by itself. Drawn with echarts-gl (WebGL). Pure.
 *
 * @module charts/echarts/families/bar3d
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption, aggregate } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue, formatDate } from '../../chart-format.js';
import { zonedParts } from '../../chart-span.js';
import { useAmPm } from '../../chart-time-labels.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';

/**
 * A series' values as [hour, day, value] cells (day 0 is the oldest day).
 * @param {Array<{t: number, v: any}>} points
 * @param {string|undefined} timeZone
 * @param {string|undefined} func
 * @returns {{cells: Array<[number, number, number]>, days: number[]}} days: a time in each day, oldest first
 */
export function hourByDay(points, timeZone, func) {
  /** @type {Map<string, {day: number, hour: number, values: number[]}>} */
  const buckets = new Map();
  /** @type {Map<string, number>} */
  const dayTimes = new Map();
  for (const p of points) {
    if (typeof p.v !== 'number' || !Number.isFinite(p.v)) continue;
    const parts = timeZone ? zonedParts(p.t, timeZone) : (() => { const d = new Date(p.t); return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours() }; })();
    const dayKey = `${parts.year}-${parts.month}-${parts.day}`;
    if (!dayTimes.has(dayKey)) dayTimes.set(dayKey, p.t);
    const key = `${dayKey}|${parts.hour}`;
    const bucket = buckets.get(key) ?? { day: 0, hour: parts.hour, values: [] };
    bucket.values.push(p.v);
    buckets.set(key, bucket);
  }
  const dayKeys = [...dayTimes.keys()].sort((a, b) => /** @type {number} */ (dayTimes.get(a)) - /** @type {number} */ (dayTimes.get(b)));
  const index = new Map(dayKeys.map((k, i) => [k, i]));
  /** @type {Array<[number, number, number]>} */
  const cells = [];
  for (const [key, bucket] of buckets) {
    const value = aggregate(bucket.values, func);
    if (value === null) continue;
    cells.push([bucket.hour, /** @type {number} */ (index.get(key.split('|')[0])), value]);
  }
  return { cells, days: dayKeys.map((k) => /** @type {number} */ (dayTimes.get(k))) };
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildBar3D(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const s = series[0] ?? {};
  const base = seriesColor(ctx, palette(ctx, 1), 0);
  const zone = ctx.timeZone && ctx.timeZone !== 'UTC' ? ctx.timeZone : undefined;
  const { cells, days } = hourByDay(points[0] ?? [], zone, s.group_by?.func);
  const values = cells.map((c) => c[2]);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const amPm = useAmPm(hass);
  const hourName = (/** @type {number} */ h) => (amPm ? `${h % 12 || 12}${h < 12 ? 'a' : 'p'}` : String(h).padStart(2, '0'));
  const dayName = (/** @type {number} */ t) => formatDate(t, 'ddd D', hass, zone);
  const decimals = s.float_precision ?? style.yaxis?.decimals ?? null;
  const axisText = { color: text.axisColor, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 2) };
  const axisLine = { lineStyle: { color: text.gridColor, opacity: 0.6 } };
  const hot = color('var(--lcars-red, #CC6666)');
  const cool = color('var(--lcars-blue, #9999FF)');

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      formatter: (/** @type {any} */ p) => {
        const [hour, day, value] = p.value ?? [];
        return tooltipHeader(`${dayName(days[day] ?? Date.now())} ${hourName(hour)}${amPm ? '' : ':00'}`)
          + tooltipRow('', s.name, formatValue(hass, value, { decimals, unit: s.unit }));
      }
    },
    visualMap: {
      type: 'continuous',
      show: false,
      min,
      max: max > min ? max : min + 1,
      inRange: { color: [cool, base, hot] }
    },
    xAxis3D: { type: 'category', name: '', data: Array.from({ length: 24 }, (_, h) => hourName(h)), axisLabel: { ...axisText, interval: 2 }, axisLine },
    yAxis3D: { type: 'category', name: '', data: days.map(dayName), axisLabel: axisText, axisLine },
    zAxis3D: { type: 'value', name: '', scale: true, axisLabel: { ...axisText, formatter: (/** @type {number} */ v) => formatValue(hass, v, { decimals: 0 }) }, axisLine },
    grid3D: {
      boxWidth: 200,
      boxDepth: Math.max(40, Math.min(160, days.length * 14)),
      boxHeight: 70,
      axisPointer: { show: false },
      splitLine: { lineStyle: { color: text.gridColor, opacity: 0.25 } },
      axisTick: { show: false },
      viewControl: {
        alpha: 28,
        beta: 35,
        distance: 260,
        autoRotate: style.bar3d?.rotate === true && !ctx.reducedMotion,
        autoRotateSpeed: 6,
        damping: 0.85
      },
      light: { main: { intensity: 1.1, shadow: false, alpha: 40, beta: 30 }, ambient: { intensity: 0.45 } }
    },
    series: [{
      id: 's0',
      name: s.name ?? '',
      type: 'bar3D',
      shading: 'lambert',
      bevelSize: 0.3,
      barSize: Math.max(2, Math.min(9, 180 / 24 * 0.75)),
      data: cells.map((c) => ({ value: c })),
      emphasis: { label: { show: false }, itemStyle: { color: text.foreground } },
      animationDurationUpdate: 0
    }]
  };
}
