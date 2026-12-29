/**
 * Chart sources for a forecast and for an entity from a console key
 * (src/charts/chart-sources.js, chart-series-fetcher.js).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeChartSources, resolveSourceKeys, sourceEntityKeys } from '../../src/charts/chart-sources.js';
import { ChartSeriesFetcher, windowPoints } from '../../src/charts/chart-series-fetcher.js';
import { migrateChartConfig } from '../../src/charts/chart-config-migration.js';

const H = 3_600_000;

test('a forecast source: its kind, the hourly forecast and temperature unless told otherwise', () => {
    const [a, b, c] = normalizeChartSources({ sources: [
        { entity: 'weather.home', forecast: {} },
        { entity: 'weather.home', forecast: { type: 'daily' }, attribute: 'templow' },
        { entity: 'weather.home', forecast: { type: 'weekly' } },
    ] });
    assert.deepEqual([a.kind, a.forecast, a.attribute], ['forecast', { type: 'hourly' }, 'temperature']);
    assert.deepEqual([b.kind, b.forecast, b.attribute], ['forecast', { type: 'daily' }, 'templow']);
    assert.deepEqual(c.forecast, { type: 'hourly' });
});

test('a source\'s entity from a console key: the key\'s entity, else its own, else none', () => {
    const config = { console: 'wx', sources: [{ entity_key: 'place.weather', entity: 'weather.home', forecast: {} }, { entity_key: 'place.weather' }, { entity: 'sensor.a' }] };
    assert.deepEqual(sourceEntityKeys(config), ['place.weather']);
    const at = (value) => resolveSourceKeys(config, () => value).sources.map((s) => s.entity);
    assert.deepEqual(at('weather.cottage'), ['weather.cottage', 'weather.cottage', 'sensor.a']);
    // no value: the source's own entity, or none
    assert.deepEqual(at(undefined), ['weather.home', 'sensor.a']);
    // a word that is not an entity id (a place with no weather): nothing to plot
    assert.deepEqual(at('none'), ['sensor.a']);
    assert.deepEqual(normalizeChartSources(resolveSourceKeys(config, () => 'none')).map((s) => s.entity), ['sensor.a']);
    // (a named source with no entity is not read as the name of a data source: it is left out, with no series)
    const named = { console: 'wx', chart_type: 'rangeBar', sources: [{ entity_key: 'place.weather', forecast: { type: 'daily' }, name: 'DAYS' }, { entity_key: 'place.weather', attribute: 'temperature', name: 'TEMPERATURE' }] };
    assert.deepEqual(normalizeChartSources(resolveSourceKeys(named, () => 'none')), []);
    assert.deepEqual(normalizeChartSources(resolveSourceKeys(named, () => undefined)), []);
    assert.deepEqual(normalizeChartSources(resolveSourceKeys(named, () => 'weather.cottage')).map((s) => [s.kind, s.entity]), [['forecast', 'weather.cottage'], ['history', 'weather.cottage']]);
    // the key never reaches a series, and a config without one is returned as it is
    assert.equal(JSON.stringify(resolveSourceKeys(config, () => 'weather.cottage')).includes('entity_key'), false);
    const plain = { sources: [{ entity: 'sensor.a' }] };
    assert.equal(resolveSourceKeys(plain, () => 'x.y'), plain);
    assert.deepEqual(sourceEntityKeys(plain), []);
});

test('a source that plots a place: from the list or the key, else its own entity; what it plots without an attribute', () => {
    const sources = [{ place_key: 'place', place: 'home', name: 'A' }, { place: 'gone', entity: 'weather.home' }, { place: 'gone' }, { place: 'home', entity: 'weather.home', forecast: { type: 'daily' }, statistics: { type: 'mean' } }];
    const config = { console: 'wx', sources }, has = (id) => ['home', 'toronto'].includes(id);
    assert.deepEqual(sourceEntityKeys(config), ['place']);
    const of = (value, extra = {}) => normalizeChartSources(resolveSourceKeys({ ...config, ...extra }, () => value, has)).map((s) => [s.kind, s.place ?? null, s.entity, s.attribute]);
    assert.deepEqual(of('toronto'), [['history', 'toronto', 'weather.place_toronto', 'temperature'], ['history', null, 'weather.home', undefined], ['forecast', 'home', 'weather.place_home', 'temperature']]);
    assert.deepEqual(of(undefined)[0], ['history', 'home', 'weather.place_home', 'temperature']);
    assert.equal(of('toronto', { chart_type: 'rangeBar' })[0][3], 'condition');
    // a place that is not in the list is no place
    assert.deepEqual(of('elsewhere').map((s) => s[2]), ['weather.home', 'weather.place_home']);
});

test('the fetcher: a place\'s record and forecast come from the places service', async () => {
    const now = Date.now(), asked = [], got = new Map();
    let changed = () => {}, left = 0;
    const places = {
        follow: (id, cb, { back }) => { asked.push([id, Math.round(back)]); changed = cb; return () => { left++; }; },
        recorded: (id, reading) => (reading === 'condition' ? [{ t: now - 3 * H, v: 'sunny' }] : [{ t: now - 30 * H, v: 1 }, { t: now - 2 * H, v: 4 }, { t: now - H, v: 'odd' }]),
        forecast: (id, reading, type) => [{ datetime: new Date(now + H).toISOString(), [reading]: 7, condition: type }],
    };
    const fetcher = new ChartSeriesFetcher({ getHass: () => ({}), getPlaces: () => places, onUpdate: (i, points) => got.set(i, points), throttleMs: 0 });
    fetcher.start([
        { kind: 'history', place: 'home', attribute: 'temperature' }, { kind: 'forecast', place: 'home', attribute: 'humidity', forecast: { type: 'hourly' } },
        { kind: 'history', place: 'home', attribute: 'condition', keepState: true }, { kind: 'forecast', place: 'home', forecast: { type: 'daily' }, entries: true },
    ], { graph_span: '48h', span: { offset: '24h' } });
    await new Promise((r) => setTimeout(r, 30));
    assert.deepEqual(asked, [['home', 24], ['home', 0], ['home', 24], ['home', 0]]);
    // the value the window begins with, the changes, and the last one carried to now
    assert.deepEqual(got.get(0).map((p) => p.v), [1, 4, 4]);
    assert.deepEqual([got.get(1).map((p) => p.v), got.get(2)[0].v, got.get(3)[0].v.startsWith('7')], [[7], 'sunny', true]);
    changed();
    fetcher.stop();
    assert.equal(left, 4);
});

test('forecast points are not carried: each entry is a value at its own time', () => {
    const now = Date.parse('2026-12-25T22:30:00Z');
    const span = { start: now - 0.5 * H, end: now + 47.5 * H };
    const raw = [{ t: span.start, v: 1 }, { t: span.start + H, v: 2 }, { t: span.end + H, v: 9 }];
    assert.deepEqual(windowPoints({ kind: 'forecast' }, raw, span, now), [{ t: span.start, v: 1 }, { t: span.start + H, v: 2 }]);
});

test('the fetcher: a forecast series reads the shared service, and another series can take its slot', async () => {
    // (the window starts at the hour that is running: so does the forecast, at any minute the test runs)
    const T0 = new Date().setMinutes(0, 0, 0);
    const lists = {
        'weather.home|hourly': [{ datetime: new Date(T0).toISOString(), temperature: 3 }, { datetime: new Date(T0 + H).toISOString(), temperature: 4 }, { datetime: new Date(T0 + 2 * H).toISOString() }],
        'weather.coast|hourly': [{ datetime: new Date(T0).toISOString(), temperature: 20 }],
    };
    /** @type {Map<string, Set<() => void>>} */
    const listeners = new Map();
    const service = {
        get: (id, type) => lists[`${id}|${type}`] ?? null,
        isLoaded: (id, type) => `${id}|${type}` in lists,
        subscribe: (id, type, cb) => { const k = `${id}|${type}`; (listeners.get(k) ?? listeners.set(k, new Set()).get(k)).add(cb); return () => listeners.get(k).delete(cb); },
    };
    /** @type {Record<number, any[]>} */
    const got = {};
    const fetcher = new ChartSeriesFetcher({ getHass: () => ({ config: {} }), getForecastService: () => service, onUpdate: (i, points) => { got[i] = points; }, throttleMs: 0 });
    const [series] = normalizeChartSources({ sources: [{ entity: 'weather.home', forecast: {} }] });
    fetcher.start([series], { graph_span: '48h', span: { start: 'hour' } });
    await new Promise((r) => setTimeout(r, 20));
    // the entry with no temperature is left out
    assert.deepEqual(got[0].map((p) => p.v), [3, 4]);
    assert.equal(listeners.get('weather.home|hourly').size, 1);
    // a new forecast arrives
    lists['weather.home|hourly'] = [{ datetime: new Date(T0).toISOString(), temperature: 5 }];
    for (const cb of listeners.get('weather.home|hourly')) cb();
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(got[0].map((p) => p.v), [5]);
    // another entity in the same slot
    fetcher.replaceSeries(0, { ...series, entity: 'weather.coast' });
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(got[0].map((p) => p.v), [20]);
    assert.equal(listeners.get('weather.home|hourly').size, 0, 'the old subscription was let go');
    fetcher.stop();
    assert.equal(listeners.get('weather.coast|hourly').size, 0);
});

