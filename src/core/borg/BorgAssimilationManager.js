/**
 * @fileoverview BorgAssimilationManager — orchestrates the Borg assimilation Easter egg.
 *
 * Coordinates five systems in sequence:
 *   1. Alert palette swap → `borg_alert` via ThemeManager
 *   2. Font injection     → `borgFontAssimilation.injectBorgFont()`
 *   3. Canvas intro       → the scene's SEM preset (borg-scenes.js: the tendrils, the
 *                           assault or the Queen), persistent until the user clicks
 *                           anywhere on the canvas (or an optional timeout fires)
 *   4. Persistent effects → zero or more SEM presets applied after the intro is dismissed
 *   5. Deassimilation     → glitch outro, palette back to the alert mode that was
 *                           active before (green_alert when unknown or a Borg
 *                           alert), font revert, SEM clear
 *
 * Exposed on `window.lcards.core.borgAssimilationManager` and accessed via the
 * `window.lcards.borg.*` console API defined in `src/lcards-main.js`.
 *
 * @module core/borg/BorgAssimilationManager
 */

import { BaseService      } from '../BaseService.js';
import { lcardsLog        } from '../../utils/lcards-logging.js';
import { injectBorgFont, revertBorgFont } from '../themes/borgFontAssimilation.js';
import { borgIntroSupported } from '../screen-effects/effects/BorgAssimilationEffect.js';
import { borgScenePreset } from './borg-scenes.js';
import {
    setAlertModeTransformParameter,
    getAlertModeTransform,
    resetAlertModeTransform,
} from '../themes/alertModeTransform.js';

/**
 * Default layers for each stage of the assimilation/deassimilation sequence.
 *
 * All three stages use the same layers dict format as `lcards.trigger_effect`:
 *   { slot: { preset, ...params } }
 *
 * `intro.canvas` is special: it always plays one of the Borg scenes (borg-scenes.js),
 * named by `scene` (tendrils, assault, queen) or by `preset`; any other preset plays the tendrils.
 * `intro.backdrop` and `intro.color` go through sem.applySlot() normally.
 */
/**
 * Tell the page the assimilation started or ended: a `lcards-borg-changed` event on
 * window, `detail.assimilated` (the docs site shows a way back while it lasts).
 * @param {boolean} assimilated
 */
function announceBorg(assimilated) {
    try {
        window.dispatchEvent(new CustomEvent('lcards-borg-changed', { detail: { assimilated } }));
    } catch { /* no window (node tests) */ }
}

const DEFAULTS = {
    /**
     * Intro layers. Canvas params (siteCount, attack, color, …) are forwarded to the
     * scene's SEM effect, over the preset's defaults (ScreenEffectPresetRegistry.js: the
     * one place they live, so the config panel shows what plays). Backdrop/color are
     * optional supplementary effects shown alongside the intro and cleared on dismiss.
     */
    intro: {
        backdrop: { preset: 'saturate', amount: '200%' },
        color:    { preset: 'color-tint', color: 'rgba(0,60,0,0.25)' },
    },

    /**
     * Layers applied as the deassimilation outro before palette revert.
     * Same format as trigger_effect layers. `duration` inside each layer's
     * params is used to compute how long to wait before proceeding.
     */
    outroLayers: {
        canvas: { preset: 'glitch', duration: 1200, intensity: 0.4, opacity: 0.7 },
    },

    /**
     * Minimum wait (ms) for the outro: the wait is the longest layer `duration`,
     * never shorter than this.
     */
    outroDuration: 1200,

    /**
     * Persistent layers applied after the canvas intro is dismissed.
     * Same format as trigger_effect layers: { slot: { preset, ...params } }
     */
    persistentLayers: {
        canvas:   { preset: 'glitch',      intensity: 0.08, maxShift: 400, bandHeight: 3, fps: 20 },
        color:    { preset: 'color-tint',  color: 'rgba(0, 60, 0, 0.10)' },
        backdrop: { preset: 'saturate',    amount: '200%' },
    },
};

