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
    await expect.poll(() => labels(page), { timeout: 10_000 }).toEqual(['BLIZZARD WATCH', 'SNOW SQUALL WARNING', 'WIND WARNING']);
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
    const name = page.locator('#mount > *').getByText('SNOW SQUALL WARNING', { exact: true });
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
    // its end in hours from now, as a number a timeline's band can stand on (and its start, when the feed gives one)
    const untilH = await value('alert.until_h');
    expect(typeof untilH).toBe('number');
    expect(Math.abs(untilH - (Date.parse(await value('alert.until_time')) - Date.now()) / 3600000)).toBeLessThan(0.2);
    const fromH = await value('alert.from_h');
    expect(fromH === undefined || typeof fromH === 'number').toBe(true);
    expect((await info(page, 'alerts')).selected).toBe('tor.SSV');
    // another area, then a tap on open map: nothing is selected and the keys are cleared
    const other = await page.locator('#mount > *').getByText('BLIZZARD WATCH', { exact: true }).boundingBox();
    await page.mouse.click(other.x + other.width / 2, other.y + other.height / 2);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('wis.BZW');
    const canvas = await page.locator('#mount > *').boundingBox();
    await page.mouse.click(canvas.x + canvas.width - 20, canvas.y + canvas.height - 20);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBeUndefined();
    expect(await value('alert.text')).toBeUndefined();
    expect((await info(page, 'alerts')).selected).toBeNull();
    await expectNoErrors(page);
});

test('another card steps through the areas: <select_key>.index selects by place in the list, round both ends', async ({ page }) => {
    await mountCase(page, 'astro-areas', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    const value = (key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('areas_test', k), key);
    const write = (index) => page.evaluate((n) => /** @type {any} */ (window).lcards.core.consoleStateService.set('areas_test', { 'alert.index': n }), index);
    // the index is this display's own from the start, so a button's first step is not saved
    await expect.poll(async () => (await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.snapshot('areas_test'))).local, { timeout: 10_000 }).toContain('alert.index');
    // 1: the most severe; its details are written as a tap's are, and the area is marked
    await write(1);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('ont.WDW');
    expect(await value('alert.title')).toBe('wind warning');
    expect(await value('alert.severity')).toBe(2);
    expect(await value('alert.text')).toBeTruthy();
    expect((await info(page, 'alerts')).selected).toBe('ont.WDW');
    // (the selected area's middle is a point of the card, and the key names it)
    expect(await value('alert.point')).toBe('alerts.selected');
    // the next ones: of equally severe areas the one over the place the object watches (Toronto), then the other
    await write(2);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('tor.SSV');
    expect(await value('alert.title')).toBe('snow squall warning');
    expect(await value('alert.severity')).toBe(1);
    await write(3);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).not.toBe('ont.WDW');
    expect(await value('alert.id')).not.toBe('tor.SSV');
    // past the end: round to the first, and the key says where it settled
    await write(4);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('ont.WDW');
    expect(await value('alert.index')).toBe(1);
    // back from the first (0): the last
    await write(0);
    await expect.poll(() => value('alert.index'), { timeout: 10_000 }).toBe(3);
    expect((await info(page, 'alerts')).selected).toBe(await value('alert.id'));
    // place: the most severe one over the place it watches (Toronto), not the first of the list
    await write('place');
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('tor.SSV');
    expect(await value('alert.index')).toBe(2);
    await write(1);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('ont.WDW');
    // a tap writes the tapped area's place, so a step goes on from it
    const name = page.locator('#mount > *').getByText('SNOW SQUALL WARNING', { exact: true });
    const box = await name.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => value('alert.id'), { timeout: 10_000 }).toBe('tor.SSV');
    expect(await value('alert.index')).toBe(2);
    // nothing of it waits to be saved
    expect((await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.snapshot('areas_test'))).pending).toEqual({});
    await expectNoErrors(page);
});

