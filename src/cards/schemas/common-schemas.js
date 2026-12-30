/**
 * Common Schema Definitions
 *
 * Shared, reusable schema components used across multiple card types.
 * Most schemas are exported as constants for direct use.
 * Factory functions (like getTextSchema) are used when customization is needed.
 */

import { ANIMATION_PRESET_PARAMS_SCHEMAS, ANIMATION_PRESET_PARAMS_SCHEMAS_MAPRANGE_AWARE } from './animation-preset-params-schemas.js';
import { BACKGROUND_ANIMATION_PARAMS_SCHEMAS_REACTIVE_AWARE } from './background-animation-params-schemas.js';
import { FILTER_PARAMS_SCHEMAS } from './filter-params-schemas.js';
import { COLOR_VALUE_PATTERN, FILL_VALUE_PATTERN } from '../../core/themes/color-syntax.js';
import { scoped } from './scoped.js';

// ============================================================================
// COLOR VALUE PRIMITIVES
// ============================================================================

/**
 * Reusable schema for a single colour value string.
 * Referenced throughout stateColorSchema for all per-state properties.
 */
const colorValueSchema = {
    type: 'string',
    pattern: COLOR_VALUE_PATTERN,
    description:
        'Colour value: hex (#RRGGBB / #RRGGBBAA), rgb/rgba/hsl/hsla(), CSS variable (var(--name)), ' +
        'theme token (theme:colors.ui.primary), or computed expression ' +
        '(alpha(…,opacity), darken(…,amount), lighten(…,amount), saturate(…,amount), desaturate(…,amount), base(…))',
    examples: [
        '#FF9900',
        '#FF990080',
        'transparent',
        'match-light',
        'theme:colors.ui.active',
        'var(--lcars-orange)',
        'alpha(var(--lcards-orange), 0.08)',
        'darken(theme:colors.ui.primary, 0.2)',
        'lighten(#FF9900, 0.15)',
        'saturate(var(--lcars-blue), 0.3)',
        'base(colors.ui.primary)',
    ],
};

// ============================================================================
// PROCESSORS - one branch per type (doc/core/datasources/processor-reference.md)
// ============================================================================

/** Keys every processor takes */
const processorCommon = {
    input_source: {
        type: 'string',
        description: 'Name of another processor in this pipeline whose output this one reads (creates a dependency chain). If omitted, uses the raw entity value.',
        examples: ['fahrenheit', 'smoothed', 'scaled']
    },
    enabled: { type: 'boolean', description: 'Set false to pass values through unchanged (default true)' }
};

/**
 * One processor type's branch: its `type` and settings, plus the common keys.
 * @param {string} type
 * @param {string} description
 * @param {Record<string, any>} [settings]
 * @param {string[]} [required]
 */
function processorBranch(type, description, settings = {}, required = []) {
    return {
        type: 'object',
        title: type,
        description,
        required: ['type', ...required],
        properties: {
            type: { type: 'string', const: type, description: `${type}: ${description}` },
            ...processorCommon,
            ...settings
        }
    };
}

const PROCESSOR_BRANCHES = [
    processorBranch('convert_unit', 'Convert between units (temperature, power, energy, distance, speed, pressure, data).', {
        from: { type: 'string', description: 'Source unit (e.g. c, f, w, kw). Not a chaining key: use input_source.' },
        to: { type: 'string', description: 'Target unit.' }
    }, ['from', 'to']),
    processorBranch('scale', 'Map a value from one range to another, with an optional curve.', {
        input_range: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2, description: '[min, max] of the input (default [0, 100]).' },
        output_range: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2, description: '[min, max] of the output (default [0, 1]).' },
        curve: { type: 'string', enum: ['linear', 'exponential', 'logarithmic', 'sigmoid'], description: 'Mapping curve (default linear).' }
    }),
    processorBranch('smooth', 'Smooth out noise.', {
        method: { type: 'string', enum: ['exponential', 'moving_average', 'gaussian'], description: 'Smoothing method (default exponential).' },
        alpha: scoped({ key: 'method', equals: 'exponential' }, { type: 'number', minimum: 0, maximum: 1, description: 'exponential: weight of the newest value, 0 to 1 (default 0.3).' }),
        window: scoped({ key: 'method', in: ['moving_average', 'gaussian'] }, { type: 'number', minimum: 1, description: 'moving_average and gaussian: samples in the window (default 10).' })
    }),
    processorBranch('expression', 'Compute a value with a JavaScript expression.', {
        expression: { type: 'string', description: 'JavaScript expression using value/v, t, sources, entity and Math helpers.' },
        sources: { type: 'array', items: { type: 'string' }, description: 'Processor names available as sources[0], sources[1], ...' }
    }, ['expression']),
    processorBranch('statistics', 'Statistics over a time window.', {
        stats: {
            type: 'array',
            items: { type: 'string', enum: ['min', 'max', 'mean', 'avg', 'median', 'std_dev', 'stddev', 'q1', 'q3', 'range', 'count', 'sum'] },
            description: 'Which statistics: min, max, mean, median, std_dev, q1, q3, range, count, sum (avg and stddev are aliases).'
        },
        window: { type: ['number', 'string'], description: 'Time window: seconds, a duration like "5m", or "session".' },
        max_points: { type: 'number', minimum: 1, description: 'Keep a time series of this many results.' }
    }),
    processorBranch('rate', 'Rate of change.', {
        unit: { type: 'string', enum: ['per_second', 'per_minute', 'per_hour'], description: 'Time unit (default per_second).' },
        smoothing: { type: 'boolean', description: 'Smooth the rate.' }
    }),
    processorBranch('trend', 'Whether the value is rising, falling or stable.', {
        samples: { type: 'number', minimum: 2, description: 'Samples in the slope window (default 5).' },
        threshold: { type: 'number', minimum: 0, description: 'Slope below which the trend is stable.' }
    }),
    processorBranch('duration', 'How long a condition has held.', {
        condition: { type: 'string', description: 'Condition like "> 20" that starts the timer.' },
        reset_on: { type: 'string', description: 'Condition that resets the timer.' }
    }, ['condition']),
    processorBranch('threshold', 'Switch between two outputs at a point.', {
        threshold: { type: 'number', description: 'Switch point.' },
        above: { description: 'Output when above (default 1).' },
        below: { description: 'Output when below (default 0).' },
        hysteresis: { type: 'number', minimum: 0, description: 'Dead band around the switch point.' }
    }, ['threshold']),
    processorBranch('clamp', 'Keep the value within bounds.', {
        min: { type: 'number', description: 'Lower bound.' },
        max: { type: 'number', description: 'Upper bound.' }
    }),
    processorBranch('round', 'Round to a number of decimal places.', {
        method: { type: 'string', enum: ['round', 'floor', 'ceil'], description: 'Rounding method (default round).' },
        precision: { type: 'number', minimum: 0, description: 'Decimal places (default 0).' }
    }),
    processorBranch('delta', 'Change since the previous value.', {
        absolute: { type: 'boolean', description: 'Report the absolute change.' }
    })
];

/** The processor types, in reference order */
export const PROCESSOR_TYPES = PROCESSOR_BRANCHES.map((b) => b.title);

/** One named processor in a data source's `processing` map */
export const processorSchema = {
    type: 'object',
    description: `A processor in the pipeline. type picks one of: ${PROCESSOR_TYPES.join(', ')}.`,
    required: ['type'],
    // ajv (validator, tests) picks the branch by type and reports only its errors
    discriminator: { propertyName: 'type' },
    oneOf: PROCESSOR_BRANCHES
};

// ============================================================================
// DATA SOURCES SCHEMA - Historical data queries and processing pipeline
// ============================================================================

export const dataSourcesSchema = {
    type: 'object',
    description: 'Data sources for real-time entity tracking, historical data, and processing pipelines. Each key defines a named data source accessible in templates.',
    $comment: 'Data sources enable entity subscriptions, history preload, and unified processing pipeline',
    examples: [
        {
            temp: {
                entity: 'sensor.temperature',
                history: { hours: 6 },
                processing: {
                    fahrenheit: { type: 'convert_unit', from: 'c', to: 'f' },
                    smoothed: { type: 'smooth', input_source: 'fahrenheit', method: 'exponential', alpha: 0.3 },
                    rounded: { type: 'round', input_source: 'smoothed', precision: 1 }
                }
            },
            power: {
                entity: 'sensor.power',
                min_emit_ms: 1000,
                processing: {
                    kilowatts: { type: 'scale', input_range: [0, 1000], output_range: [0, 1] }
                }
            }
        }
    ],
    additionalProperties: {
        type: 'object',
        properties: {
            entity: {
                type: 'string',
                format: 'entity',
                pattern: '^[a-z_]+\\.[a-z0-9_]+$',
                description: 'Entity ID to track (format: domain.object_id)',
                examples: ['sensor.temperature', 'light.living_room']
            },
            attribute: {
                type: 'string',
                description: 'Entity attribute to track instead of state',
                examples: ['temperature', 'brightness', 'current']
            },
            enum_mapping: {
                type: 'object',
                description: 'Map non-numeric states to numbers so they can be plotted or processed (on/off map to 1/0 automatically)',
                additionalProperties: { type: 'number' },
                examples: [{ heat: 2, cool: 1, idle: 0 }]
            },
            update_interval: {
                type: 'number',
                deprecated: true,
                'x-replacement': 'min_emit_ms',
                description: 'Never had an effect: min_emit_ms limits how often cards update.'
            },
            periodic_update_interval: {
                type: 'number',
                minimum: 100,
                default: 1000,
                description: 'With a duration processor, ms between the refreshes that keep the elapsed time counting.'
            },
            history: {
                type: 'object',
                description: 'Historical data preload configuration',
                properties: {
                    enabled: {
                        type: 'boolean',
                        description: 'Enable historical data preload (default: true)'
                    },
                    preload: {
                        type: 'boolean',
                        deprecated: true,
                        'x-replacement': 'history.enabled',
                        description: 'Older name for history.enabled'
                    },
                    hours: {
                        type: 'number',
                        minimum: 1,
                        maximum: 168,
                        description: 'Hours of history to preload (1-168, default: 6)'
                    },
                    days: {
                        type: 'number',
                        minimum: 1,
                        maximum: 7,
                        description: 'Days of history to preload (1-7)'
                    }
                }
            },
            processing: {
                type: 'object',
                description: 'Processing pipeline with named processors. Each processor transforms data and stores results in a buffer accessible via templates.',
                additionalProperties: processorSchema
            },
            window_seconds: {
                type: ['number', 'string'],
                description: 'Rolling buffer window: seconds, or a duration like "5m" or "1h". About 10 points per second are kept, at most 1,000 (default 60)',
                examples: [60, 300, '1h']
            },
            min_emit_ms: {
                type: 'number',
                minimum: 10,
                description: 'Minimum ms between updates sent to cards (throttle, default 100)'
            },
            coalesce_ms: {
                type: 'number',
                minimum: 0,
                description: 'Window in ms for merging rapid changes into one update (default: 40% of min_emit_ms; below 20 counts as 20)'
            },
            max_delay_ms: {
                type: 'number',
                minimum: 0,
                description: 'Longest ms an update may be held back while merging (default: 3 x coalesce_ms; never less than min_emit_ms)'
            },
            emit_on_same_value: {
                type: 'boolean',
                description: 'Send updates even when the value did not change (default true)'
            },
            // Older camelCase spellings: still read by DataSource, snake_case wins.
            windowSeconds: { type: ['number', 'string'], deprecated: true, 'x-replacement': 'window_seconds' },
            minEmitMs: { type: 'number', deprecated: true, 'x-replacement': 'min_emit_ms' },
            sampleMs: { type: 'number', deprecated: true, 'x-replacement': 'min_emit_ms' },
            coalesceMs: { type: 'number', deprecated: true, 'x-replacement': 'coalesce_ms' },
            maxDelayMs: { type: 'number', deprecated: true, 'x-replacement': 'max_delay_ms' },
            emitOnSameValue: { type: 'boolean', deprecated: true, 'x-replacement': 'emit_on_same_value' }
        },
        required: ['entity']
    }
};

// ============================================================================
// ACTION SCHEMA - Home Assistant action configuration
// ============================================================================

