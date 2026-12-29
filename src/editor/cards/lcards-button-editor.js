/**
 * @fileoverview LCARdS Button Editor
 *
 * Visual editor for LCARdS Button card using declarative configuration.
 * Simplified from 617 lines to ~150 lines using the base editor's _renderFromConfig() method.
 */

import { html } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { LCARdSBaseEditor } from '../base/LCARdSBaseEditor.js';
import { LCARdSFormFieldHelper as FormField } from '../components/shared/lcards-form-field.js';
import { editorComponentStyles } from '../base/editor-component-styles.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { getComponent, getComponentNames, getComponentsForCard } from '../../core/packs/components/index.js';
import '../components/shared/lcards-message.js';
import '../components/yaml/lcards-yaml-editor.js';
import { isInteractive } from '../../utils/button-interactive.js';
// Import shared form components
import '../components/shared/lcards-form-section.js';
// Import specialized editor components
import '../components/editors/lcards-grid-layout.js';
import '../components/editors/lcards-color-section-v2.js';
import '../components/shared/lcards-color-picker.js';
import '../components/editors/lcards-multi-text-editor-v2.js';
import '../components/editors/lcards-icon-editor.js';
import '../components/editors/lcards-border-editor.js';
import '../components/editors/lcards-unified-segment-editor.js';
import '../components/editors/lcards-svg-parts-editor.js';
import { drawingGroups } from '../../cards/svg-groups.js';
import '../components/shared/lcards-asset-source-picker.js';
import '../components/editors/lcards-multi-action-editor.js';
// Import animation and filter components
import '../components/lcards-animation-editor.js';
import '../components/lcards-filter-editor.js';
import '../components/lcards-background-animation-editor.js';
import '../components/lcards-shape-texture-editor.js';
// Import dashboard components
import '../components/dashboard/lcards-rules-dashboard.js';
// Import datasource components
import '../components/datasources/lcards-datasource-editor-tab.js';
// Import template components
import '../components/templates/lcards-template-evaluation-tab.js';
import '../components/provenance/lcards-provenance-tab.js';

export class LCARdSButtonEditor extends LCARdSBaseEditor {

    constructor() {
        super();
        /** @type {any} */
        this.editor = undefined;
        this.cardType = 'button';
        this._cardElement = null;
        /** @type {{ src: string, content: string|null }|null} the loaded svg.src drawing (for its ids and groups) */
        this._svgSrcLoaded = null;
    }

    /**
     * Build dropdown options for the button preset selector.
     * Queries StylePresetManager so third-party pack presets appear automatically.
     * Labels are derived from the preset key (e.g. 'bar-label-left' → 'Bar Label Left').
     *
     * @returns {Array<{value: string, label: string}>}
     * @private
     */
    _getButtonPresetOptions() {
        const spm = window.lcards?.core?.stylePresetManager;
        if (!spm) return [];
        return spm.getAvailablePresets('button').map(name => ({
            value: name,
            label: name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
        }));
    }

    static get styles() {
        return [super.styles, editorComponentStyles];
    }

    /**
     * Called after first render - reliable initialization point
     * @override
     */
    firstUpdated() {
        super.firstUpdated?.(/** @type {any} */ ({}));
        this._tryFindCardElement();
    }

    /**
     * Try to find card element with retries
     * @private
     */
    _tryFindCardElement() {
        let attempts = 0;
        const maxAttempts = 10;

        const tryFind = () => {
            attempts++;
            this._findCardElement();

            if (!this._cardElement && attempts < maxAttempts) {
                requestAnimationFrame(tryFind);
            }
        };

        requestAnimationFrame(tryFind);
    }

    /**
     * Point at segments in the preview card (LCARdSButton.highlightSegments): from a row
     * or a pill of the Segments tab. null clears.
     * @param {string[]|null} ids
     * @param {{ pulse?: boolean }} [options]
     */
    _highlightSegments(ids, options) {
        if (!this._cardElement?.isConnected) this._findCardElement();
        /** @type {any} */ (this._cardElement)?.highlightSegments?.(ids, options);
    }

    /**
     * Find the card preview element in DOM using sibling-aware traversal
     *
     * DOM Structure in HA editor:
     * hui-dialog-edit-card
     *   ├─ .element-editor (contains THIS editor)
     *   └─ .element-preview (contains card preview) ← SIBLING not descendant!
     *
     * @private
     */
    _findCardElement() {
        const cardType = `lcards-${this.cardType}`;

        // Check if already found and still valid
        if (this._cardElement?.isConnected) {
            return;
        }

        let card = null;

        // UPDATED STRATEGY: Based on actual DOM structure
        // Editor path: hui-dialog-edit-card > ha-dialog (shadow) > .content > .element-editor >
        //              hui-card-element-editor (shadow) > .wrapper > .gui-editor > lcards-button-editor
        // Preview path: hui-dialog-edit-card > ha-dialog (shadow) > .content > .element-preview >
        //               hui-section > hui-grid-section (shadow) > ... > lcards-button

        // Step 1: Find wrapper and cross shadow boundary
        const wrapper = this.closest('.wrapper');
        if (wrapper) {
            // Step 2: Cross shadow boundary to get to hui-card-element-editor
            const shadowRoot = wrapper.getRootNode();
            if (shadowRoot instanceof ShadowRoot) {
                const shadowHost = shadowRoot.host;

                if (shadowHost) {
                    // Step 3: Navigate to .element-editor parent
                    const editorContainer = shadowHost.parentElement;
                    if (editorContainer) {
                        // Step 4: Navigate to .content (common parent of editor and preview)
                        const content = editorContainer.parentElement;
                        if (content) {
                            // Step 5: Find .element-preview sibling
                            const preview = content.querySelector('.element-preview');
                            if (preview) {

                                // Step 6: Search for card within preview (must traverse shadow DOMs)
                                const searchInShadows = (root, depth = 0) => {
                                    if (depth > 5) return null;
                                    const found = root.querySelector(cardType);
                                    if (found) return found;

                                    const elements = root.querySelectorAll('*');
                                    for (const el of elements) {
                                        if (el.shadowRoot) {
                                            const inShadow = searchInShadows(el.shadowRoot, depth + 1);
                                            if (inShadow) return inShadow;
                                        }
                                    }
                                    return null;
                                };

                                // First try direct search, then shadow DOM traversal
                                card = preview.querySelector(cardType);
                                if (!card) {
                                    card = searchInShadows(preview);
                                }

                                if (!card) {
                                    lcardsLog.warn('[ButtonEditor] Card preview not found in .element-preview');
                                }
                            } else if (editorContainer.classList?.contains('element-editor')) {
                                // In Home Assistant's card editor dialog the preview should be there
                                lcardsLog.warn('[ButtonEditor] .element-preview not found in editor dialog');
                            } else {
                                // Embedded elsewhere (a studio's inline card editor): no preview pane
                                lcardsLog.debug('[ButtonEditor] Embedded editor without a preview pane; using the global search');
                            }
                        }
                    }
                }
            }
        }

        // FALLBACK: Global search
        if (!card) {
            card = document.querySelector(cardType);
            if (!card) {
                // Try in all shadow roots as last resort
                const allElements = document.querySelectorAll('*');
                for (const el of allElements) {
                    if (el.shadowRoot) {
                        card = el.shadowRoot.querySelector(cardType);
                        if (card) break;
                    }
                }
            }
        }

        // Store result
        if (card && card !== this._cardElement) {
            this._cardElement = card;
            this.requestUpdate();
        }
    }

    /**
     * Reconstruct the full animation list for the editor display.
     *
     * Merges component animation defaults (_componentAnimations from the card)
     * with the user's raw overrides (this.config.animations).  This avoids
     * depending on _cardElement.config which is a shared mutable object and
     * can lag behind after deepMerge in _updateConfig.
     *
     * @returns {Array}
     * @private
     */
    get _effectiveAnimations() {
        const componentAnims = this._cardElement?._editorSystemAnimations || [];
        const userAnims = this.config.animations || [];
        const systemIds = new Set(componentAnims.map(a => a.id).filter(Boolean));

        // Start from component defaults, apply user overrides
        const result = componentAnims.map(compAnim => {
            const userOverride = userAnims.find(u => u.id === compAnim.id);
            if (!userOverride) return { ...compAnim };
            const merged = { ...compAnim };
            if (userOverride.enabled === false) merged.enabled = false;
            else delete merged.enabled;
            if (userOverride.trigger !== undefined) merged.trigger = userOverride.trigger;
            if (userOverride.params) merged.params = { ...compAnim.params, ...userOverride.params };
            return merged;
        });

        // Append user-defined animations (those without a system ID)
        for (const anim of userAnims) {
            if (!anim.id || !systemIds.has(anim.id)) {
                result.push({ ...anim });
            }
        }

        return result;
    }

