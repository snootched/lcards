/**
 * The slider as a timeline, the pure part: a scale whose values are hours from
 * now reads as days (`scale.labels.format: hours_from_now`), and a detent that
 * pulls a release near a value onto it (`control.detent`), so a timeline let go
 * near NOW lands on NOW; and the lanes of its bands (`style.ranges[].lane`): rows across the
 * track, one for what was observed, one for what is forecast, one for an alert.
 *
 * Tests: tests/core/slider-timeline.test.js.
 *
 * @module cards/slider-timeline
 */

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/**
 * A scale label for a value in hours from now: `NOW` at 0, else the weekday and day of the
 * month it falls on (`FRI 26`), in the viewer's time zone.
 * @param {number} hours @param {number} [now] - ms @param {boolean} [utc] - tests
 * @returns {string}
 */
export function hoursFromNowLabel(hours, now = Date.now(), utc = false) {
    if (!Number.isFinite(hours)) return '';
    if (hours === 0) return 'NOW';
    const d = new Date(now + hours * 3600000);
    return utc ? `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}` : `${DAYS[d.getDay()]} ${d.getDate()}`;
}

/**
 * A released value with the detent applied: within `steps` steps of the detent's value it
 * becomes that value. Anything else, and a config without a detent, is returned as it is.
 * @param {number} value
 * @param {any} detent - `control.detent`: a number (the value, within two steps), or `{ value, steps }`
 * @param {number} step - the slider's step
 * @returns {number}
 */
export function detentValue(value, detent, step) {
    const at = typeof detent === 'number' ? detent : detent && typeof detent === 'object' ? Number(detent.value ?? 0) : NaN;
    if (!Number.isFinite(at) || !Number.isFinite(value)) return value;
    const steps = detent && typeof detent === 'object' && Number.isFinite(Number(detent.steps)) ? Math.max(0, Number(detent.steps)) : 2;
    const reach = steps * (Number.isFinite(step) && step > 0 ? step : 1);
    return Math.abs(value - at) <= reach ? at : value;
}

/**
 * How many lanes a list of ranges has: the highest `lane` a band names (0: none, every
 * band fills the track). Value markers have no lane.
 * @param {any[]} ranges - `style.ranges`
 * @returns {number}
 */
export function bandLanes(ranges) {
    let most = 0;
    for (const r of Array.isArray(ranges) ? ranges : []) {
        if (!r || typeof r !== 'object' || 'value' in r) continue;
        const lane = Math.floor(Number(r.lane));
        if (Number.isFinite(lane) && lane >= 1) most = Math.max(most, lane);
    }
    return most;
}

/**
 * Where a band lies across the track, as parts of its thickness: its lane's row (the first
 * lane at the top of a level track, at the left of an upright one), or the whole of it
 * without a lane.
 * @param {any} lane - the band's `lane` (1 is the first)
 * @param {number} lanes - how many there are (`bandLanes`)
 * @returns {{ from: number, to: number, lane: number }} lane 0: the whole track
 */
export function bandAcross(lane, lanes) {
    const n = Math.floor(Number(lane));
    if (!(lanes > 0) || !Number.isFinite(n) || n < 1) return { from: 0, to: 1, lane: 0 };
    const at = Math.min(n, lanes);
    return { from: (at - 1) / lanes, to: at / lanes, lane: at };
}

