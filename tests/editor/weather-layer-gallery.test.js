/**
 * The Layers sub-tab of the Weather page (src/panels/components/weather-layer-gallery.js):
 * which tiles show, in which group, what each says, and the picked layer's facts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cachedOfLayer, layerTiles, layerStatus, layerFacts, layerLine, coverText, durationText, feedOf, areaPicture, LAYER_FILTERS } from '../../src/panels/components/weather-layer-gallery.js';
import { layerChart } from '../../src/panels/components/weather-use-charts.js';

const MB = 1024 * 1024;
const catalogue = {
    sources: { eccc: { name: 'Environment Canada' }, live: { name: 'Live cloud maps' }, gibs: { name: 'NASA GIBS' }, mine: { name: 'My tiles' } },
    layers: {
        clouds: { name: 'Clouds', kind: 'overlay', enabled: true, available: true, source: 'live', sources: [{ source: 'live', coverage: 'global', history: 'P1D', time: { mode: 'latest', step: 'PT3H' } }] },
        radar: { name: 'Radar, North America', kind: 'overlay', enabled: true, available: true, source: 'eccc', sources: [{ source: 'eccc', coverage: [-170.32, 16.93, -50, 67.19], extent: 'coverage', time: { mode: 'dated', step: 'PT6M' } }] },
        air: { name: 'Air temperature', kind: 'field', enabled: false, available: true, source: 'eccc', sources: [{ source: 'eccc', time: { mode: 'forecast', step: 'PT1H' } }] },
        sea: { name: 'Sea temperature', kind: 'field', enabled: true, available: true, source: 'gibs', sources: [{ source: 'gibs', time: { mode: 'dated', step: 'P1D' } }] },
        keyed: { name: 'Keyed', kind: 'overlay', enabled: false, available: false, source: 'gibs', sources: [{ source: 'gibs', time: { mode: 'dated', step: 'P1D' } }] },
        user_box: { name: 'My box', kind: 'overlay', enabled: true, available: true, paused: true, user: true, source: 'mine', sources: [{ source: 'mine', coverage: [-10, -5.4, 20, 30], time: { mode: 'latest', step: 'PT10M' } }] },
    },
};
const status = { layers: { clouds: { in_use: true, last_fetch: 'A', next_fetch: 'B', frames: 2, bytes: 1.8 * MB }, radar: { in_use: false, frames: 0, bytes: 0 }, sea: { in_use: true, error: 'status 500' } } };

test('tiles: the layers that are on first, each group in the catalogue\'s order, with the filter\'s counts', () => {
    const all = layerTiles(catalogue, status);
    assert.deepEqual(all.on.map((t) => t.id), ['clouds', 'radar', 'sea', 'user_box']);
    assert.deepEqual(all.off.map((t) => t.id), ['air', 'keyed']);
    assert.deepEqual([all.total, all.enabled], [6, 4]);
    assert.deepEqual(all.counts, { all: 6, used: 1, idle: 1, field: 2, overlay: 4, forecast: 1, own: 1 });
    assert.deepEqual(Object.keys(all.counts), LAYER_FILTERS.map(([f]) => f));
    const radar = all.on[1];
    assert.deepEqual([radar.name, radar.provider, radar.kind, radar.forecast, radar.own], ['Radar, North America', 'Environment Canada', 'overlay', false, false]);
});

test('tiles: the filter and the search (name, id or provider; every word)', () => {
    const ids = (/** @type {any} */ choice) => { const t = layerTiles(catalogue, status, choice); return [...t.on, ...t.off].map((x) => x.id); };
    assert.deepEqual(ids({ filter: 'field' }), ['sea', 'air']);
    assert.deepEqual(ids({ filter: 'forecast' }), ['air']);
    assert.deepEqual(ids({ filter: 'own' }), ['user_box']);
    // by how it runs: a display shows it, or it is on and none does (a failed or paused layer is neither)
    assert.deepEqual(ids({ filter: 'used' }), ['clouds']);
    assert.deepEqual(ids({ filter: 'idle' }), ['radar']);
    assert.deepEqual(ids({ search: 'TEMP' }), ['sea', 'air']);
    assert.deepEqual(ids({ search: 'canada' }), ['radar', 'air'], 'by provider');
    assert.deepEqual(ids({ search: 'canada radar' }), ['radar'], 'every word');
    assert.deepEqual(ids({ search: 'user_' }), ['user_box'], 'by id');
    assert.deepEqual(ids({ search: 'ECCC' }), ['radar', 'air'], 'by the short name a console shows');
    assert.deepEqual(ids({ search: 'rain' }), ['radar'], 'by what people call it');
    assert.deepEqual(ids({ search: 'temp', filter: 'overlay' }), []);
    // the counts are of the filter alone, so a chip does not change as you type
    assert.equal(layerTiles(catalogue, status, { search: 'temp' }).counts.overlay, 4);
});

