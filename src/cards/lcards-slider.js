/**
 * LCARdS Slider Card
 *
 * Interactive slider and gauge card using SVG component templates with dynamic
 * zone injection. Supports sliders for lights, covers, fans, climate, media players,
 * humidifiers, water heaters, valves, and input_number entities, as well as read-only
 * gauge displays for sensors.
 *
 * Architecture:
 * - SVG Component: Card loads a static SVG file defining the visual shell
 *   (borders, masks, elbows) with marked zones via data-zone attributes
 * - Dynamic Generation: Pills/gauge elements are dynamically generated and
 *   injected into the correct zone at runtime
 * - Track System: Pills rendered using count/gap/shape parameters from config
 * - Control Overlay: an invisible role="slider" element over the track (Pointer Events, keyboard)
 * - Preset System: Style presets define visual appearance (pills-basic, gauge-basic)
 *
 * Visual Styles:
 * - Pills: Segmented bar style (preset: 'pills-basic')
 * - Gauge: Ruler with tick marks (preset: 'gauge-basic')
 *
 * Interactivity:
 * - Automatically determined by entity domain (lights, fans, etc. = interactive)
 * - Can be explicitly controlled via control.locked: true|false
 * - Sensors and unknown domains default to locked (display-only)
 *
 * Features:
 * - Preset-based styling matching button card pattern
 * - Separate visual style (pills/gauge) from interactivity (locked state)
 * - Support for light, cover, fan, climate, media_player, humidifier, water_heater,
 *   valve, input_number, number, sensor domains
 * - Configurable control attribute (e.g., brightness, temperature, etc.)
 * - Dynamic pill generation with count, gap, radius, color interpolation
 * - Gauge mode with ruler, ticks, labels, and progress indicator
 * - Memoized content generation for performance
 * - SVG zone-based layout system for flexible visual designs
 * - Inherits text field system from LCARdSButton for consistent API
 *
 * @example Basic Light Slider with Pills (using preset)
 * ```yaml
 * type: custom:lcards-slider
 * entity: light.bedroom
 * preset: pills-basic
 * orientation: horizontal
 * control:
 *   attribute: brightness
 * ```
 *
 * @example Gauge Display (using preset)
 * ```yaml
 * type: custom:lcards-slider
 * entity: sensor.temperature
 * preset: gauge-basic
 * orientation: horizontal
 * ```
 *
 * @example Advanced - Custom style overrides
 * ```yaml
 * type: custom:lcards-slider
 * entity: light.desk
 * preset: pills-basic
 * orientation: vertical
 * style:
 *   track:
 *     segments:
 *       count: 20
 *       gap: 2
 *   gauge:
 *     scale:
 *       tick_marks:
 *         major:
 *           interval: 20
 * control:
 *   locked: false
 * ```
 *
 * @example Advanced SVG Component
 * ```yaml
 * type: custom:lcards-slider
 * entity: light.bedroom
 * preset: pills-basic
 * component: picard-vertical  # Advanced SVG component
 * ```
 */


import { html, css, nothing } from 'lit';
import { morphMarkup } from '../utils/morph-markup.js';
import { LCARdSButton } from './lcards-button.js';
import { lcardsLog } from '../utils/lcards-logging.js';
import { loadChunk } from '../utils/update-notice.js';
import { prefersReducedMotion } from '../utils/reduced-motion.js';
import { UnifiedTemplateEvaluator } from '../core/templates/UnifiedTemplateEvaluator.js';
import { escapeHtml } from '../utils/StringUtils.js';
import { ColorUtils } from '../core/themes/ColorUtils.js';
import { deepMerge } from '../utils/deepMerge.js';
import { resolveThemeTokensRecursive } from '../utils/lcards-theme.js';
import { haFormatStateParts, extractUnit, haFormatNumber } from '../utils/ha-entity-display.js';
import { ringNameFollowsFill, RING_FILL_TOKEN } from './slider-ring-text.js';

// Import unified schema
import { getSliderSchema } from './schemas/slider-schema.js';
import { DEFAULT_CONTROL_ATTRIBUTE, controlSetter, controlServiceCall, controlValueFromEntity, controlRange } from './slider-control.js';
import { createLiveSender } from './slider-live-update.js';
import { sliderOptions, optionIndex, optionValue, optionLabel } from './slider-options.js';
import { hoursFromNowLabel, detentValue, bandLanes, bandAcross, clockTicks, timelineBadgeText, laneBox, dayKey, dayForecasts } from './slider-timeline.js';
import { skyIconPath } from '../core/places/sky-icons.js';
import { placeOf } from '../core/bindings/entity-key.js';
import { hoursFromNowText } from '../core/templates/console-tokens.js';
import { useAmPm } from '../utils/ha-locale.js';
import { TEXT_POSITIONS } from './schemas/schema-options.js';
import { attachGestures } from '../base/gestures.js';
import { resolveFollow, followsKey, consoleEntity } from '../core/bindings/follow-value.js';
import { POINTER_TRIGGERS } from '../core/animation/TriggerManager.js';
import {
    arcPath, fractionToAngle, pointToFraction, hitsRing, fractionToValue, snapValue, scaleValues, fitTickIntervals,
    estimateTextWidth, labelCentre, markerRadialSpan, ringMarkerSize, ringLayout, RING_MARKER_ALIGN, TICK_GAP
} from './slider-ring-geometry.js';

/** Animation triggers the border action handlers fire; every other trigger runs on the card scope. */
// The triggers the border's gesture handling fires (TriggerManager's list)
const INTERACTIVE_TRIGGERS = POINTER_TRIGGERS;
/** @type {Map<string, any>} returns of a key (control.reset_after) whose slider left the page before they were due, by console and key */
const LEFT_RESETS = new Map();


/**
 * COLOR RESOLUTION PATTERNS:
 *
 * Colours go through the LCARdSCard helpers (doc/development/colour-resolution.md),
 * which accept a plain colour or a state map alike:
 *
 * 1. _resolveColorValue() - concrete colour for SVG attributes (fills, strokes, borders
 *    via _resolveBorderFill()) and Canvas2D; resolves var() against this card's element
 * 2. _resolveEntityStateColor() - for HTML/CSS (inline styles), where var() stays live
 * 3. _resolveStateBorderColor() - _resolveEntityStateColor() with the slider's border default
 */

export class LCARdSSlider extends LCARdSButton {

    /** Card type identifier for CoreConfigManager */
    static CARD_TYPE = 'slider';

    static get properties() {
        return {
            ...super.properties,
            _sliderValue: {
                type: Number,
                state: true,
                hasChanged(newVal, oldVal) {
                    // Only trigger re-render if value actually changed
                    // Handle NaN edge case (NaN !== NaN is true, but we want false)
                    if (isNaN(newVal) && isNaN(oldVal)) return false;
                    return newVal !== oldVal;
                }
            },
            _mode: { type: String, state: true },
            _sliderStyle: { type: Object, state: true },
            _containerSize: { type: Object, state: true }
        };
    }

    static get styles() {
        return [
            super.styles,
            css`
                /* Indicator lights of the Picard components (pulseStyle() in
                 * components/sliders/picard.js): a CSS opacity animation runs on the
                 * compositor, where SVG <animate> repainted the gauge every frame */
                @keyframes lcards-slider-pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.3; }
                }

                :host {
                    display: block;
                    /* width: 100% omitted — see LCARdSCard base comment (overflows with card_margin).
                     * height: 100% inherited from LCARdSCard base. */
                }

                .slider-container {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    position: relative;
                    box-sizing: border-box;
                    overflow: visible;
                    /* CSS borders applied via inline styles from config */
                    /* Floor matches .button-container in lcards-button.js so the slider
                     * is visible in auto-height grid rows (height:100% collapses to 0
                     * when the grid track has no explicit minimum). Overridden at runtime
                     * by config.min_height / config.height inline styles. */
                    min-height: var(--lcards-button-min-height, 56px);
                }

                /* The SVG is positioned absolute so it fills the container without
                 * participating in flow layout. This is the critical break in the
                 * height feedback loop:
                 *   flow SVG → container content height → host height → size-ref → loop
                 * With position:absolute the SVG has zero flow contribution. The
                 * container height is determined entirely by CSS/grid (height:100%
                 * resolves from the grid track), the SVG silently fills it.
                 * NOTE: The SVG is injected via morphMarkup() so it has no class; the
                 * child selector (.slider-container > svg) is required to reach it.
                 * .slider-svg is kept as a fallback for any direct SVG element usage. */
                .slider-container > svg,
                .slider-svg {
                    position: absolute;
                    inset: 0;
                    display: block;
                    width: 100%;
                    height: 100%;
                    overflow: visible;
                }

                .text-overlay {
                    position: absolute;
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                    pointer-events: none;
                    z-index: 5;
                }

                .text-field {
                    font-family: var(--lcars-font, var(--lcars-fallback-font, 'Antonio')), 'Antonio', sans-serif;
                    font-size: 14px;
                    line-height: 1.2;
                    color: var(--lcars-text-light, #ffffff);
                    white-space: nowrap;
                }

                /* Live drag-value badge (style.drag_badge). Left/top are written
                 * imperatively per drag frame (see _updateDragBadgePosition()) to avoid
                 * a full Lit re-render on every pointer-move; opacity is animated via
                 * CSS, but transition-duration is set imperatively per show/hide call
                 * (_showDragBadge()/_hideDragBadge()) — always 0ms on show (instant
                 * pop-in) and only configurable on hide (release.duration/behavior). */
                .drag-badge {
                    position: absolute;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    white-space: nowrap;
                    pointer-events: none;
                    z-index: 15;
                    padding: 2px 8px;
                    border-radius: var(--ha-border-radius-pill, 9999px);
                    font-family: var(--lcars-font, var(--lcars-fallback-font, 'Antonio')), 'Antonio', sans-serif;
                    line-height: 1.2;
                    opacity: 0;
                    transition-property: opacity;
                    transition-timing-function: ease-out;
                }

                .drag-badge.horizontal {
                    transform: translate(-50%, 8px);
                }

                /* drag_badge.position: above (over a level track) */
                .drag-badge.horizontal-above {
                    transform: translate(-50%, calc(-100% - 8px));
                }

                .drag-badge.vertical-right {
                    transform: translate(8px, -50%);
                }

                .drag-badge.vertical-left {
                    /* Extra clearance vs. vertical-right's 8px — picard's decorative
                     * shell puts the thumb control closer to the track's left edge,
                     * so 8px alone left the badge overlapping it. */
                    transform: translate(calc(-100% - 20px), -50%);
                }

                .drag-badge.center {
                    transform: translate(-50%, -50%);
                }

                .drag-badge.visible {
                    opacity: 1;
                }

                /* Ring gauge pointer/keyboard overlay (component: ring). Round, so
                 * the focus ring follows the ring; presses off the band are ignored
                 * in _handleRingPointerDown(). */
                .ring-overlay {
                    position: absolute;
                    z-index: 10;
                    border-radius: var(--ha-border-radius-circle, 50%);
                    cursor: pointer;
                    touch-action: none;
                    outline: none;
                    -webkit-tap-highlight-color: transparent;
                }

                /* Off unless style.ring.focus_ring: most rings are used by touch. */
                .ring-overlay.show-focus:focus-visible {
                    outline: var(--ha-border-width-md, 2px) solid var(--primary-color, var(--lcards-orange));
                    outline-offset: 2px;
                }

                /* The track's pointer/keyboard overlay. Vertical: the drag is ours, not a
                 * scroll. Horizontal: a vertical swipe still scrolls the page */
                .vertical-slider-overlay {
                    touch-action: none;
                }
                .horizontal-slider-overlay {
                    touch-action: pan-y;
                }
                /* control.drag: handle. Only the handle keeps the touch; the rest of the
                 * track scrolls the page, and a mouse press there does nothing */
                .slider-input-overlay[data-drag='handle'] {
                    touch-action: pan-y;
                    cursor: default;
                }
                .slider-handle-hit {
                    position: absolute;
                    touch-action: none;
                    cursor: grab;
                }

                .slider-input-overlay {
                    position: absolute;
                    outline: none;
                    cursor: pointer;
                    z-index: 10;
                    pointer-events: auto;
                    -webkit-tap-highlight-color: transparent;
                }

                .slider-loading {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 40px;
                    color: var(--primary-text-color, var(--lcards-moonlight, #d3d3d3));
                    font-size: 14px;
                    opacity: 0.7;
                }

                /* Pills styling */
                .pill {
                    transition: opacity 0.15s ease-out;
                }

                /* Gauge indicator styling */
                .gauge-indicator {
                    transition: cy 0.15s ease-out, cx 0.15s ease-out;
                }
            `
        ];
    }

    constructor() {
        super();

        // Slider state
        this._sliderValue = 0;
        this._mode = 'pills'; // 'pills' or 'gauge'
        this._sliderStyle = null;
        this._containerSize = { width: 200, height: 60 };
        /** An update ran while the card was off the page: its animation scope is made when it is back */
        this._scopeWaiting = false;

        // SVG component state
        this._componentLoaded = false;
        this._componentLoadFailed = false; // a load that failed for good (not one still waiting)
        this._componentMetadata = null;   // NEW: Component metadata (zones, features, etc.)

        // Render function architecture
        this._componentRenderer = null;           // Component render() function
        this._componentCalculateZones = null;     // Component calculateZones() function

        // Memoization for performance
        this._memoizedTrack = null;
        this._memoizedTrackConfig = null;
        this._memoizedGauge = null;
        this._memoizedGaugeConfig = null;

        // Alert mode subscription

        // Resolved numeric values for value-based (marker) range entries
        this._resolvedMarkerValues = [];

        // Value-tween state (see value_tween config). _displayValue/_displayMarkerValues
        // are plain (non-reactive) fields — they're mutated every animation frame by
        // the value follower and must NOT trigger a Lit re-render each tick. The
        // authoritative _sliderValue/_resolvedMarkerValues (both reactive/tracked
        // elsewhere) always reflect the true target; these track the currently-painted
        // (possibly mid-tween) visual position, applied imperatively by
        // _updateAnimatedElements() on top of the already-correct full render.
        this._displayValue = 0;
        /** @type {(() => void) | null} the console key subscription (control.key) */
        this._keyUnsubscribe = null;
        /** @type {ReturnType<typeof setTimeout> | null | undefined} the minute's redraw of a timeline's marks (_followClock) */
        this._clockTimer = null;
        /** @type {(() => void) | null} the console keys the ranges read (_followRangeKeys) */
        this._rangeKeysUnsubscribe = null;
        /** @type {import('./slider-options.js').SliderOption[]} control.options as used (empty: an ordinary slider) */
        this._options = [];
        /** @type {any} the timer of control.reset_after */
        this._keyResetTimer = null;
        /** when that timer is due, ms */
        this._keyResetAt = 0;
        this._displayMarkerValues = [];
        // The glide under way (the follower below while it moves), else null
        /** @type {any} */
        this._valueTween = null;
        // anime.js createAnimatable over the shown value and markers (_createValueFollow),
        // the settings it was built with, what it glides to and where markers started
        /** @type {any} */
        this._valueFollow = null;
        /** @type {string|null} */
        this._valueFollowKey = null;
        /** @type {{ value: number, markers: Array<number|null> } | null} */
        this._followTargets = null;
        /** @type {Array<number|null>} */
        this._followStartMarkers = [];
        // True from the moment _handleHassUpdate() decides a tween WILL start through
        // to _maybeStartValueTween() actually creating the anime instance. Needed
        // because _effectiveSliderValue()/_effectiveMarkerValue() must already return
        // the OLD (pre-change) value for the "settle" render that happens BEFORE the
        // tween exists — otherwise that render flashes straight to the final value,
        // and the tween starting immediately afterward visibly rewinds back to the
        // old position before animating forward. See _handleHassUpdate() for the fix.
        this._pendingTween = false;
        // Last _lightColorValue that actually caused a memoization invalidation —
        // see _onLightColorChanged() for why this dedupe exists.
        this._lastInvalidatedLightColor = null;

        // Pills-mode marker-pill highlight state (populated by _generatePillsSVG(),
        // consumed by _updatePillOpacities() every real render and every value_tween
        // animation frame — see _updatePillOpacities() for why this is dynamic rather
        // than baked into the SVG string).
        this._pillMarkerStyles = [];
        this._lastMarkedPillIndex = new Map();

        // Control configuration (derived from config + entity)
        this._controlConfig = {
            min: 0,
            max: 100,
            step: 1,
            attribute: null,
            locked: false
        };

        // Border interaction states (hover/pressed) for Default component
        // Each border can have independent hover/pressed colors
        this._borderHoverStyles = { left: null, top: null, right: null, bottom: null };
        this._borderPressedStyles = { left: null, top: null, right: null, bottom: null };
        this._borderInteractivityCleanups = { left: null, top: null, right: null, bottom: null };
        this._borderActionCleanups = { left: null, top: null, right: null, bottom: null };

        // Unified border hover state (all borders hover together as one frame)
        this._allBordersHovering = false;
        this._borderHoverRestoreTimer = null;
        this._borderElements = { left: null, top: null, right: null, bottom: null };

        // Display configuration (derived from config + entity)
        // Defines visual scale range (what pills/gauge render)
        this._displayConfig = {
            min: 0,
            max: 100,
            unit: ''
        };

        // Entity domain for behavior
        this._domain = null;

        this._isDragging = false;
        /** The value moved after the press: the release sound plays (_playReleaseSound()) */
        this._dragMoved = false;

        // Live drag-value badge (style.drag_badge). _dragBadgeEl is a cached shadow-DOM
        // reference (queried lazily on first use) written to imperatively on every drag
        // tick — see _updateDragBadgePosition(). _dragBadgeZone caches the control-zone
        // pixel box + orientation from the most recent full render (_renderWithRenderer())
        // so per-frame position math never needs to re-run zone calculation.
        this._dragBadgeEl = null;
        this._dragBadgeZone = null;

        // Ring gauge (component: ring): layout from the last render, the drag's
        // previous fraction (seam guard) and the keyboard commit timer.
        /** @type {import('./slider-ring-geometry.js').RingLayout|null} */
        this._ringLayout = null;
        /** @type {number|null} */
        this._ringDragFraction = null;
        /** @type {ReturnType<typeof setTimeout>|null} */
        this._ringKeyCommitTimer = null;
    }

    /**
     * Called when config is set
     * Overrides button's _onConfigSet to skip button style resolution
     * @protected
     * @override
     */
    _onConfigSet(config) {
        // Call LCARdSCard._onConfigSet() directly, skipping button's override
        // This prevents button's _resolveButtonStyleSync() from running
        // We need LCARdSCard's setup (entity, rules, datasources) but not button's style resolution
        Object.getPrototypeOf(LCARdSButton.prototype)._onConfigSet.call(this, config);

        // Process SVG configuration (slider-specific logic)
        this._processSvgConfig();

        // Resolve style FIRST (synchronously, with manual preset resolution)
        // This happens BEFORE CoreConfigManager async processing
        this._resolveSliderStyleSync();

        // Update entity context (reads style.track.type from merged style)
        this._updateEntityContext();
        // a console key in place of the entity
        if (this._keyTarget()) {
            this._sliderValue = this._keyValue();
            if (!this._valueTween) this._displayValue = this._sliderValue;
        }
        this._followKey();
        this._followRangeKeys();
        this._followClock();

        // Load SVG component if specified
        if (config.component) {
            this._loadSliderComponent();
        }

        // Re-process templates now that slider style is resolved
        if (this._initialized) {
            this._scheduleTemplateUpdate();
        } else {
            this._needsInitialTemplateProcessing = true;
        }

        lcardsLog.debug(`[LCARdSSlider] Config set`, {
            entity: config.entity,
            component: config.component,
            mode: this._mode,
            domain: this._domain
        });
    }

    /**
     * Hook called when config is updated by CoreConfigManager
     * Re-resolve slider style to use the merged config with provenance tracking
     * @protected
     * @override
     */
    _onConfigUpdated() {
        lcardsLog.debug(`[LCARdSSlider] Config updated by CoreConfigManager, re-resolving slider style`);

        // A ring preset's name is "in the fill colour": follow the user's own fill.
        if (this.config?.component === 'ring') {
            this.config = ringNameFollowsFill(this.config, this._rawConfig,
                this.getThemeToken(RING_FILL_TOKEN.slice('theme:'.length)));
        }

        // Re-process SVG configuration (in case config was replaced by CoreConfigManager)
        this._processSvgConfig();

        // Re-resolve slider style with the new merged config (has provenance!)
        this._resolveSliderStyleSync();

        // Always load component (defaults to 'default' if not specified)
        this._loadSliderComponent();

        // Re-update entity context (now reads the correct style.track.type from merged preset)
        this._updateEntityContext();

        // Evaluate templates against the merged config: preset text fields (a preset's
        // name/state) only arrive here. LCARdSButton._onConfigUpdated does the same.
        if (this._initialized) {
            this._scheduleTemplateUpdate();
        }
    }

    /**
     * Hook called after templates are processed (from base class)
     * Overrides button's version to use slider style resolution
     * @protected
     * @override
     */
    _onTemplatesChanged() {
        lcardsLog.debug(`[LCARdSSlider] Templates changed, re-resolving slider style`);

        // Resolve slider style after templates change
        this._resolveSliderStyleSync();

        // CRITICAL: Always trigger re-render when templates change
        this.requestUpdate();
    }

    /**
     * Override button's SVG config processing
     * Slider has its own component system and doesn't use button presets
     * @protected
     * @override
     */
    _processSvgConfig() {
        // Skip button's preset loading - slider handles components via _loadSliderComponent()
        // This prevents "Component preset not found" errors for slider components
        lcardsLog.debug(`[LCARdSSlider] _processSvgConfig override - skipping button preset logic`);
    }

    /**
     * Handle HASS updates
     * @protected
     */
    /**
     * The slider resolves its own style (_resolveSliderStyleSync) and follows its
     * entity's value itself: no button style resolve on attribute changes.
     * @returns {boolean}
     * @protected
     * @override
     */
    _styleFollowsAttributes() {
        return false;
    }

    /**
     * Bust the SVG memoization cache whenever the light-colour CSS variable
     * changes so subsequent renders pick up the new resolved colour instead
     * of the stale cached SVG (which may have been built before the variable
     * was set on the first render after a card reload).
     *
     * This hook used to fire on every Home Assistant update (any entity in the
     * install), which forced a full gauge SVG rebuild (bypassing the configHash
     * memoization, since _invalidateMemoization() nulls the cache directly) on
     * every unrelated push, e.g. a once-per-second clock sensor, landing inside
     * nearly every value_tween window as a consistently timed jank. The base class
     * now calls it only when the colour or brightness changed (2026-11-17); the
     * dedupe below stays, so a brightness-only change doesn't rebuild either.
     * @protected
     * @override
     */
    _onLightColorChanged() {
        if (this._lightColorValue === this._lastInvalidatedLightColor) return;
        this._lastInvalidatedLightColor = this._lightColorValue;
        this._invalidateMemoization();
    }

    /**
     * A marker or a band whose value is a template is worked out on every hass (_resolveMarkerValues).
     * @returns {boolean}
     * @protected
     * @override
     */
    _needsEveryHass() {
        if (super._needsEveryHass()) return true;
        const ranges = this._sliderStyle?.ranges ?? this.config?.style?.ranges;
        return Array.isArray(ranges) && ranges.some((/** @type {any} */ r) => r && ['value', 'min', 'max'].some((k) => typeof r[k] === 'string' || (r[k] && typeof r[k] === 'object')));
    }

    _handleHassUpdate(newHass, oldHass) {
        // Call parent to handle state-based color resolution
        super._handleHassUpdate(newHass, oldHass);

        // Snapshot marker values before _resolveMarkerValues() below overwrites them,
        // so a value_tween (if one starts) knows what to animate FROM.
        const prevResolvedMarkerValues = [...(this._resolvedMarkerValues || [])];

        let previousValue = this._sliderValue;
        let valueChanged = false;

        // Update entity value (only when a primary entity is configured)
        if ((this.config.entity || this._placeShown()) && this._entity) {
            // (the place's weather can arrive after the config, or give way to the entity)
            if (this.config.place || this.config.place_key) this._readDomain();
            // Skip syncing the visual value while the user is actively dragging.
            // HASS can push a new state for the entity mid-drag (polling
            // integrations, unrelated attribute churn, echoed context) before our
            // own service call has gone out on release — overwriting _sliderValue
            // here would snap the handle back to the stale entity value out from
            // under the user's finger/pointer. See issue #392.
            // also while a live update is settling: a light's late state echo would
            // move the handle back to where it was two sends ago
            const isDragging = this._isDragging || !!this._liveSender?.holding();

            if (!isDragging) {
                // Get new value and set it
                // Lit's hasChanged() automatically determines if re-render is needed
                const newValue = this._getEntityValue(this._entity);
                previousValue = this._sliderValue;

                this._sliderValue = newValue;
                valueChanged = !!oldHass && previousValue !== newValue;

                // Log value changes (first load or actual change)
                if (!oldHass || previousValue !== newValue) {
                    lcardsLog.debug(`[LCARdSSlider] Value ${!oldHass ? 'initialized' : 'changed'}: ${previousValue} -> ${newValue}`);
                }
            } else {
                lcardsLog.trace(`[LCARdSSlider] Skipping value sync from HASS — drag in progress`);
            }

            // Update control config if entity attributes changed
            this._updateControlConfig();
        }

        // Always re-resolve range templates — range bounds and colors may reference
        // entities other than the primary entity (tracked via the _updateTrackedEntities
        // override, so the base class's own re-render gate already covers them).
        // Called unconditionally so cards with no primary entity but with dynamic
        // range templates also respond correctly.
        this._resolveMarkerValues();

        if (!oldHass) {
            // First render — nothing to tween from yet.
            this._displayValue = this._sliderValue;
            this._displayMarkerValues = [...(this._resolvedMarkerValues || [])];
            return;
        }

        const markersChanged = this._markersChanged(prevResolvedMarkerValues, this._resolvedMarkerValues);
        const willTween = (valueChanged || markersChanged) && this._valueTweenAvailable();

        if (willTween) {
            if (!this._valueTween) {
                // Not already mid-tween: hold display state at the OLD position through
                // the "settle" render below (which otherwise draws the new authoritative
                // value/markers immediately) — _pendingTween tells
                // _effectiveSliderValue()/_effectiveMarkerValue() to keep returning this
                // instead of the new target until the tween itself takes over. Without
                // this, the settle render flashes to final and the tween — which always
                // starts from the OLD value — then visibly rewinds before animating
                // forward, on every single change. If a tween IS already running,
                // leave _displayValue/_displayMarkerValues alone; they already hold the
                // correct current in-flight position (already gated by _valueTween).
                this._displayValue = previousValue;
                this._displayMarkerValues = [...prevResolvedMarkerValues];
                this._pendingTween = true;
            }
            const fromValue = previousValue;
            const toValue = this._sliderValue;
            // Wait for this update cycle's DOM to reflect the new (target) state before
            // starting the tween overlay — see _maybeStartValueTween() for why.
            this.updateComplete.then(() => {
                this._maybeStartValueTween(fromValue, toValue, prevResolvedMarkerValues);
            });
        } else if (!this._valueTween) {
            // No tween will run and none is active — mirror the authoritative value
            // immediately (today's snap behavior: disabled, reduced-motion, or no
            // actual change).
            this._pendingTween = false;
            this._displayValue = this._sliderValue;
            this._displayMarkerValues = [...(this._resolvedMarkerValues || [])];
        }
    }

    /**
     * True if any resolved marker/range value differs between two snapshots
     * (including a changed marker count).
     * @private
     */
    _markersChanged(prev, curr) {
        if (!curr || curr.length === 0) return false;
        if (!prev || prev.length !== curr.length) return true;
        return curr.some((v, i) => v !== prev[i]);
    }

    /**
     * Whether a value_tween can actually run right now (config enabled, OS motion
     * preference allows it, anime.js is available). Shared between
     * _handleHassUpdate() (to decide whether to hold display state at the old value)
     * and _maybeStartValueTween() (to decide whether to actually start one).
     * @private
     */
    _valueTweenAvailable() {
        const tweenConfig = this.config?.value_tween;
        const enabled = tweenConfig?.enabled !== false;
        const reducedMotion = prefersReducedMotion();
        const createAnimatable = window.lcards?.anim?.animejs?.createAnimatable;
        return enabled && !reducedMotion && typeof createAnimatable === 'function' && !!this.shadowRoot;
    }

    /**
     * Start (or redirect) a value_tween animation that eases the gauge fill, value
     * indicator, pills, threshold markers, and value text from their previous visual
     * position to the newly-rendered one.
     *
     * By the time this runs (deferred via updateComplete), the full SVG has already
     * been rebuilt — but _handleHassUpdate() arranged for _pendingTween to hold
     * _displayValue/_displayMarkerValues at the OLD position for that render (see its
     * comment), so this DOM already shows the old state, not the new target. This
     * method takes over from there, animating from the old position to the new one
     * that render is otherwise fully correct for, the same way _updatePillOpacities()
     * has always mutated pill attributes in place after render.
     * @param {number} from - Previous slider value
     * @param {number} to - New (current) slider value
     * @param {Array<number|null>} prevMarkerValues - Previous _resolvedMarkerValues snapshot
     * @private
     */
    _maybeStartValueTween(from, to, prevMarkerValues) {
        const tweenConfig = this.config?.value_tween;
        const targetMarkers = this._resolvedMarkerValues || [];
        const available = this._valueTweenAvailable();

        if (!available) {
            this._stopValueFollow();
            this._pendingTween = false;
            this._setPillTransitionsSuspended(false);
            this._displayValue = to;
            this._displayMarkerValues = [...targetMarkers];
            return;
        }

        // Pills have their own CSS opacity transition (.pill { transition: opacity
        // 0.15s ease-out }), added long before this feature to softly fade a single
        // once-per-real-render opacity change. Now that value_tween drives opacity
        // every animation frame, that CSS transition keeps retargeting mid-flight and
        // never catches up — producing a visible jank/pause right as the JS tween
        // stops and the CSS transition has to finish its own lagging 150ms. Suspend it
        // for the duration of the JS tween; restore it when the glide settles so the
        // original lightweight fade still applies whenever value_tween is off/disabled.
        const pillsTargeted = tweenConfig?.targets?.track !== false && this._mode === 'pills';
        this._setPillTransitionsSuspended(pillsTargeted);

        const duration = Math.max(0, Math.min(5000, tweenConfig?.duration ?? 500));
        const easeName = tweenConfig?.ease ?? 'outQuad';
        this._followTargets = { value: to, markers: [...targetMarkers] };

        // A glide under way with the same settings is retargeted where it is
        // (createAnimatable); otherwise a new follower starts from the shown position:
        // mid-glide the painted one, settled the old value (the follower would hold a
        // stale value after a drag, which moves the slider without it).
        const key = `${duration}|${easeName}|${targetMarkers.length}`;
        if (!this._valueTween || !this._valueFollow || this._valueFollowKey !== key) {
            const startFrom = this._valueTween ? this._displayValue : from;
            const startMarkers = this._valueTween ? (this._displayMarkerValues || prevMarkerValues) : prevMarkerValues;
            this._stopValueFollow();
            this._valueFollow = this._createValueFollow(startFrom, targetMarkers.map((tm, i) => startMarkers[i] ?? tm), duration, easeName);
            this._valueFollowKey = key;
            this._displayValue = startFrom;
            this._displayMarkerValues = targetMarkers.map((tm, i) => startMarkers[i] ?? tm);
            this._followStartMarkers = [...startMarkers];
        }
        // The follower now owns display state via _valueTween: the "about to tween"
        // placeholder is no longer needed.
        this._pendingTween = false;
        this._valueTween = this._valueFollow;

        const follow = this._valueFollow;
        follow.v(to);
        targetMarkers.forEach((tm, i) => { if (tm != null) follow[`m${i}`](tm); });
    }

    /**
     * An anime.js animatable (createAnimatable) over the shown value and markers.
     * `v` is the value and `m0`, `m1`, ... the markers; each glides to whatever it is
     * set to next, from where it is. anime.js writes them through setters, which
     * paint once per frame.
     *
     * 'spring' isn't a named anime.js ease string: it is a spring() built from
     * {duration, bounce} (the "perceived duration" API), so its settling time tracks
     * value_tween.duration. anime.js ignores `duration` when the ease is a spring and
     * uses the spring's own settlingDuration; a spring built from raw
     * {mass, stiffness, damping} would settle in about 1.7 s whatever the duration.
     * bounce 0.5 is a damping ratio of 0.5, the visibly bouncy spring the slider has
     * always had (a lower bounce reads as no spring at all).
     * @param {number} startValue
     * @param {Array<number|null>} startMarkers - one per resolved marker
     * @param {number} duration
     * @param {string} easeName
     * @returns {any}
     * @private
     */
    _createValueFollow(startValue, startMarkers, duration, easeName) {
        const anim = /** @type {any} */ (window.lcards.anim.animejs);
        const ease = easeName === 'spring' ? anim.spring({ duration, bounce: 0.5 }) : easeName;
        /** @type {Record<string, number>} */
        const values = { v: startValue };
        startMarkers.forEach((m, i) => { values[`m${i}`] = m ?? 0; });

        const state = {};
        let scheduled = false;
        let follow = null;
        const paint = () => {
            scheduled = false;
            if (!follow || this._valueFollow !== follow) return;
            this._onValueFollowFrame(values, follow);
        };
        /** @type {Record<string, any>} */
        const props = {};
        for (const key of Object.keys(values)) {
            Object.defineProperty(state, key, {
                enumerable: true,
                get: () => values[key],
                set: (x) => {
                    values[key] = x;
                    if (!scheduled) { scheduled = true; queueMicrotask(paint); }
                }
            });
            props[key] = { duration, ease };
        }
        follow = anim.createAnimatable(state, props);
        return follow;
    }

    /**
     * One painted frame of the value follower: the shown value and markers, then the
     * elements that show them; when every property has arrived, the final values.
     * @param {Record<string, number>} values
     * @param {any} follow
     * @private
     */
    _onValueFollowFrame(values, follow) {
        const targets = this._followTargets || { value: this._sliderValue, markers: [] };
        const startMarkers = this._followStartMarkers || [];
        this._displayValue = values.v;
        this._displayMarkerValues = targets.markers.map((tm, i) =>
            (tm == null || startMarkers[i] == null) ? tm : values[`m${i}`]);
        this._updateAnimatedElements();

        const settled = Object.values(follow.animations || {}).every((/** @type {any} */ a) => a.completed || a.paused);
        if (settled) {
            this._displayValue = targets.value;
            this._displayMarkerValues = [...targets.markers];
            this._valueTween = null;
            this._setPillTransitionsSuspended(false);
        }
    }

    /**
     * Stop the value follower where it is (disconnect, or motion no longer allowed).
     * @private
     */
    _stopValueFollow() {
        const follow = this._valueFollow;
        this._valueFollow = null;
        this._valueFollowKey = null;
        this._valueTween = null;
        follow?.revert();
    }

    /**
     * Suspend (or restore) the `.pill` CSS opacity transition. Must be suspended
     * while value_tween is driving pill opacity every frame — see the comment in
     * _maybeStartValueTween() for why the two otherwise fight and produce jank.
     * @param {boolean} suspend
     * @private
     */
    _setPillTransitionsSuspended(suspend) {
        if (!this.shadowRoot) return;
        /** @type {NodeListOf<SVGElement>} */
        const pills = (this.shadowRoot.querySelectorAll('.pill'));
        pills.forEach((pill) => {
            pill.style.transition = suspend ? 'none' : '';
            // the pills stay across renders (morphMarkup): leave no empty style attribute
            if (!suspend && !pill.getAttribute('style')) pill.removeAttribute('style');
        });
    }

    /**
     * First update hook - setup ResizeObserver and initial value
     * @protected
     */
    _handleFirstUpdate(changedProperties) {
        // NOTE: Do NOT call super._handleFirstUpdate(): the button's version sets up
        // button actions and sizing the slider does differently. It also runs the
        // first template pass, so that part is repeated here.

        // Templates (text fields, including a preset's name/state, and style values)
        // whose config arrived before the first render: evaluate them now. Without this
        // they stayed raw ("[[[return ...]]]" on screen) until the entity next changed.
        if (this._needsInitialTemplateProcessing) {
            this._needsInitialTemplateProcessing = false;
            this._scheduleTemplateUpdate();
        }

        // Setup auto-sizing
        this._setupAutoSizing((width, height) => {
            this._containerSize = { width, height };
            this._invalidateMemoization();
            this.requestUpdate();
        });

        // Initialize slider value from entity (or from its console key)
        if (this._entity) {
            this._sliderValue = this._getEntityValue(this._entity);
        } else if (this._keyTarget()) {
            this._sliderValue = this._keyValue();
        }
        this._displayValue = this._sliderValue;
        this._displayMarkerValues = [...(this._resolvedMarkerValues || [])];

        // NEW: Trigger initial pill opacity update
        if (this._mode === 'pills') {
            // Use requestAnimationFrame to ensure SVG is rendered before updating
            requestAnimationFrame(() => {
                this._updatePillOpacities();
            });
        }

        // Register for rules
        // Rules target the card by its own id (as on a button) and by its tags
        const tags = ['slider', ...(Array.isArray(this.config.tags) ? this.config.tags : [])];
        this._registerOverlayForRules(this.config.id || `slider-${this._cardGuid}`, 'slider', tags);
    }

