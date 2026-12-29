/**
 * @fileoverview A place's weather at a time, merged from its sources into one state object
 * that reads like a weather entity: now from the entities, ahead from the forecasts, back
 * from the record. Pure (tests/core/places.test.js); PlacesService brings the data.
 *
 * Every reading says which source it came from. The first source that has a value gives it.
 *
 * @module core/places/place-weather
 */
import { FORECAST_TYPES, entryAt } from '../services/forecast-entries.js';
import { PLACE_READINGS, UNIT_ATTRIBUTES, readingValue } from './readings.js';
import { sourcesFor, sensorsFor } from './place-record.js';

/** @typedef {import('./place-record.js').ResolvedPlace} ResolvedPlace */
/** @typedef {import('./place-record.js').Source} Source */

/**
 * @typedef {Object} PlaceWeather
 * @property {'now' | 'record' | 'forecast' | 'none'} kind
 * @property {any} state - `{ entity_id, state, attributes }` as a weather entity's
 * @property {Record<string, string>} from - reading → the id of the source that gave it (`condition` too)
 */

/** Within a minute of now is now */
export const NOW_MARGIN = 60_000;

/**
 * The units a place's readings are in: its first weather entity's, else Home Assistant's own.
 * @param {ResolvedPlace} resolved @param {any} hass
 * @returns {Record<string, string>}
 */
export function placeUnits(resolved, hass) {
    const system = hass?.config?.unit_system ?? {};
    /** @type {Record<string, string>} */
    const units = {
        temperature_unit: system.temperature ?? '°C', wind_speed_unit: system.wind_speed ?? 'km/h', pressure_unit: system.pressure ?? 'hPa',
        visibility_unit: system.length ?? 'km', precipitation_unit: system.accumulated_precipitation ?? 'mm',
        precipitation_rate_unit: system.accumulated_precipitation === 'in' ? 'in/h' : 'mm/h',
    };
    const first = resolved.sources.find((s) => s.weather && hass?.states?.[s.weather]);
    const attributes = first?.weather ? hass.states[first.weather].attributes : {};
    for (const key of Object.keys(units)) if (attributes?.[key]) units[key] = attributes[key];
    return units;
}

/** @param {string} reading @param {Record<string, any> | null | undefined} units @returns {string | null} */
const unitOf = (reading, units) => {
    const attribute = UNIT_ATTRIBUTES[PLACE_READINGS[reading]];
    return attribute ? units?.[attribute] ?? null : null;
};

/**
 * Put together from what each source answers for a reading.
 * @param {ResolvedPlace} resolved @param {Record<string, string>} units
 * @param {'now' | 'record' | 'forecast'} kind
 * @param {(source: Source, reading: string) => number | string | null} read
 * @param {(source: Source) => string | null} condition
 * @param {string[]} [readings]
 * @returns {PlaceWeather}
 */
function merge(resolved, units, kind, read, condition, readings = Object.keys(PLACE_READINGS)) {
    /** @type {Record<string, any>} */
    const attributes = {};
    /** @type {Record<string, string>} */
    const from = {};
    const choice = kind === 'forecast' ? 'forecasts' : 'readings';
    for (const reading of readings) {
        let sources = sourcesFor(resolved, reading, choice);
        // the way the wind blows belongs to the wind that is shown
        if (reading === 'wind_bearing' && !resolved.place[choice].wind_bearing && from.wind_speed) sources = [...sources].sort((a, b) => Number(b.id === from.wind_speed) - Number(a.id === from.wind_speed));
        for (const source of sources) {
            const value = read(source, reading);
            if (value === null) continue;
            attributes[reading] = value;
            from[reading] = source.id;
            break;
        }
    }
    let sky = null;
    for (const source of sourcesFor(resolved, 'condition', choice)) {
        sky = condition(source);
        if (sky) { from.condition = source.id; break; }
    }
    const any = sky !== null || Object.keys(attributes).length > 0;
    return {
        kind: any ? kind : 'none', from,
        state: { entity_id: `place.${resolved.place.id}`, state: sky ?? (any ? 'unknown' : 'unavailable'), attributes: { friendly_name: resolved.place.name, ...units, ...attributes } },
    };
}

const real = (/** @type {any} */ v) => (v && v !== 'unknown' && v !== 'unavailable' ? String(v) : null);

/**
 * The weather at a place now.
 * @param {ResolvedPlace} resolved @param {any} hass @returns {PlaceWeather}
 */
