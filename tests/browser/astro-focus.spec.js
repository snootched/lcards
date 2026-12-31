/**
 * The camera goes to what is selected: a point that stands where another point stands
 * (`latlon: { point }` or `{ point_key }`), a view that targets it (a pan across a map that
 * keeps its centre) and a view that stands over it (`over`: a globe turns to it). An areas
 * object gives the selected area's middle as a point, `<id>.selected`, and writes its id to
 * `<select_key>.point`. The sample weather service holds the alerts; no provider is asked.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const scene = (page, read) => page.evaluate(async (fn) => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    return new Function('card', `return (${fn})(card)`)(card);
}, read.toString());
const info = (page, id) => page.evaluate((id) => /** @type {any} */ (document.querySelector('#mount > *'))?._scene?.debug?.().objectInfo?.(id) ?? null, id);
const set = (page, values) => page.evaluate((values) => /** @type {any} */ (window).lcards.core.consoleStateService.set('focus_test', values), values);
const value = (page, key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('focus_test', k), key);
const at = (page, id) => scene(page, new Function('card', `const p = card._scene.debug().world.places.get(${JSON.stringify(id)}); return p ? [p.x, p.y, p.z] : null;`));
const keys = (page) => scene(page, (card) => { const k = card._scene.debug().keys; return { target: [k.tx, k.ty, k.tz], yaw: k.yaw, tilt: k.tilt, distance: k.distance }; });
const off = async (page, id) => { const [p, k] = [await at(page, id), await keys(page)]; return p ? Math.hypot(p[0] - k.target[0], p[2] - k.target[2]) : Infinity; };
/** An angle brought into -180..180 */
const turn = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;

