/**
 * ChartSeriesFetcher: loads and keeps chart series up to date.
 *
 * Per series kind:
 * - history:    HA `history/stream` subscription for the window (initial
 *               history plus live updates, no point cap); for a chart of latest
 *               values (`latestOnly`) from a minute before now, the newest kept
 * - statistics: HA `recorder/statistics_during_period`, refetched periodically
 * - datasource: an LCARdS DataSource buffer (processors, shared sources)
 *
 * Points are trimmed to the window, optionally bucketed (group_by), and
 * delivered to `onUpdate(seriesIndex, points)` at most once per throttle
 * interval. Reconnects resubscribe with a fresh window (same approach as HA's
 * own history stream helper).
 *
 * @module charts/chart-series-fetcher
 */

import { lcardsLog } from '../utils/lcards-logging.js';
import {
  historyStatesToPoints,
  historyNeedsAttributes,
  toNumericValue
} from '../core/data-sources/ha-history-utils.js';
import { computeSpan, parseDuration } from './chart-span.js';
import { groupBy } from './chart-group-by.js';
import { localeCalendar } from '../utils/ha-locale.js';

/** How often aligned/rolling windows are re-evaluated (and stale points dropped). */
const WINDOW_TICK_MS = 60_000;
/**
 * A latest-value series (pie, gauge ...: `latestOnly`) loads history from this long
 * before now, not from the window start: Home Assistant sends the state at that
 * moment, then every change, so the newest value is there without a day of rows.
 */
export const LATEST_LOOKBACK_MS = 60_000;
/** Points a latest-value series keeps (the newest number may sit behind a text state). */
const LATEST_KEEP = 10;
/** Statistics refetch interval by period. */
const STATISTICS_REFRESH_MS = { '5minute': 300_000, hour: 300_000, day: 3_600_000, week: 3_600_000, month: 3_600_000 };

/**
 * Keep points inside the window, plus the last point before it re-stamped at
 * the window start so lines begin at the left edge.
 * @param {Array<{t: number, v: any}>} points - Sorted
 * @param {number} start
 * @returns {Array<{t: number, v: any}>}
 */
export function trimToWindow(points, start) {
  let firstInside = points.findIndex(p => p.t >= start);
  if (firstInside === -1) firstInside = points.length;
  const kept = points.slice(firstInside);
  const carry = points[firstInside - 1];
  if (carry && (kept.length === 0 || kept[0].t > start)) {
    kept.unshift({ t: start, v: carry.v });
  }
  return kept;
}

/**
 * A state holds until it changes: the last point carried to `end` (now, or the
 * window's end if that is earlier), so a line reaches the right edge and a value
 * that has not changed in the window still draws (as Home Assistant's history
 * graph does).
 * @param {Array<{t: number, v: any}>} points - Sorted
 * @param {number} end
 * @returns {Array<{t: number, v: any}>}
 */
export function carryToEnd(points, end) {
  const last = points[points.length - 1];
  if (!last || last.t >= end) return points;
  return [...points, { t: end, v: last.v }];
}

/**
 * The points a series shows for a window: grouped into buckets when it has
 * group_by; otherwise trimmed to the window. State-like series (history, data
 * sources) keep a carry-in point at the window start so lines reach the left
 * edge, and their last value carried to now; statistics are per-period values,
 * so a carried period would show as an extra bar (and squeeze every column to a
 * hairline).
 * @param {Object} series - Normalised series
 * @param {Array<{t: number, v: any}>} raw - Sorted points
 * @param {{start: number, end: number}} span
 * @param {number} [now=Date.now()]
 * @returns {Array<{t: number, v: any}>}
 */
export function windowPoints(series, raw, span, now = Date.now()) {
  const inWindow = raw.filter(p => p.t <= span.end);
  // (a forecast's groups run to its last entry, not to now)
  if (series.group_by?.duration && !series.keepState) return groupBy(inWindow, series.group_by, span, series.kind === 'forecast' && inWindow.length ? inWindow[inWindow.length - 1].t + 1 : now);
  // a forecast drawn entry by entry (a timeline): the entry the window starts in is kept, from the window's start
  if (series.kind === 'forecast' && series.entries) return trimToWindow(inWindow, span.start);
  // per-period values (statistics) and a forecast's entries: nothing is carried
  if (series.kind === 'statistics' || series.kind === 'forecast') return inWindow.filter(p => p.t >= span.start);
  return carryToEnd(trimToWindow(inWindow, span.start), Math.min(now, span.end));
}

