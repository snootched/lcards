/**
 * TriggerManager - Handles animation triggers for a single overlay
 *
 * Responsibilities:
 * - Register an overlay's animations by trigger
 * - Set up the one reactive trigger it owns, on_entity_change: entity
 *   subscriptions, and `while` animations that start and stop with a condition
 * - Cleanup resources on destroy
 *
 * Not handled here:
 * - on_load: fired by AnimationManager when the overlay is rendered
 * - on_show: fired by AnimationManager each time the card is attached
 * - on_tap, on_hold, on_double_tap, on_hover, on_leave, on_press, on_release,
 *   on_denied (POINTER_TRIGGERS): the card's own event
 *   handlers (ActionHelpers / the card's action setup) play them
 * - on_datasource_change, on_state_change: accepted, no listener (logged)
 */

import { lcardsLog } from '../../utils/lcards-logging.js';
import { compareNumericBounds } from '../../utils/comparison-utils.js';

/**
 * Triggers the card's own gesture and action handling fires (LCARdSActionHandler,
 * button segments), not a TriggerManager listener: a pointer or an action starts them.
 * on_press / on_release: the finger lands and lifts (or the press is cancelled);
 * on_denied: an action could not run (an unavailable entity, or Home Assistant refused it).
 * on_accepted: Home Assistant took a keypad's entry (the keypad card fires it on its readout).
 */
export const POINTER_TRIGGERS = new Set(['on_tap', 'on_hold', 'on_double_tap', 'on_hover', 'on_leave', 'on_press', 'on_release', 'on_denied', 'on_accepted']);

export class TriggerManager {
  constructor(overlayId, element, animationManager) {
    this.overlayId = overlayId;
    this.element = element;
    this.animationManager = animationManager;

    // Maps trigger type to animation definitions
    this.registrations = new Map(); // trigger -> animDef[]

    // Maps trigger type to cleanup function
    this.listeners = new Map(); // trigger -> cleanup function

    // Tracks looping animations with a 'while' condition that are currently playing
    this._whileActiveAnims = new Set(); // Set<animDef references>

    /** @type {boolean} Set by AnimationManager when recreating a scope that had active while-animations */
    this._isRecreation = false;
    /** The scope is being rebuilt (a re-render), not set up for the first time */
    this._isRebuild = false;

    /** @type {boolean} Set to true in destroy() — guards deferred callbacks after teardown */
    this._destroyed = false;

    /** @type {Set<string>} Triggers whose setupTriggerListener() has already run.
     *  Guards finalizeRegistrations() against duplicate entity subscriptions /
     *  duplicate check_on_load firing if it is ever invoked more than once. */
    this._triggerListenersSetup = new Set();

    lcardsLog.debug(`[TriggerManager] Created for overlay: ${overlayId}`);
  }

  /**
   * Register an animation with a specific trigger
   *
   * @param {string} trigger - Trigger type (on_load, on_tap, etc.)
   * @param {Object} animDef - Animation definition
   */
  register(trigger, animDef) {
    // Initialize registration array for this trigger if needed
    if (!this.registrations.has(trigger)) {
      this.registrations.set(trigger, []);
    }

    // Add animation definition to this trigger
    this.registrations.get(trigger).push(animDef);

    // NOTE: listener setup intentionally deferred — see finalizeRegistrations().
    // register() is called repeatedly inside batch loops. Setting up the trigger
    // listener here, on the first call for a trigger, used to run
    // on_entity_change's synchronous check_on_load pass against a
    // partially-populated registrations array — before later entries sharing the
    // same trigger (e.g. multiple `while`-gated on_entity_change entries for the
    // same entity) were pushed, so only the first-registered entry's `while`
    // condition was ever evaluated (#386). Callers MUST call
    // finalizeRegistrations() once after their full batch of register() calls.
    lcardsLog.debug(`[TriggerManager] Registered animation for ${this.overlayId} on trigger: ${trigger}`);
  }