export const actionSchema = {
    type: 'object',
    description: 'Action to perform on interaction (tap, hold, or double-tap). Supports toggle, service calls, navigation, more-info dialog, or no action.',
    // A fire-dom-event action carries any keys an integration reads from the
    // ll-custom event (browser_mod, Local Conditional Card's local_conditional_card,
    // #407), as in Home Assistant: the config checker allows extra keys on it only.
    openWhen: { action: 'fire-dom-event' },
    examples: [
        {
            action: 'toggle',
            entity: 'light.living_room'
        },
        {
            action: 'perform-action',
            perform_action: 'light.turn_on',
            target: { entity_id: 'light.living_room' },
            data: {
                brightness: 255,
                color_name: 'red'
            }
        },
        {
            action: 'navigate',
            navigation_path: '/lovelace/dashboard'
        },
        {
            action: 'more-info',
            entity: 'sensor.temperature'
        }
    ],
    properties: {
        action: {
            type: 'string',
            enum: ['toggle', 'call-service', 'perform-action', 'navigate', 'url', 'more-info', 'assist', 'fire-dom-event', 'fly-to', 'set-clock', 'set-model-scale', 'point-card', 'split-chart', 'set-state', 'none'],
            // Home Assistant's older names: still run, but not written or published (the checker suggests the current one)
            'x-legacy-values': { 'call-service': 'perform-action' },
            description: 'Type of action to perform (no default: an action without it does nothing). fire-dom-event: fire Home Assistant\'s ll-custom event with this action (browser_mod listens for it). fly-to: fly the camera of the astrometrics card named in card to its view or point. set-clock: set the scene date and or rate of the astrometrics card named in card. set-model-scale: draw its models at their real size, or larger to stay visible (model_scale). point-card: open, close or toggle the card pinned to one of its points (point, point_card). split-chart: split the chart card named in card into a small chart per series, join it back, or toggle (split). set-state: write a console key (key, with one of value, toggle or step).',
            enumDescriptions: [
                'Toggle entity on/off',
                'Call a Home Assistant service (older name of perform-action)',
                'Perform a Home Assistant action',
                'Navigate to another view/dashboard',
                'Open a URL',
                'Show entity more-info dialog',
                'Open the Assist dialog',
                'Fire an ll-custom event (browser_mod)',
                'Fly an astrometrics card\'s camera',
                'Set an astrometrics card\'s scene date and rate',
                'Change an astrometrics card\'s model scale',
                'Open or close the card on an astrometrics point',
                'Split a chart into a small chart per series, or join it',
                'Write a console key: set, toggle or step',
                'No action (disabled)'
            ]
        },
        pipeline_id: scoped({ key: 'action', equals: 'assist' }, {
            type: 'string',
            default: 'preferred',
            description: 'assist: the Assist pipeline to open (its id, or preferred)'
        }),
        start_listening: scoped({ key: 'action', equals: 'assist' }, {
            type: 'boolean',
            default: true,
            description: 'assist: start listening for speech when the dialog opens'
        }),
        service: {
            type: 'string',
            pattern: '^[a-z_]+\\.[a-z0-9_]+$',
            'x-legacy': 'perform_action',
            description: 'Older Home Assistant name for perform_action (format: domain.service); still runs',
            examples: ['light.turn_on', 'switch.toggle', 'notify.mobile_app']
        },
        perform_action: {
            type: 'string',
            pattern: '^[a-z_]+\\.[a-z0-9_]+$',
            description: 'Action to perform (format: domain.action); the current Home Assistant name for service',
            examples: ['light.turn_on', 'lcards.red_alert']
        },
        service_data: {
            type: 'object',
            'x-legacy': 'data',
            description: 'Older Home Assistant name for data; still runs',
            examples: [{ brightness: 255, color_name: 'red' }]
        },
        data: {
            type: 'object',
            description: 'Data for the action (perform-action), such as brightness for light.turn_on',
            examples: [{ brightness: 255 }]
        },
        navigation_path: {
            type: 'string',
            pattern: '^/',
            description: 'Path to navigate to (must start with /)',
            examples: ['/lovelace/dashboard', '/lovelace/0']
        },
        navigation_replace: scoped({ key: 'action', equals: 'navigate' }, {
            type: 'boolean',
            default: false,
            description: 'navigate only: replace the current page in the browser history instead of adding one, so Back skips it'
        }),
        confirmation: {
            description: 'Ask before running the action, as Home Assistant does: true asks Home Assistant\'s own question, an object sets the text and buttons and who is not asked. Works on every action type.',
            anyOf: [
                { type: 'boolean', description: 'true: ask with Home Assistant\'s default question' },
                {
                    type: 'object',
                    description: 'The question, its buttons and who is not asked',
                    properties: {
                        text: { type: 'string', description: 'The question (default: Home Assistant\'s "Are you sure you want to run action ...?" naming the action)' },
                        title: { type: 'string', description: 'Dialog heading (default: none)' },
                        confirm_text: { type: 'string', description: 'Confirm button label (default: OK, translated)' },
                        dismiss_text: { type: 'string', description: 'Dismiss button label (default: Cancel, translated)' },
                        exemptions: {
                            type: 'array',
                            description: 'Users who are not asked: the action runs straight away for them',
                            items: {
                                type: 'object',
                                properties: {
                                    user: { type: 'string', description: 'A Home Assistant user id (Settings > People > Users with advanced mode on, the user\'s ID)' }
                                },
                                required: ['user']
                            }
                        }
                    },
                    additionalProperties: false
                }
            ],
            examples: [true, { text: 'Open the airlock?', exemptions: [{ user: 'a1b2c3d4e5f6' }] }]
        },
        hold_time: {
            type: 'number',
            minimum: 100,
            maximum: 5000,
            default: 500,
            description: 'hold_action only: how long a press is held before the hold action runs, in ms (default 500). Button, elbow, slider, select menu and data grid; not astrometrics.'
        },
        repeat: {
            type: 'number',
            minimum: 100,
            description: 'hold_action only: run the hold action again every this many ms while the press lasts (no repeat when left out), for stepping a volume or a temperature. Button, elbow, slider, select menu and data grid; not astrometrics.'
        },
        repeat_limit: {
            type: 'integer',
            minimum: 1,
            description: 'hold_action only, with repeat: the most times the hold action runs in one press, the first hold included (no limit when left out).'
        },
        window: {
            type: 'number',
            minimum: 100,
            maximum: 1000,
            default: 300,
            description: 'double_tap_action only: how long after a tap a second tap counts as a double tap, in ms (default 300). A single tap waits this long before it runs. Button, elbow, slider, select menu and data grid; not astrometrics.'
        },
        url_path: scoped({ key: 'action', equals: 'url' }, {
            type: 'string',
            description: 'url only: the address to open, in a new tab',
            examples: ['https://www.home-assistant.io']
        }),
        entity: {
            type: 'string',
            format: 'entity',
            pattern: '^[a-z_]+\\.[a-z0-9_]+$',
            description: 'Entity ID (format: domain.object_id)',
            examples: ['light.living_room', 'sensor.temperature', 'switch.fan']
        },
        target: {
            type: 'object',
            description: 'What the action acts on: entity_id, device_id, area_id, floor_id or label_id (and exclude), passed to Home Assistant as the action\'s target',
            examples: [{ entity_id: 'light.living_room' }]
        },
        browser_mod: {
            type: 'object',
            description: 'fire-dom-event: what browser_mod runs, in its own grammar (service and data, e.g. service: browser_mod.popup), read from the ll-custom event'
        },
        card: {
            type: 'string',
            description: 'fly-to, set-clock, set-model-scale and point-card: the id of the astrometrics card to act on (any card on the same dashboard or open in the same browser). On the astrometrics card\'s own points and objects, leave it out for that card. split-chart: the id of the chart card to split or join.'
        },
        view: {
            type: 'string',
            description: 'fly-to only: a named view of that card (camera.views).'
        },
        point: {
            type: 'string',
            description: 'fly-to: a point id of that card to fly to (wins over view). point-card: the point whose card opens or closes (on the astrometrics card\'s own point, leave it out for that point).'
        },
        duration: {
            type: 'number',
            minimum: 0,
            description: 'fly-to only: how long the flight takes, ms. Default the card\'s camera.fly_duration.'
        },
        warp: {
            type: 'boolean',
            description: 'fly-to only: stars and dust streak on the way (warp), or false for none. Default the view\'s own warp, else the card\'s camera.warp.'
        },
        key: {
            type: 'string',
            pattern: '^[a-z0-9_.-]{1,64}$',
            description: 'set-state only: the console key to write, for example layer.clouds.on.',
            examples: ['layer.clouds.on', 'field']
        },
        console: {
            type: 'string',
            pattern: '^[a-z0-9_-]{1,32}$',
            description: 'set-state only: the console the key belongs to. Default: the card\'s own console.'
        },
        value: {
            type: ['number', 'string', 'boolean', 'null'],
            description: 'set-state only: the value to set. null removes the key, which returns it to its default. Give one of value, toggle, step or play.'
        },
        values: {
            type: 'object',
            minProperties: 1,
            description: 'set-state only: several keys set in one press, in place of key and value. null removes a key.',
            additionalProperties: { type: ['number', 'string', 'boolean', 'null'], description: 'The value to set for this key.' },
            examples: [{ place: 'cottage', 'place.name': 'COTTAGE' }]
        },
        toggle: {
            type: 'boolean',
            description: 'set-state only: true switches an on/off key to the other value.'
        },
        step: {
            type: 'number',
            description: 'set-state only: add this to a number key (negative steps down), held inside min and max when they are given. With play: how far each step goes (default 1).'
        },
        play: {
            description: 'set-state only: play a number key. It steps by step every interval ms until it reaches max (min when the step is negative), where it stops. true starts, false stops, toggle switches. Anything else that writes the key (a touch on its slider) stops it too. While it plays, the key <key>.playing is true, so a button\'s look can follow it. Started at the end of the range, it starts over from the other end.',
            anyOf: [{ type: 'boolean' }, { type: 'string', enum: ['toggle'] }],
            examples: ['toggle']
        },
        interval: {
            type: 'number',
            minimum: 50,
            default: 250,
            description: 'set-state with play: how long each step lasts, ms. Default 250.'
        },
        min: {
            type: 'number',
            description: 'set-state with step: the lowest value the key may reach.'
        },
        max: {
            type: 'number',
            description: 'set-state with step: the highest value the key may reach.'
        },
        default: {
            type: ['number', 'string', 'boolean'],
            description: 'set-state with toggle or step: where to start from while the key has no value and its console declares no default.'
        },
        date: {
            type: 'string',
            description: 'set-clock only: the scene date, now or an ISO date and time (2026-10-30, 2026-10-30T12:00:00Z). Leave out to keep the date running on.',
            examples: ['now', '2026-10-30T12:00:00Z']
        },
        rate: {
            type: ['number', 'string'],
            description: 'set-clock only: how fast the scene date runs, days per second (1 is a day a second, 0 holds it, negative runs back), or live for real time. Leave out to keep the rate.',
            examples: ['live', 1, 30]
        },
        offset: {
            type: 'number',
            description: 'set-clock only: hours added to the scene date (0 is the date itself, -24 a day back, 48 two days ahead). Leave out to keep it; with date: now it goes back to 0. Ignored while the card\'s clock.offset follows a key or an entity.',
            examples: [0, -24]
        },
        model_scale: {
            type: 'string',
            enum: ['real', 'visible', 'toggle'],
            default: 'toggle',
            description: 'set-model-scale only: real draws the card\'s models at their real size, visible draws small ones at least 40 px across, toggle (the default) switches between them. Not saved.'
        },
        point_card: {
            type: 'string',
            enum: ['open', 'close', 'toggle'],
            description: 'point-card: open, close or toggle (the default) the point\'s card (a card with show: tap; one is open at a time). fly-to with a point: open (or close, toggle) its card as the camera flies there.'
        },
        split: {
            type: 'string',
            enum: ['toggle', 'split', 'join'],
            default: 'toggle',
            description: 'split-chart only: split the chart into a small chart per series, join it back, or toggle (the default) between them. Not saved.'
        }
    }
};

// ============================================================================
// ANIMATION SCHEMA - Card animation configuration
// ============================================================================

