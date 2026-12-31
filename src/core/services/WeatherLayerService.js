/**
 * @fileoverview WeatherLayerService: the only code that knows the weather layer
 * endpoint (doc/development/weather-contract.md).
 *
 * The integration fetches weather pictures once on the server and serves them
 * from a cache; this service reads its catalogue and frame lists, loads a frame
 * with an authenticated request, and holds one subscription naming every layer
 * a card on the page is showing. That subscription is what keeps a layer
 * fetched.
 *
 * - `layer()` and `frames()` are synchronous, from memory; `watch()` loads them
 *   and calls back when either changes (a `weather_frame` or `weather_settings`
 *   event from the integration).
 * - `loadFrame()` never guesses: it returns what the endpoint said (the frame
 *   and its own time, or that it is being fetched, or that there is none).
 * - Without the integration's `weather_layers` capability nothing is asked
 *   for, and `available` is false: a layer's source tag then reads NO SERVICE.
 *
 * Which frame a layer shows is decided where it is drawn
 * (core/astrometrics/layers/frames.js), not here.
 *
 * @module core/services/WeatherLayerService
 */
import { BaseService } from '../BaseService.js';
import { lcardsLog } from '../../utils/lcards-logging.js';

const BASE = '/api/lcards/weather';
/** Widths the endpoint scales a frame to */
/** How long until an alert feed whose read failed is read again, ms: at first, and at the most */
const AREA_RETRY = { first: 10_000, most: 300_000 };
const SIZES = [256, 512, 1024, 2048];

/**
 * A box as the endpoint's `X-LCARdS-Extent` header carries it.
 * @param {string | null | undefined} text - "west,south,east,north" in degrees
 * @returns {number[] | null} null for the globe, and for anything that is not a box
 */
export function parseExtent(text) {
    if (typeof text !== 'string' || !text.trim()) return null;
    const box = text.split(',').map((n) => Number(n.trim()));
    if (box.length !== 4 || !box.every(Number.isFinite)) return null;
    const [west, south, east, north] = box;
    return east > west && north > south && west >= -180 && east <= 180 && south >= -90 && north <= 90 ? box : null;
}

/** A layer id as written anywhere: lowercase, hyphens as underscores @param {any} id @returns {string} */
export const cleanLayerId = (id) => (typeof id === 'string' ? id.trim().toLowerCase().replace(/-/g, '_') : '');

/**
 * @typedef {Object} WeatherLayerInfo
 * @property {string} id - the catalogue id (an alias or the hyphen form resolves to it)
 * @property {string} name @property {string} kind
 * @property {boolean} enabled @property {boolean} available
 * @property {string | null} source - the source in use
 * @property {any} credit - that source's catalogue entry (name, url, credit, credit_short, licence_url)
 * @property {any} time - the feed's `time` (mode, basis, step, lag, max_gap, ...)
 * @property {number} refresh @property {number[]} size
 * @property {number[] | null} extent - the box the layer's pictures cover (west, south, east, north), null: the globe
 * @property {number | undefined} default_opacity
 * @property {any} legend @property {string | undefined} unit
 */

/**
 * @typedef {Object} WeatherArea
 * @property {string} id @property {number} severity - 0 (none) to 3
 * @property {string} [kind] - warning, watch, advisory, statement
 * @property {string} [title] @property {string} [short] @property {string} [area] @property {string} text
 * @property {string} [from] @property {string} [until] - ISO 8601
 * @property {number[][][][]} shape - polygons, each a list of rings (the first the outline), each ring [lon, lat] pairs
 *
 * @typedef {Object} WeatherAreas
 * @property {'loading' | 'ok' | 'disabled' | 'unknown' | 'error'} status
 * @property {WeatherArea[]} areas @property {string | null} tag
 * @property {string | null} [fetched] - when the integration last received the feed, ISO 8601
 * @property {string | null} [error] - why its last fetch failed (the areas are then the ones before it)
 * @property {string} [language] @property {string} [name] - the feed's name
 * @property {number} [refresh] - seconds between checks @property {any} [credit] - its source's catalogue entry
 * @property {number} [waiting] - how many of its alerts have no outline yet
 */

