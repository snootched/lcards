/**
 * Catalogue layers, the pure part: which frame a layer shows for a time, and
 * what its source tag says. No three.js, no DOM, no service.
 *
 * A catalogue layer (`layer: clouds`) gets its pictures from the integration's
 * weather layer endpoint. The card never guesses a time: it picks from the
 * layer's frame list (what the cache holds), and asks for a time the cache
 * lacks only when the source offers it.
 *
 * Tests: tests/core/astro-layer-frames.test.js.
 *
 * @module core/astrometrics/layers/frames
 */

/** How long a new choice of frame must rest before it is loaded (a timeline drag loads only where it stops), ms */
export const PICK_REST = 250;
/** A frame the integration was asked to fetch is asked for again after this long without arriving, ms */
export const REASK_AFTER = 15000;
/** A frame that a newer model run replaces is asked for (or loaded) again after this long without arriving, ms */
export const RENEW_AFTER = 300000;
/** Frames a layer keeps as textures beside the one it shows */
export const SPARE_FRAMES = 1;
/** A scene date that moves faster than this is being played or dragged: date ms per wall ms (a minute a second) */
export const MOVING_RATE = 60;
/** While the date moves, the frame it reaches within this long is made ready ahead, wall ms */
export const LOOK_AHEAD = 2500;
/** Frames a layer keeps as textures beside the one it shows while the date moves (the page's budget takes them back first) */
export const PLAY_SPARES = 4;

/**
 * Seconds in an ISO 8601 duration (weeks, days, hours, minutes, seconds), or null.
 * @param {any} text
 * @returns {number | null}
 */
