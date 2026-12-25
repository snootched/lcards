/**
 * The planet look on a sphere: `lighting: sun` shades day and night from the Sun's real
 * direction at the scene clock's date (so the terminator is the real one and moves with the
 * clock), `night.image` shows on the dark side, `atmosphere` adds a rim that follows a key in
 * place, and a layer with `lit` darkens with the body. All of it is uniforms on the layer
 * material: nothing rebuilds and no program is compiled when any of it changes.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const SHOTS = process.env.LCARDS_PLANET_SHOTS;
const scene = (page) => page.evaluate(() => {
    const s = /** @type {any} */ (document.querySelector('#mount > *'))?._scene?.debug?.();
    return s ? { ready: s.ready, frames: s.frames, builds: s.builds, objectBuilds: s.objectBuilds } : null;
});
const layers = (page) => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world?.objects.get('earth')?.layers?.debug() ?? null);
const programs = (page) => page.evaluate(async () => (await /** @type {any} */ (window).lcards.debug.webgl.stats()).programs);
const setClock = (page, iso) => page.evaluate((t) => /** @type {any} */ (document.querySelector('#mount > *'))._scene.setClock({ date: Date.parse(t), rate: 0 }), iso);

/** Mean colour of a small square at an offset from the card's centre, from a screenshot (what is really painted). */
async function colourAt(page, dx, dy, name) {
    const box = await page.locator('#mount > *').boundingBox();
    const shot = await page.screenshot(SHOTS && name ? { path: `${SHOTS}/${name}.png` } : {});
    return page.evaluate(async ({ png, box, dx, dy }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        g.drawImage(img, 0, 0);
        const scale = img.width / window.innerWidth;
        const { data } = g.getImageData(Math.round((box.x + box.width / 2 + dx - 4) * scale), Math.round((box.y + box.height / 2 + dy - 4) * scale), 8, 8);
        const sum = [0, 0, 0];
        for (let i = 0; i < data.length; i += 4) { sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; }
        return sum.map((v) => v / (data.length / 4));
    }, { png: shot.toString('base64'), box, dx, dy });
}
const brightness = (rgb) => (rgb[0] + rgb[1] + rgb[2]) / 3;

async function ready(page) {
    await mountCase(page, 'astro-planet', { width: '800' });
    await expect.poll(async () => { const s = await scene(page); return !!s?.ready && s.frames > 0; }, { timeout: 20_000 }).toBe(true);
    await expect.poll(async () => (await layers(page))?.look?.lighting, { timeout: 15_000 }).toBe(true);
    // the maps are in
    await page.waitForTimeout(1500);
}

test('the Sun is where it really is: 21 June 2026 at noon UTC, overhead near 23.4 N on the prime meridian', async ({ page }) => {
    await ready(page);
    const { look } = await layers(page);
    const [x, y, z] = look.sun;
    const lat = Math.asin(y) * 180 / Math.PI;
    const lon = Math.atan2(x, z) * 180 / Math.PI;
    // the June solstice: the Sun at the Tropic of Cancer; at 12:00 UTC it is overhead within a degree of Greenwich
    expect(lat).toBeGreaterThan(23.3);
    expect(lat).toBeLessThan(23.5);
    expect(Math.abs(lon)).toBeLessThan(1);
    expect(look).toMatchObject({ shade: 0.8, night: true });
    expect(look.rim).toBeCloseTo(0.45, 6);
    // the body is the layer material even with no layers
    expect((await layers(page)).slots).toEqual([]);
    await expectNoErrors(page);
});

test('day faces the Sun and night is dark; the Earth turns under the terminator with the scene clock', { tag: '@webkit' }, async ({ page }) => {
    await ready(page);
    const before = await scene(page);
    const compiled = await programs(page);
    // Day and night are fixed in space (the Earth turns under them), so the camera goes round the
    // globe: one side is in daylight, the opposite side is dark, and between them the line crosses the view.
    const seen = [];
    for (const yaw of [0, 90, 180, 270]) {
        await page.evaluate((y) => /** @type {any} */ (document.querySelector('#mount > *'))._scene.flyTo({ target: [0, 0, 0], yaw: y, tilt: 0, distance: 90 }, { duration: 0 }), yaw);
        await page.waitForTimeout(500);
        seen.push({
            yaw,
            middle: brightness(await colourAt(page, 0, 20, `planet-yaw-${yaw}`)),
            west: brightness(await colourAt(page, -95, 0)),
            east: brightness(await colourAt(page, 95, 0)),
        });
    }
    const day = Math.max(...seen.map((s) => s.middle));
    const night = Math.min(...seen.map((s) => s.middle));
    expect(day, JSON.stringify(seen)).toBeGreaterThan(40);
    expect(night, JSON.stringify(seen)).toBeLessThan(day * 0.45);
    // the terminator: one side in day, the other in night
    const split = Math.max(...seen.map((s) => Math.max(s.west, s.east) / Math.max(1, Math.min(s.west, s.east))));
    expect(split, JSON.stringify(seen)).toBeGreaterThan(1.8);
    // six hours on, the Earth has turned a quarter under the Sun: it is overhead 90 degrees further west
    const lonAt = async () => { const [x, , z] = (await layers(page)).look.sun; return Math.atan2(x, z) * 180 / Math.PI; };
    const noon = await lonAt();
    await setClock(page, '2026-06-21T18:00:00Z');
    await page.waitForTimeout(400);
    expect(await lonAt() - noon).toBeGreaterThan(-91);
    expect(await lonAt() - noon).toBeLessThan(-89);
    // only uniforms moved
    const after = await scene(page);
    expect([after.builds, after.objectBuilds]).toEqual([before.builds, before.objectBuilds]);
    expect(await programs(page)).toBe(compiled);
    await expectNoErrors(page);
});

