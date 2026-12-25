/**
 * ForecastLoader (src/core/services/ForecastLoader.js): the stand-in the core holds,
 * which loads the forecast service on first use.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ForecastLoader } from '../../src/core/services/ForecastLoader.js';

const H = 3_600_000;

test('before anything asks, nothing is loaded and reads say "nothing yet"', () => {
    const loader = new ForecastLoader();
    assert.equal(loader._service, null);
    assert.equal(loader.get('weather.home', 'hourly'), null);
    assert.equal(loader.isLoaded('weather.home'), false);
    const entity = { entity_id: 'weather.home', state: 'sunny', attributes: { temperature: 5 } };
    assert.deepEqual(loader.stateAt(entity, Date.now() + H), { entry: null, state: { entity_id: 'weather.home', state: 'unavailable', attributes: {} } });
});

test('a subscription made before the service is there starts when it arrives; one left meanwhile never starts', async () => {
    /** @type {any[]} */
    const sent = [];
    /** @type {Map<string, (m: any) => void>} */
    const feeds = new Map();
    const connection = { subscribeMessage: async (/** @type {any} */ cb, /** @type {any} */ msg) => { sent.push(msg.forecast_type); feeds.set(msg.forecast_type, cb); return () => {}; } };
    const loader = new ForecastLoader();
    loader.updateHass({ connection, states: {} });
    let calls = 0;
    const entity = { entity_id: 'weather.home', state: 'sunny', attributes: { supported_features: 3, temperature: 5 } };
    loader.follow('weather.home', () => calls++, 'auto', entity);
    const leave = loader.subscribe('weather.home', 'twice_daily', () => {});
    leave();
    await loader._load();
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(sent, ['hourly', 'daily']);
    const start = Math.floor(Date.now() / H) * H;
    feeds.get('hourly')({ forecast: [{ datetime: new Date(start).toISOString(), temperature: 7, condition: 'cloudy' }] });
    assert.equal(calls, 1);
    assert.equal(loader.get('weather.home', 'hourly').length, 1);
    assert.equal(loader.stateAt(entity, Date.now()).state.attributes.temperature, 7);
    // a later subscription goes straight to the service
    loader.subscribe('weather.home', 'hourly', () => calls++);
    feeds.get('hourly')({ forecast: [] });
    assert.equal(calls, 3);
});
