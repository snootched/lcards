/**
 * Data source history (src/core/data-sources/history-fetch.js): what a DataSource
 * preloads, and what the editor's processor preview fetches.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchDataSourceHistory, historySettings, statisticValue } from '../../src/core/data-sources/history-fetch.js';

const NOW = Date.UTC(2026, 9, 11, 12);

/** A hass whose websocket answers by message type (a function, a value, or an Error to throw). */
function hassWith(handlers) {
    const sent = [];
    return {
        sent,
        connection: {
            sendMessagePromise: async (msg) => {
                sent.push(msg);
                const h = handlers[msg.type];
                const out = typeof h === 'function' ? h(msg) : h;
                if (out instanceof Error) throw out;
                if (out === undefined) throw new Error(`unexpected ${msg.type}`);
                return out;
            },
        },
        auth: { accessToken: 'token' },
    };
}

test('historySettings: on by default, 6 h, clamped to 1-168; enabled/preload false turn it off', () => {
    assert.deepEqual(historySettings({}), { enabled: true, hours: 6 });
    assert.deepEqual(historySettings({ history: { hours: 500 } }), { enabled: true, hours: 168 });
    assert.deepEqual(historySettings({ history: { days: 2 } }), { enabled: true, hours: 48 });
    assert.deepEqual(historySettings({ history: { hours: 0.2 } }), { enabled: true, hours: 1 });
    assert.equal(historySettings({ history: { enabled: false } }).enabled, false);
    assert.equal(historySettings({ history: { preload: false } }).enabled, false);
    assert.equal(historySettings({ history: { preload: true } }).enabled, true);
});

test('statisticValue prefers mean, then state, sum, max, min', () => {
    assert.equal(statisticValue({ mean: 2, state: 9 }), 2);
    assert.equal(statisticValue({ state: 9, sum: 1 }), 9);
    assert.equal(statisticValue({ min: 4 }), 4);
    assert.equal(statisticValue({}), null);
});

test('state history first: every recorded change up to now, over the requested span', async () => {
    const hass = hassWith({
        'history/history_during_period': { 'sensor.t': [{ s: '20.5', lu: NOW / 1000 - 3600 }, { s: '21', lu: NOW / 1000 - 60 }] },
        'recorder/statistics_during_period': () => { throw new Error('statistics should not be asked'); },
    });
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.t', history: { hours: 2 } }, { now: NOW });
    assert.equal(r.method, 'history');
    assert.deepEqual(r.points.map(p => p.v), [20.5, 21]);
    const msg = hass.sent[0];
    assert.equal(msg.type, 'history/history_during_period');
    assert.equal(new Date(msg.start_time).getTime(), NOW - 2 * 3_600_000);
    assert.equal(msg.no_attributes, true);
});

test('no state history (purged): hourly statistics, with the statistic value', async () => {
    const hass = hassWith({
        'history/history_during_period': {},
        'recorder/statistics_during_period': { 'sensor.t': [
            { start: NOW - 7_200_000, mean: 20.5 }, { start: NOW - 3_600_000, mean: 21 }, { start: NOW, mean: null },
        ] },
    });
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.t' }, { now: NOW });
    assert.equal(r.method, 'statistics');
    assert.deepEqual(r.points.map(p => p.v), [20.5, 21]);
    assert.equal(hass.sent[1].period, 'hour');
});

test('state history with enum_mapping; attribute sources never use statistics', async () => {
    const hass = hassWith({
        'history/history_during_period': { 'select.mode': [{ s: 'heat', lu: NOW / 1000 - 60 }, { s: 'off', lu: NOW / 1000 - 30 }] },
    });
    const r = await fetchDataSourceHistory(hass, { entity: 'select.mode', enum_mapping: { heat: 2, off: 0 } }, { now: NOW });
    assert.deepEqual(r.points.map(p => p.v), [2, 0]);

    const attr = hassWith({ 'history/history_during_period': { 'light.l': [{ s: 'on', lu: NOW / 1000 }] } });
    const none = await fetchDataSourceHistory(attr, { entity: 'light.l', attribute: 'brightness' }, { now: NOW });
    assert.deepEqual(none.points, []); // no brightness recorded: empty, and no statistics request
    assert.equal(attr.sent.some(m => m.type === 'recorder/statistics_during_period'), false);
    assert.equal(attr.sent[0].no_attributes, false);
});

