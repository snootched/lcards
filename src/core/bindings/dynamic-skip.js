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
    // (a slider's control.min and control.max follow: a timeline whose span is a console key)
    'control.step',
    // a key target's resting value and its return timer
    'control.default', 'control.reset_after',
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

/** On/off settings that follow by name alone. */
const WHEN_KEYS = new Set(['show_icon', 'show_animation', 'show_decorations', 'show_grid', 'show_zone_markers', 'show_legend', 'zero_line']);
/** An `enabled` switch follows under these (what the card draws)... */
// (not a slider's style.track.segments.enabled: the card never reads that key)
const WHEN_ENABLED_UNDER = new Set(['gauge', 'ring', 'border', 'frame']);
/** ...and nothing on/off follows under these (how the card behaves). */
const WHEN_NEVER_UNDER = new Set(['sounds', 'control', 'value_tween', 'drag_badge', 'animation', 'entrance', 'display', 'theme', 'split', 'svg']);

/**
 * Whether the on/off setting at a path can follow an entity (`{ when }`, or a
 * JavaScript template): the switches that change what a card shows. The ones
 * that change how it behaves (sounds, a slider's control, tweens) do not.
 * @param {string[]} path - the config path; a named part (a text field) counts as any name
 * @returns {boolean}
 */
export function followsWhen(path) {
    const key = path[path.length - 1];
    const above = path.slice(0, -1);
    // the one behaviour switch that follows: a slider that is read-only while a condition holds
    // (a slider that can set nothing, a sensor, is read-only whatever this says)
    if (key === 'locked' && above.length === 1 && above[0] === 'control') return true;
    // a chart that is split while a condition holds (its chip and its layout stay as written)
    if (key === 'start' && above.length === 1 && above[0] === 'split') return true;
    if (above.some((k, i) => skipsDynamicValues(k, above[i - 1]) || WHEN_NEVER_UNDER.has(k))) return false;
    if (key === 'show' || WHEN_KEYS.has(key)) return true;
    return key === 'enabled' && above.some((k) => WHEN_ENABLED_UNDER.has(k));
}
