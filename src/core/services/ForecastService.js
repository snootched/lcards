/**
 * @fileoverview ForecastService: weather forecasts, subscribed once per entity and
 * kind and shared by every card that asks.
 *
 * A `weather` entity's state is the weather now. Its forecast is not on the entity:
 * Home Assistant sends it on `weather/subscribe_forecast` (the more-info dialog's own
 * source), one list per kind (hourly, twice_daily, daily). This service keeps the
 * latest list of each and tells its subscribers when one arrives.
 *
 * - `subscribe(entityId, type, callback)` opens the subscription on first use and
 *   closes it a little after the last subscriber leaves (a card that reconnects, or
 *   takes its config again, finds the list still there).
 * - `get()` and `at()` are synchronous, from memory.
 * - Home Assistant sends a subscription again after a reconnect.
 *
 * @module core/services/ForecastService
 */
import { BaseService } from '../BaseService.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { FORECAST_TYPES, isForecastType, forecastTypes, forecastAt, forecastState } from './forecast-entries.js';

/** How long a forecast nobody subscribes to is kept open, ms */
export const RELEASE_DELAY = 10_000;

/**
 * @typedef {Object} ForecastRecord
 * @property {string} entity
 * @property {keyof typeof FORECAST_TYPES} type
 * @property {any[] | null} list - the latest forecast, null until one arrived (or when the entity gives none)
 * @property {boolean} loaded - an answer arrived, or the subscription failed
 * @property {Set<() => void>} listeners
 * @property {boolean} opened
 * @property {(() => void) | null} unsubscribe
 * @property {any} timer - the release timer
 */

export class ForecastService extends BaseService {
    /** @param {{ connection?: () => any }} [deps] - for tests; by default Home Assistant's connection */
    constructor(deps = {}) {
        super();
        /** @type {Map<string, ForecastRecord>} */
        this._records = new Map();
        this._hass = null;
        this._connection = deps.connection ?? (() => this._hass?.connection ?? null);
    }

    /** @param {any} hass @override */
    updateHass(hass) {
        const first = !this._hass && !!hass;
        this._hass = hass;
        if (first) for (const rec of this._records.values()) this._open(rec);
    }

    /**
     * Follow one kind of forecast of an entity.
     * @param {string} entityId
     * @param {string} type - hourly, twice_daily or daily
     * @param {() => void} callback - called when a forecast arrives
     * @returns {() => void} unsubscribe
     */
    subscribe(entityId, type, callback) {
        if (typeof entityId !== 'string' || !entityId.startsWith('weather.') || !isForecastType(type)) return () => {};
        const key = `${entityId}|${type}`;
        let rec = this._records.get(key);
        if (!rec) {
            rec = { entity: entityId, type, list: null, loaded: false, listeners: new Set(), opened: false, unsubscribe: null, timer: null };
            this._records.set(key, rec);
        }
        if (rec.timer) { clearTimeout(rec.timer); rec.timer = null; }
        // (a listener of its own per subscription: one that is made again before the old one is left stays)
        const listener = () => callback();
        rec.listeners.add(listener);
        this._open(rec);
        const record = rec;
        return () => {
            record.listeners.delete(listener);
            if (!record.listeners.size && !record.timer) record.timer = setTimeout(() => this._release(key), RELEASE_DELAY);
        };
    }

    /**
     * Follow every kind of forecast an entity offers (what `at()` with `auto` reads).
     * @param {string} entityId
     * @param {() => void} callback
     * @param {string} [type] - one kind, or auto for all the entity has
     * @param {any} [entity] - the entity's state object (default: from hass)
     * @returns {() => void} unsubscribe
     */
    follow(entityId, callback, type = 'auto', entity = undefined) {
        const kinds = type === 'auto' ? forecastTypes(entity ?? this._hass?.states?.[entityId]) : isForecastType(type) ? [type] : [];
        const offs = kinds.map((kind) => this.subscribe(entityId, kind, callback));
        return () => offs.forEach((off) => off());
    }

    /**
     * The latest forecast of one kind, or null.
     * @param {string} entityId
     * @param {string} type
     * @returns {any[] | null}
     */
    get(entityId, type) {
        return this._records.get(`${entityId}|${type}`)?.list ?? null;
    }

    /**
     * True once every kind asked for has answered (with a forecast or with none).
     * @param {string} entityId
     * @param {string} [type]
     * @returns {boolean}
     */
    isLoaded(entityId, type = 'auto') {
        const kinds = type === 'auto' ? forecastTypes(this._hass?.states?.[entityId]) : [type];
        return kinds.every((kind) => this._records.get(`${entityId}|${kind}`)?.loaded === true);
    }

    /**
     * The forecast entry that covers a time, from the kinds subscribed to.
     * @param {string} entityId
     * @param {number} time - ms
     * @param {string} [type] - auto (the finest kind that reaches that time), or one kind
     * @param {number} [now] - ms (the past has no forecast)
     * @returns {{ entry: any, type: string } | null}
     */
    at(entityId, time, type = 'auto', now = Date.now()) {
        /** @type {Record<string, any[] | null>} */
        const lists = {};
        for (const kind of Object.keys(FORECAST_TYPES)) lists[kind] = this.get(entityId, kind);
        return forecastAt(lists, time, type, now);
    }

    /**
     * A weather entity as its forecast has it at a time (forecastState()). The same
     * state object while the entity and the entry are the same.
     * @param {any} entity - the entity's state object now
     * @param {number} time - ms
     * @param {string} [type]
     * @returns {{ entry: any, state: any }}
     */
    stateAt(entity, time, type = 'auto') {
        const entry = this.at(entity?.entity_id, time, type)?.entry ?? null;
        return { entry, state: forecastState(entity, entry) };
    }

    /** @param {ForecastRecord} rec @private */
    _open(rec) {
        if (rec.opened) return;
        const connection = this._connection();
        if (!connection?.subscribeMessage) return; // tried again from updateHass
        rec.opened = true;
        Promise.resolve(connection.subscribeMessage(
            (/** @type {any} */ message) => {
                rec.list = Array.isArray(message?.forecast) ? message.forecast : null;
                rec.loaded = true;
                this._notify(rec);
            },
            { type: 'weather/subscribe_forecast', forecast_type: rec.type, entity_id: rec.entity },
        )).then((/** @type {() => void} */ unsubscribe) => {
            rec.unsubscribe = unsubscribe;
            // released while the subscription was being set up
            if (!this._records.has(`${rec.entity}|${rec.type}`)) unsubscribe?.();
        }).catch((/** @type {any} */ err) => {
            // an entity that does not exist, or has no forecast of this kind
            lcardsLog.debug(`[ForecastService] no ${rec.type} forecast for ${rec.entity}: ${err?.message ?? err}`);
            rec.loaded = true;
            this._notify(rec);
        });
    }

    /** @param {ForecastRecord} rec @private */
    _notify(rec) {
        for (const listener of [...rec.listeners]) {
            try { listener(); }
            catch (err) { lcardsLog.warn('[ForecastService] a subscriber threw', err); }
        }
    }

    /** @param {string} key @private */
    _release(key) {
        const rec = this._records.get(key);
        if (!rec || rec.listeners.size) { if (rec) rec.timer = null; return; }
        this._records.delete(key);
        try { rec.unsubscribe?.(); } catch { /* the connection is gone */ }
    }
}
