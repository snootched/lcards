/**
 * Builds the complete ECharts option (series included) for a chart card config.
 *
 * Shared by the chart card, the chart studio preview and the documentation's
 * live demos, so all of them draw through exactly the same code. Everything
 * theme- or Home Assistant-specific is passed in (token lookup, theme-token
 * resolution, hass, the element colours are read from). Pure apart from the
 * colour resolution it is handed: no ECharts import.
 *
 * Loaded with the ECharts chunks (the card imports it on first draw), so the
 * main bundle carries none of the builders.
 *
 * Each chart family has its own builder (./echarts/families); this module picks
 * one and adds what every chart shares: the time window, zoom, the toolbox,
 * thresholds, state bands and `style.echarts_options`.
 *
 * @module charts/chart-options-builder
 */

import { resolveColor } from '../core/themes/resolve-color.js';
import { chartTimeZone, toWallClock, pointsToWallClock } from './chart-time-labels.js';
import { buildBandRuns, defaultTimelineContext } from './chart-timeline.js';
import {
  chartTypeOf,
  chartVariantOf,
  CHART_TYPE_VARIANTS,
  CARTESIAN_CHART_TYPES,
  LATEST_VALUE_CHART_TYPES,
  TIME_AXIS_CHART_TYPES,
  X_AXIS_CHART_TYPES,
  SYNC_WINDOW_STEP_MS
} from './chart-types.js';
import { buildCartesian } from './echarts/families/cartesian.js';
import { buildTimeline } from './echarts/families/timeline.js';
import { buildPie } from './echarts/families/pie.js';
import { buildGauge } from './echarts/families/gauge.js';
import { buildRadar } from './echarts/families/radar.js';
import { buildHeatmap } from './echarts/families/heatmap.js';
import { buildTreemap } from './echarts/families/treemap.js';
import { buildCalendar } from './echarts/families/calendar.js';
import { buildSankey } from './echarts/families/sankey.js';
import { buildChord } from './echarts/families/chord.js';
import { buildDial } from './echarts/families/dial.js';
import { buildBarRace } from './echarts/families/bar-race.js';
import { buildPolarBar, buildWindRose, windMarkAt } from './echarts/families/polar-bar.js';
import { buildSunburst } from './echarts/families/sunburst.js';
import { buildThemeRiver } from './echarts/families/theme-river.js';
import { buildBar3D } from './echarts/families/bar3d.js';
import { buildSurface } from './echarts/families/surface.js';
import { buildScatter3D } from './echarts/families/scatter3d.js';
import { thresholdLines, bandAreas, valueBandAreas, marksSeries, textBasics } from './echarts/style.js';
import { splitAllowed, applySplit } from './echarts/split.js';
import { splitCells } from './chart-types.js';
import { ColorUtils } from '../core/themes/ColorUtils.js';

export { LATEST_VALUE_CHART_TYPES, TIME_AXIS_CHART_TYPES, SYNC_WINDOW_STEP_MS };
export { CHART_CARD_DEFAULTS, chartStyleDefaults, chartVariantOf } from './chart-types.js';
export { SYNC_GROUP_LABEL_WIDTH } from './echarts/families/cartesian.js';

/** What a colour that names an undefined CSS variable draws as. */
const UNRESOLVED_COLOR = '#999999';

/** Chart families and their builders (the chart types each draws). */
/**
 * Chart types and their builders. `variants` holds the builders of a type's
 * other variants (CHART_TYPE_VARIANTS); the default variant is `build`.
 * @type {Array<{types: Set<string>, build: (ctx: any) => Record<string, any>, variants?: Record<string, (ctx: any) => Record<string, any>>}>}
 */
const FAMILIES = [
  { types: CARTESIAN_CHART_TYPES, build: buildCartesian },
  { types: new Set(['rangeBar']), build: buildTimeline },
  { types: new Set(['heatmap']), build: buildHeatmap },
  { types: new Set(['pie', 'donut', 'polarArea']), build: buildPie },
  { types: new Set(['radialBar']), build: buildGauge },
  { types: new Set(['radar']), build: buildRadar },
  { types: new Set(['treemap']), build: buildTreemap },
  { types: new Set(['calendar']), build: buildCalendar },
  { types: new Set(['sankey']), build: buildSankey, variants: { chord: buildChord } },
  { types: new Set(['gauge']), build: buildDial },
  { types: new Set(['barRace']), build: buildBarRace },
  { types: new Set(['polarBar']), build: buildPolarBar, variants: { wind_rose: buildWindRose } },
  { types: new Set(['sunburst']), build: buildSunburst },
  { types: new Set(['themeRiver']), build: buildThemeRiver },
  { types: new Set(['bar3D']), build: buildBar3D },
  { types: new Set(['surface']), build: buildSurface },
  { types: new Set(['scatter3D']), build: buildScatter3D }
];

