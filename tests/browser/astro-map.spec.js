/**
 * `type: map` (src/core/astrometrics/map/): a flat map of a region drawn from Home
 * Assistant's vector map tiles. The harness answers the tile requests with a made-up tile
 * (tests/helpers/sample-map-tile.js: the same small country in every tile), so the map
 * has sea, a lake, borders, a river, roads and places to draw, and no map server is asked.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const scene = (page, read) => page.evaluate(async (fn) => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    return new Function('card', `return (${fn})(card)`)(card);
}, read.toString());
const info = (page, id = 'region') => page.evaluate((id) => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    return card?._scene?.debug?.().objectInfo?.(id) ?? null;
}, id);
const names = (page) => scene(page, (card) => (card._scene?.debug().labelItems ?? []).filter((l) => l.id.startsWith('region.name.')).map((l) => l.fields?.[0]?.text ?? '').sort());
const reconfigure = (page, change) => page.evaluate((change) => {
    const w = /** @type {any} */ (window);
    const config = JSON.parse(JSON.stringify(w.__card._rawConfig));
    Object.assign(config.objects[0], change);
    w.__reconfigure(config);
}, change);

test('the map draws its tiles: lines, water and names, cut to its plane', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(async () => (await info(page))?.drawn, { timeout: 30_000 }).toBeGreaterThan(0);
    await expect.poll(async () => { const i = await info(page); return i && i.drawn + i.missing === i.tiles; }, { timeout: 30_000 }).toBe(true);
    const map = await info(page);
    // about three tiles across a 1300 km view at this latitude: zoom 6
    expect(map.zoom).toBe(6);
    expect(map.missing).toBe(0);
    expect(map.pieces).toBeGreaterThan(20);
    expect(map.triangles).toBeGreaterThan(4);
    // names: the capitals and cities on the plane, one label for the name every tile has, no towns
    await expect.poll(() => names(page), { timeout: 10_000 }).toContain('EVERYWHERE');
    const shown = await names(page);
    expect(shown.filter((n) => n === 'EVERYWHERE')).toHaveLength(1);
    expect(shown.some((n) => n.startsWith('CAPITAL '))).toBe(true);
    expect(shown.some((n) => n.startsWith('TOWN '))).toBe(false);
    expect(shown.length).toBe((await info(page)).names);
    await page.screenshot({ path: 'test-results/astro-map.png' });
    await expectNoErrors(page);
});

test('detail changes what is drawn, without asking for the tiles again', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => { if (r.url().includes('/api/map_tiles/')) asked.push(r.url()); });
    await mountCase(page, 'astro-map');
    await expect.poll(async () => { const i = await info(page); return i && i.drawn === i.tiles; }, { timeout: 30_000 }).toBe(true);
    const medium = await info(page);
    const tilesAsked = asked.length;
    expect(tilesAsked).toBe(medium.tiles);
    await reconfigure(page, { detail: 'low' });
    await expect.poll(async () => (await info(page))?.pieces, { timeout: 15_000 }).toBeLessThan(medium.pieces);
    const low = await info(page);
    // low: no roads, rivers or state borders, and the lake's small island is gone
    expect(low.drawn).toBe(low.tiles);
    await reconfigure(page, { detail: 'high' });
    await expect.poll(async () => (await info(page))?.pieces, { timeout: 15_000 }).toBeGreaterThan(medium.pieces);
    // single choices over a level, and a part switched off
    await reconfigure(page, { detail: { level: 'high', roads: [], names: 2 }, rivers: false });
    await expect.poll(async () => (await info(page))?.names, { timeout: 15_000 }).toBe(2);
    await expect.poll(() => names(page).then((n) => n.length)).toBe(2);
    expect(asked.length).toBe(tilesAsked);
    await expectNoErrors(page);
});

test('names off, and a map whose tiles are not there says so without an error', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(async () => (await info(page))?.names, { timeout: 30_000 }).toBeGreaterThan(0);
    await reconfigure(page, { names: false });
    await expect.poll(() => names(page).then((n) => n.length), { timeout: 15_000 }).toBe(0);
    // a span so large that its tiles are zoom 0, which the harness does not have
    await reconfigure(page, { span: 200000, latlon: [0, 0], names: true });
    await expect.poll(async () => { const i = await info(page); return i && i.zoom === 0 && i.missing === i.tiles; }, { timeout: 15_000 }).toBe(true);
    expect((await info(page)).pieces).toBe(0);
    await expect.poll(() => said(page), { timeout: 10_000 }).toEqual(['MAP NOT AVAILABLE']);
    // a view with a map again: the line goes
    await reconfigure(page, { span: 1200, latlon: [43.65, -79.38], names: false });
    await expect.poll(async () => (await info(page)).drawn, { timeout: 15_000 }).toBeGreaterThan(0);
    await expect.poll(() => said(page), { timeout: 10_000 }).toEqual([]);
    await expectNoErrors(page);
});

test('a map shown before draws from the browser while its tiles cannot be had', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const drawn = (await info(page)).drawn;
    // Home Assistant is there, its map server is not (502); a new page, so nothing is in memory
    let asked = 0;
    await page.route('**/api/map_tiles/vector/**', (route) => { asked++; return route.fulfill({ status: 502, body: '' }); });
    await mountCase(page, 'astro-map');
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    expect((await info(page)).drawn).toBe(drawn);
    expect((await info(page)).missing).toBe(0);
    expect(asked).toBe(0);
    // a place that was never shown has nothing to draw, and says so
    await reconfigure(page, { latlon: [-30, 140] });
    await expect.poll(() => said(page), { timeout: 15_000 }).toEqual(['MAP NOT AVAILABLE']);
    // (and why, under it)
    expect((await why(page))[0]).toMatch(/\S.*(TRYING AGAIN|NEXT TRY)/);
    expect(asked).toBeGreaterThan(0);
});

