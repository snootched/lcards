/**
 * LCARdS Elbow Card
 *
 * Extends lcards-button with classic LCARS elbow/corner treatments.
 * Elbows are positioned borders with rounded corners that create the
 * iconic LCARS interface aesthetic (header/footer "caps").
 *
 * Features:
 * - 4 elbow positions (header-left/right, footer-left/right)
 * - 2 styles: 'simple' (single elbow) and 'segmented' (Picard-style double elbow)
 * - LCARS arc formula-based geometry for authentic curves
 * - Configurable bar dimensions (horizontal/vertical)
 * - Inherits all LCARdSButton functionality (actions, rules, animations, templates)
 *
 * The elbow creates an L-shaped design with:
 * - A horizontal bar (top or bottom edge)
 * - A vertical bar (left or right edge)
 * - A curved corner connecting them (the "elbow")
 *
 * Segmented style adds concentric elbows with gap (TNG aesthetic).
 *
 * LCARS Arc Formula:
 * The LCARS elbow uses a specific geometric relationship:
 * - Outer arc radius (when 'auto') = bar_width / 2 (bar width divided by 2)
 *   This creates a corner where the arc reaches the flat edge at 50% of the bar width.
 *   The render-time clamp in _generateElbowPath caps this to min(card_width, card_height)
 *   so the arc never exits the SVG viewport when the card is size-constrained.
 * - Inner arc circumference (semicircle) = (outer_radius / 2) × π
 *
 * Example: For horizontal border = 150px:
 *   outer radius (auto) = 75px (tangent at halfway point)
 *   inner radius = 37.5px (LCARS formula: outer / 2)
 *   outer arc = 75 × π ≈ 235.62
 *   inner arc = 37.5 × π ≈ 117.81
 *
 * For SVG rendering, this translates to:
 *   outer SVG radius = outer_radius (e.g., 75px)
 *   inner SVG radius = outer_radius / 2 (e.g., 37.5px)
 *
 * Configuration:
 * ```yaml
 * type: custom:lcards-elbow
 * entity: light.example
 * elbow:
 *   type: header-left          # Position of the elbow corner
 *   style: simple              # 'simple' (default) or 'segmented' (double elbow)
 *   border:
 *     horizontal: 90           # Width of vertical sidebar (pixels)
 *     vertical: 20             # Height of horizontal bar (pixels)
 *   radius:
 *     outer: 'auto'            # Outer corner radius (or 'auto' to match horizontal)
 *     inner_factor: 2          # Legacy mode: inner radius = outer / factor
 *                               # (omit for LCARS formula: inner = outer / 2)
 *   # For segmented style (TNG Picard aesthetic):
 *   segments:
 *     gap: 4                   # Gap between outer/inner segments (pixels)
 *     factor: 4                # Segment sizing: outer = (total-gap)*3/4, inner = (total-gap)/4
 *     colors:
 *       outer: '#FF9C00'       # Outer segment color (optional, uses main color if omitted)
 *       inner: '#FFCC99'       # Inner segment color (optional, uses main color if omitted)
 * ```
 *
 */

import { html, css } from 'lit';
import { restoreUixTheme } from '../utils/uix-theme.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { LCARdSButton } from './lcards-button.js';
import { lcardsLog } from '../utils/lcards-logging.js';
import { loadChunk } from '../utils/update-notice.js';
import { isInteractive } from '../utils/button-interactive.js';
import { resolveStateColor } from '../utils/state-color-resolver.js';
import { isCssLengthString, measureCssLength } from '../utils/css-length-utils.js';
import { concentricInnerCurve, parseFrameConfig, frameLengthValues, elbowContentInsets, translatePath, segmentActions, segmentOwnsInput, segmentEntity, themeBindings, parseSegmentBar, SEGMENT_ACTION_KEYS } from './elbow-config.js';
import { getElbowSchema } from './schemas/elbow-schema.js';
import { TEXT_POSITIONS } from './schemas/schema-options.js';
import {
    normalizeHACardType,
    createCardElement,
    createHuiCardWrapper,
    applyHassToCard,
    applyCardConfig
} from '../utils/ha-card-factory.js';


export class LCARdSElbow extends LCARdSButton {

    /** Card type identifier for CoreConfigManager */
    static CARD_TYPE = 'elbow';

    static get properties() {
        return {
            ...super.properties,
            _elbowConfig: { type: Object, state: true },
            _elbowGeometry: { type: Object, state: true },
            _themeBarDimensions: { type: Object, state: true } // Track input_number values
            // _symbiontElement and _symbiontMounted are plain instance properties (not Lit reactive)
            // to avoid triggering re-renders on imperative DOM reference changes
        };
    }

    static get styles() {
        return [
            super.styles,
            css`
                /* Elbow-specific styling */
                :host {
                    display: block;
                    /* width: 100% omitted — see LCARdSCard base comment (overflows with card_margin).
                     * height: 100% inherited from LCARdSCard base. */
                }

                .elbow-container {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    position: relative;
                    overflow: visible;
                }

                .elbow-svg {
                    display: block;
                    width: 100%;
                    height: 100%;
                    overflow: hidden;
                    cursor: pointer;
                }

                /* Elbow SVGs must clip at the viewBox boundary.
                 * The base button class sets overflow:visible on .button-container > svg
                 * to allow badge/icon bleed — elbows don't need that and it breaks
                 * outer_curve_clamp:none which relies on the SVG to clip arc overflow. */
                .button-container > svg {
                    overflow: hidden;
                }

                .elbow-svg:hover {
                    opacity: 0.8;
                }

                /* Wrapper gives position:relative context for the absolute symbiont container */
                .lcards-symbiont-wrapper {
                    position: relative;
                    width: 100%;
                    height: 100%;
                }

                .lcards-symbiont-container {
                    overflow: hidden;
                    pointer-events: auto;
                }
            `
        ];
    }

    constructor() {
        super();
        this._elbowConfig = null;
        this._elbowGeometry = null;
        /** @type {{horizontal: number|null, vertical: number|null, angle: number|null}} */
        this._themeBarDimensions = { horizontal: null, vertical: null, angle: null };
        this._themeEntityUnsubscribes = []; // Track subscriptions for cleanup

        // Symbiont state (plain instance properties — not Lit reactive to avoid update loops)
        this._symbiontElement = null;         // Element mounted in DOM (may be a hui-card wrapper)
        /** @type {(HTMLElement & { hass?: unknown; _element?: HTMLElement | null; load?: () => void; config?: unknown }) | null} */
        this._symbiontWrapper = null;         // Non-null when hui-card lazy-load wrapper is used
        this._symbiontMounted = false;
        this._symbiontMounting = false;       // Guard against concurrent _mountSymbiontCard() calls
        this._lastSymbiontConfigJson = null; // Dirty-check for symbiont config changes
        this._lastImprintCss = null;         // Cache last injected imprint CSS

        // Interaction states (hover/pressed)
        // Simple elbow (single segment)
        this._elbowHoverStyle = null;
        this._elbowPressedStyle = null;
        this._elbowInteractivityCleanup = null;

        // Segmented elbow (outer segment)
        this._elbowOuterHoverStyle = null;
        this._elbowOuterPressedStyle = null;
        this._elbowOuterInteractivityCleanup = null;

        // Segmented elbow (inner segment)
        this._elbowInnerHoverStyle = null;
        this._elbowInnerPressedStyle = null;
        this._elbowInnerInteractivityCleanup = null;

        // CSS unit dimension tracking (vw/vh/clamp/calc etc.)
        this._hasCssUnitDimensions = false;
        this._cssUnitResizeHandler = null;
        /** @type {any} raw elbow.frame (re-measured at render time when it holds CSS lengths) */
        this._rawFrameConfig = null;

        // Segmented elbow: per-segment entity subscriptions and action handlers
        /** @type {Function[]} */
        this._segmentEntityUnsubs = [];
        /** @type {Map<string, any>} latest state of each segment entity, from its subscription */
        this._elbowSegmentEntities = new Map();
        /** @type {Function[]} */
        this._segmentActionCleanups = [];
        /** a rule patch on `elbow` is in effect (its removal recomputes the geometry too) */
        this._elbowPatched = false;
    }

    /**
     * A rule (or a setting that follows an entity) changed `elbow`: the geometry is
     * computed from the config, so compute it again; also when the patch goes away.
     * @protected
     */
    _onRulePatchesChanged() {
        super._onRulePatchesChanged();
        const patched = !!this._lastRulePatches?.elbow;
        if ((patched || this._elbowPatched) && this.config?.elbow) {
            this._elbowConfig = this._validateElbowConfig(this.config.elbow);
            this._elbowGeometry = this._elbowConfig.type === 'frame' ? this._calculateFrameGeometry(this._elbowConfig)
                : this._elbowConfig.style === 'segmented' ? this._calculateSegmentedGeometry(this._elbowConfig)
                : this._calculateSimpleElbowGeometry(this._elbowConfig);
            const bgConfig = this.config?.background_animation;
            if (this._backgroundRenderer && bgConfig && !Array.isArray(bgConfig) && bgConfig.inset === 'auto') {
                this._backgroundRenderer.updateInset(this._resolveBackgroundAnimationInset('auto'));
            }
            this.requestUpdate();
        }
        this._elbowPatched = patched;
    }

    /**
     * Override config processing to extract elbow configuration
     * @protected
     */
    _onConfigSet(config) {
        super._onConfigSet(config);

        // Extract and validate elbow config
        if (config.elbow) {
            this._elbowConfig = this._validateElbowConfig(config.elbow);

            // Calculate geometry based on style
            if (this._elbowConfig.type === 'frame') {
                this._elbowGeometry = this._calculateFrameGeometry(this._elbowConfig);
            } else if (this._elbowConfig.style === 'segmented') {
                this._elbowGeometry = this._calculateSegmentedGeometry(this._elbowConfig);
            } else {
                this._elbowGeometry = this._calculateSimpleElbowGeometry(this._elbowConfig);
            }

            lcardsLog.debug(`[LCARdSElbow] Elbow config processed`, {
                type: this._elbowConfig.type,
                style: this._elbowConfig.style,
                geometry: this._elbowGeometry
            });
        } else {
            lcardsLog.warn(`[LCARdSElbow] No elbow config provided - using defaults`);
            this._elbowConfig = this._getDefaultElbowConfig();
            this._elbowGeometry = this._calculateSimpleElbowGeometry(this._elbowConfig);
        }

        // Manage viewport resize listener for CSS unit dimensions (vw/vh/clamp/calc)
        if (this._hasCssUnitDimensions && !this._cssUnitResizeHandler) {
            this._cssUnitResizeHandler = () => this.requestUpdate();
            window.addEventListener('resize', this._cssUnitResizeHandler, { passive: true });
        } else if (!this._hasCssUnitDimensions && this._cssUnitResizeHandler) {
            window.removeEventListener('resize', this._cssUnitResizeHandler);
            this._cssUnitResizeHandler = null;
        }

        // Initialize position-aware default colors
        this._initializeElbowDefaultColors();

        // A segment's own entity (segmented style): re-render when it changes
        if (this._initialized) this._subscribeSegmentEntities();

        // Handle symbiont changes when the card is already initialized.
        // Only fully unmount+remount for changes that require a new element:
        //   - enabled toggled
        //   - card.type changed (different element class)
        // All other symbiont property changes (position, imprint, custom_style)
        // take effect on the next render/HASS update without a remount.
        if (this._initialized) {
            const newEnabled  = !!config.symbiont?.enabled;
            const oldEnabled  = !!JSON.parse(this._lastSymbiontConfigJson || '{}')?.enabled;
            const newType     = config.symbiont?.card?.type   ?? null;
            const oldType     = JSON.parse(this._lastSymbiontConfigJson || '{}')?.card?.type ?? null;
            const needsRemount = newEnabled !== oldEnabled || newType !== oldType;

            if (needsRemount) {
                this._lastSymbiontConfigJson = JSON.stringify(config.symbiont);
                if (config.symbiont?.enabled) {
                    this._unmountSymbiontCard();
                    this._mountSymbiontCard();
                } else {
                    this._unmountSymbiontCard();
                }
            } else {
                // Non-structural change — update the cached JSON so the next
                // dirty-check has the right baseline without triggering a remount,
                // and re-apply imprint now: turning it off must remove the injected
                // styles (nothing else does), and a new colour shouldn't wait for
                // the next HASS update.
                this._lastSymbiontConfigJson = JSON.stringify(config.symbiont);
                if (this._symbiontElement) {
                    if (config.symbiont?.imprint?.enabled !== false) this._injectSymbiontImprintWithRetry();
                    else this._removeSymbiontImprint();
                }
            }
        }
    }

    /**
     * Called after CoreConfigManager processes config (async)
     * This is where we add provenance for dynamically-computed values
     * @protected
     */
    _onConfigUpdated() {
        lcardsLog.debug('[LCARdSElbow] _onConfigUpdated called - adding provenance for dynamic colors');

        // Track provenance for dynamically-added color fields
        // This runs AFTER CoreConfigManager has processed the config
        // and AFTER _initializeElbowDefaultColors() has added the color defaults
        this._trackColorProvenance();

        // Call parent
        super._onConfigUpdated();
    }

    /**
     * Track provenance for dynamically-added color values
     * Must be called AFTER _initializeElbowDefaultColors() has run
     * @private
     */
    _trackColorProvenance() {
        // Use _provenance (from CoreConfigManager result) not config.__provenance
        // This follows the same pattern as button/slider cards
        if (!this._provenance?.field_sources) {
            lcardsLog.warn('[LCARdSElbow] Cannot track color provenance - no _provenance.field_sources');
            return;
        }

        if (!this._elbowConfig) {
            lcardsLog.warn('[LCARdSElbow] Cannot track color provenance - no _elbowConfig');
            return;
        }

        let trackedCount = 0;

        // Track segment colors
        if (this._elbowConfig.segment?.color && typeof this._elbowConfig.segment.color === 'object') {
            Object.entries(this._elbowConfig.segment.color).forEach(([colorKey, tokenValue]) => {
                const fieldPath = `elbow.segment.color.${colorKey}`;

                // Check if this field already has provenance (from user config or card defaults)
                if (!this._provenance.field_sources[fieldPath]) {
                    this._provenance.field_sources[fieldPath] = {
                        layers: { card_defaults: tokenValue },
                        final: 'card_defaults'
                    };
                    trackedCount++;
                }
            });
        }

        // Track segmented mode colors
        if (this._elbowConfig.style === 'segmented' && this._elbowConfig.segments) {
            // Outer segment
            if (this._elbowConfig.segments.outer_segment?.color && typeof this._elbowConfig.segments.outer_segment.color === 'object') {
                Object.entries(this._elbowConfig.segments.outer_segment.color).forEach(([colorKey, tokenValue]) => {
                    const fieldPath = `elbow.segments.outer_segment.color.${colorKey}`;
                    if (!this._provenance.field_sources[fieldPath]) {
                        this._provenance.field_sources[fieldPath] = {
                            layers: { card_defaults: tokenValue },
                            final: 'card_defaults'
                        };
                        trackedCount++;
                    }
                });
            }

            // Inner segment
            if (this._elbowConfig.segments.inner_segment?.color && typeof this._elbowConfig.segments.inner_segment.color === 'object') {
                Object.entries(this._elbowConfig.segments.inner_segment.color).forEach(([colorKey, tokenValue]) => {
                    const fieldPath = `elbow.segments.inner_segment.color.${colorKey}`;
                    if (!this._provenance.field_sources[fieldPath]) {
                        this._provenance.field_sources[fieldPath] = {
                            layers: { card_defaults: tokenValue },
                            final: 'card_defaults'
                        };
                        trackedCount++;
                    }
                });
            }
        }

        if (trackedCount > 0) {
            lcardsLog.debug(`[LCARdSElbow] Tracked provenance for ${trackedCount} dynamically-added colors`);
        }
    }