    /**
     * Pre-evaluate Jinja2/JS templates found in the style config so that
     * synchronous SVG generation can call `_resolveTemplateValue()` and get
     * the already-resolved result from `_evaluatedStyleCache`.
     * @returns {Promise<boolean>} whether any template result changed
     * @protected
     * @override
     */
    async _processCustomTemplates() {
        let evaluated = false;
        if (this.config.style) {
            evaluated = !!(await this._preEvaluateStyleTemplates(this.config.style, 'style'));
        }
        // A marker label or template evaluated here counts as a change, as the
        // button's own style ones do
        evaluated = (await this._preEvaluateMarkerLabelTemplates()) || evaluated;
        return (await super._processCustomTemplates()) || evaluated;
    }

    /**
     * Pre-evaluate range.label.text templates through the full template pipeline
     * (JS + Token + DataSource + Jinja2 — unlike range value/min/max, which only
     * need the synchronous evaluateSync() subset) and cache results in
     * `_evaluatedStyleCache`, so `_generateGaugeMarkers()` and the pills-generation
     * loop can read them synchronously via `_resolveTemplateValue()` — the same
     * cache/read path already used for range.indicator.color.
     *
     * Called unconditionally (not gated by a Jinja2/JS syntax pre-check like
     * `_preEvaluateStyleTemplates()`) because Token/DataSource-only label text
     * still needs to reach `processTemplate()` to resolve.
     * @returns {Promise<boolean>} whether any label text was evaluated
     * @private
     */
    async _preEvaluateMarkerLabelTemplates() {
        const ranges = this.config.style?.ranges;
        if (!Array.isArray(ranges)) return false;

        let evaluated = false;
        for (const [i, range] of ranges.entries()) {
            const text = range?.label?.text;
            if (typeof text !== 'string' || !text) continue;
            evaluated = true;
            try {
                const result = await this.processTemplate(text, { displayFormat: 'friendly', field: `style.ranges[${i}].label.text` });
                this._evaluatedStyleCache.set(text, result);
            } catch (e) {
                lcardsLog.warn('[LCARdSSlider] Failed to pre-evaluate marker label template:', e);
            }
        }
        return evaluated;
    }

    /**
     * A rule patch changed the config: the slider's own style and control range are
     * resolved again (the button's handler re-resolves only the button style, so a
     * rule on a slider's track, gauge or range had no effect until 2026-12-19).
     * @protected
     * @override
     */
    _onRulePatchesChanged() {
        super._onRulePatchesChanged();
        const before = this._controlConfig;
        this._resolveSliderStyleSync();
        this._updateEntityContext();
        const now = this._controlConfig;
        if (before && now && (before.min !== now.min || before.max !== now.max)) this._onControlRangeChanged();
        this.requestUpdate();
    }

    /**
     * The range moved under the handle (`control.min` or `control.max` follows an entity or a
     * console key: a timeline whose span is a key). The handle keeps its value where the new
     * range still holds it. A console key left outside goes to `control.default` (a timeline
     * returns to now), or to the nearest end without one; an entity's value is only shown held
     * at the end, never written.
     * @private
     */
    _onControlRangeChanged() {
        const target = this._keyTarget();
        const { min, max } = this._controlConfig;
        const low = Math.min(min, max), high = Math.max(min, max);
        if (target && !this._options?.length && !this._isDragging) {
            const consoles = window.lcards?.core?.consoleStateService;
            const raw = consoles?.get(target.console, target.key);
            if (typeof raw === 'number' && Number.isFinite(raw) && (raw < low || raw > high)) {
                const home = this._keyHome();
                const to = home && typeof home.value === 'number' && home.value >= low && home.value <= high ? home.value : Math.min(Math.max(raw, low), high);
                // (a key that plays stops at the end it ran past: the write ends the play)
                consoles?.set(target.console, { [target.key]: to });
            }
            this._sliderValue = this._keyValue();
        } else if (!target && this._entity && !this._isDragging) {
            this._sliderValue = this._getEntityValue(this._entity);
        }
        if (!this._valueTween) this._displayValue = this._sliderValue;
        this._invalidateMemoization();
    }

    /** The domain of what the slider shows: its entity's, `weather` for a place (nothing sets it), or none @private */
    _readDomain() {
        this._domain = this._placeShown() ? 'weather' : this.config.entity ? this.config.entity.split('.')[0] : null;
    }

    /**
     * Update entity context and determine track visual style
     * @private
     */
    _updateEntityContext() {
        this._readDomain();

        // Determine track visual style (pills / gauge / shaped)
        // ✅ ONLY use track.type (never config.mode)
        const trackType = this._sliderStyle?.track?.type;
        const validTypes = ['pills', 'gauge', 'shaped'];

        if (trackType && validTypes.includes(trackType)) {
            this._mode = trackType;
        } else {
            // Default based on domain (fallback if no preset or style.track.type)
            const interactiveDomains = ['light', 'cover', 'fan', 'input_number', 'number', 'climate', 'media_player', 'humidifier', 'water_heater', 'valve'];
            this._mode = interactiveDomains.includes(this._domain) ? 'pills' : 'gauge';
        }

        // When the shaped component is active, always use shaped fill mode —
        // pills and gauge don't make sense inside a clip-path shell.
        const activeComponent = this.config.component || this._sliderStyle?.component;
        if (activeComponent === 'shaped') {
            this._mode = 'shaped';
        }
        // Same for the ring component: its track is the ring arc.
        if (activeComponent === 'ring') {
            this._mode = 'ring';
        }

        // Update control config (handles locked state based on domain)
        this._updateControlConfig();
        // Ranges and markers are placed through control.invert_value, which is only
        // known now (setConfig resolves the style first)
        if (this._sliderStyle) this._resolveMarkerValues();
    }

    /**
     * Get default attribute for current entity domain
     * @private
     * @returns {string|null}
     */
    /**
     * style.track.margin as { top, right, bottom, left } px: one number is all
     * four sides, an object sets each side (missing sides 0).
     * @returns {{ top: number, right: number, bottom: number, left: number }}
     * @private
     */
    _trackMargins() {
        const m = this._sliderStyle?.track?.margin;
        if (typeof m === 'number' || (typeof m === 'string' && m.trim() !== '' && !isNaN(Number(m)))) {
            const n = Number(m);
            return { top: n, right: n, bottom: n, left: n };
        }
        const side = (/** @type {any} */ v) => Number(v) || 0;
        return { top: side(m?.top), right: side(m?.right), bottom: side(m?.bottom), left: side(m?.left) };
    }

        _getDefaultAttribute() {
        return DEFAULT_CONTROL_ATTRIBUTE[this._domain] ?? null;
    }

    /**
     * Update control and display configuration from entity and config
     * Separates control range (what user can set) from display range (what visuals show)
     * @private
     */
    /**
     * The console key this slider reads and writes (`control.key` on the card's `console`),
     * or null: then it reads and sets its entity.
     * @returns {{ console: string, key: string } | null}
     * @private
     */
    _keyTarget() {
        const key = this.config?.control?.key;
        const id = this.config?.console;
        return typeof key === 'string' && key && typeof id === 'string' && id ? { console: id, key } : null;
    }

    /**
     * The console key's value as the slider shows it: its number, else `control.default`,
     * else the low end, held inside the range.
     * @returns {number}
     * @private
     */
    _keyValue() {
        const target = this._keyTarget();
        const { min = 0, max = 100 } = this._controlConfig ?? {};
        const raw = target ? window.lcards?.core?.consoleStateService?.get(target.console, target.key) : undefined;
        // (a list of values: the place of the key's value in it, the default's while it has none)
        if (this._options?.length) return optionIndex(this._options, raw ?? this.config?.control?.default);
        const fallback = Number(this.config?.control?.default);
        const n = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number.isFinite(fallback) ? fallback : min;
        return Math.min(Math.max(n, Math.min(min, max)), Math.max(min, max));
    }

    /**
     * Follow the console key: a change from elsewhere (another control, another display, an
     * automation) moves the handle, unless it is being dragged. Called for each new config
     * and on connect.
     * @private
     */
    _followKey() {
        this._keyUnsubscribe?.();
        this._keyUnsubscribe = null;
        const target = this._keyTarget();
        const consoles = window.lcards?.core?.consoleStateService;
        if (!target || !consoles || !this.isConnected) return;
        const take = () => {
            if (this._isDragging || this._liveSender?.holding()) return;
            const value = this._keyValue();
            // away from its default by anyone's hand (a button, play, another display, a saved value on
            // a page that opens): the return is due from this change on, not only after a touch here
            const home = this._keyHome();
            if (home && value !== home.at) this._armKeyReset();
            else { clearTimeout(this._keyResetTimer); this._keyResetTimer = null; }
            if (value === this._sliderValue) return;
            this._sliderValue = value;
            if (!this._valueTween) this._displayValue = value;
            this._invalidateMemoization();
            this.requestUpdate();
        };
        this._keyUnsubscribe = consoles.subscribe(target.console, [target.key], take);
        take();
    }

    /**
     * Follow the console keys the ranges' bounds and markers read (`min: '{console:alert.from_h}'`):
     * a band or a marker on a key moves when the key changes. Called with `_followKey()`.
     * @private
     */
    _followRangeKeys() {
        this._rangeKeysUnsubscribe?.();
        this._rangeKeysUnsubscribe = null;
        const consoles = window.lcards?.core?.consoleStateService;
        const id = this.config?.console;
        if (!consoles || !this.isConnected || typeof id !== 'string' || !id) return;
        /** @type {Set<string>} */
        const keys = new Set();
        for (const range of this.config?.style?.ranges ?? this._sliderStyle?.ranges ?? []) {
            for (const v of [range?.min, range?.max, range?.value]) {
                const m = typeof v === 'string' ? /^\{console:([a-z0-9_.-]{1,64})\}$/.exec(v.trim()) : null;
                if (m) keys.add(m[1]);
            }
            // (and the key its colour follows, on the card's own console)
            const follow = range?.color && typeof range.color === 'object' ? range.color.map_range : null;
            if (follow && followsKey(follow) && (follow.console === undefined || follow.console === id)) keys.add(follow.key);
        }
        if (!keys.size) return;
        this._rangeKeysUnsubscribe = consoles.subscribe(id, [...keys], () => {
            this._resolveMarkerValues();
            this._invalidateMemoization();
            this.requestUpdate();
        });
    }

    /**
     * A timeline's marks are on the clock (`scale.labels.format: hours_from_now`): draw them again
     * as each minute begins, so midnight stays where it is while now moves on. Called with
     * `_followKey()`; stopped when the slider leaves the page.
     * @private
     */
    _followClock() {
        clearTimeout(this._clockTimer ?? undefined);
        this._clockTimer = null;
        if (!this.isConnected || this._sliderStyle?.gauge?.scale?.labels?.format !== 'hours_from_now') return;
        this._clockTimer = setTimeout(() => {
            this._clockTimer = null;
            this.requestUpdate();
            this._followClock();
        }, 60000 - (Date.now() % 60000) + 20);
    }

    /**
     * The day names of a timeline carry the day's forecast (`scale.labels.forecast`): follow the daily forecast of
     * its place (or entity), and the console key that names it. Called when the style is resolved and when the
     * slider comes on the page; stopped when it leaves.
     * @private
     */
    _followDays() {
        const labels = this._sliderStyle?.gauge?.scale?.labels, of = labels?.format === 'hours_from_now' ? labels.forecast : null;
        const wanted = of && typeof of === 'object' && this.isConnected ? JSON.stringify([of, this.config?.console]) : '';
        if (wanted === this._daysOf) return;
        this._leaveDays();
        this._daysOf = wanted;
        if (!wanted) return;
        const core = window.lcards?.core, consoles = core?.consoleStateService, id = this.config?.console;
        /** @type {(() => void)[]} */
        const offs = [];
        this._daysOff = () => offs.splice(0).forEach((off) => off());
        const take = (/** @type {any[] | null | undefined} */ entries) => {
            const days = dayForecasts(entries, (v) => haFormatNumber(this.hass, v, { maximumFractionDigits: 0 }));
            const said = JSON.stringify([...days]);
            if (said === this._daysSaid) return;
            this._daysSaid = said;
            this._days = days;
            this.requestUpdate();
        };
        /** @type {(() => void) | null} */
        let entityOff = null, entity = '';
        // a weather entity's own: the one a key holds, else the one named
        const follow = (/** @type {any} */ next) => {
            const service = core?.forecastService, weather = typeof next === 'string' && next.startsWith('weather.') ? next : '';
            if (weather !== entity) { entityOff?.(); entity = weather; entityOff = weather ? service?.subscribe(weather, 'daily', () => take(service.get(weather, 'daily'))) ?? null : null; }
            take(weather ? service?.get(weather, 'daily') : []);
        };
        offs.push(() => { entityOff?.(); entityOff = null; });
        const followEntity = () => { const held = of.entity_key && typeof id === 'string' ? consoles?.get(id, of.entity_key) : null; follow(typeof held === 'string' && held ? held : of.entity); };
        if (of.place || of.place_key) {
            /** @type {(() => void) | null} */
            let off = null;
            const attach = (/** @type {any} */ places) => {
                off?.();
                entityOff?.();
                entityOff = null;
                entity = '';
                const place = placeOf({ ...of, console: id }, (/** @type {string} */ c, /** @type {string} */ key) => consoles?.get(c, key));
                if (place) places.offer(place, this.hass);
                const read = () => take(place ? places.forecast(place, 'temperature', 'daily') : []);
                // (a place that is not in the list of LCARdS Config: the entity's)
                if (place && !places.get(place)) { off = null; followEntity(); return; }
                off = place ? places.follow(place, read) : null;
                read();
            };
            const mine = this._daysOff;
            offs.push(() => { off?.(); off = null; });
            Promise.resolve(core?.placesService?.load()).then(async (/** @type {any} */ places) => {
                await places?.load();
                // (it left the page, or took another config, while the places were read)
                if (!places || this._daysOff !== mine) return;
                attach(places);
                if (of.place_key && typeof id === 'string') { const quit = consoles?.subscribe(id, [of.place_key], () => attach(places)); if (quit) offs.push(quit); }
            }).catch((/** @type {any} */ err) => lcardsLog.warn('[LCARdSSlider] the places could not be read', err));
        } else followEntity();
        if (of.entity_key && typeof id === 'string') {
            const quit = consoles?.subscribe(id, [of.entity_key], () => { if (!of.place && !of.place_key) followEntity(); });
            if (quit) offs.push(quit);
        }
    }

    /** @private */
    _leaveDays() {
        this._daysOff?.();
        this._daysOff = null;
        this._daysOf = '';
    }

    /**
     * `control.default` as the key holds it (`value`) and as the slider shows it (`at`: with a
     * list of values, its place in the list); null without a default.
     * @returns {{ value: number | string, at: number } | null}
     * @private
     */
    _keyHome() {
        const given = this.config?.control?.default;
        if (this._options?.length) return typeof given === 'number' || typeof given === 'string' ? { value: given, at: optionIndex(this._options, given) } : null;
        const n = Number(given);
        return given !== undefined && given !== null && given !== '' && Number.isFinite(n) ? { value: n, at: n } : null;
    }

    /**
     * `control.reset_after`: that many seconds after the key last changed (by this slider or by
     * anything else), it returns to `control.default` (a timeline left in the past goes back to
     * now). Never while the key is being played.
     * @private
     */
    _armKeyReset() {
        clearTimeout(this._keyResetTimer);
        this._keyResetTimer = null;
        const seconds = Number(this.config?.control?.reset_after);
        const home = this._keyHome()?.value;
        if (!(seconds > 0) || home === undefined) return;
        // (a return left behind by a slider that went away is this one's now)
        const held = this._keyTarget();
        if (held) { const id = `${held.console}\u0000${held.key}`; clearTimeout(LEFT_RESETS.get(id)); LEFT_RESETS.delete(id); }
        this._keyResetAt = Date.now() + seconds * 1000;
        this._keyResetTimer = setTimeout(() => {
            this._keyResetTimer = null;
            const target = this._keyTarget();
            // still in hand, or being played (a write would stop the play): wait again
            const consoles = window.lcards?.core?.consoleStateService;
            if (this._isDragging || this._liveSender?.holding() || (target && consoles?.isPlaying(target.console, target.key))) { this._armKeyReset(); return; }
            if (target) consoles?.set(target.console, { [target.key]: home });
        }, seconds * 1000);
    }

    _updateControlConfig() {
        const config = this.config;
        const entity = this._entity;

        // Value inversion (explicit only, no auto-detection)
        const invertValue = config.control?.invert_value ?? false;

        // What the slider reads and sets: the configured attribute (templates
        // resolved) or the domain's default. Only attributes with a Home
        // Assistant action that sets them (slider-control.js) can be dragged;
        // anything else is shown read-only, whatever control.locked says.
        const rawAttribute = config.control?.attribute ?? this._getDefaultAttribute();
        const attribute = this._resolveControlAttribute(rawAttribute);
        // a console key (control.key) takes the place of the entity: always settable
        const keyed = !!this._keyTarget();
        // control.options: the slider moves over a list of values, one position each (slider-options.js).
        // A select or input_select entity brings its own options. Inside the card the value is the
        // option's place in the list, so the range is 0 to the last place in steps of 1
        const selects = !keyed && (this._domain === 'select' || this._domain === 'input_select');
        /** @type {import('./slider-options.js').SliderOption[]} */
        this._options = sliderOptions(config.control?.options ?? (selects ? entity?.attributes?.options : null));
        const listed = this._options.length > 0;
        const settable = keyed || (listed && selects) || !!controlSetter(this._domain, attribute);
        if (config.control?.locked === false && !settable) {
            lcardsLog.warn(`[LCARdSSlider] ${config.entity}: ${attribute ? `attribute '${attribute}'` : 'the state'} of a ${this._domain} entity can't be set from a slider; it is shown read-only`);
        }

        // Default range: the attribute's own (brightness 0-100 %, a climate's
        // min_temp..max_temp, a light's colour temperature in K), else the
        // entity's min/max/step (input_number, number, sensors).
        const attrs = entity?.attributes ?? {};
        const range = controlRange(this._domain, attribute, attrs)
            ?? { min: attrs.min ?? 0, max: attrs.max ?? 100, step: attrs.step ?? 1, unit: undefined };
        const defaultUnit = range.unit;

        // CONTROL CONFIG: What user can set via slider input
        this._controlConfig = {
            min: listed ? 0 : config.control?.min ?? range.min,
            max: listed ? this._options.length - 1 : config.control?.max ?? range.max,
            step: listed ? 1 : config.control?.step ?? range.step,
            attribute: rawAttribute,
            locked: !settable || (config.control?.locked ?? false),
            invertValue: !!invertValue,
            // the entity follows the handle while it is dragged: lights by default
            // (a console key too: the console state service saves once the handle rests)
            liveUpdate: config.control?.live_update ?? (keyed || this._domain === 'light'),
            // how a press on the track works (control.drag): jump, handle or relative
            drag: ['handle', 'relative'].includes(config.control?.drag) ? config.control.drag : 'jump',
            attributeName: typeof attribute === 'string' ? attribute : null
        };
        // a new config or entity: start the live sender afresh
        this._liveSender?.stop();
        this._liveSender = null;

        // DISPLAY CONFIG: What visual scale shows (from style.track.display)
        // Default to control range if not explicitly configured (no breaking changes)
        // Unit preference: explicit config > HA ToParts unit (locale-correct) > unit_of_measurement > domain default.
        // Uses || rather than ?? deliberately: extractUnit() returns '' (not null/undefined)
        // whenever the entity's formatted STATE has no unit part — true for every non-numeric
        // domain (light "on"/"off", media_player "playing", etc.) — and '' is never a meaningful
        // unit value here, so each rung must be skipped on '' too or the chain dead-ends on the
        // first non-numeric-state entity before ever reaching unit_of_measurement/defaultUnit.
        const haUnit = extractUnit(haFormatStateParts(this.hass, entity));
        this._displayConfig = listed ? { min: this._controlConfig.min, max: this._controlConfig.max, unit: '' } : {
            min: this._sliderStyle?.track?.display?.min ?? this._controlConfig.min,
            max: this._sliderStyle?.track?.display?.max ?? this._controlConfig.max,
            unit: this._sliderStyle?.track?.display?.unit || haUnit || entity?.attributes?.unit_of_measurement || defaultUnit || ''
        };

        lcardsLog.debug('[LCARdSSlider] Config resolved:', {
            control: this._controlConfig,
            display: this._displayConfig,
            invertValue: this._controlConfig.invertValue
        });
    }

    /**
     * Get value from entity state and convert to control config range
     * @private
     */
    _getEntityValue(entity) {
        if (!entity) return 0;
        // a select's state is one of its options
        if (this._options?.length && (this._domain === 'select' || this._domain === 'input_select')) return optionIndex(this._options, entity.state);

        const attribute = this._resolveControlAttribute(this._controlConfig.attribute);
        let rawValue = 0;

        if (attribute && entity.attributes?.[attribute] !== undefined) {
            rawValue = parseFloat(entity.attributes[attribute]) || 0;
        } else {
            // Use state directly for input_number, number, sensor
            const state = parseFloat(entity.state);
            rawValue = isNaN(state) ? 0 : state;
        }

        // Convert from entity's native range to slider value range
        // This is necessary for lights (brightness 0-255 → percentage 0-100)
        // (a light's brightness 0-255 and a volume 0-1 become 0-100 %)
        rawValue = controlValueFromEntity(this._domain, attribute, rawValue);
        // a list of values: the place of the entity's number in it
        if (this._options?.length) return optionIndex(this._options, rawValue);

        // Apply value inversion if configured
        if (this._controlConfig.invertValue) {
            const { min, max } = this._controlConfig;
            rawValue = max - rawValue + min;
        }

        // For other domains, return raw value (already in correct range)
        return rawValue;
    }

    /**
     * Resolve slider style synchronously
     * NOTE: CoreConfigManager has already merged: behavioral → theme → preset → component → user
     * This method only needs to apply dynamic rule patches
     * @private
     */
    /**
     * A component that is drawn one way (Picard: vertical) gives the track its
     * orientation when the config sets none. `auto` means the component follows
     * style.track.orientation, so it sets nothing: written into the style it read
     * as "not vertical" on the first render and was gone after the next style
     * pass, and the pills turned round (2026-12-19).
     * @private
     */
    _applyComponentOrientation() {
        const orientation = this._componentMetadata?.orientation;
        if (!orientation || orientation === 'auto' || this._sliderStyle?.track?.orientation) return;
        this._sliderStyle = { ...(this._sliderStyle ?? {}), track: { ...(this._sliderStyle?.track ?? {}), orientation } };
    }

    _resolveSliderStyleSync() {
        // Start with config.style (already has preset + component merged by CoreConfigManager)
        let style = this.config.style ? deepMerge({}, this.config.style) : {};

        lcardsLog.debug(`[LCARdSSlider] Resolving slider style`, {
            hasStyle: !!this.config.style,
            styleKeys: Object.keys(style)
        });

        // Apply rule patches (dynamic, happens at render time)
        style = this._getMergedStyleWithRules(style);

        // NEW: Extract fill inversion setting
        const invertFill = style.track?.invert_fill ?? false;
        this._invertFill = !!invertFill;

        this._sliderStyle = style;
        // (a preset brings the scale's format, and it can arrive after the config)
        this._followDays();
        // the component's own orientation, on every pass (it used to be set only when the
        // component loaded, and the next style pass dropped it)
        this._applyComponentOrientation();

        // Extract border interaction styles (hover/pressed) from resolved style
        // Only for Default component borders - Advanced components have custom rendering
        if (this._sliderStyle && this._sliderStyle.border) {
            const borders = ['left', 'top', 'right', 'bottom'];
            borders.forEach(side => {
                const borderConfig = this._sliderStyle.border[side];
                if (borderConfig && borderConfig.enabled) {
                    // Extract hover/pressed from border color config
                    // Structure: style.border.{side}.color.hover/pressed
                    const colorConfig = borderConfig.color;
                    if (colorConfig && typeof colorConfig === 'object') {
                        this._borderHoverStyles[side] = colorConfig.hover
                            ? this._resolveColorValue(String(this._resolveTemplateValue(colorConfig.hover)))
                            : null;
                        this._borderPressedStyles[side] = colorConfig.pressed
                            ? this._resolveColorValue(String(this._resolveTemplateValue(colorConfig.pressed)))
                            : null;

                        lcardsLog.trace(`[LCARdSSlider] Extracted ${side} border interaction:`, {
                            hover: this._borderHoverStyles[side],
                            pressed: this._borderPressedStyles[side]
                        });
                    }
                } else {
                    // Border not enabled - clear any previous interaction styles
                    this._borderHoverStyles[side] = null;
                    this._borderPressedStyles[side] = null;
                }
            });
        }

        // Resolve marker values now that _sliderStyle is set
        this._resolveMarkerValues();
    }

    /**
     * Resolve a range marker `value` template to a numeric position.
     * Supports: static numbers, and — via the shared UnifiedTemplateEvaluator's
     * synchronous evaluateSync() — {entity.state}/{entity.attributes.xxx}/{states.entity_id.state}
     * token templates, [[[JS]]] templates, and {datasource:name} references.
     * Jinja2 is intentionally NOT supported here: this resolver runs on every hass
     * tick (for live-tracking accuracy) and Jinja2 requires an async HA round-trip —
     * see _buildRangeTemplateEvaluator() for the rationale.
     * @param {*} template - Template string or static number
     * @param {UnifiedTemplateEvaluator|null} evaluator - Shared evaluator built by
     *   _buildRangeTemplateEvaluator(), or null if none of this cycle's ranges need one
     * @returns {number|null} Resolved numeric value, or null if unresolvable
     * @private
     */
    _resolveMarkerValue(template, evaluator) {
        if (template === null || template === undefined) return null;
        if (typeof template === 'number') return isNaN(template) ? null : template;

        const str = String(template).trim();

        // Try parsing as a plain numeric string (fast path — no evaluator needed)
        const parsed = parseFloat(str);
        if (!isNaN(parsed) && str === String(parsed)) return parsed;

        // A console key ({console:alert.from_h}): the number the card's console holds, nothing while
        // the key has no value (a band on keys is not drawn until both its ends have one)
        const keyed = /^\{console:([a-z0-9_.-]{1,64})\}$/.exec(str);
        if (keyed) {
            const id = this.config?.console;
            const held = typeof id === 'string' && id ? window.lcards?.core?.consoleStateService?.get(id, keyed[1]) : undefined;
            const n = typeof held === 'number' ? held : typeof held === 'string' && held.trim() !== '' ? Number(held) : NaN;
            return Number.isFinite(n) ? n : null;
        }

        if (!evaluator) return null; // hass not yet available; will re-resolve on next update

        try {
            const result = evaluator.evaluateSync(str);
            const v = parseFloat(result);
            return isNaN(v) ? null : v;
        } catch (e) {
            lcardsLog.warn(`[LCARdSSlider] Marker value template error:`, e);
            return null;
        }
    }

    /**
     * Lazily construct a UnifiedTemplateEvaluator for this cycle's range value/min/max
     * templates. Returns null (skipping construction entirely) when every range value
     * is already a plain number — the common case — so all-numeric markers never pay
     * for evaluator construction.
     *
     * displayFormat is 'raw' (not 'friendly'): results feed parseFloat() directly and
     * must not pick up localized/unit-suffixed display formatting.
     * @param {Array} ranges - this._sliderStyle.ranges
     * @returns {UnifiedTemplateEvaluator|null}
     * @private
     */
    _buildRangeTemplateEvaluator(ranges) {
        const isPlainNumber = (v) => {
            if (v === null || v === undefined) return true;
            if (typeof v === 'number') return true;
            const str = String(v).trim();
            const parsed = parseFloat(str);
            return !isNaN(parsed) && str === String(parsed);
        };
        const needsEvaluator = ranges.some(r => !isPlainNumber(r.value) || !isPlainNumber(r.min) || !isPlainNumber(r.max));
        if (!needsEvaluator || !this.hass) return null;

        return new UnifiedTemplateEvaluator({
            hass: this.hass,
            context: {
                entity: this._entity,
                config: this.config,
                hass: this.hass,
                states: this.hass?.states,
                variables: this.config?.variables || {},
                theme: this._singletons?.themeManager?.getActiveTheme?.(),
                displayFormat: 'raw'
            },
            dataSourceManager: window.lcards?.core?.dataSourceManager
        });
    }

    /**
     * Resolve a control attribute template to a string attribute name.
     * Supports token templates ({entity.attributes.xxx}, {entity.state}) and
     * JS templates ([[[return ...]]]). Plain strings are returned as-is.
     * @param {string|null} rawAttr - Raw attribute config value
     * @returns {string|null} Resolved attribute name string
     * @private
     */
    _resolveControlAttribute(rawAttr) {
        if (!rawAttr || typeof rawAttr !== 'string') return rawAttr;
        const str = rawAttr.trim();

        // Token: {entity.attributes.xxx} → resolve to the attribute value as string
        const tokenMatch = str.match(/^\{([^}]+)\}$/);
        if (tokenMatch) {
            const token = tokenMatch[1];
            if (token === 'entity.state') {
                return String(this._entity?.state ?? rawAttr);
            }
            const attrMatch = token.match(/^entity\.attributes\.(.+)$/);
            if (attrMatch) {
                return String(this._entity?.attributes?.[attrMatch[1]] ?? rawAttr);
            }
        }

        // JS template: [[[return expression]]]
        if (str.startsWith('[[[') && str.endsWith(']]]')) {
            if (!this.hass) return rawAttr;
            const jsBody = str.slice(3, -3).trim();
            try {
                // eslint-disable-next-line no-new-func
                const fn = new Function('hass', 'entity', 'states', jsBody);
                const result = fn(this.hass, this._entity, this.hass.states);
                return result != null ? String(result) : rawAttr;
            } catch (e) {
                lcardsLog.warn(`[LCARdSSlider] Control attribute JS template error:`, e);
                return rawAttr;
            }
        }

