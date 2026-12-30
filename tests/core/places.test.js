/**
 * Places of LCARdS Config (src/core/places/): which sensor is which reading, what a place's
 * links hold, the weather merged from its sources (now, ahead, recorded), and the service.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readingOf, convertUnit, readingValue } from '../../src/core/places/readings.js';
import { readPlaces, resolvePlace, placesFromZones, placeId } from '../../src/core/places/place-record.js';
import { weatherNow, withThisHour, weatherAhead, weatherOfDay, weatherRecorded, recordedAt, forecastSources, readingSources, recordedSeries, forecastEntries, readingUnit } from '../../src/core/places/place-weather.js';
import { bearingDegrees } from '../../src/core/places/bearing.js';
import { PlacesService } from '../../src/core/places/PlacesService.js';
import { PlacesLoader } from '../../src/core/places/PlacesLoader.js';

const H = 3_600_000, NOW = Date.parse('2026-12-29T14:00:00Z');
const units = { temperature_unit: '°C', pressure_unit: 'hPa', wind_speed_unit: 'km/h', visibility_unit: 'km', precipitation_unit: 'mm' };
/** Two services for Toronto, as Environment Canada and OpenWeatherMap make them, and a garden station */
function house() {
    /** @type {Record<string, any>} */
    const states = {}, entities = {};
    const add = (/** @type {string} */ id, /** @type {any} */ state, /** @type {any} */ attributes, /** @type {any} */ entry = {}) => {
        states[id] = { entity_id: id, state: String(state), attributes, last_updated: new Date(NOW).toISOString() };
        entities[id] = { entity_id: id, labels: [], ...entry };
    };
    const ec = { device_id: 'ec', platform: 'environment_canada' }, owm = { device_id: 'owm', platform: 'openweathermap' };
    add('weather.island', 'sunny', { ...units, friendly_name: 'Toronto Island Forecast', temperature: 0.9, humidity: 56, pressure: 1013, wind_speed: 22, wind_bearing: 330, supported_features: 3 }, ec);
    add('sensor.ec_dew', -6.9, { unit_of_measurement: '°C', device_class: 'temperature' }, { ...ec, translation_key: 'dewpoint' });
    add('sensor.ec_pressure', 101.3, { unit_of_measurement: 'kPa', device_class: 'pressure' }, { ...ec, translation_key: 'pressure' });
    add('sensor.ec_chill', 'unknown', { unit_of_measurement: '°C', device_class: 'temperature' }, { ...ec, translation_key: 'wind_chill' });
    add('sensor.ec_humidex', 31, { unit_of_measurement: '°C', device_class: 'temperature' }, { ...ec, translation_key: 'humidex' });
    add('sensor.ec_high', 4, { unit_of_measurement: '°C', device_class: 'temperature' }, { ...ec, translation_key: 'high_temp' });
    add('sensor.ec_normal', 1, { unit_of_measurement: '°C', device_class: 'temperature' }, { ...ec, translation_key: 'normal_high' });
    add('sensor.ec_temperature', 0.9, { unit_of_measurement: '°C', device_class: 'temperature' }, ec);
    add('weather.toronto', 'cloudy', { ...units, friendly_name: 'Toronto', temperature: 0.8, apparent_temperature: -4.5, dew_point: -4.8, wind_gust_speed: 37, wind_speed: 22.2, wind_bearing: 100, supported_features: 3 }, owm);
    add('sensor.owm_feels', -4.52, { unit_of_measurement: '°C' }, { ...owm, translation_key: 'feels_like_temperature' });
    add('sensor.owm_clouds', 0, { unit_of_measurement: '%' }, { ...owm, translation_key: 'clouds' });
    add('sensor.garden_temperature', 34.7, { unit_of_measurement: '°F', device_class: 'temperature' }, { device_id: 'garden', platform: 'ecowitt', area_id: 'backyard' });
    add('light.garden', 'on', {}, { device_id: 'lamp', area_id: 'backyard' });
    add('zone.islands', 0, { friendly_name: 'Toronto Islands', latitude: 43.62, longitude: -79.38, radius: 2355 }, { labels: ['toronto'] });
    add('zone.home', 0, { friendly_name: 'Home', latitude: 43.7, longitude: -79.4, radius: 100 });
    return { states, entities, devices: { ec: { id: 'ec', name: 'Toronto Island' }, owm: { id: 'owm', name: 'Toronto' }, garden: { id: 'garden', name: 'Garden station' }, lamp: { id: 'lamp', name: 'Lamp' } }, areas: { backyard: { area_id: 'backyard', name: 'Backyard', labels: [] } }, config: { unit_system: { temperature: '°C', length: 'km', pressure: 'hPa', wind_speed: 'km/h', accumulated_precipitation: 'mm' } } };
}
const place = (/** @type {any} */ more = {}) => readPlaces({ places: [{ name: 'Toronto', entities: ['weather.island', 'weather.toronto'], ...more }] })[0];
const names = (/** @type {any} */ r) => r.sources.map((/** @type {any} */ s) => s.id);

