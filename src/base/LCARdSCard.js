/**
 * @fileoverview LCARdS Card Foundation — go-forward base class for all single-purpose cards.
 *
 * Extends {@link LCARdSNativeCard} with the full LCARdS feature set:
 * singleton access, template evaluation (JS / token / DataSource / Jinja2),
 * the rules engine, action handling, style-preset resolution, provenance
 * tracking, and entity/DataSource subscriptions.
 *
 * Philosophy:
 * - The base tracks the entities a config references (primary entity, rules,
 *   templates, triggers_update) and re-renders when they change
 * - Anything else (extra entities, DataSources) the card subscribes to itself
 * - Helpers available when needed
 * - Clear, predictable lifecycle
 *
 * Use this base for: buttons, labels, sliders, charts, elbows, data-grids.
 * Use {@link LCARdSMSDCard} for multi-overlay SVG displays.
 */

import { html, css } from 'lit';
import { lcardsLog } from '../utils/lcards-logging.js';
import { LCARdSNativeCard, hassFormattersChanged } from './LCARdSNativeCard.js';
import { LCARdSActionHandler } from './LCARdSActionHandler.js';
import { UnifiedTemplateEvaluator } from '../core/templates/UnifiedTemplateEvaluator.js';
import { createTemplateOwner } from '../core/templates/live-templates.js';
import { TemplateParser } from '../core/templates/TemplateParser.js';
import { deepMerge } from '../core/config-manager/merge-helpers.js';
import { ColorUtils } from '../core/themes/ColorUtils.js';
import { ProvenanceTracker } from '../utils/provenance-tracker.js';
import { templateRefs } from '../core/templates/template-refs.js';
import { TemplateDetector } from '../core/templates/TemplateDetector.js';
import { ANIMATION_PRESET_PARAMS_SCHEMAS } from '../cards/schemas/animation-preset-params-schemas.js';
import { BACKGROUND_ANIMATION_PARAMS_SCHEMAS } from '../cards/schemas/background-animation-params-schemas.js';
import { escapeXmlAttribute } from '../utils/lcards-svg-helpers.js';
import { resolveStateColor, stateKeyFor } from '../utils/state-color-resolver.js';
import { extractAllConfigStrings } from '../utils/extractConfigStrings.js';
import {
    haFormatState,
    haFormatEntityName,
    haFormatAttrValue,
    haFormatAttrName
} from '../utils/ha-entity-display.js';
import { isComputedColor } from '../core/themes/color-syntax.js';
import { resolveColor } from '../core/themes/resolve-color.js';
import { isSyntheticHass } from '../utils/synthetic-hass.js';
import { attachGestures } from './gestures.js';
import { entityKeyOf, entityFromKey, withEntity, placeOf } from '../core/bindings/entity-key.js';
import { consoleTokenKeys } from '../core/templates/console-tokens.js';
import { collectDynamicValues, dynamicValues, patchOf, glide, blendColours, dynamicEntities, dynamicKeys } from '../core/bindings/dynamic-values.js';
import { ACTIVE_STATES } from '../utils/entity-states.js';
import { isFollowedNumber, isFollowedBoolean } from '../cards/schemas/dynamic-values-schema.js';
import { prefersReducedMotion } from '../utils/reduced-motion.js';

/**
 * Base class for simple LCARdS cards
 *
 * Extends LCARdSNativeCard to inherit all HA integration,
 * adds singleton access and helper methods.
 *
 * ## Lifecycle Hooks (Override in Subclass)
 *
 * ### _handleHassUpdate(newHass, oldHass)
 * Called when HASS object updates. Use for:
 * - Updating entity references
 * - Recomputing derived state
 * - Triggering style resolution
 *
 * ### _handleFirstUpdate(changedProps)
 * Called once on first render. Use for:
 * - Registering overlays with RulesEngine
 * - Setting up subscriptions
 * - Initial style resolution
 *
 * ### _renderCard()
 * Called on every render. Return card content HTML.
 *
 * ### _onRulePatchesChanged()
 * Called when rule patches change (no argument: read `this._lastRulePatches`;
 * `this.config` already has the patches merged in). Use for:
 * - Re-resolving styles with new patches
 * - Triggering re-render
 * - Updating derived state
 *
 * **CRITICAL:** Always call `this.requestUpdate()` after applying patches,
 * or call a method that does (like `_resolveButtonStyle()`).
 *
 * @example
 * // Minimal implementation with RulesEngine:
 * export class MyCard extends LCARdSCard {
 *     constructor() {
 *         super();
 *         this._cardStyle = {};
 *     }
 *
 *     _handleFirstUpdate() {
 *         super._handleFirstUpdate();
 *         this._registerOverlayForRules(this.config.id || `my-card-${this._cardGuid}`, 'button', this.config.tags || []);
 *         this._resolveStyle();
 *     }
 *
 *     _onRulePatchesChanged() {
 *         this._resolveStyle(); // Re-resolve with new patches
 *     }
 *
 *     _resolveStyle() {
 *         let style = { ...this.config.style };
 *         style = this._getMergedStyleWithRules(style); // Apply patches
 *         this._cardStyle = style;
 *         this.requestUpdate(); // CRITICAL!
 *     }
 *
 *     _renderCard() {
 *         return html`<div style="color: ${this._cardStyle.primary}">Content</div>`;
 *     }
 * }
 */
/**
 * How long a disconnected card keeps its rules in the shared engine before they
 * are removed (Home Assistant moves cards by disconnecting and reconnecting them).
 */
export const RULES_RELEASE_MS = 3000;

/** Connected LCARdS cards, newest last (for LCARdSCard.findByConfig). */
const CONNECTED_CARDS = new Set();
/** How many of a place's own entities state_key names: a console has a tile for each */
const OWN_ENTITIES = 8;
/** The page's --ha-card-border-width default was checked (connectedCallback()). */
let haCardBorderWidthChecked = false;
/**
 * Elements whose fill or stroke currently holds a hover or pressed colour written by
 * an interaction handler (_setupBaseInteractivity()), not the colour the render
 * generated. The set-up after a render repaints only these.
 * @type {WeakSet<Element>}
 */
const INTERACTION_PAINTED = new WeakSet();
/**
 * Elements whose generated fill or stroke was not a concrete colour (`var()`,
 * `color-mix()`) and was materialized by _setupBaseInteractivity(), with the value
 * written. The generated markup stays the same when only the palette changes (an alert
 * mode), so the attribute is not reset by the render: these are painted again after
 * every render, as every card was before.
 * @type {WeakMap<Element, string>}
 */
const MATERIALIZED_COLOURS = new WeakMap();

/** For this long after a card came on the page its size is taken frame by frame (its cell may still be opening), ms */
const ON_PAGE_FOLLOW_MS = 500;

/**
 * First size measurements, one pass per frame for every card that is waiting.
 *
 * Each card used to measure itself in its own animation-frame callback and ask for a
 * render; the render ran in the microtasks right after that callback, so the next
 * card's measurement met a changed DOM and the browser laid the page out again, once
 * per card (110 times for a view of 110 cards). Here all cards read their margins,
 * then all write, then all read their sizes, then all commit: one layout per phase.
 *
 * A job waits two frames, as before (see _setupAutoSizing(): the first frame lets
 * ancestors inject their styles, the second sees them applied).
 * @typedef {{ readMargin: () => void, write: () => void, readSize: () => void, commit: () => void }} FirstMeasureJob
 */
/** @type {FirstMeasureJob[]} */
let firstMeasureNext = [];
/** @type {FirstMeasureJob[]} */
let firstMeasureLater = [];
let firstMeasureTicking = false;
function firstMeasureTick() {
    const run = firstMeasureNext;
    firstMeasureNext = firstMeasureLater;
    firstMeasureLater = [];
    for (const phase of /** @type {const} */ (['readMargin', 'write', 'readSize', 'commit'])) {
        for (const job of run) {
            try { job[phase](); } catch (error) { lcardsLog.warn('[LCARdSCard] First size measurement failed:', error); }
        }
    }
    if (firstMeasureNext.length || firstMeasureLater.length) requestAnimationFrame(firstMeasureTick);
    else firstMeasureTicking = false;
}
/** @param {FirstMeasureJob} job */
/**
 * An element's layout size: what the ResizeObserver reports (its content box), not
 * its size on screen. getBoundingClientRect() includes CSS transforms, so a card
 * first measured while a parent was scaled (the layout entrance's crt or scale, a
 * studio preview) kept the squashed size: the ResizeObserver, blind to transforms,
 * never corrected it (2026-12-12, an elbow in a layout entrance stayed narrow). The
 * size reference is an inset-0 div with no padding or border, so its offset size is
 * its content box. Not an HTMLElement (no offset size): the bounding box.
 * @param {Element} el
 * @returns {{ width: number, height: number }}
 */
function layoutSize(el) {
    const h = /** @type {HTMLElement} */ (el);
    if (typeof h.offsetWidth === 'number') return { width: h.offsetWidth, height: h.offsetHeight };
    return el.getBoundingClientRect();
}

function scheduleFirstMeasure(job) {
    firstMeasureLater.push(job);
    if (!firstMeasureTicking) {
        firstMeasureTicking = true;
        requestAnimationFrame(firstMeasureTick);
    }
}

/** Config as comparable text (key order kept: HA hands the same object to editor and preview). */
const configText = (config) => {
    try { return JSON.stringify(config); } catch { return null; }
};

export class LCARdSCard extends LCARdSNativeCard {

    /**
     * The connected card rendered from this config: in the card editor, the
     * preview (the dashboard card keeps the saved config once you edit). When two
     * match (before the first edit), the one connected last: the preview.
     * @param {Object} config
     * @returns {LCARdSCard|null}
     */
    static findByConfig(config) {
        const wanted = configText(config);
        if (!wanted) return null;
        let found = null;
        for (const card of CONNECTED_CARDS) {
            if (card.isConnected && configText(card._rawConfig) === wanted) found = card;
        }
        return found;
    }

    static get properties() {
        return {
            ...super.properties,

            // Card state
            _entity: { type: Object, state: true },
            // _singletons intentionally NOT reactive — it holds manager references, not render state.
            // Assigning it does not need to trigger a re-render.
            _initialized: { type: Boolean, state: true }
        };
    }

    /** @returns {import('lit').CSSResultGroup} */
    static get styles() {
        return [
            super.styles,
            css`
                :host {
                    display: block;
                    /* NO width: 100% — in CSS Grid, explicit width: 100% resolves to
                     * 100% of the grid area and ignores the item's own margins.  With
                     * card_margin on the parent layout-card this makes the card wider
                     * than its allocated space by 2×margin, causing visible overflow.
                     * Grid's default justify-self: stretch sizes to (area − margins),
                     * so we let it do its job on the width axis.
                     *
                     * height: 100% IS needed — HA sections view sets an explicit pixel
                     * height on the hui-card wrapper (from grid_options.rows×row_height).
                     * Without height: 100% the card collapses to min-height because the
                     * SVG is position:absolute and contributes zero intrinsic height. */
                    height: 100%;
                    /* Allow CSS grid/flexbox to shrink below SVG intrinsic size */
                    min-width: 0;
                    min-height: 0;
                }

                .lcards-card-container {
                    width: 100%;
                    height: 100%;
                    position: relative;
                }

                .lcards-card-error {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 100px;
                    padding: 16px;
                    background: color-mix(in srgb, var(--error-color, #db4437) 10%, transparent);
                    border: 1px solid var(--error-color, #f44336);
                    border-radius: 4px;
                    color: var(--error-color, #f44336);
                    font-size: 14px;
                }

                .lcards-card-loading {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 100px;
                    color: var(--primary-text-color, var(--lcards-moonlight, #d3d3d3));
                    font-size: 14px;
                    opacity: 0.7;
                }
            `
        ];
    }

    constructor() {
        super();

        // Card state
        this._entity = null;
        /** @type {any} the config as written, while its entity follows a console key (entity_key) */
        this._writtenConfig = null;
        /** @type {string | undefined} the entity id entity_key resolved to */
        this._resolvedEntity = undefined;
        /** @type {(() => void) | null} */
        this._entityKeyOff = null;
        /** @type {Promise<unknown> | null} the first render waits for the console an entity_key reads */
        this._entityKeyWait = null;
        /** @type {(() => void) | null} */
        this._entityKeyRelease = null;
        /** @type {any} what _entity was before the last change (a card that shows a forecast) */
        this._entityPrev = null;
        /** @type {{ real: any, entry: any, state: any } | null} the forecast state shown, kept while nothing changed */
        this._forecastShown = null;
        /** @type {number | undefined} */
        this._forecastOffsetShown = undefined;
        /** @type {(() => void) | null} */
        this._forecastOff = null;
        /** @type {any} the places service, while the card shows a place (place, place_key) */
        this._places = null;
        /** @type {{ off: () => void, id: string, back: number } | null} the place followed */
        this._placeFollow = null;
        /** @type {(() => void) | null} */
        this._placeKeyOff = null;
        /** @type {string[]} the console keys state_key wrote */
        this._placeKeys = [];
        /** What state_key last wrote, and to where @type {string} */
        this._placeSaid = '';
        /** @type {ReturnType<typeof setInterval> | undefined} text that counts to a sunrise or a sunset is worked out each minute */
        this._placeMinute = undefined;
        /** @type {Promise<unknown> | null} the first render waits for the list of places */
        this._placeWait = null;
        /** @type {string[] | null} the console keys the config's text reads ({console:key}) */
        this._consoleTokenKeys = null;
        /** whether one of them writes a time of day (hours_from_now), which moves on by itself */
        this._consoleTokenClock = false;
        /** @type {any} */
        this._consoleTokenTimer = undefined;
        /** @type {(() => void) | null} */
        this._consoleTokenOff = null;
        this._singletons = null;
        this._initialized = false;

        // Per-card action handler (each card has its own)
        this._actionHandler = new LCARdSActionHandler();

        // Template processing state
        this._templateUpdateScheduled = false;
        // True while every request coalesced into the scheduled pass came from a
        // hass change that has already been rendered (see _scheduleTemplateUpdate)
        this._templateUpdateHassOnly = false;
        // Bumped at the start of every template pass, and by the button family when
        // its pass asks for a render itself (_templateRenderRequests)
        this._templatePassId = 0;
        this._templateRenderRequests = 0;
        /** @type {boolean} a hass render waits for the scheduled template pass (scheduleUpdate()) */
        this._renderWaitsForTemplatePass = false;
        /** @type {Promise<void>|null} settles when the scheduled template pass has run */
        this._templatePassDone = null;
        /** @type {Promise<unknown>|null} resolves when setConfig()'s merged config is on the card (scheduleUpdate()) */
        this._configMergePending = null;
        /** @type {boolean} the first render after the placeholder was held for its config and templates (scheduleUpdate()) */
        this._firstRenderHeld = false;
        /** @type {Promise<void>|null} A render held until the view's theme is written (scheduleUpdate()) */
        this._viewThemeWait = null;
        /** @type {(() => void)|null} */
        this._viewThemeRelease = null;
        /** @type {object|null} the config _jinja2InConfig was worked out for */
        this._jinja2ConfigRef = null;
        /** @type {boolean} */
        this._jinja2InConfig = false;
        /** @type {{[key: string]: any} | null} */
        this._processedIcon = null; // Processed icon configuration

        // SVG component reference (used by _extractZones; subclasses set this to their SVG element)
        this._componentSvg = null;

        // Named zone map — populated by _rebuildZones() via each subclass's _calculateZones() override.
        // Keys are zone names (e.g. 'left', 'track', 'horizontal_bar'); values are { bounds: {x,y,width,height} }.
        this._zones = new Map();

        // Entity tracking for Jinja2 template updates
        this._trackedEntities = [];

        // subscribeToEntity() bookkeeping: the release functions (dropped on
        // disconnect) and how many subscriptions each entity has (an entity with
        // one gates HASS forwarding to the core like a tracked one)
        /** @type {Set<() => void> | undefined} */
        this._entitySubscriptions = undefined;
        /** @type {Map<string, number> | undefined} */
        this._subscribedEntityCounts = undefined;

        // Pre-evaluated style template cache (template string → result).
        // Populated by _preEvaluateStyleTemplates() during async _processCustomTemplates().
        // Lets synchronous SVG / style generation consume Jinja2/JS template results
        // via _resolveTemplateValue().
        // Cleared at the start of every _processTemplates() cycle so removed keys
        // don't accumulate indefinitely (particularly in the editor).
        this._evaluatedStyleCache = new Map();
        // Jinja2 templates this card keeps subscribed (live-templates.js): created
        // on first use, released on a new config and on disconnect
        /** @type {import('../core/templates/live-templates.js').TemplateOwner | null} */
        this._liveTemplates = null;
        this._liveTemplatesReleased = false;

        // Monotonically increasing run-ID for _processConfigAsync.
        // Incremented on every entry; the committing write checks the current ID
        // so in-flight stale runs triggered by theme-override events abandon
        // instead of overwriting the result of the most-recent run.
        this._configRunId = 0;

        // Config provenance tracking (from CoreConfigManager)
        this._provenance = null;

        // Unified provenance tracker
        this._provenanceTracker = new ProvenanceTracker(this._cardGuid);

        // Rules integration state
        this._overlayId = null;           // Unique overlay ID for this card
        this._overlayTags = [];           // Tags for rule targeting
        this._rulesCallbackIndex = null;  // Callback index from RulesEngine (SINGLE callback)
        this._lastRulePatches = null;     // Cache of last applied patches
        this._baseConfig = null;          // Snapshot of config before first patch (for revert)
        // Dynamic values (core/bindings/dynamic-values.js): settings written as
        // { map_range } are lifted out of the config; their mapped values come back
        // as the lowest patch in _applyRulePatches
        /** @type {import('../core/bindings/dynamic-values.js').DynamicSpec[] | null} */
        this._dynamicSpecs = null;
        /** @type {(() => void)[] | null} the console keys this card follows (ConsoleStateService subscriptions) */
        this._consoleUnsubscribes = null;
        /** @type {Record<string, any> | null} */
        this._dynamicPatch = null;
        /** when the dynamic values were last applied, and the timer of a held one (DYNAMIC_VALUES_INTERVAL) */
        this._dynamicAppliedAt = 0;
        /** @type {ReturnType<typeof setTimeout> | null} */
        this._dynamicTimer = null;
        /** @type {string | null} the values last aimed for, as JSON */
        this._dynamicTargetKey = null;
        /** @type {{ path: string[], value: any, smooth: number, mix?: { a: string, b: string, t: number } }[] | null} */
        this._dynamicTarget = null;
        /** @type {Map<string, number> | null} what the card shows now, by path: a number, or how far along its blend a colour is */
        this._dynamicShown = null;
        /** @type {Map<string, { from: number, to: number, start: number, duration: number }> | null} */
        this._dynamicGlides = null;
        /** @type {number | null} the next glide frame */
        this._dynamicFrame = null;
        /** @type {Map<string, any> | null} results of the dynamic values' templates, until a tracked entity changes */
        this._dynamicTemplateResults = null;
        /** @type {any[] | null} the rules' last patch list, to apply again when a dynamic value changes */
        this._ruleOverlayPatches = null;
        this._overlayRegistered = false;  // Track if overlay is registered
        this._rulesRegistration = null;   // Last _registerOverlayForRules() args, for re-registering on reconnect
        this._hasRulesToLoad = false;     // Flag to defer rule loading until singletons are ready
        this._ownsRules = false;          // This card's rules are in the shared engine (setCardRules)
        /** @type {any} */
        this._rulesReleaseTimer = null;   // Pending removal of this card's rules after a disconnect
        this._hassMonitoringSetup = false; // Flag to prevent duplicate monitoring setup

        // DataSource tracking for cleanup
        this._registeredDataSources = new Set(); // Track datasources registered by this card
        /** Was on the page and left it (a card that was not on it yet has not left it) */
        this._offPage = false;
        this._datasourceSubscriptions = new Map(); // Track datasource subscriptions (sourceId -> unsubscribe function)

        // Light colour CSS variable state (populated by _updateLightColorVariable)
        this._lightColorValue = null;   // Cached resolved colour string, or null when light is off
        this._lightAlphaValue = null;   // Cached brightness scalar (0.0–1.0), or null when light is off
        /** @type {string|null} what the light variables on the page hold ('off' or 'colour|alpha'); null = not written */
        this._lightVarsKey = null;

        lcardsLog.trace(`[LCARdSCard] Constructor called for ${this._getDisplayId()}`);
    }

    /**
     * Called when element is added to DOM
     * @override
     */
    connectedCallback() {
        super.connectedCallback();
        CONNECTED_CARDS.delete(this);
        CONNECTED_CARDS.add(this);

        // Guard against HA layout instability: if the theme CSS has not yet set
        // --ha-card-border-width, HA's card infrastructure can enter an infinite
        // resize loop in the card picker. Default it to 0px until the theme loads.
        // Once per page, not per card: the read brings the document's style up to date,
        // and a view of 110 cards asked 110 times while it was being built.
        if (!haCardBorderWidthChecked) {
            haCardBorderWidthChecked = true;
            if (!getComputedStyle(document.documentElement).getPropertyValue('--ha-card-border-width').trim()) {
                document.documentElement.style.setProperty('--ha-card-border-width', '0px');
                lcardsLog.debug('[LCARdSCard] Set global --ha-card-border-width to prevent resize loops');
            }
        }
    }

    /**
     * Get display ID for logging - uses custom ID if provided, otherwise GUID
     * @returns {string} Display ID
     * @private
     */
    _getDisplayId() {
        return this.config?.id || this._cardGuid;
    }

    /**
     * Set card configuration with CoreConfigManager processing
     * @param {Object} config - Raw card configuration
     * @override
     */
    setConfig(config) {
        if (!config) {
            throw new Error('Invalid configuration');
        }

        // A card whose entity follows a console key (entity_key) works from a config
        // whose `entity` is already the id the key holds: nothing below knows the key.
        // The config as written is kept, to resolve again when the key changes.
        const follows = /** @type {any} */ (this.constructor).ENTITY_KEY === true && !!entityKeyOf(config);
        this._writtenConfig = follows ? config : null;
        if (follows) {
            this._resolvedEntity = this._entityFromKey();
            config = withEntity(config, this._resolvedEntity);
        }
        this._followEntityKey();

        // CRITICAL: setConfig MUST be synchronous for Home Assistant!
        // Store raw config immediately, then process asynchronously

        // Store the untouched HA-supplied config so the theme-override handler
        // can re-run processConfig (which builds a fresh mergedConfig) without
        // losing the original theme: token strings that were already resolved.
        this._rawConfig = config;

        lcardsLog.trace(`[LCARdSCard] setConfig called`, {
            hasId: !!config.id,
            id: config.id,
            hasPreset: !!config.preset,
            preset: config.preset,
            entity: config.entity
        });

        // Call parent with raw config immediately (synchronous)
        super.setConfig(config);

        // The templates may have changed: the next pass holds what it still uses
        // (a template nobody holds stays open a few seconds, live-templates.js)
        this._liveTemplates?.release();

        // Active rule patches apply to the new config too (fresh base snapshot)
        this._rebaseRulePatches();

        // Start async config processing in background (don't await!)
        // Store the promise so subclasses can wait for it if needed
        //
        // _configMergePending resolves as soon as the merged config is on the card
        // (before data sources are created): a render asked for meanwhile waits for it
        // (scheduleUpdate()), so the card is not drawn once with the raw config.
        let merged = () => {};
        const pending = new Promise((resolve) => { merged = () => resolve(undefined); });
        this._configMergePending = pending;
        pending.then(() => { if (this._configMergePending === pending) this._configMergePending = null; });
        this._configProcessingPromise = this._processConfigAsync(config, merged).catch(error => {
            merged();
            lcardsLog.error(`[LCARdSCard] Async config processing failed:`, error);
        });
    }

    /**
     * Process config asynchronously through CoreConfigManager
     * This runs in the background after setConfig completes synchronously
     * @param {Object} rawConfig - Raw card configuration
     * @param {() => void} [onMerged] - called once the merged config is on the card
     *   (or will not be: no config manager, a newer run, an error)
     * @private
     */
    async _processConfigAsync(rawConfig, onMerged = () => {}) {
        // Capture a run-ID on entry.  If a newer run starts before this one
        // reaches its first await checkpoint, the newer run will have already
        // incremented _configRunId; we check before committing results so the
        // stale (older) run silently abandons rather than overwriting.
        const runId = ++this._configRunId;

        const core = window.lcards?.core || window.lcardsCore;

        if (!core?.configManager?.initialized) {
            lcardsLog.trace(`[LCARdSCard] CoreConfigManager not available`);
            onMerged();
            return;
        }

        try {
            const cardType = /** @type {any} */(this.constructor).CARD_TYPE || rawConfig.type || 'simple-card';

            lcardsLog.trace(`[LCARdSCard] Processing config with CoreConfigManager`, {
                cardType,
                hasPreset: !!rawConfig.preset
            });

            const result = await core.configManager.processConfig(
                rawConfig,
                cardType,
                { hass: this.hass }
            );

            // Log validation results
            if (result.errors?.length > 0) {
                lcardsLog.error(`[LCARdSCard] Config validation errors:`, result.errors);
            }
            if (result.warnings?.length > 0) {
                lcardsLog.warn(`[LCARdSCard] Config validation warnings:`, result.warnings);
            }

            // Store provenance for debugging
            this._provenance = result.provenance;

            // Track provenance in unified tracker
            if (this._provenanceTracker && result.provenance && runId === this._configRunId) {
                this._provenanceTracker.trackConfig(result.provenance);
                // Every theme: value the merge resolved, with its field and chain
                for (const ref of result.provenance.theme_refs ?? []) {
                    this._trackTokenUse(ref.path, ref.field, ref.ref);
                }
            }

            lcardsLog.trace(`[LCARdSCard] Config processed`, {
                valid: result.valid,
                hasProvenance: !!result.provenance,
                mergeOrder: result.provenance?.merge_order
            });

            // Update with processed config if available (apply regardless of validation errors)
            // Validation errors are already logged above; a merged config with minor
            // schema issues is still far better than falling back to the raw user config
            if (result.mergedConfig) {
                lcardsLog.trace(`[LCARdSCard] Updating config with merged result`, {
                    hasMergedConfig: !!result.mergedConfig,
                    hasProvenanceInMerged: !!result.mergedConfig.__provenance,
                    mergedConfigKeys: Object.keys(result.mergedConfig),
                    cardType: /** @type {any} */(this.constructor).CARD_TYPE,
                    valid: result.valid
                });

                // Guard: if a newer _processConfigAsync run has started since this
                // one was launched, discard results rather than overwriting the
                // in-progress run's eventual write.
                if (runId !== this._configRunId) {
                    lcardsLog.trace(`[LCARdSCard] Stale config run ${runId} superseded by ${this._configRunId} — discarding`);
                    onMerged();
                    return;
                }

                // Update internal config; active rule patches stay applied on
                // the new merged config (theme override, alert mode re-process)
                this.config = result.mergedConfig;
                this._takeDynamicValues();
                this._rebaseRulePatches();
                this._refreshDynamicValues();

                // Re-scan tracked entities now that we have the final merged config.
                // This is the authoritative call for all card types — it covers primary
                // entity, rules, animations, Jinja2 auto-scan, and triggers_update.
                this._updateTrackedEntities();
                this._trackStateBranches();
                this._trackPresetDefaults();

                // Allow subclasses to react to config changes before render
                // (e.g., button card needs to re-resolve styles when config changes)
                if (this._onConfigUpdated) {
                    this._onConfigUpdated();
                }

                // Trigger re-render with processed config
                this.requestUpdate();
            }
            onMerged();

            // Process data_sources config if present (for advanced DataSource configs)
            if (result.mergedConfig?.data_sources) {
                await this._processDataSourcesConfig(result.mergedConfig.data_sources);
            }

        } catch (error) {
            lcardsLog.error(`[LCARdSCard] CoreConfigManager processing failed:`, error);
        } finally {
            onMerged();
        }
    }

