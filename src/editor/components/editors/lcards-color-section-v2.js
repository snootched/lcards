/**
 * @fileoverview LCARdS Color Section v2
 *
 * Modern list-based color section editor with freeform state support.
 * Matches the UI pattern of animation/filter editors with collapsible items.
 *
 * Key Features:
 * - List-based collapsible items for each color state
 * - Inline color preview bar (6px height)
 * - Suggested states dropdown (default, active, inactive, etc.)
 * - Custom state input with validation
 * - Delete capability (except 'default' state)
 * - Duplicate state functionality
 * - LCARS aesthetic with rounded corners
 *
 * With `valueKind: 'number'` each state takes a number instead of a colour (a number
 * that follows an entity by state: the astrometrics settings).
 *
 * @example
 * <lcards-color-section-v2
 *   .editor=${this}
 *   basePath="style.card.color.background"
 *   header="Background Colors"
 *   .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'hover', 'pressed']}
 *   ?allowCustomStates=${true}>
 * </lcards-color-section-v2>
 */

import { LitElement, html, css, nothing } from 'lit';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { editorWidgetStyles } from './editor-widget-styles.js';
import '../shared/lcards-form-section.js';
import '../shared/lcards-color-picker.js';
import '../shared/lcards-message.js';
import { createDialogFooter, mountDialogNearHomeAssistant, onDialogClosed } from '../../../utils/lcards-shared-helpers.js';
import { resolveColor } from '../../../core/themes/resolve-color.js';
import { canFollow, isMapRangeValue, renderFollowPanel, setExact, watchEditorConfig, unwatchEditorConfig } from '../shared/follow-entity-field.js';

export class LCARdSColorSectionV2 extends LitElement {

    static get properties() {
        return {
            editor: { type: Object },           // Parent editor reference
            basePath: { type: String },         // e.g., 'style.card.color.background'
            header: { type: String },           // Section header
            description: { type: String },      // Section description
            expanded: { type: Boolean },        // Expanded state
            allowMatchLight: { type: Boolean }, // Show "Match Light Colour" option
            // States only (a timeline's bars): no range conditions, no numeric or hover/pressed guide
            statesOnly: { type: Boolean },
            // Explicit entity ID — passing this as a string prop ensures the component
            // re-renders when the entity changes (object-ref editor prop won't trigger it).
            entityId: { type: String },

            // Suggested states for quick-add
            suggestedStates: { type: Array },

            // Allow custom state names
            allowCustomStates: { type: Boolean },

            // Show color preview bar
            showPreview: { type: Boolean },

            // What each state holds: 'color' (default) or 'number'
            valueKind: { type: String },

            // CSS variable prefixes to scan
            variablePrefixes: { type: Array },

            // Internal state
            _expandedStates: { attribute: false, state: true },
            _customStateInput: { type: String, state: true },
            _rangeOperator: { type: String, state: true },
            _rangeMin: { type: String, state: true },
            _rangeMax: { type: String, state: true },
            _guideExpanded: { type: Boolean, state: true }
        };
    }

    constructor() {
        super();
        this.editor = null;
        this.basePath = '';
        this.header = 'Colours';
        this.description = '';
        this.expanded = false;
        this.allowMatchLight = false;
        this.statesOnly = false;
        this.entityId = '';          // Explicit entity ID for reactivity
        this.suggestedStates = ['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed'];
        this.allowCustomStates = true;
        this.showPreview = true;
        this.valueKind = 'color';
        this.variablePrefixes = ['--lcards-', '--lcars-', '--cblcars-'];
        this._expandedStates = new Set();
        this._customStateInput = '';
        this._rangeOperator = 'above';
        this._rangeMin = '';
        this._rangeMax = '';
        this._guideExpanded = false;

        lcardsLog.debug('[ColorSectionV2] Initialized', {
            basePath: this.basePath,
            suggestedStates: this.suggestedStates
        });
    }

