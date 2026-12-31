/**
 * Weather layers against the dev Home Assistant: the layer endpoint
 * (custom_components/lcards/weather_layers/), its websocket commands, the two actions,
 * and a real page that shows a layer through the real service.
 *
 * No test here contacts a weather provider. The integration fetches the test layers of
 * the development catalogue (`lcards_weather_dev.json` in the Home Assistant config
 * folder, written by `node tests/ha/weather-fixture.mjs --write <config>`) from the
 * fixture provider this spec starts on the laptop. Python changes and a new development
 * catalogue need a Home Assistant restart before this sees them; the spec skips until
 * then.
 *
 * Leaves the test layers disabled and their cache empty.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, readToken, withNonAdminUser, ensureDashboard, TEST_DASHBOARD } from './ha-client.mjs';
import { startWeatherFixture, FIXTURE_PORT } from './weather-fixture.mjs';

const TOKEN = readToken();
const LAYERS = ['test_clouds', 'test_rain', 'test_radar', 'test_air'];
const API = `${HA_URL}/api/lcards/weather`;

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');

/** @type {HAClient} */
let admin;
/** @type {Awaited<ReturnType<typeof startWeatherFixture>>} */
let provider;
/** @type {(() => void)[]} */
const held = [];

const get = (path, token = TOKEN, headers = {}) => fetch(`${API}/${path}`, { headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers } });
const settings = (changes) => admin.call({ type: 'lcards/weather/settings/set', changes });
const frames = async (layer) => (await admin.call({ type: 'lcards/weather/frames', layer })).frames;
/** Keep layers in use, as an open page would. */
async function hold(layers) {
    held.push(await admin.subscribe({ type: 'lcards/weather/subscribe', layers }, () => {}));
}
async function reset() {
    await settings({ layers: Object.fromEntries(LAYERS.map((l) => [l, { enabled: false, history: null, source: null }])), keys: { test_source: null }, cache_max_mb: 500 });
    for (const layer of LAYERS) await admin.call({ type: 'lcards/weather/clear', layer });
}

test.beforeAll(async () => {
    admin = await HAClient.connect(TOKEN);
    const info = await admin.call({ type: 'lcards/info' });
    test.skip(!info.capabilities.includes('weather_layers'), 'this Home Assistant has not loaded weather_layers yet: restart it');
    const catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    test.skip(!catalogue.layers.test_clouds, 'the development catalogue is not loaded: node tests/ha/weather-fixture.mjs --write <config folder>, then restart Home Assistant');
    provider = await startWeatherFixture();
    await reset();
});

test.afterAll(async () => {
    for (const release of held.splice(0)) await Promise.resolve(release()).catch(() => {});
    if (admin) {
        await reset().catch(() => {});
        // (the two requests without a login leave Home Assistant's "invalid authentication" notice)
        await admin.callService('persistent_notification', 'dismiss', { notification_id: 'http-login' }).catch(() => {});
        admin.close();
    }
    await provider?.close();
});

test('everything starts off: a disabled layer is refused and never fetched', async () => {
    const catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    expect(catalogue.contract).toBe(1);
    for (const layer of LAYERS) expect(catalogue.layers[layer]).toMatchObject({ enabled: false, available: true, source: 'test_source' });
    // the shipped layers are there too, off like the rest unless the maintainer enabled one
    expect(Object.keys(catalogue.layers)).toEqual(expect.arrayContaining(['clouds', 'precipitation', 'radar_north_america', 'air_temperature']));
    await hold(['test_rain']);
    expect((await get('test_rain/latest')).status).toBe(409);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(provider.requests).toEqual([]);
});

test('the endpoint needs a login, and tells an unknown layer, a bad time and a bad size apart', async () => {
    expect((await get('catalogue', '')).status).toBe(401);
    expect((await get('test_rain/latest', '')).status).toBe(401);
    expect((await get('nope/latest')).status).toBe(404);
    expect((await get('nope/frames')).status).toBe(404);
    expect((await get('test_rain/tuesday')).status).toBe(400);
    expect((await get('test_rain/latest?size=big')).status).toBe(400);
    const catalogue = await (await get('catalogue')).json();
    expect(catalogue.layers.test_rain.name).toBe('Test rain');
});