test('a sensor is a reading by its translation key, and by its device class only without one', () => {
    const temperature = { attributes: { device_class: 'temperature' } };
    assert.equal(readingOf({ translation_key: 'dewpoint' }, temperature), 'dew_point');
    assert.equal(readingOf({ translation_key: 'high_temp' }, temperature), null);
    assert.equal(readingOf({}, temperature), 'temperature');
    assert.equal(readingOf({ translation_key: 'toString' }, temperature), null);
    assert.equal(readingOf({}, { attributes: { device_class: 'battery' } }), null);
    assert.equal(readingOf({}, undefined), null);
});

test('values: units are converted, "unknown" is no value, a bearing can be a compass point', () => {
    assert.equal(convertUnit(99.5, 'kPa', 'hPa', 'pressure'), 995);
    assert.equal(convertUnit(50, '°F', '°C', 'temperature'), 10);
    assert.equal(convertUnit(10, 'm/s', 'km/h', 'speed'), 36);
    assert.equal(convertUnit(5, 'furlong', 'km', 'distance'), 5);
    assert.equal(readingValue('unknown', 'temperature'), null);
    assert.equal(readingValue('', 'humidity'), null);
    assert.equal(readingValue('0', 'cloud_coverage'), 0);
    assert.equal(readingValue('NW', 'wind_bearing'), 'NW');
    assert.equal(readingValue('Falling', 'pressure_tendency'), 'Falling');
});

test('the stored list is checked: unusable rows go, ids are unique, coordinates are in range', () => {
    const list = readPlaces({ places: [null, { name: ' ' }, { id: 'a', name: 'A' }, { id: 'a', name: 'Île A' }, { name: 'B', position: { latitude: 99, longitude: 0 }, zones: ['zone.b', 'sun.sun'], entities: ['not an id'] }] });
    assert.deepEqual(list.map((p) => p.id), ['a', 'ile_a', 'b']);
    assert.equal(list[2].position, null);
    assert.deepEqual([list[2].zones, list[2].entities], [['zone.b'], []]);
    assert.deepEqual(readPlaces(null), []);
    assert.equal(placeId('Toronto', new Set(['toronto'])), 'toronto_2');
});

test('a weather entity brings its device along; each sensor is the reading it is, or none', () => {
    const r = resolvePlace(place(), house());
    assert.deepEqual(names(r), ['ec', 'owm']);
    const [ec, owm] = r.sources;
    assert.deepEqual([ec.name, ec.integration, ec.weather], ['Toronto Island', 'environment_canada', 'weather.island']);
    assert.deepEqual(ec.readings, { dew_point: 'sensor.ec_dew', pressure: 'sensor.ec_pressure', apparent_temperature: 'sensor.ec_humidex', normal_high: 'sensor.ec_normal', temperature: 'sensor.ec_temperature' });
    assert.deepEqual([ec.fallbacks, ec.others], [{ apparent_temperature: ['sensor.ec_chill'] }, ['sensor.ec_high']]);
    assert.equal(owm.readings.cloud_coverage, 'sensor.owm_clouds');
});

test('areas and labels are followed: sensors join, lights do not, a labelled zone is one of its zones', () => {
    const hass = house(), p = place({ areas: ['backyard'], labels: ['toronto'], exclude: ['sensor.ec_dew'] });
    const r = resolvePlace(p, hass);
    // your own station goes before the providers, unless an order says otherwise
    assert.deepEqual(names(r), ['garden', 'ec', 'owm']);
    assert.deepEqual(r.zones, ['zone.islands']);
    assert.ok(!r.entities.includes('light.garden') && !r.entities.includes('sensor.ec_dew'));
    assert.deepEqual([r.position?.latitude, r.position?.entity], [43.62, 'zone.islands']);
    hass.entities['sensor.rain'] = { entity_id: 'sensor.rain', area_id: 'backyard', labels: [] };
    assert.ok(resolvePlace(p, hass).missing.includes('sensor.rain'));
    assert.deepEqual(names(resolvePlace({ ...p, order: ['owm'] }, hass)), ['owm', 'garden', 'sensor.rain', 'ec']);
    assert.deepEqual(resolvePlace({ ...p, position: { latitude: 1, longitude: 2 } }, hass).position, { latitude: 1, longitude: 2, entity: null });
});

