/**
 * @fileoverview LCARdS Connectivity Tab — Config Panel UI for connection-lost overlay
 *
 * Provides a settings UI for the ConnectionOverlayService using HA-native elements:
 * - Enable / disable the overlay
 * - Simple text message + colour (no custom card required)
 * - Optional full HA card via YAML (with position + size controls)
 * - Per-slot SEM layer configuration (backdrop / canvas / colour)
 * - "Connection Restored" confirmation with auto-dismiss timer
 * - Scope switcher (Device / User / Global)
 * - Test buttons: "Simulate Disconnect" / "Clear Test"
 *
 * Reads from and writes to `window.lcards.connectionOverlay` (which delegates
 * to `ConnectionOverlayService` via `ScopedSettingsService`).
 *
 * @element lcards-connectivity-tab
 */

import { whenHolds } from '../../editor/utils/applies-when.js';
import { LitElement, html, css, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import yaml from 'js-yaml';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { borgOptsFromLayers } from '../../core/services/ConnectionOverlayService.js';
import { BORG_SCENE_PRESETS } from '../../core/borg/borg-scenes.js';
import {
    CONN_OVERLAY_ENABLED,
    CONN_OVERLAY_DISMISS,
    CONN_OVERLAY_POSITION,
    CONN_OVERLAY_WIDTH,
    CONN_OVERLAY_HEIGHT,
    CONN_OVERLAY_CONTENT,
    CONN_OVERLAY_SEM,
    CONN_OVERLAY_MSG_MODE,
    CONN_OVERLAY_MSG_TEXT,
    CONN_OVERLAY_MSG_COLOR,
    CONN_OVERLAY_MSG_FONT,
    CONN_OVERLAY_MSG_SIZE,
    CONN_OVERLAY_MSG_WEIGHT,
    CONN_OVERLAY_MSG_TRANSFORM,
    CONN_OVERLAY_RECON_ENABLED,
    CONN_OVERLAY_RECON_TEXT,
    CONN_OVERLAY_RECON_COLOR,
    CONN_OVERLAY_RECON_DISMISS_SECS,
    CONN_OVERLAY_RECON_FONT,
    CONN_OVERLAY_RECON_SIZE,
    CONN_OVERLAY_RECON_WEIGHT,
    CONN_OVERLAY_RECON_TRANSFORM,
    CONN_OVERLAY_RECON_CONTENT,
    CONN_OVERLAY_BORG_SEM,
    CONN_OVERLAY_DISCONNECT_DELAY,
    CONN_OVERLAY_ALL_KEYS,
} from '../../core/services/ScopedSettingsConstants.js';
import { originBadge } from './shared/scoped-field-helpers.js';
import '../../editor/components/shared/lcards-form-section.js';
import '../../editor/components/shared/lcards-message.js';
import './shared/lcards-scope-selector.js';
import { canWriteGlobalStorage, defaultSettingsScope, GLOBAL_WRITE_REFUSED_MSG } from '../../core/services/storage-permissions.js';
import '../../editor/components/shared/lcards-color-picker.js';
import { visibleParamSpecs, renderModelParamField } from '../../editor/components/shared/effect-param-fields.js';
import '../../editor/components/editors/lcards-font-selector.js';
import '../../editor/components/editors/lcards-position-picker.js';
import { surfaceStyles } from '../../editor/base/surface-styles.js';
import { renderPictureTiles, pictureTileStyles, MODE_TILES, SCENE_TILES } from './connectivity-tiles.js';
import { showConfirmDeleteDialog } from '../../views/layout-edit-dialogs.js';
import { showTestEscape } from '../../utils/test-escape.js';

// ---------------------------------------------------------------------------
// Dropdown option lists
// ---------------------------------------------------------------------------


/** The titled groups a preset's settings can name (`group` on a params_schema entry), in this order */
const PARAM_GROUPS = [
    { id: 'attack',   label: 'Attack',               icon: 'mdi:target' },
    { id: 'scene',    label: 'Alcoves and tendrils', icon: 'mdi:account-group-outline' },
    { id: 'tendrils', label: 'Tendrils',             icon: 'mdi:vector-polyline' },
    { id: 'docking',  label: 'Docking',              icon: 'mdi:connection' },
    { id: 'look',     label: 'Look',                 icon: 'mdi:eye-outline' },
    { id: 'signal',   label: 'Signal corruption',    icon: 'mdi:sine-wave' },
    { id: 'colours',  label: 'Colours',              icon: 'mdi:palette' },
];

/** Under both card editors, so their columns line up */
const CARD_YAML_HINT = html`<div class="hint">The YAML of any card, as on a dashboard: for example <code>type: markdown</code>, then <code>content: "# Offline"</code> on the next line.</div>`;

/** Font weights for the message (a typed value still works) */
const WEIGHT_OPTIONS = [
    { value: '300', label: 'Light (300)' },
    { value: '400', label: 'Regular (400)' },
    { value: '500', label: 'Medium (500)' },
    { value: '600', label: 'Semi-bold (600)' },
    { value: '700', label: 'Bold (700)' },
];

/** The overlay's dismiss setting (x-ui-hints.when): Borg mode runs the assimilation, which has no dismissable overlay */
const DISMISS_APPLIES = { key: 'mode', not_in: ['borg'] };

const TRANSFORM_OPTIONS = [
    { value: 'uppercase',  label: 'UPPERCASE' },
    { value: 'capitalize', label: 'Title Case' },
    { value: 'none',       label: 'None' },
];

// ---------------------------------------------------------------------------
// Key maps for _renderTextStyleControls — maps logical field names to
// their flat storage key constants so per-field badges work correctly.
// ---------------------------------------------------------------------------

const MSG_KEYS = {
    text:      CONN_OVERLAY_MSG_TEXT,
    color:     CONN_OVERLAY_MSG_COLOR,
    font:      CONN_OVERLAY_MSG_FONT,
    size:      CONN_OVERLAY_MSG_SIZE,
    weight:    CONN_OVERLAY_MSG_WEIGHT,
    transform: CONN_OVERLAY_MSG_TRANSFORM,
};

const RECON_KEYS = {
    text:      CONN_OVERLAY_RECON_TEXT,
    color:     CONN_OVERLAY_RECON_COLOR,
    font:      CONN_OVERLAY_RECON_FONT,
    size:      CONN_OVERLAY_RECON_SIZE,
    weight:    CONN_OVERLAY_RECON_WEIGHT,
    transform: CONN_OVERLAY_RECON_TRANSFORM,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export class LCARdSConnectivityTab extends LitElement {
    static properties = {
        hass:              { type: Object },
        _scope:            { type: String,  state: true },
        _scopeInfo:        { type: Object,  state: true },
        _editConfig:       { type: Object,  state: true },
        /** YAML string bound to the ha-code-editor for the optional content card. */
        _contentYaml:      { type: String,  state: true },
        /** Non-null when the YAML is syntactically invalid at save time. */
        _contentYamlError: { type: String,  state: true },
        _loading:          { type: Boolean, state: true },
        _saving:           { type: Boolean, state: true },
        _error:            { type: String,  state: true },
        _testActive:       { type: Boolean, state: true },
        /** YAML string for the reconnected custom card (card mode). */
        _reconnectedContentYaml:      { type: String,  state: true },
        /** Non-null when the reconnected YAML is syntactically invalid at save time. */
        _reconnectedContentYamlError: { type: String,  state: true },
        /**
         * Per-scope data for all flat keys: { [key]: { device, user, global, resolved } }.
         * Null while loading.  Populated by _loadScopedValues() via readAllScopes().
         */
        _scopedValues:  { type: Object,  state: true },
        _scopedLoading: { type: Boolean, state: true },
        /** True after any _set() call until the next save or reload. */
        _isDirty:       { type: Boolean, state: true },
        /** True when the user has clicked Clear and we're waiting for confirmation. */
        _subTab:        { type: String, state: true },
        /** True when a remote device updated settings while this tab has unsaved edits. */
        _remoteUpdatePending: { type: Boolean, state: true },
        /** Brief confirmation state after a reload broadcast — clears after 2 s. */
        _reloadSent:    { type: String,  state: true },
    };

    constructor() {
        super();
        this.hass              = undefined;
        // Admins start on Global, everyone else on their own user scope (only an
        // admin may write global storage); set once hass arrives, see willUpdate().
        this._scope            = 'user';
        this._scopeInfo        = { scope: 'user', userId: null, deviceId: null, isAdminTarget: false };
        /** @private True once the starting scope was picked from hass or by the user. */
        this._scopeChosen      = false;
        this._editConfig       = null;
        this._contentYaml      = '';
        this._contentYamlError = null;
        this._reconnectedContentYaml      = '';
        this._reconnectedContentYamlError = null;
        this._loading          = false;
        this._saving           = false;
        this._error            = null;
        this._testActive       = false;
        this._scopedValues     = null;
        this._scopedLoading    = false;
        this._loadGeneration   = 0;
        this._isDirty               = false;
        /** The open sub-tab: overlay, effects or behaviour */
        this._subTab                = 'overlay';
        this._remoteUpdatePending   = false;
        this._reloadSent            = null;
        this._dirtyServiceKeys      = new Set();
        this._boundHandleOverlayDismiss       = () => { this._testActive = false; };
        this._boundBorgChanged                = (/** @type {any} */ e) => { if (!e.detail?.assimilated && this._editConfig?.message?.mode === 'borg') this._testActive = false; };
        /** @type {(() => void) | null} removes the End test button shown over a running test */
        this._removeTestEscape                = null;
        this._boundHandleRemoteConfigChange   = () => this._handleRemoteConfigChange();
    }

    /** Pick the starting scope from the user's admin status the first time hass is known. */
    willUpdate(changedProps) {
        if (changedProps.has('hass') && this.hass?.user && !this._scopeChosen) {
            this._scopeChosen = true;
            const scope = defaultSettingsScope(this.hass);
            if (scope !== this._scope) {
                this._scope     = scope;
                this._scopeInfo = { ...this._scopeInfo, scope };
                if (this._scopedValues) this._editConfig = this._buildEffectiveConfig();
            }
        }
    }

    connectedCallback() {
        super.connectedCallback();
        this._loadConfig();
        document.addEventListener('lcards-connection-overlay-dismissed', this._boundHandleOverlayDismiss);
        // a Borg test ended elsewhere (the console, an action): the test is over here too
        window.addEventListener('lcards-borg-changed', this._boundBorgChanged);
        document.addEventListener('lcards-connection-config-changed', this._boundHandleRemoteConfigChange);
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._removeTestEscape?.();
        this._removeTestEscape = null;
        window.removeEventListener('lcards-borg-changed', this._boundBorgChanged);
        document.removeEventListener('lcards-connection-overlay-dismissed', this._boundHandleOverlayDismiss);
        document.removeEventListener('lcards-connection-config-changed', this._boundHandleRemoteConfigChange);
    }

    // -------------------------------------------------------------------------
    // Data operations
    // -------------------------------------------------------------------------

    /**
     * Load per-scope data for all flat keys in one parallel batch.
     * Populates _scopedValues: { [key]: { device, user, global, resolved } }.
     *
     * @param {boolean} [force=false]  When true, bypasses the _scopedLoading guard
     *   and increments _loadGeneration so any concurrently-running stale load will
     *   discard its results and not overwrite ours.
     * @param {Object|null} [explicitOpts]  If provided, use these SSS opts instead of
     *   reading _scopeInfo at call time.  Pass when the caller captured opts before an
     *   await (save/reset/clear paths) to avoid racing with concurrent scope changes.
     */
    async _loadScopedValues(force = false, explicitOpts = null) {
        const sss = window.lcards?.core?.scopedSettingsService;
        if (!sss) return;
        if (!force && this._scopedLoading) return;
        // The integration service must have finished probing before readAllScopes()
        // can return real values (global scope reads go through integrationService).
        // If not ready yet, bail without setting _scopedValues so the caller retries.
        if (!window.lcards?.core?.integrationService?.available) return;
        this._scopedLoading = true;
        const gen  = ++this._loadGeneration;
        const opts = explicitOpts ?? this._scopeInfoOpts();
        lcardsLog.debug('[ConnectivityTab] _loadScopedValues start', { gen, force, opts });
        try {
            const results = await Promise.all(CONN_OVERLAY_ALL_KEYS.map(k => sss.readAllScopes(k, null, opts)));
            // Discard if a newer load (force-started by a scope change or save) has
            // already started — its result is authoritative.
            if (gen !== this._loadGeneration) {
                lcardsLog.debug('[ConnectivityTab] _loadScopedValues discarded (gen mismatch)', { gen, current: this._loadGeneration });
                return;
            }
            this._scopedValues = Object.fromEntries(CONN_OVERLAY_ALL_KEYS.map((k, i) => [k, results[i]]));
            lcardsLog.debug('[ConnectivityTab] _loadScopedValues complete', { gen, enabled: this._scopedValues[CONN_OVERLAY_ENABLED] });
        } catch (err) {
            lcardsLog.warn('[ConnectivityTab] Failed to load scope data:', err);
            if (gen === this._loadGeneration) this._scopedValues = null;
        } finally {
            if (gen === this._loadGeneration) this._scopedLoading = false;
        }
    }

    /** Returns opts for SSS admin reads/writes based on the current scope target. */
    _scopeInfoOpts() {
        return {
            ...(this._scopeInfo.userId   ? { targetUserId:   this._scopeInfo.userId   } : {}),
            ...(this._scopeInfo.deviceId ? { targetDeviceId: this._scopeInfo.deviceId } : {}),
        };
    }

    /**
     * Assemble the nested config shape from the scope-aware values in _scopedValues.
     * Prefers the current scope's stored value, then the resolved waterfall, then defaults.
     * This ensures the "Global" tab shows the global value even when a device override exists.
     * @returns {Object}
     */
    _buildEffectiveConfig() {
        const sv    = this._scopedValues;
        const D     = this._defaultConfig();
        const scope = this._scope;
        // Prefer the scope-specific stored value so each tab shows what it has configured,
        // then fall through to global (not the full resolved waterfall, which would bleed
        // the admin's user-scope overrides into the device tab, or vice versa).
        const r = (key, fallback) => sv?.[key]?.[scope] ?? sv?.[key]?.global ?? fallback;
        return {
            enabled:            r(CONN_OVERLAY_ENABLED,           D.enabled),
            dismiss:            r(CONN_OVERLAY_DISMISS,            D.dismiss),
            position:           r(CONN_OVERLAY_POSITION,           D.position),
            width:              r(CONN_OVERLAY_WIDTH,              D.width),
            height:             r(CONN_OVERLAY_HEIGHT,             D.height),
            content:            r(CONN_OVERLAY_CONTENT,            D.content),
            layers:             r(CONN_OVERLAY_SEM,                D.layers),
            disconnect_delay_ms: r(CONN_OVERLAY_DISCONNECT_DELAY,  D.disconnect_delay_ms),
            message: {
                mode:      r(CONN_OVERLAY_MSG_MODE,      D.message.mode),
                text:      r(CONN_OVERLAY_MSG_TEXT,      D.message.text),
                color:     r(CONN_OVERLAY_MSG_COLOR,     D.message.color),
                font:      r(CONN_OVERLAY_MSG_FONT,      D.message.font),
                size:      r(CONN_OVERLAY_MSG_SIZE,      D.message.size),
                weight:    r(CONN_OVERLAY_MSG_WEIGHT,    D.message.weight),
                transform: r(CONN_OVERLAY_MSG_TRANSFORM, D.message.transform),
                borgLayers: r(CONN_OVERLAY_BORG_SEM, D.message.borgLayers),
            },
            reconnected: {
                enabled:              r(CONN_OVERLAY_RECON_ENABLED,       D.reconnected.enabled),
                text:                 r(CONN_OVERLAY_RECON_TEXT,           D.reconnected.text),
                color:                r(CONN_OVERLAY_RECON_COLOR,          D.reconnected.color),
                auto_dismiss_seconds: r(CONN_OVERLAY_RECON_DISMISS_SECS,  D.reconnected.auto_dismiss_seconds),
                font:                 r(CONN_OVERLAY_RECON_FONT,           D.reconnected.font),
                size:                 r(CONN_OVERLAY_RECON_SIZE,           D.reconnected.size),
                weight:               r(CONN_OVERLAY_RECON_WEIGHT,         D.reconnected.weight),
                transform:            r(CONN_OVERLAY_RECON_TRANSFORM,      D.reconnected.transform),
                content:              r(CONN_OVERLAY_RECON_CONTENT,        D.reconnected.content),
            },
        };
    }

    /** Load (once at a time) the scoped config into _editConfig. */
    _loadConfig() {
        this._loadConfigPromise ??= this._doLoadConfig().finally(() => { this._loadConfigPromise = null; });
        return this._loadConfigPromise;
    }

    async _doLoadConfig() {
        this._loading = true;
        this._error   = null;
        try {
            // Scoped reads go through the integration, so wait for its probe to finish.
            const intSvc = window.lcards?.core?.integrationService;
            if (intSvc && !intSvc.isReady) await intSvc.onReady();
            if (!this.isConnected) return;
            if (!intSvc?.available) {
                // Integration not installed or probe failed: show defaults (degraded mode).
                this._editConfig = this._defaultConfig();
                return;
            }
            // Load flat per-scope data for all keys (badges + resolved values). Forced so a
            // concurrent scope-change load can't make this one bail with no data.
            await this._loadScopedValues(true);
            // Superseded by a newer load (e.g. a scope-tab click): that load populates.
            if (!this._scopedValues && this._scopedLoading) return;
            if (!this._scopedValues) throw new Error('scoped settings read failed');
            // Assemble the effective nested config from resolved flat values.
            this._editConfig = this._buildEffectiveConfig();
            this._isDirty = false;
            const cfg = this._editConfig;
            this._contentYaml = cfg.content ? yaml.dump(cfg.content, { indent: 2 }) : '';
            this._reconnectedContentYaml = cfg.reconnected?.content
                ? yaml.dump(cfg.reconnected.content, { indent: 2 }) : '';
            // Also tell the overlay service to reload so the live overlay stays in sync.
            await window.lcards?.connectionOverlay?.loadConfig();
        } catch (err) {
            lcardsLog.warn('[ConnectivityTab] Config load failed:', err);
            this._error       = 'Could not load settings from server.';
            this._editConfig  = this._defaultConfig();
            this._contentYaml = '';
            this._reconnectedContentYaml = '';
        } finally {
            this._loading = false;
        }
    }

    async _saveConfig() {
        if (!this._editConfig) return;

        // Capture scope/opts NOW — before any await — so concurrent _handleScopeChange
        // calls (triggered by the user clicking a scope tab at nearly the same time)
        // cannot change _scopeInfo between the write and the post-save force-reload.
        const savedScope = this._scope;
        const savedOpts  = this._scopeInfoOpts();

        const mode = this._editConfig.message?.mode ?? 'text';
        let content = null;
        let reconnectedContent = null;

        if (mode === 'card') {
            // Parse disconnect card YAML.
            if (this._contentYaml?.trim()) {
                try {
                    content = yaml.load(this._contentYaml);
                    this._contentYamlError = null;
                } catch (err) {
                    this._contentYamlError = `Invalid YAML: ${err.message}`;
                    return;
                }
            }
            // Parse reconnected card YAML (optional — empty means text fallback).
            if (this._reconnectedContentYaml?.trim()) {
                try {
                    reconnectedContent = yaml.load(this._reconnectedContentYaml);
                    this._reconnectedContentYamlError = null;
                } catch (err) {
                    this._reconnectedContentYamlError = `Invalid YAML: ${err.message}`;
                    return;
                }
            }
        }
        // In text mode: both content fields stay null.

        // Only write the fields the user explicitly changed — not the full config.
        // This prevents "save one field → all 25 get device badges" behaviour.
        const configToSave = this._buildSparseConfig(this._editConfig, content, reconnectedContent);
        this._saving = true;
        this._error  = null;
        lcardsLog.debug('[ConnectivityTab] _saveConfig start', { savedScope, savedOpts, dirtyKeys: [...this._dirtyServiceKeys] });
        try {
            // Delegate nested→flat mapping to the service; it writes each key individually.
            // Use captured scope/opts so we always write to the target that was selected
            // when the user clicked Save, not wherever _scopeInfo happens to point now.
            const saved = await window.lcards?.connectionOverlay?.saveConfig(configToSave, savedScope, savedOpts);
            if (saved === false) {
                this._error = this._writeErrorText(savedScope, 'Could not save settings.');
                return;
            }
            lcardsLog.debug('[ConnectivityTab] _saveConfig write complete — force-reloading');
            // Force-reload scoped values (bypasses any in-flight load guard) and
            // rebuild the effective config for badges + form.  Pass the same opts used
            // for the write so we read back from the correct scope target.
            this._scopedValues = null;
            await this._loadScopedValues(true, savedOpts);
            lcardsLog.debug('[ConnectivityTab] _saveConfig reload complete', {
                enabledSv: this._scopedValues?.[CONN_OVERLAY_ENABLED],
                scope: this._scope,
            });
            this._editConfig = this._buildEffectiveConfig();
            this._isDirty = false;
            this._dirtyServiceKeys = new Set();
            const newCfg = this._editConfig;
            this._contentYaml = newCfg.content ? yaml.dump(newCfg.content, { indent: 2 }) : '';
            this._reconnectedContentYaml = newCfg.reconnected?.content
                ? yaml.dump(newCfg.reconnected.content, { indent: 2 }) : '';
        } catch (err) {
            lcardsLog.warn('[ConnectivityTab] Config save failed:', err);
            this._error = 'Could not save settings.';
        } finally {
            this._saving = false;
        }
    }

    /** Error text for a refused or failed write to *scope*. */
    _writeErrorText(scope, fallback) {
        return scope === 'global' && !canWriteGlobalStorage(this.hass) ? GLOBAL_WRITE_REFUSED_MSG : fallback;
    }

    async _resetScope() {
        const savedScope = this._scope;
        const savedOpts  = this._scopeInfoOpts();
        this._saving       = true;
        this._error        = null;
        try {
            const cleared = await window.lcards?.connectionOverlay?.clearConfig(savedScope, savedOpts);
            if (cleared === false) {
                this._error = this._writeErrorText(savedScope, 'Could not reset settings.');
                return;
            }
            this._scopedValues = null;
            await this._loadScopedValues(true, savedOpts);
            this._editConfig = this._buildEffectiveConfig();
            this._isDirty = false;
            this._dirtyServiceKeys = new Set();
            const cfg = this._editConfig;
            this._contentYaml = cfg.content ? yaml.dump(cfg.content, { indent: 2 }) : '';
            this._reconnectedContentYaml = cfg.reconnected?.content
                ? yaml.dump(cfg.reconnected.content, { indent: 2 }) : '';
        } catch (err) {
            lcardsLog.warn('[ConnectivityTab] Config reset failed:', err);
            this._error = 'Could not reset settings.';
        } finally {
            this._saving = false;
        }
    }

    async _reloadAllDevices() {
        const conn = this.hass?.connection;
        if (!conn) return;
        this._saving = true;
        this._error  = null;
        try {
            await conn.sendMessagePromise({ type: 'lcards/fire_event', action: 'reload_connection_config' });
            lcardsLog.info('[ConnectivityTab] Broadcast reload sent to all connected devices');
            this._reloadSent = 'config';
            setTimeout(() => { this._reloadSent = null; }, 2000);
        } catch (err) {
            lcardsLog.warn('[ConnectivityTab] Failed to broadcast reload:', err);
            this._error = 'Could not broadcast reload: requires admin access.';
        } finally {
            this._saving = false;
        }
    }

    async _reloadAllPages() {
        const conn = this.hass?.connection;
        if (!conn) return;
        this._saving = true;
        this._error  = null;
        try {
            await conn.sendMessagePromise({ type: 'lcards/fire_event', action: 'reload' });
            lcardsLog.info('[ConnectivityTab] Broadcast page reload sent to all devices');
            this._reloadSent = 'pages';
            setTimeout(() => { this._reloadSent = null; }, 2000);
        } catch (err) {
            lcardsLog.warn('[ConnectivityTab] Failed to broadcast page reload:', err);
            this._error = 'Could not broadcast page reload: requires admin.';
        } finally {
            this._saving = false;
        }
    }

    _handleRemoteConfigChange() {
        if (!this._isDirty) {
            // No unsaved edits — silently refresh scope badges and form values.
            const opts = this._scopeInfoOpts();
            this._loadScopedValues(false, opts)
                .then(() => { this._editConfig = this._buildEffectiveConfig(); })
                .catch(() => {});
        } else {
            // Unsaved edits exist — warn the user instead of clobbering them.
            this._remoteUpdatePending = true;
        }
    }

    _applyRemoteUpdate() {
        this._isDirty             = false;
        this._dirtyServiceKeys    = new Set();
        this._remoteUpdatePending = false;
        const opts = this._scopeInfoOpts();
        this._loadScopedValues(true, opts)
            .then(() => { this._editConfig = this._buildEffectiveConfig(); })
            .catch(() => {});
    }

    _discardChanges() {
        this._isDirty          = false;
        this._dirtyServiceKeys = new Set();
        this._editConfig       = this._buildEffectiveConfig();
        const cfg = this._editConfig;
        this._contentYaml            = cfg.content           ? yaml.dump(cfg.content,             { indent: 2 }) : '';
        this._reconnectedContentYaml = cfg.reconnected?.content ? yaml.dump(cfg.reconnected.content, { indent: 2 }) : '';
    }

    /** Clear a single flat key override at the current scope, then reload. */
    async _clearScopedValue(key) {
        const sss = window.lcards?.core?.scopedSettingsService;
        if (!sss) return;
        const savedScope = this._scope;
        const savedOpts  = this._scopeInfoOpts();
        this._saving = true;
        try {
            await sss.clear(key, savedScope, savedOpts);
            this._scopedValues = null;
            await this._loadScopedValues(true, savedOpts);
            this._editConfig = this._buildEffectiveConfig();
            const cfg = this._editConfig;
            this._contentYaml = cfg.content ? yaml.dump(cfg.content, { indent: 2 }) : '';
            this._reconnectedContentYaml = cfg.reconnected?.content
                ? yaml.dump(cfg.reconnected.content, { indent: 2 }) : '';
            // Keep overlay service in sync.
            await window.lcards?.connectionOverlay?.loadConfig();
        } catch (err) {
            lcardsLog.warn('[ConnectivityTab] Failed to clear field override:', err);
        } finally {
            this._saving = false;
        }
    }

    _defaultConfig() {
        return {
            enabled:             false,
            dismiss:             true,
            position:            'center',
            width:               'auto',
            height:              'auto',
            disconnect_delay_ms: 2500,
            message: {
                text:      'Connection Lost',
                color:     'var(--error-color)',
                mode:      'text',
                font:      'Antonio',
                size:      42,
                weight:    '400',
                transform: 'uppercase',
                // Borg SEM layers — defaults match borg-assimilation canvas + standard backdrop/tint.
                borgLayers: {
                    canvas:   { preset: 'borg-assimilation' }, // the scene's settings: the preset's defaults (ScreenEffectPresetRegistry.js)
                    backdrop: { preset: 'saturate', amount: '200%' },
                    color:    { preset: 'color-tint', color: 'rgba(0,60,0,0.25)' },
                    paletteHue: 110,
                    fontSwap:   true,
                },
            },
            reconnected: {
                enabled:              true,
                text:                 'Connection Established',
                color:                'var(--primary-color)',
                auto_dismiss_seconds: 3,
                font:      'Antonio',
                size:      42,
                weight:    '400',
                transform: 'uppercase',
                content:   null,
            },
            layers: {
                backdrop: null,
                color:    { preset: 'color-tint', color: 'rgba(0,0,0,0.55)' },
                canvas:   { preset: 'static', opacity: 0.55 },
            },
            content: null,
        };
    }

    _parseYamlContent() {
        if (!this._contentYaml?.trim()) return null;
        try {
            return yaml.load(this._contentYaml);
        } catch {
            return null; // Skip content for preview if YAML is invalid
        }
    }

    _parseReconnectedYamlContent() {
        if (!this._reconnectedContentYaml?.trim()) return null;
        try {
            return yaml.load(this._reconnectedContentYaml);
        } catch {
            return null;
        }
    }

    // -------------------------------------------------------------------------
    // Test controls
    // -------------------------------------------------------------------------

    /**
     * While a test runs, an End test button over the overlay (which covers the bar, and in
     * the Borg style turns the panel's text to the Borg font); Esc does the same.
     * @param {Map<string, unknown>} changed
     */
    updated(changed) {
        super.updated?.(changed);
        if (!changed.has('_testActive')) return;
        if (this._testActive && !this._removeTestEscape) {
            this._removeTestEscape = showTestEscape({ onEnd: () => this._handleTestHide(), startEl: this });
        } else if (!this._testActive && this._removeTestEscape) {
            this._removeTestEscape();
            this._removeTestEscape = null;
        }
    }

    _handleTestShow() {
        const mode = this._editConfig?.message?.mode ?? 'text';
        if (mode === 'borg') {
            const borgOpts = borgOptsFromLayers(this._editConfig?.message?.borgLayers);
            window.lcards?.core?.borgAssimilationManager?.assimilate(borgOpts);
            this._testActive = true;
            return;
        }
        const content           = mode === 'card' ? this._parseYamlContent() : null;
        const reconnectedContent = mode === 'card' ? this._parseReconnectedYamlContent() : null;
        const previewConfig = {
            ...this._editConfig,
            content,
            reconnected: {
                ...(this._editConfig?.reconnected ?? {}),
                content: reconnectedContent,
            },
        };
        window.lcards?.connectionOverlay?.showWith(previewConfig);
        this._testActive = true;
    }

    _handleTestHide() {
        const mode = this._editConfig?.message?.mode ?? 'text';
        if (mode === 'borg') {
            window.lcards?.core?.borgAssimilationManager?.deassimilate();
            this._testActive = false;
            return;
        }
        window.lcards?.connectionOverlay?.hide();
        this._testActive = false;
    }

    _handleTestReconnect() {
        const mode = this._editConfig?.message?.mode ?? 'text';
        if (mode === 'borg') {
            window.lcards?.core?.borgAssimilationManager?.deassimilate();
            this._testActive = false;
            return;
        }
        const content          = mode === 'card' ? this._parseYamlContent() : null;
        const reconnectedContent = mode === 'card' ? this._parseReconnectedYamlContent() : null;
        const previewConfig = {
            ...this._editConfig,
            content,
            reconnected: {
                ...(this._editConfig?.reconnected ?? {}),
                content: reconnectedContent,
            },
        };
        window.lcards?.connectionOverlay?.simulateReconnect(previewConfig);
        // _testActive resets via the 'lcards-connection-overlay-dismissed' event listener
    }

    // -------------------------------------------------------------------------
    // Config mutation helpers
    // -------------------------------------------------------------------------

    // Maps _set() dot-notation paths → flat CONN_OVERLAY_* storage key names.
    // Used by field-level dirty tracking so only changed keys get written on save.
    static _PATH_TO_KEY = {
        'enabled':                           CONN_OVERLAY_ENABLED,
        'dismiss':                           CONN_OVERLAY_DISMISS,
        'position':                          CONN_OVERLAY_POSITION,
        'width':                             CONN_OVERLAY_WIDTH,
        'height':                            CONN_OVERLAY_HEIGHT,
        'disconnect_delay_ms':               CONN_OVERLAY_DISCONNECT_DELAY,
        'content':                           CONN_OVERLAY_CONTENT,
        'message.mode':                      CONN_OVERLAY_MSG_MODE,
        'message.text':                      CONN_OVERLAY_MSG_TEXT,
        'message.color':                     CONN_OVERLAY_MSG_COLOR,
        'message.font':                      CONN_OVERLAY_MSG_FONT,
        'message.size':                      CONN_OVERLAY_MSG_SIZE,
        'message.weight':                    CONN_OVERLAY_MSG_WEIGHT,
        'message.transform':                 CONN_OVERLAY_MSG_TRANSFORM,
        'message.borgLayers':                CONN_OVERLAY_BORG_SEM,
        'message.borgLayers.paletteHue':     CONN_OVERLAY_BORG_SEM,
        'message.borgLayers.fontSwap':       CONN_OVERLAY_BORG_SEM,
        'reconnected.enabled':               CONN_OVERLAY_RECON_ENABLED,
        'reconnected.text':                  CONN_OVERLAY_RECON_TEXT,
        'reconnected.color':                 CONN_OVERLAY_RECON_COLOR,
        'reconnected.auto_dismiss_seconds':  CONN_OVERLAY_RECON_DISMISS_SECS,
        'reconnected.font':                  CONN_OVERLAY_RECON_FONT,
        'reconnected.size':                  CONN_OVERLAY_RECON_SIZE,
        'reconnected.weight':                CONN_OVERLAY_RECON_WEIGHT,
        'reconnected.transform':             CONN_OVERLAY_RECON_TRANSFORM,
        'reconnected.content':               CONN_OVERLAY_RECON_CONTENT,
    };

    _set(path, value) {
        const keys = path.split('.');
        const cfg  = JSON.parse(JSON.stringify(this._editConfig ?? this._defaultConfig()));
        let node   = cfg;
        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];
            if (key === '__proto__' || key === 'constructor' || key === 'prototype') return; // never config (prototype pollution)
            if (node[key] == null || typeof node[key] !== 'object') {
                node[key] = {};
            }
            node = node[key];
        }
        const last = keys[keys.length - 1];
        if (last === '__proto__' || last === 'constructor' || last === 'prototype') return;
        node[last] = value;
        this._editConfig = cfg;
        this._isDirty = true;
        // Track which flat storage key is dirty so _buildSparseConfig writes only it.
        const sKey = path.startsWith('layers')
            ? CONN_OVERLAY_SEM
            : (LCARdSConnectivityTab._PATH_TO_KEY[path] ?? null);
        if (sKey) this._dirtyServiceKeys.add(sKey);
    }

    /**
     * Build a sparse config containing only the fields the user explicitly changed.
     * `ConnectionOverlayService.saveConfig()` already skips keys absent from the config,
     * so passing a sparse object means only those keys are written to the target scope.
     */
    _buildSparseConfig(fullConfig, content, reconnectedContent) {
        const dk = this._dirtyServiceKeys;
        const C  = fullConfig;
        const r  = {};

        const topLevel = [
            [CONN_OVERLAY_ENABLED,          'enabled'],
            [CONN_OVERLAY_DISMISS,          'dismiss'],
            [CONN_OVERLAY_POSITION,         'position'],
            [CONN_OVERLAY_WIDTH,            'width'],
            [CONN_OVERLAY_HEIGHT,           'height'],
            [CONN_OVERLAY_DISCONNECT_DELAY, 'disconnect_delay_ms'],
            [CONN_OVERLAY_SEM,              'layers'],
        ];
        for (const [key, field] of topLevel) {
            if (dk.has(key)) r[field] = C[field];
        }
        if (dk.has(CONN_OVERLAY_CONTENT)) r.content = content;

        const msgFields = [
            [CONN_OVERLAY_MSG_MODE,      'mode'],
            [CONN_OVERLAY_MSG_TEXT,      'text'],
            [CONN_OVERLAY_MSG_COLOR,     'color'],
            [CONN_OVERLAY_MSG_FONT,      'font'],
            [CONN_OVERLAY_MSG_SIZE,      'size'],
            [CONN_OVERLAY_MSG_WEIGHT,    'weight'],
            [CONN_OVERLAY_MSG_TRANSFORM, 'transform'],
            [CONN_OVERLAY_BORG_SEM,      'borgLayers'],
        ];
        const dirtyMsg = msgFields.filter(([k]) => dk.has(k));
        if (dirtyMsg.length) {
            r.message = {};
            for (const [, f] of dirtyMsg) r.message[f] = C.message?.[f];
        }

        const reconFields = [
            [CONN_OVERLAY_RECON_ENABLED,      'enabled'],
            [CONN_OVERLAY_RECON_TEXT,         'text'],
            [CONN_OVERLAY_RECON_COLOR,        'color'],
            [CONN_OVERLAY_RECON_DISMISS_SECS, 'auto_dismiss_seconds'],
            [CONN_OVERLAY_RECON_FONT,         'font'],
            [CONN_OVERLAY_RECON_SIZE,         'size'],
            [CONN_OVERLAY_RECON_WEIGHT,       'weight'],
            [CONN_OVERLAY_RECON_TRANSFORM,    'transform'],
        ];
        const dirtyRecon = reconFields.filter(([k]) => dk.has(k));
        if (dirtyRecon.length || dk.has(CONN_OVERLAY_RECON_CONTENT)) {
            r.reconnected = {};
            for (const [, f] of dirtyRecon) r.reconnected[f] = C.reconnected?.[f];
            if (dk.has(CONN_OVERLAY_RECON_CONTENT)) r.reconnected.content = reconnectedContent;
        }

        return r;
    }

    /** Resolve a dot-notation path on _editConfig (e.g. 'message.borgLayers'). */
    _resolvePath(path) {
        return path.split('.').reduce((node, k) => (node == null ? undefined : node[k]), this._editConfig);
    }

    _getLayerPreset(slot, layersPath = 'layers') {
        return this._resolvePath(layersPath)?.[slot]?.preset ?? '__none__';
    }

    _getLayerParam(slot, param, layersPath = 'layers') {
        return this._resolvePath(layersPath)?.[slot]?.[param] ?? '';
    }

    _setLayerPreset(slot, preset, layersPath = 'layers') {
        if (preset === '__none__') {
            this._set(`${layersPath}.${slot}`, null);
        } else {
            const existing = this._resolvePath(layersPath)?.[slot] ?? {};
            if (existing.preset === preset) return;
            // Switching presets keeps the settings the new one also has (the Borg scenes'
            // colours), and drops the rest
            const keys = new Set((this._getSlotPresets(slot).find(p => p.name === preset)?.params_schema ?? []).map(s => s.key));
            const kept = Object.fromEntries(Object.entries(existing).filter(([k, v]) => k !== 'preset' && keys.has(k) && v !== undefined && v !== ''));
            this._set(`${layersPath}.${slot}`, { preset, ...kept });
        }
    }

    _setLayerParam(slot, param, value, layersPath = 'layers') {
        const existing = this._resolvePath(layersPath)?.[slot] ?? {};
        this._set(`${layersPath}.${slot}`, { ...existing, [param]: value });
    }

    // -------------------------------------------------------------------------
    // Scope change
    // -------------------------------------------------------------------------

    async _handleScopeChange(ev) {
        const info      = ev.detail ?? {};
        const newScope  = info.scope ?? 'user';
        this._scopeChosen = true;
        this._scope     = newScope;
        this._scopeInfo = { scope: newScope, userId: info.userId ?? null, deviceId: info.deviceId ?? null, isAdminTarget: info.isAdminTarget ?? false };
        this._isDirty          = false;
        this._dirtyServiceKeys = new Set();
        this._scopedValues = null;
        // Force-reload so this load always wins over any concurrently-running stale
        // load (e.g. from a previous scope tab click that started before this one).
        await this._loadScopedValues(true);
        if (!this.isConnected || !this._scopedValues) return;
        // Guard: if the user made edits while the load was in flight, don't clobber
        // their changes.
        if (this._isDirty) return;
        this._editConfig = this._buildEffectiveConfig();
        const cfg = this._editConfig;
        this._contentYaml = cfg.content ? yaml.dump(cfg.content, { indent: 2 }) : '';
        this._reconnectedContentYaml = cfg.reconnected?.content
            ? yaml.dump(cfg.reconnected.content, { indent: 2 }) : '';
    }

    // -------------------------------------------------------------------------

    render() {
        // Show spinner while loading OR when there is no data yet, rather than falling
        // through to _defaultConfig() and showing wrong values (e.g. enabled=false while
        // storage has enabled=true).
        if (this._loading || (!this._editConfig && !this._error)) {
            return html`<div class="loading">Loading settings…</div>`;
        }

        const cfg                = this._editConfig ?? this._defaultConfig();
        const messageMode        = cfg.message?.mode ?? 'text';
        const reconnectedEnabled = cfg.reconnected?.enabled ?? false;

        // Inline badge/clear helpers — same pattern as lcards-sound-config-tab.
        const sv             = this._scopedValues;
        const scope          = /** @type {'device'|'user'|'global'} */ (this._scope);
        const isAdminTarget  = this._scopeInfo?.isAdminTarget ?? false;
        // hasOverride: this scope has a stored value for key.
        // hasGlobal: global has a stored value (relevant when on user/device tab).
        const hasOverride    = (key) => (sv?.[key]?.[scope] ?? null) !== null;
        const hasGlobal      = (key) => scope !== 'global' && (sv?.[key]?.global ?? null) !== null;
        // Show a badge only when there is an actual stored value to attribute:
        //   • scope has an override → badge shows the scope name
        //   • no scope override but global has a value → badge shows 'global'
        //   • neither set (built-in default) → no badge
        const fieldBadge     = (key) => {
            if (!sv || this._scopedLoading) return nothing;
            if (hasOverride(key)) return originBadge(scope, isAdminTarget);
            if (hasGlobal(key))  return originBadge('global', isAdminTarget);
            return nothing;
        };
        const fieldClearBtn  = (key) => {
            if (!hasOverride(key)) return nothing;
            return html`<ha-icon-button
              .label=${'Clear override'}
              style="--ha-icon-button-size:32px; --mdc-icon-size:18px;"
              @click=${() => this._clearScopedValue(key)}
            ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>`;
        };
        // Convenience: badge + clear for common scope-unaware overlays (no SEM badge).
        const hasScopeData   = CONN_OVERLAY_ALL_KEYS.some(k => hasOverride(k));

        const ctx = { cfg, messageMode, reconnectedEnabled, fieldBadge, fieldClearBtn };
        const tabs = [
            { id: 'overlay',   label: 'Overlay',   icon: 'mdi:monitor-shimmer' },
            { id: 'effects',   label: 'Effects',   icon: 'mdi:layers-triple' },
            { id: 'behaviour', label: 'Behaviour', icon: 'mdi:tune-variant' },
        ];

        return html`
          <div class="studio-layout">

            ${this._error ? html`
              <div class="banner warning">
                <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                ${this._error}
              </div>
            ` : ''}

            ${this._remoteUpdatePending ? html`
              <div class="banner info">
                <ha-icon icon="mdi:information-outline"></ha-icon>
                Settings were updated from another device.
                <ha-button @click=${this._applyRemoteUpdate}>Discard edits &amp; refresh</ha-button>
              </div>
            ` : ''}

          <div class="scrollable-body">

            <!-- ── What it is, the scope, and the master switch ───────── -->
            <lcards-message type="info">
              Shows a full-screen overlay when the browser loses its connection to Home Assistant (useful for kiosks).
              Try it with <em>Simulate disconnect</em> below.
            </lcards-message>

            <div class="head-row">
              <lcards-scope-selector
                .hass=${this.hass}
                showGlobal
                ?disabled=${this._saving || this._loading}
                @scope-changed=${this._handleScopeChange}>
              </lcards-scope-selector>
              <div class="enable-row">
                <ha-switch
                  .checked=${!!cfg.enabled}
                  @change=${(e) => this._set('enabled', e.target.checked)}>
                  Enable connection overlay
                </ha-switch>
                ${fieldBadge(CONN_OVERLAY_ENABLED)}
                ${fieldClearBtn(CONN_OVERLAY_ENABLED)}
              </div>
            </div>

            <ha-tab-group @wa-tab-show=${this._handleSubTabChange}>
              ${tabs.map(t => html`
                <ha-tab-group-tab value=${t.id} ?active=${this._subTab === t.id}>
                  <ha-icon icon=${t.icon}></ha-icon>
                  ${t.label}
                </ha-tab-group-tab>
              `)}
            </ha-tab-group>

            <div class="tab-panel">
              ${this._subTab === 'effects' ? this._renderEffectsTab(ctx)
                : this._subTab === 'behaviour' ? this._renderBehaviourTab(ctx)
                : this._renderOverlayTab(ctx)}
            </div>

          </div>

          ${this._renderActionBar(hasScopeData)}
          </div>
        `;
    }

    /** @param {Event} e */
    _handleSubTabChange(e) {
        const value = /** @type {any} */ (e.target)?.activeTab?.getAttribute('value');
        if (value) this._subTab = value;
    }

    /**
     * Overlay tab: the display style tiles, then that style's settings.
     * @param {any} ctx
     */
    _renderOverlayTab({ cfg, messageMode, reconnectedEnabled, fieldBadge, fieldClearBtn }) {
        // Borg: the scene is a row under the style tiles, in the same section, so picking
        // the style adds a row and moves nothing
        const stored = this._getLayerPreset('canvas', 'message.borgLayers');
        const scene = /** @type {readonly string[]} */ (BORG_SCENE_PRESETS).includes(stored) ? stored : BORG_SCENE_PRESETS[0];
        const style = html`
            <lcards-form-section
              header="Display style"
              icon="mdi:monitor-shimmer"
              description="What shows while the connection is lost."
              ?expanded=${true}
              ?outlined=${true}>
              ${renderPictureTiles({ tiles: MODE_TILES, value: messageMode, label: 'Display style', onPick: (v) => this._set('message.mode', v) })}
              ${messageMode === 'borg' ? html`
                <div class="tile-row-head">
                  <ha-icon icon="mdi:cube-outline"></ha-icon>
                  <span class="tile-row-title">Scene</span>
                  <span class="tile-row-hint">Which assimilation plays. The Borg leave when the connection returns.</span>
                </div>
                ${renderPictureTiles({ tiles: SCENE_TILES, value: scene, label: 'Scene', onPick: (v) => this._setLayerPreset('canvas', v, 'message.borgLayers') })}
              ` : ''}
            </lcards-form-section>`;
        if (messageMode === 'borg') {
            return html`
              ${style}
              ${this._renderSlotPanel('canvas', 'Scene settings', 'mdi:tune-variant', 'message.borgLayers', {
                  only: BORG_SCENE_PRESETS, part: 'params',
                  note: 'The assault and the Queen need a device that draws in 3D (WebGL); without it the tendrils play. Slower devices may need lower settings.' })}
            `;
        }
        return html`
            ${style}

            ${messageMode === 'text' ? html`
              <div class="section-grid">
                <lcards-form-section
                  header="Connection lost"
                  icon="mdi:wifi-off"
                  description="The message while the connection is lost."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._renderTextStyleControls(MSG_KEYS, cfg.message, '#93e1ff', fieldBadge, fieldClearBtn)}
                </lcards-form-section>

                <lcards-form-section
                  header="Connection restored"
                  icon="mdi:wifi-check"
                  description="An optional short message when the connection returns."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._renderReconnectToggle(reconnectedEnabled, fieldBadge, fieldClearBtn)}
                  <div class="${reconnectedEnabled ? '' : 'dimmed'}">
                    ${this._renderTextStyleControls(RECON_KEYS, cfg.reconnected, '#4caf50', fieldBadge, fieldClearBtn)}
                    ${this._renderAutoDismiss(cfg, fieldBadge, fieldClearBtn)}
                  </div>
                </lcards-form-section>
              </div>
            ` : html`
              <div class="section-grid">
                <lcards-form-section
                  header="Connection lost card"
                  icon="mdi:wifi-off"
                  description="Any Home Assistant card shown while the connection is lost."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._contentYamlError ? html`
                    <div class="banner warning">
                      <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                      ${this._contentYamlError}
                    </div>
                  ` : ''}
                  <ha-code-editor
                    .hass=${this.hass}
                    .value=${this._contentYaml}
                    mode="yaml"
                    @value-changed=${(e) => { this._contentYaml = e.detail.value; this._contentYamlError = null; this._isDirty = true; this._dirtyServiceKeys.add(CONN_OVERLAY_CONTENT); }}>
                  </ha-code-editor>
                  ${CARD_YAML_HINT}
                  <div class="field-grid card-size">
                    <lcards-position-picker
                      .value=${cfg.position ?? 'center'}
                      .label=${'Position'}
                      .helper=${'Where the card sits on the screen'}
                      @value-changed=${(e) => this._set('position', e.detail.value)}>
                    </lcards-position-picker>
                    <div class="size-fields">
                      <ha-selector
                        .hass=${this.hass}
                        .required=${false}
                        .label=${'Width'}
                        .helper=${'CSS width: 400px, 40vw, auto'}
                        .selector=${{ text: {} }}
                        .value=${cfg.width ?? 'auto'}
                        @value-changed=${(e) => this._set('width', e.detail.value)}>
                      </ha-selector>
                      <ha-selector
                        .hass=${this.hass}
                        .required=${false}
                        .label=${'Height'}
                        .helper=${'CSS height: 300px, 30vh, auto'}
                        .selector=${{ text: {} }}
                        .value=${cfg.height ?? 'auto'}
                        @value-changed=${(e) => this._set('height', e.detail.value)}>
                      </ha-selector>
                      <div class="hint">Layout cards (grids, stacks) may need a size here.</div>
                    </div>
                  </div>
                </lcards-form-section>

                <lcards-form-section
                  header="Connection restored card"
                  icon="mdi:wifi-check"
                  description="An optional card shown briefly when the connection returns. Left empty, the Simple text style's restored message shows instead."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._renderReconnectToggle(reconnectedEnabled, fieldBadge, fieldClearBtn)}
                  <div class="${reconnectedEnabled ? '' : 'dimmed'}">
                    ${this._reconnectedContentYamlError ? html`
                      <div class="banner warning">
                        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                        ${this._reconnectedContentYamlError}
                      </div>
                    ` : ''}
                    <ha-code-editor
                      .hass=${this.hass}
                      .value=${this._reconnectedContentYaml}
                      mode="yaml"
                      @value-changed=${(e) => { this._reconnectedContentYaml = e.detail.value; this._reconnectedContentYamlError = null; this._isDirty = true; this._dirtyServiceKeys.add(CONN_OVERLAY_RECON_CONTENT); }}>
                    </ha-code-editor>
                    ${CARD_YAML_HINT}
                    ${this._renderAutoDismiss(cfg, fieldBadge, fieldClearBtn)}
                  </div>
                </lcards-form-section>
              </div>
            `}
        `;
    }

    /**
     * Effects tab: the screen effect layers (or, in Borg style, the assimilation's look).
     * @param {any} ctx
     */
    _renderEffectsTab({ messageMode }) {
        if (messageMode === 'borg') {
            return html`
              <div class="section-grid">
                ${this._renderSlotPanel('backdrop', 'Backdrop filter', 'mdi:image-filter-center-focus', 'message.borgLayers')}
                ${this._renderSlotPanel('color',    'Colour overlay',  'mdi:palette',                   'message.borgLayers')}
                <lcards-form-section
                  header="Palette and font"
                  icon="mdi:palette-swatch"
                  description="How the dashboard itself changes while it is assimilated."
                  ?expanded=${true}
                  ?outlined=${true}>
                  <ha-selector
                    .hass=${this.hass}
                    .required=${false}
                    .label=${'Palette hue (degrees)'}
                    .helper=${'The colours shift toward this hue. 0 red · 60 yellow · 110 Borg green (default) · 180 cyan · 240 blue · 300 magenta'}
                    .selector=${{ number: { min: 0, max: 359, step: 1, mode: 'slider' } }}
                    .value=${this._editConfig?.message?.borgLayers?.paletteHue ?? 110}
                    @value-changed=${(e) => this._set('message.borgLayers.paletteHue', e.detail.value)}>
                  </ha-selector>
                  <div class="switch-field">
                    <ha-switch
                      .checked=${this._editConfig?.message?.borgLayers?.fontSwap ?? true}
                      @change=${(e) => this._set('message.borgLayers.fontSwap', e.target.checked)}>
                      Borg font
                    </ha-switch>
                    <div class="hint">The dashboard's text turns to the Borg typeface; off keeps the font and plays the rest</div>
                  </div>
                </lcards-form-section>
              </div>
            `;
        }
        return html`
          <lcards-message type="info">
            Full-screen effects behind and over the message while the connection is lost. Set a layer to None to leave it out.
          </lcards-message>
          <div class="section-grid">
            ${this._renderSlotPanel('canvas',   'Canvas effect',   'mdi:image-multiple')}
            ${this._renderSlotPanel('color',    'Colour overlay',  'mdi:palette')}
            ${this._renderSlotPanel('backdrop', 'Backdrop filter', 'mdi:blur')}
          </div>
        `;
    }

    /**
     * Behaviour tab: dismissing, the delay before it shows.
     * @param {any} ctx
     */
    _renderBehaviourTab({ cfg, fieldBadge, fieldClearBtn }) {
        return html`
          <lcards-form-section
            header="Behaviour"
            icon="mdi:tune-variant"
            description="When the overlay shows, and whether it can be put away."
            ?expanded=${true}
            ?outlined=${true}>
            <div class="field-grid">
              <div class="control-row">
                <ha-selector
                  .hass=${this.hass}
                  .required=${false}
                  .label=${'Disconnect tolerance'}
                  .helper=${'Wait this long after a disconnect before showing it. 2000 to 5000 on phones or unsteady connections avoids false alarms.'}
                  .selector=${{ number: { min: 0, max: 30000, step: 500, mode: 'box', unit_of_measurement: 'ms' } }}
                  .value=${cfg.disconnect_delay_ms ?? 2500}
                  @value-changed=${(e) => this._set('disconnect_delay_ms', e.detail.value)}>
                </ha-selector>
                ${fieldBadge(CONN_OVERLAY_DISCONNECT_DELAY)}
                ${fieldClearBtn(CONN_OVERLAY_DISCONNECT_DELAY)}
              </div>
              ${whenHolds(DISMISS_APPLIES, (k) => cfg.message?.[k]) ? html`<div class="switch-field">
                <div class="switch-line">
                  <ha-switch
                    .checked=${cfg.dismiss !== false}
                    @change=${(e) => this._set('dismiss', e.target.checked)}>
                    Allow user to dismiss
                  </ha-switch>
                  ${fieldBadge(CONN_OVERLAY_DISMISS)}
                  ${fieldClearBtn(CONN_OVERLAY_DISMISS)}
                </div>
                <div class="hint">A tap on the overlay puts it away until the next disconnect</div>
              </div>` : html`<div class="switch-field">
                <ha-switch disabled>Allow user to dismiss</ha-switch>
                <div class="hint">Not in the Borg style: a tap ends the intro, and the assimilation stays until the connection returns.</div>
              </div>`}
            </div>
          </lcards-form-section>
        `;
    }

    /**
     * The "show a reconnect message" switch of both styles, in its section's header, so the
     * restored section's fields line up with the lost section's
     */
    _renderReconnectToggle(reconnectedEnabled, fieldBadge, fieldClearBtn) {
        return html`
          <div class="header-switch" slot="header-icons" @click=${(e) => e.stopPropagation()}>
            ${fieldBadge(CONN_OVERLAY_RECON_ENABLED)}
            ${fieldClearBtn(CONN_OVERLAY_RECON_ENABLED)}
            <ha-switch
              .checked=${reconnectedEnabled}
              title="Show when the connection returns"
              @change=${(e) => this._set('reconnected.enabled', e.target.checked)}>
              Show
            </ha-switch>
          </div>
        `;
    }

    /** How long the reconnect message stays */
    _renderAutoDismiss(cfg, fieldBadge, fieldClearBtn) {
        return html`
          <div class="control-row">
            <ha-selector
              .hass=${this.hass}
              .required=${false}
              .label=${'Auto-dismiss after (seconds)'}
              .helper=${'It clears by itself after this many seconds'}
              .selector=${{ number: { min: 1, max: 30, step: 1, mode: 'box' } }}
              .value=${cfg.reconnected?.auto_dismiss_seconds ?? 3}
              @value-changed=${(e) => this._set('reconnected.auto_dismiss_seconds', e.detail.value)}>
            </ha-selector>
            ${fieldBadge(CONN_OVERLAY_RECON_DISMISS_SECS)}
            ${fieldClearBtn(CONN_OVERLAY_RECON_DISMISS_SECS)}
          </div>
        `;
    }

    /**
     * The bar at the bottom: try it, save it; the rarer actions in a menu.
     * @param {boolean} hasScopeData
     */
    _renderActionBar(hasScopeData) {
        const scope = this._scopeInfo.scope;
        return html`
          <div class="action-bar">
            <div class="bar-group">
              <ha-button appearance="outlined" ?disabled=${this._testActive} @click=${this._handleTestShow}>
                <ha-icon slot="start" icon="mdi:wifi-off"></ha-icon>
                Simulate disconnect
              </ha-button>
              <ha-button appearance="outlined" @click=${this._handleTestReconnect}>
                <ha-icon slot="start" icon="mdi:wifi"></ha-icon>
                Simulate reconnect
              </ha-button>
              <ha-button appearance="plain" @click=${this._handleTestHide}>
                <ha-icon slot="start" icon="mdi:close-circle-outline"></ha-icon>
                Clear test
              </ha-button>
            </div>
            <div class="bar-group">
              ${this._isDirty ? html`<span class="unsaved">Unsaved changes</span>` : ''}
              <ha-button appearance="plain" ?disabled=${this._saving || !this._isDirty} @click=${this._discardChanges}>
                Discard
              </ha-button>
              <ha-button variant="brand" ?disabled=${this._saving || !this._isDirty} @click=${this._saveConfig}>
                ${this._saving ? 'Saving…' : `Save (${scope})`}
              </ha-button>
              <ha-dropdown placement="top-end" @wa-select=${(e) => this._onBarMenu(e.detail?.item?.value, hasScopeData)}>
                <ha-icon-button slot="trigger" .label=${'More actions'}>
                  <ha-icon icon="mdi:dots-vertical"></ha-icon>
                </ha-icon-button>
                <ha-dropdown-item value="push" ?disabled=${this._saving || this._reloadSent === 'config'}>
                  <ha-icon slot="icon" icon=${this._reloadSent === 'config' ? 'mdi:check' : 'mdi:refresh-auto'}></ha-icon>
                  ${this._reloadSent === 'config' ? 'Sent' : 'Push the saved settings to every browser'}
                </ha-dropdown-item>
                <ha-dropdown-item value="reload" ?disabled=${this._saving || this._reloadSent === 'pages'}>
                  <ha-icon slot="icon" icon=${this._reloadSent === 'pages' ? 'mdi:check' : 'mdi:reload-alert'}></ha-icon>
                  ${this._reloadSent === 'pages' ? 'Sent' : 'Reload every browser'}
                </ha-dropdown-item>
                <div class="menu-sep" role="separator"></div>
                <ha-dropdown-item value="reset" variant="danger" ?disabled=${this._saving || !hasScopeData}>
                  <ha-icon slot="icon" icon="mdi:delete-sweep-outline"></ha-icon>
                  Reset ${scope} settings
                </ha-dropdown-item>
              </ha-dropdown>
            </div>
          </div>
        `;
    }

    /**
     * @param {string | undefined} value
     * @param {boolean} hasScopeData
     */
    async _onBarMenu(value, hasScopeData) {
        if (value === 'push') this._reloadAllDevices();
        else if (value === 'reload') this._reloadAllPages();
        else if (value === 'reset' && hasScopeData) {
            const scope = this._scopeInfo.scope;
            const ok = await showConfirmDeleteDialog({
                title: `Reset ${scope} settings?`,
                message: `This removes every connection overlay setting stored for ${scope}; each falls back to the scope below it.`,
                confirmText: 'Reset',
            });
            if (ok) this._resetScope();
        }
    }

    _getSlotPresets(slot) {
        return (window.lcards?.screenEffect?.catalog() ?? []).filter(p => p.slot === slot);
    }

    /**
     * One layer's panel: its preset and the preset's settings.
     * @param {string} slot
     * @param {string} label
     * @param {string} slotIcon
     * @param {string} [layersPath]
     * @param {Object} [o]
     * @param {readonly string[]} [o.only] - the presets to choose from, in this order, the first when none is stored (no "None")
     * @param {string} [o.presetLabel] - the dropdown's label
     * @param {string} [o.note] - a line above the dropdown
     * @param {readonly import('./connectivity-tiles.js').PictureTile[]} [o.tiles] - picture tiles in place of the dropdown (one per preset of `only`)
     * @param {'preset' | 'params'} [o.part] - only the preset picker, or only the preset's settings (two sections)
     * @param {string} [o.description] - the section's description line
     */
    _renderSlotPanel(slot, label, slotIcon, layersPath = 'layers', { only, presetLabel = 'Effect preset', note, tiles, part, description } = {}) {
        const all          = this._getSlotPresets(slot);
        const presets      = only ? only.map(name => all.find(p => p.name === name)).filter(Boolean) : all;
        const stored       = this._getLayerPreset(slot, layersPath);
        const activePreset = only && !only.includes(stored) ? only[0] : stored;
        const presetDef    = presets.find(p => p.name === activePreset);

        const options = [
            ...(only ? [] : [{ value: '__none__', label: 'None (disabled)' }]),
            ...presets.map(p => ({ value: p.name, label: p.label ?? p.name })),
        ];

        return html`
          <lcards-form-section
            header=${label}
            icon=${slotIcon}
            description=${description ?? nothing}
            ?expanded=${!!activePreset && activePreset !== '__none__'}
            ?outlined=${true}>
            ${note ? html`<lcards-message type="info">${note}</lcards-message>` : ''}
            ${part === 'params' ? '' : tiles ? renderPictureTiles({ tiles, value: activePreset, label, onPick: (v) => this._setLayerPreset(slot, v, layersPath) }) : keyed(activePreset, html`
              <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${presetLabel}
                .selector=${{ select: { mode: 'dropdown', options }}}
                .value=${activePreset}
                @value-changed=${(e) => this._setLayerPreset(slot, e.detail.value, layersPath)}>
              </ha-selector>
            `)}

            ${part !== 'preset' && presetDef?.params_schema?.length ? this._renderParams(slot, presetDef, layersPath) : ''}

          </lcards-form-section>
        `;
    }

    /**
     * A preset's settings: in titled groups when its specs name one (the Borg scenes), each
     * group a nested section whose fields sit two to a row, a switch across the row.
     * @param {string} slot
     * @param {any} presetDef
     * @param {string} layersPath
     */
    _renderParams(slot, presetDef, layersPath) {
        const specs = visibleParamSpecs(presetDef.params_schema, (k) => { const v = this._getLayerParam(slot, k, layersPath); return v === '' ? presetDef.defaults?.[k] : v; });
        const field = (/** @type {any} */ spec) => html`
          <div class="param ${spec.wide ? 'wide' : ''}">
            ${this._renderParamField({
                spec,
                value:    this._getLayerParam(slot, spec.key, layersPath),
                fallback: presetDef.defaults?.[spec.key] ?? spec.placeholder,
                onChange: (val) => this._setLayerParam(slot, spec.key, val, layersPath),
            })}
          </div>`;
        if (!specs.some((s) => s.group)) return html`<div class="field-grid params">${specs.map(field)}</div>`;
        return html`
          <div class="param-groups">
            ${PARAM_GROUPS.filter((g) => specs.some((s) => s.group === g.id)).map((g) => html`
              <lcards-form-section
                header=${g.label}
                icon=${g.icon}
                ?expanded=${true}
                ?outlined=${true}
                ?nested=${true}>
                <div class="group-grid">
                  ${specs.filter((s) => s.group === g.id).map(field)}
                </div>
              </lcards-form-section>
            `)}
          </div>
        `;
    }

    _renderParamField({ spec, value, fallback, onChange }) {
        // Unset reads as '' (_getLayerParam): the field shows the default then
        const set = value !== undefined && value !== null && value !== '';
        if (spec.type === 'number') {
            const numVal = typeof value    === 'number' ? value
                         : typeof fallback === 'number' ? fallback
                         : (spec.min ?? 0);
            return html`
              <ha-selector
                .hass=${this.hass}
                .required=${false}
                .label=${spec.label}
                .helper=${spec.helper ?? ''}
                .selector=${{ number: {
                    min: spec.min ?? 0, max: spec.max ?? 1,
                    step: spec.step ?? 0.1, mode: 'slider',
                }}}
                .value=${numVal}
                @value-changed=${(e) => onChange(e.detail.value)}>
              </ha-selector>
            `;
        }
        if (spec.type === 'boolean') {
            // the switch next to its label, not at the far end of the row
            return html`
            <div class="switch-field">
                <ha-switch
                    .checked=${typeof value === 'boolean' ? value : fallback !== false}
                    @change=${(e) => onChange(e.target.checked)}>
                    ${spec.label}
                </ha-switch>
                ${spec.helper ? html`<div class="hint">${spec.helper}</div>` : ''}
            </div>
            `;
        }
        if (spec.type === 'select') {
            return html`
            <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${spec.label}
                .helper=${spec.helper ?? ''}
                .selector=${{ select: { mode: 'dropdown', options: spec.options ?? [] } }}
                .value=${set ? value : (fallback ?? '')}
                @value-changed=${(e) => onChange(e.detail.value || undefined)}>
            </ha-selector>
            `;
        }
        const strVal = set ? String(value)
                     : (fallback != null && fallback !== undefined) ? String(fallback)
                     : '';
        if (spec.type === 'model') {
            return renderModelParamField({ hass: this.hass, spec, value: strVal, onChange });
        }
        if (spec.type === 'color-text') {
            return html`
              <div class="color-field">
                <div class="field-label">${spec.label}</div>
                <lcards-color-picker
                  .hass=${this.hass}
                  .value=${strVal}
                  .showPreview=${false}
                  @value-changed=${(e) => onChange(e.detail.value || undefined)}>
                </lcards-color-picker>
                ${spec.helper ? html`
                  <div style="font-size: var(--ha-font-size-s);color:var(--secondary-text-color);margin-top:2px;">
                    ${spec.helper}
                  </div>` : ''}
              </div>
            `;
        }
        return html`
          <ha-selector
            .hass=${this.hass}
            .required=${false}
            .label=${spec.label}
            .helper=${spec.helper ?? (spec.placeholder ? `e.g. ${spec.placeholder}` : '')}
            .selector=${{ text: {} }}
            .value=${strVal}
            @value-changed=${(e) => onChange(e.detail.value || undefined)}>
          </ha-selector>
        `;
    }

    // -------------------------------------------------------------------------
    // Text style controls helper
    // -------------------------------------------------------------------------

    /**
     * Render text + colour + full typography controls for a given config sub-path.
     * @param {Object} keyMap       - Flat storage key constants for each field (MSG_KEYS or RECON_KEYS).
     * @param {Object} textCfg     - The resolved sub-config object.
     * @param {string} defaultColor - Fallback colour swatch.
     * @param {Function} fieldBadge     - Inline badge helper from render().
     * @param {Function} fieldClearBtn  - Inline clear-button helper from render().
     */
    _renderTextStyleControls(keyMap, textCfg, defaultColor = '#93e1ff', fieldBadge, fieldClearBtn) {
        const prefix = keyMap === MSG_KEYS ? 'message' : 'reconnected';
        return html`
          <div class="control-row">
            <ha-selector
              .hass=${this.hass}
              .required=${false}
              .label=${'Message text'}
              .selector=${{ text: {} }}
              .value=${textCfg?.text ?? ''}
              @value-changed=${(e) => this._set(`${prefix}.text`, e.detail.value)}>
            </ha-selector>
            ${fieldBadge(keyMap.text)}
            ${fieldClearBtn(keyMap.text)}
          </div>
          <div class="color-field">
            <div class="field-label-row">
              <div class="field-label">Text colour</div>
              ${fieldBadge(keyMap.color)}
              ${fieldClearBtn(keyMap.color)}
            </div>
            <lcards-color-picker
              .hass=${this.hass}
              .value=${textCfg?.color ?? defaultColor}
              .showPreview=${false}
              @value-changed=${(e) => this._set(`${prefix}.color`, e.detail.value)}>
            </lcards-color-picker>
          </div>
          <div class="font-field">
            <lcards-font-selector
              .hass=${this.hass}
              label="Font"
              .value=${textCfg?.font ?? 'Antonio'}
              .showPreview=${true}
              @value-changed=${(e) => this._set(`${prefix}.font`, e.detail.value)}>
            </lcards-font-selector>
            <div class="field-badge-row">
              ${fieldBadge(keyMap.font)}
              ${fieldClearBtn(keyMap.font)}
            </div>
          </div>
          <div class="typo-row">
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .required=${false}
                .label=${'Size'}
                .selector=${{ number: { min: 1, max: 200, step: 1, mode: 'box', unit_of_measurement: 'px' } }}
                .value=${textCfg?.size ?? 26}
                @value-changed=${(e) => this._set(`${prefix}.size`, e.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${fieldBadge(keyMap.size)}
                ${fieldClearBtn(keyMap.size)}
              </div>
            </div>
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${'Weight'}
                .selector=${{ select: { mode: 'dropdown', custom_value: true, options: WEIGHT_OPTIONS } }}
                .value=${textCfg?.weight ?? '400'}
                @value-changed=${(e) => this._set(`${prefix}.weight`, e.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${fieldBadge(keyMap.weight)}
                ${fieldClearBtn(keyMap.weight)}
              </div>
            </div>
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${'Transform'}
                .selector=${{ select: { mode: 'dropdown', options: TRANSFORM_OPTIONS } }}
                .value=${textCfg?.transform ?? 'uppercase'}
                @value-changed=${(e) => this._set(`${prefix}.transform`, e.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${fieldBadge(keyMap.transform)}
                ${fieldClearBtn(keyMap.transform)}
              </div>
            </div>
          </div>
        `;
    }

    // -------------------------------------------------------------------------
    // Styles
    // -------------------------------------------------------------------------

    static get styles() {
        return [surfaceStyles, pictureTileStyles, css`
            :host {
                flex: 1;
                display: flex;
                flex-direction: column;
                min-height: 0;
                overflow: hidden;
            }



            /* Re-establish spacing between form sections nested inside a parent section. */
            lcards-form-section lcards-form-section {
                --lcards-section-spacing: 12px;
            }

            .banner {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px 16px;
                border-radius: var(--ha-border-radius-md);
                font-size: 0.9em;
            }

            .dimmed {
                opacity: 0.5;
                pointer-events: none;
            }

            .control-row {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }
            .control-row:last-child { border-bottom: none; }
            .control-row ha-selector { flex: 1; }

            /* The scope chips and the master switch, side by side when there is room */
            .head-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: var(--ha-space-2) var(--ha-space-6);
            }
            .head-row lcards-scope-selector { flex: 0 1 auto; }
            .enable-row {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
                min-height: 40px;
            }

            /* The scene row under the style tiles */
            .tile-row-head {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: var(--ha-space-2);
                margin: var(--ha-space-4) 0 var(--ha-space-2);
                padding-top: var(--ha-space-3);
                border-top: var(--ha-border-width-sm) solid var(--divider-color);
            }
            .tile-row-head ha-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }
            .tile-row-title { font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); }
            .tile-row-hint { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }

            /* A switch in a section header */
            .header-switch {
                display: flex;
                align-items: center;
                gap: var(--ha-space-1);
                margin-inline-end: var(--ha-space-2);
            }

            /* A preset's settings in titled groups: fields two to a row, a switch across it */
            .param-groups {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
                margin-top: var(--ha-space-3);
            }
            .group-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
                gap: var(--ha-space-3) var(--ha-space-6);
                align-items: start;
            }
            .switch-field {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-1);
                padding: var(--ha-space-2) 0;
            }
            .switch-field .hint { padding: 0; }
            .switch-line { display: flex; align-items: center; gap: var(--ha-space-2); }
            .group-grid .param.wide { grid-column: 1 / -1; }
            .field-grid.params { row-gap: var(--ha-space-3); }
            /* wrapped onto a second line, Save stays on the right */
            .action-bar .bar-group:last-child { margin-inline-start: auto; }
            .header-switch ha-switch { margin-inline-end: var(--ha-space-2); }

            ha-tab-group { display: block; }
            ha-tab-group-tab ha-icon { --mdc-icon-size: 18px; margin-inline-end: var(--ha-space-1); }
            .tab-panel {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
            }
            .tab-panel > lcards-form-section,
            .section-grid > lcards-form-section {
                --lcards-section-spacing: 0;
            }

            /* Sections side by side on a wide panel, one column when narrow */
            .section-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 460px), 1fr));
                gap: var(--ha-space-3);
                align-items: start;
            }
            /* Fields two (or more) to a row on a wide panel */
            .field-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
                column-gap: var(--ha-space-4);
                align-items: start;
            }
            .field-grid.params { margin-top: var(--ha-space-2); }
            .field-grid.card-size { margin-top: var(--ha-space-3); }
            .size-fields {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-2);
            }
            .hint {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                padding: var(--ha-space-2) 0;
            }

            /* The bar at the bottom: stays in view while the settings scroll */
            .action-bar {
                display: flex;
                flex-wrap: wrap;
                justify-content: space-between;
                align-items: center;
                gap: var(--ha-space-2);
                padding: var(--ha-space-2) var(--ha-space-4);
                border-top: var(--ha-border-width-sm) solid var(--divider-color);
                background: var(--card-background-color, var(--primary-background-color));
            }
            .bar-group {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: var(--ha-space-2);
            }
            .unsaved {
                font-size: var(--ha-font-size-s);
                color: var(--warning-color);
            }
            .menu-sep {
                height: var(--ha-border-width-sm);
                margin: var(--ha-space-1) 0;
                background: var(--divider-color);
            }

            .loading {
                padding: 2rem;
                text-align: center;
                color: var(--secondary-text-color);
            }

            ha-code-editor {
                display: block;
                border-radius: 6px;
                overflow: hidden;
            }

            .color-field {
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }
            .color-field:last-child { border-bottom: none; }

            .font-field {
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }

            .typo-row {
                display: grid;
                grid-template-columns: 1fr 1fr 1fr;
                gap: 8px;
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }
            .typo-row:last-child { border-bottom: none; }

            .field-label {
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                color: var(--secondary-text-color);
                margin-bottom: 4px;
                padding: 0 2px;
            }

            /* Label row: label text + scope badge + clear button inline */
            .field-label-row {
                display: flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
                margin-bottom: 4px;
                padding: 0 2px;
            }
            .field-label-row .field-label {
                margin-bottom: 0;
            }

            /* Badge + clear button row beneath a standalone control (font, typo cells) */
            .field-badge-row {
                display: flex;
                align-items: center;
                gap: 4px;
                min-height: 20px;
                margin-top: 2px;
                padding: 0 2px;
            }

            /* Wrapper for each cell in the 2×2 typography grid */
            .typo-cell {
                display: flex;
                flex-direction: column;
            }
        `];
    }
}

if (!customElements.get('lcards-connectivity-tab')) {
    customElements.define('lcards-connectivity-tab', LCARdSConnectivityTab);
}
