/**
 * Layout areas that open and close (`layout.areas.<area>.visible`, src/views/layout-area-visible.js):
 * a console of drawers. An area follows a console key; while it is off its cards are not
 * drawn and its row or column is 0, the fr tracks take the space and the screen keeps its
 * size. The tracks glide, and a closing area's cards stay drawn until its track has closed.
 * Both the layout view and the layout card.
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

const AREAS = '"title title title" "layers map alert" "deck deck deck"';
const ROWS = '60px minmax(0, 1fr) 200px';
const COLUMNS = '240px minmax(0, 1fr) 300px';
const NAMES = ['title', 'layers', 'map', 'alert', 'deck'];

async function mount(page, kind, columns = COLUMNS) {
    await page.setViewportSize({ width: 1000, height: 800 });
    await mountCase(page, 'button-lozenge'); // loads the bundle
    await page.evaluate(async ({ kind, AREAS, ROWS, COLUMNS, NAMES }) => {
        if (!customElements.get('drawer-card')) {
            customElements.define('drawer-card', class extends HTMLElement {
                setConfig(c) { this.config = c; }
                connectedCallback() { this.style.cssText += ';display:block;height:100%;background:#345;box-sizing:border-box'; }
            });
        }
        document.getElementById('mount').innerHTML = '';
        document.body.style.margin = '0';
        const cards = NAMES.map((area) => ({ type: 'custom:drawer-card', view_layout: { 'grid-area': area } }));
        const layout = {
            'grid-template-columns': COLUMNS, 'grid-template-rows': ROWS, 'grid-template-areas': AREAS, 'grid-gap': '0px', height: '800px',
            areas: {
                layers: { visible: { when: { key: 'drawer.layers', state: 'on' } }, background: '#123' },
                alert: { visible: { when: { key: 'drawer.alert', state: 'on', default: true } } },
                deck: { visible: { when: { key: 'view.level', above: 0.5 } } },
            },
        };
        let host;
        if (kind === 'view') {
            host = document.createElement('lcards-layout-view');
            host.style.cssText = 'display:block;width:1000px;';
            host.setConfig({ type: 'custom:lcards-layout-view', console: 'drawers_test', layout, cards });
            host.cards = cards.map((c) => Object.assign(document.createElement('drawer-card'), { config: c }));
            host.lovelace = { editMode: false, config: { views: [{ layout, cards }] }, saveConfig: async () => {} };
            document.body.appendChild(host);
        } else {
            host = document.createElement('lcards-layout-card');
            host.setConfig({ type: 'custom:lcards-layout-card', console: 'drawers_test', layout, cards });
            document.getElementById('mount').style.cssText = 'width:1000px;padding:0';
            document.getElementById('mount').appendChild(host);
        }
        await host.updateComplete;
        await new Promise((r) => setTimeout(r, 200));
        const grid = host.shadowRoot.querySelector('#grid-root');
        [...grid.children].filter((el) => el.tagName === 'DRAWER-CARD').forEach((el, i) => { el.id = NAMES[i]; });
        window.__host = host;
    }, { kind, AREAS, ROWS, COLUMNS: columns, NAMES });
}

const write = (page, values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('drawers_test', v), values);
const settle = (page) => page.waitForFunction(() => !window.__host.shadowRoot.querySelector('#grid-root').hasAttribute('data-lcards-areas-moving'), null, { timeout: 3000 })
    .then(() => page.waitForTimeout(80));

const measure = (page) => page.evaluate(() => {
    const grid = window.__host.shadowRoot.querySelector('#grid-root');
    const cs = getComputedStyle(grid);
    const box = (id) => { const r = grid.querySelector(`#${id}`).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
    const drawn = (id) => getComputedStyle(grid.querySelector(`#${id}`)).display !== 'none';
    return {
        height: Math.round(grid.getBoundingClientRect().height),
        rows: cs.gridTemplateRows, columns: cs.gridTemplateColumns,
        map: box('map'),
        drawn: ['layers', 'alert', 'deck'].filter(drawn).join(' '),
        surface: getComputedStyle(grid.querySelector('.area-surface[data-area="layers"]')).display !== 'none',
    };
});

for (const kind of ['view', 'card']) {
    test(`${kind}: an area follows its console key, its track closes and the map takes the space`, async ({ page }) => {
        await mount(page, kind);
        // nothing written: a key with no value and no default is off, default: true is on, view.level has no value
        expect(await measure(page)).toEqual({ height: 800, rows: '60px 740px 0px', columns: '0px 700px 300px', map: [700, 740], drawn: 'alert', surface: false });

        const cases = [
            [{ 'drawer.layers': true }, '60px 740px 0px', '240px 460px 300px', [460, 740], 'layers alert'],
            [{ 'drawer.alert': false }, '60px 740px 0px', '240px 760px 0px', [760, 740], 'layers'],
            [{ 'view.level': 1 }, '60px 540px 200px', '240px 760px 0px', [760, 540], 'layers deck'],
            [{ 'drawer.layers': false, 'drawer.alert': false, 'view.level': 0 }, '60px 740px 0px', '0px 1000px 0px', [1000, 740], ''],
            [{ 'drawer.layers': true, 'drawer.alert': true, 'view.level': 2 }, '60px 540px 200px', '240px 460px 300px', [460, 540], 'layers alert deck'],
        ];
        for (const [values, rows, columns, map, drawn] of cases) {
            await write(page, values);
            await settle(page);
            expect(await measure(page), JSON.stringify(values)).toEqual({ height: 800, rows, columns, map, drawn, surface: drawn.includes('layers') });
        }
    });

    test(`${kind}: the tracks glide, and a closing area's cards stay drawn until its track has closed`, async ({ page }) => {
        await mount(page, kind);
        await write(page, { 'drawer.layers': true });
        await settle(page);
        // closing: part way the column is between its sizes and the card is still drawn
        await write(page, { 'drawer.layers': false });
        await page.waitForTimeout(120);
        const mid = await page.evaluate(() => {
            const grid = window.__host.shadowRoot.querySelector('#grid-root');
            return { moving: grid.hasAttribute('data-lcards-areas-moving'), first: parseFloat(getComputedStyle(grid).gridTemplateColumns), drawn: getComputedStyle(grid.querySelector('#layers')).display !== 'none' };
        });
        expect(mid.moving).toBe(true);
        expect(mid.first).toBeGreaterThan(0);
        expect(mid.first).toBeLessThan(240);
        expect(mid.drawn).toBe(true);
        await settle(page);
        expect((await measure(page)).drawn).toBe('alert');
        // opening: the card is drawn from the start
        await write(page, { 'drawer.layers': true });
        await page.waitForTimeout(120);
        const opening = await page.evaluate(() => {
            const grid = window.__host.shadowRoot.querySelector('#grid-root');
            return { first: parseFloat(getComputedStyle(grid).gridTemplateColumns), drawn: getComputedStyle(grid.querySelector('#layers')).display !== 'none' };
        });
        expect(opening.first).toBeGreaterThan(0);
        expect(opening.first).toBeLessThan(240);
        expect(opening.drawn).toBe(true);
    });

    test(`${kind}: glide_changes: false changes an area at once`, async ({ page }) => {
        await mount(page, kind);
        await page.evaluate(() => { const host = window.__host, config = JSON.parse(JSON.stringify(host._config)); host.setConfig({ ...config, layout: { ...config.layout, glide_changes: false } }); });
        await settle(page);
        await write(page, { 'drawer.layers': true });
        await page.waitForTimeout(60);
        const now = await page.evaluate(() => {
            const grid = window.__host.shadowRoot.querySelector('#grid-root');
            return { moving: grid.hasAttribute('data-lcards-areas-moving'), first: parseFloat(getComputedStyle(grid).gridTemplateColumns) };
        });
        expect(now).toEqual({ moving: false, first: 240 });
    });

    test(`${kind}: a drawer in any unit (clamp, %) opens with its cards held at their open size, not squeezed`, async ({ page }) => {
        await mount(page, kind, 'clamp(120px, 22%, 400px) minmax(0, 1fr) 30%');
        await write(page, { 'drawer.layers': true });
        await page.waitForTimeout(120);
        const mid = await page.evaluate(() => {
            const grid = window.__host.shadowRoot.querySelector('#grid-root');
            return { track: parseFloat(getComputedStyle(grid).gridTemplateColumns), card: Math.round(grid.querySelector('#layers').getBoundingClientRect().width) };
        });
        // part way: the column is still opening, the card already has its whole width (22% of 1000)
        expect(mid.track).toBeGreaterThan(0);
        expect(mid.track).toBeLessThan(220);
        expect(mid.card).toBe(220);
        await settle(page);
        const end = await measure(page);
        expect(end.columns).toBe('220px 480px 300px');
        // released: the card follows its column again
        expect(await page.evaluate(() => window.__host.shadowRoot.querySelector('#grid-root #layers').style.minWidth)).toBe('');
    });

    test(`${kind}: under reduced motion the tracks change at once`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await mount(page, kind);
        await write(page, { 'drawer.layers': true });
        await page.waitForTimeout(100);
        const m = await measure(page);
        expect(m.columns).toBe('240px 460px 300px');
        expect(await page.evaluate(() => window.__host.shadowRoot.querySelector('#grid-root').hasAttribute('data-lcards-areas-moving'))).toBe(false);
    });
}

test('view: while editing every area is open', async ({ page }) => {
    await mount(page, 'view');
    expect((await measure(page)).columns).toBe('0px 700px 300px');
    await page.evaluate(async () => {
        const host = window.__host;
        host.lovelace = { ...host.lovelace, editMode: true };
        await host.updateComplete;
        await new Promise((r) => setTimeout(r, 500));
    });
    const cs = await page.evaluate(() => getComputedStyle(window.__host.shadowRoot.querySelector('#grid-root')).gridTemplateColumns.split(' ').map(parseFloat));
    expect(cs[0]).toBe(240);
    expect(cs[2]).toBe(300);
});

test('a chart in a closed area draws once the area opens (its data arrived while it had no size)', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await mountCase(page, 'button-lozenge');
    const chartBox = () => page.evaluate(() => {
        const chart = /** @type {any} */ (window).__drawers._cardElements[1];
        const canvas = chart.shadowRoot?.querySelector('.chart-container canvas');
        const r = canvas?.getBoundingClientRect();
        return { points: chart._seriesPoints?.[0]?.length > 0, canvas: r ? [Math.round(r.width), Math.round(r.height)] : null };
    });
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        w.__drawers = await w.__mountExtra({
            type: 'custom:lcards-layout-card', console: 'drawers_chart',
            layout: {
                'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': '100px 200px', 'grid-template-areas': '"map" "deck"', 'grid-gap': '0px', height: '300px',
                areas: { deck: { visible: { when: { key: 'drawer.deck', state: 'on' } } } },
            },
            cards: [
                { type: 'custom:lcards-button', preset: 'lozenge', view_layout: { 'grid-area': 'map' } },
                { type: 'custom:lcards-chart', height: '100%', sources: [{ entity: 'sensor.demo_temperature' }], view_layout: { 'grid-area': 'deck' } },
            ],
        });
    });
    // closed: the data arrives, nothing is drawn
    await expect.poll(async () => (await chartBox()).points, { timeout: 5000 }).toBe(true);
    expect((await chartBox()).canvas).toBe(null);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('drawers_chart', { 'drawer.deck': true }));
    await expect.poll(async () => (await chartBox()).canvas?.[1], { timeout: 5000 }).toBe(200);
});