/**
 * Play a Borg sound: the `sound` option when given (an asset key, a
 * `media-source://` id or a URL; `'none'` stays silent), otherwise the event
 * through the sound scheme and overrides (silent in the default scheme).
 * @param {string} event - 'borg_assimilate' | 'borg_deassimilate'
 * @param {string|null|undefined} sound
 */
function playBorgSound(event, sound) {
    const sm = window.lcards?.core?.soundManager;
    if (!sm || sound === 'none' || sound === null) return;
    if (typeof sound === 'string' && sound) sm.playSource(sound, event);
    else sm.play(event);
}

export class BorgAssimilationManager extends BaseService {

    constructor() {
        super();
        /** @type {boolean} */
        this._assimilated = false;
        /**
         * Stored dismiss callback while the canvas intro is showing.
         * Allows deassimilate() to cancel the intro immediately without waiting
         * for a user click.
         * @type {(() => void)|null}
         */
        this._introDismiss = null;
        /**
         * Tracks whether the font was actually swapped so deassimilate() knows
         * whether to call revertBorgFont().
         * @type {boolean}
         */
        this._fontWasSwapped = false;
        /**
         * Alert mode active when assimilate() started; deassimilate() goes back
         * to it. null while not assimilated.
         * @type {string|null}
         */
        this._priorAlertMode = null;
    }

    // ── Public API ────────────────────────────────────────────────────────────

