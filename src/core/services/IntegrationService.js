/**
 * @fileoverview IntegrationService — Backend integration probe
 *
 * Probes the LCARdS HA integration at boot to determine whether the
 * Python backend is installed and active. All other services that want
 * to use backend APIs check `window.lcards.core.integrationService.available`
 * before making WS calls.
 *
 * Degraded mode (integration not installed):
 *   - this.available === false
 *   - Services operate in no-op / limited mode until the integration responds
 *
 * @module core/services/IntegrationService
 */

import { lcardsLog } from '../../utils/lcards-logging.js';
import { BaseService } from '../BaseService.js';
import { isNewerVersion, showUpdateNotice } from '../../utils/update-notice.js';

export class IntegrationService extends BaseService {

    constructor() {
        super();

        /** @type {boolean} True if the LCARdS HA integration responded to lcards/info */
        this.available = false;

        /** @type {string|null} Version reported by the integration, or null */
        this.version = null;

        /**
         * Number of keys currently in backend storage, or null if unavailable.
         * Populated after the first successful lcards/info probe.
         * @type {number|null}
         */
        this.storageKeyCount = null;

        /**
         * Snapshot of configured options from the integration's config entry, or null.
         * Keys: show_panel, sidebar_title, sidebar_icon, log_level, enable_previews
         * @type {Object|null}
         */
        this.options = null;

        /**
         * Set of capability strings advertised by the backend in the lcards/info
         * response.  Check before using features that require a minimum backend
         * version.
         *
         * Known capabilities:
         *   - ``scoped_storage`` — per-user / per-device namespaced WS commands
         *   - ``storage_get_many``: lcards/storage/get_many reads several global keys at once
         *   - ``storage_events``: the storage_changed event says which global keys changed (onStorageChanged)
         *   - ``kiosk_palette``: lcards/palette/get and the palette_changed event (KioskSatelliteBridge)
         *
         * @type {Set<string>}
         */
        this.capabilities = new Set();

        /** @private - who wants to hear of a changed global key: key → callbacks @type {Map<string, Set<() => void>>} */
        this._storageListeners = new Map();

        /** @private — cached HASS reference updated on every updateHass() call */
        this._hass = null;

        /** @private — the probe chain has been started (only ever once per page) */
        this._probed = false;

        /** @private — the probe chain finished (success, or all retries failed) */
        this._probeComplete = false;

        /** @private — retry bookkeeping for transient probe failures */
        this._probeAttempt = 0;
        this._retryTimer = null;

        /**
         * @private
         * Promise that resolves once the lcards/info probe has completed
         * (regardless of whether the backend is available).  Consumers that
         * need to wait before making API calls should use ``onReady()``
         * rather than polling ``_probed`` directly.
         */
        this._readyPromise = new Promise((resolve) => {
            this._readyResolve = resolve;
        });

        /** @private — unsubscribe fn for the lcards_event HA event listener */
        this._eventUnsubscribe = null;

        /** @private — an lcards/subscribe request is in flight */
        this._eventSubscribing = false;

        /** @private — the connection whose reconnects we follow (#426) */
        this._watchedConnection = null;

        /** @private — backoff state for getting the backend back after a reconnect */
        this._reconnectAttempt = 0;
        this._reconnectTimer = null;
        this._reconnectSince = 0;
    }

    /**
     * True once the initial lcards/info probe has completed.
     * The probe outcome (available vs. unavailable) does not affect this flag.
     * @type {boolean}
     */
    get isReady() {
        return this._probeComplete;
    }

    /**
     * Returns a Promise that resolves once the lcards/info probe completes.
     *
     * Resolves immediately if the probe has already finished.  Other services
     * should ``await integration.onReady()`` rather than polling ``_probed``
     * directly, or checking ``available`` before it has been set.
     *
     * @returns {Promise<void>}
     */
    onReady() {
        return this._readyPromise;
    }

    /** Backoff before each retry of a failed lcards/info probe (ms). */
    static PROBE_RETRY_DELAYS_MS = [1000, 3000, 8000];

    /**
     * Backoff while getting the backend back after the connection reconnects
     * or the push channel fails (ms); the last delay repeats until it answers.
     */
    static RECONNECT_DELAYS_MS = [1000, 2000, 5000, 10000, 30000];

