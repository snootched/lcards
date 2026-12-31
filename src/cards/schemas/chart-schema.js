/**
 * Chart Card Schema
 *
 * Older flat and ApexCharts-era keys are declared deprecated and converted by
 * charts/chart-config-migration.js.
 *
 * Complete schema for LCARdS Chart Card with nested configuration:
 * - 13+ nested property groups (colors, stroke, fill, markers, grid, legend, etc.)
 * - Comprehensive x-ui-hints for GUI editor
 * - Drawn with Apache ECharts (style.echarts_options for raw options)
 * - Simple template-based formatters
 *
 * @see doc/cards/chart/index.md (user docs), doc/architecture/charts.md
 */

import { withDynamicValues, followsText, whenSettingSchema, whenFormSchema, mapRangeValueSchema } from './dynamic-values-schema.js';

/** Whether a series is drawn: a switch on a console key takes one line out of a chart of several and puts it back */
const sourceVisibleSchema = {
    anyOf: [{ type: 'boolean' }, whenSettingSchema],
    default: true,
    description: 'false leaves this series out of the chart (its line and its legend name). { when: { ... } } draws it while an entity or a console key meets the condition, so a switch takes one line out of a chart of several and puts it back. Default true.',
    examples: [false, { when: { key: 'deck.dew_point', state: true, default: true } }]
};
import { scoped } from './scoped.js';
import { simpleColorSchema, stateColorSchema, cardIdSchema, tagsSchema, dataSourcesSchema, cardHeightSchema, cardWidthSchema, cardMinHeightSchema, cardMinWidthSchema, cardMaxHeightSchema, cardMaxWidthSchema, cardOverflowSchema, cardOverflowXSchema, cardOverflowYSchema, cardZIndexSchema, cardLevelProperties, triggersUpdateSchema, haTargetSchema, haTargetFilterSchema } from './common-schemas.js';
import { CHART_TYPE_VARIANTS } from '../../charts/chart-types.js';

/**
 * Get complete chart card schema with nested structure
 * @param {Object} [options] - Schema options
 * @param {Array<string>} [options.availableAnimationPresets] - Animation preset names
 * @returns {Object} Complete chart schema
 */
