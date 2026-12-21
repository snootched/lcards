/**
 * LCARdSActionHandler: action config validation and dispatch.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { LCARdSActionHandler, toggleService, actionSoundEvent, confirmationApplies, confirmationText, deniedBeforeRunning } from '../../src/base/LCARdSActionHandler.js';
import { createFakeHass } from '../helpers/fake-hass.js';

/** EventTarget standing in for the card element; records dispatched events. */
function fakeElement(dataset = {}) {
    const el = new EventTarget();
    el.dataset = dataset;
    el.events = [];
    const dispatch = el.dispatchEvent.bind(el);
    el.dispatchEvent = (ev) => { el.events.push(ev); return dispatch(ev); };
    return el;
}

let handler, hass, pushed, opened, windowEvents;

beforeEach(() => {
    handler = new LCARdSActionHandler();
    hass = createFakeHass({ states: { 'light.desk': 'on' } });
    pushed = [];
    opened = [];
    windowEvents = [];
    globalThis.history = { pushState: (state, title, url) => pushed.push(url), replaceState: (state, title, url) => pushed.push('replace:' + url) };
    globalThis.open = (url, target) => opened.push([url, target]);
    // window is globalThis under the test shims; node's globalThis is not an EventTarget.
    globalThis.dispatchEvent = (ev) => { windowEvents.push(ev); return true; };
});

afterEach(() => {
    delete globalThis.dispatchEvent;
    delete globalThis.history;
    delete globalThis.open;
});

test('_validateActionConfig: required fields per action', () => {
    const cases = [
        [null, false], ['toggle', false], [{}, false],
        [{ action: 'call-service' }, false],
        [{ action: 'call-service', service: 'light.turn_on' }, true],
        [{ action: 'perform-action', perform_action: 'light.turn_on' }, true],
        [{ action: 'perform-action' }, false],
        [{ action: 'navigate' }, false],
        [{ action: 'navigate', navigation_path: '/lovelace/1' }, true],
        [{ action: 'url' }, false],
        [{ action: 'url', url_path: 'https://example.com' }, true],
        [{ action: 'toggle' }, true],
        [{ action: 'more-info' }, true],
        [{ action: 'assist' }, true],
        [{ action: 'none' }, true],
        [{ action: 'fire-dom-event' }, true], // unknown types are allowed
    ];
    for (const [cfg, want] of cases) assert.equal(handler._validateActionConfig(cfg), want, JSON.stringify(cfg));
});

test('toggle: on the configured, default or element entity, from its state', () => {
    hass = createFakeHass({ states: { 'switch.a': 'off', 'light.desk': 'on' } });
    handler._executeAction({ action: 'toggle', entity: 'switch.a' }, hass, null);
    handler._executeAction({ action: 'toggle' }, hass, null, 'light.desk');
    handler._executeAction({ action: 'toggle' }, hass, fakeElement({ entity: 'fan.b' })); // not an entity Home Assistant has: denied, not sent (2026-12-20)
    handler._executeAction({ action: 'toggle' }, hass, fakeElement()); // no entity: ignored
    assert.deepEqual(hass.serviceCalls.map(c => [c.domain, c.service, c.data.entity_id]), [
        ['switch', 'turn_on', 'switch.a'],
        ['light', 'turn_off', 'light.desk'],
    ]);
});

test('toggle: the service Home Assistant\'s own toggle picks for each domain', () => {
    const cases = [
        ['lock.door', 'locked', 'lock.unlock'], ['lock.door', 'unlocked', 'lock.lock'],
        ['cover.blind', 'closed', 'cover.open_cover'], ['cover.blind', 'open', 'cover.close_cover'],
        ['valve.main', 'closed', 'valve.open_valve'], ['valve.main', 'open', 'valve.close_valve'],
        ['button.ring', 'unknown', 'button.press'], ['input_button.go', '2026-11-02T00:00:00', 'input_button.press'],
        ['scene.night', 'scening', 'scene.turn_on'],
        ['group.lights', 'on', 'homeassistant.turn_off'], ['group.lights', 'off', 'homeassistant.turn_on'],
        ['media_player.tv', 'playing', 'media_player.turn_off'],
        ['input_boolean.x', 'off', 'input_boolean.turn_on'], ['light.desk', 'unavailable', 'light.turn_off'],
    ];
    for (const [id, state, want] of cases) {
        assert.deepEqual(toggleService(id, state), { domain: want.split('.')[0], service: want.split('.')[1] }, `${id} ${state}`);
    }
    hass = createFakeHass({ states: { 'lock.door': 'locked', 'button.ring': 'unknown' } });
    handler._executeAction({ action: 'toggle', entity: 'lock.door' }, hass, null);
    handler._executeAction({ action: 'toggle', entity: 'button.ring' }, hass, null);
    assert.deepEqual(hass.serviceCalls.map(c => `${c.domain}.${c.service}`), ['lock.unlock', 'button.press']);
});

