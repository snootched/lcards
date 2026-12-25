/**
 * LCARdS Action Handler
 *
 * Unified action handler with full animation support, late-binding, and shadow DOM awareness.
 * Handles all Home Assistant action types plus animation triggers.
 *
 * Features:
 * - TriggerManager integration for animations
 * - Late-binding support for AnimationManager
 * - Shadow DOM event handling
 * - All action types: tap, hold, double-tap, hover, leave
 * - Action execution: toggle, more-info, call-service, navigate, url
 *
 * Used by both LCARdS card and MSD card systems.
 */

import { lcardsLog, lcardsGetGlobalLogLevel } from '../utils/lcards-logging.js';
import { TriggerManager } from '../core/animation/TriggerManager.js';
import { showConfirmDialog } from '../utils/lcards-confirm-dialog.js';
import { attachGestures, gestureTiming } from './gestures.js';
import { isConsoleAction, isPlayAction, playOptions, consoleActionValue, consoleActionValues, consoleOfAction } from '../core/bindings/console-action.js';

/**
 * States a toggle turns on from (Home Assistant's STATES_OFF, src/common/const.ts
 * in the frontend); any other state turns off.
 */
export const TOGGLE_OFF_STATES = ['closed', 'locked', 'off'];

/**
 * The sound event for a gesture's action: toggle_on / toggle_off for a toggle
 * (by the entity's state, as the toggle itself decides), the gesture's own
 * event otherwise, and null for an action that does nothing.
 * @param {any} actionConfig
 * @param {string|undefined|null} state - the toggled entity's state
 * @param {string} fallback - e.g. card_tap
 * @returns {string|null}
 */
export function actionSoundEvent(actionConfig, state, fallback) {
    if (!actionConfig?.action || actionConfig.action === 'none') return null;
    if (actionConfig.action === 'toggle' && state != null) return TOGGLE_OFF_STATES.includes(state) ? 'toggle_on' : 'toggle_off';
    return fallback;
}

/**
 * Domains whose toggle is not turn_on / turn_off: Home Assistant's
 * SPECIAL_TOGGLE_ACTIONS (src/common/entity/get_toggle_action.ts in the
 * frontend). A domain with only `on` calls it both ways.
 * @type {Record<string, { on: string, off?: string }>}
 */
export const SPECIAL_TOGGLE_ACTIONS = {
    button: { on: 'press' },
    camera: { on: 'turn_on', off: 'turn_off' },
    climate: { on: 'turn_on', off: 'turn_off' },
    cover: { on: 'open_cover', off: 'close_cover' },
    input_button: { on: 'press' },
    lock: { on: 'unlock', off: 'lock' },
    media_player: { on: 'turn_on', off: 'turn_off' },
    scene: { on: 'turn_on' },
    siren: { on: 'turn_on', off: 'turn_off' },
    valve: { on: 'open_valve', off: 'close_valve' }
};

/**
 * The service a toggle calls, as Home Assistant's own toggle picks it: from
 * the entity's state (off, closed, locked: on; else off) and its domain. A
 * group goes through the homeassistant domain. With no known state, the
 * domain's own toggle service.
 * @param {string} entityId
 * @param {string | undefined} state
 * @returns {{ domain: string, service: string }}
 */
export function toggleService(entityId, state) {
    const domain = entityId.split('.')[0];
    if (state === undefined) return { domain, service: 'toggle' };
    const turnOn = TOGGLE_OFF_STATES.includes(state);
    const special = SPECIAL_TOGGLE_ACTIONS[domain];
    const service = special?.[turnOn ? 'on' : 'off'] || special?.on || (turnOn ? 'turn_on' : 'turn_off');
    return { domain: domain === 'group' ? 'homeassistant' : domain, service };
}

/**
 * Whether an action asks first, as Home Assistant decides it
 * (frontend src/panels/lovelace/common/handle-action.ts): `confirmation: true`
 * or an object, unless the current user is in its `exemptions`.
 * @param {any} actionConfig
 * @param {any} hass
 * @returns {boolean}
 */
export function confirmationApplies(actionConfig, hass) {
    const confirmation = actionConfig?.confirmation;
    if (confirmation === true) return true;
    if (!confirmation || typeof confirmation !== 'object') return false;
    const exemptions = confirmation.exemptions;
    return !(Array.isArray(exemptions) && exemptions.some((e) => e?.user === hass?.user?.id));
}

/**
 * The question a confirmation asks: its own `text`, else Home Assistant's
 * translated "Are you sure you want to run action '...'?" naming the action
 * as Home Assistant does (for perform-action, "Domain: Action name" from the
 * backend translations; otherwise the action's editor label, else its type).
 * @param {any} actionConfig
 * @param {any} hass
 * @returns {Promise<string>}
 */