    static get styles() {
        return [
            editorWidgetStyles,
            css`
                :host {
                    display: block;
                }

                /* State mapping info box */
                .state-mapping-info {
                    background: var(--primary-background-color);
                    border: var(--ha-border-width-sm) solid var(--divider-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                    margin-bottom: 12px;
                    margin-top: 12px;
                    font-size: var(--ha-font-size-m);
                    overflow: hidden;
                }

                .state-mapping-info-header {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 12px;
                    cursor: pointer;
                    user-select: none;
                    color: var(--primary-color);
                    font-weight: var(--ha-font-weight-medium);
                }

                .state-mapping-info-header:hover {
                    background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.06);
                }

                .state-mapping-info-header ha-icon {
                    flex-shrink: 0;
                }

                .state-mapping-info-header .guide-chevron {
                    margin-left: auto;
                    transition: transform 0.2s;
                }

                .state-mapping-info-header .guide-chevron.expanded {
                    transform: rotate(180deg);
                }

                .state-mapping-info-body {
                    padding: 0 12px 12px 12px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                .state-mapping-info strong {
                    color: var(--primary-color);
                }

                .state-mapping-info code {
                    background: rgba(0, 0, 0, 0.1);
                    padding: 2px 6px;
                    border-radius: 3px;
                    font-family: monospace;
                    font-size: var(--ha-font-size-s);
                }

                /* Color preview bar */
                .color-preview-bar {
                    height: 6px;
                    width: 100%;
                    border-radius: 3px;
                    margin-top: 6px;
                    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.2);
                    transition: height 0.2s;
                }

                .editor-item-header:hover .color-preview-bar {
                    height: 8px;
                }

                /* Add state controls */
                .add-state-controls {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-top: 12px;
                    padding: 12px;
                    background: var(--secondary-background-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                }

                /* Quick Add Section */
                .quick-add-section {
                    margin-bottom: 12px;
                }

                .field-label {
                    font-size: var(--ha-font-size-m);
                    font-weight: var(--ha-font-weight-medium);
                    color: var(--primary-text-color);
                    margin-bottom: 8px;
                }

                .quick-add-buttons {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .quick-add-buttons ha-button {
                    flex: 0 1 auto;
                }

                .no-suggested-states {
                    font-size: var(--ha-font-size-m);
                    color: var(--secondary-text-color);
                    font-style: italic;
                    padding: 12px;
                    text-align: center;
                    background: var(--secondary-background-color);
                    border-radius: 8px;
                    margin-bottom: 12px;
                }

                .custom-state-input {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    align-items: center;
                    padding-top: 12px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                /* Action buttons - ensure visibility */
                .editor-item-actions {
                    display: flex;
                    gap: 4px;
                    flex-shrink: 0;
                    margin-left: 8px;
                }

                /* ha-icon-button (WebAwesome) draws its icon in currentColor */
                .editor-item-actions ha-icon-button {
                    --ha-icon-button-size: 40px;
                    --mdc-icon-size: 20px;
                    color: var(--primary-text-color);
                }

                .editor-item-actions ha-icon-button:hover {
                    color: var(--error-color);
                }

                /* Expand icon spacing */
                .expand-icon {
                    margin-left: 4px;
                    flex-shrink: 0;
                }

                /* Empty state */
                .empty-state {
                    text-align: center;
                    padding: 24px;
                    color: var(--secondary-text-color);
                }

                .empty-state ha-icon {
                    --mdc-icon-size: 48px;
                    color: var(--disabled-text-color);
                    margin-bottom: 12px;
                }

                /* Fix dropdown clipping from overflow:hidden */
                .editor-item-content {
                    position: relative;
                }

                .editor-item-content lcards-color-picker {
                    position: relative;
                }

                /* Range condition form */
                .range-condition-input {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    padding-top: 12px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                .range-condition-row {
                    display: flex;
                    gap: 8px;
                    align-items: flex-start;
                    flex-wrap: wrap;
                }
            `
        ];
    }

    connectedCallback() {
        super.connectedCallback();
        watchEditorConfig(this);
    }

    updated() { watchEditorConfig(this); }

    disconnectedCallback() {
        super.disconnectedCallback();
        unwatchEditorConfig(this);
    }

