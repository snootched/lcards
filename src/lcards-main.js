import { lcardsSetGlobalLogLevel, lcardsGetGlobalLogLevel, lcardsLog, lcardsLogBanner} from './utils/lcards-logging.js';
import * as LCARdS from './lcards-vars.js'
import { lcardsCore } from './core/lcards-core.js';
import { isKnownAlertMode } from './core/themes/alertModeTransform.js';
import { injectPalette } from './core/themes/paletteInjector.js';
import { collectSupportInfo, buildSupportReport, copySupportInfo, reportIssue } from './utils/support-info.js';

// Log level. Static imports are hoisted: every module imported in this file
// (including the ones listed below this block) is evaluated before this code runs.
// Their module-level logs (a few debug lines such as "Card module loaded") use the
// level lcards-logging.js starts with: the last level saved in localStorage, else
// 'info'. Everything logged from here on (core init, cards, services) uses the
// level set below.
//
// 1. Integration-configured log level: frontend.py bakes it into the script URL as
//    ?log=<level>; the loader stub (src/lcards.js) reads it from its own URL and
//    leaves it on window.__LCARDS_BOOT__ before it imports this module. Applies the
//    persistent preference set in the Home Assistant "Configure" dialog.
const scriptLogLevel = window.__LCARDS_BOOT__?.log;
if (scriptLogLevel) {
    lcardsSetGlobalLogLevel(scriptLogLevel);
}

// 2. Page URL override — ?lcards_log_level= takes higher priority than the integration
//    setting, letting developers switch verbosity per session without touching HA config.
const urlLogLevel = new URLSearchParams(window.location.search).get('lcards_log_level');
if (urlLogLevel) {
    lcardsSetGlobalLogLevel(urlLogLevel);
}

// Display banner after log level is set
lcardsLogBanner();

// The rest of the imports (hoisted like the ones above, so evaluated before the
// log level code; see the note at the top of this block)
import * as anime from 'animejs';
import { registerEffectAdapter } from './core/packs/backgrounds/effect-adapter.js';
import { loadSVGToCache, getSVGFromCache } from './utils/lcards-fileutils.js';

import * as animHelpers from './utils/lcards-anim-helpers.js';
import { listAnimationPresets, getAnimationPreset } from './core/animation/presets.js';
import * as svgHelpers from './utils/lcards-svg-helpers.js';
import * as anchorHelpers from './utils/lcards-anchor-helpers.js';

// MSD system import
import './msd/index.js';

// LCARdS strategy imports
import { LCARdSShellDashboardStrategy, LCARdSShellStrategyEditor, LCARdSShellPicardDashboardStrategy, registerLcarsSections } from './strategies/index.js';

// LCARdS view imports
import { LCARdSLayoutView } from './views/index.js';
// Side-effect: adds `custom:lcards-layout-view` to HA's View-type dropdown (defensive monkey-patch).
import './patches/hui-view-editor-patch.js';

// LCARdS card imports
import { LCARdSButton } from './cards/lcards-button.js';
import { LCARdSCard } from './base/LCARdSCard.js';
import { LCARdSElbow } from './cards/lcards-elbow.js';
import { LCARdSChart } from './cards/lcards-chart.js';
import { LCARdSSlider } from './cards/lcards-slider.js';
import { LCARdSDataGrid } from './cards/lcards-data-grid.js';
import { LCARdSMSDCard } from './cards/lcards-msd.js';
import { LCARdSAlertOverlay } from './cards/lcards-alert-overlay.js';
import { LCARdSSelectMenu } from './cards/lcards-select-menu.js';
import { LCARdSKeypad } from './cards/lcards-keypad.js';
import { LCARdSForecast } from './cards/lcards-forecast.js';
import { LCARdSSky } from './cards/lcards-sky.js';
import { LCARdSLayoutCard } from './cards/lcards-layout-card.js';
import { LCARdSAstrometricsCard } from './cards/lcards-astrometrics-card.js';
// Config panel: a small shell; the panel itself loads when it is opened.
import './panels/lcards-config-panel-shell.js';
import { docsUrl, DOCS } from './utils/docs-url.js';
import { createConnectionOverlayConsoleApi } from './core/services/connection-overlay-console.js';
import { loadThreeRuntime } from './core/packs/backgrounds/webgl/ThreeSceneEffect.js';
import { liveTemplateStats } from './core/templates/live-templates.js';
import { oneShotRenderCount } from './core/templates/HATemplateEvaluator.js';
import { isChunkLoadError, showUpdateNotice } from './utils/update-notice.js';


// Ensure global namespace
window.lcards = window.lcards || {};

// Inject --lcards-* palette vars synchronously at module evaluation time.
// This must happen before initializeCustomCard() (which is async) so that
// any HA theme variables that reference var(--lcards-*) can resolve correctly
// in the main document even before the WebSocket connection is established.
// Note: iframes (e.g. HACS) have their own document and require the vars to
// be defined in the HA theme YAML to receive them.
injectPalette();

// Version is available immediately at module load (before async init)
window.lcards.version = LCARdS.LCARdS_VERSION;

// A lazy chunk nothing caught failed to load: LCARdS was most likely updated while
// this page stayed open (its old chunk files are gone). Ask for a refresh.
window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadError(event.reason)) showUpdateNotice();
});

/**
 * window.lcards.info()
 * Synchronous snapshot of the LCARdS runtime — versions, integration, theme,
 * UIX/card-mod — for a quick look in the browser console.
 *
 * For a bug report use the full, checked support info instead:
 *   await window.lcards.support.copy()     // copy markdown to the clipboard
 *   await window.lcards.support.openIssue() // copy + open the prefilled GitHub form
 * (or Config panel → Welcome → Support & system info).
 *
 * Usage (browser console): window.lcards.info()
 */
