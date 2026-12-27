/**
 * `{console:key}` in a template: the value of a key of the card's console
 * (ConsoleStateService). Pure helpers for the token evaluator, the card base
 * (which follows the keys a config's text reads) and the config checker.
 */

const TOKEN = /\{console:\s*([a-z0-9_.-]{1,64})\s*(?::\s*[a-z_]{1,32}\s*)?\}/g;

/** The formats a token can ask for after its key (`{console:time.offset_h:hours_from_now}`) */
export const CONSOLE_TOKEN_FORMATS = /** @type {const} */ (['hours_from_now']);
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/**
 * A token's parts: the key, and the format after it when there is one.
 * @param {string} token - what stands between the braces after `console:`
 * @returns {{ key: string, format: string | null }}
 */
export function consoleTokenParts(token) {
    const [key, format] = String(token ?? '').split(':').map((part) => part.trim());
    return { key, format: format || null };
}

/**
 * The moment a number of hours from now, in words: NOW at 0, else the weekday, the day of
 * the month and the hour (`SUN 27 14:00`), in the viewer's time zone. A timeline's key
 * holds hours from now; this is the time it shows.
 * @param {number} hours @param {number} [now] - ms @param {boolean} [utc] - tests
 * @returns {string}
 */
export function hoursFromNowText(hours, now = Date.now(), utc = false) {
    if (!Number.isFinite(hours)) return '';
    if (hours === 0) return 'NOW';
    const d = new Date(now + hours * 3600000);
    const two = (/** @type {number} */ n) => String(n).padStart(2, '0');
    return utc
        ? `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`
        : `${DAYS[d.getDay()]} ${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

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
 * With the format `hours_from_now` a number is the moment that many hours from now
 * (a key with no value reads as 0: now).
 * @param {unknown} value
 * @param {string | null} [format]
 * @returns {string}
 */
export function consoleTokenText(value, format = null) {
    if (format === 'hours_from_now') {
        const hours = value === null || value === undefined || value === '' ? 0 : Number(value);
        return hoursFromNowText(hours);
    }
    if (value === true) return 'on';
    if (value === false) return 'off';
    return value === null || value === undefined ? '' : String(value);
}
