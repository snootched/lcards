/**
 * `type: areas` (src/core/astrometrics/overlays/areas.js): the outlines of an area feed on a
 * map and a globe. The harness's sample weather service holds four made-up alerts round the
 * Great Lakes for the feed alerts_canada (tests/helpers/sample-weather.js); no provider is asked.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const info = (page, id) => page.evaluate((id) => /** @type {any} */ (document.querySelector('#mount > *'))?._scene?.debug?.().objectInfo?.(id) ?? null, id);
const labels = (page) => page.evaluate(() => (/** @type {any} */ (document.querySelector('#mount > *'))._scene?.debug().labelItems ?? []).filter((l) => l.id.startsWith('alerts.')).map((l) => l.fields?.[0]?.text ?? '').sort());

test('a feed\'s areas are outlines on a globe and outlines with insides on a map, by severity', async ({ page }) => {
    await mountCase(page, 'astro-areas', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.status, { timeout: 30_000 }).toBe('ok');
    // the map draws warnings, watches and advisories; the statement is left out unless asked for
    await expect.poll(async () => (await info(page, 'alerts')).shown, { timeout: 15_000 }).toEqual(['tor.SSV', 'wis.BZW', 'ont.WDW']);
    const map = await info(page, 'alerts');
    expect(map.on).toBe('region');
    // one colour per severity: two yellow areas, one orange, none without a severity or red
    expect(map.lines[0]).toBe(0);
    expect(map.lines[1]).toBeGreaterThan(4);
    expect(map.lines[2]).toBeGreaterThan(2);
    expect(map.lines[3]).toBe(0);
    expect(map.triangles[1]).toBeGreaterThan(1);
    expect(map.triangles[2]).toBeGreaterThan(0);
    await expect.poll(() => labels(page), { timeout: 10_000 }).toEqual(['BLIZZARD', 'SNOW SQUALL', 'WIND']);
    // the globe was asked for all four kinds; it draws outlines, no insides
    const globe = await info(page, 'globe_alerts');
    expect(globe.shown).toEqual(['que.SPS', 'tor.SSV', 'wis.BZW', 'ont.WDW']);
    expect(globe.lines[0]).toBeGreaterThan(4);
    expect(globe.triangles).toEqual([0, 0, 0, 0]);
    await page.screenshot({ path: 'test-results/astro-areas.png' });

    // the feed changes: an area ends, another is added; nothing is built again
    await page.evaluate(() => { /** @type {any} */ (window).__alerts = /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('alerts'); });
    await page.evaluate(() => {
        const w = /** @type {any} */ (window).__weather;
        const now = w.areas('alerts_canada').areas;
        w.setAreas('alerts_canada', [now[0], { id: 'new.RED', kind: 'warning', severity: 3, short: 'Tornado', title: 'tornado warning', text: 'Take cover.', shape: [[[[-84, 44], [-83, 44], [-83, 45], [-84, 45], [-84, 44]]]] }]);
    });
    await expect.poll(async () => (await info(page, 'alerts')).shown, { timeout: 10_000 }).toEqual(['ont.WDW', 'new.RED']);
    expect((await info(page, 'alerts')).lines[3]).toBeGreaterThan(2);
    expect(await page.evaluate(() => /** @type {any} */ (window).__alerts === /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('alerts'))).toBe(true);
    // an area that is not in force yet waits for the scene clock; one that has ended is gone
    await page.evaluate(() => {
        const w = /** @type {any} */ (window).__weather;
        const box = [[[[-84, 44], [-83, 44], [-83, 45], [-84, 45], [-84, 44]]]];
        const t = (h) => new Date(Date.now() + h * 3600000).toISOString();
        w.setAreas('alerts_canada', [{ id: 'later', kind: 'warning', severity: 1, from: t(2), until: t(4), shape: box }, { id: 'over', kind: 'warning', severity: 1, from: t(-4), until: t(-2), shape: box }, { id: 'now', kind: 'watch', severity: 1, from: t(-1), until: t(1), shape: box }]);
    });
    await expect.poll(async () => (await info(page, 'alerts')).shown, { timeout: 10_000 }).toEqual(['now']);
    // the feed is held in use while the card shows it
    expect(await page.evaluate(() => /** @type {any} */ (window).__weather.areasWatched())).toEqual(['alerts_canada']);
    await expectNoErrors(page);
});

test('a tap selects the area under it: it is marked, and its details go to the console', async ({ page }) => {
    await mountCase(page, 'astro-areas', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    await expect.poll(() => labels(page), { timeout: 10_000 }).toHaveLength(3);
    const value = (key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('areas_test', k), key);
    // a real click on the middle of the snow squall area (its name stands there)
    const name = page.locator('#mount > *').getByText('SNOW SQUALL', { exact: true });
    const box = await name.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('tor.SSV');
    expect(await value('alert.title')).toBe('snow squall warning');
    expect(await value('alert.area')).toBe('Southern Ontario');
    expect(await value('alert.kind')).toBe('warning');
    expect(await value('alert.severity')).toBe(1);
    // the whole text, at the length real ones have (a console saves at most 256 characters)
    expect(await value('alert.text')).toMatch(/^Snow squalls are expected[^]{1200,}official weather service\.$/);
    // a tapped area belongs to this display: nothing of it waits to be saved, and it stays after the save would have run
    const held = () => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.snapshot('areas_test'));
    expect((await held()).pending).toEqual({});
    expect((await held()).local).toEqual(expect.arrayContaining(['alert.id', 'alert.title', 'alert.text', 'alert.until_time']));
    expect(await value('alert.until')).toBeTruthy();
    expect(await value('alert.until_time')).toMatch(/^\d{4}-\d\d-\d\dT/);
    expect((await info(page, 'alerts')).selected).toBe('tor.SSV');
    // another area, then a tap on open map: nothing is selected and the keys are cleared
    const other = await page.locator('#mount > *').getByText('BLIZZARD', { exact: true }).boundingBox();
    await page.mouse.click(other.x + other.width / 2, other.y + other.height / 2);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('wis.BZW');
    const canvas = await page.locator('#mount > *').boundingBox();
    await page.mouse.click(canvas.x + canvas.width - 20, canvas.y + canvas.height - 20);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBeUndefined();
    expect(await value('alert.text')).toBeUndefined();
    expect((await info(page, 'alerts')).selected).toBeNull();
    await expectNoErrors(page);
});
