/**
 * @fileoverview Day and night at a place, from its position alone: when the sun rises and sets
 * in a stretch of time. Pure.
 *
 * @module core/places/place-sun
 */
import { subsolarPoint } from '../astrometrics/ephemeris.js';

const RAD = Math.PI / 180;
/** The sun's middle at sunrise and sunset, degrees: its edge on the horizon, as the air bends the light */
const HORIZON = -0.833;
/** Between two looks, ms: a day or a night shorter than this can be missed */
const STEP = 20 * 60_000;

/**
 * How high the sun stands, degrees.
 * @param {number} latitude @param {number} longitude @param {number} ms
 */
export function sunElevation(latitude, longitude, ms) {
    const at = subsolarPoint('earth', ms);
    if (!at) return NaN;
    return Math.asin(Math.max(-1, Math.min(1, Math.sin(latitude * RAD) * Math.sin(at.lat * RAD) + Math.cos(latitude * RAD) * Math.cos(at.lat * RAD) * Math.cos((longitude - at.lon) * RAD)))) / RAD;
}

/**
 * Whether the sun is up over a stretch of time, in the words of Home Assistant's `sun.sun`:
 * a point where the stretch begins, one at each sunrise and sunset, and one where it ends.
 * @param {number} latitude @param {number} longitude
 * @param {number} from - ms @param {number} to - ms
 * @returns {{ t: number, v: 'above_horizon' | 'below_horizon' }[]}
 */
export function sunStates(latitude, longitude, from, to) {
    if (![latitude, longitude, from, to].every(Number.isFinite) || to <= from) return [];
    const up = (/** @type {number} */ ms) => sunElevation(latitude, longitude, ms) > HORIZON;
    const word = (/** @type {boolean} */ is) => (is ? /** @type {const} */ ('above_horizon') : /** @type {const} */ ('below_horizon'));
    let was = up(from);
    /** @type {{ t: number, v: 'above_horizon' | 'below_horizon' }[]} */
    const out = [{ t: from, v: word(was) }];
    for (let t = from; t < to; t += STEP) {
        const next = Math.min(to, t + STEP), is = up(next);
        if (is === was) continue;
        let low = t, high = next;
        while (high - low > 30_000) { const mid = (low + high) / 2; if (up(mid) === was) low = mid; else high = mid; }
        out.push({ t: Math.round(high), v: word(is) });
        was = is;
    }
    out.push({ t: to, v: word(was) });
    return out;
}