/**
 * @typedef {Object} WeatherFrameResult
 * @property {'ok' | 'fetching' | 'none' | 'disabled' | 'error'} status
 * @property {Blob} [blob] - the picture (ok)
 * @property {string} [dataTime] - the frame's own time (ok)
 * @property {string} [basis] @property {string | null} [run] @property {string | null} [source]
 * @property {string | null} [fetched] - when the integration received this picture (a day's picture is received again while the day fills in)
 * @property {number[] | null} [extent] - the box this picture covers (ok), null: the globe
 * @property {number} [retryAfter] - seconds (fetching)
 * @property {string | null} [nearest] - the nearest time there is (none)
 */

/**
 * The credit of a layer: its source's entry, with the feed's own credit text in place of the
 * source's where the provider asks for one per layer (the layer's own data source).
 * @param {any} source @param {any} feed
 * @returns {any} null without a source
 */
export function creditOf(source, feed) {
    if (!source) return null;
    return typeof feed?.credit === 'string' ? { ...source, credit: feed.credit, credit_short: feed.credit_short ?? source.credit_short } : source;
}

export class WeatherLayerService extends BaseService {
    /**
     * @param {{ integration?: () => any, hass?: () => any }} [deps] - for tests and the docs demos;
     *   by default the core's integration service and the Home Assistant object it was given
     */
    constructor(deps = {}) {
        super();
        this._hass = null;
        this._integration = deps.integration ?? (() => window.lcards?.core?.integrationService);
        this._getHass = deps.hass ?? (() => this._hass);
        /** @type {any} */
        this._catalogue = null;
        /** @type {Promise<any> | null} */
        this._catalogueLoad = null;
        /** @type {Map<string, any>} frame lists by catalogue id */
        this._frames = new Map();
        /** @type {Map<string, Set<() => void>>} watchers by layer id as written */
        this._watchers = new Map();
        /** @type {Set<() => void>} told of any change (the Weather page) */
        this._listeners = new Set();
        /** @type {(() => void) | null} */
        this._unsubscribe = null;
        /** @type {string | null} the layers the subscription names; null: open it again whatever it names */
        this._subscribed = '';
        this._syncs = 0;
        this._syncQueued = false;
        /** @type {Map<string, Promise<string | null>>} legend pictures as object URLs, by catalogue id */
        this._legends = new Map();
        /** @type {Record<string, string> | null} */
        this._aliases = null;
        /** @type {Map<string, Set<() => void>>} watchers of area feeds, by feed id */
        this._areaWatchers = new Map();
        /** The feed list, while it is read or once it is @type {Promise<Record<string, any>> | null} */
        this._feedListLoad = null;
        /** @type {Map<string, WeatherAreas>} a feed's areas as last read */
        this._areas = new Map();
        /** @type {Map<string, { again: boolean }>} the area feeds being read now; `again`: something changed meanwhile */
        this._areaLoads = new Map();
        /** @type {Map<string, { timer: any, wait: number }>} feeds whose read failed: when each is read again, and how long it waited */
        this._areaRetries = new Map();
        /** @type {Set<() => void>} who follows which area feeds are switched on */
        this._onFeedsWatchers = new Set();
        /** The feeds that are switched on, null until the list was read @type {string[] | null} */
        this._onFeeds = null;
    }

    /** @param {any} hass @override */
    updateHass(hass) {
        this._hass = hass;
        // layers asked for before Home Assistant, or the integration's answer, was there
        if (hass && this._watchers.size && !this._catalogue && !this._catalogueLoad && this.available) {
            this._loadCatalogue().then(() => { for (const key of this._watchers.keys()) this._loadFrames(key); });
            this._sync();
        }
        // area feeds asked for before Home Assistant was there
        if (hass && this.available) for (const feed of this._areaWatchers.keys()) if (!this._areas.has(feed)) { this._loadAreas(feed); this._sync(); }
        if (hass && this.available && this._onFeedsWatchers.size && !this._onFeeds && !this._feedListLoad) this._loadOnFeeds();
    }