export async function confirmationText(actionConfig, hass) {
    const confirmation = typeof actionConfig?.confirmation === 'object' ? actionConfig.confirmation : {};
    if (confirmation.text) return confirmation.text;
    const action = actionConfig?.action;
    /** @type {string|undefined} */
    let actionName;
    if (action === 'call-service' || action === 'perform-action') {
        const [domain, service] = String(actionConfig.perform_action || actionConfig.service || '').split('.', 2);
        const serviceInfo = hass?.services?.[domain]?.[service];
        if (serviceInfo) {
            try {
                const titles = await hass.loadBackendTranslation?.('title');
                const services = (await hass.loadBackendTranslation?.('services')) ?? titles ?? hass.localize;
                const domainName = services?.(`component.${domain}.title`) || domain;
                const serviceName = services?.(`component.${domain}.services.${service}.name`, serviceInfo.description_placeholders) || serviceInfo.name || service;
                actionName = `${domainName}: ${serviceName}`;
            } catch (err) {
                lcardsLog.debug('[LCARdSActionHandler] Could not load action names for the confirmation', err);
            }
        }
    }
    actionName ||= hass?.localize?.(`ui.panel.lovelace.editor.action-editor.actions.${action}`) || action;
    return hass?.localize?.('ui.panel.lovelace.cards.actions.action_confirmation', { action: actionName })
        || `Are you sure you want to run action '${actionName}'?`;
}

/**
 * Fire Home Assistant's haptic event (the Companion apps vibrate), as its own
 * action handling does: `light` for a toggle or a performed action, `warning`
 * before a confirmation, `failure` when an action cannot run (Home Assistant
 * fires it itself for a refused call).
 * @param {'light'|'warning'|'failure'|'success'|'medium'|'heavy'|'selection'} type
 */
export function forwardHaptic(type) {
    window.dispatchEvent(new CustomEvent('haptic', { detail: type }));
}

/**
 * Call a Home Assistant action for a gesture: the `light` haptic at once, and a
 * refused or failed call is logged instead of being left as an unhandled
 * promise rejection. No `failure` haptic here: Home Assistant's own
 * `hass.callService` already fires it and shows its message
 * (frontend `src/state/connection-mixin.ts`), so a second one vibrated twice.
 * @param {any} hass
 * @param {string} domain
 * @param {string} service
 * @param {Record<string, any>} [data]
 * @param {any} [target]
 * @returns {Promise<boolean>} whether Home Assistant accepted the call
 */
export async function callServiceForGesture(hass, domain, service, data, target) {
    forwardHaptic('light');
    try {
        await hass.callService(domain, service, data, target);
        return true;
    } catch (err) {
        lcardsLog.warn(`[LCARdSActionHandler] ${domain}.${service} failed`, err);
        return false;
    }
}

/**
 * Whether an action is denied before anything is sent, read from what the browser
 * already holds (never a round trip, so a tap is answered at once):
 *
 * - a toggle with no entity, with an entity Home Assistant does not have, or with one
 *   that is `unavailable` (Home Assistant cannot switch it);
 * - a perform-action with no action name, or with one Home Assistant has not
 *   registered (a typo, an integration that is not loaded).
 *
 * A perform-action on an unavailable entity still runs, as it may be meant to wake
 * the device. The tap sound is skipped for a denied action; the caller plays
 * `card_denied` and fires `on_denied` once the action resolves `false`.
 * @param {any} actionConfig
 * @param {any} hass
 * @param {string|null} [defaultEntity]
 * @returns {boolean}
 */
export function deniedBeforeRunning(actionConfig, hass, defaultEntity = null) {
    const action = actionConfig?.action;
    if (action === 'toggle') {
        const entityId = actionConfig.entity || defaultEntity;
        if (!entityId) return true;
        if (!hass?.states) return false;
        const state = hass.states[entityId];
        return !state || state.state === 'unavailable';
    }
    if (action === 'perform-action' || action === 'call-service') {
        const name = actionConfig.perform_action ?? actionConfig.service;
        if (!name) return true;
        return actionUnregistered(hass, String(name));
    }
    return false;
}

/**
 * Whether Home Assistant has no action of this name. Only a plain `domain.action`
 * name is judged, and only against a registry that has loaded.
 * @param {any} hass
 * @param {string} name
 * @returns {boolean}
 */
function actionUnregistered(hass, name) {
    const services = hass?.services;
    if (!services || typeof services !== 'object' || !Object.keys(services).length) return false;
    const match = /^([a-z0-9_]+)\.([a-z0-9_]+)$/.exec(name);
    if (!match) return false;
    return !services[match[1]] || !(match[2] in services[match[1]]);
}

/**
 * Action handler for LCARdS cards
 *
 * Provides unified action handling across all card types:
 * - tap_action, hold_action, double_tap_action
 * - Animation triggers: on_tap, on_hold, on_double_tap, on_hover, on_leave
 * - Shadow DOM support
 * - Late-binding for AnimationManager
 */
/**
 * Viewport position of a mouse, pointer or touch event, or null (keyboard activation).
 * @param {any} event
 * @returns {{ clientX: number, clientY: number }|null}
 */
export function pointerOf(event) {
    const point = event?.touches?.[0] ?? event?.changedTouches?.[0] ?? event;
    const { clientX, clientY } = point ?? {};
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
    // A keyboard "click" reports 0,0
    if (clientX === 0 && clientY === 0 && event?.detail === 0) return null;
    return { clientX, clientY };
}

/**
 * The console the card around an element names (`console:` in its config), looking
 * outward through shadow roots.
 * @param {any} element
 * @returns {string | null}
 */
