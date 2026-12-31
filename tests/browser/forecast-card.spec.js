/**
 * The forecast card (src/cards/lcards-forecast.js): a column for each day of a weather entity's daily
 * forecast. The harness answers weather/subscribe_forecast with a sample (tests/helpers/sample-forecast.js):
 * seven days, highs from 100 above the entity's temperature, one more each day, lows ten under them.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const WEATHER = { state: 'windy', attributes: { friendly_name: 'Home', temperature: 20, temperature_unit: '°C', wind_speed_unit: 'km/h', supported_features: 3 } };
const CARD = (extra = {}) => ({ type: 'custom:lcards-forecast', entity: 'weather.home', height: 320, readings: [{ attribute: 'wind_speed' }, { attribute: 'humidity' }], ...extra });
const days = (page) => page.evaluate(async () => {
    const c = /** @type {any} */ (window).__card;
    await c.updateComplete;
    return [...c.shadowRoot.querySelectorAll('.day')].map((d) => ({
        name: d.querySelector('.name').textContent.trim(), high: d.querySelector('.high')?.textContent ?? '', low: d.querySelector('.low')?.textContent.trim() ?? '',
        lines: [...d.querySelectorAll('.line')].map((l) => l.innerText.replace(/\s+/g, ' ').trim()), none: d.querySelector('.none')?.textContent ?? '', lit: d.classList.contains('selected'),
    }));
});
const state = (page) => page.evaluate(async () => {
    const c = /** @type {any} */ (window).__card;
    await c.updateComplete;
    const r = c.shadowRoot, text = (/** @type {any} */ el) => el?.textContent.replace(/\s+/g, ' ').trim() ?? '';
    return { text: text(r.querySelector('.state > b')), sub: text(r.querySelector('.state > span')), blocks: r.querySelectorAll('.day-block').length, days: r.querySelectorAll('.day').length, leftOut: text(r.querySelector('.left-out')) };
});
const reconfigure = (page, config) => page.evaluate((c) => window.__reconfigure(c), config);
const keys = (page, values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', v), values);
const key = (page, name) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.get('bridge', k), name);

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'forecast-card');
    await page.evaluate((w) => window.__setState('weather.home', w), WEATHER);
    await reconfigure(page, CARD());
});

test('a column for each day: its name, the high, the low and the lines; a day past the forecast says so', async ({ page }) => {
    await expect.poll(async () => (await days(page)).map((d) => d.high)).toEqual(['120°', '121°', '122°', '123°', '124°', '125°', '126°']);
    const seven = await days(page);
    expect(seven[0]).toEqual({ name: 'TODAY', high: '120°', low: 'Low 110°', lines: ['WIND 12 KM/H', 'HUMIDITY 60%'], none: '', lit: false });
    expect(seven[1].name).toMatch(/^\p{L}+ \d+$/u);
    // the bars climb with the days, on one scale
    const tops = await page.evaluate(() => [.../** @type {any} */ (window).__card.shadowRoot.querySelectorAll('.bar')].map((b) => b.getBoundingClientRect().top));
    expect(tops.length).toBe(7);
    expect(tops.every((t, i) => !i || t < tops[i - 1])).toBe(true);
    await reconfigure(page, CARD({ days: 9, max_readings: 1 }));
    await expect.poll(async () => (await days(page)).map((d) => d.none)).toEqual([...Array(7).fill(''), 'No forecast', 'No forecast']);
    expect((await days(page))[0].lines).toEqual(['WIND 12 KM/H']);
    // a reading no day has takes no line
    await reconfigure(page, CARD({ readings: [{ attribute: 'pressure' }, { attribute: 'humidity', name: 'Damp' }] }));
    await expect.poll(async () => (await days(page))[0].lines).toEqual(['DAMP 60%']);
    await expectNoErrors(page);
});

test('a line follows a console key', async ({ page }) => {
    await reconfigure(page, CARD({ console: 'bridge', readings: [{ attribute: 'wind_speed', visible: false }, { attribute: 'humidity', visible: { when: { key: 'deck.humidity', state: true, default: false } } }] }));
    await expect.poll(async () => (await days(page))[0].lines).toEqual([]);
    await keys(page, { 'deck.humidity': true });
    await expect.poll(async () => (await days(page))[0].lines).toEqual(['HUMIDITY 60%']);
    await keys(page, { 'deck.humidity': false });
    await expect.poll(async () => (await days(page))[0].lines).toEqual([]);
    await expectNoErrors(page);
});

test('control.key: the day the key stands on is lit, and a tap or Enter on a day moves it there', async ({ page }) => {
    const lit = async () => (await days(page)).map((d, i) => (d.lit ? i : -1)).filter((i) => i >= 0);
    await reconfigure(page, CARD({ console: 'bridge', control: { key: 'time.offset_h', values: { 'time.span': '10d' } } }));
    await expect.poll(lit).toEqual([0]);
    await page.locator('lcards-forecast .day').nth(2).click();
    await expect.poll(() => key(page, 'time.offset_h')).toBe(48);
    expect(await key(page, 'time.span')).toBe('10d');
    await expect.poll(lit).toEqual([2]);
    // moved by something else (a timeline)
    await keys(page, { 'time.offset_h': 96 });
    await expect.poll(lit).toEqual([4]);
    await page.locator('lcards-forecast .day').first().focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => key(page, 'time.offset_h')).toBe(0);
    await expect.poll(lit).toEqual([0]);
    await expectNoErrors(page);
});