/** What the map says of itself, and the reason under it */
const why = (page) => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().labelItems.filter((l) => l.id.endsWith('.state')).map((l) => l.fields?.[1]?.text ?? ''));
/** What the map says of itself */
const said = (page) => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().labelItems.filter((l) => l.id.endsWith('.state')).map((l) => l.fields?.[0]?.text ?? ''));
const fly = (page, keys) => page.evaluate((keys) => /** @type {any} */ (document.querySelector('#mount > *'))._scene.flyTo(keys, { duration: 0 }), keys);
const settled = async (page) => { const i = await info(page); return !!i && i.tiles > 0 && i.drawn + i.missing === i.tiles && i.level === i.zoom && i.held === i.drawn; };

test('zooming in brings finer tiles, and zooming out the coarse ones back', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const far = await info(page);
    expect(far.level).toBe(6);
    // a quarter of the distance: a quarter of the ground in view, two zooms finer
    await fly(page, { target: [0, 0, 0], yaw: 0, tilt: 55, distance: 95 / 4 });
    await expect.poll(async () => (await info(page))?.level, { timeout: 30_000 }).toBe(8);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const close = await info(page);
    // only the new zoom is held, and only what the view needs of it
    expect(close.keys.every((k) => k.startsWith('8/'))).toBe(true);
    expect(close.held).toBeLessThanOrEqual(25);
    expect(close.pieces).toBeGreaterThan(0);
    // names are chosen for the view: the made-up tile's places are there at this zoom too
    await expect.poll(() => names(page).then((n) => n.length), { timeout: 10_000 }).toBeGreaterThan(0);
    await fly(page, { target: [0, 0, 0], yaw: 0, tilt: 55, distance: 95 });
    await expect.poll(async () => (await info(page))?.level, { timeout: 30_000 }).toBe(6);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    expect((await info(page)).keys.slice().sort()).toEqual(far.keys.slice().sort());
    await expectNoErrors(page);
});

// Weather console, 2026-12-30: red alert threw the map away and drew it again, seconds of black
test('an alert mode fades the map to its colours: the tiles stay, nothing is built or fetched again', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const look = () => scene(page, (card) => {
        const d = card._scene.debug(), map = d.world.objects.get('region');
        window.__map ??= map;
        const lines = [];
        map.node.traverse((o) => { if (o.isLineSegments) lines.push(o); });
        return { same: window.__map === map, builds: d.objectBuilds, all: d.builds, colours: [...new Set(lines.map((l) => l.material.color.getHexString()))].sort(), lines: lines.length, held: map.mapInfo().held };
    });
    const green = await look();
    expect(green.lines).toBeGreaterThan(0);
    const mode = (m) => page.evaluate((m) => window.lcards.core.themeManager.setAlertMode(m), m);
    await mode('red_alert');
    await expect.poll(async () => (await look()).colours, { timeout: 5000 }).not.toEqual(green.colours);
    const red = await look();
    expect({ ...red, colours: null }).toEqual({ ...green, colours: null });
    await mode('green_alert');
    await expect.poll(async () => (await look()).colours, { timeout: 5000 }).toEqual(green.colours);
    expect((await look()).same).toBe(true);
    await expectNoErrors(page);
});

test('a map with an edge stays on its plane; an endless one follows the camera', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const home = await info(page);
    // two plane widths east: only the map's east side is still in view, and nothing past its edge is asked for
    await fly(page, { target: [120, 0, 0], yaw: 0, tilt: 55, distance: 95 });
    await expect.poll(async () => (await info(page)).tiles, { timeout: 10_000 }).toBeLessThan(home.tiles);
    const side = await info(page);
    expect(side.keys.every((k) => home.keys.includes(k))).toBe(true);
    // far off the map: what is drawn stays
    await fly(page, { target: [5000, 0, 0], yaw: 0, tilt: 55, distance: 95 });
    await page.waitForTimeout(500);
    expect((await info(page)).keys.slice().sort()).toEqual(side.keys.slice().sort());
    await reconfigure(page, { endless: true });
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    await fly(page, { target: [400, 0, 0], yaw: 0, tilt: 55, distance: 95 });
    await expect.poll(async () => { const i = await info(page); return !!i && i.keys.every((k) => !home.keys.includes(k)); }, { timeout: 30_000 }).toBe(true);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const east = await info(page);
    expect(east.level).toBe(6);
    expect(east.pieces).toBeGreaterThan(20);
    expect(east.held).toBeLessThanOrEqual(25);
    // the camera went where it was sent: on an endless map the target is held inside the map's world, not near the scene
    const limit = await scene(page, (card) => card._scene.debug().limits.target);
    expect(limit.x[1]).toBeGreaterThan(400);
    expect(limit.x[0]).toBeLessThan(-400);
    // every tile is east of the first view's
    const xs = (keys) => keys.map((k) => Number(k.split('/')[1]));
    expect(Math.min(...xs(east.keys))).toBeGreaterThan(Math.max(...xs(home.keys)));
    await page.screenshot({ path: 'test-results/astro-map-endless.png' });
    await expectNoErrors(page);
});

test('an endless map ends at the world\'s edge: the camera stops there and nothing is drawn a second time', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await reconfigure(page, { endless: true });
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const world = (await info(page)).world;
    // the world once: about 22 times the 1300 km map across at this latitude, half each side of its centre
    expect(world.x1).toBeCloseTo(-world.x0, 6);
    expect(world.x1 * 2).toBeGreaterThan(60 * 20);
    expect(world.x1 * 2).toBeLessThan(60 * 25);
    // sent ten worlds east: the target stops inside the world, with the world's edge at the view's edge
    await fly(page, { target: [world.x1 * 20, 0, 0], yaw: 0, tilt: 55, distance: 95 });
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const tx = await scene(page, (card) => card._scene.debug().keys.tx);
    expect(tx).toBeLessThan(world.x1);
    expect(tx).toBeGreaterThan(world.x1 - 200);
    // every tile is drawn once (a tile and its copy a world away would share a name)
    const east = await info(page);
    expect(east.tiles).toBeGreaterThan(0);
    expect(new Set(east.keys.map((k) => k.split('@')[0])).size).toBe(east.keys.length);
    // the land ends with the world
    expect(east.land.rect.x1).toBeLessThanOrEqual(world.x1 + 1e-6);
    // and north: the camera stops short of the map's top
    await fly(page, { target: [0, 0, world.z0 * 20], yaw: 0, tilt: 55, distance: 95 });
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const tz = await scene(page, (card) => card._scene.debug().keys.tz);
    expect(tz).toBeGreaterThan(world.z0);
    await expectNoErrors(page);
});

