/**
 * AnimationManager - Central orchestrator for the MSD animation system
 *
 * Responsibilities:
 * - Manage animation scopes per overlay
 * - Register and coordinate animations with triggers
 * - Integrate with DataSourceManager for reactive animations
 * - Integrate with RulesEngine for rule-triggered animations
 * - Provide Runtime/Debug API surface
 *
 * Architecture Integration:
 * - Initialized in SystemsManager Phase 5 (after AdvancedRenderer)
 * - Leverages existing anime.js v4 integration via window.lcards.anim
 * - Works with existing preset system in lcards-anim-presets.js
 */

import { lcardsLog } from '../../utils/lcards-logging.js';
import { TriggerManager } from './TriggerManager.js';
import { BaseService } from '../BaseService.js';
import { resolveAnimCommandParams, resolveAnimParam } from './resolveAnimParams.js';
import { prefersReducedMotion, onReducedMotionChange } from '../../utils/reduced-motion.js';

export class AnimationManager extends BaseService {
  constructor(systemsManager) {
    super();
    this.systemsManager = systemsManager;

    // Core components
    this.scopes = new Map(); // overlayId -> { scope, overlay, activeAnimations, triggerManager }
    /**
     * Rule animations asked for before their card had rendered (playAnimation()):
     * started when the card's scope registers (onOverlayRendered()).
     * @type {{ overlayId: string, animDef: any, options: any, at: number }[]}
     */
    this._parkedRuleAnimations = [];
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    this._parkedRuleTimer = undefined;

    // Animation tracking
    this.activeAnimations = new Map(); // overlayId -> Set<animation instances>
    this.registeredAnimations = new Map(); // overlayId -> animation definitions[]

    // Datasource subscriptions
    this.datasourceSubscriptions = new Map(); // datasource_id -> cleanup function

    // DOM root element (for reliable queries when elements become disconnected)
    this.mountEl = null;

    // Live map_range duration tracking (Phase 10): reverse index so updateHass()
    // only has to check entities actually bound to a running looping animation's
    // duration, not diff all of hass.states. Map<entityId, Set<{overlayId, trigger}>>
    this._entityToSpeedBindings = new Map();
    // Previous hass snapshot, for detecting which entities actually changed
    // (HA always gives a fresh per-entity object reference on any change to that
    // entity, state or attribute-only alike — see home-assistant-js-websocket's
    // entities.js processEvent()).
    this._lastHass = null;

    // Stop bookkeeping (see _stopToken): a stop bumps a counter for the whole scope,
    // one trigger, or one animation definition. An instance whose playAnimation()
    // started before that stop is reverted the moment it exists, so a quick
    // mouseleave or a while-condition that clears mid-start cannot leave it running.
    /** @type {WeakMap<object, {all: number, triggers: Map<string, number>, defs: WeakMap<object, number>}>} */
    this._stopCounters = new WeakMap();
    // Animation definition each tracked instance was started from (per-animation stop)
    /** @type {WeakMap<object, object>} */
    this._instanceDefs = new WeakMap();

    // State
    this.initialized = false;

    // Reduced motion switched on while animations run: settle them (see
    // _settleForReducedMotion). Switching it off needs nothing: the next trigger plays.
    /** @type {(() => void)|null} */
    this._unsubscribeReducedMotion = onReducedMotionChange((reduced) => {
      if (reduced) this._settleAllForReducedMotion();
    });

    lcardsLog.debug('[AnimationManager] Created');
  }

  /**
   * Under prefers-reduced-motion an animation does not play: a finite one jumps to
   * its end frame (complete(), so entrance and on_show animations still leave the
   * content visible and onComplete still fires), a looping one is reverted to its
   * pre-animation state. CSS keyframe handles (march) and anything else without a
   * finite iteration count count as looping.
   * @param {any} instance - anime.js animation/timeline or LCARdS CSS animation handle
   * @private
   */
  _settleForReducedMotion(instance) {
    try {
      const finite = typeof instance.complete === 'function' && Number.isFinite(instance.iterationCount);
      if (finite) instance.complete();
      else if (typeof instance.revert === 'function') instance.revert();
      else instance.pause?.();
    } catch (error) {
      lcardsLog.warn('[AnimationManager] Error settling animation for reduced motion:', error);
    }
  }

  /**
   * Settle every tracked running animation in every scope (reduced motion turned on).
   * @private
   */
  _settleAllForReducedMotion() {
    let settled = 0;
    this.scopes.forEach((scopeData, scopeId) => {
      scopeData.runningInstances?.forEach((instances, trigger) => {
        const kept = [];
        instances.forEach((instance) => {
          if (!instance || instance.completed) return;
          if (this._instanceDefs.get(instance)?.essential_motion === true) {
            kept.push(instance); // essential_motion: keeps playing
            return;
          }
          this._settleForReducedMotion(instance);
          settled++;
        });
        if (kept.length) scopeData.runningInstances.set(trigger, kept);
        else scopeData.runningInstances.delete(trigger);
      });
      this._clearAllSpeedBindingsForScope(scopeId, scopeData);
    });
    lcardsLog.debug(`[AnimationManager] Reduced motion on: settled ${settled} running animation(s)`);
  }

  /**
   * @param {object} scopeData
   * @returns {{all: number, triggers: Map<string, number>, defs: WeakMap<object, number>}}
   * @private
   */
  _counters(scopeData) {
    let counters = this._stopCounters.get(scopeData);
    if (!counters) {
      counters = { all: 0, triggers: new Map(), defs: new WeakMap() };
      this._stopCounters.set(scopeData, counters);
    }
    return counters;
  }

  /**
   * Snapshot of the stops that apply to one animation: it changes when the scope,
   * its trigger or the definition itself is stopped.
   * @param {object} scopeData
   * @param {string} trigger
   * @param {object} animDef
   * @returns {string}
   * @private
   */
  _stopToken(scopeData, trigger, animDef) {
    const counters = this._counters(scopeData);
    return `${counters.all}:${counters.triggers.get(trigger) ?? 0}:${counters.defs.get(animDef) ?? 0}`;
  }

  /**
   * Record a stop of one definition, one trigger, or (neither given) the whole scope.
   * @param {object} scopeData
   * @param {string|null} trigger
   * @param {object|null} animDef
   * @private
   */
  _recordStop(scopeData, trigger, animDef) {
    const counters = this._counters(scopeData);
    if (animDef) counters.defs.set(animDef, (counters.defs.get(animDef) ?? 0) + 1);
    else if (trigger) counters.triggers.set(trigger, (counters.triggers.get(trigger) ?? 0) + 1);
    else counters.all++;
  }

  /**
   * Track a started instance under its trigger, dropping finished ones.
   * @param {object} scopeData
   * @param {string} trigger
   * @param {any} instance
   * @param {object} animDef
   * @private
   */
  _trackInstance(scopeData, trigger, instance, animDef) {
    const live = (scopeData.runningInstances.get(trigger) || []).filter(i => i && !i.completed);
    live.push(instance);
    scopeData.runningInstances.set(trigger, live);
    this._instanceDefs.set(instance, animDef);
  }

  /**
   * Revert a running instance to its pre-animation state (pause when it cannot revert).
   * @param {any} instance
   * @returns {boolean} whether it was still running
   * @private
   */
  _revertInstance(instance) {
    if (!instance || instance.completed) return false;
    try {
      if (typeof instance.revert === 'function') instance.revert();
      else instance.pause?.();
      return true;
    } catch (error) {
      lcardsLog.warn('[AnimationManager] Error stopping instance:', error);
      return false;
    }
  }

  /**
   * Put back the values finished animations left on elements inside `root`, and forget
   * them. A card whose nodes stay across renders (morphMarkup) calls this just before
   * a changed render is applied: replacing the nodes used to drop those values at that
   * moment, so a finished tap, hover or entity-change animation keeps its end state
   * until the card's next real change, as before (2026-12-09). on_load and on_show
   * are left as they are: the old path replayed them after that render (a visible
   * restart) and they ended in the same state again. anime.js 5 `revert(false)`
   * restores the original values without seeking back to the start; running
   * animations are left alone.
   * @param {Node|null|undefined} root - the card's shadow root
   * @returns {number} how many finished instances were reverted
   */
  revertFinishedIn(root) {
    if (!root) return 0;
    let reverted = 0;
    this.scopes.forEach((scopeData) => {
      const el = scopeData?.element;
      if (!el || !scopeData.runningInstances || !(el === root || root.contains(el))) return;
      scopeData.runningInstances.forEach((instances, trigger) => {
        if (trigger === 'on_load' || trigger === 'on_show' || trigger === undefined) return;
        const live = [];
        for (const instance of instances) {
          if (!instance?.completed) { live.push(instance); continue; }
          try {
            instance.revert?.(false);
            reverted++;
          } catch (error) {
            lcardsLog.warn('[AnimationManager] Error reverting a finished animation:', error);
          }
        }
        scopeData.runningInstances.set(trigger, live);
      });
    });
    return reverted;
  }

  /**
   * Revert every tracked instance of a scope and forget them.
   * @param {object} scopeData
   * @returns {number} how many were still running
   * @private
   */
  _revertAllInstances(scopeData) {
    let stopped = 0;
    scopeData.runningInstances?.forEach((instances) => {
      instances.forEach((instance) => { if (this._revertInstance(instance)) stopped++; });
    });
    scopeData.runningInstances?.clear();
    return stopped;
  }

  /**
   * Whether a running animation should outlive a scope rebuild (a card re-render).
   * Not `while` animations (the new TriggerManager re-seeds them), not on_show (it
   * replays itself, see onOverlayRendered), and on_load only when it will not fire
   * again on the new scope.
   * @param {string} trigger
   * @param {any} animDef
   * @param {boolean} onLoadFired - the new scope's flag
   * @returns {boolean}
   * @private
   */
  _carriesOver(trigger, animDef, onLoadFired) {
    if (!animDef || animDef.while) return false;
    if (trigger === 'on_show') return false;
    if (trigger === 'on_load' || trigger === undefined) return onLoadFired;
    return true;
  }

