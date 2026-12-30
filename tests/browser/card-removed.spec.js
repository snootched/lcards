/**
 * A card that leaves the page leaves nothing behind. Home Assistant builds every card of a
 * dashboard again after a lost connection and on a return from another page; a removed card that
 * still finishes an update under way must not register itself again (its animation scope would keep
 * the whole card in memory), and a card that comes back works as before.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const CASES = ['button-warp-core-groups', 'button-segment-own-entities', 'button-on-show', 'button-toggle-tab', 'elbow-on-show', 'slider-on-show', 'data-grid-on-show'];

/** The animation scopes of this page: those on it, and those of elements that are gone */
const scopes = (page) => page.evaluate(() => {
    const all = [...window.lcards.core.animationManager.scopes.values()].map((s) => (s.element ?? s.overlay)?.isConnected === true);
    return { on: all.filter(Boolean).length, off: all.filter((v) => !v).length };
});

for (const name of CASES) {
    test(`${name}: removed with an update under way it leaves no scope behind, and is whole again when it returns`, async ({ page }) => {
        await mountCase(page, name);
        await page.waitForTimeout(600);
        const before = await scopes(page);
        expect(before.off).toBe(0);
        expect(before.on).toBeGreaterThan(0);
        await page.evaluate(() => {
            const mount = document.querySelector('#mount');
            const card = /** @type {any} */ (mount.firstElementChild);
            window.__taken = card;
            // every LCARdS element in it has an update under way when it goes
            const touch = (e) => { if (e.requestUpdate) { e._lastActionElement = null; e.requestUpdate(); } for (const c of e.shadowRoot?.querySelectorAll('*') ?? []) if (c.localName.startsWith('lcards-')) touch(c); };
            touch(card);
            card.remove();
            // (and one that starts after it went)
            setTimeout(() => touch(card), 50);
        });
        await page.waitForTimeout(700);
        expect(await scopes(page)).toEqual({ on: 0, off: 0 });
        await page.evaluate(() => document.querySelector('#mount').append(window.__taken));
        await expect.poll(() => scopes(page), { timeout: 4000 }).toEqual(before);
        await expectNoErrors(page);
    });
}

test('a button that went and came back still answers a tap', async ({ page }) => {
    await mountCase(page, 'button-fire-dom-event');
    await page.waitForTimeout(400);
    await page.evaluate(async () => {
        window.__taps = 0;
        document.addEventListener('ll-custom', () => { window.__taps++; });
        const mount = document.querySelector('#mount'), card = /** @type {any} */ (mount.firstElementChild);
        card.requestUpdate(); card.remove(); card.requestUpdate();
        await new Promise((r) => setTimeout(r, 300));
        mount.append(card);
        await new Promise((r) => setTimeout(r, 300));
    });
    const b = await page.locator('#mount > *').first().boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect.poll(() => page.evaluate(() => window.__taps)).toBe(1);
});

/** Cards that hold on to something of the page: each must let go of it */
const GONE = {
    'a button with a rule and a component': { type: 'lcards-button', component: 'warp_core', height: 200, rules: [{ id: 'gone_rule', when: { entity: 'light.demo', state: 'on' }, apply: {} }] },
    'a button with a background animation': { type: 'lcards-button', height: 100, background_animation: [{ preset: 'grid', config: { color: '#66ccff' } }] },
    'a gauge': { type: 'lcards-slider', entity: 'input_number.lcards_test_power', preset: 'gauge-basic', height: 80 },
    'a data grid with a data source its cells read': {
        type: 'lcards-data-grid', data_mode: 'data', data_sources: { gone_source: { entity: 'input_number.lcards_test_power' } }, rows: [['Power', '{datasource:gone_source}']]
    }
};
for (const [name, { type, ...config }] of Object.entries(GONE)) {
    test(`${name}: once removed, the card is freed`, async ({ page }) => {
        await mountCase(page, 'button-toggle-tab');
        await page.evaluate(async ([tag, cfg]) => {
            await customElements.whenDefined(tag);
            const holder = document.createElement('div');
            document.body.append(holder);
            const make = () => {
                const card = /** @type {any} */ (document.createElement(tag));
                card.setConfig({ type: `custom:${tag}`, ...cfg });
                card.hass = window.__card.hass;
                holder.append(card);
                window.__gone = new WeakRef(card);
            };
            make();
            await new Promise((r) => setTimeout(r, 1200));
            window.__stood = !!holder.firstElementChild.shadowRoot?.querySelector('svg, .grid-cell, canvas, div');
            (() => { const card = /** @type {any} */ (holder.firstElementChild); card.requestUpdate(); card.remove(); })();
        }, [type, config]);
        expect(await page.evaluate(() => window.__stood)).toBe(true);
        const cdp = await page.context().newCDPSession(page);
        // (its data source and its rules go a few seconds after it)
        await expect.poll(async () => {
            await cdp.send('HeapProfiler.collectGarbage');
            return page.evaluate(() => window.__gone.deref() === undefined);
        }, { timeout: 20_000, intervals: [500] }).toBe(true);
        await expectNoErrors(page);
    });
}
