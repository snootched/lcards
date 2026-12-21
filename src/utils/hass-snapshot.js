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