test('points stand on the map by latitude and longitude; one off its edge is not shown', async ({ page }) => {
    await mountCase(page, 'astro-map-points');
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const at = (id) => scene(page, new Function('card', `const p = card._scene.debug().world.places.get(${JSON.stringify(id)}); return p ? [p.x, p.y, p.z] : null;`));
    await expect.poll(() => at('centre'), { timeout: 10_000 }).not.toBe(null);
    const centre = await at('centre');
    expect(Math.hypot(centre[0], centre[2])).toBeLessThan(0.01);
    // Ottawa is east (+x) and north (-z) of Toronto: about 300 km east and 200 km north on a map 1300 km to 60 units
    const ottawa = await at('ottawa');
    expect(ottawa[0]).toBeGreaterThan(11);
    expect(ottawa[0]).toBeLessThan(16);
    expect(ottawa[2]).toBeLessThan(-9);
    expect(ottawa[2]).toBeGreaterThan(-14);
    // London is far off this map's edge
    expect(await at('far_away')).toBe(null);
    // on an endless map every place has a spot
    await reconfigure(page, { endless: true });
    await expect.poll(() => at('far_away'), { timeout: 15_000 }).not.toBe(null);
    expect((await at('far_away'))[0]).toBeGreaterThan(200);
    await expectNoErrors(page);
});

test('the camera follows a console key: a level picks the view', async ({ page }) => {
    await mountCase(page, 'astro-map-points');
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const distance = () => scene(page, (card) => Math.round(card._scene.debug().keys.distance));
    expect(await distance()).toBe(95);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('mp', { 'view.level': 1 }));
    await expect.poll(distance, { timeout: 15_000 }).toBe(30);
    // closer in, the map brings finer tiles
    await expect.poll(async () => (await info(page))?.level, { timeout: 30_000 }).toBeGreaterThan(6);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('mp', { 'view.level': 0 }));
    await expect.poll(distance, { timeout: 15_000 }).toBe(95);
    await expectNoErrors(page);
});

test('a pan: the map keeps its centre and the camera flies to the place a key names, wherever it was left', async ({ page }) => {
    await mountCase(page, 'astro-map-pan');
    const set = (values) => page.evaluate((values) => /** @type {any} */ (window).lcards.core.consoleStateService.set('pn', values), values);
    await expect.poll(async () => (await info(page))?.known, { timeout: 30_000 }).toBe(true);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const at = (id) => scene(page, new Function('card', `const p = card._scene.debug().world.places.get(${JSON.stringify(id)}); return p ? [p.x, p.y, p.z] : null;`));
    const target = () => scene(page, (card) => { const k = card._scene.debug().keys; return [k.tx, k.ty, k.tz, k.distance, k.tilt]; });
    const off = async (id) => { const [p, t] = [await at(id), await target()]; return Math.hypot(p[0] - t[0], p[2] - t[2]); };
    const builds = () => scene(page, (card) => card._scene.debug().objectBuilds ?? null);
    // no place named yet: the stand-in is where the point beside the key is, and the view looks at it
    expect(Math.hypot(...(await at('toronto')))).toBeLessThan(0.01);
    expect(await off('focus')).toBeLessThan(0.01);
    expect(await off('toronto')).toBeLessThan(0.01);
    const built = await builds();
    const far = Math.hypot(...(await at('ottawa')));
    expect(far).toBeGreaterThan(10);
    // another place is named: a flight, not a cut (just after, the camera has not arrived), with the distance and the angle kept
    await set({ 'place.point': 'ottawa' });
    await page.waitForTimeout(120);
    const onTheWay = await off('ottawa');
    expect(onTheWay).toBeGreaterThan(far * 0.2);
    await expect.poll(() => off('ottawa'), { timeout: 15_000 }).toBeLessThan(0.01);
    const landed = await target();
    expect(landed[3]).toBeCloseTo(80, 3);
    expect(landed[4]).toBeCloseTo(90, 3);
    // a picture over the map reaches as far as the land under it: past the view by a margin, so no
    // edge of it shows in a corner after a flight that ends just short of the next working out
    const covered = await info(page);
    expect(covered.pictures).toEqual(covered.land.rect);
    const view = await scene(page, (card) => { const d = card._scene.debug(); const half = Math.tan((d.keys.fov / 2) * Math.PI / 180) * d.keys.distance; const el = card.renderRoot?.querySelector('canvas') ?? card.querySelector('canvas'); const aspect = el ? el.clientWidth / el.clientHeight : 2; return { x0: d.keys.tx - half * aspect, x1: d.keys.tx + half * aspect, z0: d.keys.tz - half, z1: d.keys.tz + half }; });
    expect(covered.pictures.x0).toBeLessThan(view.x0);
    expect(covered.pictures.x1).toBeGreaterThan(view.x1);
    expect(covered.pictures.z0).toBeLessThan(view.z0);
    expect(covered.pictures.z1).toBeGreaterThan(view.z1);
    // the map was not built again: it is still centred where it was, and the first place is still on it
    expect((await info(page)).centre[0]).toBeCloseTo(43.65, 2);
    expect(await builds()).toBe(built);
    expect(Math.hypot(...(await at('toronto')))).toBeLessThan(0.01);
    // the viewer pans away by hand (the camera lets the point go); naming a place still brings the camera to it
    await page.mouse.move(300, 200);
    await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(420, 260, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.up('Shift');
    await expect.poll(() => off('ottawa'), { timeout: 5_000 }).toBeGreaterThan(1);
    await set({ 'place.point': 'toronto' });
    await expect.poll(() => off('toronto'), { timeout: 15_000 }).toBeLessThan(0.01);
    // a point placed by an entity can be the one named: the camera goes to where it is, and follows it when it moves
    await page.evaluate(() => /** @type {any} */ (window).__setState('device_tracker.test_shuttle', { state: 'not_home', attributes: { latitude: 44.2, longitude: -76.5, friendly_name: 'Shuttle' } }));
    await set({ 'place.point': 'shuttle' });
    await expect.poll(() => off('shuttle'), { timeout: 15_000 }).toBeLessThan(0.01);
    await page.evaluate(() => /** @type {any} */ (window).__setState('device_tracker.test_shuttle', { state: 'not_home', attributes: { latitude: 44.6, longitude: -75.9 } }));
    await expect.poll(() => off('shuttle'), { timeout: 15_000 }).toBeLessThan(0.01);
    expect(await off('focus')).toBeLessThan(0.01);
    await page.screenshot({ path: 'test-results/astro-map-pan.png' });
    await expectNoErrors(page);
});

test('a pointer: a place outside the frame stands at the frame\'s edge with how far it is, and a tap on it goes there', async ({ page }) => {
    await mountCase(page, 'astro-map-pan');
    await expect.poll(async () => (await info(page))?.known, { timeout: 30_000 }).toBe(true);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const mount = page.locator('#mount > *');
    const pointer = mount.locator('.astro-pointer[data-pointer="vancouver"]');
    // west of the frame: at the left edge, whole inside the card, an arrow before its name, and the distance over the ground
    await expect(pointer).toHaveCSS('opacity', '1', { timeout: 10_000 });
    await expect(pointer.locator('.name')).toHaveText('VANCOUVER');
    const km = Number((await pointer.locator('.away').textContent()).replace(/[^0-9]/g, ''));
    expect(Math.abs(km - 3360)).toBeLessThan(40);
    const card = await mount.boundingBox(), box = await pointer.boundingBox();
    expect(box.x - card.x).toBeLessThan(12);
    expect(box.x).toBeGreaterThanOrEqual(card.x);
    expect(box.y).toBeGreaterThan(card.y);
    expect(box.y + box.height).toBeLessThan(card.y + card.height);
    // (its own label is not drawn while it is outside; a point in the frame has no pointer showing)
    await expect(mount.locator('.astro-label[data-id="vancouver"]')).toHaveCSS('opacity', '0');
    expect(await mount.locator('.astro-pointer').count()).toBe(1);
    // a real tap on the pointer is a tap on the point: the key names it and the camera flies there
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('pn', 'place.point')), { timeout: 10_000 }).toBe('vancouver');
    const at = (id) => scene(page, new Function('card', `const p = card._scene.debug().world.places.get(${JSON.stringify(id)}); return p ? [p.x, p.y, p.z] : null;`));
    const off = async (id) => { const p = await at(id); const k = await scene(page, (card) => card._scene.debug().keys); return Math.hypot(p[0] - k.tx, p[2] - k.tz); };
    await expect.poll(() => off('vancouver'), { timeout: 15_000 }).toBeLessThan(0.01);
    // in the frame now: its label shows and its pointer is gone
    await expect(pointer).toHaveCSS('opacity', '0', { timeout: 10_000 });
    await expect(mount.locator('.astro-label[data-id="vancouver"]')).toHaveCSS('opacity', '1', { timeout: 10_000 });
    await page.screenshot({ path: 'test-results/astro-map-pointer.png' });
    await expectNoErrors(page);
});

