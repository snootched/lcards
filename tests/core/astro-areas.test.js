/**
 * The areas object's pure parts (src/core/astrometrics/overlays/areas.js): which areas of a
 * feed show, whether a place is inside one, and where its name stands. And the form's
 * check of an area feed of the user's own (weather-user-layer-form.js).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseAreas, areaSpan, feedState, areaHolds, areaCentre, mergeAreas, areasReport, areasInOrder, areaInView, areasByFeed, AREAS_LIST_MAX, foldAreas, areaEnd } from '../../src/core/astrometrics/overlays/areas.js';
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
    // An area with pieces on both sides of the date line (a warning for the Bering Sea, 1 January 2027): its box
    // is the narrower way round, not the whole way with its middle at Greenwich, where the globe turned to
    assert.deepEqual(areaCentre({ shape: [[box(170, 52, 180, 58)], [box(-180, 52, -170, 58)]] }), [55, -180]);
    assert.deepEqual(areaCentre({ shape: [[box(176, 50, 180, 54)], [box(-180, 50, -168, 54)]] }), [52, -176]);
    // (one outline that runs over the line, its longitudes written on both sides of it)
    assert.deepEqual(areaCentre({ shape: [[[[178, -18], [-178, -18], [-178, -14], [178, -14], [178, -18]]]] }), [-16, -180]);
    // (wide, and not over the line: as before)
    assert.deepEqual(areaCentre({ shape: [[box(-140, 50, -60, 70)]] }), [60, -100]);
});

test('an area feed of your own: what the form asks for', () => {
    assert.deepEqual(Object.keys(areaDraftProblems(emptyAreaDraft())).sort(), ['credit', 'creditUrl', 'name', 'rights', 'url']);
    const good = { ...emptyAreaDraft(), name: 'My alerts', url: 'https://alerts.example.org/active.geojson', credit: 'Alerts: Example', creditUrl: 'https://example.org/terms', rights: true };
    assert.deepEqual(areaDraftProblems(good), {});
    assert.match(areaDraftProblems(good, { taken: ['user_my_alerts'] }).name, /Another feed/);
    assert.match(areaDraftProblems({ ...good, url: 'http://192.168.1.5/a.json' }).url, /https/);
    assert.deepEqual(areaDraftProblems({ ...good, url: 'http://192.168.1.5/a.json' }, { allowLocal: true }), {});
    assert.equal('refresh' in emptyAreaDraft(), false, 'how often it is checked is a setting of the feed, not of the form');
});

test('the dates one drawing is good for: from the last start or end to the next, of the areas that could show', () => {
    const t = (h) => new Date(NOW + h * 3600e3).toISOString();
    const o = { kinds: ['warning'], minSeverity: 1, at: NOW };
    const areas = [
        { id: 'a', kind: 'warning', severity: 1, from: t(-3), until: t(5) },
        { id: 'b', kind: 'warning', severity: 2, from: t(2), until: t(9) },
        { id: 'not drawn', kind: 'statement', severity: 1, from: t(-1), until: t(1) },
        { id: 'too mild', kind: 'warning', severity: 0, from: t(-1), until: t(1) },
        { id: 'no times', kind: 'warning', severity: 1 },
    ];
    const hours = (/** @type {[number, number]} */ span) => span.map((x) => (x - NOW) / 3600e3);
    assert.deepEqual(hours(areaSpan(areas, o)), [-3, 2]);
    // at a start the area shows (chooseAreas), so the span has begun; the end is outside it
    assert.deepEqual(hours(areaSpan(areas, { ...o, at: NOW + 2 * 3600e3 })), [2, 5]);
    assert.deepEqual(hours(areaSpan(areas, { ...o, at: NOW + 20 * 3600e3 })), [9, Infinity]);
    assert.deepEqual(areaSpan([], o), [-Infinity, Infinity]);
});

