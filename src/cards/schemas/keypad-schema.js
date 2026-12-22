/**
 * Keypad Card Schema
 *
 * The select menu's schema (grid, preset, style, button_template, sizing) with the
 * keypad's own keys in place of the option list. Read by lcards-keypad.js and
 * keypad-config.js.
 */

import { getSelectMenuSchema } from './select-menu-schema.js';
import { actionSchema, soundsSchema } from './common-schemas.js';
import { cellEntranceSchema } from './layout-card-schema.js';
import { scoped } from './scoped.js';
import { KEY_ROLES, ARM_MODES, KEYPAD_LAYOUTS, DEFAULT_KEYPAD_PRESET } from '../keypad-config.js';
import { COLOR_VALUE_PATTERN } from '../../core/themes/color-syntax.js';

/**
 * @param {Object} [options]
 * @param {Array<string>} [options.availablePresets] - button presets (button_template.preset, a role's preset)
 * @param {Array<string>} [options.availableKeypadPresets] - keypad presets (the card's preset)
 * @returns {Object}
 */
export function getKeypadSchema(options = {}) {
    const base = /** @type {any} */ (getSelectMenuSchema(options));
    // the select menu's keys that are about its entity's options have no meaning here
    const { options: _options, glide_changes: _glide, tap_action: _tap, hold_action: _hold, double_tap_action: _dbl, ...props } = base.properties;
    const availableKeypadPresets = options.availableKeypadPresets ?? [];

    const keySchema = {
        type: 'object',
        description: 'One key: what it types or does, its label and its look',
        properties: {
            value: { type: ['string', 'number'], description: 'What the key types (a digit key). Defaults to the role.' },
            label: { type: 'string', description: 'The key\'s text; defaults to its value, or CLR, DEL, ENT, ARM HOME, ... for the other roles' },
            role: {
                type: 'string',
                enum: [...KEY_ROLES],
                description: 'digit types its value (the default); clear, backspace and enter edit and send the entry; readout shows the entry; arm_home, arm_away, arm_night, arm_vacation and disarm send it to an alarm; action runs the key\'s own tap_action'
            },
            icon: { type: 'string', description: 'Icon on the key (mdi:...)' },
            color: { type: 'string', pattern: COLOR_VALUE_PATTERN, description: 'The key\'s colour: its fill, or its border and label when its button preset has no fill (outline)' },
            preset: { type: 'string', description: 'A button preset for this key alone', examples: options.availablePresets ?? [] },
            text: { type: 'object', description: 'Text fields of this key (label, code), as on a button, over its role\'s', additionalProperties: true },
            entity: { type: 'string', description: 'The entity this key follows for its colours by state and its templates, in place of the card\'s: for an action key, what it switches' },
            code: { type: ['string', 'number'], description: 'The small number in the key\'s corner (decorations); a stable number by default' },
            span: { type: 'integer', minimum: 1, description: 'Grid columns the key spans' },
            area: { type: 'string', description: 'Grid area the key goes in (with grid.grid-template-areas)' },
            style: { type: 'object', description: 'The key\'s own style, over the card\'s', additionalProperties: true },
            animations: { type: 'array', items: { type: 'object', additionalProperties: true, description: 'A card animation (trigger, preset, params)' }, description: 'The key\'s own animations, in place of the default (a short pulse on tap; the readout shakes when an entry is refused)' },
            entrance: { ...cellEntranceSchema, description: 'This key\'s place in the entrance: order puts it first (lowest number first), skip leaves it out.' },
            tap_action: { ...actionSchema, description: 'A role: action key\'s action' },
            hold_action: { ...actionSchema, description: 'Hold action of the key' },
            double_tap_action: { ...actionSchema, description: 'Double tap action of the key' },
        },
        additionalProperties: true,
    };

    const roleSchema = {
        type: 'object',
        properties: {
            label: { type: 'string', description: 'The text of every key of this role that sets none' },
            icon: { type: 'string', description: 'An icon on every key of this role that sets none (mdi:...)' },
            color: { type: 'string', pattern: COLOR_VALUE_PATTERN, description: 'The colour of the keys of this role: their fill, or their border and label when their button preset has no fill (outline)' },
            preset: { type: 'string', description: 'A button preset for the keys of this role', examples: options.availablePresets ?? [] },
            style: { type: 'object', description: 'The style of the keys of this role, over the card\'s style (the keys of a select menu style)', additionalProperties: true },
            text: { type: 'object', description: 'Text fields of the keys of this role (label, code), as on a button', additionalProperties: true },
            animations: { type: 'array', items: { type: 'object', additionalProperties: true, description: 'A card animation (trigger, preset, params)' }, description: 'Animations of the keys of this role, in place of the preset\'s' },
        },
        additionalProperties: false
    };

    return {
        ...base,
        $id: 'https://github.com/snootched/lcards/schemas/keypad-schema',
        title: 'LCARdS Keypad Card Configuration',
        description: 'A grid of keys that type an entry and send it once: to an alarm panel, a lock, a text or number entity, or an action',
        examples: [{ type: 'custom:lcards-keypad', entity: 'input_text.access_code', keys: 'phone', max_length: 4 }],
        properties: {
            ...props,
            type: { type: 'string', const: 'custom:lcards-keypad', description: 'Home Assistant card type identifier (required)' },
            preset: {
                type: 'string',
                default: DEFAULT_KEYPAD_PRESET,
                description: 'Keypad preset, the whole look: the keys\' button preset, the colours they take in turn, the look of each key role and the readout (blocks, pills, outline, tiles)',
                examples: availableKeypadPresets,
                'x-ui-hints': { label: 'Keypad preset', helper: 'The whole look of the keypad. Change parts of it with the key colours, the roles and the button template.' }
            },
            roles: {
                type: 'object',
                description: 'Settings for every key of a role, over the keypad preset\'s and the button template: for example arm_home in its own colour. digit is every key that types.',
                properties: Object.fromEntries(KEY_ROLES.map((role) => [role, { ...roleSchema, description: `Settings for the ${role} ${role === 'readout' ? 'display' : 'keys'}` }])),
                additionalProperties: false
            },
            entity: {
                ...props.entity,
                description: 'What the entry is sent to: an alarm panel (arm or disarm with the code), a lock (lock or unlock with the code), input_text, text, input_number or number (set to the entry). submit_action wins over it.',
                'x-ui-hints': { label: 'Entity', domain: 'alarm_control_panel,lock,input_text,text,input_number,number' }
            },
            keys: {
                description: 'The keys: a built-in set by name, phone (1 2 3 on top), calculator (7 8 9 on top) or alarm (phone digits and arm keys), or your own list in grid order, where a string is a key that types itself and an object a key with a role, label, look or action',
                default: 'phone',
                oneOf: [
                    { type: 'string', enum: Object.keys(KEYPAD_LAYOUTS), description: 'A built-in key set' },
                    {
                        type: 'array',
                        description: 'Your own keys, in grid order',
                        items: { oneOf: [{ type: ['string', 'number'], description: 'A key that types this value' }, keySchema] }
                    },
                ],
            },
            max_length: { type: 'integer', minimum: 1, description: 'Longest entry; the readout shows a slot for each character' },
            auto_submit: { type: 'boolean', default: false, description: 'Send the entry as soon as it reaches max_length' },
            mask: {
                type: ['boolean', 'string'],
                default: true,
                description: 'Hide the entry in the readout: true shows a dot per character, a string uses that character, false shows the entry'
            },
            clear_after: { type: 'number', minimum: 0, default: 30, description: 'Seconds without a key press before the entry clears; 0 keeps it' },
            arm_mode: { type: 'string', enum: [...ARM_MODES], default: 'away', description: 'How the enter key arms an alarm that is disarmed' },
            submit_action: {
                type: 'object',
                description: 'Where the entry goes instead of the entity: perform_action, data and target; the entry is added to data under entry_key',
                properties: {
                    action: { type: 'string', description: 'perform-action' },
                    perform_action: { type: 'string', description: 'The action to run (domain.service), e.g. script.check_code' },
                    data: { type: 'object', description: 'Data sent with the entry', additionalProperties: true },
                    target: { type: 'object', description: 'Target of the action', additionalProperties: true },
                },
                additionalProperties: true
            },
            entry_key: scoped({ key: 'submit_action', set: true }, { type: 'string', default: 'code', description: 'The submit_action data key the entry goes in' }),
            denied_text: { type: 'string', default: 'DENIED', description: 'What the readout shows for a moment when Home Assistant refuses the entry' },
            colors: {
                type: 'array',
                items: { type: 'string', pattern: COLOR_VALUE_PATTERN, description: 'A key colour' },
                description: 'Colours the keys take in turn, in place of the keypad preset\'s; a role with a colour of its own keeps it'
            },
            decorations: { type: 'boolean', description: 'Show the small number in each key\'s corner; the keypad preset decides when this is not set' },
            sounds: {
                ...soundsSchema,
                description: 'This keypad\'s sounds: enabled, a key\'s tap (card_tap) and the keypad events, each an asset key or null to mute; omitted ones follow the sound scheme',
                properties: {
                    ...soundsSchema.properties,
                    keypad_accept: { type: ['string', 'null'], description: 'Asset key for an entry Home Assistant accepted, or null to mute. Omit to use the sound scheme.', 'x-ui-hints': { label: 'Keypad Entry Accepted' } },
                    keypad_denied: { type: ['string', 'null'], description: 'Asset key for an entry Home Assistant refused, or null to mute. Omit to use the sound scheme.', 'x-ui-hints': { label: 'Keypad Entry Refused' } },
                    keypad_clear: { type: ['string', 'null'], description: 'Asset key for the CLR key emptying the entry, or null to mute. Omit to use the sound scheme.', 'x-ui-hints': { label: 'Keypad Cleared' } },
                },
            },
        },
    };
}
