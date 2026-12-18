/**
 * @fileoverview History for a data source: the points a DataSource preloads at
 * startup, fetched the same way for the editor's processor preview.
 *
 * Order: state history over the websocket (every recorded change, up to now; with
 * attributes when the source tracks one), else hourly long-term statistics when
 * that has no points (e.g. older than the recorder keeps; entity state only), and
 * the REST API when the websocket request fails.
 *
 * A data source keeps at most its buffer's capacity (RollingBuffer, 1000 at most),
 * so its preload passes `maxPoints`: history is then fetched backwards from now in
 * chunks until that many points are in or the span is covered. A sensor that
 * changes every second fetched 21,600 rows for the default 6 h (604,800 for 168 h)
 * to keep 600. Processors that use every point since the start (a duration, or
 * statistics over the session) still get the whole span.
 *
 * @module core/data-sources/history-fetch
 */

import { lcardsLog } from '../../utils/lcards-logging.js';
import { historyNeedsAttributes, historyStatesToPoints } from './ha-history-utils.js';
import { COALESCE_SPACING_MS } from './RollingBuffer.js';

/** Default and allowed preload span, in hours. */
export const HISTORY_DEFAULT_HOURS = 6;
const MIN_HOURS = 1;
const MAX_HOURS = 168;
/** The first chunk of a backwards fetch, in ms. */
const FIRST_CHUNK_MS = 3_600_000;
/** Margin on the next chunk's estimated length (changes are rarely even). */
const CHUNK_MARGIN = 1.25;

/**
 * Hours of history a data source preloads (`history.hours`, else `history.days`,
 * default 6, clamped to 1-168), and whether preloading is on (`history.enabled`,
 * or its older spelling `history.preload`; on unless set to false).
 * @param {Object} cfg - Data source config
 * @returns {{enabled: boolean, hours: number}}
 */
export function historySettings(cfg = {}) {
  const history = cfg.history || {};
  const enabled = history.enabled !== false && history.preload !== false;
  const requested = history.hours ?? (history.days ? history.days * 24 : HISTORY_DEFAULT_HOURS);
  const hours = Math.max(MIN_HOURS, Math.min(MAX_HOURS, Number(requested) || HISTORY_DEFAULT_HOURS));
  return { enabled, hours };
}

/**
 * The value a long-term statistics row stands for.
 * @param {Object} stat - Row from recorder/statistics_during_period
 * @returns {number|null}
 */
export function statisticValue(stat) {
  for (const key of ['mean', 'state', 'sum', 'max', 'min']) {
    if (Number.isFinite(stat?.[key])) return stat[key];
  }
  return null;
}

/**
 * Whether a data source's processors use every point since the start of its
 * history, not only the newest ones its buffers keep: a duration (when its
 * condition began) and statistics over the session (the default window).
 * @param {Object} cfg - Data source config (`processing`)
 * @returns {boolean}
 */
export function historyNeedsFullSpan(cfg = {}) {
  const processors = cfg?.processing && typeof cfg.processing === 'object' ? Object.values(cfg.processing) : [];
  return processors.some(p => p?.type === 'duration' || (p?.type === 'statistics' && (p.window ?? 'session') === 'session'));
}

/**
 * Indexes of the points a RollingBuffer keeps when they are pushed at once: a point
 * closer than COALESCE_SPACING_MS to the last kept one merges into it.
 * @param {Array<{t: number}>} points - Sorted
 * @returns {number[]}
 */
function keptIndexes(points) {
  /** @type {number[]} */
  const kept = [];
  let last = -Infinity;
  points.forEach((p, i) => {
    if (p.t - last >= COALESCE_SPACING_MS) {
      kept.push(i);
      last = p.t;
    }
  });
  return kept;
}

/**
 * State history fetched backwards from `end` in chunks, until `maxPoints` points
 * are in or `start` is reached. The first chunk is an hour; each next one is long
 * enough, at the rate seen so far, to fill the rest (the rest of the span when
 * nothing changed). Only the chunk that reaches `start` asks for the state at that
 * time, so a value that never changed still gives a point, as a single request did.
 * After an empty chunk the next at least doubles, so a quiet stretch takes a few requests.
 * Entity state only: attribute rows lean on the attributes of the rows before them.
 * @param {any} connection
 * @param {Object} cfg
 * @param {number} start - Span start (epoch ms)
 * @param {number} end - Span end (epoch ms)
 * @param {number} maxPoints
 * @returns {Promise<{points: Array<{t: number, v: number}>, fetched: number, requests: number}>}
 */
