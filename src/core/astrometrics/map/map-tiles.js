/**
 * @fileoverview The one place that knows Home Assistant's map tiles integration
 * (`map_tiles`): whether it is there, its access token, and where its tiles are.
 * LCARdS contacts no map server: Home Assistant fetches the tiles (OpenStreetMap's
 * Shortbread vector tiles and raster tiles) and serves them from its own cache.
 *
 * - The token comes over the WebSocket (`map_tiles/access_token`). Home Assistant
 *   changes it every 30 minutes and keeps two valid, so one is asked for again after
 *   TOKEN_REFRESH_MS, and at once after a tile is refused.
 * - A tile is asked for with the token in a header, so the browser's cache keeps it
 *   across a token change. An address with the token in it (`url()`) is for code that
 *   cannot send a header (MapLibre's style, an image).
 *
 * - A tile that was shown is kept in the browser too (tile-store.js): used as it is for
 *   FRESH_MS, and after that whenever Home Assistant cannot give a newer one.
 *
 * The interface is not documented for custom cards; it is the one Home Assistant's
 * own map and other cards use. Everything here fails soft: with no integration,
 * `available()` is false and nothing is asked for.
 *
 * @module core/astrometrics/map/map-tiles
 */
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { tileStore } from './tile-store.js';

export const MAP_TILES_PATH = '/api/map_tiles';
export const TOKEN_HEADER = 'X-Map-Tiles-Token';
/** Ask for the token again after this long, ms */
export const TOKEN_REFRESH_MS = 20 * 60 * 1000;
/** A tile kept in the browser is used without asking for this long, ms (what Home Assistant tells the browser too) */
export const FRESH_MS = 7 * 24 * 3600 * 1000;
/** An older one is drawn when a newer one has not come by then, ms */
export const PATIENCE_MS = 4000;
/** What the map's source tag says, as OpenStreetMap asks */
export const MAP_CREDIT = '© OpenStreetMap contributors';
/** Where the credit links to: OpenStreetMap's copyright and licence page */
export const MAP_CREDIT_URL = 'https://www.openstreetmap.org/copyright';
/**
 * The map's source tag, shown whenever a map draws OpenStreetMap's data (regional or street).
 * One for a card, however many maps it has (`layer` is what tags are told apart by), and the
 * first of the tags, so a short list never leaves it out.
 */
export const MAP_TAG = Object.freeze({
    id: 'map', layer: 'openstreetmap', name: 'Map', credit: MAP_CREDIT, state: 'ok', dataTime: null, basis: null, run: null, stale: false, first: true,
    source: Object.freeze({ name: 'OpenStreetMap', credit: MAP_CREDIT, url: MAP_CREDIT_URL }),
    line: `${MAP_CREDIT} · MAP`.toUpperCase()
});

/**
 * How long to wait before asking again for a tile (or a street map) that could not be had:
 * 5 seconds, then three times as long each time, ten minutes at most.
 * @param {number} tries - failures so far, 1 for the first
 * @returns {number} ms
 */
export function retryDelay(tries) {
    return Math.min(600_000, 5000 * 3 ** Math.max(0, Math.min(8, tries - 1)));
}

/**
 * @param {{ hass: () => any, fetch?: typeof fetch, now?: () => number, store?: import('./tile-store.js').TileStore, patience?: number }} deps - `hass`: the current
 *   Home Assistant object; the rest for tests
 */
