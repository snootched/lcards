/**
 * @fileoverview PlacesService: the list of places kept in LCARdS Config, and the weather at a
 * place at a time (now, recorded, forecast), merged from everything the place links.
 *
 * One answer for tiles, charts and instruments: `weatherAt(id, time)`. A display follows a
 * place with `follow(id, callback, { back })`, which subscribes to the forecasts of its
 * weather entities and, for a timeline that goes back, loads their record.
 *
 * The list is one global key of the integration's storage (`places`): administrators write
 * it, everyone reads it, and every open page hears of a change (`onStorageChanged`).
 *
 * @module core/places/PlacesService
 */
import { BaseService } from '../BaseService.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { registryKey, sameRegistries } from '../../utils/ha-targets.js';
import { PLACES_KEY, PLACES_VERSION, readPlaces, resolvePlace, placePosition, placeMoves, nearestPlace, KM_PER_MILE } from './place-record.js';
import { sunStates } from './place-sun.js';
import { PLACE_READINGS } from './readings.js';
import { NOW_MARGIN, weatherNow, withThisHour, weatherAhead, weatherOfDay, weatherRecorded, forecastSources, readingSources, recordedSeries, forecastEntries, readingUnit } from './place-weather.js';

/** @typedef {import('./place-record.js').Place} Place */
/** @typedef {import('./place-record.js').ResolvedPlace} ResolvedPlace */
/** @typedef {import('./place-weather.js').PlaceWeather} PlaceWeather */

const HOUR = 3_600_000, DAY = 24 * HOUR;
/** How long the record of an entity nobody follows is kept, ms */
export const RECORD_KEEP = 60_000;
/** How many answers are remembered, the oldest let go first */
const ANSWERS_KEPT = 100;
/** Days and nights are worked out for whole ten minutes, and this many stretches are remembered */
const SUN_STEP = 600_000, SUNS_KEPT = 12;

export class PlacesService extends BaseService {
    /** @param {{ integration?: () => any, forecasts?: () => any }} [deps] - for tests; by default the core's services */
    constructor(deps = {}) {
        super();
        this._integration = deps.integration ?? (() => /** @type {any} */ (globalThis).window?.lcards?.core?.integrationService ?? null);
        this._forecasts = deps.forecasts ?? (() => /** @type {any} */ (globalThis).window?.lcards?.core?.forecastService ?? null);
        /** @type {any} */
        this._hass = null;
        /** @type {Place[]} */
        this._places = [];
        /** The list has been read (it can be empty) */
        this.loaded = false;
        /** @type {Promise<Place[]> | null} */
        this._reading = null;
        /** @type {(() => void) | null} */
        this._storageOff = null;
        /** @type {Set<() => void>} */
        this._listListeners = new Set();
        /** @type {Map<string, { resolved: ResolvedPlace, registries: any }>} */
        this._resolved = new Map();
        /** @type {Set<{ id: string, callback: () => void, back: number, offs: (() => void)[], entities: string[], weather: string, near: string | null }>} */
        this._followers = new Set();
        /** @type {Map<string, { rows: any[] | null, from: number, loading: boolean, stale: boolean, timer: any }>} */
        this._records = new Map();
        /** @type {any} the connection whose reconnects are heard */
        this._listening = null;
        /** Days and nights worked out, the oldest first @type {Map<string, { t: number, v: string }[]>} */
        this._suns = new Map();
        /** @type {Map<string, PlaceWeather>} the latest answers by what they say, so an equal one is the same object */
        this._last = new Map();
    }

    // ── The list ────────────────────────────────────────────────────────────

    /** @returns {Place[]} */
    get places() { return this._places; }

    /** @param {string} id @returns {Place | null} */
    get(id) { return this._places.find((p) => p.id === id) ?? null; }

    /**
     * Read the list, once; later changes arrive by themselves.
     * @returns {Promise<Place[]>}
     */
    load() {
        this._reading ??= this._read();
        return this._reading;
    }

    /** @returns {Promise<Place[]>} @private */
    async _read() {
        const integration = this._integration();
        await integration?.onReady?.();
        this._storageOff ??= integration?.onStorageChanged?.(PLACES_KEY, () => { this._reading = this._read(); }) ?? null;
        const stored = await integration?.readStorage?.(PLACES_KEY);
        this._take(readPlaces(stored));
        return this._places;
    }

    /** @param {Place[]} places @private */
    _take(places) {
        const same = this.loaded && JSON.stringify(places) === JSON.stringify(this._places);
        this.loaded = true;
        if (same) return;
        this._places = places;
        this._resolved.clear();
        this._refollow();
        this._tell(this._listListeners);
    }

