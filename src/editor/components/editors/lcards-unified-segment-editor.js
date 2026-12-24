/**
 * @fileoverview LCARdS Unified Segment Editor
 *
 * Handles both pre-defined (dpad) and custom (svg) segments using consistent object-based schema.
 * Both modes now use keyed objects with 'default' inheritance pattern.
 *
 * @element lcards-unified-segment-editor
 * @fires value-changed - When segment configuration changes
 *
 * @property {Object} editor - Parent editor instance
 * @property {'dpad'|'custom'} mode - Editor mode
 * @property {string|null} componentType - For non-dpad predefined components (e.g. 'alert').
 *   When set, overrides the config path prefix from 'dpad' or 'svg' to the component name.
 * @property {Object} segments - Segment configurations (keyed by ID)
 * @property {Array<string>} predefinedSegmentIds - For dpad/component mode (segment IDs to display)
 * @property {Array<string>} discoveredSegmentIds - For custom mode (IDs found in SVG)
 * @property {Boolean} showDefaults - Show "Default" section
 * @property {Array<string>|null} only - Render just these segments (no Add Segment): one part
 *   in the SVG parts editor, or [] for the defaults alone
 * @property {'segments'|'groups'} scope - What the rows are: the drawing's segments, or its
 *   groups (src/cards/svg-groups.js). A group row is a segment row for all the group's
 *   parts: the same entity, actions and style, plus the attribute, lighting the parts in
 *   order by value, and the card's animations aimed at the group.
 * @property {Record<string, any>} groupInfo - scope groups: the resolved groups by name
 *   ({ type, ids }), and `fromDrawing` (a Set of the names the drawing declares)
 */

import { LitElement, html, css } from 'lit';
import '../shared/lcards-form-section.js';
import '../shared/lcards-form-field.js';
import '../shared/lcards-message.js';
import './lcards-multi-action-editor.js';
import './lcards-color-section-v2.js';
import '../lcards-animation-editor.js';
import { showPromptDialog } from '../../../views/layout-edit-dialogs.js';
import { renderFollowable, watchEditorConfig, unwatchEditorConfig } from '../shared/follow-entity-field.js';

export class LCARdSUnifiedSegmentEditor extends LitElement {
    static get properties() {
        return {
            editor: { type: Object },
            mode: { type: String },          // 'dpad' | 'custom'
            componentType: { type: String }, // e.g. 'alert' — overrides config path prefix
            segments: { type: Object },      // Always object, keyed by segment ID
            predefinedSegmentIds: { type: Array },  // For dpad/component: ['center', 'up', ...]
            discoveredSegmentIds: { type: Array },  // For custom: IDs found in SVG
            showDefaults: { type: Boolean },
            only: { attribute: false },
            scope: { type: String },
            groupInfo: { attribute: false },
            hass: { type: Object },
            _expandedSegments: { type: Set, state: true }
        };
    }

    constructor() {
        super();
        /** @type {any} */
        this.editor = undefined;
        /** @type {any} */
        this.hass = undefined;
        this.mode = 'custom';
        this.componentType = null;
        this.segments = {};
        this.predefinedSegmentIds = [];
        this.discoveredSegmentIds = [];
        /** @type {string[]|null} */
        this.only = null;
        /** @type {'segments'|'groups'} */
        this.scope = 'segments';
        /** @type {{ groups: Record<string, any>, fromDrawing: Set<string> }|null} */
        this.groupInfo = null;
        this.showDefaults = false;
        this._expandedSegments = new Set();
    }

    /**
     * Return the config path prefix used for this segment editor.
     * When componentType is set (e.g. 'alert'), that is used verbatim.
     * Otherwise falls back to 'dpad' or 'svg' depending on mode.
     * @private
     * @returns {string}
     */
    _getBasePrefix() {
        if (this.componentType) return this.componentType;
        return this.mode === 'dpad' ? 'dpad' : 'svg';
    }

