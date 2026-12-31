/**
 * Catalogue layers: a sphere layer that names a weather layer (`layer: clouds`) gets its
 * pictures from the weather layer service. It picks a frame from the layer's frame list for
 * the scene date, asks the service for that frame's exact time, crossfades when a new frame
 * arrives, asks for a time the cache lacks and shows LOADING until it comes, hides itself
 * where the source has nothing, and shows a source tag with its provider's credit.
 *
 * The harness runs with ?weather=1: a sample service with pictures drawn in the page stands
 * in for the integration (tests/helpers/sample-weather.js). Nothing contacts a provider.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const scene = (page) => page.evaluate(() => {
    const s = /** @type {any} */ (document.querySelector('#mount > *'))?._scene?.debug?.();
    return s ? { ready: s.ready, frames: s.frames, builds: s.builds, objectBuilds: s.objectBuilds } : null;
});
const layers = (page) => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene?.debug().world?.objects.get('earth')?.layers?.debug() ?? null);
const tags = (page) => page.evaluate(() => [.../** @type {any} */ (document.querySelector('#mount > *')).renderRoot.querySelectorAll('.astro-tags span')].map((el) => el.textContent.trim()));
const calls = (page) => page.evaluate(() => /** @type {any} */ (window).__weather.calls.map((c) => ({ ...c })));
const frames = (page, layer) => page.evaluate((l) => /** @type {any} */ (window).__weather.frames(l).frames.map((f) => f.time), layer);
const write = (page, values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('weather_test', v), values);
const setClock = (page, offsetHours) => page.evaluate((h) => /** @type {any} */ (document.querySelector('#mount > *'))._scene.setClock({ date: Date.now() + h * 3600e3 }), offsetHours);

async function ready(page, params = {}) {
    await mountCase(page, 'astro-weather', { width: '800', weather: '1', ...params });
    await expect.poll(async () => { const s = await scene(page); return !!s?.ready && s.frames > 0; }, { timeout: 20_000 }).toBe(true);
    await expect.poll(async () => (await layers(page))?.layers.clouds.state, { timeout: 15_000 }).toBe('ok');
    await expect.poll(async () => (await layers(page))?.layers.rain.state, { timeout: 15_000 }).toBe('ok');
}

test('a catalogue layer shows the frame its list has for the scene date, asked for by its exact time', async ({ page }) => {
    await ready(page);
    const d = await layers(page);
    const clouds = await frames(page, 'clouds');
    const rain = await frames(page, 'rain');
    // the id defaults to the layer as written; the catalogue gives the opacity when the config has none
    expect(d.layers.clouds).toMatchObject({ layer: 'clouds', state: 'ok', shown: clouds.at(-1), next: null });
    expect(d.layers.clouds.weight).toBeCloseTo(0.6, 6);
    expect(d.layers.rain).toMatchObject({ layer: 'rain', state: 'ok', shown: rain.at(-1) });
    expect(d.layers.rain.weight).toBeCloseTo(0.8, 6);
    expect(d.slots.map((s) => s.layer)).toEqual(['clouds', 'rain']);
    // one request each, for the frame's own time: the card never guesses a time
    expect((await calls(page)).map((c) => [c.layer, c.time])).toEqual(expect.arrayContaining([['clouds', clouds.at(-1)], ['precipitation', rain.at(-1)]]));
    expect(await calls(page)).toHaveLength(2);
    // a hidden layer is not in use: nothing watches it, nothing is loaded for it
    expect(await page.evaluate(() => /** @type {any} */ (window).__weather.watched())).toEqual(['clouds', 'precipitation']);
    expect(d.layers.air).toMatchObject({ weight: 0, loaded: 0 });
    // an unchanged choice loads nothing more
    await page.waitForTimeout(900);
    expect(await calls(page)).toHaveLength(2);
    await expectNoErrors(page);
});