    /**
     * Initialize position-aware default state-based colors for elbows
     * Sets card.color.background defaults based on elbow type and position
     * MUST override any button preset colors
     *
     * Token resolution strategy:
     * 1. Try component-specific: components.elbow.{type}.background.*
     * 2. Fall back to position-specific: components.elbow.{header|footer}.background.*
     * 3. Ultimate fallback handled in _getElbowColor()
     *
     * This allows themes to define colors for specific elbow types (e.g., diagonal-cap-left)
     * while falling back to header/footer defaults for standard elbows.
     *
     * @private
     */
    _initializeElbowDefaultColors() {
        if (!this._elbowConfig) {
            lcardsLog.debug('[LCARdSElbow] _initializeElbowDefaultColors: No elbow config, skipping');
            return;
        }

        // Get component metadata
        const component = this._getElbowComponent(this._elbowConfig.type);
        const position = component?.layout?.position || 'header';
        const componentType = this._elbowConfig.type; // e.g., 'diagonal-cap-left', 'header-left'

        lcardsLog.debug(`[LCARdSElbow] Initializing elbow colors for type: ${componentType}, position: ${position}`);

        // Try to get component-specific colors from theme first
        const themeManager = this._singletons?.themeManager || window.lcards?.core?.themeManager;

        let tokenBase;
        if (themeManager) {
            // Check if component-specific tokens exist
            const componentTokenPath = `components.elbow.${componentType}.background`;
            const hasComponentTokens = themeManager.getToken(`${componentTokenPath}.default`, null) !== null;

            if (hasComponentTokens) {
                // Use component-specific tokens
                tokenBase = `theme:${componentTokenPath}`;
                lcardsLog.debug(`[LCARdSElbow] Using component-specific tokens: ${componentTokenPath}`);
            } else {
                // Fall back to position-specific tokens
                // frame uses 'header' tokens as the nearest semantic match
                const positionForToken = (position === 'footer') ? 'footer' : 'header';
                const positionTokenPath = `components.elbow.${positionForToken}.background`;
                tokenBase = `theme:${positionTokenPath}`;
                lcardsLog.debug(`[LCARdSElbow] Falling back to position tokens: ${positionTokenPath}`);
            }
        } else {
            // No theme manager - use position-based tokens as fallback
            lcardsLog.warn('[LCARdSElbow] No theme manager available, using position-based tokens');
            const positionForToken = (position === 'footer') ? 'footer' : 'header';
            const positionTokenPath = `components.elbow.${positionForToken}.background`;
            tokenBase = `theme:${positionTokenPath}`;
        }

        // ALWAYS set elbow colors into segment.color - this is where elbows read from
        // Initialize segment structure if needed
        if (!this._elbowConfig.segment) this._elbowConfig.segment = {};

        // Create defaults object
        const colorDefaults = {
            default: `${tokenBase}.default`,
            active: `${tokenBase}.active`,
            inactive: `${tokenBase}.inactive`,
            unavailable: `${tokenBase}.unavailable`,
            hover: `${tokenBase}.hover`,
            pressed: `${tokenBase}.pressed`
        };

        // Merge defaults with user config (user values override defaults).
        // A plain colour string applies to every state and is kept as-is
        // (spreading it would turn 'alpha(...)' into per-character keys).
        // New objects avoid frozen object errors from HA config.
        const withDefaults = (existing) => (typeof existing === 'string' ? existing : { ...colorDefaults, ...(existing || {}) });

        this._elbowConfig.segment.color = withDefaults(this._elbowConfig.segment.color);

        // For segmented mode, also set into segments.outer_segment and segments.inner_segment
        if (this._elbowConfig.style === 'segmented') {
            if (!this._elbowConfig.segments) this._elbowConfig.segments = {};

            // Outer segment
            if (!this._elbowConfig.segments.outer_segment) this._elbowConfig.segments.outer_segment = {};
            this._elbowConfig.segments.outer_segment.color = withDefaults(this._elbowConfig.segments.outer_segment.color);

            // Inner segment
            if (!this._elbowConfig.segments.inner_segment) this._elbowConfig.segments.inner_segment = {};
            this._elbowConfig.segments.inner_segment.color = withDefaults(this._elbowConfig.segments.inner_segment.color);
        }

        // Segmented frames: no default for the inner ring. Without its own
        // inner_frame.color it is painted with the outer ring's colour
        // (_generateFrameSVG), as the schema says.

        lcardsLog.debug(`[LCARdSElbow] Set elbow segment color defaults:`, {
            type: componentType,
            position,
            tokenBase,
            segmentColor: this._elbowConfig.segment?.color
        });
    }

    /**
     * Override button style resolution to inject elbow-specific colors
     * @protected
     */
    _resolveButtonStyleSync() {
        // Call parent to do normal button style resolution
        super._resolveButtonStyleSync();

        // Now inject elbow colors AFTER parent resolution
        // This ensures elbow colors aren't overwritten by button presets
        this._injectElbowColors();
    }

    /**
     * Inject elbow-specific colors into the resolved button style
     * Called after button style resolution to ensure colors aren't overwritten
     * Extracts interaction styles (hover/pressed) from segment.color for dynamic state handling
     * @private
     */
    _injectElbowColors() {
        if (!this._elbowConfig || !this._buttonStyle) return;

        // When the elbow is in non-interactive (decorative) mode, suppress all
        // hover and pressed visual feedback so colour never changes on mouse-over.
        // Mirrors LCARdSButton._extractInteractionStyles().
        if (!isInteractive(this.config)) {
            this._elbowHoverStyle = null;
            this._elbowPressedStyle = null;
            this._elbowOuterHoverStyle = null;
            this._elbowOuterPressedStyle = null;
            this._elbowInnerHoverStyle = null;
            this._elbowInnerPressedStyle = null;
            return;
        }

        // Get theme manager for token resolution
        const themeManager = this._singletons?.themeManager;

        // Check if segmented or simple elbow
        const isSegmented = this._elbowConfig?.style === 'segmented';

        if (isSegmented) {
            // Extract interaction styles for OUTER segment from segments.outer_segment.color
            const outerColor = this._elbowConfig.segments?.outer_segment?.color;
            if (outerColor?.hover || outerColor?.pressed) {
                let hoverColor = outerColor.hover;
                let pressedColor = outerColor.pressed;

                // Resolve theme tokens
                if (hoverColor && typeof hoverColor === 'string' && hoverColor.startsWith('theme:')) {
                    const tokenPath = hoverColor.substring(6);
                    hoverColor = themeManager?.getToken(tokenPath) || hoverColor;
                }
                if (pressedColor && typeof pressedColor === 'string' && pressedColor.startsWith('theme:')) {
                    const tokenPath = pressedColor.substring(6);
                    pressedColor = themeManager?.getToken(tokenPath) || pressedColor;
                }

                this._elbowOuterHoverStyle = hoverColor ? { backgroundColor: hoverColor } : null;
                this._elbowOuterPressedStyle = pressedColor ? { backgroundColor: pressedColor } : null;

                lcardsLog.debug('[LCARdSElbow] Extracted outer segment interaction styles', {
                    hasHover: !!this._elbowOuterHoverStyle,
                    hasPressed: !!this._elbowOuterPressedStyle
                });
            }

            // Extract interaction styles for INNER segment from segments.inner_segment.color
            const innerColor = this._elbowConfig.segments?.inner_segment?.color;
            if (innerColor?.hover || innerColor?.pressed) {
                let hoverColor = innerColor.hover;
                let pressedColor = innerColor.pressed;

                // Resolve theme tokens
                if (hoverColor && typeof hoverColor === 'string' && hoverColor.startsWith('theme:')) {
                    const tokenPath = hoverColor.substring(6);
                    hoverColor = themeManager?.getToken(tokenPath) || hoverColor;
                }
                if (pressedColor && typeof pressedColor === 'string' && pressedColor.startsWith('theme:')) {
                    const tokenPath = pressedColor.substring(6);
                    pressedColor = themeManager?.getToken(tokenPath) || pressedColor;
                }

                this._elbowInnerHoverStyle = hoverColor ? { backgroundColor: hoverColor } : null;
                this._elbowInnerPressedStyle = pressedColor ? { backgroundColor: pressedColor } : null;

                lcardsLog.debug('[LCARdSElbow] Extracted inner segment interaction styles', {
                    hasHover: !!this._elbowInnerHoverStyle,
                    hasPressed: !!this._elbowInnerPressedStyle
                });
            }
        } else {
            // Simple elbow - extract from segment.color
            const segmentColor = this._elbowConfig.segment?.color;
            if (segmentColor?.hover || segmentColor?.pressed) {
                let hoverColor = segmentColor.hover;
                let pressedColor = segmentColor.pressed;

                // Resolve theme tokens
                if (hoverColor && typeof hoverColor === 'string' && hoverColor.startsWith('theme:')) {
                    const tokenPath = hoverColor.substring(6);
                    hoverColor = themeManager?.getToken(tokenPath) || hoverColor;
                }
                if (pressedColor && typeof pressedColor === 'string' && pressedColor.startsWith('theme:')) {
                    const tokenPath = pressedColor.substring(6);
                    pressedColor = themeManager?.getToken(tokenPath) || pressedColor;
                }

                this._elbowHoverStyle = hoverColor ? { backgroundColor: hoverColor } : null;
                this._elbowPressedStyle = pressedColor ? { backgroundColor: pressedColor } : null;

                lcardsLog.debug('[LCARdSElbow] Extracted simple segment interaction styles', {
                    hasHover: !!this._elbowHoverStyle,
                    hasPressed: !!this._elbowPressedStyle
                });
            }
        }
    }

    /**
     * First update lifecycle hook - register as elbow type and subscribe to theme entities
     * @protected
     */
    /** @override */
    _getOverlayType() {
        return 'elbow';
    }

    /** @override */
    _getOverlayTags() {
        const tags = ['elbow'];
        if (this.config.preset) {
            tags.push(this.config.preset);
        }
        if (this._entity) {
            tags.push('entity-based');
        }
        if (this.config.tags && Array.isArray(this.config.tags)) {
            tags.push(...this.config.tags);
        }
        return tags;
    }

    _handleFirstUpdate(changedProps) {
        // CRITICAL: Call parent implementation first to enable auto-sizing and background animations.
        // Registration now uses _getOverlayType()/_getOverlayTags() so the correct 'elbow' type
        // is registered by the parent call — no second registration needed here.
        super._handleFirstUpdate(changedProps);

        // Subscribe to theme input_number entities if configured to use them
        this._subscribeToThemeEntities();

        // A segment's own entity (segmented style): re-render when it changes
        this._subscribeSegmentEntities();

        // Note: alert-mode subscription is handled by the inherited
        // LCARdSButton._handleFirstUpdate() call above (this.requestUpdate()
        // on alert mode change repaints the elbow's theme-token-derived
        // bar/segment colors too — _getElbowColor() resolves tokens live).

        // Mount symbiont card if configured.
        // Seed _lastSymbiontConfigJson here so the dirty-check in setConfig
        // doesn't treat the first post-mount setConfig call (e.g. after an
        // edit-mode save) as a change and trigger a spurious unmount/remount.
        if (this.config?.symbiont?.enabled) {
            this._lastSymbiontConfigJson = JSON.stringify(this.config.symbiont);
            this._mountSymbiontCard();
        }
    }

    /**
     * Reconnect safety-net: if the symbiont should be mounted but isn't
     * (element lost during a disconnect/reconnect cycle or edit-mode transition),
     * re-mount it.  This supplements the dirty-check in setConfig and the
     * _attachSymbiontToContainer call in updated().
     * @override
     * @protected
     */
    async _onConnected() {
        super._onConnected();

        // Disconnect drops entity subscriptions; take the segments' back
        if (this._initialized) this._subscribeSegmentEntities();

        if (
            this.config?.symbiont?.enabled &&
            !this._symbiontElement &&
            !this._symbiontMounting &&
            this._initialized
        ) {
            lcardsLog.debug('[LCARdSElbow] Symbiont reconnect: re-mounting after disconnect/reconnect cycle');
            this._lastSymbiontConfigJson = JSON.stringify(this.config.symbiont);
            await this._mountSymbiontCard();
        }
    }

    /**
     * Elbows are decorative/structural elements and should not fire any action
     * by default (unlike buttons which default to toggle). Users can still
     * configure explicit tap/hold actions in YAML as normal.
     * @returns {Object} Default tap action configuration
     * @protected
     */
    _getDefaultTapAction() {
        return { action: 'none' };
    }

    /**
     * Subscribe to the entity of each segment of a segmented elbow, so a
     * segment's colour follows its own entity live (subscribeToEntity also makes
     * a change to it reach the core). The card's own entity already re-renders
     * the card.
     * @private
     */
    _subscribeSegmentEntities() {
        this._segmentEntityUnsubs.forEach(unsub => unsub());
        this._segmentEntityUnsubs = [];
        this._elbowSegmentEntities.clear();
        if (this._elbowConfig?.style !== 'segmented' || !this._elbowConfig.segments) return;
        const { outer_segment, inner_segment } = this._elbowConfig.segments;
        const ids = new Set([outer_segment?.entity, inner_segment?.entity].filter(Boolean));
        ids.delete(this.config?.entity);
        for (const id of ids) {
            this._segmentEntityUnsubs.push(this.subscribeToEntity(id, (_id, newState) => {
                this._elbowSegmentEntities.set(id, newState);
                this.requestUpdate();
            }));
        }
    }

    /**
     * Segments with their own actions or entity own their holds; the card-level
     * handler leaves those to them (taps it always leaves to segments).
     * @override
     * @protected
     */
    _getButtonActionOptions() {
        return { segmentsOwnHold: this._segmentsWithOwnInput().length > 0 };
    }

    /**
     * The segments of a segmented elbow that set their own actions or entity.
     * @returns {Array<[string, string, any]>} [segment key, path selector, validated segment]
     * @private
     */
    _segmentsWithOwnInput() {
        if (this._elbowConfig?.style !== 'segmented' || this._elbowConfig.type === 'frame') return [];
        const segs = this._elbowConfig.segments || {};
        return /** @type {Array<[string, string, any]>} */ ([['outer_segment', 'path.elbow-outer'], ['inner_segment', 'path.elbow-inner']]
            .filter(([key]) => segmentOwnsInput(segs[key]))
            .map(([key, sel]) => [key, sel, segs[key]]));
    }

    /**
     * Card actions on the elbow group, plus each segment's own: a segment that sets
     * actions or an entity runs its own tap/hold/double-tap actions (the card's
     * where it sets none) on its own entity (the card's entity when unset).
     * @override
     */
    _setupButtonActions() {
        super._setupButtonActions();

        this._segmentActionCleanups.forEach(cleanup => cleanup());
        this._segmentActionCleanups = [];
        if (!this.hass) return;

        for (const [key, selector, segment] of this._segmentsWithOwnInput()) {
            const element = /** @type {HTMLElement|null} */ (this.shadowRoot?.querySelector(selector));
            if (!element) continue;
            // the card-level handler skips taps (and holds) inside a segment
            element.setAttribute('data-lcards-segment', key);
            const { actions, entity } = segmentActions(segment, this.config, this._getDefaultTapAction());
            const soundOverride = this._cardSoundOverride();
            this._segmentActionCleanups.push(this._actionHandler.setupActions(element, actions, this.hass, /** @type {any} */ ({
                // card animations (on_tap, ...) run on the card, as for a tap anywhere on it
                elementId: `button-${this._cardGuid}`,
                getAnimationManager: () => this._singletons?.animationManager || window.lcards?.core?.animationManager,
                entity,
                getHass: () => this.hass,
                // hover feedback stays with the group
                disableHover: true,
                ...(Object.keys(soundOverride).length > 0 && { soundOverride })
            })));
        }
    }

    /**
     * Lit lifecycle - called after every render when DOM updates
     * Setup interactivity on the rendered elbow element
     * @public
     */
    updated(changedProps) {
        super.updated?.(changedProps);

        // Always re-setup interaction states after each render
        // This ensures handlers are attached to the current DOM element, not stale references
        const hasSimpleInteraction = this._elbowHoverStyle || this._elbowPressedStyle;
        const hasSegmentedInteraction = this._elbowOuterHoverStyle || this._elbowOuterPressedStyle ||
                                        this._elbowInnerHoverStyle || this._elbowInnerPressedStyle;

        // Guard on _elbowGeometry so we don't attempt setup before config has been processed.
        if ((hasSimpleInteraction || hasSegmentedInteraction) && this._elbowGeometry) {
            lcardsLog.debug('[LCARdSElbow] Re-setting up interactivity after render');
            this._setupElbowInteractivity();
        } else if (!hasSimpleInteraction && !hasSegmentedInteraction) {
            this._cleanupElbowInteractivity();
        }

        // Re-attach symbiont element after each render (Lit may recreate container div)
        if (this._symbiontElement) {
            this._attachSymbiontToContainer();
        }
    }

    /**
     * HASS update lifecycle hook - update theme dimensions if entities changed
     * @protected
     */
    /** Elbows have no style presets: their shape comes from elbow.type. @protected */
    _usesStylePresets() {
        return false;
    }

    /**
     * The theme's size helpers are read on every hass, and the card it holds is handed each one.
     * @returns {boolean}
     * @protected
     * @override
     */
    _needsEveryHass() {
        if (super._needsEveryHass() || this._symbiontElement) return true;
        const bindings = this._elbowConfig ? themeBindings(this._elbowConfig) : null;
        return !!bindings && Object.values(bindings).some(Boolean);
    }

    _handleHassUpdate(newHass, oldHass) {
        super._handleHassUpdate?.(newHass, oldHass);

        // Check if theme entities have changed
        this._updateThemeDimensionsFromHass();

        // Forward HASS to symbiont card
        if (this._symbiontElement) {
            this._applySymbiontHass(newHass);
        }
    }

    /**
     * Subscribe to theme input_number entities for dynamic updates
     * @private
     */
    _subscribeToThemeEntities() {
        if (!this.hass || !this._elbowConfig) return;

        // Simple segment, or either segment of a segmented elbow
        const bindings = themeBindings(this._elbowConfig);

        // Cleanup existing subscriptions
        this._unsubscribeThemeEntities();

        const useThemeHorizontal = bindings.horizontal;
        const useThemeVertical = bindings.vertical;

        if (useThemeHorizontal) {
            const entityId = 'input_number.lcars_horizontal';
            if (this.hass.states[entityId]) {
                lcardsLog.debug(`[LCARdSElbow] Subscribing to theme entity: ${entityId}`);
                // We'll update on HASS changes via _handleHassUpdate
                this._themeEntityUnsubscribes.push(() => {
                    lcardsLog.debug(`[LCARdSElbow] Unsubscribed from ${entityId}`);
                });
            } else {
                lcardsLog.warn(`[LCARdSElbow] Theme entity ${entityId} not found in HASS`);
            }
        }

        if (useThemeVertical) {
            const entityId = 'input_number.lcars_vertical';
            if (this.hass.states[entityId]) {
                lcardsLog.debug(`[LCARdSElbow] Subscribing to theme entity: ${entityId}`);
                // We'll update on HASS changes via _handleHassUpdate
                this._themeEntityUnsubscribes.push(() => {
                    lcardsLog.debug(`[LCARdSElbow] Unsubscribed from ${entityId}`);
                });
            } else {
                lcardsLog.warn(`[LCARdSElbow] Theme entity ${entityId} not found in HASS`);
            }
        }

        // Check if using theme angle
        const useThemeAngle = bindings.angle;
        if (useThemeAngle) {
            const entityId = 'input_number.lcars_elbow_angle';
            if (this.hass.states[entityId]) {
                lcardsLog.debug(`[LCARdSElbow] Subscribing to theme entity: ${entityId}`);
                // We'll update on HASS changes via _handleHassUpdate
                this._themeEntityUnsubscribes.push(() => {
                    lcardsLog.debug(`[LCARdSElbow] Unsubscribed from ${entityId}`);
                });
            } else {
                lcardsLog.warn(`[LCARdSElbow] Theme entity ${entityId} not found in HASS`);
            }
        }
    }