window.lcards.info = function () {
    const core = window.lcards.core;
    const hass = core?._currentHass;
    const integration = core?.integrationService;
    const w = /** @type {any} */ (window);
    const info = {
        version:        LCARdS.LCARdS_VERSION,
        backendVersion: integration?.version ?? null,
        integration:    !!integration?.available,
        buildDate:      __LCARDS_BUILD_DATE__,
        homepage:       LCARdS.project_url,
        haVersion:      hass?.config?.version ?? null,
        haTheme:        hass?.selectedTheme?.theme || hass?.themes?.theme || null,
        uix:            !!customElements.get('uix-node') || !!hass?.config?.components?.includes('uix'),
        cardMod:        !!customElements.get('card-mod') || !!w.card_mod_patch_state,
        logLevel:       lcardsGetGlobalLogLevel(),
        preview:        integration?.options?.enable_previews ?? false,
        cards:          (w.customCards ?? []).map(c => c.type).filter(t => typeof t === 'string' && t.startsWith('lcards-')),
        core: {
            initialized: !!core?._coreInitialized,
            alertMode:   core?.themeManager?.getAlertMode?.() ?? null,
            theme:       core?.themeManager?.getActiveTheme?.()?.id ?? null,
            dataSources: core?.dataSourceManager?.sources?.size ?? null,
        },
    };
    // Pretty-print to console and also return for programmatic use
    console.group('%c LCARdS Info ', 'background:#1b4f8a;color:#7eb6e8;font-weight:bold;padding:2px 6px;border-radius:4px;');
    console.log('Version  :', info.version, info.backendVersion && info.backendVersion !== info.version
        ? `⚠ integration is ${info.backendVersion}; hard-refresh the browser` : `(integration ${info.integration ? info.backendVersion : 'not responding'})`);
    console.log('Build    :', info.buildDate);
    console.log('HA       :', info.haVersion, '| theme:', info.haTheme);
    console.log('Styling  :', `UIX ${info.uix ? 'installed' : 'not installed'}`, info.cardMod ? '| ⚠ card-mod present (remove it; HA-LCARS uses UIX)' : '');
    console.log('Log level:', info.logLevel);
    console.log('Preview  :', info.preview, info.preview === false ? '(call await window.lcards.refreshOptions() if you just changed this)' : '');
    console.log('Cards    :', info.cards.join(', '));
    console.log('Core     :', info.core);
    console.log('Bug report? Run: await window.lcards.support.copy(), or open Config panel → Welcome → Support & system info');
    console.groupEnd();
    return info;
};

/**
 * window.lcards.support — full support info for bug reports.
 *   collect({includeConfig})  → snapshot object
 *   report({includeConfig})   → {info, checks, markdown, compactMarkdown}
 *   copy({includeConfig})     → copies markdown to the clipboard
 *   openIssue({includeConfig})→ copies + opens the prefilled GitHub bug form
 * includeConfig adds data-source names/entity IDs (off by default).
 */
window.lcards.support = {
    collect:   (opts) => collectSupportInfo(opts),
    report:    (opts) => buildSupportReport(opts),
    copy:      (opts) => copySupportInfo(opts),
    openIssue: (opts) => reportIssue(opts),
};

/**
 * window.lcards.refreshOptions()
 * Re-fetches integration options from the backend (lcards/info) and updates
 * the cached options object used by _isPreviewEnabled() and other checks.
 * Useful after saving integration settings without doing a full page reload.
 *
 * Usage (browser console): await window.lcards.refreshOptions()
 */
window.lcards.refreshOptions = () =>
    window.lcards?.core?.integrationService?.refreshOptions?.()
    ?? Promise.resolve();

/**
 * The connected LCARdS card rendered from this config (the card editor's
 * preview while editing). Used by the editor's Provenance tab.
 * @param {Object} config
 */
window.lcards.findCardByConfig = (config) => LCARdSCard.findByConfig(config);


