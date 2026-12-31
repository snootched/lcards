/**
 * The weather console's places (src/core/layout-starters/console-weather.js): a reticle
 * for each place, a tap selects one (set-state with `values`: three keys in one write),
 * the selected one stands out, and the place deck's cards follow it (`entity_key`,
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
const built = starter.build({ console_id: 'wx', places: PLACES, layers: '', longitude: -90, latitude: 40, readings: 'temperature' });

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
/** A point once it stands still on the screen (the console lays itself out over its first frames) */
const steady = async (page, id) => {
    let last = await point(page, id);
    for (let i = 0; i < 40; i++) {
        await page.waitForTimeout(250);
        const now = await point(page, id);
        if (last && now && now.visible && Math.hypot(now.x - last.x, now.y - last.y) < 0.5) return now;
        last = now;
    }
    return last;
};
const keys = (page) => page.evaluate(() => { const s = /** @type {any} */ (window).lcards.core.consoleStateService; return [s.get('wx', 'place'), s.get('wx', 'place.weather'), s.get('wx', 'place.name')]; });
const panel = async (page) => (await deep(page, 'lcards-button', (c) => (c.config?.id ?? '') + '=' + [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join('|')))
    .filter((t) => /^wx_(showing|place_status|temperature)=/.test(t));
/**
 * The entities of the cards that follow the place (`entity_key`). `shown`: only of those on show. One in a
 * closed drawer or a view of the deck that is not up takes a new place when it shows, not at once (2026-12-31)
 */
const readoutEntities = (page, shown = false) => deep(page, 'lcards-button', (c) => (c.config?.entity_key ? [c._entity?.entity_id ?? null, c.checkVisibility()] : undefined))
    .then((all) => [...new Set(all.filter((e) => e !== undefined && (!shown || e[1])).map((e) => e[0]))]);
const write = (page, values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', v), values);
/** Click a button once it stands still (the drawers slide open) */
const press = async (page, id) => {
    const where = async () => (await deep(page, 'lcards-button', (c) => { const r = c.getBoundingClientRect(); return { id: c.config?.id, x: r.x + r.width / 2, y: r.y + r.height / 2, shown: r.width > 0 && r.height > 0 }; })).find((b) => b.id === id);
    let box = await where();
    for (let i = 0; i < 40; i++) {
        await page.waitForTimeout(150);
        const now = await where();
        const still = now?.shown && box && Math.hypot(now.x - box.x, now.y - box.y) < 0.5;
        box = now;
        if (still) break;
    }
    await page.mouse.click(box.x, box.y);
};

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
    const first = await steady(page, 'wx_place_home');
    await page.mouse.click(first.x, first.y);
    await expect.poll(() => keys(page)).toEqual(['home', 'weather.home', 'HOME']);
    await expect.poll(() => readoutEntities(page)).toEqual(['weather.home']);
    // (the title row names the selected place)
    await expect.poll(async () => (await panel(page)).find((t) => t.startsWith('wx_showing=')) ?? '').toContain('HOME');

    // (the globe turns to each place that is selected: a place is tapped where it stands then)
    // (one that left the frame is tapped on its pointer at the frame's edge)
    const tap = async (id) => {
        const p = await steady(page, id);
        if (p?.visible) { await page.mouse.click(p.x, p.y); return; }
        const box = (await deep(page, `.astro-pointer[data-pointer="${id}"]`, (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, shown: Number(el.style.opacity) > 0.5 }; }))[0];
        expect(box?.shown, `${id} is outside the frame: its pointer shows`).toBe(true);
        await page.mouse.click(box.x, box.y);
    };
    await tap('wx_place_coast');
    await expect.poll(() => keys(page)).toEqual(['coast', 'weather.coast', 'COAST']);
    // (the place deck is shut: its readouts take the place when it opens, below)
    await expect.poll(async () => (await panel(page)).find((t) => t.startsWith('wx_showing=')) ?? '').toContain('COAST');
    // the tap was taken: the place's mark (or its pointer at the frame's edge) flashed
    expect((await deep(page, 'lcards-astrometrics-card', (c) => [...c._scene.debug().labelLayer._flashed.keys()]))[0]).toContain('wx_place_coast');
    // the selected place's card says its name, so no reticle has one beside it; with PLACE CARDS off the selected one has
    // its name on a plate, the others are their marks alone, all at full strength; with PLACE NAMES on every one has it
    const names = async () => Object.fromEntries((await deep(page, '.astro-label', (el) => { const f = el.querySelector('.f'); return f ? [el.dataset.id, f.textContent] : null; })).filter((/** @type {any} */ n) => /^wx_place_/.test(n?.[0])));
    // (the harness declares no keys: a card shows once the place drawer is known to be shut)
    await write(page, { 'drawer.place': false });
    await expect.poll(names, { timeout: 10_000 }).toEqual({ wx_place_home: '', wx_place_coast: '', wx_place_camp: '' });
    await write(page, { 'cards.on': false });
    await expect.poll(names, { timeout: 10_000 }).toEqual({ wx_place_home: '', wx_place_coast: 'COAST', wx_place_camp: '' });
    await write(page, { 'cards.on': true, 'names.on': true });
    await expect.poll(names, { timeout: 10_000 }).toEqual({ wx_place_home: 'HOME', wx_place_coast: 'COAST', wx_place_camp: 'CAMP' });
    const plates = Object.fromEntries((await deep(page, '.astro-label', (el) => { const f = el.querySelector('.f'); return f ? [el.dataset.id, getComputedStyle(f).backgroundColor] : null; })).filter(Boolean));
    expect(plates.wx_place_coast).not.toBe(plates.wx_place_home);
    await write(page, { 'names.on': false });
    await expect.poll(async () => [(await point(page, 'wx_place_coast')).opacity > 0.9, (await point(page, 'wx_place_home')).opacity > 0.9, (await point(page, 'wx_place_camp')).opacity > 0.9]).toEqual([true, true, true]);
    // the place deck opens from the rail, on the charts: from here a place is picked on its strip
    await press(page, 'wx_drawer_place');
    await write(page, { 'deck.view': 'charts' });
    const pick = (/** @type {string} */ id) => press(page, `wx_strip_${id}`);
    await expect.poll(async () => (await panel(page)).join(' / ')).toContain('29');
    // (the readouts that show now are on the place selected while the deck was shut)
    expect(await readoutEntities(page, true)).toEqual(['weather.coast']);
    // the status line is empty: this place has weather, and the timeline is at now
    expect((await panel(page)).find((t) => t.startsWith('wx_place_status='))).toBe('wx_place_status=');

    // a place with no weather entity: selectable, the readouts let go, and the panel says so
    await pick('camp');
    await expect.poll(() => keys(page)).toEqual(['camp', 'none', 'CAMP']);
    await expect.poll(() => readoutEntities(page, true)).toEqual([null]);
    await expect.poll(async () => (await panel(page)).find((t) => t.startsWith('wx_place_status='))).toBe('wx_place_status=NO WEATHER ENTITY FOR THIS PLACE');
    expect((await panel(page)).join(' / ')).not.toContain('29');

    // away from now on the timeline the readouts show the forecast for that hour (the harness's
    // sample forecast adds one degree an hour to the entity's 29), and the status line says so
    await pick('coast');
    const status = async () => (await panel(page)).find((t) => t.startsWith('wx_place_status='));
    const temperature = async () => (await panel(page)).find((t) => t.startsWith('wx_temperature='));
    await expect.poll(temperature).toContain('29');
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 5 }));
    await expect.poll(status).toBe('wx_place_status=FORECAST');
    await expect.poll(temperature).toContain('34');
    expect(await readoutEntities(page, true)).toEqual(['weather.coast']);
    // past the hourly forecast's reach: the day's entry (the sample's daily temperatures start at 129)
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 72 }));
    await expect.poll(temperature).toMatch(/13[0-3]/);
    expect(await status()).toBe('wx_place_status=FORECAST');
    // the past, and further than any forecast reaches: none, and a reading says so in words
    for (const offset of [-6, 400]) {
        await page.evaluate((o) => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': o }), offset);
        await expect.poll(status).toBe('wx_place_status=NO FORECAST FOR THIS TIME');
        await expect.poll(temperature).toMatch(offset < 0 ? /^wx_temperature=TEMPERATURE\|NOT RECORDED$/ : /^wx_temperature=TEMPERATURE(\|\D+)?$/);
    }
    // back at now: the weather as it is, and nothing in the status line
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 0 }));
    await expect.poll(status).toBe('wx_place_status=');
    await expect.poll(temperature).toContain('29');

    // the forecast chart plots the selected place, and follows the selection in its slot
    // (the chart has what was recorded and the forecast: the forecast's series is the one read here)
    const chart = () => deep(page, 'lcards-chart', (c) => { const i = (c._series ?? []).findIndex((x) => x.kind === 'forecast'); return { entity: c._series?.[i]?.entity ?? null, kind: c._series?.[i]?.kind ?? null, points: c._seriesPoints?.[i]?.length ?? 0, first: c._seriesPoints?.[i]?.[0]?.v ?? null }; }).then((all) => all[0]);
    await expect.poll(chart, { timeout: 15_000 }).toMatchObject({ entity: 'weather.coast', kind: 'forecast', first: 29 });
    // (the hours of the chart's window)
    expect((await chart()).points).toBeGreaterThan(20);
    await pick('home');
    await expect.poll(chart, { timeout: 15_000 }).toMatchObject({ entity: 'weather.home', first: 21 });
    // a place with no weather entity: no series
    await pick('camp');
    await expect.poll(async () => (await chart())?.entity ?? null).toBe(null);
    await expectNoErrors(page);
});