/** Between the parts of a forecast entry's text (forecastEntryText) */
export const ENTRY_SEPARATOR = '\u001f';

/**
 * A forecast entry as one text, for a timeline that draws a bar for each entry: its
 * temperature, its low (a daily entry) and its condition, joined by ENTRY_SEPARATOR.
 * null when it has none of them.
 * @param {any} entry - one entry of a weather entity's forecast
 * @returns {string | null}
 */
export function forecastEntryText(entry) {
  const figure = (/** @type {any} */ v) => (typeof v === 'number' && Number.isFinite(v) ? String(Math.round(v)) : '');
  const parts = [figure(entry?.temperature), figure(entry?.templow), typeof entry?.condition === 'string' ? entry.condition : ''];
  return parts.some((part) => part !== '') ? parts.join(ENTRY_SEPARATOR) : null;
}

export class ChartSeriesFetcher {
  /**
   * @param {Object} options
   * @param {() => any} options.getHass - Current hass object
   * @param {() => any} [options.getDataSourceManager]
   * @param {() => any} [options.getForecastService] - default: the core's
   * @param {() => any} [options.getPlaces] - the places service, when a series plots a place
   * @param {(index: number, points: Array<{t: number, v: any}>) => void} options.onUpdate
   * @param {string} [options.logId] - Card id for logs
   * @param {number} [options.throttleMs=1000]
   */
  constructor({ getHass, getDataSourceManager, getForecastService, getPlaces, onUpdate, logId = 'chart', throttleMs = 1000 }) {
    this._getHass = getHass;
    this._getDataSourceManager = getDataSourceManager ?? (() => null);
    this._getForecastService = getForecastService ?? (() => /** @type {any} */ (globalThis).window?.lcards?.core?.forecastService ?? null);
    this._getPlaces = getPlaces ?? (() => null);
    this._onUpdate = onUpdate;
    this._logId = logId;
    this._throttleMs = throttleMs;

    /** @type {Array<{series: any, raw: Array<{t:number,v:any}>, stop: (() => void)|null}>} */
    this._states = [];
    this._spanConfig = {};
    /** @type {{start: number, end: number, duration: number, live: boolean} | null} set by start() */
    this._span = null;
    this._dirty = new Set();
    this._flushTimer = null;
    this._lastFlush = 0;
    this._windowTimer = null;
    this._running = false;
  }

  /**
   * Start loading every series. Calling start again restarts from scratch.
   * @param {Array<Object>} seriesList - From normalizeChartSources()
   * @param {{graph_span?: string, span?: Object}} spanConfig
   */
  start(seriesList, spanConfig) {
    this.stop();
    this._running = true;
    this._spanConfig = spanConfig ?? {};
    this._span = this._computeSpan();
    this._states = seriesList.map(series => ({ series, raw: [], stop: null }));

    this._states.forEach((state, index) => this._startSeries(state, index));

    this._windowTimer = setInterval(() => this._onWindowTick(), WINDOW_TICK_MS);
  }

  /**
   * A new window for the same series (the chart's `graph_span` or `span` follows a span
   * control): every series loads again for it. Nothing happens when the window is the same.
   * @param {{graph_span?: string, span?: Object}} spanConfig
   * @returns {boolean} whether the series were started again
   */
  setSpan(spanConfig) {
    if (!this._running || JSON.stringify(spanConfig ?? {}) === JSON.stringify(this._spanConfig)) return false;
    this.start(this._states.map(s => s.series), spanConfig);
    return true;
  }

  /** Stop every subscription and timer. */
  stop() {
    this._running = false;
    for (const state of this._states) {
      try {
        state.stop?.();
      } catch (error) {
        lcardsLog.warn(`[ChartSeriesFetcher] ${this._logId}: error stopping series`, error);
      }
    }
    this._states = [];
    this._dirty.clear();
    clearTimeout(this._flushTimer ?? undefined);
    clearInterval(this._windowTimer ?? undefined);
    this._flushTimer = null;
    this._windowTimer = null;
  }