  /**
   * Finalize a batch of register() calls: set up the trigger listener for every
   * distinct trigger currently in `this.registrations`, exactly once per trigger
   * for the lifetime of this TriggerManager instance. Must be called once, after
   * the full batch of register() calls for a given render/registration pass
   * completes, so that setupTriggerListener() — and, for on_entity_change, its
   * synchronous check_on_load pass — sees every animDef registered for that
   * trigger, not just the first one pushed (#386).
   *
   * Idempotent: safe to call multiple times, and a no-op when there are zero
   * registrations (e.g. an overlay with no on_entity_change entries at all).
   */
  finalizeRegistrations() {
    this.registrations.forEach((_animDefs, trigger) => {
      // on_load is fired immediately by AnimationManager.registerAnimation(),
      // not via setupTriggerListener() — register() always excluded it too.
      if (trigger === 'on_load') return;
      if (this._triggerListenersSetup.has(trigger)) return;
      this._triggerListenersSetup.add(trigger);
      this.setupTriggerListener(trigger);
    });
  }

  /**
   * Setup event listener for a specific trigger type
   *
   * @param {string} trigger - Trigger type
   */
  setupTriggerListener(trigger) {
    // Interactive triggers (tap, hold, hover, leave, double_tap) are handled by the card
    // For segments, these are triggered directly via playSegmentAnimation from the card's event handlers
    if (POINTER_TRIGGERS.has(trigger)) {
      lcardsLog.debug(`[TriggerManager] ${trigger} handled by card event handlers (skipping)`);
      return;
    }

    // Entity state change triggers - setup entity subscription
    if (trigger === 'on_entity_change') {
      this._setupEntityChangeListeners();
      return;
    }

    switch(trigger) {
      case 'on_show':
        // Fired by AnimationManager each time the card is attached (_maybeFireOnShow)
        break;

      case 'on_datasource_change':
        // Handled by AnimationManager via DataSourceManager subscriptions
        lcardsLog.debug(`[TriggerManager] on_datasource_change will be handled by AnimationManager`);
        break;

      case 'on_state_change':
                // Phase 2: Will be handled by AnimationManager via HA state subscriptions
        lcardsLog.debug(`[TriggerManager] on_state_change will be handled by AnimationManager (Phase 2)`);
        break;

      default:
        lcardsLog.warn(`[TriggerManager] Unknown trigger type: ${trigger}`);
    }
  }

