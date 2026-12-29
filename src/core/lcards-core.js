/**
 * LCARdSCore - Central Infrastructure Coordinator
 *
 * Singleton managing all shared systems for LCARdS cards.
 * Initializes lazily on first card load and provides the foundation
 * for multi-card coordination and standalone overlay cards.
 *
 * Phase 1: Core systems extraction and coordination
 * - SystemsManager for entity tracking
 * - Card registration and lifecycle
 * - Lazy initialization pattern
 *
 * Future phases will add:
 * - DataSourceManager extraction
 * - RulesManager extraction
 * - Pipeline creation
 * - Overlay registration
 *
 * @module core/lcards-core
 */

import { lcardsLog } from '../utils/lcards-logging.js';
import { CoreSystemsManager } from './systems-manager/index.js';
import { DataSourceManager } from './data-sources/DataSourceManager.js';
import { RulesEngine } from './rules/RulesEngine.js';
import { ThemeManager } from './themes/ThemeManager.js';
import { AnimationManager } from './animation/AnimationManager.js';
import { AnimationPerformanceMonitor } from './animation/PerformanceMonitor.js';
import { CoreValidationService } from './validation-service/index.js';
import { ComponentManager } from './components/ComponentManager.js';

import { StylePresetManager } from './presets/StylePresetManager.js';
import { CoreConfigManager } from './config-manager/index.js';
import { injectPalette } from './themes/paletteInjector.js';
import { PackManager } from './PackManager.js';
import { AssetManager } from './assets/AssetManager.js';
import { DataSourceDebugAPI } from '../api/DataSourceDebugAPI.js';
import { CoreDebugAPI } from '../api/CoreDebugAPI.js';
import { LCARdSHelperManager } from './helpers/lcards-helper-manager.js';
import { SoundManager } from './sound/SoundManager.js';
import { IntegrationService } from './services/IntegrationService.js';
import { DeviceIdentityManager } from './services/DeviceIdentityManager.js';
import { ScopedSettingsService } from './services/ScopedSettingsService.js';
import { ConsoleStateService } from './services/ConsoleStateService.js';
import { ForecastLoader } from './services/ForecastLoader.js';
import { PlacesLoader } from './places/PlacesLoader.js';
import { WeatherLayerService } from './services/WeatherLayerService.js';
import { ScreenEffectManager } from './screen-effects/ScreenEffectManager.js';
import { BorgAssimilationManager } from './borg/BorgAssimilationManager.js';
import { ConnectionOverlayService } from './services/ConnectionOverlayService.js';
import { rootHassChanged, hassWithFixedStates } from '../utils/hass-snapshot.js';
import { PortalOverlayManager } from './services/PortalOverlayManager.js';

/**
 * LCARdSCore - Central coordinator for all LCARdS infrastructure
 *
 * This singleton provides:
 * - Shared system management (SystemsManager, DataSourceManager, RulesManager)
 * - Card registration and lifecycle
 * - Lazy initialization (heavy systems load on first card)
 * - Order-independent card loading
 * - Multi-instance support
 */
class LCARdSCore {
    /** How often the global HASS feed checks <home-assistant>.hass (ms). */
    static GLOBAL_HASS_POLL_MS = 500;

