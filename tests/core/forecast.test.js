/**
 * Weather forecasts: which entry covers a time (src/core/services/forecast-entries.js)
 * and one shared subscription per entity and kind (src/core/services/ForecastService.js).
 */
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { forecastTypes, entryAt, forecastAt, forecastState, isForecastType } from '../../src/core/services/forecast-entries.js';
import { ForecastService, RELEASE_DELAY } from '../../src/core/services/ForecastService.js';

const T0 = Date.parse('2026-12-25T22:00:00Z');
const H = 3_600_000;
const hourly = Array.from({ length: 48 }, (_, i) => ({ datetime: new Date(T0 + i * H).toISOString(), condition: i % 2 ? 'cloudy' : 'sunny', temperature: i, humidity: 50 + i, wind_speed: 10 }));
// daily entries are stamped at local noon
const daily = Array.from({ length: 6 }, (_, i) => ({ datetime: new Date(Date.parse('2026-12-25T17:00:00Z') + i * 24 * H).toISOString(), condition: 'rainy', temperature: 100 + i, templow: 90 + i }));

test('the kinds an entity offers, finest first', () => {
    assert.deepEqual(forecastTypes({ attributes: { supported_features: 3 } }), ['hourly', 'daily']);
    assert.deepEqual(forecastTypes({ attributes: { supported_features: 7 } }), ['hourly', 'twice_daily', 'daily']);
    assert.deepEqual(forecastTypes({ attributes: { supported_features: 1 } }), ['daily']);
    assert.deepEqual(forecastTypes({ attributes: {} }), []);
    assert.deepEqual(forecastTypes(undefined), []);
    assert.ok(isForecastType('hourly') && !isForecastType('auto') && !isForecastType('toString'));
});

test('an hourly entry covers from its time to the next one', () => {
    assert.equal(entryAt(hourly, 'hourly', T0).temperature, 0);
    assert.equal(entryAt(hourly, 'hourly', T0 + 59 * 60_000).temperature, 0);
    assert.equal(entryAt(hourly, 'hourly', T0 + H).temperature, 1);
    assert.equal(entryAt(hourly, 'hourly', T0 + 47.9 * H).temperature, 47);
    // before the first entry and past the last hour: none
    assert.equal(entryAt(hourly, 'hourly', T0 - 1), null);
    assert.equal(entryAt(hourly, 'hourly', T0 + 48 * H), null);
    // out of order, and entries without a time, do not matter
    assert.equal(entryAt([...hourly].reverse().concat([{ temperature: 999 }]), 'hourly', T0 + 5.5 * H).temperature, 5);
    assert.equal(entryAt([], 'hourly', T0), null);
    assert.equal(entryAt(null, 'hourly', T0), null);
    assert.equal(entryAt(hourly, 'hourly', NaN), null);
});

test('a daily entry is the nearest one within half a day', () => {
    const noon = Date.parse('2026-12-27T17:00:00Z');
    assert.equal(entryAt(daily, 'daily', noon).temperature, 102);
    assert.equal(entryAt(daily, 'daily', noon + 11 * H).temperature, 102);
    assert.equal(entryAt(daily, 'daily', noon + 13 * H).temperature, 103);
    assert.equal(entryAt(daily, 'daily', Date.parse('2027-01-02T17:00:00Z')), null);
});

