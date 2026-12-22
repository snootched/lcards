/**
 * The keypad card's config, without the DOM: starter layouts, how keys are read,
 * what a key does to the entry, the readout's text and what the entry is sent to.
 * Pure, so node tests cover it (tests/core/keypad-config.test.js).
 *
 * @module cards/keypad-config
 */
import { deepMergeImmutable } from '../utils/deepMerge.js';

/** What a key can be. A key with no role and a value types its value. */
export const KEY_ROLES = Object.freeze([
    'digit', 'clear', 'backspace', 'enter', 'readout',
    'arm_home', 'arm_away', 'arm_night', 'arm_vacation', 'disarm', 'action',
]);

/** Roles that send the entry. */
export const SUBMIT_ROLES = Object.freeze(['enter', 'arm_home', 'arm_away', 'arm_night', 'arm_vacation', 'disarm']);

/** Arm modes the `enter` key can use for an alarm that is disarmed. */
export const ARM_MODES = Object.freeze(['home', 'away', 'night', 'vacation']);

/** The keypad preset a card takes when it names none (src/core/packs/style-presets/keypads) */
export const DEFAULT_KEYPAD_PRESET = 'blocks';

/**
 * A role's label when neither the key, the card's `roles` nor the keypad preset
 * gives one: the role's words (ARM HOME). The readout and action keys have none.
 * @param {string} role
 * @returns {string}
 */
export function roleLabel(role) {
    return role === 'readout' || role === 'action' || role === 'digit' ? '' : role.replace(/_/g, ' ').toUpperCase();
}

const readout = { role: 'readout', span: 3 };
const digits = (/** @type {string} */ s) => s.split('');

/** Starter key lists: `keys:` replaces them. Each fills 3 columns. */
export const KEYPAD_LAYOUTS = Object.freeze({
    phone: [readout, ...digits('123456789'), { role: 'clear' }, '0', { role: 'enter' }],
    calculator: [readout, ...digits('789456123'), { role: 'clear' }, '0', { role: 'enter' }],
    alarm: [readout, ...digits('123456789'), { role: 'clear' }, '0', { role: 'backspace' },
        { role: 'arm_home' }, { role: 'arm_away' }, { role: 'disarm' }],
});

/** Mask character when `mask: true` */
export const DEFAULT_MASK = '•';

/**
 * A small stable number for a key's corner (the decoration): the same key keeps it.
 * @param {string} seed
 * @returns {string} four digits
 */
export function decorationCode(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        h ^= seed.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return String(1000 + ((h >>> 0) % 9000));
}

/**
 * One key from config: a string is a key that types itself; an object takes
 * value, label, role, icon, style, code, span, area, its actions and card keys.
 * A label or icon the key does not set comes from its role's settings.
 * @param {string | number | Record<string, any>} raw
 * @param {number} index
 * @param {Record<string, Record<string, any>>} [roles] - per-role settings (the preset's under the card's)
 * @returns {Record<string, any>}
 */
export function normalizeKey(raw, index, roles = {}) {
    /** @type {Record<string, any>} */
    const key = (typeof raw === 'object' && raw !== null) ? { ...raw } : { value: String(raw) };
    const role = key.role ?? (key.tap_action ? 'action' : 'digit');
    const value = key.value != null ? String(key.value) : role;
    const icon = key.icon ?? roles[role]?.icon;
    return {
        ...key,
        ...(icon ? { icon } : {}),
        role,
        value,
        // a key per position: two keys may type the same value
        id: `${index}:${value}`,
        label: key.label ?? roles[role]?.label ?? (role === 'digit' ? value : roleLabel(role)),
        code: key.code ?? decorationCode(`${role}:${value}`),
    };
}

/**
 * The keys a keypad shows: `keys` is a built-in set by name (phone, calculator,
 * alarm) or the card's own list; phone when it is missing or empty.
 * @param {Record<string, any>} config
 * @param {Record<string, Record<string, any>>} [roles] - per-role settings, for labels and icons
 * @returns {Record<string, any>[]}
 */
export function keypadKeys(config = {}, roles = {}) {
    const raw = Array.isArray(config.keys) && config.keys.length
        ? config.keys
        : KEYPAD_LAYOUTS[/** @type {keyof KEYPAD_LAYOUTS} */ (config.keys)] ?? KEYPAD_LAYOUTS.phone;
    return raw.map((k, i) => normalizeKey(k, i, roles));
}

/** A role's settings that are the key's own fields, not button config */
const ROLE_KEY_FIELDS = ['label', 'icon', 'color'];

/** Where a key's colour goes: its fill, or its border and text when its button preset has no fill */
const FILL_PATHS = ['card.color.background'];
const OUTLINE_PATHS = ['border.color', 'text.default.color'];

