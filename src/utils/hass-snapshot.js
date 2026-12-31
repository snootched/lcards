/**
 * @fileoverview The root `hass` of `<home-assistant>`, read from outside a card.
 *
 * Up to Home Assistant 2026.12 the root `hass` was replaced on every entity state
 * change, so "has it changed" was an identity check. Since 2027.1 (frontend #57067)
 * it is replaced only when something else changes; `hass.states` is a getter over a
 * store whose record is replaced on each batch of state changes. Cards, views,
 * editors and panels still get a new `hass` per batch from their Home Assistant host;
 * code that reads the root object itself (the core's feed) uses these two helpers,
 * which behave the same on both.
 *
 * @module utils/hass-snapshot
 */

/**
 * Whether the root `hass` or its states changed since `last` was recorded.
 * @param {any} hass
 * @param {{ hass?: any, states?: any }} last - updated in place when it changed
 * @returns {boolean}
 */
export function rootHassChanged(hass, last) {
    if (!hass) return false;
    const states = hass.states;
    if (hass === last.hass && states === last.states) return false;
    last.hass = hass;
    last.states = states;
    return true;
}

/**
 * `hass` with `states` held still: the object itself where `states` is a plain
 * property, else a copy whose `states` is the record as it is now. Receivers compare
 * an old and a new `hass` (`old.states[x] !== new.states[x]`), which a getter that
 * always answers with the latest record would defeat.
 * @param {any} hass
 * @returns {any}
 */
export function hassWithFixedStates(hass) {
    if (!hass || !Object.getOwnPropertyDescriptor(hass, 'states')?.get) return hass;
    return Object.defineProperties({}, {
        ...Object.getOwnPropertyDescriptors(hass),
        states: { value: hass.states, enumerable: true, writable: true, configurable: true }
    });
}

/** @type {any} the page's <home-assistant>, once found */
let rootEl = null;

/**
 * Whether Home Assistant's own wrappers (`hui-card`) hand entity states to the cards
 * they hold: since 2027.1 (frontend #57067) each one follows the states itself, so a
 * container that hands its `hass` down as well makes every card in it take each batch
 * of state changes twice. Told by the root `hass`, whose `states` is a getter there.
 * False outside Home Assistant (the docs, the test harness).
 * @param {any} [root] - the root `hass`, for tests; default: the page's
 * @returns {boolean}
 */
export function wrappersFollowStates(root) {
    if (root === undefined) {
        rootEl ??= typeof document !== 'undefined' ? document.querySelector('home-assistant') : null;
        root = rootEl?.hass;
    }
    return !!root && !!Object.getOwnPropertyDescriptor(root, 'states')?.get;
}

/** @type {[any, any, boolean] | null} the last two compared (a container hands one hass to many cards) */
let compared = null;

/**
 * Whether two `hass` objects differ in anything beside their entity states.
 * @param {any} a
 * @param {any} b
 * @returns {boolean}
 */
export function hassDiffersBesideStates(a, b) {
    if (a === b) return false;
    if (!a || !b) return true;
    if (compared && compared[0] === a && compared[1] === b) return compared[2];
    const keys = Object.keys(a);
    let differs = keys.length !== Object.keys(b).length;
    for (let i = 0; !differs && i < keys.length; i++) {
        const key = keys[i];
        if (key !== 'states' && a[key] !== b[key]) differs = true;
    }
    compared = [a, b, differs];
    return differs;
}

/** @type {WeakMap<object, any>} the hass each wrapper was last handed */
const handed = new WeakMap();

/**
 * Hand a container's `hass` to an element it holds. A `hui-card` that follows the
 * states itself (wrappersFollowStates) is not handed a `hass` that differs from the
 * one it has only in its states: it takes that batch from Home Assistant, and a
 * second hand-over made every nested card work through each batch once per level of
 * nesting (measured 2026-12-31: 57,820 hand-overs in 30 s on a console of 644 cards,
 * 39,788 of them these).
 * @param {any} el
 * @param {any} hass
 * @param {any} [root] - the root `hass`, for tests
 * @returns {boolean} whether it was handed over
 */
export function handHassDown(el, hass, root) {
    if (!el || !hass) return false;
    if (el.localName === 'hui-card') {
        const last = handed.get(el);
        if (last && wrappersFollowStates(root) && !hassDiffersBesideStates(last, hass)) return false;
        handed.set(el, hass);
    }
    el.hass = hass;
    return true;
}