    /**
     * Unsubscribe from theme entities
     * @private
     */
    _unsubscribeThemeEntities() {
        this._themeEntityUnsubscribes.forEach(unsub => unsub());
        this._themeEntityUnsubscribes = [];
    }

    /**
     * Update theme dimensions from HASS state
     * @private
     */
    _updateThemeDimensionsFromHass() {
        if (!this.hass || !this._elbowConfig) return;

        // Simple segment, or either segment of a segmented elbow
        const bindings = themeBindings(this._elbowConfig);

        let dimensionsChanged = false;

        // Check horizontal (bar_height)
        if (bindings.horizontal) {
            const entity = this.hass.states['input_number.lcars_horizontal'];
            if (entity) {
                const newValue = parseFloat(entity.state);
                if (this._themeBarDimensions.horizontal !== newValue) {
                    this._themeBarDimensions.horizontal = newValue;
                    dimensionsChanged = true;
                    lcardsLog.debug(`[LCARdSElbow] Theme horizontal updated: ${newValue}px`);
                }
            }
        } else {
            this._themeBarDimensions.horizontal = null;
        }

        // Check vertical (bar_width)
        if (bindings.vertical) {
            const entity = this.hass.states['input_number.lcars_vertical'];
            if (entity) {
                const newValue = parseFloat(entity.state);
                if (this._themeBarDimensions.vertical !== newValue) {
                    this._themeBarDimensions.vertical = newValue;
                    dimensionsChanged = true;
                    lcardsLog.debug(`[LCARdSElbow] Theme vertical updated: ${newValue}px`);
                }
            }
        } else {
            this._themeBarDimensions.vertical = null;
        }

        // Check angle (diagonal_angle)
        if (bindings.angle) {
            const entity = this.hass.states['input_number.lcars_elbow_angle'];
            if (entity) {
                const newValue = parseFloat(entity.state);
                if (this._themeBarDimensions.angle !== newValue) {
                    this._themeBarDimensions.angle = newValue;
                    dimensionsChanged = true;
                    lcardsLog.debug(`[LCARdSElbow] Theme angle updated: ${newValue}°`);
                }
            }
        } else {
            this._themeBarDimensions.angle = null;
        }

        // Recalculate geometry if dimensions changed
        if (dimensionsChanged) {
            lcardsLog.debug(`[LCARdSElbow] Recalculating geometry due to theme entity changes`);

            // Recalculate based on type/style
            if (this._elbowConfig.type === 'frame') {
                this._elbowGeometry = this._calculateFrameGeometry(this._elbowConfig);
            } else if (this._elbowConfig.style === 'segmented') {
                this._elbowGeometry = this._calculateSegmentedGeometry(this._elbowConfig);
            } else {
                this._elbowGeometry = this._calculateSimpleElbowGeometry(this._elbowConfig);
            }

            // Update background animation inset when geometry changes (for 'auto' inset)
            const bgConfig = this.config?.background_animation;
            if (this._backgroundRenderer && bgConfig && !Array.isArray(bgConfig) && bgConfig.inset === 'auto') {
                this._backgroundRenderer.updateInset(this._resolveBackgroundAnimationInset('auto'));
            }

            this.requestUpdate();
        }
    }

    /**
     * Override button's segment animation setup - elbows don't use button segments
     * @protected
     */
    _setupSegmentAnimations() {
        // Elbow cards render their own SVG geometry, not button segments
        // Skip button's segment animation setup to avoid warnings
        return;
    }

    /**
     * Resolve background animation inset for elbow cards.
     * `'auto'` computes the correct inset from elbow bar geometry,
     * framing the canvas inside the LCARS bars.
     *
     * @param {Object|string|null} rawInset - Raw inset value from config
     * @returns {{ top: number, right: number, bottom: number, left: number }}
     * @protected
     */
    _resolveBackgroundAnimationInset(rawInset) {
        if (rawInset !== 'auto') {
            return super._resolveBackgroundAnimationInset(rawInset);
        }

        // The open content area inside the arms (the symbiont container uses the same)
        const inset = this._elbowContentInsets();
        lcardsLog.debug('[LCARdSElbow] Resolved background animation inset from geometry', inset);
        return inset;
    }

    /**
     * The space the elbow's arms take from each card edge (where its open content
     * area starts), from the current geometry and the type's arm layout: open
     * types have no side arm, contained types have both, bar types none at all.
     * @returns {{ top: number, right: number, bottom: number, left: number }}
     * @private
     */
    _elbowContentInsets() {
        const g = this._elbowGeometry;
        const type = this._elbowConfig?.type;
        const layout = this._getElbowComponent(type)?.layout || {};
        return elbowContentInsets(g, { type, position: layout.position, side: layout.side });
    }

    /**
     * Disconnect callback - cleanup theme entity subscriptions
     * @public
     */
    disconnectedCallback() {
        this._unsubscribeThemeEntities();

        // Note: alert-mode unsubscribe is handled by the inherited
        // LCARdSButton.disconnectedCallback() via the super call below.

        // Clean up viewport resize listener
        if (this._cssUnitResizeHandler) {
            window.removeEventListener('resize', this._cssUnitResizeHandler);
            this._cssUnitResizeHandler = null;
        }

        // Unmount symbiont card
        this._unmountSymbiontCard();

        // Clean up interaction event listeners
        if (this._elbowInteractivityCleanup) {
            this._elbowInteractivityCleanup();
            this._elbowInteractivityCleanup = null;
        }
        if (this._elbowOuterInteractivityCleanup) {
            this._elbowOuterInteractivityCleanup();
            this._elbowOuterInteractivityCleanup = null;
        }
        if (this._elbowInnerInteractivityCleanup) {
            this._elbowInnerInteractivityCleanup();
            this._elbowInnerInteractivityCleanup = null;
        }
        this._segmentActionCleanups.forEach(cleanup => cleanup());
        this._segmentActionCleanups = [];

        super.disconnectedCallback();
    }

    /**
     * Returns the container element as the host for the canvas texture overlay.
     *
     * The elbow card renders its SVG inside the button's `.button-container` wrapper
     * (inherited from `_renderButtonContent()`), which already has
     * `position: relative; width: 100%; height: 100%` — exactly what the absolutely-
     * positioned canvas overlay requires.  There is no separate `.elbow-container`
     * element created by any Lit template, so targeting it always returns null and
     * silently skips canvas creation.  We therefore target `.button-container`
     * directly, matching the parent class default.
     *
     * @override
     * @returns {HTMLElement|null}
     * @protected
     */
    _getTextureHostEl() {
        return this.renderRoot?.querySelector('.button-texture-host')
            ?? this.renderRoot?.querySelector('.button-container')
            ?? null;
    }

    /**
     * Elbow cards always support shape_texture, regardless of whether a `component:`
     * key appears in the config.  LCARdSButton._supportsShapeTexture() blocks textures
     * when `config.component` is truthy (because button components provide their own
     * SVG rendering pipeline).  For the elbow card, texture markup is injected explicitly
     * via `_generateTextureMarkup(width, height, {}, elbowPath)` in the elbow renderer,
     * so the `component:` restriction does not apply here.
     *
     * @override
     * @returns {boolean}
     * @protected
     */
    _supportsShapeTexture() {
        return !this._processedSvg && !this.config?.svg;
    }

    // ──────────────────────────────────────────────────────────────
    // Component Lookup Helpers
    //
    // Use ComponentManager (single source of truth) so that
    // third-party packs with custom elbow types work automatically.
    // Fall back to the static registry if core is not yet ready.
    // ──────────────────────────────────────────────────────────────

    /**
     * Get an elbow component by type via ComponentManager.
     * @param {string} type - Elbow type name (e.g. 'header-left')
     * @returns {Object|undefined}
     * @private
     */
    _getElbowComponent(type) {
        const cm = window.lcards?.core?.componentManager;
        if (!cm) {
            lcardsLog.warn('[LCARdSElbow] ComponentManager not ready — component lookup failed for:', type);
            return undefined;
        }
        return cm.getComponent(type);
    }

    /**
     * Get all registered elbow type names via ComponentManager.
     * @returns {string[]}
     * @private
     */
    _getElbowTypeNames() {
        const cm = window.lcards?.core?.componentManager;
        if (!cm) {
            lcardsLog.warn('[LCARdSElbow] ComponentManager not ready — defaulting elbow type to header-left');
            return ['header-left'];
        }
        return cm.getComponentsByType('elbow');
    }

    /**
     * Validate and normalize elbow configuration
     * @param {Object} elbowConfig - Raw elbow config from card config
     * @returns {Object} Validated elbow configuration
     * @private
     */
    _validateElbowConfig(elbowConfig) {
        // Reset CSS unit flag — will be set if any CSS length string is found below
        this._hasCssUnitDimensions = false;

        // Get valid types from core component registry
        const validTypes = this._getElbowTypeNames();
        const type = validTypes.includes(elbowConfig.type)
            ? elbowConfig.type
            : 'header-left';

        if (!validTypes.includes(elbowConfig.type)) {
            lcardsLog.warn(`[LCARdSElbow] Invalid elbow type "${elbowConfig.type}", defaulting to "header-left". Valid types: ${validTypes.join(', ')}`);
        }

        // Get valid styles from the component's features
        const component = this._getElbowComponent(type);
        const validStyles = component?.features || ['simple'];
        const style = validStyles.includes(elbowConfig.style) ? elbowConfig.style : validStyles[0];

        if (elbowConfig.style && !validStyles.includes(elbowConfig.style)) {
            lcardsLog.warn(`[LCARdSElbow] Invalid style "${elbowConfig.style}" for type "${type}". Valid styles: ${validStyles.join(', ')}. Defaulting to "${validStyles[0]}"`);
        }

        // ── Frame type: entirely different config structure ───────────────────────
        if (type === 'frame') {
            const fc = elbowConfig.frame || {};
            // Lengths are px numbers or CSS lengths (measured now and again at
            // render time, so viewport units follow resizes).
            if (frameLengthValues(fc).some(v => isCssLengthString(v))) this._hasCssUnitDimensions = true;
            const frameConfig = parseFrameConfig(fc, style, (v) => this._framePx(v));
            this._rawFrameConfig = fc;

            return {
                type,
                style,
                // Preserve user-authored segment block so elbow.segment.color survives
                // into _initializeElbowDefaultColors (which reads existingSegmentColors from it).
                // Shallow-clone so _initializeElbowDefaultColors can write .color onto it
                // (HA config objects are frozen/non-extensible).
                segment:  elbowConfig.segment ? { ...elbowConfig.segment } : null,
                segments: null,
                frame: frameConfig,
                colors: elbowConfig.colors || {}
            };
        }

        // ── Standard elbow (non-frame) ────────────────────────────────────────────
        // Parse segment configuration
        let segmentConfig;

        if (style === 'simple') {
            // Simple style: single segment
            const segment = elbowConfig.segment || {};

            // Parse bar dimensions - support 'theme' keyword and CSS unit strings
            let bar_width = segment.bar_width;
            let bar_height = segment.bar_height;

            // Store the raw value for later resolution
            if (bar_width === 'theme' || bar_width === 'input_number.lcars_vertical') {
                // Will be resolved dynamically from HASS state
                bar_width = 'theme';
            } else if (isCssLengthString(bar_width)) {
                // CSS length expression (vw/vh/clamp/calc/etc.) — preserve for runtime resolution
                this._hasCssUnitDimensions = true;
            } else {
                bar_width = this._parseUnit(bar_width ?? 90);
            }

            if (bar_height === 'theme' || bar_height === 'input_number.lcars_horizontal') {
                // Will be resolved dynamically from HASS state
                bar_height = 'theme';
            } else if (isCssLengthString(bar_height)) {
                this._hasCssUnitDimensions = true;
            } else if (bar_height !== undefined) {
                bar_height = this._parseUnit(bar_height);
            } else {
                // Default: same as bar_width
                bar_height = bar_width;
            }

            // Parse outer curve — keywords are passed through for geometry resolution
            const OUTER_CURVE_KEYWORDS = ['auto', 'arm_width', 'arm_height', 'arm_max', 'arm_min', 'arm_fill'];
            let outer_curve = segment.outer_curve;
            if (outer_curve === undefined || OUTER_CURVE_KEYWORDS.includes(outer_curve)) {
                outer_curve = outer_curve ?? 'auto'; // preserve keyword; normalize undefined → 'auto'
            } else if (isCssLengthString(outer_curve)) {
                this._hasCssUnitDimensions = true;
            } else {
                outer_curve = this._parseUnit(outer_curve);
            }

            // Parse inner curve — keywords pass through; defaults to 'auto' (outer_curve / 2)
            const INNER_CURVE_KEYWORDS = ['auto', 'arm_width', 'arm_height', 'arm_max', 'arm_min', 'arm_fill'];
            let inner_curve;
            if (segment.inner_curve !== undefined) {
                if (INNER_CURVE_KEYWORDS.includes(segment.inner_curve)) {
                    inner_curve = segment.inner_curve; // preserve keyword for geometry resolution
                } else if (isCssLengthString(segment.inner_curve)) {
                    this._hasCssUnitDimensions = true;
                    inner_curve = segment.inner_curve;
                } else {
                    inner_curve = this._parseUnit(segment.inner_curve);
                }
            }
            // undefined → 'auto' (LCARS formula outer / 2) resolved in _calculateSimpleElbowGeometry

            // Parse outer_curve_clamp — 'card' (default), 'none', or explicit px number
            let outer_curve_clamp = segment.outer_curve_clamp ?? 'card';
            if (outer_curve_clamp !== 'card' && outer_curve_clamp !== 'none') {
                outer_curve_clamp = this._parseUnit(outer_curve_clamp);
            }

            // Parse diagonal angle (for diagonal-cap variants) - support 'theme' keyword
            let diagonal_angle;
            if (segment.diagonal_angle === 'theme' || segment.diagonal_angle === 'input_number.lcars_elbow_angle') {
                // Will be resolved dynamically from HASS state
                diagonal_angle = 'theme';
            } else if (segment.diagonal_angle !== undefined) {
                diagonal_angle = parseFloat(segment.diagonal_angle);
            }

            segmentConfig = {
                bar_width,
                bar_height,
                outer_curve,
                inner_curve,
                outer_curve_clamp,
                diagonal_angle,
                color: segment.color
            };

        } else {
            // Segmented style: outer and inner segments. Each keeps its own
            // entity and actions (its colour and taps follow that entity; the
            // deprecated entity_id is read as entity).
            const parseSegment = (seg) => {
                if (!seg) return null;
                const isCss = (v) => {
                    const css = isCssLengthString(v);
                    if (css) this._hasCssUnitDimensions = true;
                    return css;
                };
                const out = {
                    bar_width: parseSegmentBar(seg.bar_width, 'input_number.lcars_vertical', isCss),
                    bar_height: seg.bar_height ? parseSegmentBar(seg.bar_height, 'input_number.lcars_horizontal', isCss) : undefined, // unset: bar_width
                    outer_curve: this._parseOuterCurveKeyword(seg.outer_curve),
                    inner_curve: this._parseInnerCurveKeyword(seg.inner_curve),
                    outer_curve_clamp: this._parseClamp(seg.outer_curve_clamp),
                    diagonal_angle: (seg.diagonal_angle === 'theme' || seg.diagonal_angle === 'input_number.lcars_elbow_angle') ? 'theme'
                        : (seg.diagonal_angle !== undefined ? parseFloat(seg.diagonal_angle) : undefined),
                    color: seg.color,
                    entity: segmentEntity(seg)
                };
                for (const key of SEGMENT_ACTION_KEYS) {
                    if (seg[key]) out[key] = seg[key];
                }
                return out;
            };
            segmentConfig = {
                gap: this._parseUnit(elbowConfig.segments?.gap ?? 4),
                outer_segment: parseSegment(elbowConfig.segments?.outer_segment), // the frame
                inner_segment: parseSegment(elbowConfig.segments?.inner_segment)  // the content area
            };
        }

        return {
            type,
            style,
            segment: style === 'simple' ? segmentConfig : null,
            segments: style === 'segmented' ? segmentConfig : null,
            colors: elbowConfig.colors || {}
        };
    }

    /**
     * Get default elbow configuration from schema
     * @returns {Object} Default elbow config
     * @private
     */
    _getDefaultElbowConfig() {
        // Get defaults from schema for consistency
        const schema = getElbowSchema({
            availablePresets: [],
            positionEnum: []
        });

        const segmentDefaults = schema.properties.elbow.properties.segment.default || {
            bar_width: 90,
            outer_curve: 'auto'
        };

        // Through the same parsing as a configured elbow (bar_height = bar_width, ...)
        return this._validateElbowConfig({
            type: 'header-left',
            style: 'simple',
            segment: { ...segmentDefaults }
        });
    }

