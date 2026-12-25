/**
 * @fileoverview LCARdS Weather sources tab (LCARdS Config > Weather sources).
 *
 * Where an administrator decides which weather layers the household uses. Every
 * layer is off on a new installation, and nothing is ever fetched for a layer
 * that is not enabled.
 *
 * - Layers: one row per catalogue layer with its switch, the source in use (a
 *   picker where a layer has several; opt-in sources are marked), how much
 *   history is kept, when it was last and will next be fetched, what the cache
 *   holds, its last error, and Refresh and Clear.
 * - Sources: one card per provider with its credit; a key field where the
 *   source needs the user's own key. A key is never sent back to a browser:
 *   the page only knows that one is stored.
 * - Cache: the size cap and what is used; Clear all.
 * - Credits: the full credit of every enabled source, which the source tags on
 *   a card point to.
 *
 * It reads `lcards/weather/catalogue`, `status` and (administrators)
 * `settings/get`, and reads again when the integration says a frame was stored
 * or the settings changed (WeatherLayerService.listen). Others see it read-only.
 *
 * @element lcards-weather-sources-tab
 */
import { LitElement, html, css, nothing } from 'lit';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { surfaceStyles } from '../../editor/base/surface-styles.js';
import { showConfirmDeleteDialog } from '../../views/layout-edit-dialogs.js';
import '../../editor/components/shared/lcards-form-section.js';
import '../../editor/components/shared/lcards-message.js';

/** How much history a layer may keep (the catalogue's own value is offered first) */
const HISTORY_CHOICES = [['PT3H', '3 hours'], ['PT12H', '12 hours'], ['P1D', '1 day'], ['P3D', '3 days'], ['P7D', '7 days']];
const MB = 1024 * 1024;

/** `PT3H` as words @param {string | undefined} iso @returns {string} */
function durationText(iso) {
    const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(iso ?? '');
    if (!m) return iso ?? '-';
    const parts = [[m[1], 'day'], [m[2], 'hour'], [m[3], 'minute']].filter(([n]) => n).map(([n, word]) => `${n} ${word}${n === '1' ? '' : 's'}`);
    return parts.join(' ') || '-';
}

