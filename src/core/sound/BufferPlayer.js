/**
 * Short interface sounds through Web Audio (touch plan phase 4, 2026-12-12).
 *
 * An `<audio>` element goes through the browser's media pipeline, which on Android
 * adds a long output buffer: on the Galaxy Tab A9+ a tap's sound reached the
 * microphone 406 ms after the touch through an element and 190 ms through Web Audio
 * (medians of 12, Chrome, measured over adb). This player decodes each sound once
 * into an AudioBuffer and starts a buffer source per play on one AudioContext.
 *
 * - The context is created on first use. A browser starts it suspended until the
 *   page has a user gesture: `unlock()` resumes it from the first pointerdown or
 *   keydown, and `play()` returns false while it is not running, so the caller
 *   falls back to its `<audio>` element.
 * - One voice per sound: a sound started again stops its previous play, as
 *   rewinding the element did (a slider's fast ticks would otherwise pile up).
 * - Volume is a GainNode, so it also works on iPad, where `audio.volume` is ignored.
 */
import { lcardsLog } from '../../utils/lcards-logging.js';

export class BufferPlayer {
  /**
   * @param {{ createContext?: () => AudioContext, fetch?: typeof fetch }} [deps] - for tests
   */
  constructor(deps = {}) {
    this._createContext = deps.createContext
      ?? (() => new (/** @type {any} */ (globalThis).AudioContext)({ latencyHint: 'interactive' }));
    this._fetch = deps.fetch ?? ((/** @type {string} */ url) => fetch(url));
    /** @type {AudioContext|null} */
    this._ctx = null;
    /** @type {GainNode|null} */
    this._gain = null;
    /** @type {Map<string, AudioBuffer>} decoded sounds by URL */
    this._buffers = new Map();
    /** @type {Map<string, Promise<boolean>>} decodes in flight */
    this._loading = new Map();
    /** @type {Map<string, AudioBufferSourceNode>} the playing voice of each sound */
    this._voices = new Map();
    this._failed = false;
  }

  /** Web Audio exists here (and has not failed to start). */
  static available() {
    return typeof (/** @type {any} */ (globalThis).AudioContext) === 'function';
  }

  /**
   * The context, created on first use (suspended until a gesture), or null when
   * Web Audio is missing or failed to start.
   * @returns {AudioContext|null}
   * @private
   */
  _context() {
    if (this._ctx || this._failed) return this._ctx;
    try {
      const ctx = this._createContext();
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      this._ctx = ctx;
      this._gain = gain;
    } catch (e) {
      this._failed = true;
      this._ctx = null;
      lcardsLog.warn('[BufferPlayer] Web Audio unavailable, sounds use audio elements', e);
    }
    return this._ctx;
  }

  /** The context runs: play() can start a sound now. */
  get running() {
    return this._ctx?.state === 'running';
  }

  /**
   * Resume the context (from a user gesture). Safe to call often.
   * @returns {Promise<void>}
   */
  async unlock() {
    const ctx = this._context();
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
    try { await ctx.resume(); } catch (_) { /* not allowed yet: the next gesture tries again */ }
  }

  /**
   * @param {string} url
   * @returns {boolean} the sound is decoded and ready
   */
  has(url) {
    return this._buffers.has(url);
  }

  /**
   * Fetch and decode a sound (once; a failed one is tried again on the next call).
   * @param {string} url
   * @returns {Promise<boolean>}
   */
  load(url) {
    if (this._buffers.has(url)) return Promise.resolve(true);
    const inFlight = this._loading.get(url);
    if (inFlight) return inFlight;
    const ctx = this._context();
    if (!ctx) return Promise.resolve(false);
    const job = (async () => {
      try {
        const res = await this._fetch(url);
        if (!res.ok) return false;
        const data = await res.arrayBuffer();
        const buffer = await ctx.decodeAudioData(data);
        this._buffers.set(url, buffer);
        return true;
      } catch (e) {
        lcardsLog.debug('[BufferPlayer] Could not decode', { url, error: String(e) });
        return false;
      } finally {
        this._loading.delete(url);
      }
    })();
    this._loading.set(url, job);
    return job;
  }

  /**
   * Play a decoded sound now.
   * @param {string} url
   * @param {number} volume - 0 to 1
   * @returns {boolean} false when it could not (not decoded, or the context is not
   *   running): the caller plays it another way
   */
  play(url, volume) {
    const buffer = this._buffers.get(url);
    const ctx = this._ctx;
    if (!buffer || !ctx || ctx.state !== 'running' || !this._gain) return false;
    try {
      this._gain.gain.value = Math.max(0, Math.min(1, volume));
      this._voices.get(url)?.stop();
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this._gain);
      source.onended = () => {
        if (this._voices.get(url) === source) this._voices.delete(url);
      };
      this._voices.set(url, source);
      source.start();
      return true;
    } catch (e) {
      lcardsLog.debug('[BufferPlayer] Play failed', { url, error: String(e) });
      return false;
    }
  }

  /** @returns {{ state: string, decoded: number, baseLatency: number|null }} */
  getDebugInfo() {
    return {
      state: this._ctx?.state ?? (this._failed ? 'failed' : 'not created'),
      decoded: this._buffers.size,
      baseLatency: this._ctx?.baseLatency ?? null,
    };
  }

  /** Stop every voice and close the context. */
  destroy() {
    for (const v of this._voices.values()) { try { v.stop(); } catch (_) { /* ended */ } }
    this._voices.clear();
    this._buffers.clear();
    this._ctx?.close?.().catch?.(() => {});
    this._ctx = null;
    this._gain = null;
  }
}
