/**
 * The button editor's Segments tab for a component and a custom SVG
 * (reports/schematic-plan.md), lcards-svg-parts-editor: a row per group (a segment row
 * for all its parts: entity, attribute, lighting in order, colours, animations aimed at
 * it), a board of the groups' parts (a drop moves a part between groups or out of them, a
 * move reorders a group), then the parts; a custom SVG's markup field
 * commits (it called an undefined `this.editor`) and its file picker offers no library.
 * The harness has no ha-sortable (Home Assistant's), so the drop handlers are called as it
 * would call them; the drag itself is checked in Home Assistant.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const mountEditor = (page, config) => page.evaluate(async (config) => {
    const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const editor = /** @type {any} */ (await customElements.get('lcards-button').getConfigElement());
    editor.hass = window.__hass;
    editor.setConfig(freeze(structuredClone(config)));
    const host = document.createElement('div');
    host.attachShadow({ mode: 'open' }).appendChild(editor);
    document.body.appendChild(host);
    await editor.updateComplete;
    window.__editor = editor;
    window.__changes = [];
    document.addEventListener('config-changed', (e) => window.__changes.push(structuredClone(e.detail.config)));
}, config);

const lastChange = (page) => page.evaluate(() => window.__changes.at(-1) ?? null);
/** The parts editor's group sections (headers), and the element for calling its handlers. */
const PARTS = `(() => {
    const deep = (r) => [...r.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? deep(e.shadowRoot) : [])]);
    return deep(window.__editor.shadowRoot).find((e) => e.tagName === 'LCARDS-SVG-PARTS-EDITOR');
})()`;
const groupsEditor = (page) => page.evaluate((expr) => {
    const el = eval(expr);
    if (!el?.shadowRoot) return null;
    return [...el.shadowRoot.querySelectorAll('.board .box')].map((b) => (b.dataset.box === ' ungrouped' ? 'Not in a group' : b.dataset.box));
}, PARTS);
/** Every list as the parts editor shows it: group -> its parts. */
/** The group rows' editor (lcards-unified-segment-editor, scope groups) with one row opened. */
const GROUP_ROWS = `(() => (${PARTS}).shadowRoot.querySelector('lcards-unified-segment-editor[scope="groups"]'))()`;
const openGroup = (page, name) => page.evaluate(async ([expr, name]) => {
    const rows = eval(expr);
    rows._expandedSegments.add(name);
    rows.requestUpdate();
    await rows.updateComplete;
}, [GROUP_ROWS, name]);
/** Fire value-changed on a group row's selector, found by its label. */
const setField = (page, label, value) => page.evaluate(([expr, label, value]) => {
    const field = [...eval(expr).shadowRoot.querySelectorAll('ha-selector')].find((f) => f.label === label);
    if (!field) throw new Error(`no field "${label}"`);
    field.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
}, [GROUP_ROWS, label, value]);
const lists = (page) => page.evaluate((expr) => {
    const el = eval(expr);
    const { groups } = el._resolved();
    const out = Object.fromEntries(Object.entries(groups).map(([n, g]) => [n, g.ids]));
    const grouped = new Set(Object.values(out).flat());
    out[' ungrouped'] = el.discoveredSegmentIds.filter((id) => !grouped.has(id));
    return out;
}, PARTS);

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge');
});

