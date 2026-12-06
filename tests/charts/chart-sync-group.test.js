/**
 * sync_group (E1.3): the bus that shares hover time and zoom between members
 * (charts/chart-sync-group.js), and the aligned layout and window.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { joinSyncGroup, publishSyncTime, publishSyncZoom, resetSyncGroups } from '../../src/charts/chart-sync-group.js';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions, windowAxis, SYNC_GROUP_LABEL_WIDTH, SYNC_WINDOW_STEP_MS } = await import('../../src/charts/chart-options-builder.js');

beforeEach(() => resetSyncGroups());

const member = () => {
    const seen = [];
    const zooms = [];
    return { seen, zooms, showTime: (t, source) => seen.push([t, source]), applyZoom: (w, source) => zooms.push([w, source]) };
};

test('publishSyncTime: every other member of the group hears it, the source and other groups do not', () => {
    const a = member(); const b = member(); const c = member(); const other = member();
    joinSyncGroup('g', a); joinSyncGroup('g', b); const leaveC = joinSyncGroup('g', c); joinSyncGroup('h', other);
    publishSyncTime('g', a, 42);
    assert.deepEqual(a.seen, []);
    assert.deepEqual(b.seen, [[42, a]]);
    assert.deepEqual(c.seen, [[42, a]]);
    assert.deepEqual(other.seen, []);
    leaveC();
    publishSyncTime('g', a, null);
    assert.equal(c.seen.length, 1, 'a member that left hears nothing more');
    assert.deepEqual(b.seen.at(-1), [null, a]);
});

test('publishSyncZoom: the zoom window (or a reset) reaches the other members', () => {
    const a = member(); const b = member();
    joinSyncGroup('g', a); joinSyncGroup('g', b);
    publishSyncZoom('g', a, { min: 1, max: 2 });
    publishSyncZoom('g', a, null);
    assert.deepEqual(a.zooms, []);
    assert.deepEqual(b.zooms, [[{ min: 1, max: 2 }, a], [null, a]]);
});

test('buildChartOptions sync_group: y labels in a fixed column so the plots line up; a width of the user\'s own wins', () => {
    const base = { style: {}, series: [{ name: 'A' }], points: [[{ t: 0, v: 1 }]], span: { start: 0, end: 10 } };
    const line = buildChartOptions({ ...base, config: { chart_type: 'line', sync_group: 'hall' } });
    assert.equal(line.grid.left, SYNC_GROUP_LABEL_WIDTH + 8);
    const plain = buildChartOptions({ ...base, config: { chart_type: 'line' } });
    assert.equal(plain.grid.outerBoundsMode, 'same', 'without a group the labels size the grid');
    const own = buildChartOptions({ ...base, config: { chart_type: 'line', sync_group: 'hall' }, style: { yaxis: { labels: { width: 90 } } } });
    assert.equal(own.grid.left, 98);
    assert.equal(own.yAxis[0].axisLabel.width, 90);
});

test('windowAxis sync_group: a rolling window ends on the next whole minute, so members match', () => {
    const span = (now) => ({ start: now - 3_600_000, end: now });
    const config = { chart_type: 'line', sync_group: 'hall' };
    const a = windowAxis(config, span(1_000_000_123));
    const b = windowAxis(config, span(1_000_010_456));
    assert.deepEqual(a, b, 'two cards a few seconds apart');
    assert.equal(a.max % SYNC_WINDOW_STEP_MS, 0);
    assert.equal(a.max - a.min, 3_600_000);
    assert.deepEqual(windowAxis({ chart_type: 'line' }, span(1_000_000_123)), { min: 1_000_000_123 - 3_600_000, max: 1_000_000_123 }, 'no group: unchanged');
    assert.deepEqual(windowAxis({ ...config, span: { start: 'day' } }, span(1_000_000_123)).max, 1_000_000_123, 'aligned windows are already shared');
});
