/**
 * The Borg intro's other scenes: the assault (the cube takes the dashboard
 * apart) and the Queen. Each draws on WebGL2 in its own worker with its model
 * on the page, moves, and gives way to the tendril intro where WebGL2 is
 * missing. Headless Chromium has WebGL2 through SwiftShader.
 *
 * BORG_SHOTS=<dir> saves a screenshot of each case (for a look, not compared).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const SHOTS = process.env.BORG_SHOTS;

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} preset
 * @param {Object} params
 */
async function play(page, preset, params = {}) {
    await mountCase(page, 'button-on-show');
    await page.evaluate(({ preset, params }) => {
        window.lcards.core.screenEffectManager.play(preset, { duration: 60000, seed: 7, ...params });
    }, { preset, params });
}

/** @param {import('@playwright/test').Page} page @param {string} name */
async function shot(page, name) {
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

/** Without WebGL2 on the page */
async function noWebgl2(/** @type {import('@playwright/test').Page} */ page) {
    await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        // @ts-expect-error -- test stub: no webgl2 on the page
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
            return type === 'webgl2' ? null : get.call(this, type, ...rest);
        };
    });
}

for (const attack of ['cut', 'blast']) {
    test(`assault, ${attack}: draws on WebGL in its worker with the cube under it, and moves`, async ({ page }) => {
        test.setTimeout(60_000);
        await play(page, 'borg-assault', { attack, extent: 'part', portion: 40, interval: 400 });
        const scene = page.locator('canvas[data-lcards-scene="borg-assault"]');
        await expect(scene).toHaveAttribute('data-lcards-ready', 'true', { timeout: 20000 });
        await expect(scene).toHaveAttribute('data-lcards-targets', /^[1-9]\d*$/);
        const model = page.locator('canvas[data-lcards-borg-model]');
        await expect(model).toHaveCount(1);
        // the cube is under the worker's canvas, so the beams cross it
        expect(await page.evaluate(() => {
            const s = document.querySelector('canvas[data-lcards-scene="borg-assault"]');
            const m = document.querySelector('canvas[data-lcards-borg-model]');
            return !!(s && m && (m.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING));
        })).toBe(true);
        await page.waitForTimeout(5000);
        const first = await page.screenshot();
        await shot(page, `assault-${attack}`);
        await page.waitForTimeout(700);
        expect(first.equals(await page.screenshot()), 'frames differ').toBe(false);
        await expectNoErrors(page);
    });
}

test('assault, pieces: plating: the console plating face compiles and draws', async ({ page }) => {
    test.setTimeout(60_000);
    await play(page, 'borg-assault', { attack: 'mixed', pieces: 'plating', extent: 'part', portion: 50, interval: 300 });
    const scene = page.locator('canvas[data-lcards-scene="borg-assault"]');
    await expect(scene).toHaveAttribute('data-lcards-ready', 'true', { timeout: 20000 });
    await page.waitForTimeout(4500);
    await shot(page, 'assault-plating');
    await expect(page.locator('canvas[data-lcards-renderer="canvas"]')).toHaveCount(0);
    await expectNoErrors(page);
});

test('assault: with the whole screen taken the ending plays and the cube comes out on top', async ({ page }) => {
    test.setTimeout(90_000);
    await play(page, 'borg-assault', { attack: 'blast', interval: 250 });
    const scene = page.locator('canvas[data-lcards-scene="borg-assault"]');
    await expect(scene).toHaveAttribute('data-lcards-ready', 'true', { timeout: 20000 });
    const above = () => page.evaluate(() => {
        const s = document.querySelector('canvas[data-lcards-scene="borg-assault"]');
        const m = document.querySelector('canvas[data-lcards-borg-model]');
        return !!(s && m && (s.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING));
    });
    expect(await above(), 'under the scene while it fires').toBe(false);
    await expect.poll(above, { timeout: 40000, message: 'over the scene for the ending' }).toBe(true);
    await shot(page, 'assault-ending');
    await expectNoErrors(page);
});

test('assault: a resize lays the attack out again, the worker keeps running', async ({ page }) => {
    test.setTimeout(60_000);
    await play(page, 'borg-assault', { extent: 'part', portion: 40 });
    const scene = page.locator('canvas[data-lcards-scene="borg-assault"]');
    await expect(scene).toHaveAttribute('data-lcards-ready', 'true', { timeout: 20000 });
    const before = page.viewportSize() ?? { width: 1280, height: 720 };
    await page.setViewportSize({ width: before.height, height: before.width });
    await page.waitForTimeout(1500);
    await expect(scene).toHaveCount(1);
    await expect(scene).toHaveAttribute('data-lcards-targets', /^[1-9]\d*$/);
    const a = await page.screenshot();
    await page.waitForTimeout(700);
    expect(a.equals(await page.screenshot()), 'still drawing after the resize').toBe(false);
    await expectNoErrors(page);
});

test('queen: draws on WebGL with the Queen and Locutus on the page', async ({ page }) => {
    test.setTimeout(90_000);
    await play(page, 'borg-queen');
    const scene = page.locator('canvas[data-lcards-scene="borg-queen"]');
    await expect(scene).toHaveAttribute('data-lcards-ready', 'true', { timeout: 30000 });
    await expect(page.locator('canvas[data-lcards-borg-model]')).toHaveCount(2);
    await page.waitForTimeout(6000);
    const first = await page.screenshot();
    await shot(page, 'queen');
    await page.waitForTimeout(700);
    expect(first.equals(await page.screenshot()), 'frames differ').toBe(false);
    await expectNoErrors(page);
});

test('queen: exactly the alcoves asked for, laid out again on a resize', async ({ page }) => {
    test.setTimeout(60_000);
    await play(page, 'borg-queen', { alcoveCount: 5 });
    const scene = page.locator('canvas[data-lcards-scene="borg-queen"]');
    await expect(scene).toHaveAttribute('data-lcards-ready', 'true', { timeout: 30000 });
    // five drones and Locutus's own
    await expect(scene).toHaveAttribute('data-lcards-targets', '6');
    const before = page.viewportSize() ?? { width: 1280, height: 720 };
    await page.setViewportSize({ width: before.height, height: before.width });
    await page.waitForTimeout(1500);
    await expect(scene).toHaveAttribute('data-lcards-targets', '6');
    await expect(page.locator('canvas[data-lcards-borg-model]')).toHaveCount(2);
    const a = await page.screenshot();
    await shot(page, 'queen-portrait');
    await page.waitForTimeout(700);
    expect(a.equals(await page.screenshot()), 'still drawing after the resize').toBe(false);
    await expectNoErrors(page);
});

test('queen, locutus: false: only her model', async ({ page }) => {
    test.setTimeout(60_000);
    await play(page, 'borg-queen', { locutus: false });
    await expect(page.locator('canvas[data-lcards-scene="borg-queen"]')).toHaveAttribute('data-lcards-ready', 'true', { timeout: 30000 });
    await expect(page.locator('canvas[data-lcards-borg-model]')).toHaveCount(1);
    await expectNoErrors(page);
});

for (const preset of ['borg-assault', 'borg-queen']) {
    test(`${preset} without WebGL2: the tendril intro plays in its place`, async ({ page }) => {
        await noWebgl2(page);
        await play(page, preset);
        const canvas = page.locator('canvas[data-lcards-renderer]');
        await expect(canvas).toHaveCount(1);
        await expect(canvas).toHaveAttribute('data-lcards-renderer', 'canvas');
        await expect(page.locator('canvas[data-lcards-scene]')).toHaveCount(0);
        await expectNoErrors(page);
    });
}