test('two areas objects on one select_key: a tap is one write, and an object that does not show takes none', async ({ page }) => {
    await mountCase(page, 'astro-areas', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    // the map's areas first, then the globe's: both write under `alert` (one names the console the card already has)
    const mount = (map, globe) => page.evaluate(([map, globe]) => {
        const w = /** @type {any} */ (window);
        const config = JSON.parse(JSON.stringify(w.__card.config));
        const by = (id) => config.objects.find((o) => o.id === id);
        w.__reconfigure({ ...config, objects: [by('earth'), by('region'), { ...by('alerts'), ...map }, { ...by('globe_alerts'), select_key: 'alert', console: 'areas_test', ...globe }] });
        const consoles = w.lcards.core.consoleStateService;
        w.__set ??= consoles.set.bind(consoles);
        w.__writes = [];
        consoles.set = (id, values, options) => { if ('alert.id' in values) w.__writes.push(values['alert.id']); return w.__set(id, values, options); };
    }, [map, globe]);
    const writes = () => page.evaluate(() => /** @type {any} */ (window).__writes);
    const tapSquall = async () => {
        const box = await page.locator('#mount > *').getByText('SNOW SQUALL WARNING', { exact: true }).boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    };
    await mount({}, {});
    await expect.poll(async () => (await info(page, 'globe_alerts'))?.shown?.length, { timeout: 15_000 }).toBe(4);
    await expect.poll(() => labels(page), { timeout: 10_000 }).toHaveLength(3);
    const at = await page.locator('#mount > *').getByText('SNOW SQUALL WARNING', { exact: true }).boundingBox();
    await tapSquall();
    await expect.poll(writes, { timeout: 5000 }).toEqual(['tor.SSV']);
    // the same alert is marked wherever it is drawn
    expect((await info(page, 'alerts')).selected).toBe('tor.SSV');
    expect((await info(page, 'globe_alerts')).selected).toBe('tor.SSV');

    // the map's areas are faded out: a tap where one was selects nothing there, it is a tap on open map
    await mount({ opacity: 0 }, {});
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 15_000 }).toBe(3);
    await page.waitForTimeout(700);
    await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
    await expect.poll(writes, { timeout: 5000 }).toEqual([null]);
    // neither shows: nothing is written at all
    await mount({ opacity: 0 }, { opacity: 0 });
    await page.waitForTimeout(700);
    await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
    await page.waitForTimeout(700);
    expect(await writes()).toEqual([]);
    await expectNoErrors(page);
});

const frames = (page) => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().frames);
const tags = (page) => page.evaluate(() => [...(/** @type {any} */ (document.querySelector('#mount > *'))).renderRoot.querySelectorAll('.astro-tags span')].map((el) => el.textContent.trim()));
const BOX = [[[[-84, 44], [-83, 44], [-83, 45], [-84, 45], [-84, 44]]]];

