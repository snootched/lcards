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
 * A row may name a variant of a type (`polarBar:wind_rose`, chart-types.js
 * CHART_TYPE_VARIANTS): it then applies to that variant only. A type's row
 * covers all its variants, except the options VARIANT_EXCLUDES takes away.
 *
 * @module charts/chart-type-options
 */

import { VALID_CHART_TYPES, CHART_TYPE_VARIANTS } from './chart-types.js';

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
/** Charts that draw one value per series (the latest, or with statistics the total over the window): no time axis */
export const LATEST_VALUE_TYPES = new Set(['pie', 'donut', 'polarArea', 'radialBar', 'radar', 'treemap', 'gauge', 'barRace', 'sunburst', 'sankey']);
const LATEST = [...LATEST_VALUE_TYPES];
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
    sync_group: except(ALL, LATEST),
    yaxis: CART,
    // split into a small chart per series (not horizontal bars)
    'split.start': except(MIXED, ['bar']),
    'split.chip': except(MIXED, ['bar']),
    'split.columns': except(MIXED, ['bar']),
    'split.same_scale': except(MIXED, ['bar']),
    state_bands: STATE_BANDS,
    value_bands: REFERENCE_LINES,
    // how many series are drawn, for a layout to read
    count_key: CART,
    // a line at a time of its own, on a time axis
    // (on a wind rose: a mark at the rim, at that time's direction)
    'cursor.offset': [...STATE_BANDS, 'heatmap', 'polarBar:wind_rose'],
    'cursor.color': [...STATE_BANDS, 'polarBar:wind_rose'],

    // colours
    'style.colors.series': except(ALL, ['treemap']),
    // candles take their own up and down colours only
    'style.colors.stroke': [...except(CART, ['candlestick']), ...PIES, 'radar'],
    'style.colors.fill': [...except(CART, ['candlestick', 'boxPlot']), 'radar'],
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
    'style.stroke.width': [...except(CART, ['candlestick']), 'rangeBar', ...PIES, 'radar'],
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
    'style.bar.track': ['bar', 'column'],
    // blocks on bars and columns
    'style.bar.segments.size': ['bar', 'column'],
    'style.bar.segments.gap': ['bar', 'column'],

    // markers and grid
    'style.markers.size': [...MARKERS, 'radar', 'scatter3D'],
    // a ripple on each line, area and scatter series' newest point (not horizontal bars)
    'style.markers.live': except(MIXED, ['bar']),
    // a dot that runs along each line's recent stretch on a new value: line and area
    // series, also a line series on a column or scatter chart (not horizontal bars)
    'style.markers.tracer.length': except(MIXED, ['bar']),
    'style.markers.tracer.duration': except(MIXED, ['bar']),
    'style.markers.tracer.repeat': except(MIXED, ['bar']),
    'style.markers.tracer.tail': except(MIXED, ['bar']),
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
    // on a 24-hour clock: the rings' values
    'style.yaxis.show_range': CART,
    'style.yaxis.labels.show': [...CART, 'rangeBar', 'heatmap', 'polarBar'],
    'style.yaxis.labels.width': [...CART, 'rangeBar', 'heatmap'],
    'style.yaxis.border.show': CART,
    'style.yaxis.ticks.show': CART,
    'style.yaxis.decimals': except(ALL, ['rangeBar']),

    // reference lines
    'style.zero_line': REFERENCE_LINES,
    'style.zero_line_color': REFERENCE_LINES,
    'style.thresholds': REFERENCE_LINES,

    // legend, labels, tooltip
    // on a calendar: its colour scale
    'style.legend.show': [...LEGEND, 'calendar'],
    'style.legend.position': LEGEND,
    'style.legend.show_icon': LEGEND,
    'style.legend.align': LEGEND,
    'style.legend.font_size': LEGEND,
    'style.legend.text_transform': LEGEND,
    'style.data_labels.show': DATA_LABELS,
    'style.data_labels.offset_y': CART,
    // at the end of each line or area series, also a line series on a column or
    // scatter chart (not horizontal bars)
    'style.data_labels.end': except(MIXED, ['bar']),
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
    // gauges, dials and bar races always animate their updates (charts/chart-live-updates.js)
    'style.animation.value_tween.enabled': except(ALL, ['gauge', 'radialBar', 'barRace']),
    'style.animation.value_tween.duration': except(ALL, ['gauge', 'radialBar', 'barRace']),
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
    'style.box_plot.color': ['boxPlot'],
    'style.gauge.percent': ['radialBar'],
    'style.gauge.start_angle': ['radialBar', 'gauge'],
    'style.gauge.end_angle': ['radialBar', 'gauge'],
    'style.gauge.total': ['radialBar'],
    'style.gauge.hollow': ['radialBar'],
    'style.gauge.min': ['gauge'],
    'style.gauge.max': ['gauge'],
    'style.timeline.group_rows': ['rangeBar'],
    'style.timeline.show_labels': ['rangeBar'],
    'style.radar.min': ['radar'],
    'style.radar.shape': ['radar'],
    'style.radar.bands': ['radar'],
    'style.pie.border_radius': ['pie', 'donut', 'polarArea'],
    'style.pie.gap': ['pie', 'donut', 'polarArea'],
    'style.pie.start_angle': ['pie', 'donut', 'polarArea'],
    'style.pie.end_angle': ['pie', 'donut', 'polarArea'],
    'style.pie.hollow': ['donut'],
    'style.calendar.orient': ['calendar'],
    'style.gauge.needle': ['gauge'],
    'style.gauge.progress': ['gauge'],
    'style.gauge.ticks': ['gauge'],
    'style.treemap.gap': ['treemap'],
    'style.treemap.border_radius': ['treemap'],
    'style.sunburst.border_radius': ['sunburst'],
    'style.sunburst.labels.rotate': ['sunburst'],
    'style.radar.max': ['radar'],
    'style.sunburst.levels': ['sunburst'],
    'style.sankey.boxes': ['sankey'],
    'style.sankey.levels': ['sankey'],
    'style.sankey.untracked': ['sankey'],
    'style.sankey.untracked_name': ['sankey'],
    'style.sankey.total_name': ['sankey'],
    'style.sankey.orient': ['sankey'],
    'style.sankey.nodes.align': ['sankey'],
    'style.sankey.nodes.width': ['sankey'],
    'style.sankey.nodes.gap': ['sankey'],
    'style.sankey.nodes.color_by': ['sankey'],
    'style.sankey.links.color': ['sankey'],
    'style.sankey.links.curveness': ['sankey'],
    'style.bar_race.max_items': ['barRace'],
    'style.heatmap.same_scale': ['heatmap'],
    'style.grid3d.rotate': THREE_D,
    'style.grid3d.colors': ['bar3D', 'surface'],
    'style.grid3d.camera_distance': ['bar3D', 'surface', 'scatter3D'],
    'style.grid3d.rows': ['bar3D', 'surface'],
    'style.surface.wireframe': ['surface'],

    // one variant each
    'style.wind_rose.directions': ['polarBar:wind_rose'],
    'style.wind_rose.speeds': ['polarBar:wind_rose'],
    'style.wind_rose.calm': ['polarBar:wind_rose']
};