    /**
     * Begin the full Borg assimilation sequence.
     *
     * Steps (in order):
     *   • Palette + font swap fire immediately (non-blocking)
     *   • Intro layers are applied: canvas plays the scene (`scene` or `preset`);
     *     backdrop/color are optional supplementary effects
     *   • Awaits click-to-dismiss (or optional timeout)
     *   • All intro layers cleared
     *   • Persistent layers applied
     *
     * All layer params use the same format as `lcards.trigger_effect`:
     *   { slot: { preset, ...params } }
     *
     * The `canvas` key of `intro` is special: it plays a Borg scene, `scene: tendrils`
     * (default), `assault` or `queen` (or `preset` with the scene's preset name);
     * any other preset is ignored. All other keys (siteCount, attack, color, …)
     * are forwarded as the scene's effect params.
     *
     * @param {Object}  [opts]
     * @param {number}  [opts.duration=0]                       Auto-dismiss timeout in ms.
     *                                                          0 (default) = click-to-dismiss only.
     * @param {string}  [opts.transitionStyle='blur_fade']      Palette transition style.
     *                                                          One of: 'flash', 'fade_only', 'blur_fade', 'off'.
     * @param {Object}  [opts.intro]                            Intro layers. Merged per-slot with DEFAULTS.intro.
     *                                                          e.g. { canvas: { siteCount: 12 },
     *                                                                 backdrop: { preset: 'blur', amount: '8px' } }
     * @param {Object}  [opts.persistentLayers]                 Layers applied after the intro.
     *                                                          Omit to use DEFAULTS.persistentLayers;
     *                                                          pass {} to suppress all persistent effects.
     *                                                          e.g. { color: { preset: 'color-tint', color: '...' } }
     * @param {number|null} [opts.paletteHue=null]              Override the borg_alert palette hue (0–359°).
     *                                                          null = use the built-in default (110 = yellow-green).
     * @param {boolean}     [opts.fontSwap=true]                Whether to inject the Borg typeface.
     *                                                          Set to `false` to keep the existing dashboard font
     *                                                          while all other assimilation effects still run.
     * @param {string}      [opts.sound]                        Sound to play at the start: an asset key, a
     *                                                          `media-source://` id or a URL (`/local/…`);
     *                                                          `'none'` for silence. Omitted: the
     *                                                          `borg_assimilate` sound event (scheme, overrides).
     * @returns {Promise<void>}
     */
    async assimilate(opts = {}) {
        const {
            duration         = 0,
            transitionStyle  = 'blur_fade',
            intro,                       // undefined → use DEFAULTS.intro
            persistentLayers,            // undefined → use DEFAULTS.persistentLayers
            paletteHue       = null,     // null → use alertModeTransform default (110°)
            fontSwap         = true,     // false = skip font injection
            sound,                       // undefined → the borg_assimilate sound event
        } = opts;

        if (this._assimilated) {
            lcardsLog.warn('[BorgAssimilationManager] Already assimilated — call deassimilate() first');
            return;
        }

        this._assimilated = true;
        announceBorg(true);
        lcardsLog.info('[BorgAssimilationManager] Initiating Borg assimilation sequence…');
        playBorgSound('borg_assimilate', sound);

        const tm  = window.lcards?.core?.themeManager;
        const sem = window.lcards?.core?.screenEffectManager;

        // Remember the alert mode to return to (read before the borg_alert swap).
        this._priorAlertMode = tm?.getAlertMode?.() ?? null;

        // ── Apply palette hue override before the swap so it takes effect immediately ─
        if (paletteHue != null) {
            const existing = getAlertModeTransform('borg_alert') ?? {};
            setAlertModeTransformParameter('borg_alert', 'hueShift', paletteHue);
            setAlertModeTransformParameter('borg_alert', 'hueAnchor', {
                ...(existing.hueAnchor ?? {}),
                centerHue: paletteHue,
            });
        }

        // ── Step 1 & 2: palette swap + font (fire-and-forget, run in parallel) ─
        const palettePromise = tm
            ? tm.setAlertMode('borg_alert', { transitionStyle })
            : Promise.resolve();
        this._fontWasSwapped = fontSwap;
        const fontPromise = fontSwap ? injectBorgFont() : Promise.resolve();

        // ── Step 3: intro layers (persistent — awaited until click or timeout) ─
        // Skipped where the intro cannot draw: its invisible canvas would
        // otherwise take every click until the first one dismissed it.
        if (sem && !borgIntroSupported()) {
            lcardsLog.debug('[BorgAssimilationManager] Intro skipped: OffscreenCanvas or Worker not available');
        } else if (sem) {
            // Merge caller intro per-slot over defaults.
            // The canvas plays the scene, its settings over the preset's defaults (sem.apply merges them).
            const { scene, preset, ...given } = (intro ?? {}).canvas ?? {};
            const scenePreset = borgScenePreset(scene ?? preset);
            const introLayers = { ...DEFAULTS.intro, ...(intro ?? {}) };
            sem.apply(scenePreset, given);

            // Backdrop + color: user-defined supplementary layers (optional).
            for (const slot of ['backdrop', 'color']) {
                const layerCfg = introLayers[slot];
                if (layerCfg?.preset) {
                    const { preset, ...params } = layerCfg;
                    sem.applySlot(slot, preset, params);
                }
            }

            // Enable click-to-dismiss on the canvas slot element.
            const canvasEl = sem.portal?.querySelector('[data-lcards-se-slot="canvas"]');
            if (canvasEl) canvasEl.style.pointerEvents = 'auto';

            await new Promise(resolve => {
                let timer = null;

                const dismiss = () => {
                    if (canvasEl) {
                        canvasEl.removeEventListener('click', dismiss);
                        canvasEl.style.pointerEvents = 'none';
                    }
                    if (timer !== null) { clearTimeout(timer); timer = null; }
                    this._introDismiss = null;
                    resolve(undefined);
                };

                this._introDismiss = dismiss;
                canvasEl?.addEventListener('click', dismiss);
                if (duration > 0) timer = setTimeout(dismiss, duration);
            });

            // Clear all intro layers.
            sem.clearSlot('canvas');
            sem.clearSlot('backdrop');
            sem.clearSlot('color');
        }

        // Wait for palette + font to finish before applying persistent layers.
        await Promise.allSettled([palettePromise, fontPromise]);

        // ── Step 4: persistent layers (only if still assimilated) ────────────
        if (!this._assimilated) {
            lcardsLog.debug('[BorgAssimilationManager] Deassimilation occurred during intro — skipping persistent layers');
            return;
        }

        const layers = persistentLayers ?? DEFAULTS.persistentLayers;
        if (sem) {
            for (const [slot, layerCfg] of Object.entries(layers)) {
                if (layerCfg?.preset) {
                    const { preset, ...params } = layerCfg;
                    sem.applySlot(slot, preset, params);
                }
            }
        }

        lcardsLog.info('[BorgAssimilationManager] 🟢 Assimilation complete. Resistance is futile.');
    }

