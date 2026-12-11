/**
 * The alert helper and the pages that follow it (reports/perf-open/full-pass.md, F1).
 *
 * `input_select.lcards_alert_mode` is the shared alert mode: every page follows it.
 * A page that followed a change used to write the same mode back when its transition
 * ended, as if it had started the change. The write was redundant, and on a slow
 * device it landed seconds later: an alert cleared in between came back (seen on the
 * lab tablets, 2026-12-11). A page writes the helper only for a change it started,
 * and not when another change has overtaken it.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const HELPER = 'input_select.lcards_alert_mode';
const OPTIONS = ['green_alert', 'red_alert', 'yellow_alert', 'blue_alert', 'gray_alert', 'black_alert'];

/** select_option calls on the alert helper so far. */
const writes = (page) => page.evaluate((helper) => /** @type {any} */ (window).__hass.serviceCalls
    .filter((c) => c.domain === 'input_select' && c.service === 'select_option' && c.data?.entity_id === helper)
    .map((c) => c.data.option), HELPER);
const mode = (page) => page.evaluate(() => window.lcards.getAlertMode());
const setHelper = (page, state) => page.evaluate(([helper, state, options]) => window.__setState(helper, { state, attributes: { options } }), [HELPER, state, OPTIONS]);

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '400', height: '120' });
    await setHelper(page, 'green_alert');
    // A change of the card's own entity makes the card pass hass on to the core, as
    // on a real page: the core's snapshot then knows the helper (it predates it here).
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await page.waitForTimeout(600);
    expect(await page.evaluate((helper) => window.lcards.core._currentHass?.states?.[helper]?.state, HELPER)).toBe('green_alert');
});

test('a page that follows the helper does not write the mode back', async ({ page }) => {
    await setHelper(page, 'red_alert');
    await expect.poll(() => mode(page), { timeout: 10_000 }).toBe('red_alert');
    await page.waitForTimeout(500);
    expect(await writes(page)).toEqual([]);

    await setHelper(page, 'green_alert');
    await expect.poll(() => mode(page), { timeout: 10_000 }).toBe('green_alert');
    await page.waitForTimeout(500);
    expect(await writes(page)).toEqual([]);
    await expectNoErrors(page);
});

test('a change the page starts itself is written to the helper, once', async ({ page }) => {
    await page.evaluate(() => window.lcards.setAlertMode('yellow_alert'));
    await expect.poll(() => mode(page), { timeout: 10_000 }).toBe('yellow_alert');
    await page.waitForTimeout(300);
    expect(await writes(page)).toEqual(['yellow_alert']);
    await expectNoErrors(page);
});

test('an alert shifting a themed section re-processes only the cards inside it (F2)', async ({ page }) => {
    // ThemeManager.refreshAlertScopes() shifts themed scopes that appeared during an
    // alert and tells the cards; every card on the page used to re-run its config
    // processing for one themed section.
    const counts = await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        const inside = await w.__mountExtra({ type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', text: { name: { content: 'INSIDE', show: true } } });
        const outside = w.__card;
        await new Promise((r) => setTimeout(r, 800));
        await w.lcards.setAlertMode('red_alert', { skipHelperSync: true, skipTransition: true });
        const out = { inside: 0, outside: 0, fresh: 0 };
        for (const [name, card] of [['inside', inside], ['outside', outside]]) {
            const original = card._processConfigAsync.bind(card);
            card._processConfigAsync = (/** @type {any[]} */ ...a) => { out[name]++; return original(...a); };
        }
        // A themed section appears: the element Home Assistant applied a theme to
        const scope = /** @type {any} */ (inside.parentElement);
        scope.__themes = { cacheKey: 'LCARS Test', keys: { '--lcars-ui-primary': '' } };
        scope.style.setProperty('--lcars-ui-primary', '#ff9966');
        out.fresh = w.lcards.core.themeManager.refreshAlertScopes();
        await new Promise((r) => setTimeout(r, 600));
        await w.lcards.setAlertMode('green_alert', { skipHelperSync: true, skipTransition: true });
        return out;
    });
    expect(counts.fresh).toBe(1);
    expect(counts).toMatchObject({ inside: 1, outside: 0 });
    await expectNoErrors(page);
});