/**
 * Options a variant does not use although its chart type's row lists them.
 * @type {Record<string, {style?: readonly string[], source?: readonly string[]}>}
 */
export const VARIANT_EXCLUDES = {
    // colours by speed range, shares in percent; a mean of compass degrees means nothing
    'polarBar:wind_rose': {
        style: ['style.yaxis.decimals'],
        source: ['group_by', 'color', 'opacity']
    },
    // no total box on a ring, and none of the flow's look but the flow colour (chord.js draws its own ring)
    'sankey:chord': {
        // links.color works on the ring too (2026-12-18)
        style: ['style.sankey.total_name', 'style.sankey.orient', 'style.sankey.nodes.align', 'style.sankey.nodes.width',
            'style.sankey.nodes.gap', 'style.sankey.nodes.color_by', 'style.sankey.links.curveness']
    }
};

/**
 * The key a chart type and variant go by in the tables: the type, or
 * `<type>:<variant>` for a variant other than the default.
 * @param {string} type
 * @param {string|undefined} variant
 */
function kindOf(type, variant) {
    return variant && variant !== CHART_TYPE_VARIANTS[type]?.[0] && CHART_TYPE_VARIANTS[type]?.includes(variant) ? `${type}:${variant}` : type;
}

/**
 * Whether a table row applies to a type and variant.
 * @param {readonly string[]} types
 * @param {string} type
 * @param {string} kind
 */
const rowApplies = (types, type, kind) => types.includes(kind) || types.includes(type);

/**
 * Per-source options (sources[] keys) and the chart types they apply to.
 * The source itself (entity, statistics, data source, target) applies to all.
 * @type {Record<string, readonly string[]>}
 */
