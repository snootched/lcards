/**
 * Hostile text never becomes markup (2026-12-09 security pass, .claude/rules/security.md).
 *
 * The string-SVG cards build markup from entity states, friendly names, config text
 * and overlay ids, then hand it to unsafeHTML() or morphMarkup(). Each value must be
 * escaped on the way in: an entity named `<img onerror=...>` or an MSD overlay id
 * with a quote in it must show as text (or stay inside its attribute), never create
 * an element or run a handler.
 */
import { test, expect } from '@playwright/test';
import { mountCase, cardErrors } from './support.js';

const PAYLOAD = `"'><img src=x onerror="window.__xss=(window.__xss||0)+1"><svg onload="window.__xss=(window.__xss||0)+1">`;

/** Elements no generated card markup ever contains, anywhere in the card's composed tree. */
const hostileElements = (page) => page.evaluate(() => {
    const found = [];
    const visit = (root) => {
        for (const el of root.querySelectorAll('*')) {
            const tag = el.localName;
            if (tag === 'img' || tag === 'script' || tag === 'iframe') found.push(tag);
            for (const a of el.getAttributeNames()) if (/^on/i.test(a)) found.push(`${tag}[${a}]`);
            if (el.shadowRoot) visit(el.shadowRoot);
        }
    };
    visit(document.querySelector('#mount'));
    return found;
});

/** Errors other than the config validator rejecting a hostile id (the embedded card's `id` pattern). */
const otherErrors = async (page) => (await cardErrors(page)).filter(e => !/Config validation errors: .*"field":"id"/.test(e));

const xssRuns = (page) => page.evaluate(() => /** @type {any} */ (window).__xss ?? 0);

/** Name the entity and set its state to the payload, then wait for the card to render it. */
async function poison(page, entityId) {
    await page.evaluate(({ id, p }) => window.__setState(id, { state: p, attributes: { friendly_name: p } }), { id: entityId, p: PAYLOAD });
    await page.waitForTimeout(600);
}

const CASES = [
    {
        name: 'button',
        fixture: 'button-background-bound',
        entity: 'input_select.demo_mode',
        config: {
            type: 'custom:lcards-button', entity: 'input_select.demo_mode', preset: 'lozenge',
            text: {
                name: { content: '{entity.attributes.friendly_name}', show: true },
                label: { content: '{entity.state}', show: true, position: 'bottom-right' },
                extra: { content: PAYLOAD, show: true, position: 'top-right' },
            },
        },
        shows: true,
    },
    {
        name: 'elbow',
        fixture: 'elbow-bar-slant',
        entity: 'input_select.demo_mode',
        config: {
            type: 'custom:lcards-elbow', entity: 'input_select.demo_mode',
            elbow: { type: 'header-left' },
            text: { label: { content: '{entity.state}', position: 'center-left' }, name: { content: PAYLOAD, show: true } },
        },
        shows: true,
    },
    {
        name: 'slider',
        fixture: 'slider-color-temp',
        entity: 'input_number.demo_level',
        config: {
            type: 'custom:lcards-slider', entity: 'input_number.demo_level', preset: 'pills-basic',
            text: { name: { content: '{entity.attributes.friendly_name}', show: true }, value: { content: PAYLOAD, show: true } },
        },
    },
    {
        name: 'select menu',
        fixture: 'select-menu-fill-columns',
        entity: 'input_select.demo_mode',
        config: { type: 'custom:lcards-select-menu', entity: 'input_select.demo_mode', preset: 'lozenge' },
    },
    {
        // an MSD builds its pipeline once: the hostile ids come from the fixture itself
        name: 'MSD overlay ids and an embedded button',
        fixture: 'msd-hostile-ids-invalid',
        entity: 'input_select.demo_mode',
    },
];

for (const c of CASES) {
    test(`${c.name}: hostile names, states and text stay text`, async ({ page }) => {
        await mountCase(page, c.fixture, { width: '400', height: '120' });
        if (c.config) await page.evaluate((config) => window.__reconfigure(config), c.config);
        await page.waitForTimeout(600);
        await poison(page, c.entity);
        // a second change after the first render (the morph path patches text in place)
        await page.evaluate(({ id, p }) => window.__setState(id, { state: `${p} 2`, attributes: { friendly_name: `${p} 2` } }), { id: c.entity, p: PAYLOAD });
        await page.waitForTimeout(600);

        expect(await hostileElements(page)).toEqual([]);
        expect(await xssRuns(page)).toBe(0);
        if (c.shows) {
            // the payload is shown as the user typed it
            // (presets may uppercase it)
            const text = await page.evaluate(() => /** @type {any} */ (window).__card.shadowRoot.textContent);
            expect(text.toLowerCase()).toContain('<img src=x');
        }
        expect(await otherErrors(page)).toEqual([]);
    });
}

test('MSD: an overlay id with a quote stays one attribute', async ({ page }) => {
    await mountCase(page, 'msd-hostile-ids-invalid', { width: '400', height: '120' });
    await expect.poll(() => page.evaluate((id) => {
        const root = /** @type {any} */ (window).__card.shadowRoot;
        return [...root.querySelectorAll('[data-overlay-id]')].some(el => el.getAttribute('data-overlay-id') === id);
    }, `box"'><img src=x onerror="window.__xss=(window.__xss||0)+1">`), { timeout: 5000 }).toBe(true);
    expect(await hostileElements(page)).toEqual([]);
    expect(await xssRuns(page)).toBe(0);
});
