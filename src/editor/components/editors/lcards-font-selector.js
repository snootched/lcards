/**
 * @fileoverview LCARdS Font Selector Component
 *
 * Specialized selector for font-family properties with:
 * - Categorized dropdown (Core, Standard, Alien), then the bring-your-own (BYOF)
 *   fonts LCARdS doesn't ship, labelled "(BYOF)", with a note when one is picked
 * - Custom external font support
 * - Auto-loading of selected fonts via AssetManager
 * - Preview text (optional)
 * - Automatic migration of legacy CB-LCARS names
 *
 * @example
 * <lcards-font-selector
 *   .hass=${this.hass}
 *   .value=${'lcards_borg'}
 *   .showPreview=${true}
 *   @value-changed=${this._handleFontChange}>
 * </lcards-font-selector>
 */

import { LitElement, html, css } from 'lit';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { searchableSelectStyles } from '../shared/searchable-select-styles.js';
import { docsUrl, DOCS } from '../../../utils/docs-url.js';
import { fontOptions } from '../../../utils/font-options.js';

export class LCARdSFontSelector extends LitElement {

    static get properties() {
        return {
            hass: { type: Object },
            value: { type: String },
            disabled: { type: Boolean },
            showPreview: { type: Boolean },
            label: { type: String },
            helper: { type: String },
            _isCustomMode: { type: Boolean, state: true },
            _installed: { attribute: false, state: true },
            _displayValue: { type: String, state: true }
        };
    }

    constructor() {
        super();
        /** @type {any} */
        this.hass = undefined;
        this.value = '';
        this.disabled = false;
        this.showPreview = false;
        this.label = 'Font Family';
        this.helper = '';
        this._isCustomMode = false;
        this._displayValue = '';
        /** @type {Set<string>} BYOF keys with a copy in /config/www/lcards/fonts/ */
        this._installed = new Set();
    }

    static get styles() {
        return [css`
            :host {
                display: block;
            }

            .font-selector {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .selector-row {
                display: flex;
                gap: 8px;
                align-items: flex-end;
            }

            .selector-main {
                flex: 1;
            }

            .toggle-button {
                flex-shrink: 0;
            }

            .preview {
                margin-top: 8px;
                padding: 12px;
                border: var(--ha-border-width-sm) solid var(--divider-color, #e0e0e0);
                border-radius: var(--ha-card-border-radius, 12px);
                background: var(--primary-background-color, #fff);
                font-size: 16px;
                text-align: center;
            }

            .input-label {
                font-size: var(--ha-font-size-s);
                font-weight: 500;
                color: var(--secondary-text-color, #727272);
                padding: 0 8px;
                margin-bottom: 4px;
            }

            .helper-text {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #727272);
                padding: 0 8px;
            }

            .byof-note code {
                font-family: var(--ha-font-family-code);
            }

            .migration-notice {
                font-size: var(--ha-font-size-s);
                color: var(--warning-color, #ff9800);
                padding: 4px 8px;
                font-style: italic;
            }
        `, searchableSelectStyles];
    }

    connectedCallback() {
        super.connectedCallback();

        // Get fonts from AssetManager
        const core = window.lcards?.core;
        if (!core?.assetManager) {
            lcardsLog.error('[LCARdSFontSelector] AssetManager not available');
            this._fontOptions = [];
            return;
        }

        // Options: Core, the shipped fonts A to Z, then bring-your-own fonts the
        // user has a copy of, then the ones they don't (utils/font-options.js)
        this._fontOptions = fontOptions(core.assetManager.listFonts(), this._installed);
        core.assetManager.listInstalledUserFonts(this.hass ?? /** @type {any} */ (document.querySelector('home-assistant'))?.hass).then((installed) => {
            if (!installed.size && !this._installed.size) return;
            this._installed = installed;
            this._fontOptions = fontOptions(core.assetManager.listFonts(), installed);
        });

        // Migrate legacy font name if needed
        const migratedValue = this._migrateFontName(this.value);
        if (migratedValue !== this.value) {
            this._displayValue = migratedValue;
            // Emit migrated value
            setTimeout(() => {
                this.value = migratedValue;
                this._emitChange();
            }, 0);
        } else {
            this._displayValue = this.value;
        }

        // Check if current value is custom (not in registry)
        if (this._displayValue && !this._isKnownFont(this._displayValue) && this._displayValue !== '__custom__') {
            this._isCustomMode = true;
        }
    }

    render() {
        const showMigrationNotice = this.value && this.value !== this._displayValue;

        return html`
            <div class="font-selector">
                ${this.label ? html`<div class="input-label">${this.label}</div>` : ''}

                <div class="selector-row">
                    <div class="selector-main">
                        ${this._isCustomMode ? this._renderCustomInput() : this._renderDropdown()}
                    </div>
                    <ha-button
                        class="toggle-button"
                        appearance="plain"
                        size="s"
                        @click=${this._toggleMode}
                        ?disabled=${this.disabled}>
                        ${this._isCustomMode ? 'Use preset' : 'Custom'}
                    </ha-button>
                </div>

                ${showMigrationNotice ? html`
                    <div class="migration-notice">
                        Migrated from legacy name: ${this.value}
                    </div>
                ` : ''}

                ${this.helper ? html`<div class="helper-text">${this.helper}</div>` : ''}
                ${this._renderByofNote()}
                ${this.showPreview ? this._renderPreview() : ''}
            </div>
        `;
    }