test('the atmosphere is a rim outside the body, and its intensity follows a key in place', async ({ page }) => {
    await ready(page);
    const before = await scene(page);
    // the globe is 20 units at distance 90 in a 400 px card: its limb is about 115 px from the centre.
    // Just outside it, on the sunlit side, the rim glows blue; further out there is nothing
    const rim = await colourAt(page, 0, -120);
    const far = await colourAt(page, 0, -160);
    expect(rim[2]).toBeGreaterThan(far[2] + 15);
    expect(rim[2]).toBeGreaterThan(rim[0]);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('planet_test', { air: 100 }));
    await expect.poll(async () => (await layers(page)).look.rim, { timeout: 5000 }).toBeCloseTo(0.9, 3);
    const brighter = await colourAt(page, 0, -120, 'planet-air');
    expect(brighter[2]).toBeGreaterThan(rim[2]);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('planet_test', { air: 0 }));
    await expect.poll(async () => (await layers(page)).look.rim, { timeout: 5000 }).toBeCloseTo(0, 3);
    const after = await scene(page);
    expect([after.builds, after.objectBuilds]).toEqual([before.builds, before.objectBuilds]);
    await expectNoErrors(page);
});

test('a lit layer darkens with the body; lighting needs a body', async ({ page }) => {
    await ready(page);
    const config = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card.config)));
    const sphere = config.objects[0];
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), { ...config, objects: [{ ...sphere, layers: [{ id: 'clouds', src: 'builtin:venus_magellan', opacity: 0.5, lit: true }, { id: 'data', src: 'builtin:mars_viking', opacity: 0.5 }] }] });
    await expect.poll(async () => (await layers(page))?.slots?.length, { timeout: 20_000 }).toBe(2);
    const lit = await page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('earth').pickMeshes[0].material.uniforms.uLit.value.slice(0, 3));
    expect(lit).toEqual([1, 0, 0]);
    // without a body there is no Sun to light it by: evenly lit, as before
    const { body, ...plain } = sphere;
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), { ...config, objects: [plain] });
    await expect.poll(async () => (await layers(page))?.look?.lighting, { timeout: 20_000 }).toBe(false);
    await expectNoErrors(page);
});

test('turn: false holds the globe still: the map stays put and day and night sweep across it with the clock', async ({ page }) => {
    await ready(page);
    const config = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card.config)));
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), { ...config, objects: [{ ...config.objects[0], turn: false }] });
    await expect.poll(async () => (await layers(page))?.look?.lighting, { timeout: 20_000 }).toBe(true);
    await page.waitForTimeout(1500);
    const turned = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('earth').node.quaternion.toArray());
    // the globe is not turned: the Atlantic and Africa face the camera at yaw 0, whatever the date
    expect(await turned()).toEqual([0, 0, 0, 1]);
    // noon at Greenwich: the Sahara, up and right of the middle of the view, is in daylight
    const noon = brightness(await colourAt(page, 40, -40, 'planet-still-noon'));
    // midnight there: the same place, now dark
    await setClock(page, '2026-06-22T00:00:00Z');
    await page.waitForTimeout(500);
    const midnight = brightness(await colourAt(page, 40, -40, 'planet-still-midnight'));
    expect(await turned()).toEqual([0, 0, 0, 1]);
    expect(noon).toBeGreaterThan(40);
    expect(midnight).toBeLessThan(noon * 0.45);
    // dusk: the Sun is over 90 W, so the west of the view is in day and the east in night
    await setClock(page, '2026-06-21T18:00:00Z');
    await page.waitForTimeout(500);
    // (the western Sahara against the Congo basin: land on both sides of the line)
    const west = brightness(await colourAt(page, 10, -35, 'planet-still-dusk'));
    const east = brightness(await colourAt(page, 70, 20));
    expect(west).toBeGreaterThan(east * 1.8);
    await expectNoErrors(page);
});
