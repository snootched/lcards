/**
 * The editors' "Follow an entity" control (src/editor/components/shared/follow-entity-field.js):
 * a number or colour field that can follow an entity has a link button; while it
 * follows, the field is a panel that edits the map_range in the config and leaves
 * keys it does not know alone.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const mountEditor = (page, tag, config) => page.evaluate(async ({ tag, config }) => {
    const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const editor = /** @type {any} */ (await customElements.get(tag).getConfigElement());
    editor.hass = window.__hass;
    editor.setConfig(freeze(structuredClone(config)));
    const host = document.createElement('div');
    host.attachShadow({ mode: 'open' }).appendChild(editor);
    document.body.appendChild(host);
    await editor.updateComplete;
    window.__editor = editor;
    // Home Assistant's card dialog hands every config the editor reports back to it through
    // setConfig, after an await (hui-element-editor's _updateConfigElement). A write made in two
    // steps (remove, then set) is undone by the hand-back of the first step unless the editor
    // knows it is the older state. Without this the tests pass on edits the real dialog loses.
    let value = config;
    editor.addEventListener('config-changed', (e) => {
        value = freeze(structuredClone(e.detail.config));
        (async () => { await Promise.resolve(); await Promise.resolve(); editor.setConfig(value); })();
    });
    // every element under the editor, shadow roots included
    window.__deep = (selector) => {
        const out = [];
        const walk = (root) => { for (const el of root.querySelectorAll('*')) { if (el.matches(selector)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
        walk(editor.shadowRoot);
        return out;
    };
}, { tag, config });

const at = (page, path) => page.evaluate((p) => p.split('.').reduce((o, k) => o?.[k], window.__editor.config), path);
const settle = (page) => page.evaluate(async () => { await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 50)); await window.__editor.updateComplete; });

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge');
});

test('button editor: a field links to an entity, its panel edits the map_range, and unlink takes it out', async ({ page }) => {
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge' });
    const paths = await page.evaluate(() => window.__deep('[data-follow-link]').map((el) => el.getAttribute('data-follow-link')));
    expect(paths.length).toBeGreaterThan(0);
    const path = paths[0];

    await page.evaluate((p) => window.__deep(`[data-follow-link="${p}"]`)[0].click(), path);
    await settle(page);
    const linked = await at(page, path);
    expect(Object.keys(linked)).toEqual(['map_range']);
    expect(linked.map_range.input).toEqual([0, 100]);
    expect(linked.map_range.output).toHaveLength(2);
    // the field is the panel now: no link button for it, an unlink button instead
    expect(await page.evaluate((p) => window.__deep(`[data-follow-link="${p}"]`).length, path)).toBe(0);
    expect(await page.evaluate((p) => window.__deep(`lcards-form-section[data-follow="${p}"]`).length, path)).toBe(1);

    const change = (key, value) => page.evaluate(({ p, key, value }) =>
        // (typed fields are ha-input and write on change; pickers and switches fire value-changed)
        ((el, value) => { if (el.tagName === 'HA-INPUT') { el.value = String(value); el.dispatchEvent(new Event('change')); } else el.dispatchEvent(new CustomEvent('value-changed', { detail: { value } })); })(window.__deep(`[data-follow-key="${p}~${key}"]`)[0], value), { p: path, key, value });
    await change('entity', 'sensor.demo_level');
    await settle(page);
    await change('input1', 50);
    await settle(page);
    await change('clamp', false);
    await settle(page);
    const edited = (await at(page, path)).map_range;
    expect(edited.entity).toBe('sensor.demo_level');
    expect(edited.input).toEqual([0, 50]);
    expect(edited.clamp).toBe(false);
    await change('clamp', true);
    await settle(page);
    expect((await at(page, path)).map_range.clamp).toBeUndefined();

    await page.evaluate((p) => window.__deep(`[data-follow-unlink="${p}"]`)[0].click(), path);
    await settle(page);
    expect(await at(page, path)).toBeUndefined();
    expect(await page.evaluate((p) => window.__deep(`[data-follow-link="${p}"]`).length, path)).toBe(1);
    await expectNoErrors(page);
});

// (since 2026-12-21 any other key is a value per state, so the panel shows By state for it: an
// unknown word is no longer kept as is in the Range fields; the checker warns about a near miss)
test('a map_range written in YAML is edited in the shape it has (entity_id stays)', async ({ page }) => {
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge' });
    const path = await page.evaluate(() => window.__deep('[data-follow-link]')[0].getAttribute('data-follow-link'));
    await page.evaluate((p) => window.__editor._setConfigValue(p, { map_range: { entity_id: 'sensor.demo_level', input: [0, 100], output: [1, 5] } }), path);
    await settle(page);
    await page.evaluate((p) => window.__deep(`[data-follow-key="${p}~entity"]`)[0].dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'light.demo' } })), path);
    await settle(page);
    await page.evaluate((p) => ((el, value) => { if (el.tagName === 'HA-INPUT') { el.value = String(value); el.dispatchEvent(new Event('change')); } else el.dispatchEvent(new CustomEvent('value-changed', { detail: { value } })); })(window.__deep(`[data-follow-key="${p}~output1"]`)[0], 9), path);
    await settle(page);
    // (the light is on or off, so picking it also writes the off-to-on range)
    expect((await at(page, path)).map_range).toEqual({ entity_id: 'light.demo', input: [0, 1], output: [1, 9] });
});

for (const [tag, config] of /** @type {const} */ ([
    ['lcards-elbow', { type: 'custom:lcards-elbow', elbow: { type: 'header-left' } }],
    ['lcards-slider', { type: 'custom:lcards-slider', entity: 'light.demo', preset: 'pills-basic' }],
    ['lcards-data-grid', { type: 'custom:lcards-data-grid', rows: [['A', 'B']] }],
    ['lcards-chart', { type: 'custom:lcards-chart', sources: [{ entity: 'sensor.demo_level' }] }],
    ['lcards-select-menu', { type: 'custom:lcards-select-menu', entity: 'input_select.lcards_test_mode' }],
])) {
    test(`${tag} editor: opens with link buttons and no errors`, async ({ page }) => {
        await mountEditor(page, tag, config);
        await settle(page);
        await expectNoErrors(page);
    });
}

test('cards with their own bindings get no link buttons (master systems display)', async ({ page }) => {
    await mountEditor(page, 'lcards-msd-card', { type: 'custom:lcards-msd-card', msd: { view_box: [0, 0, 400, 200], overlays: [] } });
    await settle(page);
    expect(await page.evaluate(() => window.__deep('[data-follow-link]').length)).toBe(0);
});

