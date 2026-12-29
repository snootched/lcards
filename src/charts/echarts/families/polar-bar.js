/**
 * The 24-hour clock (chart_type: polarBar): bars around a dial, one per hour
 * of the day, midnight at the top, as long as that hour's value over the whole
 * window (averaged unless a source's group_by.func says sum, max, min or last).
 * Shows the daily pattern: when power is used, when it's warm. Several sources
 * stack. Hours are in Home Assistant's time zone. Pure.
 *
 * The wind rose (chart_variant: wind_rose): bars round a compass, one per
 * direction, as long as the share of the window the wind came from there,
 * each split into speed ranges. The first source is the direction (degrees,
 * 0 = north, clockwise), the second the speed.
 *
 * @module charts/echarts/families/polar-bar
 */

import { textBasics, palette, seriesColor, legendOption, tooltipBox, animationOption, aggregate, plotBox } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { zonedParts } from '../../chart-span.js';
import { useAmPm } from '../../chart-time-labels.js';
import { pairedValues } from './scatter3d.js';

/**
 * A series' values by hour of the day (0 to 23), aggregated.
 * @param {Array<{t: number, v: any}>} points
 * @param {string|undefined} timeZone
 * @param {string|undefined} func
 * @returns {Array<number|null>}
 */
export function hourOfDay(points, timeZone, func) {
  /** @type {number[][]} */
  const hours = Array.from({ length: 24 }, () => []);
  for (const p of points) {
    if (typeof p.v !== 'number' || !Number.isFinite(p.v)) continue;
    const hour = timeZone ? zonedParts(p.t, timeZone).hour : new Date(p.t).getHours();
    hours[hour].push(p.v);
  }
  return hours.map((values) => aggregate(values, func));
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildPolarBar(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const colors = palette(ctx, series.length);
  const zone = ctx.timeZone;
  const amPm = useAmPm(hass);
  const hourName = (/** @type {number} */ h) => (amPm ? `${h % 12 || 12}${h < 12 ? 'a' : 'p'}` : String(h).padStart(2, '0'));
  const legend = legendOption(ctx, series.map((s) => s.name), series.length > 1);
  const box = plotBox(ctx, legend);
  const radius = Math.max(20, Math.min(box.width, box.height) / 2 - 28);
  const decimals = style.yaxis?.decimals ?? null;

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    legend,
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (/** @type {any} */ params) => {
        const list = Array.isArray(params) ? params : [params];
        if (!list.length) return '';
        const hour = list[0].dataIndex;
        return tooltipHeader(`${hourName(hour)}${amPm ? '' : ':00'} - ${hourName((hour + 1) % 24)}${amPm ? '' : ':00'}`)
          + list.map((p) => tooltipRow(p.marker, series[p.seriesIndex]?.name, formatValue(hass, p.value, { decimals, unit: series[p.seriesIndex]?.unit }))).join('');
      }
    },
    polar: { center: [box.x + box.width / 2, box.y + box.height / 2], radius: [radius * 0.25, radius] },
    angleAxis: {
      type: 'category',
      data: Array.from({ length: 24 }, (_, h) => hourName(h)),
      startAngle: 90,
      clockwise: true,
      axisLine: { lineStyle: { color: text.gridColor } },
      axisTick: { show: false },
      axisLabel: { color: text.axisColor, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1), interval: 2 },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, opacity: 0.35 } }
    },
    radiusAxis: {
      type: 'value',
      // fit the values (a temperature sits far from 0); amounts that start at 0 keep it
      scale: true,
      // the rings' values: the scale doesn't start at 0, so say where it is
      axisLabel: {
        show: style.yaxis?.labels?.show ?? true,
        color: text.axisColor,
        fontFamily: text.fontFamily,
        fontSize: Math.max(9, text.fontSize - 2),
        formatter: (/** @type {number} */ v) => formatValue(hass, v, { decimals: style.yaxis?.decimals ?? null, unit: series[0]?.unit })
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, type: [4, 4], opacity: 0.5 } }
    },
    series: series.map((s, i) => ({
      id: `s${i}`,
      name: s.name,
      type: 'bar',
      coordinateSystem: 'polar',
      stack: series.length > 1 ? 'hours' : undefined,
      roundCap: series.length === 1,
      itemStyle: { color: seriesColor(ctx, colors, i), opacity: Number(s.opacity ?? style.fill?.opacity ?? 0.9) },
      data: hourOfDay(points[i] ?? [], zone, s.group_by?.func),
      animationDelay: anim.seriesDelay(i)
    }))
  };
}

