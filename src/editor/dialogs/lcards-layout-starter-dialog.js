/**
 * @fileoverview lcards-layout-starter-dialog: pick a layout starter, answer its
 * questions and get a whole layout of ordinary cards (src/core/layout-starters/).
 *
 * Opened by the layout card editor. On Create it builds the starter with the
 * answers, declares its console with the integration when it has one and the
 * user is an administrator (scope, and every key with its type and default),
 * and dispatches `starter-applied` with `{ card, view, console }`. Nothing in
 * the result refers back to the starter.
 *
 * The weather console's layer question starts from the layers an administrator
 * enabled (read from the weather layer service); with none enabled it says so
 * and points at the Weather sources page.
 *
 * @element lcards-layout-starter-dialog
 * @fires starter-applied - detail: { starter, card, view, console }
 */
import { LitElement, html, css, nothing } from 'lit';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { editorStyles } from '../base/editor-styles.js';
import { LAYOUT_STARTERS, layoutStarterParams } from '../../core/layout-starters/index.js';
import '../components/shared/lcards-form-section.js';
import '../components/shared/lcards-message.js';

export class LCARdSLayoutStarterDialog extends LitElement {
    static get properties() {
        return {
            hass: { type: Object },
            _starter: { type: Object, state: true },
            _answers: { type: Object, state: true },
            _catalogue: { type: Object, state: true },
            _busy: { type: Boolean, state: true }
        };
    }

    constructor() {
        super();
        /** @type {any} */
        this.hass = null;
        /** @type {any} */
        this._starter = LAYOUT_STARTERS[0];
        /** @type {Record<string, any>} */
        this._answers = {};
        /** @type {any} the weather catalogue, null until read (or without the integration) */
        this._catalogue = null;
        this._busy = false;
    }

    connectedCallback() {
        super.connectedCallback();
        // the weather layers an administrator enabled: what the layer question starts from
        Promise.resolve(window.lcards?.core?.weatherLayerService?.catalogue?.(true)).then((catalogue) => {
            if (!catalogue?.layers) return;
            this._catalogue = catalogue;
            const enabled = Object.entries(catalogue.layers).filter(([, l]) => /** @type {any} */ (l).enabled).map(([id]) => id);
            if (enabled.length && this._answers.layers === undefined) this._answers = { ...this._answers, layers: enabled.join(', ') };
        }, () => { /* no integration: the starter takes the ids as written */ });
    }

    /** The layers an administrator enabled, or null while the catalogue is not read */
    get _enabledLayers() {
        return this._catalogue?.layers ? Object.entries(this._catalogue.layers).filter(([, l]) => /** @type {any} */ (l).enabled).map(([id]) => id) : null;
    }

    _close() {
        const dialog = /** @type {any} */ (this.renderRoot.querySelector('ha-dialog'));
        if (dialog) dialog.open = false;
    }

    /** @param {Event} e */
    _closed(e) {
        e.stopPropagation();
        if (e.target !== e.currentTarget) return;
        this.dispatchEvent(new CustomEvent('closed'));
    }

    async _create() {
        const starter = this._starter;
        if (!starter || this._busy) return;
        this._busy = true;
        const params = layoutStarterParams(starter, this._answers);
        const result = starter.build(params, { catalogue: this._catalogue });
        // A console's scope and defaults live with the integration; without it (or for someone who is
        // not an administrator) the console still works from the defaults in its bindings.
        if (result.declaration && this.hass?.user?.is_admin && window.lcards?.core?.integrationService?.capabilities?.has?.('console_state')) {
            try {
                await this.hass.connection.sendMessagePromise({ type: 'lcards/console/declare', console: result.console, scope: result.declaration.scope, keys: result.declaration.keys });
            } catch (error) {
                lcardsLog.warn('[LayoutStarterDialog] could not declare the console; it will be kept per device, with the defaults in its cards', error);
            }
        }
        this._busy = false;
        this.dispatchEvent(new CustomEvent('starter-applied', { detail: { starter: starter.id, card: result.card, view: result.view, console: result.console ?? null } }));
        this._close();
    }

    /** @param {any} p - a starter parameter */
    _field(p) {
        const value = this._answers[p.key] ?? p.default;
        const selector = p.options
            ? { select: { mode: 'dropdown', options: p.options } }
            : p.type === 'number' ? { number: { mode: 'box', step: 'any' } } : { text: {} };
        return html`
            <ha-selector .hass=${this.hass} .label=${p.label} .helper=${p.helper ?? ''} .value=${value} .selector=${selector}
                data-param=${p.key}
                @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); this._answers = { ...this._answers, [p.key]: e.detail.value ?? '' }; }}>
            </ha-selector>`;
    }

    render() {
        const starter = this._starter;
        const enabled = this._enabledLayers;
        const asksLayers = starter?.params.some((/** @type {any} */ p) => p.key === 'layers');
        return html`
            <ha-dialog open header-title="Layout starters" @closed=${this._closed}>
                <div class="content">
                    ${LAYOUT_STARTERS.length > 1 ? html`
                        <ha-selector .hass=${this.hass} .label=${'Starter'} .value=${starter.id}
                            .selector=${{ select: { mode: 'dropdown', options: LAYOUT_STARTERS.map((s) => ({ value: s.id, label: s.title })) } }}
                            @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); this._starter = LAYOUT_STARTERS.find((s) => s.id === e.detail.value) ?? starter; this._answers = {}; }}>
                        </ha-selector>` : nothing}
                    <lcards-form-section .header=${starter.title} .icon=${starter.icon} .description=${starter.description} ?expanded=${true} ?outlined=${true}>
                        ${asksLayers && enabled && !enabled.length ? html`
                            <lcards-message type="info" message="No weather layer is enabled yet, so the console's layers will say NOT ENABLED. An administrator enables them in LCARdS Config, on the Weather sources tab."></lcards-message>
                            <div class="actions"><ha-button appearance="plain" href="/lcards-config?tab=weather" target="_blank">Open Weather sources</ha-button></div>` : nothing}
                        <div class="fields">
                            ${starter.params.map((/** @type {any} */ p) => this._field(p))}
                        </div>
                    </lcards-form-section>
                </div>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" @click=${this._close}>Cancel</ha-button>
                    <ha-button slot="primaryAction" variant="brand" ?loading=${this._busy} @click=${this._create}>Create</ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `;
    }

    static get styles() {
        return [editorStyles, css`
            :host { font-family: var(--ha-font-family-body); }
            ha-dialog { --ha-dialog-width-md: 640px; }
            .content { display: flex; flex-direction: column; gap: var(--ha-space-4); padding: var(--ha-space-2) 0; }
            .fields { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-3); }
            .actions { display: flex; justify-content: flex-end; padding-bottom: var(--ha-space-2); }
        `];
    }
}

if (!customElements.get('lcards-layout-starter-dialog')) {
    customElements.define('lcards-layout-starter-dialog', LCARdSLayoutStarterDialog);
}