  /**
   * The background effect handles of the card that owns `element` (the nearest
   * LCARdS card up the DOM and shadow roots that supports background_animation;
   * an embedded card stops the climb even without a background of its own).
   * A re-render can leave the scope holding a detached element (its card is
   * then unreachable by walking up), so the card found when the scope was
   * registered is the fallback.
   * @param {any} element - The scope element
   * @param {number|string|undefined} index - `effect:` from the animation
   * @param {any} [cardHost] - The scope's card, remembered at registration
   * @returns {any[]} EffectHandles
   * @private
   */
  _resolveBackgroundTargets(element, index, cardHost = null) {
    const host = this._findBackgroundHost(element) ?? cardHost;
    return host?._backgroundRenderer?.getHandles?.(index) ?? [];
  }

  /**
   * The nearest card up the DOM and shadow roots that supports background_animation.
   * @param {any} element
   * @returns {any}
   * @private
   */
  _findBackgroundHost(element) {
    let node = element;
    while (node) {
      if ('_backgroundRenderer' in node) return node;
      node = node.parentNode ?? node.host ?? null;
    }
    return null;
  }

  /**
   * Whether every element an instance animates is still in the document. Timelines
   * and CSS handles expose no targets and count as not connected (they are replayed).
   * @param {any} instance
   * @returns {boolean}
   * @private
   */
  _targetsConnected(instance) {
    const targets = instance?.targets;
    return Array.isArray(targets) && targets.length > 0 && targets.every(t => t?.isConnected);
  }

  /**
   * Split a torn-down scope's running instances for the rebuilt scope: ones whose
   * elements survived the re-render keep running and move over; ones whose elements
   * were replaced are reverted and replayed on the new elements from where they
   * were. Everything else is reverted, as before.
   *
   * One animation can report several instances (stagger-flash: one per element), so
   * the split is per animation: all its instances survived, or it is replayed once.
   * Replaying per instance multiplied it on every re-render (6 handles became 6
   * replays of 6 handles each, and so on), which hung the page.
   * @param {object} oldScope
   * @param {boolean} onLoadFired - the new scope's flag
   * @returns {{ keep: {trigger: string, instance: any, animDef: any}[], replay: {animDef: any, time: number}[] }}
   * @private
   */
  _carryOverInstances(oldScope, onLoadFired) {
    /** @type {{trigger: string, instance: any, animDef: any}[]} */
    const keep = [];
    /** @type {{animDef: any, time: number}[]} */
    const replay = [];
    /** @type {Map<any, {trigger: string, instances: any[]}>} live instances that may carry over, by animation */
    const byDef = new Map();
    oldScope.runningInstances?.forEach((instances, trigger) => {
      instances.forEach((instance) => {
        if (!instance || instance.completed) return;
        const animDef = this._instanceDefs.get(instance);
        if (!this._carriesOver(trigger, animDef, onLoadFired)) {
          this._revertInstance(instance);
          return;
        }
        // _carriesOver() only passes instances with their animation
        const group = byDef.get(animDef) ?? { trigger, instances: /** @type {any[]} */ ([]) };
        group.instances.push(instance);
        byDef.set(animDef, group);
      });
    });
    byDef.forEach(({ trigger, instances }, animDef) => {
      if (instances.every(i => this._targetsConnected(i))) {
        instances.forEach(instance => keep.push({ trigger, instance, animDef }));
        return;
      }
      replay.push({ animDef, time: Number(instances[0].currentTime) || 0 });
      instances.forEach(instance => this._revertInstance(instance));
    });
    oldScope.runningInstances?.clear();
    return { keep, replay };
  }

  /**
   * Phase 10: called on every hass tick (LCARdSCore._updateHass() already calls
   * this unconditionally — previously a BaseService no-op). Keeps any looping
   * animation whose `duration` is map_range-driven in sync with its bound
   * entity/attribute while it's still running, without restarting it.
   *
   * Only entities actually referenced by a live speed binding are checked
   * (via _entityToSpeedBindings), not all of hass.states. HA always produces a
   * fresh per-entity object reference on any change to that entity — state or
   * attribute-only alike — so a simple reference comparison against the
   * previous hass snapshot is sufficient to detect relevant changes.
   * @param {Object} hass - Home Assistant instance
   */
  updateHass(hass) {
    if (hass && this._entityToSpeedBindings.size > 0) {
      for (const entityId of this._entityToSpeedBindings.keys()) {
        if (this._lastHass?.states?.[entityId] !== hass.states?.[entityId]) {
          this._refreshEntitySpeedBindings(entityId, hass);
        }
      }
    }
    this._lastHass = hass;
  }

  /**
   * Phase 10: internal key for a single trigger's live speed binding.
   * @private
   */
  _bindingKey(overlayId, trigger) {
    return `${overlayId}::${trigger}`;
  }

  /**
   * Phase 10: register that `overlayId`'s `trigger` binding cares about `entityId`.
   * @private
   */
  _addSpeedBinding(entityId, overlayId, trigger) {
    if (!this._entityToSpeedBindings.has(entityId)) {
      this._entityToSpeedBindings.set(entityId, new Set());
    }
    this._entityToSpeedBindings.get(entityId).add(this._bindingKey(overlayId, trigger));
  }

  /**
   * Phase 10: remove a previously-registered binding (on re-trigger, stop, or
   * scope teardown) so updateHass() never targets a stale/torn-down scope.
   * @private
   */
  _removeSpeedBinding(entityId, overlayId, trigger) {
    const set = this._entityToSpeedBindings.get(entityId);
    if (!set) return;
    set.delete(this._bindingKey(overlayId, trigger));
    if (set.size === 0) this._entityToSpeedBindings.delete(entityId);
  }

  /**
   * Phase 10: remove a single trigger's live speed binding for an overlay, if
   * any (used by stopAnimations(overlayId, trigger)).
   * @private
   */
  _clearSpeedBindingForTrigger(overlayId, scopeData, trigger) {
    const binding = scopeData?.liveSpeedBindings?.get(trigger);
    if (!binding) return;
    this._removeSpeedBinding(binding.entityId, overlayId, trigger);
    scopeData.liveSpeedBindings.delete(trigger);
  }

  /**
   * Phase 10: remove every live speed binding for an overlay (used when a scope
   * is torn down entirely, or stopAnimations(overlayId) stops all triggers).
   * @private
   */
  _clearAllSpeedBindingsForScope(overlayId, scopeData) {
    if (!scopeData?.liveSpeedBindings) return;
    scopeData.liveSpeedBindings.forEach((binding, trigger) => {
      this._removeSpeedBinding(binding.entityId, overlayId, trigger);
    });
    scopeData.liveSpeedBindings.clear();
  }

  /**
   * Phase 10: re-resolve every live speed binding tied to `entityId` and apply
   * the updated playback speed to each currently-running instance for that
   * trigger, in place — no teardown/restart. anime.js v4's JSAnimation extends
   * Timer, which exposes a public per-instance `.speed` property (a playback-
   * rate multiplier); setting it rescales an already-running animation's tempo
   * live. Only `duration` is live-adjusted this way — re-mapped target values
   * (color/position/etc.) would need to reach into anime.js's private tween
   * internals and are intentionally not attempted.
   * @param {string} entityId
   * @param {Object} hass
   * @private
   */
  _refreshEntitySpeedBindings(entityId, hass) {
    const bindingKeys = this._entityToSpeedBindings.get(entityId);
    if (!bindingKeys) return;

    for (const key of bindingKeys) {
      const sepIndex = key.indexOf('::');
      const overlayId = key.slice(0, sepIndex);
      const trigger = key.slice(sepIndex + 2);

      const scopeData = this.scopes.get(overlayId);
      const binding = scopeData?.liveSpeedBindings?.get(trigger);
      if (!binding) continue; // stale entry that cleanup missed; harmless no-op

      const freshDuration = resolveAnimParam(binding.durationDescriptor, hass);
      if (typeof freshDuration !== 'number' || !Number.isFinite(freshDuration) || freshDuration <= 0) {
        lcardsLog.warn(`[AnimationManager] Live speed binding for ${overlayId}/${trigger}: map_range resolved to an invalid duration, leaving speed unchanged`, { freshDuration });
        continue;
      }

      const speed = binding.baseDuration / freshDuration;
      const instances = scopeData.runningInstances.get(trigger) || [];
      let applied = 0;
      instances.forEach(instance => {
        try {
          if (instance && !instance.completed && typeof instance.speed !== 'undefined') {
            instance.speed = speed;
            applied++;
          }
        } catch (error) {
          lcardsLog.warn(`[AnimationManager] Failed to live-update speed for ${overlayId}/${trigger}:`, error);
        }
      });

      if (applied > 0) {
        lcardsLog.debug(`[AnimationManager] 🎚️ Live-adjusted speed for ${overlayId}/${trigger}: ${entityId} → duration ${freshDuration} (speed ${speed.toFixed(3)}, ${applied} instance(s))`);
      }
    }
  }

