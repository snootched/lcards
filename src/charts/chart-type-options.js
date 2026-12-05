/**
 * Which chart types each option does something for: what the chart studio and
 * its series editor show for a chart type. Taken from the code that draws them
 * (src/charts/echarts/families, style.js, chart-options-builder.js); audited
 * 2026-12-05. A new option needs a row here, or the guard test fails
 * (tests/charts/chart-type-options.test.js).
 *
 * Line, area, column, bar and scatter charts let each series be drawn as another
 * of those (a series `type`), so options for lines, areas, bars and markers
 * apply to all five.
 *
 * @module charts/chart-type-options
 */

import { VALID_CHART_TYPES } from './chart-types.js';

const ALL = VALID_CHART_TYPES;
/** Charts whose series can each be a line, area, column, bar or scatter. */
const MIXED = ['line', 'area', 'bar', 'column', 'scatter'];
/** The cartesian family: MIXED and the range, candle and box charts. */
const CART = [...MIXED, 'rangeArea', 'candlestick', 'boxPlot'];
/** Charts that draw lines or areas (stroke curve and dash). */
const LINES = [...MIXED, 'rangeArea'];
/** Charts that draw markers on their points. */
const MARKERS = [...MIXED, 'rangeArea'];
const PIES = ['pie', 'donut', 'polarArea'];
const THREE_D = ['bar3D', 'surface', 'scatter3D'];
/** Charts with a legend (style.legend): rangeBar, treemap, calendar, sankey, barRace, sunburst, surface and scatter3D draw none. */
const LEGEND = [...CART, 'heatmap', ...PIES, 'radialBar', 'radar', 'gauge', 'polarBar', 'themeRiver', 'bar3D'];
/** Charts with data labels (style.data_labels.show). */
const DATA_LABELS = [...CART, 'heatmap', ...PIES, 'treemap', 'sankey', 'sunburst'];
/** Charts with an axis coloured by style.colors.axis.x. */
const AXIS_X = [...CART, 'rangeBar', 'heatmap', 'radar', 'calendar', 'gauge', 'barRace', 'polarBar', 'themeRiver', ...THREE_D];
/** Charts whose fill follows style.fill.type (solid, gradient, image, pattern). */
const FILL_TYPE = [...MIXED, 'rangeArea', ...PIES, 'radar'];
/** Charts whose fill is see-through by style.fill.opacity. */
const FILL_OPACITY = [...MIXED, 'rangeArea', 'boxPlot', 'rangeBar', ...PIES, 'radar', 'sankey', 'barRace', 'polarBar', 'themeRiver', ...THREE_D];
/** Charts that draw thresholds and the zero line (not bar, rangeBar or heatmap). */
const REFERENCE_LINES = ['line', 'area', 'column', 'scatter', 'rangeArea', 'candlestick', 'boxPlot'];
/** Charts that draw state bands (a horizontal bar chart loads them but can't draw them). */
const STATE_BANDS = ['line', 'area', 'column', 'scatter', 'rangeArea', 'rangeBar', 'candlestick', 'boxPlot'];
/** Charts with a time axis that zooms. */
const ZOOM = ['line', 'area', 'column', 'scatter', 'rangeArea', 'candlestick', 'boxPlot', 'rangeBar', 'heatmap'];
/** Charts that draw one series from the first source only (per-source raw options apply to the first). */
export const SINGLE_SERIES_TYPES = new Set(['pie', 'donut', 'polarArea', 'radialBar', 'radar', 'treemap', 'calendar', 'sankey', 'gauge', 'barRace', 'sunburst', 'themeRiver', 'surface', 'scatter3D']);

const except = (/** @type {readonly string[]} */ list, /** @type {string[]} */ out) => list.filter((t) => !out.includes(t));

/**
 * Chart options (style.* paths and card keys) and the chart types they apply to.
 * @type {Record<string, readonly string[]>}
 */
