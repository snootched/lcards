/**
 * Whether Home Assistant's states have arrived in `hass`, without enumerating
 * `hass.states`: a kiosk app watching the page's reads (Kiosk Satellite's
 * "Filter dashboard updates") switches its per-view filter off on an
 * enumeration. `zone.home` always exists once states are in; the key count is
 * only a fallback for test and demo hass objects without it.
 *
 * @module utils/hass-states
 */

/**
 * @param {any} hass
 * @returns {boolean}
 */
export function hassStatesLoaded(hass) {
    const states = hass?.states;
    if (!states) return false;
    if ('zone.home' in states) return true;
    return Object.keys(states).length > 0;
}
