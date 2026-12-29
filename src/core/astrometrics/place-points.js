/**
 * Points that stand at a place of LCARdS Config (`place` on a point): turned into points the
 * scene reads as any other. The place is the point's entity, under the id the places service
 * gives its weather (`weather.place_<id>`), with where it is as `latitude` and `longitude`.
 *
 * Pure (tests/core/astro-place-points.test.js); free of three.js.
 *
 * @module core/astrometrics/place-points
 */
import { PLACEMENT_FORMS } from './names.js';

const PREFIX = 'weather.place_';

/** @param {string} id - a place's id @returns {string} the id of its weather, as an entity's */
export const placeEntity = (id) => `${PREFIX}${id}`;

/** @param {unknown} entity @returns {string | null} the place whose weather this id names */
export const placeOfEntity = (entity) => (typeof entity === 'string' && entity.startsWith(PREFIX) ? entity.slice(PREFIX.length) : null);

/** The places a list of points stands at @param {any} points @returns {string[]} */
export const placesOf = (points) => [...new Set((Array.isArray(points) ? points : []).flatMap((p) => (typeof p?.place === 'string' && p.place ? [p.place] : [])))];

/**
 * A config whose points at a place are resolved:
 * - its `entity` is the place's weather (the point's own `entity` is kept for its actions), and it
 *   stands where the place is, unless it is placed some other way;
 * - with `zone_radius`, every zone of the place has its ring: the point's own zone round the point,
 *   each other one as a point of its own with its name;
 * - a pointer of a point without a label says the place's name.
 * A place that is not in the list leaves the point its `entity`.
 * @template T
 * @param {T} config - flattened (flattenSystems)
 * @param {{ get: (id: string) => any, resolve: (id: string) => any } | null} places - the places service
 * @returns {T}
 */
export function resolvePlacePoints(config, places) {
  const c = /** @type {any} */ (config);
  if (!placesOf(c?.points).length) return config;
  const placed = (/** @type {any} */ p) => p.part !== undefined || PLACEMENT_FORMS.some((f) => p[f] !== undefined);
  // the zones that have a ring already, by the object they are on
  const ringed = new Set();
  const zoneOf = (/** @type {any} */ p) => (p?.zone_radius === true ? `${p.object}|${p.latlon?.entity ?? p.entity}` : null);
  for (const p of c.points) { const z = zoneOf(p); if (z && !p.place) ringed.add(z); }
  const points = c.points.map((/** @type {any} */ p) => {
    if (typeof p?.place !== 'string' || !p.place) return p;
    const place = places?.get(p.place);
    if (!place) return placed(p) || !p.entity ? p : { ...p, latlon: { entity: p.entity } };
    const own = placeEntity(p.place), at = places?.resolve(p.place)?.position?.entity ?? null;
    const zone = p.zone_radius === true && typeof at === 'string' && at.startsWith('zone.') ? at : null;
    if (zone) ringed.add(`${p.object}|${zone}`);
    const pointer = p.pointer && p.label === undefined && p.text === undefined
      ? { pointer: { ...(typeof p.pointer === 'object' ? p.pointer : {}), label: p.pointer.label ?? place.name.toUpperCase() } } : {};
    return { ...p, entity: own, _entity: p.entity ?? null, ...(zone ? { _zone: zone } : {}), ...(placed(p) ? {} : { latlon: { entity: own } }), ...pointer };
  });
  const zones = c.points.flatMap((/** @type {any} */ p) => {
    if (typeof p?.place !== 'string' || p.zone_radius !== true || !places?.get(p.place)) return [];
    return (places.resolve(p.place)?.zones ?? []).flatMap((/** @type {string} */ zone) => {
      if (ringed.has(`${p.object}|${zone}`)) return [];
      ringed.add(`${p.object}|${zone}`);
      const own = { object: p.object, marker: p.marker, color: p.color, style: p.style, alt: p.alt, overlap: p.overlap, visible: p.visible, _system: p._system };
      return [{
        ...Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined)),
        id: `${p.id}.${zone.slice(5)}`, entity: zone, latlon: { entity: zone }, zone_radius: true,
        text: { label: { content: '{entity.attributes.friendly_name}', position: 'bottom-right' } }
      }];
    });
  });
  return { ...c, points: [...points, ...zones] };
}
