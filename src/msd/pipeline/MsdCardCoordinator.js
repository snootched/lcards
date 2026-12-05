/**
 * @fileoverview MsdCardCoordinator — orchestrates the MSD sub-systems for a single card instance.
 *
 * Wires together ThemeManager, DataSourceManager, RouterCore, AdvancedRenderer,
 * MsdControlsRenderer, and AnimationManager.  Acts as the single source of
 * truth for the HASS object within the MSD pipeline and propagates updates
 * to each sub-system in the correct order.
 */

import { AdvancedRenderer } from '../renderer/AdvancedRenderer.js';
import { MsdControlsRenderer } from '../controls/MsdControlsRenderer.js';
import { DataSourceManager } from '../../core/data-sources/DataSourceManager.js';
import { RouterCore } from '../routing/RouterCore.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { lcardsCore } from '../../core/lcards-core.js';
import { deepMerge } from '../../core/config-manager/merge-helpers.js';

// Import animation system components
// AnimationManager now imported as shared singleton from lcardsCore

import { BaseService } from '../../core/BaseService.js';

export class MsdCardCoordinator extends BaseService {
  constructor() {
    super();
    // Initialize core managers
    this.themeManager = null; // Will be set to shared core ThemeManager in initializeSystemsWithPacksFirst

    this.stylePresetManager = null; // Will be set to shared core StylePresetManager

    this.dataSourceManager = null;
    this.renderer = null;
    this.controlsRenderer = null;
    this.router = null;
    this.animationManager = null; // Animation system
    this._renderTimeout = null;
    this._reRenderCallback = null;
    this._queuedReRender = false; // Flag for queued renders
    this.mergedConfig = null; // Store for entity change handler

    // Single source of truth for HASS
    this._hass = null;

    this.styleResolver = null;

    // Render progress tracking with automatic queue execution
    this._internalRenderInProgress = false;
    Object.defineProperty(this, '_renderInProgress', {
      get() {
        return this._internalRenderInProgress;
      },
      set(value) {
        const oldValue = this._internalRenderInProgress;
        this._internalRenderInProgress = value;

        // CRITICAL FIX: Execute queued render when render completes (true → false)
        if (oldValue === true && value === false && this._queuedReRender) {
          lcardsLog.trace('[MsdCardCoordinator] 🔄 Executing queued re-render (render completed)');
          this._queuedReRender = false;

          setTimeout(() => {
            if (!this._internalRenderInProgress && this._reRenderCallback) {
              lcardsLog.trace('[MsdCardCoordinator] 🚀 Executing queued re-render callback');
              try {
                this._reRenderCallback();
              } catch (error) {
                lcardsLog.error('[MsdCardCoordinator] ❌ Queued re-render failed:', error);
              }
            }
          }, 50);
        }
      }
    });

    // DEPRECATED: Overlay renderer registry has been removed
    // Old pattern: Custom overlay renderer classes (ButtonOverlay, the old chart overlay renderer, etc.)
    // New pattern: Unified card overlays (LCARdS cards, HA cards) handle their own lifecycle
    // No registry needed - all overlays use MsdControlsRenderer for embedding
  }

