/**
 * `forecast` on a card whose entity is a weather entity (LCARdSCard._entityStateNow,
 * ForecastService): while the offset is not 0 the card reads the forecast for that hour
 * as its entity. The harness answers weather/subscribe_forecast with a sample forecast
 * (tests/helpers/sample-forecast.js): hourly, one degree more each hour from the
 * entity's own temperature; daily, from 100 above it.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const WEATHER = { state: 'windy', attributes: { friendly_name: 'Home', temperature: 20, pressure: 1012, temperature_unit: '°C', supported_features: 3 } };
const card = (page, read) => page.evaluate(async (fn) => {
    const c = /** @type {any} */ (window).__card;
    await c.updateComplete;
    return new Function('c', `return (${fn})(c)`)(c);
}, read.toString());
const text = (page) => card(page, (c) => [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join('|'));
const BUTTON = (forecast, extra = {}) => ({
    type: 'custom:lcards-button', preset: 'lozenge', entity: 'weather.home', ...(forecast ? { forecast } : {}),
    text: { name: { content: '[[[ return entity.state + " " + (entity.attributes.temperature ?? "-") + " " + (entity.attributes.pressure ?? "-") ]]]', show: true } },
    ...extra,
});

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate((w) => window.__setState('weather.home', w), WEATHER);
});

test('an offset shows the forecast for that hour; 0 and no forecast key show the weather now', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ offset: 0 }));
    await expect.poll(() => text(page)).toBe('WINDY 20 1012');
    // five hours ahead: the entry's condition and temperature; a reading the forecast lacks (pressure) is not carried over from now
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ offset: 5 }));
    await expect.poll(() => text(page)).toBe('SUNNY 25 -');
    expect(await card(page, (c) => [c._entity.entity_id, typeof c._entity.attributes.forecast_time, c._entity.attributes.temperature_unit])).toEqual(['weather.home', 'string', '°C']);
    // past the hourly forecast: the day's entry
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ offset: 72 }));
    await expect.poll(() => text(page)).toMatch(/^RAINY 12[0-4] -$/);
    // one kind on request: hourly does not reach three days
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ offset: 72, type: 'hourly' }));
    await expect.poll(() => text(page)).toBe('UNAVAILABLE - -');
    // the past has none
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ offset: -5 }));
    await expect.poll(() => text(page)).toBe('UNAVAILABLE - -');
    // without the key the card is as it always was
    await page.evaluate((c) => window.__reconfigure(c), BUTTON(null));
    await expect.poll(() => text(page)).toBe('WINDY 20 1012');
    await expectNoErrors(page);
});

test('the offset follows a console key, and the entity\'s own changes still arrive at now', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } }, { console: 'bridge' }));
    await expect.poll(() => text(page)).toBe('WINDY 20 1012');
    const set = (hours) => page.evaluate((h) => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', { 'time.offset_h': h }), hours);
    await set(3);
    await expect.poll(() => text(page)).toBe('SUNNY 23 -');
    await set(4);
    await expect.poll(() => text(page)).toBe('SUNNY 24 -');
    await set(0);
    await expect.poll(() => text(page)).toBe('WINDY 20 1012');
    await page.evaluate(() => window.__setState('weather.home', { state: 'fog', attributes: { temperature: 18 } }));
    await expect.poll(() => text(page)).toBe('FOG 18 1012');
    // nothing in the card's config is still a binding
    expect(await card(page, (c) => typeof c.config.forecast.offset)).toBe('number');
    await expectNoErrors(page);
});

test('a card at a fixed offset is not redrawn by other entities\' changes', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({ offset: 5 }));
    await expect.poll(() => text(page)).toBe('SUNNY 25 -');
    await page.waitForTimeout(400);
    const before = await card(page, (c) => { /** @type {any} */ (window).__n = 0; const up = c.updated.bind(c); c.updated = (p) => { /** @type {any} */ (window).__n++; return up(p); }; return c._entity; });
    for (let i = 0; i < 5; i++) await page.evaluate((n) => window.__setState('sensor.demo_temperature', String(20 + n)), i);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => /** @type {any} */ (window).__n)).toBe(0);
    expect(before).toBeTruthy();
});

test('on an entity that is not a weather entity the key does nothing', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), { type: 'custom:lcards-button', preset: 'lozenge', entity: 'light.demo', forecast: { offset: 5 }, text: { name: { content: '{entity.state}', show: true } } });
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await expect.poll(() => text(page)).toBe('ON');
    await expectNoErrors(page);
});
