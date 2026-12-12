/**
 * 2026-12-11: a sidebar click played the navigation sound twice. It opens the
 * dashboard and Home Assistant redirects to its first view (a second
 * location-changed, replace: true): one navigation, one sound.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SoundManager } from '../../src/core/sound/SoundManager.js';

/** The window, document and history the listener mounts on (node has none). */
function fakePage() {
    const target = new EventTarget();
    const saved = { add: globalThis.addEventListener, remove: globalThis.removeEventListener, dispatch: globalThis.dispatchEvent, document: globalThis.document, history: globalThis.history, location: globalThis.location };
    globalThis.addEventListener = target.addEventListener.bind(target);
    globalThis.removeEventListener = target.removeEventListener.bind(target);
    globalThis.dispatchEvent = target.dispatchEvent.bind(target);
    /** @type {any} */ (globalThis).document = new EventTarget();
    /** @type {any} */ (globalThis).history = { replaceState() {} };
    /** @type {any} */ (globalThis).location ??= { search: '', href: 'http://localhost/' };
    return () => {
        globalThis.addEventListener = saved.add;
        globalThis.removeEventListener = saved.remove;
        globalThis.dispatchEvent = saved.dispatch;
        /** @type {any} */ (globalThis).document = saved.document;
        /** @type {any} */ (globalThis).history = saved.history;
        /** @type {any} */ (globalThis).location = saved.location;
    };
}

test('a redirect right after a navigation plays no second nav_page', () => {
    const restore = fakePage();
    const sm = new SoundManager();
    /** @type {string[]} */
    const played = [];
    /** @type {any} */ (sm)._isCategoryEnabled = () => true;
    sm.play = (event) => { played.push(event); };
    sm.mountGlobalUIListener();
    try {
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: true } }));
        assert.deepEqual(played, ['nav_page']);
    } finally {
        restore();
    }
});