    /** Whether the integration serves weather layers */
    get available() {
        return !!this._integration()?.capabilities?.has?.('weather_layers');
    }

    /** Whether the integration can show a layer's newest cached picture without marking the layer as used (`?peek=1`) */
    get canPeek() {
        return !!this._integration()?.capabilities?.has?.('weather_peek');
    }

    /**
     * The newest picture the integration's cache holds for a layer, small, for a page that lists
     * layers. Only a look: the layer is not marked as used and nothing is fetched.
     * @param {string} written - a layer id or alias @param {number} [width] - 256, 512 or 1024
     * @returns {Promise<Blob | null>} null when there is none, or the integration cannot peek
     */
    async peekFrame(written, width = 512) {
        const id = this.resolve(written) ?? cleanLayerId(written);
        const hass = this._getHass();
        if (!hass?.fetchWithAuth || !this.canPeek) return null;
        try {
            const reply = await hass.fetchWithAuth(`${BASE}/${encodeURIComponent(id)}/latest?size=${SIZES.includes(width) ? width : 512}&peek=1`);
            return reply.status === 200 ? await reply.blob() : null;
        } catch (error) {
            lcardsLog.debug('[WeatherLayerService] could not peek at a layer', { id, error: /** @type {any} */ (error)?.message ?? error });
            return null;
        }
    }

    /** The catalogue as last read, or null */
    get catalogueNow() {
        return this._catalogue;
    }

    /**
     * The catalogue (read once and kept; read again after a settings change).
     * @param {boolean} [fresh] - read it again
     * @returns {Promise<any>} null without the integration
     */
    catalogue(fresh = false) {
        if (fresh) this._catalogueLoad = null;
        return this._loadCatalogue();
    }

    /** @private @returns {Promise<any>} */
    _loadCatalogue() {
        if (this._catalogueLoad) return this._catalogueLoad;
        const connection = this._getHass()?.connection;
        if (!connection || !this.available) return Promise.resolve(this._catalogue);
        const load = this._catalogueLoad = connection.sendMessagePromise({ type: 'lcards/weather/catalogue' }).then((/** @type {any} */ result) => {
            this._catalogue = result ?? null;
            this._aliases = null;
            this._tell(null);
            return this._catalogue;
        }, (/** @type {any} */ error) => {
            lcardsLog.warn('[WeatherLayerService] could not read the catalogue', error?.message ?? error);
            this._catalogueLoad = null;
            return this._catalogue;
        });
        return load;
    }

    /**
     * The catalogue id a written id means (an alias, the hyphen form), or null when the
     * catalogue has no such layer (or is not loaded yet).
     * @param {any} written
     * @returns {string | null}
     */
    resolve(written) {
        const id = cleanLayerId(written);
        const layers = this._catalogue?.layers;
        if (!id || !layers) return null;
        if (layers[id]) return id;
        if (!this._aliases) {
            /** @type {Record<string, string>} */
            const aliases = {};
            for (const [lid, layer] of Object.entries(layers)) for (const alias of /** @type {any} */ (layer).aliases ?? []) aliases[alias] ??= lid;
            this._aliases = aliases;
        }
        return this._aliases[id] ?? null;
    }

    /**
     * A layer as the catalogue has it, with the feed of the source in use. Null until the
     * catalogue is loaded, and for an id it does not have.
     * @param {any} written
     * @returns {WeatherLayerInfo | null}
     */
    layer(written) {
        const id = this.resolve(written);
        if (!id) return null;
        const layer = this._catalogue.layers[id];
        const feed = layer.sources?.find((/** @type {any} */ f) => f.source === layer.source) ?? layer.sources?.[0] ?? {};
        return {
            id, name: layer.name, kind: layer.kind, enabled: !!layer.enabled, available: !!layer.available,
            source: layer.source ?? null, credit: creditOf(this._catalogue.sources?.[layer.source], feed),
            time: feed.time ?? {}, refresh: feed.refresh ?? 3600, size: feed.size ?? [2048, 1024],
            extent: feed.extent === 'coverage' && Array.isArray(feed.coverage) ? feed.coverage : null,
            default_opacity: layer.default_opacity, legend: layer.legend, unit: layer.unit
        };
    }