test('a tile\'s status word: what stops a layer first, then how it runs; a plain off layer says nothing', () => {
    const said = (/** @type {any} */ s) => [s.word, s.tone];
    assert.deepEqual(said(layerStatus(catalogue.layers.clouds, status.layers.clouds)), ['In use', 'ok']);
    // on, with no display showing it: the word says it is not used, and its sentence that nothing is fetched and how to fetch it
    const idle = layerStatus(catalogue.layers.radar, status.layers.radar);
    assert.deepEqual(said(idle), ['Not in use', 'idle']);
    assert.match(idle.hint, /no display shows it, so nothing is fetched.*Refresh/);
    assert.deepEqual(said(layerStatus(catalogue.layers.sea, status.layers.sea)), ['Fetch failed', 'warn']);
    assert.deepEqual(said(layerStatus(catalogue.layers.keyed)), ['Needs a key', 'warn']);
    assert.deepEqual(said(layerStatus(catalogue.layers.user_box)), ['Paused', 'warn']);
    assert.equal(layerStatus(catalogue.layers.air), null);
});

test('what a layer covers and the line under its name', () => {
    assert.equal(coverText(catalogue.layers.clouds), 'The globe');
    assert.equal(coverText(catalogue.layers.radar), '17°N to 67°N, 170°W to 50°W');
    assert.equal(coverText(catalogue.layers.user_box), '5°S to 30°N, 10°W to 20°E');
    assert.equal(coverText(catalogue.layers.sea), 'The globe');
    const tiles = layerTiles(catalogue, status);
    assert.equal(layerLine(tiles.on[1]), 'Overlay · Environment Canada · every 6 minutes');
    assert.equal(layerLine(tiles.off[0]), 'Field, forecast · Environment Canada · every 1 hour');
    assert.equal(durationText('P1DT12H'), '1 day 12 hours');
    assert.equal(feedOf(catalogue.layers.clouds).history, 'P1D');
});

test('the picked layer\'s facts: a layer that is off says what it covers; one that is on, its times, its cache and its requests', () => {
    const tiles = layerTiles(catalogue, status);
    const when = (/** @type {any} */ iso) => `at ${iso ?? '-'}`;
    assert.deepEqual(layerFacts(tiles.off[0], undefined, null, when), [{ label: 'Source', value: 'Environment Canada' }, { label: 'Covers', value: 'The globe' }]);
    const stats = {
        feed_fields: ['requests', 'bytes', 'stored', 'unchanged', 'failed'],
        feeds: { 'clouds|live': { last_day: [8, 3 * MB, 3, 5, 1] } },
        cache: [{ layer: 'clouds', source: 'live', frames: 2, bytes: 1.8 * MB, needs_frames: 9, needs_bytes: 8.1 * MB }],
    };
    assert.deepEqual(layerFacts(tiles.on[0], status.layers.clouds, stats, when), [
        { label: 'Source', value: 'Live cloud maps' }, { label: 'Last fetched', value: 'at A' }, { label: 'Next fetch', value: 'at B' }, { label: 'Covers', value: 'The globe' },
        { label: 'Pictures kept', value: '2 of 9' }, { label: 'Cache', value: '1.8 MB of about 8.1 MB' }, { label: 'Requests, 24 hours', value: '8 (1 failed)' },
    ]);
    // not shown by a display: nothing is due; without the counters (not an administrator) the status's own numbers
    assert.deepEqual(layerFacts(tiles.on[1], status.layers.radar, null, when).map((f) => f.value), ['Environment Canada', 'at -', 'When a display shows it', '17°N to 67°N, 170°W to 50°W', '0', '0 KB']);
});

test('a layer\'s own use chart: megabytes as bars, requests as a line; null when it asked for nothing', () => {
    const now = '2026-12-27T10:30:00Z', hour = Math.floor(Date.parse(now) / 3600000) * 3600;
    const stats = {
        now, feed_fields: ['requests', 'bytes', 'stored', 'unchanged', 'failed'],
        feeds: { 'clouds|live': { hours: [[hour - 3600, 4, 2 * MB, 1, 3, 0], [hour, 2, 0.5 * MB, 1, 1, 0]] }, 'radar|eccc': { hours: [] } },
    };
    const chart = layerChart(stats, 'clouds|live');
    assert.equal(chart?.series.length, 2);
    assert.deepEqual(chart?.series[0].data.slice(-2), [2, 0.5]);
    assert.deepEqual(chart?.series[1].data.slice(-2), [4, 2]);
    assert.equal(chart?.xAxis.data.length, 48);
    assert.equal(chart?.yAxis.length, 2);
    assert.equal(layerChart(stats, 'radar|eccc'), null);
    assert.equal(layerChart(stats, 'nothing|here'), null);
    assert.equal(layerChart(null, 'clouds|live'), null);
});