async function fetchBackwards(connection, cfg, start, end, maxPoints) {
  /** @type {Array<Array<{t: number, v: number}>>} newest chunk last */
  const chunks = [];
  let total = 0;
  let fetched = 0;
  let requests = 0;
  let chunkEnd = end;
  let length = FIRST_CHUNK_MS;
  while (chunkEnd > start) {
    const chunkStart = Math.max(start, chunkEnd - length);
    const reply = await connection.sendMessagePromise({
      type: 'history/history_during_period',
      start_time: new Date(chunkStart).toISOString(),
      end_time: new Date(chunkEnd).toISOString(),
      entity_ids: [cfg.entity],
      minimal_response: true,
      no_attributes: true,
      include_start_time_state: chunkStart === start
    });
    requests++;
    const states = reply?.[cfg.entity];
    if (Array.isArray(states)) fetched += states.length;
    const points = Array.isArray(states) ? historyStatesToPoints(states, cfg) : [];
    chunks.unshift(points);
    // Counted as the buffer keeps them: a burst within a second is one point
    total = keptIndexes(mergeChunks(chunks)).length;
    if (total >= maxPoints) break;
    const rate = total / (end - chunkStart);
    // After an empty chunk at least double, so a quiet stretch costs a few requests,
    // not one per chunk; a busy one keeps the estimate, which does not overshoot
    const grow = points.length ? length : length * 2;
    length = rate > 0 ? Math.max(grow, ((maxPoints - total) / rate) * CHUNK_MARGIN) : Infinity;
    chunkEnd = chunkStart;
  }
  const points = mergeChunks(chunks);
  // The newest maxPoints the buffer keeps, from a kept point on (so the merging
  // after it is the same)
  const kept = keptIndexes(points);
  const from = kept.length > maxPoints ? kept[kept.length - maxPoints] : 0;
  return { points: from ? points.slice(from) : points, fetched, requests };
}

/**
 * Chunks (oldest first) as one sorted list; a change exactly on a chunk boundary
 * can come back in both chunks.
 * @param {Array<Array<{t: number, v: number}>>} chunks
 * @returns {Array<{t: number, v: number}>}
 */
function mergeChunks(chunks) {
  /** @type {Array<{t: number, v: number}>} */
  const points = [];
  for (const chunk of chunks) {
    for (const p of chunk) {
      if (points.length && p.t <= points[points.length - 1].t) continue;
      points.push(p);
    }
  }
  return points;
}

/**
 * Fetch a data source's history.
 *
 * @param {Object} hass - Home Assistant object (needs `connection`)
 * @param {Object} cfg - Data source config (`entity`, `attribute`, `enum_mapping`, `history`, `processing`)
 * @param {Object} [options]
 * @param {number} [options.hours] - Span to fetch (default: historySettings(cfg).hours)
 * @param {number} [options.now] - End of the span (epoch ms)
 * @param {number} [options.maxPoints] - The most points the caller keeps: state history
 *   is then fetched backwards from now until it has them (entity state only, and not
 *   for processors that need the whole span). Unset: the whole span in one request.
 * @returns {Promise<{points: Array<{t: number, v: number}>, method: 'statistics'|'history'|'rest'|'none', fetched: number, requests: number}>}
 *   `fetched`: state history rows received; `requests`: websocket requests sent
 */
