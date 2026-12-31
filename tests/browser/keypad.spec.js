/**
 * The keypad card (spike, 2026-12-22): keys type an entry held on the card, the
 * readout masks it, a submit sends it once. The pure parts are in
 * tests/core/keypad-config.test.js.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const ALARM = 'alarm_control_panel.demo_house';

/** @param {import('@playwright/test').Page} page */
async function mountAlarmPad(page, state = 'armed_away') {
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-phone', { width: '360' });
    await page.evaluate(([id, s]) => window.__setState(id, s), [ALARM, state]);
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(13);
    return card;
}

/** @param {import('@playwright/test').Locator} card */
const readout = (card) => card.locator('lcards-button').first().evaluate((el) => el.shadowRoot?.textContent?.replace(/\s+/g, ' ').trim() ?? '');

/** @param {import('@playwright/test').Page} page */
const alarmCalls = (page) => page.evaluate(() => window.__hass.serviceCalls.filter((c) => c.domain === 'alarm_control_panel').map((c) => ({ service: c.service, data: c.data })));

/** @param {import('@playwright/test').Locator} card @param {string} label */
async function tapKey(card, label) {
    const keys = card.locator('lcards-button');
    const n = await keys.count();
    for (let i = 1; i < n; i++) {
        const text = await keys.nth(i).evaluate((el) => el.shadowRoot?.textContent ?? '');
        if (text.replace(/\d{4}/, '').trim() === label) {
            await keys.nth(i).click();
            return;
        }
    }
    throw new Error(`no key ${label}`);
}

test('taps type a masked entry, ENT disarms the alarm with it once, the entry clears', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    for (const d of ['1', '2', '3', '4']) await tapKey(card, d);
    await expect.poll(() => readout(card)).toContain('• • • •');
    // max_length: a fifth digit is ignored
    await tapKey(card, '5');
    await tapKey(card, 'ENT');
    await expect.poll(() => alarmCalls(page)).toEqual([{ service: 'alarm_disarm', data: { entity_id: ALARM, code: '1234' } }]);
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    await expectNoErrors(page);
});

test('CLR empties the entry; the keyboard types, Backspace deletes, Enter sends', async ({ page }) => {
    const card = await mountAlarmPad(page, 'disarmed');
    await tapKey(card, '7');
    await tapKey(card, 'CLR');
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    await card.focus();
    await page.keyboard.type('905');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('1');
    await expect.poll(() => readout(card)).toContain('• • • _');
    await page.keyboard.press('Enter');
    // disarmed: the enter key arms (arm_mode away by default)
    await expect.poll(() => alarmCalls(page)).toEqual([{ service: 'alarm_arm_away', data: { entity_id: ALARM, code: '901' } }]);
    await expectNoErrors(page);
});

test('a key tap does not reach Home Assistant as an ll-custom event', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await page.evaluate(() => {
        window.__llCustom = 0;
        document.addEventListener('ll-custom', () => { window.__llCustom++; });
    });
    await tapKey(card, '1');
    await expect.poll(() => readout(card)).toContain('• _ _ _');
    expect(await page.evaluate(() => window.__llCustom)).toBe(0);
});

// 2026-12-22: every option of a select menu (so every key) has double_tap_action none, and
// a tap waited the 300 ms double-tap window for it: the readout ran a tap behind
test('a key tap types at once, not after the double-tap window', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await expect.poll(() => readout(card)).toContain('_ _ _ _');
    // the page's own clock: from the real pointer-up to the readout's change
    await card.evaluate((pad) => {
        const ro = pad.shadowRoot?.querySelector('lcards-button');
        const text = () => ro?.shadowRoot?.textContent ?? '';
        const before = text();
        const w = /** @type {any} */ (window);
        document.addEventListener('pointerup', () => { w.__up = performance.now(); }, { capture: true, once: true });
        const tick = () => { if (text() !== before) w.__typed = performance.now(); else requestAnimationFrame(tick); };
        tick();
    });
    const box = /** @type {{x: number, y: number, width: number, height: number}} */ (await card.locator('lcards-button').nth(1).boundingBox());
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__typed ?? null)).not.toBeNull();
    const ms = await page.evaluate(() => /** @type {any} */ (window).__typed - /** @type {any} */ (window).__up);
    expect(ms).toBeLessThan(200);
    await expect.poll(() => readout(card)).toContain('• _ _ _');
});