test('a feed for its source tag: failing at once, out of date after two and a half checks, and when that is', () => {
    const at = (/** @type {number} */ s) => new Date(NOW - s * 1000).toISOString();
    const good = { status: 'ok', fetched: at(60), error: null, refresh: 600 };
    assert.deepEqual(feedState(good, true, NOW), { state: 'ok', stale: false, until: NOW - 60e3 + 1500e3 });
    assert.deepEqual(feedState({ ...good, fetched: at(1500) }, true, NOW), { state: 'ok', stale: true, until: Infinity });
    // its last areas are still drawn, and the tag says the feed no longer updates
    assert.equal(feedState({ ...good, error: 'status 500' }, true, NOW).state, 'failing');
    assert.equal(feedState({ ...good, status: 'error' }, true, NOW).state, 'failing');
    assert.equal(feedState({ status: 'ok', fetched: null, error: null }, true, NOW).state, 'loading', 'switched on, not received yet');
    assert.equal(feedState({ status: 'disabled' }, true, NOW).state, 'off');
    assert.equal(feedState({ status: 'unknown' }, true, NOW).state, 'nodata');
    assert.equal(feedState(good, false, NOW).state, 'noservice');
});

test('names: every drawn area has one by default, whatever its name is; `labels` keeps the most severe', async () => {
    const { buildAreas } = await import('../../src/core/astrometrics/overlays/areas.js');
    const { Group } = await import('three');
    const areas = Array.from({ length: 61 }, (_, i) => ({ id: `a${i}`, kind: 'advisory', severity: i === 60 ? 2 : 1, short: 'blowing snow advisory', shape: [[box(-80 + i / 10, 45, -79.9 + i / 10, 46)]] }));
    /** the points an areas object asks for @param {Record<string, any>} cfg */
    const named = (cfg) => {
        /** @type {any[]} */ let defs = [];
        const host = { id: 'region', node: new Group(), shapeOnPlane: () => ({ lines: [], fill: [] }) };
        const ctx = /** @type {any} */ ({ color: () => [1, 1, 1, 1], objects: () => new Map([['region', host]]), weather: { available: true, areas: () => ({ status: 'ok', areas }), watchAreas: () => () => {} }, requestFrame() {}, layersChanged() {}, date: () => NOW, objectPoints: (/** @type {string} */ _id, /** @type {any[]} */ d) => { defs = d; } });
        const o = buildAreas({ type: 'areas', id: 'alerts', object: 'region', feed: 'alerts', label: true, ...cfg }, ctx);
        /** @type {any} */ (o).lod();
        return defs;
    };
    const all = named({});
    assert.equal(all.length, 61);
    assert.ok(all.every((d) => d.label === 'BLOWING SNOW ADVISORY'), 'a long name is not cut');
    assert.equal(new Set(all.filter((d) => d.id !== 'alerts.a60').map((d) => d.group)).size, 1, 'the same alert is one group: where names touch, one stands for them');
    assert.notEqual(all.find((d) => d.id === 'alerts.a60')?.group, all.find((d) => d.id === 'alerts.a1')?.group, 'another severity is another group');
    assert.deepEqual(named({ labels: 1 }).map((d) => d.id), ['alerts.a60'], 'the most severe');
    assert.equal(named({ label: false }).length, 0);
});