  /**
   * Setup entity change listeners for all on_entity_change animations
   * @private
   */
  _setupEntityChangeListeners() {
    lcardsLog.debug(`[TriggerManager] 🔍 _setupEntityChangeListeners called for overlay: ${this.overlayId}`);

    const animations = this.registrations.get('on_entity_change');
    if (!animations || animations.length === 0) {
      lcardsLog.debug(`[TriggerManager] No on_entity_change animations to setup for: ${this.overlayId}`);
      return;
    }

    lcardsLog.debug(`[TriggerManager] Found ${animations.length} on_entity_change animations for ${this.overlayId}`);

    const systemsManager = this.animationManager?.systemsManager;
    if (!systemsManager) {
      lcardsLog.warn('[TriggerManager] Cannot setup entity change listeners - no SystemsManager');
      return;
    }

    if (!this._entitySubscriptions) {
      this._entitySubscriptions = [];
    }

    const subscribedEntities = new Set();

    animations.forEach(animDef => {
      const entityId = animDef.entity;
      if (!entityId) {
        lcardsLog.warn(`[TriggerManager] on_entity_change animation missing 'entity' for overlay: ${this.overlayId}`);
        return;
      }
      if (subscribedEntities.has(entityId)) return;
      subscribedEntities.add(entityId);

      const unsubscribe = systemsManager.subscribeToEntity(entityId, (changedEntityId, newState, oldState) => {
        lcardsLog.trace(`[TriggerManager] Entity change: ${changedEntityId} (overlay: ${this.overlayId})`);

        animations.forEach(anim => {
          if (anim.entity !== changedEntityId) return;

          const newValue = this._resolveEntityValue(anim, newState);
          const oldValue = this._resolveEntityValue(anim, oldState);

          // --- While-lifecycle path ---
          // When 'while' is present it always gates the animation — the while-block
          // always returns so the fire-and-forget path below is never reached.
          // _whileActiveAnims tracking and falling-edge stop apply unconditionally
          // so the animation always stops when the condition clears, regardless of
          // whether loop is truthy.
          if (anim.while) {
            const condMet  = this._evaluateWhileCondition(anim, newValue);
            const isActive = this._whileActiveAnims.has(anim);

            if (condMet) {
              if (!isActive) {
                // oldState === null means this is the very first ingestHass on page
                // load: HA reports every entity as "changed" from nothing.  We
                // always suppress the direct subscription path here — the
                // check_on_load block below is the proper gate for initial-load
                // evaluation.  Default is to check on load (check_on_load: true);
                // set check_on_load: false to suppress animation until the next
                // real state transition.
                if (oldState === null) {
                  lcardsLog.debug(`[TriggerManager] while-start suppressed on initial load for ${changedEntityId} — handled by check_on_load block`);
                  return;
                }
                // Respect from_state/to_state fire gates when starting for the first time
                const fromOk = anim.from_state === undefined || String(oldValue) === String(anim.from_state);
                const toOk   = anim.to_state   === undefined || String(newValue) === String(anim.to_state);
                if (fromOk && toOk) {
                  this._whileActiveAnims.add(anim);
                  lcardsLog.debug(`[TriggerManager] 🎬 while-start: ${this.overlayId}, entity: ${changedEntityId}`);
                  this.animationManager.playAnimation(this.overlayId, anim);
                }
              }
              // Already active → loop continues, nothing to do
            } else if (isActive) {
              this._whileActiveAnims.delete(anim);
              lcardsLog.debug(`[TriggerManager] ⏹️ while-stop: ${this.overlayId}, entity: ${changedEntityId}`);
              this.animationManager.stopAnimations(this.overlayId, 'on_entity_change', anim);
            }
            return; // while-path fully handled — never fall through to fire-and-forget
          }

          // --- Fire-and-forget path ---
          // from_state / to_state describe a transition: an update that keeps the
          // value (an attribute or context change, a re-sent state) is not one.
          // Without this a `to_state: red_alert` ramp restarted on every such
          // update while in red alert, and the matching `from_state: red_alert`
          // ramp-down fired and cancelled it.
          if ((anim.from_state !== undefined || anim.to_state !== undefined) && oldState &&
              String(oldValue) === String(newValue)) {
            return;
          }
          if (anim.from_state !== undefined) {
            if (!oldState || String(oldValue) !== String(anim.from_state)) {
              lcardsLog.trace(`[TriggerManager] from_state mismatch: expected ${anim.from_state}, got ${oldValue ?? 'unavailable'}`);
              return;
            }
          }
          if (anim.to_state !== undefined && String(newValue) !== String(anim.to_state)) {
            lcardsLog.trace(`[TriggerManager] to_state mismatch: expected ${anim.to_state}, got ${newValue ?? 'unavailable'}`);
            return;
          }

          lcardsLog.debug(`[TriggerManager] 🎬 Triggering animation for ${this.overlayId} on entity change: ${changedEntityId}`);
          this.animationManager.playAnimation(this.overlayId, anim);
        });
      });

      this._entitySubscriptions?.push(unsubscribe);
      lcardsLog.debug(`[TriggerManager] ✅ Subscribed to entity: ${entityId} for overlay: ${this.overlayId}`);
    });

    // Recreation re-seed: when the scope is being recreated (e.g. SVG re-rendered
    // due to entity-state-driven style change), restore any while+loop animation
    // that was running before the old scope was torn down. This is the sole
    // authority for the recreation case — check_on_load below is gated off
    // whenever _isRecreation is true so the two blocks never race each other
    // (check_on_load reads the entity cache synchronously, before _updateHass has
    // settled it for this tick, which previously caused it to incorrectly
    // restart an animation whose while-condition had just cleared).
    if (this._isRecreation) {
      // Defer the re-seed to run AFTER _updateHass has updated the entity cache and
      // notified subscribers.  The Lit render microtask (which calls this code) is
      // queued BEFORE the _updateHass microtask, so a Promise.resolve().then() queued
      // here runs AFTER _updateHass — meaning getEntityState() returns the correct
      // current state and we don't falsely restart an animation whose condition just
      // cleared on the same tick as the re-render.
      Promise.resolve().then(() => {
        if (this._destroyed) return;
        animations.forEach(anim => {
          if (!anim.while) return;
          const entityId = anim.entity;
          if (!entityId) return;
          const currentState = systemsManager.getEntityState?.(entityId);
          if (!currentState) return;
          const currentValue = this._resolveEntityValue(anim, currentState);
          const condMet = this._evaluateWhileCondition(anim, currentValue);
          if (condMet && !this._whileActiveAnims.has(anim)) {
            this._whileActiveAnims.add(anim);
            lcardsLog.debug(`[TriggerManager] 🔄 Recreation re-seed: while condition met for ${entityId}, restarting animation`);
            this.animationManager.playAnimation(this.overlayId, anim);
          } else {
            lcardsLog.debug(`[TriggerManager] 🔄 Recreation re-seed: while condition NOT met for ${entityId} — not starting`);
          }
        });
      });
    }

    // check_on_load: evaluate against current state immediately. Only meaningful
    // for genuine first-time scope setup — skipped entirely on recreation, where
    // the deferred re-seed block above is the sole authority (see comment there).
    if (!this._isRecreation) {
      animations.forEach(anim => {
        // Default is to check on load (check_on_load defaults to true).
        // Only skip when the user has explicitly opted out with check_on_load: false.
        if (anim.check_on_load === false) return;

        const entityId = anim.entity;
        if (!entityId) return;

        const currentState = systemsManager.getEntityState?.(entityId);
        if (!currentState) {
          lcardsLog.debug(`[TriggerManager] check_on_load: no current state for ${entityId}`);
          return;
        }

        const currentValue = this._resolveEntityValue(anim, currentState);
        lcardsLog.debug(`[TriggerManager] check_on_load: entity=${entityId} value=${currentValue} (attribute: ${anim.attribute ?? 'state'})`);

        // While condition: evaluate immediately — gate applies regardless of loop setting
        if (anim.while) {
          const condMet = this._evaluateWhileCondition(anim, currentValue);
          if (condMet) {
            if (!this._whileActiveAnims.has(anim)) {
              this._whileActiveAnims.add(anim);
              lcardsLog.debug(`[TriggerManager] 🎬 check_on_load while-start: ${entityId} condition already met`);
              this.animationManager.playAnimation(this.overlayId, anim);
            }
          } else {
            lcardsLog.debug(`[TriggerManager] check_on_load while: condition NOT met for ${entityId} — not starting`);
          }
          return;
        }

        // Fire-and-forget runs on the first setup only. On a rebuild (a re-render)
        // the AnimationManager carry-over keeps or replays what was running;
        // firing again here restarted a running `to_state` ramp on every
        // re-render, and fired every `from_state` animation.
        if (this._isRebuild) return;
        // from_state needs a prior state, which a load does not have
        if (anim.from_state !== undefined) return;
        if (anim.to_state !== undefined && String(currentValue) !== String(anim.to_state)) {
          lcardsLog.debug(`[TriggerManager] check_on_load: to_state mismatch for ${entityId} \u2014 expected ${anim.to_state}, got ${currentValue}`);
          return;
        }

        lcardsLog.debug(`[TriggerManager] 🎬 check_on_load: triggering for ${this.overlayId} \u2014 ${entityId}=${currentValue}`);
        this.animationManager.playAnimation(this.overlayId, anim);
      });
    }
  }

