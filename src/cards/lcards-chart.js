/**
 * LCARdS Chart Card
 *
 * Data visualization with Apache ECharts (loaded lazily on first render, in
 * chunks per chart family: src/charts/echarts/loader.js).
 *
 * Series (`sources[]`) load through ChartSeriesFetcher:
 * - `{ entity }`: Home Assistant history for the time window, plus live updates
 * - `{ entity, statistics: { type, period } }`: long-term statistics
 * - `{ datasource, buffer }`: an LCARdS DataSource (processors, shared sources)
 * Any series can be bucketed with `group_by` (incl. minmax/box/ohlc for
 * rangeArea/boxPlot/candlestick). Legacy configs (source, series_N
 * data_sources, series_names, ...) are migrated in memory by
 * migrateChartConfig(); the editor persists the migration on save.
 *
 * @example
 * ```yaml
 * type: custom:lcards-chart
 * chart_type: line
 * graph_span: 24h
 * sources:
 *   - entity: sensor.temperature
 *     name: Temperature
 *   - datasource: temp
 *     buffer: smoothed
 * data_sources:
 *   temp:
 *     entity: sensor.temperature
 *     processing:
 *       smoothed:
 *         type: smooth
 *         method: moving_average
 *         window: 5
 * ```
 */

import { html, css } from 'lit';
import { uixThemeOptOut } from '../utils/uix-theme.js';
import { LCARdSCard } from '../base/LCARdSCard.js';
import { lcardsLog } from '../utils/lcards-logging.js';
import { loadChunk } from '../utils/update-notice.js';
import { chartTypeOf, chartVariantOf, splitAllowed, splitCells, chartStyleDefaults, CHART_CARD_DEFAULTS, SYNC_WINDOW_STEP_MS, CHART_TYPE_VARIANTS } from '../charts/chart-types.js';
import { bundleUrl } from '../utils/bundle-url.js';
import { resolveAssetFileUrl } from '../utils/asset-file-url.js';
import { ChartHost } from '../charts/echarts/chart-host.js';
import { prefersReducedMotion } from '../utils/reduced-motion.js';
import { ChartSeriesFetcher } from '../charts/chart-series-fetcher.js';
import { normalizeChartSources, normalizeStateBands, placeBands, nightBands, arrayChartProblem, chartVariantProblem, unrecordedAttributeProblem, resolveSourceKeys, compareSources, sourceEntityKeys, sourceVisibleKeys, sourceColorKeys, followedColor, readsPlace } from '../charts/chart-sources.js';
import { resolveWhen, resolveWhenAll, resolveMapRange } from '../core/bindings/dynamic-values.js';
import { followsKey, consoleEntity } from '../core/bindings/follow-value.js';
import { settleAutoTypes } from '../charts/chart-auto-type.js';
import { bearingDegrees } from '../core/places/bearing.js';
import { isTargetSource, migrateChartStyle } from '../charts/chart-config-migration.js';
import { resolveTarget, orderTargetIds, filterTargetIds } from '../utils/ha-targets.js';
import { renderPickerPicture, fitPickerHost } from '../utils/picker-picture.js';
import { createTimelineColorer } from '../utils/ha-state-color.js';
import { joinSyncGroup, publishSyncTime, publishSyncZoom } from '../charts/chart-sync-group.js';
import { resolveColor } from '../core/themes/resolve-color.js';
import { resolveThemeTokensRecursive } from '../utils/lcards-theme.js';
import { deepMerge } from '../utils/deepMerge.js';
import { getChartSchema } from './schemas/chart-schema.js';
import { liveUpdateAnimation } from '../charts/chart-live-updates.js';
import { registerChartCard, unregisterChartCard } from './chart-registry.js';
import { TracerLayer } from '../charts/chart-tracer.js';

/** How long the first draw waits for every series' initial data (ms). */
const FIRST_DATA_WAIT_MS = 2500;
/** A chart with no value in its window says so after this long, ms (a series that loads again is empty meanwhile) */
const NO_DATA_WAIT_MS = 1500;

/** How long a split or join takes, ms. */
const SPLIT_MORPH_MS = 600;

/** @type {typeof import('../charts/chart-options-builder.js')|null} the option builders, loaded on first draw */
let chartBuilder = null;

export class LCARdSChart extends LCARdSCard {
  static CARD_TYPE = 'chart';

  /** A followed setting redraws the whole chart: at most four times a second */
  static DYNAMIC_VALUES_INTERVAL = 250;
  /** A chart redraws whole for a followed setting: it steps, it does not glide. */
  static DYNAMIC_VALUES_SMOOTH = false;

  static get properties() {
    return {
      ...super.properties,
      _chartReady: { type: Boolean, state: true },
      _dataArrived: { type: Boolean, state: true },
      _zoomed: { type: Boolean, state: true },
      // config `split`: drawn as a small chart per series now (the chip, split-chart, lcards.split_chart)
      _split: { type: Boolean, state: true }
    };
  }

  static get styles() {
    return [
      super.styles,
            uixThemeOptOut,
      css`
        :host {
          display: block;
          /* width: 100% omitted — see LCARdSCard base comment (overflows with card_margin).
           * height: 100% inherited from LCARdSCard base. */
          min-height: 200px;
        }

        .lcards-card-container {
          width: 100%;
          height: 100%;
          background: transparent;
          position: relative;
        }

        .chart-container {
          width: 100%;
          height: 100%;
          position: relative;
        }

        /* Loading / error states sit over the (always mounted) chart container */
        .chart-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: var(--ha-space-5);
          font-size: 14px;
        }

        .chart-loading {
          color: var(--primary-text-color, var(--lcards-moonlight, #d3d3d3));
        }

        .chart-error {
          color: var(--error-color, #ff0000);
        }

        /* nothing to draw (no entity behind a source, or no values in the window): a quiet note,
           small enough for a lane, that takes no taps */
        .chart-empty {
          padding: 0 var(--ha-space-2);
          font-size: var(--ha-font-size-s, 12px);
          color: var(--secondary-text-color, var(--lcards-gray-medium-light, #999));
          pointer-events: none;
        }

        /* no series yet: the chart type's own picture (the Chart Studio's), dimmed, with
           an LCARS caption saying what to do */
        .chart-placeholder {
          position: relative;
          overflow: hidden;
          --placeholder-accent: var(--preview-accent, var(--lcars-orange, var(--primary-color)));
        }
        .chart-placeholder .placeholder-picture {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
          opacity: 0.55;
        }
        .chart-placeholder .placeholder-caption {
          position: absolute;
          left: var(--ha-space-3);
          bottom: var(--ha-space-3);
          max-width: calc(100% - var(--ha-space-6));
          display: flex;
          align-items: stretch;
          gap: var(--ha-space-2);
          padding-right: var(--ha-space-4);
          border-radius: var(--ha-border-radius-pill);
          background: color-mix(in srgb, var(--primary-background-color) 80%, transparent);
          color: var(--primary-text-color);
          overflow: hidden;
        }
        .chart-placeholder .placeholder-cap {
          flex: 0 0 var(--ha-space-5);
          background: var(--placeholder-accent);
        }
        .chart-placeholder .placeholder-text {
          display: grid;
          padding: var(--ha-space-1) 0;
          min-width: 0;
        }
        .chart-placeholder .placeholder-title {
          font-size: var(--ha-font-size-l);
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--placeholder-accent);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .chart-placeholder .placeholder-hint {
          font-size: var(--ha-font-size-s);
          color: var(--secondary-text-color);
        }

        /* Zoomed with the toolbar off: the way back to the whole window */
        /* the tracer's dot, drawn over the chart (src/charts/chart-tracer.js) */
        .tracer-layer {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 1;
        }

        /* the chips over the chart, top right: Reset zoom, Split / Join */
        .chart-chips {
          position: absolute;
          top: var(--ha-space-1, 4px);
          right: var(--ha-space-1, 4px);
          z-index: 2;
          display: flex;
          gap: var(--ha-space-1, 4px);
        }
        .reset-zoom,
        .split-toggle {
          padding: var(--ha-space-1, 4px) var(--ha-space-3, 12px);
          border: none;
          border-radius: var(--ha-border-radius-pill, 9999px);
          background: var(--lcars-orange, var(--primary-color, #ff9900));
          color: var(--lcars-text-dark, #000000);
          font-family: inherit;
          font-size: var(--ha-font-size-s, 12px);
          text-transform: uppercase;
          cursor: pointer;
        }
        .reset-zoom:focus-visible,
        .split-toggle:focus-visible {
          outline: var(--ha-border-width-md) solid var(--primary-text-color);
          outline-offset: 2px;
        }

        /* a popup with nothing to say (a time past every series' data) is not drawn */
        .lcards-chart-tooltip:empty {
          display: none !important;
        }

        /* rangeBar timeline tooltip: the row, the state, its times and duration */
        .lcards-timeline-tooltip {
          display: grid;
          gap: var(--ha-space-1);
        }
        .lcards-timeline-row {
          font-weight: var(--ha-font-weight-bold);
        }
        .lcards-timeline-state {
          display: flex;
          align-items: center;
        }
        .lcards-timeline-duration {
          opacity: 0.8;
        }

      `
    ];
  }