test('now: the first source that has a value gives it, gaps are filled, units are one', () => {
    const hass = house();
    const w = weatherNow(resolvePlace(place({ areas: ['backyard'] }), hass), hass);
    const a = w.state.attributes;
    assert.equal(w.kind, 'now');
    assert.equal(w.state.state, 'sunny');
    assert.deepEqual([a.temperature, w.from.temperature], [1.5, 'garden']); // 34.7 °F
    assert.deepEqual([a.dew_point, w.from.dew_point], [-6.9, 'ec']);
    assert.deepEqual([a.wind_gust_speed, a.cloud_coverage, w.from.cloud_coverage], [37, 0, 'owm']);
    assert.equal(a.uv_index, undefined);
    // who says so, for a status line: the temperature's source; the station that observed it, where one is named
    assert.deepEqual([a.source, a.station], ['Garden station', undefined]);
    hass.states['sensor.ec_observed'] = { entity_id: 'sensor.ec_observed', state: '2026-12-29T15:00:00+00:00', attributes: { station: 'Toronto City Centre' }, last_updated: '' };
    hass.entities['sensor.ec_observed'] = { entity_id: 'sensor.ec_observed', labels: [], device_id: 'ec', platform: 'environment_canada', translation_key: 'timestamp' };
    const seen = weatherNow(resolvePlace(place(), hass), hass).state.attributes;
    assert.deepEqual([seen.source, seen.station], ['Toronto Island', 'Toronto City Centre']);
    // one reading can have its own first source, and the wind's direction goes with its speed
    const own = weatherNow(resolvePlace(place({ readings: { wind_speed: 'owm', temperature: 'owm' } }), hass), hass);
    assert.deepEqual([own.state.attributes.wind_speed, own.state.attributes.wind_bearing, own.state.attributes.temperature, own.state.attributes.humidity], [22.2, 100, 0.8, 56]);
    // the humidex has no value in winter: the wind chill is what it feels like
    hass.states['sensor.ec_humidex'].state = 'unknown';
    hass.states['sensor.ec_chill'].state = '-9';
    assert.equal(weatherNow(resolvePlace(place({ entities: ['weather.island'] }), hass), hass).state.attributes.apparent_temperature, -9);
    // the weather entity is down: its sensors still answer, in the place's unit
    hass.states['weather.island'].state = 'unavailable';
    const down = weatherNow(resolvePlace(place({ entities: ['weather.island'] }), hass), hass);
    assert.deepEqual([down.state.state, down.state.attributes.pressure], ['unknown', 1013]);
    assert.equal(weatherNow(resolvePlace(place({ entities: [] }), hass), hass).kind, 'none');
});

test('now: the chance and amount of precipitation are the forecast\'s for this hour, since no station reports them', () => {
    const hass = house(), r = resolvePlace(place(), hass);
    const at = (/** @type {number} */ h) => new Date(NOW + h * H).toISOString();
    const now = (/** @type {Record<string, any[]>} */ lists, resolved = r) => withThisHour(weatherNow(resolved, hass), resolved, hass, NOW, (e, t) => lists[`${e}|${t}`] ?? null);
    const seen = now({ 'weather.toronto|hourly': [{ datetime: at(-0.5), precipitation_probability: 40, precipitation: 1.2, temperature: 9 }] });
    assert.deepEqual([seen.kind, seen.state.attributes.precipitation_probability, seen.from.precipitation_probability, seen.state.attributes.precipitation, seen.state.attributes.temperature], ['now', 40, 'owm', 1.2, 0.9]);
    // a list that starts with the next hour gives that one; a day has a chance, and its total is not what falls now
    assert.equal(now({ 'weather.island|hourly': [{ datetime: at(0.5), precipitation_probability: 0 }] }).state.attributes.precipitation_probability, 0);
    const day = now({ 'weather.island|daily': [{ datetime: at(3), precipitation_probability: 70, precipitation: 12 }] }).state.attributes;
    assert.deepEqual([day.precipitation_probability, day.precipitation], [70, undefined]);
    // nothing now: a forecast does not make it something
    assert.equal(now({}, resolvePlace(place({ entities: [] }), hass)).kind, 'none');
});

