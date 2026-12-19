/**
 * Dynamic values (src/core/bindings/dynamic-values.js): a card setting written as
 * { map_range } follows its entity. The descriptor is lifted out of the card's
 * config and its mapped value comes back as the lowest patch, so a rule on the
 * same setting wins, an entity with no number leaves the setting's default, and
 * taking the binding out of the config lets go.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const BIND = (output, extra = {}) => ({ map_range: { entity: 'sensor.demo_level', input: [0, 100], output, ...extra } });
const setLevel = (page, state) => page.evaluate((s) => window.__setState('sensor.demo_level', s), state);
/** A value at a path of the card's live config. */
const at = (page, path) => page.evaluate((p) => p.split('.').reduce((o, k) => o?.[k], /** @type {any} */ (window).__card.config), path);

const BUTTON = {
    type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', show_icon: true,
    text: { name: { content: 'LEVEL', show: true, font_size: BIND([10, 30]) } },
    icon_style: { rotation: BIND([0, 180]) },
    style: { border: { width: BIND([2, 12]) } },
};

test('button: bound settings follow the entity, and the descriptor never reaches the config the card draws from', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '50');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON);
    await expect.poll(() => at(page, 'style.border.width')).toBe(7);
    expect(await at(page, 'text.name.font_size')).toBe(20);
    expect(await at(page, 'icon_style.rotation')).toBe(90);
    await setLevel(page, '100');
    await expect.poll(() => at(page, 'style.border.width')).toBe(12);
    expect(await at(page, 'icon_style.rotation')).toBe(180);
    // nothing in the live config is a descriptor
    expect(JSON.stringify(await page.evaluate(() => /** @type {any} */ (window).__card.config))).not.toContain('map_range');
    await expectNoErrors(page);
});

test('button: the drawing changes with the bound value', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '0');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON);
    await expect.poll(() => at(page, 'style.border.width')).toBe(2);
    const svg = () => page.evaluate(async () => { const c = /** @type {any} */ (window).__card; await c.updateComplete; return c.shadowRoot.innerHTML; });
    const low = await svg();
    await setLevel(page, '100');
    await expect.poll(() => at(page, 'style.border.width')).toBe(12);
    await expect.poll(svg).not.toBe(low);
});

test('an entity with no number leaves the default; its number brings the value back', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, 'unavailable');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON);
    await page.waitForTimeout(600);
    expect(await at(page, 'icon_style.rotation')).toBeUndefined();
    await setLevel(page, '50');
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(90);
    await setLevel(page, 'unknown');
    await expect.poll(() => at(page, 'icon_style.rotation')).toBeUndefined();
    await expectNoErrors(page);
});

test('a rule on the same setting wins, and the bound value returns when the rule lets go', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '50');
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    // the rule targets the card by the id it registered with
    await page.evaluate((c) => window.__reconfigure({
        ...c,
        rules: [{ id: 'dyn-rule', when: { entity: 'light.demo', state: 'on' }, apply: { overlays: { [/** @type {any} */ (window).__card._overlayId]: { style: { border: { width: 25 } } } } } }],
    }), BUTTON);
    await expect.poll(() => at(page, 'style.border.width')).toBe(7);
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await expect.poll(() => at(page, 'style.border.width')).toBe(25);
    // the binding still moves underneath, the rule still wins
    await setLevel(page, '100');
    await page.waitForTimeout(300);
    expect(await at(page, 'style.border.width')).toBe(25);
    expect(await at(page, 'icon_style.rotation')).toBe(180);
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(() => at(page, 'style.border.width')).toBe(12);
    await expectNoErrors(page);
});

test('taking the binding out of the config lets go of its value', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '50');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON);
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(90);
    await page.evaluate((c) => window.__reconfigure({ ...c, icon_style: {} }), BUTTON);
    await expect.poll(() => at(page, 'icon_style.rotation')).toBeUndefined();
    expect(await at(page, 'style.border.width')).toBe(7);
    // a plain value in its place is used as written
    await page.evaluate((c) => window.__reconfigure({ ...c, icon_style: { rotation: 33 } }), BUTTON);
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(33);
});

