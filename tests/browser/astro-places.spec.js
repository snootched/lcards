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
        window.__setState('weather.home', { state: 'sunny', attributes: { friendly_name: 'Home', temperature: 21 } });
        window.__setState('weather.coast', { state: 'rainy', attributes: { friendly_name: 'Coast', temperature: 29 } });
    });
    // as the Studio does on Keep: the console's declaration gives each key its default
    await page.evaluate((card) => window.__mountExtra(card), built.card);
    await expect.poll(async () => (await point(page, 'wx_place_coast'))?.visible, { timeout: 30_000 }).toBe(true);

    // nothing chosen yet and nothing declared in the harness: the panel waits for a tap
    await page.mouse.click((await point(page, 'wx_place_home')).x, (await point(page, 'wx_place_home')).y);
    await expect.poll(() => keys(page)).toEqual(['home', 'weather.home', 'HOME']);
    await expect.poll(() => readoutEntities(page)).toEqual(Array(4).fill('weather.home'));
    await expect.poll(async () => (await panel(page)).join(' / ')).toContain('wx_place=LOCAL|HOME');
    await expect.poll(async () => (await panel(page)).join(' / ')).toContain('21');

    const coast = await point(page, 'wx_place_coast');
    await page.mouse.click(coast.x, coast.y);
    await expect.poll(() => keys(page)).toEqual(['coast', 'weather.coast', 'COAST']);
    await expect.poll(() => readoutEntities(page)).toEqual(Array(4).fill('weather.coast'));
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
    await expect.poll(() => readoutEntities(page)).toEqual(Array(4).fill(null));
    await expect.poll(async () => (await panel(page)).find((t) => t.startsWith('wx_place_status='))).toBe('wx_place_status=NO WEATHER FOR THIS PLACE');
    expect((await panel(page)).join(' / ')).not.toContain('29');

    // away from now on the timeline: the readouts are labelled as now
    await page.mouse.click(coast.x, coast.y);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 12 }));
    await expect.poll(async () => (await panel(page)).find((t) => t.startsWith('wx_place_status='))).toBe('wx_place_status=CONDITIONS NOW · NO FORECAST');
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('wx', { 'time.offset_h': 0 }));
    await expect.poll(async () => (await panel(page)).find((t) => t.startsWith('wx_place_status='))).toBe('wx_place_status=');
    await expectNoErrors(page);
});
