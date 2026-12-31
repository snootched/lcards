/**
 * @fileoverview LCARdS Weather tab (LCARdS Config > Weather).
 *
 * Where an administrator decides which weather layers the household uses. Every
 * layer is off on a new installation, and nothing is ever fetched for a layer
 * that is not enabled.
 *
 * Sub-tabs, as the Connectivity tab has them:
 *
 * - Layers: a gallery of picture tiles (weather-layer-gallery.js), the layers
 *   that are on first, with a search and filter chips. A tile has the layer's
 *   picture (the newest one the cache holds, else a committed sample marked
 *   "Sample", else an icon), its provider, a status word and its switch. Picking a tile fills the
 *   detail pane (beside the gallery on a wide page, under the tile's row on a
 *   narrow one): a larger picture with the legend, labelled facts, the source in
 *   use (a picker where a layer has several), how much history is kept, Refresh
 *   and Clear, the layer's own use over 48 hours, and its credit.
 * - Alert feeds: outlines on a map (alert areas), each with its switch.
 * - Your own layers: off until an administrator allows them. A layer the user
 *   adds is fetched by the integration like a built-in one, under more guards
 *   (weather_layers/policy.py); the form's draft is turned into a catalogue
 *   entry by weather-user-layer-form.js.
 * - Use: what was asked of each provider and what the cache holds, live.
 * - Settings and credits: a key field where a source needs the user's own key
 *   (never sent back to a browser: the page only knows that one is stored), the
 *   cache's size with Clear all, and the full credit of every enabled source.
 *
 * It reads `lcards/weather/catalogue`, `status` and (administrators)
 * `settings/get`, and reads again when the integration says a frame was stored
 * or the settings changed (WeatherLayerService.listen). Others see it read-only.
 *
 * @element lcards-weather-sources-tab
 */