test('ahead: an hour of the second source comes before the first one\'s whole day', () => {
    const hass = house(), r = resolvePlace(place(), hass);
    const at = (/** @type {number} */ h) => new Date(NOW + h * H).toISOString();
    /** @type {Record<string, any[]>} */
    const lists = {
        'weather.island|hourly': [{ datetime: at(1), temperature: 2, condition: 'rainy' }],
        'weather.island|daily': [{ datetime: at(3), temperature: 9, templow: -3, condition: 'sunny' }, { datetime: at(27), temperature: 8, templow: -2, condition: 'fog' }],
        'weather.toronto|hourly': [{ datetime: at(1), temperature: 5, dew_point: 0 }, { datetime: at(2), temperature: 6, condition: 'cloudy' }],
    };
    const ahead = (/** @type {number} */ h) => weatherAhead(r, hass, NOW + h * H, (e, t) => lists[`${e}|${t}`] ?? null);
    assert.deepEqual([ahead(1).state.attributes.temperature, ahead(1).state.attributes.dew_point, ahead(1).state.state], [2, 0, 'rainy']);
    assert.deepEqual([ahead(2).state.attributes.temperature, ahead(2).from.temperature, ahead(2).state.attributes.templow], [6, 'owm', undefined]);
    assert.deepEqual([ahead(27).state.attributes.temperature, ahead(27).state.attributes.templow, ahead(27).state.state], [8, -2, 'fog']);
    // a forecast's own source, apart from the reading's; and which sources forecast what
    const own = resolvePlace(place({ readings: { temperature: 'ec' }, forecasts: { temperature: 'owm' } }), hass);
    assert.equal(weatherAhead(own, hass, NOW + H, (e, t) => lists[`${e}|${t}`] ?? null).state.attributes.temperature, 5);
    assert.deepEqual(forecastSources(r, (e, t) => lists[`${e}|${t}`] ?? null), { temperature: ['ec', 'owm'], dew_point: ['owm'] });
    // a reading of now is never shown as a forecast
    assert.equal(ahead(1).state.attributes.humidity, undefined);
    assert.deepEqual([ahead(200).kind, ahead(200).state.state], ['none', 'unavailable']);
});

test('a day: each reading from the first source whose daily forecast has it for that day, whatever the hourly ones say', () => {
    const hass = house(), r = resolvePlace(place(), hass), noon = (/** @type {number} */ d) => { const t = new Date(NOW); t.setDate(t.getDate() + d); t.setHours(12, 0, 0, 0); return t.toISOString(); };
    /** @type {Record<string, any[]>} */
    const lists = {
        'weather.island|daily': [{ datetime: noon(0), templow: -3, condition: 'snowy' }, { datetime: noon(1), temperature: 4, templow: -1, condition: 'sunny' }],
        'weather.toronto|daily': [{ datetime: noon(0), temperature: 3, templow: -4, wind_gust_speed: 40 }, { datetime: noon(1), temperature: 6, templow: 0, wind_gust_speed: 20 }],
        'weather.toronto|hourly': [{ datetime: new Date(NOW).toISOString(), temperature: 1, humidity: 90 }],
    };
    const day = (/** @type {number} */ d) => weatherOfDay(r, hass, d, (e, t) => lists[`${e}|${t}`] ?? null, NOW);
    assert.deepEqual([day(1).state.state, day(1).state.attributes.temperature, day(1).state.attributes.templow, day(1).state.attributes.wind_gust_speed], ['sunny', 4, -1, 20]);
    // (this evening the first source has no high any more: the other's; an hour's humidity is not the day's)
    assert.deepEqual([day(0).state.state, day(0).state.attributes.temperature, day(0).state.attributes.humidity], ['snowy', 3, undefined]);
    assert.equal(day(5).kind, 'none');
});

test('back: the last value recorded at or before the time; a gap in one source is filled by the next', () => {
    const rows = [{ t: 1, s: 'a' }, { t: 5, s: 'b' }, { t: 9, s: 'c' }];
    assert.deepEqual([0, 1, 4, 5, 8, 20].map((t) => recordedAt(rows, t)?.s), [undefined, 'a', 'a', 'b', 'b', 'c']);
    const hass = house(), r = resolvePlace(place(), hass), t = NOW - 5 * H;
    /** @type {Record<string, any[]>} */
    const record = {
        'sensor.ec_temperature': [{ t: t - H, s: '3' }, { t: t - 1, s: 'unavailable' }],
        'sensor.ec_pressure': [{ t: t - H, s: '99' }],
        'weather.toronto': [{ t: t - H, s: 'fog', a: { ...units, temperature_unit: '°F', temperature: 41 } }],
    };
    const w = weatherRecorded(r, hass, t, (e) => record[e] ?? null);
    assert.deepEqual([w.kind, w.state.state, w.state.attributes.temperature, w.from.temperature, w.state.attributes.pressure], ['record', 'fog', 5, 'owm', 990]);
    assert.equal(weatherRecorded(r, hass, t - 9 * H, (e) => record[e] ?? null).kind, 'none');
});

