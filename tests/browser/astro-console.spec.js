/**
 * Console keys on the astrometrics card: a setting written as { map_range: { key } }
 * follows the console state service as it follows an entity (a live key eases in place,
 * a key of another console is its own). The harness has no integration, so the console
 * lives in memory.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const sceneState = (page) => page.evaluate(() => {
    const s = /** @type {any} */ (document.querySelector('#mount > *'))?._scene?.debug?.();
    return s ? { ready: s.ready, frames: s.frames } : null;
});
async function sceneReady(page) {
    await expect.poll(async () => (await sceneState(page))?.ready && (await sceneState(page)).frames > 0, { timeout: 15_000 }).toBe(true);
}
const live = (page) => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().live);
const write = (page, consoleId, values) => page.evaluate(([c, v]) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, v), [consoleId, values]);

test('a sphere\'s opacity follows a console key and eases; another console\'s key drives its own setting', async ({ page }) => {
    await mountCase(page, 'astro-console', { width: '800' });
    await sceneReady(page);
    // no value yet: the binding's default
    await expect.poll(async () => (await live(page))['bubble.opacity']?.value, { timeout: 5000 }).toBeCloseTo(0.1, 6);

    await write(page, 'bridge', { shields: 100 });
    await page.waitForTimeout(150);
    const mid = (await live(page))['bubble.opacity'];
    expect(mid.to).toBeCloseTo(0.6, 6);
    expect(mid.value).toBeGreaterThan(0.1);
    expect(mid.value).toBeLessThan(0.6);
    await expect.poll(async () => (await live(page))['bubble.opacity'].value, { timeout: 3000 }).toBeCloseTo(0.6, 6);

    // the same key name on another console is not this binding's
    await write(page, 'engineering', { shields: 0, power: 100 });
    await expect.poll(async () => (await live(page))['core.size']?.value, { timeout: 5000 }).toBeCloseTo(60, 6);
    expect((await live(page))['bubble.opacity'].to).toBeCloseTo(0.6, 6);

    // removed: back to the default
    await write(page, 'bridge', { shields: null });
    await expect.poll(async () => (await live(page))['bubble.opacity'].to, { timeout: 3000 }).toBeCloseTo(0.1, 6);
    await expectNoErrors(page);
});
