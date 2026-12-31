/**
 * Live data on points, for the card: positions from entities (bindings),
 * and the label fields that need the card (templates, state colour maps),
 * with what each depends on so a change re-evaluates only what it touches.
 *
 * Free of three.js; the card reaches it through the runtime chunk.
 *
 * @module core/astrometrics/point-data
 */
import { TemplateDetector } from '../templates/TemplateDetector.js';
import { templateRefs } from '../templates/template-refs.js';
import { consoleTokenKeys } from '../templates/console-tokens.js';
import { followSource, consoleSource } from './follow-walk.js';
import { pointBinding } from './placements.js';
import { resolveLabel, POINTER_FIELD } from './label-text.js';

/** Attribute names per bindable form, by default (`state` reads the entity's state) */
export const BINDING_DEFAULTS = /** @type {const} */ ({
  latlon: { keys: ['latitude', 'longitude'], defaults: ['latitude', 'longitude'] },
  altaz: { keys: ['azimuth', 'altitude'], defaults: ['azimuth', 'elevation'] },
  xyz: { keys: null, defaults: ['x', 'y', 'z'] },
  polar: { keys: null, defaults: ['distance', 'bearing'] }
});

/**
 * The entity a point's binding reads: its own `entity`, else the point's.
 * @param {any} point
 * @returns {string | null}
 */
/**
 * The distance between two places over the ground, kilometres (a great circle on a sphere of
 * the Earth's mean radius: within about half a percent of the real distance).
 * @param {number} lat1 @param {number} lon1 @param {number} lat2 @param {number} lon2 - degrees
 * @returns {number}
 */
export function greatCircleKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function bindingEntity(point) {
  if (isSatelliteFix(point)) return point.entity;
  const b = pointBinding(point);
  if (!b) return null;
  // (a point that stands in for another, `latlon: { point }` or `{ point_key }`, is placed by the scene, not by an entity)
  if (typeof b.binding.point === 'string' || typeof b.binding.point_key === 'string') return null;
  const id = b.binding.entity ?? point?.entity;
  return typeof id === 'string' && id ? id : null;
}

/**
 * The attribute names a binding reads, in tuple order.
 * @param {'xyz' | 'polar' | 'latlon' | 'altaz'} form
 * @param {Record<string, any>} binding
 * @returns {string[]}
 */
export function bindingAttributes(form, binding) {
  const d = BINDING_DEFAULTS[form];
  if (d.keys) return d.keys.map((k, i) => (typeof binding?.[k] === 'string' && binding[k] ? binding[k] : d.defaults[i]));
  const list = Array.isArray(binding?.attributes) ? binding.attributes : [];
  return d.defaults.map((def, i) => (typeof list[i] === 'string' && list[i] ? list[i] : def));
}

/**
 * The numbers a binding gives for an entity now, or null when one is
 * missing or not a number (the point then has no position).
 * @param {any} point
 * @param {any} entity - a Home Assistant state object
 * A satellite point with an entity gives a live fix: form `fix`, [latitude, longitude, ms].
 * @returns {{ form: 'xyz' | 'polar' | 'latlon' | 'altaz' | 'fix', value: number[] | null } | null} null: the point has no binding
 */
export function bindingValue(point, entity) {
  if (isSatelliteFix(point)) return { form: 'fix', value: satelliteFix(entity) };
  const b = pointBinding(point);
  if (!b) return null;
  if (!entity) return { form: b.form, value: null };
  const nums = bindingAttributes(b.form, b.binding).map((a) => {
    const raw = a === 'state' ? entity.state : entity.attributes?.[a];
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
    return n;
  });
  return { form: b.form, value: nums.every(Number.isFinite) ? nums : null };
}

