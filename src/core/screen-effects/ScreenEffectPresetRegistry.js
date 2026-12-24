/**
 * @fileoverview ScreenEffectPresetRegistry — named preset library for screen-wide effects.
 *
 * Works analogously to the animation preset registry
 * (`core/animation/presets.js`) but targets full-screen overlay slots managed
 * by `ScreenEffectManager`.
 *
 * ## Preset shape
 *
 * ```js
 * {
 *   slot:     'canvas' | 'backdrop' | 'color',
 *   defaults: { ... },                 // merged with caller params
 *   enter(slotEl, resolvedParams) {    // activate the effect
 *     // set up CSS / start rAF loop
 *     return () => { /* cleanup *\/ }; // returned fn stops the effect
 *   },
 *   preload() { ... },                 // optional: fetch what enter() loads lazily
 * }
 * ```
 *
 * A preset whose `enter()` loads code or files lazily declares `preload()`
 * (returning a promise): the connection overlay runs it while Home Assistant
 * is reachable, since the effect may first start when it is not.
 *
 * @module core/screen-effects/ScreenEffectPresetRegistry
 */

import { StaticEffect            } from './effects/StaticEffect.js';
import { PixelateEffect          } from './effects/PixelateEffect.js';
import { GlitchEffect            } from './effects/GlitchEffect.js';
import { ScanlineEffect          } from './effects/ScanlineEffect.js';
import { BorgAssimilationEffect, preloadBorgIntro } from './effects/BorgAssimilationEffect.js';
import { BorgAssaultEffect, preloadBorgAssault } from './effects/BorgAssaultEffect.js';
import { BorgQueenEffect, preloadBorgQueen } from './effects/BorgQueenEffect.js';
import { lcardsLog               } from '../../utils/lcards-logging.js';

// ─────────────────────────────────────────────────────────────────────────────
// Registry implementation
// ─────────────────────────────────────────────────────────────────────────────

class ScreenEffectPresetRegistry {
    constructor() {
        /** @type {Map<string, Object>} */
        this._presets = new Map();
    }

    /**
     * Register (or replace) a named preset.
     *
     * @param {string} name   - Unique effect name (e.g. `'blur'`, `'my-custom'`).
     * @param {Object} preset - Preset definition (see module-level doc for shape).
     */
    register(name, preset) {
        if (!name || typeof name !== 'string') {
            lcardsLog.warn('[ScreenEffectPresetRegistry] register() called with invalid name:', name);
            return;
        }
        if (!preset || typeof preset !== 'object') {
            lcardsLog.warn('[ScreenEffectPresetRegistry] register() called with invalid preset:', name);
            return;
        }
        if (this._presets.has(name)) {
            lcardsLog.debug(`[ScreenEffectPresetRegistry] Overwriting preset: '${name}'`);
        }
        this._presets.set(name, preset);
    }

    /**
     * Retrieve a preset by name.
     *
     * @param {string} name
     * @returns {Object|undefined}
     */
    get(name) {
        return this._presets.get(name);
    }

    /**
     * Check whether a preset is registered.
     *
     * @param {string} name
     * @returns {boolean}
     */
    has(name) {
        return this._presets.has(name);
    }

    /**
     * List all registered preset names.
     *
     * @returns {string[]}
     */
    list() {
        return [...this._presets.keys()];
    }
}

// Module-level singleton
export const screenEffectPresetRegistry = new ScreenEffectPresetRegistry();

// ─────────────────────────────────────────────────────────────────────────────
// Built-in presets
//
// Each preset may optionally declare:
//   label         — human-readable name shown in the visual editor dropdown.
//   params_schema — array of param field specs consumed by the editor:
//                   { key, type, label, [placeholder], [helper],
//                     [min], [max], [step] }
//                   type values: 'text' | 'color-text' | 'number'
// ─────────────────────────────────────────────────────────────────────────────

// ── Backdrop (CSS backdrop-filter) ───────────────────────────────────────────

/**
 * Build a single-param backdrop-filter preset.
 *
 * All five simple filters (blur, saturate, grayscale, contrast, hue-rotate)
 * share identical `enter` / cleanup logic — only the CSS function name, param
 * key, and default value differ.  This factory eliminates the boilerplate.
 *
 * @param {string} label       - Human-readable label shown in the editor.
 * @param {string} cssFn       - CSS function name (e.g. 'blur', 'saturate').
 * @param {string} paramKey    - Key in `params` that holds the value (usually 'amount').
 * @param {string} defaultVal  - Default value string (e.g. '8px', '200%').
 * @param {string} schemaLabel - Field label in the params_schema.
 * @param {string} helper      - Helper text shown beneath the editor field.
 * @returns {Object} Preset definition ready for `screenEffectPresetRegistry.register()`.
 */
