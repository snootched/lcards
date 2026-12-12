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
    return [...list.shadowRoot.querySelectorAll('.row')].map(r => `${r.querySelector('.pos').textContent} ${r.dataset.key}`);
});

/** The last saved layout.areas. */
const savedAreas = (page) => page.evaluate(() => window.__saves.at(-1)?.views?.[0]?.layout?.areas);

const list = (page) => page.locator('lcards-layout-view lcards-grid-edit-overlay lcards-entrance-area-order');

test('the list shows the automatic order, and a drag numbers every area', async ({ page }) => {
    await mountView(page);
    expect(await rows(page)).toEqual(['1 header', '2 left', '3 centre', '4 right', '5 footer']);

    // Drag footer onto header: footer first, the rest keep their order.
    await list(page).locator('.row[data-key="footer"] .drag-handle').dragTo(list(page).locator('.row[data-key="header"]'));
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
    await list(page).locator('.row[data-key="centre"] ha-icon-button').nth(0).click();
    await expect.poll(() => rows(page)).toEqual(['1 header', '2 centre', '3 left', '4 right', '5 footer']);

    // header: no entrance (always there); it moves to the end, unnumbered
    await list(page).locator('.row[data-key="header"] ha-icon-button').nth(2).click();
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
    const row = list(page).locator('.row[data-key="centre"]');
    await row.hover();
    await expect.poll(() => areaClass(page, 'centre')).toContain('highlighted');
    expect(await areaClass(page, 'left')).not.toContain('highlighted');
    // off the list: the outline goes
    await page.mouse.move(5, 5);
    await expect.poll(() => areaClass(page, 'centre')).not.toContain('highlighted');

    // a click (or a tap) on the name: a pulse that ends by itself
    await list(page).locator('.row[data-key="footer"] .name').click();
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
    await expect(list(page).locator('.row[data-key="main"] .drag-handle')).toHaveClass(/off/);
    await expect(list(page).locator('.row[data-key="main"] ha-icon-button').nth(0)).toHaveAttribute('disabled', '');
    await list(page).locator('.row[data-key="main"] ha-icon-button').nth(2).click();
    await expect.poll(() => savedAreas(page)).toEqual({ main: { entrance: { skip: true } } });
});

test('cards outside an area are listed too: reorder, skip and show them like areas', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await mountCase(page, 'button-lozenge');
    const cfg = {
        ...VIEW,
        layout: { ...VIEW.layout, 'grid-template-columns': '1fr 1fr', 'grid-template-rows': '80px 1fr', 'grid-template-areas': '"head head" ". ."', areas: {} },
        cards: [
            { type: 'custom:test-card', view_layout: { 'grid-area': 'head' } },
            { type: 'custom:test-card' },   // auto-placed: row 2, col 1
            { type: 'custom:test-card', view_layout: { 'grid-column': '2', 'grid-row': '2' } },
        ],
    };
    await page.evaluate(async (viewConfig) => {
        if (!customElements.get('test-card')) {
            customElements.define('test-card', class extends HTMLElement {
                connectedCallback() { Object.assign(this.style, { display: 'block', height: '100%', background: '#345' }); }
            });
        }
        document.getElementById('mount').innerHTML = '';
        window.__saves = [];
        const view = document.createElement('lcards-layout-view');
        view.style.cssText = 'position:absolute;left:0;top:0;width:900px;';
        view.path = ['views', 0];
        view.setConfig(viewConfig);
        view.cards = viewConfig.cards.map((config) => { const el = document.createElement('test-card'); el.config = config; return el; });
        view.lovelace = { editMode: true, config: { views: [viewConfig] }, saveConfig: async (c) => { window.__saves.push(c); } };
        window.__view = view;
        document.body.appendChild(view);
        await customElements.whenDefined('lcards-grid-edit-overlay');
        await new Promise(r => setTimeout(r, 300));
        const ov = view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        ov._openDock({ settings: true });
        await ov.updateComplete;
    }, cfg);
    // the auto-placed card (#1) is read where it is drawn: bottom left, before #2
    await expect.poll(() => rows(page)).toEqual(['1 head', '2 #1', '3 #2']);
    await expect(list(page).locator('.row[data-key="#1"] .name')).toHaveText('test-card 2');

    // move the right-hand card to the top: one save, areas and cards together
    await list(page).locator('.row[data-key="#2"] ha-icon-button').nth(0).click();
    await list(page).locator('.row[data-key="#2"] ha-icon-button').nth(0).click();
    await expect.poll(() => rows(page)).toEqual(['1 #2', '2 head', '3 #1']);
    const saved = await page.evaluate(() => window.__saves.at(-1).views[0]);
    expect(saved.layout.areas).toEqual({ head: { entrance: { order: 2 } } });
    expect(saved.cards[2].view_layout).toEqual({ 'grid-column': '2', 'grid-row': '2', entrance: { order: 1 } });
    expect(saved.cards[1].view_layout).toEqual({ entrance: { order: 3 } });

    // the eye: the card is just there
    await list(page).locator('.row[data-key="#1"] ha-icon-button').nth(2).click();
    await expect.poll(async () => (await page.evaluate(() => window.__saves.at(-1).views[0].cards[1].view_layout))).toEqual({ entrance: { skip: true } });

    // pointing at a card row rings the card on the grid
    await list(page).locator('.row[data-key="#2"]').hover();
    const spot = await page.evaluate(() => {
        const ov = window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        const s = ov.shadowRoot.querySelector('.card-spot');
        const card = window.__view.cards[2].getBoundingClientRect();
        const r = s?.getBoundingClientRect();
        return r ? { dx: Math.abs(r.left - card.left), dw: Math.abs(r.width - card.width) } : null;
    });
    expect(spot).not.toBeNull();
    expect(spot.dx).toBeLessThan(2);
    expect(spot.dw).toBeLessThan(2);
});

