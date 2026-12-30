/**
 * @fileoverview The Places sub-tab of the Weather tab, worked out from the places service:
 * the words and rows it shows, and the edits it makes to a place. Pure
 * (tests/editor/places-view-model.test.js); lcards-places-view.js draws it.
 */
import { PLACE_READINGS, UNIT_ATTRIBUTES } from '../../core/places/readings.js';
import { sourcesFor, sensorsFor, KM_PER_MILE } from '../../core/places/place-record.js';

/** @typedef {import('../../core/places/place-record.js').Place} Place */
/** @typedef {import('../../core/places/place-record.js').ResolvedPlace} ResolvedPlace */
/** @typedef {import('../../core/places/place-record.js').Source} Source */

/** The readings the table lists, in its order, by name; the first few show, the rest on request */
export const READING_NAMES = /** @type {Record<string, string>} */ ({
    temperature: 'Temperature', apparent_temperature: 'Feels like', wind_speed: 'Wind', wind_gust_speed: 'Gusts', cloud_coverage: 'Cloud', air_quality: 'Air quality',
    humidity: 'Humidity', pressure: 'Pressure', dew_point: 'Dew point', visibility: 'Visibility', precipitation_probability: 'Chance of precipitation', precipitation: 'Precipitation',
    rain_rate: 'Rain now', snow_rate: 'Snow now', uv_index: 'UV index', wind_bearing: 'Wind from', normal_high: 'Normal high', normal_low: 'Normal low',
    pressure_tendency: 'Pressure tendency', summary: 'Forecast in words', observed: 'Observed at',
});
export const FIRST_READINGS = 6;

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const plural = (/** @type {number} */ n, /** @type {string} */ one) => `${n} ${n === 1 ? one : one.endsWith('y') ? `${one.slice(0, -1)}ies` : `${one}s`}`;

/**
 * A reading as the page writes it, with its unit; `-` where there is none.
 * @param {string} reading @param {any} attributes - a place's weather state's attributes
 * @param {string} [language]
 * @returns {string}
 */