test('labels.pointer.shape: block draws a pointer as an arrow cell beside a block, whole inside the card', async ({ page }) => {
    await mountCase(page, 'astro-map-pan');
    await expect.poll(async () => (await info(page))?.known, { timeout: 30_000 }).toBe(true);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const mount = page.locator('#mount > *');
    const pointer = mount.locator('.astro-pointer[data-pointer="vancouver"]');
    await expect(pointer).toHaveCSS('opacity', '1', { timeout: 10_000 });
    const plate = await pointer.evaluate((el) => ({ border: getComputedStyle(el).borderLeftStyle, arrow: getComputedStyle(/** @type {Element} */ (el.querySelector('.arrow'))).backgroundColor }));
    expect(await mount.locator('.astro-labels.pointer-block').count()).toBe(0);
    await page.evaluate(() => { const w = /** @type {any} */ (window); const card = /** @type {any} */ (document.querySelector('#mount > *')); const raw = JSON.parse(JSON.stringify(card._rawConfig ?? card.config)); w.__reconfigure({ ...raw, labels: { ...(raw.labels ?? {}), pointer: { shape: 'block' } } }); });
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    // (a scene built again leaves no pointer of the scene before it: one for the place, as there was)
    await expect(mount.locator('.astro-pointer[data-pointer="vancouver"]')).toHaveCount(1);
    await expect(pointer).toHaveCSS('opacity', '1', { timeout: 10_000 });
    // no plate round it: the arrow has a cell of its own, and the name stands on a block of the pointer's colour
    const block = await pointer.evaluate((el) => { const name = /** @type {Element} */ (el.querySelector('.name')); return { border: getComputedStyle(el).borderLeftStyle, arrow: getComputedStyle(/** @type {Element} */ (el.querySelector('.arrow'))).backgroundColor, name: getComputedStyle(name).backgroundColor, colour: getComputedStyle(name).color }; });
    expect(await mount.locator('.astro-labels.pointer-block').count()).toBe(1);
    expect(block.arrow).not.toBe(plate.arrow);
    expect(block.name).toBe(block.colour);
    // the arrow's cell stands still at the left of the name; the arrow turns inside it
    const cell = await pointer.evaluate((el) => { const arrow = /** @type {HTMLElement} */ (el.querySelector('.arrow')), a = arrow.getBoundingClientRect(), n = /** @type {Element} */ (el.querySelector('.name')).getBoundingClientRect(); return { left: a.right <= n.left, turned: arrow.style.transform, inner: /** @type {HTMLElement} */ (arrow.firstElementChild).style.transform }; });
    expect(cell).toEqual({ left: true, turned: '', inner: expect.stringMatching(/^rotate\(/) });
    const card = await mount.boundingBox(), box = await pointer.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(card.x);
    expect(box.x + box.width).toBeLessThan(card.x + card.width);
    await expect(pointer.locator('.name')).toHaveText('VANCOUVER');
    await expectNoErrors(page);
});

test('labels: a pointer in one text size with its own templated words, a label that follows a switch, and room beside a larger selected mark', async ({ page }) => {
    await mountCase(page, 'astro-map-pan');
    await expect.poll(async () => (await info(page))?.known, { timeout: 30_000 }).toBe(true);
    const reconfigure = (/** @type {any} */ labels, /** @type {Record<string, any>} */ points = {}) => page.evaluate(({ labels, points }) => {
        const card = /** @type {any} */ (document.querySelector('#mount > *')), raw = JSON.parse(JSON.stringify(card._rawConfig ?? card.config));
        /** @type {any} */ (window).__reconfigure({ ...raw, labels, points: raw.points.map((/** @type {any} */ p) => ({ ...p, ...(points[p.id] ?? {}) })) });
    }, { labels, points });
    const mount = page.locator('#mount > *');
    // (a script with the key it follows in its comment, as the weather console writes one)
    const NAMED = "[[[ return String(window.lcards.core.consoleStateService.get(config.console, 'names.on') ?? '' /* {console:names.on} */) === 'true' ? 'VAN' : ''; ]]]";
    const mark = { toronto: { selected: true, text: { label: { position: 'top-right' } } }, vancouver: { label: NAMED, pointer: { label: "[[[ return 'VAN' + 'COUVER'; ]]]" } } };
    await reconfigure({ pointer: { shape: 'block', font_size: 21 } }, mark);
    const pointer = mount.locator('.astro-pointer[data-pointer="vancouver"]');
    await expect(pointer).toHaveCSS('opacity', '1', { timeout: 15_000 });
    // (its label is empty: the pointer says its own words)
    await expect(pointer.locator('.name')).toHaveText('VANCOUVER');
    await expect(pointer.locator('.away')).toHaveText(/km/i);
    // (it stands for no other point: no empty cell at its end)
    await expect(pointer.locator('.more')).toBeHidden();
    expect(await pointer.evaluate((el) => ['.name', '.away', '.more'].map((q) => getComputedStyle(/** @type {Element} */ (el.querySelector(q))).fontSize))).toEqual(['21px', '21px', '21px']);
    // the label follows the key its script reads, which nothing else of the card does
    const label = mount.locator('.astro-label[data-id="vancouver"] .f');
    await expect(label).toHaveText('');
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('pn', { 'names.on': true }));
    await expect(label).toHaveText('VAN');
    // the selected mark at its own size, then half as large again: the text beside it moves out by what the mark grew
    const gap = () => mount.locator('.astro-label[data-id="toronto"]').evaluate((el) => {
        const m = /** @type {Element} */ (el.querySelector('.mk')).getBoundingClientRect(), f = /** @type {Element} */ (el.querySelector('.f')).getBoundingClientRect();
        return { right: Math.round(f.left - m.right), up: Math.round(m.top - f.bottom), w: Math.round(m.width), x: m.left + m.width / 2 };
    });
    await expect.poll(async () => (await gap()).w).toBeGreaterThan(5);
    const plain = await gap();
    await reconfigure({ selected: { scale: 1.5 } }, mark);
    await expect.poll(async () => (await gap()).w, { timeout: 15_000 }).toBe(Math.round(plain.w * 1.5));
    await expect.poll(async () => { const g = await gap(); return [g.right - plain.right, g.up - plain.up].every((d) => Math.abs(d) <= 1); }).toBe(true);
    // (and the mark still stands on its place)
    expect(Math.abs((await gap()).x - plain.x)).toBeLessThan(1);
    await expectNoErrors(page);
});