  constructor() {
    super();
    /** @type {ChartHost|null} */
    this._chart = null;
    this._zoomed = false;
    /** @type {ResizeObserver|null} */
    this._resizeObserverChart = null;
    this._chartReady = false;
    this._chartOptions = null;
    this._error = null;
    this._chartInitialized = false; // Track if we've tried to initialize
    /** @type {ResizeObserver | null} waits for a size while the card is not drawn (updated()) */
    this._sizeWait = null;
    this._chartGeneration = 0; // Bumped on every init/teardown so a stale async init is dropped
    /** @type {import('../charts/chart-sources.js').ChartSeries[]} */
    this._series = [];
    /** The config last drawn, without its cursor, and whether it had one: a change of the cursor alone moves its line @type {string | null} */
    this._restDrawn = null;
    this._cursorDrawn = false;
    /** How often the cursor was moved without a redraw (tests) */
    this._cursorMoves = 0;
    /** @type {(() => void)|null} leaves the sync_group (listeners, membership) */
    this._syncCleanup = null;
    /** @type {Array<any>} state_bands as history series (normalizeStateBands) */
    this._bands = [];
    /** @type {Array<Array<{t: number, v: any}>|undefined>} text points per state band */
    this._bandPoints = [];
    /** @type {((state: string, stateObj?: any) => string)|null} rangeBar: Home Assistant's timeline colours, one per config */
    this._stateColorer = null;
    /** @type {Set<number>} series indexes that have delivered data (reset in _showPlaceholder) */
    this._seriesLoaded = new Set();
    /** @type {Array<Array<{t: number, v: any}>|undefined>} Latest points per series */
    this._seriesPoints = [];
    this._dataArrived = false;
    /** Whether each series has nothing in the window, as last settled (_noteEmpty) @type {boolean[]} */
    this._bare = [];
    /** Data is in and nothing has a value in the window: the chart says so (_noteEmpty) */
    this._noData = false;
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    this._emptyTimer = undefined;
    /** the list of places is on its way: a source that plots one has no series yet */
    this._placesPending = false;
    /** @type {ChartSeriesFetcher|null} */
    this._fetcher = null;
    this._firstUpdateDone = false;
    /** @type {IntersectionObserver|null} whether the card is on screen (_draw() waits while it is not) */
    this._drawObserver = null;
    /** @type {(() => void)|null} the page visibilitychange listener */
    this._drawVisibilityListener = null;
    this._onScreen = true;
    /** @type {{replace: boolean}|null} a draw due while the card could not be seen */
    this._drawDeferred = null;
  }

  /**
   * Handle first update: register with rules and start loading series.
   * @protected
   */
  async _handleFirstUpdate() {
    // Note: LCARdSCard doesn't implement _handleFirstUpdate, don't call super
    if (this._checkForAncestor(['hui-card-picker'])) fitPickerHost(this);
    const overlayId = this.config.id || `chart-${this._cardGuid}`;
    this._registerOverlayForRules(overlayId, 'chart', this.config.tags || []);

    this._firstUpdateDone = true;
    await this._startLoading();
  }

  /**
   * Reconnected after a view switch: resume loading (the fetcher was stopped
   * on disconnect).
   * @protected
   */
  async _onConnected() {
    // The base initialises singletons (DataSourceManager etc.) here.
    await super._onConnected();
    // by its id for split-chart and lcards.split_chart (not the card picker's sample)
    if (this.isConnected && !this._checkForAncestor(['hui-card-picker'])) registerChartCard(this);
    this._watchDrawVisibility();
    if (this._firstUpdateDone && !this._fetcher && this.isConnected) {
      await this._startLoading();
    }
  }

