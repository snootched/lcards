/**
 * "LCARdS was updated" notice (src/utils/update-notice.js): a page left open across
 * an LCARdS update runs the old bundle, whose lazy chunks are gone. The backend's
 * version after a reconnect, or a failed chunk load, shows one toast with a
 * Refresh button instead of "Failed to fetch dynamically imported module".
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
    isChunkLoadError, isNewerVersion, compareVersions, showUpdateNotice, loadChunk, _resetUpdateNotice, UPDATE_TOAST_ID,
    clearBundleCache, refreshPage,
} from '../../src/utils/update-notice.js';
import { IntegrationService } from '../../src/core/services/IntegrationService.js';

/** A page: window.lcards.version, and a <home-assistant> that records toasts. */
function fakePage(version = '2026.12.1') {
    const toasts = [];
    const ha = { dispatchEvent: (/** @type {any} */ e) => { toasts.push({ type: e.type, ...e.detail, bubbles: e.bubbles, composed: e.composed }); return true; } };
    globalThis.window = /** @type {any} */ ({ lcards: { version } });
    globalThis.document = /** @type {any} */ ({ querySelector: (sel) => (sel === 'home-assistant' ? ha : null) });
    return toasts;
}

const shim = { window: globalThis.window, document: globalThis.document };
const ORIGIN = 'http://ha.local:8123';
const STUB = `${ORIGIN}/lcards/lcards.js?v=2026.12.2-dev.1&log=info`;

/**
 * Home Assistant's service worker caches (file-cache holds every /lcards/ file it
 * served), fetch and location.reload, recording what happens in order.
 */
function fakeBrowser({ fetchHangs = false } = {}) {
    const steps = [];
    const fileCache = new Map([
        [STUB, 'old stub'],
        [`${ORIGIN}/lcards/chunks/lcards-main-OLD.js`, 'old main'],
        [`${ORIGIN}/local/picture.png`, 'a user file'],
    ]);
    const cache = {
        keys: async () => [...fileCache.keys()].map((url) => ({ url })),
        delete: async (/** @type {any} */ req) => { steps.push(`delete ${req.url.replace(ORIGIN, '')}`); return fileCache.delete(req.url); },
    };
    const saved = { caches: globalThis.caches, fetch: globalThis.fetch, location: globalThis.location };
    Object.assign(globalThis, {
        caches: { keys: async () => ['file-cache'], open: async () => cache },
        fetch: (/** @type {string} */ url, /** @type {any} */ init) => {
            steps.push(`fetch ${url.replace(ORIGIN, '')} ${init?.cache}`);
            return fetchHangs ? new Promise(() => {}) : Promise.resolve({ ok: true });
        },
    });
    Object.defineProperty(globalThis, 'location', {
        configurable: true, writable: true,
        value: { href: `${ORIGIN}/lovelace/0`, reload: () => steps.push('reload') },
    });
    globalThis.window = /** @type {any} */ ({ lcards: { version: '2026.12.2-dev.1' }, __LCARDS_BOOT__: { log: 'info', base: '/lcards/', src: STUB } });
    const restore = () => {
        Object.assign(globalThis, { caches: saved.caches, fetch: saved.fetch });
        Object.defineProperty(globalThis, 'location', { configurable: true, writable: true, value: saved.location });
    };
    return { steps, fileCache, restore };
}
beforeEach(() => _resetUpdateNotice());
afterEach(() => {
    globalThis.window = shim.window;
    globalThis.document = shim.document;
});

test('chunk load errors are recognised in every browser wording', () => {
    for (const message of [
        'Failed to fetch dynamically imported module: http://ha.local:8123/lcards/chunks/lcards-elbow-editor-C1ZapS93.js', // Chromium
        'error loading dynamically imported module: http://ha.local:8123/lcards/chunks/x.js', // Firefox
        'Importing a module script failed.', // Safari
    ]) {
        assert.equal(isChunkLoadError(new TypeError(message)), true, message);
    }
    assert.equal(isChunkLoadError(new Error('Cannot read properties of undefined')), false);
    assert.equal(isChunkLoadError(undefined), false);
});

test('versions compare as CalVer; a stable release is newer than its dev builds', () => {
    assert.ok(compareVersions('2026.12.2', '2026.12.1') > 0);
    assert.ok(compareVersions('2027.01.0', '2026.12.9') > 0);
    assert.ok(compareVersions('2026.12.2', '2026.12.2-dev.3') > 0);
    assert.ok(compareVersions('2026.12.2-dev.3', '2026.12.2-dev.2') > 0);
    assert.ok(compareVersions('2026.12.2-dev.1', '2026.12.1') > 0);
    assert.ok(compareVersions('2026.03.28.2', '2026.03.28') > 0);
    assert.equal(compareVersions('2026.12.1', '2026.12.1'), 0);
    assert.equal(compareVersions('test', '2026.12.1'), 0, 'not a version: never newer');
});

