/**
 * @fileoverview A place's weather at a time, merged from its sources into one state object
 * that reads like a weather entity: now from the entities, ahead from the forecasts, back
 * from the record. Pure (tests/core/places.test.js); PlacesService brings the data.
 *
 * Every reading says which source it came from. The first source that has a value gives it.
 *
 * @module core/places/place-weather
 */
import { FORECAST_TYPES, entryAt, entryOfDay } from '../services/forecast-entries.js';
import { PLACE_READINGS, UNIT_ATTRIBUTES, readingValue } from './readings.js';
import { bearingDegrees } from './bearing.js';
import { sourcesFor, sensorsFor } from './place-record.js';

/** @typedef {import('./place-record.js').ResolvedPlace} ResolvedPlace */
/** @typedef {import('./place-record.js').Source} Source */

/**
 * @typedef {Object} PlaceWeather
 * @property {'now' | 'record' | 'forecast' | 'none'} kind
 * @property {any} state - `{ entity_id, state, attributes }` as a weather entity's. Its id, `weather.place_<id>`, is
 *   in no hass.states: Home Assistant's formatters write the sky and the units by the domain in it
 * @property {{ id: string, name: string, distance: number }} [near] - the other place whose weather this is (a place that moves), and how far it is, in whole km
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
    // (who says so: the source of the temperature, else of whatever there is)
    const lead = resolved.sources.find((s) => s.id === (from.temperature ?? from.condition ?? Object.values(from)[0]));
    if (lead) attributes.source = lead.name;
    return {
        kind: any ? kind : 'none', from,
        state: { entity_id: `weather.place_${resolved.place.id}`, state: sky ?? (any ? 'unknown' : 'unavailable'), attributes: { friendly_name: resolved.place.name, ...units, ...attributes } },
    };
}

const real = (/** @type {any} */ v) => (v && v !== 'unknown' && v !== 'unavailable' ? String(v) : null);

/**
 * The weather at a place now.
 * @param {ResolvedPlace} resolved @param {any} hass @returns {PlaceWeather}
 */
export function weatherNow(resolved, hass) {
    const units = placeUnits(resolved, hass), states = hass?.states ?? {};
    const out = merge(resolved, units, 'now', (source, reading) => {
        const weather = source.weather ? states[source.weather] : null;
        const given = real(weather?.state) ? readingValue(weather.attributes?.[reading], reading, unitOf(reading, weather.attributes), unitOf(reading, units)) : null;
        if (given !== null) return given;
        for (const id of sensorsFor(source, reading)) {
            const value = states[id] ? readingValue(states[id].state, reading, states[id].attributes?.unit_of_measurement, unitOf(reading, units)) : null;
            if (value !== null) return value;
        }
        return null;
    }, (source) => (source.weather ? real(states[source.weather]?.state) : null));
    // the station that observed it, where its integration names one
    const observer = resolved.sources.find((s) => s.id === out.from.observed);
    const station = observer ? sensorsFor(observer, 'observed').map((id) => states[id]?.attributes?.station).find(Boolean) : null;
    if (station) out.state.attributes.station = String(station);
    return out;
}

/**
 * The forecast at a place from an entry of each source.
 * @param {ResolvedPlace} resolved @param {any} hass @param {Record<string, string>} units @param {string} type @param {Map<string, any>} entries - by source id
 * @returns {PlaceWeather}
 */
function fromEntries(resolved, hass, units, type, entries) {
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

/**
 * The daily forecast at a place for a day counted from today: each reading from the first source whose entry for that day has it.
 * @param {ResolvedPlace} resolved @param {any} hass @param {number} day - 0 today
 * @param {(entityId: string, type: string) => any[] | null} lists @param {number} [now] - ms
 * @returns {PlaceWeather}
 */
export function weatherOfDay(resolved, hass, day, lists, now = Date.now()) {
    /** @type {Map<string, any>} */
    const entries = new Map();
    for (const s of resolved.sources) {
        const entry = s.weather ? entryOfDay(lists(s.weather, 'daily'), day, now) : null;
        if (entry) entries.set(s.id, entry);
    }
    const units = placeUnits(resolved, hass);
    return entries.size ? fromEntries(resolved, hass, units, 'daily', entries) : merge(resolved, units, 'forecast', () => null, () => null);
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
        return fromEntries(resolved, hass, units, type, entries);
    }
    return merge(resolved, units, 'forecast', () => null, () => null);
}

/** What only a forecast can say. How finely it has to: a day's total is not what falls now */
const FORECAST_ONLY = /** @type {Record<string, (keyof typeof FORECAST_TYPES)[]>} */ ({
    precipitation_probability: ['hourly', 'twice_daily', 'daily'], precipitation: ['hourly'],
});

/**
 * The weather now, with the chance and the amount of precipitation of the hour it is: no
 * station reports them, so the forecast's entry for now gives them (or for the hour that
 * comes, where a list starts with that one). A value a source does report stays.
 * @param {PlaceWeather} weather - what weatherNow answered; changed in place
 * @param {ResolvedPlace} resolved @param {any} hass @param {number} now - ms
 * @param {(entityId: string, type: string) => any[] | null} lists
 * @returns {PlaceWeather}
 */
