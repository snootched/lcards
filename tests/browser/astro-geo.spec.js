/**
 * `type: geo_locations` (src/core/astrometrics/overlays/geo-locations.js): a dot for every
 * geo_location entity of a source, on a globe and on a map. The harness's fake Home
 * Assistant holds sample strikes and earthquakes and answers the card's one template
 * subscription for them (tests/helpers/sample-geo.js); no provider is asked.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const info = (page, id) => page.evaluate((id) => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    return card?._scene?.debug?.().objectInfo?.(id) ?? null;
}, id);
const labels = (page) => page.evaluate(() => (/** @type {any} */ (document.querySelector('#mount > *'))._scene?.debug().labelItems ?? []).filter((l) => l.id.startsWith('quakes.')).map((l) => l.fields?.[0]?.text ?? ''));
const strike = (n, more = {}) => ({ state: '120', attributes: { latitude: 40 + n * 0.3, longitude: -95 + n * 0.3, source: 'sample_lightning', friendly_name: `New strike ${n}`, ...more } });

test('entities of a source become dots on a globe and a map, and follow the set as it changes', async ({ page }) => {
    await mountCase(page, 'astro-geo');
    await expect.poll(async () => (await info(page, 'strikes'))?.listed, { timeout: 30_000 }).toBe(60);
    // (and the console has how many there are, on this page only: count_key)
    const counted = () => page.evaluate(() => { const s = /** @type {any} */ (window).lcards.core.consoleStateService; return [s.get('geo_test', 'strikes.count'), s.snapshot('geo_test').local.includes('strikes.count')]; });
    await expect.poll(counted, { timeout: 10_000 }).toEqual([60, true]);
    // every strike has a place on the globe; the map draws the ones inside its edge
    // (the list arrives first; the dots are filled before the next frame is drawn)
    await expect.poll(async () => (await info(page, 'strikes')).shown, { timeout: 10_000 }).toBe(60);
    expect((await info(page, 'strikes')).on).toBe('earth');
    await expect.poll(async () => (await info(page, 'map_strikes'))?.shown, { timeout: 30_000 }).toBeGreaterThan(20);
    expect((await info(page, 'map_strikes')).shown).toBeLessThanOrEqual(60);
    // the other source is its own set, and the newest three carry their names
    expect((await info(page, 'quakes')).listed).toBe(8);
    await expect.poll(() => labels(page), { timeout: 10_000 }).toHaveLength(3);
    expect(await labels(page)).toContain('M 5.1 - ALEUTIAN ISLANDS, ALASKA');
    await page.screenshot({ path: 'test-results/astro-geo.png' });

    // a strike arrives: one more dot, and it flashes; nothing was built again
    await page.evaluate(() => { /** @type {any} */ (window).__strikes = /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('strikes'); });
    await page.evaluate((s) => /** @type {any} */ (window).__setState('geo_location.sample_new_1', s), strike(1));
    await expect.poll(async () => (await info(page, 'strikes')).listed, { timeout: 10_000 }).toBe(61);
    expect((await info(page, 'strikes')).flashing).toBe(true);
    expect(await page.evaluate(() => /** @type {any} */ (window).__strikes === /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('strikes'))).toBe(true);
    // one of another source is not theirs
    await page.evaluate((s) => /** @type {any} */ (window).__setState('geo_location.other_1', s), strike(2, { source: 'somewhere_else' }));
    await page.waitForTimeout(500);
    expect((await info(page, 'strikes')).listed).toBe(61);
    // older than max_age: listed by Home Assistant, not drawn
    await page.evaluate((s) => /** @type {any} */ (window).__setState('geo_location.sample_old_1', s), strike(3, { publication_date: new Date(Date.now() - 45 * 60000).toISOString() }));
    await expect.poll(async () => (await info(page, 'strikes')).listed, { timeout: 10_000 }).toBe(62);
    await page.waitForTimeout(300);
    await expect.poll(async () => (await info(page, 'strikes')).shown, { timeout: 10_000 }).toBe(61);
    await expectNoErrors(page);
});

test('the card reads no list of states for it: the set comes over one template subscription', async ({ page }) => {
    await mountCase(page, 'astro-geo', { trapEnumeration: '1' });
    await expect.poll(async () => (await info(page, 'strikes'))?.listed, { timeout: 30_000 }).toBe(60);
    const subs = await page.evaluate(() => /** @type {any} */ (window).__hass.connection.subs.filter((s) => s.active && s.message?.type === 'render_template' && s.message.template.includes('states.geo_location')).map((s) => s.message.variables));
    // two objects ask for the same source and the same most: they share one subscription
    expect(subs).toEqual(expect.arrayContaining([{ sources: ['sample_lightning'], max: 200 }, { sources: ['sample_earthquakes'], max: 200 }]));
    expect(subs).toHaveLength(2);
    expect(await page.evaluate(() => /** @type {any} */ (window).__statesEnumerations?.length ?? 0)).toBe(0);
});

test('a dot goes when it reaches max_age, and its fade is drawn in steps: the scene is woken, not kept running', async ({ page }) => {
    await mountCase(page, 'astro-geo');
    await expect.poll(async () => (await info(page, 'strikes'))?.shown, { timeout: 30_000 }).toBe(60);
    const at = Date.now();
    // (the strikes are drawn for 30 minutes: this one has six seconds left)
    await page.evaluate((s) => /** @type {any} */ (window).__setState('geo_location.sample_last_1', s), strike(1, { publication_date: new Date(at - 30 * 60000 + 6000).toISOString() }));
    await expect.poll(async () => (await info(page, 'strikes')).shown, { timeout: 4000 }).toBe(61);
    // its flash ends (2.5 s), then the scene stands still
    await page.waitForTimeout(3000);
    const count = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().frames);
    const still = await count();
    await page.waitForTimeout(1000);
    expect(await count()).toBe(still);
    await expect.poll(async () => (await info(page, 'strikes')).shown, { timeout: 8000 }).toBe(60);
    expect(Date.now() - at).toBeGreaterThan(5500);
    await expectNoErrors(page);
});

test('the dots are for now: with the scene\'s clock away from now (a timeline moved) they and their names go, and come back at now', async ({ page }) => {
    await mountCase(page, 'astro-geo');
    await expect.poll(async () => (await info(page, 'strikes'))?.shown, { timeout: 30_000 }).toBe(60);
    await expect.poll(async () => (await labels(page)).length, { timeout: 10_000 }).toBeGreaterThan(0);
    expect((await info(page, 'strikes')).away).toBe(false);
    const clock = (offset) => page.evaluate((offset) => {
        const w = /** @type {any} */ (window);
        w.__reconfigure({ ...JSON.parse(JSON.stringify(w.__card._rawConfig)), clock: { offset } });
    }, offset);
    // six hours back: Home Assistant holds no strikes for then
    await clock(-6);
    await expect.poll(async () => (await info(page, 'strikes'))?.away, { timeout: 30_000 }).toBe(true);
    await expect.poll(async () => (await info(page, 'strikes')).shown, { timeout: 10_000 }).toBe(0);
    await expect.poll(async () => (await info(page, 'quakes')).shown, { timeout: 10_000 }).toBe(0);
    await expect.poll(async () => (await labels(page)).length, { timeout: 10_000 }).toBe(0);
    // the list is still held: back at now the dots are there again
    expect((await info(page, 'strikes')).listed).toBe(60);
    await clock(0);
    await expect.poll(async () => (await info(page, 'strikes'))?.shown, { timeout: 30_000 }).toBe(60);
    await expect.poll(async () => (await labels(page)).length, { timeout: 10_000 }).toBeGreaterThan(0);
});
