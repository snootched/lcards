/**
 * `type: auto` on a chart's source (src/charts/chart-auto-type.js): the drawing is picked by
 * the kind of data; words are blocks (families/strips.js blocksOf).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoSeriesType, settleAutoTypes } from '../../src/charts/chart-auto-type.js';
import { normalizeChartSources } from '../../src/charts/chart-sources.js';
import { blocksOf } from '../../src/charts/echarts/families/strips.js';

const H = 3_600_000;
const state = (/** @type {any} */ s, attributes = {}) => ({ state: String(s), attributes });

test('the kind of data picks the drawing', () => {
    const type = (/** @type {any} */ s, a = {}) => autoSeriesType(state(s, a)).type;
    assert.equal(type(21.4, { unit_of_measurement: '°C', device_class: 'temperature', state_class: 'measurement' }), 'line');
    assert.equal(type(230, { unit_of_measurement: '°' }), 'arrows');
    assert.equal(type(230, { unit_of_measurement: '°', device_class: 'wind_direction', state_class: 'measurement_angle' }), 'arrows');
    assert.equal(type(4, { unit_of_measurement: 'UV index', state_class: 'measurement' }), 'blocks');
    assert.equal(type(52, { device_class: 'aqi' }), 'blocks');
    assert.equal(type(0.4, { unit_of_measurement: 'mm', device_class: 'precipitation', state_class: 'measurement' }), 'column');
    assert.equal(type(7), 'line', 'a number with nothing said about it');
    // a counter: what each hour added, not the total that only climbs
    assert.deepEqual(autoSeriesType(state(812, { unit_of_measurement: 'mm', device_class: 'precipitation', state_class: 'total_increasing' })), { type: 'column', group_by: { func: 'diff', duration: '1h' } });
    assert.deepEqual(autoSeriesType(state('open')), { type: 'blocks', words: true });
    // a sensor with no value just now is still a number
    assert.equal(type('unavailable', { unit_of_measurement: '°C' }), 'line');
    assert.equal(autoSeriesType(undefined).type, 'line');
});

test('sources: auto is settled before the data is asked for, everything else is untouched', () => {
    const states = /** @type {any} */ ({ 'binary_sensor.dock': state('on'), 'sensor.rain': state(3, { state_class: 'total_increasing', unit_of_measurement: 'mm' }) });
    const settle = (/** @type {any[]} */ sources) => settleAutoTypes(normalizeChartSources({ sources }), (id) => states[id]);
    const [dock, rain, grouped, line] = settle([
        { entity: 'binary_sensor.dock', type: 'auto' }, { entity: 'sensor.rain', type: 'auto' },
        { entity: 'sensor.rain', type: 'auto', group_by: { func: 'max', duration: '1d' } }, { entity: 'sensor.rain', type: 'line' }
    ]);
    assert.deepEqual([dock.type, dock.keepState], ['blocks', true]);
    assert.deepEqual([rain.type, rain.group_by.func], ['column', 'diff']);
    assert.equal(grouped.group_by.func, 'max', 'a group_by that is written stays');
    assert.equal(line.type, 'line');
    // an attribute is told by its name
    const names = ['temperature', 'wind_bearing', 'uv_index', 'precipitation'];
    assert.deepEqual(settle(names.map((attribute) => ({ entity: 'weather.home', attribute, type: 'auto' }))).map((s) => s.type), ['line', 'arrows', 'blocks', 'column']);
    const plain = normalizeChartSources({ sources: [{ entity: 'sensor.rain' }] });
    assert.equal(settleAutoTypes(plain, () => null), plain);
});

test('blocks of words: written as words, dark at rest, none while the state is not known', () => {
    const points = [[0, 'off'], [1, 'on'], [2, 'on'], [3, 'unavailable'], [4, 'not_home'], [5, 'not_home']].map(([t, v]) => ({ t: Number(t) * H, v }));
    assert.deepEqual(blocksOf(points, String).map((b) => [b.start / H, b.end / H, b.text, b.level]), [[0, 1, 'OFF', 0], [1, 3, 'ON', 0.7], [4, 5, 'NOT HOME', 0]]);
});