export function weatherNow(resolved, hass) {
    const units = placeUnits(resolved, hass), states = hass?.states ?? {};
    return merge(resolved, units, 'now', (source, reading) => {
        const weather = source.weather ? states[source.weather] : null;
        const given = real(weather?.state) ? readingValue(weather.attributes?.[reading], reading, unitOf(reading, weather.attributes), unitOf(reading, units)) : null;
        if (given !== null) return given;
        for (const id of sensorsFor(source, reading)) {
            const value = states[id] ? readingValue(states[id].state, reading, states[id].attributes?.unit_of_measurement, unitOf(reading, units)) : null;
            if (value !== null) return value;
        }
        return null;
    }, (source) => (source.weather ? real(states[source.weather]?.state) : null));
}

/**
 * The forecast at a place for a time. One kind of entry answers for the whole of it: the
 * finest that any source has for that time (an hour's entry of the second source before the
 * first source's entry for the whole day).
 * @param {ResolvedPlace} resolved @param {any} hass @param {number} time - ms
 * @param {(entityId: string, type: string) => any[] | null} lists
 * @returns {PlaceWeather}
 */
export function weatherAhead(resolved, hass, time, lists) {
    const units = placeUnits(resolved, hass);
    for (const type of /** @type {(keyof typeof FORECAST_TYPES)[]} */ (Object.keys(FORECAST_TYPES))) {
        /** @type {Map<string, any>} */
        const entries = new Map();
        for (const s of resolved.sources) {
            const entry = s.weather ? entryAt(lists(s.weather, type), type, time) : null;
            if (entry) entries.set(s.id, entry);
        }
        if (!entries.size) continue;
        const out = merge(resolved, units, 'forecast', (source, reading) => {
            const entry = entries.get(source.id);
            return entry ? readingValue(entry[reading], reading, unitOf(reading, hass?.states?.[/** @type {string} */ (source.weather)]?.attributes), unitOf(reading, units)) : null;
        }, (source) => real(entries.get(source.id)?.condition));
        const lead = entries.get(out.from.temperature ?? [...entries.keys()][0]);
        if (type !== 'hourly' && lead?.templow != null) {
            const weather = resolved.sources.find((s) => entries.get(s.id) === lead)?.weather;
            out.state.attributes.templow = readingValue(lead.templow, 'temperature', unitOf('temperature', hass?.states?.[/** @type {string} */ (weather)]?.attributes), units.temperature_unit);
        }
        out.state.attributes.forecast_time = lead?.datetime;
        return out;
    }
    return merge(resolved, units, 'forecast', () => null, () => null);
}

/**
 * The sources whose forecasts have a reading, in the place's order.
 * @param {ResolvedPlace} resolved
 * @param {(entityId: string, type: string) => any[] | null} lists
 * @returns {Record<string, string[]>} reading → source ids
 */
export function forecastSources(resolved, lists) {
    /** @type {Record<string, string[]>} */
    const out = {};
    for (const source of resolved.sources) {
        if (!source.weather) continue;
        const weather = source.weather;
        const entries = Object.keys(FORECAST_TYPES).flatMap((type) => lists(weather, type) ?? []);
        for (const reading of Object.keys(PLACE_READINGS)) if (entries.some((e) => e?.[reading] != null)) (out[reading] ??= []).push(source.id);
    }
    return out;
}

/**
 * The state an entity had at a time: the last one recorded at or before it.
 * @param {{ t: number }[] | null | undefined} rows - oldest first @param {number} time
 * @returns {any | null}
 */
export function recordedAt(rows, time) {
    if (!rows?.length || rows[0].t > time) return null;
    let lo = 0, hi = rows.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (rows[mid].t <= time) lo = mid; else hi = mid - 1; }
    return rows[lo];
}

/**
 * The weather at a place at a time in the past, from Home Assistant's record. A source's
 * sensor is read before its weather entity: it is recorded as it was reported.
 * @param {ResolvedPlace} resolved @param {any} hass @param {number} time - ms
 * @param {(entityId: string) => { t: number, s: any, a?: any }[] | null} rows - an entity's record, oldest first
 * @returns {PlaceWeather}
 */
export function weatherRecorded(resolved, hass, time, rows) {
    const units = placeUnits(resolved, hass);
    const at = (/** @type {string | null | undefined} */ id) => (id ? recordedAt(rows(id), time) : null);
    return merge(resolved, units, 'record', (source, reading) => {
        for (const id of sensorsFor(source, reading)) {
            const row = at(id);
            const value = row ? readingValue(row.s, reading, hass?.states?.[id]?.attributes?.unit_of_measurement, unitOf(reading, units)) : null;
            if (value !== null) return value;
        }
        const weather = at(source.weather);
        return real(weather?.s) ? readingValue(weather.a?.[reading], reading, unitOf(reading, weather.a), unitOf(reading, units)) : null;
    }, (source) => real(at(source.weather)?.s));
}