test('auto: hourly where it reaches, then the day\'s entry; one kind on request', () => {
    const lists = { hourly, daily };
    assert.deepEqual([forecastAt(lists, T0 + 3 * H, 'auto', T0).type, forecastAt(lists, T0 + 3 * H, 'auto', T0).entry.temperature], ['hourly', 3]);
    const later = T0 + 72 * H;
    assert.deepEqual([forecastAt(lists, later, 'auto', T0).type, forecastAt(lists, later, 'auto', T0).entry.condition], ['daily', 'rainy']);
    assert.equal(forecastAt(lists, later, 'hourly', T0), null);
    assert.equal(forecastAt(lists, T0 + 3 * H, 'daily', T0).type, 'daily');
    // the past, far ahead, nothing loaded, an unknown kind
    assert.equal(forecastAt(lists, T0 + 400 * H, 'auto', T0), null);
    assert.equal(forecastAt({}, T0, 'auto', T0), null);
    assert.equal(forecastAt(lists, T0, 'weekly', T0), null);
    // the past has no forecast: this morning is not answered by today's entry
    assert.equal(forecastAt(lists, T0 - 3 * H, 'auto', T0), null);
    assert.equal(forecastAt(lists, T0 - 3 * H, 'daily', T0), null);
    // (the hour that is running started in the past)
    assert.equal(forecastAt(lists, T0 + 0.5 * H, 'auto', T0 + 0.9 * H).entry.temperature, 0);
});

test('the entity as it will be: the entry over the attributes, units and name kept, readings it lacks taken out', () => {
    const now = { entity_id: 'weather.home', state: 'sunny', attributes: { friendly_name: 'Home', temperature: 5, pressure: 1012, temperature_unit: '°C', pressure_unit: 'hPa', supported_features: 3 } };
    const then = forecastState(now, hourly[7]);
    assert.equal(then.state, 'cloudy');
    assert.equal(then.entity_id, 'weather.home');
    assert.deepEqual(then.attributes, { friendly_name: 'Home', temperature_unit: '°C', pressure_unit: 'hPa', supported_features: 3, temperature: 7, humidity: 57, wind_speed: 10, forecast_time: hourly[7].datetime });
    assert.equal('pressure' in then.attributes, false, 'the reading now is not shown as the forecast');
    // no entry: nothing to read
    const none = forecastState(now, null);
    assert.equal(none.state, 'unavailable');
    assert.deepEqual(none.attributes, { friendly_name: 'Home', temperature_unit: '°C', pressure_unit: 'hPa', supported_features: 3 });
    assert.equal(now.attributes.temperature, 5, 'the entity itself is untouched');
    assert.equal(forecastState(undefined, hourly[0]), undefined);
});

/** A service on a scripted connection */
function make({ fail = [] } = {}) {
    /** @type {any[]} */
    const sent = [];
    /** @type {Map<string, (m: any) => void>} */
    const feeds = new Map();
    let closed = 0;
    const connection = {
        subscribeMessage: async (/** @type {(m: any) => void} */ onMessage, /** @type {any} */ msg) => {
            sent.push(msg);
            if (fail.includes(msg.forecast_type)) throw new Error('not supported');
            feeds.set(`${msg.entity_id}|${msg.forecast_type}`, onMessage);
            return () => { closed++; feeds.delete(`${msg.entity_id}|${msg.forecast_type}`); };
        },
    };
    const service = new ForecastService({ connection: () => connection });
    service.updateHass({ connection, states: { 'weather.home': { attributes: { supported_features: 3 } } } });
    const settle = () => new Promise((r) => setImmediate(r));
    return { service, sent, feeds, settle, closed: () => closed };
}

test('one subscription per entity and kind, shared; the list arrives and subscribers hear it', async () => {
    const { service, sent, feeds, settle } = make();
    let a = 0, b = 0;
    service.subscribe('weather.home', 'hourly', () => a++);
    service.subscribe('weather.home', 'hourly', () => b++);
    await settle();
    assert.deepEqual(sent, [{ type: 'weather/subscribe_forecast', forecast_type: 'hourly', entity_id: 'weather.home' }]);
    assert.equal(service.get('weather.home', 'hourly'), null);
    assert.equal(service.isLoaded('weather.home', 'hourly'), false);
    feeds.get('weather.home|hourly')({ type: 'hourly', forecast: hourly });
    assert.deepEqual([a, b], [1, 1]);
    assert.equal(service.get('weather.home', 'hourly').length, 48);
    assert.equal(service.at('weather.home', T0 + 2 * H, 'auto', T0).entry.temperature, 2);
    assert.equal(service.isLoaded('weather.home', 'hourly'), true);
    // an entity that stops giving a forecast sends null
    feeds.get('weather.home|hourly')({ type: 'hourly', forecast: null });
    assert.equal(service.get('weather.home', 'hourly'), null);
    assert.equal(service.at('weather.home', T0 + 2 * H, 'auto', T0), null);
    // not a weather entity, not a kind: nothing is asked
    service.subscribe('sensor.temp', 'hourly', () => {});
    service.subscribe('weather.home', 'auto', () => {});
    await settle();
    assert.equal(sent.length, 1);
});