  /**
   * Recompute a rolling window now (a sync_group card moves its axis on the
   * minute, between data updates). Aligned windows wait for the tick, which
   * notices their rollover.
   */
  refreshSpan() {
    if (this._running && !this._spanConfig.span?.start && !this._spanConfig.span?.end) this._span = this._computeSpan();
  }

  /** @returns {{start: number, end: number, duration: number, live: boolean}|null} */
  get span() {
    return this._span;
  }

  // ── Window handling ────────────────────────────────────────────────────

  /**
   * The window now, aligned to Home Assistant's time zone and first weekday
   * (the user's profile settings), read from hass on every call.
   * @returns {{start: number, end: number, duration: number, live: boolean}}
   */
  _computeSpan() {
    return computeSpan(this._spanConfig, Date.now(), localeCalendar(this._getHass()));
  }

  _onWindowTick() {
    if (!this._running) return;
    const next = this._computeSpan();
    const realigned = this._spanConfig.span?.start || this._spanConfig.span?.end;
    if (realigned && next.start !== this._span?.start) {
      // An aligned window rolled over (e.g. midnight): reload everything.
      const seriesList = this._states.map(s => s.series);
      this.start(seriesList, this._spanConfig);
      return;
    }
    this._span = next;
    this._states.forEach((_, index) => this._dirty.add(index));
    this._scheduleFlush();
  }

  // ── Per-series loading ──────────────────────────────────────────────────

  _startSeries(state, index) {
    const { series } = state;
    try {
      if (series.place) {
        state.stop = this._startPlace(state, index);
      } else if (series.kind === 'datasource') {
        state.stop = this._startDataSource(state, index);
      } else if (series.kind === 'statistics') {
        state.stop = this._startStatistics(state, index);
      } else if (series.kind === 'forecast') {
        state.stop = this._startForecast(state, index);
      } else {
        state.stop = this._startHistory(state, index);
      }
    } catch (error) {
      lcardsLog.error(`[ChartSeriesFetcher] ${this._logId}: failed to start series ${index}`, error);
    }
  }

  /**
   * history/stream subscription with manual resubscribe on reconnect, so the
   * window start is recomputed rather than replayed stale.
   */
  _startHistory(state, index) {
    const connection = this._getHass()?.connection;
    const { series } = state;
    if (!connection || !series.entity) return null;

    const needsAttributes = historyNeedsAttributes(series);
    let unsub = null;
    let disposed = false;

    const subscribe = async () => {
      const span = this._span;
      if (!span) return; // stopped before the subscription ran
      // A latest-value series: from just before now (or the end of a past window)
      const start = series.latestOnly
        ? Math.max(span.start, (span.live ? Date.now() : span.end) - LATEST_LOOKBACK_MS)
        : span.start;
      const message = {
        type: 'history/stream',
        entity_ids: [series.entity],
        start_time: new Date(start).toISOString(),
        minimal_response: !needsAttributes,
        significant_changes_only: !needsAttributes,
        no_attributes: !needsAttributes
      };
      if (!span.live) message.end_time = new Date(span.end).toISOString();

      let fresh = true;
      const handle = await connection.subscribeMessage((msg) => {
        const rows = msg?.states?.[series.entity];
        if (!Array.isArray(rows)) {
          fresh = false;
          return;
        }
        const points = historyStatesToPoints(rows, series);
        if (fresh) {
          state.raw = points;
          fresh = false;
        } else if (points.length) {
          state.raw = state.raw.concat(points);
          if (points[0].t < state.raw[state.raw.length - points.length - 1]?.t) {
            state.raw.sort((a, b) => a.t - b.t);
          }
        }
        this._markDirty(index);
      }, message, { resubscribe: false });

      if (disposed) {
        handle().catch(() => undefined);
        return;
      }
      unsub = handle;
    };

    const onReady = () => {
      if (disposed) return;
      unsub = null;
      this._span = this._computeSpan();
      subscribe().catch(error =>
        lcardsLog.warn(`[ChartSeriesFetcher] ${this._logId}: history resubscribe failed`, error));
    };

    subscribe().catch(error =>
      lcardsLog.error(`[ChartSeriesFetcher] ${this._logId}: history subscribe failed for ${series.entity}`, error));
    connection.addEventListener('ready', onReady);

    return () => {
      disposed = true;
      // Removing a listener while the connection is dispatching 'ready' would
      // skip the next listener (see issue #381), so defer it.
      queueMicrotask(() => connection.removeEventListener('ready', onReady));
      unsub?.().catch(() => undefined);
    };
  }