test('the card entity is the default entity, and a reconnect keeps the binding working', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '25');
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-button', entity: 'sensor.demo_level', preset: 'lozenge',
        style: { border: { width: { map_range: { input: [0, 100], output: [0, 20] } } } },
    }));
    await expect.poll(() => at(page, 'style.border.width')).toBe(5);
    // Home Assistant moves cards by disconnecting and reconnecting them
    await page.evaluate(async () => { const c = /** @type {any} */ (window).__card; const parent = c.parentElement; c.remove(); await new Promise((r) => setTimeout(r, 50)); parent.appendChild(c); await c.updateComplete; });
    await setLevel(page, '50');
    await expect.poll(() => at(page, 'style.border.width')).toBe(10);
    await expectNoErrors(page);
});

test('a card without dynamic values keeps its config object and takes no patch', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const r = await page.evaluate(() => { const c = /** @type {any} */ (window).__card; return { specs: c._dynamicSpecs, patch: c._dynamicPatch, base: c._baseConfig, last: c._lastRulePatches }; });
    expect(r).toEqual({ specs: null, patch: null, base: null, last: null });
});

for (const [fixture, tag, config, path, low, high] of /** @type {const} */ ([
    ['elbow-colour', 'lcards-elbow', null, 'elbow.segment.bar_width', 40, 120],
    ['slider-gauge', 'lcards-slider', null, 'style.gauge.scale.tick_marks.major.interval', 5, 25],
    ['data-grid-data', 'lcards-data-grid', null, 'style.font_size', 12, 24],
    ['chart-line', 'lcards-chart', null, 'style.stroke.width', 1, 7],
])) {
    test(`${tag}: ${path} follows the entity`, async ({ page }) => {
        await mountCase(page, fixture, { width: '400', height: '300' });
        await setLevel(page, '0');
        await page.evaluate(({ path, low, high }) => {
            const cfg = JSON.parse(JSON.stringify(/** @type {any} */ (window).__card._rawConfig ?? /** @type {any} */ (window).__card.config));
            const keys = path.split('.');
            let node = cfg;
            for (const k of keys.slice(0, -1)) node = (node[k] ??= {});
            node[keys[keys.length - 1]] = { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: [low, high] } };
            return window.__reconfigure(cfg);
        }, { path, low, high });
        await expect.poll(() => at(page, path), { timeout: 10_000 }).toBe(low);
        // the drawing follows too, not only the config (2026-12-19: the elbow kept its
        // geometry from the time the config was set)
        const drawing = () => page.evaluate(async () => {
            const card = /** @type {any} */ (window).__card;
            await card.updateComplete;
            const parts = [];
            const walk = (/** @type {any} */ root) => {
                parts.push(root.innerHTML.replace(/data-render-time="\d+"/g, ''));
                for (const el of root.querySelectorAll('*')) {
                    if (el.tagName === 'CANVAS') parts.push(el.toDataURL());
                    if (el.shadowRoot) walk(el.shadowRoot);
                }
            };
            walk(card.shadowRoot);
            let h = 0;
            for (const ch of parts.join('|')) h = (h * 31 + ch.charCodeAt(0)) | 0;
            return h;
        });
        await page.waitForTimeout(600);
        const before = await drawing();
        await setLevel(page, '100');
        await expect.poll(() => at(page, path), { timeout: 10_000 }).toBe(high);
        await expect.poll(drawing, { timeout: 10_000 }).not.toBe(before);
    });
}

// 2026-12-19 (found in the dev Home Assistant): the button keeps its own snapshot of the
// user's text config; the descriptor reached it, and the followed size lost to the preset's
test('button: a followed font size is the size drawn, and no snapshot the card keeps holds a descriptor', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '0');
    await page.evaluate((c) => window.__reconfigure(c), BUTTON);
    const drawn = () => page.evaluate(async () => {
        const c = /** @type {any} */ (window).__card;
        await c.updateComplete;
        const el = [...c.shadowRoot.querySelectorAll('text')].find((t) => t.textContent.trim() === 'LEVEL');
        return el ? parseFloat(getComputedStyle(el).fontSize) : null;
    });
    await expect.poll(drawn, { timeout: 10_000 }).toBeCloseTo(10, 0);
    await setLevel(page, '100');
    await expect.poll(drawn, { timeout: 10_000 }).toBeCloseTo(30, 0);
    const held = await page.evaluate(() => {
        const c = /** @type {any} */ (window).__card;
        return Object.entries(c).filter(([k, v]) => k.startsWith('_raw') && k !== '_rawConfig' && v && typeof v === 'object' && JSON.stringify(v).includes('map_range')).map(([k]) => k);
    });
    expect(held).toEqual([]);
});