test('levels: the globe and the map trade places, the map centres on the selected place, a zone shows its radius', async ({ page }) => {
    await mountCase(page, 'astro-map-levels');
    const set = (values) => page.evaluate((values) => /** @type {any} */ (window).lcards.core.consoleStateService.set('lv', values), values);
    const alphas = () => scene(page, (card) => { const a = card._scene.debug().objectAlphas; const l = card._scene.debug().live; return { earth: l['earth.opacity']?.to, region: l['region.opacity']?.to, a }; });
    await expect.poll(async () => (await info(page)) !== null, { timeout: 30_000 }).toBe(true);
    // no place selected and no zone yet: the map does not know its centre, and asks for nothing
    expect((await info(page)).known).toBe(false);
    expect((await info(page)).tiles).toBe(0);
    await page.evaluate(() => /** @type {any} */ (window).__setState('zone.test_home', { state: '0', attributes: { latitude: 43.65, longitude: -79.38, radius: 50000, friendly_name: 'Home' } }));
    await set({ 'place.point': 'home', 'view.level': 0 });
    // level 0: the globe shows, the map does not. A map that does not show is not built for the place:
    // it is when it shows (selecting a place built the maps of every level at once, 2026-12-31)
    await page.waitForTimeout(800);
    expect((await alphas()).earth).toBe(1);
    expect((await alphas()).region).toBe(0);
    expect((await info(page)).known).toBe(false);
    expect((await info(page)).tiles).toBe(0);
    // level 1: they trade places, and the map is built on the selected place
    await set({ 'view.level': 1 });
    await expect.poll(async () => (await info(page)).known, { timeout: 15_000 }).toBe(true);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const home = await info(page);
    expect(home.centre[0]).toBeCloseTo(43.65, 2);
    expect(home.centre[1]).toBeCloseTo(-79.38, 2);
    // the zone's ring: 50 km on a map of 1300 km to 60 units
    await expect.poll(async () => (await info(page)).rings, { timeout: 10_000 }).toBe(1);
    const ring = await scene(page, (card) => {
        const map = card._scene.debug().world.objects.get('region');
        let loop = null;
        map.node.traverse((n) => { if (n.isLineLoop) loop = n; });
        const p = loop.geometry.attributes.position;
        return { x: p.getX(0), z: p.getZ(0), n: p.count };
    });
    expect(ring.x).toBeCloseTo((50 / 1300) * 60, 3);
    expect(Math.abs(ring.z)).toBeLessThan(0.001);
    // and the camera flies to the map's view
    await expect.poll(async () => (await alphas()).region, { timeout: 10_000 }).toBe(1);
    expect((await alphas()).earth).toBe(0);
    await expect.poll(() => scene(page, (card) => Math.round(card._scene.debug().keys.distance)), { timeout: 15_000 }).toBe(80);
    // the map's own place names show with the map, and go with it
    const nameAlphas = () => scene(page, (card) => card._scene.debug().labelItems.filter((l) => l.id.startsWith('region.name.')).map((l) => l.alphaScale));
    await expect.poll(async () => { const a = await nameAlphas(); return a.length > 0 && a.every((x) => x === 1); }, { timeout: 15_000 }).toBe(true);
    // and none of them is hidden as "behind" the globe: faded out, it is still there at the same spot, and hides nothing
    const reasons = () => scene(page, (card) => card._scene.debug().labelItems.filter((l) => l.id.startsWith('region.name.') || l.id === 'home').map((l) => l.reason));
    await expect.poll(async () => { const r = await reasons(); return r.length > 1 && !r.includes('occluded'); }, { timeout: 15_000 }).toBe(true);
    await set({ 'view.level': 0 });
    await expect.poll(async () => { const a = await nameAlphas(); return a.length > 0 && a.every((x) => x === 0); }, { timeout: 15_000 }).toBe(true);
    await set({ 'view.level': 1 });
    await expect.poll(async () => (await alphas()).region, { timeout: 10_000 }).toBe(1);
    // another place: the map is centred on it, and the first place is off this map's edge
    await set({ 'place.point': 'away' });
    await expect.poll(async () => (await info(page)).centre[0], { timeout: 15_000 }).toBeCloseTo(51.5, 2);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    const at = (id) => scene(page, new Function('card', `const p = card._scene.debug().world.places.get(${JSON.stringify(id)}); return p ? [p.x, p.y, p.z] : null;`));
    expect(Math.hypot(...(await at('away')))).toBeLessThan(0.01);
    expect(await at('home')).toBe(null);
    expect((await info(page)).rings).toBe(0);
    // a key with no value falls back to the point named beside it
    const centreOn = (latlon) => page.evaluate((latlon) => { const w = /** @type {any} */ (window); const config = JSON.parse(JSON.stringify(w.__card._rawConfig)); config.objects[1].latlon = latlon; w.__reconfigure(config); }, latlon);
    await centreOn({ point_key: 'nothing.set', point: 'away' });
    await expect.poll(async () => (await info(page))?.centre?.[0], { timeout: 15_000 }).toBeCloseTo(51.5, 2);
    await centreOn({ point_key: 'place.point' });
    // the zone moves: a map centred on it follows
    await set({ 'place.point': 'home' });
    await expect.poll(async () => (await info(page)).centre[0], { timeout: 15_000 }).toBeCloseTo(43.65, 2);
    await page.evaluate(() => /** @type {any} */ (window).__setState('zone.test_home', { state: '0', attributes: { latitude: 45.42, longitude: -75.7, radius: 50000 } }));
    await expect.poll(async () => (await info(page)).centre[0], { timeout: 15_000 }).toBeCloseTo(45.42, 2);
    await page.screenshot({ path: 'test-results/astro-map-levels.png' });
    await expectNoErrors(page);
});