    /** Stop asking after this long (no integration installed); the next reconnect asks again. */
    static RECONNECT_GIVE_UP_MS = 10 * 60 * 1000;

    /**
     * Called by _updateHass on every HASS update.
     * Starts the lcards/info probe once — on the first update where
     * hass.connection exists. Later updates only refresh the cached hass (used
     * by retries).
     *
     * @param {Object} hass - Home Assistant instance
     */
    updateHass(hass) {
        this._hass = hass;
        if (this._probed || !hass?.connection) return;
        this._probed = true;
        // Fire-and-forget — errors are handled inside the probe chain
        this.initialize(hass);
    }

    /**
     * Probe the backend integration (lcards/info), retrying transient failures.
     *
     * On success sets `available`, `version`, `options`, `capabilities` and
     * starts the lcards_event listener. A failed attempt is logged with its
     * reason and retried after PROBE_RETRY_DELAYS_MS; only when every retry has
     * failed does the service settle into degraded mode. `onReady()` resolves
     * once — on the first success or after the final failure — so consumers
     * never observe a transient "unavailable" state.
     *
     * Safe to call again later to force a fresh probe chain.
     *
     * @param {Object} hass - Home Assistant instance
     * @returns {Promise<void>} resolves when this attempt (not the whole chain) settles
     */
    async initialize(hass) {
        if (hass) this._hass = hass;
        if (!this._hass?.connection) {
            lcardsLog.warn('[IntegrationService] No HASS connection available — skipping probe');
            return;
        }
        clearTimeout(this._retryTimer);
        this._retryTimer = null;
        this._probeAttempt = 0;
        this._watchConnection(this._hass.connection);
        await this._runProbeAttempt();
    }

    /** @private */
    async _runProbeAttempt() {
        const attempt = ++this._probeAttempt;
        const delays = IntegrationService.PROBE_RETRY_DELAYS_MS;
        try {
            const result = await this._hass.connection.sendMessagePromise({
                type: 'lcards/info',
            });

            this._applyInfo(result);

            lcardsLog.info(
                `[IntegrationService] Backend available v${this.version} (${this.storageKeyCount ?? '?'} storage keys, capabilities: [${[...this.capabilities].join(', ')}])${attempt > 1 ? ` after ${attempt} attempts` : ''}`
            );

            // Subscribe to the lcards_event push channel now that we know
            // the backend is live and the WS connection is ready.
            this._startEventListener();
            this._syncFonts(false);
            this._finishProbe();
        } catch (err) {
            const reason = /** @type {any} */ (err)?.code
                ? `${/** @type {any} */ (err).code}: ${/** @type {any} */ (err).message ?? ''}`
                : /** @type {any} */ (err)?.message ?? String(err);
            const delay = delays[attempt - 1];
            if (delay !== undefined) {
                lcardsLog.warn(
                    `[IntegrationService] lcards/info probe failed (attempt ${attempt}/${delays.length + 1}: ${reason}) — retrying in ${delay / 1000}s`
                );
                this._retryTimer = setTimeout(() => {
                    this._retryTimer = null;
                    this._runProbeAttempt();
                }, delay);
                return;
            }
            this.available = false;
            this.version = null;
            this.storageKeyCount = null;
            this.options = null;
            this.capabilities = new Set();
            lcardsLog.warn(
                `[IntegrationService] Backend not reachable after ${attempt} attempts (${reason}) — degraded mode. Is the LCARdS integration set up?`
            );
            this._finishProbe();
            // Home Assistant may still be starting (a kiosk that loaded first): keep asking a while
            this._reconnectAttempt = 0;
            this._reconnectSince = Date.now();
            this._scheduleReconnect();
        }
    }

    /**
     * Take the fields of an lcards/info reply.
     * @param {any} result
     * @private
     */
    _applyInfo(result) {
        this.available = result?.available === true;
        this.version = result?.version ?? null;
        this.storageKeyCount = result?.storage_key_count ?? null;
        this.options = result?.options ?? null;
        this.capabilities = new Set(Array.isArray(result?.capabilities) ? result.capabilities : []);
        // The integration runs another version than this page: LCARdS was updated
        // while the tab stayed open (Home Assistant restarted, the page only
        // reconnected). Its lazy chunks are gone, so ask for a refresh.
        if (this.available && isNewerVersion(this.version)) showUpdateNotice(this.version);
    }

