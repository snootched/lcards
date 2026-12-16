/**
 * The built-in warp core drawing (svg.src: builtin:warp_core) and SVG groups
 * (reports/schematic-plan.md): every part draws in its markup colour, a part on its own
 * entity takes its number colour, a tap on the hatch opens more-info; the groups bind one
 * value each, the pulse runs on the glow layer, a user animation can target a group.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const PARTS = ['matter_injector', 'matter_constrictor_8', 'matter_constrictor_1', 'reaction_chamber', 'dilithium_hatch',
    'chamber_windows_left', 'power_transfer_right', 'antimatter_constrictor_1', 'antimatter_constrictor_8', 'antimatter_injector'];

const fills = (page) => page.evaluate((ids) => {
    const root = /** @type {any} */ (window).__card.shadowRoot;
    return Object.fromEntries(ids.map((id) => [id, root.querySelector(`#${id}`)?.getAttribute('fill') ?? null]));
}, PARTS);

test('the built-in warp core draws every part, follows a part entity and taps through to more-info', async ({ page }) => {
    const card = await mountCase(page, 'button-schematic-warp-core', { width: '300', height: '640' });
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

test('svg groups: one value lights a stack, the pulse follows its entity, a part override wins', async ({ page }) => {
    await mountCase(page, 'button-schematic-warp-core-groups', { width: '300', height: '640' });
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

    // the pulse: one animation per glow pill, faster as power rises
    const glow = () => page.evaluate(() => {
        const pills = [.../** @type {any} */ (window).__card.shadowRoot.querySelectorAll('[data-lcards-group~="pulse"] > *')];
        return { pills: pills.length, perPill: [...new Set(pills.map((p) => p.getAnimations().length))], rate: pills[0]?.getAnimations()[0]?.playbackRate ?? null };
    });
    await expect.poll(async () => (await glow()).perPill).toEqual([1]);
    expect((await glow()).pills).toBe(16);
    await page.evaluate(() => window.__setState('input_number.lcards_test_power', '10'));
    await expect.poll(async () => (await glow()).rate).not.toBeNull();
    const slow = (await glow()).rate;
    await page.evaluate(() => window.__setState('input_number.lcards_test_power', '95'));
    await expect.poll(async () => (await glow()).rate).toBeGreaterThan(slow * 2);

    // the user's animation aimed at the matter group reaches its parts
    const strokeAnims = () => page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.querySelector('#matter_constrictor_1').getAnimations().length);
    await expect.poll(strokeAnims).toBeGreaterThan(0);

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