  /**
   * Resolve the value to compare for an animation, respecting the top-level
   * 'attribute' field and the virtual 'brightness_pct' attribute.
   *
   * @param {Object} anim      - Animation definition (may have .attribute)
   * @param {Object} stateObj  - HA entity state object { state, attributes }
   * @returns {string|number|undefined}
   */
  _resolveEntityValue(anim, stateObj) {
    if (!stateObj) return undefined;
    const attr = anim.attribute;
    if (!attr) return stateObj.state;
    if (attr === 'brightness_pct') {
      const b = stateObj.attributes?.brightness;
      return b !== undefined ? Math.round(b / 2.55) : undefined;
    }
    return stateObj.attributes?.[attr];
  }

  /**
   * Evaluate a 'while' condition block against a resolved entity value.
   *
   * Supported keys:
   *   state     {string}  — value equals this (used alone)
   *   not_state {string}  — value does not equal this (used alone)
   *   above     {number}  — numeric value > threshold
   *   at_least  {number}  — numeric value >= threshold
   *   below     {number}  — numeric value < threshold
   *   at_most   {number}  — numeric value <= threshold
   *
   * The 4 numeric keys AND-combine when multiple are present, e.g.
   * `{ at_least: 20, at_most: 80 }` expresses an inclusive range and
   * `{ above: 20, below: 80 }` an exclusive one.
   *
   * @param {Object} anim         - Animation definition containing .while
   * @param {*}      currentValue - Resolved entity value (string or number)
   * @returns {boolean|null} true/false if condition evaluated, null if no usable condition
   */
  _evaluateWhileCondition(anim, currentValue) {
    const w = anim.while;
    if (!w || typeof w !== 'object') return null;
    if (w.state     !== undefined) return String(currentValue) === String(w.state);
    if (w.not_state !== undefined) return String(currentValue) !== String(w.not_state);
    const hasBound = w.above !== undefined || w.at_least !== undefined || w.below !== undefined || w.at_most !== undefined;
    if (hasBound) return compareNumericBounds(currentValue, w);
    lcardsLog.warn(`[TriggerManager] 'while' has no recognised key (state/not_state/above/at_least/below/at_most) for overlay: ${this.overlayId}`);
    return null;
  }