test('call-service / perform-action: service or perform_action; the target goes separately, as Home Assistant passes it', () => {
    handler._executeAction({ action: 'call-service', service: 'light.turn_on', service_data: { brightness: 10 } }, hass, null);
    handler._executeAction({
        action: 'perform-action', perform_action: 'climate.set_temperature',
        data: { temperature: 21 }, target: { entity_id: 'climate.lounge', exclude: { entity_id: ['climate.attic'] } },
    }, hass, null);
    handler._executeAction({ action: 'perform-action' }, hass, null); // missing service: ignored
    assert.deepEqual(hass.serviceCalls, [
        { domain: 'light', service: 'turn_on', data: { brightness: 10 }, target: undefined },
        { domain: 'climate', service: 'set_temperature', data: { temperature: 21 }, target: { entity_id: 'climate.lounge', exclude: { entity_id: ['climate.attic'] } } },
    ]);
});

test('perform-action: with both names set, Home Assistant\'s current ones win (perform_action, data)', () => {
    handler._executeAction({
        action: 'perform-action', perform_action: 'light.turn_on', service: 'light.turn_off',
        data: { brightness: 50 }, service_data: { brightness: 1 },
    }, hass, null);
    assert.deepEqual(hass.serviceCalls.map(({ domain, service, data }) => ({ domain, service, data })), [
        { domain: 'light', service: 'turn_on', data: { brightness: 50 } },
    ]);
});

test('fire-dom-event: an ll-custom event with the action config, as Home Assistant fires it (browser_mod)', () => {
    const el = fakeElement();
    const cfg = { action: 'fire-dom-event', browser_mod: { service: 'browser_mod.javascript', data: { code: '1' } } };
    handler._executeAction(cfg, hass, el);
    const [ev] = el.events;
    assert.equal(ev.type, 'll-custom');
    assert.deepEqual(ev.detail, cfg);
    assert.equal(ev.bubbles, true);
    assert.equal(ev.composed, true);
});

test('more-info: bubbling, composed hass-more-info event from the element', () => {
    const el = fakeElement();
    handler._executeAction({ action: 'more-info' }, hass, el, 'light.desk');
    const [ev] = el.events;
    assert.equal(ev.type, 'hass-more-info');
    assert.deepEqual(ev.detail, { entityId: 'light.desk' });
    assert.equal(ev.bubbles, true);
    assert.equal(ev.composed, true);
});

test('navigate: pushState then location-changed on window', () => {
    handler._executeAction({ action: 'navigate', navigation_path: '/lovelace/engineering' }, hass, null);
    assert.deepEqual(pushed, ['/lovelace/engineering']);
    assert.deepEqual(windowEvents.map(e => [e.type, e.detail]), [['location-changed', { replace: false }]]);
    handler._executeAction({ action: 'navigate' }, hass, null);
    assert.equal(pushed.length, 1);
});

test('url: opens a new tab', () => {
    handler._executeAction({ action: 'url', url_path: 'https://example.com' }, hass, null);
    handler._executeAction({ action: 'url' }, hass, null);
    assert.deepEqual(opened, [['https://example.com', '_blank']]);
});

test('assist: show-dialog for the voice command dialog with defaults', () => {
    const el = fakeElement();
    handler._executeAction({ action: 'assist' }, hass, el);
    handler._executeAction({ action: 'assist', pipeline_id: 'p1', start_listening: false }, hass, el);
    assert.deepEqual(el.events.map(e => [e.type, e.detail.dialogTag, e.detail.dialogParams]), [
        ['show-dialog', 'ha-voice-command-dialog', { pipeline_id: 'preferred', start_listening: true }],
        ['show-dialog', 'ha-voice-command-dialog', { pipeline_id: 'p1', start_listening: false }],
    ]);
});