test('Layout Studio: a layout card with no areas lists its cards in the order they sit, and saves an order', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.evaluate(async () => {
        await customElements.get('lcards-layout-card').getConfigElement();
        await customElements.whenDefined('lcards-layout-studio-dialog');
        const btn = (label) => ({ type: 'custom:lcards-button', preset: 'lozenge', text: { name: { content: label, show: true } } });
        const studio = /** @type {any} */ (document.createElement('lcards-layout-studio-dialog'));
        studio.hass = /** @type {any} */ (document.querySelector('#mount > *')).hass;
        studio.config = {
            type: 'custom:lcards-layout-card',
            layout: { height: '300px', 'grid-template-columns': '1fr 1fr', 'grid-template-rows': '1fr 1fr', entrance: { preset: 'fade' } },
            cards: [btn('A'), btn('B'), btn('C')],
        };
        document.body.appendChild(studio);
        await studio.updateComplete;
        window.__studio = studio;
    });
    const studioRows = () => page.evaluate(() => {
        const l = window.__studio.renderRoot.querySelector('lcards-entrance-area-order');
        return l ? [...l.shadowRoot.querySelectorAll('.row')].map((r) => `${r.querySelector('.pos').textContent} ${r.dataset.key}`) : null;
    });
    // auto-placed in reading order: A, B on the first row, C below
    await expect.poll(studioRows, { timeout: 10_000 }).toEqual(['1 #0', '2 #1', '3 #2']);
    await page.locator('lcards-layout-studio-dialog lcards-entrance-area-order .row[data-key="#2"] ha-icon-button').nth(0).click();
    await expect.poll(studioRows).toEqual(['1 #0', '2 #2', '3 #1']);
    const cards = await page.evaluate(() => window.__studio._workingConfig.cards.map((c) => c.view_layout?.entrance?.order));
    expect(cards).toEqual([1, 3, 2]);
});

test('Effect options: the chosen effect\'s settings, defaults unsaved, cleared on another effect and by Reset', async ({ page }) => {
    await mountView(page);
    /** The Effect options fields: label and shown value. */
    const fields = () => page.evaluate(() => {
        const ov = window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        const sec = [...ov.shadowRoot.querySelectorAll('lcards-form-section')].find((s) => s.getAttribute('header') === 'Effect options');
        return sec ? [...sec.querySelectorAll('ha-selector')].map((s) => `${s.label}=${s.value}`) : null;
    });
    /** Fire a field's (or the Effect dropdown's) value-changed, as ha-selector does. */
    const change = (label, value) => page.evaluate(([label, value]) => {
        const ov = window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay');
        const sel = [...ov.shadowRoot.querySelectorAll('ha-selector')].find((s) => s.label === label);
        sel.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
    }, [label, value]);
    const saved = () => page.evaluate(() => window.__saves.at(-1)?.views?.[0]?.layout?.entrance);

    // fade: duration and easing, at the entrance defaults
    expect(await fields()).toEqual(['Duration=300', 'Easing=outQuad']);
    await change('Duration', 600);
    await expect.poll(saved).toEqual({ preset: 'fade', params: { duration: 600 } });
    // back to the default: nothing saved
    await change('Duration', 300);
    await expect.poll(saved).toEqual({ preset: 'fade' });

    // slide: its own options; switching effect drops the old ones
    await change('Duration', 900);
    await change('Effect', 'slide');
    await expect.poll(saved).toEqual({ preset: 'slide' });
    await expect.poll(fields).toEqual(['Duration=350', 'Easing=outCubic', 'From=bottom', 'Distance=24']);
    await change('From', 'left');
    await expect.poll(saved).toEqual({ preset: 'slide', params: { from: 'left' } });

    // power surge: a preset default shows where the entrance sets none; Reset clears all
    await change('Effect', 'power-fluctuation');
    await expect.poll(fields).toEqual(['Duration=600', 'Surges=8', 'Unevenness=1', 'Pattern=1701']);
    await change('Surges', 12);
    await expect.poll(saved).toEqual({ preset: 'power-fluctuation', params: { steps: 12 } });
    await page.locator('lcards-layout-view lcards-grid-edit-overlay lcards-form-section[header="Effect options"] ha-button').click();
    await expect.poll(saved).toEqual({ preset: 'power-fluctuation' });

    // a cleared dropdown (its × button) goes back to the default
    await change('Effect', '');
    await expect.poll(saved).toEqual({});
    await change('Order', 'columns');
    await change('Order', undefined);
    await expect.poll(saved).toEqual({});
});

test('the Play button beside the effect plays the entrance, like the one at the bottom', async ({ page }) => {
    await mountView(page);
    await page.evaluate(() => {
        window.__plays = 0;
        window.__view.shadowRoot.querySelector('lcards-grid-edit-overlay').addEventListener('play-entrance', () => { window.__plays++; });
    });
    await page.locator('lcards-layout-view lcards-grid-edit-overlay .entrance-effect ha-icon-button').click();
    await expect.poll(() => page.evaluate(() => window.__plays)).toBe(1);
});