export const animationSchema = {
    type: 'object',
    description: 'Visual animation triggered by user interactions or entity state changes',
    examples: [
        {
            trigger: 'on_tap',
            preset: 'pulse',
            duration: 500,
            color: '#FF9900'
        },
        {
            trigger: 'on_entity_change',
            preset: 'blink',
            loop: true
        }
    ],
    properties: {
        trigger: {
            type: 'string',
            enum: ['on_load', 'on_show', 'on_tap', 'on_double_tap', 'on_hold', 'on_hover', 'on_leave', 'on_press', 'on_release', 'on_denied', 'on_accepted', 'on_entity_change', 'on_datasource_change'],
            default: 'on_load',
            description: 'When to trigger the animation (default: on_load)',
            enumDescriptions: [
                'Once, when the card first renders',
                'Every time the card appears: when the view opens, a visibility condition shows it, or you come back from another view',
                'When card is tapped/clicked',
                'When card is double-tapped',
                'When card is held (long press)',
                'When mouse enters card',
                'When mouse leaves card',
                'When a finger or the mouse button goes down on the card (the touch counterpart of on_hover); a looping one stops on release',
                'When the press ends: the finger lifts, or the press is cancelled (a scroll took it, or the pointer left the card)',
                'When an action could not run: a toggle on an unavailable entity, or Home Assistant refused the action',
                'On a keypad\'s readout, when Home Assistant took the entry',
                'When associated entity state changes',
                'When the DataSource named in `datasource` changes'
            ]
        },
        preset: {
            type: 'string',
            description: 'Animation preset name',
            examples: ['pulse', 'blink', 'bounce', 'shake', 'glow']
        },
        duration: {
            type: ['number', 'object'],
            minimum: 0,
            description: 'Animation duration in milliseconds; left out, the preset\'s own duration applies (no upper limit: a slow looping background motion can take 20000 or more). Also accepts a map_range descriptor for entity-driven, live-adjusting duration on looping animations.'
        },
        ease: {
            type: ['string', 'object'],
            description: 'Easing function (string name or object with type and params)',
            examples: ['inOutQuad', 'outElastic', 'linear', { type: 'spring', params: { stiffness: 150 } }]
        },
        easing: {
            type: ['string', 'object'],
            deprecated: true,
            'x-replacement': 'ease',
            description: 'Old name for ease (read when ease is not set).'
        },
        datasource: {
            type: 'string',
            description: 'The DataSource whose changes fire an on_datasource_change animation (required for that trigger).'
        },
        loop: {
            oneOf: [
                { type: 'boolean', description: 'true = loop infinitely, false = play once' },
                { type: 'integer', minimum: 1, description: 'Number of additional times to loop (1 = play twice total)' },
            ],
            description: 'Loop the animation. true = infinite, false = play once, N = loop N times. Left out, the preset decides (pulse and glow loop, most play once).',
        },
        alternate: {
            type: 'boolean',
            description: 'Whether animation should alternate direction on each loop. Left out, the preset decides.'
        },
        delay: {
            type: ['number', 'object'],
            minimum: 0,
            default: 0,
            description: 'Delay before animation starts (milliseconds). Also accepts a map_range descriptor, matching rulesSchema\'s equivalent field.'
        },
        entity: {
            type: 'string',
            description: 'Entity ID to monitor (required for on_entity_change trigger)',
            pattern: '^[a-zA-Z_]+\\.[a-zA-Z0-9_]+$',
            examples: ['light.bedroom', 'sensor.temperature', 'binary_sensor.door', 'climate.Home_HVAC']
        },
        attribute: {
            type: 'string',
            description: 'Attribute to read instead of entity state. Applies uniformly to to_state, from_state, and the while condition. Use "brightness_pct" for a computed 0\u2013100 light brightness percentage (avoids converting raw 0\u2013255 values).',
            examples: ['brightness', 'brightness_pct', 'color_temp', 'hvac_action', 'current_position']
        },
        from_state: {
            type: 'string',
            description: 'Fire-and-forget gate: Only trigger when the entity (or attribute) transitions FROM this value. The animation runs until completion and does not auto-stop a looping animation. For auto-stop on loops, use while.',
            examples: ['on', 'off', 'home', 'unavailable']
        },
        to_state: {
            type: 'string',
            description: 'Fire-and-forget gate: Only trigger when the entity (or attribute) transitions TO this value. The animation runs until completion and does not auto-stop a looping animation. For auto-stop on loops, use while.',
            examples: ['on', 'off', 'home', 'unavailable']
        },
        check_on_load: {
            type: 'boolean',
            default: true,
            description: 'Evaluate the condition when the card first loads (default: true). For while conditions, starts a looping animation immediately if the condition is already met. For to_state/from_state, plays the animation if the entity is already in to_state. Set to false to suppress the initial evaluation and only react to state transitions. (on_entity_change only)'
        },
        while: {
            type: 'object',
            description: 'Lifecycle condition for looping animations (requires the top-level loop: true field). The animation plays while the condition is true and stops automatically when it becomes false. Note: to_state/from_state are fire-and-forget gates: they control when the animation starts but will not stop it. Use while to auto-stop a looping animation. The 4 numeric bound keys (above/at_least/below/at_most) AND-combine when more than one is present, so a range can be expressed by combining two of them, e.g. { at_least: 20, at_most: 80 } for an inclusive range, or { above: 20, below: 80 } for an exclusive one.',
            properties: {
                state:     { type: 'string', description: 'Play while entity value equals this string' },
                not_state: { type: 'string', description: 'Play while entity value does NOT equal this string' },
                above:     { type: 'number', description: 'Play while numeric entity value is strictly above this threshold' },
                at_least:  { type: 'number', description: 'Play while numeric entity value is greater than or equal to this threshold' },
                below:     { type: 'number', description: 'Play while numeric entity value is strictly below this threshold' },
                at_most:   { type: 'number', description: 'Play while numeric entity value is less than or equal to this threshold' }
            },
            examples: [
                { state: 'on' },
                { not_state: 'unavailable' },
                { above: 50 },
                { at_least: 50 },
                { below: 100 },
                { at_most: 100 },
                { at_least: 20, at_most: 80 },
                { above: 20, below: 80 }
            ]
        },
        id: {
            type: 'string',
            pattern: '^[a-zA-Z0-9_-]+$',
            description: 'Optional identifier for this animation entry (referenced by system animations, debugging).'
        },
        enabled: {
            type: 'boolean',
            default: true,
            description: 'Set false to disable this animation entry without deleting it.'
        },
        target: {
            type: 'string',
            description: 'CSS selector for a single animation target element, `background` to animate the card\'s background_animation effects (their config keys in params, with preset: custom), or on a button with a custom SVG the name of one of its groups (svg.groups), to run over the group\'s parts in order.'
        },
        effect: {
            type: 'integer',
            minimum: 0,
            description: 'With target: background, the index of the background_animation entry to animate (0 is the first, the bottom layer). Without it, every entry.'
        },
        targets: {
            type: ['string', 'array'],
            items: { type: 'string' },
            description: 'CSS selector(s) for multiple animation target elements.'
        },
        params: {
            type: 'object',
            discriminatedBy: {
                field: 'preset',
                schemas: ANIMATION_PRESET_PARAMS_SCHEMAS_MAPRANGE_AWARE,
                default: { type: 'object', additionalProperties: true }
            },
            description: 'Preset-specific parameters. Shape depends on the sibling `preset` field. Values may be static or a map_range descriptor that follows an entity.'
        },
        essential_motion: {
            type: 'boolean',
            default: false,
            description: 'Keep playing when the device asks for reduced motion (prefers-reduced-motion). Only for motion that carries meaning, such as an alert flash; other animations jump to their end state or stay still.'
        },
        type: {
            type: 'string',
            deprecated: true,
            'x-replacement': 'preset',
            description: 'Old name for preset, written by earlier animation editors as `type: custom` (now `preset: custom`).'
        },
        animejs: {
            type: 'object',
            deprecated: true,
            'x-replacement': 'params',
            description: 'Old home of the raw anime.js properties of a custom animation (now `params` with `preset: custom`).'
        }
    },
    // 'warn', not false: an unrecognized top-level field here is worth surfacing but
    // must never itself block a card from initializing — same reasoning as the
    // per-preset params schemas (see animation-preset-params-schemas.js).
    additionalProperties: 'warn',
    // trigger defaults to on_load (AnimationConfigProcessor, AnimationManager)
    required: ['preset']
};

// ============================================================================
// FILTER SCHEMA - CSS and SVG filter configuration
// ============================================================================

export const filterSchema = {
    type: 'object',
    description: 'Filter configuration (CSS or SVG filter primitives)',
    examples: [
        {
            mode: 'css',
            type: 'blur',
            value: { blur: 2 }
        },
        {
            mode: 'svg',
            type: 'feGaussianBlur',
            value: { stdDeviation: 3 }
        }
    ],
    properties: {
        mode: {
            type: 'string',
            enum: ['css', 'svg'],
            default: 'css',
            description: 'Filter mode - CSS filters or SVG filter primitives',
            enumDescriptions: [
                'CSS filters (blur, brightness, contrast, etc.) - simpler, good performance',
                'SVG filter primitives (feGaussianBlur, feColorMatrix, etc.) - more powerful, complex effects'
            ]
        },
        type: {
            type: 'string',
            description: 'Filter type - depends on mode (CSS: blur, brightness, etc. / SVG: feGaussianBlur, feColorMatrix, etc.)'
        },
        value: {
            discriminatedBy: {
                field: 'type',
                schemas: FILTER_PARAMS_SCHEMAS,
                default: {
                    oneOf: [
                        { type: 'string', description: 'Simple value for CSS filters (e.g., "5px", "1.5", "180deg")' },
                        { type: 'number', description: 'Numeric value for CSS filters (e.g., 1.5, 0.8)' },
                        { type: 'object', description: 'Object parameters for SVG filters', additionalProperties: true }
                    ]
                }
            },
            description: 'Filter parameters - shape depends on the sibling `type` field. Simple value for CSS filters, object for SVG filters.'
        }
    },
    required: ['type']
};

// ============================================================================
// COLOR SCHEMAS
// ============================================================================

/**
 * Simple color schema - single color value
 */
export const simpleColorSchema = {
    type: 'string',
    pattern: COLOR_VALUE_PATTERN,
    description: 'Colour value (hex, rgb, named colour, theme token, or CSS variable)',
    examples: ['#FF9900', 'transparent', 'theme:colors.text.onDark', 'rgb(255, 153, 0)', 'var(--lcars-orange)']
};

/**
 * State-dependent color schema - different colors for entity states
 */
export const stateColorSchema = {
    oneOf: [
        {
            ...colorValueSchema,
            title: 'Simple Colour',
            description: 'Single colour value applied to all entity states',
        },
        {
            type: 'object',
            title: 'State-Dependent Colours',
            description: 'Map of entity state names to colour values. Well-known keys: default, active, inactive, unavailable, zero, non_zero, hover, pressed. Any custom state name (e.g. "heating", "above:90") is also accepted.',
            examples: [{
                default: '#888888',
                active: 'alpha(var(--lcards-orange), 0.08)',
                inactive: '#444444',
            }],
            properties: {
                default:     { ...colorValueSchema, description: 'Fallback colour when no other state key matches' },
                active:      { ...colorValueSchema, description: 'Colour when entity is on/active' },
                inactive:    { ...colorValueSchema, description: 'Colour when entity is off/inactive' },
                unavailable: { ...colorValueSchema, description: 'Colour when entity is unavailable' },
                zero:        { ...colorValueSchema, description: 'Colour when entity state is numeric 0' },
                non_zero:    { ...colorValueSchema, description: 'Colour when entity state is a non-zero number' },
                hover:       { ...colorValueSchema, description: 'Colour on hover interaction' },
                pressed:     { ...colorValueSchema, description: 'Colour on press/tap interaction' },
            },
            additionalProperties: {
                ...colorValueSchema,
                description: 'Colour for a custom state key (e.g. "heating", "cooling", "above:90", "below:20")',
            },
        },
    ],
};

/**
 * State-colour schema for an SVG fill: as stateColorSchema, but `none` is also
 * accepted (plain or in a state map), as the MSD shape renderer passes it through.
 */
export const stateFillSchema = withFillPattern(stateColorSchema);

/**
 * A copy of a schema with every colour pattern swapped for the fill pattern.
 * @param {any} node
 * @returns {any}
 */
function withFillPattern(node) {
    if (Array.isArray(node)) return node.map(withFillPattern);
    if (!node || typeof node !== 'object') return node;
    return Object.fromEntries(Object.entries(node).map(([k, v]) =>
        [k, k === 'pattern' && v === COLOR_VALUE_PATTERN ? FILL_VALUE_PATTERN : withFillPattern(v)]));
}

/**
 * State-icon schema — icon name (string) or per-state icon map.
 * Follows the same shape as stateColorSchema but accepts icon name strings
 * (e.g., "mdi:lightbulb", "si:github", "entity") rather than colour values.
 * Resolved at render time via resolveStateColor() — same lookup order as colours.
 */