export async function fetchDataSourceHistory(hass, cfg, { hours = historySettings(cfg).hours, now = Date.now(), maxPoints } = {}) {
  if (!hass?.connection || !cfg?.entity) return { points: [], method: 'none', fetched: 0, requests: 0 };
  const endTime = new Date(now);
  const startTime = new Date(now - hours * 3_600_000);
  const needsAttributes = historyNeedsAttributes(cfg);
  let fetched = 0;
  let requests = 0;

  // State history: full resolution up to now. Attributes are only sent when the
  // series needs one; minimal responses drop them from most rows.
  let websocketFailed = false;
  try {
    if (Number.isFinite(maxPoints) && /** @type {number} */ (maxPoints) > 0 && !needsAttributes && !historyNeedsFullSpan(cfg)) {
      const recent = await fetchBackwards(hass.connection, cfg, startTime.getTime(), now, /** @type {number} */ (maxPoints));
      fetched = recent.fetched;
      requests = recent.requests;
      if (recent.points.length) return { points: recent.points, method: 'history', fetched, requests };
    } else {
      requests++;
      const historyData = await hass.connection.sendMessagePromise({
        type: 'history/history_during_period',
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        entity_ids: [cfg.entity],
        minimal_response: !needsAttributes,
        no_attributes: !needsAttributes
      });
      // Reply shape: { [entity_id]: [{ s, a?, lc?, lu }, ...] }
      const states = historyData?.[cfg.entity];
      if (Array.isArray(states)) fetched = states.length;
      const points = Array.isArray(states) ? historyStatesToPoints(states, cfg) : [];
      if (points.length) return { points, method: 'history', fetched, requests };
    }
  } catch (error) {
    websocketFailed = true;
    lcardsLog.warn('[history-fetch] Websocket state history failed:', error.message);
  }

  // No state history (purged, or not recorded): hourly long-term statistics. They
  // only cover the entity state.
  if (!needsAttributes && !websocketFailed) {
    try {
      requests++;
      const statisticsData = await hass.connection.sendMessagePromise({
        type: 'recorder/statistics_during_period',
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        statistic_ids: [cfg.entity],
        period: 'hour'
      });
      const rows = statisticsData?.[cfg.entity];
      if (Array.isArray(rows) && rows.length) {
        const points = /** @type {Array<{t: number, v: number}>} null values filtered out */ (rows
          .map(stat => ({ t: new Date(stat.start).getTime(), v: statisticValue(stat) }))
          .filter(p => p.v !== null && Number.isFinite(p.t)));
        return { points, method: 'statistics', fetched, requests };
      }
    } catch (error) {
      lcardsLog.warn('[history-fetch] Statistics failed:', error.message);
    }
    return { points: [], method: 'history', fetched, requests };
  }

  if (!websocketFailed) return { points: [], method: 'history', fetched, requests };

  // The websocket request failed: try the REST API.
  try {
    const lean = needsAttributes ? '' : '&minimal_response&no_attributes';
    const url = `/api/history/period/${startTime.toISOString()}?filter_entity_id=${cfg.entity}${lean}&end_time=${encodeURIComponent(endTime.toISOString())}`;
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${hass.auth?.accessToken}`, 'Content-Type': 'application/json' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    // REST reply shape: [[{ state, attributes?, last_changed, last_updated }, ...]]
    const historyData = await response.json();
    const rows = Array.isArray(historyData?.[0]) ? historyData[0] : [];
    return { points: historyStatesToPoints(rows, cfg), method: 'rest', fetched: rows.length, requests };
  } catch (error) {
    lcardsLog.error('[history-fetch] REST history fallback also failed:', error);
    return { points: [], method: 'none', fetched, requests };
  }
}

/**
 * A data source config with history preload switched on or off and/or a span set,
 * written the current way: off is `history: { enabled: false }`, on drops the
 * flags (on is the default), the older `preload` and `days` keys go, and a
 * default-only `history` is removed altogether.
 * @param {Object} cfg - Data source config
 * @param {{enabled?: boolean, hours?: number}} change
 * @returns {Object} New config
 */
export function withHistorySettings(cfg = {}, { enabled, hours } = {}) {
  const current = historySettings(cfg);
  const { preload, days, enabled: _e, hours: _h, ...rest } = cfg.history || {};
  const on = enabled ?? current.enabled;
  const span = hours ?? (cfg.history?.hours ?? (days ? current.hours : undefined));
  const history = { ...rest };
  if (!on) history.enabled = false;
  if (span !== undefined && span !== HISTORY_DEFAULT_HOURS) history.hours = Math.max(MIN_HOURS, Math.min(MAX_HOURS, Number(span) || HISTORY_DEFAULT_HOURS));
  const next = { ...cfg };
  if (Object.keys(history).length) next.history = history;
  else delete next.history;
  return next;
}
