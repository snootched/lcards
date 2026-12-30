/**
 * Alert feeds (outlines on a map: alert areas) on the dev Home Assistant: the real
 * integration fetching, thinning and serving a feed, the Weather page's Alert feeds
 * section, and an astrometrics card drawing the areas and selecting one with a real click.
 *
 * The feed under test is one of the user's own, pointed at the suite's own GeoJSON
 * (tests/ha/weather-fixture.mjs): no weather provider is contacted, and the built-in
 * Canadian feed is only checked to be there and off. The spec leaves the instance's own
 * feeds and layers alone, and does not run beside feeds it did not make.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, TEST_DASHBOARD, readToken, ensureDashboard } from './ha-client.mjs';
import { startWeatherFixture, FIXTURE_HOST, FIXTURE_PORT } from './weather-fixture.mjs';

const TOKEN = readToken();
const API = `${HA_URL}/api/lcards/weather`;
const BASE = `http://${FIXTURE_HOST}:${FIXTURE_PORT}`;
const OWN = ['user_test_alerts', 'user_test_page_feed'];
const FEED = { name: 'Test alerts', url: `${BASE}/alerts.geojson`, credit: 'Alerts made by the LCARdS test suite.', credit_url: 'https://lcards.unimatrix01.ca', confirm_rights: true };
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');
test.setTimeout(120_000);

/** @type {HAClient} */
let admin;
/** @type {Awaited<ReturnType<typeof startWeatherFixture>>} */
let provider;
/** @type {any} */
let before;
/** @type {(() => void)[]} */
const held = [];

const get = (path, headers = {}) => fetch(`${API}/${path}`, { headers: { Authorization: `Bearer ${TOKEN}`, ...headers } });
const settings = (changes) => admin.call({ type: 'lcards/weather/settings/set', changes });
const feeds = async () => (await admin.call({ type: 'lcards/weather/areas' })).feeds;
const login = (page) => page.addInitScript(({ token, hassUrl }) => {
    localStorage.setItem('hassTokens', JSON.stringify({ access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl, clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '' }));
    localStorage.setItem('lcards_device_id', '1c4d5e57-0000-4000-8000-0000000a7ea5');
}, { token: TOKEN, hassUrl: HA_URL });

async function reset() {
    await settings({ allow_user_layers: true }).catch(() => {});
    await settings({ user_areas: Object.fromEntries(OWN.map((id) => [id, null])) }).catch(() => {});
    await settings({ entity_areas: { entity_test_alerts: null } }).catch(() => {});
    await settings({ allow_local_sources: false }).catch(() => {});
    await settings({ allow_user_layers: false }).catch(() => {});
}

test.beforeAll(async () => {
    admin = await HAClient.connect(TOKEN);
    const list = await admin.call({ type: 'lcards/weather/areas' }).catch((e) => e);
    test.skip(list?.code === 'unknown_command' || !list?.feeds, 'this Home Assistant runs the integration from before alert feeds: restart it');
    before = await admin.call({ type: 'lcards/weather/settings/get' });
    test.skip(Object.keys(before.areas?.user?.feeds ?? {}).some((id) => !OWN.includes(id)) || Object.keys(before.user?.layers ?? {}).length > 0, 'this Home Assistant has feeds or layers of its own: the spec leaves them alone and does not run');
    provider = await startWeatherFixture();
    await ensureDashboard(admin);
    await reset();
});

test.afterAll(async () => {
    for (const release of held.splice(0)) await Promise.resolve(release()).catch(() => {});
    if (admin && before?.areas) {
        await reset();
        await settings({ allow_user_layers: !!before.allow_user_layers }).catch(() => {});
        if (before.allow_user_layers) await settings({ allow_local_sources: !!before.allow_local_sources }).catch(() => {});
    }
    admin?.close();
    await provider?.close();
});

