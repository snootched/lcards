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

test('a setting written as map_range over a preset\'s object (a colour per state, a padding per side) follows as a whole', async ({ page }) => {
    // the lozenge preset has text.default.color per state and a text padding per side: the config
    // merge puts map_range beside the preset's keys
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '50');
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        text: { default: { color: BIND(['#000000', '#ffffff'], { smooth: 0 }) }, name: { content: 'LEVEL', show: true, padding: BIND([2, 30], { smooth: 0 }) } },
    });
    await expect.poll(() => at(page, 'text.name.padding')).toBe(16);
    expect(typeof await at(page, 'text.default.color')).toBe('string');
    const svg = () => page.evaluate(async () => { const c = /** @type {any} */ (window).__card; await c.updateComplete; return c.shadowRoot.innerHTML; });
    const mid = await svg();
    expect(mid).not.toContain('[object Object]');
    await setLevel(page, '100');
    await expect.poll(() => at(page, 'text.name.padding')).toBe(30);
    await expect.poll(svg).not.toBe(mid);
    // no number: the preset's own value is the default again
    await setLevel(page, 'unavailable');
    await expect.poll(async () => typeof await at(page, 'text.name.padding')).toBe('object');
    expect(typeof await at(page, 'text.default.color')).toBe('object');
    expect(JSON.stringify(await page.evaluate(() => /** @type {any} */ (window).__card.config))).not.toContain('map_range');
    await expectNoErrors(page);
});

test('an on/off entity counts as 1 and 0: a number steps between two values and a colour between two colours', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'sensor.demo_level', preset: 'lozenge', text: { name: { content: 'SWITCH', show: true } },
        style: { border: { width: { map_range: { entity: 'light.demo', input: [0, 1], output: [2, 10], smooth: 0 } } },
            card: { color: { background: { map_range: { entity: 'light.demo', input: [0, 1], output: ['#000000', '#ffffff'], smooth: 0 } } } } },
    });
    await expect.poll(() => at(page, 'style.border.width')).toBe(2);
    const off = await at(page, 'style.card.color.background');
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await expect.poll(() => at(page, 'style.border.width')).toBe(10);
    expect(await at(page, 'style.card.color.background')).not.toBe(off);
    // neither on nor off: the default again
    await page.evaluate(() => window.__setState('light.demo', 'unavailable'));
    await expect.poll(() => at(page, 'style.border.width')).not.toBe(10);
    expect(typeof await at(page, 'style.border.width')).not.toBe('object');
    // the card's own state_classification decides what counts as on
    await page.evaluate(() => window.__setState('light.demo', 'standby'));
    await expect.poll(() => at(page, 'style.border.width')).toBe(2);
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'sensor.demo_level', preset: 'lozenge', state_classification: { active: ['standby'] },
        style: { border: { width: { map_range: { entity: 'light.demo', input: [0, 1], output: [2, 10], smooth: 0 } } } },
    });
    await expect.poll(() => at(page, 'style.border.width')).toBe(10);
    await expectNoErrors(page);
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
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(180);
    expect(await at(page, 'style.border.width')).toBe(25);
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
    // (the value it had is the value it has, with no change of the entity: a view left and returned to)
    await expect.poll(() => at(page, 'style.border.width')).toBe(5);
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
    // (the card's entity is on, so its state is active)
    ['one state of a state map', { active: BIND(['#000000', '#ffffff']), default: '#ff0000' }],
])) {
    test(`button: a background colour follows the entity (${name})`, async ({ page }) => {
        await mountCase(page, 'button-lozenge');
        await setLevel(page, '50');
        // (with an entity: this test used to pass without one only because the card kept the
        // fixture's entity after a config that had none, fixed 2026-12-25)
        await page.evaluate(() => window.__setState('light.demo', 'on'));
        await page.evaluate((c) => window.__reconfigure(c), {
            type: 'custom:lcards-button', preset: 'lozenge', entity: 'light.demo',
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

test('smooth: a followed number glides to its new value; smooth 0 steps; the first value is set at once', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '0');
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', show_icon: true,
        text: { name: { content: 'LEVEL', show: true } },
        icon_style: { rotation: BIND([0, 180], { smooth: 0 }) },
        style: { border: { width: BIND([0, 100], { smooth: 1500 }) } },
    });
    await expect.poll(() => at(page, 'icon_style.rotation')).toBe(0);
    expect(await at(page, 'style.border.width')).toBe(0);
    // sample the two settings on every frame for a while after the change
    const seen = await page.evaluate(async () => {
        const card = /** @type {any} */ (window).__card;
        window.__setState('sensor.demo_level', '100');
        const out = [];
        const start = performance.now();
        while (performance.now() - start < 700) {
            await new Promise((r) => requestAnimationFrame(r));
            out.push([card.config.style?.border?.width, card.config.icon_style?.rotation]);
        }
        return out;
    });
    const widths = seen.map((s) => s[0]);
    const between = widths.filter((w) => w > 0 && w < 100);
    expect(between.length, 'values on the way').toBeGreaterThan(5);
    expect(widths.every((w, i) => i === 0 || w >= widths[i - 1]), 'never goes back').toBe(true);
    expect(widths.at(-1)).toBeLessThan(100);
    // smooth 0: at the new value as soon as it changes at all
    expect(seen.map((s) => s[1]).filter((r) => r !== 0 && r !== 180)).toEqual([]);
    await expect.poll(() => at(page, 'style.border.width'), { timeout: 4000 }).toBe(100);
    await expectNoErrors(page);
});

test('smooth: with reduced motion on, a followed number steps', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '0');
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        text: { name: { content: 'LEVEL', show: true } }, style: { border: { width: BIND([0, 100], { smooth: 1500 }) } },
    });
    await expect.poll(() => at(page, 'style.border.width')).toBe(0);
    const seen = await page.evaluate(async () => {
        const card = /** @type {any} */ (window).__card;
        window.__setState('sensor.demo_level', '100');
        const out = [];
        for (let i = 0; i < 20; i++) { await new Promise((r) => requestAnimationFrame(r)); out.push(card.config.style?.border?.width); }
        return out;
    });
    expect(seen.filter((w) => w !== 0 && w !== 100)).toEqual([]);
    expect(seen.at(-1)).toBe(100);
});