test('a chart: a reading\'s record is one line across its sources, as the weather at each time', () => {
    const hass = house(), r = resolvePlace(place(), hass), at = (/** @type {number} */ h) => NOW + h * H;
    /** @type {Record<string, any[]>} */
    const record = {
        'sensor.ec_temperature': [{ t: at(-6), s: '1' }, { t: at(-4), s: 'unavailable' }, { t: at(-2), s: '3' }],
        'weather.island': [{ t: at(-6), s: 'sunny', a: { temperature: 9, temperature_unit: '°C', wind_bearing: 'NW' } }, { t: at(-4), s: 'unavailable', a: {} }, { t: at(-2), s: 'fog', a: { temperature: 9, wind_bearing: 'W' } }],
        'weather.toronto': [{ t: at(-5), s: 'cloudy', a: { temperature: 41, temperature_unit: '°F', wind_bearing: 90 } }],
    };
    const rows = (/** @type {string} */ id) => record[id] ?? null;
    const temperature = recordedSeries(r, hass, 'temperature', rows);
    assert.deepEqual(temperature, [{ t: at(-6), v: 1 }, { t: at(-4), v: 5 }, { t: at(-2), v: 3 }]);
    for (const p of temperature) assert.equal(weatherRecorded(r, hass, p.t, rows).state.attributes.temperature, p.v);
    assert.deepEqual(recordedSeries(r, hass, 'condition', rows).map((p) => p.v), ['sunny', 'cloudy', 'fog']);
    // a compass point is drawn as its bearing
    assert.deepEqual(recordedSeries(r, hass, 'wind_bearing', rows).map((p) => p.v), [315, 90, 270]);
    assert.deepEqual(recordedSeries(r, hass, 'temperature', () => null), []);
    assert.deepEqual(['temperature', 'humidity', 'wind_bearing', 'templow', 'summary'].map((x) => readingUnit(r, hass, x)), ['°C', '%', '°', '°C', null]);
});

test('a chart: a forecast is the first source\'s, carried on by the next one where it ends', () => {
    const hass = house(), entry = (/** @type {number} */ h, /** @type {any} */ e) => ({ datetime: new Date(NOW + h * H).toISOString(), ...e });
    hass.states['weather.toronto'].attributes.temperature_unit = '°F';
    /** @type {Record<string, any[]>} */
    const lists = { 'weather.island|hourly': [entry(1, { temperature: 2 }), entry(0, { temperature: 1 })], 'weather.toronto|hourly': [entry(0, { temperature: 50, humidity: 70 }), entry(2, { temperature: 41, templow: 32 })] };
    const get = (/** @type {string} */ e, /** @type {string} */ t) => lists[`${e}|${t}`] ?? null;
    const of = (/** @type {any} */ p, /** @type {string} */ reading) => forecastEntries(resolvePlace(p, hass), hass, reading, 'hourly', get).map((e) => e[reading]);
    assert.deepEqual(of(place(), 'temperature'), [1, 2, 5]);
    assert.deepEqual([of(place(), 'humidity'), of(place(), 'templow'), of(place(), 'pressure')], [[70], [0], []]);
    assert.deepEqual(of(place({ forecasts: { temperature: 'owm' } }), 'temperature'), [10, 5]);
    assert.deepEqual(forecastEntries(resolvePlace(place(), hass), hass, 'temperature', 'daily', get), []);
    // in the evening today's entry has a low and no high: it is there still (its cell was blank, 2026-12-29)
    const evening = () => [{ datetime: '2026-12-29T20:30:00Z', temperature: null, templow: -3, condition: 'clear-night' }, { datetime: '2026-12-30T20:30:00Z', temperature: 3, templow: -3 }];
    assert.deepEqual(forecastEntries(resolvePlace(place(), hass), hass, 'temperature', 'daily', evening).map((e) => e.datetime.slice(8, 10)), ['29', '30']);
    // one source alone, to compare them; which sources have a reading at all, now or ahead
    const both = resolvePlace(place(), hass), [first, second] = both.sources.map((s) => s.id);
    const alone = (/** @type {string} */ id) => forecastEntries(both, hass, 'temperature', 'hourly', get, id).map((e) => e.source);
    assert.deepEqual([new Set(alone(first)).size, new Set(alone(second)).size], [1, 1]);
    assert.notEqual(alone(first)[0], alone(second)[0]);
    assert.deepEqual(readingSources(both, hass, 'temperature', get).map((s) => s.id), [first, second]);
    assert.deepEqual(readingSources(both, hass, 'dew_point', () => null).length, 2);
    assert.deepEqual(readingSources(both, hass, 'visibility', () => null), []);
});