async function initializeCustomCard() {

    // Call log banner function immediately when the script loads
    //window.lcards.lcardsLog = lcardsLog; // Expose the logging function globally

    // Debug namespace (log level lives at window.lcards.setGlobalLogLevel / getGlobalLogLevel)
    window.lcards.debug = window.lcards.debug || {};

    // anime.js can animate background effect parameters (target: background)
    registerEffectAdapter();

    // Animation namespace organization
    window.lcards.anim = {
        version: anime.version,        // the bundled anime.js version ('5.0.1'), export of anime.js 5
        animejs: anime,                // full animejs module
        anime: anime.animate,          // shortcut for anime.animate
        stagger: anime.stagger,        // stagger function for animations
        spring: anime.spring,          // spring easing generator (v4 API; createSpring is a deprecated alias of this)
        createScope: anime.createScope, // scope factory for overlay-scoped animations
        utils: anime.utils,            // CENTRAL canonical utils reference
        splitText: anime.splitText,    // native text splitter (v4.1+)
        scrambleText: anime.scrambleText, // text scramble/decode function value (v4.4+); SVG text needs a proxy, see text-presets.js
        animateElement: animHelpers.animateElement,
        waitForElement: animHelpers.waitForElement,
        presets: {},   // Populated entirely by pack loading (legacy presets disabled)
        scopes: new Map(),
        // Named easing curves: anime.eases.inQuad ... outInElastic, plus callable
        // parametric ones (anime.eases.in(power), .outBack(overshoot), .outElastic(a, p)).
        eases: anime.eases,
        // Easing generators are top-level animejs exports, NOT members of anime.eases
        // (anime.eases.linear is the plain linear curve, not the points generator).
        cubicBezier: anime.cubicBezier, // cubicBezier(x1, y1, x2, y2)
        steps: anime.steps,             // steps(count, fromStart)
        linear: anime.linear,           // linear(...points)
        irregular: anime.irregular,     // irregular(steps, randomness, seed): seed since anime.js 5
    };


    // Backward-compatible shortcuts (to be deprecated)
    window.lcards.animejs = window.lcards.anim.animejs;
    window.lcards.anime = window.lcards.anim.anime;
    window.lcards.animateElement = window.lcards.anim.animateElement;
    window.lcards.waitForElement = window.lcards.anim.waitForElement;


    window.lcards.svgHelpers = svgHelpers;
    window.lcards.anchorHelpers = anchorHelpers;
    window.lcards.findSvgAnchors = anchorHelpers.findSvgAnchors;
    //window.lcards.getSvgContent = anchorHelpers.getSvgContent;
    //window.lcards.getSvgViewBox = anchorHelpers.getSvgViewBox;
    //window.lcards.getSvgAspectRatio = anchorHelpers.getSvgAspectRatio;


    // The one font loader (AssetManager.loadFont: keys, stacks, stylesheet URLs; ?v=).
    // The asset manager exists once the core has started, which begins at module load.
    window.lcards.loadFont = async (/** @type {string} */ input) => {
        if (!lcardsCore.assetManager) await lcardsCore._coreInitPromise?.catch(() => undefined);
        return lcardsCore.assetManager?.loadFont(input);
    };
    window.lcards.loadUserSVG = async function(key, url) {
        return await loadSVGToCache(key, url);
    };
    window.lcards.getSVGFromCache = getSVGFromCache;

    // === CORE INFRASTRUCTURE (NEW) ===
    // Attach the LCARdSCore singleton (imported statically)
    window.lcards.core = lcardsCore;

    // Expose managers for ButtonRenderer compatibility
    window.lcards.theme = lcardsCore.getThemeManager();
    window.lcards.styleResolver = lcardsCore.getStylePresetManager();

    // debug.core / .singleton / .singletons come from CoreDebugAPI, attached
    // during lcardsCore.initialize() (src/core/lcards-core.js)

    // three.js background tier: the shared WebGL context (loads the chunk if needed)
    window.lcards.debug.webgl = {
        stats: async () => (await loadThreeRuntime()).stats(),
        /** Simulate the browser taking the context away (fallback testing; WebGL is retried after 1 s) */
        loseContext: async () => (await loadThreeRuntime())._canvas()?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(),
        /**
         * How renders reach the cards, for A/B tests on a device: 'bitmap'
         * (OffscreenCanvas + ImageBitmap, the default) or 'blit' (a DOM canvas);
         * null goes back to the default. Kept in localStorage, applied on the next
         * page load.
         * @param {'bitmap' | 'blit' | null} mode
         */
        setMode: (mode) => {
            try {
                if (mode === 'bitmap' || mode === 'blit') localStorage.setItem('lcards.webglMode', mode);
                else localStorage.removeItem('lcards.webglMode');
            } catch { /* storage blocked */ }
            return `${mode ?? 'default'} from the next page load`;
        },
        /**
         * Background frame cost on this page: every card's update+draw time per
         * frame since the last reset (pass true to reset after reading).
         * @param {boolean} [reset]
         */
        frameStats: (reset = false) => {
            /** @type {any[]} */
            const renderers = [];
            const walk = (/** @type {Document | ShadowRoot} */ root) => root.querySelectorAll('*').forEach((el) => {
                const r = /** @type {any} */ (el)._backgroundRenderer?.renderer;
                if (r?.frameStats) renderers.push(r);
                if (el.shadowRoot) walk(el.shadowRoot);
            });
            walk(document);
            const cards = renderers.map((r) => ({ ...r.frameStats, types: r.effects.map((/** @type {any} */ e) => e.constructor.name).join('+') }));
            const frames = cards.reduce((s, c) => s + c.frames, 0);
            const work = cards.reduce((s, c) => s + c.workMs, 0);
            if (reset) renderers.forEach((r) => { r.frameStats = { frames: 0, workMs: 0, maxMs: 0 }; });
            return {
                cards: cards.length,
                meanMsPerCardFrame: frames ? +(work / frames).toFixed(2) : 0,
                maxMs: +Math.max(0, ...cards.map((c) => c.maxMs)).toFixed(1),
                perCard: cards.map((c) => ({ types: c.types, frames: c.frames, meanMs: c.frames ? +(c.workMs / c.frames).toFixed(2) : 0, maxMs: +c.maxMs.toFixed(1) }))
            };
        }
    };

    // Jinja2 templates: what is kept subscribed on this page's connection
    // (live-templates.js), and how many renders were one-shot
    window.lcards.debug.templates = {
        stats: () => ({
            ...liveTemplateStats(/** @type {any} */ (lcardsCore)._currentHass?.connection),
            oneShotRenders: oneShotRenderCount(),
        }),
    };

    // Borg intro: the last runs (frames on the worker's rAF, its timers and the page), to paste into an issue
    window.lcards.debug.borg = {
        report: async () => (await import('./core/screen-effects/effects/BorgAssimilationEffect.js')).borgReport(),
    };

    // === PERFORMANCE MONITOR DEBUG SHORTCUT ===
    window.lcards.debug.perf = {
      fps() {
        return window.lcards.core.performanceMonitor?.getFPS() ?? null;
      },
      status() {
        const m = window.lcards.core.performanceMonitor;
        if (!m) return { available: false };
        const settled = m._startTime ? (performance.now() - m._startTime) >= m._settleMs : false;
        return {
          fps: m.currentFPS,
          isMonitoring: m.isMonitoring,
          settled,
          settleMs: m._settleMs,
          consecutiveLow: m._consecutiveLow,
          lowRequiredCount: m._lowRequiredCount,
          thresholds: { ...m.thresholds }
        };
      },
      get thresholds() {
        return window.lcards.core.performanceMonitor?.thresholds ?? null;
      }
    };

    // === THEME DEBUG SHORTCUT ===
    // window.lcards.debug.theme.current()         → active theme object
    // window.lcards.debug.theme.alertMode()       → current alert mode name
    // window.lcards.debug.theme.list()            → all registered theme IDs
    // window.lcards.debug.theme.token('path')     → resolve a token path
    // window.lcards.debug.theme.info()            → full ThemeManager debug snapshot
    window.lcards.debug.theme = {
      current:   () => window.lcards.core.themeManager?.getActiveTheme() ?? null,
      alertMode: () => window.lcards.core.themeManager?.getAlertMode() ?? null,
      list:      () => window.lcards.core.themeManager?.listThemes() ?? [],
      token:     (path, fallback) => window.lcards.core.themeManager?.getToken(path, fallback) ?? null,
      info:      () => window.lcards.core.themeManager?.getDebugInfo() ?? null,
    };

    lcardsLog.debug('[lcards.js] LCARdSCore singleton attached to window.lcards.core');

    // === SINGLETON INITIALIZATION ===
    // Initialize core singletons immediately without HASS
    // They will update their HASS reference when first card loads
    try {
        // Create a minimal HASS stub for initial singleton setup
        const stubHass = {
            states: {},
            services: {},
            config: {},
            user: { name: 'Loading...', is_admin: false },
            connected: false
        };

        await lcardsCore.initialize(stubHass);
        lcardsLog.debug('[lcards.js] Core singletons initialized on module load');

        // NOW merge MSD presets after pack loading (so cascade-color and others are registered)
        const msdPresetNames = listAnimationPresets();
        msdPresetNames.forEach(name => {
            window.lcards.anim.presets[name] = getAnimationPreset(name);
        });
        lcardsLog.debug(`[LCARdS] Loaded ${msdPresetNames.length} MSD animation presets after pack loading:`, msdPresetNames);
        lcardsLog.debug(`[LCARdS] Total presets now available:`, Object.keys(window.lcards.anim.presets));

        // Expose ThemeManager at expected location for MSD renderers
        window.lcards.theme = lcardsCore.getThemeManager();
        lcardsLog.debug('[lcards.js] ✅ ThemeManager exposed at window.lcards.theme for MSD compatibility');

        // Builtin SVGs are now registered via builtin_msd_backgrounds pack
        // (automatically loaded by PackManager during core initialization)

    } catch (error) {
        lcardsLog.warn('[lcards.js] ⚠️ Core singleton initialization deferred (will init on first card):', error);
        // This is okay - singletons will initialize when first card loads with real HASS
    }
}