    /**
     * Render dropdown with categorized fonts
     * @private
     */
    _renderDropdown() {
        const options = this._fontOptions || [];

        return html`
            <ha-selector
                .hass=${this.hass}
                .selector=${{
                    select: {
                        mode: 'dropdown',
                        custom_value: options.length >= 10,
                        options: options
                    }
                }}
                .value=${this._displayValue || 'Antonio'}
                .disabled=${this.disabled}
                @value-changed=${this._handleDropdownChange}>
            </ha-selector>
        `;
    }

    /**
     * Render custom font text input
     * @private
     */
    _renderCustomInput() {
        return html`
            <ha-selector
                .hass=${this.hass}
                .selector=${{ text: {} }}
                .value=${this._displayValue || ''}
                .disabled=${this.disabled}
                @value-changed=${this._handleTextChange}>
            </ha-selector>
        `;
    }

    /**
     * The note under a bring-your-own font: not included, where the user's copy
     * goes, and what shows until then.
     * @private
     */
    _renderByofNote() {
        const font = this._fontInfo(this._displayValue);
        if (!font?.byof) return '';
        const fallback = this._fontInfo(font.fallback)?.displayName?.replace(/\s*\(Default\)$/, '') || font.fallback;
        if (this._installed.has(font.key)) {
            return html`
                <div class="helper-text byof-note">
                    Not included with LCARdS; your own copy in <code>/config/www/lcards/fonts/</code> is used.
                    <a href=${docsUrl(DOCS.byofFonts)} target="_blank" rel="noopener noreferrer">Bring your own fonts</a>
                </div>
            `;
        }
        return html`
            <div class="helper-text byof-note">
                Not included with LCARdS for licensing reasons. Put your own copy in
                <code>/config/www/lcards/fonts/${font.key}.otf</code> (or .ttf, .woff2), then
                refresh the browser; until then ${fallback} is used.
                <a href=${docsUrl(DOCS.byofFonts)} target="_blank" rel="noopener noreferrer">Bring your own fonts</a>
            </div>
        `;
    }

    /**
     * The registry entry of a font key (or legacy name), or undefined.
     * @param {string} key
     * @private
     */
    _fontInfo(key) {
        if (!key) return undefined;
        const fonts = window.lcards?.core?.assetManager?.listFonts() || [];
        return fonts.find(f => f.key === key || f.legacyName === key);
    }

    /**
     * Render font preview
     * @private
     */
    _renderPreview() {
        const fontFamily = this._displayValue || 'Antonio';

        // Ensure font is loaded for preview via AssetManager
        const core = window.lcards?.core;
        if (fontFamily && core?.assetManager) {
            core.assetManager.loadFont(fontFamily);
        }

        return html`
            <div class="preview" style="font-family: ${fontFamily}">
                Live Long and Prosper
            </div>
        `;
    }

    /**
     * Handle dropdown selection change
     * @param {CustomEvent} ev
     * @private
     */
    async _handleDropdownChange(ev) {
        const newValue = ev.detail.value;
        this.value = newValue;
        this._displayValue = newValue;

        // Load font if needed via AssetManager
        const core = window.lcards?.core;
        if (core?.assetManager && newValue) {
            await core.assetManager.loadFont(newValue);
        }

        this._emitChange();
    }

    /**
     * Handle custom text input change
     * @param {CustomEvent} ev
     * @private
     */
    _handleTextChange(ev) {
        this.value = ev.detail.value;
        this._displayValue = ev.detail.value;
        this._emitChange();
    }

    /**
     * Toggle between dropdown and custom input
     * @private
     */
    _toggleMode() {
        this._isCustomMode = !this._isCustomMode;

        // Reset value if switching from custom to dropdown
        if (!this._isCustomMode && !this._isKnownFont(this._displayValue)) {
            this.value = 'Antonio';
            this._displayValue = 'Antonio';
            this._emitChange();
        }
    }

    /**
     * Check if font is in registry
     * @private
     */
    _isKnownFont(fontValue) {
        const core = window.lcards?.core;
        if (!core?.assetManager) return false;

        const fonts = core.assetManager.listFonts();
        return fonts.some(f => f.key === fontValue || f.legacyName === fontValue);
    }

    /**
     * Migrate legacy font name
     * @private
     */
    _migrateFontName(fontValue) {
        const core = window.lcards?.core;
        if (!core?.assetManager) return fontValue;

        return core.assetManager._migrateLegacyFontName(fontValue);
    }

    /**
     * Emit value-changed event
     * @private
     */
    _emitChange() {
        this.dispatchEvent(new CustomEvent('value-changed', {
            detail: { value: this.value },
            bubbles: true,
            composed: true
        }));
    }
}

if (!customElements.get('lcards-font-selector')) customElements.define('lcards-font-selector', LCARdSFontSelector);