test('a report: how many areas are in force, and the ones over a place, the most severe first', () => {
    const square = (w, s, e, n) => [[[w, s], [e, s], [e, n], [w, n], [w, s]]];
    const inForce = [
        { id: 'a', title: 'frost advisory', severity: 1, shape: [square(-82, 42, -78, 46)] },
        { id: 'b', short: 'snow squall warning', title: 'Snow squall warning in effect', severity: 3, shape: [square(-81, 43, -79, 45)] },
        { id: 'c', title: 'wind warning', severity: 2, shape: [square(-70, 44, -60, 48)] }
    ];
    const row = (id, title, severity, over) => ({ id, title, area: '', until: null, severity, level: '', over, source: '', first: false });
    // no place: the most severe first (the order chooseAreas gives, turned round)
    const sorted = [inForce[0], inForce[2], inForce[1]];
    assert.deepEqual(areasReport(sorted, null), { count: 3, listed: 3, list: [row('b', 'snow squall warning', 3, false), row('c', 'wind warning', 2, false), row('a', 'frost advisory', 1, false)], place: null });
    // Toronto: inside a and b; the warning leads, then by severity (the maintainer, 2026-12-29: "by severity" had yellow over orange)
    const toronto = areasReport(sorted, [43.7, -79.4]);
    assert.deepEqual(toronto.place, { count: 2, title: 'snow squall warning', severity: 3, id: 'b', from: null, until: null, ends: null, list: [{ title: 'snow squall warning', severity: 3, from: null, until: null }, { title: 'frost advisory', severity: 1, from: null, until: null }] });
    assert.deepEqual(toronto.list.map((r) => [r.id, r.over]), [['b', true], ['c', false], ['a', true]]);
    assert.deepEqual(areasInOrder(sorted, [43.7, -79.4]).map((a) => a.id), ['b', 'c', 'a']);
    // equally severe: the one over the place first
    assert.deepEqual(areasInOrder([{ ...inForce[0], severity: 2 }, inForce[2]], [43.7, -79.4]).map((a) => a.id), ['a', 'c']);
    // Vancouver: none over it
    assert.deepEqual(areasReport(sorted, [49.3, -123.1]).place, { count: 0, title: '', severity: 0, id: '', from: null, until: null, ends: null, list: [] });
    assert.deepEqual(areasReport([], [43.7, -79.4]), { count: 0, listed: 0, list: [], place: { count: 0, title: '', severity: 0, id: '', from: null, until: null, ends: null, list: [] } });
    // the place's leading alert carries its hours; the list stops at its limit
    const timed = areasReport([{ ...inForce[1], from: '2026-12-27T08:00:00Z', until: '2026-12-28T14:00:00Z', area: 'City of Toronto' }], [43.7, -79.4]);
    assert.deepEqual([timed.place.from, timed.place.until, timed.list[0].area, timed.list[0].until], ['2026-12-27T08:00:00Z', '2026-12-28T14:00:00Z', 'City of Toronto', '2026-12-28T14:00:00Z']);
    // the hours are of the most severe area the feed has over the place, whatever the scene's time: with the
    // timeline moved to before it starts nothing is in force, and a band on the timeline still has its hours
    // (as chooseAreas gives them: the least severe first)
    const known = [{ ...inForce[0], from: '2026-12-27T02:00:00Z', until: '2026-12-29T00:00:00Z' }, { ...inForce[1], from: '2026-12-27T08:00:00Z', until: '2026-12-28T14:00:00Z' }];
    assert.deepEqual(areasReport([], [43.7, -79.4], known).place, { count: 0, title: '', severity: 0, id: '', from: '2026-12-27T08:00:00Z', until: '2026-12-28T14:00:00Z', ends: '2026-12-28T14:00:00Z', list: [{ title: 'snow squall warning', severity: 3, from: '2026-12-27T08:00:00Z', until: '2026-12-28T14:00:00Z' }, { title: 'frost advisory', severity: 1, from: '2026-12-27T02:00:00Z', until: '2026-12-29T00:00:00Z' }] });
    assert.deepEqual(areasReport([], [49.3, -123.1], known).place, { count: 0, title: '', severity: 0, id: '', from: null, until: null, ends: null, list: [] });
    // the most severe one is over at the scene's time and another is in force: when that one ends, not the first
    assert.deepEqual((({ title, until, ends }) => [title, until, ends])(/** @type {any} */ (areasReport([known[0]], [43.7, -79.4], known).place)), ['frost advisory', '2026-12-28T14:00:00Z', '2026-12-29T00:00:00Z']);
    assert.equal(areasReport([{ ...known[0], until: null }], [43.7, -79.4], known).place?.ends, null);
    // named places: how many areas in force cover each, and the most severe one's severity; a place that is not known has none
    const each = areasReport(sorted, [43.7, -79.4], sorted, { toronto: [43.7, -79.4], halifax: [44.65, -63.57], vancouver: [49.3, -123.1], lost: null });
    assert.deepEqual(each.places, { toronto: { count: 2, severity: 3 }, halifax: { count: 1, severity: 2 }, vancouver: { count: 0, severity: 0 }, lost: { count: 0, severity: 0 } });
    assert.deepEqual(each.place, toronto.place, 'the watched place is reported as before');
    assert.equal('places' in toronto, false, 'no places, no key');
    const many = Array.from({ length: 40 }, (_, n) => ({ id: `z${n}`, title: 't', severity: 1, shape: [square(0, 0, 1, 1)] }));
    assert.equal(areasReport(many, null).list.length, AREAS_LIST_MAX);
    // more than the list holds are more severe than the one over the place: it takes the last row, and nothing is lost
    const lone = { id: 'mine', title: 'm', severity: 1, shape: [square(9, 9, 11, 11)] }, crowd = many.map((a) => ({ ...a, severity: 2 }));
    const order = areasInOrder([lone, ...crowd], [10, 10]);
    assert.deepEqual([order.length, new Set(order).size, order[AREAS_LIST_MAX - 1].id], [41, 41, 'mine']);
});

