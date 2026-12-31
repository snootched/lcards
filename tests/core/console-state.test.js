/**
 * ConsoleStateService (src/core/services/ConsoleStateService.js): values in memory,
 * saved after a quiet time, changes from elsewhere, and a page's own unsaved write
 * winning over an older change (a slider drag never jumps back).
 */
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { ConsoleStateService, SAVE_DELAY, isConsoleId, isConsoleKey } from '../../src/core/services/ConsoleStateService.js';

const DECLARATION = {
    scope: 'device',
    keys: {
        field: { type: 'string', default: null, saved: true },
        'layer.clouds.on': { type: 'boolean', default: true, saved: true },
        'layer.clouds.opacity': { type: 'number', default: 0.5, saved: true },
        'time.offset_h': { type: 'number', default: 0, saved: false },
    },
};

/** A service on a scripted connection. `capable: false` is a Home Assistant without console state. */
function make({ capable = true } = {}) {
    /** @type {any[]} */
    const sent = [];
    /** @type {Map<string, (m: any) => void>} */
    const feeds = new Map();
    const connection = {
        subscribeMessage: async (/** @type {(m: any) => void} */ onMessage, /** @type {any} */ msg) => { feeds.set(msg.console, onMessage); sent.push(msg); return () => feeds.delete(msg.console); },
        sendMessagePromise: async (/** @type {any} */ msg) => { sent.push(msg); return { console: msg.console, scope: 'device' }; },
    };
    const integration = { available: true, capabilities: new Set(capable ? ['console_state'] : []), onReady: async () => {} };
    const service = new ConsoleStateService({ integration: () => integration, deviceId: () => 'device-1', connection: () => connection });
    service.updateHass({ connection });
    const settle = () => new Promise((r) => setImmediate(r));
    return { service, sent, feeds, settle, sets: () => sent.filter((m) => m.type === 'lcards/console/set') };
}

test('names', () => {
    assert.ok(isConsoleId('weather') && !isConsoleId('Weather') && !isConsoleId(''));
    assert.ok(isConsoleKey('layer.clouds.on') && !isConsoleKey('a b') && !isConsoleKey(5));
});

test('before the first answer a key has no value; the snapshot brings stored values and declared defaults', async () => {
    const { service, feeds, sent, settle } = make();
    /** @type {string[][]} */
    const heard = [];
    service.subscribe('weather', ['field', 'layer.clouds.on'], (keys) => heard.push(keys));
    assert.equal(service.get('weather', 'layer.clouds.on'), undefined);
    assert.equal(service.isLoaded('weather'), false);
    await settle();
    assert.deepEqual(sent[0], { type: 'lcards/console/subscribe', console: 'weather', device_id: 'device-1' });

    feeds.get('weather')?.({ type: 'snapshot', console: 'weather', scope: 'device', declaration: DECLARATION, values: { field: 'clouds' } });
    assert.equal(service.isLoaded('weather'), true);
    assert.equal(service.get('weather', 'field'), 'clouds');
    assert.equal(service.get('weather', 'layer.clouds.on'), true, 'the declared default');
    assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.5);
    assert.equal(service.get('weather', 'nothing'), undefined);
    assert.equal(service.scopeOf('weather'), 'device');
    assert.equal(heard.length, 1);
    assert.deepEqual(heard[0].sort(), ['field', 'layer.clouds.on']);
});

test('a write is in memory at once and saved once after the quiet time', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', null, (keys) => heard.push(keys));
        await settle();
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        heard.length = 0;

        for (const v of [0.1, 0.2, 0.3]) {
            service.set('weather', { 'layer.clouds.opacity': v });
            mock.timers.tick(SAVE_DELAY - 100);
        }
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.3);
        assert.deepEqual(heard, [['layer.clouds.opacity'], ['layer.clouds.opacity'], ['layer.clouds.opacity']]);
        assert.equal(sets().length, 0, 'nothing is sent while the value keeps moving');
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.equal(sets().length, 1);
        assert.deepEqual(sets()[0].values, { 'layer.clouds.opacity': 0.3 });
        assert.equal(sets()[0].origin, service.origin);
        assert.equal(sets()[0].device_id, 'device-1');

        // the same value again tells nobody
        heard.length = 0;
        service.set('weather', { 'layer.clouds.opacity': 0.3 });
        assert.deepEqual(heard, []);
    } finally {
        mock.timers.reset();
    }
});