    constructor() {
        // ===== SHARED SYSTEMS (Lazy-initialized) =====
        this.systemsManager = null;      // Entity state tracking
        this.dataSourceManager = null;   // Data fetching/polling (Phase 1b)
        this.rulesManager = null;        // Rule evaluation (Phase 1c)
        this.themeManager = null;        // Theme and style management (Phase 2a)
        this.animationManager = null;    // Animation coordination (Phase 2a)
        this.performanceMonitor = null;  // Performance monitoring (Phase 2a)
        this.validationService = null;   // Config validation and error reporting (Phase 2a)
        this.stylePresetManager = null;  // Unified style system: presets + CSS utilities (Phase 2b)
        this.configManager = null;       // Unified configuration processing
        this.packManager = null;         // Pack loading and registration (Phase 4)
        this.assetManager = null;        // Asset management system (Phase 4)
        this.componentManager = null;    // Component registry (Phase 4)
        this.helperManager = null;       // Helper management system (Phase 5)
        this.soundManager = null;         // Sound management system (Phase 2g)
        this.screenEffectManager = null;       // Full-screen composited effect layer
        this.borgAssimilationManager = null;    // Borg assimilation Easter egg orchestrator
        this.integrationService = null;         // HA integration probe (available / version)
        this.deviceIdentityManager = null; // Per-browser stable UUID + display name
        this.kioskSatelliteBridge = null;  // Shares the resolved palette with Kiosk Satellite apps
        this.scopedSettingsService = null; // Per-user / per-device settings waterfall
        this.consoleStateService = null;   // Console values: controls write them, displays follow them
        this.forecastService = null;       // Weather forecasts: one subscription per entity and kind, shared
        this.placesService = null;         // Places of LCARdS Config and the weather at them (a stand-in: load())
        this.weatherLayerService = null;   // Weather layers: the catalogue, frame lists and frames from the integration
        this.connectionOverlayService = null; // Connection-lost overlay (Phase 2h)
        this.portalOverlayManager     = null;  // Shared portal overlay lifecycle engine

        // ===== REGISTRIES =====
        this._cardInstances = new Map();     // Map<cardId, CardContext>
        this._overlayInstances = new Map();  // Phase 2: overlay tracking (currently delegated to SystemsManager._overlayRegistry)
        this._cardLoadOrder = [];            // Array<cardId> for debugging

        // ===== INITIALIZATION STATE =====
        this._coreInitialized = false;
        this._coreInitPromise = null;
        this._pendingCards = [];  // Cards waiting for core initialization

        // ===== HASS TRACKING =====
        this._currentHass = null;
        this._pendingHass = null;           // Latest HASS for microtask deduplication (Issue 8)
        this._hassIngestScheduled = false;  // Deduplication guard (Issue 8)

        lcardsLog.debug('[LCARdSCore] 🚀 Singleton created (lazy init pending)');
    }

    /**
     * Initialize core systems
     * Safe to call multiple times - only initializes once
     *
     * @param {Object} hass - Home Assistant instance
     * @returns {Promise<void>}
     */
    async initialize(hass) {
        // Already initializing: wait, then apply THIS caller's hass. Module load
        // starts init with a connection-less stub; a real hass arriving meanwhile
        // (config panel, first card) must not be dropped, or services such as
        // IntegrationService don't see a connection until the next state change.
        // Capture the promise first — the first caller's `finally` nulls it.
        if (this._coreInitPromise) {
            lcardsLog.debug('[LCARdSCore] Core initialization already in progress, waiting...');
            const pending = this._coreInitPromise;
            await pending;
            if (hass) this._updateHass(hass);
            return;
        }

        // Return immediately if already initialized
        if (this._coreInitialized) {
            lcardsLog.debug('[LCARdSCore] Core already initialized, updating HASS');
            this._updateHass(hass);
            return;
        }

        // Start initialization
        this._coreInitPromise = this._performInitialization(hass);

        try {
            await this._coreInitPromise;
        } finally {
            this._coreInitPromise = null;
        }
    }