function cardConsoleOf(element) {
    let node = element;
    for (let i = 0; node && i < 12; i++) {
        const id = node.config?.console ?? node._config?.console;
        if (typeof id === 'string' && id) return id;
        node = node.parentNode ?? node.host ?? null;
        if (node && node.nodeType === 11) node = /** @type {any} */ (node).host ?? null;
    }
    return null;
}

/**
 * One instance per card (LCARdSCard creates `this._actionHandler`); there is no
 * page-wide action handler.
 */
export class LCARdSActionHandler {

    /** Asks the user to confirm (replaced in tests). */
    confirmDialog = showConfirmDialog;

    /**
     * Setup action handlers on element with full animation support
     *
     * Modern implementation that supports:
     * - Shadow DOM elements
     * - Animation triggers via TriggerManager
     * - Late-binding for AnimationManager
     * - All event types: tap, hold, double-tap, hover, leave
     *
     * @param {HTMLElement} element - Target element (can be in shadow DOM)
     * @param {Object} actions - Action configurations (tap_action, hold_action, double_tap_action)
     * @param {Object} hass - Home Assistant instance
     * @param {object} [options] - Additional options
     * @param {Object} options.animationManager - AnimationManager instance for triggering animations
     * @param {string} options.elementId - Element ID for animation targeting
     * @param {Array} options.animations - Animation configurations for late-binding
     * @param {Function} options.getAnimationSetup - Callback to get animation setup (overlayId, elementSelector)
     * @param {Function} [options.getAnimationManager] - Getter for AnimationManager (late-binding)
     * @param {Object} options.shadowRoot - Shadow root for element queries
     * @param {string} options.entity - Default entity ID for actions (fallback if action.entity not specified)
     * @param {Object} [options.soundOverride] - Per-event sound override config
     * @param {boolean} [options.disableHover] - When true, suppresses pointer cursor and hover/leave animation handlers
     * @param {Function} [options.getHass] - Returns the card's current hass at action time (falls back to `hass`)
     * @param {boolean} [options.segmentsOwnHold] - A hold that starts inside a `[data-lcards-segment]` child is left to that segment's own handler (taps always are)
     * @returns {Function} Cleanup function
     */
    setupActions(element, actions = {}, hass, options = /** @type {any} */ ({})) {
        if (!element) {
            return () => {};
        }

        const cleanupFunctions = [];
        const hasActions = actions.tap_action || actions.hold_action || actions.double_tap_action;
        const animationManager = options.animationManager;
        const elementId = options.elementId || element.id || element.getAttribute('data-overlay-id');
        const defaultEntity = options.entity; // Fallback entity for actions
        // The card's hass at action time: a handler set up once (a data grid cell) must not
        // act on the states it was set up with (a toggle would keep sending the same service)
        const liveHass = () => options.getHass?.() ?? hass;

        lcardsLog.debug(`[LCARdSActionHandler] Setting up actions:`, {
            elementId,
            hasActions,
            hasAnimationManager: !!animationManager,
            defaultEntity,
            actionTypes: Object.keys(actions).filter(k => k.endsWith('_action') && actions[k])
        });

        // Create TriggerManager for animation handling (even if no actions)
        // Uses late-binding pattern: if AnimationManager isn't ready, store for later
        let triggerManager = null;
        let pendingAnimationSetup = null;

        // ALWAYS register animation scope (even without animations) for rule-based targeting
        if (elementId && animationManager) {
            const animationSetup = options.getAnimationSetup?.() || {};
            // Prefer the caller's explicit elementId over getAnimationSetup()'s overlayId —
            // getAnimationSetup() always returns a truthy default (e.g. `lcards-card-${guid}`),
            // so callers that register multiple overlays per card instance (e.g. lcards-slider's
            // four border sides) need their distinct elementId to win, or every call collides
            // on the same overlayId and each new call tears down the previous one's scope.
            const overlayId = elementId || animationSetup.overlayId;
            const shadowRoot = options.shadowRoot;
            const targetElement = shadowRoot?.querySelector(animationSetup.elementSelector || '[data-overlay-id]') || element;

            // Register overlay scope with AnimationManager (creates empty scope for rule-based animations)
            if (animationManager.onOverlayRendered) {
                animationManager.onOverlayRendered(overlayId, targetElement, { animations: options.animations || [] });
                lcardsLog.debug(`[LCARdSActionHandler] Registered animation scope: ${overlayId} (${options.animations?.length || 0} animations)`);
            }

        } else if (elementId && options.animations && !animationManager) {
            // AnimationManager not ready - store for late binding
            const animationSetup = options.getAnimationSetup?.() || {};
            const overlayId = elementId || animationSetup.overlayId;

            lcardsLog.debug(`[LCARdSActionHandler] AnimationManager not ready, storing for late binding:`, {
                overlayId,
                animationCount: options.animations.length
            });

            pendingAnimationSetup = {
                overlayId,
                animations: options.animations,
                elementSelector: animationSetup.elementSelector || '[data-overlay-id]',
                element,
                shadowRoot: options.shadowRoot
            };
        }

        // Helper to ensure animations are registered (late-binding)
        const ensureAnimationsRegistered = async () => {
            if (!pendingAnimationSetup) {
                return; // Already registered or no animations
            }

            // Try to get AnimationManager via:
            // 1. Provided getter function (preferred)
            // 2. Core singleton as fallback
            let currentAnimationManager = options.getAnimationManager?.();
            if (!currentAnimationManager) {
                const core = window.lcards?.core;
                currentAnimationManager = core?.getAnimationManager?.();
            }

            if (!currentAnimationManager) {
                lcardsLog.warn(`[LCARdSActionHandler] AnimationManager still not available for late binding`);
                return;
            }

            const { overlayId, animations, elementSelector, shadowRoot } = pendingAnimationSetup;

            lcardsLog.debug(`[LCARdSActionHandler] 🎬 Late-binding animation registration for ${overlayId}:`, {
                animationCount: animations.length,
                triggers: animations.map(a => a.trigger || 'on_tap')
            });

            // Find the target element
            const targetElement = shadowRoot?.querySelector(elementSelector) || element;

            if (!targetElement) {
                lcardsLog.warn(`[LCARdSActionHandler] Target element not found for late binding: ${elementSelector}`);
                return;
            }

            // Create anime.js scope for this overlay
            const scope = currentAnimationManager.createScopeForOverlay(overlayId, targetElement);

            // Create TriggerManager
            triggerManager = new TriggerManager(overlayId, targetElement, currentAnimationManager);

            // Store scope data in AnimationManager
            currentAnimationManager.scopes.set(overlayId, {
                scope: scope,
                overlay: { animations },
                element: targetElement,
                activeAnimations: new Set(),
                triggerManager: triggerManager,
                runningInstances: new Map()
            });

            lcardsLog.debug(`[LCARdSActionHandler] Created scope for overlay: ${overlayId}`);

            // Register each animation using AnimationManager.registerAnimation()
            for (const animConfig of animations) {
                await currentAnimationManager.registerAnimation(overlayId, animConfig);
            }

            // Set up trigger listeners only after the full batch is registered — see
            // TriggerManager.finalizeRegistrations() docblock (#386).
            triggerManager.finalizeRegistrations();

            lcardsLog.debug(`[LCARdSActionHandler] ✅ TriggerManager created (late-binding) with ${animations.length} animations`);

            // Clear pending setup
            pendingAnimationSetup = null;
        };

        // Set cursor styling for actionable elements
        // Skip when the card is in non-interactive (decorative) mode.
        if (hasActions && !options.disableHover) {
            element.style.cursor = 'pointer';
            cleanupFunctions.push(() => {
                element.style.cursor = '';
            });
        }

        // Sound playback helper — respects card-level sound_override config
        // options.soundOverride = { tap: 'assetKey', hold: null, ... }
        // null = silence that event; undefined key = use scheme default
        const playSound = (eventType) => {
            const sm = window.lcards?.core?.soundManager;
            if (!sm) return;
            const override = options.soundOverride || {};
            if (eventType in override) {
                sm.play(eventType, { cardOverride: override[eventType] });
            } else {
                sm.play(eventType);
            }
        };

        // Plays toggle_on/toggle_off if actionConfig is a toggle and entity state is known.
        // Returns true if a toggle sound was played; caller should skip the generic fallback.
        const playToggleSound = (actionConfig, defaultEntityId) => {
            if (actionConfig?.action !== 'toggle') return false;
            const entityId = actionConfig.entity || defaultEntityId || options.entity;
            const now = liveHass();
            if (!entityId || !now?.states?.[entityId]) return false;
            const state = now.states[entityId].state;
            playSound(TOGGLE_OFF_STATES.includes(state) ? 'toggle_on' : 'toggle_off');
            return true;
        };

        // The sound for a gesture: its toggle sound, else the generic one. Nothing
        // for an action that does nothing (action: none, or none set).
        const playActionSound = (actionConfig, defaultEntityId, eventType) => {
            if (!actionConfig?.action || actionConfig.action === 'none') return;
            if (!playToggleSound(actionConfig, defaultEntityId)) playSound(eventType);
        };

        // Taps, holds and hover come from one gesture recogniser (src/base/gestures.js),
        // listening in the capture phase (SVG in shadow DOM, like MSD).
        /** Is the event target inside a segment with its own handler? */
        const insideSegment = (target) => {
            for (let n = target; n && n !== element; n = n.parentElement) {
                if (n.hasAttribute?.('data-lcards-segment')) return true;
            }
            return false;
        };

        /**
         * Run an action with its sound (skipped when the action is denied before it is
         * sent: a toggle on an unavailable entity), then, when it was denied, play
         * card_denied and fire on_denied.
         * @param {any} actionConfig
         * @param {string} soundEvent
         * @param {boolean} [withSound=true]
         */
        const act = async (actionConfig, soundEvent, withSound = true) => {
            const hassNow = liveHass();
            if (withSound && !deniedBeforeRunning(actionConfig, hassNow, defaultEntity)) {
                playActionSound(actionConfig, defaultEntity, soundEvent);
            }
            const result = await this._executeAction(actionConfig, hassNow, element, defaultEntity);
            if (result !== false) return;
            playSound('card_denied');
            await ensureAnimationsRegistered();
            const currentAnimationManager = options.getAnimationManager?.() || window.lcards?.core?.getAnimationManager?.();
            if (currentAnimationManager && elementId) {
                currentAnimationManager.triggerAnimations(elementId, 'on_denied');
            }
        };

        /** Run the tap (or double tap) action with its animation and sound. */
        const runTap = async (event, actionConfig, trigger, soundEvent) => {
            // The tap point, for stagger `from: 'pointer'` (tap-ripple)
            const tapContext = { pointer: pointerOf(event) };
            // Ensure animations are registered (late-binding if needed)
            await ensureAnimationsRegistered();
            const currentAnimationManager = options.getAnimationManager?.() || window.lcards?.core?.getAnimationManager?.();
            if (currentAnimationManager && elementId) {
                currentAnimationManager.triggerAnimations(elementId, trigger, tapContext);
            }
            act(actionConfig, soundEvent);
        };

        /** @type {import('./gestures.js').GestureHandlers} */
        const gestureHandlers = {};
        if (actions.tap_action || actions.double_tap_action) {
            // With a double_tap_action a single tap waits 300 ms for a second one (the
            // module's double-tap window); a card without one taps at once.
            gestureHandlers.onTap = ({ event }) => {
                if (!actions.tap_action) return;
                lcardsLog.debug(`[LCARdSActionHandler] 🎯 Tap action triggered`);
                runTap(event, actions.tap_action, 'on_tap', 'card_tap');
            };
            // A double tap that does nothing (action none, no on_double_tap animation) would only
            // hold every single tap 300 ms: the select menu sets none on each option so the
            // button keeps its own default off, and a keypad key felt a tap behind (2026-12-22)
            const doubleDoesNothing = actions.double_tap_action?.action === 'none'
                && !(options.animations || []).some((/** @type {any} */ a) => a?.trigger === 'on_double_tap');
            if (actions.double_tap_action && !doubleDoesNothing) {
                gestureHandlers.onDoubleTap = ({ event }) => {
                    lcardsLog.debug(`[LCARdSActionHandler] 🎯 Double-tap action triggered`);
                    runTap(event, actions.double_tap_action, 'on_double_tap', 'card_double_tap');
                };
            }
        }
        if (actions.hold_action) {
            gestureHandlers.onHold = async ({ event }) => {
                const holdContext = { pointer: pointerOf(event) };
                lcardsLog.debug(`[LCARdSActionHandler] 🎯 Hold action triggered`);
                await ensureAnimationsRegistered();
                const currentAnimationManager = options.getAnimationManager?.() || window.lcards?.core?.getAnimationManager?.();
                if (currentAnimationManager && elementId) {
                    currentAnimationManager.triggerAnimations(elementId, 'on_hold', holdContext);
                }
                act(actions.hold_action, 'card_hold');
            };
            // hold_action.repeat: the action again while the press lasts; its sound at
            // most once per 150 ms, so a fast repeat does not stack beeps. Not with a
            // confirmation: every repeat would ask again.
            let lastRepeatSound = 0;
            if (!actions.hold_action.confirmation) gestureHandlers.onHoldRepeat = () => {
                const now = Date.now();
                const withSound = now - lastRepeatSound >= 150;
                if (withSound) lastRepeatSound = now;
                act(actions.hold_action, 'card_hold', withSound);
            };
        }

        // on_press / on_release animations: the finger lands, and lifts (or the press is
        // cancelled: a scroll took it, or the pointer left), so a press animation always
        // has its counterpart. A looping on_press animation stops on release, as on_hover
        // stops on leave. Listened for only when the card has one.
        const pressTriggers = (options.animations || []).some(a => a?.trigger === 'on_press' || a?.trigger === 'on_release');
        if (elementId && pressTriggers) {
            gestureHandlers.onPress = async ({ event }) => {
                await ensureAnimationsRegistered();
                const currentAnimationManager = options.getAnimationManager?.() || window.lcards?.core?.getAnimationManager?.();
                currentAnimationManager?.triggerAnimations(elementId, 'on_press', { pointer: pointerOf(event) });
            };
            gestureHandlers.onRelease = async () => {
                await ensureAnimationsRegistered();
                const currentAnimationManager = options.getAnimationManager?.() || window.lcards?.core?.getAnimationManager?.();
                if (!currentAnimationManager) return;
                currentAnimationManager.stopAnimations?.(elementId, 'on_press');
                currentAnimationManager.triggerAnimations(elementId, 'on_release');
            };
        }

        // Hover animations (skipped when disableHover is set: non-interactive /
        // decorative mode). Only a pointer that hovers starts them, never a touch.
        if (elementId && !options.disableHover) {
            gestureHandlers.onHoverStart = async () => {
                lcardsLog.trace(`[LCARdSActionHandler] Hover on ${elementId}`);
                await ensureAnimationsRegistered();
                const currentAnimationManager = options.getAnimationManager?.() || window.lcards?.core?.getAnimationManager?.();
                if (currentAnimationManager && elementId) {
                    currentAnimationManager.triggerAnimations(elementId, 'on_hover');
                }
                playSound('card_hover');
            };
            gestureHandlers.onHoverEnd = async () => {
                await ensureAnimationsRegistered();
                const currentAnimationManager = options.getAnimationManager?.() || window.lcards?.core?.getAnimationManager?.();
                if (currentAnimationManager && elementId) {
                    // Stop looping hover animations and trigger leave animations
                    currentAnimationManager.stopAnimations?.(elementId, 'on_hover');
                    currentAnimationManager.triggerAnimations(elementId, 'on_leave');
                }
            };
        }

        if (Object.keys(gestureHandlers).length) {
            cleanupFunctions.push(attachGestures(element, gestureHandlers, {
                // hold_action.hold_time / repeat / repeat_limit, double_tap_action.window
                ...gestureTiming(actions),
                capture: true,
                // Taps inside a segment are always the segment's; holds only when the
                // card says its segments own them (an elbow segment with its own input)
                ignore: (target, kind) => (kind === 'click' || !!options.segmentsOwnHold) && insideSegment(target)
            }));
        }

        // Add visual indicator that handlers are attached
        element.setAttribute('data-lcards-actions-attached', 'true');
        element.setAttribute('data-lcards-handler-count', String(cleanupFunctions.length));

        // Only at trace level: the computed style and the bounding box each force a
        // synchronous style and layout pass, and log arguments are evaluated even when
        // the level is off (8% of a 30-card burst, 2026-12-09 perf review).
        if (lcardsGetGlobalLogLevel() === 'trace') {
            lcardsLog.trace(`[LCARdSActionHandler] ✅ Actions setup complete - ${cleanupFunctions.length} handlers attached to ${element.tagName} element`, {
                elementId,
                elementSelector: element.getAttribute('data-button-id') || element.getAttribute('data-overlay-id') || element.id,
                hasPointerEvents: window.getComputedStyle(element).pointerEvents,
                boundingBox: element.getBoundingClientRect()
            });
        }

        return () => {
            lcardsLog.debug(`[LCARdSActionHandler] 🧹 Cleaning up ${cleanupFunctions.length} action listeners`);
            element.removeAttribute('data-lcards-actions-attached');
            element.removeAttribute('data-lcards-handler-count');
            cleanupFunctions.forEach(cleanup => cleanup());
        };
    }

