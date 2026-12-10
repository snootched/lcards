/**
 * Renders per state change (2026-11-17, perf review item 12). A hass change of an
 * entity a card uses renders the new state at once; the template pass that follows
 * asked for one more render even when it had already asked for one itself (button,
 * slider) or found nothing changed (an elbow without templates): buttons and sliders
 * drew three times per change, the third identical. The DOM after every change was
 * compared with the old bundle's for every button, elbow and slider fixture.
 *
 * Since 2026-12-09 (reports/perf-animejs5, B2) a change that schedules a template pass
 * whose templates need no round trip (token, JavaScript) renders once: the render
 * waits for the pass (LCARdSCard.scheduleUpdate()), so the new state and its text
 * appear together. Cards with Jinja2 templates still render the state at once.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Count the card's renders from now on. */
const countRenders = (page) => page.evaluate(() => {
    const c = /** @type {any} */ (window).__card;
    const proto = Object.getPrototypeOf(c);
    /** @type {any} */ (window).__renders = 0;
    /** @type {any} */ (window).__texts = [];
    c.update = function (/** @type {any[]} */ ...a) {
        /** @type {any} */ (window).__renders++;
        const r = proto.update.apply(this, a);
        /** @type {any} */ (window).__texts.push(this.shadowRoot.textContent.replace(/\s+/g, ' '));
        return r;
    };
});
/** The text each render left, in order. */
const texts = (page) => page.evaluate(() => /** @type {any} */ (window).__texts);
const renders = (page) => page.evaluate(() => /** @type {any} */ (window).__renders);
const text = (page) => page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.textContent.replace(/\s+/g, ' '));

test('a button with a token template: one render per change, which already shows the new text', async ({ page }) => {
    await mountCase(page, 'button-text-token-update', { width: '400', height: '120' });
    await page.waitForTimeout(800);
    await countRenders(page);
    for (const v of ['12', '57', '93']) {
        await page.evaluate((v) => window.__setState('input_number.demo_level', v), v);
        await expect.poll(() => text(page), { timeout: 3000 }).toContain(v);
    }
    await page.waitForTimeout(400);
    expect(await renders(page)).toBe(3);
    // no render showed a stale value: each one has the value it was rendered for
    const seen = await texts(page);
    ['12', '57', '93'].forEach((v, i) => expect(seen[i]).toContain(v));
    await expectNoErrors(page);
});

test('an elbow without templates: one render per change', async ({ page }) => {
    await mountCase(page, 'elbow-entity-change', { width: '400', height: '200' });
    await page.waitForTimeout(800);
    await countRenders(page);
    for (const s of ['off', 'on', 'off']) {
        await page.evaluate((s) => window.__setState('light.demo', s), s);
        await page.waitForTimeout(300);
    }
    expect(await renders(page)).toBe(3);
    await expectNoErrors(page);
});

test('a slider: one render per change, the value follows', async ({ page }) => {
    await mountCase(page, 'slider-picard-column', { width: '200', height: '400' });
    await page.waitForTimeout(800);
    await countRenders(page);
    for (const v of ['15', '60']) {
        await page.evaluate((v) => window.__setState('input_number.demo_level', v), v);
        await page.waitForTimeout(400);
    }
    expect(await renders(page)).toBe(2);
    await expectNoErrors(page);
});
