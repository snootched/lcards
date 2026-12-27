/**
 * A slider over a list of values (control.options, src/cards/slider-options.js): the handle
 * moves between the options, one position each; the scale shows one tick per option with its
 * label; the slider writes the option's value to its console key, or selects it on a select
 * entity.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const overlay = (card) => card.locator('.slider-input-overlay');
const now = (card) => overlay(card).evaluate((el) => [Number(el.getAttribute('aria-valuenow')), el.getAttribute('aria-valuetext')]);
const key = (page, name = 'view.level') => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('bridge', k), name);
const write = (page, values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', v), values);
const labels = (card) => card.evaluate((el) => [...el.shadowRoot.querySelectorAll('svg text')].map((t) => t.textContent.trim()).filter(Boolean));

test('named stops on a console key: one labelled tick each, the keyboard and a tap move between them', async ({ page }) => {
    const card = await mountCase(page, 'slider-options', { width: '420', height: '90' });
    await expect(overlay(card)).toHaveAttribute('aria-valuemin', '0');
    await expect(overlay(card)).toHaveAttribute('aria-valuemax', '2');
    await expect.poll(() => now(card)).toEqual([0, 'ORBIT']);
    // the scale: the three labels, and no numbers
    const shown = await labels(card);
    expect(shown.filter((t) => ['ORBIT', 'REGION', 'LOCAL'].includes(t))).toEqual(['ORBIT', 'REGION', 'LOCAL']);
    expect(shown.some((t) => /^\d/.test(t))).toBe(false);
    expect(await key(page)).toBeUndefined();
    await overlay(card).focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => now(card)).toEqual([1, 'REGION']);
    await expect.poll(() => key(page)).toBe(1);
    // a change from elsewhere moves the handle
    await write(page, { 'view.level': 2 });
    await expect.poll(() => now(card)).toEqual([2, 'LOCAL']);
    // a real tap near the track's start lands on the first option
    const box = await overlay(card).boundingBox();
    await page.mouse.click(box.x + 6, box.y + box.height / 2);
    await expect.poll(() => key(page)).toBe(0);
    await expect.poll(() => now(card)).toEqual([0, 'ORBIT']);
    // and one a little past the middle on the middle one (the nearest stop)
    await page.mouse.click(box.x + box.width * 0.6, box.y + box.height / 2);
    await expect.poll(() => key(page)).toBe(1);
    await expectNoErrors(page);
});

test('values that are not evenly spaced, and texts: each option is one position; the option\'s value is what is written', async ({ page }) => {
    const card = await mountCase(page, 'slider-options', { width: '420', height: '90' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', console: 'bridge', preset: 'gauge-basic',
        control: { key: 'time.span', default: 72, reset_after: 1, options: [{ value: 24, label: '24 H' }, { value: 72, label: '3 D' }, { value: 240, label: '10 D' }] },
    }));
    await expect.poll(() => now(card)).toEqual([1, '3 D']);
    await overlay(card).focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => key(page, 'time.span')).toBe(240);
    await expect.poll(() => now(card)).toEqual([2, '10 D']);
    // reset_after returns to the default's value, not to a place in the list
    await expect.poll(() => key(page, 'time.span'), { timeout: 4000 }).toBe(72);
    await expect.poll(() => now(card)).toEqual([1, '3 D']);
    // a number no option has: the nearest option
    await write(page, { 'time.span': 30 });
    await expect.poll(() => now(card)).toEqual([0, '24 H']);
    // texts
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', console: 'bridge', preset: 'gauge-basic',
        control: { key: 'mode', default: 'eco', options: ['eco', 'comfort', 'boost'] },
    }));
    await expect.poll(() => now(card)).toEqual([0, 'eco']);
    await overlay(card).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => key(page, 'mode')).toBe('boost');
    await expectNoErrors(page);
});

test('a select entity brings its own options: the slider shows its state and selects an option', async ({ page }) => {
    const card = await mountCase(page, 'slider-options', { width: '420', height: '90' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-slider', entity: 'input_select.demo_mode', preset: 'gauge-basic' }));
    // Auto is the first of Auto, Cool, Heat, Off
    await expect.poll(() => now(card)).toEqual([0, 'Auto']);
    await expect(overlay(card)).toHaveAttribute('aria-valuemax', '3');
    expect((await labels(card)).filter((t) => ['Auto', 'Cool', 'Heat', 'Off'].includes(t))).toEqual(['Auto', 'Cool', 'Heat', 'Off']);
    await overlay(card).focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => page.evaluate(() => window.__hass.serviceCalls.at(-1))).toMatchObject({ domain: 'input_select', service: 'select_option', data: { entity_id: 'input_select.demo_mode', option: 'Cool' } });
    // the entity changes: the handle follows
    await page.evaluate(() => window.__setState('input_select.demo_mode', 'Heat'));
    await expect.poll(() => now(card)).toEqual([2, 'Heat']);
    await expectNoErrors(page);
});
