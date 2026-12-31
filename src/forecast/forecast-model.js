/**
 * @fileoverview What the forecast card shows of a day, worked out from the day's weather state
 * (pure, no DOM; tests/core/forecast-card.test.js).
 *
 * @module forecast/forecast-model
 */
import { PLACE_READINGS, UNIT_ATTRIBUTES } from '../core/places/readings.js';

/** The most days the card shows while it is not told how many: as far as the forecast reaches, and no further than this */
export const DAYS_MOST = 10;
/** The blocks a card with nothing to show keeps, while it is not told how many days */
export const DAYS_EMPTY = 7;

/**
 * How many of the days are kept by a card that is not told how many: up to the last one the forecast reaches.
 * @param {any[]} states - the days' weather states (null: a day with no forecast) @returns {number}
 */
export function daysReached(states) {
    let n = states.length;
    while (n && !states[n - 1]) n--;
    return n;
}

/**
 * The days with today filled in where the forecast has no entry left for it (in the evening, with some services):
 * the weather as it is at this moment, marked `now`. Not where there is no forecast at all, nor from a weather that
 * says nothing now.
 * @param {any[]} states - the days' weather states, today first (null: a day with no forecast)
 * @param {any} now - the weather entity's state object, or a place's weather, at this moment
 * @returns {any[]}
 */
export function withNow(states, now) {
    if (!now || states[0] || !states.some(Boolean) || ['unavailable', 'unknown'].includes(now.state)) return states;
    return [{ now: true, entity: now, state: now.state, attributes: now.attributes ?? {} }, ...states.slice(1)];
}

/**
 * How many lines a day's column has room for, worked out from the column as it is drawn: with every line asked for,
 * and with the one line under the days that names what is left out (it takes room of its own).
 * @param {object} of
 * @param {number} of.content - the height of what the column holds now, px
 * @param {number} of.room - the height the column has when no line stands under the days, px
 * @param {number} of.spare - what the bar has over its smallest height, px (it gives its room first)
 * @param {number} of.drawn - the lines in the column now @param {number} of.line - a line's height, px
 * @param {number} of.more - the height of the line under the days, px
 * @returns {{ all: number, some: number }}
 */
export function linesRoom({ content, room, spare, drawn, line, more }) {
    if (!(line > 0)) return { all: 0, some: 0 };
    const base = content - spare - drawn * line;
    const fit = (/** @type {number} */ taken) => Math.max(0, Math.floor((room - taken - base + 0.5) / line));
    return { all: fit(0), some: fit(more) };
}

/**
 * How many of the lines asked for are drawn, and whether a line names the rest: all of them where they fit, else as
 * many as fit over that line. With room for none there is no such line either: it would name everything.
 * @param {number} asked @param {{ all: number, some: number } | null} room - null before the column is measured
 * @returns {{ count: number, more: boolean }}
 */
export function linesShown(asked, room) {
    if (!room || asked <= room.all) return { count: asked, more: false };
    return { count: Math.min(asked, room.some), more: room.some > 0 };
}

/**
 * A time of the day as Home Assistant writes it for this user.
 * @param {number} t - ms @param {any} [locale] - hass.locale @returns {string} `14:20`, `2:20 PM`
 */
export function clockText(t, locale) {
    const twelve = locale?.time_format === '12' || (locale?.time_format === 'language' && !!new Intl.DateTimeFormat(locale.language, { hour: 'numeric' }).resolvedOptions().hour12);
    const d = new Date(Math.round(t / 60_000) * 60_000), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
    return twelve ? `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}` : `${String(h).padStart(2, '0')}:${m}`;
}

/** The short name of a reading, before its value @type {Record<string, string>} */
const NAMES = {
    apparent_temperature: 'Feels', dew_point: 'Dew', humidity: 'Humidity', pressure: 'Pressure', wind_speed: 'Wind', wind_gust_speed: 'Gusts',
    wind_bearing: 'From', visibility: 'Visible', cloud_coverage: 'Cloud', uv_index: 'UV', precipitation: 'Amount', precipitation_probability: 'Chance',
};

/** @param {any} v @returns {number | null} */
export const figure = (v) => (v === null || v === undefined || v === '' || typeof v === 'boolean' || !Number.isFinite(Number(v)) ? null : Number(v));

