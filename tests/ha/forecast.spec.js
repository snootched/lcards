/**
 * `forecast` (a card on a weather entity shows the forecast for a time) in Home
 * Assistant's real card dialog on the dev instance, with the instance's own weather
 * entity and Home Assistant's real forecast subscription. Needs `npm run build`.
 * Skipped when the instance has no weather entity with an hourly forecast.
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';
import { startDialog, openDialog, closeDialog, dialogTab, held, typeInto, clickOn } from './card-dialog.mjs';

const TOKEN = readToken();
const DEVICE = '1c4d5e57-0000-4000-8000-0000000f0ca5';
const CONSOLE = 'lcards_test_forecast';

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');
test.setTimeout(180_000);

/** @type {import('@playwright/test').Page} */
let page;
/** @type {string[]} */
const errors = [];
/** @type {string | null} a weather entity with an hourly forecast */
let weather = null;

test.beforeAll(async ({ browser }) => {
    const admin = await HAClient.connect(TOKEN);
    await ensureHelpers(admin);
    await ensureDashboard(admin);
    const states = await admin.call({ type: 'get_states' });
    weather = states.find((s) => s.entity_id.startsWith('weather.') && ((s.attributes.supported_features ?? 0) & 2))?.entity_id ?? null;
    admin.close();
    page = await (await browser.newContext({ viewport: { width: 1500, height: 1000 }, serviceWorkers: 'block' })).newPage();
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await startDialog(page, TOKEN, DEVICE);
});

test.afterAll(async () => {
    if (!page) return;
    await closeDialog(page).catch(() => {});
    const admin = await HAClient.connect(TOKEN);
    await admin.call({ type: 'lcards/storage/devices/clear', device_id: DEVICE }).catch(() => {});
    admin.close();
    await page.context().close();
});

async function saved(path = '') {
    const h = await held(page, path);
    expect(h.held, `the dialog holds what the editor has at ${path}`).toEqual(h.editor);
    return h.held;
}

const preview = (tag, read) => page.evaluate(async ([tag, fn]) => {
    const w = /** @type {any} */ (window);
    const card = w.__deepIn(w.__dialog().shadowRoot, tag).find((el) => el.getClientRects().length);
    if (!card) return null;
    await card.updateComplete;
    return new Function('c', `return (${fn})(c)`)(card);
}, [tag, read.toString()]);

const OFFSET = 'ha-selector[data-field="forecast.offset"]';

async function showFields(header) {
    if (await page.locator(`${OFFSET} >> visible=true`).count()) return;
    await clickOn(page, `lcards-form-section >> text="${header}"`);
    await expect(page.locator(`${OFFSET} >> visible=true`).first()).toBeVisible();
}

test('button: the forecast fields show on a weather entity, write the offset, and the preview shows that hour\'s forecast', async () => {
    test.skip(!weather, 'no weather entity with an hourly forecast on this instance');
    const config = { type: 'custom:lcards-button', preset: 'lozenge', height: 60, entity: weather, text: { name: { content: '{entity.attributes.temperature}', show: true } } };
    const reading = () => preview('lcards-button', (c) => [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.trim()).join(' '));
    await openDialog(page, config);
    await dialogTab(page, 'Config');
    await showFields('Entity Configuration');
    await expect(page.locator('ha-selector[data-field="forecast.type"] >> visible=true')).toHaveCount(1);
    // at 0 (nothing written yet) the preview is the entity as it is
    expect(await preview('lcards-button', (c) => c._entity?.attributes?.forecast_time ?? null)).toBe(null);
    // the reading comes formatted by Home Assistant, with its unit
    await expect.poll(reading, { timeout: 15_000 }).toMatch(/-?\d.*°/);
    await typeInto(page, OFFSET, 6);
    expect(await saved()).toEqual({ ...config, forecast: { offset: 6 } });
    // Home Assistant's own forecast arrives: the preview's entity is the entry six hours on
    await expect.poll(() => preview('lcards-button', (c) => typeof c._entity?.attributes?.forecast_time), { timeout: 20_000 }).toBe('string');
    const shown = await preview('lcards-button', (c) => ({ id: c._entity.entity_id, at: Date.parse(c._entity.attributes.forecast_time), temp: typeof c._entity.attributes.temperature, real: c.hass.states[c.config.entity].state }));
    expect(shown.id).toBe(weather);
    expect(shown.temp).toBe('number');
    // ...and so does the forecast's (the entity's own units are kept on it)
    await expect.poll(reading, { timeout: 15_000 }).toMatch(/-?\d.*°/);
    const hoursAhead = (shown.at - Date.now()) / 3_600_000;
    expect(hoursAhead).toBeGreaterThan(4.9);
    expect(hoursAhead).toBeLessThan(6.1);
    // far past any forecast: unavailable, never the weather now
    await typeInto(page, OFFSET, 2000);
    await expect.poll(() => preview('lcards-button', (c) => c._entity?.state)).toBe('unavailable');
    // what the dialog would save holds the offset, never a forecast
    expect(await saved('entity')).toBe(weather);
});

test('the fields do not show on an entity that is not a weather entity, and do with an entity from a key', async () => {
    await openDialog(page, { type: 'custom:lcards-button', preset: 'lozenge', height: 60, entity: 'input_boolean.lcards_test_toggle' });
    await dialogTab(page, 'Config');
    // (the section may be open already: the editor remembers it)
    if (!await page.locator('ha-selector[data-field="entity_key"] >> visible=true').count()) await clickOn(page, 'lcards-form-section >> text="Entity Configuration"');
    await expect(page.locator('ha-selector[data-field="entity_key"] >> visible=true')).toHaveCount(1);
    await expect(page.locator(`${OFFSET} >> visible=true`)).toHaveCount(0);
    await typeInto(page, 'ha-selector[data-field="entity_key"]', 'place.weather');
    await expect(page.locator(`${OFFSET} >> visible=true`)).toHaveCount(1);
});

for (const [name, config, tab, header] of /** @type {const} */ ([
    ['elbow', { type: 'custom:lcards-elbow' }, 'Config', 'Entity'],
    ['slider', { type: 'custom:lcards-slider', preset: 'gauge-basic' }, 'Slider Track', 'Entity Configuration'],
])) {
    test(`${name}: the offset field writes forecast.offset`, async () => {
        test.skip(!weather, 'no weather entity with an hourly forecast on this instance');
        const full = { ...config, console: CONSOLE, entity: weather };
        await openDialog(page, full);
        await dialogTab(page, tab);
        await showFields(header);
        await typeInto(page, OFFSET, 12);
        expect(await saved()).toEqual({ ...full, forecast: { offset: 12 } });
    });
}

test('no page errors from LCARdS', async () => {
    expect(errors).toEqual([]);
});