export function createMapTiles({ hass, fetch: fetchFn = (...args) => globalThis.fetch(...args), now = () => Date.now(), store = tileStore(), patience = PATIENCE_MS }) {
    /** @type {string | null} */
    let token = null;
    let tokenAt = 0;
    /** @type {Promise<string | null> | null} */
    let asking = null;
    /** Why the last tile asked for could not be had (what a map says under MAP NOT AVAILABLE), '' since one came */
    let reason = '';

    /** Whether this Home Assistant has the map tiles integration @returns {boolean} */
    const available = () => {
        const components = hass()?.config?.components;
        return Array.isArray(components) && components.includes('map_tiles');
    };

    /**
     * The access token, asked for once at a time and kept until it is due again.
     * @param {boolean} [fresh] - ask again whatever is held (a tile was refused)
     * @returns {Promise<string | null>} null when there is no integration or it did not answer
     */
    const accessToken = (fresh = false) => {
        if (!available()) return Promise.resolve(null);
        if (!fresh && token && now() - tokenAt < TOKEN_REFRESH_MS) return Promise.resolve(token);
        asking ??= Promise.resolve(hass()?.connection?.sendMessagePromise?.({ type: 'map_tiles/access_token' }))
            .then((reply) => {
                token = typeof reply?.token === 'string' && reply.token ? reply.token : null;
                tokenAt = now();
                return token;
            })
            .catch((/** @type {any} */ err) => {
                lcardsLog.warn(`[MapTiles] no access token: ${err?.message ?? err}`);
                return null;
            })
            .finally(() => { asking = null; });
        return asking;
    };

    /** An address on this Home Assistant @param {string} path @returns {string} */
    const absolute = (path) => {
        const base = hass()?.hassUrl?.(path);
        return typeof base === 'string' && base ? base : path;
    };

    /**
     * Fetch one map asset with the token in a header. A refusal (the token lapsed while
     * the page sat open) is tried once more with a new token.
     * @param {string} path - below /api/map_tiles
     * @returns {Promise<Response | null>} null when there is no integration, no token, or the asset was refused
     */
    const request = async (path) => {
        for (const fresh of [false, true]) {
            const held = await accessToken(fresh);
            if (!held) { reason = 'Home Assistant gave no access to its map tiles'; return null; }
            const reply = await fetchFn(absolute(`${MAP_TILES_PATH}${path}`), { headers: { [TOKEN_HEADER]: held } });
            if (reply.ok) { reason = ''; return reply; }
            // (Home Assistant answers for the map server behind it: 502 and its like are that server's)
            reason = reply.status >= 502 && reply.status <= 504 ? `The map server does not answer (error ${reply.status})` : `Home Assistant's map tiles answer with error ${reply.status}`;
            if (reply.status !== 401 && reply.status !== 403) {
                lcardsLog.debug(`[MapTiles] ${path}: ${reply.status}`);
                return null;
            }
        }
        return null;
    };

    return {
        available,
        accessToken,
        /** Why the last tile asked for could not be had, in words; '' when one came @returns {string} */
        failure: () => (available() ? reason : 'Home Assistant has no Map tiles integration'),
        /**
         * One vector tile (Mapbox Vector Tile bytes, Shortbread layers), or null.
         * @param {{ z: number, x: number, y: number }} tile
         * @returns {Promise<ArrayBuffer | null>}
         */
        vectorTile: async ({ z, x, y }) => {
            if (!available()) return null;
            const key = `${z}/${x}/${y}`;
            const held = await store.get(key);
            if (held && now() - held.at < FRESH_MS) return held.bytes;
            const newer = request(`/vector/${key}.mvt`).then(async (reply) => {
                const bytes = reply ? await reply.arrayBuffer() : null;
                if (bytes) store.put(key, bytes);
                return bytes;
            }).catch((/** @type {any} */ err) => {
                // (a request that throws did not reach Home Assistant, or was cut off: only its own connection says which)
                reason = hass()?.connected === false ? 'No connection to Home Assistant' : 'The map tiles did not arrive';
                lcardsLog.debug(`[MapTiles] vector tile ${key} failed`, err);
                return null;
            });
            if (!held) return newer;
            /** @type {any} */
            let timer;
            const late = new Promise((resolve) => { timer = setTimeout(() => resolve(null), patience); });
            const got = await Promise.race([newer, late]);
            clearTimeout(timer);
            return got ?? held.bytes;
        },
        /**
         * An address with the token in it, for code that cannot send a header.
         * @param {string} path - below /api/map_tiles, such as /tilejson.json
         * @returns {Promise<string | null>}
         */
        url: async (path) => {
            const held = await accessToken();
            return held ? `${absolute(`${MAP_TILES_PATH}${path}`)}${path.includes('?') ? '&' : '?'}token=${encodeURIComponent(held)}` : null;
        }
    };
}