test('a new frame crossfades in: two slots while it fades, then one, and nothing rebuilds', async ({ page }) => {
    await ready(page);
    const before = await scene(page);
    const first = (await layers(page)).layers.clouds.shown;
    const next = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    await page.evaluate((t) => /** @type {any} */ (window).__weather.addFrame('clouds', t), next);
    // mid fade the layer holds the frame it leaves and the one it reaches
    await expect.poll(async () => (await layers(page)).layers.clouds.next, { timeout: 5000 }).toBe(next);
    expect((await layers(page)).slots.filter((s) => s.layer === 'clouds')).toHaveLength(2);
    await expect.poll(async () => { const l = (await layers(page)).layers.clouds; return [l.shown, l.next]; }, { timeout: 5000 }).toEqual([next, null]);
    const d = await layers(page);
    expect(d.slots.filter((s) => s.layer === 'clouds')).toHaveLength(1);
    // the frame it left is kept as the one spare
    expect(d.layers.clouds.spare).toEqual([first]);
    const after = await scene(page);
    expect([after.builds, after.objectBuilds]).toEqual([before.builds, before.objectBuilds]);
    await expectNoErrors(page);
});

test('a time the cache lacks: LOADING until the frame arrives; outside what the source offers: NO DATA and hidden', async ({ page }) => {
    // (a slow fetch, so the LOADING state lasts long enough to be seen between two polls)
    await ready(page, { fetchDelay: '2500' });
    await write(page, { 'air.on': true });
    await expect.poll(async () => (await layers(page)).layers.air.state, { timeout: 10_000 }).toBe('ok');
    // (its fade-in from the key has finished)
    await expect.poll(async () => (await layers(page)).layers.air.weight, { timeout: 5000 }).toBeCloseTo(0.7, 5);
    const now = (await layers(page)).layers.air.shown;
    // (the card reads the tags a moment after the layer's state changes)
    await expect.poll(() => tags(page), { timeout: 5000 }).toContainEqual(expect.stringMatching(/^SAMPLE FORECAST MODEL · AIR TEMPERATURE · \d+ [A-Z]{3} \d\d:\d\d · RUN \d+ [A-Z]{3} \d\dZ$/));

    // a field has a legend: its name, unit and colour scale show over the scene while it is visible
    const legend = page.locator('#mount > *').locator('.astro-legend');
    await expect(legend).toHaveAttribute('data-layer', 'air_temperature');
    await expect(legend.locator('span')).toHaveText('AIR TEMPERATURE · °C');
    await expect(legend.locator('img')).toHaveCount(1);

    // five hours ahead: inside the forecast, not cached. The last frame stays up, dimmed, and the tag says LOADING
    await setClock(page, 5);
    await expect.poll(async () => (await layers(page)).layers.air.state, { timeout: 5000 }).toBe('loading');
    const loading = await layers(page);
    expect(loading.layers.air.shown).toBe(now);
    expect(loading.slots.find((s) => s.layer === 'air').weight).toBeCloseTo(0.35, 6);
    await expect.poll(async () => (await tags(page)).some((t) => /AIR TEMPERATURE .* · LOADING$/.test(t)), { timeout: 5000 }).toBe(true);
    // it was asked for without loading it: no request for a frame that is not there yet (in a browser
    // each of those is a failed request in the console)
    const requests = await page.evaluate(() => /** @type {any} */ (window).__weather.requests.map((r) => ({ ...r })));
    expect(requests.at(-1).layer).toBe('air_temperature');
    expect((await calls(page)).every((c) => c.layer !== 'air_temperature' || c.time === now)).toBe(true);
    // the frame arrives (the service fetched it): the layer moves to it
    await expect.poll(async () => (await layers(page)).layers.air.state, { timeout: 10_000 }).toBe('ok');
    const ahead = (await layers(page)).layers.air.shown;
    expect(Date.parse(ahead) - Date.parse(now)).toBe(5 * 3600e3);
    expect((await layers(page)).slots.find((s) => s.layer === 'air').weight).toBeCloseTo(0.7, 6);

    // stepping back does not reload: the frame it left was kept
    const asked = (await calls(page)).length;
    await setClock(page, 0);
    await expect.poll(async () => (await layers(page)).layers.air.shown, { timeout: 5000 }).toBe(now);
    expect((await calls(page)).length).toBe(asked);

    // a year ahead: no frame, and the source offers none. The last picture is held: still drawn, at four tenths
    // of the layer's strength and grey, and its tag says HELD with the time of the picture it is
    await setClock(page, 24 * 365);
    await expect.poll(async () => (await layers(page)).layers.air.state, { timeout: 5000 }).toBe('nodata');
    const heldSlot = (await layers(page)).slots.find((s) => s.layer === 'air');
    expect(heldSlot.weight).toBeCloseTo(0.7 * 0.4, 6);
    expect(await page.evaluate(() => {
        const card = /** @type {any} */ (document.querySelector('#mount > *'));
        const earth = [...card._scene.debug().world.objects.values()].find((o) => o.layers);
        let held = null;
        earth.node.traverse((n) => { if (n.isMesh && n.material?.uniforms?.uHeld) held = [...n.material.uniforms.uHeld.value]; });
        return held?.filter((v) => v === 1).length;
    })).toBe(1);
    await expect.poll(async () => (await tags(page)).some((t) => /AIR TEMPERATURE · .+ · HELD$/.test(t)), { timeout: 5000 }).toBe(true);
    // (a field with no data still names itself; an overlay never has a legend)
    await write(page, { 'air.on': false });
    await expect(legend).toHaveCount(0);
    // `time: latest` does not follow the clock
    expect((await layers(page)).layers.rain.state).toBe('ok');
    await expectNoErrors(page);
});

