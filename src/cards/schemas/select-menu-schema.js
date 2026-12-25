/**
 * Select Menu Card Schema
 *
 * Validation schema for the lcards-select-menu card.
 * Renders an input_select (or other entity) as a grid of styled option buttons.
 *
 * This schema is ONLY for validation, not UI generation.
 * Editor UI is defined in lcards-select-menu-editor.js.
 */

import { withDynamicValues } from './dynamic-values-schema.js';
import { scoped } from './scoped.js';
import { entranceSchema } from './layout-card-schema.js';
import {
    dataSourcesSchema,
    actionSchema,
    stateColorSchema,
    gridOptionsSchema,
    entitySchema, entityKeySchema,
    cardIdSchema,
    tagsSchema,
    cardHeightSchema,
    cardWidthSchema,
    cardMinHeightSchema,
    cardMinWidthSchema,
    cardMaxHeightSchema,
    cardMaxWidthSchema,
    cardOverflowSchema,
    cardOverflowXSchema,
    cardOverflowYSchema,
    cardZIndexSchema, cardLevelProperties,
    glideChangesSchema
} from './common-schemas.js';

/**
 * Get complete select menu card schema
 * @param {Object} [options]
 * @param {Array<string>} [options.availablePresets] - Available button preset names
 * @returns {Object} Complete schema
 */