/**
 * Stretch the first value axis so every threshold and the zero line are on it
 * (an axis otherwise stops at the data, and a line beyond it is not drawn).
 * ECharts' dataMin/dataMax join the data's range before the axis picks round
 * ends; an axis min or max the user set still wins.
 * @param {Record<string, any>} option
 * @param {Array<{yAxis?: number, label?: {show?: boolean}}>} lines
 */
function stretchToLines(option, lines) {
  const axis = Array.isArray(option.yAxis) ? option.yAxis[0] : option.yAxis;
  if (!axis || axis.type === 'category' || axis.type === 'time') return;
  const values = /** @type {number[]} */ (lines.map((l) => l.yAxis)).filter((v) => typeof v === 'number' && Number.isFinite(v) && (axis.type !== 'log' || v > 0));
  // null, not left out: a merge update would keep the last chart's stretch
  axis.dataMin = values.length ? Math.min(...values) : null;
  axis.dataMax = values.length ? Math.max(...values) : null;
  // a label sits above its line: room at the top so the highest one isn't cut off
  const labelled = lines.some((l) => /** @type {any} */ (l).label?.show !== false);
  axis.boundaryGap = labelled ? [0, '8%'] : [0, 0];
}

/**
 * The builder for a chart type and variant, or undefined.
 * @param {string} chartType
 * @param {string} [variant] - left out, or the type's default: the type's own builder
 */
function familyBuilder(chartType, variant) {
  const family = FAMILIES.find((f) => f.types.has(chartType));
  if (!family) return undefined;
  if (!variant || variant === CHART_TYPE_VARIANTS[chartType]?.[0]) return family.build;
  return family.variants?.[variant];
}

/**
 * Whether this build can draw a chart type (and variant) yet.
 * @param {string} chartType
 * @param {string} [variant]
 */
export function isChartTypeSupported(chartType, variant) {
  return !!familyBuilder(chartType, variant);
}


/**
 * The x window for a time chart: the fetch span, so the axis spans the whole
 * graph_span even before data fills it. A sync_group's rolling window ends on
 * the next whole minute so every member shows the same window.
 *
 * @param {Record<string, any>} config
 * @param {{start: number, end: number}|null|undefined} span
 * @returns {{min?: number, max?: number}}
 */
export function windowAxis(config, span) {
  const xaxisType = config.xaxis_type || 'datetime';
  const chartType = chartTypeOf(config);
  if (!span || xaxisType !== 'datetime' || !TIME_AXIS_CHART_TYPES.has(chartType) || chartType === 'bar') {
    return {};
  }
  if (config.sync_group && !config.span?.start && !config.span?.end) {
    const end = Math.ceil(span.end / SYNC_WINDOW_STEP_MS) * SYNC_WINDOW_STEP_MS;
    return { min: end - (span.end - span.start), max: end };
  }
  return { min: span.start, max: span.end };
}

/**
 * The time axis and points on Home Assistant's wall clock: values shifted by the
 * zone offset and drawn as UTC (`useUTC`), so ticks fall on Home Assistant's
 * midnight whatever the browser's zone.
 *
 * @param {{config: Record<string, any>, span?: {start: number, end: number}|null, points: Array<any>, hass: any}} args
 * @returns {{axis: {min?: number, max?: number}, points: Array<any>, wallClock: boolean, timeZone: string|null}}
 */