    /**
     * Get list of entity attributes for dropdown
     * @returns {Array<string>} List of attribute names
     * @private
     */
    _getAttributeOptions() {
        const entityId = this.config?.entity;
        if (!entityId || !this.hass?.states?.[entityId]) {
            return [];
        }

        const entity = this.hass.states[entityId];
        const attributes = Object.keys(entity.attributes || {});
        return attributes.sort();
    }

    /**
     * Render a preset dropdown populated from the active component's preset list.
     * Reads available presets via ComponentManager so the options are always in sync
     * with the component definition — no hardcoded lists.
     * @returns {TemplateResult}
     * @private
     */
    _renderComponentPresetSelector() {
        const componentType = this.config?.component;
        if (!componentType) return html``;

        const componentDef = window.lcards?.core?.getComponentManager?.()?.getComponent?.(componentType);
        const builtInNames = componentDef?.getPresetNames?.() || [];

        // Merge in user custom presets so they appear in the selector immediately
        const customPresetNames = Object.keys(this.config?.[componentType]?.custom_presets || {});
        const allPresetNames = [...builtInNames];
        for (const name of customPresetNames) {
            if (!allPresetNames.includes(name)) allPresetNames.push(name);
        }

        // Only default (brackets, the D-pads): nothing to choose
        if (allPresetNames.length <= 1 && !this.config?.preset) return html``;

        const options = allPresetNames.map(name => ({
            value: name,
            label: name
                .replace(/_/g, ' ')
                .replace(/\b\w/g, c => c.toUpperCase())
        }));

        const currentPreset = this.config?.preset || 'default';

        return html`
            <ha-selector
                .hass=${this.hass}
                .label=${'Component Preset'}
                .helper=${`Choose the condition/state preset for this ${componentType} component`}
                .selector=${{ select: { mode: 'dropdown', options } }}
                .value=${currentPreset}
                @value-changed=${(e) => this._setConfigValue('preset', e.detail.value)}>
            </ha-selector>
        `;
    }

    /**
     * Get current editor mode
     * @returns {'preset'|'component'|'svg'}
     * @private
     */
    _getMode() {
        if (this.config.component) return 'component';
        if (this.config.svg !== undefined) return 'svg'; // Check for svg object existence, not content
        return 'preset';
    }

    /**
     * Get tab definitions
     */
    _getTabDefinitions() {
        const mode = this._getMode();

        const tabs = [
            { label: 'Config', content: () => this._renderFromConfig(this._getConfigTabConfig()) }
        ];

        if (mode === 'preset') {
            tabs.push(
                { label: 'Card & Border', content: () => this._renderFromConfig(this._getCardBorderTabConfig()) },
                { label: 'Zones', content: () => this._renderZonesTab() },
                { label: 'Text', content: () => this._renderTextTab() },
                { label: 'Icon', content: () => this._renderIconTab() }
            );
        }

        // Show Segments tab for component (dpad) and svg modes
        if (mode === 'component' || mode === 'svg') {
            tabs.push({ label: 'Segments', content: () => this._renderSegmentsTab() });
        }

        // Text tab is also available in component mode (for component text overlay fields)
        if (mode === 'component') {
            tabs.push(
                { label: 'Zones', content: () => this._renderZonesTab() },
                { label: 'Text', content: () => this._renderTextTab() }
            );
        }

        // Show Actions tab only in preset mode (component/svg have per-segment actions)
        if (mode === 'preset') {
            tabs.push({ label: 'Actions', content: () => this._renderActionsTab() });
        }

        // Effects tab is relevant for all modes
        tabs.push({ label: 'Effects', content: () => this._renderEffectsTab() });

        // Sound tab: per-card mute + event overrides
        tabs.push({ label: 'Sound', content: () => this._renderSoundTab(['card_tap', 'card_hold', 'card_double_tap', 'card_hover', 'card_denied', 'toggle_on', 'toggle_off']) });

        return [...tabs, ...this._getUtilityTabs()];
    }

    /**
     * Config tab - Mode selection and basic settings
     * @returns {Array} Config tab definition
     * @private
     */
    _getConfigTabConfig() {
        const mode = this._getMode();

        const baseConfig = this._buildConfigTab({
            infoMessage: 'Configure the basic settings for your LCARdS button card. Select an entity to control or leave blank for a static button.',
            showBasicSection: false, // We'll add custom entity section below
            modeSections: [
                {
                    type: 'section',
                    header: 'Button Configuration',
                    description: 'Choose between preset buttons, custom SVG, or interactive components',
                    icon: 'mdi:cog',
                    expanded: true,
                    outlined: true,
                    children: [
                        {
                            type: 'custom',
                            render: () => html`
                                <ha-selector
                                    .hass=${this.hass}
                                    .label=${'Mode'}
                                    .helper=${mode === 'preset'
                                        ? 'Preset mode: Use shape presets with text, icons, and styling'
                                        : mode === 'svg'
                                        ? 'Custom SVG mode: Use your own SVG with interactive segments'
                                        : 'Component mode: Use complex interactive components like dpads'}
                                    .selector=${{
                                        select: {
                                            mode: 'dropdown',
                                            options: [
                                                { value: 'preset', label: 'Buttons (preset: lozenge, bullet, etc.)' },
                                                { value: 'component', label: 'SVG Components (component: dpad, etc.)' },
                                                { value: 'svg', label: 'Custom SVG with Segments (svg: )' }
                                            ]
                                        }
                                    }}
                                    .value=${mode}
                                    @value-changed=${this._handleModeChange}>
                                </ha-selector>
                            `
                        },
                        ...(mode === 'preset' ? [
                            {
                                type: 'custom',
                                render: () => keyed(mode, html`
                                    <ha-selector
                                        .hass=${this.hass}
                                        .selector=${{ select: { mode: 'dropdown', options: this._getButtonPresetOptions() } }}
                                        .value=${this.config.preset || 'lozenge'}
                                        .label=${'Preset Style'}
                                        @value-changed=${(e) => this._setConfigValue('preset', e.detail.value)}>
                                    </ha-selector>
                                `)
                            }
                        ] : []),
                        ...(mode === 'component' ? [
                            {
                                type: 'custom',
                                render: () => keyed(mode, html`
                                    <ha-selector
                                        .hass=${this.hass}
                                        .selector=${{ select: { mode: 'dropdown', options: getComponentsForCard('button').map(n => ({ value: n, label: getComponent(n)?.metadata?.name || n })) } }}
                                        .value=${this.config.component || 'dpad'}
                                        .label=${'Component Type'}
                                        @value-changed=${(e) => this._handleComponentTypeChange(e.detail.value)}>
                                    </ha-selector>
                                `)
                            },
                            {
                                type: 'custom',
                                render: () => this._renderComponentPresetSelector()
                            },
                            {
                                type: 'custom',
                                render: () => html`
                                    <lcards-message
                                        type="info"
                                        message="Use the Segments tab to colour the component segments. Use the Text tab to override label content.">
                                    </lcards-message>
                                `
                            }
                        ] : []),
                        ...(mode === 'svg' ? [
                            {
                                type: 'custom',
                                render: () => html`
                                    <lcards-message
                                        type="info"
                                        message="Use the Segments tab to configure your custom SVG content and segment interactions.">
                                    </lcards-message>
                                `
                            }
                        ] : [])
                    ]
                }
            ]
        });

        // Add custom entity section with attribute selector
        // Insert at position 2 (after info message and configuration mode section)
        baseConfig.splice(2, 0, {
            type: 'section',
            header: 'Entity Configuration',
            description: 'Entity and the attributes that drive colours and ranges',
            icon: 'mdi:home-automation',
            expanded: false,
            outlined: true,
            children: [
                {
                    type: 'custom',
                    render: () => html`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${'Entity'}
                            .value=${this.config?.entity || ''}
                            .selector=${{ entity: {} }}
                            @value-changed=${(e) => {
                                const value = e.detail.value;
                                if (value) {
                                    this._setConfigValue('entity', value);
                                } else {
                                    this._removeConfigPath('entity');
                                }
                            }}>
                        </ha-selector>
                        ${this._renderEntityKeyField()}
                ${this._renderPlaceFields()}
                ${this._renderForecastFields()}
                    `
                },
                {
                    type: 'custom',
                    render: () => this._renderRangesAttributeSelector()
                },
                {
                    type: 'custom',
                    render: () => this._renderStateAttributeSelector()
                },
                {
                    type: 'custom',
                    render: () => this._renderStateClassificationElseSelector()
                }
            ]
        });

        // Add basic configuration section (ID and tags)
        baseConfig.push({
            type: 'section',
            header: 'Card Identification',
            description: 'Identification for rules engine targeting',
            icon: 'mdi:tag',
            expanded: false,
            outlined: true,
            children: [
                { type: 'field', path: 'id', label: 'Card ID', helper: '[Optional] Custom ID for targeting with rules and animations' },
                { type: 'field', path: 'tags', label: 'Tags', helper: 'Select existing tags or type new ones for rule targeting' },
                { type: 'field', path: 'console' }
            ]
        });

        baseConfig.push({
            type: 'section',
            header: 'Sizing',
            description: 'Override card dimensions: useful in stacks, overlays, or any auto-height container',
            icon: 'mdi:resize',
            expanded: false,
            outlined: true,
            children: [
                {
                    type: 'grid',
                    columns: 2,
                    children: [
                        { type: 'field', path: 'height',     label: 'Height',     helper: 'Fixed height (e.g. 56px). Overrides grid row height.' },
                        { type: 'field', path: 'width',      label: 'Width',      helper: 'Fixed width (e.g. 200px). Overrides grid column width.' },
                        { type: 'field', path: 'min_height', label: 'Min Height', helper: 'Floor height. Bare integer = px, or CSS units (e.g. 40px, 10vh).' },
                        { type: 'field', path: 'min_width',  label: 'Min Width',  helper: 'Floor width. Bare integer = px, or CSS units (e.g. 80px, 10vw).' },
                        { type: 'field', path: 'max_height', label: 'Max Height', helper: 'Ceiling height. Bare integer = px, or CSS units (e.g. 400px, 80vh).' },
                        { type: 'field', path: 'max_width',  label: 'Max Width',  helper: 'Ceiling width. Bare integer = px, or CSS units (e.g. 600px, 80vw).' },
                        { type: 'field', path: 'overflow',   label: 'Overflow',   helper: 'Sets both axes. Use overflow_x / overflow_y to override per axis.' },
                        { type: 'field', path: 'z_index',    label: 'Z-Index',    helper: 'Stacking order. Higher = in front within the same stacking context.' },
                        { type: 'field', path: 'overflow_x', label: 'Overflow X', helper: 'Horizontal axis: overrides the Overflow setting.' },
                        { type: 'field', path: 'overflow_y', label: 'Overflow Y', helper: 'Vertical axis: overrides the Overflow setting.' },
                    ]
                },
                { type: 'custom', render: () => this._renderLayoutCardHint() }
            ]
        });

        return baseConfig;
    }

