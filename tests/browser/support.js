/**
 * Shared helpers for the Playwright specs.
 */
import { expect } from '@playwright/test';

/** Errors that come from the harness environment, not from LCARdS. */
const IGNORED_ERRORS = [
    /favicon/i,
    // The fake hass has no sound_scheme helper; a long test outlives the retries
    /\[SoundManager\] Giving up on sound_scheme restore/,
];

/**
 * Open the harness on a fixture and wait until the card has rendered.
 * @param {import('@playwright/test').Page} page
 * @param {string} name - fixture name (tests/browser/fixtures/<name>.yaml)
 * @param {Record<string,string>} [params] - extra query params (freeze, width)
 */
export async function mountCase(page, name, params = {}) {
    const query = new URLSearchParams({ case: name, ...params });
    await page.goto(`/harness.html?${query}`);
    await page.waitForFunction(() => window.__ready !== false, null, { timeout: 20_000 });
    const ready = await page.evaluate(() => window.__ready);
    if (ready === 'error') {
        throw new Error(`harness failed: ${(await page.evaluate(() => window.__errors)).join('\n')}`);
    }
    return page.locator('#mount > *').first();
}

/** lcards console errors seen so far (environment noise filtered out). */
export async function cardErrors(page) {
    const errors = await page.evaluate(() => window.__errors);
    return errors.filter(e => !IGNORED_ERRORS.some(re => re.test(e)));
}

export async function expectNoErrors(page) {
    expect(await cardErrors(page)).toEqual([]);
}

/**
 * A chart card's current ECharts option (lcards-chart draws through its ChartHost).
 * @param {import('@playwright/test').Locator} card
 */
export async function chartOption(card) {
    // a config re-process (the startup theme-override load) can rebuild the chart
    // just after it first drew: wait for a live one
    const read = () => card.evaluate(el => {
        const host = /** @type {any} */ (el)._chart;
        return host && !host.disposed && el._chartReady ? host.chart.getOption() ?? null : null;
    });
    await expect.poll(read, { timeout: 15_000 }).not.toBeNull();
    return read();
}

/**
 * A chart card's plot area in viewport pixels.
 * @param {import('@playwright/test').Locator} card
 * @returns {Promise<{left: number, top: number, width: number, height: number}>}
 */
export function chartPlot(card) {
    return card.evaluate(el => {
        const host = /** @type {any} */ (el)._chart;
        const rect = host.plotRect();
        const box = host.el.getBoundingClientRect();
        return { left: box.left + rect.x, top: box.top + rect.y, width: rect.width, height: rect.height };
    });
}

/**
 * Wait until a chart card has drawn.
 * @param {import('@playwright/test').Locator} card
 */
export async function chartReady(card) {
    await expect.poll(() => card.evaluate(el => !!(/** @type {any} */ (el)._chartReady)), { timeout: 15_000 }).toBe(true);
}
