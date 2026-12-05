/**
 * Theme river (chart_type: themeRiver): every source as a band flowing along
 * the time axis, the bands stacked around a middle line, each as thick as its
 * value. Shows how a whole is made up over time (where the power went today).
 * Group the sources over the same buckets so their points line up. Pure.
 *
 * @module charts/echarts/families/theme-river
 */

import { textBasics, palette, seriesColor, legendOption, legendRoom, tooltipBox, animationOption } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { tooltipTimeFormatter, useAmPm } from '../../chart-time-labels.js';
import { timeAxisLevels } from './cartesian.js';

/**
 * Rows [time, value, name] on one shared set of times: every source's times,
 * each source carrying its last value forward (0 before its first).
 * @param {Array<{name?: string}>} series
 * @param {Array<Array<{t: number, v: any}>|undefined>} points
 * @param {number} [end] - the window's end: each band runs on to it with its latest value
 *   (grouped bands would otherwise stop at the last whole bucket, short of now)
 * @returns {Array<[number, number, string]>}
 */
export function riverRows(series, points, end) {
  const times = [...new Set(points.flatMap((list) => (list ?? []).map((p) => p.t)))].sort((a, b) => a - b);
  if (Number.isFinite(end) && times.length && /** @type {number} */ (end) > times[times.length - 1]) times.push(/** @type {number} */ (end));
  /** @type {Array<[number, number, string]>} */
  const rows = [];
  series.forEach((s, i) => {
    const list = (points[i] ?? []).filter((p) => typeof p.v === 'number' && Number.isFinite(p.v));
    let k = 0;
    let last = 0;
    for (const t of times) {
      while (k < list.length && list[k].t <= t) last = Math.max(0, list[k++].v);
      rows.push([t, last, s.name ?? '']);
    }
  });
  return rows;
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildThemeRiver(ctx) {
  const { style, series, points, hass, color, axis } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const colors = palette(ctx, series.length);
  const legend = legendOption(ctx, series.map((s) => s.name), true);
  const room = legendRoom(ctx, legend);
  const decimals = style.yaxis?.decimals ?? null;
  const time = ctx.wallClock ? tooltipTimeFormatter(hass, ctx.span) : (/** @type {number} */ v) => new Date(v).toLocaleString(hass?.locale?.language || undefined);

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    useUTC: ctx.wallClock,
    color: series.map((_, i) => seriesColor(ctx, colors, i)),
    legend,
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: text.axisColor, type: [4, 4] } },
      formatter: (/** @type {any} */ params) => {
        const list = Array.isArray(params) ? params : [params];
        if (!list.length) return '';
        const t = list[0].value?.[0];
        return tooltipHeader(typeof t === 'number' ? time(t) : '')
          + list.map((p) => tooltipRow(p.marker, p.value?.[2], formatValue(hass, p.value?.[1], { decimals, unit: series.find((s) => s.name === p.value?.[2])?.unit }))).join('');
      }
    },
    singleAxis: {
      type: 'time',
      top: 8 + (room.top ?? 0),
      bottom: 28 + (room.bottom ?? 0),
      left: 16,
      right: 16,
      ...(axis.min !== undefined && { min: axis.min }),
      ...(axis.max !== undefined && { max: axis.max }),
      axisLabel: { color: text.axisColor, fontFamily: text.fontFamily, fontSize: text.fontSize, hideOverlap: true, formatter: timeAxisLevels(useAmPm(hass)) },
      axisLine: { lineStyle: { color: text.gridColor } },
      axisTick: { show: false },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, type: [4, 4], opacity: 0.5 } },
      axisPointer: { show: true, label: { show: false } }
    },
    series: [{
      id: 's0',
      name: 'lcards-theme-river',
      type: 'themeRiver',
      boundaryGap: ['8%', '8%'],
      label: { show: false },
      emphasis: { focus: 'series' },
      itemStyle: { opacity: Number(style.fill?.opacity ?? 0.85) },
      data: riverRows(series, points, axis.max)
    }]
  };
}