test('an unsaved key reaches subscribers and is never sent', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', ['time.offset_h'], (keys) => heard.push(keys));
        await settle();
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        heard.length = 0;
        service.set('weather', { 'time.offset_h': -24 });
        assert.equal(service.get('weather', 'time.offset_h'), -24);
        assert.deepEqual(heard, [['time.offset_h']]);
        mock.timers.tick(SAVE_DELAY * 2);
        await settle();
        assert.equal(sets().length, 0);
        // a new snapshot (a reconnect) does not throw the page's unsaved value away
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        assert.equal(service.get('weather', 'time.offset_h'), -24);
    } finally {
        mock.timers.reset();
    }
});

test('a change from elsewhere is taken; this page\'s own echo and a change under an unsaved write are not', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', null, (keys) => heard.push(keys));
        await settle();
        const feed = /** @type {(m: any) => void} */ (feeds.get('weather'));
        feed({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        heard.length = 0;

        feed({ type: 'change', values: { field: 'rain' }, origin: 'another-tab', seq: 4 });
        assert.equal(service.get('weather', 'field'), 'rain');
        assert.deepEqual(heard, [['field']]);

        // a drag: the page writes 0.8; the server still echoes this page's older 0.2, and
        // another device's 0.4 arrives before the 0.8 is saved
        service.set('weather', { 'layer.clouds.opacity': 0.8 });
        feed({ type: 'change', values: { 'layer.clouds.opacity': 0.2 }, origin: service.origin, seq: 1 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.8, 'its own echo');
        feed({ type: 'change', values: { 'layer.clouds.opacity': 0.4 }, origin: 'another-device', seq: 9 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.8, 'the unsaved write wins: it is newer and on its way');
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.deepEqual(sets().at(-1).values, { 'layer.clouds.opacity': 0.8 });
        // once saved, a change from elsewhere is taken again
        feed({ type: 'change', values: { 'layer.clouds.opacity': 0.4 }, origin: 'another-device', seq: 10 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.4);

        // a removal returns the key to its default
        feed({ type: 'change', values: { 'layer.clouds.opacity': null }, origin: 'another-device', seq: 11 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.5);
    } finally {
        mock.timers.reset();
    }
});

test('null removes a key here too, and is sent as null', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        service.subscribe('weather', null, () => {});
        await settle();
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: { field: 'clouds' } });
        service.set('weather', { field: null });
        assert.equal(service.get('weather', 'field'), undefined);
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.deepEqual(sets()[0].values, { field: null });
        // a snapshot that still holds the old value (it raced the save) does not bring it back
        service.set('weather', { field: null });
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: { field: 'clouds' } });
        assert.equal(service.get('weather', 'field'), undefined);
    } finally {
        mock.timers.reset();
    }
});

test('a new declaration changes the defaults subscribers see', async () => {
    const { service, feeds, settle } = make();
    /** @type {string[][]} */
    const heard = [];
    service.subscribe('weather', null, (keys) => heard.push(keys));
    await settle();
    const feed = /** @type {(m: any) => void} */ (feeds.get('weather'));
    feed({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
    heard.length = 0;
    feed({ type: 'snapshot', scope: 'shared', declaration: { scope: 'shared', keys: { ...DECLARATION.keys, 'layer.clouds.on': { type: 'boolean', default: false, saved: true } } }, values: {} });
    assert.equal(service.get('weather', 'layer.clouds.on'), false);
    assert.equal(service.scopeOf('weather'), 'shared');
    assert.deepEqual(heard, [['layer.clouds.on']]);
});

test('without the capability the console works in memory only', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, sent, settle } = make({ capable: false });
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', ['field'], (keys) => heard.push(keys));
        await settle();
        assert.equal(service.isLoaded('weather'), true);
        service.set('weather', { field: 'clouds' });
        assert.equal(service.get('weather', 'field'), 'clouds');
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.deepEqual(sent, [], 'nothing is sent to a Home Assistant that would refuse it');
        assert.ok(heard.some((k) => k.includes('field')));
    } finally {
        mock.timers.reset();
    }
});

