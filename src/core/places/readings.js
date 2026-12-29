/**
 * @fileoverview The readings a place can have, and how a sensor is recognised as one of
 * them. Pure (tests/core/places.test.js).
 *
 * A reading is named as Home Assistant names it on a `weather` entity (`temperature`,
 * `wind_gust_speed`, ...), so a place reads like one weather entity; a few that no weather
 * entity has (`air_quality`, `normal_high`, `summary`, ...) are added in the same style.
 *
 * A sensor is recognised by its translation key first (Home Assistant sends it with the
 * entity registry: a dew point, a wind chill and a normal high are all temperatures to their
 * device class), then, without a key, by its device class.
 *
 * @module core/places/readings
 */

/**
 * @typedef {'temperature'|'speed'|'pressure'|'distance'|'precipitation'|'rate'|'percent'|'number'|'text'} Quantity
 */

/** The readings, with the quantity each measures @type {Record<string, Quantity>} */
export const PLACE_READINGS = {
    temperature: 'temperature',
    apparent_temperature: 'temperature',
    dew_point: 'temperature',
    humidity: 'percent',
    pressure: 'pressure',
    wind_speed: 'speed',
    wind_gust_speed: 'speed',
    wind_bearing: 'number',
    visibility: 'distance',
    cloud_coverage: 'percent',
    uv_index: 'number',
    precipitation: 'precipitation',
    precipitation_probability: 'percent',
    rain_rate: 'rate',
    snow_rate: 'rate',
    air_quality: 'number',
    normal_high: 'temperature',
    normal_low: 'temperature',
    pressure_tendency: 'text',
    summary: 'text',
    observed: 'text',
};

/** The attribute of a weather entity that names the unit of a quantity @type {Partial<Record<Quantity, string>>} */
export const UNIT_ATTRIBUTES = {
    temperature: 'temperature_unit',
    speed: 'wind_speed_unit',
    pressure: 'pressure_unit',
    distance: 'visibility_unit',
    precipitation: 'precipitation_unit',
    rate: 'precipitation_rate_unit', // (no weather entity has one; a place does)
};

/**
 * Translation keys that name a reading, for every integration.
 * Several sensors of one source can be the same reading: the first in this list wins (a
 * wind chill counts as "feels like" only where nothing better is reported).
 * @type {Record<string, string>}
 */
const KEYS = {
    feels_like_temperature: 'apparent_temperature',
    feels_like: 'apparent_temperature',
    apparent_temperature: 'apparent_temperature',
    realfeel_temperature: 'apparent_temperature',
    humidex: 'apparent_temperature',
    wind_chill: 'apparent_temperature',
    air_temperature: 'temperature',
    dewpoint: 'dew_point',
    dew_point: 'dew_point',
    relative_humidity: 'humidity',
    barometric_pressure: 'pressure',
    pressure: 'pressure',
    relative_pressure: 'pressure',
    wind_gust: 'wind_gust_speed',
    wind_gust_speed: 'wind_gust_speed',
    gust_strength: 'wind_gust_speed',
    wind_speed: 'wind_speed',
    wind_bearing: 'wind_bearing',
    wind_direction: 'wind_bearing',
    visibility: 'visibility',
    visibility_distance: 'visibility',
    clouds: 'cloud_coverage',
    cloud_cover: 'cloud_coverage',
    uv_index: 'uv_index',
    uv: 'uv_index',
    pop: 'precipitation_probability',
    rain: 'rain_rate',
    snow: 'snow_rate',
    aqhi: 'air_quality',
    us_epa_air_quality_index: 'air_quality',
    normal_high: 'normal_high',
    normal_low: 'normal_low',
    tendency: 'pressure_tendency',
    pressure_tendency: 'pressure_tendency',
    text_summary: 'summary',
    timestamp: 'observed',
};
const KEY_ORDER = Object.keys(KEYS);

/** Device classes that name a reading, for a sensor without a translation key @type {Record<string, string>} */
const CLASSES = {
    temperature: 'temperature',
    humidity: 'humidity',
    atmospheric_pressure: 'pressure',
    pressure: 'pressure',
    wind_speed: 'wind_speed',
    wind_direction: 'wind_bearing',
    precipitation_intensity: 'rain_rate',
    aqi: 'air_quality',
};

/** Units that belong to a quantity, as the size of one of them in the quantity's base unit (temperatures apart) @type {Partial<Record<Quantity, Record<string, number>>>} */
const FACTORS = {
    speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, kn: 1852 / 3600, 'ft/s': 0.3048 },
    pressure: { Pa: 1, hPa: 100, mbar: 100, kPa: 1000, bar: 100000, cbar: 1000, mmHg: 133.322387415, inHg: 3386.389, psi: 6894.757293168 },
    distance: { m: 1, km: 1000, mi: 1609.344, ft: 0.3048, yd: 0.9144 },
    precipitation: { mm: 1, cm: 10, in: 25.4 },
    rate: { 'mm/h': 1, 'mm/d': 1 / 24, 'cm/h': 10, 'in/h': 25.4, 'in/d': 25.4 / 24 },
};

/**
 * The reading a sensor gives, or null.
 * @param {any} entry - the entity as the registry has it (`translation_key`)
 * @param {any} state - its state object (`device_class`, `unit_of_measurement`)
 * @returns {string | null}
 */
export function readingOf(entry, state) {
    const key = entry?.translation_key;
    // (a key that is not a reading is not one by its class either: a high, an indoor temperature)
    if (key) return Object.prototype.hasOwnProperty.call(KEYS, key) ? KEYS[key] : null;
    const cls = state?.attributes?.device_class;
    return typeof cls === 'string' && Object.prototype.hasOwnProperty.call(CLASSES, cls) ? CLASSES[cls] : null;
}

/** Where a sensor stands among those of one source that give the same reading: less is better @param {any} entry @returns {number} */
export const readingRank = (entry) => (entry?.translation_key ? KEY_ORDER.indexOf(entry.translation_key) : -1);

/**
 * A value in another unit of the same quantity, rounded so the arithmetic leaves no tail; the
 * value as it is when either unit is unknown or they are the same.
 * @param {number} value @param {string | null | undefined} from @param {string | null | undefined} to @param {Quantity} quantity
 * @returns {number}
 */
export function convertUnit(value, from, to, quantity) {
    if (!from || !to || from === to || !Number.isFinite(value)) return value;
    let out = value;
    if (quantity === 'temperature') {
        const celsius = from === '°F' ? (value - 32) / 1.8 : from === 'K' ? value - 273.15 : value;
        out = to === '°F' ? celsius * 1.8 + 32 : to === 'K' ? celsius + 273.15 : celsius;
    } else {
        const table = FACTORS[quantity];
        if (!table?.[from] || !table?.[to]) return value;
        out = (value * table[from]) / table[to];
    }
    return Number(out.toPrecision(7));
}

/**
 * A sensor's or an attribute's raw value as a reading: a number in the unit asked for, a text
 * as it is; null where there is none (unknown, unavailable, empty).
 * @param {any} raw @param {string} reading @param {string | null} [from] @param {string | null} [to]
 * @returns {number | string | null}
 */
export function readingValue(raw, reading, from = null, to = null) {
    if (raw === null || raw === undefined || raw === '' || raw === 'unknown' || raw === 'unavailable') return null;
    const quantity = PLACE_READINGS[reading];
    if (quantity === 'text') return String(raw);
    const n = Number(raw);
    // (a wind can come from "NW": some integrations give the bearing as a compass point)
    if (!Number.isFinite(n)) return reading === 'wind_bearing' ? String(raw) : null;
    return convertUnit(n, from, to, quantity);
}
