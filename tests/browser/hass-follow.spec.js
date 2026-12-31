/**
 * How a card hears of its entities (src/base/LCARdSNativeCard.js, the `hass` setter):
 *
 * - A hass that brings the card nothing (no change of an entity it follows, nothing beside
 *   the states) is kept and not worked through. Home Assistant hands every card one for
 *   each batch of state changes anywhere in the house; on a console of 644 cards working
 *   through each was most of what the page did while standing still (2026-12-31).
 * - The card also follows its entities through Home Assistant's frontend SDK. With a
 *   provider of the `states` context and nobody handing it a hass, a change still arrives:
 *   the card takes the root's hass. (The real thing, with a hui-card and the entity states
 *   hub of 2027.1, is tests/ha/console-quiet.spec.js.)
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

const BUTTON = { type: 'custom:lcards-button', preset: 'lozenge', entity: 'switch.demo_switch', text: { name: { show: true } } };

/** Count the hass hand-overs a card works through. */
const count = (page) => page.evaluate(() => {
    const w = /** @type {any} */ (window);
    let p = customElements.get('lcards-button').prototype;
    while (p && !Object.prototype.hasOwnProperty.call(p, '_shouldUpdateOnHassChange')) p = Object.getPrototypeOf(p);
    w.__worked = new Map();
    const was = p._shouldUpdateOnHassChange;
    p._shouldUpdateOnHassChange = function (...a) { w.__worked.set(this, (w.__worked.get(this) ?? 0) + 1); return was.apply(this, a); };
});
const worked = (page) => page.evaluate(() => /** @type {any} */ (window).__worked.get(/** @type {any} */ (window).__extra) ?? 0);

test('a hass that brings the card nothing is kept, not worked through; a change of its entity is', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async (config) => { const w = /** @type {any} */ (window); w.__extra = await w.__mountExtra(config); await w.__extra.updateComplete; }, BUTTON);
    await count(page);
    // another entity changes: every card is handed the new hass
    await page.evaluate(() => /** @type {any} */ (window).__setState('sensor.demo_temperature', '31'));
    await page.waitForTimeout(200);
    expect(await worked(page)).toBe(0);
    // (the card has the new object all the same: what it reads later is current)
    expect(await page.evaluate(() => /** @type {any} */ (window).__extra.hass.states['sensor.demo_temperature'].state)).toBe('31');
    // its own entity
    await page.evaluate(() => /** @type {any} */ (window).__setState('switch.demo_switch', 'on'));
    await expect.poll(() => worked(page)).toBe(1);
    expect(await page.evaluate(() => /** @type {any} */ (window).__extra._entity.state)).toBe('on');
    // something beside the states (the locale): worked through, whatever the entities did
    await page.evaluate(() => { const card = /** @type {any} */ (window).__extra; card.hass = { ...card.hass, locale: { ...card.hass.locale, language: 'de' } }; });
    await expect.poll(() => worked(page)).toBe(2);
});

test('with the states context provided and nobody handing it a hass, the card hears of its entity through the SDK', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async (config) => {
        const w = /** @type {any} */ (window);
        // What Home Assistant provides (before 2027.1's hub): the `states` context, told again on every new record.
        // And the page's <home-assistant>, whose hass the card takes when none is handed to it.
        // (a subscriber is told with the same unsubscribe every time, as Lit's provider does: the SDK takes another one for a new provider and lets go of the old)
        /** @type {Map<Function, () => void>} */
        const subscribers = new Map();
        const root = document.createElement('home-assistant');
        /** @type {any} */ (root).hass = w.__hass;
        root.hidden = true;
        document.body.append(root);
        document.addEventListener('context-request', (/** @type {any} */ ev) => {
            if (ev.context !== 'states') return;
            ev.stopPropagation();
            if (ev.subscribe) { const off = () => { subscribers.delete(ev.callback); }; subscribers.set(ev.callback, off); ev.callback(/** @type {any} */ (root).hass.states, off); }
            else ev.callback(/** @type {any} */ (root).hass.states);
        });
        /** A state change that reaches the root and the context only: no card is handed a hass */
        w.__changeQuietly = (/** @type {string} */ id, /** @type {string} */ state) => {
            const hass = /** @type {any} */ (root).hass;
            const states = { ...hass.states, [id]: { ...hass.states[id], state, last_changed: new Date().toISOString(), last_updated: new Date().toISOString() } };
            /** @type {any} */ (root).hass = { ...hass, states };
            for (const [tell, off] of [...subscribers]) tell(states, off);
        };
        w.__extra = await w.__mountExtra(config);
        await w.__extra.updateComplete;
        w.__subscribers = () => subscribers.size;
    }, BUTTON);
    await count(page);
    expect(await page.evaluate(() => /** @type {any} */ (window).__subscribers())).toBeGreaterThan(0);
    // another entity: the SDK does not tell this card, and nothing is worked through
    await page.evaluate(() => /** @type {any} */ (window).__changeQuietly('sensor.demo_temperature', '12'));
    await page.waitForTimeout(250);
    expect(await worked(page)).toBe(0);
    // its own entity: told by the SDK, it takes the root's hass
    const before = await page.evaluate(() => /** @type {any} */ (window).__extra._entity?.state);
    const next = before === 'on' ? 'off' : 'on';
    await page.evaluate((state) => /** @type {any} */ (window).__changeQuietly('switch.demo_switch', state), next);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__extra._entity?.state), { timeout: 3000 }).toBe(next);
    expect(await worked(page)).toBe(1);
    // disconnected, it lets go of the subscription
    const left = await page.evaluate(() => { const w = /** @type {any} */ (window); const n = w.__subscribers(); w.__extra.remove(); return [n, w.__subscribers()]; });
    expect(left[1]).toBeLessThan(left[0]);
});