test('a source with only a console key is a current source: the migration leaves it alone', () => {
    const config = { type: 'custom:lcards-chart', console: 'wx', sources: [{ entity_key: 'place.weather', forecast: { type: 'hourly' }, attribute: 'temperature', name: 'Temperature' }] };
    const out = migrateChartConfig(config);
    assert.equal(out.changed, false);
    assert.equal(out.config, config);
});

test('a source\'s attribute from a console key: the key\'s reading, else its own', () => {
    const config = { console: 'wx', sources: [{ entity: 'weather.home', attribute: 'temperature', attribute_key: 'reading' }, { place: 'home', attribute_key: 'reading' }] };
    assert.deepEqual(sourceEntityKeys(config), ['reading']);
    const at = (value) => normalizeChartSources(resolveSourceKeys(config, () => value, () => true)).map((s) => s.attribute);
    assert.deepEqual(at('wind_speed'), ['wind_speed', 'wind_speed']);
    assert.deepEqual(at(undefined), ['temperature', 'temperature']);
    assert.equal(JSON.stringify(resolveSourceKeys(config, () => 'humidity', () => true)).includes('attribute_key'), false);
});

test('forecast.record: the record up to now, then the forecast, in groups that run on past now', async () => {
    const now = Date.now(), asked = [], got = [];
    const places = {
        follow: (id, changed, options) => { asked.push(options.back); return () => {}; },
        recorded: () => [{ t: now - 2 * H, v: '3' }, { t: now - H, v: 'unknown' }, { t: now - H / 2, v: '5' }],
        forecast: () => [{ datetime: new Date(now - H / 4).toISOString(), temperature: 99 }, { datetime: new Date(now + H).toISOString(), temperature: 7 }, { datetime: new Date(now + 3 * H).toISOString(), temperature: 9 }],
    };
    const series = normalizeChartSources(resolveSourceKeys({ chart_type: 'heatmap', sources: [{ place: 'home', forecast: { record: true } }] }, () => null, () => true)).concat(normalizeChartSources({ sources: [{ entity: 'weather.home', forecast: { record: true } }] }));
    assert.deepEqual(series.map((s) => s.forecast), [{ type: 'hourly', record: true }, { type: 'hourly' }]);
    const fetcher = new ChartSeriesFetcher({ getHass: () => ({}), getPlaces: () => places, onUpdate: (i, points) => { got[i] = points; }, throttleMs: 0 });
    fetcher.start([series[0]], { graph_span: '8h', span: { offset: '+4h' } });
    await new Promise((r) => setTimeout(r, 30));
    fetcher.stop();
    // (the entry already past gives way to the record; the value now holds until the first hour ahead)
    assert.deepEqual(got[0].map((p) => p.v), [3, 5, 5, 7, 9]);
    assert.ok(asked[0] > 3.9 && asked[0] < 4.1, String(asked[0]));
    const span = { start: now - 4 * H, end: now + 4 * H };
    const grouped = windowPoints({ kind: 'forecast', group_by: { func: 'avg', duration: '1h' } }, got[0], span, now).filter((p) => p.v !== null);
    assert.equal(grouped[grouped.length - 1].v, 9);
    assert.ok(grouped[grouped.length - 1].t > now + H && grouped[grouped.length - 1].t <= now + 3 * H);
});