    /**
     * Calculate elbow geometry for simple style
     * @param {Object} config - Validated elbow configuration
     * @returns {Object} Computed geometry for rendering
     * @private
     */
    _calculateSimpleElbowGeometry(config) {
        const { type, segment } = config;

        // Resolve theme values to actual dimensions
        let bar_width = segment.bar_width;
        let bar_height = segment.bar_height;
        let outer_curve = segment.outer_curve;
        let inner_curve = segment.inner_curve;
        const curveClamp = segment.outer_curve_clamp ?? 'card';
        let diagonal_angle = segment.diagonal_angle ?? 45; // Default 45° angle

        // Resolve bar_width (vertical dimension in LCARS)
        if (bar_width === 'theme') {
            bar_width = this._themeBarDimensions?.vertical ?? 90;
            lcardsLog.debug(`[LCARdSElbow] Resolved bar_width from theme: ${bar_width}px`);
        }

        // Resolve bar_height (horizontal dimension in LCARS)
        if (bar_height === 'theme') {
            bar_height = this._themeBarDimensions?.horizontal ?? 90;
            lcardsLog.debug(`[LCARdSElbow] Resolved bar_height from theme: ${bar_height}px`);
        }

        // Resolve outer_curve keyword modes.
        // Arc radius keyword formulas. The render-time clamp (card viewport) is the
        // only hard safety net — the keywords below let users choose the aesthetic:
        //
        // 'auto' / 'arm_width'  → bar_width / 2          (LCARS classic; large sweeping arc)
        // 'arm_height'          → bar_height / 2          (arc based on horizontal arm)
        // 'arm_max'             → max(w,h) / 2            (sweeping arc — same as auto when bar_width > bar_height)
        // 'arm_min'             → min(w,h) / 2            (arc based on thinner arm; tiny with asymmetric bars)
        // 'arm_fill'            → max(w,h)                (maximum arc; fills entire dominant arm)
        if (outer_curve === 'auto' || outer_curve === 'arm_width') {
            outer_curve = bar_width / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated outer_curve (arm_width): ${outer_curve}px`);
        } else if (outer_curve === 'arm_height') {
            outer_curve = bar_height / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated outer_curve (arm_height): ${outer_curve}px`);
        } else if (outer_curve === 'arm_max') {
            outer_curve = Math.max(bar_width, bar_height) / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated outer_curve (arm_max): ${outer_curve}px`);
        } else if (outer_curve === 'arm_min') {
            outer_curve = Math.min(bar_width, bar_height) / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated outer_curve (arm_min): ${outer_curve}px`);
        } else if (outer_curve === 'arm_fill') {
            outer_curve = Math.max(bar_width, bar_height);
            lcardsLog.debug(`[LCARdSElbow] Calculated outer_curve (arm_fill): ${outer_curve}px`);
        }

        // Resolve inner_curve: keyword modes, the LCARS formula (outer / 2) for 'auto', and
        // unset: concentric, so a thin bar keeps one width round the bend (concentricInnerCurve)
        if (inner_curve === undefined) {
            inner_curve = concentricInnerCurve(outer_curve, bar_width, bar_height);
        } else if (inner_curve === 'auto') {
            inner_curve = outer_curve / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated LCARS inner_curve: ${inner_curve}px`);
        } else if (inner_curve === 'arm_width') {
            inner_curve = bar_width / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated inner_curve (arm_width): ${inner_curve}px`);
        } else if (inner_curve === 'arm_height') {
            inner_curve = bar_height / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated inner_curve (arm_height): ${inner_curve}px`);
        } else if (inner_curve === 'arm_max') {
            inner_curve = Math.max(bar_width, bar_height) / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated inner_curve (arm_max): ${inner_curve}px`);
        } else if (inner_curve === 'arm_min') {
            inner_curve = Math.min(bar_width, bar_height) / 2;
            lcardsLog.debug(`[LCARdSElbow] Calculated inner_curve (arm_min): ${inner_curve}px`);
        } else if (inner_curve === 'arm_fill') {
            inner_curve = Math.max(bar_width, bar_height);
            lcardsLog.debug(`[LCARdSElbow] Calculated inner_curve (arm_fill): ${inner_curve}px`);
        }

        // Resolve diagonal_angle
        if (diagonal_angle === 'theme') {
            diagonal_angle = this._themeBarDimensions?.angle ?? 45;
            lcardsLog.debug(`[LCARdSElbow] Resolved diagonal_angle from theme: ${diagonal_angle}°`);
        }

        return {
            type,  // Full type string (e.g., 'header-left', 'corner-inset-left', etc.)
            horizontal: bar_width,
            vertical: bar_height,
            outerRadius: outer_curve,
            innerRadius: inner_curve,
            curveClamp,
            diagonalAngle: diagonal_angle
        };
    }

    /**
     * Calculate segmented elbow geometry (Picard-style double elbow)
     *
     * Creates two concentric elbows with a gap between them.
     * Each segment has 4 parameters: bar_width, bar_height, outer_curve, inner_curve
     * Sensible defaults provided for all optional parameters.
     *
     * @param {Object} config - Validated elbow configuration
     * @returns {Object} Computed segment geometries
     * @private
     */
    _calculateSegmentedGeometry(config) {
        const { type, segments } = config;

        if (!segments || !segments.outer_segment || !segments.inner_segment) {
            lcardsLog.error(`[LCARdSElbow] Segmented style requires outer_segment and inner_segment config`);
            return null;
        }

        const { gap, outer_segment, inner_segment } = segments;

        // Validate required parameters
        if (!outer_segment.bar_width) {
            lcardsLog.error(`[LCARdSElbow] outer_segment.bar_width is required`);
            return null;
        }
        if (!inner_segment.bar_width) {
            lcardsLog.error(`[LCARdSElbow] inner_segment.bar_width is required`);
            return null;
        }

        // 'theme' binds bar_width to input_number.lcars_vertical and bar_height
        // (which defaults to bar_width, keyword and all) to lcars_horizontal; 90 until
        // the helper exists, as in the simple style.
        const themeW = (v) => (v === 'theme' ? (this._themeBarDimensions?.vertical ?? 90) : v);
        const themeH = (v) => (v === 'theme' ? (this._themeBarDimensions?.horizontal ?? 90) : v);

        // === OUTER SEGMENT ===
        // Apply defaults
        const outerHorizontal = themeW(outer_segment.bar_width);
        const outerVertical = themeH(outer_segment.bar_height ?? outer_segment.bar_width);
        const outerSegmentOuterRadius = (() => {
            const oc = outer_segment.outer_curve;
            if (oc === undefined || oc === 'auto' || oc === 'arm_width') return outerHorizontal / 2;
            if (oc === 'arm_height') return outerVertical / 2;
            if (oc === 'arm_max') return Math.max(outerHorizontal, outerVertical) / 2;
            if (oc === 'arm_min') return Math.min(outerHorizontal, outerVertical) / 2;
            if (oc === 'arm_fill') return Math.max(outerHorizontal, outerVertical);
            return oc;
        })();
        const outerSegmentInnerRadius = (() => {
            const ic = outer_segment.inner_curve;
            if (ic === undefined) return concentricInnerCurve(outerSegmentOuterRadius, outerHorizontal, outerVertical);
            if (ic === 'auto') return outerSegmentOuterRadius / 2;
            if (ic === 'arm_width') return outerHorizontal / 2;
            if (ic === 'arm_height') return outerVertical / 2;
            if (ic === 'arm_max') return Math.max(outerHorizontal, outerVertical) / 2;
            if (ic === 'arm_min') return Math.min(outerHorizontal, outerVertical) / 2;
            if (ic === 'arm_fill') return Math.max(outerHorizontal, outerVertical);
            return ic;
        })();
        let outerDiagonalAngle = outer_segment.diagonal_angle ?? 45;

        // Resolve theme angle if needed
        if (outerDiagonalAngle === 'theme') {
            outerDiagonalAngle = this._themeBarDimensions?.angle ?? 45;
            lcardsLog.debug(`[LCARdSElbow] Resolved outer diagonal_angle from theme: ${outerDiagonalAngle}°`);
        }

        // === INNER SEGMENT ===
        // Apply defaults
        const innerHorizontal = themeW(inner_segment.bar_width);
        const innerVertical = themeH(inner_segment.bar_height ?? inner_segment.bar_width);

        // Default for inner outer_curve: concentric calculation (falls back to outerInner - gap)
        const innerSegmentOuterRadius = (() => {
            const oc = inner_segment.outer_curve;
            if (oc === undefined) return Math.max(0, outerSegmentInnerRadius - gap);
            if (oc === 'auto' || oc === 'arm_width') return innerHorizontal / 2;
            if (oc === 'arm_height') return innerVertical / 2;
            if (oc === 'arm_max') return Math.max(innerHorizontal, innerVertical) / 2;
            if (oc === 'arm_min') return Math.min(innerHorizontal, innerVertical) / 2;
            if (oc === 'arm_fill') return Math.max(innerHorizontal, innerVertical);
            return oc;
        })();

        // Default for inner inner_curve: LCARS formula; with the concentric outer curve,
        // a thin band stays one even width round the corner (concentricInnerCurve)
        const innerSegmentInnerRadius = (() => {
            const ic = inner_segment.inner_curve;
            if (ic === undefined && inner_segment.outer_curve === undefined) return concentricInnerCurve(innerSegmentOuterRadius, innerHorizontal, innerVertical);
            if (ic === undefined || ic === 'auto') return innerSegmentOuterRadius / 2;
            if (ic === 'arm_width') return innerHorizontal / 2;
            if (ic === 'arm_height') return innerVertical / 2;
            if (ic === 'arm_max') return Math.max(innerHorizontal, innerVertical) / 2;
            if (ic === 'arm_min') return Math.min(innerHorizontal, innerVertical) / 2;
            if (ic === 'arm_fill') return Math.max(innerHorizontal, innerVertical);
            return ic;
        })();
        let innerDiagonalAngle = inner_segment.diagonal_angle ?? outerDiagonalAngle;

        // Resolve theme angle if needed
        if (innerDiagonalAngle === 'theme') {
            innerDiagonalAngle = this._themeBarDimensions?.angle ?? outerDiagonalAngle;
            lcardsLog.debug(`[LCARdSElbow] Resolved inner diagonal_angle from theme: ${innerDiagonalAngle}°`);
        }

        // Get position and side from component layout metadata
        const component = this._getElbowComponent(type);
        const position = component?.layout?.position || 'header';
        const side = component?.layout?.side || 'left';

        // Calculate positioning offset for inner segment
        // header-left: inner is right+down from outer
        // header-right: inner is down from outer (no x offset)
        // footer-left: inner is right from outer (no y offset)
        // footer-right: inner has no offset (overlaps at corner)
        const innerOffset = {
            x: side === 'left' ? (outerHorizontal + gap) : 0,
            y: position === 'header' ? (outerVertical + gap) : 0
        };

        lcardsLog.debug(`[LCARdSElbow] Segmented geometry:`, {
            gap,
            outer_segment: {
                bar_width: outerHorizontal,
                bar_height: outerVertical,
                outer_curve: outerSegmentOuterRadius,
                inner_curve: outerSegmentInnerRadius
            },
            inner_segment: {
                bar_width: innerHorizontal,
                bar_height: innerVertical,
                outer_curve: innerSegmentOuterRadius,
                inner_curve: innerSegmentInnerRadius
            },
            offset: innerOffset
        });

        return {
            type,
            outer: {
                horizontal: outerHorizontal,
                vertical: outerVertical,
                outerRadius: outerSegmentOuterRadius,
                innerRadius: outerSegmentInnerRadius,
                curveClamp: outer_segment.outer_curve_clamp ?? 'card',
                diagonalAngle: outerDiagonalAngle,
                color: outer_segment.color
            },
            inner: {
                horizontal: innerHorizontal,
                vertical: innerVertical,
                outerRadius: innerSegmentOuterRadius,
                innerRadius: innerSegmentInnerRadius,
                curveClamp: inner_segment.outer_curve_clamp ?? 'card',
                diagonalAngle: innerDiagonalAngle,
                color: inner_segment.color
            },
            gap,
            offset: innerOffset
        };
    }

    /**
     * Calculate frame geometry from a validated frame config.
     * Simply lifts the already-parsed `config.frame` data into the `_elbowGeometry`
     * shape so all geometry consumers can read it via `g.type === 'frame'`.
     * @param {Object} config - Validated elbow config (type === 'frame')
     * @returns {Object} Frame geometry object
     * @private
     */
    _calculateFrameGeometry(config) {
        const fc = config.frame;
        if (!fc) return null;

        const geom = {
            type:    'frame',
            sides:   fc.sides,
            corners: fc.corners
        };

        // Segmented (double-ring) — mirrors _calculateSegmentedGeometry's .outer/.inner/.gap
        if (config.style === 'segmented' && fc.segments) {
            geom.inner = fc.segments.inner;
            geom.gap   = fc.segments.gap;
        }

        return geom;
    }

    // ============================================================================
    // Zone system — LCARdSCard._calculateZones override + helpers
    // ============================================================================

    /**
     * Override of LCARdSCard._calculateZones — populate this._zones for the elbow.
     *
     * Derives zones from this._elbowGeometry (already available before rendering).
     * Zone names can be referenced in text field `zone:` config keys.
     *
     * Simple/segmented elbow zone names:
     *   vertical_bar, horizontal_bar, body  (simple)
     *   outer_vertical_bar, inner_vertical_bar, outer_horizontal_bar,
     *   inner_horizontal_bar, body  (segmented)
     * Frame zone names:
     *   top, bottom, left, right, body
     *
     * @param {number} width
     * @param {number} height
     * @protected
     */
    _calculateZones(width, height) {
        const g = this._getResolvedGeometry(width, height);
        if (!g) return;

        // 'full' zone — the entire card surface — emitted for every elbow type so
        // that text fields using zone: full always have a well-defined target,
        // regardless of which preset is active.
        this._zones.set('full', { bounds: { x: 0, y: 0, width, height } });

        if (g.type === 'frame') {
            this._calculateFrameZones(width, height, g);
            return;
        }

        // Bar types (bar-slant-*, bar-parallelogram): the whole card is the bar, so
        // text sits on the bar itself rather than in an open area beside L-shaped arms.
        if (String(this._elbowConfig?.type ?? '').startsWith('bar-')) {
            this._zones.set('body', { bounds: { x: 0, y: 0, width, height } });
            return;
        }

        const component = this._getElbowComponent(this._elbowConfig?.type);
        const position  = component?.layout?.position || 'header';
        const side      = component?.layout?.side     || 'left';

        if (this._elbowConfig?.style === 'segmented') {
            this._calculateSegmentedElbowZones(width, height, g, position, side);
        } else {
            this._calculateSimpleElbowZones(width, height, g, position, side);
        }

        lcardsLog.debug('[LCARdSElbow] _calculateZones:', this._zones);
    }

    /**
     * Populate this._zones for a simple (L-shaped) elbow.
     *
     * Handles four distinct side values:
     *   'left' / 'right' — standard L-corner elbows (one vertical bar)
     *   'open'           — pure horizontal bar, no vertical bar
     *   'contained'      — two symmetric vertical bars with a cap between them
     *
     * @param {number} width
     * @param {number} height
     * @param {Object} g        - Simple elbow geometry
     * @param {string} position - 'header' | 'footer'
     * @param {string} side     - 'left' | 'right' | 'open' | 'contained'
     * @private
     */
    _calculateSimpleElbowZones(width, height, g, position, side) {
        const hw = g.horizontal; // sidebar / vertical bar width
        const bh = g.vertical;   // top/bottom bar height

        // ── Open preset: full-width horizontal bar, no vertical bar ──────────
        // header-open / footer-open are pure horizontal rectangles.  Any hw
        // offset would produce phantom zones that don't exist in the shape.
        if (side === 'open') {
            const hbY   = position === 'header' ? 0    : (height - bh);
            const bodyY = position === 'header' ? bh   : 0;
            this._zones.set('horizontal_bar', { bounds: { x: 0, y: hbY,   width,          height: bh          } });
            this._zones.set('body',           { bounds: { x: 0, y: bodyY, width,          height: height - bh } });
            return;
        }

        // ── Contained preset: two symmetric vertical bars + cap between them ─
        // header-contained / footer-contained have identical left and right bars
        // of thickness hw each.  A single 'vertical_bar' zone would be ambiguous;
        // use explicit left_bar / right_bar instead.
        if (side === 'contained') {
            const innerW = Math.max(0, width - 2 * hw);
            const hbY    = position === 'header' ? 0    : (height - bh);
            const bodyY  = position === 'header' ? bh   : 0;
            this._zones.set('left_bar',       { bounds: { x: 0,          y: 0,     width: hw,     height              } });
            this._zones.set('right_bar',      { bounds: { x: width - hw, y: 0,     width: hw,     height              } });
            this._zones.set('horizontal_bar', { bounds: { x: hw,         y: hbY,   width: innerW, height: bh          } });
            this._zones.set('body',           { bounds: { x: hw,         y: bodyY, width: innerW, height: height - bh } });
            return;
        }

        // ── Standard L-corner presets (side === 'left' or 'right') ───────────
        // vertical_bar — the thick arm running the full card height.
        // Also emit a directional alias (left_bar / right_bar) so users can use
        // the more descriptive name without breaking existing vertical_bar configs.
        const vbX = side === 'left' ? 0 : (width - hw);
        this._zones.set('vertical_bar', { bounds: { x: vbX, y: 0, width: hw, height } });
        this._zones.set(side === 'left' ? 'left_bar' : 'right_bar', { bounds: { x: vbX, y: 0, width: hw, height } });

        // horizontal_bar — the cap across the top or bottom
        const hbY = position === 'header' ? 0 : (height - bh);
        const hbX = side === 'left' ? hw : 0;
        this._zones.set('horizontal_bar', { bounds: { x: hbX, y: hbY, width: width - hw, height: bh } });

        // body — open content area (clear of bars)
        const bodyX = side === 'left' ? hw : 0;
        const bodyY = position === 'header' ? bh : 0;
        this._zones.set('body', { bounds: { x: bodyX, y: bodyY, width: width - hw, height: height - bh } });
    }

    /**
     * Populate this._zones for a segmented (Picard-style double-ring) elbow.
     * @param {number} width
     * @param {number} height
     * @param {Object} g        - Segmented elbow geometry
     * @param {string} position - 'header' | 'footer'
     * @param {string} side     - 'left' | 'right'
     * @private
     */
    _calculateSegmentedElbowZones(width, height, g, position, side) {
        const outerHw = g.outer.horizontal;
        const outerBh = g.outer.vertical;
        const innerHw = g.inner.horizontal;
        const innerBh = g.inner.vertical;
        const gap     = g.gap ?? 0;
        const totalHw = outerHw + gap + innerHw;
        const totalBh = outerBh + gap + innerBh;

        // outer vertical bar
        const outerVbX = side === 'left' ? 0 : (width - outerHw);
        this._zones.set('outer_vertical_bar', { bounds: { x: outerVbX, y: 0, width: outerHw, height } });

        // horizontal bars — calculated first so innerHbY is available for inner_vertical_bar below
        const outerHbY    = position === 'header' ? 0              : (height - outerBh);
        // outer_horizontal_bar starts immediately past the outer vertical bar
        const outerHorzX  = side === 'left' ? outerHw : 0;
        const outerHorzW  = width - outerHw;
        this._zones.set('outer_horizontal_bar', { bounds: { x: outerHorzX, y: outerHbY, width: outerHorzW, height: outerBh } });

        // inner_horizontal_bar starts past both vertical bars
        const innerHbY    = position === 'header' ? (outerBh + gap) : (height - totalBh);
        const innerHorzX  = side === 'left' ? totalHw : 0;
        const innerHorzW  = width - totalHw;
        this._zones.set('inner_horizontal_bar', { bounds: { x: innerHorzX, y: innerHbY, width: innerHorzW, height: innerBh } });

        // inner vertical bar — starts where the inner horizontal bar starts (does not extend
        // into the horizontal bar region, unlike the outer vertical bar which spans full height)
        const innerVbX = side === 'left' ? (outerHw + gap) : (width - totalHw);
        const innerVbY = position === 'header' ? innerHbY : 0;
        const innerVbH = position === 'header' ? (height - innerHbY) : innerHbY;
        this._zones.set('inner_vertical_bar', { bounds: { x: innerVbX, y: innerVbY, width: innerHw, height: innerVbH } });

        // body
        const bodyX = side === 'left' ? totalHw : 0;
        const bodyY = position === 'header' ? totalBh : 0;
        this._zones.set('body', { bounds: { x: bodyX, y: bodyY, width: width - totalHw, height: height - totalBh } });
    }

    /**
     * Populate this._zones for a frame elbow.
     * @param {number} width
     * @param {number} height
     * @param {Object} g - Frame geometry
     * @private
     */
    _calculateFrameZones(width, height, g) {
        const sides = g.sides || {};
        const topH    = sides.top?.enabled    ? (sides.top.thickness    ?? 0) : 0;
        const bottomH = sides.bottom?.enabled ? (sides.bottom.thickness ?? 0) : 0;
        const leftW   = sides.left?.enabled   ? (sides.left.thickness   ?? 0) : 0;
        const rightW  = sides.right?.enabled  ? (sides.right.thickness  ?? 0) : 0;

        if (topH    > 0) this._zones.set('top',    { bounds: { x: 0,             y: 0,              width,          height: topH    } });
        if (bottomH > 0) this._zones.set('bottom', { bounds: { x: 0,             y: height - bottomH, width,        height: bottomH } });
        if (leftW   > 0) this._zones.set('left',   { bounds: { x: 0,             y: 0,              width: leftW,   height          } });
        if (rightW  > 0) this._zones.set('right',  { bounds: { x: width - rightW, y: 0,             width: rightW,  height          } });

        this._zones.set('body', { bounds: {
            x: leftW, y: topH,
            width:  width  - leftW - rightW,
            height: height - topH  - bottomH
        }});
    }

    /**
     * Parse CSS unit value to number (pixels)
     *
     * Note: This is intentionally kept as a local method rather than using a shared
     * utility to ensure stable behavior independent of parent class changes and to
     * maintain encapsulation of elbow-specific configuration parsing.
     *
     * @param {string|number} value - Value with or without unit
     * @returns {number} Numeric value in pixels
     * @private
     */
    _parseUnit(value) {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
            const parsed = parseFloat(value);
            return isNaN(parsed) ? 0 : parsed;
        }
        return 0;
    }

    /**
     * A frame length in px: CSS lengths (clamp(), vw, calc(), ...) are measured,
     * anything else goes through _parseUnit.
     * @param {unknown} value
     * @returns {number}
     * @private
     */
    _framePx(value) {
        return isCssLengthString(value) ? measureCssLength(/** @type {string} */ (value)) : this._parseUnit(/** @type {any} */ (value));
    }

    /**
     * Parse a dimension value, preserving CSS length strings for deferred runtime resolution.
     * Sets _hasCssUnitDimensions if a CSS length string is detected.
     * @param {number|string} value
     * @returns {number|string}
     * @private
     */
    _parseDimPreservingCss(value) {
        if (isCssLengthString(value)) {
            this._hasCssUnitDimensions = true;
            return value;
        }
        return this._parseUnit(value);
    }

    /**
     * Parse an outer_curve value, preserving keyword strings so geometry functions can
     * resolve them. Keywords (auto, arm_width, arm_height, arm_min, arm_fill) pass through
     * unchanged; CSS expressions are preserved for runtime resolution; other values are
     * parsed as numbers.
     * @param {number|string|undefined} value
     * @returns {number|string|undefined}
     * @private
     */
    _parseOuterCurveKeyword(value) {
        if (value === undefined) return undefined;
        const KEYWORDS = ['auto', 'arm_width', 'arm_height', 'arm_max', 'arm_min', 'arm_fill'];
        if (typeof value === 'string' && KEYWORDS.includes(value)) return value;
        return this._parseDimPreservingCss(value);
    }

    _parseInnerCurveKeyword(value) {
        if (value === undefined) return undefined;
        const KEYWORDS = ['auto', 'arm_width', 'arm_height', 'arm_max', 'arm_min', 'arm_fill'];
        if (typeof value === 'string' && KEYWORDS.includes(value)) return value;
        return this._parseDimPreservingCss(value);
    }

    _parseClamp(value) {
        if (value === undefined || value === 'card') return 'card';
        if (value === 'none') return 'none';
        return this._parseUnit(value); // explicit px number
    }

    /**
     * Resolve a dimension value at render time.
     * CSS length strings are measured via a DOM probe; other values pass through unchanged
     * (numbers stay numbers; 'theme'/'auto' are left for geometry functions to handle).
     * @param {number|string} value
     * @returns {number|string}
     * @private
     */
    _resolveDimForGeometry(value) {
        if (isCssLengthString(value)) return measureCssLength(value);
        return value;
    }

    /**
     * Return geometry for the current elbow, resolving any CSS unit dimensions to pixels.
     * When no CSS unit dimensions are present this is a cheap identity return.
     * When CSS unit dimensions are present the appropriate geometry function is re-called
     * with all CSS strings replaced by measured pixel values so the rendered path is
     * always correct regardless of viewport size.
     *
     * Frame elbows re-parse elbow.frame with the CSS lengths measured again.
     *
     * @param {number} _width  - Card render width (unused; reserved for future container-query support)
     * @param {number} _height - Card render height (unused; reserved for future container-query support)
     * @returns {Object|null}
     * @private
     */
    _getResolvedGeometry(_width, _height) {
        if (!this._hasCssUnitDimensions) return this._elbowGeometry;
        if (!this._elbowConfig) return this._elbowGeometry;

        if (this._elbowConfig.type === 'frame') {
            if (!this._rawFrameConfig) return this._elbowGeometry;
            const frame = parseFrameConfig(this._rawFrameConfig, this._elbowConfig.style, (v) => this._framePx(v));
            return this._calculateFrameGeometry({ ...this._elbowConfig, frame });
        }

        if (this._elbowConfig.style === 'segmented') {
            const resolveSegment = (seg) => {
                if (!seg) return null;
                return {
                    ...seg,
                    bar_width:   this._resolveDimForGeometry(seg.bar_width),
                    bar_height:  seg.bar_height  !== undefined ? this._resolveDimForGeometry(seg.bar_height)  : undefined,
                    outer_curve: seg.outer_curve !== undefined ? this._resolveDimForGeometry(seg.outer_curve) : undefined,
                    inner_curve: seg.inner_curve !== undefined ? this._resolveDimForGeometry(seg.inner_curve) : undefined
                };
            };
            const resolvedConfig = {
                ...this._elbowConfig,
                segments: {
                    ...this._elbowConfig.segments,
                    outer_segment: resolveSegment(this._elbowConfig.segments?.outer_segment),
                    inner_segment: resolveSegment(this._elbowConfig.segments?.inner_segment)
                }
            };
            return this._calculateSegmentedGeometry(resolvedConfig);
        }

        if (this._elbowConfig.style === 'simple' || !this._elbowConfig.style) {
            const seg = this._elbowConfig.segment;
            if (!seg) return this._elbowGeometry;
            const resolvedSeg = {
                ...seg,
                bar_width:   this._resolveDimForGeometry(seg.bar_width),
                bar_height:  seg.bar_height  !== undefined ? this._resolveDimForGeometry(seg.bar_height)  : undefined,
                outer_curve: seg.outer_curve !== undefined ? this._resolveDimForGeometry(seg.outer_curve) : seg.outer_curve,
                inner_curve: seg.inner_curve !== undefined ? this._resolveDimForGeometry(seg.inner_curve) : undefined
            };
            return this._calculateSimpleElbowGeometry({ ...this._elbowConfig, segment: resolvedSeg });
        }

        return this._elbowGeometry;
    }

    /**
     * Remove the hover/pressed listeners of every elbow part.
     * @private
     */
    _cleanupElbowInteractivity() {
        for (const key of ['_elbowInteractivityCleanup', '_elbowOuterInteractivityCleanup', '_elbowInnerInteractivityCleanup']) {
            if (this[key]) {
                this[key]();
                this[key] = null;
            }
        }
    }

    /**
     * Setup elbow interactivity for hover and pressed states
     * Uses base class method for consistent interaction handling
     * @private
     */
    _setupElbowInteractivity() {
        // The nodes stay across renders (morphMarkup), so listeners from an earlier
        // setup that no longer applies are not thrown away with them
        this._cleanupElbowInteractivity();
        const isSegmented = this._elbowConfig?.style === 'segmented';

        if (isSegmented) {
            // Setup interactivity for OUTER segment
            const elbowOuter = /** @type {HTMLElement|null} */ (this.shadowRoot?.querySelector('.elbow-outer'));
            if (elbowOuter && (this._elbowOuterHoverStyle || this._elbowOuterPressedStyle)) {
                lcardsLog.debug('[LCARdSElbow] Setting up outer segment interactivity', {
                    hasHoverStyle: !!this._elbowOuterHoverStyle,
                    hasPressedStyle: !!this._elbowOuterPressedStyle,
                    hoverColor: this._elbowOuterHoverStyle?.backgroundColor
                });

                // Clean up previous listeners
                if (this._elbowOuterInteractivityCleanup) {
                    this._elbowOuterInteractivityCleanup();
                }

                this._elbowOuterInteractivityCleanup = this._setupBaseInteractivity(elbowOuter, {
                    hoverStyle: this._elbowOuterHoverStyle,
                    pressedStyle: this._elbowOuterPressedStyle,
                    getRestoreColor: () => this._getElbowColor('outer', this._elbowConfig.segments?.outer_segment)
                });
            }

            // Setup interactivity for INNER segment
            const elbowInner = /** @type {HTMLElement|null} */ (this.shadowRoot?.querySelector('.elbow-inner'));
            if (elbowInner && (this._elbowInnerHoverStyle || this._elbowInnerPressedStyle)) {
                lcardsLog.debug('[LCARdSElbow] Setting up inner segment interactivity', {
                    hasHoverStyle: !!this._elbowInnerHoverStyle,
                    hasPressedStyle: !!this._elbowInnerPressedStyle,
                    hoverColor: this._elbowInnerHoverStyle?.backgroundColor
                });

                // Clean up previous listeners
                if (this._elbowInnerInteractivityCleanup) {
                    this._elbowInnerInteractivityCleanup();
                }

                this._elbowInnerInteractivityCleanup = this._setupBaseInteractivity(elbowInner, {
                    hoverStyle: this._elbowInnerHoverStyle,
                    pressedStyle: this._elbowInnerPressedStyle,
                    getRestoreColor: () => this._getElbowColor('inner', this._elbowConfig.segments?.inner_segment)
                });
            }
        } else {
            // Simple elbow - single segment
            const elbowBg = /** @type {HTMLElement|null} */ (this.shadowRoot?.querySelector('.elbow-bg'));

            if (!elbowBg) {
                // In the update() call that fires immediately after firstUpdated(), Lit has
                // already set _mountResolved = true and run _handleFirstUpdate, but the DOM
                // still reflects the *previous* render (the lcards-loading placeholder) because
                // the re-render triggered by requestUpdate() inside _handleFirstUpdate hasn't
                // committed yet.  Detect this by checking for the loading element; the true
                // re-render will call updated() again and find .elbow-bg successfully.
                if (this.shadowRoot?.querySelector('.lcards-loading')) {
                    lcardsLog.debug('[LCARdSElbow] .elbow-bg not yet in DOM - card still in loading state');
                } else {
                    lcardsLog.warn('[LCARdSElbow] Cannot setup interactivity - .elbow-bg element not found');
                }
                return;
            }

            lcardsLog.debug('[LCARdSElbow] Setting up simple elbow interactivity', {
                hasHoverStyle: !!this._elbowHoverStyle,
                hasPressedStyle: !!this._elbowPressedStyle,
                hoverColor: this._elbowHoverStyle?.backgroundColor,
                elementClass: elbowBg?.className
            });

            // Clean up previous listeners
            if (this._elbowInteractivityCleanup) {
                this._elbowInteractivityCleanup();
            }

            // Use base class method to setup interactivity
            this._elbowInteractivityCleanup = this._setupBaseInteractivity(elbowBg, {
                hoverStyle: this._elbowHoverStyle,
                pressedStyle: this._elbowPressedStyle,
                getRestoreColor: () => this._getElbowColor()
            });
        }
    }

    /**
     * Resolve color value with state-based support and theme token resolution
     * Uses base class method for consistent color resolution across all cards
     * @param {string|Object} colorValue - Color value (string or state object)
     * @param {string} [currentState] - Current button/entity state (not used, kept for compatibility)
     * @returns {string} Resolved CSS color value
     * @private
     */

    /**
     * Override to also pre-evaluate Jinja2/JS templates in `config.elbow`.
     * The button base covers `config.style`; this adds the elbow-specific sub-tree.
     * @returns {Promise<boolean>} whether any template result changed
     * @override
     */
    async _processCustomTemplates() {
        // Pre-evaluate templates in elbow-specific config paths before the button's
        // super call resolves colours synchronously.
        let evaluated = false;
        if (this.config.elbow) {
            evaluated = await this._preEvaluateStyleTemplates(this.config.elbow, 'elbow');
        }
        // A template evaluated here counts as a change, as the button's own style ones do
        return (await super._processCustomTemplates()) || !!evaluated;
    }

    /**
     * Get the background color for the elbow (or a specific segment)
     * Uses state-aware color resolution with rule patch support
     * @param {string|null} [segmentType] - Optional segment type ('outer' or 'inner' for segmented mode)
     * @param {Object} [segmentConfig] - Optional segment configuration object
     * @returns {string} CSS background color
     * @private
     */
    _getElbowColor(segmentType = null, segmentConfig = null) {
        // Get current button state for state-aware color resolution
        const state = this._classifyEntityState();

        // Segmented mode: the segment's own colour (a state map follows the segment's
        // entity when it sets one, else the card's entity)
        if (segmentType && segmentConfig?.color) {
            let resolvedColor;
            if (segmentConfig.entity) {
                // ranges_attribute / state_attribute belong to the card's entity, so
                // the segment's entity is matched on its own state
                const segEntity = this._elbowSegmentEntities.get(segmentConfig.entity)
                    ?? this.getEntityState(segmentConfig.entity);
                resolvedColor = this._resolveTemplateValue(resolveStateColor({
                    actualState: segEntity?.state,
                    classifiedState: this._classifyEntityState(segEntity || { state: 'unavailable' }),
                    colorConfig: segmentConfig.color
                }));
            } else {
                resolvedColor = this._resolveStateValue({
                    actualState: this._entity?.state,
                    classifiedState: state,
                    colorConfig: segmentConfig.color
                });
            }
            if (resolvedColor) {
                const resolved = this._resolveColorValue(resolvedColor);
                if (resolved) return resolved;
            }
        }

        // Priority 1: Simple elbow - check segment.color from elbow config
        if (this._elbowConfig?.segment?.color) {
            const actualEntityState = this._entity?.state;
            const resolvedColor = this._resolveStateValue({
                actualState: actualEntityState,
                classifiedState: state,
                colorConfig: this._elbowConfig.segment.color
            });
            if (resolvedColor) {
                const resolved = this._resolveColorValue(resolvedColor);
                if (resolved) return resolved;
            }
        }

        // Priority 2: Explicit color override in elbow.colors.background (legacy support)
        if (this._elbowConfig?.colors?.background) {
            const actualEntityState = this._entity?.state;
            const resolvedColor = this._resolveStateValue({
                actualState: actualEntityState,
                classifiedState: state,
                colorConfig: this._elbowConfig.colors.background
            });
            if (resolvedColor) {
                const resolved = this._resolveColorValue(resolvedColor);
                if (resolved) return resolved;
            }
        }

        // Priority 3: Button style state-based colors (includes presets, config.style, rules)
        // Position-aware defaults are set in _initializeElbowDefaultColors()
        if (this._buttonStyle?.card?.color?.background) {
            const actualEntityState = this._entity?.state;
            const stateColor = this._resolveStateValue({
                actualState: actualEntityState,
                classifiedState: state,
                colorConfig: this._buttonStyle.card.color.background
            });

            lcardsLog.debug(`[LCARdSElbow] _getElbowColor - state: ${state}, actualState: ${actualEntityState}`);
            lcardsLog.debug(`[LCARdSElbow] _getElbowColor - colorConfig:`, this._buttonStyle.card.color.background);
            lcardsLog.debug(`[LCARdSElbow] _getElbowColor - resolvedStateColor:`, stateColor);

            if (stateColor) {
                const resolved = this._resolveColorValue(stateColor);
                lcardsLog.debug(`[LCARdSElbow] _getElbowColor - final resolved:`, resolved);
                if (resolved) return resolved;
            }
        }

        // Priority 4: Final fallback
        lcardsLog.warn('[LCARdSElbow] _getElbowColor - using final fallback color');
        return 'var(--lcars-orange, #FF9900)';
    }

    /**
     * Generate SVG path for the LCARS elbow shape
     *
     * The elbow path creates an L-shaped figure with a curved corner.
     * It's constructed as a single closed path that includes:
     * - The horizontal bar (along top or bottom edge)
     * - The curved corner (quarter circle arc)
     * - The vertical bar (along left or right edge)
     *
     * @param {number} width - Total button width
     * @param {number} height - Total button height
     * @returns {string} SVG path data string
     * @private
     */
    _generateElbowPath(width, height) {
        const g = this._elbowGeometry;
        if (!g) return '';

        const { position, side, horizontal, vertical, outerRadius, innerRadius, diagonalAngle } = g;

        // Clamp the outer radius.
        // 'card' (default): min(card_w, card_h) — prevents arc tangent from leaving the SVG viewBox.
        // 'none': no clamp; the SVG's overflow:hidden clips any overflow. Use for consistent
        //         paired elbows regardless of card height differences (issue #361 fix).
        // number: explicit px ceiling — hard cap independent of card or arm dimensions.
        const curveClamp = g.curveClamp ?? 'card';
        const maxOuterRadius = curveClamp === 'none'   ? Infinity
                             : typeof curveClamp === 'number' ? curveClamp
                             : Math.min(width, height); // 'card'
        const clampedOuterRadius = Math.max(0, Math.min(outerRadius, maxOuterRadius));

        // Scale inner radius proportionally with the outer clamp so the ratio (e.g. 2:1 for
        // auto inner_curve) is preserved. The offset model (subtract the same absolute delta)
        // breaks the ratio — e.g. auto inner=32.5 with outer clamped 65→40 would give 7.5
        // instead of the expected 20 (= clamped_outer / 2).
        // A uniform bend (inner = outer less the bar, as concentricInnerCurve gives for thin
        // bars) keeps its thickness instead, so the band does not pinch when clamped.
        const bar = Math.max(Number(horizontal) || 0, Number(vertical) || 0);
        const uniform = outerRadius > bar && Math.abs((outerRadius - innerRadius) - bar) < 0.5;
        const clampedInnerRadius = outerRadius <= 0 ? 0
            : uniform ? concentricInnerCurve(clampedOuterRadius, horizontal, vertical)
            : Math.max(0, innerRadius * (clampedOuterRadius / outerRadius));

        // Get component from registry using the full type
        const elbowType = g.type;
        const component = this._getElbowComponent(elbowType);

        if (!component || !component.pathGenerator) {
            lcardsLog.error(`[LCARdSElbow] No path generator for type: ${elbowType}`);
            return '';
        }

        // Pass geometry and container dimensions to generator
        const generatorConfig = {
            geometry: {
                type: elbowType,
                horizontal,
                vertical,
                outerRadius: clampedOuterRadius,
                innerRadius: clampedInnerRadius,
                diagonalAngle: diagonalAngle ?? 45  // Pass diagonal angle through
            },
            container: { width, height }
        };

        return component.pathGenerator(generatorConfig);
    }

    /**
     * Generate the elbow button SVG
     * Overrides the parent to render elbow shape instead of button
     * @param {number} width - SVG width
     * @param {number} height - SVG height
     * @param {Object} config - Button configuration
     * @returns {string} SVG markup string
     * @protected
     */
    _generateButtonSVG(width, height, config) {
        // Route to frame rendering if type is 'frame'
        if (this._elbowConfig?.type === 'frame') {
            return this._generateFrameSVG(width, height, config);
        }

        // Route to segmented rendering if style is 'segmented'
        if (this._elbowConfig?.style === 'segmented') {
            return this._generateSegmentedElbowSVG(width, height, config);
        }

        // Simple elbow rendering
        // Get elbow color (state-aware)
        const backgroundColor = this._getElbowColor();

        // Generate the elbow path.
        // When CSS unit dimensions are present (vw/vh/clamp/calc), resolve them to pixels
        // at render time via _generateSegmentPath's temp-geometry pattern, which matches
        // how _generateSegmentedElbowSVG already handles this for segmented elbows.
        let elbowPath;
        if (this._hasCssUnitDimensions) {
            const rg = this._getResolvedGeometry(width, height);
            elbowPath = rg
                ? this._generateSegmentPath(
                    width, height,
                    rg.horizontal, rg.vertical,
                    rg.outerRadius, rg.innerRadius,
                    rg.diagonalAngle,
                    rg.type,
                    rg.curveClamp ?? 'card'
                  )
                : this._generateElbowPath(width, height);
        } else {
            elbowPath = this._generateElbowPath(width, height);
        }

        if (!elbowPath) {
            // Fallback to parent rendering if no elbow geometry
            return super._generateButtonSVG(width, height, config);
        }

        // Rebuild zone map so text field 'zone:' routing and editor zone dropdowns work.
        this._rebuildZones(width, height);

        // Get button state for text color
        const buttonState = this._buttonStyle?._currentState || this._classifyEntityState();
        const actualEntityState = this._entity?.state;

        // Text color: text.default.color.{state}
        // Try actual entity state first (e.g., "heat"), then fall back to classified state (e.g., "inactive")
        const textColor = this._resolveStateValue({
            actualState: actualEntityState,
            classifiedState: buttonState,
            colorConfig: this._buttonStyle?.text?.default?.color,
            fallback: 'var(--lcars-font-color, #000000)'
        });

        // Font properties
        const fontSize = this._buttonStyle?.text?.default?.font_size || '14px';
        const fontWeight = this._buttonStyle?.text?.default?.font_weight || 'bold';
        const fontFamily = this._buttonStyle?.text?.default?.font_family || "'LCARS', 'Antonio', sans-serif";

        // Process icon if present
        let iconData = { markup: '', widthUsed: 0 };
        if (this._processedIcon) {
            const iconArea = this._processedIcon?.area || 'none';
            if (iconArea !== 'none') {
                iconData = this._generateAreaBasedIconMarkup(this._processedIcon, width, height);
            } else {
                iconData = this._generateFlexibleIconMarkup(this._processedIcon, width, height);
            }
        }

        // Check if we're in icon-only mode
        const iconOnly = this._processedIcon?.iconOnly && this._processedIcon?.show;

        // Generate shape texture layer
        const textureMarkup = this._generateTextureMarkup(width, height, {}, elbowPath);

        // Compose SVG
        const _elbowCursor = this.config.style?.cursor
            ?? (!isInteractive(this.config) ? 'default' : 'pointer');
        const svgString = `
            <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
                <g data-button-id="elbow"
                   data-overlay-id="button"
                   class="elbow-group"
                   style="pointer-events: visiblePainted; cursor: ${_elbowCursor};">
                    <!-- Elbow background shape -->
                    <path
                        class="elbow-bg button-clickable"
                        d="${elbowPath}"
                        fill="${backgroundColor}"
                        style="pointer-events: all;"
                    />
                    ${textureMarkup}
                    ${iconData.markup}
                </g>
            </svg>
        `.trim();

        return this._injectZoneText(svgString, width, height, iconOnly);
    }

    /**
     * Generate segmented (Picard-style) elbow button SVG
     * Renders two concentric elbows with a gap between them
     * @param {number} width - SVG width
     * @param {number} height - SVG height
     * @param {Object} config - Button configuration
     * @returns {string} SVG markup string
     * @private
     */
    _generateSegmentedElbowSVG(width, height, config) {
        // Calculate segmented geometry (resolving any CSS unit dimensions at render time)
        const segmentGeom = this._hasCssUnitDimensions
            ? this._getResolvedGeometry(width, height)
            : this._calculateSegmentedGeometry(this._elbowConfig);

        if (!segmentGeom) {
            lcardsLog.error(`[LCARdSElbow] Failed to calculate segmented geometry`);
            return super._generateButtonSVG(width, height, config);
        }

        const { type, outer, inner, offset, gap } = segmentGeom;

        // Rebuild zone map for text field 'zone:' routing and editor zone dropdowns.
        this._rebuildZones(width, height);

        // Get colors for outer and inner segments using state-aware resolution
        const outerSegmentConfig = this._elbowConfig.segments.outer_segment;
        const innerSegmentConfig = this._elbowConfig.segments.inner_segment;

        const outerColor = this._getElbowColor('outer', outerSegmentConfig);
        const innerColor = this._getElbowColor('inner', innerSegmentConfig);

        // Generate outer segment path (larger elbow)
        const outerPath = this._generateSegmentPath(
            width, height,
            outer.horizontal, outer.vertical,
            outer.outerRadius, outer.innerRadius,
            outer.diagonalAngle,
            type,
            outer.curveClamp ?? 'card'
        );

        // Compute clamped outer segment inner_curve so the inner segment's concentric
        // outer_curve derives from the post-clamp value, not the pre-clamp geometry.
        // This mirrors the logic inside _generateSegmentPath.
        const outerClampSpec = outer.curveClamp ?? 'card';
        const outerMaxOR = outerClampSpec === 'none' ? Infinity
            : typeof outerClampSpec === 'number' ? outerClampSpec
            : Math.min(width, height);
        const outerClampedOR = Math.max(0, Math.min(outer.outerRadius, outerMaxOR));
        const outerClampedIR = outer.outerRadius > 0
            ? Math.max(0, outer.innerRadius * (outerClampedOR / outer.outerRadius))
            : 0;

        // When inner outer_curve is undefined (concentric), cascade from the clamped outer
        // inner_curve so the gap between segments is visually uniform through the curve bend.
        const innerOCConfigIsUndefined = innerSegmentConfig.outer_curve === undefined;
        const innerOuterRadiusForPath = innerOCConfigIsUndefined
            ? Math.max(0, outerClampedIR - gap)
            : inner.outerRadius;

        // When inner inner_curve is also unset, derive it from the cascaded outer_curve:
        // concentric, so a thin band keeps one width round the bend (concentricInnerCurve);
        // an explicit 'auto' keeps the 2:1 LCARS ratio.
        const innerICUnset = innerSegmentConfig.inner_curve === undefined;
        const innerICIsAuto = innerICUnset || innerSegmentConfig.inner_curve === 'auto';
        const innerInnerRadiusForPath = (innerOCConfigIsUndefined && innerICUnset)
            ? concentricInnerCurve(innerOuterRadiusForPath, inner.horizontal, inner.vertical)
            : (innerOCConfigIsUndefined && innerICIsAuto)
                ? innerOuterRadiusForPath / 2
                : inner.innerRadius;

        // Generate inner segment path (smaller elbow)
        // The inner segment must fit within the outer segment's content area
        // Reduce width by outer horizontal bar + gap
        // Reduce height by outer vertical bar + gap
        const innerWidth = width - (outer.horizontal + gap);
        const innerHeight = height - (outer.vertical + gap);

        // When inner OC is concentric, propagate the outer segment's clamp mode so the inner
        // segment doesn't apply an independent secondary clamp on top of the cascaded value.
        // e.g. outer clamp='none' should mean the inner also renders without clamping.
        const innerPathClamp = innerOCConfigIsUndefined
            ? outerClampSpec
            : (inner.curveClamp ?? 'card');

        const innerPath = this._generateSegmentPath(
            innerWidth, innerHeight,
            inner.horizontal, inner.vertical,
            innerOuterRadiusForPath, innerInnerRadiusForPath,
            inner.diagonalAngle,
            type,
            innerPathClamp
        );

        // Process icon and text (same as simple elbow)
        let iconData = { markup: '', widthUsed: 0 };
        if (this._processedIcon) {
            const iconArea = this._processedIcon?.area || 'none';
            if (iconArea !== 'none') {
                iconData = this._generateAreaBasedIconMarkup(this._processedIcon, width, height);
            } else {
                iconData = this._generateFlexibleIconMarkup(this._processedIcon, width, height);
            }
        }

        const iconOnly = this._processedIcon?.iconOnly && this._processedIcon?.show;

        // Shape texture, clipped to both segments (the inner one moved to where it is drawn)
        const textureMarkup = this._generateTextureMarkup(width, height, {},
            `${outerPath} ${translatePath(innerPath, offset.x, offset.y)}`.trim());

        // Compose segmented SVG with two elbow paths
        const _elbowCursor = this.config.style?.cursor
            ?? (!isInteractive(this.config) ? 'default' : 'pointer');
        const svgString = `
            <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
                <g data-button-id="elbow"
                   data-overlay-id="button"
                   class="elbow-group segmented-elbow"
                   style="pointer-events: visiblePainted; cursor: ${_elbowCursor};">
                    <!-- Outer segment (larger) -->
                    <path
                        class="elbow-outer button-clickable"
                        data-overlay-id="outer-segment"
                        d="${outerPath}"
                        fill="${outerColor}"
                        style="pointer-events: all;"
                    />
                    <!-- Inner segment (smaller) -->
                    <g transform="translate(${offset.x}, ${offset.y})">
                        <path
                            class="elbow-inner button-clickable"
                            data-overlay-id="inner-segment"
                            d="${innerPath}"
                            fill="${innerColor}"
                            style="pointer-events: all;"
                        />
                    </g>
                    ${textureMarkup}
                    ${iconData.markup}
                </g>
            </svg>
        `.trim();

        return this._injectZoneText(svgString, width, height, iconOnly);
    }

    // ──────────────────────────────────────────────────────────────
    // Frame rendering — rectangular ring (2–4 sided border)
    // ──────────────────────────────────────────────────────────────

    /**
     * Build a rounded-rectangle SVG path segment.
     *
     * @param {number} x1  - Left edge
     * @param {number} y1  - Top edge
     * @param {number} x2  - Right edge
     * @param {number} y2  - Bottom edge
     * @param {number} tlR - Top-left corner radius
     * @param {number} trR - Top-right corner radius
     * @param {number} brR - Bottom-right corner radius
     * @param {number} blR - Bottom-left corner radius
     * @param {boolean} clockwise - true = CW (solid fill), false = CCW (hole)
     * @returns {string} SVG path data fragment (no leading M/Z required from caller)
     * @private
     */
    /**
     * Draw a CW rounded-rectangle path (sweep=1 arcs).
     * Used for the outer boundary of a frame ring.
     * @private
     */
    _roundedRectPath(x1, y1, x2, y2, tlR, trR, brR, blR) {
        const w = x2 - x1, h = y2 - y1;
        if (w <= 0 || h <= 0) return '';
        const mx = w / 2, my = h / 2;
        const c = (r) => Math.max(0, Math.min(Math.abs(r), mx, my));
        const tl = c(tlR), tr = c(trR), br = c(brR), bl = c(blR);
        const a = (r, nx, ny) => r > 0 ? `A ${r} ${r} 0 0 1 ${nx} ${ny}` : `L ${nx} ${ny}`;
        return [
            `M ${x1 + tl} ${y1}`,
            `L ${x2 - tr} ${y1}`, a(tr, x2, y1 + tr),
            `L ${x2} ${y2 - br}`, a(br, x2 - br, y2),
            `L ${x1 + bl} ${y2}`, a(bl, x1, y2 - bl),
            `L ${x1} ${y1 + tl}`, a(tl, x1 + tl, y1),
            `Z`
        ].join(' ');
    }

    /**
     * Build the filled path for one frame ring.
     *
     * Two closed CW sub-paths combined with fill-rule="evenodd":
     *   1. Outer boundary — CW rounded rect.
     *   2. Inner boundary — also CW, tracing the inner edge of the bar material.
     *
     * Even-odd fill: a point inside both sub-paths = 2 crossings (even → hole).
     * A point inside only the outer = 1 crossing (odd → filled bar material).
     *
     * Inner corner radii are only applied when BOTH adjacent sides are enabled.
     * Open-side corners always use r=0 (sharp 90° butt end). This keeps every
     * coordinate strictly within the valid inner bounding box.
     *
     * @param {number} ox1,oy1,ox2,oy2 - outer bounding box
     * @param {Object} sides    - { top, bottom, left, right } each { thickness, enabled }
     * @param {Object} corners  - { top_left, top_right, bottom_right, bottom_left }
     *                            each { outer: number, inner: number }
     * @returns {string} SVG `d` value  (use with fill-rule="evenodd")
     * @private
     */
    _generateFrameRingPath(ox1, oy1, ox2, oy2, sides, corners) {
        const tT = sides.top.enabled    ? sides.top.thickness    : 0;
        const tB = sides.bottom.enabled ? sides.bottom.thickness : 0;
        const tL = sides.left.enabled   ? sides.left.thickness   : 0;
        const tR = sides.right.enabled  ? sides.right.thickness  : 0;

        const ix1 = ox1 + tL, iy1 = oy1 + tT;
        const ix2 = ox2 - tR, iy2 = oy2 - tB;

        const C  = corners;
        const ow = ox2 - ox1, oh = oy2 - oy1;
        const iw = Math.max(0, ix2 - ix1), ih = Math.max(0, iy2 - iy1);

        const clamp = (r, ...maxes) => Math.max(0, Math.min(Math.abs(r), ...maxes));

        // Outer corner radii
        const oTL = clamp(C.top_left.outer,     ow/2, oh/2);
        const oTR = clamp(C.top_right.outer,    ow/2, oh/2);
        const oBR = clamp(C.bottom_right.outer, ow/2, oh/2);
        const oBL = clamp(C.bottom_left.outer,  ow/2, oh/2);

        // Inner corner radii (raw — applied only when both adjacent sides are enabled)
        const iTL = clamp(C.top_left.inner,     iw/2, ih/2);
        const iTR = clamp(C.top_right.inner,    iw/2, ih/2);
        const iBR = clamp(C.bottom_right.inner, iw/2, ih/2);
        const iBL = clamp(C.bottom_left.inner,  iw/2, ih/2);

        const topOn = sides.top.enabled, botOn = sides.bottom.enabled;
        const lefOn = sides.left.enabled, rigOn = sides.right.enabled;

        // Outer sub-path: standard CW rounded rect
        const outerPath = this._roundedRectPath(ox1, oy1, ox2, oy2, oTL, oTR, oBR, oBL);

        // Inner sub-path: CW rounded rect.
        // Open corners (either adjacent side disabled) get r=0 → sharp 90° butt ends.
        // This guarantees all coordinates stay within [ix1,ix2] × [iy1,iy2].
        const rTL = (topOn && lefOn) ? iTL : 0;
        const rTR = (topOn && rigOn) ? iTR : 0;
        const rBR = (botOn && rigOn) ? iBR : 0;
        const rBL = (botOn && lefOn) ? iBL : 0;

        const innerPath = this._roundedRectPath(ix1, iy1, ix2, iy2, rTL, rTR, rBR, rBL);

        return `${outerPath} ${innerPath}`;
    }

    /**
     * Generate frame SVG (type: 'frame').
     * Simple mode = single ring. Segmented mode = two concentric rings with a gap.
     * @param {number} width  - SVG width
     * @param {number} height - SVG height
     * @param {Object} config - Button configuration
     * @returns {string} SVG markup string
     * @private
     */
    _generateFrameSVG(width, height, config) {
        const g = this._getResolvedGeometry(width, height);
        if (!g || g.type !== 'frame') {
            return super._generateButtonSVG(width, height, config);
        }

        // Rebuild zone map for text field 'zone:' routing and editor zone dropdowns.
        this._rebuildZones(width, height);

        // Outer ring color (uses same segment.color resolution as simple elbows)
        const outerColor = this._getElbowColor();

        // Build outer ring path
        const outerRingPath = this._generateFrameRingPath(0, 0, width, height, g.sides, g.corners);

        // Build inner ring path (segmented mode)
        let innerRingPath = '';
        let innerColor = '';
        if (g.inner) {
            const gap = g.gap ?? 0;
            // Inner ring's outer boundary is inset by outer ring thickness + gap on each active side
            const oT = g.sides.top.enabled    ? g.sides.top.thickness    : 0;
            const oB = g.sides.bottom.enabled ? g.sides.bottom.thickness : 0;
            const oL = g.sides.left.enabled   ? g.sides.left.thickness   : 0;
            const oR = g.sides.right.enabled  ? g.sides.right.thickness  : 0;

            const ix1 = oL + gap;
            const iy1 = oT + gap;
            const ix2 = width  - oR - gap;
            const iy2 = height - oB - gap;

            innerRingPath = this._generateFrameRingPath(ix1, iy1, ix2, iy2, g.inner.sides, g.inner.corners);
            // Inner ring gets its color from frame.segments.inner.color, falling back to outer color
            // Use state-aware resolution so a state-map at frame.segments.inner_frame.color works
            innerColor = g.inner.color
                ? this._getElbowColor('inner-frame', { color: g.inner.color })
                : outerColor;
        }

        // Text and icon processing
        let iconData = { markup: '', widthUsed: 0 };
        if (this._processedIcon) {
            const iconArea = this._processedIcon?.area || 'none';
            iconData = iconArea !== 'none'
                ? this._generateAreaBasedIconMarkup(this._processedIcon, width, height)
                : this._generateFlexibleIconMarkup(this._processedIcon, width, height);
        }

        const iconOnly = this._processedIcon?.iconOnly && this._processedIcon?.show;

        // Clip the texture to both rings (even-odd: each ring's hole stays clear)
        const textureMarkup = this._generateTextureMarkup(width, height, {}, `${outerRingPath} ${innerRingPath}`.trim());

        const _elbowCursor = this.config.style?.cursor
            ?? (!isInteractive(this.config) ? 'default' : 'pointer');
        const svgString = `
            <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"
                 xmlns="http://www.w3.org/2000/svg">
                <g data-button-id="frame"
                   data-overlay-id="button"
                   class="elbow-group frame-elbow"
                   style="pointer-events: visiblePainted; cursor: ${_elbowCursor};">
                    <!-- Outer frame ring -->
                    <path
                        class="elbow-bg button-clickable"
                        data-overlay-id="frame-outer"
                        d="${outerRingPath}"
                        fill="${outerColor}"
                        fill-rule="evenodd"
                        style="pointer-events: all;"
                    />
                    ${g.inner ? `
                    <!-- Inner frame ring (segmented) -->
                    <path
                        class="elbow-frame-inner button-clickable"
                        data-overlay-id="frame-inner"
                        d="${innerRingPath}"
                        fill="${innerColor}"
                        fill-rule="evenodd"
                        style="pointer-events: all;"
                    />` : ''}
                    ${textureMarkup}
                    ${iconData.markup}
                </g>
            </svg>
        `.trim();

        return this._injectZoneText(svgString, width, height, iconOnly);
    }

    /**
     * Inject all text fields into a composed elbow SVG string via the zone system.
     *
     * Fields with an explicit `zone` key are routed to the named zone.
     * Fields without a `zone` key default to the `body` zone (the open content area).
     * Returns the original string unchanged when iconOnly is true or no fields exist.
     *
     * @param {string}  svgString - Fully composed SVG markup
     * @param {number}  width
     * @param {number}  height
     * @param {boolean} [iconOnly=false] - Skip text injection in icon-only mode
     * @returns {string} SVG markup with all text injected into named zones
     * @private
     */
    _injectZoneText(svgString, width, height, iconOnly = false) {
        if (iconOnly) return svgString;

        const textFields = this._resolveTextConfiguration();
        const hasTextFields = textFields && Object.keys(textFields).length > 0;
        if (!hasTextFields && !this.config?.debug_zones) return svgString;

        const parser = new DOMParser();
        const doc = parser.parseFromString(svgString, 'image/svg+xml');
        if (doc.querySelector('parsererror')) {
            lcardsLog.warn('[LCARdSElbow] _injectZoneText: SVG parse error — skipping zone injection');
            return svgString;
        }
        const svgElement = doc.documentElement;

        // Clear any stale zone groups from previous renders
        svgElement.querySelectorAll('.lcards-text-area').forEach(el => el.remove());

        // Group ALL fields by resolved zone — fields without zone default to 'body'
        const groups = {};
        for (const [id, field] of Object.entries(textFields || {})) {
            const requested = field.zone || 'body';
            const zoneName = this._zones.has(requested) ? requested : 'body';
            if (!groups[zoneName]) groups[zoneName] = {};
            groups[zoneName][id] = field;
        }

        // Re-apply font_size_percent against zone height for each field in its group.
        // _resolveTextConfiguration() converted percent → px using full card height;
        // now we have zone bounds we can compute the correct zone-relative size.
        // Guard: skip when the user set an explicit font_size (_user_explicit_font_size),
        // otherwise preset-default font_size_percent would overwrite it.
        for (const [zoneName, fields] of Object.entries(groups)) {
            const zoneData = this._zones.get(zoneName);
            if (!zoneData) continue;
            const zh = zoneData.bounds.height;
            for (const [id, field] of Object.entries(fields)) {
                if (field.font_size_percent != null && !field._user_explicit_font_size && zh > 0) {
                    // Ensure cap_height_ratio is present on the field so that the
                    // _processTextFields cap-height block fires and produces the correct
                    // y-baseline shift.  _resolveTextConfiguration propagates it via the
                    // preset chain (button.base → theme token), but falls back to null when
                    // the token didn't resolve or no preset is active.  Pull from the live
                    // theme as a safety net so elbow zone text always gets the correction
                    // without needing an explicit cap_height_ratio in the user's config.
                    let updatedField = field;
                    if (!Number.isFinite(field.cap_height_ratio)) {
                        // Elbow zones render inside an SVG coordinate space that differs
                        // slightly from the button's container-height-based calculation,
                        // so the measured correction factor for Antonio is 0.87 here
                        // (vs 0.86 for button).  Try the theme token first so a theme
                        // override still works; fall back to the elbow-specific constant.
                        const _tm = window.lcards?.core?.themeManager;
                        const _themeChr = (typeof _tm?.getActiveTheme === 'function')
                            ? _tm.getActiveTheme()?.components?.elbow?.text?.cap_height_ratio
                            : null;
                        const _chr = Number.isFinite(_themeChr) ? _themeChr : 0.87;
                        updatedField = { ...field, cap_height_ratio: _chr };
                    }
                    // font_size is set as a reasonable fallback; _processTextFields will
                    // recalculate the final value via the cap-height block when cap_height_ratio
                    // is present, giving the correct zone-relative size + y-shift.
                    fields[id] = { ...updatedField, font_size: Math.round(field.font_size_percent / 100 * zh) };
                }
            }
        }

        for (const [zoneName, fields] of Object.entries(groups)) {
            const zoneData = this._zones.get(zoneName);
            if (!zoneData) {
                lcardsLog.warn(`[LCARdSElbow] _injectZoneText: zone '${zoneName}' not found — skipping`);
                continue;
            }
            const { x, y, width: zoneWidth, height: zoneHeight } = zoneData.bounds;

            const processedFields = this._processTextFields(fields, zoneWidth, zoneHeight, null);
            const markup = this._generateTextElements(processedFields);
            if (!markup) continue;

            const groupDoc = parser.parseFromString(`<g>${markup}</g>`, 'image/svg+xml');
            if (groupDoc.querySelector('parsererror')) continue;

            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            group.setAttribute('class', 'lcards-text-area');
            group.setAttribute('data-zone', zoneName);
            group.setAttribute('transform', `translate(${x}, ${y})`);
            svgElement.appendChild(group);

            Array.from(groupDoc.documentElement.children).forEach(el => {
                group.appendChild(el.cloneNode(true));
            });
        }

        lcardsLog.debug(`[LCARdSElbow] _injectZoneText: injected text into zones: ${Object.keys(groups).join(', ')}`);

        // Debug zone overlay — appended last so it renders above all other content
        this._injectZoneDebugOverlay(svgElement);

        return new XMLSerializer().serializeToString(svgElement);
    }

    /**
     * Generate a single segment path for segmented elbows
     * Wrapper around _generateElbowPath with segment-specific dimensions
     * @private
     */
    _generateSegmentPath(width, height, horizontal, vertical, outerRadius, innerRadius, diagonalAngle, type, curveClamp = 'card') {
        // Temporarily set geometry for path generation
        const tempGeometry = {
            type,
            horizontal,
            vertical,
            outerRadius,
            innerRadius,
            diagonalAngle,
            curveClamp
        };

        const savedGeometry = this._elbowGeometry;
        this._elbowGeometry = tempGeometry;

        const path = this._generateElbowPath(width, height);

        this._elbowGeometry = savedGeometry;

        return path;
    }

    // ──────────────────────────────────────────────────────────────
    // Symbiont — embedded card with optional style imprinting
    // ──────────────────────────────────────────────────────────────

    /**
     * Override _renderCard() to add symbiont container when enabled.
     *
     * The wrapper div provides the position:relative context that the
     * absolute-positioned symbiont container needs to anchor correctly.
     * @public
     */
    _renderCard() {
        const parentContent = super._renderCard();

        if (!this.config?.symbiont?.enabled) {
            return parentContent;
        }

        const pos = this.config.symbiont?.position || {};

        // Start the container inside the arms (sidebar + top/bottom bar), not under them.
        const { top: baseTop, right: baseRight, bottom: baseBottom, left: baseLeft } = this._elbowContentInsets();

        // User-configured padding is additional offset inside the content area
        const top    = baseTop    + (pos.top    ?? 0);
        const right  = baseRight  + (pos.right  ?? 0);
        const bottom = baseBottom + (pos.bottom ?? 0);
        const left   = baseLeft   + (pos.left   ?? 0);

        const s = this.config.symbiont;
        const baseOverflow = s?.overflow ?? 'hidden';
        const overflowX = s?.overflow_x ?? baseOverflow;
        const overflowY = s?.overflow_y ?? baseOverflow;

        const symSize = s?.size ?? {};
        const anchor  = s?.anchor ?? 'top-left';
        const ANCHOR_FLEX = {
            'top-left':      { h: 'flex-start', v: 'flex-start' },
            'top-center':    { h: 'center',     v: 'flex-start' },
            'top-right':     { h: 'flex-end',   v: 'flex-start' },
            'middle-left':   { h: 'flex-start', v: 'center'     },
            'center':        { h: 'center',     v: 'center'     },
            'middle-right':  { h: 'flex-end',   v: 'center'     },
            'bottom-left':   { h: 'flex-start', v: 'flex-end'   },
            'bottom-center': { h: 'center',     v: 'flex-end'   },
            'bottom-right':  { h: 'flex-end',   v: 'flex-end'   },
        };

        const isSized = symSize.width != null || symSize.height != null;

        if (isSized) {
            const flex = ANCHOR_FLEX[anchor] ?? ANCHOR_FLEX['top-left'];
            const w = symSize.width  != null ? (typeof symSize.width  === 'number' ? `${symSize.width}px`  : symSize.width)  : '100%';
            const h = symSize.height != null ? (typeof symSize.height === 'number' ? `${symSize.height}px` : symSize.height) : '100%';
            // Wrapper keeps its position:relative role so parentContent renders normally.
            // A separate absolutely-positioned flex div provides the anchor bounding box.
            return html`
                <div class="lcards-symbiont-wrapper">
                    ${parentContent}
                    <div style="position: absolute; inset: ${top}px ${right}px ${bottom}px ${left}px; display: flex; align-items: ${flex.v}; justify-content: ${flex.h};">
                        <div class="lcards-symbiont-container"
                             id="lcards-symbiont-host"
                             style="position: relative; width: ${w}; height: ${h}; overflow-x: ${overflowX}; overflow-y: ${overflowY}; flex-shrink: 0;">
                        </div>
                    </div>
                </div>
            `;
        }

        return html`
            <div class="lcards-symbiont-wrapper">
                ${parentContent}
                <div class="lcards-symbiont-container"
                     id="lcards-symbiont-host"
                     style="position: absolute; inset: ${top}px ${right}px ${bottom}px ${left}px; overflow-x: ${overflowX}; overflow-y: ${overflowY};">
                </div>
            </div>
        `;
    }

    /**
     * Mount the symbiont (embedded) card.
     *
     * For card types that are already registered in customElements the
     * existing 3-strategy HACardFactory path is used.
     *
     * For HA built-in card types that are NOT yet registered on page load
     * (e.g. `alarm-panel` → `hui-alarm-panel-card`) we delegate to `hui-card`,
     * which is HA's own universal card renderer.  It internally calls HA's
     * `LAZY_LOAD_TYPES` dynamic-import map, triggering the correct ES-module
     * import and registering the element.  This is the same approach used
     * by every HA view/section/stack internally.
     *
     * Imprint injection uses a retry loop to wait for the inner shadow root
     * to materialise (same as before; `_symbiontWrapper._element` is the
     * correct target when the hui-card wrapper path is taken).
     * @private
     */
    async _mountSymbiontCard() {
        const symbConfig = this.config?.symbiont;
        if (!symbConfig?.enabled) return;

        if (!symbConfig?.card?.type) {
            lcardsLog.warn('[LCARdSElbow] Symbiont enabled but no card.type specified');
            return;
        }

        // Guard: prevent concurrent mount calls (e.g. rapid edit-mode transitions)
        if (this._symbiontMounting) {
            lcardsLog.debug('[LCARdSElbow] Symbiont: mount already in progress, skipping duplicate call');
            return;
        }
        this._symbiontMounting = true;

        try {
            const cardConfig = symbConfig.card;
            lcardsLog.debug('[LCARdSElbow] Mounting symbiont card', { type: cardConfig.type });

            // Determine whether the underlying element is already registered.
            // HA lazy-imports many built-in card modules (e.g. hui-alarm-panel-card)
            // only when they appear directly on a dashboard view.  On a fresh page
            // load they are absent from customElements, causing all three factory
            // strategies to fail.  When that is the case we use hui-card as a
            // wrapper — it is HA's canonical lazy-loading card renderer.
            const normalizedType = normalizeHACardType(cardConfig.type);
            const isRegistered = normalizedType ? !!customElements.get(normalizedType) : false;

            let cardElement;
            if (!isRegistered && normalizedType?.startsWith('hui-')) {
                // hui-card wrapper path: triggers HA's LAZY_LOAD_TYPES dynamic import.
                // hass + config are applied via reactive Lit properties — no setConfig needed.
                lcardsLog.debug('[LCARdSElbow] Symbiont: type not yet registered, using hui-card wrapper', { type: cardConfig.type });
                cardElement = createHuiCardWrapper(cardConfig, this.hass);
                this._symbiontWrapper = cardElement; // remembered so imprint targets inner _element

                // HA fires 'card-updated' on the hui-card wrapper after the inner
                // element has been upgraded, configured, and connected to the DOM.
                // This is the reliable signal that the inner shadow root is about
                // to materialise — use it to kick off a fresh imprint injection
                // cycle in case the initial retry window was too narrow.
                if (symbConfig.imprint?.enabled !== false) {
                    cardElement.addEventListener('card-updated', () => {
                        lcardsLog.debug('[LCARdSElbow] Symbiont: hui-card inner element ready (card-updated) — injecting imprint');
                        this._injectSymbiontImprintWithRetry();
                    }, { once: true });
                }
            } else {
                // Normal path — element is already registered (custom cards, lcards-*,
                // or HA built-in types that happen to be loaded at startup).
                cardElement = await createCardElement(cardConfig.type, 'symbiont');
                if (!cardElement) {
                    lcardsLog.warn('[LCARdSElbow] Symbiont: could not create card element for type:', cardConfig.type);
                    return;
                }
                this._symbiontWrapper = null;

                // Attach to DOM BEFORE applyHassToCard/applyCardConfig — LCARdS
                // cards initialize singletons (theme manager, etc.) in
                // connectedCallback/firstUpdated, so attaching first ensures
                // setConfig() lands on a fully-initialised card (mirrors
                // PortalOverlayManager._mountContent()'s established ordering).
                this._symbiontElement = cardElement;
                this._attachSymbiontToContainer();

                // Apply HASS BEFORE config (required — same order as MSD controls)
                if (this.hass) {
                    applyHassToCard(cardElement, this.hass, 'symbiont-mount');
                }

                // Apply config
                await applyCardConfig(cardElement, cardConfig, 'symbiont');
            }

            this._symbiontElement = cardElement;
            this._attachSymbiontToContainer();

            // Inject imprint with retry loop to handle lazy shadow roots.
            // When using the hui-card wrapper the actual target is wrapper._element
            // which materialises asynchronously — the retry loop handles this.
            if (symbConfig.imprint?.enabled !== false) {
                this._injectSymbiontImprintWithRetry();
            }
        } finally {
            // Always clear the in-progress guard — even on early return or exception —
            // so that a subsequent mount attempt is not permanently blocked.
            this._symbiontMounting = false;
        }
    }

    /**
     * Forward HASS to symbiont and re-inject imprint when state-based colors may change.
     * Uses HACardFactory for consistent per-card-type HASS application.
     * When a hui-card wrapper is in use, hass is set as a reactive property;
     * hui-card propagates it internally to its inner _element.
     * @param {Object} hass - New HASS object
     * @private
     */
    _applySymbiontHass(hass) {
        if (!this._symbiontElement) return;

        if (this._symbiontWrapper) {
            // hui-card wrapper: hass is a Lit reactive property — assignment
            // automatically propagates to the inner rendered card element.
            this._symbiontWrapper.hass = hass;
        } else {
            applyHassToCard(this._symbiontElement, hass, 'symbiont-hass');
        }

        // Re-inject imprint — entity state may have changed so resolved colors differ.
        // Target the inner _element when using the hui-card wrapper.
        if (this.config?.symbiont?.imprint?.enabled !== false) {
            const imprintTarget = this._symbiontWrapper?._element ?? this._symbiontElement;
            if (imprintTarget) this._injectSymbiontImprint(imprintTarget);
        }
    }

    /**
     * Unmount symbiont card and clean up DOM
     * @private
     */
    _unmountSymbiontCard() {
        if (this._symbiontElement) {
            this._symbiontElement.remove?.();
            this._symbiontElement = null;
        }
        this._symbiontWrapper = null;
        this._symbiontMounted = false;
        this._lastImprintCss = null; // Reset cache so next mount re-injects fresh styles
    }

    /**
     * Remove injected imprint styles (imprint turned off on a live card): the
     * style element in the embedded card and the fallback custom properties on
     * the container.
     * @private
     */
    _removeSymbiontImprint() {
        const target = this._symbiontWrapper?._element ?? this._symbiontElement;
        target?.shadowRoot?.querySelector('#lcards-symbiont-imprint')?.remove();
        const container = /** @type {HTMLElement|null} */ (this.renderRoot?.querySelector('#lcards-symbiont-host'));
        container?.style.removeProperty('--ha-card-background');
        container?.style.removeProperty('--primary-text-color');
        this._lastImprintCss = null;
    }

    /**
     * Attach symbiont element to the container div in shadow root
     * Called after each render to ensure the element is in the DOM
     * @private
     */
    _attachSymbiontToContainer() {
        if (!this._symbiontElement) return;

        const container = /** @type {HTMLElement|null} */ (this.renderRoot?.querySelector('#lcards-symbiont-host'));
        if (!container) return;

        if (!container.contains(this._symbiontElement)) {
            // The elbow opts out of the theme's UIX card styles (utils/uix-theme.js);
            // the card it holds is somebody else's and keeps them. Before the card is
            // attached: UIX reads the variable when it styles the card.
            restoreUixTheme(container, this);
            container.appendChild(this._symbiontElement);
            this._symbiontMounted = true;
            lcardsLog.debug('[LCARdSElbow] Symbiont: attached to container');
        }
    }

    /**
     * Schedule imprint injection with retry loop.
     * Retries up to 12 times (100 ms apart) so shadow roots that initialise
     * lazily (hui-* cards) are caught reliably instead of a single-RAF gamble.
     * @private
     */
    _injectSymbiontImprintWithRetry(maxAttempts = 12, delayMs = 100) {
        let attempts = 0;
        const tryInject = () => {
            // Abort if symbiont was unmounted while we were waiting
            if (!this._symbiontElement) return;

            // When using a hui-card wrapper, the actual shadow root to inject
            // into lives on wrapper._element, which materialises asynchronously
            // after hui-card's lazy import + first render cycle completes.
            const imprintTarget = this._symbiontWrapper?._element ?? this._symbiontElement;
            if (!imprintTarget) {
                // Inner element not ready yet — wait and retry
                if (++attempts < maxAttempts) setTimeout(tryInject, delayMs);
                return;
            }

            // An embedded card that is still on its way to its first full render
            // (an LCARdS card holds it for its config and templates): inject after it
            const pending = /** @type {any} */ (imprintTarget).isUpdatePending ? /** @type {any} */ (imprintTarget).updateComplete : null;
            if (pending?.then) {
                pending.then(() => { if (++attempts < maxAttempts) tryInject(); }, () => {});
                return;
            }

            if (this._injectSymbiontImprint(imprintTarget)) return;
            if (++attempts < maxAttempts) setTimeout(tryInject, delayMs);
        };
        requestAnimationFrame(tryInject);
    }

    /**
     * Inject imprint styles into symbiont card's shadowRoot.
     *
     * Returns true if injection succeeded (shadow root was available) or was
     * skipped legitimately (no CSS, no change). Returns false
     * only when the shadow root is not ready yet — the retry loop uses this.
     *
     * There is deliberately no UIX / card-mod check: a `uix:` (or legacy `card_mod:`)
     * block on the embedded card is passed through and still applies, and this style
     * element lands after it, so imprint wins where both set a property. Users who want
     * UIX alone set `symbiont.imprint.enabled: false`.
     *
     * CSS selector targets both `ha-card` (most cards) and `:host` (cards that
     * render directly on the host element) plus `hui-entities-card` for legacy
     * compatibility.
     *
     * @param {HTMLElement} cardElement
     * @returns {boolean} true = done, false = shadow root not ready yet
     * @private
     */
    _injectSymbiontImprint(cardElement) {
        if (!cardElement) return true;

        const imprintCss   = this._buildImprintStyle();
        const customCss    = this.config?.symbiont?.custom_style || '';
        const fullCss      = [imprintCss, customCss].filter(Boolean).join('\n\n');

        // Skip DOM mutation when styles haven't changed (called on every HASS update)
        // and the style element is still where it was put
        if (fullCss === this._lastImprintCss && (!fullCss || cardElement.shadowRoot?.querySelector('#lcards-symbiont-imprint'))) return true;

        // Nothing to inject — record the empty state and exit cleanly.
        // _lastImprintCss is only set here (empty) or after a successful injection
        // below. It is intentionally NOT set when the shadow root is unavailable,
        // so the retry loop will keep trying on the next tick.
        if (!fullCss) {
            this._lastImprintCss = fullCss;
            return true;
        }

        // Inject into shadow root — return false if not ready yet.
        // Do NOT update _lastImprintCss here; we only stamp it after success so
        // the retry loop knows injection hasn't happened yet.
        const shadowRoot = cardElement.shadowRoot;
        if (!shadowRoot) return false;

        let styleEl = shadowRoot.querySelector('#lcards-symbiont-imprint');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'lcards-symbiont-imprint';
            shadowRoot.appendChild(styleEl);
        }
        styleEl.textContent = fullCss;
        // Stamp cache only after successful injection so the retry loop
        // correctly re-attempts when the shadow root was not ready earlier.
        this._lastImprintCss = fullCss;

        // Also propagate resolved colors as CSS custom-properties on the
        // container element as a fallback for light-DOM / slotted cards.
        const container = /** @type {HTMLElement|null} */ (this.renderRoot?.querySelector('#lcards-symbiont-host'));
        if (container && this.config?.symbiont?.imprint) {
            const imprint = this.config.symbiont.imprint;

            if (imprint.background) {
                const bg = this._resolveColorValue(imprint.background);
                if (bg) container.style.setProperty('--ha-card-background', bg);
            }

            if (imprint.text?.color) {
                const tc = this._resolveColorValue(imprint.text.color);
                if (tc) container.style.setProperty('--primary-text-color', tc);
            }
        }

        return true;
    }

    /**
     * Build CSS string for ha-card style injection into symbiont shadowRoot
     * Only includes properties with non-null/non-empty values
     * @returns {string} CSS string or empty string
     * @private
     */
    _buildImprintStyle() {
        const imprint = this.config?.symbiont?.imprint;
        if (!imprint) return '';

        // Resolve background and text colors through the full pipeline (state-object,
        // theme tokens, match-light, CSS var resolution).
        const bgColor = imprint.background ? this._resolveColorValue(imprint.background) : null;
        const textColor = imprint.text?.color ? this._resolveColorValue(imprint.text.color) : null;

        const fontSize = imprint.text?.font_size || null;
        const fontFamily = imprint.text?.font_family || null;

        // Compute border radii
        const radii = this._deriveSymbiontBorderRadius();

        // Build CSS rules
        const rules = [];
        if (bgColor) rules.push(`  background: ${bgColor} !important;`);
        if (textColor) rules.push(`  color: ${textColor} !important;`);
        if (fontSize) rules.push(`  font-size: ${fontSize} !important;`);
        if (fontFamily) rules.push(`  font-family: ${fontFamily} !important;`);
        if (radii.topLeft != null) rules.push(`  border-top-left-radius: ${radii.topLeft}px !important;`);
        if (radii.topRight != null) rules.push(`  border-top-right-radius: ${radii.topRight}px !important;`);
        if (radii.bottomLeft != null) rules.push(`  border-bottom-left-radius: ${radii.bottomLeft}px !important;`);
        if (radii.bottomRight != null) rules.push(`  border-bottom-right-radius: ${radii.bottomRight}px !important;`);

        if (rules.length === 0) return '';

        // Target ha-card (standard cards), :host (cards that render on host),
        // and hui-entities-card (legacy HA element used by entities card).
        const selector = 'ha-card, hui-entities-card, :host';
        return `${selector} {\n${rules.join('\n')}\n}`;
    }

    /**
     * Derive border radii for symbiont card
     * If match_host is true, derives from elbow inner arc geometry
     * If false, uses manual top_left/top_right/bottom_left/bottom_right values
     * @returns {Object} Object with topLeft, topRight, bottomLeft, bottomRight (px or null)
     * @private
     */
    _deriveSymbiontBorderRadius() {
        const borderRadius = this.config?.symbiont?.imprint?.border_radius;

        // Resolve the inner arc radius from geometry for 'match' corners
        const innerRadius = this._elbowGeometry?.innerRadius ||
                            this._elbowGeometry?.inner?.innerRadius || 0;

        /**
         * Resolve a single corner value:
         *   undefined / null → don't inject (null return)
         *   'match'          → use elbow inner arc radius
         *   number           → use as-is (px)
         * Legacy: if borderRadius has match_host boolean, apply old behaviour.
         */
        const resolve = (val) => {
            if (val === 'match') return innerRadius;
            if (typeof val === 'number') return val;
            return null; // don't inject
        };

        // ── Legacy compat: match_host: true/false ────────────────────────────
        if (!borderRadius || borderRadius.match_host !== undefined) {
            if (!borderRadius || borderRadius.match_host !== false) {
                // Old "match all" mode — auto-apply inner radius to the elbow corner only
                if (!this._elbowGeometry) return {};
                const component = this._getElbowComponent(this._elbowConfig?.type);
                const position = component?.layout?.position || 'header';
                const side     = component?.layout?.side     || 'left';
                if (position === 'header' && side === 'left')  return { topLeft: innerRadius, topRight: null, bottomLeft: null, bottomRight: null };
                if (position === 'header' && side === 'right') return { topLeft: null, topRight: innerRadius, bottomLeft: null, bottomRight: null };
                if (position === 'footer' && side === 'left')  return { topLeft: null, topRight: null, bottomLeft: innerRadius, bottomRight: null };
                if (position === 'footer' && side === 'right') return { topLeft: null, topRight: null, bottomLeft: null, bottomRight: innerRadius };
                return {};
            }
            // match_host: false → fall through to manual values below
        }

        // ── Per-corner mode: null | 'match' | number ─────────────────────────
        return {
            topLeft:     resolve(borderRadius?.top_left),
            topRight:    resolve(borderRadius?.top_right),
            bottomLeft:  resolve(borderRadius?.bottom_left),
            bottomRight: resolve(borderRadius?.bottom_right),
        };
    }

    /**
     * Get card size for Home Assistant layout
     * Elbows typically use more vertical space
     * @returns {number} Grid rows
     */
    getCardSize() {
        const px = this._configPx(this.config.height);
        if (px !== null) return Math.ceil(px / 50);
        return this.config.grid_rows || 2;
    }

    /**
     * Get layout options for Home Assistant grid system
     * @returns {Object} Layout configuration
     */
    getGridOptions() {
        // HA uses grid_options.columns and grid_options.rows
        // Provide sensible defaults for elbow cards
        const gridOptions = this.config.grid_options || {};
        return {
            columns: gridOptions.columns || 4,
            rows: gridOptions.rows || 2,
            min_columns: 1,
            min_rows: 1,
        };
    }

    /**
     * Get stub config for card picker
     * @returns {Object} Example configuration
     */
    static getStubConfig() {
        return {
            type: 'custom:lcards-elbow',
            elbow: {
                type: 'header-left',
                segment: {
                    bar_width: 90,
                    bar_height: 20,
                    outer_curve: 'auto'
                }
            }
        };
    }

    /**
     * Get config element for HA editor
     * @returns {Promise<HTMLElement>}
     */
    static async getConfigElement() {
        // Editors load on demand (HA awaits getConfigElement), keeping them out of
        // the bundle every dashboard loads.
        await loadChunk(() => import('../editor/cards/lcards-elbow-editor.js'));
        return document.createElement('lcards-elbow-editor');
    }

    /**
     * Register schema with CoreConfigManager
     * Called by lcards.js after core initialization
     * @static
     */
    static registerSchema() {
        const configManager = window.lcards?.core?.configManager;

        if (!configManager) {
            lcardsLog.error('[LCARdSElbow] CoreConfigManager not available for schema registration');
            return;
        }

        // Get available presets from StylePresetManager (inherits from button)
        const stylePresetManager = window.lcards?.core?.stylePresetManager;
        const availablePresets = stylePresetManager?.getAvailablePresets('button') || [];

        lcardsLog.debug('[LCARdSElbow] Registering schema with presets:', availablePresets);

        // Position options with proper labels (same as button)
        const positionEnum = [...TEXT_POSITIONS];

        // Build complete schema using schema factory function
        const elbowSchema = getElbowSchema({
            availablePresets,
            positionEnum
        });

        // Register JSON schema for validation
        configManager.registerCardSchema('elbow', elbowSchema, { version: __LCARDS_VERSION__ });

        lcardsLog.debug('[LCARdSElbow] Schema registered with CoreConfigManager');
    }
}

// NOTE: Card registration moved to src/lcards-main.js initializeCustomCard().then()
// This ensures all core singletons are initialized before cards can be instantiated.

lcardsLog.debug('[LCARdSElbow] Card module loaded');
