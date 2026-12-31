/**
 * A layout card that scrolls inside itself (`layout.scroll`, src/views/layout-scroll.js): the marks
 * at its edges with how many cells are past them, a tap on one, and the card of the selected item
 * coming into view (`view_layout.scroll_into_view`).
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

async function mount(page, layout, cards, width, height) {
    await page.setViewportSize({ width: 1000, height: 600 });
    await mountCase(page, 'button-lozenge'); // loads the bundle
    await page.evaluate(async ({ layout, cards, width, height }) => {
        if (!customElements.get('cell-card')) {
            customElements.define('cell-card', class extends HTMLElement {
                setConfig(c) { this.config = c; }
                connectedCallback() { this.style.cssText += ';display:block;height:100%;background:#345;box-sizing:border-box'; }
            });
        }
        const root = document.getElementById('mount');
        root.innerHTML = '';
        root.style.cssText = `width:${width}px;height:${height}px;padding:0`;
        const host = document.createElement('lcards-layout-card');
        host.setConfig({ type: 'custom:lcards-layout-card', console: 'scroll_test', layout, cards });
        root.appendChild(host);
        await host.updateComplete;
        window.__host = host;
    }, { layout, cards, width, height });
}

const state = (page) => page.evaluate(() => {
    const root = window.__host.shadowRoot;
    const grid = root.querySelector('#grid-root');
    return { left: Math.round(grid.scrollLeft), top: Math.round(grid.scrollTop), marks: [...root.querySelectorAll('.scroll-mark:not([hidden])')].map((m) => m.textContent).sort() };
});
const write = (page, values) => page.evaluate((v) => window.lcards.core.consoleStateService.set('scroll_test', v), values);

const TILES = Array.from({ length: 6 }, (_, i) => ({ type: 'custom:cell-card', view_layout: { scroll_into_view: { when: { key: 'place', state: `p${i}`, default: i === 0 } } } }));
const STRIP = { scroll: true, 'grid-template-columns': Array(6).fill('100px').join(' '), 'grid-template-rows': 'minmax(0, 1fr)', 'grid-gap': '4px' };

test('a strip: marks with counts at its edges, a tap moves it, the selected tile comes into view', async ({ page }) => {
    await mount(page, STRIP, TILES, 320, 56);
    await expect.poll(() => state(page)).toEqual({ left: 0, top: 0, marks: ['4 ▸'] });
    await page.locator('.scroll-mark.right').click();
    await expect.poll(() => state(page)).toEqual({ left: 174, top: 0, marks: ['2 ▸', '◂ 2'] });
    await page.locator('.scroll-mark.right').click();
    await expect.poll(async () => (await state(page)).left).toBe(300);
    await expect(page.locator('.scroll-mark.right')).toBeHidden();
    await expect(page.locator('.scroll-mark.left')).toHaveAttribute('aria-label', '4 more to the left');
    // selected elsewhere: the strip moves to the tile, clear of the marks
    await write(page, { place: 'p1' });
    await expect.poll(async () => (await state(page)).left).toBe(70);
    // a tile in view moves nothing, and a write of the same value leaves a strip scrolled by hand alone
    await write(page, { place: 'p2' });
    await page.evaluate(() => { window.__host.shadowRoot.querySelector('#grid-root').scrollLeft = 300; });
    await write(page, { place: 'p2' });
    await page.waitForTimeout(400);
    expect((await state(page)).left).toBe(300);
});

test('a strip that was hidden opens at the selected tile', async ({ page }) => {
    await mount(page, STRIP, TILES, 320, 56);
    await page.evaluate(() => { document.getElementById('mount').style.display = 'none'; });
    await write(page, { place: 'p5' });
    await page.waitForTimeout(100);
    await page.evaluate(() => { document.getElementById('mount').style.display = ''; });
    await expect.poll(async () => (await state(page)).left).toBe(300);
});

test('with two conditions holding, a strip shown again goes to the one selected last', async ({ page }) => {
    const cards = TILES.map((c, i) => (i === 5 ? { ...c, view_layout: { scroll_into_view: { when: { key: 'tracker', state: 'on', default: false } } } } : c));
    await mount(page, STRIP, cards, 320, 56);
    await write(page, { tracker: true });
    await expect.poll(async () => (await state(page)).left).toBe(300);
    await page.evaluate(() => { document.getElementById('mount').style.display = 'none'; });
    await page.waitForTimeout(100);
    await page.evaluate(() => { document.getElementById('mount').style.display = ''; });
    await page.waitForTimeout(200);
    expect((await state(page)).left).toBe(300);
    // it is let go: the next time the strip opens at the place
    await write(page, { tracker: false });
    await page.evaluate(() => { document.getElementById('mount').style.display = 'none'; });
    await page.waitForTimeout(100);
    await page.evaluate(() => { document.getElementById('mount').style.display = ''; });
    await expect.poll(async () => (await state(page)).left).toBe(0);
});

test('a column: a tab at the foot, nothing while everything fits, and none without scroll or while editing', async ({ page }) => {
    const rows = { scroll: true, 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': Array(5).fill('minmax(72px, 1fr)').join(' '), 'grid-gap': '0px' };
    const cards = Array.from({ length: 5 }, () => ({ type: 'custom:cell-card' }));
    await mount(page, rows, cards, 300, 200);
    await expect.poll(() => state(page)).toEqual({ left: 0, top: 0, marks: ['3 more ▾'] });
    await page.locator('.scroll-mark.down').click();
    await expect.poll(async () => (await state(page)).top).toBe(120);
    // the block grows: all five fit
    await page.evaluate(() => { document.getElementById('mount').style.height = '400px'; });
    await expect.poll(() => state(page)).toEqual({ left: 0, top: 0, marks: [] });
    await page.evaluate(() => { document.getElementById('mount').style.height = '200px'; window.__host.editing = true; });
    await expect(page.locator('.scroll-mark')).toHaveCount(0);
    await mount(page, { ...rows, scroll: undefined }, cards, 300, 200);
    await page.waitForTimeout(100);
    await expect(page.locator('.scroll-mark')).toHaveCount(0);
});

test('the selected card stays in view when what selected it takes room from the grid a moment later', async ({ page }) => {
    // (a tile that opens a drawer under its column: it was in view when it was tapped, and lay past the foot after, 2026-12-29)
    const column = { ...STRIP, 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': Array(6).fill('60px').join(' ') };
    await mount(page, column, TILES, 200, 400);
    await write(page, { place: 'p4' });
    await page.waitForTimeout(150);
    expect((await state(page)).top).toBe(0);
    await page.evaluate(() => { document.getElementById('mount').style.height = '200px'; });
    await expect.poll(async () => (await state(page)).top).toBeGreaterThan(110);
    // later on the grid stays where it is put
    await page.waitForTimeout(1600);
    await page.evaluate(() => { window.__host.shadowRoot.querySelector('#grid-root').scrollTop = 0; });
    await page.evaluate(() => { document.getElementById('mount').style.height = '190px'; });
    await page.waitForTimeout(300);
    expect((await state(page)).top).toBe(0);
});

test('a narrow column (a rail): the mark is a strip over its last row, one at a time while it is low', async ({ page }) => {
    const rows = { scroll: true, 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': Array(5).fill('minmax(32px, 1fr)').join(' '), 'grid-gap': '0px' };
    await mount(page, rows, Array.from({ length: 5 }, () => ({ type: 'custom:cell-card' })), 110, 90);
    // (two rows are whole over it, what is under it counts as past it)
    await expect.poll(() => state(page)).toEqual({ left: 0, top: 0, marks: ['3 more ▾'] });
    const strip = () => page.evaluate(() => { const m = window.__host.shadowRoot.querySelector('.scroll-mark:not([hidden])'), a = m.getBoundingClientRect(), b = document.getElementById('mount').getBoundingClientRect(); return [a.width, Math.round(b.bottom - a.bottom)]; });
    expect(await strip()).toEqual([110, 0]);
    await page.locator('.scroll-mark.down').click();
    await expect.poll(async () => (await state(page)).top).toBeGreaterThan(0);
    await page.evaluate(() => { const g = window.__host.shadowRoot.querySelector('#grid-root'); g.scrollTop = g.scrollHeight; });
    await expect.poll(async () => (await state(page)).marks).toEqual([expect.stringMatching(/▴/)]);
});