test('a bearing is a number or a compass point', () => {
    assert.deepEqual([bearingDegrees(330), bearingDegrees('90'), bearingDegrees('nnw'), bearingDegrees('VRB'), bearingDegrees(null)], [330, 90, 337.5, null, null]);
});

test('places from zones: the weather entity of that name is suggested; a zone in a place is not offered again', () => {
    const hass = house(), zones = ['zone.islands', 'zone.home'], weather = ['weather.island', 'weather.toronto'];
    hass.states['weather.island'].attributes.friendly_name = 'Toronto Island Forecast';
    const made = placesFromZones(hass, zones, weather);
    assert.deepEqual(made.map((p) => [p.id, p.entities]), [['toronto_islands', ['weather.island']], ['home', []]]);
    assert.deepEqual(placesFromZones(hass, zones, weather, [made[0]]).map((p) => p.id), ['home']);
});

/** The service on fakes: storage, forecasts, a connection */
function service(/** @type {any} */ stored) {
    /** @type {any} */
    const box = { stored, sent: [], changed: () => {}, ready: () => {}, forecast: () => {}, left: 0, allow: true };
    const integration = {
        onReady: async () => {}, readStorage: async () => box.stored,
        writeStorage: async (/** @type {any} */ u) => { if (box.allow) box.stored = u.places; return box.allow; },
        onStorageChanged: (/** @type {string} */ key, /** @type {any} */ cb) => { assert.equal(key, 'places'); box.changed = cb; return () => {}; },
    };
    const forecasts = { get: () => null, follow: (/** @type {string} */ _e, /** @type {any} */ cb) => { box.forecast = cb; return () => { box.left++; }; } };
    const hass = /** @type {any} */ (house());
    hass.connection = {
        addEventListener: (/** @type {string} */ _n, /** @type {any} */ cb) => { box.ready = cb; },
        sendMessagePromise: async (/** @type {any} */ m) => { box.sent.push(m); return { 'sensor.ec_temperature': [{ s: '-7', lu: (Date.now() - 20 * H) / 1000 }] }; },
    };
    const s = new PlacesService({ integration: () => integration, forecasts: () => forecasts });
    s.updateHass(hass);
    return { s, box, hass };
}
const settle = () => new Promise((r) => setTimeout(r, 5));
const set = (/** @type {any} */ hass, /** @type {string} */ id, /** @type {any} */ state) => ({ ...hass, states: { ...hass.states, [id]: { ...hass.states[id], state, last_updated: new Date().toISOString() } } });

test('the service: the list is read once, a change of the stored list arrives, saving needs an administrator', async () => {
    const { s, box } = service({ version: 1, places: [{ id: 'toronto', name: 'Toronto', entities: ['weather.island'] }] });
    let told = 0;
    s.onChange(() => told++);
    await Promise.all([s.load(), s.load()]);
    assert.deepEqual([s.places.length, told], [1, 1]);
    box.changed(); // nothing new in it
    await settle();
    assert.equal(told, 1);
    box.stored = { places: [...box.stored.places, { name: 'Ottawa' }] };
    box.changed();
    await settle();
    assert.deepEqual([s.places.map((p) => p.id), told], [['toronto', 'ottawa'], 2]);
    box.allow = false;
    assert.equal(await s.save([]), false);
    assert.equal(s.places.length, 2);
});