test('a colour that follows an entity shows its panel in the colour section, with no page error', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const follows = { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: ['var(--lcars-blue)', 'var(--lcars-red)'] } };
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        style: { card: { color: { background: follows } }, border: { color: { default: 'var(--lcars-orange)', active: follows } } },
    });
    // open every tab so the colour sections render
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
    });
    await settle(page);
    const panels = await page.evaluate(() => window.__deep('lcards-form-section[data-follow]').map((el) => el.getAttribute('data-follow')));
    expect(panels).toContain('style.card.color.background');
    // a state that follows is a row of the list like the others: unlink where the link button was,
    // then Delete; closed until it is opened, and then it shows the follow fields
    const row = () => page.evaluate(() => {
        const item = window.__deep('.editor-item[data-state-follows="active"]')[0];
        return item && { subtitle: item.querySelector('.editor-item-subtitle').textContent.trim(), actions: [...item.querySelectorAll('.editor-item-actions ha-icon-button')].map((b) => b.label), fields: item.querySelectorAll('[data-follow-bare]').length };
    });
    expect(await row()).toEqual({ subtitle: 'Follows sensor.demo_level', actions: ['Back to a colour', 'Delete'], fields: 0 });
    await page.evaluate(() => window.__deep('.editor-item[data-state-follows="active"] .editor-item-header')[0].click());
    await settle(page);
    expect((await row()).fields).toBe(1);
    expect(await page.evaluate(() => window.__deep('[data-follow="style.border.color.active"] [data-follow-key$="~entity"]').length)).toBe(1);
    expect(errors).toEqual([]);

    // the panel edits the colour in place; unlinking one state leaves the others, and the state
    // goes back to the first colour of its range (it does not vanish from the list)
    await page.evaluate(() => window.__deep('[data-follow-unlink="style.border.color.active"]')[0].click());
    await settle(page);
    expect(await at(page, 'style.border.color')).toEqual({ default: 'var(--lcars-orange)', active: 'var(--lcars-blue)' });
    // and the section shows it: that state's panel is gone, its link button is back
    expect(await page.evaluate(() => window.__deep('[data-follow="style.border.color.active"]').length)).toBe(0);
    expect(await page.evaluate(() => window.__deep('[data-follow-link="style.border.color.active"]').length)).toBe(1);
    expect((await at(page, 'style.card.color.background')).map_range.output).toHaveLength(2);
});

test('a colour state links from the colour section: a state map keeps its other states, a plain colour follows whole', async ({ page }) => {
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        style: { card: { color: { background: 'var(--lcars-orange)' } }, border: { color: { default: 'var(--lcars-orange)', active: 'var(--lcars-blue)' } } },
    });
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
    });
    await settle(page);
    const click = (p) => page.evaluate((p) => window.__deep(`[data-follow-link="${p}"]`)[0].click(), p);
    await click('style.border.color.active');
    await settle(page);
    const border = await at(page, 'style.border.color');
    expect(border.default).toBe('var(--lcars-orange)');
    expect(border.active.map_range.output).toEqual(['var(--lcars-blue)', 'var(--lcars-red)']);
    // linked from its row: the row opens on the follow fields
    expect(await page.evaluate(() => window.__deep('[data-follow="style.border.color.active"][data-follow-bare]').length)).toBe(1);

    await click('style.card.color.background.default');
    await settle(page);
    expect(await at(page, 'style.card.color.background')).toEqual({ map_range: { input: [0, 100], output: ['var(--lcars-orange)', 'var(--lcars-red)'] } });
    // unlink: back to the colour it had
    await page.evaluate(() => window.__deep('[data-follow-unlink="style.card.color.background"]')[0].click());
    await settle(page);
    expect(await at(page, 'style.card.color.background')).toBe('var(--lcars-orange)');
});

test('border width and radius, and a text padding, link from their own editors and show the panel', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        text: { name: { content: 'X', show: true, padding: 4 } }, style: { border: { width: 3, radius: { map_range: { input: [0, 100], output: [0, 20] } } } },
    });
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
    });
    await settle(page);
    const count = (sel) => page.evaluate((sel) => window.__deep(sel).length, sel);
    // the radius came following: its panel, and no per-corner fields
    expect(await count('lcards-form-section[data-follow="style.border.radius"]')).toBe(1);
    // the width links, keeps nothing of the number, and its panel shows
    await page.evaluate(() => window.__deep('[data-follow-link="style.border.width"]')[0].click());
    await settle(page);
    await page.waitForTimeout(200);
    expect(await at(page, 'style.border.width')).toEqual({ map_range: { input: [0, 100], output: [0, 3] } });
    expect(await count('lcards-form-section[data-follow="style.border.width"]')).toBe(1);
    expect((await at(page, 'style.border.radius')).map_range.output).toEqual([0, 20]);
    // unlink: the field and its link button are back
    await page.evaluate(() => window.__deep('[data-follow-unlink="style.border.width"]')[0].click());
    await settle(page);
    await page.waitForTimeout(200);
    // back to the width it had before it was linked here
    expect(await at(page, 'style.border.width')).toBe(3);
    expect(await count('[data-follow-link="style.border.width"]')).toBe(1);

    // a padding editor
    const pads = await page.evaluate(() => window.__deep('lcards-padding-editor').map((el) => el.path));
    const linkable = await page.evaluate(() => window.__deep('lcards-padding-editor').filter((el) => el.shadowRoot.querySelector('[data-follow-link]')).map((el) => el.path));
    expect(pads.length).toBeGreaterThan(0);
    expect(linkable.length).toBeGreaterThan(0);
    const pad = linkable[0];
    await page.evaluate((p) => window.__deep(`[data-follow-link="${p}"]`)[0].click(), pad);
    await settle(page);
    await page.waitForTimeout(200);
    expect(Object.keys(await at(page, pad))).toEqual(['map_range']);
    expect(await count(`lcards-form-section[data-follow="${pad}"]`)).toBe(1);
    expect(errors).toEqual([]);
});