test('several feeds: one list, each area once, the most severe last; ids of two feeds never meet', () => {
    const canada = [{ feed: 'a', id: '1', severity: 1 }, { feed: 'a', id: '2', severity: 3 }], mine = [{ feed: 'b', id: '1', severity: 2 }];
    // (the first feed is there twice: on the globe and on a map)
    assert.deepEqual(mergeAreas([canada, canada, mine]).map((a) => `${a.feed}${a.id}`), ['a1', 'b1', 'a2']);
    assert.deepEqual(mergeAreas([]), []);
});

test('feed: enabled draws every feed that is on but those it excludes, and follows what is added and switched off', async () => {
    const { buildAreas } = await import('../../src/core/astrometrics/overlays/areas.js');
    const { Group } = await import('three');
    const area = (/** @type {number} */ x) => ({ id: 'area_0', kind: 'warning', severity: 1, title: 'x', shape: [[box(x, 45, x + 1, 46)]] });
    const sets = /** @type {Record<string, any[]>} */ ({ alerts_canada: [area(-80)], user_a: [area(0)], user_b: [area(10)] });
    /** @type {string[] | null} */ let on = null;
    /** @type {() => void} */ let told = () => {};
    const held = new Set();
    const host = { id: 'region', node: new Group(), shapeOnPlane: () => ({ lines: [], fill: [] }) };
    /** @type {any} */ let report = null;
    const ctx = /** @type {any} */ ({
        color: () => [1, 1, 1, 1], objects: () => new Map([['region', host]]), requestFrame() {}, layersChanged() {}, date: () => Date.now(), objectPoints() {}, areasReport: (/** @type {any} */ _c, /** @type {any} */ r) => { report = r; },
        weather: {
            available: true, onAreaFeeds: () => on, watchAreaFeeds: (/** @type {() => void} */ f) => { told = f; return () => {}; },
            areas: (/** @type {string} */ f) => ({ status: 'ok', areas: sets[f], name: f }), watchAreas: (/** @type {string} */ f) => { held.add(f); return () => held.delete(f); }
        }
    });
    const o = /** @type {any} */ (buildAreas({ type: 'areas', id: 'more', object: 'region', feed: 'enabled', exclude: ['alerts_canada'], select_key: 'alert' }, ctx));
    o.lod();
    assert.deepEqual([[...held], report.feeds.enabled], [[], { count: 0, enabled: null }], 'the list was not read yet');
    on = ['alerts_canada']; told(); o.lod();
    assert.deepEqual([[...held], report.feeds.enabled], [[], { count: 0, enabled: false }], 'nothing but the excluded one');
    on = ['alerts_canada', 'user_a', 'user_b']; told(); o.lod();
    assert.deepEqual([[...held], report.count, report.feeds.enabled], [['user_a', 'user_b'], 2, { count: 2, enabled: true }], 'the same id in two feeds is two areas');
    assert.deepEqual(o.sourceTags().map((/** @type {any} */ t) => t.layer), ['user_a', 'user_b'], 'each source is credited');
    // one of them is selected: the other, of the same id, is not
    o.selectArea({ ...area(0), feed: 'user_a' });
    assert.equal(o.areasInfo().selected, 'area_0');
    on = ['alerts_canada', 'user_b']; told(); o.lod();
    assert.deepEqual([[...held], report.count, o.areasInfo().selected], [['user_b'], 1, null]);
    o.dispose();
    assert.equal(held.size, 0);
});

