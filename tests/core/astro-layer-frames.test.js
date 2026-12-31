/**
 * Catalogue layers, the pure part (src/core/astrometrics/layers/frames.js): which frame a
 * layer shows for a time, and what its source tag says; the layer list with `layer` and
 * `time`; and the weather layer service against a scripted connection.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickFrame, renewal, nearerHour, isoDuration, layerTime, isStale, tagLine, tagStatus, tagTime, tagRun, isoTime, aheadWant, LOOK_AHEAD, MOVING_RATE } from '../../src/core/astrometrics/layers/frames.js';
import { normalizeLayers } from '../../src/core/astrometrics/layers/layer-list.js';
import { layerIds, catalogueLayers, catalogueLayerId } from '../../src/core/astrometrics/names.js';
import { SphereGeometry } from 'three';
import { sphereLayers } from '../../src/core/astrometrics/layers/sphere-layers.js';
import { WeatherLayerService, cleanLayerId } from '../../src/core/services/WeatherLayerService.js';

const T = (text) => Date.parse(text);
const list = (times, offered = {}) => ({ frames: times.map((time) => ({ time, empty: false })), offered });
const RAIN = { mode: 'dated', step: 'PT30M', lag: 'PT8H', max_gap: 'PT1H' };

test('durations and layer times', () => {
    assert.deepEqual(['PT6H', 'P1D', 'PT30M', 'P1DT12H', 'P', '6h', null].map(isoDuration), [21600, 86400, 1800, 129600, null, null, null]);
    assert.equal(layerTime(undefined), 'clock');
    assert.equal(layerTime('clock'), 'clock');
    assert.equal(layerTime('latest'), 'latest');
    assert.equal(layerTime('2026-12-23T12:00Z'), T('2026-12-23T12:00:00Z'));
    assert.equal(layerTime('next tuesday'), 'clock');
    assert.equal(isoTime(T('2026-12-23T12:00:00.750Z')), '2026-12-23T12:00:00Z');
});

test('pick: the newest frame at or before the time, within max_gap', () => {
    const frames = list(['2026-12-24T09:00:00Z', '2026-12-24T09:30:00Z', '2026-12-24T10:00:00Z'], { from: '2026-12-21T10:00:00Z', to: '2026-12-24T10:00:00Z' });
    assert.deepEqual(pickFrame(frames, RAIN, T('2026-12-24T09:45:00Z')), { state: 'ok', key: '2026-12-24T09:30:00Z', ask: '2026-12-24T09:30:00Z' });
    assert.equal(pickFrame(frames, RAIN, T('2026-12-24T10:00:00Z')).key, '2026-12-24T10:00:00Z');
    const now = T('2026-12-24T18:00:00Z');
    // an hour past the newest is still inside max_gap
    assert.equal(pickFrame(frames, RAIN, T('2026-12-24T11:00:00Z'), now).key, '2026-12-24T10:00:00Z');
    // the source runs eight hours behind: up to the present its newest frame stands (the tag says how old)
    assert.equal(pickFrame(frames, RAIN, T('2026-12-24T13:00:00Z'), now).key, '2026-12-24T10:00:00Z');
    assert.equal(pickFrame(frames, RAIN, now, now).key, '2026-12-24T10:00:00Z');
    // but not for a time in the future, and an older frame never stands in across a gap
    assert.equal(pickFrame(frames, RAIN, T('2026-12-25T13:00:00Z'), now).state, 'nodata');
    const gappy = list(['2026-12-24T06:00:00Z', '2026-12-24T10:00:00Z'], { from: '2026-12-24T06:00:00Z', to: '2026-12-24T06:00:00Z' });
    assert.equal(pickFrame(gappy, RAIN, T('2026-12-24T08:30:00Z'), now).state, 'nodata');
    assert.equal(pickFrame(frames, RAIN, 'latest').key, '2026-12-24T10:00:00Z');
    // not read yet
    assert.deepEqual(pickFrame(null, RAIN, 0), { state: 'loading', key: null, ask: null });
});

test('pick: a time the cache lacks is asked for only when the source offers it', () => {
    const frames = list(['2026-12-24T10:00:00Z'], { from: '2026-12-21T10:00:00Z', to: '2026-12-24T10:00:00Z' });
    // a day back: offered, not cached
    // (asked for by the layer's step: a clock that runs on does not make a new request every second)
    assert.deepEqual(pickFrame(frames, RAIN, T('2026-12-23T10:10:00Z')), { state: 'loading', key: null, ask: '2026-12-23T10:00:00Z' });
    assert.equal(pickFrame(frames, RAIN, T('2026-12-23T10:29:59Z')).ask, '2026-12-23T10:00:00Z');
    assert.equal(pickFrame(frames, RAIN, T('2026-12-23T10:30:00Z')).ask, '2026-12-23T10:30:00Z');
    // a week back: past what the source keeps
    assert.deepEqual(pickFrame(frames, RAIN, T('2026-12-17T10:00:00Z')), { state: 'nodata', key: null, ask: null });
    // a forecast ahead
    const air = { mode: 'forecast', step: 'PT1H', max_gap: 'PT3H' };
    const forecast = list(['2026-12-24T18:00:00Z'], { from: '2026-12-23T00:00:00Z', to: '2027-01-03T12:00:00Z' });
    assert.equal(pickFrame(forecast, air, T('2026-12-26T00:00:00Z')).ask, '2026-12-26T00:00:00Z');
    assert.equal(pickFrame(forecast, air, T('2027-02-01T00:00:00Z')).state, 'nodata');
    // a forecast's cached frame never stands in for a later hour: that hour is asked for
    assert.equal(pickFrame(forecast, air, T('2026-12-24T23:00:00Z'), T('2026-12-25T00:00:00Z')).ask, '2026-12-24T23:00:00Z');
    // an empty frame is never chosen; with nothing else fetched yet the layer is still loading its first frame
    const empty = { frames: [{ time: '2026-12-24T10:00:00Z', empty: true }], offered: {} };
    assert.deepEqual(pickFrame(empty, RAIN, T('2026-12-24T10:00:00Z')), { state: 'loading', key: null, ask: 'latest' });
    // a layer that has just come into use, before the server has fetched anything or read what the source offers
    assert.deepEqual(pickFrame(list([], { from: null, to: null }), air, T('2026-12-24T18:30:00Z')), { state: 'loading', key: null, ask: 'latest' });
});

test('a newer run: the shown frame is loaded again once the list has it, and asked for while only other hours do', () => {
    const now = T('2026-12-26T06:10:00Z'), A = '2026-12-25T12:00:00Z', B = '2026-12-26T00:00:00Z';
    const runs = (/** @type {Record<string, string | null>} */ o) => ({ frames: Object.entries(o).map(([time, run]) => ({ time, run })) });
    const hour = '2026-12-26T06:00:00Z', ahead = '2026-12-27T06:00:00Z';
    assert.equal(renewal(runs({ [hour]: A, [ahead]: A }), ahead, A, now), null, 'one run: nothing to do');
    assert.equal(renewal(runs({ [hour]: B, [ahead]: A }), ahead, A, now), 'ask');
    assert.equal(renewal(runs({ [hour]: B, [ahead]: B }), ahead, A, now), 'load');
    assert.equal(renewal(runs({ [hour]: B, [ahead]: B }), ahead, B, now), null);
    // an hour that has passed keeps the run it was shown with; the hour now is the schedule's own work
    assert.equal(renewal(runs({ [hour]: B, '2026-12-26T03:00:00Z': A }), '2026-12-26T03:00:00Z', A, now), null);
    // a layer with no runs, a frame that left the list, no list
    assert.equal(renewal(runs({ [hour]: null }), hour, null, now), null);
    assert.equal(renewal(runs({ [hour]: B }), ahead, A, now), null);
    assert.equal(renewal(null, ahead, A, now), null);
});