    /**
     * Process data_sources configuration to create advanced DataSource instances
     * Allows LCARdSCards to define DataSources with full config (window_seconds,
     * min_emit_ms, coalesce_ms, history preload, etc.) without requiring MSD.
     *
     * @example
     * ```yaml
     * type: custom:lcards-chart
     * data_sources:
     *   cpu_temp:
     *     entity: sensor.cpu_temp
     *     window_seconds: 3600
     *     min_emit_ms: 250
     *     coalesce_ms: 120
     *     history: { preload: true, hours: 6 }
     * sources:
     *   - datasource: cpu_temp
     * ```
     *
     * @param {Object} dataSourcesConfig - data_sources configuration object
     * @private
     */
    async _processDataSourcesConfig(dataSourcesConfig) {
        if (!dataSourcesConfig || typeof dataSourcesConfig !== 'object') {
            return;
        }

        const dataSourceManager = this._singletons?.dataSourceManager;
        if (!dataSourceManager) {
            lcardsLog.debug(`[LCARdSCard] Cannot process data_sources yet: DataSourceManager not available (will retry after connectedCallback)`);
            return;
        }

        lcardsLog.debug(`[LCARdSCard] Processing data_sources config`, {
            sourceCount: Object.keys(dataSourcesConfig).length,
            sources: Object.keys(dataSourcesConfig),
            cardId: this._getDisplayId()
        });

        // Initialize tracking set if needed
        if (!this._registeredDataSources) {
            this._registeredDataSources = new Set();
        }

        try {
            // Create each data source using DataSourceManager.createDataSource()
            const promises = Object.entries(dataSourcesConfig).map(async ([name, config]) => {
                try {
                    // Pass cardId and autoCreated=false for explicitly configured datasources
                    const source = await dataSourceManager.createDataSource(
                        name,
                        config,
                        this._getDisplayId(),  // Pass card identifier (uses config.id if available)
                        false            // Not auto-created (explicit config)
                    );
                    if (this._leftDatasource(name)) return source;

                    // Track this datasource for cleanup
                    this._registeredDataSources.add(name);

                    // Subscribe to datasource for real-time template updates
                    const unsubscribe = source.subscribe((data) => {
                        lcardsLog.trace(`[LCARdSCard] DataSource ${name} updated, re-evaluating templates`, {
                            value: data.v,
                            cardId: this._getDisplayId()
                        });
                        // Re-process custom templates when datasource data changes (if card implements it)
                        if (typeof this._processCustomTemplates === 'function') {
                            this._processCustomTemplates();
                        }
                    });

                    // Track subscription for cleanup (one its templates made for the same source stays, and ends with it)
                    const held = this._datasourceSubscriptions.get(name);
                    this._datasourceSubscriptions.set(name, held ? () => { held(); unsubscribe(); } : unsubscribe);

                    lcardsLog.debug(`[LCARdSCard] Created DataSource '${name}'`, {
                        entity: config.entity,
                        hasHistory: !!config.history,
                        windowSeconds: config.window_seconds ?? config.windowSeconds,
                        cardId: this._getDisplayId()
                    });
                    return source;
                } catch (error) {
                    lcardsLog.error(`[LCARdSCard] Failed to create DataSource '${name}':`, error);
                    return null;
                }
            });

            await Promise.all(promises);

            lcardsLog.debug(`[LCARdSCard] data_sources processing complete`);

        } catch (error) {
            lcardsLog.error(`[LCARdSCard] data_sources processing failed:`, error);
        }
    }

    /**
     * Extract datasource references from config and register card as dependent
     * This enables tracking which cards consume which datasources via templates
     * AND subscribes to those datasources for real-time template updates
     * @private
     */
    async _registerTemplateDatasourceDependencies() {
        const dataSourceManager = this._singletons?.dataSourceManager;
        if (!dataSourceManager) {
            return;
        }

        // Extract all datasource references from config
        const datasourceRefs = this._extractDatasourceReferences(this.config);

        if (datasourceRefs.size === 0) {
            return;
        }

        lcardsLog.debug(`[LCARdSCard] Found ${datasourceRefs.size} datasource references in templates`, {
            cardId: this._getDisplayId(),
            datasources: Array.from(datasourceRefs)
        });

        // Register this card as a dependent for each datasource it references
        // AND subscribe for real-time updates
        for (const sourceId of datasourceRefs) {
            // Try to get datasource with retry logic (datasources might be initializing)
            const source = await this._waitForDatasource(sourceId, 5000); // 5 second timeout

            if (source) {
                // Add card to tracking (createDataSource handles both new and existing sources)
                // Pass null config since source already exists, just tracking the dependency
                try {
                    await dataSourceManager.createDataSource(
                        sourceId,
                        source.cfg, // Use existing config
                        this._getDisplayId(), // Card ID
                        false // Not auto-created
                    );
                } catch (error) {
                    lcardsLog.warn(`[LCARdSCard] Failed to register as dependent of datasource ${sourceId}:`, error);
                }
                if (this._leftDatasource(sourceId)) return;

                // Track for cleanup
                if (!this._registeredDataSources) {
                    this._registeredDataSources = new Set();
                }
                this._registeredDataSources.add(sourceId);

                // NEW: Subscribe to datasource for real-time template updates
                if (!this._datasourceSubscriptions.has(sourceId)) {
                    const unsubscribe = source.subscribe((data) => {
                        lcardsLog.trace(`[LCARdSCard] Datasource ${sourceId} updated, triggering template re-evaluation`, {
                            cardId: this._getDisplayId(),
                            value: data.v,
                            timestamp: data.t
                        });

                        // Trigger template re-evaluation when datasource changes
                        this._scheduleTemplateUpdate();
                    });

                    this._datasourceSubscriptions.set(sourceId, unsubscribe);

                    lcardsLog.debug(`[LCARdSCard] Subscribed to datasource ${sourceId} for real-time template updates`, {
                        cardId: this._getDisplayId()
                    });
                }

                lcardsLog.debug(`[LCARdSCard] Registered card ${this._getDisplayId()} as dependent of datasource ${sourceId}`);
            } else {
                lcardsLog.warn(`[LCARdSCard] Datasource ${sourceId} referenced in template but not found in DataSourceManager after timeout`, {
                    cardId: this._getDisplayId()
                });
            }
        }
    }

    /**
     * Whether the card left the page while a datasource was being made or waited for. Subscribing then
     * would keep the card in memory for good: it lets go of the source, and asks again when it is back.
     * @param {string} sourceId
     * @returns {boolean}
     * @private
     */
    _leftDatasource(sourceId) {
        if (!this._offPage) return false;
        this._singletons?.dataSourceManager?.removeCardFromSource(sourceId, this._getDisplayId());
        return true;
    }

    /**
     * Wait for a datasource to become available (with retry logic)
     * @param {string} sourceId - Datasource ID to wait for
     * @param {number} timeoutMs - Maximum time to wait in milliseconds
     * @returns {Promise<Object|null>} DataSource instance or null if timeout
     * @private
     */
    async _waitForDatasource(sourceId, timeoutMs = 5000) {
        const dataSourceManager = this._singletons?.dataSourceManager;
        if (!dataSourceManager) {
            return null;
        }

        const startTime = Date.now();
        const checkInterval = 100; // Check every 100ms

        while (Date.now() - startTime < timeoutMs) {
            const source = dataSourceManager.getSource(sourceId);
            if (source) {
                lcardsLog.trace(`[LCARdSCard] Datasource ${sourceId} found after ${Date.now() - startTime}ms`, {
                    cardId: this._getDisplayId()
                });
                return source;
            }

            // Wait before next check
            await new Promise(resolve => setTimeout(resolve, checkInterval));
        }

        return null;
    }

    /**
     * Recursively extract datasource references from config object
     * Looks for {datasource:name}, {ds:name}, and {name} patterns in string values
     * @param {*} obj - Config object or value to scan
     * @param {Set<string>} refs - Accumulated datasource references
     * @returns {Set<string>} Set of datasource IDs referenced
     * @private
     */
    _extractDatasourceReferences(obj, refs = new Set()) {
        if (!obj) return refs;

        if (typeof obj === 'string') {
            // Match {datasource:name} or {ds:name}
            const explicitMatches = obj.matchAll(/\{(?:datasource|ds):([^}:.]+)(?:[:.][^}]*)?\}/g);
            for (const match of explicitMatches) {
                refs.add(match[1]);
            }