// A glide redraws the card on every frame: it must not disturb what else runs on it.
const PULSE = [{ trigger: 'on_load', preset: 'pulse', duration: 2000, loop: true, alternate: true }];
const GLIDE_CARDS = {
    button: {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', show_icon: true, height: 120,
        text: { name: { content: '[[[ return "LEVEL " + entity.state ]]]', show: true, font_size: BIND([10, 40], { smooth: 1000 }) } },
        style: { border: { width: BIND([0, 20], { smooth: 1000 }) } },
        background_animation: [{ preset: 'grid', config: { scroll_speed_x: 40 } }],
        animations: PULSE,
    },
    elbow: {
        type: 'custom:lcards-elbow', entity: 'light.demo', elbow: { type: 'header-left', segment: { bar_width: BIND([40, 160], { smooth: 1000 }), bar_height: 24 } },
        text: { name: { content: 'BAR', show: true } }, animations: PULSE,
    },
    slider: {
        type: 'custom:lcards-slider', entity: 'input_number.demo', preset: 'pills-basic',
        style: { track: { segments: { gap: BIND([1, 12], { smooth: 1000 }) } } }, animations: PULSE,
    },
};
for (const [name, config] of Object.entries(GLIDE_CARDS)) {
    test(`smooth, ${name}: a looping animation, the background effect and the text carry on through a glide`, async ({ page }) => {
        await mountCase(page, 'button-lozenge', { height: '200' });
        await setLevel(page, '0');
        await page.evaluate((c) => window.__reconfigure(c), config);
        await page.waitForTimeout(1200);
        const seen = await page.evaluate(async () => {
            const card = /** @type {any} */ (document.querySelector('#mount > *'));
            const root = card.shadowRoot;
            let passes = 0;
            const orig = card.processTemplate.bind(card);
            card.processTemplate = (...a) => { passes++; return orig(...a); };
            let renders = 0;
            const updated = card.updated.bind(card);
            card.updated = (...a) => { renders++; return updated(...a); };
            const first = { anim: null, target: null, canvas: root.querySelector('canvas'), bg: card._backgroundRenderer };
            const out = { frames: 0, instances: new Set(), sameAnim: true, sameTarget: true, connected: true, backwards: 0, badText: 0, sameCanvas: true, sameBg: true, brightness: new Set() };
            let last = -1;
            window.__setState('sensor.demo_level', '100');
            const start = performance.now();
            while (performance.now() - start < 1300) {
                await new Promise((r) => requestAnimationFrame(r));
                out.frames++;
                const scope = [...window.lcards.core.animationManager.scopes.entries()].find(([k]) => k.includes(card._cardGuid))?.[1];
                const inst = scope ? [...scope.runningInstances.values()].flat() : [];
                out.instances.add(inst.length);
                const a = inst[0] ? (inst[0].animation ?? inst[0].instance ?? inst[0]) : null;
                const target = a?.targets?.[0] ?? null;
                first.anim ??= a; first.target ??= target;
                if (a !== first.anim) out.sameAnim = false;
                if (target !== first.target) out.sameTarget = false;
                if (!target?.isConnected) out.connected = false;
                if (a && a.currentTime < last) out.backwards++;
                last = a ? a.currentTime : last;
                if (target) out.brightness.add(getComputedStyle(target).filter);
                if ([...root.querySelectorAll('text')].some((x) => x.textContent.trim() === '' || x.textContent.includes('[[['))) out.badText++;
                if (root.querySelector('canvas') !== first.canvas) out.sameCanvas = false;
                if (card._backgroundRenderer !== first.bg) out.sameBg = false;
            }
            return { ...out, instances: [...out.instances], brightness: out.brightness.size, passes, renders };
        });
        expect(seen.renders, 'the glide did redraw the card').toBeGreaterThan(10);
        expect(seen.instances, 'one animation, all the way').toEqual([1]);
        expect(seen.sameAnim && seen.sameTarget && seen.connected, 'the same animation on the same element').toBe(true);
        expect(seen.backwards, 'its clock never went back (no restart)').toBe(0);
        expect(seen.brightness, 'and it kept moving').toBeGreaterThan(10);
        expect(seen.badText).toBe(0);
        expect(seen.sameCanvas && seen.sameBg, 'the background effect was not rebuilt').toBe(true);
        // a number moving frame by frame is not a reason to work the text out again
        expect(seen.passes).toBeLessThan(8);
        await expectNoErrors(page);
    });
}