export const stateIconSchema = {
    oneOf: [
        {
            type: 'string',
            title: 'Single Icon',
            description: 'One icon for all states',
            examples: ['mdi:lightbulb', 'mdi:home', 'si:github', 'entity']
        },
        {
            type: 'object',
            title: 'State-Dependent Icons',
            description: 'Different icons for different entity states',
            examples: [{
                active: 'mdi:lightbulb',
                inactive: 'mdi:lightbulb-off'
            }],
            properties: {
                default: {
                    type: 'string',
                    description: 'Default icon (fallback when no other state matches)',
                    examples: ['mdi:lightbulb']
                },
                active: {
                    type: 'string',
                    description: 'Icon when entity is on/active',
                    examples: ['mdi:lightbulb']
                },
                inactive: {
                    type: 'string',
                    description: 'Icon when entity is off/inactive',
                    examples: ['mdi:lightbulb-off']
                },
                unavailable: {
                    type: 'string',
                    description: 'Icon when entity is unavailable or unknown',
                    examples: ['mdi:help-circle-outline']
                },
                zero: {
                    type: 'string',
                    description: 'Icon when entity state is numeric 0',
                    examples: ['mdi:numeric-0-circle']
                },
                non_zero: {
                    type: 'string',
                    description: 'Icon when entity state is a non-zero number',
                    examples: ['mdi:numeric-positive-1']
                }
            },
            additionalProperties: {
                type: 'string',
                description: 'Custom state icon (e.g., "on", "off", "heat", "cool")'
            }
        }
    ],
    'x-ui-hints': {
        label: 'Icon',
        helper: 'Specify an icon per entity state. Falls back to the top-level \"icon\" field when no state matches.',
        selector: {
            icon: {}
        }
    }
};

/**
 * Padding schema - uniform or per-side padding
 */
export const paddingSchema = {
    oneOf: [
        {
            type: 'number',
            title: 'Uniform Padding',
            minimum: 0,
            maximum: 200,
            description: 'Same padding on all sides (in pixels)',
            examples: [8, 16, 24]
        },
        {
            type: 'object',
            title: 'Per-Side Padding',
            description: 'Different padding for each side',
            examples: [{
                top: 8,
                right: 16,
                bottom: 8,
                left: 16
            }],
            properties: {
                top: { type: 'number', minimum: 0, maximum: 200, description: 'Top padding in pixels' },
                right: { type: 'number', minimum: 0, maximum: 200, description: 'Right padding in pixels' },
                bottom: { type: 'number', minimum: 0, maximum: 200, description: 'Bottom padding in pixels' },
                left: { type: 'number', minimum: 0, maximum: 200, description: 'Left padding in pixels' }
            }
        }
    ],
    'x-ui-hints': {
        label: 'Padding',
        helper: 'Use number for uniform padding, or object for per-side control',
        defaultOneOfBranch: 0,
        selector: {
            number: {
                mode: 'slider',
                step: 1,
                unit_of_measurement: 'px'
            }
        }
    }
};

/**
 * `entity_key`: the card's entity comes from a console key (button, elbow, slider,
 * select menu, keypad). `entity` stays an entity id and is what the card shows
 * while the key names none. Resolved in LCARdSCard.setConfig (core/bindings/entity-key.js).
 */
export const entityKeySchema = {
    type: 'string',
    pattern: '^[a-z0-9_.-]{1,64}$',
    description: 'A console key that holds the entity id this card shows and controls (the card needs console). While the key has no value the card uses entity; a value that is not an entity id means no entity.',
    examples: ['place.weather', 'room.light'],
    'x-ui-hints': {
        label: 'Entity from a console key',
        helper: 'A key of the card\'s console that holds an entity id, like place.weather. Entity above is used while it is empty.',
        selector: { text: {} }
    }
};

/**
 * `place`, `place_key`: the card's entity is the weather at a place of LCARdS Config, merged
 * from every source the place links (button, elbow, slider). LCARdSCard._placeShown(), PlacesService.
 */
export const placeSchema = {
    type: 'string',
    pattern: '^[a-z0-9_]{1,64}$',
    description: 'The id of a place set up in LCARdS Config > Weather > Places: the card shows the weather there as its entity (the condition as the state, the readings as the attributes), put together from every source the place links. Actions still use entity, and entity is shown while the place is not in the list.',
    examples: ['toronto', 'home'],
    'x-ui-hints': {
        label: 'Place',
        helper: 'Show the weather at a place of LCARdS Config in place of the entity. Actions still use the entity.',
        selector: { text: {} }
    }
};
export const placeKeySchema = {
    type: 'string',
    pattern: '^[a-z0-9_.-]{1,64}$',
    description: 'A console key that holds the id of the place whose weather this card shows (the card needs console). While the key has no value the card shows place, else its entity.',
    examples: ['place'],
    'x-ui-hints': {
        label: 'Place from a console key',
        helper: 'A key of the card\'s console that holds a place\'s id, like place. Place above is used while it is empty.',
        selector: { text: {} }
    }
};

/** `state_key`: what the place the card shows has, for other cards. LCARdSCard._writePlaceKeys() */
export const placeStateKeySchema = {
    type: 'string',
    pattern: '^[a-z0-9_.-]{1,48}$',
    description: 'Writes what the place this card shows has to the card\'s console (the card needs console), so other cards and a layout\'s areas can follow it: <key>.<reading> is true for each reading the place has now (<key>.wind_speed, <key>.air_quality), <key>.daily.<reading> is true for each reading its daily forecast has, <key>.sun is true while its position is known, <key>.entity.1 to <key>.entity.8 are its entities that are not weather readings, and <key>.entity.count is how many it has. On this display only; what the next place does not have loses its key.',
    examples: ['local'],
    'x-ui-hints': {
        label: 'Tell the console what the place has',
        helper: 'A name for the keys: with local, local.wind_speed is true while the place has a wind reading, and local.entity.1 is the first of its own entities.',
        selector: { text: {} }
    }
};

/**
 * `forecast`: a card on a weather entity shows the forecast for a time in place of
 * the weather now (button, elbow, slider). LCARdSCard._entityStateNow(), ForecastService.
 * With a place, a negative offset shows what was recorded.
 */
export const forecastSchema = {
    type: 'object',
    description: 'On a weather entity or a place: show the weather at another time in place of the weather now. While offset is not 0 the card reads that hour\'s forecast as its entity (the condition as the state, the readings as the attributes). Actions still use the entity.',
    properties: {
        offset: {
            type: 'number',
            default: 0,
            description: 'Hours from now to show the forecast for; 0 shows the weather now. On a card with a place a negative number shows what Home Assistant recorded that long ago; on an entity the past has no forecast. With nothing for that time the entity reads as unavailable. Can follow a console key.',
            'x-ui-hints': {
                label: 'Forecast: hours from now',
                helper: '0 shows the weather now. Link it to a console key to follow a timeline.',
                selector: { number: { mode: 'box', step: 1 } }
            }
        },
        type: {
            type: 'string',
            enum: ['auto', 'hourly', 'twice_daily', 'daily'],
            default: 'auto',
            description: 'Which forecast: auto (hourly where it reaches, then the day\'s), hourly, twice_daily or daily. Not read on a card with a place, which always takes the finest forecast there is.',
            'x-ui-hints': {
                label: 'Forecast kind',
                helper: 'Auto: hourly where it reaches, then daily.',
                selector: { select: { mode: 'dropdown', options: [
                    { value: 'auto', label: 'Auto: hourly, then daily' },
                    { value: 'hourly', label: 'Hourly' },
                    { value: 'twice_daily', label: 'Twice daily' },
                    { value: 'daily', label: 'Daily' }
                ] } }
            }
        }
    },
    additionalProperties: false
};

/**
 * Entity schema - HA entity ID
 */
export const entitySchema = {
    type: 'string',
    format: 'entity',
    pattern: '^[a-z_]+\\.[a-z0-9_]+$',
    description: 'Home Assistant entity ID to control or monitor (format: domain.object_id)',
    examples: ['light.living_room', 'switch.fan', 'sensor.temperature'],
    'x-ui-hints': {
        label: 'Entity',
        helper: 'Select the Home Assistant entity this card controls',
        selector: {
            entity: {}
        }
    }
};

/**
 * Card ID schema - custom identifier for rules/animations
 */
export const cardIdSchema = {
    type: 'string',
    pattern: '^[a-zA-Z0-9_-]+$',
    description: 'Unique card identifier for rule targeting, animations, and debugging (alphanumeric, underscore, hyphen)',
    examples: ['main-button', 'nav_home', 'control123']
};

/**
 * Tags schema - array of tags for bulk targeting
 */
/** One id or a list of ids (a Home Assistant target key). */
const targetIds = (/** @type {string} */ what) => ({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    description: `${what}: one id or a list`
});

/**
 * Home Assistant's target object, as actions and section strategies take it: entities
 * picked directly or through a label, area, device or floor (resolved by
 * src/utils/ha-targets.js). A label counts on the entity, its device or its area.
 * `exclude` (Home Assistant 2026.11) leaves some out again, in the target's own shape.
 */
export const haTargetSchema = {
    type: 'object',
    description: "Home Assistant's target: entities named directly, or every entity of a label (on the entity, its device or its area), area, device or floor",
    properties: {
        label_id: targetIds('Home Assistant label ids'),
        area_id: targetIds('Area ids'),
        device_id: targetIds('Device ids'),
        floor_id: targetIds('Floor ids'),
        entity_id: targetIds('Entity ids (hidden and configuration entities count only when named here)'),
        // Home Assistant's own (2026.11): a target that leaves things out again
        exclude: {
            type: 'object',
            description: "Leave these out of what the target brings in, in the target's own shape (entity_id, device_id, area_id, floor_id, label_id), as Home Assistant's targets do: every entity of an area except one lamp",
            properties: {
                label_id: targetIds('Home Assistant label ids whose entities are left out'),
                area_id: targetIds('Area ids whose entities are left out'),
                device_id: targetIds('Device ids whose entities are left out'),
                floor_id: targetIds('Floor ids whose entities are left out'),
                entity_id: targetIds('Entity ids left out')
            },
            additionalProperties: false
        }
    },
    additionalProperties: false,
    'x-ui-hints': { selector: { target: {} } }
};

/**
 * Narrows what a target brings in, with Home Assistant's filter words (its entity and
 * target selectors' `filter`) plus the entity's unit_of_measurement
 * (filterTargetIds in src/utils/ha-targets.js). Entities the target names directly
 * always stay.
 */
export const haTargetFilterSchema = {
    type: 'object',
    description: "Keep only the target's entities that match every key given (one value or a list each): so an area brings in only its power sensors. Entities the target names directly always stay.",
    properties: {
        domain: { ...targetIds('Entity domains such as sensor or light'), description: 'Entity domains such as sensor or light: one or a list' },
        device_class: { ...targetIds('Device classes'), description: 'Device classes such as power, energy or temperature: one or a list' },
        unit_of_measurement: { ...targetIds('Units'), description: 'Units of measurement such as W or kWh: one or a list' },
        integration: { ...targetIds('Integrations'), description: 'Integrations that provide the entity, such as hue or zha: one or a list' }
    },
    additionalProperties: false
};

export const tagsSchema = {
    type: 'array',
    items: {
        type: 'string',
        pattern: '^[a-zA-Z0-9_-]+$'
    },
    description: 'LCARdS tags for rules: a rule on tag:<name> targets every card with the tag. Labels set in Home Assistant are separate; rules target those with ha_label:<label_id>.',
    examples: [['navigation', 'primary'], ['control', 'lights']]
};

/**
 * Grid options schema - HA layout grid configuration
 */
export const gridOptionsSchema = {
    type: 'object',
    description: 'Home Assistant grid layout options. Controls how many rows and columns this card occupies in the dashboard grid.',
    properties: {
        columns: {
            oneOf: [
                {
                    type: 'string',
                    enum: ['full'],
                    description: 'Set to "full" to span all available columns'
                },
                {
                    type: 'number',
                    minimum: 1,
                    description: 'Number of grid columns this card spans: 12 per section column, so a section with column_span: 4 has 48'
                }
            ],
            description: 'Number of grid columns (12 per section column; Home Assistant clamps to the section width) or "full" to span all columns'
        },
        rows: {
            oneOf: [
                {
                    type: 'string',
                    enum: ['auto'],
                    description: 'Set to "auto" to size the cell to the card\'s own height'
                },
                {
                    type: 'number',
                    minimum: 1,
                    maximum: 100,
                    description: 'Number of rows this card spans (1-100)'
                }
            ],
            description: 'Number of rows this card spans (1-100), or "auto" for the card\'s own height'
        }
    }
};