    /**
     * Store the list (administrators). Every open page takes it.
     * @param {any[]} places
     * @returns {Promise<boolean>} false when it was refused
     */
    async save(places) {
        const clean = readPlaces({ places });
        const ok = await this._integration()?.writeStorage?.({ [PLACES_KEY]: { version: PLACES_VERSION, places: clean } });
        if (ok) { this._take(clean); this._reading = Promise.resolve(this._places); }
        return !!ok;
    }

    /**
     * A copy with a list of its own that nothing stores: what an editor shows until it is saved.
     * The caller hands it each new hass.
     * @returns {PlacesService}
     */
    draft() {
        const copy = new PlacesService({ integration: () => null, forecasts: this._forecasts });
        copy._reading = Promise.resolve(this._places);
        copy._hass = this._hass;
        copy.replace(this._places);
        return copy;
    }

    /** Put another list in this copy's place, unstored @param {any[]} places */
    replace(places) { this._take(readPlaces({ places })); }

    /** @param {() => void} callback - the list, or what a place's links hold, changed @returns {() => void} */
    onChange(callback) {
        this._listListeners.add(callback);
        return () => { this._listListeners.delete(callback); };
    }

    // ── What a place holds ──────────────────────────────────────────────────

    /**
     * A place with its links looked up; kept until the registries change.
     * @param {string} id @returns {ResolvedPlace | null}
     */
    resolve(id) {
        const place = this.get(id);
        if (!place || !this._hass) return null;
        const registries = registryKey(this._hass);
        const kept = this._resolved.get(id);
        if (kept && sameRegistries(kept.registries, registries)) {
            // (a person or tracker moves)
            kept.resolved.position = placePosition(place, kept.resolved.zones, this._hass);
            return kept.resolved;
        }
        const resolved = resolvePlace(place, this._hass);
        this._resolved.set(id, { resolved, registries });
        return resolved;
    }

    /**
     * The other place whose weather a place that moves shows, with the way to it in whole km;
     * null when it has weather of its own, stays where it is, or none is near enough.
     * @param {string} id @returns {{ id: string, name: string, distance: number } | null}
     */
    near(id) {
        const near = this._near(id);
        return near ? { id: near.resolved.place.id, name: near.resolved.place.name, distance: Math.round(near.distance) } : null;
    }

    /** @param {string} id @private */
    _near(id) {
        const place = this.get(id);
        if (!place || !placeMoves(place)) return null;
        const resolved = this.resolve(id);
        return resolved ? nearestPlace(resolved, this._places.flatMap((p) => this.resolve(p.id) ?? [])) : null;
    }

    /**
     * The place whose sources answer for a place: itself, or the nearest one under its name.
     * @param {string} id @returns {ResolvedPlace | null} @private
     */
    _answering(id) {
        const near = this._near(id);
        return near ? { ...near.resolved, place: { ...near.resolved.place, id, name: this.get(id)?.name ?? id } } : this.resolve(id);
    }

    /** The entities a place's weather and position are read from @param {string} id @returns {string[]} */
    entitiesOf(id) {
        const at = this.resolve(id)?.position?.entity;
        return [...(this._answering(id)?.entities ?? []), ...(at ? [at] : [])];
    }

    // ── The weather at a time ───────────────────────────────────────────────

    /**
     * The weather at a place at a time. The same object while nothing changed.
     * @param {string} id @param {number} [time] - ms @param {number} [now]
     * @returns {PlaceWeather | null} null for a place that is not there
     */
    weatherAt(id, time = Date.now(), now = Date.now()) {
        const resolved = this._answering(id);
        if (!resolved) return null;
        const lists = (/** @type {string} */ entity, /** @type {string} */ type) => this._forecasts()?.get(entity, type) ?? null;
        const weather = Math.abs(time - now) <= NOW_MARGIN ? withThisHour(weatherNow(resolved, this._hass), resolved, this._hass, now, lists)
            : time > now ? weatherAhead(resolved, this._hass, time, lists)
                : weatherRecorded(resolved, this._hass, time, (entity) => this._records.get(entity)?.rows ?? null);
        // (where it is, as a person or a zone says it: a point of a map can stand there)
        const at = this.resolve(id)?.position;
        if (at) Object.assign(weather.state.attributes, { latitude: at.latitude, longitude: at.longitude });
        Object.assign(weather.state.attributes, this._sunTimes(id, time));
        const near = this.near(id);
        if (near) {
            const unit = this._hass?.config?.unit_system?.length === 'mi' ? 'mi' : 'km';
            weather.near = near;
            Object.assign(weather.state.attributes, { nearest_place: near.name, nearest_distance: Math.round(unit === 'mi' ? near.distance / KM_PER_MILE : near.distance), distance_unit: unit });
        }
        return this._keep(weather);
    }

