/**
 * Cartesian charts: line, area, column, bar (horizontal), scatter, and series
 * that mix them (a source's `type`). One x axis (time, category or numeric),
 * one or more y axes (config.yaxis). Pure: returns an ECharts option.
 *
 * @module charts/echarts/families/cartesian
 */

import {
  textBasics, palette, seriesColor, legendOption, legendRoom, tooltipBox, animationOption,
  markerSymbol, fillStyle, lineType, asArray, valuePieces
} from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { blockSeries, arrowSeries, ARROW_ROOM } from './strips.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { formatDate, formatValue, timeLabelFormat, createLabelFormatter, createTooltipTemplate } from '../../chart-format.js';
import { tooltipTimeFormatter, useAmPm } from '../../chart-time-labels.js';
import { hoursFromNowText } from '../../../core/templates/console-tokens.js';
import { forecastEnds } from '../forecast-ends.js';

/** px reserved for y-axis labels on charts in a sync_group, so their plots line up. */
export const SYNC_GROUP_LABEL_WIDTH = 60;

/**
 * ECharts time-axis label templates per tick level ({MMM} etc. come from the
 * chart's locale, built from Home Assistant's language).
 * @param {boolean} amPm
 */
export function timeAxisLevels(amPm) {
  const time = amPm ? '{h}:{mm} {A}' : '{HH}:{mm}';
  return {
    year: '{yyyy}',
    month: '{MMM}',
    day: '{d} {MMM}',
    hour: time,
    minute: time,
    second: amPm ? '{h}:{mm}:{ss} {A}' : '{HH}:{mm}:{ss}',
    millisecond: amPm ? '{h}:{mm}:{ss} {A}' : '{HH}:{mm}:{ss}'
  };
}

/** How far an end label stands from the line's end when the live point ripples there (its ring grows to about 15 px). */
const LIVE_LABEL_DISTANCE = 16;

/**
 * The drawing a series uses: its own `type`, else the chart's. Range, candle and
 * box charts draw every series their way (their values are arrays).
 * @param {string} chartType
 * @param {string|undefined} seriesType
 */
function drawType(chartType, seriesType) {
  if (chartType === 'rangeArea') return 'range';
  if (chartType === 'candlestick') return 'candle';
  if (chartType === 'boxPlot') return 'box';
  const type = seriesType ?? chartType;
  if (type === 'column' || type === 'bar') return 'bar';
  if (type === 'area') return 'area';
  if (type === 'scatter') return 'scatter';
  // (along a time axis: a horizontal bar chart has none)
  if ((type === 'blocks' || type === 'arrows') && chartType !== 'bar') return type;
  return 'line';
}

/** Drawings with no height to read: they take no part in the value axis. */
const STRIPS = new Set(['blocks', 'arrows']);

/**
 * style.stroke.curve / a series' curve, in ECharts line options.
 * @param {string} curve
 */