    /**
     * Run one action now, for things that are not elements with listeners
     * (an astrometrics point picked on a canvas). Same action types as
     * setupActions(); no sounds or animations (the caller plays those).
     * @param {Object} actionConfig - e.g. { action: 'more-info', entity }
     * @param {Object} hass
     * @param {HTMLElement} element - dispatches more-info and assist events
     * @param {string|null} [defaultEntity] - when the action names none
     * @returns {Promise<boolean|undefined>|undefined} as _executeAction(): `false` when denied
     */
    runAction(actionConfig, hass, element, defaultEntity = null) {
        if (!this._validateActionConfig(actionConfig)) return undefined;
        return this._executeAction(actionConfig, hass, element, defaultEntity);
    }

    /**
     * Execute action configuration
     * @private
     * @param {*} [defaultEntity]
     * @returns {Promise<boolean|undefined>|undefined} resolves `false` when the action
     *   was denied (a toggle on an unavailable entity, or Home Assistant refused the
     *   call): the caller plays `card_denied` and fires `on_denied`
     */
    _executeAction(actionConfig, hass, element, defaultEntity = null) {
        if (!actionConfig || !hass) {
            return undefined;
        }
        if (confirmationApplies(actionConfig, hass)) {
            return this._confirmThenRun(actionConfig, hass, element, defaultEntity);
        }
        return this._runAction(actionConfig, hass, element, defaultEntity);
    }