for (const kind of ['view', 'card']) {
    test(`${kind}: reset_after returns the areas' keys to their defaults once the layout is left alone, and a touch starts the wait again`, async ({ page }) => {
        await mount(page, kind);
        await page.evaluate(async () => {
            const host = window.__host;
            const config = JSON.parse(JSON.stringify(host._config));
            host.setConfig({ ...config, reset_after: 1.2 });
            await host.updateComplete;
            await new Promise((r) => setTimeout(r, 300));
        });
        await write(page, { 'drawer.layers': true, 'drawer.alert': false, 'view.level': 1 });
        await settle(page);
        expect((await measure(page)).drawn).toBe('layers deck');
        // touched before the time is up: still open
        await page.waitForTimeout(700);
        await page.mouse.click(500, 300);
        await page.waitForTimeout(700);
        expect((await measure(page)).drawn).toBe('layers deck');
        // left alone: every key the areas follow is at its default again (layers closed, the alert open by its own default)
        await expect.poll(async () => (await measure(page)).drawn, { timeout: 5000 }).toBe('alert');
        expect(await page.evaluate(() => { const s = window.lcards.core.consoleStateService; return [s.get('drawers_test', 'drawer.layers'), s.get('drawers_test', 'drawer.alert'), s.get('drawers_test', 'view.level')]; })).toEqual([undefined, undefined, undefined]);
    });

    test(`${kind}: reset_keys returns only the keys it lists, and leaves the other keys the areas follow as they were`, async ({ page }) => {
        await mount(page, kind);
        await page.evaluate(async () => {
            const host = window.__host;
            const config = JSON.parse(JSON.stringify(host._config));
            host.setConfig({ ...config, reset_after: 1.2, reset_keys: ['drawer.layers'] });
            await host.updateComplete;
            await new Promise((r) => setTimeout(r, 300));
        });
        await write(page, { 'drawer.layers': true, 'drawer.alert': false, 'view.level': 1 });
        await settle(page);
        // left alone: the listed key is at its default again; the alert drawer's key and the level stay as written
        await expect.poll(() => page.evaluate(() => window.lcards.core.consoleStateService.get('drawers_test', 'drawer.layers')), { timeout: 5000 }).not.toBe(true);
        await page.waitForTimeout(600);
        expect(await page.evaluate(() => { const s = window.lcards.core.consoleStateService; return [s.get('drawers_test', 'drawer.alert'), s.get('drawers_test', 'view.level')]; })).toEqual([false, 1]);
        // a key the areas follow that changes by itself (a feed's, a timeline's) does not keep the drawer open
        const open = () => page.evaluate(() => window.lcards.core.consoleStateService.get('drawers_test', 'drawer.layers') === true);
        await write(page, { 'drawer.layers': true });
        for (let i = 0; i < 9; i++) { await page.waitForTimeout(250); await write(page, { 'view.level': i % 2 }); }
        expect(await open()).toBe(false);
        // one of the listed keys opened from elsewhere, a second after the last touch: it gets its whole time
        await page.mouse.click(500, 300);
        await page.waitForTimeout(900);
        await write(page, { 'drawer.layers': true });
        await page.waitForTimeout(700);
        expect(await open()).toBe(true);
        await expect.poll(open, { timeout: 5000 }).toBe(false);
    });
}