    static get styles() {
        return css`
            :host {
                display: block;
            }

            .segments-list {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }

            .add-button {
                margin-top: 16px;
            }

            .section-label {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color, #212121);
                font-size: var(--ha-font-size-m);
                margin-bottom: 8px;
            }

            .section-description {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #727272);
                margin-bottom: 12px;
            }

            .form-row {
                display: flex;
                flex-direction: column;
                gap: 8px;
                margin-bottom: 12px;
            }

            .form-row label {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color, #212121);
                font-size: var(--ha-font-size-m);
            }

            .helper-text {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #727272);
                margin-top: 4px;
            }

            .delete-button {
                margin-top: 16px;
            }

            .pair {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: var(--ha-space-2);
            }

            lcards-form-section ha-selector {
                display: block;
                margin-bottom: var(--ha-space-3);
            }
        `;
    }

    /**
     * Get list of segment IDs to render
     * @returns {Array<string>}
     * @private
     */
    _getSegmentIdList() {
        if (Array.isArray(this.only)) return this.only;
        if (this.mode === 'dpad') {
            return this.predefinedSegmentIds;
        } else {
            // For custom mode: show discovered IDs + any user-configured IDs not yet discovered
            const configuredIds = Object.keys(this.segments || {}).filter(id => id !== 'default');
            const allIds = new Set([...this.discoveredSegmentIds, ...configuredIds]);
            return Array.from(allIds);
        }
    }

    /**
     * Get icon for segment
     * @param {string} segmentId
     * @returns {string}
     * @private
     */
    _getSegmentIcon(segmentId) {
        if (this.mode === 'dpad') {
            const iconMap = {
                'center': 'mdi:gamepad-round',
                'up': 'mdi:gamepad-up',
                'down': 'mdi:gamepad-down',
                'left': 'mdi:gamepad-left',
                'right': 'mdi:gamepad-right',
                'up-left': 'mdi:numeric-1-circle',
                'up-right': 'mdi:numeric-2-circle',
                'down-left': 'mdi:numeric-3-circle',
                'down-right': 'mdi:numeric-4-circle'
            };
            return iconMap[segmentId] || 'mdi:vector-square';
        } else {
            return 'mdi:vector-square';
        }
    }