export function getSelectMenuSchema(options = {}) {
    const { availablePresets = [] } = options;

    // ── Per-option override shape ──────────────────────────────────────────
    const optionOverrideSchema = {
        type: 'object',
        description: 'Per-option visual overrides',
        properties: {
            // rules, sounds, variables, zones, debug_zones (LCARdSCard base); card entries below win.
            ...cardLevelProperties,
            value: {
                type: 'string',
                description: 'Option value (required in array form, must match entity option)'
            },
            label: {
                type: 'string',
                description: 'Display label override (default: option value)'
            },
            icon: {
                type: 'string',
                description: 'MDI icon (e.g. mdi:home) or Simple Icons (si:github)',
                examples: ['mdi:home', 'mdi:shield-star', 'mdi:medical-bag']
            },
            style: {
                type: 'object',
                description: 'Style overrides for this option (same shape as card-level style)',
                properties: {
                    card: {
                        type: 'object',
                        properties: { color: { type: 'object' } }
                    },
                    text: {
                        type: 'object',
                        properties: { default: { type: 'object' } }
                    }
                },
                additionalProperties: true
            },
            tap_action:        actionSchema,
            hold_action:       actionSchema,
            double_tap_action: actionSchema
        },
        additionalProperties: false
    };

    // ── Grid layout (CSS passthrough) ──────────────────────────────────────
    const selectGridSchema = {
        type: 'object',
        description: 'Grid layout config for option buttons. Supports CSS Grid shorthand or full properties.',
        properties: {
            columns: scoped({ key: 'grid-template-columns', set: false }, {
                oneOf: [
                    { type: 'number', minimum: 1, maximum: 24 },
                    { type: 'string', description: 'CSS grid-template-columns value, e.g. "repeat(4, 1fr)"' }
                ],
                description: 'Number of columns (shorthand → repeat(N, 1fr)) or full CSS grid-template-columns value'
            }),
            rows: {
                type: ['number', 'string'],
                description: 'Explicit rows: a number gives that many rows of the grid-auto-rows height, a string is a CSS grid-template-rows value. More options than rows add rows of the grid-auto-rows height (row flow).'
            },
            gap: {
                type: 'string',
                description: 'CSS gap shorthand (applies to both row and column gap)',
                examples: ['4px', '8px', '0.5rem']
            },
            'row-gap': {
                type: 'string',
                description: 'Override row gap',
                examples: ['4px', '8px']
            },
            'column-gap': {
                type: 'string',
                description: 'Override column gap',
                examples: ['4px', '8px']
            },
            row_gap: {
                type: 'string',
                description: 'Alias of row-gap (row-gap wins when both are set)',
                examples: ['4px', '8px']
            },
            column_gap: {
                type: 'string',
                description: 'Alias of column-gap (column-gap wins when both are set)',
                examples: ['4px', '8px']
            },
            'grid-auto-flow': {
                type: 'string',
                enum: ['row', 'column', 'dense', 'row dense', 'column dense'],
                description: 'CSS grid-auto-flow direction'
            },
            'grid-template-columns': {
                type: 'string',
                description: 'Full CSS grid-template-columns (overrides columns shorthand)',
                examples: ['repeat(4, 1fr)', '100px 1fr 2fr']
            },
            'grid-auto-rows': {
                type: 'string',
                description: 'CSS grid-auto-rows for implicit row height',
                examples: ['auto', '40px', '1fr']
            },
            'justify-items': {
                type: 'string',
                enum: ['stretch', 'start', 'end', 'center'],
                description: 'CSS justify-items for cell alignment'
            },
            'align-items': {
                type: 'string',
                enum: ['stretch', 'start', 'end', 'center'],
                description: 'CSS align-items for cell alignment'
            },
            height: {
                type: 'string',
                enum: ['fit', '100%'],
                description: '"fit": sizes the card host to the exact height of all buttons (useful for outer grid track sizing). "100%": proportionally fills a bounded parent row, resizing buttons to fit without overflow. For a fixed card height with scrolling, use the top-level height + overflow_y config instead.'
            }
        },
        additionalProperties: true
    };

    // ── Style block ────────────────────────────────────────────────────────
    const selectStyleSchema = {
        type: 'object',
        description: 'Style applied to all option buttons. Uses the same stateColor schema as lcards-button. active = selected, inactive = unselected.',
        properties: {
            card: {
                type: 'object',
                properties: {
                    color: {
                        type: 'object',
                        properties: {
                            background: {
                                oneOf: [
                                    { type: 'string' },
                                    {
                                        type: 'object',
                                        properties: {
                                            active:      { type: 'string', description: 'Selected option background' },
                                            inactive:    { type: 'string', description: 'Unselected option background' },
                                            hover:       { type: 'string', description: 'Hovered option background' },
                                            pressed:     { type: 'string', description: 'Pressed option background' },
                                            unavailable: { type: 'string', description: 'Background when entity unavailable' },
                                            default:     { type: 'string', description: 'Fallback background color' }
                                        },
                                        additionalProperties: true
                                    }
                                ],
                                description: 'Option button background color (state-based or static)'
                            }
                        },
                        additionalProperties: true
                    }
                },
                additionalProperties: true
            },
            text: {
                type: 'object',
                properties: {
                    default: {
                        type: 'object',
                        properties: {
                            color: stateColorSchema,
                            font_size: { type: ['number', 'string'] },
                            font_weight: { type: ['number', 'string'] },
                            text_transform: { type: 'string', enum: ['uppercase', 'lowercase', 'capitalize', 'none'] },
                            letter_spacing: { type: 'string' }
                        },
                        additionalProperties: true
                    }
                },
                additionalProperties: true
            },
            border: {
                type: 'object',
                properties: {
                    radius: {
                        oneOf: [
                            { type: 'number' },
                            { type: 'string' },
                            {
                                type: 'object',
                                properties: {
                                    top_left:     { type: 'number' },
                                    top_right:    { type: 'number' },
                                    bottom_right: { type: 'number' },
                                    bottom_left:  { type: 'number' }
                                }
                            }
                        ],
                        description: 'Border radius (px or CSS string). Object form for per-corner control.'
                    },
                    width: {
                        oneOf: [{ type: 'number' }, { type: 'string' }],
                        description: 'Border width (px)'
                    },
                    color: {
                        oneOf: [{ type: 'string' }, { type: 'object' }],
                        description: 'Border color (static or state-based)'
                    }
                },
                additionalProperties: true
            },
            opacity: {
                type: 'number',
                minimum: 0,
                maximum: 1,
                description: 'Opacity of every option but the selected one (0-1). Default 1 (no dimming). Needs an entity: without one no option is selected.'
            }
        },
        additionalProperties: true
    };

    // ── Main schema ────────────────────────────────────────────────────────
    // number settings may follow an entity ({ map_range }): dynamic-values-schema.js
    return withDynamicValues({
        $schema: 'http://json-schema.org/draft-07/schema#',
        $id: 'https://github.com/snootched/lcards/schemas/select-menu-schema',
        title: 'LCARdS Select Menu Card Configuration',
        description: 'Renders an input_select entity as a grid of LCARS-styled option buttons. Each button calls input_select.select_option when tapped. The selected option is styled as "active", all others as "inactive".',
        type: 'object',
        required: ['type'],
        examples: [
            {
                type: 'custom:lcards-select-menu',
                entity: 'input_select.view_selector',
                preset: 'lozenge',
                grid: { columns: 1, gap: '4px' }
            }
        ],
        properties: {

            // ── HA required ───────────────────────────────────────────────
            type: {
                type: 'string',
                const: 'custom:lcards-select-menu',
                description: 'Home Assistant card type identifier (required)'
            },

            // ── Shared LCARdS ─────────────────────────────────────────────
            data_sources: dataSourcesSchema,

            // ── Core ──────────────────────────────────────────────────────
            entity: {
                ...entitySchema,
                description: 'input_select (or select) entity whose options become buttons',
                'x-ui-hints': { label: 'Entity (input_select)', domain: 'input_select,select' }
            },
            entity_key: entityKeySchema,

            id: cardIdSchema,
            tags: tagsSchema,

            glide_changes: {
                ...glideChangesSchema,
                description: 'Options that move (the entity\'s option list changed) glide to their new place, new ones fade in: true (default), false, or { duration, ease }'
            },

            // ── Sizing ────────────────────────────────────────────────────
            height:     cardHeightSchema,
            width:      cardWidthSchema,
            min_height: cardMinHeightSchema,
            min_width:  cardMinWidthSchema,
            max_height: cardMaxHeightSchema,
            max_width:  cardMaxWidthSchema,
            overflow:   cardOverflowSchema,
            overflow_x: cardOverflowXSchema,
            overflow_y: cardOverflowYSchema,
            z_index:    cardZIndexSchema,

            // ── Appearance ────────────────────────────────────────────────
            preset: {
                type: 'string',
                description: 'Button style preset applied to all option buttons (e.g. lozenge, filled, outline)',
                examples: availablePresets,
                'x-ui-hints': {
                    label: 'Button Preset',
                    helper: 'Pick a button style preset. Controls shape, colors, and typography of all option buttons.'
                }
            },

            // ── Grid layout ───────────────────────────────────────────────
            grid: selectGridSchema,

            entrance: {
                ...entranceSchema,
                description: 'Entrance: when the card is shown its buttons come on one after another (the layout card\'s entrance). Off under reduced motion and while editing.',
                properties: {
                    ...entranceSchema.properties,
                    from: { type: 'string', description: 'Not used here (the buttons have no grid areas): outward spreads from the centre.' },
                    when: { ...entranceSchema.properties.when, description: 'always: each time the card is shown; first: once per page load.' },
                }
            },

            // ── Option source ─────────────────────────────────────────────
            options: {
                oneOf: [
                    {
                        type: 'object',
                        description: 'Object form: per-option overrides keyed by option value. Entity order is preserved.',
                        additionalProperties: optionOverrideSchema
                    },
                    {
                        type: 'array',
                        description: 'Array form: explicit ordered list (also filters which options are shown). Each item must have a "value" key.',
                        items: {
                            ...optionOverrideSchema,
                            required: ['value']
                        }
                    }
                ],
                description: 'Per-option configuration. Object: override by name (entity order preserved). Array: explicit order + filter.'
            },

            // ── Style ─────────────────────────────────────────────────────
            style: selectStyleSchema,

            // Read by lcards-select-menu.js (_renderOption): the base of every option button
            button_template: {
                type: 'object',
                description: 'Any button card keys (text, style, icon, min_height ...) applied to every option button as their base; the card\'s own keys and each option\'s settings win over it. id and tags are ignored, and the label text is always the option\'s label.',
                additionalProperties: true
            },

            // ── Actions ───────────────────────────────────────────────────
            tap_action: {
                ...actionSchema,
                description: 'Override the default select_option tap action for ALL option buttons (per-option tap_action takes priority).'
            },
            hold_action:        actionSchema,
            double_tap_action:  actionSchema,

            // ── Grid options (HA dashboard) ──────────────────────────────
            grid_options: gridOptionsSchema
        },
        additionalProperties: true
    });
}
