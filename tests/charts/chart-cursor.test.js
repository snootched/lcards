/**
 * A chart's cursor (`cursor.offset`, src/charts/chart-options-builder.js): a line at a time
 * of its own on a series of its own, moved by merging that series alone.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cursorTime, cursorSeries, cursorUpdate, CURSOR_SERIES_ID } from '../../src/charts/chart-options-builder.js';
import { getSchemaEntries, BUILTIN_OPTIONS } from '../../scripts/lib/card-schemas.js';
import { buildRegistries } from '../../scripts/lib/registries.js';
import { createConfigValidator } from '../../scripts/lib/config-validator.js';

const NOW = Date.parse('2026-12-26T15:00:00Z');
// (Home Assistant's own zone is asked for, as a user sets it: not this machine's)
const zone = (time_zone) => ({ config: { time_zone }, locale: { time_zone: 'server' } });
const hass = zone('UTC');
const color = (value, fallback) => value ?? fallback;

test('the cursor stands offset hours from now; none without the key', () => {
    assert.equal(cursorTime({ config: { chart_type: 'line' }, hass, now: NOW }), null);
    assert.equal(cursorTime({ config: { chart_type: 'line', cursor: {} }, hass, now: NOW }), NOW, 'no offset is now');
    assert.equal(cursorTime({ config: { chart_type: 'line', cursor: { offset: 6 } }, hass, now: NOW }), NOW + 6 * 3_600_000);
    assert.equal(cursorTime({ config: { chart_type: 'line', cursor: { offset: -24 } }, hass, now: NOW }), NOW - 24 * 3_600_000);
    assert.equal(cursorTime({ config: { chart_type: 'line', cursor: { offset: 'soon' } }, hass, now: NOW }), NOW, 'a value that is no number is now');
    // the axis is on Home Assistant's wall clock: the cursor is put on it the same way
    const toronto = cursorTime({ config: { chart_type: 'line', cursor: { offset: 0 } }, hass: zone('America/Toronto'), now: NOW });
    assert.equal(toronto, NOW - 5 * 3_600_000);
});

test('a series of its own: one vertical line, no data, no legend entry, nothing to hover', () => {
    const s = cursorSeries({ config: { chart_type: 'line', cursor: { offset: 2, color: 'red' } }, hass, color, now: NOW });
    assert.equal(s.id, CURSOR_SERIES_ID);
    assert.deepEqual([s.type, s.data, s.silent, s.animation], ['line', [], true, false]);
    assert.deepEqual(s.markLine.data, [{ xAxis: NOW + 2 * 3_600_000 }]);
    assert.equal(s.markLine.lineStyle.color, 'red');
    assert.equal(s.markLine.symbol, 'none');
    assert.equal(cursorSeries({ config: { chart_type: 'line', cursor: { offset: 0 } }, hass, color, text: { foreground: 'white' }, now: NOW }).markLine.lineStyle.color, 'white', 'the text colour unless it has its own');
    assert.equal(cursorSeries({ config: { chart_type: 'line' }, hass, color, now: NOW }), null);
});

test('moving it merges that series alone', () => {
    assert.deepEqual(cursorUpdate({ config: { chart_type: 'line', cursor: { offset: 3 } }, hass, now: NOW }), { series: [{ id: CURSOR_SERIES_ID, markLine: { data: [{ xAxis: NOW + 3 * 3_600_000 }] } }] });
    assert.equal(cursorUpdate({ config: { chart_type: 'line' }, hass, now: NOW }), null);
});

test('the config checker knows cursor, a number or one that follows a console key', async () => {
    const checker = createConfigValidator({ entries: getSchemaEntries(BUILTIN_OPTIONS), registries: await buildRegistries() });
    const chart = (cursor, more = {}) => checker.validateConfig({ type: 'custom:lcards-chart', console: 'weather', chart_type: 'line', sources: [{ entity: 'sensor.a' }], cursor, ...more }).filter((i) => i.severity !== 'info').map((i) => `${i.severity} ${i.path}: ${i.message}`);
    assert.deepEqual(chart({ offset: 6 }), []);
    assert.deepEqual(chart({ offset: { map_range: { key: 'time.offset_h', default: 0 } }, color: 'theme:colors.ui.primary' }), []);
    assert.ok(chart({ ofset: 6 }).some((m) => m.includes('ofset')), 'a misspelt key is reported');
});