test('background effect and animation parameters link to an entity from their editors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        background_animation: [{ preset: 'grid', config: { line_width: 2 } }],
        animations: [{ trigger: 'on_load', preset: 'pulse', duration: 800 }],
    });
    const openAll = () => page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
        for (let pass = 0; pass < 3; pass++) {
            for (const el of window.__deep('.editor-item-header, .effect-header, .animation-header')) if (!el.dataset.opened) { el.dataset.opened = '1'; el.click(); }
            for (const s of window.__deep('lcards-form-section, lcards-collapsible-section')) s.expanded = true;
            await new Promise((r) => setTimeout(r, 150));
        }
    });
    await openAll();
    const links = () => page.evaluate(() => window.__deep('[data-follow-link]').map((el) => el.getAttribute('data-follow-link')));
    const all = await links();
    const bg = all.filter((l) => l.startsWith('background.0.'));
    expect(bg.length).toBeGreaterThan(0);
    expect(all).toContain('animation.0.duration');

    // a background parameter
    await page.evaluate((id) => window.__deep(`[data-follow-link="${id}"]`)[0].click(), bg[0]);
    await settle(page);
    await page.waitForTimeout(300);
    const key = bg[0].split('.')[2];
    const effect = (await at(page, 'background_animation'))[0] ?? (await at(page, 'background_animation.effects'))?.[0];
    expect(Object.keys(effect.config[key])).toEqual(['map_range']);
    expect(await page.evaluate((id) => window.__deep(`lcards-form-section[data-follow="${id}"]`).length, bg[0])).toBe(1);
    // its panel writes the entity, and unlink takes the parameter out
    await page.evaluate((id) => window.__deep(`[data-follow-key="${id}~entity"]`)[0].dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'sensor.demo_level' } })), bg[0]);
    await settle(page);
    await page.waitForTimeout(300);
    const after = (await at(page, 'background_animation'))[0] ?? (await at(page, 'background_animation.effects'))?.[0];
    expect(after.config[key].map_range.entity).toBe('sensor.demo_level');

    // the animation's duration
    await page.evaluate(() => window.__deep('[data-follow-link="animation.0.duration"]')[0].click());
    await settle(page);
    await page.waitForTimeout(300);
    expect((await at(page, 'animations'))[0].duration).toEqual({ map_range: { input: [0, 100], output: [0, 800] } });
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="animation.0.duration"]').length)).toBe(1);
    await page.evaluate(() => window.__deep('[data-follow-unlink="animation.0.duration"]')[0].click());
    await settle(page);
    await page.waitForTimeout(300);
    expect('duration' in (await at(page, 'animations'))[0]).toBe(false);

    // a preset parameter (schema-driven, through the field helper): written into params, entity required
    expect(await links()).toContain('max_scale');
    await page.evaluate(() => window.__deep('[data-follow-link="max_scale"]')[0].click());
    await settle(page);
    await page.waitForTimeout(300);
    expect(Object.keys((await at(page, 'animations'))[0].params.max_scale)).toEqual(['map_range']);
    expect(await page.evaluate(() => window.__deep('[data-follow-key="max_scale~entity"]')[0].helper)).toBe('The entity to follow.');
    await page.evaluate(() => window.__deep('[data-follow-unlink="max_scale"]')[0].click());
    await settle(page);
    await page.waitForTimeout(300);
    expect('max_scale' in ((await at(page, 'animations'))[0].params ?? {})).toBe(false);
    expect(errors).toEqual([]);
});

test('colour section: Delete, then confirm, takes the state out of the config and the list', async ({ page }) => {
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        style: { border: { color: { default: 'var(--lcars-orange)', active: 'var(--lcars-blue)' } } },
    });
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
    });
    await settle(page);
    const remove = async (state) => {
        await page.evaluate((state) => {
            const section = window.__deep('lcards-color-section-v2').find((el) => el.basePath === 'style.border.color');
            const item = [...section.shadowRoot.querySelectorAll('.editor-item')].find((el) => el.querySelector('.editor-item-title')?.textContent.trim().toLowerCase() === state);
            [...item.querySelectorAll('ha-icon-button')].find((b) => b.label === 'Delete').click();
        }, state);
        await page.waitForTimeout(300);
        // the confirm dialog is mounted outside the editor
        await page.evaluate(() => {
            const all = [];
            const find = (root) => { for (const el of root.querySelectorAll('*')) { if (el.tagName === 'HA-BUTTON' && el.getAttribute('variant') === 'danger') all.push(el); if (el.shadowRoot) find(el.shadowRoot); } };
            find(document);
            all[all.length - 1].click(); // the newest dialog (a closed one may still be in the page)
        });
        await settle(page);
        await page.waitForTimeout(300);
    };
    await remove('active');
    expect(await at(page, 'style.border.color')).toEqual({ default: 'var(--lcars-orange)' });
    const titles = () => page.evaluate(() => {
        const section = window.__deep('lcards-color-section-v2').find((el) => el.basePath === 'style.border.color');
        return [...section.shadowRoot.querySelectorAll('.editor-item-title')].map((el) => el.textContent.trim().toLowerCase());
    });
    expect(await titles()).toEqual(['default']);
    await remove('default');
    expect(await at(page, 'style.border.color')).toBeUndefined();
    expect(await titles()).toEqual([]);
});

test('a number written as a template shows its code in the editor, and unlink goes back to a number', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', height: '[[[ return 80 ]]]' });
    await settle(page);
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="height"][data-follow-template]').length)).toBe(1);
    expect(await page.evaluate(() => window.__deep('[data-follow-key="height~template"]')[0].value)).toBe('[[[ return 80 ]]]');
    await page.evaluate(() => window.__deep('[data-follow-key="height~template"]')[0].dispatchEvent(new CustomEvent('value-changed', { detail: { value: '[[[ return 90 ]]]' } })));
    await settle(page);
    expect(await at(page, 'height')).toBe('[[[ return 90 ]]]');
    await page.evaluate(() => window.__deep('[data-follow-unlink="height"]')[0].click());
    await settle(page);
    expect(await at(page, 'height')).toBeUndefined();
    expect(await page.evaluate(() => window.__deep('[data-follow-link="height"]').length)).toBe(1);
    expect(errors).toEqual([]);
});

test('hand-written animation presets (rotate, bounce, skew) link their own parameters; border and padding show a template\'s code', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const openAll = () => page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
        for (let pass = 0; pass < 3; pass++) {
            for (const el of window.__deep('.editor-item-header, .effect-header, .animation-header')) if (!el.dataset.opened) { el.dataset.opened = '1'; el.click(); }
            for (const s of window.__deep('lcards-form-section, lcards-collapsible-section')) s.expanded = true;
            await new Promise((r) => setTimeout(r, 150));
        }
        return window.__deep('[data-follow-link]').map((el) => el.getAttribute('data-follow-link'));
    });
    const base = { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', text: { default: { padding: '[[[ return 6 ]]]' } }, style: { border: { width: '[[[ return 4 ]]]' } } };
    for (const [animation, keys] of /** @type {const} */ ([
        [{ trigger: 'on_load', preset: 'bounce' }, ['scale_max', 'bounces']],
        [{ trigger: 'on_load', preset: 'skew' }, ['skewX', 'skewY', 'from_skewX', 'from_skewY']],
        [{ trigger: 'on_load', preset: 'rotate', params: { from: 0, to: 90 } }, ['from', 'to']],
    ])) {
        await page.evaluate(() => window.__editor?.parentNode?.host?.remove());
        await mountEditor(page, 'lcards-button', { ...base, animations: [animation] });
        const links = await openAll();
        for (const key of keys) expect(links, `${animation.preset}: ${key}`).toContain(key);
        const key = keys[0];
        await page.evaluate((k) => window.__deep(`[data-follow-link="${k}"]`)[0].click(), key);
        await settle(page);
        await page.waitForTimeout(300);
        expect(Object.keys((await at(page, 'animations'))[0].params[key])).toEqual(['map_range']);
        await page.evaluate((k) => window.__deep(`[data-follow-unlink="${k}"]`)[0].click(), key);
        await settle(page);
        await page.waitForTimeout(300);
        expect(key in ((await at(page, 'animations'))[0].params ?? {})).toBe(false);
    }
    // templates: the code, not a number box
    const panels = await page.evaluate(() => window.__deep('lcards-form-section[data-follow-template]').map((el) => el.getAttribute('data-follow')));
    expect(panels).toContain('style.border.width');
    expect(panels).toContain('text.default.padding');
    expect(errors).toEqual([]);
});