// Initialize the custom card and register elements only after setup is complete
initializeCustomCard()
    .then(() => {
        // Register cards (registered here to ensure singletons are ready)
        if (!customElements.get('lcards-button')) customElements.define('lcards-button', LCARdSButton);
        if (!customElements.get('lcards-elbow')) customElements.define('lcards-elbow', LCARdSElbow);
        if (!customElements.get('lcards-chart')) customElements.define('lcards-chart', LCARdSChart);
        if (!customElements.get('lcards-slider')) customElements.define('lcards-slider', LCARdSSlider);
        if (!customElements.get('lcards-data-grid')) customElements.define('lcards-data-grid', LCARdSDataGrid);
        if (!customElements.get('lcards-msd-card')) customElements.define('lcards-msd-card', LCARdSMSDCard);
        if (!customElements.get('lcards-alert-overlay')) customElements.define('lcards-alert-overlay', LCARdSAlertOverlay);
        if (!customElements.get('lcards-select-menu')) customElements.define('lcards-select-menu', LCARdSSelectMenu);
        if (!customElements.get('lcards-keypad')) customElements.define('lcards-keypad', LCARdSKeypad);
        if (!customElements.get('lcards-forecast')) customElements.define('lcards-forecast', LCARdSForecast);
        if (!customElements.get('lcards-sky')) customElements.define('lcards-sky', LCARdSSky);
        if (!customElements.get('lcards-layout-card')) customElements.define('lcards-layout-card', LCARdSLayoutCard);
        if (!customElements.get('lcards-astrometrics-card')) customElements.define('lcards-astrometrics-card', LCARdSAstrometricsCard);

        lcardsLog.debug('[lcards.js] All custom elements registered after core initialization');

        // Register card schemas (must be after core initialization)
        if (window.lcards?.core?.configManager) {
            // Import and call schema registration functions
            if (LCARdSButton.registerSchema) LCARdSButton.registerSchema();
            if (LCARdSElbow.registerSchema) LCARdSElbow.registerSchema();
            if (LCARdSChart.registerSchema) LCARdSChart.registerSchema();
            if (LCARdSSlider.registerSchema) LCARdSSlider.registerSchema();
            if (LCARdSDataGrid.registerSchema) LCARdSDataGrid.registerSchema();
            if (LCARdSMSDCard.registerSchema) LCARdSMSDCard.registerSchema();
            if (LCARdSAlertOverlay.registerSchema) LCARdSAlertOverlay.registerSchema();
            if (LCARdSSelectMenu.registerSchema) LCARdSSelectMenu.registerSchema();
            if (LCARdSKeypad.registerSchema) LCARdSKeypad.registerSchema();
            if (LCARdSForecast.registerSchema) LCARdSForecast.registerSchema();
            if (LCARdSSky.registerSchema) LCARdSSky.registerSchema();
            if (LCARdSLayoutCard.registerSchema) LCARdSLayoutCard.registerSchema();
            if (LCARdSAstrometricsCard.registerSchema) LCARdSAstrometricsCard.registerSchema();

            lcardsLog.debug('[lcards.js] Card schemas registered (strategies registered at module load)');
        } else {
            lcardsLog.error('[lcards.js] ❌ CoreConfigManager not available for schema registration');
        }
    })
    .catch(error => {
        lcardsLog.error('[initializeCustomCard.then()] Error initializing custom card:', error);
    });