export const OPTION_CHART_TYPES = {
    // time and axes
    graph_span: ALL,
    'span.start': ALL,
    'span.end': ALL,
    'span.offset': ALL,
    sync_group: ALL,
    yaxis: CART,
    state_bands: STATE_BANDS,

    // colours
    'style.colors.series': ALL,
    'style.colors.stroke': [...CART, ...PIES, 'radar'],
    'style.colors.fill': [...CART, 'radar'],
    'style.colors.background': ALL,
    'style.colors.foreground': ALL,
    'style.colors.grid': except(ALL, [...PIES, 'radialBar', 'treemap', 'sankey', 'sunburst']),
    'style.colors.marker.fill': MARKERS,
    'style.colors.marker.stroke': MARKERS,
    'style.colors.axis.x': AXIS_X,
    'style.colors.axis.y': [...CART, 'rangeBar', 'heatmap'],
    'style.colors.axis.border': CART,
    'style.colors.axis.ticks': CART,
    'style.colors.legend.default': LEGEND,
    'style.colors.legend.items': LEGEND,
    'style.colors.data_labels': [...CART, ...PIES],
    'style.colors.candlestick.up': ['candlestick'],
    'style.colors.candlestick.down': ['candlestick'],

    // stroke and fill
    'style.stroke.width': [...CART, 'rangeBar', ...PIES, 'radar'],
    'style.stroke.curve': LINES,
    'style.stroke.dash_array': LINES,
    'style.fill.type': FILL_TYPE,
    'style.fill.opacity': FILL_OPACITY,
    'style.fill.image': FILL_TYPE,
    'style.fill.gradient.type': FILL_TYPE,
    'style.fill.gradient.shade': FILL_TYPE,
    'style.fill.gradient.shade_intensity': FILL_TYPE,
    'style.fill.gradient.opacity_from': FILL_TYPE,
    'style.fill.gradient.opacity_to': FILL_TYPE,
    'style.bar.border_radius': ['bar', 'column', 'barRace'],

    // markers and grid
    'style.markers.size': [...MARKERS, 'radar', 'scatter3D'],
    'style.markers.shape': [...MARKERS, 'scatter3D'],
    'style.markers.stroke.width': MARKERS,
    'style.grid.show': [...CART, 'rangeBar', 'barRace', 'polarBar', 'themeRiver'],
    'style.grid.stroke_dash_array': [...CART, 'radar', 'barRace'],
    'style.grid.row_colors': except(CART, ['bar']),
    'style.grid.column_colors': except(CART, ['bar']),

    // axes
    'style.xaxis.labels.show': [...CART, 'rangeBar', 'heatmap', 'radar', 'barRace'],
    'style.xaxis.labels.rotate': CART,
    'style.xaxis.border.show': [...CART, 'rangeBar', 'heatmap'],
    'style.xaxis.ticks.show': [...CART, 'rangeBar'],
    'style.yaxis.labels.show': [...CART, 'rangeBar', 'heatmap'],
    'style.yaxis.labels.width': [...CART, 'rangeBar', 'heatmap'],
    'style.yaxis.border.show': CART,
    'style.yaxis.ticks.show': CART,
    'style.yaxis.decimals': except(ALL, ['rangeBar']),

    // reference lines
    'style.zero_line': REFERENCE_LINES,
    'style.zero_line_color': REFERENCE_LINES,
    'style.thresholds': REFERENCE_LINES,

    // legend, labels, tooltip
    'style.legend.show': LEGEND,
    'style.legend.position': LEGEND,
    'style.legend.align': LEGEND,
    'style.legend.font_size': LEGEND,
    'style.data_labels.show': DATA_LABELS,
    'style.data_labels.offset_y': CART,
    'style.data_labels.font_size': [...DATA_LABELS, 'rangeBar'],
    'style.display.tooltip.show': ALL,
    'style.display.tooltip.theme': ALL,

    // theme, animation, typography, display
    'style.theme.mode': ALL,
    'style.theme.monochrome.enabled': except(ALL, ['treemap']),
    'style.theme.monochrome.color': except(ALL, ['treemap']),
    'style.theme.monochrome.shade_to': except(ALL, ['treemap']),
    'style.theme.monochrome.shade_intensity': except(ALL, ['treemap']),
    'style.animation.preset': ALL,
    'style.typography.font_family': ALL,
    'style.typography.font_size': ALL,
    'style.formatters.xaxis_label': [...CART, 'rangeBar', 'heatmap'],
    'style.formatters.yaxis_label': CART,
    'style.formatters.tooltip': [...CART, 'rangeBar'],
    'style.display.toolbar': [...CART, 'rangeBar', 'heatmap'],
    'style.display.zoom_slider': ZOOM,
    'style.renderer': ALL,
    'style.echarts_options': ALL,

    // one chart type each
    'style.color': ['boxPlot'],
    'style.value_format': ['radialBar'],
    'style.gauge_start_angle': ['radialBar', 'gauge'],
    'style.gauge_end_angle': ['radialBar', 'gauge'],
    'style.gauge_total': ['radialBar'],
    'style.gauge_hollow': ['radialBar'],
    'style.gauge_min': ['gauge'],
    'style.gauge_max': ['gauge'],
    'style.group_rows': ['rangeBar'],
    'style.show_labels': ['rangeBar'],
    'style.sunburst.levels': ['sunburst'],
    'style.bar_race.max_items': ['barRace'],
    'style.grid3d.rotate': THREE_D,
    'style.grid3d.rows': ['bar3D', 'surface'],
    'style.surface.wireframe': ['surface']
};