    /**
     * A layer's frame list as last read (`{ offered, frames }`), or null.
     * @param {any} written
     */
    frames(written) {
        const id = this.resolve(written);
        return id ? this._frames.get(id) ?? null : null;
    }

    /**
     * Show a layer: keeps it in use, loads its frame list and calls back when the
     * catalogue or the list changes.
     * @param {any} written - a layer id
     * @param {() => void} callback
     * @returns {() => void} stop
     */
    watch(written, callback) {
        const key = cleanLayerId(written);
        let set = this._watchers.get(key);
        if (!set) { set = new Set(); this._watchers.set(key, set); }
        set.add(callback);
        this._loadCatalogue().then(() => { if (set.has(callback)) this._loadFrames(key); });
        this._sync();
        return () => {
            set.delete(callback);
            if (!set.size && this._watchers.get(key) === set) this._watchers.delete(key);
            this._sync();
        };
    }

    /**
     * Show an area feed (outlines on a map: alert areas and other shapes): keeps it in use,
     * loads its areas and calls back when they change.
     * @param {string} feed - a feed id
     * @param {() => void} callback
     * @returns {() => void} stop
     */
    watchAreas(feed, callback) {
        const key = cleanLayerId(feed);
        let set = this._areaWatchers.get(key);
        if (!set) { set = new Set(); this._areaWatchers.set(key, set); }
        set.add(callback);
        // (every change of a feed that is held is announced: one more card needs no request of its own)
        if (this._areas.get(key)?.status === 'ok') queueMicrotask(() => { if (set.has(callback)) { try { callback(); } catch (error) { lcardsLog.warn('[WeatherLayerService] an area watcher threw', error); } } });
        else this._loadAreas(key);
        this._sync();
        return () => {
            set.delete(callback);
            if (!set.size && this._areaWatchers.get(key) === set) { this._areaWatchers.delete(key); this._areas.delete(key); this._endAreaRetry(key); }
            this._sync();
        };
    }

    /**
     * A feed's areas as last read: `status` is `loading` until the first answer.
     * @param {string} feed
     * @returns {WeatherAreas}
     */
    areas(feed) {
        return this._areas.get(cleanLayerId(feed)) ?? { status: 'loading', areas: [], tag: null };
    }

    /**
     * Follow which area feeds are switched on (`onAreaFeeds()`): one added or switched on later is
     * heard of too. It keeps no feed in use: `watchAreas()` does.
     * @param {() => void} callback @returns {() => void} stop
     */
    watchAreaFeeds(callback) {
        this._onFeedsWatchers.add(callback);
        this._loadOnFeeds();
        return () => { this._onFeedsWatchers.delete(callback); };
    }

    /** The ids of the area feeds that are switched on, in the list's order; null until it was read @returns {string[] | null} */
    onAreaFeeds() {
        return this._onFeeds;
    }

    /** @private */
    async _loadOnFeeds() {
        if (!this.available) return;
        const reading = this._feedList();
        const list = await reading;
        // (the settings changed meanwhile: the newer list is being read)
        if (reading !== this._feedListLoad) return;
        this._onFeeds = Object.keys(list).filter((id) => list[id]?.enabled === true);
        for (const callback of [...this._onFeedsWatchers]) { try { callback(); } catch (error) { lcardsLog.warn('[WeatherLayerService] a feed list watcher threw', error); } }
    }