test('a bad console id or key writes nothing', () => {
    const { service } = make();
    assert.equal(service.set('Weather', { a: 1 }), false);
    assert.equal(service.set('weather', { 'Bad Key': 1 }), false);
    assert.equal(service.set('weather', {}), false);
    assert.equal(service.get('weather', 'a'), undefined);
});

test('an unsubscribed listener hears nothing more', async () => {
    const { service } = make();
    let count = 0;
    const off = service.subscribe('weather', ['field'], () => { count++; });
    service.set('weather', { field: 'a' });
    off();
    service.set('weather', { field: 'b' });
    assert.equal(count, 1);
});

test('play: the key steps on a timer to the end of its range; a write from anything else stops it', async () => {
    const { service, settle, sets } = make({ capable: false });
    await settle();
    mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
    try {
        /** @type {string[]} */
        const heard = [];
        service.subscribe('weather', null, (keys) => heard.push(...keys));
        const options = { step: 2, interval: 250, min: -4, max: 6, start: 0 };
        assert.equal(service.play('weather', 'time.offset_h', options, 'toggle'), true);
        assert.equal(service.isPlaying('weather', 'time.offset_h'), true);
        assert.equal(service.get('weather', 'time.offset_h.playing'), true, 'a flag for the button\'s look');
        assert.equal(service.get('weather', 'time.offset_h'), undefined, 'nothing moves before the first step');
        mock.timers.tick(250);
        assert.equal(service.get('weather', 'time.offset_h'), 2, 'from the default');
        mock.timers.tick(250);
        assert.equal(service.get('weather', 'time.offset_h'), 4);
        // the end of the range: it lands on max and stops
        mock.timers.tick(250);
        assert.equal(service.get('weather', 'time.offset_h'), 6);
        assert.equal(service.isPlaying('weather', 'time.offset_h'), false);
        assert.equal(service.get('weather', 'time.offset_h.playing'), false);
        mock.timers.tick(1000);
        assert.equal(service.get('weather', 'time.offset_h'), 6, 'no more steps');
        assert.ok(heard.includes('time.offset_h') && heard.includes('time.offset_h.playing'));

        // started at the end, it starts over from the other end
        assert.equal(service.play('weather', 'time.offset_h', options, true), true);
        assert.equal(service.get('weather', 'time.offset_h'), -4);
        mock.timers.tick(250);
        assert.equal(service.get('weather', 'time.offset_h'), -2);
        // a touch: the slider writes the key, and play stops where the hand put it
        service.set('weather', { 'time.offset_h': 1 });
        assert.equal(service.isPlaying('weather', 'time.offset_h'), false);
        assert.equal(service.get('weather', 'time.offset_h.playing'), false);
        mock.timers.tick(1000);
        assert.equal(service.get('weather', 'time.offset_h'), 1);

        // toggle stops a running play; false stops; a write to another key does not
        service.play('weather', 'time.offset_h', options, 'toggle');
        service.set('weather', { field: 'air_temperature' });
        assert.equal(service.isPlaying('weather', 'time.offset_h'), true);
        assert.equal(service.play('weather', 'time.offset_h', options, 'toggle'), false);
        assert.equal(service.isPlaying('weather', 'time.offset_h'), false);
        service.play('weather', 'time.offset_h', options, true);
        assert.equal(service.play('weather', 'time.offset_h', options, false), false);
        // a bad name plays nothing
        assert.equal(service.play('Weather', 'time.offset_h', options), false);
        assert.equal(service.play('weather', 'k'.repeat(60), options), false, 'no room for the .playing flag');
        void sets;
    } finally {
        mock.timers.reset();
    }
});

