/**
 * Sphere layers: pictures over a sphere's map, drawn by one material
 * (src/core/astrometrics/layers/). A layer's opacity and visible follow a console
 * key and only change a weight (no rebuild, no new program); a rule targets a layer
 * as <sphere id>.<layer id> and wins over a followed value; a layer with frames plays
 * a loop once every picture is in; a hidden layer loads nothing.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const card = '/** @type {any} */ (document.querySelector("#mount > *"))';
const scene = (page) => page.evaluate(() => {
    const s = /** @type {any} */ (document.querySelector('#mount > *'))?._scene?.debug?.();
    return s ? { ready: s.ready, frames: s.frames, builds: s.builds, objectBuilds: s.objectBuilds } : null;
});
const layers = (page) => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world?.objects.get('earth')?.layers?.debug() ?? null);
const programs = (page) => page.evaluate(async () => (await /** @type {any} */ (window).lcards.debug.webgl.stats()).programs);
const write = (page, values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('layers_test', v), values);

async function ready(page) {
    await mountCase(page, 'astro-layers', { width: '800' });
    await expect.poll(async () => { const s = await scene(page); return !!s?.ready && s.frames > 0; }, { timeout: 20_000 }).toBe(true);
    await expect.poll(async () => (await layers(page))?.layers.field.loaded, { timeout: 15_000 }).toBe(1);
}

test('layers are drawn by the body\'s one material; a hidden layer loads nothing', async ({ page }) => {
    await ready(page);
    const d = await layers(page);
    expect(d.passes).toBe(1);
    // field shows at its opacity; clouds and loop wait for their keys (a key with no value is off)
    expect(d.slots.map((s) => s.layer)).toEqual(['field']);
    expect(d.slots[0].weight).toBeCloseTo(0.5, 6);
    expect(d.layers.clouds).toMatchObject({ weight: 0, loaded: 0 });
    expect(d.layers.loop).toMatchObject({ weight: 0, loaded: 0, of: 8 });
    // the body is the layer material, with the map as its base
    const body = await page.evaluate(() => {
        const b = /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('earth');
        const mesh = b.pickMeshes[0];
        return { shader: mesh.material.type, base: mesh.material.uniforms.uBaseMode.value, meshes: b.layers.meshes.length };
    });
    expect(body).toEqual({ shader: 'ShaderMaterial', base: 2, meshes: 1 });
    await expectNoErrors(page);
});

test('opacity and visible follow console keys: a weight eases, nothing rebuilds, no program is compiled', async ({ page }) => {
    await ready(page);
    const before = await scene(page);
    const compiled = await programs(page);

    await write(page, { 'clouds.on': true });
    // it fades in: part of the way first, then its opacity's default
    await expect.poll(async () => (await layers(page)).layers.clouds.loaded, { timeout: 15_000 }).toBe(1);
    await expect.poll(async () => (await layers(page)).layers.clouds.weight, { timeout: 5000 }).toBeCloseTo(0.4, 5);
    expect((await layers(page)).slots.map((s) => [s.layer, s.blend])).toEqual([['field', 0], ['clouds', 2]]);

    await write(page, { 'clouds.opacity': 100 });
    await page.waitForTimeout(120);
    const mid = (await layers(page)).layers.clouds.weight;
    expect(mid).toBeGreaterThan(0.4);
    expect(mid).toBeLessThan(1);
    await expect.poll(async () => (await layers(page)).layers.clouds.weight, { timeout: 5000 }).toBeCloseTo(1, 5);

    await write(page, { 'clouds.on': false });
    await expect.poll(async () => (await layers(page)).layers.clouds.weight, { timeout: 5000 }).toBe(0);
    const d = await layers(page);
    expect(d.slots.map((s) => s.layer)).toEqual(['field']);
    // hidden: its picture stays for a minute, then goes back
    expect(d.layers.clouds).toMatchObject({ loaded: 1, releasing: true });

    const after = await scene(page);
    expect(after.builds).toBe(before.builds);
    expect(after.objectBuilds).toBe(before.objectBuilds);
    expect(compiled).toBeGreaterThan(0);
    expect(await programs(page)).toBe(compiled);
    await expectNoErrors(page);
});