    /**
     * Format segment label for display
     * @param {string} segmentId
     * @returns {string}
     * @private
     */
    _formatSegmentLabel(segmentId) {
        if (!segmentId) return 'Segment';
        return segmentId.split('-').map(word =>
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
    }

    /**
     * Get base config path for segment
     * @param {string} segmentId
     * @returns {string}
     * @private
     */
    _getBasePath(segmentId) {
        return `${this._getBasePrefix()}.${this.scope === 'groups' ? 'groups' : 'segments'}.${segmentId}`;
    }

    /**
     * Point at a row's segments in the preview: outlined while the mouse is over the
     * row, pulsed when the row is opened (touch has no hover).
     * @param {string[]|null} ids @param {boolean} [pulse]
     */
    _spot(ids, pulse = false) {
        this.editor?._highlightSegments?.(ids, { pulse });
    }

    /** The preview highlight for a row: this segment, or the group's segments. @param {string} id */
    _rowIds(id) {
        return this.scope === 'groups' ? (this.groupInfo?.groups?.[id]?.ids ?? []) : [id];
    }

    /**
     * The segment's attribute field: what its state colours follow in place of the
     * entity's state. Offered once the segment has an entity, its own or the card's.
     * @param {string} segmentId
     * @returns {TemplateResult|string}
     * @private
     */
    _renderSegmentAttribute(segmentId) {
        const base = this._getBasePath(segmentId);
        const entity = this.editor._getConfigValue(`${base}.entity`) || this.editor?.config?.entity;
        if (!entity) return '';
        return html`
            <ha-selector .hass=${this.hass} .label=${'Attribute'} .required=${false}
                .helper=${'Follow an attribute of the entity in place of its state (a light\'s brightness, a climate\'s hvac_action).'}
                .selector=${{ attribute: { entity_id: entity } }}
                .value=${this.editor._getConfigValue(`${base}.attribute`) ?? ''}
                @value-changed=${(/** @type {CustomEvent} */ e) => this._setOrRemove(`${base}.attribute`, e.detail.value)}></ha-selector>`;
    }

    /** Set a value, or remove the key when it is emptied. @param {string} path @param {any} value */
    _setOrRemove(path, value) {
        if (value === undefined || value === null || value === '') this.editor._removeConfigPath(path);
        else this.editor._setConfigValue(path, value);
    }

    /**
     * A group row: what a segment row has, for every part of the group at once.
     * @param {string} name
     * @returns {TemplateResult}
     * @private
     */
    _renderGroup(name) {
        const base = this._getBasePath(name);
        const own = this.segments?.[name] || {};
        const group = this.groupInfo?.groups?.[name] ?? { type: 'state', ids: [] };
        const count = group.ids?.length ?? 0;
        const isExpanded = this._expandedSegments.has(name);
        const entity = own.entity ?? group.entity ?? '';
        const level = group.type === 'level';
        const [low, high] = Array.isArray(own.input) ? own.input : [0, 100];
        const animations = (this.editor?.config?.animations ?? []).filter((/** @type {any} */ a) => a?.target === name);
        const summary = [
            `${count} segment${count === 1 ? '' : 's'}`,
            entity ? (level ? `light in order with ${entity}` : `follow ${entity}`) : 'no entity yet',
        ].join(' · ');
        return html`
            <lcards-form-section
                header="${name}"
                secondary="${summary}"
                icon="${level ? 'mdi:signal-cellular-3' : 'mdi:group'}"
                ?expanded=${isExpanded}
                ?outlined=${true}
                headerLevel="4"
                @pointerenter=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._spot(this._rowIds(name)); }}
                @pointerleave=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._spot(null); }}
                @expanded-changed=${(/** @type {CustomEvent} */ e) => this._handleSegmentToggle(name, e)}>
                ${isExpanded ? html`
                    <ha-selector .hass=${this.hass} .label=${'Entity'} .required=${false}
                        .helper=${'Every segment of the group follows it (default: the card\'s entity). A segment\'s own settings win over its group.'}
                        .selector=${{ entity: {} }}
                        .value=${entity}
                        @value-changed=${(/** @type {CustomEvent} */ e) => this._setOrRemove(`${base}.entity`, e.detail.value)}></ha-selector>
                    ${entity ? html`
                        <ha-selector .hass=${this.hass} .label=${'Attribute'} .required=${false}
                            .helper=${'Follow an attribute of the entity in place of its state.'}
                            .selector=${{ attribute: { entity_id: entity } }}
                            .value=${own.attribute ?? ''}
                            @value-changed=${(/** @type {CustomEvent} */ e) => this._setOrRemove(`${base}.attribute`, e.detail.value)}></ha-selector>
                        <ha-selector .hass=${this.hass} .label=${'Light the segments in order by value'} .required=${false}
                            .helper=${'The segments light one by one, first to last, as the value rises. A lit segment takes the active colour (number colours such as above:80 still apply), an unlit one the inactive colour.'}
                            .selector=${{ boolean: {} }}
                            .value=${level}
                            @value-changed=${(/** @type {CustomEvent} */ e) => this.editor._setConfigValue(`${base}.type`, e.detail.value ? 'level' : 'state')}></ha-selector>
                        ${level ? html`<div class="pair">
                            ${['None lit at', 'All lit at'].map((label, i) => html`<ha-selector .hass=${this.hass} .label=${label} .required=${false}
                                .selector=${{ number: { mode: 'box' } }} .value=${i === 0 ? low : high}
                                @value-changed=${(/** @type {CustomEvent} */ e) => {
                                    const next = [low, high];
                                    next[i] = Number(e.detail.value);
                                    this.editor._setConfigValue(`${base}.input`, next);
                                }}></ha-selector>`)}
                        </div>` : ''}
                    ` : ''}

                    ${this._renderSegmentStyle(name)}

                    <lcards-form-section header="Actions" icon="mdi:gesture-tap"
                        description=${`For every segment of the group${entity && !level ? ' (default: a tap opens more-info)' : ''}`}
                        ?expanded=${false}>
                        <lcards-multi-action-editor
                            .cardConsole=${this.editor?.config?.console}
                            .hass=${this.hass}
                            .actions=${this._getSegmentActions(name)}
                            @value-changed=${(/** @type {CustomEvent} */ e) => this._handleSegmentActionsChange(name, e)}>
                        </lcards-multi-action-editor>
                    </lcards-form-section>

                    <lcards-form-section header="Animations" icon="mdi:animation"
                        description="Run over the group's segments in their order (also listed on the Effects tab)"
                        ?expanded=${false}>
                        <lcards-animation-editor
                            .hass=${this.hass}
                            .animations=${animations}
                            .cardElement=${this.editor._cardElement}
                            .groupTargets=${this.groupInfo?.groups ?? null}
                            fixedTarget=${name}
                            @animations-changed=${(/** @type {CustomEvent} */ e) => this._setGroupAnimations(name, e.detail.value || [])}>
                        </lcards-animation-editor>
                    </lcards-form-section>
                ` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * The card's animations with this group's replaced (each aimed at the group).
     * @param {string} name @param {any[]} next
     */
    _setGroupAnimations(name, next) {
        const others = (this.editor?.config?.animations ?? []).filter((/** @type {any} */ a) => a?.target !== name);
        const all = [...others, ...next.map((/** @type {any} */ a) => ({ ...a, target: name }))];
        this.editor._updateConfig({ animations: all.length ? all : undefined });
    }

    /**
     * Delete segment configuration
     * @param {string} segmentId
     * @private
     */
    _deleteSegment(segmentId) {
        const newSegments = { ...this.segments };
        delete newSegments[segmentId];
        this.editor._setConfigValue(`${this._getBasePrefix()}.segments`, newSegments);
    }

    /**
     * Handle add segment button click
     * @private
     */
    async _handleAddSegment() {
        const segmentId = await showPromptDialog({
            title: 'Add segment',
            message: 'The segment ID must match an element id in your SVG.',
            label: 'Segment ID',
            confirmText: 'Add',
        });
        if (segmentId) {
            const basePath = `svg.segments.${segmentId.trim()}`;
            // Create empty segment config to make it appear
            this.editor._setConfigValue(`${basePath}.tap_action`, { action: 'none' });
        }
    }

    render() {
        const segmentIds = this._getSegmentIdList();

        return html`
            ${this.showDefaults ? this._renderDefaultSection() : ''}

            <div class="segments-list">
                ${segmentIds.map(id => this._renderSegment(id))}
            </div>

            ${this.mode === 'custom' && !Array.isArray(this.only) ? html`
                <ha-button
                    class="add-button"
                    appearance="filled"
                    variant="brand"
                    @click=${this._handleAddSegment}>
                    <ha-icon slot="start" icon="mdi:plus"></ha-icon>
                    Add Segment
                </ha-button>
            ` : ''}
        `;
    }

    /**
     * Render default configuration section
     * @returns {TemplateResult}
     * @private
     */
    _renderDefaultSection() {
        const basePath = `${this._getBasePrefix()}.segments.default`;
        const defaultConfig = this.segments?.default || {};

        return html`
            <lcards-form-section
                header="Default Configuration"
                description="Applied to all segments unless overridden"
                icon="mdi:cog-outline"
                ?expanded=${true}
                ?outlined=${true}>

                <!-- Default Actions -->
                <div class="section-label">Default Actions</div>
                <div class="section-description">
                    Applied to all segments unless overridden (${basePath})
                </div>
                <lcards-multi-action-editor
                    .cardConsole=${this.editor?.config?.console}
                    .hass=${this.hass}
                    .actions=${this._getDefaultActions()}
                    @value-changed=${this._handleDefaultActionsChange}>
                </lcards-multi-action-editor>

                <!-- Default Style -->
                <lcards-form-section
                    header="Default SVG Style"
                    description="Default SVG styling properties"
                    icon="mdi:palette-outline"
                    ?expanded=${false}>

                    <lcards-color-section-v2
                        .editor=${this.editor}
                        .config=${this.editor.config}
                        basePath="${basePath}.style.fill"
                        header="Fill"
                        description="SVG fill colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    <lcards-color-section-v2
                        .editor=${this.editor}
                        .config=${this.editor.config}
                        basePath="${basePath}.style.stroke"
                        header="Stroke"
                        description="SVG stroke colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    ${this._renderStrokeWidth(basePath, 'SVG stroke width (number or string)')}
                </lcards-form-section>

                <!-- Default Animations -->
                <lcards-form-section
                    header="Default Segment Animations"
                    description="Default animations for all segments"
                    icon="mdi:animation"
                    ?expanded=${false}>

                    <lcards-message type="info">
                        <p style="margin: 0; font-size: var(--ha-font-size-m); line-height: 1.4;">
                            These animations apply to <strong>all segments</strong> unless overridden. For card-wide animations, use the Effects tab.
                        </p>
                    </lcards-message>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${defaultConfig.animations || []}
                        .cardElement=${this.editor._cardElement}
                        @animations-changed=${(e) => {
                            this.editor._setConfigValue(`${basePath}.animations`, e.detail.value);
                        }}>
                    </lcards-animation-editor>
                </lcards-form-section>
            </lcards-form-section>
        `;
    }

    /**
     * Get default actions
     * @returns {Object}
     * @private
     */
    _getDefaultActions() {
        const defaultConfig = this.segments?.default || {};
        return {
            tap_action: defaultConfig.tap_action || { action: 'none' },
            hold_action: defaultConfig.hold_action || { action: 'none' },
            double_tap_action: defaultConfig.double_tap_action || { action: 'none' }
        };
    }

    /**
     * Handle default actions change
     * @param {CustomEvent} event
     * @private
     */
    _handleDefaultActionsChange(event) {
        const actions = event.detail.value;
        const basePath = `${this._getBasePrefix()}.segments.default`;

        // Update each action
        ['tap_action', 'hold_action', 'double_tap_action'].forEach(key => {
            if (actions[key]?.action !== 'none') {
                this.editor._setConfigValue(`${basePath}.${key}`, actions[key]);
            } else {
                // Remove action if set to 'none'
                const currentConfig = this.editor._getConfigValue(basePath) || {};
                const updatedConfig = { ...currentConfig };
                delete updatedConfig[key];
                this.editor._setConfigValue(basePath, updatedConfig);
            }
        });
    }

    /**
     * Render individual segment
     * @param {string} segmentId
     * @returns {TemplateResult}
     * @private
     */
    _renderSegment(segmentId) {
        if (this.scope === 'groups') return this._renderGroup(segmentId);
        const segment = this.segments?.[segmentId] || {};
        const icon = this._getSegmentIcon(segmentId);
        const label = this._formatSegmentLabel(segmentId);
        const isExpanded = this._expandedSegments.has(segmentId);
        const isPredefined = this.mode === 'dpad' || !!this.componentType;
        const isDiscovered = this.discoveredSegmentIds.includes(segmentId);

        return html`
            <lcards-form-section
                header="${label}"
                secondary="${segmentId}"
                icon="${icon}"
                ?expanded=${isExpanded}
                ?outlined=${true}
                headerLevel="4"
                @pointerenter=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._spot(this._rowIds(segmentId)); }}
                @pointerleave=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._spot(null); }}
                @expanded-changed=${(e) => this._handleSegmentToggle(segmentId, e)}>

                ${isExpanded ? html`
                    <!-- Show manual selector field for custom mode if not auto-discovered -->
                    ${!isPredefined && !isDiscovered ? html`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${'CSS Selector'}
                            .helper=${'Element selector (e.g., #id, .class, [data-segment=\'name\'])'}
                            .selector=${{ text: {} }}
                            .value=${this.editor._getConfigValue(`${this._getBasePath(segmentId)}.selector`) || ''}
                            @value-changed=${(e) => this.editor._setConfigValue(`${this._getBasePath(segmentId)}.selector`, e.detail.value)}>
                        </ha-selector>
                    ` : ''}

                    <!-- Entity Override -->
                    <div class="form-row">
                        <label>Entity Override</label>
                        <ha-entity-picker
                            .hass=${this.hass}
                            .value=${this.editor._getConfigValue(`${this._getBasePath(segmentId)}.entity`) || ''}
                            @value-changed=${(e) => this.editor._setConfigValue(`${this._getBasePath(segmentId)}.entity`, e.detail.value)}
                            allow-custom-entity>
                        </ha-entity-picker>
                        <div class="helper-text">Optional entity for this segment (overrides card entity)</div>
                    </div>

                    <!-- Attribute: of the segment's entity, else the card's -->
                    ${this._renderSegmentAttribute(segmentId)}

                    <!-- Actions -->
                    <div class="section-label">Actions</div>
                    <div class="section-description">
                        Override default actions for this segment
                    </div>
                    <lcards-multi-action-editor
                        .cardConsole=${this.editor?.config?.console}
                        .hass=${this.hass}
                        .actions=${this._getSegmentActions(segmentId)}
                        @value-changed=${(e) => this._handleSegmentActionsChange(segmentId, e)}>
                    </lcards-multi-action-editor>

                    <!-- Animations -->
                    ${this._renderSegmentAnimations(segmentId)}

                    <!-- SVG Style -->
                    ${this._renderSegmentStyle(segmentId)}

                    <!-- Delete Button (custom mode only) -->
                    ${!isPredefined ? html`
                        <ha-button
                            class="delete-button"
                            appearance="filled"
                            variant="danger"
                            @click=${() => this._deleteSegment(segmentId)}>
                            <ha-icon slot="start" icon="mdi:delete"></ha-icon>
                            Delete Segment
                        </ha-button>
                    ` : ''}
                ` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * Handle segment toggle
     * @param {string} segmentId
     * @param {CustomEvent} event
     * @private
     */
    _handleSegmentToggle(segmentId, event) {
        // a nested section's toggle bubbles here too: only the row's own counts
        if (event.target !== event.currentTarget) return;
        if (event.detail.expanded) {
            this._spot(this._rowIds(segmentId), true);
            this._expandedSegments.add(segmentId);
        } else {
            this._expandedSegments.delete(segmentId);
        }
        this.requestUpdate();
    }

    /**
     * Get segment actions
     * @param {string} segmentId
     * @returns {Object}
     * @private
     */
    _getSegmentActions(segmentId) {
        const segmentConfig = this.segments?.[segmentId] || {};
        return {
            tap_action: segmentConfig.tap_action || { action: 'none' },
            hold_action: segmentConfig.hold_action || { action: 'none' },
            double_tap_action: segmentConfig.double_tap_action || { action: 'none' }
        };
    }

    /**
     * Handle segment actions change
     * @param {string} segmentId
     * @param {CustomEvent} event
     * @private
     */
    _handleSegmentActionsChange(segmentId, event) {
        const actions = event.detail.value;
        const basePath = this._getBasePath(segmentId);

        // Update each action
        ['tap_action', 'hold_action', 'double_tap_action'].forEach(key => {
            if (actions[key]?.action !== 'none') {
                this.editor._setConfigValue(`${basePath}.${key}`, actions[key]);
            } else if (this.scope === 'groups') {
                // a group: only what is set is removed, so an untouched group stays the drawing's
                if (this.editor._getConfigValue(`${basePath}.${key}`) !== undefined) this.editor._removeConfigPath(`${basePath}.${key}`);
            } else {
                // Remove action if set to 'none'
                const currentConfig = this.editor._getConfigValue(basePath) || {};
                const updatedConfig = { ...currentConfig };
                delete updatedConfig[key];
                this.editor._setConfigValue(basePath, updatedConfig);
            }
        });
    }

    /**
     * Render segment animations section
     * @param {string} segmentId
     * @returns {TemplateResult}
     * @private
     */
    _renderSegmentAnimations(segmentId) {
        const basePath = this._getBasePath(segmentId);
        const segmentConfig = this.segments?.[segmentId] || {};
        const animations = segmentConfig.animations || [];

        // Check if this card has component-level animations (system animations).
        // When it does, alert the user so they understand the context.
        const hasComponentAnimations = (this.editor._cardElement?._componentAnimations?.length ?? 0) > 0;

        return html`
            <lcards-form-section
                header="Segment Animations"
                description="Animations triggered only when this specific segment is interacted with"
                icon="mdi:animation"
                ?expanded=${false}>

                ${hasComponentAnimations ? html`
                    <lcards-message type="warning">
                        This component has card-level animations (Effects tab). Segment animations run alongside them,
                        so don't repeat a preset here.
                    </lcards-message>
                ` : html`
                    <lcards-message type="info">
                        <p style="margin: 0; font-size: var(--ha-font-size-m); line-height: 1.4;">
                            These animations trigger <strong>only for this segment</strong>. For card-wide animations, use the Effects tab.
                        </p>
                    </lcards-message>
                `}

                <lcards-animation-editor
                    .hass=${this.hass}
                    .animations=${animations}
                    .cardElement=${this.editor._cardElement}
                    @animations-changed=${(e) => {
                        this.editor._setConfigValue(`${basePath}.animations`, e.detail.value);
                    }}>
                </lcards-animation-editor>
            </lcards-form-section>
        `;
    }

    /**
     * Render segment style section
     * @param {string} segmentId
     * @returns {TemplateResult}
     * @private
     */
    _renderSegmentStyle(segmentId) {
        const basePath = this._getBasePath(segmentId);
        const group = this.scope === 'groups';

        return html`
            <lcards-form-section
                header=${group ? 'Colours and style' : 'SVG Style Override'}
                description=${group ? 'State colours for every segment of the group (default: the drawing\'s colours)' : 'Override default SVG styling'}
                icon="mdi:palette-outline"
                ?expanded=${false}>

                <lcards-color-section-v2
                    .editor=${this.editor}
                    .config=${this.editor.config}
                    basePath="${basePath}.style.fill"
                    header="Fill"
                    description="SVG fill colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this.editor}
                    .config=${this.editor.config}
                    basePath="${basePath}.style.stroke"
                    header="Stroke"
                    description="SVG stroke colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                ${this._renderStrokeWidth(basePath, 'SVG stroke width (overrides default)')}
                ${this._renderOpacity(basePath)}
            </lcards-form-section>
        `;
    }

    /**
     * The stroke width of a segment, a group or the default: a text field (a number
     * or a CSS length), with the link button where the setting can follow an entity.
     * @param {string} basePath @param {string} helper
     * @private
     */
    _renderStrokeWidth(basePath, helper) {
        const path = `${basePath}.style.stroke-width`;
        const value = this.editor._getConfigValue(path);
        return renderFollowable(this.editor, path, 'Stroke width', html`
            <ha-selector
                .hass=${this.hass}
                .label=${'Stroke Width'}
                .helper=${helper}
                .selector=${{ text: {} }}
                .value=${typeof value === 'object' || value === undefined || value === null ? '' : value}
                @value-changed=${(/** @type {CustomEvent} */ e) => this.editor._setConfigValue(path, e.detail.value)}>
            </ha-selector>`);
    }

    /**
     * The opacity of a segment or a group, with the link button where it can follow an entity.
     * @param {string} basePath
     * @private
     */
    _renderOpacity(basePath) {
        const path = `${basePath}.style.opacity`;
        const value = this.editor._getConfigValue(path);
        return renderFollowable(this.editor, path, 'Opacity', html`
            <ha-selector
                .hass=${this.hass}
                .label=${'Opacity'}
                .helper=${'SVG opacity (0.0 = transparent, 1.0 = opaque)'}
                .selector=${{ number: { min: 0, max: 1, step: 0.1, mode: 'box' } }}
                .value=${typeof value === 'number' ? value : ''}
                @value-changed=${(/** @type {CustomEvent} */ e) => this.editor._setConfigValue(path, e.detail.value)}>
            </ha-selector>`);
    }

    /** @param {Map<string, any>} changed */
    updated(changed) {
        super.updated(changed);
        // the follow button and panel write through the card editor, which does not re-render this child
        watchEditorConfig(this);
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        unwatchEditorConfig(this);
    }
}

if (!customElements.get('lcards-unified-segment-editor')) customElements.define('lcards-unified-segment-editor', LCARdSUnifiedSegmentEditor);
