/**
 * Slider Card Schema - Unified
 *
 * Complete schema for slider card validation.
 * Uses shared schema components from common-schemas.js for consistency.
 *
 * This schema is ONLY for validation, not UI generation.
 * Editor UI is defined separately in lcards-slider-editor.js config.
 */

import { withDynamicValues, mapRangeValueSchema } from './dynamic-values-schema.js';
import { scoped } from './scoped.js';
import { PICARD_OPTIONS, DEMO_OPTIONS } from '../../core/packs/components/sliders/component-options.js';
import { NAMED_EASE_OPTIONS } from './schema-options.js';
import { dataSourcesSchema, simpleColorSchema, stateColorSchema, paddingSchema, getTextSchema, gridOptionsSchema, entitySchema, entityKeySchema, placeSchema, placeKeySchema, placeStateKeySchema, forecastSchema, cardIdSchema, tagsSchema, actionSchema, animationSchema, backgroundAnimationSchema, soundsSchema, cardHeightSchema, cardWidthSchema, cardMinHeightSchema, cardMinWidthSchema, cardMaxHeightSchema, cardMaxWidthSchema, cardOverflowSchema, cardOverflowXSchema, cardOverflowYSchema, cardZIndexSchema, triggersUpdateSchema, stateClassificationSchema, cardLevelProperties } from './common-schemas.js';

// value_tween.ease options: every anime.js named easing (NAMED_EASE_OPTIONS) plus
// 'spring', the one parametrized option, which the card special-cases via
// anime.createSpring(). cubicBezier/steps/linear points/irregular/custom need a
// params UI we're not building for this bespoke, single-card feature.
const _valueTweenEaseOptions = [
    ...NAMED_EASE_OPTIONS,
    { value: 'spring', label: 'Spring - Physics-based' }
];

/**
 * Get complete slider card schema
 * @param {Object} [options] - Schema options
 * @param {Array<string>} [options.availablePresets] - Available preset names
 * @param {Array<string>} [options.availableComponents] - Available component names
 * @param {Array<string>} [options.positionEnum] - Available position values for text fields
 * @returns {Object} Complete slider schema
 */
/**
 * Top-level keys a slider component reads for itself (its `configurableOptions`
 * with no dot in the key, e.g. Picard's show_animation): the editor's Component
 * options tab writes them, so the schema must know them. A key several
 * components share is listed once, naming every component that reads it.
 * @returns {Record<string, any>}
 */
function componentOptionProperties() {
    /** @type {Record<string, any>} */
    const props = {};
    for (const [name, options] of /** @type {[string, any[]][]} */ ([['picard', PICARD_OPTIONS], ['demo', DEMO_OPTIONS]])) {
        for (const opt of options) {
            if (!opt.key || opt.key.includes('.')) continue;
            if (props[opt.key]) {
                props[opt.key]['x-components'].push(name);
                continue;
            }
            const num = opt.selector?.number ?? opt['x-ui-hints']?.selector?.number;
            props[opt.key] = {
                type: opt.type === 'color' ? 'string' : opt.type,
                ...(opt.default !== undefined ? { default: opt.default } : {}),
                ...(opt.enum ? { enum: opt.enum } : {}),
                ...(num?.min !== undefined ? { minimum: num.min } : {}),
                ...(num?.max !== undefined ? { maximum: num.max } : {}),
                description: opt.description,
                'x-components': [name]
            };
        }
    }
    for (const prop of Object.values(props)) {
        prop.description = `${prop.description}. Used by component: ${prop['x-components'].join(', ')}.`;
        delete prop['x-components'];
    }
    return props;
}