test('the ring of a zone point comes and goes with the point (visible on a console key)', async ({ page }) => {
    await mountCase(page, 'astro-map-levels');
    const set = (values) => page.evaluate((values) => /** @type {any} */ (window).lcards.core.consoleStateService.set('lv', values), values);
    await page.evaluate(() => /** @type {any} */ (window).__setState('zone.test_home', { state: '0', attributes: { latitude: 43.65, longitude: -79.38, radius: 50000, friendly_name: 'Home' } }));
    await set({ 'place.point': 'home', 'view.level': 1 });
    // hidden when the scene is built, as a console that opens on its globe
    await page.evaluate(() => {
        const w = /** @type {any} */ (window); const raw = JSON.parse(JSON.stringify(w.__card._rawConfig));
        raw.points[0].visible = { when: { key: 'ring.on', state: true, default: false } };
        w.__reconfigure(raw);
    });
    await expect.poll(async () => (await info(page))?.known, { timeout: 30_000 }).toBe(true);
    await expect.poll(() => settled(page), { timeout: 30_000 }).toBe(true);
    await expect.poll(async () => (await info(page))?.rings, { timeout: 15_000 }).toBe(0);
    await set({ 'ring.on': true });
    await expect.poll(async () => (await info(page)).rings, { timeout: 10_000 }).toBe(1);
    await set({ 'ring.on': false });
    await expect.poll(async () => (await info(page)).rings, { timeout: 10_000 }).toBe(0);
    await expectNoErrors(page);
});