/**
 * Rules Schema - Dynamic styling rules for conditional overlay/card styling
 * Used by MSD and other cards supporting rules-based behavior
 */
export const rulesSchema = {
    type: 'array',
    optional: true,
    description: 'Dynamic styling rules evaluated by RulesEngine singleton. Rules can target overlays across all cards using IDs, tags, types, or patterns.',
    items: {
        type: 'object',
        required: ['id', 'when', 'apply'],
        properties: {
            id: {
                type: 'string',
                description: 'Unique rule identifier used for debugging and tracing',
                examples: ['temp_alert', 'high_cpu_warning', 'offline_status']
            },
            name: {
                type: 'string',
                description: 'A readable label for the rule (shown in the editor)'
            },
            when: {
                type: 'object',
                description: 'Condition(s) that must be met for rule to apply: entity state and attributes, target (the entities of a Home Assistant label, area, device or floor, with match: any or all), map_range_cond, time_between, weekday_in, sun_elevation, JavaScript and Jinja2 conditions, and logical composition (all/any/not). Numeric comparisons accept above/below (strict) and at_least/at_most (inclusive).',
                additionalProperties: true,
                examples: [
                    { entity: 'sensor.temperature', above: 25 },
                    { entity: 'sensor.temperature', at_least: 25 },
                    { target: { label_id: 'low_battery' }, below: 20 },
                    { all: [{ entity: 'light.bedroom', state: 'on' }, { time_between: '22:00-06:00' }] },
                    { sun_elevation: { below: 0 } }
                ]
            },
            apply: {
                type: 'object',
                description: 'Style changes, animations and base SVG filters to apply when conditions are met',
                properties: {
                    overlays: {
                        type: 'object',
                        description: 'Overlay style changes using direct IDs or selectors (all, type:, tag:, ha_label:, pattern:, exclude:). ha_label:<label_id> picks the cards and overlays whose entity carries that Home Assistant label, on the entity itself, its device or its area.',
                        additionalProperties: true,
                        examples: [
                            { temp_display: { style: { color: 'var(--lcars-red)' } } },
                            { 'tag:critical': { style: { color: 'var(--lcars-alert-red)', border_width: '3px' } } },
                            { 'ha_label:low_battery': { style: { color: 'var(--lcars-alert-red)' } } },
                            { all: { style: { opacity: 0.5 } }, exclude: ['main_display'] }
                        ]
                    },
                    base_svg: {
                        type: 'object',
                        description: 'Base SVG filter updates (MSD cards only)',
                        properties: {
                            filters: {
                                type: ['array', 'object'],
                                description: 'Filters to apply: a stackable filter list [{mode, type, value}] (or the legacy CSS filter object); an empty list clears them'
                            },
                            transition: {
                                type: 'number',
                                minimum: 0,
                                description: 'Transition duration in milliseconds',
                                default: 1000
                            }
                        }
                    },
                    // Retired with pack-level style profiles (PackManager ignores those);
                    // the rules engine never applied it. Kept only to warn.
                    profiles: {
                        type: 'array',
                        items: { type: 'string' },
                        deprecated: true,
                        'x-replacement': 'overlays (rule profiles were retired and have no effect)',
                        description: 'Retired: has no effect'
                    },
                    animations: {
                        type: 'array',
                        description: 'Animations to trigger when rule matches. Supports overlay targeting (ID, tag, type, ha_label, pattern) and automatic lifecycle management (start on match, stop on unmatch).',
                        items: {
                            type: 'object',
                            properties: {
                                overlay: {
                                    type: 'string',
                                    description: 'Target specific overlay by ID',
                                    examples: ['temp_display_1', 'cpu_gauge']
                                },
                                tag: {
                                    type: 'string',
                                    description: 'Target all overlays with this tag (recommended for cross-card coordination)',
                                    examples: ['temperature', 'critical_alert', 'system_status']
                                },
                                type: {
                                    type: 'string',
                                    description: 'Target all overlays of this type',
                                    examples: ['gauge', 'text', 'icon']
                                },
                                ha_label: {
                                    type: 'string',
                                    description: 'Target every card and overlay whose entity carries this Home Assistant label (its label id, set on the entity, its device or its area in Home Assistant)',
                                    examples: ['low_battery', 'security']
                                },
                                pattern: {
                                    type: 'string',
                                    description: 'Target overlays matching regex pattern',
                                    examples: ['^temp_.*', '.*_gauge$']
                                },
                                preset: {
                                    type: 'string',
                                    description: 'Animation preset name',
                                    examples: ['pulse', 'blink', 'glow', 'strobe']
                                },
                                duration: {
                                    type: ['number', 'object'],
                                    minimum: 0,
                                    description: 'Animation duration in milliseconds. Also accepts a map_range descriptor for entity-driven dynamic duration.'
                                },
                                loop: {
                                    oneOf: [
                                        { type: 'boolean', description: 'true = loop infinitely, false = play once' },
                                        { type: 'integer', minimum: 1, description: 'Number of additional times to loop' },
                                    ],
                                    default: false,
                                    description: 'Loop animation. Automatically stops when the rule unmatches. true = infinite, N = loop N times',
                                },
                                delay: {
                                    type: ['number', 'object'],
                                    minimum: 0,
                                    description: 'Delay before animation starts (milliseconds). Also accepts a map_range descriptor for entity-driven dynamic delay.'
                                },
                                ease: {
                                    type: ['string', 'object'],
                                    description: 'Animation easing function (anime.js name, or an object with type and params). Simple strings like \'inOutQuad\', \'outBounce\', \'inElastic\'.',
                                    examples: ['inOutQuad', 'linear', 'outElastic', 'inOutBounce']
                                },
                                // Every rule animation entry goes to playAnimation() whole
                                // (RulesEngine), so it takes the card animation keys too.
                                alternate:        animationSchema.properties.alternate,
                                target:           animationSchema.properties.target,
                                targets:          animationSchema.properties.targets,
                                effect:           animationSchema.properties.effect,
                                essential_motion: animationSchema.properties.essential_motion,
                                id:               animationSchema.properties.id,
                                enabled:          animationSchema.properties.enabled,
                                params: {
                                    type: 'object',
                                    discriminatedBy: {
                                        field: 'preset',
                                        schemas: ANIMATION_PRESET_PARAMS_SCHEMAS_MAPRANGE_AWARE,
                                        default: { type: 'object', additionalProperties: true }
                                    },
                                    description: 'Preset-specific parameters. Values may be static or use map_range to proportionally interpolate from an entity value.',
                                    additionalProperties: true,
                                    examples: [
                                        { speed: 2, color: '#00ff88' },
                                        {
                                            speed: { map_range: { entity: 'sensor.grid_power', input: [0, 5000], output: [8, 0.5], clamp: true } },
                                            color: { map_range: { entity: 'sensor.grid_power', input: [0, 5000], output: ['#00ff88', '#ff4400'], clamp: true } }
                                        }
                                    ]
                                }
                            },
                            required: ['preset'],
                            examples: [
                                { tag: 'temp_widgets', preset: 'strobe', loop: true },
                                { overlay: 'cpu_gauge', preset: 'glow', duration: 500 },
                                { type: 'gauge', preset: 'pulse', duration: 800 }
                            ]
                        },
                        examples: [
                            [{ tag: 'alert_targets', preset: 'blink', loop: true }],
                            [{ overlay: 'temp_display', preset: 'glow', duration: 600 }],
                            [
                                { tag: 'temperature', preset: 'pulse', loop: true },
                                { tag: 'status_icon', preset: 'blink', duration: 300 }
                            ]
                        ]
                    }
                },
                examples: [
                    { overlays: { temp_display: { style: { color: 'var(--lcars-red)' } } } },
                    { overlays: { 'tag:warning': { style: { opacity: 1 } } }, animations: [{ tag: 'warning', preset: 'pulse' }] },
                    { base_svg: { filters: [{ mode: 'svg', type: 'tint', value: { color: 'rgba(180,0,0,0.35)' } }], transition: 500 } }
                ]
            },
            stop: {
                type: 'boolean',
                default: false,
                description: 'When this rule matches, lower-priority rules no longer patch the same overlays (they are still evaluated)'
            },
            priority: {
                type: 'number',
                description: 'Rule evaluation priority (higher values evaluated first, default: 0)',
                default: 0
            },
            enabled: {
                type: 'boolean',
                default: true,
                description: 'Enable or disable rule evaluation'
            }
        },
        examples: [
            {
                id: 'temp_alert',
                when: { entity: 'sensor.temperature', above: 25 },
                apply: { overlays: { temp_display: { style: { color: 'var(--lcars-red)' } } } }
            },
            {
                id: 'high_priority_alert',
                when: { entity: 'binary_sensor.critical', state: 'on' },
                apply: {
                    overlays: { 'tag:critical': { style: { color: 'var(--lcars-alert-red)' } } },
                    animations: [{ tag: 'critical', preset: 'pulse', loop: true }]
                },
                priority: 100,
                stop: true
            }
        ]
    },
    'x-ui': {
        control: 'array',
        label: 'Rules',
        helper: 'Conditional styling rules evaluated by RulesEngine singleton'
    }
};

/**
 * Spacing between letters: px (a number) or any CSS letter-spacing.
 * Shared by the text-field default block and every field.
 */
export const letterSpacingSchema = {
    type: ['number', 'string'],
    description: 'Space between letters: px (a number) or a CSS letter-spacing such as 0.1em or 2px. Default normal.',
    examples: [1, '0.1em', '2px']
};

/**
 * The properties of one text field (`text.<field>`), as the text-field cards
 * take them. Other renderers of LCARdS text (the astrometrics labels) pick the
 * keys that mean something to them with `omit`, so every card describes a key
 * the same way.
 * @param {Object} [options]
 * @param {Array<string>} [options.positionEnum] - Available position values
 * @param {Array<string>} [options.omit] - Keys to leave out
 * @param {Record<string, string>} [options.descriptions] - Descriptions to replace, by key
 * @returns {Record<string, any>}
 */
