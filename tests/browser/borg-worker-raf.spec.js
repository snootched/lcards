/**
 * Borg intro when the worker's requestAnimationFrame never fires (K3 tablet lab).
 *
 * A user's Android WebView tablet (SM-X230, WebView 150, Mali GPU) showed the
 * intro drawing nothing: the worker got WebGL2 and sent `ready`, its timers ran,
 * but its one requestAnimationFrame never fired (reports/kiosk/borg-diag.js,
 * verdict NO WORKER FRAMES; reports/kiosk-tablet-plan.md). Kiosk Satellite
 * freezes the WebView under screensavers and overlays without a
 * visibilitychange, which is the likely trigger (reports/kiosk-satellite-research.md).
 *
 * The stub below gives the intro's worker a requestAnimationFrame that never
 * calls back. Both renderers should still draw (K4: a watchdog falls back to a
 * timer loop). Until K4 lands these are expected failures: test.fail() turns
 * into an "unexpected pass" once the fix is in; then drop the test.fail() lines.
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

/** Wrap blob workers so their requestAnimationFrame never fires. */
async function stubWorkerRaf(page) {
    await page.addInitScript(() => {
        const RealWorker = window.Worker;
        /** @param {string | URL} url @param {WorkerOptions} [opts] */
        function StubWorker(url, opts) {
            const u = String(url);
            if (u.startsWith('blob:') && !(opts && opts.type === 'module')) {
                const prelude = `self.__rafCalls = 0; self.requestAnimationFrame = () => ++self.__rafCalls; self.cancelAnimationFrame = () => {};\nimportScripts(${JSON.stringify(u)});`;
                return new RealWorker(URL.createObjectURL(new Blob([prelude], { type: 'application/javascript' })), opts);
            }
            return new RealWorker(url, opts);
        }
        StubWorker.prototype = RealWorker.prototype;
        // @ts-expect-error -- test stub: a Worker whose requestAnimationFrame never fires
        window.Worker = StubWorker;
    });
}

/**
 * Mount, take a blank shot, play the intro, and say whether anything got drawn.
 * @param {import('@playwright/test').Page} page
 * @param {Object} params
 */
async function drawsWithoutWorkerRaf(page, params) {
    await stubWorkerRaf(page);
    await mountCase(page, 'button-on-show');
    const blank = await page.screenshot();
    await page.evaluate((p) => {
        window.lcards.core.screenEffectManager.play('borg-assimilation', { duration: 30000, siteCount: 4, seed: 7, ...p });
    }, params);
    const canvas = page.locator('canvas[data-lcards-renderer]');
    await expect(canvas).toHaveCount(1);
    await page.waitForTimeout(3000);
    const first = await page.screenshot();
    await page.waitForTimeout(700);
    const second = await page.screenshot();
    return { drawn: !first.equals(blank), moves: !first.equals(second) };
}

test('WebGL intro still draws and moves when worker frames never come', async ({ page }) => {
    test.fail(true, 'K4: Borg worker watchdog not built yet (reports/kiosk-tablet-plan.md)');
    const r = await drawsWithoutWorkerRaf(page, {});
    expect(r.drawn, 'something is drawn').toBe(true);
    expect(r.moves, 'frames differ').toBe(true);
});

test('classic intro still draws and moves when worker frames never come', async ({ page }) => {
    test.fail(true, 'K4: Borg worker watchdog not built yet (reports/kiosk-tablet-plan.md)');
    const r = await drawsWithoutWorkerRaf(page, { renderer: 'canvas' });
    expect(r.drawn, 'something is drawn').toBe(true);
    expect(r.moves, 'frames differ').toBe(true);
});
