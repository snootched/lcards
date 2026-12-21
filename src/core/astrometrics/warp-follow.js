/**
 * @fileoverview Whether a warp setting (`warp`, `camera.warp`) is on: true / false, an
 * entity it follows as `{ when: {...} }`, or the older `{ entity, attribute }` (released
 * 2026.11). No three.js, anime.js or DOM, so the card's main chunk and node tests import it.
 *
 * @module core/astrometrics/warp-follow
 */
import { resolveWhen } from '../bindings/dynamic-values.js';

/**
 * Whether `warp` says go: true, or an entity's state (or attribute) that is
 * on: `on`, `true`, `home`, `open`, or a number above 0.
 * @param {any} value - the state or attribute
 */
export function warpOn(value) {
  if (value === true) return true;
  if (typeof value === 'number') return value > 0;
  if (typeof value !== 'string') return false;
  const s = value.trim().toLowerCase();
  if (['on', 'true', 'yes', 'engaged', 'open', 'home'].includes(s)) return true;
  const n = Number(s);
  return s !== '' && Number.isFinite(n) && n > 0;
}

/**
 * The entity a warp setting follows (`warp`, `camera.warp`): `{ when: { entity, ... } }`,
 * or the older `{ entity, attribute }` (released 2026.11); null for true / false.
 * @param {any} value
 * @returns {{ entity: string, attribute?: string, [key: string]: any } | null}
 */
export function warpFollow(value) {
  const spec = value && typeof value === 'object' && value.when && typeof value.when === 'object' && Object.keys(value).length === 1 ? value.when : value;
  return spec && typeof spec === 'object' && typeof spec.entity === 'string' && spec.entity ? spec : null;
}

/**
 * Whether a followed warp setting is on: the comparison in `when` (state, above, ...)
 * when it has one, else the entity being on (warpOn).
 * @param {{ entity: string, attribute?: string, [key: string]: any }} spec
 * @param {any} entity - the entity's state object
 */
export function warpFollowOn(spec, entity) {
  const asked = resolveWhen(spec, entity);
  if (asked !== undefined) return asked;
  return warpOn(spec.attribute ? entity?.attributes?.[spec.attribute] : entity?.state);
}