    render() {
        if (!this.editor) {
            return html`
                <ha-alert alert-type="error">
                    Color section v2 requires 'editor' property
                </ha-alert>
            `;
        }

        // the whole setting follows an entity: its panel, not a list of states
        const whole = this.editor._getConfigValue(this.basePath);
        if (isMapRangeValue(whole)) return this._renderFollows(this.basePath, whole, this.header);

        const currentStates = this._getCurrentStates();
        const stateCount = Object.keys(currentStates).length;

        return html`
            <lcards-form-section
                header="${this.header}"
                description="${this.description}"
                ?expanded=${this.expanded}
                icon=${this.valueKind === 'number' ? 'mdi:numeric' : 'mdi:palette'}
                outlined>

                <!-- Existing States (List) -->
                ${stateCount === 0 ? this._renderEmptyState() : html`
                    <div class="editor-list">
                        ${Object.entries(currentStates).map(([state, color]) =>
                            this._renderColorStateItem(state, color)
                        )}
                    </div>
                `}

                <!-- State Mapping Info (collapsible) -->
                <div class="state-mapping-info">
                    <div class="state-mapping-info-header"
                         @click=${() => { this._guideExpanded = !this._guideExpanded; }}>
                        <ha-icon icon="mdi:information-outline"></ha-icon>
                        <span>State Mapping Guide</span>
                        <ha-icon
                            class="guide-chevron ${this._guideExpanded ? 'expanded' : ''}"
                            icon="mdi:chevron-down">
                        </ha-icon>
                    </div>
                    ${this._guideExpanded ? html`
                    <div class="state-mapping-info-body">
                        <br>
                        Use custom state names (e.g., <code>heat</code>, <code>cool</code>, <code>playing</code>) for exact entity states, or use mapped states:<br>
                        • <strong>active</strong> → on, locked, open, home, playing, heating, cooling, etc.<br>
                        • <strong>inactive</strong> → off, paused, idle, stopped, unlocked, closed, etc.<br>
                        • <strong>unavailable</strong> → unavailable, unknown<br>
                        • <strong>default</strong> → fallback for all other states
                        ${this.statesOnly ? '' : html`<br><br>
                        Numeric states (e.g. counts, sensor values):<br>
                        • <strong>zero</strong> → entity state is exactly 0, higher priority than ranges<br>
                        • <strong>above:N</strong> → value &gt; N, e.g. <code>above:50</code><br>
                        • <strong>at_least:N</strong> → value ≥ N, e.g. <code>at_least:50</code><br>
                        • <strong>below:N</strong> → value &lt; N, e.g. <code>below:20</code><br>
                        • <strong>at_most:N</strong> → value ≤ N, e.g. <code>at_most:20</code><br>
                        • <strong>between:N:M</strong> → N ≤ value ≤ M, e.g. <code>between:20:80</code><br>
                        • <strong>between_exclusive:N:M</strong> → N &lt; value &lt; M, e.g. <code>between_exclusive:20:80</code><br>
                        When multiple ranges match, the most specific one wins (narrowest / highest above/at_least / lowest below/at_most).<br>
                        • <strong>non_zero</strong> → any non-zero number, catch-all when no range matched<br>
                        ${this.valueKind === 'number' ? '' : html`<br>
                        Interactive element states (if supported by card):<br>
                        • <strong>hover</strong> · <strong>pressed</strong>`}`}
                    </div>
                    ` : ''}
                </div>

                <!-- Add State Controls -->
                ${this._renderAddStateControls()}
            </lcards-form-section>
        `;
    }

    /**
     * Render empty state message
     * @returns {TemplateResult}
     * @private
     */
    _renderEmptyState() {
        return html`
            <div class="empty-state">
                <ha-icon icon=${this.valueKind === 'number' ? 'mdi:numeric' : 'mdi:palette'}></ha-icon>
                <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">${this.valueKind === 'number' ? 'No states yet' : 'No color states configured'}</div>
                <div style="font-size: var(--ha-font-size-m);">
                    Add a suggested state or create a custom state below
                </div>
            </div>
        `;
    }

