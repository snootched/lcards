/**
 * `place` and `place_key` on a card (LCARdSCard._placeShown, PlacesService): the card's
 * entity is the weather at a place of LCARdS Config, now, recorded and forecast; a chart
 * source plots it. The harness has no integration, so the list is put into the service here.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const units = { temperature_unit: '°C', wind_speed_unit: 'km/h', supported_features: 3 };
const card = (page, read) => page.evaluate(async (fn) => {
    const c = /** @type {any} */ (window).__card;
    await c.updateComplete;
    return new Function('c', `return (${fn})(c)`)(c);
}, read.toString());
const text = (page) => card(page, (c) => [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join('|'));
const reconfigure = (page, config) => page.evaluate((c) => window.__reconfigure(c), config);
const setKey = (page, values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', v), values);
const setPlaces = (page, places) => page.evaluate(async (list) => {
    const service = await /** @type {any} */ (window).lcards.core.placesService.load();
    await service.load();
    service.replace(list);
}, places);
const BUTTON = (extra = {}) => ({
    type: 'custom:lcards-button', preset: 'lozenge', console: 'bridge',
    text: { name: { content: '[[[ return entity ? entity.state + " " + (entity.attributes.temperature ?? "-") + " " + (entity.attributes.wind_speed ?? "-") : "NONE" ]]]', show: true } },
    ...extra,
});
const PLACES = [
    { id: 'home', name: 'Home', entities: ['weather.home'] },
    // a sky and a wind from one service, the temperature of the first from a sensor of its own
    { id: 'coast', name: 'Coast', entities: ['weather.coast', 'sensor.demo_temperature'] },
];

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate((u) => {
        window.__setState('weather.home', { state: 'windy', attributes: { ...u, friendly_name: 'Home', temperature: 20, wind_speed: 30 } });
        window.__setState('weather.coast', { state: 'fog', attributes: { ...u, friendly_name: 'Coast', temperature: 9, wind_speed: 5 } });
        window.__setState('sensor.demo_temperature', { state: '11', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } });
    }, units);
    await setPlaces(page, PLACES);
});

test('the card shows the place\'s weather, merged; its sources\' changes arrive; Home Assistant writes the sky', async ({ page }) => {
    await reconfigure(page, BUTTON({ place: 'coast' }));
    await expect.poll(() => text(page)).toBe('FOG 11 5');
    await page.evaluate(() => window.__setState('sensor.demo_temperature', '12'));
    await expect.poll(() => text(page)).toBe('FOG 12 5');
    await page.evaluate(() => window.__setState('weather.coast', { state: 'rainy', attributes: { wind_speed: 44 } }));
    await expect.poll(() => text(page)).toMatch(/^RAINY 12 44$/);
    // colours and settings that follow the card's entity follow the place
    await reconfigure(page, BUTTON({ place: 'home', style: { border: { width: { map_range: { attribute: 'wind_speed', input: [0, 60], output: [0, 20], smooth: 0 } } } } }));
    await expect.poll(() => card(page, (c) => c.config.style?.border?.width)).toBe(10);
    await expectNoErrors(page);
});

test('the key names the place; with no value the card\'s own place, and off the list its entity', async ({ page }) => {
    await reconfigure(page, BUTTON({ place_key: 'place', place: 'home', entity: 'light.demo' }));
    await expect.poll(() => text(page)).toBe('WINDY 20 30');
    await setKey(page, { place: 'coast' });
    await expect.poll(() => text(page)).toBe('FOG 11 5');
    await setKey(page, { place: 'nowhere' });
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await expect.poll(() => text(page)).toBe('ON - -');
    // a place made later is shown at once
    await setPlaces(page, [...PLACES, { id: 'nowhere', name: 'Nowhere', entities: ['weather.home'] }]);
    await expect.poll(() => text(page)).toBe('WINDY 20 30');
    // a tap is still the entity's
    await reconfigure(page, BUTTON({ place: 'home', entity: 'light.demo', tap_action: { action: 'toggle' } }));
    await expect.poll(() => text(page)).toBe('WINDY 20 30');
    await page.locator('lcards-button').first().click();
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__hass.serviceCalls.at(-1)?.data?.entity_id)).toBe('light.demo');
    await expectNoErrors(page);
});

