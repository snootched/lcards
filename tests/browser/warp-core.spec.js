/**
 * The warp core component (component: warp_core) and drawing groups
 * (reports/schematic-plan.md): every part draws in its markup colour, a part on its own
 * entity takes its number colour, a tap on the hatch opens more-info; the groups bind one
 * value each, a user animation can target a group. A
 * custom SVG takes the same groups (svg.groups).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const PARTS = ['matter_injector', 'matter_constrictor_8', 'matter_constrictor_1', 'reaction_chamber', 'dilithium_hatch',
    'chamber_windows_left', 'power_transfer_right', 'antimatter_constrictor_1', 'antimatter_constrictor_8', 'antimatter_injector'];

const fills = (page) => page.evaluate((ids) => {
    const root = /** @type {any} */ (window).__card.shadowRoot;
    return Object.fromEntries(ids.map((id) => [id, root.querySelector(`#${id}`)?.getAttribute('fill') ?? null]));
}, PARTS);

test('the warp core component draws every part, follows a part entity and taps through to more-info', async ({ page }) => {
    const card = await mountCase(page, 'button-warp-core', { width: '300', height: '640' });
    await expect.poll(async () => Object.values(await fills(page)).every((f) => f && f !== 'none')).toBe(true);
    const f = await fills(page);
    // pairs share their kind's colour; kinds differ
    expect(f.matter_constrictor_8).toBe(f.antimatter_constrictor_8);
    expect(f.matter_injector).not.toBe(f.matter_constrictor_8);
    expect(f.dilithium_hatch).not.toBe(f.reaction_chamber);

    await page.evaluate(() => window.__setState('input_number.lcards_test_power', '90'));
    await expect.poll(async () => (await fills(page)).matter_constrictor_1).toBe('#ff6600');

    const box = await card.evaluate((el) => {
        const r = /** @type {any} */ (el).shadowRoot.querySelector('#dilithium_hatch').getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    await page.mouse.click(box.x, box.y);
    await expect.poll(() => page.evaluate(() => window.__events.filter((e) => e.type === 'hass-more-info').map((e) => e.detail?.entityId))).toContain('input_number.lcards_test_shields');

    await card.screenshot({ path: test.info().outputPath('warp-core.png') });
    if (process.env.SCHEMATIC_SHOT) await card.screenshot({ path: process.env.SCHEMATIC_SHOT });
    await expectNoErrors(page);
});

const MATTER = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `matter_constrictor_${n}`);
const fillsOf = (page, ids) => page.evaluate((list) => {
    const root = /** @type {any} */ (window).__card.shadowRoot;
    return list.map((id) => root.querySelector(`#${id}`)?.getAttribute('fill') ?? null);
}, ids);

test('warp core groups: one value lights a stack, a part override wins, an animation runs on a group', async ({ page }) => {
    await mountCase(page, 'button-warp-core-groups', { width: '300', height: '640' });
    await page.evaluate(() => window.__setState('input_number.lcards_test_temperature', '40'));
    // 40 of 0..80: the first four lit (one colour), the next three dim (another), the eighth the user's
    await expect.poll(async () => {
        const f = await fillsOf(page, MATTER);
        return [new Set(f.slice(0, 4)).size, new Set(f.slice(4, 7)).size, f[0] !== f[4], f[7]];
    }).toEqual([1, 1, true, '#ff00ff']);
    const litColour = (await fillsOf(page, MATTER))[0];
    await page.evaluate(() => window.__setState('input_number.lcards_test_temperature', '75'));
    await expect.poll(async () => (await fillsOf(page, MATTER)).slice(0, 7).every((c) => c === litColour)).toBe(true);
    await page.evaluate(() => window.__setState('input_number.lcards_test_temperature', '0'));
    await expect.poll(async () => (await fillsOf(page, MATTER)).slice(0, 7).some((c) => c === litColour)).toBe(false);

    // the user's animation aimed at the matter group reaches its parts
    const strokeAnims = () => page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.querySelector('#matter_constrictor_1').getAnimations().length);
    await expect.poll(strokeAnims).toBeGreaterThan(0);
    // and stays out of the card's own scope: there "matter" matches nothing, and the card
    // used to fall back to pulsing the whole button
    // (a pulse, the editor's default preset, scales the parts)
    const cardScope = () => page.evaluate(() => {
        const card = /** @type {any} */ (window).__card;
        const scope = /** @type {any} */ (window).lcards.core.animationManager.scopes.get(card._getAnimationSetup().overlayId);
        return scope ? (scope.overlay?.animations ?? []).map((a) => a.target ?? null) : null;
    });
    await expect.poll(cardScope).not.toBeNull();
    expect(await cardScope()).not.toContain('matter');
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.querySelector('#matter_constrictor_3').style.transform)).toContain('scale');

    // the hatch taps through to its entity's more-info
    const box = await page.evaluate(() => {
        const r = /** @type {any} */ (window).__card.shadowRoot.querySelector('#dilithium_hatch').getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    await page.mouse.click(box.x, box.y);
    await expect.poll(() => page.evaluate(() => window.__events.filter((e) => e.type === 'hass-more-info').map((e) => e.detail?.entityId))).toContain('light.demo');
    if (process.env.SCHEMATIC_SHOT) await page.locator('#mount > *').first().screenshot({ path: process.env.SCHEMATIC_SHOT.replace('.png', '-groups.png') });
    await expectNoErrors(page);
});