    /**
     * Perform the actual initialization
     * @private
     */
    async _performInitialization(hass) {
        lcardsLog.debug('[LCARdSCore] Initializing core systems...');

        try {
            // Store HASS reference
            this._currentHass = hass;

            // ✅ PHASE 1: Inject LCARdS palette as --lcards-* CSS variables
            // This must happen BEFORE ThemeManager initialization so fallback colors are available
            injectPalette();
            lcardsLog.debug('[LCARdSCore] ✅ LCARdS palette injected as --lcards-* CSS variables');

            // Initialize SystemsManager (Phase 1a)
            this.systemsManager = new CoreSystemsManager();
            this.systemsManager.initialize(hass);
            lcardsLog.debug('[LCARdSCore] ✅ SystemsManager initialized');

            // Initialize DataSourceManager (Phase 1b) - ✅ Real MSD DataSourceManager as singleton
            this.dataSourceManager = new DataSourceManager(hass);
            // NOTE: DataSourceManager will be properly initialized later by MSD SystemsManager
            lcardsLog.debug('[LCARdSCore] ✅ DataSourceManager created (MSD will initialize)');

            // Initialize RulesManager (Phase 1c)
            // With the shared DataSourceManager (created just above): rule conditions that
            // name a data source resolve against it and re-check when the source updates
            this.rulesManager = new RulesEngine([], this.dataSourceManager);
            // 🔗 CRITICAL: Connect systemsManager so RulesEngine can access overlay registry
            this.rulesManager.systemsManager = this.systemsManager;
            lcardsLog.debug('[LCARdSCore] ✅ RulesManager initialized and connected to SystemsManager');

            // Initialize ThemeManager (Phase 2a) - ✅ Real MSD ThemeManager as singleton
            // Note: Themes will be loaded by PackManager, not here
            this.themeManager = new ThemeManager();
            lcardsLog.debug('[LCARdSCore] ✅ ThemeManager created (awaiting pack loading)');

            // Initialize AnimationManager (Phase 2a)
            this.animationManager = new AnimationManager(this.systemsManager);
            await this.animationManager.initialize([], { suppressMountWarning: true }); // Suppress mount warning during core init
            lcardsLog.debug('[LCARdSCore] ✅ AnimationManager initialized');

            // Initialize PerformanceMonitor (Phase 2a)
            this.performanceMonitor = new AnimationPerformanceMonitor();
            lcardsLog.debug('[LCARdSCore] ✅ PerformanceMonitor created (will start when 3D backgrounds are used)');

            // Initialize ValidationService (Phase 2a)
            this.validationService = new CoreValidationService({
                validateEntities: true,
                cacheResults: true,
                debug: false
            });
            await this.validationService.initialize(hass);
            lcardsLog.debug('[LCARdSCore] ✅ ValidationService initialized');

            // Initialize ConfigManager (Phase 2a+) - ✅ CRITICAL: Must be early for card initialization
            // Cards need config processing from the moment they're created
            this.configManager = new CoreConfigManager();
            await this.configManager.initialize({
                validationService: this.validationService
                // Note: themeManager and stylePresetManager will be added to context after they initialize
            });
            lcardsLog.debug('[LCARdSCore] ✅ ConfigManager initialized (early - before cards need it)');

            // Initialize StylePresetManager (Phase 2b) - ✅ Unified style system (replaces CoreStyleLibrary)
            // Note: Presets will be loaded by PackManager, not here
            this.stylePresetManager = new StylePresetManager();
            lcardsLog.debug('[LCARdSCore] ✅ StylePresetManager created (awaiting pack loading)');

            // Initialize AssetManager (Phase 2d) - ✅ Unified asset management system
            this.assetManager = new AssetManager();
            await this.assetManager.initialize();
            lcardsLog.debug('[LCARdSCore] ✅ AssetManager initialized');

            // Initialize ComponentManager (Phase 2e) - ✅ Component registry for all card types
            this.componentManager = new ComponentManager();
            await this.componentManager.initialize();
            lcardsLog.debug('[LCARdSCore] ✅ ComponentManager initialized');

            // Initialize HelperManager (Phase 2f) - ✅ Helper management system
            this.helperManager = new LCARdSHelperManager(hass);
            lcardsLog.debug('[LCARdSCore] ✅ HelperManager initialized');

            // Initialize SoundManager (Phase 2g) - ✅ UI sound system
            this.soundManager = new SoundManager();
            await this.soundManager.initialize(this);
            lcardsLog.debug('[LCARdSCore] ✅ SoundManager initialized');

            // Initialize PackManager (Phase 2e) - ✅ Centralized pack loading and registration
            // PackManager is the ONLY place that loads builtin packs
            this.packManager = new PackManager(this);
            await this.packManager.loadBuiltinPacks();
            this.assetManager.fontsRegistered();
            // Every font declared on the page (any Home Assistant page): the shipped ones,
            // and with the integration (it injected the bundle with ?log=) the user fonts
            // stylesheet. See AssetManager.linkFontSheets().
            this.assetManager.linkFontSheets({ userSheet: window.__LCARDS_BOOT__?.log != null });
            lcardsLog.debug('[LCARdSCore] PackManager loaded all packs and registered to managers');

            // Load fonts flagged autoLoad:true in core_fonts.json (currently just Antonio).
            // Fire-and-forget: browser fetches async; cards re-render via document.fonts.ready.
            const fontRegistry = this.assetManager.getRegistry('font');
            for (const [key, asset] of fontRegistry.assets.entries()) {
                if (asset.metadata?.autoLoad) {
                    this.assetManager.loadFont(key);
                }
            }
            lcardsLog.debug('[LCARdSCore] ✅ Core fonts loading initiated');

            // Activate default theme after packs are loaded
            try {
                await this.themeManager.activateTheme('lcards-default');
                lcardsLog.debug('[LCARdSCore] Default theme activated');
            } catch (error) {
                lcardsLog.error('[LCARdSCore] ❌ Theme activation failed:', error);
            }

            // Update ConfigManager context with late-initialized systems (Phase 2e)
            // ConfigManager was initialized early (after ValidationService), now add theme/style managers
            if (this.configManager) {
                await this.configManager.updateContext({
                    themeManager: this.themeManager,
                    stylePresetManager: this.stylePresetManager
                });
                lcardsLog.debug('[LCARdSCore] ✅ ConfigManager context updated with theme/style managers');
            }

            // Attach DataSource debug API (Phase 3+)
            if (typeof window !== 'undefined') {
                window.lcards = window.lcards || {};
                window.lcards.debug = window.lcards.debug || {};
                window.lcards.debug.datasources = DataSourceDebugAPI.create();
                lcardsLog.debug('[LCARdSCore] ✅ DataSource debug API attached at window.lcards.debug.datasources');

                // Core singleton introspection (debug.core / .singleton / .singletons)
                const coreDebug = CoreDebugAPI.create();
                window.lcards.debug.core = coreDebug.core;
                window.lcards.debug.singleton = coreDebug.singleton;
                window.lcards.debug.singletons = coreDebug.singletons;
                lcardsLog.debug('[LCARdSCore] ✅ Core debug API attached at window.lcards.debug.core/singleton/singletons');
            }

            // Initialize ScreenEffectManager — full-screen composited effect layer.
            // The portal is lazily appended to document.body on first use so it is safe
            // to construct here before the document is fully interactive.
            this.screenEffectManager = new ScreenEffectManager();
            lcardsLog.debug('[LCARdSCore] ✅ ScreenEffectManager initialized');

            // Create BorgAssimilationManager — Easter egg orchestrator.
            // Depends on screenEffectManager and themeManager, both ready at this point.
            this.borgAssimilationManager = new BorgAssimilationManager();
            lcardsLog.debug('[LCARdSCore] ✅ BorgAssimilationManager created');

            // Create IntegrationService — it self-probes on the first _updateHass
            // call where hass.connection is available, so no initialize() call here.
            this.integrationService = new IntegrationService();
            lcardsLog.debug('[LCARdSCore] ✅ IntegrationService created (will probe on first connection)');

            // Create DeviceIdentityManager — initialises on first updateHass() call.
            this.deviceIdentityManager = new DeviceIdentityManager();
            lcardsLog.debug('[LCARdSCore] ✅ DeviceIdentityManager created');

            // KioskSatelliteBridge: inside Kiosk Satellite only (a lazy chunk, so other
            // dashboards never load it), it writes the resolved palette into this
            // device's record for native kiosk apps. Null everywhere else.
            if (/** @type {any} */ (window).kioskSatellite) {
                import('./services/KioskSatelliteBridge.js').then(({ KioskSatelliteBridge }) => {
                    const bridge = new KioskSatelliteBridge();
                    if (this._currentHass) bridge.updateHass(this._currentHass);
                    this.kioskSatelliteBridge = bridge;
                    return bridge.start();
                }).catch(err => {
                    lcardsLog.warn('[LCARdSCore] KioskSatelliteBridge start failed:', err);
                });
            }

            // Create ScopedSettingsService — depends on integration + device identity.
            this.scopedSettingsService = new ScopedSettingsService();
            lcardsLog.debug('[LCARdSCore] ✅ ScopedSettingsService created');

            // Create ConsoleStateService: depends on integration + device identity (both looked up when used).
            this.consoleStateService = new ConsoleStateService();
            lcardsLog.debug('[LCARdSCore] ✅ ConsoleStateService created');

            // The forecast service: a stand-in that loads the real one (a chunk of its own) on first use.
            this.forecastService = new ForecastLoader();
            lcardsLog.debug('[LCARdSCore] ✅ ForecastLoader created');

            // The places of LCARdS Config: a stand-in too. After the forecasts, which it reads.
            this.placesService = new PlacesLoader();
            lcardsLog.debug('[LCARdSCore] ✅ PlacesLoader created');

            // Create WeatherLayerService: depends on integration (looked up when used).
            this.weatherLayerService = new WeatherLayerService();
            lcardsLog.debug('[LCARdSCore] ✅ WeatherLayerService created');

            // Create PortalOverlayManager — shared portal overlay lifecycle engine.
            // Provides named-slot show/hide API consumed by ConnectionOverlayService,
            // lcards-alert-overlay, and the show_portal_card HA service.
            this.portalOverlayManager = new PortalOverlayManager();
            lcardsLog.debug('[LCARdSCore] ✅ PortalOverlayManager created');

            // Create ConnectionOverlayService — monitors hass connection state and
            // injects a full-screen overlay into the SEM portal when disconnected.
            // Config is seeded from localStorage on construction (offline-first);
            // scoped settings are loaded after integrationService.onReady().
            this.connectionOverlayService = new ConnectionOverlayService();
            lcardsLog.debug('[LCARdSCore] ✅ ConnectionOverlayService created');

            // Subscribe to hass.connection events immediately — do not wait for a
            // subsequent _updateHass() tick. Without this, there is a window between
            // service construction and whatever later event happens to push the next
            // hass update (which is what normally triggers the subscription) during
            // which a WS disconnect fires with no listener attached yet and is missed
            // silently. hass.connection is already available right here.
            this.connectionOverlayService.updateHass(hass);

            // Once the integration probe completes (triggered by the first _updateHass
            // call that carries a live WS connection), load token overrides and re-apply
            // them to the resolver.  This is intentionally fire-and-forget so it does NOT
            // block core initialisation — cards render with theme defaults first, then
            // re-render via the lcards:theme-overrides-changed event once overrides arrive.
            this.integrationService.onReady().then(() => {
                return this.themeManager?.loadOverrides();
            }).then(() => {
                lcardsLog.debug('[LCARdSCore] ✅ Theme overrides loaded from scoped storage');
            }).catch(err => {
                lcardsLog.warn('[LCARdSCore] Theme overrides load failed:', err);
            });

            // Load connection overlay config from scoped settings (fire-and-forget).
            // The service starts with its built-in defaults (an in-memory value) so
            // cards are never blocked on this.
            this.integrationService.onReady().then(() => {
                return this.connectionOverlayService?.initialize();
            }).catch(err => {
                lcardsLog.warn('[LCARdSCore] ConnectionOverlayService config load failed:', err);
            });

            this._coreInitialized = true;
            this._startGlobalHassFeed();

            // Mount global UI sound listener and alert subscription (after core is marked ready)
            this.soundManager.mountGlobalUIListener();
            this.soundManager.subscribeToAlertMode();
            lcardsLog.debug('[LCARdSCore] ✅ SoundManager global listeners mounted');

            // Process any cards that were waiting
            if (this._pendingCards.length > 0) {
                lcardsLog.debug(`[LCARdSCore] Processing ${this._pendingCards.length} pending cards`);

                for (const pendingCard of this._pendingCards) {
                    try {
                        const context = await this._registerCardInternal(
                            pendingCard.cardId,
                            pendingCard.card,
                            pendingCard.config
                        );
                        pendingCard.resolve(context);
                    } catch (error) {
                        lcardsLog.error(`[LCARdSCore] Failed to process pending card ${pendingCard.cardId}:`, error);
                        pendingCard.reject(error);
                    }
                }

                this._pendingCards = [];
            }

            lcardsLog.info('[LCARdSCore] ✅ Core systems initialized successfully');
            this.soundManager?.ensureReady().then(() => {
                // window flag clears on any true page load (including hard refresh) but survives
                // SPA navigation and module re-init, so system_ready only plays once per page load
                if (!/** @type {any} */ (window)._lcardsSystemReadyPlayed) {
                    /** @type {any} */ (window)._lcardsSystemReadyPlayed = true;
                    this.soundManager?.play('system_ready');
                }
            });

        } catch (error) {
            lcardsLog.error('[LCARdSCore] ❌ Core initialization failed:', error);
            // ?. : init can fail before the sound manager exists, and a TypeError here
            // would replace the real error being rethrown below.
            this.soundManager?.play('error');
            this._coreInitialized = false;
            throw error;
        }
    }

