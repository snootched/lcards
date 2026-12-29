/**
 * @fileoverview A place as it is stored, and what it holds once its links are looked up in
 * Home Assistant. Pure (tests/core/places.test.js); PlacesService keeps the list.
 *
 * A place is LCARdS's own container. It says where it is (a zone, person or tracker it
 * follows, or coordinates) and links things of Home Assistant: zones (circles on its map),
 * areas and labels (followed: what joins them later joins the place), devices and entities.
 *
 * What is linked becomes **sources**: a device, or an entity without one. A weather entity
 * brings the sensors of its device along.
 *
 * @module core/places/place-record
 */
import { resolveTarget } from '../../utils/ha-targets.js';
import { readingOf, readingRank } from './readings.js';

/** The storage key of the list: `{ version, places }` */
export const PLACES_KEY = 'places';
export const PLACES_VERSION = 1;
/** How far a place that moves looks for another place's weather, km, until the user says */
export const NEAREST_KM = 50;
export const KM_PER_MILE = 1.609344;

/**
 * @typedef {Object} Place
 * @property {string} id
 * @property {string} name
 * @property {{ entity: string } | { latitude: number, longitude: number } | null} position - null: its first zone
 * @property {string[]} zones - zone entities drawn on its map
 * @property {string[]} areas @property {string[]} labels @property {string[]} devices @property {string[]} entities
 * @property {string[]} exclude - entities left out of what the links bring
 * @property {string[]} order - source ids, the first asked first; a source not named follows
 * @property {Record<string, string>} readings - a reading's own first source, now and in the record: reading → source id
 * @property {Record<string, string>} forecasts - the same for its forecast
 * @property {number} nearest_km - a place that moves and has no weather of its own shows the nearest other place's, up to this far; 0: never
 *
 * @typedef {Object} Source
 * @property {string} id - the device's id, or the entity's
 * @property {string} name
 * @property {string} integration - its integration's id, '' when not known
 * @property {string | null} weather - its weather entity
 * @property {Record<string, string>} readings - reading → sensor
 * @property {Record<string, string[]>} fallbacks - reading → further sensors of it, asked when the first has no value (a wind chill in winter, a humidex in summer)
 * @property {string[]} others - entities that are none of the readings
 *
 * @typedef {Object} ResolvedPlace
 * @property {Place} place
 * @property {{ latitude: number, longitude: number, entity: string | null } | null} position
 * @property {string[]} zones - its zones, with those its labels bring
 * @property {Source[]} sources - in the order they are asked
 * @property {string[]} entities - every entity its sources read
 * @property {string[]} missing - linked entities with no state yet
 */

const isId = (/** @type {any} */ v) => typeof v === 'string' && /^[a-z0-9_]+\.[a-z0-9_]+$/.test(v);
const strings = (/** @type {any} */ v) => (Array.isArray(v) ? [...new Set(v.filter((/** @type {any} */ x) => typeof x === 'string' && x.trim()).map((/** @type {string} */ x) => x.trim()))] : []);
const ids = (/** @type {any} */ v) => strings(v).filter(isId);
const choices = (/** @type {any} */ v) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([, s]) => typeof s === 'string' && s));
/** What a place takes from an area, a device or a label: a room's lights are not weather */
const TAKES = ['sensor', 'binary_sensor', 'weather'];