test('a card in an area that opens is drawn at its size from the first frame it shows, and keeps that size while the area is closed', async ({ page }) => {
    // (2026-12-31: a card off the page was measured as 0 by 0 and drawn so; each opening showed it at that size
    // until a resize gathered for 150 ms caught up: squeezed text on every drawer and pane of the weather console)
    await page.setViewportSize({ width: 1000, height: 700 });
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        w.__drawers = await w.__mountExtra({
            type: 'custom:lcards-layout-card', console: 'drawers_size',
            layout: {
                'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': '100px 200px', 'grid-template-areas': '"map" "deck"', 'grid-gap': '0px', height: '300px',
                areas: { deck: { visible: { when: { key: 'drawer.deck', state: 'on' } } } },
            },
            cards: [
                { type: 'custom:lcards-button', preset: 'lozenge', view_layout: { 'grid-area': 'map' } },
                { type: 'custom:lcards-button', preset: 'lozenge', id: 'in_deck', text: { name: { content: 'IN THE DECK', show: true } }, view_layout: { 'grid-area': 'deck' } },
            ],
        });
        await w.__drawers.updateComplete;
    });
    // (built in the closed area, in an idle turn or at once: either way it has never been on the page)
    await page.waitForTimeout(2500);
    /** Switch the area and watch the card each frame: frames in which it shows at a size that is not its box */
    const watch = (on) => page.evaluate(async (on) => {
        const w = /** @type {any} */ (window), card = w.__drawers._cardElements[1];
        w.lcards.core.consoleStateService.set('drawers_size', { 'drawer.deck': on });
        // (while the row glides open the card is drawn at its full size and uncovered by the moving edge:
        // what counts is the size it is drawn for, in every frame it shows, against its box at the end)
        /** @type {string[]} */ const drawn = []; const t0 = performance.now();
        while (performance.now() - t0 < 900) {
            await new Promise((r) => requestAnimationFrame(r));
            if (!card.checkVisibility()) continue;
            const s = card._containerSize;
            drawn.push(s ? `${Math.round(s.width)}x${Math.round(s.height)}` : 'none');
        }
        const b = card.getBoundingClientRect(), box = `${Math.round(b.width)}x${Math.round(b.height)}`;
        // (the first sample is taken before that frame's resize observers ran: what it shows was never painted)
        return { shown: drawn.length > 0, wrong: on ? drawn.slice(1).filter((d) => d !== box).length : 0, size: card._containerSize ? [card._containerSize.width, card._containerSize.height] : null };
    }, on);
    const first = await watch(true);
    expect(first.shown).toBe(true);
    expect(first.wrong, 'frames with the card shown at a size that is not its box, first opening').toBe(0);
    expect(first.size?.[1]).toBe(200);
    // closed: it keeps its size (no 0 by 0), so the next opening has nothing to catch up with
    const closed = await watch(false);
    expect(closed.size).toEqual(first.size);
    const again = await watch(true);
    expect(again.wrong, 'frames with a wrong size, second opening').toBe(0);
});