export const SOURCE_OPTION_CHART_TYPES = {
    name: ALL,
    unit: except(ALL, ['rangeBar']),
    float_precision: except(ALL, ['rangeBar', 'polarBar', 'sunburst', 'themeRiver']),
    group_by: except(ALL, ['rangeBar', ...LATEST]),
    type: MIXED,
    curve: LINES,
    stroke_width: [...LINES, 'boxPlot'],
    stroke_dash: LINES,
    color: except(ALL, ['radar']),
    opacity: [...MIXED, 'rangeArea', 'boxPlot', ...PIES, 'polarBar', ...THREE_D],
    yaxis_id: CART,
    stack: MIXED,
    marks: [...MIXED, 'candlestick', 'boxPlot'],
    part_of: ['sankey'],
    feeds: ['sankey'],
    path: ['sunburst'],
    states: ['rangeBar'],
    min_duration: ['rangeBar'],
    visible: CART,
    compare: CART,
    echarts_options: ALL
};

/**
 * Whether an option does anything on a chart type.
 * @param {string} path - a key of OPTION_CHART_TYPES (style.* path or card key)
 * @param {string|undefined} chartType - default line
 * @param {string} [variant] - the config's chart_variant
 * @returns {boolean} true for an option the table doesn't know (shown rather than hidden)
 */
export function optionApplies(path, chartType, variant) {
    const type = chartType ?? 'line';
    const kind = kindOf(type, variant);
    if (VARIANT_EXCLUDES[kind]?.style?.includes(path)) return false;
    const types = OPTION_CHART_TYPES[path];
    return !types || rowApplies(types, type, kind);
}

/**
 * Whether a per-source option does anything on a chart type.
 * @param {string} key - a key of SOURCE_OPTION_CHART_TYPES
 * @param {string|undefined} chartType - default line
 * @param {number} [index] - the source's place: per-source raw options on a one-series chart apply to the first only
 * @param {string} [variant] - the config's chart_variant
 * @returns {boolean}
 */
export function sourceOptionApplies(key, chartType, index = 0, variant = undefined) {
    const type = chartType ?? 'line';
    const kind = kindOf(type, variant);
    if (key === 'echarts_options' && SINGLE_SERIES_TYPES.has(type) && index > 0) return false;
    if (VARIANT_EXCLUDES[kind]?.source?.includes(key)) return false;
    const types = SOURCE_OPTION_CHART_TYPES[key];
    return !types || rowApplies(types, type, kind);
}

/**
 * What an unset option is on a chart type, where that differs from the schema's
 * one default (the studio shows this, so a field shows what is drawn). Read from
 * the families' code; undefined when the schema default is right.
 * @param {string} path
 * @param {{chart_type?: string, chart_variant?: string, sources?: any[], style?: Record<string, any>}} config
 * @returns {any}
 */
export function optionDefault(path, config) {
    const type = config?.chart_type ?? 'line';
    const several = (config?.sources?.length ?? 0) > 1;
    switch (path) {
        case 'style.legend.show':
            // the speed ranges
            if (type === 'polarBar' && config?.chart_variant === 'wind_rose') return true;
            if (['pie', 'donut', 'polarArea', 'themeRiver', 'calendar'].includes(type)) return true;
            if (['radialBar', 'gauge', 'polarBar', 'bar3D', 'line', 'area', 'bar', 'column', 'scatter', 'rangeArea', 'candlestick', 'boxPlot'].includes(type)) return several;
            return false;
        case 'style.data_labels.show':
            return ['treemap', 'sankey', 'sunburst'].includes(type);
        case 'style.data_labels.font_size': {
            const base = Number(config?.style?.typography?.font_size ?? 12);
            return ['heatmap', 'rangeBar'].includes(type) ? base - 2 : base;
        }
        case 'style.fill.opacity':
            return ({ rangeArea: 0.35, radar: 0.35, polarArea: 0.8, polarBar: 0.9, themeRiver: 0.85, sankey: 0.45, barRace: 1, rangeBar: 1, bar3D: 1, surface: 1, scatter3D: 1 })[type] ?? 0.7;
        case 'style.stroke.width':
            return ({ rangeArea: 1, rangeBar: 0 })[type] ?? 2;
        case 'style.stroke.curve':
            return type === 'rangeArea' ? 'straight' : 'smooth';
        case 'style.xaxis.labels.show':
            return type !== 'barRace';
        case 'style.markers.size':
            return ['scatter', 'scatter3D'].includes(type) ? 6 : 0;
        case 'style.markers.stroke.width':
            return type === 'scatter' ? 0 : 2;
        case 'style.legend.font_size':
            return Number(config?.style?.typography?.font_size ?? 12) + 2;
        case 'style.gauge.hollow':
            return 65;
        case 'style.pie.hollow':
            return 60;
        case 'style.display.tooltip.theme':
            return config?.style?.theme?.mode === 'light' ? 'light' : 'dark';
        default:
            return undefined;
    }
}