test('a list of what is on the map: the areas that lie in the view, wholly or in part', () => {
    const box = (id, w, s, e, n) => ({ id, shape: [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]] });
    const view = { w: -82, s: 42, e: -77, n: 45 };
    assert.equal(areaInView(box('inside', -80, 43, -79, 44), view), true);
    assert.equal(areaInView(box('over an edge', -90, 44, -81, 50), view), true);
    assert.equal(areaInView(box('round the whole view', -100, 30, -60, 60), view), true);
    assert.equal(areaInView(box('across it, no corner in it', -100, 43, -60, 44), view), true);
    assert.equal(areaInView(box('beside it', -76, 42, -70, 45), view), false);
    assert.equal(areaInView(box('Germany', 8, 48, 12, 52), view), false);
    // its box meets the view, its outline does not
    assert.equal(areaInView({ shape: [[[[-90, 30], [-70, 30], [-70, 41], [-90, 41], [-90, 30]]], [[[-76, 44], [-70, 44], [-70, 50], [-76, 44]]]] }, view), false);
    // over the date line, from either side
    const fiji = { w: 175, s: -25, e: 187, n: -10 };
    assert.equal(areaInView(box('east of it', -179, -20, -176, -15), fiji), true);
    assert.equal(areaInView(box('west of it', 176, -20, 178, -15), fiji), true);
    assert.equal(areaInView(box('far', 10, -20, 20, -15), fiji), false);
    // an alert with no outline: the place it speaks for
    assert.equal(areaInView({ at: [-79.4, 43.7] }, view), true);
    assert.equal(areaInView({ at: [-70, 43.7] }, view), false);
    // the list is of those; the count is of all
    const all = [{ ...box('a', -80, 43, -79, 44), severity: 1 }, { ...box('b', 8, 48, 12, 52), severity: 3 }];
    const report = areasReport(all, null, all, null, all.filter((a) => areaInView(a, view)));
    assert.deepEqual([report.count, report.listed, report.list.map((r) => r.id)], [2, 1, ['a']]);
});

test('the list by feed: feed after feed, the rows shared out so that each has some', () => {
    const of = (feed, n) => Array.from({ length: n }, (_, i) => ({ feed, id: `${feed}${i}`, severity: 1 }));
    // Canada has more than the rows there are; Germany and Norway a few
    const all = [...of('canada', 200), ...of('germany', 11), ...of('norway', 2)];
    const list = areasByFeed(all, 24);
    const rows = list.slice(0, 24).map((a) => a.feed);
    assert.deepEqual([rows.filter((f) => f === 'canada').length, rows.filter((f) => f === 'germany').length, rows.filter((f) => f === 'norway').length], [11, 11, 2]);
    assert.deepEqual([...new Set(rows)], ['canada', 'germany', 'norway']);
    assert.equal(rows.lastIndexOf('canada'), 10);
    // nothing is lost, and nothing is twice
    assert.equal(new Set(list.map((a) => a.id)).size, 213);
    // the report marks each feed's first row; by severity none is
    const inForce = [...all].reverse();
    assert.deepEqual(areasReport(inForce, null, inForce, null, inForce, 'feed').list.map((r, i) => (r.first ? i : -1)).filter((i) => i >= 0), [0, 11, 22]);
    assert.ok(areasReport(inForce, null).list.every((r) => r.first === false));
});