export function isoDuration(text) {
  const m = typeof text === 'string' ? /^P(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(text) : null;
  if (!m || text === 'P' || text === 'PT') return null;
  const [w, d, h, mi, s] = m.slice(1).map((x) => (x ? Number(x) : 0));
  return /** @type {number} */ (w) * 604800 + /** @type {number} */ (d) * 86400 + /** @type {number} */ (h) * 3600 + /** @type {number} */ (mi) * 60 + /** @type {number} */ (s);
}

/** @param {number} ms @returns {string} `2026-12-23T12:00:00Z` */
export const isoTime = (ms) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace('.000Z', 'Z');

/**
 * A layer's `time` as the layer set reads it: the scene clock, always the newest, or a fixed time.
 * @param {any} value - `clock` (default), `latest`, or an ISO time
 * @returns {'clock' | 'latest' | number} a fixed time in ms
 */
export function layerTime(value) {
  if (value === 'latest') return 'latest';
  if (typeof value === 'string' && value !== 'clock') {
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
  }
  return 'clock';
}

/**
 * @typedef {Object} FramePick
 * @property {'ok' | 'loading' | 'nodata'} state
 * @property {string | null} key - the frame to show (its time, as the frame list writes it)
 * @property {string | null} ask - what to ask the endpoint for: the frame's exact time, `latest`,
 *   or a time the cache lacks and the source offers
 */

/**
 * The frame for a time, from the layer's frame list.
 * - `latest`: the newest frame.
 * - a time: the newest frame at or before it and within the layer's `max_gap`.
 * - a time after the source's newest frame, up to the present: that newest frame. A source
 *   that runs hours behind has nothing nearer to now, and the tag says how old it is.
 * - nothing cached there, but inside what the source offers: ask for that time
 *   (the endpoint fetches it and answers when it has it).
 * - otherwise the layer has no data for that time.
 * @param {{ frames?: any[], offered?: { from?: string | null, to?: string | null } } | null} list - null: not read yet
 * @param {any} time - the feed's `time` from the catalogue (mode, step, max_gap)
 * @param {'latest' | number} want - ms
 * @param {number} [now] - the present, ms
 * @returns {FramePick}
 */
export function pickFrame(list, time, want, now = Date.now()) {
  if (!list) return { state: 'loading', key: null, ask: null };
  const frames = (list.frames ?? []).filter((f) => f && !f.empty && typeof f.time === 'string')
    .map((f) => ({ key: f.time, at: Date.parse(f.time) })).filter((f) => Number.isFinite(f.at)).sort((a, b) => a.at - b.at);
  const newest = frames[frames.length - 1];
  if (want === 'latest') {
    return newest ? { state: 'ok', key: newest.key, ask: newest.key } : { state: 'loading', key: null, ask: 'latest' };
  }
  // nothing fetched yet (the layer has just come into use): its first frame is on the way
  if (!newest) return { state: 'loading', key: null, ask: 'latest' };
  const mode = time?.mode ?? 'dated';
  // a newest-only source has no gap limit: its last picture stands until the next one
  const gap = mode === 'latest' ? null : isoDuration(time?.max_gap) ?? isoDuration(time?.step);
  let best = null;
  for (const f of frames) { if (f.at <= want) best = f; else break; }
  if (best && (gap === null || want - best.at <= gap * 1000)) return { state: 'ok', key: best.key, ask: best.key };
  // past the newest frame an observed source has, and not in the future: the newest there is
  if (best && best === newest && mode !== 'forecast' && want <= now + (gap ?? 0) * 1000) return { state: 'ok', key: best.key, ask: best.key };
  const from = Date.parse(list.offered?.from ?? '');
  const to = Date.parse(list.offered?.to ?? '');
  if (Number.isFinite(from) && Number.isFinite(to) && want >= from && want <= to + (gap ?? 0) * 1000) {
    // asked for by the layer's step, not to the second: the scene date runs on, and each new
    // time would be a new request (the endpoint serves the frame at or before the time asked)
    const step = (isoDuration(time?.step) ?? 0) * 1000;
    return { state: 'loading', key: null, ask: isoTime(step > 0 ? Math.max(from, Math.floor(want / step) * step) : want) };
  }
  return { state: 'nodata', key: null, ask: null };
}

/**
 * Where a moving date next changes the layer's frame: the time to pick for, so the frame can be
 * made ready before the date gets there. Forwards that is the next cached frame, or the end of
 * the shown frame's `max_gap` (where the next one is asked for); backwards, just before the
 * shown frame. null when the date does not get there within LOOK_AHEAD, or no frame is shown.
 * @param {{ frames?: any[] } | null} list @param {any} time - the feed's `time`
 * @param {number} want - the scene date, ms @param {number} rate - date ms per wall ms
 * @returns {number | null}
 */
export function aheadWant(list, time, want, rate) {
  if (!list || !(Math.abs(rate) > MOVING_RATE) || time?.mode === 'latest') return null;
  const at = (list.frames ?? []).filter((f) => f && !f.empty && typeof f.time === 'string').map((f) => Date.parse(f.time)).filter(Number.isFinite).sort((a, b) => a - b);
  let best = null;
  let after = null;
  for (const t of at) { if (t <= want) best = t; else { after = t; break; } }
  const gap = (isoDuration(time?.max_gap) ?? isoDuration(time?.step) ?? 0) * 1000;
  let next;
  if (rate > 0) {
    // (before any cached frame, or past the shown one's reach: the pick for now is already asking)
    if (best === null || (gap && want - best > gap)) return null;
    const end = gap ? best + gap + 1 : null;
    next = after !== null && (end === null || after <= end) ? after : end;
  } else next = best === null ? null : best - 1;
  if (next === null) return null;
  return Math.abs(next - want) <= Math.abs(rate) * LOOK_AHEAD ? next : null;
}

/**
 * What a shown frame needs when the integration holds a newer picture for the same time. A
 * forecast hour keeps its time from run to run, and a day's picture is received again while the
 * day fills in, so the pick alone never notices.
 * - `load`: the frame list holds this time from another run than the picture shown, or received
 *   at another moment (`fetched`).
 * - `ask`: the hour is ahead of now and other hours come from a newer run, so this one is out
 *   of date. The integration is asked for it, and the old picture stands until it is there.
 * @param {{ frames?: any[] } | null} list
 * @param {string} key - the shown frame's time @param {string | null | undefined} shownRun - the run it was loaded from
 * @param {number} [now] - the present, ms
 * @param {string | null} [shownFetched] - when the picture shown was received
 * @returns {'load' | 'ask' | null}
 */
export function renewal(list, key, shownRun, now = Date.now(), shownFetched = null) {
  const frames = list?.frames ?? [];
  const frame = frames.find((f) => f?.time === key);
  // (received again: to the second, as both the list and the picture's header give it)
  if (frame?.fetched && shownFetched && Date.parse(frame.fetched) > Date.parse(shownFetched)) return 'load';
  if (!frame?.run || !shownRun) return null;
  if (frame.run !== shownRun) return 'load';
  if (!(Date.parse(key) > now)) return null;
  const run = Date.parse(frame.run);
  return frames.some((f) => Date.parse(f?.run ?? '') > run) ? 'ask' : null;
}

/**
 * The forecast hour nearer to a time than the frame shown, when the cache lacks it and the source
 * offers it. A forecast has a picture for every step; the pick takes one up to `max_gap` old so that
 * something shows at once, and that one stands until the nearer hour has arrived.
 * @param {{ frames?: any[], offered?: { from?: string | null, to?: string | null } } | null} list
 * @param {any} time - the feed's `time` @param {number} want - ms @param {string} key - the shown frame's time
 * @returns {string | null} the hour to ask the integration for
 */
export function nearerHour(list, time, want, key) {
  const step = (isoDuration(time?.step) ?? 0) * 1000;
  if (time?.mode !== 'forecast' || !(step > 0) || !(want - Date.parse(key) >= step)) return null;
  const from = Date.parse(list?.offered?.from ?? ''), to = Date.parse(list?.offered?.to ?? '');
  const at = Math.min(Math.floor(want / step) * step, to);
  if (!(at >= from) || !(at > Date.parse(key))) return null;
  // (an hour that came back empty is in the list as well: it is not asked for again)
  return (list?.frames ?? []).some((f) => Date.parse(f?.time ?? '') === at) ? null : isoTime(at);
}

/**
 * Whether a frame reads as stale at a time: older than twice the layer's step plus its delay.
 * @param {any} time - the feed's `time`
 * @param {string | null | undefined} dataTime @param {number} at - ms
 */
export function isStale(time, dataTime, at) {
  const t = Date.parse(dataTime ?? '');
  const step = isoDuration(time?.step);
  if (!Number.isFinite(t) || step === null) return false;
  return at - t > (2 * step + (isoDuration(time?.lag) ?? 0)) * 1000;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const two = (/** @type {number} */ n) => String(n).padStart(2, '0');

/**
 * A time as a source tag writes it, in the viewer's time zone: `23 DEC 14:30`.
 * @param {string | null | undefined} iso @param {boolean} [utc] - tests
 */
export function tagTime(iso, utc = false) {
  const d = new Date(iso ?? '');
  if (!Number.isFinite(d.getTime())) return '';
  return utc
    ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`
    : `${d.getDate()} ${MONTHS[d.getMonth()]} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** A model run as a tag writes it, in UTC as forecasters name runs: `24 DEC 00Z` @param {string | null | undefined} iso */
export function tagRun(iso) {
  const d = new Date(iso ?? '');
  return Number.isFinite(d.getTime()) ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${two(d.getUTCHours())}Z` : '';
}

/**
 * @typedef {Object} LayerTag
 * @property {string} id - the layer's id on its sphere
 * @property {string} layer - the catalogue id
 * @property {string} name @property {string} credit - the source's short credit line
 * @property {'ok' | 'loading' | 'nodata' | 'held' | 'noservice' | 'off' | 'failing'} state - failing: a layer or an area feed whose last fetch failed (what it shows is the last it received); held: no data for the scene's date, the last picture stays, grey
 * @property {string | null} dataTime @property {string | null} basis @property {string | null} run
 * @property {boolean} stale
 * @property {any} source - the source's catalogue entry (the credits panel)
 * @property {string} [kind] - `field` or `overlay`
 * @property {string} [unit] - a field's unit
 * @property {boolean} [legend] - the layer has a legend picture
 * @property {string} [status] - what the tag says about its data (`tagStatus`): the card writes it to a console key
 * @property {boolean} [first] - it leads the tags, so a short list never leaves it out (a map's credit)
 */

/**
 * What a tag says about its layer's data: the time of it, and its state when that is not plain.
 * `23 DEC 14:30`, `23 DEC 12:00 · HELD`, `LOADING`
 * @param {LayerTag} tag @param {boolean} [utc] - tests
 * @returns {string}
 */
export function tagStatus(tag, utc = false) {
  const parts = [];
  if (tag.dataTime && tag.state !== 'noservice' && tag.state !== 'off') {
    parts.push(`${tag.basis === 'fetched' ? 'RECEIVED ' : ''}${tagTime(tag.dataTime, utc)}`);
    if (tag.run) parts.push(`RUN ${tagRun(tag.run)}`);
  }
  if (tag.state === 'noservice') parts.push('NO SERVICE');
  else if (tag.state === 'off') parts.push('NOT ENABLED');
  else if (tag.state === 'nodata') parts.push('NO DATA');
  // (no data for the scene's date: the picture on show is the last there was, from the time in the line)
  else if (tag.state === 'held') parts.push('HELD');
  else if (tag.state === 'loading') parts.push('LOADING');
  else if (tag.state === 'failing') parts.push('UPDATE FAILED');
  else if (tag.stale) parts.push('STALE');
  return parts.join(' · ').toUpperCase();
}

/**
 * One source tag line: the credit line, the layer's name, the time of its data and its state.
 * `NASA GIBS · PRECIPITATION RATE · 23 DEC 14:30`
 * @param {LayerTag} tag @param {boolean} [utc] - tests
 * @returns {string}
 */
export function tagLine(tag, utc = false) {
  return [tag.credit, tag.name, tagStatus(tag, utc)].filter(Boolean).join(' · ').toUpperCase();
}