  /**
   * Initialize systems with pack defaults loading FIRST
   * This ensures defaults are available before any overlay processing
   *
   * Now uses global core managers (no local pack loading)
   */
  async initializeSystemsWithPacksFirst(mergedConfig, mountEl, hass) {
    lcardsLog.trace('[MsdCardCoordinator] 🚀 Enhanced initialization: using global core managers');

    // Store config and HASS context immediately
    this.mergedConfig = mergedConfig;
    this._hass = hass;

    // Use shared core ThemeManager singleton (real MSD class)
    lcardsLog.trace('[MsdCardCoordinator] 🔗 Using shared core ThemeManager singleton');
    if (!lcardsCore.themeManager) {
      throw new Error('lcardsCore.themeManager is null - core not initialized?');
    }
    this.themeManager = lcardsCore.themeManager;

    // Theme system already initialized by core - just verify
    lcardsLog.trace('[MsdCardCoordinator] 🎨 Initializing theme system');

    const activeTheme = this.themeManager.getActiveTheme();
    if (!activeTheme) {
      lcardsLog.warn('[MsdCardCoordinator] ⚠️ No active theme - theme system may not be ready');
    }

    // Log theme provenance
    lcardsLog.debug('[MsdCardCoordinator] ✅ Theme system ready');

    // Store in global namespace for access by overlays
    if (typeof window !== 'undefined') {
      window.lcards = window.lcards || {};
      // Compatibility shim — renderers that predate core.themeManager read from here. Remove when all callers migrated.
      window.lcards.theme = this.themeManager;
      window.lcards.debug.msd.themeProvenance = mergedConfig.__provenance?.theme;
    }

    // Initialize other critical systems that overlays might need
    lcardsLog.trace('[MsdCardCoordinator] ⚙️ Initializing per-card systems');

    // The shared core DataSourceManager, for the validation service and the debug
    // API. Card-root data_sources are created by LCARdSCard; the core feeds it HASS.
    this.dataSourceManager = lcardsCore.dataSourceManager || null;

    // Use shared StylePresetManager singleton from lcardsCore (already initialized by core)
    if (!lcardsCore.stylePresetManager) {
      throw new Error('lcardsCore.stylePresetManager is null - core not initialized?');
    }
    this.stylePresetManager = lcardsCore.stylePresetManager;

    // Verify it's initialized (should already be done by core)
    if (!this.stylePresetManager.initialized) {
      lcardsLog.warn('[MsdCardCoordinator] ⚠️ StylePresetManager not initialized - this should not happen');
    }

    lcardsLog.trace('[MsdCardCoordinator] ✅ Connected to core singletons', {
      theme: !!this.themeManager,
      stylePresets: !!this.stylePresetManager,
      dataSourceManager: !!this.dataSourceManager
    });

    lcardsLog.trace('[MsdCardCoordinator] ✅ Critical systems ready for overlay processing');
  }

  /**
   * Complete systems initialization after card model is built
   * This is the second phase that happens after overlays can safely be processed
   */
  async completeSystems(mergedConfig, cardModel, mountEl, hass, isEditMode = false) {
    lcardsLog.trace('[MsdCardCoordinator] 🔧 Completing systems initialization');

    // REMOVED: RulesEngine setup - now handled by card via _registerOverlayForRules()
    // The MSD card registers its overlays with the core rulesManager singleton,
    // which evaluates rules globally and notifies cards via callbacks.
    // This matches the pattern used by all other LCARdS cards (button, slider, etc.)

    // REMOVED: RulesEngine callback setup - now handled by core rulesManager singleton
    // MSD card registers overlays via _registerOverlayForRules() and receives callbacks

    // Initialize rendering systems
    // Pass channels from msd.channels into routing config for RouterCore
    const routingConfig = {
      ...mergedConfig.routing,
      channels: mergedConfig.channels  // Add channels from msd root level
    };
    this.router = new RouterCore(routingConfig, cardModel.anchors, cardModel.viewBox);
    this.renderer = new AdvancedRenderer(mountEl, this.router, this); // Pass 'this' as systemsManager
    this.controlsRenderer = new MsdControlsRenderer(this.renderer, mergedConfig, isEditMode);

    // Set HASS context on controls renderer immediately if available
    if (this._hass && this.controlsRenderer) {
      lcardsLog.trace('[MsdCardCoordinator] Setting initial HASS context on controls renderer');
      this.controlsRenderer.setHass(this._hass);
    }

    // Use the shared AnimationManager from lcardsCore
    if (!lcardsCore.animationManager) {
      throw new Error('lcardsCore.animationManager is null - core not initialized?');
    }
    this.animationManager = lcardsCore.animationManager;

    // Register MSD panels with global HUD if card GUID is available
    const _self = /** @type {any} */ (this);
    if (_self._cardGuid) {
      _self._registerMsdPanelsWithHud(_self._cardGuid);
    }

    lcardsLog.debug('[MsdCardCoordinator] ✅ All systems initialization complete');
  }

  setReRenderCallback(callback) {
    this._reRenderCallback = callback;
  }