  /** Long-term statistics, refetched on a timer. */
  _startStatistics(state, index) {
    const { series } = state;
    const { type, period } = series.statistics;
    const types = series.fetchMinMax ? ['min', 'max'] : [type];
    let timer = null;
    let stopped = false;

    const fetch = async () => {
      const connection = this._getHass()?.connection;
      if (!connection || stopped) return;
      const span = this._span;
      if (!span) return;
      try {
        const reply = await connection.sendMessagePromise({
          type: 'recorder/statistics_during_period',
          start_time: new Date(span.start).toISOString(),
          end_time: new Date(Math.min(span.end, Date.now())).toISOString(),
          statistic_ids: [series.entity],
          period,
          types
        });
        if (stopped) return;
        const rows = reply?.[series.entity] ?? [];
        state.raw = rows
          .map(row => {
            const t = typeof row.start === 'number' ? row.start : new Date(row.start).getTime();
            const v = series.fetchMinMax
              ? (Number.isFinite(row.min) && Number.isFinite(row.max) ? [row.min, row.max] : null)
              : toNumericValue(row[type]);
            return { t, v };
          })
          .filter(p => Number.isFinite(p.t) && p.v !== null);
        this._markDirty(index);
      } catch (error) {
        lcardsLog.warn(`[ChartSeriesFetcher] ${this._logId}: statistics fetch failed for ${series.entity}`, error);
      }
    };

    fetch();
    timer = setInterval(fetch, STATISTICS_REFRESH_MS[period] ?? 300_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }

  /**
   * A weather entity's forecast (ForecastService: one subscription per entity and
   * kind, shared): a point per entry, at the entry's time, of the field in `attribute`.
   */
  _startForecast(state, index) {
    const { series } = state;
    const service = this._getForecastService();
    if (!service || !series.entity) return null;
    const read = () => {
      const list = service.get(series.entity, series.forecast.type) ?? [];
      state.raw = list
        .map((/** @type {any} */ entry) => ({ t: Date.parse(entry?.datetime), v: series.entries ? forecastEntryText(entry) : toNumericValue(entry?.[series.attribute]) }))
        .filter((/** @type {any} */ p) => Number.isFinite(p.t) && p.v !== null)
        .sort((/** @type {any} */ a, /** @type {any} */ b) => a.t - b.t);
      this._markDirty(index);
    };
    const off = service.subscribe(series.entity, series.forecast.type, read);
    // a forecast another card already holds is there at once
    if (service.isLoaded(series.entity, series.forecast.type)) read();
    return off;
  }

  /**
   * A place's reading (PlacesService): what was recorded over the window, or its forecast,
   * each from every source the place links.
   */
  _startPlace(state, index) {
    const { series } = state;
    const places = this._getPlaces(), span = this._span;
    if (!places || !span) return null;
    const ahead = series.kind === 'forecast';
    const read = () => {
      if (ahead) {
        // (a timeline's entry is its figures and its sky: the source is the one that forecasts the temperature)
        const reading = series.entries ? 'temperature' : series.attribute;
        state.raw = places.forecast(series.place, reading, series.forecast.type, series.placeSource ?? null)
          .map((/** @type {any} */ entry) => ({ t: Date.parse(entry.datetime), v: series.entries ? forecastEntryText(entry) : toNumericValue(entry[reading]), source: entry.source }))
          .filter((/** @type {any} */ p) => Number.isFinite(p.t) && p.v !== null);
        // (forecast.record: what was recorded first, as one series)
        if (series.forecast.record) {
          const now = Date.now(), next = state.raw.findIndex((/** @type {any} */ p) => p.t > now);
          const past = places.recorded(series.place, reading, series.placeSource ?? null).map((/** @type {any} */ p) => ({ t: p.t, v: toNumericValue(p.v) })).filter((/** @type {any} */ p) => p.v !== null && p.t <= now);
          // (the value now holds until the first hour ahead)
          state.raw = [...past, ...(past.length ? [{ t: now, v: past[past.length - 1].v }] : []), ...(next < 0 ? [] : state.raw.slice(next))];
        }
      } else if (series.attribute === 'sun') {
        // (day and night there, ahead too: a timeline of the day)
        const at = this._span ?? span;
        state.raw = places.sun(series.place, at.start, at.end);
      } else {
        state.raw = places.recorded(series.place, series.attribute, series.placeSource ?? null)
          .map((/** @type {any} */ p) => ({ t: p.t, v: series.keepState ? String(p.v) : toNumericValue(p.v) }))
          .filter((/** @type {any} */ p) => p.v !== null);
      }
      this._markDirty(index);
    };
    const from = series.latestOnly ? Date.now() - LATEST_LOOKBACK_MS : span.start;
    const off = places.follow(series.place, read, { back: ahead && !series.forecast.record ? 0 : Math.max(0, (Date.now() - from) / 3_600_000) });
    // (what another card already loaded is there at once)
    read();
    return off;
  }

  /**
   * Put another series in a slot (a source whose entity comes from a console key
   * names another entity): its own subscription stops and the new one starts; the
   * other series keep theirs.
   * @param {number} index
   * @param {Object} series
   */
  replaceSeries(index, series) {
    const state = this._states[index];
    if (!this._running || !state) return;
    try { state.stop?.(); } catch (error) { lcardsLog.warn(`[ChartSeriesFetcher] ${this._logId}: error stopping series`, error); }
    this._states[index] = { series, raw: [], stop: null };
    this._startSeries(this._states[index], index);
    this._markDirty(index);
  }

  /** A named LCARdS DataSource (main buffer or a processor buffer). */
  _startDataSource(state, index) {
    const { series } = state;
    let unsubscribe = null;
    let retry = null;

    const attach = () => {
      const source = this._getDataSourceManager()?.getSource(series.datasource);
      if (!source) return false;
      const read = () => {
        const buffer = series.buffer ? source.getProcessorBuffer?.(series.buffer) : source.buffer;
        if (series.buffer && !buffer) {
          lcardsLog.warn(`[ChartSeriesFetcher] ${this._logId}: buffer '${series.buffer}' not found on '${series.datasource}'`);
        }
        state.raw = (buffer ?? source.buffer)?.getAll?.() ?? [];
        this._markDirty(index);
      };
      unsubscribe = source.subscribe(read);
      read();
      return true;
    };

    if (!attach()) {
      // The source may belong to a card that hasn't initialised yet.
      retry = setTimeout(() => {
        if (!attach()) {
          lcardsLog.warn(`[ChartSeriesFetcher] ${this._logId}: DataSource '${series.datasource}' not found`);
        }
      }, 2000);
    }

    return () => {
      clearTimeout(retry ?? undefined);
      if (typeof unsubscribe === 'function') unsubscribe();
      else unsubscribe?.unsubscribe?.();
    };
  }

  // ── Delivery ────────────────────────────────────────────────────────────

  _markDirty(index) {
    this._dirty.add(index);
    this._scheduleFlush();
  }

  _scheduleFlush() {
    if (this._flushTimer || !this._running) return;
    const wait = Math.max(0, this._throttleMs - (Date.now() - this._lastFlush));
    this._flushTimer = setTimeout(() => {
      this._flushTimer = null;
      this._flush();
    }, wait);
  }

  _flush() {
    if (!this._running) return;
    this._lastFlush = Date.now();
    // A rolling window ends now: recomputed here, a point that just arrived is
    // inside it (with the window from the last minute's tick it was past the
    // end and waited for the next tick). Aligned windows end in the future and
    // keep the tick, which notices their rollover.
    if (this._span?.live && !this._spanConfig?.span?.start && !this._spanConfig?.span?.end) {
      this._span = this._computeSpan();
    }
    const span = this._span;
    if (!span) return;
    for (const index of this._dirty) {
      const state = this._states[index];
      if (!state) continue;
      const { series } = state;
      // Drop history that has scrolled out of a rolling window.
      if (series.kind === 'history') {
        state.raw = trimToWindow(state.raw, span.start - (parseDuration(series.group_by?.duration) ?? 0));
        // A latest-value series draws the newest number: live changes don't pile up
        if (series.latestOnly && state.raw.length > LATEST_KEEP) state.raw = state.raw.slice(-LATEST_KEEP);
      }
      this._onUpdate(index, windowPoints(series, state.raw, span));
    }
    this._dirty.clear();
  }
}