    /**
     * Render a single color state item
     * @param {string} state - State name
     * @param {string} color - Color value
     * @returns {TemplateResult}
     * @private
     */
    _renderColorStateItem(state, color) {
        // one state follows an entity ({ map_range }): the same row as the others, with the
        // follow fields in place of the picker and unlink in place of the link button
        const follows = isMapRangeValue(color);
        const path = `${this.basePath}.${state}`;
        if (follows && (state.includes('.') || typeof this.editor._setConfigValue !== 'function' || typeof this.editor._removeConfigPath !== 'function')) {
            return html`<div class="editor-item" data-state-follows=${state}>
                ${this._renderFollows(path, /** @type {any} */ (color), this._formatStateLabel(state), true)}
            </div>`;
        }
        const range = follows ? /** @type {any} */ (color).map_range ?? {} : null;
        const ends = Array.isArray(range?.output) ? range.output : [];
        const isExpanded = this._expandedStates.has(state);
        const isDefault = state === 'default';

        return html`
            <div class="editor-item" data-state-follows=${follows ? state : nothing}>
                <!-- Header (Clickable to Expand) -->
                <div class="editor-item-header" @click=${() => this._toggleState(state)}>
                    <!-- State Info -->
                    <div class="editor-item-info">
                        <div class="editor-item-title">${this._formatStateLabel(state)}</div>
                        <div class="editor-item-subtitle">${follows ? `Follows ${range.entity || range.entity_id || 'the card\'s entity'}`
                            : color === '' || color === undefined || color === null ? 'Not set' : String(color)}</div>

                        <!-- Color Preview Bar (a followed colour: from one end of its range to the other) -->
                        ${follows && this.showPreview && this.valueKind !== 'number' && typeof ends[0] === 'string' && typeof ends[1] === 'string' ? html`
                            <div class="color-preview-bar"
                                style="background: linear-gradient(to right, ${this._resolveColorForPreview(ends[0])}, ${this._resolveColorForPreview(ends[1])})">
                            </div>
                        ` : !follows && color && this.showPreview && this.valueKind !== 'number' ? html`
                            <div class="color-preview-bar"
                                style="background: ${this._resolveColorForPreview(color)}">
                            </div>
                        ` : ''}
                    </div>

                    <!-- Actions -->
                    <div class="editor-item-actions">
                        ${follows ? html`
                            <ha-icon-button data-follow-unlink=${path} .label=${this.valueKind === 'number' ? 'Back to a number' : 'Back to a colour'} title=${this.valueKind === 'number' ? 'Back to a number' : 'Back to a colour'}
                                @click=${(/** @type {Event} */ e) => { e.stopPropagation(); this._unlinkState(path, color); }}>
                                <ha-icon icon="mdi:link-variant-off"></ha-icon>
                            </ha-icon-button>` : this._canFollow(state) ? html`
                            <ha-icon-button data-follow-link=${`${this.basePath}.${state}`} .label=${'Follow an entity'} title="Follow an entity"
                                @click=${(/** @type {Event} */ e) => this._followState(e, state, color)}>
                                <ha-icon icon="mdi:link-variant"></ha-icon>
                            </ha-icon-button>` : ''}
                        <ha-icon-button
                            .label=${'Delete'}
                            .path=${'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z'}
                            @click=${(e) => this._deleteState(e, state)}>
                        </ha-icon-button>
                    </div>

                    <!-- Expand Icon -->
                    <ha-icon
                        class="expand-icon ${isExpanded ? 'expanded' : ''}"
                        icon="mdi:chevron-down">
                    </ha-icon>
                </div>

                <!-- Content (the follow fields, a number box, or the Color Picker) -->
                ${isExpanded && follows ? html`
                    <div class="editor-item-content">
                        ${renderFollowPanel(this.editor, path, null, /** @type {any} */ (color), this._formatStateLabel(state), this.valueKind === 'number' ? 'number' : 'color', undefined, true)}
                    </div>
                ` : isExpanded && this.valueKind === 'number' ? html`
                    <div class="editor-item-content">
                        <ha-selector
                            .hass=${this.editor.hass}
                            .label=${'Value'}
                            .selector=${{ number: { mode: 'box', step: 'any' } }}
                            .value=${typeof color === 'number' ? color : null}
                            @value-changed=${(e) => this._handleColorChange(state, e)}>
                        </ha-selector>
                    </div>
                ` : isExpanded ? html`
                    <div class="editor-item-content">
                        <lcards-color-picker
                            .hass=${this.editor.hass}
                            .value=${color || ''}
                            .variablePrefixes=${this.variablePrefixes}
                            ?showPreview=${true}
                            ?allowMatchLight=${this.entityId ? this.entityId.startsWith('light.') : (this.allowMatchLight || (this.editor?._isLightEntity ?? false))}
                            .entityId=${this.entityId || this.editor?.config?.entity || ''}
                            @value-changed=${(e) => this._handleColorChange(state, e)}>
                        </lcards-color-picker>
                    </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * Render add state controls
     * @returns {TemplateResult}
     * @private
     */
    _renderAddStateControls() {
        const currentStates = this._getCurrentStates();
        const existingStates = Object.keys(currentStates);
        const availableSuggested = this.suggestedStates.filter(s => !existingStates.includes(s));

        return html`
            <div class="add-state-controls">
                <!-- Quick Add Buttons for Suggested States -->
                ${availableSuggested.length > 0 ? html`
                    <div class="quick-add-section">
                        <div class="field-label">Quick Add States</div>
                        <div class="quick-add-buttons">
                            ${availableSuggested.map(state => html`
                                <ha-button
                                    @click=${() => this._addState(state)}
                                    outlined>
                                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                                    ${this._formatStateLabel(state)}
                                </ha-button>
                            `)}
                        </div>
                    </div>
                ` : html`
                    <div class="no-suggested-states">
                        All suggested states have been added
                    </div>
                `}

                <!-- Custom State Input (if enabled) -->
                ${this.allowCustomStates ? html`
                    <div class="custom-state-input">
                        <ha-selector
                            style="flex:1; min-width:160px;"
                            .hass=${this.editor.hass}
                            .label=${'Custom State Name'}
                            .selector=${{ text: {} }}
                            .value=${this._customStateInput}
                            @value-changed=${this._handleCustomStateInput}
                            @keydown=${this._handleCustomStateKeydown}>
                        </ha-selector>
                        <ha-button
                            variant="brand"
                            @click=${this._addCustomState}
                            ?disabled=${!this._customStateInput.trim()}>
                            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                            Add Custom
                        </ha-button>
                    </div>
                ` : ''}

                <!-- Range Condition Input -->
                ${this.statesOnly ? '' : html`
                <div class="range-condition-input">
                    <div class="field-label">Add Range Condition</div>
                    <div class="range-condition-row">
                        <ha-selector
                            style="width:140px; flex-shrink:0;"
                            .hass=${this.editor.hass}
                            .label=${'Operator'}
                            .value=${this._rangeOperator}
                            .selector=${{
                                select: {
                                    mode: 'dropdown',
                                    options: [
                                        { value: 'above', label: 'Above (>)' },
                                        { value: 'at_least', label: 'At Least (≥)' },
                                        { value: 'below', label: 'Below (<)' },
                                        { value: 'at_most', label: 'At Most (≤)' },
                                        { value: 'between', label: 'Between (inclusive)' },
                                        { value: 'between_exclusive', label: 'Between (exclusive)' }
                                    ]
                                }
                            }}
                            @value-changed=${this._handleRangeOperatorChange}>
                        </ha-selector>
                        <ha-selector
                            style="flex:1; min-width:80px;"
                            .hass=${this.editor.hass}
                            .label=${this._isBetweenOperator() ? 'From' : 'Threshold'}
                            .selector=${{ number: { mode: 'box', step: 0.01 } }}
                            .value=${this._rangeMin === '' ? null : parseFloat(this._rangeMin)}
                            @value-changed=${this._handleRangeMinChange}>
                        </ha-selector>
                        ${this._isBetweenOperator() ? html`
                            <ha-selector
                                style="flex:1; min-width:80px;"
                                .hass=${this.editor.hass}
                                .label=${'To'}
                                .selector=${{ number: { mode: 'box', step: 0.01 } }}
                                .value=${this._rangeMax === '' ? null : parseFloat(this._rangeMax)}
                                @value-changed=${this._handleRangeMaxChange}>
                            </ha-selector>
                        ` : ''}
                        <ha-button
                            style="align-self: center;"
                            variant="brand"
                            @click=${this._addRangeCondition}
                            ?disabled=${!this._isValidRangeForm()}>
                            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                            Add
                        </ha-button>
                    </div>
                </div>`}
            </div>
        `;
    }

    /**
     * Get current color states from config
     * Handles both string (simple) and object (state-based) formats
     * @returns {Object}
     * @private
     */
    _getCurrentStates() {
        const value = this.editor._getConfigValue(this.basePath);

        if (typeof value === 'string') {
            // Convert string to object with 'default' state
            return { default: value };
        } else if (typeof value === 'object' && value !== null) {
            // Copy, not the live reference — callers (_handleColorChange,
            // _deleteState) mutate the returned object in place, and the
            // config value can be a reference shared across multiple
            // overlays (e.g. shield-bubble sections all sharing one
            // baseStyle.color at generation time), so mutating in place
            // would corrupt every overlay still holding that reference.
            return { ...value };
        }

        // Return empty object if no states configured
        return {};
    }

    /**
     * Toggle state expansion
     * @param {string} state - State name
     * @private
     */
    _toggleState(state) {
        if (this._expandedStates.has(state)) {
            this._expandedStates.delete(state);
        } else {
            this._expandedStates.add(state);
        }
        this.requestUpdate();
    }

    /**
     * Handle color change from color picker
     * @param {string} state - State name
     * @param {CustomEvent} e - value-changed event
     * @private
     */
    _handleColorChange(state, e) {
        e?.stopPropagation?.(); // committed through the editor below
        const currentStates = this._getCurrentStates();
        const v = e.detail.value;
        currentStates[state] = this.valueKind === 'number' ? (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) ? 0 : Number(v)) : v;
        this.editor._setConfigValue(this.basePath, currentStates);
        lcardsLog.debug('[ColorSectionV2] Color changed', { state, value: e.detail.value });
    }