    /**
     * Ask first (an action with `confirmation`), then run it if confirmed. The
     * tap's sound and animation have already played; only the action waits.
     * @private
     * @param {any} actionConfig
     * @param {any} hass
     * @param {any} element
     * @param {*} [defaultEntity]
     * @returns {Promise<boolean|undefined>} as _runAction() once confirmed; undefined when cancelled
     */
    async _confirmThenRun(actionConfig, hass, element, defaultEntity = null) {
        const confirmation = typeof actionConfig.confirmation === 'object' ? actionConfig.confirmation : {};
        forwardHaptic('warning');
        const confirmed = await this.confirmDialog({
            title: confirmation.title,
            message: await confirmationText(actionConfig, hass),
            confirmText: confirmation.confirm_text || hass.localize?.('ui.common.ok') || 'OK',
            dismissText: confirmation.dismiss_text || hass.localize?.('ui.common.cancel') || 'Cancel',
            startEl: element
        });
        if (!confirmed) return undefined;
        return this._runAction(actionConfig, hass, element, defaultEntity);
    }

    /**
     * Run an action now (any confirmation already given)
     * @private
     * @param {any} actionConfig
     * @param {any} hass
     * @param {any} element
     * @param {*} [defaultEntity]
     * @returns {Promise<boolean>|undefined} toggle and perform-action: whether Home
     *   Assistant was asked and accepted (false: denied); other actions: undefined
     */
    _runAction(actionConfig, hass, element, defaultEntity = null) {
        const action = actionConfig.action;
        // Use entity from action config, or fall back to defaultEntity, or element data attribute
        const entityId = actionConfig.entity || defaultEntity || element?.dataset?.entity;

        switch (action) {
            case 'toggle':
                return this._handleToggle(hass, entityId);
            case 'more-info':
                this._handleMoreInfo(hass, entityId, element);
                break;
            case 'call-service':
            case 'perform-action':  // New HA alias for call-service
                return this._handleCallService(hass, actionConfig);
            case 'navigate':
                this._handleNavigate(actionConfig);
                break;
            case 'url':
                this._handleUrl(actionConfig);
                break;
            case 'assist':
                this._handleAssist(hass, actionConfig, element);
                break;
            case 'fly-to':
                // An astrometrics card's camera, by the card's id
                /** @type {any} */ (window).lcards?.cards?.astrometrics?.flyTo(actionConfig.card, actionConfig.point ? { point: actionConfig.point } : { view: actionConfig.view }, { duration: actionConfig.duration, warp: actionConfig.warp, point_card: actionConfig.point_card });
                break;
            case 'point-card':
                // A point's card on an astrometrics card, by the card's id: open, close or toggle
                /** @type {any} */ (window).lcards?.cards?.astrometrics?.pointCard(actionConfig.card, actionConfig.point, actionConfig.point_card ?? 'toggle');
                break;
            case 'set-clock':
                // An astrometrics card's scene date and rate, by the card's id
                /** @type {any} */ (window).lcards?.cards?.astrometrics?.setClock(actionConfig.card, { date: actionConfig.date, rate: actionConfig.rate, offset: actionConfig.offset });
                break;
            case 'set-state': {
                // A console key (ConsoleStateService): set, toggle or step. The console is the
                // action's own, else the one the card names with `console`
                const consoles = /** @type {any} */ (window).lcards?.core?.consoleStateService;
                const consoleId = consoleOfAction(actionConfig, cardConsoleOf(element));
                // play: the service steps the key on a timer (a timeline's PLAY button)
                if (consoles && consoleId && isPlayAction(actionConfig) && isConsoleAction(actionConfig)) {
                    consoles.play(consoleId, actionConfig.key, playOptions(actionConfig), actionConfig.play);
                    break;
                }
                // values: several keys in one write (a place's id, name and weather entity)
                if (actionConfig.values !== undefined) {
                    const values = consoles && consoleId && isConsoleAction(actionConfig) ? consoleActionValues(actionConfig) : null;
                    if (!values || !consoles.set(consoleId, values)) {
                        lcardsLog.warn('[LCARdSActionHandler] set-state did nothing: values needs a console (on the card or the action) and a map of keys to a number, a text, true, false or null, with no key beside it', { console: consoleId });
                    }
                    break;
                }
                const next = consoles && consoleId ? consoleActionValue(actionConfig, consoles.get(consoleId, actionConfig.key)) : null;
                if (!next || !consoles.set(consoleId, { [actionConfig.key]: next.value })) {
                    lcardsLog.warn('[LCARdSActionHandler] set-state did nothing: it needs a console (on the card or the action), a key, and one of value, toggle, step or play', { key: actionConfig.key, console: consoleId });
                }
                break;
            }
            case 'split-chart':
                // A chart card's small chart per series: split, join or toggle, by the card's id
                /** @type {any} */ (window).lcards?.cards?.chart?.split(actionConfig.card, actionConfig.split ?? 'toggle');
                break;
            case 'set-model-scale':
                // An astrometrics card's models at their real size or larger, by the card's id
                /** @type {any} */ (window).lcards?.cards?.astrometrics?.setModelScale(actionConfig.card, actionConfig.model_scale ?? 'toggle');
                break;
            case 'fire-dom-event':
                // As Home Assistant: an ll-custom event with the action config (browser_mod listens for it)
                element?.dispatchEvent(new CustomEvent('ll-custom', { detail: actionConfig, bubbles: true, composed: true }));
                break;
            case 'none':
                // Do nothing
                break;
            default:
                lcardsLog.warn(`[LCARdSActionHandler] Unknown action: ${action}`);
        }
        return undefined;
    }

