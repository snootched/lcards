/**
 * @fileoverview Tell a real mouse event from the ones a browser makes up after a touch.
 *
 * After a tap, browsers send `mouseenter`, `mousedown`, `mouseup` and `click` at the
 * touched element so pages written for a mouse keep working. No `mouseleave` follows
 * until something else is touched, so a hover colour applied on that `mouseenter`
 * stays on the element: a tapped button looked hovered until the next tap elsewhere
 * (2026-12-11 review). Hover handlers ask followsTouch() and ignore such an event.
 *
 * The page's touches are watched once, on `window` in the capture phase: touch events
 * are composed, so they arrive from any shadow root, before a handler can stop them.
 *
 * @module utils/touch-mouse
 */

/** How long after a touch ends its made-up mouse events can still arrive (ms). */
const AFTER_TOUCH_MS = 800;

let touching = 0;
let lastTouchEnd = -Infinity;
let watching = false;

function watch() {
    if (watching || typeof window === 'undefined' || !window.addEventListener) return;
    watching = true;
    const options = { capture: true, passive: true };
    window.addEventListener('touchstart', (/** @type {TouchEvent} */ e) => { touching = e.touches.length; }, options);
    const ended = (/** @type {TouchEvent} */ e) => {
        touching = e.touches.length;
        lastTouchEnd = performance.now();
    };
    window.addEventListener('touchend', ended, options);
    window.addEventListener('touchcancel', ended, options);
}

watch();

/**
 * Whether a mouse event was made up by the browser for a touch, not sent by a mouse.
 * @param {Event} [event] - the mouse event, when there is one
 * @returns {boolean}
 */
export function followsTouch(event) {
    // Chromium says so on the event itself
    const capabilities = /** @type {any} */ (event)?.sourceCapabilities;
    if (capabilities?.firesTouchEvents === true) return true;
    return touching > 0 || performance.now() - lastTouchEnd < AFTER_TOUCH_MS;
}
