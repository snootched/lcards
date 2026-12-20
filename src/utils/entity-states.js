/**
 * The entity states LCARdS counts as "active", across Home Assistant's domains.
 * One list: the cards' state classification (LCARdSCard._classifyEntityState)
 * and a setting that follows an on/off entity (core/bindings/dynamic-values.js)
 * both read it. Every other state is "inactive", except unavailable and
 * unknown, which are neither.
 */
export const ACTIVE_STATES = Object.freeze([
    'on', 'open', 'playing', 'home', 'heat', 'cool', 'auto',
    'fan_only', 'dry', 'locked', 'armed_home', 'armed_away',
    'armed_night', 'armed_vacation', 'armed_custom_bypass',
    'cleaning', 'mowing', 'docked', 'returning', 'paused',
    'active', 'above_horizon'
]);

/**
 * A state as on or off by that list, with no card's own `state_classification`.
 * @param {any} state
 * @returns {'active' | 'inactive' | 'unavailable'}
 */
export function classifyState(state) {
    if (state === 'unavailable' || state === 'unknown' || state === null || state === undefined || state === '') return 'unavailable';
    return ACTIVE_STATES.includes(String(state)) ? 'active' : 'inactive';
}