/**
 * Whether a resolved button preset fills its button (the outline and text-only
 * presets leave the background transparent). Unknown presets count as filled.
 * @param {Record<string, any> | null | undefined} buttonPreset - StylePresetManager.getPreset('button', name)
 * @returns {boolean}
 */
export function buttonPresetHasFill(buttonPreset) {
    const background = buttonPreset?.card?.color?.background;
    const value = typeof background === 'object' && background !== null ? background.default : background;
    return !/transparent/.test(String(value ?? ''));
}

/**
 * A style holding one colour at each of the paths (`border.color`, `text.default.color` ...).
 * @param {string[]} paths
 * @param {string} color
 * @returns {Record<string, any>}
 */
export function colorStyle(paths, color) {
    /** @type {Record<string, any>} */
    const style = {};
    for (const path of paths) {
        const keys = path.split('.');
        let node = style;
        for (const key of keys.slice(0, -1)) node = node[key] ??= {};
        node[keys[keys.length - 1]] = color;
    }
    return style;
}

/** @param {Record<string, any>} role - a role's settings without the key's own fields */
const roleButtonConfig = (role = {}) => Object.fromEntries(Object.entries(role).filter(([k]) => !ROLE_KEY_FIELDS.includes(k)));

/**
 * The keys with their look in two parts, defaults then the user's:
 *
 * - `template`: the button config a key starts from. The preset's `key`, then the
 *   key's colour (its role's in the preset, else the next of the colours in turn),
 *   then the preset's settings for its role, then the card's `button_template`.
 *   The readout is a display, not a key: only its role's settings.
 * - `style`: the card's `roles.<role>` (its `color`, then its `style`), then the
 *   key's own `color` and `style`. The select menu puts the card's `style`
 *   between the two parts.
 * - `own`: the rest of the card's `roles.<role>` and the key's own `preset` and
 *   `text`, which go over the template.
 *
 * Two things follow the button preset a key ends up with (the key's, its role's
 * in the card, the button_template's, else the keypad preset's):
 * - where a colour goes: the fill, or the border and the text when that button
 *   preset has no fill (`hasFill`);
 * - the keypad preset's `key.style` (its shape: a border, a radius), which is
 *   made for the keypad preset's own button preset and left off any other.
 *
 * @param {Record<string, any>} config - the card's config
 * @param {Record<string, any>} preset - the resolved keypad preset
 * @param {{ hasFill?: (buttonPreset: string | undefined) => boolean }} [options] - whether a button preset fills its button (the card asks the preset manager)
 * @returns {Record<string, any>[]}
 */
export function keypadKeyLooks(config = {}, preset = {}, { hasFill = () => true } = {}) {
    const presetRoles = preset.roles ?? {};
    const userRoles = config.roles ?? {};
    /** @type {Record<string, Record<string, any>>} */
    const roles = {};
    for (const role of new Set([...Object.keys(presetRoles), ...Object.keys(userRoles)])) {
        roles[role] = { ...(presetRoles[role] ?? {}), ...(userRoles[role] ?? {}) };
    }
    const colors = Array.isArray(config.colors) && config.colors.length ? config.colors : (preset.colors ?? []);
    const presetKey = preset.key ?? {};
    const { style: _shape, ...presetKeyNoShape } = presetKey;
    let turn = 0;
    return keypadKeys(config, roles).map((key) => {
        const presetRole = presetRoles[key.role] ?? {};
        const userRole = userRoles[key.role] ?? {};
        const fromPreset = roleButtonConfig(presetRole);
        const { style: userStyle, ...own } = roleButtonConfig(userRole);
        if (key.preset) own.preset = key.preset;
        // the key's own text settings over its role's (label, code)
        if (key.text) own.text = deepMergeImmutable(own.text ?? {}, key.text);
        const isReadout = key.role === 'readout';
        // the button preset this key ends up with, and the one the keypad preset meant for it
        const meant = presetRole.preset ?? presetKey.preset;
        const shape = key.preset ?? userRole.preset ?? config.button_template?.preset ?? meant;
        const paths = hasFill(shape) ? FILL_PATHS : OUTLINE_PATHS;
        // a plain colour, not a state map: the key keeps it whatever its entity's state.
        // A role with a colour in the preset keeps it and takes no turn.
        const color = isReadout ? null
            : presetRole.color ?? (colors.length ? colors[turn++ % colors.length] : null);
        const colored = color != null ? { style: colorStyle(paths, color) } : {};
        // an icon and no label: the preset's settings for an icon alone (centred, no icon strip)
        const iconOnly = key.icon && key.label === '' ? (preset.icon_only ?? {}) : {};
        const layers = isReadout
            ? [fromPreset]
            : [shape === meant ? presetKey : presetKeyNoShape, colored, fromPreset, iconOnly, config.button_template ?? {}];
        return {
            ...key,
            template: layers.reduce((acc, layer) => deepMergeImmutable(acc, layer), {}),
            style: [
                userRole.color != null ? colorStyle(paths, userRole.color) : {},
                userStyle ?? {},
                key.color != null ? colorStyle(paths, key.color) : {},
                key.style ?? {},
            ].reduce((acc, layer) => deepMergeImmutable(acc, layer), {}),
            own,
        };
    });
}

