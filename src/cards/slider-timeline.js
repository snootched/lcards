/**
 * The slider as a timeline, the pure part: a scale whose values are hours from
 * now reads as days (`scale.labels.format: hours_from_now`) with its marks on the clock
 * (`clockTicks`), and a detent that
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
 * A timeline's value in words, for the badge on its handle: `NOW` at zero, else the moment
 * (`MON 28 04:00`, from `moment`) and how far from now it is (`+21 H`, `-3 H`).
 * @param {number} hours - hours from now
 * @param {(hours: number) => string} moment - the moment as text (console-tokens.js hoursFromNowText)
 * @returns {string}
 */
export function timelineBadgeText(hours, moment) {
    if (!Number.isFinite(hours)) return '';
    if (hours === 0) return 'NOW';
    const whole = Math.round(hours * 10) / 10;
    return `${moment(hours)} · ${whole > 0 ? '+' : '-'}${Math.abs(whole)} H`;
}

/**
 * The ticks of a level timeline (a scale in hours from now), placed on the clock and not counted
 * from the scale's low end: a mark at every midnight named with its weekday and day, marks at whole
 * hours of the day in between, and NOW at zero. So the ruler stays true while the range changes
 * (a span control) and while time passes, and a day on it is the calendar's day.
 *
 * `major` 24 or more: a major mark each midnight (48: every second one, counted from today's);
 * under 24: a major mark at every hour of the day that is a multiple of it (0, 3, 6, ...), the one
 * at midnight named as the day, the others as a time. `minor` marks fall on the hours of the day
 * that are multiples of it, where no major mark is.
 *
 * @param {number} min - hours from now @param {number} max - hours from now
 * @param {number} major - hours between major marks @param {number} minor - hours between minor marks (0: none)
 * @param {{ now?: number, utc?: boolean, hour12?: boolean }} [options] - utc: tests
 * @returns {{ majors: { value: number, label: string, kind: 'now' | 'day' | 'hour' }[], minors: number[] }} values in hours from now, ascending
 */
export function clockTicks(min, max, major, minor, { now = Date.now(), utc = false, hour12 = false } = {}) {
    /** @type {{ value: number, label: string, kind: 'now' | 'day' | 'hour' }[]} */
    const majors = [];
    /** @type {number[]} */
    const minors = [];
    if (!Number.isFinite(min) || !Number.isFinite(max) || !(max > min) || !(major > 0)) return { majors, minors };
    const HOUR = 3600000;
    const from = now + min * HOUR, to = now + max * HOUR;
    const everyDays = major >= 24 ? Math.max(1, Math.round(major / 24)) : 1;
    const hourStep = major < 24 ? Math.max(1, Math.round(major)) : 0;
    const minorStep = minor > 0 ? Math.max(1, Math.round(minor)) : 0;
    const midnight = (/** @type {Date} */ d) => { if (utc) d.setUTCHours(0, 0, 0, 0); else d.setHours(0, 0, 0, 0); return d; };
    const today = midnight(new Date(now)).getTime();
    const time = (/** @type {number} */ h) => (hour12 ? `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}` : `${String(h).padStart(2, '0')}:00`);
    // each calendar day the range touches (by date, so a day of 23 or 25 hours keeps its midnight)
    const day = midnight(new Date(from));
    for (let guard = 0; day.getTime() <= to && guard < 800; guard++) {
        const start = day.getTime();
        const dayIndex = Math.round((start - today) / (24 * HOUR));
        for (let h = 0; h < 24; h++) {
            const at = new Date(start);
            if (utc) at.setUTCHours(h); else at.setHours(h);
            const t = at.getTime();
            // (an hour a clock change skips lands on the next one: once is enough)
            if ((utc ? at.getUTCHours() : at.getHours()) !== h) continue;
            if (t < from || t > to) continue;
            const value = Math.round(((t - now) / HOUR) * 1000) / 1000;
            const isMajor = h === 0 ? (hourStep > 0 || dayIndex % everyDays === 0) : (hourStep > 0 && h % hourStep === 0);
            if (isMajor) majors.push({ value, label: h === 0 ? hoursFromNowLabel(value + 0.001, now, utc) : time(h), kind: h === 0 ? 'day' : 'hour' });
            else if (minorStep && h % minorStep === 0) minors.push(value);
        }
        if (utc) day.setUTCDate(day.getUTCDate() + 1); else day.setDate(day.getDate() + 1);
    }
    if (min <= 0 && max >= 0) {
        // NOW takes the place of a mark that falls on it (on the hour, at midnight)
        const onNow = (/** @type {number} */ v) => Math.abs(v) < 0.01;
        const kept = majors.filter((m) => !onNow(m.value));
        kept.push({ value: 0, label: 'NOW', kind: 'now' });
        kept.sort((a, b) => a.value - b.value);
        return { majors: kept, minors: minors.filter((v) => !onNow(v)) };
    }
    return { majors, minors };
}