test('a switch links to an entity: its panel edits the condition, a template shows its code, unlink goes back to a switch', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', icon: 'mdi:alert', show_icon: true, text: { name: { content: 'X', show: '[[[ return true ]]]' } } });
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
        for (let pass = 0; pass < 3; pass++) {
            for (const el of window.__deep('.editor-item-header')) if (!el.dataset.opened) { el.dataset.opened = '1'; el.click(); }
            for (const s of window.__deep('lcards-form-section, lcards-collapsible-section')) s.expanded = true;
            await new Promise((r) => setTimeout(r, 150));
        }
    });
    const links = await page.evaluate(() => window.__deep('[data-follow-link]').map((el) => el.getAttribute('data-follow-link')));
    expect(links).toContain('show_icon');
    // settings that change how the card behaves have no link button
    for (const no of ['sounds.enabled', 'interactive', 'debug_zones']) expect(links, no).not.toContain(no);
    await page.evaluate(() => window.__deep('[data-follow-link="show_icon"]')[0].click());
    await settle(page);
    await page.waitForTimeout(300);
    expect(await at(page, 'show_icon')).toEqual({ when: { state: 'on' } });
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="show_icon"][data-follow-when]').length)).toBe(1);
    const change = async (key, value) => {
        await page.evaluate(({ key, value }) => ((el, value) => { if (el.tagName === 'HA-INPUT') { el.value = String(value); el.dispatchEvent(new Event('change')); } else el.dispatchEvent(new CustomEvent('value-changed', { detail: { value } })); })(window.__deep(`[data-follow-key="show_icon~${key}"]`)[0], value), { key, value });
        await settle(page);
        await page.waitForTimeout(250);
    };
    await change('entity', 'sensor.demo_level');
    await change('comparison', 'above');
    expect(await at(page, 'show_icon')).toEqual({ when: { entity: 'sensor.demo_level', above: 50 } });
    await change('above', 70);
    await change('comparison', 'between');
    expect(await at(page, 'show_icon')).toEqual({ when: { entity: 'sensor.demo_level', above: 70, below: 100 } });
    await change('below', 90);
    await change('comparison', 'not_state');
    expect(await at(page, 'show_icon')).toEqual({ when: { entity: 'sensor.demo_level', not_state: 'on' } });
    await page.evaluate(() => window.__deep('[data-follow-unlink="show_icon"]')[0].click());
    await settle(page);
    await page.waitForTimeout(300);
    // back to the switch as it was before it was linked here
    expect(await at(page, 'show_icon')).toBe(true);
    // a template on a switch: its code
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="text.name.show"][data-follow-template]').length)).toBe(1);
    expect(errors).toEqual([]);
});

test('Chart Studio: a style number and a switch link to an entity there; unlinking takes only that key out', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluate(async () => { await customElements.whenDefined('lcards-chart'); await customElements.get('lcards-chart').getConfigElement(); await customElements.whenDefined('lcards-chart-studio-dialog'); });
    const open = (config) => page.evaluate(async (config) => {
        document.querySelector('lcards-chart-studio-dialog')?.remove();
        const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
        studio.hass = window.__hass;
        studio.config = config;
        window.__saved = null;
        studio.addEventListener('config-changed', (e) => { window.__saved = e.detail?.config ?? e.detail?.value ?? e.detail; });
        document.body.appendChild(studio);
        await studio.updateComplete;
        window.__studio = studio;
        window.__sdeep = (selector) => { const out = []; const walk = (root) => { for (const el of root.querySelectorAll('*')) { if (el.matches(selector)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(studio.shadowRoot); return out; };
        const links = new Set();
        for (const tab of window.__sdeep('ha-tab-group-tab')) {
            studio._activeTab = tab.getAttribute('value'); studio.requestUpdate(); await studio.updateComplete; await new Promise((r) => setTimeout(r, 150));
            for (const s of window.__sdeep('lcards-form-section')) s.expanded = true;
            await new Promise((r) => setTimeout(r, 150));
            for (const el of window.__sdeep('[data-follow-link]')) links.add(el.getAttribute('data-follow-link'));
        }
        return [...links];
    }, config);
    const config = { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_level' }], style: { grid: { show: true }, legend: { show: true } } };
    const links = await open(config);
    expect(links).toContain('style.stroke.width');
    expect(links).toContain('style.grid.show');
    // fixed settings have none
    expect(links).not.toContain('style.yaxis.decimals');
    // link a number and a switch (each on the tab that has it)
    const click = async (sel) => {
        await page.evaluate(async (sel) => {
            const s = window.__studio;
            for (const tab of window.__sdeep('ha-tab-group-tab')) {
                s._activeTab = tab.getAttribute('value'); s.requestUpdate(); await s.updateComplete; await new Promise((r) => setTimeout(r, 150));
                for (const sec of window.__sdeep('lcards-form-section')) sec.expanded = true;
                await new Promise((r) => setTimeout(r, 100));
                const el = window.__sdeep(sel)[0];
                if (el) { el.click(); await s.updateComplete; await new Promise((r) => setTimeout(r, 150)); return; }
            }
            throw new Error(`not found: ${sel}`);
        }, sel);
    };
    /** Go to the tab that shows an element (false: none does) */
    const show = (sel) => page.evaluate(async (sel) => {
        const s = window.__studio;
        for (const tab of window.__sdeep('ha-tab-group-tab')) {
            s._activeTab = tab.getAttribute('value'); s.requestUpdate(); await s.updateComplete; await new Promise((r) => setTimeout(r, 150));
            for (const sec of window.__sdeep('lcards-form-section')) sec.expanded = true;
            await new Promise((r) => setTimeout(r, 100));
            if (window.__sdeep(sel)[0]) return true;
        }
        return false;
    }, sel);
    await click('[data-follow-link="style.stroke.width"]');
    await click('[data-follow-link="style.grid.show"]');
    const working = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__studio._workingConfig.style)));
    expect(Object.keys((await working()).stroke.width)).toEqual(['map_range']);
    expect((await working()).grid.show).toEqual({ when: { state: 'on' } });
    // the number's panel: no Smooth field on a chart; its entity is written
    expect(await show('lcards-form-section[data-follow="style.stroke.width"]')).toBe(true);
    expect(await page.evaluate(() => window.__sdeep('[data-follow-key="style.stroke.width~smooth"]').length)).toBe(0);
    await page.evaluate(() => window.__sdeep('[data-follow-key="style.stroke.width~entity"]')[0].dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'sensor.demo_level' } })));
    await page.waitForTimeout(200);
    expect((await working()).stroke.width.map_range.entity).toBe('sensor.demo_level');
    // unlink the switch: it is the switch it was before, and nothing else changed
    await click('[data-follow-unlink="style.grid.show"]');
    const style = await working();
    expect(style.grid?.show).toBe(true);
    expect(style.legend).toEqual({ show: true });
    // a setting that was unset goes back to unset: the studio shows this chart type's default for it,
    // and unlink must not write that default into the config
    await click('[data-follow-link="style.markers.size"]');
    expect((await working()).markers.size.map_range.output).toHaveLength(2);
    await click('[data-follow-unlink="style.markers.size"]');
    expect((await working()).markers?.size).toBeUndefined();
    // a colour picker of the studio's own (not through FormField) links too: its panel, then back to unset
    expect(links).toContain('style.colors.grid');
    await click('[data-follow-link="style.colors.grid"]');
    expect((await working()).colors.grid.map_range.output).toHaveLength(2);
    expect(await show('lcards-form-section[data-follow="style.colors.grid"]')).toBe(true);
    await click('[data-follow-unlink="style.colors.grid"]');
    expect((await working()).colors?.grid).toBeUndefined();
    // the preview card took the followed value without an error
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
});