/**
 * Per-source options (sources[] keys) and the chart types they apply to.
 * The source itself (entity, statistics, data source, target) applies to all.
 * @type {Record<string, readonly string[]>}
 */
export const SOURCE_OPTION_CHART_TYPES = {
    name: except(ALL, ['sankey']),
    unit: except(ALL, ['rangeBar']),
    float_precision: except(ALL, ['rangeBar', 'polarBar', 'sunburst', 'themeRiver']),
    group_by: except(ALL, ['rangeBar']),
    type: MIXED,
    curve: LINES,
    stroke_width: [...LINES, 'boxPlot'],
    stroke_dash: LINES,
    color: except(ALL, ['radar']),
    opacity: [...MIXED, 'rangeArea', 'boxPlot', ...PIES, 'polarBar', ...THREE_D],
    yaxis_id: CART,
    stack: MIXED,
    marks: MIXED,
    from: ['sankey'],
    to: ['sankey'],
    path: ['sunburst'],
    states: ['rangeBar'],
    min_duration: ['rangeBar'],
    echarts_options: ALL
};

/**
 * Whether an option does anything on a chart type.
 * @param {string} path - a key of OPTION_CHART_TYPES (style.* path or card key)
 * @param {string|undefined} chartType - default line
 * @returns {boolean} true for an option the table doesn't know (shown rather than hidden)
 */
export function optionApplies(path, chartType) {
    const types = OPTION_CHART_TYPES[path];
    return !types || types.includes(chartType ?? 'line');
}

/**
 * Whether a per-source option does anything on a chart type.
 * @param {string} key - a key of SOURCE_OPTION_CHART_TYPES
 * @param {string|undefined} chartType - default line
 * @param {number} [index] - the source's place: per-source raw options on a one-series chart apply to the first only
 * @returns {boolean}
 */
export function sourceOptionApplies(key, chartType, index = 0) {
    const type = chartType ?? 'line';
    if (key === 'echarts_options' && SINGLE_SERIES_TYPES.has(type) && index > 0) return false;
    const types = SOURCE_OPTION_CHART_TYPES[key];
    return !types || types.includes(type);
}
