/**
 * The one place an ECharts instance is touched. The chart card, the chart
 * studio, the processor preview and the docs demos create a ChartHost and give
 * it options; nothing else reads ECharts internals.
 *
 * - Zoom: drag on the plot (mouse; touch keeps scrolling), pinch, ctrl+wheel.
 *   A zoomed chart keeps its zoom through data updates until reset.
 * - Sync: hover time and zoom window in and out (chart-sync-group.js decides who hears them).
 * - 3D (grid3D): drag turns the scene, ctrl+wheel and pinch zoom it, a plain
 *   wheel scrolls the dashboard, a tap shows the tooltip; the camera the user
 *   chose stays through updates.
 * - Locale: month and day names from Home Assistant's language.
 *
 * @module charts/echarts/chart-host
 */

import { loadECharts } from './loader.js';
import { lcardsLog } from '../../utils/lcards-logging.js';

/** The cursor's series (chart-options-builder.js CURSOR_SERIES_ID), and the notes the chart writes into its plot */
const CURSOR_ID = 'lcards-cursor';
const NOTE_RANGE = 'lcards-note-range';
const NOTE_NO_DATA = 'lcards-note-no-data';

const ZOOM_ID = 'lcards-zoom';
const TOUCH_EVENTS = ['touchstart', 'touchmove', 'touchend'];
const POINTER_TIME_EVENTS = ['pointerdown', 'pointermove', 'pointerleave'];
/** How much wider a 3D scatter dot answers a pointer that missed every dot. */
const POINT_HIT_SCALE = 4;

/**
 * ECharts locale (time names) in Home Assistant's language; ECharts fills the rest from English.
 * @param {any} hass
 */
export function chartLocale(hass) {
  const lang = hass?.locale?.language ?? 'en';
  /** @param {Intl.DateTimeFormatOptions} options @param {Date} date */
  const name = (options, date) => {
    try {
      return new Intl.DateTimeFormat(lang, options).format(date);
    } catch {
      return new Intl.DateTimeFormat('en', options).format(date);
    }
  };
  const months = Array.from({ length: 12 }, (_, m) => new Date(2021, m, 1));
  // 3 Jan 2021 is a Sunday: ECharts counts days of the week from Sunday
  const days = Array.from({ length: 7 }, (_, d) => new Date(2021, 0, 3 + d));
  return {
    time: {
      month: months.map((d) => name({ month: 'long' }, d)),
      monthAbbr: months.map((d) => name({ month: 'short' }, d)),
      dayOfWeek: days.map((d) => name({ weekday: 'long' }, d)),
      dayOfWeekAbbr: days.map((d) => name({ weekday: 'short' }, d))
    }
  };
}

/**
 * Load the chart's web font before drawing: canvas text does not make the
 * browser fetch a font the way DOM text does, so without this an Antonio chart
 * draws in the fallback. Waits at most `timeout` ms (a missing font never blocks).
 * @param {string|undefined} fontFamily - CSS font-family list
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
export async function loadChartFont(fontFamily, timeout = 1500) {
  const fonts = typeof document !== 'undefined' ? /** @type {any} */ (document).fonts : null;
  if (!fonts?.load || !fontFamily) return;
  const families = String(fontFamily).split(',').map((f) => f.trim()).filter((f) => f && !/^(sans-serif|serif|monospace|system-ui)$/i.test(f));
  const loads = families.slice(0, 2).map((family) => fonts.load(`12px ${/["']/.test(family) ? family : `"${family}"`}`).catch(() => null));
  await Promise.race([Promise.all(loads), new Promise((resolve) => setTimeout(resolve, timeout))]);
}

export class ChartHost {
  /**
   * Load what a chart of this type needs (the ECharts chunks and its font) before there is
   * an element to draw in: a chart that waits for its size (a closed layout area) then starts
   * without the load in the way.
   * @param {{chartType?: string, variant?: string, renderer?: 'canvas'|'svg', fontFamily?: string}} [options]
   * @returns {Promise<void>}
   */
  static async preload({ chartType, variant, renderer = 'canvas', fontFamily } = {}) {
    await Promise.all([loadECharts(chartType, { renderer, variant }), loadChartFont(fontFamily)]);
  }

