/**
 * @fileoverview ConsoleStateService: console values in memory, saved through the
 * integration, with subscribers told when one changes.
 *
 * A console is a named set of key and value pairs that controls write and displays
 * follow (doc/development/weather-contract.md, "Console State"). A card only names
 * its console (`console: weather`); the scope (per device, per user, shared) and
 * the defaults come from the console's declaration, which arrives with the first
 * message of `lcards/console/subscribe`.
 *
 * - `get()` is synchronous, from memory: the value, else the declared default.
 * - `set()` updates memory and tells subscribers at once, then saves after
 *   SAVE_DELAY of quiet, so a slider drag is live without a write per step.
 * - A key declared `saved: false` is never sent.
 * - A local write (`{ local: true }`, a tapped alert area) belongs to this page: it is
 *   never sent, nothing from elsewhere replaces it, and its text may be of any length.
 * - A change from elsewhere (another tab, another device, an automation) updates
 *   memory. A change carrying this page's own origin is ignored, and so is one
 *   for a key this page has written and not yet saved: a drag never jumps back.
 * - Without the integration's `console_state` capability the service works in
 *   memory only, for the life of the page.
 * - After a Home Assistant restart the service subscribes again itself (`restarted()`,
 *   called by IntegrationService once the integration answers): the websocket library
 *   would try once, at a moment the integration is often not loaded yet, and drop the
 *   subscription when that try is refused (#426).
 * - A save that fails is sent again (RETRY_DELAYS), and a page that goes away saves what
 *   it had waiting (`flush()`).
 *
 * @module core/services/ConsoleStateService
 */
import { BaseService } from '../BaseService.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { playStep } from '../bindings/console-action.js';

/** Quiet time before a write is saved, ms */
export const SAVE_DELAY = 500;
/** Waits before a failed save, or a failed subscription after a restart, is tried again, ms */
export const RETRY_DELAYS = [1000, 2000, 5000, 10000, 30000];
/** The least time between two steps of a play, ms: the page draws in it */
const PLAY_PAUSE = 50;
/** The most a play that fell behind makes up in one step, ms */
const PLAY_LATE_MOST = 2000;
/** Refusals that another try would not change */
const FINAL_CODES = new Set(['invalid_format', 'unauthorized', 'not_allowed', 'invalid', 'too_many']);
const CONSOLE_ID = /^[a-z0-9_-]{1,32}$/;
const KEY = /^[a-z0-9_.-]{1,64}$/;

/** @param {any} id @returns {boolean} */
export const isConsoleId = (id) => typeof id === 'string' && CONSOLE_ID.test(id);
/** @param {any} key @returns {boolean} */
export const isConsoleKey = (key) => typeof key === 'string' && KEY.test(key);

/**
 * @typedef {Object} ConsoleRecord
 * @property {Record<string, { type: string, default: any, saved: boolean }>} keys - the declared keys
 * @property {string} scope
 * @property {boolean} declared
 * @property {Map<string, any>} values - what this page holds: stored values and its own writes
 * @property {Record<string, any>} pending - written here, not yet saved
 * @property {any} timer
 * @property {Set<{ keys: Set<string> | null, callback: (changed: string[]) => void, same?: boolean }>} listeners
 * @property {Set<string>} local - keys this page keeps to itself (once local, a key stays so for the life of the page)
 * @property {boolean} opened - a subscription was asked for
 * @property {boolean} loaded - its first message arrived (or there is no integration)
 * @property {(() => void) | null} unsubscribe
 * @property {number} run - counts its subscriptions: an answer to an older one is ignored
 * @property {number} tries - failed saves in a row
 * @property {any} again - the timer of a subscription that is tried again
 */