test('forecast.offset moves it in time: ahead from the forecasts, back from the record; two times at once settle', async ({ page }) => {
    await reconfigure(page, BUTTON({ place: 'home', forecast: { offset: { map_range: { key: 't', default: 0, smooth: 0 } } } }));
    await expect.poll(() => text(page)).toBe('WINDY 20 30');
    await setKey(page, { t: 5 });
    await expect.poll(() => text(page)).toBe('SUNNY 25 10');
    await reconfigure(page, BUTTON({ place: 'coast', forecast: { offset: -6 } }));
    // (the sample record of the sensor: a number that was not typed here)
    await expect.poll(() => card(page, (c) => typeof c._entity?.attributes.temperature)).toBe('number');
    expect(await page.evaluate(() => /** @type {any} */ (window).lcards.core.placesService.service.weatherAt('coast', Date.now() - 6 * 3_600_000).kind)).toBe('record');
    // another card at another time does not make this one draw again and again
    await page.evaluate(async (c) => {
        const other = /** @type {any} */ (document.createElement('lcards-button'));
        other.setConfig(c);
        other.hass = /** @type {any} */ (window).__card.hass;
        document.body.append(other);
        await new Promise((r) => setTimeout(r, 500));
        const mine = /** @type {any} */ (window).__card, up = mine.updated.bind(mine);
        /** @type {any} */ (window).__n = 0;
        mine.updated = (p) => { /** @type {any} */ (window).__n++; return up(p); };
    }, BUTTON({ place: 'coast', forecast: { offset: 9 } }));
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => /** @type {any} */ (window).__n)).toBe(0);
    await expectNoErrors(page);
});

test('state_key tells the console what the place has; the next place\'s keys replace it', async ({ page }) => {
    await page.evaluate(() => window.__setState('lock.boathouse', { state: 'locked', attributes: {} }));
    await setPlaces(page, [PLACES[0], { ...PLACES[1], entities: [...PLACES[1].entities, 'lock.boathouse'] }]);
    await reconfigure(page, BUTTON({ place_key: 'place', place: 'coast', state_key: 'local' }));
    const read = () => page.evaluate(() => { const c = /** @type {any} */ (window).lcards.core.consoleStateService; return ['local.wind_speed', 'local.summary', 'local.entity.1', 'local.entity.count'].map((k) => c.get('bridge', k) ?? null); });
    await expect.poll(read).toEqual([true, null, 'lock.boathouse', 1]);
    await setKey(page, { place: 'home' });
    await expect.poll(read).toEqual([true, null, null, 0]);
    await expectNoErrors(page);
});

test('a slider on a place is a gauge that nothing drags', async ({ page }) => {
    const read = await page.evaluate(async (config) => {
        const s = /** @type {any} */ (document.createElement('lcards-slider'));
        s.setConfig(config);
        s.hass = /** @type {any} */ (window).__card.hass;
        document.body.append(s);
        await new Promise((r) => setTimeout(r, 600));
        return [s._sliderValue, s._controlConfig.locked, s._domain];
    }, { type: 'custom:lcards-slider', preset: 'gauge-basic', place: 'home', control: { attribute: 'wind_speed', min: 0, max: 100, locked: false } });
    expect(read).toEqual([30, true, 'weather']);
});

test('a chart source plots the place: its record, its forecast, its unit; the key moves it', async ({ page }) => {
    await mountCase(page, 'chart-source-key');
    await page.evaluate((u) => {
        window.__setState('weather.home', { state: 'windy', attributes: { ...u, friendly_name: 'Home', temperature: 20, wind_speed: 30 } });
        window.__setState('sensor.demo_temperature', { state: '11', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } });
    }, units);
    await setPlaces(page, [{ id: 'home', name: 'Home', entities: ['weather.home'] }, { id: 'coast', name: 'Coast', entities: ['weather.home', 'sensor.demo_temperature'] }]);
    await reconfigure(page, { type: 'custom:lcards-chart', console: 'bridge', graph_span: '48h', span: { offset: '+24h' }, sources: [{ place_key: 'place', place: 'coast' }, { place_key: 'place', place: 'coast', forecast: { type: 'hourly' } }] });
    const points = () => card(page, (c) => c._seriesPoints.map((p) => p?.length ?? 0));
    await expect.poll(async () => (await points()).map((n) => n > 5)).toEqual([true, true]);
    expect(await card(page, (c) => c._displaySeries().map((s) => [s.name, s.unit]))).toEqual([['Coast', '°C'], ['Coast', '°C']]);
    await setKey(page, { place: 'home' });
    await expect.poll(() => card(page, (c) => c._displaySeries().map((s) => s.name))).toEqual(['Home', 'Home']);
    await expectNoErrors(page);
});