test('a still scene: an alert starts and ends on time, and nothing is drawn in between', async ({ page }) => {
    await mountCase(page, 'astro-areas', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    await page.evaluate((shape) => {
        const t = (s) => new Date(Date.now() + s * 1000).toISOString();
        /** @type {any} */ (window).__weather.setAreas('alerts_canada', [{ id: 'soon', kind: 'warning', severity: 1, from: t(5), until: t(9), shape }]);
    }, BOX);
    const start = Date.now();
    await expect.poll(async () => (await info(page, 'alerts')).shown, { timeout: 3000 }).toEqual([]);
    // (the names of the three fade out first)
    await page.waitForTimeout(1500);
    const still = await frames(page);
    await page.waitForTimeout(1500);
    expect(await frames(page)).toBe(still);
    await expect.poll(async () => (await info(page, 'alerts')).shown, { timeout: 6000 }).toEqual(['soon']);
    expect(Date.now() - start).toBeGreaterThan(4500);
    await expect.poll(async () => (await info(page, 'alerts')).shown, { timeout: 8000 }).toEqual([]);
    expect(Date.now() - start).toBeLessThan(12_000);
    // with nothing left to come it draws no more
    await page.waitForTimeout(1000);
    const after = await frames(page);
    await page.waitForTimeout(1500);
    expect(await frames(page)).toBe(after);
    await expectNoErrors(page);
});

test('the feed has a source tag: who, when it was received, and that it fails or is out of date', async ({ page }) => {
    await mountCase(page, 'astro-areas', { weather: '1' });
    await expect.poll(async () => (await info(page, 'alerts'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    // two objects draw the feed: one tag
    // (and the map they stand on credits OpenStreetMap first)
    await expect.poll(() => tags(page), { timeout: 5000 }).toEqual(['© OPENSTREETMAP CONTRIBUTORS · MAP', expect.stringMatching(/^SAMPLE ALERTS · WEATHER ALERTS, CANADA · RECEIVED \d+ [A-Z]{3} \d\d:\d\d$/)]);
    const feed = (state) => page.evaluate((s) => /** @type {any} */ (window).__weather.setAreaFeed('alerts_canada', s), state);
    // the last areas stay up, and the tag says they are no longer updated
    await feed({ error: 'status 500' });
    await expect.poll(async () => (await tags(page))[1], { timeout: 5000 }).toMatch(/ · RECEIVED .* · UPDATE FAILED$/);
    expect((await info(page, 'alerts')).shown).toHaveLength(3);
    await feed(null);
    await expect.poll(async () => (await tags(page))[1], { timeout: 5000 }).toMatch(/ · RECEIVED [^·]*$/);
    // it goes out of date by itself, on a scene that stands still (two and a half checks of 10 minutes)
    const received = await page.evaluate(() => new Date(Date.now() - 1500e3 + 2500).toISOString());
    await feed({ fetched: received });
    await expect.poll(async () => (await tags(page))[1], { timeout: 1500 }).toMatch(/ · RECEIVED [^·]*$/);
    await expect.poll(async () => (await tags(page))[1], { timeout: 6000 }).toMatch(/ · STALE$/);
    await feed({ status: 'disabled' });
    await expect.poll(async () => (await tags(page))[1], { timeout: 5000 }).toMatch(/ · NOT ENABLED$/);
    await feed(null);
    // the credits panel names the source
    const root = page.locator('#mount > *');
    await root.locator('button.astro-tags').click();
    await expect(root.locator('.astro-credits')).toContainText('Made-up alerts, standing in for a weather service.');
    await expectNoErrors(page);
});

test('an areas object reports to the console: how many are in force, and the ones over the place a key names', async ({ page }) => {
    await mountCase(page, 'astro-areas', { weather: '1' });
    const value = (key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('areas_test', k), key);
    // every area of the feed that is in force and of a kind the object shows
    await expect.poll(() => value('alert.count'), { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
    // Toronto (the place until the key has a value): the snow squall warning covers it
    await expect.poll(() => value('alert.place.count'), { timeout: 10_000 }).toBe(1);
    expect(await value('alert.place.title')).toBe('snow squall warning');
    expect(await value('alert.place.severity')).toBe(1);
    // these belong to this display, as a tapped area does
    const local = (await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.snapshot('areas_test'))).local;
    expect(local).toEqual(expect.arrayContaining(['alert.count', 'alert.place.count', 'alert.place.title']));
    // another place is selected: the report follows it (Thunder Bay is under the wind warning, Montreal under none)
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('areas_test', { 'place.point': 'thunder_bay' }));
    await expect.poll(() => value('alert.place.title'), { timeout: 10_000 }).toBe('wind warning');
    expect(await value('alert.place.severity')).toBe(2);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('areas_test', { 'place.point': 'montreal' }));
    await expect.poll(() => value('alert.place.count'), { timeout: 10_000 }).toBe(0);
    expect(await value('alert.place.title')).toBeUndefined();
    expect(await value('alert.place.severity')).toBeUndefined();
    // each named place has its own count and severity, whichever place is selected (Montreal is, with none)
    expect([await value('alert.places.toronto.count'), await value('alert.places.toronto.severity')]).toEqual([1, 1]);
    expect([await value('alert.places.thunder_bay.count'), await value('alert.places.thunder_bay.severity')]).toEqual([1, 2]);
    expect([await value('alert.places.montreal.count'), await value('alert.places.montreal.severity')]).toEqual([0, undefined]);
    await expectNoErrors(page);
});

test('an alert with no outline is a dashed ring round its place, over that place, and in the list as any other', async ({ page }) => {
    await mountCase(page, 'astro-areas-feeds', { weather: '1' });
    await expect.poll(async () => (await info(page, 'canada'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    const value = (key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('feeds_test', k), key);
    await page.evaluate(() => {
        const t = (h) => new Date(Date.now() + h * 3600000).toISOString();
        const at = (id, severity, title, where) => ({ id, severity, short: title, title, area: 'Home', at: where, from: t(-1), until: t(2), shape: [] });
        /** @type {any} */ (window).__weather.setAreas('user_mine', [at('a', 3, 'flood', [-79.4, 43.7]), at('b', 1, 'frost', [-79.4, 43.7]), at('far', 2, 'wind', [-88, 47])]);
    });
    await expect.poll(() => value('alert.count'), { timeout: 10_000 }).toBe(6);
    // the place it speaks for has it; one far away does not count there
    expect([await value('alert.place.count'), await value('alert.place.title')]).toEqual([3, 'flood']);
    expect(await value('alert.list.1.where')).toMatch(/^Home \u00b7 no outline \u00b7 until /);
    // one ring for a place, in the colour of the most severe; another for the other place
    const ring = page.locator('#mount > *').locator('svg:has(circle[stroke-dasharray])');
    await expect(ring).toHaveCount(2);
    const box = await ring.first().boundingBox();
    expect(Math.round(box.width)).toBe(72);
    // selecting it takes the camera's point to the place
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('feeds_test', { 'alert.index': 1 }));
    await expect.poll(() => value('alert.point'), { timeout: 10_000 }).toBe('mine.selected');
    await expect.poll(() => ring.first().evaluate((el) => Number(getComputedStyle(/** @type {any} */ (el.closest('.astro-label'))).opacity)), { timeout: 5_000 }).toBe(1);
    await page.screenshot({ path: 'test-results/astro-areas-ring.png' });
    // the feed has nothing more: the rings go
    await page.evaluate(() => /** @type {any} */ (window).__weather.setAreas('user_mine', []));
    await expect(ring).toHaveCount(0);
    await expectNoErrors(page);
});

test('list: in_view lists what is on the map, and stands still while an alert is read', async ({ page }) => {
    await mountCase(page, 'astro-areas-feeds', { weather: '1' });
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const config = JSON.parse(JSON.stringify(w.__card._rawConfig));
        config.objects[1].list = 'in_view';
        w.__reconfigure(config);
    });
    const value = (key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('feeds_test', k), key);
    const lists = async () => [await value('alert.count'), await value('alert.list.total'), await value('alert.list.count')];
    const fly = (distance) => page.evaluate((distance) => { const s = /** @type {any} */ (document.querySelector('#mount > *'))._scene, p = s.debug().world.places.get('toronto'); s.flyTo({ target: [p.x, p.y, p.z], yaw: 0, tilt: 90, distance }, { duration: 200 }); }, distance);
    await expect.poll(lists, { timeout: 30_000 }).toEqual([3, 3, 3]);
    // close over Toronto: one alert is on the map, all three are in force
    await fly(6);
    await expect.poll(lists, { timeout: 15_000 }).toEqual([3, 1, 1]);
    expect(await value('alert.list.1.title')).toBe('snow squall warning');
    expect(await value('alert.list.2.title') ?? null).toBe(null);
    // it is read: the list stays as it is wherever the camera goes, and a step stays in it
    const step = (n) => page.evaluate((i) => /** @type {any} */ (window).lcards.core.consoleStateService.set('feeds_test', { 'alert.index': i }), n);
    await step(1);
    await expect.poll(() => value('alert.title'), { timeout: 10_000 }).toBe('snow squall warning');
    await fly(90);
    await page.waitForTimeout(1500);
    expect(await lists()).toEqual([3, 1, 1]);
    await step(2);
    await expect.poll(() => value('alert.index'), { timeout: 10_000 }).toBe(1);
    // put away: the list is of the map again
    await step(null);
    await expect.poll(lists, { timeout: 10_000 }).toEqual([3, 3, 3]);
    await expectNoErrors(page);
});

test('a map centred on the alert being read goes to it, to the next one, and back to the place', async ({ page }) => {
    await mountCase(page, 'astro-areas-centre', { weather: '1' });
    await expect.poll(async () => (await info(page, 'canada'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    const centre = async () => (await info(page, 'near')).centre.map((n) => Math.round(n * 10) / 10);
    const builds = () => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().objectBuilds);
    const point = () => page.evaluate(() => { const at = /** @type {any} */ (document.querySelector('#mount > *'))._scene.debug().world.places.configs.get('canada.selected')?.latlon; return at ? at.map((/** @type {number} */ n) => Math.round(n * 10) / 10) : null; });
    const step = (n) => page.evaluate((i) => /** @type {any} */ (window).lcards.core.consoleStateService.set('centre_test', { 'alert.index': i }), n);
    await expect.poll(centre, { timeout: 15_000 }).toEqual([43.7, -79.4]);
    /** @type {any[]} */
    const seen = [];
    for (const n of [2, 3]) {
        await step(n);
        await expect.poll(async () => { const p = await point(); return p !== null && String(p) !== String(seen.at(-1)) && String(await centre()) === String(p); }, { timeout: 10_000 }).toBe(true);
        seen.push(await point());
        // the alert stays the selected one on the map that was built again
        await expect.poll(async () => (await info(page, 'near_alerts')).selected).toBe((await info(page, 'canada')).selected);
    }
    expect(seen[0]).not.toEqual([43.7, -79.4]);
    // it is built once for each alert, not over and over
    const built = await builds();
    await page.waitForTimeout(1500);
    expect(await builds()).toBe(built);
    await step(null);
    await expect.poll(centre, { timeout: 10_000 }).toEqual([43.7, -79.4]);
    await expectNoErrors(page);
});

test('two feeds with one select_key are one list: one count, one selection, a count for each feed', async ({ page }) => {
    await mountCase(page, 'astro-areas-feeds', { weather: '1' });
    await expect.poll(async () => (await info(page, 'canada'))?.shown?.length, { timeout: 30_000 }).toBe(3);
    const value = (key) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('feeds_test', k), key);
    // a feed the integration does not have adds nothing, and its key says so
    await expect.poll(() => value('alert.count'), { timeout: 10_000 }).toBe(3);
    expect(await value('alert.feeds.alerts_canada.enabled')).toBe(true);
    expect(await value('alert.feeds.user_mine.enabled')).toBe(false);
    // it is switched on: a red one over Toronto with an id Canada's feed has too, still to come, and a yellow one far away
    await page.evaluate(() => {
        const box = (w, s, e, n) => [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]];
        const t = (h) => new Date(Date.now() + h * 3600000).toISOString();
        /** @type {any} */ (window).__weather.setAreas('user_mine', [
            { id: 'tor.SSV', kind: 'warning', severity: 3, short: 'tornado', title: 'tornado warning', area: 'Toronto', from: t(-1), until: t(2), shape: box(-81, 43, -79, 44.5) },
            { id: 'soon', kind: 'warning', severity: 2, short: 'flood', title: 'flood warning', area: 'Toronto', from: t(5), until: t(9), shape: box(-81, 43, -79, 44.5) }
        ]);
    });
    await expect.poll(() => value('alert.count'), { timeout: 10_000 }).toBe(4);
    expect([await value('alert.feeds.alerts_canada.count'), await value('alert.feeds.user_mine.count'), await value('alert.feeds.user_mine.enabled')]).toEqual([3, 1, true]);
    // the most severe first, whichever feed it is of, over the place or not
    expect([await value('alert.list.1.title'), await value('alert.list.2.title'), await value('alert.list.3.title')]).toEqual(['tornado', 'wind warning', 'snow squall warning']);
    expect([await value('alert.place.count'), await value('alert.place.title')]).toEqual([2, 'tornado']);
    // every alert over the place with its hours, the one still to come too
    expect([await value('alert.place.list.1.title'), await value('alert.place.list.2.title'), await value('alert.place.list.3.title')]).toEqual(['tornado', 'flood', 'snow squall warning']);
    expect(await value('alert.place.list.2.from_h')).toBeCloseTo(5, 0);
    // by feed: a feed's alerts stand together, the first of each marked; and back
    const order = (by) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('feeds_test', { 'alert.order': v }), by);
    const sources = async () => Promise.all([1, 2, 3, 4].map((n) => value(`alert.list.${n}.first`)));
    expect(await sources()).toEqual([false, false, false, false]);
    await order('feed');
    await expect.poll(sources, { timeout: 10_000 }).toEqual([true, true, false, false]);
    await order('severity');
    await expect.poll(sources, { timeout: 10_000 }).toEqual([false, false, false, false]);
    // one feed's list: its areas alone, the count of all as it was; a step stays in it
    const only = (feed) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('feeds_test', { 'alert.feed': v }), feed);
    await only('alerts_canada');
    await expect.poll(() => value('alert.list.total'), { timeout: 10_000 }).toBe(3);
    expect([await value('alert.count'), await value('alert.list.1.title'), await value('alert.list.4.title') ?? null]).toEqual([4, 'wind warning', null]);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('feeds_test', { 'alert.index': 4 }));
    await expect.poll(() => value('alert.title'), { timeout: 10_000 }).toBe('wind warning');
    // a tap on another feed's area lets go of the feed, and finds its place in the list of all
    const mine = await page.locator('#mount > *').getByText('TORNADO', { exact: true }).boundingBox();
    await page.mouse.click(mine.x + mine.width / 2, mine.y + mine.height / 2);
    await expect.poll(() => value('alert.title'), { timeout: 10_000 }).toBe('tornado warning');
    expect([await value('alert.feed') ?? null, await value('alert.index')]).toEqual([null, 1]);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('feeds_test', { 'alert.index': null }));
    // a feed that no object draws: the list is of every feed
    await only('nobody');
    await expect.poll(() => value('alert.list.total'), { timeout: 10_000 }).toBe(4);
    await only(null);
    await page.waitForTimeout(500);
    // a step selects across the feeds: one is marked, the other only steps back
    const step = (n) => page.evaluate((i) => /** @type {any} */ (window).lcards.core.consoleStateService.set('feeds_test', { 'alert.index': i }), n);
    await step(1);
    await expect.poll(() => value('alert.title'), { timeout: 10_000 }).toBe('tornado warning');
    expect(await value('alert.point')).toBe('mine.selected');
    await expect.poll(async () => [(await info(page, 'mine')).selected, (await info(page, 'canada')).selected]).toEqual(['tor.SSV', null]);
    await step(2);
    await expect.poll(() => value('alert.title'), { timeout: 10_000 }).toBe('wind warning');
    expect(await value('alert.point')).toBe('canada.selected');
    await expect.poll(async () => [(await info(page, 'mine')).selected, (await info(page, 'canada')).selected]).toEqual([null, 'ont.WDW']);
    // a tap takes the most severe under it, a second one the next, across the feeds
    await step(null);
    // (put away: the next tap on the same spot starts with the most severe again; the label is drawn anew for a moment)
    await expect.poll(() => value('alert.title').then((t) => t ?? null)).toBe(null);
    await page.waitForTimeout(500);
    const name = await page.locator('#mount > *').getByText('TORNADO', { exact: true }).boundingBox();
    const at = { x: name.x + name.width / 2, y: name.y + name.height / 2 };
    await page.mouse.click(at.x, at.y);
    await expect.poll(() => value('alert.title'), { timeout: 10_000 }).toBe('tornado warning');
    expect(await value('alert.source')).toBeTruthy();
    // (two taps, not a double tap)
    await page.waitForTimeout(500);
    await page.mouse.click(at.x, at.y);
    await expect.poll(() => value('alert.title'), { timeout: 10_000 }).toBe('snow squall warning');
    expect(await value('alert.index')).toBe(3);
    await expectNoErrors(page);
});
