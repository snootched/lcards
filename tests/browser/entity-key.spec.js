/**
 * entity_key: a card's entity comes from a console key (LCARdSCard.setConfig,
 * src/core/bindings/entity-key.js). The card works from a config whose `entity` is
 * the id the key holds, and takes its config again when the key names another one.
 * The harness has no integration, so the console lives in memory.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const write = (page, values, consoleId = 'bridge') => page.evaluate(([c, v]) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, v), [consoleId, values]);
const setState = (page, id, state) => page.evaluate(([i, s]) => window.__setState(i, s), [id, state]);
const card = (page, read) => page.evaluate(async (fn) => {
    const c = /** @type {any} */ (window).__card;
    await c.updateComplete;
    return new Function('c', `return (${fn})(c)`)(c);
}, read.toString());
const entity = (page) => card(page, (c) => c._entity?.entity_id ?? null);
const texts = (page) => card(page, (c) => [...c.shadowRoot.querySelectorAll('text')].map((t) => t.textContent.trim()).filter(Boolean));

const BUTTON = (extra = {}) => ({
    type: 'custom:lcards-button', preset: 'lozenge', console: 'bridge',
    entity: 'light.demo', entity_key: 'room.light',
    text: { name: { content: 'ROOM', show: true }, state: { content: '{entity.state}', show: true } },
    tap_action: { action: 'toggle' },
    ...extra,
});

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await setState(page, 'light.demo', 'on');
    await setState(page, 'light.kitchen_ceiling', 'off');
});

test('the card shows its own entity until the key names one, then follows that entity: state, text and tap', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), BUTTON());
    await expect.poll(() => entity(page)).toBe('light.demo');
    await expect.poll(() => texts(page)).toContain('ON');

    await write(page, { 'room.light': 'light.kitchen_ceiling' });
    await expect.poll(() => entity(page)).toBe('light.kitchen_ceiling');
    await expect.poll(() => texts(page)).toContain('OFF');
    // the config the card draws from holds the id, and its tracked entities are the new one's
    expect(await card(page, (c) => [c.config.entity, c._trackedEntities])).toEqual(['light.kitchen_ceiling', ['light.kitchen_ceiling']]);

    // the followed entity's own changes reach the card
    await setState(page, 'light.kitchen_ceiling', 'on');
    await expect.poll(() => texts(page)).toContain('ON');
    // ...and the entity it left no longer does
    await setState(page, 'light.kitchen_ceiling', 'off');
    await setState(page, 'light.demo', 'off');
    await expect.poll(() => texts(page)).toContain('OFF');
    expect(await entity(page)).toBe('light.kitchen_ceiling');

    // a tap acts on the followed entity
    await page.locator('lcards-button').first().click();
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__hass.serviceCalls.at(-1)?.data?.entity_id)).toBe('light.kitchen_ceiling');
    await expectNoErrors(page);
});

test('the key cleared, or holding something that is not an entity id, returns the card to its own entity', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), BUTTON());
    await write(page, { 'room.light': 'light.kitchen_ceiling' });
    await expect.poll(() => entity(page)).toBe('light.kitchen_ceiling');
    await write(page, { 'room.light': 'the kitchen' });
    await expect.poll(() => entity(page)).toBe('light.demo');
    await write(page, { 'room.light': 'light.kitchen_ceiling' });
    await expect.poll(() => entity(page)).toBe('light.kitchen_ceiling');
    await write(page, { 'room.light': null });
    await expect.poll(() => entity(page)).toBe('light.demo');
    // another console's key of the same name is not this card's
    await write(page, { 'room.light': 'light.kitchen_ceiling' }, 'engineering');
    await page.waitForTimeout(100);
    expect(await entity(page)).toBe('light.demo');
    await expectNoErrors(page);
});

test('with no entity of its own the card has none until the key names one, and lets go of it again', async ({ page }) => {
    const { entity: _own, ...config } = BUTTON();
    await page.evaluate((c) => window.__reconfigure(c), config);
    await expect.poll(() => entity(page)).toBe(null);
    await write(page, { 'room.light': 'light.kitchen_ceiling' });
    await expect.poll(() => entity(page)).toBe('light.kitchen_ceiling');
    await expect.poll(() => texts(page)).toContain('OFF');
    await write(page, { 'room.light': null });
    await expect.poll(() => entity(page)).toBe(null);
    // nothing of the entity it left is still drawn
    await expect.poll(() => texts(page)).not.toContain('OFF');
    expect(await card(page, (c) => 'entity' in c.config)).toBe(false);
    await expectNoErrors(page);
});

test('an entity taken out of a plain config is let go of too', async ({ page }) => {
    const plain = { type: 'custom:lcards-button', preset: 'lozenge', entity: 'light.demo', text: { state: { content: '{entity.state}', show: true } } };
    await page.evaluate((c) => window.__reconfigure(c), plain);
    await expect.poll(() => entity(page)).toBe('light.demo');
    const { entity: _gone, ...without } = plain;
    await page.evaluate((c) => window.__reconfigure(c), without);
    await expect.poll(() => entity(page)).toBe(null);
});