test('a globe view stands over the selected place and turns to another, the distance kept', async ({ page }) => {
    await mountCase(page, 'astro-focus', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    // Toronto faces the camera: on a sphere the yaw is the longitude and the tilt the latitude
    const first = await keys(page);
    expect(turn(first.yaw)).toBeCloseTo(-79.4, 1);
    expect(first.tilt).toBeCloseTo(43.7, 1);
    expect(first.distance).toBeCloseTo(90, 3);
    expect(Math.hypot(...first.target)).toBeLessThan(0.001);
    // another place is named: the globe turns (not at once), the target and the distance stay
    await set(page, { 'place.point': 'thunder_bay' });
    await page.waitForTimeout(100);
    expect(Math.abs(turn((await keys(page)).yaw) + 89.2)).toBeGreaterThan(1);
    await expect.poll(async () => turn((await keys(page)).yaw), { timeout: 15_000 }).toBeCloseTo(-89.2, 1);
    const second = await keys(page);
    expect(second.tilt).toBeCloseTo(48.4, 1);
    expect(second.distance).toBeCloseTo(90, 3);
    expect(Math.hypot(...second.target)).toBeLessThan(0.001);
    // the viewer turns the globe by hand; a level change and back lands over the selected place again
    await page.mouse.move(300, 230);
    await page.mouse.down();
    await page.mouse.move(380, 250, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => Math.abs(turn((await keys(page)).yaw) + 89.2), { timeout: 5_000 }).toBeGreaterThan(2);
    await set(page, { 'place.point': 'toronto' });
    await expect.poll(async () => turn((await keys(page)).yaw), { timeout: 15_000 }).toBeCloseTo(-79.4, 1);
    await expectNoErrors(page);
});

test('the place changes while the camera is on its way to the map: it still lands on the map\'s own angle and distance', async ({ page }) => {
    await mountCase(page, 'astro-focus', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    // (the level is known first as the globe: the view a card starts on is not flown to)
    await set(page, { 'view.level': 0 });
    await page.waitForTimeout(100);
    await set(page, { 'view.level': 1 });
    await page.waitForTimeout(150);
    // (still turning: a console that opens on a map gets its place this late)
    expect(Math.abs(turn((await keys(page)).yaw))).toBeGreaterThan(5);
    await set(page, { 'place.point': 'thunder_bay' });
    await expect.poll(() => off(page, 'thunder_bay'), { timeout: 15_000 }).toBeLessThan(0.01);
    const landed = await keys(page);
    expect(turn(landed.yaw)).toBeCloseTo(0, 1);
    expect(landed.tilt).toBeCloseTo(90, 1);
    expect(landed.distance).toBeCloseTo(80, 2);
    await expectNoErrors(page);
});

test('a selected alert takes the camera: its middle is a point, the map pans to it and back to the place when it is put away', async ({ page }) => {
    await mountCase(page, 'astro-focus', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    await set(page, { 'view.level': 1 });
    await expect.poll(async () => (await keys(page)).tilt, { timeout: 15_000 }).toBeCloseTo(90, 1);
    await expect.poll(() => off(page, 'toronto'), { timeout: 15_000 }).toBeLessThan(0.01);
    expect(await at(page, 'alerts.selected')).toBe(null);
    // the first alert: its point exists, the key names it, and the camera flies there
    await set(page, { 'alert.index': 1 });
    await expect.poll(() => value(page, 'alert.point'), { timeout: 10_000 }).toBe('alerts.selected');
    await expect.poll(async () => (await at(page, 'alerts.selected')) !== null, { timeout: 10_000 }).toBe(true);
    const firstAt = await at(page, 'alerts.selected');
    await expect.poll(() => off(page, 'alerts.selected'), { timeout: 15_000 }).toBeLessThan(0.01);
    expect(await off(page, 'toronto')).toBeGreaterThan(1);
    expect((await keys(page)).distance).toBeCloseTo(80, 3);
    // the next alert: the same point, moved; the camera goes on to it
    await set(page, { 'alert.index': 2 });
    await expect.poll(async () => { const p = await at(page, 'alerts.selected'); return p ? Math.hypot(p[0] - firstAt[0], p[2] - firstAt[2]) : 0; }, { timeout: 10_000 }).toBeGreaterThan(0.5);
    await expect.poll(() => off(page, 'alerts.selected'), { timeout: 15_000 }).toBeLessThan(0.01);
    // the map itself never moved
    expect((await info(page, 'region')).centre[0]).toBeCloseTo(45, 2);
    // on the globe the same alert faces the camera
    await set(page, { 'view.level': 0 });
    await expect.poll(async () => (await keys(page)).distance, { timeout: 15_000 }).toBeCloseTo(90, 2);
    const onGlobe = await keys(page);
    const here = await at(page, 'focus_earth');
    expect(turn(onGlobe.yaw)).toBeCloseTo(turn((Math.atan2(here[0], here[2]) * 180) / Math.PI), 1);
    await set(page, { 'view.level': 1 });
    await expect.poll(() => off(page, 'alerts.selected'), { timeout: 15_000 }).toBeLessThan(0.01);
    // put away: no point, the key is empty, and the camera is back on the place
    await set(page, { 'alert.index': null });
    await expect.poll(async () => (await value(page, 'alert.point')) ?? null, { timeout: 10_000 }).toBe(null);
    await expect.poll(() => off(page, 'toronto'), { timeout: 15_000 }).toBeLessThan(0.01);
    await expect.poll(() => at(page, 'alerts.selected'), { timeout: 10_000 }).toBe(null);
    await page.screenshot({ path: 'test-results/astro-focus.png' });
    await expectNoErrors(page);
});

test('a globe that was turned goes back over the selected place: by a tap on the level or the place that is lit, and by itself once left alone', async ({ page }) => {
    await mountCase(page, 'astro-focus', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    await set(page, { 'view.level': 0, 'place.point': 'toronto' });
    await page.waitForTimeout(300);
    const yaw = async () => turn((await keys(page)).yaw);
    const turned = async () => {
        await page.mouse.move(300, 230);
        await page.mouse.down();
        await page.mouse.move(400, 250, { steps: 5 });
        await page.mouse.up();
        await expect.poll(async () => Math.abs((await yaw()) + 79.4), { timeout: 5_000 }).toBeGreaterThan(5);
    };
    // (the keys keep their values: a tap on what is lit already)
    await turned();
    await set(page, { 'view.level': 0 });
    await expect.poll(yaw, { timeout: 10_000 }).toBeCloseTo(-79.4, 1);
    await turned();
    await set(page, { place: 'toronto', 'place.point': 'toronto' });
    await expect.poll(yaw, { timeout: 10_000 }).toBeCloseTo(-79.4, 1);
    // without `reset_after` it stays as it was left; with it, that long after the last touch it goes back
    await page.evaluate(() => { const w = /** @type {any} */ (window), raw = JSON.parse(JSON.stringify(w.__card._rawConfig ?? w.__card.config)); w.__reconfigure({ ...raw, camera: { ...raw.camera, reset_after: 2 } }); });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    await turned();
    await page.waitForTimeout(800);
    expect(Math.abs((await yaw()) + 79.4)).toBeGreaterThan(5);
    await expect.poll(yaw, { timeout: 10_000 }).toBeCloseTo(-79.4, 1);
    await expectNoErrors(page);
});
