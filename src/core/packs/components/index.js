/**
 * Component Registry
 *
 * Centralized registry for all card component types. This is the **central lookup**
 * used by CoreConfigManager to resolve component configurations for all card types.
 *
 * Components provide reusable UI patterns with SVG shapes, segment configurations,
 * and theme token references. All components now use the unified structure:
 *
 * **Unified component structure**:
 *    - Object with svg, orientation, features properties
 *    - Example: { basic: { svg: '...', orientation: 'auto', features: [] } }
 *
 * Future component types (elbow, MSD) will be added here using the same
 * spread pattern for seamless integration.
 *
 * @module core/packs/components
 */

import { dpadComponents } from './dpad/index.js';
import { dpadVoyagerComponents } from './dpad_voyager/index.js';
import { sliderComponents } from './sliders/index.js';
import { elbowComponents } from './elbows/index.js';
import { alertComponents } from './alert/index.js';
import { bracketsComponents } from './brackets/index.js';
import { warpCoreComponents } from './warp_core/index.js';

/**
 * Component registry mapping component names to their presets
 * @type {Object.<string, Object>}
 */
export const components = {
    ...dpadComponents,           // D-Pad components (dpad)
    ...dpadVoyagerComponents,    // D-Pad components (dpad_voyager)
    ...sliderComponents,         // Slider components (basic, picard, picard-vertical)
    ...elbowComponents,          // Elbow components (header-left, header-right, footer-left, footer-right)
    ...alertComponents,          // Alert components (alert)
    ...bracketsComponents,       // Bracket arcs (brackets)
    ...warpCoreComponents,       // Warp core schematic (warp_core)
};

/**
 * Get a component preset by name
 * @param {string} name - Component name
 * @returns {Object|undefined} Component preset or undefined if not found
 */
export function getComponent(name) {
    return components[name];
}

/**
 * Check if a component exists
 * @param {string} name - Component name
 * @returns {boolean} True if component exists
 */
export function hasComponent(name) {
    return name in components;
}

/**
 * Get all available component names
 * @returns {string[]} Array of component names
 */
export function getComponentNames() {
    return Object.keys(components);
}

/**
 * Get component names that are valid for a specific card type.
 * Filters by metadata.card_type so new components auto-appear in the
 * right editor without any hardcoded lists.
 * @param {string} cardType - e.g. 'button', 'slider'
 * @returns {string[]} Array of component names
 */
export function getComponentsForCard(cardType) {
    return Object.entries(components)
        .filter(([, def]) => def?.metadata?.card_type === cardType)
        .map(([name]) => name);
}

/**
 * Get component metadata
 * @param {string} name - Component name
 * @returns {Object|null} Component metadata (id, name, description, version) or null
 */
export function getComponentMetadata(name) {
    const component = components[name];
    if (!component) return null;

    return {
        id: component.id,
        name: component.name,
        description: component.description,
        version: component.version,
    };
}