test('a card whose entity comes from a console key takes a new one when its area shows, not while it is closed', async ({ page }) => {
    // (2026-12-31: selecting a place made every card on the place's key take its whole config again at once,
    // 87 of them on a weather console with its deck closed, in the frame the selection had to answer in)
    await page.setViewportSize({ width: 1000, height: 700 });
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        w.__setState('light.demo', 'on'); w.__setState('switch.demo_switch', 'off');
        const tile = (/** @type {string} */ id, /** @type {string} */ area) => ({ type: 'custom:lcards-button', preset: 'lozenge', id, console: 'drawers_key', entity: 'light.demo', entity_key: 'room.thing', view_layout: { 'grid-area': area } });
        w.__drawers = await w.__mountExtra({
            type: 'custom:lcards-layout-card', console: 'drawers_key',
            layout: {
                'glide_changes': false, 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': '100px 200px', 'grid-template-areas': '"map" "deck"', 'grid-gap': '0px', height: '300px',
                areas: { deck: { visible: { when: { key: 'drawer.deck', state: 'on' } } } },
            },
            cards: [tile('on_show', 'map'), tile('in_deck', 'deck')],
        });
        await w.__drawers.updateComplete;
        // how often each takes its config
        w.__configured = { on_show: 0, in_deck: 0 };
        for (const card of w.__drawers._cardElements) { const was = card.setConfig.bind(card); card.setConfig = (/** @type {any} */ c) => { w.__configured[c.id]++; return was(c); }; }
    });
    await page.waitForTimeout(2500);
    const cards = () => page.evaluate(() => { const w = /** @type {any} */ (window); const [a, b] = w.__drawers._cardElements; return { shown: a._resolvedEntity, deck: b._resolvedEntity, stale: !!b._entityKeyStale, configured: { ...w.__configured } }; });
    expect(await cards()).toEqual({ shown: 'light.demo', deck: 'light.demo', stale: false, configured: { on_show: 0, in_deck: 0 } });
    // the key names another entity: the card that shows follows at once, the one in the closed area waits
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('drawers_key', { 'room.thing': 'switch.demo_switch' }));
    await expect.poll(async () => (await cards()).shown).toBe('switch.demo_switch');
    await page.waitForTimeout(300);
    expect(await cards()).toEqual({ shown: 'switch.demo_switch', deck: 'light.demo', stale: true, configured: { on_show: 1, in_deck: 0 } });
    // its area opens: it takes the entity the key names now, once
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('drawers_key', { 'drawer.deck': true }));
    await expect.poll(async () => (await cards()).deck).toBe('switch.demo_switch');
    expect(await cards()).toMatchObject({ stale: false, configured: { on_show: 1, in_deck: 1 } });
    expect(await page.evaluate(() => /** @type {any} */ (window).__drawers._cardElements[1]._entity?.state)).toBe('off');
});