/** The colour at the middle of the card, as painted */
async function middle(page) {
    const box = await page.locator('#mount > *').boundingBox();
    const png = (await page.screenshot()).toString('base64');
    return page.evaluate(async ({ png, box }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        g.drawImage(img, 0, 0);
        const scale = img.width / window.innerWidth;
        return [...g.getImageData(Math.round((box.x + box.width / 2) * scale), Math.round((box.y + box.height / 2) * scale), 1, 1).data];
    }, { png, box });
}

test('a display left on an hour ahead: a newer run is asked for, and its picture replaces the old one', async ({ page }) => {
    await mountCase(page, 'astro-weather', { width: '800', weather: '1' });
    // the old run's pictures are red, a newer run's green
    await page.evaluate(() => {
        const w = /** @type {any} */ (window).__weather;
        const old = w.frames('air_temperature').frames.at(-1).run;
        w.paint = (layer, _time, run) => (layer !== 'air_temperature' ? [0, 0, 0, 0] : run === old ? [255, 0, 0, 255] : [0, 255, 0, 255]);
    });
    await page.evaluate(() => /** @type {any} */ (window).__reconfigure({
        .../** @type {any} */ (window).__card.config, id: 'astro_weather_run',
        objects: [{ type: 'sphere', id: 'earth', radius: 20, line_width: 0, image: 'builtin:earth_blue_marble', layers: [{ id: 'temp', layer: 'air_temperature', opacity: 1, crossfade: 200 }] }],
    }));
    await expect.poll(async () => (await layers(page))?.layers.temp?.state, { timeout: 20_000 }).toBe('ok');
    await setClock(page, 5);
    await expect.poll(async () => { const l = (await layers(page)).layers.temp; return l.state === 'ok' && !l.next && Date.parse(l.shown) > Date.now(); }, { timeout: 15_000 }).toBe(true);
    const ahead = (await layers(page)).layers.temp.shown;
    await expect.poll(async () => (await middle(page))[0], { timeout: 5000 }).toBeGreaterThan(200);

    // a newer run is out: the schedule fetched the frame for now from it, and nothing else
    const newer = await page.evaluate(() => {
        const w = /** @type {any} */ (window).__weather;
        const list = w.frames('air_temperature').frames;
        const now = list.filter((f) => Date.parse(f.time) <= Date.now()).at(-1);
        const run = new Date(Date.parse(now.run) + 12 * 3600e3).toISOString().replace('.000Z', 'Z');
        w.requests.length = 0; w.calls.length = 0;
        w.setRun('air_temperature', now.time, run);
        return run;
    });
    // the display asks for its own hour again, once; the old picture stays up meanwhile
    const requests = () => page.evaluate(() => /** @type {any} */ (window).__weather.requests.map((r) => ({ ...r })));
    await expect.poll(requests, { timeout: 5000 }).toEqual([{ layer: 'air_temperature', time: ahead }]);
    await page.waitForTimeout(1200);
    expect(await requests()).toHaveLength(1);
    expect((await layers(page)).layers.temp).toMatchObject({ state: 'ok', shown: ahead, next: null });

    // the integration has it: the same hour is loaded again, past the browser's own copy, and drawn
    await page.evaluate(([t, r]) => /** @type {any} */ (window).__weather.setRun('air_temperature', t, r), [ahead, newer]);
    await expect.poll(() => calls(page), { timeout: 5000 }).toEqual([expect.objectContaining({ layer: 'air_temperature', time: ahead, fresh: true })]);
    await expect.poll(async () => { const c = await middle(page); return c[1] > 200 && c[0] < 60; }, { timeout: 5000 }).toBe(true);
    const day = new Date(newer);
    await expect.poll(async () => (await tags(page))[0], { timeout: 5000 }).toMatch(new RegExp(`RUN ${day.getUTCDate()} [A-Z]{3} ${String(day.getUTCHours()).padStart(2, '0')}Z$`));
    // the old picture of that hour is let go, not kept as a spare of itself
    await expect.poll(async () => (await layers(page)).layers.temp.next, { timeout: 5000 }).toBe(null);
    expect((await layers(page)).layers.temp.spare).not.toContain(ahead);
    await page.waitForTimeout(900);
    expect(await calls(page)).toHaveLength(1);
    await expectNoErrors(page);
});