  /**
   * Initialize the animation system with overlay configurations
   * Called by SystemsManager after AdvancedRenderer is initialized
   *
   * @param {Array} overlays - Overlay configurations from merged config
   * @param {Object} [options] - Additional options
   * @param {Object} [options.suppressMountWarning] - Suppress mount element warning (for core singleton init)
   */
  async initialize(overlays = [], options = {}) {
    lcardsLog.debug('[AnimationManager] Initializing animation system');

    try {
      // Store mount element for reliable DOM queries (only if not already set)
      if (!this.mountEl) {
        this.mountEl = this.systemsManager?.renderer?.mountEl;
      }
      if (!this.mountEl && !options.suppressMountWarning) {
        lcardsLog.warn('[AnimationManager] No mountEl available - DOM queries may fail');
      }

      // Register animations from overlay configs (don't execute yet - overlays may not be rendered)
      overlays.forEach(overlay => {
        if (overlay.animations && Array.isArray(overlay.animations)) {
          this.registeredAnimations.set(overlay.id, overlay.animations);
          lcardsLog.debug(`[AnimationManager] Registered ${overlay.animations.length} animations for overlay: ${overlay.id}`);
        }
      });

      // Also register a (possibly empty) scope for any overlay that a RulesEngine
      // rule targets directly by ID (apply.animations[].overlay), even if that
      // overlay has no animations of its own. Without this, onOverlayRendered()
      // never runs for such an overlay (PipelineCore.js gates it on
      // registeredAnimations having an entry), so AnimationManager has no scope to
      // attach a rule-triggered animation to — confirmed live: "Scope not found for
      // overlay: X" followed by "Cannot play animation" for a rule-only-targeted
      // line overlay. Scoped to direct `overlay:` id targeting only for now — tag/
      // type/pattern targeting would need each overlay's tags/type available here,
      // which this config shape doesn't carry; a rule using those targeting modes
      // against an overlay with no animations of its own will still hit this gap.
      const allRules = window.lcards?.core?.rulesManager?.getAllRules?.() || [];
      const overlayIds = new Set(overlays.map(o => o.id));
      allRules.forEach(rule => {
        (rule.apply?.animations || []).forEach(animCmd => {
          if (animCmd.overlay && overlayIds.has(animCmd.overlay) && !this.registeredAnimations.has(animCmd.overlay)) {
            this.registeredAnimations.set(animCmd.overlay, []);
            lcardsLog.debug(`[AnimationManager] Registered empty animation scope for rule-targeted overlay: ${animCmd.overlay} (rule: ${rule.id})`);
          }
        });
      });

      this.initialized = true;

      // Expose to global namespace for Runtime/Debug API
      if (typeof window !== 'undefined') {
        window.lcards = window.lcards || {};
        window.lcards.animationManager = this;
      }

      lcardsLog.debug('[AnimationManager] Animation system initialized', {
        overlaysWithAnimations: this.registeredAnimations.size
      });

    } catch (error) {
      lcardsLog.error('[AnimationManager] ❌ Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Called by AdvancedRenderer when an overlay is rendered and ready for animations
   * Creates scope, registers triggers, and executes on_load animations
   *
   * @param {string} overlayId - Overlay identifier
   * @param {Element} element - Rendered DOM element
   * @param {Object} overlayConfig - Full overlay configuration
   * @param {Object} systemsManager - Optional MSD coordinator/systems manager for accessing overlay instances
   */
  async onOverlayRendered(overlayId, element, overlayConfig = {}, systemsManager = null) {
    if (!element) {
      lcardsLog.warn(`[AnimationManager] Cannot initialize animations for ${overlayId} - no element provided`);
      return;
    }

    lcardsLog.debug(`[AnimationManager] 🎨 Overlay rendered: ${overlayId}`);

    try {
      // Check if scope already exists
      const existingScope = this.scopes.get(overlayId);

      // Strategy: Preserve onLoadFired if scope was created more than 500ms ago
      // This distinguishes initial setup (multiple rapid calls) from state changes (later calls)
      // - Initial setup: 2-3 calls within ~100ms → only first fires animation
      // - State changes: Calls happen >500ms after creation → don't fire animation
      const now = Date.now();
      const scopeAge = existingScope ? (now - existingScope.createdAt) : 0;
      const isInitialSetup = scopeAge < 500; // Consider calls within 500ms as "initial setup"

      const preserveOnLoadFlag = existingScope?.onLoadFired && !isInitialSetup;

      // Declared outside the if-block so it remains in scope when setting
      // triggerManager._isRecreation below (const/let are block-scoped in JS).
      let previouslyActiveWhileAnims = false;
      /** @type {{ keep: {trigger: string, instance: any, animDef: any}[], replay: {animDef: any, time: number}[] }} */
      let carried = { keep: [], replay: [] };

      if (existingScope) {
        lcardsLog.debug(`[AnimationManager] Scope exists for ${overlayId}, age: ${scopeAge}ms, preserving onLoadFired: ${preserveOnLoadFlag} (initial setup: ${isInitialSetup})`);

        // Teardown the old scope before overwriting it.  Without this, a looping
        // animation started by the old TriggerManager (e.g. a while-gated strobe)
        // keeps running on a detached DOM element after Lit re-renders the SVG
        // subtree (which happens whenever entity state changes the SVG string).
        // Destroying the old TriggerManager also removes its entity subscriptions
        // so they don't fire against a scope that is no longer in this.scopes.
        //
        // Capture which while-animations were actively running BEFORE destroy(),
        // because destroy() clears _whileActiveAnims.  The new TriggerManager uses
        // this to decide whether to re-seed (restore) a running animation after the
        // DOM element was replaced — without this guard the re-seed would fire even
        // on the first page load where no animation was ever running.
        previouslyActiveWhileAnims = existingScope.triggerManager?._whileActiveAnims?.size > 0;
        // An on_show entrance cut short by this rebuild (the card re-renders right
        // after it is attached) plays again on the new scope.
        if (existingScope.runningInstances.get('on_show')?.some(i => i && !i.completed)) {
          this._findShowHost(element)?._lcardsShown.delete(overlayId);
          existingScope.shownOnce = false;
        }
        // Animations running when the card re-renders (a tap that toggles the entity,
        // a flash on the state change that re-colours the card) carry over instead of
        // being cut off; see _carryOverInstances
        carried = this._carryOverInstances(existingScope, preserveOnLoadFlag);
        this._clearAllSpeedBindingsForScope(overlayId, existingScope);
        this._runElementCleanupFns(existingScope.element);
        if (existingScope.triggerManager) {
          existingScope.triggerManager.destroy();
        }
        try { existingScope.scope?.revert?.(); } catch (e) {}
        if (window.lcards?.anim?.scopes) {
          window.lcards.anim.scopes.delete(overlayId);
        }
        lcardsLog.debug(`[AnimationManager] 🧹 Torn down old scope for ${overlayId} before recreation (hadActiveAnims: ${previouslyActiveWhileAnims})`);
      }

      // Create anime.js scope for this overlay
      const scope = this.createScopeForOverlay(overlayId, element);

      // Create trigger manager for this overlay.
      // _isRecreation is only true when while-animations were actively running in
      // the old scope — this tells _setupEntityChangeListeners to re-seed
      // _whileActiveAnims so the animation survives the DOM element replacement.
      // It must NOT be true on initial page load (no previous running animations)
      // as that would bypass the check_on_load: false guard.
      const triggerManager = new TriggerManager(overlayId, element, this);
      triggerManager._isRecreation = !!existingScope && previouslyActiveWhileAnims;
      triggerManager._isRebuild = !!existingScope;

      // Store scope and trigger manager
      this.scopes.set(overlayId, {
        scope: scope,
        overlay: overlayConfig,
        element: element,
        // The card around the element, for target: background (see _resolveBackgroundTargets)
        cardHost: this._findBackgroundHost(element) ?? existingScope?.cardHost ?? null,
        // The elements an animation with no target plays on, when the scope is more
        // than its element (overlayConfig.targets: a layout area's surface and cards)
        targets: typeof overlayConfig.targets === 'function' ? overlayConfig.targets : null,
        activeAnimations: new Set(),
        triggerManager: triggerManager,
        // Track running animation instances by trigger type for stopAnimations()
        // Structure: Map<trigger, Array<animeInstance>>
        runningInstances: new Map(),
        // Phase 10: live map_range duration bindings for looping animations.
        // Structure: Map<trigger, {entityId, durationDescriptor, baseDuration}>
        liveSpeedBindings: new Map(),
        // Store systemsManager reference for accessing overlay instances
        systemsManager: systemsManager,
        // Track whether on_load animations have already fired
        // Preserve the flag if scope is being recreated (e.g., on element changes)
        onLoadFired: preserveOnLoadFlag,
        // on_show outside an LCARdS card: plays once per scope id (see _maybeFireOnShow)
        shownOnce: existingScope?.shownOnce ?? false,
        // Track when scope was created to distinguish initial setup from state changes
        createdAt: existingScope?.createdAt || now
      });

      const newScopeData = this.scopes.get(overlayId);
      carried.keep.forEach(({ trigger, instance, animDef }) => this._trackInstance(newScopeData, trigger, instance, animDef));
      carried.replay.forEach(({ animDef, time }) => {
        this.playAnimation(overlayId, animDef, { seek: time }).catch((error) => {
          lcardsLog.warn(`[AnimationManager] Replay after re-render failed for ${overlayId}:`, error);
        });
      });

      // The scope exists (also for a card with no animations of its own, which
      // returns below). Parked rule animations start once the card's set-up has settled: a card
      // registers its scope two or three times while it sets up, and a start still
      // in flight is reverted by the next registration.
      if (this._parkedRuleAnimations.length) {
        clearTimeout(this._parkedRuleTimer);
        this._parkedRuleTimer = setTimeout(() => this._playParkedRuleAnimations(), 150);
      }

      // Get registered animations for this overlay
      const animations = this.registeredAnimations.get(overlayId) ||
                        overlayConfig.animations ||
                        [];

      if (animations.length === 0) {
        lcardsLog.debug(`[AnimationManager] No animations registered for overlay: ${overlayId}`);
        return;
      }

      // Snapshot the on_load fire decision ONCE before iterating.
      // This prevents the first animation from setting onLoadFired = true and
      // blocking all subsequent on_load animations in the same scope/batch.
      const shouldFireOnLoad = !this.scopes.get(overlayId).onLoadFired;

      // Register each animation with its trigger
      for (const animDef of animations) {
        await this.registerAnimation(overlayId, animDef, { batchShouldFire: shouldFireOnLoad });
      }

      // Now that every animDef in this batch is in TriggerManager's registrations,
      // set up trigger listeners (entity subscriptions + check_on_load) so they see
      // the full set of same-trigger entries, not just the first one (#386).
      triggerManager.finalizeRegistrations();

      // Mark on_load as fired AFTER the entire batch has been processed,
      // so all animations in this call get a chance to fire.
      if (shouldFireOnLoad) {
        const sd = this.scopes.get(overlayId);
        if (sd) sd.onLoadFired = true;
      }

      this._maybeFireOnShow(overlayId);

      lcardsLog.debug(`[AnimationManager] ✅ Initialized ${animations.length} animations for overlay: ${overlayId}`);

    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to initialize animations for ${overlayId}:`, error);
    }
  }

  /**
   * Start the parked rule animations whose scope exists now; drop the ones that have
   * waited longer than a card takes to render (a rule that unmatches stops its loops,
   * which removes them here; a one-shot is not worth playing late).
   * @private
   */
  _playParkedRuleAnimations() {
    if (!this._parkedRuleAnimations.length) return;
    const now = Date.now();
    const waiting = [];
    for (const parked of this._parkedRuleAnimations) {
      if (now - parked.at > 5000) continue;
      if (this._resolveScopeFromOverlay(parked.overlayId)) {
        this.playAnimation(parked.overlayId, parked.animDef, parked.options)
          .catch(error => lcardsLog.warn('[AnimationManager] Parked rule animation failed:', error));
      } else {
        waiting.push(parked);
      }
    }
    this._parkedRuleAnimations = waiting;
  }

  /**
   * Register an animation with its trigger
   *
   * @param {string} overlayId - Overlay identifier
   * @param {Object} animDef - Animation definition
   * @param {{batchShouldFire?: boolean|null}} [options] - batchShouldFire: precomputed on_load decision for a batch
   */
  async registerAnimation(overlayId, animDef, { batchShouldFire = null } = {}) {
    // Respect the enabled flag — false suppresses registration entirely
    if (animDef.enabled === false) {
      lcardsLog.debug(`[AnimationManager] Skipping disabled animation "${animDef.id ?? '(no id)'}" for overlay: ${overlayId}`);
      return;
    }

    const trigger = animDef.trigger || 'on_load';
    const scopeData = this.scopes.get(overlayId);

    if (!scopeData) {
      lcardsLog.warn(`[AnimationManager] Cannot register animation - scope not found for overlay: ${overlayId}`);
      return;
    }

    lcardsLog.debug(`[AnimationManager] Registering animation for ${overlayId} with trigger: ${trigger}`);

    // Check the preset it names exists
    const resolvedAnimDef = this.resolveAnimationDefinition(animDef);

    // Register with trigger manager
    scopeData.triggerManager.register(trigger, resolvedAnimDef);

    // For on_load triggers, execute immediately (but only once per scope)
    if (trigger === 'on_load') {
      // batchShouldFire is set by onOverlayRendered before the animation loop so that
      // ALL animations in the same batch share the same fire decision — fixing the bug
      // where the first animation setting onLoadFired=true would block the rest.
      // For direct (non-batch) callers batchShouldFire is null; fall back to the scope flag.
      const shouldFire = batchShouldFire !== null ? batchShouldFire : !scopeData.onLoadFired;
      if (shouldFire) {
        lcardsLog.debug(`[AnimationManager] Executing on_load animation for ${overlayId}`);
        if (batchShouldFire === null) {
          // Direct (non-batch) call — maintain single-fire semantics immediately
          scopeData.onLoadFired = true;
        }
        // In batch mode onLoadFired is set by onOverlayRendered after the full loop.
        await this.playAnimation(overlayId, resolvedAnimDef);
      } else {
        lcardsLog.debug(`[AnimationManager] Skipping on_load animation (already fired for ${overlayId})`);
      }
    }

    // ✨ NEW: For on_datasource_change triggers, setup datasource listener
    if (trigger === 'on_datasource_change') {
      this.setupDatasourceListenerForAnimation(overlayId, resolvedAnimDef);
    }
  }

  /**
   * Setup datasource change listener for a single animation
   * Called when registering on_datasource_change animations
   *
   * @param {string} overlayId - Overlay identifier
   * @param {Object} animDef - Animation definition with trigger: on_datasource_change
   */
  setupDatasourceListenerForAnimation(overlayId, animDef) {
    const dataSourceManager = this._getDataSourceManager();

    if (!dataSourceManager) {
      lcardsLog.warn('[AnimationManager] DataSourceManager not available for datasource triggers');
      return;
    }

    if (!animDef.datasource) {
      lcardsLog.warn(`[AnimationManager] on_datasource_change animation missing 'datasource' property for overlay: ${overlayId}`, animDef);
      return;
    }

    const datasourceName = animDef.datasource;

    // Handle dot notation (datasource_name.transformations.celsius)
    const [sourceName, ...pathParts] = datasourceName.split('.');
    const source = dataSourceManager.getSource(sourceName);

    if (!source) {
      lcardsLog.warn(`[AnimationManager] Datasource not found: ${sourceName} (overlay: ${overlayId})`);
      return;
    }

    // Create unique subscription key
    const subscriptionKey = `${overlayId}:${datasourceName}`;

    // Check if we already have a subscription for this overlay+datasource combo
    if (this.datasourceSubscriptions.has(subscriptionKey)) {
      lcardsLog.debug(`[AnimationManager] Subscription already exists for ${subscriptionKey}`);
      return;
    }

    // DataSource.subscribe() hands a new subscriber the current point right away
    // (hydration); that is not a change, so skip a point we had already seen.
    let lastSeenT = source.getCurrentData?.()?.t ?? null;

    // Subscribe to datasource updates
    const unsubscribe = source.subscribe((data) => {
      if (data?.t != null && data.t === lastSeenT) return;
      lastSeenT = data?.t ?? null;
      lcardsLog.debug(`[AnimationManager] 📊 Datasource change: ${datasourceName} (overlay: ${overlayId})`, data);

      // Extract value based on path if needed
      let value = data.v;
      if (pathParts.length > 0) {
        value = this._extractValueFromPath(data, pathParts);
      }

      // Trigger the animation (no filtering - always plays on change)
      lcardsLog.debug(`[AnimationManager] 🎬 Triggering animation for ${overlayId} on datasource change`);
      this.playAnimation(overlayId, animDef);
    });

    // Store unsubscribe function
    this.datasourceSubscriptions.set(subscriptionKey, unsubscribe);
    lcardsLog.debug(`[AnimationManager] ✅ Setup datasource listener: ${subscriptionKey}`);
  }

  /**
   * Extract value from datasource using dot notation path
   *
   * @param {Object} data - Datasource data object, e.g. { v: value, processing: { processorKey: value, ... } }
   * @param {Array<string>} pathParts - Path parts (e.g., ['celsius'] for processor buffer)
   * @returns {*} Extracted value
   * @private
   */
  _extractValueFromPath(data, pathParts) {
    // Guard against null/undefined data
    if (!data || typeof data !== 'object') {
      lcardsLog.warn(`[AnimationManager] Invalid datasource data: ${data}`);
      return undefined;
    }

    // No path specified - return main buffer value
    if (pathParts.length === 0) {
      return data.v;
    }

    // Single path part - look for processor buffer (e.g., 'celsius', 'rolling_avg')
    const processorKey = pathParts[0];

    if (data.processing && data.processing[processorKey] !== undefined) {
      // Found processor buffer - return its value
      return data.processing[processorKey];
    }

    // Processor buffer not found - log warning and fallback to main buffer
    lcardsLog.warn(`[AnimationManager] Processor buffer '${processorKey}' not found in datasource. Available: ${Object.keys(data.processing || {}).join(', ')}. Falling back to main buffer.`);
    return data.v !== undefined ? data.v : undefined;
  }

  /**
   * Trigger all animations registered for a specific overlay and trigger type
   * This is called by ActionHelpers when interactive events occur
   *
   * @param {string} overlayId - Overlay identifier
   * @param {string} trigger - Trigger type (on_tap, on_hold, on_hover, etc.)
   */
  /**
   * Play a scope's on_show animations once per connection of the card it lives in.
   * HA attaches a card each time it appears (view opened, visibility condition met,
   * back from another view), and LCARdSNativeCard resets `_lcardsShown` on every
   * connect; a scope rebuilt during the same connection (re-render, effects restart)
   * doesn't replay. Scopes outside any LCARdS card play once.
   *
   * @param {string} scopeId - Scope key (overlay id or segment scope key)
   */
  _maybeFireOnShow(scopeId) {
    const scopeData = this.scopes.get(scopeId);
    if (!scopeData?.element?.isConnected) return;
    if (!scopeData.triggerManager?.registrations.get('on_show')?.length) return;

    const host = this._findShowHost(scopeData.element);
    if (host) {
      if (host._lcardsShown.has(scopeId)) return;
      host._lcardsShown.add(scopeId);
    } else {
      if (scopeData.shownOnce) return;
      scopeData.shownOnce = true;
    }
    lcardsLog.debug(`[AnimationManager] Executing on_show animations for ${scopeId}`);
    this.triggerAnimations(scopeId, 'on_show');
  }

  /**
   * The nearest LCARdS card (shadow host carrying `_lcardsShown`) around an element.
   * @param {Element} element
   * @returns {any|null}
   * @private
   */
  _findShowHost(element) {
    let node = /** @type {any} */ (element);
    while (node) {
      if (node._lcardsShown instanceof Set) return node;
      const root = /** @type {any} */ (node.getRootNode?.());
      node = root && root !== node ? (root.host ?? null) : null;
    }
    return null;
  }

  /**
   * A card was attached to the page: play on_show for every scope inside it that
   * hasn't played for this connection (scopes that weren't rebuilt on reconnect).
   * Called by LCARdSNativeCard after its first render following each connect.
   * @param {Element} card
   */
  onCardShown(card) {
    for (const [scopeId, scopeData] of this.scopes) {
      if (scopeData.element && this._findShowHost(scopeData.element) === card) this._maybeFireOnShow(scopeId);
    }
  }

  /**
   * Play every animation registered on a scope for one trigger.
   * @param {string} overlayId
   * @param {string} trigger
   * @param {{ pointer?: { clientX: number, clientY: number }|null, fromState?: string, toState?: string }} [context] - pointer: the tap
   *   that fired it, for stagger `from: 'pointer'` (tap-ripple). fromState / toState: the
   *   card entity change behind an on_entity_change trigger (gates from_state / to_state)
   */
  async triggerAnimations(overlayId, trigger, context = {}) {
    const scopeData = this.scopes.get(overlayId);

    if (!scopeData) {
      // Only warn if we have ANY scopes registered (meaning animations are actually being used)
      if (this.scopes.size > 0) {
        lcardsLog.debug(`[AnimationManager] Overlay not found for animation trigger: ${overlayId}`);
      }
      return;
    }

    // Get animations registered for this trigger from TriggerManager
    const triggerManager = scopeData.triggerManager;
    if (!triggerManager || !triggerManager.registrations.has(trigger)) {
      lcardsLog.debug(`[AnimationManager] No animations registered for ${overlayId} on trigger: ${trigger}`);
      return;
    }

    const animations = triggerManager.registrations.get(trigger) || [];

    if (animations.length === 0) {
      lcardsLog.debug(`[AnimationManager] No animations to trigger for ${overlayId} on ${trigger}`);
      return;
    }

    lcardsLog.debug(`[AnimationManager] 🎬 Triggering ${animations.length} animation(s) for ${overlayId} on ${trigger}`);

    // Execute each animation
    for (const animDef of animations) {
      // Skip while-gated animations — their lifecycle (start AND stop) is fully
      // managed by the TriggerManager's entity subscription.  Calling playAnimation
      // here would bypass the while-condition check, restarting a looping animation
      // even when the condition is not (or no longer) met.
      if (animDef.while) {
        lcardsLog.debug(`[AnimationManager] ⏭️ Skipping while-gated animation in triggerAnimations (handled by TriggerManager) for ${overlayId}`);
        continue;
      }
      // A card's own entity change: an on_entity_change animation naming its
      // `entity` is TriggerManager's (subscribed, gated); the rest still honour
      // from_state / to_state
      if (trigger === 'on_entity_change' && 'toState' in context) {
        if (animDef.entity) continue;
        if (animDef.to_state !== undefined && String(context.toState) !== String(animDef.to_state)) continue;
        if (animDef.from_state !== undefined && String(context.fromState) !== String(animDef.from_state)) continue;
      }
      try {
        await this.playAnimation(overlayId, animDef, context.pointer ? { pointer: context.pointer } : {});
      } catch (error) {
        lcardsLog.error(`[AnimationManager] Failed to play animation for ${overlayId}:`, error);
      }
    }
  }

  /**
   * Stop animations for a specific overlay and optional trigger type
   * Used primarily to stop looping hover animations when pointer leaves
   *
   * Stopped instances revert to their pre-animation state: inline styles and, since
   * anime.js 4.4, SVG/DOM attributes (fill, stroke, stroke-dashoffset, ...) as captured
   * when the animation was created. An animation of the same scope/trigger/definition
   * that is still starting (playAnimation awaiting targets) is reverted as soon as it exists.
   *
   * @param {string} overlayId - Overlay identifier
   * @param {string|null} [trigger] - Optional trigger type to stop (stops all if not specified)
   * @param {object|null} [animDef] - Optional: stop only the instances started from this
   *   definition (a `while` condition ending stops its own animation, not its trigger's others)
   */
  stopAnimations(overlayId, trigger = null, animDef = null) {
    // A rule stopping its animation before the card rendered: it must not start later.
    // (Only the rule's own stop: a card clearing its overlay while it sets up must
    // not drop what a rule is waiting to play on it.)
    if (this._parkedRuleAnimations.length && trigger === 'on_rule') {
      this._parkedRuleAnimations = this._parkedRuleAnimations.filter(p => p.overlayId !== overlayId || (animDef && p.animDef !== animDef));
    }
    const resolved = this._resolveScopeFromOverlay(overlayId);
    if (!resolved) {
      lcardsLog.debug(`[AnimationManager] No scope found for ${overlayId}`);
      return;
    }

    const { scopeId, scopeData } = resolved;
    lcardsLog.debug(`[AnimationManager] stopAnimations called for ${scopeId}, trigger=${trigger}`);
    this._recordStop(scopeData, trigger, animDef);

    if (trigger) {
      const instances = scopeData.runningInstances.get(trigger) || [];
      const stopping = animDef ? instances.filter(i => this._instanceDefs.get(i) === animDef) : instances;
      let stopped = 0;
      stopping.forEach(instance => { if (this._revertInstance(instance)) stopped++; });

      const remaining = animDef ? instances.filter(i => !stopping.includes(i)) : [];
      if (remaining.length > 0) {
        scopeData.runningInstances.set(trigger, remaining);
      } else {
        scopeData.runningInstances.delete(trigger);
        this._clearSpeedBindingForTrigger(overlayId, scopeData, trigger);
      }

      lcardsLog.debug(`[AnimationManager] ⏸️ Stopped ${stopped} animation(s) for trigger ${trigger} on ${overlayId}`);
    } else {
      const stopped = this._revertAllInstances(scopeData);
      this._clearAllSpeedBindingsForScope(overlayId, scopeData);
      lcardsLog.debug(`[AnimationManager] ⏹️ Stopped ${stopped} animation(s) on ${overlayId}`);
    }
  }

  /**
   * Copy an animation definition, warning when the preset it names is not registered
   *
   * @param {Object} animDef - Raw animation definition
   * @returns {Object} Resolved animation definition
   */
  resolveAnimationDefinition(animDef) {
    const resolved = { ...animDef };

    // Verify preset exists if specified
    if (resolved.preset) {
      const presetFn = window.lcards?.anim?.presets?.[resolved.preset];
      if (!presetFn) {
        lcardsLog.warn(`[AnimationManager] Unknown preset: ${resolved.preset}`, {
          availablePresets: Object.keys(window.lcards?.anim?.presets || {}),
          hasAnimNamespace: !!window.lcards?.anim,
          hasPresetsObject: !!window.lcards?.anim?.presets
        });
      } else {
        lcardsLog.debug(`[AnimationManager] Preset found: ${resolved.preset}`);
      }
    }

    return resolved;
  }

  /**
   * Create an ad-hoc animation scope for rule-based animations
   * Used when rules target overlays that don't have pre-defined animations
   *
   * @param {string} overlayId - Original overlay ID from SystemsManager
   * @param {Object} overlayMetadata - Overlay metadata (type, element, etc.)
   * @param {string} scopeId - Computed scope ID (type-overlayId)
   * @private
   */
  async _createAdHocScope(overlayId, overlayMetadata, scopeId) {
    try {
      // Query for the actual DOM element
      // For simple cards, the element is the card itself
      const cardElement = document.querySelector(`[data-card-id="${CSS.escape(overlayId)}"]`) ||
                          document.querySelector(`lcards-${overlayMetadata.type}[data-card-id="${CSS.escape(overlayId.replace(/^lcards-/, ''))}"]`);

      if (!cardElement) {
        lcardsLog.warn(`[AnimationManager] Cannot create ad-hoc scope - element not found for overlay: ${overlayId}`);
        return;
      }

      // Create minimal scope for rule-based animations
      const scope = {
        overlay: cardElement,
        activeAnimations: new Set(),
        triggerManager: null, // No trigger manager needed for rule-based
        onLoadFired: true // Skip on_load trigger
      };

      this.scopes.set(scopeId, scope);
      this.activeAnimations.set(scopeId, new Set());

      lcardsLog.debug(`[AnimationManager] ✅ Created ad-hoc scope: ${scopeId}`);
    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to create ad-hoc scope for ${overlayId}:`, error);
    }
  }

  /**
   * Resolve overlay ID to scope ID with type prefix
   * @param {string} overlayId - Overlay identifier
   * @returns {Object|null} Object with scopeId and scopeData, or null if not found
   * @private
   */
  _resolveScopeFromOverlay(overlayId) {
    // Try direct lookup first
    let scopeData = this.scopes.get(overlayId);
    if (scopeData) {
      return { scopeId: overlayId, scopeData };
    }

    // If not found, try to resolve from SystemsManager overlay registry
    // (Simple cards register with card GUID, but may have scope with type prefix)
    if (this.systemsManager) {
      const overlayRegistry = this.systemsManager.getOverlayRegistry?.() || this.systemsManager._overlayRegistry;
      const overlayMetadata = overlayRegistry?.get(overlayId);

      if (overlayMetadata?.animationScope && this.scopes.has(overlayMetadata.animationScope)) {
        const scopeId = overlayMetadata.animationScope;
        return { scopeId, scopeData: this.scopes.get(scopeId) };
      }

      if (overlayMetadata) {
        // Use stored type field from overlay metadata
        const cardType = overlayMetadata.type;

        // Scopes are keyed as "{type}-{cardGuid}" (the internal GUID, not config.id).
        // overlayMetadata.sourceCardId holds the GUID — use it so that cards targeted
        // by their config.id (e.g. "dishwasher_status_button") resolve correctly.
        const cardGuid = overlayMetadata.sourceCardId || overlayId;
        const scopeId = `${cardType}-${cardGuid}`;
        scopeData = this.scopes.get(scopeId);

        if (scopeData) {
          lcardsLog.debug(`[AnimationManager] Resolved overlay ${overlayId} to scope ${scopeId} (type: ${cardType}, guid: ${cardGuid})`);
          return { scopeId, scopeData };
        } else {
          lcardsLog.warn(`[AnimationManager] Scope not found for overlay: ${overlayId} (tried ${scopeId}). Card may not have initialized properly.`);
        }
      }
    }

    return null;
  }

  /**
   * Play an animation on an overlay
   *
   * @param {string} overlayId - Overlay identifier
   * @param {Object} animDef - Animation definition (already resolved)
   * @param {{ seek?: number, pointer?: { clientX: number, clientY: number } }} [options] - seek: start
   *   this far in (ms); used to resume an animation a card re-render cut off. pointer: the tap
   *   that triggered it (stagger `from: 'pointer'`)
   * @returns {Promise<Object|null>} Animation instance
   */
  async playAnimation(overlayId, animDef, options = {}) {
    const resolved = this._resolveScopeFromOverlay(overlayId);
    if (!resolved) {
      // A rule that already matches when the view opens evaluates once, and can do so
      // before the card it animates has drawn anything (a card holds its first full
      // render for its config and templates): keep the animation for the scope.
      if (animDef?.trigger === 'on_rule') {
        this._parkedRuleAnimations.push({ overlayId, animDef, options, at: Date.now() });
        lcardsLog.debug(`[AnimationManager] Rule animation parked until ${overlayId} has rendered`);
        return null;
      }
      lcardsLog.warn(`[AnimationManager] Cannot play animation - overlay not found: ${overlayId}`);
      return null;
    }

    const { scopeId, scopeData } = resolved;
    // Taken before the first await: a stop that lands while this animation is still
    // starting changes the token, and onInstanceCreated below reverts the late instance.
    const stopToken = this._stopToken(scopeData, animDef.trigger, animDef);

    try {
      // Resolve datasource-driven parameters if needed
      const resolvedParams = await this.resolveDatasourceParams(animDef);
      let finalAnimDef = { ...animDef, ...resolvedParams };

      // Get overlay instance from AdvancedRenderer for target resolution
      // Try scope-specific systemsManager first (MSD cards), then fall back to global (simple cards)
      const systemsManager = scopeData.systemsManager || this.systemsManager;
      const overlayInstance = systemsManager?.renderer?.overlayRenderers?.get(overlayId);

      lcardsLog.debug(`[AnimationManager] Target resolution for ${overlayId}:`, {
        hasRenderer: !!systemsManager?.renderer,
        hasOverlayRenderers: !!systemsManager?.renderer?.overlayRenderers,
        hasOverlayInstance: !!overlayInstance,
        overlayInstanceType: overlayInstance?.constructor?.name,
        hasGetAnimationTarget: typeof overlayInstance?.getAnimationTarget === 'function',
        hasScopeSystemsManager: !!scopeData.systemsManager,
        target: finalAnimDef.target,
        targets: finalAnimDef.targets
      });

      // Resolve animation target(s) using overlay's targeting API
      let targetElements = [];
      const overlayElement = scopeData.element;

      if (finalAnimDef.targets) {
        // Multiple targets specified (array)
        const targetSpecs = Array.isArray(finalAnimDef.targets) ? finalAnimDef.targets : [finalAnimDef.targets];

        for (const spec of targetSpecs) {
          let el = null;

          if (overlayInstance && typeof overlayInstance.getAnimationTarget === 'function') {
            // Pass the overlay element to the instance for querying
            overlayInstance.element = overlayElement;
            el = overlayInstance.getAnimationTarget(spec);
          }

          // Fallback to CSS selector if overlay doesn't resolve it
          if (!el && overlayElement) {
            el = overlayElement.querySelector(spec);
          }

          if (el) {
            targetElements.push(el);
          } else {
            lcardsLog.warn(`[AnimationManager] Target not found: "${spec}" for overlay ${overlayId}`);
          }
        }
      } else if (finalAnimDef.target === 'background') {
        // The card's background_animation effects (one entry with `effect: N`)
        const handles = this._resolveBackgroundTargets(overlayElement, finalAnimDef.effect, scopeData.cardHost);
        if (handles.length === 0) {
          lcardsLog.warn(`[AnimationManager] target: background found no background effect${finalAnimDef.effect !== undefined ? ` at index ${finalAnimDef.effect}` : ''} for ${overlayId}`);
          return null;
        }
        targetElements.push(...handles);
      } else if (finalAnimDef.target) {
        // Single target specified (string selector or element)

        // If it's already an Element, use it directly
        if (finalAnimDef.target instanceof Element) {
          targetElements.push(finalAnimDef.target);
        } else {
          // It's a selector string - query for all matching elements
          const selector = finalAnimDef.target;
          let elements = null;

          if (overlayInstance && typeof overlayInstance.getAnimationTarget === 'function') {
            // Pass the overlay element to the instance for querying
            overlayInstance.element = overlayElement;
            elements = overlayInstance.getAnimationTarget(selector);
            // Convert single element to array
            if (elements && !Array.isArray(elements)) {
              elements = [elements];
            }
          }

          // Fallback to CSS selector if overlay doesn't resolve it
          if (!elements && overlayElement) {
            // Use querySelectorAll to find all matching elements
            elements = Array.from(overlayElement.querySelectorAll(selector));
          }

          if (elements && elements.length > 0) {
            targetElements.push(...elements);
          } else {
            lcardsLog.warn(`[AnimationManager] Target not found: "${selector}" for overlay ${overlayId}`);
          }
        }
      } else if (typeof scopeData.targets === 'function') {
        // A scope of several elements (a layout area: its surface and its cards)
        targetElements.push(...scopeData.targets().filter(Boolean));
      } else {
        // No target specified - use overlay's smart default
        let el = null;

        if (overlayInstance && typeof overlayInstance.getDefaultAnimationTarget === 'function') {
          // Pass the overlay element to the instance for querying
          overlayInstance.element = overlayElement;
          el = overlayInstance.getDefaultAnimationTarget();

          lcardsLog.debug(`[AnimationManager] getDefaultAnimationTarget() called for ${overlayId}:`, {
            returnedElement: el?.tagName,
            elementId: el?.id,
            hasStrokeDasharray: el?.getAttribute('stroke-dasharray')
          });
        } else {
          lcardsLog.debug(`[AnimationManager] No getDefaultAnimationTarget for ${overlayId}:`, {
            hasInstance: !!overlayInstance,
            instanceType: overlayInstance?.constructor?.name,
            hasMethod: typeof overlayInstance?.getDefaultAnimationTarget
          });
        }

        // Fallback to overlay element
        if (!el) {
          lcardsLog.debug(`[AnimationManager] Using overlay element fallback for ${overlayId}`);
          el = overlayElement;
        }

        if (el) {
          targetElements.push(el);
        }
      }

      // If we resolved nothing, fall back to overlay element
      if (targetElements.length === 0) {
        lcardsLog.warn(`[AnimationManager] No targets resolved, using overlay element for ${overlayId}`);
        targetElements.push(overlayElement);
      }

      // Verify target elements are connected to DOM
      const connectedTargets = targetElements.filter(el => el && el.isConnected);
      if (connectedTargets.length === 0) {
        // This is an expected transient condition during DOM transitions (e.g. Lit
        // re-renders after a state change detaches the old element before the new
        // one is ready).  A follow-up playAnimation on the new connected element
        // will succeed moments later.  Only elevate to warn/error when the caller
        // supplied an explicit target selector, which would indicate a real
        // configuration mistake.
        const hasExplicitTarget = !!(finalAnimDef.target || finalAnimDef.targets);
        const logFn = hasExplicitTarget ? lcardsLog.warn.bind(lcardsLog) : lcardsLog.debug.bind(lcardsLog);
        logFn(`[AnimationManager] All target elements disconnected from DOM for ${overlayId} — skipping (transient)`, {
          totalTargets: targetElements.length,
          targetSelectors: finalAnimDef.target || finalAnimDef.targets || 'default'
        });
        return null;
      }

      if (connectedTargets.length < targetElements.length) {
        lcardsLog.warn(`[AnimationManager] Some targets disconnected, animating ${connectedTargets.length}/${targetElements.length} for ${overlayId}`);
        targetElements = connectedTargets;
      }

      lcardsLog.debug(`[AnimationManager] Resolved ${targetElements.length} target(s) for overlay ${overlayId}:`, {
        hasTarget: !!finalAnimDef.target,
        hasTargets: !!finalAnimDef.targets,
        targetCount: targetElements.length
      });

      // Use existing animateElement helper for consistency
      const { animateElement } = window.lcards.anim;

      if (!animateElement) {
        lcardsLog.error('[AnimationManager] animateElement helper not found');
        return null;
      }

      // Get HASS context from SystemsManager
      const hass = this.systemsManager?.getHass?.() || this.systemsManager?._hass;

      // Phase 10: snapshot the raw (pre-resolve) duration so we can tell whether it
      // was a map_range descriptor — resolveAnimCommandParams() below overwrites it
      // with a plain number. Mirrors the same top-level-then-params fallback used
      // for the resolved value at animOptions.duration (line ~917).
      const rawDuration = finalAnimDef.duration ?? finalAnimDef.params?.duration;

      // Resolve map_range descriptors (duration, delay, params) so they work for
      // all animation paths, not just the rules engine path
      finalAnimDef = resolveAnimCommandParams(finalAnimDef, hass);

      // Build animation options for animateElement
      // For stagger presets with multiple targets, pass as array directly to animateElement
      // which will handle them properly via anime.js stagger functionality

      // Resolve ease config: combine string ease + ease_params (from params) into the
      // object form that resolveEasing() understands, e.g.:
      //   ease: 'irregular' + ease_params: {steps:16} → {type:'irregular', params:{steps:16}}
      // For simple string easings (inOutQuad, inOutBounce, etc.) easeConfig stays as the string.
      let easeConfig = finalAnimDef.ease ?? finalAnimDef.easing ?? finalAnimDef.params?.ease ?? finalAnimDef.params?.easing;
      const _easeParams = finalAnimDef.params?.ease_params;
      if (easeConfig && typeof easeConfig === 'string' && _easeParams && Object.keys(_easeParams).length > 0) {
        easeConfig = { type: easeConfig, params: _easeParams };
      }

      const animOptions = {
        type: finalAnimDef.preset || finalAnimDef.type,
        targets: targetElements,  // Pass resolved DOM elements, not original selectors
        root: scopeData.element.getRootNode(),
        pointer: options.pointer ?? null,
        // Pass params nested (not spread) so preset factories can still read
        // preset-specific fields via `def.params || def` (e.g. pulse's max_scale/
        // max_brightness) WITHOUT those fields also leaking onto animOptions
        // itself — a blanket `...finalAnimDef.params` spread here previously
        // put every preset-specific param directly on animOptions, and since
        // _cleanAnimeParams() only strips known meta-params (not arbitrary
        // preset-input fields), they reached anime.js as bogus tween properties
        // (confirmed via a real DOM snapshot showing max_scale="0.398"/
        // max_brightness="0.4846" attributes written onto an animated <g>).
        // Canonical fields (duration/loop/alternate/delay/ease) already have
        // explicit params-fallback below, so the blanket spread was redundant
        // for them and harmful for everything else in params.
        params: finalAnimDef.params,
        duration: finalAnimDef.duration ?? finalAnimDef.params?.duration,
        ease: easeConfig,  // 'ease' is the anime.js v4 name; animateElement reads params.ease
        loop: finalAnimDef.loop ?? finalAnimDef.params?.loop,
        alternate: finalAnimDef.alternate ?? finalAnimDef.params?.alternate,
        delay: finalAnimDef.delay ?? finalAnimDef.params?.delay,
        // Pass other animation def properties except targets/target which we already resolved
        ...Object.fromEntries(
          Object.entries(finalAnimDef).filter(([key]) =>
            !['target', 'targets', 'params', 'preset', 'type', 'duration', 'ease', 'easing', 'loop', 'alternate', 'delay'].includes(key)
          )
        )
      };

      // Callback to track instances as they're created
      // essential_motion: the animation carries meaning (an alert flash) and plays anyway
      const reducedMotion = prefersReducedMotion() && animDef.essential_motion !== true;
      const onInstanceCreated = (instance) => {
        if (!instance) return;
        if (this._stopToken(scopeData, animDef.trigger, animDef) !== stopToken) {
          // Stopped while this was still starting
          this._revertInstance(instance);
          lcardsLog.debug(`[AnimationManager] Stopped before it started: ${animDef.trigger} animation on ${overlayId}`);
          return;
        }
        const currentScope = this.scopes.get(scopeId);
        if (currentScope !== scopeData) {
          // The overlay was destroyed or rebuilt (a re-render) while this was starting
          if (currentScope && this._carriesOver(animDef.trigger, animDef, currentScope.onLoadFired)) {
            if (this._targetsConnected(instance)) {
              this._trackInstance(currentScope, animDef.trigger, instance, animDef);
              return;
            }
            this._revertInstance(instance);
            this.playAnimation(overlayId, animDef, options).catch(() => {});
            return;
          }
          this._revertInstance(instance);
          return;
        }
        if (reducedMotion) {
          this._settleForReducedMotion(instance);
          lcardsLog.debug(`[AnimationManager] Reduced motion: settled ${animDef.trigger} animation on ${overlayId}`);
          return;
        }
        this._trackInstance(scopeData, animDef.trigger, instance, animDef);
        if ((options.seek ?? 0) > 0 && typeof instance.seek === 'function') instance.seek(options.seek);
        lcardsLog.debug(`[AnimationManager] 📌 Tracked anime instance for trigger: ${animDef.trigger}`);
      };

      // Execute animation via animateElement with callback
      // Pass scopeData (which has .scope property) not just the raw scope
      await animateElement(scopeData, animOptions, hass, onInstanceCreated);

      lcardsLog.debug(`[AnimationManager] ▶️ Playing animation on ${overlayId}:`, {
        type: finalAnimDef.type,
        trigger: animDef.trigger,
        duration: finalAnimDef.duration
      });

      // Phase 10: (re-)register or clear this trigger's live map_range duration
      // binding. Always clear first — a re-trigger may have changed the entity,
      // or duration may no longer be map_range-driven, so any prior binding for
      // this trigger must not be left stale.
      const existingBinding = scopeData.liveSpeedBindings.get(animDef.trigger);
      if (existingBinding) {
        this._removeSpeedBinding(existingBinding.entityId, overlayId, animDef.trigger);
        scopeData.liveSpeedBindings.delete(animDef.trigger);
      }
      const isLoopingAnim = !!(finalAnimDef.loop ?? finalAnimDef.params?.loop);
      if (isLoopingAnim && rawDuration && typeof rawDuration === 'object' && rawDuration.map_range?.entity) {
        const entityId = rawDuration.map_range.entity;
        const baseDuration = finalAnimDef.duration ?? finalAnimDef.params?.duration;
        if (typeof baseDuration === 'number' && Number.isFinite(baseDuration) && baseDuration > 0) {
          scopeData.liveSpeedBindings.set(animDef.trigger, { entityId, durationDescriptor: rawDuration, baseDuration });
          this._addSpeedBinding(entityId, overlayId, animDef.trigger);
          lcardsLog.debug(`[AnimationManager] 🔗 Registered live speed binding for ${overlayId}/${animDef.trigger} → ${entityId}`);
        }
      }

      // Track active animation definition
      scopeData.activeAnimations.add(finalAnimDef);

      return finalAnimDef; // Return for API access

    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to play animation on ${overlayId}:`, error);
      return null;
    }
  }

  /**
   * The page's DataSourceManager. It lives on the core singleton, not on the
   * systems manager this manager was built with (CoreSystemsManager has none).
   * @returns {any}
   * @private
   */
  _getDataSourceManager() {
    return this.systemsManager?.dataSourceManager || window.lcards?.core?.dataSourceManager || null;
  }

  /**
   * Resolve datasource-driven parameters in animation definition
   *
   * @param {Object} animDef - Animation definition
   * @returns {Promise<Object>} Resolved parameters
   */
  async resolveDatasourceParams(animDef) {
    const resolved = {};
    const dataSourceManager = this._getDataSourceManager();

    if (!dataSourceManager) {
      return resolved;
    }

    // Get datasource value if specified
    let datasourceValue = null;
    if (animDef.datasource) {
      const datasource = dataSourceManager.getSource(animDef.datasource);
      if (datasource) {
        const currentData = datasource.getCurrentData();
        datasourceValue = currentData?.v ?? null;
      }
    }

    // Resolve template strings in parameters
    for (const [key, value] of Object.entries(animDef)) {
      if (typeof value === 'string' && this.isTemplate(value)) {
        // Build context for template resolution
        const context = {
          datasource: {
            value: datasourceValue
          },
          states: (entityId) => {
            const hass = this.systemsManager?.getHass?.() || this.systemsManager?._hass;
            return hass?.states?.[entityId]?.state;
          }
        };

        // Use TemplateProcessor if available
        // For now, do simple replacement (full template processor integration in Phase 2)
        let resolvedValue = value;
        if (datasourceValue !== null) {
          resolvedValue = value.replace(/\{\{\s*datasource\.value\s*\}\}/g, datasourceValue);
        }

        resolved[key] = resolvedValue;
      }
    }

    return resolved;
  }

  /**
   * Check if a string contains template syntax
   *
   * @param {string} str - String to check
   * @returns {boolean}
   */
  isTemplate(str) {
    return /\{\{.*\}\}|\{%.*%\}/.test(str);
  }

  /**
   * Create an anime.js scope for an overlay
   *
   * @param {string} overlayId - Overlay identifier
   * @param {Element} element - Overlay DOM element
   * @returns {Object} Anime.js scope
   */
  createScopeForOverlay(overlayId, element) {
    try {
      // Use global anime.js to create scope
      const anime = window.lcards?.anim?.animejs;
      if (!anime || !anime.createScope) {
        lcardsLog.error('[AnimationManager] Anime.js createScope not available');
        return null;
      }

      const scope = anime.createScope();

      // Store in global scopes map for compatibility
      if (window.lcards?.anim?.scopes) {
        window.lcards.anim.scopes.set(overlayId, scope);
      }

      lcardsLog.debug(`[AnimationManager] Created scope for overlay: ${overlayId}`);

      return scope;

    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to create scope for ${overlayId}:`, error);
      return null;
    }
  }

  /**
   * Stop all animations on an overlay
   *
   * @param {string} overlayId - Overlay identifier
   */
  stopAnimation(overlayId) {
    const resolved = this._resolveScopeFromOverlay(overlayId);
    if (!resolved) {
      lcardsLog.warn(`[AnimationManager] Cannot stop animations - overlay not found: ${overlayId}`);
      return;
    }

    const { scopeId, scopeData } = resolved;

    try {
      // Use scope's revert method to stop all animations
      if (scopeData.scope && scopeData.scope.revert) {
        scopeData.scope.revert();
      }

      // Clear active animations tracking
      scopeData.activeAnimations.clear();

      lcardsLog.debug(`[AnimationManager] ⏹️ Stopped animations on overlay: ${scopeId}`);

    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to stop animations on ${scopeId}:`, error);
    }
  }

  /**
   * Pause animations on an overlay
   *
   * @param {string} overlayId - Overlay identifier
   */
  pauseOverlay(overlayId) {
    const scopeData = this.scopes.get(overlayId);

    if (!scopeData || !scopeData.scope) {
      lcardsLog.warn(`[AnimationManager] Cannot pause - overlay not found: ${overlayId}`);
      return;
    }

    try {
      if (scopeData.scope.pause) {
        scopeData.scope.pause();
        lcardsLog.debug(`[AnimationManager] ⏸️ Paused animations on overlay: ${overlayId}`);
      }
    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to pause animations on ${overlayId}:`, error);
    }
  }