test('switches that had no editor field: the elbow\'s inner ring sides and a slider component\'s options link to an entity', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const openAll = () => page.evaluate(async () => {
        const links = new Set();
        for (const tab of window.__deep('ha-tab-group-tab')) {
            tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 120));
            for (let pass = 0; pass < 2; pass++) { for (const s of window.__deep('lcards-form-section, lcards-collapsible-section')) s.expanded = true; await new Promise((r) => setTimeout(r, 120)); }
            for (const el of window.__deep('[data-follow-link]')) links.add(el.getAttribute('data-follow-link'));
        }
        return [...links];
    });
    const clickOnItsTab = (sel) => page.evaluate(async (sel) => {
        for (const tab of window.__deep('ha-tab-group-tab')) {
            tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 120));
            for (const s of window.__deep('lcards-form-section, lcards-collapsible-section')) s.expanded = true;
            await new Promise((r) => setTimeout(r, 120));
            const el = window.__deep(sel)[0];
            if (el) { el.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 200)); return true; }
        }
        return false;
    }, sel);

    // elbow: a segmented frame's inner ring
    await mountEditor(page, 'lcards-elbow', { type: 'custom:lcards-elbow', entity: 'light.demo', elbow: { type: 'frame', style: 'segmented' } });
    const elbow = await openAll();
    for (const side of ['top', 'bottom', 'left', 'right']) expect(elbow, side).toContain(`elbow.frame.segments.inner_frame.${side}.enabled`);
    expect(await clickOnItsTab('[data-follow-link="elbow.frame.segments.inner_frame.top.enabled"]')).toBe(true);
    await settle(page);
    expect(await at(page, 'elbow.frame.segments.inner_frame.top.enabled')).toEqual({ when: { state: 'on' } });

    // slider: the demo component's own options (a switch and a number)
    await page.evaluate(() => window.__editor?.parentNode?.host?.remove());
    await mountEditor(page, 'lcards-slider', { type: 'custom:lcards-slider', entity: 'input_number.demo', component: 'demo' });
    const slider = await openAll();
    for (const key of ['show_decorations', 'show_animation', 'show_grid', 'show_zone_markers']) expect(slider, key).toContain(key);
    expect(await clickOnItsTab('[data-follow-link="show_grid"]')).toBe(true);
    await settle(page);
    expect(await at(page, 'show_grid')).toEqual({ when: { state: 'on' } });
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="show_grid"][data-follow-when]').length)).toBe(1);
    expect(errors).toEqual([]);
});

test('a field that shows a default (the elbow frame\'s bar sizes) and the divider colour have the link button and the panel', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mountEditor(page, 'lcards-elbow', { type: 'custom:lcards-elbow', entity: 'light.demo', elbow: { type: 'frame' } });
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
    });
    await settle(page);
    // the field shows the card's default (90) while the setting is unset: it can still follow
    expect(await page.evaluate(() => window.__deep('[data-follow-link="elbow.frame.bar_width"]').length)).toBe(1);
    await page.evaluate(() => window.__deep('[data-follow-link="elbow.frame.bar_width"]')[0].click());
    await settle(page);
    expect((await at(page, 'elbow.frame.bar_width')).map_range.input).toEqual([0, 100]);
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="elbow.frame.bar_width"]').length)).toBe(1);
    await page.evaluate(() => window.__deep('[data-follow-unlink="elbow.frame.bar_width"]')[0].click());
    await settle(page);
    expect(await at(page, 'elbow.frame.bar_width')).toBeUndefined();

    // the divider colour is a colour picker of its own: a followed value shows the panel, not a broken picker
    const follows = { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: ['var(--lcars-blue)', 'var(--lcars-red)'] } };
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', show_icon: true, icon: 'mdi:alert', divider: { width: 4, color: follows } });
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
    });
    await settle(page);
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="divider.color"]').length)).toBe(1);
    await page.evaluate(() => window.__deep('[data-follow-unlink="divider.color"]')[0].click());
    await settle(page);
    expect(await at(page, 'divider.color')).toBeUndefined();
    expect(await page.evaluate(() => window.__deep('[data-follow-link="divider.color"]').length)).toBe(1);
    expect(errors).toEqual([]);
});

test('unlink puts back the value a setting had before it was linked here; one that came linked is taken out', async ({ page }) => {
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', height: 72,
        width: { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: [100, 300] } },
    });
    await settle(page);
    const count = (sel) => page.evaluate((s) => window.__deep(s).length, sel);
    // linked here: the 72 comes back
    await page.evaluate(() => window.__deep('[data-follow-link="height"]')[0].click());
    await settle(page);
    expect((await at(page, 'height')).map_range.output).toHaveLength(2);
    await page.evaluate(() => window.__deep('[data-follow-unlink="height"]')[0].click());
    await settle(page);
    expect(await at(page, 'height')).toBe(72);
    // unset before it was linked here: unset again, no value written
    await page.evaluate(() => window.__deep('[data-follow-link="min_height"]')[0].click());
    await settle(page);
    await page.evaluate(() => window.__deep('[data-follow-unlink="min_height"]')[0].click());
    await settle(page);
    expect(await at(page, 'min_height')).toBeUndefined();
    // came linked (from YAML): taken out
    await page.evaluate(() => window.__deep('[data-follow-unlink="width"]')[0].click());
    await settle(page);
    expect(await at(page, 'width')).toBeUndefined();
    expect(await count('[data-follow-link="width"]')).toBe(1);
});