        // Plain string — return as-is
        return rawAttr;
    }

    /**
     * Resolve all value-based (marker) range entries to numeric positions.
     * Stores a parallel array to style.ranges in this._resolvedMarkerValues.
     * Null entries correspond to band ranges (min/max) or unresolvable templates.
     * Called from _resolveSliderStyleSync() and _handleHassUpdate().
     * @private
     */
    _resolveMarkerValues() {
        const ranges = this._sliderStyle?.ranges || [];
        const evaluator = this._buildRangeTemplateEvaluator(ranges);
        this._resolvedMarkerValues = ranges.map((range, idx) => {
            if (!('value' in range)) return null; // Band range, not a marker
            const resolved = this._resolveMarkerValue(range.value, evaluator);
            lcardsLog.trace(`[LCARdSSlider] Marker range[${idx}] resolved: ${JSON.stringify(range.value)} → ${resolved}`);
            // Configured as the entity's value; placed in the slider's (flipped) space (#411)
            return resolved === null ? null : this._toSliderValue(resolved);
        });
        // Also resolve dynamic band range bounds (min/max templates)
        this._resolveRangeBounds(evaluator);
    }

    /**
     * Resolve band range `min`/`max` templates to numeric values.
     * Supports the same template syntaxes as _resolveMarkerValue(): static numbers,
     * plus (via the shared evaluator) token/JS/datasource templates.
     * Stores a parallel array in this._resolvedRangeBounds indexed to this._sliderStyle.ranges.
     * Null entries correspond to marker ranges (those with a `value` key).
     * Called automatically from _resolveMarkerValues() on every HASS update and style change.
     * @param {UnifiedTemplateEvaluator|null} evaluator - Shared evaluator built by
     *   _buildRangeTemplateEvaluator(), passed through from _resolveMarkerValues()
     * @private
     */
    _resolveRangeBounds(evaluator) {
        const ranges = this._sliderStyle?.ranges || [];
        this._resolvedRangeBounds = ranges.map((range, idx) => {
            if ('value' in range) return null; // Marker range, not a band
            const resolvedMin = this._resolveMarkerValue(range.min, evaluator);
            const resolvedMax = this._resolveMarkerValue(range.max, evaluator);
            lcardsLog.trace(`[LCARdSSlider] Band range[${idx}] bounds resolved: min=${JSON.stringify(range.min)}→${resolvedMin}, max=${JSON.stringify(range.max)}→${resolvedMax}`);
            if (!this._controlConfig?.invertValue) return { min: resolvedMin, max: resolvedMax };
            // Configured in the entity's values; placed in the slider's flipped space,
            // where the band's ends swap (#411). An open end is the display range's end.
            const lo = resolvedMin ?? (range.min === undefined ? this._displayConfig?.min : null);
            const hi = resolvedMax ?? (range.max === undefined ? this._displayConfig?.max : null);
            if (lo === null || lo === undefined || hi === null || hi === undefined) return { min: null, max: null };
            return { min: this._toSliderValue(hi), max: this._toSliderValue(lo) };
        });
    }

    /**
     * Scan an array of range configs (min, max, value, label.text) for entity ID
     * references using token syntax ({states.entity_id.state}) or JS bracket syntax
     * (states['entity.id'], hass.states['entity.id']). Jinja2 refs (e.g.
     * {{ states('sensor.x') }}) don't need this scan — those are already caught by
     * the base class's own Jinja2-function-call scan in _updateTrackedEntities().
     * @param {Array} ranges - Raw range configs (this.config.style.ranges)
     * @returns {Set<string>}
     * @private
     */
    _scanRangeTemplatesForEntities(ranges) {
        const entities = new Set();
        if (!Array.isArray(ranges)) return entities;

        const extractFromTemplate = (tmpl) => {
            if (!tmpl || typeof tmpl !== 'string') return;

            // Trim like _resolveMarkerValue()/UnifiedTemplateEvaluator's token matcher
            // do — both tolerate whitespace around/inside the braces (e.g.
            // '{ states.x.state }'), so this scan must match on the same trimmed
            // form or it silently misses entities the real resolver has no trouble with.
            const trimmed = tmpl.trim();

            // Token syntax: {states.entity_id.state} or {states.entity_id.attributes.xxx}
            // (optional whitespace tolerated right after '{', matching the real evaluator)
            const tokenMatch = trimmed.match(/^\{\s*states\.([^.}]+\.[^.}]+)\./)
            if (tokenMatch) {
                entities.add(tokenMatch[1]);
                return;
            }

            // JS template syntax: states['entity.id'] or states["entity.id"]
            // Also matches hass.states['entity.id']
            const jsMatches = trimmed.matchAll(/states\[['"](\S+?)['"]/g);
            for (const m of jsMatches) {
                entities.add(m[1]);
            }
        };

        ranges.forEach(range => {
            extractFromTemplate(range.min);
            extractFromTemplate(range.max);
            extractFromTemplate(range.value); // Marker ranges too
            extractFromTemplate(range.label?.text);
        });

        return entities;
    }

    /**
     * Merge entities referenced by range min/max/value/label.text templates into
     * _trackedEntities, alongside the base class's primary-entity/animation/rule/
     * Jinja2-scan/triggers_update sources (LCARdSCard.js `_updateTrackedEntities()`,
     * whose own docblock says "Subclasses should override to add their specific
     * template sources" — this is exactly what `_extractMapRangeEntities` already
     * does there for `map_range` descriptors).
     *
     * Without this, a range/label template referencing an entity other than the
     * primary `entity` via token ({states.x.state}) or JS-bracket syntax never
     * triggers _scheduleTemplateUpdate() (LCARdSCard.js `_onHassChanged`, which only
     * loops `_trackedEntities`) when that entity changes — so range.label.text's
     * async pre-evaluation and range min/max/value's position never refresh until
     * some unrelated tracked entity happens to change and drags them along.
     *
     * Reads from `this.config.style.ranges` (raw config), not `this._sliderStyle`,
     * because this runs at config-processing time (LCARdSCard.js ~line 386) before
     * `_sliderStyle` is (re)computed — matching how `_extractMapRangeEntities` also
     * scans raw `this.config`, not internally-resolved state.
     * @protected
     * @override
     */
    _updateTrackedEntities() {
        super._updateTrackedEntities();
        const rangeEntities = this._scanRangeTemplatesForEntities(this.config.style?.ranges);
        if (rangeEntities.size > 0) {
            this._trackedEntities = Array.from(new Set([...this._trackedEntities, ...rangeEntities]));
            lcardsLog.trace(`[LCARdSSlider] Added range-template entities to tracked set:`, [...rangeEntities]);
        }
    }

    /**
     * Resolve a range color value with optional state-awareness.
     * If colorConfig is an object, routes through resolveStateColor() so the
     * full state-aware syntax ({ active, inactive, above:70, … }) works on ranges.
     * If colorConfig is a string (or undefined), falls back to _resolveColorValue()
     * for static colors, CSS variables, and computed theme tokens — preserving the
     * existing behavior for users who have not adopted the state-aware syntax.
     * @param {string|Object} colorConfig - Color string or state-aware config object
     * @param {string} [fallback='#888888'] - Fallback color
     * @returns {string} Resolved color
     * @private
     */
    _resolveRangeColor(colorConfig, fallback = '#888888') {
        // a colour that follows a console key or the slider's entity ({ map_range }): a value per state or range
        // of the key (an alert's band in the colour of its severity), else its default
        const follow = colorConfig && typeof colorConfig === 'object' ? /** @type {any} */ (colorConfig).map_range : null;
        if (follow && typeof follow === 'object') {
            const consoleId = typeof follow.console === 'string' && follow.console ? follow.console : this.config?.console;
            const source = followsKey(follow)
                ? consoleEntity(typeof consoleId === 'string' && consoleId ? window.lcards?.core?.consoleStateService?.get(consoleId, follow.key) : undefined)
                : (typeof follow.entity === 'string' && follow.entity ? this.getEntityState(follow.entity) : this._entity) ?? undefined;
            const out = resolveFollow(follow, source, { colour: true, concrete: true, element: this, classify: (/** @type {any} */ e) => this._classifyEntityState(e) });
            return out && typeof out.value === 'string' ? this._resolveColorValue(out.value, fallback) : fallback;
        }
        if (colorConfig && typeof colorConfig === 'object') {
            const resolved = this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig,
                fallback
            });
            // resolveStateColor can return string | number | null; coerce to string, then run
            // through the full pipeline (theme: safety net + var() materialization) since this
            // value is written to SVG attributes.
            return resolved != null ? this._resolveColorValue(String(resolved), fallback) : fallback;
        }
        return this._resolveColorValue(colorConfig, fallback);
    }


    /**
     * Load and parse SVG component
     * @private
     */
    async _loadSliderComponent() {
        // Default to 'default' component if not specified.
        // Also check style.component set by presets (e.g. shaped-vertical / shaped-horizontal sets component: shaped).
        const componentName = this.config.component || this._sliderStyle?.component || 'default';

        lcardsLog.debug(`[LCARdSSlider] Loading component: ${componentName}`);

        try {
            // Get component from ComponentManager
            const core = window.lcards?.core;
            const componentManager = core?.getComponentManager?.();

            if (!componentManager) {
                lcardsLog.error('[LCARdSSlider] ComponentManager not available');
                this._componentLoaded = false;
                this._componentMetadata = null;
                return;
            }

            let component = componentManager.getComponent(componentName);
            let svgContent;

            if (component) {
                // Component found with render function (new architecture)
                if (component.render && typeof component.render === 'function') {
                    // Component provides a render function - use it
                    lcardsLog.debug(`[LCARdSSlider] Component uses render function architecture`);

                    this._componentMetadata = component.metadata;
                    this._componentRenderer = component.render;

                    // Store helper functions if available
                    this._componentCalculateZones = component.calculateZones || null;

                    this._componentLoaded = true;
                    this._componentLoadFailed = false;

                    // Set orientation from component metadata
                    this._applyComponentOrientation();

                    lcardsLog.debug(`[LCARdSSlider] Component loaded with render(), calculateZones: ${!!this._componentCalculateZones}`);
                    this.requestUpdate();
                    return;
                }

                // Component found but doesn't use render architecture
                lcardsLog.error(`[LCARdSSlider] Component "${componentName}" does not use render function architecture`);
                this._componentLoadFailed = true;
                this._componentRenderer = null;
                this._componentLoaded = false;
                this._componentMetadata = null;
                return;
            }

            // No component found
            lcardsLog.error(`[LCARdSSlider] Component not found: ${componentName}`);
            this._componentLoadFailed = true;
            this._componentRenderer = null;
            this._componentLoaded = false;
            this._componentMetadata = null;

        } catch (error) {
            lcardsLog.error(`[LCARdSSlider] Component load failed:`, error);
            this._componentLoadFailed = true;
            this._componentRenderer = null;
            this._componentLoaded = false;
            this._componentMetadata = null;
        }
    }

    /**
     * Resolve state-based border color
     * Uses base class method for consistent color resolution across all cards
     * @param {Object|string} colorConfig - Color configuration (state object or string)
     * @returns {string|number|null} Resolved color
     * @private
     */
    /**
     * Override: treat any entity whose state is a valid finite number as 'active'.
     * input_number, number, counter, and numeric sensors have states like "75" or
     * "0.5" — these aren't in the base class activeStates list so they fall through
     * to 'inactive' (grey) without this override. String-state domains (light,
     * media_player, switch, …) are unaffected because their states are not numeric.
     * @override
     */
    _classifyEntityState(entity = null) {
        const target = entity || this._entity;
        if (target && target.state !== 'unavailable' && target.state !== 'unknown') {
            const n = parseFloat(target.state);
            if (!isNaN(n) && isFinite(n)) return 'active';
        }
        return super._classifyEntityState(entity);
    }

    _resolveStateBorderColor(colorConfig) {
        // Use base class method for state-based color resolution
        return this._resolveEntityStateColor(
            colorConfig,
            'theme:components.slider.border.color.default'
        );
    }

    /**
     * Override of the base class full color-resolution pipeline.
     * Adds a Canvas2D-specific optimization: if the base class resolves match-light
     * to a shadow-DOM CSS variable (var(--lcards-light-color-*)), that var cannot be
     * read by ColorUtils.resolveCssVariable() from document root.  Return the cached
     * concrete value (_lightColorValue) instead so Canvas2D fillStyle never sees a
     * var() string.
     *
     * @override
     * @param {Object|string|null} rawValue - Raw color config: state-object or string
     * @param {string} [fallback=''] - Returned when rawValue is falsy or resolution yields nothing
     * @returns {string} Resolved concrete color string, or fallback
     * @protected
     */
    _resolveColorValue(rawValue, fallback = '') {
        const result = super._resolveColorValue(rawValue, fallback);
        // Canvas2D: match-light resolves to a shadow-DOM var that document-root
        // getComputedStyle can't reach. Substitute the cached concrete value.
        if (typeof result === 'string' && result.includes('--lcards-light-color-')) {
            return this._lightColorValue || fallback;
        }
        return result;
    }

    /**
     * Concrete fill for a border rect (an SVG attribute cannot hold var()).
     * @param {Object|string} colorConfig - State map or colour
     * @returns {string}
     * @private
     */
    _resolveBorderFill(colorConfig) {
        return this._resolveColorValue(colorConfig || 'theme:components.slider.border.color.default', '#000000') || '#000000';
    }

    /**
     * Inject borders into an SVG element (works for both _componentSvg and component-based rendering)
     * @param {Element} svgElement - The SVG/HTML element to inject borders into
     * @param {number} width - Container width
     * @param {number} height - Container height
     * @private
     */
    _injectBordersToElement(svgElement, width, height) {
        if (!svgElement) return;

        const borderConfig = this._sliderStyle?.border;
        if (!borderConfig) return;

        // Find or create border-zone group
        let borderZone = svgElement.querySelector('#border-zone');
        if (!borderZone) {
            borderZone = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            borderZone.setAttribute('id', 'border-zone');
            borderZone.setAttribute('data-zone', 'border');
            // Insert before track-zone so borders render behind content
            const trackZone = svgElement.querySelector('#track-zone');
            if (trackZone) {
                svgElement.insertBefore(borderZone, trackZone);
            } else {
                svgElement.appendChild(borderZone);
            }
        }

        // Clear existing borders ONLY for default component
        // Styled components have designed borders that should be preserved
        if (!this.config.component || this.config.component === 'default') {
            borderZone.innerHTML = '';
        } else {
            // For styled components, only remove dynamically added borders (not component's original content)
            const dynamicBorders = borderZone.querySelectorAll('[id^="border-"]');
            dynamicBorders.forEach(el => {
                // Only remove if it was added by slider card (has data-dynamic attribute or matches our IDs)
                if (el.hasAttribute('data-dynamic')) {
                    el.remove();
                }
            });
        }

        // Build all borders in a document fragment (atomic operation)
        const fragment = document.createDocumentFragment();

        // Helper to get border size (prefer .size, fall back to .width for legacy configs)
        const getBorderSize = (borderDef) => borderDef?.size ?? borderDef?.width ?? 0;

        // Left border
        const leftSize = getBorderSize(borderConfig.left);
        if (borderConfig.left?.enabled && leftSize > 0) {
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('id', 'border-left');
            rect.setAttribute('x', '0');
            rect.setAttribute('y', '0');
            rect.setAttribute('width', String(leftSize));
            rect.setAttribute('height', String(height));
            rect.setAttribute('fill', this._resolveBorderFill(borderConfig.left.color));
            fragment.appendChild(rect);
        }

        // Top border
        const topSize = getBorderSize(borderConfig.top);
        if (borderConfig.top?.enabled && topSize > 0) {
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('id', 'border-top');
            rect.setAttribute('x', '0');
            rect.setAttribute('y', '0');
            rect.setAttribute('width', String(width));
            rect.setAttribute('height', String(topSize));
            rect.setAttribute('fill', this._resolveBorderFill(borderConfig.top.color));
            fragment.appendChild(rect);
        }

        // Right border
        const rightSize = getBorderSize(borderConfig.right);
        if (borderConfig.right?.enabled && rightSize > 0) {
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('id', 'border-right');
            rect.setAttribute('x', String(width - rightSize));
            rect.setAttribute('y', '0');
            rect.setAttribute('width', String(rightSize));
            rect.setAttribute('height', String(height));
            rect.setAttribute('fill', this._resolveBorderFill(borderConfig.right.color));
            fragment.appendChild(rect);
        }

        // Bottom border
        const bottomSize = getBorderSize(borderConfig.bottom);
        if (borderConfig.bottom?.enabled && bottomSize > 0) {
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('id', 'border-bottom');
            rect.setAttribute('x', '0');
            rect.setAttribute('y', String(height - bottomSize));
            rect.setAttribute('width', String(width));
            rect.setAttribute('height', String(bottomSize));
            rect.setAttribute('fill', this._resolveBorderFill(borderConfig.bottom.color));
            fragment.appendChild(rect);
        }

        // Append all borders atomically in one operation
        borderZone.appendChild(fragment);
    }

    /**
     * Resolve a radius value to a pixel number.
     * Supports:
     *   - number         → returned directly
     *   - "12px"         → 12
     *   - "0.75rem"      → value * 16 (assumes 16px root font-size)
     *   - "var(--prop)"  → resolved via getComputedStyle on this element, then
     *                       recursed so the resolved string is also normalised
     *   - "var(--prop, 12px)" → fallback used when the property is unset / empty
     * @param {string|number} v - Raw radius value
     * @returns {number} Pixel value (0 when unresolvable)
     * @private
     */
    _resolveRadiusValue(v) {
        if (typeof v === 'number') return Math.max(0, v);
        if (typeof v !== 'string') return 0;

        const str = v.trim();
        if (!str) return 0;

        // CSS custom property: var(--foo) or var(--foo, fallback)
        if (str.startsWith('var(')) {
            // Extract property name
            const propMatch = str.match(/^var\(\s*(--[^,)\s]+)/);
            if (propMatch) {
                const propName = propMatch[1].trim();
                try {
                    const resolved = getComputedStyle(this).getPropertyValue(propName).trim();
                    if (resolved) {
                        return this._resolveRadiusValue(resolved);
                    }
                } catch (_e) { /* element not yet in DOM */ }
            }
            // No resolved value → try declared fallback: var(--prop, 12px)
            const fallbackMatch = str.match(/^var\([^,]+,\s*(.+)\)\s*$/);
            if (fallbackMatch) {
                return this._resolveRadiusValue(fallbackMatch[1].trim());
            }
            return 0;
        }

        // Pixel value: "12px"
        if (str.endsWith('px')) {
            const n = parseFloat(str);
            return isNaN(n) ? 0 : Math.max(0, n);
        }

        // Rem value: "0.75rem" — convert assuming 16px root
        if (str.endsWith('rem')) {
            const n = parseFloat(str);
            return isNaN(n) ? 0 : Math.max(0, n * 16);
        }

        // Plain number string: "12"
        const n = parseFloat(str);
        return isNaN(n) ? 0 : Math.max(0, n);
    }

    /**
     * Normalise style.border.radius into a per-corner object {tl, tr, br, bl}.
     * Each value is run through _resolveRadiusValue() so CSS variables and
     * 'px'/'rem' strings are supported alongside plain numbers.
     * Returns null when radius is absent or all corners resolve to zero.
     * @returns {{ tl: number, tr: number, br: number, bl: number } | null}
     * @private
     */
    _getCornerRadii() {
        const r = this._sliderStyle?.border?.radius;
        if (r === undefined || r === null) return null;

        if (typeof r === 'number' || typeof r === 'string') {
            const v = this._resolveRadiusValue(r);
            if (v <= 0) return null;
            return { tl: v, tr: v, br: v, bl: v };
        }
        if (typeof r === 'object') {
            const tl = this._resolveRadiusValue(r.top_left     ?? 0);
            const tr = this._resolveRadiusValue(r.top_right    ?? 0);
            const br = this._resolveRadiusValue(r.bottom_right ?? 0);
            const bl = this._resolveRadiusValue(r.bottom_left  ?? 0);
            if (tl === 0 && tr === 0 && br === 0 && bl === 0) return null;
            return { tl, tr, br, bl };
        }
        return null;
    }

    /**
     * Build an SVG path string for a rounded rectangle with independent per-corner radii.
     * Handles radius=0 corners as sharp corners (no arc emitted).
     * Each radius is clamped to min(w,h)/2 to prevent degenerate paths.
     * @param {number} x - Left edge offset
     * @param {number} y - Top edge offset
     * @param {number} w - Rectangle width
     * @param {number} h - Rectangle height
     * @param {{ tl: number, tr: number, br: number, bl: number }} radii - Per-corner radii
     * @returns {string} SVG path d-attribute value
     * @private
     */
    _buildRoundedRectPath(x, y, w, h, radii) {
        const maxR = Math.min(w, h) / 2;
        const tl = Math.min(Math.max(radii.tl || 0, 0), maxR);
        const tr = Math.min(Math.max(radii.tr || 0, 0), maxR);
        const br = Math.min(Math.max(radii.br || 0, 0), maxR);
        const bl = Math.min(Math.max(radii.bl || 0, 0), maxR);

        const parts = [];
        // Start just right of the top-left arc start point
        parts.push(`M ${x + tl},${y}`);
        // Top edge → into top-right corner
        parts.push(`H ${x + w - tr}`);
        if (tr > 0) parts.push(`A ${tr},${tr} 0 0,1 ${x + w},${y + tr}`);
        // Right edge → into bottom-right corner
        parts.push(`V ${y + h - br}`);
        if (br > 0) parts.push(`A ${br},${br} 0 0,1 ${x + w - br},${y + h}`);
        // Bottom edge → into bottom-left corner
        parts.push(`H ${x + bl}`);
        if (bl > 0) parts.push(`A ${bl},${bl} 0 0,1 ${x},${y + h - bl}`);
        // Left edge → into top-left corner
        parts.push(`V ${y + tl}`);
        if (tl > 0) parts.push(`A ${tl},${tl} 0 0,1 ${x + tl},${y}`);
        parts.push('Z');

        return parts.join(' ');
    }

    /**
     * Apply a corner clip-path to the SVG element so the rendered card has rounded corners.
     * Reads style.border.radius (uniform number or per-corner object).
     * Wraps all visible SVG content in a <g clip-path="..."> keyed to _cardGuid.
     * Safe to call on a freshly-parsed SVG shell (no stale-state issues).
     * Must be called AFTER all other injection methods so every element is clipped.
     * @param {Element} svgElement - Parsed SVG/HTML element root
     * @param {number} width  - Container width in pixels
     * @param {number} height - Container height in pixels
     * @private
     */
    _applyCornerClip(svgElement, width, height) {
        if (!svgElement) return;

        const radii = this._getCornerRadii();
        if (!radii) return;

        const clipId = `corner-clip-${this._cardGuid || 'slider'}`;

        // Ensure <defs> exists (insert as first child if absent)
        let defs = svgElement.querySelector('defs');
        if (!defs) {
            defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            svgElement.insertBefore(defs, svgElement.firstChild);
        }

        // Build the clip-path element
        const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
        clipPath.setAttribute('id', clipId);
        const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pathEl.setAttribute('d', this._buildRoundedRectPath(0, 0, width, height, radii));
        clipPath.appendChild(pathEl);
        defs.appendChild(clipPath);

        // Wrap all non-defs children in a clip group
        // (SVG is freshly parsed so there is no pre-existing wrapper to remove)
        const wrapper = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        wrapper.setAttribute('id', 'card-clip-wrapper');
        wrapper.setAttribute('clip-path', `url(#${clipId})`);

        const children = Array.from(svgElement.childNodes).filter(n => n !== defs);
        children.forEach(child => wrapper.appendChild(child));
        svgElement.appendChild(wrapper);

        lcardsLog.trace(`[LCARdSSlider] Applied corner clip ${clipId} (tl=${radii.tl} tr=${radii.tr} br=${radii.br} bl=${radii.bl})`);
    }

    /**
     * Inject range backgrounds with optional inset borders (Picard mode)
     * Creates outer border rects (black) and inner colored rects for each range.
     * Ranges are positioned based on display min/max and stack bottom-to-top in vertical mode.
     *
     * Requires:
     * - Component with 'range' zone defined
     * - style.ranges array configured
     * - Component metadata with insetBorder config (optional, defaults to 4px border, 5px gap)
     *
     * @private
     * @example
     * // Picard component with inset ranges
     * style: {
     *   ranges: [
     *     { min: 0, max: 20, color: 'gray', label: 'Low' },
     *     { min: 20, max: 80, color: 'blue', label: 'Normal' }
     *   ],
     *   gauge: {
     *     range: {
     *       inset: {
     *         border: { color: 'black', size: 4 },
     *         gap: 5
     *       }
     *     }
     *   }
     * }
     */
    /**
     * Calculate all named text zones from the border/margin configuration.
     * Each enabled border becomes a named zone (left/right/top/bottom).
     * The inner track area is always available as 'track'.
     * Used by _renderWithRenderer to populate this._zones for per-field routing.
     * @param {number} width - Slider width
     * @param {number} height - Slider height
     * @returns {{ borderZones: Object.<string,{x,y,width,height}>, trackZone: {x,y,width,height} }}
     * @private
     */
    _calculateZonesFromBorders(width, height) {
        const borderConfig = this._sliderStyle?.border;
        const getBorderSize = (borderDef) => borderDef?.size ?? borderDef?.width ?? 0;

        const leftSize   = borderConfig?.left?.enabled   ? getBorderSize(borderConfig.left)   : 0;
        const topSize    = borderConfig?.top?.enabled    ? getBorderSize(borderConfig.top)    : 0;
        const rightSize  = borderConfig?.right?.enabled  ? getBorderSize(borderConfig.right)  : 0;
        const bottomSize = borderConfig?.bottom?.enabled ? getBorderSize(borderConfig.bottom) : 0;

        // Build a named zone for each enabled border
        const borderZones = /** @type {Object.<string, {x:number, y:number, width:number, height:number}>} */ ({});
        if (leftSize   > 0) borderZones.left   = { x: 0,                   y: 0,                    width: leftSize,   height: height               };
        if (rightSize  > 0) borderZones.right  = { x: width - rightSize,   y: 0,                    width: rightSize,  height: height               };
        if (topSize    > 0) borderZones.top    = { x: 0,                   y: 0,                    width: width,      height: topSize              };
        if (bottomSize > 0) borderZones.bottom = { x: 0,                   y: height - bottomSize,  width: width,      height: bottomSize           };

        // Track zone: interior area inset by all enabled border sizes + track margins
        const margins = this._trackMargins();
        const trackZone = {
            x: leftSize   + (margins.left   || 0),
            y: topSize    + (margins.top    || 0),
            width:  width  - leftSize - rightSize  - (margins.left  || 0) - (margins.right  || 0),
            height: height - topSize  - bottomSize - (margins.top   || 0) - (margins.bottom || 0)
        };

        return { borderZones, trackZone };
    }

    /**
     * Context for the component's calculateZones(): the style and config, and
     * for the ring the room it leaves outside itself (it depends on label texts
     * only the card can resolve).
     * @param {number} width
     * @param {number} height
     * @returns {{style: any, config: any, ringOuterPad?: number}}
     * @private
     */
    _zoneContext(width, height) {
        const ctx = { style: this._sliderStyle, config: this.config };
        return this._mode === 'ring' ? { ...ctx, ringOuterPad: this._ringOuterPad(width, height) } : ctx;
    }

    /**
     * Override of LCARdSCard._calculateZones — populate this._zones for the slider.
     *
     * Called by _rebuildZones() (base-class) before text injection.
     * - Gets named zones from the active component's calculateZones().
     * - For the 'default' component, also registers the four enabled border zones
     *   and a border-aware track zone so text fields can be routed per-border.
     *
     * @param {number} width
     * @param {number} height
     * @protected
     */
    _calculateZones(width, height) {
        const componentName = this.config.component || 'default';
        const rawZones = this._componentCalculateZones
            ? this._componentCalculateZones(width, height, this._zoneContext(width, height))
            : null;

        if (!rawZones) {
            lcardsLog.warn('[LCARdSSlider] _calculateZones: component calculateZones() missing or returned null');
            return;
        }

        // Internal-only SVG structure zones — used by the component render() template but
        // not meaningful as user-targetable text zones (the border/track zones supersede them).
        const INTERNAL_ZONES = new Set(['text']);

        // Populate this._zones from component-provided zones
        for (const [zoneName, zoneData] of Object.entries(rawZones)) {
            if (!INTERNAL_ZONES.has(zoneName)) {
                this._zones.set(zoneName, { bounds: zoneData });
            }
        }

        // For Default component, also register named border zones + border-aware track zone
        if (componentName === 'default') {
            const { borderZones, trackZone } = this._calculateZonesFromBorders(width, height);
            for (const [name, bounds] of Object.entries(borderZones)) {
                this._zones.set(name, { bounds });
            }
            this._zones.set('track', { bounds: trackZone });
            lcardsLog.debug('[LCARdSSlider] _calculateZones: registered named text zones from borders:', { borderZones, track: trackZone });
        }

        lcardsLog.debug('[LCARdSSlider] _calculateZones: stored zones in Map:', this._zones);
    }

    // _injectTextFieldsToElement is defined on LCARdSButton and inherited by this class.

    /**
     * Generate track content (pills or gradient bar)
     * Memoized - only regenerates if config changes
     * @private
     */
    _generateTrackContent() {
        const trackConfig = this._sliderStyle?.track?.segments;
        const orientation = this._sliderStyle?.track?.orientation || 'horizontal';

        // Get track zone bounds
        const trackZone = this._zones.get('track');
        const width = trackZone?.bounds?.width || (this._containerSize?.width ?? 200) - 20;
        const height = trackZone?.bounds?.height || 20;

        // Generate config hash for cache invalidation
        // Using concatenated string for efficiency instead of JSON.stringify
        const configHash = `${trackConfig?.count || 10}|${trackConfig?.gap || 4}|${trackConfig?.shape?.radius ?? 4}|` +
            `${trackConfig?.size?.height || 12}|${trackConfig?.gradient?.start || ''}|${trackConfig?.gradient?.end || ''}|` +
            `${orientation}|${width}|${height}|` +
            `${JSON.stringify(this._sliderStyle?.ranges || [])}|` +
            `${JSON.stringify(this._resolvedMarkerValues)}|` +
            `${JSON.stringify(this._resolvedRangeBounds)}|` +
            `${this._lightColorValue || ''}|` +
            `${window.lcards?.core?.themeManager?.getAlertMode?.() || 'green_alert'}|` +
            // Entity state + classified state bust the cache when state-aware range
            // colors resolve differently (e.g. { active: red, inactive: gray }).
            `${this._entity?.state ?? ''}|${this._classifyEntityState() ?? ''}`; // Bust cache on alert mode change

        // Check memoization cache
        if (this._memoizedTrack && this._memoizedTrackConfig === configHash) {
            lcardsLog.trace(`[LCARdSSlider] Using memoized track content`);
            return this._memoizedTrack;
        }

        lcardsLog.debug(`[LCARdSSlider] Generating track content (cache miss)`);

        // Generate pills with track zone dimensions (relative to track zone origin)
        // The track zone itself is positioned via transform, so pills use relative coords
        const trackBounds = { x: 0, y: 0, width: trackZone?.bounds?.width || width, height: trackZone?.bounds?.height || height };
        const content = this._generatePillsSVG(trackBounds, trackConfig, orientation);

        // Cache result
        this._memoizedTrack = content;
        this._memoizedTrackConfig = configHash;

        return content;
    }

    /**
     * Generate pill SVG elements
     * @private
     */
    _generatePillsSVG(trackBounds, trackConfig, orientation = 'horizontal') {
        const gap = parseInt(trackConfig?.gap) || 4;
        const radius = trackConfig?.shape?.radius ?? 4;
        let gradientStart = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: trackConfig?.gradient?.start,
            fallback: 'theme:components.slider.pills.gradient.start'
        }) ?? ''));
        let gradientEnd = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: trackConfig?.gradient?.end,
            fallback: 'theme:components.slider.pills.gradient.end'
        }) ?? ''));
        // Reverse gradient direction when fill is inverted
        if (this._invertFill) {
            [gradientStart, gradientEnd] = [gradientEnd, gradientStart];
        }
        const unfilledOpacity = trackConfig?.appearance?.unfilled?.opacity ?? 0.2;

        const trackWidth = trackBounds.width;
        const trackHeight = trackBounds.height;
        const trackX = trackBounds.x || 0; // X offset of track zone within viewBox
        const trackY = trackBounds.y || 0; // Y offset of track zone within viewBox

        const isVertical = orientation === 'vertical';

        // ====================================================================
        // NEW: Get ranges configuration (optional for pills)
        // ====================================================================
        const ranges = this._sliderStyle?.ranges || [];
        const displayMin = this._displayConfig.min;
        const displayMax = this._displayConfig.max;
        const displayRange = displayMax - displayMin;

        /**
         * Get color for a specific pill index based on ranges
         * If ranges are defined and pill value falls within a range, use range color.
         * Otherwise, use default gradient interpolation.
         * @param {number} pillIndex - Index of the pill (0-based)
         * @param {number} pillCount - Total number of pills
         * @returns {string} Color value (hex, rgb, or CSS variable)
         * @private
         */
        const getPillColor = (pillIndex, pillCount) => {
            // Calculate the value this pill represents (in display space).
            // When invert_fill is active, the pill at index 0 physically represents
            // the display-max end of the value scale (matching the swapped gradient
            // and the reversed fill direction from _updatePillOpacities), so the
            // range lookup must also be mirrored to colour the correct pills.
            const valuePercent = pillIndex / (pillCount - 1 || 1);
            const pillValue = this._invertFill
                ? displayMax - (valuePercent * displayRange)
                : displayMin + (valuePercent * displayRange);

            // Check if this value falls within any defined range
            if (ranges.length > 0) {
                // Use resolved bounds (supports templates for min/max) with fallback to raw config values.
                // FIX: Use inclusive upper boundary (<=) to match standard range notation.
                for (let ri = 0; ri < ranges.length; ri++) {
                    const r = ranges[ri];
                    if ('value' in r) continue; // Skip marker ranges
                    const bounds = this._resolvedRangeBounds?.[ri];
                    const rMin = bounds?.min ?? r.min;
                    const rMax = bounds?.max ?? r.max;
                    if (rMin === null || rMax === null || rMin === undefined || rMax === undefined) continue;
                    if (pillValue >= rMin && pillValue <= rMax) {
                        return this._resolveRangeColor(r.color);
                    }
                }
            }

            // Fallback: use global gradient (existing behavior)
            // Note: ColorUtils.mix(c1, c2, t) returns c2 at t=0, c1 at t=1
            // So we swap params: mix(end, start, t) to get start→end
            const t = pillIndex / (pillCount - 1 || 1);
            return ColorUtils.mix(gradientEnd, gradientStart, t);
        };

        /**
         * Return the unfilled opacity for a specific pill, honoring per-band opacity
         * overrides from style.ranges[].opacity. Falls back to globalDefault when no
         * band covers the pill's value position.
         */
        const getRangeOpacity = (pillIndex, pillCount, globalDefault) => {
            if (!ranges || ranges.length === 0) return globalDefault;
            const valuePercent = pillIndex / (pillCount - 1 || 1);
            const pillValue = this._invertFill
                ? displayMax - (valuePercent * displayRange)
                : displayMin + (valuePercent * displayRange);
            for (let ri = 0; ri < ranges.length; ri++) {
                const r = ranges[ri];
                if ('value' in r) continue; // Skip marker ranges
                if (r.opacity === undefined || r.opacity === null) continue;
                const bounds = this._resolvedRangeBounds?.[ri];
                const rMin = bounds?.min ?? r.min;
                const rMax = bounds?.max ?? r.max;
                if (rMin === null || rMax === null || rMin === undefined || rMax === undefined) continue;
                if (pillValue >= rMin && pillValue <= rMax) return r.opacity;
            }
            return globalDefault;
        };

        // Calculate count and dimensions based on orientation
        let count, pillWidth, pillHeight;

        if (isVertical) {
            // Vertical: pill width fills track width (expands with container)
            pillWidth = trackWidth;

            // Pill height is FIXED - doesn't change with container size
            const fixedPillHeight = parseInt(trackConfig?.size?.height) || 12;

            // Auto-calculate count to fill available height with fixed-size pills
            const configCount = trackConfig?.count;

            lcardsLog.debug(`[LCARdSSlider] Vertical config inspection:`, {
                trackConfig,
                configCount,
                configCountType: typeof configCount,
                isUndefined: configCount === undefined,
                isNull: configCount === null,
                isAuto: configCount === 'auto'
            });

            if (configCount === 'auto' || configCount === undefined || configCount === null) {
                // Calculate how many fixed-size pills fit in the track height
                count = Math.floor((trackHeight + gap) / (fixedPillHeight + gap));

                // Recalculate pill height to perfectly fill the track (edge-to-edge)
                // This eliminates any remainder gap at the top
                pillHeight = (trackHeight - (gap * (count - 1))) / count;

                lcardsLog.debug(`[LCARdSSlider] Vertical auto-count calculation:`, {
                    trackHeight,
                    fixedPillHeight,
                    gap,
                    calculatedCount: count,
                    adjustedPillHeight: pillHeight
                });
            } else {
                // User explicitly specified count - calculate pill height to fit
                count = parseInt(configCount);
                pillHeight = (trackHeight - (gap * (count - 1))) / count;

                lcardsLog.debug(`[LCARdSSlider] Vertical fixed count:`, {
                    count,
                    trackHeight,
                    recalculatedPillHeight: pillHeight
                });
            }
        } else {
            // Horizontal: pill height fills track height (expands with container)
            pillHeight = trackHeight;

            // Pill width is FIXED - doesn't change with container size
            const fixedPillWidth = parseInt(trackConfig?.size?.width) || 12;

            // Auto-calculate count to fill available width with fixed-size pills
            const configCount = trackConfig?.count;
            if (configCount === 'auto' || configCount === undefined || configCount === null) {
                // Calculate how many fixed-size pills fit in the track width
                count = Math.floor((trackWidth + gap) / (fixedPillWidth + gap));
                // Use the FIXED width (don't recalculate to fill space)
                pillWidth = fixedPillWidth;

                lcardsLog.debug(`[LCARdSSlider] Horizontal auto-count calculation:`, {
                    trackWidth,
                    fixedPillWidth,
                    gap,
                    calculatedCount: count,
                    pillWidth: pillWidth
                });
            } else {
                count = parseInt(configCount) || 10;
                // If user specifies count, recalculate pill width to fill space
                pillWidth = (trackWidth - (gap * (count - 1))) / count;

                lcardsLog.debug(`[LCARdSSlider] Horizontal fixed count:`, {
                    count,
                    trackWidth,
                    recalculatedPillWidth: pillWidth
                });
            }
        }

        // ====================================================================
        // Build marker style list (for the pill highlight) and marker label list.
        // Computed after count is determined (marker labels need final pill
        // geometry constants; the highlight itself no longer does — see below).
        //
        // The pill highlight is intentionally NOT assigned to a specific pill index
        // here at build time. That used to be baked in via a rounded pillIdx, which
        // could only ever mark one pill per real render — no per-frame updater
        // existed for it, so it stayed a snap-to-final. this._pillMarkerStyles just
        // carries the resolved style per marker range; _updatePillOpacities() (run
        // every real render AND every value_tween animation frame) computes which
        // pill is nearest from the CURRENT (possibly tween-interpolated) value each
        // time it runs — see that method for why this lets the highlight sweep
        // across the row instead of snapping.
        // ====================================================================
        this._pillMarkerStyles = [];
        const markerLabels = [];
        (this._sliderStyle?.ranges || []).forEach((range, idx) => {
            if (!('value' in range)) return; // Band range, skip
            const resolvedValue = this._resolvedMarkerValues[idx];
            if (resolvedValue === null || resolvedValue === undefined) return;
            const valuePercent = displayRange > 0 ? (resolvedValue - displayMin) / displayRange : 0;
            const pillStyle = range.pill_style || {};
            // one colour rule for every look: indicator.color, then the range's color
            const fillColor = this._resolveRangeColor(range.indicator?.color || range.color || 'var(--lcars-text-light, #ffffff)');

            const rawLabelText = range.label?.text;
            const label = rawLabelText ? {
                text: String(this._resolveTemplateValue(rawLabelText) ?? rawLabelText),
                color: this._resolveColorValue(String(this._resolveStateValue({
                    actualState: this._entity?.state,
                    classifiedState: this._classifyEntityState(),
                    colorConfig: range.label.color,
                    fallback: 'theme:components.slider.indicator.label.color'
                }) ?? '')),
                fontSize: range.label.font_size ?? 14,
                offsetX: range.label.offset?.x,
                offsetY: range.label.offset?.y
            } : null;

            this._pillMarkerStyles.push({
                index: idx,
                color: fillColor,
                strokeColor: pillStyle.stroke_color
                    ? this._resolveRangeColor(pillStyle.stroke_color, fillColor)
                    : fillColor,
                strokeEnabled: pillStyle.stroke !== false, // default true
                strokeWidth: pillStyle.stroke_width ?? 2
            });

            if (label) {
                markerLabels.push({ index: idx, label, valuePercent: Math.max(0, Math.min(1, valuePercent)) });
            }
        });
        // Fresh pill DOM is about to be built below — any previously-marked pill
        // index no longer applies (and a pill-count change would make it point at
        // the wrong pill entirely), so _updatePillOpacities() must recompute from
        // scratch on its next call rather than trying to revert a stale index.
        this._lastMarkedPillIndex.clear();

        // Calculate pill dimensions
        let pills = '';
        let defs = '<defs>';
        // Accumulated separately and appended after ALL pills (see return below) so a
        // label always paints on top of every pill rect, regardless of which pill index
        // it's attached to — interleaving label markup into the per-pill loop would put
        // it behind any pill with a higher index in DOM/paint order, which could clip it
        // when a pill visually overlaps the label (e.g. a custom offset placing the label
        // over the track, or the label's own width overflowing beside its pill).
        let labelsMarkup = '';

        if (isVertical) {
            // Vertical: pills stack from bottom to top
            // Generate per-pill colors (interpolated across the range)
            defs += '</defs>';

            // Generate pills from bottom to top (edge-to-edge, gaps only between pills)
            for (let i = 0; i < count; i++) {
                const y = trackY + trackHeight - ((i + 1) * pillHeight) - (i * gap);
                const x = trackX; // Fill entire track width

                // NEW: Use range color if defined, else gradient
                const color = getPillColor(i, count);

                pills += `
                    <rect
                        id="pill-${i}"
                        class="pill"
                        x="${x}"
                        y="${y}"
                        width="${pillWidth}"
                        height="${pillHeight}"
                        rx="${radius}"
                        ry="${radius}"
                        fill="${color}"
                        opacity="${getRangeOpacity(i, count, unfilledOpacity)}"
                        data-unfilled-opacity="${getRangeOpacity(i, count, unfilledOpacity)}"
                        data-base-fill="${color}"
                        data-pill-index="${i}" />
                `;
            }
        } else {
            // Horizontal: pills stretch from left to right
            const availableWidth = trackWidth - (gap * (count - 1));
            pillWidth = availableWidth / count;

            // Generate per-pill colors (interpolated across the range)
            defs += '</defs>';

            // Generate pills from left to right
            for (let i = 0; i < count; i++) {
                const x = trackX + (i * (pillWidth + gap));
                // Pills fill the entire track height
                const y = trackY;

                // NEW: Use range color if defined, else gradient
                const color = getPillColor(i, count);

                pills += `
                    <rect
                        id="pill-${i}"
                        class="pill"
                        x="${x}"
                        y="${y}"
                        width="${pillWidth}"
                        height="${pillHeight}"
                        rx="${radius}"
                        ry="${radius}"
                        fill="${color}"
                        opacity="${getRangeOpacity(i, count, unfilledOpacity)}"
                        data-unfilled-opacity="${getRangeOpacity(i, count, unfilledOpacity)}"
                        data-base-fill="${color}"
                        data-pill-index="${i}" />
                `;
            }
        }

        // ====================================================================
        // Marker label positioning — animatable, continuous across the pill row.
        //
        // Deliberately separate from _pillMarkerStyles/the per-pill loops above.
        // The pill highlight (see _updatePillMarkerHighlight()) rounds to the nearest
        // discrete pill index every frame, so it hops from pill to pill as it
        // sweeps rather than moving smoothly — but the LABEL doesn't have to snap
        // to that same discrete step: pill position is already linear in loop index
        // (x = trackX + i*(pillWidth+gap) horizontal, y = trackY + trackHeight -
        // (i+1)*pillHeight - i*gap vertical), so using the UNROUNDED valuePercent
        // (i_continuous = valuePercent*(count-1)) instead of a rounded pill index
        // reduces to an exact linear posBase/posScale pair — the same shape
        // _applyTransformFromCoefficients() already expects for gauge marker
        // labels — so the label glides smoothly and continuously, one step ahead
        // of the highlight's discrete per-pill hops. Placed after the isVertical/else
        // split above so pillWidth reflects its final (possibly reassigned, see the
        // horizontal branch) value regardless of orientation.
        // ====================================================================
        markerLabels.forEach(({ index, label, valuePercent }) => {
            let posBase, posScale, fixed, axis;
            if (isVertical) {
                axis = 'y';
                posBase = trackY + trackHeight - (pillHeight / 2) + (label.offsetY ?? 0);
                posScale = -(count - 1) * (pillHeight + gap);
                fixed = trackX + pillWidth + (label.offsetX ?? 6);
            } else {
                axis = 'x';
                posBase = trackX + (pillWidth / 2) + (label.offsetX ?? 0);
                posScale = (count - 1) * (pillWidth + gap);
                fixed = trackY + (label.offsetY ?? -6);
            }
            const pos = posBase + posScale * valuePercent;
            const labelX = axis === 'x' ? pos : fixed;
            const labelY = axis === 'x' ? fixed : pos;

            const labelTag =
                `data-lcards-role="range-marker-label" data-marker-index="${index}" ` +
                `data-pos-axis="${axis}" data-pos-base="${posBase}" data-pos-scale="${posScale}" ` +
                `data-pos-fixed="${fixed}" data-pos-rotation="0"`;

            labelsMarkup += `
                <text ${labelTag} x="0" y="0" transform="translate(${labelX},${labelY})"
                      font-size="${label.fontSize}px" font-weight="400" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif"
                      fill="${label.color}"
                      text-anchor="${isVertical ? 'start' : 'middle'}" dominant-baseline="${isVertical ? 'middle' : 'auto'}">${escapeHtml(label.text)}</text>
            `;
        });

        return defs + pills + labelsMarkup;
    }

    /**
     * How a level gauge's band is filled: its colour, or with `hatch: true` slanted lines in its
     * colour inside a thin outline (what is expected, beside what was measured).
     * @param {any} range - the band's config @param {number} idx - its place in `style.ranges`
     * @param {string} color - its resolved colour
     * @returns {{ defs: string, fill: string, stroke: string, mark: string }}
     * @private
     */
    _bandFill(range, idx, color) {
        if (range?.hatch !== true) return { defs: '', fill: color, stroke: '', mark: '' };
        const id = `lcards-band-hatch-${idx}`;
        return {
            defs: `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="4" height="8" fill="${color}" /></pattern></defs>`,
            fill: `url(#${id})`,
            stroke: ` stroke="${color}" stroke-width="1"`,
            // (a value: the track's markup is parsed as XML)
            mark: ' data-hatch="true"'
        };
    }

    /**
     * An outline round a band (`ranges[].border`, a level gauge): inside the band's edge, at full
     * strength whatever the band's opacity, so it reads over a band of the same colour.
     * @param {any} range - the band's config
     * @param {number} x @param {number} y @param {number} width @param {number} height - the band, px
     * @returns {string} SVG, or '' without a border
     * @private
     */
    _bandBorder(range, x, y, width, height) {
        const border = range?.border;
        const w = Math.max(0, Math.min(Number(border?.width ?? 2) || 0, height / 2, width / 2));
        if (!border || typeof border !== 'object' || !(w > 0)) return '';
        const color = this._resolveRangeColor(border.color ?? 'var(--lcars-text-light, #ffffff)');
        return `<rect class="range-band-border" x="${x + w / 2}" y="${y + w / 2}" width="${Math.max(0, width - w)}" height="${Math.max(0, height - w)}" fill="none" stroke="${color}" stroke-width="${w}" pointer-events="none" />`;
    }

    /**
     * A band's name in its lane (`ranges[].label.text` on a band with `lane`, a level gauge): at
     * the band's start, in the lane, outlined in the page's background so it reads over the band.
     * @param {any} range - the band's config
     * @param {{ from: number, size: number, lane: number }} row - its lane, px across the track
     * @param {number} xStart @param {number} xEnd - the band along the track, px
     * @returns {string} SVG, or '' without a lane, a name or room for it
     * @private
     */
    _laneName(range, row, xStart, xEnd) {
        const raw = range?.label?.text;
        if (!row.lane || !raw) return '';
        // (in capitals, as every name on a console: a name from a console key comes as its source wrote it)
        const text = String(this._resolveTemplateValue(raw) ?? raw).toUpperCase();
        if (!text) return '';
        const size = Number(range.label.font_size) || Math.max(8, Math.min(12, Math.round(row.size)));
        // On a solid band the name is dark and stays inside the band (another band can stand beside it);
        // on any other it is light with the page's background round it, and may be longer than the band
        const solid = Number(range.opacity) === 1 && range.hatch !== true;
        const color = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: range.label.color,
            fallback: solid ? 'var(--primary-background-color, black)' : 'theme:components.slider.indicator.label.color'
        }) ?? ''));
        const x = xStart + 4 + (Number(range.label.offset?.x) || 0);
        const y = row.from + row.size / 2 + (Number(range.label.offset?.y) || 0);
        const name = (/** @type {number} */ atX, /** @type {number} */ atY, /** @type {string} */ style) => `<text class="lane-name" data-lane="${row.lane}" x="${atX}" y="${atY}" font-size="${size}px" font-weight="400" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif" fill="${color}" text-anchor="start" dominant-baseline="central"${style}>${escapeHtml(text)}</text>`;
        if (solid) return `<svg x="${xStart}" y="${row.from}" width="${Math.max(0, xEnd - xStart)}" height="${row.size}" overflow="hidden">${name(x - xStart, y - row.from, '')}</svg>`;
        return name(x, y, ' style="paint-order: stroke; stroke: var(--primary-background-color); stroke-width: 3px; stroke-linejoin: round;"');
    }

    /**
     * Get indicator configuration if enabled, or null if disabled
     * Consolidates the duplicated config extraction logic
     * @param {Object} gaugeConfig - Gauge configuration object
     * @returns {Object|null} Indicator config object or null if disabled
     * @private
     */
    _getIndicatorConfig(gaugeConfig) {
        const indicatorConfig = gaugeConfig?.indicator;

        // `enabled` may be a literal boolean or a template string (resolved by
        // _preEvaluateStyleTemplates() at this point) — coerce the resolved value
        // to a real boolean. HA's Jinja2 templates can come back as the strings
        // "True"/"False", so a strict `=== true` check isn't enough here.
        let resolvedEnabled = this._resolveTemplateValue(indicatorConfig?.enabled);
        if (typeof resolvedEnabled === 'string') {
            resolvedEnabled = !['false', '0', ''].includes(resolvedEnabled.trim().toLowerCase());
        }

        // Check if indicator is enabled
        const indicatorEnabled = resolvedEnabled === true ||
                                (resolvedEnabled !== false &&
                                 (indicatorConfig?.type || indicatorConfig?.color || indicatorConfig?.size));

        if (!indicatorEnabled) return null;

        // Extract all config parameters
        return {
            type: indicatorConfig.type || 'line',
            color: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: indicatorConfig.color,
                fallback: 'theme:components.slider.indicator.color'
            }) ?? '')),
            width: indicatorConfig.size?.width || 4,
            height: indicatorConfig.size?.height || 25,
            rotation: indicatorConfig.rotation || 0,
            offsetX: indicatorConfig.offset?.x || 0,
            offsetY: indicatorConfig.offset?.y || 0,
            borderEnabled: indicatorConfig.border?.enabled !== false,
            borderColor: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: indicatorConfig.border?.color,
                fallback: 'theme:components.slider.indicator.border.color'
            }) ?? '')),
            borderWidth: indicatorConfig.border?.width || 1
        };
    }

    /**
     * Render indicator SVG at specified position
     * Supports three types: round (ellipse), triangle (polygon), line (rect)
     * All types support rotation and optional borders
     * @param {string} type - Indicator type: 'round', 'triangle', or 'line'
     * @param {number} centerX - X coordinate of indicator center
     * @param {number} centerY - Y coordinate of indicator center
     * @param {number} width - Indicator width
     * @param {number} height - Indicator height
     * @param {number} rotation - Rotation angle in degrees
     * @param {string} color - Fill color (already resolved)
     * @param {boolean} borderEnabled - Whether border is enabled
     * @param {string} borderColor - Border color (already resolved)
     * @param {number} borderWidth - Border width in pixels
     * @param {boolean} isVertical - Whether gauge is vertical (affects triangle orientation)
     * @returns {string} SVG markup for indicator
     * @private
     */
    _renderIndicator(type, centerX, centerY, width, height, rotation, color, borderEnabled, borderColor, borderWidth, isVertical = false, extraAttrs = '') {
        if (type === 'round') {
            const rx = width / 2;
            const ry = height / 2;
            return `
                <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}"
                         fill="${color}"
                         ${borderEnabled ? `stroke="${borderColor}" stroke-width="${borderWidth}"` : ''}
                         ${extraAttrs}
                         transform="translate(${centerX},${centerY}) rotate(${rotation})" />
            `;
        } else if (type === 'triangle') {
            // Triangle orientation differs for vertical vs horizontal
            let points;
            if (isVertical) {
                // Vertical gauge: triangle points right (default)
                const halfWidth = height / 2;  // For vertical, height is horizontal extent
                const halfHeight = width / 2;  // For vertical, width is vertical extent
                points = `${halfWidth},0 ${-halfWidth},${-halfHeight} ${-halfWidth},${halfHeight}`;
            } else {
                // Horizontal gauge: triangle points down (default)
                const halfWidth = width / 2;
                const halfHeight = height / 2;
                points = `0,${halfHeight} ${-halfWidth},${-halfHeight} ${halfWidth},${-halfHeight}`;
            }
            return `
                <polygon points="${points}"
                         fill="${color}"
                         ${borderEnabled ? `stroke="${borderColor}" stroke-width="${borderWidth}" stroke-linejoin="miter"` : ''}
                         ${extraAttrs}
                         transform="translate(${centerX},${centerY}) rotate(${rotation})" />
            `;
        } else {
            // Line indicator (rect)
            // For vertical gauge, swap dimensions (horizontal line)
            const rectWidth = isVertical ? height : width;
            const rectHeight = isVertical ? width : height;
            const halfWidth = rectWidth / 2;
            const halfHeight = rectHeight / 2;
            return `
                <rect x="${-halfWidth}" y="${-halfHeight}"
                      width="${rectWidth}" height="${rectHeight}"
                      fill="${color}"
                      ${borderEnabled ? `stroke="${borderColor}" stroke-width="${borderWidth}"` : ''}
                      rx="1" ry="1"
                      ${extraAttrs}
                      transform="translate(${centerX},${centerY}) rotate(${rotation})" />
            `;
        }
    }

    /**
     * Generate gauge SVG elements (ruler style with progress bar)
     * Design: Transparent ruler with ticks/labels and a thin progress bar
     * @param {number} trackWidth - Width of the gauge
     * @param {number} trackHeight - Height of the gauge
     * @param {boolean} skipProgressBar - If true, don't render the progress bar (for components with separate progress zones)
     * @private
     */
    _generateGaugeSVG(trackWidth, trackHeight, skipProgressBar = false, skipRanges = false) {
        const gaugeConfig = this._sliderStyle?.gauge;
        const orientation = this._sliderStyle?.track?.orientation || 'horizontal';
        const isVertical = orientation === 'vertical';

        // Config hash for memoization (include entity state for reactive colors).
        // Deliberately keys on the STABLE this._sliderValue, not _effectiveSliderValue()
        // — while a value_tween is active, _effectiveSliderValue() changes every
        // animation frame, which would make this hash miss on every incidental
        // re-render an unrelated part of the app triggers during the tween window
        // (e.g. the base class's _scheduleTemplateUpdate(), which asks for a render
        // after a tracked entity's change unless its template pass found nothing new)
        // — forcing an expensive full tick/label rebuild each time, only
        // for the per-frame imperative updater to immediately overwrite it again on
        // the very next frame. Keeping this stable means such re-renders keep
        // hitting the cache and skip the rebuild entirely; since the DOM subtree is
        // then untouched (morphMarkup no-ops on an unchanged string), the imperative
        // overlay's in-progress attributes are left completely undisturbed. The one
        // place this value actually needs to reflect the tween (the "settle" render
        // that happens before a tween starts, via _pendingTween) still gets it right
        // because _calculateValuePercent() below independently falls back to
        // _effectiveSliderValue() when actually computing fill geometry.
        const configHash = JSON.stringify({
            gaugeConfig,
            width: trackWidth,
            height: trackHeight,
            orientation,
            value: this._sliderValue,
            ranges: skipRanges ? [] : (this._sliderStyle?.ranges || []),
            skipRanges,
            entityState: this._entity?.state,  // Include state for reactive tick colors
            lightColor: this._lightColorValue || null,  // Bust cache when light colour changes
            alertMode: window.lcards?.core?.themeManager?.getAlertMode?.() || 'green_alert',  // Bust cache on alert mode change
            controlMin: this._controlConfig.min,  // Bust cache when control range changes (affects bg extent)
            controlMax: this._controlConfig.max,
            displayMin: this._displayConfig.min,
            displayMax: this._displayConfig.max,
            classifiedState: this._classifyEntityState() ?? '',
            resolvedMarkerValues: this._resolvedMarkerValues,
            resolvedRangeBounds: this._resolvedRangeBounds,
            // a timeline's marks are on the clock: they move with the minute (_followClock)
            clock: gaugeConfig?.scale?.labels?.format === 'hours_from_now' ? Math.floor(Date.now() / 60000) : 0,
            // and their names carry the days' forecast
            days: gaugeConfig?.scale?.labels?.forecast ? this._daysSaid ?? '' : ''
        });

        if (this._memoizedGauge && this._memoizedGaugeConfig === configHash) {
            return this._memoizedGauge;
        }

        let svg = '';

        // Get scale configuration - use DISPLAY range for visual scale
        const min = this._displayConfig.min;
        const max = this._displayConfig.max;
        const range = max - min;
        const tickConfig = gaugeConfig?.scale?.tick_marks;
        const labelConfig = gaugeConfig?.scale?.labels;

        // ====================================================================
        // Range backgrounds (only if not using separate range zone)
        // ====================================================================
        const ranges = skipRanges ? [] : (this._sliderStyle?.ranges || []);
        if (ranges.length > 0) {
            lcardsLog.debug(`[LCARdSSlider] Rendering ${ranges.length} range backgrounds in gauge track`);
            // Lanes: a band with `lane` takes one of as many rows across the track as the highest lane
            // used (a timeline's rows for what was observed, what is forecast, an alert), with a
            // 1 px gap between them; a band without one fills the track
            const lanes = bandLanes(ranges);

            ranges.forEach((rangeConfig, idx) => {
                if ('value' in rangeConfig) return; // Marker ranges are handled separately
                const across = bandAcross(rangeConfig.lane, lanes);
                const bounds = this._resolvedRangeBounds?.[idx];
                // (a bound that is a template with no result yet, a console key without a value, is no
                // bound: the band is not drawn until it has both)
                const bound = (/** @type {any} */ resolved, /** @type {any} */ raw) => resolved ?? (typeof raw === 'number' ? raw : null);
                const rangeMin = bound(bounds?.min, rangeConfig.min);
                const rangeMax = bound(bounds?.max, rangeConfig.max);
                if (rangeMin === null || rangeMin === undefined || rangeMax === null || rangeMax === undefined) return;
                if (!Number.isFinite(Number(rangeMin)) || !Number.isFinite(Number(rangeMax))) return;
                const rangeColor = this._resolveRangeColor(rangeConfig.color);
                const rangeOpacity = rangeConfig.opacity ?? 0.3;

                // Calculate range position as percentage of display range; with
                // invert_fill the track runs the other way, as the fill and the
                // markers do (the bands stayed at the unflipped end, #411)
                const startPercent = this._invertFill ? 1 - (rangeMax - min) / range : (rangeMin - min) / range;
                const endPercent = this._invertFill ? 1 - (rangeMin - min) / range : (rangeMax - min) / range;

                if (isVertical) {
                    // Vertical: ranges stack from bottom to top
                    // Y position is inverted (0% = bottom/max, 100% = top/min)
                    const yStart = trackHeight * (1 - endPercent);
                    const yEnd = trackHeight * (1 - startPercent);
                    const rangeHeight = yEnd - yStart;

                    // (an upright track: the first lane is at the left)
                    svg += `
                        <rect class="range-bg"${across.lane ? ` data-lane="${across.lane}"` : ''}
                              x="${trackWidth * across.from + (across.lane > 1 ? 1 : 0)}" y="${yStart}"
                              width="${Math.max(0, trackWidth * (across.to - across.from) - (across.lane > 1 ? 1 : 0))}" height="${rangeHeight}"
                              fill="${rangeColor}"
                              opacity="${rangeOpacity}" />
                    `;
                } else {
                    // Horizontal: ranges extend from left to right, held to the track (a band can
                    // reach past a range that follows a span control)
                    const xStart = trackWidth * Math.max(0, Math.min(1, startPercent));
                    const xEnd = trackWidth * Math.max(0, Math.min(1, endPercent));
                    const rangeWidth = xEnd - xStart;
                    if (!(rangeWidth > 0)) return;

                    // (a level track: the first lane is at the top; with style.gauge.lanes.height the
                    // lanes are thin rows under the marks, and a band's label is its lane's name)
                    const row = laneBox(rangeConfig.lane, lanes, trackHeight, gaugeConfig?.lanes,
                        Math.max(Number(tickConfig?.minor?.height) || 10, Number(gaugeConfig?.progress_bar?.height) || 12) + 4);
                    const fill = this._bandFill(rangeConfig, idx, rangeColor);
                    svg += `${fill.defs}
                        <rect class="range-bg"${row.lane ? ` data-lane="${row.lane}"` : ''}${fill.mark}
                              x="${xStart}" y="${row.from}"
                              width="${rangeWidth}" height="${row.size}"
                              fill="${fill.fill}"${fill.stroke}
                              opacity="${rangeOpacity}" />
                    `;
                    svg += this._bandBorder(rangeConfig, xStart, row.from, rangeWidth, row.size);
                    svg += this._laneName(rangeConfig, row, xStart, xEnd);
                }
            });
        }

        // ====================================================================
        // Tick marks and labels
        // ====================================================================

        // Major tick configuration
        const majorEnabled = tickConfig?.major?.enabled !== false;
        // Value units (not percentage). Fitted to the track: majors at least 8 px apart,
        // minors at least 2 px, however large the range (fitTickIntervals).
        const fitted = fitTickIntervals(range, tickConfig?.major?.interval || 10, tickConfig?.minor?.interval || 2,
            Math.max(1, Math.floor((isVertical ? trackHeight : trackWidth) / 8)),
            Math.max(1, Math.floor((isVertical ? trackHeight : trackWidth) / 2)));
        // a list of values: one major tick per option, labelled with it, and nothing in between
        const listed = this._options?.length > 0;
        const majorInterval = listed ? 1 : fitted.major;
        const majorColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: tickConfig?.major?.color,
            fallback: 'theme:components.slider.gauge.tick.major.color.default'
        }) ?? ''));
        const majorHeight = tickConfig?.major?.height; // undefined = full height
        const majorStrokeWidth = tickConfig?.major?.width || 2;

        // Minor tick configuration
        const minorEnabled = !listed && tickConfig?.minor?.enabled !== false;
        const minorInterval = fitted.minor;
        const minorColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: tickConfig?.minor?.color,
            fallback: 'theme:components.slider.gauge.tick.minor.color.default'
        }) ?? ''));
        const minorHeight = tickConfig?.minor?.height || 10;
        const minorStrokeWidth = tickConfig?.minor?.width || 1;

        // Label configuration
        const labelsEnabled = labelConfig?.enabled !== false;
        // style.gauge.scale.labels.unit takes priority over entity unit (via _displayConfig.unit).
        // style.gauge.scale.labels.show_unit: false suppresses unit entirely.
        // (a scale of hours from now reads as days: no unit)
        const asDays = labelConfig?.format === 'hours_from_now';
        const labelUnit = labelConfig?.show_unit !== false && !asDays && !listed
            ? (labelConfig?.unit ?? this._displayConfig.unit ?? '')
            : '';
        const labelPadding = labelConfig?.padding || 3; // Padding between tick and label
        // Tick label text: as many decimals as the major interval (0.5 -> one), in the
        // user's number format without grouping, so a fractional interval reads 1,5 / 2
        // rather than repeating rounded values or showing floating-point noise.
        const intervalDecimals = (String(majorInterval).split('.')[1] ?? '').length;
        const tickLabel = (/** @type {number} */ value) => (listed ? escapeHtml(optionLabel(this._options, value)) : asDays ? hoursFromNowLabel(Number(value.toFixed(intervalDecimals)))
            : haFormatNumber(this.hass, Number(value.toFixed(intervalDecimals)), { maximumFractionDigits: intervalDecimals, useGrouping: false }));

        // Label color - state-aware resolution for tick labels
        const tickLabelColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: labelConfig?.color,
            fallback: 'theme:components.slider.gauge.label.color.default'
        }) ?? ''));

        // Progress bar configuration
        const progressConfig = gaugeConfig?.progress_bar;
        const progressColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: progressConfig?.color,
            fallback: 'theme:components.slider.gauge.progress_bar.color.default'
        }) ?? ''));
        const progressHeight = progressConfig?.height || 12;
        // Fill bar radius: uniform number (default 2) or per-end { start, end } object
        const _prRaw = progressConfig?.radius;
        const pr = (_prRaw !== null && typeof _prRaw === 'object')
            ? { start: _prRaw.start ?? 2, end: _prRaw.end ?? 2 }
            : { start: (_prRaw ?? 2), end: (_prRaw ?? 2) };
        // Background radius: independently configurable, defaults to fill radius
        const _bgRRaw = progressConfig?.background?.radius ?? progressConfig?.radius;
        const bgPr = (_bgRRaw !== null && typeof _bgRRaw === 'object')
            ? { start: _bgRRaw.start ?? 2, end: _bgRRaw.end ?? 2 }
            : { start: (_bgRRaw ?? 2), end: (_bgRRaw ?? 2) };
        // Helper: rect (uniform) or path (per-end). isH=true: left=start,right=end; false: bottom=start,top=end
        const pbRect = (rad, px, py, pw, ph, isH, fill, close = '') => {
            if (rad.start === rad.end) {
                return `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${fill}" rx="${rad.start}" ry="${rad.start}" ${close}/>`;
            }
            const corners = isH
                ? { tl: rad.start, tr: rad.end,   br: rad.end,   bl: rad.start }
                : { tl: rad.end,   tr: rad.end,   br: rad.start, bl: rad.start };
            return `<path d="${this._buildRoundedRectPath(px, py, pw, ph, corners)}" fill="${fill}" ${close}/>`;
        };
        const pbPath   = (px, py, pw, ph, isH, fill, close = '') => pbRect(pr,   px, py, pw, ph, isH, fill, close);
        const bgPbPath = (px, py, pw, ph, isH, fill) => pbRect(bgPr, px, py, pw, ph, isH, fill);
        const progressBgColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: progressConfig?.background?.color,
            fallback: ''
        }) ?? ''));
        const progressBgThickness = progressConfig?.background?.height ?? progressHeight;
        // Background track extent — explicit background.min/max override control-range clamping
        const _dispMin = this._displayConfig.min;
        const _dispMax = this._displayConfig.max;
        const _dispRange = _dispMax - _dispMin;
        const _ctrlMin = progressConfig?.background?.min ?? this._controlConfig.min;
        const _ctrlMax = progressConfig?.background?.max ?? this._controlConfig.max;
        const bgStartFrac = _dispRange > 0 ? Math.max(0, Math.min(1, (_ctrlMin - _dispMin) / _dispRange)) : 0;
        const bgEndFrac   = _dispRange > 0 ? Math.max(0, Math.min(1, (_ctrlMax - _dispMin) / _dispRange)) : 1;
        lcardsLog.debug('[LCARdSSlider] _generateGaugeSVG() background extent', {
            bgMin: _ctrlMin, bgMax: _ctrlMax, bgStartFrac, bgEndFrac,
            controlMin: this._controlConfig.min, controlMax: this._controlConfig.max,
            displayMin: _dispMin, displayMax: _dispMax
        });

        // Calculate progress bar position (at bottom of minor ticks)
        const progressY = minorHeight;

        // Calculate label positioning
        // Labels need space at the bottom - use height minus label space
        const labelFontSize = Number(labelConfig?.font_size) || 14; // px (scale.labels.font_size)
        const labelBottomMargin = 5; // px breathing room
        // scale.labels.align: 'end' (default) puts the labels at the far edge of the
        // track zone, 'start' right beside the ticks (and a start-aligned bar), so a
        // narrow gauge stays one compact column in a wide cell.
        const labelsAtStart = labelConfig?.align === 'start';
        const tickExtent = Math.max(Number(tickConfig?.major?.height) || 0, Number(tickConfig?.minor?.height) || 10);
        const barConfig = gaugeConfig?.progress_bar;
        const barExtent = barConfig?.align === 'start' && Number(barConfig?.height) > 0
            ? (Number(barConfig?.padding?.left ?? barConfig?.padding_left) || 0) + Number(barConfig.height) : 0;
        const besideTicks = Math.max(tickExtent, barExtent) + labelPadding;
        const labelY = labelsAtStart
            ? Math.min(trackHeight - labelBottomMargin, besideTicks + labelFontSize) // just under the ticks (horizontal)
            : trackHeight - labelBottomMargin; // Position labels near bottom with margin (horizontal)
        const labelX = labelsAtStart
            ? besideTicks // just right of the ticks (vertical)
            : trackWidth - labelBottomMargin; // Position labels near right edge with margin (vertical)

        // Calculate current value percentage. targetEnabled=false when
        // value_tween.targets.track is off — see _effectiveSliderValue() — so a
        // disabled track target snaps immediately instead of getting stuck showing
        // the pre-tween value forever (nothing would ever correct it otherwise).
        const valuePercent = this._calculateValuePercent(undefined, this.config?.value_tween?.targets?.track !== false);

        if (!isVertical) {
            // === HORIZONTAL GAUGE ===

            // A level timeline (a scale in hours from now): its marks are on the clock, not counted
            // from the low end (slider-timeline.js clockTicks). A mark each midnight named with its
            // day, whole hours between, NOW at zero; each name stands right of its mark, and one
            // that has no room (the next name, the track's end) is left out, NOW first.
            const clock = asDays && !listed ? (() => {
                const perHour = trackWidth / range;
                const wanted = Number(tickConfig?.major?.interval) || 24;
                let major = wanted;
                // marks at least 8 px apart: days double up, hours widen to the next divisor of a day
                while (major * perHour < 8 && major < 24 * 64) major = major >= 24 ? major * 2 : ([2, 3, 4, 6, 8, 12, 24].find((h) => h > major) ?? 24);
                const minorWanted = Number(tickConfig?.minor?.interval) || 0;
                const minor = minorEnabled && minorWanted > 0 && minorWanted < major && minorWanted * perHour >= 3 ? minorWanted : 0;
                return clockTicks(min, max, major, minor, { hour12: useAmPm(this.hass) });
            })() : null;
            if (clock) {
                const perHour = trackWidth / range;
                const at = (/** @type {number} */ value) => { const x = ((value - min) / range) * trackWidth; return this._invertFill ? trackWidth - x : x; };
                const tickY2 = majorHeight !== undefined ? majorHeight : trackHeight;
                // (thin lanes under the marks: where the last of them ends)
                const lanes = Number(gaugeConfig?.lanes?.height) > 0 ? bandLanes(this._sliderStyle?.ranges) : 0;
                const last = lanes ? laneBox(lanes, lanes, trackHeight, gaugeConfig.lanes, Math.max(Number(tickConfig?.minor?.height) || 10, Number(gaugeConfig?.progress_bar?.height) || 12) + 4) : null;
                const laneFoot = last ? last.from + last.size : minorHeight;
                // the days' forecast stands beside their names: NOW's mark ends over them, and is named where there is room left
                const forecast = labelConfig?.forecast && this._days?.size ? this._days : null;
                if (majorEnabled) {
                    for (const m of clock.majors) {
                        const x = Math.min(Math.max(at(m.value), majorStrokeWidth / 2), trackWidth - majorStrokeWidth / 2);
                        svg += `<line class="clock-tick" data-kind="${m.kind}" x1="${x}" y1="0" x2="${x}" y2="${forecast && m.kind === 'now' ? Math.min(tickY2, laneFoot + 2) : tickY2}" stroke="${majorColor}" stroke-width="${majorStrokeWidth}" />`;
                    }
                }
                for (const value of clock.minors) {
                    const x = at(value);
                    svg += `<line x1="${x}" y1="0" x2="${x}" y2="${minorHeight}" stroke="${minorColor}" stroke-width="${minorStrokeWidth}" />`;
                }
                if (labelsEnabled && majorEnabled) {
                    /** @type {[number, number][]} */
                    const taken = [];
                    // NOW is the scale's anchor: it is named first, then the days, then the hours. A name
                    // stands right of its mark; at the track's end, where it would run out, left of it
                    // (NOW also when a name is in its way). One with no room is left to its mark alone
                    const order = [...(forecast ? ['day', 'now'] : ['now', 'day']).flatMap((kind) => clock.majors.filter((m) => m.kind === kind)), ...clock.majors.filter((m) => m.kind === 'hour')];
                    const free = (/** @type {number} */ from, /** @type {number} */ to) => from >= 0 && to <= trackWidth && !taken.some(([a, b]) => from < b + labelPadding && to > a - labelPadding);
                    // (each day's forecast stands beside its name. Where a day is too narrow for both, on a line under
                    // the names; and where the track has no room for that line, the names stand alone)
                    const now = Date.now(), icon = Math.round(labelFontSize * 1.15), gap = Math.round(labelFontSize * 0.35);
                    /** @param {typeof clock.majors[number]} m */
                    const dayOf = (m) => {
                        const day = forecast && m.kind === 'day' ? forecast.get(dayKey(now + (m.value + 0.001) * 3600000)) : null;
                        if (!day) return null;
                        const path = skyIconPath(day.sky), lead = path ? icon + gap : 0;
                        return { path, lead, text: day.text, width: lead + day.text.length * labelFontSize * 0.5 };
                    };
                    const days = clock.majors.filter((m) => m.kind === 'day');
                    const narrow = !!forecast && days.some((m) => { const day = dayOf(m); return day && m.label.length * labelFontSize * 0.57 + day.width + 3 * gap + labelPadding > 24 * perHour; });
                    // (the second line needs room under the lanes)
                    const under = narrow && labelY - labelFontSize * 2 >= laneFoot;
                    const nameY = under ? labelY - Math.round(labelFontSize * 1.1) : labelY;
                    const forecastColor = labelConfig?.forecast?.color ? this._resolveColorValue(String(this._resolveStateValue({ actualState: this._entity?.state, classifiedState: this._classifyEntityState(), colorConfig: labelConfig.forecast.color, fallback: 'theme:components.slider.gauge.label.color.default' }) ?? '')) : tickLabelColor;
                    const font = `font-size="${labelFontSize}px" font-weight="400" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif"`;
                    const drawDay = (/** @type {NonNullable<ReturnType<typeof dayOf>>} */ day, /** @type {number} */ x) => {
                        if (day.path) svg += `<path class="clock-sky" d="${day.path}" transform="translate(${x} ${labelY - labelFontSize * 0.36 - icon / 2}) scale(${icon / 24})" fill="${forecastColor}" />`;
                        svg += `<text class="clock-forecast" x="${x + day.lead}" y="${labelY}" ${font} fill="${forecastColor}" text-anchor="start">${escapeHtml(day.text)}</text>`;
                    };
                    for (const m of order) {
                        const width = m.label.length * labelFontSize * 0.57;
                        const right = at(m.value) + labelPadding;
                        const left = at(m.value) - labelPadding - width;
                        const from = free(right, right + width) ? right
                            : ((m.kind === 'now' || right + width > trackWidth) && free(left, left + width)) ? left : null;
                        if (from === null) continue;
                        taken.push([from, from + width]);
                        const day = dayOf(m);
                        if (day && under) {
                            // (a line of its own: only the track's end can cut it)
                            if (at(m.value) + labelPadding + day.width <= trackWidth) drawDay(day, at(m.value) + labelPadding);
                        } else if (day && !narrow) {
                            const x = from + width + gap;
                            if (x + day.width <= trackWidth) { taken.push([x, x + day.width]); drawDay(day, x); }
                        }
                        svg += `<text class="clock-label" data-kind="${m.kind}" data-at="${at(m.value)}" x="${from}" y="${m.kind === 'hour' && !under ? labelY : nameY}" font-size="${labelFontSize}px" font-weight="400" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif" fill="${tickLabelColor}" text-anchor="start">${escapeHtml(m.label)}</text>`;
                    }
                }
            }

            // Draw major ticks (full height or custom height) and labels
            if (!clock && majorEnabled) {
                // Calculate number of major ticks based on value range and interval
                const tickCount = Math.floor(range / majorInterval) + 1;

                for (let i = 0; i < tickCount; i++) {
                    // Position based on normal iteration (left to right)
                    const positionValue = min + (i * majorInterval);
                    if (positionValue > max) break;

                    // Display value: reversed when inverted (show high→low instead of low→high)
                    const displayValue = this._toEntityValue(this._invertFill ? (max - (positionValue - min)) : positionValue);

                    // Calculate x position as percentage of track width
                    const percent = ((positionValue - min) / range) * 100;
                    let x = (percent / 100) * trackWidth;

                    const edgeClearance = 5; // pixels
                    const isFirstTick = x < edgeClearance;

                    // Inset edge ticks so they're fully visible
                    if (isFirstTick) {
                        x = majorStrokeWidth / 2;
                    }
                    const isAtRightEdge = Math.abs(x - trackWidth) < 0.5; // floating point tolerance
                    if (isAtRightEdge) {
                        x = trackWidth - (majorStrokeWidth / 2);
                    }

                    // Major tick - full height or custom height
                    const tickY2 = majorHeight !== undefined ? majorHeight : trackHeight;
                    svg += `
                    <line x1="${x}" y1="0" x2="${x}" y2="${tickY2}"
                          stroke="${majorColor}" stroke-width="${majorStrokeWidth}" />
                `;

                    // Label - positioned near bottom with proper spacing
                    // (a list of values names every stop, the first too: its label goes on the tick's other side)
                    if (labelsEnabled && (!isFirstTick || listed)) {
                        // Estimate label width (rough approximation: ~8px per digit + unit)
                        const labelText = tickLabel(displayValue) + labelUnit;
                        const estimatedLabelWidth = labelText.length * labelFontSize * 0.57;

                        // Check if label would extend beyond track bounds
                        // For text-anchor="end", text extends LEFT of x position
                        const labelLeftEdge = x - estimatedLabelWidth - labelPadding;

                        // Ensure label doesn't extend past left edge
                        // (a list of values names every stop, whatever room there is)
                        const shouldRenderLabel = listed || isFirstTick || labelLeftEdge >= edgeClearance;

                        if (shouldRenderLabel) {
                            svg += `
                        <text x="${x}" y="${labelY}"
                              font-size="${labelFontSize}px" font-weight="400" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif"
                              fill="${tickLabelColor}"
                              text-anchor="${isFirstTick ? 'start' : 'end'}"
                              dx="${isFirstTick ? labelPadding : -labelPadding}" dy="0">${labelText}</text>
                    `;
                        }
                    }
                }
            }

            // Draw minor ticks (shorter, between majors)
            if (!clock && minorEnabled) {
                const minorTickCount = Math.floor(range / minorInterval) + 1;

                for (let i = 0; i < minorTickCount; i++) {
                    // Position based on normal iteration
                    const positionValue = min + (i * minorInterval);
                    if (positionValue > max) break;

                    // Skip if this is a major tick position
                    const offsetFromMin = positionValue - min;
                    if (offsetFromMin % majorInterval === 0) continue;

                    // Calculate x position as percentage of track width
                    const percent = ((positionValue - min) / range) * 100;
                    const x = (percent / 100) * trackWidth;

                    // Minor tick - from top to minorHeight
                    svg += `
                        <line x1="${x}" y1="0" x2="${x}" y2="${minorHeight}"
                              stroke="${minorColor}" stroke-width="${minorStrokeWidth}" />
                    `;
                }
            }

            // Calculate progress bar dimensions (needed for indicator even if bar is skipped)
            // Apply fill inversion if configured
            let progressWidth = valuePercent * trackWidth;
            let progressX = 0;

            if (this._invertFill) {
                // Fill from right
                progressX = trackWidth - progressWidth;
            }

            // Draw progress bar (at bottom of minor ticks, extends based on value)
            if (!skipProgressBar) {
                // Background track — extent clamped to control range (or background.min/max), optional custom thickness
                if (progressBgColor) {
                    const bgX = bgStartFrac * trackWidth;
                    const bgW = (bgEndFrac - bgStartFrac) * trackWidth;
                    const bgYH = progressY + (progressHeight - progressBgThickness) / 2;
                    svg += bgPbPath(bgX, bgYH, bgW, progressBgThickness, true, progressBgColor);
                }
                const fillTag =
                    `data-lcards-role="progress-fill" data-fill-axis="h" ` +
                    `data-fill-size-scale="${trackWidth}" ` +
                    `data-fill-pos-base="${this._invertFill ? trackWidth : 0}" ` +
                    `data-fill-pos-scale="${this._invertFill ? -trackWidth : 0}" ` +
                    `data-fill-fixed-pos="${progressY}" data-fill-fixed-size="${progressHeight}" ` +
                    `data-fill-radius-start="${pr.start}" data-fill-radius-end="${pr.end}"`;
                svg += pbPath(progressX, progressY, progressWidth, progressHeight, true, progressColor, fillTag);
            }

        } else {
            // === VERTICAL GAUGE ===
            // Vertical gauges have horizontal tick marks and fill from bottom to top

            // For vertical gauges, progress bar width (not height like horizontal)
            const progressBarWidth = progressConfig?.width || progressConfig?.height || 12;

            // Draw major ticks (horizontal lines) and labels
            if (majorEnabled) {
                const tickCount = Math.floor(range / majorInterval) + 1;

                for (let i = 0; i < tickCount; i++) {
                    // Position based on normal iteration (bottom to top)
                    const positionValue = min + (i * majorInterval);
                    if (positionValue > max) break;

                    // Display value: reversed when inverted (show high→low instead of low→high)
                    const displayValue = this._toEntityValue(this._invertFill ? (max - (positionValue - min)) : positionValue);

                    // Calculate y position as percentage of track height
                    // INVERTED: 0% = top (max value), 100% = bottom (min value)
                    const percent = 100 - (((positionValue - min) / range) * 100);
                    let y = (percent / 100) * trackHeight;

                    const edgeClearance = 5; // pixels
                    const isBottomTick = y > (trackHeight - edgeClearance); // bottom tick (min value)

                    // Inset edge ticks so they're fully visible
                    if (isBottomTick) {
                        y = trackHeight - (majorStrokeWidth / 2);
                    }
                    const isAtTopEdge = y < 0.5; // floating point tolerance
                    if (isAtTopEdge) {
                        y = majorStrokeWidth / 2;
                    }

                    // Determine tick width (full width or custom)
                    const tickX2 = majorHeight !== undefined ? majorHeight : trackWidth;

                    // Draw horizontal tick line
                    svg += `
                    <line x1="0" y1="${y}" x2="${tickX2}" y2="${y}"
                          stroke="${majorColor}" stroke-width="${majorStrokeWidth}" />
                `;

                    // Draw label if enabled (to the right, below the line)
                    // (a list of values names every stop, the bottom one too: its label goes above its tick)
                    if (labelsEnabled && (!isBottomTick || listed)) {
                        const labelText = `${tickLabel(displayValue)}${labelUnit}`;
                        const labelFontSizeVertical = labelFontSize;

                        // Estimate label width and check bounds
                        const estimatedLabelWidth = labelText.length * labelFontSize * 0.57;
                        const labelLeftEdge = labelX - estimatedLabelWidth;

                        // Ensure label doesn't extend past left edge (or, beside the ticks, the right edge)
                        // Position labels below tick line for better readability
                        const labelVerticalOffset = labelFontSizeVertical + 2; // Position below tick, not at tick
                        // (a list of values names every stop, whatever room there is)
                        const shouldRenderLabel = listed || (labelsAtStart
                            ? labelX + estimatedLabelWidth <= trackWidth
                            : labelLeftEdge >= edgeClearance);

                        if (shouldRenderLabel) {
                            svg += `
                        <text x="${labelX}" y="${y}" font-size="${labelFontSizeVertical}px" font-weight="400" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif"
                              fill="${tickLabelColor}" text-anchor="${labelsAtStart ? 'start' : 'end'}"
                              dx="0" dy="${isBottomTick ? -4 : labelVerticalOffset}">${labelText}</text>
                    `;
                        }
                    }
                }
            }

            // Draw minor ticks (short horizontal lines from left edge)
            if (minorEnabled) {
                const minorTickCount = Math.floor(range / minorInterval) + 1;

                for (let i = 0; i < minorTickCount; i++) {
                    // Position based on normal iteration
                    const positionValue = min + (i * minorInterval);
                    if (positionValue > max) break;

                    // Skip if this position has a major tick
                    const offsetFromMin = positionValue - min;
                    if (offsetFromMin % majorInterval === 0) continue;

                    // Calculate y position (inverted like major ticks)
                    const percent = 100 - (((positionValue - min) / range) * 100);
                    const y = (percent / 100) * trackHeight;

                    // Minor tick - short horizontal line from left edge
                    svg += `
                        <line x1="0" y1="${y}" x2="${minorHeight}" y2="${y}"
                              stroke="${minorColor}" stroke-width="${minorStrokeWidth}" />
                    `;
                }
            }

            // Define progress bar position variables (needed for indicator even if progress bar is skipped)
            const progressX = minorHeight;
            const progressBarHeight = valuePercent * trackHeight;
            let progressY = trackHeight - progressBarHeight; // Start from bottom

            // Apply fill inversion if configured
            if (this._invertFill) {
                // Fill from top
                progressY = 0;
            }

            // Draw progress bar (fills from bottom up) - skip if component has separate progress zone
            if (!skipProgressBar) {
                // Background track — vertical axis: y=0=top=max, y=height=bottom=min
                if (progressBgColor) {
                    const bgYV = (1 - bgEndFrac) * trackHeight;
                    const bgHV = (bgEndFrac - bgStartFrac) * trackHeight;
                    const bgXV = progressX + (progressBarWidth - progressBgThickness) / 2;
                    svg += bgPbPath(bgXV, bgYV, progressBgThickness, bgHV, false, progressBgColor);
                }
                const fillTag =
                    `data-lcards-role="progress-fill" data-fill-axis="v" ` +
                    `data-fill-size-scale="${trackHeight}" ` +
                    `data-fill-pos-base="${this._invertFill ? 0 : trackHeight}" ` +
                    `data-fill-pos-scale="${this._invertFill ? 0 : -trackHeight}" ` +
                    `data-fill-fixed-pos="${progressX}" data-fill-fixed-size="${progressBarWidth}" ` +
                    `data-fill-radius-start="${pr.start}" data-fill-radius-end="${pr.end}"`;
                svg += pbPath(progressX, progressY, progressBarWidth, progressBarHeight, false, progressColor, fillTag);
            }
        }

        // Cache result
        this._memoizedGauge = svg;
        this._memoizedGaugeConfig = configHash;

        return svg;
    }

    /**
     * Calculate value as percentage (0-1) within DISPLAY range
     * Used for visual rendering of pills/gauge position
     * @param {number} [valueOverride] - Use this value instead of the tween-aware default
     *   (used by the value_tween imperative updater to compute an in-flight,
     *   interpolated percentage explicitly)
     * @param {boolean} [targetEnabled=true] - Forwarded to _effectiveSliderValue()
     *   when valueOverride isn't given — see its docs for why this matters.
     * @private
     * @returns {number} Percentage (0-1)
     */
    _calculateValuePercent(valueOverride, targetEnabled = true) {
        // Use DISPLAY range (visual scale), not control range
        const displayMin = this._displayConfig.min;
        const displayMax = this._displayConfig.max;
        const value = valueOverride !== undefined ? valueOverride : this._effectiveSliderValue(targetEnabled);

        return Math.max(0, Math.min(1, (value - displayMin) / (displayMax - displayMin)));
    }

    /**
     * The value that should drive fill/needle/percent computations for the CURRENT
     * render, whatever triggered it. While a value_tween is in flight, this returns
     * the tween's current interpolated position rather than the authoritative target
     * (this._sliderValue) — so that ANY re-render firing mid-tween (not just the
     * imperative per-frame overlay this card drives itself) paints the correct
     * in-progress position instead of jumping to the final one.
     *
     * This matters because at least one such re-render is essentially guaranteed
     * during almost every tween: the base class's _scheduleTemplateUpdate()
     * (LCARdSCard.js) can call requestUpdate() one rAF + one async template
     * round-trip after a tracked entity's change (it skips the render only when
     * the template pass found nothing new) — and that round-trip typically resolves well inside this
     * card's ~500ms tween window. Without this indirection, that unrelated
     * requestUpdate() would rebuild the full SVG from the (already-final)
     * authoritative value, snapping the fill/needle/markers to 100% early; this
     * card's OWN tween tick immediately after would then find the freshly-rebuilt
     * elements (its per-frame updates always re-query the DOM, never cache element
     * references) and visibly drag them back down to resume the interpolation before
     * finishing normally — the exact "slides mostly there, snaps, corrects itself"
     * artifact this method exists to prevent.
     *
     * Also returns the interpolated value while `_pendingTween` is set (a tween has
     * been decided on but hasn't started its anime instance yet) — without this, the
     * "settle" render that happens before the tween exists would jump straight to the
     * final value, and the tween starting immediately after would then visibly
     * rewind back to the old value before animating forward. See _handleHassUpdate().
     *
     * @param {boolean} [targetEnabled=true] - Whether the caller's own element is
     *   actually covered by value_tween.targets.*. If that target is disabled,
     *   nothing will EVER run the imperative per-frame update that would otherwise
     *   carry this element from the held-back "pending" value to the real one — the
     *   "settle" render is the only render that will ever happen for it — so it must
     *   return the authoritative value immediately instead of holding back. Passing
     *   `false` here is what makes a disabled target snap instantly (matching
     *   pre-value_tween behavior) instead of getting stuck one value change behind.
     * @private
     */
    _effectiveSliderValue(targetEnabled = true) {
        if (!targetEnabled) return this._sliderValue;
        return (this._valueTween || this._pendingTween) ? this._displayValue : this._sliderValue;
    }

    /**
     * Same rationale as _effectiveSliderValue(), for one entry of _resolvedMarkerValues.
     * @param {number} index
     * @param {boolean} [targetEnabled=true] - See _effectiveSliderValue().
     * @private
     */
    _effectiveMarkerValue(index, targetEnabled = true) {
        if (targetEnabled && (this._valueTween || this._pendingTween) && this._displayMarkerValues?.[index] != null) {
            return this._displayMarkerValues[index];
        }
        return this._resolvedMarkerValues?.[index];
    }

    /**
     * Update dynamic elements without regenerating structure
     * @private
     */
    _updateDynamicElements() {
        if (!this.shadowRoot) return;

        if (this._mode === 'pills') {
            this._updatePillOpacities();
        } else if (this._mode === 'ring') {
            const fill = this.shadowRoot.querySelector('[data-lcards-role="progress-fill"]');
            if (fill) this._applyRingFill(fill, this._calculateValuePercent(this._sliderValue));
        }
        // Note: Gauge mode uses full re-render, no incremental updates needed
    }

    /**
     * Update pill opacities AND marker-pill highlighting for the current value —
     * a thin wrapper combining _updatePillFillOpacity() and
     * _updatePillMarkerHighlight(), used by the unconditional "after any real
     * render" call sites (_updateDynamicElements(), updated(),
     * _handleFirstUpdate()) where both should always run together regardless of
     * value_tween.targets. During a value_tween animation frame, the two are
     * instead called separately by _updateAnimatedElements(), each gated by its
     * own respective target (targets.track vs targets.markers) — see those methods.
     * @param {number} [valueOverride] - See _calculateValuePercent()
     * @private
     */
    _updatePillOpacities(valueOverride) {
        this._updatePillFillOpacity(valueOverride);
        this._updatePillMarkerHighlight();
    }

    /**
     * Update pill opacities (the fill sweep) based on current value.
     * @param {number} [valueOverride] - See _calculateValuePercent()
     * @private
     */
    _updatePillFillOpacity(valueOverride) {
        const trackConfig = this._sliderStyle?.track?.segments;
        const filledOpacity = trackConfig?.appearance?.filled?.opacity ?? 1.0;
        const unfilledOpacity = trackConfig?.appearance?.unfilled?.opacity ?? 0.2;

        // Find pills in shadow DOM
        const pills = this.shadowRoot?.querySelectorAll('.pill');
        if (!pills || pills.length === 0) return;

        // targetEnabled=false when value_tween.targets.track is off (and no explicit
        // valueOverride was given) — see _effectiveSliderValue() — so a disabled
        // track target snaps immediately instead of getting stuck behind.
        const fillRatio = this._calculateValuePercent(valueOverride, this.config?.value_tween?.targets?.track !== false);
        const fillCount = fillRatio * pills.length;

        pills.forEach((pill, index) => {
            let opacity;

            // Per-pill unfilled opacity: band ranges may specify their own opacity value.
            // The SVG rect has data-unfilled-opacity set at generation time; fall back to
            // the global trackConfig unfilled opacity when the attribute is absent.
            const pillUnfilledOpacity = parseFloat(pill.getAttribute('data-unfilled-opacity') || '') || unfilledOpacity;

            // Determine if this pill should be fully filled (not including transition pill)
            let isFilled;

            if (this._invertFill) {
                // Fill from opposite end (right/top)
                // Fully filled: last Math.floor(fillCount) pills
                isFilled = index >= pills.length - Math.floor(fillCount);
            } else {
                // Fill from start (left/bottom)
                // Fully filled: first Math.floor(fillCount) pills
                isFilled = index < Math.floor(fillCount);
            }

            if (isFilled) {
                // Fully filled
                opacity = filledOpacity;
            } else if (fillCount % 1 !== 0) {
                // Partially filled (smooth transition)
                if (this._invertFill) {
                    // For inverted: transition pill is at the left boundary of filled region
                    const transitionPillIndex = pills.length - Math.ceil(fillCount);
                    if (index === transitionPillIndex) {
                        opacity = pillUnfilledOpacity + ((fillCount % 1) * (filledOpacity - pillUnfilledOpacity));
                    } else {
                        opacity = pillUnfilledOpacity;
                    }
                } else {
                    // For normal: transition pill is at the right boundary of filled region
                    if (index === Math.floor(fillCount)) {
                        opacity = pillUnfilledOpacity + ((fillCount % 1) * (filledOpacity - pillUnfilledOpacity));
                    } else {
                        opacity = pillUnfilledOpacity;
                    }
                }
            } else {
                // Unfilled
                opacity = pillUnfilledOpacity;
            }
            pill.setAttribute('opacity', opacity);
        });
    }

    /**
     * Apply marker pill styling: full opacity, marker colour, outline stroke.
     * Called after _updatePillFillOpacity() so markers always override fill/opacity
     * regardless of where they fall in the filled or unfilled zone — either back to
     * back via _updatePillOpacities()'s combined wrapper (after a real render), or
     * independently from _updateAnimatedElements() during a value_tween animation
     * frame, gated there by value_tween.targets.markers (NOT targets.track — this is
     * the pills-mode equivalent of the gauge marker concept, so it must respect the
     * same "markers" target as gauge does, independently of whether pill fill/opacity
     * tweening is itself enabled).
     *
     * Computed fresh from the CURRENT (possibly value_tween-interpolated) marker
     * value every time this runs — including every animation frame — rather than
     * being baked into one pill at SVG-build time. That's what lets the highlighted
     * pill sweep/hop across the row as the marker's value animates instead of
     * snapping directly to its final pill. _lastMarkedPillIndex tracks which pill
     * each marker last painted so a pill it moves off of gets cleanly reverted via
     * its baked-in data-base-fill (opacity is already correct for every pill from
     * _updatePillFillOpacity(), so only fill/stroke need reverting here).
     * @private
     */
    _updatePillMarkerHighlight() {
        const pills = this.shadowRoot?.querySelectorAll('.pill');
        if (!pills || pills.length === 0) return;

        // targetEnabled=false when value_tween.targets.markers is off — see
        // _effectiveMarkerValue() — so a disabled markers target snaps immediately
        // instead of getting stuck showing the pre-tween marker pill forever.
        const markersTargetEnabled = this.config?.value_tween?.targets?.markers !== false;

        (this._pillMarkerStyles || []).forEach(({ index, color, strokeColor, strokeEnabled, strokeWidth }) => {
            const resolvedValue = this._effectiveMarkerValue(index, markersTargetEnabled);
            const lastIdx = this._lastMarkedPillIndex.get(index);

            if (resolvedValue === null || resolvedValue === undefined) {
                if (lastIdx != null) {
                    this._revertMarkerPill(pills[lastIdx]);
                    this._lastMarkedPillIndex.delete(index);
                }
                return;
            }

            const markerPercent = this._calculateValuePercent(resolvedValue);
            const pillIdx = Math.max(0, Math.min(pills.length - 1, Math.round(markerPercent * (pills.length - 1))));

            if (lastIdx != null && lastIdx !== pillIdx) {
                this._revertMarkerPill(pills[lastIdx]);
            }

            const pill = pills[pillIdx];
            if (pill) {
                pill.setAttribute('opacity', '1');
                pill.setAttribute('fill', color);
                if (strokeEnabled && strokeWidth > 0) {
                    pill.setAttribute('stroke', strokeColor);
                    pill.setAttribute('stroke-width', String(strokeWidth));
                }
            }
            this._lastMarkedPillIndex.set(index, pillIdx);
        });
    }

    /**
     * Restore a pill that's no longer a marker's nearest to its normal appearance —
     * fill from the baked-in data-base-fill, no stroke. Idempotent/safe to call on
     * a pill that was never marked (data-base-fill just re-applies its own current
     * fill, and removeAttribute on an absent attribute is a no-op).
     * @param {Element} pill
     * @private
     */
    _revertMarkerPill(pill) {
        if (!pill) return;
        const baseFill = pill.getAttribute('data-base-fill');
        if (baseFill) pill.setAttribute('fill', baseFill);
        pill.removeAttribute('stroke');
        pill.removeAttribute('stroke-width');
    }

    // ========================================================================
    // VALUE TWEEN — imperative per-frame updaters
    //
    // Called from _maybeStartValueTween()'s onUpdate every animation frame.
    // These never call requestUpdate()/trigger a Lit re-render — they mutate
    // attributes directly on DOM nodes that the last real render already built,
    // reading small "linear coefficient" data-* attributes baked into that markup
    // at render time (see _generateGaugeSVG/_generateShapedContent/_generateProgressBar/
    // _generateGaugeMarkers) so geometry can be recomputed from a percent without
    // re-running the full SVG-string builders. Exactly the same pattern
    // _updatePillOpacities() already uses, just generalized to more element types.
    // ========================================================================

    /**
     * Apply the value_tween's current interpolated state to every animatable
     * element, respecting value_tween.targets.
     *
     * targets.track covers whichever value-representation the current track type
     * actually has — the gauge/shaped fill (+ its needle indicator) in those
     * modes, or the pill opacity sweep in pills mode. These used to be two
     * separate target flags (fill / pills), but a card is always in exactly one
     * track mode, so there was never a real scenario needing them configured
     * independently — merged into one, consistent with how `shaped` mode already
     * reused the gauge fill's target rather than getting its own.
     * @private
     */
    _updateAnimatedElements() {
        if (!this.shadowRoot) return;
        const targets = this.config?.value_tween?.targets ?? {};

        if (targets.track !== false) {
            this._updateFillGeometryFromValue();
            this._updateValueIndicatorFromValue();
        }
        if (this._mode === 'pills') {
            // Both the fill/opacity baseline AND the marker-pill highlight are
            // refreshed EVERY frame, regardless of targets.track/targets.markers —
            // not optional for either. They share the same pill elements
            // (_updatePillFillOpacity sets opacity on every pill; _updatePillMarker-
            // Highlight overrides opacity+fill+stroke on whichever pill is nearest
            // a marker), so each would otherwise erase state the other is
            // responsible for maintaining the instant only one of them keeps
            // running:
            //  - Skipping the fill pass while markers animates left a pill the
            //    marker swept past stuck at opacity:1 forever (nothing ever reset
            //    it) — "colouring in all the pills on the way to the target".
            //  - Skipping the marker pass while only track is active lets the
            //    fill loop's unconditional per-pill opacity reset drag a marker's
            //    pill back down to the dim "unfilled" opacity — its fill colour
            //    stays correct, but it visibly "loses its full colour" (opacity)
            //    the moment any tween frame runs, e.g. from an unrelated marker-
            //    only value change with targets.markers off.
            // targets.track/targets.markers instead control which VALUE feeds each
            // computation (tween-interpolated vs static authoritative) — i.e.
            // whether it visibly *animates* — never whether the function runs at
            // all. When a target is off, its function still runs every frame, but
            // using the unchanging authoritative value, making it a harmless no-op
            // repaint of the same already-correct state rather than a re-introduced
            // animation.
            this._updatePillFillOpacity(targets.track !== false ? this._displayValue : undefined);
            this._updatePillMarkerHighlight();
        }
        if (targets.markers !== false) {
            this._updateMarkerPositionsFromValue();
        }
    }

    /**
     * Recompute the gauge/shaped/progress-zone fill rect's geometry from
     * this._displayValue and patch it onto the already-rendered fill element.
     *
     * The fill element (tagged data-lcards-role="progress-fill" by whichever of
     * the three fill builders drew it) carries the linear relationship between
     * value-percent and its own geometry as data-fill-* attributes:
     *   size = sizeScale * percent
     *   pos  = posBase + posScale * percent
     * with axis="h"|"v" selecting which of {x,width} vs {y,height} is the
     * variable pair vs the fixed (cross-axis) pair. This is an exact algebraic
     * restatement of what each builder already computes once per real render —
     * see the pbPath/pbRect closures in _generateGaugeSVG, the fillX/fillY math
     * in _generateShapedContent, and pbPathZ in _generateProgressBar.
     * @private
     */
    _updateFillGeometryFromValue() {
        const el = this.shadowRoot?.querySelector('[data-lcards-role="progress-fill"]');
        if (!el) return;

        const percent = this._calculateValuePercent(this._displayValue);
        const axis = el.getAttribute('data-fill-axis');
        if (axis === 'arc') {
            this._applyRingFill(el, percent);
            return;
        }
        const sizeScale = parseFloat(el.getAttribute('data-fill-size-scale') ?? '') || 0;
        const posBase = parseFloat(el.getAttribute('data-fill-pos-base') ?? '') || 0;
        const posScale = parseFloat(el.getAttribute('data-fill-pos-scale') ?? '') || 0;
        const fixedPos = parseFloat(el.getAttribute('data-fill-fixed-pos') ?? '') || 0;
        const fixedSize = parseFloat(el.getAttribute('data-fill-fixed-size') ?? '') || 0;

        const size = Math.max(0, sizeScale * percent);
        const pos = posBase + posScale * percent;

        const isH = axis === 'h';
        const x = isH ? pos : fixedPos;
        const y = isH ? fixedPos : pos;
        const width = isH ? size : fixedSize;
        const height = isH ? fixedSize : size;

        if (el.tagName.toLowerCase() === 'path') {
            const rStart = parseFloat(el.getAttribute('data-fill-radius-start') ?? '') || 0;
            const rEnd = parseFloat(el.getAttribute('data-fill-radius-end') ?? '') || 0;
            const corners = isH
                ? { tl: rStart, tr: rEnd, br: rEnd, bl: rStart }
                : { tl: rEnd, tr: rEnd, br: rStart, bl: rStart };
            el.setAttribute('d', this._buildRoundedRectPath(x, y, width, height, corners));
        } else {
            el.setAttribute('x', String(x));
            el.setAttribute('y', String(y));
            el.setAttribute('width', String(width));
            el.setAttribute('height', String(height));
        }
    }

    /**
     * Reposition the gauge-mode "current value" indicator/needle (the shape drawn
     * by _renderIndicator() at the leading edge of the progress bar in
     * _generateProgressBar()) from this._displayValue. Same linear-coefficient
     * data-attribute scheme as the fill rect, but for a single translate(x,y)
     * transform instead of rect/path geometry.
     * @private
     */
    _updateValueIndicatorFromValue() {
        const el = this.shadowRoot?.querySelector('[data-lcards-role="value-indicator"]');
        if (!el) return;

        const percent = this._calculateValuePercent(this._displayValue);
        this._applyTransformFromCoefficients(el, percent);
    }

    /**
     * Reposition every threshold/range marker indicator — and its label, if any —
     * from its interpolated (this._displayMarkerValues) value. Both the marker shape
     * and its label are tagged data-marker-index so each element can look up its own
     * display value; the label carries its own posBase/fixed (marker's own + the
     * label's constant offset, see _renderMarkerLabel) but is looked up by the same
     * index, so it moves in lockstep with the marker it belongs to.
     * @private
     */
    _updateMarkerPositionsFromValue() {
        const values = this._displayMarkerValues;
        if (!values || values.length === 0) return;

        const displayMin = this._displayConfig.min;
        const displayMax = this._displayConfig.max;
        const markerEls = this.shadowRoot?.querySelectorAll(
            '[data-lcards-role="range-marker"], [data-lcards-role="range-marker-label"]'
        );

        markerEls?.forEach((el) => {
            const idx = parseInt(el.getAttribute('data-marker-index') ?? '', 10);
            const dv = values[idx];
            if (dv === null || dv === undefined || Number.isNaN(dv)) return;

            const percent = Math.max(0, Math.min(1, (dv - displayMin) / ((displayMax - displayMin) || 1)));
            this._applyTransformFromCoefficients(el, percent);
        });
    }

    /**
     * Shared helper for both the value indicator and range markers: reads the
     * linear-coefficient data-* attributes baked in at render time and writes
     * `transform="translate(x,y) rotate(r)"` for the given percent.
     * @param {Element} el
     * @param {number} percent - 0-1
     * @private
     */
    _applyTransformFromCoefficients(el, percent) {
        const axis = el.getAttribute('data-pos-axis'); // 'x' | 'y' | 'angle' — which coordinate varies
        const posBase = parseFloat(el.getAttribute('data-pos-base') ?? '') || 0;
        const posScale = parseFloat(el.getAttribute('data-pos-scale') ?? '') || 0;
        if (axis === 'ring-label') {
            // Ring marker labels: upright, pushed clear of the ring at the new angle.
            const deg = posBase + posScale * percent;
            const num = (/** @type {string} */ name) => parseFloat(el.getAttribute(name) ?? '') || 0;
            const pos = labelCentre(num('data-pos-cx'), num('data-pos-cy'), num('data-ring-r0'), deg, num('data-ring-w'), num('data-ring-h'));
            el.setAttribute('transform', `translate(${pos.x + num('data-ring-ox')},${pos.y + num('data-ring-oy')})`);
            return;
        }
        if (axis === 'angle') {
            // Ring markers rotate about the ring centre.
            const cx = el.getAttribute('data-pos-cx') || '0';
            const cy = el.getAttribute('data-pos-cy') || '0';
            el.setAttribute('transform', `rotate(${posBase + posScale * percent} ${cx} ${cy})`);
            return;
        }
        const fixed = parseFloat(el.getAttribute('data-pos-fixed') ?? '') || 0;
        const rotation = el.getAttribute('data-pos-rotation') || '0';

        const pos = posBase + posScale * percent;
        const x = axis === 'x' ? pos : fixed;
        const y = axis === 'x' ? fixed : pos;

        // as the generator writes it: labels (text) carry no rotate, shapes always do
        const plainLabel = el.tagName.toLowerCase() === 'text' && Number(rotation) === 0;
        el.setAttribute('transform', plainLabel ? `translate(${x},${y})` : `translate(${x},${y}) rotate(${rotation})`);
    }

    /**
     * Invalidate memoization cache
     * @private
     */
    _invalidateMemoization() {
        this._memoizedTrack = null;
        this._memoizedTrackConfig = null;
        this._memoizedGauge = null;
        this._memoizedGaugeConfig = null;
    }

    /**
     * Alert mode changed the palette (LCARdSCard subscribes; called as soon as
     * the CSS variables are written). Busts the memoization cache and re-renders
     * so baked-in resolved colours (pills gradient, gauge ticks, borders) are
     * recomputed; cheaper than the default config re-process.
     * @param {string} newMode
     * @protected
     */
    _onAlertModeChanged(newMode) {
        lcardsLog.debug(`[LCARdSSlider] Alert mode changed to ${newMode} — invalidating memoization cache`);
        this._invalidateMemoization();
        super._onAlertModeChanged(newMode);
    }

    /**
     * Render the live drag-value badge element (style.drag_badge). Returns an empty
     * string when disabled. Colours/size/duration are resolved here (once per real
     * render, via the CSS-native _resolveEntityStateColor() — this is a plain HTML
     * element, not SVG/Canvas2D, so no two-step var() resolution is needed). Position
     * and text content are NOT set here — they're written imperatively per drag frame
     * by _updateDragBadgePosition(), matching the pattern already used for pill-opacity
     * updates so dragging never forces a full Lit re-render.
     * @returns {import('lit').TemplateResult|string}
     * @private
     */
    _renderDragBadge() {
        const cfg = this.config?.drag_badge;
        if (!cfg?.enabled) return '';

        const isVertical = this._sliderStyle?.track?.orientation === 'vertical';
        const isPicard = (this.config.component || this._sliderStyle?.component || 'default') === 'picard';
        // Horizontal always sits below the track (any track type). Vertical sits beside
        // it — left for picard's decorative shell, right for every other component —
        // matching the anchor math in _updateDragBadgePosition().
        const isRing = this._mode === 'ring';
        const placementClass = isRing ? 'center'
            : isVertical ? (isPicard ? 'vertical-left' : 'vertical-right') : cfg.position === 'above' ? 'horizontal-above' : 'horizontal';
        const textColor = this._resolveEntityStateColor(cfg.color, 'var(--lcars-text-light, #ffffff)');
        const bgEnabled = cfg.background?.enabled !== false;
        const bgColor = bgEnabled
            ? this._resolveEntityStateColor(
                cfg.background?.color,
                'color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent))'
            )
            : 'transparent';
        const borderEnabled = cfg.border?.enabled !== false;
        const borderWidth = cfg.border?.width ?? 1;
        const borderColor = borderEnabled
            ? this._resolveEntityStateColor(cfg.border?.color, 'theme:components.slider.border.color.default')
            : 'transparent';
        const fontSize = cfg.font_size ?? 14;

        // transition-duration is deliberately NOT set here — it's applied imperatively
        // per action by _showDragBadge()/_hideDragBadge() so the show (opacity 0→1)
        // is always an instant pop-in and only the release-side hide honours
        // release.duration/behavior. A single static duration here would fade BOTH
        // directions since it's the same CSS transition rule either way.
        return html`
            <div
                class="drag-badge ${placementClass} ${cfg.always ? 'visible always' : ''}"
                style="
                    color: ${textColor};
                    background-color: ${bgColor};
                    border: ${borderEnabled ? `${borderWidth}px solid ${borderColor}` : 'none'};
                    font-size: ${fontSize}px;
                "
            ></div>
        `;
    }

    /**
     * Lazily query and cache the drag-badge shadow-DOM element. Re-queried whenever
     * the cached reference is no longer attached (e.g. after a full re-render
     * recreated the shell), so callers never need to worry about staleness.
     * @returns {HTMLElement|null}
     * @private
     */
    _getDragBadgeEl() {
        if (this._dragBadgeEl?.isConnected) return this._dragBadgeEl;
        this._dragBadgeEl = /** @type {HTMLElement|null} */ (this.shadowRoot?.querySelector('.drag-badge') ?? null);
        return this._dragBadgeEl;
    }

    /**
     * Format the live drag value for the badge, reusing the same locale-aware
     * formatter and resolved display unit (style.track.display.unit / entity
     * unit_of_measurement) as the rest of the card — see _updateControlConfig().
     * @returns {string}
     * @private
     */
    _formatDragBadgeValue() {
        const cfg = this.config?.drag_badge;
        const decimals = cfg?.format?.decimals;
        const showUnit = cfg?.format?.show_unit !== false;
        const unit = cfg?.format?.unit || this._displayConfig?.unit || '';

        const numberOpts = Number.isFinite(decimals)
            ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
            : {};
        // (a list of values: the option's label)
        if (this._options?.length) return optionLabel(this._options, Math.round(this._sliderValue));
        // (a timeline, a scale in hours from now: the moment and how far from now it is)
        if (this._sliderStyle?.gauge?.scale?.labels?.format === 'hours_from_now') return timelineBadgeText(Number(this._toEntityValue(this._sliderValue)), hoursFromNowText);
        const formatted = haFormatNumber(this.hass, this._toEntityValue(this._sliderValue), numberOpts);
        return showUnit && unit ? `${formatted} ${unit}` : formatted;
    }

    /**
     * Reposition and re-label the badge for the CURRENT this._sliderValue. Called on
     * every drag tick (from the input/pointermove handlers) — reuses _dragBadgeZone,
     * cached from the most recent full render, and _calculateValuePercent() (against
     * DISPLAY range, matching how the fill/progress-bar position themselves) rather
     * than re-deriving control-zone geometry per frame.
     * @private
     */
    _updateDragBadgePosition() {
        const cfg = this.config?.drag_badge;
        if (!cfg?.enabled) return;
        const zone = this._dragBadgeZone;
        const el = this._getDragBadgeEl();
        if (!zone || !el) return;

        const percent = this._calculateValuePercent(this._sliderValue);
        const offsetX = cfg.offset?.x ?? 0;
        const offsetY = cfg.offset?.y ?? 0;

        // Mirror the leading-edge math _generateProgressBar() uses for the fill/needle
        // itself, so the badge always lines up with wherever the visible fill actually
        // is — including when style.track.invert_fill flips which end it grows from.
        // x/y anchor the SIDE of the track the CSS placement class (.horizontal /
        // .vertical-left / .vertical-right, set in _renderDragBadge()) pushes away
        // from — left edge for picard's left-anchored vertical badge, right edge for
        // every other vertical component, bottom edge for horizontal (below the track).
        let x, y;
        if (zone.isRing) {
            // Ring: the badge sits in the centre of the ring.
            x = zone.x + zone.width / 2;
            y = zone.y + zone.height / 2;
        } else if (zone.isVertical) {
            const p = this._invertFill ? percent : (1 - percent);
            x = zone.isPicard ? zone.x : zone.x + zone.width;
            y = zone.y + p * zone.height;
        } else {
            const p = this._invertFill ? (1 - percent) : percent;
            x = zone.x + p * zone.width;
            // (drag_badge.position: above stands on the track's top edge)
            y = cfg.position === 'above' ? zone.y : zone.y + zone.height;
        }

        el.textContent = this._formatDragBadgeValue();
        // a badge that stays (drag_badge.always) is held inside the card at the track's ends
        if (cfg.always && !zone.isRing && !zone.isVertical) {
            const half = el.offsetWidth / 2;
            const room = this.offsetWidth;
            if (half > 0 && room > half * 2) x = Math.min(Math.max(x + offsetX, half), room - half) - offsetX;
        }
        el.style.left = `${x + offsetX}px`;
        el.style.top = `${y + offsetY}px`;
    }

    /**
     * Show the drag badge — called the moment a user drag actually starts (never for
     * entity-driven/external value changes, which don't touch this at all). Always an
     * instant pop-in regardless of style.drag_badge.release.* — that config only
     * governs the hide side. transition-duration is force-reset to 0ms first because
     * the cached element may still carry the fade duration left over from a previous
     * release. See _hideDragBadge() for the release-side counterpart.
     * @private
     */
    _showDragBadge() {
        const cfg = this.config?.drag_badge;
        if (!cfg?.enabled) return;
        const el = this._getDragBadgeEl();
        if (!el) return;

        el.style.transitionDuration = '0ms';
        el.classList.add('visible');
        this._updateDragBadgePosition();
    }

    /**
     * Hide the drag badge on release (pointer-up), before the entity commit.
     * Branches on style.drag_badge.release.behavior: 'fade' sets transition-duration
     * to release.duration so the CSS opacity transition plays; 'instant' — or
     * prefers-reduced-motion, which always wins regardless of config — sets it to
     * 0ms so the badge disappears on the same frame.
     * @private
     */
    _hideDragBadge() {
        const el = this._getDragBadgeEl();
        if (!el) return;

        const cfg = this.config?.drag_badge;
        // drag_badge.always: it stays on the handle
        if (cfg?.enabled && cfg.always) return;
        const reducedMotion = prefersReducedMotion();
        const instant = reducedMotion || cfg?.release?.behavior === 'instant';
        const duration = cfg?.release?.duration ?? 500;

        el.style.transitionDuration = instant ? '0ms' : `${duration}ms`;
        el.classList.remove('visible');
    }

    /**
     * A value under the finger, drawn without a full render (touch plan phase 3): the
     * fill, the needle, the pills or ring arc, the drag badge and ARIA are patched on
     * the elements the last render built, and shouldUpdate() drops the render the
     * value change would ask for. A move used to render the whole card. The card
     * renders once when the drag ends (_endDragRender()); markers and ranges do not
     * depend on the dragged value.
     * @param {number} value
     * @private
     */
    _applyDragValue(value) {
        // the finger owns the value: a glide still under way would pull the fill back
        if (this._valueFollow || this._pendingTween) {
            this._stopValueFollow();
            this._pendingTween = false;
            this._setPillTransitionsSuspended(false);
        }
        this._sliderValue = value;
        // the fill and needle updaters draw _displayValue (the value tween's position)
        this._displayValue = value;
        this._updateDynamicElements();
        this._updateFillGeometryFromValue();
        this._updateValueIndicatorFromValue();
        const shown = String(this._toEntityValue(value));
        const root = this.shadowRoot;
        root?.querySelector('.slider-input-overlay')?.setAttribute('aria-valuenow', shown);
        if (this._options?.length) root?.querySelector('.slider-input-overlay')?.setAttribute('aria-valuetext', optionLabel(this._options, Math.round(value)));
        root?.querySelector('.slider-handle-hit')?.setAttribute('style', this._handleHitStyle(value));
        this._updateDragBadgePosition();
        this._pushLiveValue();
    }

    /**
     * A drag ended: one render brings everything the drag patched in place up to date.
     * @private
     */
    _endDragRender() {
        this.requestUpdate('_sliderValue', Number.NaN);
    }

    /**
     * While a drag runs, the value change alone does not render: _applyDragValue()
     * has drawn it.
     * @param {Map<PropertyKey, unknown>} changed
     * @returns {boolean}
     */
    shouldUpdate(changed) {
        if (this._isDragging && changed.size > 0 && [...changed.keys()].every((k) => k === '_sliderValue')) {
            return false;
        }
        return super.shouldUpdate(changed);
    }

    /**
     * The release sound, only after a real drag: a tap that jumps the value plays the
     * grab sound on press and nothing on release (two beeps for one tap, 2026-12-11).
     * @private
     */
    _playReleaseSound() {
        if (this._dragMoved) this._playSound('slider_drag_end');
        this._dragMoved = false;
    }

    /**
     * The slider's drag, on Pointer Events with capture (as the ring), both
     * orientations: one path for mouse, touch and pen; the element keeps the pointer
     * when it leaves the track. The vertical slider was a mouse path and a touch path
     * with listeners on window (2026-12-11 review); the horizontal one a native range
     * input, which cannot tell a scroll from a drag (touch plan phase 3).
     * @param {PointerEvent} event
     * @private
     */
    _handleTrackPointerDown(event) {
        if (event.button !== 0) return;
        const mode = this._controlConfig?.drag ?? 'jump';
        // handle: a press off the handle is not the slider's (the page scrolls)
        if (mode === 'handle' && !(/** @type {Element} */ (event.target))?.closest?.('.slider-handle-hit')) return;
        const el = /** @type {HTMLElement} */ (event.currentTarget);
        // a horizontal track lets a vertical swipe scroll the page (touch-action: pan-y),
        // and so does a vertical one in handle mode off the handle: no preventDefault
        // there, or the browser could not take the gesture
        if (this._trackVertical() && mode !== 'handle') event.preventDefault();
        el.focus?.({ preventScroll: true });
        try { el.setPointerCapture?.(event.pointerId); } catch (_) { /* capture is optional */ }
        this._isDragging = true;
        // Measured once per drag: the track does not move under the finger
        this._trackDrag = {
            rect: el.getBoundingClientRect(), startValue: this._sliderValue,
            x: event.clientX, y: event.clientY, mode,
            // relative: the drag starts after 8 px along the track (a tap does nothing)
            started: mode !== 'relative'
        };
        this._dragMoved = false;
        if (!this._trackDrag.started) return;
        this._playSound('slider_drag_start');
        this._showDragBadge();
        if (mode === 'jump') this._setValueFromPointer(event);
    }

    /**
     * @param {PointerEvent} event
     * @private
     */
    _handleTrackPointerMove(event) {
        const drag = this._trackDrag;
        if (!this._isDragging || !drag) return;
        if (!drag.started) {
            if (Math.abs(this._trackDelta(event)) < 8) return;
            drag.started = true;
            this._playSound('slider_drag_start');
            this._showDragBadge();
        }
        event.preventDefault();
        const before = this._sliderValue;
        this._setValueFromPointer(event);
        if (this._sliderValue !== before) {
            this._dragMoved = true;
            this._playSound('slider_change');
        }
    }

    /**
     * Release: the drag ends and the value is set.
     * @param {PointerEvent} event
     * @private
     */
    async _handleTrackPointerUp(event) {
        const drag = this._trackDrag;
        if (!this._isDragging || !drag) return;
        this._isDragging = false;
        this._trackDrag = null;
        const el = /** @type {HTMLElement} */ (event.currentTarget);
        try { el.releasePointerCapture?.(event.pointerId); } catch (_) { /* not captured */ }
        // relative: a tap (no drag started) sets nothing
        if (!drag.started) return;
        this._playReleaseSound();
        this._hideDragBadge();
        this._endDragRender();
        await this._setEntityValue(this._sliderValue);
    }

    /**
     * Cancel. On a horizontal track the browser cancels the pointer when it takes the
     * gesture as a vertical scroll: the press was a scroll, so the value goes back to
     * where it was and nothing is set. On a vertical track (touch-action: none) only
     * the system cancels (a notification shade), and the value reached is set, as on
     * the ring.
     * @param {PointerEvent} event
     * @private
     */
    async _handleTrackPointerCancel(event) {
        if (!this._isDragging || !this._trackDrag) return;
        if (this._trackVertical()) {
            await this._handleTrackPointerUp(event);
            return;
        }
        const { startValue } = this._trackDrag;
        this._isDragging = false;
        this._trackDrag = null;
        this._dragMoved = false;
        this._hideDragBadge();
        this._applyDragValue(startValue);
        this._endDragRender();
    }

    /**
     * Keyboard on the slider, as on the ring: arrows one step, Page Up/Down ten,
     * Home/End the ends; a burst of presses commits once.
     * @param {KeyboardEvent} event
     * @private
     */
    _handleTrackKeyDown(event) {
        const value = this._keyboardValue(event);
        if (value === null) return;
        event.preventDefault();
        if (value === this._sliderValue) return;
        this._playSound('slider_change');
        this._sliderValue = value;
        this._updateDynamicElements();
        this._scheduleKeyCommit();
    }

    /**
     * The handle's hit area (control.drag: handle): the one part of the track that
     * keeps a touch for the slider (touch-action: none). A browser decides whether a
     * touch scrolls before any script runs, so this is an element of its own.
     * @private
     */
    _renderHandleHit() {
        if (this._controlConfig.drag !== 'handle') return '';
        return html`<div class="slider-handle-hit" style="${this._handleHitStyle(this._sliderValue)}"></div>`;
    }

    /** @returns {boolean} @private */
    _trackVertical() {
        return this._sliderStyle?.track?.orientation === 'vertical';
    }

    /**
     * The value a key press asks for, or null for a key the slider does not use.
     * @param {KeyboardEvent} event
     * @returns {number|null}
     * @private
     */
    _keyboardValue(event) {
        const { min, max } = this._controlConfig;
        const step = this._controlConfig.step || 1;
        const current = Number.isFinite(this._sliderValue) ? this._sliderValue : min;
        let next;
        switch (event.key) {
            case 'ArrowUp':
            case 'ArrowRight': next = current + step; break;
            case 'ArrowDown':
            case 'ArrowLeft': next = current - step; break;
            case 'PageUp': next = current + step * 10; break;
            case 'PageDown': next = current - step * 10; break;
            case 'Home': next = min; break;
            case 'End': next = max; break;
            default: return null;
        }
        return snapValue(next, min, max, step);
    }

    /**
     * Set the entity shortly after the last key press of a burst.
     * @private
     */
    _scheduleKeyCommit() {
        if (this._ringKeyCommitTimer) clearTimeout(this._ringKeyCommitTimer);
        this._ringKeyCommitTimer = setTimeout(() => {
            this._ringKeyCommitTimer = null;
            this._setEntityValue(this._sliderValue);
        }, 400);
    }

    /**
     * The slider's value from the pointer's place on the track. The overlay covers the
     * control range of the track: along the track it maps straight to the control
     * range (with invert_fill, from the other end).
     * @param {PointerEvent} event
     * @private
     */
    _setValueFromPointer(event) {
        const rect = this._trackDrag?.rect;
        if (!rect) return;
        const vertical = this._trackVertical();
        const length = vertical ? rect.height : rect.width;
        if (!length) return;
        const { min, max } = this._controlConfig;
        const step = this._controlConfig.step || 1;
        // jump: where the pointer is; handle and relative: from where the value was, by
        // the distance moved (a handle grabbed off its centre does not jump)
        const drag = this._trackDrag;
        if (drag && drag.mode !== 'jump') {
            const moved = this._trackDelta(event) / length * (max - min);
            this._applyDragValue(snapValue(drag.startValue + moved, min, max, step));
            return;
        }
        // 0 at the low end of the track (bottom, or left), 1 at the high end
        const along = vertical ? 1 - (event.clientY - rect.top) / length : (event.clientX - rect.left) / length;
        const fraction = Math.max(0, Math.min(1, this._invertFill ? 1 - along : along));
        this._applyDragValue(snapValue(min + fraction * (max - min), min, max, step));
    }

    /**
     * How far the pointer moved along the track since the press, in px, positive
     * towards the high end (up or right; the other way with invert_fill).
     * @param {PointerEvent} event
     * @returns {number}
     * @private
     */
    _trackDelta(event) {
        const drag = this._trackDrag;
        if (!drag) return 0;
        const d = this._trackVertical() ? drag.y - event.clientY : event.clientX - drag.x;
        return this._invertFill ? -d : d;
    }

    /**
     * Where the handle (control.drag: handle) sits along the overlay, 0 to 1 from the
     * low end, and its style for that place.
     * @param {number} value
     * @returns {string}
     * @private
     */
    _handleHitStyle(value) {
        const { min, max } = this._controlConfig;
        const f0 = max > min ? (value - min) / (max - min) : 0;
        const f = Math.max(0, Math.min(1, this._invertFill ? 1 - f0 : f0));
        return this._trackVertical()
            ? `top: calc(${(1 - f) * 100}% - 24px); left: 0; width: 100%; height: 48px;`
            : `left: calc(${f * 100}% - 24px); top: 0; height: 100%; width: 48px;`;
    }

    /**
     * Set entity value via service call
     * @private
     */
    /**
     * The entity's value for a slider value. With control.invert_value the slider
     * works in a flipped space (max - value + min); every number it shows (the drag
     * badge, scale labels, aria-valuenow) is the entity's value, the number Home
     * Assistant and other cards show (GitHub #411, 2026-11-18). Positions stay in
     * the slider's space.
     * @param {number} value
     * @returns {number}
     * @private
     */
    _toEntityValue(value) {
        if (!this._controlConfig?.invertValue || !Number.isFinite(value)) return value;
        const { min, max } = this._controlConfig;
        return max - value + min;
    }

    /**
     * The slider's value for an entity value (the same flip: it is its own inverse).
     * Ranges and value markers are configured in the entity's values and placed with
     * this (#411).
     * @param {number} value
     * @returns {number}
     * @private
     */
    _toSliderValue(value) {
        return this._toEntityValue(value);
    }

    /**
     * Live update (control.live_update): while the handle is dragged, the entity
     * follows it through the slider's live sender (slider-live-update.js), one call
     * at a time. A light's brightness is not sent at the bottom of the range mid-drag
     * (that would switch the light off and on again); letting go there does.
     * @private
     */
    _pushLiveValue() {
        const control = this._controlConfig;
        if (!control?.liveUpdate || control.locked || !(this._keyTarget() || (this.hass && this.config.entity))) return;
        const value = this._sliderValue;
        if (!Number.isFinite(value)) return;
        if (this._domain === 'light' && (control.attributeName ?? 'brightness') === 'brightness' && value <= control.min) return;
        // a console key has no late echo to wait out (the service drops this page's own), so it
        // takes a change from elsewhere as soon as the handle is let go
        this._liveSender ??= createLiveSender({ send: (v) => this._sendEntityValue(v), ...(this._keyTarget() ? { hold: 0, interval: 0 } : {}) });
        this._liveSender.push(value);
    }

    /**
     * Set the entity to a slider value: on release, keyboard and taps. With a live
     * update in progress, the final value goes out after the one in flight.
     * @param {number} value
     */
    async _setEntityValue(value) {
        // control.detent: a release near its value lands on it (a timeline let go near NOW goes to NOW)
        // (not over a list of values: every position is a stop already)
        const snapped = this._options?.length ? value : detentValue(value, this.config?.control?.detent, Number(this._controlConfig?.step));
        if (snapped !== value) {
            value = snapped;
            this._sliderValue = value;
            if (!this._valueTween) this._displayValue = value;
            this._invalidateMemoization();
            this.requestUpdate();
        }
        if (this._liveSender) return this._liveSender.finish(value);
        return this._sendEntityValue(value);
    }

    /**
     * @param {number} value
     * @private
     */
    async _sendEntityValue(value) {
        const target = this._keyTarget();
        // a list of values: the slider's value is a place in it, and the option there is what is written
        if (this._options?.length) {
            const chosen = optionValue(this._options, value);
            if (!target && (this._domain === 'select' || this._domain === 'input_select')) {
                if (!this.hass || !this.config.entity) return;
                try {
                    await this.callService(this._domain, 'select_option', { entity_id: this.config.entity, option: String(chosen) });
                } catch (error) {
                    lcardsLog.error('[LCARdSSlider] Service call failed:', error);
                }
                return;
            }
            value = /** @type {any} */ (chosen);
        }
        if (target) {
            // the console key: memory and its followers at once, saved after a quiet time
            window.lcards?.core?.consoleStateService?.set(target.console, { [target.key]: value });
            this._armKeyReset();
            return;
        }
        if (!this.hass || !this.config.entity) return;

        const domain = this._domain;
        const entityId = this.config.entity;

        // Reverse value inversion before sending to entity
        let entityValue = value;
        if (this._controlConfig.invertValue) {
            const { min, max } = this._controlConfig;
            entityValue = max - value + min;
        }

        try {
            const attribute = this._resolveControlAttribute(this._controlConfig.attribute);
            const call = controlServiceCall(entityId, attribute, entityValue, this._entity?.attributes);
            if (!call) {
                lcardsLog.warn(`[LCARdSSlider] Can't set ${attribute ? `'${attribute}' on` : 'the state of'} ${entityId} (${domain}) from a slider`);
                return;
            }
            await this.callService(call.domain, call.service, call.data);

            lcardsLog.debug(`[LCARdSSlider] Set ${entityId} to ${entityValue} (slider: ${value}, inverted: ${this._controlConfig.invertValue})`);

        } catch (error) {
            lcardsLog.error(`[LCARdSSlider] Service call failed:`, error);
        }
    }

    /**
     * Render using component's render function (new architecture)
     * @param {number} width - Container width
     * @param {number} height - Container height
     * @returns {TemplateResult} Rendered template
     * @private
     */
    _renderWithRenderer(width, height, containerStyle = '') {
        lcardsLog.debug(`[LCARdSSlider] _renderWithRenderer(${width}, ${height})`);

        // Step 1: Get raw component zones for the render pipeline.
        // These are the unadjusted zone bounds returned by the component — Step 1.5 will
        // apply border/margin insets to them exactly once.
        const componentName = this.config.component || 'default';
        const zones = this._componentCalculateZones
            ? this._componentCalculateZones(width, height, this._zoneContext(width, height))
            : null;

        if (!zones) {
            lcardsLog.error('[LCARdSSlider] Component calculateZones() missing or returned null');
            return html`<div class="slider-error">Component missing calculateZones()</div>`;
        }

        // Step 1.25: Rebuild this._zones via the base-class pipeline for text-field routing.
        // this._zones includes named border zones (left/right/top/bottom) and a border-aware
        // track zone — used by _injectTextFieldsToElement, NOT by the render pipeline below.
        // Keeping these separate avoids double-applying border insets to the render zones.
        this._rebuildZones(width, height);

        lcardsLog.debug('[LCARdSSlider] Stored component zones in _zones Map:', this._zones);

        // Step 1.5: Adjust zones to account for borders and margins (inset content from edges)
        // NOTE: Skip for 'shaped' component — it manages its own geometry entirely through
        // style.shaped.text_bands (left/right/top/bottom band sizes).  Applying additional
        // border/margin insets on top of the text_band offset would double-shift the track.
        const borderConfig = this._sliderStyle?.border;
        // Track margins are under style.track.margin
        const margins = this._trackMargins();

        // Calculate total insets (borders + margins)
        const getBorderSize = (borderDef) => borderDef?.size ?? borderDef?.width ?? 0;
        const leftInset = (borderConfig?.left?.enabled ? getBorderSize(borderConfig.left) : 0) + (margins.left || 0);
        const topInset = (borderConfig?.top?.enabled ? getBorderSize(borderConfig.top) : 0) + (margins.top || 0);
        const rightInset = (borderConfig?.right?.enabled ? getBorderSize(borderConfig.right) : 0) + (margins.right || 0);
        const bottomInset = (borderConfig?.bottom?.enabled ? getBorderSize(borderConfig.bottom) : 0) + (margins.bottom || 0);

        if (componentName !== 'shaped' && componentName !== 'ring' && (leftInset > 0 || topInset > 0 || rightInset > 0 || bottomInset > 0)) {
            // Inset zones that should not overlap borders/margins (track, progress, control, range)
            const zonesToInset = ['track', 'progress', 'control', 'range', 'solidBar'];
            zonesToInset.forEach(zoneName => {
                if (zones[zoneName]) {
                    zones[zoneName].x += leftInset;
                    zones[zoneName].y += topInset;
                    zones[zoneName].width -= (leftInset + rightInset);
                    zones[zoneName].height -= (topInset + bottomInset);
                }
            });

            lcardsLog.debug('[LCARdSSlider] Inset zones for borders and margins:', {
                left: leftInset, top: topInset, right: rightInset, bottom: bottomInset
            });
        }

        // Step 2: Resolve colors using card's existing resolution logic (not component's)
        // Components should receive pre-resolved colors, not do their own resolution
        // (borderConfig already defined above)
        const colors = {
            // Border colors (using card's state-aware resolution)
            borderTop: this._resolveStateBorderColor(borderConfig?.top?.color),
            borderBottom: this._resolveStateBorderColor(borderConfig?.bottom?.color),
            borderLeft: this._resolveStateBorderColor(borderConfig?.left?.color),
            borderRight: this._resolveStateBorderColor(borderConfig?.right?.color),
            // Progress bar color (state-aware)
            progressBar: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: this._sliderStyle?.gauge?.progress_bar?.color,
                fallback: 'theme:components.slider.gauge.progress_bar.color.default'
            }) ?? '')),
            // Range frame and borders
            rangeBorder: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: this._sliderStyle?.range?.border?.color,
                fallback: 'theme:components.slider.range.border.color'
            }) ?? '')),
            rangeFrame: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: this._sliderStyle?.range?.frame?.color,
                fallback: ''
            }) ?? '')) || this._resolveStateBorderColor(borderConfig?.top?.color),
            // Solid bar (defaults to same as top border)
            solidBar: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: this._sliderStyle?.solid_bar?.color,
                fallback: ''
            }) ?? '')) || this._resolveStateBorderColor(borderConfig?.top?.color),
            // Animation indicator
            animationIndicator: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: this._sliderStyle?.animation?.indicator?.color,
                fallback: 'theme:components.slider.animation.indicator.color'
            }) ?? '')),
            // Shaped component: track background (the "empty" portion inside the shape)
            trackBackground: this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: this._sliderStyle?.shaped?.track?.background ?? this._sliderStyle?.track?.background,
                fallback: 'var(--lcards-gray-dark, #12121c)'
            }) ?? ''))
        };

        lcardsLog.debug('[LCARdSSlider] Resolved colors using card logic:', colors);

        // Step 3: Build full render context
        const entity = this._entity;
        const context = {
            width,
            height,
            zones,  // Pass adjusted zones to component renderer
            colors,
            config: this.config,
            style: this._sliderStyle,
            state: {
                value: this._sliderValue,
                entity: entity,
                min: this._controlConfig.min,
                max: this._controlConfig.max,
                domain: this._domain
            },
            inverted: this._invertFill,  // Pass inverted flag for proper rendering
            hass: this.hass
        };

        // Step 4: Generate shell SVG with full context
        const shellSvg = this._componentRenderer(context);

        // Step 5: Generate content for zones
        const trackZone = zones.track;
        const progressZone = zones.progress;  // Check if component has separate progress zone
        const rangeZone = zones.range;  // Check if component has separate range zone
        const orientation = this._sliderStyle?.track?.orientation || 'vertical';

        let trackContent = '';
        // Shaped component always uses shaped fill mode — ignore this._mode for it.
        const effectiveMode = (componentName === 'shaped' || componentName === 'ring') ? componentName : this._mode;
        if (effectiveMode === 'pills') {
            trackContent = this._generatePillsContent(trackZone, orientation);
        } else if (effectiveMode === 'gauge') {
            // skipProgressBar=true when component has a separate progress zone
            // skipRanges=true ALWAYS — band ranges are injected separately into #range-zone below
            // so they sit under the progress bar and indicators in the SVG paint order
            trackContent = this._generateGaugeContent(trackZone, orientation, !!progressZone, true);
        } else if (effectiveMode === 'shaped') {
            trackContent = this._generateShapedContent(trackZone, orientation);
        } else if (effectiveMode === 'ring') {
            trackContent = this._generateRingContent(zones._ring);
        }

        // Step 6: Inject content into shell using shadow DOM queries
        // Parse shell to DOM temporarily
        const parser = new DOMParser();
        const doc = parser.parseFromString(shellSvg, 'image/svg+xml');
        const shellElement = doc.documentElement;

        // Inject track content
        const trackZoneElement = shellElement.querySelector('#track-zone');
        if (trackZoneElement && trackContent) {
            // trusted-markup: generated track markup, written on a detached document
            trackZoneElement.innerHTML = trackContent;
        }

        // Append gauge value-marker indicators into the track zone (on top of ticks).
        // Markers are rendered here — not in the progress zone — so they always land
        // on the tick/gauge area regardless of component layout (default vs picard etc.)
        if (effectiveMode === 'gauge' && trackZoneElement && trackZone) {
            const markerSvg = this._generateGaugeMarkers(trackZone, orientation);
            if (markerSvg) {
                // trusted-markup: generated marker markup, written on a detached document
                trackZoneElement.innerHTML += markerSvg;
            }
        }

        // Inject progress bar into the appropriate zone.
        //
        // z-order is controlled by two named zone elements in the component SVG:
        //   #progress-zone-bg  — declared BEFORE #track-zone  → renders behind gauge ticks
        //   #progress-zone     — declared AFTER  #track-zone  → renders in front of gauge ticks
        //
        // The target is selected by config: style.gauge.progress_bar.layer
        //   'background' (default) → prefer #progress-zone-bg
        //   'foreground'           → prefer #progress-zone
        //
        // Fallback: if the requested zone doesn't exist in the component's SVG, try the other.
        // This means picard (which only declares #progress-zone) works correctly regardless of
        // what layer the user configures — it simply uses the one zone it has.
        if (progressZone && this._mode === 'gauge') {
            const progressBarContent = this._generateProgressBar(progressZone, orientation);

            if (progressBarContent) {
                const layer = this._sliderStyle?.gauge?.progress_bar?.layer ?? 'background';
                const preferredId = layer === 'foreground' ? '#progress-zone' : '#progress-zone-bg';
                const fallbackId  = layer === 'foreground' ? '#progress-zone-bg' : '#progress-zone';
                const targetElement =
                    shellElement.querySelector(preferredId) ||
                    shellElement.querySelector(fallbackId);

                if (targetElement) {
                    // trusted-markup: generated progress markup, written on a detached document
                    targetElement.innerHTML = progressBarContent;
                }
            }
        }

        // Inject gauge band ranges into #range-zone (bottom-most layer, always below ticks /
        // progress bar / indicators).  Done for any component that declares a #range-zone —
        // both 'default' and 'picard' have one; unknown/future components get it too if they
        // declare the zone.  skipRanges=true was passed to _generateGaugeContent() above so
        // ranges are never also rendered inside the track-zone SVG.
        // Picard's range column is its own strip beside the track, so its bands
        // are drawn there in every mode (pills recolour the track only).
        const ownRangeColumn = (this.config.component || this._sliderStyle?.component) === 'picard';
        if ((effectiveMode === 'gauge' || ownRangeColumn) && rangeZone) {
            const rangeZoneEl = shellElement.querySelector('#range-zone');
            if (rangeZoneEl) {
                // trusted-markup: generated gauge band markup, written on a detached document
                rangeZoneEl.innerHTML = this._generateGaugeBandRanges(rangeZone.width, rangeZone.height, ownRangeColumn);
            }
        }

        // Inject borders if configured (not around a ring: it has no edges to frame)
        if (effectiveMode !== 'ring') this._injectBordersToElement(shellElement, width, height);

        // Inject text fields if configured
        this._injectTextFieldsToElement(shellElement, width, height);

        // Debug zone overlay — appended after text so it renders on top
        this._injectZoneDebugOverlay(shellElement);

        // Apply corner clip-path for rounded card corners (must be last — clips everything)
        this._applyCornerClip(shellElement, width, height);

        // Step 7: Serialize back to string
        const serializer = new XMLSerializer();
        const finalSvg = serializer.serializeToString(shellElement);

        // Step 8: Render input overlay using control zone
        // For shaped mode, use the raw _shaped bounds (never touched by Step 1.5 inset)
        // so the overlay aligns exactly with the visible body.
        const controlZone = (effectiveMode === 'shaped' && zones._shaped) ? zones._shaped : zones.control;
        const isVertical = orientation === 'vertical';

        // Cache for the imperative per-drag-frame badge position updater — see
        // _updateDragBadgePosition(). Percent-to-pixel math there reuses this exact
        // box because _calculateValuePercent() is already computed against the same
        // DISPLAY range that controlZone's pixel width/height spans. isPicard drives
        // the vertical anchor side (left for picard's decorative shell, right for
        // every other vertical component) — see _renderDragBadge() for the matching
        // CSS placement class.
        const isPicard = (this.config.component || this._sliderStyle?.component || 'default') === 'picard';
        this._dragBadgeZone = { x: controlZone.x, y: controlZone.y, width: controlZone.width, height: controlZone.height, isVertical, isPicard };

        // Map control range into display-range pixel space so the overlay/input
        // spans only the fraction of the track that the control range covers.
        // This keeps the thumb and the progress bar fill in exact alignment even
        // when the display range extends beyond the control range.
        const { min: ctrlMin, max: ctrlMax } = this._controlConfig;
        const dispMin = this._displayConfig.min;
        const dispMax = this._displayConfig.max;
        const dispRange = dispMax - dispMin;
        const ctrlStartFrac = dispRange > 0 ? Math.max(0, Math.min(1, (ctrlMin - dispMin) / dispRange)) : 0;
        const ctrlEndFrac   = dispRange > 0 ? Math.max(0, Math.min(1, (ctrlMax - dispMin) / dispRange)) : 1;

        // Ring: a pointer/keyboard overlay over the ring box (angle to value).
        if (effectiveMode === 'ring') {
            this._ringLayout = zones._ring;
            this._dragBadgeZone = { ...this._dragBadgeZone, isRing: true };
            return this._renderRingOverlay(finalSvg, containerStyle);
        }
        this._ringLayout = null;

        // Both orientations: a role="slider" element over the track, on Pointer Events
        // (_handleTrackPointerDown()) with the keyboard handler
        if (isVertical) {
            // Vertical: y=0 is top = visual max; y=zoneHeight is bottom = visual min.
            // Overlay top aligns with ctrlMax, overlay bottom aligns with ctrlMin.
            const overlayTop    = controlZone.y + (1 - ctrlEndFrac)   * controlZone.height;
            const overlayHeight = (ctrlEndFrac - ctrlStartFrac) * controlZone.height;
            // The hit area is at least 44 px wide (a finger), centred on the track and kept
            // inside the card: a Picard track is a 10 px bar, too thin to touch on a tablet
            // (2026-11-19, the Live Demo usability test). Only the drag area grows; the
            // value comes from the pointer's height alone.
            const cardWidth = Number(this._containerSize?.width) || (controlZone.x + controlZone.width);
            const hitWidth = Math.min(Math.max(controlZone.width, 44), cardWidth);
            const hitLeft = Math.max(0, Math.min(cardWidth - hitWidth, controlZone.x - (hitWidth - controlZone.width) / 2));
            return html`
                <div class="slider-container" style="${containerStyle}">
                    ${morphMarkup(/* trusted-markup: generated slider SVG; text escaped, user SVG through sanitizeSvg() */ finalSvg, this._morphOptions)}
                    ${!this._controlConfig.locked ? html`
                        <div
                            class="slider-input-overlay vertical-slider-overlay"
                            role="slider"
                            tabindex="0"
                            aria-orientation="vertical"
                            aria-label="${this.config?.name || this._entity?.attributes?.friendly_name || this.config?.entity || 'Slider'}"
                            aria-valuemin="${ctrlMin}"
                            aria-valuemax="${ctrlMax}"
                            aria-valuenow="${this._toEntityValue(this._sliderValue)}"
                            aria-valuetext="${this._options?.length ? optionLabel(this._options, Math.round(this._sliderValue)) : nothing}"
                            @pointerdown="${this._handleTrackPointerDown}"
                            @pointermove="${this._handleTrackPointerMove}"
                            @pointerup="${this._handleTrackPointerUp}"
                            @pointercancel="${this._handleTrackPointerCancel}"
                            @keydown="${this._handleTrackKeyDown}"
                            data-drag="${this._controlConfig.drag}"
                            style="
                                left: ${hitLeft}px;
                                top: ${overlayTop}px;
                                width: ${hitWidth}px;
                                height: ${overlayHeight}px;
                            "
                        >${this._renderHandleHit()}</div>
                    ` : ''}
                    ${!this._controlConfig.locked ? this._renderDragBadge() : ''}
                </div>
            `;
        }

        // Horizontal: the overlay covers the control-range footprint of the track within
        // the display range, at least 44 px tall (a finger) and kept inside the card.
        const inputLeft  = controlZone.x + ctrlStartFrac * controlZone.width;
        const inputWidth = (ctrlEndFrac - ctrlStartFrac) * controlZone.width;
        const cardHeight = Number(this._containerSize?.height) || (controlZone.y + controlZone.height);
        const hitHeight = Math.min(Math.max(controlZone.height, 44), cardHeight);
        const hitTop = Math.max(0, Math.min(cardHeight - hitHeight, controlZone.y - (hitHeight - controlZone.height) / 2));

        return html`
            <div class="slider-container" style="${containerStyle}">
                ${morphMarkup(/* trusted-markup: generated slider SVG; text escaped, user SVG through sanitizeSvg() */ finalSvg, this._morphOptions)}
                ${!this._controlConfig.locked ? html`
                    <div
                        class="slider-input-overlay horizontal-slider-overlay"
                        role="slider"
                        tabindex="0"
                        aria-orientation="horizontal"
                        aria-label="${this.config?.name || this._entity?.attributes?.friendly_name || this.config?.entity || 'Slider'}"
                        aria-valuemin="${ctrlMin}"
                        aria-valuemax="${ctrlMax}"
                        aria-valuenow="${this._toEntityValue(this._sliderValue)}"
                            aria-valuetext="${this._options?.length ? optionLabel(this._options, Math.round(this._sliderValue)) : nothing}"
                        @pointerdown="${this._handleTrackPointerDown}"
                        @pointermove="${this._handleTrackPointerMove}"
                        @pointerup="${this._handleTrackPointerUp}"
                        @pointercancel="${this._handleTrackPointerCancel}"
                        @keydown="${this._handleTrackKeyDown}"
                        data-drag="${this._controlConfig.drag}"
                        style="
                            left: ${inputLeft}px;
                            top: ${hitTop}px;
                            width: ${inputWidth}px;
                            height: ${hitHeight}px;
                        "
                    >${this._renderHandleHit()}</div>
                ` : ''}
                ${!this._controlConfig.locked ? this._renderDragBadge() : ''}
            </div>
        `;
    }

    /**
     * Generate pills content for render function architecture
     * @param {Object} zoneSpec - Zone specification from calculateZones()
     * @param {string} orientation - 'horizontal' or 'vertical'
     * @returns {string} SVG content for pills
     * @private
     */
    _generatePillsContent(zoneSpec, orientation) {
        const trackConfig = this._sliderStyle?.track?.segments;
        const trackBounds = {
            x: 0,  // Content uses zone-local coordinates (zone positioned by transform)
            y: 0,
            width: zoneSpec.width,
            height: zoneSpec.height
        };

        lcardsLog.debug('[LCARdSSlider] _generatePillsContent()', { trackBounds, trackConfig, orientation });

        // Use existing _generatePillsSVG but at zone dimensions
        return this._generatePillsSVG(trackBounds, trackConfig, orientation);
    }

    /**
     * Generate gauge content for render function architecture
     * @param {Object} zoneSpec - Zone specification from calculateZones()
     * @param {string} orientation - 'horizontal' or 'vertical'
     * @param {boolean} skipProgressBar - If true, don't render progress bar (for separate progress zones)
     * @returns {string} SVG content for gauge
     * @private
     */
    _generateGaugeContent(zoneSpec, orientation, skipProgressBar = false, skipRanges = false) {
        lcardsLog.debug('[LCARdSSlider] _generateGaugeContent()', { zoneSpec, orientation, skipProgressBar, skipRanges });

        // Use existing _generateGaugeSVG - pass skip flags
        return this._generateGaugeSVG(zoneSpec.width, zoneSpec.height, skipProgressBar, skipRanges);
    }

    /**
     * Generate SVG band-range background rects for injection into #range-zone.
     * Only processes band ranges (those with min/max keys); marker ranges are rendered
     * as indicator shapes in the progress zone instead.
     * @param {number} zoneWidth - Width of the range zone
     * @param {number} zoneHeight - Height of the range zone
     * @returns {string} SVG markup (rect elements)
     * @private
     */
    _generateGaugeBandRanges(zoneWidth, zoneHeight, separated = false) {
        const ranges = this._sliderStyle?.ranges || [];
        const orientation = this._sliderStyle?.track?.orientation || 'horizontal';
        const isVertical = orientation === 'vertical';
        const min = this._displayConfig.min;
        const max = this._displayConfig.max;
        const displayRange = max - min;
        if (displayRange <= 0) return '';

        let svg = '';
        // Lanes: a band with `lane` takes one of as many rows across the zone as the highest lane used
        // (slider-timeline.js); a band without one fills it
        const lanes = bandLanes(ranges);
        ranges.forEach((rangeConfig, idx) => {
            if ('value' in rangeConfig) return; // Skip markers
            const bounds = this._resolvedRangeBounds?.[idx];
            // (a bound that is a template with no result yet, a console key without a value, is no bound)
            const bound = (/** @type {any} */ resolved, /** @type {any} */ raw) => resolved ?? (typeof raw === 'number' ? raw : null);
            const rangeMin = bound(bounds?.min, rangeConfig.min);
            const rangeMax = bound(bounds?.max, rangeConfig.max);
            if (rangeMin === null || rangeMin === undefined || rangeMax === null || rangeMax === undefined) return;
            if (!Number.isFinite(Number(rangeMin)) || !Number.isFinite(Number(rangeMax))) return;
            const across = bandAcross(rangeConfig.lane, lanes);
            const laneGap = across.lane > 1 ? 1 : 0;
            const laneMark = across.lane ? ` data-lane="${across.lane}"` : '';
            const rangeColor = this._resolveRangeColor(rangeConfig.color);
            const rangeOpacity = rangeConfig.opacity ?? 0.3;
            // with invert_fill the track runs the other way, as the fill and markers do (#411)
            const lo = this._invertFill ? 1 - (rangeMax - min) / displayRange : (rangeMin - min) / displayRange;
            const hi = this._invertFill ? 1 - (rangeMin - min) / displayRange : (rangeMax - min) / displayRange;
            const startPercent = Math.max(0, lo);
            const endPercent   = Math.min(1, hi);

            if (isVertical && separated) {
                // Picard: each band in a ] frame of style.range.border.color, a
                // gap wide, so neighbouring bands are split by a line
                const gap = Math.max(0, Number(this._sliderStyle?.range?.border?.gap ?? 2));
                const border = this._resolveColorValue(String(this._resolveStateValue({
                    actualState: this._entity?.state,
                    classifiedState: this._classifyEntityState(),
                    colorConfig: this._sliderStyle?.range?.border?.color,
                    fallback: 'theme:components.slider.range.border.color'
                }) ?? ''));
                const yStart = zoneHeight * (1 - endPercent);
                const yEnd   = zoneHeight * (1 - startPercent);
                const h = Math.max(0, yEnd - yStart - gap);
                svg += `<rect class="range-border" x="0" y="${yStart}" width="${zoneWidth}" height="${yEnd - yStart}" fill="${border}" />`;
                svg += `<rect class="range-bg" x="0" y="${yStart + gap / 2}" width="${Math.max(0, zoneWidth - gap)}" height="${h}" fill="${rangeColor}" opacity="${rangeOpacity}" />`;
            } else if (isVertical) {
                const yStart = zoneHeight * (1 - endPercent);
                const yEnd   = zoneHeight * (1 - startPercent);
                // (an upright track: the first lane is at the left)
                svg += `<rect class="range-bg"${laneMark} x="${zoneWidth * across.from + laneGap}" y="${yStart}" width="${Math.max(0, zoneWidth * (across.to - across.from) - laneGap)}" height="${yEnd - yStart}" fill="${rangeColor}" opacity="${rangeOpacity}" />`;
            } else {
                const xStart = zoneWidth * startPercent;
                const xEnd   = zoneWidth * endPercent;
                if (!(xEnd > xStart)) return;
                // (a level track: the first lane is at the top; with style.gauge.lanes.height the lanes
                // are thin rows under the marks, and a band's label is its lane's name)
                const gauge = this._sliderStyle?.gauge;
                const row = laneBox(rangeConfig.lane, lanes, zoneHeight, gauge?.lanes,
                    Math.max(Number(gauge?.scale?.tick_marks?.minor?.height) || 10, Number(gauge?.progress_bar?.height) || 12) + 4);
                const fill = this._bandFill(rangeConfig, idx, rangeColor);
                svg += `${fill.defs}<rect class="range-bg"${laneMark}${fill.mark} x="${xStart}" y="${row.from}" width="${xEnd - xStart}" height="${row.size}" fill="${fill.fill}"${fill.stroke} opacity="${rangeOpacity}" />`;
                svg += this._bandBorder(rangeConfig, xStart, row.from, xEnd - xStart, row.size);
                svg += this._laneName(rangeConfig, row, xStart, xEnd);
            }
        });
        return svg;
    }

    /**
     * Generate shaped fill content for the shaped component.
     *
     * Emits raw `<rect>` elements only — the component's `<clipPath>` enforces
     * the shape boundary, so no rounding is applied here.
     *
     * Render order (bottom → top):
     *   1. Optional range bands (rendered under the value fill)
     *   2. Solid value fill rect (grows from one end based on progress)
     *
     * Fill direction matches the broader slider convention:
     *   - invert_fill: false → fill rises from bottom (vertical) / left (horizontal)
     *   - invert_fill: true  → fill falls from top  (vertical) / right (horizontal)
     *
     * @param {Object} zoneSpec   - Track zone spec from calculateZones()
     * @param {string} orientation - 'horizontal' | 'vertical'
     * @returns {string} SVG content injected into the track zone
     * @private
     */
    _generateShapedContent(zoneSpec, orientation) {
        const isVertical = orientation === 'vertical';
        // Use absolute SVG coordinates — track-zone group has translate(0,0),
        // so all rects must be positioned using zone's x/y directly.
        const x = zoneSpec.x;
        const y = zoneSpec.y;
        const w = zoneSpec.width;
        const h = zoneSpec.height;

        // Fill colour: shaped-specific override (state-aware) → gauge active colour → default
        const fillColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: this._sliderStyle?.shaped?.fill?.color,
            fallback: this._sliderStyle?.gauge?.fill?.color?.active ?? 'theme:components.slider.shaped.fill.color'
        }) ?? ''));

        // targetEnabled=false when value_tween.targets.track is off — see
        // _effectiveSliderValue() — so a disabled track target snaps immediately.
        const progress = this._calculateValuePercent(undefined, this.config?.value_tween?.targets?.track !== false);

        let svg = '';

        // Range bands layered under the value fill
        const ranges = this._sliderStyle?.ranges || [];
        if (ranges.length > 0) {
            svg += this._generateShapedRangeBands(zoneSpec, orientation, ranges);
        }

        // Value fill rect (absolute SVG coords)
        if (isVertical) {
            const fillH = h * progress;
            const fillY = this._invertFill ? y : y + h - fillH;
            const fillTag =
                `data-lcards-role="progress-fill" data-fill-axis="v" data-fill-size-scale="${h}" ` +
                `data-fill-pos-base="${this._invertFill ? y : y + h}" data-fill-pos-scale="${this._invertFill ? 0 : -h}" ` +
                `data-fill-fixed-pos="${x}" data-fill-fixed-size="${w}"`;
            svg += `<rect ${fillTag} x="${x}" y="${fillY}" width="${w}" height="${fillH}" fill="${fillColor}" />`;
        } else {
            const fillW = w * progress;
            const fillX = this._invertFill ? x + w - fillW : x;
            const fillTag =
                `data-lcards-role="progress-fill" data-fill-axis="h" data-fill-size-scale="${w}" ` +
                `data-fill-pos-base="${this._invertFill ? x + w : x}" data-fill-pos-scale="${this._invertFill ? -w : 0}" ` +
                `data-fill-fixed-pos="${y}" data-fill-fixed-size="${h}"`;
            svg += `<rect ${fillTag} x="${fillX}" y="${y}" width="${fillW}" height="${h}" fill="${fillColor}" />`;
        }

        lcardsLog.debug('[LCARdSSlider] _generateShapedContent()', { zoneSpec, x, y, w, h, orientation, progress, fillColor });

        return svg;
    }

    /**
     * Generate range band rectangles for shaped fill mode.
     *
     * Bands are full-opacity background blocks rendered under the value fill.
     * Band positions are mirrored when `_invertFill` is set so they always align
     * with the fill direction (0% at the fill origin end).
     *
     * @param {Object} zoneSpec   - Track zone spec (zone-local coordinates)
     * @param {string} orientation - 'horizontal' | 'vertical'
     * @param {Array}  ranges      - Array of range objects {min, max, color, opacity}
     * @returns {string} SVG `<rect>` elements for the range bands
     * @private
     */
    _generateShapedRangeBands(zoneSpec, orientation, ranges) {
        const isVertical = orientation === 'vertical';
        // Absolute SVG coordinates — matches track-zone translate(0,0)
        const x = zoneSpec.x;
        const y = zoneSpec.y;
        const w = zoneSpec.width;
        const h = zoneSpec.height;

        const displayMin   = this._displayConfig.min;
        const displayMax   = this._displayConfig.max;
        const displayRange = displayMax - displayMin;

        if (displayRange <= 0) return '';

        let svg = '';

        ranges.forEach((range, idx) => {
            const bounds = this._resolvedRangeBounds?.[idx];
            const rangeMin = bounds?.min ?? (range.min ?? displayMin);
            const rangeMax = bounds?.max ?? (range.max ?? displayMax);
            // Resolve through full pipeline; state-aware object syntax ({ active, inactive, … }) also supported
            const color    = this._resolveRangeColor(range.color, '#888888');
            const opacity  = range.opacity ?? 1;

            const startPct = Math.max(0, (rangeMin - displayMin) / displayRange);
            const endPct   = Math.min(1, (rangeMax - displayMin) / displayRange);
            const sizePct  = endPct - startPct;

            if (sizePct <= 0) return;

            if (isVertical) {
                const bandH = h * sizePct;
                if (this._invertFill) {
                    // Fill from top → range 0% is at top
                    const bandY = y + h * startPct;
                    svg += `<rect x="${x}" y="${bandY}" width="${w}" height="${bandH}" fill="${color}" opacity="${opacity}" />`;
                } else {
                    // Fill from bottom → range 0% is at bottom
                    const bandY = y + h * (1 - endPct);
                    svg += `<rect x="${x}" y="${bandY}" width="${w}" height="${bandH}" fill="${color}" opacity="${opacity}" />`;
                }
            } else {
                const bandW = w * sizePct;
                if (this._invertFill) {
                    // Fill from right → range 0% is at right
                    const bandX = x + w * (1 - endPct);
                    svg += `<rect x="${bandX}" y="${y}" width="${bandW}" height="${h}" fill="${color}" opacity="${opacity}" />`;
                } else {
                    // Fill from left → range 0% is at left
                    const bandX = x + w * startPct;
                    svg += `<rect x="${bandX}" y="${y}" width="${bandW}" height="${h}" fill="${color}" opacity="${opacity}" />`;
                }
            }
        });

        return svg;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Ring gauge (component: ring)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Angle (deg) of a display-range fraction on the ring, honouring invert_fill
     * (the fill then grows from the end angle back towards the start).
     * @param {number} p - 0..1 of the display range
     * @param {{start:number, sweep:number}} ring
     * @returns {number}
     * @private
     */
    _ringAngle(p, ring) {
        return fractionToAngle(this._invertFill ? 1 - p : p, ring.start, ring.sweep);
    }

    /**
     * Ring track content: the track arc, band ranges as arcs, the value arc, the
     * scale (ticks and labels outside the ring) and value markers with their
     * labels. Absolute SVG coordinates (the track zone has translate(0,0)).
     *
     * The value arc is a stroked path with pathLength=1, so the value is just its
     * stroke-dasharray: _applyRingFill() updates it in place on drag and during
     * value tweens without a re-render.
     *
     * @param {import('./slider-ring-geometry.js').RingLayout} ring
     * @returns {string} SVG markup
     * @private
     */
    _generateRingContent(ring) {
        if (!ring) return '';
        const ringStyle = this._sliderStyle?.ring || {};
        const { cx, cy, rMid, stroke, start, sweep } = ring;
        const end = start + sweep;
        const cap = ringStyle.cap === 'flat' ? 'butt' : 'round';

        const trackColor = this._resolveRingColor(ringStyle.track?.color, 'theme:components.slider.ring.track.color');
        const fillColor = this._resolveRingColor(ringStyle.fill?.color, 'theme:components.slider.ring.fill.color');

        let svg = `<path data-lcards-role="ring-track" d="${arcPath(cx, cy, rMid, start, end)}" fill="none" stroke="${trackColor}" stroke-width="${stroke}" stroke-linecap="${cap}" />`;

        // Band ranges: arcs over the track, under the value arc. Flat ends, so
        // neighbouring ranges meet cleanly.
        const displayMin = this._displayConfig.min;
        const displayMax = this._displayConfig.max;
        const displayRange = displayMax - displayMin;
        if (displayRange > 0) {
            (this._sliderStyle?.ranges || []).forEach((/** @type {any} */ range, /** @type {number} */ idx) => {
                if ('value' in range) return;
                const bounds = this._resolvedRangeBounds?.[idx];
                const lo = Math.max(0, ((bounds?.min ?? range.min ?? displayMin) - displayMin) / displayRange);
                const hi = Math.min(1, ((bounds?.max ?? range.max ?? displayMax) - displayMin) / displayRange);
                if (hi <= lo) return;
                const a0 = this._ringAngle(lo, ring);
                const a1 = this._ringAngle(hi, ring);
                const color = this._resolveRangeColor(range.color, '#888888');
                svg += `<path data-lcards-role="ring-range" d="${arcPath(cx, cy, rMid, Math.min(a0, a1), Math.max(a0, a1))}" fill="none" stroke="${color}" stroke-width="${stroke}" opacity="${range.opacity ?? 1}" />`;
            });
        }

        // Value arc, drawn from the fill origin (the end angle when inverted).
        const percent = this._calculateValuePercent(undefined, this.config?.value_tween?.targets?.track !== false);
        const fillD = this._invertFill ? arcPath(cx, cy, rMid, end, start) : arcPath(cx, cy, rMid, start, end);
        svg += `<path data-lcards-role="progress-fill" data-fill-axis="arc" d="${fillD}" pathLength="1" fill="none" stroke="${fillColor}" stroke-width="${stroke}" stroke-linecap="${cap}" ${this._ringFillAttrs(percent)} />`;

        svg += this._generateRingScale(ring);
        svg += this._generateRingMarkers(ring);
        return svg;
    }

    /**
     * State-aware colour for ring parts (concrete, for SVG attributes).
     * @param {any} colorConfig
     * @param {string} fallback
     * @returns {string}
     * @private
     */
    _resolveRingColor(colorConfig, fallback) {
        return this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig,
            fallback
        }) ?? ''));
    }

    /**
     * style.ring.scale resolved: the same shape as style.gauge.scale. A tick
     * level (or the labels) shows when its block is set and not `enabled: false`.
     * @returns {{major: any, minor: any, labels: any}}
     * @private
     */
    _ringScaleConfig() {
        const scale = this._sliderStyle?.ring?.scale || {};
        /** @param {any} t @param {number} interval @param {number} len @param {number} width @param {string} color */
        const level = (t, interval, len, width, color) => (t && t.enabled !== false) ? {
            interval: t.interval || interval,
            length: t.height ?? len,
            width: t.width ?? width,
            color: t.color,
            fallback: color
        } : null;
        const major = level(scale.tick_marks?.major, 10, 8, 2, 'theme:components.slider.gauge.tick.major.color.default');
        const minor = level(scale.tick_marks?.minor, 2, 4, 1, 'theme:components.slider.gauge.tick.minor.color.default');
        // Fitted to the range by count (the ring's size depends on its labels, so its
        // arc length isn't known here): at most 60 major and 240 minor ticks.
        const fit = fitTickIntervals(this._displayConfig.max - this._displayConfig.min,
            scale.tick_marks?.major?.interval || 10, scale.tick_marks?.minor?.interval || 2, 60, 240);
        // a list of values: one major tick per option and nothing in between
        const listed = this._options?.length > 0;
        if (major) major.interval = listed ? 1 : fit.major;
        if (minor) minor.interval = fit.minor;
        const lc = scale.labels;
        const labels = (lc && lc.enabled !== false) ? {
            interval: listed ? 1 : fit.major,
            unit: lc.show_unit !== false ? (lc.unit ?? this._displayConfig.unit ?? '') : '',
            asDays: lc.format === 'hours_from_now',
            fontSize: lc.font_size ?? 12,
            padding: lc.padding ?? 3,
            color: lc.color
        } : null;
        return { major, minor: listed ? null : minor, labels };
    }

    /**
     * Scale label texts at the label interval (shared by drawing and padding).
     * @returns {{value:number, text:string}[]}
     * @private
     */
    _ringScaleLabels() {
        const { labels } = this._ringScaleConfig();
        if (!labels) return [];
        return scaleValues(this._displayConfig.min, this._displayConfig.max, labels.interval)
            .map(v => ({ value: v, text: this._options?.length ? optionLabel(this._options, v) : labels.asDays ? hoursFromNowLabel(Number(this._toEntityValue(v))) : `${this._toEntityValue(v)}${labels.unit}` }));
    }

    /**
     * Fraction of the display range for a value, or null when off the scale.
     * The end of a full ring is skipped (it would sit on top of the start).
     * @param {number} v
     * @param {{sweep:number}} ring
     * @returns {number|null}
     * @private
     */
    _ringScaleFraction(v, ring) {
        const dMin = this._displayConfig.min;
        const dRange = this._displayConfig.max - dMin;
        if (!(dRange > 0)) return null;
        const p = (v - dMin) / dRange;
        if (p < -1e-9 || p > 1 + 1e-9) return null;
        if (ring.sweep >= 360 && p > 1 - 1e-9) return null;
        return Math.max(0, Math.min(1, p));
    }

    /**
     * How far the scale (ticks, then labels) reaches past the ring's outer
     * edge, in px; 0 without a scale. Marker labels go beyond it.
     * @returns {number}
     * @private
     */
    _ringScaleExtent() {
        const { major, minor, labels } = this._ringScaleConfig();
        const tickExt = Math.max(major?.length ?? 0, minor?.length ?? 0);
        let ext = tickExt > 0 ? TICK_GAP + tickExt : 0;
        if (labels) {
            const widest = Math.max(0, ...this._ringScaleLabels().map(l => estimateTextWidth(l.text, labels.fontSize)));
            ext = TICK_GAP + tickExt + labels.padding + Math.max(widest, labels.fontSize);
        }
        return ext;
    }

    /**
     * Scale ticks and labels outside the ring (style.ring.scale).
     * @param {import('./slider-ring-geometry.js').RingLayout} ring
     * @returns {string}
     * @private
     */
    _generateRingScale(ring) {
        const { major, minor, labels } = this._ringScaleConfig();
        const { cx, cy, rOuter } = ring;
        const dMin = this._displayConfig.min;
        const dMax = this._displayConfig.max;
        const r0 = rOuter + TICK_GAP;
        let svg = '';

        /** @param {any} lvl @param {number[]} values */
        const ticks = (lvl, values) => {
            if (!lvl) return '';
            let out = `<g data-lcards-role="ring-ticks" stroke="${this._resolveRingColor(lvl.color, lvl.fallback)}" stroke-width="${lvl.width}">`;
            for (const v of values) {
                const p = this._ringScaleFraction(v, ring);
                if (p === null) continue;
                out += `<line x1="${cx}" y1="${cy - r0}" x2="${cx}" y2="${cy - r0 - lvl.length}" transform="rotate(${this._ringAngle(p, ring)} ${cx} ${cy})" />`;
            }
            return out + '</g>';
        };
        if (major) svg += ticks(major, scaleValues(dMin, dMax, major.interval));
        if (minor) svg += ticks(minor, scaleValues(dMin, dMax, minor.interval, major?.interval));

        if (labels) {
            const color = this._resolveRingColor(labels.color, 'theme:components.slider.gauge.label.color.default');
            const tickExt = Math.max(major?.length ?? 0, minor?.length ?? 0);
            const rl = r0 + tickExt + labels.padding;
            svg += `<g data-lcards-role="ring-scale-labels" fill="${color}" font-size="${labels.fontSize}px" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif" text-anchor="middle" dominant-baseline="central">`;
            for (const { value, text } of this._ringScaleLabels()) {
                const p = this._ringScaleFraction(value, ring);
                if (p === null) continue;
                const pos = labelCentre(cx, cy, rl, this._ringAngle(p, ring), estimateTextWidth(text, labels.fontSize), labels.fontSize);
                svg += `<text x="${pos.x}" y="${pos.y}">${escapeHtml(text)}</text>`;
            }
            svg += '</g>';
        }
        return svg;
    }

    /**
     * Value markers (ranges with a `value` key) resolved for the ring: shape,
     * size, alignment, radial offset, colours and the label text.
     * @param {number} stroke - Band thickness
     * @returns {any[]}
     * @private
     */
    _ringMarkerSpecs(stroke) {
        const markersTargetEnabled = this.config?.value_tween?.targets?.markers !== false;
        return (this._sliderStyle?.ranges || [])
            .map((/** @type {any} */ range, /** @type {number} */ index) => ({ range, index, value: this._effectiveMarkerValue(index, markersTargetEnabled) }))
            .filter((/** @type {any} */ m) => 'value' in m.range && m.value != null)
            .map((/** @type {any} */ m) => {
                const ind = m.range.indicator || {};
                const type = ['line', 'triangle', 'round'].includes(ind.type) ? ind.type : 'line';
                const size = ringMarkerSize(type, stroke);
                const rawText = m.range.label?.text;
                const labelText = rawText ? String(this._resolveTemplateValue(rawText) ?? rawText) : '';
                return {
                    ...m,
                    type,
                    align: ['start', 'center', 'end'].includes(ind.align) ? ind.align : RING_MARKER_ALIGN[type],
                    width: ind.size?.width ?? size.width,
                    height: type === 'round' ? (ind.size?.width ?? size.width) : (ind.size?.height ?? size.height),
                    offset: ind.offset?.y ?? 0,
                    // Same rule as gauge markers: a border only with border.enabled: true.
                    border: ind.border?.enabled === true ? ind.border : null,
                    labelText,
                    labelFontSize: m.range.label?.font_size ?? 12
                };
            });
    }

    /**
     * Value markers on the ring: a radial line (default), a triangle pointing at
     * the band or a dot, drawn at the top and rotated into place, with angle
     * coefficients so value tweens move them in place. Labels sit outside the
     * marker, upright, and follow it the same way.
     * @param {import('./slider-ring-geometry.js').RingLayout} ring
     * @returns {string}
     * @private
     */
    _generateRingMarkers(ring) {
        const markers = this._ringMarkerSpecs(ring.stroke);
        if (markers.length === 0) return '';

        const { cx, cy, start, sweep } = ring;
        const base = this._invertFill ? start + sweep : start;
        const scale = this._invertFill ? -sweep : sweep;
        const scaleExt = this._ringScaleExtent();
        let shapes = '';
        let labels = '';
        for (const m of markers) {
            const color = this._resolveRingColor(
                m.range.indicator?.color ?? m.range.color ?? this._sliderStyle?.gauge?.marker_indicator?.color,
                'theme:components.slider.indicator.color'
            );
            const p = this._calculateValuePercent(m.value);
            const angle = base + scale * p;
            const span = markerRadialSpan(m.type, m.align, ring, m.height, m.offset);
            const borderAttrs = m.border
                ? `stroke="${this._resolveRingColor(m.border.color, 'theme:components.slider.indicator.border.color')}" stroke-width="${m.border.width ?? 1}"`
                : '';
            let shape;
            if (m.type === 'triangle') {
                const back = span.tip === span.r0 ? span.r1 : span.r0;
                shape = `<polygon points="${cx},${cy - span.tip} ${cx - m.width / 2},${cy - back} ${cx + m.width / 2},${cy - back}" fill="${color}" ${borderAttrs} />`;
            } else if (m.type === 'round') {
                shape = `<circle cx="${cx}" cy="${cy - (span.r0 + span.r1) / 2}" r="${m.width / 2}" fill="${color}" ${borderAttrs} />`;
            } else {
                shape = `<line x1="${cx}" y1="${cy - span.r0}" x2="${cx}" y2="${cy - span.r1}" stroke="${color}" stroke-width="${m.width}" />`;
            }
            shapes += `<g data-lcards-role="range-marker" data-marker-index="${m.index}" data-pos-axis="angle" ` +
                `data-pos-base="${base}" data-pos-scale="${scale}" data-pos-cx="${cx}" data-pos-cy="${cy}" ` +
                `transform="rotate(${angle} ${cx} ${cy})">${shape}</g>`;

            if (m.labelText) {
                const w = estimateTextWidth(m.labelText, m.labelFontSize);
                const h = m.labelFontSize;
                // Beyond the marker and the scale, so it never sits on a scale label.
                const r0 = Math.max(span.r1, ring.rOuter + scaleExt) + 4;
                const ox = m.range.label?.offset?.x ?? 0;
                const oy = m.range.label?.offset?.y ?? 0;
                const pos = labelCentre(cx, cy, r0, angle, w, h);
                const labelColor = this._resolveRingColor(m.range.label?.color, 'theme:components.slider.indicator.label.color');
                labels += `<text data-lcards-role="range-marker-label" data-marker-index="${m.index}" data-pos-axis="ring-label" ` +
                    `data-pos-base="${base}" data-pos-scale="${scale}" data-pos-cx="${cx}" data-pos-cy="${cy}" ` +
                    `data-ring-r0="${r0}" data-ring-w="${w}" data-ring-h="${h}" data-ring-ox="${ox}" data-ring-oy="${oy}" ` +
                    `x="0" y="0" transform="translate(${pos.x + ox},${pos.y + oy})" ` +
                    `font-size="${m.labelFontSize}px" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif" fill="${labelColor}" ` +
                    `text-anchor="middle" dominant-baseline="central">${escapeHtml(m.labelText)}</text>`;
            }
        }
        // Labels after every marker, so a label is never covered by a later marker.
        return shapes + labels;
    }

    /**
     * Room the ring leaves outside itself (px) for the scale, the markers and
     * their labels; `style.ring.padding` overrides it. Estimated against the
     * ring at full size (thickness is a share of the diameter).
     * @param {number} width
     * @param {number} height
     * @returns {number}
     * @private
     */
    _ringOuterPad(width, height) {
        const configured = this._sliderStyle?.ring?.padding;
        if (typeof configured === 'number' && configured >= 0) return configured;

        const ring = ringLayout(width, height, this._sliderStyle?.ring);
        const scaleExt = this._ringScaleExtent();
        let pad = scaleExt;
        for (const m of this._ringMarkerSpecs(ring.stroke)) {
            const span = markerRadialSpan(m.type, m.align, ring, m.height, m.offset);
            let ext = Math.max(0, span.r1 - ring.rOuter);
            if (m.labelText) {
                ext = Math.max(ext, scaleExt) + 4 + Math.max(estimateTextWidth(m.labelText, m.labelFontSize), m.labelFontSize);
            }
            pad = Math.max(pad, ext);
        }
        return pad > 0 ? Math.ceil(pad + 1) : 0;
    }

    /**
     * stroke-dasharray (and visibility at zero, where a round cap would still
     * paint a dot) for the value arc.
     * @param {number} percent - 0..1
     * @returns {string}
     * @private
     */
    _ringFillAttrs(percent) {
        const p = Math.max(0, Math.min(1, percent));
        return `stroke-dasharray="${p} 1" visibility="${p <= 0.0005 ? 'hidden' : 'visible'}"`;
    }

    /**
     * Patch the value arc for a percent (drag frames, value tweens).
     * @param {Element} el
     * @param {number} percent - 0..1
     * @private
     */
    _applyRingFill(el, percent) {
        const p = Math.max(0, Math.min(1, percent));
        el.setAttribute('stroke-dasharray', `${p} 1`);
        el.setAttribute('visibility', p <= 0.0005 ? 'hidden' : 'visible');
    }

    /**
     * The ring's pointer/keyboard overlay over the ring box. A press counts only
     * on the ring band (centre text and corners stay inert); dragging maps the
     * pointer angle to a value. Locked rings render no overlay.
     * @param {string} finalSvg
     * @param {string} containerStyle
     * @returns {TemplateResult}
     * @private
     */
    _renderRingOverlay(finalSvg, containerStyle) {
        const ring = this._ringLayout;
        const locked = this._controlConfig.locked;
        const { min, max } = this._controlConfig;
        const label = this.config?.name || this._entity?.attributes?.friendly_name || this.config?.entity || 'Slider';
        return html`
            <div class="slider-container" style="${containerStyle}">
                ${morphMarkup(/* trusted-markup: generated slider SVG; text escaped, user SVG through sanitizeSvg() */ finalSvg, this._morphOptions)}
                ${!locked && ring ? html`
                    <div
                        class="ring-overlay ${this._sliderStyle?.ring?.focus_ring === true ? 'show-focus' : ''}"
                        role="slider"
                        tabindex="0"
                        aria-label="${label}"
                        aria-valuemin="${min}"
                        aria-valuemax="${max}"
                        aria-valuenow="${this._toEntityValue(this._sliderValue)}"
                            aria-valuetext="${this._options?.length ? optionLabel(this._options, Math.round(this._sliderValue)) : nothing}"
                        @pointerdown="${this._handleRingPointerDown}"
                        @pointermove="${this._handleRingPointerMove}"
                        @pointerup="${this._handleRingPointerUp}"
                        @pointercancel="${this._handleRingPointerUp}"
                        @keydown="${this._handleRingKeyDown}"
                        style="
                            left: ${ring.box.x}px;
                            top: ${ring.box.y}px;
                            width: ${ring.box.width}px;
                            height: ${ring.box.height}px;
                        "
                    ></div>
                ` : ''}
                ${!locked ? this._renderDragBadge() : ''}
            </div>
        `;
    }

    /**
     * Pointer event to SVG coordinates (the overlay covers ring.box exactly).
     * @param {PointerEvent} event
     * @returns {{x:number, y:number}|null}
     * @private
     */
    _ringPoint(event) {
        const ring = this._ringLayout;
        const el = /** @type {HTMLElement|null} */ (event.currentTarget);
        if (!ring || !el) return null;
        const rect = el.getBoundingClientRect();
        const sx = rect.width > 0 ? ring.box.width / rect.width : 1;
        const sy = rect.height > 0 ? ring.box.height / rect.height : 1;
        return { x: ring.box.x + (event.clientX - rect.left) * sx, y: ring.box.y + (event.clientY - rect.top) * sy };
    }

    /**
     * Set the slider value from a pointer position on the ring.
     * @param {{x:number, y:number}} pt
     * @private
     */
    _setRingValueFromPoint(pt) {
        const ring = this._ringLayout;
        if (!ring) return;
        const fraction = pointToFraction(pt.x, pt.y, ring, this._ringDragFraction);
        this._ringDragFraction = fraction;
        const p = this._invertFill ? 1 - fraction : fraction;
        this._setRingValue(fractionToValue(p, this._displayConfig, this._controlConfig));
    }

    /**
     * Apply a new (already stepped and clamped) value while the user is
     * interacting: the value arc, the drag badge and aria-valuenow, without a
     * re-render.
     * @param {number} value
     * @private
     */
    _setRingValue(value) {
        this._sliderValue = value;
        this._updateDynamicElements();
        this._updateDragBadgePosition();
        this.shadowRoot?.querySelector('.ring-overlay')?.setAttribute('aria-valuenow', String(this._toEntityValue(value)));
        if (this._isDragging) this._pushLiveValue();
    }

    /**
     * @param {PointerEvent} event
     * @private
     */
    _handleRingPointerDown(event) {
        const ring = this._ringLayout;
        const pt = this._ringPoint(event);
        if (!ring || !pt) return;
        if (event.button !== 0) return;
        if (!hitsRing(pt.x, pt.y, ring, Math.max(8, ring.stroke * 0.5))) return;

        const el = /** @type {HTMLElement} */ (event.currentTarget);
        event.preventDefault();
        el.focus?.({ preventScroll: true });
        try { el.setPointerCapture?.(event.pointerId); } catch (_) { /* capture is optional */ }
        this._isDragging = true;
        this._ringDragFraction = null;
        this._dragMoved = false;
        this._playSound('slider_drag_start');
        this._showDragBadge();
        this._setRingValueFromPoint(pt);
    }

    /**
     * @param {PointerEvent} event
     * @private
     */
    _handleRingPointerMove(event) {
        if (!this._isDragging || !this._ringLayout) return;
        const pt = this._ringPoint(event);
        if (!pt) return;
        event.preventDefault();
        const before = this._sliderValue;
        this._setRingValueFromPoint(pt);
        if (this._sliderValue !== before) {
            this._dragMoved = true;
            this._playSound('slider_change');
        }
    }

    /**
     * @param {PointerEvent} event
     * @private
     */
    async _handleRingPointerUp(event) {
        if (!this._isDragging || !this._ringLayout) return;
        this._isDragging = false;
        this._ringDragFraction = null;
        const el = /** @type {HTMLElement} */ (event.currentTarget);
        try { el.releasePointerCapture?.(event.pointerId); } catch (_) { /* not captured */ }
        this._playReleaseSound();
        this._hideDragBadge();
        this._endDragRender();
        await this._setEntityValue(this._sliderValue);
    }

    /**
     * Keyboard: arrows change by one step, Page Up/Down by ten, Home/End jump to
     * the control range ends. A burst of key presses commits once, shortly after
     * the last one.
     * @param {KeyboardEvent} event
     * @private
     */
    _handleRingKeyDown(event) {
        const value = this._keyboardValue(event);
        if (value === null) return;
        event.preventDefault();
        if (value === this._sliderValue) return;
        this._playSound('slider_change');
        this._setRingValue(value);
        this._scheduleKeyCommit();
    }

    /**
     * Generate just the progress bar visual for separate progress zone
     * @param {Object} zoneSpec - Progress zone specification from calculateZones()
     * @param {string} orientation - 'horizontal' or 'vertical'
     * @returns {string} SVG content for progress bar
     * @private
     */
    _generateProgressBar(zoneSpec, orientation) {
        const isVertical = orientation === 'vertical';
        const zoneWidth = zoneSpec.width;
        const zoneHeight = zoneSpec.height;

        // Get progress bar configuration
        const gaugeConfig = this._sliderStyle?.gauge;
        const progressBarConfig = gaugeConfig?.progress_bar || {};

        // Get cross-sectional size (height property applies to perpendicular dimension)
        // Vertical mode: height = bar width, Horizontal mode: height = bar height
        const barThickness = progressBarConfig.height ?? null;

        // Get alignment (start/middle/end for cross-sectional positioning)
        // Support legacy 'center' value
        let align = progressBarConfig.align ?? progressBarConfig.position ?? 'middle';
        if (align === 'center') align = 'middle'; // Backward compatibility

        // Get padding - can be specified as individual values or padding object
        const paddingTop = progressBarConfig.padding?.top ?? progressBarConfig.padding_top ?? 0;
        const paddingRight = progressBarConfig.padding?.right ?? progressBarConfig.padding_right ?? 0;
        const paddingBottom = progressBarConfig.padding?.bottom ?? progressBarConfig.padding_bottom ?? 0;
        const paddingLeft = progressBarConfig.padding?.left ?? progressBarConfig.padding_left ?? 0;

        // Calculate effective dimensions based on orientation
        let width, height, x, y;

        if (isVertical) {
            // Vertical: height is controlled by value, width is the cross-section (thickness)
            width = barThickness ?? (zoneWidth - paddingLeft - paddingRight);
            height = zoneHeight - paddingTop - paddingBottom;
            y = paddingTop;

            // Calculate x based on alignment
            if (align === 'start') {
                x = paddingLeft; // Left edge
            } else if (align === 'end') {
                x = zoneWidth - paddingRight - width; // Right edge
            } else { // 'middle'
                x = paddingLeft + ((zoneWidth - paddingLeft - paddingRight - width) / 2); // Centered
            }
        } else {
            // Horizontal: width is controlled by value, height is the cross-section (thickness)
            width = zoneWidth - paddingLeft - paddingRight;
            height = barThickness ?? (zoneHeight - paddingTop - paddingBottom);
            x = paddingLeft;

            // Calculate y based on alignment
            if (align === 'start') {
                y = paddingTop; // Top edge
            } else if (align === 'end') {
                y = zoneHeight - paddingBottom - height; // Bottom edge
            } else { // 'middle'
                y = paddingTop + ((zoneHeight - paddingTop - paddingBottom - height) / 2); // Centered
            }
        }

        // Calculate progress percentage using DISPLAY range (not control range)
        // This ensures the visual position matches the gauge scale
        const min = this._displayConfig.min;
        const max = this._displayConfig.max;
        // targetEnabled=false when value_tween.targets.track is off — see
        // _effectiveSliderValue() — so a disabled track target (which also governs
        // this zone's value-indicator needle, drawn further down using this same
        // `progress`) snaps immediately instead of getting stuck behind.
        const value = Number(this._effectiveSliderValue(this.config?.value_tween?.targets?.track !== false));
        const range = max - min;
        const progress = range > 0 ? (value - min) / range : 0;

        lcardsLog.debug('[LCARdSSlider] _generateProgressBar()', {
            zoneSpec,
            orientation,
            sliderValue: this._sliderValue,
            min,
            max,
            value,
            range,
            progress,
            barThickness,
            padding: { top: paddingTop, right: paddingRight, bottom: paddingBottom, left: paddingLeft },
            effectiveDimensions: { x, y, width, height }
        });

        // Get fill color (state-aware progress_bar color)
        const fillColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: progressBarConfig.color,
            fallback: 'theme:components.slider.gauge.progress_bar.color.default'
        }) ?? ''));
        // Radius: uniform number or per-end { start, end } object
        const _prRawZ = progressBarConfig.radius;
        const prZ = (_prRawZ !== null && typeof _prRawZ === 'object')
            ? { start: _prRawZ.start ?? 2, end: _prRawZ.end ?? 2 }
            : { start: (_prRawZ ?? 2), end: (_prRawZ ?? 2) };
        // Background radius — independently configurable, defaults to fill radius
        const _bgRRawZ = progressBarConfig.background?.radius ?? progressBarConfig.radius;
        const bgPrZ = (_bgRRawZ !== null && typeof _bgRRawZ === 'object')
            ? { start: _bgRRawZ.start ?? 2, end: _bgRRawZ.end ?? 2 }
            : { start: (_bgRRawZ ?? 2), end: (_bgRRawZ ?? 2) };
        const pbPathZ = (rad, px, py, pw, ph, isH, fill, close = '') => {
            if (rad.start === rad.end) {
                return `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${fill}" rx="${rad.start}" ry="${rad.start}" ${close}></rect>`;
            }
            const corners = isH
                ? { tl: rad.start, tr: rad.end,   br: rad.end,   bl: rad.start }
                : { tl: rad.end,   tr: rad.end,   br: rad.start, bl: rad.start };
            return `<path d="${this._buildRoundedRectPath(px, py, pw, ph, corners)}" fill="${fill}" ${close}></path>`;
        };
        // Optional background track — extent clamped to background.min/max (defaults to control range)
        const bgColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: progressBarConfig.background?.color,
            fallback: ''
        }) ?? ''));
        const bgThicknessZ = progressBarConfig.background?.height ?? null;
        // Background extent: background.min/max override, defaults to _controlConfig.min/max clamped to display range
        const bgMinVal = progressBarConfig.background?.min ?? this._controlConfig.min;
        const bgMaxVal = progressBarConfig.background?.max ?? this._controlConfig.max;
        const bgStartFracZ = range > 0 ? Math.max(0, Math.min(1, (bgMinVal - min) / range)) : 0;
        const bgEndFracZ   = range > 0 ? Math.max(0, Math.min(1, (bgMaxVal - min) / range)) : 1;
        lcardsLog.debug('[LCARdSSlider] _generateProgressBar() background extent', {
            bgMinVal, bgMaxVal, bgStartFracZ, bgEndFracZ,
            controlMin: this._controlConfig.min, controlMax: this._controlConfig.max,
            displayMin: min, displayMax: max
        });
        let svg = '';

        // Generate progress bar — fill zone based on value percentage
        if (isVertical) {
            const barHeight = height * progress;
            let barY = y + height - barHeight; // Start from bottom (default)

            // Apply fill inversion if configured
            if (this._invertFill) {
                barY = y; // Fill from top instead
            }

            if (bgColor) {
                const bgW   = bgThicknessZ ?? width;
                const bgX2  = x + (width - bgW) / 2;
                // Clamp background to bgStartFracZ..bgEndFracZ (y=0 is top = display max)
                const bgH_z = (bgEndFracZ - bgStartFracZ) * height;
                const bgY_z = y + (1 - bgEndFracZ) * height;
                svg += pbPathZ(bgPrZ, bgX2, bgY_z, bgW, bgH_z, false, bgColor);
            }
            const fillTagZ =
                `data-lcards-role="progress-fill" data-fill-axis="v" data-fill-size-scale="${height}" ` +
                `data-fill-pos-base="${this._invertFill ? y : y + height}" data-fill-pos-scale="${this._invertFill ? 0 : -height}" ` +
                `data-fill-fixed-pos="${x}" data-fill-fixed-size="${width}" ` +
                `data-fill-radius-start="${prZ.start}" data-fill-radius-end="${prZ.end}"`;
            svg += pbPathZ(prZ, x, barY, width, barHeight, false, fillColor, fillTagZ);
        } else {
            const barWidth = width * progress;
            let barX = x; // Start from left (default)

            // Apply fill inversion if configured
            if (this._invertFill) {
                barX = x + width - barWidth; // Fill from right instead
            }

            if (bgColor) {
                const bgH   = bgThicknessZ ?? height;
                const bgY2  = y + (height - bgH) / 2;
                // Clamp background to bgStartFracZ..bgEndFracZ (x=0 is left = display min)
                const bgX_z = x + bgStartFracZ * width;
                const bgW_z = (bgEndFracZ - bgStartFracZ) * width;
                svg += pbPathZ(bgPrZ, bgX_z, bgY2, bgW_z, bgH, true, bgColor);
            }
            const fillTagZ =
                `data-lcards-role="progress-fill" data-fill-axis="h" data-fill-size-scale="${width}" ` +
                `data-fill-pos-base="${this._invertFill ? x + width : x}" data-fill-pos-scale="${this._invertFill ? -width : 0}" ` +
                `data-fill-fixed-pos="${y}" data-fill-fixed-size="${height}" ` +
                `data-fill-radius-start="${prZ.start}" data-fill-radius-end="${prZ.end}"`;
            svg += pbPathZ(prZ, barX, y, barWidth, height, true, fillColor, fillTagZ);
        }

        // Render indicator if in gauge mode and enabled
        if (this._mode === 'gauge') {
            const indicator = this._getIndicatorConfig(gaugeConfig);
            if (indicator) {
                if (isVertical) {
                    // Calculate indicator position along value axis (Y)
                    let baseIndicatorY = height * (1 - progress); // From bottom (default)
                    if (this._invertFill) {
                        baseIndicatorY = height * progress; // From top (inverted)
                    }

                    // Position indicator at center of progress bar (X)
                    const indicatorX = x + (width / 2) + indicator.offsetX;
                    const indicatorY = y + baseIndicatorY + indicator.offsetY;

                    const indicatorTag =
                        `data-lcards-role="value-indicator" data-pos-axis="y" ` +
                        `data-pos-base="${this._invertFill ? y + indicator.offsetY : y + indicator.offsetY + height}" ` +
                        `data-pos-scale="${this._invertFill ? height : -height}" ` +
                        `data-pos-fixed="${indicatorX}" data-pos-rotation="${indicator.rotation}"`;
                    svg += this._renderIndicator(
                        indicator.type,
                        indicatorX,
                        indicatorY,
                        indicator.width,
                        indicator.height,
                        indicator.rotation,
                        indicator.color,
                        indicator.borderEnabled,
                        indicator.borderColor,
                        indicator.borderWidth,
                        true, // isVertical
                        indicatorTag
                    );
                } else {
                    // Calculate indicator position along value axis (X)
                    let indicatorX = width * progress; // From left (default)
                    if (this._invertFill) {
                        indicatorX = width * (1 - progress); // From right (inverted)
                    }

                    // Position indicator at center of progress bar (Y)
                    indicatorX += x + indicator.offsetX;
                    const indicatorY = y + (height / 2) + indicator.offsetY;

                    const indicatorTag =
                        `data-lcards-role="value-indicator" data-pos-axis="x" ` +
                        `data-pos-base="${this._invertFill ? x + indicator.offsetX + width : x + indicator.offsetX}" ` +
                        `data-pos-scale="${this._invertFill ? -width : width}" ` +
                        `data-pos-fixed="${indicatorY}" data-pos-rotation="${indicator.rotation}"`;
                    svg += this._renderIndicator(
                        indicator.type,
                        indicatorX,
                        indicatorY,
                        indicator.width,
                        indicator.height,
                        indicator.rotation,
                        indicator.color,
                        indicator.borderEnabled,
                        indicator.borderColor,
                        indicator.borderWidth,
                        false, // isVertical = false for horizontal
                        indicatorTag
                    );
                }
            }
        }

        return svg;
    }

    /**
     * Generate SVG for value-marker indicators, placed in the track/tick zone.
     * Markers are always rendered here (not in the progress zone) so they sit on
     * top of the gauge ticks regardless of component layout (default vs picard, etc.)
     * @param {Object} zoneSpec - The track zone dimensions {x, y, width, height}
     * @param {string} orientation - 'vertical' | 'horizontal'
     * @returns {string} SVG markup
     * @private
     */
    _generateGaugeMarkers(zoneSpec, orientation) {
        const isVertical = orientation === 'vertical';
        const zoneWidth  = zoneSpec.width;
        const zoneHeight = zoneSpec.height;
        const gaugeConfig = this._sliderStyle?.gauge;

        // targetEnabled=false when value_tween.targets.markers is off — see
        // _effectiveMarkerValue() — so a disabled markers target snaps immediately
        // instead of getting stuck showing the pre-tween marker position forever.
        const markersTargetEnabled = this.config?.value_tween?.targets?.markers !== false;
        const markerRanges = (this._sliderStyle?.ranges || [])
            .map((r, i) => ({ range: r, resolvedValue: this._effectiveMarkerValue(i, markersTargetEnabled), index: i }))
            .filter(({ range, resolvedValue }) => 'value' in range && resolvedValue != null);

        if (markerRanges.length === 0) return '';

        const dMin = this._displayConfig.min;
        const dMax = this._displayConfig.max;
        let svg = '';
        // Accumulated separately and appended after ALL marker shapes (see return below)
        // so a label always paints on top of every marker indicator, regardless of which
        // marker it belongs to — a later marker in this loop could otherwise be drawn on
        // top of (clipping) an earlier marker's label if they're close together.
        let labelsMarkup = '';

        // Hardcoded defaults (bottom of fallback chain — preset and per-range config override these):
        //   Horizontal: offset.y = 10 (minor tick height). Bordered presets set
        //               marker_indicator.offset.y = 20 (border + tick height).
        //   Vertical:   offset.x = 0. Border size varies; each preset that needs it
        //               (e.g. picard) sets the correct value in its marker_indicator block.

        for (const { range, resolvedValue, index } of markerRanges) {
            const globalIndicator = this._getIndicatorConfig(gaugeConfig);
            const riCfg = range.indicator || {};
            // Fallback chain: per-range indicator → style.gauge.marker_indicator (preset) → component-aware defaults
            const presetMarker = gaugeConfig?.marker_indicator || {};
            // indicator.color, then the range's own color (as on pills), then the
            // preset's marker_indicator.color
            const markerColor = this._resolveColorValue(String(this._resolveStateValue({
                actualState: this._entity?.state,
                classifiedState: this._classifyEntityState(),
                colorConfig: riCfg.color ?? range.color ?? presetMarker.color,
                fallback: 'theme:components.slider.indicator.color'
            }) ?? ''));
            const markerIndicator = {
                // type: per-range config first, then triangle default.
                // Deliberately does NOT inherit globalIndicator.type — the main
                // indicator shape is a separate concept from a value marker.
                type:          riCfg.type              || presetMarker.type              || 'triangle',
                color:         markerColor,
                width:         riCfg.size?.width       ?? presetMarker.size?.width       ?? 20,
                height:        riCfg.size?.height      ?? presetMarker.size?.height      ?? 20,
                rotation:      riCfg.rotation          ?? presetMarker.rotation          ?? 180,
                // align: cross-axis position within the track zone.
                //   'start'  → left edge (vertical) / top edge (horizontal)
                //   'center' → zone centre
                //   'end'    → right edge (vertical) / bottom edge (horizontal)
                // Default is 'start' for all components; offset adjusts tip position.
                align:         riCfg.align             ?? presetMarker.align             ?? 'start',
                // offsetX/offsetY below double as "cross-axis nudge" (perpendicular to the
                // value axis) in the orientation a preset was authored for, but become the
                // "main-axis" (value-position) coordinate if the SAME preset is reused under
                // the other orientation (e.g. a horizontal preset's offset.y=20, meant to
                // clear a top border, becomes an errant +20px shift along the vertical value
                // axis if orientation is overridden to 'vertical'). So a preset's cross-axis
                // offset is only honoured for the axis it's actually cross-axis on for the
                // CURRENT orientation: offset.x only from presets when vertical, offset.y only
                // from presets when horizontal. Per-range config (riCfg) always applies — the
                // author configuring a range for a specific card knows its orientation.
                // Vertical: ticks are on x-axis, default offset unknown (preset must set it)
                // Horizontal: ticks are on y-axis, default offset = 10 (minor tick height)
                offsetX:       riCfg.offset?.x         ?? (isVertical ? presetMarker.offset?.x : undefined) ?? 0,
                offsetY:       riCfg.offset?.y         ?? (isVertical ? undefined : presetMarker.offset?.y) ?? (isVertical ? 0 : 10),
                borderEnabled: riCfg.border?.enabled   ?? presetMarker.border?.enabled   ?? false,
                borderColor:   this._resolveColorValue(String(this._resolveStateValue({
                    actualState: this._entity?.state,
                    classifiedState: this._classifyEntityState(),
                    colorConfig: riCfg.border?.color ?? presetMarker.border?.color,
                    fallback: 'theme:components.slider.indicator.border.color'
                }) ?? '')),
                borderWidth:   riCfg.border?.width     ?? presetMarker.border?.width     ?? 1
            };

            const markerPercent = Math.max(0, Math.min(1, (resolvedValue - dMin) / ((dMax - dMin) || 1)));

            if (isVertical) {
                // Y: value position along zone height
                let mY = zoneHeight * (1 - markerPercent);
                if (this._invertFill) mY = zoneHeight * markerPercent;
                // X: cross-axis position determined by align, then fine-tuned by offsetX
                const alignX = markerIndicator.align === 'start' ? 0
                             : markerIndicator.align === 'end'   ? zoneWidth
                             : zoneWidth / 2; // 'center'
                const mX = alignX + markerIndicator.offsetX;
                const posCoeffs = {
                    index, axis: 'y',
                    posBase: this._invertFill ? markerIndicator.offsetY : zoneHeight + markerIndicator.offsetY,
                    posScale: this._invertFill ? zoneHeight : -zoneHeight,
                    fixed: mX
                };
                const markerTag =
                    `data-lcards-role="range-marker" data-marker-index="${posCoeffs.index}" data-pos-axis="${posCoeffs.axis}" ` +
                    `data-pos-base="${posCoeffs.posBase}" data-pos-scale="${posCoeffs.posScale}" ` +
                    `data-pos-fixed="${posCoeffs.fixed}" data-pos-rotation="${markerIndicator.rotation}"`;
                svg += this._renderIndicator(
                    markerIndicator.type, mX, mY + markerIndicator.offsetY,
                    markerIndicator.width, markerIndicator.height, markerIndicator.rotation,
                    markerIndicator.color, markerIndicator.borderEnabled,
                    markerIndicator.borderColor, markerIndicator.borderWidth, true,
                    markerTag
                );
                labelsMarkup += this._renderMarkerLabel(range, markerIndicator, mX, mY + markerIndicator.offsetY, true, posCoeffs);
            } else {
                // X: value position along zone width
                let mX = zoneWidth * markerPercent;
                if (this._invertFill) mX = zoneWidth * (1 - markerPercent);
                // Y: cross-axis position determined by align, then fine-tuned by offsetY
                const alignY = markerIndicator.align === 'start' ? 0
                             : markerIndicator.align === 'end'   ? zoneHeight
                             : zoneHeight / 2; // 'center'
                const mY = alignY + markerIndicator.offsetY;
                const posCoeffs = {
                    index, axis: 'x',
                    posBase: this._invertFill ? zoneWidth + markerIndicator.offsetX : markerIndicator.offsetX,
                    posScale: this._invertFill ? -zoneWidth : zoneWidth,
                    fixed: mY
                };
                const markerTag =
                    `data-lcards-role="range-marker" data-marker-index="${posCoeffs.index}" data-pos-axis="${posCoeffs.axis}" ` +
                    `data-pos-base="${posCoeffs.posBase}" data-pos-scale="${posCoeffs.posScale}" ` +
                    `data-pos-fixed="${posCoeffs.fixed}" data-pos-rotation="${markerIndicator.rotation}"`;
                svg += this._renderIndicator(
                    markerIndicator.type, mX + markerIndicator.offsetX, mY,
                    markerIndicator.width, markerIndicator.height, markerIndicator.rotation,
                    markerIndicator.color, markerIndicator.borderEnabled,
                    markerIndicator.borderColor, markerIndicator.borderWidth, false,
                    markerTag
                );
                labelsMarkup += this._renderMarkerLabel(range, markerIndicator, mX + markerIndicator.offsetX, mY, false, posCoeffs, zoneSpec.y ?? 0);
            }
        }
        return svg + labelsMarkup;
    }

    /**
     * Render an optional text label near a gauge-mode value marker.
     * `drawX`/`drawY` are the same final coordinates passed to `_renderIndicator()`
     * for this marker, so the label's offset is relative to the marker shape as drawn
     * (not the pre-offset value position).
     * Default position (no `label.offset`): above the marker in horizontal orientation,
     * beside it in vertical orientation — matching where there's normally clear space.
     *
     * Positioned via a `transform="translate(...)"` on a fixed x="0" y="0" origin
     * (rather than baking x/y directly) so value_tween can reposition it in lockstep
     * with the marker shape — its position is always `marker_position + constant`, so
     * it shares the marker's own posScale and just shifts posBase/fixed by the
     * label's own (percent-independent) offset. Content itself is never re-interpolated
     * — unlike the primary value-text tween, only position moves here, so this applies
     * equally whether `label.text` is a static string or a template.
     * @param {Object} range - Range config (`range.label` may be undefined)
     * @param {Object} markerIndicator - Resolved indicator geometry (for sizing the default offset)
     * @param {number} drawX - Marker's final drawn X coordinate
     * @param {number} drawY - Marker's final drawn Y coordinate
     * @param {boolean} isVertical
     * @param {{index:number, axis:string, posBase:number, posScale:number, fixed:number}} posCoeffs
     *   - The marker's own linear-coefficient geometry (see _generateGaugeMarkers)
     * @param {number} [zoneTop] - the track zone's top in the card's SVG, px (room above a flat marker)
     * @returns {string} SVG markup, or '' if no label configured
     * @private
     */
    _renderMarkerLabel(range, markerIndicator, drawX, drawY, isVertical, posCoeffs, zoneTop = 0) {
        const rawText = range.label?.text;
        if (!rawText) return '';

        const labelText = String(this._resolveTemplateValue(rawText) ?? rawText);
        if (!labelText) return '';

        const labelColor = this._resolveColorValue(String(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: range.label.color,
            fallback: 'theme:components.slider.indicator.label.color'
        }) ?? ''));
        const labelFontSize = range.label.font_size ?? 14;

        let labelX, labelY, textAnchor, labelPosBase, labelFixed;
        if (isVertical) {
            // Default: beside the marker (clear of the value-progress fill along the track)
            const crossOffset = range.label.offset?.x ?? (markerIndicator.width / 2 + 6);
            const alongOffset = range.label.offset?.y ?? 0;
            labelX = drawX + crossOffset;
            labelY = drawY + alongOffset;
            textAnchor = 'start';
            labelPosBase = posCoeffs.posBase + alongOffset;
            labelFixed = posCoeffs.fixed + crossOffset;
        } else {
            // Default: above the marker, or below it when the card has no room
            // above (a flat gauge's marker sits at the top of the track, so a
            // caption above it would be drawn off the card).
            const alongOffset = range.label.offset?.x ?? 0;
            const above = -(markerIndicator.height / 2 + 6);
            const below = markerIndicator.height / 2 + 6 + labelFontSize * 0.8;
            const roomAbove = zoneTop + drawY + above - labelFontSize * 0.8 >= 0;
            const crossOffset = range.label.offset?.y ?? (roomAbove ? above : below);
            labelX = drawX + alongOffset;
            labelY = drawY + crossOffset;
            textAnchor = 'middle';
            labelPosBase = posCoeffs.posBase + alongOffset;
            labelFixed = posCoeffs.fixed + crossOffset;
        }

        const labelTag =
            `data-lcards-role="range-marker-label" data-marker-index="${posCoeffs.index}" ` +
            `data-pos-axis="${posCoeffs.axis}" data-pos-base="${labelPosBase}" ` +
            `data-pos-scale="${posCoeffs.posScale}" data-pos-fixed="${labelFixed}" data-pos-rotation="0"`;

        return `
            <text ${labelTag} x="0" y="0" transform="translate(${labelX},${labelY})"
                  font-size="${labelFontSize}px" font-weight="400" font-family="var(--lcars-font, var(--lcars-fallback-font, Antonio)), Antonio, sans-serif"
                  fill="${labelColor}"
                  text-anchor="${textAnchor}" dominant-baseline="${isVertical ? 'middle' : 'auto'}">${escapeHtml(labelText)}</text>
        `;
    }

    /**
     * Setup unified border interactivity with synchronized hover across all borders
     * Treats all 4 borders as a single interactive frame - hovering any border highlights all
     * Uses debounced restore (30ms) to handle transitions between borders without flicker
     * @private
     */
    _setupUnifiedBorderInteractivity() {
        const borders = ['left', 'top', 'right', 'bottom'];

        // Query and cache all border elements
        borders.forEach(side => {
            this._borderElements[side] = this.shadowRoot?.querySelector(`#border-${side}`);
        });

        // Apply hover color to all borders that have hover configured
        const applyHoverToAllBorders = () => {
            borders.forEach(side => {
                const element = this._borderElements[side];
                const hoverColor = this._borderHoverStyles[side];
                if (element && hoverColor) {
                    element.style.fill = hoverColor;
                }
            });
        };

        // Restore default color to all borders
        const restoreAllBorders = () => {
            borders.forEach(side => {
                const element = this._borderElements[side];
                if (element) {
                    // Clear the inline style so the SVG presentation attribute
                    // (set by the last render via _injectBordersToElement, resolved
                    // against the global theme scope) shows through.  Computing a
                    // restore color here produces a color-mix() expression containing
                    // var(--lcars-card-button-color) which the browser re-resolves
                    // from the element's inherited CSS scope — picking up any
                    // section-scoped theme override and returning the wrong colour.
                    element.style.fill = '';
                }
            });
        };

        // Apply pressed color to all borders that have pressed configured
        const applyPressedToAllBorders = () => {
            borders.forEach(side => {
                const element = this._borderElements[side];
                const pressedColor = this._borderPressedStyles[side];
                if (element && pressedColor) {
                    element.style.fill = pressedColor;
                }
            });
        };

        // Setup unified hover handlers on each border
        borders.forEach(side => {
            const element = this._borderElements[side];
            if (!element) return;

            const hoverColor = this._borderHoverStyles[side];
            const pressedColor = this._borderPressedStyles[side];

            // Skip if no interaction styles configured
            if (!hoverColor && !pressedColor) {
                return;
            }

            // Clean up previous listeners
            if (this._borderInteractivityCleanups[side]) {
                this._borderInteractivityCleanups[side]();
            }

            let isPressed = false;

            // Hover and press from the gesture module (src/base/gestures.js): a touch
            // never hovers; a cancelled pointer or leaving the border ends the press.
            this._borderInteractivityCleanups[side] = attachGestures(element, {
                onHoverStart: () => {
                    // Cancel any pending restore timer (pointer moved to another border)
                    if (this._borderHoverRestoreTimer) {
                        clearTimeout(this._borderHoverRestoreTimer);
                        this._borderHoverRestoreTimer = null;
                    }
                    // Set shared hover state and apply to all borders
                    if (!isPressed && !this._allBordersHovering) {
                        this._allBordersHovering = true;
                        applyHoverToAllBorders();
                        lcardsLog.trace(`[LCARdSSlider] Unified border hover activated via ${side}`);
                    }
                },
                onHoverEnd: () => {
                    // Debounce the restore to allow moving between borders: entering
                    // another border within 30 ms cancels it
                    if (this._borderHoverRestoreTimer) {
                        clearTimeout(this._borderHoverRestoreTimer);
                    }
                    this._borderHoverRestoreTimer = setTimeout(() => {
                        if (!isPressed) {
                            this._allBordersHovering = false;
                            restoreAllBorders();
                            lcardsLog.trace(`[LCARdSSlider] Unified border hover deactivated`);
                        }
                        this._borderHoverRestoreTimer = null;
                    }, 30);
                },
                onPress: ({ event }) => {
                    if (pressedColor) {
                        isPressed = true;
                        applyPressedToAllBorders();
                    }
                    event.stopPropagation();
                },
                onRelease: () => {
                    isPressed = false;
                    // Return to hover state or restore
                    if (this._allBordersHovering) {
                        applyHoverToAllBorders();
                    } else {
                        restoreAllBorders();
                    }
                }
            });

            lcardsLog.trace(`[LCARdSSlider] Setup ${side} border unified interactivity`, {
                hover: hoverColor,
                pressed: pressedColor
            });
        });
    }

    /**
     * Setup border interactivity after render
     * Re-attaches handlers on every render to ensure they target current DOM elements
     * (SVG elements are replaced during re-renders, creating stale references if attached once)
     * @override
     */
    updated(changedProps) {
        super.updated(changedProps);

        // Update dynamic elements when slider value changes
        // Lit's hasChanged() ensures this only fires when value actually changes
        if (changedProps.has('_sliderValue')) {
            this._updateDynamicElements();
        }

        // Update pill opacities after render completes
        // This ensures pills reflect current value on first load and subsequent updates
        if (this._mode === 'pills') {
            this._updatePillOpacities();
        }
        // Note: Gauge mode uses full re-render, no incremental updates needed

        // a badge that stays on the handle (drag_badge.always) follows every value, not only a drag
        if (this.config?.drag_badge?.enabled && this.config.drag_badge.always) this._updateDragBadgePosition();

        this._setupCardAnimationScope();

        // Only setup border interactivity for Default component
        // Advanced components (Gauge, Pills) have complex custom rendering
        const componentName = this.config.component || 'default';
        if (componentName !== 'default') {
            return;
        }

        // Setup unified border interactivity (all borders hover together)
        this._setupUnifiedBorderInteractivity();

        // Setup action handlers for each enabled border
        // All borders trigger the same actions (tap/hold/double-tap)
        const borders = ['left', 'top', 'right', 'bottom'];
        borders.forEach(side => {
            const borderElement = this.shadowRoot?.querySelector(`#border-${side}`);
            if (!borderElement) {
                return; // Border not rendered
            }

            // Clean up previous action handler for this border
            if (this._borderActionCleanups[side]) {
                this._borderActionCleanups[side]();
            }

            // Build action configurations from card config
            const actions = {
                tap_action: this.config.tap_action,
                hold_action: this.config.hold_action,
                double_tap_action: this.config.double_tap_action
            };

            // Skip if no actions configured
            if (!actions.tap_action && !actions.hold_action && !actions.double_tap_action) {
                return;
            }

            // Get AnimationManager for action triggers
            const getAnimationManager = () => {
                if (this._singletons?.animationManager) {
                    return this._singletons.animationManager;
                }
                return window.lcards?.core?.animationManager;
            };

            // Register border with ActionHandler
            this._borderActionCleanups[side] = this.setupActions(
                /** @type {HTMLElement} */(borderElement),
                actions,
                {
                    animationManager: getAnimationManager(),
                    getAnimationManager,
                    elementId: `slider-${this._cardGuid}-border-${side}`,
                    entity: this.config.entity,
                    // The interactive ones; the rest run on the card scope (_setupCardAnimationScope)
                    animations: (this.config.animations || []).filter(a => INTERACTIVE_TRIGGERS.has(a?.trigger))
                }
            );

            lcardsLog.trace(`[LCARdSSlider] Setup ${side} border actions`, {
                tap: !!actions.tap_action,
                hold: !!actions.hold_action,
                doubleTap: !!actions.double_tap_action
            });
        });
    }

    /**
     * Card-level animations (on_load, on_show, on_entity_change, ...) on the slider
     * container, for every component. Tap/hold/hover animations stay on the borders,
     * which carry the actions. Re-registers when the container or the config changes.
     * @private
     */
    _setupCardAnimationScope() {
        const animationManager = this._singletons?.animationManager;
        const container = this.shadowRoot?.querySelector('.slider-container');
        // Not before the component has rendered (the loading placeholder has no svg)
        if (!animationManager || !container?.querySelector('svg')) return;
        // An update that was under way when the card was removed: a scope made now would keep it in memory
        if (!this.isConnected) { this._scopeWaiting = true; return; }
        if (container === this._animationContainer && this.config === this._animationConfig) return;
        this._animationContainer = container;
        this._animationConfig = this.config;

        const { overlayId } = this._getAnimationSetup();
        const animations = (this.config.animations || []).filter(a => !INTERACTIVE_TRIGGERS.has(a?.trigger));
        animationManager.onOverlayRendered(overlayId, container, { animations }).catch(error => {
            lcardsLog.error('[LCARdSSlider] Failed to initialize animation scope:', error);
        });
    }

    /**
     * @override
     */
    connectedCallback() {
        super.connectedCallback();
        if (this._scopeWaiting) { this._scopeWaiting = false; this.requestUpdate(); }
        // a console key is followed only while the card is on the page
        if (this.config) this._followKey();
        this._followRangeKeys();
        this._followClock();
        this._followDays();
    }

    /**
     * Cleanup on card removal
     * @override
     */
    disconnectedCallback() {
        super.disconnectedCallback();
        this._animationContainer = null;
        this._keyUnsubscribe?.();
        this._keyUnsubscribe = null;
        this._rangeKeysUnsubscribe?.();
        this._rangeKeysUnsubscribe = null;
        clearTimeout(this._clockTimer ?? undefined);
        this._clockTimer = null;
        this._leaveDays();
        // A return that was due (control.reset_after) still happens when the slider leaves the page:
        // a timeline left in the past must not stay there because another view was opened
        const left = this._keyResetTimer ? this._keyTarget() : null;
        const home = this._keyHome()?.value;
        if (left && home !== undefined) {
            const id = `${left.console}\u0000${left.key}`;
            clearTimeout(LEFT_RESETS.get(id));
            LEFT_RESETS.set(id, setTimeout(() => {
                LEFT_RESETS.delete(id);
                window.lcards?.core?.consoleStateService?.set(left.console, { [left.key]: home });
            }, Math.max(0, (this._keyResetAt ?? 0) - Date.now())));
        }
        clearTimeout(this._keyResetTimer);
        this._keyResetTimer = null;

        // Stop any in-flight value_tween glide
        this._stopValueFollow();

        // A pending keyboard commit on the ring is dropped with the card.
        if (this._ringKeyCommitTimer) {
            clearTimeout(this._ringKeyCommitTimer);
            this._ringKeyCommitTimer = null;
        }
        this._isDragging = false;
        this._trackDrag = null;
        this._liveSender?.stop();
        this._liveSender = null;

        // Unsubscribe from alert mode changes

        // Clear any pending hover restore timer
        if (this._borderHoverRestoreTimer) {
            clearTimeout(this._borderHoverRestoreTimer);
            this._borderHoverRestoreTimer = null;
        }

        // Cleanup border interaction listeners
        const borders = ['left', 'top', 'right', 'bottom'];
        const animationManager = this._singletons?.animationManager;
        borders.forEach(side => {
            if (this._borderInteractivityCleanups[side]) {
                this._borderInteractivityCleanups[side]();
                this._borderInteractivityCleanups[side] = null;
            }
            if (this._borderActionCleanups[side]) {
                this._borderActionCleanups[side]();
                this._borderActionCleanups[side] = null;
            }
            // Clean up main overlay scope (entity subscriptions, while-animations, etc.)
            animationManager?.destroyOverlayScope(`slider-${this._cardGuid}-border-${side}`);
        });
    }

    /**
     * Render the card
     * @override
     */
    _renderCard() {
        // Prefer explicit config dimensions so text zones are correct even before the
        // ResizeObserver fires (which would otherwise give the HA default 56px row height).
        const width  = this._configPx(this.config.width)  || this._containerSize?.width  || 200;
        const height = this._configPx(this.config.height) || this._containerSize?.height || 60;

        // Build inline container styles — mirrors button's containerStyleParts logic:
        //   config.height set    → exact height + min-height: 0 (suppress CSS-var floor)
        //   config.min_height set → min-height floor (CSS-var floor still applies if absent)
        //   neither              → no inline styles; CSS var(--lcards-button-min-height,40px) wins
        const toCssVal = val => { const n = Number(val); return Number.isFinite(n) ? `${n}px` : String(val); };
        const cssHeight    = this.config.height     ? toCssVal(this.config.height)     : '';
        const cssMinHeight = this.config.min_height ? toCssVal(this.config.min_height) : '';
        // The host already has the configured size: a % here would apply twice (as on the button)
        const own = (/** @type {string} */ v) => (v && !v.includes('%') ? v : '');
        // In a layout cell of a definite height the slider follows the cell (its 56px floor
        // would spill out of shorter rows); a min_height you set still applies.
        const fitted = !cssMinHeight && !cssHeight && this._inFittedCell();
        if (fitted) this.style.minHeight = '0px';
        else if (!this.config.min_height && !this.config.height) this.style.removeProperty('min-height');
        const containerStyleParts = [];
        if (cssHeight) {
            if (own(cssHeight)) containerStyleParts.push(`height: ${cssHeight}`);
            containerStyleParts.push('min-height: 0px');
        } else if (own(cssMinHeight)) {
            containerStyleParts.push(`min-height: ${cssMinHeight}`);
        } else if (fitted) {
            containerStyleParts.push('min-height: 0px');
        }
        const containerStyle = containerStyleParts.join('; ');

        // Not loaded yet (the core and its components are still starting, or a preset
        // names the component): show the loading state. Every render before the
        // load used to warn "No component renderer available": 10 to 30 times per
        // page load on a slow tablet (HA-LCARS feedback, 2026-11-18).
        if (!this._componentRenderer && !this._componentLoadFailed) {
            return html`
                <div class="slider-container" style="${containerStyle}">
                    <div class="slider-loading">Loading component...</div>
                </div>
            `;
        }

        // Component uses render function (new architecture)
        if (this._componentRenderer) {
            return this._renderWithRenderer(width, height, containerStyle);
        }

        // Loading failed for good (already logged as an error by _loadSliderComponent)
        return html`
            <div class="slider-container" style="${containerStyle}">
                <div class="slider-loading">Component not loaded</div>
            </div>
        `;
    }

    /**
     * Get card size for Home Assistant layout
     * @returns {number}
     */
    getCardSize() {
        const px = this._configPx(this.config.height);
        if (px !== null) return Math.ceil(px / 50);
        return this.config.grid_rows || 1;
    }

    /**
     * Get layout options
     * @returns {Object}
     */
    getGridOptions() {
        const orientation = this._sliderStyle?.track?.orientation || 'horizontal';
        const isVertical = orientation === 'vertical';
        const go = this.config.grid_options || {};

        // Ring: a square-ish cell by default (6 columns x 4 rows in a sections view).
        if (this._mode === 'ring') {
            return {
                columns:     go.columns     ?? 6,
                rows:        go.rows        ?? 4,
                min_columns: go.min_columns ?? 2,
                min_rows:    go.min_rows    ?? 2,
            };
        }

        if (isVertical) {
            // An upright slider draws to its cell height, so it needs real rows:
            // with none, Home Assistant sizes the cell to the content ("auto") and
            // the card collapses to a strip. One of the section's 12 columns
            // crushes it sideways. Picard is drawn for a tall, half-width cell.
            const picard = (this.config.component || this._sliderStyle?.component) === 'picard';
            return {
                columns:     go.columns     ?? (picard ? 6 : 3),
                rows:        go.rows        ?? (picard ? 7 : 4),
                min_columns: go.min_columns ?? 2,
                min_rows:    go.min_rows    ?? 2,
            };
        } else {
            return {
                columns:     go.columns,
                rows:        go.rows        ?? 1,
                min_columns: go.min_columns ?? 1,
                min_rows:    go.min_rows    ?? 1,
            };
        }
    }

        /**
     * @param {any} config
     * @override
     */
    setConfig(config) {
        // a slider reads and writes one thing: its entity, or a console key
        if (config?.control?.key !== undefined && config?.control?.key !== null) {
            if (config.entity) throw new Error('control.key and entity cannot be used together: the slider reads and writes one of them');
            if (config.entity_key) throw new Error('control.key and entity_key cannot be used together: the slider reads and writes one of them');
            if (config.place || config.place_key) throw new Error('control.key and a place cannot be used together: the slider reads one of them');
            if (!config.console) throw new Error('control.key needs console on the card: the console the key belongs to');
        }
        super.setConfig(config);
    }