test('a frame received again at the same time (a day\'s picture that fills in) is loaded again', () => {
    const now = T('2026-12-26T18:10:00Z'), day = '2026-12-26T00:00:00Z';
    const list = (/** @type {string} */ fetched) => ({ frames: [{ time: day, run: null, fetched }] });
    assert.equal(renewal(list('2026-12-26T06:00:05Z'), day, null, now, '2026-12-26T06:00:05Z'), null, 'the picture shown is the one the list has');
    assert.equal(renewal(list('2026-12-26T12:00:09Z'), day, null, now, '2026-12-26T06:00:05Z'), 'load');
    // never backwards, and nothing to compare without either time (an older integration sends none with the picture)
    assert.equal(renewal(list('2026-12-26T06:00:05Z'), day, null, now, '2026-12-26T12:00:09Z'), null);
    assert.equal(renewal(list('2026-12-26T12:00:09Z'), day, null, now, null), null);
    assert.equal(renewal({ frames: [{ time: day, run: null }] }, day, null, now, '2026-12-26T06:00:05Z'), null);
});

test('pick: a newest-only source has no gap limit, and its first picture is on the way', () => {
    const clouds = { mode: 'latest', step: 'PT3H' };
    const frames = list(['2026-12-23T12:00:00Z', '2026-12-24T09:00:00Z'], { from: null, to: null });
    assert.equal(pickFrame(frames, clouds, T('2026-12-24T23:00:00Z')).key, '2026-12-24T09:00:00Z');
    assert.equal(pickFrame(frames, clouds, T('2026-12-23T18:00:00Z')).key, '2026-12-23T12:00:00Z');
    // before the cache began there is nothing
    assert.equal(pickFrame(frames, clouds, T('2026-12-01T00:00:00Z')).state, 'nodata');
    assert.deepEqual(pickFrame(list([]), clouds, T('2026-12-24T23:00:00Z')), { state: 'loading', key: null, ask: 'latest' });
    assert.deepEqual(pickFrame(list([]), clouds, 'latest'), { state: 'loading', key: null, ask: 'latest' });
});

