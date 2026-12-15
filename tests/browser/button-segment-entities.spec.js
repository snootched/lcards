/**
 * Schematic Phase 0 (reports/schematic-plan.md): a segment that names its own
 * entity follows that entity, not the card's, for number keys, exact-state keys,
 * a map_range animation and a text readout. Fixture:
 * button-segment-own-entities (the card follows light.demo; every segment
 * follows something else).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** @param {import('@playwright/test').Page} page @param {string} id */
const fill = (page, id) => page.evaluate((segId) => {
    const card = /** @type {any} */ (window).__card;
    return card.shadowRoot.querySelector(`#${segId}`)?.getAttribute('fill') ?? null;
}, id);

/** @param {import('@playwright/test').Page} page @param {string} id @param {any} value */
const set = (page, id, value) => page.evaluate(([e, v]) => window.__setState(e, v), [id, value]);

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-segment-own-entities');
    await set(page, 'light.demo', 'on');
    await set(page, 'input_number.lcards_test_power', '82');
    await set(page, 'input_number.lcards_test_shields', '50');
    await set(page, 'input_select.lcards_test_mode', 'gamma');
    await set(page, 'input_number.lcards_test_temperature', '40');
});

test('number keys follow the segment entity', async ({ page }) => {
    await expect.poll(() => fill(page, 'by_number')).toBe('#00ff00');
    await set(page, 'input_number.lcards_test_power', '10');
    await expect.poll(() => fill(page, 'by_number')).toBe('#ff0000');
    await expect.poll(() => fill(page, 'by_band')).toBe('#0000ff');
    await set(page, 'input_number.lcards_test_shields', '90');
    await expect.poll(() => fill(page, 'by_band')).toBe('#888888');
    await expectNoErrors(page);
});

test('exact-state keys follow the segment entity, in both style forms', async ({ page }) => {
    await expect.poll(() => fill(page, 'by_state')).toBe('#ff00ff');
    await expect.poll(() => fill(page, 'by_state_first')).toBe('#ff00ff');
    await set(page, 'input_select.lcards_test_mode', 'beta');
    await expect.poll(() => fill(page, 'by_state')).toBe('#00ffff');
    await expect.poll(() => fill(page, 'by_state_first')).toBe('#00ffff');
    await expectNoErrors(page);
});

test('the card entity does not leak into a segment with its own', async ({ page }) => {
    // light.demo flipping must not change parts that follow other entities
    await expect.poll(() => fill(page, 'by_number')).toBe('#00ff00');
    await set(page, 'light.demo', 'off');
    await page.waitForTimeout(200);
    expect(await fill(page, 'by_number')).toBe('#00ff00');
    expect(await fill(page, 'by_state')).toBe('#ff00ff');
});

test('a map_range animation duration follows the segment entity', async ({ page }) => {
    const speed = () => page.evaluate(() => {
        const am = /** @type {any} */ (window).lcards.core.animationManager;
        for (const [key, scope] of am.scopes) {
            if (!String(key).endsWith(':segment:pulse')) continue;
            const inst = scope.runningInstances.get('on_load')?.[0];
            return inst ? inst.speed : 'no instance';
        }
        return 'no scope';
    });
    await expect.poll(async () => typeof (await speed())).toBe('number');
    const slow = Number(await speed());
    await set(page, 'input_number.lcards_test_temperature', '100');
    await expect.poll(async () => Number(await speed())).toBeGreaterThan(slow * 1.5);
    await expectNoErrors(page);
});

test('a text readout follows the segment entity', async ({ page }) => {
    const text = () => page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.querySelector('#readout')?.textContent ?? null);
    await expect.poll(text).toContain('40');
    await set(page, 'input_number.lcards_test_temperature', '65');
    await expect.poll(text).toContain('65');
    await expectNoErrors(page);
});

test('a text readout lands on the last of several quick changes', async ({ page }) => {
    const text = () => page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.querySelector('#readout')?.textContent ?? null);
    for (const v of ['11', '23', '35', '47', '77']) await set(page, 'input_number.lcards_test_temperature', v);
    await expect.poll(text).toContain('77');
    await page.waitForTimeout(400);
    expect(await text()).toContain('77');
    // one change on its own, after a quiet spell
    await page.waitForTimeout(300);
    await set(page, 'input_number.lcards_test_temperature', '52');
    await page.waitForTimeout(300);
    expect(await text()).toContain('52');
    await expectNoErrors(page);
});
