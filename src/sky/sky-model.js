/**
 * @fileoverview What the sky card shows of a day at a place (src/cards/lcards-sky.js): the way of the sun and the
 * moon over its horizon, the light, the hours, and when it is dark and clear. Pure, from a position and a day.
 *
 * @module sky/sky-model
 */
import { moonPosition } from '../core/astrometrics/sky.js';
import { sunElevation, sunStates } from '../core/places/place-sun.js';

/** A body's middle where its edge touches the horizon, degrees; the sun where twilight ends; where the sky is dark */
export const HORIZON = -0.833, TWILIGHT = -6, DARK = -18;
/** Between two points of a way, ms */
const STEP = 10 * 60_000, HOUR = 3_600_000;
/** The most cloud a clear sky has, percent */
export const CLEAR = 30;
/** The part of the disc from which the moon is worth a word beside a dark sky */
export const BRIGHT_MOON = 0.4;

/** What the card can say beside its picture, in the order it says it */
export const FACTS = /** @type {const} */ (['daylight', 'noon', 'moon', 'dark']);

/**
 * The calendar day a moment falls on, in the viewer's time zone.
 * @param {number} t - ms @returns {{ start: number, end: number }} ms; 23 or 25 hours where the clocks change
 */
export function dayOf(t) {
    const d = new Date(t), at = (/** @type {number} */ n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
    return { start: at(0), end: at(1) };
}

/**
 * When something crosses a height between two times.
 * @param {(t: number) => number} height @param {number} level @param {number} from - ms @param {number} to - ms
 * @returns {{ t: number, up: boolean }[]}
 */
export function crossings(height, level, from, to) {
    /** @type {{ t: number, up: boolean }[]} */
    const out = [];
    let was = height(from) > level;
    for (let t = from; t < to; t += STEP) {
        const next = Math.min(to, t + STEP), is = height(next) > level;
        if (is === was) continue;
        let low = t, high = next;
        while (high - low > 30_000) { const mid = (low + high) / 2; if ((height(mid) > level) === was) low = mid; else high = mid; }
        out.push({ t: Math.round(high), up: is });
        was = is;
    }
    return out;
}

/**
 * When something that rises and then falls between two times is at its highest, to half a minute.
 * @param {(t: number) => number} height @param {number} from - ms @param {number} to - ms @returns {number} ms
 */
export function highest(height, from, to) {
    let low = from, high = to;
    while (high - low > 30_000) {
        const a = low + (high - low) / 3, b = high - (high - low) / 3;
        if (height(a) < height(b)) low = a; else high = b;
    }
    return Math.round((low + high) / 2);
}

/** The stretches of a time in which something stands over a height @param {(t: number) => number} height @param {number} level @param {number} from @param {number} to @returns {[number, number][]} */
export function stretches(height, level, from, to) {
    /** @type {[number, number][]} */
    const out = [];
    let start = height(from) > level ? from : null;
    for (const { t, up } of crossings(height, level, from, to)) {
        if (up) start = t;
        else if (start !== null) { out.push([start, t]); start = null; }
    }
    if (start !== null) out.push([start, to]);
    return out;
}

/** How long the sun is up between two times, ms @param {number} latitude @param {number} longitude @param {number} from @param {number} to */
function daylight(latitude, longitude, from, to) {
    const states = sunStates(latitude, longitude, from, to);
    return states.reduce((sum, s, i) => sum + (s.v === 'above_horizon' && states[i + 1] ? states[i + 1].t - s.t : 0), 0);
}

/**
 * A day of the sky at a place.
 * @param {number} latitude @param {number} longitude
 * @param {number} start - the day's midnight, ms @param {number} end - the next one, ms
 */
export function skyDay(latitude, longitude, start, end) {
    const sun = (/** @type {number} */ t) => sunElevation(latitude, longitude, t);
    const moon = (/** @type {number} */ t) => moonPosition(t, latitude, longitude).altitude;
    /** @type {{ t: number, sun: number, moon: number }[]} */
    const way = [];
    for (let t = start; t < end; t += STEP) way.push({ t, sun: sun(t), moon: moon(t) });
    way.push({ t: end, sun: sun(end), moon: moon(end) });
    const step = way.reduce((a, b) => (b.sun > a.sun ? b : a)), moonTop = way.reduce((a, b) => (b.moon > a.moon ? b : a));
    // (the way has a point every ten minutes: the sun's highest is looked for between the two beside the highest of them)
    const at = highest(sun, Math.max(start, step.t - STEP), Math.min(end, step.t + STEP)), top = { t: at, sun: sun(at) };
    const length = daylight(latitude, longitude, start, end), before = new Date(start);
    before.setDate(before.getDate() - 1);
    const yesterday = daylight(latitude, longitude, before.getTime(), start);
    return {
        start, end, way,
        up: stretches(sun, HORIZON, start, end), light: stretches(sun, TWILIGHT, start, end), moonUp: stretches(moon, HORIZON, start, end),
        sunTurns: crossings(sun, HORIZON, start, end), moonTurns: crossings(moon, HORIZON, start, end),
        noon: { t: top.t, altitude: top.sun }, moonTop: { t: moonTop.t, altitude: moonTop.moon },
        daylight: length, change: length - yesterday
    };
}

/** How high the picture reaches, degrees: a little over the higher of the two, and never so little that a low sun fills it @param {ReturnType<typeof skyDay>} day */
export const reachOf = (day) => Math.min(95, Math.max(30, Math.max(day.noon.altitude, day.moonTop.altitude) * 1.2));

/**
 * The night after a day, from its noon to the next: the longest stretch that is dark and, where the cloud is known, clear.
 * @param {number} latitude @param {number} longitude @param {number} noon - ms
 * @param {(t: number) => number | null} cloudAt - percent, or null where nothing says
 * @returns {{ kind: 'clear' | 'dark' | 'cloudy' | 'light', from?: number, to?: number, moon?: number }}
 *   clear: dark and clear from, to; dark: dark from, to, and nothing says how much cloud; cloudy: no clear hour of the
 *   dark ones; light: it does not get dark. moon: the part of the disc that is lit, while it is up in those hours
 */
export function darkSky(latitude, longitude, noon, cloudAt) {
    const end = noon + 24 * HOUR;
    const [night] = stretches((t) => -sunElevation(latitude, longitude, t), -DARK, noon, end).sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
    if (!night) return { kind: 'light' };
    /** @type {[number, number] | null} */
    let best = null, now = /** @type {[number, number] | null} */ (null), known = false;
    for (let t = night[0]; t < night[1]; t += STEP) {
        const cloud = cloudAt(t), to = Math.min(night[1], t + STEP);
        if (cloud !== null) known = true;
        if (cloud === null || cloud > CLEAR) { now = null; continue; }
        now = now ? [now[0], to] : [t, to];
        if (!best || now[1] - now[0] > best[1] - best[0]) best = now;
    }
    const found = known ? best : night;
    // (a gap of half an hour between clouds is not a clear sky)
    if (!found || (known && found[1] - found[0] < HOUR / 2)) return { kind: 'cloudy' };
    const moon = moonPosition((found[0] + found[1]) / 2, latitude, longitude);
    return { kind: known ? 'clear' : 'dark', from: found[0], to: found[1], ...(moon.altitude > 0 ? { moon: moon.fraction } : {}) };
}

/**
 * A reading's value for each hour of a day: what was recorded, then what is forecast by the hour.
 * @param {{ t: number, v: any }[]} recorded - a point per change @param {any[]} hourly - a weather entity's hourly entries
 * @param {string} attribute @param {number} start - ms @param {number} end - ms @param {number} [now] - ms
 * @returns {{ t: number, v: number | null }[]}
 */
export function hoursOf(recorded, hourly, attribute, start, end, now = Date.now()) {
    const number = (/** @type {any} */ v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
    const entries = (Array.isArray(hourly) ? hourly : []).map((e) => ({ t: Date.parse(e?.datetime), v: number(e?.[attribute]) })).filter((e) => Number.isFinite(e.t) && e.v !== null);
    const out = [];
    for (let t = start; t < end; t += HOUR) {
        const next = t + HOUR;
        // the hour it is and those before: what stood at its end (or now)
        let v = null;
        if (t <= now) for (const p of recorded ?? []) { if (p.t >= Math.min(next, now + 1)) break; v = number(p.v); }
        if (v === null && next > now) v = entries.find((e) => e.t >= t && e.t < next)?.v ?? null;
        out.push({ t, v });
    }
    return out;
}

/** The value a strip is full at: percent and the UV index have one, the others take the day's highest @param {string} attribute @param {{ v: number | null }[]} hours */
export function fullAt(attribute, hours) {
    if (/cloud_coverage|humidity|probability/.test(attribute)) return 100;
    const most = Math.max(0, ...hours.map((h) => h.v ?? 0));
    return attribute === 'uv_index' ? Math.max(6, most) : most;
}

/** A length of time as `8 h 59` @param {number} ms */
export function lengthText(ms) {
    const minutes = Math.round(ms / 60_000);
    return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}