    /**
     * Card & Border tab - declarative configuration
     */
    _getCardBorderTabConfig() {
        return [
            {
                type: 'section',
                header: 'Card Background',
                description: 'Background colours by state',
                icon: 'mdi:format-color-fill',
                expanded: false,
                outlined: true,
                children: [
                    {
                        type: 'custom',
                        render: () => html`
                            <lcards-color-section-v2
                                .editor=${this}
                                basePath="style.card.color.background"
                                header="Background Colours"
                                description="Card background colour for each state - supports custom states like 'idle', 'buffering', etc."
                                .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                                ?allowCustomStates=${true}
                                ?expanded=${false}>
                            </lcards-color-section-v2>
                        `
                    }
                ]
            },
            {
                type: 'custom',
                render: () => this._renderShapeTextureSection()
            },
            {
                type: 'custom',
                render: () => html`
                    <lcards-border-editor
                        .editor=${this}
                        path="style.border"
                        label="Borders & Corners"
                        ?showPreview=${true}>
                    </lcards-border-editor>
                `
            }
        ];
    }

    /**
     * Render the shape texture section for Card & Border tab.
     * @returns {TemplateResult}
     * @private
     */
    _renderShapeTextureSection() {
        return html`
            <lcards-form-section
                header="Shape Texture"
                description="Apply an SVG texture or animation pattern inside the button shape"
                icon="mdi:texture"
                ?expanded=${!!this.config?.shape_texture?.preset}
                ?outlined=${true}>
                <lcards-shape-texture-editor
                    .hass=${this.hass}
                    .config=${this.config?.shape_texture ?? null}
                    @texture-changed=${(e) => {
                        if (e.detail.value) {
                            this._setConfigValue('shape_texture', e.detail.value);
                        } else {
                            this._removeConfigPath('shape_texture');
                        }
                    }}>
                </lcards-shape-texture-editor>
            </lcards-form-section>
        `;
    }

    /**
     * Text tab - uses enhanced component
     */
    _renderTextTab() {
        // CRITICAL: Use this.config?.text to ensure Lit reactivity when config changes
        const textConfig = this.config?.text || {};

        // Resolve component zones so the editor can show zone selectors and
        // font_size_percent fields when this card uses a component with named text areas.
        // Always provide an object (possibly empty) to satisfy downstream prop types.
        let availableZones = {};
        let componentTextFields = [];
        if (this.config?.component) {
            const componentDef = window.lcards?.core?.getComponentManager?.()?.getComponent?.(this.config.component);
            availableZones  = { ...(componentDef?.zones || {}) };
            // the whole symbol, as the card adds it (lcards-button componentFullZone)
            if (Object.keys(availableZones).length && !availableZones.full) availableZones.full = 'Full (the whole symbol)';
            // Preset field names (excluding 'default') so the editor can offer them as
            // one-click "add" suggestions styled differently from generic quick-add fields.
            const allComponentFields = Object.keys(componentDef?.text || {}).filter(k => k !== 'default');
            componentTextFields = allComponentFields.length > 0 ? allComponentFields : [];
        } else {
            // Non-component preset mode: 'body' = icon-safe interior, 'full' = entire card.
            // 'icon' zone is only registered at runtime when an area-based icon is present.
            // Expose it in the selector so users can place text inside the icon strip.
            const hasAreaIcon = (this.config?.show_icon || this.config?.icon_only) &&
                                (this.config?.icon_area || 'left') !== 'none';
            availableZones = {
                body: 'Body',
                full: 'Full',
                ...(hasAreaIcon ? { icon: 'Icon' } : {})
            };
        }
        // Always merge user-defined config.zones so any custom zones appear in the selector.
        for (const name of Object.keys(this.config?.zones || {})) {
            if (!availableZones[name]) {
                availableZones[name] = name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            }
        }

        return html`
            <lcards-multi-text-editor-v2
                .editor=${this}
                .text=${textConfig}
                .hass=${this.hass}
                .availableZones=${availableZones}
                .componentTextFields=${componentTextFields}
                @text-changed=${(e) => {
                    // CRITICAL: Replace entire text object, don't merge (deepMerge won't delete fields)
                    this.config = { ...this.config, text: e.detail.value };
                    this._updateConfig(this.config, 'visual');
                }}>
            </lcards-multi-text-editor-v2>
        `;
    }

    /**
     * Icon tab - uses enhanced component
     */
    _renderIconTab() {
        return html`
            <lcards-icon-editor
                .editor=${this}
                .hass=${this.hass}
                .config=${this.config}>
            </lcards-icon-editor>
        `;
    }