test('the warp core component: its groups hold their parts; a drop moves a part, a move reorders a group', async ({ page }) => {
    await mountEditor(page, { type: 'custom:lcards-button', component: 'warp_core' });
    await expect.poll(async () => (await groupsEditor(page))?.sort()).toEqual(['Not in a group', 'antimatter', 'hatch', 'matter']);
    const before = await lists(page);
    expect(before.matter.length).toBe(8);
    expect(before[' ungrouped']).toContain('reaction_chamber');
    expect(before[' ungrouped']).not.toContain('matter_constrictor_1');

    // a drop: the reaction chamber into the hatch group, first
    await page.evaluate(([expr, l]) => eval(expr)._onAdded('hatch', l, new CustomEvent('item-added', { detail: { index: 0, data: { id: 'reaction_chamber', from: ' ungrouped' } } })), [PARTS, before]);
    await expect.poll(async () => (await lastChange(page))?.warp_core?.groups?.hatch?.segments).toEqual(['reaction_chamber', 'dilithium_hatch']);

    // a drop out of a group: the eighth matter segment to no group
    await page.evaluate(([expr, l]) => eval(expr)._onAdded(' ungrouped', l, new CustomEvent('item-added', { detail: { index: 0, data: { id: 'matter_constrictor_8', from: 'matter' } } })), [PARTS, await lists(page)]);
    await expect.poll(async () => (await lastChange(page))?.warp_core?.groups?.matter?.segments?.length).toBe(7);

    // a move: the first matter segment to the end
    const now = await lists(page);
    await page.evaluate(([expr, ids]) => eval(expr)._onMoved('matter', ids, new CustomEvent('item-moved', { detail: { oldIndex: 0, newIndex: ids.length - 1 } })), [PARTS, now.matter]);
    await expect.poll(async () => (await lastChange(page))?.warp_core?.groups?.matter?.segments?.at(-1)).toBe('matter_constrictor_1');
    // the other groups' settings stay
    expect((await lastChange(page)).warp_core.groups.hatch.segments).toEqual(['reaction_chamber', 'dilithium_hatch']);

    // an animation on the group, aimed at it
    await page.evaluate((expr) => eval(expr)._setGroupAnimations('matter', [{ trigger: 'on_tap', preset: 'pulse' }]), GROUP_ROWS);
    await expect.poll(async () => (await lastChange(page))?.animations).toEqual([{ trigger: 'on_tap', preset: 'pulse', target: 'matter' }]);

    await expectNoErrors(page);
});

test('an animation added in a group runs on it; the Effects tab offers the groups as targets', async ({ page }) => {
    await mountEditor(page, { type: 'custom:lcards-button', component: 'warp_core' });
    await expect.poll(async () => (await groupsEditor(page))?.length).toBe(4);
    // the matter group's own animation list: a new animation is aimed at the group
    await openGroup(page, 'matter');
    await page.evaluate((expr) => eval(expr).shadowRoot.querySelector('lcards-animation-editor')._addAnimation(), GROUP_ROWS);
    await expect.poll(async () => (await lastChange(page))?.animations?.map((a) => a.target)).toEqual(['matter']);

    // the Effects tab's editor lists the groups without the live card
    const options = await page.evaluate(() => {
        const ed = document.createElement('lcards-animation-editor');
        ed.groupTargets = window.__editor._drawingGroups();
        return { values: ed._getTargetOptions().map((o) => o.value), check: ed._validateSelector('matter') };
    });
    expect(options.values).toEqual(expect.arrayContaining(['matter', 'antimatter', 'hatch']));
    // a group name as the target is not a selector that matches nothing
    expect(options.check).toMatchObject({ type: 'success', count: 8 });
    await expectNoErrors(page);
});

