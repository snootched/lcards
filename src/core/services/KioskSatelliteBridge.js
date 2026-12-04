/**
 * @fileoverview KioskSatelliteBridge: share this dashboard's colours with native
 * apps on the same Kiosk Satellite kiosk.
 *
 * A native app (the LCARdS voice skin plugin) draws outside the WebView and
 * can't read CSS. When this page runs inside Kiosk Satellite
 * (`window.kioskSatellite` exists) and the integration advertises the
 * `kiosk_palette` capability, the bridge resolves the colours the dashboard
 * draws with (theme, token overrides, view theme and the alert mode on
 * screen) into concrete `#rrggbb` values and writes them into this device's
 * record under `palette` with `lcards/storage/device/set`. The backend serves
 * them with `lcards/palette/get {device_name}` and fires
 * `lcards_event {action: palette_changed}` when they change
 * (custom_components/lcards/palette.py).
 *
 * It re-resolves, debounced, after an alert mode change, a token override
 * change, a Home Assistant theme or dark mode change, and navigation (a view
 * can have its own theme), and writes only when the colours changed.
 *
 * @module core/services/KioskSatelliteBridge
 */

import { BaseService } from '../BaseService.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { resolveColor } from '../themes/resolve-color.js';
import { parseColor } from '../themes/color-syntax.js';
import { findThemeScopes } from '../themes/alertThemeScopes.js';

/**
 * Where each palette role comes from. The roles are the voice skin's
 * (structure and structure2 for sweeps and bars, dark for inactive blocks,
 * emphasis for the accent, data and data2 for live readings, text for the
 * conversation, alert for the warning end of a band).
 */
export const PALETTE_SOURCES = Object.freeze({
    structure:  'theme:colors.ui.primary',
    structure2: 'theme:colors.ui.secondary',
    dark:       'theme:colors.ui.quaternary',
    emphasis:   'theme:colors.ui.tertiary',
    data:       'theme:colors.grid.cascadeStart',
    data2:      'var(--lcars-ui-accent-color, var(--lcars-orange, var(--lcards-orange-medium)))',
    text:       'theme:colors.grid.cascadeEnd',
    alert:      'theme:colors.alert.red',
});

/** Wait after a change before resolving: an alert swaps colours mid-transition. */
const SETTLE_MS = 600;
/** Resolve once more after an alert: themed views and sections shift a little later. */
const LATE_MS = 1600;

/**
 * `#rrggbb` for a concrete colour, or null.
 * @param {string|null|undefined} value
 * @returns {string|null}
 */
