/**
 * `render: streets` on a map object (src/core/astrometrics/map/street/): MapLibre draws
 * the map on a canvas of its own and the scene shows it on the map's plane. The harness
 * answers the tile requests with a made-up tile (tests/helpers/sample-map-tile.js); no
 * map server, font server or sprite is asked for anything.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const info = (page, id = 'town') => page.evaluate((id) => /** @type {any} */ (document.querySelector('#mount > *'))?._scene?.debug?.().objectInfo?.(id) ?? null, id);
const reconfigure = (page, change) => page.evaluate((change) => {
    const w = /** @type {any} */ (window);
    const config = JSON.parse(JSON.stringify(w.__card._rawConfig));
    Object.assign(config.objects[0], change);
    w.__reconfigure(config);
}, change);

test('a street map starts, draws its picture on the plane, and asks only Home Assistant', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => asked.push(r.url()));
    await mountCase(page, 'astro-map-streets');
    await expect.poll(async () => (await info(page))?.street?.state, { timeout: 60_000 }).toBe('ready');
    await expect.poll(async () => (await info(page)).street.shown, { timeout: 30_000 }).toBe(true);
    const map = await info(page);
    // the canvas shows the plane: 40 km to 60 units, at the map's own centre
    expect(map.street.want.lon).toBeCloseTo(-79.38, 3);
    expect(map.street.want.lat).toBeCloseTo(43.65, 3);
    expect(map.street.want.zoom).toBeGreaterThan(10);
    expect(map.street.want.zoom).toBeLessThan(14);
    // its tiles came from this page's own address, with the token; nothing else was fetched for it
    // (the first picture is the bare ground; the tiles are asked for right after)
    await expect.poll(() => asked.filter((u) => u.includes('/api/map_tiles/')).length, { timeout: 30_000 }).toBeGreaterThan(0);
    const origin = new URL(page.url()).origin;
    // the picture has something on it: the made-up country's roads and water over the black ground
    const lit = () => page.evaluate(() => {
        const card = /** @type {any} */ (document.querySelector('#mount > *'));
        let mesh = null;
        card._scene.debug().world.objects.get('town').node.traverse((n) => { if (n.isMesh && n.material?.map?.isCanvasTexture) mesh = n; });
        const source = mesh.material.map.image;
        const c = document.createElement('canvas'); c.width = 128; c.height = 128;
        const g = c.getContext('2d'); g.drawImage(source, 0, 0, 128, 128);
        const d = g.getImageData(0, 0, 128, 128).data; let n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++;
        return n;
    });
    await expect.poll(lit, { timeout: 30_000 }).toBeGreaterThan(40);
    // the names of places are the card's own labels (level, whatever the map's tilt), read from the tiles MapLibre holds
    const names = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().labelItems.filter((l) => l.id.startsWith('town.name.')).map((l) => l.fields?.[0]?.text ?? ''));
    await expect.poll(async () => (await names()).length, { timeout: 30_000 }).toBeGreaterThan(0);
    expect((await names()).some((n) => n.startsWith('CAPITAL ') || n === 'EVERYWHERE')).toBe(true);
    // and a name is never hidden by another label, however the map is turned
    const kept = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().labelItems.filter((l) => l.id.startsWith('town.name.')).map((l) => l.overlap));
    expect((await kept()).every((o) => o === true)).toBe(true);
    // nothing but this page's own address was asked, for the tiles, the worker or anything else
    expect(asked.filter((u) => !u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:'))).toEqual([]);
    expect(asked.some((u) => u.endsWith('chunks/maplibre-gl-worker.js'))).toBe(true);
    // a point by latitude and longitude stands on a street map too
    const centre = await page.evaluate(() => { const p = /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.places.get('centre'); return p ? Math.hypot(p.x, p.z) : null; });
    expect(centre).toBeLessThan(0.01);
    await page.screenshot({ path: 'test-results/astro-map-streets.png' });
    await expectNoErrors(page);
});