test('an enabled layer in use is fetched once and served to every display from the cache', async () => {
    await settings({ layers: { test_rain: { enabled: true } } });
    await expect.poll(async () => (await frames('test_rain')).length, { timeout: 30_000 }).toBeGreaterThan(0);
    const [frame] = (await frames('test_rain')).slice(-1);
    expect(frame).toMatchObject({ basis: 'observed', run: null, empty: false });
    const asked = provider.count('wms', { layers: 'rain', time: frame.time });
    expect(asked).toBe(1);
    // the provider rules, on a real request
    const request = provider.requests.find((r) => r.kind === 'wms' && r.query.layers === 'rain');
    expect(request.headers['user-agent']).toMatch(/^LCARdS\/[\d.]+\S* \(\+https:\/\/lcards\.unimatrix01\.ca\)$/);
    expect(request.headers['cache-control']).toBeUndefined();
    expect(request.headers.pragma).toBeUndefined();
    expect(request.query).toMatchObject({ service: 'WMS', version: '1.1.1', request: 'GetMap', srs: 'EPSG:4326', bbox: '-180,-90,180,90', width: '512', height: '256' });

    // two displays ask for the frame: by its time, by the newest, by the hyphen form and an alias
    const replies = await Promise.all([get(`test_rain/${frame.time}`), get('test_rain/latest'), get(`test-rain/${frame.time}`), get('test_wet/latest')]);
    for (const reply of replies) {
        expect(reply.status).toBe(200);
        expect(reply.headers.get('content-type')).toBe('image/png');
        expect(reply.headers.get('x-lcards-data-time')).toBe(frame.time);
        expect(reply.headers.get('x-lcards-time-basis')).toBe('observed');
        expect(reply.headers.get('x-lcards-source')).toBe('test_source');
        expect(reply.headers.get('cache-control')).toBe('private, max-age=60');
        expect([...new Uint8Array(await reply.arrayBuffer()).slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    }
    // served from the cache: the provider was not asked again for it
    expect(provider.count('wms', { layers: 'rain', time: frame.time })).toBe(asked);
    // an unchanged frame is not sent twice
    const etag = replies[0].headers.get('etag');
    expect(etag).toBeTruthy();
    expect((await get(`test_rain/${frame.time}`, TOKEN, { 'If-None-Match': etag })).status).toBe(304);
    // a time between two frames gets the earlier one, and says which
    const between = new Date(Date.parse(frame.time) + 10 * 60e3).toISOString().replace('.000Z', 'Z');
    expect((await get(`test_rain/${between}`)).headers.get('x-lcards-data-time')).toBe(frame.time);
    // the frame list over HTTP matches the websocket's
    const list = await (await get('test_rain/frames')).json();
    expect(list).toMatchObject({ contract: 1, layer: 'test_rain', source: 'test_source' });
    expect(list.frames.at(-1).time).toBe(frame.time);
});

test('a forecast: the run is named, a future frame is fetched when asked for, and a stored frame is announced', async () => {
    /** @type {any[]} */
    const events = [];
    held.push(await admin.subscribe({ type: 'lcards/subscribe' }, (e) => { if (e?.action === 'weather_frame') events.push(e); }));
    await settings({ layers: { test_air: { enabled: true } } });
    // a request through the endpoint brings the layer into use: 503 while its first frame is fetched
    const first = await get('test_air/latest');
    expect([200, 503]).toContain(first.status);
    if (first.status === 503) expect(Number(first.headers.get('retry-after'))).toBeGreaterThan(0);
    await expect.poll(async () => (await get('test_air/latest')).status, { timeout: 30_000 }).toBe(200);
    const now = await get('test_air/latest');
    const run = now.headers.get('x-lcards-run');
    expect(run).toBe(new Date(provider.newestRun() * 1000).toISOString().replace('.000Z', 'Z'));
    expect(now.headers.get('x-lcards-time-basis')).toBe('valid');
    await expect.poll(() => events.some((e) => e.layer === 'test_air' && e.run === run)).toBe(true);
    // every GetMap named its run; the server ignores a misspelt name, so the name is asserted exactly
    const maps = provider.requests.filter((r) => r.kind === 'wms' && r.query.layers === 'air' && r.query.request === 'GetMap');
    expect(maps.length).toBeGreaterThan(0);
    for (const r of maps) expect(r.query.dim_reference_time).toBe(run);
    expect(provider.count('wms', { request: 'GetCapabilities', layer: 'air' })).toBeGreaterThan(0);

    // the field's legend picture: fetched from the provider once, then served from the cache
    const legend = await get('test_air/legend');
    expect(legend.status).toBe(200);
    expect(legend.headers.get('content-type')).toBe('image/png');
    expect((await get('test_air/legend')).status).toBe(200);
    // (at most once: it is kept for 30 days, so a second run of this spec does not ask at all)
    expect(provider.count('legend')).toBeLessThanOrEqual(1);
    expect((await get('test_rain/legend')).status).toBe(404);

    // twelve hours ahead: offered, not cached
    const ahead = new Date(Math.floor(Date.now() / 3600e3) * 3600e3 + 12 * 3600e3).toISOString().replace('.000Z', 'Z');
    const offered = (await admin.call({ type: 'lcards/weather/frames', layer: 'test_air' })).offered;
    expect(Date.parse(offered.to)).toBeGreaterThan(Date.parse(ahead));
    expect((await get(`test_air/${ahead}`)).status).toBe(503);
    await expect.poll(async () => (await get(`test_air/${ahead}`)).status, { timeout: 30_000 }).toBe(200);
    expect((await get(`test_air/${ahead}`)).headers.get('x-lcards-data-time')).toBe(ahead);
    // a display asks for a frame without loading it (no failed request in its console), and hears when it is stored
    const later = new Date(Math.floor(Date.now() / 3600e3) * 3600e3 + 20 * 3600e3).toISOString().replace('.000Z', 'Z');
    expect(await admin.call({ type: 'lcards/weather/request', layer: 'test_air', time: later })).toEqual({ state: 'fetching' });
    await expect.poll(() => events.some((e) => e.layer === 'test_air' && e.time === later), { timeout: 30_000 }).toBe(true);
    expect(await admin.call({ type: 'lcards/weather/request', layer: 'test_air', time: later })).toEqual({ state: 'cached', time: later });
    // every frame fetched ahead is still there: none was thrown away when the next one arrived
    const kept = (await admin.call({ type: 'lcards/weather/frames', layer: 'test_air' })).frames.map((f) => f.time);
    expect(kept).toEqual(expect.arrayContaining([ahead, later]));
    expect((await admin.call({ type: 'lcards/weather/request', layer: 'test_air', time: new Date(Date.now() + 30 * 86400e3).toISOString().replace(/\.\d+Z$/, 'Z') })).state).toBe('none');

    // a month ahead is past the end of the forecast: nothing, with the nearest there is
    const far = new Date(Date.now() + 30 * 86400e3).toISOString().replace(/\.\d+Z$/, 'Z');
    const none = await get(`test_air/${far}`);
    expect(none.status).toBe(404);
    expect(none.headers.get('x-lcards-nearest')).toBeTruthy();
});

test('administrators only change settings; a key never comes back, to anyone', async () => {
    const SECRET = 'lcards-test-SECRET-key-1234';
    const saved = await settings({ keys: { test_source: SECRET }, cache_max_mb: 150 });
    expect(saved.keys).toEqual({ test_source: { has_key: true } });
    expect(saved.cache_max_mb).toBe(150);
    expect(JSON.stringify(await admin.call({ type: 'lcards/weather/settings/get' }))).not.toContain(SECRET);
    await expect(settings({ layers: { nope: { enabled: true } } })).rejects.toThrow(/unknown layer/);
    await expect(settings({ cache_max_mb: 1 })).rejects.toThrow(/cache_max_mb/);

    await withNonAdminUser(admin, async (user) => {
        // what any signed-in user may read holds no key
        const seen = [];
        for (const type of ['catalogue', 'status']) seen.push(await user.call({ type: `lcards/weather/${type}` }));
        seen.push(await user.call({ type: 'lcards/weather/frames', layer: 'test_rain' }));
        expect(JSON.stringify(seen)).not.toContain(SECRET);
        expect(seen[1].layers.test_rain).toMatchObject({ enabled: true });
        // the settings, and anything that changes them, are refused
        await expect(user.call({ type: 'lcards/weather/settings/get' })).rejects.toThrow(/unauthorized/);
        await expect(user.call({ type: 'lcards/weather/settings/set', changes: { layers: { test_rain: { enabled: false } } } })).rejects.toThrow(/unauthorized/);
        await expect(user.call({ type: 'lcards/weather/clear' })).rejects.toThrow(/unauthorized/);
        await expect(user.call({ type: 'lcards/weather/refresh' })).rejects.toThrow(/unauthorized/);
        // the generic storage commands do not reach the weather store
        const dump = await user.call({ type: 'lcards/storage/get_many', keys: ['lcards_weather', 'keys', 'weather'] }).catch(() => ({}));
        expect(JSON.stringify(dump)).not.toContain(SECRET);
        // holding a layer in use is open to any user
        const release = await user.subscribe({ type: 'lcards/weather/subscribe', layers: ['test_rain'] }, () => {});
        await release();
    });
    expect((await admin.call({ type: 'lcards/weather/catalogue' })).layers.test_rain.enabled).toBe(true);
    await settings({ keys: { test_source: null }, cache_max_mb: 500 });
});

test('the actions: weather_refresh fetches now, weather_clear_cache empties a layer; switching a layer off deletes its frames', async () => {
    await settings({ layers: { test_clouds: { enabled: true } } });
    await hold(['test_clouds']);
    await expect.poll(async () => (await frames('test_clouds')).length, { timeout: 30_000 }).toBe(1);
    expect((await frames('test_clouds'))[0].basis).toBe('fetched');
    // a newest-only picture is asked for conditionally: unchanged, it stores nothing
    const before = provider.count('clouds');
    await admin.callService('lcards', 'weather_refresh', { layer: 'test_clouds' });
    await expect.poll(() => provider.count('clouds'), { timeout: 15_000 }).toBe(before + 1);
    expect(provider.requests.filter((r) => r.kind === 'clouds').at(-1).headers['if-none-match']).toBe('"v1"');
    expect((await frames('test_clouds')).length).toBe(1);

    await admin.callService('lcards', 'weather_clear_cache', { layer: 'test_clouds' });
    await expect.poll(async () => (await frames('test_clouds')).length).toBe(0);
    await expect(admin.callService('lcards', 'weather_refresh', { layer: 'nope' })).rejects.toThrow();

    // the status an administrator's page reads
    const status = await admin.call({ type: 'lcards/weather/status' });
    expect(status.layers.test_rain).toMatchObject({ enabled: true, available: true, source: 'test_source', error: null });
    expect(status.layers.test_rain.frames).toBeGreaterThan(0);
    expect(status.bytes).toBeGreaterThan(0);
    await settings({ layers: { test_rain: { enabled: false } } });
    expect(await frames('test_rain')).toEqual([]);
    expect((await get('test_rain/latest')).status).toBe(409);
});

test('a page shows a weather layer through the real service: a frame from an authenticated request, and its source tag', async ({ page }) => {
    // (a newest-only frame is stamped to the minute, so the second picture waits for the next one)
    test.setTimeout(240_000);
    await ensureDashboard(admin);
    await settings({ layers: { test_clouds: { enabled: true }, test_air: { enabled: true } } });
    /** @type {string[]} */
    const errors = [];
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
        localStorage.setItem('lcards_device_id', 'lcards-test-weather-device');
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto(`${HA_URL}/${TEST_DASHBOARD}/weather`);
    const card = () => page.evaluate(() => {
        const c = /** @type {any} */ (window).lcards?.cards?.astrometrics?.get('lcards_test_weather');
        const layers = c?._scene?.debug?.().world?.objects.get('earth')?.layers?.debug();
        return layers ? { clouds: layers.layers.test_clouds, air: layers.layers.air, tags: (c._layerTags ?? []).map((t) => t.line) } : null;
    });
    // the page's subscription brings the layers into use; the integration fetches them from the fixture
    await expect.poll(async () => (await card())?.clouds?.state, { timeout: 60_000 }).toBe('ok');
    await expect.poll(async () => (await card())?.air?.state, { timeout: 60_000 }).toBe('ok');
    const seen = await card();
    expect(seen.clouds).toMatchObject({ layer: 'test_clouds', loaded: 1 });
    expect(seen.clouds.weight).toBeCloseTo(0.8, 6);       // the catalogue's default opacity
    expect(seen.air).toMatchObject({ layer: 'test_air', loaded: 1 });
    expect(seen.tags[0]).toMatch(/^LCARDS TEST SOURCE · TEST CLOUDS · RECEIVED \d+ [A-Z]{3} \d\d:\d\d$/);
    expect(seen.tags[1]).toMatch(/^LCARDS TEST SOURCE · TEST AIR TEMPERATURE · \d+ [A-Z]{3} \d\d:\d\d · RUN \d+ [A-Z]{3} \d\dZ$/);
    // the service is the real one, and it holds the layers in use
    expect(await page.evaluate(() => /** @type {any} */ (window).lcards.core.weatherLayerService.constructor.name !== 'Object' && /** @type {any} */ (window).lcards.core.weatherLayerService.available)).toBe(true);
    const status = await admin.call({ type: 'lcards/weather/status' });
    expect(status.layers.test_clouds.in_use).toBe(true);

    // the provider publishes a new cloud picture: after a refresh the page moves to it without a reload
    const first = seen.clouds.shown;
    provider.cloudVersion = 2;
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 61_000 - (Date.now() - Date.parse(first)))));
    await admin.callService('lcards', 'weather_refresh', { layer: 'test_clouds' });
    await expect.poll(async () => (await card())?.clouds?.shown !== first, { timeout: 30_000 }).toBe(true);
    expect(errors).toEqual([]);
});