// when: an on/off setting follows a condition
const WHEN = (cond) => ({ when: { entity: 'sensor.demo_level', ...cond } });
/** A hash of what the card draws (its DOM and canvases). */
const drawingOf = (page, canvasOnly = false) => page.evaluate(async (canvasOnly) => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    await card.updateComplete;
    await new Promise((r) => setTimeout(r, 400));
    const parts = [];
    const walk = (/** @type {any} */ root) => {
        if (!canvasOnly) parts.push(root.innerHTML.replace(/data-render-time="\d+"/g, ''));
        for (const el of root.querySelectorAll('*')) { if (el.tagName === 'CANVAS') parts.push(el.toDataURL()); if (el.shadowRoot) walk(el.shadowRoot); }
    };
    walk(card.shadowRoot);
    let h = 0;
    for (const ch of parts.join('|')) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return h;
}, canvasOnly);

test('when, button: the icon and a text field show while the condition holds; a rule wins; no number is off', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '10');
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await page.evaluate((c) => window.__reconfigure({
        ...c,
        rules: [{ id: 'when-rule', when: { entity: 'light.demo', state: 'on' }, apply: { overlays: { [/** @type {any} */ (window).__card._overlayId]: { show_icon: true } } } }],
    }), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', icon: 'mdi:alert',
        show_icon: WHEN({ above: 50 }),
        text: { name: { content: 'NAME', show: true }, warn: { content: 'TOO HOT', show: WHEN({ above: 20, below: 80 }) }, flag: { content: 'FLAG', show: "[[[ return states['sensor.demo_level'].state === '60' ]]]" } },
        triggers_update: ['sensor.demo_level'],
    });
    const texts = () => page.evaluate(async () => { const c = /** @type {any} */ (window).__card; await c.updateComplete; return [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.trim()).filter(Boolean); });
    const hasIcon = () => page.evaluate(async () => { const c = /** @type {any} */ (window).__card; await c.updateComplete; return !!c.shadowRoot.querySelector('ha-icon, ha-state-icon, .button-icon, [class*="icon"]'); });
    await expect.poll(() => at(page, 'show_icon')).toBe(false);
    expect(await at(page, 'text.warn.show')).toBe(false);
    await expect.poll(texts).toEqual(['NAME']);
    const iconOff = await hasIcon();
    await setLevel(page, '60');
    await expect.poll(() => at(page, 'show_icon')).toBe(true);
    expect(await at(page, 'text.warn.show')).toBe(true);
    await expect.poll(() => at(page, 'text.flag.show')).toBe(true);
    await expect.poll(async () => (await texts()).sort()).toEqual(['FLAG', 'NAME', 'TOO HOT']);
    expect(await hasIcon(), 'the icon is drawn').toBe(true);
    expect(iconOff, 'and was not before').toBe(false);
    await setLevel(page, '90');
    await expect.poll(async () => (await texts()).sort()).toEqual(['NAME']);
    expect(await at(page, 'show_icon')).toBe(true);
    // no number: a numeric comparison does not hold
    await setLevel(page, 'unavailable');
    await expect.poll(() => at(page, 'show_icon')).toBe(false);
    // a rule on the same setting wins
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await expect.poll(() => at(page, 'show_icon')).toBe(true);
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(() => at(page, 'show_icon')).toBe(false);
    expect(JSON.stringify(await page.evaluate(() => /** @type {any} */ (window).__card.config))).not.toContain('"when":{"entity":"sensor.demo_level"');
    await expectNoErrors(page);
});