    /**
     * Read a feed's areas: one read of a feed at a time, however many cards ask.
     * @private
     * @param {string} feed
     * @param {boolean} [changed] - something changed: a read under way may hold what was, so one more follows it
     */
    async _loadAreas(feed, changed = false) {
        const running = this._areaLoads.get(feed);
        if (running) { running.again ||= changed; return; }
        const load = { again: false };
        this._areaLoads.set(feed, load);
        try {
            do { load.again = false; await this._readAreas(feed); } while (load.again);
        } finally {
            this._areaLoads.delete(feed);
        }
    }

    /** @private @param {string} feed */
    _endAreaRetry(feed) {
        clearTimeout(this._areaRetries.get(feed)?.timer);
        this._areaRetries.delete(feed);
    }

    /** A read that failed is tried again by itself, each time after twice the wait @private @param {string} feed */
    _retryAreas(feed) {
        const was = this._areaRetries.get(feed);
        clearTimeout(was?.timer);
        const wait = Math.min(AREA_RETRY.most, was ? was.wait * 2 : AREA_RETRY.first);
        this._areaRetries.set(feed, { wait, timer: setTimeout(() => this._loadAreas(feed), wait) });
    }

    /** @private @param {string} feed */
    async _readAreas(feed) {
        const hass = this._getHass();
        if (!hass?.fetchWithAuth || !this.available || !this._areaWatchers.has(feed)) return;
        const held = this._areas.get(feed);
        /** @type {WeatherAreas} */
        let next;
        // (a feed that is switched off is not asked for: every such answer is an error line in the browser's console,
        // and a console that follows the Weather page watches feeds that are off)
        const listed = (await this._feedList())[feed];
        if (!this._areaWatchers.has(feed)) return;
        if (listed?.enabled === false) {
            this._setAreas(feed, { status: 'disabled', areas: [], tag: null, name: listed.name });
            return;
        }
        try {
            const language = encodeURIComponent(hass.locale?.language ?? hass.language ?? 'en');
            const reply = await hass.fetchWithAuth(`${BASE}/areas/${encodeURIComponent(feed)}?lang=${language}`, held?.tag ? { headers: { 'If-None-Match': held.tag } } : undefined);
            const reason = reply.headers.get('X-LCARdS-Reason');
            // (the same areas, received again: only the time moves)
            if (reply.status === 304 && held) next = { ...held, fetched: reply.headers.get('X-LCARdS-Fetched') ?? held.fetched };
            // (a 404 without a reason is Home Assistant still starting: the feed is not known to be gone)
            else if (reply.status === 404 && reason) next = { status: reason === 'disabled' ? 'disabled' : 'unknown', areas: [], tag: null, name: held?.name };
            else if (!reply.ok) next = { ...held, status: 'error', areas: held?.areas ?? [], tag: null };
            else {
                const body = await reply.json();
                const texts = Array.isArray(body.texts) ? body.texts : [];
                // (a text is sent once: each area gets its own words back here)
                const areas = (Array.isArray(body.areas) ? body.areas : []).map((/** @type {any} */ a) => ({ ...a, text: typeof a.text === 'number' ? texts[a.text] ?? '' : a.text ?? '' }));
                next = { status: 'ok', areas, tag: reply.headers.get('ETag'), // (the header's time: an unchanged set comes out of the browser's own cache, with the time it was first received)
                    fetched: reply.headers.get('X-LCARdS-Fetched') || (body.fetched ?? null), error: body.error ?? null, language: body.language, name: body.name, refresh: body.refresh, credit: body.credit ?? null, waiting: Number(body.waiting) || 0 };
            }
        } catch (error) {
            lcardsLog.debug(`[WeatherLayerService] no areas for ${feed}`, /** @type {any} */ (error)?.message ?? error);
            next = { ...held, status: 'error', areas: held?.areas ?? [], tag: null };
        }
        this._setAreas(feed, next);
    }

    /** The feed list, read once for the feeds a page watches and again when the settings change @private @returns {Promise<Record<string, any>>} */
    _feedList() {
        this._feedListLoad ??= this.areaFeeds();
        return this._feedListLoad;
    }