// Register the cards to be available in the GUI editor
window.customCards = window.customCards || [];
const LCARdSCardClasses = [
    {
        type: 'lcards-button',
        name: 'LCARdS Button',
        preview: true,
        description: 'Modern LCARS button with multi-text labels and flexible positioning',
        documentationURL: docsUrl(DOCS.button),
        getEntitySuggestion: (_hass, entityId) => ({
            config: { ...LCARdSButton.getStubConfig(), entity: entityId },
        }),
    },
    {
        type: 'lcards-elbow',
        name: 'LCARdS Elbow',
        preview: true,
        description: 'LCARS button with elbow/corner cap treatment for header and footer styles',
        documentationURL: docsUrl(DOCS.elbow),
    },
    {
        type: 'lcards-chart',
        name: 'LCARdS Chart',
        preview: true,
        description: 'Charts of entity history, statistics and data sources',
        documentationURL: docsUrl(DOCS.chart),
        getEntitySuggestion: (_hass, entityId) => {
            const domain = entityId.split('.')[0];
            if (!['sensor', 'input_number', 'number', 'weather'].includes(domain)) return null;
            return { config: { ...LCARdSChart.getStubConfig(), entity: entityId } };
        },
    },
    {
        type: 'lcards-slider',
        name: 'LCARdS Slider',
        preview: true,
        description: 'Interactive slider/gauge for lights, covers, fans, and sensors with LCARS styling',
        documentationURL: docsUrl(DOCS.slider),
        getEntitySuggestion: (_hass, entityId) => {
            const domain = entityId.split('.')[0];
            if (!['light', 'fan', 'cover', 'input_number', 'number', 'climate', 'media_player', 'humidifier', 'water_heater', 'valve'].includes(domain)) return null;
            return { config: { ...LCARdSSlider.getStubConfig(), entity: entityId } };
        },
    },
    {
        type: 'lcards-data-grid',
        name: 'LCARdS Data Grid',
        preview: true,
        description: 'LCARS cascade text grid with random, template, or datasource data modes',
        documentationURL: docsUrl(DOCS.dataGrid),
    },
    {
        type: 'lcards-msd-card',
        name: 'LCARdS MSD',
        preview: true,
        description: 'LCARdS Master Systems Display (MSD) card',
        documentationURL: docsUrl(DOCS.msd),
    },
    {
        type: 'lcards-select-menu',
        name: 'LCARdS Select Menu',
        preview: true,
        description: 'Renders an input_select entity as a grid of LCARS-styled option buttons',
        documentationURL: docsUrl(DOCS.selectMenu),
        getEntitySuggestion: (_hass, entityId) => {
            const domain = entityId.split('.')[0];
            if (domain !== 'input_select' && domain !== 'select') return null;
            return { config: { ...LCARdSSelectMenu.getStubConfig(), entity: entityId } };
        },
    },
    {
        type: 'lcards-keypad',
        name: 'LCARdS Keypad',
        preview: true,
        description: 'A keypad that types a code or number and sends it once: to an alarm panel, a lock, a text or number entity, or an action',
        documentationURL: docsUrl(DOCS.keypad),
        getEntitySuggestion: (_hass, entityId) => {
            const domain = entityId.split('.')[0];
            if (domain !== 'alarm_control_panel' && domain !== 'lock') return null;
            return { config: { ...LCARdSKeypad.getStubConfig(), entity: entityId } };
        },
    },
    {
        type: 'lcards-forecast',
        name: 'LCARdS Forecast',
        preview: true,
        description: 'The days ahead, a column each: sky, high and low, rain, and the readings you pick',
        documentationURL: docsUrl(DOCS.forecast),
        getEntitySuggestion: (_hass, entityId) => (entityId.startsWith('weather.') ? { config: { ...LCARdSForecast.getStubConfig(), entity: entityId } } : null),
    },
    {
        type: 'lcards-sky',
        name: 'LCARdS Sky',
        preview: true,
        description: 'A day of the sky: the way of the sun and the moon, cloud and UV by the hour, daylight, and when it is dark and clear',
        documentationURL: docsUrl(DOCS.sky),
        getEntitySuggestion: (_hass, entityId) => (entityId.startsWith('weather.') ? { config: { ...LCARdSSky.getStubConfig(), entity: entityId } } : null),
    },
    {
        type: 'lcards-alert-overlay',
        name: 'LCARdS Alert Overlay',
        preview: true,
        description: 'Full-screen alert overlay that reacts to lcards_alert_mode with backdrop and content card',
        documentationURL: docsUrl(DOCS.alertOverlay),
    },
    {
        type: 'lcards-layout-card',
        name: 'LCARdS Layout Card',
        preview: true,
        description: 'CSS Grid container card with a visual editor. Build sub-grids and place cards into named areas',
        documentationURL: docsUrl(DOCS.layoutCard),
    },
    {
        type: 'lcards-astrometrics-card',
        name: 'LCARdS Astrometrics',
        preview: true,
        description: '3D astrometrics scene: sector maps, galaxy discs, sky domes with the sun and moon, labelled points to fly to',
        documentationURL: docsUrl(DOCS.astrometrics),
    }
];

// Guard against double-registration when the bundle is evaluated more than once
// (e.g. both add_extra_js_url AND a lingering hacsfiles Lovelace resource entry).
if (!window.customCards.some(c => c.type === 'lcards-button')) {
  window.customCards.push(...LCARdSCardClasses);
}

// Register custom view types.
// These are LovelaceViewElement implementations, usable as type: custom:lcards-layout-view
// in view YAML or generated by the shell strategy.
if (!customElements.get('lcards-layout-view')) {
    customElements.define('lcards-layout-view', LCARdSLayoutView);
}
// lcards-grid-edit-overlay registers itself when the layout view first enters edit mode.

// Register dashboard/view strategies as custom elements.
// Must be top-level (not inside async init) — HA's strategy resolver has a short timeout
// and will fail if the element isn't defined when the New Dashboard dialog is clicked.
// Naming convention required by HA: ll-strategy-dashboard-{type} / ll-strategy-view-{type}
// https://developers.home-assistant.io/docs/frontend/custom-ui/custom-strategy/
if (!customElements.get('ll-strategy-dashboard-lcars-shell')) {
    customElements.define('ll-strategy-dashboard-lcars-shell', LCARdSShellDashboardStrategy);
}
if (!customElements.get('ll-strategy-dashboard-lcars-shell-picard')) {
    customElements.define('ll-strategy-dashboard-lcars-shell-picard', LCARdSShellPicardDashboardStrategy);
}
if (!customElements.get('lcards-shell-strategy-editor')) {
    customElements.define('lcards-shell-strategy-editor', LCARdSShellStrategyEditor);
}