    // ============================================================================
    // Private Action Handlers
    // ============================================================================

    /**
     * Validate action configuration
     * @private
     */
    _validateActionConfig(actionConfig) {
        if (!actionConfig || typeof actionConfig !== 'object') {
            return false;
        }

        // Must have an action type
        if (!actionConfig.action) {
            return false;
        }

        // Validate specific action types
        switch (actionConfig.action) {
            case 'call-service':
            case 'perform-action':
                return !!actionConfig.service || !!actionConfig.perform_action;

            case 'navigate':
                return !!actionConfig.navigation_path;

            case 'url':
                return !!actionConfig.url_path;

            case 'assist':
                // Optional pipeline_id and start_listening
                return true;

            case 'fly-to':
                return typeof actionConfig.card === 'string' && !!(actionConfig.view || actionConfig.point);

            case 'set-clock':
                return typeof actionConfig.card === 'string' && (actionConfig.date !== undefined || actionConfig.rate !== undefined);

            case 'set-state':
                return isConsoleAction(actionConfig);

            case 'set-model-scale':
                return typeof actionConfig.card === 'string';

            case 'split-chart':
                return typeof actionConfig.card === 'string';

            case 'point-card':
                return typeof actionConfig.card === 'string' && typeof actionConfig.point === 'string';

            case 'toggle':
            case 'more-info':
                // Entity can come from action config or element data attribute
                return true;

            case 'none':
                return true;

            default:
                // Allow other action types
                return true;
        }
    }