test('a frame received again at the same time (a day\'s picture that filled in) replaces the one shown', async ({ page }) => {
    await mountCase(page, 'astro-weather', { width: '800', weather: '1' });
    // the first picture of a time is red; one received again is green
    await page.evaluate(() => {
        const w = /** @type {any} */ (window).__weather;
        w.paint = (layer, time, _run, fetched) => (layer !== 'precipitation' ? [0, 0, 0, 0] : fetched === time ? [255, 0, 0, 255] : [0, 255, 0, 255]);
    });
    await page.evaluate(() => /** @type {any} */ (window).__reconfigure({
        .../** @type {any} */ (window).__card.config, id: 'astro_weather_again',
        objects: [{ type: 'sphere', id: 'earth', radius: 20, line_width: 0, image: 'builtin:earth_blue_marble', layers: [{ id: 'rain', layer: 'precipitation', time: 'latest', opacity: 1, crossfade: 200 }] }],
    }));
    await expect.poll(async () => (await layers(page))?.layers.rain?.state, { timeout: 20_000 }).toBe('ok');
    await expect.poll(async () => (await middle(page))[0], { timeout: 5000 }).toBeGreaterThan(200);
    const shown = (await layers(page)).layers.rain.shown;
    // the integration received that time again: the list says so
    await page.evaluate((t) => {
        const w = /** @type {any} */ (window).__weather;
        w.calls.length = 0;
        w.setFetched('precipitation', t, new Date(Date.parse(t) + 6 * 3600e3).toISOString().replace('.000Z', 'Z'));
    }, shown);
    // the same time is loaded again, past the browser's own copy, once, and drawn
    await expect.poll(() => calls(page), { timeout: 5000 }).toEqual([expect.objectContaining({ layer: 'precipitation', fresh: true })]);
    await expect.poll(async () => { const c = await middle(page); return c[1] > 200 && c[0] < 60; }, { timeout: 5000 }).toBe(true);
    expect((await layers(page)).layers.rain).toMatchObject({ state: 'ok', shown, next: null });
    await page.waitForTimeout(900);
    expect(await calls(page)).toHaveLength(1);
    await expectNoErrors(page);
});