function _backdropFilterPreset(label, cssFn, paramKey, defaultVal, schemaLabel, helper) {
    return {
        label,
        slot:     'backdrop',
        defaults: { [paramKey]: defaultVal },
        params_schema: [
            { key: paramKey, type: 'text', label: schemaLabel,
              placeholder: defaultVal, helper },
        ],
        enter(el, params) {
            const val = `${cssFn}(${params[paramKey] ?? defaultVal})`;
            el.style.backdropFilter = el.style.webkitBackdropFilter = val;
            return () => { el.style.backdropFilter = el.style.webkitBackdropFilter = ''; };
        },
    };
}

screenEffectPresetRegistry.register('blur',
    _backdropFilterPreset('Blur',       'blur',       'amount', '8px',   'Blur Amount',
        'CSS blur value: e.g. 4px (subtle), 8px (standard), 20px (heavy)'));

screenEffectPresetRegistry.register('saturate',
    _backdropFilterPreset('Saturate',   'saturate',   'amount', '200%',  'Amount',
        'CSS saturate value: e.g. 150%, 200%, 300%'));

screenEffectPresetRegistry.register('grayscale',
    _backdropFilterPreset('Grayscale',  'grayscale',  'amount', '100%',  'Amount',
        'CSS grayscale amount: 100% = full grayscale, 0% = no effect'));

screenEffectPresetRegistry.register('contrast',
    _backdropFilterPreset('Contrast',   'contrast',   'amount', '200%',  'Amount',
        'CSS contrast value: e.g. 150%, 200%'));

screenEffectPresetRegistry.register('hue-rotate',
    _backdropFilterPreset('Hue Rotate', 'hue-rotate', 'angle',  '180deg', 'Angle',
        'CSS hue-rotate angle: e.g. 90deg, 180deg, 270deg'));

// ── Color tint overlay ────────────────────────────────────────────────────────

screenEffectPresetRegistry.register('color-tint', {
    label:  'Color Tint',
    slot:   'color',
    defaults: { color: 'rgba(0,0,0,0.5)' },
    params_schema: [
        { key: 'color', type: 'color-text', label: 'Tint Color', placeholder: 'rgba(0,0,0,0.5)',
          helper: 'CSS colour: use rgba() to control opacity via the alpha channel, e.g. rgba(180,0,0,0.4)' },
    ],
    enter(el, params) {
        el.style.background = params.color ?? 'rgba(0,0,0,0.5)';
        return () => { el.style.background = ''; };
    },
});

screenEffectPresetRegistry.register('vignette', {
    label:  'Vignette',
    slot:   'color',
    defaults: { opacity: 0.7 },
    params_schema: [
        { key: 'opacity', type: 'number', label: 'Opacity', min: 0, max: 1, step: 0.05,
          helper: 'Edge darkness strength (0–1)' },
    ],
    enter(el, params) {
        const op = params.opacity ?? 0.7;
        el.style.background = `radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,${op}) 100%)`;
        return () => { el.style.background = ''; };
    },
});

// ── Canvas effects ────────────────────────────────────────────────────────────

screenEffectPresetRegistry.register('static', {
    label:  'Static (TV Noise)',
    slot:   'canvas',
    defaults: { opacity: 0.55, scale: 4, color: '#ffffff', tintStrength: 0 },
    params_schema: [
        { key: 'opacity', type: 'number', label: 'Opacity',    min: 0, max: 1,  step: 0.05,
          helper: 'Overall effect opacity (0–1)' },
        { key: 'scale',   type: 'number', label: 'Grain Scale', min: 1, max: 16, step: 1,
          helper: 'Pixel grain size: larger = chunkier noise' },
        { key: 'color',        type: 'color-text', label: 'Tint Color', placeholder: '#ffffff',
          when: { key: 'tintStrength', not_in: [0] },
          helper: 'Base colour blended into the noise per pixel (see Tint Strength)' },
        { key: 'tintStrength', type: 'number', label: 'Tint Strength', min: 0, max: 1, step: 0.05,
          helper: 'Blend amount toward Tint Color (0 = pure white noise)' },
    ],
    enter: StaticEffect,
});

