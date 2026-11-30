/**
 * Core SystemsManager - Extracted Entity Tracking and State Management
 *
 * This is the extracted, simplified version of the MSD SystemsManager that focuses
 * on the core functionality needed for global card coordination:
 * - Entity state tracking and caching
 * - HASS subscription management
 * - Multi-card entity change notifications
 * - Lifecycle management
 *
 * Removed MSD-specific functionality:
 * - Rendering systems (AdvancedRenderer, MsdDebugRenderer, etc.)
 * - MSD-specific managers (RouterCore, etc.)
 * - Overlay registries and updaters
 * - Theme and style management (moved to StyleLibrary)
 *
 * @module core/systems-manager
 */

import { lcardsLog } from '../../utils/lcards-logging.js';

/**
 * Core SystemsManager for global entity state management
 *
 * Provides entity tracking, caching, and subscription services for all LCARdS cards.
 * This is the foundation that enables multiple cards to share entity state efficiently.
 */
export class CoreSystemsManager {
  constructor() {
    // Core HASS state management
    this._hass = null;
    this._entityStates = new Map(); // entityId -> state object
    this._entitySubscriptions = new Map(); // entityId -> Set<callback>

    // Card registration
    this._registeredCards = new Map(); // cardId -> { card, callbacks }
    this._cardCounter = 0;

    // ✨ NEW: Overlay registry for RulesEngine targeting
    // Maps overlay IDs to their metadata (tags, sourceCardId, element reference)
    this._overlayRegistry = new Map(); // overlayId -> { id, tags, sourceCardId, element }

    // Change notification system
    this._entityChangeListeners = new Set(); // Set<callback>
    this._pendingChanges = new Set(); // entityId
    this._changeNotificationTimeout = null;

    // Lifecycle state
    this._initialized = false;
    this._destroyed = false;

    lcardsLog.debug('[CoreSystemsManager] 🚀 Initialized');
  }

  /**
   * Initialize the systems manager with HASS instance
   *
   * @param {Object} hass - Home Assistant instance
   */
  initialize(hass) {
    if (this._initialized) {
      lcardsLog.debug('[CoreSystemsManager] Already initialized, updating HASS reference');
      this.updateHass(hass);
      return;
    }

    this._hass = hass;
    this._initialized = true;

    // The entity cache fills as entities are read (getEntityState) or
    // subscribed: hass.states is never enumerated (see updateHass)

    lcardsLog.debug('[CoreSystemsManager] Core Systems Manager initialized');
  }

  /**
   * Get current HASS instance
   * @returns {Object} Home Assistant instance
   */
  getHass() {
    return this._hass;
  }