test('slider editor: the track margin, the corner radius and the gauge bar radius link as a whole and show the panel', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const allTabs = () => page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
    });
    const count = (sel) => page.evaluate((s) => window.__deep(s).length, sel);
    const follows = { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: [0, 12] } };
    // written in YAML: each shows its panel, not its hand-written fields
    await mountEditor(page, 'lcards-slider', {
        type: 'custom:lcards-slider', entity: 'light.demo', preset: 'gauge-basic',
        style: { track: { margin: follows }, border: { radius: follows }, gauge: { progress_bar: { radius: follows } } },
    });
    await allTabs();
    await settle(page);
    for (const path of ['style.track.margin', 'style.border.radius', 'style.gauge.progress_bar.radius']) {
        expect(await count(`lcards-form-section[data-follow="${path}"]`), path).toBe(1);
    }
    // linked here from a value per side: the panel, and unlink puts the sides back
    await mountEditor(page, 'lcards-slider', { type: 'custom:lcards-slider', entity: 'light.demo', preset: 'gauge-basic', style: { track: { margin: { top: 4, left: 6 } } } });
    await allTabs();
    await settle(page);
    await page.evaluate(() => window.__deep('[data-follow-link="style.track.margin"]')[0].click());
    await settle(page);
    expect(Object.keys(await at(page, 'style.track.margin'))).toEqual(['map_range']);
    expect(await count('lcards-form-section[data-follow="style.track.margin"]')).toBe(1);
    await page.evaluate(() => window.__deep('[data-follow-unlink="style.track.margin"]')[0].click());
    await settle(page);
    expect(await at(page, 'style.track.margin')).toEqual({ top: 4, left: 6 });
    expect(errors).toEqual([]);
});

test('Zones tab: each bound of a zone links to an entity; unlink puts its number back; a unit change keeps the link', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const follows = { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: [10, 60] } };
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        zones: { badge: { x: 4, y: follows, width: 80, height: 30 } },
    });
    const count = (sel) => page.evaluate((s) => window.__deep(s).length, sel);
    await page.evaluate(async () => {
        const tab = window.__deep('ha-tab-group-tab').find((t) => t.textContent.trim() === 'Zones');
        tab.click();
        await window.__editor.updateComplete;
        await new Promise((r) => setTimeout(r, 150));
        window.__deep('lcards-zone-list-editor')[0].shadowRoot.querySelector('.editor-item-header').click();
    });
    await settle(page);
    // the bound written in YAML shows its panel (with Smooth: a card setting glides); the others have the button
    expect(await count('lcards-form-section[data-follow="zones.badge.y"]')).toBe(1);
    expect(await count('[data-follow-key="zones.badge.y~smooth"]')).toBe(1);
    for (const key of ['x', 'width', 'height']) expect(await count(`[data-follow-link="zones.badge.${key}"]`), key).toBe(1);
    expect(await page.evaluate(() => window.__deep('.editor-item-subtitle')[0].textContent)).toBe('x:4px y:follows w:80px h:30px');
    // link x here, then unlink: its 4 comes back
    await page.evaluate(() => window.__deep('[data-follow-link="zones.badge.x"]')[0].click());
    await settle(page);
    expect((await at(page, 'zones.badge.x')).map_range.output).toEqual([0, 4]);
    expect(await count('lcards-form-section[data-follow="zones.badge.x"]')).toBe(1);
    await page.evaluate(() => window.__deep('[data-follow-unlink="zones.badge.x"]')[0].click());
    await settle(page);
    expect(await at(page, 'zones.badge.x')).toBe(4);
    // percent units: the followed bound keeps its link under the percent key, the numbers convert
    await page.evaluate(() => window.__deep('lcards-zone-list-editor')[0]._toggleUnits(0, true));
    await settle(page);
    const zone = await at(page, 'zones.badge');
    expect(zone.y_percent).toEqual(follows);
    expect(zone.x_percent).toBe(0.8);
    expect(zone.y).toBeUndefined();
    expect(await count('lcards-form-section[data-follow="zones.badge.y_percent"]')).toBe(1);
    // unlinking a bound that came linked: a zone needs every bound, so it gets the top of its range
    await page.evaluate(() => window.__deep('[data-follow-unlink="zones.badge.y_percent"]')[0].click());
    await settle(page);
    expect(await at(page, 'zones.badge.y_percent')).toBe(60);
    expect(errors).toEqual([]);
});

test('the panel\'s number fields write when the user is done with them, not on each keystroke', async ({ page }) => {
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        width: { map_range: { attribute: 'brightness', input: [0, 100], output: [0, 100] } },
    });
    await settle(page);
    const field = () => page.evaluate(() => window.__deep('[data-follow-key="width~input1"]')[0]);
    expect(await page.evaluate(() => window.__deep('[data-follow-key="width~input1"]')[0].tagName)).toBe('HA-INPUT');
    // typing (input events) writes nothing: the config, and so the field, stay as they are
    await page.evaluate(() => {
        const el = window.__deep('[data-follow-key="width~input1"]')[0];
        for (const v of ['', '2', '25', '255']) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true, composed: true })); el.dispatchEvent(new CustomEvent('value-changed', { detail: { value: v }, bubbles: true, composed: true })); }
    });
    await settle(page);
    expect((await at(page, 'width')).map_range.input).toEqual([0, 100]);
    // done (change): written once, the other keys kept
    await page.evaluate(() => window.__deep('[data-follow-key="width~input1"]')[0].dispatchEvent(new Event('change')));
    await settle(page);
    expect(await at(page, 'width')).toEqual({ map_range: { attribute: 'brightness', input: [0, 255], output: [0, 100] } });
    void field;
});

test('an on/off entity: the panel asks for the value when off and when on, and writes the off-to-on range', async ({ page }) => {
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'sensor.demo_level', preset: 'lozenge',
        width: { map_range: { input: [0, 100], output: [100, 300] } },
    });
    await settle(page);
    const keys = () => page.evaluate(() => window.__deep('[data-follow-key^="width~"]').map((el) => `${el.getAttribute('data-follow-key').split('~')[1]}=${el.label ?? ''}`));
    // a number entity (the card's own): the range
    expect(await keys()).toContain('input1=Entity high');
    expect(await keys()).toContain('output1=Width at entity high');
    // pick a light (on or off, no number): its range is written, the range fields go
    await page.evaluate(() => window.__deep('[data-follow-key="width~entity"]')[0].dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'light.demo' } })));
    await settle(page);
    expect(await at(page, 'width')).toEqual({ map_range: { input: [0, 1], output: [100, 300], entity: 'light.demo' } });
    const fitted = await keys();
    expect(fitted.some((k) => k.startsWith('input'))).toBe(false);
    expect(fitted).toContain('output0=Width when off');
    expect(fitted).toContain('output1=Width when on');
    // an attribute with a number (the light's brightness): the range again
    await page.evaluate(() => window.__deep('[data-follow-key="width~attribute"]')[0].dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'brightness' } })));
    await settle(page);
    expect(await keys()).toContain('input1=Entity high');
    // written in YAML with another range: a note and a button that sets off and on
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'sensor.demo_level', preset: 'lozenge',
        width: { map_range: { entity: 'light.demo', input: [0, 100], output: [100, 300] } },
    });
    await settle(page);
    expect(await page.evaluate(() => window.__deep('[data-follow-key="width~onoff-note"]').length)).toBe(1);
    await page.evaluate(() => window.__deep('[data-follow-key="width~onoff"]')[0].click());
    await settle(page);
    expect((await at(page, 'width')).map_range.input).toEqual([0, 1]);
    expect(await page.evaluate(() => window.__deep('[data-follow-key="width~onoff-note"]').length)).toBe(0);
});