  /**
   * Load ECharts (and the modules the chart type needs) and create a chart in `el`.
   * @param {HTMLElement} el
   * The caller's `isCurrent()` is asked after the code loads: a caller that has
   * moved on (a newer config, a disconnect) gets null and no chart is made, so
   * a stale create never touches the element a newer chart now owns.
   * @param {{chartType?: string, variant?: string, renderer?: 'canvas'|'svg', hass?: any, onZoomChange?: (zoomed: boolean) => void, fontFamily?: string, isCurrent?: () => boolean}} [options]
   *   variant: the config's chart_variant (a variant can load other modules)
   * @returns {Promise<ChartHost|null>}
   */
  static async create(el, { chartType, variant, renderer = 'canvas', hass, onZoomChange, fontFamily, isCurrent } = {}) {
    const [echarts] = await Promise.all([loadECharts(chartType, { renderer, variant }), loadChartFont(fontFamily)]);
    if (isCurrent && !isCurrent()) return null;
    return new ChartHost(echarts, el, { renderer, hass, onZoomChange });
  }

  /**
   * @param {any} echarts - the echarts/core namespace
   * @param {HTMLElement} el
   * @param {{renderer?: 'canvas'|'svg', hass?: any, onZoomChange?: (zoomed: boolean) => void}} options
   */
  constructor(echarts, el, { renderer = 'canvas', hass, onZoomChange } = {}) {
    this.echarts = echarts;
    this.el = el;
    // ECharts keeps one instance per element and would hand back an old one:
    // a chart made here replaces whatever was left on it
    echarts.getInstanceByDom(el)?.dispose();
    this.chart = echarts.init(el, null, { renderer, locale: chartLocale(hass) });
    this.disposed = false;
    this._onZoomChange = onZoomChange;
    this._zoomed = false;
    /** @type {{min: number, max: number}|null} the zoom window to keep through updates */
    this._keptZoom = null;
    this._hasZoom = false;
    this._dragToZoom = false;
    this._axisTooltip = true;
    this._touch = false;
    this._remote = 0;
    /** @type {Array<(window: {min: number, max: number}|null) => void>} */
    this._zoomListeners = [];

    this.chart.on('datazoom', () => this._zoomChanged());
    // The heading over lines that compare sources is no line of its own: a tap on it shows them all again
    this.chart.on('legendselectchanged', (/** @type {any} */ event) => {
      const heading = /** @type {any} */ (this.chart.getOption())?.series?.find((/** @type {any} */ s) => s?.id === 'heading')?.name;
      if (heading !== undefined && event?.name === heading) this.chart.dispatchAction({ type: 'legendAllSelect' });
    });
    // Touch drags scroll the page; drag-to-zoom is for mice and pens.
    this._onPointerDown = (/** @type {PointerEvent} */ event) => {
      const touch = event.pointerType === 'touch';
      if (touch !== this._touch) {
        this._touch = touch;
        this._updateDragToZoom();
      }
    };
    el.addEventListener('pointerdown', this._onPointerDown, { capture: true, passive: true });
    // A plain wheel over a 3D scene scrolls the dashboard (echarts-gl would zoom
    // and hold the page still); ctrl+wheel still zooms it, as on the other charts.
    this._onWheel = (/** @type {WheelEvent} */ event) => {
      if (!event.ctrlKey && this._camera()) event.stopPropagation();
    };
    el.addEventListener('wheel', this._onWheel, { capture: true, passive: true });
    // echarts-gl finds the bar or point under the pointer from the event's
    // offsetX/offsetY, which touch events don't have: a tap showed no tooltip.
    // Give them the touch's place in the chart before echarts-gl sees them.
    this._onTouch = (/** @type {TouchEvent} */ event) => {
      const touch = event.changedTouches?.[0];
      if (!touch || !this._camera()) return;
      const rect = this.el.getBoundingClientRect();
      for (const [key, value] of [['offsetX', touch.clientX - rect.left], ['offsetY', touch.clientY - rect.top]]) {
        Object.defineProperty(event, key, { value, configurable: true });
      }
    };
    for (const type of TOUCH_EVENTS) el.addEventListener(type, this._onTouch, { capture: true, passive: true });
    // The time under the pointer, for the popup: ECharts hands a popup the nearest point of each
    // series, however far off, so a series with no data at that time would show its last value.
    // (capture: before ECharts works the popup out for the same move)
    /** @type {number|null} */
    this._pointerTime = null;
    this._overPlot = false;
    /** @type {((time: number|null) => void)|null} */
    this._hoverCallback = null;
    this._onPointerTime = (/** @type {PointerEvent} */ event) => {
      this._pointerTime = event.type === 'pointerleave' ? null : this._timeAt(event.clientX - this.el.getBoundingClientRect().left);
      // (ECharts reports no move while the nearest point stays the same: the others are told all the same)
      if (this._overPlot && this._pointerTime !== null && event.type === 'pointermove') this._hoverCallback?.(this._pointerTime);
    };
    for (const type of POINTER_TIME_EVENTS) el.addEventListener(type, this._onPointerTime, { capture: true, passive: true });
  }