  /**
   * Update HASS instance (called when HASS updates)
   *
   * @param {Object} hass - Updated Home Assistant instance
   */
  updateHass(hass) {
    if (!hass) {
      lcardsLog.warn('[CoreSystemsManager] Received null HASS update');
      return;
    }

    const oldHass = this._hass;
    this._hass = hass;

    // Initialize old state tracking if needed
    if (!this._oldEntityStates) {
      this._oldEntityStates = new Map();
    }

    // Detect entity state changes and preserve old states
    const changedEntities = new Set();

    if (hass.states) {
      // Only the entities something here uses: the ones read (the cache) and the
      // ones subscribed. Never enumerate hass.states: a kiosk app (Kiosk Satellite's
      // "Filter dashboard updates", on by default) watches the page's reads and
      // sends only the updates for entities the view uses, and an enumeration
      // makes it pass every entity's update instead (tablet lab, 2026-11-29). It is
      // cheaper too: a view checks its 50 entities, not 900.
      // Home Assistant keeps an entity's state object until that entity changes,
      // so the same object means no change.
      const states = hass.states;
      /** @param {string} entityId */
      const check = (entityId) => {
        const oldState = this._entityStates.get(entityId);
        const newState = states[entityId];
        if (oldState === newState) return;
        if (newState === undefined) {
          // Gone from hass.states (deleted or renamed in Home Assistant): it leaves
          // the cache and subscribers get (id, null, oldState); otherwise
          // getEntityState() kept answering with its last state forever
          if (!this._entityStates.has(entityId)) return;
          this._entityStates.delete(entityId);
          this._oldEntityStates?.set(entityId, oldState);
          changedEntities.add(entityId);
          return;
        }
        // last_changed only bumps when the state STRING transitions; last_updated
        // bumps on any change including attribute-only updates (e.g. brightness on
        // an already-"on" light). Checking last_changed alone silently drops
        // attribute-only changes: entity subscribers (on_entity_change animations
        // watching an `attribute`, e.g. brightness_pct) never fire for them.
        if (!oldState || oldState.state !== newState.state ||
            oldState.last_changed !== newState.last_changed ||
            oldState.last_updated !== newState.last_updated) {
          changedEntities.add(entityId);
          if (this._entitySubscriptions.has(entityId)) {
            lcardsLog.trace(`[CoreSystemsManager] 🔍 Tracked entity changed: ${entityId} (${oldState?.state} → ${newState.state})`);
          }
          if (oldState) this._oldEntityStates?.set(entityId, oldState);
        }
        // A new object with the same timestamps still replaces the cached one
        this._entityStates.set(entityId, newState);
      };
      for (const entityId of [...this._entityStates.keys()]) check(entityId);
      for (const entityId of this._entitySubscriptions.keys()) {
        if (!this._entityStates.has(entityId)) check(entityId);
      }
    }

    // Notify subscribers of changes
    if (changedEntities.size > 0) {
      this._notifyEntityChanges(Array.from(changedEntities));

      // All subscriber callbacks are synchronous, so old states can be
      // released immediately — no timer needed.
      changedEntities.forEach(entityId => {
        this._oldEntityStates?.delete(entityId);
      });
    }

    lcardsLog.debug(`[CoreSystemsManager] HASS updated, ${changedEntities.size} entities changed`);
  }

  /**
   * Register a card with the systems manager
   *
   * @param {string} cardId - Unique card identifier
   * @param {Object} card - Card instance
   * @param {Object} config - Card configuration
   * @returns {Object} Card context with utilities
   */
  registerCard(cardId, card, config = {}) {
    if (this._registeredCards.has(cardId)) {
      lcardsLog.warn(`[CoreSystemsManager] Card ${cardId} already registered, replacing`);
    }

    const cardContext = {
      cardId,
      card,
      config,
      entitySubscriptions: new Set(), // Track subscribed entities
      registeredAt: Date.now(),

      // Utilities for the card
      getEntityState: (entityId) => this.getEntityState(entityId),
      subscribeToEntity: (entityId, callback) => this.subscribeToEntity(entityId, callback),
      unsubscribeFromEntity: (entityId, callback) => this.unsubscribeFromEntity(entityId, callback),
      getAllEntityStates: () => this.getAllEntityStates()
    };

    this._registeredCards.set(cardId, cardContext);
    lcardsLog.debug(`[CoreSystemsManager] ✅ Registered card: ${cardId}`);

    return cardContext;
  }

  /**
   * Unregister a card and clean up its subscriptions
   *
   * @param {string} cardId - Card to unregister
   */
  unregisterCard(cardId) {
    const cardContext = this._registeredCards.get(cardId);
    if (!cardContext) {
      lcardsLog.warn(`[CoreSystemsManager] Cannot unregister unknown card: ${cardId}`);
      return;
    }

    // Clean up entity subscriptions for this card
    cardContext.entitySubscriptions.forEach(entityId => {
      const entries = this._entitySubscriptions.get(entityId);
      if (entries) {
        const filtered = entries.filter(entry => entry.cardId !== cardId);
        if (filtered.length === 0) {
          this._entitySubscriptions.delete(entityId);
        } else {
          this._entitySubscriptions.set(entityId, filtered);
        }
        lcardsLog.debug(`[CoreSystemsManager] Cleaned up entity subscription for ${entityId} from card ${cardId}`);
      }
    });

    this._registeredCards.delete(cardId);
    lcardsLog.debug(`[CoreSystemsManager] ✅ Unregistered card: ${cardId}`);
  }