test('the Canadian alerts feed is there and off; an endpoint for a feed that is off or unknown says so', async () => {
    const list = await feeds();
    expect(list.alerts_canada).toMatchObject({ name: 'Weather alerts, Canada', source: 'eccc', user: false, languages: ['en', 'fr'] });
    expect(list.alerts_canada.credit.credit).toBe('Data Source: Environment and Climate Change Canada');
    if (!list.alerts_canada.enabled) {
        const off = await get('areas/alerts_canada');
        expect(off.status).toBe(404);
        expect(off.headers.get('x-lcards-reason')).toBe('disabled');
    }
    expect((await get('areas/no_such_feed')).status).toBe(404);
    expect((await fetch(`${API}/areas/alerts_canada`)).status).toBe(401);
});

test('a feed of your own: fetched while held, read into the common shape, thinned, tagged, and gone when removed', async () => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    await settings({ user_areas: { user_test_alerts: FEED } });
    expect((await feeds()).user_test_alerts).toMatchObject({ enabled: true, user: true, count: 0 });
    expect(provider.requests.filter((r) => r.kind === 'alerts')).toEqual([]);
    held.push(await admin.subscribe({ type: 'lcards/weather/subscribe', layers: ['user_test_alerts'] }, () => {}));
    await expect.poll(async () => (await feeds()).user_test_alerts.count, { timeout: 40_000 }).toBe(2);
    const asked = provider.requests.filter((r) => r.kind === 'alerts');
    expect(asked).toHaveLength(1);
    expect(asked[0].headers['user-agent']).toMatch(/^LCARdS\//);
    const reply = await get('areas/user_test_alerts?lang=en');
    expect(reply.status).toBe(200);
    const body = await reply.json();
    // the more severe first; the feature with no shape is left out
    expect(body.areas.map((a) => [a.id, a.severity, a.kind, a.area])).toEqual([['squall', 2, 'warning', 'Southern Ontario'], ['wind', 1, 'advisory', 'West shore of Lake Michigan']]);
    expect(body.areas[0].title).toBe('Snow Squall Warning for Southern Ontario');
    expect(body.texts[body.areas[0].text]).toBe('Snow squalls are expected.');
    expect(body.areas[0].shape).toEqual([[[[-82, 42.5], [-78, 42.5], [-78, 45], [-82, 45], [-82, 42.5]]]]);
    expect(body.areas[0].until).toMatch(/Z$/);
    // the same answer again costs nothing
    const tag = reply.headers.get('etag');
    expect((await get('areas/user_test_alerts?lang=en', { 'If-None-Match': tag })).status).toBe(304);
    await settings({ user_areas: { user_test_alerts: null } });
    expect((await feeds()).user_test_alerts).toBeUndefined();
    expect((await get('areas/user_test_alerts')).status).toBe(404);
});

