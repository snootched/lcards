/**
 * K4 (2026-11-29, tablet lab bug 2): a lost WebGL context marked WebGL broken
 * for the page, so astrometrics showed "3D view unavailable" and backgrounds
 * stayed on Canvas2D until a reload. A loss now retries (1, 3, 10 s) and fires
 * lcards:webgl-restored; three losses within two minutes mean broken.
 */
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { webglAvailable, webglLost, markWebGLLost, WEBGL_RESTORED_EVENT, _setWebGLAvailableForTests } from '../../src/core/packs/backgrounds/webgl/webgl-support.js';

let probeWorks = true;
let restored = 0;
const saved = {};
const onRestored = () => { restored++; };

beforeEach(() => {
    probeWorks = true;
    restored = 0;
    saved.doc = globalThis.document;
    saved.gl2 = globalThis.WebGL2RenderingContext;
    globalThis.WebGL2RenderingContext = /** @type {any} */ (class {});
    globalThis.document = /** @type {any} */ ({
        createElement: () => ({ getContext: () => (probeWorks ? { isContextLost: () => false, getExtension: () => ({ loseContext() {} }) } : null) }),
    });
    const events = new EventTarget();
    saved.win = { add: window.addEventListener, remove: window.removeEventListener, dispatch: window.dispatchEvent };
    window.addEventListener = events.addEventListener.bind(events);
    window.removeEventListener = events.removeEventListener.bind(events);
    window.dispatchEvent = events.dispatchEvent.bind(events);
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    _setWebGLAvailableForTests(null);
    window.addEventListener(WEBGL_RESTORED_EVENT, onRestored);
});
afterEach(() => {
    window.removeEventListener(WEBGL_RESTORED_EVENT, onRestored);
    _setWebGLAvailableForTests(null);
    mock.timers.reset();
    globalThis.document = saved.doc;
    globalThis.WebGL2RenderingContext = saved.gl2;
    window.addEventListener = saved.win.add;
    window.removeEventListener = saved.win.remove;
    window.dispatchEvent = saved.win.dispatch;
});

test('a loss falls back, then a working context after 1 s restores WebGL', () => {
    assert.equal(webglAvailable(), true);
    markWebGLLost();
    assert.equal(webglAvailable(), false, 'fallbacks while lost');
    assert.equal(webglLost(), true);
    mock.timers.tick(999);
    assert.equal(restored, 0);
    mock.timers.tick(1);
    assert.equal(restored, 1, 'lcards:webgl-restored fired');
    assert.equal(webglAvailable(), true);
    assert.equal(webglLost(), false);
});

test('retries at 1, 3 and 10 s; WebGL is broken when none works', () => {
    webglAvailable();
    probeWorks = false;
    markWebGLLost();
    mock.timers.tick(1000);
    mock.timers.tick(3000);
    assert.equal(webglLost(), true, 'still waiting after two failed tries');
    probeWorks = true;
    mock.timers.tick(10000);
    assert.equal(restored, 1, 'the third try works');

    probeWorks = false;
    markWebGLLost();
    mock.timers.tick(1000);
    mock.timers.tick(3000);
    mock.timers.tick(10000);
    assert.equal(webglLost(), false);
    assert.equal(webglAvailable(), false, 'broken after three failed tries');
});

test('three losses within two minutes mark WebGL broken', () => {
    webglAvailable();
    for (let i = 0; i < 2; i++) {
        markWebGLLost();
        mock.timers.tick(1000);
    }
    assert.equal(restored, 2);
    markWebGLLost();
    assert.equal(webglLost(), false);
    assert.equal(webglAvailable(), false);
    mock.timers.tick(20000);
    assert.equal(restored, 2, 'no more restores');
});

test('losses further apart than two minutes each restore', () => {
    webglAvailable();
    for (let i = 0; i < 4; i++) {
        markWebGLLost();
        mock.timers.tick(1000);
        mock.timers.tick(70000);
    }
    assert.equal(restored, 4);
    assert.equal(webglAvailable(), true);
});
