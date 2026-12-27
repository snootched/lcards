/**
 * A user's own weather layers against the dev Home Assistant: off until an administrator
 * allows them, the guards on where an address may point, a map tile source fetched,
 * stitched and moved from Web Mercator to the equirectangular picture the cache keeps, a
 * layer of a box served as its box, a layer used in place of a built-in one, and the
 * Weather sources page's own form used the way a person uses it.
 *
 * No test here contacts a real provider: the layers point at the fixture provider this
 * spec starts on the laptop (tests/ha/weather-fixture.mjs), which the Home Assistant
 * container reaches at a private address, so "Allow local sources" is on while they run.
 * The spec skips until Home Assistant has been restarted with the user layers code.
 *
 * Leaves user layers switched off, as it found them, with none of its own behind.
 */
import { test, expect } from '@playwright/test';
import zlib from 'node:zlib';
import { HAClient, HA_URL, readToken, withNonAdminUser } from './ha-client.mjs';
import { startWeatherFixture, FIXTURE_HOST, FIXTURE_PORT } from './weather-fixture.mjs';

const TOKEN = readToken();
const API = `${HA_URL}/api/lcards/weather`;
const BASE = `http://${FIXTURE_HOST}:${FIXTURE_PORT}`;
const OWN = ['user_test_tiles', 'user_test_box', 'user_test_swap', 'user_test_page_layer', 'user_test_ask_layer'];

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');

/** @type {HAClient} */
let admin;
/** @type {Awaited<ReturnType<typeof startWeatherFixture>>} */
let provider;
/** @type {any} */
let before;
/** @type {(() => void)[]} */
const held = [];

