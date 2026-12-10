/**
 * Nodes stay across renders (2026-12-09 perf review). The button family renders its
 * generated SVG through morphMarkup() (src/utils/morph-markup.js): a state change
 * writes the attributes and texts that changed instead of replacing the whole SVG, so
 * handlers, running animations and a texture's canvas host survive it.
 * `?lcards_morph=0` renders through unsafeHTML() as before, for comparing on a device.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Remember the nodes a state change must keep, and count the nodes added from now on. */
const watch = (page) => page.evaluate(() => {
    const w = /** @type {any} */ (window);
    const root = w.__card.shadowRoot;
    w.__kept = {
        svg: root.querySelector('.button-container > svg'),
        group: root.querySelector('[data-overlay-id="button"]'),
        bg: root.querySelector('.button-bg, .elbow-bg'),
        texture: root.querySelector('.button-texture-host'),
        canvas: root.querySelector('canvas'),
    };
    w.__added = 0;
    new MutationObserver((records) => {
        for (const r of records) for (const n of r.addedNodes) w.__added += n.nodeType === 1 ? 1 : 0;
    }).observe(root, { childList: true, subtree: true });
});
const kept = (page) => page.evaluate(() => {
    const w = /** @type {any} */ (window);
    const root = w.__card.shadowRoot;
    const now = {
        svg: root.querySelector('.button-container > svg'),
        group: root.querySelector('[data-overlay-id="button"]'),
        bg: root.querySelector('.button-bg, .elbow-bg'),
        texture: root.querySelector('.button-texture-host'),
        canvas: root.querySelector('canvas'),
    };
    return {
        svg: now.svg === w.__kept.svg, group: now.group === w.__kept.group, bg: now.bg === w.__kept.bg,
        texture: now.texture === w.__kept.texture, canvas: now.canvas === w.__kept.canvas,
        added: w.__added, fill: now.bg?.getAttribute('fill'), text: root.textContent.replace(/\s+/g, ' '),
    };
});

test('a button keeps its nodes when its entity changes, and still shows the change', async ({ page }) => {
    await mountCase(page, 'button-text-token-update', { width: '400', height: '120' });
    await page.waitForTimeout(800);
    await watch(page);
    for (const v of ['12', '57', '93']) {
        await page.evaluate((v) => window.__setState('input_number.demo_level', v), v);
        await expect.poll(async () => (await kept(page)).text, { timeout: 3000 }).toContain(v);
    }
    const after = await kept(page);
    expect(after.text).toContain('HIGH');
    expect(after).toMatchObject({ svg: true, group: true, bg: true, added: 0 });
    await expectNoErrors(page);
});

test('a state colour change is an attribute write, not new nodes', async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '400', height: '120' });
    await page.waitForTimeout(800);
    await watch(page);
    const before = (await kept(page)).fill;
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(async () => (await kept(page)).fill, { timeout: 3000 }).not.toBe(before);
    expect(await kept(page)).toMatchObject({ svg: true, group: true, bg: true, added: 0 });
    await expectNoErrors(page);
});

test('a textured button keeps its texture host and canvas when its label changes', async ({ page }) => {
    await mountCase(page, 'button-texture-pulse', { width: '400', height: '120' });
    await page.waitForTimeout(1000);
    await watch(page);
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-button', preset: 'lozenge',
        text: { name: { content: 'STAND BY', show: true } },
        shape_texture: { preset: 'pulse', opacity: 0.8, config: { color: '#cc4444' } },
    }));
    await expect.poll(async () => (await kept(page)).text, { timeout: 3000 }).toContain('STAND BY');
    const after = await kept(page);
    expect(after.canvas).toBe(true);
    expect(after).toMatchObject({ svg: true, texture: true });
    await expectNoErrors(page);
});

test('an elbow keeps its nodes when its entity changes', async ({ page }) => {
    await mountCase(page, 'elbow-entity-change', { width: '400', height: '200' });
    await page.waitForTimeout(800);
    await watch(page);
    for (const s of ['off', 'on']) {
        await page.evaluate((s) => window.__setState('light.demo', s), s);
        await page.waitForTimeout(400);
    }
    expect(await kept(page)).toMatchObject({ svg: true, group: true, bg: true });
    await expectNoErrors(page);
});

test('?lcards_morph=0 renders through unsafeHTML: every change replaces the SVG', async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '400', height: '120', lcards_morph: '0' });
    await page.waitForTimeout(800);
    await watch(page);
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(async () => (await kept(page)).svg, { timeout: 3000 }).toBe(false);
    await expectNoErrors(page);
});

/** Inline opacity on the animated group (the button's own overlay element). */
const groupOpacity = (page) => page.evaluate(() => {
    const g = /** @type {any} */ (window).__card.shadowRoot.querySelector('[data-overlay-id="button"]');
    return g?.style.opacity ?? null;
});

test('a finished on_load animation keeps its end state through a change, without playing again', async ({ page }) => {
    await mountCase(page, 'button-fade-hold', { width: '400', height: '120' });
    await expect.poll(() => groupOpacity(page), { timeout: 4000 }).toBe('0.3');
    await page.waitForTimeout(500);
    // replaced nodes used to drop the value and replay the fade to the same end: now it just stays
    const seen = await page.evaluate(async () => {
        const g = () => /** @type {any} */ (window).__card.shadowRoot.querySelector('[data-overlay-id="button"]');
        window.__setState('light.demo', 'off');
        const out = new Set();
        for (let i = 0; i < 15; i++) { await new Promise((r) => setTimeout(r, 40)); out.add(g()?.style.opacity); }
        return [...out];
    });
    expect(seen).toEqual(['0.3']);
    await expectNoErrors(page);
});

test('a finished tap animation keeps its end value until the card changes, then lets it go (as replaced nodes did)', async ({ page }) => {
    await mountCase(page, 'button-fade-hold', { width: '400', height: '120' });
    await page.evaluate((cfg) => window.__reconfigure(cfg), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', tap_action: { action: 'none' }, interactive: true,
        text: { name: { content: 'FADE', show: true }, label: { content: '{entity.state}', show: true, position: 'top-right' } },
        animations: [{ trigger: 'on_tap', preset: 'fade', params: { from: 1, to: 0.3, duration: 300 } }],
    });
    await page.waitForTimeout(800);
    const box = await page.locator('#mount > *').first().boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => groupOpacity(page), { timeout: 3000 }).toBe('0.3');
    await page.waitForTimeout(300);
    expect(await groupOpacity(page)).toBe('0.3');
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(() => groupOpacity(page), { timeout: 3000 }).toBe('');
    await expectNoErrors(page);
});

test('a looping animation keeps running through a change of the card', async ({ page }) => {
    await mountCase(page, 'button-texture-pulse', { width: '400', height: '120' });
    await page.evaluate((cfg) => window.__reconfigure(cfg), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        text: { name: { content: 'PULSE', show: true }, label: { content: '{entity.state}', show: true, position: 'top-right' } },
        animations: [{ trigger: 'on_load', preset: 'pulse', loop: true, params: { duration: 600 } }],
    });
    await page.waitForTimeout(800);
    const running = () => page.evaluate(() => {
        let n = 0;
        window.lcards.core.animationManager.scopes.forEach((sd) => sd.runningInstances?.forEach((l) => l.forEach((i) => { if (i && !i.completed && !i.paused) n++; })));
        return n;
    });
    expect(await running()).toBeGreaterThan(0);
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await page.waitForTimeout(500);
    expect(await running()).toBeGreaterThan(0);
    await expectNoErrors(page);
});
