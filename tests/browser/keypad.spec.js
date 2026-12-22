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

/** @param {import('@playwright/test').Locator} card */
const spySounds = (card) => card.evaluate((el) => {
    const c = /** @type {any} */ (el);
    c.__sounds = [];
    const play = c._playSound.bind(c);
    c._playSound = (/** @type {string} */ e) => { c.__sounds.push(e); return play(e); };
});
/** @param {import('@playwright/test').Locator} card */
const sounds = (card) => card.evaluate((el) => /** @type {any} */ (el).__sounds);

test('sounds: accepted after Home Assistant takes the entry, cleared on CLR', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await spySounds(card);
    await tapKey(card, '1');
    await tapKey(card, 'CLR');
    // CLR on an empty entry is quiet
    await tapKey(card, 'CLR');
    for (const d of ['1', '2', '3', '4']) await tapKey(card, d);
    await tapKey(card, 'ENT');
    await expect.poll(() => sounds(card)).toEqual(['keypad_clear', 'keypad_accept']);
});

test('a refused entry: the denied sound, DENIED in the readout, the readout shakes', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-phone', { width: '360' });
    // a light can't take an entry: refused without a call
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-keypad', entity: 'light.demo_kitchen', layout: 'phone' }));
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(13);
    await spySounds(card);
    await card.evaluate((el) => {
        const am = /** @type {any} */ (window).lcards.core.animationManager;
        const w = /** @type {any} */ (window);
        w.__triggers = [];
        const own = am.triggerAnimations.bind(am);
        am.triggerAnimations = (/** @type {string} */ id, /** @type {string} */ trigger, /** @type {any} */ ctx) => { w.__triggers.push([id, trigger]); return own(id, trigger, ctx); };
        w.__readoutId = /** @type {any} */ (el.shadowRoot?.querySelector('lcards-button'))?._overlayId;
    });
    await tapKey(card, '5');
    await tapKey(card, 'ENT');
    await expect.poll(() => readout(card)).toContain('DENIED');
    expect(await sounds(card)).toEqual(['keypad_denied']);
    const shook = await page.evaluate(() => { const w = /** @type {any} */ (window); return w.__triggers.some(([id, t]) => id === w.__readoutId && t === 'on_denied'); });
    expect(shook).toBe(true);
    // the readout's own animation is the shake; keys pulse on tap
    const anims = await card.evaluate((el) => [...(el.shadowRoot?.querySelectorAll('lcards-button') ?? [])].slice(0, 2).map((b) => /** @type {any} */ (b).config?.animations?.map((a) => `${a.trigger}:${a.preset}`)));
    expect(anims).toEqual([['on_denied:shake'], ['on_tap:pulse']]);
});

test('entrance: the keys come on in turn when the card is shown', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-entrance', { width: '360' });
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(13);
    // hidden ones while it plays (13 keys, 120 ms apart), none at the end
    const hidden = () => card.evaluate((el) => [...(el.shadowRoot?.querySelectorAll('lcards-button') ?? [])].filter((b) => /** @type {HTMLElement} */ (b).style.visibility === 'hidden').length);
    const seen = [];
    for (let i = 0; i < 12; i++) { seen.push(await hidden()); await page.waitForTimeout(80); }
    expect(Math.max(...seen)).toBeGreaterThan(0);
    await expect.poll(hidden, { timeout: 5000 }).toBe(0);
    await expectNoErrors(page);
});