const get = (path) => fetch(`${API}/${path}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
const settings = (changes) => admin.call({ type: 'lcards/weather/settings/set', changes });
const refused = async (changes) => { try { await settings(changes); return null; } catch (error) { return String(error?.message ?? error); } };
const frames = async (layer) => (await admin.call({ type: 'lcards/weather/frames', layer })).frames;
async function hold(layers) {
    held.push(await admin.subscribe({ type: 'lcards/weather/subscribe', layers }, () => {}));
}
const source = { name: 'LCARdS test tiles', url: 'https://lcards.unimatrix01.ca', credit: 'Test tiles made by the LCARdS test suite.', requires_key: false };
/** A user layer of map tiles at zoom 1 (four tiles), newest only. */
const tiles = (over = {}) => ({
    layer: {
        name: 'Test tiles', kind: 'overlay', fetch: { type: 'xyz', url: `${BASE}/tiles/{z}/{x}/{y}.png`, projection: 'web_mercator', zoom: 1 },
        time: { mode: 'latest', basis: 'fetched', from: 'fetched', step: 'PT10M' }, refresh: 300, history: 'PT1H', size: [512, 256], coverage: 'global', ...over,
    },
    source, confirm_rights: true,
});

/** Decode an 8-bit RGBA PNG that is not interlaced (what Pillow writes): `{ width, height, at(x, y) }`. */
function decode(bytes) {
    const buf = Buffer.from(bytes);
    let at = 8, width = 0, height = 0;
    const data = [];
    while (at < buf.length) {
        const length = buf.readUInt32BE(at), type = buf.toString('ascii', at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + length);
        if (type === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); expect([body[8], body[9], body[12]]).toEqual([8, 6, 0]); }
        if (type === 'IDAT') data.push(body);
        at += 12 + length;
    }
    const raw = zlib.inflateSync(Buffer.concat(data)), stride = width * 4, out = Buffer.alloc(stride * height);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
        for (let i = 0; i < stride; i++) {
            const a = i >= 4 ? out[y * stride + i - 4] : 0, b = y ? out[(y - 1) * stride + i] : 0, c = y && i >= 4 ? out[(y - 1) * stride + i - 4] : 0;
            const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
            const predict = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
            out[y * stride + i] = (row[i] + predict) & 0xff;
        }
    }
    return { width, height, at: (x, y) => [...out.subarray(y * stride + x * 4, y * stride + x * 4 + 4)] };
}

async function reset() {
    await settings({ allow_user_layers: true }).catch(() => {});
    await settings({ user_layers: Object.fromEntries(OWN.map((id) => [id, null])) }).catch(() => {});
    await settings({ layers: { test_rain: { enabled: false, source: null } } }).catch(() => {});
    await settings({ allow_local_sources: false }).catch(() => {});
    await settings({ allow_user_layers: false }).catch(() => {});
}

test.beforeAll(async () => {
    admin = await HAClient.connect(TOKEN);
    const info = await admin.call({ type: 'lcards/info' });
    test.skip(!info.capabilities.includes('weather_layers'), 'this Home Assistant has not loaded weather_layers yet: restart it');
    before = await admin.call({ type: 'lcards/weather/settings/get' });
    test.skip(!('allow_user_layers' in before), 'this Home Assistant runs the integration from before user layers: restart it');
    test.skip(Object.keys(before.user?.layers ?? {}).some((id) => !OWN.includes(id)), 'this Home Assistant has user layers of its own: the spec leaves them alone and does not run');
    provider = await startWeatherFixture();
    await reset();
});

test.afterAll(async () => {
    for (const release of held.splice(0)) await Promise.resolve(release()).catch(() => {});
    if (admin && before && 'allow_user_layers' in before) {
        await reset();
        await settings({ allow_user_layers: !!before.allow_user_layers }).catch(() => {});
        if (before.allow_user_layers) await settings({ allow_local_sources: !!before.allow_local_sources }).catch(() => {});
    }
    admin?.close();
    await provider?.close();
});

test('off until allowed; then an address must be https and public unless local sources are allowed', async () => {
    expect(await refused({ user_layers: { user_test_tiles: tiles() } })).toMatch(/turn on Allow user layers first/);
    await settings({ allow_user_layers: true });
    expect(await refused({ user_layers: { user_test_tiles: tiles() } })).toMatch(/fetch\.url: the address must start with https/);
    const at = (url) => tiles({ fetch: { type: 'xyz', url, projection: 'web_mercator', zoom: 1 } });
    expect(await refused({ user_layers: { user_test_tiles: at('https://192.168.1.10/{z}/{x}/{y}.png') } })).toMatch(/local network/);
    expect(await refused({ user_layers: { user_test_tiles: at('https://supervisor/{z}/{x}/{y}.png') } })).toMatch(/local network/);
    expect(await refused({ user_layers: { user_test_tiles: { ...tiles(), confirm_rights: false } } })).toMatch(/confirm/);
    expect(await refused({ user_layers: { clouds: tiles() } })).toMatch(/starts with user_/);
    expect(await refused({ user_layers: { user_test_tiles: tiles({ refresh: 60 }) } })).toMatch(/at least 300 seconds/);
    // nothing was stored, and nothing was asked of anyone
    expect((await admin.call({ type: 'lcards/weather/settings/get' })).user.layers).toEqual({});
    expect(provider.requests).toEqual([]);
});

test('a map tile source: four tiles become one equirectangular picture, with the poles clear and a missing tile left clear', async () => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    provider.missingTile = [1, 1, 1];
    const saved = await settings({ user_layers: { user_test_tiles: tiles() } });
    // a new layer of its own is switched on, and every display's catalogue has it
    expect(saved.layers.user_test_tiles).toEqual({ enabled: true });
    const catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    expect(catalogue.layers.user_test_tiles).toMatchObject({ name: 'Test tiles', enabled: true, available: true, source: 'user_test_tiles', user: true });
    expect(catalogue.sources.user_test_tiles).toMatchObject({ credit: 'Test tiles made by the LCARdS test suite.', credit_short: 'Test tiles made by the LCARdS test suite.' });

    await hold(['user_test_tiles']);
    await expect.poll(async () => (await frames('user_test_tiles')).length, { timeout: 40_000 }).toBeGreaterThan(0);
    // one request a tile, each with the integration's own User-Agent
    const asked = provider.requests.filter((r) => r.kind === 'tile');
    expect(asked.map((r) => `${r.query.z}/${r.query.x}/${r.query.y}`).sort()).toEqual(['1/0/0', '1/0/1', '1/1/0', '1/1/1']);
    for (const r of asked) expect(r.headers['user-agent']).toMatch(/^LCARdS\//);

    const reply = await get('user_test_tiles/latest');
    expect(reply.status).toBe(200);
    expect(reply.headers.get('content-type')).toBe('image/png');
    expect(reply.headers.get('x-lcards-source')).toBe('user_test_tiles');
    expect(reply.headers.get('x-lcards-time-basis')).toBe('fetched');
    expect(reply.headers.get('x-lcards-extent')).toBeNull();
    const picture = decode(await reply.arrayBuffer());
    expect([picture.width, picture.height]).toEqual([512, 256]);
    expect(picture.at(100, 0)[3]).toBe(0);                   // beyond 85 degrees north: Mercator has nothing
    expect(picture.at(100, 255)[3]).toBe(0);
    expect(picture.at(100, 60)).toEqual([255, 0, 0, 255]);   // about 48 north
    expect(picture.at(100, 125)).toEqual([255, 0, 0, 255]);  // just north of the equator
    expect(picture.at(100, 131)).toEqual([0, 0, 255, 255]);  // just south of it
    expect(picture.at(400, 200)[3]).toBe(0);                 // the tile that was not there
    // (a Mercator row is stretched toward the poles: 60 north is a third of the way down the north tile, not two thirds)
    expect(picture.at(100, 12)).toEqual([255, 0, 0, 255]);
});

test('a layer of a box is a picture of its box, and says so', async () => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    provider.missingTile = null;
    const box = [-10, 30, 10, 60];
    await settings({ user_layers: { user_test_box: tiles({ name: 'Test box', coverage: box, extent: 'coverage', size: [256, 384], fetch: { type: 'xyz', url: `${BASE}/tiles/{z}/{x}/{y}.png`, projection: 'web_mercator' } }) } });
    await hold(['user_test_box']);
    await expect.poll(async () => (await frames('user_test_box')).length, { timeout: 40_000 }).toBeGreaterThan(0);
    expect((await frames('user_test_box')).at(-1).extent).toEqual(box);
    const reply = await get('user_test_box/latest');
    expect(reply.headers.get('x-lcards-extent')).toBe('-10,30,10,60');
    const picture = decode(await reply.arrayBuffer());
    expect([picture.width, picture.height]).toEqual([256, 384]);
    // the whole box is north of the equator: every corner is the north colour
    for (const [x, y] of [[2, 2], [253, 2], [2, 381], [253, 381], [128, 192]]) expect(picture.at(x, y)).toEqual([255, 0, 0, 255]);
    // at most 64 tiles, whatever the zoom the box allows
    const asked = provider.requests.filter((r) => r.kind === 'tile' && r.query.z !== '1');
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.length).toBeLessThanOrEqual(64);
    expect(new Set(asked.map((r) => r.query.z)).size).toBe(1);
});

test('for a built-in layer: one of its sources once added, and dashboards that name that layer get it once it is chosen, until it is removed', async () => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    const saved = await settings({ user_layers: { user_test_swap: tiles({ name: 'Test swap', replaces: 'test_rain' }) } });
    expect(saved.layers.user_test_swap).toBeUndefined();
    let catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    expect(catalogue.layers.user_test_swap).toBeUndefined();
    // (adding it never switches the layer over by itself: a display keeps its pictures until someone says so)
    expect(catalogue.layers.test_rain.source).toBe('test_source');
    expect(catalogue.layers.test_rain.sources.map((f) => f.source)).toEqual(['test_source', 'user_test_swap']);
    await settings({ layers: { test_rain: { source: 'user_test_swap' } } });
    catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    expect(catalogue.layers.test_rain.source).toBe('user_test_swap');
    await settings({ layers: { test_rain: { enabled: true } } });
    await hold(['test_rain']);
    await expect.poll(async () => (await get('test_rain/latest')).headers.get('x-lcards-source'), { timeout: 40_000 }).toBe('user_test_swap');
    // removed: the layer is back on its own source, and the user's pictures are gone
    await settings({ user_layers: { user_test_swap: null } });
    catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    expect(catalogue.layers.test_rain.source).toBe('test_source');
    expect(catalogue.layers.test_rain.sources.map((f) => f.source)).toEqual(['test_source']);
    await settings({ layers: { test_rain: { enabled: false } } });
});

test('switched off, a user layer is not in the catalogue and is refused', async () => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    await settings({ user_layers: { user_test_tiles: tiles() } });
    expect((await admin.call({ type: 'lcards/weather/catalogue' })).layers.user_test_tiles).toBeTruthy();
    // local sources cannot be switched off under a layer that needs them
    expect(await refused({ allow_local_sources: false })).toMatch(/user_layers\.user_test_tiles: fetch\.url/);
    await settings({ allow_user_layers: false });
    expect((await admin.call({ type: 'lcards/weather/catalogue' })).layers.user_test_tiles).toBeUndefined();
    expect((await get('user_test_tiles/latest')).status).toBe(404);
    // the layer itself is kept for when they are allowed again
    expect((await admin.call({ type: 'lcards/weather/settings/get' })).user.layers.user_test_tiles).toBeTruthy();
    await settings({ allow_user_layers: true });
    await settings({ user_layers: { user_test_tiles: null } });
});

test('the Weather sources page: allow your own layers, fill in the form, and the layer is stored and listed', async ({ page }) => {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    // an earlier test may leave them allowed: the page starts from off, with the section closed
    await settings({ allow_user_layers: false });
    await page.goto('/lcards-config?tab=weather&sub=sources');
    const tab = page.locator('lcards-weather-sources-tab');
    // (your own sources are a group of the Sources sub-tab: its tiles, and the form in the detail beside them)
    const section = tab.locator('[data-section="sources"]');
    await expect(section).toBeVisible({ timeout: 30_000 });
    // closed while they are not allowed: open it and allow them
    const allow = section.locator('ha-switch[data-setting="allow_user_layers"]');
    await expect(allow).toBeVisible();
    await allow.click();
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/settings/get' })).allow_user_layers, { timeout: 10_000 }).toBe(true);
    const add = section.locator('[data-action="add-layer"]');
    await expect(add).toBeVisible();
    await add.click();
    const form = section.locator('.user-form');
    await expect(form).toBeVisible();
    // Save with nothing filled in says what is missing and sends nothing
    await form.locator('ha-button[data-action="save-layer"]').click();
    await expect(form.locator('lcards-message', { hasText: 'Give the layer a name.' })).toBeVisible();
    await expect(form.locator('lcards-message', { hasText: 'Confirm that you may use this source.' })).toBeVisible();
    const type = async (field, text) => { await form.locator(`ha-selector[data-field="${field}"] input`).first().click(); await page.keyboard.type(text); };
    await type('name', 'Test page layer');
    await type('url', 'https://tiles.example.org/{z}/{x}/{y}.png');
    await type('credit', 'Tiles: Example');
    await type('creditUrl', 'https://example.org/terms');
    await form.locator('ha-selector[data-field="rights"] ha-switch').click();
    await page.screenshot({ path: 'test-results/weather-user-layer-form.png', fullPage: true });
    await form.locator('ha-button[data-action="save-layer"]').click();
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/settings/get' })).user.layers.user_test_page_layer?.fetch, { timeout: 10_000 }).toEqual({ type: 'xyz', url: 'https://tiles.example.org/{z}/{x}/{y}.png', projection: 'web_mercator' });
    await expect(form).toBeHidden();
    await expect(section.locator('[data-source-tile="own:user_test_page_layer"] .name')).toHaveText('Test page layer');
    // (and it is the picked one: its detail says what it is and offers Edit)
    await expect(section.locator('[data-user-layer="user_test_page_layer"] ha-button[data-action="edit-layer"]')).toBeVisible();
    // it is listed with the built-in layers, switched on
    // and it is a tile of the Layers sub-tab like a built-in layer, under the Your own filter
    await tab.locator('ha-tab-group-tab[data-sub-tab="layers"]').click();
    await expect(tab.locator('.tile[data-layer="user_test_page_layer"] ha-switch')).toBeVisible();
    await tab.locator('.layer-filter ha-button', { hasText: 'Your own' }).click();
    await expect(tab.locator('.tile')).toHaveCount(await tab.locator('.tile[data-layer^="user_"]').count());
    await page.screenshot({ path: 'test-results/weather-user-layers.png', fullPage: true });
    // nothing was ever asked of the example host: no display shows the layer
    await settings({ user_layers: { user_test_page_layer: null } });
});

test('a source for a built-in layer: Save asks before the layer switches over, and Not now leaves it not picked', async ({ page }) => {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    await page.goto('/lcards-config?tab=weather&sub=sources');
    const section = page.locator('lcards-weather-sources-tab [data-section="sources"]');
    await expect(section).toBeVisible({ timeout: 30_000 });
    await section.locator('[data-action="add-layer"]').click();
    const form = section.locator('.user-form');
    await expect(form).toBeVisible();
    const type = async (field, text) => { await form.locator(`ha-selector[data-field="${field}"] input`).first().click(); await page.keyboard.type(text); };
    await type('name', 'Test ask layer');
    await type('url', `${BASE}/tiles/{z}/{x}/{y}.png`);
    await type('credit', 'Tiles: the test suite');
    await type('creditUrl', 'https://lcards.unimatrix01.ca');
    // what it feeds: a built-in layer, picked from the list (the kind then follows that layer)
    await form.locator('[data-feeds-choice="builtin"] input[type="radio"]').check();
    const layer = form.locator('ha-selector[data-field="replaces"]');
    await layer.locator('ha-picker-field').click();
    // (the catalogue has more layers than a plain select takes, so this is Home Assistant's picker: a searched, virtual list)
    await page.keyboard.type('Test rain');
    await layer.locator('ha-combo-box-item').filter({ hasText: 'Test rain' }).first().click();
    await expect(form.locator('ha-selector[data-field="kind"]')).toHaveCount(0);
    await form.locator('ha-selector[data-field="rights"] ha-switch').click();
    await form.locator('ha-button[data-action="save-layer"]').click();
    // asked once, with the layer and the source it uses today
    const dialog = page.locator('ha-dialog:has-text("Use it for Test rain now?")');
    await expect(dialog).toContainText('Test rain takes its pictures from', { timeout: 10_000 });
    await page.screenshot({ path: 'test-results/weather-user-layer-ask.png', fullPage: true });
    await dialog.locator('ha-button', { hasText: 'Not now' }).click();
    // saved as one of the layer's sources, and the layer keeps the source it had
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/settings/get' })).user.layers.user_test_ask_layer?.replaces, { timeout: 10_000 }).toBe('test_rain');
    let catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    expect(catalogue.layers.test_rain.source).toBe('test_source');
    expect(catalogue.layers.test_rain.sources.map((f) => f.source)).toContain('user_test_ask_layer');
    const detail = section.locator('[data-user-layer="user_test_ask_layer"]');
    await expect(detail.locator('.chip')).toHaveText('Not picked');
    // picked from its own detail: now the layer uses it
    await detail.locator('ha-button[data-action="use-source"]').click();
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/catalogue' })).layers.test_rain.source, { timeout: 10_000 }).toBe('user_test_ask_layer');
    await expect(detail.locator('.chip')).toHaveText('In use');
    // saved again while it is the source in use: nothing is asked
    await detail.locator('ha-button[data-action="edit-layer"]').click();
    await expect(form).toBeVisible();
    await form.locator('ha-selector[data-field="rights"] ha-switch').click();
    await form.locator('ha-button[data-action="save-layer"]').click();
    await expect(form).toBeHidden({ timeout: 10_000 });
    await expect(dialog).toHaveCount(0);
    await settings({ user_layers: { user_test_ask_layer: null } });
    catalogue = await admin.call({ type: 'lcards/weather/catalogue' });
    expect(catalogue.layers.test_rain.source).toBe('test_source');
});

test('the form: an example to start from, and Test fetches one picture and stores nothing', async ({ page }) => {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    const info = await admin.call({ type: 'lcards/info' }).catch(() => ({}));
    const tried = await admin.call({ type: 'lcards/weather/user_layer/test', layer: 'user_x', entry: {} }).catch((e) => e);
    test.skip(tried?.code === 'unknown_command', `this Home Assistant (${info.version}) runs the integration from before the test command: restart it`);
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    await page.goto('/lcards-config?tab=weather&sub=sources');
    const section = page.locator('lcards-weather-sources-tab [data-section="sources"]');
    const add = section.locator('[data-action="add-layer"]');
    await expect(add).toBeVisible({ timeout: 30_000 });
    await add.click();
    const form = section.locator('.user-form');
    const value = (field) => form.locator(`ha-selector[data-field="${field}"] input`).first().inputValue();
    // the example fills the form with a real source; only the confirmation is left to the user
    await form.locator('ha-button[data-action="example-layer"]').click();
    await expect.poll(() => value('name')).toBe('Earth at night');
    expect(await value('url')).toMatch(/^https:\/\/gibs\.earthdata\.nasa\.gov\/.*\{z\}\/\{y\}\/\{x\}\.png$/);
    await form.locator('ha-button[data-action="test-layer"]').click();
    await expect(form.locator('lcards-message', { hasText: 'Confirm that you may use this source.' })).toBeVisible();
    // (the test itself runs against the suite's own tiles: no test contacts a real provider)
    const retype = async (field, text) => { await form.locator(`ha-selector[data-field="${field}"] input`).first().fill(''); await form.locator(`ha-selector[data-field="${field}"] input`).first().click(); await page.keyboard.type(text); };
    await retype('url', `${BASE}/tiles/{z}/{x}/{y}.png`);
    await form.locator('ha-selector[data-field="rights"] ha-switch').click();
    const before = provider.requests.length;
    // (earlier tests of this file may have left layers of their own: the test adds none to them)
    const had = Object.keys((await admin.call({ type: 'lcards/weather/settings/get' })).user.layers).sort();
    await form.locator('ha-button[data-action="test-layer"]').click();
    const shown = form.locator('.trial[data-trial="ok"] img');
    await expect(shown).toBeVisible({ timeout: 30_000 });
    expect(await shown.evaluate((img) => img.decode().then(() => [img.naturalWidth, img.naturalHeight]))).toEqual([1024, 512]);
    await expect(form.locator('.trial .hint')).toContainText('Nothing was stored.');
    expect(provider.requests.length).toBeGreaterThan(before);
    await page.screenshot({ path: 'test-results/weather-user-layer-test.png', fullPage: true });
    const kept = await admin.call({ type: 'lcards/weather/settings/get' });
    expect(Object.keys(kept.user.layers).sort()).toEqual(had);
    expect((await admin.call({ type: 'lcards/weather/catalogue' })).layers.user_earth_at_night).toBeUndefined();
    // a source that fails says why, and changing the form takes the old answer away
    await retype('url', `${BASE}/nothing-here/{z}/{x}/{y}.png`);
    await expect(form.locator('.trial')).toBeHidden();
    await form.locator('ha-button[data-action="test-layer"]').click();
    await expect(form.locator('lcards-message[data-trial="failed"]')).toBeVisible({ timeout: 30_000 });
});

test('no address of a user layer reaches a browser but the administrator\'s settings; a key typed in the form is tested, saved and never read back', async ({ page }) => {
    const probe = await admin.call({ type: 'lcards/weather/user_layer/test', layer: 'user_x', entry: {}, key: 'x' }).catch((e) => e);
    test.skip(probe?.code === 'invalid_format' || probe?.code === 'unknown_command', 'this Home Assistant runs the integration from before a test took a key: restart it');
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    await settings({ user_layers: { user_test_tiles: tiles() } });
    // the catalogue is what every signed-in user reads, by command and by address
    const everyone = JSON.stringify([await admin.call({ type: 'lcards/weather/catalogue' }), await (await get('catalogue')).json(), await admin.call({ type: 'lcards/weather/frames', layer: 'user_test_tiles' })]);
    expect(everyone).toContain('user_test_tiles');
    expect(everyone).not.toContain('/tiles/');
    expect((await admin.call({ type: 'lcards/weather/catalogue' })).layers.user_test_tiles.sources[0].fetch).toBeUndefined();
    expect((await admin.call({ type: 'lcards/weather/settings/get' })).user.layers.user_test_tiles.fetch.url).toBe(`${BASE}/tiles/{z}/{x}/{y}.png`);
    // a key in the address is refused
    expect(await refused({ user_layers: { user_test_box: tiles({ fetch: { type: 'xyz', url: `${BASE}/tiles/{z}/{x}/{y}.png?appid=SECRET`, projection: 'web_mercator', zoom: 1 } }) } })).toMatch(/fetch\.url: the address holds a key \("appid"\)/);

    await page.goto('/lcards-config?tab=weather&sub=sources');
    const section = page.locator('lcards-weather-sources-tab [data-section="sources"]');
    const add = section.locator('[data-action="add-layer"]');
    await expect(add).toBeVisible({ timeout: 30_000 });
    await add.click();
    const form = section.locator('.user-form');
    const type = async (field, text) => { const input = form.locator(`ha-selector[data-field="${field}"] input`).first(); await input.fill(''); await input.click(); await page.keyboard.type(text); };
    await type('name', 'Test page layer');
    await type('url', `${BASE}/tiles/{z}/{x}/{y}.png?appid=TYPEDINADDRESS`);
    await type('credit', 'Tiles: Example');
    await type('creditUrl', 'https://example.org/terms');
    await form.locator('ha-selector[data-field="rights"] ha-switch').click();
    await form.locator('ha-button[data-action="test-layer"]').click();
    await expect(form.locator('lcards-message', { hasText: 'The address holds a key ("appid")' })).toBeVisible();
    await type('url', `${BASE}/tiles/{z}/{x}/{y}.png`);
    await form.locator('ha-selector[data-field="needsKey"] ha-switch').click();
    await type('keyName', 'appid');
    await type('key', 'PAGEKEY');
    await page.screenshot({ path: 'test-results/weather-user-layer-key.png', fullPage: true });
    const asked = provider.requests.length;
    await form.locator('ha-button[data-action="test-layer"]').click();
    await expect(form.locator('.trial[data-trial="ok"] img')).toBeVisible({ timeout: 30_000 });
    const sent = provider.requests.slice(asked).filter((r) => r.kind === 'tile');
    // (the form leaves the zoom to the integration: the deepest that needs at most 64 tiles)
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.every((r) => r.query.appid === 'PAGEKEY')).toBe(true);
    // the test stored nothing: no layer, no key
    let kept = await admin.call({ type: 'lcards/weather/settings/get' });
    expect(kept.user.layers.user_test_page_layer).toBeUndefined();
    expect(kept.keys.user_test_page_layer).toBeUndefined();
    // adding the layer stores its key with it, and nothing a browser reads holds it
    await form.locator('ha-button[data-action="save-layer"]').click();
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/settings/get' })).keys.user_test_page_layer, { timeout: 10_000 }).toEqual({ has_key: true });
    kept = await admin.call({ type: 'lcards/weather/settings/get' });
    expect(kept.user.sources.user_test_page_layer.auth).toEqual({ in: 'query', name: 'appid' });
    const all = JSON.stringify([kept, await admin.call({ type: 'lcards/weather/catalogue' }), await admin.call({ type: 'lcards/weather/status' })]);
    expect(all).not.toContain('PAGEKEY');
    // switching user layers off and on again keeps the layer's switch and its key
    await settings({ allow_user_layers: false });
    await settings({ allow_user_layers: true });
    kept = await admin.call({ type: 'lcards/weather/settings/get' });
    expect(kept.layers.user_test_page_layer).toEqual({ enabled: true });
    expect(kept.keys.user_test_page_layer).toEqual({ has_key: true });
    await settings({ user_layers: { user_test_page_layer: null, user_test_tiles: null } });
});

test('a signed-in user who is no administrator reads no address of a user layer by any command, nor why it failed', async () => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    // one layer that works and one whose source is not there, both held in use so the second fails
    await settings({ user_layers: { user_test_tiles: tiles(), user_test_box: tiles({ name: 'Test broken', fetch: { type: 'xyz', url: `${BASE}/nothing-here/{z}/{x}/{y}.png`, projection: 'web_mercator', zoom: 1 } }) } });
    await hold(['user_test_tiles', 'user_test_box']);
    await admin.callService('lcards', 'weather_refresh', { layer: 'user_test_box' });
    await expect.poll(async () => (await admin.call({ type: 'lcards/weather/status' })).layers.user_test_box?.error, { timeout: 30_000 }).toBeTruthy();
    const told = (await admin.call({ type: 'lcards/weather/status' })).layers.user_test_box.error;
    await withNonAdminUser(admin, async (user) => {
        const seen = [];
        for (const type of ['catalogue', 'status', 'areas']) seen.push(await user.call({ type: `lcards/weather/${type}` }));
        for (const layer of ['user_test_tiles', 'user_test_box']) seen.push(await user.call({ type: 'lcards/weather/frames', layer }));
        seen.push(await user.call({ type: 'lcards/weather/request', layer: 'user_test_tiles' }));
        const text = JSON.stringify(seen);
        expect(text).toContain('user_test_tiles');
        for (const secret of ['/tiles/', 'nothing-here']) expect(text, `no ${secret}`).not.toContain(secret);
        // (the layers' own entries name no host at all; the suite's built-in test source has the fixture's as its credit link)
        const own = JSON.stringify(['user_test_tiles', 'user_test_box'].flatMap((id) => [seen[0].layers[id], seen[0].sources[id], seen[1].layers[id]]));
        for (const secret of [FIXTURE_HOST, String(FIXTURE_PORT)]) expect(own, `no ${secret}`).not.toContain(secret);
        expect(seen[1].layers.user_test_box.error).toBe('the last fetch failed');
        expect(seen[0].layers.user_test_tiles.sources[0].fetch).toBeUndefined();
        // what holds the addresses is refused
        await expect(user.call({ type: 'lcards/weather/settings/get' })).rejects.toThrow(/unauthorized/);
        await expect(user.call({ type: 'lcards/weather/user_layer/test', layer: 'user_x', entry: {} })).rejects.toThrow(/unauthorized/);
    });
    // (the administrator still reads the real reason)
    expect(told).not.toBe('the last fetch failed');
    await settings({ user_layers: { user_test_tiles: null, user_test_box: null } });
});