for (const [fixture, tag, path] of /** @type {const} */ ([
    ['slider-gauge', 'lcards-slider', 'style.gauge.scale.labels.enabled'],
    ['slider-gauge', 'lcards-slider', 'style.gauge.scale.tick_marks.minor.enabled'],
    ['chart-line', 'lcards-chart', 'style.grid.show'],
    ['chart-line', 'lcards-chart', 'style.legend.show'],
])) {
    test(`when, ${tag}: ${path} follows the condition, and the drawing with it`, async ({ page }) => {
        await mountCase(page, fixture, { width: '400', height: '300' });
        await setLevel(page, '0');
        await page.evaluate(({ path }) => {
            const cfg = JSON.parse(JSON.stringify(/** @type {any} */ (window).__card._rawConfig ?? /** @type {any} */ (window).__card.config));
            const keys = path.split('.');
            let node = cfg;
            for (const k of keys.slice(0, -1)) node = (node[k] ??= {});
            node[keys[keys.length - 1]] = { when: { entity: 'sensor.demo_level', above: 50 } };
            return window.__reconfigure(cfg);
        }, { path });
        await expect.poll(() => at(page, path), { timeout: 10_000 }).toBe(false);
        // (a chart: its canvas only; the markup around it carries an instance id that changes on a redraw)
        // the baseline once the drawing holds still (a chart draws itself in)
        let off = await drawingOf(page, tag === 'lcards-chart');
        for (let i = 0; i < 12; i++) {
            const again = await drawingOf(page, tag === 'lcards-chart');
            if (again === off) break;
            off = again;
        }
        await setLevel(page, '100');
        await expect.poll(() => at(page, path)).toBe(true);
        await expect.poll(() => drawingOf(page, tag === 'lcards-chart'), { timeout: 10_000 }).not.toBe(off);
        await setLevel(page, '0');
        await expect.poll(() => at(page, path)).toBe(false);
        // and back to what it drew before
        await expect.poll(() => drawingOf(page, tag === 'lcards-chart'), { timeout: 10_000 }).toBe(off);
        await expectNoErrors(page);
    });
}

test('smooth: a followed colour glides along its blend, and smooth 0 steps', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '0');
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        text: { name: { content: 'LEVEL', show: true } },
        style: { card: { color: { background: BIND(['#000000', '#ffffff'], { smooth: 1200 }) } }, border: { color: BIND(['#000000', '#ffffff'], { smooth: 0 }), width: 4 } },
    });
    await expect.poll(() => at(page, 'style.card.color.background')).toBe('#000000');
    const seen = await page.evaluate(async () => {
        const card = /** @type {any} */ (window).__card;
        window.__setState('sensor.demo_level', '100');
        const out = [];
        const start = performance.now();
        while (performance.now() - start < 600) {
            await new Promise((r) => requestAnimationFrame(r));
            out.push([card.config.style?.card?.color?.background, card.config.style?.border?.color]);
        }
        return out;
    });
    // the share of the first colour in each blend on the way: falling, never back up
    const shares = seen.map((s) => /^color-mix\(in srgb, #000000 ([\d.]+)%, #ffffff\)$/.exec(s[0])?.[1]).filter(Boolean).map(Number);
    expect(shares.length, 'blends on the way').toBeGreaterThan(5);
    expect(shares.every((v, i) => i === 0 || v <= shares[i - 1])).toBe(true);
    expect(seen.at(-1)[0]).not.toBe('#ffffff');
    // smooth 0: the border colour is the old or the new one, nothing between
    expect(seen.map((s) => s[1]).filter((c) => c !== '#000000' && c !== '#ffffff')).toEqual([]);
    await expect.poll(() => at(page, 'style.card.color.background'), { timeout: 4000 }).toBe('#ffffff');
    await expectNoErrors(page);
});