    /**
     * Register a card instance
     * Can be called before core is initialized (card will queue)
     *
     * @param {string} cardId - Unique card identifier
     * @param {Object} card - Card instance
     * @param {Object} config - Card configuration
     * @returns {Promise<Object>} Card context
     */
    async registerCard(cardId, card, config) {
        // Generate unique ID if not provided
        if (!cardId) {
            cardId = `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }

        // If core not initialized, queue the card
        if (!this._coreInitialized) {
            lcardsLog.debug(`[LCARdSCore] Core not ready, queuing card: ${cardId}`);

            return new Promise((resolve, reject) => {
                this._pendingCards.push({
                    cardId,
                    card,
                    config,
                    resolve,
                    reject
                });
            });
        }

        // Core is ready, register immediately
        return this._registerCardInternal(cardId, card, config);
    }

    /**
     * Internal card registration (core must be initialized)
     * @private
     */
    async _registerCardInternal(cardId, card, config) {
        lcardsLog.debug(`[LCARdSCore] Registering card: ${cardId}`);

        if (!this.systemsManager) throw new Error('[LCARdSCore] Cannot register a card before the core is initialized');
        // Create card context via SystemsManager
        const systemsContext = this.systemsManager.registerCard(cardId, card, config);

        const cardContext = {
            cardId,
            card,
            config,
            registeredAt: Date.now(),

            // Core system references
            systemsManager: this.systemsManager,
            dataSourceManager: this.dataSourceManager,
            rulesManager: this.rulesManager,
            themeManager: this.themeManager,
            animationManager: this.animationManager,
            validationService: this.validationService,
            stylePresetManager: this.stylePresetManager,
            configManager: this.configManager,
            componentManager: this.componentManager,

            // Convenience methods - prefer SystemsManager for entity access (has caching)
            getEntityState: (entityId) => this.systemsManager?.getEntityState(entityId),
            subscribeToEntity: (entityId, callback) => this.systemsManager?.subscribeToEntity(entityId, callback, cardId),
            unsubscribeFromEntity: (entityId, callback) => this.systemsManager?.unsubscribeFromEntity(entityId, callback),

            // Lifecycle
            destroy: () => this.unregisterCard(cardId)
        };

        this._cardInstances.set(cardId, cardContext);
        this._cardLoadOrder.push(cardId);

        lcardsLog.debug(`[LCARdSCore] ✅ Card registered: ${cardId}`);
        return cardContext;
    }

    /**
     * Unregister card when destroyed
     * Cleanup subscriptions, rules, overlays, etc.
     *
     * @param {string} cardId - Card to unregister
     */
    unregisterCard(cardId) {
        const cardContext = this._cardInstances.get(cardId);
        if (!cardContext) {
            lcardsLog.warn(`[LCARdSCore] Cannot unregister unknown card: ${cardId}`);
            return;
        }

        // Cleanup with SystemsManager
        if (this.systemsManager) {
            this.systemsManager.unregisterCard(cardId);
        }

        // TODO: Cleanup with DataSourceManager (when needed)
        // TODO: Cleanup card-specific rules with RulesManager (if needed)

        // Remove from registries
        this._cardInstances.delete(cardId);

        // Remove from load order
        const loadOrderIndex = this._cardLoadOrder.indexOf(cardId);
        if (loadOrderIndex >= 0) {
            this._cardLoadOrder.splice(loadOrderIndex, 1);
        }

        lcardsLog.debug(`[LCARdSCore] ✅ Card unregistered: ${cardId}`);
    }

    /**
     * Update HASS instance (called when HASS updates)
     * @param {Object} hass - Updated HASS instance
     */
    _updateHass(hass) {
        this._currentHass = hass;

        lcardsLog.debug(`[Core] _updateHass distributing to subsystems`, {
            hasSystemsManager: !!this.systemsManager,
            hasDataSourceManager: !!this.dataSourceManager,
            hasRulesManager: !!this.rulesManager,
            hasThemeManager: !!this.themeManager,
            hasAnimationManager: !!this.animationManager,
            hasSoundManager: !!this.soundManager,
            hasAssetManager: !!this.assetManager,
            hasHelperManager: !!this.helperManager
        });

        // Forward to all systems
        if (this.systemsManager) {
            this.systemsManager.updateHass(hass);
        }

        if (this.dataSourceManager) {
            this.dataSourceManager.updateHass(hass);
        }

        if (this.rulesManager) {
            this.rulesManager.updateHass(hass);
        }

        if (this.themeManager) {
            this.themeManager.updateHass(hass);
        }

        if (this.animationManager) {
            this.animationManager.updateHass(hass);
        }

        if (this.validationService) {
            this.validationService.updateHass(hass);
        }

        if (this.soundManager) {
            this.soundManager.updateHass(hass);
        }

        if (this.integrationService) {
            this.integrationService.updateHass(hass);
        }

        if (this.deviceIdentityManager) {
            this.deviceIdentityManager.updateHass(hass);
        }

        if (this.kioskSatelliteBridge) {
            this.kioskSatelliteBridge.updateHass(hass);
        }

        if (this.scopedSettingsService) {
            this.scopedSettingsService.updateHass(hass);
        }

        if (this.forecastService) {
            this.forecastService.updateHass(hass);
        }

        if (this.placesService) {
            this.placesService.updateHass(hass);
        }
        if (this.consoleStateService) {
            this.consoleStateService.updateHass(hass);
        }
        if (this.weatherLayerService) {
            this.weatherLayerService.updateHass(hass);
        }

        if (this.portalOverlayManager) {
            this.portalOverlayManager.updateHass(hass);
        }

        if (this.connectionOverlayService) {
            this.connectionOverlayService.updateHass(hass);
        }

        if (this.assetManager) {
            this.assetManager.updateHass(hass);
        }

        if (this.helperManager) {
            this.helperManager.updateHass(hass);
        }
    }

    /**
     * Keep core's HASS live where no LCARdS card feeds it.
     *
     * Cards forward HASS via ingestHass(), and skip it when none of their own
     * entities changed. On pages without LCARdS cards (e.g. Developer Tools)
     * nothing fed core, so portal overlay cards froze at their first render;
     * an overlay card can also watch entities no LCARdS card does. HA keeps the
     * live HASS on <home-assistant> and fires no change event, so poll it, only
     * while no card is registered or an overlay shows a card.
     *
     * What "changed" means differs by Home Assistant version (utils/hass-snapshot.js):
     * up to 2026.12 the root object is replaced per state change; since 2027.1 only
     * its states record is. Both are watched, and what is ingested has its states held
     * still, as the hass a card gets from its Home Assistant host has.
     * @private
     */
    _startGlobalHassFeed() {
        if (this._globalHassTimer) return;
        /** @type {{ hass?: any, states?: any }} */
        const last = {};
        this._globalHassTimer = setInterval(() => {
            const needsFeed = this._cardInstances.size === 0
                || this.portalOverlayManager?.hasActiveContent();
            if (!needsFeed) return;
            const hass = /** @type {any} */ (document.querySelector('home-assistant'))?.hass;
            if (!hass || hass === this._currentHass || hass === this._pendingHass) return;
            if (rootHassChanged(hass, last)) this.ingestHass(hassWithFixedStates(hass));
        }, LCARdSCore.GLOBAL_HASS_POLL_MS);
    }

    /**
     * Ingest HASS updates (called from card HASS update handlers)
     * Deduplicates multiple per-tick calls so only one _updateHass propagation fires per microtask.
     * @param {Object} hass - Updated HASS instance
     */
    ingestHass(hass) {
        if (!hass) return;
        this._pendingHass = hass; // always take the latest
        if (this._hassIngestScheduled) return; // already scheduled this tick
        this._hassIngestScheduled = true;
        Promise.resolve().then(() => {
            this._hassIngestScheduled = false;
            if (this._pendingHass) {
                this._updateHass(this._pendingHass);
                this._pendingHass = null;
            }
        });
    }

    /**
     * Get debug information about the core state
     * @returns {Object} Debug information
     */
    getDebugInfo() {
        return {
            coreInitialized: this._coreInitialized,
            cardCount: this._cardInstances.size,
            cardLoadOrder: [...this._cardLoadOrder],
            pendingCards: this._pendingCards.length,
            systemsManager:     this.systemsManager     ? this.systemsManager.getDebugInfo()     : null,
            dataSourceManager:  this.dataSourceManager  ? this.dataSourceManager.getDebugInfo()  : null,
            rulesManager:       this.rulesManager       ? this.rulesManager.getDebugInfo()       : null,
            themeManager:       this.themeManager       ? this.themeManager.getDebugInfo()       : null,
            animationManager:   this.animationManager   ? this.animationManager.getDebugInfo()   : null,
            validationService:  this.validationService  ? this.validationService.getDebugInfo()  : null,
            stylePresetManager: this.stylePresetManager ? this.stylePresetManager.getDebugInfo() : null,
            configManager:      this.configManager      ? this.configManager.getDebugInfo()      : null,
            assetManager:       this.assetManager       ? this.assetManager.getDebugInfo()       : null,
            packManager:        this.packManager        ? this.packManager.getDebugInfo()        : null,
            componentManager:   this.componentManager   ? this.componentManager.getDebugInfo()   : null,
            helperManager:      this.helperManager      ? this.helperManager.getDebugInfo()      : null,
            soundManager:       this.soundManager       ? this.soundManager.getDebugInfo()       : null,
            performanceMonitor: this.performanceMonitor ? this.performanceMonitor.getDebugInfo() : null,
            hasHass: !!this._currentHass
        };
    }

    /**
     * PUBLIC API METHODS FOR TESTING AND DEBUGGING
     */

    /**
     * Get the number of registered cards
     * @returns {number} Number of registered cards
     */
    getCardCount() {
        return this._cardInstances.size;
    }

    /**
     * Get card information
     * @returns {Object} Card registry information
     */
    getCardInfo() {
        const cardInfo = {};
        this._cardInstances.forEach((context, cardId) => {
            cardInfo[cardId] = {
                loadOrder: this._cardLoadOrder.indexOf(cardId),
                hasConfig: !!context.config,
                initialized: context.initialized || false
            };
        });
        return cardInfo;
    }

    /**
     * Get entity subscriptions across all cards (for debugging)
     * Returns a summary of which entities are subscribed to by which cards,
     * as tracked by CoreSystemsManager.
     *
     * @returns {Object} Map of entityId -> array of subscribing cardIds
     */
    getEntitySubscriptions() {
        if (!this.systemsManager) {
            return {};
        }

        // Build a plain-object summary from the internal Map for easy inspection
        const result = {};
        const subs = this.systemsManager._entitySubscriptions;
        if (subs instanceof Map) {
            subs.forEach((entries, entityId) => {
                result[entityId] = entries.map(entry => entry.cardId).filter(Boolean);
            });
        }
        return result;
    }

    /**
     * Get StylePresetManager instance
     * @returns {StylePresetManager|null} Style preset manager or null if not initialized
     */
    getStylePresetManager() {
        return this.stylePresetManager;
    }

    /**
     * Get ThemeManager instance
     * @returns {ThemeManager|null} Theme manager or null if not initialized
     */
    getThemeManager() {
        return this.themeManager || null;
    }

    /**
     * Get AnimationManager instance
     * @returns {AnimationManager|null} Animation manager or null if not initialized
     */
    getAnimationManager() {
        return this.animationManager || null;
    }

    /**
     * Get AssetManager instance
     * @returns {AssetManager|null} Asset manager or null if not initialized
     */
    getAssetManager() {
        return this.assetManager || null;
    }

    /**
     * Get ComponentManager instance
     * @returns {ComponentManager|null} Component manager or null if not initialized
     */
    getComponentManager() {
        return this.componentManager || null;
    }

    /**
     * Public HASS update method.
     * Distributes HASS to all subsystems AND pushes directly to registered card instances.
     * The card-push is required for MSD cards whose controls live in shadow DOM and
     * do not receive hass from HA directly — they rely on this push to get HASS updates.
     *
     * Called from: test harness, and any external code that needs to force a HASS update.
     * For normal card-triggered updates, prefer ingestHass() which deduplicates per tick.
     *
     * @param {Object} hass - Updated HASS instance
     */
    updateHass(hass) {
        if (!hass) return;

        // Distribute to all subsystems (shared path with ingestHass)
        this._updateHass(hass);

        // Additionally push directly to each registered card instance.
        // This is intentional: MSD card controls live in shadow DOM and are not
        // reachable by HA's native hass setter — they receive HASS only via this push.
        // For standard cards this is a same-reference no-op (setter guard: oldHass !== hass).
        this._cardInstances.forEach((context) => {
            if (context.card && typeof context.card.hass !== 'undefined') {
                context.card.hass = hass;
            }
        });
    }

    /**
     * Get performance information (placeholder)
     * @returns {Object} Performance metrics
     */
    getPerformanceInfo() {
        return {
            cardsRegistered: this._cardInstances.size,
            coreInitialized: this._coreInitialized,
            pendingCards: this._pendingCards.length,
            memoryUsage: 'Not implemented',
            initializationTime: 'Not tracked'
        };
    }    /**
     * Destroy the core and all systems
     */
    destroy() {
        lcardsLog.debug('[LCARdSCore] 🚨 Destroying core systems...');

        clearInterval(this._globalHassTimer ?? undefined);
        this._globalHassTimer = null;

        // Unregister all cards
        Array.from(this._cardInstances.keys()).forEach(cardId => {
            this.unregisterCard(cardId);
        });

        // Destroy systems
        if (this.systemsManager) {
            this.systemsManager.destroy();
            this.systemsManager = null;
        }

        if (this.dataSourceManager) {
            this.dataSourceManager.destroy();
            this.dataSourceManager = null;
        }

        if (this.rulesManager) {
            this.rulesManager.destroy();
            this.rulesManager = null;
        }

        if (this.themeManager) {
            this.themeManager.destroy();
            this.themeManager = null;
        }

        if (this.animationManager) {
            this.animationManager.dispose();
            this.animationManager = null;
        }

        if (this.validationService) {
            this.validationService.destroy();
            this.validationService = null;
        }

        if (this.stylePresetManager) {
            this.stylePresetManager.destroy();
            this.stylePresetManager = null;
        }

        if (this.assetManager) {
            this.assetManager.destroy();
            this.assetManager = null;
        }

        if (this.configManager) {
            this.configManager.destroy();
            this.configManager = null;
        }

        if (this.componentManager) {
            this.componentManager.destroy();
            this.componentManager = null;
        }

        if (this.soundManager) {
            this.soundManager.destroy();
            this.soundManager = null;
        }

        // Reset state
        this._coreInitialized = false;
        this._currentHass = null;
        this._pendingCards = [];

        lcardsLog.debug('[LCARdSCore] ✅ Core systems destroyed');
    }
}

// Export singleton instance
export const lcardsCore = new LCARdSCore();

// Also export class for testing
export { LCARdSCore };