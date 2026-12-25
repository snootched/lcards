/**
 * @fileoverview The `set-state` card action: what it writes to a console (pure;
 * tests/core/console-action.test.js).
 *
 *   { action: set-state, key: field, value: sea_temperature }          set
 *   { action: set-state, key: layer.clouds.on, toggle: true }          toggle a boolean
 *   { action: set-state, key: time.offset_h, step: 3, min: -72, max: 168 }   step a number inside a range
 *   { action: set-state, values: { place: cottage, place.name: COTTAGE } }   set several keys at once
 *
 * A toggle or a step on a key with no value starts from the console's declared
 * default (which the caller hands over as the current value), else from the
 * action's own `default`.
 *
 * @module core/bindings/console-action
 */

/**
 * True when the action names a key and says what to do with it: exactly one of
 * `value`, `toggle` and `step`.
 * @param {Record<string, any> | null | undefined} action
 * @returns {boolean}
 */
export function isConsoleAction(action) {
    // several keys at once: `values` on its own, with no key and no other way
    if (action && action.values !== undefined) {
        return !!consoleActionValues(action) && action.key === undefined && action.value === undefined
            && action.toggle === undefined && action.step === undefined && action.play === undefined;
    }
    if (!action || typeof action.key !== 'string' || action.key === '') return false;
    // play steps the key on a timer: `step` is then how far each step goes, not a way of its own
    if (isPlayAction(action)) return action.value === undefined && action.toggle !== true && (action.step === undefined || Number.isFinite(Number(action.step)));
    const ways = [action.value !== undefined, action.toggle === true, action.step !== undefined].filter(Boolean).length;
    if (ways !== 1) return false;
    return action.step === undefined || Number.isFinite(Number(action.step));
}

/**
 * Whether a set-state action plays its key: `play: true` starts, `false` stops, `toggle` switches.
 * @param {Record<string, any> | null | undefined} action
 * @returns {boolean}
 */
export function isPlayAction(action) {
    return !!action && (action.play === true || action.play === false || action.play === 'toggle');
}

/**
 * How a play action steps its key: every `interval` ms by `step`, from the key's value (else
 * `default`, else `min`, else 0), up to `max`, where it stops.
 * @param {Record<string, any>} action
 * @returns {{ step: number, interval: number, min: number | undefined, max: number | undefined, start: number | undefined }}
 */
export function playOptions(action) {
    const num = (/** @type {any} */ v) => (v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);
    return { step: num(action.step) || 1, interval: Math.max(50, num(action.interval) ?? 250), min: num(action.min), max: num(action.max), start: num(action.default) };
}

/**
 * The key's value after one step of play, and whether play ends there (the end of the range).
 * @param {any} current - the key's value now
 * @param {{ step: number, interval?: number, min?: number, max?: number, start?: number }} o
 * @returns {{ value: number, done: boolean }}
 */
export function playStep(current, o) {
    const from = typeof current === 'number' && Number.isFinite(current) ? current : o.start ?? o.min ?? 0;
    let value = Math.round((from + o.step) * 10000) / 10000;
    let done = false;
    if (o.step > 0 && o.max !== undefined && value >= o.max) { value = o.max; done = true; }
    if (o.step < 0 && o.min !== undefined && value <= o.min) { value = o.min; done = true; }
    return { value, done };
}

/**
 * The value the action writes, given the key's value now.
 * @param {Record<string, any>} action
 * @param {any} current - the key's value now (its declared default when it has none), or undefined
 * @returns {{ value: number | string | boolean | null } | null} null when the action is not valid
 */
export function consoleActionValue(action, current) {
    if (!isConsoleAction(action)) return null;
    const from = current ?? action.default;
    if (action.toggle === true) return { value: !(from === true || from === 'on') };
    if (action.step !== undefined) {
        const start = Number.isFinite(Number(from)) && from !== null && from !== '' && typeof from !== 'boolean' ? Number(from) : 0;
        let next = start + Number(action.step);
        const min = Number(action.min), max = Number(action.max);
        if (action.min !== undefined && Number.isFinite(min)) next = Math.max(min, next);
        if (action.max !== undefined && Number.isFinite(max)) next = Math.min(max, next);
        return { value: Math.round(next * 10000) / 10000 };
    }
    const v = action.value;
    return v === null || ['number', 'string', 'boolean'].includes(typeof v) ? { value: v } : null;
}

/** A console key as the service takes one */
const KEY = /^[a-z0-9_.-]{1,64}$/;

/**
 * The keys an action with `values` sets: every key valid and every value a number,
 * a text, on or off, or null (which removes the key). null when it is not such an action.
 * @param {Record<string, any> | null | undefined} action
 * @returns {Record<string, number | string | boolean | null> | null}
 */
export function consoleActionValues(action) {
    const values = action?.values;
    if (!values || typeof values !== 'object' || Array.isArray(values)) return null;
    const entries = Object.entries(values);
    if (!entries.length) return null;
    for (const [key, v] of entries) {
        if (!KEY.test(key) || !(v === null || ['number', 'string', 'boolean'].includes(typeof v))) return null;
    }
    return { ...values };
}

/**
 * The console a card action writes to: the action's own `console`, else the card's.
 * @param {Record<string, any>} action
 * @param {string | null | undefined} cardConsole
 * @returns {string | null}
 */
export function consoleOfAction(action, cardConsole) {
    const id = action?.console || cardConsole;
    return typeof id === 'string' && id ? id : null;
}