/** @param {{ attribute?: string, name?: string }} reading @returns {string} */
export const readingName = (reading) => String(reading.name ?? NAMES[reading.attribute ?? ''] ?? String(reading.attribute ?? '').replace(/_/g, ' '));

/**
 * A reading's value of a day, as it is written: a temperature in whole degrees, an amount to one place, the rest whole.
 * @param {any} state - the day's weather state @param {string} attribute @param {(value: number, digits: number) => string} write
 * @returns {string} empty when the day does not have it
 */
export function readingValueText(state, attribute, write) {
    const raw = state?.attributes?.[attribute], n = figure(raw);
    if (n === null) return raw === null || raw === undefined ? '' : String(raw);
    const kind = PLACE_READINGS[attribute];
    if (attribute === 'wind_bearing') return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((n % 360) + 360) % 360) / 45) % 8];
    if (kind === 'temperature') return `${write(n, 0)}°`;
    if (kind === 'percent') return `${write(n, 0)}%`;
    const unit = kind && UNIT_ATTRIBUTES[kind] ? state.attributes[/** @type {string} */ (UNIT_ATTRIBUTES[kind])] ?? '' : '';
    // (inches of mercury and inches of rain keep two places)
    const digits = unit === 'inHg' || unit === 'in' ? 2 : kind === 'precipitation' || kind === 'rate' ? 1 : 0;
    return unit ? `${write(n, digits)} ${unit}` : write(n, digits);
}

/** What falls under a condition that says so @type {Record<string, string>} */
const WET = { rainy: 'RAIN', pouring: 'HEAVY RAIN', 'lightning-rainy': 'STORMS', snowy: 'SNOW', 'snowy-rainy': 'SLEET', hail: 'HAIL' };

/**
 * The rain of a day in words, and how full its bar is: `DRY`, `41%`, `100% · 1.9 mm`.
 * @param {any} state @param {(value: number, digits: number) => string} write
 * @returns {{ text: string, more: string, wet: boolean, share: number }} more: the amount beside a chance; no text when the forecast says nothing about rain
 */
export function rainOf(state, write) {
    const chance = figure(state?.attributes?.precipitation_probability), amount = figure(state?.attributes?.precipitation);
    if (chance === null && amount === null) return { text: '', more: '', wet: false, share: 0 };
    const wet = (chance ?? 0) > 0 || (amount ?? 0) > 0;
    // (some services name rain for a day and give it no chance, or 0: Environment Canada. That day is not dry)
    const named = WET[state?.state];
    if (!wet) return named ? { text: named, more: '', wet: true, share: 0 } : { text: 'DRY', more: '', wet, share: 0 };
    const much = (amount ?? 0) > 0 ? readingValueText(state, 'precipitation', write) : '';
    // (an amount with no chance: rain is what the forecast says)
    return chance === null ? { text: much, more: '', wet, share: 100 } : { text: `${write(chance, 0)}%`, more: much, wet, share: Math.min(100, Math.max(0, chance)) };
}

/**
 * The scale every day's bar stands on: from the lowest low to the highest high.
 * @param {any[]} states - the days' weather states (null: a day with no forecast)
 * @returns {{ low: number, high: number, freezing: number | null } | null} freezing: how far down the scale it
 *   freezes, 0 to 100, while that is on it. null while no day has a temperature
 */
export function scaleOf(states) {
    const values = states.flatMap((s) => [figure(s?.attributes?.temperature), figure(s?.attributes?.templow)]).filter((v) => v !== null);
    if (!values.length) return null;
    const low = Math.min(.../** @type {number[]} */ (values)), high = Math.max(.../** @type {number[]} */ (values));
    const unit = String(states.find((s) => s?.attributes?.temperature_unit)?.attributes.temperature_unit ?? ''), ice = unit.includes('F') ? 32 : 0;
    return { low, high, freezing: high > low && ice > low && ice < high ? ((high - ice) / (high - low)) * 100 : null };
}

/**
 * Where a day's bar stands on the scale, in percent of its height from the top.
 * @param {any} state @param {{ low: number, high: number } | null} scale
 * @returns {{ top: number, height: number } | null} null when the day has no high or no low
 */
export function barOf(state, scale) {
    const high = figure(state?.attributes?.temperature), low = figure(state?.attributes?.templow);
    if (!scale || high === null || low === null || high < low) return null;
    const over = scale.high - scale.low || 1;
    return { top: ((scale.high - high) / over) * 100, height: ((high - low) / over) * 100 };
}