test('zoom levels: REGION and LOCAL put a map of the selected place where the globe was, ORBIT brings it back', async ({ page }) => {
    test.setTimeout(120_000);
    const zoomed = starter.build({ console_id: 'wz', places: PLACES, layers: '', longitude: -90, latitude: 40, zoom: 'local' });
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
    // a tap on a place names the point the maps centre on
    const home = await steady(page, 'wz_place_home');
    await page.mouse.click(home.x, home.y);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('wz', 'place.point'))).toBe('wz_place_home');
    await expect.poll(async () => (await state()).region?.known, { timeout: 15_000 }).toBe(true);
    expect((await state()).region.centre[0]).toBeCloseTo(43.7, 3);
    // the street map has not started: it does not show yet
    expect((await state()).streets.street.state).toBe('idle');

    await press(page, 'wz_level_region');
    await expect.poll(level).toBe(1);
    await expect.poll(async () => (await state()).earth, { timeout: 10_000 }).toBe(0);
    await expect.poll(async () => (await state()).distance, { timeout: 15_000 }).toBe(72);
    await expect.poll(async () => { const r = (await state()).region; return r.tiles > 0 && r.drawn === r.tiles; }, { timeout: 30_000 }).toBe(true);
    // the place's reticle is on the map now, the globe's is gone
    await expect.poll(async () => (await point(page, 'wz_region_home'))?.visible, { timeout: 10_000 }).toBe(true);
    // (it fades out as the map's fades in)
    await expect.poll(async () => (await point(page, 'wz_place_home'))?.visible, { timeout: 10_000 }).toBe(false);
    // another place is selected: the camera flies across the map to it, and the map keeps its centre
    const offTarget = async (id) => (await deep(page, 'lcards-astrometrics-card', new Function('c', `const d = c._scene.debug(); const p = d.world.places.get(${JSON.stringify('ID')}); return p ? Math.hypot(p.x - d.keys.tx, p.z - d.keys.tz) : null;`.replace('ID', id))))[0];
    expect(await offTarget('wz_region_home')).toBeLessThan(0.01);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wz', { place: 'coast', 'place.point': 'wz_place_coast' }));
    await expect.poll(() => offTarget('wz_region_coast'), { timeout: 15_000 }).toBeLessThan(0.01);
    expect(await offTarget('wz_region_home')).toBeGreaterThan(10);
    expect((await state()).region.centre[0]).toBeCloseTo(43.7, 3);

    await press(page, 'wz_level_local');
    await expect.poll(level).toBe(2);
    await expect.poll(async () => (await state()).streets.street.state, { timeout: 60_000 }).toBe('ready');
    await expect.poll(async () => (await state()).streets.street.shown, { timeout: 30_000 }).toBe(true);
    expect((await state()).streets.centre[0]).toBeCloseTo(25.8, 3);
    await expect.poll(async () => (await point(page, 'wz_street_coast'))?.visible, { timeout: 10_000 }).toBe(true);

    await press(page, 'wz_level_orbit');
    await expect.poll(level).toBe(0);
    await expect.poll(async () => (await state()).earth, { timeout: 10_000 }).toBe(1);
    await expect.poll(async () => (await point(page, 'wz_place_coast'))?.visible, { timeout: 10_000 }).toBe(true);
    await page.screenshot({ path: 'test-results/astro-console-levels.png' });
});
