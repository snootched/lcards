/**
 * The timeline preset: a slider whose value is hours from now, written to a console key.
 * Its scale reads as days with NOW at zero, and control.detent pulls a release near NOW onto it.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const key = (page) => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('time_test', 'time.offset_h'));
/** The ruler's names with where they stand, left to right */
const ruler = (page) => page.evaluate(() => [.../** @type {any} */ (window).__card.renderRoot.querySelectorAll('text.clock-label')].map((t) => ({ text: t.textContent.trim(), kind: t.dataset.kind, x: Number(t.dataset.at) })).sort((a, b) => a.x - b.x));
/** 07:00 on a Sunday, in the browser's own time zone: the ruler's marks are on the clock */
const SUNDAY_7 = new Date(2026, 11, 27, 7, 0, 0);
const labels = (page) => page.evaluate(() => [.../** @type {any} */ (window).__card.renderRoot.querySelectorAll('svg text')].map((t) => t.textContent.trim()).filter(Boolean));

test('the scale reads as days: NOW at zero, a weekday and day at each tick', async ({ page }) => {
    await page.clock.setFixedTime(SUNDAY_7);
    await mountCase(page, 'slider-timeline', { width: '900', height: '70' });
    await expect.poll(async () => (await labels(page)).includes('NOW'), { timeout: 10_000 }).toBe(true);
    const seen = await labels(page);
    // three days back to a week ahead, a label a day (the first tick has none)
    const days = seen.filter((t) => /^(SUN|MON|TUE|WED|THU|FRI|SAT) \d{1,2}$/.test(t));
    expect(days.length).toBeGreaterThanOrEqual(8);
    // the marks are on the clock: SAT 26 is 31 hours left of NOW (07:00), MON 28 seventeen right of it
    const marks = await ruler(page);
    // (three days back from 07:00 starts on Thursday morning: Friday's midnight is the first)
    // (and today's own name gives way to NOW on a ruler this dense: seven hours are 26 px)
    expect(marks.filter((m) => m.kind === 'day').map((m) => m.text).slice(0, 8)).toEqual(['FRI 25', 'SAT 26', 'MON 28', 'TUE 29', 'WED 30', 'THU 31', 'FRI 1', 'SAT 2']);
    const x = (/** @type {string} */ text) => marks.find((m) => m.text === text).x;
    const perHour = (x('TUE 29') - x('MON 28')) / 24;
    expect(perHour).toBeGreaterThan(2);
    expect(Math.abs((x('NOW') - x('SAT 26')) - 31 * perHour)).toBeLessThan(1);
    expect(Math.abs((x('MON 28') - x('NOW')) - 17 * perHour)).toBeLessThan(1);
    expect(Math.abs((x('SAT 2') - x('FRI 1')) - 24 * perHour)).toBeLessThan(1);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card.renderRoot.querySelectorAll('line.clock-tick[data-kind="now"]').length)).toBe(1);
    // no unit on a scale of days
    expect(seen.some((t) => /\d\s*(h|hours?)$/i.test(t))).toBe(false);
    await expectNoErrors(page);
});

test('a release near NOW lands on NOW; further away it stays where it was let go', async ({ page }) => {
    await mountCase(page, 'slider-timeline', { width: '900', height: '70' });
    await expect.poll(async () => (await labels(page)).includes('NOW'), { timeout: 10_000 }).toBe(true);
    const release = (value) => page.evaluate((v) => /** @type {any} */ (window).__card._setEntityValue(v), value);
    await release(30);
    await expect.poll(() => key(page)).toBe(30);
    await release(2);
    await expect.poll(() => key(page)).toBe(0);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card._sliderValue)).toBe(0);
    await release(-2);
    await expect.poll(() => key(page)).toBe(0);
    await release(-3);
    await expect.poll(() => key(page)).toBe(-3);
    // a real drag ends on the detent too: press on the track near NOW and let go
    const box = await page.locator('#mount > *').boundingBox();
    const xOf = (hours) => box.x + ((hours + 72) / 240) * box.width;
    await page.mouse.move(xOf(40), box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(xOf(10), box.y + box.height / 2, { steps: 5 });
    await page.mouse.move(xOf(1), box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect.poll(() => key(page), { timeout: 5000 }).toBe(0);
    await expectNoErrors(page);
});