/** Compass point names, 16 of them (Home Assistant's own, src/data/weather.ts); 8 take every other one. */
const COMPASS_16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
/** The 32-point names: the 16 and, between them, "by" points (NbE: north by east). */
const COMPASS_32 = ['N', 'NbE', 'NNE', 'NEbN', 'NE', 'NEbE', 'ENE', 'EbN', 'E', 'EbS', 'ESE', 'SEbE', 'SE', 'SEbS', 'SSE', 'SbE',
  'S', 'SbW', 'SSW', 'SWbS', 'SW', 'SWbW', 'WSW', 'WbS', 'W', 'WbN', 'WNW', 'NWbW', 'NW', 'NWbN', 'NNW', 'NbW'];

/** How many directions a wind rose has: 8, 16 (default) or 32. @param {any} value */
export const windDirections = (value) => ([8, 16, 32].includes(Number(value)) ? Number(value) : 16);

/** @param {number} directions @returns {string[]} */
export function compassNames(directions) {
  if (directions === 32) return COMPASS_32;
  if (directions === 8) return COMPASS_16.filter((_, i) => i % 2 === 0);
  return COMPASS_16;
}

/** A round step near `raw` (1, 2 or 5 times a power of ten). @param {number} raw */
function niceStep(raw) {
  if (!(raw > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

/**
 * The speed range edges: style.wind_rose.speeds (sorted, positive), else four
 * round edges that split the highest speed into five ranges.
 * @param {any} speeds
 * @param {number} highest
 * @returns {number[]}
 */
export function speedEdges(speeds, highest) {
  const own = (Array.isArray(speeds) ? speeds : []).map(Number).filter((v) => Number.isFinite(v) && v > 0);
  if (own.length) return [...new Set(own)].sort((a, b) => a - b);
  const step = niceStep(highest / 5);
  return [1, 2, 3, 4].map((n) => n * step);
}

/**
 * The wind rose's shares: each direction and speed range's part of the time
 * covered, weighted by time (a pair holds until the next one; the last until
 * `end`), so a sensor that reports more often in gusts does not count more.
 * @param {Array<{t: number, values: number[]}>} pairs - [direction in degrees, speed], by time
 * @param {{directions: number, edges: number[], calm?: number, end?: number}} options
 * @returns {{shares: number[][], calm: number, covered: number}} shares[direction][range] and calm as
 *   fractions of the covered time (together 1); covered in ms
 */
export function windRose(pairs, { directions, edges, calm, end }) {
  const ranges = edges.length + 1;
  const time = Array.from({ length: directions }, () => new Array(ranges).fill(0));
  let calmTime = 0;
  let covered = 0;
  const width = 360 / directions;
  const calmBelow = Number(calm);
  pairs.forEach((pair, i) => {
    const until = i + 1 < pairs.length ? pairs[i + 1].t : (end ?? pair.t);
    const held = Math.max(0, until - pair.t);
    if (!held) return;
    const [deg, speed] = pair.values;
    covered += held;
    if (Number.isFinite(calmBelow) && calmBelow > 0 && speed < calmBelow) {
      calmTime += held;
      return;
    }
    // north's direction is centred on 0: 359 and 1 both land in N
    const sector = Math.round((((deg % 360) + 360) % 360) / width) % directions;
    let range = edges.findIndex((edge) => speed < edge);
    if (range < 0) range = edges.length;
    time[sector][range] += held;
  });
  return {
    shares: time.map((row) => row.map((ms) => (covered ? ms / covered : 0))),
    calm: covered ? calmTime / covered : 0,
    covered
  };
}

/** The mark at the rose's rim: where the wind blows from at the cursor's time */
export const WIND_MARK_ID = 'lcards-wind-mark';

/**
 * How the mark stands for a bearing: turned to it (0 is north, clockwise), or folded away with none.
 * @param {number|null|undefined} bearing
 */
export function windMarkAt(bearing) {
  const shown = typeof bearing === 'number' && Number.isFinite(bearing);
  return { id: WIND_MARK_ID, rotation: shown ? (-bearing * Math.PI) / 180 : 0, scaleX: shown ? 1 : 0, scaleY: shown ? 1 : 0 };
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildWindRose(ctx) {
  const { config, style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const opts = style.wind_rose ?? {};
  const directions = windDirections(opts.directions);
  const names = compassNames(directions);
  const pairs = series.length >= 2 ? pairedValues([points[0], points[1]]) : [];
  const highest = pairs.reduce((max, p) => Math.max(max, p.values[1]), 0);
  const edges = speedEdges(opts.speeds, highest);
  const calm = Number(opts.calm);
  const hasCalm = Number.isFinite(calm) && calm > 0;
  // a live window ends now: the last pair holds until then
  const end = ctx.span ? Math.min(ctx.span.end, Date.now()) : undefined;
  const rose = windRose(pairs, { directions, edges, calm: hasCalm ? calm : undefined, end });
  const unit = series[1]?.unit;
  const num = (/** @type {number} */ v) => formatValue(hass, v, { decimals: null });
  const unitText = unit ? ` ${unit}` : '';
  const rangeNames = [...edges.map((edge, i) => `${num(i ? edges[i - 1] : (hasCalm ? calm : 0))}–${num(edge)}${unitText}`), `${num(edges[edges.length - 1])}+${unitText}`];
  const colors = palette(ctx, rangeNames.length);
  const legend = legendOption(ctx, rangeNames, true);
  const box = plotBox(ctx, legend);
  const radius = Math.max(20, Math.min(box.width, box.height) / 2 - 24);
  const inner = hasCalm ? radius * 0.22 : radius * 0.06;
  const percent = (/** @type {number} */ share) => `${formatValue(hass, share * 100, { decimals: share > 0 && share < 0.1 ? 1 : 0 })}%`;
  const center = [box.x + box.width / 2, box.y + box.height / 2];
  const opacity = Number(style.fill?.opacity ?? 0.9);

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    legend,
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (/** @type {any} */ params) => {
        const list = Array.isArray(params) ? params : [params];
        if (!list.length) return '';
        const sector = list[0].dataIndex;
        const total = rose.shares[sector]?.reduce((a, b) => a + b, 0) ?? 0;
        return tooltipHeader(`${names[sector]}  ${percent(total)}`)
          + list.filter((p) => p.value > 0).map((p) => tooltipRow(p.marker, rangeNames[p.seriesIndex], percent(p.value))).join('');
      }
    },
    polar: { center, radius: [inner, radius] },
    angleAxis: {
      type: 'category',
      data: names,
      // a category's bar sits between two ticks: start half a direction early so N is straight up
      startAngle: 90 + 180 / directions,
      clockwise: true,
      axisLine: { lineStyle: { color: text.gridColor } },
      axisTick: { show: false },
      axisLabel: { color: text.axisColor, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1), interval: directions === 32 ? 1 : 0 },
      splitLine: { show: false }
    },
    radiusAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        show: style.yaxis?.labels?.show ?? true,
        color: text.axisColor,
        fontFamily: text.fontFamily,
        fontSize: Math.max(9, text.fontSize - 2),
        // whole percent where the step is (ECharts picks round steps; 9.0% beside 12% read oddly);
        // the innermost ring sits on the calm text
        formatter: (/** @type {number} */ v) => `${formatValue(hass, v * 100, { decimals: Number.isInteger(Math.round(v * 1000) / 10) ? 0 : 1 })}%`,
        showMinLabel: false
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, type: [4, 4], opacity: 0.5 } }
    },
    graphic: [
      ...(config.cursor ? [{
        ...windMarkAt(ctx.cursorBearing),
        type: 'group',
        silent: true,
        z: 10,
        x: center[0],
        y: center[1],
        children: [{ type: 'polygon', shape: { points: [[-7, -radius - 4], [7, -radius - 4], [0, -radius + 11]] }, style: { fill: color(config.cursor.color, 'var(--lcars-orange, #FF9900)') } }]
      }] : []),
      ...(hasCalm
      ? [{
          type: 'text',
          id: 'lcards-calm',
          silent: true,
          x: center[0],
          y: center[1],
          style: {
            text: `Calm\n${percent(rose.calm)}`,
            fill: text.foreground,
            font: `${Math.max(9, text.fontSize - 1)}px ${text.fontFamily}`,
            align: 'center',
            verticalAlign: 'middle'
          }
        }]
      : [])
    ],
    series: rangeNames.map((name, r) => ({
      id: `s${r}`,
      name,
      type: 'bar',
      coordinateSystem: 'polar',
      stack: 'speeds',
      itemStyle: { color: colors[r % colors.length], opacity },
      data: rose.shares.map((row) => row[r]),
      animationDelay: anim.seriesDelay(r)
    }))
  };
}