test('Use: what a feed asked for and holds is counted, with the limits; administrators only', async () => {
    const probe = await admin.call({ type: 'lcards/weather/stats' }).catch((e) => e);
    test.skip(probe?.code === 'unknown_command', 'this Home Assistant runs the integration from before the counters: restart it');
    await settings({ layers: { test_clouds: { enabled: true } } });
    await hold(['test_clouds']);
    const before = (await admin.call({ type: 'lcards/weather/stats' })).feeds['test_clouds|test_source']?.last_day ?? [0, 0, 0, 0, 0];
    await admin.callService('lcards', 'weather_refresh', { layer: 'test_clouds' });
    await expect.poll(async () => (await frames('test_clouds')).length, { timeout: 30_000 }).toBeGreaterThan(0);
    const stats = await admin.call({ type: 'lcards/weather/stats' });
    const day = stats.feeds['test_clouds|test_source'].last_day;
    expect(stats.feed_fields).toEqual(['requests', 'bytes', 'stored', 'unchanged', 'failed']);
    expect(day[0]).toBeGreaterThan(before[0]);
    // (the refresh may be answered with nothing new: then it is one more request, one more unchanged answer, and no more bytes)
    expect(day[1]).toBeGreaterThanOrEqual(before[1]);
    expect(day[2] + day[3]).toBeGreaterThan(before[2] + before[3]);
    // (a development catalogue may raise the daily limits, never lower them)
    expect(stats.limits.requests_per_minute).toBe(30);
    expect(stats.limits.requests_per_day).toBeGreaterThanOrEqual(2000);
    expect(stats.limits.alert_checks_per_day).toBeGreaterThanOrEqual(600);
    const held = stats.cache.find((c) => c.layer === 'test_clouds' && c.source === 'test_source');
    expect(held.frames).toBeGreaterThan(0);
    expect(held.needs_frames).toBeGreaterThan(0);
    expect(held.needs_bytes).toBeGreaterThan(0);
    // the fixture provider's host has its requests, and nothing in the answer is an address or a key
    expect(Object.entries(stats.hosts).some(([host, h]) => host.includes(String(FIXTURE_PORT)) && h.last_day[0] > 0)).toBe(true);
    expect(JSON.stringify(stats)).not.toContain('http');
    // the counters, and deleting from the cache, are an administrator's
    await withNonAdminUser(admin, async (user) => {
        await expect(user.call({ type: 'lcards/weather/stats' })).rejects.toThrow(/unauthorized/);
        await expect(user.call({ type: 'lcards/weather/cache/delete_left_over', layer: 'test_clouds', source: 'test_source' })).rejects.toThrow(/unauthorized/);
        await expect(user.call({ type: 'lcards/weather/clear', layer: 'test_clouds', source: 'test_source' })).rejects.toThrow(/unauthorized/);
    });
    await expect(admin.call({ type: 'lcards/weather/cache/delete_left_over', layer: 'test_clouds', source: 'test_source' })).rejects.toThrow(/Not a left-over folder/);
});