test('source tags: the credit line, the name and the data time of each visible layer, and the credits panel', async ({ page }) => {
    await ready(page);
    await expect.poll(async () => (await tags(page)).length, { timeout: 5000 }).toBe(2);
    const lines = await tags(page);
    // a newest-only source gives no time of its own: the fetch time, marked RECEIVED
    expect(lines[0]).toMatch(/^SAMPLE SATELLITE · CLOUDS · RECEIVED \d+ [A-Z]{3} \d\d:\d\d$/);
    expect(lines[1]).toMatch(/^SAMPLE SATELLITE · PRECIPITATION RATE · \d+ [A-Z]{3} \d\d:\d\d$/);

    // a layer whose last fetch failed says so and keeps its last picture's time; when it works again the words go
    await page.evaluate(() => /** @type {any} */ (window).__weather.setLayerFailing('clouds', true));
    await expect.poll(async () => (await tags(page))[0], { timeout: 5000 }).toMatch(/^SAMPLE SATELLITE · CLOUDS · RECEIVED \d+ [A-Z]{3} \d\d:\d\d · UPDATE FAILED$/);
    expect((await tags(page))[1]).toMatch(/^SAMPLE SATELLITE · PRECIPITATION RATE · \d+ [A-Z]{3} \d\d:\d\d$/);
    expect((await layers(page)).layers.clouds.state).toBe('ok');
    await page.evaluate(() => /** @type {any} */ (window).__weather.setLayerFailing('clouds', false));
    await expect.poll(async () => (await tags(page))[0], { timeout: 5000 }).toMatch(/^SAMPLE SATELLITE · CLOUDS · RECEIVED \d+ [A-Z]{3} \d\d:\d\d$/);

    // a layer nobody enabled says so, and asks for nothing
    await write(page, { 'sea.on': true });
    await expect.poll(async () => tags(page), { timeout: 5000 }).toContainEqual('SAMPLE SATELLITE · SEA TEMPERATURE · NOT ENABLED');
    expect((await calls(page)).some((c) => c.layer === 'sea_temperature')).toBe(false);
    // enabled on the Weather page: it loads without a reload
    await page.evaluate(() => /** @type {any} */ (window).__weather.setEnabled('sea_temperature', true));
    await expect.poll(async () => (await layers(page)).layers.sea.state, { timeout: 10_000 }).toBe('ok');
    await write(page, { 'sea.on': false });
    await expect.poll(async () => (await tags(page)).length, { timeout: 5000 }).toBe(2);

    // a tap opens the credits on the card: full credit and the provider's page, no navigation
    const root = page.locator('#mount > *');
    await root.locator('button.astro-tags').click();
    const panel = root.locator('.astro-credits');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.source')).toHaveCount(1);
    // (its layers first, each with what its tag says, then whose they are)
    await expect(panel.locator('.source .name')).toHaveText('Sample satellite');
    const listed = await panel.locator('.source .layer').allTextContents();
    expect(listed[0]).toMatch(/^CLOUDS · RECEIVED \d+ [A-Z]{3} \d\d:\d\d$/);
    expect(listed[1]).toMatch(/^PRECIPITATION RATE · \d+ [A-Z]{3} \d\d:\d\d$/);
    expect(await panel.locator('.source > *').evaluateAll((els) => els.map((el) => el.className || el.tagName))).toEqual(['layer', 'layer', 'name', 'SPAN', 'A']);
    await expect(panel.locator('.source')).toContainText('standing in for a satellite source');
    await expect(panel.locator('a')).toHaveText(['https://lcards.unimatrix01.ca']);
    await panel.locator('button').click();
    await expect(panel).toHaveCount(0);

    // max: the last line counts the rest; false hides them; credits: false makes them plain text
    const config = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card.config)));
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure({ ...c, source_tags: { max: 1, position: 'top-right', credits: false } }), config);
    await expect.poll(async () => tags(page), { timeout: 10_000 }).toEqual(['+ 2 MORE']);
    await expect(root.locator('div.astro-tags[data-pos="top-right"]')).toHaveCount(1);
    await expect(root.locator('button.astro-tags')).toHaveCount(0);
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure({ ...c, source_tags: false }), config);
    await expect(root.locator('.astro-tags')).toHaveCount(0);
    await expectNoErrors(page);
});