// LCARS section strategies: Home Assistant's Create section → Automatic section
// lists them under Community sections. Top level, like the dashboard strategies.
registerLcarsSections();

// Register the LCARS shell as a community dashboard in HA's New Dashboard picker (HA 2026.5+).
window.customStrategies = window.customStrategies || [];
if (!window.customStrategies.some(s => s.type === 'lcars-shell')) {
  window.customStrategies.push({
    type: 'lcars-shell',
    strategyType: 'dashboard',
    name: 'LCARS Dashboard',
    description: 'A full-screen LCARS frame with a page menu, header and footer bars, and a room light panel built from your areas. Take control to make it your own.',
    documentationURL: docsUrl(DOCS.dashboardStrategies),
  });
}
// The Picard shell (custom:lcars-shell-picard) is not listed in the picker for now (the
// user, 2026-11-20: wait for feedback on what users want from a dashboard strategy; the
// gallery's Picard dashboards are there to copy). Its element above stays registered, so
// dashboards that already use it keep rendering.

// ============================================================================
// ALERT MODE CONSOLE API
// ============================================================================

/**
 * Load the Alert Studio's mock screen (`lcards-alert-preview`, a lazy chunk): it
 * shows what an alert overlay config draws for one condition without raising an
 * alert. The docs site's live alert overlay examples mount it.
 * @returns {Promise<unknown>}
 */
window.lcards.loadAlertPreview = () => import('./editor/components/alert-overlay/lcards-alert-preview.js');

/**
 * Set alert mode (console/testing API)
 * @param {string} mode - Alert mode name
 * @param {object} [opts]
 * @param {boolean} [opts.skipTransition] - apply without the transition effect
 * @param {boolean} [opts.skipHelperSync] - this device only: do not write the helper
 * @param {boolean} [opts.fromHelper] - following a change of the helper: it holds the mode already
 */
window.lcards.setAlertMode = async (mode, opts = {}) => {
  if (!window.lcards?.core?.themeManager) {
    lcardsLog.warn('⚠️ [LCARdS] ThemeManager not initialized');
    return;
  }

  // Validate mode early — ThemeManager.setAlertMode() returns *silently* (no throw)
  // for unknown modes, so without this guard the code would fall through to the
  // callService write-back and send an invalid option to HA (causing a UI toast).
  // This protects against stale helper values, misconfigured input_select initial
  // states, or any other source that could produce a non-LCARdS mode string.
  if (!isKnownAlertMode(mode)) {
    lcardsLog.warn(`⚠️ [LCARdS] setAlertMode called with unknown mode: '${mode}' — ignoring`);
    return;
  }

  // Ensure ThemeManager has HASS reference (critical for green_alert theme reload)
  const hass = window.lcards.core._currentHass;

  if (hass && typeof hass.callService === 'function') {
    window.lcards.core.themeManager.updateHass(hass);
  } else if (mode === 'green_alert') {
    lcardsLog.warn('⚠️ [LCARdS] HASS connection not available - green alert theme reload may fail', {
      hasHass: !!hass,
      hassType: hass ? typeof hass : 'undefined',
      hasCallService: !!(hass && hass.callService),
      callServiceType: hass && hass.callService ? typeof hass.callService : 'undefined'
    });
  }

  // Resolve transition style: skip on init/programmatic calls, otherwise read the helper.
  const transitionStyle = opts.skipTransition
    ? 'off'
    : (window.lcards.core.helperManager?.getHelperValue('alert_transition_style') ?? 'off');

  // Apply theme change immediately.
  const previousMode = window.lcards.core.themeManager.getAlertMode?.();
    try {
      await window.lcards.core.themeManager.setAlertMode(mode, { transitionStyle });
    } catch (err) {
      lcardsLog.error(`[LCARdS] setAlertMode('${mode}') failed:`, err);
      return;
    }

  // Sync the input_select helper if it exists.
  // This keeps the HA state in sync when called from the JS console or Config Panel,
  // and is the trigger for the SoundManager subscription to fire.
  // If the helper doesn't exist, play the sound directly as a fallback.
  //
  // skipHelperSync: true suppresses the write-back.  This must be used when
  // setAlertMode() is called from a targeted lcars_event (IntegrationService
  // set_alert_mode case) so the change stays local to this tab — writing to
  // input_select would re-trigger all other tabs via their HelperManager
  // subscriptions, defeating the targeting entirely.
  //
  // fromHelper: true is the other direction: this page is following a change of the
  // helper (HelperManager), so the helper already holds the mode. Writing it back
  // was redundant, and it happened after the transition: on a slow device seconds
  // later, by which time the alert could have been cleared, and the late write
  // raised it again on every page (seen with two tablets, 2026-12-11). The sound and
  // the alert overlay follow the helper change itself.
  const helperEntityId = 'input_select.lcards_alert_mode';
  // The helper manager's hass, when it has one: every card passes it each new hass
  // object, while the core's own snapshot only moves when a card's entities change
  // and can predate the helper.
  const freshHass = () => window.lcards.core.helperManager?.hass ?? window.lcards.core._currentHass ?? hass;
  const helperExists = freshHass()?.states?.[helperEntityId] !== undefined;

  if (opts.fromHelper) {
    // nothing to sync
  } else if (helperExists && mode !== previousMode && !opts.skipHelperSync) {
    // The transition above can take seconds: another change may have overtaken this
    // one meanwhile (the helper moved on, and this page with it). Then there is
    // nothing of ours left to write.
    const modeNow = window.lcards.core.themeManager.getAlertMode?.();
    const helperNow = freshHass()?.states?.[helperEntityId]?.state;
    if (modeNow !== mode) {
      lcardsLog.debug(`[LCARdS] Alert mode ${mode} was overtaken by ${modeNow}: the helper is left alone`);
    } else if (helperNow === mode) {
      // already there (another page wrote it first)
    } else {
      // Fire and forget — the HelperManager subscription will handle sound.
      freshHass().callService('input_select', 'select_option', {
        entity_id: helperEntityId,
        option: mode,
      }).catch(err => lcardsLog.warn('[LCARdS] Failed to sync alert_mode helper:', err));
    }
  } else if (mode !== previousMode && (!helperExists || opts.skipHelperSync)) {
    // No helper OR helper sync explicitly skipped — play sound directly since
    // the HelperManager subscription will not fire in this case.
    window.lcards.core.soundManager?.playAlertSound(mode);
    // Same for the alert overlay: tell it the mode changed on this device only.
    window.dispatchEvent(new CustomEvent('lcards-alert-mode-local', { detail: { mode } }));
  }
};