export function timeAxisData({ config, span = null, points, hass }) {
  const chartType = chartTypeOf(config);
  const xaxisType = config.xaxis_type ?? (chartType === 'bar' ? 'category' : (TIME_AXIS_CHART_TYPES.has(chartType) ? 'datetime' : undefined));
  const axis = windowAxis(config, span);
  const timeZone = chartTimeZone(hass);
  const wallClock = !!timeZone && xaxisType === 'datetime'
    && TIME_AXIS_CHART_TYPES.has(chartType) && chartType !== 'bar';
  if (!wallClock || !timeZone) return { axis, points, wallClock: false, timeZone };
  return {
    axis: axis.min !== undefined && axis.max !== undefined
      ? { min: toWallClock(axis.min, timeZone), max: toWallClock(axis.max, timeZone) }
      : axis,
    points: points.map(list => (list ? pointsToWallClock(list, timeZone) : list)),
    wallClock: true,
    timeZone
  };
}

/** The id of the cursor's series (`cursor` in the config) */
export const CURSOR_SERIES_ID = 'lcards-cursor';

/**
 * Where a chart's cursor stands: `cursor.offset` hours from now (0, or none given: now), as the
 * time axis has it (Home Assistant's wall clock where the axis is). null with no `cursor`.
 * @param {{ config: Record<string, any>, hass: any, now?: number }} args
 * @returns {number | null}
 */
export function cursorTime({ config, hass, now = Date.now() }) {
  const cursor = config?.cursor;
  if (!cursor || typeof cursor !== 'object') return null;
  const offset = Number(cursor.offset);
  const time = now + (Number.isFinite(offset) ? offset : 0) * 3_600_000;
  const chartType = chartTypeOf(config);
  const timeZone = chartTimeZone(hass);
  const wallClock = !!timeZone && (config.xaxis_type ?? 'datetime') === 'datetime' && TIME_AXIS_CHART_TYPES.has(chartType) && chartType !== 'bar';
  return wallClock && timeZone ? toWallClock(time, timeZone) : time;
}

/**
 * The cursor as a series of its own: no data, one vertical line. Moving it is a merge of this
 * series alone (`cursorUpdate`), so a timeline that plays does not redraw the chart.
 * @param {{ config: Record<string, any>, hass: any, color: (value: any, fallback?: any) => any, text?: { foreground?: string }, now?: number }} args
 * @returns {Record<string, any> | null}
 */
export function cursorSeries({ config, hass, color, text, now }) {
  const time = cursorTime({ config, hass, now });
  if (time === null) return null;
  const stroke = color(config.cursor.color, text?.foreground ?? 'var(--primary-text-color)');
  return {
    id: CURSOR_SERIES_ID, type: 'line', data: [], silent: true, animation: false, showInLegend: false, tooltip: { show: false },
    markLine: { silent: true, symbol: 'none', animation: false, label: { show: false }, lineStyle: { color: stroke, width: 2, type: 'solid' }, data: [{ xAxis: time }] }
  };
}

/**
 * What to merge into a drawn chart to move its cursor: its line, or on a wind rose the mark at the rim.
 * @param {{ config: Record<string, any>, hass: any, now?: number, bearing?: number | null, cells?: number }} args - bearing: the
 *   wind's direction at the cursor's time; cells: how many small charts it is split into (1: none)
 * @returns {Record<string, any> | null} null with no `cursor`
 */
export function cursorUpdate({ config, hass, now, bearing, cells = 1 }) {
  if (config?.cursor && config.chart_type === 'polarBar') return config.chart_variant === 'wind_rose' ? { graphic: { elements: [windMarkAt(bearing)] } } : null;
  const time = cursorTime({ config, hass, now });
  const moved = { markLine: { data: [{ xAxis: time }] } };
  // (a chart that split has the line in every small chart)
  return time === null ? null : { series: [{ id: CURSOR_SERIES_ID, ...moved }, ...Array.from({ length: Math.max(0, cells - 1) }, (_, i) => ({ id: `${CURSOR_SERIES_ID}-${i + 1}`, ...moved }))] };
}

/**
 * Zoom (drag or pinch on the x axis) and the toolbox. The toolbox always holds
 * the zoom feature (drag-to-zoom needs it); with style.display.toolbar off it is
 * invisible and the card shows its own reset control.
 * @param {import('./echarts/style.js').BuildContext} ctx
 */