export function getSliderSchema(options = {}) {
    const {
        availablePresets = [],
        availableComponents = [],
        positionEnum = []
    } = options;

    // number settings may follow an entity ({ map_range }): dynamic-values-schema.js
    return withDynamicValues({
        $schema: 'http://json-schema.org/draft-07/schema#',
        $id: 'https://github.com/snootched/lcards/schemas/slider-schema',
        title: 'LCARdS Slider Card Configuration',
        description: 'Complete configuration schema for lcards-slider custom card',
        type: 'object',
        properties: {
            // rules, sounds, variables, zones, debug_zones (LCARdSCard base); card entries below win.
            ...cardLevelProperties,
            // component options (Picard show_animation, animation_speed, ...)
            ...componentOptionProperties(),
            // ============================================================================
            // HOME ASSISTANT REQUIRED PROPERTIES
            // ============================================================================

            type: {
                type: 'string',
                const: 'custom:lcards-slider',
                description: 'Home Assistant card type identifier (required)'
            },

            // ============================================================================
            // SHARED LCARDS PROPERTIES
            // ============================================================================

            data_sources: dataSourcesSchema,

            triggers_update: triggersUpdateSchema,

            // ============================================================================
            // CORE PROPERTIES
            // ============================================================================

            entity: entitySchema,
            entity_key: entityKeySchema,
            place: placeSchema,
            place_key: placeKeySchema,
            state_key: placeStateKeySchema,
            forecast: forecastSchema,

            ranges_attribute: scoped({ key: 'entity', set: true }, {
                type: 'string',
                description: 'Entity attribute to use as the numeric value for all range conditions (above:/below:/between: keys) in any state-based style config. Use "brightness_pct" for a computed 0–100 light brightness value. Defaults to evaluating the raw entity state string.',
                examples: ['brightness_pct', 'brightness', 'temperature', 'percentage', 'current_position'],
                'x-ui-hints': {
                    label: 'Range Attribute',
                    helper: 'Attribute to compare against range thresholds (above:/below:/between:). Use "brightness_pct" for lights. Leave blank to use entity state.'
                }
            }),

            state_attribute: scoped({ key: 'entity', set: true }, {
                type: 'string',
                description: 'Entity attribute whose String() value is used as the highest-priority key for ALL exact-match state-color lookups across the card. Booleans become "true"/"false"; null becomes "null"; strings are used as-is. Classified state (active/inactive) is always derived from entity.state and is unaffected. Can be used alongside ranges_attribute.',
                examples: ['effect', 'hvac_action', 'charging', 'preset_mode', 'color_mode'],
                'x-ui-hints': {
                    label: 'State Attribute',
                    helper: 'Attribute whose value is matched against color-config keys. Write YAML keys as strings (e.g. "fade", "true", "null"). Leave blank to match entity state directly.'
                }
            }),

            state_classification: scoped({ key: 'entity', set: true }, stateClassificationSchema),

            id: cardIdSchema,

            tags: tagsSchema,

            // ============================================================================
            // SIZING
            // ============================================================================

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


            // ============================================================================
            // MODE: PRESET OR COMPONENT
            // ============================================================================

            preset: {
                type: 'string',
                enum: availablePresets,
                description: 'Style preset name (mutually exclusive with advanced component)',
                examples: ['pills-basic', 'gauge-basic'],
                'x-ui-hints': {
                    label: 'Style Preset',
                    helper: 'Choose a pre-configured slider style'
                    // No selector - let auto-generation build it from enum
                }
            },

            component: {
                type: 'string',
                // Only enforce enum when components are actually registered;
                // if availableComponents is empty the enum would reject all values
                ...(availableComponents.length > 0 ? { enum: availableComponents } : {}),
                description: 'Advanced SVG component name (provides the SVG shell)',
                examples: ['default', 'horizontal', 'vertical', 'picard-vertical']
            },

            // ============================================================================
            // CONTROL CONFIGURATION
            // ============================================================================

            control: {
                type: 'object',
                description: 'Control behavior configuration',
                properties: {
                    min: {
                        type: 'number',
                        description: 'Minimum value',
                        examples: [0, -100, 16],
                        'x-ui-hints': {
                            label: 'Minimum Value',
                            helper: 'Lowest value the slider can reach',
                            selector: {
                                number: {
                                    mode: 'box',
                                    step: 1
                                }
                            }
                        }
                    },
                    max: {
                        type: 'number',
                        description: 'Maximum value',
                        examples: [100, 255, 30],
                        'x-ui-hints': {
                            label: 'Maximum Value',
                            helper: 'Highest value the slider can reach',
                            selector: {
                                number: {
                                    mode: 'box',
                                    step: 1
                                }
                            }
                        }
                    },
                    step: scoped({ key: 'locked', not_in: [true] }, {
                        type: 'number',
                        minimum: 0.01,
                        description: 'Step increment',
                        examples: [1, 0.5, 5],
                        'x-ui-hints': {
                            label: 'Step',
                            helper: 'Value increment/decrement step',
                            selector: {
                                number: {
                                    mode: 'box',
                                    step: 0.01
                                }
                            }
                        }
                    }),
                    attribute: {
                        type: 'string',
                        description: 'Entity attribute the slider shows and sets. Default per domain: light brightness, cover current_position, fan percentage, climate and water_heater temperature, media_player volume_level, humidifier humidity, valve current_valve_position; input_number and number use their state. Also settable: light color_temp_kelvin, cover current_tilt_position, climate target_temp_low, target_temp_high and humidity. Any other attribute is shown read-only.',
                        examples: ['brightness', 'color_temp_kelvin', 'current_tilt_position', 'target_temp_high']
                    },
                    key: {
                        type: 'string',
                        pattern: '^[a-z0-9_.-]{1,64}$',
                        description: 'A console key to read and write in place of an entity (the card needs console, and no entity). Give min, max and step: no entity supplies them (default 0 to 100 in steps of 1).',
                        examples: ['time.offset_h', 'layer.clouds.opacity'],
                        'x-ui-hints': {
                            label: 'Console key',
                            helper: 'A key of the card\'s console to read and write in place of an entity, like time.offset.',
                            selector: { text: {} }
                        }
                    },
                    options: {
                        type: 'array',
                        minItems: 2,
                        description: 'A list of values in place of a range, one position each: the slider writes the one it rests on. A select entity brings its own.',
                        items: {
                            anyOf: [
                                { type: ['number', 'string'] },
                                {
                                    type: 'object',
                                    additionalProperties: false,
                                    required: ['value'],
                                    properties: {
                                        value: { type: ['number', 'string'], description: 'The value written.' },
                                        label: { type: 'string', description: 'Text at its stop. Default: the value.' }
                                    }
                                }
                            ]
                        },
                    },
                    default: scoped({ key: 'key', set: true }, {
                        type: ['number', 'string'],
                        description: 'With key: the value shown while the key has no value, and where reset_after returns to.',
                        'x-ui-hints': {
                            label: 'Default',
                            helper: 'Shown while the key has no value. Empty: the lowest value.',
                            selector: { number: { mode: 'box', step: 'any' } }
                        }
                    }),
                    reset_after: scoped({ key: 'key', set: true }, {
                        type: 'number',
                        minimum: 1,
                        description: 'With key and default: seconds after the key last changed before it returns to default.',
                        examples: [300],
                        'x-ui-hints': {
                            label: 'Return after',
                            helper: 'Seconds without a change before the key returns to Default. Empty: it stays where it was left.',
                            selector: { number: { mode: 'box', min: 1, unit_of_measurement: 's' } }
                        }
                    }),
                    detent: {
                        description: 'A value the slider settles on: a release within a few steps of it lands on it exactly. A number (within two steps), or { value, steps }. A timeline uses 0, so letting go near NOW goes to NOW.',
                        anyOf: [
                            { type: 'number' },
                            {
                                type: 'object',
                                additionalProperties: false,
                                required: ['value'],
                                properties: {
                                    value: { type: 'number', description: 'The value the slider settles on.' },
                                    steps: { type: 'number', minimum: 0, default: 2, description: 'How many steps either side of it still land on it. Default 2.' }
                                }
                            }
                        ],
                        examples: [0],
                        'x-ui-hints': { label: 'Detent', helper: 'A release within two steps of this value lands on it. Empty: none.', selector: { number: { mode: 'box', step: 'any' } } }
                    },
                    locked: {
                        type: 'boolean',
                        description: 'true: the slider only shows the value. Default false when the slider can set its attribute (see attribute), else true; a slider that can set nothing stays read-only even with false.',
                        examples: [true, false]
                    },
                    live_update: scoped({ key: 'locked', not_in: [true] }, {
                        type: 'boolean',
                        description: 'The entity follows the handle while it is dragged, not only when it is let go: one call at a time, at most five a second, the last value always sent on release. Default true for a light (brightness, colour temperature and any other light attribute), false for every other domain (a thermostat, a cover motor or an automation on an input_number would get a burst of changes). A light is not switched off mid-drag at the bottom of the brightness range; letting go there does.',
                        examples: [true, false],
                        'x-ui-hints': {
                            label: 'Live update',
                            helper: 'The entity follows the slider while you drag it (lights by default)'
                        }
                    }),
                    drag: scoped({ key: 'locked', not_in: [true] }, {
                        type: 'string',
                        enum: ['jump', 'handle', 'relative'],
                        default: 'jump',
                        description: 'How a press on the track works (pills, gauge and shaped tracks; not the ring). jump: a press anywhere sets the value there and drags from it. handle: only a press on the handle (about 48 px round the value) drags; elsewhere the track ignores the touch, so the page scrolls, vertical sliders included. relative: a drag moves the value by the distance moved, from where it was; a tap does nothing. A vertical swipe over a horizontal track always scrolls the page.',
                        enumDescriptions: {
                            jump: 'A press anywhere on the track sets the value there',
                            handle: 'Only the handle drags; the rest of the track scrolls the page',
                            relative: 'A drag moves the value by the distance moved; a tap does nothing'
                        },
                        examples: ['jump', 'handle', 'relative'],
                        'x-ui-hints': {
                            label: 'Drag',
                            helper: 'How a press on the track works',
                            selector: { select: { mode: 'dropdown', options: [
                                { value: 'jump', label: 'Jump to the press (default)' },
                                { value: 'handle', label: 'Handle only (the track scrolls)' },
                                { value: 'relative', label: 'Relative (taps do nothing)' }
                            ]}}
                        }
                    }),
                    invert_value: {
                        type: 'boolean',
                        default: false,
                        description: 'Swap the ends: the slider at its minimum position sets the maximum, so dragging right (or up) lowers the value. The drag badge and the scale still show the entity\'s own value.',
                        examples: [false, true]
                    }
                }
            },

            // ============================================================================
            // TEXT CONFIGURATION
            // ============================================================================

            text: getTextSchema({ positionEnum }),

            // ============================================================================
            // STYLE CONFIGURATION
            // ============================================================================

            style: {
                type: 'object',
                description: 'Visual style configuration',
                properties: {
                    track: {
                        type: 'object',
                        description: 'Track appearance configuration',
                        properties: {
                            display: {
                                type: 'object',
                                description: 'Visual display range configuration (what pills/gauge render). Defaults to control range if not specified.',
                                properties: {
                                    min: {
                                        type: 'number',
                                        description: 'Minimum value shown on visual scale (default: control.min)',
                                        examples: [0, -20, 10]
                                    },
                                    max: {
                                        type: 'number',
                                        description: 'Maximum value shown on visual scale (default: control.max)',
                                        examples: [100, 60, 35]
                                    },
                                    unit: {
                                        type: 'string',
                                        description: 'Display unit for labels (overrides entity unit_of_measurement)',
                                        examples: ['°C', '%', 'rpm', 'lux']
                                    }
                                }
                            },
                            type: {
                                type: 'string',
                                enum: ['pills', 'gauge', 'shaped'],
                                description: 'Track visual style (pills = segmented, gauge = ruler, shaped = solid fill inside a clip-path shape)',
                                enumDescriptions: [
                                    'Segmented pill style (interactive sliders)',
                                    'Ruler gauge style (typically for display)',
                                    'Solid fill clipped to a shape boundary (use with component: shaped)'
                                ]
                            },
                            height: {
                                oneOf: [
                                    {
                                        type: 'number',
                                        minimum: 10,
                                        maximum: 200,
                                        description: 'Track height in pixels'
                                    },
                                    {
                                        type: 'string',
                                        pattern: '^(\\d+px|\\d+\\.?\\d*rem|theme:)',
                                        description: 'CSS value or theme token',
                                        examples: ['40px', '2rem', 'theme:components.slider.track.height']
                                    }
                                ],
                                'x-ui-hints': {
                                    selector: { number: { min: 10, max: 200, mode: 'box', unit_of_measurement: 'px' } },
                                    label: 'Height',
                                    helper: 'Track height in pixels (use YAML for theme tokens)'
                                }
                            },
                            margin: {
                                oneOf: [
                                    {
                                        type: 'number',
                                        minimum: 0,
                                        maximum: 100,
                                        description: 'Track margin in pixels (applies to all sides)',
                                        examples: [10, 0]
                                    },
                                    {
                                        type: 'object',
                                        description: 'Per-side margin configuration',
                                        properties: {
                                            top: {
                                                type: 'number',
                                                minimum: 0,
                                                maximum: 100,
                                                description: 'Top margin in pixels'
                                            },
                                            right: {
                                                type: 'number',
                                                minimum: 0,
                                                maximum: 100,
                                                description: 'Right margin in pixels'
                                            },
                                            bottom: {
                                                type: 'number',
                                                minimum: 0,
                                                maximum: 100,
                                                description: 'Bottom margin in pixels'
                                            },
                                            left: {
                                                type: 'number',
                                                minimum: 0,
                                                maximum: 100,
                                                description: 'Left margin in pixels'
                                            }
                                        },
                                        examples: [
                                            { top: 10, right: 5, bottom: 10, left: 5 },
                                            { top: 0, right: 0, bottom: 0, left: 0 }
                                        ]
                                    }
                                ]
                            },
                            orientation: {
                                type: 'string',
                                enum: ['horizontal', 'vertical'],
                                default: 'horizontal',
                                description: 'Slider orientation - affects track rendering direction',
                                enumDescriptions: [
                                    'Horizontal slider (left to right)',
                                    'Vertical slider (bottom to top)'
                                ]
                            },
                            invert_fill: {
                                type: 'boolean',
                                default: false,
                                description: 'Turn the track round: the fill, the drag direction and the scale start from the other end (right, or top when upright) instead of left or bottom.',
                                examples: [false, true]
                            },
                            segments: {
                                type: 'object',
                                description: 'Pills/segments configuration (for type: pills)',
                                properties: {
                                    enabled: {
                                        type: 'boolean',
                                        default: true,
                                        description: 'Enable segmented pills'
                                    },
                                    count: {
                                        type: 'number',
                                        minimum: 2,
                                        maximum: 200,
                                        description: 'Number of pills, stretched to fill the track. Unset: as many pills of size.width (or size.height upright) as fit.'
                                    },
                                    gap: {
                                        oneOf: [
                                            {
                                                type: 'number',
                                                minimum: 0,
                                                maximum: 50,
                                                default: 4,
                                                description: 'Gap between pills in pixels'
                                            },
                                            {
                                                type: 'string',
                                                pattern: '^(\\d+px|theme:|\\{theme:)',
                                                description: 'CSS value or theme token'
                                            }
                                        ],
                                        'x-ui-hints': {
                                            selector: { number: { min: 0, max: 50, mode: 'box', unit_of_measurement: 'px' } },
                                            label: 'Gap Size',
                                            helper: 'Space between segments in pixels (use YAML for theme tokens)'
                                        }
                                    },
                                    shape: {
                                        type: 'object',
                                        properties: {
                                            radius: {
                                                oneOf: [
                                                    {
                                                        type: 'number',
                                                        minimum: 0,
                                                        maximum: 50,
                                                        description: 'Pill corner radius in pixels (the pills presets use 0).'
                                                    },
                                                    {
                                                        type: 'string',
                                                        pattern: '^(\\d+px|theme:)',
                                                        description: 'CSS value or theme token'
                                                    }
                                                ],
                                                'x-ui-hints': {
                                                    selector: { number: { min: 0, max: 50, mode: 'box', unit_of_measurement: 'px' } },
                                                    label: 'Border Radius',
                                                    helper: 'Corner roundness in pixels (use YAML for theme tokens)'
                                                }
                                            }
                                        }
                                    },
                                    size: {
                                        type: 'object',
                                        description: 'Pill dimensions (width for horizontal, height for vertical)',
                                        properties: {
                                            width: {
                                                type: 'number',
                                                minimum: 1,
                                                maximum: 200,
                                                default: 12,
                                                description: 'Fixed width of each pill in horizontal mode (pixels)'
                                            },
                                            height: {
                                                type: 'number',
                                                minimum: 1,
                                                maximum: 200,
                                                default: 12,
                                                description: 'Fixed height of each pill in vertical mode (pixels)'
                                            }
                                        }
                                    },
                                    gradient: {
                                        type: 'object',
                                        description: 'Colour gradient configuration',
                                        properties: {
                                            start: stateColorSchema,
                                            end: stateColorSchema
                                        }
                                    },
                                    appearance: {
                                        type: 'object',
                                        properties: {
                                            unfilled: {
                                                type: 'object',
                                                properties: {
                                                    opacity: {
                                                        type: 'number',
                                                        minimum: 0,
                                                        maximum: 1
                                                    }
                                                }
                                            },
                                            filled: {
                                                type: 'object',
                                                properties: {
                                                    opacity: {
                                                        type: 'number',
                                                        minimum: 0,
                                                        maximum: 1
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    gauge: {
                        type: 'object',
                        description: 'Gauge-specific configuration (for type: gauge)',
                        properties: {
                            progress_bar: {
                                type: 'object',
                                description: 'Progress indicator bar',
                                properties: {
                                    color: stateColorSchema,
                                    layer: {
                                        type: 'string',
                                        enum: ['background', 'foreground'],
                                        default: 'background',
                                        'x-ui-hints': {
                                            selector: {
                                                select: {
                                                    mode: 'dropdown',
                                                    options: [
                                                        { value: 'background', label: 'Background (behind ticks)' },
                                                        { value: 'foreground', label: 'Foreground (in front of ticks)' }
                                                    ]
                                                }
                                            },
                                            label: 'Layer',
                                            helper: 'Whether the progress bar renders behind or in front of gauge tick marks'
                                        }
                                    },
                                    height: {
                                        oneOf: [
                                            { type: 'number', minimum: 1, maximum: 100 },
                                            { type: 'string' }
                                        ],
                                        'x-ui-hints': {
                                            selector: { number: { min: 1, max: 100, mode: 'box', unit_of_measurement: 'px' } },
                                            label: 'Height',
                                            helper: 'Cross-sectional thickness (width in vertical, height in horizontal)'
                                        }
                                    },
                                    align: {
                                        type: 'string',
                                        enum: ['start', 'middle', 'end'],
                                        default: 'middle',
                                        'x-ui-hints': {
                                            selector: {
                                                select: {
                                                    mode: 'dropdown',
                                                    options: [
                                                        { value: 'start', label: 'Start' },
                                                        { value: 'middle', label: 'Middle' },
                                                        { value: 'end', label: 'End' }
                                                    ]
                                                }
                                            },
                                            label: 'Alignment',
                                            helper: 'Cross-sectional alignment (left/middle/right in vertical, top/middle/bottom in horizontal)'
                                        }
                                    },
                                    padding: {
                                        type: 'object',
                                        description: 'Padding to offset from aligned position',
                                        properties: {
                                            top: { type: 'number', minimum: 0 },
                                            right: { type: 'number', minimum: 0 },
                                            bottom: { type: 'number', minimum: 0 },
                                            left: { type: 'number', minimum: 0 }
                                        }
                                    },
                                    background: {
                                        type: 'object',
                                        description: 'Background track drawn behind the progress bar fill, clamped to control range. Leave unset for no background.',
                                        properties: {
                                            color: {
                                                ...stateColorSchema,
                                                description: 'Background track colour. Supports state-based maps.',
                                                'x-ui-hints': {
                                                    label: 'Background Colour',
                                                    helper: 'Colour for the background track. Supports state-reactive values.'
                                                }
                                            },
                                            height: {
                                                oneOf: [
                                                    { type: 'number', minimum: 1, maximum: 100 },
                                                    { type: 'string' }
                                                ],
                                                'x-ui-hints': {
                                                    selector: { number: { min: 1, max: 100, mode: 'box', unit_of_measurement: 'px' } },
                                                    label: 'Background Thickness',
                                                    helper: 'Cross-section of the background track. Defaults to the same as the progress bar height.'
                                                }
                                            },
                                            radius: {
                                                oneOf: [
                                                    { type: 'number', minimum: 0 },
                                                    {
                                                        type: 'object',
                                                        properties: {
                                                            start: { type: 'number', minimum: 0 },
                                                            end:   { type: 'number', minimum: 0 }
                                                        }
                                                    }
                                                ],
                                                'x-ui-hints': {
                                                    selector: { number: { min: 0, max: 50, mode: 'box', unit_of_measurement: 'px' } },
                                                    label: 'Background Radius',
                                                    helper: 'Corner radius for the background track. Defaults to progress_bar.radius if unset.'
                                                }
                                            },
                                            min: {
                                                type: 'number',
                                                'x-ui-hints': {
                                                    label: 'Background Start',
                                                    helper: 'Value at which the background track starts. Defaults to control.min (clamped to display range).'
                                                }
                                            },
                                            max: {
                                                type: 'number',
                                                'x-ui-hints': {
                                                    label: 'Background End',
                                                    helper: 'Value at which the background track ends. Defaults to control.max (clamped to display range).'
                                                }
                                            }
                                        },
                                        'x-ui-hints': {
                                            label: 'Background Track',
                                            helper: 'Optional track behind the progress bar fill, clamped to control range.'
                                        }
                                    },
                                    radius: {
                                        oneOf: [
                                            { type: 'number', minimum: 0 },
                                            {
                                                type: 'object',
                                                properties: {
                                                    start: { type: 'number', minimum: 0, description: 'Radius on start end (left for horizontal, bottom for vertical)' },
                                                    end:   { type: 'number', minimum: 0, description: 'Radius on end (right for horizontal, top for vertical)' }
                                                },
                                                'x-ui-hints': { label: 'Per-End Radius' }
                                            }
                                        ],
                                        'x-ui-hints': {
                                            selector: { number: { min: 0, max: 50, mode: 'box', unit_of_measurement: 'px' } },
                                            label: 'Corner Radius',
                                            helper: 'Uniform radius (number) or per-end via YAML: { start: 6, end: 0 }. start = left/bottom, end = right/top.'
                                        }
                                    }
                                }
                            },
                            scale: {
                                type: 'object',
                                description: 'Gauge scale configuration',
                                properties: {
                                    tick_marks: {
                                        type: 'object',
                                        properties: {
                                            major: {
                                                type: 'object',
                                                properties: {
                                                    enabled: { type: 'boolean' },
                                                    interval: scoped({ key: 'enabled', not_in: [false] }, {
                                                        type: 'number',
                                                        exclusiveMinimum: 0,
                                                        description: 'Value units between major tick marks (default 10); fractions such as 0.5 work for small ranges, and the labels show as many decimals as the interval. Widened to fit when the range is too large for the track'
                                                    }),
                                                    color: scoped({ key: 'enabled', not_in: [false] }, stateColorSchema),
                                                    height: scoped({ key: 'enabled', not_in: [false] }, { type: 'number' }),
                                                    width: scoped({ key: 'enabled', not_in: [false] }, { type: 'number' })
                                                }
                                            },
                                            minor: {
                                                type: 'object',
                                                properties: {
                                                    enabled: { type: 'boolean' },
                                                    interval: scoped({ key: 'enabled', not_in: [false] }, {
                                                        type: 'number',
                                                        exclusiveMinimum: 0,
                                                        description: 'Value units between minor tick marks (default 2); fractions such as 0.5 work for small ranges. Widened to fit when the range is too large for the track'
                                                    }),
                                                    color: scoped({ key: 'enabled', not_in: [false] }, stateColorSchema),
                                                    height: scoped({ key: 'enabled', not_in: [false] }, { type: 'number' }),
                                                    width: scoped({ key: 'enabled', not_in: [false] }, { type: 'number' })
                                                }
                                            }
                                        }
                                    },
                                    labels: {
                                        type: 'object',
                                        properties: {
                                            enabled: scoped({ key: '../tick_marks.major.enabled', not_in: [false] }, { type: 'boolean' }),
                                            format: scoped([{ key: 'enabled', not_in: [false] }, { key: '../tick_marks.major.enabled', not_in: [false] }], {
                                                type: 'string', enum: ['number', 'hours_from_now'], default: 'number',
                                                description: 'What the labels say. number (default): the value. hours_from_now: the value is read as hours from now, as on a timeline: 0 reads NOW and every other label is the weekday and day it falls on (FRI 26), with no unit.',
                                                enumDescriptions: { number: 'The value', hours_from_now: 'The day, counting the value as hours from now' }
                                            }),
                                            forecast: scoped({ key: 'enabled', not_in: [false] }, {
                                                type: 'object', additionalProperties: false,
                                                description: 'The daily forecast on a timeline (format: hours_from_now): each day name carries that day\'s sky, high and low. From a place of LCARdS Config (place, or place_key with the card\'s console) or a weather entity (entity). A day too narrow for both has the forecast on a line under its name, where the track is high enough.',
                                                properties: {
                                                    entity: { type: 'string', format: 'entity', pattern: '^weather\\.', description: 'A weather entity that has a daily forecast. Used while there is no place.', examples: ['weather.home'], 'x-ui-hints': { selector: { entity: { domain: 'weather' } } } },
                                                    entity_key: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', description: 'A key of the card\'s console that holds the weather entity\'s id (the card needs console). While the key has no value entity is used.', examples: ['place.weather'] },
                                                    place: { type: 'string', pattern: '^[a-z0-9_]{1,64}$', description: 'The id of a place set up in LCARdS Config > Weather > Places. While it is not in the list the entity is used. With place_key: the place shown while the key has no value.', examples: ['home'] },
                                                    place_key: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', description: 'A key of the card\'s console that holds the place\'s id (the card needs console).', examples: ['place'] },
                                                    color: { ...stateColorSchema, description: 'Colour of the sky, the high and the low. Default: the label colour.' }
                                                }
                                            }),
                                            show_unit: scoped([{ key: 'enabled', not_in: [false] }, { key: '../tick_marks.major.enabled', not_in: [false] }], {
                                                type: 'boolean',
                                                description: 'Show unit suffix on scale labels. Set false to hide even when entity has unit_of_measurement.',
                                                examples: [true, false]
                                            }),
                                            unit: scoped([{ key: 'enabled', not_in: [false] }, { key: '../tick_marks.major.enabled', not_in: [false] }, { key: 'show_unit', not_in: [false] }], {
                                                type: 'string',
                                                description: 'Unit suffix for labels. Takes priority over entity unit_of_measurement.',
                                                examples: ['°C', '%', 'lux']
                                            }),
                                            color: scoped([{ key: 'enabled', not_in: [false] }, { key: '../tick_marks.major.enabled', not_in: [false] }], stateColorSchema),
                                            font_size: scoped([{ key: 'enabled', not_in: [false] }, { key: '../tick_marks.major.enabled', not_in: [false] }], { type: 'number', minimum: 1, default: 14, description: 'Label size, px.' }),
                                            padding: scoped([{ key: 'enabled', not_in: [false] }, { key: '../tick_marks.major.enabled', not_in: [false] }], { type: 'number', default: 3, description: 'Space between a tick and its label, px.' }),
                                            align: scoped([{ key: 'enabled', not_in: [false] }, { key: '../tick_marks.major.enabled', not_in: [false] }], {
                                                type: 'string', enum: ['start', 'end'], default: 'end',
                                                description: 'Where the labels sit across the track: end at the far edge (right of an upright gauge, bottom of a level one), start beside the ticks, so a narrow gauge stays one column in a wide card.',
                                                enumDescriptions: { start: 'Beside the ticks', end: 'At the far edge' }
                                            })
                                        }
                                    }
                                }
                            },
                            indicator: {
                                type: 'object',
                                description: 'Current value indicator configuration',
                                properties: {
                                    enabled: {
                                        type: ['boolean', 'string'],
                                        description: 'Show/hide current value indicator. Also accepts a Jinja2/JS template string resolving to a boolean (e.g. "{{ not is_state(\'sensor.x\', \'unavailable\') }}") for state-driven visibility.',
                                        'x-ui-hints': {
                                            selector: { boolean: {} }
                                        }
                                    },
                                    type: scoped({ key: 'enabled', not_in: [false] }, {
                                        type: 'string',
                                        enum: ['line', 'round', 'triangle'],
                                        description: 'Indicator shape type'
                                    }),
                                    size: scoped({ key: 'enabled', not_in: [false] }, {
                                        type: 'object',
                                        description: 'Indicator dimensions',
                                        properties: {
                                            width: {
                                                type: 'number',
                                                minimum: 0,
                                                description: 'Indicator width in pixels (or rx for round type)'
                                            },
                                            height: {
                                                type: 'number',
                                                minimum: 0,
                                                description: 'Indicator height in pixels (or ry for round type)'
                                            }
                                        }
                                    }),
                                    rotation: scoped({ key: 'enabled', not_in: [false] }, {
                                        type: 'number',
                                        minimum: -180,
                                        maximum: 180,
                                        default: 0,
                                        description: 'Rotation angle in degrees (for triangle type)',
                                        'x-ui-hints': {
                                            label: 'Rotation',
                                            helper: 'Rotate indicator in degrees',
                                            selector: {
                                                number: {
                                                    mode: 'slider',
                                                    min: -180,
                                                    max: 180,
                                                    step: 1,
                                                    unit_of_measurement: '°'
                                                }
                                            }
                                        }
                                    }),
                                    offset: scoped({ key: 'enabled', not_in: [false] }, {
                                        type: 'object',
                                        description: 'Position offset relative to progress bar end',
                                        properties: {
                                            x: {
                                                type: 'number',
                                                description: 'Horizontal offset in pixels'
                                            },
                                            y: {
                                                type: 'number',
                                                description: 'Vertical offset in pixels'
                                            }
                                        }
                                    }),
                                    color: scoped({ key: 'enabled', not_in: [false] }, stateColorSchema),
                                    border: scoped({ key: 'enabled', not_in: [false] }, {
                                        type: 'object',
                                        description: 'Indicator border configuration',
                                        properties: {
                                            enabled: {
                                                type: 'boolean',
                                                description: 'Enable indicator border'
                                            },
                                            width: {
                                                type: 'number',
                                                minimum: 0,
                                                description: 'Border width in pixels'
                                            },
                                            color: stateColorSchema
                                        }
                                    })
                                }
                            },
                            lanes: {
                                type: 'object',
                                description: 'The rows of a level gauge\'s bands that name a lane (ranges[].lane). Left out: the lanes share the height of the track. With a height they are thin rows under the marks, so a track holds many, each with its name (the band\'s label.text)',
                                properties: {
                                    height: { type: 'number', minimum: 1, description: 'The height of each lane, px. Left out: the lanes share the track\'s height' },
                                    gap: { type: 'number', minimum: 0, default: 2, description: 'The space between two lanes, px, when height is set. Default: 2' },
                                    offset: { type: 'number', description: 'Where the first lane starts, px from the top of the track, when height is set. Default: just under the small marks and the progress bar' }
                                },
                                additionalProperties: false
                            },
                            marker_indicator: {
                                type: 'object',
                                description: 'Default shape for value-marker indicators (ranges with a "value" key). Overrides global defaults for this preset/component. Can still be overridden per-range via the range\'s own "indicator" block. Defaults: type=triangle, size=20×20, rotation=180.',
                                properties: {
                                    type: {
                                        type: 'string',
                                        enum: ['line', 'round', 'triangle'],
                                        description: 'Marker indicator shape type (default: triangle)'
                                    },
                                    align: {
                                        type: 'string',
                                        enum: ['start', 'center', 'end'],
                                        default: 'start',
                                        description: 'Cross-axis alignment within the track zone. start (default)=left edge (vertical)/top (horizontal), center=middle, end=right/bottom. On a ring each marker type has its own default (line start, triangle end, round center).',
                                        'x-ui-hints': {
                                            label: 'Cross-axis Align',
                                            helper: 'Where to pin the marker along the non-value axis (start = tick-edge on Picard)',
                                            selector: { select: { mode: 'dropdown', options: [
                                                { value: 'start', label: 'Start (left / top)' },
                                                { value: 'center', label: 'Center (default)' },
                                                { value: 'end', label: 'End (right / bottom)' }
                                            ]}}
                                        }
                                    },
                                    size: {
                                        type: 'object',
                                        properties: {
                                            width: { type: 'number', minimum: 0, description: 'Width in pixels' },
                                            height: { type: 'number', minimum: 0, description: 'Height in pixels' }
                                        }
                                    },
                                    rotation: {
                                        type: 'number',
                                        minimum: -180,
                                        maximum: 180,
                                        default: 180,
                                        description: 'Rotation in degrees (default: 180, triangle points toward ticks)',
                                        'x-ui-hints': {
                                            selector: { number: { mode: 'slider', min: -180, max: 180, step: 1, unit_of_measurement: '°' } }
                                        }
                                    },
                                    offset: {
                                        type: 'object',
                                        description: 'Fine-tune position within the track zone after align is applied. offset.x=minorHeight+trimWidth (default 20) places the triangle tip at the outer edge of minor ticks when align=start.',
                                        properties: {
                                            x: { type: 'number', description: 'Horizontal offset in pixels' },
                                            y: { type: 'number', description: 'Vertical offset in pixels' }
                                        }
                                    },
                                    color: stateColorSchema,
                                    border: {
                                        type: 'object',
                                        properties: {
                                            enabled: { type: 'boolean' },
                                            width: { type: 'number', minimum: 0 },
                                            color: stateColorSchema
                                        }
                                    }
                                }
                            }
                        }
                    },
                    border: {
                        type: 'object',
                        description: 'Per-side border configuration with optional corner radius',
                        properties: {
                            radius: {
                                oneOf: [
                                    {
                                        type: 'number',
                                        minimum: 0,
                                        description: 'Uniform corner radius in pixels applied to all four card corners',
                                        examples: [12, 8, 0]
                                    },
                                    {
                                        type: 'string',
                                        description: 'CSS variable or px/rem value for uniform corner radius, resolved at render time',
                                        examples: [
                                            'var(--ha-card-border-radius, var(--ha-border-radius-lg))',
                                            'var(--ha-border-radius-lg)',
                                            '12px',
                                            '0.75rem'
                                        ]
                                    },
                                    {
                                        type: 'object',
                                        description: 'Per-corner radius: use to round only specific corners (e.g. only the free end on a bordered LCARS slider). Each corner also accepts a CSS variable string.',
                                        properties: {
                                            top_left:     { oneOf: [ { type: 'number', minimum: 0 }, { type: 'string' } ] },
                                            top_right:    { oneOf: [ { type: 'number', minimum: 0 }, { type: 'string' } ] },
                                            bottom_right: { oneOf: [ { type: 'number', minimum: 0 }, { type: 'string' } ] },
                                            bottom_left:  { oneOf: [ { type: 'number', minimum: 0 }, { type: 'string' } ] }
                                        }
                                    }
                                ],
                                description: 'Corner radius: number or CSS variable string for uniform rounding, or per-corner object. Supports var(--ha-card-border-radius), px values, and rem values.',
                                examples: [
                                    12,
                                    'var(--ha-card-border-radius, var(--ha-border-radius-lg))',
                                    'var(--ha-border-radius-lg)',
                                    { top_left: 0, bottom_left: 0, top_right: 'var(--ha-card-border-radius, var(--ha-border-radius-lg))', bottom_right: 'var(--ha-card-border-radius, var(--ha-border-radius-lg))' }
                                ],
                                'x-ui-hints': {
                                    label: 'Corner Radius',
                                    helper: 'Round the card corners. Accepts a pixel number, a CSS variable (e.g. var(--ha-card-border-radius)), or YAML per-corner object for individual corner control.',
                                    selector: { number: { min: 0, max: 200, mode: 'box', unit_of_measurement: 'px' } }
                                }
                            },
                            left: {
                                type: 'object',
                                description: 'Left border cap configuration',
                                properties: {
                                    enabled: {
                                        type: 'boolean',
                                        description: 'Enable left border'
                                    },
                                    size: {
                                        type: 'number',
                                        minimum: 0,
                                        description: 'Border width in pixels'
                                    },
                                    color: stateColorSchema
                                }
                            },
                            top: {
                                type: 'object',
                                description: 'Top border cap configuration',
                                properties: {
                                    enabled: {
                                        type: 'boolean',
                                        description: 'Enable top border'
                                    },
                                    size: {
                                        type: 'number',
                                        minimum: 0,
                                        description: 'Border height in pixels'
                                    },
                                    color: stateColorSchema
                                }
                            },
                            right: {
                                type: 'object',
                                description: 'Right border cap configuration',
                                properties: {
                                    enabled: {
                                        type: 'boolean',
                                        description: 'Enable right border'
                                    },
                                    size: {
                                        type: 'number',
                                        minimum: 0,
                                        description: 'Border width in pixels'
                                    },
                                    color: stateColorSchema
                                }
                            },
                            bottom: {
                                type: 'object',
                                description: 'Bottom border cap configuration',
                                properties: {
                                    enabled: {
                                        type: 'boolean',
                                        description: 'Enable bottom border'
                                    },
                                    size: {
                                        type: 'number',
                                        minimum: 0,
                                        description: 'Border height in pixels'
                                    },
                                    color: stateColorSchema
                                }
                            }
                        }
                    },

                    range: {
                        type: 'object',
                        description: 'Visual styling for range-band frame/border elements (used by components like Picard that render a decorative frame around the ranges track).',
                        properties: {
                            border: {
                                type: 'object',
                                description: 'Picard: the lines between the range bands in its range column.',
                                properties: {
                                    color: { ...stateColorSchema, description: 'Colour of the lines between the bands (default: theme:components.slider.range.border.color).' },
                                    gap: { type: 'number', minimum: 0, default: 2, description: 'Width of those lines, px.' }
                                }
                            },
                            frame: {
                                type: 'object',
                                description: 'Range track frame styling (decorative outline, e.g. Picard component)',
                                properties: {
                                    color: { ...stateColorSchema, description: 'Range frame colour. Falls back to the top border colour if unset.' }
                                }
                            }
                        }
                    },

                    solid_bar: {
                        type: 'object',
                        description: 'Solid value-bar styling (used by components with a dedicated solid-bar zone, e.g. Picard).',
                        properties: {
                            color: { ...stateColorSchema, description: 'Solid bar colour. Falls back to the top border colour if unset.' }
                        }
                    },

                    animation: {
                        type: 'object',
                        description: 'Styling for the built-in scanning/activity animation indicator (used by components like Picard/Demo).',
                        properties: {
                            indicator: {
                                type: 'object',
                                properties: {
                                    color: { ...stateColorSchema, description: 'Animation indicator colour (default: theme:components.slider.animation.indicator.color)' }
                                }
                            }
                        }
                    },

                    // ====================================================================
                    // RANGES CONFIGURATION (Phase 2)
                    // ====================================================================

                    ranges: {
                        type: 'array',
                        description: 'Colour-coded value ranges and point markers.\n\nTwo item types:\n• Band range (min+max): coloured background zone, rect in gauge mode, segment overrides in pills mode.\n• Value marker (value): live point indicator, triangle on gauge ticks, highlighted pill in pills mode.\n\nmin/max/value resolve static numbers, {entity.state}/{entity.attributes.x}/{states.domain.object_id.state} tokens, {datasource:name}, {config.x}/{variables.x} tokens, theme token references, and [[[JS]]], evaluated synchronously (no Jinja2; see range.label.text for full Jinja2/DataSource async support on the label caption).',
                        items: {
                            type: 'object',
                            properties: {
                                min: {
                                    type: ['number', 'string'],
                                    description: 'Range start value (in display space). Supports static numbers or templates: {entity.state}, {entity.attributes.xxx}, {states.domain.object_id.state}, {datasource:name}, {config.x}, {variables.x}, [[[JS return expr]]], or {console:key}. (Synchronous only; no Jinja2.)',
                                    examples: [0, 18, 80, '{entity.attributes.min_temp}', '{states.input_number.low.state}', '{datasource:low_threshold}', '[[[return Number(entity.state) - 5]]]']
                                },
                                max: {
                                    type: ['number', 'string'],
                                    description: 'Range end value (in display space): a number or a template, as min.',
                                    examples: [20, 24, 100, '{entity.attributes.max_temp}']
                                },
                                lane: {
                                    type: 'integer',
                                    minimum: 1,
                                    description: 'A gauge band\'s row across the track, 1 the first. Left out: the whole track. The rows share the track, or are thin rows of style.gauge.lanes.height; label.text names the lane.'
                                },
                                // (a colour, a colour for each state of the slider's entity, or a colour that follows a console key)
                                color: {
                                    description: 'The band\'s or marker\'s colour: one colour, a colour for each state of the slider\'s entity, or { map_range: { key, ... } } to follow a console key (a colour for each state or range of the key, such as above:2.5, else default): an alert\'s band in the colour of its severity.',
                                    oneOf: [
                                        ...stateColorSchema.oneOf,
                                        { type: 'object', title: 'A colour that follows a console key', required: ['map_range'], additionalProperties: false, properties: { map_range: mapRangeValueSchema } }
                                    ]
                                },
                                hatch: {
                                    type: 'boolean',
                                    default: false,
                                    description: 'A band on a level gauge: true fills it with slanted lines in its colour, inside a thin outline, in place of a solid fill: what is expected beside what was measured (a timeline\'s forecast). Default: false.'
                                },
                                border: {
                                    type: 'object',
                                    additionalProperties: false,
                                    description: 'A band on a level gauge: an outline round it, inside its edge and at full strength whatever the band\'s opacity, to mark one band among others (the alert that is selected).',
                                    properties: {
                                        color: { ...stateColorSchema, description: 'Outline colour. Default: var(--lcars-text-light).' },
                                        width: { type: 'number', minimum: 0, default: 2, description: 'Outline width in pixels. Default: 2; 0 draws none.' }
                                    }
                                },
                                opacity: {
                                    type: 'number',
                                    minimum: 0,
                                    maximum: 1,
                                    default: 0.3,
                                    description: 'Band opacity (0=transparent, 1=solid). Default 0.3 in gauge mode, 1 for the shaped and ring components.'
                                },
                                value: {
                                    type: ['string', 'number'],
                                    description: 'Numeric value or template resolving to a position on the track. When present (instead of min/max), renders a point marker rather than a coloured band. Supports {entity.state}, {entity.attributes.xxx}, {states.domain.object_id.state}, {datasource:name}, {config.x}, {variables.x}, and [[[JS]]] templates. (Synchronous only; no Jinja2.)',
                                    'x-ui-hints': {
                                        label: 'Marker Value',
                                        helper: 'Template or number: places a visual marker at this value rather than drawing a coloured band'
                                    }
                                },
                                indicator: {
                                    type: 'object',
                                    description: 'Per-marker indicator shape. Gauge mode: fallback chain this block → style.gauge.marker_indicator (preset default) → hardcoded defaults (triangle 20×20, rotation 180, no border). Ring (component: ring): type line (default, a radial line from the inner edge past the ring), triangle (outside the ring, pointing at it) or round (a dot on the band); align start/center/end anchors it at the inner edge, the band middle or the outer edge; size, color, border and offset.y (radial shift, positive outward) apply; rotation follows the ring.',
                                    properties: {
                                        type: { type: 'string', enum: ['line', 'round', 'triangle'], description: 'Indicator shape type (default: triangle on a gauge, line on a ring)' },
                                        align: {
                                            type: 'string',
                                            enum: ['start', 'center', 'end'],
                                            description: 'Cross-axis alignment: start=left/top edge, center=middle, end=right/bottom. Overrides the preset marker_indicator.align for this range only. Default: marker_indicator.align (start) on a gauge; on a ring per type (line start, triangle end, round center).'
                                        },
                                        color: { ...stateColorSchema, description: 'Indicator fill color (defaults to range color). Supports state-object syntax ({ active, inactive, above:N, … }) and theme:/var()/computed colour tokens.' },
                                        size: {
                                            type: 'object',
                                            properties: {
                                                width: { type: 'number', description: 'Width in pixels' },
                                                height: { type: 'number', description: 'Height in pixels' }
                                            }
                                        },
                                        offset: {
                                            type: 'object',
                                            properties: {
                                                x: { type: 'number', description: 'Horizontal offset in pixels' },
                                                y: { type: 'number', description: 'Vertical offset in pixels' }
                                            }
                                        },
                                        rotation: { type: 'number', description: 'Rotation angle in degrees' },
                                        border: {
                                            type: 'object',
                                            properties: {
                                                enabled: { type: 'boolean', default: false, description: 'Draw an outline on the marker (default false)' },
                                                color: { ...stateColorSchema, description: 'Outline colour. Default theme:components.slider.indicator.border.color.' },
                                                width: { type: 'number', description: 'Outline width in pixels (default 1)' }
                                            }
                                        }
                                    }
                                },
                                pill_style: {
                                    type: 'object',
                                    description: 'Pills mode: visual appearance of the marker pill.',
                                    properties: {
                                        stroke: { type: 'boolean', default: true, description: 'Show an outline border on the marker pill to distinguish it from neighbours' },
                                        stroke_width: { type: 'number', default: 2, description: 'Border thickness in pixels' },
                                        stroke_color: { ...stateColorSchema, description: 'Outline border colour. Falls back to the pill fill colour (range.color) if unset.' }
                                    },
                                    'x-ui-hints': {
                                        label: 'Pill Marker Style',
                                        helper: 'Controls how the marker pill appears in pills mode'
                                    }
                                },
                                label: {
                                    type: 'object',
                                    description: 'Optional text caption shown next to the marker (gauge mode), the highlighted pill (pills mode) or outside the ring beyond the marker (ring). On a band with a lane on a level gauge: the lane\'s name, written at the band\'s start.',
                                    properties: {
                                        text: {
                                            type: 'string',
                                            description: 'Label text. Supports the full template system: {entity.attributes.xxx} / {states.entity_id.state} tokens, {{ Jinja2 }}, [[[ JS ]]], and {datasource:name} references, or a plain static string.',
                                            'x-ui-hints': {
                                                label: 'Label Text',
                                                helper: 'Static text or a template: {entity.attributes.x} / {states.entity_id.state} tokens, {{ Jinja2 }}, [[[ JS ]]], or {datasource:name} are all supported.'
                                            }
                                        },
                                        color: { ...stateColorSchema, description: 'State-based colour of the label text. Falls back to theme:components.slider.indicator.label.color.' },
                                        font_size: { type: 'number', description: 'Label font size in pixels. Defaults to the gauge tick-label size.' },
                                        offset: {
                                            type: 'object',
                                            description: 'Pixel offset from the marker’s default label position (above the marker in horizontal orientation, beside it in vertical).',
                                            properties: {
                                                x: { type: 'number', description: 'Horizontal offset in pixels' },
                                                y: { type: 'number', description: 'Vertical offset in pixels' }
                                            }
                                        }
                                    },
                                    'x-ui-hints': {
                                        label: 'Label',
                                        helper: 'Optional text caption shown next to the marker'
                                    }
                                }
                            }
                        },
                        examples: [
                            [
                                { min: 0, max: 20, color: 'var(--error-color)', opacity: 0.3 },
                                { min: 20, max: 80, color: 'var(--success-color)', opacity: 0.3 },
                                { min: 80, max: 100, color: 'var(--warning-color)', opacity: 0.3 }
                            ]
                        ],
                        'x-ui-hints': {
                            label: 'Value Ranges',
                            helper: 'Define colour-coded zones to provide visual context for values (e.g., cold/comfort/hot)'
                        }
                    },

                    // ====================================================================
                    // RING COMPONENT CONFIGURATION
                    // ====================================================================

                    ring: {
                        type: 'object',
                        description: 'Ring gauge configuration (used with component: ring). Angles are in degrees, 0 = top, clockwise; the value arc fills from start_angle to end_angle.',
                        properties: {
                            start_angle: {
                                type: 'number',
                                default: -135,
                                description: 'Angle where the ring starts (the minimum), in degrees: 0 = top, 90 = right, -90 = left. Default -135.',
                                'x-ui-hints': {
                                    label: 'Start Angle',
                                    selector: { number: { min: -360, max: 360, step: 5, mode: 'box', unit_of_measurement: '°' } }
                                }
                            },
                            end_angle: {
                                type: 'number',
                                default: 135,
                                description: 'Angle where the ring ends (the maximum), in degrees, clockwise from start_angle. An end at or before the start wraps round; equal angles draw a full ring. Default 135 (a 270 degree sweep with the gap at the bottom).',
                                'x-ui-hints': {
                                    label: 'End Angle',
                                    selector: { number: { min: -360, max: 360, step: 5, mode: 'box', unit_of_measurement: '°' } }
                                }
                            },
                            thickness: {
                                oneOf: [
                                    { type: 'number', minimum: 1, description: 'Thickness in pixels' },
                                    { type: 'string', pattern: '^\\d+(\\.\\d+)?(%|px)$', description: 'Percentage of the ring diameter (e.g. 12%) or pixels (e.g. 14px)' }
                                ],
                                default: '12%',
                                description: 'Ring band thickness: a percentage of the ring diameter (e.g. 12%) or pixels (a number or e.g. 14px). Default 12%.',
                                examples: ['12%', '20%', 14],
                                'x-ui-hints': {
                                    label: 'Thickness',
                                    helper: 'Percent of the ring diameter (12%) or pixels (14)',
                                    selector: { text: {} }
                                }
                            },
                            cap: {
                                type: 'string',
                                enum: ['round', 'flat'],
                                default: 'round',
                                description: 'Ends of the track and value arcs: round or flat. Default round.',
                                enumDescriptions: ['Rounded ends', 'Square-cut ends'],
                                'x-ui-hints': { label: 'Arc Ends' }
                            },
                            track: {
                                type: 'object',
                                description: 'The unfilled ring (the whole sweep, under the value arc)',
                                properties: {
                                    color: {
                                        ...stateColorSchema,
                                        description: 'Track colour. Supports state-object syntax and theme:/var()/computed colour tokens. Default theme:components.slider.ring.track.color.'
                                    }
                                }
                            },
                            fill: {
                                type: 'object',
                                description: 'The value arc',
                                properties: {
                                    color: {
                                        ...stateColorSchema,
                                        description: 'Value arc colour. Supports state-object syntax ({ active, inactive, above:N, ... }) and theme:/var()/computed colour tokens. Default theme:components.slider.ring.fill.color.'
                                    }
                                }
                            },
                            scale: {
                                type: 'object',
                                description: 'Ticks and value labels outside the ring: the same keys as style.gauge.scale. A tick level, or the labels, shows when its block is set.',
                                properties: {
                                    tick_marks: {
                                        type: 'object',
                                        description: 'Major and minor tick marks at value intervals',
                                        properties: {
                                            major: {
                                                type: 'object',
                                                description: 'Major ticks. Shown when this block is set (enabled defaults to true).',
                                                properties: {
                                                    enabled: { type: 'boolean', default: true, description: 'Show the major ticks (default true once the block is set)' },
                                                    interval: { type: 'number', exclusiveMinimum: 0, default: 10, description: 'Value units between major ticks, counted from the display minimum (default 10). Widened to fit when the range is too large (at most 60 major ticks)' },
                                                    height: { type: 'number', minimum: 1, default: 8, description: 'Tick length in pixels, outward from the ring (default 8)' },
                                                    width: { type: 'number', minimum: 0.5, default: 2, description: 'Tick line width in pixels (default 2)' },
                                                    color: { ...stateColorSchema, description: 'Major tick colour. Default theme:components.slider.gauge.tick.major.color.default.' }
                                                }
                                            },
                                            minor: {
                                                type: 'object',
                                                description: 'Minor ticks. Shown when this block is set (enabled defaults to true).',
                                                properties: {
                                                    enabled: { type: 'boolean', default: true, description: 'Show the minor ticks (default true once the block is set)' },
                                                    interval: { type: 'number', exclusiveMinimum: 0, default: 2, description: 'Value units between minor ticks, counted from the display minimum (default 2). Widened to fit when the range is too large (at most 240 minor ticks)' },
                                                    height: { type: 'number', minimum: 1, default: 4, description: 'Tick length in pixels, outward from the ring (default 4)' },
                                                    width: { type: 'number', minimum: 0.5, default: 1, description: 'Tick line width in pixels (default 1)' },
                                                    color: { ...stateColorSchema, description: 'Minor tick colour. Default theme:components.slider.gauge.tick.minor.color.default.' }
                                                }
                                            }
                                        }
                                    },
                                    labels: {
                                        type: 'object',
                                        description: 'Value labels at the major tick interval (tick_marks.major.interval, default 10). Shown when this block is set.',
                                        properties: {
                                            enabled: { type: 'boolean', default: true, description: 'Show the labels (default true once the block is set)' },
                                            format: { type: 'string', enum: ['number', 'hours_from_now'], default: 'number', description: 'What the labels say. number (default): the value. hours_from_now: the value is read as hours from now: 0 reads NOW and every other label is the weekday and day it falls on (FRI 26), with no unit.', enumDescriptions: { number: 'The value', hours_from_now: 'The day, counting the value as hours from now' } },
                                            show_unit: { type: 'boolean', default: true, description: 'Add the unit to each label. Set false to hide it even when the entity has a unit.' },
                                            unit: scoped({ key: 'show_unit', not_in: [false] }, { type: 'string', description: 'Unit suffix for the labels. Takes priority over the display unit and the entity unit_of_measurement.', examples: ['%', '°C'] }),
                                            color: { ...stateColorSchema, description: 'Label colour. Default theme:components.slider.gauge.label.color.default.' },
                                            font_size: { type: 'number', minimum: 1, default: 12, description: 'Label font size in pixels (default 12)' },
                                            padding: { type: 'number', minimum: 0, default: 3, description: 'Gap between the ticks and the labels in pixels (default 3)' }
                                        }
                                    }
                                }
                            },
                            focus_ring: {
                                type: 'boolean',
                                default: false,
                                description: 'Outline the ring while it has keyboard focus (default false: most rings are used by touch). Keyboard control works either way.',
                                'x-ui-hints': { label: 'Show Focus Outline' }
                            },
                            padding: {
                                type: 'number',
                                minimum: 0,
                                description: 'Room left outside the ring for the scale, value markers and their labels, in pixels. Worked out from them when unset; set it to line up several rings or to give long labels more room.',
                                'x-ui-hints': {
                                    label: 'Outside Padding',
                                    helper: 'Leave empty to size it from the scale and marker labels',
                                    selector: { number: { min: 0, max: 200, mode: 'box', unit_of_measurement: 'px' } }
                                }
                            }
                        }
                    },

                    // ====================================================================
                    // SHAPED COMPONENT CONFIGURATION
                    // ====================================================================

                    shaped: {
                        type: 'object',
                        description: 'Shaped component configuration (used with component: shaped)',
                        properties: {
                            type: {
                                type: 'string',
                                enum: ['lozenge', 'rect', 'rounded', 'diamond', 'hexagon', 'polygon', 'path'],
                                default: 'lozenge',
                                description: 'Shape boundary for the clip path',
                                'x-ui-hints': {
                                    label: 'Shape Type',
                                    helper: 'Geometry used to clip the slider fill'
                                }
                            },
                            radius: scoped({ key: 'type', in: ['lozenge', 'rounded'] }, {
                                type: 'number',
                                description: 'Corner radius in pixels: lozenge auto = min(w,h)/2, rounded default = 8',
                                examples: [8, 20, 40],
                                'x-ui-hints': {
                                    label: 'Corner Radius',
                                    helper: 'Override automatic corner radius (lozenge / rounded shapes)',
                                    selector: { number: { min: 0, max: 200, mode: 'box', unit_of_measurement: 'px' } }
                                }
                            }),
                            fill: {
                                type: 'object',
                                description: 'Value fill appearance (the “filled” portion of the shape)',
                                properties: {
                                    color: {
                                        ...stateColorSchema,
                                        description: 'Fill colour. Supports state-object syntax ({ active, inactive, above:N, … }) and theme:/var()/computed colour tokens.'
                                    }
                                }
                            },
                            text_bands: {
                                type: 'object',
                                description: 'Band sizes (pixels reserved outside the shape body for text fields)',
                                properties: {
                                    top: {
                                        type: 'object',
                                        description: 'Top band (vertical mode only)',
                                        properties: { size: { type: 'number', default: 36, 'x-ui-hints': { selector: { number: { min: 0, max: 200, mode: 'box', unit_of_measurement: 'px' } } } } }
                                    },
                                    bottom: {
                                        type: 'object',
                                        description: 'Bottom band (vertical mode only)',
                                        properties: { size: { type: 'number', default: 36, 'x-ui-hints': { selector: { number: { min: 0, max: 200, mode: 'box', unit_of_measurement: 'px' } } } } }
                                    },
                                    left: {
                                        type: 'object',
                                        description: 'Left band (horizontal mode only)',
                                        properties: { size: { type: 'number', default: 60, 'x-ui-hints': { selector: { number: { min: 0, max: 200, mode: 'box', unit_of_measurement: 'px' } } } } }
                                    },
                                    right: {
                                        type: 'object',
                                        description: 'Right band (horizontal mode only)',
                                        properties: { size: { type: 'number', default: 60, 'x-ui-hints': { selector: { number: { min: 0, max: 200, mode: 'box', unit_of_measurement: 'px' } } } } }
                                    }
                                }
                            },
                            track: {
                                type: 'object',
                                description: 'Shape track appearance',
                                properties: {
                                    background: {
                                        ...stateColorSchema,
                                        description: 'Shape interior background colour (the “empty” portion). Supports state-object syntax and theme:/var()/computed colour tokens.'
                                    }
                                }
                            },
                            polygon: scoped({ key: 'type', equals: 'polygon' }, {
                                type: 'object',
                                description: 'Polygon shape options (shape type: polygon)',
                                properties: {
                                    points: {
                                        type: 'array',
                                        description: 'Array of [xPct, yPct] pairs (0–1) defining polygon vertices relative to shape bounds',
                                        'x-ui-hints': { selector: { object: {} } },
                                        items: {
                                            type: 'array',
                                            items: { type: 'number', minimum: 0, maximum: 1 },
                                            minItems: 2,
                                            maxItems: 2
                                        }
                                    }
                                }
                            }),
                            path: scoped({ key: 'type', equals: 'path' }, {
                                type: 'object',
                                description: 'Raw SVG path options (shape type: path)',
                                properties: {
                                    d: {
                                        type: 'string',
                                        description: 'SVG path d-attribute (absolute coordinates)'
                                    },
                                    translate: {
                                        type: 'boolean',
                                        default: false,
                                        description: 'Wrap path in translate(bodyX, bodyY) so coordinates are relative to the shape body origin'
                                    }
                                }
                            })
                        }
                    }
                }
            },

            // ============================================================================
            // ACTIONS
            // ============================================================================

            tap_action: actionSchema,
            hold_action: actionSchema,
            double_tap_action: actionSchema,

            // ============================================================================
            // ANIMATIONS
            // ============================================================================

            animations: {
                type: 'array',
                description: 'Visual animations triggered by user interactions or entity state changes',
                items: animationSchema
            },

            // ============================================================================
            // BACKGROUND ANIMATION
            // ============================================================================

            background_animation: backgroundAnimationSchema,

            // ============================================================================
            // VALUE TWEEN
            // ============================================================================

            value_tween: {
                type: 'object',
                description: 'Eases the gauge/pills track and markers between old and new positions on entity-driven state changes (does not affect direct drag interaction). Distinct from the animations array, which is trigger/preset based.',
                examples: [
                    { enabled: true, duration: 500, ease: 'outQuad' },
                    { enabled: true, duration: 700, ease: 'spring', targets: { track: true, markers: false } }
                ],
                properties: {
                    enabled: {
                        type: 'boolean',
                        default: true,
                        description: 'Enable value tweening. Automatically forced off when the OS-level prefers-reduced-motion setting is active, regardless of this value.',
                        'x-ui-hints': {
                            label: 'Enable Value Tween',
                            selector: { boolean: {} }
                        }
                    },
                    duration: scoped({ key: 'enabled', not_in: [false] }, {
                        type: 'number',
                        minimum: 0,
                        maximum: 5000,
                        default: 500,
                        description: 'Tween duration in milliseconds (0-5000)',
                        'x-ui-hints': {
                            label: 'Duration',
                            selector: { number: { mode: 'box', min: 0, max: 5000, step: 50, unit_of_measurement: 'ms' } }
                        }
                    }),
                    ease: scoped({ key: 'enabled', not_in: [false] }, {
                        type: 'string',
                        enum: _valueTweenEaseOptions.map(o => o.value),
                        default: 'outQuad',
                        description: 'anime.js easing function used for the tween',
                        'x-ui-hints': {
                            label: 'Easing',
                            selector: { select: { mode: 'dropdown', options: _valueTweenEaseOptions } }
                        }
                    }),
                    targets: scoped({ key: 'enabled', not_in: [false] }, {
                        type: 'object',
                        description: 'Which elements the tween applies to. All default to true.',
                        properties: {
                            track: {
                                type: 'boolean',
                                default: true,
                                description: 'Tween the gauge/shaped fill, the ring\'s value arc or the pills opacity sweep, whichever the card\'s track type uses.',
                                'x-ui-hints': { label: 'Track', selector: { boolean: {} } }
                            },
                            markers: {
                                type: 'boolean',
                                default: true,
                                description: 'Tween threshold/range marker position (and, in pills mode, which pill is highlighted). Applies to `gauge`, `pills` and the ring: `shaped` never renders markers at all.',
                                'x-ui-hints': { label: 'Markers', selector: { boolean: {} } }
                            }
                        }
                    })
                }
            },

            // ============================================================================
            // DRAG VALUE BADGE
            // ============================================================================

            drag_badge: {
                type: 'object',
                description: 'Live value badge that follows the drag position while the slider is being actively dragged by the user (never shown for entity-driven/external state changes). Mirrors Home Assistant\'s native slider drag badge.',
                examples: [
                    { enabled: true },
                    { enabled: true, format: { decimals: 0, show_unit: true }, release: { behavior: 'instant' } }
                ],
                properties: {
                    enabled: scoped({ key: '/control.locked', not_in: [true] }, {
                        type: 'boolean',
                        default: false,
                        description: 'Show a live value badge that tracks the drag position while dragging',
                        'x-ui-hints': {
                            label: 'Enable Value Badge',
                            selector: { boolean: {} }
                        }
                    }),
                    always: {
                        type: 'boolean',
                        default: false,
                        description: 'Keep the badge on the handle while the slider is not dragged: a callout that names the value wherever it stands, and follows it when something else moves it. On a level slider it is held inside the card at the ends of the track. Default: false (the badge shows only during a drag)',
                        'x-ui-hints': {
                            label: 'Always show the badge',
                            helper: 'The badge stays on the handle, not only during a drag',
                            selector: { boolean: {} }
                        }
                    },
                    position: {
                        type: 'string',
                        enum: ['below', 'above'],
                        default: 'below',
                        description: 'On a level slider: the badge under the track (below) or over it (above). Leave room for it on that side of the card. An upright slider has it beside the track and a ring in its centre. Default: below',
                        'x-ui-hints': {
                            label: 'Badge position',
                            helper: 'Under or over a level track',
                            selector: { select: { mode: 'dropdown', options: [{ value: 'below', label: 'Below the track' }, { value: 'above', label: 'Above the track' }] } }
                        }
                    },
                    format: {
                        type: 'object',
                        description: 'Number formatting for the badge text',
                        properties: {
                            decimals: {
                                type: 'number',
                                minimum: 0,
                                maximum: 4,
                                description: 'Fixed number of decimal places. Leave blank to use locale-default formatting.',
                                'x-ui-hints': {
                                    label: 'Decimal Places',
                                    helper: 'Leave blank for locale-default formatting',
                                    selector: { number: { mode: 'box', min: 0, max: 4, step: 1 } }
                                }
                            },
                            show_unit: {
                                type: 'boolean',
                                default: true,
                                description: 'Show the unit suffix on the badge',
                                'x-ui-hints': {
                                    label: 'Show Unit',
                                    selector: { boolean: {} }
                                }
                            },
                            unit: {
                                type: 'string',
                                description: 'Unit suffix override. Leave blank to use the track\'s display unit (style.track.display.unit / entity unit_of_measurement).',
                                examples: ['°C', '%', 'lux'],
                                'x-ui-hints': {
                                    label: 'Unit Override',
                                    helper: 'Leave blank to use the track\'s display unit'
                                }
                            }
                        }
                    },
                    font_size: {
                        type: 'number',
                        minimum: 8,
                        maximum: 48,
                        default: 14,
                        description: 'Badge text size in pixels',
                        'x-ui-hints': {
                            label: 'Font Size',
                            selector: { number: { mode: 'box', min: 8, max: 48, unit_of_measurement: 'px' } }
                        }
                    },
                    offset: {
                        type: 'object',
                        description: 'Pixel offset from the default anchor point (below the track in horizontal orientation, beside it in vertical).',
                        properties: {
                            x: { type: 'number', description: 'Horizontal offset in pixels' },
                            y: { type: 'number', description: 'Vertical offset in pixels' }
                        }
                    },
                    color: { ...stateColorSchema, description: 'Badge text colour. Falls back to theme:components.slider.drag_badge.text.color.' },
                    background: {
                        type: 'object',
                        description: 'Badge background chip',
                        properties: {
                            enabled: {
                                type: 'boolean',
                                default: true,
                                description: 'Show a background chip behind the badge text',
                                'x-ui-hints': { label: 'Show Background', selector: { boolean: {} } }
                            },
                            color: { ...stateColorSchema, description: 'Badge background colour. Falls back to a theme-aware translucent surface colour.' }
                        }
                    },
                    border: {
                        type: 'object',
                        description: 'Badge border',
                        properties: {
                            enabled: {
                                type: 'boolean',
                                default: true,
                                description: 'Show a border around the badge',
                                'x-ui-hints': { label: 'Show Border', selector: { boolean: {} } }
                            },
                            width: {
                                type: 'number',
                                minimum: 0,
                                maximum: 10,
                                default: 1,
                                description: 'Border width in pixels'
                            },
                            color: { ...stateColorSchema, description: 'Badge border colour. Falls back to theme:components.slider.border.color.default.' }
                        }
                    },
                    release: {
                        type: 'object',
                        description: 'What happens to the badge when the drag is released (pointer-up), before the entity commit.',
                        properties: {
                            behavior: {
                                type: 'string',
                                enum: ['fade', 'instant'],
                                default: 'fade',
                                description: 'fade = fade out over release.duration; instant = hide immediately on release. Automatically forced to instant when prefers-reduced-motion is active.',
                                'x-ui-hints': {
                                    label: 'Release Behaviour',
                                    selector: {
                                        select: {
                                            mode: 'dropdown',
                                            options: [
                                                { value: 'fade', label: 'Fade out (default)' },
                                                { value: 'instant', label: 'Hide instantly' }
                                            ]
                                        }
                                    }
                                }
                            },
                            duration: {
                                type: 'number',
                                minimum: 0,
                                maximum: 2000,
                                default: 500,
                                description: 'Fade-out duration in milliseconds (only used when behavior = fade)',
                                'x-ui-hints': {
                                    label: 'Fade Duration',
                                    selector: { number: { mode: 'box', min: 0, max: 2000, step: 50, unit_of_measurement: 'ms' } }
                                }
                            }
                        }
                    }
                }
            },

            // ============================================================================
            // SOUNDS
            // ============================================================================

            sounds: soundsSchema,

            grid_options: gridOptionsSchema
        }
    });
}