  /**
   * Get all registered triggers for this overlay
   *
   * @returns {Array<string>} Array of trigger names
   */
  getRegisteredTriggers() {
    return Array.from(this.registrations.keys());
  }

  /**
   * Get animation count for a specific trigger
   *
   * @param {string} trigger - Trigger type
   * @returns {number} Number of animations registered
   */
  getAnimationCount(trigger) {
    return (this.registrations.get(trigger) || []).length;
  }

  /**
   * Check if a specific trigger is registered
   *
   * @param {string} trigger - Trigger type
   * @returns {boolean}
   */
  hasTrigger(trigger) {
    return this.registrations.has(trigger);
  }

  /**
   * Cleanup all event listeners and resources
   */
  destroy() {
    this._destroyed = true;
    lcardsLog.debug(`[TriggerManager] 🗑️ Destroying trigger manager for ${this.overlayId}`);

    // Execute all cleanup functions
    this.listeners.forEach((cleanup, trigger) => {
      try {
        cleanup();
        lcardsLog.debug(`[TriggerManager] Cleaned up listener for trigger: ${trigger}`);
      } catch (error) {
        lcardsLog.error(`[TriggerManager] Failed to cleanup listener for ${trigger}:`, error);
      }
    });

    // Cleanup entity subscriptions
    if (this._entitySubscriptions && this._entitySubscriptions.length > 0) {
      this._entitySubscriptions.forEach(unsubscribe => {
        try {
          unsubscribe();
        } catch (error) {
          lcardsLog.error(`[TriggerManager] Failed to cleanup entity subscription:`, error);
        }
      });
      this._entitySubscriptions = [];
      lcardsLog.debug(`[TriggerManager] Cleaned up entity subscriptions`);
    }

    // Clear while-condition tracking set
    this._whileActiveAnims.clear();

    // Clear all maps
    this.listeners.clear();
    this.registrations.clear();

    // Remove cursor pointer if it was added
    if (this.element && this.element.style) {
      this.element.style.cursor = '';
    }

    lcardsLog.debug(`[TriggerManager] ✅ Trigger manager destroyed for ${this.overlayId}`);
  }
}