import { LitElement, html, svg, css, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { live } from 'lit/directives/live.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { surfaceStyles } from '../../editor/base/surface-styles.js';
import { showConfirmDeleteDialog } from '../../views/layout-edit-dialogs.js';
import { showConfirmDialog } from '../../utils/lcards-confirm-dialog.js';
import '../../editor/components/shared/lcards-form-section.js';
import '../../editor/components/shared/lcards-message.js';
import { renderInfoGuide } from '../../editor/components/shared/info-guide.js';
import { infoGuideStyles } from '../../editor/components/shared/info-guide-styles.js';
import { hostTiles, useTiles, useTotals, limitLines, sizeText, USE_SORTS } from './weather-use-view.js';
import { requestChart, downloadChart, cacheChart, layerChart, feedChart, SPANS } from './weather-use-charts.js';
import { cachedOfLayer, layerTiles, layerFacts, layerLine, feedOf, durationText, areaPicture, LAYER_FILTERS, SAMPLE_PICTURES } from './weather-layer-gallery.js';
import { bundleUrl } from '../../utils/bundle-url.js';
import { PREVIEW_COLORS } from '../../core/data-sources/processor-preview-chart.js';
import { renderFilterChips } from '../../editor/components/shared/filter-chips.js';
import './lcards-weather-use-chart.js';
import './lcards-places-view.js';
import { emptyAreaDraft, areaDraftProblems, emptyEntityDraft, entityDraftProblems, entityFeedId, emptyDraft, exampleDraft, draftFromLayer, draftProblems, layerFromDraft, userLayerId, STEP_CHOICES, HISTORY_CHOICES as USER_HISTORY, MIN_REFRESH_MINUTES } from './weather-user-layer-form.js';

/** How much history a layer may keep (the catalogue's own value is offered first) */
const HISTORY_CHOICES = [['PT3H', '3 hours'], ['PT12H', '12 hours'], ['P1D', '1 day'], ['P3D', '3 days'], ['P7D', '7 days']];
/** How often an alert feed is checked, seconds (areas.py REFRESH_CHOICES) */
const AREA_REFRESH_CHOICES = [5, 10, 15, 30].map((m) => ({ value: String(m * 60), label: `Every ${m} minutes` }));
const MB = 1024 * 1024;
/** Home Assistant's own log page, filtered to LCARdS (its address takes the filter) */
const LOG_LINK = '/config/logs?integration=lcards';
/** The charts' series colours, from the theme's palette */
const USE_COLOR_VARS = ['--lcars-orange', '--lcars-blue', '--lcars-yellow', '--lcars-violet', '--lcars-green', '--lcars-red', '--lcars-lilac', '--lcars-african-violet'];

/** The ground under a layer's picture: the committed night map (a layer is mostly see-through) */
const GROUND_PICTURE = bundleUrl('/lcards/images/nasa-black-marble-earth-night-2048.webp');
/** The page is wide enough for the detail pane beside the gallery, px */
const WIDE_FROM = 1100;
/** The fields of the forms that must be filled in (the rest show no asterisk) */
const REQUIRED_FIELDS = new Set(['name', 'url', 'wmsLayers', 'credit', 'creditUrl', 'keyName', 'refresh']);


/** A time as the page shows it: today's as a clock time, older with its date @param {string | null | undefined} iso */
function whenText(iso) {
    const d = new Date(iso ?? '');
    if (!Number.isFinite(d.getTime())) return '-';
    const sameDay = d.toDateString() === new Date().toDateString();
    return sameDay ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export class LCARdSWeatherSourcesTab extends LitElement {
    static get properties() {
        return {
            hass: { type: Object },
            _catalogue: { type: Object, state: true },
            _status: { type: Object, state: true },
            _settings: { type: Object, state: true },
            _loaded: { type: Boolean, state: true },
            _error: { type: String, state: true },
            _busy: { type: String, state: true },
            _keyDraft: { type: Object, state: true },
            _draft: { type: Object, state: true },
            _tried: { type: Boolean, state: true },
            _trial: { type: Object, state: true },
            _areaFeeds: { type: Object, state: true },
            _areaDraft: { type: Object, state: true },
            _areaTried: { type: Boolean, state: true },
            _entityDraft: { type: Object, state: true },
            _stats: { type: Object, state: true },
            _useSpan: { type: String, state: true },
            _useSort: { type: String, state: true },
            _usePick: { type: String, state: true },
            _useAll: { type: Boolean, state: true },
            _subTab: { type: String, state: true },
            _search: { type: String, state: true },
            _filter: { type: String, state: true },
            _picked: { type: String, state: true },
            _pickedSource: { type: String, state: true },
            _pickedArea: { type: String, state: true },
            _areaPictures: { type: Object, state: true },
            _wide: { type: Boolean, state: true },
            _pictures: { type: Object, state: true }
        };
    }

    constructor() {
        super();
        /** @type {any} */
        this.hass = null;
        /** @type {any} */
        this._catalogue = null;
        /** @type {any} */
        this._status = null;
        /** @type {any} */
        this._settings = null;
        this._loaded = false;
        this._error = '';
        this._busy = '';
        /** @type {Record<string, string>} */
        this._keyDraft = {};
        /** The user layer being added or changed, null when the form is closed @type {import('./weather-user-layer-form.js').UserLayerDraft | null} */
        this._draft = null;
        /** Save was pressed: the form shows what is missing */
        this._tried = false;
        /** A test of the form's layer: { busy } while it runs, then the server's answer @type {any} */
        this._trial = null;
        /** The alert feeds (outlines on a map), as lcards/weather/areas lists them @type {Record<string, any>} */
        this._areaFeeds = {};
        /** An alert feed of the user's own being added, null when its form is closed @type {any} */
        this._areaDraft = null;
        this._areaTried = false;
        /** A feed made of an entity's alerts being added, null when its form is closed @type {{ name: string, entity: string, place: string } | null} */
        this._entityDraft = null;
        /** What was fetched and what the cache holds, per feed (lcards/weather/stats; administrators) @type {any} */
        this._stats = null;
        /** The Use section's choices: the span of its charts, what the by-layer chart counts, the provider shown */
        /** @type {'hours' | 'days'} */
        this._useSpan = 'hours';
        /** @type {'bytes' | 'requests' | 'stored' | 'failed'} */
        /** @type {'bytes' | 'requests' | 'cache' | 'failed'} what the feed tiles of Usage sort by */
        this._useSort = 'bytes';
        /** The tile picked in Usage: `host:<address>`, `feed:<key>`, or '' for all layers together */
        this._usePick = '';
        /** Whether Usage shows every feed tile, or the first few */
        this._useAll = false;
        /** The open sub-tab: places, sources, layers, areas or usage (`?tab=weather&sub=use` opens on one) */
        // (older links: Your own layers and Settings and credits are Sources now, Use is Usage)
        const sub = new URLSearchParams(window.location.search).get('sub') ?? 'places';
        this._subTab = /** @type {Record<string, string>} */ ({ own: 'sources', settings: 'sources', use: 'usage' })[sub] ?? sub;
        /** The tile picked in the Sources gallery: a source id, `own:<layer id>`, or `new` (the form for a new one) */
        this._pickedSource = '';
        /** The feed picked in the Alert feeds gallery (an id, or `new` while the form is open) */
        this._pickedArea = '';
        /** A picture for each feed that is on: its areas over its coverage (weather-layer-gallery.js areaPicture) */
        this._areaPictures = {};
        /** @type {Map<string, string>} what each feed's picture was drawn from (its tag) */
        this._areaPictureOf = new Map();
        /** The gallery's search text and filter chip */
        this._search = '';
        this._filter = 'all';
        /** The layer whose detail shows ('' on a narrow page: none; on a wide one: the first) */
        this._picked = '';
        this._wide = false;
        /** Pictures as object URLs: a layer's newest cached one by `<id>|<width>`, a legend by `legend|<id>` @type {Map<string, string>} */
        this._pictures = new Map();
        /** What each picture was loaded for (the layer's newest frame then), so a newer one is loaded again @type {Map<string, string>} */
        this._pictureOf = new Map();
        /** @type {ResizeObserver | null} */
        this._sizeWatch = null;
        /** @type {(() => void) | null} the open subscription to the counters */
        this._statsStop = null;
        this._statsAsking = false;
        /** @type {any[]} */
        this._again3 = [];
        /** @type {any} the connection whose reconnects are watched */
        this._watched = null;
        /** @type {(() => void) | null} */
        this._stop = null;
        this._reading = false;
        this._again = false;
        /** Tries while the integration has not answered yet (the page opened on this tab) */
        this._waited = 0;
        /** @type {ReturnType<typeof setTimeout> | undefined} */
        this._waitTimer = undefined;
    }

    /** The connection came back: everything is read again, a few times (the integration loads after the socket) */
    _onReconnect = () => {
        this._statsStop = null;
        for (const timer of this._again3.splice(0)) clearTimeout(timer);
        for (const wait of [2000, 10000, 30000]) this._again3.push(setTimeout(() => { if (this.isConnected && !this._statsStop) this._read(); }, wait));
    };

    get _admin() { return this.hass?.user?.is_admin === true; }
    get _service() { return window.lcards?.core?.weatherLayerService ?? null; }

    connectedCallback() {
        super.connectedCallback();
        this._stop = this._service?.listen(() => this._read()) ?? null;
        this._read();
        // the detail pane stands beside the gallery on a wide page, under the picked tile's row on a narrow one
        this._sizeWatch = new ResizeObserver((entries) => {
            const wide = (entries[0]?.contentRect.width ?? 0) >= WIDE_FROM;
            if (wide !== this._wide) this._wide = wide;
        });
        this._sizeWatch.observe(this);
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._stop?.();
        this._stop = null;
        clearTimeout(this._waitTimer);
        this._sizeWatch?.disconnect();
        this._sizeWatch = null;
        for (const [key, url] of this._pictures) if (!key.startsWith('legend|')) URL.revokeObjectURL(url);
        this._pictures = new Map();
        this._pictureOf.clear();
        this._unwatchStats();
        this._watched?.removeEventListener?.('ready', this._onReconnect);
        this._watched = null;
        for (const timer of this._again3.splice(0)) clearTimeout(timer);
    }

    /**
     * The counters, live: one subscription while the page is open (administrators). The integration
     * sends them at once and again shortly after anything changes, so nothing here asks twice.
     */
    _watchStats() {
        const connection = this.hass?.connection;
        if (!this._admin || this._statsStop || this._statsAsking || !connection?.subscribeMessage) return;
        // (Home Assistant is back after a restart: the subscription went with the old socket, and the
        // integration may answer a little later than the socket does)
        if (this._watched !== connection) {
            this._watched?.removeEventListener?.('ready', this._onReconnect);
            this._watched = connection;
            connection.addEventListener?.('ready', this._onReconnect);
        }
        this._statsAsking = true;
        connection.subscribeMessage((/** @type {any} */ payload) => { this._stats = payload; }, { type: 'lcards/weather/stats/subscribe' }, { resubscribe: false })
            .then((/** @type {() => void} */ stop) => {
                this._statsAsking = false;
                if (!this.isConnected) { Promise.resolve(stop()).catch(() => {}); return; }
                this._statsStop = stop;
            }, () => {
                this._statsAsking = false;
                // (an integration from before the live counters: one read, or none at all, and the section stays away)
                this._send({ type: 'lcards/weather/stats' }).then((/** @type {any} */ s) => { this._stats = s; }, () => { this._stats = null; });
            });
    }

    _unwatchStats() {
        const stop = this._statsStop;
        this._statsStop = null;
        if (stop) Promise.resolve().then(stop).catch(() => {});
    }

    /** @param {import('lit').PropertyValues} changed */
    updated(changed) {
        // the first hass, or the integration's answer, may arrive after the tab
        if (changed.has('hass') && !this._loaded && !this._reading) this._read();
    }

    /** @param {Record<string, any>} message */
    _send(message) {
        return this.hass.connection.sendMessagePromise(message);
    }

    /** Read the catalogue, the status and (administrators) the settings. One read at a time; a change meanwhile reads once more. */
    async _read() {
        if (!this.hass?.connection || !this._service?.available) {
            // (the page was opened on this tab: the integration's answer may come a moment after it, and
            // nothing else changes here to render again)
            if (!this._loaded && this.isConnected && this._waited < 15) {
                this._waited++;
                clearTimeout(this._waitTimer);
                this._waitTimer = setTimeout(() => this._read(), 1000);
            }
            return;
        }
        if (this._reading) { this._again = true; return; }
        this._reading = true;
        try {
            const [catalogue, status, settings] = await Promise.all([
                this._send({ type: 'lcards/weather/catalogue' }),
                this._send({ type: 'lcards/weather/status' }),
                this._admin ? this._send({ type: 'lcards/weather/settings/get' }) : Promise.resolve(null),
            ]);
            this._catalogue = catalogue;
            this._status = status;
            this._settings = settings;
            // (an integration from before alert feeds has no such command: the section then stays away)
            this._areaFeeds = await this._send({ type: 'lcards/weather/areas' }).then((/** @type {any} */ r) => r?.feeds ?? {}, () => ({}));
            this._watchStats();
            this._loaded = true;
            this._loadPictures();
            this._loadAreaPictures();
        } catch (error) {
            lcardsLog.warn('[WeatherSourcesTab] could not read the weather layers', error);
            this._error = `The weather layers could not be read: ${/** @type {any} */ (error)?.message ?? error}`;
            this._loaded = true;
        } finally {
            this._reading = false;
            if (this._again) { this._again = false; this._read(); }
        }
    }

    /**
     * Change settings, then read everything again.
     * @param {Record<string, any>} changes @param {string} [busy] - what is being changed (its control waits)
     */
    async _set(changes, busy = '') {
        this._busy = busy;
        this._error = '';
        let ok = true;
        try {
            this._settings = await this._send({ type: 'lcards/weather/settings/set', changes });
        } catch (error) {
            ok = false;
            this._error = `That could not be saved: ${/** @type {any} */ (error)?.message ?? error}`;
        }
        this._busy = '';
        await this._read();
        return ok;
    }

    /** @param {Partial<import('./weather-user-layer-form.js').UserLayerDraft>} patch */
    _edit(patch) {
        if (this._draft) { this._draft = { ...this._draft, ...patch }; this._trial = null; }
    }

    async _saveDraft() {
        if (!this._draft) return;
        this._tried = true;
        const taken = Object.keys(this._settings?.user?.layers ?? {});
        if (Object.keys(draftProblems(this._draft, { taken, allowLocal: !!this._settings?.allow_local_sources })).length) return;
        const { id, entry } = layerFromDraft(this._draft);
        // (a key typed in the form is saved with the layer, in the same change: it is never part of the layer)
        const key = this._draft.needsKey ? this._draft.key.trim() : '';
        // A source for a built-in layer never switches that layer over by itself: a display keeps its
        // pictures until someone says so. Asked here, once, when the layer does not use this source yet.
        const target = this._draft.replaces ? this._catalogue?.layers?.[this._draft.replaces] : null;
        let use = false;
        if (target && target.source !== id) {
            const from = this._catalogue?.sources?.[target.source]?.name ?? target.source;
            use = await showConfirmDialog({
                title: `Use it for ${target.name} now?`,
                message: `${target.name} takes its pictures from ${from}. Every dashboard that shows ${target.name} would show ${this._draft.name.trim()} instead.\n\nNot now saves the source without switching: pick it later in the Source list of ${target.name}, under Layers.`,
                confirmText: 'Use it now', dismissText: 'Not now', startEl: this
            });
            if (!this._draft) return;
        }
        // (saved: the form closes on the source it made, which stays the picked one)
        const changes = { user_layers: { [id]: entry }, ...(key ? { keys: { [id]: key } } : {}), ...(use ? { layers: { [this._draft.replaces]: { source: id } } } : {}) };
        if (await this._set(changes, 'user:save')) { this._draft = null; this._tried = false; this._trial = null; this._pickedSource = `own:${id}`; }
    }

    /** Test the layer as the form has it: the server fetches one picture and stores nothing. */
    async _testDraft() {
        if (!this._draft || this._trial?.busy) return;
        this._tried = true;
        const taken = Object.keys(this._settings?.user?.layers ?? {});
        if (Object.keys(draftProblems(this._draft, { taken, allowLocal: !!this._settings?.allow_local_sources })).length) return;
        const { id, entry } = layerFromDraft(this._draft);
        const draft = this._draft;
        this._trial = { busy: true };
        /** @type {any} */
        let result;
        try {
            // (the key typed here goes with the test and is kept nowhere; without one the integration sends
            // the stored key, and only to the address it was stored for)
            const key = draft.needsKey ? draft.key.trim() : '';
            result = await this._send({ type: 'lcards/weather/user_layer/test', layer: id, entry, ...(key ? { key } : {}) });
        } catch (error) {
            result = { ok: false, error: /** @type {any} */ (error)?.message ?? String(error) };
        }
        // (the form changed meanwhile: that answer is for another layer)
        if (this._draft === draft) this._trial = result;
    }

    /** @param {string} id @param {string} name */
    async _removeUserLayer(id, name) {
        const ok = await showConfirmDeleteDialog({
            title: `Delete ${name}?`,
            message: 'The layer, its key and its cached pictures are deleted. A dashboard that shows it shows nothing there until the layer is added again.',
            confirmText: 'Delete'
        });
        if (ok) this._set({ user_layers: { [id]: null } }, `user:remove:${id}`);
    }

    /** @param {string} id @param {string} name */
    async _removeAreaFeed(id, name) {
        const ok = await showConfirmDeleteDialog({
            title: `Delete ${name}?`,
            message: 'The feed and the areas it last received are deleted. A dashboard that draws it draws nothing there until the feed is added again.',
            confirmText: 'Delete'
        });
        if (ok) this._set({ [this._areaFeeds[id]?.entity ? 'entity_areas' : 'user_areas']: { [id]: null } }, `area:remove:${id}`);
    }

    /** @param {string} type @param {string | null} layer */
    async _run(type, layer) {
        this._busy = `${type}:${layer ?? ''}`;
        this._error = '';
        try {
            await this._send({ type: `lcards/weather/${type}`, ...(layer ? { layer } : {}) });
        } catch (error) {
            this._error = `That did not work: ${/** @type {any} */ (error)?.message ?? error}`;
        }
        this._busy = '';
        await this._read();
    }

    /**
     * A layer's newest cached picture, as the integration hands it out to a page that only looks
     * (`?peek=1`: the layer is not marked as used and nothing is fetched). Loaded once per frame.
     * @param {string} id @param {number} width @param {string} frame - what the cache holds now (its newest frame's time)
     */
    async _loadPicture(id, width, frame) {
        const key = `${id}|${width}`;
        if (this._pictureOf.get(key) === frame) return;
        this._pictureOf.set(key, frame);
        const blob = await this._service?.peekFrame(id, width);
        if (!this.isConnected || this._pictureOf.get(key) !== frame) return;
        const next = new Map(this._pictures);
        const old = next.get(key);
        if (old) URL.revokeObjectURL(old);
        if (blob) next.set(key, URL.createObjectURL(blob)); else next.delete(key);
        this._pictures = next;
    }

    /** The pictures the page shows now: a small one for each layer that holds frames, a larger one and the legend for the picked layer. */
    _loadPictures() {
        const service = this._service;
        if (!service?.canPeek) return;
        for (const [id, layer] of /** @type {[string, any][]} */ (Object.entries(this._catalogue?.layers ?? {}))) {
            const status = this._status?.layers?.[id] ?? {};
            const key = `${id}|512`;
            if (layer.enabled && status.frames) this._loadPicture(id, 512, String(status.newest ?? status.last_fetch ?? ''));
            else if (this._pictures.has(key)) {
                // (switched off, or cleared: its picture goes with its frames)
                const next = new Map(this._pictures);
                for (const k of [key, `${id}|1024`]) { const url = next.get(k); if (url) URL.revokeObjectURL(url); next.delete(k); this._pictureOf.delete(k); }
                this._pictures = next;
            }
        }
    }

    /**
     * A picture for each feed that is on, from the areas the server holds. Only a look
     * (`?peek=1`): it never counts as a display showing the feed, so nothing is fetched for it.
     * An integration from before the look draws no pictures.
     */
    async _loadAreaPictures() {
        const service = this._service;
        if (!service?.canPeekAreas) return;
        for (const [id, feed] of /** @type {[string, any][]} */ (Object.entries(this._areaFeeds ?? {}))) {
            if (!feed.enabled) {
                if (this._areaPictures[id]) { const { [id]: _gone, ...rest } = this._areaPictures; this._areaPictures = rest; this._areaPictureOf.delete(id); }
                continue;
            }
            // (drawn once for a set of areas: the count and the time of the last read name the set)
            const from = `${feed.count ?? 0}|${feed.fetched ?? ''}`;
            if (this._areaPictureOf.get(id) === from) continue;
            this._areaPictureOf.set(id, from);
            const areas = await service.peekAreas(id);
            if (areas) this._areaPictures = { ...this._areaPictures, [id]: areaPicture(areas, feed.coverage) };
        }
    }

    /** The picked layer's larger picture and, for a field, its legend. @param {string} id */
    _loadDetailPictures(id) {
        const layer = this._catalogue?.layers?.[id];
        const status = this._status?.layers?.[id] ?? {};
        const service = this._service;
        if (!layer?.enabled || !service) return;
        if (service.canPeek && status.frames) this._loadPicture(id, 1024, String(status.newest ?? status.last_fetch ?? ''));
        const key = `legend|${id}`;
        if (layer.legend?.image && !this._pictureOf.has(key)) {
            this._pictureOf.set(key, 'asked');
            Promise.resolve(service.catalogue()).then(() => service.loadLegend(id)).then((/** @type {string | null} */ url) => {
                if (url && this.isConnected) this._pictures = new Map(this._pictures).set(key, url);
            }, () => {});
        }
    }

    /**
     * Switch a layer on or off. Off deletes its pictures at once, so that is asked first.
     * @param {import('./weather-layer-gallery.js').LayerTile} tile @param {any} control - the switch
     */
    async _toggleLayer(tile, control) {
        const on = !!control.checked;
        const cached = cachedOfLayer(tile.id, this._status?.layers?.[tile.id], this._stats);
        if (!on && cached.frames) {
            const ok = await showConfirmDeleteDialog({
                title: `Switch off ${tile.name}?`,
                message: `Its ${cached.frames === 1 ? 'cached picture is' : `${cached.frames} cached pictures are`} deleted (${sizeText(cached.bytes)}). Dashboards that show the layer show nothing there until it is on again.`,
                confirmText: 'Switch off'
            });
            if (!ok) { control.checked = true; return; }
        }
        this._set({ layers: { [tile.id]: { enabled: on } } }, `enable:${tile.id}`);
    }

    /**
     * Switch an alert feed on or off. Off deletes the alerts it last received, so that is asked
     * first; the alerts of an entity stay with the entity, so nothing is lost there.
     * @param {string} id @param {any} feed @param {any} control - the switch
     */
    async _toggleAreaFeed(id, feed, control) {
        const on = !!control.checked;
        if (!on && !feed.entity && feed.fetched) {
            const ok = await showConfirmDeleteDialog({
                title: `Switch off ${feed.name}?`,
                message: `Its cached alerts are deleted${feed.count ? ` (${feed.count} ${feed.count === 1 ? 'area' : 'areas'})` : ''}. Dashboards that use the feed show none of its alerts until it is on again.`,
                confirmText: 'Switch off'
            });
            if (!ok) { control.checked = true; return; }
        }
        this._set({ areas: { [id]: { enabled: on } } }, `area:${id}`);
    }

    /** Delete a layer's cached pictures, after asking. @param {import('./weather-layer-gallery.js').LayerTile} tile */
    async _clearLayer(tile) {
        const status = this._status?.layers?.[tile.id] ?? {};
        const ok = await showConfirmDeleteDialog({
            title: `Clear ${tile.name}?`,
            message: `Its ${status.frames === 1 ? 'cached picture is' : `${status.frames ?? 0} cached pictures are`} deleted (${sizeText(status.bytes ?? 0)}). They are fetched again while a display shows the layer; one that only offers its newest picture starts its history again.`,
            confirmText: 'Clear'
        });
        if (ok) this._run('clear', tile.id);
    }

    /** Delete a source's stored key, after asking. @param {string} id @param {string} name */
    async _deleteKey(id, name) {
        const ok = await showConfirmDeleteDialog({
            title: `Delete the key of ${name}?`,
            message: 'The stored key is deleted. Layers from this source stop until a key is entered again.',
            confirmText: 'Delete'
        });
        if (ok) this._set({ keys: { [id]: null } });
    }

    /** @param {Event} e */
    _onSubTab(e) {
        const value = /** @type {any} */ (e.target)?.activeTab?.getAttribute('value');
        if (value) this._subTab = value;
    }

    async _clearAll() {
        const ok = await showConfirmDeleteDialog({
            title: 'Clear every weather picture?',
            message: 'All cached weather pictures are deleted. They are fetched again as displays show their layers; a layer that only offers its newest picture starts its history again.',
            confirmText: 'Clear all'
        });
        if (ok) this._run('clear', null);
    }

    render() {
        if (!this._service?.available) {
            return html`<div class="studio-layout"><div class="scrollable-body">
                <lcards-message type="info" message="Weather layers need a newer LCARdS integration than the one running. Update LCARdS and restart Home Assistant."></lcards-message>
            </div></div>`;
        }
        if (!this._loaded) return html`<div class="studio-layout"><div class="scrollable-body"><ha-spinner size="small" aria-label="Loading weather sources"></ha-spinner></div></div>`;
        const admin = this._admin;
        const layers = /** @type {[string, any][]} */ (Object.entries(this._catalogue?.layers ?? {}));
        const tiles = layerTiles(this._catalogue, this._status, { search: this._search, filter: this._filter });
        const feeds = Object.values(this._areaFeeds);
        // (where you look, then in the order of the guide above them: who publishes, what they give, what it costs)
        const tabs = [
            { id: 'places', icon: 'mdi:map-marker-outline', label: 'Places' },
            // (every source: the built-in providers, and for an administrator the sources of their own)
            { id: 'sources', icon: 'mdi:satellite-uplink', label: `Sources · ${new Set([...Object.keys(this._catalogue?.sources ?? {}), ...(admin ? Object.keys(this._settings?.user?.layers ?? {}) : [])]).size}` },
            { id: 'layers', icon: 'mdi:layers-outline', label: `Layers · ${tiles.enabled} on` },
            ...(feeds.length ? [{ id: 'areas', icon: 'mdi:vector-polygon', label: `Alert feeds · ${feeds.filter((f) => f.enabled).length} on` }] : []),
            ...(admin && this._stats ? [{ id: 'usage', icon: 'mdi:chart-box-outline', label: 'Usage' }] : []),
        ];
        const tab = tabs.some((t) => t.id === this._subTab) ? this._subTab : 'places';
        return html`
            <div class="studio-layout"><div class="scrollable-body">
                <lcards-message type="warning" data-disclaimer message="For display only. Weather data is shown as received and can be late, incomplete or wrong. LCARdS is for interest and entertainment, not a safety device: follow your official weather service."></lcards-message>
                ${admin ? nothing : html`<lcards-message type="info" message="Only an administrator can change weather sources."></lcards-message>`}
                ${this._error ? html`<lcards-message type="error" .message=${this._error}></lcards-message>` : nothing}
                ${this._renderOverview(tabs)}
                <ha-tab-group @wa-tab-show=${this._onSubTab}>
                    ${tabs.map((t) => html`
                        <ha-tab-group-tab value=${t.id} data-sub-tab=${t.id} ?active=${tab === t.id}>
                            <ha-icon icon=${t.icon}></ha-icon>
                            ${t.label}
                        </ha-tab-group-tab>`)}
                </ha-tab-group>
                <div class="tab-panel" data-panel=${tab}>
                    ${this._renderGuide(tab)}
                    ${tab === 'places' ? html`<lcards-places-view .hass=${this.hass}></lcards-places-view>`
                        : tab === 'areas' ? this._renderAreaFeeds(admin)
                        : tab === 'sources' ? this._renderSourcesTab(layers, admin)
                        : tab === 'usage' ? this._renderUse(admin)
                        : this._renderGallery(tiles, admin)}
                </div>
            </div></div>
        `;
    }

    /**
     * The guide above the sub-tabs, closed until it is opened: how a source becomes a layer or an alert feed,
     * how the integration fetches and keeps it, and how a display uses it. Four boxes, each naming the
     * sub-tab that deals with it.
     * @param {{ id: string }[]} tabs - the sub-tabs there are (a box links only to one that is there)
     */
    _renderOverview(tabs) {
        const to = (/** @type {string} */ id, /** @type {string} */ text) => (tabs.some((t) => t.id === id)
            ? html`<a href="#" data-guide-tab=${id} @click=${(/** @type {Event} */ e) => { e.preventDefault(); this._subTab = id; }}>${text}</a>`
            : text);
        const box = (/** @type {string} */ title, /** @type {any} */ body) => html`<div class="flow-box"><div class="flow-title">${title}</div><div>${body}</div></div>`;
        const arrow = html`<ha-icon class="flow-arrow" icon="mdi:arrow-right" aria-hidden="true"></ha-icon>`;
        return renderInfoGuide({
            id: 'weather-overview',
            header: 'How weather sources work',
            body: html`
                <div class="flow" role="list">
                    ${box('1 · Sources', html`Who publishes the data: weather services, and addresses of your own. ${to('sources', 'Sources')} lists them with their terms and credits.`)}
                    ${arrow}
                    ${box('2 · Layers and alert feeds', html`What a source gives: a picture of the weather over the globe (a ${to('layers', 'layer')}), or outlined areas with a text (an ${to('areas', 'alert feed')}). Each is off until you switch it on.`)}
                    ${arrow}
                    ${box('3 · The integration', html`The LCARdS integration fetches what is switched on, on each one's own schedule, and keeps it in a cache. ${to('usage', 'Usage')} shows the traffic and the disk.`)}
                    ${arrow}
                    ${box('4 · Your displays', html`A weather console or an Astrometrics card asks the integration for what it shows, over your ${to('places', 'places')}. A display never contacts a source itself.`)}
                </div>
                <p class="lead">Not here: lightning, earthquakes and trackers are entities your Home Assistant already has. A console draws them directly, with nothing to switch on in this tab.</p>`
        });
    }

    /**
     * A guide's topics: titled blocks side by side, as many in a row as fit, each with a sentence or two.
     * @param {[string, string, any][]} topics - an icon, a title, the text
     */
    _topics(topics) {
        return html`<div class="topics">
            ${topics.map(([icon, title, body]) => html`
                <section class="topic">
                    <h4><ha-icon icon=${icon} aria-hidden="true"></ha-icon>${title}</h4>
                    <div>${body}</div>
                </section>`)}
        </div>`;
    }

    /**
     * A sub-tab's own guide, at its top, closed until it is opened: what the sub-tab is about in a
     * sentence, then its topics.
     * @param {string} tab
     */
    _renderGuide(tab) {
        if (tab === 'places') {
            return renderInfoGuide({
                id: 'weather-places',
                header: 'How places work',
                body: html`
                    <p class="lead">A place is somewhere you want to know the weather: your home, a cottage, a city. You set it up once, here.</p>
                    ${this._topics([
                        ['mdi:map-marker-outline', 'Where it is', 'A place follows a zone, a person or a tracker, or stands at coordinates you type. It needs no zone of its own, and it can have several: each is a circle on its street map.'],
                        ['mdi:link-variant', 'What it links', 'Link a weather entity and the sensors of its service come along. Add a garden station, or follow an area or a label: what you add to those later joins the place by itself.'],
                        ['mdi:format-list-numbered', 'One answer from several sources', 'For each reading the first source that has it is used, and the next one fills the gaps. Drag the sources into your order, or choose a source for a single reading in the table.'],
                        ['mdi:map-search-outline', 'Nothing to link for the map', 'Alerts, lightning, events and trackers have coordinates. A console finds those near a place by itself.'],
                    ])}`
            });
        }
        if (tab === 'areas') {
            return renderInfoGuide({
                id: 'weather-areas',
                header: 'How alert feeds work',
                body: html`
                    <p class="lead">An alert feed brings weather alerts to your consoles. A console draws them on the map, lists them, and tells you which ones lie over your places.</p>
                    ${this._topics([
                        ['mdi:toggle-switch-outline', 'Switch it on', html`Every feed starts switched off. Once it is on, LCARdS reads it as often as <em>Check for changes</em> says.`],
                        ['mdi:eye-outline', 'For looking, not for notifying', html`A feed makes no entities. For a notification or an automation, add an alert integration under Settings > Devices &amp; services as well.`],
                    ])}
                    <h4>Three ways to get alerts</h4>
                    <table class="guide-table">
                        <thead><tr><th>Use</th><th>When</th><th>On the map</th></tr></thead>
                        <tbody>
                            <tr><td>A built-in feed</td><td>Your country is in the list below</td><td>The alert's outline</td></tr>
                            <tr><td>A feed of your own</td><td>Your weather service has a link to its alerts as GeoJSON</td><td>The alert's outline</td></tr>
                            <tr><td>An entity</td><td>An integration already gives you an alert sensor</td><td>A dashed ring round the place you name</td></tr>
                        </tbody>
                    </table>
                    <h4>What a feed of your own needs</h4>
                    <p class="lead">Each alert needs an outline (a Polygon or MultiPolygon); one without an outline is left out. LCARdS reads the rest from these properties, in capitals or not:</p>
                    <table class="guide-table">
                        <thead><tr><th>For the alert's</th><th>Property</th></tr></thead>
                        <tbody>
                            <tr><td>Title</td><td><code>headline</code> or <code>title</code></td></tr>
                            <tr><td>Severity</td><td><code>severity</code></td></tr>
                            <tr><td>Start and end</td><td><code>onset</code> and <code>expires</code></td></tr>
                        </tbody>
                    </table>
                    <p class="lead">Earthquakes and lightning are points, not areas. Add them to Home Assistant as an integration, and a console shows them as events.</p>`
            });
        }
        if (tab === 'sources') {
            return renderInfoGuide({
                id: 'weather-sources',
                header: 'How sources work',
                body: html`
                    <p class="lead">A source is whoever publishes the data: a weather service, or an address you add yourself.</p>
                    ${this._topics([
                        ['mdi:format-list-bulleted', 'What the list shows', 'Each source with the layers and feeds it gives, whether they are in use, its terms, and the credit it asks for.'],
                        ['mdi:key-outline', 'Sources that need a key', 'Type your key in the source\'s own field. Home Assistant stores it and never sends it back to a browser.'],
                        ['mdi:plus-circle-outline', 'Add your own', 'First allow your own layers, then add one: a name, an address, what to ask for, how often, and the credit.'],
                        ['mdi:swap-horizontal', 'Replace a built-in layer', 'If your source gives a layer LCARdS already has, you are asked which one to use. You can change it later on the layer\'s page.'],
                    ])}`
            });
        }
        if (tab === 'usage') {
            return renderInfoGuide({
                id: 'weather-usage',
                header: 'How to read usage',
                body: html`
                    <p class="lead">This page shows how much LCARdS has fetched from each source, and how much of it is kept on disk.</p>
                    ${this._topics([
                        ['mdi:chart-bar', 'What is counted', 'Every request to a source, what came back, and the size of the pictures kept, by source and by layer.'],
                        ['mdi:monitor-eye', 'In use', 'A display is showing the layer or feed right now. Something switched off is never fetched.'],
                        ['mdi:speedometer', 'Limits', 'LCARdS holds itself to a number of requests a day and a minute for each provider, so it stays a polite guest. The limits are listed on this page.'],
                    ])}`
            });
        }
        return renderInfoGuide({
            id: 'weather-layers',
            header: 'How layers work',
            body: html`
                <p class="lead">A layer is one kind of weather drawn on the globe and the maps: clouds, radar, air temperature. Switch on the ones you want, and your consoles list them. Nothing is fetched for a layer that is off.</p>
                ${this._topics([
                    ['mdi:layers-outline', 'Two kinds', 'A field colours the whole ground, such as air temperature. An overlay lies on top and lets the ground show through, such as clouds or radar. A console can show several at once.'],
                    ['mdi:satellite-uplink', 'Where it comes from', 'Some layers have more than one source. Pick a layer to see its page, and choose the source there.'],
                    ['mdi:history', 'How far back it goes', html`<em>On the timeline</em> says how far back you can move a console for this layer. <em>Keep</em> changes it: more history takes more disk.`],
                    ['mdi:refresh', 'Refresh and Clear', 'Refresh fetches the layer now. Clear deletes its stored pictures; they come back while a display shows the layer.'],
                ])}`
        });
    }

    /**
     * The Layers sub-tab: search and filter, the tiles in two groups, and the picked layer's detail.
     * @param {ReturnType<typeof layerTiles>} tiles @param {boolean} admin
     */
    _renderGallery(tiles, admin) {
        const all = [...tiles.on, ...tiles.off];
        // (a wide page always has a layer in its pane; a narrow one opens the detail only for a tile that was picked)
        const picked = all.find((t) => t.id === this._picked) ?? (this._wide ? all[0] ?? null : null);
        if (picked) this._loadDetailPictures(picked.id);
        const group = (/** @type {string} */ name, /** @type {string} */ key, /** @type {import('./weather-layer-gallery.js').LayerTile[]} */ list) => (list.length ? html`
            <div class="group-head" data-group-head=${key}>${name} · ${list.length}</div>
            <div class="tiles" data-group=${key}>
                ${repeat(list, (t) => t.id, (t) => html`
                    ${this._renderTile(t, admin, picked?.id === t.id)}
                    ${!this._wide && picked?.id === t.id ? html`<div class="detail in-grid">${this._renderDetail(t, admin)}</div>` : nothing}`)}
            </div>` : nothing);
        return html`
            ${tiles.enabled ? nothing : html`<lcards-message type="info" message="No weather layer is enabled yet. Switch on the layers your dashboards use; nothing is fetched for a layer that is off."></lcards-message>`}
            <div class="gallery" ?data-wide=${this._wide}>
                <div class="gallery-main">
                    <div class="gallery-bar">
                        <ha-input class="search" type="search" label="Search layers" autocomplete="off" .value=${this._search} data-action="search-layers"
                            @input=${(/** @type {any} */ e) => { this._search = e.target.value ?? ''; }}></ha-input>
                        ${renderFilterChips({
                            options: LAYER_FILTERS.filter(([value]) => value === 'all' || tiles.counts[value]).map(([value, label]) => ({ value, label: `${label} ${tiles.counts[value]}` })),
                            selected: this._filter, onSelect: (v) => { this._filter = v; }, className: 'layer-filter'
                        })}
                    </div>
                    ${group('On', 'on', tiles.on)}
                    ${group('Available', 'off', tiles.off)}
                    ${all.length ? nothing : html`<div class="hint" data-no-layers>No layer matches.</div>`}
                </div>
                ${this._wide ? html`<div class="detail side">${picked ? this._renderDetail(picked, admin) : html`<div class="hint">Pick a layer to see what it is and what it costs.</div>`}</div>` : nothing}
            </div>
        `;
    }

    /**
     * A layer's picture over the ground map: the newest one the cache holds, else a committed
     * sample, else an icon by kind. A layer that covers a box stands on its box.
     * @param {import('./weather-layer-gallery.js').LayerTile} tile @param {number} width - 512 (a tile) or 1024 (the detail)
     */
    _renderPicture(tile, width) {
        const live = this._pictures.get(`${tile.id}|${width}`) ?? this._pictures.get(`${tile.id}|512`);
        const sample = SAMPLE_PICTURES.includes(tile.id) ? bundleUrl(`/lcards/images/weather-layers/${tile.id}.webp`) : null;
        const box = feedOf(tile.layer).coverage;
        // (a picture of a box: placed on the ground map where the box is, by its edges in degrees)
        const place = live && Array.isArray(box) && box.length === 4
            ? `left: ${((box[0] + 180) / 360) * 100}%; width: ${((box[2] - box[0]) / 360) * 100}%; top: ${((90 - box[3]) / 180) * 100}%; height: ${((box[3] - box[1]) / 180) * 100}%;`
            : '';
        return html`
            <div class="picture" style=${`background-image: url("${GROUND_PICTURE}")`} data-picture=${live ? 'live' : sample ? 'sample' : 'none'}>
                ${live ? html`<img src=${live} alt="" style=${place}>`
                    : sample ? html`<img src=${sample} alt=""><span class="sample">Sample</span>`
                    : html`<ha-icon icon=${tile.kind === 'field' ? 'mdi:gradient-horizontal' : 'mdi:weather-partly-cloudy'}></ha-icon>`}
            </div>`;
    }

    /** @param {import('./weather-layer-gallery.js').LayerTile} t @param {boolean} admin */
    _renderSwitch(t, admin) {
        return html`
            <ha-switch aria-label=${`${t.name}: on or off`} .checked=${live(t.on)} ?disabled=${!admin || this._busy === `enable:${t.id}`} data-switch=${t.id}
                @click=${(/** @type {Event} */ e) => e.stopPropagation()}
                @change=${(/** @type {any} */ e) => this._toggleLayer(t, e.target)}></ha-switch>`;
    }

    /** @param {import('./weather-layer-gallery.js').LayerTile} t @param {boolean} admin @param {boolean} picked */
    _renderTile(t, admin, picked) {
        // (on a narrow page a second pick of the same tile closes its detail)
        const pick = () => { this._picked = !this._wide && this._picked === t.id ? '' : t.id; };
        return html`
            <div class="tile" role="button" tabindex="0" data-layer=${t.id} ?data-picked=${picked} aria-pressed=${picked ? 'true' : 'false'}
                @click=${pick}
                @keydown=${(/** @type {KeyboardEvent} */ e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(); } }}>
                ${this._renderPicture(t, 512)}
                <span class="name">${t.name}</span>
                <span class="facts">${t.provider}</span>
                <div class="tile-foot">
                    ${t.status ? html`<span class="chip" data-tone=${t.status.tone} title=${t.status.hint}>${t.status.word}</span>` : html`<span></span>`}
                    ${this._renderSwitch(t, admin)}
                </div>
            </div>`;
    }

    /**
     * The picked layer: its picture and legend, what it is, labelled facts, its choices, its own
     * use and its credit.
     * @param {import('./weather-layer-gallery.js').LayerTile} t @param {boolean} admin
     */
    _renderDetail(t, admin) {
        const id = t.id, layer = t.layer;
        const status = this._status?.layers?.[id] ?? {};
        const feed = feedOf(layer);
        const source = this._catalogue?.sources?.[layer.source] ?? {};
        const sourceName = (/** @type {string} */ sid) => this._catalogue?.sources?.[sid]?.name ?? sid;
        const chart = admin && this._stats && t.on ? layerChart(this._stats, `${id}|${layer.source}`, this._chartTheme()) : null;
        const legend = this._pictures.get(`legend|${id}`);
        const links = [['Source', source.url], ['Terms', source.terms_url], ['Licence', source.licence_url]].filter(([, url]) => url);
        return html`
            <div class="detail-body" data-detail=${id}>
                <div class="detail-pictures">
                    ${this._renderPicture(t, 1024)}
                    ${legend ? html`<img class="legend" src=${legend} alt=${`Colour scale of ${t.name}${layer.unit ? `, ${layer.unit}` : ''}`}>` : nothing}
                </div>
                <div class="detail-text">
                <div class="detail-head">
                    <span class="detail-name">${t.name}</span>
                    ${t.status ? html`<span class="chip" data-tone=${t.status.tone} title=${t.status.hint}>${t.status.word}</span>` : nothing}
                    ${this._renderSwitch(t, admin)}
                </div>
                <div class="facts"><code>${id}</code> · ${layerLine(t)}</div>
                ${t.status?.tone === 'idle' ? html`<div class="hint" data-status-hint>${t.status.hint}</div>` : nothing}
                ${layer.paused ? html`<lcards-message type="warning" .message=${`${sourceName(layer.source)} failed for a day and is paused. Resume it under Sources.`}></lcards-message>`
                    : layer.available ? nothing : html`<lcards-message type="warning" .message=${`${sourceName(layer.source)} needs a key. Add it under Sources.`}></lcards-message>`}
                ${status.error ? html`<lcards-message type="warning" .message=${`Last fetch failed (${whenText(status.error_at)}): ${status.error}`}></lcards-message>` : nothing}
                <div class="fact-grid">
                    ${layerFacts(t, status, admin ? this._stats : null, whenText).map((f) => html`
                        <div class="fact"><span class="fact-label">${f.label}</span><span class="fact-value">${f.value}</span></div>`)}
                </div>
                ${this._renderLayerSource(t, admin)}
                ${this._renderOnTimeline(t, admin)}
                ${layer.enabled && admin ? html`
                    <div class="actions">
                        <ha-button appearance="plain" data-action="refresh-layer" ?loading=${this._busy === `refresh:${id}`} @click=${() => this._run('refresh', id)}>Refresh</ha-button>
                        <ha-button appearance="plain" data-action="clear-layer" ?loading=${this._busy === `clear:${id}`} ?disabled=${!status.frames} @click=${() => this._clearLayer(t)}>Clear</ha-button>
                    </div>` : nothing}
                ${chart ? html`
                    <div class="facts">What it was sent, 48 hours</div>
                    <lcards-weather-use-chart data-chart="layer" .hass=${this.hass} .option=${chart} .fontFamily=${this._chartTheme().fontFamily} .height=${200}></lcards-weather-use-chart>` : nothing}
                <div class="facts credit">
                    ${typeof feed.credit === 'string' ? feed.credit : source.credit ?? ''}
                    ${links.map(([word, url]) => html` · <a href=${url} target="_blank" rel="noopener noreferrer">${word}</a>`)}
                </div>
                </div>
            </div>`;
    }

    /**
     * A layer's source, always as a list one can see: every source that can feed it (built in, or
     * the user's own), the one in use marked; a pick switches the layer to it. A source of the
     * user's own has Edit, and an administrator can add one for this layer.
     * @param {import('./weather-layer-gallery.js').LayerTile} t @param {boolean} admin
     */
    _renderLayerSource(t, admin) {
        const id = t.id, layer = t.layer;
        const sources = /** @type {any[]} */ (layer.sources ?? []);
        const mine = this._settings?.user?.layers ?? {};
        const nameOf = (/** @type {string} */ sid) => this._catalogue?.sources?.[sid]?.name ?? mine[sid]?.name ?? sid;
        const open = (/** @type {any} */ draft) => { this._tried = false; this._trial = null; this._draft = draft; this._subTab = 'sources'; };
        if (!sources.length) return nothing;
        return html`
            <div class="panel" data-layer-source=${id}>
                <div class="panel-head">Source</div>
                ${sources.map((f) => {
                    const here = f.source === layer.source;
                    const own = !!mine[f.source] || !!layer.user;
                    const step = durationText(f.time?.step);
                    const credit = typeof f.credit_short === 'string' ? f.credit_short : this._catalogue?.sources?.[f.source]?.credit_short ?? '';
                    const line = [step === '-' ? '' : `Every ${step}`, Array.isArray(f.coverage) ? 'covers a region' : 'covers the globe', credit].filter(Boolean).join(' · ');
                    return html`
                        <label class="choice-row" data-source-choice=${f.source} ?data-picked=${here}>
                            <input type="radio" name=${`source-${id}`} .checked=${live(here)} ?disabled=${!admin || sources.length < 2 || this._busy === `source:${id}`}
                                @change=${() => { if (!here) this._set({ layers: { [id]: { source: f.source } } }, `source:${id}`); }}>
                            <span class="feed-name">${nameOf(f.source)} <span class="tag">${own ? 'your own' : 'built in'}</span>${f.opt_in ? html` <span class="tag">optional</span>` : nothing}</span>
                            <span class="facts">${line}</span>
                            ${own && admin && mine[f.source] ? html`<ha-button appearance="plain" data-action="edit-source"
                                @click=${(/** @type {Event} */ e) => { e.preventDefault(); open(draftFromLayer(f.source, mine[f.source], this._settings?.user?.sources?.[f.source])); }}>Edit</ha-button>` : nothing}
                        </label>`;
                })}
                ${admin && !layer.user && this._settings?.allow_user_layers ? html`
                    <div class="add-row">
                        <ha-button appearance="outlined" data-action="add-source-for" @click=${() => open({ ...emptyDraft(), replaces: id })}>+ Add a source of your own for ${t.name}</ha-button>
                        <span class="hint">Every display that shows ${t.name} follows the source picked here.</span>
                    </div>` : nothing}
            </div>`;
    }

    /**
     * A layer's history in the timeline's own terms: a bar on the scale of the console's longest
     * span (3 days back to 10 ahead) with what is kept, what the forecast reaches and now; the
     * choice of how much to keep; and what it means on a console, in words.
     * @param {import('./weather-layer-gallery.js').LayerTile} t @param {boolean} admin
     */
    _renderOnTimeline(t, admin) {
        const id = t.id, layer = t.layer;
        if (!layer.enabled) return nothing;
        const entry = this._settings?.layers?.[id] ?? {};
        const feed = feedOf(layer);
        const hours = (/** @type {any} */ iso) => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(typeof iso === 'string' ? iso : ''); return m ? (Number(m[1]) || 0) * 24 + (Number(m[2]) || 0) + (Number(m[3]) || 0) / 60 : 0; };
        const forecast = feed.time?.mode === 'forecast';
        const history = entry.history ?? feed.history;
        const choices = [[feed.history, `${durationText(feed.history)} (default)`], ...HISTORY_CHOICES.filter(([value]) => value !== feed.history)];
        const BACK = 72, AHEAD = 240, SPAN = BACK + AHEAD;
        const kept = Math.min(BACK, hours(history));
        const most = Math.min(BACK, Math.max(kept, ...choices.map(([value]) => hours(value))));
        const ahead = forecast ? Math.min(AHEAD, hours(feed.time?.future)) : 0;
        const pct = (/** @type {number} */ h) => `${(h / SPAN) * 100}%`;
        const held = (this._stats?.cache ?? []).find((/** @type {any} */ c) => c.layer === id && c.source === layer.source);
        const words = [
            `The console's timeline can go back ${durationText(history)} for ${t.name}.`,
            feed.time?.mode === 'latest' || !feed.time?.mode ? 'This source gives the newest picture only, so the past is what LCARdS fetched while the layer was on.' : '',
            forecast ? `Its forecast reaches ${durationText(feed.time?.future)} ahead.` : 'No forecast.',
            held?.needs_bytes ? `About ${sizeText(held.needs_bytes)} when full.` : ''
        ].filter(Boolean).join(' ');
        return html`
            <div class="panel" data-on-timeline=${id}>
                <div class="panel-head">On the timeline</div>
                <div class="reach" role="img" aria-label=${`Kept ${durationText(history)} back${forecast ? `, forecast ${durationText(feed.time?.future)} ahead` : ''}`}>
                    ${forecast ? nothing : html`<span class="could" style=${`left: ${pct(BACK - most)}; width: ${pct(most - kept)}`}></span>`}
                    <span class="kept" style=${`left: ${pct(BACK - kept)}; width: ${pct(kept)}`}></span>
                    ${ahead ? html`<span class="ahead" style=${`left: ${pct(BACK)}; width: ${pct(ahead)}`}></span>` : nothing}
                    <span class="now" style=${`left: ${pct(BACK)}`}></span>
                </div>
                <div class="reach-ends"><span>3 days back</span><span class="reach-now" style=${`left: ${pct(BACK)}`}>now</span><span>10 days ahead</span></div>
                <div class="reach-row">
                    ${forecast ? nothing : html`
                        <ha-selector .hass=${this.hass} .label=${'Keep'} .value=${history} .required=${false} ?disabled=${!admin} data-setting="history"
                            .selector=${{ select: { mode: 'dropdown', options: choices.map(([value, label]) => ({ value, label })) } }}
                            @value-changed=${(/** @type {CustomEvent} */ e) => { if (e.detail.value && e.detail.value !== history) this._set({ layers: { [id]: { history: e.detail.value === feed.history ? null : e.detail.value } } }); }}>
                        </ha-selector>`}
                    <span class="hint">${words}</span>
                </div>
            </div>`;
    }

    /**
     * The Sources sub-tab: every source as a tile (the built-in providers, then the user's own with
     * the two permissions and a tile that adds one), and the picked one beside them: what it feeds
     * with a switch each, its credit, its key and its requests; for a source of the user's own, its form.
     * @param {[string, any][]} layers @param {boolean} admin
     */
    _renderSourcesTab(layers, admin) {
        // (the catalogue also lists the user's own layers as sources: those are the second group)
        const ownIds = new Set(Object.keys(this._settings?.user?.layers ?? {}));
        const sources = /** @type {[string, any][]} */ (Object.entries(this._catalogue?.sources ?? {})).filter(([id, source]) => !ownIds.has(id) && !source.user);
        const builtIn = layers.filter(([, l]) => !l.user);
        const own = admin ? /** @type {[string, any][]} */ (Object.entries(this._settings?.user?.layers ?? {})) : [];
        const allowed = !!this._settings?.allow_user_layers;
        const local = !!this._settings?.allow_local_sources;
        const areaFeeds = /** @type {any[]} */ (Object.values(this._areaFeeds ?? {}));
        /** What a source feeds: the layers that can take it, the ones that are on and take it now, and its alert feeds */
        const feeds = (/** @type {string} */ sid) => {
            const can = builtIn.filter(([, l]) => (l.sources ?? []).some((/** @type {any} */ f) => f.source === sid));
            return { can, now: can.filter(([, l]) => l.enabled && l.source === sid), areas: areaFeeds.filter((f) => f.source === sid) };
        };
        const key = this._pickedSource;
        // (a wide page always has a source in its pane; the form of a source being added or changed takes it over)
        const pickedId = this._draft ? (this._draft.id ? `own:${this._draft.id}` : 'new')
            : sources.some(([id]) => id === key) || own.some(([id]) => `own:${id}` === key) ? key
            : this._wide ? sources[0]?.[0] ?? '' : '';
        const pick = (/** @type {string} */ id) => {
            if (this._draft) { this._draft = null; this._trial = null; this._tried = false; }
            this._pickedSource = !this._wide && this._pickedSource === id ? '' : id;
        };
        const tile = (/** @type {string} */ id, /** @type {any} */ body) => html`
            <div class="tile" role="button" tabindex="0" data-source-tile=${id} ?data-picked=${pickedId === id} aria-pressed=${pickedId === id ? 'true' : 'false'}
                @click=${() => pick(id)}
                @keydown=${(/** @type {KeyboardEvent} */ e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(id); } }}>
                ${body}
            </div>`;
        const detailOf = (/** @type {string} */ id) => (id === 'new' || id.startsWith('own:')
            ? (this._draft ? this._renderUserForm(builtIn, local, own.map(([o]) => o)) : this._renderOwnSource(id.slice(4), builtIn))
            : this._renderSourceDetail(id, feeds(id), admin));
        const inGrid = (/** @type {string} */ id) => (!this._wide && pickedId === id ? html`<div class="detail in-grid">${detailOf(id)}</div>` : nothing);
        return html`
            <div class="gallery" ?data-wide=${this._wide} data-section="sources">
                <div class="gallery-main">
                    <div class="group-head" data-group-head="built-in">Built in · ${sources.length}</div>
                    <div class="tiles" data-group="built-in">
                        ${sources.map(([id, source]) => {
                            const f = feeds(id);
                            const word = source.requires_key && !this._settings?.keys?.[id]?.has_key ? ['Needs a key', 'warn'] : f.now.length || f.areas.some((a) => a.enabled) ? ['In use', 'ok'] : ['Not used', 'idle'];
                            return html`
                                ${tile(id, html`
                                    ${this._renderMosaic(f.can.map(([lid]) => lid))}
                                    <span class="name">${source.name}</span>
                                    <span class="facts">${[
                                        f.can.length ? `Feeds ${f.can.length} ${f.can.length === 1 ? 'layer' : 'layers'}${f.can.length > 1 ? ` · ${f.now.length || 'none'} on` : ''}` : '',
                                        f.areas.length ? `${f.areas.length} area ${f.areas.length === 1 ? 'feed' : 'feeds'}` : ''
                                    ].filter(Boolean).join(' and ') || 'Feeds nothing yet'}</span>
                                    <div class="tile-foot"><span class="chip" data-tone=${word[1]}>${word[0]}</span></div>`)}
                                ${inGrid(id)}`;
                        })}
                    </div>
                    ${admin ? html`
                        <div class="group-head own-head" data-group-head="own">
                            <span>Your own · ${own.length}</span>
                            <label class="permit">Allow your own sources
                                <ha-switch data-setting="allow_user_layers" .checked=${live(allowed)} ?disabled=${this._busy === 'user:allow'}
                                    @change=${(/** @type {any} */ e) => { if (e.target.checked !== allowed) this._set({ allow_user_layers: !!e.target.checked }, 'user:allow'); }}></ha-switch>
                            </label>
                            ${allowed ? html`
                                <label class="permit" title="For a tile or map server you run yourself. On, a source may use plain http and an address on your own network.">Allow local sources
                                    <ha-switch data-setting="allow_local_sources" .checked=${live(local)}
                                        @change=${(/** @type {any} */ e) => { if (e.target.checked !== local) this._set({ allow_local_sources: !!e.target.checked }, 'user:local'); }}></ha-switch>
                                </label>` : nothing}
                        </div>
                        ${allowed ? html`
                            <div class="tiles" data-group="own">
                                ${own.map(([id, layer]) => {
                                    const target = layer.replaces ? builtIn.find(([b]) => b === layer.replaces)?.[1] : null;
                                    const paused = !!this._settings?.paused?.[id];
                                    const word = paused ? ['Paused', 'warn'] : !layer.replaces ? ['A layer of its own', 'ok'] : target?.source === id ? ['In use', 'ok'] : ['Not picked', 'warn'];
                                    return html`
                                        ${tile(`own:${id}`, html`
                                            ${this._renderMosaic([layer.replaces || id])}
                                            <span class="name">${layer.name}</span>
                                            <span class="facts">${{ xyz: 'Map tiles', wms: 'WMS', image: 'Single picture' }[/** @type {string} */ (layer.fetch?.type)] ?? layer.fetch?.type}${target ? ` · feeds ${target.name}` : ''}</span>
                                            <div class="tile-foot"><span class="chip" data-tone=${word[1]}>${word[0]}</span></div>`)}
                                        ${inGrid(`own:${id}`)}`;
                                })}
                                <div class="tile add" role="button" tabindex="0" data-action="add-layer" ?data-picked=${pickedId === 'new'}
                                    @click=${() => { this._tried = false; this._trial = null; this._draft = emptyDraft(); }}
                                    @keydown=${(/** @type {KeyboardEvent} */ e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._tried = false; this._trial = null; this._draft = emptyDraft(); } }}>
                                    <span class="name">+ Add a source of your own</span>
                                    <span class="facts">Map tiles, a WMS or a single picture</span>
                                </div>
                                ${inGrid('new')}
                            </div>` : html`<div class="hint">Off, none of your own sources is fetched or offered to dashboards. You are responsible for what you point a source at.</div>`}` : nothing}
                </div>
                ${this._wide ? html`<div class="detail side">${pickedId ? detailOf(pickedId) : html`<div class="hint">Pick a source to see what it feeds.</div>`}</div>` : nothing}
            </div>
        `;
    }

    /**
     * What a source was asked in the last 24 hours: the requests of every layer fed from it and
     * of its alert feeds, from the server's counters.
     * @param {string} id @returns {number}
     */
    _sourceRequests(id) {
        const stats = this._stats;
        if (!stats?.feeds) return 0;
        const at = (stats.feed_fields ?? ['requests']).indexOf('requests');
        let sum = 0;
        for (const [key, entry] of /** @type {[string, any][]} */ (Object.entries(stats.feeds))) {
            const [layer, source] = key.split('|');
            const from = layer === 'areas' ? this._areaFeeds?.[source]?.source : source;
            if (from === id) sum += Number(entry?.last_day?.[at] ?? 0) || 0;
        }
        return sum;
    }

    /** A tile's picture for a source: the sample pictures of up to four layers it feeds, side by side @param {string[]} ids */
    _renderMosaic(ids) {
        const shown = ids.filter((id) => SAMPLE_PICTURES.includes(id) || this._pictures.get(`${id}|512`)).slice(0, 4);
        return html`
            <div class="picture mosaic" data-count=${shown.length} style=${`background-image: url("${GROUND_PICTURE}")`}>
                ${shown.length ? shown.map((id) => html`<img src=${this._pictures.get(`${id}|512`) ?? bundleUrl(`/lcards/images/weather-layers/${id}.webp`)} alt="">`)
                    : html`<ha-icon icon="mdi:satellite-uplink"></ha-icon>`}
            </div>`;
    }

    /**
     * A built-in source: what it feeds (each layer with its switch; a layer that takes its pictures
     * from another source says so and offers this one), its credit and links, its key, its requests.
     * @param {string} id @param {{ can: [string, any][], now: [string, any][], areas: any[] }} feeds @param {boolean} admin
     */
    _renderSourceDetail(id, feeds, admin) {
        const source = this._catalogue?.sources?.[id];
        if (!source) return nothing;
        const sourceName = (/** @type {string} */ sid) => this._catalogue?.sources?.[sid]?.name ?? this._settings?.user?.layers?.[sid]?.name ?? sid;
        const links = [['Source', source.url], ['Terms', source.terms_url], ['Licence', source.licence_url]].filter(([, url]) => url);
        const inUse = feeds.now.length || feeds.areas.some((a) => a.enabled);
        // its requests in the last 24 hours against the limit, by the hosts it is asked at
        const limit = this._stats?.limits?.requests_per_day ?? null;
        const asked = this._sourceRequests(id);
        return html`
            <div class="detail-body" data-source-detail=${id}>
                <div class="detail-pictures">${this._renderMosaic(feeds.can.map(([lid]) => lid))}</div>
                <div class="detail-text">
                    <div class="detail-head">
                        <span class="detail-name">${source.name}</span>
                        <span class="chip" data-tone=${inUse ? 'ok' : 'idle'}>${inUse ? 'In use' : 'Not used'}</span>
                    </div>
                    <div class="facts">Built in · ${source.requires_key ? 'needs a key of your own' : 'no key needed'}${source.url ? html` · <a href=${source.url} target="_blank" rel="noopener noreferrer">${String(source.url).replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>` : nothing}</div>
                    ${source.requires_key ? this._renderKey(id, admin, source.name) : nothing}
                    <div class="panel" data-source-feeds>
                        <div class="panel-head">Feeds</div>
                        ${feeds.can.length || feeds.areas.length ? nothing : html`<div class="hint">No layer takes its pictures from this source.</div>`}
                        ${feeds.can.map(([lid, layer]) => {
                            const here = layer.source === id;
                            const optional = (layer.sources ?? []).find((/** @type {any} */ f) => f.source === id)?.opt_in;
                            return html`
                                <div class="feed-row" data-feeds-layer=${lid}>
                                    <img class="thumb" src=${this._pictures.get(`${lid}|512`) ?? (SAMPLE_PICTURES.includes(lid) ? bundleUrl(`/lcards/images/weather-layers/${lid}.webp`) : GROUND_PICTURE)} alt="">
                                    <span class="feed-name">${layer.name}</span>
                                    <span class="facts">${layer.enabled ? 'On' : 'Off'}${here ? '' : ` · from ${sourceName(layer.source)}`}${optional ? ' · optional' : ''}</span>
                                    ${here
                                        ? html`<ha-switch aria-label=${`${layer.name}: on or off`} .checked=${live(!!layer.enabled)} ?disabled=${!admin || this._busy === `enable:${lid}`} data-switch=${lid}
                                            @change=${(/** @type {any} */ e) => this._toggleLayer(/** @type {any} */ ({ id: lid, name: layer.name, on: !!layer.enabled, layer }), e.target)}></ha-switch>`
                                        : admin ? html`<ha-button appearance="plain" data-action="use-source" ?loading=${this._busy === `source:${lid}`}
                                            @click=${() => this._set({ layers: { [lid]: { source: id } } }, `source:${lid}`)}>Use this source</ha-button>` : nothing}
                                </div>`;
                        })}
                        ${feeds.areas.map((feed) => html`
                            <div class="feed-row" data-feeds-area=${feed.id ?? ''}>
                                <ha-icon class="thumb" icon="mdi:vector-polygon"></ha-icon>
                                <span class="feed-name">${feed.name ?? feed.id}</span>
                                <span class="facts">Alert feed · ${feed.enabled ? 'on' : 'off'}</span>
                            </div>`)}
                    </div>
                    <div class="panel" data-source-credit>
                        <div class="panel-head">Credit</div>
                        <div>${source.credit ?? ''}</div>
                        <div class="facts">
                            ${links.map(([word, url], i) => html`${i ? ' · ' : ''}<a href=${url} target="_blank" rel="noopener noreferrer">${word}</a>`)}
                            ${links.length ? ' · ' : ''}Shown on a display's credit line while one of its layers shows.
                        </div>
                    </div>
                    ${admin && this._stats ? html`
                        <div class="panel" data-source-requests>
                            <div class="panel-head">Requests</div>
                            <div class="facts">${asked ? `${asked.toLocaleString()} in the last 24 hours` : 'None in the last 24 hours'}${limit ? ` (limit ${Number(limit).toLocaleString()})` : ''}
                                · <a href="#" @click=${(/** @type {Event} */ e) => { e.preventDefault(); this._subTab = 'usage'; }}>Usage</a></div>
                            ${limit ? html`<div class="meter"><span style=${`width: ${Math.min(100, (asked / Number(limit)) * 100)}%`}></span></div>` : nothing}
                        </div>` : nothing}
                </div>
            </div>`;
    }

    /**
     * A source of the user's own, while its form is closed: what it is and what it feeds, with
     * Edit, Resume (when it was paused) and Delete.
     * @param {string} id @param {[string, any][]} builtIn
     */
    _renderOwnSource(id, builtIn) {
        const layer = this._settings?.user?.layers?.[id];
        if (!layer) return nothing;
        const paused = this._settings?.paused?.[id];
        const target = layer.replaces ? builtIn.find(([b]) => b === layer.replaces)?.[1] : null;
        const picked = !!target && target.source === id;
        return html`
            <div class="detail-body" data-user-layer=${id}>
                <div class="detail-pictures">${this._renderMosaic([layer.replaces || id])}</div>
                <div class="detail-text">
                    <div class="detail-head">
                        <span class="detail-name">${layer.name}</span>
                        <span class="chip" data-tone=${paused || (target && !picked) ? 'warn' : 'ok'}>${paused ? 'Paused' : !target ? 'A layer of its own' : picked ? 'In use' : 'Not picked'}</span>
                    </div>
                    <div class="facts"><code>${id}</code> · your own · ${{ xyz: 'Map tiles', wms: 'WMS', image: 'Single picture' }[/** @type {string} */ (layer.fetch?.type)] ?? layer.fetch?.type}
                        · checked every ${durationText(`PT${Math.round((layer.refresh ?? 600) / 60)}M`)}</div>
                    ${paused ? html`<lcards-message type="warning" .message=${`This source failed for a day and was paused (${whenText(paused)}). Check its address, then resume it.`}></lcards-message>` : nothing}
                    <div class="panel">
                        <div class="panel-head">What it feeds</div>
                        ${target ? html`
                            <div class="feed-row" data-feeds-layer=${layer.replaces}>
                                <span class="feed-name">${target.name}</span>
                                <span class="facts">${picked ? 'Takes its pictures from this source' : `Takes its pictures from ${this._catalogue?.sources?.[target.source]?.name ?? target.source}`}</span>
                                ${picked ? nothing : html`<ha-button appearance="plain" data-action="use-source" ?loading=${this._busy === `source:${layer.replaces}`}
                                    @click=${() => this._set({ layers: { [layer.replaces]: { source: id } } }, `source:${layer.replaces}`)}>Use this source</ha-button>`}
                            </div>` : html`<div class="facts">A layer of its own: it has a tile under Layers and the id <code>${id}</code> for your cards.</div>`}
                    </div>
                    <div class="actions">
                        ${paused ? html`<ha-button appearance="plain" variant="brand" @click=${() => this._set({ resume: [id] }, `user:resume:${id}`)}>Resume</ha-button>` : nothing}
                        <ha-button appearance="plain" data-action="edit-layer" @click=${() => { this._tried = false; this._trial = null; this._draft = draftFromLayer(id, layer, this._settings?.user?.sources?.[id]); }}>Edit</ha-button>
                        <ha-button appearance="plain" variant="danger" ?loading=${this._busy === `user:remove:${id}`} @click=${() => this._removeUserLayer(id, layer.name)}>Delete</ha-button>
                    </div>
                </div>
            </div>`;
    }

    /** @param {string} id @param {boolean} admin @param {string} [name] - the source's */
    _renderKey(id, admin, name = id) {
        const has = !!this._settings?.keys?.[id]?.has_key;
        if (!admin) return html`<span class="hint">${has ? 'A key is stored.' : 'No key is stored.'}</span>`;
        const draft = this._keyDraft[id];
        if (has && draft === undefined) {
            return html`
                <div class="key-row">
                    <span>A key is stored. It is never shown again.</span>
                    <ha-button appearance="plain" @click=${() => { this._keyDraft = { ...this._keyDraft, [id]: '' }; }}>Replace</ha-button>
                    <ha-button appearance="plain" variant="danger" data-action="delete-key" @click=${() => this._deleteKey(id, name)}>Delete</ha-button>
                </div>`;
        }
        const save = () => { const key = (this._keyDraft[id] ?? '').trim(); if (!key) return; const next = { ...this._keyDraft }; delete next[id]; this._keyDraft = next; this._set({ keys: { [id]: key } }); };
        return html`
            <div class="key-row">
                <ha-input type="password" label="Key" autocomplete="off" .value=${draft ?? ''}
                    @input=${(/** @type {any} */ e) => { this._keyDraft = { ...this._keyDraft, [id]: e.target.value }; }}></ha-input>
                <ha-button variant="brand" ?disabled=${!(draft ?? '').trim()} @click=${save}>Save key</ha-button>
            </div>`;
    }

    /**
     * The test of the form's source, as the detail's picture: Test stands on the picture, what the
     * source returned fills it, and what it took (or what went wrong) is said beside the button.
     */
    _renderTrial() {
        const t = this._trial;
        const facts = t?.ok ? [
            `${t.width} × ${t.height} px`, `${t.requests} ${t.requests === 1 ? 'request' : 'requests'}`, `${t.seconds} s`,
            `${Math.max(1, Math.round(t.bytes / 1024))} kB`, t.extent ? 'a picture of its box' : 'a picture of the globe'
        ] : [];
        return html`
            <div class="picture trial-picture" style=${`background-image: url("${GROUND_PICTURE}")`}>
                ${t?.ok ? html`<div class="trial" data-trial="ok"><img src=${t.picture} alt="The picture the source returned"></div>`
                    : html`<ha-icon icon="mdi:image-search-outline"></ha-icon>`}
                <div class="trial-bar">
                    <ha-button variant="brand" size="s" data-action="test-layer" ?loading=${!!t?.busy} @click=${this._testDraft}>Test</ha-button>
                    <span class="trial-facts" data-trial-facts>${t?.ok ? `${facts.join(' · ')}. Nothing was stored.` : t?.busy ? 'Fetching one picture from the source...' : t ? 'The test failed.' : 'Fetches one picture from the source as written here. Nothing is stored or added.'}</span>
                </div>
            </div>
            ${t && !t.busy && !t.ok ? html`<lcards-message type="error" data-trial="failed" .message=${`The test failed: ${t.error}`}></lcards-message>` : nothing}`;
    }

    /**
     * The form of the source being added or changed, in the detail's place: the test picture on
     * top, then one column of numbered sections in the order they are filled (where it comes
     * from, what it feeds, area and time, credit and key).
     * @param {[string, any][]} builtIn @param {boolean} local @param {string[]} taken
     */
    _renderUserForm(builtIn, local, taken) {
        const d = /** @type {import('./weather-user-layer-form.js').UserLayerDraft} */ (this._draft);
        const problems = this._tried ? draftProblems(d, { taken, allowLocal: local }) : {};
        /** One field: a Home Assistant selector on a key of the draft, with what it lacks under it */
        const field = (/** @type {string} */ key, /** @type {string} */ label, /** @type {any} */ selector, /** @type {string} */ helper = '') => html`
            <div class="form-field">
                <ha-selector .hass=${this.hass} .label=${label} .value=${/** @type {any} */ (d)[key] ?? undefined} .helper=${helper} .selector=${selector} .required=${REQUIRED_FIELDS.has(key)} data-field=${key}
                    @value-changed=${(/** @type {CustomEvent} */ e) => this._edit({ [key]: e.detail.value ?? (selector.number ? null : '') })}>
                </ha-selector>
                ${problems[key] ? html`<lcards-message type="error" .message=${problems[key]}></lcards-message>` : nothing}
            </div>`;
        const pick = (/** @type {(string[])[]} */ options) => ({ select: { mode: 'dropdown', options: options.map(([value, label]) => ({ value, label })) } });
        const degrees = (/** @type {number} */ limit) => ({ number: { min: -limit, max: limit, step: 'any', mode: 'box', unit_of_measurement: '°' } });
        const address = d.type === 'xyz' ? 'https://tiles.example.org/{z}/{x}/{y}.png' : d.type === 'wms' ? 'https://maps.example.org/wms' : 'https://example.org/latest.png';
        const id = d.id || userLayerId(d.name);
        const target = d.replaces ? builtIn.find(([b]) => b === d.replaces)?.[1] : null;
        const chip = !d.id ? ['New', 'idle'] : !target ? ['A layer of its own', 'ok'] : target.source === d.id ? ['In use', 'ok'] : ['Not picked', 'warn'];
        // (a source for a built-in layer is of that layer's kind: clouds stay an overlay)
        const feed = (/** @type {string} */ layer) => this._edit({ replaces: layer, ...(layer ? { kind: builtIn.find(([b]) => b === layer)?.[1]?.kind ?? d.kind } : {}) });
        const section = (/** @type {number} */ n, /** @type {string} */ name, /** @type {string} */ group, /** @type {any} */ body) => html`
            <lcards-form-section header=${name} icon=${`mdi:numeric-${n}-circle-outline`} nested ?outlined=${true} ?expanded=${true} data-form-group=${group}>${body}</lcards-form-section>`;
        return html`
            <div class="detail-body user-form" data-user-form=${d.id || 'new'}>
                <div class="detail-pictures">${this._renderTrial()}</div>
                <div class="detail-text">
                    <div class="detail-head">
                        <span class="detail-name">${d.name.trim() || (d.id ? d.id : 'New source')}</span>
                        <span class="chip" data-tone=${chip[1]}>${chip[0]}</span>
                    </div>
                    <div class="facts"><code>${id === 'user_' ? 'user_...' : id}</code> · your own${d.id ? '' : ' · the id your cards name it by'}</div>
                    ${d.id ? nothing : html`
                        <div class="actions start">
                            <ha-button appearance="plain" data-action="example-layer" @click=${() => { this._draft = exampleDraft(); this._tried = false; this._trial = null; }}>Fill in an example</ha-button>
                            <span class="hint">NASA's Earth at night, as map tiles. Fill it in, confirm at the bottom, then Test.</span>
                        </div>`}

                    ${section(1, 'Where it comes from', 'source', html`
                        ${field('name', 'Name', { text: {} })}
                        <div class="form-field">
                            <span class="field-label">Source type</span>
                            ${renderFilterChips({ options: [['xyz', 'Map tiles'], ['wms', 'WMS'], ['image', 'One picture']].map(([value, label]) => ({ value, label })), selected: d.type, onSelect: (v) => this._edit({ type: /** @type {any} */ (v) }), className: 'source-type' })}
                        </div>
                        ${field('url', 'Address', { text: {} }, `Such as ${address}${d.mode === 'dated' && d.type !== 'wms' ? ' with {time} or {date} where the time goes' : ''}. Never put a key in the address.`)}
                        ${d.type === 'wms' ? html`
                            <div class="pair">
                                ${field('wmsLayers', 'WMS layer name', { text: {} }, 'The LAYERS value of the request.')}
                                ${field('version', 'WMS version', pick([['1.3.0', '1.3.0'], ['1.1.1', '1.1.1']]))}
                            </div>` : nothing}
                        ${d.type === 'xyz' ? nothing : field('projection', 'Projection of the picture', pick([['equirectangular', 'Latitude and longitude (equirectangular, EPSG:4326)'], ['web_mercator', 'Web Mercator (EPSG:3857)']]))}`)}

                    ${section(2, 'What it feeds', 'feeds', html`
                        <div class="choice-row" data-feeds-choice="builtin" ?data-picked=${!!d.replaces}>
                            <label class="choice-label">
                                <input type="radio" name="feeds" .checked=${live(!!d.replaces)} ?disabled=${!builtIn.length} @change=${() => feed(d.replaces || builtIn[0]?.[0] || '')}>
                                <span class="feed-name">A built-in layer</span>
                                <span class="facts">Dashboards that show that layer can show yours, with no change to them.</span>
                            </label>
                            <ha-selector .hass=${this.hass} .label=${'Layer'} .required=${false} .value=${d.replaces || undefined} data-field="replaces"
                                .selector=${pick(builtIn.map(([b, l]) => [b, l.name]))}
                                @value-changed=${(/** @type {CustomEvent} */ e) => feed(e.detail.value ?? '')}>
                            </ha-selector>
                        </div>
                        <div class="choice-row" data-feeds-choice="own" ?data-picked=${!d.replaces}>
                            <label class="choice-label">
                                <input type="radio" name="feeds" .checked=${live(!d.replaces)} @change=${() => feed('')}>
                                <span class="feed-name">A layer of its own</span>
                                <span class="facts">It gets a tile under Layers and an id for your cards.</span>
                            </label>
                            ${d.replaces ? nothing : html`
                                <ha-selector .hass=${this.hass} .label=${'Kind'} .required=${true} .value=${d.kind} data-field="kind"
                                    .selector=${pick([['overlay', 'Overlay (see-through)'], ['field', 'Field (covers the planet)']])}
                                    @value-changed=${(/** @type {CustomEvent} */ e) => { if (e.detail.value) this._edit({ kind: e.detail.value }); }}>
                                </ha-selector>`}
                        </div>
                        ${problems.replaces ? html`<lcards-message type="error" .message=${problems.replaces}></lcards-message>` : nothing}
                        <span class="hint">${d.replaces ? `Saving does not switch ${target?.name ?? 'the layer'} over by itself: you are asked, and the layer's Source list can pick it later.` : 'An overlay is mostly see-through (clouds, rain, radar); a field covers the planet (temperature, pressure).'}</span>`)}

                    ${section(3, 'Area and time', 'time', html`
                        <div class="pair">
                            <div class="form-field">
                                <ha-selector .hass=${this.hass} .label=${'Covers'} .required=${true} .value=${d.box ? 'region' : 'globe'} data-field="box"
                                    .selector=${pick([['globe', 'The globe'], ['region', 'A region']])}
                                    @value-changed=${(/** @type {CustomEvent} */ e) => { if (e.detail.value) this._edit({ box: e.detail.value === 'region' }); }}>
                                </ha-selector>
                            </div>
                            ${field('mode', 'Time', pick([['latest', 'Only the newest picture'], ['dated', 'A picture for each time']]))}
                        </div>
                        ${d.box ? html`
                            <div class="box">
                                ${field('west', 'West', degrees(180))}${field('south', 'South', degrees(90))}${field('east', 'East', degrees(180))}${field('north', 'North', degrees(90))}
                            </div>
                            ${problems.box ? html`<lcards-message type="error" .message=${problems.box}></lcards-message>` : nothing}` : nothing}
                        <div class="pair">
                            ${field('step', d.mode === 'dated' ? 'A new picture every' : 'Changes about every', pick(STEP_CHOICES))}
                            ${field('refresh', 'Check every', { number: { min: MIN_REFRESH_MINUTES, max: 1440, step: 1, mode: 'box', unit_of_measurement: 'min' } })}
                            ${field('history', 'Keep', pick(USER_HISTORY))}
                        </div>
                        <span class="hint">Checked at least ${MIN_REFRESH_MINUTES} minutes apart, and only while a display shows it. Keep is how far back pictures stay for a timeline.</span>`)}

                    ${section(4, 'Credit and key', 'credit', html`
                        <div class="pair">
                            ${field('credit', 'Credit line', { text: {} }, 'The words the source asks you to show. The source tag on a card shows them.')}
                            ${field('creditUrl', 'Credit link', { text: {} }, 'The source\'s page or its terms.')}
                        </div>
                        ${field('needsKey', 'The source needs a key', { boolean: {} }, 'The key is kept apart from the address, sent only to this source and never shown again.')}
                        ${d.needsKey ? html`
                            <div class="pair">
                                ${field('keyIn', 'The key is sent', pick([['query', 'In the address, as a parameter'], ['header', 'As a request header']]))}
                                ${field('keyName', d.keyIn === 'header' ? 'Header name' : 'Parameter name', { text: {} }, d.keyIn === 'header' ? 'Such as X-API-Key.' : 'Such as apikey or appid.')}
                            </div>
                            ${field('key', 'Key', { text: { type: 'password', autocomplete: 'off' } }, d.id && this._settings?.keys?.[d.id]?.has_key
                                ? 'A key is stored. Leave this empty to keep it: a test then sends the stored key, and only to the address it was stored for.'
                                : 'Test sends it without storing it. It is stored when you add the source.')}` : nothing}
                        ${field('rights', 'I have the right to use this source this way', { boolean: {} }, 'LCARdS only fetches what you point it at. Read the source\'s terms: many allow personal use and ask for a credit.')}`)}

                    <div class="actions">
                        ${d.id ? html`<ha-button appearance="plain" variant="danger" data-action="delete-layer" ?loading=${this._busy === `user:remove:${d.id}`} @click=${() => this._removeUserLayer(/** @type {string} */ (d.id), d.name)}>Delete</ha-button>` : nothing}
                        <ha-button appearance="plain" data-action="cancel-layer" @click=${() => { this._draft = null; this._tried = false; this._trial = null; }}>Cancel</ha-button>
                        <ha-button variant="brand" data-action="save-layer" ?loading=${this._busy === 'user:save'} @click=${this._saveDraft}>${d.id ? 'Save' : 'Add source'}</ha-button>
                    </div>
                </div>
            </div>
        `;
    }

    /** Clear the pictures of one source of a layer. @param {string} layer @param {string} source */
    async _clearFeed(layer, source) {
        this._busy = `clear:${layer}|${source}`;
        this._error = '';
        try {
            await this._send({ type: 'lcards/weather/clear', layer, source });
        } catch (error) {
            this._error = `That did not work: ${/** @type {any} */ (error)?.message ?? error}`;
        }
        this._busy = '';
        await this._read();
    }

    /** Delete a cache folder that belongs to no feed any more. @param {{ layer: string, source: string, bytes: number }} folder */
    async _deleteLeftOver(folder) {
        const ok = await showConfirmDeleteDialog({
            title: `Delete ${folder.layer}?`,
            message: `This folder of the weather cache (${sizeText(folder.bytes)}) belongs to no layer any more. Deleting it frees the space; nothing shows it.`,
            confirmText: 'Delete'
        });
        if (!ok) return;
        this._busy = `left:${folder.layer}|${folder.source}`;
        this._error = '';
        try {
            await this._send({ type: 'lcards/weather/cache/delete_left_over', layer: folder.layer, source: folder.source });
        } catch (error) {
            this._error = `That did not work: ${/** @type {any} */ (error)?.message ?? error}`;
        }
        this._busy = '';
        await this._read();
    }

    /** The page's colours as a chart takes them (concrete: a canvas cannot read a CSS variable) */
    _chartTheme() {
        const style = getComputedStyle(this);
        const read = (/** @type {string} */ name, /** @type {string} */ fallback) => style.getPropertyValue(name).trim() || fallback;
        return {
            colors: USE_COLOR_VARS.map((name, i) => read(name, PREVIEW_COLORS[i])),
            textColor: read('--primary-text-color', PREVIEW_COLORS[1]),
            gridColor: read('--divider-color', PREVIEW_COLORS[5]),
            limitColor: read('--error-color', PREVIEW_COLORS[5]),
            mutedColor: read('--secondary-text-color', PREVIEW_COLORS[1]),
            mode: /** @type {'light' | 'dark'} */ (this.hass?.themes?.darkMode === false ? 'light' : 'dark'),
            timeZone: this.hass?.config?.time_zone || undefined,
            // (the page's own font: a canvas has to be told)
            fontFamily: style.fontFamily || undefined
        };
    }

    /**
     * Usage: four totals (the cache with its size and Clear all, requests, megabytes, failures),
     * a tile per provider against its limit, a tile per layer and feed sorted by a chip, and the
     * picked tile's charts beside them (nothing picked: all layers stacked). Then the limits in
     * words and cache folders that belong to no layer. Live: the integration sends the numbers
     * again whenever they change. Administrators.
     * @param {boolean} admin
     */
    _renderUse(admin) {
        const stats = this._stats;
        if (!admin || !stats) return nothing;
        const hosts = hostTiles(stats, this._catalogue);
        const sort = this._useSort;
        const tiles = useTiles(stats, this._catalogue, this._areaFeeds, sort);
        const totals = useTotals(stats, this._catalogue);
        const left = /** @type {any[]} */ (stats.left_over ?? []);
        const span = this._useSpan;
        // (a pick that is gone, a layer cleared away or a host forgotten, is no pick)
        const pick = this._usePick.startsWith('host:') ? (hosts.some((h) => `host:${h.host}` === this._usePick) ? this._usePick : '')
            : tiles.some((t) => `feed:${t.key}` === this._usePick) ? this._usePick : '';
        const toggle = (/** @type {string} */ id) => { this._usePick = pick === id ? '' : id; };
        const keys = (/** @type {string} */ id) => (/** @type {KeyboardEvent} */ e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(id); } };
        const cap = (this._status?.cache_max_mb ?? stats.limits?.cache_max_mb ?? 500) * MB;
        const bar = (/** @type {number} */ share, /** @type {number} */ more = 0, /** @type {boolean} */ warn = false) => html`
            <div class="meter" ?data-warn=${warn}><span class="meter-more" style=${`width: ${Math.min(100, Math.max(share, more) * 100)}%`}></span><span class="meter-now" style=${`width: ${Math.min(100, share * 100)}%`}></span></div>`;
        const FIRST = 6;
        const shown = this._useAll ? tiles : tiles.slice(0, FIRST);
        const thumb = (/** @type {any} */ t) => {
            const drawn = t.area ? this._areaPictures[t.source] : null;
            const picture = t.area ? null : this._pictures.get(`${t.layer}|512`) ?? (SAMPLE_PICTURES.includes(t.layer) ? bundleUrl(`/lcards/images/weather-layers/${t.layer}.webp`) : null);
            return html`
                <div class="thumb" style=${`background-image: url("${GROUND_PICTURE}")${drawn ? `; background-size: ${drawn.size}; background-position: ${drawn.position}` : ''}`}>
                    ${picture ? html`<img src=${picture} alt="">` : nothing}
                    ${drawn ? html`<svg class="areas-drawn" viewBox=${drawn.viewBox} preserveAspectRatio="none" aria-hidden="true">${drawn.paths.map((/** @type {string} */ path, /** @type {number} */ step) => (path ? svg`<path d=${path} data-severity=${step}></path>` : nothing))}</svg>` : nothing}
                    ${!picture && !drawn ? html`<ha-icon icon=${t.area ? 'mdi:vector-polygon' : 'mdi:layers-outline'}></ha-icon>` : nothing}
                </div>`;
        };
        return html`
            <div class="usage" data-section="use">
                <div class="use-bar">
                    ${renderFilterChips({ options: SPANS.map(([value, label]) => ({ value, label })), selected: span, onSelect: (v) => { this._useSpan = /** @type {any} */ (v); }, className: 'use-span' })}
                    <span class="hint" data-use-now>Counted on your Home Assistant server, kept for 30 days · live ${whenText(stats.now)}</span>
                </div>

                <div class="totals">
                    ${this._renderCache(admin)}
                    <div class="total" data-total="requests">
                        <span class="total-label">Requests, 24 hours</span>
                        <span class="total-value">${totals.requests.toLocaleString('en')}</span>
                        <span class="hint">${totals.closest ? `Closest to a limit: ${totals.closest.name}, ${totals.closest.requests.toLocaleString('en')} of ${totals.closest.limit.toLocaleString('en')}` : 'No provider was asked anything.'}</span>
                    </div>
                    <div class="total" data-total="received">
                        <span class="total-label">Received, 24 hours</span>
                        <span class="total-value">${sizeText(totals.bytes)}</span>
                        <span class="hint">${totals.stored.toLocaleString('en')} new ${totals.stored === 1 ? 'picture' : 'pictures'}</span>
                    </div>
                    <div class="total" data-total="failed">
                        <span class="total-label">Failed, 24 hours</span>
                        <span class="total-value" ?data-warn=${totals.failed > 0}>${totals.failed.toLocaleString('en')}</span>
                        <span class="hint">The reason is written to Home Assistant's log once, when a layer or feed starts to fail.</span>
                        <ha-button appearance="plain" size="s" href=${LOG_LINK} data-action="open-log"><ha-icon slot="start" icon="mdi:text-box-search-outline"></ha-icon>Open the log</ha-button>
                    </div>
                </div>

                <div class="gallery" ?data-wide=${this._wide}>
                    <div class="gallery-main">
                        <div class="group-head" data-group-head="hosts">Sources · ${hosts.length}</div>
                        ${hosts.length ? nothing : html`<div class="hint">No provider has been asked anything yet.</div>`}
                        <div class="use-tiles" data-group="hosts">
                            ${hosts.map((h) => html`
                                <div class="use-tile" role="button" tabindex="0" data-use-host=${h.host} ?data-picked=${pick === `host:${h.host}`} aria-pressed=${pick === `host:${h.host}` ? 'true' : 'false'}
                                    @click=${() => toggle(`host:${h.host}`)} @keydown=${keys(`host:${h.host}`)}>
                                    <div class="use-text">
                                        <span class="name">${h.name}</span>
                                        ${h.name === h.host ? nothing : html`<span class="facts"><code>${h.host}</code></span>`}
                                        <div class="use-line"><span class="facts">${h.line}</span><span class="facts">${h.alertLine}</span></div>
                                        ${bar(h.share, 0, h.near)}
                                    </div>
                                </div>`)}
                        </div>

                        <div class="use-bar tiles-bar">
                            <div class="group-head" data-group-head="feeds">Layers and feeds · ${tiles.length}</div>
                            ${renderFilterChips({ options: USE_SORTS.map(([value, label]) => ({ value, label })), selected: sort, onSelect: (v) => { this._useSort = /** @type {any} */ (v); }, className: 'use-sort' })}
                        </div>
                        ${tiles.length ? nothing : html`<div class="hint">Nothing has been fetched yet. The numbers fill in as displays show their layers.</div>`}
                        <div class="use-tiles" data-group="feeds">
                            ${shown.map((t) => html`
                                <div class="use-tile" role="button" tabindex="0" data-use=${t.key} ?data-picked=${pick === `feed:${t.key}`} aria-pressed=${pick === `feed:${t.key}` ? 'true' : 'false'}
                                    @click=${() => toggle(`feed:${t.key}`)} @keydown=${keys(`feed:${t.key}`)}>
                                    ${thumb(t)}
                                    <div class="use-text">
                                        <span class="name">${t.name}</span>
                                        <div class="use-line"><span class="facts" data-use-day>${t.line}${t.failed ? ` · ${t.failed.toLocaleString('en')} failed` : ''}</span><span class="facts">${t.area ? '' : 'cache'}</span></div>
                                        ${t.area ? html`<div class="meter" data-none></div>` : bar(cap ? t.now / cap : 0, cap && t.full ? t.full / cap : 0)}
                                    </div>
                                </div>`)}
                        </div>
                        ${tiles.length > FIRST ? html`
                            <ha-button appearance="plain" size="s" data-action="use-more" @click=${() => { this._useAll = !this._useAll; }}>
                                ${this._useAll ? 'Show fewer' : `${tiles.length - FIRST} more`}<ha-icon slot="end" icon=${this._useAll ? 'mdi:chevron-up' : 'mdi:chevron-down'}></ha-icon>
                            </ha-button>` : nothing}
                    </div>
                    <div class="detail ${this._wide ? 'side' : ''}" data-use-detail=${pick || 'all'}>
                        ${this._renderUseDetail(pick, { hosts, tiles, cap })}
                    </div>
                </div>

                <lcards-form-section header="Limits" icon="mdi:speedometer" ?outlined=${true} ?expanded=${false} data-section="limits"
                    description="The limits LCARdS holds itself to, so that no installation is a burden on a provider. They are fixed, and are the lines in the charts.">
                    ${limitLines(stats.limits).map((line) => html`<div class="facts">${line}</div>`)}
                </lcards-form-section>

                ${left.length ? html`
                    <lcards-form-section header="Left over" icon="mdi:folder-alert-outline" ?outlined=${true} ?expanded=${true} data-section="left-over"
                        description="Folders in the weather cache that belong to no layer any more.">
                        ${left.map((folder) => html`
                            <div class="left-row" data-left-over=${`${folder.layer}|${folder.source}`}>
                                <div>
                                    <span class="name">${folder.layer}</span>
                                    <div class="facts"><code>${folder.source}</code> · ${folder.files} ${folder.files === 1 ? 'file' : 'files'}, ${sizeText(folder.bytes)}</div>
                                </div>
                                <ha-button appearance="plain" variant="danger" ?loading=${this._busy === `left:${folder.layer}|${folder.source}`} @click=${() => this._deleteLeftOver(folder)}>Delete</ha-button>
                            </div>`)}
                    </lcards-form-section>` : nothing}
            </div>
        `;
    }

    /**
     * Beside Usage's tiles: the picked provider's requests against its limits, the picked layer's
     * own charts and cache, or with nothing picked all layers stacked and the cache by layer.
     * @param {string} pick - `host:<address>`, `feed:<key>` or ''
     * @param {{ hosts: any[], tiles: any[], cap: number }} lists
     */
    _renderUseDetail(pick, { hosts, tiles, cap }) {
        const stats = this._stats;
        const theme = this._chartTheme();
        const span = this._useSpan;
        const spanWords = SPANS.find(([value]) => value === span)?.[1] ?? '';
        const names = { catalogue: this._catalogue, areaFeeds: this._areaFeeds };
        const chart = (/** @type {string} */ name, /** @type {any} */ option, /** @type {number} */ height, /** @type {string} */ none) => (option
            ? html`<lcards-weather-use-chart data-chart=${name} .hass=${this.hass} .option=${option} .fontFamily=${theme.fontFamily} .height=${height}></lcards-weather-use-chart>`
            : html`<div class="hint">${none}</div>`);
        if (pick.startsWith('host:')) {
            const h = hosts.find((x) => `host:${x.host}` === pick);
            return html`
                <div class="detail-head"><span class="detail-name">${h.name}</span>${h.near ? html`<span class="chip" data-tone="warn">Near the limit</span>` : nothing}</div>
                <div class="facts" data-use-host-line><code>${h.host}</code> · ${h.line}${h.alertLine ? ` · ${h.alertLine}` : ''} in the last 24 hours</div>
                ${h.near ? html`<lcards-message type="warning" message="Close to the limit: pictures wait until earlier requests are a day old. Alert checks still go."></lcards-message>` : nothing}
                <div class="panel">
                    <div class="panel-head">Requests, ${spanWords}</div>
                    ${chart('requests', requestChart(stats, h.host, span, theme), 280, 'This provider was asked nothing in this time.')}
                    <span class="hint">${span === 'hours' ? 'Lines: the requests of the 24 hours up to each hour, which is what the limit is measured on. Bars: each hour on its own.' : 'Requests on each day, against the limit for a day.'}</span>
                </div>`;
        }
        if (pick.startsWith('feed:')) {
            const t = tiles.find((x) => `feed:${x.key}` === pick);
            const source = t.area ? this._areaFeeds?.[t.source]?.credit?.name ?? this._catalogue?.sources?.[this._areaFeeds?.[t.source]?.source]?.name : this._catalogue?.sources?.[t.source]?.name ?? t.source;
            const open = (/** @type {Event} */ e) => { e.preventDefault(); if (t.area) { this._pickedArea = t.source; this._subTab = 'areas'; } else { this._picked = t.layer; this._subTab = 'layers'; } };
            return html`
                <div class="detail-head"><span class="detail-name">${t.name}</span>${t.inUse ? nothing : html`<span class="chip" data-tone="idle">Not the source in use</span>`}</div>
                <div class="facts">${source ?? ''}${source ? ' · ' : ''}<a href="#" data-action="use-open" @click=${open}>${t.area ? 'Open in Alert feeds' : 'Open in Layers'}</a></div>
                <div class="panel">
                    <div class="panel-head">Received, ${spanWords}</div>
                    ${chart('feed-bytes', feedChart(stats, t.key, 'bytes', span, theme), 170, 'Nothing received in this time.')}
                </div>
                <div class="panel">
                    <div class="panel-head">Requests, ${spanWords}</div>
                    ${chart('feed-requests', feedChart(stats, t.key, 'requests', span, theme), 150, 'Nothing asked for in this time.')}
                </div>
                ${t.area ? nothing : html`
                    <div class="panel" data-use-cache=${t.key}>
                        <div class="panel-head">Cache</div>
                        <div class="use-line"><span data-use-held>${t.frames.toLocaleString('en')} ${t.frames === 1 ? 'picture' : 'pictures'}, ${sizeText(t.now)} now</span><span class="facts">${t.full ? `about ${sizeText(t.full)} when its history is full` : 'its size when full is not known yet'}</span></div>
                        <div class="meter"><span class="meter-more" style=${`width: ${Math.min(100, cap && t.full ? t.full / cap * 100 : 0)}%`}></span><span class="meter-now" style=${`width: ${Math.min(100, cap ? t.now / cap * 100 : 0)}%`}></span></div>
                        <span class="hint">Bars are parts of the cache's size (${Math.round(cap / MB).toLocaleString('en')} MB): bright is now, grey is when full.</span>
                        ${t.frames ? html`<div class="actions"><ha-button appearance="plain" data-action="clear-feed" ?loading=${this._busy === `clear:${t.key}`} @click=${() => this._clearFeed(t.layer, t.source)}>Clear</ha-button></div>` : nothing}
                    </div>`}`;
        }
        const metric = this._useSort === 'cache' ? 'bytes' : this._useSort;
        const metricWords = USE_SORTS.find(([value]) => value === metric)?.[1] ?? '';
        const held = cacheChart(stats, names, theme);
        return html`
            <div class="detail-head"><span class="detail-name">All layers and feeds</span></div>
            <div class="facts">Pick a source or a layer to see it alone.</div>
            <div class="panel">
                <div class="panel-head">${metricWords} by layer, ${spanWords}</div>
                ${chart('layers', downloadChart(stats, metric, span, names, theme), 280, 'Nothing of this kind in this time.')}
            </div>
            <div class="panel">
                <div class="panel-head">Cache by layer</div>
                ${held ? chart('cache', held, 70 + held._rows * 34, '') : html`<div class="hint">The cache is empty.</div>`}
                <span class="hint">What each layer holds now and about what it holds once its history is full. All layers together stand against the cache's size.</span>
            </div>`;
    }

    /** The cache's own total of Usage: what is held of its size, the size itself, Clear all. @param {boolean} admin */
    _renderCache(admin) {
        const used = this._status?.bytes ?? 0;
        const cap = this._status?.cache_max_mb ?? 500;
        return html`
            <div class="total cache" data-section="cache" data-total="cache">
                <span class="total-label">Cache on disk</span>
                <span><span class="total-value">${sizeText(used)}</span> <span class="facts">of ${cap.toLocaleString('en')} MB</span></span>
                <div class="meter" ?data-warn=${used > cap * MB * 0.9}><span class="meter-now" style=${`width: ${Math.min(100, cap ? used / (cap * MB) * 100 : 0)}%`}></span></div>
                ${used > cap * MB * 0.9 ? html`<lcards-message type="warning" message="The cache is nearly full, so layers may keep less history than they are set to. Raise the size, or keep less history."></lcards-message>` : nothing}
                <div class="cache-row">
                    <ha-selector .hass=${this.hass} .required=${false} .label=${'Largest size (MB)'} .value=${cap} ?disabled=${!admin}
                        .selector=${{ number: { min: 10, max: 10000, step: 10, mode: 'box' } }}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { const v = Number(e.detail.value); if (Number.isFinite(v) && v >= 10 && v !== cap) this._set({ cache_max_mb: v }); }}>
                    </ha-selector>
                    ${admin ? html`<ha-button variant="danger" appearance="plain" ?disabled=${!used} @click=${this._clearAll}>Clear all</ha-button>` : nothing}
                    <span class="hint">In the Home Assistant cache folder; backups leave it out. When it is full the oldest pictures go first.</span>
                </div>
            </div>
        `;
    }

    /** Add the feed in the form (a GeoJSON address of the user's own). */
    async _saveAreaDraft() {
        const d = this._areaDraft;
        if (!d) return;
        this._areaTried = true;
        if (Object.keys(areaDraftProblems(d, { taken: Object.keys(this._areaFeeds), allowLocal: !!this._settings?.allow_local_sources })).length) return;
        const id = userLayerId(d.name);
        const entry = { name: d.name.trim(), url: d.url.trim(), credit: d.credit.trim(), credit_url: d.creditUrl.trim(), confirm_rights: d.rights };
        // (saved: the form closes on the feed it made, which is the picked one)
        if (await this._set({ user_areas: { [id]: entry } }, 'area:save')) { this._areaDraft = null; this._areaTried = false; this._pickedArea = id; }
    }

    async _saveEntityDraft() {
        const d = this._entityDraft;
        if (!d) return;
        this._areaTried = true;
        if (Object.keys(entityDraftProblems(d, Object.keys(this._areaFeeds))).length) return;
        const id = entityFeedId(d.name);
        if (await this._set({ entity_areas: { [id]: { name: d.name.trim(), entity: d.entity, place: d.place } } }, 'area:save')) { this._entityDraft = null; this._areaTried = false; this._pickedArea = id; }
    }

    /**
     * Alert feeds: outlines on a map (weather alert areas), each with a switch: the built-in ones, the
     * user's own (a GeoJSON address), and the alerts of an entity, which have no outline and speak for
     * a place. A feed in more than one language has a choice.
     * @param {boolean} admin
     */
    _renderAreaFeeds(admin) {
        const feeds = /** @type {[string, any][]} */ (Object.entries(this._areaFeeds));
        if (!feeds.length) return nothing;
        const allowed = !!this._settings?.allow_user_layers;
        const d = this._areaDraft;
        const problems = d && this._areaTried ? areaDraftProblems(d, { taken: feeds.map(([id]) => id), allowLocal: !!this._settings?.allow_local_sources }) : {};
        const field = (/** @type {string} */ key, /** @type {string} */ label, /** @type {any} */ selector, /** @type {string} */ helper = '') => html`
            <ha-selector .hass=${this.hass} .label=${label} .value=${d[key] ?? undefined} .helper=${helper} .selector=${selector} .required=${REQUIRED_FIELDS.has(key)} data-area-field=${key}
                @value-changed=${(/** @type {CustomEvent} */ e) => { this._areaDraft = { ...this._areaDraft, [key]: e.detail.value ?? (selector.number ? null : '') }; }}>
            </ha-selector>
            ${problems[key] ? html`<lcards-message type="error" .message=${problems[key]}></lcards-message>` : nothing}`;
        const picture = (/** @type {string} */ id) => {
            const drawn = this._areaPictures[id];
            // (the feed's areas over the ground it covers; a feed that is off, or not read yet, shows the whole ground and an icon)
            if (!drawn) return html`<div class="picture" style=${`background-image: url("${GROUND_PICTURE}")`} data-picture="none"><ha-icon icon="mdi:vector-polygon"></ha-icon></div>`;
            return html`
                <div class="picture" style=${`background-image: url("${GROUND_PICTURE}"); background-size: ${drawn.size}; background-position: ${drawn.position}`} data-picture="areas">
                    <svg class="areas-drawn" viewBox=${drawn.viewBox} preserveAspectRatio="none" aria-hidden="true">
                        ${drawn.paths.map((/** @type {string} */ path, /** @type {number} */ step) => (path ? svg`<path d=${path} data-severity=${step}></path>` : nothing))}
                    </svg>
                </div>`;
        };
        const pickedId = d ? 'new' : this._entityDraft ? 'new-entity' : feeds.some(([id]) => id === this._pickedArea) ? this._pickedArea : this._wide ? feeds[0]?.[0] ?? '' : '';
        const pick = (/** @type {string} */ id) => {
            this._areaDraft = null; this._entityDraft = null; this._areaTried = false;
            this._pickedArea = !this._wide && this._pickedArea === id ? '' : id;
        };
        const sourceName = (/** @type {any} */ feed) => feed.entity ? feed.entity : feed.credit?.name ?? this._catalogue?.sources?.[feed.source]?.name ?? feed.source ?? 'Your own';
        /** The source answered, and nothing it sent can be drawn as an area */
        const bare = (/** @type {any} */ feed) => !!(feed.enabled && !feed.error && !feed.count && !feed.waiting && feed.no_outline);
        const word = (/** @type {any} */ feed) => (!feed.enabled ? null : feed.error ? [feed.entity ? 'Not available' : 'Fetch failed', 'warn'] : bare(feed) ? ['No outlines', 'warn'] : feed.user && !feed.fetched ? ['Not checked yet', 'idle'] : [`${feed.count ?? 0} ${feed.entity ? 'alert' : 'area'}${feed.count === 1 ? '' : 's'}`, 'ok']);
        const toggle = (/** @type {string} */ id, /** @type {any} */ feed) => html`
            <ha-switch aria-label=${`${feed.name}: on or off`} .checked=${live(!!feed.enabled)} ?disabled=${!admin || this._busy === `area:${id}`} data-area-switch=${id}
                @click=${(/** @type {Event} */ e) => e.stopPropagation()}
                @change=${(/** @type {any} */ e) => this._toggleAreaFeed(id, feed, e.target)}></ha-switch>`;
        const form = () => html`
            <lcards-form-section header="New alert feed" icon="mdi:vector-polygon-variant" ?expanded=${true} ?outlined=${true} class="user-form area-form">
                ${field('name', 'Name', { text: {} }, `Cards name it ${userLayerId(d.name) === 'user_' ? 'user_...' : userLayerId(d.name)}.`)}
                ${field('url', 'Address', { text: {} }, 'The address of a GeoJSON feature collection with polygons, such as https://alerts.example.org/active.geojson. Never put a key in the address.')}
                ${field('credit', 'Credit text', { text: {} }, 'The words the source asks you to show.')}
                ${field('creditUrl', 'Credit link', { text: {} }, 'The source\'s page or its terms.')}
                ${field('rights', 'I have the right to use this source this way', { boolean: {} }, 'LCARdS only fetches what you point it at. Read the source\'s terms.')}
                <div class="actions start">
                    <ha-button variant="brand" data-action="save-area-feed" ?loading=${this._busy === 'area:save'} @click=${this._saveAreaDraft}>Add feed</ha-button>
                    <ha-button appearance="plain" @click=${() => { this._areaDraft = null; this._areaTried = false; }}>Cancel</ha-button>
                </div>
            </lcards-form-section>`;
        const entityForm = () => {
            const e = /** @type {any} */ (this._entityDraft);
            const lacks = this._areaTried ? entityDraftProblems(e, feeds.map(([id]) => id)) : {};
            const row = (/** @type {string} */ key, /** @type {string} */ label, /** @type {any} */ selector, /** @type {string} */ helper) => html`
                <ha-selector .hass=${this.hass} .label=${label} .value=${e[key] || undefined} .helper=${helper} .selector=${selector} .required=${true} data-entity-field=${key}
                    @value-changed=${(/** @type {CustomEvent} */ ev) => { this._entityDraft = { .../** @type {any} */ (this._entityDraft), [key]: ev.detail.value ?? '' }; }}>
                </ha-selector>
                ${lacks[key] ? html`<lcards-message type="error" .message=${lacks[key]}></lcards-message>` : nothing}`;
            return html`
                <lcards-form-section header="Alerts from an entity" icon="mdi:alert-outline" ?expanded=${true} ?outlined=${true} class="user-form area-form">
                    ${row('entity', 'Entity', { entity: { filter: [{ domain: ['sensor', 'binary_sensor'] }] } }, 'An alert sensor of an integration you already have, such as MeteoAlarm, NWS Alerts, Deutscher Wetterdienst or Environment Canada.')}
                    ${row('place', 'Place', { entity: { filter: [{ domain: ['zone', 'person', 'device_tracker'] }] } }, 'Where its alerts are for. They have no outline: a map draws a dashed ring round this place.')}
                    ${row('name', 'Name', { text: {} }, `Cards name it ${/^entity_[a-z0-9]/.test(entityFeedId(e.name)) ? entityFeedId(e.name) : 'entity_...'}.`)}
                    <div class="actions start">
                        <ha-button variant="brand" data-action="save-entity-feed" ?loading=${this._busy === 'area:save'} @click=${this._saveEntityDraft}>Add feed</ha-button>
                        <ha-button appearance="plain" @click=${() => { this._entityDraft = null; this._areaTried = false; }}>Cancel</ha-button>
                    </div>
                </lcards-form-section>`;
        };
        /** The picked feed: its facts, its two settings side by side, its credit */
        const detail = (/** @type {string} */ id) => {
            if (id === 'new') return d ? form() : nothing;
            if (id === 'new-entity') return this._entityDraft ? entityForm() : nothing;
            const feed = this._areaFeeds[id];
            if (!feed) return nothing;
            const chip = word(feed);
            // (a check ends as new alerts, nothing new or a failure; the outlines it then asks for are no checks)
            const lastDay = this._stats?.feeds?.[`areas|${id}`]?.last_day ?? [];
            const checks = ['stored', 'unchanged', 'failed'].reduce((sum, field) => sum + (Number(lastDay[(this._stats?.feed_fields ?? []).indexOf(field)]) || 0), 0);
            const limit = this._stats?.limits?.alert_checks_per_day;
            const minutes = Math.round((feed.refresh ?? 600) / 60);
            // (an integration from before the look says nothing of a feed's use: those facts stay away)
            const usage = feed.enabled && typeof feed.in_use === 'boolean';
            const facts = [
                ...(feed.enabled ? [[feed.entity ? 'Alerts now' : 'Areas now', String(feed.count ?? 0)], [feed.entity ? 'Last read' : 'Last checked', whenText(feed.fetched)]] : []),
                ...(feed.entity ? [['Entity', feed.entity], ['Place', this.hass?.states?.[feed.place]?.attributes?.friendly_name ?? feed.place]] : []),
                ...(feed.waiting ? [['Waiting for an outline', String(feed.waiting)]] : []),
                ...(feed.entity ? [] : [usage ? ['Next check', feed.in_use ? whenText(feed.next_fetch) : 'When a display shows it'] : ['Checked', `every ${minutes} minutes`]]),
                ...(feed.enabled && feed.no_outline ? [['No outline', `${feed.no_outline.toLocaleString()} left out`]] : []),
                ...(feed.enabled && feed.dropped ? [['Left out', `${feed.dropped} (over the limits)`]] : []),
                ...(usage ? [['Shown on', feed.displays ? `${feed.displays} ${feed.displays === 1 ? 'display' : 'displays'}` : 'No display']] : []),
                ...(admin && this._stats && !feed.entity ? [['Alert checks, 24 hours', limit ? `${checks.toLocaleString()} of ${Number(limit).toLocaleString()}` : checks.toLocaleString()]] : [])
            ];
            const links = [['Source', feed.credit?.url ?? this._catalogue?.sources?.[feed.source]?.url], ['Licence', feed.credit?.licence_url ?? this._catalogue?.sources?.[feed.source]?.licence_url]].filter(([, url]) => url);
            return html`
                <div class="detail-body" data-area-detail=${id}>
                    <div class="detail-pictures">${picture(id)}</div>
                    <div class="detail-text">
                        <div class="detail-head">
                            <span class="detail-name">${feed.name}</span>
                            ${feed.enabled && (feed.error || bare(feed)) ? html`<span class="chip" data-tone="warn">${chip?.[0]}</span>` : usage ? html`<span class="chip" data-tone=${feed.in_use ? 'ok' : 'idle'}>${feed.in_use ? 'In use' : 'Not in use'}</span>` : chip ? html`<span class="chip" data-tone=${chip[1]}>${chip[0]}</span>` : nothing}
                            ${toggle(id, feed)}
                        </div>
                        <div class="facts"><code>${id}</code> · ${sourceName(feed)}${feed.user ? ' · your own' : ''}</div>
                        ${feed.waiting ? html`<div class="hint" data-area-waiting>Some alerts name zones and not an outline. Each zone is fetched once, a few at a time and those near your home first, and is then kept: the first time that can take most of an hour while a display shows the feed.</div>` : nothing}
                        ${feed.entity ? html`<div class="hint">These alerts have no outline. A map draws a dashed ring round the place; the list, the band and the timeline work as for any alert.</div>` : nothing}
                        ${feed.enabled && feed.error ? html`<lcards-message type="warning" .message=${feed.entity ? `No alerts can be read: ${feed.error}` : `The last fetch failed: ${feed.error}`}></lcards-message>` : nothing}
                        ${bare(feed) ? html`<lcards-message type="warning" data-area-bare .message=${`The source sent ${feed.no_outline.toLocaleString()} ${feed.no_outline === 1 ? 'entry' : 'entries'} and none has an outline, so there is nothing to draw. Points, such as earthquakes, come in as events: add their Home Assistant integration, then tick it under Lightning and other events in the console\'s settings.`}></lcards-message>` : nothing}
                        <div class="fact-grid">${facts.map(([label, value]) => html`<div class="fact"><span class="fact-label">${label}</span><span class="fact-value">${value}</span></div>`)}</div>
                        ${admin && feed.enabled && !feed.entity ? html`
                            <div class="panel" data-area-settings=${id}>
                                <div class="panel-head">Settings</div>
                                <div class="pair">
                                    ${(feed.languages ?? []).length > 1 ? html`
                                        <ha-selector .hass=${this.hass} .required=${false} .label=${'Language'} .value=${feed.language ?? 'auto'} data-area-language=${id}
                                            .selector=${{ select: { mode: 'dropdown', options: [{ value: 'auto', label: 'Auto' }, { value: 'en', label: 'English' }, { value: 'fr', label: 'French' }, { value: 'no', label: 'Norwegian' }].filter((o) => o.value === 'auto' || feed.languages.includes(o.value)) } }}
                                            @value-changed=${(/** @type {CustomEvent} */ e) => { if (e.detail.value && e.detail.value !== (feed.language ?? 'auto')) this._set({ areas: { [id]: { language: e.detail.value } } }); }}>
                                        </ha-selector>` : nothing}
                                    <ha-selector .hass=${this.hass} .required=${false} .label=${'Check for changes'} .value=${String(feed.refresh)} data-area-refresh=${id}
                                        .selector=${{ select: { mode: 'dropdown', options: AREA_REFRESH_CHOICES.filter((o) => Number(o.value) >= (feed.min_refresh ?? 0)) } }}
                                        @value-changed=${(/** @type {CustomEvent} */ e) => { const v = Number(e.detail.value); if (v && v !== feed.refresh) this._set({ areas: { [id]: { refresh: v } } }); }}>
                                    </ha-selector>
                                </div>
                                <span class="hint">A new alert can appear on a display up to about ${minutes} minutes after the source publishes it. The feed is checked only while a display shows it.${(feed.languages ?? []).length > 1 ? ' Auto follows Home Assistant\'s language.' : ''}</span>
                            </div>` : nothing}
                        ${admin && (feed.user || feed.entity) ? html`<div class="actions"><ha-button appearance="plain" variant="danger" ?loading=${this._busy === `area:remove:${id}`} data-action="delete-area-feed" @click=${() => this._removeAreaFeed(id, feed.name)}>Delete</ha-button></div>` : nothing}
                        ${feed.entity ? nothing : html`<div class="facts credit">
                            ${feed.credit?.text ?? this._catalogue?.sources?.[feed.source]?.credit ?? (typeof feed.credit === 'string' ? feed.credit : '')}
                            ${links.map(([w, url]) => html` · <a href=${url} target="_blank" rel="noopener noreferrer">${w}</a>`)}
                        </div>`}
                    </div>
                </div>`;
        };
        const own = feeds.filter(([, f]) => f.user), entities = feeds.filter(([, f]) => f.entity), builtIn = feeds.filter(([, f]) => !f.user && !f.entity);
        const openNew = () => { this._entityDraft = null; this._areaTried = false; this._areaDraft = emptyAreaDraft(); };
        const openEntity = () => { this._areaDraft = null; this._areaTried = false; this._entityDraft = emptyEntityDraft(); };
        /** The tile that opens a form, last of its group */
        const adding = (/** @type {string} */ id, /** @type {string} */ action, /** @type {string} */ name, /** @type {string} */ about, /** @type {() => void} */ open) => html`
            <div class="tile add" role="button" tabindex="0" data-action=${action} ?data-picked=${pickedId === id} @click=${open}
                @keydown=${(/** @type {KeyboardEvent} */ e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
                <span class="name">${name}</span>
                <span class="facts">${about}</span>
            </div>
            ${!this._wide && pickedId === id ? html`<div class="detail in-grid">${detail(id)}</div>` : nothing}`;
        const group = (/** @type {string} */ name, /** @type {string} */ key, /** @type {[string, any][]} */ list, /** @type {any} */ last = nothing) => (list.length || last !== nothing ? html`
            <div class="group-head" data-group-head=${key}>${name} · ${list.length}</div>
            <div class="tiles" data-group=${key}>
                ${repeat(list, ([id]) => id, ([id, feed]) => {
                    const chip = word(feed);
                    return html`
                        <div class="tile" role="button" tabindex="0" data-area-feed=${id} ?data-picked=${pickedId === id} aria-pressed=${pickedId === id ? 'true' : 'false'}
                            @click=${() => pick(id)}
                            @keydown=${(/** @type {KeyboardEvent} */ e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(id); } }}>
                            ${picture(id)}
                            <span class="name">${feed.name}</span>
                            <span class="facts">${sourceName(feed)}</span>
                            <div class="tile-foot">${chip ? html`<span class="chip" data-tone=${chip[1]}>${chip[0]}</span>` : html`<span></span>`}${toggle(id, feed)}</div>
                        </div>
                        ${!this._wide && pickedId === id ? html`<div class="detail in-grid">${detail(id)}</div>` : nothing}`;
                })}
                ${last}
            </div>` : nothing);
        return html`
            <div class="hint" data-areas-intro>Outlined areas on a map or a globe, such as weather alert areas. An areas object on an astrometrics card draws a feed; it is checked only while a display shows it.</div>
            <div class="gallery" ?data-wide=${this._wide} data-section="areas">
                <div class="gallery-main">
                    ${group('Built in', 'built-in', builtIn)}
                    ${group('Your own', 'own', own, admin && allowed ? adding('new', 'add-area-feed', '+ Add a feed of your own', 'A GeoJSON address', openNew) : nothing)}
                    ${admin && !allowed ? html`<div class="hint">To add a feed of your own (a GeoJSON address), switch on Allow your own sources on the Sources tab.</div>` : nothing}
                    ${group('From an entity, with no outline', 'entity', entities, admin && window.lcards?.core?.weatherLayerService?.canEntityAreas ? adding('new-entity', 'add-entity-feed', '+ Add alerts from an entity', 'A sensor you have, tied to a place', openEntity) : nothing)}
                </div>
                ${this._wide ? html`<div class="detail side">${pickedId ? detail(pickedId) : html`<div class="hint">Pick a feed to see what it is.</div>`}</div>` : nothing}
            </div>
        `;
    }

    static styles = [surfaceStyles, infoGuideStyles, css`
        /* the overview guide's picture: four boxes in a row, an arrow between two; they wrap on a narrow page */
        .flow { display: flex; flex-wrap: wrap; align-items: stretch; gap: var(--ha-space-2); }
        .flow-box {
            flex: 1 1 180px;
            padding: var(--ha-space-3);
            border: var(--ha-border-width-sm) solid var(--outline-color, var(--divider-color));
            border-radius: var(--ha-border-radius-md);
        }
        .flow-title { font-weight: var(--ha-font-weight-medium); margin-bottom: var(--ha-space-1); }
        .flow-arrow { align-self: center; flex: none; color: var(--secondary-text-color); --mdc-icon-size: 20px; }
        .info-guide { margin-bottom: var(--ha-space-3); }
        /* a guide's text: the frame is as wide as the page, so its topics stand side by side and use it */
        .info-guide-body .lead { max-width: none; font-size: var(--ha-font-size-l); }
        .info-guide-body .flow { margin-bottom: var(--ha-space-3); }
        .info-guide-body h4 { display: flex; align-items: center; gap: var(--ha-space-2); margin: 0 0 var(--ha-space-1); font-size: var(--ha-font-size-l); font-weight: var(--ha-font-weight-medium); color: var(--primary-color); --mdc-icon-size: 20px; }
        .topics { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: var(--ha-space-4) var(--ha-space-6); margin: var(--ha-space-4) 0; }
        .topic { min-width: 0; padding-left: var(--ha-space-3); border-left: var(--ha-border-width-lg) solid var(--outline-color, var(--divider-color)); }
        .guide-table { width: 100%; border-collapse: collapse; margin: var(--ha-space-2) 0 var(--ha-space-5); }
        .guide-table th, .guide-table td { padding: var(--ha-space-2) var(--ha-space-3) var(--ha-space-2) 0; text-align: left; vertical-align: top; border-bottom: var(--ha-border-width-sm) solid var(--outline-color, var(--divider-color)); }
        .guide-table th { font-weight: var(--ha-font-weight-normal); color: var(--secondary-text-color); }

        :host {
            flex: 1;
            display: flex;
            flex-direction: column;
            min-height: 0;
            overflow: hidden;
        }
        .scrollable-body > * + * { margin-top: var(--ha-space-3); }
        ha-tab-group { display: block; }
        ha-tab-group-tab ha-icon { --mdc-icon-size: 18px; margin-inline-end: var(--ha-space-1); }
        .tab-panel > * + * { margin-top: var(--ha-space-3); }

        /* The Layers sub-tab: the gallery, and on a wide page the picked layer's detail beside it */
        .gallery { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-4); align-items: start; }
        .gallery[data-wide] { grid-template-columns: minmax(0, 3fr) minmax(360px, 2fr); }
        .gallery-bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-3); margin-bottom: var(--ha-space-3); }
        .gallery-bar .search { flex: 1 1 220px; max-width: 320px; }
        .group-head { margin: var(--ha-space-3) 0 var(--ha-space-2); color: var(--secondary-text-color); font-size: var(--ha-font-size-s); text-transform: uppercase; letter-spacing: 0.5px; }
        /* (dense: the tiles after a picked one fill its row, so the detail stands under that row) */
        /* (boxes, tiles and panels are outlined in the colour an outlined form section uses: the divider colour is too faint on HA-LCARS) */
        .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); grid-auto-flow: row dense; gap: var(--ha-space-3); }
        .tile {
            display: flex; flex-direction: column; gap: var(--ha-space-1); min-width: 0; padding-bottom: var(--ha-space-2); overflow: hidden; cursor: pointer;
            border: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
        }
        .tile:hover, .tile:focus-visible { border-color: var(--primary-color); outline: none; }
        .tile[data-picked] { border-color: var(--primary-color); box-shadow: 0 0 0 var(--ha-border-width-sm) var(--primary-color); }
        .tile > .name, .tile > .facts { padding: 0 var(--ha-space-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tile-foot { display: flex; align-items: center; justify-content: space-between; gap: var(--ha-space-2); padding: var(--ha-space-1) var(--ha-space-2) 0; min-height: var(--ha-space-8); }
        .picture { position: relative; aspect-ratio: 2 / 1; overflow: hidden; display: flex; align-items: center; justify-content: center; background-color: black; background-size: 100% 100%; }
        .picture img { position: absolute; inset: 0; width: 100%; height: 100%; }
        .picture ha-icon { --mdc-icon-size: 32px; color: var(--secondary-text-color); filter: drop-shadow(0 0 var(--ha-space-1) black); }
        .picture .sample { position: absolute; inset-inline-end: var(--ha-space-1); bottom: var(--ha-space-1); padding: 0 var(--ha-space-1); font-size: var(--ha-font-size-xs); color: var(--secondary-text-color); background: var(--card-background-color); border-radius: var(--ha-border-radius-sm); }
        .chip { padding: 0 var(--ha-space-2); font-size: var(--ha-font-size-s); line-height: 1.7; white-space: nowrap; border: var(--ha-border-width-sm) solid var(--divider-color); border-radius: var(--ha-border-radius-pill); color: var(--secondary-text-color); }
        .chip[data-tone='ok'] { color: var(--success-color); border-color: var(--success-color); }
        .chip[data-tone='warn'] { color: var(--warning-color); border-color: var(--warning-color); }
        .detail { min-width: 0; padding: var(--ha-space-3); border: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg)); }
        /* (it stays in view while the tiles scroll, and scrolls itself when it is taller than the page) */
        .detail.side { position: sticky; top: 0; max-height: calc(100vh - var(--ha-space-20) * 3); overflow-y: auto; }
        .detail.in-grid { grid-column: 1 / -1; }
        /* (beside the gallery the picture stands over the text; under a tile's row it stands beside it, while there is room) */
        .detail-body { display: flex; flex-wrap: wrap; gap: var(--ha-space-3); }
        .detail-pictures { flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: var(--ha-space-2); }
        .detail-text { flex: 2 1 320px; min-width: 0; display: flex; flex-direction: column; gap: var(--ha-space-2); }
        .detail.side .detail-pictures, .detail.side .detail-text { flex-basis: 100%; }
        .detail.in-grid .detail-pictures { max-width: 480px; }
        .detail-pictures > .picture { border-radius: var(--ha-border-radius-md); }
        .detail-body .legend { align-self: flex-start; max-width: 100%; max-height: 96px; object-fit: contain; border-radius: var(--ha-border-radius-sm); }
        .detail-head { display: flex; align-items: center; gap: var(--ha-space-2); margin-top: var(--ha-space-1); }
        .detail-name { flex: 1 1 auto; min-width: 0; font-size: var(--ha-font-size-xl); font-weight: var(--ha-font-weight-medium); }
        .usage { display: flex; flex-direction: column; gap: var(--ha-space-4); }
        .totals { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: var(--ha-space-3); }
        .total { display: flex; flex-direction: column; gap: var(--ha-space-1); min-width: 0; padding: var(--ha-space-3); border: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg)); }
        .total.cache { grid-column: span 2; }
        .total-label { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); text-transform: uppercase; letter-spacing: 0.5px; }
        .total-value { font-size: var(--ha-font-size-3xl); line-height: 1.2; }
        .total-value[data-warn] { color: var(--warning-color); }
        .total ha-button { align-self: flex-start; }
        .cache-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-3); margin-top: var(--ha-space-2); }
        .cache-row ha-selector { flex: 0 1 150px; }
        .cache-row .hint { flex: 1 1 160px; }
        .use-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--ha-space-2); }
        .use-tile { display: flex; min-width: 0; overflow: hidden; cursor: pointer; border: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg)); }
        .use-tile:hover, .use-tile:focus-visible { border-color: var(--primary-color); outline: none; }
        .use-tile[data-picked] { border-color: var(--primary-color); box-shadow: 0 0 0 var(--ha-border-width-sm) var(--primary-color); }
        .use-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: var(--ha-space-1); padding: var(--ha-space-2) var(--ha-space-3); }
        .use-text .name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .use-line { display: flex; align-items: baseline; justify-content: space-between; gap: var(--ha-space-2); min-width: 0; }
        .use-line .facts { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .thumb { position: relative; flex: 0 0 64px; align-self: stretch; min-height: 64px; display: flex; align-items: center; justify-content: center; overflow: hidden; background-color: black; background-size: 100% 100%; }
        .thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .thumb .areas-drawn { position: absolute; inset: 0; width: 100%; height: 100%; }
        .thumb ha-icon { color: var(--secondary-text-color); filter: drop-shadow(0 0 var(--ha-space-1) black); }
        .use-bar.tiles-bar { margin: var(--ha-space-4) 0 var(--ha-space-2); justify-content: flex-start; gap: var(--ha-space-3); }
        .use-bar.tiles-bar .group-head { margin: 0; }
        .usage .detail { display: flex; flex-direction: column; gap: var(--ha-space-2); }
        .usage [data-action='use-more'] { margin-top: var(--ha-space-2); }
        .picture.mosaic { display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 1fr; gap: 0; }
        .picture.mosaic[data-count='1'], .picture.mosaic[data-count='0'] { grid-template-columns: 1fr; }
        .picture.mosaic img { position: static; width: 100%; height: 100%; object-fit: cover; min-height: 0; }
        .picture.mosaic[data-count='3'] img:first-child { grid-row: span 2; }
        .picture .areas-drawn { position: absolute; inset: 0; width: 100%; height: 100%; }
        .areas-drawn path { fill: var(--primary-color); fill-opacity: 0.25; stroke: var(--primary-color); stroke-width: 1.5; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
        .areas-drawn path[data-severity="1"] { fill: var(--lcars-yellow, var(--warning-color)); stroke: var(--lcars-yellow, var(--warning-color)); }
        .areas-drawn path[data-severity="2"] { fill: var(--lcars-orange, var(--warning-color)); stroke: var(--lcars-orange, var(--warning-color)); }
        .areas-drawn path[data-severity="3"] { fill: var(--lcars-red, var(--error-color)); stroke: var(--lcars-red, var(--error-color)); }
        .tile.add { justify-content: center; align-items: center; text-align: center; border-style: dashed; border-color: color-mix(in srgb, var(--primary-color) 55%, transparent); color: var(--primary-color); min-height: 140px; padding: var(--ha-space-3); }
        .own-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-4); }
        .permit { display: inline-flex; align-items: center; gap: var(--ha-space-2); text-transform: none; letter-spacing: normal; color: var(--primary-text-color); }
        .panel { border: var(--ha-border-width-sm) solid var(--chip-background-color, var(--divider-color)); border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg)); padding: var(--ha-space-3); margin-top: var(--ha-space-3); display: flex; flex-direction: column; gap: var(--ha-space-2); }
        .panel-head { font-size: var(--ha-font-size-l); }
        .feed-row { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; grid-template-areas: 'thumb name act' 'thumb facts act'; column-gap: var(--ha-space-3); align-items: center; padding: var(--ha-space-1) 0; }
        .feed-row + .feed-row { border-top: var(--ha-border-width-sm) solid var(--divider-color); }
        .feed-row .thumb { grid-area: thumb; width: 48px; height: 28px; object-fit: cover; border-radius: var(--ha-border-radius-sm); }
        .feed-row .feed-name { grid-area: name; }
        .feed-row .facts { grid-area: facts; }
        .feed-row ha-switch, .feed-row ha-button { grid-area: act; }
        .feed-row:not(:has(.thumb)) { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'name act' 'facts act'; }
        .choice-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: 'radio name act' 'radio facts act'; column-gap: var(--ha-space-3); align-items: center; padding: var(--ha-space-2) 0; cursor: pointer; }
        /* (a row whose control is not part of the choice: the label is the radio and its words, the control stands beside it) */
        .choice-label { display: contents; cursor: pointer; }
        .choice-row ha-selector { grid-area: act; width: min(220px, 40vw); }
        .choice-row + .choice-row { border-top: var(--ha-border-width-sm) solid var(--divider-color); }
        .choice-row input { grid-area: radio; accent-color: var(--primary-color); width: 18px; height: 18px; margin: 0; }
        .choice-row .feed-name { grid-area: name; }
        .choice-row .facts { grid-area: facts; }
        .choice-row ha-button { grid-area: act; }
        .tag { font-size: var(--ha-font-size-xs); padding: 0 var(--ha-space-2); border-radius: var(--ha-border-radius-sm); color: var(--secondary-text-color); border: var(--ha-border-width-sm) solid var(--divider-color); }
        .add-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ha-space-3); padding-top: var(--ha-space-2); }
        .reach { position: relative; height: 10px; border-radius: var(--ha-border-radius-sm); background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent)); margin-top: var(--ha-space-3); }
        .reach > span { position: absolute; top: 0; bottom: 0; }
        .reach .kept { background: var(--primary-color); }
        .reach .could { background: repeating-linear-gradient(135deg, var(--secondary-text-color) 0 4px, transparent 4px 8px); opacity: 0.6; }
        .reach .ahead { background: repeating-linear-gradient(135deg, var(--primary-color) 0 4px, transparent 4px 8px); }
        .reach .now { width: 2px; top: -6px; bottom: -4px; background: var(--primary-text-color); }
        .reach-ends { position: relative; display: flex; justify-content: space-between; font-size: var(--ha-font-size-xs); color: var(--secondary-text-color); }
        .reach-ends .reach-now { position: absolute; transform: translateX(-50%); }
        .reach-row { display: grid; grid-template-columns: minmax(140px, 1fr) minmax(0, 2fr); gap: var(--ha-space-3); align-items: start; }
        .reach-row > .hint:only-child { grid-column: 1 / -1; }
        .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: var(--ha-space-3); }
        .meter { height: 6px; border-radius: var(--ha-border-radius-pill); background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent)); overflow: hidden; }
        .meter > span { display: block; height: 100%; background: var(--primary-color); }
        /* (two bars in one: what is now, bright, over what it comes to when full, grey) */
        .meter { position: relative; }
        .meter > .meter-now, .meter > .meter-more { position: absolute; inset-block: 0; inset-inline-start: 0; border-radius: var(--ha-border-radius-pill); }
        .meter > .meter-more { background: var(--secondary-text-color); opacity: 0.45; }
        .meter[data-warn] > .meter-now { background: var(--warning-color); }
        .meter[data-none] { visibility: hidden; }
        .fact-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--ha-space-3); margin: var(--ha-space-2) 0; }
        .fact { display: flex; flex-direction: column; min-width: 0; }
        .fact-label { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        .fact-value { font-size: var(--ha-font-size-l); overflow-wrap: anywhere; }
        .credit { margin-top: var(--ha-space-2); }

        lcards-form-section { display: block; min-width: 0; }
        .layers { display: grid; grid-template-columns: minmax(0, 1fr); }
        .layer, .source {
            display: flex;
            flex-direction: column;
            gap: var(--ha-space-2);
            padding: var(--ha-space-3) 0;
        }
        .layer + .layer, .source + .source { border-top: var(--ha-border-width-sm) solid var(--divider-color); }
        .name { font-weight: var(--ha-font-weight-medium); }
        .facts, .hint { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        .controls { display: flex; gap: var(--ha-space-3); align-items: center; flex-wrap: wrap; }
        .controls ha-selector { flex: 1 1 220px; max-width: 320px; }
        .actions { display: flex; gap: var(--ha-space-2); margin-inline-start: auto; }
        .actions.start { margin-inline-start: 0; }
        .use-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--ha-space-2); margin-bottom: var(--ha-space-2); }
        .use-hosts, .use-metric { margin-bottom: var(--ha-space-2); }
        .left-row { display: flex; align-items: center; justify-content: space-between; gap: var(--ha-space-3); padding-block: var(--ha-space-1); }
        lcards-weather-use-chart { margin-block: var(--ha-space-2); }
        .user-form ha-selector { display: block; max-width: 560px; }
        /* (the form of a source of your own stands in the detail: one column, its fields as wide as it) */
        .detail-body.user-form ha-selector { max-width: none; }
        .detail-body.user-form .detail-text { display: flex; flex-direction: column; gap: var(--ha-space-3); }
        .detail-body.user-form .box, .detail-body.user-form .pair { max-width: none; margin-top: 0; }
        .detail-body.user-form lcards-form-section .form-field + .form-field, .detail-body.user-form lcards-form-section .form-field + .pair,
        .detail-body.user-form lcards-form-section .pair + .form-field, .detail-body.user-form lcards-form-section .pair + .pair,
        .detail-body.user-form lcards-form-section .box, .detail-body.user-form lcards-form-section .hint { margin-top: var(--ha-space-3); }
        .detail-body.user-form lcards-form-section .hint { display: block; }
        .form-field { min-width: 0; display: flex; flex-direction: column; gap: var(--ha-space-1); }
        /* (side by side, fields start on one line) */
        .detail-body.user-form lcards-form-section .pair > .form-field, .detail-body.user-form lcards-form-section .box > .form-field { margin-top: 0; }
        .detail-body.user-form .pair, .detail-body.user-form .box { align-items: start; }
        .field-label { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        .trial-picture { border-radius: var(--ha-border-radius-md); }
        .trial-picture .trial { position: absolute; inset: 0; margin: 0; max-width: none; }
        .trial-picture .trial img { width: 100%; height: 100%; object-fit: contain; border: 0; border-radius: 0; background: transparent; }
        .trial-bar { position: absolute; inset-inline: var(--ha-space-2); bottom: var(--ha-space-2); display: flex; align-items: center; gap: var(--ha-space-2); }
        .trial-facts { min-width: 0; padding: var(--ha-space-1) var(--ha-space-3); font-size: var(--ha-font-size-s); border-radius: var(--ha-border-radius-pill); background: color-mix(in srgb, var(--primary-background-color) 80%, transparent); }
        /* The form's groups stand side by side while there is room (two columns on a desktop), the test picture among them */
        .area-body { display: contents; }
        .layer[data-area-feed] ha-selector { display: block; max-width: 320px; margin-top: var(--ha-space-2); }
        .trial { margin-top: var(--ha-space-3); max-width: 560px; }
        .trial img { display: block; width: 100%; background: var(--primary-background-color); border: var(--ha-border-width-sm) solid var(--divider-color); border-radius: var(--ha-border-radius-md); }
        .user-form ha-selector + ha-selector, .user-form lcards-message + ha-selector { margin-top: var(--ha-space-3); }
        .box { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--ha-space-3); max-width: 560px; margin-top: var(--ha-space-3); }
        .key-row { display: flex; gap: var(--ha-space-2); align-items: center; flex-wrap: wrap; }
        .key-row ha-input { flex: 1 1 240px; max-width: 360px; }
        /* The browser's link blue is unreadable on dark themes (HA-LCARS): links take the theme's primary colour, as in Home Assistant. */
        a { color: var(--primary-color); overflow-wrap: anywhere; }
        code { font-family: var(--ha-font-family-code); }
    `];
}

if (!customElements.get('lcards-weather-sources-tab')) {
    customElements.define('lcards-weather-sources-tab', LCARdSWeatherSourcesTab);
}