test('when, slider: control.locked follows a condition; a slider on a sensor stays read-only whatever it says', async ({ page }) => {
    await mountCase(page, 'slider-gauge');
    await setLevel(page, '0');
    const base = await page.evaluate(() => JSON.parse(JSON.stringify(/** @type {any} */ (window).__card._rawConfig ?? /** @type {any} */ (window).__card.config)));
    const locked = () => page.evaluate(async () => { const c = /** @type {any} */ (window).__card; await c.updateComplete; return c._controlConfig.locked; });
    // an entity the slider can set: locked while the level is above 50
    await page.evaluate((c) => window.__reconfigure(c), { ...base, entity: 'input_number.demo', control: { ...(base.control ?? {}), locked: WHEN({ above: 50 }) } });
    await expect.poll(() => at(page, 'control.locked')).toBe(false);
    expect(await locked()).toBe(false);
    await setLevel(page, '80');
    await expect.poll(locked).toBe(true);
    await setLevel(page, '10');
    await expect.poll(locked).toBe(false);
    // a sensor: nothing to set, read-only even while the condition says unlocked
    await page.evaluate((c) => window.__reconfigure(c), { ...base, entity: 'sensor.demo_level', control: { ...(base.control ?? {}), locked: WHEN({ above: 50 }) } });
    await expect.poll(() => at(page, 'control.locked')).toBe(false);
    expect(await locked()).toBe(true);
    await expectNoErrors(page);
});

for (const [name, fixture, config, path] of /** @type {const} */ ([
    ['elbow inner ring side', 'elbow-frame', { type: 'custom:lcards-elbow', entity: 'light.demo', elbow: { type: 'frame', style: 'segmented', frame: { segments: { inner_frame: { top: { enabled: WHEN({ above: 50 }) } } } } } }, 'elbow.frame.segments.inner_frame.top.enabled'],
    ['slider demo component grid', 'slider-gauge', { type: 'custom:lcards-slider', entity: 'input_number.demo', component: 'demo', show_animation: false, show_grid: WHEN({ above: 50 }) }, 'show_grid'],
    ['slider demo component decorations', 'slider-gauge', { type: 'custom:lcards-slider', entity: 'input_number.demo', component: 'demo', show_animation: false, show_decorations: WHEN({ above: 50 }) }, 'show_decorations'],
])) {
    test(`when, ${name}: ${path} follows the condition, and the drawing with it`, async ({ page }) => {
        await mountCase(page, fixture, { width: '400', height: '300' });
        await setLevel(page, '0');
        await page.evaluate((c) => window.__reconfigure(c), config);
        await expect.poll(() => at(page, path), { timeout: 10_000 }).toBe(false);
        const off = await drawingOf(page);
        await setLevel(page, '100');
        await expect.poll(() => at(page, path)).toBe(true);
        await expect.poll(() => drawingOf(page), { timeout: 10_000 }).not.toBe(off);
        await setLevel(page, '0');
        await expect.poll(() => drawingOf(page), { timeout: 10_000 }).toBe(off);
        await expectNoErrors(page);
    });
}

test('slider: a component keeps its pills the same way round through a style pass (auto and vertical components)', async ({ page }) => {
    await mountCase(page, 'slider-gauge', { width: '400', height: '300' });
    const pill = () => page.evaluate(async () => {
        const c = /** @type {any} */ (window).__card;
        await c.updateComplete;
        await new Promise((r) => setTimeout(r, 400));
        const p = c.shadowRoot.querySelector('#pill-0');
        return { width: Number(p?.getAttribute('width')), height: Number(p?.getAttribute('height')) };
    });
    for (const component of ['demo', 'picard']) {
        await page.evaluate((c) => window.__reconfigure(c), { type: 'custom:lcards-slider', entity: 'input_number.demo', component, show_animation: false });
        const first = await pill();
        // the pills of an upright track lie across it
        expect(first.width, component).toBeGreaterThan(first.height);
        await page.evaluate(() => { const c = /** @type {any} */ (window).__card; c._resolveSliderStyleSync(); c._updateEntityContext(); c.requestUpdate(); });
        expect(await pill(), `${component}: the same after a style pass`).toEqual(first);
    }
    await expectNoErrors(page);
});