test('play: <key>.rate sets its speed and <key>.loop starts it over at the end, both read while it plays', async () => {
    const { service, settle } = make({ capable: false });
    await settle();
    mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
    try {
        const options = { step: 1, interval: 250, min: 0, max: 3, start: 0 };
        // two units a second: a step every half second, whatever the action's interval says
        service.set('weather', { 'time.offset_h.rate': 2 });
        service.play('weather', 'time.offset_h', options, true);
        mock.timers.tick(250);
        assert.equal(service.get('weather', 'time.offset_h'), undefined);
        mock.timers.tick(250);
        assert.equal(service.get('weather', 'time.offset_h'), 1);
        // changed while it plays: ten a second from the next step on (never faster than a step every 50 ms)
        service.set('weather', { 'time.offset_h.rate': 10 });
        assert.equal(service.isPlaying('weather', 'time.offset_h'), true, 'a write to the rate does not stop the play');
        mock.timers.tick(500);
        assert.equal(service.get('weather', 'time.offset_h'), 2);
        mock.timers.tick(100);
        assert.equal(service.get('weather', 'time.offset_h'), 3);
        // the end, without loop: it stops
        assert.equal(service.isPlaying('weather', 'time.offset_h'), false);
        // with loop: the end shows for a step, then it starts over from the other end and goes on
        service.set('weather', { 'time.offset_h.loop': true, 'time.offset_h': 2 });
        service.play('weather', 'time.offset_h', options, true);
        mock.timers.tick(100);
        assert.equal(service.get('weather', 'time.offset_h'), 3);
        assert.equal(service.isPlaying('weather', 'time.offset_h'), true);
        mock.timers.tick(100);
        assert.equal(service.get('weather', 'time.offset_h'), 0);
        mock.timers.tick(100);
        assert.equal(service.get('weather', 'time.offset_h'), 1);
        // loop switched off while it plays: it stops at the next end
        service.set('weather', { 'time.offset_h.loop': false });
        mock.timers.tick(100);
        mock.timers.tick(100);
        assert.equal(service.get('weather', 'time.offset_h'), 3);
        assert.equal(service.isPlaying('weather', 'time.offset_h'), false);
        // no rate (the key has no value): the action's own interval
        service.set('weather', { 'time.offset_h.rate': null, 'time.offset_h': 0 });
        service.play('weather', 'time.offset_h', options, true);
        mock.timers.tick(249);
        assert.equal(service.get('weather', 'time.offset_h'), 0);
        mock.timers.tick(1);
        assert.equal(service.get('weather', 'time.offset_h'), 1);
        service.stop('weather', 'time.offset_h');
    } finally {
        mock.timers.reset();
    }
});

test('play: a page that takes longer to show a step than the step lasts skips steps, so the rate stays true', async () => {
    const { service, settle } = make({ capable: false });
    await settle();
    mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
    try {
        const started = Date.now();
        // twelve hours a second, on a page that is busy for 300 ms after each step
        service.set('weather', { 'time.offset_h.rate': 12 });
        let shown = 0, busy = 300;
        service.subscribe('weather', ['time.offset_h'], () => { shown += 1; mock.timers.setTime(Date.now() + busy); });
        service.play('weather', 'time.offset_h', { step: 1, interval: 250, min: 0, max: 500, start: 0 }, true);
        while (Date.now() - started < 5000) mock.timers.tick(10);
        const seconds = (Date.now() - started) / 1000, at = service.get('weather', 'time.offset_h');
        assert.ok(Math.abs(at - seconds * 12) < 7, `${at} hours in ${seconds} s`);
        assert.ok(shown < 20, `${shown} steps shown`);
        // a page that slept for a minute goes on from where it was, it does not leap a minute ahead
        busy = 0;
        mock.timers.setTime(Date.now() + 60_000);
        mock.timers.tick(100);
        const woke = service.get('weather', 'time.offset_h');
        assert.ok(woke - at <= 12 * 2 + 14, `${woke - at} hours at once`);
    } finally {
        mock.timers.reset();
    }
});