test('compare: a key turns one line into a line for each source and back, and the count is written', async ({ page }) => {
    await mountCase(page, 'chart-source-key');
    await page.evaluate((u) => {
        window.__setState('weather.home', { state: 'windy', attributes: { ...u, friendly_name: 'Home', temperature: 20, wind_speed: 30 } });
        window.__setState('sensor.demo_temperature', { state: '11', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } });
    }, units);
    await setPlaces(page, [{ id: 'home', name: 'Home', entities: ['weather.home'] }, { id: 'coast', name: 'Coast', entities: ['weather.home', 'sensor.demo_temperature'] }]);
    const compare = { when: { key: 'compare', state: true, default: false }, count_key: 'sources' };
    await reconfigure(page, { type: 'custom:lcards-chart', console: 'bridge', height: 240, graph_span: '48h', span: { offset: '+24h' }, sources: [{ place_key: 'place', place: 'coast', name: 'TEMPERATURE', compare }, { place_key: 'place', place: 'coast', name: 'TEMPERATURE', compare, forecast: { type: 'hourly' } }] });
    const names = () => card(page, (c) => c._displaySeries().map((s) => s.name).join());
    const count = () => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('bridge', 'sources'));
    await expect.poll(count).toBe(2);
    expect(await names()).toBe('TEMPERATURE,TEMPERATURE');
    await setKey(page, { compare: true });
    await expect.poll(async () => (await names()).split(',').length).toBe(4);
    await expect.poll(() => card(page, (c) => c._chart?.chart?.getOption?.()?.legend?.[0]?.data?.map((d) => d.name ?? d)[0])).toBe('TEMPERATURE · 2 SOURCES');
    // a tap on that heading is no switch of its own: it shows the lines that were tapped away
    const hidden = () => card(page, (c) => Object.values(c._chart.chart.getOption().legend[0].selected ?? {}).filter((on) => !on).length);
    const toggle = (/** @type {number} */ n) => card(page, `(c) => { const l = c._chart.chart.getOption().legend[0].data[${n}]; c._chart.chart.dispatchAction({ type: 'legendToggleSelect', name: l.name ?? l }); }`);
    await toggle(1);
    await expect.poll(hidden).toBe(1);
    await toggle(0);
    await expect.poll(hidden).toBe(0);
    await setKey(page, { place: 'home' });
    await expect.poll(count).toBe(1);
    await setKey(page, { compare: false });
    await expect.poll(names).toBe('TEMPERATURE,TEMPERATURE');
    await expectNoErrors(page);
});

test('attribute_key: one chart shows the reading a key names, and draws the other when it changes', async ({ page }) => {
    await mountCase(page, 'chart-source-key');
    await page.evaluate((u) => window.__setState('weather.home', { state: 'windy', attributes: { ...u, friendly_name: 'Home', temperature: 20, wind_speed: 33 } }), units);
    await setPlaces(page, [{ id: 'home', name: 'Home', entities: ['weather.home'] }]);
    await reconfigure(page, {
        type: 'custom:lcards-chart', console: 'bridge', height: 240, graph_span: '24h', chart_type: 'heatmap', style: { heatmap: { same_scale: true } },
        sources: [{ place: 'home', name: 'HOME', attribute: 'temperature', attribute_key: 'reading', group_by: { func: 'avg', duration: '1h' } }]
    });
    const last = () => card(page, (c) => { const d = c._chart?.chart?.getOption?.()?.series?.[0]?.data ?? []; return d.length ? d[d.length - 1].value[3] : null; });
    await expect.poll(last).toBe(20);
    await setKey(page, { reading: 'wind_speed' });
    await expect.poll(last).toBe(33);
    await expectNoErrors(page);
});

test('a chart shades the nights of a place and its normals; the key moves both; blocks and arrows stay off the scale', async ({ page }) => {
    await mountCase(page, 'chart-source-key');
    await page.evaluate((u) => {
        window.__setState('weather.home', { state: 'windy', attributes: { ...u, friendly_name: 'Home', temperature: 20, wind_speed: 30, wind_bearing: 300, latitude: 45, longitude: -75 } });
        window.__setState('sensor.demo_temperature', { state: '11', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } });
    }, units);
    await setPlaces(page, [{ id: 'home', name: 'Home', entities: ['weather.home', 'sensor.demo_temperature'], position: { latitude: 45, longitude: -75 } }, { id: 'pole', name: 'Pole', entities: ['weather.home'], position: { latitude: 0, longitude: 105 } }]);
    await reconfigure(page, {
        type: 'custom:lcards-chart', console: 'bridge', height: 240, graph_span: '48h', span: { offset: '+24h' },
        state_bands: [{ place_key: 'place', place: 'home' }],
        value_bands: [{ min: -40, max: -30, label: 'COLD' }],
        sources: [{ place_key: 'place', place: 'home', attribute: 'temperature' }, { place_key: 'place', place: 'home', attribute: 'wind_bearing', type: 'arrows' }]
    });
    const read = () => card(page, (c) => {
        const o = c._chart?.chart?.getOption?.();
        const areas = (o?.series ?? []).flatMap((s) => s.markArea?.data ?? []);
        return { nights: areas.filter(([a]) => a.xAxis !== undefined).map(([a, b]) => [Math.round(a.xAxis / 60000), Math.round(b.xAxis / 60000)]), levels: areas.filter(([a]) => a.yAxis !== undefined).map(([a, b]) => [a.yAxis, b.yAxis]) };
    });
    await expect.poll(async () => (await read()).nights.length).toBeGreaterThan(1);
    const here = await read();
    expect(here.levels).toEqual([[-40, -30]]);
    await setKey(page, { place: 'pole' });
    await expect.poll(async () => JSON.stringify((await read()).nights) !== JSON.stringify(here.nights)).toBe(true);
    await expectNoErrors(page);
});