    /**
     * Read the fonts record when the backend has the font manager (capability
     * `fonts`), so the pickers know the user's fonts; `reload` also fetches the user
     * fonts stylesheet again (after a reconnect or a fonts_changed event).
     * @param {boolean} reload
     * @param {number} [revision]
     * @private
     */
    _syncFonts(reload, revision) {
        if (!this.capabilities.has('fonts')) return;
        const assets = window.lcards?.core?.assetManager;
        if (!assets) return;
        if (reload) assets.reloadUserFonts(this._hass, revision);
        else assets.loadUserFontSettings(this._hass);
    }

    /**
     * Follow the connection's reconnects (#426). After a Home Assistant restart the
     * page often reconnects before the LCARdS integration has registered its
     * websocket commands; home-assistant-js-websocket resubscribes once and drops a
     * subscription that fails, so `lcards/subscribe` stayed gone until a reload.
     * We resubscribe ourselves instead: on every `ready`, ask lcards/info and
     * subscribe again, retrying with RECONNECT_DELAYS_MS until the backend answers.
     * The same path picks the backend up when the page loaded while Home Assistant
     * was still starting (the first probe chain ended degraded).
     *
     * The listeners stay for the page's life (hass.connection is one object
     * across reconnects), so they never remove themselves mid-dispatch.
     *
     * @param {any} connection
     * @private
     */
    _watchConnection(connection) {
        if (!connection?.addEventListener || this._watchedConnection === connection) return;
        this._watchedConnection = connection;
        connection.addEventListener('disconnected', () => {
            // the old subscription died with the socket (resubscribe: false)
            this._eventUnsubscribe = null;
            this._eventSubscribing = false;
            clearTimeout(this._reconnectTimer);
            this._reconnectTimer = null;
        });
        connection.addEventListener('ready', () => {
            this._reconnectAttempt = 0;
            this._reconnectSince = Date.now();
            this._reconnectBackend();
        });
    }

    /**
     * Get the backend back after a reconnect: lcards/info, then the push channel.
     * @private
     */
    async _reconnectBackend() {
        const connection = this._hass?.connection;
        if (!connection || connection.connected === false) return;
        clearTimeout(this._reconnectTimer);
        this._reconnectTimer = null;
        try {
            const result = await connection.sendMessagePromise({ type: 'lcards/info' });
            const wasAvailable = this.available;
            this._applyInfo(result);
            if (!this.available) throw new Error('integration reports unavailable');
            lcardsLog.info(`[IntegrationService] Backend ${wasAvailable ? 'reachable again' : 'available'} after reconnect v${this.version}`);
            this._startEventListener();
            // the weather layers this page holds were held in the Home Assistant that has gone
            window.lcards?.core?.weatherLayerService?.restarted?.();
            this._tellStorage(null);
            // consoles subscribe again, now that the integration answers (the library's own one try comes too early)
            window.lcards?.core?.consoleStateService?.restarted?.();
            // fonts may have changed while the connection was down (a restart, another tab)
            this._syncFonts(true);
        } catch (err) {
            lcardsLog.debug('[IntegrationService] Backend not back yet after reconnect:', err);
            this._scheduleReconnect();
        }
    }

    /** @private */
    _scheduleReconnect() {
        const connection = this._hass?.connection;
        if (!connection || connection.connected === false || this._reconnectTimer) return;
        if (!this._reconnectSince) this._reconnectSince = Date.now();
        if (Date.now() - this._reconnectSince > IntegrationService.RECONNECT_GIVE_UP_MS) {
            lcardsLog.warn('[IntegrationService] Backend still not reachable after reconnect; giving up until the next one');
            return;
        }
        const delays = IntegrationService.RECONNECT_DELAYS_MS;
        const delay = delays[Math.min(this._reconnectAttempt++, delays.length - 1)];
        this._reconnectTimer = setTimeout(() => {
            this._reconnectTimer = null;
            this._reconnectBackend();
        }, delay);
    }

    /**
     * Mark the probe chain finished and release onReady() waiters (idempotent).
     * @private
     */
    _finishProbe() {
        this._probeComplete = true;
        this._readyResolve?.(undefined);
    }

    // -----------------------------------------------------------------------
    // Backend Storage Convenience API
    // -----------------------------------------------------------------------