function zoomAndToolbox(ctx) {
  const showToolbar = ctx.style.display?.toolbar ?? false;
  const { axisColor, gridColor, fontFamily, fontSize } = textBasics(ctx);
  const accent = ctx.color('var(--lcars-orange, #FF9900)');
  // style.display.zoom_slider: the whole window under the chart, with handles to zoom and pan
  const slider = ctx.style.display?.zoom_slider === true ? [{
    id: 'lcards-zoom-slider',
    type: 'slider',
    xAxisIndex: 0,
    filterMode: 'none',
    height: 18,
    bottom: 6,
    borderColor: 'transparent',
    backgroundColor: ColorUtils.alpha(gridColor, 0.15),
    fillerColor: ColorUtils.alpha(accent, 0.25),
    dataBackground: { lineStyle: { color: axisColor, opacity: 0.6 }, areaStyle: { color: axisColor, opacity: 0.15 } },
    selectedDataBackground: { lineStyle: { color: accent }, areaStyle: { color: accent, opacity: 0.3 } },
    handleStyle: { color: accent, borderColor: accent },
    moveHandleStyle: { color: accent, opacity: 0.6 },
    textStyle: { color: axisColor, fontFamily, fontSize: Math.max(9, fontSize - 2) },
    showDetail: false
  }] : [];
  return {
    dataZoom: [...slider, {
      id: 'lcards-zoom',
      type: 'inside',
      xAxisIndex: 0,
      filterMode: 'none',
      zoomOnMouseWheel: 'ctrl',
      moveOnMouseMove: false,
      moveOnMouseWheel: false,
      preventDefaultMouseMove: false
    }].reverse(),
    toolbox: showToolbar
      ? {
          show: true,
          right: 8,
          top: 0,
          itemSize: 14,
          iconStyle: { borderColor: axisColor },
          feature: {
            dataZoom: { yAxisIndex: false, filterMode: 'none', title: { zoom: 'Zoom', back: 'Back' } },
            // not ECharts' `restore`: that puts back the first option, data and all
            myResetZoom: {
              show: true,
              title: 'Reset zoom',
              icon: 'path://M4,12a8,8,0,1,0,2.34-5.66M4,4V9H9',
              onclick: (/** @type {any} */ _model, /** @type {any} */ api) => api.dispatchAction({ type: 'dataZoom', dataZoomId: 'lcards-zoom', start: 0, end: 100 })
            },
            saveAsImage: { title: 'Save as image', backgroundColor: 'transparent', name: 'lcards-chart' }
          }
        }
      : {
          show: true,
          top: Number.MAX_SAFE_INTEGER,
          left: Number.MAX_SAFE_INTEGER,
          iconStyle: { opacity: 0 },
          feature: { dataZoom: { yAxisIndex: false, filterMode: 'none', showTitle: false } }
        }
  };
}

/**
 * @typedef {Object} BuildArgs
 * @property {Record<string, any>} config
 * @property {Record<string, any>} style
 * @property {Array<Record<string, any>>} series - display series (name, unit resolved)
 * @property {Array<Array<{t: number, v: any}>|undefined>} points
 * @property {{start: number, end: number}|null} [span]
 * @property {[number, number]} [size]
 * @property {any} [hass]
 * @property {(style: Record<string, any>) => Record<string, any>} [resolveStyle] - theme token resolution
 * @property {Element|null} [element] - where CSS variables are read (a view or section theme)
 * @property {any} [timeline] - TimelineContext (chart-timeline.js)
 * @property {Array<any>} [bands] - state bands (normalizeStateBands)
 * @property {Array<{min: number, max: number, label?: string, color?: string, opacity?: number}>} [valueBands] - value bands, their values known
 * @property {Array<Array<{t: number, v: any}>|undefined>} [bandPoints]
 * @property {number|null} [cursorBearing] - a wind rose's: where the wind blows from at the cursor's time
 * @property {boolean} [reducedMotion]
 * @property {boolean} [split] - a chart with `split`: drawn split now (the card's toggle), else joined
 */

/**
 * Build the ECharts option for a chart.
 * @param {BuildArgs} args
 * @returns {Record<string, any>}
 */