test('a point of an astrometrics card stands at a place, says its name, and follows the list', async ({ page }) => {
    await mountCase(page, 'astro-close');
    await page.evaluate((u) => window.__setState('weather.coast', { state: 'fog', attributes: { ...u, temperature: 9 } }), units);
    const at = (/** @type {number} */ latitude, name = 'Coast') => [{ id: 'coast', name, position: { latitude, longitude: 10 }, entities: ['weather.coast'] }];
    await setPlaces(page, at(20));
    await reconfigure(page, {
        type: 'custom:lcards-astrometrics-card', height: 300, camera: { views: { v: { target: [0, 0, 0], yaw: 0, tilt: 0, distance: 60 } } },
        points: [{ id: 'coast', place: 'coast', object: 'globe', marker: 'dot', overlap: true, label: '[[[ return entity ? entity.attributes.friendly_name + " " + entity.attributes.temperature : "NONE" ]]]' }],
        objects: [{ type: 'sphere', id: 'globe', radius: 15 }],
    });
    const label = page.locator('.astro-label', { hasText: /\d/ }).first();
    await expect(label).toHaveText(/Coast 9/, { timeout: 20_000 });
    const y = async () => (await label.boundingBox())?.y ?? 0;
    const before = await y();
    // (a new reading, a new name, another position: each arrives by itself)
    await page.evaluate((u) => window.__setState('weather.coast', { state: 'fog', attributes: { ...u, temperature: 12 } }), units);
    await expect(label).toHaveText(/Coast 12/);
    await setPlaces(page, at(20, 'Harbour'));
    await expect(label).toHaveText(/Harbour 12/);
    await setPlaces(page, at(-30, 'Harbour'));
    await expect.poll(async () => await y() - before, { timeout: 8000 }).toBeGreaterThan(30);
    await expectNoErrors(page);
});

test('a timeline\'s day names carry the place\'s daily forecast; the key moves it, and an entity gives its own', async ({ page }) => {
    const days = () => card(page, (c) => [...c.renderRoot.querySelectorAll('text.clock-forecast')].map((t) => t.textContent.trim()));
    const icons = () => card(page, (c) => c.renderRoot.querySelectorAll('path.clock-sky').length);
    const timeline = (/** @type {any} */ forecast) => ({ type: 'custom:lcards-slider', console: 'bridge', preset: 'timeline', height: 90, control: { key: 't', min: -24, max: 48, default: 0 }, style: { gauge: { scale: { labels: { font_size: 12, ...(forecast ? { forecast } : {}) } } } } });
    await mountCase(page, 'slider-timeline', { width: '1000', height: '90' });
    await page.evaluate((u) => window.__setState('weather.home', { state: 'windy', attributes: { ...u, friendly_name: 'Home', temperature: 20 } }), units);
    await setPlaces(page, PLACES);
    await reconfigure(page, timeline({ place_key: 'place', place: 'home' }));
    await expect.poll(days).toEqual(expect.arrayContaining([expect.stringMatching(/^-?\d+° -?\d+°$/)]));
    expect(await icons()).toBeGreaterThan(0);
    // (NOW gives way to a day's forecast; its mark ends over the names)
    const now = await card(page, (c) => { const l = [...c.renderRoot.querySelectorAll('line.clock-tick')]; const of = (k) => Number(l.find((x) => x.dataset.kind === k).getAttribute('y2')); return [of('now'), of('day')]; });
    expect(now[0]).toBeLessThan(now[1]);
    // a place that is not in the list: the entity's; none named, no forecast
    await setKey(page, { place: 'nowhere' });
    await expect.poll(days).toEqual([]);
    await reconfigure(page, timeline({ entity: 'weather.home' }));
    await expect.poll(async () => (await days()).length).toBeGreaterThan(0);
    // without the setting the names stand alone
    await reconfigure(page, timeline(null));
    await expect.poll(days).toEqual([]);
    await expectNoErrors(page);
});
