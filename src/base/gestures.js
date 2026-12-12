/**
 * @fileoverview One gesture recogniser for every LCARdS press, tap, hold and hover.
 *
 * Built on Pointer Events, which give one event per touch, mouse or pen press with
 * its pointer type, so a touch never looks like a mouse hover (the mouse events a
 * browser makes up after a tap left a hover colour behind, 2026-12-11). It replaces
 * three separate mouse + touch implementations: the base hover and pressed colours
 * (LCARdSCard), the action handler (LCARdSActionHandler) and the button's segments.
 *
 * Rules:
 * - A tap comes from `click`: the browser already tells a tap from a scroll, and a
 *   keyboard activation of a native control or a test's `.click()` sends it too. The
 *   module only drops the `click` that ends a press whose hold fired.
 * - A press ends on `pointerup`, on `pointercancel` (a scroll or a system gesture
 *   took the pointer) or when the pointer leaves the element itself (not one of the
 *   shapes inside it).
 * - Hover is for a pointer that hovers (mouse, pen): `pointerenter` / `pointerleave`
 *   of the element itself, never a touch.
 * - With `onDoubleTap`, a single tap waits `doubleTapMs` for a second one; without
 *   it, a tap runs at once.
 *
 * @module base/gestures
 */

/** Default press time before a hold (ms). */
export const HOLD_MS = 500;
/** Default window for a second tap (ms). */
export const DOUBLE_TAP_MS = 300;
/** Default distance a press may move before its hold is dropped (px). */
export const MOVE_TOLERANCE = 10;
/** How long after the release of a held press its click is still dropped (ms). */
const HOLD_CLICK_WINDOW_MS = 400;

/**
 * @typedef {Object} GestureHandlers  every handler is optional
 * @property {(info: { event: PointerEvent, pointerType: string }) => void} [onPress] - a press starts (primary button, or a touch)
 * @property {(info: { event: Event, cancelled: boolean }) => void} [onRelease] - the press ends; `cancelled` when the pointer was taken or left
 * @property {(info: { event: MouseEvent }) => void} [onTap]
 * @property {(info: { event: MouseEvent }) => void} [onDoubleTap]
 * @property {(info: { event: PointerEvent }) => void} [onHold] - once per press, after holdMs (the event is the press's pointerdown)
 * @property {(info: { event: PointerEvent }) => void} [onHoverStart]
 * @property {(info: { event: PointerEvent }) => void} [onHoverEnd]
 */

/**
 * @typedef {Object} GestureOptions
 * @property {number} [holdMs=500]
 * @property {number} [doubleTapMs=300]
 * @property {number} [moveTolerance=10] - px a press may move before the hold is dropped
 * @property {(target: EventTarget|null, kind: 'press'|'click') => boolean} [ignore] - a
 *   press (`pointerdown`) or click on such a target is not this element's (a segment
 *   inside a button with its own handlers): no handler runs and the event goes on
 *   untouched. `kind` lets a caller leave only taps, or only holds, to the target
 * @property {boolean} [capture=false] - listen in the capture phase
 */

/**
 * Recognise presses, taps, double taps, holds and hover on an element.
 *
 * A click this module handles as a tap or double tap (or drops after a hold) is
 * stopped (`stopPropagation`, `preventDefault`), as the handlers it replaces did.
 *
 * @param {Element} element
 * @param {GestureHandlers} handlers
 * @param {GestureOptions} [options]
 * @returns {() => void} cleanup: removes every listener and clears every timer
 */
