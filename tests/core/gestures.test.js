/**
 * The gesture module (src/base/gestures.js): press, release, tap, double tap, hold
 * and hover on Pointer Events, for every LCARdS card (2026-12-11 touch review).
 */
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { attachGestures } from '../../src/base/gestures.js';

/** An element that dispatches like the DOM: target first, the `inner` child bubbles to it. */
function fakeElement() {
    const el = new EventTarget();
    const inner = new EventTarget();
    // inner's events reach el (bubbling or capture alike for these tests)
    const dispatchInner = inner.dispatchEvent.bind(inner);
    inner.dispatchEvent = (ev) => {
        dispatchInner(ev);
        if (ev.bubbles || ev.type === 'pointerleave') el.dispatchEvent(retarget(ev, inner));
        return true;
    };
    return { el, inner };
}
/** The same event with its target kept as the inner element (EventTarget resets it). */
function retarget(ev, target) {
    const copy = new Event(ev.type, { bubbles: ev.bubbles, cancelable: true });
    for (const k of ['pointerId', 'pointerType', 'button', 'isPrimary', 'clientX', 'clientY']) copy[k] = ev[k];
    Object.defineProperty(copy, 'target', { value: target });
    return copy;
}
/** A pointer event (node has no PointerEvent). */
function pointer(type, { id = 1, kind = 'mouse', x = 0, y = 0, button = 0 } = {}) {
    const bubbles = !['pointerenter', 'pointerleave'].includes(type);
    const ev = new Event(type, { bubbles, cancelable: true });
    Object.assign(ev, { pointerId: id, pointerType: kind, button, isPrimary: true, clientX: x, clientY: y });
    return ev;
}
const click = () => new Event('click', { bubbles: true, cancelable: true });

/** Record every handler call. */
function recorder() {
    /** @type {string[]} */
    const calls = [];
    const h = (name) => (info) => calls.push(name + (info?.cancelled ? ':cancelled' : ''));
    return {
        calls,
        handlers: {
            onPress: h('press'), onRelease: h('release'), onTap: h('tap'), onDoubleTap: h('double'),
            onHold: h('hold'), onHoverStart: h('hover'), onHoverEnd: h('leave')
        }
    };
}

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
afterEach(() => mock.timers.reset());

test('a tap: press, release, tap', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    delete handlers.onDoubleTap;
    attachGestures(el, handlers);
    el.dispatchEvent(pointer('pointerdown'));
    el.dispatchEvent(pointer('pointerup'));
    el.dispatchEvent(click());
    assert.deepEqual(calls, ['press', 'release', 'tap']);
});

test('a handled click is stopped and its default prevented', () => {
    const { el } = fakeElement();
    attachGestures(el, { onTap: () => {} });
    const ev = click();
    el.dispatchEvent(ev);
    assert.equal(ev.defaultPrevented, true);
});

test('with a double-tap handler, a single tap waits for the window', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onTap: handlers.onTap, onDoubleTap: handlers.onDoubleTap });
    el.dispatchEvent(click());
    assert.deepEqual(calls, []);
    mock.timers.tick(299);
    assert.deepEqual(calls, []);
    mock.timers.tick(1);
    assert.deepEqual(calls, ['tap']);
});

test('two taps within the window are a double tap, and no single tap', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onTap: handlers.onTap, onDoubleTap: handlers.onDoubleTap });
    el.dispatchEvent(click());
    mock.timers.tick(150);
    el.dispatchEvent(click());
    mock.timers.tick(1000);
    assert.deepEqual(calls, ['double']);
});

test('a hold runs once after holdMs, and the click ending it is no tap', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    delete handlers.onDoubleTap;
    attachGestures(el, handlers);
    el.dispatchEvent(pointer('pointerdown'));
    mock.timers.tick(499);
    assert.deepEqual(calls, ['press']);
    mock.timers.tick(2000);
    assert.deepEqual(calls, ['press', 'hold']);
    el.dispatchEvent(pointer('pointerup'));
    const ev = click();
    el.dispatchEvent(ev);
    assert.equal(ev.defaultPrevented, true);
    assert.deepEqual(calls, ['press', 'hold', 'release']);
});

