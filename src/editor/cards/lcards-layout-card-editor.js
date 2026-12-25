/**
 * @fileoverview lcards-layout-card-editor — GUI editor for lcards-layout-card.
 *
 * HA's card-edit dialog is too small for grid WYSIWYG, so this editor is just a
 * launcher: it shows a summary and opens the full-screen Layout Studio
 * (lcards-layout-studio-dialog), which hosts the live preview + grid overlay and
 * the per-card tabs. The studio emits `config-changed`; we relay it to HA.
 */

import { html, css } from 'lit';
import { LCARdSBaseEditor } from '../base/LCARdSBaseEditor.js';
import { fireEvent } from 'custom-card-helpers';
import { configToYaml } from '../utils/yaml-utils.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { parseLayoutConfig, getAreaNames } from '../../views/layout-grid-utils.js';

// Side-effect import: registers <lcards-layout-studio-dialog>.
import '../dialogs/lcards-layout-studio-dialog.js';
// ... and <lcards-layout-starter-dialog>.
import '../dialogs/lcards-layout-starter-dialog.js';
import { showConfirmDialog } from '../../utils/lcards-confirm-dialog.js';
import { mountDialogNearHomeAssistant, onDialogClosed } from '../../utils/lcards-shared-helpers.js';
import { docsUrl, DOCS } from '../../utils/docs-url.js';

export class LCARdSLayoutCardEditor extends LCARdSBaseEditor {

    constructor() {
        super();
        this.cardType = 'layout-card';
        /** @type {any} Open studio dialog, kept in sync with hass */
        this._studio = null;
    }

    /** @param {Map<string, unknown>} changedProps */
    updated(changedProps) {
        super.updated(changedProps);
        if (changedProps.has('hass') && this._studio) this._studio.hass = this.hass;
    }

    disconnectedCallback() {
        super.disconnectedCallback?.();
        this._studio?.remove();
        this._studio = null;
    }

    render() {
        const cards = this.config?.cards ?? [];
        const { columns, rows, areas } = parseLayoutConfig(this.config?.layout);
        const areaNames = getAreaNames(areas);

        return html`
            <div class="info-card">
                <div class="info-card-content">
                    <h3>Layout Studio</h3>
                    <p>
                        <strong>Full-screen grid workspace</strong> with live preview
                        <br />
                        Size tracks, draw areas, style backgrounds, and place cards visually.
                    </p>
                    <div class="lc-stats">
                        <span><b>${columns.length}</b> cols × <b>${rows.length}</b> rows</span>
                        <span><b>${areaNames.length}</b> area${areaNames.length === 1 ? '' : 's'}</span>
                        <span><b>${cards.length}</b> card${cards.length === 1 ? '' : 's'}</span>
                    </div>
                </div>
                <div class="info-card-actions">
                    <ha-button appearance="plain" @click=${() => window.open(docsUrl(DOCS.layoutCard), "_blank", "noopener")}>
                        Docs
                        <ha-icon icon="mdi:open-in-new" slot="end"></ha-icon>
                    </ha-button>
                    <ha-button appearance="plain" data-action="starters" @click=${this._openStarters}>
                        <ha-icon icon="mdi:creation-outline" slot="start"></ha-icon>
                        Start from a starter
                    </ha-button>
                    <ha-button @click=${this._openStudio}>
                        <ha-icon icon="mdi:view-grid-plus" slot="start"></ha-icon>
                        Open Layout Studio
                    </ha-button>
                </div>
            </div>
        `;
    }

    /**
     * Layout starters: a whole console (a globe, its controls, a timeline) as one layout of
     * ordinary cards. The result replaces this card's layout and cards; the cards are the
     * user's to edit afterwards in the Layout Studio.
     */
    async _openStarters() {
        if ((this.config?.cards ?? []).length) {
            const ok = await showConfirmDialog({
                title: 'Replace this layout?',
                message: 'A starter replaces this card\'s grid and its cards with its own. Nothing is saved until you save the card.',
                confirmText: 'Replace',
                startEl: this
            });
            if (!ok) return;
        }
        const dialog = /** @type {any} */ (document.createElement('lcards-layout-starter-dialog'));
        dialog.hass = this.hass;
        dialog.addEventListener('starter-applied', (/** @type {CustomEvent} */ e) => {
            const card = e.detail?.card;
            if (!card) return;
            // (this card's own keys that are not the layout stay: its place in a view)
            const keep = Object.fromEntries(Object.entries(this.config ?? {}).filter(([k]) => ['view_layout', 'grid_options', 'visibility'].includes(k)));
            this._replaceConfig({ ...card, ...keep });
            lcardsLog.debug('[LayoutCardEditor] Applied layout starter', e.detail.starter);
        });
        onDialogClosed(dialog, () => dialog.remove());
        mountDialogNearHomeAssistant(dialog, this);
    }

    _openStudio() {
        const dialog = document.createElement('lcards-layout-studio-dialog');
        dialog.hass = this.hass;
        dialog.config = JSON.parse(JSON.stringify(this.config ?? {}));
        this._studio = dialog;

        dialog.addEventListener('config-changed', (e) => {
            const cfg = e.detail?.config;
            if (!cfg) return;
            this.config = cfg;
            this._yamlValue = configToYaml(this.config);
            fireEvent(this, 'config-changed', { config: this.config });
            this.requestUpdate();
        });
        onDialogClosed(dialog, () => {
            dialog.remove();
            if (this._studio === dialog) this._studio = null;
        });

        mountDialogNearHomeAssistant(dialog, this);
        lcardsLog.debug('[LayoutCardEditor] Opened Layout Studio');
    }

    static get styles() {
        return [
            ...super.styles,
            css`
                .lc-stats { display: flex; gap: 16px; margin: 8px 0 4px; font-size: var(--ha-font-size-m); color: var(--primary-text-color); }
                .lc-stats b { color: var(--lcars-ui-primary, var(--primary-color)); }
            `,
        ];
    }
}

if (!customElements.get('lcards-layout-card-editor')) {
    customElements.define('lcards-layout-card-editor', LCARdSLayoutCardEditor);
}