/**
 * Get current alert mode
 * @returns {string}
 */
window.lcards.getAlertMode = () => {
  return window.lcards?.core?.themeManager?.getAlertMode() || 'green_alert';
};

// Convenience shortcuts (all async to match setAlertMode)
// With stored original colors, we can switch directly between modes without going to green first
window.lcards.redAlert = async () => window.lcards.setAlertMode('red_alert');
window.lcards.blueAlert = async () => window.lcards.setAlertMode('blue_alert');
window.lcards.yellowAlert = async () => window.lcards.setAlertMode('yellow_alert');
window.lcards.grayAlert = async () => window.lcards.setAlertMode('gray_alert');
window.lcards.blackAlert = async () => window.lcards.setAlertMode('black_alert');
window.lcards.normalAlert = async () => window.lcards.setAlertMode('green_alert');
window.lcards.greenAlert = async () => window.lcards.setAlertMode('green_alert');

/**
 * Runtime Alert Mode Configuration API
 * Allows live adjustment of transformation parameters without rebuild
 */
window.lcards.alertConfig = {
  /**
   * Set a single parameter for an alert mode
   * @param {string} mode - Alert mode name (e.g., 'red_alert')
   * @param {string} parameter - Parameter name (e.g., 'saturationMultiplier')
   * @param {*} value - New value
   * @param {boolean} applyNow - If true, re-apply the current alert mode immediately
   */
  setParam: async (mode, parameter, value, applyNow = false) => {
    const { setAlertModeTransformParameter } = await import('./core/themes/alertModeTransform.js');
    setAlertModeTransformParameter(mode, parameter, value);

    if (applyNow && window.lcards.getAlertMode() === mode) {
      await window.lcards.setAlertMode(mode);
    }
  },

  /**
   * Get current transform configuration for a mode
   * @param {string} mode - Alert mode name
   * @returns {Promise<any>} Transform configuration
   */
  getTransform: async (mode) => {
    const { getAlertModeTransform } = await import('./core/themes/alertModeTransform.js');
    return getAlertModeTransform(mode);
  },

  /**
   * Reset a mode to default configuration
   * @param {string} mode - Alert mode name
   * @param {boolean} applyNow - If true, re-apply if this is the current mode
   */
  reset: async (mode, applyNow = false) => {
    const { resetAlertModeTransform } = await import('./core/themes/alertModeTransform.js');
    resetAlertModeTransform(mode);

    if (applyNow && window.lcards.getAlertMode() === mode) {
      await window.lcards.setAlertMode(mode);
    }
  },

  /**
   * Reset all modes to defaults
   * @param {boolean} applyNow - If true, re-apply the current alert mode
   */
  resetAll: async (applyNow = true) => {
    const { resetAllAlertModeTransforms } = await import('./core/themes/alertModeTransform.js');
    resetAllAlertModeTransforms();

    // Re-apply current mode to update CSS variables
    if (applyNow) {
      const currentMode = window.lcards.getAlertMode();
      await window.lcards.setAlertMode(currentMode);
    }
  },

  /**
   * Export current runtime overrides as JSON
   * @returns {Promise<any>} Runtime overrides
   */
  export: async () => {
    const { getRuntimeTransformOverrides } = await import('./core/themes/alertModeTransform.js');
    return getRuntimeTransformOverrides();
  },

  /**
   * Import runtime overrides from JSON
   * @param {Object} overrides - Transform overrides to load
   */
  import: async (overrides) => {
    const { loadRuntimeTransformOverrides } = await import('./core/themes/alertModeTransform.js');
    loadRuntimeTransformOverrides(overrides);
  }
};

// === ALERT NAMESPACE ===
// Scoped console API — cleaner alias set for interactive use.
// Root-level shortcuts (window.lcards.redAlert, etc.) are kept for backward compatibility.
window.lcards.alert = {
  set:    (mode, opts) => window.lcards.setAlertMode(mode, opts),
  get:    () => window.lcards.getAlertMode(),
  red:    () => window.lcards.setAlertMode('red_alert'),
  yellow: () => window.lcards.setAlertMode('yellow_alert'),
  blue:   () => window.lcards.setAlertMode('blue_alert'),
  gray:   () => window.lcards.setAlertMode('gray_alert'),
  black:  () => window.lcards.setAlertMode('black_alert'),
  green:  () => window.lcards.setAlertMode('green_alert'),
  off:    () => window.lcards.setAlertMode('green_alert'),  // reset to normal
  borg:   (opts) => window.lcards.borg.assimilate(opts),    // Easter egg shortcut
  config: window.lcards.alertConfig,
};