test('after a hold with no click (Android), the next tap still runs', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onTap: handlers.onTap, onHold: handlers.onHold });
    el.dispatchEvent(pointer('pointerdown'));
    mock.timers.tick(600);
    el.dispatchEvent(pointer('pointerup'));
    // no click; a keyboard or late click long after
    mock.timers.tick(1000);
    el.dispatchEvent(click());
    assert.deepEqual(calls, ['hold', 'tap']);
});

test('a hold set with holdMs, and a press released early is a tap', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onTap: handlers.onTap, onHold: handlers.onHold }, { holdMs: 800 });
    el.dispatchEvent(pointer('pointerdown'));
    mock.timers.tick(700);
    el.dispatchEvent(pointer('pointerup'));
    el.dispatchEvent(click());
    mock.timers.tick(1000);
    assert.deepEqual(calls, ['tap']);
});

test('a press that moves past the tolerance drops its hold', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onHold: handlers.onHold }, { moveTolerance: 10 });
    el.dispatchEvent(pointer('pointerdown', { x: 0, y: 0 }));
    el.dispatchEvent(pointer('pointermove', { x: 6, y: 6 }));   // 8.5 px: still a press
    mock.timers.tick(100);
    el.dispatchEvent(pointer('pointermove', { x: 12, y: 0 }));
    mock.timers.tick(1000);
    assert.deepEqual(calls, []);
});

test('a cancelled pointer (a scroll took it) ends the press as cancelled, no hold', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, handlers);
    el.dispatchEvent(pointer('pointerdown', { kind: 'touch' }));
    el.dispatchEvent(pointer('pointercancel', { kind: 'touch' }));
    mock.timers.tick(1000);
    assert.deepEqual(calls, ['press', 'release:cancelled']);
});

test('leaving the element ends the press; leaving a shape inside it does not', () => {
    const { el, inner } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onPress: handlers.onPress, onRelease: handlers.onRelease, onHold: handlers.onHold }, { capture: true });
    el.dispatchEvent(pointer('pointerdown'));
    inner.dispatchEvent(pointer('pointerleave'));
    mock.timers.tick(600);
    assert.deepEqual(calls, ['press', 'hold']);
    el.dispatchEvent(pointer('pointerleave'));
    assert.deepEqual(calls, ['press', 'hold', 'release:cancelled']);
});

test('hover: a mouse or pen hovers, a touch never does', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onHoverStart: handlers.onHoverStart, onHoverEnd: handlers.onHoverEnd });
    el.dispatchEvent(pointer('pointerenter', { kind: 'touch' }));
    el.dispatchEvent(pointer('pointerleave', { kind: 'touch' }));
    assert.deepEqual(calls, []);
    el.dispatchEvent(pointer('pointerenter', { kind: 'mouse' }));
    el.dispatchEvent(pointer('pointerleave', { kind: 'mouse' }));
    el.dispatchEvent(pointer('pointerenter', { kind: 'pen' }));
    assert.deepEqual(calls, ['hover', 'leave', 'hover']);
});

test('a right click is no press', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onPress: handlers.onPress, onHold: handlers.onHold });
    el.dispatchEvent(pointer('pointerdown', { button: 2 }));
    mock.timers.tick(1000);
    assert.deepEqual(calls, []);
});

test('ignore: a press or click on an ignored target runs nothing and is not stopped', () => {
    const { el, inner } = fakeElement();
    const { calls, handlers } = recorder();
    attachGestures(el, { onPress: handlers.onPress, onHold: handlers.onHold, onTap: handlers.onTap },
        { ignore: (t) => t === inner });
    inner.dispatchEvent(pointer('pointerdown'));
    mock.timers.tick(1000);
    const ev = click();
    inner.dispatchEvent(ev);
    assert.deepEqual(calls, []);
    assert.equal(ev.defaultPrevented, false);
});