test('Entity or Template: the panel flips between the two and keeps each one\'s value; an empty code box is the plain value, a half-typed one keeps the last template', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', height: 72 });
    await settle(page);
    const count = (sel) => page.evaluate((s) => window.__deep(s).length, sel);
    // (0: Entity, 1: Template; Console key sits between them)
    const pill = (path, i) => page.evaluate(({ path, i }) => window.__deep(`[data-follow-mode="${path}"] ha-button[data-value="${i ? 'template' : 'entity'}"]`)[0].click(), { path, i });
    const mode = (path) => page.evaluate((p) => window.__deep(`[data-follow-mode="${p}"]`)[0]?.getAttribute('data-mode'), path);
    const box = () => page.evaluate(() => window.__deep('[data-follow-key="height~template"]')[0]?.value);
    const type = (text) => page.evaluate((t) => window.__deep('[data-follow-key="height~template"]')[0].dispatchEvent(new CustomEvent('value-changed', { detail: { value: t } })), text);

    // link, set the range, then to Template: the code starts as the value the field had
    await page.evaluate(() => window.__deep('[data-follow-link="height"]')[0].click());
    await settle(page);
    expect(await mode('height')).toBe('entity');
    await page.evaluate(() => { const el = window.__deep('[data-follow-key="height~input1"]')[0]; el.value = '255'; el.dispatchEvent(new Event('change')); });
    await settle(page);
    const linked = await at(page, 'height');
    expect(linked.map_range.input).toEqual([0, 255]);
    await pill('height', 1);
    await settle(page);
    expect(await at(page, 'height')).toBe('[[[ return 72 ]]]');
    expect(await mode('height')).toBe('template');
    expect(await box()).toBe('[[[ return 72 ]]]');

    // a complete template is written; a half-typed one keeps the last complete one, with a note
    await type('[[[ return 90 ]]]');
    await settle(page);
    expect(await at(page, 'height')).toBe('[[[ return 90 ]]]');
    await type('[[[ return 9');
    await settle(page);
    expect(await at(page, 'height')).toBe('[[[ return 90 ]]]');
    expect(await box()).toBe('[[[ return 9');
    expect(await count('[data-follow-key="height~template-note"]')).toBe(1);

    // emptied: the plain value again, and the panel stays for a new template
    await type('');
    await settle(page);
    expect(await at(page, 'height')).toBe(72);
    expect(await count('lcards-form-section[data-follow="height"][data-follow-template]')).toBe(1);
    expect(await count('[data-follow-link="height"]')).toBe(0);
    expect(await count('[data-follow-key="height~template-note"]')).toBe(0);

    // back to Entity from the empty box: the link it had; Template again: the last complete template
    await pill('height', 0);
    await settle(page);
    expect(await at(page, 'height')).toEqual(linked);
    expect(await mode('height')).toBe('entity');
    await pill('height', 1);
    await settle(page);
    expect(await at(page, 'height')).toBe('[[[ return 72 ]]]');
    await type('[[[ return 55 ]]]');
    await settle(page);
    // to Entity from a full box, and back: the template typed is kept
    await pill('height', 0);
    await settle(page);
    expect(await at(page, 'height')).toEqual(linked);
    await pill('height', 1);
    await settle(page);
    expect(await at(page, 'height')).toBe('[[[ return 55 ]]]');
    // to Entity from a half-typed box, and back: the last complete template
    await type('[[[ return 55 ]]');
    await settle(page);
    await pill('height', 0);
    await settle(page);
    expect(await at(page, 'height')).toEqual(linked);
    await pill('height', 1);
    await settle(page);
    expect(await at(page, 'height')).toBe('[[[ return 55 ]]]');
    expect(await box()).toBe('[[[ return 55 ]]]');

    // unlink from the Template panel: the number the field had
    await page.evaluate(() => window.__deep('[data-follow-unlink="height"]')[0].click());
    await settle(page);
    expect(await at(page, 'height')).toBe(72);
    expect(await count('[data-follow-link="height"]')).toBe(1);
    expect(errors).toEqual([]);
});

test('Entity or Template: a switch has the choice too, a template from YAML flips to a new link, and a colour has no choice', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', width: '[[[ return 150 ]]]',
        text: { name: { content: 'X', show: { when: { state: 'on' } } } },
        style: { card: { color: { background: { map_range: { input: [0, 100], output: ['var(--lcars-blue)', 'var(--lcars-red)'] } } } } },
    });
    await settle(page);
    // every tab and section, so the fields of all of them are there
    await page.evaluate(async () => {
        for (const tab of window.__deep('ha-tab-group-tab')) { tab.click(); await window.__editor.updateComplete; await new Promise((r) => setTimeout(r, 100)); }
        for (let pass = 0; pass < 3; pass++) {
            for (const el of window.__deep('.editor-item-header')) if (!el.dataset.opened) { el.dataset.opened = '1'; el.click(); }
            for (const s of window.__deep('lcards-form-section, lcards-collapsible-section')) s.expanded = true;
            await new Promise((r) => setTimeout(r, 150));
        }
    });
    await settle(page);
    const modes = await page.evaluate(() => window.__deep('[data-follow-mode]').map((el) => `${el.getAttribute('data-follow-mode')}=${el.getAttribute('data-mode')}`));
    expect(modes).toContain('width=template');
    expect(modes).toContain('text.name.show=entity');
    // a colour takes an entity or a console key, and no template
    const colourPills = await page.evaluate(() => window.__deep('[data-follow-mode*="color"] ha-button').map((b) => b.getAttribute('data-value')));
    expect(colourPills.length).toBeGreaterThan(0);
    expect(colourPills).not.toContain('template');
    expect(colourPills).toContain('key');

    // a switch: to Template (true: it was on while linked), and back to its condition
    await page.evaluate(() => window.__deep('[data-follow-mode="text.name.show"] ha-button[data-value="template"]')[0].click());
    await settle(page);
    expect(await at(page, 'text.name.show')).toBe('[[[ return true ]]]');
    await page.evaluate(() => window.__deep('[data-follow-mode="text.name.show"] ha-button[data-value="entity"]')[0].click());
    await settle(page);
    expect(await at(page, 'text.name.show')).toEqual({ when: { state: 'on' } });

    // a template that came from YAML: Entity starts a new link, Template brings the code back
    await page.evaluate(() => window.__deep('[data-follow-mode="width"] ha-button[data-value="entity"]')[0].click());
    await settle(page);
    expect(Object.keys(await at(page, 'width'))).toEqual(['map_range']);
    await page.evaluate(() => window.__deep('[data-follow-mode="width"] ha-button[data-value="template"]')[0].click());
    await settle(page);
    expect(await at(page, 'width')).toBe('[[[ return 150 ]]]');
    expect(errors).toEqual([]);
});