/**
 * Every sound the page asks for, the keys' own tap sounds included; a sound a
 * card mutes (cardOverride null) and hover sounds are left out.
 * @param {import('@playwright/test').Locator} card
 */
const spySounds = (card) => card.evaluate(() => {
    const w = /** @type {any} */ (window);
    const sm = w.lcards.core.soundManager;
    w.__sounds = [];
    const play = sm.play.bind(sm);
    sm.play = (/** @type {string} */ e, /** @type {any} */ ctx = {}) => {
        if (ctx.cardOverride !== null && e !== 'card_hover') w.__sounds.push(e);
        return play(e, ctx);
    };
});
/** @param {import('@playwright/test').Locator} card */
const sounds = (card) => card.evaluate(() => /** @type {any} */ (window).__sounds);

test('sounds: accepted after Home Assistant takes the entry, cleared on CLR, no tap sound over them', async ({ page }) => {
    const card = await mountAlarmPad(page);
    await spySounds(card);
    await tapKey(card, '1');
    await tapKey(card, 'CLR');
    // CLR on an empty entry has nothing to clear: just its tap sound
    await tapKey(card, 'CLR');
    for (const d of ['1', '2', '3', '4']) await tapKey(card, d);
    await tapKey(card, 'ENT');
    await expect.poll(() => sounds(card)).toEqual([
        'card_tap', 'keypad_clear', 'card_tap',
        'card_tap', 'card_tap', 'card_tap', 'card_tap', 'keypad_accept',
    ]);
});

test('the keypad events in sounds stay on the card: the key buttons pass their own validation', async ({ page }) => {
    const logs = /** @type {string[]} */ ([]);
    page.on('console', (m) => { if (/validation errors/i.test(m.text())) logs.push(m.text()); });
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-phone', { width: '360' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-keypad', entity: 'alarm_control_panel.demo_house', sounds: { keypad_denied: null, card_tap: 'lcards_default_tap' } }));
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(13);
    const sounds = await card.evaluate((el) => [...(el.shadowRoot?.querySelectorAll('lcards-button') ?? [])].slice(1, 3).map((b) => /** @type {any} */ (b).config?.sounds));
    // a digit keeps the card's tap sound; CLR (index 10) is muted by the keypad, not shown here
    expect(sounds).toEqual([{ card_tap: 'lcards_default_tap' }, { card_tap: 'lcards_default_tap' }]);
    await page.waitForTimeout(500);
    expect(logs).toEqual([]);
});

test('a refused entry: the denied sound, DENIED in the readout, the readout shakes', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-phone', { width: '360' });
    // a light can't take an entry: refused without a call
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-keypad', entity: 'light.demo_kitchen', keys: 'phone' }));
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(13);
    await spySounds(card);
    await card.evaluate((el) => {
        const am = /** @type {any} */ (window).lcards.core.animationManager;
        const w = /** @type {any} */ (window);
        w.__triggers = [];
        const own = am.triggerAnimations.bind(am);
        am.triggerAnimations = (/** @type {string} */ id, /** @type {string} */ trigger, /** @type {any} */ ctx) => { w.__triggers.push([id, trigger]); return own(id, trigger, ctx); };
        w.__readoutId = /** @type {any} */ (el.shadowRoot?.querySelector('lcards-button'))?._overlayId;
    });
    await tapKey(card, '5');
    await tapKey(card, 'ENT');
    await expect.poll(() => readout(card)).toContain('DENIED');
    expect(await sounds(card)).toEqual(['card_tap', 'keypad_denied']);
    const shook = await page.evaluate(() => { const w = /** @type {any} */ (window); return w.__triggers.some(([id, t]) => id === w.__readoutId && t === 'on_denied'); });
    expect(shook).toBe(true);
    // the readout's own animation is the shake; keys pulse on tap
    const anims = await card.evaluate((el) => [...(el.shadowRoot?.querySelectorAll('lcards-button') ?? [])].slice(0, 2).map((b) => /** @type {any} */ (b).config?.animations?.map((a) => `${a.trigger}:${a.preset}`)));
    expect(anims).toEqual([['on_denied:shake', 'on_accepted:pulse'], ['on_tap:pulse']]);
});