            // Match legacy {name} syntax (but avoid false positives like {entity.state})
            // Only consider it a datasource if it doesn't have a dot (which would be a token)
            const legacyMatches = obj.matchAll(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g);
            for (const match of legacyMatches) {
                const ref = match[1];
                // Skip if it looks like a token (entity, config, variables, etc.)
                if (!['entity', 'config', 'variables', 'hass', 'theme'].includes(ref)) {
                    refs.add(ref);
                }
            }
        } else if (Array.isArray(obj)) {
            obj.forEach(item => this._extractDatasourceReferences(item, refs));
        } else if (typeof obj === 'object') {
            Object.values(obj).forEach(value => this._extractDatasourceReferences(value, refs));
        }

        return refs;
    }

    /**
     * Called when config is set
     * @protected
     */
    _onConfigSet(config) {
        super._onConfigSet(config);

        // Store entity reference if present (a config without an entity lets go of
        // the last one: an entity taken out, or a key that names none)
        this._entity = this._entityStateNow();

        // Load rules from config into RulesEngine if singletons are ready. Every
        // config change sets this card's rules again: changed rules are replaced and
        // rules taken out of the config removed (also when it has none left).
        const hasRules = Array.isArray(config.rules) && config.rules.length > 0;
        if (hasRules || this._ownsRules) {
            if (this._singletons?.rulesEngine) {
                // Singletons already initialized - load rules now
                this._loadRulesFromConfig(hasRules ? config.rules : []);
                this._hasRulesToLoad = false; // Clear flag
            } else {
                // Singletons not ready yet - set flag for loading in _onConnected
                this._hasRulesToLoad = hasRules;
            }
        }

        // Register datasource dependencies from templates if singletons ready
        if (this._singletons?.dataSourceManager) {
            this._registerTemplateDatasourceDependencies();
        }

        lcardsLog.debug(`[LCARdSCard] Config set for ${this._getDisplayId()}`, {
            entity: config.entity,
            hasEntity: !!this._entity,
            rulesCount: config.rules?.length || 0,
            hasAnimations: !!config.animations,
            animationsCount: config.animations?.length || 0,
            hasTapAction: !!config.tap_action,
            hasHoldAction: !!config.hold_action,
            singletonsReady: !!this._singletons,
            finalConfig: config  // Log the entire final config for debugging
        });

        // Process templates whenever config changes (async to support Jinja2)
        if (this._initialized) {
            // Already initialized - schedule template update
            this._scheduleTemplateUpdate();
        } else {
            // First config set before firstUpdated - process templates
            this._processTemplates();
        }
    }

    /**
     * Called when HASS changes.
     * Updates the cached entity reference, propagates the new HASS object to all
     * registered singletons, and schedules a template re-evaluation if needed.
     *
     * @param {Object} newHass - Incoming Home Assistant object.
     * @param {Object} oldHass - Previous Home Assistant object.
     * @protected
     */
    async _onHassChanged(newHass, oldHass) {
        super._onHassChanged(newHass, oldHass);

        lcardsLog.debug(`[LCARdSCard] _onHassChanged called for ${this._cardGuid}`, {
            hasCore: !!window.lcards?.core,
            hasConfig: !!this.config,
            configEntity: this.config?.entity,
            entityState: newHass?.states?.[this.config?.entity]?.state
        });

        // Update entity reference
        if (this._placeShown()) {
            // (the place's weather arrives by its own path: _syncForecastEntity(), before the update)
            this._entityPrev = this._entity;
        } else if (this.config.entity) {
            this._entityPrev = this._entity;
            this._entity = this._entityStateNow(newHass);
            if (this.config.forecast && !this._forecastOff) this._followForecast();

            // Export light color CSS variable if this is a light entity
            this._updateLightColorVariable();
        }

        // Set up efficient entity-based rule monitoring on first HASS (once only)
        lcardsLog.trace(`[LCARdSCard] Checking monitoring setup for ${this._getDisplayId()}`, {
            _hassMonitoringSetup: this._hassMonitoringSetup,
            hasRulesManager: !!(this._singletons?.rulesEngine),
            hasNewHass: !!newHass,
            hasOldHass: !!oldHass,
            oldHassIsNull: oldHass === null,
            oldHassIsUndefined: oldHass === undefined,
            shouldSetup: !this._hassMonitoringSetup && !!(this._singletons?.rulesEngine) && !!newHass && !oldHass
        });

        if (!this._hassMonitoringSetup && this._singletons?.rulesEngine && newHass && !oldHass) {
            this._hassMonitoringSetup = true;
            lcardsLog.trace(`[LCARdSCard] Setting up entity-based monitoring for ${this._getDisplayId()}`);
            try {
                await this._singletons.rulesEngine.setupHassMonitoring(newHass);
                lcardsLog.trace(`[LCARdSCard] Entity-based rule monitoring enabled for ${this._getDisplayId()}`);
            } catch (error) {
                lcardsLog.error(`[LCARdSCard] Failed to setup rule monitoring:`, error);
            }
        }

        // Forward HASS to core singleton ONLY if relevant entities changed
        // This prevents unnecessary subsystem updates when unrelated entities change.
        // A synthetic copy (a parent card's rewritten view, e.g. select menu options)
        // is for this card only and never reaches the shared core.
        if (isSyntheticHass(newHass)) {
            lcardsLog.trace(`[LCARdSCard] Synthetic HASS not forwarded to core for ${this._cardGuid}`);
        } else if (window.lcards?.core) {
            // Check if this card's entity or any rule-dependent entities changed
            const cardEntityChanged = this.config?.entity &&
                oldHass?.states?.[this.config.entity] !== newHass?.states?.[this.config.entity];

            // (what the place it shows is read from: the places service hears it from the core)
            const placeChanged = this._placesRead().some((id) => this._places.entitiesOf(id).some((/** @type {string} */ entityId) =>
                oldHass?.states?.[entityId] !== newHass?.states?.[entityId]));

            const trackedEntitiesChanged = this._trackedEntities?.some(entityId =>
                oldHass?.states?.[entityId] !== newHass?.states?.[entityId]
            );

            // Entities the card subscribed to (subscribeToEntity) count too:
            // their callbacks fire from the core's ingest.
            const subscribed = this._subscribedEntityCounts;
            const subscribedEntitiesChanged = !!subscribed && subscribed.size > 0 &&
                [...subscribed.keys()].some(entityId =>
                    oldHass?.states?.[entityId] !== newHass?.states?.[entityId]
                );

            // A replaced entity, device or area registry (a label, area or device
            // changed): rules with ha_label: targets resolve again. These change rarely.
            const registriesChanged = !!oldHass && (oldHass.entities !== newHass?.entities
                || oldHass.devices !== newHass?.devices || oldHass.areas !== newHass?.areas);

            if (!oldHass || cardEntityChanged || placeChanged || trackedEntitiesChanged || subscribedEntitiesChanged || registriesChanged) {
                lcardsLog.trace(`[LCARdSCard] Forwarding HASS to core.ingestHass() for ${this._cardGuid}`, {
                    reason: !oldHass ? 'initial' : cardEntityChanged ? 'card entity'
                        : trackedEntitiesChanged ? 'tracked entity' : subscribedEntitiesChanged ? 'subscribed entity' : 'registries',
                    cardEntity: this.config?.entity,
                    trackedCount: this._trackedEntities?.length || 0
                });
                window.lcards.core.ingestHass(newHass);
            } else {
                lcardsLog.trace(`[LCARdSCard] Skipping core.ingestHass() - no relevant entity changes for ${this._cardGuid}`);
            }
        } else {
            lcardsLog.warn(`[LCARdSCard] ⚠️ No core singleton available for ${this._cardGuid}`);
        }

        // Check if any tracked entities changed (for Jinja2 template updates)
        if (this._trackedEntities && this._trackedEntities.length > 0) {
            const hasChanges = this._trackedEntities.some(entityId => {
                const oldState = oldHass?.states?.[entityId];
                const newState = newHass?.states?.[entityId];
                return oldState !== newState;
            });

            if (hasChanges) {
                // settings written as templates are worked out again
                this._dynamicTemplateResults = null;
                // Re-process templates when tracked entities change (the first hass has
                // no rendered state to build on: a full pass, as for any other reason)
                this._scheduleTemplateUpdate(oldHass ? 'hass' : undefined);
                // Token and JavaScript templates evaluate without a round trip: the
                // render this change asks for waits for the pass (scheduleUpdate()), so
                // the card renders once, with the new state and its new text together.
                // Jinja2 can wait on Home Assistant, so those cards render the state now.
                if (oldHass && this.hasUpdated && !this._configHasJinja2()) {
                    this._renderWaitsForTemplatePass = true;
                }
            }
        }

        // Home Assistant swapped in its locale-aware formatters (or the locale changed):
        // {entity.state} and friends rendered with the placeholder ones show the raw state
        if (hassFormattersChanged(newHass, oldHass)) {
            this._scheduleTemplateUpdate();
        }

        // Dynamic values follow their entities (nothing to do for a card without any)
        this._refreshDynamicValues();

        // Call card-specific HASS handler
        if (typeof this._handleHassUpdate === 'function') {
            this._handleHassUpdate(newHass, oldHass);
        }

        // Provenance: which state branch applies now
        const entityId = this.config?.entity;
        if (entityId && oldHass?.states?.[entityId] !== newHass?.states?.[entityId]) {
            this._trackStateBranches();
        }
    }

    /**
     * Called when connected to DOM
     * @protected
     */
    async _onConnected() {
        super._onConnected();
        // console keys are followed only while the card is on the page
        this._followConsoleKeys();
        // ...and the key the entity comes from may have changed meanwhile
        this._followEntityKey();
        this._entityKeyChanged();
        // ...and so may the keys its text reads ({console:key})
        if (this._consoleTokenKeys) {
            this._followConsoleTokens();
            if (this._initialized) this._scheduleTemplateUpdate();
        }
        this._followForecast();
        this._followPlace();

        // Re-populate the per-card light-colour CSS variable when the card reconnects
        // (e.g. after HA enters/exits edit mode). _onHassChanged is NOT re-fired on
        // reconnect unless HASS itself changes, so the variable removed by
        // _cleanupLightColorVariable() in _onDisconnected would never be recreated.
        if (this._entity) {
            this._updateLightColorVariable();
        }

        // Theme override / alert-mode subscriptions are dropped in _onDisconnected
        this._subscribeThemeChanges();

        // Re-establish ResizeObserver + window listener if auto-sizing was enabled
        // but the observer was cleaned up during a previous disconnect.
        // (Lit's firstUpdated only fires once, so _setupAutoSizing won't be called
        // again automatically when HA reconnects a card after view navigation.)
        if (this._autoSizingEnabled && !this._resizeObserver) {
            lcardsLog.debug(`[LCARdSCard] Re-establishing auto-sizing after reconnect: ${this._getDisplayId()}`);
            this._setupAutoSizing(this._autoSizingCallback ?? null);
        }

        // Initialize singleton access
        this._offPage = false;
        this._initializeSingletons();

        // Reconnected before its rules were released (a move, edit mode): keep them
        this._cancelRulesRelease();

        // Its Jinja2 templates were released on disconnect: a pass holds them again
        if (this._liveTemplatesReleased && this._initialized) {
            this._liveTemplatesReleased = false;
            this._scheduleTemplateUpdate();
        }

        // Now that singletons are initialized, register datasource dependencies from templates
        if (this._singletons?.dataSourceManager && this.config) {
            this._registerTemplateDatasourceDependencies();
        }

        // Re-run data_sources processing if it was skipped during setConfig (singletons not ready yet)
        if (this._singletons?.dataSourceManager && this.config?.data_sources && !this._registeredDataSources?.size) {
            lcardsLog.debug(`[LCARdSCard] Re-processing data_sources after singletons available: ${this._getDisplayId()}`);
            // Chain onto _configProcessingPromise so subclasses that await it (e.g. lcards-chart) get sources ready
            const retryPromise = this._processDataSourcesConfig(this.config.data_sources).catch(err => {
                lcardsLog.error(`[LCARdSCard] data_sources re-processing failed:`, err);
            });
            this._configProcessingPromise = Promise.resolve(this._configProcessingPromise).then(() => retryPromise);
        }

        // Now that singletons are initialized, load rules from config
        if (this._hasRulesToLoad && this.config.rules) {
            this._loadRulesFromConfig(this.config.rules);
            this._hasRulesToLoad = false; // Clear flag after loading

            // IMPORTANT: Set up monitoring AFTER rules are compiled (so dependency index is populated)
            // Try to setup monitoring now that we have singletons AND rules (if HASS already arrived)
            if (!this._hassMonitoringSetup && this._singletons?.rulesEngine && this._hass) {
                this._hassMonitoringSetup = true;
                lcardsLog.trace(`[LCARdSCard] Setting up entity-based monitoring (after rules loaded) for ${this._getDisplayId()}`, {
                    hasRulesEngine: !!this._singletons.rulesEngine,
                    hasHass: !!this._hass,
                    hasConnection: !!this._hass?.connection,
                    hasSubscribeEvents: !!(this._hass?.connection?.subscribeEvents)
                });
                try {
                    await this._singletons.rulesEngine.setupHassMonitoring(this._hass);
                    // Verify it actually worked
                    if (this._singletons.rulesEngine.hassUnsubscribe) {
                        lcardsLog.trace(`[LCARdSCard] Entity-based rule monitoring enabled for ${this._getDisplayId()}`);
                    } else {
                        lcardsLog.debug(`[LCARdSCard] setupHassMonitoring() completed but no subscription created for ${this._getDisplayId()} (likely another card's setup is in progress)`);
                    }
                } catch (error) {
                    lcardsLog.error(`[LCARdSCard] Failed to setup rule monitoring:`, error);
                }
            }
        }

        // Reconnected (HA moves cards between columns while laying out a view, edit
        // mode, navigation): the disconnect unregistered the card from the rules
        // engine, so register again, or it would ignore rule changes until a reload.
        if (this._initialized && this._rulesRegistration && !this._overlayRegistered) {
            const { overlayId, type, tags } = this._rulesRegistration;
            lcardsLog.debug(`[LCARdSCard] Re-registering for rules after reconnect: ${this._getDisplayId()}`);
            this._registerOverlayForRules(overlayId, type, tags);
        }

        lcardsLog.trace(`[LCARdSCard] Connected: ${this._getDisplayId()}`);
    }

    /**
     * Subscribe (idempotently) to theme token override changes and alert-mode
     * palette changes. Colours resolved to concrete values (SVG attributes,
     * Canvas2D, charts) cannot follow a CSS variable change on their own.
     * @protected
     */
    _subscribeThemeChanges() {
        if (!this._themeOverridesChangedHandler) {
            this._themeOverridesChangedHandler = (/** @type {Event} */ event) => {
                // An alert shifted some themed scopes (ThemeManager.refreshAlertScopes()):
                // only the cards inside them have new colours. Every card on the page
                // used to re-process its config for one themed section.
                const scopes = /** @type {CustomEvent} */ (event)?.detail?.scopes;
                if (Array.isArray(scopes) && !this._isInsideAny(scopes)) return;
                this._reprocessForThemeChange();
            };
            window.addEventListener('lcards:theme-overrides-changed', this._themeOverridesChangedHandler);
        }
        if (this.hasUpdated && !this._viewThemeWait && window.lcards?.core?.themeManager?.viewThemePending?.(this)) {
            this._viewThemeWait = new Promise((resolve) => { this._viewThemeRelease = resolve; });
        }
        if (!this._themeScopeChangedHandler) {
            // Home Assistant changed the theme of a scope this card sits in (the view's
            // theme lands after the view's cards are connected again on a tab switch:
            // ThemeManager._watchViewTheme()). The variables under the card changed,
            // as for an alert mode: repaint what was drawn from them.
            this._themeScopeChangedHandler = (/** @type {Event} */ event) => {
                const scopes = /** @type {CustomEvent} */ (event)?.detail?.scopes;
                if (Array.isArray(scopes) && !this._isInsideAny(scopes)) return;
                // A render held for this theme (scheduleUpdate()) goes ahead now
                this._viewThemeRelease?.();
                this._onAlertModeChanged(window.lcards?.core?.themeManager?.getAlertMode?.() ?? 'green_alert');
            };
            window.addEventListener('lcards:theme-scope-changed', this._themeScopeChangedHandler);
        }
        const themeManager = window.lcards?.core?.themeManager;
        if (!this._alertModeSubscription && themeManager?.subscribeToAlertMode) {
            this._alertModeSubscription = themeManager.subscribeToAlertMode((mode) => this._onAlertModeChanged(mode));
        }
    }

    /**
     * Whether this card sits inside one of `elements`, through shadow roots.
     * @param {Element[]} elements
     * @returns {boolean}
     * @protected
     */
    _isInsideAny(elements) {
        const targets = new Set(elements);
        /** @type {any} */
        let node = this;
        while (node) {
            if (targets.has(node)) return true;
            node = node.parentElement ?? node.getRootNode?.()?.host ?? null;
        }
        return false;
    }

    /**
     * Re-run processConfig and re-render: processConfig bakes resolved theme:
     * token values into this.config, so a plain requestUpdate would re-render
     * with stale values.
     * @protected
     */
    _reprocessForThemeChange() {
        if (this._rawConfig) {
            // Supersede any in-flight config run before launching a new one.
            // _processConfigAsync increments _configRunId on entry, but preemptively
            // bumping it here means an already-running run will see a mismatch
            // at its next await checkpoint and abort before we even start.
            this._configRunId++;
            this._processConfigAsync(this._rawConfig).catch(err => {
                lcardsLog.warn('[LCARdSCard] Theme change re-process failed:', err);
            });
        } else {
            this.requestUpdate();
        }
    }

    /**
     * An alert mode has rewritten the palette. Called by ThemeManager the moment
     * the CSS variables are written (while a transition still hides the swap),
     * after the token cache is cleared. Default: re-process and re-render.
     * Subclasses with a cheaper repaint override this.
     * @param {string} _mode - New alert mode
     * @protected
     */
    _onAlertModeChanged(_mode) {
        this._reprocessForThemeChange();
        this._refreshBackgroundAnimationColors();
    }

    /**
     * Rebuild a background animation (if the card has one) so its Canvas2D
     * colours follow a palette change.
     * @protected
     */
    _refreshBackgroundAnimationColors() {
        /** @type {any} */ (this)._backgroundRenderer?.refreshColors?.(this.hass, this._entity, this.config);
    }

    /**
     * Called on first update
     * @protected
     */
    _onFirstUpdated(changedProperties) {
        super._onFirstUpdated(changedProperties);

        // Mark as initialized
        this._initialized = true;

        // Theme override and alert-mode subscriptions (also re-made on every
        // reconnect in _onConnected; core may not have been ready at first connect)
        this._subscribeThemeChanges();

        // NOTE: Do NOT register rules callback here - subclasses should call
        // _registerOverlayForRules() in their own _handleFirstUpdate() hook
        // to avoid duplicate registrations

        // Call card-specific initialization
        if (typeof this._handleFirstUpdate === 'function') {
            this._handleFirstUpdate(changedProperties);
        }

        lcardsLog.trace(`[LCARdSCard] First updated: ${this._getDisplayId()}`);
    }

    // ============================================================================
    // Subclass Hook Stubs
    // These are no-ops in LCARdSCard — subclasses override them as needed.
    // Declaring them here gives TypeScript visibility so it doesn't flag the
    // `typeof this._x === 'function'` guard calls in the base class as errors.
    // ============================================================================

    /**
     * Called once after first render. Override in subclasses for setup.
     * @param {import('lit').PropertyValues} _changedProperties
     * @protected
     */
    _handleFirstUpdate(_changedProperties) {}

    /**
     * Called whenever the HASS object changes. Override in subclasses.
     * @param {object} _newHass
     * @param {object} _oldHass
     * @protected
     */
    _handleHassUpdate(_newHass, _oldHass) {}

    /**
     * Called when rule patches change. Override in subclasses to re-resolve styles.
     * @protected
     */
    _onRulePatchesChanged() {}

    /**
     * Called after config is processed by CoreConfigManager. Override in subclasses.
     * @protected
     */
    _onConfigUpdated() {}

    /**
     * Called during template processing. Override in subclasses for custom template handling.
     * May report whether any template result changed (true / false), which lets
     * _scheduleTemplateUpdate() skip a redundant render; undefined always renders.
     * @returns {unknown}
     * @protected
     */
    _processCustomTemplates() { return undefined; }

    /**
     * Setup ResizeObserver for automatic container size tracking
     * Enables cards to automatically respond to grid cell size changes
     *
     * Subclasses should:
     * 1. Call this method in their initialization (e.g., _handleFirstUpdate)
     * 2. Store size in this._containerSize = { width, height }
     * 3. Use the size values in their rendering logic
     *
     * @param {Function|null} onResize - Optional callback: (width, height) => void
     * @protected
     *
     * @example
     * _handleFirstUpdate() {
     *     super._handleFirstUpdate();
     *     this._setupAutoSizing((width, height) => {
     *         this._containerSize = { width, height };
     *         this.requestUpdate();
     *     });
     * }
     */
    _setupAutoSizing(onResize = null) {
        // MSD context: the card is inside an SVG foreignObject whose visual size changes
        // with the SVG viewBox scale. getBoundingClientRect() on the host returns the
        // *visually scaled* size (SVG user units × viewBox scale), not the CSS layout size.
        // If the window-resize fallback used that value as _containerSize, the viewBox
        // would be set to the scaled size and fonts would always render at the same absolute
        // pixel count regardless of MSD card size (the original bug).
        //
        // Instead: lock _containerSize at the design dimensions the MSD author specified.
        // With a fixed viewBox="0 0 W H" and SVG width="100%", 1 SVG unit maps to
        // (foreignObject CSS px / W) page pixels — content scales proportionally. ✓
        const msdDesignAttr = this.getAttribute?.('data-msd-design-size');
        if (msdDesignAttr) {
            const [w, h] = msdDesignAttr.split(',').map(Number);
            if (w > 0 && h > 0) {
                this._autoSizingCallback = onResize;
                this._autoSizingEnabled = true; // keeps reconnect path working
                // _resizeObserver intentionally left null — SVG handles all scaling
                this._containerSize = { width: w, height: h };
                onResize?.(w, h);
            }
            return;
        }

        // Clean up existing observer and window handler if any
        if (this._resizeObserver) {
            this._resizeObserver.disconnect();
        }
        if (this._windowResizeHandler) {
            window.removeEventListener('resize', this._windowResizeHandler);
            this._windowResizeHandler = null;
        }

        // Reset the parent-margin height correction so the rAF first-measurement block
        // re-detects the current layout context (the card may have moved from a
        // layout-card context with card_margin to a sections view, or vice-versa).
        // A configured height stays (LCARdSNativeCard._onConfigSet set it).
        const configuredH = this.config?.height !== undefined && this.config?.height !== null && this.config?.height !== '';
        if (!configuredH) this.style.removeProperty('height');
        this._parentMarginV = undefined;
        // The first ResizeObserver callback after this takes the measure path (margin
        // re-detection) rather than the debounced update path. A size measured before
        // (the card was disconnected and connected again: a tab switch, a move) stays
        // meanwhile, so the card is not drawn at the fallback size and then again at
        // the size it already had; the fresh measurement replaces it only when it
        // differs. A card never measured starts without a size, as before.
        if (!this._sizeMeasured) this._containerSize = null;
        let firstMeasure = true;
        let firstMeasureQueued = false;
        /** The last size seen was none: the card is not on the page (also read by _entityKeyChanged) */
        this._hasNoBox = false;
        /** When it came on the page (performance.now()) */
        let onPageAt = 0;

        // Persist callback reference so it can be restored on reconnect
        this._autoSizingCallback = onResize;
        this._autoSizingEnabled = true;

        // Debounce timer for ResizeObserver — prevents feedback loops on Android WebView
        // where browser chrome (address bar) sliding in/out causes rapid small height changes.
        let _roDebounceTimer = null;

        this._resizeObserver = new ResizeObserver(entries => {
            if (entries.length === 0) return;

            // Capture the latest entry immediately (before the debounce fires).
            // ResizeObserver may batch multiple entries; we always want the last one.
            const { width: rawW, height: rawH } = entries[entries.length - 1].contentRect;

            // Round to whole pixels.  Android Chrome WebView can report sub-pixel
            // variations as the browser toolbar slides in/out during scroll; exact
            // float comparisons react to those 0.x px jitters and cause an infinite
            // render loop that slowly shrinks the card height.
            const width  = Math.round(rawW);
            const height = Math.round(rawH);

            const applySize = () => {
                if (!this.isConnected) return;
                // Not on the page (its area of a layout is closed, a hidden tab): no size to draw at.
                // The card keeps the one it had, so it is right the moment it shows again. (Taking
                // 0 by 0 drew every card of a drawer at that size, and each opening showed them so
                // until the resize below caught up: squeezed text for a third of a second, 2026-12-31.)
                if (width === 0 && height === 0) return;

                // Only process if size actually changed (2 px hysteresis to absorb
                // Android viewport jitter without masking real layout changes).
                const prevW = this._containerSize ? Math.round(this._containerSize.width)  : null;
                const prevH = this._containerSize ? Math.round(this._containerSize.height) : null;

                if (prevW === null ||
                    Math.abs(width  - prevW) >= 2 ||
                    Math.abs(height - /** @type {number} */ (prevH)) >= 2) { // non-null when prevW is

                    // Update stored size
                    this._containerSize = { width, height };
                    this._sizeMeasured = true;

                    lcardsLog.trace(`[LCARdSCard] Container resized to ${width}x${height} for ${this._getDisplayId()}`);

                    // Call custom callback if provided
                    if (onResize && typeof onResize === 'function') {
                        onResize(width, height);
                    } else {
                        // Default: trigger re-render
                        this.requestUpdate();
                    }
                }
            };

            // First measurement: defer by one animation frame, then re-measure fresh.
            //
            // Why rAF and not immediate?
            // Some parent components (notably custom:layout-card in grid mode) inject
            // a <style> block that sets CSS variables like --card-margin inside their
            // own `firstUpdated()` lifecycle hook.  `firstUpdated()` fires as a
            // microtask (via updateComplete) which runs BEFORE the first animation
            // frame.  If we commit the first size synchronously in the ResizeObserver
            // callback (which fires during the same layout pass as the initial render,
            // before the microtask queue has fully drained for all ancestor components),
            // we may capture the full un-margined track width/height.  When the parent
            // then injects the margin style, the card has already baked over-sized pixel
            // geometry into its SVG; because .button-container > svg has
            // `overflow: visible`, that geometry paints outside the grid cell boundary.
            //
            // Deferring by one rAF guarantees:
            //   1. All ancestor firstUpdated() microtasks have run and injected their
            //      styles (--card-margin, gap, padding, etc.).
            //   2. The browser has performed a layout pass with those styles applied.
            //   3. We re-read the element's bounding rect FRESH at rAF time, so the
            //      captured size from the ROb entry (which might be stale if a second
            //      ROb fired in the same frame with a newer size) is not used.
            //
            // Trade-off: the initial render shows CSS fallback dimensions for ~16 ms.
            // Cards that specify config.width / config.height are unaffected (they use
            // those config values rather than _containerSize for SVG generation).
            //
            // Subsequent changes: debounce at 150 ms to absorb rapid viewport
            // jitter (e.g. Android toolbar slide-in/out) without looping.
            if (firstMeasure) {
                clearTimeout(_roDebounceTimer);
                if (firstMeasureQueued) return;
                firstMeasureQueued = true;
                // Two frames later: the first frame lets all ancestor `firstUpdated()`
                // microtasks complete AND the browser recalculate styles (including
                // injected --card-margin).  The second frame ensures the style
                // recalculation has been fully committed before we call
                // getComputedStyle — a single rAF can fire before CSSOM has
                // propagated a dynamically-injected <style> block.
                // The measurement runs in the shared pass (scheduleFirstMeasure()).
                let marginV = 0;
                /** @type {{ width: number, height: number }|null} */
                let cr = null;
                let connected = false;
                scheduleFirstMeasure({
                    readMargin: () => {
                        connected = this.isConnected;
                        if (!connected) return;
                    // ── Margin compensation ────────────────────────────────────────
                    // Problem: our immediate DOM parent (typically HA's `hui-card`) has
                    // `height: 100%` in its own shadow DOM, which makes its content-box
                    // equal to the full grid-track height — ignoring its own CSS margins.
                    // Our `:host { height: 100% }` then also resolves to that inflated
                    // track height.  With `layout-card` card_margin applied, the card
                    // visually overflows its grid row by 2 × vertical_margin.
                    //
                    // Fix: read OUR OWN computed margins (not the parent's).
                    // layout-card applies card_margin via `#root > * { margin: ... }`
                    // which targets the card element itself — so getComputedStyle(this)
                    // is where the resolved margin values live, not on the parent div.
                    // We then set `height: calc(100% - Npx)` on `:host` so the element
                    // fills only the margin-adjusted space.  getBoundingClientRect()
                    // below forces a synchronous layout flush so the measurement already
                    // reflects the corrected height.
                    //
                    // Context breakdown:
                    //  • sections view  → no margin on card element → subtract 0 → no change ✓
                    //  • layout-card    → card_margin applied to us (e.g. 10px top, 30px bottom)
                    //                     → height: calc(100% - 40px) → correct ✓
                    //  • masonry/plain  → default HA margin ~4+8=12px on card, BUT parent
                    //                     height is `auto`, so calc(100% - 12px) on an
                    //                     auto-height parent resolves to `auto` →
                    //                     min-height floor applies as before ✓
                        const myStyle = window.getComputedStyle(this);
                        marginV = (parseFloat(myStyle.marginTop)    || 0)
                                + (parseFloat(myStyle.marginBottom) || 0);
                    },
                    write: () => {
                        if (!connected) return;
                        // A configured height wins (LCARdSNativeCard._onConfigSet set it):
                        // clearing it here lost `height` on every card that doesn't
                        // re-apply it in render (a slider with height: 50% filled its cell).
                        const configuredH = this.config?.height !== undefined && this.config?.height !== null && this.config?.height !== '';
                        if (configuredH) {
                            this._parentMarginV = undefined;
                        } else if (marginV > 0) {
                            this.style.height = `calc(100% - ${marginV}px)`;
                            this._parentMarginV = marginV; // cache for reconnect / window.resize
                        } else {
                            if (this.style.height) this.style.removeProperty('height');
                            this._parentMarginV = 0;
                        }
                    },
                    readSize: () => {
                        if (!connected) return;
                        // Re-read size after the margin write (reading it brings layout up to date).
                        const freshRef = this.shadowRoot?.querySelector('.lcards-size-ref') ?? this;
                        cr = freshRef ? layoutSize(freshRef) : null;
                    },
                    commit: () => {
                        firstMeasureQueued = false;
                        // Disconnected meanwhile: the next callback measures again
                        if (!connected) return;
                        firstMeasure = false;
                        if (cr && (cr.width > 0 || cr.height > 0)) {
                            this._hasNoBox = false;
                            onPageAt = performance.now();
                            if (this._entityKeyStale) this._entityKeyChanged();
                            const freshW = Math.round(cr.width);
                            const freshH = Math.round(cr.height);
                            // The size the card already had (kept across a reconnect): nothing to draw
                            const prev = this._containerSize;
                            if (prev && Math.abs(freshW - Math.round(prev.width)) < 2 && Math.abs(freshH - Math.round(prev.height)) < 2) {
                                lcardsLog.trace(`[LCARdSCard] First size (rAF) unchanged: ${freshW}x${freshH} for ${this._getDisplayId()}`);
                                return;
                            }
                            this._containerSize = { width: freshW, height: freshH };
                            this._sizeMeasured = true;
                            lcardsLog.trace(`[LCARdSCard] First size (rAF): ${freshW}x${freshH} for ${this._getDisplayId()}`);
                            if (onResize && typeof onResize === 'function') {
                                onResize(freshW, freshH);
                            } else {
                                this.requestUpdate();
                            }
                        } else {
                            // Element not yet visible (e.g. hidden tab, loading overlay, a closed
                            // area): the size it gets when it shows is taken at once (offPage).
                            this._hasNoBox = true;
                            applySize();
                        }
                    }
                });
            } else {
                clearTimeout(_roDebounceTimer);
                if (width === 0 && height === 0) { this._hasNoBox = true; return; }
                // On the page again, or for the first time: drawn at its size in the frame that shows
                // it. Only a resize of a card that shows is gathered (a window being dragged).
                if (this._hasNoBox || !this._sizeMeasured) {
                    this._hasNoBox = false;
                    onPageAt = performance.now();
                    // (the key that names its entity changed while it was away)
                    if (this._entityKeyStale) this._entityKeyChanged();
                    applySize();
                } else if (performance.now() - onPageAt < ON_PAGE_FOLLOW_MS) {
                    // Its cell is still opening (a track that glides open with a card nothing holds
                    // at its size, one that spans several tracks): it follows frame by frame.
                    // Gathered, it stood at the size of the first frame while its cell grew, and
                    // was drawn stretched to the cell.
                    applySize();
                } else {
                    _roDebounceTimer = setTimeout(applySize, 150);
                }
            }
        });

        // Observe the sizing-reference div instead of `this`.
        // The size-ref is an empty, content-free div with `position:absolute; inset:0`
        // that is sized purely by CSS/grid — it has no SVG intrinsic dimensions.
        // Observing `this` would create a feedback loop:
        //   SVG pixel w/h → card intrinsic size → ResizeObserver → re-render → svg w/h changes...
        // The size-ref breaks that loop while still reflecting the true grid-allocated size,
        // and naturally responds to sidebar/DevTools resizes without a window.resize listener.
        const sizeRefTarget = this.shadowRoot?.querySelector('.lcards-size-ref') ?? this;
        this._resizeObserver.observe(sizeRefTarget);

        // FALLBACK: window 'resize' listener
        //
        // ResizeObserver observes the shadow-host's contentRect. In certain
        // layout scenarios — notably when the parent uses a JavaScript-driven
        // grid system (e.g. custom:grid-layout) that resizes children via
        // inline styles, or when the browser opens/closes DevTools causing a
        // viewport change — the contentRect change may not propagate back to
        // the shadow-host element, so ResizeObserver silently misses the event.
        //
        // This fallback listens to the native window 'resize' event (which
        // always fires on a viewport change) and directly measures the
        // element via getBoundingClientRect() to detect any dimension change.
        let _resizeDebounceTimer = null;
        this._windowResizeHandler = () => {
            clearTimeout(_resizeDebounceTimer);
            _resizeDebounceTimer = setTimeout(() => {
                if (!this.isConnected) return;

                // The same element, rounding and hysteresis as the ResizeObserver path:
                // measuring the host to a tenth of a pixel here made every card with a
                // fractional size render once more after each real resize (2026-12-09).
                const ref = this.shadowRoot?.querySelector('.lcards-size-ref') ?? this;
                const rect = layoutSize(ref);
                // Skip if element has no size yet (hidden / not yet painted)
                if (!rect || (rect.width === 0 && rect.height === 0)) return;

                const w = Math.round(rect.width);
                const h = Math.round(rect.height);
                const cw = this._containerSize ? Math.round(this._containerSize.width) : null;
                const ch = this._containerSize ? Math.round(this._containerSize.height) : null;

                if (cw === null || Math.abs(w - cw) >= 2 || Math.abs(h - /** @type {number} */ (ch)) >= 2) {
                    this._containerSize = { width: w, height: h };
                    this._sizeMeasured = true;

                    lcardsLog.trace(`[LCARdSCard] window.resize: container now ${w}x${h} for ${this._getDisplayId()}`);

                    if (this._autoSizingCallback && typeof this._autoSizingCallback === 'function') {
                        this._autoSizingCallback(w, h);
                    } else {
                        this.requestUpdate();
                    }
                }
            }, 100);
        };
        window.addEventListener('resize', this._windowResizeHandler);

        lcardsLog.trace(`[LCARdSCard] Auto-sizing enabled for ${this._getDisplayId()}`, {
            element: this.tagName,
            hasCallback: !!onResize
        });
    }

    /**
     * Initialize singleton system access
     * @private
     */
    _initializeSingletons() {
        try {
            // Get core singletons via unified API
            const core = window.lcards?.core;

            if (!core) {
                lcardsLog.warn(`[LCARdSCard] Core singletons not available`);
                return;
            }

            const animationManager = core.getAnimationManager();
            lcardsLog.trace(`[LCARdSCard] AnimationManager singleton check for ${this._cardGuid}`, {
                hasGetMethod: typeof core.getAnimationManager === 'function',
                managerResult: !!animationManager,
                managerType: animationManager?.constructor?.name,
                coreAnimMgr: !!core.animationManager,
                directAccess: !!core.animationManager
            });

            this._singletons = {
                systemsManager: core.systemsManager,
                themeManager: core.getThemeManager(),
                rulesEngine: core.rulesManager,
                animationManager: animationManager,
                dataSourceManager: core.dataSourceManager,
                validationService: core.validationService,
                stylePresetManager: core.getStylePresetManager()
            };

            // Register this card with LCARdSCore (populates _cardInstances and delegates to SystemsManager)
            // NOTE: _cardContext is intentionally not stored — cards access systems via this._singletons.
            if (core && this._cardGuid) {
                Promise.resolve(core.registerCard(this._cardGuid, this, this.config))
                    .then(() => {
                        lcardsLog.trace(`[LCARdSCard] Registered with LCARdSCore: ${this._cardGuid}`);
                    })
                    .catch(err => {
                        lcardsLog.error(`[LCARdSCard] Failed to register with LCARdSCore: ${this._cardGuid}`, err);
                    });
            }

            lcardsLog.trace(`[LCARdSCard] Singletons initialized for ${this._cardGuid}`, {
                hasSystemsManager: !!this._singletons.systemsManager,
                hasTheme: !!this._singletons.themeManager,
                hasRules: !!this._singletons.rulesEngine,
                hasAnimations: !!this._singletons.animationManager,
                hasDataSources: !!this._singletons.dataSourceManager
            });

        } catch (error) {
            lcardsLog.error(`[LCARdSCard] Singleton initialization failed:`, error);
        }
    }

    // ============================================================================
    // RULES INTEGRATION - Dynamic styling via RulesEngine
    // ============================================================================

    /**
     * Set this card's rules in the shared RulesEngine (RulesEngine.setCardRules):
     * the card instance owns them, so a config change replaces them and an empty
     * list removes them. Pack rules with the same id are left alone.
     *
     * @param {Array} rules - Array of rule objects from card config ([] removes the card's rules)
     * @private
     */
    _loadRulesFromConfig(rules) {
        if (!this._singletons?.rulesEngine) {
            lcardsLog.warn('[LCARdSCard] RulesEngine not available, cannot load rules from config');
            return;
        }

        // Back (or still) connected: the rules stay, nothing to remove later
        this._cancelRulesRelease();

        try {
            const rulesEngine = this._singletons.rulesEngine;
            // Get source card ID for tracking
            const sourceCardId = this.config?.id || this._cardGuid || 'unknown-card';
            // Infer card type from config.type or constructor name
            const sourceCardType = this.config?.type?.replace('custom:', '') || this.constructor.name || 'simple';

            const list = Array.isArray(rules) ? rules : [];
            const counts = rulesEngine.setCardRules(this._cardGuid, list, { sourceCardId, sourceCardType });
            this._ownsRules = list.length > 0;

            if (counts.added || counts.replaced || counts.removed) {
                lcardsLog.debug(`[LCARdSCard] Rules from ${sourceCardId} (${sourceCardType}): +${counts.added} ~${counts.replaced} -${counts.removed}. Total rules in engine: ${rulesEngine.rules.length}`);
            }
        } catch (error) {
            lcardsLog.error('[LCARdSCard] Failed to load rules from config:', error);
        }
    }

    /**
     * After a disconnect, remove this card's rules unless it connects again
     * within RULES_RELEASE_MS. Home Assistant disconnects and reconnects cards
     * when it lays out a view, enters edit mode or moves a card; a card that
     * stays away (deleted, or on a view no longer shown) takes its rules with it
     * and sets them again if it comes back (_onConnected).
     * @private
     */
    _scheduleRulesRelease() {
        if (!this._ownsRules || this._rulesReleaseTimer) return;
        const rulesEngine = this._singletons?.rulesEngine;
        if (!rulesEngine) return;
        this._rulesReleaseTimer = setTimeout(() => {
            this._rulesReleaseTimer = null;
            if (this.isConnected) return;
            rulesEngine.removeCardRules(this._cardGuid);
            this._ownsRules = false;
            // Set them again on the next connect
            this._hasRulesToLoad = Array.isArray(this.config?.rules) && this.config.rules.length > 0;
        }, RULES_RELEASE_MS);
    }

    /** @private */
    _cancelRulesRelease() {
        if (this._rulesReleaseTimer) {
            clearTimeout(this._rulesReleaseTimer);
            this._rulesReleaseTimer = null;
        }
    }

    /**
     * Register this card's overlay with the RulesEngine for dynamic styling based on entity states
     *
     * This method integrates the card with the RulesEngine, enabling rule-based style patches
     * to be applied dynamically when entity states change. It should be called once during
     * card initialization (typically in _handleFirstUpdate()).
     *
     * **What it does:**
     * 1. Registers overlay with CoreSystemsManager for metadata tracking
     * 2. Sets up callback with RulesEngine for rule re-evaluation
     * 3. Triggers initial rule evaluation if HASS is available
     * 4. Caches rule patches for efficient style merging
     *
     * **Lifecycle:**
     * - Called by subclass in _handleFirstUpdate()
     * - Automatically triggers initial evaluation if HASS available
     * - Sets up callback for future rule re-evaluations
     * - Cleanup handled automatically in _onDisconnected()
     *
     * @param {string} overlayId - Overlay id rules target (the card's `id`, else e.g. 'lcards-button-' + cardGuid)
     * @param {string} type - Overlay type matched by `type:` selectors ('button', 'slider', 'msd-card', ...)
     * @param {string|Array<string>} [tags] - Tags matched by `tag:` selectors
     *
     * @example
     * // In your card's _handleFirstUpdate():
     * _handleFirstUpdate() {
     *     super._handleFirstUpdate();
     *
     *     this._registerOverlayForRules(
     *         this.config.id || `lcards-button-${this._cardGuid}`,
     *         'button',
     *         this.config.tags || []
     *     );
     *
     *     this._resolveButtonStyle(); // Initial style resolution
     * }
     *
     * @protected
     */
    _registerOverlayForRules(overlayId, type, tags = []) {
        // Remembered so _onConnected can register again: a disconnect unregisters
        // the card, and the first update (where cards call this) never runs again.
        this._rulesRegistration = { overlayId, type, tags };

        if (!this._singletons?.rulesEngine || !this._singletons?.systemsManager) {
            lcardsLog.debug('[LCARdSCard] Rules or SystemsManager not available, skipping overlay registration');
            return;
        }

        // Prevent duplicate registration
        if (this._overlayRegistered) {
            lcardsLog.warn(`[LCARdSCard] Overlay already registered for ${this._getDisplayId()}, skipping duplicate registration`);
            return;
        }

        // Use the provided overlayId directly (no suffix appending)
        // For simple cards with single overlays, pass the card ID directly
        // This makes rule targeting intuitive: user sets id:my_button, rule targets my_button
        this._overlayId = overlayId;
        this._overlayTags = Array.isArray(tags) ? tags : [tags];

        // Register overlay with CoreSystemsManager
        this._singletons.systemsManager.registerOverlay(this._overlayId, {
            id: this._overlayId,
            type: type,
            tags: this._overlayTags,
            sourceCardId: this._cardGuid,
            // `ha_label:` selectors match the card's entity's Home Assistant labels
            getEntity: () => this.config?.entity,
            // The card's own animation scope, so rule animations reach it whatever
            // the card names its scope (slider, chart, MSD don't use {type}-{guid})
            animationScope: this._getAnimationSetup().overlayId
        });

        // Register callback with RulesEngine (SINGLE callback per card)
        // Callback evaluates rules and applies relevant patches
        const callback = async () => {
            lcardsLog.trace(`[LCARdSCard] Rules re-evaluation callback triggered for ${this._overlayId}`);

            try {
                // Evaluate dirty rules to get patches
                const rulesEngine = this._singletons?.rulesEngine;
                if (!rulesEngine) return; // card torn down since the callback was registered
                const ruleResults = await rulesEngine.evaluateDirty({
                    entity: this.config?.entity,  // Pass bound entity ID for JavaScript context
                    getEntity: (entityId) => {
                        const state = this.hass?.states?.[entityId];
                        lcardsLog.trace(`[LCARdSCard] getEntity(${entityId}) => ${state?.state}`);
                        return state;
                    }
                });

                // Apply patches if any exist
                if (ruleResults && ruleResults.overlayPatches) {
                    this._applyRulePatches(ruleResults.overlayPatches);
                }
                // Results that are not overlay patches (an MSD's base_svg filters)
                if (ruleResults) this._applyRuleResults(ruleResults);
            } catch (error) {
                lcardsLog.error(`[LCARdSCard] Error in rules callback for ${this._overlayId}:`, error);
            }
        };

        this._singletons.rulesEngine.setReEvaluationCallback(callback);
        this._rulesCallback = callback; // Store function reference for cleanup

        this._overlayRegistered = true;
        // dynamic values wait for the overlay id (their patch is addressed to it): a
        // patch worked out before now was stored, not applied
        this._refreshDynamicValues();
        if (this._dynamicPatch) this._applyRulePatches(this._ruleOverlayPatches ?? []);

        lcardsLog.debug(`[LCARdSCard] Registered overlay for rules: ${this._overlayId}`, {
            tags: this._overlayTags,
            cardGuid: this._cardGuid
        });

        // Trigger initial rule evaluation if HASS is already available
        // This ensures rules are applied even if the light is already ON during page load
        if (this.hass) {
            lcardsLog.trace(`[LCARdSCard] HASS available, triggering initial rule evaluation for ${this._overlayId}`);
            this._singletons.rulesEngine.markAllDirty();
            // Trigger the callback we just registered
            if (this._rulesCallback) {
                this._rulesCallback();
            }
        }
    }

    /**
     * Unregister overlay from rules system during cleanup
     * @protected
     */
    _unregisterOverlayFromRules() {
        if (!this._overlayRegistered) {
            return; // Nothing to clean up
        }

        // Remove callback from RulesEngine
        if (this._rulesCallback && this._singletons?.rulesEngine) {
            this._singletons.rulesEngine.removeReEvaluationCallback(this._rulesCallback);
            this._rulesCallback = null;
            lcardsLog.debug(`[LCARdSCard] Removed rules callback for ${this._overlayId}`);
        }

        // Unregister overlay from SystemsManager
        if (this._overlayId && this._singletons?.systemsManager) {
            this._singletons.systemsManager.unregisterOverlay(this._overlayId);
            lcardsLog.debug(`[LCARdSCard] Unregistered overlay: ${this._overlayId}`);
        }

        // Take the rule patches off the config: a re-registration snapshots the
        // config as its base, so a patched config would make the patch stick
        if (this._baseConfig) {
            this.config = JSON.parse(JSON.stringify(this._baseConfig));
            this._baseConfig = null;
            this._provenanceTracker?.clearRulePatches();
            if (this._lastRulePatches !== null && typeof this._onRulePatchesChanged === 'function') {
                this._lastRulePatches = null;
                this._onRulePatchesChanged();
            }
        }

        this._overlayId = null;
        this._overlayTags = [];
        this._lastRulePatches = null;
        this._ruleOverlayPatches = null;
        // worked out again (and applied) at the next registration
        this._dynamicPatch = null;
        // (worked out again even when the values are the ones it had: without this a card taken off
        // the page and put back, as a view left and returned to, kept its config's resting values)
        this._dynamicTargetKey = null;
        this._overlayRegistered = false;
    }

    /**
     * Before `_onConfigSet`: lift the dynamic values out of this.config, and hand
     * the subclasses that config when it had any (so their own snapshots of the
     * config never hold a descriptor). A config without any is handed on as it was.
     * @param {Object} config
     * @returns {Object}
     * @protected
     * @override
     */
    _prepareConfig(config) {
        this._takeDynamicValues();
        return this._dynamicSpecs ? this.config : config;
    }

    /**
     * Lift the dynamic values ({ map_range } settings) out of this.config, so no
     * renderer reads a descriptor; they are applied as a patch. A config without
     * any is not touched. Called whenever this.config was replaced by a new one.
     * @protected
     */
    _takeDynamicValues() {
        const supported = /** @type {any} */ (this.constructor).DYNAMIC_VALUES !== false;
        const schema = supported ? window.lcards?.core?.configManager?.getCardSchema?.(/** @type {any} */ (this.constructor).CARD_TYPE) : null;
        const found = supported && this.config
            ? collectDynamicValues(this.config, {
                isNumberSetting: schema ? (path) => isFollowedNumber(schema, path) : undefined,
                isBooleanSetting: schema ? (path) => isFollowedBoolean(schema, path) : undefined,
            })
            : null;
        this._dynamicTemplateResults = null;
        // a new config's values apply at once: no glide from the old config's values
        this._dynamicTargetKey = null;
        this._dynamicShown = null;
        this._dynamicGlides = null;
        if (this._dynamicFrame) { cancelAnimationFrame(this._dynamicFrame); this._dynamicFrame = null; }
        this._dynamicSpecs = found ? found.specs : null;
        // a new config's values apply at once (no DYNAMIC_VALUES_INTERVAL wait)
        this._dynamicAppliedAt = 0;
        if (found) this.config = found.config;
        this._followConsoleKeys();
    }

    /**
     * Follow the console keys the dynamic values read (`{ map_range: { key } }`, `{ when: { key } }`):
     * a change works the values out again. Called for each new config and on connect.
     * @protected
     */
    _followConsoleKeys() {
        this._unfollowConsoleKeys();
        const service = window.lcards?.core?.consoleStateService;
        if (!service || !this._dynamicSpecs || !this.isConnected) return;
        /** @type {Map<string, string[]>} */
        const byConsole = new Map();
        for (const { console: id, key } of dynamicKeys(this._dynamicSpecs, this.config?.console)) {
            byConsole.set(id, [...(byConsole.get(id) ?? []), key]);
        }
        if (!byConsole.size) return;
        this._consoleUnsubscribes = [...byConsole].map(([id, keys]) => service.subscribe(id, keys, () => this._refreshDynamicValues()));
    }

    /** @protected */
    _unfollowConsoleKeys() {
        this._consoleUnsubscribes?.forEach((off) => off());
        this._consoleUnsubscribes = null;
    }

    /**
     * Hours from now a card on a weather entity shows the forecast for (`forecast.offset`,
     * a number by the time it is read: a console key reaches it as a followed value).
     * @returns {number} 0 for now (the entity as it is), or with no `forecast`
     * @private
     */
    _forecastOffset() {
        const offset = Number(this.config?.forecast?.offset);
        return this.config?.forecast && Number.isFinite(offset) ? offset : 0;
    }

    /**
     * The id of the place whose weather is the card's entity (`place`, `place_key`); null when
     * the card names none, or one that is not in the list of LCARdS Config: then `entity` is shown.
     * @returns {string | null}
     * @protected
     */
    _placeShown() {
        const id = this._places ? this._placeNamed() : null;
        return id && this._places.get(id) ? id : null;
    }

    /** The places the card reads, whose entities' changes it hands on to the core @returns {string[]} @protected */
    _placesRead() {
        const id = this._placeShown();
        return id ? [id] : [];
    }

    /**
     * The places service with its list read, in `this._places`.
     * @returns {Promise<void>}
     * @protected
     */
    async _loadPlaces() {
        const service = await window.lcards?.core?.placesService?.load();
        await service?.load();
        this._places = service ?? null;
    }

    /** The id of the place the card names (`place`, or what `place_key` holds), in the list of LCARdS Config or not @returns {string | null} @protected */
    _placeNamed() {
        const config = this.config;
        if (!/** @type {any} */ (this.constructor).PLACE || (!config?.place && !config?.place_key)) return null;
        return placeOf(config, (id, key) => window.lcards?.core?.consoleStateService?.get(id, key));
    }

    /**
     * Follow the place the card shows and the console key that names it, while connected.
     * Called when the tracked entities are worked out and on connect.
     * @protected
     */
    _followPlace() {
        this._placeKeyOff?.();
        this._placeKeyOff = null;
        const config = this.config, loader = window.lcards?.core?.placesService;
        if (!/** @type {any} */ (this.constructor).PLACE || (!config?.place && !config?.place_key) || !loader || !this.isConnected) { this._unfollowPlace(); return; }
        if (config.place_key && config.console) {
            this._placeKeyOff = window.lcards.core.consoleStateService?.subscribe(config.console, [config.place_key], () => { this._attachPlace(); this.requestUpdate(); }) ?? null;
        }
        if (this._places) { this._attachPlace(); return; }
        this._placeWait ??= this._loadPlaces().then(() => {
            this._placeWait = null;
            if (this.isConnected) { this._attachPlace(); this.requestUpdate(); }
        }).catch((/** @type {any} */ err) => { this._placeWait = null; lcardsLog.warn('[LCARdSCard] the places could not be read', err); });
    }

    /** How many hours of a place's record the card reads: back to the hour its offset names @returns {number} @protected */
    _recordHours() {
        return -this._forecastOffset();
    }

    /** Follow the place named now, with as much of the record as its offset needs, in whole days @private */
    _attachPlace() {
        const id = this._places && this.isConnected ? this._placeNamed() : null;
        const back = Math.max(0, Math.ceil(this._recordHours() / 24) * 24), now = this._placeFollow;
        if (now && now.id === id && back <= now.back) return;
        if (id) this._places.offer(id, this.hass);
        const off = id ? this._places.follow(id, () => this.requestUpdate(), { back }) : null;
        // (the new one first: what both read is not let go of)
        now?.off();
        this._placeFollow = id && off ? { id, off, back } : null;
        clearInterval(this._placeMinute);
        this._placeMinute = id && /next_(rising|setting)/.test(JSON.stringify(this.config?.text ?? '')) ? setInterval(() => this._scheduleTemplateUpdate(), 60_000) : undefined;
    }

    /**
     * `state_key`: what the place the card shows has goes to its console, for the cards beside
     * it: `<key>.<reading>` true for each reading there is, `<key>.entity.<n>` the entities of the
     * place's own that are not its weather, `<key>.entity.count` how many. What the place shown before
     * had and this one has not loses its keys. On this page only.
     * @private
     */
    _writePlaceKeys() {
        const { state_key: key, console: consoleId } = this.config ?? {}, consoles = window.lcards?.core?.consoleStateService;
        if (typeof key !== 'string' || !key || typeof consoleId !== 'string' || !consoleId || !consoles || !this._places) return;
        const id = this._placeShown();
        /** @type {Record<string, any>} */
        const next = {};
        if (id) {
            // (what it has now, whatever the hour the card shows: a forecast has fewer readings)
            for (const [name, value] of Object.entries(this._places.weatherAt(id)?.from ?? {})) if (value) next[`${key}.${name}`] = true;
            // (and what its daily forecast says: a display of the days ahead has a line for each)
            for (const name of this._places.dailyReadings(id)) next[`${key}.daily.${name}`] = true;
            if (this._places.sun(id, Date.now(), Date.now() + 3_600_000).length) next[`${key}.sun`] = true;
            const own = this._places.ownEntities(id);
            own.slice(0, OWN_ENTITIES).forEach((/** @type {string} */ e, /** @type {number} */ n) => { next[`${key}.entity.${n + 1}`] = e; });
            next[`${key}.entity.count`] = own.length;
        }
        const now = Object.keys(next);
        for (const gone of this._placeKeys) if (!(gone in next)) next[gone] = null;
        this._placeKeys = now;
        const said = `${consoleId}|${JSON.stringify(next)}`;
        if (said === this._placeSaid) return;
        this._placeSaid = said;
        if (Object.keys(next).length) consoles.set(consoleId, next, { local: true });
    }

    /** @private */
    _unfollowPlace() {
        this._placeKeyOff?.();
        this._placeKeyOff = null;
        this._placeFollow?.off();
        this._placeFollow = null;
        clearInterval(this._placeMinute);
        this._placeMinute = undefined;
    }

    /**
     * The card's entity state: the weather of the place it shows, at the time its
     * `forecast.offset` names; else the entity as Home Assistant has it, or, on a card with
     * `forecast` and an offset that is not 0, as the forecast has it for that hour
     * (forecastState(): the entry's condition and readings; unavailable when the
     * forecast does not reach that time). The same object while nothing changed.
     * @param {any} [hass]
     * @returns {any | null}
     * @protected
     */
    _entityStateNow(hass = this.hass) {
        const id = this.config?.entity;
        const real = (id && hass?.states?.[id]) || null;
        const offset = this._forecastOffset();
        const place = this._placeShown();
        if (place) return this._places.weatherAt(place, Date.now() + offset * 3_600_000)?.state ?? null;
        if (!real || !offset || !String(id).startsWith('weather.')) return real;
        const found = window.lcards?.core?.forecastService?.stateAt(real, Date.now() + offset * 3_600_000, this.config.forecast.type ?? 'auto');
        if (!found) return real;
        // (the same object while the entity and the entry are the same: nothing changed)
        let shown = this._forecastShown;
        if (!shown || shown.real !== real || shown.entry !== found.entry) shown = this._forecastShown = { real, entry: found.entry, state: found.state };
        return shown.state;
    }

    /**
     * What `_entity` was before the hass update being handled: for a card that shows a
     * forecast, the state it showed (not Home Assistant's), so a subclass compares like
     * with like in `_handleHassUpdate`.
     * @param {any} oldHass
     * @returns {any}
     * @protected
     */
    _entityWas(oldHass) {
        return this.config?.forecast || this._placeShown() ? this._entityPrev : oldHass?.states?.[this.config?.entity];
    }

    /**
     * Follow the forecasts of the card's weather entity (`forecast`), while connected.
     * Called when the tracked entities are worked out, on connect, and from the first hass.
     * @protected
     */
    _followForecast() {
        this._forecastOff?.();
        this._forecastOff = null;
        const id = this.config?.entity;
        const service = window.lcards?.core?.forecastService;
        const entity = id ? this.hass?.states?.[id] : null;
        if (!this.config?.forecast || !service || !entity || !this.isConnected || !String(id).startsWith('weather.')) return;
        this._forecastOff = service.follow(id, () => this.requestUpdate(), this.config.forecast.type ?? 'auto', entity);
    }

    /**
     * Before an update of a card with `forecast` or a place: when the hour its offset names has
     * another entry (the offset moved, a forecast arrived, the hour passed), the card's
     * entity is that entry, and the card reacts as it does to a state change.
     * @private
     */
    _syncForecastEntity() {
        if (this._places) this._attachPlace();
        if (this.config?.state_key) this._writePlaceKeys();
        const next = this._entityStateNow();
        const offset = this._forecastOffset();
        if (next === this._entity && offset === this._forecastOffsetShown) return;
        this._forecastOffsetShown = offset;
        if (next === this._entity) { if (this._initialized) this._scheduleTemplateUpdate(); return; }
        this._entityPrev = this._entity;
        this._entity = next;
        if (this._placeShown()) this._refreshDynamicValues();
        if (typeof this._handleHassUpdate === 'function' && this.hass) this._handleHassUpdate(this.hass, this.hass);
        if (this._initialized) this._scheduleTemplateUpdate();
    }

    /**
     * Follow the console keys the config's text reads (`{console:key}` tokens):
     * a change runs a template pass. Called when the tracked entities are worked
     * out (each merged config) and on connect.
     * @protected
     */
    _followConsoleTokens() {
        clearTimeout(this._consoleTokenTimer);
        this._consoleTokenOff?.();
        this._consoleTokenOff = null;
        const service = window.lcards?.core?.consoleStateService;
        const consoleId = this.config?.console;
        if (!this._consoleTokenKeys || !service || !this.isConnected || typeof consoleId !== 'string' || !consoleId) return;
        this._consoleTokenOff = service.subscribe(consoleId, this._consoleTokenKeys, () => this._scheduleTemplateUpdate());
        if (this._consoleTokenClock) this._followTokenClock();
    }

    /**
     * A token that writes a time of day (`{console:key:hours_from_now}`) moves on with the clock while its
     * key stands: run a template pass as each minute begins. Stopped with the tokens.
     * @private
     */
    _followTokenClock() {
        this._consoleTokenTimer = setTimeout(() => {
            this._scheduleTemplateUpdate();
            this._followTokenClock();
        }, 60000 - (Date.now() % 60000) + 20);
    }

    /**
     * The entity id the config as written resolves to now (entity_key).
     * @returns {string | undefined}
     * @private
     */
    _entityFromKey() {
        return entityFromKey(this._writtenConfig, (id, key) => window.lcards?.core?.consoleStateService?.get(id, key));
    }

    /**
     * Follow the console key the card's entity comes from (`entity_key`), while the
     * card is on the page. Called for each new config and on connect.
     * @protected
     */
    _followEntityKey() {
        this._unfollowEntityKey();
        const follows = this._writtenConfig ? entityKeyOf(this._writtenConfig) : null;
        const service = window.lcards?.core?.consoleStateService;
        if (!follows || !service || !this.isConnected) return;
        // The console's saved values are on their way: the first render waits for
        // them (_holdFirstRender()), so the card is not drawn with `entity` first
        if (!this._firstRenderHeld && !service.isLoaded(follows.console)) {
            this._entityKeyWait = new Promise((resolve) => { this._entityKeyRelease = () => resolve(undefined); });
        }
        this._entityKeyOff = service.subscribe(follows.console, [follows.key], () => {
            this._entityKeyChanged();
            this._releaseEntityKeyWait();
        });
    }

    /** @protected */
    _unfollowEntityKey() {
        this._entityKeyOff?.();
        this._entityKeyOff = null;
        this._releaseEntityKeyWait();
    }

    /** @private */
    _releaseEntityKeyWait() {
        this._entityKeyRelease?.();
        this._entityKeyRelease = null;
        this._entityKeyWait = null;
    }

    /**
     * The key may hold another entity now: the card takes its config again, as
     * written, and so follows the new entity by the path every config change takes
     * (subscriptions, templates, rules, actions). Nothing happens while the id is
     * the same.
     * @protected
     */
    _entityKeyChanged() {
        // Off the page (in a closed area of a layout, a hidden tab): when it shows (_setupAutoSizing).
        // Selecting a place made every card on the place's key take its config again at once, 87 of
        // them on a weather console with its deck closed, in the frame the selection had to answer in.
        // (One that writes what it shows to a console, `state_key`, is read by others: never later.)
        if (this._hasNoBox && !this.config?.state_key && this._writtenConfig) {
            this._entityKeyStale = true;
            return;
        }
        this._entityKeyStale = false;
        if (this._writtenConfig && this._entityFromKey() !== this._resolvedEntity) {
            lcardsLog.debug(`[LCARdSCard] entity_key: ${this._getDisplayId()} follows another entity`, { was: this._resolvedEntity });
            // the outermost setConfig: a subclass's own (migrations, checks) runs too
            this.setConfig(this._writtenConfig);
        }
    }

    /**
     * Work out the dynamic values again and, when one changed, apply the patches
     * again (the rules' last ones with the dynamic values beneath them).
     * @protected
     */
    _refreshDynamicValues() {
        if (!this._dynamicSpecs && !this._dynamicPatch) return;
        // A card whose redraw is costly (the chart) takes a followed value at most once
        // per interval: the first change at once, the last one when the interval ends
        const interval = /** @type {any} */ (this.constructor).DYNAMIC_VALUES_INTERVAL;
        if (interval > 0 && this._dynamicPatch) {
            const wait = this._dynamicAppliedAt + interval - performance.now();
            if (wait > 0) {
                this._dynamicTimer ??= setTimeout(() => { this._dynamicTimer = null; this._refreshDynamicValues(); }, wait);
                return;
            }
        }
        // (on a card that shows a place, the card's entity is the place's weather, which is in no hass.states)
        const place = this._placeShown() ? this._entity?.entity_id ?? null : null;
        const values = this._dynamicSpecs
            ? dynamicValues(this._dynamicSpecs, (id) => (id === place ? this._entity : this.hass?.states?.[id]), {
                cardEntity: place ?? this.config?.entity ?? null, element: this,
                cardConsole: this.config?.console ?? null,
                keyValue: (id, key) => window.lcards?.core?.consoleStateService?.get(id, key),
                evaluate: (template) => this._evaluateDynamicTemplate(template),
                // an on/off entity counts as 1 or 0, by this card's own state classification
                classify: (entity) => this._classifyEntityState(entity),
            })
            : [];
        const key = JSON.stringify(values.map((v) => [v.path, v.value]));
        if (key === this._dynamicTargetKey) return;
        this._dynamicTargetKey = key;
        // A number glides from what the card shows now to its new value (map_range.smooth).
        // Not the first value, not under reduced motion, not on a card that opted out.
        const now = performance.now();
        const smooth = /** @type {any} */ (this.constructor).DYNAMIC_VALUES_SMOOTH !== false && !prefersReducedMotion();
        /** @type {Map<string, { from: number, to: number, start: number, duration: number }>} */
        const glides = new Map();
        for (const v of values) {
            const id = v.path.join('.');
            const shown = this._dynamicShown?.get(id);
            // a number glides to its value, a colour along its blend (0 to 1 between its two colours)
            const to = v.mix ? v.mix.t : v.value;
            if (smooth && v.smooth > 0 && typeof to === 'number' && typeof shown === 'number' && shown !== to) {
                glides.set(id, { from: shown, to, start: now, duration: v.smooth });
            }
        }
        this._dynamicTarget = values;
        this._dynamicGlides = glides;
        this._applyDynamicFrame(now);
    }

    /**
     * Apply the dynamic values as they are at this moment: each at its target,
     * or on its way there while it glides. Asks for the next frame until every
     * glide has arrived.
     * @param {number} now
     * @private
     */
    _applyDynamicFrame(now) {
        if (this._dynamicFrame) { cancelAnimationFrame(this._dynamicFrame); this._dynamicFrame = null; }
        const glides = this._dynamicGlides;
        let moving = false;
        const shown = new Map();
        const values = (this._dynamicTarget ?? []).map((v) => {
            const id = v.path.join('.');
            const g = glides?.get(id);
            let at = v.mix ? v.mix.t : v.value;
            if (g) {
                const t = (now - g.start) / g.duration;
                if (t < 1) { at = glide(g.from, g.to, t); moving = true; } else glides?.delete(id);
            }
            if (typeof at === 'number') shown.set(id, at);
            return { path: v.path, value: v.mix ? blendColours(v.mix.a, v.mix.b, /** @type {number} */ (at)) : at };
        });
        this._dynamicShown = shown;
        const patch = patchOf(values);
        this._dynamicPatch = Object.keys(patch).length ? patch : null;
        this._dynamicAppliedAt = now;
        if (this._overlayId) this._applyRulePatches(this._ruleOverlayPatches ?? []);
        if (moving && this.isConnected) this._dynamicFrame = requestAnimationFrame(() => this._applyDynamicFrame(performance.now()));
    }

    /**
     * A dynamic value's JavaScript template, evaluated now (no Jinja2: that needs
     * a round trip). The result is kept until a tracked entity changes: a
     * template is not run again on every Home Assistant update.
     * @param {string} template
     * @returns {any}
     * @protected
     */
    _evaluateDynamicTemplate(template) {
        if (!this.hass) return undefined;
        const kept = (this._dynamicTemplateResults ??= new Map());
        if (kept.has(template)) return kept.get(template);
        let result;
        try {
            result = new UnifiedTemplateEvaluator({
                hass: this.hass,
                context: {
                    entity: this._entity, config: this.config, hass: this.hass, states: this.hass?.states,
                    variables: this.config?.variables || {}, theme: this._singletons?.themeManager?.getActiveTheme?.(),
                },
                dataSourceManager: window.lcards?.core?.dataSourceManager,
            }).evaluateSync(template);
        } catch (e) {
            lcardsLog.warn('[LCARdSCard] A setting\'s template failed:', e);
        }
        kept.set(template, result);
        return result;
    }

    /**
     * After this.config was replaced (setConfig, a config re-process), take the
     * new config as the unpatched base and apply the active rule patches to it
     * again. Without this the next rules callback sees the same patch, returns
     * early, and the rule styling is gone until the patch changes.
     * Only for the single-overlay patching in _applyRulePatches (the MSD keeps
     * its own patch map and never sets _baseConfig).
     * @protected
     */
    _rebaseRulePatches() {
        if (!this._baseConfig || !this._lastRulePatches || !this.config) return;
        this._baseConfig = JSON.parse(JSON.stringify(this.config));
        this.config = deepMerge(JSON.parse(JSON.stringify(this._baseConfig)), this._lastRulePatches);
        if (typeof this._onRulePatchesChanged === 'function') {
            this._onRulePatchesChanged();
        }
    }

    /**
     * The rule results that are not overlay patches. Nothing on most cards;
     * the MSD applies its base_svg filters here.
     * @param {any} _ruleResults - aggregated results of evaluateDirty()
     * @protected
     */
    _applyRuleResults(_ruleResults) {}

    /**
     * Apply rule patches to this card's overlay
     * Filters patches for this card's overlay and triggers efficient update
     *
     * @param {Array} overlayPatches - Array of overlay patches from RulesEngine
     * @protected
     */
    _applyRulePatches(overlayPatches) {
        lcardsLog.trace(`[LCARdSCard] _applyRulePatches called for ${this._overlayId}`, {
            patchesProvided: Array.isArray(overlayPatches) ? overlayPatches.length : 0,
            overlayId: this._overlayId
        });

        // Skip warning if no overlayId - some cards (like MSD) override this method entirely
        if (!overlayPatches) {
            return;
        }

        if (!this._overlayId) {
            // Card doesn't use single overlay ID (e.g., MSD with multiple overlays)
            // This is expected if the card overrides _applyRulePatches()
            return;
        }

        // Find patches for this card's overlay
        const myPatches = overlayPatches.filter(patch => patch.id === this._overlayId);
        // The dynamic values go in as the lowest patch (the list is highest priority
        // first), so a rule on the same setting wins. Kept for _refreshDynamicValues.
        this._ruleOverlayPatches = overlayPatches;
        if (this._dynamicPatch) {
            // (no `id`: the merged patch goes into the config, and must not replace the card's own id)
            myPatches.push({ ...this._dynamicPatch, ruleId: 'dynamic-values', ruleCondition: 'follows an entity' });
        }

        if (myPatches.length === 0) {
            // No patches for this overlay - clear cached patches if any existed
            if (this._lastRulePatches !== null) {
                this._lastRulePatches = null;
                this._provenanceTracker?.clearRulePatches();

                // Restore base config snapshot so rule-applied changes are fully reverted
                if (this._baseConfig) {
                    this.config = JSON.parse(JSON.stringify(this._baseConfig));
                    this._baseConfig = null;
                }

                lcardsLog.debug(`[LCARdSCard] Cleared rule patches and restored base config for ${this._overlayId}`);

                // Call subclass hook to handle style resolution after patch clearing
                if (typeof this._onRulePatchesChanged === 'function') {
                    this._onRulePatchesChanged();
                }

                this.requestUpdate(); // Trigger re-render to clear rule styles
            }
            return;
        }

        // Merge all patches for this overlay. RulesEngine orders them highest priority
        // first, so merge from the end: the highest-priority rule is applied last and
        // wins (it used to lose). Deep merge so rules patching different keys under
        // the same branch (e.g. style.card.color vs style.card.border) both apply.
        const mergedPatch = [...myPatches].reverse().reduce((acc, patch) => deepMerge(acc, patch), {});

        // Check if patches actually changed (avoid unnecessary updates)
        const patchesChanged = JSON.stringify(this._lastRulePatches) !== JSON.stringify(mergedPatch);

        if (!patchesChanged) {
            lcardsLog.trace(`[LCARdSCard] Rule patches unchanged for ${this._overlayId}`);
            return;
        }

        // Snapshot base config before the very first patch so we can revert cleanly
        if (this._lastRulePatches === null) {
            this._baseConfig = JSON.parse(JSON.stringify(this.config));
        }

        // Cache patches for style resolution
        this._lastRulePatches = mergedPatch;

        lcardsLog.debug(`[LCARdSCard] Applied rule patches to ${this._overlayId}`, {
            patchCount: myPatches.length,
            patchKeys: Object.keys(mergedPatch)
        });

        // Track rule patches in provenance tracker
        if (this._provenanceTracker) {
            // Get rulesEngine - try singletons first, fallback to global
            const rulesEngine = this._singletons?.rulesEngine || window.lcards?.core?.rulesManager;

            lcardsLog.debug(`[LCARdSCard] 🔍 Starting rule patch tracking for ${this._overlayId}`, {
                hasRulesEngine: !!rulesEngine,
                hasTrackMethod: !!(rulesEngine && rulesEngine.trackRulePatch),
                mergedPatchKeys: Object.keys(mergedPatch),
                myPatchesCount: myPatches.length,
                source: this._singletons?.rulesEngine ? 'singletons' : 'global',
                firstPatch: myPatches[0] // Show first patch structure
            });

            // Helper to recursively track patches for all fields
            const trackPatchesRecursive = (patchObj, configObj, pathPrefix = '') => {
                if (!patchObj || typeof patchObj !== 'object') return;

                for (const [key, value] of Object.entries(patchObj)) {
                    // Skip metadata fields
                    if (key === 'id' || key === 'ruleId' || key === 'ruleCondition') continue;

                    const fieldPath = pathPrefix ? `${pathPrefix}.${key}` : key;
                    const originalValue = configObj?.[key];

                    // If value is an object, recurse
                    if (value && typeof value === 'object' && !Array.isArray(value)) {
                        trackPatchesRecursive(value, originalValue || {}, fieldPath);
                    } else {
                        // Track this field patch
                        // Get rule info from patches (first patch that has this field)
                        const rulePatch = myPatches.find(p => {
                            // Navigate to the nested property to check if it exists
                            const parts = fieldPath.split('.');
                            let obj = p;
                            for (const part of parts) {
                                if (!obj || typeof obj !== 'object') return false;
                                obj = obj[part];
                            }
                            return obj !== undefined;
                        });

                        const ruleId = rulePatch?.ruleId || 'unknown';
                        const ruleCondition = rulePatch?.ruleCondition || 'unknown condition';

                        lcardsLog.debug(`[LCARdSCard] 📝 Tracking patch: ${fieldPath}`, {
                            ruleId,
                            originalValue,
                            newValue: value,
                            foundRulePatch: !!rulePatch
                        });

                        // Track the patch
                        if (rulesEngine && rulesEngine.trackRulePatch) {
                            rulesEngine.trackRulePatch(
                                fieldPath,
                                originalValue,
                                value,
                                ruleId,
                                ruleCondition,
                                this._provenanceTracker
                            );
                        } else {
                            lcardsLog.warn('[LCARdSCard] ⚠️ Cannot track patch - no rulesEngine.trackRulePatch method');
                        }
                    }
                }
            };

            // Track all patched fields (not just style), against the unpatched config;
            // start over so fields no longer patched drop out
            this._provenanceTracker.clearRulePatches();
            trackPatchesRecursive(mergedPatch, this._baseConfig ?? this.config);
        }

        // Deep merge patches onto the base config snapshot (not the already-patched config).
        // Using _baseConfig as the source ensures each patch cycle always starts from the
        // original values — merging onto an already-patched config would accumulate stale state.
        this.config = deepMerge(JSON.parse(JSON.stringify(this._baseConfig)), this._lastRulePatches);

        // Call subclass hook to handle card-specific updates after patch changes
        // Subclasses can use this to clear caches, reprocess templates, etc.
        if (typeof this._onRulePatchesChanged === 'function') {
            this._onRulePatchesChanged();
        }

        // Trigger efficient update using Lit's change detection
        this.requestUpdate();
    }

    /**
     * Merge a resolved style object with the active rule patches' `style`.
     *
     * Rule patches are config-shaped (`{ id, style, text, ... }`). The whole patch
     * is already merged into `this.config` by `_applyRulePatches()`, so a style
     * built from `this.config.style` carries it. This puts `patch.style` on top
     * once more, after the card added its own defaults (theme tokens, state
     * opacity), so a rule always wins over those. Other patched keys (`text`,
     * `icon`, ...) are read from `this.config`.
     *
     * @param {Object} configStyle - Style resolved from config, preset and theme
     * @returns {Object} The style with the rule patches' `style` applied (rules win)
     *
     * @example
     * _resolveStyle() {
     *     let style = { ...(this.config.style || {}) };
     *     style = this._getMergedStyleWithRules(style); // call this last
     *     this._cardStyle = style;
     *     this.requestUpdate();
     * }
     *
     * @protected
     */
    _getMergedStyleWithRules(configStyle = {}) {
        const patchStyle = this._lastRulePatches?.style;
        if (!patchStyle || typeof patchStyle !== 'object') {
            return configStyle;
        }
        return deepMerge(configStyle, patchStyle);
    }

    // ============================================================================
    // STATE MAPPING UTILITIES - Unified state resolution for buttons and segments
    // ============================================================================

    /**
     * Map entity state to Button style state convention
     * Supports both direct matching and mapped states
     *
     * @param {string} entityState - Raw entity state (on/off/playing/etc)
     * @param {string|null} domain - Entity domain (light/media_player/etc) - optional
     * @returns {string} Mapped state (active/inactive/unavailable/unknown/custom)
     *
     * @example
     * _mapEntityStateToStyleState('on') // Returns 'active'
     * _mapEntityStateToStyleState('playing') // Returns 'active'
     * _mapEntityStateToStyleState('buffering') // Returns 'buffering' (custom, passed through)
     */
    _mapEntityStateToStyleState(entityState, domain = null) {
        if (!entityState) return 'default';

        const normalizedState = entityState.toLowerCase();

        // Map to standard Button states
        switch (normalizedState) {
            // Active states (entity is "on" or actively doing something)
            case 'on':
            case 'playing':
            case 'locked':
            case 'home':
            case 'open':
            case 'opening':
            case 'cleaning':
            case 'mowing':
            case 'armed_home':
            case 'armed_away':
            case 'armed_night':
            case 'armed_custom_bypass':
            case 'pending':
            case 'triggered':
            case 'active':
            case 'running':
            case 'heating':
            case 'cooling':
            case 'fan':
            case 'dry':
            case 'heat_cool':
                return 'active';

            // Inactive states (entity is "off" or idle)
            case 'off':
            case 'paused':
            case 'idle':
            case 'stopped':
            case 'standby':
            case 'unlocked':
            case 'away':
            case 'closed':
            case 'closing':
            case 'docked':
            case 'returning':
            case 'disarmed':
            case 'inactive':
                return 'inactive';

            // Special states
            case 'unavailable':
                return 'unavailable';
            case 'unknown':
                return 'unknown';

            // Custom states: return as-is for direct matching
            // Examples: buffering, loading, error, charging, etc.
            default:
                return normalizedState;
        }
    }

    /**
     * Resolve style value for a given state with fallback chain
     * Supports direct state matching, mapped states, and defaults
     *
     * Priority:
     * 1. Direct state match (e.g., "playing" in config)
     * 2. Mapped state (e.g., "playing" → "active" → use "active" value)
     * 3. Default fallback
     *
     * @param {Object} styleConfig - Style configuration (can be nested object or direct value)
     * @param {string} state - Current state to resolve (entity state or interaction state)
     * @param {string} fallbackState - Fallback if state not found (default: 'default')
     * @returns {*} Resolved style value
     *
     * @example
     * // Config: { default: "gray", active: "orange", playing: "yellow" }
     * _resolveStyleForState(config, 'playing') // Returns "yellow" (direct match)
     * _resolveStyleForState(config, 'on') // Returns "orange" (mapped: on → active)
     * _resolveStyleForState(config, 'buffering') // Returns "gray" (fallback to default)
     */
    _resolveStyleForState(styleConfig, state, fallbackState = 'default') {
        // If styleConfig is not an object, it's a direct value (not state-based)
        if (!styleConfig || typeof styleConfig !== 'object' || Array.isArray(styleConfig)) {
            return styleConfig;
        }

        // Priority 1: Direct state match
        if (state in styleConfig) {
            return styleConfig[state];
        }

        // Priority 2: Mapped state (e.g., "on" → "active")
        const mappedState = this._mapEntityStateToStyleState(state);
        if (mappedState !== state && mappedState in styleConfig) {
            return styleConfig[mappedState];
        }

        // Priority 3: Fallback state
        if (fallbackState in styleConfig) {
            return styleConfig[fallbackState];
        }

        // Priority 4: Default key
        if ('default' in styleConfig) {
            return styleConfig.default;
        }

        // Priority 5: First available value (last resort)
        const values = Object.values(styleConfig);
        return values.length > 0 ? values[0] : undefined;
    }

    /**
     * Get entity state for a given entity ID
     *
     * @param {string} entityId - Entity ID to look up
     * @returns {string|null} Entity state or null if not found
     */
    _getEntityState(entityId) {
        if (!entityId || !this.hass?.states) return null;
        const entity = this.hass.states[entityId];
        return entity?.state || null;
    }

    // ============================================================================
    // HA i18n / LOCALE-AWARE DISPLAY HELPERS
    // ============================================================================

    /**
     * Get the HA-translated display state for an entity.
     * Respects device_class: e.g. binary_sensor door → "Open"/"Closed" instead of "on"/"off".
     * This matches what native HA cards (Entities, Tile, etc.) show.
     *
     * IMPORTANT: Never use this for state classification logic (active/inactive).
     * State classification must always use the raw entity.state value.
     *
     * @param {Object} [entity] - Entity state object (defaults to this._entity)
     * @returns {string} Human-readable state label
     * @protected
     */
    _getStateDisplay(entity = null) {
        return haFormatState(this.hass, entity || this._entity);
    }

    /**
     * Get the HA-formatted friendly name for an entity.
     * @param {Object} [entity] - Entity state object (defaults to this._entity)
     * @returns {string} Entity display name
     * @protected
     */
    _getEntityName(entity = null) {
        return haFormatEntityName(this.hass, entity || this._entity);
    }

    /**
     * Get the HA-formatted display value for an entity attribute.
     * e.g. battery_level 80 → "80 %", duration 3600 → "1 hour"
     * @param {string} key - Attribute key
     * @param {Object} [entity] - Entity state object (defaults to this._entity)
     * @returns {string} Formatted attribute value
     * @protected
     */
    _getAttributeDisplay(key, entity = null) {
        return haFormatAttrValue(this.hass, entity || this._entity, key);
    }

    /**
     * Get the HA-formatted display name for an attribute key.
     * e.g. "battery_level" → "Battery Level"
     * @param {string} key - Attribute key
     * @param {Object} [entity] - Entity state object (defaults to this._entity)
     * @returns {string} Formatted attribute name
     * @protected
     */
    _getAttributeName(key, entity = null) {
        return haFormatAttrName(this.hass, entity || this._entity, key);
    }

    // ============================================================================
    // HELPER METHODS - Available to subclasses
    // ============================================================================

    /**
     * Process a template string with current context
     *
     * Supports button-card syntax:
     * - JavaScript: [[[return entity.state === 'on' ? 'Active' : 'Inactive']]]
     * - Tokens: {{entity.attributes.friendly_name}}
     *
     * @param {string} template - Template string to process
     * @returns {string} Processed result
     */
    /**
     * The card's Jinja2 template owner (live-templates.js), created on first use.
     * @returns {import('../core/templates/live-templates.js').TemplateOwner}
     * @private
     */
    _liveTemplateOwner() {
        if (!this._liveTemplates) this._liveTemplates = createTemplateOwner(() => this._onLiveTemplateChanged());
        return this._liveTemplates;
    }

    /**
     * A Jinja2 template the card holds has a new result: run the template pass again.
     * @protected
     */
    _onLiveTemplateChanged() {
        if (this.isConnected) this._scheduleTemplateUpdate();
    }

    /**
     * Process template content with support for JavaScript, tokens, and Jinja2
     *
     * @param {string} template - Template string to process
     * @param {Object} [options]
     * @param {string} [options.displayFormat] - friendly (default), raw, parts or unit
     * @param {string} [options.field] - provenance field path
     * @param {any} [options.entity] - evaluate against this entity instead of the card's (null: none)
     * @param {Record<string, any>} [options.extra] - more names for the template (tokens, JavaScript, Jinja2)
     * @param {boolean} [options.live] - false: render Jinja2 once instead of keeping it subscribed (a caller outside the template pass)
     * @returns {Promise<string>} Processed template
     * @protected
     */
    async processTemplate(template, options = {}) {
        if (!template || typeof template !== 'string') {
            return template;
        }

        try {
            // Create evaluation context
            // options.extra: card-supplied context (e.g. the astrometrics card's
            // sky and point), visible to tokens, JavaScript and Jinja2 alike
            const extra = options.extra && typeof options.extra === 'object' ? options.extra : null;
            const context = {
                ...(extra ?? {}),
                ...(extra ? { extra } : {}),
                // options.entity: evaluate against another entity than the card's
                // (a per-item entity, such as an astrometrics point's)
                entity: options.entity !== undefined ? options.entity : this._entity,
                config: this.config,
                hass: this.hass,
                // Mirrors the `states` variable already available to [[[JS]]] templates
                // (LCARdSCardTemplateEvaluator._safeEvalCode), so {states.entity_id.state}-style
                // token templates resolve the same way JS templates already can.
                states: this.hass?.states,
                variables: this.config?.variables || {},
                theme: this._singletons?.themeManager?.getActiveTheme?.(),
                // displayFormat controls how {entity.state} and {entity.attributes.*} tokens
                // are rendered. Defaults to 'friendly' (HA-translated display strings).
                // Callers may pass 'raw', 'parts', or 'unit' via options.displayFormat.
                displayFormat: options.displayFormat ?? 'friendly',
                // Jinja2 stays subscribed for the card's own fields; card-supplied
                // names (extra) or options.live false render once
                _liveTemplates: options.live === false || extra ? undefined : this._liveTemplateOwner()
            };

            // Get dataSourceManager from global singleton (if available)
            const dataSourceManager = window.lcards?.core?.dataSourceManager;

            // Check if template has datasource references but manager not available yet
            // Only match actual datasource syntax: {datasource:name} or {ds:name}
            const hasDatasources = template.includes('{datasource:') || template.includes('{ds:');
            if (hasDatasources && !dataSourceManager) {
                // Schedule a retry when DataSourceManager becomes available
                this._scheduleDatasourceRetry();

                lcardsLog.trace('[LCARdSCard] Datasource template detected but DataSourceManager not ready, will retry', {
                    cardGuid: this._cardGuid,
                    template: template.substring(0, 50)
                });
            }

            // Use UnifiedTemplateEvaluator for consistent template processing
            // This enables datasource access: {datasource:sensor_temp}
            const evaluator = new UnifiedTemplateEvaluator({
                hass: this.hass,
                context: context,
                dataSourceManager: dataSourceManager
            });

            // Use async evaluation to support all template types (JavaScript, Tokens, Datasources, Jinja2)
            const result = await evaluator.evaluateAsync(template);

            // Track template provenance: by field, with what the template refers to
            if (this._provenanceTracker && TemplateDetector.hasTemplates(template)) {
                const refs = templateRefs(template, { entityId: (options.entity !== undefined ? options.entity : this._entity)?.entity_id });
                const types = TemplateDetector.detectTemplateTypes(template);
                const processor = [
                    types.hasJavaScript && 'javascript',
                    types.hasTokens && 'token',
                    types.hasDatasources && 'datasource',
                    types.hasJinja2 && 'jinja2',
                ].filter(Boolean).join('+') || 'token';
                const field = options.field ?? `template:${template.length > 60 ? `${template.slice(0, 57)}...` : template}`;
                this._provenanceTracker.trackTemplate(
                    field,
                    template,
                    result,
                    [...refs.entities, ...refs.datasources.map(d => `ds:${d}`), ...refs.variables.map(v => `variables.${v}`)],
                    processor
                );
                for (const token of refs.themeTokens) this._trackTokenUse(token, [field]);
            }

            return result;

        } catch (error) {
            lcardsLog.error(`[LCARdSCard] Template processing failed:`, error);
            return template;
        }
    }

    /**
     * Pre-evaluate all Jinja2 and JS template strings found in a config object
     * and cache the results in `_evaluatedStyleCache`.
     *
     * Call this from `_processCustomTemplates()` before any synchronous style
     * resolution so that `_resolveTemplateValue()` can substitute the results
     * during SVG/style generation.
     *
     * @param {*} obj - Config object subtree to scan (e.g. `this.config.style`)
     * @returns {Promise<boolean>} True if at least one template string was found and
     *   evaluated. Callers use this to decide whether style-dependent state (e.g. a
     *   button's cached `_processedIcon`) needs to be re-resolved, since style templates
     *   don't otherwise report "changed" the way tracked text fields do.
     * @protected
     */
    async _preEvaluateStyleTemplates(obj, prefix = '') {
        // Field path of each string (for provenance), first occurrence wins
        const paths = new Map();
        const walk = (node, path) => {
            if (typeof node === 'string') { if (!paths.has(node)) paths.set(node, path); return; }
            if (Array.isArray(node)) { node.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
            if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
        };
        walk(obj, prefix);
        const strings = this._extractAllConfigStrings(obj);
        let evaluatedAny = false;
        for (const str of strings) {
            const isJinja2 = str.includes('{%') || str.includes('{{');
            const isJs    = str.includes('[[[');
            if (!isJinja2 && !isJs) continue;
            try {
                const result = await this.processTemplate(str, { field: paths.get(str) || undefined });
                this._evaluatedStyleCache.set(str, result);
                evaluatedAny = true;
            } catch (e) {
                lcardsLog.warn('[LCARdSCard] Failed to pre-evaluate style template:', e);
            }
        }
        return evaluatedAny;
    }

    /**
     * If `value` is a string that was pre-evaluated by `_preEvaluateStyleTemplates`,
     * return the cached result; otherwise return `value` unchanged.
     *
     * Insert this call between `_resolveStateValue()` and any downstream color
     * resolver (e.g. `_resolveMatchLightColor`) so that template strings never
     * reach SVG attribute setters unevaluated.
     *
     * @param {*} value - Value to resolve
     * @returns {*} Evaluated result or original value
     * @protected
     */
    _resolveTemplateValue(value) {
        if (typeof value !== 'string') return value;
        return this._evaluatedStyleCache.has(value)
            ? this._evaluatedStyleCache.get(value)
            : value;
    }

    /**
     * Schedule a retry of template processing when DataSourceManager becomes available
     * @private
     */
    _scheduleDatasourceRetry() {
        // Only schedule once
        if (this._datasourceRetryScheduled) {
            return;
        }
        this._datasourceRetryScheduled = true;

        // Poll for DataSourceManager availability
        const checkInterval = setInterval(() => {
            const dataSourceManager = window.lcards?.core?.dataSourceManager;

            if (dataSourceManager) {
                clearInterval(checkInterval);
                if (this._datasourceTimeoutId) {
                    clearTimeout(this._datasourceTimeoutId);
                    this._datasourceTimeoutId = null;
                }
                this._datasourceRetryScheduled = false;

                lcardsLog.debug('[LCARdSCard] DataSourceManager now available, re-processing templates', {
                    cardGuid: this._cardGuid
                });

                // Trigger template re-processing
                this._scheduleTemplateUpdate();
            }
        }, 100); // Check every 100ms

        // Give up after 10 seconds
        this._datasourceTimeoutId = setTimeout(() => {
            if (this._datasourceRetryScheduled) {
                clearInterval(checkInterval);
                this._datasourceRetryScheduled = false;
                this._datasourceTimeoutId = null;
                lcardsLog.warn('[LCARdSCard] DataSourceManager not available after timeout', {
                    cardGuid: this._cardGuid
                });
            }
        }, 10000);
    }    /**
     * Schedule template processing to avoid Lit update cycles, then re-render.
     *
     * `reason` 'hass': a hass change of an entity the card uses, which the hass setter
     * has already rendered (the new state is on screen; only template results can
     * still be stale). Then the re-render is skipped when it would draw nothing new
     * (2026-11-17, perf review item 12: buttons and sliders drew three times per
     * state change, the third identical): the card's template pass reports that no
     * template result changed (it returns `false`), or that it asked for a render
     * itself after writing its results (`_templateRenderRequests`). Cards whose pass
     * returns nothing, any other reason, and two passes overlapping all render as
     * before.
     * @param {'hass'} [reason]
     * @protected
     */
    _scheduleTemplateUpdate(reason) {
        if (this._templateUpdateScheduled) {
            if (reason !== 'hass') this._templateUpdateHassOnly = false;
            return;
        }

        this._templateUpdateScheduled = true;
        this._templateUpdateHassOnly = reason === 'hass';
        /** @type {(() => void)|null} */
        let passDone = null;
        this._templatePassDone = new Promise((resolve) => { passDone = resolve; });
        requestAnimationFrame(async () => {
            this._templateUpdateScheduled = false;
            const hassOnly = this._templateUpdateHassOnly;
            this._templateUpdateHassOnly = false;
            const passId = ++this._templatePassId;
            const requestsBefore = this._templateRenderRequests;
            // A render waiting for this pass (scheduleUpdate()) renders its results
            const renderWaits = this._renderWaitsForTemplatePass;
            this._renderWaitsForTemplatePass = false;

            // Process templates (async for Jinja2 support)
            let changed;
            try {
                changed = await this._processTemplates();
            } finally {
                passDone?.();
            }
            // Still waiting (not timed out): that render picks the results up
            if (renderWaits && this.isUpdatePending) {
                lcardsLog.trace(`[LCARdSCard] Template pass results go into the waiting render for ${this._cardGuid}`, { changed });
                return;
            }

            if (hassOnly && passId === this._templatePassId &&
                (changed === false || (changed === true && this._templateRenderRequests > requestsBefore))) {
                lcardsLog.trace(`[LCARdSCard] Template pass needs no extra render for ${this._cardGuid}`, { changed });
                return;
            }

            // Re-render: if first update hasn't happened yet call requestUpdate() directly,
            // otherwise wait for the current Lit update cycle to finish first.
            // NOTE: `this.updateComplete === Promise.resolve()` was previously here but
            // always evaluated to false (two separate Promise objects are never ===),
            // making that branch dead code. Simplified to just check hasUpdated.
            if (!this.hasUpdated) {
                this.requestUpdate();
            } else {
                this.updateComplete.then(() => {
                    this.requestUpdate();
                });
            }
        });
    }

    /**
     * Lit hook: when a hass change scheduled a template pass this render can wait
     * for (token and JavaScript templates only, see _onHassChanged()), render after
     * it, once. Every requestUpdate() in between (the hass setter, the style
     * resolve, the light hook) joins this one update. The pass runs in the next
     * animation frame, before that frame paints, so nothing shows later than with
     * the extra render; a pass that has not finished after 250 ms is not waited for.
     * The same hold applies to setConfig()'s merge (see below).
     * @returns {void|Promise<unknown>}
     * @protected
     * @override
     */
    scheduleUpdate() {
        // a card that shows a forecast: the entity for the hour its offset names now
        if (this.config?.forecast || this.config?.state_key || this._placeFollow) this._syncForecastEntity();
        // The first render after the placeholder: wait for what is on its way, so
        // the card is drawn once and not once per arrival (_holdFirstRender()).
        if (this.hasUpdated && !this._firstRenderHeld && this._rendersWaitForConfig()) {
            this._firstRenderHeld = true;
            return this._holdFirstRender().then(() => super.scheduleUpdate());
        }
        const waits = [];
        // A later setConfig(): its merged config, a few microtasks away
        if (this.hasUpdated && this._configMergePending && this._rendersWaitForConfig()) waits.push(this._configMergePending);
        if (this._renderWaitsForTemplatePass && this._templatePassDone) waits.push(this._templatePassDone);
        // Connected again in a view whose theme Home Assistant has not written yet
        // (it lands after the view's cards): render once, with the view's own colours
        if (this._viewThemeWait) waits.push(this._viewThemeWait);
        if (!waits.length) return super.scheduleUpdate();
        return Promise.race([Promise.all(waits), new Promise((resolve) => setTimeout(resolve, 250))])
            .then(() => {
                this._viewThemeWait = null;
                this._viewThemeRelease = null;
                return super.scheduleUpdate();
            });
    }

    /**
     * What the first render after the placeholder waits for, at most 250 ms:
     *
     * - the saved values of the console an `entity_key` reads, so the card is not
     *   drawn with its own `entity` and then with the one the key holds;
     * - the list of places, on a card with `place` or `place_key`;
     * - the merged config: a few microtasks away, but Lit's own update needs fewer,
     *   so the card was first drawn with the raw config (presets missing) and again
     *   once the merge landed;
     * - the first template pass, when its templates need no round trip (token and
     *   JavaScript: the next animation frame). It re-resolves the style and used to
     *   ask for two more renders. Cards with Jinja2 templates do not wait: those
     *   results come from Home Assistant.
     *
     * Every requestUpdate() in between joins this one update.
     * @returns {Promise<void>}
     * @private
     */
    async _holdFirstRender() {
        const arrivals = (async () => {
            // the console an entity_key reads (its answer may bring a new config)
            if (this._entityKeyWait) await this._entityKeyWait;
            if (this._configMergePending) await this._configMergePending;
            // the list a place is in, and with it the entity the texts read
            if (this._placeWait) { await this._placeWait; this._syncForecastEntity(); }
            if (this._templateUpdateScheduled && this._templatePassDone && !this._configHasJinja2()) {
                this._renderWaitsForTemplatePass = true;
                await this._templatePassDone;
            }
        })();
        await Promise.race([arrivals, new Promise((resolve) => setTimeout(resolve, 250))]);
    }

    /**
     * Whether a render asked for while setConfig()'s merge is still running waits for
     * it (at most 250 ms). Cards whose config processing does real asynchronous work
     * and that draw their own loading state (the MSD) return false.
     * @returns {boolean}
     * @protected
     */
    _rendersWaitForConfig() {
        return true;
    }

    /**
     * Whether the config holds Jinja2 templates ({{ }} or {% %}), per config object.
     * @returns {boolean}
     * @protected
     */
    _configHasJinja2() {
        if (this._jinja2ConfigRef !== this.config) {
            this._jinja2ConfigRef = this.config;
            let text = '';
            try { text = JSON.stringify(this.config) ?? ''; } catch { /* cyclic: treat as Jinja2 */ text = '{{'; }
            this._jinja2InConfig = text.includes('{{') || text.includes('{%');
        }
        return !!this._jinja2InConfig;
    }

    /**
     * Process templates (async to support Jinja2)
     * Subclasses should override to define their text processing
     * @returns {Promise<boolean|undefined>} the card's report of changed template results
     * @protected
     */
    async _processTemplates() {
        // Jinja2 templates this pass no longer uses are let go when it ends
        const owner = this._liveTemplates;
        const pass = owner?.beginPass();
        try {
            return await this._runTemplatePass();
        } finally {
            if (owner && pass !== undefined) owner.endPass(pass);
        }
    }

    /**
     * The template pass itself (_processTemplates() wraps it).
     * @returns {Promise<boolean|undefined>}
     * @private
     */
    async _runTemplatePass() {
        // Process icon configuration
        await this._processIcon();

        // Clear the style-template cache before each config cycle so that keys
        // removed between renders don't accumulate as stale entries indefinitely.
        // _preEvaluateStyleTemplates() re-populates only the keys still present.
        this._evaluatedStyleCache.clear();

        // Call subclass-specific template processing hook. Its result goes back to
        // _scheduleTemplateUpdate(): true / false when the card reports whether any
        // template result changed (button, elbow, slider), undefined otherwise.
        if (typeof this._processCustomTemplates === 'function') {
            const changed = await this._processCustomTemplates();
            return typeof changed === 'boolean' ? changed : undefined;
        }
        return undefined;
    }

    /**
     * Extract and track entities from Jinja2 templates
     * Base implementation tracks primary entity, animation trigger entities, and rule entities.
     * Subclasses should override to add their specific template sources.
     * @protected
     */
    _updateTrackedEntities() {
        const trackedEntities = new Set();

        // Add primary entity
        if (this.config.entity) {
            trackedEntities.add(this.config.entity);
        }

        // Add animation trigger entities (for on_entity_change animations)
        if (this.config.animations && Array.isArray(this.config.animations)) {
            this.config.animations.forEach(anim => {
                if (anim.trigger === 'on_entity_change' && anim.entity) {
                    trackedEntities.add(anim.entity);
                }
            });
        }

        // Add rule condition entities
        if (this.config.rules && Array.isArray(this.config.rules)) {
            this.config.rules.forEach(rule => {
                if (rule.when && rule.when.entity) {
                    trackedEntities.add(rule.when.entity);
                }
                // Also check for 'all' and 'any' compound conditions
                if (rule.when && rule.when.all && Array.isArray(rule.when.all)) {
                    rule.when.all.forEach(cond => {
                        if (cond.entity) trackedEntities.add(cond.entity);
                    });
                }
                if (rule.when && rule.when.any && Array.isArray(rule.when.any)) {
                    rule.when.any.forEach(cond => {
                        if (cond.entity) trackedEntities.add(cond.entity);
                    });
                }
            });
        }

        // Scan all string values in the config for Jinja2 entity references.
        // This automatically tracks entities used in templates for colors, labels,
        // or any other field — without requiring explicit user configuration.
        // JS templates ([[[...]]]) are intentionally excluded: static analysis is
        // unreliable for dynamic entity keys; use `triggers_update` instead.
        /** @type {Set<string>} the console keys the config's text reads ({console:key}) */
        const tokenKeys = new Set();
        this._consoleTokenClock = false;
        this._extractAllConfigStrings(this.config).forEach(str => {
            if (str.includes(':hours_from_now}')) this._consoleTokenClock = true;
            TemplateParser.extractJinja2Entities(str).forEach(entityId => {
                trackedEntities.add(entityId);
            });
            consoleTokenKeys(str).forEach((key) => tokenKeys.add(key));
        });
        this._consoleTokenKeys = tokenKeys.size ? [...tokenKeys] : null;
        this._followConsoleTokens();
        this._followForecast();
        this._followPlace();

        // Scan for map_range descriptors ({ map_range: { entity, ... } }) anywhere
        // in the config — most commonly an animation's duration/delay/params
        // (see resolveAnimParams.js), but this walk isn't field-specific. Without
        // this, an entity referenced only via map_range is invisible here, which
        // (for cards like MSD whose own hass propagation doesn't forward to
        // window.lcards.core.ingestHass()/AnimationManager on every tick) means
        // the entity change never reaches AnimationManager's live speed-adjust
        // binding (Phase 10) at all — not a bug in that binding itself, just
        // nothing telling the core singleton a relevant entity changed.
        // dynamic values were lifted out of this.config: their entities are tracked from the specs
        if (this._dynamicSpecs) dynamicEntities(this._dynamicSpecs, this.config?.entity).forEach((id) => trackedEntities.add(id));
        this._extractMapRangeEntities(this.config).forEach(entityId => {
            trackedEntities.add(entityId);
        });

        // Explicit escape-hatch: user-defined entity list.
        // Use this for JS/token templates that reference entities that cannot be
        // auto-detected (e.g. `[[[return hass.states[myVar].state]]]`).
        //
        // config:
        //   triggers_update:
        //     - sensor.outdoor_temperature
        //     - binary_sensor.motion_kitchen
        if (this.config.triggers_update && Array.isArray(this.config.triggers_update)) {
            this.config.triggers_update.forEach(entityId => {
                if (typeof entityId === 'string' && entityId.trim()) {
                    trackedEntities.add(entityId.trim());
                }
            });
        }

        this._trackedEntities = Array.from(trackedEntities);
        this._followEntities();

        lcardsLog.trace(`[LCARdSCard] Tracking ${this._trackedEntities.length} entities for ${this._cardGuid}:`, this._trackedEntities);
    }

    /**
     * Also the entities it subscribed to (subscribeToEntity) and those of the places it reads: a
     * change of one is handed on to the core (_onHassChanged).
     * @param {any} oldHass
     * @param {any} newHass
     * @returns {boolean}
     * @protected
     * @override
     */
    _followedChanged(oldHass, newHass) {
        if (super._followedChanged(oldHass, newHass)) return true;
        const a = oldHass.states, b = newHass.states;
        if (a === b) return false;
        const subscribed = this._subscribedEntityCounts;
        if (subscribed?.size) for (const id of subscribed.keys()) if (a[id] !== b[id]) return true;
        const places = this._placesRead();
        for (let i = 0; i < places.length; i++) {
            const ids = this._places?.entitiesOf(places[i]) ?? [];
            for (let n = 0; n < ids.length; n++) if (a[ids[n]] !== b[ids[n]]) return true;
        }
        return false;
    }

    /** @returns {string[]} @protected @override */
    _followedIds() {
        return [
            ...super._followedIds(),
            ...(this._subscribedEntityCounts?.keys() ?? []),
            ...this._placesRead().flatMap((id) => this._places?.entitiesOf(id) ?? [])
        ];
    }

    /**
     * Recursively collect every string value from a config object.
     * Used by `_updateTrackedEntities` to scan all template fields for
     * Jinja2 entity dependencies without enumerating every possible field name.
     * Delegates to the shared implementation (also used by MsdControlsRenderer's
     * control-overlay entity harvesting) — see extractConfigStrings.js.
     *
     * @private
     * @param {*} node - Config node (object, array, or scalar)
     * @param {Set<string>} [out] - Accumulator set
     * @returns {Set<string>} Collected string values
     */
    _extractAllConfigStrings(node, out = new Set()) {
        return extractAllConfigStrings(node, out);
    }

    /**
     * Recursively collect every `map_range.entity` reference from a config
     * object, regardless of which field it lives under (duration/delay/params
     * for animations today, but intentionally not field-specific — see
     * resolveAnimParams.js's map_range descriptor shape).
     * Used by `_updateTrackedEntities` so an entity referenced only via
     * map_range still triggers hass-change forwarding (the button also runs it over
     * its SVG-scoped animations).
     *
     * @protected
     * @param {*} node - Config node (object, array, or scalar)
     * @param {Set<string>} [out] - Accumulator set
     * @returns {Set<string>} Collected entity IDs
     */
    _extractMapRangeEntities(node, out = new Set()) {
        if (!node || typeof node !== 'object') return out;
        if (Array.isArray(node)) {
            node.forEach(item => this._extractMapRangeEntities(item, out));
            return out;
        }
        if (node.map_range && typeof node.map_range === 'object') {
            // `entity`; background animations also read the older `entity_id`
            for (const id of [node.map_range.entity, node.map_range.entity_id]) if (typeof id === 'string' && id) out.add(id);
        }
        for (const value of Object.values(node)) {
            this._extractMapRangeEntities(value, out);
        }
        return out;
    }

    /**
     * Process icon configuration
     * Resolves icon source (entity icon, MDI, Simple Icons, etc.)
     * @protected
     */
    async _processIcon() {
        if (!this.config.show_icon) {
            this._processedIcon = null;
            return;
        }

        const iconConfig = this.config.icon;

        // No icon config - try to use entity icon
        if (!iconConfig || iconConfig === 'entity') {
            if (this._entity && this._entity.attributes?.icon) {
                this._processedIcon = {
                    type: 'entity',
                    icon: this._entity.attributes.icon,
                    position: 'left',
                    size: 24,
                    color: 'inherit'
                };
            } else {
                this._processedIcon = null;
            }
            return;
        }

        // Simple string icon (e.g., "mdi:lightbulb")
        if (typeof iconConfig === 'string') {
            this._processedIcon = this._parseIconString(iconConfig);
            return;
        }

        // Full object configuration
        if (typeof iconConfig === 'object' && iconConfig.icon) {
            const parsed = this._parseIconString(iconConfig.icon);
            this._processedIcon = {
                ...parsed,
                position: iconConfig.position || 'left',
                size: iconConfig.size || 24,
                color: iconConfig.color || 'inherit',
                padding_left: iconConfig.padding_left || 0,
                padding_right: iconConfig.padding_right || 0,
                padding_top: iconConfig.padding_top || 0,
                padding_bottom: iconConfig.padding_bottom || 0
            };
            return;
        }

        // Fallback: no valid icon
        this._processedIcon = null;
    }

    /**
     * Parse icon string into type and name
     * Supports: 'mdi:icon', 'si:icon', 'entity', plain names
     * Does not set defaults - those come from theme tokens in _processIconConfiguration
     * @param {string} iconString - Icon string to parse
     * @returns {Object|null} Parsed icon object with at minimum `type` and `icon` properties,
     *   or null when input is empty/invalid
     * @protected
     */
    _parseIconString(iconString) {
        if (!iconString) {
            return null;
        }

        // Defensive guard: value must be a string — object icon configs must be
        // resolved to a plain string before being passed here
        if (typeof iconString !== 'string') {
            lcardsLog.warn('[LCARdSCard] _parseIconString received non-string value, ignoring:', typeof iconString, iconString);
            return null;
        }

        // Handle 'entity' keyword
        if (iconString === 'entity' && this._entity?.attributes?.icon) {
            return {
                type: 'entity',
                icon: this._entity.attributes.icon
                // position, size and color will be resolved from theme tokens
            };
        }

        // Parse prefix:name format — preserves any icon set prefix (mdi, si, hue, phu, etc.)
        // so ha-icon can resolve it correctly regardless of source.
        if (iconString.includes(':')) {
            const [prefix, name] = iconString.split(':', 2);
            return {
                type: prefix.toLowerCase(),
                icon: name
                // position, size and color will be resolved from theme tokens
            };
        }

        // Plain name - assume MDI
        return {
            type: 'mdi',
            icon: iconString
            // position, size and color will be resolved from theme tokens
        };
    }

    /**
     * Resolve icon for entity using HA's state-aware logic
     * Replicates Home Assistant's icon resolution without DOM manipulation
     * @param {Object} entity - Entity state object
     * @returns {string} Icon name (e.g., 'mdi:lightbulb-on')
     * @protected
     */
    _resolveEntityIcon(entity) {
        if (!entity) {
            return 'mdi:bookmark';
        }

        // Priority 1: Explicit icon override in attributes
        if (entity.attributes?.icon) {
            return entity.attributes.icon;
        }

        // Priority 2: State-aware domain icons
        const domain = entity.entity_id.split('.')[0];
        const state = entity.state;

        // Domain-specific state-aware icon mappings (from HA source)
        const stateIconMap = {
            'light': {
                'on': 'mdi:lightbulb',
                'off': 'mdi:lightbulb-off',
                'unavailable': 'mdi:lightbulb-question'
            },
            'switch': {
                'on': 'mdi:toggle-switch',
                'off': 'mdi:toggle-switch-off-outline',
                'unavailable': 'mdi:toggle-switch-off-outline'
            },
            'binary_sensor': {
                'on': 'mdi:radiobox-marked',
                'off': 'mdi:radiobox-blank',
                'unavailable': 'mdi:help-circle-outline'
            },
            'lock': {
                'locked': 'mdi:lock',
                'unlocked': 'mdi:lock-open',
                'jammed': 'mdi:lock-alert',
                'unavailable': 'mdi:lock-off-outline'
            },
            'cover': {
                'open': 'mdi:window-open',
                'closed': 'mdi:window-closed',
                'opening': 'mdi:arrow-up-box',
                'closing': 'mdi:arrow-down-box',
                'unavailable': 'mdi:window-closed-variant'
            },
            'fan': {
                'on': 'mdi:fan',
                'off': 'mdi:fan-off',
                'unavailable': 'mdi:fan-off'
            },
            'climate': {
                'heat': 'mdi:fire',
                'cool': 'mdi:snowflake',
                'heat_cool': 'mdi:thermometer',
                'auto': 'mdi:thermostat-auto',
                'dry': 'mdi:water-percent',
                'fan_only': 'mdi:fan',
                'off': 'mdi:thermostat',
                'unavailable': 'mdi:thermostat-box'
            },
            'media_player': {
                'playing': 'mdi:play',
                'paused': 'mdi:pause',
                'idle': 'mdi:stop',
                'off': 'mdi:power',
                'unavailable': 'mdi:cast-off'
            },
            'person': {
                'home': 'mdi:home-account',
                'not_home': 'mdi:account-arrow-right',
                'unavailable': 'mdi:account-question'
            },
            'device_tracker': {
                'home': 'mdi:home',
                'not_home': 'mdi:home-export-outline',
                'unavailable': 'mdi:help-circle-outline'
            },
            'alarm_control_panel': {
                'armed_home': 'mdi:shield-home',
                'armed_away': 'mdi:shield-lock',
                'armed_night': 'mdi:shield-moon',
                'armed_vacation': 'mdi:shield-airplane',
                'armed_custom_bypass': 'mdi:shield-half-full',
                'pending': 'mdi:shield-outline',
                'arming': 'mdi:shield-outline',
                'disarmed': 'mdi:shield-off',
                'triggered': 'mdi:bell-ring',
                'unavailable': 'mdi:shield-off-outline'
            },
            'door': {
                'open': 'mdi:door-open',
                'closed': 'mdi:door-closed',
                'unavailable': 'mdi:door'
            },
            'garage_door': {
                'open': 'mdi:garage-open',
                'closed': 'mdi:garage',
                'opening': 'mdi:garage-alert',
                'closing': 'mdi:garage-alert',
                'unavailable': 'mdi:garage-variant'
            },
            'window': {
                'open': 'mdi:window-open-variant',
                'closed': 'mdi:window-closed-variant',
                'unavailable': 'mdi:window-closed'
            }
        };

        // Check for state-specific icon
        if (stateIconMap[domain] && stateIconMap[domain][state]) {
            return stateIconMap[domain][state];
        }

        // Priority 3: Static domain icons (fallback)
        const domainIconMap = {
            'alarm_control_panel': 'mdi:shield',
            'automation': 'mdi:robot',
            'binary_sensor': 'mdi:radiobox-blank',
            'calendar': 'mdi:calendar',
            'camera': 'mdi:video',
            'climate': 'mdi:thermostat',
            'counter': 'mdi:counter',
            'cover': 'mdi:window-closed',
            'device_tracker': 'mdi:account',
            'fan': 'mdi:fan',
            'group': 'mdi:google-circles-communities',
            'humidifier': 'mdi:air-humidifier',
            'input_boolean': 'mdi:toggle-switch-outline',
            'input_datetime': 'mdi:calendar-clock',
            'input_number': 'mdi:ray-vertex',
            'input_select': 'mdi:format-list-bulleted',
            'input_text': 'mdi:form-textbox',
            'light': 'mdi:lightbulb',
            'lock': 'mdi:lock',
            'media_player': 'mdi:cast',
            'person': 'mdi:account',
            'plant': 'mdi:flower',
            'remote': 'mdi:remote',
            'scene': 'mdi:palette',
            'script': 'mdi:script-text',
            'sensor': 'mdi:eye',
            'sun': 'mdi:white-balance-sunny',
            'switch': 'mdi:toggle-switch-outline',
            'timer': 'mdi:timer-outline',
            'vacuum': 'mdi:robot-vacuum',
            'water_heater': 'mdi:thermometer',
            'weather': 'mdi:weather-cloudy',
            'zone': 'mdi:map-marker-radius'
        };

        if (domainIconMap[domain]) {
            return domainIconMap[domain];
        }

        // Final fallback
        return 'mdi:bookmark';
    }

    /**
     * Resolve dot-notation token path
     * @private
     */
    _resolveTokenPath(path, context) {
        const parts = path.split('.');
        let current = context;

        for (const part of parts) {
            if (current === null || current === undefined) {
                return null;
            }
            current = current[part];
        }

        return current;
    }

    /**
     * Record a theme token use in provenance: the field(s) using it and how it
     * resolved, step by step (resolver.explain), ending at the concrete value this
     * card sees when the token is a CSS variable.
     *
     * @param {string} tokenPath - Token path (no 'theme:' prefix)
     * @param {string|string[]} [fields] - Field(s) using it
     * @param {string} [originalRef] - What the config said (default 'theme:<path>')
     * @protected
     */
    _trackTokenUse(tokenPath, fields = [], originalRef = undefined) {
        if (!this._provenanceTracker || !tokenPath) return;
        const resolver = this._singletons?.themeManager?.resolver ?? window.lcards?.core?.themeManager?.resolver;
        const explained = resolver?.explain?.(tokenPath) ?? { value: undefined, steps: [] };
        const steps = [...explained.steps];
        const last = steps[steps.length - 1];
        // The variable's concrete value is read when provenance is looked at (the
        // editor's provenance and theme tabs, getProvenance()), not here: this runs
        // on every style resolve, and getComputedStyle() forces a style pass each
        // time (15% of a 30-card burst, 2026-12-09 perf review).
        const lazySteps = last?.step === 'css-var'
            ? () => {
                if (!this.isConnected) return [];
                const concrete = ColorUtils.resolveCssVariable(last.value, null, this);
                return concrete && concrete !== last.value ? [{ step: 'value', value: concrete }] : [];
            }
            : null;
        this._provenanceTracker.trackThemeToken(
            tokenPath,
            originalRef ?? `theme:${tokenPath}`,
            explained.value,
            steps,
            Array.isArray(fields) ? fields : [fields],
            lazySteps
        );
    }

    /**
     * Record every leaf of `obj` as a runtime provenance layer under `prefix`
     * (values the card applied after the config merge, e.g. component presets).
     *
     * @param {string} prefix - Field path of `obj` (e.g. 'alert.segments')
     * @param {string} layer - Layer name ('component', 'component-preset', 'range', 'built-in', ...)
     * @param {*} obj - Object (or a single value) the layer supplied
     * @param {Object} [detail] - e.g. { component: 'alert' }, { preset: 'condition_red' }
     * @protected
     */
    _trackRuntimeLayer(prefix, layer, obj, detail = undefined) {
        const tracker = this._provenanceTracker;
        if (!tracker || obj === undefined) return;
        const walk = (node, path) => {
            if (node && typeof node === 'object' && !Array.isArray(node)) {
                for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
            } else {
                tracker.trackRuntime(path, layer, node, detail);
            }
        };
        walk(obj, prefix);
    }

    /**
     * A built-in default from a theme token (the card's code fallback when the
     * config sets nothing), recorded in provenance as the field's 'built-in' layer.
     *
     * @param {string} tokenPath - Theme token the default comes from
     * @param {string} field - The config field it stands in for
     * @param {*} [fallback] - Used when the token isn't set
     * @returns {*} The token value, else the fallback
     * @protected
     */
    _themeDefault(tokenPath, field, fallback = null) {
        const value = this.getThemeToken(tokenPath, null, field);
        const result = value ?? fallback;
        this._provenanceTracker?.trackRuntime(field, 'built-in', result,
            value !== null && value !== undefined ? { token: tokenPath } : { token: tokenPath, fallback: true });
        return result;
    }

    /**
     * Provenance: the parameters an animation or background preset filled in
     * (its defaults, where the config sets none).
     * @protected
     */
    _trackPresetDefaults() {
        const tracker = this._provenanceTracker;
        if (!tracker || !this.config) return;
        tracker.clearRuntime('preset-default');
        // [list, the key holding its settings, schemas by preset, field prefix]
        const record = (list, settingsKey, schemas, prefix) => {
            (Array.isArray(list) ? list : []).forEach((item, i) => {
                const preset = item?.preset;
                const props = schemas[preset]?.properties;
                if (!props) return;
                for (const [param, schema] of Object.entries(props)) {
                    if (schema?.default === undefined || item[settingsKey]?.[param] !== undefined) continue;
                    tracker.trackRuntime(`${prefix}[${i}].${settingsKey}.${param}`, 'preset-default', schema.default, { preset });
                }
            });
        };
        record(this.config.animations, 'params', ANIMATION_PRESET_PARAMS_SCHEMAS, 'animations');
        record(this.config.background_animation, 'config', BACKGROUND_ANIMATION_PARAMS_SCHEMAS, 'background_animation');
    }

    /**
     * Provenance: for each state-keyed value in the config (active / inactive /
     * default / zero / above:N ... keys), record which key applies now and its value.
     * Same precedence as the card's own resolution (stateKeyFor).
     * @protected
     */
    _trackStateBranches() {
        const tracker = this._provenanceTracker;
        if (!tracker || !this.config) return;
        const STATE_KEYS = new Set(['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']);
        const isStateObject = (node) => node && typeof node === 'object' && !Array.isArray(node)
            && Object.keys(node).some(k => STATE_KEYS.has(k) || /^(above|below|at_least|at_most|between|between_exclusive):/.test(k))
            && Object.values(node).every(v => v === null || typeof v !== 'object');
        const options = {
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState?.(),
            numericState: this._getNumericStateForRanges?.(),
            attributeState: this._getAttributeStateForMatching?.(),
        };
        tracker.clearRuntime('state');
        const skip = new Set(['rules', 'data_sources', 'animations', 'grid_options', 'view_layout', 'visibility']);
        const walk = (node, path) => {
            if (!node || typeof node !== 'object') return;
            if (Array.isArray(node)) { node.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
            if (isStateObject(node)) {
                const key = stateKeyFor({ ...options, colorConfig: node });
                const chosen = key !== null ? node[key] : undefined;
                const matchLight = typeof chosen === 'string' && /match-(light|brightness)/.test(chosen)
                    ? this._resolveMatchLightColor?.(chosen) : undefined;
                tracker.trackRuntime(path, 'state', chosen, {
                    state: key,
                    entityState: options.actualState,
                    classified: options.classifiedState,
                    ...(matchLight !== undefined ? { matchLight } : {}),
                });
                return;
            }
            for (const [k, v] of Object.entries(node)) {
                if (!path && skip.has(k)) continue;
                walk(v, path ? `${path}.${k}` : k);
            }
        };
        walk(this.config, '');
    }

    /**
     * Get theme token value
     *
     * Automatically tracks token resolution in provenance for debugging.
     *
     * @param {string} tokenPath - Dot-notation path (e.g., 'colors.accent.primary')
     * @param {*} fallback - Fallback value if token not found
     * @param {string|string[]|null} usedByField - Field(s) using this token (for provenance)
     * @returns {*} Token value or fallback
     */
    getThemeToken(tokenPath, fallback = null, usedByField = null) {
        if (!this._singletons?.themeManager) {
            return fallback;
        }

        try {
            const value = this._singletons.themeManager.getToken(tokenPath, fallback);

            // Automatically track token resolution in provenance
            if (this._provenanceTracker && value !== fallback) {
                const fields = usedByField ? (Array.isArray(usedByField) ? usedByField : [usedByField]) : [];
                this._trackTokenUse(tokenPath, fields, `theme:${tokenPath}`);
            }

            return value;
        } catch (error) {
            lcardsLog.warn(`[LCARdSCard] Theme token fetch failed:`, error);
            return fallback;
        }
    }

    /**
     * Get style preset configuration
     *
     * @param {string} overlayType - Type of overlay (e.g., 'button', 'text')
     * @param {string} presetName - Name of the preset (e.g., 'lozenge', 'picard')
     * @returns {Object|null} Preset configuration or null
     */
    getStylePreset(overlayType, presetName) {
        // Try singletons first, then fall back to global core
        const core = window.lcards?.core;
        const stylePresetManager = this._singletons?.stylePresetManager || core?.getStylePresetManager?.();
        const themeManager = this._singletons?.themeManager || core?.getThemeManager?.();

        if (!stylePresetManager) {
            return null;
        }

        try {
            return stylePresetManager.getPreset(
                overlayType,
                presetName,
                themeManager
            );
        } catch (error) {
            lcardsLog.warn(`[LCARdSCard] Preset fetch failed:`, error);
            return null;
        }
    }

    /**
     * Check if a nested value exists at a path
     * Useful for checking theme token paths before applying styles
     *
     * @param {Object} obj - Object to check
     * @param {string} path - Dot-notation path (e.g., 'card.color.background')
     * @param {string} finalKey - Final key to check (e.g., 'active', 'inactive')
     * @returns {boolean} True if the nested path and final key exist
     * @protected
     *
     * @example
     * const style = { card: { color: { background: { active: '#fff' } } } };
     * this._hasNestedValue(style, 'card.color.background', 'active'); // true
     * this._hasNestedValue(style, 'card.color.background', 'hover'); // false
     */
    _hasNestedValue(obj, path, finalKey) {
        const parts = path.split('.');
        let current = obj;

        for (const part of parts) {
            if (!current || typeof current !== 'object' || !(part in current)) {
                return false;
            }
            current = current[part];
        }

        // If the path resolved to a scalar (direct color string, template, number), the
        // entire config key is already set — treat all state keys as covered so callers
        // don't try to write per-state properties into a non-object.
        if (current != null && typeof current !== 'object') return true;

        // Check if finalKey exists in the final object
        return current != null && typeof current === 'object' && finalKey in current;
    }

    /**
     * Classify entity state into standardized categories
     * Useful for determining which theme colors/styles to apply
     *
     * Enhanced to support more domains and state patterns.
     *
     * @param {Object} entity - Entity state object (optional, uses card's entity if not provided)
     * @returns {string} State classification: 'active', 'inactive', 'unavailable', or 'default'
     * @protected
     *
     * @example
     * const state = this._classifyEntityState(this._entity);
     * const color = this.getThemeToken(`colors.button.${state}`);
     */
    _classifyEntityState(entity = null) {
        const targetEntity = entity || this._entity;

        if (!targetEntity) {
            // Cards without entities use the 'default' state
            // (falls back to 'active' in theme defaults if 'default' not specified)
            return 'default';
        }

        const state = targetEntity.state;

        // Unavailable/Unknown is universal — state_classification cannot override this
        if (state === 'unavailable' || state === 'unknown') {
            return 'unavailable';
        }

        const sc = this.config?.state_classification;

        // Reserved keys that are never treated as custom bucket names
        const RESERVED = new Set(['active', 'inactive', 'unavailable', 'default', 'else', 'unknown']);

        // User-defined built-in bucket overrides checked first
        if (sc?.active?.includes(state)) return 'active';
        if (sc?.inactive?.includes(state)) return 'inactive';

        // User-defined custom buckets (any non-reserved key whose value is a string array)
        if (sc) {
            for (const [key, val] of Object.entries(sc)) {
                if (!RESERVED.has(key) && Array.isArray(val) && val.includes(state)) {
                    return key;
                }
            }
        }

        // The active states across all HA domains (one list: utils/entity-states.js)
        if (ACTIVE_STATES.includes(state)) {
            return 'active';
        }

        // Catch-all: user-defined else bucket, or 'inactive' (legacy default)
        return sc?.else ?? 'inactive';
    }

    // ============================================================================
    // STATE-BASED COLOR RESOLUTION
    // ============================================================================

    /**
     * Resolve state-based color with entity context, for Lit/CSS contexts:
     * state selection, theme tokens and computed functions, then match-light.
     * CSS variables stay live (var() / color-mix(var())), so alert-mode palette
     * changes apply without a re-render. For SVG attributes and Canvas2D use
     * _resolveColorValue(), which returns concrete colours.
     *
     * @param {Object|string} colorConfig - Color config (state object or plain string)
     * @param {string|null} fallback - Fallback color if not resolved
     * @returns {string|number|null} Resolved color value
     * @protected
     *
     * @example
     * // Resolve background color based on entity state
     * const bgColor = this._resolveEntityStateColor(
     *     this._buttonStyle?.card?.color?.background,
     *     'var(--lcars-orange, #FF9900)'
     * );
     */
    _resolveEntityStateColor(colorConfig, fallback = null) {
        return this._resolveMatchLightColor(this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: colorConfig,
            fallback: fallback
        }));
    }

    /**
     * Full colour pipeline for SVG attributes, Canvas2D and anime.js targets:
     * accepts raw config (state map or string) and returns a concrete colour
     * (`#rrggbb` / `rgba()`, no var()).
     *
     * Pipeline:
     *   1. State selection (state map, ranges, state_attribute, templates), unresolved.
     *   2. _resolveMatchLightColor(): match-light / match-brightness substitution.
     *   3. resolveColor(..., { concrete: true }): theme: tokens, computed functions
     *      (nested), CSS variables read from this card's element (section-scoped vars).
     *
     * For Lit/CSS contexts, where var() should stay live, use _resolveEntityStateColor().
     * Subclasses may override to add context-specific steps.
     *
     * @param {Object|string|null} rawConfig - Raw color config: state-object or string
     * @param {string} [fallback=''] - Returned when rawConfig is falsy or resolution yields nothing
     * @returns {string} Resolved concrete color string, or fallback
     * @protected
     */
    _resolveColorValue(rawConfig, fallback = '') {
        if (!rawConfig) return fallback;

        const selected = this._resolveStateValue({
            actualState: this._entity?.state,
            classifiedState: this._classifyEntityState(),
            colorConfig: rawConfig,
            fallback,
            resolveTokens: false
        });
        if (!selected) return fallback;
        if (typeof selected !== 'string') return /** @type {any} */ (selected);

        return resolveColor(this._resolveMatchLightColor(selected), { concrete: true, element: this, fallback });
    }

    /**
     * Resolve the numeric value used for range conditions in ALL state-based
     * lookups across this card (colors, icons, text, borders, backgrounds).
     *
     * When config.ranges_attribute is set, above:/below:/between: keys in any
     * state-based config object are evaluated against the resolved attribute
     * value instead of the raw entity state string. This is essential for
     * entities like lights whose state is always "on"/"off" but whose relevant
     * numeric dimension (brightness, color_temp, etc.) lives in an attribute.
     *
     * Special virtual attribute:
     *   "brightness_pct" → Math.round(attributes.brightness / 2.55)  (0–100)
     * Any other string is treated as a literal attribute name.
     * Returns undefined when no override is configured, letting resolveStateColor
     * fall back to parsing the raw entity state string (correct for sensors).
     *
     * @returns {number|undefined}
     * @protected
     */
    _getNumericStateForRanges() {
        if (!this._entity || !this.config?.ranges_attribute) return undefined;

        const attr = this.config.ranges_attribute;
        if (attr === 'state') return undefined;  // Explicit opt-out

        if (attr === 'brightness_pct') {
            const brightness = this._entity.attributes?.brightness;
            return brightness !== undefined ? Math.round(brightness / 2.55) : undefined;
        }

        const val = this._entity.attributes?.[attr];
        if (val !== undefined && val !== null) {
            const n = parseFloat(val);
            return isNaN(n) ? undefined : n;
        }

        lcardsLog.debug(`[LCARdSCard] _getNumericStateForRanges → undefined (ranges_attribute="${attr}" not found on entity attributes)`);
        return undefined;
    }

    /**
     * Resolve the attribute value used as the primary key for exact-match state
     * lookups when config.state_attribute is set.
     *
     * Unlike ranges_attribute (which provides a numeric value for above:/below:
     * keys), state_attribute replaces the exact-state lookup key entirely.
     * The attribute value is serialized via String() so booleans become "true"/"false",
     * null becomes "null", and strings are used as-is — matching the YAML key the
     * user writes (e.g. "fade", "true", "null").
     *
     * Returns undefined when state_attribute is not configured, leaving
     * actualState as the highest-priority exact-match key (existing behavior).
     *
     * @returns {string|undefined}
     * @protected
     */
    _getAttributeStateForMatching() {
        if (!this._entity || !this.config?.state_attribute) return undefined;

        const attr = this.config.state_attribute;
        const val = this._entity.attributes?.[attr];

        if (val === undefined) {
            lcardsLog.debug(`[LCARdSCard] _getAttributeStateForMatching → undefined (state_attribute="${attr}" not found on entity attributes)`);
            return undefined;
        }

        return String(val);
    }

    /**
     * Drop-in replacement for resolveStateColor() that automatically injects:
     * - numericState from config.ranges_attribute (for above:/below:/between: range keys)
     * - attributeState from config.state_attribute (for highest-priority exact-match keys)
     *
     * Also applies _resolveTemplateValue() to the result so that template strings
     * (Jinja2 / JS) stored in color config values are substituted with their
     * pre-evaluated results from _evaluatedStyleCache before being returned.
     *
     * All state-based resolveStateColor call sites should use this wrapper so
     * both features apply uniformly across icons, colors, borders, backgrounds,
     * text, and any future state-based config.
     *
     * @param {Object} options - Same options as resolveStateColor()
     * @returns {*} Resolved value (templates already substituted)
     * @protected
     */
    _resolveStateValue(options) {
        const numericState   = this._getNumericStateForRanges();
        const attributeState = this._getAttributeStateForMatching();

        const overrides = {};
        if (numericState   !== undefined) overrides.numericState   = numericState;
        if (attributeState !== undefined) overrides.attributeState = attributeState;

        const resolved = resolveStateColor(
            Object.keys(overrides).length > 0 ? { ...options, ...overrides } : options
        );
        return this._resolveTemplateValue(resolved);
    }

    /**
     * Resolve theme token to concrete value
     * Handles theme: prefix resolution
     *
     * @param {string} value - Value to resolve (may be theme token or plain value)
     * @returns {string} Resolved value
     * @protected
     */
    _resolveThemeToken(value) {
        if (!value || typeof value !== 'string') {
            return value;
        }

        // Check if it's a theme token
        if (value.startsWith('theme:')) {
            const tokenPath = value.replace('theme:', '');
            return this.getThemeToken(tokenPath, value);
        }

        return value;
    }

    // ============================================================================
    // INTERACTION STATES (hover/pressed)
    // ============================================================================

    /**
     * Extract interaction style colors (hover/pressed) from resolved style
     * Resolves theme tokens and returns ready-to-use color values
     *
     * @param {Object} resolvedStyle - Fully resolved style object
     * @param {any} resolvedStyle - The fully resolved style object
     * @param {string} [buttonState] - Optional button state (e.g. 'active', 'inactive')
     * @param {string} [actualEntityState] - Optional raw entity state string
     * @returns {Object} { hover: { backgroundColor }, pressed: { backgroundColor } }
     * @protected
     *
     * @example
     * const { hover, pressed } = this._extractInteractionStyles(this._buttonStyle);
     * if (hover) {
     *     // Setup hover interactions
     * }
     */
    _extractInteractionStyles(resolvedStyle, buttonState, actualEntityState) {
        if (!resolvedStyle) {
            return { hover: null, pressed: null };
        }

        // Extract hover color from style.card.color.background.hover
        const hoverColor = resolvedStyle.card?.color?.background?.hover;

        // Extract pressed color from style.card.color.background.pressed
        const pressedColor = resolvedStyle.card?.color?.background?.pressed;

        return {
            hover: hoverColor ? {
                backgroundColor: this._resolveThemeToken(hoverColor)
            } : null,
            pressed: pressedColor ? {
                backgroundColor: this._resolveThemeToken(pressedColor)
            } : null
        };
    }

    /**
     * Setup interaction state listeners (hover/pressed/leave)
     * Recognises hover and presses with attachGestures() (src/base/gestures.js) for visual feedback
     *
     * Returns cleanup function to remove all listeners
     *
     * @param {HTMLElement} targetElement - Element to attach listeners to (e.g., .button-bg)
     * @param {Object} options - Configuration options
     * @param {Object} [options.hoverStyle] - Hover style object with backgroundColor
     * @param {Object} [options.pressedStyle] - Pressed style object with backgroundColor
     * @param {Function} options.getRestoreColor - Function that returns color to restore on leave
     * @param {Element[]} [options.borderElements] - Border path elements to apply stroke colour to
     * @param {Object} [options.borderHoverStyle] - Hover style object with borderColor
     * @param {Object} [options.borderPressedStyle] - Pressed style object with borderColor
     * @param {Function|null} [options.getRestoreBorderColor] - Function returning border colour to restore on leave
     * @returns {Function} Cleanup function to remove all listeners
     * @protected
     *
     * @example
     * const buttonBg = this.shadowRoot?.querySelector('.button-bg');
     * const { hover, pressed } = this._extractInteractionStyles(this._buttonStyle);
     *
     * this._interactivityCleanup = this._setupBaseInteractivity(buttonBg, {
     *     hoverStyle: hover,
     *     pressedStyle: pressed,
     *     getRestoreColor: () => this._resolveEntityStateColor(
     *         this._buttonStyle?.card?.color?.background,
     *         'var(--lcars-orange, #FF9900)'
     *     )
     * });
     */
    _setupBaseInteractivity(targetElement, {
        hoverStyle, pressedStyle, getRestoreColor,
        borderElements = [], borderHoverStyle = null, borderPressedStyle = null,
        getRestoreBorderColor = null
    }) {
        const hasBgInteraction = !!(hoverStyle || pressedStyle);
        const hasBorderInteraction = !!(borderHoverStyle || borderPressedStyle) && borderElements.length > 0;

        // Skip if no interaction styles defined anywhere
        if (!hasBgInteraction && !hasBorderInteraction) {
            lcardsLog.trace('[LCARdSCard] No interaction styles defined, skipping interactivity setup');
            return () => {};
        }

        // Skip if background target element not found when bg interaction is needed
        if (hasBgInteraction && !targetElement) {
            lcardsLog.trace('[LCARdSCard] Target element not found for interactivity setup (likely not rendered yet)');
            return () => {};
        }

        // Interaction state tracking
        let isHovering = false;
        let isPressed = false;

        /**
         * Fully materialize a CSS color expression into a literal rgb()/rgba()
         * string via a computed-style round trip, so it's safe to place in a
         * raw SVG presentation attribute. This is stronger than
         * ColorUtils.resolveCssVariable(): the default hover/pressed tokens
         * resolve to `color-mix(in srgb, var(...) 85%, white 15%)` (see
         * ColorUtils.lighten()/darken()), and only the browser's own CSS
         * engine can evaluate the color-mix() wrapper itself — regex-based
         * var() substitution alone leaves it as an (attribute-unsafe in some
         * engines) color-mix() string. Using the actual el (not a scratch
         * element) keeps shadow-DOM-scoped custom properties visible.
         */
        const materializeColor = (el, prop, value) => {
            if (!el || !value) return value;
            const previous = el.style.getPropertyValue(prop);
            el.style.setProperty(prop, value);
            const computed = getComputedStyle(el).getPropertyValue(prop);
            if (previous) {
                el.style.setProperty(prop, previous);
            } else {
                el.style.removeProperty(prop);
            }
            return computed || value;
        };

        /**
         * Apply fill color to background element
         * Uses setAttribute('fill', ...) rather than style.fill so this doesn't
         * permanently shadow anime.js's own attribute-based writes to `fill` —
         * an inline style always wins the CSS cascade over the SVG presentation
         * attribute anime.js animates, which silently defeats fill-property
         * animations (see #401).
         */
        const applyColor = (color, transient = false) => {
            if (!targetElement || !color) {
                lcardsLog.trace('[LCARdSCard] Skipping color application', {
                    hasTarget: !!targetElement,
                    hasColor: !!color
                });
                return;
            }

            const resolved = materializeColor(targetElement, 'fill', color);
            if (targetElement.getAttribute('fill') !== resolved) targetElement.setAttribute('fill', /** @type {string} */ (resolved));
            if (transient) INTERACTION_PAINTED.add(targetElement); else INTERACTION_PAINTED.delete(targetElement);
            if (MATERIALIZED_COLOURS.has(targetElement)) MATERIALIZED_COLOURS.set(targetElement, /** @type {string} */ (resolved));

            lcardsLog.trace('[LCARdSCard] Applied interaction color', {
                color,
                element: targetElement.className,
                tagName: targetElement.tagName
            });
        };

        /**
         * Apply stroke color to all border path elements.
         * See applyColor() above for why this uses setAttribute() instead of style.stroke.
         */
        const applyBorderColor = (color, transient = false) => {
            if (!color || !borderElements.length) return;
            // The border paths share one cascade: resolve each colour once per call
            let resolved = null;
            for (const el of borderElements) {
                const target = /** @type {HTMLElement} */ (el);
                resolved ??= materializeColor(target, 'stroke', color);
                if (target.getAttribute('stroke') !== resolved) target.setAttribute('stroke', /** @type {string} */ (resolved));
                if (transient) INTERACTION_PAINTED.add(target); else INTERACTION_PAINTED.delete(target);
                if (MATERIALIZED_COLOURS.has(target)) MATERIALIZED_COLOURS.set(target, /** @type {string} */ (resolved));
            }
            lcardsLog.trace('[LCARdSCard] Applied border interaction color', { color });
        };

        // Gesture handlers (src/base/gestures.js): hover only from a pointer that hovers,
        // never a touch (the mouseenter a browser makes up after a tap left the hover
        // colour on); a press ends on release, on a cancelled pointer (a scroll took it)
        // or when the pointer leaves the element.
        const hoverStart = () => {
            if (!isPressed) {
                isHovering = true;
                if (hoverStyle) {
                    lcardsLog.trace('[LCARdSCard] Applying hover style', {
                        backgroundColor: hoverStyle.backgroundColor
                    });
                    applyColor(hoverStyle.backgroundColor, true);
                }
                if (borderHoverStyle) {
                    applyBorderColor(borderHoverStyle.borderColor, true);
                }
            }
        };

        const hoverEnd = () => {
            isHovering = false;
            if (!isPressed) {
                // Restore to current entity state color (recalculate dynamically)
                const restoreColor = getRestoreColor();
                lcardsLog.trace('[LCARdSCard] Restoring color on leave', {
                    restoreColor
                });
                applyColor(restoreColor);
                if (hasBorderInteraction) {
                    applyBorderColor(getRestoreBorderColor?.() ?? null);
                }
            }
        };

        const press = () => {
            if (pressedStyle) {
                isPressed = true;
                applyColor(pressedStyle.backgroundColor, true);
            } else if (hasBorderInteraction) {
                isPressed = true;
            }
            if (borderPressedStyle) {
                applyBorderColor(borderPressedStyle.borderColor, true);
            }
        };

        const release = () => {
            isPressed = false;
            // Return to hover or entity state
            if (isHovering && hoverStyle) {
                applyColor(hoverStyle.backgroundColor, true);
            } else {
                const restoreColor = getRestoreColor();
                applyColor(restoreColor);
            }
            if (hasBorderInteraction) {
                if (isHovering && borderHoverStyle) {
                    applyBorderColor(borderHoverStyle.borderColor, true);
                } else {
                    applyBorderColor(getRestoreBorderColor?.() ?? null);
                }
            }
        };

        // Collect all elements that should receive pointer listeners.
        // The background element is the primary target; border paths are siblings
        // in the SVG and need their own listeners so hovering the stroke region also fires.
        const listenerTargets = [
            ...(targetElement ? [targetElement] : []),
            ...borderElements
        ];

        // One gesture recogniser per target; the hover and press state is shared
        const gestureCleanups = listenerTargets.map(el => attachGestures(el, {
            onHoverStart: hoverStart,
            onHoverEnd: hoverEnd,
            onPress: press,
            onRelease: release
        }));

        // This setup runs again after every render. When the pointer is still over the
        // card (a state change while hovering), carry the hover over: otherwise the
        // fresh handler starts as not hovering and the hover colour is lost until the
        // pointer leaves and comes back. Only on devices with a real hover pointer: on a
        // touchscreen a tapped element stays :hover until the next tap elsewhere, and a
        // tapped light button would show its hover colour after its state changed.
        const canHover = globalThis.matchMedia?.('(hover: hover)')?.matches === true;
        isHovering = canHover && listenerTargets.some(el => el.matches?.(':hover'));

        // After a render the elements hold the colours the render generated (a changed
        // render writes fill and stroke back: morphMarkup()'s resetAttributes). They
        // are painted here only when that is not what should show:
        //   - the pointer is over the card: the hover colour goes back on;
        //   - an element still holds a hover or pressed colour from the handlers this
        //     set-up replaces (the render changed nothing, or the pointer left unseen);
        //   - the generated value is not a concrete colour (`var()`, `color-mix()`):
        //     it is materialized, as SVG presentation attributes are only safe with
        //     concrete colours in every browser.
        // Painting every card after every render regardless cost a style write and a
        // forced style read per fill and per border path, on each state change and
        // 754 times while a view of 110 cards was built.
        // (An element materialized before still holds the value written then: the
        // markup did not change, but the palette may have, so it is painted again.)
        const notConcrete = (/** @type {Element} */ el, /** @type {string} */ attribute) => {
            const value = el.getAttribute(attribute);
            if (!value) return false;
            if (value.includes('var(') || value.includes('color-mix(')) {
                if (!MATERIALIZED_COLOURS.has(el)) MATERIALIZED_COLOURS.set(el, '');
                return true;
            }
            if (MATERIALIZED_COLOURS.get(el) === value) return true;
            MATERIALIZED_COLOURS.delete(el);   // the render generated a concrete colour now
            return false;
        };
        if (isHovering && hoverStyle) {
            applyColor(hoverStyle.backgroundColor, true);
        } else if (targetElement && (notConcrete(targetElement, 'fill') || INTERACTION_PAINTED.has(targetElement))) {
            applyColor(getRestoreColor());
        }
        if (hasBorderInteraction) {
            if (isHovering && borderHoverStyle) {
                applyBorderColor(borderHoverStyle.borderColor, true);
            } else if (borderElements.filter(el => notConcrete(el, 'stroke') || INTERACTION_PAINTED.has(el)).length) {
                applyBorderColor(getRestoreBorderColor?.() ?? null);
            }
        }

        lcardsLog.debug('[LCARdSCard] Interaction listeners attached', {
            hasHover: !!hoverStyle,
            hasPressed: !!pressedStyle,
            hasBorderHover: !!borderHoverStyle,
            hasBorderPressed: !!borderPressedStyle,
            borderElementCount: borderElements.length,
            element: targetElement?.className
        });

        // Return cleanup function
        return () => {
            gestureCleanups.forEach(cleanup => cleanup());

            lcardsLog.trace('[LCARdSCard] Interaction listeners removed');
        };
    }

    /**
     * Get entity state
     *
     * Uses CoreSystemsManager for cached entity access when available,
     * falls back to direct HASS access for backwards compatibility.
     *
     * @param {string|null} entityId - Entity ID (optional, defaults to card's entity)
     * @returns {Object|null} Entity state or null
     */
    getEntityState(entityId = null) {
        const id = entityId || this.config.entity;
        if (!id) {
            return null;
        }

        // Use CoreSystemsManager for cached access (preferred)
        if (this._singletons?.systemsManager) {
            return this._singletons.systemsManager.getEntityState(id);
        }

        // Fallback to direct HASS access (backwards compatibility)
        if (this.hass) {
            return this.hass.states[id] || null;
        }

        return null;
    }

    /**
     * Subscribe to entity state changes
     *
     * Uses CoreSystemsManager's subscription system for efficient change notifications.
     * Automatically tracks subscriptions for cleanup on card destroy. The entity also
     * counts as one of the card's own while subscribed: a HASS update that changes it
     * is forwarded to the core (which fires the callback), even when the card does not
     * track it otherwise. Unsubscribing (or a disconnect) stops that, unless the card
     * tracks the entity for another reason (its own entity, templates, rules).
     *
     * @param {string} entityId - Entity to monitor
     * @param {Function} callback - Called on change: callback(entityId, newState, oldState)
     * @returns {Function} Unsubscribe function (calling it again is a no-op)
     *
     * @example
     * // Subscribe to temperature sensor
     * const unsubscribe = this.subscribeToEntity('sensor.temperature', (id, newState, oldState) => {
     *   lcardsLog.debug('[MyCard] temperature', { from: oldState?.state, to: newState?.state });
     *   this.requestUpdate();
     * });
     *
     * // Later, unsubscribe
     * unsubscribe();
     */
    subscribeToEntity(entityId, callback) {
        if (!entityId || typeof callback !== 'function') {
            lcardsLog.warn('[LCARdSCard] Invalid entityId or callback for subscription');
            return () => {}; // No-op unsubscribe
        }

        if (!this._singletons?.systemsManager) {
            lcardsLog.warn('[LCARdSCard] CoreSystemsManager not available for subscription');
            return () => {}; // No-op unsubscribe
        }

        // Initialize subscription tracking if needed
        if (!this._entitySubscriptions) {
            this._entitySubscriptions = new Set();
        }
        if (!this._subscribedEntityCounts) {
            this._subscribedEntityCounts = new Map();
        }

        // Subscribe via CoreSystemsManager
        const unsubscribe = this._singletons.systemsManager.subscribeToEntity(
            entityId,
            callback,
            this._cardGuid
        );

        // The entity now gates HASS forwarding to the core (see _onHassChanged)
        const counts = this._subscribedEntityCounts;
        counts.set(entityId, (counts.get(entityId) ?? 0) + 1);

        let active = true;
        const release = () => {
            if (!active) return;
            active = false;
            this._entitySubscriptions?.delete(release);
            const left = (counts.get(entityId) ?? 1) - 1;
            if (left > 0) counts.set(entityId, left);
            else counts.delete(entityId);
            unsubscribe();
        };

        // Track subscription for automatic cleanup
        this._entitySubscriptions.add(release);

        lcardsLog.debug(`[LCARdSCard] Subscribed to entity: ${entityId} (card: ${this._cardGuid})`);

        return release;
    }

    /**
     * Whether the card holds a subscribeToEntity() subscription to the entity.
     * @param {string} entityId
     * @returns {boolean}
     * @protected
     */
    _isSubscribedEntity(entityId) {
        return (this._subscribedEntityCounts?.get(entityId) ?? 0) > 0;
    }

    /**
     * Drop every subscribeToEntity() subscription (on disconnect).
     * @protected
     */
    _releaseEntitySubscriptions() {
        if (!this._entitySubscriptions) return;
        for (const release of [...this._entitySubscriptions]) {
            try {
                release();
            } catch (error) {
                lcardsLog.error('[LCARdSCard] Error unsubscribing from entity:', error);
            }
        }
        this._entitySubscriptions.clear();
        this._subscribedEntityCounts?.clear();
    }

    /**
     * Call Home Assistant service
     *
     * @param {string} domain - Service domain (e.g., 'light')
     * @param {string} service - Service name (e.g., 'turn_on')
     * @param {Object} data - Service data
     * @param {{ secret?: boolean }} [options] - secret: log only the data's key names (a code)
     * @returns {Promise<boolean>} whether Home Assistant accepted the call
     */
    async callService(domain, service, data = {}, { secret = false } = {}) {
        if (!this.hass) {
            lcardsLog.warn(`[LCARdSCard] Cannot call service - no HASS instance`);
            return false;
        }

        try {
            await this.hass.callService(domain, service, data);
            lcardsLog.debug(`[LCARdSCard] Called service ${domain}.${service}`, secret ? Object.keys(data) : data);
            return true;
        } catch (error) {
            lcardsLog.error(`[LCARdSCard] Service call ${domain}.${service} failed:`, /** @type {any} */ (error)?.message ?? error);
            return false;
        }
    }

    // ============================================================================
    // ACTION SYSTEM - Unified action handler
    // ============================================================================

    /**
     * Card-level sound overrides for the action handler, from config.sounds
     * (`enabled: false` silences every card event).
     * @returns {Record<string, any>}
     * @protected
     */
    _cardSoundOverride() {
        const sounds = this.config?.sounds ?? {};
        const CARD_SOUND_EVENTS = ['card_tap', 'card_hold', 'card_double_tap', 'card_hover', 'card_denied', 'toggle_on', 'toggle_off'];
        /** @type {Record<string, any>} */
        const soundOverride = {};
        if (sounds.enabled === false) {
            for (const evt of CARD_SOUND_EVENTS) soundOverride[evt] = null;
        } else {
            for (const evt of CARD_SOUND_EVENTS) {
                if (evt in sounds) soundOverride[evt] = sounds[evt];
            }
        }
        return soundOverride;
    }

    /**
     * Setup action handlers on element with full animation support
     *
     * Delegates to unified LCARdSActionHandler for consistent behavior
     * across all card types.
     *
     * @param {HTMLElement} element - Target element (must be in shadow DOM)
     * @param {Object} actions - Action configurations (tap_action, hold_action, double_tap_action)
     * @param {Object} [options={}] - Additional options
     * @param {Object} [options.animationManager] - AnimationManager instance for triggering animations
     * @param {Function} [options.getAnimationManager] - Lazy resolver for AnimationManager (called each time)
     * @param {string} [options.elementId] - Element ID for animation targeting
     * @param {string} [options.entity] - Entity ID for context
     * @param {Array} [options.animations] - Animation configurations
     * @param {Object} [options.soundOverride] - Sound override configuration
     * @param {boolean} [options.disableHover] - When true, suppresses pointer cursor and hover/leave animation handlers
     * @returns {Function} Cleanup function
     */
    setupActions(element, actions = {}, options = {}) {
        if (!element) {
            return () => {};
        }

        const soundOverride = this._cardSoundOverride();

        // Prepare options for unified action handler
        const actionOptions = {
            ...options,
            animations: this._cardScopedAnimations(),
            getAnimationSetup: () => this._getAnimationSetup(),
            shadowRoot: this.shadowRoot,
            // the caller's entity (a data grid cell's) wins; the card's entity is the default
            entity: /** @type {any} */ (options).entity ?? this.config.entity,
            getHass: () => this.hass,
            ...(Object.keys(soundOverride).length > 0 && { soundOverride })
        };

        // Delegate to unified action handler — animationManager/elementId are optional at the
        // call site even though the handler JSDoc marks them required; cast to avoid false error.
        return this._actionHandler.setupActions(
            element,
            actions,
            this.hass,
            /** @type {any} */(actionOptions)
        );
    }

    /**
     * The animations that run in the card's own scope (its tap, hold and load triggers).
     * The button leaves out those aimed at a drawing's group: they run over the group's
     * parts in the SVG's scope instead.
     * @returns {any[] | undefined}
     * @protected
     */
    _cardScopedAnimations() {
        return this.config.animations;
    }

    /**
     * Hook for subclasses to provide animation-specific setup
     * @returns {Object} Animation setup configuration
     * @protected
     */
    _getAnimationSetup() {
        // Default implementation - subclasses should override
        return {
            overlayId: `lcards-card-${this._cardGuid}`,
            elementSelector: '[data-overlay-id]'
        };
    }

    /**
     * Play a sound for the given event type, respecting card-level sounds config.
     *
     * Resolution order:
     *   1. sounds.enabled === false  → silent (card fully muted)
     *   2. sounds[eventType]         → card-level override (null = mute, string = asset)
     *   3. Fall through to SoundManager global resolution
     *
     * Use this for direct play call sites (sliders, toggles). ActionHandler uses
     * the soundOverride option from setupActions() for tap/hold/hover events.
     *
     * @param {string} eventType - Sound event type key (e.g. 'slider_drag_start')
     * @protected
     */
    _playSound(eventType) {
        const sm = window.lcards?.core?.soundManager;
        if (!sm) return;
        const sounds = this.config?.sounds ?? {};
        if (sounds.enabled === false) return;
        if (eventType in sounds) {
            sm.play(eventType, { cardOverride: sounds[eventType] });
        } else {
            sm.play(eventType);
        }
    }

    // ============================================================================
    // RENDER - Subclasses MUST implement _renderCard()
    // ============================================================================

    /**
     * Render the card content
     * @protected
     * @returns {import('lit').TemplateResult}
     */
    _renderCard() {
        if (!this._initialized) {
            return html`
                <div class="lcards-card-container">
                    <div class="lcards-card-loading">
                        Initializing...
                    </div>
                </div>
            `;
        }

        // Subclasses must implement this
        return html`
            <div class="lcards-card-container">
                <div class="lcards-card-error">
                    Subclass must implement _renderCard()
                </div>
            </div>
        `;
    }

    // ============================================================================
    // LIFECYCLE HOOKS
    // ============================================================================

    /**
     * Lifecycle hook - card disconnected from DOM
     * @protected
     */
    _onDisconnected() {
        super._onDisconnected();
        this._offPage = true;
        this._unfollowConsoleKeys();
        this._unfollowEntityKey();
        clearTimeout(this._consoleTokenTimer);
        this._consoleTokenOff?.();
        this._consoleTokenOff = null;
        this._forecastOff?.();
        this._forecastOff = null;
        this._unfollowPlace();
        CONNECTED_CARDS.delete(this);
        if (this._dynamicTimer) { clearTimeout(this._dynamicTimer); this._dynamicTimer = null; }
        // a glide cut short carries on from where it is when the card is back
        if (this._dynamicFrame) { cancelAnimationFrame(this._dynamicFrame); this._dynamicFrame = null; this._dynamicTargetKey = null; }

        // --- Jinja2 template subscriptions (closed a few seconds later unless it comes back) ---
        if (this._liveTemplates?.entries.size) {
            this._liveTemplates.release();
            this._liveTemplatesReleased = true;
        }

        // --- Datasource subscriptions ---
        if (this._datasourceSubscriptions && this._datasourceSubscriptions.size > 0) {
            this._datasourceSubscriptions.forEach((unsubscribe, sourceId) => {
                try {
                    unsubscribe();
                    lcardsLog.trace(`[LCARdSCard] Unsubscribed from datasource ${sourceId}`, {
                        cardId: this._getDisplayId()
                    });
                } catch (error) {
                    lcardsLog.warn(`[LCARdSCard] Error unsubscribing from datasource ${sourceId}:`, error);
                }
            });
            this._datasourceSubscriptions.clear();
        }

        // --- Datasource tracking ---
        if (this._singletons?.dataSourceManager && this._registeredDataSources) {
            this._registeredDataSources.forEach(sourceName => {
                this._singletons?.dataSourceManager?.removeCardFromSource(
                    sourceName,
                    this._getDisplayId()
                );
            });
            this._registeredDataSources.clear();
        }

        // --- Entity subscriptions ---
        if (this._entitySubscriptions) {
            this._releaseEntitySubscriptions();
            lcardsLog.debug(`[LCARdSCard] Cleaned up entity subscriptions for ${this._cardGuid}`);
        }

        // --- Rules / overlay ---
        this._unregisterOverlayFromRules();
        // The card's own rules go a little later, unless it comes back (a move)
        this._scheduleRulesRelease();

        // --- Light color CSS variable ---
        this._cleanupLightColorVariable();

        // --- Resize observer ---
        if (this._resizeObserver) {
            this._resizeObserver.disconnect();
            this._resizeObserver = null;
        }

        // --- Window resize fallback handler ---
        if (this._windowResizeHandler) {
            window.removeEventListener('resize', this._windowResizeHandler);
            this._windowResizeHandler = null;
        }

        // --- Theme overrides / alert mode subscriptions ---
        if (this._themeOverridesChangedHandler) {
            window.removeEventListener('lcards:theme-overrides-changed', this._themeOverridesChangedHandler);
            this._themeOverridesChangedHandler = null;
        }
        if (this._themeScopeChangedHandler) {
            window.removeEventListener('lcards:theme-scope-changed', this._themeScopeChangedHandler);
            this._themeScopeChangedHandler = null;
        }
        this._alertModeSubscription?.();
        this._alertModeSubscription = null;

        // --- Core unregister (handles _cardInstances, _cardLoadOrder, SystemsManager) ---
        const core = window.lcards?.core;
        if (core && this._cardGuid) {
            try {
                core.unregisterCard(this._cardGuid);
                lcardsLog.debug(`[LCARdSCard] Unregistered from LCARdSCore: ${this._cardGuid}`);
            } catch (error) {
                lcardsLog.error('[LCARdSCard] Error unregistering from LCARdSCore:', error);
            }
        }

        // --- Main overlay animation scope (entity subscriptions, while-animations, etc.) ---
        // Subclasses with custom overlay schemes (lcards-button, lcards-slider) handle their
        // own scope(s) directly; this covers the default _getAnimationSetup() overlayId for
        // any card type that doesn't override it.
        if (this._singletons?.animationManager) {
            const { overlayId } = this._getAnimationSetup();
            this._singletons.animationManager.destroyOverlayScope(overlayId);
        }

        lcardsLog.trace(`[LCARdSCard] Disconnected and cleaned up: ${this._getDisplayId()}`);
    }

    /**
     * Update light color CSS variable for "Match Light Colour" feature
     * Exports --lcards-light-color-{cardGuid} variable with entity's current color
     * @protected
     */
    _updateLightColorVariable() {
        if (!this._entity || !this.config.entity) {
            return;
        }

        // Only process light entities
        if (!this.config.entity.startsWith('light.')) {
            return;
        }

        const varName = `--lcards-light-color-${this._cardGuid}`;

        // Check if light is on
        if (this._entity.state !== 'on') {
            // Already cleared: nothing changed (see the note at the end)
            if (this._lightVarsKey === 'off') return;
            this._lightVarsKey = 'off';
            // Light is off, remove variables
            this.style.removeProperty(varName);
            this.style.removeProperty(`--lcards-light-alpha-${this._cardGuid}`);
            this._lightColorValue = null;
            this._lightAlphaValue = null;
            this._onLightColorChanged();
            return;
        }

        // Get color from entity attributes
        let color = null;

        // Try RGB color first
        if (this._entity.attributes.rgb_color) {
            const [r, g, b] = this._entity.attributes.rgb_color;
            color = `rgb(${r}, ${g}, ${b})`;
        }
        // Try HS color
        else if (this._entity.attributes.hs_color) {
            const [h, s] = this._entity.attributes.hs_color;
            // Convert HS to RGB (simplified conversion)
            const rgb = this._hsToRgb(h, s, this._entity.attributes.brightness || 255);
            color = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
        }
        // Try color temp — HA always provides rgb_color even in color_temp mode, but
        // if we reach this branch (older integrations) convert the actual Kelvin value.
        else if (this._entity.attributes.color_temp) {
            const kelvin = this._entity.attributes.color_temp_kelvin
                ?? Math.round(1000000 / this._entity.attributes.color_temp);
            const [r, g, b] = ColorUtils.kelvinToRgb(kelvin);
            color = `rgb(${r}, ${g}, ${b})`;
        }
        // Brightness-only light (no colour capability) — derive a warm white scaled to brightness
        else {
            const b = this._entity.attributes.brightness ?? 255;
            const level = Math.round((b / 255) * 255);
            color = `rgb(${level}, ${Math.round(level * 0.97)}, ${Math.round(level * 0.85)})`;
        }

        // The variables live on the card's own host element (they were on the document
        // root until 2026-12-09: every write there restyled the whole page, 184 ms of
        // style work for a ten-step brightness ramp at a sixth of desktop speed).
        // This runs on every Home Assistant update (any entity in the house). When the
        // colour and brightness are what the card already holds, stop: no style writes
        // and no _onLightColorChanged(),
        // which made every light button resolve its whole style on every update. A
        // disconnect clears the variables and the key, so a reconnect writes them again.
        // 2026-11-17
        const brightnessForKey = this._entity.attributes.brightness ?? 255;
        const key = `${color}|${(brightnessForKey / 255).toFixed(3)}`;
        if (key === this._lightVarsKey) return;
        this._lightVarsKey = key;

        // Set the CSS variable and cache the value on the instance so subclasses
        // can embed the resolved colour directly in generated markup (e.g. slider
        // SVG) without relying on browser CSS-var re-evaluation in SVG attributes.
        if (color) {
            this.style.setProperty(varName, color);
            this._lightColorValue = color;
            lcardsLog.trace(`[LCARdSCard] Set light color variable ${varName} = ${color}`);
        }

        // Export brightness as a 0.0–1.0 alpha scalar for 'match-brightness' token support
        const alphaVarName = `--lcards-light-alpha-${this._cardGuid}`;
        const brightness = this._entity.attributes.brightness ?? 255;
        const alpha = (brightness / 255).toFixed(3);
        this.style.setProperty(alphaVarName, alpha);
        this._lightAlphaValue = parseFloat(alpha);
        lcardsLog.trace(`[LCARdSCard] Set light alpha variable ${alphaVarName} = ${alpha}`);

        // Notify subclasses that the light colour may have changed so they can
        // bust any render caches that embedded the old resolved value.
        this._onLightColorChanged();
    }

    /**
     * Hook called whenever _updateLightColorVariable() changes (or clears) the
     * per-card CSS variable for a light entity's current colour.
     *
     * Override in subclasses that cache resolved colours (e.g. slider memoization)
     * to invalidate those caches so the next render picks up the new value.
     *
     * @protected
     */
    _onLightColorChanged() {
        // Default no-op — subclasses override as needed.
    }

    /**
     * Cleanup light color CSS variable
     * @protected
     */
    _cleanupLightColorVariable() {
        if (this._cardGuid) {
            const varName = `--lcards-light-color-${this._cardGuid}`;
            this.style.removeProperty(varName);
            this.style.removeProperty(`--lcards-light-alpha-${this._cardGuid}`);
            this._lightVarsKey = null;
            lcardsLog.trace(`[LCARdSCard] Cleaned up light color variable ${varName}`);
        }
    }

    /**
     * Resolve the 'match-light' special color token to this card's light CSS variable.
     *
     * When a user chooses "Match Light Colour" in the editor the config stores the
     * literal string 'match-light'.  At render time that token must be translated to
     * the per-card CSS variable (`--lcards-light-color-{guid}`) set by
     * `_updateLightColorVariable()`.  All other values are returned unchanged.
     *
     * @param {string|number|null} value - Raw color value (may be 'match-light' or any other string/number)
     * @returns {string|number|null} Resolved CSS variable reference, or the original value
     * @protected
     */
    _resolveMatchLightColor(value) {
        if (typeof value !== 'string') return value;
        if (!value.includes('match-light') && !value.includes('match-brightness')) return value;

        let result = value;

        // Substitute match-brightness with the cached concrete alpha scalar (0.0–1.0).
        // Using a concrete float (not a CSS var) lets ColorUtils.alpha() compute the
        // final rgba() / color-mix() value correctly, and ensures brightness changes
        // are reflected each render without ThemeTokenResolver cache interference.
        if (result.includes('match-brightness')) {
            const alpha = this._lightAlphaValue ?? 1.0;
            result = result.replace(/match-brightness/g, String(alpha));
        }

        // Substitute match-light with the cached concrete color when available.
        // Concrete values allow computed wrappers like alpha() to be fully resolved
        // to a valid CSS color. Fall back to the CSS variable reference so that a
        // plain 'match-light' (no alpha wrapper) still reacts to CSS-var changes
        // even before the first _updateLightColorVariable() call.
        if (result.includes('match-light')) {
            const lightColor = this._lightColorValue;
            if (lightColor) {
                result = result.replace(/match-light/g, lightColor);
            } else {
                // No concrete value yet — use CSS variable reference as fallback
                result = result.replace(/match-light/g, `var(--lcards-light-color-${this._cardGuid})`);
            }
        }

        // If the substitution left a computed expression (e.g. alpha(rgb(…), 0.784)),
        // resolve it now to a valid CSS value via ThemeTokenResolver.
        // Since match-light/brightness are replaced with concrete values, the resulting
        // expression is stable and ThemeTokenResolver caching is safe.
        if (isComputedColor(result)) {
            const resolver = window.lcards?.core?.themeManager?.resolver;
            if (resolver) {
                const resolved = resolver.resolve(result, result);
                if (resolved !== result) {
                    lcardsLog.trace(`[LCARdSCard] _resolveMatchLightColor resolved computed: ${result} -> ${resolved}`);
                    return resolved;
                }
            }
        }

        return result;
    }

    /**
     * Convert HS color to RGB
     * @param {number} h - Hue (0-360)
     * @param {number} s - Saturation (0-100)
     * @param {number} brightness - Brightness (0-255)
     * @returns {Array<number>} [r, g, b]
     * @private
     */
    _hsToRgb(h, s, brightness = 255) {
        return ColorUtils.hsToRgb(h, s, brightness);
    }

    // ============================================================================
    // PROVENANCE API - Public methods for debugging and troubleshooting
    // ============================================================================

    /**
     * Get provenance data for debugging
     *
     * Returns information about where configuration values, styles, and
     * resolved settings originated from (defaults, presets, user overrides,
     * rules, theme tokens, etc.)
     *
     * @param {string|null} [path] - Optional path to specific provenance data
     * @returns {any} Provenance data (full or at path)
     *
     * @example
     * // From browser console:
     * const card = document.querySelector('lcards-button');
     *
     * // Get all provenance
     * card.getProvenance();
     *
     * // Get config provenance
     * card.getProvenance('config');
     *
     * // Get one field's source (field_sources is a flat map keyed by dotted path)
     * card.getProvenance('config.field_sources')['style.color'];
     */
    getProvenance(path = null) {
        if (!this._provenanceTracker) {
            lcardsLog.warn(`[LCARdSCard] Provenance tracker not initialized`);
            return null;
        }
        if (path) return this._provenanceTracker.getProvenance(path);
        // Card-wide context: what affects every value at once
        const themeManager = this._singletons?.themeManager ?? window.lcards?.core?.themeManager;
        return {
            ...this._provenanceTracker.getProvenance(),
            context: {
                card_type: /** @type {any} */ (this.constructor).CARD_TYPE ?? null,
                card_id: this.config?.id ?? null,
                overlay_id: this._overlayId ?? null,
                theme: themeManager?.activeThemeId ?? null,
                alert_mode: themeManager?.getAlertMode?.() ?? null,
                token_overrides: themeManager?.resolver?._overrides?.size ?? 0,
                entity: this.config?.entity ?? null,
                entity_state: this._entity?.state ?? null,
            },
        };
    }

    /**
     * Follow this card's provenance as it changes.
     * @param {Function} callback - Called once per burst of changes
     * @returns {Function} Unsubscribe
     */
    subscribeProvenance(callback) {
        return this._provenanceTracker?.subscribe(callback) ?? (() => {});
    }

    /**
     * Get pretty-printed debug output of provenance information
     *
     * Prints formatted provenance data to console for easy troubleshooting.
     * Shows config merge order, field sources, theme tokens, rule patches,
     * and template processing information.
     *
     * @returns {string} Formatted provenance information
     *
     * @example
     * // From browser console:
     * const card = document.querySelector('lcards-button');
     * console.log(card.debugProvenance());
     *
     * // Output:
     * // 🔍 Provenance for button-abc123
     * //   📦 Config Merge Order
     * //     ['card_defaults', 'theme_defaults', 'preset_lozenge', 'user_config']
     * //   📋 Field Sources (Sample)
     * //     style.color: user_config
     * //     style.borderRadius: preset_lozenge
     */

    /**
     * Get pretty-printed debug output of provenance information
     *
     * Prints formatted provenance data to console for easy troubleshooting.
     * Shows config merge order, field sources, theme tokens, rule patches,
     * and template processing information.
     *
     * @param {boolean} [toConsole=true] - If true, outputs directly to console with collapsible groups
     * @returns {string|undefined} Formatted string if toConsole=false, undefined otherwise
     *
     * @example
     * // From browser console (NEW - outputs directly with collapsible groups):
     * const card = document.querySelector('lcards-button');
     * card.debugProvenance(); // or card.debugProvenance(true)
     *
     * // Legacy string output (for backwards compatibility):
     * console.log(card.debugProvenance(false));
     *
     * // Output to console shows collapsible groups:
     * // 🔍 Provenance for button-abc123
     * //   ▶ 📦 Config Merge Order
     * //   ▶ 📋 Field Sources (45 total)
     * //       ▶ card_defaults (20 fields)
     * //       ▶ preset_dpad (15 fields)
     * //       ▶ user_config (10 fields)
     * //   ▶ 🎨 Theme Tokens (3)
     * //   ▶ ⚙️ Rule Patches (2)
     */
    debugProvenance(toConsole = true) {
        if (!this._provenanceTracker) {
            lcardsLog.warn(`[LCARdSCard] Provenance tracker not initialized`);
            if (toConsole) {
                console.warn('Provenance tracker not initialized');
                return undefined;
            }
            return 'Provenance tracker not initialized';
        }
        return this._provenanceTracker.debugProvenance(toConsole);
    }

    /**
     * Get the source layer for a specific config field
     *
     * Supports deep field paths like 'dpad.segments.default.style.fill'
     *
     * @param {string} fieldPath - Dot-notation field path
     * @returns {string|null} Source layer name or null if not found
     *
     * @example
     * const card = document.querySelector('lcards-button');
     * card.getFieldSource('dpad'); // 'card_defaults'
     * card.getFieldSource('dpad.segments.default'); // 'card_defaults'
     * card.getFieldSource('dpad.segments.default.style.fill'); // 'user_config'
     */
    getFieldSource(fieldPath) {
        if (!this._provenanceTracker) {
            return null;
        }
        return this._provenanceTracker.getFieldSource(fieldPath);
    }

    /**
     * Get all fields from a specific source layer
     *
     * @param {string} layerName - Layer name (e.g., 'card_defaults', 'user_config')
     * @returns {string[]} Array of field paths from that layer
     *
     * @example
     * const card = document.querySelector('lcards-button');
     * card.getFieldsFromLayer('user_config');
     * // Returns: ['dpad.segments.default.style.fill', 'label', ...]
     */
    getFieldsFromLayer(layerName) {
        if (!this._provenanceTracker) {
            return [];
        }
        return this._provenanceTracker.getFieldsFromLayer(layerName);
    }

    /**
     * Check if a field or any of its children were overridden by user
     *
     * @param {string} fieldPrefix - Field path prefix to check
     * @returns {boolean} True if user overrode this field or any children
     *
     * @example
     * const card = document.querySelector('lcards-button');
     * card.hasUserOverride('dpad.segments.default.style');
     * // Returns true if any field under dpad.segments.default.style is from user_config
     */
    hasUserOverride(fieldPrefix) {
        if (!this._provenanceTracker) {
            return false;
        }
        return this._provenanceTracker.hasUserOverride(fieldPrefix);
    }

    /**
     * Get config provenance as a tree structure
     *
     * Reconstructs the flat field sources into a hierarchical tree showing
     * the source layer for each field and its nested children.
     *
     * @returns {Object} Tree structure with __source annotations
     *
     * @example
     * const card = document.querySelector('lcards-button');
     * const tree = card.getConfigTree();
     * console.log(tree);
     * // {
     * //   dpad: {
     * //     __source: 'card_defaults',
     * //     segments: {
     * //       __source: 'card_defaults',
     * //       default: {
     * //         __source: 'card_defaults',
     * //         style: {
     * //           __source: 'preset_dpad',
     * //           fill: {
     * //             __source: 'user_config'
     * //           }
     * //         }
     * //       }
     * //     }
     * //   }
     * // }
     */
    getConfigTree() {
        if (!this._provenanceTracker) {
            return {};
        }
        return this._provenanceTracker.getConfigTree();
    }

    /**
     * Print config tree to console in readable format
     *
     * Shows hierarchical view of config with source layers.
     * Perfect for understanding the complete config merge hierarchy.
     *
     * @param {string} [title] - Optional title for output
     *
     * @example
     * const card = document.querySelector('lcards-button');
     * card.printConfigTree();
     * // Console output:
     * // 📋 Config Provenance Tree
     * //   ▶ dpad [card_defaults]
     * //       ▶ segments [card_defaults]
     * //           ▶ default [card_defaults]
     * //               ▶ style [preset_dpad]
     * //                   fill [user_config]
     * //   label [user_config]
     * //   entity [user_config]
     */
    printConfigTree(title) {
        if (!this._provenanceTracker) {
            console.warn('Provenance tracker not initialized');
            return;
        }
        this._provenanceTracker.printConfigTree(title);
    }

    // ========================================================================
    // Component System: Zone & Segment Methods
    // ========================================================================
    // These methods provide unified zone and segment handling for all cards.
    // Migrated from individual card implementations (slider, button) to base
    // class to eliminate code duplication and provide consistent API.
    //
    // Zones: Empty SVG groups where cards inject runtime content (track, text, etc.)
    // Segments: Pre-defined SVG shapes with IDs that map to styles + actions
    // ========================================================================

    /**
     * Load component and extract zones/segments
     *
     * This is the main entry point for component loading. It:
     * 1. Stores the component SVG
     * 2. Extracts zones (data-zone attributes) for content injection
     * 3. Extracts segment IDs for interactivity setup
     *
     * Subclasses should call this in their initialization to get access
     * to zones and segments without reimplementing the extraction logic.
     *
     * @param {Object} componentDef - Component definition with svg, segments, etc.
     * @returns {Promise<void>}
     * @protected
     *
     * @example
     * async _initialize() {
     *     const componentDef = getComponent(this.config.component);
     *     await this._loadComponent(componentDef);
     *     // Now zones and segments are available via this._zones and this._componentSegments
     * }
     */
    async _loadComponent(componentDef) {
        if (!componentDef) {
            lcardsLog.warn('[LCARdSCard] No component definition provided to _loadComponent');
            return;
        }

        // Initialize zones map if not already present
        if (!this._zones) {
            this._zones = new Map();
        }

        // Store component SVG content
        this._componentSvgContent = componentDef.svg || null;

        // Store component segments for later processing
        this._componentSegments = componentDef.segments || null;

        // Extract zones from SVG if present
        if (this._componentSvgContent) {
            // We need to parse the SVG to extract zones
            // This is done after the SVG is inserted into the DOM
            // For now, just store the SVG and wait for it to be rendered
            lcardsLog.debug('[LCARdSCard] Component loaded, zones will be extracted after render');
        }
    }

    // ============================================================================
    // Zone Management Methods
    // ============================================================================

    /**
     * Extract zones from rendered SVG component
     *
     * Parses data-zone attributes from the component SVG to identify
     * injection points for dynamic content. Zones must have:
     * - data-zone="name" attribute
     * - data-bounds="x,y,width,height" attribute (optional, will use defaults)
     *
     * This should be called after the SVG is rendered into the DOM.
     *
     * @param {Element|null} [svgElement] - Optional SVG element to parse (defaults to this._componentSvg)
     * @protected
     *
     * @example
     * firstUpdated() {
     *     super.firstUpdated();
     *     const svg = this.shadowRoot.querySelector('.component-svg');
     *     this._extractZones(svg);
     * }
     */
    _extractZones(svgElement = null) {
        const svg = svgElement || this._componentSvg;

        if (!svg) {
            if (this._zones) {
                this._zones.clear();
            }
            return;
        }

        if (!this._zones) {
            this._zones = new Map();
        } else {
            this._zones.clear();
        }

        const zoneElements = svg.querySelectorAll('[data-zone]');

        zoneElements.forEach(el => {
            const zoneName = el.getAttribute('data-zone');
            const boundsStr = el.getAttribute('data-bounds');

            if (!boundsStr) {
                lcardsLog.warn(`[LCARdSCard] Zone "${zoneName}" missing data-bounds attribute`);
                // Use sensible defaults for zones without explicit bounds
                const defaultBounds = { x: 0, y: 0, width: 100, height: 20 };
                this._zones.set(zoneName, {
                    element: el,
                    bounds: defaultBounds
                });
                return;
            }

            // Parse bounds: "x,y,width,height"
            const [x, y, width, height] = boundsStr.split(',').map(v => parseFloat(v.trim()));

            this._zones.set(zoneName, {
                element: el,
                bounds: { x, y, width, height }
            });

            lcardsLog.trace(`[LCARdSCard] Zone "${zoneName}" extracted with bounds:`, { x, y, width, height });
        });

        lcardsLog.debug(`[LCARdSCard] Extracted ${this._zones.size} zones from component SVG`);
    }

    /**
     * Get zone by name
     *
     * Returns zone metadata including the DOM element and bounding box.
     *
     * @param {string} zoneName - Name of the zone (e.g., 'track', 'text')
     * @returns {Object|undefined} Zone object with element and bounds, or undefined
     * @protected
     *
     * @example
     * const trackZone = this._getZone('track');
     * if (trackZone) {
     *     console.log('Track zone bounds:', trackZone.bounds);
     * }
     */
    _getZone(zoneName) {
        return this._zones?.get(zoneName);
    }

    /**
     * Inject content into a zone
     *
     * Clears the zone's existing content and injects new SVG markup.
     * The content should be valid SVG elements (paths, rects, groups, etc.).
     *
     * @param {string} zoneName - Name of the zone to inject into
     * @param {string} content - SVG markup to inject
     * @protected
     *
     * @example
     * const trackContent = `<rect x="0" y="0" width="100" height="20" fill="blue"/>`;
     * this._injectIntoZone('track', trackContent);
     */
    _injectIntoZone(zoneName, content) {
        const zone = this._getZone(zoneName);
        if (!zone) {
            lcardsLog.warn(`[LCARdSCard] Cannot inject into unknown zone: ${zoneName}`);
            return;
        }

        // Clear existing content
        zone.element.innerHTML = '';

        // Inject new content
        if (content) {
            // trusted-markup: markup generated by the card (callers pass generated zone content)
            zone.element.innerHTML = content;
            lcardsLog.trace(`[LCARdSCard] Injected content into zone "${zoneName}"`);
        }
    }

    // ============================================================================
    // Programmatic Zone API (geometry-based, no DOM attributes required)
    // ============================================================================

    /**
     * Abstract interface: calculate named zones for this card's geometry.
     *
     * Subclasses override this to populate this._zones with { bounds: {x,y,width,height} }
     * entries for each layout region that text fields (or other content) can be routed to.
     * The base implementation is a no-op; cards without zones simply leave _zones empty.
     *
     * Called automatically by _rebuildZones() before _mergeUserZones().
     *
     * @param {number} width  - Card/SVG pixel width
     * @param {number} height - Card/SVG pixel height
     * @protected
     */
    _calculateZones(width, height) { // eslint-disable-line no-unused-vars
        // No-op in base class — subclasses override.
    }

    /**
     * Merge user-defined zones from config.zones into this._zones.
     *
     * Runs after _calculateZones() so user entries supplement (or override) the
     * card's calculated geometry.  Each entry must supply { x, y, width, height }.
     *
     * @protected
     */
    /**
     * Merge user-defined zones from config.zones into _zones.
     *
     * Each zone definition supports either absolute pixel values or percent
     * values (resolved against the card's rendered pixel dimensions at
     * rebuild time).  Per-axis mixing is allowed — e.g. x:10 with
     * height_percent:100 is valid.
     *
     * Supported keys (per zone):
     *   x / x_percent, y / y_percent, width / width_percent, height / height_percent
     *
     * px takes precedence over percent when both are present on the same axis.
     *
     * @param {number} cardW - Card pixel width  (used to resolve *_percent values)
     * @param {number} cardH - Card pixel height (used to resolve *_percent values)
     * @protected
     */
    _mergeUserZones(cardW, cardH) {
        const userZones = this.config?.zones;
        if (!userZones || typeof userZones !== 'object') return;

        for (const [name, def] of Object.entries(userZones)) {
            if (!def || typeof def !== 'object') {
                lcardsLog.warn(`[LCARdSCard] Skipping invalid user zone '${name}' — not an object`, def);
                continue;
            }

            // Resolve each axis: px takes precedence, then percent × card dimension.
            const resolve = (px, pct, total) => {
                if (typeof px === 'number')  return px;
                if (typeof pct === 'number') return pct / 100 * total;
                return null;
            };

            const x = resolve(def.x, def.x_percent, cardW);
            const y = resolve(def.y, def.y_percent, cardH);
            const w = resolve(def.width, def.width_percent, cardW);
            const h = resolve(def.height, def.height_percent, cardH);

            if (x != null && y != null && w != null && h != null) {
                this._zones.set(name, { bounds: { x, y, width: w, height: h } });
                lcardsLog.trace(`[LCARdSCard] Merged user-defined zone '${name}'`, { x, y, width: w, height: h });
            } else {
                lcardsLog.warn(
                    `[LCARdSCard] Skipping user zone '${name}' — each axis needs x/x_percent, y/y_percent, width/width_percent, height/height_percent`,
                    def
                );
            }
        }
    }

    /**
     * Rebuild the complete zone map for the given card dimensions.
     *
     * Clears the existing zones, calls _calculateZones() (subclass geometry),
     * then _mergeUserZones() (config.zones overrides).  Cards should call this
     * once per render before any zone-dependent operations.
     *
     * @param {number} width  - Card/SVG pixel width
     * @param {number} height - Card/SVG pixel height
     * @protected
     */
    _rebuildZones(width, height) {
        this._zones.clear();
        this._calculateZones(width, height);
        this._mergeUserZones(width, height);
        lcardsLog.trace(`[LCARdSCard] Zones rebuilt (${this._zones.size} total):`, [...this._zones.keys()]);
    }

    /**
     * Generate an SVG string fragment that overlays each zone with a labelled,
     * colour-coded semi-transparent rectangle.  Useful during layout design to
     * visualise exactly where zones are placed.
     *
     * Only produces markup when `config.debug_zones` is `true` AND `this._zones`
     * has been populated (i.e. `_rebuildZones` has been called this render cycle).
     *
     * Embed the returned string as the last child inside an `<svg>` element so it
     * renders on top of all other content.
     *
     * @returns {string} SVG `<g id="lcards-zone-debug" …>` fragment, or `''`
     * @protected
     */
    _generateZoneDebugMarkup() {
        if (!this.config?.debug_zones || this._zones.size === 0) return '';
        const COLORS = ['#e8a838', '#4ecdc4', '#c45fce', '#52be80', '#5b9bd5', '#e06c75', '#f7c948'];
        // Only rectangles: a component can carry layout data as a zone (the ring
        // slider's `_ring` holds centre and radii), which has no x/y/width/height.
        const isRect = (b) => ['x', 'y', 'width', 'height'].every(k => Number.isFinite(b?.[k]));
        const zones = [...this._zones].filter(([, z]) => isRect(z.bounds));
        if (zones.length === 0) return '';

        // First pass: derive the overall coordinate extent so font sizing scales
        // correctly regardless of whether zones are in pixel-space (e.g. 0–400)
        // or viewBox-space (e.g. 0–80 for the dpad component).
        // Using a fixed 9–13 px clamp is correct for pixel space but proportionally
        // enormous when rendered inside a small viewBox (9 units out of 80 ≈ 11%).
        let maxExtent = 0;
        for (const [, zoneData] of zones) {
            const { x, y, width, height } = zoneData.bounds;
            maxExtent = Math.max(maxExtent, x + width, y + height);
        }
        // Font size bounds as a fraction of the overall coordinate space.
        // 0.025 × extent  →  floor (keeps tiny zones legible)
        // 0.050 × extent  →  ceiling (prevents labels dwarfing large zones)
        const minFontSize = maxExtent * 0.018;
        const maxFontSize = maxExtent * 0.035;
        // Stroke and text-stroke scale the same way, kept deliberately thin.
        const strokeWidth     = Math.max(maxExtent * 0.005, Math.min(maxExtent * 0.013, maxExtent * 0.008));
        const textStrokeWidth = strokeWidth * 1.2;

        let inner = '';
        let ci = 0;
        for (const [name, zoneData] of zones) {
            const { x, y, width, height } = zoneData.bounds;
            const color = COLORS[ci++ % COLORS.length];
            // Zone-size heuristic: 16% of the shorter axis, clamped to extent-derived bounds.
            const zoneSizeBased = Math.min(width, height) * 0.16;
            const fontSize = Math.max(minFontSize, Math.min(maxFontSize, zoneSizeBased));
            // dash/gap lengths also scale with extent so they look consistent
            const dash = maxExtent * 0.025;
            const gap  = maxExtent * 0.03;
            // A zone can be momentarily negative while the card is smaller than its bars
            // (first layout pass); an SVG rect may not have a negative size.
            inner += `<rect x="${x}" y="${y}" width="${Math.max(0, width)}" height="${Math.max(0, height)}" fill="${color}" fill-opacity="0.12" stroke="${color}" stroke-width="${strokeWidth}" stroke-dasharray="${dash} ${gap}"/>`;
            inner += `<text x="${x + width / 2}" y="${y + height / 2}" text-anchor="middle" dominant-baseline="central" fill="${color}" font-size="${fontSize}" font-weight="bold" font-family="monospace" paint-order="stroke" stroke="#000" stroke-width="${textStrokeWidth}" stroke-linejoin="round">${name}</text>`;
        }
        return `<g id="lcards-zone-debug" pointer-events="none">${inner}</g>`;
    }

    /**
     * DOM-mutation counterpart of `_generateZoneDebugMarkup` — appends (or
     * replaces) the `#lcards-zone-debug` group directly on an SVG element.
     *
     * Use this variant when the render pipeline already has a live DOM
     * `SVGElement` (e.g. slider, elbow after parsing).
     *
     * @param {Element} svgElement — the root `<svg>` element to annotate
     * @protected
     */
    _injectZoneDebugOverlay(svgElement) {
        // Always remove stale overlay first (idempotent)
        svgElement.querySelector('#lcards-zone-debug')?.remove();
        if (!this.config?.debug_zones || this._zones.size === 0) return;
        const markup = this._generateZoneDebugMarkup();
        if (!markup) return;
        const parser = new DOMParser();
        const doc = parser.parseFromString(
            `<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`, 'image/svg+xml'
        );
        const g = doc.documentElement.firstElementChild;
        if (g) svgElement.appendChild(g.cloneNode(true));
    }

    /**
     * Extract segment IDs from SVG content
     *
     * Auto-discovers all elements with ID attributes in the SVG.
     * These IDs map to segment configurations for styling and interactivity.
     *
     * @param {string} svgContent - SVG markup to parse
     * @returns {Array<string>} Array of discovered segment IDs
     * @protected
     *
     * @example
     * const ids = this._extractSegmentIds(svgContent);
     * // Returns: ['up', 'down', 'left', 'right', 'center']
     */
    _extractSegmentIds(svgContent) {
        if (!svgContent) return [];

        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(svgContent, 'image/svg+xml');

            // Check for parse errors
            const parseError = doc.querySelector('parsererror');
            if (parseError) {
                lcardsLog.warn('[LCARdSCard] SVG parse error during ID extraction:', parseError.textContent);
                return [];
            }

            // Find all elements with ID attributes
            const elementsWithIds = doc.querySelectorAll('[id]');
            const segmentIds = Array.from(elementsWithIds).map(el => el.id);

            lcardsLog.debug(`[LCARdSCard] Discovered ${segmentIds.length} segment IDs from SVG:`, segmentIds);

            return segmentIds;
        } catch (error) {
            lcardsLog.error('[LCARdSCard] Failed to extract segment IDs from SVG:', error);
            return [];
        }
    }

    /**
     * Process segment configuration
     *
     * Converts object-based segment config (from component definition or user config)
     * to internal array format used for rendering and interactivity.
     *
     * Merges default segment config with per-segment overrides and validates
     * that configured segments exist in the SVG.
     *
     * @param {Object} segmentsObject - Segment configuration (keyed by ID)
     * @param {Array<string>} availableIds - Segment IDs discovered from SVG
     * @returns {Array<Object>} Processed segment configuration array
     * @protected
     *
     * @example
     * const segments = this._processSegmentConfig(
     *     { up: { style: { fill: 'red' } }, down: { style: { fill: 'blue' } } },
     *     ['up', 'down', 'left', 'right']
     * );
     * // Returns array with merged default + per-segment config
     */
    _processSegmentConfig(segmentsObject, availableIds) {
        if (!segmentsObject) return [];

        const defaultConfig = segmentsObject.default || {};
        const segmentsArray = [];

        // Get all segment IDs to process (discovered + user-defined)
        const userSegmentIds = Object.keys(segmentsObject).filter(id => id !== 'default');
        const allSegmentIds = new Set([...availableIds, ...userSegmentIds]);

        // Convert availableIds to Set for O(1) lookup performance
        const availableIdsSet = new Set(availableIds);

        // Validate user-defined segments exist in SVG
        userSegmentIds.forEach(id => {
            if (!availableIdsSet.has(id)) {
                lcardsLog.warn(`[LCARdSCard] Segment "${id}" configured but not found in SVG (no matching id attribute)`);
            }
        });

        // Convert each segment to array item
        allSegmentIds.forEach(id => {
            const userConfig = segmentsObject[id] || {};

            // Skip if no user config and no default (nothing to do)
            if (this._shouldSkipSegment(userConfig, defaultConfig)) {
                return;
            }

            // Merge default + user config
            const mergedConfig = deepMerge(defaultConfig, userConfig);

            // Auto-generate selector if not provided
            const selector = userConfig.selector || `#${id}`;

            segmentsArray.push({
                id,
                selector,
                ...mergedConfig
            });
        });

        lcardsLog.debug(`[LCARdSCard] Processed ${segmentsArray.length} segments from ${availableIds.length} discovered IDs`, {
            configured: segmentsArray.map(s => s.id),
            discovered: availableIds
        });

        return segmentsArray;
    }

    /**
     * Check if a segment should be skipped (no config and no defaults)
     *
     * @param {Object} userConfig - User-provided segment configuration
     * @param {Object} defaultConfig - Default configuration
     * @returns {boolean} True if segment should be skipped
     * @protected
     */
    _shouldSkipSegment(userConfig, defaultConfig) {
        const hasUserConfig = userConfig.tap_action ||
                             userConfig.hold_action ||
                             userConfig.double_tap_action ||
                             userConfig.style ||
                             userConfig.animations ||
                             userConfig.entity;

        const hasDefaultConfig = defaultConfig.tap_action ||
                                defaultConfig.hold_action ||
                                defaultConfig.double_tap_action ||
                                defaultConfig.style ||
                                defaultConfig.animations ||
                                defaultConfig.entity;

        return !hasUserConfig && !hasDefaultConfig;
    }

    /**
     * Setup segment interactivity
     *
     * Applies styles and attaches event listeners to segments in the rendered SVG.
     * This handles:
     * - Initial styling based on entity state
     * - Click/hold/double-click action handlers
     * - Hover effects
     * - State-based style updates
     *
     * Should be called after the SVG is rendered and segments are processed.
     * Subclasses may need to override this to customize interaction behavior.
     *
     * @param {Array<Object>} segments - Processed segment configuration array
     * @param {Element} svgContainer - SVG container element
     * @protected
     *
     * @example
     * firstUpdated() {
     *     super.firstUpdated();
     *     const svg = this.shadowRoot.querySelector('.component-svg');
     *     this._setupSegmentInteractivity(this._processedSegments, svg);
     * }
     */
    _setupSegmentInteractivity(segments, svgContainer) {
        if (!segments || segments.length === 0) {
            return;
        }

        if (!svgContainer) {
            lcardsLog.debug('[LCARdSCard] SVG container not yet rendered for segments (will retry on next update)');
            return;
        }

        // Clean up previous segment listeners
        if (this._segmentCleanups && this._segmentCleanups.length > 0) {
            this._segmentCleanups.forEach(cleanup => cleanup());
        }
        this._segmentCleanups = [];

        // Setup each segment
        segments.forEach(segment => {
            // Find target elements using CSS selector
            const elements = svgContainer.querySelectorAll(segment.selector);

            if (elements.length === 0) {
                lcardsLog.warn(`[LCARdSCard] No elements found for segment selector: ${segment.selector}`);
                return;
            }

            lcardsLog.debug(`[LCARdSCard] Setting up segment "${segment.id}" on ${elements.length} elements`);

            elements.forEach(element => {
                // Apply initial style if provided
                if (segment.style) {
                    this._applySegmentStyle(element, segment.style);
                }

                // Attach action handlers if card has action handler system
                if (this._actionHandler && (segment.tap_action || segment.hold_action || segment.double_tap_action)) {
                    const cleanup = this._attachSegmentActions(element, segment);
                    if (cleanup) {
                        this._segmentCleanups?.push(cleanup);
                    }
                }
            });
        });

        lcardsLog.debug(`[LCARdSCard] Segment interactivity setup complete for ${segments.length} segments`);
    }

    /**
     * Apply style to a segment element
     *
     * @param {Element} element - SVG element
     * @param {Object} style - Style properties to apply
     * @param {HTMLElement|SVGElement} element - SVG or HTML segment element
     * @param {Object} style - Style properties to apply
     * @protected
     */
    _applySegmentStyle(element, style) {
        if (!element || !style) return;

        Object.entries(style).forEach(([prop, value]) => {
            // Handle special properties
            if (prop === 'stroke-width') {
                element.setAttribute('stroke-width', value);
            } else {
                // Element base type doesn't declare it but runtime always has it here.
                /** @type {HTMLElement | SVGElement} */ (element).style[prop] = value;
            }
        });
    }

    /**
     * Attach action handlers to a segment element
     *
     * @param {Element} element - SVG element
     * @param {Object} segment - Segment configuration with actions
     * @returns {Function} Cleanup function to remove listeners
     * @protected
     */
    _attachSegmentActions(element, segment) {
        const { tap_action, hold_action, double_tap_action } = segment;
        if (!tap_action && !hold_action && !double_tap_action) return () => {};
        // SVG segment elements: setupActions only attaches listeners, so the cast is safe.
        return this.setupActions(/** @type {HTMLElement} */ (element), { tap_action, hold_action, double_tap_action }, { elementId: segment.id });
    }
}