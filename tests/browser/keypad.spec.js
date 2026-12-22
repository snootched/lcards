/**
 * The keypad card (spike, 2026-12-22): keys type an entry held on the card, the
 * readout masks it, a submit sends it once. The pure parts are in
 * tests/core/keypad-config.test.js.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const ALARM = 'alarm_control_panel.demo_house';

/** @param {import('@playwright/test').Page} page */
async function mountAlarmPad(page, state = 'armed_away') {
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-phone', { width: '360' });
    await page.evaluate(([id, s]) => window.__setState(id, s), [ALARM, state]);
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(13);
    return card;
}

/** @param {import('@playwright/test').Locator} card */
const readout = (card) => card.locator('lcards-button').first().evaluate((el) => el.shadowRoot?.textContent?.replace(/\s+/g, ' ').trim() ?? '');

/** @param {import('@playwright/test').Page} page */
const alarmCalls = (page) => page.evaluate(() => window.__hass.serviceCalls.filter((c) => c.domain === 'alarm_control_panel').map((c) => ({ service: c.service, data: c.data })));

/** @param {import('@playwright/test').Locator} card @param {string} label */
async function tapKey(card, label) {
    const keys = card.locator('lcards-button');
    const n = await keys.count();
    for (let i = 1; i < n; i++) {
        const text = await keys.nth(i).evaluate((el) => el.shadowRoot?.textContent ?? '');
        if (text.replace(/\d{4}/, '').trim() === label) {
            await keys.nth(i).click();
            return;
        }
    }
    throw new Error(`no key ${label}`);
}

test('taps type a masked entry, ENT disarms the alarm with it once, the entry clears', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    for (const d of ['1', '2', '3', '4']) await tapKey(card, d);
    await expect.poll(() => readout(card)).toContain('• • • •');
    // max_length: a fifth digit is ignored
    await tapKey(card, '5');
    await tapKey(card, 'ENT');
    await expect.poll(() => alarmCalls(page)).toEqual([{ service: 'alarm_disarm', data: { entity_id: ALARM, code: '1234' } }]);
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    await expectNoErrors(page);
});

test('CLR empties the entry; the keyboard types, Backspace deletes, Enter sends', async ({ page }) => {
    const card = await mountAlarmPad(page, 'disarmed');
    await tapKey(card, '7');
    await tapKey(card, 'CLR');
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    await card.focus();
    await page.keyboard.type('905');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('1');
    await expect.poll(() => readout(card)).toContain('• • • _');
    await page.keyboard.press('Enter');
    // disarmed: the enter key arms (arm_mode away by default)
    await expect.poll(() => alarmCalls(page)).toEqual([{ service: 'alarm_arm_away', data: { entity_id: ALARM, code: '901' } }]);
    await expectNoErrors(page);
});

test('a key tap does not reach Home Assistant as an ll-custom event', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await page.evaluate(() => {
        window.__llCustom = 0;
        document.addEventListener('ll-custom', () => { window.__llCustom++; });
    });
    await tapKey(card, '1');
    await expect.poll(() => readout(card)).toContain('• _ _ _');
    expect(await page.evaluate(() => window.__llCustom)).toBe(0);
});

// 2026-12-22: every option of a select menu (so every key) has double_tap_action none, and
// a tap waited the 300 ms double-tap window for it: the readout ran a tap behind
test('a key tap types at once, not after the double-tap window', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    // the page's own clock: from the real pointer-up to the readout's change
    await card.evaluate((pad) => {
        const ro = pad.shadowRoot?.querySelector('lcards-button');
        const text = () => ro?.shadowRoot?.textContent ?? '';
        const before = text();
        const w = /** @type {any} */ (window);
        document.addEventListener('pointerup', () => { w.__up = performance.now(); }, { capture: true, once: true });
        const tick = () => { if (text() !== before) w.__typed = performance.now(); else requestAnimationFrame(tick); };
        tick();
    });
    const box = /** @type {{x: number, y: number, width: number, height: number}} */ (await card.locator('lcards-button').nth(1).boundingBox());
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__typed ?? null)).not.toBeNull();
    const ms = await page.evaluate(() => /** @type {any} */ (window).__typed - /** @type {any} */ (window).__up);
    expect(ms).toBeLessThan(200);
    await expect.poll(() => readout(card)).toContain('• _ _ _');
});