  // ============================================================================
  // REMOVED METHOD: _createEntityChangeHandler() - 293 lines removed
  // ============================================================================
  // This complex handler was removed and replaced by the simpler pattern below.
  //
  // What it did:
  // - Created a closure that handled entity changes with setTimeout delays (10ms, 25ms)
  // - Manually managed _originalHass and _currentHass state copies
  // - Applied template conversions and rule evaluations with multiple phases
  // - Used setTimeout hacks to sequence operations
  //
  // Replaced by:
  // - ingestHass() for full HASS updates
  // - DataSource subscriptions for real-time entity updates (primary path)
  // - RulesEngine.ingestHass() for rule evaluation
  //
  // Benefits of new architecture:
  // - Single source of truth (_hass)
  // - No setTimeout delays
  // - Cleaner separation of concerns
  // - Real-time subscriptions remain the primary update mechanism
  // ============================================================================


  // ============================================================================
  // REMOVED METHODS: setOriginalHass(), getCurrentHass(), getOriginalHass()
  // ============================================================================
  // These methods held multiple HASS copies which caused state sync issues.
  //
  // setOriginalHass(hass) - Set original HASS copy
  // getCurrentHass() - Get working HASS copy
  // getOriginalHass() - Get pristine HASS copy
  //
  // Replaced by:
  // - ingestHass(hass) - Single entry point for HASS updates
  // - getHass() - Single source getter
  // ============================================================================
  // REMOVED: _instrumentRulesEngine - RulesEngine now managed by core singleton
  // Performance tracking should be added to core rulesManager if needed globally

  async destroy() {



    // The DataSourceManager is the shared core singleton: never destroy it from a
    // card (an MSD disconnect, such as edit mode or a view change, would stop every
    // data source on the page).
    // MsdControlsRenderer names its teardown cleanup() (it used to be called as destroy() and never ran)
    if (this.controlsRenderer && typeof (/** @type {any} */ (this.controlsRenderer)).cleanup === 'function') {
      try {
        (/** @type {any} */ (this.controlsRenderer)).cleanup();
      } catch (error) {
        lcardsLog.warn('[MsdCardCoordinator] Controls renderer cleanup error:', error);
      }
    }
    if (this.renderer && typeof (/** @type {any} */ (this.renderer)).destroy === 'function') {
      (/** @type {any} */ (this.renderer)).destroy();
    }

    if (this.styleResolver) {
      try {
        this.styleResolver.invalidateCache('overlay');
        lcardsLog.trace('[MsdCardCoordinator] StyleResolver overlay cache invalidated');
      } catch (error) {
        lcardsLog.error('[MsdCardCoordinator] StyleResolver cleanup error:', error);
      }
    }

    // Clear timeouts and callbacks
    if (this._renderTimeout) {
      clearTimeout(this._renderTimeout);
      this._renderTimeout = null;
    }
    this._reRenderCallback = null;

    // Clear per-card references only
    this.mountElement = null;
    this.cardModel = null;
    this.styleResolver = null;
    this.renderer = null;
    this.controlsRenderer = null;
    this.router = null;

    // DO NOT null singleton references - they are shared across all cards!
    // These remain accessible from window.lcards.core for other cards:
    // - this.dataSourceManager
    // - this.rulesEngine
    // - this.themeManager
    // - this.animationManager
    // - this.stylePresetManager

    // Remove global references
    if (typeof window !== 'undefined' && window.lcards.debug.msd) {
      delete window.lcards.debug.msd.pipelineInstance;
      delete window.lcards.debug.msd.systemsManager;
    }
  }

  // Public API methods - now exclusively using DataSourceManager
  updateEntities(map) {
    if (!map || typeof map !== 'object') return;

    lcardsLog.debug('[MsdCardCoordinator] Manual entity updates not supported in DataSources system');
    lcardsLog.warn('[MsdCardCoordinator] Use direct HASS state updates instead of manual entity updates');
  }

  // Entity API methods using DataSourceManager
  listEntities() {
    return this.dataSourceManager ? this.dataSourceManager.listIds() : [];
  }

  getEntity(id) {
    return this.dataSourceManager ? this.dataSourceManager.getEntity(id) : null;
  }

  // ============================================================================
  // REMOVED METHOD: setupDirectHassSubscription() - ~200 lines removed
  // ============================================================================
  // This method was removed and replaced by the simpler pattern below.
  //
  // What it did:
  // - Set up WebSocket subscription to state_changed events
  // - Manually updated _originalHass and _currentHass on every entity change
  // - Forwarded HASS to controls for control entities
  // - Created duplicate update path alongside DataSource subscriptions
  //
  // Replaced by:
  // - DataSource subscriptions handle real-time entity updates (primary path)
  // - ingestHass() handles full HASS refreshes (initialization, reconnection)
  // - Single source of truth in _hass property
  // ============================================================================