test('source tags: the contract\'s lines', () => {
    const base = { id: 'x', layer: 'x', source: null, stale: false };
    assert.equal(tagLine({ ...base, name: 'Precipitation rate', credit: 'NASA GIBS', state: 'ok', dataTime: '2026-12-23T14:30:00Z', basis: 'observed', run: null }, true), 'NASA GIBS · PRECIPITATION RATE · 23 DEC 14:30');
    assert.equal(tagLine({ ...base, name: 'Air temperature', credit: 'Environment and Climate Change Canada', state: 'ok', dataTime: '2026-12-25T12:00:00Z', basis: 'valid', run: '2026-12-24T00:00:00Z' }, true),
        'ENVIRONMENT AND CLIMATE CHANGE CANADA · AIR TEMPERATURE · 25 DEC 12:00 · RUN 24 DEC 00Z');
    assert.equal(tagLine({ ...base, name: 'Clouds', credit: 'Contains modified EUMETSAT data', state: 'ok', dataTime: '2026-12-23T15:10:00Z', basis: 'fetched', run: null }, true), 'CONTAINS MODIFIED EUMETSAT DATA · CLOUDS · RECEIVED 23 DEC 15:10');
    const rain = { ...base, name: 'Rain', credit: 'NASA GIBS', dataTime: '2026-12-23T14:30:00Z', basis: 'observed', run: null };
    assert.equal(tagLine({ ...rain, state: 'ok', stale: true }, true), 'NASA GIBS · RAIN · 23 DEC 14:30 · STALE');
    assert.equal(tagLine({ ...rain, state: 'loading' }, true), 'NASA GIBS · RAIN · 23 DEC 14:30 · LOADING');
    assert.equal(tagLine({ ...rain, state: 'loading', dataTime: null }, true), 'NASA GIBS · RAIN · LOADING');
    assert.equal(tagLine({ ...rain, state: 'nodata', dataTime: null }, true), 'NASA GIBS · RAIN · NO DATA');
    // held: the last picture's own time, and HELD
    assert.match(tagLine({ ...rain, state: 'held' }, true), /^NASA GIBS · RAIN · .+ · HELD$/);
    assert.equal(tagLine({ ...rain, state: 'noservice', credit: '' }, true), 'RAIN · NO SERVICE');
    // what a tag says about its data alone (a console key, the credits panel): the line without the credit and the name
    assert.equal(tagStatus({ ...rain, state: 'ok' }, true), '23 DEC 14:30');
    assert.equal(tagStatus({ ...rain, state: 'held' }, true), '23 DEC 14:30 · HELD');
    assert.equal(tagStatus({ ...rain, state: 'loading', dataTime: null }, true), 'LOADING');
    assert.equal(tagStatus({ ...rain, state: 'ok', dataTime: null }, true), '');
    assert.equal(tagLine({ ...rain, state: 'off' }, true), 'NASA GIBS · RAIN · NOT ENABLED');
    assert.equal(tagTime('nope'), '');
    assert.equal(tagRun('2026-12-24T12:00:00Z'), '24 DEC 12Z');
    // stale: older than twice the step plus the delay (half-hourly, eight hours behind: nine hours)
    assert.equal(isStale(RAIN, '2026-12-24T10:00:00Z', T('2026-12-24T18:59:00Z')), false);
    assert.equal(isStale(RAIN, '2026-12-24T10:00:00Z', T('2026-12-24T19:01:00Z')), true);
    assert.equal(isStale({}, '2026-12-24T10:00:00Z', T('2027-01-01T00:00:00Z')), false);
});

test('the layer list: a catalogue layer has no pictures of its own, and its id is the layer it shows', () => {
    const cfg = [
        { layer: 'clouds' },
        { layer: 'Sea-Temperature', time: 'latest', opacity: 0.4 },
        { id: 'mine', src: '/local/a.png', layer: 'clouds' },
        { layer: 'air_temperature', time: '2026-12-25T12:00Z', visible: { when: { key: 'x' } } },
        { layer: 'clouds' },
        { layer: '' },
    ];
    assert.deepEqual(layerIds(cfg), ['clouds', 'sea_temperature', 'mine', 'air_temperature', 'clouds', 'layer#6']);
    const defs = normalizeLayers(cfg);
    assert.deepEqual(defs.map((d) => [d.id, d.layer, d.time, d.opacity, d.visible, d.frames.length]), [
        ['clouds', 'clouds', 'clock', null, true, 0],                 // no opacity: the catalogue's own
        ['sea_temperature', 'sea_temperature', 'latest', 0.4, true, 0],
        ['mine', null, 'clock', 1, true, 1],                           // a picture of the user's own wins over layer
        ['air_temperature', 'air_temperature', T('2026-12-25T12:00:00Z'), null, false, 0],
        // (the second unnamed clouds has the first one's id and is left out, as is the entry with nothing)
    ]);
    assert.equal(catalogueLayerId(' Radar-North-America '), 'radar_north_america');
    assert.deepEqual(catalogueLayers({ objects: [{ type: 'sphere', layers: cfg }, { type: 'sphere', layers: [{ src: 'x' }] }, { type: 'grid' }] }), ['clouds', 'sea_temperature', 'air_temperature']);
    assert.deepEqual(catalogueLayers({ objects: [{ type: 'sphere', layers: [{ src: 'x' }] }] }), []);
});

