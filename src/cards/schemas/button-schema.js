/**
 * Button Card Schema - Unified
 *
 * Complete schema for button card validation.
 * Uses shared schema components from common-schemas.js for consistency.
 *
 * This schema is ONLY for validation, not UI generation.
 * Editor UI is defined separately in lcards-button-editor.js config.
 */

import { withDynamicValues } from './dynamic-values-schema.js';
import { scoped } from './scoped.js';
import { COLOR_VALUE_PATTERN } from '../../core/themes/color-syntax.js';
import { dataSourcesSchema, actionSchema, animationSchema, filterSchema, stateColorSchema, stateIconSchema, paddingSchema, getTextSchema, gridOptionsSchema, entitySchema, entityKeySchema, placeSchema, placeKeySchema, placeStateKeySchema, forecastSchema, cardIdSchema, tagsSchema, backgroundAnimationSchema, cardHeightSchema, cardWidthSchema, cardMinHeightSchema, cardMinWidthSchema, cardMaxHeightSchema, cardMaxWidthSchema, cardOverflowSchema, cardOverflowXSchema, cardOverflowYSchema, cardZIndexSchema, triggersUpdateSchema, stateClassificationSchema, cardLevelProperties, letterSpacingSchema } from './common-schemas.js';

/**
 * Get complete button card schema
 * @param {Object} [options] - Schema options
 * @param {Array<string>} [options.availablePresets] - Available preset names
 * @param {Array<string>} [options.positionEnum] - Available positions
 * @returns {Object} Complete button schema
 */