export function textFieldProperties(options = {}) {
    const { positionEnum = [], omit = [], descriptions = {} } = options;
    /** @type {Record<string, any>} */
    const props = {
        content: {
            type: 'string',
            description: 'Text content. Templates are evaluated by default (set template:false to disable)',
            examples: ['Temperature', '{entity.state}', '{entity.attributes.brightness}', '{{ states(...) }}']
        },
        show: {
            type: 'boolean',
            default: true,
            description: 'Whether to show this text field'
        },
        position: {
            type: 'string',
            enum: positionEnum,
            description: 'Text position (overrides default)'
        },
        x: {
            type: 'number',
            description: 'Absolute X coordinate in pixels'
        },
        y: {
            type: 'number',
            description: 'Absolute Y coordinate in pixels'
        },
        x_percent: {
            type: 'number',
            minimum: 0,
            maximum: 100,
            description: 'X position as a percentage of the text zone width (0-100); use with y_percent'
        },
        y_percent: {
            type: 'number',
            minimum: 0,
            maximum: 100,
            description: 'Y position as a percentage of the text zone height (0-100); use with x_percent'
        },
        rotation: {
            type: 'number',
            minimum: -360,
            maximum: 360,
            default: 0,
            description: 'Text rotation in degrees (-360 to 360)',
            'x-ui-hints': {
                label: 'Rotation',
                helper: 'Rotate text in degrees (negative = counter-clockwise)',
                selector: {
                    number: {
                        mode: 'slider',
                        min: -360,
                        max: 360,
                        step: 1,
                        unit_of_measurement: '°'
                    }
                }
            }
        },
        padding: paddingSchema,
        font_size: {
            oneOf: [
                {
                    type: 'number',
                    minimum: 1,
                    maximum: 200,
                    description: 'Font size in pixels (1-200)'
                },
                {
                    type: 'string',
                    pattern: '^(\\d+px|\\d+\\.?\\d*rem|\\d+\\.?\\d*em|var\\(--[a-z-]+\\))$',
                    description: 'CSS value or theme token',
                    examples: ['14px', '1.2rem', 'var(--lcars-text-size)']
                }
            ],
            'x-ui-hints': {
                label: 'Font Size',
                helper: 'Font size in pixels (1-200). Use YAML for theme tokens.',
                selector: {
                    number: {
                        mode: 'box',
                        min: 1,
                        max: 200,
                        step: 1,
                        unit_of_measurement: 'px'
                    }
                }
            }
        },
        color: stateColorSchema,
        font_weight: {
            type: ['string', 'number'],
            default: 'normal',
            description: 'Font weight: CSS keyword (normal, bold) or numeric value (100–900)',
            examples: ['normal', 'bold', 100, 300, 400, 700, 900]
        },
        font_family: {
            type: 'string',
            format: 'font-family',
            description: 'CSS font-family (single font, comma-separated stack, or CSS variable)',
            examples: ['Arial', 'lcards_michroma', 'Antonio, sans-serif', '"Roboto Mono", monospace', 'var(--lcars-font), Antonio, sans-serif']
        },
        text_transform: {
            type: 'string',
            enum: ['none', 'uppercase', 'lowercase', 'capitalize'],
            default: 'none',
            description: 'Text transformation',
            enumDescriptions: [
                'No transformation (original case)',
                'ALL UPPERCASE',
                'all lowercase',
                'Capitalize First Letter'
            ]
        },
        letter_spacing: letterSpacingSchema,
        anchor: {
            type: 'string',
            enum: ['start', 'middle', 'end'],
            description: 'Horizontal text alignment. Left out, it follows position (start at x/y)',
            enumDescriptions: [
                'Left-aligned',
                'Center-aligned',
                'Right-aligned'
            ]
        },
        baseline: {
            type: 'string',
            enum: ['hanging', 'middle', 'central', 'alphabetic'],
            description: 'Vertical text alignment. Left out, it follows position (auto at x/y)',
            enumDescriptions: [
                'Top of text box',
                'Center of text box',
                'Mathematical center',
                'Bottom of text (baseline)'
            ]
        },
        template: {
            type: 'boolean',
            default: true,
            description: 'Template evaluation is enabled by default for this field’s content (e.g. {entity.state}, {{ states(...) }}, [[[ ... ]]]). Set to false to render {...} / [[[...]]] text literally without evaluating it.'
        },
        stretch: {
            oneOf: [
                {
                    type: 'boolean',
                    description: 'true = stretch text to fill 100% of the available width'
                },
                {
                    type: 'number',
                    minimum: 0,
                    maximum: 1,
                    description: 'Fraction of available width to stretch text to (0–1)'
                }
            ],
            description: 'Stretch text to fill a fraction of the available width using SVG textLength / lengthAdjust="spacingAndGlyphs". true = 100%, 0.8 = 80%.',
            'x-ui-hints': {
                label: 'Stretch Text',
                helper: 'Expand or compress glyph spacing to fill the specified width fraction'
            }
        },
        fit: scoped({ any: [{ key: 'stretch', set: false }, { key: 'stretch', equals: false }] }, {
            oneOf: [
                { type: 'boolean', description: 'true = shrink the text to fit its zone, then wrap it to two lines, then end it with an ellipsis' },
                {
                    type: 'object',
                    additionalProperties: false,
                    description: 'Fit with your own limits',
                    properties: {
                        min_font_size: { type: 'number', minimum: 1, description: 'Smallest size the text shrinks to (px; viewBox units in a component zone). Default: 60% of the font size, not below 8' },
                        max_lines: { type: 'integer', minimum: 1, description: 'Most lines the text wraps to (at spaces). 1 = shrink only. Default 2' },
                        overflow: { type: 'string', enum: ['ellipsis', 'clip'], description: 'Text still too long at the smallest size: end it with an ellipsis (default) or cut it' },
                    },
                },
            ],
            description: 'Keep the text inside its zone: shrink it, then wrap it, then cut it. Off by default. Ignored with stretch.',
        }),
        font_size_percent: {
            type: 'number',
            minimum: 1,
            maximum: 100,
            description: 'Font size as a percentage of the text area height (component mode). Overrides font_size when set.',
            'x-ui-hints': {
                label: 'Font Size (%)',
                helper: 'Sets font size relative to the text area height. 50 = 50% of the area height.',
                selector: {
                    number: {
                        mode: 'slider',
                        min: 1,
                        max: 100,
                        step: 1,
                        unit_of_measurement: '%'
                    }
                }
            }
        },
        cap_height_ratio: {
            type: 'number',
            minimum: 0.1,
            maximum: 1.0,
            description: 'Ratio of the font cap-height to the em-square. Used to correct font_size_percent so visible glyph height matches the requested percentage. Defaults to the theme token value (0.86 for Antonio). Override when using a different font.',
            'x-ui-hints': {
                label: 'Cap Height Ratio',
                helper: 'Correction factor for font_size_percent. Antonio = 0.86. 1.0 = no correction. Lower values increase rendered font-size.',
                selector: {
                    number: {
                        mode: 'box',
                        min: 0.1,
                        max: 1.0,
                        step: 0.01
                    }
                }
            }
        },
        zone: {
            type: 'string',
            description: 'Named zone key to route this text field to. For component cards this matches a key in the component\'s zones map. For slider/elbow cards this matches a named layout zone (e.g. left, track, vertical_bar). Defaults to the first zone if not set.',
            'x-ui-hints': {
                label: 'Zone',
                helper: 'Which named layout zone this text field is routed to'
            }
        },
        display_format: {
            type: 'string',
            enum: ['friendly', 'raw', 'parts', 'unit'],
            default: 'friendly',
            description: 'How to format entity state or attribute values in this text field. "friendly" (default) uses Home Assistant\'s translated display string matching native cards. "raw" returns the unmodified state/attribute value. "parts" joins value and unit from Home Assistant\'s ToParts API. "unit" returns only the unit portion.',
            examples: ['friendly', 'raw', 'parts', 'unit'],
            'x-ui-hints': {
                label: 'Display Format',
                helper: 'friendly = translated by Home Assistant (e.g. "Open"), raw = actual state (e.g. "on"), parts = value+unit joined, unit = unit only'
            }
        },
        background: stateColorSchema,
        background_padding: {
            type: 'number',
            minimum: 0,
            default: 8,
            description: 'Horizontal padding between text glyphs and the background rect edges (px).',
            'x-ui-hints': {
                label: 'Background Padding',
                selector: { number: { mode: 'box', min: 0, max: 100, step: 1, unit_of_measurement: 'px' } }
            }
        },
        background_radius: {
            type: 'number',
            minimum: 0,
            default: 4,
            description: 'Corner radius of the background rect (px).',
            'x-ui-hints': {
                label: 'Background Corner Radius',
                selector: { number: { mode: 'box', min: 0, max: 50, step: 1, unit_of_measurement: 'px' } }
            }
        },
        background_width: {
            type: ['number', 'null'],
            minimum: 1,
            description: 'Fixed explicit width of the background rect (px). Overrides auto-sizing from text metrics. Text will overflow if content is wider than this value.',
            'x-ui-hints': {
                label: 'Background Width (Fixed)',
                helper: 'Pin to an exact px width. Use background_min_width for a safe lower bound with dynamic content.',
                selector: { number: { mode: 'box', min: 1, max: 2000, step: 1, unit_of_measurement: 'px' } }
            }
        },
        background_min_width: {
            type: ['number', 'null'],
            minimum: 1,
            description: 'Minimum width of the background rect (px). Auto-sizes to text width but never smaller than this value. Safe for dynamic content.',
            'x-ui-hints': {
                label: 'Background Min Width',
                helper: 'Auto-sizes with text but will not shrink below this value, so safe for dynamic content.',
                selector: { number: { mode: 'box', min: 1, max: 2000, step: 1, unit_of_measurement: 'px' } }
            }
        }
    };
    for (const key of omit) delete props[key];
    // a field left out cannot gate another (fit's stretch): drop that x-ui-hints.when
    for (const [key, prop] of Object.entries(props)) {
        const when = prop?.['x-ui-hints']?.when;
        if (when && JSON.stringify(when).match(/"key":"([a-z_]+)"/g)?.some((m) => omit.includes(m.slice(7, -1)))) {
            const { when: _dropped, ...hints } = prop['x-ui-hints'];
            props[key] = { ...prop, 'x-ui-hints': hints };
        }
    }
    for (const [key, description] of Object.entries(descriptions)) {
        if (props[key]) props[key] = { ...props[key], description };
    }
    return props;
}

/**
 * Get text schema for multi-text label system
 * @param {Object} [options] - Schema options
 * @param {Array<string>} [options.positionEnum] - Available position values
 * @returns {Object} Text schema
 */
export function getTextSchema(options = {}) {
    const { positionEnum = [] } = options;

    return {
        type: 'object',
        description: 'Multi-text label system',
        $comment: 'Text fields use arbitrary keys. "default" provides styling inherited by all other text fields. All other keys create actual rendered text elements.',
        examples: [
            {
                label1: {
                    content: 'Temperature',
                    position: 'top-left',
                    font_size: 18,
                    color: '#FF9900'
                },
                status: {
                    content: '{entity.state}',
                    position: 'center'
                }
            }
        ],
        properties: {
            default: {
                type: 'object',
                description: 'Default styling inherited by all text fields (does not render)',
                $comment: 'This is NOT rendered as a text element - it only provides default styles',
                properties: {
                    position: {
                        type: 'string',
                        enum: positionEnum,
                        description: 'Default text position (e.g., "top-left", "center")'
                    },
                    rotation: {
                        type: 'number',
                        minimum: -360,
                        maximum: 360,
                        default: 0,
                        description: 'Text rotation in degrees (-360 to 360)',
                        'x-ui-hints': {
                            label: 'Rotation',
                            helper: 'Rotate text in degrees',
                            selector: {
                                number: {
                                    mode: 'slider',
                                    min: -360,
                                    max: 360,
                                    step: 1,
                                    unit_of_measurement: '°'
                                }
                            }
                        }
                    },
                    padding: paddingSchema,
                    font_size: {
                        oneOf: [
                            {
                                type: 'number',
                                minimum: 1,
                                maximum: 200,
                                default: 14,
                                description: 'Font size in pixels (1-200)'
                            },
                            {
                                type: 'string',
                                pattern: '^(\\d+px|\\d+\\.?\\d*rem|\\d+\\.?\\d*em|var\\(--[a-z-]+\\))$',
                                description: 'CSS value or theme token',
                                examples: ['14px', '1.2rem', 'var(--lcars-text-size)']
                            }
                        ],
                        'x-ui-hints': {
                            label: 'Font Size',
                            helper: 'Font size in pixels (1-200). Use YAML for theme tokens.',
                            selector: {
                                number: {
                                    mode: 'box',
                                    min: 1,
                                    max: 200,
                                    step: 1,
                                    unit_of_measurement: 'px'
                                }
                            }
                        }
                    },
                    color: stateColorSchema,
                    font_weight: {
                        type: ['string', 'number'],
                        default: 'normal',
                        description: 'Font weight: CSS keyword (normal, bold) or numeric value (100–900)',
                        examples: ['normal', 'bold', 100, 300, 400, 700, 900]
                    },
                    font_family: {
                        type: 'string',
                        format: 'font-family',
                        description: 'CSS font-family (single font, comma-separated stack, or CSS variable)',
                        examples: ['Arial', 'lcards_michroma', 'Antonio, sans-serif', '"Roboto Mono", monospace', 'var(--lcars-font), Antonio, sans-serif']
                    },
                    text_transform: {
                        type: 'string',
                        enum: ['none', 'uppercase', 'lowercase', 'capitalize'],
                        default: 'none',
                        description: 'Text transformation',
                        enumDescriptions: [
                            'No transformation (original case)',
                            'ALL UPPERCASE',
                            'all lowercase',
                            'Capitalize First Letter'
                        ]
                    },
                    letter_spacing: letterSpacingSchema,
                    anchor: {
                        type: 'string',
                        enum: ['start', 'middle', 'end'],
                        description: 'Horizontal text alignment. Left out, it follows position (start at x/y)',
                        enumDescriptions: [
                            'Left-aligned',
                            'Center-aligned',
                            'Right-aligned'
                        ]
                    },
                    baseline: {
                        type: 'string',
                        enum: ['hanging', 'middle', 'central', 'alphabetic'],
                        description: 'Vertical text alignment. Left out, it follows position (auto at x/y)',
                        enumDescriptions: [
                            'Top of text box',
                            'Center of text box',
                            'Mathematical center',
                            'Bottom of text (baseline)'
                        ]
                    },
                    display_format: {
                        type: 'string',
                        enum: ['friendly', 'raw', 'parts', 'unit'],
                        default: 'friendly',
                        description: 'Default display format for entity state/attribute tokens. "friendly" uses Home Assistant\'s translated display string. "raw" returns the unmodified value. "parts" joins value and unit. "unit" returns only the unit.',
                        'x-ui-hints': {
                            label: 'Display Format (Default)',
                            helper: 'friendly = translated by Home Assistant (e.g. "Open"), raw = actual state (e.g. "on"), parts = value+unit joined, unit = unit only'
                        }
                    },
                    background: stateColorSchema,
                    background_padding: {
                        type: 'number',
                        minimum: 0,
                        default: 8,
                        description: 'Horizontal padding between text glyphs and the background rect edges (px).',
                        'x-ui-hints': {
                            label: 'Background Padding',
                            selector: { number: { mode: 'box', min: 0, max: 100, step: 1, unit_of_measurement: 'px' } }
                        }
                    },
                    background_radius: {
                        type: 'number',
                        minimum: 0,
                        default: 4,
                        description: 'Corner radius of the background rect (px).',
                        'x-ui-hints': {
                            label: 'Background Corner Radius',
                            selector: { number: { mode: 'box', min: 0, max: 50, step: 1, unit_of_measurement: 'px' } }
                        }
                    },
                    background_width: {
                        type: ['number', 'null'],
                        minimum: 1,
                        description: 'Fixed explicit width of the background rect (px). Overrides auto-sizing from text metrics. Text will overflow if content is wider than this value.',
                        'x-ui-hints': {
                            label: 'Background Width (Fixed)',
                            helper: 'Pin to an exact px width. Use background_min_width for a safe lower bound with dynamic content.',
                            selector: { number: { mode: 'box', min: 1, max: 2000, step: 1, unit_of_measurement: 'px' } }
                        }
                    },
                    background_min_width: {
                        type: ['number', 'null'],
                        minimum: 1,
                        description: 'Minimum width of the background rect (px). Auto-sizes to text width but never smaller than this value. Safe for dynamic content.',
                        'x-ui-hints': {
                            label: 'Background Min Width',
                            helper: 'Auto-sizes with text but will not shrink below this value, so safe for dynamic content.',
                            selector: { number: { mode: 'box', min: 1, max: 2000, step: 1, unit_of_measurement: 'px' } }
                        }
                    },
                    font_size_percent: {
                        type: 'number',
                        minimum: 1,
                        maximum: 100,
                        description: 'Default font size as a percentage of the text zone height. All fields inherit this unless they set an explicit font_size. Useful for bar-label style presets that should auto-scale with the configured card height.',
                        'x-ui-hints': {
                            label: 'Font Size (% of height)',
                            helper: 'Sets the default font size relative to the card height for all fields. 100 = full-height glyphs.',
                            selector: {
                                number: {
                                    mode: 'slider',
                                    min: 1,
                                    max: 100,
                                    step: 1,
                                    unit_of_measurement: '%'
                                }
                            }
                        }
                    },
                    cap_height_ratio: {
                        type: 'number',
                        minimum: 0.1,
                        maximum: 1.0,
                        description: 'Ratio of the font cap-height to the em-square (font-size). Used to correct font_size_percent so visible glyph height matches the requested percentage of the container. Defaults to the theme token value (0.86 for Antonio). Override when using a different font family.',
                        'x-ui-hints': {
                            label: 'Cap Height Ratio',
                            helper: 'Correction factor for font_size_percent. Antonio = 0.86. 1.0 = no correction. Lower values increase the rendered font-size.',
                            selector: {
                                number: {
                                    mode: 'box',
                                    min: 0.1,
                                    max: 1.0,
                                    step: 0.01
                                }
                            }
                        }
                    }
                }
            }
        },
        // Additional text fields with arbitrary names
        additionalProperties: {
            type: 'object',
            description: 'Text field configuration (key becomes field name)',
            $comment: 'Each key creates a separate SVG text element. Use descriptive names like "label1", "status", "title"',
            properties: textFieldProperties({ positionEnum })
        }
    };
}
// ============================================================================
// SOUNDS SCHEMA - Per-card sound configuration
// ============================================================================