test('entrance: the keys come on in turn when the card is shown', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-entrance', { width: '360' });
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(13);
    // hidden ones while it plays (13 keys, 120 ms apart), none at the end
    const hidden = () => card.evaluate((el) => [...(el.shadowRoot?.querySelectorAll('lcards-button') ?? [])].filter((b) => /** @type {HTMLElement} */ (b).style.visibility === 'hidden').length);
    const seen = [];
    for (let i = 0; i < 12; i++) { seen.push(await hidden()); await page.waitForTimeout(80); }
    expect(Math.max(...seen)).toBeGreaterThan(0);
    await expect.poll(hidden, { timeout: 5000 }).toBe(0);
    await expectNoErrors(page);
});

/** Mount the keypad's editor with a deep-frozen config (as Home Assistant does); collect what reaches the document. */
const mountEditor = (page, config) => page.evaluate(async (config) => {
    const freeze = (/** @type {any} */ o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const w = /** @type {any} */ (window);
    const editor = await /** @type {any} */ (customElements.get('lcards-keypad')).getConfigElement();
    editor.hass = w.__hass;
    editor.setConfig(freeze(structuredClone(config)));
    const host = document.createElement('div');
    host.attachShadow({ mode: 'open' }).appendChild(editor);
    document.body.appendChild(host);
    await editor.updateComplete;
    w.__editor = editor;
    w.__changes = [];
    document.addEventListener('config-changed', (e) => w.__changes.push(structuredClone(/** @type {CustomEvent} */ (e).detail.config)));
}, config);
/** @param {import('@playwright/test').Page} page */
const lastChange = (page) => page.evaluate(() => /** @type {any} */ (window).__changes.at(-1) ?? null);

test('editor: Your own copies the key set; a key keeps its short form until it has more than a value', async ({ page }) => {
    await mountCase(page, 'keypad-phone', { width: '360' });
    await mountEditor(page, { type: 'custom:lcards-keypad', entity: ALARM, keys: 'calculator' });
    const tabs = await page.evaluate(() => /** @type {any} */ (window).__editor._getTabDefinitions().map((/** @type {any} */ t) => t.label));
    expect(tabs.slice(0, 4)).toEqual(['Config', 'Keys', 'Grid', 'Style']);
    await page.evaluate(() => /** @type {any} */ (window).__editor._pickKeySet('own'));
    let cfg = await lastChange(page);
    expect(cfg.keys).toEqual([{ role: 'readout', span: 3 }, '7', '8', '9', '4', '5', '6', '1', '2', '3', { role: 'clear' }, '0', { role: 'enter' }]);
    // a label makes the key an object; taking it off again gives the plain value back
    await page.evaluate(() => /** @type {any} */ (window).__editor._setKeyField(1, 'label', 'SEVEN'));
    expect((await lastChange(page)).keys[1]).toEqual({ value: '7', label: 'SEVEN' });
    await page.evaluate(() => /** @type {any} */ (window).__editor._setKeyField(1, 'label', undefined));
    expect((await lastChange(page)).keys[1]).toBe('7');
    // a role that types nothing drops the value
    await page.evaluate(() => /** @type {any} */ (window).__editor._setKeyField(2, 'role', 'backspace'));
    expect((await lastChange(page)).keys[2]).toEqual({ role: 'backspace' });
    await page.evaluate(() => /** @type {any} */ (window).__editor._removeKey(0));
    cfg = await lastChange(page);
    expect(cfg.keys).toHaveLength(12);
    expect(cfg.keys[0]).toBe('7');
    await expectNoErrors(page);
});

test('editor: the default preset and mask leave no key behind; the entrance is written whole', async ({ page }) => {
    await mountCase(page, 'keypad-phone', { width: '360' });
    await mountEditor(page, { type: 'custom:lcards-keypad', entity: ALARM, preset: 'pills', mask: false, entrance: { preset: 'crt', step: 50 } });
    // the card's preset is a keypad preset, not a button preset
    const presets = await page.evaluate(() => /** @type {any} */ (window).__editor._getKeypadPresetOptions().map((/** @type {any} */ o) => o.value));
    expect(presets.sort()).toEqual(['blocks', 'outline', 'pills', 'tiles']);
    await page.evaluate(() => /** @type {any} */ (window).__editor._setConfigValue('preset', undefined));
    await page.evaluate(() => /** @type {any} */ (window).__editor._removeConfigPath('mask'));
    let cfg = await lastChange(page);
    expect(cfg.preset).toBeUndefined();
    expect(cfg.mask).toBeUndefined();
    // the entrance settings hand back a whole new entrance: a key taken out is gone
    await page.evaluate(() => /** @type {any} */ (window).__editor._setConfigExact('entrance', { preset: 'crt' }));
    cfg = await lastChange(page);
    expect(cfg.entrance).toEqual({ preset: 'crt' });
    await expectNoErrors(page);
});

test('editor: a role setting is written under roles and leaves nothing behind when cleared', async ({ page }) => {
    await mountCase(page, 'keypad-phone', { width: '360' });
    await mountEditor(page, { type: 'custom:lcards-keypad', entity: ALARM, keys: 'alarm' });
    const set = (/** @type {string} */ role, /** @type {string[]} */ path, /** @type {any} */ value) => page.evaluate(([role, path, value]) => /** @type {any} */ (window).__editor._setRoleSetting(role, path, value), /** @type {any} */ ([role, path, value]));
    // the colour field writes the role's color (it goes where the preset puts colours)
    await set('arm_home', ['color'], 'var(--lcars-alert-red)');
    await set('arm_home', ['icon'], 'mdi:home-lock');
    expect((await lastChange(page)).roles).toEqual({ arm_home: { color: 'var(--lcars-alert-red)', icon: 'mdi:home-lock' } });
    await set('arm_home', ['icon'], '');
    expect((await lastChange(page)).roles).toEqual({ arm_home: { color: 'var(--lcars-alert-red)' } });
    await set('arm_home', ['color'], undefined);
    expect((await lastChange(page)).roles).toBeUndefined();
    // the button template keeps a preset picked in its dialog: the keys' button preset lives there
    const kept = await page.evaluate(() => /** @type {any} */ (window).__editor._sanitizeButtonTemplate({ type: 'custom:lcards-button', preset: 'lozenge', entity: 'light.x' }));
    expect(kept).toEqual({ preset: 'lozenge' });
    await expectNoErrors(page);
});

/** What each key's button was given. @param {import('@playwright/test').Locator} card */
const keyConfigs = (card) => card.evaluate((el) => [...(el.shadowRoot?.querySelectorAll('lcards-button') ?? [])].map((b) => {
    const c = /** @type {any} */ (b).config ?? {};
    return { label: c.text?.label?.content, preset: c.preset, entity: c.entity, icon: c.icon, background: c.style?.card?.color?.background, animations: (c.animations ?? []).map((/** @type {any} */ a) => `${a.trigger}:${a.preset}`), code: c.text?.code?.show };
}));

/** @param {import('@playwright/test').Page} page @param {Record<string, any>} config */
async function mountPad(page, config, count = 13) {
    await page.setViewportSize({ width: 600, height: 800 });
    await mountCase(page, 'keypad-phone', { width: '360' });
    // the entities exist before the keys are built: a key takes only an entity Home Assistant has
    await page.evaluate((ids) => ids.forEach((id) => window.__setState(id, id.startsWith('light.') ? 'off' : 'armed_away')), [ALARM, 'light.demo_kitchen']);
    await page.evaluate((config) => window.__reconfigure(config), { type: 'custom:lcards-keypad', entity: ALARM, ...config });
    const card = page.locator('lcards-keypad').first();
    await expect(card.locator('lcards-button')).toHaveCount(count);
    return card;
}

test('the look comes from the keypad preset: colours in turn, role colours, the readout\'s own settings', async ({ page }) => {
    const card = await mountPad(page, {});
    const keys = await keyConfigs(card);
    // every key takes the card's entity, so a colour by state works on a key
    expect(keys.every((k) => k.entity === ALARM)).toBe(true);
    expect(keys[0]).toMatchObject({ preset: 'keypad', background: 'transparent', animations: ['on_denied:shake', 'on_accepted:pulse'] });
    expect(keys.slice(1, 6).map((k) => k.background)).toEqual([
        'theme:components.keypad.key.first', 'theme:components.keypad.key.second', 'theme:components.keypad.key.third',
        'theme:components.keypad.key.fourth', 'theme:components.keypad.key.first',
    ]);
    // corner numbers are off unless the preset or the card turns them on
    expect(keys[10]).toMatchObject({ label: 'CLR', background: 'theme:components.keypad.clear', animations: ['on_tap:pulse'], code: false });
    expect(keys[12]).toMatchObject({ label: 'ENT', background: 'theme:components.keypad.enter' });

    // another keypad preset: its button preset, no corner numbers
    await page.evaluate((id) => window.__reconfigure({ type: 'custom:lcards-keypad', entity: id, preset: 'pills' }), ALARM);
    await expect.poll(async () => (await keyConfigs(card))[1]?.preset).toBe('lozenge');
    await page.evaluate((id) => window.__reconfigure({ type: 'custom:lcards-keypad', entity: id, decorations: true }), ALARM);
    await expect.poll(async () => (await keyConfigs(card))[1]?.code).toBe(true);
    // an unknown preset falls back to the default
    await page.evaluate((id) => window.__reconfigure({ type: 'custom:lcards-keypad', entity: id, preset: 'nope' }), ALARM);
    await expect.poll(async () => (await keyConfigs(card))[1]?.preset).toBe('keypad');
});

test('the card\'s own settings go over the preset: button_template on every key but the readout, then roles, then the key', async ({ page }) => {
    const card = await mountPad(page, {
        keys: ['1', { role: 'readout', span: 2 }, { role: 'clear' }, { role: 'arm_home' }, { role: 'arm_home', label: 'STAY', icon: 'mdi:bed', style: { card: { color: { background: 'rgb(1, 2, 3)' } } } }],
        button_template: { preset: 'lozenge', style: { card: { color: { background: 'rgb(9, 9, 9)' } } } },
        roles: { arm_home: { label: 'HOME', icon: 'mdi:home-lock', style: { card: { color: { background: 'rgb(200, 0, 0)' } } }, animations: [{ trigger: 'on_tap', preset: 'glow' }] } },
    }, 5);
    const keys = await keyConfigs(card);
    // the template's fill replaces the colours in turn and CLR's own; its preset is the keys' button preset
    expect(keys[0]).toMatchObject({ preset: 'lozenge', background: 'rgb(9, 9, 9)' });
    expect(keys[2]).toMatchObject({ label: 'CLR', preset: 'lozenge', background: 'rgb(9, 9, 9)' });
    // the readout is a display: the template leaves it alone
    expect(keys[1]).toMatchObject({ preset: 'keypad', background: 'transparent' });
    // the role's settings over the template; the key's own over the role's
    expect(keys[3]).toMatchObject({ label: 'HOME', icon: 'mdi:home-lock', background: 'rgb(200, 0, 0)', animations: ['on_tap:glow'] });
    expect(keys[4]).toMatchObject({ label: 'STAY', icon: 'mdi:bed', background: 'rgb(1, 2, 3)' });
    // a key's own entity in place of the card's (an action key showing what it switches)
    await page.evaluate((id) => window.__reconfigure({ type: 'custom:lcards-keypad', entity: id, keys: ['1', { label: 'LIGHTS', entity: 'light.demo_kitchen', tap_action: { action: 'toggle', entity: 'light.demo_kitchen' } }] }), ALARM);
    await expect(card.locator('lcards-button')).toHaveCount(2);
    expect((await keyConfigs(card)).map((k) => k.entity)).toEqual([ALARM, 'light.demo_kitchen']);
    // a key without an icon of its own shows none, whatever its button preset draws for an entity
    await page.evaluate((id) => window.__reconfigure({ type: 'custom:lcards-keypad', entity: id, keys: ['1', { value: '2', icon: 'mdi:lock' }], button_template: { preset: 'bullet-right' } }), ALARM);
    await expect.poll(() => card.evaluate((el) => [...(el.shadowRoot?.querySelectorAll('lcards-button') ?? [])].map((b) => /** @type {any} */ (b).config?.show_icon))).toEqual([false, true]);
    // an entity Home Assistant does not have is left off the keys (no warning per key)
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-keypad', entity: 'alarm_control_panel.not_there', keys: ['1', '2'] }));
    await expect.poll(async () => (await keyConfigs(card)).map((k) => k.entity)).toEqual([undefined, undefined]);
    await expectNoErrors(page);
});

test('a second press on ENT right after a send is not another send', async ({ page }) => {
    const card = await mountAlarmPad(page);
    for (const d of ['1', '2', '3', '4']) await tapKey(card, d);
    await tapKey(card, 'ENT');
    // the alarm is disarmed now: without the guard a second ENT (nothing typed) would arm it again
    await page.evaluate((id) => window.__setState(id, 'disarmed'), ALARM);
    await tapKey(card, 'ENT');
    await page.waitForTimeout(300);
    expect((await alarmCalls(page)).map((c) => c.service)).toEqual(['alarm_disarm']);
    // later, an empty ENT is a send again (an alarm that arms without a code)
    await page.waitForTimeout(1000);
    await tapKey(card, 'ENT');
    await expect.poll(async () => (await alarmCalls(page)).map((c) => c.service)).toEqual(['alarm_disarm', 'alarm_arm_away']);
});

test('an action key works with nothing typed, every time: the keys get each state change', async ({ page }) => {
    const LIGHT = 'light.demo_kitchen';
    const card = await mountPad(page, {
        keys: [{ role: 'readout' }, '1', { label: 'LIGHTS', entity: LIGHT, tap_action: { action: 'toggle', entity: LIGHT } }],
    }, 3);
    const key = card.locator('lcards-button').nth(2);
    // the light changes while the keypad has no reason to render: the key must still see it
    await page.evaluate((id) => window.__setState(id, 'on'), LIGHT);
    await expect.poll(() => key.evaluate((el, id) => /** @type {any} */ (el).hass?.states[id]?.state, LIGHT)).toBe('on');
    await page.evaluate((id) => window.__setState(id, 'off'), LIGHT);
    await expect.poll(() => key.evaluate((el, id) => /** @type {any} */ (el).hass?.states[id]?.state, LIGHT)).toBe('off');
    // and the entry is left alone by an action key
    await tapKey(card, '1');
    await key.click();
    expect(await card.evaluate((el) => /** @type {any} */ (el)._entry)).toBe('1');
});

test('editor: sending to an action, and the label position, leave nothing behind when taken back', async ({ page }) => {
    await mountCase(page, 'keypad-phone', { width: '360' });
    await mountEditor(page, { type: 'custom:lcards-keypad', entity: ALARM });
    const ed = (/** @type {string} */ fn, /** @type {any[]} */ ...args) => page.evaluate(([fn, args]) => /** @type {any} */ (window).__editor[fn](...args), /** @type {any} */ ([fn, args]));
    // the action choice writes nothing until an action is picked
    await ed('_pickSendMode', 'action');
    expect(await lastChange(page)).toBeNull();
    await ed('_setSubmitAction', { action: 'perform-action', perform_action: 'script.check_code', data: { door: 'front' }, target: {} });
    expect((await lastChange(page)).submit_action).toEqual({ perform_action: 'script.check_code', data: { door: 'front' } });
    // Delete in Home Assistant's action menu (2027.1) names no action: it goes, the choice stays
    await ed('_setSubmitAction', { action: 'perform-action' });
    expect(await lastChange(page)).not.toHaveProperty('submit_action');
    expect(await page.evaluate(() => /** @type {any} */ (window).__editor._sendMode)).toBe('action');
    await ed('_setSubmitAction', { action: 'perform-action', perform_action: 'script.check_code' });
    await ed('_setConfigValue', 'entry_key', 'pin');
    // back to the entity: the action and its data key go
    await ed('_pickSendMode', 'entity');
    let cfg = await lastChange(page);
    expect(cfg.submit_action).toBeUndefined();
    expect(cfg.entry_key).toBeUndefined();
    expect(cfg.entity).toBe(ALARM);
    // the label's position lives in the button template; the preset's own value leaves nothing
    await ed('_setTemplateLabel', 'position', 'center', 'bottom-right');
    expect((await lastChange(page)).button_template).toEqual({ text: { label: { position: 'center' } } });
    await ed('_setTemplateLabel', 'font_size_percent', 30, 42);
    expect((await lastChange(page)).button_template).toEqual({ text: { label: { position: 'center', font_size_percent: 30 } } });
    // the key shape is the template's button preset; the label settings stay beside it
    await ed('_setTemplatePreset', 'lozenge');
    expect((await lastChange(page)).button_template).toEqual({ preset: 'lozenge', text: { label: { position: 'center', font_size_percent: 30 } } });
    const shapes = await page.evaluate(() => /** @type {any} */ (window).__editor._getKeyShapeOptions().map((/** @type {any} */ o) => o.value));
    expect(shapes[0]).toBe('');
    expect(shapes).toEqual(expect.arrayContaining(['lozenge', 'bullet', 'capped', 'barrel', 'keypad']));
    // a preset with no fill is a key shape too (the colour goes on its border and label)
    expect(shapes).toContain('outline');
    // but not one with a height of its own (a key takes its size from the grid)
    expect(shapes.filter((/** @type {string} */ n) => n.startsWith('bar-label') || n === 'icon')).toEqual([]);
    await ed('_setTemplatePreset', '');
    await ed('_setTemplateLabel', 'position', 'bottom-right', 'bottom-right');
    await ed('_setTemplateLabel', 'font_size_percent', 42, 42);
    cfg = await lastChange(page);
    expect(cfg.button_template).toBeUndefined();
    await expectNoErrors(page);
});

test('editor: a role\'s colour clears completely, a fill kept under its style included; a role resets', async ({ page }) => {
    await mountCase(page, 'keypad-phone', { width: '360' });
    // a fill written under the role's style (by hand, or by the editor before roles had a colour)
    await mountEditor(page, { type: 'custom:lcards-keypad', entity: ALARM, roles: { digit: { style: { card: { color: { background: 'red' } }, border: { width: 2 } } }, clear: { label: 'WIPE', color: 'blue' } } });
    const ed = (/** @type {string} */ fn, /** @type {any[]} */ ...args) => page.evaluate(([fn, args]) => /** @type {any} */ (window).__editor[fn](...args), /** @type {any} */ ([fn, args]));
    await ed('_setRoleColor', 'digit', undefined);
    expect((await lastChange(page)).roles.digit).toEqual({ style: { border: { width: 2 } } });
    // a new colour replaces such a fill instead of sitting under it
    await ed('_setRoleColor', 'clear', 'green');
    expect((await lastChange(page)).roles.clear).toEqual({ label: 'WIPE', color: 'green' });
    await ed('_resetRole', 'clear');
    await ed('_resetRole', 'digit');
    expect((await lastChange(page)).roles).toBeUndefined();
    await expectNoErrors(page);
});

test('a key\'s colour and shape follow the button preset it ends up with (a role\'s own preset on an outlined keypad)', async ({ page }) => {
    // the user's case: CLR as a toggle tab on the outline keypad preset
    const card = await mountPad(page, { preset: 'outline', roles: { clear: { preset: 'toggle-tab' } } });
    const style = (/** @type {number} */ i) => card.evaluate((el, i) => { const c = /** @type {any} */ (el.shadowRoot?.querySelectorAll('lcards-button')[i]).config; return { preset: c.preset, fill: c.style?.card?.color?.background, border: c.style?.border, text: c.style?.text?.default?.color }; }, i);
    // a digit: outlined, its colour on the border and the label, the outline preset's border shape
    expect(await style(1)).toEqual({ preset: 'outline', fill: undefined, border: { width: 3, radius: 14, color: 'theme:components.keypad.key.first' }, text: 'theme:components.keypad.key.first' });
    // CLR: a filled toggle tab in its own colour, without the outline's border shape
    expect(await style(10)).toEqual({ preset: 'toggle-tab', fill: 'theme:components.keypad.clear', border: undefined, text: undefined });
    // the other way round: an outline key on a filled keypad takes its colour on the border and label
    await page.evaluate((id) => window.__reconfigure({ type: 'custom:lcards-keypad', entity: id, roles: { enter: { preset: 'outline', color: 'gold' } } }), ALARM);
    await expect.poll(async () => (await style(12)).preset).toBe('outline');
    expect(await style(12)).toMatchObject({ fill: undefined, border: { color: 'gold' }, text: 'gold' });
    expect((await style(1)).fill).toBe('theme:components.keypad.key.first');
});

test('editor: the Keys tab reads key set, roles, keys, with roles and keys folded; Your own opens the keys', async ({ page }) => {
    await mountCase(page, 'keypad-phone', { width: '360' });
    await mountEditor(page, { type: 'custom:lcards-keypad', entity: ALARM });
    const sections = () => page.evaluate(async () => {
        const ed = /** @type {any} */ (window).__editor;
        const tab = [...ed.shadowRoot.querySelectorAll('ha-tab-group-tab')].find((t) => t.textContent.trim() === 'Keys');
        tab.click();
        await ed.updateComplete; await new Promise((r) => setTimeout(r, 300));
        return [...ed.shadowRoot.querySelectorAll('lcards-form-section.kp')].filter((s) => ['Key set', 'Roles', 'Keys'].includes(s.getAttribute('header'))).map((s) => `${s.getAttribute('header')}:${s.expanded ? 'open' : 'folded'}`);
    });
    expect(await sections()).toEqual(['Key set:open', 'Roles:folded', 'Keys:folded']);
    await page.evaluate(() => /** @type {any} */ (window).__editor._pickKeySet('own'));
    expect(await sections()).toEqual(['Key set:open', 'Roles:folded', 'Keys:open']);
    await expectNoErrors(page);
});