export function buildChartOptions({
  config, style, series, points, span = null, size = [400, 200], hass, resolveStyle,
  element = null, timeline, bands = [], bandPoints = [], reducedMotion = false, split = undefined, valueBands = [], cursorBearing = null
}) {
  const chartType = chartTypeOf(config);
  const variant = chartVariantOf(config);
  const build = familyBuilder(chartType, variant);
  if (!build) throw new Error(`Chart type '${chartType}'${variant ? ` (${variant})` : ''} is not available in this build`);

  let resolvedStyle = resolveStyle ? resolveStyle(style ?? {}) : (style ?? {});
  const fontFamily = resolvedStyle.typography?.font_family;
  if (typeof fontFamily === 'string' && fontFamily.includes('var(')) {
    resolvedStyle = { ...resolvedStyle, typography: { ...resolvedStyle.typography, font_family: expandCssVars(fontFamily, element) } };
  }
  const time = timeAxisData({ config, span, points, hass });
  /** @type {import('./echarts/style.js').BuildContext} */
  const ctx = {
    chartType,
    variant,
    config,
    style: resolvedStyle,
    series,
    points: time.points,
    span,
    axis: time.axis,
    wallClock: time.wallClock,
    timeZone: time.timeZone ?? undefined,
    hass,
    color: (value, fallback) => {
      const source = value ?? fallback;
      if (source === null || source === undefined) return source;
      if (typeof source !== 'string') return source;
      const resolved = resolveColor(source, { concrete: true, element, fallback: null })
        ?? (fallback !== undefined && fallback !== value ? resolveColor(fallback, { concrete: true, element, fallback: fallback }) : source);
      // canvas can't draw a variable nobody defined: use the default instead of nothing
      if (typeof resolved === 'string' && resolved.includes('var(')) {
        const usable = typeof fallback === 'string' && fallback !== source ? resolveColor(fallback, { concrete: true, element, fallback: null }) : null;
        return usable && !usable.includes('var(') ? usable : UNRESOLVED_COLOR;
      }
      return resolved;
    },
    size,
    reducedMotion,
    timeline,
    bands,
    bandPoints,
    cursorBearing
  };

  const option = build(ctx);

  if (X_AXIS_CHART_TYPES.has(chartType)) {
    // Thresholds, the zero line and state bands ride on one series of their own.
    const lines = chartType === 'rangeBar' || chartType === 'heatmap' ? [] : thresholdLines(ctx);
    const runs = bands.length
      ? buildBandRuns({
          bands,
          points: timeAxisData({ config, span, points: bandPoints, hass }).points,
          ctx: timeline ?? defaultTimelineContext()
        })
      : [];
    const vertical = chartType === 'bar';
    // (bands of values where thresholds are drawn: on the first value axis)
    const levels = ['bar', 'rangeBar', 'heatmap'].includes(chartType) ? [] : valueBands.filter((b) => Number.isFinite(b.min) && Number.isFinite(b.max) && b.max > b.min);
    if (lines.length || runs.length || levels.length) {
      option.series.push(marksSeries(ctx, { lines: vertical ? [] : lines, areas: vertical ? [] : [...bandAreas(ctx, runs), ...valueBandAreas(ctx, levels)] }));
    }
    if (!vertical) stretchToLines(option, [...lines, ...levels.flatMap((b) => [{ yAxis: b.min, label: { show: false } }, { yAxis: b.max, label: { show: false } }])]);
    if (chartType !== 'bar' && (config.xaxis_type ?? 'datetime') !== 'category') {
      Object.assign(option, zoomAndToolbox(ctx));
      // room under the plot for the slider
      if (resolvedStyle.display?.zoom_slider === true && option.grid && !Array.isArray(option.grid)) {
        option.grid.bottom = Number(option.grid.bottom ?? 8) + 30;
      }
    } else if (resolvedStyle.display?.toolbar) {
      option.toolbox = { show: true, right: 8, top: 0, feature: { saveAsImage: { title: 'Save as image', backgroundColor: 'transparent' } } };
    }
  }

  // cursor: a line at a time of its own (a timeline's hour), on a series of its own so it moves alone
  const cursor = cursorSeries({ config, hass, color: ctx.color, text: textBasics(ctx) });
  if (cursor && X_AXIS_CHART_TYPES.has(chartType) && chartType !== 'bar' && (config.xaxis_type ?? 'datetime') !== 'category') option.series.push(cursor);

  // split and join: every series on a grid of its own, laid over each other or in cells
  const cells = splitCells(series);
  if (splitAllowed(config, new Set(cells).size)) {
    applySplit(option, {
      split: split ?? config.split?.start === true,
      cells,
      size,
      config,
      series,
      colors: series.map((_, i) => option.series?.find((/** @type {any} */ e) => e.id === `s${i}`)?.color),
      text: textBasics(ctx)
    });
  }

  // raw ECharts options: each source's own on its series, then the chart's
  series.forEach((s, i) => {
    if (!isObject(s.echarts_options)) return;
    const own = resolveRawColors(s.echarts_options, ctx.color);
    for (const entry of option.series ?? []) {
      // its own series (a range's two lines), not the live point
      if (entry.id === `s${i}` || (String(entry.id).startsWith(`s${i}-`) && entry.id !== `s${i}-live`)) mergeEchartsOptions(entry, own);
    }
  });
  const raw = resolvedStyle.echarts_options;
  if (isObject(raw)) {
    const { series: rawSeries, ...rest } = resolveRawColors(raw, ctx.color);
    mergeEchartsOptions(option, rest);
    // `series`: an object applies to every data series, a list to the data series in order
    if (rawSeries !== undefined) {
      const data = (option.series ?? []).filter((/** @type {any} */ e) => /^s\d+$/.test(String(e.id)));
      mergeEchartsOptions(data, rawSeries);
    }
  }
  return option;
}