test('follow: every kind the entity offers, and auto reads across them', async () => {
    const { service, sent, feeds, settle } = make();
    let calls = 0;
    const off = service.follow('weather.home', () => calls++);
    await settle();
    assert.deepEqual(sent.map((m) => m.forecast_type), ['hourly', 'daily']);
    assert.equal(service.isLoaded('weather.home'), false);
    feeds.get('weather.home|hourly')({ forecast: hourly });
    feeds.get('weather.home|daily')({ forecast: daily });
    assert.equal(calls, 2);
    assert.equal(service.isLoaded('weather.home'), true);
    assert.equal(service.at('weather.home', T0 + 72 * H, 'auto', T0).type, 'daily');
    off();
});

test('a kind the entity refuses counts as answered, with no forecast', async () => {
    const { service, settle } = make({ fail: ['daily'] });
    let calls = 0;
    service.subscribe('weather.home', 'daily', () => calls++);
    await settle();
    assert.equal(calls, 1);
    assert.equal(service.isLoaded('weather.home', 'daily'), true);
    assert.equal(service.get('weather.home', 'daily'), null);
});

test('the subscription closes a little after the last subscriber leaves, and not when one comes back', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, sent, feeds, closed } = make();
        const off = service.subscribe('weather.home', 'hourly', () => {});
        await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
        feeds.get('weather.home|hourly')({ forecast: hourly });
        off();
        mock.timers.tick(RELEASE_DELAY - 1);
        // back in time: the same subscription and its list
        const again = service.subscribe('weather.home', 'hourly', () => {});
        mock.timers.tick(RELEASE_DELAY * 2);
        assert.equal(closed(), 0);
        assert.equal(sent.length, 1);
        assert.equal(service.get('weather.home', 'hourly').length, 48);
        again();
        mock.timers.tick(RELEASE_DELAY);
        assert.equal(closed(), 1);
        assert.equal(service.get('weather.home', 'hourly'), null);
    } finally {
        mock.timers.reset();
    }
});

test('stateAt: the entity as the forecast has it at a time, from the lists held', async () => {
    const { service, feeds, settle } = make();
    service.follow('weather.home', () => {});
    await settle();
    feeds.get('weather.home|hourly')({ forecast: hourly.map((e, i) => ({ ...e, datetime: new Date(Math.floor(Date.now() / H) * H + i * H).toISOString() })) });
    const now = { entity_id: 'weather.home', state: 'sunny', attributes: { temperature: 5, temperature_unit: '°C' } };
    const then = service.stateAt(now, Date.now() + 3 * H);
    assert.equal(then.state.attributes.temperature, 3);
    assert.equal(then.entry.temperature, 3);
    const none = service.stateAt(now, Date.now() + 500 * H);
    assert.deepEqual([none.entry, none.state.state], [null, 'unavailable']);
});

test('a subscription made again with the same callback stays when the old one is left', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const service = new ForecastService({ connection: () => ({ subscribeMessage: async () => () => {} }) });
    const callback = () => {};
    const old = service.subscribe('weather.home', 'hourly', callback);
    const off = service.subscribe('weather.home', 'hourly', callback);
    old();
    mock.timers.tick(RELEASE_DELAY + 1);
    assert.equal(service._records.size, 1);
    off();
    mock.timers.tick(RELEASE_DELAY + 1);
    assert.equal(service._records.size, 0);
    mock.timers.reset();
});
