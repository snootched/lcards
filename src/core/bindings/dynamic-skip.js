/**
 * Which config keys never take a dynamic value (`{ map_range }`): one list for
 * the runtime (dynamic-values.js) and the schemas (dynamic-values-schema.js).
 *
 * @module core/bindings/dynamic-skip
 */

/** Whole subtrees with their own bindings, or that are not this card's settings. */
const SKIP_KEYS = new Set(['animations', 'background_animation', 'rules', 'data_sources', 'sources', 'card', 'cards', 'symbiont', 'msd', 'variables', 'custom_presets', 'triggers_update',
    // Home Assistant reads grid_options, not the card
    'grid_options',
    // timing of a value's own tween
    'value_tween']);

/**
 * Single settings that stay fixed: structure, timing, formatting, and what a
 * control sends to its entity. `parent.key` where the key alone is too wide.
 */
const FIXED_SETTINGS = new Set([
    'z_index', 'cap_height_ratio', 'refresh_interval', 'refresh_cells', 'decimals',
    'dash_array', 'stroke_dash_array', 'max_items',
    'control.min', 'control.max', 'control.step',
    'release.duration', 'tracer.duration', 'tracer.repeat',
    'split.columns', 'grid.columns', 'grid.rows',
    'wind_rose.directions', 'wind_rose.calm',
]);

/**
 * Whether the setting `key` under `parentKey` never takes a dynamic value.
 * @param {string} key @param {string | null | undefined} parentKey
 * @returns {boolean}
 */
export function skipsDynamicValues(key, parentKey) {
    // style.card is the card's own surface; any other `card` is an embedded card's config
    if (key === 'card' && parentKey === 'style') return false;
    if (SKIP_KEYS.has(key) || key.endsWith('_action')) return true;
    // a shape texture resolves its own config (lcards-button.js)
    if (key === 'config' && parentKey === 'shape_texture') return true;
    return FIXED_SETTINGS.has(key) || FIXED_SETTINGS.has(`${parentKey}.${key}`);
}