    /**
     * Handle assist action
     * @private
     */
    _handleAssist(hass, actionConfig, element) {
        lcardsLog.debug(`[LCARdSActionHandler] Opening Assist dialog`);

        // Dispatch assist event - HA will handle loading the dialog
        const event = new CustomEvent('show-dialog', {
            detail: {
                dialogTag: 'ha-voice-command-dialog',
                dialogParams: {
                    pipeline_id: actionConfig.pipeline_id || 'preferred',
                    start_listening: actionConfig.start_listening ?? true
                }
            },
            bubbles: true,
            composed: true
        });

        // Dispatch from the element to ensure proper bubbling through shadow DOM
        if (element) {
            element.dispatchEvent(event);
        } else {
            // Fallback to document if element not available
            document.dispatchEvent(event);
        }
    }

    /**
     * Handle toggle action
     * @private
     */
    _handleToggle(hass, entityId) {
        if (!entityId) {
            lcardsLog.warn(`[LCARdSActionHandler] Toggle action requires entity`);
            forwardHaptic('failure');
            return Promise.resolve(false);
        }
        // An unavailable entity cannot be switched, and one Home Assistant does not have
        // cannot be found: nothing is sent (the caller plays card_denied and fires
        // on_denied). No haptic for an unavailable one, as nothing was refused; a missing
        // one is a config fault, like no entity at all
        if (deniedBeforeRunning({ action: 'toggle', entity: entityId }, hass)) {
            const missing = !hass.states?.[entityId];
            lcardsLog.debug(`[LCARdSActionHandler] ${entityId} is ${missing ? 'not an entity' : 'unavailable'}: toggle not sent`);
            if (missing) forwardHaptic('failure');
            return Promise.resolve(false);
        }

        const { domain, service } = toggleService(entityId, hass.states?.[entityId]?.state);
        lcardsLog.debug(`[LCARdSActionHandler] Toggling ${entityId}: ${domain}.${service}`);
        return callServiceForGesture(hass, domain, service, { entity_id: entityId });
    }

