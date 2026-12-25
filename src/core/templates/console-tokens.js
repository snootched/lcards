/**
 * `{console:key}` in a template: the value of a key of the card's console
 * (ConsoleStateService). Pure helpers for the token evaluator, the card base
 * (which follows the keys a config's text reads) and the config checker.
 */

const TOKEN = /\{console:\s*([a-z0-9_.-]{1,64})\s*\}/g;

/**
 * The console keys a text reads.
 * @param {unknown} text
 * @returns {string[]}
 */
export function consoleTokenKeys(text) {
    if (typeof text !== 'string' || !text.includes('{console:')) return [];
    return [...new Set([...text.matchAll(TOKEN)].map((m) => m[1]))];
}

/**
 * A key's value as text: a number or a text as it is, on and off as the states
 * `on` and `off` (as a followed setting reads them), nothing while it has no value.
 * @param {unknown} value
 * @returns {string}
 */
export function consoleTokenText(value) {
    if (value === true) return 'on';
    if (value === false) return 'off';
    return value === null || value === undefined ? '' : String(value);
}