test('a PLAY button runs the timeline: the key steps, the handle follows, and a touch on the slider stops it', async ({ page }) => {
    await mountCase(page, 'slider-timeline', { width: '900', height: '70' });
    await expect.poll(async () => (await labels(page)).includes('NOW'), { timeout: 10_000 }).toBe(true);
    const playing = () => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('time_test', 'time.offset_h.playing'));
    const button = await page.evaluateHandle(() => /** @type {any} */ (window).__mountExtra({
        type: 'custom:lcards-button', console: 'time_test', preset: 'lozenge',
        text: { name: { content: 'PLAY', show: true } },
        tap_action: { action: 'set-state', key: 'time.offset_h', play: 'toggle', step: 2, interval: 80, min: -72, max: 168, default: 0 },
    }));
    const tap = async () => { const box = await /** @type {any} */ (button).boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); };
    await tap();
    await expect.poll(playing, { timeout: 5000 }).toBe(true);
    await expect.poll(async () => (await key(page)) >= 6, { timeout: 5000 }).toBe(true);
    // the slider's handle is where the key is
    await expect.poll(async () => page.evaluate(() => /** @type {any} */ (window).__card._sliderValue === /** @type {any} */ (window).lcards.core.consoleStateService.get('time_test', 'time.offset_h'))).toBe(true);
    // a second tap stops it
    await tap();
    await expect.poll(playing, { timeout: 5000 }).toBe(false);
    const stopped = await key(page);
    await page.waitForTimeout(400);
    expect(await key(page)).toBe(stopped);
    // playing again, a press on the slider takes over
    await tap();
    await expect.poll(playing, { timeout: 5000 }).toBe(true);
    const box = await page.locator('#mount > *').first().boundingBox();
    await page.mouse.click(box.x + ((100 + 72) / 240) * box.width, box.y + box.height / 2);
    await expect.poll(playing, { timeout: 5000 }).toBe(false);
    const held = await key(page);
    expect(Math.abs(held - 100)).toBeLessThan(6);
    await page.waitForTimeout(400);
    expect(await key(page)).toBe(held);
    await expectNoErrors(page);
});