  /**
   * Resume animations on an overlay
   *
   * @param {string} overlayId - Overlay identifier
   */
  resumeOverlay(overlayId) {
    const scopeData = this.scopes.get(overlayId);

    if (!scopeData || !scopeData.scope) {
      lcardsLog.warn(`[AnimationManager] Cannot resume - overlay not found: ${overlayId}`);
      return;
    }

    try {
      if (scopeData.scope.play) {
        scopeData.scope.play();
        lcardsLog.debug(`[AnimationManager] ▶️ Resumed animations on overlay: ${overlayId}`);
      }
    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to resume animations on ${overlayId}:`, error);
    }
  }

  /**
   * Run and clear any DOM-cleanup callbacks a preset's setup() attached
   * directly to the element (e.g. cascade-color's interactive hover
   * pause/resume listeners, stashed via element._cleanupFns). These live
   * outside anime.js's own scope/instance tracking, so scope.revert() and
   * runningInstances teardown never touch them — this must be called
   * explicitly from every scope-teardown path (recreation and destroy) or
   * the listeners leak onto a detached element.
   *
   * @param {Element} element
   * @private
   */
  _runElementCleanupFns(element) {
    const cleanupFns = /** @type {any} */ (element)?._cleanupFns;
    if (!Array.isArray(cleanupFns) || cleanupFns.length === 0) return;
    cleanupFns.forEach(fn => {
      try {
        fn();
      } catch (error) {
        lcardsLog.warn('[AnimationManager] Error running element cleanup fn:', error);
      }
    });
    /** @type {any} */ (element)._cleanupFns = [];
  }

  /**
   * Destroy scope and cleanup for an overlay
   * Called when overlay is removed
   *
   * @param {string} overlayId - Overlay identifier
   */
  destroyOverlayScope(overlayId) {
    const scopeData = this.scopes.get(overlayId);

    if (!scopeData) {
      return;
    }

    try {
      // ✨ NEW: Cleanup datasource subscriptions for this overlay
      const keysToRemove = [];
      this.datasourceSubscriptions.forEach((cleanup, key) => {
        if (key.startsWith(`${overlayId}:`)) {
          if (typeof cleanup === 'function') {
            try {
              cleanup();
              lcardsLog.debug(`[AnimationManager] Unsubscribed datasource listener: ${key}`);
            } catch (error) {
              lcardsLog.warn(`[AnimationManager] Error unsubscribing datasource ${key}:`, error);
            }
          }
          keysToRemove.push(key);
        }
      });
      keysToRemove.forEach(key => this.datasourceSubscriptions.delete(key));

      // Stop its animations: the anime.js scope never tracked them (see animateElement),
      // so without this a loop keeps running on the detached element
      this._revertAllInstances(scopeData);
      this._clearAllSpeedBindingsForScope(overlayId, scopeData);

      // Cleanup trigger manager
      if (scopeData.triggerManager) {
        scopeData.triggerManager.destroy();
      }

      this._runElementCleanupFns(scopeData.element);

      // Revert and cleanup scope
      if (scopeData.scope && typeof scopeData.scope.revert === 'function') {
        try {
          scopeData.scope.revert();
        } catch (revertError) {
          lcardsLog.warn(`[AnimationManager] Error reverting scope for ${overlayId}:`, revertError);
        }
      }

      // Remove from maps
      this.scopes.delete(overlayId);
      this.activeAnimations.delete(overlayId);

      // Cleanup global scope reference
      if (window.lcards?.anim?.scopes) {
        window.lcards.anim.scopes.delete(overlayId);
      }

      lcardsLog.debug(`[AnimationManager] 🗑️ Destroyed scope for overlay: ${overlayId}`);

    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to destroy scope for ${overlayId}:`, error);
    }
  }

  /**
   * Get all active animations (for Debug API)
   *
   * @returns {Object} Active animations by overlay
   */
  getActiveAnimations() {
    const result = {};

    this.scopes.forEach((scopeData, overlayId) => {
      if (scopeData.activeAnimations.size > 0) {
        result[overlayId] = Array.from(scopeData.activeAnimations).map(anim => ({
          preset: anim.preset,
          trigger: anim.trigger,
          duration: anim.duration
        }));
      }
    });

    return result;
  }

  /**
   * Get all registered animation definitions (for Debug API)
   *
   * @returns {Array} Animation definitions
   */
  getAllAnimationDefinitions() {
    const result = [];

    this.registeredAnimations.forEach((animations, overlayId) => {
      animations.forEach(animDef => {
        result.push({
          overlayId,
          ...animDef
        });
      });
    });

    return result;
  }

  /**
   * Inspect a specific overlay's animation state (for Debug API)
   *
   * @param {string} overlayId - Overlay identifier
   * @returns {Object|null} Overlay animation state
   */
  inspectOverlay(overlayId) {
    const scopeData = this.scopes.get(overlayId);

    if (!scopeData) {
      return null;
    }

    return {
      overlayId,
      hasScope: !!scopeData.scope,
      activeAnimations: Array.from(scopeData.activeAnimations),
      registeredAnimations: this.registeredAnimations.get(overlayId) || [],
      hasTriggerManager: !!scopeData.triggerManager
    };
  }

  /**
   * Cleanup all resources
   */
  dispose() {
    lcardsLog.debug('[AnimationManager] 🧹 Disposing animation system');

    this._unsubscribeReducedMotion?.();
    this._unsubscribeReducedMotion = null;

    // ✨ NEW: Cleanup all datasource subscriptions
    lcardsLog.debug(`[AnimationManager] Cleaning up ${this.datasourceSubscriptions.size} datasource subscriptions`);
    this.datasourceSubscriptions.forEach((cleanup, key) => {
      if (typeof cleanup === 'function') {
        try {
          cleanup();
          lcardsLog.debug(`[AnimationManager] Unsubscribed datasource listener: ${key}`);
        } catch (error) {
          lcardsLog.warn(`[AnimationManager] Error unsubscribing from datasource ${key}:`, error);
        }
      }
    });
    this.datasourceSubscriptions.clear();

    // Destroy all overlay scopes
    Array.from(this.scopes.keys()).forEach(overlayId => {
      this.destroyOverlayScope(overlayId);
    });

    // Clear all maps
    this.scopes.clear();
    this.activeAnimations.clear();
    this.registeredAnimations.clear();
    this._entityToSpeedBindings.clear();

    this.initialized = false;

    lcardsLog.debug('[AnimationManager] ✅ Animation system disposed');
  }

  // ============================================================================
  // SEGMENT ANIMATION SUPPORT
  // Extends AnimationManager to support sub-scope animations for SVG segments
  // ============================================================================

  /**
   * Register segment animations for a card
   * Creates a "sub-scope" under the card's scope for segment-level animations
   *
   * @param {string} cardId - Unique card identifier (e.g., "lcards-button-123")
   * @param {string} segmentId - Segment identifier
   * @param {Array} animations - Animation definitions array
   * @param {Element} segmentElement - SVG element to animate
   */
  async registerSegmentAnimations(cardId, segmentId, animations, segmentElement) {
    if (!animations || animations.length === 0) {
      return;
    }

    const scopeKey = `${cardId}:segment:${segmentId}`;

    lcardsLog.debug(`[AnimationManager] Registering segment animations`, {
      cardId,
      segmentId,
      scopeKey,
      animationCount: animations.length
    });

    try {
      // Create scope for this segment if it doesn't exist
      if (!this.scopes.has(scopeKey)) {
        // Create anime.js scope
        const scope = this.createScopeForOverlay(scopeKey, segmentElement);

        // Create trigger manager for segment
        const triggerManager = new TriggerManager(scopeKey, segmentElement, this);

        // Store segment scope data
        this.scopes.set(scopeKey, {
          scope: scope,
          overlay: { animations: animations },
          element: segmentElement,
          activeAnimations: new Set(),
          triggerManager: triggerManager,
          runningInstances: new Map(),
          // Phase 10: live map_range duration bindings for looping animations.
          liveSpeedBindings: new Map(),
          // Segment-specific metadata
          isSegment: true,
          cardId: cardId,
          segmentId: segmentId,
          // Track whether on_load animations have already fired
          onLoadFired: false
        });

        lcardsLog.debug(`[AnimationManager] Created segment scope: ${scopeKey}`);
      }

      const scopeData = this.scopes.get(scopeKey);

      // Register each animation with its trigger
      for (const animDef of animations) {
        // Respect the enabled flag — false suppresses registration entirely
        if (animDef.enabled === false) {
          lcardsLog.debug(`[AnimationManager] Skipping disabled animation "${animDef.id ?? '(no id)'}" on ${scopeKey}`);
          continue;
        }

        const trigger = animDef.trigger || 'on_load';

        // Register with trigger manager
        scopeData.triggerManager.register(trigger, this.resolveAnimationDefinition(animDef));

        // For on_load triggers, execute immediately (but only once)
        if (trigger === 'on_load') {
          if (!scopeData.onLoadFired) {
            scopeData.onLoadFired = true;
            await this.playAnimation(scopeKey, this.resolveAnimationDefinition(animDef));
          } else {
            lcardsLog.debug(`[AnimationManager] Skipping on_load animation (already fired for ${scopeKey})`);
          }
        }

        // For on_entity_change triggers, setup is handled by the card
        // (card tracks entity changes and calls playSegmentAnimation)
      }

      // Same rationale as onOverlayRendered() — must run after the full batch (#386).
      scopeData.triggerManager.finalizeRegistrations();

      this._maybeFireOnShow(scopeKey);

      lcardsLog.debug(`[AnimationManager] ✅ Registered ${animations.length} animations for segment: ${scopeKey}`);

    } catch (error) {
      lcardsLog.error(`[AnimationManager] Failed to register segment animations:`, error);
    }
  }

  /**
   * Play animation on a specific segment
   *
   * @param {string} cardId - Card identifier
   * @param {string} segmentId - Segment identifier
   * @param {string} trigger - Animation trigger (on_tap, on_hover, on_entity_change, etc.)
   */
  async playSegmentAnimation(cardId, segmentId, trigger) {
    const scopeKey = `${cardId}:segment:${segmentId}`;
    const scopeData = this.scopes.get(scopeKey);

    if (!scopeData) {
      lcardsLog.debug(`[AnimationManager] No segment scope found: ${scopeKey}`);
      return;
    }

    // Verify element is still connected to DOM
    if (!scopeData.element || !scopeData.element.isConnected) {
      lcardsLog.warn(`[AnimationManager] Segment element disconnected, skipping animation: ${scopeKey}`);
      return;
    }

    // Get animations registered for this trigger
    const triggerManager = scopeData.triggerManager;
    if (!triggerManager || !triggerManager.registrations.has(trigger)) {
      lcardsLog.debug(`[AnimationManager] No segment animations for ${scopeKey} on trigger: ${trigger}`);
      return;
    }

    const animations = triggerManager.registrations.get(trigger) || [];

    if (animations.length === 0) {
      return;
    }

    lcardsLog.debug(`[AnimationManager] 🎬 Playing ${animations.length} segment animation(s) for ${scopeKey} on ${trigger}`);

    // Execute each animation
    for (const animDef of animations) {
      try {
        await this.playAnimation(scopeKey, animDef);
      } catch (error) {
        lcardsLog.error(`[AnimationManager] Failed to play segment animation:`, error);
      }
    }
  }

  /**
   * Stop animations for a specific segment
   *
   * @param {string} cardId - Card identifier
   * @param {string} segmentId - Segment identifier
   * @param {string|null} [trigger] - Optional trigger type to stop (stops all if not specified)
   */
  stopSegmentAnimations(cardId, segmentId, trigger = null) {
    const scopeKey = `${cardId}:segment:${segmentId}`;
    this.stopAnimations(scopeKey, trigger);
  }

  /**
   * Destroy all segment scopes for a card
   * Called when card is disconnected
   *
   * @param {string} cardId - Card identifier
   */
  destroyCardSegmentScopes(cardId) {
    const keysToDestroy = [];

    // Find all segment scopes for this card
    this.scopes.forEach((scopeData, scopeKey) => {
      // (a dashboard that is built again has a new card with the same id: its segments are on the page, and stay)
      if (scopeData.isSegment && scopeData.cardId === cardId && !scopeData.element?.isConnected) {
        keysToDestroy.push(scopeKey);
      }
    });

    // Destroy each segment scope
    keysToDestroy.forEach(scopeKey => {
      this.destroyOverlayScope(scopeKey);
    });

    if (keysToDestroy.length > 0) {
      lcardsLog.debug(`[AnimationManager] 🗑️ Destroyed ${keysToDestroy.length} segment scopes for card: ${cardId}`);
    }
  }

  /**
   * Get debug information about the animation manager state
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    return {
      type: 'AnimationManager',
      initialized: this.initialized || false,
      scopesCount: this.scopes?.size || 0,
      activeAnimationsCount: this.activeAnimations?.size || 0,
      registeredAnimationsCount: this.registeredAnimations?.size || 0,
      hasMountEl: !!this.mountEl,
      hasSystemsManager: !!this.systemsManager
    };
  }
}
