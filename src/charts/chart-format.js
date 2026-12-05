/**
 * Chart text formatting shared by every chart type: dates with moment-style
 * tokens, the style.formatters templates, value text and HTML escaping. No
 * charting library involved.
 *
 * @module charts/chart-format
 */

import { haFormatNumber } from '../utils/ha-entity-display.js';
import { zonedParts } from './chart-span.js';

/**
 * Escape text for HTML (tooltips are HTML strings).
 * @param {unknown} text
 * @returns {string}
 */
export const escapeHtml = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => (/** @type {Record<string, string>} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }))[c] ?? c);

/**
 * Format a date with moment-style tokens in a single pass, so text inserted
 * for one token (e.g. the month name "May") is never re-read as another
 * token. Wrap literal text in square brackets: "[at] HH:mm".
 *
 * Tokens: YYYY YY MMMM MMM MM M dddd ddd DD D HH H hh h mm m ss s A a
 *
 * @param {number|Date} timestamp - Timestamp (ms) or Date
 * @param {string} format - Format string (e.g., "MMM DD", "HH:mm", "YYYY-MM-DD HH:mm")
 * @param {any} [hass] - Home Assistant instance (locale for month/day names)
 * @param {string} [timeZone] - IANA zone the date is read in (omitted = browser)
 * @returns {string}
 */
export function formatDate(timestamp, format, hass = null, timeZone = undefined) {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (isNaN(date.getTime())) {
    return String(timestamp);
  }
  const locale = hass?.locale?.language ?? 'en';
  const name = (/** @type {Intl.DateTimeFormatOptions} */ options) => new Intl.DateTimeFormat(locale, timeZone ? { ...options, timeZone } : options).format(date);
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  const f = timeZone
    ? zonedParts(date.getTime(), timeZone)
    : { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(),
        hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds() };
  const hours = f.hour;
  const hours12 = hours % 12 || 12;
  /** @type {Record<string, () => string>} */
  const tokens = {
    YYYY: () => String(f.year),
    YY: () => String(f.year).slice(-2),
    MMMM: () => name({ month: 'long' }),
    MMM: () => name({ month: 'short' }),
    MM: () => pad(f.month),
    M: () => String(f.month),
    dddd: () => name({ weekday: 'long' }),
    ddd: () => name({ weekday: 'short' }),
    DD: () => pad(f.day),
    D: () => String(f.day),
    HH: () => pad(hours),
    H: () => String(hours),
    hh: () => pad(hours12),
    h: () => String(hours12),
    mm: () => pad(f.minute),
    m: () => String(f.minute),
    ss: () => pad(f.second),
    s: () => String(f.second),
    A: () => (hours >= 12 ? 'PM' : 'AM'),
    a: () => (hours >= 12 ? 'pm' : 'am')
  };
  return format.replace(
    /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|dddd|ddd|DD|D|HH|H|hh|h|mm|m|ss|s|A|a/g,
    (match, literal) => (literal !== undefined ? literal : tokens[match]())
  );
}

/**
 * The date format for time labels on a category axis, by window length.
 * @param {{start: number, end: number}|null|undefined} span
 * @returns {string}
 */
export function timeLabelFormat(span) {
  const length = span ? span.end - span.start : 0;
  if (!length || length <= 36 * 3600_000) return 'HH:mm';
  if (length <= 8 * 86400_000) return 'ddd HH:mm';
  return 'MMM D';
}

/**
 * A number as Home Assistant shows it (locale separators), with fixed decimals
 * when given, else at most 2, and the unit after it.
 * @param {any} hass
 * @param {unknown} value
 * @param {{decimals?: number|null, unit?: string}} [options]
 * @returns {string}
 */
export function formatValue(hass, value, { decimals = null, unit } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return value === null || value === undefined ? '-' : String(value);
  const text = decimals !== null && decimals !== undefined
    ? haFormatNumber(hass, value, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : haFormatNumber(hass, value, { maximumFractionDigits: 2 });
  return unit ? `${text} ${unit}` : text;
}

/**
 * style.formatters.xaxis_label / yaxis_label: a template with `{value}`, or
 * (x axis) a date format for time values.
 * @param {string} format
 * @param {'xaxis'|'yaxis'} axis
 * @param {any} [hass]
 * @param {string} [timeZone]
 * @returns {(value: any) => string}
 */
export function createLabelFormatter(format, axis, hass = null, timeZone = undefined) {
  if (!format.includes('{')) {
    return (value) => (axis === 'xaxis' && typeof value === 'number'
      ? formatDate(value, format, hass, timeZone)
      : String(value));
  }
  return (value) => {
    const formatted = typeof value === 'number' ? haFormatNumber(hass, value, { maximumFractionDigits: 1 }) : value;
    return format.replace('{value}', String(formatted));
  };
}

/**
 * style.formatters.tooltip: one line per series from a template with `{x}`,
 * `{x|date format}`, `{y}` and `{seriesName}`. Values are HTML-escaped; the
 * template itself is the user's own markup.
 * @param {string} format
 * @param {any} [hass]
 * @param {string} [timeZone]
 * @returns {(point: {x: any, y: any, seriesName: string}) => string}
 */
export function createTooltipTemplate(format, hass = null, timeZone = undefined) {
  return ({ x, y, seriesName }) => {
    let output = format;
    const xMatch = output.match(/\{x\|([^}]+)\}/);
    if (xMatch) {
      output = output.replace(xMatch[0], escapeHtml(formatDate(x, xMatch[1], hass, timeZone)));
    } else if (output.includes('{x}')) {
      output = output.replace('{x}', escapeHtml(typeof x === 'number' ? formatDate(x, 'MMM DD HH:mm', hass, timeZone) : x));
    }
    if (output.includes('{y}')) {
      output = output.replace('{y}', escapeHtml(typeof y === 'number' ? haFormatNumber(hass, y, { maximumFractionDigits: 1 }) : y));
    }
    if (output.includes('{seriesName}')) {
      output = output.replace('{seriesName}', escapeHtml(seriesName ?? ''));
    }
    return output;
  };
}