test('the Weather page: the Alert feeds section lists the feeds, and a feed of your own is added through its form', async ({ page }) => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    await login(page);
    await page.goto('/lcards-config?tab=weather&sub=areas');
    // (the feeds are a gallery: a tile each, "Add a feed of your own" as a tile, the picked one's detail beside them)
    const section = page.locator('lcards-weather-sources-tab [data-section="areas"]');
    await expect(section).toBeVisible({ timeout: 30_000 });
    await expect(section.locator('[data-area-feed="alerts_canada"] .name')).toHaveText('Weather alerts, Canada');
    await section.locator('[data-action="add-area-feed"]').click();
    const form = section.locator('lcards-form-section.area-form');
    await expect(form).toBeVisible();
    await form.locator('ha-button[data-action="save-area-feed"]').click();
    await expect(form.locator('lcards-message', { hasText: 'Give the feed a name.' })).toBeVisible();
    const type = async (field, text) => { await form.locator(`ha-selector[data-area-field="${field}"] input`).first().click(); await page.keyboard.type(text); };
    await type('name', 'Test page feed');
    await type('url', `${BASE}/alerts.geojson`);
    await type('credit', 'Alerts: the test suite');
    await type('creditUrl', 'https://lcards.unimatrix01.ca');
    await form.locator('ha-selector[data-area-field="rights"] ha-switch').click();
    await page.screenshot({ path: 'test-results/weather-area-feed-form.png', fullPage: true });
    await form.locator('ha-button[data-action="save-area-feed"]').click();
    await expect.poll(async () => (await feeds()).user_test_page_feed?.name, { timeout: 10_000 }).toBe('Test page feed');
    await expect(form).toBeHidden();
    await expect(section.locator('[data-area-feed="user_test_page_feed"] .name')).toHaveText('Test page feed');
    // how often it is checked: 10 minutes until chosen here
    expect((await feeds()).user_test_page_feed.refresh).toBe(600);
    const often = section.locator('ha-selector[data-area-refresh="user_test_page_feed"]');
    await expect(often).toContainText('Every 10 minutes');
    // (the feed just made is the picked one: its settings stand in its detail, with what the choice means)
    const panel = section.locator('[data-area-settings="user_test_page_feed"]');
    await expect(panel).toContainText('A new alert can appear on a display up to about 10 minutes after the source publishes it.');
    await often.locator('ha-picker-field').click();
    await often.locator('ha-dropdown-item').filter({ hasText: 'Every 30 minutes' }).first().click();
    await expect.poll(async () => (await feeds()).user_test_page_feed.refresh, { timeout: 10_000 }).toBe(1800);
    await expect(panel).toContainText('up to about 30 minutes after');
    await page.screenshot({ path: 'test-results/weather-area-feeds.png', fullPage: true });
    // switching off deletes the alerts it holds, so it asks: Cancel leaves the feed on, and its switch
    await expect.poll(async () => !!(await feeds()).user_test_page_feed.fetched, { timeout: 40_000 }).toBe(true);
    const tile = section.locator('[data-area-feed="user_test_page_feed"]');
    await expect(tile).toContainText('2 areas', { timeout: 15_000 });
    const toggle = section.locator('[data-area-switch="user_test_page_feed"]').first();
    await toggle.click();
    const ask = page.locator('ha-dialog:has-text("Switch off Test page feed?")');
    await expect(ask).toContainText('Its cached alerts are deleted (2 areas).');
    await ask.locator('ha-button:has-text("Cancel")').click();
    await expect(ask).toHaveCount(0);
    expect((await feeds()).user_test_page_feed.enabled).toBe(true);
    expect(await toggle.evaluate((el) => /** @type {any} */ (el).checked)).toBe(true);
    await toggle.click();
    await ask.locator('ha-button:has-text("Switch off")').click();
    await expect.poll(async () => (await feeds()).user_test_page_feed.enabled, { timeout: 15_000 }).toBe(false);
    // on again: nothing to lose, no question
    await toggle.click();
    await expect.poll(async () => (await feeds()).user_test_page_feed.enabled, { timeout: 15_000 }).toBe(true);
    await settings({ user_areas: { user_test_page_feed: null } });
});

