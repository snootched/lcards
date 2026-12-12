/**
 * Touch plan phase 2 (2026-12-11): on_press / on_release animation triggers,
 * hold_action.hold_time / repeat / repeat_limit, and a denied action (card_denied,
 * on_denied) on the button card.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Record the animation triggers and sounds the page asks for. */
const spy = (page) => page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__triggers = [];
    w.__sounds = [];
    const am = w.lcards.core.animationManager;
    const trigger = am.triggerAnimations.bind(am);
    am.triggerAnimations = (id, t, ctx) => { w.__triggers.push(t); return trigger(id, t, ctx); };
    const stop = am.stopAnimations.bind(am);
    am.stopAnimations = (id, t) => { w.__triggers.push('stop:' + t); return stop(id, t); };
    const sm = w.lcards.core.soundManager;
    const play = sm.play.bind(sm);
    sm.play = (e, c) => { w.__sounds.push(e); return play(e, c); };
});
const triggers = (page) => page.evaluate(() => /** @type {any} */ (window).__triggers.filter((/** @type {string} */ t) => !t.endsWith('on_hover') && !t.endsWith('on_leave')));
const sounds = (page) => page.evaluate(() => /** @type {any} */ (window).__sounds.filter((/** @type {string} */ s) => s !== 'card_hover'));
const scripts = (page) => page.evaluate(() => /** @type {any} */ (window).__hass.serviceCalls
    .filter((/** @type {any} */ c) => c.domain === 'script').map((/** @type {any} */ c) => c.service));
const centre = async (page) => {
    const box = await page.locator('#mount > *').first().boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
};

test('on_press fires when the press starts; on_release stops it and fires when it ends', async ({ page }) => {
    await mountCase(page, 'button-press-release', { width: '400', height: '120' });
    await page.waitForTimeout(400);
    await spy(page);
    await page.mouse.move(...await centre(page));
    await page.mouse.down();
    await page.waitForTimeout(100);
    expect(await triggers(page)).toEqual(['on_press']);
    await page.mouse.up();
    await page.waitForTimeout(100);
    // the press ends, then the click is the tap
    expect(await triggers(page)).toEqual(['on_press', 'stop:on_press', 'on_release', 'on_tap']);
    await expectNoErrors(page);
});

test('a press that leaves the card ends with on_release too', async ({ page }) => {
    await mountCase(page, 'button-press-release', { width: '400', height: '120' });
    await page.waitForTimeout(400);
    await spy(page);
    const [x, y] = await centre(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 400, { steps: 4 });
    await page.waitForTimeout(100);
    expect(await triggers(page)).toEqual(['on_press', 'stop:on_press', 'on_release']);
    await page.mouse.up();
    await expectNoErrors(page);
});

test('hold_time, repeat and repeat_limit: four runs in all (the hold and three repeats), no tap', async ({ page }) => {
    await mountCase(page, 'button-hold-repeat', { width: '400', height: '120' });
    await page.waitForTimeout(400);
    const [x, y] = await centre(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(250);
    expect(await scripts(page)).toEqual([]);   // hold_time 300: not yet
    await page.waitForTimeout(1500);           // the hold at 300, repeats at 500, 700, 900, then the limit
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(await scripts(page)).toEqual(['stepped', 'stepped', 'stepped', 'stepped']);
    await expectNoErrors(page);
});

test('a short press is a tap: no hold, no repeat', async ({ page }) => {
    await mountCase(page, 'button-hold-repeat', { width: '400', height: '120' });
    await page.waitForTimeout(400);
    await page.mouse.click(...await centre(page));
    await page.waitForTimeout(300);
    expect(await scripts(page)).toEqual(['tapped']);
    await expectNoErrors(page);
});

test('a toggle on an unavailable entity: nothing sent, card_denied and on_denied', async ({ page }) => {
    await mountCase(page, 'button-denied', { width: '400', height: '120' });
    await page.evaluate(() => /** @type {any} */ (window).__setState('light.demo', 'unavailable'));
    await page.waitForTimeout(400);
    await spy(page);
    const calls = () => page.evaluate(() => /** @type {any} */ (window).__hass.serviceCalls.length);
    const before = await calls();
    await page.mouse.click(...await centre(page));
    await page.waitForTimeout(300);
    expect(await calls()).toBe(before);
    expect(await sounds(page)).toEqual(['card_denied']);
    expect(await triggers(page)).toContain('on_denied');
    // available again: an ordinary toggle with its sound
    await page.evaluate(() => /** @type {any} */ (window).__setState('light.demo', 'on'));
    await page.waitForTimeout(300);
    await page.mouse.click(...await centre(page));
    await page.waitForTimeout(300);
    expect(await calls()).toBe(before + 1);
    expect((await sounds(page)).slice(1)).toEqual(['toggle_off']);
    await expectNoErrors(page);
});