screenEffectPresetRegistry.register('pixelate', {
    label:  'Pixelate',
    slot:   'canvas',
    defaults: { pixelSize: 8, opacity: 0.75, variance: 0.35, baseLight: 80, color: '#8c9aa6', tintStrength: 0 },
    params_schema: [
        { key: 'pixelSize',  type: 'number', label: 'Pixel Size',      min: 2,   max: 64,  step: 2,
          helper: 'Size of each mosaic pixel block' },
        { key: 'opacity',    type: 'number', label: 'Opacity',          min: 0,   max: 1,   step: 0.05,
          helper: 'Overall effect opacity' },
        { key: 'variance',   type: 'number', label: 'Light Variance',   min: 0,   max: 1,   step: 0.05,
          helper: 'Brightness variation between blocks (0 = uniform)' },
        { key: 'baseLight',  type: 'number', label: 'Base Lightness',   min: 0,   max: 255, step: 5,
          helper: 'Base gray level (0 = black, 255 = white, 80 ≈ dark gray)' },
        { key: 'color',        type: 'color-text', label: 'Tint Color', placeholder: '#8c9aa6',
          when: { key: 'tintStrength', not_in: [0] },
          helper: 'Colour blended into each mosaic block (see Tint Strength)' },
        { key: 'tintStrength', type: 'number', label: 'Tint Strength', min: 0, max: 1, step: 0.05,
          helper: 'Blend amount toward Tint Color (0 = neutral gray mosaic)' },
    ],
    enter: PixelateEffect,
});

screenEffectPresetRegistry.register('glitch', {
    label:  'Glitch',
    slot:   'canvas',
    defaults: { intensity: 0.08, maxShift: 40, bandHeight: 4, opacity: 0.85, fps: 20 },
    params_schema: [
        { key: 'intensity',  type: 'number', label: 'Intensity',   min: 0.01, max: 0.5,  step: 0.01,
          helper: 'Fraction of lines displaced per frame (0.01–0.5)' },
        { key: 'maxShift',   type: 'number', label: 'Max Shift',   min: 1,    max: 200,  step: 1,
          helper: 'Maximum horizontal displacement in pixels' },
        { key: 'bandHeight', type: 'number', label: 'Band Height', min: 1,    max: 32,   step: 1,
          helper: 'Height of each glitch strip in pixels' },
        { key: 'opacity',    type: 'number', label: 'Opacity',     min: 0,    max: 1,    step: 0.05,
          helper: 'Overall effect opacity' },
        { key: 'fps',        type: 'number', label: 'FPS',         min: 1,    max: 60,   step: 1,
          helper: 'Animation frame rate' },
    ],
    enter: GlitchEffect,
});

screenEffectPresetRegistry.register('scanlines', {
    label:  'Scanlines',
    slot:   'canvas',
    defaults: { lineHeight: 4, opacity: 0.25, scroll: 0 },
    params_schema: [
        { key: 'lineHeight', type: 'number', label: 'Line Height', min: 1, max: 20, step: 1,
          helper: 'Height of each scanline in pixels' },
        { key: 'opacity',    type: 'number', label: 'Opacity',     min: 0, max: 1,  step: 0.05,
          helper: 'Darkness of the scanline bands (0–1)' },
        { key: 'scroll',     type: 'number', label: 'Scroll Speed', min: 0, max: 10, step: 0.5,
          helper: 'Scroll speed: 0 = static lines' },
    ],
    enter: ScanlineEffect,
});

// ── Easter egg: Borg Assimilation ─────────────────────────────────────────────

// The Borg scenes' colours, shared by all three (the only place their defaults live)
const BORG_COLOR = 'var(--lcars-martian)';
const BORG_GLOW = 'var(--lcards-yellow)';

