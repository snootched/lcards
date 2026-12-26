/**
 * The weather console's places (src/core/layout-starters/console-weather.js): a reticle
 * for each place, a tap selects one (set-state with `values`: three keys in one write),
 * the selected one stands out, and the local panel's cards follow it (`entity_key`,
 * `{console:place.name}`). The console is the starter's own output, built here.
 */
import { test, expect } from '@playwright/test';
import { expectNoErrors } from './support.js';
import starter from '../../src/core/layout-starters/console-weather.js';

const PLACES = [
    { latitude: 43.7, longitude: -79.4, name: 'Home', weather: 'weather.home' },
    { latitude: 25.8, longitude: -80.2, name: 'Coast', weather: 'weather.coast' },
    { latitude: 60, longitude: -110, name: 'Camp' },
];
const built = starter.build({ console_id: 'wx', places: PLACES, layers: '', longitude: -90, latitude: 40, arrangement: 'tablet' });

/** Every element matching `selector`, through shadow roots */
const deep = (page, selector, read) => page.evaluate(([selector, fn]) => {
    const out = [];
    const walk = (/** @type {any} */ r) => { for (const el of r.querySelectorAll('*')) { if (el.matches(selector)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
    walk(document);
    return out.map((el) => new Function('c', `return (${fn})(c)`)(el));
}, [selector, read.toString()]);

const point = async (page, id) => (await deep(page, 'lcards-astrometrics-card', (c) => {
    const r = c.renderRoot.querySelector('.astro-scene')?.getBoundingClientRect();
    return (c._scene?.debug().labelItems ?? []).map((l) => ({ id: l.id, visible: l.visible, x: r.left + l.sx, y: r.top + l.sy, opacity: l.alpha ?? null }));
}))[0]?.find((l) => l.id === id) ?? null;
const keys = (page) => page.evaluate(() => { const s = /** @type {any} */ (window).lcards.core.consoleStateService; return [s.get('wx', 'place'), s.get('wx', 'place.weather'), s.get('wx', 'place.name')]; });
const panel = async (page) => (await deep(page, 'lcards-button', (c) => (c.config?.id ?? '') + '=' + [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join('|')))
    .filter((t) => /^wx_(place|place_status|temperature)=/.test(t));
const readoutEntities = (page) => deep(page, 'lcards-button', (c) => (c.config?.entity_key ? c._entity?.entity_id ?? null : undefined)).then((all) => all.filter((e) => e !== undefined));

test('a tap on a reticle selects its place: three keys in one write, and the panel follows', async ({ page }) => {
    test.setTimeout(90_000);
    // the console is mounted under the harness's own (empty) mount: all of it has to be on screen to draw
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto('/harness.html?width=1100');
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 20_000 });
    await page.evaluate(() => {
        window.__setState('weather.home', { state: 'sunny', attributes: { friendly_name: 'Home', temperature: 21, supported_features: 3 } });
        window.__setState('weather.coast', { state: 'rainy', attributes: { friendly_name: 'Coast', temperature: 29, supported_features: 3 } });
    });
    // as the Studio does on Keep: the console's declaration gives each key its default
    await page.evaluate((card) => window.__mountExtra(card), built.card);
    await expect.poll(async () => (await point(page, 'wx_place_coast'))?.visible, { timeout: 30_000 }).toBe(true);

    // nothing chosen yet and nothing declared in the harness: the panel waits for a tap
    await page.mouse.click((await point(page, 'wx_place_home')).x, (await point(page, 'wx_place_home')).y);
    await expect.poll(() => keys(page)).toEqual(['home', 'weather.home', 'HOME']);
    await expect.poll(() => readoutEntities(page)).toEqual(Array(5).fill('weather.home'));
    await expect.poll(async () => (await panel(page)).join(' / ')).toContain('wx_place=LOCAL|HOME');
    await expect.poll(async () => (await panel(page)).join(' / ')).toContain('21');

    const coast = await point(page, 'wx_place_coast');
    await page.mouse.click(coast.x, coast.y);
    await expect.poll(() => keys(page)).toEqual(['coast', 'weather.coast', 'COAST']);
    await expect.poll(() => readoutEntities(page)).toEqual(Array(5).fill('weather.coast'));
    await expect.poll(async () => (await panel(page)).join(' / ')).toContain('wx_place=LOCAL|COAST');
    await expect.poll(async () => (await panel(page)).join(' / ')).toContain('29');
    // the selected reticle stands out: the others are dimmed
    await expect.poll(async () => [(await point(page, 'wx_place_coast')).opacity > 0.9, (await point(page, 'wx_place_home')).opacity < 0.6, (await point(page, 'wx_place_camp')).opacity < 0.6]).toEqual([true, true, true]);
    // the status line is empty: this place has weather, and the timeline is at now
    expect((await panel(page)).find((t) => t.startsWith('wx_place_status='))).toBe('wx_place_status=');

    // a place with no weather entity: selectable, the readouts let go, and the panel says so
    const camp = await point(page, 'wx_place_camp');
    await page.mouse.click(camp.x, camp.y);
    await expect.poll(() => keys(page)).toEqual(['camp', 'none', 'CAMP']);
    await expect.poll(() => readoutEntities(page)).toEqual(Array(5).fill(null));
    await expect.poll(async () => (await panel(page)).find((t) => t.startsWith('wx_place_status='))).toBe('wx_place_status=NO WEATHER FOR THIS PLACE');
    expect((await panel(page)).join(' / ')).not.toContain('29');

    // away from now on the timeline the readouts show the forecast for that hour (the harness's
    // sample forecast adds one degree an hour to the entity's 29), and the status line says so
    await page.mouse.click(coast.x, coast.y);
    const status = async () => (await panel(page)).find((t) => t.startsWith('wx_place_status='));
    const temperature = async () => (await panel(page)).find((t) => t.startsWith('wx_temperature='));
    await expect.poll(temperature).toContain('29');
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 5 }));
    await expect.poll(status).toBe('wx_place_status=FORECAST');
    await expect.poll(temperature).toContain('34');
    expect(await readoutEntities(page)).toEqual(Array(5).fill('weather.coast'));
    // past the hourly forecast's reach: the day's entry (the sample's daily temperatures start at 129)
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 72 }));
    await expect.poll(temperature).toMatch(/13[0-3]/);
    expect(await status()).toBe('wx_place_status=FORECAST');
    // the past, and further than any forecast reaches: none, and no reading is shown
    for (const offset of [-6, 400]) {
        await page.evaluate((o) => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': o }), offset);
        await expect.poll(status).toBe('wx_place_status=NO FORECAST FOR THIS TIME');
        await expect.poll(temperature).toBe('wx_temperature=TEMPERATURE');
    }
    // back at now: the weather as it is, and nothing in the status line
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 0 }));
    await expect.poll(status).toBe('wx_place_status=');
    await expect.poll(temperature).toContain('29');

    // the forecast chart plots the selected place, and follows the selection in its slot
    const chart = () => deep(page, 'lcards-chart', (c) => ({ entity: c._series?.[0]?.entity ?? null, kind: c._series?.[0]?.kind ?? null, points: c._seriesPoints?.[0]?.length ?? 0, first: c._seriesPoints?.[0]?.[0]?.v ?? null })).then((all) => all[0]);
    await expect.poll(chart, { timeout: 15_000 }).toMatchObject({ entity: 'weather.coast', kind: 'forecast', first: 29 });
    expect((await chart()).points).toBeGreaterThan(40);
    await page.mouse.click((await point(page, 'wx_place_home')).x, (await point(page, 'wx_place_home')).y);
    await expect.poll(chart, { timeout: 15_000 }).toMatchObject({ entity: 'weather.home', first: 21 });
    // a place with no weather entity: no series
    await page.mouse.click(camp.x, camp.y);
    await expect.poll(async () => (await chart())?.entity ?? null).toBe(null);
    await expectNoErrors(page);
});

