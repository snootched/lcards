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