export function getButtonSchema(options = {}) {
    const {
        availablePresets = [],
        positionEnum = []
    } = options;

    // Action, animation, and filter schemas imported from common-schemas.js

    /**
     * Groups of a drawing's parts (src/cards/svg-groups.js): svg.groups, and
     * <component>.groups on every component.
     */
    const groupsSchema = {
        type: 'object',
        description: 'Groups of the drawing\'s parts: one segment config (entity, state colours, actions) shared by every part in the group. Groups marked in the drawing (data-lcards-group, as the warp core\'s are) need only an entity; a group named here can also list its own segments. A part\'s own segment config wins over its group.',
        additionalProperties: {
            type: 'object',
            additionalProperties: false,
            description: 'One group: its parts and the config they share',
            properties: {
                type: {
                    type: 'string',
                    enum: ['level', 'state'],
                    description: 'How the parts follow the entity. state: every part takes the state colours for the entity\'s state. level: the parts light one by one as the value rises through input; a part the value has reached counts as active (number keys such as above:80 still apply), one it has not reached as inactive. Default: from the drawing, else state.',
                },
                segments: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'The part ids in the group, in order (the first lights first). Replaces the drawing\'s own list.',
                },
                entity: { type: 'string', description: 'The entity every part of the group follows. Default: the card\'s entity.', 'x-ui-hints': { selector: { entity: {} } } },
                attribute: { type: 'string', description: 'An attribute of the entity to follow in place of its state' },
                style: {
                    type: 'object',
                    additionalProperties: false,
                    description: 'The parts\' look, as on a segment: each key a value or a state map. On a level group, active is the colour of a lit part and inactive of an unlit one (default: the drawing\'s colours).',
                    properties: {
                        fill: { ...stateColorSchema, description: 'Fill colour, or a state map of colours' },
                        stroke: { ...stateColorSchema, description: 'Stroke colour, or a state map of colours' },
                        'stroke-width': { type: ['number', 'string'], description: 'Stroke width, px or a CSS length' },
                        opacity: { type: 'number', minimum: 0, maximum: 1, description: 'Opacity, 0 to 1' },
                    },
                },
                // the shared schemas as they are, so the published schema packs them once
                tap_action: actionSchema,
                hold_action: actionSchema,
                double_tap_action: actionSchema,
                input: {
                    type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2,
                    description: 'The values for the low and the high end, [low, high]: none lit and all lit. Default: [0, 100].',
                },
            },
        },
    };

    const schema = {
        $schema: 'http://json-schema.org/draft-07/schema#',
        $id: 'https://github.com/snootched/lcards/schemas/button-schema',
        title: 'LCARdS Button Card Configuration',
        description: 'Complete configuration schema for lcards-button custom card',
        type: 'object',
        properties: {
            // rules, sounds, variables, zones, debug_zones (LCARdSCard base); card entries below win.
            ...cardLevelProperties,
            // ============================================================================
            // HOME ASSISTANT REQUIRED PROPERTIES
            // ============================================================================

            type: {
                type: 'string',
                const: 'custom:lcards-button',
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
            // INTERACTIVE / DECORATIVE MODE
            // ============================================================================

            interactive: {
                type: 'boolean',
                description: 'When false, hover colour changes and hover animations are suppressed. The cursor defaults to the arrow unless overridden via style.cursor. Tap/hold actions still fire if configured. Left out, a button is interactive when it has a tap, hold or double tap action, a component or SVG segments, an animation the pointer starts (on_tap, on_hover, ...), or an entity its default tap (toggle) can switch (lights, switches, input booleans, covers, locks, ...), and decorative (false) otherwise: a title, a filler, or a readout of a sensor or number.',
                'x-ui-hints': {
                    label: 'Show hover effects',
                    helper: 'Disable to suppress colour change and hover animations on mouse-over. Does not affect tap/hold actions.'
                }
            },

            // ============================================================================
            // CONTROL BEHAVIOR
            // ============================================================================

            control: {
                type: 'object',
                description: 'No longer used: a button has no value to set, so this had no effect. Kept so older configs still validate.',
                deprecated: true,
                additionalProperties: true
            },

            // ============================================================================
            // MODE: PRESET OR COMPONENT
            // ============================================================================

            preset: {
                type: 'string',
                description: 'Style preset name (button preset when used alone; component preset name when component is set)',
                examples: availablePresets,
                'x-ui-hints': {
                    label: 'Style Preset',
                    helper: 'Choose a pre-configured button style. Use "component" instead for advanced layouts like D-pad.',
                }
            },

            component: {
                type: 'string',
                enum: ['dpad', 'dpad_voyager', 'alert', 'brackets', 'warp_core'],
                description: 'Component type (mutually exclusive with preset)',
                enumDescriptions: [
                    'D-pad directional control (up/down/left/right/center)',
                    'D-pad directional control, Voyager LCARS ring styling (up/down/left/right/center)',
                    'Alert symbol with animated bar segments (red/blue/green/yellow/grey/black)',
                    'Bracket arcs ( ) framing a round display; content in the center zone',
                    'The Enterprise-D warp core as a schematic, with groups matter, antimatter and hatch'
                ]
            },

            // ============================================================================
            // TEXT CONFIGURATION
            // ============================================================================

            text: getTextSchema({ positionEnum }),

            // ============================================================================
            // ICON CONFIGURATION
            // ============================================================================

            show_icon: {
                type: 'boolean',
                description: 'Whether to show the icon. Default: the preset\'s setting (some presets show it), else false.'
            },

            icon_area: {
                type: 'string',
                enum: ['left', 'right', 'top', 'bottom', 'none'],
                default: 'left',
                description: 'Icon area position relative to main area',
                enumDescriptions: [
                    'Vertical bar on left side',
                    'Vertical bar on right side',
                    'Horizontal bar at top',
                    'Horizontal bar at bottom',
                    'No separate icon area (icon in main area)'
                ]
            },

            icon: {
                type: 'string',
                examples: ['mdi:lightbulb', 'mdi:home', 'si:github', 'mdi:thermometer'],
                'x-ui-hints': {
                    label: 'Icon',
                    selector: {
                        icon: {}
                    }
                }
            },

            icon_area_background: {
                title: 'Icon Area Background Colour',
                description: 'Background colour for the icon area (supports state-based colours)',
                default: 'transparent',
                $comment: 'Icon area background is independent of main card background. Useful for creating visual separation.',
                ...stateColorSchema
            },

            icon_area_size: {
                type: 'number',
                minimum: 20,
                maximum: 500,
                description: 'Fixed size for icon area in pixels (width for left/right, height for top/bottom). Default: the preset\'s size, else sized to the icon (icon size plus spacing on both sides plus the divider).',
                'x-ui-hints': {
                    label: 'Icon Area Size',
                    helper: 'Size in pixels',
                    selector: {
                        number: {
                            mode: 'box',
                            min: 20,
                            max: 500,
                            step: 1,
                            unit_of_measurement: 'px'
                        }
                    }
                }
            },

            divider: {
                type: 'object',
                description: 'Divider line between icon area and main area',
                examples: [{
                    width: 2,
                    color: '#FF9900'
                }],
                properties: {
                    width: {
                        type: 'number',
                        minimum: 0,
                        maximum: 200,
                        description: 'Divider width in pixels (0 = no divider). Default: the preset\'s width, else the theme\'s, else 6.',
                        'x-ui-hints': {
                            label: 'Width',
                            helper: 'Divider line width',
                            selector: {
                                number: {
                                    mode: 'box',
                                    min: 0,
                                    max: 200,
                                    step: 1,
                                    unit_of_measurement: 'px'
                                }
                            }
                        }
                    },
                    color: {
                        type: 'string',
                        pattern: COLOR_VALUE_PATTERN,
                        description: 'Divider colour',
                        examples: ['#FF9900', 'rgba(255, 153, 0, 0.5)']
                    }
                }
            },

            icon_style: {
                type: 'object',
                description: 'Advanced icon styling configuration',
                examples: [{
                    color: '#FF9900',
                    size: 32,
                    position: 'center'
                }],
                properties: {
                    type: {
                        type: 'string',
                        deprecated: true,
                        description: 'No longer used: the icon type comes from the icon\'s prefix (mdi:, si:) or entity. Kept so older configs still validate.'
                    },
                    color: stateColorSchema,
                    icon: {
                        title: 'State-Dependent Icons',
                        description: 'Override icon per entity state. Falls back to the top-level "icon" field when no state matches.',
                        ...stateIconSchema,
                        'x-ui-hints': {
                            ...stateIconSchema['x-ui-hints'],
                            label: 'Per-state Icon Override',
                            helper: 'Set a different icon per entity state (active, inactive, unavailable, etc.). Falls back to the top-level "icon" field.'
                        }
                    },
                    size: {
                        type: 'number',
                        minimum: 8,
                        maximum: 200,
                        default: 24,
                        description: 'Icon size in pixels (8-200, default: 24)',
                        'x-ui-hints': {
                            label: 'Size',
                            helper: 'Icon size in pixels',
                            selector: {
                                number: {
                                    mode: 'box',
                                    min: 8,
                                    max: 200,
                                    step: 1,
                                    unit_of_measurement: 'px'
                                }
                            }
                        }
                    },
                    rotation: {
                        type: 'number',
                        minimum: -360,
                        maximum: 360,
                        default: 0,
                        description: 'Icon rotation in degrees (-360 to 360)',
                        'x-ui-hints': {
                            label: 'Rotation',
                            helper: 'Rotate icon in degrees',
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
                    position: {
                        type: 'string',
                        enum: positionEnum,
                        default: 'center',
                        description: 'Icon position within icon area'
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
                        description: 'X position as percentage (0-100)'
                    },
                    y_percent: {
                        type: 'number',
                        minimum: 0,
                        maximum: 100,
                        description: 'Y position as percentage (0-100)'
                    },
                    spacing: {
                        type: 'number',
                        minimum: 0,
                        maximum: 100,
                        default: 8,
                        description: 'Spacing between icon and text in pixels (default: 8)',
                        'x-ui-hints': {
                            label: 'Spacing',
                            helper: 'Space between icon and text',
                            selector: {
                                number: {
                                    mode: 'box',
                                    min: 0,
                                    max: 100,
                                    step: 1,
                                    unit_of_measurement: 'px'
                                }
                            }
                        }
                    },
                    padding: paddingSchema,
                    padding_left: {
                        type: 'number',
                        minimum: 0,
                        maximum: 200,
                        description: 'Left side of the per-side icon padding in pixels, for an icon placed in its icon area: a shorthand for padding.left, and wins over it. The other sides keep their own values.'
                    },
                    padding_right: {
                        type: 'number',
                        minimum: 0,
                        maximum: 200,
                        description: 'Right side of the per-side icon padding in pixels, for an icon placed in its icon area: a shorthand for padding.right, and wins over it. The other sides keep their own values.'
                    },
                    padding_top: {
                        type: 'number',
                        minimum: 0,
                        maximum: 200,
                        description: 'Top side of the per-side icon padding in pixels, for an icon placed in its icon area: a shorthand for padding.top, and wins over it. The other sides keep their own values.'
                    },
                    padding_bottom: {
                        type: 'number',
                        minimum: 0,
                        maximum: 200,
                        description: 'Bottom side of the per-side icon padding in pixels, for an icon placed in its icon area: a shorthand for padding.bottom, and wins over it. The other sides keep their own values.'
                    }
                }
            },

            // ============================================================================
            // STYLE CONFIGURATION
            // ============================================================================

            style: {
                type: 'object',
                properties: {
                    cursor: {
                        type: 'string',
                        description: 'CSS cursor style shown when hovering over the button. Overrides the automatic cursor derived from the interactive flag.',
                        examples: ['pointer', 'default', 'none', 'not-allowed', 'crosshair', 'grab', 'zoom-in', 'help', 'wait', 'progress', 'move', 'copy', 'text'],
                        'x-ui-hints': {
                            label: 'Cursor style',
                            helper: 'Any valid CSS cursor value. Leave unset to use the automatic default.'
                        }
                    },
                    card: {
                        type: 'object',
                        properties: {
                            color: {
                                type: 'object',
                                properties: {
                                    background: stateColorSchema
                                }
                            }
                        }
                    },
                    border: {
                        type: 'object',
                        properties: {
                            width: {
                                oneOf: [
                                    { type: 'number' },
                                    { type: 'string', description: 'Theme token reference' },
                                    {
                                        type: 'object',
                                        properties: {
                                            top: { oneOf: [{ type: 'number' }, { type: 'string' }] },
                                            right: { oneOf: [{ type: 'number' }, { type: 'string' }] },
                                            bottom: { oneOf: [{ type: 'number' }, { type: 'string' }] },
                                            left: { oneOf: [{ type: 'number' }, { type: 'string' }] }
                                        }
                                    }
                                ]
                            },
                            color: stateColorSchema,
                            radius: {
                                oneOf: [
                                    { type: 'number', minimum: 0, maximum: 100, description: 'Corner radius in pixels. Default: the preset\'s radius, else 20.' },
                                    { type: 'string', pattern: '^(theme:.+|var\\(--.*\\)|\\d+(\\.\\d+)?(px)?)$', description: 'A theme token (theme: and its path), a CSS variable or a px value' },
                                    {
                                        type: 'object',
                                        properties: {
                                            top_left: { oneOf: [{ type: 'number' }, { type: 'string' }] },
                                            top_right: { oneOf: [{ type: 'number' }, { type: 'string' }] },
                                            bottom_right: { oneOf: [{ type: 'number' }, { type: 'string' }] },
                                            bottom_left: { oneOf: [{ type: 'number' }, { type: 'string' }] }
                                        }
                                    }
                                ],
                                'x-ui-hints': {
                                    label: 'Border Radius',
                                    helper: 'Corner roundness (pixels, theme token, or per-corner)',
                                    selector: {
                                        choose: {
                                            choices: {
                                                pixels: {
                                                    selector: {
                                                        number: {
                                                            mode: 'slider',
                                                            min: 0,
                                                            max: 100,
                                                            step: 1,
                                                            slider_ticks: false,
                                                            unit_of_measurement: 'px'
                                                        }
                                                    }
                                                },
                                                theme: {
                                                    selector: {
                                                        text: {
                                                            placeholder: '{theme:borders.radius.base}'
                                                        }
                                                    }
                                                },
                                                per_corner: {
                                                    selector: {
                                                        object: {
                                                            properties: {
                                                                top_left: {
                                                                    title: 'Top Left',
                                                                    number: { min: 0, max: 100, step: 1 }
                                                                },
                                                                top_right: {
                                                                    title: 'Top Right',
                                                                    number: { min: 0, max: 100, step: 1 }
                                                                },
                                                                bottom_right: {
                                                                    title: 'Bottom Right',
                                                                    number: { min: 0, max: 100, step: 1 }
                                                                },
                                                                bottom_left: {
                                                                    title: 'Bottom Left',
                                                                    number: { min: 0, max: 100, step: 1 }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    text: {
                        type: 'object',
                        properties: {
                            default: {
                                type: 'object',
                                properties: {
                                    color: stateColorSchema,
                                    font_size: {
                                        oneOf: [
                                            { type: 'number' },
                                            { type: 'string', description: 'CSS value or theme token (e.g., "14px", "var(--lcars-text-size)")' }
                                        ]
                                    },
                                    font_weight: { type: ['string', 'number'] },
                                    font_family: { type: 'string', format: 'font-family' },
                                    letter_spacing: letterSpacingSchema,
                                    text_transform: {
                                        type: 'string',
                                        enum: ['none', 'uppercase', 'lowercase', 'capitalize'],
                                        description: 'Case for every text field that sets none of its own: none, uppercase, lowercase or capitalize.'
                                    }
                                }
                            }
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
                items: animationSchema
            },

            // ============================================================================
            // BACKGROUND ANIMATION
            // ============================================================================

            background_animation: backgroundAnimationSchema,

            // ============================================================================
            // SHAPE TEXTURE
            // ============================================================================

            shape_texture: {
                type: 'object',
                description: 'SVG-native texture/animation rendered inside the button shape boundary',
                properties: {
                    preset: {
                        type: 'string',
                        description: 'Texture preset name',
                        enum: ['grid', 'diagonal', 'hexagonal', 'dots', 'fluid', 'shimmer', 'plasma', 'flow', 'level', 'pulse', 'scanlines', 'image']
                    },
                    opacity: {
                        description: 'Texture opacity (0-1). Supports state-based object.',
                        oneOf: [
                            { type: 'number', minimum: 0, maximum: 1 },
                            { type: 'object', description: 'State-based values: keys are states (default, active, inactive, unavailable, ...), values are numbers' }
                        ]
                    },
                    speed: {
                        description: 'Animation speed multiplier. Supports state-based object.',
                        oneOf: [
                            { type: 'number', minimum: 0 },
                            { type: 'object' }
                        ]
                    },
                    mix_blend_mode: {
                        type: 'string',
                        description: 'CSS mix-blend-mode for texture blending',
                        enum: ['normal', 'multiply', 'screen', 'overlay', 'hard-light', 'soft-light', 'color-burn', 'color-dodge']
                    },
                    config: {
                        type: 'object',
                        description: 'Preset-specific configuration. Supports entity-reactive values: map_range descriptor ({ map_range: { attribute, input, output } }) or template strings ([[[...]]]), including { template, default } form for numeric params like fill_pct.',
                        additionalProperties: true
                    }
                },
                additionalProperties: false
            },

            // FILTERS
            // ============================================================================

            filters: {
                type: 'array',
                description: 'Visual filters applied to entire button (CSS and SVG filter primitives)',
                items: filterSchema
            },

            // ============================================================================
            // SVG BACKGROUND
            // ============================================================================

            svg: {
                type: 'object',
                properties: {
                    content: { type: 'string' },
                    src: { type: 'string', description: 'The drawing: a file in Home Assistant (/local/...), a media-source:// item or a URL' },
                    viewBox: { type: 'string' },
                    preserveAspectRatio: { type: 'string' },
                    enable_tokens: { type: 'boolean' },
                    allow_scripts: { type: 'boolean' },
                    groups: groupsSchema,
                    segments: {
                        type: 'object',
                        description: 'Segment configurations keyed by ID. Use "default" for shared config.',
                        properties: {
                            default: {
                                type: 'object',
                                description: 'Default configuration inherited by all segments',
                                properties: {
                                    entity: {
                                        type: 'string',
                                        format: 'entity',
                                        pattern: '^[a-z_]+\\.[a-z0-9_]+$',
                                        description: 'Entity ID (format: domain.object_id)',
                                        examples: ['light.living_room', 'switch.fan']
                                    },
                                    tap_action: actionSchema,
                                    hold_action: actionSchema,
                                    double_tap_action: actionSchema,
                                    style: {
                                        type: 'object',
                                        properties: {
                                            fill: stateColorSchema,
                                            stroke: stateColorSchema,
                                            'stroke-width': {
                                                title: 'Stroke Width',
                                                description: 'SVG stroke width (number in pixels or CSS string)',
                                                oneOf: [
                                                    {
                                                        type: 'number',
                                                        minimum: 0,
                                                        maximum: 50,
                                                        description: 'Uniform stroke width in pixels (0-50)'
                                                    },
                                                    {
                                                        type: 'string',
                                                        pattern: '^\\d+(\\.\\d+)?(px|em|rem)?$',
                                                        description: 'CSS stroke width value',
                                                        examples: ['2px', '1.5', '0.5em']
                                                    },
                                                    {
                                                        type: 'object',
                                                        description: 'State-based stroke width',
                                                        properties: {
                                                            default: {
                                                                oneOf: [
                                                                    { type: 'number', minimum: 0, maximum: 50 },
                                                                    { type: 'string' }
                                                                ]
                                                            },
                                                            active: {
                                                                oneOf: [
                                                                    { type: 'number', minimum: 0, maximum: 50 },
                                                                    { type: 'string' }
                                                                ]
                                                            },
                                                            inactive: {
                                                                oneOf: [
                                                                    { type: 'number', minimum: 0, maximum: 50 },
                                                                    { type: 'string' }
                                                                ]
                                                            }
                                                        }
                                                    }
                                                ]
                                            },
                                            opacity: {
                                                oneOf: [
                                                    {
                                                        type: 'number',
                                                        minimum: 0,
                                                        maximum: 1,
                                                        description: 'Opacity value (0.0 = transparent, 1.0 = opaque)'
                                                    },
                                                    {
                                                        type: 'object',
                                                        description: 'State-based opacity',
                                                        properties: {
                                                            default: { type: 'number', minimum: 0, maximum: 1 },
                                                            active: { type: 'number', minimum: 0, maximum: 1 },
                                                            inactive: { type: 'number', minimum: 0, maximum: 1 }
                                                        }
                                                    }
                                                ]
                                            }
                                        }
                                    },
                                    attribute: {
                                        type: 'string',
                                        description: 'An attribute of the segment\'s entity whose value its state colours follow, in place of the state (number keys such as above:70 included)'
                                    },
                                    text: {
                                        type: 'string',
                                        description: 'Text written into the segment\'s element (an SVG <text>). May be a template; {entity.state} is the segment\'s own entity'
                                    },
                                    animations: {
                                        type: 'array',
                                        items: animationSchema
                                    }
                                }
                            }
                        },
                        additionalProperties: {
                            type: 'object',
                            description: 'Per-segment configuration (overrides default)',
                            properties: {
                                selector: {
                                    type: 'string',
                                    description: 'CSS selector override (defaults to "#<segment-id>")'
                                },
                                entity: {
                                    type: 'string',
                                    format: 'entity',
                                    pattern: '^[a-z_]+\\.[a-z0-9_]+$',
                                    description: 'Entity ID (format: domain.object_id)',
                                    examples: ['light.living_room', 'switch.fan']
                                },
                                tap_action: actionSchema,
                                hold_action: actionSchema,
                                double_tap_action: actionSchema,
                                style: {
                                    type: 'object',
                                    properties: {
                                        fill: stateColorSchema,
                                        stroke: stateColorSchema,
                                        'stroke-width': {
                                            title: 'Stroke Width',
                                            description: 'SVG stroke width (number in pixels or CSS string)',
                                            oneOf: [
                                                {
                                                    type: 'number',
                                                    minimum: 0,
                                                    maximum: 50,
                                                    description: 'Uniform stroke width in pixels (0-50)'
                                                },
                                                {
                                                    type: 'string',
                                                    pattern: '^\\d+(\\.\\d+)?(px|em|rem)?$',
                                                    description: 'CSS stroke width value',
                                                    examples: ['2px', '1.5', '0.5em']
                                                },
                                                {
                                                    type: 'object',
                                                    description: 'State-based stroke width',
                                                    properties: {
                                                        default: {
                                                            oneOf: [
                                                                { type: 'number', minimum: 0, maximum: 50 },
                                                                { type: 'string' }
                                                            ]
                                                        },
                                                        active: {
                                                            oneOf: [
                                                                { type: 'number', minimum: 0, maximum: 50 },
                                                                { type: 'string' }
                                                            ]
                                                        },
                                                        inactive: {
                                                            oneOf: [
                                                                { type: 'number', minimum: 0, maximum: 50 },
                                                                { type: 'string' }
                                                            ]
                                                        }
                                                    }
                                                }
                                            ]
                                        },
                                        opacity: {
                                            oneOf: [
                                                {
                                                    type: 'number',
                                                    minimum: 0,
                                                    maximum: 1,
                                                    description: 'Opacity value (0.0 = transparent, 1.0 = opaque)'
                                                },
                                                {
                                                    type: 'object',
                                                    description: 'State-based opacity',
                                                    properties: {
                                                        default: { type: 'number', minimum: 0, maximum: 1 },
                                                        active: { type: 'number', minimum: 0, maximum: 1 },
                                                        inactive: { type: 'number', minimum: 0, maximum: 1 }
                                                    }
                                                }
                                            ]
                                        }
                                    }
                                },
                                attribute: {
                                    type: 'string',
                                    description: 'An attribute of the segment\'s entity whose value its state colours follow, in place of the state (number keys such as above:70 included)'
                                },
                                text: {
                                    type: 'string',
                                    description: 'Text written into the segment\'s element (an SVG <text>). May be a template; {entity.state} is the segment\'s own entity'
                                },
                                animations: {
                                    type: 'array',
                                    items: animationSchema
                                }
                            }
                        }
                    }
                }
            },

            // ============================================================================
            // ALERT COMPONENT
            // ============================================================================

            alert: {
                type: 'object',
                description: 'Alert component configuration',
                properties: {
                    // Color shorthand: expands to segment style overrides at runtime.
                    //   alert.color.shape → shape.style.fill
                    //   alert.color.bars  → bars.style.stroke
                    color: {
                        type: 'object',
                        description: 'Colour shorthand: overrides the active preset\'s colours',
                        properties: {
                            shape: {
                                type: 'string',
                                description: 'Fill colour for the shield shape',
                                examples: ['var(--lcards-orange)', '#ff9800', 'theme:colors.ui.tertiary']
                            },
                            bars: {
                                type: 'string',
                                description: 'Stroke colour for the bar lines',
                                examples: ['var(--lcards-orange)', '#ff9800', 'theme:colors.ui.tertiary']
                            }
                        }
                    },
                    // User-defined presets merged over built-in presets.
                    // Same key as a built-in (e.g. condition_red) overrides it;
                    // a new key creates an additional preset selectable by name.
                    custom_presets: {
                        type: 'object',
                        description: 'Custom or override presets (merged over built-ins)',
                        additionalProperties: {
                            type: 'object',
                            properties: {
                                segments: {
                                    type: 'object',
                                    properties: {
                                        shape: {
                                            type: 'object',
                                            properties: { style: { type: 'object', properties: { fill: { type: 'string' } } } }
                                        },
                                        bars: {
                                            type: 'object',
                                            properties: { style: { type: 'object', properties: { stroke: { type: 'string' } } } }
                                        }
                                    }
                                },
                                text: {
                                    type: 'object',
                                    additionalProperties: {
                                        type: 'object',
                                        properties: {
                                            content: { type: 'string' },
                                            color:   { type: 'string' }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    segments: {
                        type: 'object',
                        description: 'Per-segment fine-grained overrides (managed by Segments tab)',
                        additionalProperties: {
                            type: 'object',
                            properties: {
                                style: {
                                    type: 'object',
                                    properties: {
                                        fill:   { type: 'string' },
                                        stroke: { type: 'string' }
                                    }
                                }
                            }
                        }
                    }
                }
            },

            // ============================================================================
            // DPAD COMPONENT
            // ============================================================================

            dpad: {
                type: 'object',
                properties: {
                    groups: groupsSchema,
                    segments: {
                        type: 'object',
                        description: 'Segment configurations. Use "default" key for common properties applied to all segments. Other keys are segment IDs (up, down, left, right, up-left, up-right, down-left, down-right, center).',
                        additionalProperties: {
                            type: 'object',
                            properties: {
                                selector: {
                                    type: 'string',
                                    description: 'CSS selector for SVG element (defaults to #{segment-id} if not specified)'
                                },
                                entity: {
                                    type: 'string',
                                    format: 'entity',
                                    pattern: '^[a-z_]+\\.[a-z0-9_]+$',
                                    description: 'Entity ID for this segment (format: domain.object_id, overrides card entity)',
                                    examples: ['light.living_room', 'media_player.tv']
                                },
                                tap_action: actionSchema,
                                hold_action: actionSchema,
                                double_tap_action: actionSchema,
                                style: {
                                    type: 'object',
                                    description: 'SVG styling for the segment',
                                    properties: {
                                        fill: { ...stateColorSchema, description: 'Segment fill colour: a colour, or a state map (default, active, inactive, ranges)' },
                                        stroke: { ...stateColorSchema, description: 'Segment outline colour: a colour, or a state map (default, active, inactive, ranges)' },
                                        'stroke-width': {
                                            title: 'Stroke Width',
                                            description: 'SVG stroke width (number in pixels, CSS string, or state-based)',
                                            oneOf: [
                                                {
                                                    type: 'number',
                                                    minimum: 0,
                                                    maximum: 50,
                                                    description: 'Stroke width in pixels (0-50)'
                                                },
                                                {
                                                    type: 'string',
                                                    pattern: '^\\d+(\\.\\d+)?(px|em|rem)?$',
                                                    description: 'CSS stroke width value',
                                                    examples: ['2px', '1.5', '0.5em']
                                                },
                                                stateColorSchema
                                            ]
                                        }
                                    }
                                },
                                attribute: {
                                    type: 'string',
                                    description: 'An attribute of the segment\'s entity whose value its state colours follow, in place of the state (number keys such as above:70 included)'
                                },
                                text: {
                                    type: 'string',
                                    description: 'Text written into the segment\'s element (an SVG <text>). May be a template; {entity.state} is the segment\'s own entity'
                                },
                                animations: {
                                    type: 'array',
                                    description: 'Animations on this segment only (the same entries as the card\'s animations list)',
                                    items: animationSchema
                                }
                            }
                        }
                    }
                }
            },

            // ============================================================================

            // RANGES: STATE-DRIVEN PRESET SWITCHING
            // ============================================================================

            ranges_attribute: scoped({ key: 'entity', set: true }, {
                type: 'string',
                description: 'Entity attribute to use as the numeric value for ALL state-based range conditions (above:/below:/between: keys) across the entire card: icon_style.icon, icon_style.color, text color, background, border, and config.ranges preset switching. Use "brightness_pct" for a computed 0-100 light brightness value. Defaults to evaluating the raw entity state string.',
                examples: ['brightness_pct', 'brightness', 'temperature', 'percentage', 'current_position'],
                'x-ui-hints': {
                    label: 'Range Attribute',
                    helper: 'Attribute to compare against range thresholds (above:/below:/between:) for all state-based configs. Use "brightness_pct" for lights. Leave blank to use entity state.'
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

            ranges: {
                type: 'array',
                description: 'State-driven preset switching: evaluates entity value against thresholds and applies matching preset',
                items: {
                    type: 'object',
                    required: ['preset'],
                    properties: {
                        preset: {
                            type: 'string',
                            description: 'Component preset name to apply when this range matches'
                        },
                        attribute: {
                            type: 'string',
                            description: 'Override ranges_attribute for this entry only'
                        },
                        above: {
                            type: 'number',
                            description: 'Match when value is > this threshold (strictly greater)'
                        },
                        at_least: {
                            type: 'number',
                            description: 'Match when value is >= this threshold (inclusive)'
                        },
                        below: {
                            type: 'number',
                            description: 'Match when value is < this threshold (strictly less)'
                        },
                        at_most: {
                            type: 'number',
                            description: 'Match when value is <= this threshold (inclusive)'
                        },
                        equals: {
                            description: 'Match when value equals this (string comparison)',
                            type: ['string', 'number', 'boolean']
                        },
                        color: {
                            type: 'object',
                            description: 'Transient segment colour overrides applied while this range is active',
                            properties: {
                                shape: { type: 'string', description: 'Override fill for the shape segment' },
                                bars:  { type: 'string', description: 'Override stroke for the bars segment' }
                            }
                        }
                    },
                    additionalProperties: false
                },
                'x-ui-hints': {
                    label: 'State-Driven Presets'
                }
            },

            grid_options: gridOptionsSchema
        }
    };
    // The Voyager D-pad and bracket components take the same per-segment config as the D-pad.
    const dpad = /** @type {any} */ (schema.properties).dpad;
    for (const [key, ids] of [
        ['dpad_voyager', 'every shape of the artwork, e.g. center, up_arrow, down_arrow, left_arrow, right_arrow, up_left, up_right, down_left, down_right, up_ring, ring_up_1, top_bar_1, accent_1'],
        ['brackets', 'left, right'],
        ['warp_core', 'matter_constrictor_1 to _8 and antimatter_constrictor_1 to _8 (numbered from the chamber out), reaction_chamber, dilithium_hatch, matter_injector, antimatter_injector, upper_mcs_cap, lower_mcs_cap and the other parts of the drawing'],
    ]) {
        /** @type {any} */ (schema.properties)[key] = {
            ...dpad,
            description: `${key} component configuration`,
            properties: {
                ...dpad.properties,
                segments: { ...dpad.properties.segments, description: `Segment configurations. Use "default" for all segments; other keys are segment IDs (${ids}).` },
            },
        };
    }
    // number settings may follow an entity ({ map_range }): dynamic-values-schema.js
    return withDynamicValues(schema);
}