test('a custom SVG takes the same groups: one in its markup, one in svg.groups', async ({ page }) => {
    await mountCase(page, 'button-svg-groups', { width: '300', height: '120' });
    const f = (ids) => fillsOf(page, ids);
    const CELLS = ['cell_1', 'cell_2', 'cell_3'];
    // 30 of 0..100 over three cells: the first lit in the markup colour (active), the others dim (inactive)
    await page.evaluate(() => window.__setState('input_number.lcards_test_power', '30'));
    await expect.poll(async () => {
        const c = await f(CELLS);
        return [c[0], c[1] === c[2], c[1] !== '#00ff00'];
    }).toEqual(['#00ff00', true, true]);
    const dim = (await f(CELLS))[2];
    // the group's number colour (above:40) applies to the lit parts only: at 50 two are lit and red, the third stays dim
    await page.evaluate(() => window.__setState('input_number.lcards_test_power', '50'));
    await expect.poll(() => f(CELLS)).toEqual(['#ff0000', '#ff0000', dim]);
    await page.evaluate(() => window.__setState('input_number.lcards_test_power', '100'));
    await expect.poll(() => f(CELLS)).toEqual(['#ff0000', '#ff0000', '#ff0000']);
    // an unavailable entity: the group's unavailable colour, not the unlit one
    await page.evaluate(() => window.__setState('input_number.lcards_test_power', 'unavailable'));
    await expect.poll(() => f(CELLS)).toEqual(['#0000ff', '#0000ff', '#0000ff']);

    // the YAML group's own state colours reach both lamps, and a tap opens more-info
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await expect.poll(() => f(['lamp_a', 'lamp_b'])).toEqual(['#ffcc00', '#ffcc00']);
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(() => f(['lamp_a', 'lamp_b'])).toEqual(['#333333', '#333333']);
    const box = await page.evaluate(() => {
        const r = /** @type {any} */ (window).__card.shadowRoot.querySelector('#lamp_b').getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    await page.mouse.click(box.x, box.y);
    await expect.poll(() => page.evaluate(() => window.__events.filter((e) => e.type === 'hass-more-info').map((e) => e.detail?.entityId))).toContain('light.demo');
    await expectNoErrors(page);
});

test('highlightSegments points at segments for the editor: outlined, the others dimmed, a pulse clears itself', async ({ page }) => {
    await mountCase(page, 'button-warp-core', { width: '300', height: '640' });
    const look = () => page.evaluate(() => {
        const root = /** @type {any} */ (window).__card.shadowRoot;
        const of = (id) => { const cs = getComputedStyle(root.querySelector(`#${id}`)); return { opacity: cs.opacity, strokeWidth: cs.strokeWidth, pulsing: cs.animationName !== 'none' }; };
        return { hatch: of('dilithium_hatch'), other: of('matter_injector') };
    });
    await expect.poll(async () => (await look()).other.opacity).toBe('1');
    await page.evaluate(() => /** @type {any} */ (window).__card.highlightSegments(['dilithium_hatch']));
    expect(await look()).toEqual({ hatch: { opacity: '1', strokeWidth: '3px', pulsing: false }, other: { opacity: '0.25', strokeWidth: expect.any(String), pulsing: false } });
    // a pulse on another segment, then back to the one still pointed at
    await page.evaluate(() => /** @type {any} */ (window).__card.highlightSegments(['matter_injector'], { pulse: true }));
    expect((await look()).other).toMatchObject({ strokeWidth: '3px', pulsing: true });
    await expect.poll(async () => (await look()).hatch.strokeWidth, { timeout: 5000 }).toBe('3px');
    expect((await look()).other.opacity).toBe('0.25');
    await page.evaluate(() => /** @type {any} */ (window).__card.highlightSegments(null));
    expect((await look()).other.opacity).toBe('1');
    expect((await look()).hatch.strokeWidth).not.toBe('3px');
    await expectNoErrors(page);
});

test('a red alert recolours the warp core (its colours are palette variables)', async ({ page }) => {
    await mountCase(page, 'button-warp-core', { width: '300', height: '640' });
    const read = () => page.evaluate(() => ['matter_constrictor_1', 'reaction_chamber', 'power_transfer_left']
        .map((id) => /** @type {any} */ (window).__card.shadowRoot.querySelector(`#${id}`).getAttribute('fill')));
    await expect.poll(async () => (await read()).every((f) => f && f !== 'none')).toBe(true);
    const before = await read();
    await page.evaluate(() => /** @type {any} */ (window).lcards.alert.red());
    await expect.poll(async () => (await read()).map((f, i) => f !== before[i])).toEqual([true, true, true]);
    await page.evaluate(() => /** @type {any} */ (window).lcards.alert.off());
    await expect.poll(read).toEqual(before);
    await expectNoErrors(page);
});