  /** @private The x axis value at a px from the chart's left edge (null without a cartesian x axis) @param {number} x @returns {number|null} */
  _timeAt(x) {
    try {
      const value = this.chart.convertFromPixel({ xAxisIndex: 0 }, x);
      return typeof value === 'number' && Number.isFinite(value) ? value : null;
    } catch {
      return null;
    }
  }

  /**
   * Draw an option. Merge mode by default (data and colour updates keep the
   * chart's state); `replace` for a different structure (rule patches).
   * A zoomed chart keeps its zoom window.
   * @param {Record<string, any>} option
   * @param {{replace?: boolean}} [opts]
   */
  setOption(option, { replace = false } = {}) {
    if (this.disposed) return;
    option = this._keepCamera(option);
    const zoom = this._zoomed ? this._keptZoom : null;
    this._hasZoom = Array.isArray(option.dataZoom) && option.dataZoom.some((z) => z.id === ZOOM_ID);
    if (option.tooltip) this._axisTooltip = option.tooltip.trigger === 'axis';
    // each entry of an axis popup is told the pointer's own time (see _pointerTime)
    const format = option.tooltip?.formatter;
    if (this._axisTooltip && typeof format === 'function') {
      option = { ...option, tooltip: { ...option.tooltip, formatter: (/** @type {any} */ params, /** @type {any[]} */ ...rest) => {
        const time = this._pointerTime;
        const list = Array.isArray(params) ? params : [params];
        return format(time === null ? params : list.map((p) => ({ ...p, pointerTime: time })), ...rest);
      } } };
    }
    // not ECharts': what the chart writes into its own plot (the scale's range, where its data ends)
    if ('lcardsNotes' in option) {
      const { lcardsNotes, ...rest } = option;
      this._notes = lcardsNotes ?? null;
      option = rest;
    } else if (replace) this._notes = null;
    this._readSeries(option.series, true);
    // a replace drops the global cursor along with the toolbox
    if (replace) { this._dragToZoom = false; this._notesKey = ''; }
    this._withRemote(() => {
      this.chart.setOption(option, replace ? { notMerge: true } : { replaceMerge: ['series'] });
      this._dragByDistance();
      this._widenPointHits();
      if (zoom && this._hasZoom) {
        this.chart.dispatchAction({ type: 'dataZoom', dataZoomId: ZOOM_ID, startValue: zoom.min, endValue: zoom.max });
      }
    });
    this._updateDragToZoom();
    this._writeNotes();
  }

  /**
   * What the series given say about the data: the first and last time of what is plotted (not the
   * cursor's own series), and where the cursor stands.
   * @private
   * @param {any} series @param {boolean} whole - the whole list (a patch names only what it changes)
   */
  _readSeries(series, whole) {
    if (!Array.isArray(series)) return;
    let min = Infinity, max = -Infinity, most = 0;
    for (const s of series) {
      if (s?.id === CURSOR_ID) {
        const at = Number(s.markLine?.data?.[0]?.xAxis);
        this._cursorTime = Number.isFinite(at) ? at : null;
        continue;
      }
      if (!whole || !Array.isArray(s?.data) || s.silent) continue;
      let count = 0;
      for (const item of s.data) {
        const x = Number(Array.isArray(item) ? item[0] : Array.isArray(item?.value) ? item.value[0] : NaN);
        if (!Number.isFinite(x)) continue;
        count++;
        if (x < min) min = x;
        if (x > max) max = x;
      }
      most = Math.max(most, count);
    }
    // (a time is "past the data" from one step beyond its last point: the points' own spacing)
    if (whole) this._dataWindow = most > 1 && max > min ? { min, max, step: (max - min) / (most - 1) } : null;
  }