    /**
     * Read a value from the LCARdS backend persistent storage.
     *
     * Returns the stored value (any JSON type), or `undefined` if the key does
     * not exist, the integration is unavailable, or the call fails.
     *
     * @param {string} key - Storage key to read
     * @returns {Promise<any>} Stored value, or undefined on miss / error
     */
    async readStorage(key) {
        if (!this.available || !this._hass?.connection) return undefined;
        try {
            const result = await this._hass.connection.sendMessagePromise({
                type: 'lcards/storage/get',
                key,
            });
            return result?.value;
        } catch (err) {
            lcardsLog.warn(`[IntegrationService] readStorage("${key}") failed:`, err);
            return undefined;
        }
    }

    /**
     * Read several global keys in one call (`lcards/storage/get_many`), or one call
     * per key on an older integration without the `storage_get_many` capability.
     * A key that is missing, or a read that failed, is undefined. A failure logs
     * once at debug: it happens while Home Assistant is still starting.
     *
     * @param {string[]} keys
     * @returns {Promise<Record<string, any>>}
     */
    async readStorageMany(keys) {
        /** @type {Record<string, any>} */
        const out = {};
        if (!keys.length || !this.available || !this._hass?.connection) return out;
        if (this.capabilities.has('storage_get_many')) {
            try {
                const result = await this._hass.connection.sendMessagePromise({ type: 'lcards/storage/get_many', keys });
                for (const key of keys) out[key] = result?.values?.[key] ?? undefined;
                return out;
            } catch (err) {
                lcardsLog.debug('[IntegrationService] readStorageMany failed:', err);
                return out;
            }
        }
        const values = await Promise.all(keys.map((key) => this._hass.connection
            .sendMessagePromise({ type: 'lcards/storage/get', key })
            .then((r) => r?.value, () => undefined)));
        keys.forEach((key, i) => { out[key] = values[i]; });
        return out;
    }

    /**
     * Hear when a global key was changed on any page, and after Home Assistant was away (it may have
     * changed meanwhile). The value is not sent: read it again. Without the `storage_events`
     * capability only the second is heard.
     * @param {string} key @param {() => void} callback
     * @returns {() => void} stop
     */
    onStorageChanged(key, callback) {
        const set = this._storageListeners.get(key) ?? new Set();
        this._storageListeners.set(key, set.add(callback));
        return () => {
            set.delete(callback);
            if (!set.size && this._storageListeners.get(key) === set) this._storageListeners.delete(key);
        };
    }

    /** @param {string[] | null} keys - the keys that changed (null: any may have) @private */
    _tellStorage(keys) {
        for (const key of keys ?? [...this._storageListeners.keys()]) {
            for (const callback of [...(this._storageListeners.get(key) ?? [])]) {
                try {
                    callback();
                } catch (err) {
                    lcardsLog.warn(`[IntegrationService] a listener of storage key '${key}' failed:`, err);
                }
            }
        }
    }

    /**
     * Write one or more key/value pairs to the LCARdS backend persistent storage.
     *
     * Performs a shallow merge — existing keys not present in `updates` are
     * preserved.  Pass `{ myKey: null }` to effectively clear a key (the key
     * will remain in storage with a null value; use deleteStorage() to fully
     * remove it).
     *
     * Admin only (the backend refuses non-admins; see storage-permissions.js).
     *
     * @param {Object} updates - Plain object of key → value pairs to merge
     * @returns {Promise<boolean>} `true` on success, `false` on error / refused / unavailable
     */
    async writeStorage(updates) {
        if (!this.available || !this._hass?.connection) return false;
        try {
            await this._hass.connection.sendMessagePromise({
                type: 'lcards/storage/set',
                data: updates,
            });
            return true;
        } catch (err) {
            if (err?.code === 'unauthorized') {
                lcardsLog.warn(`[IntegrationService] writeStorage() refused: global storage needs a Home Assistant admin`);
            } else {
                lcardsLog.warn(`[IntegrationService] writeStorage() failed:`, err);
            }
            return false;
        }
    }