/** @param {any} value */
const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * Merge raw ECharts options into the card's option, the way ECharts itself
 * reads them: objects merge key by key; a list merges item by item (extra items
 * are added); an object where the card has a list (`yAxis`, `xAxis`, ...)
 * applies to every item, so `yAxis: { min: 0 }` sets every y axis. Mutates
 * and returns `target`.
 * @param {any} target
 * @param {any} source
 * @returns {any}
 */
export function mergeEchartsOptions(target, source) {
  if (Array.isArray(target)) {
    if (Array.isArray(source)) {
      source.forEach((item, i) => {
        if (isObject(item) && isObject(target[i])) mergeEchartsOptions(target[i], item);
        else if (item !== undefined) target[i] = item;
      });
    } else if (isObject(source)) {
      for (const item of target) if (isObject(item)) mergeEchartsOptions(item, source);
    }
    return target;
  }
  if (!isObject(target) || !isObject(source)) return source;
  for (const [key, value] of Object.entries(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const current = target[key];
    if ((isObject(value) || Array.isArray(value)) && (isObject(current) || Array.isArray(current))) {
      target[key] = mergeEchartsOptions(current, value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

/**
 * A CSS value with its var() references expanded (canvas text can't read CSS
 * variables: a font family of `var(--lcars-font, 'Antonio')` would draw in the
 * default font). Reads custom properties from `element`, else uses fallbacks.
 * @param {string} value
 * @param {Element|null} element
 * @param {number} [depth]
 * @returns {string}
 */
export function expandCssVars(value, element, depth = 0) {
  if (typeof value !== 'string' || !value.includes('var(') || depth > 8) return value;
  let out = '';
  let i = 0;
  while (i < value.length) {
    const start = value.indexOf('var(', i);
    if (start < 0) { out += value.slice(i); break; }
    out += value.slice(i, start);
    let level = 0;
    let end = start + 4;
    for (; end < value.length; end++) {
      if (value[end] === '(') level++;
      else if (value[end] === ')') { if (level === 0) break; level--; }
    }
    const inner = value.slice(start + 4, end);
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma < 0 ? '' : inner.slice(comma + 1).trim();
    let own = '';
    try {
      own = element && typeof getComputedStyle === 'function' ? getComputedStyle(element).getPropertyValue(name).trim() : '';
    } catch {
      own = '';
    }
    out += expandCssVars(own || fallback, element, depth + 1);
    i = end + 1;
  }
  return out.replace(/^\s*,\s*/, '').replace(/,\s*,/g, ',');
}

/**
 * Colours in style.echarts_options (CSS variables, theme tokens) made concrete.
 * @param {any} value
 * @param {(value: any, fallback?: any) => any} color
 * @returns {any}
 */
function resolveRawColors(value, color) {
  if (Array.isArray(value)) return value.map((v) => resolveRawColors(v, color));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveRawColors(v, color)]));
  }
  if (typeof value === 'string' && (value.includes('var(') || value.startsWith('theme:'))) return color(value, value);
  return value;
}
