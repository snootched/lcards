/**
 * @fileoverview The places as the core holds them: a small stand-in that loads the real
 * service (PlacesService.js, a chunk of its own) the first time something asks for it. Most
 * dashboards show no place, so its code stays out of the main chunk.
 *
 * @module core/places/PlacesLoader
 */
import { BaseService } from '../BaseService.js';
import { lcardsLog } from '../../utils/lcards-logging.js';

export class PlacesLoader extends BaseService {
    constructor() {
        super();
        /** @type {any} the loaded PlacesService, null until `load()` has answered */
        this.service = null;
        /** @type {Promise<any> | null} */
        this._loading = null;
        /** @type {any} */
        this._hass = null;
    }

    /** @param {any} hass @override */
    updateHass(hass) {
        this._hass = hass;
        this.service?.updateHass(hass);
    }

    /** @returns {Promise<any>} the service, loaded once (null when its chunk did not load) */
    load() {
        this._loading ??= import('./PlacesService.js').then((m) => {
            this.service = new m.PlacesService();
            this.service.updateHass(this._hass);
            return this.service;
        }).catch((err) => {
            lcardsLog.warn('[PlacesLoader] the places service did not load', err);
            this._loading = null;
            return null;
        });
        return this._loading;
    }
}