    /** The same object for the same answer: several displays can ask for several times, and each keeps getting its own @param {PlaceWeather} weather @returns {PlaceWeather} @private */
    _keep(weather) {
        const key = JSON.stringify(weather), kept = this._last.get(key) ?? weather;
        this._last.delete(key);
        this._last.set(key, kept);
        if (this._last.size > ANSWERS_KEPT) this._last.delete(/** @type {string} */ (this._last.keys().next().value));
        return kept;
    }

    /**
     * The daily forecast at a place for a day counted from today, read as a weather entity.
     * @param {string} id @param {number} day - 0 today @returns {PlaceWeather | null} null for a place that is not there
     */
    dayAt(id, day) {
        const resolved = this._answering(id);
        if (!resolved) return null;
        const weather = weatherOfDay(resolved, this._hass, day, (entity, type) => this._forecasts()?.get(entity, type) ?? null);
        return this._keep(weather);
    }

    /** What a place's daily forecast has a value for, on any day @param {string} id @returns {string[]} */
    dailyReadings(id) {
        const resolved = this._answering(id), have = new Set();
        for (const s of resolved?.sources ?? []) for (const entry of (s.weather && this._forecasts()?.get(s.weather, 'daily')) || []) for (const [key, v] of Object.entries(entry)) if (key in PLACE_READINGS && v !== null && v !== undefined) have.add(key);
        return [...have];
    }

    /** The sources whose forecasts have a reading, by reading @param {string} id @returns {Record<string, string[]>} */
    forecastSources(id) {
        const resolved = this._answering(id);
        return resolved ? forecastSources(resolved, (entity, type) => this._forecasts()?.get(entity, type) ?? null) : {};
    }

    /** The sources that have a reading, now or in a forecast @param {string} id @param {string} reading @returns {{ id: string, name: string }[]} */
    sourcesOf(id, reading) {
        const resolved = this._answering(id);
        return resolved ? readingSources(resolved, this._hass, reading, (entity, type) => this._forecasts()?.get(entity, type) ?? null) : [];
    }

    /**
     * A reading over the time that is recorded (as far as a follower's `back` loaded it).
     * @param {string} id @param {string} reading - `condition` for the sky
     * @param {string | null} [source] - one of its sources alone
     * @returns {{ t: number, v: number | string }[]}
     */
    recorded(id, reading, source = null) {
        const resolved = this._answering(id);
        return resolved ? recordedSeries(resolved, this._hass, reading, (entity) => this._records.get(entity)?.rows ?? null, source) : [];
    }

    /**
     * One kind of a place's forecast, as a weather entity's list, for a reading.
     * @param {string} id @param {string} reading @param {string} type - hourly, twice_daily or daily
     * @param {string | null} [source] - one of its sources alone
     * @returns {any[]}
     */
    forecast(id, reading, type, source = null) {
        const resolved = this._answering(id);
        return resolved ? forecastEntries(resolved, this._hass, reading, type, (entity, kind) => this._forecasts()?.get(entity, kind) ?? null, source) : [];
    }

    /**
     * Day and night where a place is, over a stretch of time (`sunStates()`).
     * @param {string} id @param {number} from - ms @param {number} to - ms
     * @returns {{ t: number, v: string }[]} empty while the place has no position
     */
    sun(id, from, to) {
        const at = this.resolve(id)?.position;
        if (!at) return [];
        // (a chart asks at every draw: the same answer for ten minutes)
        const start = Math.floor(from / SUN_STEP) * SUN_STEP, end = Math.ceil(to / SUN_STEP) * SUN_STEP;
        const key = [at.latitude, at.longitude, start, end].join();
        const kept = this._suns.get(key) ?? sunStates(at.latitude, at.longitude, start, end);
        this._suns.delete(key);
        this._suns.set(key, kept);
        if (this._suns.size > SUNS_KEPT) this._suns.delete(/** @type {string} */ (this._suns.keys().next().value));
        return kept;
    }

