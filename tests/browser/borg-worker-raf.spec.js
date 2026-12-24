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
 * calls back. Both renderers still draw: since K4 each worker frame is covered
 * by a timer, and a stalled rAF runs the loop on ~30 fps timers.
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
 * The layout is pinned (sites, tendrils per site, seed): another count moves every
 * site's random start, and a layout whose first site starts after 4 s is still blank here.
 * @param {import('@playwright/test').Page} page
 * @param {Object} params
 */
async function drawsWithoutWorkerRaf(page, params) {
    await stubWorkerRaf(page);
    await mountCase(page, 'button-on-show');
    const blank = await page.screenshot();
    await page.evaluate((p) => {
        window.lcards.core.screenEffectManager.play('borg-assimilation', { duration: 30000, siteCount: 4, tendrilsPerSite: 8, seed: 7, ...p });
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
    const r = await drawsWithoutWorkerRaf(page, {});
    expect(r.drawn, 'something is drawn').toBe(true);
    expect(r.moves, 'frames differ').toBe(true);
});

test('classic intro still draws and moves when worker frames never come', async ({ page }) => {
    const r = await drawsWithoutWorkerRaf(page, { renderer: 'canvas' });
    expect(r.drawn, 'something is drawn').toBe(true);
    expect(r.moves, 'frames differ').toBe(true);
});

/**
 * Mount, play the intro with normal worker frames, and say whether it moves.
 * @param {import('@playwright/test').Page} page
 * @param {Object} params
 */
async function drawsWithWorkerRaf(page, params) {
    await mountCase(page, 'button-on-show');
    const blank = await page.screenshot();
    await page.evaluate((p) => {
        window.lcards.core.screenEffectManager.play('borg-assimilation', { duration: 30000, siteCount: 4, tendrilsPerSite: 8, seed: 7, ...p });
    }, params);
    await expect(page.locator('canvas[data-lcards-renderer]')).toHaveCount(1);
    await page.waitForTimeout(3000);
    const first = await page.screenshot();
    await page.waitForTimeout(700);
    const second = await page.screenshot();
    return { drawn: !first.equals(blank), moves: !first.equals(second) };
}

// K4: an unresolved var() (no HA-LCARS theme) reached the classic worker's
// addColorStop, which threw on the first frame and froze the intro
test('classic intro draws with colours that do not resolve', async ({ page }) => {
    const r = await drawsWithWorkerRaf(page, { renderer: 'canvas', color: 'var(--lcars-not-defined)', glowColor: 'var(--lcars-not-defined-either)' });
    expect(r.drawn, 'something is drawn').toBe(true);
    expect(r.moves, 'frames differ').toBe(true);
});

// K4: debug.borg.report() says what the worker did, so a report from a user's
// tablet needs no pasted script (reports/kiosk/borg-diag.js)
test('debug.borg.report() tells timer frames from rAF frames', async ({ page }) => {
    await drawsWithoutWorkerRaf(page, {});
    const stalled = JSON.parse(await page.evaluate(() => window.lcards.debug.borg.report()));
    expect(stalled.env.gpu).toBeTruthy();
    expect(stalled.runs.at(-1).verdict).toMatch(/^DRAWING ON TIMERS/);
    expect(stalled.runs.at(-1).samples.length).toBeGreaterThan(1);
});

test('debug.borg.report() reads OK for a normal intro', async ({ page }) => {
    await drawsWithWorkerRaf(page, {});
    const report = JSON.parse(await page.evaluate(() => window.lcards.debug.borg.report()));
    const run = report.runs.at(-1);
    expect(run.verdict).toMatch(/^OK/);
    expect(run.renderer).toBe('webgl');
    expect(run.readyMs).not.toBeNull();
});