test('cleanup removes every listener and clears the timers', () => {
    const { el } = fakeElement();
    const { calls, handlers } = recorder();
    const cleanup = attachGestures(el, handlers);
    el.dispatchEvent(pointer('pointerdown'));
    el.dispatchEvent(click());
    cleanup();
    mock.timers.tick(1000);
    el.dispatchEvent(pointer('pointerdown'));
    el.dispatchEvent(pointer('pointerenter'));
    el.dispatchEvent(click());
    assert.deepEqual(calls, ['press']);
});

test('hold to repeat: again every repeatMs while held, stopped by the release', () => {
    const { el } = fakeElement();
    /** @type {string[]} */
    const calls = [];
    attachGestures(el, {
        onHold: () => calls.push('hold'),
        onHoldRepeat: ({ count }) => calls.push(`repeat ${count}`)
    }, { holdMs: 500, repeatMs: 200 });
    el.dispatchEvent(pointer('pointerdown'));
    mock.timers.tick(500);
    mock.timers.tick(200);
    mock.timers.tick(200);
    assert.deepEqual(calls, ['hold', 'repeat 1', 'repeat 2']);
    el.dispatchEvent(pointer('pointerup'));
    mock.timers.tick(2000);
    assert.deepEqual(calls, ['hold', 'repeat 1', 'repeat 2']);
});

test('hold to repeat: repeatLimit caps the runs of one press, the hold included', () => {
    const { el } = fakeElement();
    /** @type {string[]} */
    const calls = [];
    attachGestures(el, {
        onHold: () => calls.push('hold'),
        onHoldRepeat: ({ count }) => calls.push(`repeat ${count}`)
    }, { holdMs: 500, repeatMs: 100, repeatLimit: 3 });
    el.dispatchEvent(pointer('pointerdown'));
    for (let i = 0; i < 20; i++) mock.timers.tick(100);
    assert.deepEqual(calls, ['hold', 'repeat 1', 'repeat 2']);
});

test('hold to repeat: leaving the element stops it; moving within does not', () => {
    const { el } = fakeElement();
    /** @type {string[]} */
    const calls = [];
    attachGestures(el, {
        onHold: () => calls.push('hold'),
        onHoldRepeat: ({ count }) => calls.push(`repeat ${count}`)
    }, { holdMs: 500, repeatMs: 100 });
    el.dispatchEvent(pointer('pointerdown', { x: 0, y: 0 }));
    mock.timers.tick(500);
    el.dispatchEvent(pointer('pointermove', { x: 40, y: 0 }));
    mock.timers.tick(100);
    el.dispatchEvent(pointer('pointerleave'));
    mock.timers.tick(1000);
    assert.deepEqual(calls, ['hold', 'repeat 1']);
});

test('gestureTiming: the action keys, clamped, with the defaults when left out', async () => {
    const { gestureTiming } = await import('../../src/base/gestures.js');
    assert.deepEqual(gestureTiming({}), { holdMs: 500, doubleTapMs: 300, repeatMs: 0, repeatLimit: 0 });
    assert.deepEqual(gestureTiming({ hold_action: { action: 'none', hold_time: 800, repeat: 250, repeat_limit: 10 }, double_tap_action: { action: 'none', window: 450 } }),
        { holdMs: 800, doubleTapMs: 450, repeatMs: 250, repeatLimit: 10 });
    assert.deepEqual(gestureTiming({ hold_action: { hold_time: 10, repeat: 5, repeat_limit: 0 }, double_tap_action: { window: 99999 } }),
        { holdMs: 100, doubleTapMs: 1000, repeatMs: 100, repeatLimit: 0 });
});