test('a street map that does not show starts nothing; zooming in moves the same map', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => asked.push(r.url()));
    await mountCase(page, 'astro-map-streets');
    await reconfigure(page, { opacity: 0 });
    await page.waitForTimeout(1500);
    const before = asked.length;
    await page.waitForTimeout(1500);
    // (the first mount started one; hidden, the rebuilt map starts no other and asks for nothing more)
    expect((await info(page)).street.shown).toBe(false);
    expect(asked.slice(before).filter((u) => u.includes('/api/map_tiles/'))).toEqual([]);
    await reconfigure(page, { opacity: 1 });
    await expect.poll(async () => (await info(page)).street.shown, { timeout: 60_000 }).toBe(true);
    const far = (await info(page)).street.want.zoom;
    await page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.flyTo({ target: [0, 0, 0], yaw: 0, tilt: 90, distance: 95 / 4 }, { duration: 0 }));
    await expect.poll(async () => (await info(page)).street.want.zoom, { timeout: 15_000 }).toBeGreaterThan(far + 1.5);
    await expectNoErrors(page);
});

test('a street map credits OpenStreetMap while its picture shows', async ({ page }) => {
    await mountCase(page, 'astro-map-streets');
    await expect.poll(async () => (await info(page))?.street?.shown, { timeout: 60_000 }).toBe(true);
    const tags = () => page.evaluate(() => (/** @type {any} */ (document.querySelector('#mount > *'))._layerTags ?? []).map((t) => t.line));
    await expect.poll(tags, { timeout: 10_000 }).toEqual(['© OPENSTREETMAP CONTRIBUTORS · MAP']);
    const card = page.locator('#mount > *');
    await card.locator('button.astro-tags').click();
    await expect(card.locator('.astro-credits a[href="https://www.openstreetmap.org/copyright"]')).toBeVisible();
    await reconfigure(page, { opacity: 0 });
    await expect.poll(tags, { timeout: 15_000 }).toEqual([]);
    await expectNoErrors(page);
});

test('a street map that fails to start is started again by itself', async ({ page }) => {
    await mountCase(page, 'astro-map-streets');
    await expect.poll(async () => (await info(page))?.street?.shown, { timeout: 60_000 }).toBe(true);
    // hidden, the map is let go; then Home Assistant's map tiles integration is gone for a while (a restart)
    await reconfigure(page, { opacity: 0 });
    await expect.poll(async () => (await info(page)).street.shown, { timeout: 15_000 }).toBe(false);
    const components = (list) => page.evaluate((list) => {
        const card = /** @type {any} */ (document.querySelector('#mount > *'));
        card.hass = { ...card.hass, config: { ...card.hass.config, components: list } };
    }, list);
    await components([]);
    await reconfigure(page, { opacity: 1 });
    await expect.poll(async () => (await info(page)).street.state, { timeout: 30_000 }).toBe('failed');
    expect((await info(page)).retries).toBe(1);
    await components(['map_tiles']);
    // no view moves and nothing is touched: it starts again about 5 seconds after it failed
    await expect.poll(async () => (await info(page)).street.shown, { timeout: 60_000 }).toBe(true);
    // (the picture is there a moment before the map says it is ready, which ends the tries)
    await expect.poll(async () => (await info(page)).retries, { timeout: 10_000 }).toBe(0);
});

test('a street map whose tiles cannot be had says so, and draws when they can', async ({ page }) => {
    test.setTimeout(90_000);
    let away = true;
    await page.route('**/api/map_tiles/vector/**', (route) => (away ? route.fulfill({ status: 502, body: '' }) : route.continue()));
    await mountCase(page, 'astro-map-streets');
    const said = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene?.debug().labelItems.filter((l) => l.id === 'town.state').map((l) => l.fields?.[0]?.text ?? '') ?? []);
    await expect.poll(async () => (await info(page))?.street?.state, { timeout: 60_000 }).toBe('failed');
    await expect.poll(said, { timeout: 10_000 }).toEqual(['MAP NOT AVAILABLE']);
    // the server is back: the tiles are asked for again without a touch
    away = false;
    await expect.poll(async () => (await info(page)).street.state, { timeout: 40_000 }).toBe('ready');
    await expect.poll(said, { timeout: 10_000 }).toEqual([]);
    expect((await info(page)).retries).toBe(0);
});