export function toHex(value) {
    const c = parseColor(typeof value === 'string' ? value : '');
    if (!c) return null;
    const h = (/** @type {number} */ n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
}

/**
 * The palette from a resolver function (role source -> concrete colour). Pure, for tests.
 * @param {(source: string) => string|null} resolve
 * @param {{ alertMode?: string|null, theme?: string|null }} [meta]
 * @returns {{ colors: Record<string, string>, alert_mode?: string, theme?: string }|null}
 */
export function buildPalette(resolve, meta = {}) {
    /** @type {Record<string, string>} */
    const colors = {};
    for (const [role, source] of Object.entries(PALETTE_SOURCES)) {
        let hex = null;
        try { hex = toHex(resolve(source)); } catch { hex = null; }
        if (hex) colors[role] = hex;
    }
    if (!Object.keys(colors).length) return null;
    /** @type {{ colors: Record<string, string>, alert_mode?: string, theme?: string }} */
    const out = { colors };
    if (meta.alertMode) out.alert_mode = meta.alertMode;
    if (meta.theme) out.theme = meta.theme;
    return out;
}

/**
 * Whether two palettes draw the same (the `updated` stamp aside).
 * @param {any} a
 * @param {any} b
 * @returns {boolean}
 */
export function samePalette(a, b) {
    if (!a || !b) return a === b;
    const key = (/** @type {any} */ p) => JSON.stringify([p.colors, p.alert_mode ?? null, p.theme ?? null]);
    return key(a) === key(b);
}

export class KioskSatelliteBridge extends BaseService {
    constructor() {
        super();
        /** @private */ this._hass = null;
        /** @private */ this._active = false;
        /** @private */ this._started = false;
        /** @private @type {any} */ this._written = null;
        /** @private @type {ReturnType<typeof setTimeout>|null} */ this._timer = null;
        /** @private @type {ReturnType<typeof setTimeout>|null} */ this._lateTimer = null;
        /** @private */ this._themeKey = '';
        /** @private @type {Array<() => void>} */ this._cleanups = [];
        /** @private */ this._onChange = () => this.schedule();
    }

    /** True while the bridge shares this dashboard's palette. */
    get active() { return this._active; }

    /** The palette last written, or null. */
    get palette() { return this._written; }

    /**
     * Start when this page runs in Kiosk Satellite and the integration can
     * serve palettes. Called once, after the integration probe.
     * @returns {Promise<void>}
     */
    async start() {
        if (this._started || typeof window === 'undefined' || !(/** @type {any} */ (window)).kioskSatellite) return;
        this._started = true;
        const integration = window.lcards?.core?.integrationService;
        if (!integration) return;
        await integration.onReady();
        if (!integration.available || !integration.capabilities?.has('kiosk_palette')) {
            lcardsLog.debug('[KioskSatelliteBridge] Integration has no kiosk_palette: palette not shared');
            return;
        }
        this._active = true;
        const theme = window.lcards?.core?.themeManager;
        const unsubscribe = theme?.subscribeToAlertMode?.(() => this.schedule(true));
        if (unsubscribe) this._cleanups.push(unsubscribe);
        for (const name of ['lcards:theme-overrides-changed', 'location-changed']) {
            window.addEventListener(name, this._onChange);
            this._cleanups.push(() => window.removeEventListener(name, this._onChange));
        }
        lcardsLog.info('[KioskSatelliteBridge] Sharing the dashboard palette with Kiosk Satellite apps');
        this.schedule(true);
    }

    /**
     * A Home Assistant theme or dark mode change re-resolves the palette.
     * @param {any} hass
     */
    updateHass(hass) {
        this._hass = hass;
        if (!this._active) return;
        const key = JSON.stringify([hass?.themes?.theme, hass?.themes?.darkMode, hass?.selectedTheme]);
        if (key !== this._themeKey) {
            const first = !this._themeKey;
            this._themeKey = key;
            if (!first) this.schedule();
        }
    }

    /**
     * Resolve and write after the colours settle.
     * @param {boolean} [late] - also once more a little later (alert modes)
     */
    schedule(late = false) {
        if (!this._active) return;
        if (this._timer) clearTimeout(this._timer);
        this._timer = setTimeout(() => { this._timer = null; this.publish(); }, SETTLE_MS);
        if (late) {
            if (this._lateTimer) clearTimeout(this._lateTimer);
            this._lateTimer = setTimeout(() => { this._lateTimer = null; this.publish(); }, LATE_MS);
        }
    }

    /**
     * The element whose colours the dashboard shows: the visible view's
     * container when it has its own theme, else the page root.
     * @private
     * @returns {Element}
     */
    _scope() {
        try {
            const view = findThemeScopes().find((el) => el.tagName === 'HUI-VIEW-CONTAINER' && el.isConnected && el.getClientRects().length);
            if (view) return view;
        } catch { /* fall back to the page root */ }
        return document.documentElement;
    }

    /** Resolve the palette now (no write). */
    resolve() {
        const element = this._scope();
        const theme = window.lcards?.core?.themeManager;
        return buildPalette((source) => resolveColor(source, { concrete: true, element, fallback: null }), {
            alertMode: theme?.getAlertMode?.() ?? null,
            theme: this._hass?.themes?.theme ?? null,
        });
    }

    /**
     * Resolve, and write to this device's record when it changed.
     * @returns {Promise<boolean>} whether it wrote
     */
    async publish() {
        if (!this._active) return false;
        const palette = this.resolve();
        if (!palette || samePalette(palette, this._written)) return false;
        const dim = window.lcards?.core?.deviceIdentityManager;
        if (!dim) return false;
        const stamped = { ...palette, updated: new Date().toISOString() };
        const ok = await dim.writeDeviceData({ palette: stamped }, { replace: true });
        if (ok) {
            this._written = stamped;
            lcardsLog.debug('[KioskSatelliteBridge] Palette written', { alert: stamped.alert_mode, roles: Object.keys(stamped.colors).length });
        }
        return ok;
    }

    destroy() {
        if (this._timer) clearTimeout(this._timer);
        if (this._lateTimer) clearTimeout(this._lateTimer);
        this._cleanups.splice(0).forEach((fn) => { try { fn(); } catch { /* already gone */ } });
        this._active = false;
    }
}