    /**
     * The next sunrise and sunset after a time where a place is, named as `sun.sun` names them.
     * @param {string} id @param {number} time - ms
     * @returns {{ next_rising?: string, next_setting?: string }} without the one there is none of in two days
     * @private
     */
    _sunTimes(id, time) {
        // (whole days, so a timeline that is moved asks for the same stretch)
        const day = Math.floor(time / DAY) * DAY, states = this.sun(id, day, day + 3 * DAY);
        const next = (/** @type {string} */ v) => states.find((s, i) => i > 0 && s.t > time && s.v === v && states[i - 1].v !== v);
        const up = next('above_horizon'), down = next('below_horizon');
        return { ...(up && { next_rising: new Date(up.t).toISOString() }), ...(down && { next_setting: new Date(down.t).toISOString() }) };
    }

    /**
     * What a place has besides its weather: the entities of its own that none of the readings
     * is. A weather integration's extras (its icon code, its counts of warnings) are not; an
     * entity the place names itself is.
     * @param {string} id
     * @returns {string[]}
     */
    ownEntities(id) {
        const resolved = this.resolve(id);
        if (!resolved) return [];
        const named = new Set(resolved.place.entities);
        return [...new Set(resolved.sources.flatMap((s) => (s.weather ? s.others.filter((e) => named.has(e)) : s.others)))].filter((e) => !!this._hass?.states?.[e]);
    }

    /** The unit a place's reading is in @param {string} id @param {string} reading @returns {string | null} */
    unitOf(id, reading) {
        const resolved = this._answering(id);
        return resolved ? readingUnit(resolved, this._hass, reading) : null;
    }

    /**
     * Follow a place: the callback is called when what it answers may have changed (a state, a
     * forecast, the record, the place itself).
     * @param {string} id @param {() => void} callback
     * @param {{ back?: number }} [options] - back: the hours of record to load
     * @returns {() => void}
     */
    follow(id, callback, { back = 0 } = {}) {
        const follower = { id, callback, back, offs: /** @type {(() => void)[]} */ ([]), entities: /** @type {string[]} */ ([]), weather: '', near: null };
        this._followers.add(follower);
        this.load().catch((err) => lcardsLog.warn('[PlacesService] the places could not be read', err));
        this._attach(follower);
        return () => {
            this._followers.delete(follower);
            follower.offs.forEach((off) => off());
            follower.offs = [];
            this._releaseRecords();
        };
    }

    /** What a follower listens to, from what its place holds now @param {any} follower @private */
    _attach(follower) {
        const resolved = this._answering(follower.id), own = this.get(follower.id)?.position;
        // (its position is followed before the tracker has one)
        const at = this.resolve(follower.id)?.position?.entity ?? (own && 'entity' in own ? own.entity : null);
        follower.near = this.near(follower.id)?.id ?? null;
        follower.entities = resolved ? [...resolved.entities, ...(at ? [at] : [])] : [];
        const weather = (resolved?.sources ?? []).flatMap((s) => (s.weather && this._hass?.states?.[s.weather] ? [s.weather] : []));
        if (weather.join() !== follower.weather) {
            follower.weather = weather.join();
            const old = follower.offs;
            follower.offs = weather.map((w) => this._forecasts()?.follow(w, follower.callback, 'auto', this._hass.states[w]) ?? (() => {}));
            old.forEach((/** @type {() => void} */ off) => off());
        }
        if (follower.back > 0 && resolved) this._loadRecords(resolved, follower.back);
    }

    /** @private */
    _refollow() {
        for (const follower of this._followers) { this._attach(follower); this._tell([follower.callback]); }
        this._releaseRecords();
    }

    /** @param {any} hass @override */
    updateHass(hass) {
        const old = this._hass;
        this._hass = hass;
        if (!hass) return;
        this._listen(hass.connection);
        if (!old || !sameRegistries(registryKey(old), registryKey(hass))) {
            this._refollow();
            if (old) this._tell(this._listListeners);
            return;
        }
        // a linked entity that had no state has one now: what it reads is known from its state
        let late = false;
        for (const [id, kept] of this._resolved) if (kept.resolved.missing.some((e) => hass.states[e])) { this._resolved.delete(id); late = true; }
        for (const [entity, record] of this._records) {
            const state = hass.states[entity];
            if (record.rows && state && state !== old.states[entity]) record.rows.push(this._row(entity, state));
        }
        if (late) { this._refollow(); return; }
        for (const follower of this._followers) {
            if (!follower.entities.some((e) => hass.states[e] !== old.states[e])) continue;
            // (whoever it follows came nearer to another place)
            if ((this.near(follower.id)?.id ?? null) !== follower.near) { this._attach(follower); this._releaseRecords(); }
            this._tell([follower.callback]);
        }
    }