    /**
     * Delete a single key from the LCARdS backend persistent storage.
     *
     * @param {string} key - Storage key to remove
     * @returns {Promise<boolean>} `true` on success, `false` on error / unavailable
     */
    async deleteStorage(key) {
        if (!this.available || !this._hass?.connection) return false;
        try {
            await this._hass.connection.sendMessagePromise({
                type: 'lcards/storage/delete',
                key,
            });
            return true;
        } catch (err) {
            if (err?.code === 'unauthorized') {
                lcardsLog.warn(`[IntegrationService] deleteStorage("${key}") refused: global storage needs a Home Assistant admin`);
            } else {
                lcardsLog.warn(`[IntegrationService] deleteStorage("${key}") failed:`, err);
            }
            return false;
        }
    }

    /**
     * Wipe the entire LCARdS backend persistent storage.
     *
     * This is irreversible. All stored keys are removed and the store is saved
     * to disk in the empty state. Services should invalidate their in-memory
     * caches after calling this.
     *
     * @returns {Promise<boolean>} `true` on success, `false` on error / unavailable
     */
    async resetStorage() {
        if (!this.available || !this._hass?.connection) return false;
        try {
            await this._hass.connection.sendMessagePromise({
                type: 'lcards/storage/reset',
            });
            return true;
        } catch (err) {
            if (err?.code === 'unauthorized') {
                lcardsLog.warn(`[IntegrationService] resetStorage() refused: global storage needs a Home Assistant admin`);
            } else {
                lcardsLog.warn(`[IntegrationService] resetStorage() failed:`, err);
            }
            return false;
        }
    }

    // -----------------------------------------------------------------------
    // Python → JS push channel
    // -----------------------------------------------------------------------

    /**
     * Re-fetch the lcards/info response and update options, capabilities, and
     * storage key count in place — without repeating the full init flow.
     *
     * Call this after the user saves integration options (e.g. toggling
     * Enable Preview Features) so all UI that reads `this.options` picks up
     * the latest values without a full page reload.
     *
     * Also exposed as `window.lcards.refreshOptions()` for console use.
     *
     * @returns {Promise<void>}
     */
    async refreshOptions() {
        if (!this._hass?.connection) {
            lcardsLog.warn('[IntegrationService] refreshOptions: no connection available');
            return;
        }
        try {
            const result = await this._hass.connection.sendMessagePromise({ type: 'lcards/info' });
            this.options          = result?.options ?? null;
            this.capabilities     = new Set(Array.isArray(result?.capabilities) ? result.capabilities : []);
            this.storageKeyCount  = result?.storage_key_count ?? null;
            lcardsLog.debug('[IntegrationService] Options refreshed →', this.options);
        } catch (err) {
            lcardsLog.warn('[IntegrationService] refreshOptions() failed:', err);
        }
    }

    /**
     * Subscribe to `lcards_event` HA events fired by the Python backend.
     *
     * Called automatically after a successful `initialize()` probe.
     * Safe to call multiple times — subsequent calls are no-ops if already
     * subscribed.
     *
     * Handled actions (also fonts_changed: reload the user fonts stylesheet and record):
     *   reload           — perform a full page reload
     *   set_log_level    — update JS log verbosity via window.lcards.setGlobalLogLevel
     *   set_alert_mode   — apply alert mode locally (used for targeted alerts only)
     *   trigger_effect   — fire a named screen effect via window.lcards.screenEffect.play()
     *
     * All actions support optional targeting via ``target_device_ids`` /
     * ``target_user_ids`` payload fields.  Events whose target lists do not
     * include this device or user are silently ignored.
     *
     * @private
     */
    _startEventListener() {
        if (!this._hass?.connection) return;
        if (this._eventUnsubscribe || this._eventSubscribing) return; // already subscribed
        this._eventSubscribing = true;

        // Use the custom lcards/subscribe WS command instead of the HA-native
        // subscribeEvents API. subscribeEvents for custom bus event types is
        // admin-only in HA; lcards/subscribe is registered by the Python
        // integration without that restriction, so all users (including
        // non-admin) receive push events such as reload and set_log_level.
        // resubscribe: false: _watchConnection() resubscribes after a reconnect,
        // with retries (the library tries once and drops a failure, #426).
        this._hass.connection
            .subscribeMessage(
                (/** @type {any} */ msg) => this._handleLcardsEvent(msg),
                { type: 'lcards/subscribe' },
                { resubscribe: false },
            )
            .then((/** @type {any} */ unsub) => {
                this._eventSubscribing = false;
                this._eventUnsubscribe = unsub;
                this._reconnectAttempt = 0;
                this._reconnectSince = 0;
                lcardsLog.debug('[IntegrationService] Subscribed to lcards_event push channel');
            })
            .catch((/** @type {any} */ err) => {
                this._eventSubscribing = false;
                lcardsLog.warn('[IntegrationService] Failed to subscribe to lcards_event, retrying:', err);
                this._scheduleReconnect();
            });
    }

