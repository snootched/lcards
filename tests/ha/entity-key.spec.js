/**
 * entity_key (a card's entity from a console key) in Home Assistant's real card
 * dialog on the dev instance, with a real mouse and keyboard. Every check reads
 * what the dialog would save. Needs `npm run build`.
 *
 * - the field under the entity on the button, elbow, slider, select menu and keypad
 * - the entity as written stays; clearing the field takes only the key out
 * - the note while the card names no console
 * - the dialog's preview card follows the key, and a Jinja2 template with it
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';
import { startDialog, openDialog, closeDialog, dialogTab, held, typeInto, clickOn } from './card-dialog.mjs';

const TOKEN = readToken();
const DEVICE = '1c4d5e57-0000-4000-8000-0000000e4717';
const CONSOLE = 'lcards_test_entity_key';
const FIELD = 'ha-selector[data-field="entity_key"]';

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');
test.setTimeout(180_000);

/** @type {import('@playwright/test').Page} */
let page;
/** @type {string[]} */
const errors = [];

test.beforeAll(async ({ browser }) => {
    const admin = await HAClient.connect(TOKEN);
    await ensureHelpers(admin);
    await ensureDashboard(admin);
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

/** Held by the dialog and equal to the editor's own copy. */
async function saved(path = '') {
    const h = await held(page, path);
    expect(h.held, `the dialog holds what the editor has at ${path}`).toEqual(h.editor);
    return h.held;
}

/** Open the section whose header reads `header`, when the field is not showing yet. */
async function showField(header) {
    if (await page.locator(`${FIELD} >> visible=true`).count()) return;
    await clickOn(page, `lcards-form-section >> text="${header}"`);
    await expect(page.locator(`${FIELD} >> visible=true`).first()).toBeVisible();
}

/** The dialog's preview card. */
const preview = (tag, read) => page.evaluate(async ([tag, fn]) => {
    const w = /** @type {any} */ (window);
    const card = w.__deepIn(w.__dialog().shadowRoot, tag).find((el) => el.getClientRects().length);
    if (!card) return null;
    await card.updateComplete;
    return new Function('c', `return (${fn})(c)`)(card);
}, [tag, read.toString()]);

const BUTTON = {
    type: 'custom:lcards-button', console: CONSOLE, preset: 'lozenge', height: 60, entity: 'input_boolean.lcards_test_toggle',
    text: { name: { content: 'FOLLOW', show: true } },
};

test('button: the field writes the key beside the entity, and clearing it takes only the key out', async () => {
    await openDialog(page, BUTTON);
    await dialogTab(page, 'Config');
    await showField('Entity Configuration');
    await typeInto(page, FIELD, 'place.switch');
    expect(await saved('entity_key')).toBe('place.switch');
    expect(await saved('entity')).toBe('input_boolean.lcards_test_toggle');
    expect(await saved()).toEqual({ ...BUTTON, entity_key: 'place.switch' });
    await expect(page.locator('[data-entity-key-note] >> visible=true')).toHaveCount(0);

    // the preview follows the key, and returns to the entity as written
    await page.evaluate((c) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, { 'place.switch': 'input_boolean.lcards_test_visible' }), CONSOLE);
    await expect.poll(() => preview('lcards-button', (c) => c._entity?.entity_id ?? null)).toBe('input_boolean.lcards_test_visible');
    await page.evaluate((c) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, { 'place.switch': null }), CONSOLE);
    await expect.poll(() => preview('lcards-button', (c) => c._entity?.entity_id ?? null)).toBe('input_boolean.lcards_test_toggle');
    // what the dialog would save never holds the followed id
    expect(await saved('entity')).toBe('input_boolean.lcards_test_toggle');

    await typeInto(page, FIELD, '');
    expect(await saved()).toEqual(BUTTON);
});

test('a card with no console says so under the field', async () => {
    const { console: _c, ...bare } = BUTTON;
    await openDialog(page, bare);
    await dialogTab(page, 'Config');
    await showField('Entity Configuration');
    await typeInto(page, FIELD, 'place.switch');
    expect(await saved('entity_key')).toBe('place.switch');
    await expect(page.locator('[data-entity-key-note="console"] >> visible=true')).toHaveCount(1);
});

test('a Jinja2 template that names config.entity follows the key', async () => {
    await openDialog(page, {
        ...BUTTON, entity_key: 'place.jinja',
        text: { name: { content: '{{ config.entity }}', show: true } },
    });
    const texts = () => preview('lcards-button', (c) => [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.trim().toLowerCase()).join(' '));
    await expect.poll(texts, { timeout: 15_000 }).toContain('input_boolean.lcards_test_toggle');
    await page.evaluate((c) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, { 'place.jinja': 'input_boolean.lcards_test_visible' }), CONSOLE);
    await expect.poll(texts, { timeout: 15_000 }).toContain('input_boolean.lcards_test_visible');
    await page.evaluate((c) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, { 'place.jinja': null }), CONSOLE);
});

for (const [name, config, tab, header] of /** @type {const} */ ([
    ['elbow', { type: 'custom:lcards-elbow', console: CONSOLE, entity: 'input_boolean.lcards_test_toggle' }, 'Config', 'Entity'],
    ['slider', { type: 'custom:lcards-slider', console: CONSOLE, preset: 'shaped-horizontal', component: 'shaped', entity: 'input_number.lcards_test_value' }, 'Slider Track', 'Entity Configuration'],
    ['select menu', { type: 'custom:lcards-select-menu', console: CONSOLE, entity: 'input_select.lcards_test_mode' }, 'Config', 'Entity'],
    ['keypad', { type: 'custom:lcards-keypad', console: CONSOLE, entity: 'input_text.lcards_test_code' }, 'Config', 'Send to'],
])) {
    test(`${name}: the field writes the key and keeps the entity`, async () => {
        await openDialog(page, config);
        await dialogTab(page, tab);
        await showField(header);
        await typeInto(page, FIELD, 'place.thing');
        expect(await saved()).toEqual({ ...config, entity_key: 'place.thing' });
        await typeInto(page, FIELD, '');
        expect(await saved()).toEqual(config);
    });
}

test('no page errors from LCARdS', async () => {
    expect(errors).toEqual([]);
});