/** @param {number} bytes */
const sizeText = (bytes) => (bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : bytes > 0 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : '0 KB');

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
            _keyDraft: { type: Object, state: true }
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
        /** @type {(() => void) | null} */
        this._stop = null;
        this._reading = false;
        this._again = false;
    }

    get _admin() { return this.hass?.user?.is_admin === true; }
    get _service() { return window.lcards?.core?.weatherLayerService ?? null; }

    connectedCallback() {
        super.connectedCallback();
        this._stop = this._service?.listen(() => this._read()) ?? null;
        this._read();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._stop?.();
        this._stop = null;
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
        if (!this.hass?.connection || !this._service?.available) return;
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
            this._loaded = true;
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
        try {
            this._settings = await this._send({ type: 'lcards/weather/settings/set', changes });
        } catch (error) {
            this._error = `That could not be saved: ${/** @type {any} */ (error)?.message ?? error}`;
        }
        this._busy = '';
        await this._read();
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
        const anyEnabled = layers.some(([, l]) => l.enabled);
        return html`
            <div class="studio-layout"><div class="scrollable-body">
                ${admin ? nothing : html`<lcards-message type="info" message="Only an administrator can change weather sources."></lcards-message>`}
                ${this._error ? html`<lcards-message type="error" .message=${this._error}></lcards-message>` : nothing}
                ${anyEnabled ? nothing : html`<lcards-message type="info" message="No weather layer is enabled yet. Switch on the layers your dashboards use; nothing is fetched for a layer that is off."></lcards-message>`}
                ${this._renderLayers(layers, admin)}
                ${this._renderSources(admin)}
                ${this._renderCache(admin)}
                ${this._renderCredits(layers)}
            </div></div>
        `;
    }

    /** @param {[string, any][]} layers @param {boolean} admin */
    _renderLayers(layers, admin) {
        return html`
            <lcards-form-section header="Layers" icon="mdi:layers-outline"
                description="Each layer is fetched on your Home Assistant server while a display shows it, and shared by every display from there."
                ?expanded=${true} ?outlined=${true}>
                <div class="layers">
                    ${layers.map(([id, layer]) => this._renderLayer(id, layer, admin))}
                </div>
            </lcards-form-section>
        `;
    }

    /** @param {string} id @param {any} layer @param {boolean} admin */
    _renderLayer(id, layer, admin) {
        const status = this._status?.layers?.[id] ?? {};
        const entry = this._settings?.layers?.[id] ?? {};
        const sources = layer.sources ?? [];
        const feed = sources.find((/** @type {any} */ f) => f.source === layer.source) ?? sources[0] ?? {};
        const sourceName = (/** @type {string} */ sid) => this._catalogue?.sources?.[sid]?.name ?? sid;
        const history = entry.history ?? feed.history;
        const choices = [[feed.history, `${durationText(feed.history)} (default)`], ...HISTORY_CHOICES.filter(([value]) => value !== feed.history)];
        const facts = [
            layer.kind === 'field' ? 'Field' : 'Overlay',
            `every ${durationText(feed.time?.step)}`,
            ...(layer.enabled ? [
                status.in_use ? 'in use' : 'not shown by any display',
                `last fetched ${whenText(status.last_fetch)}`,
                ...(status.in_use ? [`next ${whenText(status.next_fetch)}`] : []),
                `${status.frames ?? 0} pictures, ${sizeText(status.bytes ?? 0)}`,
            ] : []),
        ];
        return html`
            <div class="layer" data-layer=${id}>
                <ha-switch .checked=${!!layer.enabled} ?disabled=${!admin || this._busy === `enable:${id}`}
                    @change=${(/** @type {any} */ e) => this._set({ layers: { [id]: { enabled: e.target.checked } } }, `enable:${id}`)}>
                    <span class="name">${layer.name}</span>
                </ha-switch>
                <div class="facts"><code>${id}</code> · ${facts.join(' · ')}</div>
                ${layer.available ? nothing : html`<lcards-message type="warning" .message=${`${sourceName(layer.source)} needs a key. Add it under Sources below.`}></lcards-message>`}
                ${status.error ? html`<lcards-message type="warning" .message=${`Last fetch failed (${whenText(status.error_at)}): ${status.error}`}></lcards-message>` : nothing}
                ${layer.enabled || sources.length > 1 ? html`
                    <div class="controls">
                        ${sources.length > 1 ? html`
                            <ha-selector .hass=${this.hass} .label=${'Source'} .value=${layer.source} ?disabled=${!admin}
                                .selector=${{ select: { mode: 'dropdown', options: sources.map((/** @type {any} */ f) => ({ value: f.source, label: `${sourceName(f.source)}${f.opt_in ? ' (optional)' : ''}` })) } }}
                                @value-changed=${(/** @type {CustomEvent} */ e) => { if (e.detail.value && e.detail.value !== layer.source) this._set({ layers: { [id]: { source: e.detail.value } } }); }}>
                            </ha-selector>` : nothing}
                        ${layer.enabled && feed.time?.mode !== 'forecast' ? html`
                            <ha-selector .hass=${this.hass} .label=${'History kept'} .value=${history} ?disabled=${!admin}
                                .selector=${{ select: { mode: 'dropdown', options: choices.map(([value, label]) => ({ value, label })) } }}
                                @value-changed=${(/** @type {CustomEvent} */ e) => { if (e.detail.value && e.detail.value !== history) this._set({ layers: { [id]: { history: e.detail.value === feed.history ? null : e.detail.value } } }); }}>
                            </ha-selector>` : nothing}
                        ${layer.enabled && admin ? html`
                            <div class="actions">
                                <ha-button appearance="plain" ?loading=${this._busy === `refresh:${id}`} @click=${() => this._run('refresh', id)}>Refresh</ha-button>
                                <ha-button appearance="plain" ?loading=${this._busy === `clear:${id}`} ?disabled=${!status.frames} @click=${() => this._run('clear', id)}>Clear</ha-button>
                            </div>` : nothing}
                    </div>` : nothing}
            </div>
        `;
    }

    /** @param {boolean} admin */
    _renderSources(admin) {
        const sources = /** @type {[string, any][]} */ (Object.entries(this._catalogue?.sources ?? {}));
        return html`
            <lcards-form-section header="Sources" icon="mdi:satellite-uplink"
                description="The providers the layers come from. LCARdS asks each one only for the layers you enabled."
                ?expanded=${false} ?outlined=${true}>
                ${sources.map(([id, source]) => html`
                    <div class="source" data-source=${id}>
                        <span class="name">${source.name}</span>
                        <span>${source.credit}</span>
                        ${source.url ? html`<a href=${source.url} target="_blank" rel="noopener noreferrer">${source.url}</a>` : nothing}
                        ${source.requires_key ? this._renderKey(id, admin) : nothing}
                    </div>
                `)}
            </lcards-form-section>
        `;
    }

    /** @param {string} id @param {boolean} admin */
    _renderKey(id, admin) {
        const has = !!this._settings?.keys?.[id]?.has_key;
        if (!admin) return html`<span class="hint">${has ? 'A key is stored.' : 'No key is stored.'}</span>`;
        const draft = this._keyDraft[id];
        if (has && draft === undefined) {
            return html`
                <div class="key-row">
                    <span>A key is stored. It is never shown again.</span>
                    <ha-button appearance="plain" @click=${() => { this._keyDraft = { ...this._keyDraft, [id]: '' }; }}>Replace</ha-button>
                    <ha-button appearance="plain" variant="danger" @click=${() => this._set({ keys: { [id]: null } })}>Remove</ha-button>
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

    /** @param {boolean} admin */
    _renderCache(admin) {
        const used = this._status?.bytes ?? 0;
        const cap = this._status?.cache_max_mb ?? 100;
        return html`
            <lcards-form-section header="Cache" icon="mdi:database-outline"
                description="Weather pictures are kept in the Home Assistant cache folder, which backups leave out. When the cache is full the oldest pictures go first."
                ?expanded=${false} ?outlined=${true}>
                <div class="facts">${sizeText(used)} of ${cap} MB used.</div>
                ${used > cap * MB * 0.9 ? html`<lcards-message type="warning" message="The cache is nearly full, so layers may keep less history than they are set to. Raise the size, or keep less history."></lcards-message>` : nothing}
                <div class="controls">
                    <ha-selector .hass=${this.hass} .label=${'Largest size (MB)'} .value=${cap} ?disabled=${!admin}
                        .selector=${{ number: { min: 10, max: 10000, step: 10, mode: 'box' } }}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { const v = Number(e.detail.value); if (Number.isFinite(v) && v >= 10 && v !== cap) this._set({ cache_max_mb: v }); }}>
                    </ha-selector>
                    ${admin ? html`<div class="actions"><ha-button variant="danger" appearance="plain" ?disabled=${!used} @click=${this._clearAll}>Clear all</ha-button></div>` : nothing}
                </div>
            </lcards-form-section>
        `;
    }

    /** @param {[string, any][]} layers */
    _renderCredits(layers) {
        const enabled = layers.filter(([, l]) => l.enabled);
        const ids = [...new Set(enabled.map(([, l]) => l.source))];
        return html`
            <lcards-form-section header="Credits" icon="mdi:copyright"
                description="What each provider asks you to show with its pictures. The source tags on a card carry the short line; this is the full text."
                ?expanded=${false} ?outlined=${true}>
                ${ids.length ? ids.map((id) => {
                    const source = this._catalogue?.sources?.[id] ?? {};
                    return html`
                        <div class="source">
                            <span class="name">${source.name}: ${enabled.filter(([, l]) => l.source === id).map(([, l]) => l.name).join(', ')}</span>
                            <span>${source.credit}</span>
                            ${[source.url, source.licence_url].filter(Boolean).map((url) => html`<a href=${url} target="_blank" rel="noopener noreferrer">${url}</a>`)}
                        </div>`;
                }) : html`<div class="hint">No layer is enabled, so no credit is owed.</div>`}
            </lcards-form-section>
        `;
    }

    static styles = [surfaceStyles, css`
        :host {
            flex: 1;
            display: flex;
            flex-direction: column;
            min-height: 0;
            overflow: hidden;
        }
        .scrollable-body > * + * { margin-top: var(--ha-space-3); }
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