test('play: the playing flag is never saved', async () => {
    const { service, feeds, settle, sets } = make();
    service.subscribe('weather', null, () => {});
    await settle();
    feeds.get('weather')?.({ type: 'snapshot', console: 'weather', scope: 'device', declaration: DECLARATION, values: {} });
    mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
    try {
        service.play('weather', 'layer.clouds.opacity', { step: 0.1, interval: 100, max: 1 }, true);
        mock.timers.tick(100);
        service.stop('weather', 'layer.clouds.opacity');
        mock.timers.tick(SAVE_DELAY + 10);
        const saved = Object.assign({}, ...sets().map((m) => m.values));
        assert.ok('layer.clouds.opacity' in saved, 'the played key is saved like any write');
        assert.ok(!Object.keys(saved).some((k) => k.endsWith('.playing')), JSON.stringify(saved));
    } finally {
        mock.timers.reset();
    }
});

test('a local write stays on the page: never sent, never replaced from elsewhere', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', null, (keys) => heard.push(keys));
        await settle();
        const feed = /** @type {(m: any) => void} */ (feeds.get('weather'));
        feed({ type: 'snapshot', scope: 'shared', declaration: null, values: { field: 'clouds' } });
        heard.length = 0;
        const long = 'Snow squalls are expected. '.repeat(60);
        // (a write of the same key that was still waiting to be saved is taken back)
        service.set('weather', { 'alert.id': 'old' });
        service.set('weather', { 'alert.id': 'tor.SSV', 'alert.text': long }, { local: true });
        service.set('weather', { field: 'wind' });
        assert.equal(service.get('weather', 'alert.text'), long);
        assert.deepEqual(heard.at(-2), ['alert.id', 'alert.text']);
        mock.timers.tick(SAVE_DELAY * 2);
        await settle();
        assert.deepEqual(sets().map((m) => m.values), [{ field: 'wind' }], 'the rest of the console is saved as ever');

        // another display's tap (an older page, an automation) and a reconnect leave it alone
        feed({ type: 'change', values: { 'alert.id': 'other', field: 'rain' }, origin: 'p-other', seq: 1 });
        assert.equal(service.get('weather', 'alert.id'), 'tor.SSV');
        assert.equal(service.get('weather', 'field'), 'rain');
        feed({ type: 'snapshot', scope: 'shared', declaration: null, values: { 'alert.id': 'saved long ago' } });
        assert.equal(service.get('weather', 'alert.id'), 'tor.SSV');

        // a key once local stays local for any writer (a close button clears it), and stays cleared
        service.set('weather', { 'alert.id': null, 'alert.text': null });
        assert.equal(service.get('weather', 'alert.id'), undefined);
        mock.timers.tick(SAVE_DELAY * 2);
        await settle();
        assert.equal(sets().length, 1);
        feed({ type: 'snapshot', scope: 'shared', declaration: null, values: { 'alert.id': 'saved long ago' } });
        assert.equal(service.get('weather', 'alert.id'), undefined);
    } finally {
        mock.timers.reset();
    }
});

test('a control that writes a key the value it has: nothing changed, and who asked for it hears of the tap', async () => {
    const { service } = make();
    /** @type {string[][]} */ const changed = [], same = [];
    service.subscribe('weather', ['view.level'], (keys) => changed.push(keys));
    const stop = service.onSame('weather', ['view.level', 'place.point'], (keys) => same.push(keys));
    service.set('weather', { 'view.level': 1, 'place.point': 'a' });
    assert.deepEqual([changed, same], [[['view.level']], []]);
    service.set('weather', { 'view.level': 1, other: 2 });
    assert.deepEqual([changed.length, same], [1, [['view.level']]]);
    // (what a card writes on its page is no tap, nor is a key that stays without a value)
    service.set('weather', { 'view.level': 1 }, { local: true });
    service.set('weather', { 'tracker.point': null, 'place.point': 'b' });
    assert.equal(same.length, 1);
    stop();
    service.set('weather', { 'view.level': 1 });
    assert.equal(same.length, 1);
});
