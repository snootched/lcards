/**
 * What a slider sets: control.attribute picks the action's value (a light's
 * colour temperature, not its brightness), and a slider with nothing to set
 * stays read-only even with locked: false.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const calls = (page) => page.evaluate(() => window.__hass.serviceCalls);

test('control.attribute color_temp_kelvin sets the colour temperature', async ({ page }) => {
    const card = await mountCase(page, 'slider-color-temp', { width: '400', height: '60' });
    const track = card.locator('.horizontal-slider-overlay');
    await expect(track).toHaveCount(1);
    // the range is the light's colour temperature, in kelvin
    const min = Number(await track.getAttribute('aria-valuemin'));
    const max = Number(await track.getAttribute('aria-valuemax'));
    expect(min).toBeGreaterThanOrEqual(1000);
    expect(max).toBeGreaterThan(4000);
    // End sets the top of the range; a burst of keys commits once
    await track.focus();
    await page.keyboard.press('End');
    await expect.poll(() => calls(page)).toHaveLength(1);
    const [call] = await calls(page);
    expect(call.domain).toBe('light');
    expect(call.service).toBe('turn_on');
    expect(call.data).toEqual({ entity_id: 'light.demo', color_temp_kelvin: max });
    await expectNoErrors(page);
});

test('a sensor stays read-only with locked: false', async ({ page }) => {
    const card = await mountCase(page, 'slider-sensor-unlocked', { width: '400', height: '60' });
    await expect(card.locator('lcards-slider, :scope').first()).toBeVisible();
    expect(await card.evaluate(el => el._controlConfig.locked)).toBe(true);
    await expect(card.locator('.slider-input-overlay')).toHaveCount(0);
    await expectNoErrors(page);
});

test('style.track.margin as one number insets every side', async ({ page }) => {
    const card = await mountCase(page, 'slider-pills', { width: '400', height: '80' });
    const width = () => card.locator('.slider-input-overlay').evaluate(el => el.getBoundingClientRect().width);
    const withMargin = (margin) => page.evaluate((m) => window.__reconfigure({
        type: 'custom:lcards-slider', entity: 'light.demo', preset: 'pills-left-border',
        control: { attribute: 'brightness' }, style: { track: { margin: m } },
    }), margin);
    await withMargin(0);
    await page.waitForTimeout(300);
    const before = await width();
    await withMargin(20);
    await expect.poll(width).toBeCloseTo(before - 40, 0);
});

test('a flat gauge draws its scale labels at scale.labels.font_size', async ({ page }) => {
    const card = await mountCase(page, 'slider-gauge', { width: '400', height: '80' });
    const sizes = () => card.evaluate(el => [...el.shadowRoot.querySelectorAll('svg text')]
        .map(t => t.getAttribute('font-size')).filter(Boolean));
    expect(await sizes()).toContain('14px');
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', entity: 'sensor.demo_temperature', preset: 'gauge-basic',
        style: { track: { display: { min: -10, max: 40, unit: '°C' } }, gauge: { scale: { labels: { font_size: 20 } } } },
    }));
    await expect.poll(sizes).toContain('20px');
    expect(await sizes()).not.toContain('14px');
});

test('a marker caption on a one-row flat gauge stays on the card', async ({ page }) => {
    const card = await mountCase(page, 'slider-gauge-marker-caption', { width: '400', height: '56' });
    const caption = card.locator('[data-lcards-role="range-marker-label"]');
    await expect(caption).toHaveCount(1);
    const [c, k] = await Promise.all([caption.boundingBox(), card.boundingBox()]);
    expect(c.y).toBeGreaterThanOrEqual(k.y - 0.5);
    expect(c.y + c.height).toBeLessThanOrEqual(k.y + k.height + 0.5);
});

test('Picard ranges sit on the display scale, split by the border colour', async ({ page }) => {
    const card = await mountCase(page, 'slider-picard-ranges', { width: '220', height: '400' });
    const bands = await card.evaluate(el => {
        const zone = el.shadowRoot.querySelector('#range-zone');
        const h = Number(zone.getAttribute('data-bounds').split(',')[3]);
        return {
            h,
            bands: [...zone.querySelectorAll('rect.range-bg')].map(r => ({ y: +r.getAttribute('y'), height: +r.getAttribute('height') })),
            borders: [...zone.querySelectorAll('rect.range-border')].map(r => getComputedStyle(r).fill || r.getAttribute('fill')),
        };
    });
    // two bands, each half the column (0-20 and 20-40 on a 0-40 scale), less the 4 px line
    expect(bands.bands).toHaveLength(2);
    for (const b of bands.bands) expect(b.height).toBeCloseTo(bands.h / 2 - 4, 0);
    expect(bands.borders).toHaveLength(2);
    expect(new Set(bands.borders).size).toBe(1);
    expect(bands.borders[0]).not.toMatch(/black|rgb\(0, 0, 0\)/);
});

test('upright sliders ask a sections view for a real cell; grid_options still wins', async ({ page }) => {
    // Without rows Home Assistant sizes the cell "auto" and an upright slider (drawn
    // to its cell height) collapsed to a strip; one column crushed it sideways.
    const card = await mountCase(page, 'slider-picard-gauge', { width: '220', height: '400' });
    const grid = () => card.evaluate(el => el.getGridOptions());
    expect(await grid()).toMatchObject({ columns: 6, rows: 7 });
    const reconfigure = (extra) => page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-slider', entity: 'light.demo', preset: 'pills-basic',
        style: { track: { orientation: 'vertical' } }, ...extra,
    });
    await reconfigure({});
    await expect.poll(grid).toMatchObject({ columns: 3, rows: 4 });
    await reconfigure({ grid_options: { rows: 2, columns: 12 } });
    await expect.poll(grid).toMatchObject({ columns: 12, rows: 2 });
});

test('gauge: a large range gets readable ticks, not a solid block over the fill', async ({ page }) => {
    // A 0-5000 lux sensor with the 10 / 2 defaults drew 2,501 tick lines in 460 px; they
    // merged into a grey block that hid the fill (found building a dashboard, 2026-11-20).
    const card = await mountCase(page, 'slider-sensor-unlocked', { width: '460', height: '24' });
    await page.evaluate(() => {
        window.__reconfigure({ type: 'custom:lcards-slider', entity: 'sensor.demo_temperature', preset: 'gauge-basic', height: 24, control: { min: 0, max: 5000 } });
        window.__setState('sensor.demo_temperature', '2900');
    });
    const read = () => card.evaluate((el) => ({
        lines: el.shadowRoot.querySelectorAll('line').length,
        widths: [...el.shadowRoot.querySelectorAll('rect')].map((r) => Number(r.getAttribute('width')) || 0),
    }));
    await expect.poll(async () => (await read()).widths.some((w) => w > 200 && w < 330)).toBe(true); // 58 % of the track
    expect((await read()).lines).toBeLessThan(400);
    await expectNoErrors(page);
});

test('the slider editor hides what a locked slider and a gauge without major ticks ignore (x-ui-hints.when)', async ({ page }) => {
    await mountCase(page, 'slider-gauge', { width: '400', height: '60' });
    const applies = (config) => page.evaluate(async (cfg) => {
        const editor = /** @type {any} */ (await customElements.get('lcards-slider').getConfigElement());
        editor.hass = /** @type {any} */ (document.querySelector('#mount > *')).hass;
        editor.setConfig({ type: 'custom:lcards-slider', entity: 'input_number.lcards_test_value', ...cfg });
        const paths = ['control.step', 'control.live_update', 'control.drag', 'drag_badge.enabled',
            'style.gauge.scale.labels.enabled', 'style.gauge.scale.labels.font_size', 'style.gauge.scale.labels.unit', 'style.gauge.scale.tick_marks.minor.interval'];
        return Object.fromEntries(paths.map((p) => [p, editor._pathApplies(p)]));
    }, config);
    const open = await applies({});
    expect(Object.values(open).every(Boolean), JSON.stringify(open)).toBe(true);
    const locked = await applies({ control: { locked: true } });
    for (const p of ['control.step', 'control.live_update', 'control.drag', 'drag_badge.enabled']) expect(locked[p], p).toBe(false);
    const noMajor = await applies({ style: { gauge: { scale: { tick_marks: { major: { enabled: false } } } } } });
    expect(noMajor['style.gauge.scale.labels.enabled']).toBe(false);
    expect(noMajor['style.gauge.scale.labels.font_size']).toBe(false);
    expect(noMajor['style.gauge.scale.tick_marks.minor.interval']).toBe(true);
    const noUnit = await applies({ style: { gauge: { scale: { labels: { show_unit: false } } } } });
    expect(noUnit['style.gauge.scale.labels.unit']).toBe(false);
    expect(noUnit['style.gauge.scale.labels.font_size']).toBe(true);
});