    /** @private @param {string} feed @param {WeatherAreas} next */
    _setAreas(feed, next) {
        if (!this._areaWatchers.has(feed)) return;
        this._areas.set(feed, next);
        if (next.status === 'error') this._retryAreas(feed);
        else this._endAreaRetry(feed);
        for (const callback of [...this._areaWatchers.get(feed) ?? []]) { try { callback(); } catch (error) { lcardsLog.warn('[WeatherLayerService] an area watcher threw', error); } }
    }

    /** Whether the integration can show a feed's held areas without marking the feed as used (`?peek=1`), and says in the feed list whether a feed is in use */
    get canPeekAreas() {
        return !!this._integration()?.capabilities?.has?.('weather_areas_peek');
    }

    /** Whether the integration can make a feed of an entity's alerts (`entity_areas`) */
    get canEntityAreas() {
        return !!this._integration()?.capabilities?.has?.('weather_areas_entity');
    }

    /**
     * The areas the integration holds for a feed, for a page that lists feeds. Only a look:
     * the feed is not marked as used, so nothing is fetched because of it.
     * @param {string} feed
     * @returns {Promise<any[] | null>} null when the feed is off, or the integration cannot peek
     */
    async peekAreas(feed) {
        const hass = this._getHass();
        if (!hass?.fetchWithAuth || !this.canPeekAreas) return null;
        try {
            const reply = await hass.fetchWithAuth(`${BASE}/areas/${encodeURIComponent(cleanLayerId(feed))}?lang=en&peek=1`);
            if (reply.status !== 200) return null;
            const body = await reply.json();
            return Array.isArray(body.areas) ? body.areas : [];
        } catch (error) {
            lcardsLog.debug('[WeatherLayerService] could not peek at an area feed', { feed, error: /** @type {any} */ (error)?.message ?? error });
            return null;
        }
    }

    /**
     * The area feeds the integration has: `{ id: { name, enabled, credit, language, count, ... } }`.
     * @returns {Promise<Record<string, any>>} empty without the integration
     */
    async areaFeeds() {
        const connection = this._getHass()?.connection;
        if (!connection || !this.available) return {};
        try {
            return (await connection.sendMessagePromise({ type: 'lcards/weather/areas' }))?.feeds ?? {};
        } catch {
            // (an integration from before area feeds does not know the command)
            return {};
        }
    }

    /**
     * Hear of any change: the catalogue, a frame list, a stored frame.
     * @param {() => void} callback
     * @returns {() => void} stop
     */
    listen(callback) {
        this._listeners.add(callback);
        return () => { this._listeners.delete(callback); };
    }

    /** @private @param {string | null} id - a catalogue id, null: everything */
    _tell(id) {
        for (const [key, set] of this._watchers) {
            if (id !== null && this.resolve(key) !== id) continue;
            for (const callback of [...set]) { try { callback(); } catch (error) { lcardsLog.warn('[WeatherLayerService] a watcher threw', error); } }
        }
        for (const callback of [...this._listeners]) { try { callback(); } catch (error) { lcardsLog.warn('[WeatherLayerService] a listener threw', error); } }
    }

    /** @private @param {string} written */
    _loadFrames(written) {
        const id = this.resolve(written);
        const connection = this._getHass()?.connection;
        if (!id || !connection || !this.available) { this._tell(id); return; }
        connection.sendMessagePromise({ type: 'lcards/weather/frames', layer: id }).then((/** @type {any} */ result) => {
            this._frames.set(id, result);
            this._tell(id);
        }, (/** @type {any} */ error) => lcardsLog.debug(`[WeatherLayerService] no frame list for ${id}`, error?.message ?? error));
    }

