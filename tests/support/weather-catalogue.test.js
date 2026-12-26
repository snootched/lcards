/**
 * The weather layer catalogue (custom_components/lcards/weather_layers/catalogue.json),
 * contract version 1: the shipped file passes its JSON Schema, and the rules a schema
 * cannot say hold too (every source exists, ids and aliases do not collide, the request
 * templates use known tokens, a forecast names its run). A user layer written in the same
 * format passes the same schema. No test here contacts a provider.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const read = (rel) => JSON.parse(readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8'));
const catalogue = read('../../custom_components/lcards/weather_layers/catalogue.json');
const schema = read('../../custom_components/lcards/weather_layers/catalogue.schema.json');
const userLayers = read('./fixtures/weather-user-layer.json');

const validate = new Ajv({ allErrors: true, strictTypes: false }).compile(schema);
const errors = (doc) => (validate(doc) ? [] : validate.errors.map((e) => `${e.instancePath} ${e.message}`));
const clone = (o) => JSON.parse(JSON.stringify(o));

const ROUTE_WORDS = ['frames', 'latest', 'catalogue', 'legend'];
const TOKENS = ['time', 'date', 'run', 'host', 'path', 'z', 'x', 'y'];
/** A layer's feeds: its `sources` list, or the layer itself when it has one source. */
const feeds = (layer) => layer.sources ?? [layer];
const tokensOf = (fetch) => [...JSON.stringify([fetch.url, fetch.params ?? {}]).matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

test('the shipped catalogue passes its schema', () => {
    assert.deepEqual(errors(catalogue), []);
    assert.equal(catalogue.contract, 1);
});

test('the built-in layers are present, the four proving ones each of a different time shape', () => {
    const L = catalogue.layers;
    assert.deepEqual(Object.keys(L).sort(), ['air_quality', 'air_temperature', 'cloud_forecast', 'clouds', 'dust', 'fires', 'lightning_canada', 'precipitation', 'precipitation_forecast', 'pressure', 'radar_north_america', 'radar_snow_north_america', 'sea_ice', 'sea_temperature', 'smoke', 'snow', 'true_colour', 'water_vapour', 'wave_height', 'wind']);
    assert.equal(feeds(L.clouds)[0].time.mode, 'latest');
    assert.equal(L.precipitation.time.mode, 'dated');
    assert.equal(L.radar_north_america.time.mode, 'dated');
    assert.ok(Array.isArray(L.radar_north_america.coverage), 'the radar layer covers a box');
    assert.equal(L.air_temperature.time.mode, 'forecast');
    // the second round (phase 9): the snow radar is the rain radar's twin, lightning is a box of its own
    assert.deepEqual([L.radar_snow_north_america.coverage, L.radar_snow_north_america.size, L.radar_snow_north_america.extent], [L.radar_north_america.coverage, L.radar_north_america.size, 'coverage']);
    assert.equal(L.lightning_canada.extent, 'coverage');
    for (const id of ['cloud_forecast', 'precipitation_forecast', 'wave_height']) assert.equal(L[id].time.mode, 'forecast', id);
});

for (const [label, doc] of [['catalogue', catalogue], ['user layer fixture', userLayers]]) {
    test(`${label}: every feed names a source that exists, and one is the default`, () => {
        for (const [id, layer] of Object.entries(doc.layers)) {
            for (const feed of feeds(layer)) assert.ok(doc.sources[feed.source], `${id}: source ${feed.source}`);
            assert.ok(feeds(layer).some((f) => !f.opt_in), `${id}: every source is opt-in, so none is the default`);
        }
    });

    test(`${label}: request templates use known tokens`, () => {
        for (const [id, layer] of Object.entries(doc.layers)) {
            for (const feed of feeds(layer)) {
                const used = tokensOf(feed.fetch);
                for (const t of used) assert.ok(TOKENS.includes(t), `${id}: unknown token {${t}}`);
                assert.ok(!(used.includes('time') && used.includes('date')), `${id}: {time} and {date} together`);
                const { mode } = feed.time;
                if (mode === 'latest') assert.ok(!used.includes('time') && !used.includes('date'), `${id}: a newest-only source takes no time`);
                else assert.ok(used.includes('time') || used.includes('date'), `${id}: a ${mode} source needs {time} or {date}`);
                assert.equal(used.includes('run'), mode === 'forecast', `${id}: {run} belongs to forecast layers, and every forecast layer names its run`);
                if (feed.fetch.type === 'xyz') for (const t of ['z', 'x', 'y']) assert.ok(used.includes(t), `${id}: tiles need {${t}}`);
            }
        }
    });

    test(`${label}: pictures are 2 to 1 (or the shape of their box) and boxes are west, south, east, north`, () => {
        for (const [id, layer] of Object.entries(doc.layers)) {
            for (const feed of feeds(layer)) {
                if (feed.extent === 'coverage') {
                    // the picture covers the box alone: square degrees, so the height follows from the box
                    const [w, s, e, n] = feed.coverage;
                    assert.ok(w < e, `${id}: a box with extent: coverage does not cross 180 degrees`);
                    assert.ok(Math.abs(feed.size[1] - feed.size[0] * (n - s) / (e - w)) <= 1, `${id}: size has the shape of the box`);
                } else {
                    assert.equal(feed.size[0], feed.size[1] * 2, `${id}: size`);
                }
                if (Array.isArray(feed.coverage)) {
                    const [w, s, e, n] = feed.coverage;
                    assert.ok(w < e && s < n && s >= -90 && n <= 90, `${id}: coverage box`);
                }
            }
        }
    });

    test(`${label}: no em dashes in the text people read`, () => {
        const text = JSON.stringify([Object.values(doc.sources).map((s) => [s.name, s.credit, s.credit_short]), Object.values(doc.layers).map((l) => l.name)]);
        assert.ok(!text.includes('\u2014'));
    });
}

test('built-in ids: no route words, no user_ prefix, and aliases collide with nothing', () => {
    const ids = Object.keys(catalogue.layers);
    const seen = new Set(ids);
    for (const id of ids) {
        assert.ok(!ROUTE_WORDS.includes(id), `${id} is a route word`);
        assert.ok(!id.startsWith('user_'), `${id}: user_ is kept for user layers`);
        for (const alias of catalogue.layers[id].aliases ?? []) {
            assert.ok(!seen.has(alias) && !ROUTE_WORDS.includes(alias) && !alias.startsWith('user_'), `${id}: alias ${alias}`);
            seen.add(alias);
        }
    }
    for (const id of Object.keys(catalogue.sources)) assert.ok(!id.startsWith('user_'), `source ${id}`);
});

test('the forecast layer names its run with the parameter the source reads', () => {
    // Environment and Climate Change Canada ignores a misspelt run parameter without an
    // error and answers with the newest run (reports: forecast run spike, 2026-12-24).
    const { params } = catalogue.layers.air_temperature.fetch;
    assert.equal(params.DIM_REFERENCE_TIME, '{run}');
    assert.ok(!('REFERENCE_TIME' in params));
});

test('credits are the providers\' own words', () => {
    const S = catalogue.sources;
    assert.equal(S.eccc.credit, 'Data Source: Environment and Climate Change Canada');
    assert.equal(S.nasa_gibs.credit, "We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).");
    assert.equal(S.live_cloud_maps.credit, 'Contains modified EUMETSAT data');
    assert.equal(S.live_cloud_maps.credit_short, 'Contains modified EUMETSAT data', 'EUMETSAT requires these words on the display');
    assert.equal(S.cloudy_marble.credit, 'Clouds: Cloudy Marble, from NOAA satellite data including imagery from EUMETSAT and the Japan Meteorological Agency.');
});

test('every source is credited on the docs About page, in its own words', () => {
    const page = readFileSync(fileURLToPath(new URL('../../doc/credits.md', import.meta.url)), 'utf8');
    const feeds = page.slice(page.indexOf('## Data Feeds'));
    for (const [id, s] of Object.entries(catalogue.sources)) {
        assert.ok(feeds.includes(s.credit), `${id}: credit text`);
        assert.ok(feeds.includes(s.url), `${id}: link`);
    }
    // and a layer's own credit, where it has one
    for (const [id, layer] of Object.entries(catalogue.layers)) for (const f of (layer.sources ?? [layer])) if (f.credit) assert.ok(feeds.includes(f.credit), `${id}: its own credit text`);
});

// Cloudy Marble may be a layer's own source (the maintainer, 26 December 2026: it moved to
// Cloudflare, so only its posted rules apply). Its rule: its credit line, plus the layer's own
// data source from its layer list for any layer but the clouds.
test('a Cloudy Marble layer other than the clouds names its own data source in its credit', () => {
    const own = Object.entries(catalogue.layers).flatMap(([id, layer]) => feeds(layer).filter((f) => f.source === 'cloudy_marble').map((f) => [id, f]));
    assert.deepEqual(own.map(([id]) => id).sort(), ['clouds', 'dust', 'smoke', 'snow', 'water_vapour']);
    for (const [id, feed] of own) {
        if (id === 'clouds') { assert.equal(feed.opt_in, true, 'for clouds it stays a choice beside Live cloud maps'); continue; }
        assert.match(feed.credit, /^[A-Z][a-z ]+: Cloudy Marble, from NOAA.+\.$/, id);
        assert.equal(feed.credit_short, feed.credit.replace(/^[^:]+: /, '').replace(/\.$/, ''), id);
        assert.ok(feed.credit_short.length <= 120, id);
    }
    // the sources as its layer list gives them (clouds.duotronic.dev/images/layers.json, read 26 December 2026)
    assert.equal(catalogue.layers.snow.credit, 'Snow cover: Cloudy Marble, from NOAA-20/21 VIIRS via NASA GIBS.');
    assert.equal(catalogue.layers.smoke.credit, 'Smoke: Cloudy Marble, from NOAA GEFS-Aerosols, 0.25 degree.');
});

test('a user layer in the same format passes the schema, with user_ ids', () => {
    assert.deepEqual(errors(userLayers), []);
    for (const id of [...Object.keys(userLayers.layers), ...Object.keys(userLayers.sources)]) assert.ok(id.startsWith('user_'), id);
    const [layer] = Object.values(userLayers.layers);
    assert.ok(catalogue.layers[layer.replaces], 'replaces names a built-in layer');
});

test('the schema refuses what it should', () => {
    const bad = (label, change) => {
        const doc = clone(catalogue);
        change(doc);
        assert.notDeepEqual(errors(doc), [], label);
    };
    bad('a misspelt field', (d) => { d.layers.precipitation.refrsh = 60; });
    bad('a route word as an id', (d) => { d.layers.latest = d.layers.precipitation; });
    bad('a hyphen in an id', (d) => { d.layers['sea-temperature'] = d.layers.precipitation; });
    bad('an http address', (d) => { d.layers.precipitation.fetch.url = 'http://example.org/wms'; });
    bad('a WMS feed with no version', (d) => { delete d.layers.precipitation.fetch.version; });
    bad('a forecast with no run spacing', (d) => { delete d.layers.air_temperature.time.run_step; });
    bad('a dated layer with no way to know the newest time', (d) => { delete d.layers.precipitation.time.lag; });
    bad('both a source and a sources list', (d) => { d.layers.precipitation.sources = d.layers.clouds.sources; });
    bad('a sources entry with no size', (d) => { delete d.layers.clouds.sources[0].size; });
    bad('a duration that is not one', (d) => { d.layers.precipitation.time.step = '30m'; });
    bad('a fetch time on a source that only knows its fetch time, called observed', (d) => { d.layers.clouds.sources[0].time.basis = 'observed'; });
    bad('a credit left empty', (d) => { d.sources.eccc.credit = ''; });
    bad('another contract version', (d) => { d.contract = 2; });
});