test('pictures over the map: a layer is drawn on it, its opacity follows a key, a hidden one loads nothing', async ({ page }) => {
    await mountCase(page, 'astro-map-layers');
    const layers = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene?.debug()?.world?.objects.get('region')?.layers?.debug() ?? null);
    await expect.poll(async () => (await layers())?.layers.picture.loaded, { timeout: 30_000 }).toBe(1);
    await expect.poll(async () => Math.round((await layers()).layers.picture.weight * 100), { timeout: 10_000 }).toBe(80);
    const first = await layers();
    expect(first.layers.hidden.loaded).toBe(0);
    expect(first.slots.map((s) => s.layer)).toEqual(['picture']);
    // the surface carries each corner's place on the picture: Africa and Europe round [20, 0]
    const surface = await scene(page, (card) => {
        const map = card._scene.debug().world.objects.get('region');
        let mesh = null;
        map.node.traverse((n) => { if (n.isMesh && n.material?.uniforms?.uLayers) mesh = n; });
        const uv = mesh.geometry.attributes.uv, pos = mesh.geometry.attributes.position;
        let u0 = 1, u1 = 0, v0 = 1, v1 = 0;
        for (let i = 0; i < uv.count; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i)); }
        return { u0, u1, v0, v1, n: pos.count };
    });
    expect((surface.u0 + surface.u1) / 2).toBeCloseTo(0.5, 2);
    expect(surface.u1 - surface.u0).toBeGreaterThan(0.15);
    expect(surface.v0).toBeLessThan(0.5);
    expect(surface.v1).toBeGreaterThan(0.75);
    // the picture shows: the canvas is brighter with it than without
    const mean = () => page.evaluate(async () => {
        const card = /** @type {any} */ (document.querySelector('#mount > *'));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const canvas = card.shadowRoot.querySelector('canvas');
        const c = document.createElement('canvas'); c.width = 64; c.height = 64;
        const g = c.getContext('2d'); g.drawImage(canvas, 0, 0, 64, 64);
        const d = g.getImageData(0, 0, 64, 64).data; let s = 0;
        for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2];
        return s / (d.length / 4);
    });
    await page.waitForTimeout(500);
    const shown = await mean();
    const builds = () => scene(page, (card) => card._scene.debug().objectBuilds);
    const built = await builds();
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('ml', { 'picture.opacity': 0 }));
    await expect.poll(async () => (await layers()).layers.picture.weight, { timeout: 10_000 }).toBe(0);
    await page.waitForTimeout(500);
    expect(await mean()).toBeLessThan(shown * 0.7);
    // in place, as on a globe: the map is not built again for a layer's opacity (its tiles, its pictures and the
    // street map would all start over, on every step of a slider)
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('ml', { 'picture.opacity': 60 }));
    await expect.poll(async () => Math.round((await layers()).layers.picture.weight * 100), { timeout: 10_000 }).toBe(60);
    await page.waitForTimeout(500);
    expect(await builds()).toBe(built);
    await page.screenshot({ path: 'test-results/astro-map-layers.png' });
    await expectNoErrors(page);
});

test('a picture of a box lies on its box: radar of North America covers the west of 50 west and nothing east of it', async ({ page }) => {
    await mountCase(page, 'astro-map-radar', { weather: '1' });
    const layers = (id) => page.evaluate((o) => /** @type {any} */ (document.querySelector('#mount > *'))._scene?.debug().world?.objects.get(o)?.layers?.debug() ?? null, id);
    await expect.poll(async () => (await layers('region'))?.layers.radar.state, { timeout: 30_000 }).toBe('ok');
    // a flat red frame, so the picture's edge is the only edge on the canvas
    const next = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    await page.evaluate((t) => {
        const w = /** @type {any} */ (window).__weather;
        w.paint = () => [255, 0, 0, 255];
        w.addFrame('radar_north_america', t);
    }, next);
    await expect.poll(async () => (await layers('region')).layers.radar.shown, { timeout: 20_000 }).toBe(next);
    await expect.poll(async () => (await layers('earth'))?.layers.radar.shown, { timeout: 20_000 }).toBe(next);
    // both bodies place the picture by the box the frame came with
    const box = [(-170.32 + 180) / 360, (16.93 + 90) / 180, 360 / 120.32, 180 / 50.26];
    for (const id of ['region', 'earth']) {
        const d = await layers(id);
        d.layers.radar.box.forEach((n, i) => expect(n).toBeCloseTo(box[i], 4));
        d.boxes[0].forEach((n, i) => expect(n).toBeCloseTo(box[i], 4));
        expect(d.boxes[1]).toEqual([0, 0, 1, 1]);
    }
    // the picture has the shape of its box, not of the globe
    const [w, h] = (await layers('region')).layers.radar.pixels;
    expect(w / h).toBeCloseTo(120.32 / 50.26, 1);
    // red west of the edge, nothing east of it
    const red = () => page.evaluate(async () => {
        const card = /** @type {any} */ (document.querySelector('#mount > *'));
        card._scene.requestFrame?.();
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const canvas = card.shadowRoot.querySelector('canvas');
        const c = document.createElement('canvas'); c.width = 80; c.height = 40;
        const g = c.getContext('2d'); g.drawImage(canvas, 0, 0, 80, 40);
        const at = (x, y) => [...g.getImageData(x, y, 1, 1).data];
        return { west: at(28, 20), east: at(52, 20) };
    });
    await expect.poll(async () => (await red()).west[0], { timeout: 10_000 }).toBeGreaterThan(180);
    const seen = await red();
    expect(seen.west[1]).toBeLessThan(60);
    expect(seen.east[0]).toBeLessThan(60);
    await page.screenshot({ path: 'test-results/astro-map-radar.png' });
    await expectNoErrors(page);
});

const tags = (page) => page.evaluate(() => (/** @type {any} */ (document.querySelector('#mount > *'))._layerTags ?? []).map((t) => t.line));

test('a map credits OpenStreetMap: a source tag while it draws, a link in the credits panel, nothing while it is empty', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(async () => (await info(page))?.drawn, { timeout: 30_000 }).toBeGreaterThan(0);
    await expect.poll(() => tags(page), { timeout: 10_000 }).toEqual(['© OPENSTREETMAP CONTRIBUTORS · MAP']);
    const card = page.locator('#mount > *');
    await expect(card.locator('.astro-tags')).toContainText('© OPENSTREETMAP CONTRIBUTORS');
    await card.locator('button.astro-tags').click();
    const panel = card.locator('.astro-credits');
    await expect(panel).toContainText('OpenStreetMap');
    await expect(panel).toContainText('© OpenStreetMap contributors');
    await expect(panel.locator('a[href="https://www.openstreetmap.org/copyright"]')).toBeVisible();
    await panel.locator('button').click();
    // a weather layer over the map: the map's credit stays the first tag, so a short list cannot leave it out
    await reconfigure(page, { layers: [{ id: 'radar', layer: 'radar_north_america' }, { id: 'clouds', layer: 'clouds' }] });
    await expect.poll(async () => (await tags(page)).length, { timeout: 30_000 }).toBe(3);
    expect((await tags(page))[0]).toBe('© OPENSTREETMAP CONTRIBUTORS · MAP');
    await page.evaluate(() => { const w = /** @type {any} */ (window); w.__reconfigure({ ...JSON.parse(JSON.stringify(w.__card._rawConfig)), source_tags: { max: 2 } }); });
    await expect.poll(async () => (await card.locator('.astro-tags span').allTextContents()).map((t) => t.trim()), { timeout: 30_000 }).toEqual(['© OPENSTREETMAP CONTRIBUTORS · MAP', '+ 2 MORE']);
    // a map none of whose tiles could be had draws nothing of OpenStreetMap's, and says nothing
    await reconfigure(page, { span: 200000, latlon: [0, 0], layers: [] });
    await expect.poll(async () => { const i = await info(page); return i && i.zoom === 0 && i.missing === i.tiles; }, { timeout: 15_000 }).toBe(true);
    await expect.poll(() => tags(page), { timeout: 10_000 }).toEqual([]);
    await expectNoErrors(page);
});