/**
     * Get stub config for card picker
     * @returns {Object}
     */
    static getStubConfig() {
        return {
            type: 'custom:lcards-slider',
            component: 'default',
            preset: 'pills-left-border'
        };
    }

    /**
     * Register slider card with CoreConfigManager
     * Called by lcards.js after core initialization
     * @static
     */
    static registerSchema() {
        const configManager = window.lcards?.core?.configManager;
        if (!configManager) {
            lcardsLog.error('[LCARdSSlider] CoreConfigManager not available for schema registration');
            return;
        }

        // Get available presets
        const stylePresetManager = window.lcards?.core?.stylePresetManager;
        const availablePresets = stylePresetManager?.getAvailablePresets('slider') || [];

        // Get available components from ComponentManager
        const componentManager = window.lcards?.core?.componentManager;
        const availableComponents = componentManager ?
            componentManager.getComponentsByType('slider') : [];

        const positionEnum = [...TEXT_POSITIONS];

        lcardsLog.debug('[LCARdSSlider] Registering schema with presets:', availablePresets);

        // Register schema
        const sliderSchema = getSliderSchema({
            availablePresets,
            availableComponents,
            positionEnum
        });
        configManager.registerCardSchema('slider', sliderSchema, { version: __LCARDS_VERSION__ });

        // Register behavioral defaults ONLY (no styles)
        configManager.registerCardDefaults('slider', {
            orientation: 'horizontal'  // Simple default
            // NO preset, NO style, NO mode
        });

        lcardsLog.debug('[LCARdSSlider] Registered with CoreConfigManager');
    }

    /**
     * Get configuration editor element
     * Returns slider-specific editor (extends button editor with cardType='slider')
     * @static
     * @override
     */
    static async getConfigElement() {
        // Editors load on demand (HA awaits getConfigElement), keeping them out of
        // the bundle every dashboard loads.
        await loadChunk(() => import('../editor/cards/lcards-slider-editor.js'));
        return document.createElement('lcards-slider-editor');
    }
}

// NOTE: Card registration handled in src/lcards-main.js initializeCustomCard().then()

lcardsLog.debug('[LCARdSSlider] Card module loaded');