function curveOptions(curve) {
  switch (curve) {
    case 'straight': return { smooth: false };
    case 'stepline': return { smooth: false, step: 'end' };
    case 'monotoneCubic': return { smooth: true, smoothMonotone: 'x' };
    default: return { smooth: true };
  }
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildCartesian(ctx) {
  const { chartType, config, style, series, points, axis, hass, color } = ctx;
  const text = textBasics(ctx);
  const colors = palette(ctx, series.length);
  const anim = animationOption(ctx);
  const horizontal = chartType === 'bar';
  const xaxisType = config.xaxis_type ?? (horizontal ? 'category' : 'datetime');
  const valueTimeZone = ctx.wallClock ? 'UTC' : ctx.timeZone;

  // ---- x values ----------------------------------------------------------
  // A category axis lists every time any series has, formatted; values line up by index.
  const categories = xaxisType === 'category'
    ? [...new Set(points.flatMap((list) => (list ?? []).map((p) => p.t)))].sort((a, b) => a - b)
    : null;
  const categoryIndex = categories ? new Map(categories.map((t, i) => [t, i])) : null;
  const xLabelFormat = style.formatters?.xaxis_label
    ? createLabelFormatter(style.formatters.xaxis_label, 'xaxis', hass, valueTimeZone)
    : null;
  const categoryLabels = categories?.map((t) => (typeof t === 'number' && t > 1e11
    ? formatDate(t, timeLabelFormat(ctx.span), hass, valueTimeZone)
    : String(t)));

  /** @param {number} index */
  const seriesData = (index) => {
    const list = points[index] ?? [];
    if (categories && categoryIndex) {
      const values = new Array(categories.length).fill(null);
      for (const p of list) values[/** @type {number} */ (categoryIndex.get(p.t))] = typeof p.v === 'number' ? p.v : null;
      return values;
    }
    const kind = drawType(chartType, series[index]?.type);
    if (kind === 'candle') {
      // ohlc -> [first, max, min, last]; ECharts wants [open, close, lowest, highest]
      return list.filter((p) => Array.isArray(p.v) && p.v.length === 4).map((p) => [p.t, p.v[0], p.v[3], p.v[2], p.v[1]]);
    }
    if (kind === 'box') {
      // box -> [min, q1, median, q3, max], as ECharts wants it
      return list.filter((p) => Array.isArray(p.v) && p.v.length === 5).map((p) => [p.t, ...p.v]);
    }
    const snap = stackSnap(index);
    return list.map((p) => [snap(p.t), typeof p.v === 'number' ? p.v : null]);
  };
  /**
   * Stacked series stack by x value, so their points must share exact times; each
   * series' buckets start from its own load time, a few ms apart. Snap a stacked
   * series' times onto the first series in its stack (within half a bucket).
   * @param {number} index
   * @returns {(t: number) => number}
   */
  function stackSnap(index) {
    const name = series[index]?.stack;
    if (typeof name !== 'string' || !name || categories) return (t) => t;
    const first = series.findIndex((s) => s.stack === name);
    if (first === index) return (t) => t;
    const ref = (points[first] ?? []).map((p) => p.t);
    if (ref.length < 2) return (t) => t;
    const half = Math.max(0, Math.min(...ref.slice(1).map((t, i) => t - ref[i]))) / 2;
    return (t) => {
      let lo = 0;
      let hi = ref.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (ref[mid] < t) lo = mid + 1; else hi = mid;
      }
      const near = [ref[lo], ref[lo - 1]].filter((v) => v !== undefined).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0];
      return near !== undefined && Math.abs(near - t) < half ? near : t;
    };
  }
  /** rangeArea: [t, min] and [t, max - min] (stacked on the min). @param {number} index */
  const rangeData = (index) => {
    const list = points[index] ?? [];
    const pairs = list.map((p) => (Array.isArray(p.v) && p.v.length === 2 && p.v.every((n) => typeof n === 'number') ? p.v : null));
    return {
      low: list.map((p, i) => [p.t, pairs[i] ? pairs[i][0] : null]),
      span: list.map((p, i) => [p.t, pairs[i] ? pairs[i][1] - pairs[i][0] : null])
    };
  };

  // ---- y axes ------------------------------------------------------------
  const decimals = style.yaxis?.decimals ?? null;
  const yLabelTemplate = style.formatters?.yaxis_label ? createLabelFormatter(style.formatters.yaxis_label, 'yaxis', hass) : null;
  const axisConfigs = Array.isArray(config.yaxis) && config.yaxis.length ? config.yaxis : [{}];
  const firstAxisId = axisConfigs[0].id;
  const axisIndexOf = (/** @type {any} */ s) => {
    if (axisConfigs.length < 2) return 0;
    const index = axisConfigs.findIndex((a) => a.id === (s.yaxis_id ?? firstAxisId));
    return index < 0 ? 0 : index;
  };
  const gridColor = text.gridColor;
  const gridShow = style.grid?.show ?? true;
  const gridLine = {
    show: gridShow,
    lineStyle: { color: gridColor, type: lineType(style.grid?.stroke_dash_array ?? 4), opacity: style.grid?.opacity ?? 1, width: 1 }
  };
  const axisBorder = color(style.colors?.axis?.border, gridColor);
  const axisTicks = color(style.colors?.axis?.ticks, gridColor);
  const xColor = color(style.colors?.axis?.x, text.axisColor);
  const yColor = color(style.colors?.axis?.y, text.axisColor);
  const labelFont = { fontFamily: text.fontFamily, fontSize: text.fontSize };
  // bars and stacks start at zero (a stack measured from anywhere else misleads)
  const zeroBased = series.some((s) => drawType(chartType, s.type) === 'bar' || (typeof s.stack === 'string' && s.stack));
  const arrayValues = ['range', 'candle', 'box'].includes(drawType(chartType, undefined));
  const rowColors = asArray(style.grid?.row_colors)?.map((c) => color(c, c));
  const columnColors = asArray(style.grid?.column_colors)?.map((c) => color(c, c));
  const synced = !!config.sync_group;
  const arrowsShown = series.some((s) => drawType(chartType, s.type) === 'arrows');
  // a chart of blocks or arrows alone has no scale to write
  const stripsOnly = series.length > 0 && series.every((s) => STRIPS.has(drawType(chartType, s.type)));
  const sideCount = { left: 0, right: 0 };

  const numbered = ['candlestick', 'boxPlot'].includes(chartType) && style.data_labels?.show === true;
  /** An end of the scale, 15 % past the values and on a round number @param {{min: number, max: number}} v @param {-1|1} side */
  const roomy = (v, side) => {
    if (!Number.isFinite(v.min) || !Number.isFinite(v.max)) return side < 0 ? 0 : 1;
    const range = v.max - v.min || Math.abs(v.max) || 1, step = 10 ** Math.floor(Math.log10(range)) / 2;
    const past = side < 0 ? Math.floor((v.min - range * 0.15) / step) : Math.ceil((v.max + range * 0.15) / step);
    return Number((past * step).toPrecision(12));
  };
  const valueAxes = axisConfigs.map((axisConfig, index) => {
    const members = series.filter((s) => axisIndexOf(s) === index);
    const unit = axisConfigs.length > 1 && members.length && members.every((m) => m.unit === members[0].unit) ? members[0].unit : undefined;
    const axisDecimals = axisConfig.decimals ?? decimals;
    const side = axisConfig.opposite ? 'right' : 'left';
    const offset = sideCount[side]++ * (SYNC_GROUP_LABEL_WIDTH + 4);
    const logarithmic = axisConfig.logarithmic === true;
    return {
      type: logarithmic ? 'log' : 'value',
      ...(logarithmic && { logBase: 10 }),
      show: axisConfig.show ?? true,
      position: horizontal ? undefined : side,
      offset: horizontal ? 0 : offset,
      scale: !zeroBased && !logarithmic,
      // (room for the numbers over and under each candle or box, in whole steps of the scale)
      ...(numbered && !logarithmic && { min: (/** @type {{min: number, max: number}} */ v) => roomy(v, -1), max: (/** @type {{min: number, max: number}} */ v) => roomy(v, 1) }),
      ...(axisConfig.min !== undefined && { min: axisConfig.min }),
      ...(axisConfig.max !== undefined && { max: axisConfig.max }),
      ...(stripsOnly && !logarithmic && { min: 0, max: 1 }),
      axisLabel: {
        show: !stripsOnly && (style.yaxis?.labels?.show ?? true),
        color: horizontal ? xColor : yColor,
        ...labelFont,
        hideOverlap: true,
        ...(style.yaxis?.labels?.width !== undefined && { width: style.yaxis.labels.width, overflow: 'truncate' }),
        formatter: yLabelTemplate ?? ((/** @type {number} */ value) => formatValue(hass, value, { decimals: axisDecimals, unit }))
      },
      axisLine: { show: horizontal ? (style.xaxis?.border?.show ?? false) : (style.yaxis?.border?.show ?? false), lineStyle: { color: axisBorder } },
      axisTick: { show: horizontal ? (style.xaxis?.ticks?.show ?? false) : (style.yaxis?.ticks?.show ?? false), lineStyle: { color: axisTicks } },
      splitLine: index === 0 && !stripsOnly ? gridLine : { show: false },
      ...(index === 0 && rowColors?.length && !horizontal && { splitArea: { show: true, areaStyle: { color: rowColors, opacity: 0.5 } } })
    };
  });

  // ---- x axis ------------------------------------------------------------
  const amPm = useAmPm(hass);
  const xAxis = {
    type: categories ? 'category' : (xaxisType === 'numeric' ? 'value' : 'time'),
    ...(categories && { data: categoryLabels, boundaryGap: zeroBased }),
    ...(!categories && axis.min !== undefined && { min: axis.min }),
    ...(!categories && axis.max !== undefined && { max: axis.max }),
    ...(xaxisType === 'numeric' && { scale: true }),
    axisLabel: {
      show: style.xaxis?.labels?.show ?? true,
      rotate: Number(style.xaxis?.labels?.rotate ?? 0),
      // (arrows stand between the plot and the times)
      ...(arrowsShown && { margin: 8 + ARROW_ROOM }),
      color: horizontal ? yColor : xColor,
      ...labelFont,
      hideOverlap: true,
      ...(xLabelFormat && !categories
        ? { formatter: xLabelFormat }
        : (!categories && xaxisType !== 'numeric' ? { formatter: timeAxisLevels(amPm) } : {}))
    },
    axisLine: { show: horizontal ? (style.yaxis?.border?.show ?? false) : (style.xaxis?.border?.show ?? false), lineStyle: { color: axisBorder } },
    axisTick: { show: horizontal ? (style.yaxis?.ticks?.show ?? false) : (style.xaxis?.ticks?.show ?? false), lineStyle: { color: axisTicks } },
    splitLine: { show: false },
    ...(columnColors?.length && !horizontal && { splitArea: { show: true, areaStyle: { color: columnColors, opacity: 0.5 } } })
  };
  if (xLabelFormat && categories) {
    xAxis.data = categories.map((t) => xLabelFormat(t));
  }

  // ---- series ------------------------------------------------------------
  const strokeColors = asArray(style.colors?.stroke)?.map((c) => color(c, c));
  const fillColors = asArray(style.colors?.fill)?.map((c) => color(c, c));
  const markerFill = asArray(style.colors?.marker?.fill)?.map((c) => color(c, c));
  const markerStroke = asArray(style.colors?.marker?.stroke)?.map((c) => color(c, c)) ?? [text.foreground];
  const labelColors = asArray(style.colors?.data_labels)?.map((c) => color(c, c)) ?? [text.foreground];
  const showLabels = style.data_labels?.show ?? false;
  const labelOffset = Number(style.data_labels?.offset_y ?? 0);
  const fillOpacity = Number(style.fill?.opacity ?? (chartType === 'rangeArea' ? 0.35 : 0.7));
  // 0 to 20, as the field says (a bigger number covered the axis labels)
  const markerSize = Math.min(20, Math.max(0, Number(style.markers?.size ?? 0) || 0));
  // style.markers.live: a ripple on each line, area and scatter series' newest point
  const livePoint = style.markers?.live === true;
  // style.markers.tracer: a dot with a fading tail runs along each line's recent stretch
  // when a new value arrives (true, or { length, duration }); none with reduced motion
  const tracerOption = style.markers?.tracer;
  const tracer = (tracerOption === true || (tracerOption && typeof tracerOption === 'object')) && !ctx.reducedMotion
    ? {
        length: Math.min(1, Math.max(0.02, Number(tracerOption?.length ?? 0.25) || 0.25)),
        duration: Math.min(10000, Math.max(200, Number(tracerOption?.duration ?? 1500) || 1500)),
        tail: Math.min(1, Math.max(0, Number(tracerOption?.tail ?? 0.3))),
        repeat: Number(tracerOption?.repeat) >= 1000 ? Math.min(600000, Number(tracerOption.repeat)) : null
      }
    : null;
  // style.data_labels.end: the series' name and value where its line ends
  const endLabels = style.data_labels?.end === true;
  /** End labels drawn, for the grid's right margin: [text, font size] */
  const endLabelTexts = [];
  // style.bar.segments: bars as blocks, unless a bar series stacks (the blocks of one
  // bar would run into the next; the config checker says so)
  const segmentsOption = style.bar?.segments;
  const stackedBars = series.some((s) => drawType(chartType, s.type) === 'bar' && typeof s.stack === 'string' && s.stack);
  const segments = segmentsOption && typeof segmentsOption === 'object' && !stackedBars
    ? {
        size: Math.min(100, Math.max(1, Number(segmentsOption.size ?? 6) || 6)),
        gap: Math.min(100, Math.max(0, Number(segmentsOption.gap ?? 2) || 0))
      }
    : null;
  const upColor = color(style.colors?.candlestick?.up, color('theme:colors.status.success', 'var(--lcars-green, #99CC99)'));
  const downColor = color(style.colors?.candlestick?.down, color('theme:colors.status.error', 'var(--lcars-red, #CC6666)'));
  const ownCandleColors = style.colors?.candlestick?.up !== undefined || style.colors?.candlestick?.down !== undefined;

  /**
   * A series' newest point with a number, as its data holds it ([t, v], or [index, v]
   * on a category axis), and the number.
   * @param {number} i
   * @returns {{coord: any, value: number}|null}
   */
  const newestPoint = (i) => {
    const data = seriesData(i);
    for (let n = data.length - 1; n >= 0; n--) {
      const v = Array.isArray(data[n]) ? data[n][1] : data[n];
      if (typeof v === 'number' && Number.isFinite(v)) return { coord: categories ? [n, v] : data[n], value: v };
    }
    return null;
  };

  /** A series' points as they are (marksFor has a list of its own by that name) @param {number} i @returns {any[]} */
  const pointsOf = (i) => points[i] ?? [];
  /** @type {Map<number, {pieces: Array<Record<string, any>>, fallback: string|undefined}>} series colour maps by value */
  const valueColors = new Map();
  const labelText = color('var(--lcars-text-dark, #000000)', '#000000');
  /**
   * `marks`: pills on the lowest, highest and latest points, a dashed average line.
   * @param {any} s @param {number} i @param {string} c @param {number|null} seriesDecimals
   */
  const marksFor = (s, i, c, seriesDecimals) => {
    const wanted = Array.isArray(s.marks) ? s.marks : [];
    if (!wanted.length) return {};
    // with colours by value, each pill takes its own value's colour
    const pieces = valueColors.get(i);
    const colorAt = (/** @type {number} */ v) => {
      if (!pieces || typeof v !== 'number') return c;
      const hit = pieces.pieces.find((p) => (p.gt === undefined || v > p.gt) && (p.gte === undefined || v >= p.gte)
        && (p.lt === undefined || v < p.lt) && (p.lte === undefined || v <= p.lte));
      return hit?.color ?? pieces.fallback ?? c;
    };
    const values = seriesData(i).map((d) => (Array.isArray(d) ? d[1] : d)).filter((v) => typeof v === 'number');
    const tint = (/** @type {number|undefined} */ v) => (v === undefined ? {} : { itemStyle: { color: colorAt(v) }, label: { backgroundColor: colorAt(v) } });
    const pill = { show: true, position: 'top', distance: 6, color: labelText, backgroundColor: c, padding: [2, 6], borderRadius: 8, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1),
      formatter: (/** @type {any} */ p) => formatValue(hass, Array.isArray(p.value) ? p.value[1] : p.value, { decimals: seriesDecimals, unit: s.unit }) };
    const points = [];
    if (wanted.includes('min')) points.push({ type: 'min', name: 'min', ...tint(values.length ? Math.min(...values) : undefined) });
    if (wanted.includes('max')) points.push({ type: 'max', name: 'max', ...tint(values.length ? Math.max(...values) : undefined) });
    if (wanted.includes('last')) {
      const data = seriesData(i);
      for (let n = data.length - 1; n >= 0; n--) {
        const v = Array.isArray(data[n]) ? data[n][1] : data[n];
        if (typeof v === 'number') {
          points.push({ name: 'last', coord: categories ? [n, v] : data[n], value: v, ...tint(v) });
          break;
        }
      }
    }
    // (where another source of the place carries the forecast on: a thin line with its name. Near the
    // right edge the name has no room: before its line there, or none where the scale's range is written)
    const from = Number(ctx.axis?.min), to = Number(ctx.axis?.max);
    const handed = wanted.includes('source') && !categories
      ? pointsOf(i).flatMap((p, n, list) => {
        if (!n || !p.source || !list[n - 1].source || p.source === list[n - 1].source || p.t <= from || p.t >= to) return [];
        const late = (p.t - from) / (to - from) > 0.85;
        const label = { ...pill, show: !(late && style.yaxis?.show_range === true), distance: 2, position: 'insideEndTop', rotate: 0, align: late ? 'right' : 'left', backgroundColor: 'transparent', color: text.axisColor, padding: [0, 4], formatter: String(p.source).toUpperCase().replace(/[{}]/g, '') };
        return [{ name: 'source', xAxis: p.t, label, lineStyle: { color: text.axisColor, type: [2, 3], width: 1, opacity: 0.6 } }];
      })
      : [];
    return {
      ...(points.length && { markPoint: { symbol: 'circle', symbolSize: 7, itemStyle: { color: c }, label: pill, data: points, animation: false } }),
      // (an update merges into the line that is drawn: with no change of source any more, only an empty list takes the old mark off)
      ...((wanted.includes('average') || (wanted.includes('source') && !categories)) && {
        markLine: { silent: true, symbol: ['none', 'none'], animation: false, lineStyle: { color: c, type: [6, 4], width: 1 },
          label: { ...pill, position: 'insideEndTop' }, data: [...(wanted.includes('average') ? [{ type: 'average', name: 'average' }] : []), ...handed] }
      })
    };
  };

  /**
   * A candle's and a box's own labels, which ECharts has none for: the highest value over each, the lowest under it
   * (`style.data_labels.show`), and the average over the whole window as a dashed line (`marks: [average]`).
   * @param {any} s @param {number} i @param {string} c @param {any} label @param {number|null} seriesDecimals
   */
  const rangeLabels = (s, i, c, label, seriesDecimals) => {
    const drawn = pointsOf(i).filter((p) => Array.isArray(p.v) && p.v.every((/** @type {any} */ n) => typeof n === 'number'));
    // (rounded first: -0.3 with no decimals is 0, not -0)
    const write = (/** @type {number} */ v) => formatValue(hass, seriesDecimals === null ? v : Number(v.toFixed(seriesDecimals)) + 0, { decimals: seriesDecimals });
    const end = (/** @type {any} */ p, /** @type {number} */ v, /** @type {'top'|'bottom'} */ position) => ({ coord: [p.t, v], value: v, label: { position, formatter: write(v) } });
    const time = drawn.reduce((a, p) => a + (p.held ?? 0), 0), wanted = Array.isArray(s.marks) && s.marks.includes('average') && time > 0;
    const average = wanted ? drawn.reduce((a, p) => a + (p.avg ?? 0) * (p.held ?? 0), 0) / time : 0;
    return {
      ...(label.show && { markPoint: { silent: true, animation: false, symbol: 'circle', symbolSize: 0.1, itemStyle: { color: 'transparent' }, label: { ...label, distance: 4 },
        data: drawn.flatMap((p) => [end(p, Math.max(...p.v), 'top'), end(p, Math.min(...p.v), 'bottom')]) } }),
      ...(wanted && { markLine: { silent: true, symbol: ['none', 'none'], animation: false, lineStyle: { color: c, type: [6, 4], width: 1 },
        label: { show: true, position: 'insideEndTop', color: labelText, backgroundColor: c, padding: [2, 6], borderRadius: 8, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1), formatter: formatValue(hass, average, { decimals: seriesDecimals, unit: s.unit }) },
        data: [{ yAxis: average, name: 'average' }] } })
    };
  };

  /**
   * style.markers.live: one point on a series' newest value, rippling (a plain dot
   * with reduced motion). Its own series, `s<i>-live`: silent, no tooltip row, and
   * named as its series so the legend hides both.
   * @param {number} i @param {string} c @param {string} kind
   * @returns {Array<Record<string, any>>}
   */
  const liveSeries = (i, c, kind) => {
    if (!livePoint || horizontal || !['line', 'area', 'scatter'].includes(kind)) return [];
    const newest = newestPoint(i);
    if (!newest) return [];
    const s = series[i];
    const size = Math.max(8, (kind === 'scatter' ? (markerSize || 6) : markerSize) * 2 + 2);
    return [{
      id: `s${i}-live`,
      name: s.name,
      type: ctx.reducedMotion ? 'scatter' : 'effectScatter',
      yAxisIndex: axisIndexOf(s),
      data: [newest.coord],
      symbol: 'circle',
      symbolSize: size,
      itemStyle: { color: c },
      ...(!ctx.reducedMotion && { showEffectOn: 'render', rippleEffect: { brushType: 'stroke', scale: 3, period: 3, number: 2 } }),
      // a canvas layer of its own: the ripple repaints only this layer each frame, not the
      // lines under it (measured on the laptop: the whole chart repainting cost about 29% of
      // the main thread)
      zlevel: 1,
      z: 4,
      silent: true,
      legendHoverLink: false,
      tooltip: { show: false },
      label: { show: false },
      animation: false
    }];
  };

  /**
   * style.markers.tracer: the stretch a dot runs along when a new value arrives (the
   * last `length` of the window, to the newest point), for the card to draw over the
   * chart (src/charts/chart-tracer.js; ECharts' own line effect cost about six times
   * as much). `changed` is the time of the line's last change: the newest point whose
   * value differs from the one before (the fetcher carries the last value to now on
   * every tick, which is no new value); the card runs the tracer when it changes.
   * @type {Array<{index: number, changed: number, coords: Array<[number, number]>, color: string, duration: number, tail: number, repeat: number|null}>}
   */
  const tracerPlans = [];
  const planTracer = (/** @type {number} */ i, /** @type {string} */ c, /** @type {string} */ kind) => {
    if (!tracer || horizontal || !['line', 'area'].includes(kind)) return;
    const data = seriesData(i);
    const newest = newestPoint(i);
    if (!newest) return;
    const xOf = (/** @type {any} */ d, /** @type {number} */ n) => (categories ? n : Array.isArray(d) ? d[0] : n);
    const lastX = xOf(newest.coord, newest.coord[0]);
    const firstX = categories ? 0 : (typeof axis.min === 'number' ? axis.min : xOf(data[0], 0));
    const from = lastX - (lastX - firstX) * tracer.length;
    /** @type {Array<[number, number]>} */
    const coords = [];
    data.forEach((d, n) => {
      const x = xOf(d, n);
      const v = Array.isArray(d) ? d[1] : d;
      if (typeof v === 'number' && Number.isFinite(v) && x >= from && x <= lastX) coords.push([x, v]);
    });
    if (coords.length < 2) return;
    const raw = (points[i] ?? []).filter((p) => typeof p.v === 'number' && Number.isFinite(p.v));
    let k = raw.length - 1;
    while (k > 0 && raw[k].v === raw[k - 1].v) k--;
    tracerPlans.push({
      index: i,
      changed: raw[k]?.t ?? lastX,
      coords,
      // a lighter shade of the line's colour, so the dot shows on the line it runs along
      color: ColorUtils.lighten(c, 0.6),
      duration: tracer.duration,
      tail: tracer.tail,
      repeat: tracer.repeat
    });
  };

  const echartsSeries = series.flatMap((s, i) => {
    const kind = drawType(chartType, s.type);
    // a colour by value (above:N, below:N, ...) on a line or area
    const pieces = kind === 'line' || kind === 'area' || kind === 'blocks' ? valuePieces(ctx, s.color) : null;
    // values in no band take the other values' colour, else the series' own (they were left undrawn)
    if (pieces && kind !== 'blocks') valueColors.set(i, { ...pieces, fallback: pieces.fallback ?? seriesColor(ctx, colors, i) });
    const c = pieces?.fallback ?? seriesColor(ctx, colors, i);
    const stroke = strokeColors?.[i % strokeColors.length] ?? c;
    const fillBase = fillColors?.[i % fillColors.length] ?? c;
    const opacity = Number(s.opacity ?? fillOpacity);
    const seriesDecimals = s.float_precision ?? axisConfigs[axisIndexOf(s)]?.decimals ?? decimals;
    const label = {
      show: showLabels,
      position: kind === 'bar' ? (horizontal ? 'right' : 'top') : 'top',
      // positive moves the labels down (as ApexCharts' offsetY, which upgrades to offset_y)
      offset: [0, labelOffset],
      color: labelColors[i % labelColors.length],
      fontFamily: text.fontFamily,
      fontSize: Number(style.data_labels?.font_size ?? text.fontSize),
      formatter: (/** @type {any} */ p) => formatValue(hass, Array.isArray(p.value) ? p.value[1] : p.value, { decimals: seriesDecimals })
    };
    const size = kind === 'scatter' ? (markerSize || 6) : markerSize;
    const markers = {
      symbol: markerSymbol(style.markers?.shape),
      symbolSize: size * 2,
      itemStyle: {
        color: markerFill?.[i % markerFill.length] ?? c,
        borderColor: markerStroke[i % markerStroke.length],
        borderWidth: Number(style.markers?.stroke?.width ?? (kind === 'scatter' ? 0 : 2))
      }
    };
    // `stack`: series with the same name are drawn on top of each other
    const stack = typeof s.stack === 'string' && s.stack && !['range', 'candle', 'box'].includes(kind) ? s.stack : undefined;
    const base = {
      id: `s${i}`,
      ...(stack && { stack }),
      name: s.name,
      yAxisIndex: horizontal ? undefined : axisIndexOf(s),
      xAxisIndex: horizontal ? axisIndexOf(s) : undefined,
      data: seriesData(i),
      color: c,
      ...(['line', 'area', 'bar', 'scatter'].includes(kind) && marksFor(s, i, c, seriesDecimals)),
      label,
      animationDelay: anim.seriesDelay(i),
      emphasis: { focus: 'none' }
    };
    if (kind === 'arrows') return arrowSeries(ctx, { base, points: points[i] ?? [], color: c, plotWidth: Math.max(40, Number(ctx.size?.[0] ?? 600) - (synced ? Number(style.yaxis?.labels?.width ?? SYNC_GROUP_LABEL_WIDTH) + 24 : 60)) });
    if (kind === 'blocks') {
      const own = axisConfigs[axisIndexOf(s)] ?? {};
      return blockSeries(ctx, {
        base, points: points[i] ?? [], color: c, scale: { min: own.min, max: own.max }, decimals: seriesDecimals, text,
        colorAt: (v) => pieces?.pieces.find((p) => (p.gt === undefined || v > p.gt) && (p.gte === undefined || v >= p.gte) && (p.lt === undefined || v < p.lt) && (p.lte === undefined || v <= p.lte))?.color
      });
    }
    if (kind === 'bar' && segments) {
      const fill = fillStyle(ctx, fillBase, opacity);
      // blocks of `size` px along the value, `gap` px apart, counted along the whole
      // axis (so they line up from bar to bar) and the last one cut at the value
      return {
        ...base,
        type: 'pictorialBar',
        symbol: Number(style.bar?.border_radius ?? 0) > 0 ? 'roundRect' : 'rect',
        symbolRepeat: true,
        symbolClip: true,
        symbolSize: horizontal ? [segments.size, '100%'] : ['100%', segments.size],
        symbolMargin: segments.gap / 2,
        // pictorialBar does not clip by default (bar does): a bucket that slides
        // past the start of the window would draw over the axis labels
        clip: true,
        barMaxWidth: 48,
        barGap: '30%',
        itemStyle: { color: fill.color, opacity: fill.opacity }
      };
    }
    if (kind === 'bar') {
      const fill = fillStyle(ctx, fillBase, opacity);
      // style.bar.track (2026-12-18): the full-length rail behind each bar, as the slider's track
      const track = style.bar?.track;
      const trackStyle = track === true || (track && typeof track === 'object')
        ? {
            showBackground: true,
            backgroundStyle: {
              color: color(typeof track === 'object' ? track.color : undefined, color('theme:colors.chart.grid', text.gridColor)),
              opacity: Number(typeof track === 'object' && track.opacity !== undefined ? track.opacity : 0.25),
              borderRadius: Number(style.bar?.border_radius ?? 0)
            }
          }
        : {};
      return {
        ...base,
        type: 'bar',
        barMaxWidth: 48,
        ...trackStyle,
        itemStyle: {
          color: fill.color,
          opacity: fill.opacity,
          ...(fill.decal && { decal: fill.decal }),
          borderRadius: Number(style.bar?.border_radius ?? 0),
          ...(strokeColors && { borderColor: stroke, borderWidth: Number(s.stroke_width ?? style.stroke?.width ?? 2) })
        }
      };
    }
    if (kind === 'scatter') {
      return [{ ...base, type: 'scatter', ...markers }, ...liveSeries(i, c, kind)];
    }
    if (kind === 'candle') {
      // one series: rising and falling in the status colours; several: each in
      // its own colour (full up, darker down), so they match the legend
      const up = series.length > 1 && !ownCandleColors ? c : upColor;
      const down = series.length > 1 && !ownCandleColors ? ColorUtils.darken(c, 0.5) : downColor;
      return {
        ...base,
        ...rangeLabels(s, i, c, label, seriesDecimals),
        type: 'candlestick',
        encode: { x: 0, y: [1, 2, 3, 4] },
        barMaxWidth: 24,
        itemStyle: { color: up, color0: down, borderColor: up, borderColor0: down }
      };
    }
    if (kind === 'box') {
      const boxFill = color(style.box_plot?.color, color('var(--lcars-blue, #9999FF)'));
      const boxStroke = strokeColors?.[i % strokeColors.length] ?? color('theme:colors.chart.axis', text.axisColor);
      return {
        ...base,
        ...rangeLabels(s, i, c, label, seriesDecimals),
        type: 'boxplot',
        encode: { x: 0, y: [1, 2, 3, 4, 5] },
        boxWidth: [4, 40],
        itemStyle: { color: ColorUtils.alpha(boxFill, opacity), borderColor: boxStroke, borderWidth: Number(s.stroke_width ?? style.stroke?.width ?? 2) }
      };
    }
    if (kind === 'range') {
      const { low, span } = rangeData(i);
      const width = Number(s.stroke_width ?? style.stroke?.width ?? 1);
      const curve = s.curve ?? style.stroke?.curve ?? 'straight';
      const edge = { color: stroke, width, type: lineType(s.stroke_dash ?? style.stroke?.dash_array) };
      const fill = fillStyle(ctx, fillBase, opacity);
      const stack = `lcards-range-${i}`;
      return [
        // the lower edge (the stack's base): a line, no fill, no tooltip row
        { ...base, id: `s${i}-low`, name: s.name, data: low, type: 'line', ...curveOptions(curve), stack, stackStrategy: 'all', showSymbol: false, lineStyle: edge, label: { show: false }, tooltip: { show: false } },
        // the band up to the upper edge
        { ...base, data: span, type: 'line', ...curveOptions(curve), stack, stackStrategy: 'all', showSymbol: markerSize > 0, ...markers, lineStyle: edge, areaStyle: { color: fill.color, opacity: fill.opacity } }
      ];
    }
    const width = Number(s.stroke_width ?? style.stroke?.width ?? 2);
    const curve = s.curve ?? style.stroke?.curve ?? 'smooth';
    /** @type {Record<string, any>} */
    const line = {
      ...base,
      type: 'line',
      ...curveOptions(curve),
      connectNulls: false,
      showSymbol: markerSize > 0,
      ...markers,
      ...(curve !== 'stepline' && { sampling: 'lttb' }),
      // with colours by value, the visualMap paints the line (an explicit colour would win)
      lineStyle: { ...(!pieces && { color: stroke }), width, type: lineType(s.stroke_dash ?? style.stroke?.dash_array) }
    };
    if (pieces) line.itemStyle = { ...line.itemStyle, color: undefined };
    if (kind === 'area') {
      const fill = fillStyle(ctx, fillBase, opacity);
      // stacked areas fill down to the series below them
      line.areaStyle = { ...(!pieces && { color: fill.color }), opacity: pieces ? Math.min(fill.opacity, 0.35) : fill.opacity, ...(!stack && { origin: 'start' }), ...(fill.decal && { decal: fill.decal }) };
    }
    if (endLabels && !horizontal) {
      const fontSize = Number(style.data_labels?.font_size ?? text.fontSize);
      const endText = (/** @type {any} */ v) => `${s.name ?? ''}  ${formatValue(hass, v, { decimals: seriesDecimals, unit: s.unit })}`;
      const newest = newestPoint(i);
      if (newest) endLabelTexts.push([endText(newest.value), fontSize]);
      line.endLabel = {
        show: true,
        // clear of the live point's ripple when that is on
        distance: livePoint ? LIVE_LABEL_DISTANCE : 6,
        color: c,
        fontFamily: text.fontFamily,
        fontSize,
        // the number counts to its new value on an update (not with reduced motion)
        valueAnimation: !ctx.reducedMotion,
        formatter: (/** @type {any} */ p) => endText(Array.isArray(p.value) ? p.value[1] : p.value)
      };
    }
    planTracer(i, c, kind);
    return [line, ...liveSeries(i, c, kind)];
  });

  // value colours: one hidden visualMap per series that has them
  const visualMap = [...valueColors.entries()].map(([i, { pieces, fallback }]) => ({
    type: 'piecewise',
    show: false,
    seriesIndex: echartsSeries.findIndex((e) => e.id === `s${i}`),
    dimension: 1,
    pieces,
    ...(fallback && { outOfRange: { color: fallback } })
  }));

  // ---- tooltip -----------------------------------------------------------
  const template = style.formatters?.tooltip ? createTooltipTemplate(style.formatters.tooltip, hass, valueTimeZone) : null;
  const headerTime = ctx.wallClock
    ? tooltipTimeFormatter(hass, ctx.span)
    : (/** @type {number} */ v) => new Date(v).toLocaleString(hass?.locale?.language || undefined);
  /** @type {Map<string, [number, number] | null>} each drawn series' first and last time, with its widest gap either side */
  const spans = new Map();
  const hasDataAt = (/** @type {string} */ id, /** @type {any} */ time) => {
    if (typeof time !== 'number' || !Number.isFinite(time)) return true;
    if (!spans.has(id)) {
      const xs = (echartsSeries.find((e) => e.id === id)?.data ?? []).map((/** @type {any} */ d) => Number(Array.isArray(d) ? d[0] : d?.value?.[0])).filter(Number.isFinite);
      xs.sort((/** @type {number} */ m, /** @type {number} */ n) => m - n);
      const low = xs[0];
      const high = xs[xs.length - 1];
      // (its widest gap: a recorded state that held for hours still holds that long after its last point)
      let room = 0;
      for (let i = 1; i < xs.length; i++) room = Math.max(room, xs[i] - xs[i - 1]);
      spans.set(id, xs.length ? [low - room, high + room] : null);
    }
    const span = spans.get(id);
    return !span || (time >= span[0] && time <= span[1]);
  };
  const tooltip = {
    ...tooltipBox(ctx),
    trigger: 'axis',
    axisPointer: horizontal
      ? { type: 'shadow' }
      : { type: 'line', lineStyle: { color: text.axisColor, type: [4, 4], width: 1 }, label: { show: false } },
    formatter: (/** @type {any} */ params) => {
      const list = (Array.isArray(params) ? params : [params])
        .filter((p) => p.seriesId !== undefined && /^s\d+$/.test(p.seriesId))
        // a series says nothing at a time past its data: its nearest point is not that time's value
        // (pointerTime: the pointer's own time, from the chart host; ECharts' axisValue is the nearest point's)
        .filter((p) => categories || horizontal || hasDataAt(p.seriesId, p.pointerTime));
      if (!list.length) return '';
      const first = list[0];
      const xValue = categories ? categories[first.dataIndex] : (Array.isArray(first.value) ? first.value[0] : first.axisValue);
      const kind = drawType(chartType, undefined);
      const rows = list.map((p) => {
        const index = Number(p.seriesId.slice(1));
        const s = series[index] ?? {};
        const raw = points[index]?.[p.dataIndex]?.v;
        const y = arrayValues ? raw : (Array.isArray(p.value) ? p.value[1] : p.value);
        if (template) return `<div>${template({ x: xValue, y: Array.isArray(y) ? y.join(' / ') : y, seriesName: s.name ?? '' })}</div>`;
        const seriesDecimals = s.float_precision ?? axisConfigs[axisIndexOf(s)]?.decimals ?? decimals;
        const value = (/** @type {any} */ v) => formatValue(hass, v, { decimals: seriesDecimals, unit: s.unit });
        if (kind === 'range' && Array.isArray(y)) return tooltipRow(p.marker, s.name, `${value(y[0])} – ${value(y[1])}`);
        if (kind === 'candle' && Array.isArray(p.value)) {
          const [, open, close, low, high] = p.value;
          return tooltipRow(p.marker, s.name, '') + tooltipRow('', 'Open', value(open)) + tooltipRow('', 'High', value(high)) + tooltipRow('', 'Low', value(low)) + tooltipRow('', 'Close', value(close));
        }
        if (kind === 'box' && Array.isArray(p.value)) {
          const [, min, q1, median, q3, max] = p.value;
          return tooltipRow(p.marker, s.name, '') + tooltipRow('', 'Max', value(max)) + tooltipRow('', 'Q3', value(q3)) + tooltipRow('', 'Median', value(median)) + tooltipRow('', 'Q1', value(q1)) + tooltipRow('', 'Min', value(min));
        }
        return tooltipRow(p.marker, s.name, value(y));
      });
      if (template) return rows.join('');
      const header = typeof xValue === 'number' && xValue > 1e11 ? headerTime(xValue) : (categories ? first.name : String(xValue ?? ''));
      return tooltipHeader(header) + rows.join('');
    }
  };

  // ---- legend and layout -------------------------------------------------
  // several series name themselves in a legend (one doesn't need it)
  // (arrows have no name of their own there: they belong to the line over them)
  const named = series.filter((s) => stripsOnly || drawType(chartType, s.type) !== 'arrows');
  // (lines that compare a place's sources stand under a heading: the reading, and how many there are)
  const heading = /** @type {{ name: string, color?: string }|undefined} */ (series.filter((s) => s.heading).pop()?.heading);
  if (heading) echartsSeries.push({ type: 'line', id: 'heading', name: heading.name, data: [], silent: true, tooltip: { show: false } });
  const legend = legendOption(ctx, [...(heading ? [heading.name] : []), ...named.map((s) => s.name)], named.length > 1);
  const room = legendRoom(ctx, legend);
  const labelsLeft = !horizontal && synced;
  // end labels sit right of the plot: room for the longest, up to 40% of the width
  const endRoom = endLabelTexts.length
    ? Math.round(Math.min(Number(ctx.size?.[0] || 600) * 0.4, Math.max(...endLabelTexts.map(([t, size]) => t.length * size * 0.55)) + (livePoint ? LIVE_LABEL_DISTANCE : 6) + 6))
    : 0;
  // (the number over the highest value stands above the plot where the scale ends at that value: it was cut at the card's edge)
  const aboveMost = showLabels && !horizontal && !numbered ? Math.max(0, Math.round(Number(style.data_labels?.font_size ?? text.fontSize) * 1.2 + 5 - 12 - labelOffset)) : 0;
  const grid = {
    left: labelsLeft ? Number(style.yaxis?.labels?.width ?? SYNC_GROUP_LABEL_WIDTH) + 8 : 8,
    right: 16 + endRoom + (sideCount.right > 1 ? (sideCount.right - 1) * (SYNC_GROUP_LABEL_WIDTH + 4) : 0),
    top: 12 + aboveMost + (room.top ?? 0),
    // a fixed grid (sync_group) leaves the x labels' room itself
    bottom: 8 + (room.bottom ?? 0) + (arrowsShown && (labelsLeft || style.xaxis?.labels?.show === false) ? ARROW_ROOM : 0) + (labelsLeft && (style.xaxis?.labels?.show ?? true) ? text.fontSize + 12 : 0),
    ...(labelsLeft
      ? { outerBoundsMode: 'none' }
      : { outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' })
  };

  // What the chart says in its own plot: the scale's range in the top right corner (style.yaxis.show_range, for a
  // chart with its axis numbers off), and where its data ends while the cursor stands past it
  const rangeUnit = named.length && named.every((s) => s.unit === named[0].unit) ? named[0].unit : undefined;
  const rangeDecimals = axisConfigs[0]?.decimals ?? decimals;
  const titled = !!legend.show && style.legend?.show_icon === false && style.legend?.position === 'top';
  // (a title over the plot starts at the plot's own edge, and the range stands in the same line)
  if (titled) Object.assign(legend, { top: 0, ...(!['center', 'right'].includes(style.legend?.align) ? { left: grid.left } : {}) });
  const showRange = style.yaxis?.show_range === true && !horizontal && !stripsOnly;
  const notes = showRange || config.cursor ? {
    color: yColor, fontFamily: text.fontFamily, fontSize: text.fontSize, above: titled,
    ...(showRange && { range: (/** @type {number} */ low, /** @type {number} */ high) => `${formatValue(hass, low, { decimals: rangeDecimals })} TO ${formatValue(hass, high, { decimals: rangeDecimals, unit: rangeUnit })}` }),
    ...(config.cursor && { noData: (/** @type {number} */ last) => `NO DATA PAST ${hoursFromNowText(1, last - 3600000, !!ctx.wallClock)}`, ...forecastEnds(ctx) })
  } : null;

  // names with no mark beside them (style.legend.show_icon: false) take their series' own colour, unless the
  // config gives the names colours: a name is then told from the others as its line is. Series that share a
  // name (what was recorded and what is forecast) are one entry, in the colour of the last of them
  if (legend.show && style.legend?.show_icon === false && !asArray(style.colors?.legend?.items)?.length) {
    const byName = new Map(series.flatMap((s, i) => (named.includes(s) ? [[s.name, seriesColor(ctx, colors, i)]] : [])));
    if (heading) byName.delete(heading.name);
    legend.data = [...(heading ? [[heading.name, heading.color ? color(heading.color, text.axisColor) : text.axisColor]] : []), ...byName].map(([name, c]) => ({ name, textStyle: { color: c } }));
  }

  // a legend inside the plot: in its top corner (left unless align says right), over the lines
  if (legend.show && style.legend?.position === 'inside') {
    Object.assign(legend, { top: grid.top - 4, left: style.legend?.align === 'right' ? null : grid.left + 4, right: style.legend?.align === 'right' ? grid.right + 4 : null });
  }

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    color: colors,
    useUTC: ctx.wallClock,
    grid,
    legend,
    tooltip,
    xAxis: horizontal ? valueAxes : xAxis,
    yAxis: horizontal ? { ...xAxis, inverse: true } : valueAxes,
    ...(visualMap.length && { visualMap }),
    series: echartsSeries,
    // not ECharts': the card draws these (and takes them off before setOption)
    ...(tracerPlans.length && { lcardsTracers: tracerPlans }),
    // not ECharts' either: what the chart host writes into the plot once it is laid out (chart-host.js _writeNotes)
    lcardsNotes: notes
  };
}
