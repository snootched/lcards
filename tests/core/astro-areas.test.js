/**
 * The areas object's pure parts (src/core/astrometrics/overlays/areas.js): which areas of a
 * feed show, whether a place is inside one, and where its name stands. And the form's
 * check of an area feed of the user's own (weather-user-layer-form.js).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseAreas, areaHolds, areaCentre } from '../../src/core/astrometrics/overlays/areas.js';
import { emptyAreaDraft, areaDraftProblems } from '../../src/panels/components/weather-user-layer-form.js';

const box = (w, s, e, n) => [[w, s], [e, s], [e, n], [w, n], [w, s]];
const NOW = Date.parse('2026-12-26T12:00:00Z');
const at = (h) => new Date(NOW + h * 3600000).toISOString();

test('which areas show: by kind, by severity and in force at the scene clock; the most severe last', () => {
    const areas = [
        { id: 'warn', kind: 'warning', severity: 2 },
        { id: 'watch', kind: 'watch', severity: 1 },
        { id: 'state', kind: 'statement', severity: 0 },
        { id: 'zone' },                                                    // no kind: an outline that is no alert
        { id: 'later', kind: 'warning', severity: 3, from: at(2), until: at(5) },
        { id: 'over', kind: 'warning', severity: 3, from: at(-5), until: at(-1) },
        { id: 'open', kind: 'advisory', severity: 1, from: at(-1) },
    ];
    const ids = (o) => chooseAreas(areas, { kinds: ['warning', 'watch', 'advisory'], minSeverity: 0, at: NOW, ...o }).map((a) => a.id);
    assert.deepEqual(ids({}), ['zone', 'open', 'watch', 'warn']);
    assert.deepEqual(ids({ kinds: ['warning', 'watch', 'advisory', 'statement'] }), ['state', 'zone', 'open', 'watch', 'warn']);
    assert.deepEqual(ids({ minSeverity: 2 }), ['warn']);
    // three hours on: the later one is in force, and comes last (the most severe is drawn over the rest)
    assert.deepEqual(ids({ at: NOW + 3 * 3600000 }), ['zone', 'open', 'watch', 'warn', 'later']);
});

test('a place is inside an area when it is inside its outline and in none of its holes', () => {
    const area = { shape: [[box(0, 0, 10, 10), box(4, 4, 6, 6)], [box(20, 20, 21, 21)]] };
    assert.equal(areaHolds(area, 2, 2), true);
    assert.equal(areaHolds(area, 5, 5), false, 'in the hole');
    assert.equal(areaHolds(area, 20.5, 20.5), true, 'its second polygon');
    assert.equal(areaHolds(area, 15, 15), false);
    assert.equal(areaHolds({ shape: [] }, 0, 0), false);
    assert.deepEqual(areaCentre({ shape: [[box(-82, 42, -78, 46)]] }), [44, -80]);
    assert.equal(areaCentre({ shape: [] }), null);
});

test('an area feed of your own: what the form asks for', () => {
    assert.deepEqual(Object.keys(areaDraftProblems(emptyAreaDraft())).sort(), ['credit', 'creditUrl', 'name', 'rights', 'url']);
    const good = { ...emptyAreaDraft(), name: 'My alerts', url: 'https://alerts.example.org/active.geojson', credit: 'Alerts: Example', creditUrl: 'https://example.org/terms', rights: true };
    assert.deepEqual(areaDraftProblems(good), {});
    assert.match(areaDraftProblems(good, { taken: ['user_my_alerts'] }).name, /Another feed/);
    assert.match(areaDraftProblems({ ...good, url: 'http://192.168.1.5/a.json' }).url, /https/);
    assert.deepEqual(areaDraftProblems({ ...good, url: 'http://192.168.1.5/a.json' }, { allowLocal: true }), {});
    assert.match(areaDraftProblems({ ...good, refresh: 2 }).refresh, /every 5 minutes/);
});