test('the service: a follower hears of its place only; an unchanged answer is the same object', async () => {
    const { s, box, hass } = service({ places: [{ id: 'toronto', name: 'Toronto', entities: ['weather.island'] }] });
    let calls = 0;
    const off = s.follow('toronto', () => calls++);
    await settle();
    const before = calls, first = s.weatherAt('toronto');
    s.updateHass(set(hass, 'light.garden', 'off'));
    assert.equal(calls, before);
    assert.equal(s.weatherAt('toronto'), first);
    s.updateHass(set(hass, 'sensor.ec_dew', '-1'));
    assert.equal(calls, before + 1);
    assert.equal(s.weatherAt('toronto')?.state.attributes.dew_point, -1);
    box.forecast();
    assert.equal(calls, before + 2);
    assert.equal(box.sent.length, 0); // no record asked for
    off();
    assert.equal(box.left, 1);
    // a display whose hass is newer for the place brings it; an older one is not taken
    const newer = set(s._hass, 'sensor.ec_dew', '-3');
    newer.states['sensor.ec_dew'].last_updated = new Date(Date.now() + H).toISOString();
    s.offer('toronto', newer);
    s.offer('toronto', hass);
    assert.equal(s._hass, newer);
    assert.equal(s.weatherAt('nowhere'), null);
    // two displays at two times each keep getting their own answer
    const now = s.weatherAt('toronto'), ahead = s.weatherAt('toronto', Date.now() + 5 * H);
    assert.deepEqual([s.weatherAt('toronto') === now, s.weatherAt('toronto', Date.now() + 5 * H) === ahead, now === ahead], [true, true, false]);
});

test('the service: the record is loaded once, grows with each state, and is loaded again after a lost connection', async () => {
    const { s, box, hass } = service({ places: [{ id: 'toronto', name: 'Toronto', entities: ['weather.island'] }] });
    let calls = 0;
    s.follow('toronto', () => calls++, { back: 24 });
    await settle();
    // the weather entity with its attributes, the sensors without; codes and highs are not asked for
    assert.equal(box.sent.length, 2);
    assert.deepEqual([box.sent[0].entity_ids, box.sent[0].no_attributes], [['weather.island'], false]);
    assert.ok(box.sent[1].no_attributes && !box.sent[1].entity_ids.includes('sensor.ec_high'));
    assert.deepEqual([s.weatherAt('toronto', Date.now() - 10 * H)?.state.attributes.temperature, calls > 0], [-7, true]);
    const off = s.follow('toronto', () => {}, { back: 24 });
    await settle();
    assert.equal(box.sent.length, 2);
    off();
    s.updateHass(set(hass, 'sensor.ec_temperature', '2'));
    assert.equal(s._records.get('sensor.ec_temperature')?.rows?.at(-1).s, '2');
    box.ready();
    await settle();
    assert.equal(box.sent.length, 4);
});

test('a place that moves shows the weather of the nearest place that stays, within its distance', async () => {
    const list = [
        { id: 'jay', name: 'Jay', position: { entity: 'person.jay' } },
        { id: 'toronto', name: 'Toronto', position: { latitude: 43.62, longitude: -79.38 }, entities: ['weather.island'] },
        { id: 'ottawa', name: 'Ottawa', position: { latitude: 45.42, longitude: -75.7 }, entities: ['weather.toronto'] },
        { id: 'empty', name: 'Empty', position: { latitude: 45.3, longitude: -75.8 } },
    ];
    const { s, hass } = service({ places: list });
    const at = (/** @type {any} */ from, /** @type {number} */ latitude, /** @type {number} */ longitude) => ({ ...from, states: { ...from.states, 'person.jay': { entity_id: 'person.jay', state: 'not_home', attributes: { latitude, longitude } } } });
    let calls = 0;
    s.follow('jay', () => calls++);
    await settle();
    assert.deepEqual([s.near('jay'), s.weatherAt('jay')?.kind], [null, 'none']);
    // (heard although the person had no position when the place was first followed)
    let next = at(hass, 45.31, -75.8);
    const before = calls;
    s.updateHass(next);
    assert.equal(calls, before + 1);
    const w = s.weatherAt('jay');
    assert.deepEqual([w?.near, w?.kind, w?.state.state], [{ id: 'ottawa', name: 'Ottawa', distance: 15 }, 'now', 'cloudy']);
    const a = w?.state.attributes;
    assert.deepEqual([w?.state.entity_id, a.friendly_name, a.nearest_place, a.nearest_distance, a.distance_unit], ['weather.place_jay', 'Jay', 'Ottawa', 15, 'km']);
    // on to the other one: its states are followed from then on
    next = at(hass, 43.7, -79.4);
    s.updateHass(next);
    assert.equal(s.weatherAt('jay')?.near?.id, 'toronto');
    const then = calls;
    s.updateHass(set(next, 'sensor.ec_dew', '-1'));
    assert.deepEqual([calls, s.weatherAt('jay')?.state.attributes.dew_point], [then + 1, -1]);
    s.updateHass(at(hass, 50, -90));
    assert.deepEqual([s.near('jay'), s.weatherAt('jay')?.kind], [null, 'none']);
    s.updateHass(next);
    s.replace([{ ...list[0], nearest_km: 0 }, ...list.slice(1)]);
    assert.equal(s.near('jay'), null);
    // weather of its own comes first, and a place that stays borrows none
    s.replace([{ ...list[0], entities: ['weather.toronto'] }, ...list.slice(1)]);
    assert.deepEqual([s.near('jay'), s.weatherAt('jay')?.state.state], [null, 'cloudy']);
    assert.equal(s.near('empty'), null);
});