export function withThisHour(weather, resolved, hass, now, lists) {
    if (weather.kind === 'none') return weather;
    const units = placeUnits(resolved, hass);
    for (const [reading, types] of Object.entries(FORECAST_ONLY)) {
        if (weather.from[reading]) continue;
        const sources = sourcesFor(resolved, reading, 'forecasts');
        find: for (const type of types) for (const time of type === 'hourly' ? [now, now + 3_600_000] : [now]) for (const source of sources) {
            const entry = source.weather ? entryAt(lists(source.weather, type), type, time) : null;
            const value = entry ? readingValue(entry[reading], reading, unitOf(reading, hass?.states?.[/** @type {string} */ (source.weather)]?.attributes), unitOf(reading, units)) : null;
            if (value === null) continue;
            weather.state.attributes[reading] = value;
            weather.from[reading] = source.id;
            break find;
        }
    }
    return weather;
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

/** The unit a place shows a reading in @param {ResolvedPlace} resolved @param {any} hass @param {string} reading @returns {string | null} */
export function readingUnit(resolved, hass, reading) {
    if (PLACE_READINGS[reading] === 'percent') return '%';
    if (reading === 'wind_bearing') return '°';
    return unitOf(reading === 'templow' ? 'temperature' : reading, placeUnits(resolved, hass));
}

/** A reading's value as a chart draws it: a number, or for the sky and words the text @param {number | string | null} value @param {string} reading */
const plotted = (value, reading) => {
    if (typeof value !== 'string' || reading !== 'wind_bearing') return value;
    return bearingDegrees(value);
};

/**
 * The sources that have a reading, now or in a forecast, in the order they are asked for it.
 * @param {ResolvedPlace} resolved @param {any} hass @param {string} reading
 * @param {(entityId: string, type: string) => any[] | null} lists
 * @returns {{ id: string, name: string }[]}
 */
export function readingSources(resolved, hass, reading, lists) {
    const states = hass?.states ?? {}, ahead = forecastSources(resolved, lists)[reading] ?? [];
    return sourcesFor(resolved, reading).filter((source) => sensorsFor(source, reading).some((id) => readingValue(states[id]?.state, reading, null, null) !== null)
        || (source.weather && readingValue(states[source.weather]?.attributes?.[reading], reading, null, null) !== null) || ahead.includes(source.id)).map(({ id, name }) => ({ id, name }));
}

/**
 * One reading of a place over the time that is recorded: a point wherever what gives it changed.
 * The same answers as weatherRecorded(), for a whole window at once.
 * @param {ResolvedPlace} resolved @param {any} hass
 * @param {string} reading - a reading, or `condition` for the sky
 * @param {(entityId: string) => { t: number, s: any, a?: any }[] | null} rows
 * @param {string | null} [only] - one source's id: that source alone, in the place's units
 * @returns {{ t: number, v: number | string }[]}
 */
export function recordedSeries(resolved, hass, reading, rows, only = null) {
    const unit = unitOf(reading, placeUnits(resolved, hass)), states = hass?.states ?? {};
    // in the order they are asked: a source's sensors, then its weather entity
    const lanes = sourcesFor(resolved, reading).filter((source) => !only || source.id === only).flatMap((source) => [
        ...sensorsFor(source, reading).map((id) => ({ rows: rows(id), value: (/** @type {any} */ row) => readingValue(row.s, reading, states[id]?.attributes?.unit_of_measurement, unit) })),
        ...(source.weather ? [{
            rows: rows(source.weather),
            value: (/** @type {any} */ row) => (!real(row.s) ? null : reading === 'condition' ? String(row.s) : readingValue(row.a?.[reading], reading, unitOf(reading, row.a), unit)),
        }] : []),
    ]).flatMap((lane) => (lane.rows?.length ? [{ rows: lane.rows, value: lane.value, next: 0, now: /** @type {number | string | null} */ (null) }] : []));
    /** @type {{ t: number, v: number | string }[]} */
    const out = [];
    for (;;) {
        // the next change of any of them; each keeps its value until its own next one
        let t = Infinity;
        for (const lane of lanes) if (lane.next < lane.rows.length) t = Math.min(t, lane.rows[lane.next].t);
        if (t === Infinity) return out;
        for (const lane of lanes) while (lane.next < lane.rows.length && lane.rows[lane.next].t <= t) lane.now = plotted(lane.value(lane.rows[lane.next++]), reading);
        const v = lanes.find((lane) => lane.now !== null)?.now ?? null;
        if (v !== null && out[out.length - 1]?.v !== v) out.push({ t, v });
    }
}

/**
 * One kind of a place's forecast as a list of entries, in the place's units: the first source
 * that forecasts the reading, carried on by the next one where it ends.
 * @param {ResolvedPlace} resolved @param {any} hass
 * @param {string} reading @param {string} type
 * @param {(entityId: string, type: string) => any[] | null} lists
 * @param {string | null} [only] - one source's id: that source alone
 * @returns {any[]} entries as a weather entity's, oldest first
 */
export function forecastEntries(resolved, hass, reading, type, lists, only = null) {
    const units = placeUnits(resolved, hass);
    /** @type {any[]} */
    const out = [];
    let end = -Infinity;
    // (in the evening a service has no high left for today, and its entry has the night's low alone)
    const says = (/** @type {any} */ e) => e?.[reading] != null || (reading === 'temperature' && type === 'daily' && e?.templow != null);
    for (const source of sourcesFor(resolved, reading, 'forecasts')) {
        if (!source.weather || (only && source.id !== only)) continue;
        const own = hass?.states?.[source.weather]?.attributes;
        const entries = (lists(source.weather, type) ?? []).filter((e) => says(e) && Date.parse(e.datetime) > end).sort((a, b) => Date.parse(a.datetime) - Date.parse(b.datetime));
        for (const entry of entries) {
            const converted = { ...entry, source: source.name };
            for (const key of Object.keys(entry)) {
                const as = key === 'templow' ? 'temperature' : key;
                if (as in PLACE_READINGS) converted[key] = plotted(readingValue(entry[key], as, unitOf(as, own), unitOf(as, units)), key);
            }
            out.push(converted);
        }
        if (out.length) end = Date.parse(out[out.length - 1].datetime);
    }
    return out;
}