test('source tags in one line: each source once with a mark, sizes of your own, and each layer\'s state on the console', async ({ page }) => {
    await mountCase(page, 'astro-weather', { weather: '1' });
    await expect.poll(async () => (await layers(page))?.layers.clouds.state, { timeout: 25_000 }).toBe('ok');
    const value = (key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('weather_test', k), key);
    const config = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card.config)));
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure({ ...c, source_tags: { mode: 'sources', font_size: 16, credits: { font_size: 20 }, state_key: 'layer' } }), config);
    // two layers of one source: its credit once, however many layers it feeds
    await expect.poll(async () => tags(page), { timeout: 15_000 }).toEqual(['SAMPLE SATELLITE']);
    const root = page.locator('#mount > *');
    const line = root.locator('button.astro-tags');
    await expect(line.locator('svg.more')).toHaveCount(1);
    expect(await line.evaluate((el) => getComputedStyle(el).fontSize)).toBe('16px');
    expect(await line.locator('svg.more').getAttribute('data-trouble')).toBeNull();

    // what each tag says is on the console, by the layer's id
    await expect.poll(() => value('layer.clouds.state'), { timeout: 5000 }).toBe('ok');
    expect(await value('layer.clouds.status')).toMatch(/^RECEIVED \d+ [A-Z]{3} \d\d:\d\d$/);
    expect(await value('layer.rain.status')).toMatch(/^\d+ [A-Z]{3} \d\d:\d\d$/);
    expect(await value('layer.air.state')).toBeUndefined();
    // and how many of the scene's layers show (a console's LAYERS block): clouds and rain, not air
    expect(await value('layer.count')).toBe(2);
    expect(await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.snapshot('weather_test').local)).toEqual(expect.arrayContaining(['layer.clouds.state', 'layer.clouds.status']));

    // a layer that fails to update: the mark says something is up, and so does the layer's key
    await page.evaluate(() => /** @type {any} */ (window).__weather.setLayerFailing('clouds', true));
    await expect.poll(() => value('layer.clouds.state'), { timeout: 5000 }).toBe('failing');
    expect(await value('layer.clouds.status')).toMatch(/ · UPDATE FAILED$/);
    // and it is in the list of what is late
    expect([await value('layer.late.count'), await value('layer.late.1.name'), await value('layer.late.1.state')]).toEqual([1, 'Clouds', 'failing']);
    await expect(line.locator('svg.more[data-trouble]')).toHaveCount(1);
    await page.evaluate(() => /** @type {any} */ (window).__weather.setLayerFailing('clouds', false));
    await expect.poll(() => value('layer.clouds.state'), { timeout: 5000 }).toBe('ok');
    expect([await value('layer.late.count'), (await value('layer.late.1.name')) ?? null]).toEqual([0, null]);

    // a layer comes on: its keys appear; it goes off: they go
    await write(page, { 'air.on': true });
    await expect.poll(() => value('layer.air.state'), { timeout: 15_000 }).toBe('ok');
    await write(page, { 'air.on': false });
    await expect.poll(() => value('layer.air.state'), { timeout: 15_000 }).toBeFalsy();
    expect(await value('layer.air.status')).toBeFalsy();

    // the panel, in the size asked for
    await line.click();
    const panel = root.locator('.astro-credits');
    await expect(panel.locator('.source .layer')).toHaveCount(2);
    expect(await panel.evaluate((el) => getComputedStyle(el).fontSize)).toBe('20px');
    // while it is open the card stands over its neighbours (in a layout another card may lie over the map)
    expect(await root.evaluate((el) => getComputedStyle(el).zIndex)).toBe('8');
    await panel.locator('button').click();
    expect(await root.evaluate((el) => getComputedStyle(el).zIndex)).toBe('auto');

    // plain text has no mark: there is nothing to open
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure({ ...c, source_tags: { mode: 'sources', credits: false } }), config);
    await expect(root.locator('div.astro-tags')).toHaveCount(1);
    await expect(root.locator('.astro-tags svg.more')).toHaveCount(0);
    await expectNoErrors(page);
});

test('without the integration a catalogue layer shows nothing and says NO SERVICE', async ({ page }) => {
    await mountCase(page, 'astro-weather', { width: '800', weather: '1' });
    await page.evaluate(() => { /** @type {any} */ (window).__weather.available = false; });
    await page.evaluate(() => /** @type {any} */ (window).__reconfigure({ .../** @type {any} */ (window).__card.config, id: 'astro_weather_2' }));
    await expect.poll(async () => tags(page), { timeout: 15_000 }).toEqual(['CLOUDS · NO SERVICE', 'RAIN · NO SERVICE']);
    const d = await layers(page);
    expect(d.slots).toEqual([]);
    await expectNoErrors(page);
});

test('a frame decoded from an authenticated reply is the right way up', { tag: '@webkit' }, async ({ page }) => {
    await mountCase(page, 'astro-weather', { width: '800', weather: '1' });
    // north red, south blue, opaque
    await page.evaluate(() => { /** @type {any} */ (window).__weather.paint = (layer) => (layer === 'clouds' ? { north: [255, 0, 0, 255], south: [0, 0, 255, 255] } : [0, 0, 0, 0]); });
    await page.evaluate(() => /** @type {any} */ (window).__reconfigure({
        .../** @type {any} */ (window).__card.config, id: 'astro_weather_up',
        objects: [{ type: 'sphere', id: 'earth', radius: 20, line_width: 0, image: 'builtin:earth_blue_marble', layers: [{ layer: 'clouds', opacity: 1, crossfade: 0 }] }],
    }));
    await expect.poll(async () => (await layers(page))?.layers.clouds.state, { timeout: 20_000 }).toBe('ok');
    await page.waitForTimeout(400);
    const box = await page.locator('#mount > *').boundingBox();
    const png = (await page.screenshot()).toString('base64');
    const [north, south] = await page.evaluate(async ({ png, box }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        g.drawImage(img, 0, 0);
        const scale = img.width / window.innerWidth;
        const at = (dy) => [...g.getImageData(Math.round((box.x + box.width / 2) * scale), Math.round((box.y + box.height / 2 + dy) * scale), 1, 1).data];
        return [at(-50), at(50)];
    }, { png, box });
    expect(north[0]).toBeGreaterThan(200);
    expect(north[2]).toBeLessThan(60);
    expect(south[2]).toBeGreaterThan(200);
    expect(south[0]).toBeLessThan(60);
    await expectNoErrors(page);
});