    /**
     * One subscription names every watched layer; it is replaced when that set changes.
     * (Home Assistant's connection sends it again by itself after a reconnect.)
     * @private
     */
    _sync() {
        if (this._syncQueued) return;
        this._syncQueued = true;
        queueMicrotask(() => {
            this._syncQueued = false;
            // (an area feed is held in use by the same subscription, by its id)
            const layers = [...this._watchers.keys(), ...this._areaWatchers.keys()].sort();
            const wanted = layers.join(',');
            const connection = this._getHass()?.connection;
            if (wanted === this._subscribed || !connection || !this.available) return;
            this._subscribed = wanted;
            const turn = ++this._syncs;
            const previous = this._unsubscribe;
            this._unsubscribe = null;
            const open = layers.length
                ? connection.subscribeMessage(() => { /* nothing arrives on it: it only holds the layers */ }, { type: 'lcards/weather/subscribe', layers })
                : Promise.resolve(null);
            open.then((/** @type {any} */ unsubscribe) => {
                // the new one is open before the old one closes, so a layer in both never falls out of use
                this._close(previous);
                if (this._syncs === turn) this._unsubscribe = unsubscribe;
                else this._close(unsubscribe);
            }, (/** @type {any} */ error) => {
                lcardsLog.warn('[WeatherLayerService] could not hold the layers in use', error?.message ?? error);
                this._close(previous);
                if (this._syncs === turn) this._subscribed = null;
            });
        });
    }

    /** End a subscription that may be gone already (its connection, or the integration, went) @private @param {any} unsubscribe */
    _close(unsubscribe) {
        try { Promise.resolve(unsubscribe?.()).catch(() => {}); } catch { /* gone */ }
    }

    /**
     * The integration started again while this page was open (a reload of its entry, a Home
     * Assistant restart): what the page holds in use is held in the one that has gone, so it is
     * held again, and the catalogue, the frame lists and the areas are read again.
     */
    restarted() {
        if (!this._watchers.size && !this._areaWatchers.size && !this._onFeedsWatchers.size) { this._catalogueLoad = null; this._feedListLoad = null; return; }
        this._subscribed = null;
        this._sync();
        this._reload();
    }

    /** Read everything a card on the page shows again @private */
    _reload() {
        this._feedListLoad = null;
        for (const feed of this._areaWatchers.keys()) this._loadAreas(feed, true);
        if (this._onFeedsWatchers.size) this._loadOnFeeds();
        this._catalogueLoad = null;
        this._loadCatalogue().then(() => { for (const key of this._watchers.keys()) this._loadFrames(key); });
    }

    /**
     * An event from the integration (IntegrationService passes them on).
     * @param {any} payload
     */
    handleEvent(payload) {
        if (payload?.action === 'weather_areas' && typeof payload.feed === 'string') {
            this._loadAreas(payload.feed, true);
            // (a page that lists the feeds shows how the check went)
            for (const callback of [...this._listeners]) callback();
            return;
        }
        if (payload?.action === 'weather_started') this.restarted();
        else if (payload?.action === 'weather_settings') this._reload();
        // (`weather_status`: a layer's fetch started to fail, or works again; its frame list says which)
        else if ((payload?.action === 'weather_frame' || payload?.action === 'weather_status') && typeof payload.layer === 'string') {
            if ([...this._watchers.keys()].some((key) => this.resolve(key) === payload.layer)) this._loadFrames(payload.layer);
            else for (const callback of [...this._listeners]) callback();
        }
    }

    /**
     * Ask the integration for a frame the cache lacks, without loading it. The fetch runs on the
     * server; the stored frame is announced (`weather_frame`), the layer's frame list is read
     * again and its watchers hear. (An HTTP request for the frame would answer 503 until then,
     * and every one of those is an error in the browser's console.)
     * @param {any} written - a layer id
     * @param {string | null} time - ISO 8601, UTC; null: the newest
     * @returns {Promise<'cached' | 'fetching' | 'none' | 'disabled' | 'error'>}
     */
    async requestFrame(written, time) {
        const id = this.resolve(written) ?? cleanLayerId(written);
        const connection = this._getHass()?.connection;
        if (!connection || !this.available) return 'error';
        try {
            const result = await connection.sendMessagePromise({ type: 'lcards/weather/request', layer: id, ...(time ? { time } : {}) });
            // (a frame the list does not have yet: read the list again)
            if (result?.state === 'cached' && !this._frames.get(id)?.frames?.some((/** @type {any} */ f) => f.time === result.time)) this._loadFrames(id);
            return ['cached', 'fetching', 'none', 'disabled'].includes(result?.state) ? result.state : 'error';
        } catch (error) {
            lcardsLog.debug(`[WeatherLayerService] request ${id} ${time ?? 'latest'} failed`, /** @type {any} */ (error)?.message ?? error);
            return 'error';
        }
    }