screenEffectPresetRegistry.register('borg-assimilation', {
    label:  'Borg Tendrils',
    slot:   'canvas',
    defaults: {
        siteCount:       8,
        tendrilsPerSite: 5,
        tendrilLength:   600,
        particleCount:   2,
        color:           BORG_COLOR,
        glowColor:       BORG_GLOW,
        renderer:        'auto',
        cube:            true,
        cubeStyle:       'detailed',
        corruption:      0.5,
        overrun:         0.65,
    },
    params_schema: [
        { key: 'renderer',        type: 'select',     label: 'Renderer',
          options: [
              { value: 'auto',   label: 'Auto (WebGL when available)' },
              { value: 'webgl',  label: 'WebGL' },
              { value: 'canvas', label: 'Classic (Canvas2D)' },
          ],
          helper: 'The WebGL intro adds the assimilation front, Borg circuitry, the Borg cube and signal corruption. Classic plays the original tendril animation. Without WebGL every value plays the classic one' },
        { key: 'siteCount',       type: 'number',     label: 'Injection Sites',      min: 1,   max: 20,   step: 1,
          helper: 'Number of Borg injection points on the screen' },
        { key: 'tendrilsPerSite', type: 'number',     label: 'Tendrils per Site',    min: 1,   max: 24,   step: 1,
          helper: 'Bézier tendrils grown from each injection site' },
        { key: 'tendrilLength',   type: 'number',     label: 'Tendril Length',       min: 100, max: 1200, step: 50,
          helper: 'Maximum tendril reach in pixels: longer tendrils span more of the screen' },
        { key: 'particleCount',   type: 'number',     label: 'Particles per Tendril', min: 0,  max: 6,    step: 1,
          helper: 'Nano-probe particles travelling each tendril continuously (0 = disabled)' },
        { key: 'color',           type: 'color-text', label: 'Tendril Color',        placeholder: BORG_COLOR,
          helper: 'Primary colour for tendrils, branches, and injection sites; supports hex, CSS variables, and computed expressions' },
        { key: 'glowColor',       type: 'color-text', label: 'Glow Color',           placeholder: BORG_GLOW,
          helper: 'Inner glow colour at each injection site and nano-probe particle halos' },
        { key: 'cube',            type: 'boolean',    label: 'Borg cube',
          when: { key: 'renderer', not_in: ['canvas'] },
          helper: 'WebGL only: a rotating Borg cube emerges at the centre of the screen' },
        { key: 'cubeStyle',       type: 'select',     label: 'Cube style',
          options: [
              { value: 'detailed', label: 'Detailed' },
              { value: 'classic',  label: 'Classic (wireframe)' },
              { value: 'model',    label: 'Model (3D file)' },
          ],
          when: [{ key: 'renderer', not_in: ['canvas'] }, { key: 'cube', not_in: [false] }],
          helper: 'WebGL only: Detailed draws a solid cube covered in machinery, with a lattice, glowing spots and a halo. Classic draws the lighter wireframe cube. Model shows a 3D model instead, such as the built-in Borg cube, sphere or Queen' },
        { key: 'src',             type: 'model',      label: 'Model',
          when: [{ key: 'renderer', not_in: ['canvas'] }, { key: 'cube', not_in: [false] }, { key: 'cubeStyle', equals: 'model' }],
          placeholder: 'builtin:borg_cube',
          helper: 'The 3D model in place of the cube: a built-in model, or your own .glb file. Default: the built-in Borg cube' },
        { key: 'corruption',      type: 'number',     label: 'Signal corruption',    min: 0,   max: 1,    step: 0.05,
          when: { key: 'renderer', not_in: ['canvas'] },
          helper: 'WebGL only: strength of the block displacement, tearing and colour fringing bursts (0 = off)' },
        { key: 'overrun',         type: 'number',     label: 'Overrun',              min: 0,   max: 1,    step: 0.05,
          when: { key: 'renderer', not_in: ['canvas'] },
          helper: 'WebGL only: how dark the screen gets behind the assimilation front (0 = circuitry only)' },
    ],
    // The effect runs until BorgAssimilationManager dismisses it (click or timeout).
    // Do not pass a duration here — use sem.apply() not sem.play() for this preset.
    enter: BorgAssimilationEffect,
    preload: preloadBorgIntro,
});