  /**
   * Set up global HUD interface (placeholder for future implementation)
   * @private
   */
  // Rules are now evaluated by core rulesManager singleton
  // MSD card receives callbacks via _onRulePatchesChanged() when rules affect it
  // Entity change tracking and dirty marking handled by core RulesEngine._handleRuleEntityChange()

  // ============================================================================
  // INCREMENTAL UPDATE SYSTEM
  // ============================================================================



  /**
   * Find overlay configuration by ID
   * @private
   * @param {string} overlayId - Overlay ID
   * @returns {Object|null} Overlay config or null
   */
  _findOverlayById(overlayId) {
    const resolvedModel = (/** @type {any} */ (this)).modelBuilder?.getResolvedModel?.();
    if (!resolvedModel?.overlays) return null;

    return resolvedModel.overlays.find(o => o.id === overlayId) || null;
  }

  /**
   * Apply base_svg filter update from rule
   * @param {Object} baseSvgConfig - base_svg configuration from rule.apply.base_svg
   * @private
   */
  async _applyBaseSvgUpdate(baseSvgConfig) {
    if (!baseSvgConfig) return;

    try {
      // Find the base SVG content group (not the root SVG element)
      const mountEl = this.renderer?.mountEl;

      lcardsLog.debug('[MsdCardCoordinator] 🔍 Searching for base content group:', {
        hasMountEl: !!mountEl,
        mountElTag: mountEl?.tagName,
        svgExists: !!mountEl?.querySelector('svg'),
        allSvgGroups: Array.from(mountEl?.querySelectorAll('svg g') || []).map(g => g.id).filter(id => id)
      });

      const baseSvgElement = /** @type {SVGElement | null} */ (mountEl?.querySelector('#__msd-base-content') ?? null);

      if (!baseSvgElement) {
        lcardsLog.warn('[MsdCardCoordinator] Cannot update base SVG filters - base content group not found');
        lcardsLog.debug('[MsdCardCoordinator] Available groups in SVG:',
          Array.from(mountEl?.querySelectorAll('svg g') || []).map(g => ({
            id: g.id,
            tagName: g.tagName
          }))
        );
        return;
      }

      lcardsLog.debug('[MsdCardCoordinator] ✅ Found base content group:', {
        id: baseSvgElement.id,
        tagName: baseSvgElement.tagName
      });

      // Resolve filters
      let filters = null;

      if (baseSvgConfig.filters) {
        // If filters is an array (new format), use it directly
        if (Array.isArray(baseSvgConfig.filters)) {
          filters = baseSvgConfig.filters;
          lcardsLog.debug('[MsdCardCoordinator] Using array-based filters:', filters);
        } else {
          // Legacy object format
          filters = { ...baseSvgConfig.filters };
        }
      }

      // Check if this is a clear/remove operation (empty filters)
      const isClearOperation = filters && (
                                 (Array.isArray(filters) && filters.length === 0) ||
                                 (!Array.isArray(filters) && Object.keys(filters).length === 0)
                               );

      const transition = baseSvgConfig.transition ?? 1000; // Default 1s; 0 switches at once

      if (isClearOperation || !filters) {
        // Clear filters (remove all filtering)
        const { clearBaseSvgFilters } = await import('../utils/BaseSvgFilters.js');
        clearBaseSvgFilters(baseSvgElement, transition);
        lcardsLog.debug(`[MsdCardCoordinator] ✅ Cleared base SVG filters`);
        return;
      }

      // Apply the filters with transition
      const { transitionBaseSvgFilters } = await import('../utils/BaseSvgFilters.js');
      await transitionBaseSvgFilters(baseSvgElement, filters, transition);

      lcardsLog.debug(`[MsdCardCoordinator] ✅ Applied base SVG filters:`, filters);
    } catch (error) {
      lcardsLog.error('[MsdCardCoordinator] Failed to apply base SVG filter update:', error);
    }
  }