export class ConsoleStateService extends BaseService {
    /**
     * @param {{ integration?: () => any, deviceId?: () => string | null, connection?: () => any }} [deps] - for tests;
     *   by default the core's integration service, device identity and Home Assistant connection
     */
    constructor(deps = {}) {
        super();
        /** @type {Map<string, ConsoleRecord>} */
        this._consoles = new Map();
        this._hass = null;
        /** this page's id: two tabs on one device differ, so they do follow each other */
        this.origin = `p${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
        this._seq = 0;
        this._integration = deps.integration ?? (() => window.lcards?.core?.integrationService);
        this._deviceId = deps.deviceId ?? (() => window.lcards?.core?.deviceIdentityManager?.getDeviceId?.() ?? null);
        this._connection = deps.connection ?? (() => this._hass?.connection ?? null);
        /** @type {Map<string, any>} keys being played, by `<console>|<key>`: their timers */
        this._players = new Map();
        /** this service's own writes while it plays a key (any other write to that key stops it) */
        this._playing = false;
        // a page that goes away (closed, or a tablet's screen switched off) saves what it had waiting
        const page = /** @type {any} */ (globalThis.window);
        page?.addEventListener?.('pagehide', () => this.flush());
        page?.document?.addEventListener?.('visibilitychange', () => { if (page.document.visibilityState === 'hidden') this.flush(); });
    }

    /** @param {any} hass @override */
    updateHass(hass) {
        const first = !this._hass && !!hass;
        this._hass = hass;
        // consoles asked for before Home Assistant was there
        if (first) for (const console of this._consoles.keys()) this._open(console);
    }

    /**
     * @param {string} console
     * @returns {ConsoleRecord}
     * @private
     */
    _record(console) {
        let rec = this._consoles.get(console);
        if (!rec) {
            rec = { keys: {}, scope: 'device', declared: false, values: new Map(), pending: {}, local: new Set(), timer: null, listeners: new Set(), opened: false, loaded: false, unsubscribe: null, run: 0, tries: 0, again: null };
            this._consoles.set(console, rec);
        }
        return rec;
    }

    /**
     * Whether a key has the value it returns to: its declared default, or none where nothing is declared.
     * @param {string} console @param {string} key @returns {boolean}
     */
    atDefault(console, key) {
        const own = this._consoles.get(console)?.keys[key]?.default, value = this.get(console, key);
        return value === undefined || value === null || value === own;
    }

    /**
     * The value now: this page's value, else the declared default, else undefined.
     * @param {string} console
     * @param {string} key
     * @returns {number | string | boolean | undefined}
     */
    get(console, key) {
        const rec = this._consoles.get(console);
        if (!rec) return undefined;
        if (rec.values.has(key)) return rec.values.get(key);
        const declared = rec.keys[key]?.default;
        return declared === null || declared === undefined ? undefined : declared;
    }

    /**
     * `device`, `user` or `shared`, from the declaration (device when nobody declared it).
     * @param {string} console
     * @returns {string}
     */
    scopeOf(console) {
        return this._consoles.get(console)?.scope ?? 'device';
    }

    /**
     * True once the console's first message has arrived (or there is no integration to ask).
     * @param {string} console
     * @returns {boolean}
     */
    isLoaded(console) {
        return !!this._consoles.get(console)?.loaded;
    }

    /**
     * Write values: memory and subscribers at once, the integration after a short quiet.
     * A null (or undefined) value removes the key, which returns it to its default.
     * @param {string} console
     * @param {Record<string, number | string | boolean | null | undefined>} values
     * @param {{ local?: boolean }} [options] - local: the keys belong to this page. They are never sent
     *   to the integration, and later writes to them (from any control) stay here too
     * @returns {boolean} false when the console id or a key is not valid (nothing is written)
     */
    set(console, values, options = {}) {
        if (!isConsoleId(console) || !values || typeof values !== 'object') return false;
        const entries = Object.entries(values);
        if (!entries.length || !entries.every(([k]) => isConsoleKey(k))) return false;
        const rec = this._record(console);
        this._open(console);
        const changed = [], same = [];
        for (const [key, raw] of entries) {
            // a touch: anything else that writes a key being played stops the play
            if (!this._playing && this._players.has(`${console}|${key}`)) this.stop(console, key);
            const value = raw === undefined ? null : raw;
            const before = this.get(console, key);
            if (value === null) rec.values.delete(key);
            else rec.values.set(key, value);
            if (options.local) { rec.local.add(key); delete rec.pending[key]; }
            // (a key's `.playing` flag is this page's own: never saved)
            if (rec.keys[key]?.saved !== false && !rec.local.has(key) && !(this._playing && key.endsWith('.playing'))) rec.pending[key] = value;
            if (this.get(console, key) !== before) changed.push(key);
            else if (value !== null && !options.local && !this._playing) same.push(key);
        }
        if (changed.length) this._notify(rec, changed);
        if (same.length) this._notify(rec, same, true);
        if (Object.keys(rec.pending).length) {
            clearTimeout(rec.timer);
            rec.timer = setTimeout(() => this._save(console), SAVE_DELAY);
        }
        return true;
    }

    /**
     * Play a number key: step it on a timer until the end of its range, a stop, or a write to
     * the key from anything else (a touch on its slider). While it plays, the key
     * `<key>.playing` is true (a button's look can follow it); it is never saved.
     * `<key>.rate` (the key's units a second) and `<key>.loop` (start over at the end), when
     * they have values, set its speed and what it does at the end; both are read at each step.
     * @param {string} console
     * @param {string} key
     * @param {{ step: number, interval: number, min?: number, max?: number, start?: number }} options
     * @param {boolean | 'toggle'} [mode] - true starts, false stops, toggle switches
     * @returns {boolean} whether the key plays now
     */
    play(console, key, options, mode = 'toggle') {
        if (!isConsoleId(console) || !isConsoleKey(key) || !isConsoleKey(`${key}.playing`)) return false;
        const id = `${console}|${key}`;
        const on = mode === 'toggle' ? !this._players.has(id) : mode === true;
        this.stop(console, key);
        if (!on) return false;
        const own = (/** @type {Record<string, any>} */ values) => { this._playing = true; try { this.set(console, values); } finally { this._playing = false; } };
        // already at the end of the range: play starts over from the other end
        const first = playStep(this.get(console, key), options);
        if (first.done && this.get(console, key) === first.value) {
            own({ [key]: options.step > 0 ? options.min ?? options.start ?? 0 : options.max ?? options.start ?? 0 });
        }
        own({ [`${key}.playing`]: true });
        // Two keys beside the played one change how it runs, while it runs (a button or a slider writes them):
        // `<key>.rate`, the key's units a second (the time between steps is the step over the rate), and
        // `<key>.loop`, true to start over at the end of the range in place of stopping there.
        const wait = () => {
            const rate = Number(this.get(console, `${key}.rate`));
            return Number.isFinite(rate) && rate > 0 ? Math.max(1, (1000 * Math.abs(options.step)) / rate) : options.interval;
        };
        // The steps follow the clock: a page that takes longer to show a step than the step lasts skips
        // the ones it missed, so a rate is the rate it says. A page that slept does not catch up.
        let due = Date.now() + wait();
        const next = () => {
            this._players.set(id, setTimeout(() => {
                const each = wait(), late = Math.min(Math.max(0, Date.now() - due), PLAY_LATE_MOST);
                const steps = 1 + Math.floor(late / each);
                due = Math.max(due + steps * each, Date.now() - PLAY_LATE_MOST);
                const step = playStep(this.get(console, key), { ...options, step: options.step * steps });
                own({ [key]: step.value });
                if (step.done) {
                    const other = options.step > 0 ? options.min : options.max;
                    if (this.get(console, `${key}.loop`) !== true || other === undefined) { this.stop(console, key); return; }
                    // (the end shows for one step, then the play starts over from the other end)
                    this._players.set(id, setTimeout(() => { own({ [key]: other }); due = Date.now() + wait(); next(); }, each));
                    return;
                }
                next();
            }, Math.max(PLAY_PAUSE, due - Date.now())));
        };
        next();
        return true;
    }

    /**
     * Stop playing a key (nothing when it is not playing).
     * @param {string} console
     * @param {string} key
     */
    stop(console, key) {
        const id = `${console}|${key}`;
        const timer = this._players.get(id);
        if (timer === undefined) return;
        clearTimeout(timer);
        this._players.delete(id);
        this._playing = true;
        try { this.set(console, { [`${key}.playing`]: false }); } finally { this._playing = false; }
    }

    /**
     * Whether a key is being played on this page.
     * @param {string} console
     * @param {string} key
     */
    isPlaying(console, key) {
        return this._players.has(`${console}|${key}`);
    }

    /**
     * Call back when any of `keys` changes (every key when `keys` is null). Opens the console.
     * @param {string} console
     * @param {string[] | null} keys
     * @param {(changed: string[]) => void} callback
     * @returns {() => void} unsubscribe
     */
    subscribe(console, keys, callback) {
        if (!isConsoleId(console)) return () => {};
        const rec = this._record(console);
        const listener = { keys: keys ? new Set(keys) : null, callback };
        rec.listeners.add(listener);
        this._open(console);
        return () => { rec.listeners.delete(listener); };
    }

    /**
     * Hear when a control writes a key the value it has already (a tap on the button that is lit):
     * nothing changes, so `subscribe` says nothing. A card for which that tap means "go back to it" uses this.
     * @param {string} console
     * @param {string[]} keys
     * @param {(keys: string[]) => void} callback
     * @returns {() => void} stop
     */
    onSame(console, keys, callback) {
        if (!isConsoleId(console)) return () => {};
        const rec = this._record(console);
        const listener = { keys: new Set(keys), callback, same: true };
        rec.listeners.add(listener);
        return () => { rec.listeners.delete(listener); };
    }

    /**
     * @param {ConsoleRecord} rec
     * @param {string[]} changed
     * @param {boolean} [same] - the keys were written the value they had: for the listeners of `onSame`
     * @private
     */
    _notify(rec, changed, same = false) {
        for (const listener of [...rec.listeners]) {
            if (!!listener.same !== same) continue;
            const mine = listener.keys ? changed.filter((k) => /** @type {Set<string>} */ (listener.keys).has(k)) : changed;
            if (!mine.length) continue;
            try { listener.callback(mine); }
            catch (err) { lcardsLog.warn('[ConsoleStateService] a subscriber threw', err); }
        }
    }

    /**
     * Open the console's one subscription (once). Without the integration the console
     * is memory only.
     * @param {string} console
     * @private
     */
    _open(console) {
        const rec = this._record(console);
        if (rec.opened) return;
        const integration = this._integration();
        if (!integration || !this._connection()) return; // tried again from updateHass
        rec.opened = true;
        Promise.resolve(integration.onReady?.()).then(() => {
            const connection = this._connection();
            if (!integration.available || !integration.capabilities?.has?.('console_state') || !connection?.subscribeMessage) {
                this._loaded(rec);
                return undefined;
            }
            return this._subscribe(console);
        }).catch((/** @type {any} */ err) => {
            lcardsLog.warn(`[ConsoleStateService] console "${console}" stays in memory only: ${err?.message ?? err}`);
            this._loaded(rec);
        });
    }

    /**
     * Subscribe to a console. The service subscribes again itself after a reconnect
     * (`restarted()`), so the library is told not to: its one try comes before the
     * integration has loaded, and a refused try is not repeated.
     * @param {string} console
     * @returns {Promise<void>} rejects when the integration refuses
     * @private
     */
    _subscribe(console) {
        const rec = this._record(console);
        const run = ++rec.run;
        return this._connection().subscribeMessage(
            (/** @type {any} */ message) => { if (rec.run === run) this._onMessage(console, message); },
            { type: 'lcards/console/subscribe', console, device_id: this._deviceId() },
            { resubscribe: false },
        ).then((/** @type {() => void} */ unsubscribe) => {
            // (a newer subscription took its place while this one was being answered)
            if (rec.run !== run) { Promise.resolve(unsubscribe()).catch(() => {}); return; }
            rec.unsubscribe = unsubscribe;
        });
    }

    /**
     * Home Assistant is back after a reconnect and the integration answers (IntegrationService
     * says so): every open console subscribes again, which brings a fresh snapshot, and writes
     * that could not be saved meanwhile are sent.
     */
    restarted() {
        const integration = this._integration();
        if (!integration?.available || !integration.capabilities?.has?.('console_state') || !this._connection()?.subscribeMessage) return;
        for (const [console, rec] of this._consoles) {
            if (!rec.opened) continue;
            clearTimeout(rec.again);
            rec.again = null;
            this._resubscribe(console, 0);
            if (Object.keys(rec.pending).length && !rec.timer) { rec.tries = 0; rec.timer = setTimeout(() => this._save(console), SAVE_DELAY); }
        }
    }

    /**
     * @param {string} console
     * @param {number} attempt
     * @private
     */
    _resubscribe(console, attempt) {
        const rec = this._record(console);
        // (the old subscription went with the old socket: letting go of it sends nothing)
        const old = rec.unsubscribe;
        rec.unsubscribe = null;
        if (old) Promise.resolve().then(old).catch(() => {});
        this._subscribe(console).catch((/** @type {any} */ err) => {
            const delay = RETRY_DELAYS[attempt];
            if (delay === undefined) {
                lcardsLog.warn(`[ConsoleStateService] console "${console}" could not subscribe again: ${err?.message ?? err?.code ?? err}`);
                return;
            }
            rec.again = setTimeout(() => { rec.again = null; this._resubscribe(console, attempt + 1); }, delay);
        });
    }

    /** @param {ConsoleRecord} rec @private */
    _loaded(rec) {
        if (rec.loaded) return;
        rec.loaded = true;
        // listeners waiting on the first answer work their values out again
        this._notify(rec, [...new Set([...rec.values.keys(), ...Object.keys(rec.keys), ...[...rec.listeners].flatMap((l) => (l.keys ? [...l.keys] : []))])]);
    }

    /**
     * A message on the console's subscription: the first (and each new declaration) is a
     * snapshot, the rest are changes.
     * @param {string} console
     * @param {any} message
     * @private
     */
    _onMessage(console, message) {
        const rec = this._record(console);
        if (message?.type === 'snapshot') {
            const before = this._all(rec);
            rec.declared = !!message.declaration;
            rec.keys = message.declaration?.keys ?? {};
            rec.scope = message.scope ?? 'device';
            const next = new Map(Object.entries(message.values ?? {}));
            // what this page wrote and has not saved yet, and keys that are never saved, stay as they are here
            for (const [key, value] of rec.values) {
                if (key in rec.pending || rec.keys[key]?.saved === false) next.set(key, value);
            }
            for (const [key, value] of Object.entries(rec.pending)) if (value === null) next.delete(key);
            for (const key of rec.local) {
                if (rec.values.has(key)) next.set(key, rec.values.get(key));
                else next.delete(key);
            }
            rec.values = next;
            const after = this._all(rec);
            const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => before[k] !== after[k]);
            if (!rec.loaded) { this._loaded(rec); return; }
            if (changed.length) this._notify(rec, changed);
            return;
        }
        if (message?.type !== 'change' || message.origin === this.origin) return;
        const changed = [];
        for (const [key, value] of Object.entries(message.values ?? {})) {
            // this page's own unsaved write wins: it is newer and is on its way
            if (key in rec.pending || rec.local.has(key)) continue;
            const before = this.get(console, key);
            if (value === null) rec.values.delete(key);
            else rec.values.set(key, value);
            if (this.get(console, key) !== before) changed.push(key);
        }
        if (changed.length) this._notify(rec, changed);
    }

    /**
     * Every key's value now (values and declared defaults).
     * @param {ConsoleRecord} rec
     * @returns {Record<string, any>}
     * @private
     */
    _all(rec) {
        /** @type {Record<string, any>} */
        const out = {};
        for (const [key, spec] of Object.entries(rec.keys)) if (spec.default !== null && spec.default !== undefined) out[key] = spec.default;
        for (const [key, value] of rec.values) out[key] = value;
        return out;
    }

    /**
     * Send what this page wrote since the last save.
     * @param {string} console
     * @returns {Promise<void>}
     * @private
     */
    async _save(console) {
        const rec = this._record(console);
        rec.timer = null;
        const values = rec.pending;
        rec.pending = {};
        // a key learned to be unsaved since it was written (the declaration arrived later)
        for (const key of Object.keys(values)) if (rec.keys[key]?.saved === false) delete values[key];
        if (!Object.keys(values).length) return;
        const integration = this._integration();
        const connection = this._connection();
        if (!integration?.available || !integration.capabilities?.has?.('console_state') || !connection?.sendMessagePromise) return;
        try {
            await connection.sendMessagePromise({
                type: 'lcards/console/set', console, device_id: this._deviceId(), values, origin: this.origin, seq: ++this._seq,
            });
            rec.tries = 0;
        } catch (/** @type {any} */ err) {
            const delay = FINAL_CODES.has(err?.code) ? undefined : RETRY_DELAYS[rec.tries];
            if (delay === undefined) {
                // the page keeps its value; the next snapshot or change puts it right
                // (after a restart, `restarted()` sends what is still waiting)
                lcardsLog.warn(`[ConsoleStateService] could not save console "${console}": ${err?.message ?? err?.code ?? err}`);
                if (!FINAL_CODES.has(err?.code)) for (const [key, value] of Object.entries(values)) if (!(key in rec.pending)) rec.pending[key] = value;
                return;
            }
            // sent again later; a key written since then keeps its newer value
            rec.tries++;
            for (const [key, value] of Object.entries(values)) if (!(key in rec.pending)) rec.pending[key] = value;
            if (!rec.timer) rec.timer = setTimeout(() => this._save(console), delay);
        }
    }

    /** Save every waiting write now (a page that is about to go away). */
    flush() {
        for (const [console, rec] of this._consoles) {
            if (rec.timer) { clearTimeout(rec.timer); this._save(console); }
        }
    }

    /**
     * For window.lcards.debug and tests: what the service holds for a console.
     * @param {string} console
     */
    snapshot(console) {
        const rec = this._consoles.get(console);
        if (!rec) return null;
        return { scope: rec.scope, declared: rec.declared, loaded: rec.loaded, keys: rec.keys, values: this._all(rec), pending: { ...rec.pending }, local: [...rec.local], listeners: rec.listeners.size };
    }
}