// Borg scene `assault`: the cube cuts sections out of the dashboard, or blows them apart
screenEffectPresetRegistry.register('borg-assault', {
    label:  'Borg Assault',
    slot:   'canvas',
    defaults: {
        attack:      'cut',
        extent:      'whole',
        portion:     50,
        interval:    1000,
        backdrop:    'mixed',
        ending:      'space',
        src:         'builtin:borg_cube',
        color:       BORG_COLOR,
        glowColor:   BORG_GLOW,
    },
    params_schema: [
        { key: 'attack',      type: 'select',     label: 'Attack',
          options: [
              { value: 'cut',   label: 'Cutting beam' },
              { value: 'blast', label: 'Weapons fire' },
              { value: 'mixed', label: 'Both' },
          ],
          helper: 'Cutting beam carves sections out and pulls them into the cube. Weapons fire blows them into drifting debris' },
        { key: 'extent',      type: 'select',     label: 'How much it takes',
          options: [
              { value: 'whole', label: 'The whole screen' },
              { value: 'part',  label: 'Part of it' },
          ],
          helper: 'The whole screen: every section goes, then the ending plays. Part of it: some sections go and the rest of the dashboard stays' },
        { key: 'portion',     type: 'number',     label: 'Share of the sections', min: 10, max: 90, step: 5,
          when: { key: 'extent', equals: 'part' },
          helper: 'Percent of the sections on the screen the cube takes (each card is a section; a large card is split)' },
        { key: 'interval',    type: 'number',     label: 'Time between shots', min: 250, max: 5000, step: 50,
          helper: 'Milliseconds between the first shots; they come faster as the attack goes on' },
        { key: 'backdrop',    type: 'select',     label: 'Behind the holes',
          options: [
              { value: 'mixed',   label: 'Stars and gas' },
              { value: 'stars',   label: 'Stars' },
              { value: 'gas',     label: 'Gas' },
              { value: 'lattice', label: 'Borg lattice' },
              { value: 'black',   label: 'Black' },
          ],
          helper: 'What shows where a section has gone' },
        { key: 'ending',      type: 'select',     label: 'Ending',
          options: [
              { value: 'space',   label: 'Open space' },
              { value: 'lattice', label: 'Borg lattice' },
              { value: 'none',    label: 'None' },
          ],
          when: { key: 'extent', not_in: ['part'] },
          helper: 'Once every section has gone: the rest of the screen goes too and the ship is left alone, Borg lattice grows over everything, or nothing more happens' },
        { key: 'src',         type: 'select',     label: 'Ship',
          options: [
              { value: 'builtin:borg_cube',   label: 'Borg cube' },
              { value: 'builtin:borg_sphere', label: 'Borg sphere' },
          ],
          helper: 'The ship that attacks' },
        { key: 'color',       type: 'color-text', label: 'Color',            placeholder: BORG_COLOR,
          helper: 'Colour of the dashboard pieces' },
        { key: 'glowColor',   type: 'color-text', label: 'Glow Color',       placeholder: BORG_GLOW,
          helper: 'Colour of the beams and the glowing edges' },
    ],
    enter: BorgAssaultEffect,
    preload: preloadBorgAssault,
});

// Borg scene `queen`: the Borg Queen is lowered in and docks into the dashboard
screenEffectPresetRegistry.register('borg-queen', {
    label:  'Borg Queen',
    slot:   'canvas',
    defaults: {
        alcoveCount:  8,
        tendrilCount: 12,
        dockDepth:    0.4,
        dockHold:     true,
        locutus:      true,
        color:        BORG_COLOR,
        glowColor:    BORG_GLOW,
    },
    params_schema: [
        { key: 'alcoveCount',  type: 'number',     label: 'Drone alcoves', min: 0, max: 12, step: 1,
          helper: 'How many drones stand in alcoves beside the Queen; the alcoves get smaller the more there are (Locutus has his own, on top of these)' },
        { key: 'tendrilCount', type: 'number',     label: 'Tendrils',   min: 0, max: 24, step: 1,
          helper: 'Tendrils that spread from where the Queen docks' },
        { key: 'locutus',      type: 'boolean',    label: 'Locutus of Borg',
          helper: 'Locutus stands in a large alcove of his own beside the Queen; the drones keep the other side. Left out on a screen too narrow for him' },
        { key: 'dockDepth',    type: 'number',     label: 'Dock depth', min: 0, max: 0.8, step: 0.05,
          helper: 'How much of her spine goes into the socket (0 = the tip only touches it)' },
        { key: 'dockHold',     type: 'boolean',    label: 'Hold the spine still when docked',
          helper: 'Once docked, the spine stops swaying where it enters the socket' },
        { key: 'color',        type: 'color-text', label: 'Color',      placeholder: BORG_COLOR,
          helper: 'Colour of the tendrils and alcoves' },
        { key: 'glowColor',    type: 'color-text', label: 'Glow Color', placeholder: BORG_GLOW,
          helper: 'Colour of the glows and lamps' },
    ],
    enter: BorgQueenEffect,
    preload: preloadBorgQueen,
});

