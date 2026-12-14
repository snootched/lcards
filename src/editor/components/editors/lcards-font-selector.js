/**
 * @fileoverview LCARdS Font Selector Component
 *
 * Specialized selector for font-family properties with:
 * - Categorized dropdown (Core, Standard, Alien), the user's own fonts (My fonts),
 *   then the bring-your-own (BYOF) fonts LCARdS doesn't ship, labelled "(BYOF)",
 *   with a note when one is picked and, for admins, a link to LCARdS Config > Fonts
 * - Follows font changes made in the Fonts tab (lcards-fonts-changed) without a reload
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
import { configPanelTab } from '../../../utils/panel-links.js';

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
        this._onFontsChanged = () => this._refreshFonts();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        window.removeEventListener('lcards-fonts-changed', this._onFontsChanged);
    }

    /**
     * The font list and which bring-your-own fonts have a file (the fonts record, or
     * the media source without the font manager).
     * @private
     */
    _refreshFonts() {
        const assets = window.lcards?.core?.assetManager;
        if (!assets) return;
        this._fontOptions = fontOptions(assets.listFonts(), this._installed);
        this.requestUpdate();
        assets.listInstalledUserFonts(this.hass ?? /** @type {any} */ (document.querySelector('home-assistant'))?.hass).then((/** @type {Set<string>} */ installed) => {
            this._installed = installed;
            this._fontOptions = fontOptions(assets.listFonts(), installed);
            if (this._isCustomMode && this._isKnownFont(this._displayValue)) this._isCustomMode = false;
            this.requestUpdate();
        });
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
                font-size: var(--ha-font-size-l);
                text-align: center;
            }

            .input-label {
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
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

        // Options: Core, the shipped fonts A to Z, the user's own fonts, then
        // bring-your-own fonts the user has a copy of, then the ones they don't
        // (utils/font-options.js); again whenever the Fonts tab changes something
        window.addEventListener('lcards-fonts-changed', this._onFontsChanged);
        this._refreshFonts();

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
                ${this._renderUserNote()}
                ${this._isAdmin() ? html`<div class="helper-text"><a href=${configPanelTab('fonts')} target="_blank" rel="noopener">Manage fonts</a> in LCARdS Config: add your own font files.</div>` : ''}
                ${this.showPreview ? this._renderPreview() : ''}
            </div>
        `;
    }

    /**
     * The dropdown. Home Assistant's generic picker (what a searchable select
     * selector renders) takes section headers as plain strings among its items, so
     * the fonts sit under Default, Standard, Alien scripts and the two bring-your-own
     * groups, and the closed field shows the font's name rather than its key. That
     * element is defined once Home Assistant has loaded a select selector; until
     * then the plain select selector shows (and loads it), and the picker takes over.
     * @private
     */
    _renderDropdown() {
        const options = this._fontOptions || [];
        const value = this._displayValue || 'Antonio';

        if (!customElements.get('ha-generic-picker')) {
            customElements.whenDefined('ha-generic-picker').then(() => this.requestUpdate());
            return html`
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{
                        select: {
                            mode: 'dropdown',
                            custom_value: options.length >= 10,
                            options: options.map(({ value: v, label }) => ({ value: v, label }))
                        }
                    }}
                    .value=${value}
                    .disabled=${this.disabled}
                    @value-changed=${this._handleDropdownChange}>
                </ha-selector>
            `;
        }

        return html`
            <ha-generic-picker
                no-sort
                allow-custom-value
                .hass=${this.hass}
                .getItems=${this._pickerItems(options)}
                .valueRenderer=${this._valueRenderer}
                .value=${value}
                .disabled=${this.disabled}
                @value-changed=${this._handleDropdownChange}>
            </ha-generic-picker>
        `;
    }

    /**
     * The generic picker's items: a header string before each section, then its fonts.
     * Kept per options array, so the picker gets the same function while nothing changed.
     * @param {Array<{value: string, label: string, name: string, section: string, alien: boolean, missing?: boolean}>} options
     * @private
     */
    _pickerItems(options) {
        if (this._itemsFor?.options === options) return this._itemsFor.getItems;
        const items = [];
        let section = '';
        for (const o of options) {
            if (o.section !== section) {
                section = o.section;
                items.push(section);
            }
            const byof = o.label !== o.name && /\(BYOF/.test(o.label);
            items.push({
                id: o.value,
                primary: o.name,
                secondary: o.missing ? 'File missing' : byof && o.alien ? 'Alien script' : undefined,
                sorting_label: o.name
            });
        }
        const getItems = () => items;
        this._itemsFor = { options, getItems };
        return getItems;
    }

    /**
     * The closed field: the font's full label ("Handel Gothic (BYOF)"), or the
     * value itself for a custom font.
     * @param {string} value
     * @private
     */
    _valueRenderer = (value) => {
        const option = (this._fontOptions || []).find((o) => o.value === value);
        return html`<span slot="headline">${option?.label ?? value}</span>`;
    };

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
                    Not included with LCARdS; your own file in <code>/config/www/lcards/fonts/</code> is used.
                    <a href=${docsUrl(DOCS.byofFonts)} target="_blank" rel="noopener noreferrer">Bring your own fonts</a>
                </div>
            `;
        }
        return html`
            <div class="helper-text byof-note">
                Not included with LCARdS for licensing reasons. Add your file in LCARdS Config &gt; Fonts
                (or put a copy named <code>${font.key}.otf</code>, .ttf or .woff2 in
                <code>/config/www/lcards/fonts/</code>); until then ${fallback} is used.
                <a href=${docsUrl(DOCS.byofFonts)} target="_blank" rel="noopener noreferrer">Bring your own fonts</a>
            </div>
        `;
    }

    /**
     * The note under a user font (My fonts) whose file is missing.
     * @private
     */
    _renderUserNote() {
        const font = this._fontInfo(this._displayValue);
        if (!font?.user || font.installed !== false) return '';
        return html`<div class="helper-text byof-note">Its file is missing, so Antonio is used. Choose a file for it in LCARdS Config &gt; Fonts.</div>`;
    }

    /** True when the Home Assistant user is an administrator (the Fonts tab changes fonts). @private */
    _isAdmin() {
        const hass = this.hass ?? /** @type {any} */ (document.querySelector('home-assistant'))?.hass;
        return hass?.user?.is_admin === true;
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
        ev.stopPropagation();
        const newValue = ev.detail.value;
        // Clearing the field (the picker's clear button) keeps the current font
        if (!newValue) return;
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

        // A user font is known before the fonts record has arrived (it registers then)
        if (typeof fontValue === 'string' && /^lcards_user_[a-z0-9_]+$/.test(fontValue)) return true;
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
