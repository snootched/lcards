/**
 * Layout starters in Home Assistant's real card dialog on the dev instance, with a real
 * mouse and keyboard: the layout card editor's "Start from a starter" opens the starter
 * dialog, its questions are answered, and Create hands Home Assistant a whole weather
 * console. Every check reads what the dialog would save. The console is declared with the
 * integration (its scope and every key's default). Needs `npm run build`.
 *
 * Uses the console lcards_test_starter, removed afterwards.
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';
import { startDialog, openDialog, closeDialog, held, typeInto, clickOn, choose } from './card-dialog.mjs';

const TOKEN = readToken();
const DEVICE = '1c4d5e57-0000-4000-8000-0000000c57a7';
const CONSOLE = 'lcards_test_starter';

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');
test.setTimeout(180_000);

/** @type {import('@playwright/test').Page} */
let page;
/** @type {HAClient} */
let admin;
/** @type {string[]} */
const errors = [];

test.beforeAll(async ({ browser }) => {
    admin = await HAClient.connect(TOKEN);
    await ensureHelpers(admin);
    await ensureDashboard(admin);
    await admin.call({ type: 'lcards/console/declare', console: CONSOLE, scope: null });
    page = await (await browser.newContext({ viewport: { width: 1500, height: 1000 }, serviceWorkers: 'block' })).newPage();
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await startDialog(page, TOKEN, DEVICE);
});

test.afterAll(async () => {
    if (page) await closeDialog(page).catch(() => {});
    if (admin) {
        await admin.call({ type: 'lcards/console/declare', console: CONSOLE, scope: null }).catch(() => {});
        admin.close();
    }
});

test('a starter builds a whole weather console into the card Home Assistant would save, and declares its console', async () => {
    await openDialog(page, { type: 'custom:lcards-layout-card', layout: { 'grid-template-columns': '1fr', 'grid-template-rows': '1fr' }, cards: [], view_layout: { 'grid-area': 'main' } }, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="starters"]');
    const dialog = page.locator('lcards-layout-starter-dialog');
    // (the dialog's own box is in the top layer: its first question is what shows)
    await expect(dialog.locator('ha-selector[data-param="console_id"]')).toBeVisible();
    // the questions, answered with the keyboard and the mouse
    await typeInto(page, 'lcards-layout-starter-dialog ha-selector[data-param="console_id"]', CONSOLE);
    await choose(page, 'lcards-layout-starter-dialog ha-selector[data-param="scope"]', 'Shared: every display shows the same');
    await typeInto(page, 'lcards-layout-starter-dialog ha-selector[data-param="longitude"]', '-79.4');
    await typeInto(page, 'lcards-layout-starter-dialog ha-selector[data-param="layers"]', 'clouds, rain, air-temperature');
    await typeInto(page, 'lcards-layout-starter-dialog ha-selector[data-param="weather"]', '');
    await choose(page, 'lcards-layout-starter-dialog ha-selector[data-param="arrangement"]', 'Phone: one column');
    await clickOn(page, 'lcards-layout-starter-dialog ha-button[slot="primaryAction"]');
    await expect(dialog).toHaveCount(0);

    // what Home Assistant holds for the card: the console, in the phone grid, with this card's own place kept
    await expect.poll(async () => (await held(page, 'cards')).held?.length, { timeout: 10_000 }).toBe(5);
    const { held: card, editor } = await held(page);
    expect(editor).toEqual(card);
    expect(card.type).toBe('custom:lcards-layout-card');
    expect(card.view_layout).toEqual({ 'grid-area': 'main' });
    expect(card.layout['grid-template-areas']).toContain('"globe"');
    const flat = (cards) => cards.flatMap((c) => [c, ...(Array.isArray(c.cards) ? flat(c.cards) : [])]);
    const cards = flat(card.cards);
    for (const c of cards) expect(String(c.id).startsWith(`${CONSOLE}_`)).toBe(true);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    expect(globe.console).toBe(CONSOLE);
    expect(globe.camera.views.orbit.yaw).toBe(-79.4);
    // the layers as typed: the alias and the hyphen form are the catalogue's ids
    expect(globe.objects[0].layers.map((l) => l.layer)).toEqual(['air_temperature', 'precipitation', 'clouds']);
    expect(cards.some((c) => c.preset === 'timeline' && c.control.key === 'time.offset_h')).toBe(true);

    // the console is declared with the integration: shared, every key with its default, the time offset unsaved
    const declared = await admin.call({ type: 'lcards/console/get', console: CONSOLE });
    expect(declared.scope).toBe('shared');
    expect(declared.declaration.keys['layer.clouds.on']).toMatchObject({ type: 'boolean', default: true });
    expect(declared.declaration.keys['layer.precipitation.on']).toMatchObject({ type: 'boolean', default: false });
    expect(declared.declaration.keys['time.offset_h']).toMatchObject({ type: 'number', default: 0, saved: false });
    expect(declared.declaration.keys.field).toBeTruthy();
    expect(errors).toEqual([]);
});

test('a card that already has cards asks before a starter replaces them; Cancel keeps it as it was', async () => {
    const before = { type: 'custom:lcards-layout-card', layout: { 'grid-template-columns': '1fr' }, cards: [{ type: 'custom:lcards-button', preset: 'lozenge' }] };
    await openDialog(page, before, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="starters"]');
    await expect(page.locator('text="Replace this layout?" >> visible=true')).toBeVisible();
    const confirm = page.locator('ha-dialog:has-text("A starter replaces this card")');
    await confirm.locator('ha-button:has-text("Cancel")').click();
    await page.waitForTimeout(600);
    await expect(page.locator('lcards-layout-starter-dialog')).toHaveCount(0);
    expect((await held(page)).held).toEqual(before);
    // Replace opens the starter; Cancel there changes nothing either
    await clickOn(page, 'ha-button[data-action="starters"]');
    await confirm.locator('ha-button:has-text("Replace")').click();
    await expect(page.locator('lcards-layout-starter-dialog ha-selector[data-param="console_id"]')).toBeVisible();
    await clickOn(page, 'lcards-layout-starter-dialog ha-button[appearance="plain"]:has-text("Cancel")');
    await expect(page.locator('lcards-layout-starter-dialog')).toHaveCount(0);
    expect((await held(page)).held).toEqual(before);
    expect(errors).toEqual([]);
});