  /**
   * Whether a time lies past what this chart has data for (before its first point or after its last).
   * @param {number} time
   * @returns {boolean}
   */
  pastData(time) {
    const data = this._dataWindow;
    return !!data && (time > data.max + data.step || time < data.min - data.step);
  }

  /**
   * Write the chart's own notes into its plot: the scale's range in the top right corner (over the plot when the names stand there)
   * (style.yaxis.show_range), and, while the cursor stands past the data, where the data ends; else, where a forecast ends before the chart does, when.
   * Written again only when a text or the plot's place changed.
   * @private
   */
  _writeNotes() {
    if (this.disposed) return;
    const notes = this._notes;
    const rect = notes ? this.plotRect() : null;
    /** @type {Array<Record<string, any>>} */
    const elements = [];
    const text = (/** @type {string} */ id, /** @type {string} */ words, /** @type {number} */ y, /** @type {string} */ vertical, x = /** @type {any} */ (rect).x + /** @type {any} */ (rect).width - 4, align = 'right') => ({
      id, type: 'text', silent: true, z: 6, x, y,
      style: { text: words, fill: notes.color, font: `${notes.fontSize}px ${notes.fontFamily}`, textAlign: align, textVerticalAlign: vertical }
    });
    if (notes && rect) {
      if (notes.range) {
        let extent = null;
        try { extent = this.chart.getModel()?.getComponent('yAxis', 0)?.axis?.scale?.getExtent?.(); } catch { /* no value axis */ }
        if (Array.isArray(extent) && extent.every(Number.isFinite) && extent[1] > extent[0]) elements.push(text(NOTE_RANGE, notes.range(extent[0], extent[1]), notes.above ? rect.y - 6 : rect.y + 2, notes.above ? 'bottom' : 'top'));
      }
      const data = this._dataWindow;
      if (notes.noData && data && this._cursorTime !== null && this._cursorTime !== undefined && this._cursorTime > data.max + data.step) {
        // (it ends before the cursor's line, so the line never runs through it: the room there is past the data)
        const at = this.chart.convertToPixel({ xAxisIndex: 0 }, this._cursorTime);
        const right = rect.x + rect.width - 4;
        elements.push(text(NOTE_NO_DATA, notes.noData(data.max), rect.y + rect.height - 3, 'bottom', Number.isFinite(at) ? Math.min(right, Math.round(at) - 8) : right));
      } else if (notes.ends && (notes.last ?? data?.max)) {
        // (the forecast ends well before the chart does: said in the empty room after it, where the words fit)
        const last = notes.last ?? /** @type {any} */ (data).max;
        const words = last > Date.now() ? notes.ends(last) : '';
        const at = Math.round(this.chart.convertToPixel({ xAxisIndex: 0 }, last)) + 12;
        if (words && Number.isFinite(at) && rect.x + rect.width - at > words.length * notes.fontSize * 0.5) elements.push(text(NOTE_NO_DATA, words, rect.y + rect.height - 3, 'bottom', at, 'left'));
      }
    }
    const key = JSON.stringify(elements.map((e) => [e.id, e.style.text, e.x, e.y, e.style.fill, e.style.font]));
    const was = this._notesKey ?? '[]';
    if (key === was) return;
    this._notesKey = key;
    // (the two notes by id: one that has nothing to say any more is taken away; ECharts throws on one that was never there)
    const drawn = JSON.parse(was || '[]').map((/** @type {any[]} */ e) => e[0]).filter((/** @type {string} */ id) => !elements.some((e) => e.id === id));
    const all = [...elements, ...drawn.map((/** @type {string} */ id) => ({ id, $action: 'remove' }))];
    // (nothing drawn and nothing to say: no redraw for it)
    if (!all.length) return;
    this._withRemote(() => { try { this.chart.setOption({ graphic: all }); } catch (error) { lcardsLog.debug('[ChartHost] notes', error); } });
    this._widenPointHits();
  }

  /**
   * Change part of what is drawn and leave the rest: a plain merge, series by id. For a small
   * change to one series (the cursor's line); `setOption` replaces the series list as a whole.
   * @param {Record<string, any>} option
   */
  patch(option) {
    if (this.disposed) return;
    this._readSeries(option.series, false);
    this._withRemote(() => this.chart.setOption(option));
    this._writeNotes();
  }