test('only a newer backend means the page is out of date; unknown versions never do', () => {
    assert.equal(isNewerVersion('2026.12.2-dev.1', '2026.12.1'), true);
    // files updated, Home Assistant not restarted yet: a refresh would not help
    assert.equal(isNewerVersion('2026.12.1', '2026.12.2-dev.1'), false);
    assert.equal(isNewerVersion('2026.12.1', '2026.12.1'), false);
    assert.equal(isNewerVersion(null, '2026.12.1'), false);
    assert.equal(isNewerVersion('2026.12.1', null), false, 'no page version (docs, tests): never');
    assert.equal(isNewerVersion('', '2026.12.1'), false);
});

test('the toast is Home Assistant\'s, stays until used, has a Refresh button and shows once', () => {
    const toasts = fakePage('2026.12.1');
    assert.equal(showUpdateNotice('2026.12.2'), true);
    assert.equal(showUpdateNotice('2026.12.2'), false, 'once per page');
    assert.equal(toasts.length, 1);
    const [t] = toasts;
    assert.equal(t.type, 'hass-notification');
    assert.equal(t.id, UPDATE_TOAST_ID);
    assert.equal(t.duration, -1);
    assert.equal(t.message, 'LCARdS was updated to 2026.12.2. Refresh to load it.');
    assert.equal(t.action.text, 'Refresh');
    assert.equal(typeof t.action.action, 'function');
    assert.equal(t.bubbles && t.composed, true);
});

test('without a known new version the toast still asks for a refresh', () => {
    const toasts = fakePage('2026.12.1');
    showUpdateNotice();
    assert.equal(toasts[0].message, 'LCARdS was updated. Refresh to load the new version.');
});

test('loadChunk: a missing chunk shows the toast and says to refresh; other errors pass through', async () => {
    const toasts = fakePage();
    await assert.rejects(
        loadChunk(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module: /lcards/chunks/a.js'))),
        { message: 'LCARdS was updated. Refresh the page to load the new version.' },
    );
    assert.equal(toasts.length, 1);
    const boom = new Error('boom');
    await assert.rejects(loadChunk(() => Promise.reject(boom)), boom);
    assert.equal(await loadChunk(() => Promise.resolve(42)), 42);
});

test('IntegrationService: a reconnect to an updated backend shows the toast; the same version does not', () => {
    const toasts = fakePage('2026.12.1');
    const service = new IntegrationService();
    service._applyInfo({ available: true, version: '2026.12.1', capabilities: [] });
    assert.equal(toasts.length, 0);
    service._applyInfo({ available: true, version: '2026.12.0', capabilities: [] });
    assert.equal(toasts.length, 0, 'an older backend (restart pending) shows nothing');
    service._applyInfo({ available: true, version: '2026.12.2', capabilities: [] });
    assert.equal(toasts.length, 1);
    assert.match(toasts[0].message, /2026\.12\.2/);
});

test('Refresh drops the cached LCARdS files and refetches the stub past the HTTP cache before reloading', async () => {
    // a dev build or reinstall under the same ?v=: a plain reload ran the old stub
    // from the caches, its deleted chunks failed again and the toast came back
    const b = fakeBrowser();
    try {
        await refreshPage();
        assert.deepEqual(b.steps, [
            'delete /lcards/lcards.js?v=2026.12.2-dev.1&log=info',
            'delete /lcards/chunks/lcards-main-OLD.js',
            'fetch /lcards/lcards.js?v=2026.12.2-dev.1&log=info reload',
            'reload',
        ]);
        assert.deepEqual([...b.fileCache.values()], ['a user file'], 'other files stay cached');
    } finally {
        b.restore();
    }
});

test('Refresh still reloads when the caches cannot be cleared or the fetch hangs', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const b = fakeBrowser({ fetchHangs: true });
    try {
        const done = refreshPage();
        await new Promise((r) => setImmediate(r));
        t.mock.timers.tick(3000);
        await done;
        assert.equal(b.steps.at(-1), 'reload');
    } finally {
        b.restore();
    }
    const c = fakeBrowser();
    globalThis.caches = /** @type {any} */ ({ keys: async () => { throw new Error('SecurityError'); } });
    try {
        await refreshPage();
        assert.deepEqual(c.steps, ['reload']);
    } finally {
        c.restore();
    }
});

test('without a service worker or a stub URL there is nothing to clear', async () => {
    const b = fakeBrowser();
    globalThis.caches = /** @type {any} */ (undefined);
    globalThis.window.__LCARDS_BOOT__ = { log: null };
    try {
        await clearBundleCache();
        assert.deepEqual(b.steps, []);
    } finally {
        b.restore();
    }
});