// ── The service ─────────────────────────────────────────────────────────────

const CATALOGUE = {
    contract: 1,
    sources: { eccc: { name: 'Environment and Climate Change Canada', credit_short: 'Environment and Climate Change Canada' }, nasa: { name: 'NASA GIBS', credit_short: 'NASA GIBS' } },
    layers: {
        precipitation: { name: 'Precipitation rate', kind: 'overlay', aliases: ['rain'], default_opacity: 1, enabled: true, available: true, source: 'nasa', sources: [{ source: 'nasa', time: RAIN, refresh: 1800, size: [2048, 1024] }] },
        clouds: { name: 'Clouds', kind: 'overlay', aliases: [], enabled: false, available: true, source: 'b', sources: [{ source: 'a', time: { mode: 'latest' } }, { source: 'b', time: { mode: 'latest', step: 'PT3H' }, refresh: 10800 }] },
    },
};

function scripted({ capabilities = ['weather_layers'] } = {}) {
    const sent = [];
    const subs = [];
    const fetched = [];
    const state = { frames: { precipitation: { layer: 'precipitation', offered: {}, frames: [{ time: '2026-12-24T10:00:00Z' }] } }, reply: null };
    const hass = {
        connection: {
            async sendMessagePromise(msg) {
                sent.push(msg);
                if (msg.type === 'lcards/weather/catalogue') return structuredClone(CATALOGUE);
                if (msg.type === 'lcards/weather/frames') { if (!state.frames[msg.layer]) throw new Error('not_found'); return structuredClone(state.frames[msg.layer]); }
                if (msg.type === 'lcards/weather/areas' && state.feeds) return { feeds: structuredClone(state.feeds) };
                throw new Error(`unexpected ${msg.type}`);
            },
            async subscribeMessage(_cb, msg) {
                const sub = { layers: msg.layers, open: true };
                subs.push(sub);
                return () => { sub.open = false; };
            },
        },
        async fetchWithAuth(url, init) { fetched.push(url); state.init = init; return state.reply; },
    };
    const service = new WeatherLayerService({ integration: () => ({ capabilities: new Set(capabilities) }), hass: () => hass });
    return { service, sent, subs, fetched, state };
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

test('the service: the catalogue once, a layer by id, alias or hyphen form, with the feed of the source in use', async () => {
    const { service, sent } = scripted();
    assert.equal(service.layer('rain'), null, 'nothing before the catalogue is read');
    await service.catalogue();
    await service.catalogue();
    assert.equal(sent.filter((m) => m.type === 'lcards/weather/catalogue').length, 1);
    assert.equal(service.resolve('Rain'), 'precipitation');
    assert.equal(service.resolve('nope'), null);
    const rain = service.layer('rain');
    assert.deepEqual([rain.id, rain.name, rain.enabled, rain.source, rain.credit.credit_short, rain.time.max_gap, rain.default_opacity], ['precipitation', 'Precipitation rate', true, 'nasa', 'NASA GIBS', 'PT1H', 1]);
    // the chosen source's feed, not the first listed
    assert.deepEqual([service.layer('clouds').time.step, service.layer('clouds').enabled], ['PT3H', false]);
    assert.equal(cleanLayerId(' Sea-Temperature '), 'sea_temperature');
});

test('the service: watching holds one subscription for every layer shown, replaced when the set changes', async () => {
    const { service, subs, sent, state } = scripted();
    let told = 0;
    const stopRain = service.watch('rain', () => { told++; });
    await tick();
    assert.deepEqual(subs.map((s) => [s.layers, s.open]), [[['rain'], true]]);
    assert.ok(told >= 1, 'the watcher hears once the frame list is in');
    assert.deepEqual(service.frames('rain').frames, [{ time: '2026-12-24T10:00:00Z' }]);
    const stopClouds = service.watch('clouds', () => {});
    await tick();
    assert.deepEqual(subs.map((s) => [s.layers, s.open]), [[['rain'], false], [['clouds', 'rain'], true]]);
    // a new frame is stored: the list is read again and the watcher told
    state.frames.precipitation.frames.push({ time: '2026-12-24T10:30:00Z' });
    const before = told;
    service.handleEvent({ action: 'weather_frame', layer: 'precipitation', time: '2026-12-24T10:30:00Z' });
    await tick();
    assert.equal(service.frames('rain').frames.length, 2);
    assert.ok(told > before);
    // settings changed: the catalogue is read again
    service.handleEvent({ action: 'weather_settings' });
    await tick();
    assert.equal(sent.filter((m) => m.type === 'lcards/weather/catalogue').length, 2);
    stopRain(); stopClouds();
    await tick();
    assert.equal(subs.filter((s) => s.open).length, 0, 'nothing watched: no subscription left open');
});

test('the service: a frame is what the endpoint said, never a guess', async () => {
    const { service, fetched, state } = scripted();
    await service.catalogue();
    const reply = (status, headers = {}) => ({ status, headers: new Map(Object.entries(headers)), blob: async () => 'PICTURE' });
    state.reply = reply(200, { 'X-LCARdS-Data-Time': '2026-12-24T09:30:00Z', 'X-LCARdS-Time-Basis': 'observed', 'X-LCARdS-Source': 'nasa' });
    assert.deepEqual(await service.loadFrame('rain', '2026-12-24T09:45:00Z', 1024), { status: 'ok', blob: 'PICTURE', dataTime: '2026-12-24T09:30:00Z', basis: 'observed', run: undefined, fetched: null, source: 'nasa', extent: null });
    // when the integration received it (a day's picture is received again while the day fills in)
    state.reply = reply(200, { 'X-LCARdS-Data-Time': '2026-12-24T00:00:00Z', 'X-LCARdS-Fetched': '2026-12-24T12:00:09Z' });
    assert.equal((await service.loadFrame('rain', '2026-12-24T09:45:00Z', 1024)).fetched, '2026-12-24T12:00:09Z');
    fetched.pop();
    // a picture of a box says which box, and the card places it there
    state.reply = reply(200, { 'X-LCARdS-Data-Time': '2026-12-24T09:30:00Z', 'X-LCARdS-Extent': '-170.32,16.93,-50,67.19' });
    assert.deepEqual((await service.loadFrame('rain', '2026-12-24T09:45:00Z', 2048)).extent, [-170.32, 16.93, -50, 67.19]);
    assert.match(fetched.pop(), /\?size=2048$/);
    assert.equal(fetched[0], '/api/lcards/weather/precipitation/2026-12-24T09%3A45%3A00Z?size=1024');
    state.reply = reply(200, { 'X-LCARdS-Data-Time': '2026-12-24T10:00:00Z', 'X-LCARdS-Run': '2026-12-24T00:00:00Z' });
    assert.equal((await service.loadFrame('precipitation', null, 999)).run, '2026-12-24T00:00:00Z');
    assert.equal(fetched[1], '/api/lcards/weather/precipitation/latest', 'the newest; an odd width is not sent');
    // a frame replaced by a newer run is asked for past the browser's own copy (a frame may be kept for its refresh)
    await service.loadFrame('precipitation', '2026-12-24T10:00:00Z', undefined, { fresh: true });
    assert.equal(state.init?.cache, 'no-cache');
    state.reply = reply(503, { 'Retry-After': '10' });
    assert.deepEqual(await service.loadFrame('rain', '2026-12-26T00:00:00Z'), { status: 'fetching', retryAfter: 10 });
    state.reply = reply(404, { 'X-LCARdS-Nearest': '2026-12-24T10:00:00Z' });
    assert.deepEqual(await service.loadFrame('rain', '2020-01-01T00:00:00Z'), { status: 'none', nearest: '2026-12-24T10:00:00Z' });
    state.reply = reply(409);
    assert.deepEqual(await service.loadFrame('rain', null), { status: 'disabled' });
    state.reply = reply(500);
    assert.deepEqual(await service.loadFrame('rain', null), { status: 'error' });
});

test('the service: a frame the cache lacks is asked for over the websocket, not by loading it', async () => {
    const { service, sent, fetched } = scripted();
    await service.catalogue();
    const reply = { state: 'fetching' };
    const connection = /** @type {any} */ (service)._getHass().connection;
    const send = connection.sendMessagePromise;
    connection.sendMessagePromise = async (/** @type {any} */ msg) => (msg.type === 'lcards/weather/request' ? (sent.push(msg), { ...reply }) : send(msg));
    assert.equal(await service.requestFrame('rain', '2026-12-26T00:00:00Z'), 'fetching');
    assert.deepEqual(sent.at(-1), { type: 'lcards/weather/request', layer: 'precipitation', time: '2026-12-26T00:00:00Z' });
    reply.state = 'none';
    assert.equal(await service.requestFrame('rain', null), 'none');
    assert.deepEqual(sent.at(-1), { type: 'lcards/weather/request', layer: 'precipitation' });
    reply.state = 'odd';
    assert.equal(await service.requestFrame('rain', null), 'error');
    assert.equal(fetched.length, 0, 'no HTTP request, so nothing for the browser to log');
});

test('the service: without the weather_layers capability nothing is asked for', async () => {
    const { service, sent, subs, fetched } = scripted({ capabilities: ['console_state'] });
    assert.equal(service.available, false);
    service.watch('clouds', () => {});
    await tick();
    assert.equal(await service.catalogue(), null);
    assert.deepEqual(await service.loadFrame('clouds', null), { status: 'error' });
    assert.deepEqual([sent.length, subs.length, fetched.length], [0, 0, 0]);
});

test('aheadWant: where a moving date next changes the frame, so it can be made ready first', () => {
  const H = 3600e3;
  const T = Date.UTC(2026, 11, 25, 0);
  const iso = (/** @type {number} */ ms) => new Date(ms).toISOString().replace('.000Z', 'Z');
  const time = { mode: 'forecast', step: 'PT1H', max_gap: 'PT3H' };
  const list = { frames: [{ time: iso(T) }, { time: iso(T + 3 * H) }, { time: iso(T + 12 * H) }] };
  const play = 4 * H / 1000; // an hour of timeline every 250 ms
  // still, or live: nothing to make ready
  assert.equal(aheadWant(list, time, T + H, 1), null);
  assert.equal(aheadWant(list, time, T + H, MOVING_RATE), null);
  // forwards: the next cached frame, once the date gets there within the look-ahead
  assert.equal(play * LOOK_AHEAD, 10 * H);
  assert.equal(aheadWant(list, time, T + H, play), T + 3 * H);
  assert.equal(aheadWant(list, time, T + H, H / 1000 / 10), null, 'too slow to get there in time');
  // no cached frame inside the shown one's reach: where its reach ends, the next is asked for
  assert.equal(aheadWant(list, time, T + 4 * H, play), T + 6 * H + 1);
  // past its reach the pick for now is already asking
  assert.equal(aheadWant(list, time, T + 8 * H, play), null);
  // backwards: just before the shown frame
  assert.equal(aheadWant(list, time, T + 4 * H, -play), T + 3 * H - 1);
  assert.equal(aheadWant(list, time, T - H, -play), null, 'before every frame');
  // a newest-only source has one picture; no list yet
  assert.equal(aheadWant(list, { mode: 'latest' }, T + H, play), null);
  assert.equal(aheadWant(null, time, T + H, play), null);
});

test('the service: an area feed received again unchanged moves its time; a failure keeps the areas and says so', async () => {
    const { service, state } = scripted();
    /** @type {any[]} */
    const heard = [];
    const reply = (status, headers = {}, body = null) => ({ status, ok: status === 200, headers: new Headers(headers), json: async () => body });
    const body = { fetched: '2026-12-26T12:00:00Z', name: 'Weather alerts, Canada', refresh: 600, credit: { name: 'ECCC', credit_short: 'ECCC' }, texts: ['Take care.'], areas: [{ id: 'a', severity: 1, text: 0, shape: [] }] };
    state.reply = reply(200, { ETag: '"1"' }, body);
    const stop = service.watchAreas('alerts_canada', () => heard.push(service.areas('alerts_canada')));
    await tick();
    assert.deepEqual([heard.at(-1).fetched, heard.at(-1).name, heard.at(-1).refresh, heard.at(-1).credit.credit_short], ['2026-12-26T12:00:00Z', 'Weather alerts, Canada', 600, 'ECCC']);

    state.reply = reply(304, { ETag: '"1"', 'X-LCARdS-Fetched': '2026-12-26T12:10:00Z' });
    service.handleEvent({ action: 'weather_areas', feed: 'alerts_canada' });
    await tick();
    assert.equal(heard.length, 2, 'the card hears of it');
    assert.equal(heard[1].fetched, '2026-12-26T12:10:00Z');
    assert.equal(heard[1].areas[0].text, 'Take care.');

    // the integration is starting again (no such route yet, then no manager): the areas stay up
    for (const status of [404, 503]) {
        state.reply = reply(status);
        service.handleEvent({ action: 'weather_areas', feed: 'alerts_canada' });
        await tick();
        const now = service.areas('alerts_canada');
        assert.deepEqual([now.status, now.areas.length, now.fetched, now.name], ['error', 1, '2026-12-26T12:10:00Z', 'Weather alerts, Canada'], String(status));
    }
    state.reply = reply(404, { 'X-LCARdS-Reason': 'disabled' });
    service.handleEvent({ action: 'weather_areas', feed: 'alerts_canada' });
    await tick();
    assert.deepEqual([service.areas('alerts_canada').status, service.areas('alerts_canada').areas], ['disabled', []]);
    stop();
});

test('the service: which area feeds are on is read once, and again when the settings change; it holds none in use', async () => {
    const { service, subs, state, sent } = scripted();
    state.feeds = { alerts_canada: { enabled: true }, alerts_germany: { enabled: false } };
    let heard = 0;
    const stop = service.watchAreaFeeds(() => { heard += 1; });
    assert.equal(service.onAreaFeeds(), null, 'not known before the list is read');
    await tick();
    assert.deepEqual([service.onAreaFeeds(), heard, subs.length], [['alerts_canada'], 1, 0]);
    state.feeds.user_mine = { enabled: true };
    service.handleEvent({ action: 'weather_settings' });
    await tick();
    assert.deepEqual([service.onAreaFeeds(), heard], [['alerts_canada', 'user_mine'], 2]);
    stop();
    service.handleEvent({ action: 'weather_started' });
    await tick();
    assert.equal(sent.filter((m) => m.type === 'lcards/weather/areas').length, 2, 'nobody follows it: not read again');
});

test('the service: after the integration started again, what the page shows is held and read again', async () => {
    const { service, subs, sent, fetched, state } = scripted();
    state.reply = { status: 503, ok: false, headers: new Headers() };
    service.watch('rain', () => {});
    // (a feed that fails is read again by itself: let go of at the end)
    const stop = service.watchAreas('alerts_canada', () => {});
    await tick();
    const count = (type) => sent.filter((m) => m.type === type).length;
    assert.equal(subs.length, 1);
    const [catalogues, lists, areas] = [count('lcards/weather/catalogue'), count('lcards/weather/frames'), fetched.length];
    // (told twice, as after a Home Assistant restart: by the reconnect and by the integration)
    service.handleEvent({ action: 'weather_started' });
    await tick();
    service.restarted();
    await tick();
    assert.deepEqual(subs.map((s) => [s.layers, s.open]), [[['alerts_canada', 'rain'], false], [['alerts_canada', 'rain'], false], [['alerts_canada', 'rain'], true]], 'one hold is open, the newest');
    assert.equal(count('lcards/weather/catalogue'), catalogues + 2);
    assert.equal(count('lcards/weather/frames'), lists + 2);
    assert.equal(fetched.length, areas + 2);
    // two at once: still one open hold
    service.restarted();
    await Promise.resolve();
    service.restarted();
    await tick();
    assert.equal(subs.filter((s) => s.open).length, 1);
    stop();
});

test('the service: a hold the integration refuses is asked for again, and one that has gone does not throw', async () => {
    const { service, subs } = scripted();
    service.watch('rain', () => {});
    await tick();
    // the old hold died with the connection: ending it fails
    const hass = service._getHass();
    const open = hass.connection.subscribeMessage;
    service._unsubscribe = async () => { throw new Error('not_found'); };
    hass.connection.subscribeMessage = async () => { throw new Error('not_loaded'); };
    service.restarted();
    await tick();
    hass.connection.subscribeMessage = open;
    service.handleEvent({ action: 'weather_started' });
    await tick();
    assert.deepEqual(subs.at(-1), { layers: ['rain'], open: true });
    assert.equal(subs.length, 2);
});

/** An answer of the areas endpoint */
const areasReply = (status, headers = {}, body = null) => ({ status, ok: status === 200, headers: new Headers(headers), json: async () => body });
const areasBody = (fetched) => ({ fetched, name: 'Weather alerts, Canada', refresh: 600, texts: [], areas: [{ id: 'a', severity: 1, shape: [] }] });

test('the service: however many cards watch a feed, it is read once; a change while it is read is read after it', async () => {
    const { service, fetched, state } = scripted();
    state.reply = areasReply(200, { ETag: '"1"' }, areasBody('2026-12-26T12:00:00Z'));
    const heard = [0, 0, 0, 0];
    heard.forEach((_n, i) => service.watchAreas('alerts_canada', () => { heard[i]++; }));
    for (let i = 0; i < 5; i++) service.updateHass(service._getHass());
    await tick();
    assert.deepEqual([fetched.length, heard], [1, [1, 1, 1, 1]]);
    // one more card: told of what is held, no request of its own
    let late = 0;
    service.watchAreas('alerts_canada', () => { late++; });
    await tick();
    assert.deepEqual([fetched.length, late], [1, 1]);
    // announced twice while the first read runs: one read more, not two
    service.handleEvent({ action: 'weather_areas', feed: 'alerts_canada' });
    service.handleEvent({ action: 'weather_areas', feed: 'alerts_canada' });
    service.handleEvent({ action: 'weather_areas', feed: 'alerts_canada' });
    await tick();
    assert.equal(fetched.length, 3);
});

test('the service: a feed\'s time is the header\'s, not that of a body out of the browser\'s cache', async () => {
    const { service, state } = scripted();
    state.reply = areasReply(200, { ETag: '"1"', 'X-LCARdS-Fetched': '2026-12-26T12:40:00Z' }, areasBody('2026-12-26T12:00:00Z'));
    service.watchAreas('alerts_canada', () => {});
    await tick();
    assert.equal(service.areas('alerts_canada').fetched, '2026-12-26T12:40:00Z');
});

test('the service: a feed whose read failed is read again by itself, after a longer wait each time, until nobody watches', async (t) => {
    const { service, fetched, state } = scripted();
    const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    t.mock.timers.enable({ apis: ['setTimeout'] });
    state.reply = areasReply(503);
    const stop = service.watchAreas('alerts_canada', () => {});
    await settle();
    assert.deepEqual([fetched.length, service.areas('alerts_canada').status], [1, 'error']);
    t.mock.timers.tick(9_000); await settle();
    assert.equal(fetched.length, 1);
    t.mock.timers.tick(1_000); await settle();
    assert.equal(fetched.length, 2);
    t.mock.timers.tick(10_000); await settle();
    assert.equal(fetched.length, 2, 'the second wait is longer');
    state.reply = areasReply(200, { ETag: '"1"' }, areasBody('2026-12-26T12:00:00Z'));
    t.mock.timers.tick(10_000); await settle();
    assert.deepEqual([fetched.length, service.areas('alerts_canada').status, service.areas('alerts_canada').areas.length], [3, 'ok', 1]);
    t.mock.timers.tick(600_000); await settle();
    assert.equal(fetched.length, 3, 'nothing more once it is well');
    state.reply = areasReply(503);
    service.handleEvent({ action: 'weather_areas', feed: 'alerts_canada' });
    await settle();
    stop();
    t.mock.timers.tick(600_000); await settle();
    assert.equal(fetched.length, 4, 'nobody watches: not tried again');
});

test('a frame that fails is asked for once, and again after its rest: not on every step', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.parse('2026-12-26T12:00:00Z') });
    let now = 1000;
    t.mock.method(performance, 'now', () => now);
    /** @type {string[]} */
    const asked = [];
    const weather = {
        available: true, catalogueNow: {},
        layer: () => ({ enabled: true, available: true, time: { mode: 'observed', step: 'PT10M', max_gap: 'PT1H' }, size: [1024, 512] }),
        frames: () => ({ frames: [{ time: '2026-12-26T12:00:00Z' }] }),
        watch: () => () => {},
        loadFrame: async (_l, time) => { asked.push(time); return { status: 'error' }; }
    };
    const ctx = /** @type {any} */ ({ weather, requestFrame() {}, layersChanged() {}, date: () => Date.parse('2026-12-26T12:01:00Z') });
    const built = sphereLayers({ layers: [{ id: 'rain', layer: 'precipitation', visible: true }] }, ctx, /** @type {any} */ ({ geometry: new SphereGeometry(1, 8, 4), width: 512 }));
    built.start?.();
    const run = async (ms) => { for (let at = 0; at < ms; at += 250) { now += 250; t.mock.timers.tick(250); for (let i = 0; i < 10; i++) await Promise.resolve(); } };
    await run(25_000);
    assert.equal(asked.length, 1, `asked ${asked.length} times in 25 s`);
    await run(10_000);
    assert.equal(asked.length, 2, 'and again after half a minute');
    built.dispose();
});

