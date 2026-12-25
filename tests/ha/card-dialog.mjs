/**
 * Home Assistant's own card dialog (hui-dialog-edit-card) on the dev instance,
 * holding the real card editor. A spec drives it with a real mouse and keyboard
 * and checks what the dialog would save (its `_cardConfig`), not only the
 * editor's own copy: the dialog hands every config an editor reports back
 * through `setConfig`, which a standalone editor never sees.
 */
import { HA_URL, TEST_DASHBOARD } from './ha-client.mjs';

/**
 * Sign the page in, open the test dashboard in edit mode and load the dialog element.
 * @param {import('@playwright/test').Page} page @param {string} token @param {string} deviceId
 */
export async function startDialog(page, token, deviceId) {
    await page.addInitScript(({ token, hassUrl, deviceId }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
        localStorage.setItem('lcards_device_id', deviceId);
    }, { token, hassUrl: HA_URL, deviceId });
    await page.goto(`/${TEST_DASHBOARD}/cards?edit=1`);
    await page.waitForFunction(() => !!(document.querySelector('home-assistant')?.hass?.states && window.lcards?.core?.themeManager), null, { timeout: 40_000 });
    // open the dialog once through the UI: that loads Home Assistant's dialog element
    const edit = page.locator('hui-card-options ha-button').first();
    await edit.waitFor({ timeout: 40_000 });
    await edit.click();
    await page.waitForFunction(() => !!customElements.get('hui-dialog-edit-card'), null, { timeout: 30_000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.__deepIn = (root, selector) => { const out = []; const walk = (r) => { for (const el of r.querySelectorAll('*')) { if (el.matches(selector)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(root); return out; };
        w.__sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        w.__dialog = () => document.querySelector('home-assistant').shadowRoot.querySelector('hui-dialog-edit-card');
        w.__deep = (selector) => { const d = w.__dialog(); return d ? w.__deepIn(d.shadowRoot, selector) : []; };
    });
    await closeDialog(page);
}

/** Cancel the dialog: drops the unsaved changes without the "unsaved changes" question. @param {import('@playwright/test').Page} page */
export const closeDialog = (page) => page.evaluate(async () => {
    const d = /** @type {any} */ (document.querySelector('home-assistant').shadowRoot.querySelector('hui-dialog-edit-card'));
    if (!d) return;
    try { d._cancel(); } catch { /* closed */ }
    for (let i = 0; i < 30 && d._params !== undefined; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 200));
});

/**
 * Open the dialog on a card config; resolves with the editor's tab labels.
 * @param {import('@playwright/test').Page} page @param {Record<string, any>} config
 * @param {string | null} [editorTag] - the editor's element name, when it is not the usual one
 * @returns {Promise<string[]>}
 */
export async function openDialog(page, config, editorTag = null) {
    await closeDialog(page);
    return page.evaluate(async ({ config, editorTag }) => {
        const w = /** @type {any} */ (window);
        const ha = document.querySelector('home-assistant');
        const root = w.__deepIn(ha.shadowRoot, 'hui-root')[0];
        ha.dispatchEvent(new CustomEvent('show-dialog', { bubbles: true, composed: true, detail: {
            dialogTag: 'hui-dialog-edit-card', dialogImport: () => Promise.resolve(),
            dialogParams: { lovelaceConfig: root.lovelace.config, saveCardConfig: () => {}, cardConfig: config },
        } }));
        // (most editors are named after the card without its -card ending; the layout card's keeps it)
        const tag = editorTag ?? `${config.type.replace('custom:', '').replace(/-card$/, '')}-editor`;
        for (let i = 0; i < 80 && !w.__deep(tag)[0]; i++) await w.__sleep(100);
        const editor = w.__deep(tag)[0];
        if (!editor) throw new Error('the dialog did not show the card editor');
        w.__editor = editor;
        await editor.updateComplete;
        await w.__sleep(900);
        return w.__deep('ha-tab-group-tab').map((x) => x.textContent.trim());
    }, { config, editorTag });
}

/** Switch the editor to a tab by label and open its sections. @param {import('@playwright/test').Page} page @param {string} label */
export const dialogTab = (page, label) => page.evaluate(async (label) => {
    const w = /** @type {any} */ (window);
    const tab = w.__deep('ha-tab-group-tab').find((x) => x.textContent.trim() === label);
    if (!tab) throw new Error(`no tab ${label}: ${w.__deep('ha-tab-group-tab').map((x) => x.textContent.trim()).join(', ')}`);
    tab.click();
    await w.__sleep(600);
    for (let pass = 0; pass < 2; pass++) {
        for (const s of w.__deep('lcards-form-section, lcards-collapsible-section, ha-expansion-panel')) s.expanded = true;
        await w.__sleep(300);
    }
}, label);

/**
 * What Home Assistant holds for the card and would save, and the editor's own copy.
 * @param {import('@playwright/test').Page} page @param {string} [path] - a dotted path into the config
 * @returns {Promise<{ held: any, editor: any }>}
 */
export const held = (page, path = '') => page.evaluate((path) => {
    const w = /** @type {any} */ (window);
    const get = (o) => (path ? path.split('.').reduce((a, k) => a?.[k], o) : o);
    return { held: get(w.__dialog()?._cardConfig ?? {}), editor: get(w.__editor.config) };
}, path);

/**
 * Type into a field with the keyboard: click, select all, type, Tab away.
 * @param {import('@playwright/test').Page} page @param {string} selector - the field's host (ha-input, ha-selector)
 * @param {string | number} text
 */
export async function typeInto(page, selector, text) {
    const input = page.locator(`${selector} input >> visible=true`).first();
    await input.scrollIntoViewIfNeeded();
    await input.click();
    await page.keyboard.press('Control+a');
    if (String(text) === '') await page.keyboard.press('Delete');
    else await page.keyboard.type(String(text), { delay: 30 });
    await page.keyboard.press('Tab');
    await page.waitForTimeout(500);
}

/** Click something visible with the mouse. @param {import('@playwright/test').Page} page @param {string} selector */
export async function clickOn(page, selector) {
    const el = page.locator(`${selector} >> visible=true`).first();
    await el.scrollIntoViewIfNeeded();
    await el.click();
    await page.waitForTimeout(600);
}

/**
 * Choose an option of a dropdown with the mouse.
 * @param {import('@playwright/test').Page} page @param {string} selector - the dropdown's host @param {string} option - its label
 */
export async function choose(page, selector, option) {
    await clickOn(page, selector);
    await page.locator(`text="${option}" >> visible=true`).last().click({ timeout: 5000 });
    await page.waitForTimeout(600);
}