    /**
     * Handle more-info action
     * @private
     */
    _handleMoreInfo(hass, entityId, element) {
        if (!entityId) {
            lcardsLog.warn(`[LCARdSActionHandler] More info action requires entity`);
            return;
        }

        lcardsLog.debug(`[LCARdSActionHandler] Opening more info for ${entityId}`);

        const event = new CustomEvent('hass-more-info', {
            detail: { entityId },
            bubbles: true,
            composed: true
        });

        // Dispatch from the element to ensure proper bubbling through shadow DOM
        if (element) {
            element.dispatchEvent(event);
        } else {
            // Fallback to document if element not available
            document.dispatchEvent(event);
        }
    }

    /**
     * Handle call-service / perform-action
     * @private
     */
    _handleCallService(hass, actionConfig) {
        // Home Assistant's names first: perform_action over the older service,
        // data over service_data (as Home Assistant's own handle-action does)
        const service = actionConfig.perform_action ?? actionConfig.service;
        if (!service) {
            lcardsLog.warn(`[LCARdSActionHandler] Call service action requires service or perform_action`);
            forwardHaptic('failure');
            return Promise.resolve(false);
        }
        if (actionConfig.action === 'call-service' || actionConfig.service !== undefined || actionConfig.service_data !== undefined) {
            lcardsLog.debug('[LCARdSActionHandler] Older Home Assistant action names (call-service, service, service_data); the current ones are perform-action, perform_action and data', actionConfig);
        }

        // An action Home Assistant has not registered would only come back refused:
        // nothing is sent, so the denial is heard at once
        if (actionUnregistered(hass, String(service))) {
            lcardsLog.warn(`[LCARdSActionHandler] ${service} is not an action Home Assistant has: not sent`);
            forwardHaptic('failure');
            return Promise.resolve(false);
        }

        const [domain, serviceAction] = service.split('.');
        const serviceData = actionConfig.data ?? actionConfig.service_data ?? {};
        // The target goes separately, as Home Assistant passes it (entity_id, device_id,
        // area_id, ... and exclude since 2026.11), not merged into the data
        const target = actionConfig.target;

        lcardsLog.debug(`[LCARdSActionHandler] Calling service ${service}`, { data: serviceData, target });
        return callServiceForGesture(hass, domain, serviceAction, serviceData, target);
    }

    /**
     * Handle navigate action
     * @private
     */
    _handleNavigate(actionConfig) {
        const navigationPath = actionConfig.navigation_path;
        if (!navigationPath) {
            lcardsLog.warn(`[LCARdSActionHandler] Navigate action requires navigation_path`);
            return;
        }

        lcardsLog.debug(`[LCARdSActionHandler] Navigating to ${navigationPath}`);

        // As Home Assistant's navigate(): navigation_replace replaces the current history entry
        const replace = actionConfig.navigation_replace === true;
        if (replace) {
            window.history.replaceState(null, '', navigationPath);
        } else {
            window.history.pushState(null, '', navigationPath);
        }
        window.dispatchEvent(new CustomEvent('location-changed', {
            detail: { replace },
            bubbles: true,
            composed: true
        }));
    }

    /**
     * Handle URL action
     * @private
     */
    _handleUrl(actionConfig) {
        const url = actionConfig.url_path;
        if (!url) {
            lcardsLog.warn(`[LCARdSActionHandler] URL action requires url_path`);
            return;
        }

        lcardsLog.debug(`[LCARdSActionHandler] Opening URL ${url}`);
        window.open(url, '_blank');
    }
}