test('none, unknown actions, and missing hass do nothing', () => {
    const el = fakeElement();
    handler._executeAction({ action: 'none' }, hass, el, 'light.desk');
    handler._executeAction({ action: 'warp' }, hass, el, 'light.desk');
    handler._executeAction({ action: 'toggle' }, null, el, 'light.desk');
    handler._executeAction(null, hass, el);
    assert.equal(hass.serviceCalls.length, 0);
    assert.equal(el.events.length, 0);
});

test('no tap sound for action: none; a real action still plays card_tap (D2 batch 5)', async () => {
    const { installJsdom } = await import('../helpers/jsdom-env.js');
    const env = installJsdom();
    const played = [];
    const prev = window.lcards;
    window.lcards = { core: { soundManager: { play: (e) => played.push(e) } } };
    try {
        for (const [tap, expected] of [[{ action: 'none' }, []], [{ action: 'more-info' }, ['card_tap']]]) {
            played.length = 0;
            const el = document.createElement('div');
            document.body.appendChild(el);
            const cleanup = handler.setupActions(el, { tap_action: tap }, hass, { entity: 'light.desk' });
            el.dispatchEvent(new window.Event('click'));
            await new Promise((r) => setTimeout(r, 20));
            assert.deepEqual(played, expected, JSON.stringify(tap));
            cleanup?.();
        }
    } finally {
        window.lcards = prev;
        env.restore();
    }
});

test('segment sounds: a toggle sounds by the off states (an open cover closes: toggle_off), none is silent', () => {
    const toggle = { action: 'toggle' };
    assert.equal(actionSoundEvent(toggle, 'open', 'card_tap'), 'toggle_off');
    assert.equal(actionSoundEvent(toggle, 'closed', 'card_tap'), 'toggle_on');
    assert.equal(actionSoundEvent(toggle, 'on', 'card_tap'), 'toggle_off');
    assert.equal(actionSoundEvent(toggle, undefined, 'card_tap'), 'card_tap');
    assert.equal(actionSoundEvent({ action: 'more-info' }, 'on', 'card_hold'), 'card_hold');
    assert.equal(actionSoundEvent({ action: 'none' }, 'on', 'card_tap'), null);
    assert.equal(actionSoundEvent(undefined, 'on', 'card_tap'), null);
});

test('navigate: navigation_replace replaces the history entry', () => {
    handler._executeAction({ action: 'navigate', navigation_path: '/lovelace/bridge', navigation_replace: true }, hass, null);
    assert.deepEqual(pushed, ['replace:/lovelace/bridge']);
    assert.deepEqual(windowEvents.map(e => [e.type, e.detail]), [['location-changed', { replace: true }]]);
});

test('confirmationApplies: true, an object, exemptions by user id', () => {
    hass = createFakeHass({ user: { id: 'u1' } });
    assert.equal(confirmationApplies({ action: 'toggle' }, hass), false);
    assert.equal(confirmationApplies({ action: 'toggle', confirmation: false }, hass), false);
    assert.equal(confirmationApplies({ action: 'toggle', confirmation: true }, hass), true);
    assert.equal(confirmationApplies({ action: 'toggle', confirmation: {} }, hass), true);
    assert.equal(confirmationApplies({ action: 'toggle', confirmation: { exemptions: [{ user: 'u2' }] } }, hass), true);
    assert.equal(confirmationApplies({ action: 'toggle', confirmation: { exemptions: [{ user: 'u1' }] } }, hass), false);
});