test('Elbow Design tab: the mode pickers have the link button; a followed size or curve shows the panel, the other fields still work out their numbers, and unlink brings the picker back', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const follows = { map_range: { entity: 'sensor.demo_level', input: [0, 100], output: [20, 120] } };
    await mountEditor(page, 'lcards-elbow', {
        type: 'custom:lcards-elbow', entity: 'light.demo',
        elbow: { type: 'header-left', segment: { bar_width: 'theme', bar_height: 60, outer_curve: follows } },
    });
    const design = async () => {
        await page.evaluate(async () => {
            window.__deep('ha-tab-group-tab').find((t) => t.textContent.trim() === 'Elbow Design').click();
            await window.__editor.updateComplete;
            for (const s of window.__deep('lcards-form-section')) s.expanded = true;
        });
        await settle(page);
    };
    await design();
    const links = () => page.evaluate(() => window.__deep('[data-follow-link]').map((el) => el.getAttribute('data-follow-link')).filter((p) => p.startsWith('elbow.segment.') && !p.includes('.color')));
    const texts = () => page.evaluate(() => window.__deep('ha-selector, lcards-message').map((el) => `${el.helper ?? ''} ${el.message ?? ''} ${el.textContent ?? ''}`).join(' '));
    // the curve that came followed shows its panel; the others have the button
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="elbow.segment.outer_curve"]').length)).toBe(1);
    expect((await links()).sort()).toEqual(['elbow.segment.bar_height', 'elbow.segment.bar_width', 'elbow.segment.inner_curve', 'elbow.segment.outer_curve_clamp']);
    expect(await texts()).not.toMatch(/NaN|\[object Object\]/);

    // a theme-bound width links, and unlink puts the binding back with its picker
    await page.evaluate(() => window.__deep('[data-follow-link="elbow.segment.bar_width"]')[0].click());
    await settle(page);
    expect(Object.keys(await at(page, 'elbow.segment.bar_width'))).toEqual(['map_range']);
    expect(await texts()).not.toMatch(/NaN|\[object Object\]/);
    await page.evaluate(() => window.__deep('[data-follow-unlink="elbow.segment.bar_width"]')[0].click());
    await settle(page);
    expect(await at(page, 'elbow.segment.bar_width')).toBe('theme');
    expect(await links()).toContain('elbow.segment.bar_width');

    // the segmented style: both segments' sizes, curves and the gap
    await page.evaluate((c) => window.__editor.setConfig(c), { type: 'custom:lcards-elbow', entity: 'light.demo', elbow: { type: 'header-left', style: 'segmented', segments: { gap: follows } } });
    await design();
    const seg = await page.evaluate(() => window.__deep('[data-follow-link]').map((el) => el.getAttribute('data-follow-link')).filter((p) => p.startsWith('elbow.segments.') && !p.includes('.color')));
    for (const p of ['outer_segment.bar_width', 'outer_segment.bar_height', 'outer_segment.outer_curve', 'outer_segment.inner_curve', 'outer_segment.outer_curve_clamp', 'inner_segment.bar_width', 'inner_segment.bar_height', 'inner_segment.outer_curve', 'inner_segment.inner_curve']) expect(seg).toContain(`elbow.segments.${p}`);
    expect(await page.evaluate(() => window.__deep('lcards-form-section[data-follow="elbow.segments.gap"]').length)).toBe(1);
    expect(await texts()).not.toMatch(/NaN|\[object Object\]/);
    expect(errors).toEqual([]);
});

// A light's brightness as 0 to 100 %: the panel's attribute list offers brightness_pct beside the
// light's own attributes (other entities keep Home Assistant's attribute picker).
test('a light\'s attribute list offers brightness_pct, and picking it is written to the config', async ({ page }) => {
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge',
        height: { map_range: { input: [0, 100], output: [40, 120] } },
        width: { map_range: { entity: 'sensor.demo_power', input: [0, 100], output: [40, 120] } } });
    await settle(page);
    const field = (key) => page.evaluate((k) => {
        const el = window.__deep(`[data-follow-key="${k}"]`)[0];
        return el ? { select: !!el.selector.select, options: el.selector.select?.options.map((o) => o.value) ?? null, value: el.value } : null;
    }, key);
    const light = await field('height~attribute');
    expect(light.select).toBe(true);
    expect(light.options.indexOf('brightness_pct')).toBe(light.options.indexOf('brightness') + 1);
    expect(light.value).toBeUndefined();
    // a sensor keeps Home Assistant's own attribute picker
    expect((await field('width~attribute')).select).toBe(false);
    const pick = (v) => page.evaluate((value) => window.__deep('[data-follow-key="height~attribute"]')[0]
        .dispatchEvent(new CustomEvent('value-changed', { detail: { value }, bubbles: true, composed: true })), v);
    await pick('brightness_pct');
    await settle(page);
    expect((await at(page, 'height')).map_range.attribute).toBe('brightness_pct');
    expect((await field('height~attribute')).value).toBe('brightness_pct');
    // cleared (the field's clear button): back to the state, the key goes
    await pick('');
    await settle(page);
    expect('attribute' in (await at(page, 'height')).map_range).toBe(false);
    await expectNoErrors(page);
});

// 2026-12-21: the one panel, on every card and Astrometrics: Range | By state, and Default
test('Range or By state: a value per state and a default, written into map_range in one write; switching back keeps each way\'s values', async ({ page }) => {
    await mountEditor(page, 'lcards-button', { type: 'custom:lcards-button', entity: 'media_player.tv', preset: 'lozenge',
        style: { border: { width: { map_range: { input: [0, 100], output: [2, 10] } } } } });
    await settle(page);
    const path = 'style.border.width';
    const way = (v) => page.evaluate(({ p, v }) => window.__deep(`[data-follow-way="${p}"] ha-button[data-value="${v}"]`)[0].click(), { p: path, v });
    expect(await page.evaluate((p) => window.__deep(`[data-follow-way="${p}"]`)[0]?.dataset.mode, path)).toBe('range');
    await way('state');
    await settle(page);
    // the range keys go; the state list shows
    expect((await at(page, path)).map_range).toEqual({});
    const list = (p) => window.__deep(`lcards-color-section-v2[data-follow-key="${p}~states"]`)[0];
    await page.evaluate(([p, l]) => new Function('p', `return (${l})(p)`)(p)._addState('playing'), [path, list.toString()]);
    await settle(page);
    await page.evaluate(([p, l]) => new Function('p', `return (${l})(p)`)(p)._handleColorChange('playing', { detail: { value: 8 } }), [path, list.toString()]);
    await settle(page);
    expect((await at(page, path)).map_range).toEqual({ playing: 8 });
    // default
    await page.evaluate((p) => { const el = window.__deep(`[data-follow-key="${p}~default"]`)[0]; el.value = '3'; el.dispatchEvent(new Event('change')); }, path);
    await settle(page);
    expect((await at(page, path)).map_range).toEqual({ playing: 8, default: 3 });
    // back to Range: the states go, default stays, the range comes back (kept while the page is open)
    await way('range');
    await settle(page);
    expect((await at(page, path)).map_range).toEqual({ default: 3, input: [0, 100], output: [2, 10] });
    // and By state again: the states come back (a click on Range and back loses nothing)
    await way('state');
    await settle(page);
    expect((await at(page, path)).map_range).toEqual({ playing: 8, default: 3 });
    await expectNoErrors(page);
});
