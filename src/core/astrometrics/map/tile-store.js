/**
 * @fileoverview Map tiles kept in the browser (IndexedDB), so a map that was shown once still
 * draws when Home Assistant or the map's server cannot be reached. The browser's own cache is
 * not enough: it is not asked when a request fails, and Home Assistant keeps its tiles in
 * memory only, so a restart empties it. (The Cache API is only there over https.)
 *
 * It holds only tiles a map on this browser has shown, MAX_KEPT of them, the longest unused
 * going first. Everything fails soft: with no IndexedDB (a private window) nothing is kept.
 *
 * @module core/astrometrics/map/tile-store
 */
import { lcardsLog } from '../../../utils/lcards-logging.js';

const DB = 'lcards-map-tiles', TILES = 'tiles';
/** How many tiles are kept (each some tens to some hundreds of kilobytes) */
export const MAX_KEPT = 300;
/** A browser that does not answer by then is treated as having none, ms */
const ANSWER_MS = 1500;
/** When a tile was last used is written again after this long, ms: not at each look */
const TOUCH_MS = 3600_000;

/** @typedef {{ get: (key: string) => Promise<{ bytes: ArrayBuffer, at: number } | null>, put: (key: string, bytes: ArrayBuffer) => Promise<void> }} TileStore */

/** @param {IDBRequest | IDBOpenDBRequest} request @returns {Promise<any>} */
const answer = (request) => new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
});

/**
 * @param {{ factory?: IDBFactory | null, max?: number, now?: () => number }} [deps] - for tests
 * @returns {TileStore}
 */
export function createTileStore({ factory = globalThis.indexedDB ?? null, max = MAX_KEPT, now = () => Date.now() } = {}) {
    /** @type {Promise<IDBDatabase | null> | null} */
    let opening = null;
    const open = () => {
        opening ??= new Promise((resolve) => {
            if (!factory) { resolve(null); return; }
            const late = setTimeout(() => { lcardsLog.debug('[MapTiles] the browser did not open its tile store'); resolve(null); }, ANSWER_MS);
            const done = (/** @type {IDBDatabase | null} */ db) => { clearTimeout(late); resolve(db); };
            try {
                const request = factory.open(DB, 1);
                request.onupgradeneeded = () => request.result.createObjectStore(TILES).createIndex('used', 'used');
                request.onsuccess = () => {
                    const db = request.result;
                    // (another page deletes or changes the store, or the browser closes it: opened again when next asked)
                    db.onversionchange = () => { db.close(); opening = null; };
                    db.onclose = () => { opening = null; };
                    done(db);
                };
                request.onerror = () => done(null);
            } catch { done(null); }
        });
        return opening;
    };
    return {
        async get(key) {
            try {
                const db = await open();
                if (!db) return null;
                const held = await answer(db.transaction(TILES).objectStore(TILES).get(key));
                if (!held?.bytes) return null;
                if (now() - held.used > TOUCH_MS) db.transaction(TILES, 'readwrite').objectStore(TILES).put({ ...held, used: now() }, key);
                return { bytes: held.bytes, at: held.at };
            } catch (err) {
                lcardsLog.debug(`[MapTiles] tile ${key} could not be read from the browser`, err);
                return null;
            }
        },
        async put(key, bytes) {
            try {
                const db = await open();
                if (!db) return;
                const tiles = db.transaction(TILES, 'readwrite').objectStore(TILES);
                tiles.put({ bytes, at: now(), used: now() }, key);
                let over = (await answer(tiles.count())) - max;
                if (over <= 0) return;
                const oldest = tiles.index('used').openKeyCursor();
                oldest.onsuccess = () => {
                    const cursor = oldest.result;
                    if (!cursor || over-- <= 0) return;
                    tiles.delete(cursor.primaryKey);
                    cursor.continue();
                };
            } catch (err) {
                // (the browser's room is full, or it keeps nothing: the map works without)
                lcardsLog.debug(`[MapTiles] tile ${key} could not be kept in the browser`, err);
            }
        }
    };
}

/** @type {TileStore | null} */
let shared = null;
/** The page's one store @returns {TileStore} */
export const tileStore = () => (shared ??= createTileStore());