    /**
     * Take a display's hass when it knows more of a place than this service does: the core hands
     * on only what a card on the page follows, so before the first one the states here can be old.
     * @param {string} id @param {any} hass
     */
    offer(id, hass) {
        if (!hass || hass === this._hass) return;
        const at = (/** @type {any} */ state) => Date.parse(state?.last_updated) || 0;
        if (!this._hass || this.entitiesOf(id).some((e) => at(hass.states[e]) > at(this._hass.states[e]))) this.updateHass(hass);
    }

    /** @param {Iterable<() => void>} listeners @private */
    _tell(listeners) {
        for (const listener of [...listeners]) {
            try { listener(); } catch (err) { lcardsLog.warn('[PlacesService] a listener failed', err); }
        }
    }

    // ── The record ──────────────────────────────────────────────────────────

    /** @param {string} entity @param {any} state @private */
    _row(entity, state) {
        const t = Date.parse(state.last_updated) || Date.now();
        return entity.startsWith('weather.') ? { t, s: state.state, a: state.attributes } : { t, s: state.state };
    }

    /** A gap in the connection is a gap in the record: load it again @param {any} connection @private */
    _listen(connection) {
        if (!connection?.addEventListener || this._listening === connection) return;
        this._listening = connection;
        connection.addEventListener('ready', () => {
            for (const record of this._records.values()) record.stale = true;
            for (const f of this._followers) { const resolved = f.back > 0 ? this._answering(f.id) : null; if (resolved) this._loadRecords(resolved, f.back); }
        });
    }

    /** @param {ResolvedPlace} resolved @param {number} back - hours @private */
    _loadRecords(resolved, back) {
        const from = Date.now() - back * HOUR;
        // only what a reading comes from: a source's warnings and codes are not shown over time
        const wanted = [...new Set(resolved.sources.flatMap((s) => [...Object.values(s.readings), ...Object.values(s.fallbacks).flat(), ...(s.weather ? [s.weather] : [])]))].filter((entity) => {
            const record = this._records.get(entity);
            // (a record that began within the hour asked for is long enough: the window moves on)
            return !record || (!record.loading && (record.stale || record.from > from + HOUR));
        });
        for (const weather of [true, false]) {
            const entities = wanted.filter((e) => e.startsWith('weather.') === weather);
            if (entities.length) this._fetchRecord(entities, from, weather);
        }
    }

    /** @param {string[]} entities @param {number} from @param {boolean} attributes @private */
    async _fetchRecord(entities, from, attributes) {
        const connection = this._hass?.connection;
        if (!connection?.sendMessagePromise) return;
        for (const entity of entities) {
            const kept = this._records.get(entity);
            if (kept) { kept.loading = true; kept.stale = false; } else this._records.set(entity, { rows: null, from: Infinity, loading: true, stale: false, timer: null });
        }
        /** @type {any} */
        let result = null;
        try {
            result = await connection.sendMessagePromise({
                type: 'history/history_during_period', entity_ids: entities, start_time: new Date(from).toISOString(),
                minimal_response: !attributes, no_attributes: !attributes, significant_changes_only: false,
            });
        } catch (err) {
            lcardsLog.warn('[PlacesService] the record could not be read', err);
        }
        for (const entity of entities) {
            const record = this._records.get(entity);
            if (!record) continue; // let go of meanwhile
            record.loading = false;
            if (!result) { if (!record.rows) this._records.delete(entity); continue; }
            /** @type {any[]} */
            const rows = (result[entity] ?? []).map((/** @type {any} */ r) => ({ t: (r.lu ?? r.lc) * 1000, s: r.s, ...(attributes ? { a: r.a } : {}) }));
            // (a state that arrived while the answer was on its way)
            const state = this._hass?.states?.[entity];
            if (state) { const row = this._row(entity, state); if (!rows.length || row.t > rows[rows.length - 1].t) rows.push(row); }
            record.rows = rows;
            record.from = from;
        }
        for (const f of this._followers) if (f.back > 0 && f.entities.some((e) => entities.includes(e))) this._tell([f.callback]);
    }

    /** Let go of the records nobody follows, a little later @private */
    _releaseRecords() {
        const used = new Set([...this._followers].filter((f) => f.back > 0).flatMap((f) => f.entities));
        for (const [entity, record] of this._records) {
            if (used.has(entity)) { clearTimeout(record.timer); record.timer = null; continue; }
            record.timer ??= setTimeout(() => {
                record.timer = null;
                if (![...this._followers].some((f) => f.back > 0 && f.entities.includes(entity))) this._records.delete(entity);
            }, RECORD_KEEP);
            /** @type {any} */ (record.timer)?.unref?.();
        }
    }
}