test('confirmationText: own text, else Home Assistant\'s question naming the action', async () => {
    const localize = (key, args) => key === 'ui.panel.lovelace.cards.actions.action_confirmation'
        ? `Are you sure you want to run action '${args.action}'?`
        : key === 'ui.panel.lovelace.editor.action-editor.actions.toggle' ? 'Toggle' : '';
    hass = { ...createFakeHass(), localize, services: { light: { turn_on: { name: 'Turn on' } } },
        loadBackendTranslation: async () => (key) => ({ 'component.light.title': 'Light' })[key] ?? '' };
    assert.equal(await confirmationText({ action: 'toggle', confirmation: { text: 'Sure?' } }, hass), 'Sure?');
    assert.equal(await confirmationText({ action: 'toggle', confirmation: true }, hass), "Are you sure you want to run action 'Toggle'?");
    assert.equal(await confirmationText({ action: 'perform-action', perform_action: 'light.turn_on', confirmation: true }, hass), "Are you sure you want to run action 'Light: Turn on'?");
    // An action Home Assistant has no label for: its type
    assert.equal(await confirmationText({ action: 'fly-to', confirmation: true }, hass), "Are you sure you want to run action 'fly-to'?");
    // No translations at all: the English question
    assert.equal(await confirmationText({ action: 'url', confirmation: true }, { localize: () => '' }), "Are you sure you want to run action 'url'?");
});

test('confirmation: asks first, runs only when confirmed; an exempt user is not asked', async () => {
    hass = createFakeHass({ states: { 'light.desk': 'on' }, user: { id: 'u1' } });
    const asked = [];
    let answer = false;
    handler.confirmDialog = async (opts) => { asked.push(opts); return answer; };
    const cfg = { action: 'toggle', entity: 'light.desk', confirmation: { title: 'Lights', confirm_text: 'Yes', dismiss_text: 'No' } };

    // cancelled: undefined, not false (false means denied: card_denied and on_denied)
    assert.equal(await handler._confirmThenRun(cfg, hass, fakeElement()), undefined);
    assert.equal(hass.serviceCalls.length, 0, 'cancel runs nothing');
    assert.equal(asked.length, 1);
    assert.equal(asked[0].title, 'Lights');
    assert.equal(asked[0].confirmText, 'Yes');
    assert.equal(asked[0].dismissText, 'No');
    assert.ok(windowEvents.some(e => e.type === 'haptic' && e.detail === 'warning'));

    answer = true;
    assert.equal(await handler._confirmThenRun(cfg, hass, fakeElement()), true);
    assert.equal(hass.serviceCalls.length, 1);
    assert.equal(hass.serviceCalls[0].service, 'turn_off');

    // _executeAction routes through the dialog; an exempt user goes straight through
    asked.length = 0;
    handler._executeAction({ ...cfg, confirmation: { exemptions: [{ user: 'u1' }] } }, hass, fakeElement());
    assert.equal(asked.length, 0);
    assert.equal(hass.serviceCalls.length, 2);
});

// 2026-12-11 review: haptics as Home Assistant's own action handling fires them, and
// a refused call is caught (it was an unhandled promise rejection).
const haptics = () => windowEvents.filter((e) => e.type === 'haptic').map((e) => e.detail);

test('toggle and perform-action fire the light haptic', async () => {
    handler.runAction({ action: 'toggle', entity: 'light.desk' }, hass, fakeElement());
    handler.runAction({ action: 'perform-action', perform_action: 'script.hello' }, hass, fakeElement());
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(haptics(), ['light', 'light']);
});

// Home Assistant's own hass.callService fires `failure` for a refused call: LCARdS
// adds none, or the Companion app vibrated twice.
test('a refused call is caught and fires no second failure haptic', async () => {
    const unhandled = [];
    const onUnhandled = (reason) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    hass.callService = async () => { throw new Error('not allowed'); };
    handler.runAction({ action: 'toggle', entity: 'light.desk' }, hass, fakeElement());
    await new Promise((resolve) => setTimeout(resolve, 20));
    process.off('unhandledRejection', onUnhandled);
    assert.deepEqual(haptics(), ['light']);
    assert.deepEqual(unhandled, []);
});

test('a toggle with no entity fires the failure haptic and calls nothing', () => {
    handler._handleToggle(hass, undefined);
    assert.deepEqual(haptics(), ['failure']);
    assert.equal(hass.serviceCalls.length, 0);
});

