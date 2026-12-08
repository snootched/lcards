/**
 * "LCARdS was updated" notice.
 *
 * Home Assistant often restarts after an update without reloading the open tabs:
 * the page reconnects and keeps running the old bundle. Its lazy chunks (card
 * editors, the config panel, chart modules) are hashed files that the update
 * deleted, so the next one it loads fails with "Failed to fetch dynamically
 * imported module". A reload loads the new bundle (the script URL carries ?v=).
 *
 * Two triggers show one toast with a Refresh button (Home Assistant's own toast,
 * the `hass-notification` event):
 * - the backend's version (lcards/info, asked again after every reconnect)
 *   is newer than the version this page runs (IntegrationService);
 * - a lazy chunk fails to load: `loadChunk()` around the import, and an
 *   `unhandledrejection` listener for imports nothing catches (lcards-main.js).
 *
 * No automatic reload: it could throw away an unsaved edit.
 *
 * The Refresh button clears the stale copies first (`refreshPage()`): the stub
 * `/lcards/lcards.js?v=<version>` is served with a month-long max-age and Home
 * Assistant's service worker keeps its own copy, so when its files change under
 * the same version (a reinstall, dev builds) a plain reload runs the old stub,
 * which imports the old, deleted chunks again and the toast comes back.
 */
import { lcardsLog } from './lcards-logging.js';
import { bundleBase } from './bundle-url.js';

/** One toast id: showing it again replaces it instead of stacking. */
export const UPDATE_TOAST_ID = 'lcards-updated';

/** The page refused to load a chunk file (Chromium, Firefox, Safari wording). */
const CHUNK_LOAD_ERROR = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Failed to load module script/i;

let shown = false;

/**
 * True when an error is a lazy chunk that could not be loaded.
 * @param {unknown} err
 * @returns {boolean}
 */
export function isChunkLoadError(err) {
    const message = /** @type {any} */ (err)?.message ?? err;
    return typeof message === 'string' && CHUNK_LOAD_ERROR.test(message);
}

/**
 * The version this page runs (set in lcards-main.js), or null outside a built bundle.
 * @returns {string|null}
 */
function pageVersion() {
    const version = /** @type {any} */ (globalThis).window?.lcards?.version;
    return typeof version === 'string' && version ? version : null;
}

/**
 * Parse an LCARdS CalVer version (`2026.12.1`, `2026.12.2-dev.3`, older
 * `2026.03.28.2`) into numbers to compare: the base parts, then the dev number
 * (a stable release sorts after all its dev builds). Null when it isn't one.
 * @param {string} version
 * @returns {number[]|null}
 */
function parseVersion(version) {
    const m = /^(\d+(?:\.\d+)*)(?:-dev\.(\d+))?$/.exec(version);
    if (!m) return null;
    const base = m[1].split('.').map(Number);
    while (base.length < 4) base.push(0);
    return [...base, m[2] === undefined ? Infinity : Number(m[2])];
}

/**
 * Compare two LCARdS versions: negative when `a` is older, positive when newer,
 * 0 when equal or when either isn't a version.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compareVersions(a, b) {
    const pa = parseVersion(a);
    const pb = parseVersion(b);
    if (!pa || !pb) return 0;
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] ?? 0) - (pb[i] ?? 0);
        if (d) return d > 0 ? 1 : -1;
    }
    return 0;
}

/**
 * True when the backend runs a newer LCARdS than this page: the integration was
 * updated while the tab stayed open, and a refresh loads the new bundle. An older
 * backend means the files were updated but Home Assistant hasn't restarted yet;
 * a refresh doesn't help there (Home Assistant asks for the restart itself).
 * @param {unknown} serverVersion - lcards/info `version`
 * @param {string|null} [runningVersion] - defaults to the page's version
 * @returns {boolean}
 */
export function isNewerVersion(serverVersion, runningVersion = pageVersion()) {
    return typeof serverVersion === 'string' && typeof runningVersion === 'string'
        && compareVersions(serverVersion, runningVersion) > 0;
}

/**
 * Show the "LCARdS was updated" toast once per page.
 * @param {string|null} [serverVersion] - the new version, when known
 * @returns {boolean} whether the toast was shown now
 */
export function showUpdateNotice(serverVersion) {
    if (shown) return false;
    const doc = /** @type {any} */ (globalThis).document;
    if (!doc) return false;
    // the backend's version, when a chunk failure comes before the reconnect check
    const known = serverVersion ?? /** @type {any} */ (globalThis).window?.lcards?.core?.integrationService?.version;
    const version = isNewerVersion(known) ? known : null;
    shown = true;
    lcardsLog.info(`[UpdateNotice] LCARdS was updated (page ${pageVersion() ?? '?'}, Home Assistant ${version ?? '?'}); asking for a refresh`);
    const target = doc.querySelector('home-assistant') ?? globalThis.window;
    target.dispatchEvent(new CustomEvent('hass-notification', {
        detail: {
            id: UPDATE_TOAST_ID,
            message: version
                ? `LCARdS was updated to ${version}. Refresh to load it.`
                : 'LCARdS was updated. Refresh to load the new version.',
            action: {
                text: 'Refresh',
                primary: true,
                action: () => { refreshPage(); },
            },
            duration: -1,
            dismissable: true,
        },
        bubbles: true,
        composed: true,
    }));
    return true;
}

/** How long Refresh waits for the caches before it reloads anyway. */
const CLEAR_TIMEOUT_MS = 3000;

/**
 * Drop LCARdS's files from the service worker's caches and fetch the stub past
 * the HTTP cache, so the reload after it gets the current bundle.
 * @returns {Promise<void>}
 */
export async function clearBundleCache() {
    const g = /** @type {any} */ (globalThis);
    const boot = g.window?.__LCARDS_BOOT__;
    const base = new URL(bundleBase(), g.location.href).href;
    const storage = g.caches;
    if (storage) {
        for (const name of await storage.keys()) {
            const cache = await storage.open(name);
            const stale = (await cache.keys()).filter((/** @type {Request} */ req) => req.url.startsWith(base));
            await Promise.all(stale.map((/** @type {Request} */ req) => cache.delete(req)));
        }
    }
    if (boot?.src && typeof g.fetch === 'function') {
        // 'reload' skips the HTTP cache and stores the fresh copy in it
        await g.fetch(boot.src, { cache: 'reload', credentials: 'same-origin' });
    }
}

/**
 * The Refresh button: clear the stale bundle copies (at most a few seconds),
 * then reload.
 * @returns {Promise<void>}
 */
export async function refreshPage() {
    try {
        await Promise.race([
            clearBundleCache(),
            new Promise((resolve) => setTimeout(resolve, CLEAR_TIMEOUT_MS)),
        ]);
    } catch (err) {
        lcardsLog.warn('[UpdateNotice] Could not clear the cached bundle; reloading anyway:', err);
    }
    globalThis.location.reload();
}

/**
 * Load a lazy chunk; when its file is gone (LCARdS was updated under this page),
 * show the update notice and throw an error that says to refresh, which Home
 * Assistant shows in place of the raw fetch error (the card editor).
 * @template T
 * @param {() => Promise<T>} load - `() => import('...')`
 * @returns {Promise<T>}
 */
export async function loadChunk(load) {
    try {
        return await load();
    } catch (err) {
        if (!isChunkLoadError(err)) throw err;
        lcardsLog.warn('[UpdateNotice] A lazy chunk is gone:', err);
        showUpdateNotice();
        throw new Error('LCARdS was updated. Refresh the page to load the new version.');
    }
}

/** Test hook: allow the toast again. */
export function _resetUpdateNotice() {
    shown = false;
}
