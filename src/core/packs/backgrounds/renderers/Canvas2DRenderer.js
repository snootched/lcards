import { lcardsLog } from '../../../../utils/lcards-logging.js';
import { prefersReducedMotion, onReducedMotionChange } from '../../../../utils/reduced-motion.js';

/**
 * Canvas2DRenderer - Manages multiple Canvas2D effects with additive composition
 *
 * Coordinates multiple effects rendered to a single canvas with one animation loop.
 * Effects are rendered in order (first added = bottom layer, last added = top layer).
 *
 * @class Canvas2DRenderer
 */
/** Placement styles the direct layer copies from the 2D canvas */
const DIRECT_LAYER_STYLES = /** @type {const} */ (['position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'pointerEvents', 'zIndex', 'mixBlendMode', 'borderRadius']);

export class Canvas2DRenderer {
  /**
   * @param {HTMLCanvasElement} canvas  - Canvas element to render to
   * @param {Object}            options
   * @param {boolean}           [options.monitorPerformance=true]
   *   Set to false to opt out of the shared PerformanceMonitor.  Use this for
   *   lightweight Canvas2D effects (e.g. shape textures) that should never be
   *   paused by the WebGL/3D performance threshold.
   * @param {number}            [options.targetFps=30]
   *   Maximum frames per second the render loop will produce.  The RAF loop
   *   still runs at the browser's native rate (usually 60fps) but render work
   *   is skipped when the elapsed time since the last drawn frame is less than
   *   1000/targetFps ms.  Defaults to 30 to conserve CPU on low-end devices
   *   such as Android tablets.  Set to 60 (or 0 to disable) for high-refresh
   *   displays where smoother animation is preferred.
   * @param {number}            [options.hardFrameBudgetMs=500]
   *   Hard per-frame time limit, in ms, independent of the FPS-averaged
   *   PerformanceMonitor. A frame whose effect update+draw pass exceeds this
   *   slows the loop at once (one drawn frame per second, doubling to one per
   *   8 s while frames stay over budget) instead of waiting for an FPS average
   *   to converge. The first frame back under budget restores the normal rate.
   *   The renderer never stops on its own (2026-11-29, K4).
   * @param {number}            [options.coldStartGraceFrames=3]
   *   Number of frames right after start() that are exempt from
   *   hardFrameBudgetMs (still logged as a warning). A card whose own
   *   initialization does heavy synchronous work just before start() (e.g.
   *   MSD's routing pipeline) can leave GC pressure that lands in the first
   *   measured frame without the effect itself being slow.
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    this.effects = []; // Array of BaseEffect instances
    this._animationId = null;
    this._lastFrameTime = performance.now();
    this._isRunning = false;
    this._shouldReduceEffects = false;
    this._frameSkipCounter = 0;
    this._perfCheckHandler = null;
    this._monitorPerformance = options.monitorPerformance !== false; // default true
    this._visibilityHandler = null;   // document visibilitychange handler
    this._pausedForVisibility = false; // true when RAF paused because tab is hidden
    this._isSuspended = false;         // true when externally suspended (e.g. IntersectionObserver)
    this._pausedForReducedMotion = false; // true while prefers-reduced-motion holds the last drawn frame
    /** @type {number|null} pending requestFrame() redraw */
    this._frameRequestId = null;
    /** @type {(() => void)|null} */
    this._unsubscribeReducedMotion = null;
    this._pmPaused = false;            // true when we have decremented the PerformanceMonitor ref count
    /** Update+draw time per rendered frame (window.lcards.debug.webgl.frameStats) */
    this.frameStats = { frames: 0, workMs: 0, maxMs: 0 };

    /**
     * The direct layer: a `bitmaprenderer` canvas beside `canvas`, shown while
     * the stack is one three.js scene (see _drawEffects)
     * @type {HTMLCanvasElement | null}
     */
    this._directCanvas = null;
    /** @type {ImageBitmapRenderingContext | null} */
    this._directCtx = null;

    // Over-budget throttle: extra minimum ms between drawn frames while effect
    // frames take longer than _hardFrameBudgetMs (0 = normal)
    this._budgetThrottleMs = 0;

    // FPS cap: compute the minimum interval between rendered frames.
    // targetFps=0 disables the cap (render at the native browser rate).
    this._targetFps = options.targetFps ?? 30;
    this._minFrameInterval = this._targetFps > 0 ? 1000 / this._targetFps : 0;

    // Hard per-frame time budget (ms): a backstop independent of the FPS-averaged
    // PerformanceMonitor, which needs 60 frames for one reading. A pathologically
    // slow frame (a buggy effect, an unbounded per-pixel loop) throttles the loop
    // on the frame that goes wrong.
    this._hardFrameBudgetMs = options.hardFrameBudgetMs ?? 500;
    // See this constructor's own coldStartGraceFrames param doc. Set to 0
    // here (not coldStartGraceFrames) — the grace window only applies
    // starting from an actual start() call, never before one.
    this._coldStartGraceFrames = options.coldStartGraceFrames ?? 3;
    this._coldStartFramesRemaining = 0;

    lcardsLog.debug('[Canvas2DRenderer] Initialized', {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      targetFps: this._targetFps
    });
  }

  /**
   * Add an effect to the renderer
   * Effects are rendered in the order they are added (first = bottom layer)
   *
   * @param {Object} effect - Effect instance to add
   */
  addEffect(effect) {
    this.effects.push(effect);

    lcardsLog.debug('[Canvas2DRenderer] Added effect', {
      effectType: effect.constructor.name,
      totalEffects: this.effects.length
    });
  }

  /**
   * Remove an effect from the renderer
   *
   * @param {Object} effect - Effect instance to remove
   */
  removeEffect(effect) {
    const index = this.effects.indexOf(effect);
    if (index !== -1) {
      this.effects.splice(index, 1);
      effect.destroy();
      lcardsLog.debug('[Canvas2DRenderer] Removed effect', {
        effectType: effect.constructor.name,
        totalEffects: this.effects.length
      });
    }
  }

  /**
   * Swap a group of effects for new ones at the same place in the stack (one
   * `background_animation` entry rebuilt), destroying the old ones.
   *
   * @param {Object[]} oldEffects
   * @param {Object[]} newEffects
   */
  replaceEffects(oldEffects, newEffects) {
    const positions = oldEffects.map((e) => this.effects.indexOf(e)).filter((i) => i >= 0);
    const at = positions.length > 0 ? Math.min(...positions) : this.effects.length;
    this.effects = this.effects.filter((e) => !oldEffects.includes(e));
    oldEffects.forEach((e) => e.destroy());
    this.effects.splice(Math.min(at, this.effects.length), 0, ...newEffects);
  }

  /**
   * Remove all effects and stop animation
   */
  clear() {
    lcardsLog.debug('[Canvas2DRenderer] Clearing all effects');
    this.effects.forEach(effect => effect.destroy());
    this.effects = [];
    this._directCanvas?.remove();
    this._directCanvas = null;
    this._directCtx = null;
    this.canvas.style.display = '';
    this.stop();
  }

  /**
   * Start animation loop
   */
  start() {
    if (this._isRunning) {
      lcardsLog.warn('[Canvas2DRenderer] Already running, ignoring start()');
      return;
    }

    this._isRunning = true;
    this._lastFrameTime = performance.now();
    this._coldStartFramesRemaining = this._coldStartGraceFrames;
    this._budgetThrottleMs = 0;
    this._shouldReduceEffects = false;

    // Wire up PerformanceMonitor for adaptive quality (opt-out via constructor option)
    if (this._monitorPerformance && window.lcards?.core?.performanceMonitor) {
      window.lcards.core.performanceMonitor.start();
      this._perfCheckHandler = (e) => this._onPerfCheck(e.detail);
      window.addEventListener('lcards:performance-check', this._perfCheckHandler);
    }

    // Pause the RAF loop when the browser tab is hidden; resume on visibility restore.
    this._visibilityHandler = () => {
      if (document.hidden) {
        if (this._isRunning && !this._pausedForVisibility) {
          this._pausedForVisibility = true;
          if (this._animationId) {
            cancelAnimationFrame(this._animationId);
            this._animationId = null;
          }
          // Pause the PM so it does not measure FPS while we are not rendering
          // and then fire shouldDisable3D when the tab comes back.
          this._pausePerformanceMonitor();
          lcardsLog.debug('[Canvas2DRenderer] Paused — tab hidden');
        }
      } else if (this._pausedForVisibility) {
        this._pausedForVisibility = false;
        this._lastFrameTime = performance.now();
        // Only restart if the element is not genuinely off-screen.
        // _isSuspended is set by IntersectionObserver only when the tab is visible
        // (the IO callback is guarded by document.hidden in BackgroundAnimationRenderer),
        // so if it is true here the element really is scrolled out of the viewport.
        if (!this._isSuspended) {
          this._resumePerformanceMonitor();
          lcardsLog.debug('[Canvas2DRenderer] Resumed — tab visible');
          this._animate();
        }
      }
    };
    document.addEventListener('visibilitychange', this._visibilityHandler);

    // Under prefers-reduced-motion _animate() draws one frame and then holds it;
    // switching the setting off picks the loop back up.
    this._unsubscribeReducedMotion = onReducedMotionChange((reduced) => {
      if (reduced || !this._pausedForReducedMotion) return;
      this._pausedForReducedMotion = false;
      if (this._isRunning && !this._isSuspended && !this._pausedForVisibility) {
        this._lastFrameTime = performance.now();
        this._resumePerformanceMonitor();
        lcardsLog.debug('[Canvas2DRenderer] Resumed: reduced motion off');
        this._animate();
      }
    });

    // Deferred via rAF rather than called directly (unlike this file's other
    // _animate() resume call sites, deliberately left as direct calls — see
    // this method's own _coldStartFramesRemaining reset above for why THIS
    // specific call site is the one that matters): gives the browser at
    // least one real tick between whatever heavy synchronous work the
    // caller's own initialization just did and the first timed frame.
    this._animationId = requestAnimationFrame(() => this._animate());

    lcardsLog.debug('[Canvas2DRenderer] Animation started', {
      effectCount: this.effects.length
    });
  }

  /**
   * Stop animation loop
   */
  stop() {
    if (!this._isRunning) {
      return;
    }

    this._isRunning = false;
    if (this._animationId) {
      cancelAnimationFrame(this._animationId);
      this._animationId = null;
    }
    if (this._frameRequestId) {
      cancelAnimationFrame(this._frameRequestId);
      this._frameRequestId = null;
    }

    // Clean up PerformanceMonitor listener
    if (this._perfCheckHandler) {
      window.removeEventListener('lcards:performance-check', this._perfCheckHandler);
      this._perfCheckHandler = null;
    }
    // Only decrement PM ref count if we haven't already done so via _pausePerformanceMonitor()
    if (!this._pmPaused && this._monitorPerformance && window.lcards?.core?.performanceMonitor) {
      window.lcards.core.performanceMonitor.stop();
    }
    this._pmPaused = false;

    // Clean up visibilitychange listener
    if (this._visibilityHandler) {
      document.removeEventListener('visibilitychange', this._visibilityHandler);
      this._visibilityHandler = null;
    }
    this._pausedForVisibility = false;

    this._unsubscribeReducedMotion?.();
    this._unsubscribeReducedMotion = null;
    this._pausedForReducedMotion = false;

    lcardsLog.debug('[Canvas2DRenderer] Animation stopped');
  }

  /**
   * Handle performance check events from PerformanceMonitor: low frame rates
   * put the loop in reduced mode (every other frame), a normal reading takes it
   * out again. The renderer never stops for performance: a frozen kiosk page
   * reads exactly like a slow device, and users expect backgrounds to run at
   * full speed again the moment the dashboard is back (K3 bug 1, 2026-11-29).
   * @private
   */
  _onPerfCheck({ fps, shouldDisable3D, shouldReduceEffects }) {
    // Ignore checks while the animation is intentionally paused: with no frames
    // drawn they say nothing about this renderer.
    if (this._pausedForVisibility || this._isSuspended) return;

    const reduce = !!(shouldReduceEffects || shouldDisable3D);
    if (reduce !== this._shouldReduceEffects) {
      lcardsLog.debug(`[Canvas2DRenderer] ${reduce ? 'Reduced quality mode' : 'Full quality again'} (${Math.round(fps)}fps)`);
    }
    this._shouldReduceEffects = reduce;
  }

  /**
   * Detach the PerformanceMonitor subscription so its RAF loop does not
   * accumulate bad FPS readings while our animation is intentionally paused.
   * Idempotent — safe to call multiple times.
   * @private
   */
  _pausePerformanceMonitor() {
    if (this._pmPaused) return; // already paused, don't double-decrement PM ref count
    this._pmPaused = true;
    if (this._perfCheckHandler) {
      window.removeEventListener('lcards:performance-check', this._perfCheckHandler);
    }
    if (this._monitorPerformance && window.lcards?.core?.performanceMonitor) {
      window.lcards.core.performanceMonitor.stop();
    }
  }

  /**
   * Re-attach the PerformanceMonitor subscription with a fresh settle window
   * so stale low-FPS readings from the paused period are discarded.
   * Idempotent — safe to call multiple times.
   * @private
   */
  _resumePerformanceMonitor() {
    if (!this._pmPaused) return; // not paused by us, don't double-increment PM ref count
    this._pmPaused = false;
    if (this._monitorPerformance && window.lcards?.core?.performanceMonitor) {
      window.lcards.core.performanceMonitor.start(); // resets settle window
    }
    if (this._perfCheckHandler) {
      window.addEventListener('lcards:performance-check', this._perfCheckHandler);
    }
  }

  /**
   * Suspend the animation loop without fully stopping the renderer.
   * Used by IntersectionObserver when the card scrolls off-screen.
   * Has no effect if the renderer is not running or already suspended.
   */
  suspendAnimation() {
    if (!this._isRunning || this._isSuspended) return;
    this._isSuspended = true;
    if (this._animationId) {
      cancelAnimationFrame(this._animationId);
      this._animationId = null;
    }
    this._pausePerformanceMonitor();
    lcardsLog.debug('[Canvas2DRenderer] Suspended — off-screen');
  }

  /**
   * Resume a previously suspended animation loop.
   * Has no effect if the renderer is not running, not suspended, or the tab
   * is currently hidden (visibility handler will resume when tab comes back).
   */
  resumeAnimation() {
    if (!this._isRunning || !this._isSuspended) return;
    this._isSuspended = false;
    if (!this._pausedForVisibility) {
      this._lastFrameTime = performance.now();
      this._resumePerformanceMonitor();
      lcardsLog.debug('[Canvas2DRenderer] Resumed — back on-screen');
      this._animate();
    }
  }

  /**
   * Animation loop - updates and renders all effects
   * @private
   */
  _animate() {
    if (!this._isRunning || this._isSuspended || this._pausedForVisibility) {
      return;
    }

    // Adaptive quality: skip every other frame when FPS is low
    if (this._shouldReduceEffects) {
      this._frameSkipCounter++;
      if (this._frameSkipCounter % 2 === 0) {
        this._animationId = requestAnimationFrame(() => this._animate());
        return;
      }
    }

    const currentTime = performance.now();

    // FPS cap: if not enough time has elapsed since the last rendered frame,
    // skip this tick but keep the RAF loop alive for the next check.
    const minInterval = Math.max(this._minFrameInterval, this._budgetThrottleMs);
    if (minInterval > 0 && currentTime - this._lastFrameTime < minInterval) {
      this._animationId = requestAnimationFrame(() => this._animate());
      return;
    }

    // Clamped, so effects step normally after a freeze or a throttled stretch
    // (while over budget the throttle interval itself is the step)
    const deltaTime = Math.min(currentTime - this._lastFrameTime, Math.max(100, this._budgetThrottleMs));
    this._lastFrameTime = currentTime;

    // Update and draw each effect, timing the whole pass for the hard
    // frame-budget check below.
    const frameWorkStart = performance.now();
    this._drawEffects(deltaTime);
    const frameWorkMs = performance.now() - frameWorkStart;
    const stats = this.frameStats;
    stats.frames++;
    stats.workMs += frameWorkMs;
    if (frameWorkMs > stats.maxMs) stats.maxMs = frameWorkMs;

    // Hard backstop: a pathologically slow frame throttles the loop (one drawn
    // frame per second, doubling to one per 8 s while it stays over budget);
    // the first frame back under budget restores the normal rate. Frames in the
    // cold-start grace window after start() are only logged (see the
    // constructor's coldStartGraceFrames).
    if (frameWorkMs > this._hardFrameBudgetMs) {
      if (this._coldStartFramesRemaining > 0) {
        lcardsLog.warn(`[Canvas2DRenderer] Frame took ${frameWorkMs.toFixed(0)}ms (> ${this._hardFrameBudgetMs}ms hard limit) during cold-start grace window (${this._coldStartFramesRemaining} of ${this._coldStartGraceFrames} remaining): logging only`, {
          effectCount: this.effects.length,
          effectTypes: this.effects.map(e => e.constructor.name)
        });
      } else {
        this._budgetThrottleMs = Math.min(Math.max(this._budgetThrottleMs * 2, 1000), 8000);
        lcardsLog.warn(`[Canvas2DRenderer] Frame took ${frameWorkMs.toFixed(0)}ms (> ${this._hardFrameBudgetMs}ms hard limit): drawing once per ${this._budgetThrottleMs / 1000}s`, {
          effectCount: this.effects.length,
          effectTypes: this.effects.map(e => e.constructor.name)
        });
      }
    } else if (this._budgetThrottleMs) {
      this._budgetThrottleMs = 0;
      lcardsLog.debug('[Canvas2DRenderer] Frames back under budget: normal rate');
    }
    if (this._coldStartFramesRemaining > 0) this._coldStartFramesRemaining--;

    // Reduced motion: keep this frame as a static picture, schedule no more
    if (prefersReducedMotion()) {
      this._pausedForReducedMotion = true;
      this._pausePerformanceMonitor();
      return;
    }

    // Request next frame
    this._animationId = requestAnimationFrame(() => this._animate());
  }

  /**
   * Clear the canvas, then update and draw every effect in order: the first
   * effect is the bottom layer. Inactive effects are dropped after the pass.
   * An effect's `_xform` (x/y offset in px, rotate in degrees, scale; set by
   * the background effect adapter) is applied around its centre.
   *
   * @param {number} deltaTime - ms since the last frame (0 redraws in place)
   * @private
   */
  _drawEffects(deltaTime) {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // One three.js scene and nothing else: show it on the direct layer, with no
    // 2D copy. On a Kiosk Satellite tablet, 2D canvases made after an overlay
    // page copy GPU frames slowly (the lab view fell to 20 fps, K3 bug 4);
    // the bitmap hand-off kept full speed.
    const solo = this.effects.length === 1 ? /** @type {any} */ (this.effects[0]) : null;
    if (solo && typeof solo.drawDirect === 'function' && solo.isActive() && solo.canDrawDirect()) {
      if (deltaTime > 0) solo.update(deltaTime, w, h);
      this._drawDirect(solo, w, h);
      return;
    }
    if (this._directCanvas && this._directCanvas.style.display !== 'none') {
      this._directCanvas.style.display = 'none';
      canvas.style.display = '';
    }
    ctx.clearRect(0, 0, w, h);

    let inactive = null;
    for (const effect of this.effects) {
      if (!effect.isActive()) {
        (inactive ??= []).push(effect);
        continue;
      }
      if (deltaTime > 0) effect.update(deltaTime, w, h);

      const xf = effect._xform;
      if (xf && (xf.x || xf.y || xf.rotate || xf.scale !== 1)) {
        ctx.save();
        ctx.translate(w / 2 + xf.x, h / 2 + xf.y);
        if (xf.rotate) ctx.rotate((xf.rotate * Math.PI) / 180);
        if (xf.scale !== 1) ctx.scale(xf.scale, xf.scale);
        ctx.translate(-w / 2, -h / 2);
        effect.draw(ctx, w, h);
        ctx.restore();
      } else {
        effect.draw(ctx, w, h);
      }
    }
    inactive?.forEach((effect) => this.removeEffect(effect));
  }

  /**
   * Draw a lone three.js scene on the direct layer (created on first use).
   * The effect's `_xform` becomes a CSS transform around the centre.
   * @param {any} effect
   * @param {number} w
   * @param {number} h
   * @private
   */
  _drawDirect(effect, w, h) {
    let layer = this._directCanvas;
    if (!layer || !this._directCtx) {
      layer = document.createElement('canvas');
      layer.style.cssText = this.canvas.style.cssText;
      layer.dataset.lcardsDirect = '';
      this.canvas.after(layer);
      this._directCanvas = layer;
      this._directCtx = /** @type {ImageBitmapRenderingContext} */ (layer.getContext('bitmaprenderer'));
    }
    if (layer.width !== w || layer.height !== h) {
      layer.width = w;
      layer.height = h;
    }
    // follow the canvas's placement (the background's inset can change)
    const from = this.canvas.style;
    for (const key of DIRECT_LAYER_STYLES) {
      if (layer.style[key] !== from[key]) layer.style[key] = from[key];
    }
    if (layer.style.display === 'none' || this.canvas.style.display !== 'none') {
      layer.style.display = '';
      this.canvas.style.display = 'none';
    }
    const xf = effect._xform;
    let transform = '';
    if (xf && (xf.x || xf.y || xf.rotate || xf.scale !== 1)) {
      const k = (layer.clientWidth || w) / w;
      transform = `translate(${xf.x * k}px, ${xf.y * k}px) rotate(${xf.rotate || 0}deg) scale(${xf.scale})`;
    }
    if (layer.style.transform !== transform) layer.style.transform = transform;
    effect.drawDirect(this._directCtx, layer, w, h);
  }

  /**
   * Redraw once without advancing time, for a parameter change while the
   * loop is holding a static frame (prefers-reduced-motion). While the loop
   * runs, the next frame shows the change anyway.
   */
  requestFrame() {
    if (!this._pausedForReducedMotion || this._isSuspended || this._pausedForVisibility) return;
    if (this._frameRequestId) return;
    this._frameRequestId = requestAnimationFrame(() => {
      this._frameRequestId = null;
      if (this._pausedForReducedMotion) this._drawEffects(0);
    });
  }

  /**
   * Resize canvas (call when container size changes)
   *
   * @param {number} width - New canvas width
   * @param {number} height - New canvas height
   */
  resize(width, height) {
    this.canvas.width = width;
    this.canvas.height = height;

    lcardsLog.debug('[Canvas2DRenderer] Resized canvas', {
      width,
      height
    });
  }

  /**
   * Cleanup renderer and all effects
   */
  destroy() {
    lcardsLog.debug('[Canvas2DRenderer] Destroying renderer');
    this.clear();
  }
}
