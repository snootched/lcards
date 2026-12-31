/**
 * Heatmap: one row per source, one cell per value along the time axis, the
 * cell's shade of the row colour set by the value (low faint, high full).
 * Drawn as rectangles (a custom series) so the x axis stays a real time axis
 * that zooms and syncs like the others. Pure.
 *
 * @module charts/echarts/families/heatmap
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption, legendOption, legendRoom } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue, createLabelFormatter } from '../../chart-format.js';
import { tooltipTimeFormatter, useAmPm } from '../../chart-time-labels.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { timeAxisLevels, SYNC_GROUP_LABEL_WIDTH } from './cartesian.js';
import { forecastEnds } from '../forecast-ends.js';

/**
 * The usual gap between a series' times: the width of its cells.
 * @param {number[]} times
 */
function cellWidth(times) {
  const gaps = [];
  for (let i = 1; i < times.length; i++) gaps.push(times[i] - times[i - 1]);
  if (!gaps.length) return 3_600_000;
  gaps.sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)] || 3_600_000;
}

/**
 * @param {any} params - ECharts renderItem params
 * @param {any} api - ECharts renderItem api
 */
function renderCell(params, api) {
  const item = params.context?.items?.[params.dataIndex];
  if (!item) return null;
  const [x0, y] = api.coord([item.start, item.row]);
  const [x1] = api.coord([item.end, item.row]);
  const height = api.size([0, 1])[1];
  const plot = params.coordSys;
  const left = Math.max(x0, plot.x);
  const right = Math.min(x1, plot.x + plot.width);
  if (right <= left) return null;
  return {
    type: 'rect',
    // a 1 px gap between cells wide enough to keep one
    shape: { x: left, y: y - height / 2 + 1, width: Math.max(0.5, right - left - (right - left > 6 ? 1 : 0)), height: Math.max(1, height - 2) },
    style: { fill: item.fill },
    ...(item.label && right - left > 24 && {
      textContent: { type: 'text', style: { text: item.label, fill: item.textColor, font: item.font, width: right - left - 4, overflow: 'truncate', ellipsis: '' } },
      textConfig: { position: 'inside' }
    })
  };
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildHeatmap(ctx) {
  const { config, style, series, points, axis, hass, color } = ctx;
  const text = textBasics(ctx);
  const colors = palette(ctx, series.length);
  const anim = animationOption(ctx);
  const decimals = style.yaxis?.decimals ?? null;
  const showLabels = style.data_labels?.show ?? false;
  const font = `${Number(style.data_labels?.font_size ?? Math.max(9, text.fontSize - 2))}px ${text.fontFamily}`;
  const synced = !!config.sync_group;
  const time = ctx.wallClock ? tooltipTimeFormatter(hass, ctx.span) : (/** @type {number} */ v) => new Date(v).toLocaleString(hass?.locale?.language || undefined);

  /** @type {Array<Array<any>>} */
  const seriesItems = [];
  /** Each row's lowest to highest value, written at its right end (every row has its own scale) */
  const rowRanges = [];
  // one scale for every row (style.heatmap.same_scale): rows of one unit are compared with each other
  const every = style.heatmap?.same_scale === true ? points.flatMap((list) => (list ?? []).map((p) => p.v)).filter((v) => typeof v === 'number' && Number.isFinite(v)) : null;
  const low = every?.length ? every.reduce((a, b) => Math.min(a, b)) : null;
  const high = every?.length ? every.reduce((a, b) => Math.max(a, b)) : null;
  const echartsSeries = series.map((s, index) => {
    const list = (points[index] ?? []).filter((p) => typeof p.v === 'number' && Number.isFinite(p.v));
    const width = cellWidth(list.map((p) => p.t));
    const base = seriesColor(ctx, colors, index);
    // each row on its own scale unless they share one: rows are often different units
    const values = list.map((p) => p.v);
    const min = values.length ? Math.min(...values) : 0;
    const range = (values.length ? Math.max(...values) : 0) - min;
    rowRanges[index] = values.length
      // (a dash between two numbers reads as a minus beside one below zero, and rows on one scale mix both)
      ? `${formatValue(hass, min, { decimals: s.float_precision ?? decimals })}${every || min < 0 ? ' TO ' : '–'}${formatValue(hass, min + range, { decimals: s.float_precision ?? decimals, unit: s.unit })}`
      : '';
    /** 0 (lowest in the row) to 1 (highest); a row that never changes is drawn full */
    const from = low ?? min, over = high !== null ? high - from : range;
    const level = (/** @type {number} */ v) => (over > 0 ? (v - from) / over : 1);
    const items = list.map((p, i) => {
      const fill = ColorUtils.alpha(base, 0.15 + 0.85 * level(p.v));
      return {
        row: index,
        start: p.t,
        end: list[i + 1] ? Math.min(list[i + 1].t, p.t + width * 1.5) : p.t + width,
        value: p.v,
        fill,
        label: showLabels ? formatValue(hass, p.v, { decimals: s.float_precision ?? decimals }) : '',
        textColor: ColorUtils.contrastColor(ColorUtils.alpha(base, 1)),
        font
      };
    });
    seriesItems[index] = items;
    return {
      id: `s${index}`,
      name: s.name,
      type: 'custom',
      // the legend's swatch and the tooltip's marker take the row's own colour
      itemStyle: { color: seriesColor(ctx, colors, index) },
      renderItem: (/** @type {any} */ params, /** @type {any} */ api) => renderCell({ ...params, context: { items } }, api),
      encode: { x: [1, 2], y: 0 },
      clip: true,
      emphasis: { disabled: true },
      data: items.map((item) => ({ value: [item.row, item.start, item.end, item.value] })),
      animationDelay: anim.seriesDelay(index)
    };
  });

  const legend = legendOption(ctx, series.map((s) => s.name), false);
  const room = legendRoom(ctx, legend);
  const amPm = useAmPm(hass);
  // (said once, after the row that reaches farthest)
  const { ends } = forecastEnds(ctx);
  const last = seriesItems.reduce((most, items) => items.reduce((m, item) => Math.max(m, item.end), most), -Infinity);
  return {
    ...anim.option,
    ...(ends && Number.isFinite(last) ? { lcardsNotes: { color: color(style.colors?.axis?.y, text.axisColor), fontFamily: text.fontFamily, fontSize: text.fontSize, ends, last } } : {}),
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    useUTC: ctx.wallClock,
    legend,
    grid: {
      left: synced ? Number(style.yaxis?.labels?.width ?? SYNC_GROUP_LABEL_WIDTH) + 8 : 8,
      right: 16,
      top: 8 + (room.top ?? 0),
      bottom: 8 + (room.bottom ?? 0) + (synced && (style.xaxis?.labels?.show ?? true) ? text.fontSize + 12 : 0),
      ...(synced ? { outerBoundsMode: 'none' } : { outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' })
    },
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => {
        const item = seriesItems[p.seriesIndex]?.[p.dataIndex];
        const s = series[p.seriesIndex];
        if (!item || !s) return '';
        return tooltipHeader(time(item.start)) + tooltipRow(p.marker, s.name, formatValue(hass, item.value, { decimals: s.float_precision ?? decimals, unit: s.unit }));
      }
    },
    xAxis: {
      type: 'time',
      ...(axis.min !== undefined && { min: axis.min }),
      ...(axis.max !== undefined && { max: axis.max }),
      axisLabel: {
        show: style.xaxis?.labels?.show ?? true,
        color: color(style.colors?.axis?.x, text.axisColor),
        fontFamily: text.fontFamily,
        fontSize: text.fontSize,
        hideOverlap: true,
        formatter: style.formatters?.xaxis_label
          ? createLabelFormatter(style.formatters.xaxis_label, 'xaxis', hass, ctx.wallClock ? 'UTC' : ctx.timeZone)
          : timeAxisLevels(amPm)
      },
      axisLine: { show: style.xaxis?.border?.show ?? false, lineStyle: { color: text.gridColor } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisPointer: { show: true, type: 'line', triggerTooltip: false, label: { show: false }, lineStyle: { color: text.axisColor, type: [4, 4] } }
    },
    yAxis: [{
      type: 'category',
      data: series.map((s) => s.name),
      inverse: true,
      axisLabel: {
        show: style.yaxis?.labels?.show ?? true,
        color: color(style.colors?.axis?.y, text.axisColor),
        fontFamily: text.fontFamily,
        fontSize: text.fontSize,
        ...(synced && { margin: 4, width: Number(style.yaxis?.labels?.width ?? SYNC_GROUP_LABEL_WIDTH) + 4, overflow: 'truncate' })
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false }
    }, {
      // the row's own scale: lowest to highest
      type: 'category',
      position: 'right',
      data: rowRanges,
      inverse: true,
      // (a synced plot ends where the others end: its ranges have no room beside it and stand on its cells)
      ...(synced && { z: 5 }),
      axisLabel: {
        ...(synced && { inside: true, margin: 2, padding: [2, 4], backgroundColor: ColorUtils.alpha(color('var(--ha-card-background, var(--card-background-color, black))'), 0.7) }),
        show: style.yaxis?.labels?.show ?? true,
        color: color(style.colors?.axis?.y, text.axisColor),
        fontFamily: text.fontFamily,
        fontSize: Math.max(9, text.fontSize - 2)
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false }
    }],
    series: echartsSeries
  };
}