test('alerts from an entity: a sensor tied to a place is a feed; its alerts follow the sensor and have no outline', async ({ page }) => {
    const list = await feeds();
    test.skip(!('waiting' in list.alerts_canada), 'this Home Assistant runs the integration from before alerts from an entity: restart it');
    // the other countries are there; nothing here switches one on
    expect(['alerts_germany', 'alerts_norway', 'alerts_united_states'].map((id) => list[id]?.credit.acronym)).toEqual(['DWD', 'MET', 'NWS']);
    const sensor = 'sensor.lcards_test_alerts';
    const state = (value, attributes) => fetch(`${HA_URL}/api/states/${sensor}`, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ state: value, attributes: { friendly_name: 'Test alerts', ...attributes } }) });
    const hour = (n) => new Date(Date.now() + n * 3600000).toISOString();
    try {
        await state('1', { alerts: [{ id: 'a', event: 'Wind Advisory', headline: 'Wind Advisory until noon', severity: 'Moderate', onset: hour(-1), ends: hour(5) }] });
        await login(page);
        await page.goto('/lcards-config?tab=weather&sub=areas');
        const section = page.locator('lcards-weather-sources-tab [data-section="areas"]');
        await section.locator('[data-action="add-entity-feed"]').click({ timeout: 30_000 });
        const form = section.locator('lcards-form-section.area-form');
        await form.locator('ha-button[data-action="save-entity-feed"]').click();
        await expect(form.locator('lcards-message', { hasText: 'Pick the sensor that holds the alerts.' })).toBeVisible();
        await page.screenshot({ path: 'test-results/weather-entity-feed-form.png', fullPage: true });
        await settings({ entity_areas: { entity_test_alerts: { name: 'Test alerts', entity: sensor, place: 'zone.home' } } });
        const read = async () => (await (await get('areas/entity_test_alerts?lang=en')).json()).areas;
        const [first] = await read();
        expect([first.title, first.severity, first.kind, first.shape]).toEqual(['Wind Advisory until noon', 1, 'advisory', []]);
        expect(first.at).toHaveLength(2);
        await page.reload();
        const tile = section.locator('[data-group="entity"] [data-area-feed="entity_test_alerts"]');
        await expect(tile).toContainText('1 alert', { timeout: 30_000 });
        await tile.click();
        await expect(section.locator('[data-area-detail="entity_test_alerts"]')).toContainText('dashed ring');
        await page.screenshot({ path: 'test-results/weather-entity-feed.png', fullPage: true });
        await state('0', { alerts: [] });
        await expect.poll(async () => (await read()).length, { timeout: 10_000 }).toBe(0);
    } finally {
        await settings({ entity_areas: { entity_test_alerts: null } }).catch(() => {});
        await fetch(`${HA_URL}/api/states/${sensor}`, { method: 'DELETE', headers: { Authorization: `Bearer ${TOKEN}` } });
    }
});

test('a card draws a feed\'s areas on a map, and a click selects one: its details reach the console', async ({ page }) => {
    await settings({ allow_user_layers: true });
    await settings({ allow_local_sources: true });
    await settings({ user_areas: { user_test_alerts: FEED } });
    await login(page);
    await page.goto(`/${TEST_DASHBOARD}/astro-areas`);
    const info = () => page.evaluate(() => window.lcards?.cards?.astrometrics?.get('lcards_test_astro_areas')?._scene?.debug().objectInfo('alerts') ?? null);
    // the card holds the feed in use, so the integration fetches it and the areas arrive
    await expect.poll(async () => (await info())?.shown, { timeout: 60_000 }).toEqual(['wind', 'squall']);
    expect(await info()).toMatchObject({ status: 'ok', on: 'region' });
    const name = page.locator('lcards-astrometrics-card').getByText('SNOW SQUALL', { exact: true });
    await expect(name).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: 'test-results/astro-areas-ha.png' });
    const box = await name.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const value = (key) => page.evaluate((k) => window.lcards.core.consoleStateService.get('lcards_test_areas', k), key);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('squall');
    expect(await value('alert.title')).toBe('Snow Squall Warning for Southern Ontario');
    expect(await value('alert.area')).toBe('Southern Ontario');
    expect(await value('alert.text')).toBe('Snow squalls are expected.');
    expect((await info()).selected).toBe('squall');
    // the feed changes at its source: the card follows after the next fetch (asked for now)
    provider.areas = [];
    await settings({ areas: { user_test_alerts: { enabled: false } } });
    await expect.poll(async () => (await info()).status, { timeout: 20_000 }).toBe('disabled');
    expect((await info()).shown).toEqual([]);
    await settings({ user_areas: { user_test_alerts: null } });
    provider.areas = null;
});