test('a look at a layer (?peek=1): the picture the cache holds, with no fetch and no use counted', async () => {
    const info = await admin.call({ type: 'lcards/info' });
    test.skip(!info.capabilities.includes('weather_peek'), 'this Home Assistant runs the integration from before ?peek=1: restart it');
    await reset();
    await settings({ layers: { test_rain: { enabled: true } } });
    // a time the source offers and the cache lacks, five hours back on the half hour
    const past = new Date(Math.floor((Date.now() - 5 * 3600e3) / 1800e3) * 1800e3).toISOString().replace('.000Z', 'Z');
    const askedFor = (time) => provider.requests.filter((r) => r.kind === 'wms' && Object.entries(r.query).some(([k, v]) => k.toLowerCase() === 'layers' && v === 'rain')
        && Object.entries(r.query).some(([k, v]) => k.toLowerCase() === 'time' && Date.parse(String(v)) === Date.parse(time))).length;
    // a look finds no picture there and starts no fetch for it
    expect((await get(`test_rain/${past}?peek=1`)).status).toBe(404);
    expect((await get('test_rain/latest?peek=1&size=256')).status).toBeLessThan(500);
    await new Promise((resolve) => setTimeout(resolve, 2500));
    expect(askedFor(past)).toBe(0);
    // (the same address without peek does start one: that is what a look must not do)
    expect([200, 503]).toContain((await get(`test_rain/${past}`)).status);
    await expect.poll(() => askedFor(past), { timeout: 20_000 }).toBe(1);
    // once the cache holds a picture, a look returns the one for now, small, whatever time the address names
    await expect.poll(async () => (await frames('test_rain')).length, { timeout: 30_000 }).toBeGreaterThan(0);
    const reply = await get(`test_rain/${past}?peek=1&size=256`);
    expect(reply.status).toBe(200);
    expect(reply.headers.get('content-type')).toBe('image/png');
    expect((await frames('test_rain')).map((f) => f.time)).toContain(reply.headers.get('x-lcards-data-time'));
    // (a picture says when the integration received it: a display loads a renewed one again)
    expect(reply.headers.get('x-lcards-fetched')).toMatch(/^\d{4}-\d\d-\d\dT/);
    // a layer that is off is refused, as for any request
    await settings({ layers: { test_rain: { enabled: false } } });
    expect((await get('test_rain/latest?peek=1')).status).toBe(409);
});