// The parts of a drawing: a component's (the D-pad) or a custom SVG's segments and groups
const painted = (page, id, prop) => page.evaluate(async ({ id, prop }) => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    await card.updateComplete;
    await new Promise((r) => setTimeout(r, 150));
    const el = card.shadowRoot.querySelector(`.button-bg-svg svg [id="${id}"]`);
    return el ? getComputedStyle(el)[prop] : null;
}, { id, prop });

test('a part of a drawing follows the entity: a D-pad segment\'s colour, a group\'s opacity, and a custom SVG part; the part is painted again on each change', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '0');
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'sensor.demo_level', component: 'dpad',
        dpad: {
            segments: { up: { style: { fill: BIND(['#0000ff', '#ff0000'], { smooth: 0 }) } }, down: { style: { fill: { default: BIND(['#0000ff', '#ff0000'], { smooth: 0 }) } } } },
            groups: { sides: { segments: ['left', 'right'], style: { opacity: BIND([0.2, 1], { smooth: 0 }) } } },
        },
    });
    await expect.poll(() => painted(page, 'up', 'fill')).toBe('rgb(0, 0, 255)');
    expect(await painted(page, 'down', 'fill')).toBe('rgb(0, 0, 255)');
    expect(Number(await painted(page, 'left', 'opacity'))).toBeCloseTo(0.2, 2);
    // no descriptor in the config the card draws from
    expect(JSON.stringify(await at(page, 'dpad'))).not.toContain('map_range');
    await setLevel(page, '100');
    await expect.poll(() => painted(page, 'up', 'fill')).toBe('rgb(255, 0, 0)');
    expect(await painted(page, 'down', 'fill')).toBe('rgb(255, 0, 0)');
    expect(Number(await painted(page, 'right', 'opacity'))).toBeCloseTo(1, 2);
    // no number: the part's own colour again (not the last followed one)
    await setLevel(page, 'unavailable');
    await expect.poll(async () => ['rgb(255, 0, 0)', 'rgb(0, 0, 255)'].includes(await painted(page, 'up', 'fill'))).toBe(false);
    await setLevel(page, '100');
    await expect.poll(() => painted(page, 'up', 'fill')).toBe('rgb(255, 0, 0)');

    // a custom SVG: a part's stroke width and a group's fill
    await page.evaluate((c) => window.__reconfigure(c), {
        type: 'custom:lcards-button', entity: 'sensor.demo_level',
        svg: {
            content: '<svg viewBox="0 0 100 40"><rect id="a" x="0" width="45" height="40" fill="#888"/><rect id="b" x="55" width="45" height="40" fill="#888"/></svg>',
            segments: { a: { style: { stroke: '#ffffff', 'stroke-width': BIND([1, 9], { smooth: 0 }) } } },
            groups: { both: { segments: ['a', 'b'], style: { fill: BIND(['#0000ff', '#ff0000'], { smooth: 0 }) } } },
        },
    });
    await expect.poll(() => painted(page, 'a', 'strokeWidth')).toBe('9px');
    expect(await painted(page, 'b', 'fill')).toBe('rgb(255, 0, 0)');
    await setLevel(page, '0');
    await expect.poll(() => painted(page, 'a', 'strokeWidth')).toBe('1px');
    expect(await painted(page, 'b', 'fill')).toBe('rgb(0, 0, 255)');
    await expectNoErrors(page);
});

test('a rule on a part of a drawing reaches it, and wins over a followed value', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setLevel(page, '100');
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await page.evaluate((c) => window.__reconfigure({
        ...c,
        rules: [{ id: 'part-rule', when: { entity: 'light.demo', state: 'on' }, apply: { overlays: { [/** @type {any} */ (window).__card._overlayId]: { dpad: { segments: { up: { style: { fill: '#00ff00' } } } } } } } }],
    }), {
        type: 'custom:lcards-button', entity: 'sensor.demo_level', component: 'dpad',
        dpad: { segments: { up: { style: { fill: BIND(['#0000ff', '#ff0000'], { smooth: 0 }) } } } },
    });
    await expect.poll(() => painted(page, 'up', 'fill')).toBe('rgb(255, 0, 0)');
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await expect.poll(() => painted(page, 'up', 'fill')).toBe('rgb(0, 255, 0)');
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(() => painted(page, 'up', 'fill')).toBe('rgb(255, 0, 0)');
    await expectNoErrors(page);
});
