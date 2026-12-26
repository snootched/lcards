/**
 * geo_locations (src/core/astrometrics/overlays/geo-feed.js, geo-locations.js): the list
 * Home Assistant sends for the card's template, which entities are drawn, and the feed
 * over a connection. The template itself was run on a real Home Assistant
 * (tests/ha/astro-geo.spec.js does it on every Layer C run); here the fake one answers
 * in the same format (tests/helpers/sample-geo.js).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GEO_TEMPLATE, GEO_MOST, readGeo, geoSources, createGeoFeed } from '../../src/core/astrometrics/overlays/geo-feed.js';
import { chooseGeo } from '../../src/core/astrometrics/overlays/geo-locations.js';
import { sampleGeoStates, geoRows, isGeoTemplate } from '../helpers/sample-geo.js';
import { makeStates } from '../helpers/fake-hass.js';

test('the list reads back: rows that are not a place are left out, a name keeps its bars', () => {
    assert.deepEqual(readGeo('geo:geo_location.a|43.5|-73.25|1798279380|blitzortung|Strike / 3\ngeo_location.b|-12|140|1798279000||A|B'), [
        { id: 'geo_location.a', lat: 43.5, lon: -73.25, time: 1798279380, source: 'blitzortung', name: 'Strike / 3' },
        { id: 'geo_location.b', lat: -12, lon: 140, time: 1798279000, source: '', name: 'A|B' },
    ]);
    assert.deepEqual(readGeo('geo:'), []);
    assert.deepEqual(readGeo('geo:x|abc|1|2|s|n\ny|95|1|2|s|n\n|1|2|3|s|n\nz||2|3|s|n'), []);
    // not our answer (an error text, nothing yet)
    assert.deepEqual(readGeo(''), []);
    assert.deepEqual(readGeo('(template: boom)'), []);
    assert.deepEqual(readGeo(undefined), []);
});

test('source is one name, a list or nothing', () => {
    assert.deepEqual(geoSources('blitzortung'), ['blitzortung']);
    assert.deepEqual(geoSources(['usgs', ' gdacs ', 'usgs', '']), ['gdacs', 'usgs']);
    assert.deepEqual(geoSources(undefined), []);
    assert.deepEqual(geoSources(''), []);
});

test('the template asks for what the reader reads, and the fake Home Assistant answers the same way', () => {
    assert.ok(isGeoTemplate({ template: GEO_TEMPLATE }));
    for (const word of ['sources', 'max', 'latitude', 'longitude', 'publication_date', 'a.time', 'from_date', "join('|')"]) assert.ok(GEO_TEMPLATE.includes(word), word);
    const states = makeStates(sampleGeoStates(Date.UTC(2026, 11, 26, 12)));
    const all = readGeo(geoRows(states, { sources: [], max: 1000 }));
    assert.equal(all.length, 68);
    const strikes = readGeo(geoRows(states, { sources: ['sample_lightning'], max: 1000 }));
    assert.equal(strikes.length, 60);
    assert.ok(strikes.every((g) => g.source === 'sample_lightning' && g.id.startsWith('geo_location.sample_strike_')));
    // newest first, and the most is kept
    assert.equal(strikes[0].id, 'geo_location.sample_strike_1');
    assert.equal(readGeo(geoRows(states, { sources: ['sample_lightning'], max: 5 })).length, 5);
    // an event that only says when it began (GDACS) is as old as that
    const began = makeStates({ 'geo_location.flood': { state: '10', attributes: { latitude: 1, longitude: 2, source: 'gdacs', friendly_name: 'Flood', from_date: '2026-12-20T00:00:00+00:00' } } });
    assert.equal(readGeo(geoRows(began))[0].time, Date.UTC(2026, 11, 20) / 1000);
    // an earthquake's time is its own, not when the entity changed
    const quake = readGeo(geoRows(states, { sources: ['sample_earthquakes'], max: 10 }))[0];
    assert.equal(quake.time, Date.UTC(2026, 11, 26, 12) / 1000 - 20 * 60);
});

test('the newest are drawn, none older than max_age, and the newest few are named', () => {
    const list = [10, 50, 30, 400, 20].map((age, i) => ({ id: `g${i}`, lat: 0, lon: 0, time: 1000 - age, source: 's', name: `n${i}` }));
    const ids = (/** @type {any[]} */ l) => l.map((g) => g.id);
    let got = chooseGeo(list, { max: 10, maxAge: 0, labels: 2, now: 1000 });
    assert.deepEqual(ids(got.drawn), ['g0', 'g4', 'g2', 'g1', 'g3']);
    assert.deepEqual(ids(got.named), ['g0', 'g4']);
    got = chooseGeo(list, { max: 2, maxAge: 0, labels: 5, now: 1000 });
    assert.deepEqual(ids(got.drawn), ['g0', 'g4']);
    assert.deepEqual(ids(got.named), ['g0', 'g4']);
    got = chooseGeo(list, { max: 10, maxAge: 60, labels: 0, now: 1000 });
    assert.deepEqual(ids(got.drawn), ['g0', 'g4', 'g2', 'g1']);
    assert.deepEqual(got.named, []);
});

test('the feed: one subscription per set, a changed list is handed on, and it waits for Home Assistant', async () => {
    /** @type {{ cb: Function, message: any, ended: boolean }[]} */
    const subs = [];
    const connection = {
        subscribeMessage: async (/** @type {Function} */ cb, /** @type {any} */ message) => {
            const sub = { cb, message, ended: false };
            subs.push(sub);
            queueMicrotask(() => cb({ result: 'geo:geo_location.a|1|2|100|s|A' }));
            return () => { sub.ended = true; };
        },
    };
    /** @type {any} */
    let hass = null;
    const feed = createGeoFeed(() => hass);
    /** @type {any[][]} */
    const seen = [];
    const stop = feed.watch({ sources: ['s'], max: 5000 }, (list) => seen.push(list));
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(subs.length, 0, 'nothing is asked before Home Assistant is there');
    hass = { connection };
    feed.connect?.();
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(subs.length, 1);
    assert.deepEqual(subs[0].message, { type: 'render_template', template: GEO_TEMPLATE, variables: { sources: ['s'], max: GEO_MOST } });
    assert.deepEqual(seen.map((l) => l.map((g) => g.id)), [['geo_location.a']]);
    // a second watcher of the same set shares the subscription
    const stopTwo = feed.watch({ sources: ['s'], max: 5000 }, () => {});
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(subs.length, 1);
    subs[0].cb({ result: 'geo:geo_location.a|1|2|100|s|A\ngeo_location.b|3|4|200|s|B' });
    await new Promise((r) => setTimeout(r, 5));
    assert.deepEqual(seen.at(-1).map((g) => g.id), ['geo_location.a', 'geo_location.b']);
    // the same list again is not news
    const count = seen.length;
    subs[0].cb({ result: 'geo:geo_location.a|1|2|100|s|A\ngeo_location.b|3|4|200|s|B' });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(seen.length, count);
    stop();
    stopTwo();
    subs[0].cb({ result: 'geo:' });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(seen.length, count, 'a stopped watch hears nothing');
});
