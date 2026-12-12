/**
 * The edit dock's width: drag its left edge to resize it. While dragging only the
 * dock moves; on release the width is saved on the device and the grid beside the
 * dock makes room once. Double-click resets; the width is kept for the next dock.
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

const VIEW = {
    type: 'custom:lcards-layout-view',
    layout: {
        height: '500px',
        'grid-template-columns': '1fr 1fr',
        'grid-template-rows': '1fr 1fr',
        'grid-template-areas': '"a b" "c d"',
        entrance: { preset: 'fade' },
    },
    cards: [],
};

async function mountView(page) {
    await page.setViewportSize({ width: 1400, height: 900 });
    await mountCase(page, 'button-lozenge'); // loads the bundle
    await page.evaluate(async (viewConfig) => {
        localStorage.removeItem('lcards-edit-dock-width');
        document.getElementById('mount').innerHTML = '';
        const view = document.createElement('lcards-layout-view');
        view.style.cssText = 'position:absolute;left:0;top:0;width:1200px;';
        view.path = ['views', 0];
        view.setConfig(viewConfig);
        view.cards = [];
        view.lovelace = { editMode: true, config: { views: [viewConfig] }, saveConfig: async () => {} };
        window.__view = view;
        document.body.appendChild(view);
        await customElements.whenDefined('lcards-grid-edit-overlay');
        await new Promise(r => setTimeout(r, 300));
        const ov = view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        ov._openDock({ settings: true });
        await ov.updateComplete;
        await new Promise(r => setTimeout(r, 100));
    }, VIEW);
}

const state = (page) => page.evaluate(() => {
    const ov = window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay');
    const dock = ov.shadowRoot.querySelector('.edit-dock');
    return {
        dock: Math.round(dock.getBoundingClientRect().width),
        padding: parseFloat(getComputedStyle(window.__view).paddingRight),
        saved: localStorage.getItem('lcards-edit-dock-width'),
    };
});

test('dragging the dock edge resizes it, saves the width and makes room once on release', async ({ page }) => {
    await mountView(page);
    expect(await state(page)).toEqual({ dock: 340, padding: 340, saved: null });

    const handle = page.locator('lcards-layout-view lcards-grid-edit-overlay .edit-dock-resize');
    const box = await handle.boundingBox();
    const x = box.x + box.width / 2, y = box.y + 200;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 80, y, { steps: 4 });
    // mid-drag: the dock is wider, the grid's room is not changed yet
    const mid = await state(page);
    expect(mid.dock).toBe(420);
    expect(mid.padding).toBe(340);
    await page.mouse.up();
    await expect.poll(() => state(page)).toEqual({ dock: 420, padding: 420, saved: '420' });

    // the next dock opens at the saved width
    await page.evaluate(async () => {
        const ov = window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        ov._openDock(null); await ov.updateComplete;
        ov._openDock({ settings: true }); await ov.updateComplete;
    });
    expect((await state(page)).dock).toBe(420);

    // double-click: back to the default
    await handle.dblclick();
    await expect.poll(() => state(page)).toEqual({ dock: 340, padding: 340, saved: null });
});

test('the dock width keeps to its limits', async ({ page }) => {
    await mountView(page);
    const handle = page.locator('lcards-layout-view lcards-grid-edit-overlay .edit-dock-resize');
    const box = await handle.boundingBox();
    const x = box.x + box.width / 2, y = box.y + 200;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 400, y, { steps: 4 });   // narrower than the minimum
    await page.mouse.up();
    await expect.poll(async () => (await state(page)).dock).toBe(280);
    await page.mouse.move(x + 60, y);
    await page.mouse.down();
    await page.mouse.move(x - 1000, y, { steps: 4 });  // wider than the maximum (720, or 60% of 1400)
    await page.mouse.up();
    await expect.poll(async () => (await state(page)).dock).toBe(720);
});
