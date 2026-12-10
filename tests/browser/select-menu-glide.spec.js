/**
 * glide_changes on the select menu: when the entity's option list changes order, the
 * options keep their buttons (keyed by value) and glide to their new place; a new
 * option appears, a removed one goes. Off, they jump.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Reverse the options and record where the Auto button is every frame. */
async function reverse(page, ms = 700) {
    return page.evaluate(async (ms) => {
        const card = /** @type {any} */ (window).__card;
        const buttons = () => [...card.renderRoot.querySelectorAll('.sm-grid > lcards-button')];
        const byValue = (v) => buttons().find(b => b.config?.text?.name?.content === v || b.config?._optionValue === v || JSON.stringify(b.config).includes(`"${v}"`));
        const auto = byValue('Auto');
        const top0 = auto.getBoundingClientRect().top;
        const tops = [];
        const t0 = performance.now();
        window.__setState('input_select.demo_mode', { attributes: { options: ['Off', 'Heat', 'Cool', 'Auto'] } });
        await new Promise((resolve) => {
            const tick = () => {
                const t = performance.now() - t0;
                tops.push(auto.getBoundingClientRect().top);
                if (t < ms) requestAnimationFrame(tick); else resolve(undefined);
            };
            requestAnimationFrame(tick);
        });
        const last = buttons().at(-1);
        return { same: last === auto, top0, end: auto.getBoundingClientRect().top, lastTop: last.getBoundingClientRect().top, tops, count: buttons().length };
    }, ms);
}

test('glide_changes: reordered options keep their buttons and glide there', async ({ page }) => {
    await mountCase(page, 'select-menu-glide', { width: '300', height: '300' });
    await page.waitForTimeout(600);
    const r = await reverse(page);
    expect(r.count).toBe(4);
    expect(r.same, 'Auto moved to the end as the same button').toBe(true);
    expect(r.end).toBeGreaterThan(r.top0 + 20);
    expect(r.tops.filter(top => top > r.top0 + 2 && top < r.end - 2).length, 'frames on the way').toBeGreaterThan(3);
    await expectNoErrors(page);
});

test('glide_changes: false jumps', async ({ page }) => {
    await mountCase(page, 'select-menu-glide', { width: '300', height: '300' });
    await page.evaluate(() => window.__reconfigure({ ...window.__card.config, glide_changes: false }));
    await page.waitForTimeout(600);
    const r = await reverse(page, 300);
    expect(r.same).toBe(true);
    expect(r.tops.filter(top => top > r.top0 + 2 && top < r.end - 2)).toHaveLength(0);
    await expectNoErrors(page);
});

test('glide_changes: an added option appears and a removed one goes', async ({ page }) => {
    await mountCase(page, 'select-menu-glide', { width: '300', height: '300' });
    await page.waitForTimeout(600);
    const count = await page.evaluate(async () => {
        window.__setState('input_select.demo_mode', { attributes: { options: ['Auto', 'Cool', 'Dry', 'Heat'] } });
        await new Promise(r => setTimeout(r, 800));
        const buttons = [...window.__card.renderRoot.querySelectorAll('.sm-grid > lcards-button')];
        return { n: buttons.length, opacities: buttons.map(b => getComputedStyle(b).opacity) };
    });
    expect(count.n).toBe(4);
    expect(count.opacities.every(o => Number(o) > 0.9), 'nothing left half faded').toBe(true);
    await expectNoErrors(page);
});

test('glide_changes: after the glide each button has the place and styles a jump gives it', async ({ page }) => {
    const settle = async (glide) => {
        await mountCase(page, 'select-menu-glide', { width: '300', height: '300' });
        if (!glide) await page.evaluate(() => window.__reconfigure({ ...window.__card.config, glide_changes: false }));
        await page.waitForTimeout(600);
        return page.evaluate(async () => {
            window.__setState('input_select.demo_mode', { attributes: { options: ['Off', 'Heat', 'Cool', 'Auto'] } });
            await new Promise(r => setTimeout(r, 900));
            return [...window.__card.renderRoot.querySelectorAll('.sm-grid > lcards-button')].map(b => {
                const r = b.getBoundingClientRect();
                return `${r.top.toFixed(1)} ${r.height.toFixed(1)} {${(b.getAttribute('style') || '').trim()}}`;
            });
        });
    };
    const glided = await settle(true);
    const jumped = await settle(false);
    expect(glided).toEqual(jumped);
    await expectNoErrors(page);
});