test('a rule targets a layer as <sphere id>.<layer id>, wins over the config, and lets go', async ({ page }) => {
    await ready(page);
    expect((await layers(page)).layers.field.weight).toBeCloseTo(0.5, 6);
    await page.evaluate(() => /** @type {any} */ (window).__setState('input_boolean.lcards_test_toggle', 'on'));
    await expect.poll(async () => (await layers(page)).layers.field.weight, { timeout: 5000 }).toBe(0);
    await page.evaluate(() => /** @type {any} */ (window).__setState('input_boolean.lcards_test_toggle', 'off'));
    await expect.poll(async () => (await layers(page)).layers.field.weight, { timeout: 5000 }).toBeCloseTo(0.5, 6);
    await expectNoErrors(page);
});

test('a layer with frames plays its loop once every picture is in, two slots while it fades', async ({ page }) => {
    await ready(page);
    await write(page, { 'loop.on': true });
    await expect.poll(async () => (await layers(page)).layers.loop.loaded, { timeout: 30_000 }).toBe(8);
    await expect.poll(async () => (await layers(page)).layers.loop.playing, { timeout: 5000 }).toBe(true);
    // it steps through the pictures
    /** @type {Set<number>} */
    const seen = new Set();
    let twoSlots = false;
    for (let i = 0; i < 40 && (seen.size < 4 || !twoSlots); i++) {
        const mine = (await layers(page)).slots.filter((s) => s.layer === 'loop');
        for (const s of mine) seen.add(s.frame);
        if (mine.length === 2) twoSlots = true;
        await page.waitForTimeout(60);
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
    expect(twoSlots).toBe(true);
    // eight pictures at 2048 by 1024 with mipmaps, and field's one, inside the budget
    const d = await layers(page);
    expect(d.layers.loop.width).toBe(2048);
    expect(d.inUse).toBeLessThanOrEqual(d.limit);
    expect(d.inUse).toBeGreaterThan(8 * 2048 * 1024 * 4);

    // hidden again: the loop stops, and the scene comes to rest
    await write(page, { 'loop.on': false });
    await expect.poll(async () => (await layers(page)).layers.loop.playing, { timeout: 5000 }).toBe(false);
    await page.waitForTimeout(1500);
    const a = (await scene(page)).frames;
    await page.waitForTimeout(700);
    expect((await scene(page)).frames).toBe(a);
    await expectNoErrors(page);
});

test('more than eight layers: a second pass on the same body, none dropped', { tag: '@webkit' }, async ({ page }) => {
    await ready(page);
    const maps = ['mars_viking', 'venus_magellan', 'io_galileo', 'europa_galileo', 'ganymede_galileo', 'callisto_galileo', 'titan_cassini', 'triton_voyager', 'pluto_new_horizons'];
    await page.evaluate((maps) => /** @type {any} */ (window).__reconfigure({
        type: 'custom:lcards-astrometrics-card', id: 'astro_layers', height: 400,
        camera: { view: 'near', views: { near: { target: [0, 0, 0], yaw: 0, tilt: 20, distance: 90 } } },
        objects: [{ type: 'sphere', id: 'earth', radius: 20, line_width: 0, image: 'builtin:earth_blue_marble', layers: maps.map((m, i) => ({ id: `l${i}`, src: `builtin:${m}`, opacity: 0.2 })) }],
    }), maps);
    await expect.poll(async () => { const d = await layers(page); return d ? Object.values(d.layers).filter((l) => /** @type {any} */ (l).loaded === 1).length : 0; }, { timeout: 30_000 }).toBe(9);
    const d = await layers(page);
    expect(d.passes).toBe(2);
    expect(d.slots.map((s) => s.layer)).toEqual(['l0', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8']);
    // the ninth is in the second pass's first slot
    expect(d.weights.slice(0, 9).every((w) => Math.abs(w - 0.2) < 1e-6)).toBe(true);
    expect(d.weights.slice(9).every((w) => w === 0)).toBe(true);
    // both passes are drawn while each holds a layer; with the ninth layer hidden the second pass holds none
    // and is not drawn (a body that is written many layers and shows a few is drawn once)
    expect(d.drawn).toBe(2);
    await page.evaluate((maps) => /** @type {any} */ (window).__reconfigure({
        type: 'custom:lcards-astrometrics-card', id: 'astro_layers', height: 400,
        camera: { view: 'near', views: { near: { target: [0, 0, 0], yaw: 0, tilt: 20, distance: 90 } } },
        objects: [{ type: 'sphere', id: 'earth', radius: 20, line_width: 0, image: 'builtin:earth_blue_marble', layers: maps.map((m, i) => ({ id: `l${i}`, src: `builtin:${m}`, opacity: 0.2, ...(i === 8 ? { visible: false } : {}) })) }],
    }), maps);
    await expect.poll(async () => { const now = await layers(page); return now ? [now.passes, now.drawn, now.slots.length] : null; }, { timeout: 30_000 }).toEqual([2, 1, 8]);
    await expectNoErrors(page);
});

test('over a fill.effect the layers are a pass of their own; the diagram look hides them with the body', async ({ page }) => {
    await ready(page);
    await page.evaluate(() => /** @type {any} */ (window).__reconfigure({
        type: 'custom:lcards-astrometrics-card', id: 'astro_layers', height: 400,
        camera: { view: 'near', views: { near: { target: [0, 0, 0], yaw: 0, tilt: 20, distance: 90 } } },
        objects: [{ type: 'sphere', id: 'earth', radius: 20, fill: { effect: { preset: 'gas_giant' } }, layers: [{ id: 'clouds', src: 'builtin:venus_magellan', opacity: 0.5 }] }],
    }));
    await expect.poll(async () => (await layers(page))?.layers.clouds?.loaded, { timeout: 20_000 }).toBe(1);
    const parts = await page.evaluate(() => {
        const b = /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.objects.get('earth');
        const pass = b.layers.meshes[0];
        return { passes: b.layers.meshes.length, base: pass.material.uniforms.uBaseMode.value, depthWrite: pass.material.depthWrite, body: b.pickMeshes[0].material !== pass.material, realistic: b.lookParts.realistic.includes(pass) };
    });
    expect(parts).toEqual({ passes: 1, base: 0, depthWrite: false, body: true, realistic: true });
    await expectNoErrors(page);
});

test('after a lost WebGL context the layers load their pictures again', async ({ page }) => {
    await ready(page);
    await write(page, { 'clouds.on': true });
    await expect.poll(async () => (await layers(page)).layers.clouds.loaded, { timeout: 15_000 }).toBe(1);
    const before = (await layers(page)).bytes;
    await page.evaluate(() => /** @type {any} */ (window).lcards.debug.webgl.loseContext());
    await expect(page.locator('lcards-astrometrics-card .astro-failure')).toHaveCount(0, { timeout: 10_000 });
    await expect.poll(async () => { const d = await layers(page).catch(() => null); return d ? [d.layers.field.loaded, d.layers.clouds.loaded] : null; }, { timeout: 20_000 }).toEqual([1, 1]);
    // the old scene's pictures were given back: the budget holds one set, not two
    expect((await layers(page)).bytes).toBe(before);
    await expectNoErrors(page);
});

test('a layer that no longer follows anything shows again: the value its old binding gave does not stick', async ({ page }) => {
    await ready(page);
    const config = (visible, opacity) => ({
        type: 'custom:lcards-astrometrics-card', id: 'astro_layers', height: 400, console: 'layers_test',
        camera: { view: 'near', views: { near: { target: [0, 0, 0], yaw: 0, tilt: 20, distance: 90 } } },
        objects: [{ type: 'sphere', id: 'earth', radius: 20, line_width: 0, image: 'builtin:earth_blue_marble', layers: [{ id: 'veil', src: 'builtin:venus_magellan', ...opacity, ...visible }] }],
    });
    const weight = async () => (await layers(page))?.weights?.[0];
    // hidden by a key, and dimmed by another
    await write(page, { 'veil.on': false, 'veil.dim': 0.25 });
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), config({ visible: { when: { key: 'veil.on', state: true, default: true } } }, { opacity: { map_range: { key: 'veil.dim', input: [0, 1], output: [0, 1], default: 1 } } }));
    await expect.poll(async () => (await layers(page))?.layers?.veil !== undefined && await weight(), { timeout: 20_000 }).toBe(0);
    // the same layer, by the same id, with no `visible` at all: it shows, at the opacity its key gives
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), config({}, { opacity: { map_range: { key: 'veil.dim', input: [0, 1], output: [0, 1], default: 1 } } }));
    await expect.poll(weight, { timeout: 20_000 }).toBeCloseTo(0.25, 3);
    // and with a plain opacity, that one
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), config({}, { opacity: 0.6 }));
    await expect.poll(weight, { timeout: 20_000 }).toBeCloseTo(0.6, 3);
    await expectNoErrors(page);
});