// === BORG ASSIMILATION NAMESPACE ===
// Easter egg console API.  Triggers the full Borg assimilation sequence.
//
// Usage:
//   window.lcards.borg.assimilate()          // begin assimilation
//   window.lcards.borg.deassimilate()        // revert everything
//   window.lcards.borg.status                // true while assimilated
window.lcards.borg = {
  assimilate:   (opts) => window.lcards?.core?.borgAssimilationManager?.assimilate(opts),
  deassimilate: (opts) => window.lcards?.core?.borgAssimilationManager?.deassimilate(opts),
  get status()  { return window.lcards?.core?.borgAssimilationManager?.isAssimilated ?? false; },
};

// === SCREEN EFFECT NAMESPACE ===
// Full-screen composited effect layer accessible from the browser console or
// tests.  All methods delegate to the ScreenEffectManager singleton.
//
// Usage examples:
//   window.lcards.screenEffect.applySlot('backdrop', 'blur', { amount: '12px' })
//   window.lcards.screenEffect.applySlot('color', 'color-tint', { color: 'rgba(180,0,0,0.35)' })
//   window.lcards.screenEffect.play('static', { duration: 1500 })
//   window.lcards.screenEffect.clearSlot('backdrop')
//   window.lcards.screenEffect.clear()
//   window.lcards.screenEffect.list()
window.lcards.screenEffect = {
  /**
   * Apply a named effect persistently (until `clearSlot` or `clear` is called).
   * @param {string} presetName
   * @param {Object} [params]
   * @returns {boolean} true if activated successfully
   */
  apply(presetName, params = {}) {
    return window.lcards?.core?.screenEffectManager?.apply(presetName, params) ?? false;
  },

  /**
   * Apply a named effect that auto-dismisses after `params.duration` ms (default 1000).
   * @param {string} presetName
   * @param {Object} [params]
   * @returns {Promise<void>}
   */
  play(presetName, params = {}) {
    return window.lcards?.core?.screenEffectManager?.play(presetName, params) ?? Promise.resolve();
  },

  /**
   * Apply a preset to a specific slot directly (single-slot presets only).
   * @param {'backdrop'|'canvas'|'color'} slot
   * @param {string} presetName
   * @param {Object} [params]
   * @returns {boolean} true if activated successfully
   */
  applySlot(slot, presetName, params = {}) {
    return window.lcards?.core?.screenEffectManager?.applySlot(slot, presetName, params) ?? false;
  },
  /**
   * Remove the active effect on a specific slot.
   * @param {'backdrop'|'canvas'|'color'} slot
   */
  clearSlot(slot) {
    window.lcards?.core?.screenEffectManager?.clearSlot(slot);
  },

  /** Remove all active screen effects. */
  clear() {
    window.lcards?.core?.screenEffectManager?.clear();
  },

  /**
   * Register a custom preset at runtime.
   * @param {string} name
   * @param {Object} preset
   */
  registerPreset(name, preset) {
    window.lcards?.core?.screenEffectManager?.registerPreset(name, preset);
  },

  /**
   * Get the full preset definition for a registered preset.
   * Useful for the visual editor to read label, params_schema, slot, etc.
   * @param {string} name
   * @returns {Object|undefined}
   */
  getPreset(name) {
    return window.lcards?.core?.screenEffectManager?.getPreset(name);
  },

  /**
   * Return a catalog of all registered presets (name, label, slot, params_schema, …).
   * @returns {Array<Object>}
   */
  catalog() {
    return window.lcards?.core?.screenEffectManager?.catalog() ?? [];
  },

  /** List all registered preset names. */
  list() {
    const names = window.lcards?.core?.screenEffectManager?.listPresets() ?? [];
    lcardsLog.info('[LCARdS] Screen effect presets:', names);
    return names;
  },
};
lcardsLog.debug('[lcards.js] screenEffect console API attached');

// === CONNECTION OVERLAY API ===
// Full-screen overlay displayed when the frontend loses contact with the HA server.
// Works on any page the module is loaded, no card placement required. The
// usage examples are in src/core/services/connection-overlay-console.js.
window.lcards.connectionOverlay = createConnectionOverlayConsoleApi(() => window.lcards?.core);
lcardsLog.debug('[lcards.js] connectionOverlay console API attached');

// === SOUND DEBUG API ===
// Exposes sound system controls for debugging and testing in the HA developer console.
// Example usage:
//   window.lcards.sound.preview('ui_click')        // Preview a specific asset
//   window.lcards.sound.play('card_tap')            // Simulate a card tap sound
//   window.lcards.sound.getSchemes()               // List all registered scheme names
//   window.lcards.sound.getEvents()                // List all sound event types
window.lcards.sound = {
  play:       (eventType, ctx) => window.lcards.core.soundManager?.play(eventType, ctx),
  playAsset:  (assetKey)       => window.lcards.core.soundManager?.playAsset(assetKey),
  preview:    (assetKey)       => window.lcards.core.soundManager?.preview(assetKey),
  getSchemes: ()               => window.lcards.core.soundManager?.getSchemeNames(),
  getEvents:  ()               => window.lcards.core.soundManager?.getEventTypes(),
};
lcardsLog.debug('[lcards.js] Sound console API attached');
lcardsLog.debug('[lcards.js] Alert mode console API attached');

// === TARGETING DEBUG API ===
// Returns the IDs needed for target_device_ids / target_user_ids service fields.
// Usage in browser console:
//   window.lcards.targeting.getMyIds()  →  { deviceId: '...', userId: '...' }
window.lcards.targeting = {
  /**
   * Return the device ID and HA user ID for this browser session.
   * Copy these values when constructing target_device_ids / target_user_ids
   * service call data.
   * @returns {{ deviceId: string|null, userId: string|null }}
   */
  getMyIds() {
    const deviceId = window.lcards?.core?.deviceIdentityManager?.getDeviceId() ?? null;
    const userId   = window.lcards?.core?._currentHass?.user?.id
                  || window.lcards?.core?.integrationService?._hass?.user?.id
                  || null;
    console.info('[LCARdS Targeting] Your IDs:', { deviceId, userId });
    return { deviceId, userId };
  },
};
lcardsLog.debug('[lcards.js] Targeting console API attached');