  /**
   * Live data redraws the whole chart (a full option build and setOption()) for
   * every delivery. While the card is off screen or the page is hidden that work
   * is invisible: _draw() keeps one draw due and makes it when the card shows
   * again (2026-12-09, reports/perf-animejs5 finding 10). Not in previews: the
   * card editor dialog can report a card as off screen before its layout settles.
   * @private
   */
  _watchDrawVisibility() {
    if (this._drawObserver || typeof IntersectionObserver === 'undefined') return;
    this._drawObserver = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      this._onScreen = !!entry?.isIntersecting;
      // nothing animates off screen (the live point's ripple runs every frame)
      if (!this._isPreviewMode) this._chart?.setPaused(!this._onScreen);
      this._drawIfDue();
    });
    this._drawObserver.observe(this);
    this._drawVisibilityListener = () => this._drawIfDue();
    document.addEventListener('visibilitychange', this._drawVisibilityListener);
  }

  /** @private */
  _stopWatchingDrawVisibility() {
    this._drawObserver?.disconnect();
    this._drawObserver = null;
    if (this._drawVisibilityListener) document.removeEventListener('visibilitychange', this._drawVisibilityListener);
    this._drawVisibilityListener = null;
    this._onScreen = true;
    this._drawDeferred = null;
  }

  /**
   * Whether a draw now would be seen.
   * @returns {boolean}
   * @private
   */
  _drawVisible() {
    if (this._isPreviewMode) return true;
    return this._onScreen && document.visibilityState !== 'hidden';
  }

  /** Make the draw that came due while the card could not be seen. @private */
  _drawIfDue() {
    if (!this._drawDeferred || !this._drawVisible()) return;
    const { replace } = this._drawDeferred;
    this._drawDeferred = null;
    this._draw({ replace });
  }

  /**
   * Whether to show the static placeholder instead of a live chart: in the
   * card picker, or when no series are configured. The HA edit dialog shows
   * the real chart (loading series has no side effects).
   * @private
   */
  _showPlaceholder() {
    return (this._series.length === 0 && !this._placesPending) || this._checkForAncestor(['hui-card-picker']);
  }

  /**
   * (Re)start loading every series for the current config.
   * @private
   */
  async _startLoading() {
    this._stopLoading();
    // Only the latest call starts a fetcher: two calls in a row (connect, then
    // config) both waited below and each made one, the first never stopped,
    // so every series was subscribed twice and every update drawn twice.
    const run = (this._loadRun = (this._loadRun ?? 0) + 1);
    // a source that plots a place: the list first (without it the source would plot its entity)
    if (!this._places && [this.config?.sources, this.config?.state_bands, this.config?.value_bands].some((list) => Array.isArray(list) && list.some(readsPlace))) {
      this._placesPending = true;
      await this._loadPlaces().catch((err) => lcardsLog.warn('[LCARdSChart] the places could not be read', err));
      this._placesPending = false;
      if (!this.isConnected || run !== this._loadRun) return;
    }
    this._series = this._normalizedSeries();
    this._followSourceKeys();
    this._targetKey = this._chartTargetKey();
    this._bands = normalizeStateBands(this.config);
    for (const item of [...this._series, ...this._bands]) {
      const problem = item.kind === 'history' && unrecordedAttributeProblem(item.entity, item.attribute);
      if (problem) lcardsLog.warn(`[LCARdSChart] ${item.entity}: ${problem}`);
    }
    this._seriesPoints = [];
    this._bandPoints = [];
    this._seriesLoaded = new Set();
    this._firstDataWaitOver = false;
    this._dataArrived = false;
    this._error = null;

    if (this._showPlaceholder()) {
      this.requestUpdate();
      return;
    }

    // Card-local data_sources must exist before DataSource series attach.
    if (this._configProcessingPromise) {
      await this._configProcessingPromise;
    }
    if (!this.isConnected || run !== this._loadRun) return;

    this._placesRead().forEach((id) => this._places.offer(id, this.hass));
    this._fetcher = new ChartSeriesFetcher({
      getHass: () => this.hass,
      getDataSourceManager: () => this._singletons?.dataSourceManager,
      getPlaces: () => this._places,
      onUpdate: (index, points) => this._onSeriesUpdate(index, points),
      logId: this.config?.id || this._cardGuid
    });
    // State bands load after the series (their indexes follow the series')
    this._fetcher.start([...this._series, ...this._bands], this._windowConfig());
    // Draw once every series has its first data, or after FIRST_DATA_WAIT_MS with
    // whatever has arrived (a series with no data must not hold the chart back).
    this._firstDataTimer = setTimeout(() => {
      this._firstDataWaitOver = true;
      if (this._seriesLoaded.size) this._markDataArrived();
    }, FIRST_DATA_WAIT_MS);
    this.requestUpdate();
  }

  /**
   * The chart's window as the config has it now (`graph_span` and `span` can follow a console
   * key or an entity: a span control). A value that is not a time span is left out, so the
   * default stands.
   * @returns {{ graph_span?: string, span?: Record<string, any> }}
   * @private
   */
  _windowConfig() {
    const text = (/** @type {any} */ v) => (typeof v === 'string' && v.trim() ? v : undefined);
    const span = this.config?.span && typeof this.config.span === 'object' ? { ...this.config.span } : undefined;
    if (span && 'offset' in span && !text(span.offset)) delete span.offset;
    return { graph_span: text(this.config?.graph_span), span };
  }

  /**
   * The series of the config as it is now: a source's `entity_key` read from the
   * card's console first.
   * @returns {any[]}
   * @private
   */
  _normalizedSeries() {
    const consoleId = this.config?.console;
    const service = window.lcards?.core?.consoleStateService;
    const config = resolveSourceKeys(this.config, (key) => (typeof consoleId === 'string' && consoleId ? service?.get?.(consoleId, key) : undefined), (id) => !!this._places?.get(id));
    const compared = compareSources(config, (s) => this._whenHolds(s.compare === true ? null : s.compare?.when, s), (place, reading) => this._places?.sourcesOf(place, reading) ?? []);
    return settleAutoTypes(normalizeChartSources(compared, (item) => this._targetEntities(item)), (id) => super.getEntityState(id));
  }

  /**
   * Follow the console keys the sources take their entity from. When one names
   * another entity, that series loads again in its slot and the others keep theirs;
   * a change in how many series there are builds the chart again.
   * @private
   */
  _followSourceKeys() {
    this._sourceKeysOff?.();
    this._sourceKeysOff = null;
    this._sourceShownOff?.();
    this._sourceShownOff = null;
    const keys = sourceEntityKeys(this.config);
    const consoleId = this.config?.console;
    const service = window.lcards?.core?.consoleStateService;
    /** @type {(() => void)[]} */
    const offs = [];
    this._sourceKeysOff = () => offs.forEach((off) => off());
    // (a place added to the list, or taken out of it: the source plots it, or its own entity)
    if (this._places && (this.config?.sources ?? []).some(readsPlace)) offs.push(this._places.onChange(() => this._sourcesChanged()));
    if (!service || !this.isConnected || typeof consoleId !== 'string' || !consoleId) return;
    // (a series drawn while a key says so: the chart is drawn again with it, or without it)
    const shown = [...new Set([...sourceVisibleKeys(this.config), ...sourceColorKeys(this.config)])];
    if (shown.length) this._sourceShownOff = service.subscribe(consoleId, shown, () => { this._writeShownCount(); if (this._chart && this._chartReady) this._draw({ replace: true }); });
    this._writeShownCount();
    // (a band of a place that a key names: its nights and its normals are worked out at the draw)
    const bandKeys = [...new Set([this.config?.state_bands, this.config?.value_bands].flatMap((list) => (Array.isArray(list) ? list.map((b) => b?.place_key) : [])).filter((k) => typeof k === 'string' && k))];
    if (bandKeys.length) offs.push(service.subscribe(consoleId, bandKeys, () => { if (this._chart && this._chartReady) this._draw({ live: true }); }));
    if (!keys.length) return;
    offs.push(service.subscribe(consoleId, keys, () => this._sourcesChanged()));
  }

  /** What a source plots may be another entity or place now: that series loads again @private */
  _sourcesChanged() {
    const next = this._normalizedSeries();
    // (a place's id is in its entity's)
    const same = (/** @type {any} */ a, /** @type {any} */ b) => a?.entity === b?.entity && a?.place === b?.place && a?.placeSource === b?.placeSource && a?.attribute === b?.attribute && a?.datasource === b?.datasource;
    if (next.length === this._series.length && next.every((s, i) => same(s, this._series[i]))) return;
    if (!this._fetcher || next.length !== this._series.length) {
      this._destroyChart();
      this.requestUpdate();
      this._startLoading();
      return;
    }
    next.forEach((series, i) => {
      if (same(series, this._series[i])) return;
      this._series[i] = series;
      if (series.place) this._places.offer(series.place, this.hass);
      this._seriesPoints[i] = [];
      this._fetcher?.replaceSeries(i, series);
    });
    clearTimeout(this._emptyTimer);
    this._emptyTimer = undefined;
    // (a problem named for the series before, a timeline of a source with no entity, is judged again;
    // and a series that brings nothing for its new entity leaves the chart saying so)
    this._noteEmpty();
    this.requestUpdate();
  }

  /** @returns {string[]} the places the sources plot @protected @override */
  _placesRead() {
    return this._places ? [...new Set(this._series.flatMap((s) => (s.place ? [s.place] : [])))] : [];
  }

  /**
   * An entity's state, or the weather now of a place a source plots.
   * @param {string|null} [entityId]
   * @returns {any}
   * @override
   */
  getEntityState(entityId = null) {
    const place = entityId ? this._series.find((s) => s.place && s.entity === entityId)?.place : null;
    return place ? this._places?.weatherAt(place)?.state ?? null : super.getEntityState(entityId);
  }

  /**
   * Whether a series is drawn now (`visible` on its source): false, or a `when` that does not hold,
   * leaves it out. A `when` reads an entity or a key of the card's console.
   * @private
   * @param {any} series
   * @returns {boolean}
   */
  _sourceShown(series) {
    const visible = series?.visible;
    return visible !== false && this._whenHolds(visible && typeof visible === 'object' ? visible.when : null, series);
  }

  /** Whether a `when` of a series holds (none: yes) @param {any} when @param {any} series @returns {boolean} @private */
  _whenHolds(when, series) {
    if (!when) return true;
    const service = window.lcards?.core?.consoleStateService;
    const out = resolveWhenAll(when, (item) => {
      const consoleId = typeof item.console === 'string' && item.console ? item.console : this.config?.console;
      const source = followsKey(item)
        ? consoleEntity(typeof consoleId === 'string' && consoleId ? service?.get(consoleId, item.key) : undefined)
        : this.getEntityState(typeof item.entity === 'string' && item.entity ? item.entity : series.entity);
      return resolveWhen(item, source);
    });
    return out !== false;
  }

  /**
   * `count_key`: how many names the chart draws now: the series whose `visible` holds and that have a value
   * in the window, those of one name (a record and its forecast) as one, arrows under a line not counted. `<count_key>.from_h`: when the first of them has its first value, in hours from now. Written to the card's console on this page only, so a layout can close the chart's row
   * while it has none.
   * @private
   */
  _writeShownCount() {
    this._writeSourceCount();
    const key = this.config?.count_key;
    const consoleId = this.config?.console;
    const service = window.lcards?.core?.consoleStateService;
    if (typeof key !== 'string' || !key || typeof consoleId !== 'string' || !consoleId || !service) return;
    const drawn = this._normalizedSeries().filter((s, i) => !this._bare[i] && this._sourceShown(s));
    const lines = drawn.filter((s) => s.type !== 'arrows');
    const count = new Set((lines.length ? lines : drawn).map((s) => s.name ?? s)).size;
    // (and since when: the first value in the window, in hours from now)
    let first = Infinity;
    this._series.forEach((s, i) => {
      const t = this._bare[i] || !this._sourceShown(s) ? NaN : this._seriesPoints[i]?.find((/** @type {any} */ p) => p.v !== null && p.v !== undefined)?.t ?? NaN;
      if (t < first) first = t;
    });
    const said = `${count}|${first}`;
    if (said === this._shownCount) return;
    this._shownCount = said;
    service.set(consoleId, { [key]: count, [`${key}.from_h`]: Number.isFinite(first) ? Math.round((first - Date.now()) / 360000) / 10 : null }, { local: true });
  }

  /** `compare.count_key`: how many weather sources the place has for that source's reading, written as `count_key` is @private */
  _writeSourceCount() {
    const consoleId = this.config?.console;
    const service = window.lcards?.core?.consoleStateService;
    const asking = (this.config?.sources ?? []).filter?.((/** @type {any} */ s) => typeof s?.compare?.count_key === 'string') ?? [];
    if (!asking.length || !this._places || !service || typeof consoleId !== 'string' || !consoleId) return;
    const counts = Object.fromEntries(resolveSourceKeys({ ...this.config, sources: asking }, (key) => service.get?.(consoleId, key), (id) => !!this._places.get(id)).sources
      .map((/** @type {any} */ s) => [s.compare.count_key, s.place ? this._places.sourcesOf(s.place, s.attribute ?? 'temperature').length : 0]));
    if (Object.entries(counts).some(([key, n]) => service.get(consoleId, key) !== n)) service.set(consoleId, counts, { local: true });
  }

  /** @private */
  _stopLoading() {
    this._shownCount = undefined;
    this._sourceShownOff?.();
    this._sourceShownOff = null;
    this._sourceKeysOff?.();
    this._sourceKeysOff = null;
    this._fetcher?.stop();
    this._fetcher = null;
    clearTimeout(this._firstDataTimer);
    clearTimeout(this._emptyTimer);
    this._emptyTimer = undefined;
    this._noData = false;
    this._bare = [];
  }

  /**
   * Which series have nothing to draw, and whether the whole chart has nothing: data is in and no
   * series (and no band) has a value in the window. Said after a moment (a series that loads again
   * is empty until its data is in), unsaid at once.
   * @private
   */
  _noteEmpty() {
    // (groups of nothing are points without a value: they are not counted, the chart still draws its axes)
    const bareNow = () => this._series.map((_, i) => !this._seriesPoints[i]?.some((/** @type {any} */ p) => p.v !== null && p.v !== undefined));
    const none = () => this._series.length > 0 && !this._series.some((_, i) => this._seriesPoints[i]?.length);
    const bare = bareNow();
    const empty = none() && !this._bandPoints.some((points) => points?.length);
    if (this._bare.some((was, i) => was && !bare[i])) {
      this._bare = this._bare.map((was, i) => was && bare[i]);
      this._writeShownCount();
    }
    if (!empty && this._noData) { this._noData = false; this.requestUpdate(); }
    if (empty === this._noData && bare.every((b, i) => b === !!this._bare[i])) {
      // (the same lines, and perhaps their first values only now: since when)
      this._writeShownCount();
      clearTimeout(this._emptyTimer);
      this._emptyTimer = undefined;
      return;
    }
    this._emptyTimer ??= setTimeout(() => {
      this._emptyTimer = undefined;
      if (!this.isConnected || !this._dataArrived) return;
      this._bare = bareNow();
      this._writeShownCount();
      if (!none() || this._bandPoints.some((points) => points?.length) || this._noData) return;
      this._noData = true;
      this.requestUpdate();
    }, NO_DATA_WAIT_MS);
  }

  /**
   * First data is in: render the container; updated() initialises the chart.
   * @private
   */
  _markDataArrived() {
    if (this._dataArrived || !this._fetcher) return;
    clearTimeout(this._firstDataTimer);
    this._dataArrived = true;
    this._noteEmpty();
    this.requestUpdate();
  }

  /**
   * New points for one series from the fetcher.
   * @private
   * @param {number} index
   * @param {Array<{t: number, v: any}>} points
   */
  _onSeriesUpdate(index, points) {
    if (index >= this._series.length) {
      this._onBandUpdate(index - this._series.length, points);
      return;
    }
    // (a forecast that arrives can bring another source to compare)
    if ((this.config?.sources ?? []).some?.((/** @type {any} */ s) => s?.compare)) {
      this._writeSourceCount();
      if (this._normalizedSeries().length !== this._series.length) { queueMicrotask(() => { if (this.isConnected) this._sourcesChanged(); }); return; }
    }
    this._seriesPoints[index] = points;
    this._noteEmpty();
    if (!this._dataArrived) {
      // Drawing with the first series alone and adding the rest as they arrive
      // rescales the axis mid-animation: the chart visibly jumps.
      this._seriesLoaded.add(index);
      if (this._firstDataWaitOver || this._seriesLoaded.size >= this._series.length) this._markDataArrived();
      return;
    }
    if (!this._chart || !this._chartReady) return;
    this._queueSeriesRedraw();
  }

  /**
   * Redraw the series once for everything delivered together. The fetcher hands
   * over every changed series in one loop (a flush, the minute tick that moves the
   * window), and each delivery used to update the chart twice: a chart of four
   * series drew eight times a minute while idle (2026-11-17, perf review item 13).
   * The calls themselves are unchanged.
   * @private
   */
  _queueSeriesRedraw() {
    if (this._seriesRedrawQueued) return;
    this._seriesRedrawQueued = true;
    queueMicrotask(() => {
      this._seriesRedrawQueued = false;
      this._redrawSeries();
    });
  }

  /** @private */
  _redrawSeries() {
    this._draw({ live: true });
  }

  /**
   * Draw the current data, window and style. Merge mode keeps the chart's
   * state (a zoom stays); `replace` for a changed structure (rule patches).
   * @private
   * @param {{replace?: boolean, live?: boolean}} [opts] - `live`: new data from the
   *   sources (drawn at once unless style.animation.value_tween is on)
   */
  _draw({ replace = false, live = false } = {}) {
    if (!this._chart || !this._chartReady) return;
    if (!this._drawVisible()) {
      // one draw when the card shows again; a replace stays a replace
      this._drawDeferred = { replace: replace || !!this._drawDeferred?.replace };
      return;
    }
    try {
      const container = /** @type {HTMLElement|null} */ (this.renderRoot.querySelector('.chart-container'));
      this._chartOptions = this._buildChartOptions(container?.offsetWidth || 400, container?.offsetHeight || 200);
      const tracers = this._takeTracers(this._chartOptions);
      if (live) liveUpdateAnimation(this._chartOptions, this.config);
      if (this._morphNext) {
        // split or join: each line glides to its new place (at once with reduced motion)
        this._morphNext = false;
        const still = prefersReducedMotion();
        const morph = { animationDuration: still ? 0 : SPLIT_MORPH_MS, animationDurationUpdate: still ? 0 : SPLIT_MORPH_MS, animationEasingUpdate: 'cubicInOut', animationDelay: 0, animationDelayUpdate: 0 };
        Object.assign(this._chartOptions, { animation: !still, ...morph });
        // every series moves together: ECharts replays a series' entrance (with the
        // preset's stagger) when it moves to another grid
        for (const entry of this._chartOptions.series ?? []) Object.assign(entry, morph);
      }
      this._chart.setOption(this._chartOptions, { replace });
      this._tracersDrawn(tracers, false);
    } catch (error) {
      lcardsLog.error('[LCARdSChart] Error updating chart:', error);
    }
  }

  /**
   * New text points for one state band: redraw the annotations (bands never
   * hold the first draw back).
   * @private
   * @param {number} index - Band index
   * @param {Array<{t: number, v: any}>} points
   */
  _onBandUpdate(index, points) {
    this._bandPoints[index] = points;
    this._noteEmpty();
    if (!this._chart || !this._chartReady) return;
    // once for every band delivered together (each redraw builds all the bands)
    if (this._bandRedrawQueued) return;
    this._bandRedrawQueued = true;
    queueMicrotask(() => {
      this._bandRedrawQueued = false;
      this._draw({ live: true });
    });
  }

  /**
   * Pre-evaluate Jinja2/JS templates found in the style config so that
   * synchronous chart colour resolution can call `_resolveTemplateValue()`
   * and get the already-resolved result from `_evaluatedStyleCache`.
   * @protected
   * @override
   */
  async _processCustomTemplates() {
    if (this.config.style) {
      // the option is built from the evaluated values (_styleWithTemplates): a
      // changed result redraws the chart (the templates were evaluated and never
      // applied until 2026-12-19)
      const before = JSON.stringify(this._styleWithTemplates(this.config.style));
      await this._preEvaluateStyleTemplates(this.config.style, 'style');
      if (JSON.stringify(this._styleWithTemplates(this.config.style)) !== before) {
        // a chart still being made built its options before the result was in
        if (this._chartReady) this._draw({ replace: true });
        else this._redrawWhenReady = true;
      }
    }
    await super._processCustomTemplates();
  }

  /**
   * A copy of a style with every Jinja2 / JavaScript template string replaced by
   * its evaluated result (`_preEvaluateStyleTemplates`). A template not
   * evaluated yet is left out, so the default applies until it is.
   * @param {any} node
   * @returns {any}
   * @private
   */
  _styleWithTemplates(node) {
    if (typeof node === 'string') {
      if (!node.includes('[[[') && !node.includes('{{') && !node.includes('{%')) return node;
      return this._evaluatedStyleCache.has(node) ? this._evaluatedStyleCache.get(node) : undefined;
    }
    if (Array.isArray(node)) return node.map((v) => this._styleWithTemplates(v));
    if (node && typeof node === 'object') {
      /** @type {Record<string, any>} */
      const out = {};
      for (const [k, v] of Object.entries(node)) {
        const r = this._styleWithTemplates(v);
        if (r !== undefined) out[k] = r;
      }
      return out;
    }
    return node;
  }

  /**
   * Called after every render - initialize chart when container is ready
   * @public
   */
  updated(changedProperties) {
    super.updated(changedProperties);

    if (this._chartInitialized || !this._dataArrived) {
      return;
    }

    const container = /** @type {HTMLElement|null} */ (this.renderRoot.querySelector('.chart-container'));
    if (!container) {
      return;
    }

    // Only initialize once the container has real dimensions
    if (container.offsetWidth > 0 && container.offsetHeight > 0) {
      this._sizeWait?.disconnect();
      this._sizeWait = null;
      this._chartInitialized = true;
      this._initializeChart();
    } else if (!this._sizeWait && typeof ResizeObserver !== 'undefined') {
      // Not drawn yet (a closed layout area, a hidden tab): nothing renders the card
      // again when it gets its size, so wait for it here
      this._sizeWait = new ResizeObserver(() => {
        if (!container.offsetWidth || !container.offsetHeight) return;
        this._sizeWait?.disconnect();
        this._sizeWait = null;
        this.requestUpdate();
      });
      this._sizeWait.observe(container);
      // ...and have the chart code loaded by then, so opening is not held up by it
      import('../charts/chart-options-builder.js').then((m) => { chartBuilder ??= m; }).catch(() => {});
      ChartHost.preload({
        chartType: chartTypeOf(this.config),
        variant: chartVariantOf(this.config),
        renderer: this.config.style?.renderer === 'svg' ? 'svg' : 'canvas'
      }).catch(() => {});
    }
  }

  /**
   * Check for ancestor element, traversing shadow DOM boundaries
   * @protected
   */
  _checkForAncestor(selectors) {
    let current = /** @type {Element | null} */ (this);
    const maxLevels = 20;

    for (let i = 0; i < maxLevels && current; i++) {
      for (const selector of selectors) {
        if (current.tagName && current.tagName.toLowerCase() === selector.toLowerCase()) {
          return true;
        }
      }
      // Move up: try parentElement first, then host (shadow DOM)
      current = current.parentElement || /** @type {ShadowRoot} */ (current.parentNode)?.host || /** @type {ShadowRoot} */ (current.getRootNode())?.host;
    }

    return false;
  }

  /**
   * Called when rules produce style patches
   * @protected
   */
  _onRulePatchesChanged() {
    // (`split.start` that follows a key or an entity: the chart splits and joins with it)
    const start = this.config?.split?.start === true, splits = start !== this._splitStart && start !== this._split;
    this._splitStart = start;
    if (splits) { this._split = start; this._morphNext = !!this._chartReady; }
    // The window moved (graph_span or span follows a span control): the series load again for
    // it, in the chart that is there (its points stay until the new ones arrive)
    this._fetcher?.setSpan(this._windowConfig());
    // Only the cursor moved (it follows a timeline that plays): its line moves, the chart is not drawn again
    const { cursor, ...rest } = this.config ?? {};
    const sameRest = JSON.stringify(rest);
    const only = this._restDrawn === sameRest && this._chart && this._chartReady && chartBuilder && !!cursor === this._cursorDrawn;
    this._restDrawn = sameRest;
    this._cursorDrawn = !!cursor;
    const builder = chartBuilder, chart = this._chart;
    if (only && builder && chart) {
      const move = builder.cursorUpdate({ config: this.config, hass: this.hass, bearing: this._cursorBearing(), cells: (this._chartOptions?.series ?? []).filter((/** @type {any} */ s) => String(s.id).startsWith('lcards-cursor')).length });
      if (move) { try { chart.patch(move); this._cursorMoves++; } catch (error) { lcardsLog.debug('[LCARdSChart] cursor', error); } }
      return;
    }
    // (merged, a split glides)
    this._draw({ replace: !splits });
    // a rule can change the tracer's repeat
    if (this._chartReady) this._startTracerBeat();
  }

  /**
   * The tracer plans the builder put on the option (style.markers.tracer), taken
   * off it: they're not ECharts', the card draws them (src/charts/chart-tracer.js).
   * @private
   * @param {Record<string, any>} options
   * @returns {Array<Record<string, any>>}
   */
  _takeTracers(options) {
    const plans = Array.isArray(options?.lcardsTracers) ? options.lcardsTracers : [];
    if (options) delete options.lcardsTracers;
    return plans;
  }

  /**
   * After a draw: a line whose last change is new runs its tracer. The first draw
   * only notes them (the lines draw in then); a redraw with no new value (the
   * minute tick, a resize, an alert) runs nothing.
   * @private
   * @param {Array<Record<string, any>>} plans
   * @param {boolean} first
   */
  _tracersDrawn(plans, first) {
    this._tracerPlans = plans;
    const seen = first || !this._tracerSeen ? new Map() : this._tracerSeen;
    const fresh = plans.filter((p) => seen.get(p.index) !== p.changed);
    for (const p of plans) seen.set(p.index, p.changed);
    this._tracerSeen = seen;
    if (!first && fresh.length) this._runTracers(fresh);
  }

  /**
   * Run the tracer along these lines once, on the canvas over the chart. Not off
   * screen, in a hidden tab or with reduced motion.
   * @private
   * @param {Array<Record<string, any>>} plans
   */
  _runTracers(plans) {
    if (!this._chart || !plans.length || prefersReducedMotion() || !this._drawVisible()) return;
    const canvas = /** @type {HTMLCanvasElement|null} */ (this.renderRoot.querySelector('canvas.tracer-layer'));
    if (!canvas) return;
    if (this._tracerLayer?.canvas !== canvas) {
      this._tracerLayer?.stop();
      this._tracerLayer = new TracerLayer(canvas);
    }
    const paths = plans.map((p) => {
      const at = this._chart?.seriesPixels(`s${p.index}`, p.coords);
      return at ? { pixels: at.pixels, clip: at.clip, color: p.color, duration: p.duration, tail: p.tail } : null;
    }).filter((p) => p !== null);
    this._tracerLayer.run(/** @type {any[]} */ (paths));
  }

  /**
   * style.markers.tracer.repeat: run the tracers again every so many ms as well
   * as on new values. A beat only runs the dot (no chart update); none off screen
   * or with reduced motion.
   * @private
   */
  _startTracerBeat() {
    this._stopTracerBeat();
    const tracer = this._styleWithTemplates(this._getMergedStyleWithRules(this.config?.style || {}))?.markers?.tracer;
    const repeat = tracer && typeof tracer === 'object' ? Number(tracer.repeat) : NaN;
    if (!(repeat >= 1000) || prefersReducedMotion()) return;
    this._tracerTimer = setInterval(() => {
      if (!this._chartReady || !this._drawVisible()) return;
      this._tracerBeats = (this._tracerBeats ?? 0) + 1;
      this._runTracers(this._tracerPlans ?? []);
    }, Math.min(600000, repeat));
  }

  /** @private */
  _stopTracerBeat() {
    if (this._tracerTimer) clearInterval(this._tracerTimer);
    this._tracerTimer = null;
    this._tracerLayer?.stop();
  }

  /**
   * Alert mode changed the palette (LCARdSCard subscribes; called as soon as
   * the CSS variables are written): rebuild the chart options, which resolve
   * colours to concrete values. Cheaper than the default config re-process.
   * @protected
   * @param {string} _mode - Incoming alert mode (unused; colours are re-read from CSS)
   */
  _onAlertModeChanged(_mode) {
    this._draw();
  }

  /**
   * A target source's entities (labels, areas, devices), in order, at most max_items.
   * @param {any} item
   * @returns {string[]}
   * @private
   */
  _targetEntities(item) {
    return orderTargetIds(filterTargetIds(this.hass, resolveTarget(this.hass, item.target), item.filter, item.target), this.hass?.states, item);
  }

  /**
   * The entities every target source stands for now, as one string ('' without any).
   * @returns {string}
   * @private
   */
  _chartTargetKey() {
    const targets = (Array.isArray(this.config?.sources) ? this.config.sources : []).filter(isTargetSource);
    return targets.length ? JSON.stringify(targets.map(t => this._targetEntities(t))) : '';
  }

  /**
   * Target sources follow Home Assistant: with the first hass and when the entity,
   * device or area registry is replaced (a label, area or device changed), load
   * again if the entities they stand for changed. A state change alone never does.
   * @param {any} newHass
   * @param {any} oldHass
   * @protected
   */
  _handleHassUpdate(newHass, oldHass) {
    super._handleHassUpdate?.(newHass, oldHass);
    if (!this._firstUpdateDone || !this.isConnected) return;
    if (!(Array.isArray(this.config?.sources) && this.config.sources.some(isTargetSource))) return;
    const registriesChanged = !oldHass || oldHass.entities !== newHass?.entities
      || oldHass.devices !== newHass?.devices || oldHass.areas !== newHass?.areas;
    if (!registriesChanged) return;
    if (this._chartTargetKey() === this._targetKey) return;
    // other series: build the chart again around them
    this._destroyChart();
    this.requestUpdate();
    this._startLoading();
  }

  /**
   * Display details for a series: legend name and unit.
   * @private
   * @param {import('../charts/chart-sources.js').ChartSeries} series
   * @returns {{name: string, unit: string|undefined}}
   */
  _seriesDisplay(series) {
    const entity = series.entity ? this.getEntityState(series.entity) : null;
    const name = series.name
      ?? entity?.attributes?.friendly_name
      ?? series.entity
      ?? (series.buffer ? `${series.datasource} (${series.buffer})` : series.datasource);
    const unit = series.unit ?? (series.place ? this._places?.unitOf(series.place, series.attribute ?? 'temperature') ?? undefined : series.attribute ? undefined : entity?.attributes?.unit_of_measurement);
    return { name, unit };
  }

  /**
   * Series with display details resolved (legend name, unit).
   * @private
   * @returns {Array<Object>}
   */
  _displaySeries() {
    return this._series.map(s => ({ ...s, ...this._seriesDisplay(s), ...this._seriesColor(s) }));
  }

  /** A series colour that follows a key of the card's console, as it is now @param {any} series @returns {{ color?: any }} @private */
  _seriesColor(series) {
    const map = followedColor(series);
    if (!map) return {};
    const consoleId = map.console ?? this.config?.console;
    const value = typeof consoleId === 'string' && consoleId ? window.lcards?.core?.consoleStateService?.get?.(consoleId, map.key) : undefined;
    return { color: resolveMapRange(map, consoleEntity(value), { element: this }) ?? map.default };
  }

  /**
   * rangeBar timeline: each source's entity, Home Assistant's state colours
   * read from this card (a view or section theme applies), configured colours
   * made concrete, and Home Assistant's translated state text.
   * @private
   * @returns {import('../charts/chart-timeline.js').TimelineContext}
   */
  _timelineContext() {
    // One colourer per config keeps each free-text state on the same graph colour
    this._stateColorer ??= createTimelineColorer((name) => getComputedStyle(this).getPropertyValue(name));
    return {
      stateObjFor: (entityId) => this.getEntityState(entityId) ?? null,
      colorer: this._stateColorer,
      resolve: (value) => /** @type {string} */ (resolveColor(value, { concrete: true, element: this })),
      formatState: (stateObj, state) => (stateObj?.state !== undefined && this.hass?.formatEntityState?.(stateObj, state)) || state
    };
  }

  /**
   * Create the chart (ECharts loads on first use). Called from updated() once
   * the container has a size.
   * @private
   */
  async _initializeChart() {
    const generation = ++this._chartGeneration;
    const container = /** @type {HTMLElement|null} */ (this.renderRoot.querySelector('.chart-container'));
    if (!container) {
      this._chartInitialized = false;
      return;
    }
    const chartType = chartTypeOf(this.config);
    try {
      // the option builders load with the chart code, not in the main bundle
      chartBuilder ??= await import('../charts/chart-options-builder.js');
      if (generation !== this._chartGeneration || !container.isConnected) return;
      const options = this._buildChartOptions(container.offsetWidth || 400, container.offsetHeight || 200);
      const tracers = this._takeTracers(options);
      const chart = await ChartHost.create(container, {
        chartType,
        variant: chartVariantOf(this.config),
        renderer: this.config.style?.renderer === 'svg' ? 'svg' : 'canvas',
        hass: this.hass,
        fontFamily: options.textStyle?.fontFamily,
        onZoomChange: (zoomed) => { this._zoomed = zoomed; },
        // disconnected or reconfigured while the chunk loaded: no chart
        isCurrent: () => generation === this._chartGeneration && container.isConnected
      });
      if (!chart) return;
      this._chart = chart;
      if (!this._isPreviewMode && !this._onScreen) chart.setPaused(true);
      this._chartOptions = options;
      chart.setOption(options, { replace: true });
      // the first draw: the lines draw in; a tracer runs on the next new value
      this._tracersDrawn(tracers, true);
      this._observeChartSize(container);
      this._startTracerBeat();
      this._joinSyncGroup();
      this._chartReady = true;
      if (this._redrawWhenReady) {
        this._redrawWhenReady = false;
        this._draw({ replace: true });
      }
      this._error = null;
      lcardsLog.debug(`[LCARdSChart] Chart initialized for ${this.config?.id || this._cardGuid}`);
    } catch (error) {
      if (generation !== this._chartGeneration) return;
      lcardsLog.error(`[LCARdSChart] Error initializing chart:`, error);
      this._error = `Chart initialization failed: ${error.message}`;
      this.requestUpdate();
    }
  }

  /**
   * sync_group: share the hover time and the zoom window with the other members.
   * @private
   */
  _joinSyncGroup() {
    this._leaveSyncGroup();
    const group = this.config?.sync_group ? String(this.config.sync_group) : '';
    const chart = this._chart;
    if (!group || !chart) return;
    /** @type {import('../charts/chart-sync-group.js').SyncMember} */
    const member = {
      showTime: (time) => chart.showTime(time),
      applyZoom: (window) => chart.applyZoom(window)
    };
    let frame = 0;
    /** @type {number|null} */
    let pending = null;
    chart.onHoverTime((time) => {
      pending = time;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        publishSyncTime(group, member, pending);
      });
    });
    chart.onZoom((window) => publishSyncZoom(group, member, window));
    const leave = joinSyncGroup(group, member);
    // A rolling window ends on the next whole minute (windowAxis): move the
    // axis on the minute, as every member does, so their windows stay equal.
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    let minuteTimer;
    const onMinute = () => {
      minuteTimer = setTimeout(onMinute, SYNC_WINDOW_STEP_MS - (Date.now() % SYNC_WINDOW_STEP_MS) + 20);
      if (!this._chart || !this._chartReady) return;
      this._fetcher?.refreshSpan();
      this._draw();
    };
    minuteTimer = setTimeout(onMinute, SYNC_WINDOW_STEP_MS - (Date.now() % SYNC_WINDOW_STEP_MS) + 20);
    this._syncCleanup = () => {
      clearTimeout(minuteTimer);
      cancelAnimationFrame(frame);
      publishSyncTime(group, member, null);
      leave();
    };
  }

  /** @private */
  _leaveSyncGroup() {
    this._syncCleanup?.();
    this._syncCleanup = null;
  }

  /**
   * Whether the user has zoomed the chart (drag, pinch, toolbar).
   * @private
   * @returns {boolean}
   */
  _isZoomed() {
    return !!this._chart?.isZoomed();
  }

  /** @private */
  _resetZoom() {
    this._chart?.resetZoom();
  }

  /**
   * Whether this chart can split (config `split`, a line, area, column or
   * scatter chart with two series or more).
   * @returns {boolean}
   */
  canSplit() {
    return splitAllowed(this.config, new Set(splitCells(this._displaySeries())).size);
  }

  /**
   * Split the chart into a small chart per series, join it back, or toggle,
   * animated (the chip, `action: split-chart`, `lcards.split_chart`). Not saved.
   * @param {'toggle'|'split'|'join'} [mode]
   * @returns {boolean} false when the chart can't split or the mode is unknown
   */
  setSplit(mode = 'toggle') {
    if (!this.canSplit() || !['toggle', 'split', 'join'].includes(mode)) return false;
    const next = mode === 'toggle' ? !this._split : mode === 'split';
    if (next === this._split) return true;
    this._split = next;
    this._morphNext = true;
    this._draw();
    return true;
  }

  /**
   * Follow the container's size (sidebar, edit mode, rotation). ECharts fills
   * its container; sizes fitted to the card (radar, half gauges) are built again.
   * @private
   * @param {HTMLElement} container
   */
  _observeChartSize(container) {
    this._resizeObserverChart?.disconnect();
    const box = container.parentElement ?? container;
    let last = [box.offsetWidth, box.offsetHeight];
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    let timer;
    const chart = this._chart;
    this._resizeObserverChart = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const size = [box.offsetWidth, box.offsetHeight];
        if (!this._chart || this._chart !== chart || !this._chartReady) return;
        // 2 px hysteresis absorbs sub-pixel jitter (see LCARdSCard._setupAutoSizing)
        if (!size[0] || !size[1] || (Math.abs(size[0] - last[0]) < 2 && Math.abs(size[1] - last[1]) < 2)) return;
        last = size;
        this._chart.resize();
        this._draw();
      }, 100);
    });
    this._resizeObserverChart.observe(box);
  }

  /**
   * Build the ECharts option from config, theme and data.
   * @private
   * @param {number} width - Container width in pixels
   * @param {number} height - Container height in pixels
   * @returns {Record<string, any>}
   */
  /**
   * The URL of an image fill (style.fill.image): a path or URL as given (against the
   * bundle for /lcards/...), a built-in image or a Home Assistant media item once
   * resolved (null until then; the chart is drawn again when it is).
   * @param {string} src
   * @returns {string|null}
   * @private
   */
  _fillImageUrl(src) {
    if (!src.startsWith('builtin:') && !src.startsWith('media-source://')) return bundleUrl(src);
    if (this._fillImage?.src === src) return this._fillImage.url;
    this._fillImage = { src, url: null };
    resolveAssetFileUrl(src, 'image').then((url) => {
      if (this._fillImage?.src !== src) return;
      this._fillImage.url = url;
      // resolved while the chart was still being made (its first options were built
      // without the image): draw again once it is ready
      if (this._chartReady) this._draw({ replace: true });
      else this._redrawWhenReady = true;
    }).catch((e) => lcardsLog.warn(`[LCARdSChart] fill image ${src}: ${e.message}`));
    return null;
  }

  _buildChartOptions(width = 400, height = 200) {
    const tm = this._singletons?.themeManager;
    // Theme defaults < card style (with rule patches): user config always wins
    const tokensRead = [];
    const userStyle = this._styleWithTemplates(this._getMergedStyleWithRules(this.config.style || {}));
    const defaults = tm ? chartStyleDefaults(path => { tokensRead.push(path); return tm.getToken(path); }, userStyle) : {};
    const style = deepMerge(defaults, userStyle);
    this._trackChartDefaults(defaults, userStyle, tokensRead);
    // an image fill names a file as the other editors do (builtin:, media-source://, a path):
    // ECharts gets its URL, once resolved (_fillImageUrl)
    const image = style.fill?.type === 'image' ? style.fill?.image : undefined;
    if (typeof image === 'string' && image) {
      const url = this._fillImageUrl(image);
      style.fill = { ...style.fill, image: url ?? '' };
    }

    if (!chartBuilder) throw new Error('chart code not loaded');
    // (a series whose `visible` says no is left out of this draw, with its points; it still loads)
    const shown = this._series.map((s) => this._sourceShown(s));
    const all = shown.every(Boolean);
    const { nights, valueBands } = this._placeBandsNow();
    return chartBuilder.buildChartOptions({
      config: this.config,
      style,
      series: all ? this._displaySeries() : this._displaySeries().filter((_, i) => shown[i]),
      points: all ? this._seriesPoints : this._series.map((_, i) => this._seriesPoints[i]).filter((_, i) => shown[i]),
      span: this._fetcher?.span,
      size: [width, height],
      hass: this.hass,
      resolveStyle: tm ? (st) => resolveThemeTokensRecursive(st, tm) : undefined,
      // a theme on the chart's view or section sets the CSS variables its colours read
      element: this,
      timeline: this._timelineContext(),
      bands: [...this._bands, ...nights.bands],
      bandPoints: [...this._bands.map((_, i) => this._bandPoints[i]), ...nights.points],
      valueBands,
      cursorBearing: this._cursorBearing(),
      reducedMotion: prefersReducedMotion(),
      split: this._split
    });
  }

  /**
   * Where the wind blows from at the cursor's time, for a wind rose with a `cursor`: a place's
   * wind then (recorded, now or forecast), an entity's as it was recorded.
   * @returns {number | null} degrees, null when it is not known
   * @private
   */
  _cursorBearing() {
    const { chart_type: type, chart_variant: variant, cursor } = this.config ?? {};
    if (type !== 'polarBar' || variant !== 'wind_rose' || !cursor || typeof cursor !== 'object') return null;
    const time = Date.now() + (Number(cursor.offset) || 0) * 3_600_000, direction = this._series[0];
    if (direction?.place) return bearingDegrees(this._places?.weatherAt(direction.place, time)?.state?.attributes?.[direction.attribute ?? 'wind_bearing']);
    // (nothing says where the wind of an entity will blow from; a minute more than now is still now)
    if (time > Date.now() + 60_000) return null;
    const points = this._seriesPoints[0] ?? [], next = points.findIndex((p) => p.t > time);
    return bearingDegrees(points[next < 0 ? points.length - 1 : next - 1]?.v);
  }

  /**
   * The nights of the places the state bands name, over the chart's window, and the value bands
   * with their values: a place's are the day's normal low and high, where a source reports them.
   * @returns {{ nights: ReturnType<typeof nightBands>, valueBands: any[] }}
   * @private
   */
  _placeBandsNow() {
    const consoleId = this.config?.console;
    const read = (/** @type {string} */ key) => (typeof consoleId === 'string' && consoleId ? window.lcards?.core?.consoleStateService?.get?.(consoleId, key) : undefined);
    const known = (/** @type {string} */ id) => !!this._places?.get(id);
    const span = this._fetcher?.span;
    const values = Array.isArray(this.config?.value_bands) ? this.config.value_bands : [];
    return {
      nights: nightBands(span ? placeBands(this.config?.state_bands, read, known) : [], (id) => this._places.sun(id, span?.start ?? 0, span?.end ?? 0)),
      valueBands: [
        ...values.filter((/** @type {any} */ b) => b && !readsPlace(b)),
        ...placeBands(values, read, known).map((band) => {
          const now = this._places.weatherAt(band.place)?.state?.attributes;
          return { ...band, min: now?.normal_low, max: now?.normal_high };
        })
      ]
    };
  }

  /**
   * Provenance: the chart's theme defaults, for each style field the config
   * doesn't set ('built-in'), and the theme tokens they came from.
   * @private
   */
  _trackChartDefaults(defaults, userStyle, tokensRead) {
    const tracker = this._provenanceTracker;
    if (!tracker) return;
    tracker.clearRuntime('built-in');
    const walk = (node, user, path) => {
      if (node && typeof node === 'object' && !Array.isArray(node)) {
        for (const [k, v] of Object.entries(node)) walk(v, user?.[k], `${path}.${k}`);
      } else if (user === undefined) {
        tracker.trackRuntime(path, 'built-in', node, { from: 'chart theme defaults' });
      }
    };
    walk(defaults, userStyle, 'style');
    for (const token of new Set(tokensRead)) this._trackTokenUse(token, ['style (chart defaults)']);
  }

  /**
   * Config changed (editor, YAML, Studio): tear down the chart and reload
   * series with the new config.
   * @override
   */
  setConfig(config) {
    this._destroyChart();
    // ApexCharts-era style keys are converted in memory (legacy series are
    // normalised where they are read, chart-sources.js); the editor writes the
    // conversion back when the user saves.
    super.setConfig(migrateChartStyle(config).config);
    // a new config opens as it says (split.start); the toggle isn't saved
    this._split = this._splitStart = this.config?.split?.start === true;

    if (this._firstUpdateDone && this.isConnected) {
      this._startLoading();
    }
  }

  /**
   * Take the chart down so the next load builds it again with the
   * current series (a config change, or a target source whose entities changed).
   * @private
   */
  _destroyChart() {
    this._stopTracerBeat();
    this._tracerSeen = null;
    this._leaveSyncGroup();
    this._resizeObserverChart?.disconnect();
    this._resizeObserverChart = null;
    // (it watches the container of this chart: the next one, with a container of its own, must wait for that)
    this._sizeWait?.disconnect();
    this._sizeWait = null;
    this._chart?.dispose();
    this._chart = null;
    this._zoomed = false;
    this._chartReady = false;
    this._chartInitialized = false;
    this._chartGeneration++;
    this._stateColorer = null;
  }

  /**
   * Render the chart card
   * @protected
   */
  _renderCard() {
    // card picker: a picture of a real chart (the picker has no history to draw)
    if (this._checkForAncestor(['hui-card-picker'])) {
      return renderPickerPicture('chart', 'A chart: a temperature area, a smoothed line and a comfort threshold');
    }
    if (this._showPlaceholder()) {
      // sources that take their entity from a console key, and the key names none (a place with no
      // weather entity): nothing to draw, which is not a chart still to be set up
      if (sourceEntityKeys(this.config).length) {
        return html`<div class="lcards-card-container"><div class="chart-overlay chart-empty" data-empty="entity">No data</div></div>`;
      }
      return this._renderPreview();
    }

    // Keep .chart-container mounted while the chart exists: ECharts owns its
    // children. Loading and error states are overlays.
    const problems = [
      chartVariantProblem(this._series, this.config, (id) => this.getEntityState(id)),
      ...this._series.map(s => arrayChartProblem(s, this.config.chart_type || 'line'))
    ].filter(Boolean);
    return html`
      <div class="lcards-card-container">
        <div class="chart-container"></div>
        ${this.config?.style?.markers?.tracer ? html`<canvas class="tracer-layer" aria-hidden="true"></canvas>` : ''}
        <div class="chart-chips">
          ${this._zoomed && !this.config.style?.display?.toolbar
            ? html`<button class="reset-zoom" type="button" @click=${() => { this._playSound('card_tap'); this._resetZoom(); }}>Reset zoom</button>`
            : ''}
          ${this._chartReady && this.config.split?.chip !== false && this.canSplit()
            ? html`<button class="split-toggle" type="button" aria-pressed=${this._split ? 'true' : 'false'}
                @click=${() => { this._playSound('card_tap'); this.setSplit('toggle'); }}>${this._split ? 'Join' : 'Split'}</button>`
            : ''}
        </div>
        ${this._error || problems.length
          ? html`<div class="chart-overlay chart-error">${this._error ?? problems[0]}</div>`
          : !this._dataArrived
            ? html`<div class="chart-overlay chart-loading">Loading chart data...</div>`
            : this._noData
              ? html`<div class="chart-overlay chart-empty" data-empty="values">No data</div>`
              : ''}
      </div>
    `;
  }

  /**
   * The placeholder while a chart has no series: its type's picture (the one the Chart
   * Studio shows, /lcards/images/chart-types/) dimmed, and a caption saying what to do.
   * @private
   */
  _renderPreview() {
    const type = chartTypeOf(this.config);
    const variant = chartVariantOf(this.config);
    // the Chart Studio's file names (chartPictureName in src/charts/chart-type-samples.js,
    // not imported: it brings the sample configs into the main chunk)
    const file = variant && variant !== CHART_TYPE_VARIANTS[type]?.[0] ? `${type}--${variant}` : type;
    // the Chart Studio's names where the config word reads differently
    const NAMES = { rangeBar: 'timeline', polarBar: '24-hour clock', bar3D: '3D skyline', surface: '3D surface', scatter3D: '3D scatter', gauge: 'gauge' };
    const word = variant && variant !== CHART_TYPE_VARIANTS[type]?.[0] ? variant : type;
    const words = NAMES[word] ?? word.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const seriesColor = this.config.style?.colors?.series?.[0];
    const accent = typeof seriesColor === 'string' && !seriesColor.startsWith('theme:')
      ? `--preview-accent: ${seriesColor}`
      : '';
    return html`
      <div class="lcards-card-container chart-placeholder" style=${accent}>
        <img class="placeholder-picture" src=${bundleUrl(`/lcards/images/chart-types/${file}.webp`)} alt=""
          loading="lazy" decoding="async"
          @error=${(/** @type {Event} */ e) => { /** @type {HTMLElement} */ (e.target).hidden = true; }}>
        <div class="placeholder-caption">
          <span class="placeholder-cap"></span>
          <span class="placeholder-text">
            <span class="placeholder-title">${words} chart</span>
            <span class="placeholder-hint">Add a series to show data</span>
          </span>
        </div>
      </div>
    `;
  }

  /**
   * Cleanup on disconnect (called by LCARdSCard.disconnectedCallback()).
   * _onConnected() resumes loading if the card comes back.
   * @protected
   */
  _onDisconnected() {
    unregisterChartCard(this);
    this._stopTracerBeat();
    this._stopWatchingDrawVisibility();
    this._leaveSyncGroup();
    this._stopLoading();
    this._resizeObserverChart?.disconnect();
    this._resizeObserverChart = null;
    this._sizeWait?.disconnect();
    this._sizeWait = null;

    this._chart?.dispose();
    this._chart = null;
    this._zoomed = false;

    this._chartReady = false;
    this._chartInitialized = false;
    this._chartGeneration++;
    this._dataArrived = false;


    super._onDisconnected();
  }

  /**
   * Get card size for HA layout
   * @protected
   */
  _getCardSize() {
    return Math.ceil((this._configPx(this.config?.height) || 200) / 50);
  }

  getGridOptions() {
    const go = this.config.grid_options || {};
    return {
      columns: go.columns ?? 6,
      rows: go.rows ?? 4,
      min_columns: 4,
      min_rows: 2,
    };
  }

  /**
   * Get stub config for GUI editor preview
   * @static
   */
  static getStubConfig() {
    return {
      type: 'custom:lcards-chart',
      chart_type: 'line'
      // No sources: the card picker shows the static preview
    };
  }

  /**
   * Get config element (editor) for Home Assistant GUI
   * @static
   */
  static async getConfigElement() {
    // Editors load on demand (HA awaits getConfigElement), keeping them out of
    // the bundle every dashboard loads.
    await loadChunk(() => import('../editor/cards/lcards-chart-editor.js'));
    return document.createElement('lcards-chart-editor');
  }

  /**
   * Register schema with CoreConfigManager
   * Called by lcards.js after core initialization
   * @static
   */
  static registerSchema() {
    const configManager = window.lcards?.core?.configManager;

    if (!configManager) {
      lcardsLog.error('[LCARdSChart] CoreConfigManager not available for schema registration');
      return;
    }

    // Register behavioral defaults (chart_type, height; the x-axis type is
    // picked per chart type when unset, so it is not a default here)
    configManager.registerCardDefaults('chart', { ...CHART_CARD_DEFAULTS });

    // Use static import (no .then() needed)
    const schema = getChartSchema({
        availableAnimationPresets: [
            'lcars_standard',
            'lcars_dramatic',
            'lcars_minimal',
            'lcars_realtime',
            'lcars_alert',
            'none'
        ]
    });

    configManager.registerCardSchema('chart', schema, { version: __LCARDS_VERSION__ });
    lcardsLog.debug('[LCARdSChart] Registered nested schema with CoreConfigManager');
  }
}

// NOTE: Card registration (customElements.define and window.customCards) handled in src/lcards-main.js