test('a key change keeps the drawing\'s nodes and does not play on_load again; the same id again does nothing', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), BUTTON({
        animations: [{ trigger: 'on_load', preset: 'pulse', params: { duration: 200 } }],
        background_animation: [{ preset: 'grid', config: { color: 'var(--lcards-orange)' } }],
    }));
    await expect.poll(() => entity(page)).toBe('light.demo');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const c = w.__card;
        w.__seen = { button: c.shadowRoot.querySelector('[data-overlay-id="button"]'), canvas: c.shadowRoot.querySelector('canvas'), plays: 0, configs: 0 };
        const am = w.lcards.core.animationManager;
        const play = am.playAnimation.bind(am);
        am.playAnimation = (id, def, o) => { if (def?.trigger === 'on_load') w.__seen.plays++; return play(id, def, o); };
        const set = c.setConfig.bind(c);
        c.setConfig = (cfg) => { w.__seen.configs++; return set(cfg); };
    });
    await write(page, { 'room.light': 'light.kitchen_ceiling' });
    await expect.poll(() => entity(page)).toBe('light.kitchen_ceiling');
    await page.waitForTimeout(400);
    const after = await card(page, (c) => {
        const seen = /** @type {any} */ (window).__seen;
        return { button: seen.button === c.shadowRoot.querySelector('[data-overlay-id="button"]'), canvas: !!seen.canvas && seen.canvas === c.shadowRoot.querySelector('canvas'), plays: seen.plays, configs: seen.configs };
    });
    expect(after).toEqual({ button: true, canvas: true, plays: 0, configs: 1 });
    // the same id written again, and another key of the console: no new config
    await write(page, { 'room.light': 'light.kitchen_ceiling', other: 5 });
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => /** @type {any} */ (window).__seen.configs)).toBe(1);
    await expectNoErrors(page);
});

test('a key written while the card is off the page is read when it comes back', async ({ page }) => {
    await page.evaluate((c) => window.__reconfigure(c), BUTTON());
    await expect.poll(() => entity(page)).toBe('light.demo');
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.__parent = w.__card.parentNode;
        w.__card.remove();
        w.lcards.core.consoleStateService.set('bridge', { 'room.light': 'light.kitchen_ceiling' });
    });
    expect(await page.evaluate(() => /** @type {any} */ (window).__card._entity?.entity_id)).toBe('light.demo');
    await page.evaluate(() => { const w = /** @type {any} */ (window); w.__parent.appendChild(w.__card); });
    await expect.poll(() => entity(page)).toBe('light.kitchen_ceiling');
    // and the subscription is back
    await write(page, { 'room.light': null });
    await expect.poll(() => entity(page)).toBe('light.demo');
    await expectNoErrors(page);
});

test('a key that already has a value is the entity from the first config on', async ({ page }) => {
    await write(page, { 'room.light': 'light.kitchen_ceiling' });
    const extra = await page.evaluateHandle((c) => window.__mountExtra(c), BUTTON());
    await expect.poll(() => extra.evaluate((/** @type {any} */ c) => c._entity?.entity_id ?? null)).toBe('light.kitchen_ceiling');
});

test('without a console on the card the key is not followed', async ({ page }) => {
    const { console: _c, ...config } = BUTTON();
    await page.evaluate((c) => window.__reconfigure(c), config);
    await write(page, { 'room.light': 'light.kitchen_ceiling' });
    await page.waitForTimeout(100);
    expect(await entity(page)).toBe('light.demo');
});

test('slider: the domain and the control follow the key\'s entity', async ({ page }) => {
    await mountCase(page, 'slider-entity-key');
    await expect.poll(() => card(page, (c) => [c._entity?.entity_id, c._domain])).toEqual(['sensor.demo_temperature', 'sensor']);
    await write(page, { 'room.level': 'light.demo' });
    await expect.poll(() => card(page, (c) => [c._entity?.entity_id, c._domain])).toEqual(['light.demo', 'light']);
    await write(page, { 'room.level': 'sensor.demo_humidity' });
    await expect.poll(() => card(page, (c) => [c._entity?.entity_id, c._domain])).toEqual(['sensor.demo_humidity', 'sensor']);
    await expectNoErrors(page);
});

test('slider: control.key and entity_key together are refused', async ({ page }) => {
    const error = await page.evaluate(() => {
        const el = /** @type {any} */ (document.createElement('lcards-slider'));
        try { el.setConfig({ type: 'custom:lcards-slider', console: 'bridge', entity_key: 'room.level', control: { key: 'level' } }); return null; }
        catch (e) { return /** @type {Error} */ (e).message; }
    });
    expect(error).toContain('entity_key');
});

// The MSD forwards hass to a control only when one of the entity ids in its card's
// config changes. A followed entity is not in the config, so such a card gets every hass.
test('a card inside an MSD follows its key, and the followed entity\'s changes reach it', async ({ page }) => {
    await mountCase(page, 'msd-control-entity-key', { width: '600' });
    await setState(page, 'light.demo', 'on');
    await setState(page, 'switch.demo_switch', 'off');
    const text = () => page.evaluate(() => {
        const b = /** @type {any} */ (window).__card.shadowRoot.querySelector('[data-overlay-id="follow_ctl"] lcards-button');
        return b?.shadowRoot?.textContent?.replace(/\s+/g, ' ').trim().toUpperCase() ?? null;
    });
    await expect.poll(text, { timeout: 10000 }).toContain('IS ON');
    await write(page, { 'room.light': 'switch.demo_switch' });
    await expect.poll(text).toContain('IS OFF');
    // the followed entity is named nowhere in the MSD's config
    await setState(page, 'switch.demo_switch', 'on');
    await expect.poll(text).toContain('IS ON');
    await setState(page, 'switch.demo_switch', 'off');
    await expect.poll(text).toContain('IS OFF');
    await expectNoErrors(page);
});