test('a feed\'s picture: its areas over the ground it covers, nothing stretched', () => {
    const square = (/** @type {number} */ lon, /** @type {number} */ lat) => [[[[lon, lat], [lon + 2, lat], [lon + 2, lat + 1], [lon, lat + 1], [lon, lat]]]];
    const areas = [{ severity: 3, shape: square(-80, 43) }, { severity: 1, shape: square(-123, 49) }, { shape: square(-60, 46) }, { severity: 9, shape: [[[[0, 0], [1, 1]]]] }];
    const picture = areaPicture(areas, [-145.27, 37.3, -48.11, 87.61]);
    const [west, south, east, north] = picture.box;
    // the box holds the coverage (below the pole) and has the picture's shape
    assert.ok(west <= -145.27 && east >= -48.11 && south <= 37.3 && north >= 85);
    assert.ok(Math.abs((east - west) / (north - south) - 2) < 0.01);
    assert.ok(west >= -180 && east <= 180 && south >= -90 && north <= 90);
    // one path per severity; a ring too short to be an area is left out
    assert.equal(picture.paths.length, 4);
    assert.match(picture.paths[3], /^M-80 -43L-78 -43L-78 -44L-80 -44L-80 -43Z$/);
    assert.match(picture.paths[1], /^M-123 -49/);
    assert.match(picture.paths[0], /^M-60 -46/);
    assert.equal(picture.paths[2], '');
    // the ground picture (the whole world) is placed behind the same box
    const [w, h] = picture.size.split(' ').map(parseFloat);
    assert.ok(Math.abs(w - 360 / (east - west) * 100) < 0.1 && Math.abs(h - 180 / (north - south) * 100) < 0.1);
    assert.match(picture.position, /^[\d.]+% [\d.]+%$/);
});

test('a feed\'s picture without a coverage box: the areas\' own bounds, then the world', () => {
    const picture = areaPicture([{ severity: 2, shape: [[[[10, 50], [14, 50], [14, 53], [10, 53], [10, 50]]]] }], 'global');
    const [west, south, east, north] = picture.box;
    assert.ok(west <= 8 && east >= 16 && south <= 48 && north >= 55 && east - west < 40);
    assert.deepEqual(areaPicture([], undefined).box, [-180, -90, 180, 90]);
    assert.deepEqual(areaPicture(null, null).paths, ['', '', '', '']);
});

test('a feed\'s picture thins a very large feed', () => {
    const ring = Array.from({ length: 3001 }, (_, i) => [-100 + Math.cos(i / 3000 * 2 * Math.PI) * 5, 50 + Math.sin(i / 3000 * 2 * Math.PI) * 5]);
    const areas = Array.from({ length: 10 }, () => ({ severity: 1, shape: [[ring]] }));
    const points = areaPicture(areas, [-145, 37, -48, 87]).paths[1].split('L').length;
    assert.ok(points < 7000, `drawn points: ${points}`);
});

test('what switching a layer off deletes: the pictures of every source it has had, not only the one in use', () => {
    const stats = { cache: [
        { layer: 'clouds', source: 'cloudy_marble', frames: 2, bytes: 200 },
        { layer: 'clouds', source: 'live_cloud_maps', frames: 9, bytes: 900 },
        { layer: 'wind', source: 'eccc', frames: 4, bytes: 400 }
    ] };
    assert.deepEqual(cachedOfLayer('clouds', { frames: 2, bytes: 200 }, stats), { frames: 11, bytes: 1100 });
    // the source in use holds nothing yet, the one before it does
    assert.deepEqual(cachedOfLayer('wind', { frames: 0, bytes: 0 }, stats), { frames: 4, bytes: 400 });
    // no usage figures: the status alone; neither: nothing
    assert.deepEqual(cachedOfLayer('clouds', { frames: 2, bytes: 200 }, null), { frames: 2, bytes: 200 });
    assert.deepEqual(cachedOfLayer('clouds', undefined, null), { frames: 0, bytes: 0 });
});