test('websocket history failing falls back to REST (not statistics)', async () => {
    const hass = hassWith({
        'history/history_during_period': new Error('socket closed'),
        'recorder/statistics_during_period': () => { throw new Error('statistics should not be asked'); },
    });
    const realFetch = globalThis.fetch;
    let url = null;
    globalThis.fetch = async (u) => { url = u; return { ok: true, json: async () => [[{ state: '7', last_updated: new Date(NOW).toISOString() }]] }; };
    try {
        const r = await fetchDataSourceHistory(hass, { entity: 'sensor.t' }, { now: NOW });
        assert.equal(r.method, 'rest');
        assert.deepEqual(r.points.map(p => p.v), [7]);
        assert.match(url, /filter_entity_id=sensor\.t&minimal_response&no_attributes&end_time=/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('no connection or entity: nothing', async () => {
    const none = { points: [], method: 'none', fetched: 0, requests: 0 };
    assert.deepEqual(await fetchDataSourceHistory({}, { entity: 'sensor.t' }), none);
    assert.deepEqual(await fetchDataSourceHistory(hassWith({}), {}), none);
});

import { withHistorySettings } from '../../src/core/data-sources/history-fetch.js';

test('withHistorySettings writes history the current way', () => {
    // Off: enabled false (no deprecated preload); on again: back to the default.
    const off = withHistorySettings({ entity: 'sensor.t' }, { enabled: false });
    assert.deepEqual(off, { entity: 'sensor.t', history: { enabled: false } });
    assert.deepEqual(withHistorySettings(off, { enabled: true }), { entity: 'sensor.t' });
    // A span: kept, clamped; the default span needs no key.
    assert.deepEqual(withHistorySettings({}, { hours: 24 }), { history: { hours: 24 } });
    assert.deepEqual(withHistorySettings({}, { hours: 500 }), { history: { hours: 168 } });
    assert.deepEqual(withHistorySettings({ history: { hours: 24 } }, { hours: 6 }), {});
    // Old spellings: preload true + days become hours; preload false stays off.
    assert.deepEqual(withHistorySettings({ history: { preload: true, days: 2 } }, {}), { history: { hours: 48 } });
    assert.deepEqual(withHistorySettings({ history: { preload: false, hours: 12 } }, {}), { history: { enabled: false, hours: 12 } });
    // Turning it off keeps the span for later.
    assert.deepEqual(withHistorySettings({ history: { hours: 12 } }, { enabled: false }), { history: { enabled: false, hours: 12 } });
});

import { historyNeedsFullSpan } from '../../src/core/data-sources/history-fetch.js';

/**
 * A recorder for one entity that changes every `everyMs` up to NOW: answers
 * history_during_period for the asked chunk (changes after start, up to end), plus
 * the state at start when include_start_time_state is not false.
 */
function recorder(entity, everyMs, { from = NOW - 400 * 3_600_000 } = {}) {
    return hassWith({
        'history/history_during_period': (msg) => {
            const start = new Date(msg.start_time).getTime();
            const end = new Date(msg.end_time).getTime();
            const rows = [];
            if (msg.include_start_time_state !== false) rows.push({ s: '1', lu: start / 1000 });
            if (everyMs) {
                for (let t = Math.ceil((start + 1) / everyMs) * everyMs; t <= end; t += everyMs) {
                    if (t >= from) rows.push({ s: String(t % 97), lu: t / 1000 });
                }
            }
            return { [entity]: rows };
        },
        'recorder/statistics_during_period': {},
    });
}

test('maxPoints: a fast sensor stops after the first hour (one request, no start state)', async () => {
    const hass = recorder('sensor.fast', 1000);
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.fast', history: { hours: 168 } }, { now: NOW, maxPoints: 600 });
    assert.equal(r.method, 'history');
    assert.equal(r.requests, 1);
    assert.equal(r.fetched, 3600);
    assert.equal(r.points.length, 600);
    assert.equal(r.points.at(-1).t, NOW);
    assert.equal(hass.sent[0].include_start_time_state, false);
    assert.equal(new Date(hass.sent[0].start_time).getTime(), NOW - 3_600_000);
});

test('maxPoints: a slow sensor fills from the rate seen, reaching the span start with its state', async () => {
    const hass = recorder('sensor.slow', 5 * 60_000); // 12 an hour
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.slow', history: { hours: 6 } }, { now: NOW, maxPoints: 600 });
    assert.equal(r.requests, 2);
    const last = hass.sent.at(-1);
    assert.equal(new Date(last.start_time).getTime(), NOW - 6 * 3_600_000);
    assert.equal(last.include_start_time_state, true);
    // 72 changes plus the state at the start, no boundary duplicate, in order
    assert.equal(r.points.length, 73);
    assert.ok(r.points.every((p, i) => i === 0 || p.t > r.points[i - 1].t));
});

test('maxPoints: the next chunk is sized from the rate, not the whole span', async () => {
    const hass = recorder('sensor.mid', 30_000); // 120 an hour: 600 points need about 5 h
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.mid', history: { hours: 168 } }, { now: NOW, maxPoints: 600 });
    assert.equal(r.points.length, 600);
    assert.equal(r.requests, 2);
    const reached = new Date(hass.sent.at(-1).start_time).getTime();
    assert.ok(NOW - reached < 7 * 3_600_000, 'fetched only about as far back as needed');
    assert.ok(r.fetched < 900);
});

test('maxPoints: a value that never changed still gives one point, from the span start', async () => {
    const hass = recorder('sensor.still', 0);
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.still', history: { hours: 24 } }, { now: NOW, maxPoints: 600 });
    assert.equal(r.method, 'history');
    assert.equal(r.requests, 2);
    assert.deepEqual(r.points, [{ t: NOW - 24 * 3_600_000, v: 1 }]);
});

test('maxPoints: no state history at all still falls back to hourly statistics', async () => {
    const hass = hassWith({
        'history/history_during_period': {},
        'recorder/statistics_during_period': { 'sensor.t': [{ start: NOW - 3_600_000, mean: 4 }] },
    });
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.t' }, { now: NOW, maxPoints: 600 });
    assert.equal(r.method, 'statistics');
    assert.deepEqual(r.points.map(p => p.v), [4]);
});

test('maxPoints is ignored for attribute series and processors that need the whole span', async () => {
    for (const cfg of [
        { entity: 'sensor.fast', attribute: 'x' },
        { entity: 'sensor.fast', processing: { on: { type: 'duration', condition: 'value > 1' } } },
        { entity: 'sensor.fast', processing: { s: { type: 'statistics' } } },
    ]) {
        const hass = recorder('sensor.fast', 60_000);
        await fetchDataSourceHistory(hass, cfg, { now: NOW, maxPoints: 600 });
        assert.equal(hass.sent.length, 1, JSON.stringify(cfg));
        assert.equal(new Date(hass.sent[0].start_time).getTime(), NOW - 6 * 3_600_000);
        assert.equal('include_start_time_state' in hass.sent[0], false);
    }
});

test('historyNeedsFullSpan: duration, and statistics over the session (the default window)', () => {
    assert.equal(historyNeedsFullSpan({}), false);
    assert.equal(historyNeedsFullSpan({ processing: { a: { type: 'smooth' } } }), false);
    assert.equal(historyNeedsFullSpan({ processing: { a: { type: 'statistics', window: '1h' } } }), false);
    assert.equal(historyNeedsFullSpan({ processing: { a: { type: 'statistics', window: 'session' } } }), true);
    assert.equal(historyNeedsFullSpan({ processing: { a: { type: 'statistics' } } }), true);
    assert.equal(historyNeedsFullSpan({ processing: { a: { type: 'duration' } } }), true);
});

test('maxPoints: a quiet stretch doubles the chunk instead of creeping through it', async () => {
    // Busy in the last 2 h (one a minute), silent for days before
    const hass = recorder('sensor.bursty', 60_000, { from: NOW - 2 * 3_600_000 });
    const r = await fetchDataSourceHistory(hass, { entity: 'sensor.bursty', history: { hours: 168 } }, { now: NOW, maxPoints: 600 });
    assert.ok(r.requests <= 8, `requests: ${r.requests}`);
    assert.equal(new Date(hass.sent.at(-1).start_time).getTime(), NOW - 168 * 3_600_000);
    assert.equal(r.points.length, 122); // 121 changes (2 h, both ends) plus the state at the span start
});

import { RollingBuffer } from '../../src/core/data-sources/RollingBuffer.js';

test('maxPoints: a sub-second sensor fills the buffer as the whole span did (bursts within a second merge in the buffer)', async () => {
    // 2026-12-17: counting raw rows stopped at 600 rows, which the buffer merged to 129 points
    const fill = (points) => {
        const buffer = new RollingBuffer(600);
        for (const { t, v } of points) buffer.push(t, v);
        return buffer.getAll();
    };
    const cfg = { entity: 'sensor.burst', history: { hours: 6 } };
    const whole = await fetchDataSourceHistory(recorder('sensor.burst', 250), cfg, { now: NOW });
    const walked = await fetchDataSourceHistory(recorder('sensor.burst', 250), cfg, { now: NOW, maxPoints: 600 });
    assert.ok(walked.fetched < whole.fetched / 4, `fetched ${walked.fetched} of ${whole.fetched}`);
    const a = fill(whole.points);
    const b = fill(walked.points);
    // Full, over the same stretch of time (each second's group can start a burst
    // later: the merging depends on the point it began from)
    assert.equal(a.length, 600);
    assert.equal(b.length, 600);
    assert.ok(Math.abs(a[0].t - b[0].t) < 1000, 'same oldest second');
    assert.ok(Math.abs(a.at(-1).t - b.at(-1).t) < 1000, 'same newest second');
});