test('a group row is a segment row for all its parts: entity, attribute, lighting in order, colours', async ({ page }) => {
    await mountEditor(page, { type: 'custom:lcards-button', component: 'warp_core' });
    await expect.poll(() => page.evaluate((expr) => [...(eval(expr)?.shadowRoot.querySelectorAll('lcards-form-section') ?? [])].map((s) => s.getAttribute('header')), GROUP_ROWS))
        .toEqual(['matter', 'hatch', 'antimatter']);
    // collapsed, a row says what the group is
    expect(await page.evaluate((expr) => eval(expr).shadowRoot.querySelector('lcards-form-section').getAttribute('secondary'), GROUP_ROWS)).toBe('8 segments · no entity yet');
    await openGroup(page, 'matter');
    const labels = () => page.evaluate((expr) => [...eval(expr).shadowRoot.querySelectorAll('ha-selector')].map((f) => f.label), GROUP_ROWS);
    // without an entity there is nothing to follow yet: only the entity (and the style's own fields)
    expect(await labels()).not.toContain('Attribute');
    await setField(page, 'Entity', 'input_number.lcards_test_power');
    await expect.poll(async () => (await lastChange(page))?.warp_core?.groups?.matter).toEqual({ entity: 'input_number.lcards_test_power' });
    await expect.poll(labels).toEqual(expect.arrayContaining(['Attribute', 'Light the segments in order by value', 'None lit at', 'All lit at']));
    await setField(page, 'All lit at', 80);
    await expect.poll(async () => (await lastChange(page))?.warp_core?.groups?.matter?.input).toEqual([0, 80]);
    // the drawing lights matter in order: switching that off makes it a state group, and the range goes
    await setField(page, 'Light the segments in order by value', false);
    await expect.poll(async () => (await lastChange(page))?.warp_core?.groups?.matter?.type).toBe('state');
    await expect.poll(labels).not.toContain('None lit at');
    // the group's colours are the segment's state colour lists, under the group's style
    expect(await page.evaluate((expr) => [...eval(expr).shadowRoot.querySelectorAll('lcards-color-section-v2')].map((c) => c.basePath), GROUP_ROWS))
        .toEqual(['warp_core.groups.matter.style.fill', 'warp_core.groups.matter.style.stroke']);
    // emptying the entity removes the key
    await setField(page, 'Entity', '');
    await expect.poll(async () => (await lastChange(page))?.warp_core?.groups?.matter?.entity).toBeUndefined();
    await expectNoErrors(page);
});

test('rows and pills point at their segments in the preview: hover highlights, opening a row or a click pulses', async ({ page }) => {
    await mountEditor(page, { type: 'custom:lcards-button', component: 'warp_core' });
    await expect.poll(async () => (await groupsEditor(page))?.length).toBe(4);
    await page.evaluate(() => { window.__spots = []; window.__editor._highlightSegments = (ids, o) => window.__spots.push([ids, !!o?.pulse]); });
    const spots = () => page.evaluate(() => window.__spots.splice(0));
    // a group row: the mouse over it shows the group's segments, and off it clears
    await page.evaluate((expr) => {
        const row = [...eval(expr).shadowRoot.querySelectorAll('lcards-form-section')].find((s) => s.getAttribute('header') === 'hatch');
        row.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
        row.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
        // touch has no hover: nothing
        row.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
    }, GROUP_ROWS);
    expect(await spots()).toEqual([[['dilithium_hatch'], false], [null, false]]);
    // opening the row pulses them
    await page.evaluate((expr) => {
        const row = [...eval(expr).shadowRoot.querySelectorAll('lcards-form-section')].find((s) => s.getAttribute('header') === 'hatch');
        row.dispatchEvent(new CustomEvent('expanded-changed', { detail: { expanded: true } }));
    }, GROUP_ROWS);
    expect(await spots()).toEqual([[['dilithium_hatch'], true]]);
    // the board: a pill is its segment, a group's name its segments; a click pulses
    await page.evaluate((expr) => {
        const root = eval(expr).shadowRoot;
        const pill = [...root.querySelectorAll('.pill')].find((p) => p.textContent.trim() === 'reaction_chamber');
        pill.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
        pill.click();
        root.querySelector('.box[data-box="matter"] .box-head').click();
    }, PARTS);
    const got = await spots();
    expect(got[0]).toEqual([['reaction_chamber'], false]);
    expect(got[1]).toEqual([['reaction_chamber'], true]);
    expect([got[2][0].length, got[2][1]]).toEqual([8, true]);
    await expectNoErrors(page);
});

