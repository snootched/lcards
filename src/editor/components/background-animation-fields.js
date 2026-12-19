/**
 * Background animation editor fields built from the params schemas
 * (BACKGROUND_ANIMATION_PARAMS_SCHEMAS), for the presets and key groups the
 * editor has no hand-written section for: the WebGL presets, the grid view
 * and camera keys, nebula's `volumetric`. Pure, so it is tested in node.
 *
 * @module editor/components/background-animation-fields
 */
import { BACKGROUND_ANIMATION_PARAMS_SCHEMAS } from '../../cards/schemas/background-animation-params-schemas.js';
import { curvedTilt } from '../../core/packs/backgrounds/effects/grid-surface-model.js';
import { whenHolds } from '../utils/applies-when.js';

/**
 * @typedef {{ key: string, label: string, type: 'number' | 'select' | 'boolean' | 'color' | 'list',
 *   min?: number, max?: number, step?: number, options?: string[], default?: any, helper?: string, when?: any }} EditorField
 */

/** Keys of the grid presets' view, surface, camera and scan group */
export const GRID_VIEW_KEYS = [
  'view', 'surface', 'surface_size', 'surface_length', 'well_shape', 'well_throat', 'well_profile',
  'well_profile_to', 'well_morph', 'well_ripple', 'well_ripple_waves', 'well_ripple_speed',
  'surface_axis', 'surface_rotate_x', 'surface_rotate_y', 'surface_rotate_z', 'surface_side', 'back_opacity',
  'camera_tilt', 'camera_yaw', 'camera_roll', 'camera_distance', 'fov', 'scan_period', 'scan_color'
];

/**
 * Sections for presets the editor builds from the schema: header, icon, keys,
 * and an optional one-line description under the header.
 * `colors` (a list) is edited with the colour list, outside these.
 * @type {Record<string, Array<{ header: string, icon: string, keys: string[], description?: string }>>}
 */
export const SCHEMA_SECTIONS = {
  'warp-starfield': [
    { header: 'Stars', icon: 'mdi:star-shooting', keys: ['seed', 'count', 'min_radius', 'max_radius', 'streak', 'spectrum', 'spectrum_direction', 'opacity'] },
    { header: 'Camera', icon: 'mdi:axis-arrow', keys: ['camera_tilt', 'camera_yaw', 'camera_roll', 'fov'] }
  ],
  'holo-sphere': [
    { header: 'Sphere', icon: 'mdi:earth', keys: ['size', 'position_x', 'position_y', 'tilt', 'rotate_speed', 'latitude_lines', 'longitude_lines', 'line_width', 'back_opacity', 'opacity'] },
    { header: 'Scan band', icon: 'mdi:radar', keys: ['scan_period'] },
    { header: 'Colours', icon: 'mdi:palette', keys: ['color', 'scan_color'] }
  ],
  'matrix-scan': [
    { header: 'Scan', icon: 'mdi:blur', keys: ['value', 'busy', 'glow', 'cross', 'cell_size', 'seed', 'opacity'] },
    { header: 'Grid', icon: 'mdi:grid', keys: ['grid_lines', 'minor_lines', 'labels'] },
    { header: 'Colours', icon: 'mdi:palette', keys: ['color', 'grid_color', 'bracket_color', 'ring_color', 'label_color'] }
  ],
  helix: [
    { header: 'Helix', icon: 'mdi:dna', keys: ['style', 'orientation', 'value', 'busy', 'number', 'seed', 'opacity'] },
    { header: 'Shape and motion', icon: 'mdi:sine-wave', keys: ['scroll_speed', 'amplitude', 'wavelength', 'thickness', 'mirror', 'scales', 'labels', 'alt_share'] },
    { header: 'Colours', icon: 'mdi:palette', keys: ['color', 'text_color', 'alt_color', 'frame_color', 'mirror_color'] }
  ]
};

/** Grid presets: the view and camera group appended to their sections */
export const GRID_PRESETS = ['grid', 'grid-diagonal', 'grid-hexagonal'];