    /**
     * Handle an incoming lcards_event from the HA backend.
     *
     * Payload is delivered directly by subscribeMessage (not wrapped in an
     * event envelope as it was with the legacy subscribeEvents path).
     *
     * @param {Object} data - Event data dict fired by the Python backend
     * @private
     */
    _handleLcardsEvent(data) {
        // With subscribeMessage the payload is delivered directly (not wrapped
        // in event.data as it was with subscribeEvents).
        const payload = data ?? {};
        lcardsLog.debug('[IntegrationService] Received lcards_event:', payload);

        // Silently drop events that carry a target list which does not include
        // this device or user (broadcast events carry no target list at all).
        if (!this._isEventTargetedAtMe(payload)) {
            lcardsLog.debug('[IntegrationService] Event not targeted at this device/user — ignoring');
            return;
        }

        switch (payload.action) {
            case 'weather_frame':
            case 'weather_areas':
            case 'weather_settings':
            case 'weather_started':
                // a weather layer has a new frame, its settings changed, or the integration was reloaded (WeatherLayerService)
                window.lcards?.core?.weatherLayerService?.handleEvent(payload);
                break;

            case 'storage_changed':
                // a shared setting was saved or deleted on some page (its name only: who uses it reads it again)
                this._tellStorage(payload.all === true ? null : Array.isArray(payload.keys) ? payload.keys : []);
                break;

            case 'fonts_changed':
                // LCARdS Config > Fonts saved, or a file was added or deleted
                lcardsLog.debug('[IntegrationService] Fonts changed, revision', payload.revision);
                this._syncFonts(true, payload.revision);
                break;

            case 'reload':
                lcardsLog.info('[IntegrationService] Reload requested by backend — reloading page');
                window.location.reload();
                break;

            case 'set_log_level': {
                const level = payload.level;
                if (level && typeof window.lcards?.setGlobalLogLevel === 'function') {
                    lcardsLog.info(`[IntegrationService] Log level set by backend → ${level}`);
                    window.lcards.setGlobalLogLevel(level);
                }
                break;
            }

            case 'set_alert_mode':
                // Used for targeted (local-only) alert mode changes.
                // skipHelperSync: true prevents setAlertMode() from writing back
                // to input_select.lcards_alert_mode — that write-back would fire
                // the HelperManager subscription on ALL tabs, defeating targeting.
                // Sound is played directly by setAlertMode() when skipHelperSync
                // is set (falls through to the soundManager.playAlertSound path).
                if (payload.mode && typeof window.lcards?.setAlertMode === 'function') {
                    lcardsLog.info(`[IntegrationService] Alert mode targeted event → ${payload.mode}`);
                    window.lcards.setAlertMode(payload.mode, { skipHelperSync: true });
                }
                break;

            case 'clear_effect': {
                // Clear screen effects on this device.
                // payload.slot (optional) — clears only that slot, or all if omitted.
                const api = window.lcards?.screenEffect;
                if (api) {
                    if (payload.slot) {
                        lcardsLog.info(`[IntegrationService] Clearing screen effect slot '${payload.slot}' (backend request)`);
                        api.clearSlot(payload.slot);
                    } else {
                        lcardsLog.info('[IntegrationService] Clearing all screen effects (backend request)');
                        api.clear();
                    }
                } else {
                    lcardsLog.warn('[IntegrationService] clear_effect: screenEffect API unavailable');
                }
                break;
            }

            case 'play_sound': {
                // Plays a sound effect on this device — either the sound currently
                // configured for a UI event (payload.event_type, respects the
                // device/user override and active scheme) or one exact asset
                // (payload.asset_key, bypasses scheme/overrides). asset_key wins
                // if both are present.
                const sm = window.lcards?.core?.soundManager;
                if (!sm) {
                    lcardsLog.warn('[IntegrationService] play_sound: soundManager unavailable');
                    break;
                }
                if (payload.asset_key) {
                    lcardsLog.info(`[IntegrationService] play_sound (asset) → ${payload.asset_key}`);
                    sm.playAsset(payload.asset_key);
                } else if (payload.event_type) {
                    lcardsLog.info(`[IntegrationService] play_sound (event) → ${payload.event_type}`);
                    sm.play(payload.event_type);
                } else {
                    lcardsLog.warn('[IntegrationService] play_sound: requires event_type or asset_key');
                }
                break;
            }

            case 'trigger_effect': {
                // Fire screen effects on this device.
                //   payload.layers: { backdrop|color|canvas: { preset, ...params } | null }
                //   A slot left out is not touched; null clears that slot.
                //   payload.duration: ms before the slots this call set clear
                //   (each slot keeps its own timer, so a later call is never
                //   cut short by an earlier one).
                const sem = window.lcards?.core?.screenEffectManager;

                if (sem && payload.layers && typeof payload.layers === 'object') {
                    lcardsLog.info('[IntegrationService] Screen effect (layers) triggered by backend');
                    for (const [slot, layerCfg] of Object.entries(payload.layers)) {
                        if (!['backdrop', 'color', 'canvas'].includes(slot)) {
                            lcardsLog.warn(`[IntegrationService] trigger_effect: unknown slot '${slot}'`);
                        } else if (layerCfg === null) {
                            sem.clearSlot(slot);
                        } else if (layerCfg?.preset) {
                            const { preset, ...params } = layerCfg;
                            if (payload.duration) sem.applySlotFor(slot, preset, params, payload.duration);
                            else sem.applySlot(slot, preset, params);
                        }
                    }
                } else {
                    lcardsLog.warn('[IntegrationService] trigger_effect: missing layers or screenEffectManager unavailable');
                }
                break;
            }

            case 'show_portal_card': {
                const pom = window.lcards?.core?.portalOverlayManager;
                if (pom && payload.content) {
                    lcardsLog.info('[IntegrationService] show_portal_card received — showing portal card');
                    pom.show('ha-service', {
                        content:  payload.content,
                        layers:   payload.layers   ?? null,
                        position: payload.position ?? 'center',
                        width:    payload.width    ?? 'auto',
                        height:   payload.height   ?? 'auto',
                        duration: payload.duration ?? null,
                        dismiss:  payload.dismiss  ?? true,
                    });
                } else {
                    lcardsLog.warn('[IntegrationService] show_portal_card: content required or portalOverlayManager unavailable');
                }
                break;
            }

            case 'fly_to': {
                const flown = window.lcards?.cards?.astrometrics?.flyTo(payload.card_id, payload.point ? { point: payload.point } : { view: payload.view }, { duration: payload.duration, warp: payload.warp }) ?? 0;
                lcardsLog.info(`[IntegrationService] fly_to '${payload.card_id}': ${flown} card(s) here`);
                break;
            }
            case 'split_chart': {
                const split = window.lcards?.cards?.chart?.split(payload.card_id, payload.split ?? 'toggle') ?? 0;
                lcardsLog.info(`[IntegrationService] split_chart '${payload.card_id}': ${split} chart(s) here`);
                break;
            }
            case 'set_clock': {
                const set = window.lcards?.cards?.astrometrics?.setClock(payload.card_id, { date: payload.date, rate: payload.rate, offset: payload.offset }) ?? 0;
                lcardsLog.info(`[IntegrationService] set_clock '${payload.card_id}': ${set} card(s) here`);
                break;
            }

            case 'clear_portal_card': {
                const pom = window.lcards?.core?.portalOverlayManager;
                pom?.hide('ha-service');
                lcardsLog.info('[IntegrationService] clear_portal_card received — hiding portal card');
                break;
            }

            case 'borg_assimilate': {
                const bam = window.lcards?.core?.borgAssimilationManager;
                if (bam) {
                    lcardsLog.info('[IntegrationService] borg_assimilate event — initiating assimilation');
                    const opts = {};
                    if (payload.intro_duration    != null) opts.duration         = payload.intro_duration;
                    if (payload.transition_style  != null) opts.transitionStyle  = payload.transition_style;
                    if (payload.intro_layers      != null) opts.intro            = payload.intro_layers;
                    if (payload.persistent_layers != null) opts.persistentLayers = payload.persistent_layers;
                    if (payload.fontSwap          != null) opts.fontSwap         = payload.fontSwap;
                    if (payload.paletteHue        != null) opts.paletteHue       = payload.paletteHue;
                    if (payload.sound             != null) opts.sound            = payload.sound;
                    bam.assimilate(opts);
                } else {
                    lcardsLog.warn('[IntegrationService] borg_assimilate: BorgAssimilationManager unavailable');
                }
                break;
            }

            case 'borg_deassimilate': {
                const bam = window.lcards?.core?.borgAssimilationManager;
                if (bam) {
                    lcardsLog.info('[IntegrationService] borg_deassimilate event — reverting assimilation');
                    const opts = {};
                    if (payload.with_outro              != null) opts.withOutro             = payload.with_outro;
                    if (payload.outro_layers            != null) opts.outroLayers           = payload.outro_layers;
                    if (payload.revert_transition_style != null) opts.revertTransitionStyle = payload.revert_transition_style;
                    if (payload.sound                   != null) opts.sound                 = payload.sound;
                    bam.deassimilate(opts);
                } else {
                    lcardsLog.warn('[IntegrationService] borg_deassimilate: BorgAssimilationManager unavailable');
                }
                break;
            }

            case 'reload_connection_config': {
                // Skip self-echo: the saving device already applied its own
                // optimistic patch + loadConfig() in ConnectionOverlayService.saveConfig().
                // Without this check, isGlobal/own-user saves (which carry no
                // target_device_ids/target_user_ids to naturally exclude this device)
                // would re-trigger loadConfig() here and, if local edits are still
                // in flight, show a false "updated from another device" banner.
                const myDeviceId = window.lcards?.core?.deviceIdentityManager?.getDeviceId();
                if (payload.origin_device_id && payload.origin_device_id === myDeviceId) {
                    lcardsLog.debug('[IntegrationService] reload_connection_config: self-originated — skipping');
                    break;
                }
                const cos = window.lcards?.core?.connectionOverlayService;
                if (cos) {
                    cos.loadConfig()
                        .then(() => {
                            // Notify any open config panel so it can refresh its badge state.
                            document.dispatchEvent(new CustomEvent('lcards-connection-config-changed', { bubbles: false }));
                        })
                        .catch((err) => {
                            lcardsLog.warn('[IntegrationService] reload_connection_config: loadConfig failed:', err);
                        });
                    lcardsLog.info('[IntegrationService] Connection overlay config reloaded via broadcast');
                }
                break;
            }

            case 'palette_changed':
                // For native Kiosk Satellite apps (KioskSatelliteBridge writes it); dashboards ignore it.
                break;

            default:
                lcardsLog.debug('[IntegrationService] Unknown lcards_event action:', payload.action);
        }
    }