test('a segment row offers Attribute once it has an entity, and commits it', async ({ page }) => {
    await mountEditor(page, { type: 'custom:lcards-button', component: 'dpad', dpad: { segments: { up: { entity: 'light.demo' } } } });
    const rows = `(() => (${PARTS}).shadowRoot.querySelector('lcards-unified-segment-editor:not([scope="groups"])'))()`;
    const open = (id) => page.evaluate(async ([expr, id]) => {
        const el = eval(expr); el._expandedSegments.add(id); el.requestUpdate(); await el.updateComplete;
    }, [rows, id]);
    await expect.poll(() => page.evaluate((expr) => !!eval(expr), rows)).toBe(true);
    await open('up');
    await open('down');
    // up has its own entity; down has none and the card has none
    expect(await page.evaluate(([expr]) => {
        const sec = [...eval(expr).shadowRoot.querySelectorAll('lcards-form-section')].find((s) => s.getAttribute('secondary') === 'up');
        return [...sec.querySelectorAll('ha-selector')].find((f) => f.label === 'Attribute')?.selector;
    }, [rows])).toEqual({ attribute: { entity_id: 'light.demo' } });
    expect(await page.evaluate(([expr]) => {
        const sec = [...eval(expr).shadowRoot.querySelectorAll('lcards-form-section')].find((s) => s.getAttribute('secondary') === 'down');
        return !![...sec.querySelectorAll('ha-selector')].find((f) => f.label === 'Attribute');
    }, [rows])).toBe(false);
    await page.evaluate(([expr]) => {
        const sec = [...eval(expr).shadowRoot.querySelectorAll('lcards-form-section')].find((s) => s.getAttribute('secondary') === 'up');
        [...sec.querySelectorAll('ha-selector')].find((f) => f.label === 'Attribute').dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'brightness' } }));
    }, [rows]);
    await expect.poll(async () => (await lastChange(page))?.dpad?.segments?.up).toEqual({ entity: 'light.demo', attribute: 'brightness' });
    await expectNoErrors(page);
});

test('the D-pad lists its nine parts the same way, and a group of them commits under dpad', async ({ page }) => {
    await mountEditor(page, { type: 'custom:lcards-button', component: 'dpad' });
    await expect.poll(() => groupsEditor(page)).toEqual(['Not in a group']);
    expect((await lists(page))[' ungrouped']).toEqual(['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right', 'center']);
    await page.evaluate(([expr, l]) => eval(expr)._onAdded('arrows', l, new CustomEvent('item-added', { detail: { index: 0, data: { id: 'up', from: ' ungrouped' } } })), [PARTS, { ...(await lists(page)), arrows: [] }]);
    await expect.poll(async () => (await lastChange(page))?.dpad?.groups?.arrows?.segments).toEqual(['up']);
    await expectNoErrors(page);
});

test('inline markup commits, and a group of your own can be added', async ({ page }) => {
    await mountEditor(page, { type: 'custom:lcards-button', svg: { content: '<svg viewBox="0 0 10 10"><rect id="a"/></svg>' } });
    await page.evaluate(() => {
        const deep = (r) => [...r.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? deep(e.shadowRoot) : [])]);
        const code = deep(window.__editor.shadowRoot).find((e) => e.tagName === 'HA-CODE-EDITOR');
        code.dispatchEvent(new CustomEvent('value-changed', { detail: { value: '<svg viewBox="0 0 10 10"><rect id="a"/><rect id="b"/></svg>' } }));
    });
    await expect.poll(async () => (await lastChange(page))?.svg?.content ?? '').toContain('id="b"');
    await page.evaluate(() => window.__editor._setConfigValue('svg.groups.row', { segments: ['a', 'b'] }));
    await expect.poll(() => groupsEditor(page)).toEqual(['row', 'Not in a group']);
    // switching to a file drops the markup; the picker offers a path or the media browser
    await page.evaluate(() => window.__editor._setSvgSourceMode('file'));
    await expect.poll(async () => (await lastChange(page))?.svg?.src).toBe('');
    expect((await lastChange(page)).svg.content).toBeUndefined();
    const modes = await page.evaluate(() => {
        const deep = (r) => [...r.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? deep(e.shadowRoot) : [])]);
        const picker = deep(window.__editor.shadowRoot).find((e) => e.tagName === 'LCARDS-ASSET-SOURCE-PICKER');
        return picker?.shadowRoot.querySelector('ha-selector.mode')?.selector.select.options.map((o) => o.value);
    });
    expect(modes).toEqual(['custom', 'media']);
    await expectNoErrors(page);
});
