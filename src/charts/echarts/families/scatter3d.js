/**
 * 3D scatter (chart_type: scatter3D): the first three sources as the x, y and z
 * axes, one dot for every moment over the window, so values that move together
 * show as a shape (temperature against humidity against power). A fourth source
 * colours the dots by its value, low to high; without one the dots fade from
 * the oldest to the newest. Drawn with echarts-gl (WebGL). Pure.
 *
 * @module charts/echarts/families/scatter3d
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption, markerSymbol } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue, formatDate } from '../../chart-format.js';
import { useAmPm } from '../../chart-time-labels.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { scene3d, heatRamp, opacityOf, rampColor } from './grid3d.js';

/**
 * The sources on one set of moments: at every time any of them has a value,
 * each one's latest value so far. Moments before every source has a value are
 * left out.
 * @param {Array<Array<{t: number, v: any}>|undefined>} pointsList
 * @returns {Array<{t: number, values: number[]}>}
 */
export function pairedValues(pointsList) {
  const lists = pointsList.map((points) => (points ?? []).filter((p) => typeof p.v === 'number' && Number.isFinite(p.v)).sort((a, b) => a.t - b.t));
  const times = [...new Set(lists.flatMap((points) => points.map((p) => p.t)))].sort((a, b) => a - b);
  const next = lists.map(() => 0);
  /** @type {Array<number|null>} */
  const latest = lists.map(() => null);
  const out = [];
  for (const t of times) {
    lists.forEach((points, i) => {
      while (next[i] < points.length && points[next[i]].t <= t) latest[i] = points[next[i]++].v;
    });
    if (latest.every((v) => v !== null)) out.push({ t, values: /** @type {number[]} */ ([...latest]) });
  }
  return out;
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildScatter3D(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const axes = series.slice(0, 3);
  const shade = series[3];
  const used = series.slice(0, shade ? 4 : 3);
  const rows = axes.length === 3 ? pairedValues(used.map((_, i) => points[i])) : [];
  const base = seriesColor(ctx, palette(ctx, 1), 0);
  const scene = scene3d(ctx, { width: 100, depth: 100, height: 100 });
  const decimals = style.yaxis?.decimals ?? null;
  const format = (/** @type {number} */ v, /** @type {number} */ i) => formatValue(hass, v, { decimals: used[i]?.float_precision ?? decimals, unit: used[i]?.unit });
  const when = (/** @type {number} */ t) => formatDate(t, useAmPm(hass) ? 'MMM D h:mm A' : 'MMM D HH:mm', hass, ctx.timeZone);
  const times = rows.map((r) => r.t);
  const shades = shade ? rows.map((r) => r.values[3]) : times;
  const low = shades.length ? Math.min(...shades) : 0;
  const high = shades.length ? Math.max(...shades) : 1;
  // a fourth source shades by its value (blue, the colour, red); else oldest dark, newest full.
  // Each dot is coloured here: echarts-gl's scatter3D keeps no fourth dimension for a visualMap
  const stops = shade ? heatRamp(ctx, base) : [ColorUtils.darken(base, 0.6), base];
  const dotColor = (/** @type {number} */ v) => rampColor(stops, high > low ? (v - low) / (high - low) : 1);
  const opacity = opacityOf(ctx, series[0]);
  const axisName = (/** @type {Record<string, any>|undefined} */ s) => (s ? (s.unit ? `${s.name ?? ''} (${s.unit})` : s.name ?? '') : '');
  const axis = (/** @type {number} */ i) => ({
    type: 'value',
    name: axisName(axes[i]),
    nameTextStyle: scene.axisName,
    scale: true,
    axisLabel: { ...scene.axisText, formatter: (/** @type {number} */ v) => formatValue(hass, v, { decimals: 0 }) },
    axisLine: scene.axisLine
  });

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      // not on click: a tap's click finds no 2D element under it (the 3D scene is
      // drawn in WebGL) and would hide the tooltip the touch just showed
      triggerOn: 'mousemove',
      formatter: (/** @type {any} */ p) => {
        const row = rows[p.dataIndex];
        if (!row) return '';
        return tooltipHeader(when(row.t)) + row.values.map((v, i) => tooltipRow('', used[i]?.name, format(v, i))).join('');
      }
    },
    xAxis3D: axis(0),
    yAxis3D: axis(1),
    zAxis3D: axis(2),
    grid3D: scene.grid3D,
    series: [{
      id: 's0',
      name: axes[0]?.name ?? '',
      type: 'scatter3D',
      symbol: markerSymbol(style.markers?.shape),
      symbolSize: Math.max(1, Math.min(40, Number(style.markers?.size) || 6)),
      data: rows.map((r, i) => ({ value: [r.values[0], r.values[1], r.values[2]], itemStyle: { color: dotColor(shades[i]) } })),
      ...(opacity !== undefined && { itemStyle: { opacity } }),
      emphasis: { itemStyle: { color: text.foreground } },
      animationDurationUpdate: 0
    }]
  };
}