test('zoom levels: REGION and LOCAL put a map of the selected place where the globe was, ORBIT brings it back', async ({ page }) => {
    test.setTimeout(120_000);
    const zoomed = starter.build({ console_id: 'wz', places: PLACES, layers: '', longitude: -90, latitude: 40, arrangement: 'tablet', zoom: 'local' });
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto('/harness.html?width=1100');
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 20_000 });
    await page.evaluate((card) => window.__mountExtra(card), zoomed.card);
    await expect.poll(async () => (await point(page, 'wz_place_coast'))?.visible, { timeout: 30_000 }).toBe(true);
    const state = async () => (await deep(page, 'lcards-astrometrics-card', (c) => {
        const d = c._scene.debug();
        return { distance: Math.round(d.keys.distance), earth: d.live['wz_earth.opacity']?.to, region: d.objectInfo('wz_region'), streets: d.objectInfo('wz_streets') };
    }))[0];
    const level = () => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('wz', 'view.level'));
    const press = async (id) => {
        const box = (await deep(page, 'lcards-button', (c) => { const r = c.getBoundingClientRect(); return { id: c.config?.id, x: r.x + r.width / 2, y: r.y + r.height / 2 }; })).find((b) => b.id === id);
        await page.mouse.click(box.x, box.y);
    };
    // a tap on a place names the point the maps centre on
    const home = await point(page, 'wz_place_home');
    await page.mouse.click(home.x, home.y);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('wz', 'place.point'))).toBe('wz_place_home');
    await expect.poll(async () => (await state()).region?.known, { timeout: 15_000 }).toBe(true);
    expect((await state()).region.centre[0]).toBeCloseTo(43.7, 3);
    // the street map has not started: it does not show yet
    expect((await state()).streets.street.state).toBe('idle');

    await press('wz_level_region');
    await expect.poll(level).toBe(1);
    await expect.poll(async () => (await state()).earth, { timeout: 10_000 }).toBe(0);
    await expect.poll(async () => (await state()).distance, { timeout: 15_000 }).toBe(72);
    await expect.poll(async () => { const r = (await state()).region; return r.tiles > 0 && r.drawn === r.tiles; }, { timeout: 30_000 }).toBe(true);
    // the place's reticle is on the map now, the globe's is gone
    await expect.poll(async () => (await point(page, 'wz_region_home'))?.visible, { timeout: 10_000 }).toBe(true);
    expect((await point(page, 'wz_place_home'))?.visible).toBe(false);
    // another place, picked on the map: the map moves to it
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wz', { place: 'coast', 'place.point': 'wz_place_coast' }));
    await expect.poll(async () => (await state()).region.centre[0], { timeout: 15_000 }).toBeCloseTo(25.8, 3);

    await press('wz_level_local');
    await expect.poll(level).toBe(2);
    await expect.poll(async () => (await state()).streets.street.state, { timeout: 60_000 }).toBe('ready');
    await expect.poll(async () => (await state()).streets.street.shown, { timeout: 30_000 }).toBe(true);
    expect((await state()).streets.centre[0]).toBeCloseTo(25.8, 3);
    await expect.poll(async () => (await point(page, 'wz_street_coast'))?.visible, { timeout: 10_000 }).toBe(true);

    await press('wz_level_orbit');
    await expect.poll(level).toBe(0);
    await expect.poll(async () => (await state()).earth, { timeout: 10_000 }).toBe(1);
    await expect.poll(async () => (await point(page, 'wz_place_coast'))?.visible, { timeout: 10_000 }).toBe(true);
    await page.screenshot({ path: 'test-results/astro-console-levels.png' });
});
