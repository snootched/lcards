/**
 * @fileoverview The forecast service as the core holds it: a small stand-in that loads
 * the real one (ForecastService.js, a chunk of its own) the first time a card asks for
 * a forecast. Few dashboards show one, so its code stays out of the main chunk.
 *
 * Until the chunk is there, reads say "nothing yet" and subscriptions wait; a
 * subscriber is called as soon as its forecast arrives, as with the service itself.
 *
 * @module core/services/ForecastLoader
 */
import { BaseService } from '../BaseService.js';
import { lcardsLog } from '../../utils/lcards-logging.js';

export class ForecastLoader extends BaseService {
    constructor() {
        super();
        /** @type {any} the loaded ForecastService */
        this._service = null;
        /** @type {Promise<any> | null} */
        this._loading = null;
        this._hass = null;
    }

    /** @param {any} hass @override */
    updateHass(hass) {
        this._hass = hass;
        this._service?.updateHass(hass);
    }

    /** @returns {Promise<any>} the service, loaded once @private */
    _load() {
        this._loading ??= import('./ForecastService.js').then((m) => {
            this._service = new m.ForecastService();
            this._service.updateHass(this._hass);
            return this._service;
        }).catch((err) => {
            lcardsLog.warn('[ForecastLoader] the forecast service did not load', err);
            this._loading = null;
            return null;
        });
        return this._loading;
    }

    /**
     * A call that returns an unsubscribe function, made now or once the service is there.
     * @param {(service: any) => (() => void)} subscribe
     * @returns {() => void}
     * @private
     */
    _later(subscribe) {
        if (this._service) return subscribe(this._service);
        /** @type {(() => void) | null} */
        let off = null;
        let left = false;
        this._load().then((service) => { if (service && !left) off = subscribe(service); });
        return () => { left = true; off?.(); };
    }

    /** @param {string} entityId @param {string} type @param {() => void} callback @returns {() => void} */
    subscribe(entityId, type, callback) {
        return this._later((service) => service.subscribe(entityId, type, callback));
    }

    /**
     * Follow the kinds of forecast an entity offers (`auto`), or one kind.
     * @param {string} entityId
     * @param {() => void} callback
     * @param {string} [type]
     * @param {any} [entity] - the entity's state object, for the kinds it offers
     * @returns {() => void}
     */
    follow(entityId, callback, type = 'auto', entity = undefined) {
        return this._later((service) => service.follow(entityId, callback, type, entity));
    }

    /** @param {string} entityId @param {string} type @returns {any[] | null} */
    get(entityId, type) {
        return this._service?.get(entityId, type) ?? null;
    }

    /** @param {string} entityId @param {string} [type] @returns {boolean} */
    isLoaded(entityId, type = 'auto') {
        return this._service?.isLoaded(entityId, type) ?? false;
    }

    /**
     * A weather entity as its forecast has it at a time (forecastState()): unavailable,
     * with no readings, when no forecast reaches that time or none has arrived yet.
     * @param {any} entity - the entity's state object now
     * @param {number} time - ms
     * @param {string} [type]
     * @returns {{ entry: any, state: any }}
     */
    stateAt(entity, time, type = 'auto') {
        if (this._service) return this._service.stateAt(entity, time, type);
        return { entry: null, state: { ...entity, state: 'unavailable', attributes: {} } };
    }
}