test('a list whose every row closes: its one column closes with them, and the rows open held at their whole size', async ({ page }) => {
    // (a row alone in its row and its column moves both tracks: the column cannot glide from nothing to 1fr and
    // jumps half way, so a card that followed its cell had no width until then and was drawn stretched after:
    // the weather console's list of places, 2026-12-31)
    await page.setViewportSize({ width: 1000, height: 800 });
    await mountCase(page, 'button-lozenge'); // loads the bundle
    await page.evaluate(async () => {
        // (as a card in Home Assistant's hui-card: no height of its own, it fills its cell less its margin)
        if (!customElements.get('row-card')) {
            customElements.define('row-card', class extends HTMLElement {
                setConfig(c) { this.config = c; }
                connectedCallback() { this.style.cssText += ';display:block;background:#345;box-sizing:border-box'; }
            });
        }
        document.getElementById('mount').innerHTML = '';
        document.body.style.margin = '0';
        const names = ['a', 'b', 'c'];
        const shown = { visible: { when: { key: 'list.open', state: true, default: false } } };
        const host = document.createElement('lcards-layout-card');
        host.setConfig({
            type: 'custom:lcards-layout-card', console: 'list_test',
            layout: {
                height: 'auto', 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': '50px 50px 50px',
                'grid-template-areas': names.map((n) => `"${n}"`).join('\n'), areas: Object.fromEntries(names.map((n) => [n, shown]))
            },
            cards: names.map((n) => ({ type: 'custom:row-card', view_layout: { 'grid-area': n, margin: '0 0 4px 0' } }))
        });
        document.getElementById('mount').style.cssText = 'width:300px;padding:0';
        document.getElementById('mount').appendChild(host);
        await host.updateComplete;
        await new Promise((r) => setTimeout(r, 200));
        window.__host = host;
    });
    const read = () => page.evaluate(() => {
        const grid = window.__host.shadowRoot.querySelector('#grid-root');
        const cs = getComputedStyle(grid);
        return {
            row: parseFloat(cs.gridTemplateRows), column: parseFloat(cs.gridTemplateColumns),
            cards: [...grid.querySelectorAll('row-card')].map((el) => { const b = el.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}`; }),
            held: [...grid.querySelectorAll('row-card')].map((el) => `${el.style.minWidth}|${el.style.minHeight}`)
        };
    });
    const settled = () => page.waitForFunction(() => !window.__host.shadowRoot.querySelector('#grid-root').hasAttribute('data-lcards-areas-moving'), null, { timeout: 3000 });
    const set = (open) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('list_test', { 'list.open': v }, { local: true }), open);

    expect((await read()).row).toBe(0);
    await set(true);
    await page.waitForTimeout(100);
    const mid = await read();
    // part way: the rows are still opening and the column has not come yet; every card has its whole size
    // (its row less its own margin)
    expect(mid.row).toBeGreaterThan(0);
    expect(mid.row).toBeLessThan(50);
    expect(mid.column).toBe(0);
    expect(mid.cards).toEqual(['300x46', '300x46', '300x46']);
    await settled();
    const open = await read();
    expect(open.row).toBe(50);
    expect(open.column).toBe(300);
    expect(open.cards).toEqual(['300x46', '300x46', '300x46']);
    // released: the cards follow their cells again
    expect(open.held).toEqual(['|', '|', '|']);

    // closing: held the same way until the rows have closed
    await set(false);
    await page.waitForTimeout(200);
    const closing = await read();
    expect(closing.row).toBeLessThan(50);
    expect(closing.cards).toEqual(['300x46', '300x46', '300x46']);
    await settled();
    expect((await read()).row).toBe(0);
});