    /**
     * Actions tab - uses multi-action editor
     */
    _renderActionsTab() {
        const interactive = isInteractive(this.config);
        const cursorOptions = [
            { value: 'pointer',      label: 'Pointer (hand), default' },
            { value: 'default',      label: 'Default (arrow)' },
            { value: 'none',         label: 'None (hidden)' },
            { value: 'not-allowed',  label: 'Not allowed' },
            { value: 'crosshair',    label: 'Crosshair' },
            { value: 'grab',         label: 'Grab' },
            { value: 'zoom-in',      label: 'Zoom in' },
            { value: 'help',         label: 'Help' },
            { value: 'wait',         label: 'Wait' },
            { value: 'progress',     label: 'Progress' },
            { value: 'move',         label: 'Move' },
            { value: 'copy',         label: 'Copy' },
            { value: 'text',         label: 'Text' },
        ];
        return html`
            <lcards-form-section
                header="Hover &amp; Cursor"
                icon="mdi:cursor-default-click"
                ?expanded=${true}>
                <ha-selector
                    .hass=${this.hass}
                    .label=${'Show hover effects (colour change & hover animations)'}
                    .helper=${'When off, mouse-over does not change the button colour or trigger hover animations. Tap/hold actions are unaffected. Left unset, it is on when the button has an action or an entity a tap can toggle.'}
                    .selector=${{ boolean: {} }}
                    .value=${interactive}
                    @value-changed=${(e) => {
                        this._updateConfig({ interactive: e.detail.value !== false });
                    }}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${'Cursor style'}
                    .helper=${'CSS cursor shown when hovering over the button. Leave blank to use the default (pointer when interactive, arrow when hover effects are off).'}
                    .selector=${{ select: { mode: 'dropdown', custom_value: true, options: cursorOptions } }}
                    .value=${this.config.style?.cursor ?? ''}
                    @value-changed=${(e) => {
                        const val = e.detail.value;
                        if (val) {
                            this._updateConfig({ style: { cursor: val } });
                        } else {
                            // Remove the key so the automatic default takes over
                            const style = { ...(this.config.style || {}) };
                            delete style.cursor;
                            this._updateConfig({ style });
                        }
                    }}>
                </ha-selector>
            </lcards-form-section>
            <lcards-multi-action-editor
                .cardConsole=${this.config?.console}
                .hass=${this.hass}
                .actions=${{
                    tap_action: this.config.tap_action,
                    hold_action: this.config.hold_action,
                    double_tap_action: this.config.double_tap_action
                }}
                .defaults=${{ tap_action: { action: 'toggle' } }}
                @value-changed=${this._handleActionsChange}>
            </lcards-multi-action-editor>
        `;
    }

    /**
     * Segments tab - uses unified segment editor for both modes
     */
    _renderSegmentsTab() {
        const mode = this._getMode();

        if (mode === 'component') {
            // Component mode: predefined segments from component definition
            const componentType = this.config.component || 'dpad';

            if (componentType === 'alert') {
                return html`
                    <lcards-message
                        type="info"
                        message="Override the default segment colours for the alert shape and bars. Text labels are configured in the Text tab.">
                    </lcards-message>
                    ${this._renderAlertColorSection()}
                    <lcards-unified-segment-editor
                        .editor=${this}
                        mode="dpad"
                        componentType="alert"
                        .segments=${this.config.alert?.segments || {}}
                        .predefinedSegmentIds=${['shape', 'bars']}
                        ?showDefaults=${false}
                        .hass=${this.hass}>
                    </lcards-unified-segment-editor>
                    ${this._renderCustomPresetsSection()}
                    ${this._renderRangesConfig()}
                `;
            }

            // Every other component: its parts by group, as a custom SVG's
            const componentDef = window.lcards?.core?.getComponentManager?.()?.getComponent?.(componentType);
            if (componentDef?.svg) {
                return html`
                    <lcards-svg-parts-editor
                        .editor=${this}
                        .hass=${this.hass}
                        .cardElement=${this._cardElement}
                        base=${componentType}
                        .content=${componentDef.svg}
                        .discoveredSegmentIds=${this._componentPartIds(componentDef)}>
                    </lcards-svg-parts-editor>
                    ${this._renderRangesConfig()}
                `;
            }

            // No drawing available
            return html`
                <lcards-message
                    type="info"
                    message="Segment editor for '${componentType}' is not yet available.">
                </lcards-message>
                ${this._renderRangesConfig()}
            `;
        } else if (mode === 'svg') {
            // Custom SVG mode: the drawing (inline markup or a file), its groups, its segments
            const fromFile = this.config.svg?.src !== undefined && this.config.svg?.content === undefined;
            const content = this._svgDrawingContent();
            const discoveredIds = this._getDiscoveredSegmentIds();
            const parseError = this._getSvgParseError();

            return html`
                <lcards-form-section
                    header="Drawing"
                    description="Your SVG markup, or a file"
                    icon="mdi:vector-square"
                    ?expanded=${true}
                    ?outlined=${true}>
                    <ha-selector .hass=${this.hass} .label=${'Drawing from'}
                        .selector=${{ select: { mode: 'box', options: [{ value: 'inline', label: 'SVG markup' }, { value: 'file', label: 'A file' }] } }}
                        .value=${fromFile ? 'file' : 'inline'}
                        @value-changed=${(e) => this._setSvgSourceMode(e.detail.value)}></ha-selector>
                    ${fromFile ? html`
                        <lcards-asset-source-picker
                            .hass=${this.hass}
                            .value=${this.config.svg?.src || ''}
                            .assetOptions=${[]}
                            .accept=${['image/svg+xml']}
                            label="Source"
                            @value-changed=${(e) => { e.stopPropagation(); this._setConfigValue('svg.src', e.detail.value); }}>
                        </lcards-asset-source-picker>
                    ` : html`
                        <div class="form-row">
                            <ha-code-editor
                                mode="yaml"
                                linewrap
                                .value=${this.config.svg?.content || ''}
                                placeholder="<svg viewBox='0 0 100 100'>...</svg>"
                                @value-changed=${(e) => { e.stopPropagation(); this._setConfigValue('svg.content', e.detail.value); }}>
                            </ha-code-editor>
                        </div>
                    `}
                    <div class="helper-text">
                        ${discoveredIds.length > 0
                            ? `Found ${discoveredIds.length} segment(s): ${discoveredIds.join(', ')}`
                            : fromFile && this.config.svg?.src && content === null
                                ? 'Loading the drawing...'
                                : 'No segments found. Add id attributes to your SVG elements.'}
                    </div>
                </lcards-form-section>

                ${parseError ? html`
                    <lcards-message
                        type="error"
                        message="SVG Parse Error: ${parseError}">
                    </lcards-message>
                ` : ''}

                <lcards-svg-parts-editor
                    .editor=${this}
                    .hass=${this.hass}
                    .cardElement=${this._cardElement}
                    .content=${content || ''}
                    .discoveredSegmentIds=${discoveredIds}>
                </lcards-svg-parts-editor>
            `;
        }

        // Should never reach here, but just in case
        return html`
            <lcards-message
                type="warning"
                message="Segments tab is only available in SVG or Component mode.">
            </lcards-message>
        `;
    }

    /**
     * Get discovered segment IDs from SVG content
     * @returns {Array<string>}
     * @private
     */
    /**
     * Switch the drawing between inline markup and a file; the other key goes.
     * @param {string} mode - 'inline' | 'file'
     * @private
     */
    _setSvgSourceMode(mode) {
        const svg = { ...(this.config.svg || {}) };
        if (mode === 'file') {
            if (svg.src !== undefined && svg.content === undefined) return;
            delete svg.content;
            svg.src = svg.src || '';
        } else {
            if (svg.content !== undefined) return;
            delete svg.src;
            svg.content = '';
        }
        this._replaceConfig({ ...this.config, svg });
    }