/**
 * Per-card sound override block.
 *
 * Lets each card independently control whether it participates in the global
 * sound system, and override individual event sounds without touching the global
 * scheme or per-event backend storage overrides.
 *
 * Resolution order inside SoundManager.play():
 *   1. sounds.enabled === false  → card is completely silent
 *   2. sounds[eventType]         → card-level asset override (null = mute event)
 *   3. Backend storage overrides → global per-event override
 *   4. Active scheme             → scheme mapping
 *   5. Silence
 *
 * @example
 *   sounds:
 *     enabled: false        # mute this card entirely
 *
 * @example
 *   sounds:
 *     card_tap: null        # silence tap only
 *     card_hold: 'my_sfx'  # custom hold sound
 */
export const soundsSchema = {
    type: 'object',
    description: 'Per-card sound configuration. Overrides global sound settings for this card.',
    properties: {
        enabled: {
            type: 'boolean',
            description: 'Whether this card fires sounds. Set to false to completely silence this card. Default: true (omit to keep default).',
            'x-ui-hints': {
                label: 'Card Sounds Enabled',
                helper: 'When off, this card makes no sounds regardless of global settings'
            }
        },
        card_tap: {
            type: ['string', 'null'],
            description: 'Asset key for card tap, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Card Tap' }
        },
        card_hold: {
            type: ['string', 'null'],
            description: 'Asset key for card hold, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Card Hold' }
        },
        card_double_tap: {
            type: ['string', 'null'],
            description: 'Asset key for card double-tap, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Card Double-Tap' }
        },
        card_denied: {
            type: ['string', 'null'],
            description: 'Asset key for an action that could not run (a toggle on an unavailable entity, or Home Assistant refused the action), or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Card Action Denied' }
        },
        card_hover: {
            type: ['string', 'null'],
            description: 'Asset key for card hover (desktop), or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Card Hover (Desktop)' }
        },
        slider_drag_start: {
            type: ['string', 'null'],
            description: 'Asset key for slider grab, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Slider Grab' }
        },
        slider_change: {
            type: ['string', 'null'],
            description: 'Asset key for slider value change, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Slider Value Change' }
        },
        slider_drag_end: {
            type: ['string', 'null'],
            description: 'Asset key for slider release, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Slider Release' }
        },
        toggle_on: {
            type: ['string', 'null'],
            description: 'Asset key for toggle-on, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Toggle → On' }
        },
        toggle_off: {
            type: ['string', 'null'],
            description: 'Asset key for toggle-off, or null to mute. Omit to use global scheme.',
            'x-ui-hints': { label: 'Toggle → Off' }
        }
    },
    additionalProperties: false
};

// ============================================================================
// BACKGROUND ANIMATION SCHEMA
// ============================================================================

/**
 * Per-effect schema item for background_animation arrays
 */
const backgroundAnimationEffectSchema = {
    type: 'object',
    required: ['preset'],
    properties: {
        preset: {
            type: 'string',
            description: 'Background animation preset name (e.g. grid, starfield, cascade)'
        },
        config: {
            type: 'object',
            discriminatedBy: {
                field: 'preset',
                schemas: BACKGROUND_ANIMATION_PARAMS_SCHEMAS_REACTIVE_AWARE,
                default: { type: 'object', additionalProperties: true }
            },
            description: 'Preset-specific configuration options. Shape depends on the sibling `preset` field. Supports entity-reactive values via map_range descriptor ({ map_range: { entity, attribute, input, output } }) or template strings ([[[...]]]). entity (the older entity_id also works) defaults to the card-bound entity.'
        },
        enabled: {
            type: 'boolean',
            description: 'Set to false to disable this effect without removing it',
            default: true
        },
        transition: {
            type: 'number',
            minimum: 0,
            default: 500,
            description: 'How long, in ms, an entity-bound config value (map_range or a template) glides to its new value. 0 snaps. Under reduced motion values always snap.',
            'x-ui-hints': { selector: { number: { min: 0, max: 5000, step: 50, mode: 'box', unit_of_measurement: 'ms' } } }
        },
        renderer: {
            type: 'string',
            enum: ['auto', 'webgl', 'canvas'],
            default: 'auto',
            description: 'How a preset with a WebGL version is drawn (warp-starfield, grid, holo-sphere, the noise presets and the other three.js presets). auto: WebGL when the browser has it, otherwise the Canvas2D version. webgl: the same, stated explicitly; without WebGL it still draws the Canvas2D version, so the background never goes blank. canvas: always the Canvas2D version (no GPU use). Ignored by presets that are Canvas2D only.',
            enumDescriptions: {
                auto: 'WebGL when available, Canvas2D otherwise',
                webgl: 'Prefer WebGL (falls back to Canvas2D without it)',
                canvas: 'Always Canvas2D'
            }
        },
        zoom: {
            type: 'object',
            description: 'Optional zoom wrapper: creates layered depth effect',
            properties: {
                layers:          { type: 'number', minimum: 1, default: 4, description: 'Copies of the effect zooming at once, evenly staggered through the cycle.' },
                scale_from:      { type: 'number', default: 0.5, description: 'Scale a layer starts at (1 = the effect at its normal size).' },
                scale_to:        { type: 'number', default: 2.0, description: 'Scale a layer reaches before it fades out.' },
                duration:        { type: 'number', default: 15, description: 'Seconds for one layer to zoom from scale_from to scale_to.' },
                opacity_fade_in: { type: 'number', default: 15, description: 'Percent of the cycle over which a layer fades in (0 to 100).' },
                opacity_fade_out:{ type: 'number', default: 75, description: 'Percent of the cycle at which a layer starts to fade out (0 to 100).' }
            }
        }
    },
    additionalProperties: false
};

/**
 * Inset schema (numeric sides object)
 */
const backgroundAnimationInsetSchema = {
    description: "Keeps the animation canvas off the card's edges: px per side, or 'auto' (elbow cards: inside the elbow's arms).",
    oneOf: [
        {
            type: 'string',
            enum: ['auto'],
            description: "Auto-compute inset from card geometry (elbow cards only)"
        },
        {
            type: 'object',
            description: 'Per-side pixel inset for the animation canvas',
            properties: {
                top:    { type: 'number', minimum: 0, default: 0, description: 'Inset from the top edge, px.' },
                right:  { type: 'number', minimum: 0, default: 0, description: 'Inset from the right edge, px.' },
                bottom: { type: 'number', minimum: 0, default: 0, description: 'Inset from the bottom edge, px.' },
                left:   { type: 'number', minimum: 0, default: 0, description: 'Inset from the left edge, px.' }
            },
            additionalProperties: false
        }
    ]
};

/**
 * Background animation schema — accepts bare array form or envelope object with canvas inset.
 *
 * Bare array (backward-compatible):
 *   background_animation:
 *     - preset: grid
 *       config: { line_spacing: 40 }
 *
 * Envelope form (with canvas inset):
 *   background_animation:
 *     inset: { left: 90, bottom: 40 }   # or 'auto' for elbow cards
 *     effects:
 *       - preset: grid
 *         config: { line_spacing: 40 }
 */
export const backgroundAnimationSchema = {
    description: 'Animated background layers drawn behind the card content: a list of effects (preset plus config), or { inset, effects }.',
    oneOf: [
        {
            type: 'array',
            description: 'Background animation effects (bare array, no canvas inset)',
            items: backgroundAnimationEffectSchema
        },
        {
            type: 'object',
            description: 'Background animation with canvas-level inset',
            required: ['effects'],
            properties: {
                inset: backgroundAnimationInsetSchema,
                fps: {
                    type: 'number',
                    minimum: 0,
                    default: 30,
                    description: 'Frame rate cap for the background canvas. 0 removes the cap.'
                },
                effects: {
                    type: 'array',
                    description: 'Stack of background effects rendered in order (bottom → top)',
                    items: backgroundAnimationEffectSchema
                }
            },
            additionalProperties: false
        }
    ]
};

// ============================================================================
// CARD SIZING SCHEMAS
// Shared height/width properties used by all card types.
// A bare integer is treated as pixels by the base class (_toCssLength).
// CSS unit strings (e.g. 50vh, 10em) are applied as-is to the host element;
// note that getCardSize() falls back to the card default for non-px values.
// ============================================================================

export const cardHeightSchema = {
    oneOf: [
        {
            type: 'number',
            minimum: 1,
            description: 'Card height in pixels (bare integer, e.g. 56 = 56px)'
        },
        {
            type: 'string',
            pattern: '^([\\d.]+(\\s*(px|vh|vw|%|em|rem|vmin|vmax))?|(calc|min|max|clamp|var)\\(.+\\))$',
            description: 'Card height with CSS unit (e.g. 200px, 50vh, 10em) or a CSS function: calc(), min(), max(), clamp(), var()'
        }
    ],
    description: 'Card height override. Bare integer = px (e.g. 200 = 200px). CSS units accepted: 200px, 50vh, 10em.',
    'x-ui-hints': {
        label: 'Height',
        helper: 'Bare integer = px (e.g. 200 = 200px). CSS units accepted: 200px, 50vh, 10em.',
        selector: { text: {} }
    }
};

