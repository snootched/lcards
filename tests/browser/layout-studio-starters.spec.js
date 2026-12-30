/**
 * The Layout Studio's Starters tab (src/editor/dialogs/layout-studio/starters-tab.js): an answer the
 * starter cannot build with is refused in its own words, an answer changed after the starter was used is
 * not silently left out, leaving with something to lose asks, and a console the integration refuses is told.
 * Real clicks and keys in Home Assistant's own dialogs: tests/ha/layout-starter.spec.js.
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

const STUDIO = 'lcards-layout-studio-dialog';

/** The Studio on an empty layout card, on the weather console's questions */
async function open(page) {
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async (tag) => {
        await customElements.whenDefined('lcards-layout-card');
        await customElements.get('lcards-layout-card').getConfigElement();
        await customElements.whenDefined(tag);
        const studio = /** @type {any} */ (document.createElement(tag));
        studio.hass = window.__hass;
        studio.config = { type: 'custom:lcards-layout-card', cards: [] };
        /** @type {any} */ (window).__events = [];
        for (const name of ['config-changed', 'closed']) studio.addEventListener(name, (/** @type {any} */ e) => { if (e.target === studio) /** @type {any} */ (window).__events.push([name, e.detail?.saved === true]); });
        document.body.appendChild(studio);
        await studio.updateComplete;
        studio._openStarter = 'weather_console';
        await studio.updateComplete;
        /** @type {any} */ (window).__studio = studio;
    }, STUDIO);
}
/** Answer a question as its field does */
const answer = (page, key, value) => page.evaluate(async ([k, v]) => {
    const studio = /** @type {any} */ (window).__studio;
    studio._starterGroup = { starter: 'weather_console', id: 'advanced' };
    await studio.updateComplete;
    studio.shadowRoot.querySelector(`[data-param="${k}"]`).dispatchEvent(new CustomEvent('value-changed', { detail: { value: v } }));
    await studio.updateComplete;
}, [key, value]);
const action = (page, name) => page.evaluate(async (n) => {
    const studio = /** @type {any} */ (window).__studio;
    const button = studio.shadowRoot.querySelector(`[data-action="${n}"]`);
    if (!button.hasAttribute('disabled')) button.click();
    await new Promise((r) => setTimeout(r, 50));
    await studio.updateComplete;
}, name);
const seen = (page) => page.evaluate(() => {
    const studio = /** @type {any} */ (window).__studio, root = studio.shadowRoot;
    const use = root.querySelector('[data-action="use"]');
    return {
        problem: root.querySelector('[data-starter-problem]')?.message ?? null, field: !!root.querySelector('[data-problem="console_id"]'), stale: !!root.querySelector('[data-starter-stale]'),
        use: use?.textContent.trim(), disabled: use?.hasAttribute('disabled'), console: studio.config.console ?? null, cards: studio.config.cards.length,
    };
});

test('a console id that is not one is refused, and never becomes another console', async ({ page }) => {
    await open(page);
    await answer(page, 'console_id', 'Walk C!');
    expect(await seen(page)).toMatchObject({ problem: '"Walk C!" cannot be a console id. Use lowercase letters, digits, - and _, at most 32 of them.', field: true, disabled: true });
    await action(page, 'use');
    expect(await seen(page)).toMatchObject({ console: null, cards: 0 });
    await answer(page, 'console_id', 'walk_c');
    expect(await seen(page)).toMatchObject({ problem: null, field: false, disabled: false });
    await action(page, 'use');
    expect((await seen(page)).console).toBe('walk_c');
});

test('an answer changed after Use: the Studio says the layout has the old one, and Use it again brings it in', async ({ page }) => {
    await open(page);
    await answer(page, 'console_id', 'walk_c');
    await action(page, 'use');
    expect(await seen(page)).toMatchObject({ stale: false, use: 'Use this starter' });
    await answer(page, 'text_size', 'large');
    expect(await seen(page)).toMatchObject({ stale: true, use: 'Use it again' });
    // back to what it was: nothing to bring in
    await answer(page, 'text_size', 'standard');
    await answer(page, 'console_id', 'walk_d');
    expect((await seen(page)).stale).toBe(true);
    // (it replaces the cards, so it asks)
    await action(page, 'use');
    await page.locator('ha-dialog ha-button:has-text("Replace")').last().click();
    await expect.poll(async () => { const s = await seen(page); return [s.stale, s.console]; }).toEqual([false, 'walk_d']);
});