test('a forecast hour nearer to the date than the picture shown is the one to ask for, where the source has it', () => {
    const time = { mode: 'forecast', step: 'PT1H', max_gap: 'PT3H' };
    const offered = { from: '2026-12-30T00:00:00Z', to: '2027-01-08T00:00:00Z' };
    const shown = '2026-12-31T04:00:00Z', want = T('2026-12-31T06:33:00Z');
    // the pick shows what there is, up to max_gap old, and the hour between is the one to fetch
    assert.equal(pickFrame(list([shown], offered), time, want).key, shown);
    assert.equal(nearerHour(list([shown], offered), time, want, shown), '2026-12-31T06:00:00Z');
    // not when it is the hour already, when the hour is cached (or came back empty), past what is offered, or for pictures of the past
    assert.equal(nearerHour(list([shown], offered), time, T('2026-12-31T04:59:00Z'), shown), null);
    assert.equal(nearerHour({ frames: [{ time: shown }, { time: '2026-12-31T06:00:00Z', empty: true }], offered }, time, want, shown), null);
    assert.equal(nearerHour(list([shown], { from: offered.from, to: shown }), time, want, shown), null);
    assert.equal(nearerHour(list([shown], {}), time, want, shown), null);
    assert.equal(nearerHour(list([shown], offered), { ...time, mode: 'dated' }, want, shown), null);
});