test('the stand-in loads the service when asked, with the latest hass', async () => {
    const loader = new PlacesLoader();
    assert.equal(loader.service, null);
    const hass = /** @type {any} */ (house());
    loader.updateHass(hass);
    const s = await loader.load();
    assert.equal(s._hass, hass);
    assert.equal(await loader.load(), s);
});

test('the service: the next sunrise and sunset at the place, after the time asked for', async () => {
    const { s } = service({ places: [{ id: 'toronto', name: 'Toronto', position: { latitude: 43.62, longitude: -79.38 }, entities: ['weather.island'] }, { id: 'nowhere', name: 'Nowhere' }] });
    await s.load();
    // (the end of December in Toronto: up at 7:51, down at 16:49, five hours behind; to a few minutes)
    const near = (/** @type {number} */ t, /** @type {string} */ up, /** @type {string} */ down) => {
        const a = s.weatherAt('toronto', t, NOW).state.attributes;
        for (const [is, about] of [[a.next_rising, up], [a.next_setting, down]]) assert.ok(Math.abs(Date.parse(is) - Date.parse(about)) < 4 * 60_000, `${is} is not about ${about}`);
    };
    near(NOW, '2026-12-30T12:51:00Z', '2026-12-29T21:49:00Z');
    near(NOW + 10 * H, '2026-12-30T12:51:00Z', '2026-12-30T21:50:00Z');
    assert.equal(s.weatherAt('nowhere').state.attributes.next_rising, undefined);
});

test('the service: a place\'s own entities are what it names or a station brings, not a weather service\'s extras', async () => {
    const { s, hass } = service({ places: [{ id: 'toronto', name: 'Toronto', areas: ['backyard'], entities: ['weather.island', 'binary_sensor.dock'] }] });
    const add = (/** @type {string} */ id, /** @type {any} */ entry) => { hass.states[id] = { entity_id: id, state: '1', attributes: {} }; hass.entities[id] = { entity_id: id, labels: [], ...entry }; };
    add('sensor.ec_icon', { device_id: 'ec', platform: 'environment_canada', translation_key: 'icon_code' });
    add('sensor.garden_battery', { device_id: 'garden', platform: 'ecowitt', area_id: 'backyard' });
    add('binary_sensor.dock', {});
    s.updateHass({ ...hass });
    await s.load();
    assert.deepEqual(s.ownEntities('toronto').sort(), ['binary_sensor.dock', 'sensor.garden_battery']);
    assert.deepEqual(s.ownEntities('gone'), []);
    // (one that was given a tile on the Places page is named by the place)
    const { s: asked, hass: there } = service({ places: [{ id: 'toronto', name: 'Toronto', entities: ['weather.island', 'sensor.ec_icon'] }] });
    there.states['sensor.ec_icon'] = hass.states['sensor.ec_icon']; there.entities['sensor.ec_icon'] = hass.entities['sensor.ec_icon'];
    asked.updateHass({ ...there });
    await asked.load();
    assert.deepEqual(asked.ownEntities('toronto'), ['sensor.ec_icon']);
});

test('a draft is edited without storing, and hears states and forecasts as the service does', async () => {
    const { s, box, hass } = service({ places: [{ id: 'toronto', name: 'Toronto', entities: ['weather.island'] }] });
    await s.load();
    const draft = s.draft();
    draft.replace([...draft.places, { name: 'Ottawa' }]);
    await draft.load();
    assert.deepEqual([draft.places.length, s.places.length, box.stored.places.length], [2, 1, 1]);
    draft.updateHass(set(hass, 'sensor.ec_dew', '-1'));
    assert.equal(draft.weatherAt('toronto')?.state.attributes.dew_point, -1);
});