test('clock.offset with smooth: the date glides to the new offset at an even pace, then the scene rests', async ({ page }) => {
    await ready(page);
    const clock = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.clock());
    const config = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card.config)));
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), { ...config, id: 'astro_weather_glide', clock: { date: 'now', rate: 'live', offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 3000 } } } });
    await expect.poll(async () => (await clock())?.offset, { timeout: 15_000 }).toBe(0);
    const before = await scene(page);
    const t0 = Date.now();
    await write(page, { 'time.offset_h': 10 });
    // the target is there at once; the date is on its way
    await expect.poll(async () => (await clock()).offset, { timeout: 2000 }).toBe(10);
    const ahead = async () => ((await clock()).date - Date.now()) / 3600e3;
    await page.waitForTimeout(Math.max(0, 1200 - (Date.now() - t0)));
    const mid = await ahead();
    expect(mid).toBeGreaterThan(1);
    expect(mid).toBeLessThan(9);
    await expect.poll(ahead, { timeout: 6000 }).toBeGreaterThan(9.99);
    expect(await ahead()).toBeLessThan(10.01);
    // gliding rebuilt nothing
    const after = await scene(page);
    expect([after.builds, after.objectBuilds]).toEqual([before.builds, before.objectBuilds]);
    await expectNoErrors(page);
});

test('a played timeline: the next frame is ready before the date reaches it, and the layer never goes to LOADING', async ({ page }) => {
    await ready(page);
    const clock = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.clock());
    const config = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card.config)));
    // three hours back, then forward to now over six seconds: the forecast has a frame for each hour
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), { ...config, id: 'astro_weather_play', clock: { date: 'now', rate: 'live', offset: { map_range: { key: 'time.offset_h', default: -3, smooth: 6000 } } } });
    await write(page, { 'air.on': true, 'time.offset_h': -3 });
    await expect.poll(async () => (await clock())?.offset, { timeout: 15_000 }).toBe(-3);
    await expect.poll(async () => (await layers(page))?.layers?.air?.state, { timeout: 15_000 }).toBe('ok');
    await page.waitForTimeout(6500);
    const first = (await layers(page)).layers.air.shown;
    const before = await scene(page);
    await write(page, { 'time.offset_h': 0 });
    const seen = { states: new Set(), ahead: 0, shown: new Set() };
    const t0 = Date.now();
    while (Date.now() - t0 < 7500) {
        const air = (await layers(page)).layers.air;
        seen.states.add(air.state);
        seen.shown.add(air.next ?? air.shown);
        // a spare later than the frame on show: made ready ahead
        if (air.spare.some((key) => Date.parse(key) > Date.parse(air.next ?? air.shown))) seen.ahead++;
        await page.waitForTimeout(120);
    }
    expect([...seen.states]).toEqual(['ok']);
    expect(seen.ahead).toBeGreaterThan(0);
    // every hour on the way was shown, and it ends on the newest
    expect(seen.shown.size).toBeGreaterThanOrEqual(4);
    const last = (await layers(page)).layers.air.shown;
    expect(Date.parse(last) - Date.parse(first)).toBe(3 * 3600e3);
    // frames passed stay as spares while the date moved: stepping back needs no load
    expect((await layers(page)).layers.air.spare.length).toBeGreaterThanOrEqual(1);
    const after = await scene(page);
    expect([after.builds, after.objectBuilds]).toEqual([before.builds, before.objectBuilds]);
    await expectNoErrors(page);
});

