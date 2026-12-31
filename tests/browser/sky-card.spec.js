/**
 * The sky card (src/cards/lcards-sky.js): a day of the sun and the moon over a position, strips of the
 * hours from a weather entity's forecast, and the blocks beside them.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const WEATHER = { state: 'sunny', attributes: { friendly_name: 'Home', temperature: 20, temperature_unit: '°C', supported_features: 3, latitude: 43.65, longitude: -79.38 } };
const CARD = (extra = {}) => ({ type: 'custom:lcards-sky', entity: 'weather.home', height: 380, ...extra });
const seen = (page) => page.evaluate(async () => {
    const c = /** @type {any} */ (window).__card;
    await c.updateComplete;
    const r = c.shadowRoot, text = (/** @type {any} */ el) => el?.textContent.replace(/\s+/g, ' ').trim() ?? '';
    return {
        strips: [...r.querySelectorAll('.strip')].map((s) => [s.dataset.reading, s.querySelectorAll('.cell').length]), facts: [...r.querySelectorAll('.fact')].map((f) => f.dataset.fact),
        turns: r.querySelectorAll('.turn').length, unknown: text(r.querySelector('.unknown')), sub: text(r.querySelector('.message > span')), line: parseFloat(r.querySelector('.cursor')?.style.left), day: text(r.querySelector('.hours span')), zone: text(r.querySelector('.hours .zone')), noon: text(r.querySelector('[data-fact=noon] .value')), message: text(r.querySelector('.message > b')),
        sun: getComputedStyle(r.querySelector('.sun-way') ?? r.host).stroke
    };
});
const reconfigure = (page, config) => page.evaluate((c) => window.__reconfigure(c), config);

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'sky-card');
    await page.evaluate((w) => window.__setState('weather.home', w), WEATHER);
    await reconfigure(page, CARD());
});

test('a day: sunrise and sunset, two strips of 24 hours, four blocks, the line at now', async ({ page }) => {
    // (the sample forecast has a humidity by the hour, and no cloud or UV index)
    await reconfigure(page, CARD({ readings: [{ attribute: 'humidity' }, { attribute: 'wind_speed' }] }));
    await expect.poll(async () => (await seen(page)).strips.map((s) => s[0])).toEqual(['humidity', 'wind_speed']);
    const now = await seen(page);
    expect([now.facts, now.turns, now.strips[0][1] >= 23, now.unknown]).toEqual([['daylight', 'noon', 'moon', 'dark'], 2, true, '']);
    const at = await page.evaluate(() => { const d = new Date(); return ((d.getHours() * 60 + d.getMinutes()) / 1440) * 100; });
    expect(Math.abs(now.line - at)).toBeLessThan(5);
    expect(now.noon).toMatch(/^\d+°$/);
    // (the hours are the display's: which zone that is stands at their end)
    expect(now.zone).toMatch(/^([A-Z]{2,5}|GMT[+-]\d+(:\d\d)?)$/);
    await reconfigure(page, CARD({ facts: ['moon'], readings: [{ attribute: 'humidity', name: 'Damp' }] }));
    await expect.poll(async () => { const s = await seen(page); return [s.facts, s.strips.map((x) => x[0])]; }).toEqual([['moon'], ['humidity']]);
    await reconfigure(page, CARD({ facts: [], readings: [] }));
    await expect.poll(async () => { const s = await seen(page); return [s.facts, s.strips]; }).toEqual([[], []]);
    await expectNoErrors(page);
});

test('cursor.offset follows a console key: the picture is of the day the key stands on', async ({ page }) => {
    await reconfigure(page, CARD({ console: 'bridge', cursor: { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } } }));
    await expect.poll(async () => (await seen(page)).day).not.toBe('');
    const first = await seen(page);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', { 'time.offset_h': 48 }));
    await expect.poll(async () => (await seen(page)).day).not.toBe(first.day);
    expect(Math.abs((await seen(page)).line - first.line)).toBeLessThan(5);
    await expectNoErrors(page);
});

test('a colour that follows a console key reaches the sky card and the forecast card', async ({ page }) => {
    const color = { map_range: { key: 'deck.red', active: '#ff0000', default: '#00ff00' } };
    const set = (on) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', { 'deck.red': v }), on);
    await reconfigure(page, CARD({ console: 'bridge', style: { colors: { sun: color } } }));
    await expect.poll(async () => (await seen(page)).sun).toBe('rgb(0, 255, 0)');
    await set(true);
    await expect.poll(async () => (await seen(page)).sun).toBe('rgb(255, 0, 0)');
    await mountCase(page, 'forecast-card');
    await page.evaluate((w) => window.__setState('weather.home', w), WEATHER);
    await reconfigure(page, { type: 'custom:lcards-forecast', entity: 'weather.home', height: 320, console: 'bridge', style: { colors: { day: color } } });
    const day = () => page.evaluate(() => { const el = /** @type {any} */ (window).__card.shadowRoot.querySelectorAll('.day .name')[1]; return el ? getComputedStyle(el).backgroundColor : ''; });
    await set(false);
    await expect.poll(day).toBe('rgb(0, 255, 0)');
    await set(true);
    await expect.poll(day).toBe('rgb(255, 0, 0)');
});

test('a reading with no hour known has no strip: one line says so, and the dark hours say the cloud is not known', async ({ page }) => {
    // the card's own strips: the cloud and the UV index, which the sample forecast does not have
    await expect.poll(async () => (await seen(page)).unknown.toUpperCase()).toBe('NO CLOUD OR UV BY THE HOUR FROM THIS WEATHER');
    const now = await seen(page);
    expect([now.strips, now.facts.length]).toEqual([[], 4]);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.querySelector('[data-fact=dark] .more').textContent.trim())).toMatch(/^(Cloud not known|It does not get dark)$/);
    // one of two is known: its strip stays, the line names the other
    await reconfigure(page, CARD({ readings: [{ attribute: 'humidity' }, { attribute: 'uv_index' }] }));
    await expect.poll(async () => { const s = await seen(page); return [s.strips.map((x) => x[0]), s.unknown.toUpperCase()]; }).toEqual([['humidity'], 'NO UV BY THE HOUR FROM THIS WEATHER']);
    await expectNoErrors(page);
});

test('no sky to draw: the card says what is wrong, and never shows another place\'s sky', async ({ page }) => {
    // a place that is not one of LCARdS Config: not the sky over Home Assistant
    await reconfigure(page, CARD({ place: 'not_a_place' }));
    await expect.poll(async () => { const s = await seen(page); return [s.message, s.sub, s.turns]; }).toEqual(['Place not found', 'not_a_place', 0]);
    await expectNoErrors(page);
});

test('the times of sunrise and sunset stand clear of the line, and the line ends over the hours', async ({ page }) => {
    // the line at every hour of the day: no time under it
    for (const offset of [-9, -6, -3, 0, 3, 6, 9, 12]) {
        await reconfigure(page, CARD({ cursor: { offset } }));
        await expect.poll(async () => (await seen(page)).turns).toBeGreaterThan(0);
        const clear = await page.evaluate(() => {
            const r = /** @type {any} */ (window).__card.shadowRoot, line = r.querySelector('.cursor').getBoundingClientRect(), hours = r.querySelector('.hours').getBoundingClientRect();
            const struck = [...r.querySelectorAll('.turn span')].filter((t) => { const b = t.getBoundingClientRect(); return b.left < line.right && b.right > line.left; }).length;
            return { struck, overHours: line.bottom <= hours.top + 1 };
        });
        expect(clear, `at ${offset} h`).toEqual({ struck: 0, overHours: true });
    }
    await expectNoErrors(page);
});
