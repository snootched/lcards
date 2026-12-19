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

// Colours: a colour setting follows an entity as a blend of two colours, and so
// does one state's colour inside a state map
for (const [name, background] of /** @type {const} */ ([
    ['the whole colour', BIND(['#000000', '#ffffff'])],
    // (a button without an entity counts as active)
    ['one state of a state map', { active: BIND(['#000000', '#ffffff']), default: '#ff0000' }],
])) {
    test(`button: a background colour follows the entity (${name})`, async ({ page }) => {
        await mountCase(page, 'button-lozenge');
        await setLevel(page, '50');
        await page.evaluate((c) => window.__reconfigure(c), {
            type: 'custom:lcards-button', preset: 'lozenge',
            text: { name: { content: 'TINT', show: true } },
            style: { card: { color: { background } } },
        });
        const fills = () => page.evaluate(async () => {
            const c = /** @type {any} */ (window).__card;
            await c.updateComplete;
            return [...c.shadowRoot.querySelectorAll('path, rect')].map((el) => getComputedStyle(el).fill);
        });
        // a CSS blend (Chromium reports color-mix() as color(srgb ...))
        await expect.poll(fills, { timeout: 10_000 }).toContain('color(srgb 0.5 0.5 0.5)');
        await setLevel(page, '100');
        await expect.poll(fills, { timeout: 10_000 }).toContain('rgb(255, 255, 255)');
        await setLevel(page, 'unavailable');
        await expect.poll(fills, { timeout: 10_000 }).not.toContain('rgb(255, 255, 255)');
        await expectNoErrors(page);
    });
}

// A card that writes concrete colours (SVG attributes) resolves the blend, CSS variables included
test('elbow: a segment colour follows the entity between a colour and a CSS variable', async ({ page }) => {
    await mountCase(page, 'elbow-colour', { width: '400', height: '300' });
    await setLevel(page, '0');
    await page.evaluate((color) => {
        const cfg = JSON.parse(JSON.stringify(/** @type {any} */ (window).__card._rawConfig ?? /** @type {any} */ (window).__card.config));
        cfg.elbow.segment.color = color;
        return window.__reconfigure(cfg);
    }, BIND(['#000000', 'var(--test-orange)']));
    const fill = () => page.evaluate(async () => {
        const c = /** @type {any} */ (window).__card;
        await c.updateComplete;
        return getComputedStyle(c.shadowRoot.querySelector('path.elbow-bg')).fill;
    });
    await expect.poll(fill, { timeout: 10_000 }).toBe('rgb(0, 0, 0)');
    await setLevel(page, '100');
    const orange = await page.evaluate(() => { const d = document.createElement('div'); d.style.color = 'var(--test-orange)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; });
    await expect.poll(fill, { timeout: 10_000 }).toBe(orange);
    await setLevel(page, '50');
    await expect.poll(fill, { timeout: 10_000 }).not.toBe(orange);
    expect(await fill()).not.toBe('rgb(0, 0, 0)');
    await expectNoErrors(page);
});

// The chart redraws whole on a followed value: a burst of changes costs few redraws,
// and the last value is the one that stays
test('chart: a burst of changes is taken a few times, and ends on the last value', async ({ page }) => {
    await mountCase(page, 'chart-line', { width: '400', height: '300' });
    await setLevel(page, '0');
    await page.evaluate(() => {
        const cfg = JSON.parse(JSON.stringify(/** @type {any} */ (window).__card._rawConfig ?? /** @type {any} */ (window).__card.config));
        cfg.style = { ...cfg.style, stroke: { ...cfg.style?.stroke, width: { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: [1, 9] } } } };
        return window.__reconfigure(cfg);
    });
    await expect.poll(() => at(page, 'style.stroke.width'), { timeout: 10_000 }).toBe(1);
    await page.waitForTimeout(400);
    const applied = await page.evaluate(async () => {
        const card = /** @type {any} */ (window).__card;
        let n = 0;
        const original = card._onRulePatchesChanged.bind(card);
        card._onRulePatchesChanged = () => { n++; return original(); };
        for (let i = 1; i <= 20; i++) {
            /** @type {any} */ (window).__setState('sensor.demo_level', String(i * 5));
            await new Promise((r) => setTimeout(r, 10));
        }
        await new Promise((r) => setTimeout(r, 500));
        return n;
    });
    expect(applied).toBeGreaterThanOrEqual(1);
    expect(applied).toBeLessThanOrEqual(4);
    expect(await at(page, 'style.stroke.width')).toBe(9);
});

test('a JavaScript template on a number setting follows the entity; a rule still wins and a bad result leaves the default', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', show_icon: true,
        text: { name: { content: '[[[ return entity.state.toUpperCase() ]]]', show: true } },
        icon_style: { rotation: "[[[ return entity.state === 'on' ? 90 : 0 ]]]", size: '[[[ return "not a number" ]]]' },
        style: { border: { width: "[[[ return entity.state === 'on' ? 8 : 2 ]]]" } },
    });
    await expect.poll(() => at(page, 'style.border.width')).toBe(8);
    expect(await at(page, 'icon_style.rotation')).toBe(90);
    expect(await at(page, 'icon_style.size')).toBeUndefined();
    // a text template is not a setting that follows: it stays where it was
    expect(await at(page, 'text.name.content')).toContain('[[[');
    const drawn = () => page.evaluate(async () => { const c = /** @type {any} */ (window).__card; await c.updateComplete; return c.shadowRoot.innerHTML; });
    const on = await drawn();
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(() => at(page, 'style.border.width')).toBe(2);
    expect(await at(page, 'icon_style.rotation')).toBe(0);
    await expect.poll(drawn).not.toBe(on);
    await expectNoErrors(page);
});
