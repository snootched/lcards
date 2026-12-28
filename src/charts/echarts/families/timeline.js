/**
 * Timelines (rangeBar): one row per source, one bar per state run, coloured as
 * Home Assistant's history timeline colours states, with the state written on
 * the bar where it fits. A custom series draws the rectangles. Pure.
 *
 * @module charts/echarts/families/timeline
 */

import { textBasics, legendOption, legendRoom, tooltipBox, animationOption, palette, seriesColor } from '../style.js';
import { tooltipHeader } from '../tooltip.js';
import { buildTimelineSeries, defaultTimelineContext, formatRunDuration, dayNameOf } from '../../chart-timeline.js';
import { escapeHtml, createLabelFormatter, createTooltipTemplate } from '../../chart-format.js';
import { tooltipTimeFormatter, useAmPm } from '../../chart-time-labels.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { timeAxisLevels, SYNC_GROUP_LABEL_WIDTH } from './cartesian.js';

/** Bar height as a share of its row. */
const BAR_HEIGHT = 0.7;

/**
 * Draw one run: a rectangle clipped to the plot, the state text inside it when
 * there is room (ECharts calls this for every bar).
 * @param {any} params - ECharts renderItem params (coordSys: the plot rect)
 * @param {any} api - ECharts renderItem api
 */
