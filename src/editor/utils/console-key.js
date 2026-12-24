/**
 * Console keys in the editors: tidy what was typed into a name the runtime
 * takes, and read a key's value now (to tell an on/off key from a number).
 *
 * @module editor/utils/console-key
 */

/**
 * Typed text as a console key: lowercase letters, digits, `.`, `-` and `_`, at most 64.
 * @param {any} text
 * @returns {string} '' when nothing usable is left
 */
export function cleanConsoleKey(text) {
    return String(text ?? '').trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_.-]/g, '').slice(0, 64);
}

/**
 * Typed text as a console name: lowercase letters, digits, `-` and `_`, at most 32.
 * @param {any} text
 * @returns {string}
 */
export function cleanConsoleId(text) {
    return String(text ?? '').trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_-]/g, '').slice(0, 32);
}

/**
 * A console key's value on this page now, or undefined (no service, no console, no value).
 * @param {string | undefined} consoleId @param {any} key
 * @returns {any}
 */
export function consoleValue(consoleId, key) {
    if (!consoleId || typeof key !== 'string' || !key) return undefined;
    try {
        return /** @type {any} */ (window).lcards?.core?.consoleStateService?.get(consoleId, key);
    } catch {
        return undefined;
    }
}