    /**
     * Reverse the assimilation — restore palette, font, and clear all SEM effects.
     *
     * Outro uses the same layers format as `lcards.trigger_effect`:
     *   { slot: { preset, ...params } }
     * The `duration` key inside any layer's params determines how long to wait
     * before proceeding to palette revert. The longest duration among all layers
     * is used, with DEFAULTS.outroDuration (1200 ms) as the minimum.
     *
     * The palette returns to the alert mode that was active when assimilate()
     * started; green_alert when none was recorded or it was a Borg alert.
     *
     * @param {Object}  [opts]
     * @param {boolean} [opts.withOutro=true]                    Play outro layers before reverting.
     * @param {Object}  [opts.outroLayers]                       Layers dict for the outro.
     *                                                           Omit to use DEFAULTS.outroLayers.
     *                                                           e.g. { canvas: { preset: 'glitch', duration: 800 } }
     * @param {string}  [opts.revertTransitionStyle='fade_only']  Palette transition back to normal.
     *                                                           One of: 'flash', 'fade_only', 'blur_fade', 'off'.
     * @param {string}  [opts.sound]                             Sound to play at the start, as for assimilate();
     *                                                           omitted: the `borg_deassimilate` sound event.
     * @returns {Promise<void>}
     */
    async deassimilate(opts = {}) {
        const {
            withOutro             = true,
            outroLayers,                  // undefined → use DEFAULTS.outroLayers
            revertTransitionStyle = 'fade_only',
            sound,                        // undefined → the borg_deassimilate sound event
        } = opts;

        if (!this._assimilated) {
            lcardsLog.warn('[BorgAssimilationManager] Not currently assimilated — nothing to revert');
            return;
        }

        // Mark false first so any in-flight assimilate() persistent-layer guard fires.
        this._assimilated = false;
        announceBorg(false);

        // If the canvas intro is still showing, dismiss it immediately so assimilate()
        // doesn't hang waiting for a user click that will never come.
        if (this._introDismiss) {
            this._introDismiss();
            this._introDismiss = null;
        }

        lcardsLog.info('[BorgAssimilationManager] Initiating deassimilation sequence…');
        playBorgSound('borg_deassimilate', sound);

        const tm  = window.lcards?.core?.themeManager;
        const sem = window.lcards?.core?.screenEffectManager;

        // ── Optional outro ────────────────────────────────────────────────────
        if (withOutro && sem) {
            const layers = outroLayers ?? DEFAULTS.outroLayers;

            // Apply each outro layer.
            for (const [slot, layerCfg] of Object.entries(layers)) {
                if (layerCfg?.preset) {
                    const { preset, ...params } = layerCfg;
                    sem.applySlot(slot, preset, params);
                }
            }

            // Wait for the longest duration found in any layer's params.
            const maxDuration = Math.max(
                DEFAULTS.outroDuration,
                ...Object.values(layers).map(l => l?.duration ?? 0),
            );
            await new Promise(r => setTimeout(r, maxDuration));
        }

        // ── Revert palette → font → SEM (in that order to minimise FOUC) ─────
        // Reset any runtime hue override so the next assimilation starts clean.
        resetAlertModeTransform('borg_alert');
        const prior = this._priorAlertMode;
        this._priorAlertMode = null;
        const restoreMode = (typeof prior === 'string' && prior && !/borg/i.test(prior)) ? prior : 'green_alert';
        if (tm) {
            await tm.setAlertMode(restoreMode, { transitionStyle: revertTransitionStyle });
        }
        if (this._fontWasSwapped) {
            revertBorgFont();
            this._fontWasSwapped = false;
        }
        if (sem) {
            sem.clear();
        }

        lcardsLog.info('[BorgAssimilationManager] 🟢 Borg signature neutralised. Systems restored.');
    }

    /**
     * Whether the assimilation mode is currently active.
     * @type {boolean}
     */
    get isAssimilated() {
        return this._assimilated;
    }
}
