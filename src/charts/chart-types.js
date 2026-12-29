/**
 * The chart card's chart types, what each one draws, and the small defaults the
 * card needs before its chart code loads. Engine-neutral: the card, the studio,
 * the schema and the option builders read these.
 *
 * @module charts/chart-types
 */

/** Every `chart_type` the card accepts (LCARdS vocabulary). */
export const VALID_CHART_TYPES = Object.freeze([
  'line',
  'area',
  'bar',          // horizontal bars
  'column',       // vertical bars
  'pie',
  'donut',
  'radar',
  'heatmap',
  'radialBar',    // gauges
  'rangeBar',     // timelines
  'polarArea',
  'treemap',
  'rangeArea',
  'scatter',
  'candlestick',
  'boxPlot',
  'calendar',     // a day grid coloured by value
  'sankey',       // flows from box to box
  'polarBar',     // a 24-hour clock of bars
  'gauge',        // a needle dial
  'barRace',      // a live ranking
  'sunburst',     // rings by floor, area, device
  'themeRiver',   // bands flowing over time
  'bar3D',        // 3D bars, hour of day by day
  'surface',      // the same grid as a 3D sheet
  'scatter3D'     // three sources as x, y and z
]);
// variants of a type: CHART_TYPE_VARIANTS below

/** Chart types that show each series' latest value instead of a history. */
export const LATEST_VALUE_CHART_TYPES = new Set(['pie', 'donut', 'radialBar', 'polarArea']);

/** Chart types drawn against time (their x axis is the window). */
export const TIME_AXIS_CHART_TYPES = new Set(['line', 'area', 'bar', 'column', 'scatter', 'heatmap', 'rangeArea', 'rangeBar', 'candlestick', 'boxPlot', 'themeRiver']);

/** Chart types with an x axis of their own (zoom, the toolbox, thresholds and state bands). */
export const X_AXIS_CHART_TYPES = new Set(['line', 'area', 'bar', 'column', 'scatter', 'heatmap', 'rangeArea', 'rangeBar', 'candlestick', 'boxPlot']);

/** Chart types the cartesian builder draws (an x axis, one or more y axes). */
export const CARTESIAN_CHART_TYPES = new Set(['line', 'area', 'bar', 'column', 'scatter', 'rangeArea', 'candlestick', 'boxPlot']);

/** Chart types that can split into a small chart per series (config `split`, echarts/split.js). */
export const SPLIT_CHART_TYPES = new Set(['line', 'area', 'column', 'scatter']);

/**
 * The small chart each series goes to when a chart splits: one each, but what was recorded and what
 * is forecast of one thing (the same name, entity or place, and reading) stay together.
 * @param {any[]} series
 * @returns {number[]} for each series the number of its small chart, from 0
 */
export function splitCells(series) {
  /** @type {Map<string, number>} */
  const cells = new Map();
  return (series ?? []).map((s, i) => {
    const source = s?.entity ?? s?.place;
    const key = source && s.name ? JSON.stringify([s.name, source, s.placeSource, s.attribute]) : `series ${i}`;
    if (!cells.has(key)) cells.set(key, cells.size);
    return /** @type {number} */ (cells.get(key));
  });
}

/**
 * Whether a chart can split: it has `split`, is a line, area, column or scatter
 * chart with two series or more, and one y axis.
 * @param {Record<string, any>} config
 * @param {number} seriesCount
 * @returns {boolean}
 */
export function splitAllowed(config, seriesCount) {
  if (!config?.split || typeof config.split !== 'object') return false;
  if (!SPLIT_CHART_TYPES.has(chartTypeOf(config))) return false;
  if (Array.isArray(config.yaxis) && config.yaxis.length > 1) return false;
  return seriesCount >= 2;
}

/** A valid chart type, or 'line'. */
export function chartTypeOf(config) {
  const type = config?.chart_type || 'line';
  return VALID_CHART_TYPES.includes(type) ? type : 'line';
}

/**
 * Chart types that draw in more than one way (`chart_variant`), and their
 * variants, the default first. A variant changes what the data means (a wind
 * rose reads direction and speed pairs), so it is a card key next to
 * chart_type, not a style key a rule could patch.
 * @type {Readonly<Record<string, readonly string[]>>}
 */
export const CHART_TYPE_VARIANTS = Object.freeze({
  polarBar: Object.freeze(['clock', 'wind_rose']),
  sankey: Object.freeze(['flow', 'chord'])
});

/**
 * The config's variant when its chart type lists it, else the type's default,
 * else undefined (a type without variants).
 * @param {Record<string, any>|null|undefined} config
 * @returns {string|undefined}
 */
export function chartVariantOf(config) {
  const variants = CHART_TYPE_VARIANTS[chartTypeOf(config)];
  if (!variants) return undefined;
  const variant = config?.chart_variant;
  return variants.includes(variant) ? variant : variants[0];
}

/**
 * The chart type, with the variant when it is not the type's default:
 * `polarBar`, `polarBar:wind_rose`. What the loader and the option tables key on.
 * @param {Record<string, any>|null|undefined} config
 * @returns {string}
 */
export function chartKindOf(config) {
  const type = chartTypeOf(config);
  const variant = chartVariantOf(config);
  return variant && variant !== CHART_TYPE_VARIANTS[type]?.[0] ? `${type}:${variant}` : type;
}

/**
 * Behaviour defaults the chart card registers with CoreConfigManager, which
 * merges them under the user config. No xaxis_type: a merged default would
 * look like the user's choice, and the builders pick the axis per chart type
 * when it is unset (category for horizontal bars, datetime for time charts).
 */
export const CHART_CARD_DEFAULTS = Object.freeze({
  chart_type: 'line',
  height: 300
});

/** A rolling window in a sync_group ends on the next whole minute, the same on every member. */
export const SYNC_WINDOW_STEP_MS = 60_000;

/**
 * Style baseline from the theme's components.chart tokens, so minimal configs
 * get LCARS colours and typography. User style is merged on top of this.
 *
 * @param {(path: string) => any} getToken - Token lookup (null/undefined when missing)
 * @param {Record<string, any>} [userStyle] - the card's own style: with theme.mode light the
 *   theme's (light) axis colour is left out, so the axes take light mode's dark text
 * @returns {Record<string, any>} Partial style
 */
export function chartStyleDefaults(getToken, userStyle = {}) {
  /** @type {Record<string, any>} */
  const defaults = {};
  const seriesColors = getToken('components.chart.colors');
  const gridColor = getToken('components.chart.gridColor');
  const axisColor = getToken('components.chart.axisColor');
  const strokeWidth = getToken('components.chart.strokeWidth');
  const fontFamily = getToken('components.chart.fontFamily');
  const fontSize = getToken('components.chart.fontSize');
  if (seriesColors != null) defaults.colors = { series: seriesColors };
  if (gridColor != null) defaults.colors = { ...defaults.colors, grid: gridColor };
  // a light chart writes its axes in light mode's dark text (2026-12-06 upgrade test: the
  // theme's light axis colour won over it, so theme.mode light left the axes unreadable)
  if (axisColor != null && userStyle?.theme?.mode !== 'light') defaults.colors = { ...defaults.colors, axis: { x: axisColor, y: axisColor } };
  if (strokeWidth != null) defaults.stroke = { width: strokeWidth };
  if (fontFamily != null) defaults.typography = { font_family: fontFamily };
  if (fontSize != null) defaults.typography = { ...defaults.typography, font_size: fontSize };
  return defaults;
}