  /**
   * Schedule a full re-render with proper queuing
   * @private
   */
  _scheduleFullReRender() {
    lcardsLog.debug('[MsdCardCoordinator] 📅 SCHEDULED full re-render (100ms delay)');

    if (this._renderTimeout) {
      lcardsLog.debug('[MsdCardCoordinator] ⏰ Clearing existing render timeout');
      clearTimeout(this._renderTimeout);
    }

    // Safe re-render for data source changes
    this._renderTimeout = setTimeout(() => {
      if (this._reRenderCallback && !this._renderInProgress) {
        try {
          this._renderInProgress = true;
          lcardsLog.debug('[MsdCardCoordinator] 🚀 EXECUTING full re-render from rule change timeout');
          this._reRenderCallback();
        } catch (error) {
          lcardsLog.error('[MsdCardCoordinator] ❌ Re-render FAILED in entity change handler:', error);
        } finally {
          this._renderInProgress = false;
        }
      } else {
        lcardsLog.warn('[MsdCardCoordinator] ⚠️ Re-render NOT triggered:', {
          hasCallback: !!this._reRenderCallback,
          renderInProgress: this._renderInProgress
        });
      }
      this._renderTimeout = null;
    }, 100);
  }

  /**
   * Update text overlays when DataSource entities change
   * @param {Array} changedIds - Entity IDs that changed
   * @private
   */

  // REMOVED METHOD: _updateTextOverlaysForDataSourceChanges
  // Deprecated: text overlays have been replaced by LCARdS cards.

  // REMOVED METHOD: _findDataSourceForEntity
  // Was only used by _updateTextOverlaysForDataSourceChanges.

  // ============================================================================
  // HASS Management Methods
  // ============================================================================

  /**
   * Ingest fresh HASS and propagate to all systems in correct order.
   * Single source of truth for HASS within the MSD pipeline.
   * @param {Object} hass - Home Assistant state object
   */
  ingestHass(hass) {
    if (!hass || !hass.states) {
      lcardsLog.warn('[MsdCardCoordinator] ingestHass: Invalid HASS provided');
      return;
    }

    // (no entity count: counting enumerates hass.states, see utils/hass-states.js)
    lcardsLog.debug('[MsdCardCoordinator] 📥 ingestHass: Ingesting fresh HASS:', {
      timestamp: new Date().toISOString()
    });

    // Store in single source of truth
    this._hass = hass;

    // Propagate to subsystems in correct order
    this._propagateHassToSystems(hass);
  }

  /**
   * Propagate HASS to subsystems in correct order.
   * Controls first, then lines with entity-bound colours (the DataSourceManager
   * and RulesEngine get HASS from the core).
   * @private
   */
  _propagateHassToSystems(hass) {
    lcardsLog.debug('[MsdCardCoordinator] 🔄 _propagateHassToSystems: Starting ordered propagation');

    // 1. The shared DataSourceManager gets HASS from the core (LCARdSCore.ingestHass)


    // The core rulesManager receives HASS updates automatically and evaluates rules globally
    // MSD overlays are registered via _registerOverlayForRules() and receive callbacks

    // 3. Controls third (direct HASS access)
    if (this.controlsRenderer) {
      lcardsLog.debug('[MsdCardCoordinator] 🎮 Propagating to Controls');
      this.controlsRenderer.setHass(hass);
    } else {
      lcardsLog.debug('[MsdCardCoordinator] ⏭️ Controls not ready');
    }

    // 3b. Lines with an entity-bound state-color have no subscription of their own
    // (unlike controls/DataSource/Rules-Engine-tracked overlays) — re-resolve and
    // DOM-patch them directly on every HASS update.
    if (this.renderer && typeof this.renderer.updateLineEntityColors === 'function') {
      this.renderer.updateLineEntityColors(hass);
    }

    lcardsLog.debug('[MsdCardCoordinator] ✅ _propagateHassToSystems: Propagation complete');
  }

  /**
   * Get current HASS (single source of truth).
   * @returns {Object} Current Home Assistant state
   */
  getHass() {
    return this._hass;
  }

  /**
   * Get the resolved model from ModelBuilder
   * @returns {Object} Resolved model with overlays
   */
  getResolvedModel() {
    return (/** @type {any} */ (this)).modelBuilder?.getResolvedModel();
  }
}

// CLEANUP NOTE: Text overlays have been removed and replaced by LCARdS cards
// All overlay-specific update logic has been removed as LCARdS cards handle
// their own lifecycle and updates.