function renderRun(params, api) {
  const row = api.value(0);
  const [x0, y] = api.coord([api.value(1), row]);
  const [x1] = api.coord([api.value(2), row]);
  const height = api.size([0, 1])[1] * BAR_HEIGHT;
  const plot = params.coordSys;
  const left = Math.max(x0, plot.x);
  const right = Math.min(x1, plot.x + plot.width);
  if (right <= left) return null;
  const item = params.context?.items?.[params.dataIndex];
  if (!item) return null;
  return {
    type: 'rect',
    shape: { x: left, y: y - height / 2, width: right - left, height },
    style: { fill: item.fill, stroke: item.fill, lineWidth: item.strokeWidth, opacity: item.opacity },
    ...(item.showLabel && right - left > 24 && {
      textContent: {
        type: 'text',
        style: {
          text: item.text,
          fill: item.textColor,
          font: item.font,
          width: right - left - 8,
          overflow: 'truncate',
          ellipsis: ''
        }
      },
      textConfig: { position: 'inside' }
    })
  };
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildTimeline(ctx) {
  const { config, style, series, points, axis, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  // (a daily forecast's cells are calendar days: on a wall-clock axis the times are already Home Assistant's
  // own, read as UTC, so a day starts at a whole UTC day there, and is named by its UTC date)
  const timelineCtx = ctx.timeline ?? defaultTimelineContext();
  const rows = buildTimelineSeries({ series, points, ctx: ctx.wallClock ? { ...timelineCtx, dayStart: (/** @type {number} */ t) => Math.floor(t / 86400000) * 86400000, dayName: timelineCtx.dayName ?? ((/** @type {number} */ t) => dayNameOf(t, true)) } : timelineCtx });
  // group_rows (default): sources with the same name share a row
  const rowNames = style.timeline?.group_rows === false
    ? rows.map((r) => r.name)
    : [...new Set(rows.map((r) => r.name))];
  const rowOf = (/** @type {string} */ name, /** @type {number} */ index) => (style.timeline?.group_rows === false ? index : rowNames.indexOf(name));
  const showLabels = style.timeline?.show_labels !== false;
  const labelFont = `${Number(style.data_labels?.font_size ?? Math.max(9, text.fontSize - 2))}px ${text.fontFamily}`;
  const opacity = Number(style.fill?.opacity ?? 1);
  const strokeWidth = Number(style.stroke?.width ?? 0);
  const valueTimeZone = ctx.wallClock ? 'UTC' : ctx.timeZone;
  const time = ctx.wallClock ? tooltipTimeFormatter(hass, ctx.span) : (/** @type {number} */ v) => new Date(v).toLocaleString(hass?.locale?.language || undefined);
  const xLabelFormat = style.formatters?.xaxis_label ? createLabelFormatter(style.formatters.xaxis_label, 'xaxis', hass, valueTimeZone) : null;
  const synced = !!config.sync_group;
  const template = style.formatters?.tooltip ? createTooltipTemplate(style.formatters.tooltip, hass, valueTimeZone) : null;

  const colors = palette(ctx, rows.length);
  /** Each series' runs with what the bars and tooltips show (ECharts keeps only `value` of a data item). */
  const seriesItems = [];
  const echartsSeries = rows.map((row, index) => {
    const items = row.runs.map((run) => {
      // a state without a colour (no Home Assistant theme variable) takes the series colour
      const fill = run.color || seriesColor(ctx, colors, index);
      return {
        value: [rowOf(row.name, index), run.start, run.end],
        fill,
        opacity,
        strokeWidth,
        state: run.state,
        text: run.label,
        showLabel: showLabels,
        textColor: ColorUtils.contrastColor(fill),
        font: labelFont
      };
    });
    seriesItems[index] = items;
    return {
      id: `s${index}`,
      name: row.name,
      type: 'custom',
      renderItem: (/** @type {any} */ params, /** @type {any} */ api) => renderRun({ ...params, context: { items } }, api),
      encode: { x: [1, 2], y: 0 },
      clip: true,
      emphasis: { disabled: true },
      data: items.map((item) => ({ value: item.value })),
      animationDelay: anim.seriesDelay(index)
    };
  });

  const tooltip = {
    ...tooltipBox(ctx),
    trigger: 'item',
    formatter: (/** @type {any} */ p) => {
      const item = seriesItems[p.seriesIndex]?.[p.dataIndex];
      if (!item) return '';
      const [, start, end] = item.value;
      const name = p.seriesName ?? '';
      if (template) return template({ x: start, y: item.text, seriesName: name });
      return tooltipHeader(name)
        + `<div style="display:flex;align-items:center;gap:8px"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${escapeHtml(item.fill)}"></span>${escapeHtml(item.text)}</div>`
        + `<div>${escapeHtml(time(start))} - ${escapeHtml(time(end))}</div>`
        + `<div style="opacity:0.8">${escapeHtml(formatRunDuration(end - start))}</div>`;
    }
  };

  const legend = legendOption(ctx, [], false);
  legend.show = false;
  const room = legendRoom(ctx, legend);
  const amPm = useAmPm(hass);
  const xColor = color(style.colors?.axis?.x, text.axisColor);
  const yColor = color(style.colors?.axis?.y, text.axisColor);
  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    useUTC: ctx.wallClock,
    grid: {
      left: synced ? Number(style.yaxis?.labels?.width ?? SYNC_GROUP_LABEL_WIDTH) + 8 : 8,
      right: 16,
      top: 8 + (room.top ?? 0),
      bottom: 8 + (synced && (style.xaxis?.labels?.show ?? true) ? text.fontSize + 12 : 0),
      ...(synced ? { outerBoundsMode: 'none' } : { outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' })
    },
    legend,
    tooltip,
    xAxis: {
      type: 'time',
      ...(axis.min !== undefined && { min: axis.min }),
      ...(axis.max !== undefined && { max: axis.max }),
      axisLabel: {
        show: style.xaxis?.labels?.show ?? true,
        color: xColor,
        fontFamily: text.fontFamily,
        fontSize: text.fontSize,
        hideOverlap: true,
        formatter: xLabelFormat ?? timeAxisLevels(amPm)
      },
      axisLine: { show: style.xaxis?.border?.show ?? false, lineStyle: { color: text.gridColor } },
      axisTick: { show: style.xaxis?.ticks?.show ?? false },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, type: [4, 4], opacity: 0.5 } },
      // the hover time for a sync_group (the tooltip is per bar)
      axisPointer: { show: true, type: 'line', triggerTooltip: false, label: { show: false }, lineStyle: { color: text.axisColor, type: [4, 4] } }
    },
    yAxis: {
      type: 'category',
      data: rowNames,
      inverse: true,
      axisLabel: {
        show: style.yaxis?.labels?.show ?? true,
        color: yColor,
        fontFamily: text.fontFamily,
        fontSize: text.fontSize,
        ...(synced && { width: Number(style.yaxis?.labels?.width ?? SYNC_GROUP_LABEL_WIDTH), overflow: 'truncate' })
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false }
    },
    series: echartsSeries
  };
}