test('a tile that fails is asked for again, later each time, and the scene stands still in between', async ({ page }) => {
    // one tile of the view fails twice (the connection drops), then answers
    let target = null, failures = 0;
    const asked = [];
    await page.route('**/api/map_tiles/vector/**', (route) => {
        const url = route.request().url();
        target ??= url;
        if (url === target) { asked.push(Date.now()); if (failures < 2) { failures++; return route.abort('connectionfailed'); } }
        return route.continue();
    });
    await mountCase(page, 'astro-map');
    await expect.poll(async () => { const i = await info(page); return i && i.tiles > 0 && i.drawn + i.missing === i.tiles; }, { timeout: 30_000 }).toBe(true);
    const first = await info(page);
    expect(first.missing).toBe(1);
    expect(first.drawn).toBe(first.tiles - 1);
    // nothing is drawn while it waits: no timer that ticks
    await page.waitForTimeout(1500);
    const frames = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().frames);
    const still = await frames();
    await page.waitForTimeout(2000);
    expect(await frames()).toBe(still);
    // about 5 seconds after the first failure it is asked for again, fails again, and about 15 seconds after that it is drawn
    await expect.poll(() => asked.length, { timeout: 15_000 }).toBe(2);
    expect(asked[1] - asked[0]).toBeGreaterThan(4000);
    expect((await info(page)).retries).toBe(2);
    await expect.poll(async () => (await info(page)).missing, { timeout: 30_000 }).toBe(0);
    expect(asked.length).toBe(3);
    expect(asked[2] - asked[1]).toBeGreaterThan(13_000);
    const last = await info(page);
    expect(last.drawn).toBe(last.tiles);
    expect(last.retries).toBe(0);
    // and then it stands still again
    await page.waitForTimeout(1500);
    const done = await frames();
    await page.waitForTimeout(1500);
    expect(await frames()).toBe(done);
    await expectNoErrors(page);
});

test('the land is filled: nothing behind the map shows through it, on a plane and on an endless map', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(async () => { const i = await info(page); return i && i.drawn > 0 && i.drawn + i.missing === i.tiles; }, { timeout: 30_000 }).toBe(true);
    // the sheet shows once a tile is drawn, and is the plane itself (size 60)
    await expect.poll(async () => (await info(page)).land?.shown).toBe(true);
    expect((await info(page)).land.rect).toEqual({ x0: -30, z0: -30, x1: 30, z1: 30 });
    // what is drawn where the map's middle is: a 60 px square round the card's centre has no black left
    // (the scene's backdrop is black, and the made-up tile has land at the centre of its country)
    const black = async () => {
        const box = await page.locator('#mount > *').boundingBox();
        const shot = await page.screenshot({ clip: { x: box.x + box.width / 2 - 30, y: box.y + box.height / 2 - 30, width: 60, height: 60 } });
        return page.evaluate(async (b64) => {
            const img = new Image();
            img.src = `data:image/png;base64,${b64}`;
            await img.decode();
            const c = Object.assign(document.createElement('canvas'), { width: 60, height: 60 });
            const g = c.getContext('2d');
            g.drawImage(img, 0, 0);
            const d = g.getImageData(0, 0, 60, 60).data;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 12) n++;
            return n / 3600;
        }, shot.toString('base64'));
    };
    expect(await black()).toBeLessThan(0.02);
    // the land's colour is a CSS variable of its own: a theme that sets it recolours the map
    const red = async () => {
        const box = await page.locator('#mount > *').boundingBox();
        const shot = await page.screenshot({ clip: { x: box.x + box.width / 2 - 30, y: box.y + box.height / 2 - 30, width: 60, height: 60 } });
        return page.evaluate(async (b64) => {
            const img = new Image();
            img.src = `data:image/png;base64,${b64}`;
            await img.decode();
            const c = Object.assign(document.createElement('canvas'), { width: 60, height: 60 });
            const g = c.getContext('2d');
            g.drawImage(img, 0, 0);
            const d = g.getImageData(0, 0, 60, 60).data;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
            return n / 3600;
        }, shot.toString('base64'));
    };
    expect(await red()).toBe(0);
    await page.evaluate(() => document.documentElement.style.setProperty('--lcards-map-land', '#ff0000'));
    await reconfigure(page, { span: 1301 });
    await expect.poll(red, { timeout: 15_000 }).toBeGreaterThan(0.3);
    await page.evaluate(() => document.documentElement.style.removeProperty('--lcards-map-land'));
    await reconfigure(page, { span: 1300 });
    await expect.poll(red, { timeout: 15_000 }).toBe(0);
    // land: false: the backdrop is back
    await reconfigure(page, { land: false });
    await expect.poll(async () => { const i = await info(page); return i && i.land === null && i.drawn > 0; }, { timeout: 30_000 }).toBe(true);
    await expect.poll(black, { timeout: 10_000 }).toBeGreaterThan(0.3);
    // an endless map: the sheet follows the view, past its edges
    await reconfigure(page, { land: true, endless: true });
    await expect.poll(async () => (await info(page))?.land?.shown, { timeout: 30_000 }).toBe(true);
    const rect = (await info(page)).land.rect;
    expect(rect.x1 - rect.x0).toBeGreaterThan(60);
    expect(await black()).toBeLessThan(0.02);
    await expectNoErrors(page);
});