export function getChartSchema(options = {}) {
    const {
        availableAnimationPresets = [
            'lcars_standard',
            'lcars_dramatic',
            'lcars_minimal',
            'lcars_realtime',
            'lcars_alert',
            'none'
        ]
    } = options;

    // ============================================================================
    // REUSABLE DEFINITIONS
    // ============================================================================

    // Color array schema
    const colorArraySchema = {
        type: 'array',
        items: simpleColorSchema,
        description: 'Array of colour values for multiple series',
        examples: [['#FF9900', '#99CCFF', '#FFCC00']]
    };

    // Valid chart types, in the order the editor lists them (the same set as
    // charts/chart-types.js VALID_CHART_TYPES: tests/charts/chart-type-options.test.js)
    const VALID_CHART_TYPES = [
        'line',
        'area',
        'bar',
        'column',
        'scatter',
        'pie',
        'donut',
        'heatmap',
        'radialBar',
        'radar',
        'polarArea',
        'treemap',
        'rangeBar',
        'rangeArea',
        'candlestick',
        'boxPlot',
        'calendar',
        'sankey',
        'polarBar',
        'gauge',
        'barRace',
        'sunburst',
        'themeRiver',
        'bar3D',
        'surface',
        'scatter3D'
    ];

    const SPAN_UNITS = ['minute', 'hour', 'day', 'week', 'month', 'year'];
    const DURATION_PATTERN = '^\\d+(\\.\\d+)?\\s*(s|sec|m|min|h|hour|d|day|w|week|mo|month|y|year)s?$';

    // Display options shared by entity and DataSource series
    const seriesDisplayProperties = {
        name: { type: 'string', description: 'Legend name (default: entity friendly name or source id)' },
        unit: { type: 'string', description: 'Unit shown in tooltips and axis labels (default: entity unit_of_measurement)' },
        float_precision: { type: 'number', minimum: 0, maximum: 6, description: 'Decimal places in tooltips' },
        type: {
            type: 'string',
            enum: ['line', 'area', 'bar', 'column', 'scatter', 'blocks', 'arrows', 'auto'],
            description: 'Per-series chart type for mixed charts. auto picks it by the kind of data: a line for a number, columns for an amount, columns of what each hour added for a counter, blocks for words (on, open) and for an index, arrows for a direction. Two kinds are for a series alone: blocks draws a value held for a time as a block, brighter for higher and written where it changes (an index such as air quality or UV, or a word such as on or open); arrows draws a direction in degrees, such as wind_bearing, as arrows under the plot that point the way it blows. Neither takes part in the value axis'
        },
        curve: {
            type: 'string',
            enum: ['smooth', 'straight', 'stepline', 'monotoneCubic'],
            description: 'Line interpolation for this series'
        },
        stroke_width: { type: 'number', minimum: 0, maximum: 20, description: 'Line width for this series' },
        stroke_dash: { type: 'number', minimum: 0, maximum: 20, description: 'Dash length for this series (0 = solid)' },
        color: {
            oneOf: [stateColorSchema.oneOf[0], { ...stateColorSchema.oneOf[1], properties: { ...stateColorSchema.oneOf[1].properties, map_range: mapRangeValueSchema } }],
            description: 'Series colour (overrides style.colors.series). On a line or area, a colour by value: above:N, below:N, between:N:M (and at_least:N, at_most:N), with default for the rest. { map_range: { key } } follows a console key.'
        },
        opacity: { type: 'number', minimum: 0, maximum: 1, description: 'Fill opacity for area and bar series; how see-through the 3D charts are' },
        yaxis_id: { type: 'string', description: 'Id of the yaxis[] entry this series uses' },
        stack: { type: 'string', description: 'Stack name: series with the same stack are drawn on top of each other (line, area, column, bar, scatter). Stack grouped series so their points line up' },
        marks: {
            type: 'array',
            items: { type: 'string', enum: ['min', 'max', 'average', 'last', 'source'] },
            description: 'Mark this series\' lowest and highest points, its average (a dashed line) and its latest value. On a candlestick and a box plot only average is drawn. source: on the forecast of a place, a thin line with the name of the weather source that carries it on where the one before it ends'
        },
        echarts_options: { type: 'object', description: 'Apache ECharts series options for this series alone, merged over what the card sets' },
        part_of: { type: 'string', description: 'sankey: the box this series is part of (a room, a circuit, another series by its name): a flow from that box to this one. A name no series has makes a box of its own' },
        feeds: { type: 'string', description: 'sankey: the box this series supplies (grid or solar feeding the house): a flow from this one into that box, drawn on the left. The total box\'s name (Total) feeds everything at the top' },
        path: {
            type: 'array',
            items: { type: 'string' },
            description: 'sunburst: the rings this series sits in, from the middle out (instead of its floor and area in Home Assistant)'
        },
        group_by: {
            type: 'object',
            description: 'Bucket points into fixed time intervals. minmax, box and ohlc produce the data rangeArea, boxPlot and candlestick charts need.',
            properties: {
                func: {
                    type: 'string',
                    enum: ['avg', 'min', 'max', 'first', 'last', 'sum', 'median', 'delta', 'diff', 'minmax', 'box', 'ohlc'],
                    default: 'avg',
                    description: 'How each bucket is reduced'
                },
                duration: {
                    type: 'string',
                    pattern: DURATION_PATTERN,
                    description: 'Bucket length, e.g. 10min, 1h, 1d',
                    examples: ['10min', '1h']
                },
                fill: {
                    type: 'string',
                    enum: ['null', 'last', 'zero'],
                    default: 'last',
                    description: 'Value for empty buckets: leave a gap, repeat the last value, or zero'
                }
            },
            required: ['duration'],
            additionalProperties: false
        }
    };

    // One chart series. anyOf (not oneOf): a canonical DataSource item also fits
    // the legacy branch; the first (current) branch that matches wins.
    const seriesSchema = {
        anyOf: [
            {
                type: 'object',
                title: 'Entity series',
                properties: {
                    entity: {
                        type: 'string',
                        format: 'entity',
                        pattern: '^[a-z_]+\\.[a-z0-9_]+$',
                        description: 'Entity to plot (history is fetched from Home Assistant)'
                    },
                    attribute: { type: 'string', description: 'Plot this attribute instead of the state' },
                    statistics: {
                        type: 'object',
                        description: 'Use long-term statistics instead of state history (sensors with a state_class)',
                        properties: {
                            type: {
                                type: 'string',
                                enum: ['mean', 'min', 'max', 'sum', 'state', 'change'],
                                default: 'mean',
                                description: 'Which statistic to plot'
                            },
                            period: {
                                type: 'string',
                                enum: ['5minute', 'hour', 'day', 'week', 'month'],
                                default: 'hour',
                                description: 'Statistics period'
                            }
                        },
                        additionalProperties: false
                    },
                    ...seriesDisplayProperties,
                    color: {
                        ...stateColorSchema,
                        description: 'Series colour (overrides style.colors.series). On a line or area, a colour by value: above:N, below:N, between:N:M (and at_least:N, at_most:N), with default for the rest. On a rangeBar timeline it colours the bars: one colour, or a colour per state (an exact state such as heat, then active, inactive, unavailable, then default). States it leaves out take the theme\'s state colours, as Home Assistant\'s history does.'
                    },
                    states: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'rangeBar: the states to draw, leaving gaps for the rest. Exact states (heat, playing), the words active, inactive and unavailable (unknown too) as Home Assistant splits an entity\'s states, or for a number a range: above:N, below:N, between:N:M. Default: every state.',
                        examples: [['heat', 'cool'], ['active']]
                    },
                    min_duration: {
                        type: 'string',
                        pattern: DURATION_PATTERN,
                        description: 'rangeBar: a state that lasts less than this joins the run before it (hides a thermostat flickering for seconds), e.g. 30s, 5min.',
                        examples: ['30s', '5min']
                    },
                    visible: sourceVisibleSchema
                },
                required: ['entity'],
                additionalProperties: false
            },
            {
                type: 'object',
                title: 'DataSource series',
                properties: {
                    datasource: { type: 'string', description: 'Name of a DataSource (in data_sources or defined by another card)' },
                    buffer: { type: 'string', description: 'Processor key to plot instead of the raw values' },
                    ...seriesDisplayProperties,
                    visible: sourceVisibleSchema
                },
                required: ['datasource'],
                additionalProperties: false
            },
            {
                type: 'string',
                deprecated: true,
                'x-replacement': '{ entity: ... } or { datasource: ... }',
                description: 'Legacy: entity id or DataSource name'
            },
            {
                type: 'object',
                title: 'Legacy DataSource reference',
                deprecated: true,
                'x-replacement': '{ datasource, buffer, name, type }',
                properties: {
                    datasource: { type: 'string' },
                    id: { type: 'string' },
                    name: { type: 'string' },
                    buffer: { type: 'string' },
                    key: { type: 'string' },
                    type: { type: 'string' },
                    yaxis: { type: 'number' }
                },
                additionalProperties: false
            }
        ]
    };

    // A weather entity's forecast, and an entity that comes from a console key. A source
    // with the key and no entity of its own is a branch of its own (the same properties).
    {
        const entityBranch = /** @type {Record<string, any>} */ (seriesSchema.anyOf[0]);
        entityBranch.properties.forecast = {
            type: 'object',
            description: 'Plot a weather entity\'s forecast in place of its history: one value per forecast entry, ahead of now. attribute names the reading (default temperature). Give the chart a window that runs ahead, such as graph_span: 48h with span: { start: hour }.',
            properties: {
                type: {
                    type: 'string',
                    enum: ['hourly', 'twice_daily', 'daily'],
                    default: 'hourly',
                    description: 'Which forecast: hourly (about two days with most integrations), twice_daily or daily (about a week). The entity must offer it.'
                }
            },
            additionalProperties: false
        };
        entityBranch.properties.entity_key = {
            type: 'string',
            pattern: '^[a-z0-9_.-]{1,64}$',
            description: 'A key of the card\'s console that holds the entity id to plot (the card needs console). While the key has no value the source plots entity, or nothing when it has none. A value that is not an entity id plots nothing.',
            examples: ['place.weather']
        };
        entityBranch.properties.attribute_key = {
            type: 'string',
            pattern: '^[a-z0-9_.-]{1,64}$',
            description: 'A key of the card\'s console that holds the attribute to plot, for a chart that shows one reading at a time (the card needs console). While the key has no value the source plots attribute.',
            examples: ['deck.reading']
        };
        /** @type {any[]} */ (seriesSchema.anyOf).splice(1, 0, { ...entityBranch, title: 'Entity from a console key', required: ['entity_key'] });
    }

    // A place of LCARdS Config: its weather, recorded or forecast, from every source it links
    {
        const { entity, statistics: _statistics, attribute, forecast, ...rest } = /** @type {Record<string, any>} */ (seriesSchema.anyOf[0].properties);
        const placeBranch = {
            type: 'object',
            title: 'Weather at a place',
            properties: {
                place: { type: 'string', pattern: '^[a-z0-9_]{1,64}$', description: 'The id of a place set up in LCARdS Config > Weather > Places: the source plots its weather, put together from every source the place links. Without forecast it plots what was recorded.', examples: ['toronto'] },
                place_key: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', description: 'A key of the card\'s console that holds the place\'s id (the card needs console). While the key has no value the source plots place.', examples: ['place'] },
                attribute: { ...attribute, description: 'The reading to plot, named as a weather entity names it (temperature, wind_speed, pressure ...), condition for the sky, or sun for day and night there (above_horizon and below_horizon, on a rangeBar timeline). Default: temperature; on a rangeBar timeline the sky.' },
                forecast: {
                    ...forecast,
                    description: 'Plot the place\'s forecast in place of what was recorded: one value per forecast entry, ahead of now.',
                    properties: { ...forecast.properties, record: { type: 'boolean', default: false, description: 'Start with what was recorded, up to now: one series through past and future, such as a row of a heatmap (give it a group_by of an hour).' } }
                },
                compare: {
                    anyOf: [{ type: 'boolean' }, {
                        type: 'object',
                        properties: {
                            when: { ...whenFormSchema, description: 'Compare them while this holds: a key of the card\'s console or an entity, or a list that all have to hold. Without it: always.' },
                            count_key: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', description: 'A key of the card\'s console that gets how many weather sources the place has for the reading, whether they are compared or not. Kept on this page, not saved.', examples: ['deck.sources.temperature'] }
                        },
                        additionalProperties: false
                    }],
                    default: false,
                    description: 'Draw a line for each weather source of the place that has the reading, named by the source, in place of the one line put together from them all. The lines take the chart\'s colours in turn (style.colors.series), and the legend starts with the source\'s name and how many there are.',
                    examples: [true, { when: { key: 'deck.compare.temperature', state: true, default: false } }]
                },
                entity: { ...entity, description: 'What the source plots while the place is not in the list of LCARdS Config' },
                ...rest
            },
            additionalProperties: false
        };
        /** @type {any[]} */ (seriesSchema.anyOf).splice(2, 0, { ...placeBranch, required: ['place'] }, { ...placeBranch, title: 'Weather at a place from a console key', required: ['place_key'] });
    }

    // A source that picks its entities in Home Assistant (a label, area, device, floor):
    // one series per entity, each named by it and coloured from the palette, so no name or color
    {
        const entityBranch = /** @type {Record<string, any>} */ (seriesSchema.anyOf[0].properties);
        const { name: _name, ...display } = seriesDisplayProperties;
        /** @type {any[]} */ (seriesSchema.anyOf).splice(1, 0, {
            type: 'object',
            title: 'Series from Home Assistant',
            properties: {
                target: { ...haTargetSchema, description: "Home Assistant's target: one series per entity it includes (a label on the entity, its device or its area; areas, devices, floors, entities). Each series is named by its entity and takes the next palette colour." },
                filter: haTargetFilterSchema,
                attribute: entityBranch.attribute,
                statistics: entityBranch.statistics,
                sort: {
                    type: 'string',
                    enum: ['name', 'state', 'none'],
                    default: 'name',
                    description: 'Order of the series: name (friendly name), state (current value, low to high) or none (as Home Assistant lists them)'
                },
                max_items: { type: 'integer', minimum: 1, description: 'At most this many series (the first ones after sorting)' },
                ...display,
                color: {
                    ...stateColorSchema,
                    description: 'rangeBar timeline: a colour per state (an exact state such as heat, then active, inactive, unavailable, then default) for every series. A single colour is not used: each series takes the next palette colour.'
                },
                states: entityBranch.states,
                min_duration: entityBranch.min_duration
            },
            required: ['target'],
            additionalProperties: false
        });
    }

    // A band behind the series that a place of LCARdS Config gives: by its id, or by a console key
    const placeForms = (/** @type {string} */ title, /** @type {Record<string, any>} */ look, /** @type {string} */ what) => ['place', 'place_key'].map((key) => ({
        type: 'object',
        title: key === 'place' ? title : `${title} from a console key`,
        properties: {
            place: { type: 'string', pattern: '^[a-z0-9_]{1,64}$', description: `The id of a place set up in LCARdS Config > Weather > Places. ${what}`, examples: ['toronto'] },
            place_key: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', description: 'A key of the card\'s console that holds the place\'s id (the card needs console). While the key has no value the band is place\'s.', examples: ['place'] },
            ...look
        },
        required: [key],
        additionalProperties: false
    }));
    const valueBandLook = {
        label: { type: 'string', description: 'Text at the band\'s right end, followed by its two values' },
        color: { ...simpleColorSchema, description: 'The band\'s colour. Default: the theme\'s grey.' },
        opacity: { type: 'number', minimum: 0, maximum: 1, default: 0.2, description: 'How strongly the band is shaded (0 to 1)' }
    };

    // ============================================================================
    // MAIN SCHEMA
    // ============================================================================

    // number settings may follow an entity ({ map_range }): dynamic-values-schema.js
    return withDynamicValues({
        $schema: 'http://json-schema.org/draft-07/schema#',
        $id: 'https://github.com/snootched/lcards/schemas/chart-schema',
        title: 'LCARdS Chart Card Configuration',
        description: 'Complete configuration schema for lcards-chart custom card (v1.18.0+ nested structure)',
        type: 'object',
        properties: {

            // ====================================================================
            // HOME ASSISTANT REQUIRED PROPERTIES
            // ====================================================================

            type: {
                type: 'string',
                const: 'custom:lcards-chart',
                description: 'Home Assistant card type identifier (required)',
                'x-ui-hints': {
                    hidden: true
                }
            },
            // rules, sounds, variables, zones, debug_zones: card-level, as on every card (LCARdSCard base)
            ...cardLevelProperties,
            triggers_update: triggersUpdateSchema,

            // ====================================================================
            // CORE PROPERTIES
            // ====================================================================

            id: {
                ...cardIdSchema,
                description: 'Custom card ID for rule targeting (optional - auto-generated if omitted)',
                'x-ui-hints': {
                    label: 'Card ID',
                    helper: 'Unique identifier for targeting with rules (auto-generated if not specified)',
                    selector: {
                        text: {
                            placeholder: 'chart-main'
                        }
                    }
                }
            },

            tags: {
                ...tagsSchema,
                'x-ui-hints': {
                    label: 'Tags',
                    helper: 'Tags for grouping and targeting multiple cards with rules',
                    selector: {
                        select: {
                            multiple: true,
                            custom_value: true
                        }
                    },
                    examples: ['dashboard-main', 'temperature-monitors', 'energy']
                }
            },

            // ====================================================================
            // SERIES AND TIME WINDOW
            // ====================================================================

            sources: {
                type: 'array',
                description: 'Chart series. Each item plots an entity (history or long-term statistics), every entity of a Home Assistant label, area or device ({ target }), or a named DataSource buffer.',
                items: seriesSchema,
                'x-ui-hints': {
                    label: 'Series',
                    helper: 'Edit series in Chart Studio',
                    examples: [
                        [{ entity: 'sensor.indoor_temp', name: 'Indoor' }, { entity: 'sensor.outdoor_temp', name: 'Outdoor' }],
                        [{ entity: 'sensor.power', statistics: { type: 'max', period: 'day' } }],
                        [{ datasource: 'temp', buffer: 'smoothed', name: 'Smoothed' }]
                    ]
                }
            },

            count_key: {
                type: 'string',
                pattern: '^[a-z0-9_.-]{1,64}$',
                description: 'A console key that gets how many names the chart draws now: the series whose visible holds and that have a value in the window. Series of one name (a record and its forecast) count once, and arrows under a line do not count. With it a layout can close the chart\'s row while it has none. The key with .from_h after it gets the time of the first value drawn, in hours from now. It belongs to this page: it is not saved. Needs console on the card.',
                examples: ['deck.shown.temperature'],
                'x-ui-hints': { label: 'Count key', helper: 'A key of the card\'s console that gets how many names are drawn', selector: { text: {} } }
            },
            sync_group: {
                type: 'string',
                description: 'A name shared by chart cards that move together: hovering one shows the same time on all of them (a cursor line, and the tooltips of charts with the same time window), and their plots line up (y-axis labels at least 60 px wide). Dragging across one to zoom zooms the others, each with a reset that resets them all. Timelines (rangeBar) show the cursor line only. A rolling window ends on the next whole minute so the members match.',
                examples: ['climate']
            },
            state_bands: {
                type: 'array',
                description: 'An entity\'s states shaded behind the series, a band for each stretch of time it held one (a thermostat heating behind its temperature), or the nights at a place of LCARdS Config. Time charts only (line, area, column, scatter, rangeArea, rangeBar, candlestick, boxPlot).',
                items: {
                    anyOf: [{
                        type: 'object',
                        title: 'An entity\'s states',
                        properties: {
                            entity: {
                                type: 'string',
                                format: 'entity',
                                pattern: '^[a-z_]+\\.[a-z0-9_]+$',
                                description: 'The entity whose states are shaded (its history is fetched from Home Assistant)'
                            },
                            attribute: { type: 'string', description: 'Shade this attribute\'s values instead of the state (hvac_action: heating, cooling)' },
                            states: {
                                type: 'array',
                                items: { type: 'string' },
                                default: ['active'],
                                description: 'The states to shade: exact states (heat, playing), the words active, inactive and unavailable (unknown too) as Home Assistant splits an entity\'s states, or for a number a range: above:N, below:N, at_least:N, at_most:N, between:N:M (a light\'s brightness above 50). Default: active, so an off thermostat leaves no band.',
                                examples: [['heat', 'cool'], ['active', 'unavailable'], ['above:50']]
                            },
                            min_duration: {
                                type: 'string',
                                pattern: DURATION_PATTERN,
                                description: 'A state that lasts less than this joins the run before it (hides a few seconds of flicker), e.g. 30s, 5min.',
                                examples: ['30s', '5min']
                            },
                            color: {
                                ...stateColorSchema,
                                description: 'Band colour: one colour, or a colour per state (an exact state such as heat, then active, inactive, unavailable, then default). States it leaves out take the theme\'s state colours, as Home Assistant\'s history does.'
                            },
                            opacity: { type: 'number', minimum: 0, maximum: 1, default: 0.2, description: 'How strongly the bands are shaded (0 to 1)' },
                            label: { type: 'boolean', default: false, description: 'true writes the state at the top of each band' }
                        },
                        required: ['entity'],
                        additionalProperties: false
                    }, ...placeForms('The nights at a place', {
                        states: { type: 'array', items: { type: 'string', enum: ['below_horizon', 'above_horizon'] }, default: ['below_horizon'], description: 'below_horizon (the nights) or above_horizon (the days), as Home Assistant\'s sun entity says it. Default: the nights.' },
                        color: { ...simpleColorSchema, description: 'The shade\'s colour. Default: the theme\'s grey.' },
                        opacity: { type: 'number', minimum: 0, maximum: 1, default: 0.2, description: 'How strongly the bands are shaded (0 to 1)' }
                    }, 'The nights there are shaded, worked out from its position, in the hours ahead too.')]
                },
                examples: [[{ entity: 'climate.hall', states: ['heat', 'cool'], label: true }]]
            },
            value_bands: {
                type: 'array',
                description: 'Ranges of values shaded across the plot behind the series: a comfort zone, or at a place of LCARdS Config the day\'s normal low and high temperature. The value axis stretches to show them. The first Y axis\' values.',
                items: {
                    anyOf: [{
                        type: 'object',
                        title: 'A range of values',
                        properties: {
                            min: { type: 'number', description: 'The band\'s lower edge' },
                            max: { type: 'number', description: 'The band\'s upper edge' },
                            ...valueBandLook
                        },
                        required: ['min', 'max'],
                        additionalProperties: false
                    }, ...placeForms('The normals at a place', valueBandLook, 'The band is the day\'s normal low to high temperature there. Drawn only where a linked weather integration reports them (Environment Canada does).')]
                },
                examples: [[{ min: 40, max: 60, label: 'Comfort' }]]
            },
            cursor: {
                type: 'object',
                description: 'A vertical line across a chart with a time axis (line, area, column, scatter, timeline), at a time of its own: offset hours from now. With an offset that follows a console key the line stands at a timeline\'s hour and moves with it, without the chart being drawn again. While it stands past the last point of the data the plot says where the data ends (NO DATA PAST and the time). Not drawn on a category axis.',
                properties: {
                    offset: {
                        type: 'number',
                        default: 0,
                        description: 'Hours from now where the line stands: 0 is now, negative is the past. Can follow a console key. A time outside the chart\'s window draws no line.',
                        examples: [0, -6, { map_range: { key: 'time.offset_h', default: 0 } }],
                        'x-ui-hints': {
                            label: 'Cursor: hours from now',
                            helper: '0 stands at now. Link it to a console key to follow a timeline.',
                            selector: { number: { mode: 'box', step: 1 } }
                        }
                    },
                    color: { ...simpleColorSchema, description: 'The line\'s colour. Default: the chart\'s text colour.' }
                },
                additionalProperties: false,
                examples: [{ offset: { map_range: { key: 'time.offset_h', default: 0 } } }]
            },
            graph_span: followsText({
                type: 'string',
                pattern: '^\\d+(\\.\\d+)?\\s*(s|sec|m|min|h|hour|d|day|w|week|mo|month|y|year)s?$',
                default: '24h',
                description: 'How much time the chart shows, e.g. 6h, 2d, 1w, 1mo (default 24h). Or { map_range: { ... } } with a time span per state of an entity or a console key: the window follows a span control',
                examples: ['24h', '7d', '1mo', { map_range: { key: 'time.span', '24h': '24h', '3d': '72h', default: '72h' } }],
                'x-ui-hints': {
                    label: 'Time span',
                    selector: { text: { placeholder: '24h' } }
                }
            }),

            span: {
                type: 'object',
                description: 'Align the time window to calendar boundaries and/or shift it',
                properties: {
                    start: {
                        type: 'string',
                        enum: SPAN_UNITS,
                        description: 'Start the window at the beginning of the current minute/hour/day/week/month/year (it then lasts graph_span)'
                    },
                    end: {
                        type: 'string',
                        enum: SPAN_UNITS,
                        description: 'End the window at the end of the current minute/hour/day/week/month/year (it then starts graph_span earlier)'
                    },
                    offset: followsText({
                        type: 'string',
                        pattern: '^[+-]\\d+(\\.\\d+)?\\s*(s|sec|m|min|h|hour|d|day|w|week|mo|month|y|year)s?$',
                        description: 'Shift the window, e.g. -1d for the same window yesterday, +48h for one that ends two days ahead. Or { map_range: { ... } } with a shift per state of an entity or a console key',
                        examples: ['-1d', '+2h', { map_range: { key: 'time.span', '24h': '+18h', '3d': '+48h', default: '+48h' } }]
                    })
                },
                additionalProperties: false
            },

            yaxis: {
                type: 'array',
                description: 'Y axes for multi-axis charts. Series pick one with yaxis_id; series without one use the first axis.',
                items: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', description: 'Axis id referenced by series yaxis_id' },
                        show: { type: 'boolean', default: true, description: 'Show this axis' },
                        opposite: { type: 'boolean', default: false, description: 'Draw the axis on the right' },
                        min: { type: 'number', description: 'Fixed minimum (omit for automatic)' },
                        max: { type: 'number', description: 'Fixed maximum (omit for automatic)' },
                        decimals: { type: 'number', minimum: 0, maximum: 6, description: 'Decimal places for axis labels' },
                        logarithmic: { type: 'boolean', default: false, description: 'A logarithmic scale (powers of ten), for values spanning several orders of magnitude; values must be above 0' }
                    },
                    required: ['id'],
                    additionalProperties: false
                },
                examples: [[{ id: 'temp' }, { id: 'humidity', opposite: true, min: 0, max: 100 }]]
            },

            data_sources: dataSourcesSchema,

            // Legacy series keys: still accepted (the card and editor migrate
            // them to sources[]) but never written by the editor.
            source: {
                type: 'string',
                deprecated: true,
                'x-replacement': 'sources: [{ entity: ... }]',
                description: 'Legacy single entity or DataSource reference'
            },
            data_source: {
                anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
                deprecated: true,
                'x-replacement': 'sources',
                description: 'Legacy alias of source/sources'
            },
            attribute: {
                type: 'string',
                deprecated: true,
                'x-replacement': 'sources[].attribute',
                description: 'Legacy attribute for source'
            },
            series_names: {
                type: 'array',
                items: { type: 'string' },
                deprecated: true,
                'x-replacement': 'sources[].name',
                description: 'Legacy legend names in sources order'
            },
            history_hours: {
                type: 'number',
                deprecated: true,
                'x-replacement': 'graph_span',
                description: 'Legacy history window in hours'
            },

            // ====================================================================
            // CHART CONFIGURATION
            // ====================================================================

            chart_type: {
                type: 'string',
                enum: VALID_CHART_TYPES,
                default: 'line',
                description: 'Chart type',
                'x-ui-hints': {
                    label: 'Chart Type',
                    helper: 'Select the type of chart to display',
                    selector: {
                        select: {
                            options: VALID_CHART_TYPES.map(type => ({
                                value: type,
                                label: type.charAt(0).toUpperCase() + type.slice(1).replace(/([A-Z])/g, ' $1')
                            }))
                        }
                    },
                    enumDescriptions: [
                        'Line chart - Best for trends over time',
                        'Area chart - Best for showing volume/magnitude',
                        'Bar chart - Horizontal bars for comparisons',
                        'Column chart - Vertical bars for comparisons',
                        'Scatter plot - Best for correlations',
                        'Pie chart - Full circle for proportions',
                        'Donut chart - Ring shape for proportions',
                        'Heatmap - Heat map grid',
                        'Radial bar - Circular progress/gauge',
                        'Radar chart - Spider/radar chart',
                        'Polar area - Directional data visualization',
                        'Treemap - Hierarchical data',
                        'Range bar - Timeline/schedule visualization',
                        'Range area - Data ranges/confidence intervals',
                        'Candlestick - Financial OHLC data',
                        'Box plot - Statistical distributions'
                    ]
                }
            },

            split: {
                type: 'object',
                description: 'Let a line, area, column or scatter chart with two series or more split into a small chart per series, in the same space, and join back, animated: a Split chip on the chart, the split-chart action or the lcards.split_chart action. The split is not saved. Left out: the chart can\'t split',
                properties: {
                    start: {
                        type: 'boolean',
                        default: false,
                        description: 'Open split (a small chart per series). Or { when: { ... } } on a console key or an entity: the chart is split while the condition holds. Default: joined',
                        'x-ui-hints': { label: 'Open split', selector: { boolean: {} } }
                    },
                    chip: {
                        type: 'boolean',
                        default: true,
                        description: 'Show the Split / Join chip on the chart (off: only actions split it). Default: on',
                        'x-ui-hints': { label: 'Split chip on the chart', selector: { boolean: {} } }
                    },
                    columns: {
                        type: 'integer',
                        minimum: 1,
                        maximum: 6,
                        default: 3,
                        description: 'Small charts across, at most: a narrow card gets fewer (each at least 160 px wide). Default: 3',
                        'x-ui-hints': { label: 'Columns', selector: { number: { min: 1, max: 6, step: 1, mode: 'slider' } } }
                    },
                    same_scale: {
                        type: 'boolean',
                        default: true,
                        description: 'One y scale for every small chart, so levels compare at a glance (off: each fits its own values). Default: on',
                        'x-ui-hints': { label: 'Same scale for every small chart', selector: { boolean: {} } }
                    }
                },
                additionalProperties: false
            },

            chart_variant: {
                type: 'string',
                enum: [...new Set(Object.values(CHART_TYPE_VARIANTS).flat())],
                description: 'How a chart type with variants draws. polarBar: clock (default, bars round a 24-hour clock) or wind_rose (direction and speed round a compass: the first series is the direction in degrees, the second the speed). sankey: flow (default, boxes and flows left to right) or chord (the same boxes as arcs round a ring, the flows as ribbons). Ignored on other chart types',
                'x-ui-hints': {
                    label: 'Variant',
                    helper: 'How this chart type draws, where it has more than one way'
                }
            },

            height: cardHeightSchema,

            width: cardWidthSchema,

            min_height: cardMinHeightSchema,

            min_width: cardMinWidthSchema,

            max_height: cardMaxHeightSchema,

            max_width: cardMaxWidthSchema,

            overflow:   cardOverflowSchema,
            overflow_x: cardOverflowXSchema,
            overflow_y: cardOverflowYSchema,
            z_index:    cardZIndexSchema,

            show_legend: {
                type: 'boolean',
                deprecated: true,
                'x-replacement': 'style.legend.show',
                description: 'Legacy legend toggle'
            },

            xaxis_type: {
                type: 'string',
                enum: ['datetime', 'category', 'numeric'],
                description: 'X-axis type. Default: category for horizontal bar charts (one time label per bar), datetime for the other time charts',
                'x-ui-hints': {
                    label: 'X-Axis Type',
                    helper: 'Type of data on the x-axis',
                    selector: {
                        select: {
                            options: [
                                { value: 'datetime', label: 'Date/Time' },
                                { value: 'category', label: 'Category' },
                                { value: 'numeric', label: 'Numeric' }
                            ]
                        }
                    }
                }
            },

            max_points: {
                type: 'number',
                deprecated: true,
                'x-replacement': 'sources[].group_by',
                description: 'Legacy point limit (never had an effect)'
            },

            // ====================================================================
            // NESTED STYLE CONFIGURATION
            // ====================================================================

            style: {
                type: 'object',
                description: 'Nested style configuration for chart appearance',
                properties: {

                    // ================================================================
                    // GROUP 1: COLORS - All color properties
                    // ================================================================

                    colors: {
                        type: 'object',
                        description: 'Complete colour configuration for all chart elements',
                        'x-ui-hints': {
                            label: 'Colours',
                            helper: 'Configure colours for all chart elements',
                            collapsible: true,
                            defaultCollapsed: false
                        },
                        properties: {
                            series: colorArraySchema,
                            stroke: colorArraySchema,
                            fill: colorArraySchema,
                            background: simpleColorSchema,
                            foreground: simpleColorSchema,
                            grid: simpleColorSchema,

                            marker: {
                                type: 'object',
                                description: 'Marker colours',
                                'x-ui-hints': {
                                    label: 'Marker Colours',
                                    helper: 'Configure fill and stroke colours for data point markers',
                                    collapsible: true,
                                    defaultCollapsed: true
                                },
                                properties: {
                                    fill: scoped({ key: '/style.markers.size', not_in: [0] }, colorArraySchema),
                                    stroke: scoped({ key: '/style.markers.size', not_in: [0] }, colorArraySchema)
                                }
                            },

                            axis: {
                                type: 'object',
                                description: 'Axis colours',
                                'x-ui-hints': {
                                    label: 'Axis Colours',
                                    helper: 'Configure colours for x-axis, y-axis, borders, and tick marks',
                                    collapsible: true,
                                    defaultCollapsed: true
                                },
                                properties: {
                                    x: simpleColorSchema,
                                    y: simpleColorSchema,
                                    border: scoped({ any: [{ key: '/style.xaxis.border.show', equals: true }, { key: '/style.yaxis.border.show', equals: true }] }, simpleColorSchema),
                                    ticks: scoped({ any: [{ key: '/style.xaxis.ticks.show', equals: true }, { key: '/style.yaxis.ticks.show', equals: true }] }, simpleColorSchema)
                                }
                            },

                            legend: {
                                type: 'object',
                                description: 'Legend colours',
                                'x-ui-hints': {
                                    label: 'Legend Colours',
                                    helper: 'Configure default legend text colour and per-series item colours',
                                    collapsible: true,
                                    defaultCollapsed: true
                                },
                                properties: {
                                    default: scoped({ key: '/style.legend.show', equals: true }, simpleColorSchema),
                                    items: scoped({ key: '/style.legend.show', equals: true }, colorArraySchema)
                                }
                            },

                            data_labels: scoped({ key: '/style.data_labels.show', equals: true }, colorArraySchema),

                            candlestick: {
                                type: 'object',
                                description: 'candlestick: candle colours (default the theme success and error colours with one series, each series\' own colour with several)',
                                properties: {
                                    up: { ...simpleColorSchema, description: 'Colour of rising candles' },
                                    down: { ...simpleColorSchema, description: 'Colour of falling candles' }
                                },
                                additionalProperties: false
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 2: STROKE - Line styling
                    // ================================================================

                    stroke: {
                        type: 'object',
                        description: 'Line stroke configuration',
                        'x-ui-hints': {
                            label: 'Stroke',
                            helper: 'Configure line width, curve, and dash pattern',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            width: {
                                type: 'number',
                                minimum: 0,
                                maximum: 10,
                                default: 2,
                                description: 'Line width in pixels. Default 2; 1 on range area, 0 (no outline) on timelines',
                                'x-ui-hints': {
                                    label: 'Width',
                                    selector: {
                                        number: {
                                            mode: 'slider',
                                            min: 0,
                                            max: 10,
                                            step: 0.5
                                        }
                                    }
                                }
                            },
                            curve: {
                                type: 'string',
                                enum: ['smooth', 'straight', 'stepline', 'monotoneCubic'],
                                default: 'smooth',
                                description: 'Line curve type. Default smooth; straight on range area',
                                'x-ui-hints': {
                                    label: 'Curve',
                                    selector: {
                                        select: {
                                            options: [
                                                { value: 'smooth', label: 'Smooth' },
                                                { value: 'straight', label: 'Straight' },
                                                { value: 'stepline', label: 'Stepline' },
                                                { value: 'monotoneCubic', label: 'Monotone Cubic' }
                                            ]
                                        }
                                    }
                                }
                            },
                            dash_array: {
                                type: 'number',
                                minimum: 0,
                                maximum: 20,
                                default: 0,
                                description: 'Dashed line pattern (0 = solid)',
                                'x-ui-hints': {
                                    label: 'Dash Pattern',
                                    selector: {
                                        number: {
                                            mode: 'slider',
                                            min: 0,
                                            max: 20,
                                            step: 1
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 3: FILL - Fill styling
                    // ================================================================

                    fill: {
                        type: 'object',
                        description: 'How areas, bars, slices and radar shapes are filled',
                        'x-ui-hints': {
                            label: 'Fill',
                            helper: 'Configure fill type, opacity, and gradients',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            type: {
                                type: 'string',
                                enum: ['solid', 'gradient', 'pattern', 'image'],
                                default: 'solid',
                                description: 'Fill type: solid, gradient, pattern (diagonal stripes; not on radar or range area charts) or image',
                                'x-ui-hints': {
                                    label: 'Type',
                                    selector: {
                                        select: {
                                            options: [
                                                { value: 'solid', label: 'Solid' },
                                                { value: 'gradient', label: 'Gradient' },
                                                { value: 'pattern', label: 'Pattern' },
                                                { value: 'image', label: 'Image' }
                                            ]
                                        }
                                    }
                                }
                            },
                            opacity: {
                                type: 'number',
                                minimum: 0,
                                maximum: 1,
                                default: 0.7,
                                description: 'How see-through fills are, 0 to 1. Default 0.7; 0.35 on range area and radar, 0.8 polar area, 0.85 theme river, 0.9 24-hour clock, 0.45 sankey links, 1 on timelines, bar races and 3D charts',
                                'x-ui-hints': {
                                    label: 'Opacity',
                                    selector: {
                                        number: {
                                            mode: 'slider',
                                            min: 0,
                                            max: 1,
                                            step: 0.1
                                        }
                                    }
                                }
                            },
                            image: {
                                type: 'string',
                                assetSource: 'image',
                                description: 'With type image: the picture that fills areas and bars, repeated: a built-in image (builtin:<name>), a path or URL (/local/stripes.png), or a Home Assistant media item (media-source://...)',
                                'x-ui-hints': { label: 'Fill image', helper: 'A picture that fills areas and bars, repeated', selector: { text: {} } }
                            },
                            gradient: {
                                type: 'object',
                                description: 'Gradient fill configuration',
                                'x-ui-hints': {
                                    label: 'Gradient',
                                    helper: 'Configure gradient fill direction, intensity, and opacity',
                                    collapsible: true,
                                    defaultCollapsed: true
                                },
                                properties: {
                                    shade: {
                                        type: 'string',
                                        enum: ['light', 'dark'],
                                        description: 'Gradient shade direction',
                                        'x-ui-hints': {
                                            label: 'Shade',
                                            helper: 'Light or dark gradient shading',
                                            selector: {
                                                select: {
                                                    options: [
                                                        { value: 'light', label: 'Light' },
                                                        { value: 'dark', label: 'Dark' }
                                                    ]
                                                }
                                            }
                                        }
                                    },
                                    type: {
                                        type: 'string',
                                        enum: ['horizontal', 'vertical', 'diagonal1', 'diagonal2'],
                                        description: 'Gradient direction',
                                        'x-ui-hints': {
                                            label: 'Type',
                                            helper: 'Direction of gradient flow',
                                            selector: {
                                                select: {
                                                    options: [
                                                        { value: 'horizontal', label: 'Horizontal' },
                                                        { value: 'vertical', label: 'Vertical' },
                                                        { value: 'diagonal1', label: 'Diagonal 1' },
                                                        { value: 'diagonal2', label: 'Diagonal 2' }
                                                    ]
                                                }
                                            }
                                        }
                                    },
shadeIntensity: {
                                        type: 'number',
                                        deprecated: true,
                                        'x-replacement': 'style.fill.gradient.shade_intensity',
                                        description: 'Renamed to shade_intensity (converted automatically)'
                                    },
                                    shade_intensity: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 1,
                                        description: 'Intensity of shading',
                                        'x-ui-hints': {
                                            label: 'Shade Intensity',
                                            helper: 'How strong the gradient shading effect is (0-1)',
                                            selector: {
                                                number: {
                                                    mode: 'slider',
                                                    min: 0,
                                                    max: 1,
                                                    step: 0.1
                                                }
                                            }
                                        }
                                    },
opacityFrom: {
                                        type: 'number',
                                        deprecated: true,
                                        'x-replacement': 'style.fill.gradient.opacity_from',
                                        description: 'Renamed to opacity_from (converted automatically)'
                                    },
                                    opacity_from: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 1,
                                        description: 'Starting opacity',
                                        'x-ui-hints': {
                                            label: 'Opacity From',
                                            helper: 'Starting opacity value for gradient (0-1)',
                                            selector: {
                                                number: {
                                                    mode: 'slider',
                                                    min: 0,
                                                    max: 1,
                                                    step: 0.1
                                                }
                                            }
                                        }
                                    },
opacityTo: {
                                        type: 'number',
                                        deprecated: true,
                                        'x-replacement': 'style.fill.gradient.opacity_to',
                                        description: 'Renamed to opacity_to (converted automatically)'
                                    },
                                    opacity_to: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 1,
                                        description: 'Ending opacity',
                                        'x-ui-hints': {
                                            label: 'Opacity To',
                                            helper: 'Ending opacity value for gradient (0-1)',
                                            selector: {
                                                number: {
                                                    mode: 'slider',
                                                    min: 0,
                                                    max: 1,
                                                    step: 0.1
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 4: MARKERS - Data point markers
                    // ================================================================

                    markers: {
                        type: 'object',
                        description: 'Data point marker configuration',
                        'x-ui-hints': {
                            label: 'Markers',
                            helper: 'Configure data point markers',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            tracer: {
                                type: ['boolean', 'object'],
                                description: 'A dot with a fading tail that runs along each line and area series\' recent stretch when a new value arrives, like a heart monitor (none with reduced motion). Drawn over the chart, so a run costs little and nothing runs at rest. true for the defaults, or { length, duration, tail, repeat }. Default: off',
                                properties: {
                                    length: {
                                        type: 'number',
                                        minimum: 0.02,
                                        maximum: 1,
                                        default: 0.25,
                                        description: 'How much of the line the dot runs along, back from the newest point, as a share of the time window (0.25: the last quarter). Default: 0.25',
                                        'x-ui-hints': { label: 'Tracer length', selector: { number: { min: 0.05, max: 1, step: 0.05, mode: 'slider' } } }
                                    },
                                    duration: {
                                        type: 'number',
                                        minimum: 200,
                                        maximum: 10000,
                                        default: 1500,
                                        description: 'How long one run takes, in ms. Default: 1500',
                                        'x-ui-hints': { label: 'Tracer run time', selector: { number: { min: 200, max: 10000, step: 100, mode: 'box', unit_of_measurement: 'ms' } } }
                                    },
                                    repeat: {
                                        type: 'number',
                                        minimum: 1000,
                                        maximum: 600000,
                                        description: 'Run again every this many ms as well as on new values, like a monitor\'s beat; none while the chart is off screen. Left out: only on new values',
                                        'x-ui-hints': { label: 'Tracer repeat', helper: 'ms between runs; empty: only on new values', selector: { number: { min: 1000, max: 60000, step: 500, mode: 'box', unit_of_measurement: 'ms' } } }
                                    },
                                    tail: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 1,
                                        default: 0.3,
                                        description: 'The fading tail behind the dot, as a share of the run: 0 is a bare dot, 1 a tail as long as the run. Default: 0.3',
                                        'x-ui-hints': { label: 'Tracer tail', selector: { number: { min: 0, max: 1, step: 0.05, mode: 'slider' } } }
                                    }
                                },
                                additionalProperties: false
                            },
                            live: {
                                type: 'boolean',
                                default: false,
                                description: 'A rippling point on each line, area and scatter series\' newest value, so the chart reads as live (a plain dot with reduced motion). The ripple redraws the chart every frame while it is on screen. Default: off',
                                'x-ui-hints': {
                                    label: 'Live point',
                                    helper: 'A rippling point on the newest value of each line, area and scatter series',
                                    selector: { boolean: {} }
                                }
                            },
                            size: {
                                type: 'number',
                                minimum: 0,
                                maximum: 20,
                                default: 0,
                                description: 'Marker size in pixels (0 hides the markers on line and area charts; a radar draws small dots). Default: 0, or 6 for scatter and 3D scatter charts',
                                'x-ui-hints': {
                                    label: 'Size',
                                    selector: {
                                        number: {
                                            mode: 'slider',
                                            min: 0,
                                            max: 20,
                                            step: 1
                                        }
                                    }
                                }
                            },
                            shape: scoped({ key: 'size', not_in: [0] }, {
                                type: 'string',
                                enum: ['circle', 'square', 'rect', 'diamond', 'triangle', 'star', 'cross', 'plus', 'line', 'rhombus'],
                                default: 'circle',
                                description: 'Marker shape',
                                'x-ui-hints': {
                                    label: 'Shape',
                                    selector: {
                                        select: {
                                            options: [
                                                { value: 'circle', label: 'Circle' },
                                                { value: 'square', label: 'Square' },
                                                { value: 'rect', label: 'Rectangle' },
                                                { value: 'diamond', label: 'Diamond' },
                                                { value: 'triangle', label: 'Triangle' },
                                                { value: 'star', label: 'Star' },
                                                { value: 'cross', label: 'Cross' },
                                                { value: 'plus', label: 'Plus' }
                                            ]
                                        }
                                    }
                                }
                            }),
                            stroke: {
                                type: 'object',
                                description: 'Marker stroke configuration',
                                properties: {
                                    width: scoped({ key: '../size', not_in: [0] }, {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 10,
                                        default: 2,
                                        description: 'Marker stroke width',
                                        'x-ui-hints': {
                                            label: 'Stroke Width',
                                            selector: {
                                                number: {
                                                    min: 0,
                                                    max: 10,
                                                    step: 0.5
                                                }
                                            }
                                        }
                                    })
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 5: GRID - Grid configuration
                    // ================================================================

                    grid: {
                        type: 'object',
                        description: 'Grid line configuration',
                        'x-ui-hints': {
                            label: 'Grid',
                            helper: 'Configure grid lines and colours',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            show: {
                                type: 'boolean',
                                default: true,
                                description: 'Show/hide grid lines',
                                'x-ui-hints': {
                                    label: 'Show Grid',
                                    selector: {
                                        boolean: {}
                                    }
                                }
                            },
                            opacity: {
                                type: 'number',
                                deprecated: true,
                                'x-replacement': 'an rgba/alpha() colour in style.colors.grid',
                                description: 'Never had an effect; use an rgba or alpha() colour in style.colors.grid'
                            },
                            stroke_dash_array: {
                                type: 'number',
                                minimum: 0,
                                maximum: 20,
                                default: 4,
                                description: 'Grid line dash length (0 draws solid lines). Default 4; 0 on a radar',
                                'x-ui-hints': {
                                    label: 'Dash Pattern',
                                    selector: {
                                        number: {
                                            mode: 'slider',
                                            min: 0,
                                            max: 20,
                                            step: 1
                                        }
                                    }
                                }
                            },
                            row_colors: colorArraySchema,
                            column_colors: colorArraySchema
                        }
                    },

                    // ================================================================
                    // GROUP 6: LEGEND - Legend configuration
                    // ================================================================

                    legend: {
                        type: 'object',
                        description: 'Legend configuration',
                        'x-ui-hints': {
                            label: 'Legend',
                            helper: 'Configure chart legend',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            show: {
                                type: 'boolean',
                                description: 'Show/hide legend. Default: on for pie, donut, polarArea and themeRiver, and when there is more than one series on line, area, bar, column, scatter, the range, candle and box charts, radialBar, gauge, polarBar and a stacked bar3D; off otherwise',
                                'x-ui-hints': {
                                    label: 'Show Legend',
                                    selector: {
                                        boolean: {}
                                    }
                                }
                            },
                            position: scoped({ key: 'show', equals: true }, {
                                type: 'string',
                                enum: ['top', 'right', 'bottom', 'left', 'inside'],
                                default: 'bottom',
                                description: 'Legend position. inside: over the plot, in its top corner (the left one unless align is right), where it takes no room from the plot (line, area, column, bar, scatter and the range charts; elsewhere it is the top)',
                                'x-ui-hints': {
                                    label: 'Position',
                                    selector: {
                                        select: {
                                            options: [
                                                { value: 'top', label: 'Top' },
                                                { value: 'right', label: 'Right' },
                                                { value: 'bottom', label: 'Bottom' },
                                                { value: 'left', label: 'Left' },
                                                { value: 'inside', label: 'Inside the plot' }
                                            ]
                                        }
                                    }
                                }
                            }),
                            show_icon: scoped({ key: '/style.legend.show', equals: true }, {
                                type: 'boolean',
                                default: true,
                                description: 'Show the coloured mark beside each name. false leaves the names alone, each in its colour (style.colors.legend.items): with position: inside, a title in the plot\'s corner; with position: top, a title in one line over the plot. Default true.',
                                'x-ui-hints': { label: 'Marks beside the names', selector: { boolean: {} } }
                            }),
                            horizontalAlign: {
                                type: 'string',
                                deprecated: true,
                                'x-replacement': 'style.legend.align',
                                description: 'Renamed to align (converted automatically)'
                            },
                            align: scoped([{ key: 'show', equals: true }, { key: 'position', not_in: ['left', 'right'] }], {
                                type: 'string',
                                enum: ['left', 'center', 'right'],
                                default: 'center',
                                description: 'Where a legend at the top or bottom sits: left, center or right',
                                'x-ui-hints': {
                                    label: 'Alignment',
                                    selector: {
                                        select: {
                                            options: [
                                                { value: 'left', label: 'Left' },
                                                { value: 'center', label: 'Center' },
                                                { value: 'right', label: 'Right' }
                                            ]
                                        }
                                    }
                                }
                            }),
                            font_size: scoped({ key: 'show', equals: true }, {
                                type: 'number',
                                minimum: 8,
                                maximum: 24,
                                description: 'Legend font size in pixels. Default: the base font size (style.typography.font_size) plus 2',
                                'x-ui-hints': {
                                    label: 'Font Size',
                                    selector: {
                                        number: {
                                            min: 8,
                                            max: 24,
                                            step: 1
                                        }
                                    }
                                }
                            }),
                            text_transform: scoped({ key: 'show', equals: true }, {
                                type: 'string',
                                enum: ['none', 'uppercase', 'lowercase', 'capitalize'],
                                default: 'none',
                                description: 'The case the legend writes its names in: none (as they are), uppercase, lowercase or capitalize. Only the legend: a series keeps its own name in the tooltip. For names that come from an entity, which a series\'s name would otherwise have to repeat in capitals.',
                                'x-ui-hints': {
                                    label: 'Text transform',
                                    selector: {
                                        select: {
                                            options: [
                                                { value: 'none', label: 'None' },
                                                { value: 'uppercase', label: 'Uppercase' },
                                                { value: 'lowercase', label: 'Lowercase' },
                                                { value: 'capitalize', label: 'Capitalize' }
                                            ]
                                        }
                                    }
                                }
                            })
                        }
                    },

                    // ================================================================
                    // GROUP 7: DATA LABELS - Data label configuration
                    // ================================================================

                    data_labels: {
                        type: 'object',
                        description: 'Data label configuration',
                        'x-ui-hints': {
                            label: 'Data Labels',
                            helper: 'Configure data point labels',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            show: {
                                type: 'boolean',
                                default: false,
                                description: 'Write each value on the chart (a slice\'s percentage on pies; the highest over and the lowest under each candle and box). Default: off; on for treemap, sankey and sunburst',
                                'x-ui-hints': {
                                    label: 'Show Data Labels',
                                    selector: {
                                        boolean: {}
                                    }
                                }
                            },
                            end: {
                                type: 'boolean',
                                default: false,
                                description: 'Write each line and area series\' name and newest value where its line ends, in the series\' colour (the plot leaves room on the right). Default: off',
                                'x-ui-hints': {
                                    label: 'Name and value at the end of each line',
                                    selector: { boolean: {} }
                                }
                            },
                            offsetY: {
                                type: 'number',
                                deprecated: true,
                                'x-replacement': 'style.data_labels.offset_y',
                                description: 'Renamed to offset_y (converted automatically)'
                            },
                            offset_y: scoped({ key: 'show', equals: true }, {
                                type: 'number',
                                minimum: -50,
                                maximum: 50,
                                default: 0,
                                description: 'Move the labels down in px (up with a negative value)',
                                'x-ui-hints': {
                                    label: 'Vertical Offset',
                                    selector: {
                                        number: {
                                            mode: 'slider',
                                            min: -50,
                                            max: 50,
                                            step: 1
                                        }
                                    }
                                }
                            }),
                            font_size: scoped({ key: 'show', equals: true }, {
                                type: 'number',
                                minimum: 8,
                                maximum: 24,
                                description: 'Data label font size in px. Default: the base font size (2 smaller on heatmaps and timelines)',
                                'x-ui-hints': {
                                    label: 'Font Size',
                                    selector: {
                                        number: {
                                            min: 8,
                                            max: 24,
                                            step: 1
                                        }
                                    }
                                }
                            })
                        }
                    },

                    // ================================================================
                    // GROUP 7A: XAXIS - X-axis configuration
                    // ================================================================

                    xaxis: {
                        type: 'object',
                        description: 'X-axis configuration',
                        'x-ui-hints': {
                            label: 'X-Axis',
                            helper: 'Configure horizontal axis',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            labels: {
                                type: 'object',
                                description: 'X-axis label configuration',
                                properties: {
                                    show: {
                                        type: 'boolean',
                                        default: true,
                                        description: 'Show the X axis labels (the spoke names on a radar). Default: on (off on a bar race)',
                                        'x-ui-hints': {
                                            label: 'Show Labels',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    },
                                    rotate: {
                                        type: 'number',
                                        minimum: -90,
                                        maximum: 90,
                                        default: 0,
                                        description: 'Label rotation in degrees',
                                        'x-ui-hints': {
                                            label: 'Rotation',
                                            selector: {
                                                number: {
                                                    mode: 'slider',
                                                    min: -90,
                                                    max: 90,
                                                    step: 15,
                                                    unit_of_measurement: '°'
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            border: {
                                type: 'object',
                                description: 'X-axis border configuration',
                                properties: {
                                    show: {
                                        type: 'boolean',
                                        default: false,
                                        description: 'Show/hide x-axis border',
                                        'x-ui-hints': {
                                            label: 'Show Border',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    }
                                }
                            },
                            ticks: {
                                type: 'object',
                                description: 'X-axis tick marks configuration',
                                properties: {
                                    show: {
                                        type: 'boolean',
                                        default: false,
                                        description: 'Show/hide x-axis tick marks',
                                        'x-ui-hints': {
                                            label: 'Show Ticks',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 7B: YAXIS - Y-axis configuration
                    // ================================================================

                    yaxis: {
                        type: 'object',
                        description: 'Y-axis configuration',
                        'x-ui-hints': {
                            label: 'Y-Axis',
                            helper: 'Configure vertical axis',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            show_range: {
                                type: 'boolean',
                                default: false,
                                description: 'Write the scale\'s range in the plot\'s top right corner (its lowest and highest value, with the unit when every series has the same one; beside the names when they stand over the plot with no marks), for a chart whose axis numbers are off (style.yaxis.labels.show: false). Default false.',
                                'x-ui-hints': { label: 'Range in the corner', helper: 'The scale\'s lowest and highest value, written in the plot\'s corner', selector: { boolean: {} } }
                            },
                            labels: {
                                type: 'object',
                                description: 'Y-axis label configuration',
                                properties: {
                                    show: {
                                        type: 'boolean',
                                        default: true,
                                        description: 'Show/hide y-axis labels',
                                        'x-ui-hints': {
                                            label: 'Show Labels',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    },
                                    width: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 300,
                                        description: 'Room for the y-axis labels in px; longer labels are cut. In a sync_group every chart gets this width (default 60) so their plots line up',
                                        'x-ui-hints': {
                                            label: 'Label width',
                                            selector: { number: { mode: 'box', min: 0, max: 300, unit_of_measurement: 'px' } }
                                        }
                                    }
                                }
                            },
                            border: {
                                type: 'object',
                                description: 'Y-axis border configuration',
                                properties: {
                                    show: {
                                        type: 'boolean',
                                        default: false,
                                        description: 'Show/hide y-axis border',
                                        'x-ui-hints': {
                                            label: 'Show Border',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    }
                                }
                            },
                            ticks: {
                                type: 'object',
                                description: 'Y-axis tick marks configuration',
                                properties: {
                                    show: {
                                        type: 'boolean',
                                        default: false,
                                        description: 'Show/hide y-axis tick marks',
                                        'x-ui-hints': {
                                            label: 'Show Ticks',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    }
                                }
                            },
                            decimals: {
                                type: 'number',
                                minimum: 0,
                                maximum: 10,
                                description: 'Round displayed values to N decimal places (axis labels, tooltips, and data labels)',
                                'x-ui-hints': {
                                    label: 'Decimal Places',
                                    helper: 'Round values to N decimal places. Leave unset for full precision.',
                                    selector: {
                                        number: {
                                            min: 0,
                                            max: 10,
                                            step: 1
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 8: TYPOGRAPHY - Font configuration
                    // ================================================================

                    typography: {
                        type: 'object',
                        description: 'Typography configuration',
                        'x-ui-hints': {
                            label: 'Typography',
                            helper: 'Configure fonts for chart text',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            font_family: {
                                type: 'string',
                                description: 'Font family. Default: the theme\'s chart font (the components.chart.fontFamily token, the LCARS font)',
                                'x-ui-hints': {
                                    label: 'Font Family',
                                    selector: {
                                        text: {}
                                    }
                                }
                            },
                            font_size: {
                                type: 'number',
                                minimum: 8,
                                maximum: 24,
                                default: 12,
                                description: 'Base font size',
                                'x-ui-hints': {
                                    label: 'Font Size',
                                    selector: {
                                        number: {
                                            min: 8,
                                            max: 24,
                                            step: 1
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 9: DISPLAY - Display options
                    // ================================================================

                    display: {
                        type: 'object',
                        description: 'Display options',
                        'x-ui-hints': {
                            label: 'Display',
                            helper: 'Configure toolbar and tooltip display',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            toolbar: {
                                type: 'boolean',
                                default: false,
                                description: 'Show/hide toolbar',
                                'x-ui-hints': {
                                    label: 'Show Toolbar',
                                    selector: {
                                        boolean: {}
                                    }
                                }
                            },
                            zoom_slider: {
                                type: 'boolean',
                                default: false,
                                description: 'A slider under a time chart showing the whole window, to zoom and pan by dragging its handles',
                                'x-ui-hints': { label: 'Zoom slider', selector: { boolean: {} } }
                            },
                            tooltip: {
                                type: 'object',
                                description: 'Tooltip configuration',
                                properties: {
                                    show: {
                                        type: 'boolean',
                                        default: true,
                                        description: 'Show/hide tooltip',
                                        'x-ui-hints': {
                                            label: 'Show Tooltip',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    },
                                    theme: {
                                        type: 'string',
                                        enum: ['light', 'dark'],
                                        default: 'dark',
                                        description: 'Tooltip look. Default: follows style.theme.mode (dark unless light)',
                                        'x-ui-hints': {
                                            label: 'Theme',
                                            selector: {
                                                select: {
                                                    options: [
                                                        { value: 'light', label: 'Light' },
                                                        { value: 'dark', label: 'Dark' }
                                                    ]
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 10: ANIMATION - Animation configuration
                    // ================================================================

                    animation: {
                        type: 'object',
                        description: 'Animation configuration',
                        'x-ui-hints': {
                            label: 'Animation',
                            helper: 'Configure chart animations',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            preset: {
                                type: 'string',
                                enum: availableAnimationPresets,
                                description: 'Animation preset name',
                                'x-ui-hints': {
                                    label: 'Preset',
                                    selector: {
                                        select: {
                                            options: availableAnimationPresets.map(preset => ({
                                                value: preset,
                                                // LCARS in capitals: "LCARS standard", "None"
                                                label: preset === 'none' ? 'None' : preset.replace(/^lcars_/, 'LCARS ').replace(/_/g, ' ')
                                            }))
                                        }
                                    }
                                }
                            },
                            value_tween: {
                                type: 'object',
                                description: 'Animate live data updates. Off by default: a new point draws at once, so a live chart keeps up with its sensor. When enabled, each update glides from the old values to the new ones (one canvas repaint per frame while it runs). The preset still animates the first draw and other changes. Gauges, dials and bar races always animate their updates.',
                                'x-ui-hints': {
                                    label: 'Value tween',
                                    helper: 'Glide live data updates instead of drawing them at once'
                                },
                                properties: {
                                    enabled: {
                                        type: 'boolean',
                                        default: false,
                                        description: 'Animate each live data update. Default: false (new points draw at once). Off under the operating system\'s reduced motion setting.',
                                        'x-ui-hints': {
                                            label: 'Animate live updates',
                                            helper: 'Off: new points draw at once'
                                        }
                                    },
                                    duration: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 5000,
                                        description: 'Length of each update animation in milliseconds. Default: the animation preset\'s update speed (350 for lcars_standard).',
                                        'x-ui-hints': {
                                            label: 'Duration',
                                            helper: 'Milliseconds; empty uses the preset\'s update speed',
                                            selector: { number: { min: 0, max: 5000, step: 50, mode: 'box', unit_of_measurement: 'ms' } }
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 11: THEME - Theme configuration
                    // ================================================================

                    theme: {
                        type: 'object',
                        description: 'Theme configuration',
                        'x-ui-hints': {
                            label: 'Theme',
                            helper: 'Configure chart theme settings',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            mode: {
                                type: 'string',
                                enum: ['light', 'dark'],
                                default: 'dark',
                                description: 'Theme mode',
                                'x-ui-hints': {
                                    label: 'Mode',
                                    selector: {
                                        select: {
                                            options: [
                                                { value: 'light', label: 'Light' },
                                                { value: 'dark', label: 'Dark' }
                                            ]
                                        }
                                    }
                                }
                            },
                            // Never took effect (the theme's series colours always won); ignored since 2026.11.
                            palette: {
                                type: 'string',
                                deprecated: true,
                                'x-replacement': 'style.colors.series',
                                description: 'No longer used: set series colours with style.colors.series.'
                            },
                            monochrome: {
                                type: 'object',
                                description: 'Monochrome theme configuration',
                                properties: {
                                    enabled: {
                                        type: 'boolean',
                                        default: false,
                                        description: 'Enable monochrome theme',
                                        'x-ui-hints': {
                                            label: 'Enabled',
                                            selector: {
                                                boolean: {}
                                            }
                                        }
                                    },
                                    color: simpleColorSchema,
                                    shade_to: {
                                        type: 'string',
                                        enum: ['light', 'dark'],
                                        default: 'dark',
                                        description: 'Shade direction',
                                        'x-ui-hints': {
                                            label: 'Shade To',
                                            selector: {
                                                select: {
                                                    options: [
                                                        { value: 'light', label: 'Light' },
                                                        { value: 'dark', label: 'Dark' }
                                                    ]
                                                }
                                            }
                                        }
                                    },
                                    shade_intensity: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 1,
                                        default: 0.65,
                                        description: 'Shade intensity',
                                        'x-ui-hints': {
                                            label: 'Intensity',
                                            selector: {
                                                number: {
                                                    mode: 'slider',
                                                    min: 0,
                                                    max: 1,
                                                    step: 0.05
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 12: FORMATTERS - Label and tooltip formatters
                    // ================================================================

                    formatters: {
                        type: 'object',
                        description: 'Label and tooltip formatters',
                        'x-ui-hints': {
                            label: 'Formatters',
                            helper: 'Configure label and tooltip formatting',
                            collapsible: true,
                            defaultCollapsed: true
                        },
                        properties: {
                            xaxis_label: {
                                type: 'string',
                                description: 'X-axis label format template',
                                'x-ui-hints': {
                                    label: 'X-Axis Label',
                                    helper: 'Template for x-axis labels (e.g., "HH:mm")',
                                    selector: {
                                        text: {
                                            placeholder: 'HH:mm'
                                        }
                                    },
                                    examples: ['HH:mm', 'MMM DD', 'YYYY-MM-DD HH:mm']
                                }
                            },
                            yaxis_label: {
                                type: 'string',
                                description: 'Y-axis label format template',
                                'x-ui-hints': {
                                    label: 'Y-Axis Label',
                                    helper: 'Template for y-axis labels (e.g., "{value}°C")',
                                    selector: {
                                        text: {
                                            placeholder: '{value}°C'
                                        }
                                    },
                                    examples: ['{value}°C', '{value}%', '${value}']
                                }
                            },
                            tooltip: {
                                type: 'string',
                                description: 'Tooltip format template',
                                'x-ui-hints': {
                                    label: 'Tooltip',
                                    helper: 'Template for tooltip (e.g., "{x|MMM DD HH:mm}: {y}°C")',
                                    selector: {
                                        text: {
                                            placeholder: '{x|MMM DD HH:mm}: {y}°C'
                                        }
                                    },
                                    examples: [
                                        '{x|MMM DD HH:mm}: {y}°C',
                                        '{x}: {y}',
                                        '{seriesName}: {y}'
                                    ]
                                }
                            }
                        }
                    },

                    // ================================================================
                    // GROUP 12b: REFERENCE LINES and chart-type options
                    // ================================================================

                    zero_line: {
                        type: 'boolean',
                        default: false,
                        description: 'Draw a horizontal reference line at 0'
                    },
                    zero_line_color: {
                        ...simpleColorSchema,
                        description: 'Colour of the zero line'
                    },
                    thresholds: {
                        type: 'array',
                        description: 'Horizontal reference lines at fixed values',
                        items: {
                            type: 'object',
                            properties: {
                                value: { type: 'number', description: 'Y value of the line' },
                                label: { type: 'string', description: 'Text shown on the line' },
                                color: { ...simpleColorSchema, description: 'Line and label colour' },
                                width: { type: 'number', minimum: 0, description: 'Line width (default 2)' },
                                dash: { type: 'boolean', description: 'Dashed line' },
                                opacity: { type: 'number', minimum: 0, maximum: 1, description: 'Line opacity (default 0.7)' }
                            },
                            required: ['value'],
                            additionalProperties: false
                        },
                        examples: [[{ value: 25, label: 'High', color: 'var(--lcars-red)' }]]
                    },
                    // Released flat chart-type keys, moved into one block per chart type in 2026.12.1
                    // (the card and the editor move them: chart-config-migration.js STYLE_MOVES)
                    color: { ...simpleColorSchema, deprecated: true, 'x-replacement': 'style.box_plot.color', description: 'Moved to style.box_plot.color' },
                    value_format: { type: 'string', enum: ['percent'], deprecated: true, 'x-replacement': 'style.gauge.percent', description: 'Moved to style.gauge.percent' },
                    gauge_start_angle: { type: 'number', deprecated: true, 'x-replacement': 'style.gauge.start_angle', description: 'Moved to style.gauge.start_angle' },
                    gauge_end_angle: { type: 'number', deprecated: true, 'x-replacement': 'style.gauge.end_angle', description: 'Moved to style.gauge.end_angle' },
                    gauge_total: { type: 'boolean', deprecated: true, 'x-replacement': 'style.gauge.total', description: 'Moved to style.gauge.total' },
                    group_rows: { type: 'boolean', deprecated: true, 'x-replacement': 'style.timeline.group_rows', description: 'Moved to style.timeline.group_rows' },
                    show_labels: { type: 'boolean', deprecated: true, 'x-replacement': 'style.timeline.show_labels', description: 'Moved to style.timeline.show_labels' },
                    gauge: {
                        type: 'object',
                        description: 'radialBar and gauge: the arc, the range and what the middle shows',
                        properties: {
                            start_angle: {
                                type: 'number',
                                minimum: -360,
                                maximum: 360,
                                description: 'Arc start angle, degrees clockwise from the top (default -90; -135 on a gauge)'
                            },
                            end_angle: {
                                type: 'number',
                                minimum: -360,
                                maximum: 360,
                                description: 'Arc end angle, degrees clockwise from the top (default 90; 135 on a gauge)'
                            },
                            hollow: {
                                type: 'number',
                                minimum: 0,
                                maximum: 95,
                                description: 'radialBar: the empty middle of the gauges, in percent of the radius (default 65)',
                                'x-ui-hints': { label: 'Hollow', selector: { number: { mode: 'slider', min: 0, max: 95, step: 5, unit_of_measurement: '%' } } }
                            },
                            total: { type: 'boolean', default: false, description: 'radialBar: show the sum of all gauges in the centre (with two or more series)' },
                            percent: { type: 'boolean', default: false, description: 'radialBar: show each value as a percent of its range' },
                            min: { type: 'number', description: 'gauge: the lowest value on the dial (default 0)' },
                            max: { type: 'number', description: 'gauge: the highest value on the dial (default 100)' },
                            needle: {
                                type: 'string', enum: ['needle', 'arrow', 'none'], default: 'needle',
                                description: 'gauge: what points at the value: needle (default), arrow (a short wedge at the rim) or none (with progress, a ring gauge)',
                                'x-ui-hints': { label: 'Pointer', selector: { select: { mode: 'box', options: [
                                    { value: 'needle', label: 'Needle' }, { value: 'arrow', label: 'Arrow' }, { value: 'none', label: 'None' }
                                ] } } }
                            },
                            progress: {
                                type: 'boolean', default: false,
                                description: 'gauge: fill the arc up to the value, in the series\' colour (or, with colour by value, the band the value is in). Default: off',
                                'x-ui-hints': { label: 'Fill the arc to the value' }
                            },
                            ticks: {
                                type: 'boolean', default: true,
                                description: 'gauge: the ticks and numbers round the arc. Default: on',
                                'x-ui-hints': { label: 'Ticks and numbers' }
                            }
                        },
                        additionalProperties: false
                    },
                    timeline: {
                        type: 'object',
                        description: 'rangeBar: how the timeline is laid out',
                        properties: {
                            group_rows: { type: 'boolean', default: true, description: 'Series with the same name share one row' },
                            show_labels: { type: 'boolean', default: true, description: 'Write each bar\'s state on it' }
                        },
                        additionalProperties: false
                    },
                    box_plot: {
                        type: 'object',
                        description: 'boxPlot: the boxes',
                        properties: {
                            color: { ...simpleColorSchema, description: 'Colour of the boxes (upper and lower quartile). Default: var(--lcars-blue)' }
                        },
                        additionalProperties: false
                    },
                    radar: {
                        type: 'object',
                        description: 'radar: the scale every spoke shares',
                        properties: {
                            min: { type: 'number', description: 'The value at the middle (default 0)' },
                            max: { type: 'number', description: 'The value at the rim (default: just above the highest value, rounded)' },
                            shape: {
                                type: 'string', enum: ['polygon', 'circle'], default: 'polygon',
                                description: 'The grid\'s shape: polygon (default, straight lines between the spokes) or circle (round rings, a sensor scope)',
                                'x-ui-hints': { label: 'Shape', selector: { select: { mode: 'box', options: [{ value: 'polygon', label: 'Polygon' }, { value: 'circle', label: 'Circle' }] } } }
                            },
                            bands: {
                                type: 'boolean', default: false,
                                description: 'Shade every other ring of the grid, faintly in the grid\'s colour. Default: off',
                                'x-ui-hints': { label: 'Shaded rings' }
                            }
                        },
                        additionalProperties: false
                    },
                    pie: {
                        type: 'object',
                        description: 'pie, donut and polarArea: the slices\' corners and gaps, part of a circle, the donut\'s hole',
                        properties: {
                            border_radius: {
                                type: 'number', minimum: 0, maximum: 50, default: 0,
                                description: 'Corner radius of every slice, px (default 0)',
                                'x-ui-hints': { label: 'Corner radius', selector: { number: { mode: 'slider', min: 0, max: 50, step: 1, unit_of_measurement: 'px' } } }
                            },
                            gap: {
                                type: 'number', minimum: 0, maximum: 20, default: 0,
                                description: 'Space between the slices, in degrees (default 0: the slices touch, with the stroke between them). ECharts\' padAngle',
                                'x-ui-hints': { label: 'Gap between slices', selector: { number: { mode: 'slider', min: 0, max: 20, step: 0.5, unit_of_measurement: '°' } } }
                            },
                            start_angle: {
                                type: 'number', minimum: -360, maximum: 360, default: 0,
                                description: 'Where the slices start, degrees clockwise from the top (default 0). With end_angle, part of a circle: -90 and 90 make a half ring over the middle',
                                'x-ui-hints': { label: 'Start angle', selector: { number: { mode: 'box', min: -360, max: 360, step: 5, unit_of_measurement: '°' } } }
                            },
                            end_angle: {
                                type: 'number', minimum: -360, maximum: 360,
                                description: 'Where the slices end, degrees clockwise from the top (default: a full circle from start_angle). The chart fits the part of the circle it draws',
                                'x-ui-hints': { label: 'End angle', selector: { number: { mode: 'box', min: -360, max: 360, step: 5, unit_of_measurement: '°' } } }
                            },
                            hollow: {
                                type: 'number', minimum: 0, maximum: 95, default: 60,
                                description: 'donut: the empty middle, in percent of the radius (default 60)',
                                'x-ui-hints': { label: 'Hollow', selector: { number: { mode: 'slider', min: 0, max: 95, step: 5, unit_of_measurement: '%' } } }
                            }
                        },
                        additionalProperties: false
                    },
                    calendar: {
                        type: 'object',
                        description: 'calendar: how the days are laid out',
                        properties: {
                            orient: {
                                type: 'string', enum: ['horizontal', 'vertical'], default: 'horizontal',
                                description: 'horizontal (default: the weeks run left to right) or vertical (the weeks run down the card, for a tall card)',
                                'x-ui-hints': { label: 'Direction', selector: { select: { mode: 'box', options: [{ value: 'horizontal', label: 'Weeks across' }, { value: 'vertical', label: 'Weeks down' }] } } }
                            }
                        },
                        additionalProperties: false
                    },
                    sankey: {
                        type: 'object',
                        description: 'sankey: the boxes around the series',
                        properties: {
                            boxes: {
                                type: 'array',
                                description: 'Boxes without a series of their own, to place them (a room part of a floor). A box is as big as what flows through it',
                                items: {
                                    type: 'object',
                                    properties: {
                                        name: { type: 'string', description: 'The box\'s name, as series use it in part_of' },
                                        part_of: { type: 'string', description: 'The box this one is part of' },
                                        feeds: { type: 'string', description: 'The box this one supplies' }
                                    },
                                    required: ['name'],
                                    additionalProperties: false
                                }
                            },
                            levels: {
                                type: 'array',
                                items: { type: 'string', enum: ['floor', 'area'] },
                                description: 'Put series that are part of nothing under their area and floor in Home Assistant',
                                'x-ui-hints': {
                                    selector: {
                                        select: {
                                            multiple: true,
                                            mode: 'list',
                                            options: [
                                                { value: 'area', label: 'Area' },
                                                { value: 'floor', label: 'Floor' }
                                            ]
                                        }
                                    }
                                }
                            },
                            untracked: { type: 'boolean', default: true, description: 'Show what a box\'s parts don\'t account for as an untracked box (a box with its own series, or supplies feeding it)' },
                            untracked_name: { type: 'string', default: 'Untracked', description: 'The name of the untracked boxes' },
                            total_name: { type: 'string', default: 'Total', description: 'The name of the box that holds the boxes at the top (several, or any a supply feeds with feeds: this name)' },
                            // the look (2026-12-18): ECharts' sankey options, curated
                            orient: {
                                type: 'string',
                                enum: ['horizontal', 'vertical'],
                                default: 'horizontal',
                                description: 'Which way the flows run: horizontal (left to right, default) or vertical (top to bottom). ECharts\' orient',
                                'x-ui-hints': { label: 'Direction', selector: { select: { mode: 'box', options: [
                                    { value: 'horizontal', label: 'Left to right' }, { value: 'vertical', label: 'Top to bottom' }
                                ] } } }
                            },
                            nodes: {
                                type: 'object',
                                description: 'The boxes: where they line up, their size and their colours',
                                properties: {
                                    align: {
                                        type: 'string',
                                        enum: ['justify', 'left', 'right'],
                                        default: 'justify',
                                        description: 'Where boxes line up: justify (default: boxes without parts in the last column, the rest by depth), left (every box by its depth from the start) or right (every box by how far it is from the end). ECharts\' nodeAlign',
                                        'x-ui-hints': { label: 'Line boxes up', selector: { select: { mode: 'dropdown', options: [
                                            { value: 'justify', label: 'Justify (ends in the last column)' },
                                            { value: 'left', label: 'From the start' },
                                            { value: 'right', label: 'From the end' }
                                        ] } } }
                                    },
                                    width: {
                                        type: 'number', minimum: 2, maximum: 80, default: 18,
                                        description: 'A box\'s thickness across the flow, px. Default: 18',
                                        'x-ui-hints': { label: 'Box width', selector: { number: { min: 2, max: 80, step: 1, mode: 'slider', unit_of_measurement: 'px' } } }
                                    },
                                    gap: {
                                        type: 'number', minimum: 0, maximum: 80, default: 12,
                                        description: 'Space between the boxes of one column, px. Default: 12',
                                        'x-ui-hints': { label: 'Gap between boxes', selector: { number: { min: 0, max: 80, step: 1, mode: 'slider', unit_of_measurement: 'px' } } }
                                    },
                                    color_by: {
                                        type: 'string',
                                        enum: ['series', 'depth'],
                                        default: 'series',
                                        description: 'How boxes are coloured: series (default: each box its series\' colour, boxes without a series the next palette colour) or depth (every box in a column the same colour, the palette in order from the first column). A series\' own color still wins',
                                        'x-ui-hints': { label: 'Colour boxes by', selector: { select: { mode: 'box', options: [
                                            { value: 'series', label: 'Series' }, { value: 'depth', label: 'Column' }
                                        ] } } }
                                    }
                                },
                                additionalProperties: false
                            },
                            links: {
                                type: 'object',
                                description: 'The flows between the boxes (their opacity is style.fill.opacity)',
                                properties: {
                                    color: {
                                        anyOf: [
                                            { type: 'string', enum: ['gradient', 'source', 'target'] },
                                            simpleColorSchema
                                        ],
                                        default: 'gradient',
                                        description: 'A flow\'s colour: gradient (default, from the box it leaves to the box it enters), source (the box it leaves), target (the box it enters), or one colour for every flow',
                                        'x-ui-hints': { label: 'Flow colour' }
                                    },
                                    curveness: {
                                        type: 'number', minimum: 0, maximum: 1, default: 0.5,
                                        description: 'How much the flows curve: 0 straight, 1 most. Default: 0.5',
                                        'x-ui-hints': { label: 'Curve', selector: { number: { min: 0, max: 1, step: 0.05, mode: 'slider' } } }
                                    }
                                },
                                additionalProperties: false
                            }
                        },
                        additionalProperties: false
                    },
                    sunburst: {
                        type: 'object',
                        description: 'sunburst: how the rings are made',
                        properties: {
                            levels: {
                                type: 'array',
                                items: { type: 'string', enum: ['floor', 'area', 'device'] },
                                description: 'The rings from the middle out, from each entity\'s place in Home Assistant (default [area])',
                                'x-ui-hints': {
                                    selector: {
                                        select: {
                                            multiple: true,
                                            reorder: true,
                                            mode: 'list',
                                            options: [
                                                { value: 'floor', label: 'Floor' },
                                                { value: 'area', label: 'Area' },
                                                { value: 'device', label: 'Device' }
                                            ]
                                        }
                                    }
                                }
                            },
                            border_radius: {
                                type: 'number', minimum: 0, maximum: 30, default: 3,
                                description: 'Corner radius of every segment, px (default 3)',
                                'x-ui-hints': { label: 'Corner radius', selector: { number: { mode: 'slider', min: 0, max: 30, step: 1, unit_of_measurement: 'px' } } }
                            },
                            labels: {
                                type: 'object',
                                description: 'The names on the segments',
                                properties: {
                                    rotate: {
                                        type: 'string', enum: ['radial', 'tangential', 'none'], default: 'radial',
                                        description: 'Which way the names run: radial (default, out from the middle), tangential (round the ring) or none (level)',
                                        'x-ui-hints': { label: 'Label direction', selector: { select: { mode: 'box', options: [
                                            { value: 'radial', label: 'Outward' }, { value: 'tangential', label: 'Round the ring' }, { value: 'none', label: 'Level' }
                                        ] } } }
                                    }
                                },
                                additionalProperties: false
                            }
                        },
                        additionalProperties: false
                    },
                    treemap: {
                        type: 'object',
                        description: 'treemap: the space between the rectangles and their corners',
                        properties: {
                            gap: {
                                type: 'number', minimum: 0, maximum: 30, default: 2,
                                description: 'Space between the rectangles, px (default 2)',
                                'x-ui-hints': { label: 'Gap', selector: { number: { mode: 'slider', min: 0, max: 30, step: 1, unit_of_measurement: 'px' } } }
                            },
                            border_radius: {
                                type: 'number', minimum: 0, maximum: 40, default: 0,
                                description: 'Corner radius of the rectangles, px (default 0)',
                                'x-ui-hints': { label: 'Corner radius', selector: { number: { mode: 'slider', min: 0, max: 40, step: 1, unit_of_measurement: 'px' } } }
                            }
                        },
                        additionalProperties: false
                    },
                    bar_race: {
                        type: 'object',
                        description: 'barRace: the ranking',
                        properties: {
                            max_items: { type: 'integer', minimum: 1, description: 'Show at most this many bars, the highest (default all)' }
                        },
                        additionalProperties: false
                    },
                    heatmap: {
                        type: 'object',
                        description: 'heatmap: how its rows are shaded',
                        properties: {
                            same_scale: { type: 'boolean', default: false, description: 'Shade every row on one scale, from the lowest value of them all to the highest, so rows of one unit can be compared (the temperature of several places). Off: each row has its own scale.' }
                        },
                        additionalProperties: false
                    },
                    grid3d: {
                        type: 'object',
                        description: 'bar3D, surface and scatter3D: the 3D charts',
                        properties: {
                            rotate: { type: 'boolean', default: false, description: 'Turn slowly by itself (not with reduced motion)' },
                            camera_distance: { type: 'number', minimum: 0.2, maximum: 4, default: 1, description: 'How far the camera stands: 0.7 fills more of a wide, low card, 2 is twice as far' },
                            colors: { type: 'array', minItems: 1, items: simpleColorSchema, description: 'bar3D with one series and surface: the colours from the lowest value to the highest. Default: blue, the series\' colour, red.', examples: [['var(--lcars-card-top-color)', 'var(--lcars-card-button)', 'white']] },
                            rows: {
                                type: 'string',
                                enum: ['day', 'weekday'],
                                default: 'day',
                                description: 'bar3D and surface: a row for each day of the window, or for each day of the week with every week combined (a punch card)',
                                'x-ui-hints': {
                                    selector: {
                                        select: {
                                            mode: 'dropdown',
                                            options: [
                                                { value: 'day', label: 'Each day of the window' },
                                                { value: 'weekday', label: 'Days of the week (punch card)' }
                                            ]
                                        }
                                    }
                                }
                            }
                        },
                        additionalProperties: false
                    },
                    wind_rose: {
                        type: 'object',
                        description: 'polarBar with chart_variant: wind_rose: the compass and the speed ranges',
                        properties: {
                            directions: {
                                type: 'integer',
                                enum: [8, 16, 32],
                                default: 16,
                                description: 'How many compass directions the rose has: 8, 16 or 32. Default: 16',
                                'x-ui-hints': {
                                    label: 'Directions',
                                    selector: { select: { mode: 'dropdown', options: [{ value: 8, label: '8' }, { value: 16, label: '16' }, { value: 32, label: '32' }] } }
                                }
                            },
                            speeds: {
                                type: 'array',
                                items: { type: 'number', exclusiveMinimum: 0 },
                                description: 'Where each speed range starts, in the speed series\' unit (e.g. [5, 10, 20, 30] makes 0-5, 5-10, 10-20, 20-30 and over 30). Default: five even ranges up to the highest speed',
                                'x-ui-hints': {
                                    label: 'Speed ranges',
                                    helper: 'Where each speed range starts, in the speed sensor\'s unit'
                                }
                            },
                            calm: {
                                type: 'number',
                                minimum: 0,
                                description: 'Speeds below this count as calm: left out of the directions and shown as a share in the middle. Default: no calm',
                                'x-ui-hints': {
                                    label: 'Calm below',
                                    helper: 'Speeds below this count as calm and show in the middle',
                                    selector: { number: { min: 0, step: 0.1, mode: 'box' } }
                                }
                            }
                        },
                        additionalProperties: false
                    },
                    surface: {
                        type: 'object',
                        description: 'surface: the 3D sheet',
                        properties: {
                            wireframe: { type: 'boolean', default: true, description: 'Draw the grid lines on the sheet' }
                        },
                        additionalProperties: false
                    },
                    bar: {
                        type: 'object',
                        description: 'Bars and columns',
                        properties: {
                            border_radius: {
                                type: 'number',
                                minimum: 0,
                                maximum: 50,
                                description: 'Corner radius of bars and columns in px (default 0). With segments, any value above 0 rounds every block',
                                'x-ui-hints': {
                                    label: 'Corner radius',
                                    selector: { number: { mode: 'slider', min: 0, max: 50, step: 1, unit_of_measurement: 'px' } }
                                }
                            },
                            track: {
                                description: 'A full-length rail behind each bar, as a slider\'s track: true (in the grid\'s colour, faint) or { color, opacity }. Not with segments. Default: off',
                                anyOf: [
                                    { type: 'boolean' },
                                    {
                                        type: 'object',
                                        properties: {
                                            color: { ...simpleColorSchema, description: 'The track\'s colour (default: the grid\'s colour)' },
                                            opacity: { type: 'number', minimum: 0, maximum: 1, description: 'The track\'s opacity (default 0.25)' }
                                        },
                                        additionalProperties: false
                                    }
                                ],
                                'x-ui-hints': { label: 'Track behind each bar' }
                            },
                            segments: {
                                type: 'object',
                                description: 'Draw bars and columns as a row of blocks, the last one cut at the value. The blocks line up from bar to bar. Not when a bar series stacks (those keep plain bars). Left out: plain bars',
                                properties: {
                                    size: {
                                        type: 'number',
                                        minimum: 1,
                                        maximum: 100,
                                        default: 6,
                                        description: 'Each block\'s length along the value, in px. Default: 6',
                                        'x-ui-hints': { label: 'Block size', selector: { number: { mode: 'slider', min: 1, max: 40, step: 1, unit_of_measurement: 'px' } } }
                                    },
                                    gap: {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 100,
                                        default: 2,
                                        description: 'The space between blocks, in px (ECharts evens it out so the blocks fill the axis). Default: 2',
                                        'x-ui-hints': { label: 'Gap', selector: { number: { mode: 'slider', min: 0, max: 20, step: 1, unit_of_measurement: 'px' } } }
                                    }
                                },
                                additionalProperties: false
                            }
                        },
                        additionalProperties: false
                    },
                    renderer: {
                        type: 'string',
                        enum: ['canvas', 'svg'],
                        default: 'canvas',
                        description: 'How the chart is drawn: canvas (default, fast with long histories) or svg (vector drawing, sharp when the page is zoomed)',
                        'x-ui-hints': {
                            label: 'Renderer',
                            helper: 'Canvas suits most dashboards; SVG stays sharp when zoomed',
                            selector: { select: { mode: 'dropdown', options: [{ value: 'canvas', label: 'Canvas' }, { value: 'svg', label: 'SVG' }] } }
                        }
                    },

                    // ================================================================
                    // GROUP 13: raw Apache ECharts options
                    // ================================================================

                    echarts_options: {
                        type: 'object',
                        description: 'Apache ECharts options merged over everything the card sets (highest precedence); see the ECharts option reference',
                        'x-ui-hints': {
                            label: 'ECharts options',
                            helper: 'Raw Apache ECharts options, merged last',
                            collapsible: true,
                            defaultCollapsed: true,
                            examples: [{ yAxis: { min: 0, max: 100 } }]
                        }
                    },
                    chart_options: {
                        type: 'object',
                        deprecated: true,
                        'x-replacement': 'style.echarts_options',
                        description: 'ApexCharts options from before 2026.12.1: converted where possible, otherwise removed (the chart now uses Apache ECharts)'
                    }
                }
            }
        },
        required: ['type']
    });
}
