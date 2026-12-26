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
    expect(shown.length).toBe(map.names);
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

test('names off, and a map whose tiles are not there stays empty without an error', async ({ page }) => {
    await mountCase(page, 'astro-map');
    await expect.poll(async () => (await info(page))?.names, { timeout: 30_000 }).toBeGreaterThan(0);
    await reconfigure(page, { names: false });
    await expect.poll(() => names(page).then((n) => n.length), { timeout: 15_000 }).toBe(0);
    // a span so large that its tiles are zoom 0, which the harness does not have
    await reconfigure(page, { span: 200000, latlon: [0, 0], names: true });
    await expect.poll(async () => { const i = await info(page); return i && i.zoom === 0 && i.missing === i.tiles; }, { timeout: 15_000 }).toBe(true);
    expect((await info(page)).pieces).toBe(0);
    await expectNoErrors(page);
});
