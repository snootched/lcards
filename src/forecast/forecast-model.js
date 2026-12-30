/**
 * @fileoverview What the forecast card shows of a day, worked out from the day's weather state
 * (pure, no DOM; tests/core/forecast-card.test.js).
 *
 * @module forecast/forecast-model
 */
import { PLACE_READINGS, UNIT_ATTRIBUTES } from '../core/places/readings.js';

/** How many days the card shows, and how many lines a day has at most, unless it is told */
export const DAYS_DEFAULT = 7, LINES_DEFAULT = 4;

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
