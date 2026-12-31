/**
 * Home Assistant's own editor for "Perform action", inside LCARdS editors. Since 2027.1 it
 * is a row with a menu, and the action is edited in a dialog of Home Assistant's that writes
 * on every change through the row that opened it. An LCARdS editor that made its picker anew
 * when the config changed would lose every change after the first; and the row's Delete sends
 * an action with no name (the keypad ignored it, 2026-12-31).
 *
 * Real card dialog, real mouse and keyboard. Skipped before 2027.1, where the form is inline.
 * No action is run: nothing here presses Run.
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';
import { startDialog, openDialog, dialogTab, held, closeDialog } from './card-dialog.mjs';

const TOKEN = readToken();
const DEVICE = '1c4d5e57-0000-4000-8000-0000000ac710';
const CODE = 'input_text.lcards_test_code';
const ACTION = { action: 'perform-action', perform_action: 'input_text.set_value', target: { entity_id: CODE }, data: { value: 'a' } };
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA checks');
test.setTimeout(120_000);

/** @type {HAClient} */
let client;
test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    await ensureHelpers(client);
    await ensureDashboard(client);
});
test.afterAll(async () => { client?.close(); });
test.beforeEach(async ({ page }) => {
    await startDialog(page, TOKEN, DEVICE);
    const row = await page.evaluate(async () => {
        await /** @type {any} */ (await /** @type {any} */ (window).loadCardHelpers()).createCardElement({ type: 'button' }).constructor.getConfigElement();
        for (let i = 0; i < 50 && !customElements.get('hui-action-editor'); i++) await new Promise((r) => setTimeout(r, 100));
        return !!customElements.get('hui-perform-action-editor');
    });
    test.skip(!row, 'this Home Assistant edits the action inline (before 2027.1)');
});
test.afterEach(async ({ page }) => { await closeDialog(page).catch(() => {}); });

/** The first action row that is visible. @param {import('@playwright/test').Page} page */
const actionRow = (page) => page.locator('hui-perform-action-editor ha-automation-row >> visible=true').first();

/** Open the row's dialog and type into the action's text field. @param {import('@playwright/test').Page} page @param {string} text */
async function editValue(page, text) {
    await actionRow(page).scrollIntoViewIfNeeded();
    await actionRow(page).click({ position: { x: 60, y: 20 } });
    const field = page.locator('dialog-perform-action ha-service-control ha-selector-text input >> visible=true').first();
    await field.waitFor({ timeout: 15_000 });
    await field.click();
    await page.keyboard.press('Control+a');
    // (one change per key: each one goes through the row, the editor and the card dialog)
    await page.keyboard.type(text, { delay: 60 });
    await page.waitForTimeout(500);
}

/** @param {import('@playwright/test').Page} page */
async function closeActionDialog(page) {
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog-perform-action')).toHaveCount(0, { timeout: 10_000 });
}

/** Choose Delete in the row's menu. @param {import('@playwright/test').Page} page */
async function deleteAction(page) {
    await page.locator('hui-perform-action-editor ha-dropdown ha-icon-button >> visible=true').first().click();
    await page.locator('hui-perform-action-editor ha-dropdown-item[value="delete"] >> visible=true').first().click();
    await page.waitForTimeout(600);
}

test('button card: every change made in the action dialog reaches the card, and Delete takes the action out', async ({ page }) => {
    await openDialog(page, { type: 'custom:lcards-button', entity: CODE, tap_action: ACTION });
    await dialogTab(page, 'Actions');
    await editValue(page, 'engage');
    expect((await held(page, 'tap_action')).held).toEqual({ ...ACTION, data: { value: 'engage' } });
    await closeActionDialog(page);
    // the card dialog is still there, and a second round works too
    await editValue(page, 'stop');
    expect((await held(page, 'tap_action')).held).toEqual({ ...ACTION, data: { value: 'stop' } });
    await closeActionDialog(page);
    await deleteAction(page);
    const { held: after } = await held(page, 'tap_action');
    expect(after?.perform_action).toBeUndefined();
    await expect(page.locator('hui-perform-action-editor ha-automation-row >> visible=true')).toHaveCount(0);
});

test('keypad: the action a send key runs is edited in the dialog, and Delete takes it out', async ({ page }) => {
    const { action: _a, ...submit } = ACTION;
    await openDialog(page, { type: 'custom:lcards-keypad', submit_action: submit });
    await expect(actionRow(page)).toBeVisible({ timeout: 15_000 });
    await editValue(page, '1701');
    expect((await held(page, 'submit_action')).held).toEqual({ ...submit, data: { value: '1701' } });
    await closeActionDialog(page);
    await deleteAction(page);
    expect((await held(page)).held).not.toHaveProperty('submit_action');
    // the editor still offers an action, now with none picked
    await expect(page.locator('hui-perform-action-editor ha-button >> visible=true').first()).toBeVisible();
    await expect(page.locator('hui-perform-action-editor ha-automation-row >> visible=true')).toHaveCount(0);
});

test('Data Grid Studio: Home Assistant\'s action dialog opens over the Studio and every change reaches it', async ({ page }) => {
    await openDialog(page, { type: 'custom:lcards-data-grid', rows: [['A', 'B'], ['C', 'D']], cell_tap_action: ACTION });
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        w.__editor._openConfigurationStudio();
        const root = document.querySelector('home-assistant').shadowRoot;
        const find = () => w.__deepIn(root, 'lcards-data-grid-studio-dialog-v4')[0];
        for (let i = 0; i < 50 && !find(); i++) await w.__sleep(100);
        w.__studio = find();
        await w.__sleep(1500);
        for (const id of w.__deepIn(w.__studio.shadowRoot, 'ha-tab-group-tab').map((/** @type {any} */ t) => t.getAttribute('value'))) {
            w.__studio._activeTab = id;
            await w.__studio.updateComplete;
            const section = w.__deepIn(w.__studio.shadowRoot, 'lcards-form-section').find((/** @type {any} */ x) => x.header === 'Cell Actions');
            if (section) { section.expanded = true; break; }
        }
        await w.__sleep(800);
    });
    const studio = page.locator('lcards-data-grid-studio-dialog-v4');
    await expect(studio.locator('hui-perform-action-editor ha-automation-row')).toBeVisible();
    const working = () => page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig.cell_tap_action);
    for (const text of ['raise shields', 'lower shields']) {
        await editValue(page, text);
        expect(await working()).toEqual({ ...ACTION, data: { value: text } });
        await closeActionDialog(page);
        await expect(studio.locator('hui-perform-action-editor ha-automation-row')).toBeVisible();
    }
    await deleteAction(page);
    expect((await working())?.perform_action).toBeUndefined();
    await page.evaluate(() => /** @type {any} */ (window).__studio.remove());
});