  // ============================================================================
  // Overlay Registry Methods (for RulesEngine targeting)
  // ============================================================================

  /**
   * Register an overlay with the global registry
   * This allows RulesEngine to target overlays across all cards
   *
   * @param {string} overlayId - Unique overlay identifier (typically `${cardId}_${localOverlayId}`)
   * @param {Object} metadata - Overlay metadata
   * @param {string} [metadata.type] - Overlay type for categorization
   * @param {string} metadata.id - Overlay ID
   * @param {Array<string>} metadata.tags - Tags for targeting
   * @param {string} metadata.sourceCardId - Card that owns this overlay
   * @param {string} [metadata.animationScope] - The card's own AnimationManager scope id
   * @param {HTMLElement} [metadata.element] - Optional reference to overlay element
   * @param {string|null} [metadata.entity] - The target's entity, for `ha_label:` selectors
   * @param {() => (string|null|undefined)} [metadata.getEntity] - Reads the entity at match time
   *   instead (a card whose config can change while it stays registered)
   */
  registerOverlay(overlayId, metadata) {
    if (!overlayId || !metadata) {
      lcardsLog.warn('[CoreSystemsManager] Cannot register overlay without ID and metadata');
      return;
    }

    const overlayData = {
      id: overlayId,
      type: metadata.type || 'unknown',
      tags: metadata.tags || [],
      sourceCardId: metadata.sourceCardId || 'unknown',
      animationScope: metadata.animationScope || null,
      element: metadata.element || null,
      registeredAt: Date.now()
    };
    // The target's entity, read when a rule matches (`ha_label:` selectors look up its
    // Home Assistant labels); a getter so a card's later config change is seen.
    const getEntity = typeof metadata.getEntity === 'function' ? metadata.getEntity : null;
    const fixedEntity = typeof metadata.entity === 'string' && metadata.entity ? metadata.entity : null;
    Object.defineProperty(overlayData, 'entity', {
      enumerable: true,
      get: () => (getEntity ? (getEntity() || null) : fixedEntity)
    });

    this._overlayRegistry.set(overlayId, overlayData);
    lcardsLog.debug(`[CoreSystemsManager] ✅ Registered overlay: ${overlayId} with tags: [${overlayData.tags.join(', ')}]`);
  }

  /**
   * Unregister an overlay from the global registry
   *
   * @param {string} overlayId - Overlay to unregister
   */
  unregisterOverlay(overlayId) {
    if (!overlayId) return;

    const removed = this._overlayRegistry.delete(overlayId);
    if (removed) {
      lcardsLog.debug(`[CoreSystemsManager] ✅ Unregistered overlay: ${overlayId}`);
    }
  }

  /**
   * Get all registered overlays that can be targeted by rules
   * This is used by RulesEngine for selector resolution
   *
   * @returns {Array<Object>} Array of overlay metadata objects
   */
  getAllTargetableOverlays() {
    return Array.from(this._overlayRegistry.values());
  }

  /**
   * Get a specific overlay by ID
   *
   * @param {string} overlayId - Overlay to retrieve
   * @returns {Object|null} Overlay metadata or null
   */
  getOverlay(overlayId) {
    return this._overlayRegistry.get(overlayId) || null;
  }

  /**
   * Get the overlay registry for animation targeting
   * Used by RulesEngine to resolve animation targets
   *
   * @returns {Map<string, Object>} Map of overlayId -> metadata
   */
  getOverlayRegistry() {
    return this._overlayRegistry;
  }