    /**
     * A field layer's legend picture as an object URL (kept for the life of the page), or
     * null: no legend, not enabled, or no integration. The integration fetches the picture
     * from the provider once and serves it from its cache.
     * @param {any} written - a layer id
     * @returns {Promise<string | null>}
     */
    loadLegend(written) {
        const id = this.resolve(written);
        const hass = this._getHass();
        if (!id || !this._catalogue?.layers?.[id]?.legend?.image || !hass?.fetchWithAuth || !this.available) return Promise.resolve(null);
        let load = this._legends.get(id);
        if (!load) {
            load = hass.fetchWithAuth(`${BASE}/${encodeURIComponent(id)}/legend`).then(async (/** @type {any} */ reply) => {
                if (reply.status !== 200) { this._legends.delete(id); return null; }
                return URL.createObjectURL(await reply.blob());
            }, () => { this._legends.delete(id); return null; });
            this._legends.set(id, /** @type {Promise<string | null>} */ (load));
        }
        return /** @type {Promise<string | null>} */ (load);
    }

    /**
     * Load one frame: the one at `time`, or the nearest earlier one within the layer's max_gap
     * (the endpoint decides, and says which it sent). Null time: the newest.
     * @param {any} written - a layer id
     * @param {string | null} time - ISO 8601, UTC
     * @param {number} [width] - ask for the frame scaled to this width (256, 512, 1024 or 2048)
     * @param {{ fresh?: boolean }} [opts] - fresh: check with the integration rather than use the
     *   browser's own copy (the frame was replaced by a newer model run, at the same address)
     * @returns {Promise<WeatherFrameResult>}
     */
    async loadFrame(written, time, width, opts = {}) {
        const id = this.resolve(written) ?? cleanLayerId(written);
        const hass = this._getHass();
        if (!hass?.fetchWithAuth || !this.available) return { status: 'error' };
        const size = width && SIZES.includes(width) ? `?size=${width}` : '';
        try {
            const reply = await hass.fetchWithAuth(`${BASE}/${encodeURIComponent(id)}/${time ? encodeURIComponent(time) : 'latest'}${size}`, opts.fresh ? { cache: 'no-cache' } : undefined);
            if (reply.status === 200) {
                return {
                    status: 'ok', blob: await reply.blob(),
                    dataTime: reply.headers.get('X-LCARdS-Data-Time') ?? time ?? undefined,
                    basis: reply.headers.get('X-LCARdS-Time-Basis') ?? 'observed',
                    run: reply.headers.get('X-LCARdS-Run'), source: reply.headers.get('X-LCARdS-Source'),
                    fetched: reply.headers.get('X-LCARdS-Fetched') || null,
                    extent: parseExtent(reply.headers.get('X-LCARdS-Extent'))
                };
            }
            if (reply.status === 503) return { status: 'fetching', retryAfter: Number(reply.headers.get('Retry-After')) || 10 };
            if (reply.status === 404) return { status: 'none', nearest: reply.headers.get('X-LCARdS-Nearest') };
            if (reply.status === 409) return { status: 'disabled' };
            return { status: 'error' };
        } catch (error) {
            lcardsLog.debug(`[WeatherLayerService] frame ${id} ${time ?? 'latest'} failed`, /** @type {any} */ (error)?.message ?? error);
            return { status: 'error' };
        }
    }
}