test('Escape with something to lose asks first; with nothing to lose it is left to the dialog', async ({ page }) => {
    await open(page);
    const escape = () => page.evaluate(() => {
        const dialog = /** @type {any} */ (window).__studio.shadowRoot.querySelector('ha-dialog');
        const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true });
        dialog.firstElementChild.dispatchEvent(e);
        return [e.defaultPrevented, dialog.preventScrimClose];
    });
    expect(await escape()).toEqual([false, false]);
    await answer(page, 'text_size', 'large');
    expect(await escape()).toEqual([true, true]);
    const question = page.locator('ha-dialog:has-text("is not saved yet")');
    await question.locator('ha-button:has-text("Stay")').click();
    expect(await page.evaluate(() => /** @type {any} */ (window).__events)).toEqual([]);
    await page.evaluate(() => document.querySelectorAll('body > ha-dialog').forEach((d) => d.remove()));
    await page.evaluate(() => { /** @type {any} */ (window).__studio._asking = false; });
    await escape();
    await page.locator('ha-dialog:has-text("is not saved yet") ha-button:has-text("Leave")').last().click();
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__events)).toEqual([['config-changed', false], ['closed', false]]);
});

test('a console the integration refuses: Save still saves, and says what was not kept and what to do', async ({ page }) => {
    await open(page);
    await answer(page, 'console_id', 'walk_c');
    await answer(page, 'scope', 'shared');
    await action(page, 'use');
    await page.evaluate(() => {
        const w = /** @type {any} */ (window), studio = w.__studio;
        studio.hass = { ...studio.hass, user: { ...studio.hass.user, is_admin: true }, connection: { ...studio.hass.connection, sendMessagePromise: (/** @type {any} */ m) => (m.type === 'lcards/console/declare' ? Promise.reject({ code: 'invalid_format', message: 'console: at most 16 declared consoles' }) : Promise.resolve({})) } };
        Object.defineProperty(w.lcards.core.integrationService, 'capabilities', { configurable: true, get: () => new Set(['console_state']) });
        studio._handleSave();
    });
    expect(await page.evaluate(() => /** @type {any} */ (window).__events)).toEqual([['config-changed', true], ['closed', false]]);
    const told = page.locator('ha-dialog:has-text("did not register the console")');
    await expect(told).toContainText('"walk_c"');
    await expect(told).toContainText('at most 16 declared consoles');
    await expect(told).toContainText('not the shared or per user values you asked for');
    await expect(told).toContainText('LCARdS Config > Storage');
});

test('LCARdS Config > Storage lists the consoles and deletes one, after a question', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        w.__sent = [];
        let consoles = [{ console: 'wall', scope: 'shared', keys: 3, held: 1 }, { console: 'walk_a', scope: 'device', keys: 71, held: 2 }, { console: 'mine', scope: 'device', keys: null, held: 1 }];
        const hass = { ...w.__hass, connection: { ...w.__hass.connection, sendMessagePromise: async (/** @type {any} */ m) => {
            if (m.type === 'lcards/storage/get') return { value: { sounds: 1 } };
            if (m.type === 'lcards/console/list') return { limit: 16, consoles };
            if (m.type === 'lcards/console/declare') { w.__sent.push(m); consoles = consoles.filter((c) => c.console !== m.console); return {}; }
            return {};
        } } };
        const service = w.lcards.core.integrationService;
        Object.defineProperty(service, 'available', { configurable: true, get: () => true });
        Object.defineProperty(service, 'isReady', { configurable: true, get: () => true });
        // the panel is a lazy chunk: its shell loads it, with the tabs
        const shell = document.createElement('lcards-config-panel');
        document.body.appendChild(shell);
        await customElements.whenDefined('lcards-storage-explorer-tab');
        shell.remove();
        const el = /** @type {any} */ (document.createElement('lcards-storage-explorer-tab'));
        el.hass = hass;
        document.body.appendChild(el);
    });
    const section = page.locator('lcards-storage-explorer-tab lcards-form-section[data-section="consoles"]');
    await expect(section).toHaveAttribute('secondary', '2 of 16 registered');
    const rows = () => section.locator('.console-row').evaluateAll((all) => all.map((r) => r.querySelector('.hint').textContent.trim()));
    expect(await rows()).toEqual(['Shared · 3 keys', 'Per device · 71 keys · values of 2 devices', 'Per device · not registered · values of 1 device']);
    await section.locator('[data-console="walk_a"] ha-icon-button').evaluate((b) => /** @type {any} */ (b).click());
    const question = page.locator('ha-dialog:has-text("permanently deletes what is kept")');
    expect(await page.evaluate(() => /** @type {any} */ (window).__sent)).toEqual([]);
    await question.locator('ha-button:has-text("Delete")').click();
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__sent)).toEqual([{ type: 'lcards/console/declare', console: 'walk_a', scope: null }]);
    await expect.poll(async () => (await rows()).length).toBe(2);
});