/** @param {string} name @param {Set<string>} used @returns {string} an id from a name, not in `used` */
export function placeId(name, used = new Set()) {
    const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'place';
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}_${n}`;
    return id;
}

/**
 * The stored list, checked: whatever is not usable is left out, ids are unique.
 * @param {any} stored - `{ version, places }`, or null
 * @returns {Place[]}
 */
export function readPlaces(stored) {
    const rows = Array.isArray(stored?.places) ? stored.places : [];
    /** @type {Place[]} */
    const out = [];
    const used = new Set();
    for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const name = typeof row.name === 'string' ? row.name.trim().slice(0, 40) : '';
        if (!name) continue;
        const id = typeof row.id === 'string' && /^[a-z0-9_]+$/.test(row.id) && !used.has(row.id) ? row.id : placeId(name, used);
        used.add(id);
        const { latitude, longitude, entity } = row.position ?? {};
        const typed = typeof latitude === 'number' && typeof longitude === 'number' && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
        out.push({
            id, name,
            position: isId(entity) ? { entity } : typed ? { latitude, longitude } : null,
            zones: ids(row.zones).filter((z) => z.startsWith('zone.')),
            areas: strings(row.areas), labels: strings(row.labels), devices: strings(row.devices), entities: ids(row.entities),
            exclude: ids(row.exclude), order: strings(row.order),
            readings: choices(row.readings), forecasts: choices(row.forecasts),
            nearest_km: typeof row.nearest_km === 'number' && row.nearest_km >= 0 ? row.nearest_km : NEAREST_KM,
        });
    }
    return out;
}

/** @param {any} state @returns {{ latitude: number, longitude: number } | null} */
function pointOf(state) {
    const { latitude, longitude } = state?.attributes ?? {};
    return typeof latitude === 'number' && typeof longitude === 'number' ? { latitude, longitude } : null;
}

/**
 * Where a place is now: the entity it follows, its coordinates, or its first zone.
 * @param {Place} place @param {string[]} zones @param {any} hass
 * @returns {ResolvedPlace['position']}
 */
export function placePosition(place, zones, hass) {
    if (place.position && 'latitude' in place.position) return { ...place.position, entity: null };
    const entity = place.position?.entity ?? zones[0] ?? null;
    const point = entity ? pointOf(hass?.states?.[entity]) : null;
    return point && entity ? { ...point, entity } : null;
}

/**
 * What a place's links hold in Home Assistant now.
 * @param {Place} place @param {any} hass
 * @returns {ResolvedPlace}
 */
export function resolvePlace(place, hass) {
    const states = hass?.states ?? {}, registry = hass?.entities ?? {};
    // (an entity counts before its state is there: an integration can start after the page)
    const known = { ...hass, states: new Proxy({}, { has: () => true }) };
    const named = [...place.entities, ...place.zones];
    const linked = resolveTarget(known, { entity_id: named, device_id: place.devices, area_id: place.areas, label_id: place.labels });
    const zones = [...new Set([...place.zones, ...linked.filter((id) => id.startsWith('zone.'))])];
    const drop = new Set(place.exclude);
    const taken = new Set(linked.filter((id) => TAKES.includes(id.split('.')[0]) || place.entities.includes(id)));
    // a weather entity brings its device's sensors
    const along = [...taken].filter((id) => id.startsWith('weather.')).map((id) => registry[id]?.device_id).filter(Boolean);
    if (along.length) for (const id of resolveTarget(known, { device_id: along })) if (TAKES.includes(id.split('.')[0])) taken.add(id);

    /** @type {Map<string, Source>} */
    const sources = new Map();
    /** @type {string[]} */
    const missing = [];
    /** @type {string[]} */
    const entities = [];
    for (const id of taken) {
        if (id.startsWith('zone.') || drop.has(id)) continue;
        const entry = registry[id], device = entry?.device_id ? hass?.devices?.[entry.device_id] : null;
        const key = entry?.device_id ?? id;
        let source = sources.get(key);
        if (!source) {
            source = { id: key, name: device?.name_by_user || device?.name || states[id]?.attributes?.friendly_name || id, integration: entry?.platform ?? '', weather: null, readings: {}, fallbacks: {}, others: [] };
            sources.set(key, source);
        }
        entities.push(id);
        if (!states[id]) missing.push(id);
        if (id.startsWith('weather.')) { source.weather ??= id; continue; }
        const reading = id.startsWith('sensor.') ? readingOf(entry, states[id]) : null;
        const had = reading ? source.readings[reading] : null;
        if (!reading) source.others.push(id);
        else if (!had) source.readings[reading] = id;
        else {
            const all = [had, ...(source.fallbacks[reading] ?? []), id].sort((a, b) => readingRank(registry[a]) - readingRank(registry[b]));
            source.readings[reading] = all[0];
            source.fallbacks[reading] = all.slice(1);
        }
    }
    // the order given; then a station of one's own (no weather entity) before a provider, as linked
    const rank = (/** @type {Source} */ s) => { const i = place.order.indexOf(s.id); return i >= 0 ? i - place.order.length : s.weather ? 1 : 0; };
    const ordered = [...sources.values()].sort((a, b) => rank(a) - rank(b));
    return { place, position: placePosition(place, zones, hass), zones, sources: ordered, entities, missing };
}

/** Whether a place goes where a person or a tracker goes @param {Place} place @returns {boolean} */
export const placeMoves = (place) => !!place.position && 'entity' in place.position && !place.position.entity.startsWith('zone.');

/** Whether what a place links gives any weather @param {ResolvedPlace} resolved @returns {boolean} */
export const hasWeather = (resolved) => resolved.sources.some((s) => s.weather || Object.keys(s.readings).length > 0);

/** The way between two points over the ground, km @param {{ latitude: number, longitude: number }} a @param {{ latitude: number, longitude: number }} b @returns {number} */
export function distanceKm(a, b) {
    const rad = Math.PI / 180, half = (/** @type {number} */ d) => Math.sin((d * rad) / 2) ** 2;
    const h = half(b.latitude - a.latitude) + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * half(b.longitude - a.longitude);
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * The place whose weather a moving place shows: the nearest one that stays where it is and
 * has weather, within the moving place's `nearest_km`. None for a place that stays, or that
 * links weather of its own.
 * @param {ResolvedPlace} resolved @param {ResolvedPlace[]} others
 * @returns {{ resolved: ResolvedPlace, distance: number } | null} distance in km
 */
export function nearestPlace(resolved, others) {
    const { place, position } = resolved;
    if (!position || !placeMoves(place) || !place.nearest_km || hasWeather(resolved)) return null;
    /** @type {{ resolved: ResolvedPlace, distance: number } | null} */
    let best = null;
    for (const other of others) {
        if (other.place.id === place.id || !other.position || placeMoves(other.place) || !hasWeather(other)) continue;
        const distance = distanceKm(position, other.position);
        if (distance <= place.nearest_km && (!best || distance < best.distance)) best = { resolved: other, distance };
    }
    return best;
}

/**
 * The sources to ask for a reading, in order: the reading's own first source, then the place's.
 * @param {ResolvedPlace} resolved @param {string} reading
 * @param {'readings' | 'forecasts'} [choice] - whose choices count: the readings' or the forecasts'
 * @returns {Source[]}
 */
export function sourcesFor(resolved, reading, choice = 'readings') {
    const own = resolved.place[choice][reading];
    return own ? [...resolved.sources].sort((a, b) => Number(b.id === own) - Number(a.id === own)) : resolved.sources;
}

/** A source's sensors for a reading, in the order they are asked @param {Source} source @param {string} reading @returns {string[]} */
export const sensorsFor = (source, reading) => (source.readings[reading] ? [source.readings[reading], ...(source.fallbacks[reading] ?? [])] : []);

/** A name without the words a weather entity adds to it, for comparing @param {string} name */
const bare = (name) => name.toLowerCase().replace(/\b(forecast|weather|zone)\b/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/s$/, '');

/**
 * Places made from Home Assistant's zones, for the user to tick: each with the weather
 * entities whose name is the zone's. A suggestion: a name can mislead.
 * @param {any} hass
 * @param {string[]} zoneIds @param {string[]} weatherIds
 * @param {Place[]} [existing] - a zone that is in a place already is left out
 * @returns {Place[]}
 */
export function placesFromZones(hass, zoneIds, weatherIds, existing = []) {
    const nameOf = (/** @type {string} */ id) => String(hass?.states?.[id]?.attributes?.friendly_name ?? id.split('.')[1].replace(/_/g, ' '));
    const has = new Set(existing.flatMap((p) => [...p.zones, ...(p.position && 'entity' in p.position ? [p.position.entity] : [])]));
    const used = new Set(existing.map((p) => p.id));
    return zoneIds.filter((id) => !has.has(id) && pointOf(hass?.states?.[id])).map((zone) => {
        const name = nameOf(zone), id = placeId(name, used);
        used.add(id);
        const entities = bare(name) ? weatherIds.filter((w) => bare(nameOf(w)) === bare(name)) : [];
        return { id, name, position: { entity: zone }, zones: [zone], areas: [], labels: [], devices: [], entities, exclude: [], order: [], readings: {}, forecasts: {}, nearest_km: NEAREST_KM };
    });
}