// Touch plan phase 2 (2026-12-11): an action that cannot run is denied. A toggle on an
// unavailable entity sends nothing; a perform-action always runs (it may wake a device).
test('denied: a toggle on an unavailable entity sends nothing and resolves false', async () => {
    hass = createFakeHass({ states: { 'light.gone': 'unavailable', 'light.desk': 'on' } });
    assert.equal(deniedBeforeRunning({ action: 'toggle', entity: 'light.gone' }, hass), true);
    assert.equal(deniedBeforeRunning({ action: 'toggle' }, hass, 'light.gone'), true);
    assert.equal(deniedBeforeRunning({ action: 'toggle', entity: 'light.desk' }, hass), false);
    assert.equal(deniedBeforeRunning({ action: 'perform-action', perform_action: 'light.turn_on' }, hass, 'light.gone'), false);
    assert.equal(await handler._executeAction({ action: 'toggle', entity: 'light.gone' }, hass, null), false);
    assert.equal(hass.serviceCalls.length, 0);
    // no haptic: nothing was sent, so nothing was refused
    assert.deepEqual(windowEvents.filter((e) => e.type === 'haptic'), []);
});

test('denied: a refused perform-action resolves false; an accepted one true', async () => {
    assert.equal(await handler._executeAction({ action: 'perform-action', perform_action: 'script.ok' }, hass, null), true);
    hass.callService = async () => { throw new Error('not allowed'); };
    assert.equal(await handler._executeAction({ action: 'perform-action', perform_action: 'script.no' }, hass, null), false);
    // other actions report nothing
    assert.equal(await handler._executeAction({ action: 'navigate', navigation_path: '/x' }, hass, null), undefined);
});

// 2026-12-20 (the user): the tap sound is instant, so only what the browser already
// knows skips it. A toggle on an entity Home Assistant does not have, and a
// perform-action it has not registered, are denied at once and send nothing.
test('denied before running: a missing entity and an unregistered action, from what the browser holds', async () => {
    hass = createFakeHass({ states: { 'light.desk': 'on', 'light.gone': 'unavailable' } });
    // a toggle: no entity, an unknown entity
    assert.equal(deniedBeforeRunning({ action: 'toggle' }, hass), true);
    assert.equal(deniedBeforeRunning({ action: 'toggle', entity: 'light.typo' }, hass), true);
    assert.equal(deniedBeforeRunning({ action: 'toggle', entity: 'light.desk' }, hass), false);
    // no states to read: not judged
    assert.equal(deniedBeforeRunning({ action: 'toggle', entity: 'light.typo' }, {}), false);
    assert.equal(await handler._executeAction({ action: 'toggle', entity: 'light.typo' }, hass, null), false);
    assert.equal(hass.serviceCalls.length, 0);
    assert.deepEqual(haptics(), ['failure']);

    // a perform-action: judged only against a registry that has loaded
    const call = { action: 'perform-action', perform_action: 'light.turn_onn' };
    assert.equal(deniedBeforeRunning(call, hass), false);
    hass.services = { light: { turn_on: {}, turn_off: {} }, script: { bedtime: {} } };
    assert.equal(deniedBeforeRunning(call, hass), true);
    assert.equal(deniedBeforeRunning({ action: 'perform-action', perform_action: 'nope.turn_on' }, hass), true);
    assert.equal(deniedBeforeRunning({ action: 'call-service', service: 'light.turn_off' }, hass), false);
    assert.equal(deniedBeforeRunning({ action: 'perform-action', perform_action: 'script.bedtime' }, hass), false);
    assert.equal(deniedBeforeRunning({ action: 'perform-action' }, hass), true);
    // a name that is not a plain domain.action (a template) is left to Home Assistant
    assert.equal(deniedBeforeRunning({ action: 'perform-action', perform_action: '[[[ return "light.turn_on" ]]]' }, hass), false);
    // an unavailable target still runs: the call may wake the device
    assert.equal(deniedBeforeRunning({ action: 'perform-action', perform_action: 'light.turn_on', target: { entity_id: 'light.gone' } }, hass), false);
    // other actions are never denied here
    assert.equal(deniedBeforeRunning({ action: 'navigate', navigation_path: '/x' }, hass), false);
    assert.equal(deniedBeforeRunning({ action: 'more-info' }, hass), false);

    hass.serviceCalls.length = 0;
    assert.equal(await handler._executeAction(call, hass, null), false);
    assert.equal(hass.serviceCalls.length, 0);
    assert.equal(await handler._executeAction({ action: 'perform-action', perform_action: 'light.turn_on', target: { entity_id: 'light.desk' } }, hass, null), true);
    assert.equal(hass.serviceCalls.length, 1);
});