    /**
     * Determine whether this browser session is a target of the given event.
     *
     * Returns ``true`` (accept the event) when:
     *   - Neither ``target_device_ids`` nor ``target_user_ids`` is present
     *     in the payload (broadcast — no filtering applied).
     *   - ``target_device_ids`` is present and contains this device's UUID.
     *   - ``target_user_ids`` is present and contains the current HA user ID.
     *
     * Union semantics: the event is accepted if this session matches EITHER
     * target list when both are present.
     *
     * @param {Object} payload - The lcards_event data dict
     * @returns {boolean}
     * @private
     */
    _isEventTargetedAtMe(payload) {
        const deviceIds = payload.target_device_ids;
        const userIds   = payload.target_user_ids;

        // No targeting fields present → broadcast, always accept
        const hasDeviceTarget = Array.isArray(deviceIds) && deviceIds.length > 0;
        const hasUserTarget   = Array.isArray(userIds)   && userIds.length   > 0;
        if (!hasDeviceTarget && !hasUserTarget) return true;

        // Check device match
        if (hasDeviceTarget) {
            const myDeviceId = window.lcards?.core?.deviceIdentityManager?.getDeviceId();
            if (myDeviceId && deviceIds.includes(myDeviceId)) return true;
        }

        // Check user match — try the service's own _hass first, then the
        // core's shared reference as a fallback (both should be identical but
        // the fallback handles edge-cases where updateHass() hasn't fired yet).
        if (hasUserTarget) {
            const myUserId = this._hass?.user?.id
                          || window.lcards?.core?._currentHass?.user?.id;
            if (myUserId && userIds.includes(myUserId)) return true;
        }

        return false;
    }}