/**
 * `camera_tilt` -> `Camera tilt` (sentence case)
 * @param {string} key
 */
const labelFor = (key) => {
  const words = key.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * The first sentence of a schema description, for the field helper.
 * @param {string | undefined} text
 */
const firstSentence = (text) => (text ? text.split(/(?<=\.)\s/)[0] : undefined);

/**
 * One editor field from a schema property.
 * @param {string} key
 * @param {any} prop - schema property
 * @returns {EditorField}
 */
export function schemaField(key, prop) {
  const when = prop['x-ui-hints']?.when;
  const base = { key, label: labelFor(key), default: prop.default, helper: firstSentence(prop.description), ...(when ? { when } : {}) };
  if (prop['x-ui-hints']?.widget === 'lcards-color-picker') return { ...base, type: 'color' };
  if (prop.type === 'boolean') return { ...base, type: 'boolean' };
  // A list of numbers, edited as comma-separated text
  if (prop.type === 'array') return { ...base, type: 'list' };
  if (Array.isArray(prop.enum)) return { ...base, type: 'select', options: prop.enum };
  const hint = prop['x-ui-hints']?.selector?.number ?? {};
  const integer = prop.type === 'integer';
  return {
    ...base,
    type: 'number',
    min: hint.min ?? prop.minimum ?? 0,
    max: hint.max ?? prop.maximum ?? 100,
    step: hint.step ?? (integer ? 1 : 0.1)
  };
}

/**
 * Editor fields for `keys` of `preset`, in that order (keys the schema does
 * not declare are skipped).
 * @param {string} preset
 * @param {string[]} keys
 * @returns {EditorField[]}
 */
export function schemaFields(preset, keys) {
  const props = /** @type {any} */ (BACKGROUND_ANIMATION_PARAMS_SCHEMAS)[preset]?.properties ?? {};
  return keys.filter((key) => props[key]).map((key) => schemaField(key, props[key]));
}

/**
 * Whether a field applies to this effect (its `when`, the `x-ui-hints.when`
 * rule): read from the effect's config, else the preset's schema default.
 * Schema fields carry their property's `when`; hand-written fields may set one.
 * @param {EditorField} field
 * @param {Record<string, any>} config - the effect's config
 * @param {string} preset
 * @param {Record<string, any>} [effect] - the effect entry (its renderer)
 * @returns {boolean}
 */
export function fieldApplies(field, config, preset, effect = {}) {
  const props = /** @type {any} */ (BACKGROUND_ANIMATION_PARAMS_SCHEMAS)[preset]?.properties ?? {};
  // a hand-written field takes its key's schema when unless it sets its own
  const when = field.when ?? props[field.key]?.['x-ui-hints']?.when;
  if (!when) return true;
  // ../renderer: a key of the effect around the config
  return whenHolds(when, (k) => (k.startsWith('../') ? effect?.[k.slice(3)] : config?.[k] ?? props[k]?.default));
}

/**
 * The value an unset field shows: the preset's schema default (what the
 * runtime draws), else the field's own. Hand-written fields drifted from the
 * runtime (contour-field showed fill_level 0, the runtime draws 0.45).
 * @param {EditorField} field
 * @param {string} preset
 * @returns {any}
 */
export function fieldDefault(field, preset) {
  const props = /** @type {any} */ (BACKGROUND_ANIMATION_PARAMS_SCHEMAS)[preset]?.properties ?? {};
  return props[field.key]?.default ?? field.default;
}

/**
 * View-dependent defaults of the grid view group (the schema leaves them
 * unset because they follow `view`).
 * @param {EditorField} field
 * @param {Record<string, any>} config
 * @returns {EditorField}
 */
export function withViewDefault(field, config) {
  const floor = config.view === 'floor';
  const curved = config.surface && config.surface !== 'plane';
  if (field.key === 'camera_tilt' && curved) return { ...field, default: curvedTilt(config.surface, config.surface_side) };
  if (field.key === 'camera_tilt') return { ...field, default: floor ? 10 : 90 };
  if (field.key === 'scan_period') return { ...field, default: floor ? 7 : 0 };
  return field;
}