test('an alert of an entity: it holds to the end of today, and one that a feed draws over the same place is counted once', () => {
    const now = Date.parse('2026-12-30T15:00:00'), H = 3600000;
    const open = { id: 'e1', feed: 'entity_vancouver', title: 'Coastal Flooding Warning', severity: 2, shape: [], at: [-123.1, 49.3], open: true };
    // no end of its own: in force to midnight, and not 187 hours ahead
    assert.equal(areaEnd(open, now), Date.parse('2026-12-31T00:00:00'));
    assert.ok(Number.isNaN(areaEnd({ title: 'no end, and not an entity' }, now)));
    const at = (/** @type {number} */ hours) => chooseAreas([open], { kinds: [], minSeverity: 0, at: Date.now() + hours * H }).length;
    assert.deepEqual([at(0), at(187)], [1, 0]);
    // the same warning from the country's feed, whose outline holds the place: one alert
    const drawn = { id: 'f1', feed: 'alerts_canada', title: 'coastal flooding warning', short: 'coastal flooding', severity: 2, shape: [[box(-124, 49, -122, 50)]] };
    assert.deepEqual(foldAreas([open, drawn]).map((a) => a.id), ['f1']);
    assert.deepEqual(mergeAreas([[open], [drawn]]).map((a) => a.id), ['f1']);
    // another alert, or the same one somewhere else, stays
    assert.equal(foldAreas([{ ...open, title: 'Wind Warning' }, drawn]).length, 2);
    assert.equal(foldAreas([open, { ...drawn, shape: [[box(-80, 43, -79, 44)]] }]).length, 2);
});

test('counts that are not known are none: before now, and while a feed never answered', async () => {
    const { buildAreas } = await import('../../src/core/astrometrics/overlays/areas.js');
    const { Group } = await import('three');
    const area = { id: 'a', kind: 'warning', severity: 1, title: 'x', from: new Date(Date.now() - 20 * 3600000).toISOString(), shape: [[box(0, 45, 1, 46)]] };
    const host = { id: 'region', node: new Group(), shapeOnPlane: () => ({ lines: [], fill: [] }) };
    /** @type {any} */ let report = null;
    let offset = 0, set = /** @type {any} */ ({ status: 'ok', fetched: new Date().toISOString(), waiting: 594, areas: [area], name: 'Weather alerts, X' });
    const ctx = /** @type {any} */ ({
        color: () => [1, 1, 1, 1], objects: () => new Map([['region', host]]), requestFrame() {}, layersChanged() {}, date: () => Date.now() + offset * 3600000, objectPoints() {}, areasReport: (/** @type {any} */ _c, /** @type {any} */ r) => { report = r; },
        weather: { available: true, areas: () => set, watchAreas: (/** @type {string} */ _f, /** @type {() => void} */ f) => { changed.push(f); return () => {}; } }
    });
    /** @type {(() => void)[]} */ const changed = [];
    const o = /** @type {any} */ (buildAreas({ type: 'areas', id: 'x', object: 'region', feed: 'alerts_x', select_key: 'alert' }, ctx));
    // (the same feed on a second map: nothing counts twice)
    const twin = /** @type {any} */ (buildAreas({ type: 'areas', id: 'y', object: 'region', feed: 'alerts_x', select_key: 'alert' }, ctx));
    const now = () => { for (const f of changed) f(); twin.lod(); o.lod(); return [report.count, report.feeds.alerts_x.count, report.past, report.waiting]; };
    assert.deepEqual(now(), [1, 1, false, 594]);
    offset = -19;
    assert.deepEqual(now(), [null, null, true, 594]);
    offset = 30;
    assert.deepEqual(now(), [1, 1, false, 594]);
    offset = 0;
    // it fails and was never received: not 0. With its last areas in hand, those still count
    set = { status: 'error', areas: [], name: 'Weather alerts, X' };
    assert.deepEqual(now(), [null, null, false, 0]);
    set = { status: 'error', fetched: new Date().toISOString(), areas: [area], name: 'Weather alerts, X' };
    assert.deepEqual(now(), [1, 1, false, 0]);
    set = { status: 'ok', fetched: new Date().toISOString(), areas: [], name: 'Weather alerts, X' };
    assert.deepEqual(now(), [0, 0, false, 0]);
    o.dispose();
    twin.dispose();
});