test('bands in lanes: each band lies in its own row across the track, and a bound from a console key moves with it', async ({ page }) => {
    const card = await mountCase(page, 'slider-timeline', { width: '600', height: '90' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', console: 'time_test', preset: 'timeline',
        control: { key: 'time.offset_h', min: -72, max: 168, step: 1, default: 0, detent: 0 },
        style: {
            ranges: [
                { min: -72, max: 0, lane: 1, color: 'var(--lcards-blue-medium)' },
                { min: 0, max: 48, lane: 2, color: 'var(--lcards-orange-medium)' },
                // (its colour follows a key too: the alert's severity)
                { min: '{console:alert.from_h}', max: '{console:alert.to_h}', lane: 3, color: { map_range: { key: 'alert.severity', 'above:2.5': '#ff0000', 'between:0.5:2.5': '#ffff00', default: '#808080' } } },
                { min: 100, max: 120, color: 'var(--lcards-gray-medium)' },
            ],
        },
    }));
    const bands = () => card.evaluate((el) => [...el.shadowRoot.querySelectorAll('rect.range-bg')].map((r) => {
        const b = r.getBoundingClientRect();
        const track = r.ownerSVGElement?.getBoundingClientRect() ?? b;
        return { lane: r.getAttribute('data-lane'), x: Math.round(b.x), w: Math.round(b.width), y: Math.round(b.y), h: Math.round(b.height), track: Math.round(track.height) };
    }));
    // the band on keys has no place until the keys have values: three bands
    await expect.poll(async () => (await bands()).length).toBe(3);
    const [observed, forecast, whole] = await bands();
    expect([observed.lane, forecast.lane, whole.lane]).toEqual(['1', '2', null]);
    // three lanes: each a third of the track high, one under the other; the band without a lane fills the track
    expect(Math.abs(observed.h - whole.h / 3)).toBeLessThanOrEqual(2);
    expect(Math.abs(forecast.h - whole.h / 3)).toBeLessThanOrEqual(2);
    expect(forecast.y).toBeGreaterThanOrEqual(observed.y + observed.h);
    expect(whole.y).toBe(observed.y);
    // along the track: observed ends where the forecast starts (now)
    expect(Math.abs(observed.x + observed.w - forecast.x)).toBeLessThanOrEqual(1);
    // the alert's band appears in the third lane once its keys have values, and moves with them
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('time_test', { 'alert.from_h': 6, 'alert.to_h': 30 }));
    await expect.poll(async () => (await bands()).find((b) => b.lane === '3')?.w ?? 0, { timeout: 5000 }).toBeGreaterThan(0);
    const alert = (await bands()).find((b) => b.lane === '3');
    expect(alert.y).toBeGreaterThanOrEqual(forecast.y + forecast.h);
    expect(alert.x).toBeGreaterThan(forecast.x);
    expect(alert.x + alert.w).toBeLessThan(forecast.x + forecast.w);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('time_test', { 'alert.to_h': 60 }));
    await expect.poll(async () => (await bands()).find((b) => b.lane === '3')?.w ?? 0, { timeout: 5000 }).toBeGreaterThan(alert.w + 10);
    // a band's colour follows a console key: the default while the key has no value, then the colour of the key's range
    const fill = () => card.evaluate((el) => el.shadowRoot.querySelector('rect.range-bg[data-lane="3"]')?.getAttribute('fill')?.toLowerCase());
    expect(await fill()).toBe('#808080');
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('time_test', { 'alert.severity': 3 }));
    await expect.poll(fill, { timeout: 5000 }).toBe('#ff0000');
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('time_test', { 'alert.severity': 1 }));
    await expect.poll(fill, { timeout: 5000 }).toBe('#ffff00');
    await expectNoErrors(page);
});