test('the Layers sub-tab: tiles with the layers that are on first; a pick shows its detail; search and filter; switching off and Clear ask first', async ({ page }) => {
    test.setTimeout(150_000);
    await reset();
    await settings({ layers: { test_clouds: { enabled: true }, test_rain: { enabled: true } } });
    await hold(['test_clouds']);
    await admin.callService('lcards', 'weather_refresh', { layer: 'test_clouds' });
    await expect.poll(async () => (await frames('test_clouds')).length, { timeout: 30_000 }).toBeGreaterThan(0);
    /** @type {string[]} */
    const errors = [];
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.setViewportSize({ width: 1700, height: 1300 });
    await page.goto(`${HA_URL}/lcards-config?tab=weather&sub=layers`);
    const tab = page.locator('lcards-weather-sources-tab');
    const tile = (id) => tab.locator(`.tile[data-layer="${id}"]`);
    await expect(tile('test_clouds')).toBeVisible({ timeout: 40_000 });
    // the sub-tab says how many are on; the ones that are on stand first, the rest under Available
    const enabled = Object.values((await admin.call({ type: 'lcards/weather/catalogue' })).layers).filter((l) => l.enabled).length;
    await expect(tab.locator('ha-tab-group-tab[data-sub-tab="layers"]')).toContainText(`Layers · ${enabled} on`);
    await expect(tab.locator('.tiles[data-group="on"] .tile')).toHaveCount(enabled);
    await expect(tab.locator('.tiles[data-group="on"] .tile[data-layer="test_clouds"]')).toHaveCount(1);
    await expect(tab.locator('.tiles[data-group="off"] .tile[data-layer="test_air"]')).toHaveCount(1);
    await expect(tab.locator('[data-group-head="on"]')).toHaveText(`On · ${enabled}`);
    // a tile: its provider, how it runs, its switch
    await expect(tile('test_clouds').locator('.chip')).toHaveText('In use');
    // (a layer no display shows says so; one an earlier test showed counts as in use for a while yet)
    await expect(tile('test_rain').locator('.chip')).toHaveText(/^(Not in use|In use)$/);
    await expect(tile('test_air').locator('.chip')).toHaveCount(0);
    expect(await tile('test_clouds').locator('ha-switch').evaluate((el) => /** @type {any} */ (el).checked)).toBe(true);
    // its picture: the newest one the cache holds, where the integration can show it without counting a use
    const peeks = (await admin.call({ type: 'lcards/info' })).capabilities.includes('weather_peek');
    if (peeks) await expect(tile('test_clouds').locator('.picture[data-picture="live"] img')).toBeVisible({ timeout: 15_000 });
    else await expect(tile('test_clouds').locator('.picture')).toHaveAttribute('data-picture', 'none');
    await expect(tile('test_air').locator('.picture')).toHaveAttribute('data-picture', 'none');

    // a wide page: the detail stands beside the gallery; a real click on a tile fills it
    await tile('test_clouds').locator('.picture').click();
    const detail = tab.locator('.detail.side [data-detail="test_clouds"]');
    await expect(detail).toBeVisible();
    await expect(tile('test_clouds')).toHaveAttribute('data-picked', '');
    await expect(detail.locator('.detail-name')).toHaveText('Test clouds');
    const facts = async () => Object.fromEntries(await detail.locator('.fact').evaluateAll((els) => els.map((el) => [el.querySelector('.fact-label').textContent, el.querySelector('.fact-value').textContent])));
    expect(Object.keys(await facts())).toEqual(['Source', 'Last fetched', 'Next fetch', 'Covers', 'Pictures kept', 'Cache', 'Requests, 24 hours']);
    expect((await facts()).Source).toBeTruthy();
    expect((await facts())['Pictures kept']).toMatch(/^[1-9]/);
    expect((await facts()).Covers).toBe('The globe');
    // a layer that is off: what it covers, and nothing it does not have
    await tile('test_air').locator('.picture').click();
    await expect(tab.locator('.detail.side [data-detail="test_air"] .fact')).toHaveCount(2);
    await expect(tab.locator('.detail.side ha-button[data-action="clear-layer"]')).toHaveCount(0);
    await page.screenshot({ path: 'test-results/weather-layers-gallery.png', fullPage: true });

    // search, by typing; then a filter chip
    await tab.locator('ha-input.search input').first().click();
    await page.keyboard.type('test rain');
    // (a radar layer is found by "rain" too)
    await expect(tab.locator('.tile')).toHaveCount(2);
    await expect(tile('test_rain')).toBeVisible();
    await expect(tile('test_radar')).toBeVisible();
    await page.keyboard.press('Control+A');
    await page.keyboard.type('nothing has this name');
    await expect(tab.locator('[data-no-layers]')).toBeVisible();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    await expect(tile('test_clouds')).toBeVisible();
    await tab.locator('.layer-filter ha-button', { hasText: 'Fields' }).click();
    await expect(tile('test_air')).toBeVisible();
    await expect(tile('test_clouds')).toHaveCount(0);
    // by how a layer runs: the ones a display shows
    await tab.locator('.layer-filter ha-button', { hasText: /^\s*In use/ }).click();
    await expect(tile('test_clouds')).toBeVisible();
    await expect(tile('test_air')).toHaveCount(0);
    await tab.locator('.layer-filter ha-button', { hasText: 'All' }).click();

    // Clear asks first: Cancel keeps the pictures, Clear deletes them
    await tile('test_clouds').locator('.picture').click();
    await detail.locator('ha-button[data-action="clear-layer"]').click();
    const ask = page.locator('ha-dialog:has-text("Clear Test clouds?")');
    await ask.locator('ha-button:has-text("Cancel")').click();
    await expect(ask).toHaveCount(0);
    expect((await frames('test_clouds')).length).toBeGreaterThan(0);
    // switching off asks too, since the pictures go with it: Cancel leaves the layer on, and its switch
    await tile('test_clouds').locator('ha-switch').click();
    const off = page.locator('ha-dialog:has-text("Switch off Test clouds?")');
    await expect(off).toContainText(/cached pictures? (is|are) deleted/);
    await off.locator('ha-button:has-text("Cancel")').click();
    await expect(off).toHaveCount(0);
    expect((await admin.call({ type: 'lcards/weather/catalogue' })).layers.test_clouds.enabled).toBe(true);
    expect(await tile('test_clouds').locator('ha-switch').evaluate((el) => /** @type {any} */ (el).checked)).toBe(true);
    // confirmed: the layer is off, its pictures are gone, and its tile moves under Available
    await tile('test_clouds').locator('ha-switch').click();
    await page.locator('ha-dialog:has-text("Switch off Test clouds?") ha-button:has-text("Switch off")').click();
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/catalogue' })).layers.test_clouds.enabled, { timeout: 15_000 }).toBe(false);
    await expect(tab.locator('.tiles[data-group="off"] .tile[data-layer="test_clouds"]')).toHaveCount(1, { timeout: 15_000 });
    expect((await frames('test_clouds')).length).toBe(0);
    // (the tiles that stay keep their own switches: the one that takes the moved tile's place is not shown switched)
    const switches = (/** @type {string} */ group) => tab.locator(`.tiles[data-group="${group}"] .tile ha-switch`).evaluateAll((els) => els.map((el) => /** @type {any} */ (el).checked));
    expect((await switches('on')).every((x) => x === true)).toBe(true);
    expect((await switches('off')).every((x) => x === false)).toBe(true);
    // a layer with no pictures is switched off without a question (and on again with none)
    await tile('test_clouds').locator('ha-switch').click();
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/catalogue' })).layers.test_clouds.enabled, { timeout: 15_000 }).toBe(true);
    await expect(tab.locator('.tiles[data-group="on"] .tile[data-layer="test_clouds"]')).toHaveCount(1, { timeout: 15_000 });
    expect((await switches('on')).every((x) => x === true)).toBe(true);
    expect((await switches('off')).every((x) => x === false)).toBe(true);
    expect(errors).toEqual([]);

    // a narrow page: the detail opens under the picked tile's row, and a second pick closes it
    await page.setViewportSize({ width: 1000, height: 1300 });
    await expect(tab.locator('.detail.side')).toHaveCount(0);
    await tile('test_rain').locator('.picture').click();
    const under = tab.locator('.detail.in-grid [data-detail="test_rain"]');
    await expect(under).toBeVisible();
    const [tileBox, underBox, gridBox] = await Promise.all([tile('test_rain').boundingBox(), tab.locator('.detail.in-grid').boundingBox(), tab.locator('.tiles[data-group="on"]').boundingBox()]);
    expect(underBox.y).toBeGreaterThanOrEqual(tileBox.y + tileBox.height - 1);
    expect(Math.abs(underBox.width - gridBox.width)).toBeLessThan(2);
    await tile('test_rain').locator('.picture').click();
    await expect(tab.locator('.detail.in-grid')).toHaveCount(0);
});