  /**
   * Stop or start the chart's animations (off screen: the live point's ripple
   * would repaint every frame for nobody).
   * @param {boolean} paused
   */
  setPaused(paused) {
    if (this.disposed) return;
    const animation = this.chart.getZr()?.animation;
    if (!animation || !!this._paused === paused) return;
    this._paused = paused;
    if (paused) animation.pause();
    else animation.resume();
  }

  /**
   * A series' data points as pixels in the chart, on its own grid (a split chart's
   * cell), and that grid's plot box (the tracer draws over the chart with them).
   * @param {string} seriesId
   * @param {Array<[number, number]>} coords - data values
   * @returns {{pixels: Array<[number, number]>, clip: {x: number, y: number, width: number, height: number}|null}|null}
   */
  seriesPixels(seriesId, coords) {
    if (this.disposed) return null;
    try {
      const pixels = /** @type {Array<[number, number]>} */ (coords.map((c) => this.chart.convertToPixel({ seriesId }, c)).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])));
      const series = this.chart.getModel()?.getSeries?.().find((/** @type {any} */ m) => m.id === seriesId);
      const rect = series?.coordinateSystem?.getArea?.() ?? null;
      return { pixels, clip: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null };
    } catch {
      return null;
    }
  }

  /** Follow the container's size. */
  resize() {
    if (this.disposed) return;
    this.chart.resize();
    this._widenPointHits();
    this._writeNotes();
  }

  /** Whether the user has zoomed in. */
  isZoomed() {
    return this._zoomed;
  }

  /** Back to the whole window. */
  resetZoom() {
    if (this.disposed || !this._hasZoom) return;
    this.chart.dispatchAction({ type: 'dataZoom', dataZoomId: ZOOM_ID, start: 0, end: 100 });
  }

  /**
   * The x range shown now (the zoom window, else the axis): wall-clock values on a time axis.
   * @returns {{min: number, max: number}|null}
   */
  xWindow() {
    try {
      const extent = this.chart.getModel()?.getComponent('xAxis', 0)?.axis?.scale?.getExtent?.();
      if (Array.isArray(extent) && Number.isFinite(extent[0]) && Number.isFinite(extent[1]) && extent[1] > extent[0]) {
        return { min: extent[0], max: extent[1] };
      }
    } catch {
      // no cartesian x axis
    }
    return null;
  }

  /**
   * The plot area in px, relative to the chart element.
   * @returns {{x: number, y: number, width: number, height: number}|null}
   */
  plotRect() {
    try {
      const rect = this.chart.getModel()?.getComponent('grid', 0)?.coordinateSystem?.getRect?.();
      if (rect && rect.width > 0 && rect.height > 0) return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    } catch {
      // no grid
    }
    return null;
  }

  /**
   * Show another chart's hover time here: the crosshair and tooltip at that
   * time, or nothing when it is outside this chart's window (null hides).
   * @param {number|null} time
   */
  showTime(time) {
    if (this.disposed) return;
    const rect = this.plotRect();
    const window = this.xWindow();
    // (nor past its data: the pointer would stand at the last point, as if that were the time asked for)
    if (time === null || !rect || !window || time < window.min || time > window.max || this.pastData(time)) {
      this._withRemote(() => {
        this.chart.dispatchAction({ type: 'hideTip' });
        this.chart.dispatchAction({ type: 'updateAxisPointer', currTrigger: 'leave' });
      });
      return;
    }
    const x = this.chart.convertToPixel({ xAxisIndex: 0 }, time);
    if (!Number.isFinite(x)) return;
    this._pointerTime = time;
    const y = rect.y + rect.height / 2;
    // An axis tooltip shows every series at that time; a chart with a tooltip per
    // item (timelines) shows the time as its axis line only.
    this._withRemote(() => {
      // (ECharts keeps a popup whose nearest points have not changed, without asking what it says
      // again: put away first, the popup is written for this time)
      if (this._axisTooltip) this.chart.dispatchAction({ type: 'hideTip' });
      this.chart.dispatchAction(this._axisTooltip
        ? { type: 'showTip', x, y }
        : { type: 'updateAxisPointer', currTrigger: 'mousemove', x, y });
    });
  }

  /**
   * Hover time on this chart (the axis pointer's x value), null when the pointer leaves.
   * Times shown because another chart asked (showTime) are not reported.
   * @param {(time: number|null) => void} callback
   */
  onHoverTime(callback) {
    this.chart.on('updateAxisPointer', (/** @type {any} */ event) => {
      if (this._remote) return;
      const info = (event?.axesInfo ?? []).find((/** @type {any} */ a) => a.axisDim === 'x');
      // (the pointer's own time where it is known: the axis value is the nearest point's, and past
      // the data's end it stays there while the pointer moves on)
      this._overPlot = !!info && Number.isFinite(info.value);
      callback(this._overPlot ? (this._pointerTime ?? info.value) : null);
    });
    this.chart.getZr().on('globalout', () => {
      this._overPlot = false;
      if (!this._remote) callback(null);
    });
    this._hoverCallback = callback;
  }

  /**
   * Zoom window changes made here (null: reset), for a sync_group.
   * @param {(window: {min: number, max: number}|null) => void} callback
   */
  onZoom(callback) {
    this._zoomListeners.push(callback);
  }

  /**
   * Zoom to a window another chart chose (null: reset).
   * @param {{min: number, max: number}|null} window
   */
  applyZoom(window) {
    if (this.disposed || !this._hasZoom) return;
    this._withRemote(() => this.chart.dispatchAction(window
      ? { type: 'dataZoom', dataZoomId: ZOOM_ID, startValue: window.min, endValue: window.max }
      : { type: 'dataZoom', dataZoomId: ZOOM_ID, start: 0, end: 100 }));
  }


  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.el.removeEventListener('pointerdown', this._onPointerDown, { capture: true });
    this.el.removeEventListener('wheel', this._onWheel, { capture: true });
    for (const type of TOUCH_EVENTS) this.el.removeEventListener(type, this._onTouch, { capture: true });
    for (const type of POINTER_TIME_EVENTS) this.el.removeEventListener(type, this._onPointerTime, { capture: true });
    try {
      this.chart.dispose();
    } catch (error) {
      lcardsLog.warn('[ChartHost] dispose failed:', error);
    }
  }

  /**
   * @private The 3D scene's camera control (echarts-gl's OrbitControl), null without one.
   * @returns {any}
   */
  _camera() {
    try {
      const views = /** @type {any} */ (this.chart)._componentsViews ?? [];
      return views.find((/** @type {any} */ v) => v?.type === 'grid3D')?._control ?? null;
    } catch {
      return null;
    }
  }

  /**
   * @private A drag turns the 3D scene by how far the pointer moved. echarts-gl
   * makes each move a speed and applies the last one once a frame, so with
   * several moves a frame (a fast mouse, a high refresh rate) most of the drag
   * was lost and the pointer had to cross the screen to turn the scene a little.
   * Across the chart's width is half a turn, its height a quarter (up and down).
   * Panning and zooming stay echarts-gl's.
   */
  _dragByDistance() {
    const control = this._camera();
    if (!control || control.__lcardsDrag) return;
    control.__lcardsDrag = true;
    const own = control._mouseMoveHandler;
    // swapped before any mousedown (which subscribes to whatever is here); mouseup unsubscribes the same
    control._mouseMoveHandler = (/** @type {any} */ e) => {
      if (control._mode !== 'rotate' || control._isAnimating?.()) return own(e);
      if (e.target?.__isGLToZRProxy) return;
      const width = control.zr.getWidth() || 1;
      const height = control.zr.getHeight() || 1;
      control.setBeta(control.getBeta() - ((e.offsetX - control._mouseX) / width) * 180);
      control.setAlpha(control.getAlpha() + ((e.offsetY - control._mouseY) / height) * 90);
      control._rotateVelocity?.set?.(0, 0);
      control._mouseX = e.offsetX;
      control._mouseY = e.offsetY;
      e.event?.preventDefault?.();
    };
  }

  /**
   * @private A 3D scatter's dot answers a pointer only inside its own square
   * (6 px by default), too small for a finger. A pointer that misses every dot
   * tries again with each dot's square POINT_HIT_SCALE times as wide.
   * After every redraw: echarts-gl draws its dots by turns with two meshes.
   */
  _widenPointHits() {
    let views = [];
    try {
      views = (/** @type {any} */ (this.chart)._chartsViews ?? []).filter((/** @type {any} */ v) => v?.type === 'scatter3D');
    } catch {
      return;
    }
    for (const view of views) {
      for (const builder of view._pointsBuilderList ?? []) {
        const mesh = builder?._mesh;
        const geometry = mesh?.geometry;
        if (!geometry?.pick || geometry.__lcardsWide) continue;
        geometry.__lcardsWide = true;
        const own = geometry.pick;
        geometry.pick = (/** @type {any[]} */ ...args) => {
          const out = args[5];
          const before = out.length;
          own(...args);
          if (out.length !== before) return;
          // the pick divides each dot's size by sizeScale: a smaller scale is a wider square
          const scale = mesh.sizeScale;
          mesh.sizeScale = scale / POINT_HIT_SCALE;
          try {
            own(...args);
          } finally {
            mesh.sizeScale = scale;
          }
        };
      }
    }
    if (views.length) this._skipPointBoxTest();
  }

  /**
   * @private claygl tests a tap against a mesh's bounding box (the box round
   * every dot's centre) before it asks the mesh, so a tap just outside the
   * outermost dot never reached the wider square above. The widened meshes
   * skip that test while they are picked; their own pick works on the screen.
   * The box stays on the geometry, where the frustum culling needs it.
   */
  _skipPointBoxTest() {
    let layers = {};
    try {
      layers = /** @type {any} */ (this.chart).getZr().painter.getLayers?.() ?? {};
    } catch {
      return;
    }
    for (const layer of Object.values(layers)) {
      const picking = /** @type {any} */ (layer)?._picking;
      if (!picking?._intersectRenderable || picking.__lcardsWide) continue;
      picking.__lcardsWide = true;
      const own = picking._intersectRenderable;
      picking._intersectRenderable = function (/** @type {any} */ renderable, /** @type {any} */ out) {
        const geometry = renderable?.geometry;
        if (!geometry?.__lcardsWide) return own.call(this, renderable, out);
        const box = geometry.boundingBox;
        geometry.boundingBox = null;
        try {
          return own.call(this, renderable, out);
        } finally {
          geometry.boundingBox = box;
        }
      };
    }
  }

  /**
   * @private echarts-gl sets the camera from the option on every update, so a
   * redraw (new data, the minute tick) would turn the scene back from where the
   * user dragged it. Once a scene is up, the option carries the camera as it is.
   * @param {Record<string, any>} option
   * @returns {Record<string, any>}
   */
  _keepCamera(option) {
    const camera = option.grid3D ? this._camera() : null;
    if (!camera) return option;
    const grid3D = /** @type {Record<string, any>} */ (Array.isArray(option.grid3D) ? option.grid3D[0] : option.grid3D);
    const viewControl = {
      ...grid3D.viewControl,
      alpha: camera.getAlpha(),
      beta: camera.getBeta(),
      distance: camera.getDistance(),
      center: camera.getCenter()
    };
    return { ...option, grid3D: { ...grid3D, viewControl } };
  }

  /** @private @param {() => void} fn */
  _withRemote(fn) {
    this._remote++;
    try {
      fn();
    } finally {
      this._remote--;
    }
  }

  /** @private */
  _zoomChanged() {
    const range = this._zoomRange();
    const zoomed = !!range && (range.start > 0.0001 || range.end < 99.9999);
    this._keptZoom = zoomed ? this.xWindow() : null;
    if (zoomed !== this._zoomed) {
      this._zoomed = zoomed;
      this._onZoomChange?.(zoomed);
    }
    if (!this._remote) {
      const window = zoomed ? this._keptZoom : null;
      for (const listener of this._zoomListeners) listener(window);
    }
  }

  /** @private @returns {{start: number, end: number}|null} */
  _zoomRange() {
    const zoom = (this.chart.getOption()?.dataZoom ?? []).find((/** @type {any} */ z) => z.id === ZOOM_ID);
    return zoom ? { start: zoom.start ?? 0, end: zoom.end ?? 100 } : null;
  }

  /**
   * @private Drag selects a zoom range (mouse and pen; touch drags scroll).
   * Not on charts with a tooltip per item (timelines): the select cursor would
   * swallow their hover; they zoom by pinch, ctrl+wheel and their sync_group.
   */
  _updateDragToZoom() {
    const active = this._hasZoom && !this._touch && this._axisTooltip;
    if (active === this._dragToZoom || this.disposed) return;
    this._dragToZoom = active;
    this.chart.dispatchAction({ type: 'takeGlobalCursor', key: 'dataZoomSelect', dataZoomSelectActive: active });
  }
}
