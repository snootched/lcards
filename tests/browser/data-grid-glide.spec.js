/**
 * glide_changes: rows that move (a Home Assistant target sorted by state) glide to
 * their new place with anime.js createLayout; the moved cells are the same elements
 * (keyed by entity). Off, or under reduced motion, they jump. A row that only moved
 * does not flash for highlight_changes.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Raise power above shields and record where the power name cell is every frame. */
async function movePower(page, ms = 700) {
    return page.evaluate(async (ms) => {
        const card = /** @type {any} */ (window).__card;
        const cellOf = (name) => [...card.renderRoot.querySelectorAll('.grid-cell')].find(c => c.textContent.trim().toLowerCase().includes(name));
        const before = cellOf('power');
        const top0 = before.getBoundingClientRect().top;
        const shieldsTop0 = cellOf('shields').getBoundingClientRect().top;
        /** @type {Array<[number, number]>} */
        const tops = [];
        const t0 = performance.now();
        window.__setState('input_number.lcards_test_power', '90');
        await new Promise((resolve) => {
            const tick = () => {
                const t = performance.now() - t0;
                tops.push([t, before.getBoundingClientRect().top]);
                if (t < ms) requestAnimationFrame(tick); else resolve(undefined);
            };
            requestAnimationFrame(tick);
        });
        const after = cellOf('power');
        return { same: before === after, top0, shieldsTop0, end: after.getBoundingClientRect().top, tops };
    }, ms);
}

test('glide_changes: a row that passes another glides there; the cells are the same elements', async ({ page }) => {
    await mountCase(page, 'data-grid-glide', { width: '400', height: '200' });
    await page.waitForTimeout(500);
    const r = await movePower(page);
    expect(r.same, 'keyed: the power cell moved, not rewritten').toBe(true);
    expect(r.end).toBeGreaterThan(r.top0);
    const between = r.tops.filter(([, top]) => top > r.top0 + 2 && top < r.end - 2);
    expect(between.length, 'frames on the way').toBeGreaterThan(3);
    await expectNoErrors(page);
});

test('glide_changes: false jumps', async ({ page }) => {
    await mountCase(page, 'data-grid-glide', { width: '400', height: '200' });
    await page.evaluate(() => {
        const card = /** @type {any} */ (window).__card;
        window.__reconfigure({ ...card.config, glide_changes: false });
    });
    await page.waitForTimeout(500);
    const off = await movePower(page, 300);
    expect(off.tops.filter(([, top]) => top > off.top0 + 2 && top < off.end - 2)).toHaveLength(0);
    expect(off.end).toBeCloseTo(off.shieldsTop0, 0);
    await expectNoErrors(page);
});

test('glide_changes: after the glide every cell is where a jump puts it, styles intact (header rule)', async ({ page }) => {
    const settle = async (glide) => {
        await mountCase(page, 'data-grid-glide', { width: '400', height: '200' });
        if (!glide) await page.evaluate(() => window.__reconfigure({ ...window.__card.config, glide_changes: false }));
        await page.waitForTimeout(1200);
        return page.evaluate(async () => {
            window.__setState('input_number.lcards_test_power', '90');
            await new Promise(r => setTimeout(r, 1200));
            return [...window.__card.renderRoot.querySelectorAll('.grid-cell')].map(c => {
                const b = c.getBoundingClientRect();
                return `${c.textContent.trim()} ${b.top.toFixed(1)} ${b.height.toFixed(1)} ${getComputedStyle(c).borderBottomWidth} ${c.style.transform || '-'}`;
            });
        });
    };
    const glided = await settle(true);
    const jumped = await settle(false);
    expect(glided).toEqual(jumped);
    await expectNoErrors(page);
});

test('glide_changes: reduced motion jumps', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mountCase(page, 'data-grid-glide', { width: '400', height: '200' });
    await page.waitForTimeout(500);
    const r = await movePower(page, 300);
    expect(r.tops.filter(([, top]) => top > r.top0 + 2 && top < r.end - 2)).toHaveLength(0);
    await expectNoErrors(page);
});

test('highlight_changes: only the cell whose value changed flashes, not the row that moved past it', async ({ page }) => {
    await mountCase(page, 'data-grid-glide', { width: '400', height: '200' });
    await page.waitForTimeout(500);
    const flashed = await page.evaluate(async () => {
        const card = /** @type {any} */ (window).__card;
        const seen = [];
        const orig = card._animateCellChange.bind(card);
        card._animateCellChange = (r, c, h) => { seen.push(card._gridData[r][c]); return orig(r, c, h); };
        window.__setState('input_number.lcards_test_power', '90');
        await new Promise(r => setTimeout(r, 600));
        return seen;
    });
    expect(flashed.map(String)).toEqual(['90']);
    await expectNoErrors(page);
});

test('glide_changes: cells keep their size while they glide (the header does not swell)', async ({ page }) => {
    await mountCase(page, 'data-grid-glide', { width: '400', height: '200' });
    await page.waitForTimeout(1500);
    const worst = await page.evaluate(async () => {
        const cells = [...window.__card.renderRoot.querySelectorAll('.grid-cell')];
        // layout size: the highlight pulse scales the changed cell (a transform), which is not a swell
        const size = () => cells.map(c => [c.offsetWidth, c.offsetHeight]);
        const rest = size();
        let max = 0;
        const t0 = performance.now();
        window.__setState('input_number.lcards_test_power', '90');
        await new Promise(r => { const tick = () => {
            size().forEach(([w, h], i) => { max = Math.max(max, Math.abs(w - rest[i][0]), Math.abs(h - rest[i][1])); });
            if (performance.now() - t0 < 450) requestAnimationFrame(tick); else r(undefined);
        }; requestAnimationFrame(tick); });
        return max;
    });
    expect(worst, "whole-pixel offset sizes may round by 1").toBeLessThanOrEqual(1);
    await expectNoErrors(page);
});