    /**
     * The drawing's markup: inline, or the svg.src file (loaded once per source; null
     * while it loads).
     * @private
     * @returns {string|null}
     */
    _svgDrawingContent() {
        const svg = this.config.svg;
        if (!svg) return '';
        if (svg.content !== undefined || !svg.src) return svg.content || '';
        const src = String(svg.src);
        if (this._svgSrcLoaded?.src === src) return this._svgSrcLoaded.content;
        this._svgSrcLoaded = { src, content: null };
        const am = /** @type {any} */ (window).lcards?.core?.assetManager;
        const load = !am ? Promise.resolve(null)
            : src.startsWith('media-source://') ? am.loadSvgFromMediaSource(src) : am.loadSvg(src);
        Promise.resolve(load).then((text) => {
            if (this._svgSrcLoaded?.src !== src) return;
            this._svgSrcLoaded = { src, content: typeof text === 'string' ? text : '' };
            this.requestUpdate();
        }).catch(() => {
            if (this._svgSrcLoaded?.src === src) this._svgSrcLoaded = { src, content: '' };
            this.requestUpdate();
        });
        return null;
    }

    _getDiscoveredSegmentIds() {
        const svgContent = this._svgDrawingContent();
        if (!svgContent) {
            this._svgParseError = null; // Clear error when no content
            return [];
        }

        // Reuse button card's extraction logic
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(svgContent, 'image/svg+xml');

            // Check for parse errors
            const parseError = doc.querySelector('parsererror');
            if (parseError) {
                this._svgParseError = parseError.textContent || 'Invalid SVG markup';
                lcardsLog.error('❌ [LCARdS Button Editor] SVG parse error:', this._svgParseError);
                return [];
            }

            // Clear any previous parse errors on successful parse
            this._svgParseError = null;

            const elementsWithIds = doc.querySelectorAll('[id]');
            const segmentIds = Array.from(elementsWithIds).map(el => el.id);

            // Guarantee error is cleared when we successfully extracted IDs
            this._svgParseError = null;

            return segmentIds;
        } catch (error) {
            this._svgParseError = error.message || 'Failed to parse SVG';
            lcardsLog.error('❌ [LCARdS Button Editor] SVG parse exception:', error);
            return [];
        }
    }

    /**
     * Get SVG parse error if any
     * @returns {string|null}
     * @private
     */
    _getSvgParseError() {
        return this._svgParseError || null;
    }

    /**
     * The drawing's groups (a component's or a custom SVG's), for the animation targets.
     * @returns {Record<string, any>}
     * @private
     */
    _drawingGroups() {
        const mode = this._getMode();
        if (mode === 'component') {
            const name = this.config.component;
            const def = window.lcards?.core?.getComponentManager?.()?.getComponent?.(name);
            return drawingGroups(def?.svg || '', this.config[name]?.groups).groups;
        }
        if (mode === 'svg') return drawingGroups(this._svgDrawingContent() || '', this.config.svg?.groups).groups;
        return {};
    }

    /**
     * A component's parts, in drawing order: the segments it styles, else every id in
     * its drawing (the warp core's colours come from its markup).
     * @param {any} componentDef
     * @returns {string[]}
     * @private
     */
    _componentPartIds(componentDef) {
        const own = Object.keys(componentDef.segments || {});
        if (own.length) return own;
        try {
            const doc = new DOMParser().parseFromString(componentDef.svg, 'image/svg+xml');
            return Array.from(doc.querySelectorAll('[id]'), (el) => el.id);
        } catch (_) {
            return [];
        }
    }

    // Event Handlers

    /**
     * Handle component type change (e.g. dpad → alert).
     * Clears all known component config keys so stale data from the old
     * component (segments, text overrides, preset, custom_presets) doesn't
     * pollute the new one.
     * @param {string} newComponent
     * @private
     */
    _handleComponentTypeChange(newComponent) {
        if (!newComponent || newComponent === this.config.component) return;

        const oldComponent = this.config.component;
        const newConfig = { ...this.config };

        // Remove old component's data key (e.g. config.dpad, config.alert)
        if (oldComponent) delete newConfig[oldComponent];

        // Also clear any other known component keys that might be stale
        for (const name of getComponentNames()) {
            if (name !== newComponent) delete newConfig[name];
        }

        // Clear fields that are component-specific
        delete newConfig.text;
        delete newConfig.preset;
        delete newConfig.animations;

        // Set new component and seed its data key as an empty object
        newConfig.component = newComponent;
        newConfig[newComponent] = { segments: {} };

        this._replaceConfig(newConfig);

        lcardsLog.debug(`[LCARdSButtonEditor] Component type changed: ${oldComponent} → ${newComponent}`);
    }

    _handleModeChange(event) {
        const newMode = event.detail.value;
        const currentMode = this._getMode();

        if (newMode === currentMode) return; // No change

        // Determine valid keys for this mode
        let validKeys = [];
        let modeSpecificConfig = {};

        if (newMode === 'preset') {
            // Preset mode: keep preset-related keys
            validKeys = ['preset', 'text', 'icon', 'show_icon', 'icon_area', 'icon_style', 'icon_area_background'];
            modeSpecificConfig.preset = 'lozenge';
        } else if (newMode === 'component') {
            // Component mode: keep component-related keys
            validKeys = ['component', 'dpad', 'alert', 'preset', 'text', 'entity'];
            modeSpecificConfig.component = 'dpad';
            modeSpecificConfig.dpad = { segments: {} }; // Initialize with empty segments
        } else if (newMode === 'svg') {
            // SVG mode: keep svg-related keys
            validKeys = ['svg'];
            // Provide example SVG if no existing content
            const exampleSvg = `<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
  <!-- Example interactive segments -->
  <rect id="segment-1" x="10" y="10" width="80" height="80" fill="#ff9800" rx="8"/>
  <text x="50" y="55" text-anchor="middle" fill="white" font-size="14">Segment 1</text>

  <circle id="segment-2" cx="150" cy="50" r="40" fill="#2196f3"/>
  <text x="150" y="55" text-anchor="middle" fill="white" font-size="14">Segment 2</text>

  <rect id="segment-3" x="210" y="10" width="80" height="80" fill="#4caf50" rx="8"/>
  <text x="250" y="55" text-anchor="middle" fill="white" font-size="14">Segment 3</text>

  <path id="segment-4" d="M 10 120 L 140 120 L 75 180 Z" fill="#9c27b0"/>
  <text x="75" y="150" text-anchor="middle" fill="white" font-size="14">Segment 4</text>

  <ellipse id="segment-5" cx="220" cy="150" rx="70" ry="40" fill="#f44336"/>
  <text x="220" y="155" text-anchor="middle" fill="white" font-size="14">Segment 5</text>
</svg>`;

            modeSpecificConfig.svg = {
                content: this.config.svg?.content || exampleSvg,
                segments: {} // Initialize with empty segments
            };
        }

        // Use base editor helper to clean config
        const newConfig = this._cleanConfigForMode(this.config, newMode, validKeys);

        // Add mode-specific configuration
        Object.assign(newConfig, modeSpecificConfig);

        // Replace config and notify Home Assistant
        this._replaceConfig(newConfig);
    }

    _handleActionsChange(event) {
        const actions = event.detail.value;

        // Create update object, only including defined actions
        const updates = {};

        // Add actions that are actually configured
        if (actions.tap_action) {
            updates.tap_action = actions.tap_action;
        }
        if (actions.hold_action) {
            updates.hold_action = actions.hold_action;
        }
        if (actions.double_tap_action) {
            updates.double_tap_action = actions.double_tap_action;
        }

        // Remove actions that are no longer in the actions object
        // by explicitly setting them to undefined in the new config
        const newConfig = { ...this.config, ...updates };

        if (!actions.tap_action && this.config.tap_action) {
            delete newConfig.tap_action;
        }
        if (!actions.hold_action && this.config.hold_action) {
            delete newConfig.hold_action;
        }
        if (!actions.double_tap_action && this.config.double_tap_action) {
            delete newConfig.double_tap_action;
        }

        // Update entire config with cleaned version
        this._replaceConfig(newConfig);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Ranges: state-driven preset switching
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Render the "State-Driven Presets (Ranges)" section for component mode.
     * Allows the user to map entity-state value ranges to named component presets.
     * @returns {TemplateResult}
     * @private
     */
    _renderRangesConfig() {
        const componentType = this.config?.component;
        const hasEntity = !!this.config?.entity;

        // Collect available preset names from the component definition
        const componentDef = window.lcards?.core?.getComponentManager?.()?.getComponent?.(componentType);
        const presetNames = componentDef?.getPresetNames?.() || [];
        // Also include any user-defined custom presets
        const customPresetNames = Object.keys(this.config?.[componentType]?.custom_presets || {});
        const allPresetNames = [...presetNames];
        for (const name of customPresetNames) {
            if (!allPresetNames.includes(name)) allPresetNames.push(name);
        }
        const presetOptions = allPresetNames.map(name => ({
            value: name,
            label: name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
        }));

        const ranges = this.config?.ranges || [];
        // Ranges switch between presets: with only default (brackets, the D-pads)
        // there is nothing to switch to, unless the config already has ranges
        if (allPresetNames.length <= 1 && ranges.length === 0) return html``;

        const sectionStyle = 'display: flex; flex-direction: column; gap: 8px; margin: 12px 0 4px;';
        const emptyStyle = 'text-align: center; padding: 24px 16px; color: var(--secondary-text-color);';

        return html`
            <lcards-form-section
                header="State-Driven Presets (Ranges)"
                description="Auto-switch the component preset based on entity state value"
                icon="mdi:tune-variant"
                ?expanded=${ranges.length > 0}
                ?outlined=${true}>

                ${!hasEntity ? html`
                    <lcards-message type="info"
                        message="Select an entity above to enable state-driven preset switching.">
                    </lcards-message>
                ` : html`
                    <lcards-message type="info">
                        Ranges run top to bottom; the first match sets the preset. The value compared is the
                        <strong>Range Attribute</strong> above.
                    </lcards-message>

                    <div style="${sectionStyle}">
                        ${ranges.length === 0 ? html`
                            <div style="${emptyStyle}">
                                <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 4px;">No ranges defined</div>
                                <div style="font-size: var(--ha-font-size-s);">Add a range to switch presets based on entity state</div>
                            </div>
                        ` : ranges.map((range, idx) => this._renderRangeRow(range, idx, presetOptions))}
                    </div>

                    <ha-button @click=${() => this._addPresetRange()}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Range
                    </ha-button>
                `}
            </lcards-form-section>
        `;
    }

    /**
     * Render a single range row (inline grid layout).
     * @param {Object} range - Range entry { preset, above?, at_least?, below?, at_most?, equals? }
     * @param {number} idx   - Array index
     * @param {Array}  presetOptions - [{value, label}] for the preset dropdown
     * @returns {TemplateResult}
     * @private
     */
    _renderRangeRow(range, idx, presetOptions) {
        // Determine current condition type
        const condType = range.equals   !== undefined    ? 'equals'
                       : (range.above !== undefined &&
                          range.below !== undefined)     ? 'between'
                       : range.above    !== undefined    ? 'above'
                       : range.at_least !== undefined    ? 'at_least'
                       : range.below    !== undefined    ? 'below'
                       : range.at_most  !== undefined    ? 'at_most'
                       : 'above';

        const condOptions = [
            { value: 'above',    label: '> Above' },
            { value: 'at_least', label: '≥ At Least' },
            { value: 'below',    label: '< Below' },
            { value: 'at_most',  label: '≤ At Most' },
            { value: 'between',  label: '↔ Between' },
            { value: 'equals',   label: '= Equals (string)' }
        ];

        const cardStyle = [
            'display: flex; flex-direction: column; gap: 10px;',
            'padding: 12px;',
            'background: var(--secondary-background-color);',
            'border-radius: 8px;',
            'border: 1px solid var(--divider-color);'
        ].join(' ');

        // Row 1: Preset (fills remaining space) + Delete (icon, right-aligned)
        const row1Style = 'display: flex; align-items: flex-end; gap: 8px;';
        // Row 2: Condition + Value(s) — equal split
        const row2Style = 'display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;';
        // Row 2 when "between": Condition + From + To — thirds
        const row2BetweenStyle = 'display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; align-items: end;';

        return html`
            <div style="${cardStyle}">

                <!-- Row 1: Preset + Delete -->
                <div style="${row1Style}">
                    <div style="flex: 1;">
                        ${presetOptions.length > 0 ? html`
                            <ha-selector
                                .hass=${this.hass}
                                .label=${'Preset'}
                                .selector=${{ select: { mode: 'dropdown', options: presetOptions } }}
                                .value=${range.preset || ''}
                                @value-changed=${(e) => this._updateRangeField(idx, 'preset', e.detail.value)}>
                            </ha-selector>
                        ` : html`
                            <ha-input
                                style="width: 100%;"
                                .label=${'Preset name'}
                                .value=${range.preset || ''}
                                @change=${(e) => this._updateRangeField(idx, 'preset', e.target.value)}>
                            </ha-input>
                        `}
                    </div>
                    <ha-icon-button
                        .label=${'Remove range'}
                        .path=${'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z'}
                        @click=${() => this._deletePresetRange(idx)}>
                    </ha-icon-button>
                </div>

                <!-- Row 2: Condition + Value(s) -->
                <div style="${condType === 'between' ? row2BetweenStyle : row2Style}">

                    <ha-selector
                        .hass=${this.hass}
                        .label=${'When'}
                        .selector=${{ select: { mode: 'dropdown', options: condOptions } }}
                        .value=${condType}
                        @value-changed=${(e) => this._updateRangeCondition(idx, e.detail.value, range)}>
                    </ha-selector>

                    ${condType === 'between' ? html`
                        <ha-input
                            .label=${'From (>)'}
                            type="number"
                            .value=${String(range.above ?? '')}
                            @change=${(e) => this._updateRangeField(idx, 'above', parseFloat(e.target.value))}>
                        </ha-input>
                        <ha-input
                            .label=${'To (<)'}
                            type="number"
                            .value=${String(range.below ?? '')}
                            @change=${(e) => this._updateRangeField(idx, 'below', parseFloat(e.target.value))}>
                        </ha-input>
                    ` : condType === 'equals' ? html`
                        <ha-input
                            .label=${'Value'}
                            .value=${String(range.equals ?? '')}
                            @change=${(e) => this._updateRangeField(idx, 'equals', e.target.value)}>
                        </ha-input>
                    ` : html`
                        <ha-input
                            .label=${condType === 'above'    ? 'Min (>)'
                                   : condType === 'at_least' ? 'Min (≥)'
                                   : condType === 'at_most'  ? 'Max (≤)'
                                   : 'Max (<)'}
                            type="number"
                            .value=${String(range[condType] ?? '')}
                            @change=${(e) => this._updateRangeField(idx, condType, parseFloat(e.target.value))}>
                        </ha-input>
                    `}
                </div>

                ${this.config?.component === 'alert' ? html`
                    <!-- Row 3: Per-range color overrides (alert component only) -->
                    <details style="margin-top: 4px;" ?open=${!!(range.color?.shape || range.color?.bars)}>
                        <summary style="cursor: pointer; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); user-select: none; padding: 4px 0; list-style: none; display: flex; align-items: center; gap: 6px;">
                            <ha-icon icon="mdi:palette" style="--mdc-icon-size: 14px; opacity: 0.7;"></ha-icon>
                            Color override
                            ${(range.color?.shape || range.color?.bars) ? html`<span style="color: var(--primary-color); font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium);">(active)</span>` : ''}
                        </summary>
                        <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 8px;">
                            <!-- Shape picker card -->
                            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                                <div style="display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: var(--secondary-background-color);">
                                    <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 15px; flex-shrink: 0;"></ha-icon>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Shape fill</div>
                                </div>
                                <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                    <lcards-color-picker
                                        .hass=${this.hass}
                                        .value=${range.color?.shape || ''}
                                        ?showPreview=${true}
                                        ?allowMatchLight=${this._isLightEntity}
                                        .entityId=${this.config?.entity || ''}
                                        @value-changed=${(e) => this._updateRangeColor(idx, 'shape', e.detail.value)}>
                                    </lcards-color-picker>
                                </div>
                            </div>
                            <!-- Bars picker card -->
                            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                                <div style="display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: var(--secondary-background-color);">
                                    <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 15px; flex-shrink: 0;"></ha-icon>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Bars stroke</div>
                                </div>
                                <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                    <lcards-color-picker
                                        .hass=${this.hass}
                                        .value=${range.color?.bars || ''}
                                        ?showPreview=${true}
                                        ?allowMatchLight=${this._isLightEntity}
                                        .entityId=${this.config?.entity || ''}
                                        @value-changed=${(e) => this._updateRangeColor(idx, 'bars', e.detail.value)}>
                                    </lcards-color-picker>
                                </div>
                            </div>
                        </div>
                    </details>
                ` : ''}
            </div>
        `;
    }

    // ─── Alert Color Shorthand ────────────────────────────────────────────────

    /**
     * Render the alert-level colour shorthand section (alert.color.shape / alert.color.bars).
     * These are the top-priority overrides that sit above the active preset.
     */
    _renderAlertColorSection() {
        const shapeVal = this.config?.alert?.color?.shape || '';
        const barsVal  = this.config?.alert?.color?.bars  || '';
        const hasColor = !!(shapeVal || barsVal);

        return html`
            <lcards-form-section
                header="Alert Colours"
                description="Override preset colours for the shield shape and animated bars."
                icon="mdi:palette"
                ?expanded=${hasColor}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message type="info"
                    message="These colors take highest priority: they override both the active preset and the segments settings below. Leave blank to inherit from the active preset.">
                </lcards-message>

                <div style="display: flex; flex-direction: column; gap: 8px; padding: 8px 0;">
                    <!-- Shape picker card -->
                    <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                        <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--secondary-background-color);">
                            <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;"></ha-icon>
                            <div>
                                <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Shape fill</div>
                                <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Shield outline fill color</div>
                            </div>
                        </div>
                        <div style="padding: 12px 16px; background: var(--primary-background-color);">
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${shapeVal}
                                ?showPreview=${true}
                                ?allowMatchLight=${this._isLightEntity}
                                .entityId=${this.config?.entity || ''}
                                @value-changed=${(e) => {
                                    if (e.detail.value) this._setConfigValue('alert.color.shape', e.detail.value);
                                    else this._removeConfigPath('alert.color.shape');
                                }}>
                            </lcards-color-picker>
                        </div>
                    </div>
                    <!-- Bars picker card -->
                    <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                        <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--secondary-background-color);">
                            <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;"></ha-icon>
                            <div>
                                <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Bars stroke</div>
                                <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Animated bar line color</div>
                            </div>
                        </div>
                        <div style="padding: 12px 16px; background: var(--primary-background-color);">
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${barsVal}
                                ?showPreview=${true}
                                ?allowMatchLight=${this._isLightEntity}
                                .entityId=${this.config?.entity || ''}
                                @value-changed=${(e) => {
                                    if (e.detail.value) this._setConfigValue('alert.color.bars', e.detail.value);
                                    else this._removeConfigPath('alert.color.bars');
                                }}>
                            </lcards-color-picker>
                        </div>
                    </div>
                </div>
            </lcards-form-section>
        `;
    }

    // ─── Custom Presets ───────────────────────────────────────────────────────

    /**
     * Render the Custom Presets section.  Users can define new alert presets or
     * override the colours of any built-in preset (condition_red, etc.).
     */
    _renderCustomPresetsSection() {
        const componentDef   = window.lcards?.core?.getComponentManager?.()?.getComponent?.('alert');
        const builtinNames   = componentDef?.getPresetNames?.() ?? [];
        const customPresets  = this.config?.alert?.custom_presets ?? {};
        const presetNames    = Object.keys(customPresets);

        return html`
            <lcards-form-section
                header="Custom Presets"
                description="Define new alert presets or override built-in preset colours."
                icon="mdi:palette-swatch"
                ?expanded=${presetNames.length > 0}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message type="info"
                    message="Use the same name as a built-in preset (e.g. condition_red) to override its colors, or use a new name to define your own preset.">
                </lcards-message>

                <div style="display: flex; flex-direction: column; gap: 8px; margin: 8px 0;">
                    ${presetNames.map(name => this._renderCustomPresetRow(name, customPresets[name], builtinNames))}
                </div>

                <ha-button @click=${() => this._addCustomPreset()}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Custom Preset
                </ha-button>
            </lcards-form-section>
        `;
    }

    /** Render a single custom-preset row (collapsible). */
    _renderCustomPresetRow(name, presetData, builtinNames) {
        const isOverride = builtinNames.includes(name);
        const isExpanded = this._expandedCustomPresets?.[name] ?? false;
        const shapeVal   = presetData?.segments?.shape?.style?.fill   ?? '';
        const barsVal    = presetData?.segments?.bars?.style?.stroke  ?? '';
        const text1Val   = presetData?.text?.alert_text?.color ?? '';
        const text2Val   = presetData?.text?.sub_text?.color   ?? '';

        return html`
            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden; transition: border-color 0.2s;">
                <!-- Row header -->
                <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer; user-select: none; background: var(--secondary-background-color); transition: background 0.2s;"
                     @click=${() => this._toggleCustomPresetExpanded(name)}>
                    <ha-icon
                        icon=${isOverride ? 'mdi:palette-advanced' : 'mdi:palette-swatch-outline'}
                        style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;">
                    </ha-icon>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: var(--ha-font-weight-medium); font-size: var(--ha-font-size-m); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${name}</div>
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">
                            ${isOverride ? 'Overrides built-in preset' : 'Custom preset'}
                        </div>
                    </div>
                    <ha-icon-button
                        title="Delete"
                        style="--ha-icon-button-size: 36px; --mdc-icon-size: 18px;"
                        @click=${(e) => { e.stopPropagation(); this._deleteCustomPreset(name); }}>
                        <ha-icon icon="mdi:delete-outline"></ha-icon>
                    </ha-icon-button>
                    <ha-icon
                        icon="mdi:chevron-down"
                        style="flex-shrink: 0; transition: transform 0.2s; ${isExpanded ? 'transform: rotate(180deg);' : ''}">
                    </ha-icon>
                </div>

                <!-- Expanded content -->
                ${isExpanded ? html`
                    <div style="padding: 12px 16px; background: var(--primary-background-color); border-top: 1px solid var(--divider-color); display: flex; flex-direction: column; gap: 10px;">
                        <!-- Rename field -->
                        <div>
                            <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); margin-bottom: 6px; color: var(--primary-text-color);">Preset name</div>
                            <ha-input
                                style="width: 100%;"
                                .value=${name}
                                placeholder="e.g. condition_red or my_preset"
                                @change=${(e) => this._renameCustomPreset(name, e.target.value.trim())}>
                            </ha-input>
                            ${isOverride ? html`
                                <div style="font-size: var(--ha-font-size-s); color: var(--warning-color, orange); margin-top: 4px;">
                                    Overrides built-in preset <strong>${name}</strong>
                                </div>
                            ` : ''}
                        </div>
                        <!-- Shape picker card -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Shape fill</div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${shapeVal}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity || ''}
                                    @value-changed=${(e) => this._setCustomPresetColor(name, 'shape', e.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Bars picker card -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Bars stroke</div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${barsVal}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity || ''}
                                    @value-changed=${(e) => this._setCustomPresetColor(name, 'bars', e.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Alert text color picker -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:format-color-text" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Label color</div>
                                    <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Main alert label (alert_text)</div>
                                </div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${text1Val}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity || ''}
                                    @value-changed=${(e) => this._setCustomPresetTextColor(name, 'alert_text', e.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Sub text color picker -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:format-letter-case" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Sub-label color</div>
                                    <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Secondary label (sub_text)</div>
                                </div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${text2Val}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity || ''}
                                    @value-changed=${(e) => this._setCustomPresetTextColor(name, 'sub_text', e.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }

    _toggleCustomPresetExpanded(name) {
        this._expandedCustomPresets = {
            ...(this._expandedCustomPresets ?? {}),
            [name]: !(this._expandedCustomPresets?.[name])
        };
        this.requestUpdate();
    }

    _addCustomPreset() {
        const name = `custom_preset_${Date.now()}`;
        // Write directly to the new key's path to avoid deepMerge touching other presets
        this._setConfigValue(`alert.custom_presets.${name}`, {
            segments: { shape: { style: {} }, bars: { style: {} } }
        });
        this._expandedCustomPresets = { ...(this._expandedCustomPresets ?? {}), [name]: true };
        this.requestUpdate();
    }

    _deleteCustomPreset(name) {
        const existing = { ...(this.config?.alert?.custom_presets ?? {}) };
        delete existing[name];
        if (Object.keys(existing).length === 0) this._removeConfigPath('alert.custom_presets');
        else this._setConfigValue('alert.custom_presets', existing);
    }

    _setCustomPresetColor(presetName, segment, value) {
        const path = segment === 'shape'
            ? `alert.custom_presets.${presetName}.segments.shape.style.fill`
            : `alert.custom_presets.${presetName}.segments.bars.style.stroke`;
        if (value) this._setConfigValue(path, value);
        else this._removeConfigPath(path);
    }

    /** Set text color for a specific text field (alert_text or sub_text) in a custom preset. */
    _setCustomPresetTextColor(presetName, field, value) {
        const newConfig = JSON.parse(JSON.stringify(this.config ?? {}));
        const preset = newConfig?.alert?.custom_presets?.[presetName];
        if (!preset) return;
        if (value) {
            preset.text = preset.text ?? {};
            preset.text[field] = { ...(preset.text[field] ?? {}), color: value };
        } else {
            if (preset.text?.[field]) {
                delete preset.text[field].color;
                if (!Object.keys(preset.text[field]).length) delete preset.text[field];
            }
            if (preset.text && !Object.keys(preset.text).length) delete preset.text;
        }
        this._replaceConfig(newConfig);
    }

    _renameCustomPreset(oldName, newName) {
        if (!newName || newName === oldName) return;
        const existing = this.config?.alert?.custom_presets ?? {};
        if (newName in existing) return; // name already taken — silently ignore

        // Build the renamed presets map, preserving key order
        const newPresets = Object.fromEntries(
            Object.entries(existing).map(([k, v]) => [k === oldName ? newName : k, v])
        );

        // Atomic single-update: clone config, swap in new presets, fire one config-changed
        const newConfig = JSON.parse(JSON.stringify(this.config ?? {}));
        if (!newConfig.alert) newConfig.alert = {};
        newConfig.alert.custom_presets = newPresets;
        this._replaceConfig(newConfig);

        // Keep the row expanded under the new name
        const expanded = { ...(this._expandedCustomPresets ?? {}) };
        expanded[newName] = expanded[oldName] ?? true;
        delete expanded[oldName];
        this._expandedCustomPresets = expanded;
        this.requestUpdate();
    }

    // ─── Range Helpers ────────────────────────────────────────────────────────

    /** Update the color override (shape or bars) on a specific range entry. */
    _updateRangeColor(idx, segment, value) {
        const ranges = [...(this.config?.ranges ?? [])];
        const entry  = { ...ranges[idx] };
        if (value) {
            entry.color = { ...(entry.color ?? {}), [segment]: value };
        } else {
            if (entry.color) {
                const c = { ...entry.color };
                delete c[segment];
                if (Object.keys(c).length === 0) delete entry.color;
                else entry.color = c;
            }
        }
        ranges[idx] = entry;
        this._setConfigValue('ranges', ranges);
    }

    /** Add a blank range entry. */
    _addPresetRange() {
        const ranges = this.config?.ranges || [];
        this._setConfigValue('ranges', [...ranges, { preset: '', above: 0 }]);
    }

    /** Delete a range entry by index. */
    _deletePresetRange(idx) {
        const ranges = (this.config?.ranges || []).filter((_, i) => i !== idx);
        if (ranges.length === 0) {
            this._removeConfigPath('ranges');
        } else {
            this._setConfigValue('ranges', ranges);
        }
    }

    /** Update a single field on a range entry. */
    _updateRangeField(idx, field, value) {
        const ranges = [...(this.config?.ranges || [])];
        ranges[idx] = { ...ranges[idx], [field]: value };
        this._setConfigValue('ranges', ranges);
    }

    /**
     * Switch the condition type on a range, keeping the preset and migrating
     * whatever numeric/string value was already present.
     */
    _updateRangeCondition(idx, newCondType, existingRange) {
        const ranges = [...(this.config?.ranges || [])];
        const { preset } = existingRange;
        let newRange = { preset };

        if (newCondType === 'above')    newRange.above = existingRange.above ?? 0;
        if (newCondType === 'at_least') newRange.at_least = existingRange.at_least ?? 0;
        if (newCondType === 'below')    newRange.below = existingRange.below ?? 100;
        if (newCondType === 'at_most')  newRange.at_most = existingRange.at_most ?? 100;
        if (newCondType === 'between') {
            newRange.above = existingRange.above ?? 0;
            newRange.below = existingRange.below ?? 100;
        }
        if (newCondType === 'equals')  newRange.equals = existingRange.equals ?? '';

        ranges[idx] = newRange;
        this._setConfigValue('ranges', ranges);
    }

    /**
     * Render Effects tab - Animations + Filters combined
     * @returns {TemplateResult}
     * @private
     */
    _renderEffectsTab() {
        return html`
            <div class="tab-content-container">
                <lcards-message type="info">
                    Effects for the whole card: animations, filters and background animations.
                    Animations for one segment are on the <strong>Segments</strong> tab.
                </lcards-message>

                <!-- Animations Section -->
                <lcards-form-section
                    header="Animations"
                    description="Trigger visual animations on user interactions or entity state changes"
                    icon="mdi:animation"
                    ?expanded=${false}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${this._effectiveAnimations}
                        .cardElement=${this._cardElement}
                        .groupTargets=${this._drawingGroups()}
                        .systemAnimationIds=${(this._cardElement?._editorSystemAnimations || []).map(a => a.id).filter(Boolean)}
                        @animations-changed=${(e) => {
                            const newAnims = e.detail.value || [];
                            const componentAnims = this._cardElement?._editorSystemAnimations || [];
                            const systemIds = new Set(componentAnims.map(a => a.id).filter(Boolean));
                            // For system animations, save only the delta (what differs from component defaults)
                            const toSave = newAnims
                                .map(anim => {
                                    if (!anim.id || !systemIds.has(anim.id)) return anim; // user-defined: save as-is
                                    const compDef = componentAnims.find(c => c.id === anim.id);
                                    const delta = { id: anim.id };
                                    if (anim.enabled === false) delta.enabled = false;
                                    if (anim.trigger !== (compDef?.trigger || 'on_load')) delta.trigger = anim.trigger;
                                    const diffParams = {};
                                    for (const [k, v] of Object.entries(anim.params || {})) {
                                        if (JSON.stringify(v) !== JSON.stringify(compDef?.params?.[k])) diffParams[k] = v;
                                    }
                                    if (Object.keys(diffParams).length > 0) delta.params = diffParams;
                                    return Object.keys(delta).length > 1 ? delta : null;
                                })
                                .filter(Boolean);
                            this._updateConfig({ animations: toSave.length > 0 ? toSave : undefined });
                        }}>
                    </lcards-animation-editor>
                </lcards-form-section>

                <!-- Filters Section -->
                <lcards-form-section
                    header="Filters"
                    description="Apply visual filters to the entire button (CSS and SVG filter primitives)"
                    icon="mdi:auto-fix"
                    ?expanded=${false}>

                    <lcards-filter-editor
                        .hass=${this.hass}
                        .filters=${this.config.filters || []}
                        @filters-changed=${(e) => {
                            this._updateConfig({ filters: e.detail.value });
                        }}>
                    </lcards-filter-editor>
                </lcards-form-section>

                <!-- Background Animation Section -->
                <lcards-form-section
                    header="Background Animation"
                    description="Animated canvas backgrounds (grids, hexagons, diagonals, etc.)"
                    icon="mdi:grid"
                    ?expanded=${false}>

                    <lcards-background-animation-editor
                        .hass=${this.hass}
                        .config=${this.config.background_animation ?? []}
                        @effects-changed=${(e) => {
                            const cleaned = { ...this.config };
                            delete cleaned.background_animation;
                            this.config = cleaned;
                            this._updateConfig({ background_animation: e.detail.value });
                        }}>
                    </lcards-background-animation-editor>
                </lcards-form-section>

            </div>
        `;
    }
}

if (!customElements.get('lcards-button-editor')) customElements.define('lcards-button-editor', LCARdSButtonEditor);