test('clock.offset follows a key: a timeline moves the scene and its weather layers, and NOW belongs to the key', async ({ page }) => {
    await ready(page);
    const clock = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.clock());
    const config = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card.config)));
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), { ...config, clock: { date: 'now', rate: 'live', offset: { map_range: { key: 'time.offset_h', default: 0 } } } });
    await write(page, { 'air.on': true });
    await expect.poll(async () => (await layers(page))?.layers?.air?.state, { timeout: 15_000 }).toBe('ok');
    expect((await clock()).offset).toBe(0);
    const now = (await layers(page)).layers.air.shown;
    const before = await scene(page);

    // five hours ahead on the timeline: the scene date moves, and the forecast layer goes to that hour
    await write(page, { 'time.offset_h': 5 });
    await expect.poll(async () => (await clock()).offset, { timeout: 5000 }).toBe(5);
    expect(Math.abs((await clock()).date - (Date.now() + 5 * 3600e3))).toBeLessThan(5000);
    await expect.poll(async () => (await layers(page)).layers.air.shown, { timeout: 15_000 }).not.toBe(now);
    expect(Date.parse((await layers(page)).layers.air.shown) - Date.parse(now)).toBe(5 * 3600e3);
    // a set-clock NOW leaves a followed offset alone: the key owns it
    await page.evaluate(() => /** @type {any} */ (window).__card.setClock({ date: 'now', rate: 'live', offset: 0 }));
    expect((await clock()).offset).toBe(5);
    // the console's NOW writes 0 to the key
    await write(page, { 'time.offset_h': 0 });
    await expect.poll(async () => (await clock()).offset, { timeout: 5000 }).toBe(0);
    await expect.poll(async () => (await layers(page)).layers.air.shown, { timeout: 15_000 }).toBe(now);
    // moving the timeline rebuilt nothing
    const after = await scene(page);
    expect([after.builds, after.objectBuilds]).toEqual([before.builds, before.objectBuilds]);

    // a plain offset: set-clock sets it, and date: now puts it back to 0 unless the call gives one
    await page.evaluate((c) => /** @type {any} */ (window).__reconfigure(c), { ...config, id: 'astro_weather_plain', clock: { date: 'now', rate: 'live', offset: -24 } });
    await expect.poll(async () => (await clock())?.offset, { timeout: 15_000 }).toBe(-24);
    await page.evaluate(() => /** @type {any} */ (window).__card.setClock({ offset: 12 }));
    expect((await clock()).offset).toBe(12);
    await page.evaluate(() => /** @type {any} */ (window).__card.setClock({ date: 'now' }));
    expect((await clock()).offset).toBe(0);
    await page.evaluate(() => /** @type {any} */ (window).__card.setClock({ date: 'now', offset: 6 }));
    expect((await clock()).offset).toBe(6);
    await expectNoErrors(page);
});

test('a layer on a map has its tag; an object that is faded out has none', async ({ page }) => {
    await ready(page);
    // the console's shape: the globe and a map carry the same layer, and one of them shows
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const config = JSON.parse(JSON.stringify(w.__card._rawConfig));
        config.objects[0].opacity = { map_range: { key: 'globe.alpha', default: 1 } };
        config.objects.push({ type: 'map', id: 'region', latlon: [43.65, -79.38], span: 3000, size: 60, names: false, opacity: { map_range: { key: 'map.alpha', default: 1 } }, layers: [{ layer: 'clouds' }] });
        w.__reconfigure(config);
    });
    const cloudTags = async () => (await tags(page)).filter((t) => / · CLOUDS · /.test(t)).length;
    const mapLayers = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene?.debug().world?.objects.get('region')?.layers?.debug() ?? null);
    await expect.poll(async () => (await mapLayers())?.layers.clouds.state, { timeout: 20_000 }).toBe('ok');
    // both show: the layer is named once for each
    await expect.poll(cloudTags, { timeout: 10_000 }).toBe(2);
    await write(page, { 'globe.alpha': 0 });
    await expect.poll(cloudTags, { timeout: 10_000 }).toBe(1);
    await write(page, { 'globe.alpha': 1, 'map.alpha': 0 });
    await expect.poll(cloudTags, { timeout: 10_000 }).toBe(1);
    await write(page, { 'map.alpha': 1 });
    await expect.poll(cloudTags, { timeout: 10_000 }).toBe(2);
    await expectNoErrors(page);
});