export function attachGestures(element, handlers, options = {}) {
    const {
        holdMs = HOLD_MS,
        doubleTapMs = DOUBLE_TAP_MS,
        moveTolerance = MOVE_TOLERANCE,
        ignore = null,
        capture = false
    } = options;
    const { onPress, onRelease, onTap, onDoubleTap, onHold, onHoverStart, onHoverEnd } = handlers;
    const opts = { capture };
    /** @type {Array<[string, EventListener]>} */
    const listeners = [];
    const listen = (/** @type {string} */ type, /** @type {(e: any) => void} */ fn) => {
        element.addEventListener(type, fn, opts);
        listeners.push([type, fn]);
    };

    /** The pointer of the press in progress, or null */
    let pressId = /** @type {number|null} */ (null);
    let startX = 0;
    let startY = 0;
    let holdTimer = /** @type {ReturnType<typeof setTimeout>|null} */ (null);
    /** The hold fired: the click that ends this press is not a tap */
    let holdFired = false;
    /** When the last press ended (Date.now()) */
    let releasedAt = 0;
    let tapTimer = /** @type {ReturnType<typeof setTimeout>|null} */ (null);

    const clearHold = () => {
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }
    };

    const endPress = (/** @type {Event} */ event, /** @type {boolean} */ cancelled) => {
        if (pressId === null) return;
        pressId = null;
        releasedAt = Date.now();
        clearHold();
        onRelease?.({ event, cancelled });
    };

    const tracksPress = !!(onPress || onRelease || onHold);
    if (tracksPress) {
        listen('pointerdown', (/** @type {PointerEvent} */ event) => {
            // Primary button only (a right click is not a press); every touch is primary-button 0
            if (event.button !== 0 || !event.isPrimary) return;
            if (ignore?.(event.target, 'press')) return;
            pressId = event.pointerId;
            startX = event.clientX;
            startY = event.clientY;
            holdFired = false;
            onPress?.({ event, pointerType: event.pointerType });
            if (onHold) {
                clearHold();
                holdTimer = setTimeout(() => {
                    holdTimer = null;
                    holdFired = true;
                    onHold({ event });
                }, holdMs);
            }
        });
        listen('pointermove', (/** @type {PointerEvent} */ event) => {
            if (event.pointerId !== pressId || !holdTimer) return;
            if (Math.hypot(event.clientX - startX, event.clientY - startY) > moveTolerance) clearHold();
        });
        listen('pointerup', (/** @type {PointerEvent} */ event) => {
            if (event.pointerId === pressId) endPress(event, false);
        });
        listen('pointercancel', (/** @type {PointerEvent} */ event) => {
            if (event.pointerId === pressId) endPress(event, true);
        });
    }

    // Leaving the element (not a shape inside it: in the capture phase every inner
    // element's leave arrives here too) ends a press and a hover.
    const hovers = !!(onHoverStart || onHoverEnd);
    if (tracksPress || hovers) {
        listen('pointerleave', (/** @type {PointerEvent} */ event) => {
            if (event.target !== element) return;
            if (event.pointerId === pressId) endPress(event, true);
            if (hovers && event.pointerType !== 'touch') onHoverEnd?.({ event });
        });
    }
    if (hovers) {
        listen('pointerenter', (/** @type {PointerEvent} */ event) => {
            if (event.target !== element || event.pointerType === 'touch') return;
            onHoverStart?.({ event });
        });
    }

    if (onTap || onDoubleTap || onHold) {
        listen('click', (/** @type {MouseEvent} */ event) => {
            if (ignore?.(event.target, 'click')) return;
            if (holdFired) {
                holdFired = false;
                // A late click (or none: Android may send none after a long press) must
                // not swallow a later real tap
                if (pressId !== null || Date.now() - releasedAt < HOLD_CLICK_WINDOW_MS) {
                    event.stopPropagation();
                    event.preventDefault();
                    return;
                }
            }
            if (!onTap && !onDoubleTap) return;
            event.stopPropagation();
            event.preventDefault();
            if (!onDoubleTap) {
                onTap?.({ event });
                return;
            }
            if (tapTimer) {
                clearTimeout(tapTimer);
                tapTimer = null;
                onDoubleTap({ event });
                return;
            }
            tapTimer = setTimeout(() => {
                tapTimer = null;
                onTap?.({ event });
            }, doubleTapMs);
        });
    }

    return () => {
        for (const [type, fn] of listeners) element.removeEventListener(type, fn, opts);
        listeners.length = 0;
        clearHold();
        if (tapTimer) clearTimeout(tapTimer);
        tapTimer = null;
        pressId = null;
    };
}