    /**
     * Handle custom state input change
     * @param {CustomEvent} e - input event
     * @private
     */
    _handleCustomStateInput(e) {
        // Draft inputs are this section's own: their events must not reach a parent
        // that listens for value-changed (the Astrometrics Studio took a draft
        // threshold as its whole labels block and cleared it).
        e?.stopPropagation?.();
        this._customStateInput = e.detail.value ?? '';
    }

    /**
     * Handle custom state keydown (Enter to add)
     * @param {KeyboardEvent} e - keydown event
     * @private
     */
    _handleCustomStateKeydown(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this._addCustomState();
        }
    }

    /**
     * Add a custom state from text input
     * @private
     */
    _addCustomState() {
        const stateName = (this._customStateInput || '').trim().toLowerCase();

        if (!stateName) {
            this._showError('Please enter a state name');
            return;
        }

        // Validate state name (alphanumeric, underscore, hyphen)
        if (!/^[a-z0-9_-]+$/.test(stateName)) {
            this._showError('State name must be alphanumeric with optional underscores/hyphens');
            return;
        }

        if (this._hasState(stateName)) {
            this._showError(`State "${stateName}" already exists`);
            return;
        }

        this._addState(stateName);

        // Clear input
        this._customStateInput = '';

        lcardsLog.debug('[ColorSectionV2] Added custom state', { state: stateName });
    }

    /**
     * Handle range operator change
     * @param {Event} e
     * @private
     */
    _handleRangeOperatorChange(e) {
        e?.stopPropagation?.();
        this._rangeOperator = /** @type {CustomEvent} */ (e).detail.value;
    }

    /**
     * Handle range min/threshold input
     * @param {CustomEvent} e
     * @private
     */
    _handleRangeMinChange(e) {
        e?.stopPropagation?.();
        const v = e.detail?.value;
        this._rangeMin = v !== null && v !== undefined ? String(v) : '';
    }

    /**
     * Handle range max input (between only)
     * @param {CustomEvent} e
     * @private
     */
    _handleRangeMaxChange(e) {
        e?.stopPropagation?.();
        const v = e.detail?.value;
        this._rangeMax = v !== null && v !== undefined ? String(v) : '';
    }

    /**
     * Whether the current operator takes two bounds (From/To) instead of one
     * @returns {boolean}
     * @private
     */
    _isBetweenOperator() {
        return this._rangeOperator === 'between' || this._rangeOperator === 'between_exclusive';
    }

    /**
     * Validate the current range form inputs
     * @returns {boolean}
     * @private
     */
    _isValidRangeForm() {
        const min = parseFloat(this._rangeMin);
        if (isNaN(min)) return false;
        if (this._isBetweenOperator()) {
            const max = parseFloat(this._rangeMax);
            if (isNaN(max)) return false;
            if (min >= max) return false;
        }
        return true;
    }

    /**
     * Build the DSL key from the current range form state
     * @returns {string}
     * @private
     */
    _buildRangeKey() {
        if (this._isBetweenOperator()) {
            return `${this._rangeOperator}:${this._rangeMin}:${this._rangeMax}`;
        }
        return `${this._rangeOperator}:${this._rangeMin}`;
    }

    /**
     * Add the current range condition to the config
     * @private
     */
    _addRangeCondition() {
        if (!this._isValidRangeForm()) return;

        const key = this._buildRangeKey();

        if (this._hasState(key)) {
            this._showError(`Range condition "${key}" already exists`);
            return;
        }

        this._addState(key);

        // Reset form
        this._rangeMin = '';
        this._rangeMax = '';

        lcardsLog.debug('[ColorSectionV2] Added range condition', { key });
    }

    /**
     * Add a new state with empty color value
     * @param {string} state - State name
     * @private
     */
    _addState(state) {
        const currentStates = this._getCurrentStates();

        if (currentStates[state] !== undefined) {
            // State already exists, skip silently
            lcardsLog.debug('[ColorSectionV2] State already exists:', state);
            return;
        }

        // Add new state with empty value (a number starts at 0: a state needs a number)
        const newStates = { ...currentStates, [state]: this.valueKind === 'number' ? 0 : '' };
        this.editor._setConfigValue(this.basePath, newStates);

        // Auto-expand new state for immediate editing
        this._expandedStates.add(state);
        this.requestUpdate();

        lcardsLog.debug('[ColorSectionV2] Added state', { state });
    }

    /**
     * Delete a state
     * @param {Event} e - Click event
     * @param {string} state - State name
     * @private
     */
    async _deleteState(e, state) {
        e?.stopPropagation?.();

        const confirmed = await this._showConfirmDialog(
            'Delete State',
            `Delete "${state}" state?`
        );

        if (!confirmed) return;

        const currentStates = this._getCurrentStates();
        delete currentStates[state];

        // the setter merges, which cannot take a key out: what is left is written over the map
        if (typeof this.editor._removeConfigPath === 'function') setExact(this.editor, this.basePath, Object.keys(currentStates).length ? currentStates : undefined);
        else if (Object.keys(currentStates).length) this.editor._setConfigValue(this.basePath, currentStates);
        this._expandedStates.delete(state);
        this.requestUpdate();

        lcardsLog.debug('[ColorSectionV2] Deleted state', { state });
    }



    /**     * Resolve color for preview (handles computed tokens and CSS variables)
     * @param {string} color - Color value
     * @returns {string} Resolved color
     * @private
     */
    /** Resolve the actual RGB color for a light entity — used for match-light preview. */
    _resolveMatchLightColor() {
        const entityId = this.entityId || this.editor?.config?.entity || '';
        const entity = entityId ? this.editor?.hass?.states?.[entityId] : null;
        if (!entity || entity.state !== 'on') return 'transparent';
        if (entity.attributes.rgb_color) {
            const [r, g, b] = entity.attributes.rgb_color;
            return `rgb(${r}, ${g}, ${b})`;
        }
        if (entity.attributes.color_temp) {
            const kelvin = entity.attributes.color_temp_kelvin
                ?? Math.round(1000000 / entity.attributes.color_temp);
            const [r, g, b] = ColorUtils.kelvinToRgb(kelvin);
            return `rgb(${r}, ${g}, ${b})`;
        }
        const brightness = entity.attributes.brightness ?? 255;
        const level = Math.round((brightness / 255) * 255);
        return `rgb(${level}, ${Math.round(level * 0.97)}, ${Math.round(level * 0.85)})`;
    }

    /**
     * A value that follows an entity: the follow panel where this editor can
     * write single keys, else a note (the value stays as it is in the YAML).
     * @param {string} path @param {{ map_range: Record<string, any> }} value @param {string} label
     * @param {boolean} [yamlOnly] - a state name the path setters cannot address
     * @private
     */
    _renderFollows(path, value, label, yamlOnly = false) {
        const ed = this.editor;
        if (!yamlOnly && typeof ed._setConfigValue === 'function' && typeof ed._removeConfigPath === 'function') {
            // back to the colour it had (the range's first end): removing it would take the state, or the colour, away
            const first = value?.map_range?.output?.[0];
            const unlink = (typeof first === 'string' || typeof first === 'number')
                ? () => setExact(ed, path, first)
                : undefined;
            return renderFollowPanel(ed, path, null, value, label, this.valueKind === 'number' ? 'number' : 'color', unlink);
        }
        return html`<lcards-message type="info" .message=${`${label} follows an entity. Edit it on the YAML tab.`}></lcards-message>`;
    }

    /**
     * A state back to a plain value: the first end of its range (removing it
     * would take the state out of the list).
     * @param {string} path @param {any} value - the state's `{ map_range }`
     * @private
     */
    _unlinkState(path, value) {
        const first = value?.map_range?.output?.[0];
        setExact(this.editor, path, typeof first === 'string' || typeof first === 'number' ? first : undefined);
    }

    /**
     * Whether a state of this section can follow an entity: the card schema
     * takes map_range here and the editor can write single keys.
     * @param {string} state
     * @private
     */
    _canFollow(state) {
        return !state.includes('.') && canFollow(this.editor, this.editor._getSchemaForPath?.(this.basePath));
    }

    /**
     * Make one state follow an entity. A setting written as one plain value
     * follows whole (the shape it has); a state map keeps its other states.
     * @param {Event} e @param {string} state @param {any} current
     * @private
     */
    _followState(e, state, current) {
        e.stopPropagation();
        // open, so the fields to fill in are there
        this._expandedStates.add(state);
        const output = this.valueKind === 'number'
            ? [0, typeof current === 'number' && current > 0 ? current : 100]
            : [typeof current === 'string' && current ? current : 'var(--lcars-blue)', 'var(--lcars-red)'];
        const follows = { map_range: { input: [0, 100], output } };
        const whole = this.editor._getConfigValue(this.basePath);
        if (whole === null || typeof whole !== 'object') {
            setExact(this.editor, this.basePath, follows);
        } else {
            this.editor._setConfigValue(`${this.basePath}.${state}`, follows);
        }
    }

    _resolveColorForPreview(color) {
        if (!color || typeof color !== 'string') return 'transparent';

        // Resolve match-light / match-brightness before any further parsing
        if (color === 'match-light') return this._resolveMatchLightColor();

        if (color.includes('match-brightness')) {
            const entityId = this.entityId || this.editor?.config?.entity || '';
            const entity = entityId ? this.editor?.hass?.states?.[entityId] : null;
            const alpha = (entity?.state === 'on')
                ? ((entity.attributes.brightness ?? 255) / 255).toFixed(3)
                : '1';
            color = color.replace(/match-brightness/g, alpha);
        }

        if (color.includes('match-light')) {
            color = color.replace(/match-light/g, this._resolveMatchLightColor());
        }

        return resolveColor(color, { concrete: true, element: this, fallback: color });
    }

    /**     * Format state name as readable label
     * @param {string} state - State name
     * @returns {string} Formatted label
     * @private
     */
    _formatStateLabel(state) {
        // Range DSL keys — format for display
        if (state.startsWith('above:')) return `Above ${state.slice(6)}`;
        if (state.startsWith('at_least:')) return `At Least ${state.slice(9)}`;
        if (state.startsWith('below:')) return `Below ${state.slice(6)}`;
        if (state.startsWith('at_most:')) return `At Most ${state.slice(8)}`;
        const betweenExclusive = state.match(/^between_exclusive:(-?[\d.]+):(-?[\d.]+)$/);
        if (betweenExclusive) return `Between ${betweenExclusive[1]}–${betweenExclusive[2]} (exclusive)`;
        const between = state.match(/^between:(-?[\d.]+):(-?[\d.]+)$/);
        if (between) return `Between ${between[1]}–${between[2]}`;

        return state
            .split(/[-_]/)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    /**
     * Check if state exists
     * @param {string} state - State name
     * @returns {boolean}
     * @private
     */
    _hasState(state) {
        const currentStates = this._getCurrentStates();
        return currentStates[state] !== undefined;
    }

    /**
     * Show error message
     * @param {string} message - Error message
     * @private
     */
    async _showError(message) {
        await this._showDialog('Error', message, 'error');
        lcardsLog.warn('[ColorSectionV2] Error', { message });
    }

    /**
     * Show HA-style dialog
     * @param {string} title - Dialog title
     * @param {string} message - Dialog message (supports HTML)
     * @param {string} type - Dialog type: 'info', 'warning', 'error'
     * @private
     */
    async _showDialog(title, message, type = 'info') {
        return new Promise((resolve) => {
            const dialog = document.createElement('ha-dialog');
            dialog.headerTitle = title;
            dialog.open = true;

            const content = document.createElement('div');
            // Plain text: messages carry user ids and error texts (no markup parsing)
            content.textContent = message;
            content.style.whiteSpace = 'pre-line';
            content.style.padding = '16px';
            dialog.appendChild(content);

            const closeButton = document.createElement('ha-button');
            closeButton.textContent = 'OK';
            closeButton.autofocus = true;
            closeButton.addEventListener('click', () => {
                dialog.open = false; // ha-dialog has no close(); the 'closed' listener removes it
                resolve(undefined);
            });

            dialog.appendChild(createDialogFooter({ primary: [closeButton] }));

            onDialogClosed(dialog, () => {
                dialog.remove();
            });

            mountDialogNearHomeAssistant(dialog, this);
        });
    }

    /**
     * Show HA-style confirmation dialog
     * @param {string} title - Dialog title
     * @param {string} message - Dialog message (supports HTML)
     * @returns {Promise<boolean>} True if confirmed
     * @private
     */
    async _showConfirmDialog(title, message) {
        return new Promise((resolve) => {
            const dialog = document.createElement('ha-dialog');
            dialog.headerTitle = title;
            dialog.open = true;

            const content = document.createElement('div');
            // Plain text: messages carry user ids and error texts (no markup parsing)
            content.textContent = message;
            content.style.whiteSpace = 'pre-line';
            content.style.padding = '16px';
            content.style.lineHeight = '1.5';
            dialog.appendChild(content);

            // Cancel button
            const cancelButton = document.createElement('ha-button');
            cancelButton.textContent = 'Cancel';
            cancelButton.setAttribute('appearance', 'plain');
            cancelButton.autofocus = true;
            cancelButton.addEventListener('click', () => {
                dialog.open = false;
                resolve(false);
            });

            // Confirm button
            const confirmButton = document.createElement('ha-button');
            confirmButton.textContent = 'Delete';
            confirmButton.setAttribute('variant', 'danger');
            confirmButton.addEventListener('click', () => {
                dialog.open = false;
                resolve(true);
            });

            dialog.appendChild(createDialogFooter({ secondary: [cancelButton], primary: [confirmButton] }));

            onDialogClosed(dialog, () => {
                dialog.remove();
            });

            mountDialogNearHomeAssistant(dialog, this);
        });
    }
}

if (!customElements.get('lcards-color-section-v2')) customElements.define('lcards-color-section-v2', LCARdSColorSectionV2);
