/**
 * The keypad card's config, without the DOM: starter layouts, how keys are read,
 * what a key does to the entry, the readout's text and what the entry is sent to.
 * Pure, so node tests cover it (tests/core/keypad-config.test.js).
 *
 * @module cards/keypad-config
 */

/** What a key can be. A key with no role and a value types its value. */
export const KEY_ROLES = Object.freeze([
    'digit', 'clear', 'backspace', 'enter', 'readout',
    'arm_home', 'arm_away', 'arm_night', 'arm_vacation', 'disarm', 'action',
]);

/** Roles that send the entry. */
export const SUBMIT_ROLES = Object.freeze(['enter', 'arm_home', 'arm_away', 'arm_night', 'arm_vacation', 'disarm']);

/** Arm modes the `enter` key can use for an alarm that is disarmed. */
export const ARM_MODES = Object.freeze(['home', 'away', 'night', 'vacation']);

/** Labels for keys that set none */
const ROLE_LABELS = {
    clear: 'CLR',
    backspace: 'DEL',
    enter: 'ENT',
    arm_home: 'ARM HOME',
    arm_away: 'ARM AWAY',
    arm_night: 'ARM NIGHT',
    arm_vacation: 'ARM VACATION',
    disarm: 'DISARM',
};

const readout = { role: 'readout', span: 3 };
const digits = (/** @type {string} */ s) => s.split('');

/** Starter key lists: `keys:` replaces them. Each fills 3 columns. */
export const KEYPAD_LAYOUTS = Object.freeze({
    phone: [readout, ...digits('123456789'), { role: 'clear' }, '0', { role: 'enter' }],
    calculator: [readout, ...digits('789456123'), { role: 'clear' }, '0', { role: 'enter' }],
    alarm: [readout, ...digits('123456789'), { role: 'clear' }, '0', { role: 'backspace' },
        { role: 'arm_home' }, { role: 'arm_away' }, { role: 'disarm' }],
});

/** Columns of the starter layouts */
export const LAYOUT_COLUMNS = 3;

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
 * @param {string | number | Record<string, any>} raw
 * @param {number} index
 * @returns {Record<string, any>}
 */
export function normalizeKey(raw, index) {
    /** @type {Record<string, any>} */
    const key = (typeof raw === 'object' && raw !== null) ? { ...raw } : { value: String(raw) };
    const role = key.role ?? (key.tap_action ? 'action' : 'digit');
    const value = key.value != null ? String(key.value) : role;
    return {
        ...key,
        role,
        value,
        // a key per position: two keys may type the same value
        id: `${index}:${value}`,
        label: key.label ?? (role === 'digit' ? value : ROLE_LABELS[/** @type {keyof ROLE_LABELS} */ (role)] ?? ''),
        code: key.code ?? decorationCode(`${role}:${value}`),
    };
}

/**
 * The keys a keypad shows: its own `keys`, else the layout's starter list.
 * @param {Record<string, any>} config
 * @returns {Record<string, any>[]}
 */
export function keypadKeys(config = {}) {
    const raw = Array.isArray(config.keys) && config.keys.length
        ? config.keys
        : KEYPAD_LAYOUTS[/** @type {keyof KEYPAD_LAYOUTS} */ (config.layout)] ?? KEYPAD_LAYOUTS.phone;
    return raw.map((k, i) => normalizeKey(k, i));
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
