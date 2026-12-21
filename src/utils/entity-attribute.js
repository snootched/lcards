/**
 * @fileoverview Read an entity's attribute by the name a config gives it.
 *
 * One virtual attribute is understood everywhere a config names an attribute:
 * `brightness_pct`, a light's brightness as 0 to 100 (Home Assistant stores it
 * as 0 to 255), 0 while the light is off.
 *
 * @module utils/entity-attribute
 */

/**
 * @param {any} entity - the Home Assistant state object
 * @param {string} name - an attribute name, or `brightness_pct`
 * @returns {any} undefined when the entity has no such attribute
 */
export function readAttribute(entity, name) {
    if (name === 'brightness_pct') {
        const brightness = entity?.attributes?.brightness;
        return brightness === undefined ? undefined : Math.round(Number(brightness ?? 0) / 2.55);
    }
    return entity?.attributes?.[name];
}