test('without a key a tap opens the entity, or runs tap_action', async ({ page }) => {
    await page.evaluate(() => { /** @type {any} */ (window).__opened = []; window.addEventListener('hass-more-info', (e) => /** @type {any} */ (window).__opened.push(/** @type {any} */ (e).detail.entityId)); });
    await expect.poll(async () => (await days(page)).length).toBe(7);
    await page.locator('lcards-forecast .day').nth(3).click();
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__opened)).toEqual(['weather.home']);
    await reconfigure(page, CARD({ tap_action: { action: 'none' } }));
    await expect.poll(() => page.locator('lcards-forecast .day[role=button]').count()).toBe(0);
    await expectNoErrors(page);
});

test('where the forecast has no entry left for today, the first column is NOW: the entity as it is', async ({ page }) => {
    await page.evaluate((w) => window.__setState('weather.evening', { ...w, attributes: { ...w.attributes, sample_skip_today: true, humidity: 87, wind_speed: 9 } }), WEATHER);
    await reconfigure(page, CARD({ entity: 'weather.evening' }));
    await expect.poll(async () => (await days(page)).map((d) => d.name)[0]).toBe('NOW');
    const all = await days(page);
    // NOW and the seven days the forecast has: none that only says NO FORECAST
    expect([all.length, all.every((d) => d.none === '')]).toEqual([8, true]);
    expect({ high: all[0].high, low: all[0].low.toUpperCase(), lines: all[0].lines }).toEqual({ high: '20°', low: 'WINDY', lines: ['WIND 9 KM/H', 'HUMIDITY 87%'] });
    // no bar and no rain for now; the days keep theirs
    expect(await page.evaluate(() => { const d = [.../** @type {any} */ (window).__card.shadowRoot.querySelectorAll('.day')]; return [d[0].querySelectorAll('.bar, .rain').length, d[1].querySelectorAll('.bar, .rain').length]; })).toEqual([0, 2]);
    await expectNoErrors(page);
});

test('as many lines as the height has room for, and one line names the rest', async ({ page }) => {
    const readings = [{ attribute: 'wind_speed' }, { attribute: 'humidity' }, { attribute: 'temperature', name: 'High' }, { attribute: 'templow', name: 'Night' }];
    await reconfigure(page, CARD({ height: 420, readings }));
    await expect.poll(async () => (await days(page))[0]?.lines.length).toBe(4);
    expect((await state(page)).leftOut).toBe('');
    await reconfigure(page, CARD({ height: 262, readings }));
    await expect.poll(async () => (await state(page)).leftOut).toMatch(/^\d more: /i);
    const kept = (await days(page))[0].lines.length, said = (await state(page)).leftOut;
    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThan(4);
    expect(said.toUpperCase()).toBe(`${4 - kept} MORE: ${['WIND', 'HUMIDITY', 'HIGH', 'NIGHT'].slice(kept).join(', ')}`);
    // nothing is cut: every line that is drawn ends inside its day
    expect(await page.evaluate(() => { const r = /** @type {any} */ (window).__card.shadowRoot, d = r.querySelector('.day'); const floor = d.getBoundingClientRect().bottom; return [...d.querySelectorAll('.line')].every((l) => l.getBoundingClientRect().bottom <= floor + 0.5); })).toBe(true);
    // too low for a line: none, and no word about them either
    await reconfigure(page, CARD({ height: 200, readings }));
    await expect.poll(async () => (await days(page))[0]?.lines.length).toBe(0);
    expect((await state(page)).leftOut).toBe('');
    // a cap of one's own still holds
    await reconfigure(page, CARD({ height: 420, readings, max_readings: 2 }));
    await expect.poll(async () => (await days(page))[0]?.lines.length).toBe(2);
    expect((await state(page)).leftOut).toBe('');
    await expectNoErrors(page);
});

test('nothing to show: the blocks stay and two lines say what is wrong', async ({ page }) => {
    await reconfigure(page, { type: 'custom:lcards-forecast', height: 200 });
    await expect.poll(async () => (await state(page)).text).toBe('No weather');
    expect(await state(page)).toMatchObject({ sub: 'Choose a weather entity or a place', blocks: 7, days: 0 });
    await reconfigure(page, CARD({ entity: 'weather.not_there', days: 5 }));
    await expect.poll(async () => await state(page)).toMatchObject({ text: 'weather.not_there', sub: 'Not found in Home Assistant', blocks: 5, days: 0 });
    await page.evaluate((w) => window.__setState('weather.home', { ...w, state: 'unavailable' }), WEATHER);
    await reconfigure(page, CARD());
    await expect.poll(async () => (await state(page)).text).toBe('Home · not available');
    expect((await state(page)).sub).toMatch(/^Since \d/);
    await expectNoErrors(page);
});