export function readingLabel(reading, attributes, language = undefined) {
    const value = attributes?.[reading];
    if (value === null || value === undefined) return '-';
    if (reading === 'observed') { const t = new Date(value); return Number.isNaN(t.getTime()) ? String(value) : t.toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' }); }
    if (typeof value !== 'number') return String(value);
    if (reading === 'wind_bearing') return COMPASS[Math.round((((value % 360) + 360) % 360) / 45) % 8];
    const quantity = PLACE_READINGS[reading];
    const digits = ['speed', 'percent'].includes(quantity) ? 0 : 1;
    const unit = quantity === 'percent' ? '%' : attributes[UNIT_ATTRIBUTES[quantity] ?? ''] ?? '';
    return `${new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(value)}${unit === '%' || !unit ? unit : ` ${unit}`}`;
}

/** A distance in the user's unit @param {number} km @param {boolean} miles @returns {string} */
export function distanceLabel(km, miles) {
    const value = Math.round(miles ? km / KM_PER_MILE : km), unit = miles ? 'mi' : 'km';
    return value < 1 ? `less than 1 ${unit}` : `${value} ${unit}`;
}

/**
 * What a place's row in the list says under its name
 * @param {ResolvedPlace | null} resolved
 * @param {{ name: string, distance: number } | null} [near] - the other place whose weather it shows @param {boolean} [miles]
 * @returns {string}
 */
export function placeLine(resolved, near = null, miles = false) {
    if (near) return `Weather of ${near.name}, ${distanceLabel(near.distance, miles)} away`;
    if (!resolved?.sources.length) return 'Nothing linked yet';
    const services = resolved.sources.filter((s) => s.weather).length, own = resolved.sources.length - services;
    return [services ? plural(services, 'weather service') : '', own ? `${own} of your own` : ''].filter(Boolean).join(' · ');
}

/** What a source holds @param {Source} source @param {string} integration - its integration's name @returns {string} */
export function sourceLine(source, integration) {
    const sensors = Object.keys(source.readings).flatMap((r) => sensorsFor(source, r)).length + source.others.length;
    const holds = [source.weather ? 'weather' : '', sensors ? plural(sensors, 'sensor') : ''].filter(Boolean).join(' and ');
    return [integration, holds].filter(Boolean).join(' · ');
}

/** An integration's id in words, for want of its name @param {string} id */
export const integrationWords = (id) => id.split('_').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

/**
 * The table's rows: every reading a source of the place has, or that it shows now or ahead.
 * @param {ResolvedPlace} resolved @param {any} now @param {any} ahead - weatherAt() answers
 * @param {Record<string, any>} states - hass.states
 * @param {Record<string, string[]>} [forecasts] - the sources whose forecasts have each reading
 * @returns {{ reading: string, name: string, from: string | null, fromAhead: string | null, choices: Source[], choicesAhead: Source[] }[]}
 */
export function readingRows(resolved, now, ahead, states, forecasts = {}) {
    return Object.entries(READING_NAMES).map(([reading, name]) => {
        const choices = resolved.sources.filter((s) => s.readings[reading] || (s.weather && states?.[s.weather]?.attributes?.[reading] != null));
        return { reading, name, from: now?.from[reading] ?? null, fromAhead: ahead?.from[reading] ?? null, choices, choicesAhead: resolved.sources.filter((s) => forecasts[reading]?.includes(s.id)) };
    }).filter((row) => row.from || row.fromAhead || row.choices.length || row.choicesAhead.length);
}

/**
 * Whether an entity is an extra of a weather service (its icon code, its count of warnings): the consoles
 * show it only when the place names it (PlacesService.ownEntities).
 * @param {Source} source @param {string} entity @returns {boolean}
 */
export const isExtra = (source, entity) => !!source.weather && source.others.includes(entity);

/**
 * How a source came to a place: linked by hand (then it can be removed), or with an area or a label.
 * @param {ResolvedPlace} resolved @param {Source} source @param {any} hass
 * @returns {{ linked: boolean, area: string | null, label: string | null }}
 */
export function sourceOrigin(resolved, source, hass) {
    const { place } = resolved;
    const mine = resolved.entities.filter((e) => (hass?.entities?.[e]?.device_id ?? e) === source.id);
    const device = hass?.devices?.[source.id];
    // (an extra of a weather service that got a tile is not what brought the service)
    const linked = place.devices.includes(source.id) || mine.some((e) => place.entities.includes(e) && !isExtra(source, e));
    const areas = new Set([device?.area_id, ...mine.map((e) => hass?.entities?.[e]?.area_id)]);
    const area = place.areas.find((a) => areas.has(a)) ?? null;
    const labels = new Set([...(device?.labels ?? []), ...mine.flatMap((e) => hass?.entities?.[e]?.labels ?? []), ...[...areas].flatMap((a) => (a ? hass?.areas?.[a]?.labels ?? [] : []))]);
    return { linked, area, label: place.labels.find((l) => labels.has(l)) ?? null };
}

/** The kinds of link the page adds, with the place's list each goes to */
export const LINKS = /** @type {const} */ ({ zone: 'zones', area: 'areas', label: 'labels', device: 'devices', entity: 'entities' });

/** Link something to a place @param {Place} place @param {keyof typeof LINKS} kind @param {string} id @returns {Place} */
export function withLink(place, kind, id) {
    const key = LINKS[kind];
    // (what is linked by hand again is wanted again)
    return { ...place, [key]: [...new Set([...place[key], id])], exclude: place.exclude.filter((e) => e !== id) };
}

/** @param {Place} place @param {keyof typeof LINKS} kind @param {string} id @returns {Place} */
export function withoutLink(place, kind, id) {
    const key = LINKS[kind];
    const next = { ...place, [key]: place[key].filter((/** @type {string} */ x) => x !== id) };
    // (a place that was where that zone is stays somewhere: at its first zone)
    if (kind === 'zone' && place.position && 'entity' in place.position && place.position.entity === id) next.position = null;
    return next;
}

/** Take a source linked by hand off a place, with its place in the order @param {Place} place @param {Source} source @param {any} hass @returns {Place} */
export function withoutSource(place, source, hass) {
    const without = (/** @type {Record<string, string>} */ choices) => Object.fromEntries(Object.entries(choices).filter(([, s]) => s !== source.id));
    return {
        ...place,
        devices: place.devices.filter((d) => d !== source.id),
        entities: place.entities.filter((e) => (hass?.entities?.[e]?.device_id ?? e) !== source.id),
        order: place.order.filter((s) => s !== source.id),
        readings: without(place.readings), forecasts: without(place.forecasts),
    };
}

/** Move a source in the order the place asks them @param {ResolvedPlace} resolved @param {number} from @param {number} to @returns {Place} */
export function withOrder(resolved, from, to) {
    const order = resolved.sources.map((s) => s.id);
    order.splice(to, 0, ...order.splice(from, 1));
    return { ...resolved.place, order };
}

/**
 * Choose a reading's first source. The one the place's order gives anyway is no choice of its own.
 * @param {ResolvedPlace} resolved @param {string} reading @param {string | null} source - null: as the order says
 * @param {Source[]} [choices] - the sources that have the reading
 * @param {'readings' | 'forecasts'} [choice] - the reading's source, or its forecast's
 * @returns {Place}
 */
export function withReading(resolved, reading, source, choices = resolved.sources, choice = 'readings') {
    const { [reading]: _was, ...rest } = resolved.place[choice];
    const first = sourcesFor({ ...resolved, place: { ...resolved.place, [choice]: rest } }, reading, choice).find((s) => choices.includes(s));
    return { ...resolved.place, [choice]: source && source !== first?.id ? { ...rest, [reading]: source } : rest };
}