// The default range comes from the entity's own attributes (an input_number's min/max)
// and follows them (_updateControlConfig on every state change)
test('a slider follows its entity\'s own range when the entity changes it', async ({ page }) => {
    const card = await mountCase(page, 'slider-gauge', { width: '400', height: '60' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-slider', entity: 'input_number.demo_level' }));
    await page.evaluate(() => window.__setState('input_number.demo_level', { state: '20', attributes: { min: 0, max: 50, step: 1 } }));
    await expect.poll(() => card.evaluate((el) => /** @type {any} */ (el)._controlConfig.max)).toBe(50);
    await page.evaluate(() => window.__setState('input_number.demo_level', { state: '20', attributes: { min: 0, max: 200, step: 5 } }));
    await expect.poll(() => card.evaluate((el) => /** @type {any} */ (el)._controlConfig.max)).toBe(200);
    expect(await card.evaluate((el) => /** @type {any} */ (el)._controlConfig.step)).toBe(5);
    await expectNoErrors(page);
});

// 2026-12-19: a rule patch on a slider's own style (track, gauge) had no effect: the
// inherited handler re-resolved the button style only
test('a rule patch on a slider\'s gauge style is applied, and lets go again', async ({ page }) => {
    const card = await mountCase(page, 'slider-gauge', { width: '400', height: '60' });
    const interval = () => card.evaluate((el) => /** @type {any} */ (el)._sliderStyle?.gauge?.scale?.tick_marks?.major?.interval);
    const before = await interval();
    await card.evaluate((el) => { const c = /** @type {any} */ (el); c._applyRulePatches([{ id: c._overlayId, style: { gauge: { scale: { tick_marks: { major: { interval: 2.5 } } } } } }]); });
    await expect.poll(interval).toBe(2.5);
    await card.evaluate((el) => /** @type {any} */ (el)._applyRulePatches([]));
    await expect.poll(interval).toBe(before);
    await expectNoErrors(page);
});