/** The calendar day a time falls on, as a key @param {number} t - ms @param {boolean} [utc] - tests */
export function dayKey(t, utc = false) {
    const d = new Date(t);
    return utc ? `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}` : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * A daily forecast as the day names of a timeline carry it (`scale.labels.forecast`): for each calendar day its
 * sky, and its high and low in words (`6° -2°`; `LOW -2°` in the evening, when a service has no high left for today).
 * @param {any[] | null | undefined} entries - a weather entity's daily forecast
 * @param {(value: number) => string} [write] - a number in the viewer's format @param {boolean} [utc] - tests
 * @returns {Map<string, { sky: string, text: string }>} by `dayKey`
 */
export function dayForecasts(entries, write = String, utc = false) {
    /** @type {Map<string, { sky: string, text: string }>} */
    const days = new Map();
    for (const entry of Array.isArray(entries) ? entries : []) {
        const t = Date.parse(entry?.datetime), key = dayKey(t, utc);
        if (!Number.isFinite(t) || days.has(key)) continue;
        const degrees = (/** @type {any} */ v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? '' : `${write(Math.round(Number(v)) || 0)}°`);
        const high = degrees(entry.temperature), low = degrees(entry.templow);
        const text = high && low ? `${high} ${low}` : high || (low ? `LOW ${low}` : '');
        if (text || entry.condition) days.set(key, { sky: String(entry.condition ?? ''), text });
    }
    return days;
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


/**
 * Where a band lies across a track of `thickness` px: `bandAcross` in px, or, when the lanes have
 * a set height (`style.gauge.lanes.height`), thin rows of that height from `offset` on, `gap`
 * apart, so a track holds many named lanes and its marks stay clear of them.
 * @param {any} lane - the band's `lane` (1 is the first)
 * @param {number} lanes - how many there are (`bandLanes`)
 * @param {number} thickness - the track's size across, px
 * @param {{ height?: any, gap?: any, offset?: any }} [rows] - `style.gauge.lanes`
 * @param {number} [offsetDefault] - where the first lane starts when `rows.offset` is not set, px
 * @returns {{ from: number, size: number, lane: number }} px across the track
 */
export function laneBox(lane, lanes, thickness, rows = {}, offsetDefault = 0) {
    const across = bandAcross(lane, lanes);
    const height = Number(rows?.height);
    if (!across.lane || !Number.isFinite(height) || height <= 0) {
        // rows that share the track, 1 px apart
        const gap = across.lane > 1 ? 1 : 0;
        return { from: thickness * across.from + gap, size: Math.max(0, thickness * (across.to - across.from) - gap), lane: across.lane };
    }
    const gap = Number.isFinite(Number(rows?.gap)) ? Math.max(0, Number(rows.gap)) : 2;
    const offset = Number.isFinite(Number(rows?.offset)) ? Number(rows.offset) : offsetDefault;
    return { from: offset + (across.lane - 1) * (height + gap), size: height, lane: across.lane };
}