/** @param {unknown} v */
const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * What a label field depends on.
 * @typedef {Object} FieldDeps
 * @property {Set<string>} entities - by id (the point's entity when the template reads `entity`); a console key as a followSource() id
 * @property {boolean} js - a JavaScript template (may read any state: re-run on every tracked entity's change, not on a console key it does not name)
 * @property {boolean} sky - reads sky
 * @property {boolean} ds - reads a data source
 */

/**
 * @typedef {Object} LabelSourceField
 * @property {string} name
 * @property {string} content
 * @property {boolean} templated - content needs evaluating
 * @property {string} [displayFormat]
 * @property {any} color - a state map (resolved by the card), else null
 * @property {any} background - a state map, else null
 * @property {FieldDeps} deps
 */

/**
 * @typedef {Object} LabelSource
 * @property {string} id
 * @property {any} point
 * @property {string | null} entityId
 * @property {any} color - the point's colour when a state map, else null
 * @property {LabelSourceField[]} fields
 */

/**
 * What a template depends on. A console key it reads (`{console:key}`, in a script's comment too) is one of its
 * `entities`, as a followSource() id; one written as a time of day also moves on with the card's template updates.
 * @param {string} content @param {string | null} entityId @param {string | null} cardConsole
 * @returns {FieldDeps}
 */
function templateDeps(content, entityId, cardConsole) {
  const refs = templateRefs(content, { entityId: entityId ?? undefined });
  const keys = [...consoleTokenKeys(content)].map((key) => followSource({ key }, cardConsole)).filter((/** @type {string | null} */ id) => id !== null);
  return { entities: new Set([...refs.entities, ...keys]), js: content.includes('[[['), sky: /\bsky\./.test(content), ds: refs.datasources.length > 0 || content.includes(':hours_from_now}') };
}

/**
 * The points whose labels the card must resolve: templates in content,
 * state colour maps (on the point, a field's colour or background). Others
 * the runtime draws on its own.
 * @param {any[]} points
 * @param {any} labelsCfg
 * @param {string | null} [cardConsole] - the console the card's `{console:key}` tokens read
 * @returns {LabelSource[]}
 */
export function labelSources(points, labelsCfg, cardConsole = null) {
  /** @type {LabelSource[]} */
  const out = [];
  for (const point of Array.isArray(points) ? points : []) {
    if (!point || typeof point !== 'object' || point.id === undefined) continue;
    const entityId = typeof point.entity === 'string' && point.entity ? point.entity : null;
    const spec = resolveLabel(point, labelsCfg);
    /** @type {LabelSourceField[]} */
    const fields = [];
    for (const f of spec.fields) {
      const templated = f.template && TemplateDetector.hasTemplates(f.content);
      const color = isMap(f.color) ? f.color : null;
      const background = isMap(f.background) ? f.background : null;
      if (!templated && !color && !background) continue;
      /** @type {FieldDeps} */
      const deps = templated ? templateDeps(f.content, entityId, cardConsole) : { entities: new Set(), js: false, sky: false, ds: false };
      // A state map follows the point's entity
      if ((color || background) && entityId) deps.entities.add(entityId);
      fields.push({ name: f.name, content: f.content, templated, ...(f.display_format !== undefined ? { displayFormat: f.display_format } : {}), color, background, deps });
    }
    // the pointer's own words, when they are a template
    const words = point.pointer?.label;
    if (typeof words === 'string' && TemplateDetector.hasTemplates(words)) fields.push({ name: POINTER_FIELD, content: words, templated: true, color: null, background: null, deps: templateDeps(words, entityId, cardConsole) });
    const color = isMap(point.color) ? point.color : null;
    if (!fields.length && !color) continue;
    out.push({ id: String(point.id), point, entityId, color, fields });
  }
  return out;
}

/**
 * Whether a field must be re-evaluated for a change.
 * @param {FieldDeps} deps
 * @param {{ all?: boolean, entities?: Set<string>, sky?: boolean, ds?: boolean }} change
 */
export function fieldNeedsUpdate(deps, change) {
  if (change.all) return true;
  if (change.sky && deps.sky) return true;
  if (change.ds && deps.ds) return true;
  if (change.entities?.size) {
    if (deps.js) for (const e of change.entities) if (!consoleSource(e)) return true;
    for (const e of deps.entities) if (change.entities.has(e)) return true;
  }
  return false;
}

/**
 * A satellite point with an entity: the entity's position is a live fix
 * (Home Assistant's ISS integration, a satellite tracker's device tracker).
 * @param {any} point
 */
function isSatelliteFix(point) {
  const sat = point?.satellite;
  return sat !== undefined && sat !== null && sat !== '' && typeof point.entity === 'string' && point.entity !== '';
}

/**
 * A live fix from an entity: [latitude, longitude, ms]. Reads `latitude` /
 * `longitude`, else `lat` / `long` (the ISS integration without "show on map");
 * the time is when the entity last changed.
 * @param {any} entity
 * @returns {number[] | null}
 */
export function satelliteFix(entity) {
  const a = entity?.attributes ?? {};
  const num = (/** @type {any} */ v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
  const lat = num(a.latitude ?? a.lat);
  const lon = num(a.longitude ?? a.long ?? a.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const t = Date.parse(entity?.last_updated ?? '');
  return [lat, lon, Number.isFinite(t) ? t : Date.now()];
}
