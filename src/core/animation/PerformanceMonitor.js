/**
 * Animation Performance Monitor
 * Tracks FPS and emits performance events for auto-degradation
 *
 * @module core/animation/PerformanceMonitor
 */
export class AnimationPerformanceMonitor {
  constructor() {
    this.frames = [];
    this.lastTime = performance.now();
    this.isMonitoring = false;
    this.currentFPS = 60;
    this._startTime = null;
    this._settleMs = 5000;       // Ignore readings for first 5s (startup jank + page load)
    this._consecutiveLow = 0;   // Consecutive checks below disable3D threshold
    this._framesSinceCheck = 0; // Frames since the last FPS check (one check per 60 frames)
    this._lowRequiredCount = 3; // Require 3 consecutive low-FPS checks (about 3 s at 60 fps) before triggering disable
    /** @type {number | null} the queued measurement frame */
    this._rafId = null;
    this._refCount = 0;          // Number of active subscribers (Canvas2DRenderer instances)
    // A frame gap longer than this is a pause, not a slow frame: the page was
    // frozen or throttled by its host (a kiosk app's screensaver throttles to
    // 1.5 fps without a visibilitychange), so the window starts over.
    this._pauseGapMs = 250;
    this.thresholds = {
      disable3D: 12,      // shouldDisable3D after 3 consecutive checks below this (renderers degrade, never stop)
      reduceEffects: 24   // Skip every other frame if FPS < 24 (below the default 30fps cap)
    };
  }

  /**
   * Register a subscriber and start the measurement loop if not already running.
   * Safe to call multiple times from different Canvas2DRenderer instances — the
   * internal loop starts only once and stops only when all subscribers have
   * called stop().
   *
   * Every call resets the settle window so that late-joining renderers (e.g.
   * background animations that start after initial page load) always get a
   * fresh stabilization period rather than inheriting one started by the very
   * first 1×1 texture renderer.
   */
  start() {
    this._refCount++;
    // Reset settle window on every join — prevents late subscribers from
    // inheriting an already-expired settle period measured during page load.
    this._startTime = performance.now();
    this._consecutiveLow = 0;
    if (this.isMonitoring) return; // loop already running, settle was just reset
    this.isMonitoring = true;
    // Fresh window: the time since the last stop() is not a frame
    this.lastTime = performance.now();
    this.frames = [];
    this._framesSinceCheck = 0;
    if (this._rafId != null) cancelAnimationFrame(this._rafId);
    this._measure();
  }

  /**
   * Unregister a subscriber.  The measurement loop is stopped only when the
   * last subscriber calls stop(), preventing one renderer from silently killing
   * monitoring for all other active renderers.
   */
  stop() {
    this._refCount = Math.max(0, this._refCount - 1);
    if (this._refCount > 0) return; // other subscribers still active
    this.isMonitoring = false;
    // Cancel the queued frame: while the tab is hidden it doesn't run, and a
    // start() on show would then run beside it, one more loop per hide/show
    // (the extra near-zero frame times also made currentFPS read high, so the
    // low-FPS fallbacks never fired). 2026-11-17
    if (this._rafId != null) cancelAnimationFrame(this._rafId);
    this._rafId = null;
  }

  /**
   * Internal measurement loop
   * @private
   */
  _measure() {
    if (!this.isMonitoring) return;

    const now = performance.now();
    const delta = now - this.lastTime;
    this.lastTime = now;

    if (delta > this._pauseGapMs) {
      // Paused (frozen page, kiosk screensaver, debugger): what came before no
      // longer describes the device, and the frames right after are catch-up
      // jank, so start a fresh window with a fresh settle period.
      this.frames = [];
      this._framesSinceCheck = 0;
      this._consecutiveLow = 0;
      this._startTime = now;
      this._rafId = requestAnimationFrame(() => this._measure());
      return;
    }

    this.frames.push(delta);
    if (this.frames.length > 60) this.frames.shift(); // Keep last 60 frames
    this._framesSinceCheck++;

    // Calculate FPS once every 60 frames (about once a second at 60 fps), so
    // "3 consecutive low checks" spans about 3 s, not 3 frames
    if (this.frames.length === 60 && this._framesSinceCheck >= 60) {
      this._framesSinceCheck = 0;
      const avg = this.frames.reduce((a, b) => a + b) / 60;
      this.currentFPS = Math.round(1000 / avg);

      // Low readings count only after the settle period; a good one is reported
      // at once, so a renderer degraded before a pause recovers within a second
      const elapsed = performance.now() - (this._startTime ?? 0); // null (not started) acted as 0
      if (elapsed >= this._settleMs || this.currentFPS >= this.thresholds.reduceEffects) {
        this._checkPerformance();
      }
    }

    this._rafId = requestAnimationFrame(() => this._measure());
  }

  /**
   * Check performance thresholds and emit event
   * @private
   */
  _checkPerformance() {
    const belowDisable = this.currentFPS < this.thresholds.disable3D;

    // Require multiple consecutive low readings before triggering disable
    if (belowDisable) {
      this._consecutiveLow++;
    } else {
      this._consecutiveLow = 0;
    }

    const event = new CustomEvent('lcards:performance-check', {
      detail: {
        fps: this.currentFPS,
        shouldDisable3D: this._consecutiveLow >= this._lowRequiredCount,
        shouldReduceEffects: this.currentFPS < this.thresholds.reduceEffects
      }
    });
    window.dispatchEvent(event);
  }

  /**
   * Get current FPS
   * @returns {number} Current frames per second
   */
  getFPS() {
    return this.currentFPS;
  }

  /**
   * Get debug information about the performance monitor state
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    return {
      type: 'AnimationPerformanceMonitor',
      isMonitoring: this.isMonitoring || false,
      currentFPS: this.currentFPS || 0,
      refCount: this._refCount || 0,
      thresholds: this.thresholds || {}
    };
  }

  /**
   * Update performance thresholds
   * @param {Object} thresholds - New threshold values
   */
  setThresholds(thresholds) {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }
}