/**
 * Grid cells the keys fill (a key with span N fills N).
 * @param {Record<string, any>[]} keys
 * @returns {number}
 */
export function keyCells(keys) {
    return keys.reduce((n, k) => n + (k.area ? 1 : Math.max(1, Number(k.span) || 1)), 0);
}

/**
 * What a key does to the entry.
 * @param {string} entry
 * @param {Record<string, any>} key
 * @param {{ max_length?: number, auto_submit?: boolean }} [options]
 * @returns {{ entry: string, submit: string | null }}
 */
export function pressKey(entry, key, { max_length, auto_submit = false } = {}) {
    const max = Number(max_length) > 0 ? Number(max_length) : Infinity;
    switch (key.role) {
        case 'clear': return { entry: '', submit: null };
        case 'backspace': return { entry: entry.slice(0, -1), submit: null };
        case 'readout':
        case 'action': return { entry, submit: null };
        default:
            if (SUBMIT_ROLES.includes(key.role)) return { entry, submit: key.role };
    }
    if (entry.length >= max) return { entry, submit: null };
    const next = entry + key.value;
    return { entry: next, submit: auto_submit && next.length >= max ? 'enter' : null };
}

/**
 * The readout's text: masked or plain, with a slot per missing character when
 * max_length is set, `-` when empty and unbounded.
 * @param {string} entry
 * @param {{ mask?: boolean | string, max_length?: number }} [options]
 * @returns {string}
 */
export function readoutText(entry, { mask = true, max_length } = {}) {
    const ch = mask === false ? null : (typeof mask === 'string' && mask ? mask : DEFAULT_MASK);
    const shown = ch ? ch.repeat(entry.length) : entry;
    const max = Number(max_length) > 0 ? Number(max_length) : 0;
    if (max) return [...shown.padEnd(max, '_')].join(' ');
    return shown || '-';
}

/**
 * The service call a submit makes, or null when there is nothing to send.
 * The card's `submit_action` wins over what its entity's domain suggests.
 * @param {string} role - the key that submitted (enter, arm_*, disarm)
 * @param {string} entry
 * @param {{ entity?: string, state?: string, arm_mode?: string, submit_action?: Record<string, any>, entry_key?: string }} ctx
 * @returns {{ domain: string, service: string, data: Record<string, any> } | { error: string } | null}
 */
export function submitCall(role, entry, { entity, state, arm_mode = 'away', submit_action, entry_key = 'code' } = {}) {
    const withCode = (/** @type {Record<string, any>} */ data) => (entry ? { ...data, code: entry } : data);
    if (role !== 'enter') {
        if (!entity || entity.split('.')[0] !== 'alarm_control_panel') return { error: `the ${role} key needs an alarm_control_panel entity` };
        const service = role === 'disarm' ? 'alarm_disarm' : `alarm_${role}`;
        return { domain: 'alarm_control_panel', service, data: withCode({ entity_id: entity }) };
    }
    if (submit_action) {
        const name = submit_action.perform_action ?? submit_action.service;
        if (typeof name !== 'string' || !name.includes('.')) return { error: 'submit_action needs perform_action (domain.service)' };
        const [domain, service] = name.split('.');
        const target = submit_action.target ?? {};
        return { domain, service, data: { ...target, ...(submit_action.data ?? {}), [entry_key]: entry } };
    }
    if (!entity) return { error: 'a keypad needs an entity or a submit_action' };
    const domain = entity.split('.')[0];
    switch (domain) {
        case 'alarm_control_panel': {
            const mode = ARM_MODES.includes(arm_mode) ? arm_mode : 'away';
            const service = state === 'disarmed' ? `alarm_arm_${mode}` : 'alarm_disarm';
            return { domain, service, data: withCode({ entity_id: entity }) };
        }
        case 'lock':
            return { domain, service: state === 'locked' ? 'unlock' : 'lock', data: withCode({ entity_id: entity }) };
        case 'input_text':
        case 'text':
            return entry ? { domain, service: 'set_value', data: { entity_id: entity, value: entry } } : null;
        case 'input_number':
        case 'number': {
            if (!entry) return null;
            const value = Number(entry);
            return Number.isFinite(value) ? { domain, service: 'set_value', data: { entity_id: entity, value } } : { error: 'not a number' };
        }
        default:
            return { error: `a keypad can't send to ${domain}: use submit_action` };
    }
}
