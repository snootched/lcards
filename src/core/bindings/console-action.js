/**
 * @fileoverview The `set-state` card action: what it writes to a console (pure;
 * tests/core/console-action.test.js).
 *
 *   { action: set-state, key: field, value: sea_temperature }          set
 *   { action: set-state, key: layer.clouds.on, toggle: true }          toggle a boolean
 *   { action: set-state, key: time.offset_h, step: 3, min: -72, max: 168 }   step a number inside a range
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
    if (!action || typeof action.key !== 'string' || action.key === '') return false;
    const ways = [action.value !== undefined, action.toggle === true, action.step !== undefined].filter(Boolean).length;
    if (ways !== 1) return false;
    return action.step === undefined || Number.isFinite(Number(action.step));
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
