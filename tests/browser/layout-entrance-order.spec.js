/**
 * The entrance's area order list in the grid edit overlay (Grid settings,
 * Entrance, Area order): the areas listed in the order they come on, a drag or
 * the arrows number them all, the eye switches an area's entrance off, and
 * "Automatic order" clears the numbers. Each change is saved to the view's
 * layout.areas (the keys each area's own settings write).
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

const VIEW = {
    type: 'custom:lcards-layout-view',
    layout: {
        height: '600px',
        'grid-template-columns': '1fr 1fr 1fr',
        'grid-template-rows': '60px 1fr 60px',
        'grid-template-areas': '"header header header" "left centre right" "footer footer footer"',
        'grid-gap': '6px',
        areas: { header: { background: 'red' } },
        entrance: { preset: 'fade' },
    },
    cards: [],
};

async function mountView(page) {
    await page.setViewportSize({ width: 1400, height: 900 });
    await mountCase(page, 'button-lozenge'); // loads the bundle
    await page.evaluate(async (viewConfig) => {
        document.getElementById('mount').innerHTML = '';
        window.__saves = [];
        const view = document.createElement('lcards-layout-view');
        view.style.cssText = 'position:absolute;left:0;top:0;width:900px;';
        view.path = ['views', 0];
        view.setConfig(viewConfig);
        view.cards = [];
        view.lovelace = {
            editMode: true,
            config: { views: [viewConfig] },
            saveConfig: async (cfg) => { window.__saves.push(cfg); },
        };
        window.__view = view;
        document.body.appendChild(view);
        await customElements.whenDefined('lcards-grid-edit-overlay');
        await new Promise(r => setTimeout(r, 300));
        const ov = view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        ov._openDock({ settings: true });
        await ov.updateComplete;
    }, VIEW);
    await page.waitForFunction(() => !!window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay')
        ?.shadowRoot.querySelector('lcards-entrance-area-order')?.shadowRoot?.querySelector('.row'));
}

/** The list's rows as "position name" (a skipped area: "- name"). */
const rows = (page) => page.evaluate(() => {
    const list = window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay').shadowRoot.querySelector('lcards-entrance-area-order');
    return [...list.shadowRoot.querySelectorAll('.row')].map(r => `${r.querySelector('.pos').textContent} ${r.dataset.area}`);
});

/** The last saved layout.areas. */
const savedAreas = (page) => page.evaluate(() => window.__saves.at(-1)?.views?.[0]?.layout?.areas);

const list = (page) => page.locator('lcards-layout-view lcards-grid-edit-overlay lcards-entrance-area-order');

test('the list shows the automatic order, and a drag numbers every area', async ({ page }) => {
    await mountView(page);
    expect(await rows(page)).toEqual(['1 header', '2 left', '3 centre', '4 right', '5 footer']);

    // Drag footer onto header: footer first, the rest keep their order.
    await list(page).locator('.row[data-area="footer"] .drag-handle').dragTo(list(page).locator('.row[data-area="header"]'));
    await expect.poll(() => rows(page)).toEqual(['1 footer', '2 header', '3 left', '4 centre', '5 right']);
    expect(await savedAreas(page)).toEqual({
        footer: { entrance: { order: 1 } },
        header: { background: 'red', entrance: { order: 2 } },
        left: { entrance: { order: 3 } },
        centre: { entrance: { order: 4 } },
        right: { entrance: { order: 5 } },
    });
});

test('arrows move an area, the eye skips it, automatic order clears the numbers', async ({ page }) => {
    await mountView(page);
    // centre up one place
    await list(page).locator('.row[data-area="centre"] ha-icon-button').nth(0).click();
    await expect.poll(() => rows(page)).toEqual(['1 header', '2 centre', '3 left', '4 right', '5 footer']);

    // header: no entrance (always there); it moves to the end, unnumbered
    await list(page).locator('.row[data-area="header"] ha-icon-button').nth(2).click();
    await expect.poll(() => rows(page)).toEqual(['1 centre', '2 left', '3 right', '4 footer', '- header']);
    expect((await savedAreas(page)).header).toEqual({ background: 'red', entrance: { skip: true } });

    // back to automatic: the numbers go, the skip and the other settings stay
    await list(page).locator('ha-button').click();
    await expect.poll(() => savedAreas(page)).toEqual({ header: { background: 'red', entrance: { skip: true } } });
    expect(await rows(page)).toEqual(['1 left', '2 centre', '3 right', '4 footer', '- header']);
});

/** The grid overlay's classes for an area's outline. */
const areaClass = (page, name) => page.evaluate((n) => window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay')
    .shadowRoot.querySelector(`#ao-${n}`).className, name);

test('pointing at a row outlines its area on the grid; clicking its name pulses it', async ({ page }) => {
    await mountView(page);
    const row = list(page).locator('.row[data-area="centre"]');
    await row.hover();
    await expect.poll(() => areaClass(page, 'centre')).toContain('highlighted');
    expect(await areaClass(page, 'left')).not.toContain('highlighted');
    // off the list: the outline goes
    await page.mouse.move(5, 5);
    await expect.poll(() => areaClass(page, 'centre')).not.toContain('highlighted');

    // a click (or a tap) on the name: a pulse that ends by itself
    await list(page).locator('.row[data-area="footer"] .name').click();
    await expect.poll(() => areaClass(page, 'footer')).toContain('pulsed');
    await expect.poll(() => areaClass(page, 'footer'), { timeout: 4000 }).not.toContain('pulsed');
    // clicking a name changes nothing in the config
    expect(await page.evaluate(() => window.__saves.length)).toBe(0);
});

test('a layout with one area still lists it: its entrance can be switched off and it can be shown', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await mountCase(page, 'button-lozenge');
    const one = { ...VIEW, layout: { ...VIEW.layout, 'grid-template-columns': '1fr 1fr', 'grid-template-rows': '1fr', 'grid-template-areas': '"main ."', areas: {} } };
    await page.evaluate(async (viewConfig) => {
        document.getElementById('mount').innerHTML = '';
        window.__saves = [];
        const view = document.createElement('lcards-layout-view');
        view.style.cssText = 'position:absolute;left:0;top:0;width:900px;';
        view.path = ['views', 0];
        view.setConfig(viewConfig);
        view.cards = [];
        view.lovelace = { editMode: true, config: { views: [viewConfig] }, saveConfig: async (cfg) => { window.__saves.push(cfg); } };
        window.__view = view;
        document.body.appendChild(view);
        await customElements.whenDefined('lcards-grid-edit-overlay');
        await new Promise(r => setTimeout(r, 300));
        const ov = view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        ov._openDock({ settings: true });
        await ov.updateComplete;
    }, one);
    await expect.poll(() => rows(page)).toEqual(['1 main']);
    // nothing to reorder: no drag handle, no arrows
    await expect(list(page).locator('.row[data-area="main"] .drag-handle')).toHaveClass(/off/);
    await expect(list(page).locator('.row[data-area="main"] ha-icon-button').nth(0)).toHaveAttribute('disabled', '');
    await list(page).locator('.row[data-area="main"] ha-icon-button').nth(2).click();
    await expect.poll(() => savedAreas(page)).toEqual({ main: { entrance: { skip: true } } });
});