  /**
   * Get all unique tags across all registered overlays
   * Used by editor to populate tag selector dropdown
   *
   * @returns {Array<string>} Sorted array of unique tags
   */
  getAllTags() {
    const tags = new Set();
    this._overlayRegistry.forEach(overlay => {
      if (overlay.tags && Array.isArray(overlay.tags)) {
        overlay.tags.forEach(tag => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }

  /**
   * Get all overlays registered by a specific card
   *
   * @param {string} cardId - Card to get overlays for
   * @returns {Array<Object>} Array of overlay metadata objects
   */
  getOverlaysBySource(cardId) {
    return Array.from(this._overlayRegistry.values())
      .filter(overlay => overlay.sourceCardId === cardId);
  }

  /**
   * Get all overlays with a specific tag
   *
   * @param {string} tag - Tag to filter by
   * @returns {Array<Object>} Array of overlay metadata objects
   */
  getOverlaysByTag(tag) {
    return Array.from(this._overlayRegistry.values())
      .filter(overlay => overlay.tags.includes(tag));
  }

  // ============================================================================
  // Entity State Methods
  // ============================================================================

  /**
   * Get current state for an entity
   *
   * @param {string} entityId - Entity to get state for
   * @returns {Object|null} Entity state or null if not found
   */
  getEntityState(entityId) {
    if (!entityId) return null;

    // Try cache first
    const cached = this._entityStates.get(entityId);
    if (cached) return cached;

    // Try HASS if available
    if (this._hass && this._hass.states && this._hass.states[entityId]) {
      const state = this._hass.states[entityId];
      this._entityStates.set(entityId, state);
      return state;
    }

    return null;
  }

  /**
   * Get all entity states. A full read of hass.states (an enumeration, which
   * switches off a kiosk app's per-view update filter): nothing on a dashboard
   * calls it; it stays for the card context and the console.
   *
   * @returns {Map} Map of entityId -> state
   */
  getAllEntityStates() {
    // Merge cache with live HASS state
    const allStates = new Map(this._entityStates);

    if (this._hass && this._hass.states) {
      Object.entries(this._hass.states).forEach(([entityId, state]) => {
        allStates.set(entityId, state);
      });
    }

    return allStates;
  }

  /**
   * Subscribe to entity state changes
   *
   * @param {string} entityId - Entity to monitor
   * @param {Function} callback - Called when entity changes: callback(entityId, newState, oldState)
   * @param {string|null} [cardId=null] - Optional card ID for cross-reference tracking
   * @returns {Function} Unsubscribe function
   */
  subscribeToEntity(entityId, callback, cardId = null) {
    if (!entityId || typeof callback !== 'function') {
      throw new Error('Invalid entityId or callback for subscription');
    }

    if (!this._entitySubscriptions.has(entityId)) {
      this._entitySubscriptions.set(entityId, []);
    }

    const entries = this._entitySubscriptions.get(entityId);

    // Watched from now on: cache its current state, so the next update
    // reports real changes only (updateHass checks cached and subscribed ids)
    if (!this._entityStates.has(entityId)) {
      const current = this._hass?.states?.[entityId];
      if (current) this._entityStates.set(entityId, current);
    }

    // Avoid duplicate subscription of the same function
    if (!entries.find(entry => entry.fn === callback)) {
      entries.push({ cardId, fn: callback });
    }

    // Cross-reference the entity into the card's subscription Set for cleanup tracking
    if (cardId) {
      const cardContext = this._registeredCards.get(cardId);
      if (cardContext) {
        cardContext.entitySubscriptions.add(entityId);
      }
    }

    lcardsLog.debug(`[CoreSystemsManager] ✅ Subscribed to entity: ${entityId}`);

    // Return unsubscribe function
    return () => this.unsubscribeFromEntity(entityId, callback);
  }

  /**
   * Unsubscribe from entity state changes
   *
   * @param {string} entityId - Entity to stop monitoring
   * @param {Function} callback - Callback to remove
   */
  unsubscribeFromEntity(entityId, callback) {
    const entries = this._entitySubscriptions.get(entityId);
    if (entries) {
      const filtered = entries.filter(entry => entry.fn !== callback);

      if (filtered.length === 0) {
        this._entitySubscriptions.delete(entityId);
      } else {
        this._entitySubscriptions.set(entityId, filtered);
      }

      lcardsLog.debug(`[CoreSystemsManager] ✅ Unsubscribed from entity: ${entityId}`);
    }
  }

  /**
   * Add a global entity change listener
   *
   * @param {Function} listener - Called with array of changed entity IDs
   */
  addEntityChangeListener(listener) {
    if (typeof listener !== 'function') {
      throw new Error('Entity change listener must be a function');
    }

    this._entityChangeListeners.add(listener);
    lcardsLog.debug('[CoreSystemsManager] ✅ Added entity change listener');
  }

  /**
   * Remove a global entity change listener
   *
   * @param {Function} listener - Listener to remove
   */
  removeEntityChangeListener(listener) {
    this._entityChangeListeners.delete(listener);
    lcardsLog.debug('[CoreSystemsManager] ✅ Removed entity change listener');
  }

  /**
   * Notify all subscribers of entity changes
   *
   * @param {Array<string>} entityIds - Changed entity IDs
   * @private
   */
  _notifyEntityChanges(entityIds) {
    if (entityIds.length === 0) return;

    lcardsLog.debug(`[CoreSystemsManager] 🔔 Notifying ${entityIds.length} entity changes:`, entityIds.slice(0, 5));

    // Notify individual entity subscribers
    entityIds.forEach(entityId => {
      const entries = this._entitySubscriptions.get(entityId);
      if (entries && entries.length > 0) {
        const newState = this.getEntityState(entityId);
        const oldState = this._oldEntityStates?.get(entityId) || null;
        lcardsLog.trace(`[CoreSystemsManager] 📢 Entity ${entityId} changed: ${oldState?.state} → ${newState?.state}, notifying ${entries.length} subscribers`);
        entries.forEach(entry => {
          try {
            entry.fn(entityId, newState, oldState);
          } catch (error) {
            lcardsLog.error(`[CoreSystemsManager] Error in entity subscription callback for ${entityId}:`, error);
          }
        });
      }
    });

    // Notify global change listeners
    this._entityChangeListeners.forEach(listener => {
      try {
        listener(entityIds);
      } catch (error) {
        lcardsLog.error('[CoreSystemsManager] Error in entity change listener:', error);
      }
    });

    lcardsLog.debug(`[CoreSystemsManager] ✅ Notified ${entityIds.length} entity changes`);
  }

  /**
   * Get debug information about the systems manager
   *
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    return {
      initialized: this._initialized,
      destroyed: this._destroyed,
      registeredCards: Array.from(this._registeredCards.keys()),
      totalCards: this._registeredCards.size,
      registeredOverlays: Array.from(this._overlayRegistry.keys()),
      totalOverlays: this._overlayRegistry.size,
      entityStateCount: this._entityStates.size,
      entitySubscriptionCount: this._entitySubscriptions.size,
      globalChangeListeners: this._entityChangeListeners.size,
      hasHass: !!this._hass
    };
  }

  /**
   * Destroy the systems manager and clean up resources
   */
  destroy() {
    if (this._destroyed) return;

    // Clear all subscriptions
    this._entitySubscriptions.clear();
    this._entityChangeListeners.clear();

    // Clear registered cards and overlays
    this._registeredCards.clear();
    this._overlayRegistry.clear();

    // Clear state cache
    this._entityStates.clear();

    // Clear pending operations
    if (this._changeNotificationTimeout) {
      clearTimeout(this._changeNotificationTimeout);
      this._changeNotificationTimeout = null;
    }

    this._destroyed = true;
    this._initialized = false;
    this._hass = null;

    lcardsLog.debug('[CoreSystemsManager] ✅ Destroyed');
  }
}