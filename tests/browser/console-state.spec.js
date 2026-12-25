/**
 * Console state on a card (src/core/services/ConsoleStateService.js): a setting written
 * as { map_range: { key } } follows a console key, and the set-state action writes one.
 * The harness has no integration, so the console lives in memory, as it does on a
 * Home Assistant without the console_state capability.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** A value at a path of the card's live config. */
const at = (page, path) => page.evaluate((p) => p.split('.').reduce((o, k) => o?.[k], /** @type {any} */ (window).__card.config), path);
const key = (page, k, consoleId = 'bridge') => page.evaluate(([c, kk]) => /** @type {any} */ (window).lcards.core.consoleStateService.get(c, kk), [consoleId, k]);
const write = (page, values, consoleId = 'bridge') => page.evaluate(([c, v]) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, v), [consoleId, values]);
const tap = (page) => page.locator('lcards-button').first().click();

const BUTTON = (extra = {}) => ({
    type: 'custom:lcards-button', preset: 'lozenge', show_icon: true, console: 'bridge',
    text: { name: { content: 'CONSOLE', show: true } },
    style: { border: { width: { map_range: { key: 'level', input: [0, 100], output: [2, 12], smooth: 0, default: 4 } } } },
    icon_style: { rotation: { map_range: { key: 'lit', active: 180, inactive: 0, smooth: 0 } } },
    ...extra,
});

test('a setting follows a console key: its default first, then each write', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON());
    // no value yet: the binding's own default; a state binding with no default leaves the setting alone
    await expect.poll(() => at(page, 'style.border.width')).toBe(4);
    await write(page, { level: 50 });
    await expect.poll(() => at(page, 'style.border.width')).toBe(7);
    await write(page, { level: 100, lit: true });
    await expect.poll(() => at(page, 'style.border.width')).toBe(12);
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(180);
    await write(page, { lit: false });
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(0);
    // removing the key returns the setting to the binding's default
    await write(page, { level: null });
    await expect.poll(() => at(page, 'style.border.width')).toBe(4);
    // another console's key of the same name is not this card's
    await write(page, { level: 100 }, 'engineering');
    await page.waitForTimeout(100);
    expect(await at(page, 'style.border.width')).toBe(4);
    expect(JSON.stringify(await page.evaluate(() => /** @type {any} */ (window).__card.config))).not.toContain('map_range');
    await expectNoErrors(page);
});

test('set-state: a tap toggles a key, and the card that follows it changes', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ tap_action: { action: 'set-state', key: 'lit', toggle: true } }));
    await expect.poll(() => at(page, 'style.border.width')).toBe(4);
    await tap(page);
    await expect.poll(() => key(page, 'lit')).toBe(true);
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(180);
    await tap(page);
    await expect.poll(() => key(page, 'lit')).toBe(false);
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(0);
    await expectNoErrors(page);
});

test('set-state: a step stays inside its range, a value is set as it is, and the action can name another console', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ tap_action: { action: 'set-state', key: 'level', step: 40, min: 0, max: 100, default: 30 } }));
    await tap(page);
    await expect.poll(() => key(page, 'level')).toBe(70);
    await expect.poll(() => at(page, 'style.border.width')).toBe(9);
    await tap(page);
    await expect.poll(() => key(page, 'level')).toBe(100);
    await tap(page);
    await page.waitForTimeout(100);
    expect(await key(page, 'level')).toBe(100);

    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ tap_action: { action: 'set-state', console: 'engineering', key: 'field', value: 'warp_core' } }));
    await tap(page);
    await expect.poll(() => key(page, 'field', 'engineering')).toBe('warp_core');
    expect(await key(page, 'field')).toBeUndefined();
    await expectNoErrors(page);
});

// {console:key}: a text reads a key of the card's console (core/templates/console-tokens.js)
test('a text shows a console key with {console:key} and follows it', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const texts = () => page.evaluate(async () => {
        const c = /** @type {any} */ (window).__card;
        await c.updateComplete;
        return [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join('|');
    });
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', preset: 'lozenge', console: 'bridge', entity: 'light.demo',
        text: { name: { content: 'AT {console:place.name} [{console:lit}] {entity.state}', show: true } },
    });
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    // no value yet: nothing where the keys are
    await expect.poll(texts).toBe('AT [] ON');
    await write(page, { 'place.name': 'Cottage', lit: true });
    await expect.poll(texts).toBe('AT COTTAGE [ON] ON');
    await write(page, { 'place.name': 'Home', lit: false });
    await expect.poll(texts).toBe('AT HOME [OFF] ON');
    // another console's key of the same name is not this card's
    await write(page, { 'place.name': 'Engine room' }, 'engineering');
    await page.waitForTimeout(150);
    expect(await texts()).toBe('AT HOME [OFF] ON');
    // off the page a change is not followed; back on it, the text is current
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.__parent = w.__card.parentNode;
        w.__card.remove();
        w.lcards.core.consoleStateService.set('bridge', { 'place.name': 'Lake' });
        w.__parent.appendChild(w.__card);
    });
    await expect.poll(texts).toBe('AT LAKE [OFF] ON');
    await write(page, { 'place.name': null });
    await expect.poll(texts).toBe('AT [OFF] ON');
    await expectNoErrors(page);
});

test('a text with a console token on a card with no console stays empty there, without an error', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', preset: 'lozenge', text: { name: { content: 'AT {console:place.name}!', show: true } },
    });
    await write(page, { 'place.name': 'Cottage' });
    await expect.poll(() => page.evaluate(async () => {
        const c = /** @type {any} */ (window).__card;
        await c.updateComplete;
        return [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join('|');
    })).toBe('AT !');
    await expectNoErrors(page);
});