export const cardWidthSchema = {
    oneOf: [
        {
            type: 'number',
            minimum: 1,
            description: 'Card width in pixels (bare integer, e.g. 300 = 300px)'
        },
        {
            type: 'string',
            pattern: '^([\\d.]+(\\s*(px|vh|vw|%|em|rem|vmin|vmax))?|(calc|min|max|clamp|var)\\(.+\\))$',
            description: 'Card width with CSS unit (e.g. 400px, 50vw, 10em) or a CSS function: calc(), min(), max(), clamp(), var()'
        }
    ],
    description: 'Card width override. Bare integer = px (e.g. 400 = 400px). CSS units accepted: 400px, 50vw, 10em.',
    'x-ui-hints': {
        label: 'Width',
        helper: 'Bare integer = px (e.g. 400 = 400px). CSS units accepted: 400px, 50vw, 10em.',
        selector: { text: {} }
    }
};

export const cardMinHeightSchema = {
    oneOf: [
        {
            type: 'number',
            minimum: 0,
            description: 'Minimum card height in pixels (bare integer, e.g. 40 = 40px)'
        },
        {
            type: 'string',
            pattern: '^([\\d.]+(\\s*(px|vh|vw|%|em|rem|vmin|vmax))?|(calc|min|max|clamp|var)\\(.+\\))$',
            description: 'Minimum card height with CSS unit (e.g. 40px, 10vh)'
        }
    ],
    description: 'Minimum card height floor. Overrides the --lcards-button-min-height CSS token. Bare integer = px.',
    'x-ui-hints': {
        label: 'Min Height',
        helper: 'Floor height (e.g. 40)',
        selector: { text: {} }
    }
};

// ============================================================================
// TRIGGERS_UPDATE SCHEMA - Explicit entity tracking for JS / token templates
// ============================================================================

/**
 * Declare extra entity IDs that should trigger a re-render (and re-evaluation
 * of all templates) when their state changes.
 *
 * LCARdS auto-tracks entities referenced in Jinja2 templates (`{{states(...)}}`
 * etc.) but cannot static-analyse JavaScript templates (`[[[...]]]`) or dynamic
 * token expressions whose entity IDs are assembled at runtime.  Use
 * `triggers_update` as the explicit escape-hatch for those cases.
 *
 * @example
 * triggers_update:
 *   - sensor.outdoor_temperature
 *   - binary_sensor.motion_kitchen
 */
export const triggersUpdateSchema = {
    type: 'array',
    items: {
        type: 'string',
        format: 'entity',
        pattern: '^[a-z_]+\\.[a-z0-9_]+$',
        description: 'Entity ID whose state change should trigger a re-render',
        examples: ['sensor.temperature', 'binary_sensor.motion']
    },
    description:
        'Extra entity IDs to watch for state changes. When any listed entity changes, all templates on this card are re-evaluated. '
        + 'Use this for JavaScript templates ([[[...]]]) that reference entities LCARdS cannot detect automatically via static analysis.',
    examples: [
        ['sensor.outdoor_temperature'],
        ['binary_sensor.motion_kitchen', 'sensor.toronto_temperature']
    ],
    'x-ui-hints': {
        label: 'Extra entity triggers',
        helper:
            'Entity IDs whose state changes should re-evaluate this card\'s templates. '
            + 'Only needed for JS templates: Jinja2 entity references are tracked automatically.',
        selector: { entity: {} }
    }
};

export const cardMinWidthSchema = {
    oneOf: [
        {
            type: 'number',
            minimum: 0,
            description: 'Minimum card width in pixels (bare integer, e.g. 80 = 80px)'
        },
        {
            type: 'string',
            pattern: '^([\\d.]+(\\s*(px|vh|vw|%|em|rem|vmin|vmax))?|(calc|min|max|clamp|var)\\(.+\\))$',
            description: 'Minimum card width with CSS unit (e.g. 80px, 10vw)'
        }
    ],
    description: 'Minimum card width floor. Bare integer = px.',
    'x-ui-hints': {
        label: 'Min Width',
        helper: 'Floor width (e.g. 80)',
        selector: { text: {} }
    }
};

export const cardMaxHeightSchema = {
    oneOf: [
        {
            type: 'number',
            minimum: 1,
            description: 'Maximum card height in pixels (bare integer, e.g. 400 = 400px)'
        },
        {
            type: 'string',
            pattern: '^([\\d.]+(\\s*(px|vh|vw|%|em|rem|vmin|vmax))?|(calc|min|max|clamp|var)\\(.+\\))$',
            description: 'Maximum card height with CSS unit (e.g. 400px, 80vh, 20em)'
        }
    ],
    description: 'Maximum card height ceiling. Bare integer = px (e.g. 400 = 400px). CSS units accepted: 400px, 80vh, 10em.',
    'x-ui-hints': {
        label: 'Max Height',
        helper: 'Ceiling height (e.g. 400). Bare integer = px, or CSS units (400px, 80vh, etc).',
        selector: { text: {} }
    }
};

export const cardMaxWidthSchema = {
    oneOf: [
        {
            type: 'number',
            minimum: 1,
            description: 'Maximum card width in pixels (bare integer, e.g. 600 = 600px)'
        },
        {
            type: 'string',
            pattern: '^([\\d.]+(\\s*(px|vh|vw|%|em|rem|vmin|vmax))?|(calc|min|max|clamp|var)\\(.+\\))$',
            description: 'Maximum card width with CSS unit (e.g. 600px, 80vw, 20em)'
        }
    ],
    description: 'Maximum card width ceiling. Bare integer = px (e.g. 600 = 600px). CSS units accepted: 600px, 80vw, 10em.',
    'x-ui-hints': {
        label: 'Max Width',
        helper: 'Ceiling width (e.g. 600). Bare integer = px, or CSS units (600px, 80vw, etc).',
        selector: { text: {} }
    }
};

const _overflowOptions = [
    { value: 'visible', label: 'Visible: content paints outside the box' },
    { value: 'hidden',  label: 'Hidden: clips without scroll' },
    { value: 'clip',    label: 'Clip: hard clip, no programmatic scroll' },
    { value: 'scroll',  label: 'Scroll: always shows scrollbar' },
    { value: 'auto',    label: 'Auto: scrollbar only when needed' },
];

export const cardOverflowSchema = {
    type: 'string',
    enum: ['visible', 'hidden', 'clip', 'scroll', 'auto'],
    description: 'CSS overflow shorthand on the card host element (sets both axes unless overridden per-axis).',
    'x-ui-hints': {
        label: 'Overflow',
        helper: 'Sets both axes. Use overflow_x / overflow_y to control axes independently.',
        selector: { select: { mode: 'dropdown', options: _overflowOptions } }
    }
};

export const cardOverflowXSchema = {
    type: 'string',
    enum: ['visible', 'hidden', 'clip', 'scroll', 'auto'],
    description: 'CSS overflow-x on the card host element. Overrides the overflow shorthand for the horizontal axis.',
    'x-ui-hints': {
        label: 'Overflow X',
        helper: 'Horizontal axis overflow. Overrides the overflow shorthand.',
        selector: { select: { mode: 'dropdown', options: _overflowOptions } }
    }
};

export const cardOverflowYSchema = {
    type: 'string',
    enum: ['visible', 'hidden', 'clip', 'scroll', 'auto'],
    description: 'CSS overflow-y on the card host element. Overrides the overflow shorthand for the vertical axis.',
    'x-ui-hints': {
        label: 'Overflow Y',
        helper: 'Vertical axis overflow. Overrides the overflow shorthand.',
        selector: { select: { mode: 'dropdown', options: _overflowOptions } }
    }
};

export const cardZIndexSchema = {
    type: 'integer',
    description: 'CSS z-index stacking order on the card host element.',
    'x-ui-hints': {
        label: 'Z-Index',
        helper: 'Stacking order within a shared stacking context. Higher = in front.',
        selector: { number: { min: -999, max: 9999, step: 1, mode: 'box' } }
    }
};

// ============================================================================
// STATE CLASSIFICATION
// ============================================================================

/**
 * Schema for state_classification — lets users override which entity states
 * map to style buckets used by the state-based color/icon/text resolver.
 *
 * Built-in buckets: active, inactive, unavailable, default
 * Custom buckets:   any other key name (e.g. "away", "zone") whose value is a
 *                   string array of raw entity states that map to it.
 *
 * Priority (highest → lowest):
 *   explicit state key in style config  >  state_classification  >  built-in activeStates list  >  else
 *
 * Reserved keys (cannot be used as custom bucket names):
 *   active, inactive, unavailable, default, else, unknown
 */
export const stateClassificationSchema = {
    type: 'object',
    description:
        'Override how raw entity states are mapped to style buckets. ' +
        'Use built-in buckets (active/inactive/default) or define your own named buckets. ' +
        'Explicit state keys in style config always take priority over this.',
    properties: {
        active: {
            type: 'array',
            items: { type: 'string' },
            description: 'Additional states to classify as "active" (augments the built-in active list).',
            examples: [['home', 'work', 'gym']],
            'x-ui-hints': { label: 'Active states', helper: 'Extra states treated as active.' }
        },
        inactive: {
            type: 'array',
            items: { type: 'string' },
            description: 'States to explicitly classify as "inactive".',
            examples: [['not_home', 'away']],
            'x-ui-hints': { label: 'Inactive states', helper: 'States treated as inactive.' }
        },
        else: {
            type: 'string',
            description:
                'Bucket for states not matched by any list (built-in or custom). ' +
                'Accepts built-in bucket names (active/inactive/default) or a custom bucket name. ' +
                'Defaults to "inactive" when omitted.',
            'x-ui-hints': {
                label: 'Unmapped state class',
                helper: 'What bucket unrecognised states fall into. Use "default" to reach your default colour instead of the preset inactive colour.',
                selector: { select: { options: [
                    { value: 'inactive', label: 'Inactive (default)' },
                    { value: 'default',  label: 'Default' },
                    { value: 'active',   label: 'Active' },
                ] } }
            }
        },
    },
    additionalProperties: {
        type: 'array',
        items: { type: 'string' },
        description: 'Custom bucket: an array of raw entity states that map to this bucket name.',
    },
};

/**
 * Card-level keys every LCARdS card reads through the LCARdSCard base class
 * (rules, sounds, zones, variables). Spread into each card schema's properties.
 */
export const cardLevelProperties = {
    rules: rulesSchema,
    console: {
        type: 'string',
        pattern: '^[a-z0-9_-]{1,32}$',
        description: 'The console this card belongs to: the named set of keys that set-state writes and key bindings follow.',
        'x-ui-hints': {
            label: 'Console',
            helper: 'The console this card belongs to, like weather. Cards that name the same console share its keys.',
            selector: { text: {} }
        },
    },
    sounds: soundsSchema,
    variables: {
        type: 'object',
        description: 'Your own named values, available to templates as variables.<name> and {variables.<name>}.',
        additionalProperties: true,
    },
    zones: {
        type: 'object',
        description: 'Named rectangles (px or *_percent of the card) that text fields and animations can target.',
        additionalProperties: {
            type: 'object',
            properties: {
                x: { type: 'number', description: 'Left edge, px from the card\'s left.' },
                y: { type: 'number', description: 'Top edge, px from the card\'s top.' },
                width: { type: 'number', description: 'Width, px.' },
                height: { type: 'number', description: 'Height, px.' },
                x_percent: { type: 'number', description: 'Left edge, percent of the card width.' },
                y_percent: { type: 'number', description: 'Top edge, percent of the card height.' },
                width_percent: { type: 'number', description: 'Width, percent of the card width.' },
                height_percent: { type: 'number', description: 'Height, percent of the card height.' },
            },
        },
    },
    debug_zones: { type: 'boolean', description: 'Outline every zone on the card (development aid).' },
};

/**
 * glide_changes (data grid, select menu): elements that move to a new place glide
 * there (anime.js createLayout, src/utils/glide-layout.js).
 */
export const glideChangesSchema = {
    oneOf: [
        { type: 'boolean', description: 'true glides moved elements (the default), false makes them jump' },
        {
            type: 'object',
            description: 'Glide with these settings',
            properties: {
                duration: { type: 'number', minimum: 0, maximum: 5000, default: 350, description: 'Milliseconds the glide takes' },
                ease: { type: 'string', default: 'outQuad', description: 'Easing of the glide, e.g. outQuad or inOutCubic' }
            },
            additionalProperties: false
        }
    ],
    default: true
};