test('a span control: the range follows a console key; the value stays where the new range holds it, else it returns to now', async ({ page }) => {
    await page.clock.setFixedTime(SUNDAY_7);
    const card = await mountCase(page, 'slider-timeline-span', { width: '900', height: '70' });
    const overlay = card.locator('.horizontal-slider-overlay');
    const range = async () => [Number(await overlay.getAttribute('aria-valuemin')), Number(await overlay.getAttribute('aria-valuemax'))];
    const set = (values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('span_test', v), values);
    const offset = () => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('span_test', 'time.offset_h'));
    const shown = () => overlay.evaluate((el) => Number(el.getAttribute('aria-valuenow')));
    // no span picked yet: the default of each end
    await expect.poll(range, { timeout: 10_000 }).toEqual([-24, 48]);
    await expect.poll(async () => (await labels(page)).includes('NOW')).toBe(true);
    // ten days: two back, eight ahead (the ends glide there)
    await set({ 'time.span': '10d' });
    await expect.poll(range).toEqual([-48, 192]);
    await set({ 'time.offset_h': 100 });
    await expect.poll(shown).toBe(100);
    // three days: +100 h is no longer on the ruler, so the timeline returns to now (control.default)
    await set({ 'time.span': '3d' });
    await expect.poll(range).toEqual([-24, 48]);
    await expect.poll(offset).toBe(0);
    await expect.poll(shown).toBe(0);
    // a time both spans hold stays
    await set({ 'time.offset_h': 10 });
    await set({ 'time.span': '24h' });
    await expect.poll(range).toEqual([-6, 18]);
    expect(await offset()).toBe(10);
    await expect.poll(shown).toBe(10);
    // the badge stays on the handle and names its time: ten hours after 07:00 on Sunday
    const badge = card.locator('.drag-badge');
    await expect(badge).toHaveClass(/visible/);
    await expect(badge).toHaveText('SUN 27 17:00 · +10 H');
    const mid = async (/** @type {any} */ l) => { const b = await l.boundingBox(); return b.x + b.width / 2; };
    const track = await overlay.boundingBox();
    // (16 of the 24 hours along the track)
    expect(Math.abs((await mid(badge)) - (track.x + track.width * (16 / 24)))).toBeLessThan(6);
    // moved from elsewhere, it follows; at now it says so; at the end of the track it stays inside the card
    await set({ 'time.offset_h': 0 });
    await expect(badge).toHaveText('NOW');
    expect(Math.abs((await mid(badge)) - (track.x + track.width * (6 / 24)))).toBeLessThan(6);
    await set({ 'time.offset_h': 18 });
    await expect(badge).toHaveText('MON 28 01:00 · +18 H');
    const edge = await badge.boundingBox(), host = await card.boundingBox();
    expect(edge.x + edge.width).toBeLessThanOrEqual(host.x + host.width + 1);
    // position: above puts it over the track, not under it
    expect(edge.y + edge.height).toBeLessThanOrEqual(track.y + 1);
    await set({ 'time.offset_h': 10 });
    await expect(badge).toHaveText('SUN 27 17:00 · +10 H');
    // thin lanes under the marks, each named at its band's start; a band stops at the track's ends
    const lanes = await page.evaluate(() => {
        const root = /** @type {any} */ (window).__card.renderRoot;
        const box = (/** @type {Element} */ el) => ({ x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')), w: Number(el.getAttribute('width')), h: Number(el.getAttribute('height')) });
        return {
            bands: [...root.querySelectorAll('rect.range-bg[data-lane]')].map(box),
            names: [...root.querySelectorAll('text.lane-name')].map((t) => ({ text: t.textContent, lane: t.dataset.lane, x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')) })),
            track: Math.max(...[...root.querySelectorAll('line.clock-tick')].map((l) => Number(l.getAttribute('y2'))))
        };
    });
    expect(lanes.bands.map((b) => b.h)).toEqual([10, 10]);
    expect(lanes.bands[1].y - lanes.bands[0].y).toBe(12);
    expect(lanes.bands[0].x).toBe(0);
    // six of the 24 hours are behind now: observed ends where forecast starts, and forecast ends with the track
    expect(Math.abs(lanes.bands[0].w - track.width * (6 / 24))).toBeLessThan(2);
    expect(Math.abs(lanes.bands[1].x - lanes.bands[0].w)).toBeLessThan(1);
    expect(lanes.bands[1].x + lanes.bands[1].w).toBeLessThanOrEqual(track.width + 1);
    expect(lanes.names.map((n) => [n.text, n.lane])).toEqual([['OBSERVED', '1'], ['FORECAST', '2']]);
    // the forecast is hatched: slanted lines in its colour, in an outline; what was observed is solid
    const fills = await page.evaluate(() => [.../** @type {any} */ (window).__card.renderRoot.querySelectorAll('rect.range-bg[data-lane]')].map((r) => [r.hasAttribute('data-hatch'), /^url\(#lcards-band-hatch-\d+\)$/.test(r.getAttribute('fill')), !!r.getAttribute('stroke')]));
    expect(fills).toEqual([[false, false, false], [true, true, true]]);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card.renderRoot.querySelectorAll('pattern[id^="lcards-band-hatch-"]').length)).toBe(1);
    // the second band has an outline (border), inside its edge
    const border = await page.evaluate(() => [.../** @type {any} */ (window).__card.renderRoot.querySelectorAll('rect.range-band-border')].map((r) => ['y', 'height', 'stroke-width', 'fill'].map((a) => r.getAttribute(a))));
    expect(border).toEqual([[String(lanes.bands[1].y + 1), '8', '2', 'none']]);
    expect(lanes.names[1].x).toBeGreaterThan(lanes.bands[1].x);
    expect(Math.abs(lanes.names[1].y - (lanes.bands[1].y + 5))).toBeLessThan(1);
    // the ruler is drawn for the new range, on the clock: from 01:00 to 01:00, NOW at 07:00, one midnight
    const marks = await ruler(page);
    expect(marks.map((m) => m.text)).toEqual(['NOW', 'MON 28']);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card.renderRoot.querySelectorAll('line.clock-tick').length)).toBe(2);
    await expectNoErrors(page);
});