test('Usage: totals, a tile per provider and per layer, the picked tile\'s charts with the limits as lines, kept up to date without a reload', async ({ page }) => {
    test.setTimeout(150_000);
    const probe = await admin.call({ type: 'lcards/weather/stats' }).catch((e) => e);
    test.skip(probe?.code === 'unknown_command', 'this Home Assistant runs the integration from before the counters: restart it');
    // (a development catalogue may raise the daily limits)
    const { requests_per_day: daily, alert_checks_per_day: checks } = probe.limits, most = daily.toLocaleString('en-US');
    const live = await admin.subscribe({ type: 'lcards/weather/stats/subscribe' }, () => {}).then((stop) => { held.push(stop); return true; }, () => false);
    await settings({ layers: { test_clouds: { enabled: true }, test_rain: { enabled: true } } });
    await hold(['test_clouds', 'test_rain']);
    await admin.callService('lcards', 'weather_refresh', { layer: 'test_clouds' });
    await expect.poll(async () => (await frames('test_clouds')).length, { timeout: 30_000 }).toBeGreaterThan(0);
    /** @type {string[]} */
    const errors = [];
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.setViewportSize({ width: 1300, height: 1400 });
    // Usage is a sub-tab of the page: the address opens on it, and a real click on its tab does too
    await page.goto(`${HA_URL}/lcards-config?tab=weather&sub=layers`);
    const subTab = page.locator('lcards-weather-sources-tab ha-tab-group-tab[data-sub-tab="usage"]');
    await expect(subTab).toBeVisible({ timeout: 40_000 });
    await subTab.click();
    // (Usage is totals, a tile per provider, a tile per layer and feed, and the picked tile's charts beside them)
    const use = page.locator('lcards-weather-sources-tab [data-section="use"]');
    await expect(use).toBeVisible({ timeout: 40_000 });
    const drawn = (name) => use.locator(`lcards-weather-use-chart[data-chart="${name}"]`).evaluate((el) => {
        const o = /** @type {any} */ (el).drawn;
        return o ? { series: o.series.map((s) => ({ name: s.name, type: s.type, last: s.data.at(-1), mark: s.markLine?.data?.[0] ?? null, label: s.markLine?.label?.formatter ?? null })), slots: (o.xAxis?.data ?? o.yAxis?.data ?? []).length } : null;
    });
    // nothing picked: all layers stacked, and the cache against its size
    await expect(use.locator('[data-use-detail="all"]')).toBeVisible({ timeout: 40_000 });
    await expect.poll(() => drawn('layers'), { timeout: 40_000 }).not.toBeNull();
    // (the chart names the 8 busiest layers: on an instance with many of its own in use, the suite's small one is in "Other")
    const names = (await drawn('layers')).series.map((s) => s.name);
    if (!names.includes('Test clouds')) { expect(names).toHaveLength(9); expect(names[8]).toMatch(/^Other \(\d+\)$/); }
    const cache = await drawn('cache');
    expect(cache.series.map((s) => s.name)).toEqual(['Now', 'When full']);
    expect(cache.series[1].label).toMatch(/^Cache size: [\d,]+ MB$/);
    // the totals: the cache with its size, the day's requests, megabytes and failures
    await expect(use.locator('[data-total="cache"]')).toContainText(/of [\d,]+ MB/);
    await expect(use.locator('[data-total="requests"] .total-value')).toHaveText(/^[\d,]+$/);
    await expect(use.locator('[data-total="received"] .total-value')).toHaveText(/ (MB|KB)$/);
    // requests to the suite's own provider (its tile picked): the last 24 hours as a line against the limit, on one scale with the bars
    const host = use.locator(`[data-use-host$=":${FIXTURE_PORT}"]`);
    await expect(host.locator('.facts').filter({ hasText: 'requests' })).toHaveText(new RegExp(`^[\\d,]+ of ${most} requests$`));
    await host.click();
    await expect.poll(() => drawn('requests'), { timeout: 40_000 }).not.toBeNull();
    await expect.poll(async () => (await drawn('requests')).series.find((s) => s.name === 'Last 24 hours')?.last ?? 0, { timeout: 15_000 }).toBeGreaterThan(0);
    const requests = await drawn('requests');
    expect(requests.slots).toBe(48);
    expect(requests.series.find((s) => s.name === 'Last 24 hours')).toMatchObject({ type: 'line', mark: { yAxis: daily }, label: `Limit: ${most} in 24 hours` });
    expect(requests.series.find((s) => s.name === 'Alert checks, last 24 hours').mark).toEqual({ yAxis: checks });
    await page.screenshot({ path: 'test-results/weather-use.png', fullPage: true });
    // 30 days: a day's bar against the day's limit
    await use.locator('.use-span ha-button', { hasText: '30 days' }).click();
    await expect.poll(async () => (await drawn('requests')).slots, { timeout: 10_000 }).toBe(30);
    expect((await drawn('requests')).series[0].label).toBe(`Limit: ${most} a day`);
    await use.locator('.use-span ha-button', { hasText: '48 hours' }).click();
    await expect.poll(async () => (await drawn('requests')).slots, { timeout: 10_000 }).toBe(48);
    // the limits in words, and a tile per layer: picked, its own charts and its cache with Clear
    await use.locator('lcards-form-section[data-section="limits"]').getByText('Limits', { exact: true }).first().click();
    await expect(use.locator('lcards-form-section[data-section="limits"]')).toContainText(`at most ${most} requests in 24 hours`);
    const more = use.locator('[data-action="use-more"]');
    if (await more.count()) await more.click();
    const row = use.locator('[data-use="test_clouds|test_source"]');
    await expect(row.locator('[data-use-day]')).toContainText(/(MB|KB) · [\d,]+ requests?/);
    await row.click();
    const heldLine = use.locator('[data-use-cache="test_clouds|test_source"] [data-use-held]');
    await expect(heldLine).toContainText(/\d+ pictures?, .* now/);
    await expect.poll(() => drawn('feed-requests'), { timeout: 15_000 }).not.toBeNull();
    expect((await drawn('feed-requests')).slots).toBe(48);
    await use.locator('a[data-action="use-open"]').click();
    await expect(page.locator('lcards-weather-sources-tab [data-detail="test_clouds"]')).toBeVisible({ timeout: 10_000 });
    await subTab.click();
    await expect(use).toBeVisible();

    // the log is Home Assistant's own, opened filtered to LCARdS
    await expect(use.locator('ha-button[data-action="open-log"]')).toHaveAttribute('href', '/config/logs?integration=lcards');

    // Live: another request is counted on the page with no reload and nothing pressed
    test.skip(!live, 'this Home Assistant runs the integration from before the live counters: restart it');
    await host.click();
    await expect.poll(() => drawn('requests'), { timeout: 15_000 }).not.toBeNull();
    const total = async () => (await drawn('requests')).series.find((s) => s.name === 'Last 24 hours').last;
    const before = await total();
    await admin.callService('lcards', 'weather_refresh', { layer: 'test_rain' });
    await expect.poll(total, { timeout: 20_000 }).toBeGreaterThan(before);
    // Clear in a picked layer's cache panel empties that source alone, and the panel follows by itself
    await row.click();
    await use.locator('[data-use-cache="test_clouds|test_source"] ha-button[data-action="clear-feed"]').click();
    await expect.poll(async () => (await frames('test_clouds')).length, { timeout: 15_000 }).toBe(0);
    await expect(heldLine).toContainText('0 pictures', { timeout: 15_000 });
    expect(errors).toEqual([]);
    // and the link lands on Home Assistant's log page with its filter
    await use.locator('ha-button[data-action="open-log"]').click();
    await expect(page).toHaveURL(/\/config\/logs\?.*integration=lcards/, { timeout: 15_000 });
    await expect(page.locator('ha-config-logs')).toBeAttached({ timeout: 15_000 });
});
