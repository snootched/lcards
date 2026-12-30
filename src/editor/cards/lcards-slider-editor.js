/**
 * @fileoverview LCARdS Slider Editor
 *
 * Visual configuration editor for slider cards.
 * 5-tab structure with utility tabs from base class.
 *
 */

import { html, css } from 'lit';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { LCARdSBaseEditor } from '../base/LCARdSBaseEditor.js';
import { deepMerge } from '../../utils/deepMerge.js';
import { escapeHtml } from '../../utils/StringUtils.js';
import { fireEvent } from 'custom-card-helpers';
import { dropStrayRangeLabels } from '../utils/slider-config-cleanup.js';
import { controlSetter, settableAttributes } from '../../cards/slider-control.js';
import { takesMapRange, takesWhen } from '../../cards/schemas/dynamic-values-schema.js';

// Import shared form components
import '../components/editors/lcards-color-section-v2.js';
import '../components/editors/lcards-border-editor.js';
import '../components/editors/lcards-object-editor.js';
import '../components/editors/lcards-grid-layout.js';
import '../components/shared/lcards-message.js';
import { LCARdSFormFieldHelper as FormField } from '../components/shared/lcards-form-field.js';
import { renderFollowable } from '../components/shared/follow-entity-field.js';
import '../components/shared/lcards-form-section.js';
import '../components/shared/lcards-color-picker.js';

// Import specialized editor components
import '../components/editors/lcards-multi-text-editor-v2.js';
import '../components/editors/lcards-multi-action-editor.js';
import '../components/editors/lcards-slider-range-visualizer.js';

// Import dashboard components
import '../components/dashboard/lcards-rules-dashboard.js';

// Import datasource components
import '../components/datasources/lcards-datasource-editor-tab.js';

// Import template components
import '../components/templates/lcards-template-evaluation-tab.js';

// Import theme browser

// Import provenance tab
import '../components/provenance/lcards-provenance-tab.js';

/**
 * Slider configuration state manager
 * Tracks component, preset, track type, and orientation
 * @private
 */
class SliderConfigState {
    constructor(config) {
        this.config = config;
    }

    // Component: Provides shell SVG (basic, picard, etc.)
    get component() {
        return this.config.component || 'basic';
    }

    // Preset: Provides style defaults (pills-basic, gauge-basic, etc.)
    get preset() {
        return this.config.preset || null;
    }

    // Track type: Visual rendering style (pills, gauge, or shaped)
    // Checks: explicit config → component name → preset name → default
    get trackType() {
        // 0. The ring component always draws a ring (style.track.type doesn't apply)
        if ((this.config.component || this.config.style?.component) === 'ring') {
            return 'ring';
        }

        // 1. Explicit config wins
        if (this.config.style?.track?.type) {
            return this.config.style.track.type;
        }

        // 2. Shaped component always uses shaped fill mode
        const component = this.config.component || this.config.style?.component;
        if (component === 'shaped') {
            return 'shaped';
        }

        // 3. Infer from preset name (gauge-* = gauge, shaped-* = shaped, otherwise pills)
        if (this.preset) {
            if (this.preset.includes('gauge'))  return 'gauge';
            if (this.preset.includes('shaped')) return 'shaped';
            return 'pills';
        }

        // 4. Default to pills
        return 'pills';
    }

    // Orientation: Layout direction (horizontal or vertical)
    get orientation() {
        return this.config.style?.track?.orientation || 'horizontal';
    }

    /**
     * Get configuration source priority
     * @returns {'preset' | 'component' | 'manual'}
     */
    getConfigSource() {
        if (this.preset) return 'preset';
        if (this.component) return 'component';
        return 'manual';
    }
}

export class LCARdSSliderEditor extends LCARdSBaseEditor {

    static get styles() {
        return [...super.styles, css`
            /* A list of values: a row for each, its value and its label side by side */
            .option-row { display: flex; align-items: center; gap: var(--ha-space-2); margin-bottom: var(--ha-space-2); }
            .option-row ha-input { flex: 1 1 0; min-width: 0; }
            .option-actions { display: flex; justify-content: flex-start; }
        `];
    }

    constructor() {
        super();
        this.cardType = 'slider';
        this._previousTrackType = null;
        this._expandedRanges = {}; // Track which ranges are expanded

        // Bind event handlers
        this._handleRangeChanged = this._handleRangeChanged.bind(this);
        this._handleDirectionChanged = this._handleDirectionChanged.bind(this);

        lcardsLog.debug('[LCARdSSliderEditor] Editor initialized with cardType: slider (5 tabs + utility tabs)');
    }

    /**
     * Drop range `label` values that aren't objects before the base editor sees
     * the config: older versions of this editor added `label: ''` to every new
     * band range, which fails validation (label is an object with text, colour,
     * ...). On the first setConfig() after opening, the cleaned config is sent
     * back so Save keeps it.
     * @param {Object} config
     * @override
     */
    setConfig(config) {
        const { config: cleaned, changed: stray } = dropStrayRangeLabels(config);
        config = cleaned;
        const firstCall = !this._openedConfigSeen;
        this._openedConfigSeen = true;
        super.setConfig(config);
        if (stray && firstCall) {
            lcardsLog.info('[LCARdSSliderEditor] Removed empty range labels from the config');
            this.updateComplete.then(() => fireEvent(this, 'config-changed', { config: this.config }));
        }
    }

    /**
     * Handle range changes from visualizer
     * @private
     */
    _handleRangeChanged(event) {
        const updates = event.detail;
        // Partial updates: _updateConfig deep-merges (configs are frozen; never mutate)
        const control = {};
        const display = {};
        if ('controlMin' in updates) control.min = updates.controlMin;
        if ('controlMax' in updates) control.max = updates.controlMax;
        if ('displayMin' in updates) display.min = updates.displayMin;
        if ('displayMax' in updates) display.max = updates.displayMax;
        this._updateConfig({
            ...(Object.keys(control).length ? { control } : {}),
            ...(Object.keys(display).length ? { style: { track: { display } } } : {}),
        });
    }

    /**
     * Handle direction changes from visualizer
     * @private
     */
    _handleDirectionChanged(event) {
        const { orientation, invertFill, invertValue } = event.detail;
        this._updateConfig({
            style: { track: { orientation, invert_fill: invertFill } },
            control: { invert_value: invertValue },
        });
    }

    /**
     * Lit lifecycle - detect config changes and force re-render
     * @param {Map} changedProps
     */
    updated(changedProps) {
        super.updated(changedProps);

        lcardsLog.debug('[LCARdSSliderEditor] updated() called', {
            hasConfig: changedProps.has('config'),
            changedKeys: Array.from(changedProps.keys()),
            preset: this.config?.preset
        });

        // Check if track type changed (from preset or manual config)
        if (changedProps.has('config')) {
            const state = this._getSliderState();
            const currentTrackType = state.trackType;

            lcardsLog.debug('[LCARdSSliderEditor] Config changed, checking track type', {
                previousTrackType: this._previousTrackType,
                currentTrackType: currentTrackType,
                preset: this.config?.preset,
                trackTypeInConfig: this.config?.style?.track?.type
            });

            if (this._previousTrackType !== currentTrackType) {
                lcardsLog.debug('[LCARdSSliderEditor] Track type changed - forcing re-render', {
                    from: this._previousTrackType,
                    to: currentTrackType,
                    preset: this.config?.preset
                });
                this._previousTrackType = currentTrackType;
                // Force re-render of tabs
                this.requestUpdate();
            }
        }
    }

    /**
     * Get slider configuration state manager
     * @returns {SliderConfigState}
     * @private
     */
    _getSliderState() {
        return new SliderConfigState(this.config);
    }

    /**
     * Get component metadata from ComponentManager
     * @param {string} componentName - Component name (e.g., 'picard')
     * @returns {Object|null} Component metadata or null
     * @private
     */
    _getComponentMetadata(componentName) {
        if (!componentName) return null;

        const componentManager = window.lcards?.core?.getComponentManager?.();
        if (!componentManager) {
            lcardsLog.warn('[LCARdSSliderEditor] ComponentManager not available');
            return null;
        }

        return componentManager.getComponentMetadata(componentName);
    }

    /**
    /**
     * Render orientation selector with component metadata filtering
     * @returns {TemplateResult}
     * @private
     */
    _renderOrientationSelector() {
        const componentName = this.config?.component;
        // The ring has no orientation: its arc angles live in the Slider Track tab.
        if (this._getSliderState().trackType === 'ring') return html``;
        const metadata = this._getComponentMetadata(componentName);

        // If component has fixed orientation, show it as disabled text
        if (metadata?.orientation && metadata.orientation !== 'auto') {
            const orientationLabel = metadata.orientation.charAt(0).toUpperCase() +
                                   metadata.orientation.slice(1);

            return html`
                <ha-input
                    .label=${'Orientation'}
                    .value=${`${orientationLabel} (fixed)`}
                    .disabled=${true}
                    .hint=${`This component only supports ${metadata.orientation} orientation`}
                ></ha-input>
            `;
        }

        // Show full orientation selector
        return FormField.renderField(this, 'style.track.orientation', {
            label: 'Orientation',
        });
    }

    /**
     * Render preset selector filtered by the currently selected component.
     *
     * Uses the `compatibleComponents` metadata on each preset to determine which
     * presets are valid for the current component selection:
     * - No component selected → show presets with compatibleComponents: ['default']
     * - component: 'shaped'   → show presets with compatibleComponents: ['shaped']
     * - Presets without compatibleComponents are always shown (legacy / no restriction)
     *
     * @returns {TemplateResult}
     * @private
     */
    /**
     * Commit a preset; when it does not run on the current component (a family
     * preset such as picard-gauge-column picked under 'picard'), switch to the
     * component it runs on.
     * @param {string|undefined} name
     * @private
     */
    _selectPreset(name) {
        const presetData = name ? window.lcards?.core?.stylePresetManager?.getPreset('slider', name) : null;
        const compatible = presetData?.compatibleComponents;
        const current = this.config?.component || '';
        if (current && compatible && !compatible.includes(current)) {
            this._updateConfig({ preset: name, component: presetData.component ?? compatible[0] });
            return;
        }
        this._setConfigValue('preset', name);
    }

    _renderPresetSelector() {
        const stylePresetManager = window.lcards?.core?.stylePresetManager;
        if (!stylePresetManager) return html``;

        const allPresets = stylePresetManager.getAvailablePresets('slider');
        const currentComponent = this.config?.component || '';

        // Filter presets by compatibility with the selected component
        const filteredPresets = allPresets.filter(name => {
            const presetData = stylePresetManager.getPreset('slider', name);
            if (!presetData) return true;

            const compatible = presetData.compatibleComponents;
            if (!compatible) return true; // No restriction — always visible

            if (!currentComponent) {
                // No component selected: show 'default' compatible presets
                return compatible.includes('default');
            }

            return compatible.includes(currentComponent);
        });

        if (filteredPresets.length === 0) {
            return html`
                <ha-input
                    .label=${'Style Preset'}
                    .value=${'No presets available for this component'}
                    .disabled=${true}
                    .hint=${'Change or clear the component to see presets'}
                ></ha-input>
            `;
        }

        const options = [
            { value: '', label: '(None)' },
            ...filteredPresets.map(name => ({
                value: name,
                label: name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
            }))
        ];

        const currentPreset = this.config?.preset || '';
        const isIncompatible = currentPreset && !filteredPresets.includes(currentPreset);

        const helperText = currentComponent
            ? `Presets compatible with the '${currentComponent}' component`
            : 'Quick styling: select a component first to narrow the list';

        return html`
            <ha-selector
                .hass=${this.hass}
                .label=${'Style Preset'}
                .helper=${helperText}
                .selector=${{ select: { mode: 'dropdown', options } }}
                .value=${currentPreset}
                @value-changed=${(e) => this._selectPreset(e.detail.value || undefined)}>
            </ha-selector>
            ${isIncompatible ? html`
                <lcards-message type="warning">
                    Preset '${currentPreset}' doesn't work with component '${currentComponent}'.
                    Choose a compatible preset, or clear the component.
                </lcards-message>
            ` : ''}
        `;
    }

    /**
     * Render attribute selector dropdown
     * @returns {TemplateResult}
     * @private
     */
    _renderAttributeSelector() {
        const entityId = this.config?.entity;
        const currentValue = this.config?.control?.attribute || '';

        const entity = this.hass?.states?.[entityId];
        const isValidAttribute = !currentValue ||
                                (entity?.attributes && currentValue in entity.attributes);

        const attrOpts = entityId && this.hass?.states?.[entityId]
            ? Object.keys(this.hass.states[entityId].attributes || {}).sort()
                  .map(attr => ({ value: attr, label: attr }))
            : [];
        const options = [{ value: '__none__', label: '(Control entity state)' }, ...attrOpts];
        return html`
            <ha-selector
                .hass=${this.hass}
                .label=${'Attribute'}
                .helper=${'Entity attribute to control (e.g. brightness). Select "(Control entity state)" to clear.'}
                .disabled=${!entityId}
                .selector=${{ select: { mode: 'dropdown', options, custom_value: true } }}
                .value=${currentValue || '__none__'}
                @value-changed=${(e) => this._handleAttributeChange(e)}>
            </ha-selector>

            ${!isValidAttribute && currentValue && !currentValue.includes('{') && !currentValue.includes('[[[') ? html`
                <lcards-message
                    type="warning"
                    message="Attribute '${currentValue}' does not exist on entity '${entityId}' right now. The slider reads the entity state until it does.">
                </lcards-message>
            ` : ''}
            ${entityId && currentValue && !currentValue.includes('{') && !currentValue.includes('[[[') && !controlSetter(entityId.split('.')[0], currentValue) ? html`
                <lcards-message
                    type="info"
                    message="The slider can show '${currentValue}' but no action sets it, so the slider is read-only. Attributes it can set here: ${settableAttributes(entityId.split('.')[0]).join(', ') || 'none'}.">
                </lcards-message>
            ` : ''}
        `;
    }

    /**
     * Handle attribute dropdown change
     * @param {CustomEvent} event
     * @private
     */
    _handleAttributeChange(event) {
        const value = (event.detail?.value ?? '').trim();
        // '__none__' sentinel, empty string, null → remove attribute key entirely.
        // _updateConfig uses deepMerge which cannot delete keys, so we pre-patch
        // this.config directly then call _updateConfig({}) to trigger the normal
        // validation / YAML-sync / fireEvent pipeline without any merge interference.
        const control = { ...this.config?.control };
        if (value && value !== '__none__') {
            control.attribute = value;
        } else {
            delete control.attribute;
        }
        this.config = { ...this.config, control };
        this._updateConfig({});
    }

    /**
     * Define editor tabs - 5 tabs + utility tabs from base class
     * Conditionally adds Component Options tab when component has configurableOptions
     * @returns {Array} Tab definitions
     * @protected
     */
    _getTabDefinitions() {
        const baseTabs = [
            { label: 'Config', content: () => this._renderFromConfig(this._getConfigTabConfig()) }
        ];

        // Add Component Options tab right after Config if component has configurable options
        const componentName = this.config?.component;
        if (componentName) {
            const metadata = this._getComponentMetadata(componentName);
            if (metadata?.configurableOptions?.length > 0) {
                baseTabs.push({
                    label: 'Component Options',
                    docs: componentName === 'picard' ? '/cards/slider-card/components#picard-component'
                        : componentName === 'ring' ? '/cards/slider-card/components#ring-gauge'
                        : '/cards/slider-card/components#shaped-component',
                    content: () => this._renderComponentOptionsTab()
                });
            }
        }

        // Add remaining tabs
        baseTabs.push(
            { label: 'Slider Track', content: () => this._renderTrackTab() },
            // Borders frame the card's edges; a ring has none, so the tab is left out.
            ...(this._getSliderState().trackType === 'ring' ? [] : [{ label: 'Borders', content: () => this._renderBordersTab() }]),
            { label: 'Zones', content: () => this._renderZonesTab() },
            { label: 'Text Fields', content: () => this._renderTextTab() },
            { label: 'Actions', content: () => this._renderActionsTab() },
            // Sound tab: per-card mute + slider & action event overrides
            { label: 'Sound', content: () => this._renderSoundTab([
                'slider_drag_start', 'slider_change', 'slider_drag_end',
                'card_tap', 'card_hold', 'card_double_tap', 'card_denied', 'toggle_on', 'toggle_off'
            ]) }
        );

        return [
            ...baseTabs,
            ...this._getUtilityTabs()
        ];
    }

    // ============================================================================
    // TAB RENDERERS - 8-TAB STRUCTURE
    // ============================================================================

    /**
     * Config tab - declarative configuration
     * Consolidated: Component, Preset, Entity, Card ID
     */
    _getConfigTabConfig() {
        const state = this._getSliderState();

        return [
            {
                type: 'section',
                header: 'Component & Preset',
                description: 'Choose your slider type and a style presets',
                icon: 'mdi:shape',
                expanded: true,
                outlined: true,
                children: [
                    {
                        type: 'grid',
                        columns: 2,
                        children: [
                            {
                                type: 'field',
                                path: 'component',
                                label: 'Component',
                                helper: 'Shell SVG (basic, picard, etc.)'
                            },
                            {
                                type: 'custom',
                                render: () => this._renderOrientationSelector()
                            }
                        ]
                    },
                    {
                        type: 'custom',
                        render: () => this._renderPresetSelector()
                    },
                    ...(this.config.component ? [{
                        type: 'custom',
                        render: () => this._renderComponentInfo(this.config.component)
                    }] : [])
                ]
            },

            {
                type: 'section',
                header: 'Card Identification',
                description: 'ID and tags for rule targeting',
                icon: 'mdi:tag',
                expanded: false,
                outlined: true,
                children: [
                    {
                        type: 'field',
                        path: 'id',
                        label: 'Card ID',
                        helper: '[Optional] Custom ID for targeting with rules and animations'
                    },
                    {
                        type: 'field',
                        path: 'tags',
                        label: 'Tags',
                        helper: 'Select existing tags or type new ones for rule targeting'
                    },
                    {
                        type: 'field',
                        path: 'console'
                    }
                ]
            },

            {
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
                            { type: 'field', path: 'height' },
                            { type: 'field', path: 'width' },
                            { type: 'field', path: 'min_height' },
                            { type: 'field', path: 'min_width' },
                            { type: 'field', path: 'max_height' },
                            { type: 'field', path: 'max_width' },
                            { type: 'field', path: 'overflow' },
                            { type: 'field', path: 'z_index' },
                            { type: 'field', path: 'overflow_x' },
                            { type: 'field', path: 'overflow_y' },
                        ]
                    },
                    { type: 'custom', render: () => this._renderLayoutCardHint() }
                ]
            }
        ];
    }

    /**
     * Track Tab - Pills or Gauge styling (dynamic based on track type)
     * @returns {TemplateResult}
     * @private
     */
    _renderTrackTab() {
        const state = this._getSliderState();
        const trackType = state.trackType; // Cache to ensure consistency

        lcardsLog.debug('[LCARdSSliderEditor] Rendering track tab with type:', trackType, 'Full state:', state);

        return html`
            <!-- Entity Configuration -->
            <lcards-form-section
                header="Entity Configuration"
                description="Entity to control and basic settings"
                icon="mdi:home-automation"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                ${FormField.renderField(this, 'entity', {
                    label: 'Entity',
                    helper: 'Entity to control/display (light, cover, fan, sensor, etc.)'
                })}
                ${this._renderEntityKeyField()}
                ${this._renderPlaceFields()}
                ${this._renderForecastFields()}

                ${this._renderAttributeSelector()}

                ${this._renderRangesAttributeSelector()}

                ${this._renderStateAttributeSelector()}

                ${this._renderStateClassificationElseSelector()}
            </lcards-form-section>

            <!-- A console key in place of an entity -->
            <lcards-form-section
                header="Console key"
                description="A value of the card's console to read and write in place of an entity: a timeline, a zoom, a layer's opacity"
                icon="mdi:console-network"
                ?expanded=${!!this.config?.control?.key}
                ?outlined=${true}
                headerLevel="4">

                ${FormField.renderField(this, 'control.key')}
                ${this.config?.control?.key && this.config?.entity ? html`<lcards-message data-console-note="entity" type="warning"
                    .message=${'A slider takes an entity or a console key, not both. Clear one of them.'}></lcards-message>` : ''}
                ${this.config?.control?.key && !this.config?.console ? html`<lcards-message data-console-note="console" type="warning"
                    .message=${'A console key needs the card\'s console. Set Console under Card Identification.'}></lcards-message>` : ''}
                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, 'control.default')}
                    ${FormField.renderField(this, 'control.reset_after')}
                </lcards-grid-layout>
                ${this.config?.control?.detent !== null && typeof this.config?.control?.detent === 'object'
                    ? html`<lcards-message data-console-note="detent" type="info"
                        .message=${`The detent is ${this.config.control.detent.value}, within ${this.config.control.detent.steps ?? 2} steps: its number of steps is set in YAML.`}></lcards-message>`
                    : FormField.renderField(this, 'control.detent')}
            </lcards-form-section>

            ${this._renderOptionsSection()}

            <!-- Visual Range & Direction Configurator -->
            <lcards-form-section
                header="Range & Direction"
                description="Interactive visual configuration for slider ranges and direction"
                icon="mdi:tune-variant"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, 'control.locked', {
                        label: 'Display Only',
                        helper: 'Only show the value. Always on when nothing can be set (sensors, attributes no action sets)'
                    })}

                    ${FormField.renderField(this, 'control.step', {
                        label: 'Step Size',
                        helper: 'Increment size'
                    })}

                    ${FormField.renderField(this, 'control.live_update', {
                        label: 'Live update',
                        helper: 'The entity follows the slider while you drag it. On for lights, off for everything else unless set',
                        value: this.config?.control?.live_update ?? String(this.config?.entity ?? '').startsWith('light.')
                    })}

                    ${trackType === 'ring' ? '' : FormField.renderField(this, 'control.drag', {
                        label: 'Drag',
                        helper: 'Jump: a press sets the value there. Handle: only the handle drags, so the page scrolls over the track. Relative: a drag moves the value; taps do nothing'
                    })}
                </lcards-grid-layout>

                <lcards-slider-range-visualizer
                    .hass=${this.hass}
                    .displayMin=${this.config?.style?.track?.display?.min ?? this.config?.control?.min ?? 0}
                    .displayMax=${this.config?.style?.track?.display?.max ?? this.config?.control?.max ?? 100}
                    .controlMin=${this.config?.control?.min ?? 0}
                    .controlMax=${this.config?.control?.max ?? 100}
                    .orientation=${state.orientation}
                    ?hideOrientation=${trackType === 'ring'}
                    .invertFill=${this.config?.style?.track?.invert_fill ?? false}
                    .invertValue=${this.config?.control?.invert_value ?? false}
                    .currentValue=${50}
                    .unit=${this.config?.style?.track?.display?.unit ?? ''}
                    @range-changed=${this._handleRangeChanged}
                    @direction-changed=${this._handleDirectionChanged}>
                </lcards-slider-range-visualizer>
            </lcards-form-section>

            <!-- Dynamic: Pills, Gauge, or Shaped Configuration -->
            ${trackType === 'pills'
                ? this._renderPillsConfiguration()
                : trackType === 'shaped'
                    ? this._renderShapedConfiguration()
                    : trackType === 'ring'
                        ? this._renderRingConfiguration()
                        : this._renderGaugeConfiguration()}

            <!-- Track Margins (not for the ring: it sizes itself from the card) -->
            ${trackType === 'ring' ? '' : html`<lcards-form-section
                header="Track Margins"
                description="Spacing around slider track"
                icon="mdi:arrow-expand-all"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${renderFollowable(this, 'style.track.margin', 'Track margin', html`<lcards-object-editor
                    .editor=${this}
                    path="style.track.margin"
                    .properties=${['top', 'right', 'bottom', 'left']}
                    controlType="number"
                    .controlConfig=${{ min: 0, max: 100, mode: 'box', unit_of_measurement: 'px' }}
                    columns="2">
                </lcards-object-editor>`)}
            </lcards-form-section>`}

            <!-- Value Tween -->
            <lcards-form-section
                header="Value Animation"
                description="Ease the track (fill or pills) and markers between old and new values when the entity changes on its own (does not affect dragging)"
                icon="mdi:motion"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, 'value_tween.enabled', {
                        label: 'Enable Value Tween'
                    })}

                    ${FormField.renderField(this, 'value_tween.duration', {
                        label: 'Duration'
                    })}

                    ${FormField.renderField(this, 'value_tween.ease', {
                        label: 'Easing'
                    })}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                        <!--
                            "track" always applies (it covers whichever value
                            representation the current track type has: gauge/shaped
                            fill, or pills opacity).
                            "markers" is hidden in shaped mode, which never renders them.
                        -->
                        ${FormField.renderField(this, 'value_tween.targets.track', {
                            label: 'Track'
                        })}

                        ${trackType !== 'shaped' ? FormField.renderField(this, 'value_tween.targets.markers', {
                            label: 'Markers'
                        }) : ''}
                    </lcards-grid-layout>
            </lcards-form-section>

            <!-- Live Drag-Value Badge -->
            ${this._renderDragBadgeConfiguration()}

            <!-- Color-Coded Ranges -->
            ${this._renderRangesConfiguration()}
        `;
    }

    /**
     * Live drag-value badge configuration — a floating badge that follows the drag
     * position while the user is actively dragging the slider (mirrors HA's native
     * slider drag badge). Never shown for entity-driven/external value changes.
     * @returns {TemplateResult}
     * @private
     */
    _renderDragBadgeConfiguration() {
        const enabled = this.config?.drag_badge?.enabled === true;
        const backgroundEnabled = this.config?.drag_badge?.background?.enabled !== false;
        const borderEnabled = this.config?.drag_badge?.border?.enabled !== false;
        const releaseBehavior = this.config?.drag_badge?.release?.behavior ?? 'fade';
        // a locked slider never drags: the badge does nothing (x-ui-hints.when on drag_badge.enabled)
        if (!this._pathApplies('drag_badge.enabled')) return html``;

        return html`
            <lcards-form-section
                header="Live Value Badge"
                description="Floating badge that follows the drag position while dragging; shows the value before it's committed to the entity, like Home Assistant's native slider drag indicator."
                icon="mdi:tooltip-text"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${FormField.renderField(this, 'drag_badge.enabled', {
                    label: 'Enable Value Badge'
                })}

                ${enabled ? html`
                    ${FormField.renderField(this, 'drag_badge.always')}
                    ${FormField.renderField(this, 'drag_badge.position')}
                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'drag_badge.format.decimals', {
                            label: 'Decimal Places',
                            helper: 'Leave blank for locale-default formatting'
                        })}
                        ${FormField.renderField(this, 'drag_badge.format.show_unit', {
                            label: 'Show Unit'
                        })}
                    </lcards-grid-layout>
                    ${FormField.renderField(this, 'drag_badge.format.unit', {
                        label: 'Unit Override',
                        helper: 'Leave blank to use the track\'s display unit'
                    })}

                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'drag_badge.font_size', {
                            label: 'Font Size (px)'
                        })}
                        ${FormField.renderField(this, 'drag_badge.offset.x', {
                            label: 'Offset X (px)'
                        })}
                    </lcards-grid-layout>
                    ${FormField.renderField(this, 'drag_badge.offset.y', {
                        label: 'Offset Y (px)',
                        helper: 'Default anchor is above the track (horizontal) or beside it (vertical)'
                    })}

                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity || ''}
                        basePath="drag_badge.color"
                        header="Badge Text Colour"
                        description="State-based colour of the badge text"
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    ${FormField.renderField(this, 'drag_badge.background.enabled', {
                        label: 'Show Background'
                    })}
                    ${backgroundEnabled ? html`
                        <lcards-color-section-v2
                            .editor=${this}
                            .entityId=${this.config?.entity || ''}
                            basePath="drag_badge.background.color"
                            header="Badge Background Colour"
                            description="State-based colour of the badge background chip"
                            .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                            ?allowCustomStates=${true}
                            ?expanded=${false}>
                        </lcards-color-section-v2>
                    ` : ''}

                    ${FormField.renderField(this, 'drag_badge.border.enabled', {
                        label: 'Show Border'
                    })}
                    ${borderEnabled ? html`
                        ${FormField.renderField(this, 'drag_badge.border.width', {
                            label: 'Border Width (px)'
                        })}
                        <lcards-color-section-v2
                            .editor=${this}
                            .entityId=${this.config?.entity || ''}
                            basePath="drag_badge.border.color"
                            header="Badge Border Colour"
                            description="State-based colour of the badge border"
                            .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                            ?allowCustomStates=${true}
                            ?expanded=${false}>
                        </lcards-color-section-v2>
                    ` : ''}

                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'drag_badge.release.behavior', {
                            label: 'Release Behaviour',
                            helper: 'What happens when you let go, before the entity commit. Always instant when reduced-motion is enabled.'
                        })}
                        ${releaseBehavior === 'fade' ? FormField.renderField(this, 'drag_badge.release.duration', {
                            label: 'Fade Duration'
                        }) : ''}
                    </lcards-grid-layout>
                ` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * Ranges Configuration - Color-coded bands and value markers
     * @returns {TemplateResult}
     * @private
     */
    _renderRangesConfiguration() {
        const ranges = this.config?.style?.ranges || [];
        const trackType = this._getSliderState().trackType;

        return html`
            <lcards-form-section
                header="Ranges &amp; Value Markers"
                description="Colour-coded bands and live-value indicators on the track"
                icon="mdi:palette"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message
                    type="info"
                    message="Bands colour a fixed part of the track. Value markers follow a live attribute: an indicator in gauge mode, a pill in pills mode, a line or shape on the ring.">
                </lcards-message>

                <div class="range-list" style="display: flex; flex-direction: column; gap: 8px; margin: 16px 0;">
                    ${ranges.length === 0 ? html`
                        <div style="text-align: center; padding: 32px 16px; color: var(--secondary-text-color);">
                            <ha-icon icon="mdi:palette-outline" style="font-size: 48px; opacity: 0.3; display: block; margin: 0 auto 12px;"></ha-icon>
                            <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 4px;">No ranges defined</div>
                            <div>Add a band range or a value marker</div>
                        </div>
                    ` : html`
                        ${ranges.map((range, index) => this._renderRangeItem(range, index, trackType))}
                    `}
                </div>

                <!-- Add Buttons -->
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <ha-button @click=${() => this._addBandRange()}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Band Range
                    </ha-button>
                    <ha-button @click=${() => this._addMarkerRange()}>
                        <ha-icon icon="mdi:map-marker-plus" slot="start"></ha-icon>
                        Add Value Marker
                    </ha-button>
                </div>
            </lcards-form-section>
        `;
    }

    /**
     * Render a single range item — branches on band vs marker mode
     * @param {Object} range - Range configuration
     * @param {number} index - Range index
     * @param {string} trackType - Current track type ('pills'|'gauge'|'shaped')
     * @returns {TemplateResult}
     * @private
     */
    _renderRangeItem(range, index, trackType = 'pills') {
        const basePath = `style.ranges.${index}`;
        const isExpanded = this._expandedRanges[index] || false;
        const isMarker = 'value' in range;

        const rangeDisplay = isMarker
            ? `Marker: ${String(range.value).substring(0, 40)}`
            : `Band: ${range.min ?? 0} – ${range.max ?? 100}`;

        const itemStyle = 'background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;';
        const headerStyle = 'display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; user-select: none; background: var(--secondary-background-color);';
        const iconColor = (typeof range.color === 'string' && range.color) || 'var(--primary-color)';
        const iconStyle = `color: ${iconColor}; --mdc-icon-size: 24px;`;
        const infoStyle = 'flex: 1; min-width: 0;';
        const labelStyle = 'font-weight: var(--ha-font-weight-medium); font-size: var(--ha-font-size-m);';
        const valueStyle = 'font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-top: 2px;';
        const typeBadgeStyle = `font-size: var(--ha-font-size-xs); font-weight: var(--ha-font-weight-bold); letter-spacing: 0.5px; padding: 2px 6px; border-radius: 4px; background: ${isMarker ? 'var(--info-color, #4fc3f7)' : 'var(--success-color, #4caf50)'}22; color: ${isMarker ? 'var(--info-color, #4fc3f7)' : 'var(--success-color, #4caf50)'};`;
        const actionsStyle = 'display: flex; gap: 4px; align-items: center;';
        const expandIconStyle = `transition: transform 0.2s;${isExpanded ? ' transform: rotate(180deg);' : ''}`;
        const contentStyle = 'padding: 16px; border-top: 1px solid var(--divider-color); display: flex; flex-direction: column; gap: 12px;';

        return html`
            <div class="range-item" style="${itemStyle}">
                <!-- Range Header -->
                <div class="range-header" style="${headerStyle}" @click=${() => this._toggleRangeExpanded(index)}>
                    <ha-icon style="${iconStyle}" icon="${isMarker ? 'mdi:map-marker' : 'mdi:chart-box'}"></ha-icon>

                    <div style="${infoStyle}">
                        <div style="${labelStyle}">
                            ${isMarker ? 'Value Marker' : 'Band Range'} ${index + 1}
                            <span style="${typeBadgeStyle}">${isMarker ? 'MARKER' : 'BAND'}</span>
                        </div>
                        <div style="${valueStyle}">${rangeDisplay}</div>
                    </div>

                    <div style="${actionsStyle}">
                        <ha-icon-button
                            @click=${(e) => this._deleteRange(e, index)}
                            .label=${'Delete'}
                            .path=${'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z'}>
                        </ha-icon-button>
                    </div>

                    <ha-icon style="${expandIconStyle}" icon="mdi:chevron-down"></ha-icon>
                </div>

                <!-- Expanded Content -->
                ${isExpanded ? html`
                    <div style="${contentStyle}">
                        ${isMarker
                            ? this._renderMarkerRangeContent(range, basePath, trackType)
                            : this._renderBandRangeContent(range, basePath, trackType)
                        }
                    </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * A list of values in place of a range (`control.options`): a row for each, its value and the
     * text at its stop. The list needs two values to be one; a select entity brings its own.
     * @private
     */
    _renderOptionsSection() {
        const raw = this.config?.control?.options;
        const list = Array.isArray(raw) ? raw : [];
        const rows = list.map((item) => (item !== null && typeof item === 'object' ? { value: item.value ?? '', label: item.label ?? '' } : { value: item ?? '', label: '' }));
        /** A row as the config writes it: a plain value, or a value with its label; a number where the text is one */
        const entry = (/** @type {{ value: any, label: any }} */ row) => {
            const text = String(row.value ?? '').trim();
            const value = text !== '' && Number.isFinite(Number(text)) ? Number(text) : text;
            const label = String(row.label ?? '').trim();
            return label ? { value, label } : value;
        };
        const write = (/** @type {{ value: any, label: any }[]} */ next) => this._setConfigExact('control.options', next.length ? next.map(entry) : undefined);
        const change = (/** @type {number} */ i, /** @type {'value' | 'label'} */ key, /** @type {string} */ v) => write(rows.map((row, n) => (n === i ? { ...row, [key]: v } : row)));
        const selectEntity = ['select', 'input_select'].includes(String(this.config?.entity ?? '').split('.')[0]);
        return html`
            <lcards-form-section
                header="A list of values"
                description="Named stops in place of a range: the handle moves between them and the slider writes the one it rests on"
                icon="mdi:format-list-numbered"
                ?expanded=${rows.length > 0}
                ?outlined=${true}
                headerLevel="4"
                data-section="options">
                ${selectEntity && !rows.length ? html`<lcards-message type="info" .message=${'This entity brings its own list of options. A list here replaces it.'}></lcards-message>` : ''}
                ${rows.length === 1 ? html`<lcards-message type="warning" data-options-note="one" .message=${'A list needs at least two values.'}></lcards-message>` : ''}
                ${rows.map((row, i) => html`
                    <div class="option-row" data-option=${i}>
                        <ha-input label="Value" .value=${String(row.value)} data-option-field="value"
                            @change=${(/** @type {any} */ e) => change(i, 'value', e.target.value)}></ha-input>
                        <ha-input label="Label" .value=${String(row.label)} hint="Empty: the value" data-option-field="label"
                            @change=${(/** @type {any} */ e) => change(i, 'label', e.target.value)}></ha-input>
                        <ha-icon-button .label=${'Remove this value'} data-action="remove-option" @click=${() => write(rows.filter((_, n) => n !== i))}>
                            <ha-icon icon="mdi:delete-outline"></ha-icon>
                        </ha-icon-button>
                    </div>`)}
                <div class="option-actions">
                    <ha-button appearance="plain" data-action="add-option"
                        @click=${() => write(rows.length ? [...rows, { value: '', label: '' }] : [{ value: this.config?.control?.min ?? 0, label: '' }, { value: this.config?.control?.max ?? 100, label: '' }])}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>${rows.length ? 'Add value' : 'Add a list'}
                    </ha-button>
                </div>
            </lcards-form-section>
        `;
    }

    /**
     * Render expanded content for band ranges (min/max/color/opacity)
     * @private
     */
    _renderBandRangeContent(range, basePath, trackType = 'gauge') {
        const opacityHelper = trackType === 'pills'
            ? 'Gauge mode only. In pills mode use Track Settings › Appearance › Unfilled Opacity instead.'
            : (trackType === 'shaped' || trackType === 'ring')
                ? 'Opacity (0–1, default: 1)'
                : 'Background opacity (0–1, default: 0.3)';
        return html`
            <lcards-grid-layout columns="2">
                ${FormField.renderField(this, `${basePath}.min`, {
                    label: 'Min Value',
                    helper: 'Range start (in display space)'
                })}
                ${FormField.renderField(this, `${basePath}.max`, {
                    label: 'Max Value',
                    helper: 'Range end (in display space)'
                })}
            </lcards-grid-layout>

            <lcards-color-section-v2
                .editor=${this}
                .entityId=${this.config?.entity || ''}
                basePath="${basePath}.color"
                header="Band Colour"
                description="State-based background colour for this zone"
                .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                ?allowCustomStates=${true}
                ?expanded=${true}>
            </lcards-color-section-v2>

            ${FormField.renderField(this, `${basePath}.opacity`, {
                label: 'Opacity',
                helper: opacityHelper
            })}
            ${trackType === 'gauge' ? FormField.renderField(this, `${basePath}.lane`, {
                label: 'Lane',
                helper: 'A row across the track for this band, 1 the first: bands in lanes stand one over the other. Empty: the whole track.'
            }) : ''}
            ${trackType === 'gauge' ? FormField.renderField(this, `${basePath}.border.width`, {
                label: 'Outline width',
                helper: 'Pixels. Empty with no colour: no outline'
            }) : ''}
            ${trackType === 'gauge' ? FormField.renderField(this, `${basePath}.border.color`, {
                label: 'Outline colour',
                helper: 'An outline round this band, to mark it among others (a level gauge)'
            }) : ''}
        `;
    }

    /**
     * Render expanded content for value markers
     * Shows: value template, color, label, + mode-specific sub-sections
     * @private
     */
    _renderMarkerRangeContent(range, basePath, trackType) {
        const isGauge = trackType === 'gauge';
        const isRing = trackType === 'ring';
        const isPills = trackType === 'pills';

        // The shaped component doesn't draw value markers at all.
        if (trackType === 'shaped') {
            return html`
                ${FormField.renderField(this, `${basePath}.value`, { label: 'Marker Value / Template' })}
                <lcards-message type="info"
                    message="The shaped component doesn't draw value markers. Switch to a gauge, pills or ring style to see them.">
                </lcards-message>
            `;
        }
        if (isRing) return this._renderRingMarkerContent(basePath);
        const indExpanded = this._expandedRanges[`${basePath}_ind`] || false;
        const pillExpanded = this._expandedRanges[`${basePath}_pill`] || false;

        return html`
            <!-- Value template -->
            ${FormField.renderField(this, `${basePath}.value`, {
                label: 'Marker Value / Template',
                helper: 'Template resolving to a position on the track. Examples: {entity.attributes.current_temperature}, {states.sensor.outdoor_temp.state}, [[[return hass.states["sensor.x"].state]]], {datasource:name}'
            })}

            ${isPills ? html`
                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="${basePath}.color"
                    header="Pill Highlight Colour"
                    description="State-based colour used to highlight this marker pill"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>
            ` : ''}

            <!-- Indicator shape settings (gauge mode) -->
            ${isGauge ? html`<lcards-form-section
                header="Indicator Shape"
                description="Gauge mode: shape used for this marker. Falls back to the global gauge indicator settings if not set."
                icon="mdi:map-marker"
                ?expanded=${indExpanded}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${(e) => { this._expandedRanges[`${basePath}_ind`] = e.detail.expanded; this.requestUpdate(); }}>


                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.indicator.type`, {
                        label: 'Shape',
                        helper: 'Defaults to style.gauge.indicator.type'
                    })}

                    ${FormField.renderField(this, `${basePath}.indicator.rotation`, {
                        label: 'Rotation (°)',
                        helper: 'Rotation in degrees'
                    })}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.indicator.size.width`, {
                        label: 'Width (px)',
                        helper: 'Indicator width'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.size.height`, {
                        label: 'Height (px)',
                        helper: 'Indicator height'
                    })}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.indicator.offset.x`, {
                        label: 'Offset X (px)'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.offset.y`, {
                        label: 'Offset Y (px)'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="${basePath}.indicator.color"
                    header="Indicator Colour"
                    description="State-based colour of the indicator shape. Fallback: style.gauge.marker_indicator.color → white"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.indicator.border.enabled`, {
                        value: this._getConfigValue(`${basePath}.indicator.border.enabled`) === true,
                        label: 'Show Border',
                        helper: 'Outline border on the indicator shape'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.border.width`, {
                        label: 'Border Width (px)'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="${basePath}.indicator.border.color"
                    header="Border Colour"
                    description="State-based colour of the indicator border"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>` : ''}

            <!-- Pill style settings (pills mode) -->
            ${isPills ? html`<lcards-form-section
                header="Pill Marker Style"
                description="Pills mode: how the highlighted pill looks."
                icon="mdi:pill"
                ?expanded=${pillExpanded}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${(e) => { this._expandedRanges[`${basePath}_pill`] = e.detail.expanded; this.requestUpdate(); }}>


                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.pill_style.stroke`, {
                        label: 'Show Outline',
                        helper: 'Draw a border on the marker pill to distinguish it from neighbours'
                    })}
                    ${FormField.renderField(this, `${basePath}.pill_style.stroke_width`, {
                        label: 'Outline Width (px)',
                        helper: 'Border thickness (default: 2)'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="${basePath}.pill_style.stroke_color"
                    header="Outline Colour"
                    description="State-based outline colour. Falls back to the pill fill colour (Pill Highlight Colour above) if unset."
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>` : ''}

            ${this._renderMarkerLabelSection(basePath)}
        `;
    }

    /**
     * Value marker label section (gauge, pills and ring).
     * @param {string} basePath - style.ranges.N
     * @returns {TemplateResult}
     * @private
     */
    _renderMarkerLabelSection(basePath) {
        const labelExpanded = this._expandedRanges[`${basePath}_label`] || false;
        const isRing = this._getSliderState().trackType === 'ring';
        return html`
            <!-- Label settings (optional text caption) -->
            <lcards-form-section
                header="Label"
                description="${isRing ? 'Optional text caption outside the ring, beyond the marker' : 'Optional text caption shown next to the marker (gauge mode) or highlighted pill (pills mode)'}"
                icon="mdi:tag-text"
                ?expanded=${labelExpanded}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${(e) => { this._expandedRanges[`${basePath}_label`] = e.detail.expanded; this.requestUpdate(); }}>

                ${FormField.renderField(this, `${basePath}.label.text`, {
                    label: 'Label Text',
                    helper: 'Static text or a template: {entity.attributes.x} / {states.entity_id.state} tokens, {{ Jinja2 }}, [[[ JS ]]], or {datasource:name} are all supported.'
                })}

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.label.font_size`, {
                        label: 'Font Size (px)',
                        helper: isRing ? 'Default 12px on the ring' : 'Defaults to the gauge tick-label size (14px)'
                    })}
                    ${FormField.renderField(this, `${basePath}.label.offset.x`, {
                        label: 'Offset X (px)'
                    })}
                </lcards-grid-layout>
                ${FormField.renderField(this, `${basePath}.label.offset.y`, {
                    label: 'Offset Y (px)'
                })}

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="${basePath}.label.color"
                    header="Label Colour"
                    description="State-based colour of the label text"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>
        `;
    }

    /**
     * Value marker settings on the ring: shape, anchoring, size, radial offset,
     * colours and the label. Rotation follows the ring, so it isn't offered.
     * @param {string} basePath - style.ranges.N
     * @returns {TemplateResult}
     * @private
     */
    _renderRingMarkerContent(basePath) {
        const indExpanded = this._expandedRanges[`${basePath}_ind`] ?? true;
        return html`
            ${FormField.renderField(this, `${basePath}.value`, {
                label: 'Marker Value / Template',
                helper: 'Template resolving to a position on the ring. Examples: {entity.attributes.current_temperature}, {states.sensor.outdoor_temp.state}, {datasource:name}'
            })}

            <lcards-form-section
                header="Marker Shape"
                description="Line (default) across the ring, triangle pointing at it, or a dot"
                icon="mdi:map-marker"
                ?expanded=${indExpanded}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${(e) => { this._expandedRanges[`${basePath}_ind`] = e.detail.expanded; this.requestUpdate(); }}>

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.indicator.type`, {
                        label: 'Shape',
                        helper: 'line (default), triangle or round'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.align`, {
                        label: 'Anchor',
                        helper: 'start = inner edge, center = band, end = outer edge'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.size.width`, {
                        label: 'Width (px)',
                        helper: 'Across the ring (a dot: its diameter)'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.size.height`, {
                        label: 'Length (px)',
                        helper: 'Along the radius (line, triangle)'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.offset.y`, {
                        label: 'Radial Offset (px)',
                        helper: 'Positive moves it outward'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="${basePath}.indicator.color"
                    header="Marker Colour"
                    description="State-based colour of the marker"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, `${basePath}.indicator.border.enabled`, {
                        value: this._getConfigValue(`${basePath}.indicator.border.enabled`) === true,
                        label: 'Show Border',
                        helper: 'Outline on a triangle or dot'
                    })}
                    ${FormField.renderField(this, `${basePath}.indicator.border.width`, {
                        label: 'Border Width (px)'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="${basePath}.indicator.border.color"
                    header="Border Colour"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            ${this._renderMarkerLabelSection(basePath)}
        `;
    }

    /**
     * Toggle range expanded state
     * @param {number} index - Range index
     * @private
     */
    _toggleRangeExpanded(index) {
        this._expandedRanges[index] = !this._expandedRanges[index];
        this.requestUpdate();
    }

    /**
     * Add a new band range (min/max/color zone)
     * @private
     */
    _addBandRange() {
        const ranges = this.config?.style?.ranges || [];
        const newRange = {
            min: 0,
            max: 100,
            color: 'var(--primary-color)',
            opacity: 0.3
        };
        this._updateConfig({
            style: { ...this.config.style, ranges: [...ranges, newRange] }
        });
        // Auto-expand the new item
        this._expandedRanges[ranges.length] = true;
        this.requestUpdate();
    }

    /**
     * Add a new value marker range
     * @private
     */
    _addMarkerRange() {
        const ranges = this.config?.style?.ranges || [];
        const newRange = {
            value: '',
            color: 'var(--warning-color)'
        };
        this._updateConfig({
            style: { ...this.config.style, ranges: [...ranges, newRange] }
        });
        // Auto-expand the new item
        this._expandedRanges[ranges.length] = true;
        this.requestUpdate();
    }

    /**
     * Delete a range from the configuration
     * @param {Event} e - Click event
     * @param {number} index - Range index to delete
     * @private
     */
    _deleteRange(e, index) {
        e.stopPropagation(); // Prevent expansion panel from toggling
        e.preventDefault(); // Prevent any default action

        const ranges = this.config?.style?.ranges || [];
        const updatedRanges = ranges.filter((_, i) => i !== index);

        this._updateConfig({
            style: {
                ...this.config.style,
                ranges: updatedRanges
            }
        });
    }

    /**
     * Pills Configuration - Pills settings with INLINE gradient colors
     * @returns {TemplateResult}
     * @private
     */
    _renderPillsConfiguration() {
        return html`
            <lcards-form-section
                header="Pills Settings"
                description="Segment configuration and appearance"
                icon="mdi:view-sequential"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="1">
                    ${FormField.renderField(this, 'style.track.segments.count', {
                        label: 'Segment Count',
                        helper: 'Number of pill segments'
                    })}

                    ${FormField.renderField(this, 'style.track.segments.gap', {
                        label: 'Gap Size (px)',
                        helper: 'Space between segments'
                    })}

                    ${FormField.renderField(this, 'style.track.segments.shape.radius', {
                        label: 'Border Radius (px)',
                        helper: 'Roundness of pill corners'
                    })}

                    ${FormField.renderField(this, 'style.track.segments.size.height', {
                        label: 'Pill Height (px)',
                        helper: 'Height of each pill'
                    })}
                </lcards-grid-layout>

            </lcards-form-section>

            <!-- Opacity Settings -->
            <lcards-form-section
                header="Appearance"
                description="Opacity for filled and unfilled pills"
                icon="mdi:opacity"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <!-- Gradient colours — state-based pickers support match-light, active/inactive, etc. -->
                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.track.segments.gradient.start"
                    header="Gradient Start Colour"
                    description="State-based colour at minimum value (left/bottom)"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.track.segments.gradient.end"
                    header="Gradient End Colour"
                    description="State-based colour at maximum value (right/top)"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="1">
                    ${FormField.renderField(this, 'style.track.segments.appearance.unfilled.opacity', {
                        label: 'Unfilled Opacity',
                        helper: 'Opacity for unfilled pills (0-1, default: 0.2)'
                    })}

                    ${FormField.renderField(this, 'style.track.segments.appearance.filled.opacity', {
                        label: 'Filled Opacity',
                        helper: 'Opacity for filled pills (0-1, default: 1.0)'
                    })}
                </lcards-grid-layout>
            </lcards-form-section>
        `;
    }

    /**
     * Gauge Configuration - Gauge settings with INLINE colors per section
     * @returns {TemplateResult}
     * @private
     */
    _renderGaugeConfiguration() {
        return html`
            <!-- Progress Bar -->
            <lcards-form-section
                header="Progress Bar"
                description="Fill bar and background track"
                icon="mdi:progress-check"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <!-- Progress Bar Fill subsection -->
                <lcards-form-section
                    header="Progress Bar Fill"
                    description="Current value indicator bar"
                    icon="mdi:progress-check"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <!-- Layout: height, alignment, layer -->
                    <lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.progress_bar.height', {
                            label: 'Height',
                            helper: 'Cross-sectional thickness (width in vertical, height in horizontal)'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.align', {
                            label: 'Alignment',
                            helper: 'Cross-sectional alignment',
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.layer', {
                            label: 'Layer',
                            helper: 'Render behind or in front of tick marks',
                        })}
                    </lcards-grid-layout>

                    <!-- Fill radius: per-end controls (start = left/bottom, end = right/top) -->
                    ${renderFollowable(this, 'style.gauge.progress_bar.radius', 'Fill radius', html`<lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.progress_bar.radius.start', {
                            label: 'Radius Start',
                            helper: 'Fill bar start-end radius: left (horizontal) or bottom (vertical)'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.radius.end', {
                            label: 'Radius End',
                            helper: 'Fill bar end radius: right (horizontal) or top (vertical)'
                        })}
                    </lcards-grid-layout>`)}

                    <!-- Padding -->
                    <lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.progress_bar.padding.top', {
                            label: 'Padding Top',
                            helper: 'Top padding in pixels'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.padding.right', {
                            label: 'Padding Right',
                            helper: 'Right padding in pixels'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.padding.bottom', {
                            label: 'Padding Bottom',
                            helper: 'Bottom padding in pixels'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.padding.left', {
                            label: 'Padding Left',
                            helper: 'Left padding in pixels'
                        })}
                    </lcards-grid-layout>

                    <!-- Fill colour -->
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity || ''}
                        basePath="style.gauge.progress_bar.color"
                        header="Progress Bar Colour"
                        description="State-based colour for the filled progress bar"
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                </lcards-form-section>

                <!-- Background Track subsection -->
                <lcards-form-section
                    header="Background Track"
                    description="Optional track drawn behind the fill bar"
                    icon="mdi:rectangle-outline"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <!-- Layout: thickness, extent min/max -->
                    <lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.progress_bar.background.height', {
                            label: 'Thickness',
                            helper: 'Background track cross-section. Defaults to the fill bar height.'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.background.min', {
                            label: 'Start Value',
                            helper: 'Value where the background track starts. Defaults to control.min.'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.background.max', {
                            label: 'End Value',
                            helper: 'Value where the background track ends. Defaults to control.max.'
                        })}
                    </lcards-grid-layout>

                    <!-- Background radius: per-end controls -->
                    ${renderFollowable(this, 'style.gauge.progress_bar.background.radius', 'Background radius', html`<lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.progress_bar.background.radius.start', {
                            label: 'Radius Start',
                            helper: 'Background start-end radius: left (horizontal) or bottom (vertical). Defaults to fill radius.'
                        })}
                        ${FormField.renderField(this, 'style.gauge.progress_bar.background.radius.end', {
                            label: 'Radius End',
                            helper: 'Background end radius: right (horizontal) or top (vertical). Defaults to fill radius.'
                        })}
                    </lcards-grid-layout>`)}

                    <!-- Background colour -->
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity || ''}
                        basePath="style.gauge.progress_bar.background.color"
                        header="Background Track Colour"
                        description="No colour = no background track is drawn"
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                </lcards-form-section>
            </lcards-form-section>

            <!-- Tick Marks & Scale with INLINE COLOR -->
            <lcards-form-section
                header="Tick Marks & Scale"
                description="Major and minor tick marks"
                icon="mdi:ruler"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <!-- Major Ticks Subsection -->
                <lcards-form-section
                    header="Major Tick Marks"
                    description="Primary scale marks"
                    icon="mdi:format-list-bulleted"
                    ?expanded=${true}
                    ?outlined=${false}
                    headerLevel="5">

                    <lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.scale.tick_marks.major.enabled', {
                            label: 'Show Major Ticks'
                        })}

                        ${FormField.renderField(this, 'style.gauge.scale.tick_marks.major.interval', {
                        label: 'Interval',
                        helper: 'Value interval between major ticks'
                    })}

                        ${FormField.renderField(this, 'style.gauge.scale.tick_marks.major.width', {
                        label: 'Line Width',
                        helper: 'Major tick line width in pixels'
                    })}
                    </lcards-grid-layout>
                </lcards-form-section>

                <!-- Minor Ticks Subsection -->
                <lcards-form-section
                    header="Minor Tick Marks"
                    description="Secondary scale marks"
                    icon="mdi:format-list-bulleted-square"
                    ?expanded=${false}
                    ?outlined=${false}
                    headerLevel="5">

                    <lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.scale.tick_marks.minor.enabled', {
                            label: 'Show Minor Ticks'
                        })}

                        ${FormField.renderField(this, 'style.gauge.scale.tick_marks.minor.interval', {
                        label: 'Interval',
                        helper: 'Value interval between minor ticks'
                    })}

                        ${FormField.renderField(this, 'style.gauge.scale.tick_marks.minor.height', {
                        label: 'Height',
                        helper: 'Minor tick height in pixels'
                    })}

                        ${FormField.renderField(this, 'style.gauge.scale.tick_marks.minor.width', {
                        label: 'Line Width',
                        helper: 'Minor tick line width in pixels'
                    })}
                    </lcards-grid-layout>
                </lcards-form-section>

                <!-- State-aware color sections for ticks -->
                ${this._pathApplies('style.gauge.scale.tick_marks.major.color') ? html`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.gauge.scale.tick_marks.major.color"
                    header="Major Tick Colours"
                    description="State-based colours for major tick marks - supports custom states"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>` : ''}

                ${this._pathApplies('style.gauge.scale.tick_marks.minor.color') ? html`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.gauge.scale.tick_marks.minor.color"
                    header="Minor Tick Colours"
                    description="State-based colours for minor tick marks - supports custom states"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>` : ''}

                <!-- Scale Labels Subsection with INLINE COLOR -->
                ${this._pathApplies('style.gauge.scale.labels.enabled') ? html`<lcards-form-section
                    header="Scale Labels"
                    description="Numeric labels on scale"
                    icon="mdi:format-text"
                    ?expanded=${false}
                    ?outlined=${false}
                    headerLevel="5">

                    <lcards-grid-layout>
                        ${FormField.renderField(this, 'style.gauge.scale.labels.enabled', {
                            label: 'Show Scale Labels'
                        })}

                        ${FormField.renderField(this, 'style.gauge.scale.labels.show_unit', {
                            label: 'Show Unit',
                            helper: 'Show unit suffix on labels. Disable to hide even when entity has a unit.'
                        })}

                        ${FormField.renderField(this, 'style.gauge.scale.labels.unit', {
                            label: 'Unit',
                            helper: 'Unit to append to values (e.g. °C, %, W). Leave empty to use entity unit.'
                        })}

                        ${FormField.renderField(this, 'style.gauge.scale.labels.font_size', {
                        label: 'Font Size',
                        helper: 'Label font size in pixels'
                    })}

                        ${FormField.renderField(this, 'style.gauge.scale.labels.padding', {
                        label: 'Padding',
                        helper: 'Space between tick and label in pixels'
                    })}

                        ${FormField.renderField(this, 'style.gauge.scale.labels.align', {
                        label: 'Label position',
                        helper: 'Beside the ticks, or at the far edge of the track'
                    })}

                        ${FormField.renderField(this, 'style.gauge.scale.labels.forecast.entity', {
                        label: 'Daily forecast from',
                        helper: 'On a timeline: each day name carries this weather entity\'s sky, high and low'
                    })}

                        ${FormField.renderField(this, 'style.gauge.scale.labels.forecast.place', {
                        label: 'Daily forecast at place',
                        helper: 'The id of a place of LCARdS Config, in place of the entity'
                    })}
                    </lcards-grid-layout>

                    <!-- State-aware label colors -->
                    ${this._pathApplies('style.gauge.scale.labels.color') ? html`<lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity || ''}
                        basePath="style.gauge.scale.labels.color"
                        header="Label Colours"
                        description="State-based colours for scale numeric labels - supports custom states"
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>` : ''}
                </lcards-form-section>` : ''}
            </lcards-form-section>

            <!-- Value Indicator with INLINE COLORS -->
            <lcards-form-section
                header="Value Indicator"
                description="Current value marker (optional)"
                icon="mdi:arrow-up-bold"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${FormField.renderField(this, 'style.gauge.indicator.enabled', {
                    label: 'Show Indicator',
                    helper: 'Display a marker at the current value'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.type', {
                    label: 'Indicator Type',
                    helper: 'line: rectangle, round: ellipse/circle, triangle: rotatable triangle'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.size.width', {
                    label: 'Width',
                    helper: 'Indicator width in pixels (or rx for round type)'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.size.height', {
                    label: 'Height',
                    helper: 'Indicator height in pixels (or ry for round type)'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.rotation', {
                    label: 'Rotation',
                    helper: 'Rotation angle in degrees (for triangle type, -180 to 180)'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.offset.x', {
                    label: 'Offset X',
                    helper: 'Horizontal offset from progress bar end (pixels)'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.offset.y', {
                    label: 'Offset Y',
                    helper: 'Vertical offset from progress bar end (pixels)'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.border.enabled', {
                    label: 'Show Border',
                    helper: 'Add border around indicator'
                })}

                ${FormField.renderField(this, 'style.gauge.indicator.border.width', {
                    label: 'Border Width',
                    helper: 'Border width in pixels'
                })}

                <!-- INLINE: Indicator colors -->
                ${this._pathApplies('style.gauge.indicator.color') ? html`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.gauge.indicator.color"
                    header="Indicator Colour"
                    description="State-based colour of value indicator"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>` : ''}

                ${this._pathApplies('style.gauge.indicator.border.color') ? html`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.gauge.indicator.border.color"
                    header="Indicator Border Colour"
                    description="State-based colour of indicator border"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * Whether a ring scale level (or the labels) is drawn: its block is set and
     * not `enabled: false`. The editor's Show switches use this rather than the
     * schema default, which would show them on before anything is drawn.
     * @param {string} path - e.g. style.ring.scale.tick_marks.major
     * @returns {boolean}
     * @private
     */
    _ringScaleShown(path) {
        const block = this._getConfigValue?.(path);
        return !!block && typeof block === 'object' && block.enabled !== false;
    }

    /**
     * Ring component settings (style.ring): angles, thickness, ends, colours, ticks.
     * @returns {TemplateResult}
     * @private
     */
    _renderRingConfiguration() {
        return html`
            <lcards-form-section
                header="Ring"
                description="Arc angles (0 = top, clockwise), thickness and ends"
                icon="mdi:circle-slice-7"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="2">
                    ${FormField.renderField(this, 'style.ring.start_angle', {
                        label: 'Start Angle',
                        helper: 'Where the minimum sits (default -135)'
                    })}
                    ${FormField.renderField(this, 'style.ring.end_angle', {
                        label: 'End Angle',
                        helper: 'Where the maximum sits (default 135); equal to start = full ring'
                    })}
                    ${FormField.renderField(this, 'style.ring.thickness', {
                        label: 'Thickness',
                        helper: 'Percent of the diameter (12%) or pixels (14)'
                    })}
                    ${FormField.renderField(this, 'style.ring.cap', {
                        label: 'Arc Ends'
                    })}
                    ${FormField.renderField(this, 'style.ring.focus_ring', {
                        label: 'Show Focus Outline',
                        helper: 'Outline while focused from the keyboard (off by default)'
                    })}
                </lcards-grid-layout>
            </lcards-form-section>

            <lcards-form-section
                header="Colours"
                description="Value arc and track colours"
                icon="mdi:water"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.ring.fill.color"
                    header="Value Arc Colour"
                    description="State-based colour of the value arc"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.ring.track.color"
                    header="Track Colour"
                    description="State-based colour of the unfilled ring"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <lcards-form-section
                header="Scale"
                description="Ticks and value labels outside the ring (the same settings as the gauge scale)"
                icon="mdi:ruler"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message type="info"
                    message="A tick level or the labels show once one of their settings is set. Labels sit at the major tick interval.">
                </lcards-message>

                <lcards-form-section header="Major Ticks" icon="mdi:format-line-weight" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.major.enabled', { label: 'Show', value: this._ringScaleShown('style.ring.scale.tick_marks.major') })}
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.major.interval', { label: 'Interval', helper: 'Value units (default 10)' })}
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.major.height', { label: 'Length (px)' })}
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.major.width', { label: 'Width (px)' })}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity || ''}
                        basePath="style.ring.scale.tick_marks.major.color"
                        header="Major Tick Colour"
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                <lcards-form-section header="Minor Ticks" icon="mdi:format-line-style" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.minor.enabled', { label: 'Show', value: this._ringScaleShown('style.ring.scale.tick_marks.minor') })}
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.minor.interval', { label: 'Interval', helper: 'Value units (default 2)' })}
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.minor.height', { label: 'Length (px)' })}
                        ${FormField.renderField(this, 'style.ring.scale.tick_marks.minor.width', { label: 'Width (px)' })}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity || ''}
                        basePath="style.ring.scale.tick_marks.minor.color"
                        header="Minor Tick Colour"
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                <lcards-form-section header="Labels" icon="mdi:numeric" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'style.ring.scale.labels.enabled', { label: 'Show', value: this._ringScaleShown('style.ring.scale.labels') })}
                        ${FormField.renderField(this, 'style.ring.scale.labels.show_unit', { label: 'Show Unit' })}
                        ${FormField.renderField(this, 'style.ring.scale.labels.unit', { label: 'Unit Override' })}
                        ${FormField.renderField(this, 'style.ring.scale.labels.font_size', { label: 'Font Size (px)' })}
                        ${FormField.renderField(this, 'style.ring.scale.labels.padding', { label: 'Gap (px)' })}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity || ''}
                        basePath="style.ring.scale.labels.color"
                        header="Label Colour"
                        .suggestedStates=${['default', 'active', 'inactive', 'unavailable']}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                ${FormField.renderField(this, 'style.ring.padding', {
                    label: 'Outside Padding (px)',
                    helper: 'Room outside the ring for the scale and marker labels; empty = sized automatically'
                })}
            </lcards-form-section>
        `;
    }

    /**
     * Shaped Configuration — shape type, fill colour, track background, and label band sizes.
     * Used when the shaped component is active (e.g. shaped-vertical / shaped-horizontal preset).
     * @returns {TemplateResult}
     * @private
     */
    _renderShapedConfiguration() {
        const orientation = this.config?.style?.track?.orientation || 'vertical';
        const isVertical  = orientation === 'vertical';

        return html`
            <!-- Shape Type -->
            <lcards-form-section
                header="Shape"
                description="Geometry used to clip the slider fill"
                icon="mdi:shape"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${FormField.renderField(this, 'style.shaped.type', {
                    label: 'Shape Type',
                    helper: 'lozenge (pill), rect, rounded, diamond, hexagon, polygon, path'
                })}

                ${FormField.renderField(this, 'style.shaped.radius', {
                    label: 'Corner Radius (px)',
                    helper: 'Override auto radius: lozenge defaults to min(w,h)/2, rounded defaults to 8'
                })}

                ${FormField.renderField(this, 'style.shaped.polygon.points', {
                    label: 'Polygon points',
                    helper: 'A list of [x, y] pairs from 0 to 1, across and down the shape'
                })}

                ${FormField.renderField(this, 'style.shaped.path.d', {
                    label: 'SVG path',
                    helper: 'The path\'s d attribute, absolute coordinates'
                })}

                ${FormField.renderField(this, 'style.shaped.path.translate', {
                    label: 'Relative to the shape',
                    helper: 'Move the path to the shape body\'s origin'
                })}
            </lcards-form-section>

            <!-- Fill & Background Colors -->
            <lcards-form-section
                header="Colours"
                description="Fill and background colours for the shape interior"
                icon="mdi:water"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.shaped.fill.color"
                    header="Fill Colour"
                    description="State-based colour of the value fill (the filled portion)"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.shaped.track.background"
                    header="Background Colour"
                    description="State-based colour of the empty (unfilled) interior of the shape"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Label Band Sizes -->
            <lcards-form-section
                header="Label Bands"
                description="Pixels reserved outside the shape body for text fields"
                icon="mdi:format-text-rotation-none"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${isVertical ? html`
                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'style.shaped.text_bands.top.size', {
                            label: 'Top Band (px)',
                            helper: 'Space above shape: typically for value label'
                        })}
                        ${FormField.renderField(this, 'style.shaped.text_bands.bottom.size', {
                            label: 'Bottom Band (px)',
                            helper: 'Space below shape: typically for name label'
                        })}
                    </lcards-grid-layout>
                ` : html`
                    <lcards-grid-layout columns="2">
                        ${FormField.renderField(this, 'style.shaped.text_bands.left.size', {
                            label: 'Left Band (px)',
                            helper: 'Space to the left of the shape'
                        })}
                        ${FormField.renderField(this, 'style.shaped.text_bands.right.size', {
                            label: 'Right Band (px)',
                            helper: 'Space to the right of the shape'
                        })}
                    </lcards-grid-layout>
                `}

                <lcards-message type="info"
                    message="Text fields go in these bands by default. To put one inside the shape, set its zone to Track (inner) on the Text Fields tab.">
                </lcards-message>
            </lcards-form-section>
        `;
    }

    /**
     * Text Tab - Standard multi-text editor with dynamic text area dropdown.
     *
     * For the default component: each enabled border (left/right/top/bottom) and
     * the inner track are offered as named zones in the per-field dropdown.
     *
     * For the shaped component: the non-zero text bands (top/bottom for vertical,
     * left/right for horizontal) are offered instead of border zones, plus
     * 'track' for placing text inside the shape body.
     *
     * @returns {TemplateResult}
     * @private
     */
    _renderTextTab() {
        // CRITICAL: Use this.config?.text to ensure Lit reactivity when config changes
        const textConfig = this.config?.text || {};

        // Build the available zones from the current border configuration.
        // Only include borders that are actually enabled and have a non-zero size.
        // 'track' (the inner slider body) is always present.
        const borderCfg = this.config?.style?.border || {};
        const getBorderSize = (b) => b?.size ?? b?.width ?? 0;
        const availableZones = {};

        const componentName = this.config?.component || 'default';

        if (componentName === 'ring') {
            // Ring component: the centre zones inside the ring.
            availableZones.label = 'Label (above the value)';
            availableZones.value = 'Value (middle)';
            availableZones.sublabel = 'Sublabel (below the value)';
            availableZones.center = 'Centre (whole inner area)';
        } else if (componentName === 'shaped') {
            // Shaped component: expose text band zones instead of border zones.
            // A band is only a valid target when its size is non-zero.
            const bands     = this.config?.style?.shaped?.text_bands || {};
            const orientation = this.config?.style?.track?.orientation ?? 'vertical';
            if (orientation === 'horizontal') {
                if ((bands.left?.size  ?? 60) > 0) availableZones.left  = 'Left Band';
                if ((bands.right?.size ?? 60) > 0) availableZones.right = 'Right Band';
            } else {
                if ((bands.top?.size    ?? 36) > 0) availableZones.top    = 'Top Band';
                if ((bands.bottom?.size ?? 36) > 0) availableZones.bottom = 'Bottom Band';
            }
        } else {
            if (borderCfg.left?.enabled   && getBorderSize(borderCfg.left)   > 0) availableZones.left   = 'Left Border';
            if (borderCfg.right?.enabled  && getBorderSize(borderCfg.right)  > 0) availableZones.right  = 'Right Border';
            if (borderCfg.top?.enabled    && getBorderSize(borderCfg.top)    > 0) availableZones.top    = 'Top Border';
            if (borderCfg.bottom?.enabled && getBorderSize(borderCfg.bottom) > 0) availableZones.bottom = 'Bottom Border';
        }

        availableZones.track = 'Track (inner)';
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
                @text-changed=${(e) => {
                    // CRITICAL: Replace entire text object, don't merge (deepMerge won't delete fields)
                    this.config = { ...this.config, text: e.detail.value };
                    this._updateConfig(this.config, 'visual');
                }}>
            </lcards-multi-text-editor-v2>
        `;
    }

    /**
     * Render the Corner Radius section for the Borders tab.
     *
     * Writes to style.border.radius — either a uniform number/string or a
     * per-corner object {top_left, top_right, bottom_right, bottom_left}.
     *
     * Each field accepts a plain number, a px/rem string, or a CSS variable
     * such as var(--ha-card-border-radius).
     *
     * @returns {TemplateResult}
     * @private
     */
    _renderBorderRadiusSection() {
        const currentRadius = this.config?.style?.border?.radius;
        const isPerCorner = typeof currentRadius === 'object' && currentRadius !== null;

        /** Convert any config value to a display string for ha-input */
        const toStr = (v) => (v === undefined || v === null) ? '' : String(v);

        /**
         * Parse a text-field string to Number when it looks like a bare number,
         * otherwise keep as string (CSS var / px / rem).  Returns undefined for
         * empty strings so the key is removed from config.
         */
        const parseVal = (str) => {
            if (!str || !str.trim()) return undefined;
            const s = str.trim();
            const n = parseFloat(s);
            return (!isNaN(n) && String(n) === s) ? n : s;
        };

        const handleUniform = (e) => {
            const parsed = parseVal(e.target.value);
            this._setConfigValue('style.border.radius', parsed);
        };

        const handleCorner = (corner, e) => {
            const parsed = parseVal(e.target.value);
            const existing = this.config?.style?.border?.radius;
            const obj = (typeof existing === 'object' && existing !== null)
                ? { ...existing }
                : { top_left: 0, top_right: 0, bottom_right: 0, bottom_left: 0 };
            if (parsed === undefined) {
                delete obj[corner];
            } else {
                obj[corner] = parsed;
            }
            this._setConfigValue('style.border.radius', obj);
        };

        const handleModeToggle = (e) => {
            const wantPerCorner = e.detail.value;
            if (wantPerCorner && !isPerCorner) {
                // Convert current uniform value to per-corner object
                const cur = currentRadius;
                const n = (typeof cur === 'number') ? cur
                        : (typeof cur === 'string' ? (parseFloat(cur) || 0) : 0);
                this._setConfigValue('style.border.radius', {
                    top_left: n, top_right: n,
                    bottom_right: n, bottom_left: n
                });
            } else if (!wantPerCorner && isPerCorner) {
                // Convert per-corner to a uniform average (or 0)
                const vals = Object.values(currentRadius)
                    .map(v => typeof v === 'number' ? v : (parseFloat(v) || 0))
                    .filter(v => !isNaN(v));
                const avg = vals.length
                    ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
                    : 0;
                this._setConfigValue('style.border.radius', avg || undefined);
            }
        };

        return html`
            <lcards-form-section
                header="Corner Radius"
                description="Round the card corners: clips all borders and content uniformly"
                icon="mdi:rounded-corner"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message
                    type="info"
                    message="Rounds the whole card: a number (12), a size (12px), a CSS variable, or each corner on its own for LCARS end-caps.">
                </lcards-message>

                ${renderFollowable(this, 'style.border.radius', 'Corner radius', html`
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{ boolean: {} }}
                    .value=${isPerCorner}
                    .label=${'Per-Corner Radius'}
                    @value-changed=${handleModeToggle}>
                </ha-selector>

                ${!isPerCorner ? html`
                    <ha-input
                        label="Radius"
                        .value=${toStr(currentRadius)}
                        hint="Number (12), px (12px), rem (0.75rem), or CSS var: var(--ha-card-border-radius)"
                        helperPersistent
                        @change=${handleUniform}>
                    </ha-input>
                ` : html`
                    <lcards-grid-layout>
                        <ha-input
                            label="Top Left"
                            .value=${toStr(currentRadius?.top_left)}
                            hint="Number, px, rem, or CSS var"
                            @change=${(e) => handleCorner('top_left', e)}>
                        </ha-input>
                        <ha-input
                            label="Top Right"
                            .value=${toStr(currentRadius?.top_right)}
                            hint="Number, px, rem, or CSS var"
                            @change=${(e) => handleCorner('top_right', e)}>
                        </ha-input>
                        <ha-input
                            label="Bottom Left"
                            .value=${toStr(currentRadius?.bottom_left)}
                            hint="Number, px, rem, or CSS var"
                            @change=${(e) => handleCorner('bottom_left', e)}>
                        </ha-input>
                        <ha-input
                            label="Bottom Right"
                            .value=${toStr(currentRadius?.bottom_right)}
                            hint="Number, px, rem, or CSS var"
                            @change=${(e) => handleCorner('bottom_right', e)}>
                        </ha-input>
                    </lcards-grid-layout>
                `}
                `)}
            </lcards-form-section>
        `;
    }

    /**
     * Borders Tab - Border sizing and state-based colors
     * @returns {TemplateResult}
     * @private
     */
    _renderBordersTab() {
        return html`
            <lcards-message
                type="info"
                message="Configure SVG border caps (left, top, right, bottom) with sizes and state-based colors.">
            </lcards-message>

            <!-- Corner Radius -->
            ${this._renderBorderRadiusSection()}

            <!-- Left Border -->
            <lcards-form-section
                header="Left Border"
                description="Left border cap configuration"
                icon="mdi:border-left"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${FormField.renderField(this, 'style.border.left.enabled', {
                        label: 'Enabled',
                        helper: 'Show left border cap'
                    })}

                    ${FormField.renderField(this, 'style.border.left.size', {
                        label: 'Size (px)',
                        helper: 'Border width in pixels'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.border.left.color"
                    header="Left Border Colours"
                    description="State-based colours for left border - supports custom states"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Top Border -->
            <lcards-form-section
                header="Top Border"
                description="Top border cap configuration"
                icon="mdi:border-top"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${FormField.renderField(this, 'style.border.top.enabled', {
                        label: 'Enabled',
                        helper: 'Show top border cap'
                    })}

                    ${FormField.renderField(this, 'style.border.top.size', {
                        label: 'Size (px)',
                        helper: 'Border height in pixels'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.border.top.color"
                    header="Top Border Colours"
                    description="State-based colours for top border - supports custom states"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Right Border -->
            <lcards-form-section
                header="Right Border"
                description="Right border cap configuration"
                icon="mdi:border-right"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${FormField.renderField(this, 'style.border.right.enabled', {
                        label: 'Enabled',
                        helper: 'Show right border cap'
                    })}

                    ${FormField.renderField(this, 'style.border.right.size', {
                        label: 'Size (px)',
                        helper: 'Border width in pixels'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.border.right.color"
                    header="Right Border Colours"
                    description="State-based colours for right border - supports custom states"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Bottom Border -->
            <lcards-form-section
                header="Bottom Border"
                description="Bottom border cap configuration"
                icon="mdi:border-bottom"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${FormField.renderField(this, 'style.border.bottom.enabled', {
                        label: 'Enabled',
                        helper: 'Show bottom border cap'
                    })}

                    ${FormField.renderField(this, 'style.border.bottom.size', {
                        label: 'Size (px)',
                        helper: 'Border height in pixels'
                    })}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity || ''}
                    basePath="style.border.bottom.color"
                    header="Bottom Border Colours"
                    description="State-based colours for bottom border - supports custom states"
                    .suggestedStates=${['default', 'active', 'inactive', 'unavailable', 'zero', 'non_zero', 'hover', 'pressed']}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>
        `;
    }

    /**
     * Actions Tab - Standard multi-action editor
     * @returns {TemplateResult}
     * @private
     */
    _renderActionsTab() {
        return html`
            <lcards-multi-action-editor
                .cardConsole=${this.config?.console}
                .hass=${this.hass}
                .actions=${{
                    tap_action: this.config.tap_action,
                    hold_action: this.config.hold_action,
                    double_tap_action: this.config.double_tap_action
                }}
                @value-changed=${this._handleActionsChange}>
            </lcards-multi-action-editor>
        `;
    }

    // ============================================================================
    // HELPER METHODS
    // ============================================================================

    /**
     * Handle actions change from multi-action editor
     * @param {CustomEvent} e - Actions change event
     * @private
     */
    _handleActionsChange(e) {
        const actions = e.detail.value;
        const updatedConfig = {
            ...this.config,
            tap_action: actions.tap_action,
            hold_action: actions.hold_action,
            double_tap_action: actions.double_tap_action
        };
        this._updateConfig(updatedConfig);
    }

    /**
     * Render Component Options tab with dynamic fields from configurableOptions
     * @returns {TemplateResult}
     * @private
     */
    _renderComponentOptionsTab() {
        const componentName = this.config?.component;
        const metadata = this._getComponentMetadata(componentName);

        if (!metadata?.configurableOptions || metadata.configurableOptions.length === 0) {
            return html`
                <lcards-message
                    type="info"
                    message="No component-specific options available.">
                </lcards-message>
            `;
        }

        return html`
            <lcards-form-section
                header="${metadata.displayName || componentName} Options"
                description="Component-specific configuration options"
                icon="mdi:tune-variant"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message style="margin-bottom: 16px;"
                    type="info"
                    markup
                    .message=${`These options are specific to the <strong>${escapeHtml(metadata.displayName || componentName)}</strong> component. Changes will only affect cards using this component.`}></lcards-message>


                ${metadata.configurableOptions.map(option => this._renderComponentOption(option))}
            </lcards-form-section>
        `;
    }

    /**
     * Render a single component option using schema-based FormField
     * @param {Object} option - Component option metadata with schema format
     * @returns {TemplateResult}
     * @private
     */
    _renderComponentOption(option) {
        const { key, type, description, default: defaultValue } = option;

        // Special handling for color type - use lcards-color-picker
        if (type === 'color' || option['x-ui-hints']?.format === 'color-lcards') {
            // Get current value from config (support nested paths)
            const pathParts = key.split('.');
            let currentValue = this.config;
            for (const part of pathParts) {
                currentValue = currentValue?.[part];
            }
            if (currentValue === undefined) currentValue = defaultValue;

            const label = option['x-ui-hints']?.label || this._formatOptionLabel(key);
            const helper = option['x-ui-hints']?.helper ||
                          (defaultValue !== undefined ? `${description} (default: ${defaultValue})` : description);

            return html`
                <div style="margin-bottom: 8px;">
                    <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); color: var(--secondary-text-color); margin-bottom: 4px; padding: 0 8px;">
                        ${label}
                    </div>
                    <lcards-color-picker
                        .hass=${this.hass}
                        .value=${String(currentValue || '')}
                        .showPreview=${true}
                        ?allowMatchLight=${this._isLightEntity}
                        .entityId=${this.config?.entity || ''}
                        @value-changed=${(e) => this._handleComponentOptionChanged(key, e.detail.value)}>
                    </lcards-color-picker>
                    ${helper ? html`
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-top: 4px; padding: 0 8px;">
                            ${helper}
                        </div>
                    ` : ''}
                </div>
            `;
        }

        // For all other types, use FormField with option as schema
        // This leverages the existing schema infrastructure
        return html`
            <div style="margin-bottom: 8px;">
                ${this._renderComponentOptionField(key, option)}
            </div>
        `;
    }

    /**
     * Render component option field using FormField
     * Creates temporary schema entry to leverage FormField infrastructure
     * @param {string} key - Option key path
     * @param {Object} option - Option schema definition
     * @returns {TemplateResult}
     * @private
     */
    _renderComponentOptionField(key, option) {
        // Temporarily inject option schema so _getSchemaForPath can find it
        const originalMethod = this._getSchemaForPath;
        this._getSchemaForPath = (path) => {
            if (path === key) {
                // the option as the component describes it, plus what the card schema
                // says the setting can follow (map_range, when), so it gets the link control
                const real = originalMethod?.call(this, path);
                if (!takesMapRange(real) && !takesWhen(real)) return option;
                return {
                    ...option,
                    type: real.type,
                    ...(real.pattern ? { pattern: real.pattern } : {}),
                    properties: real.properties,
                    additionalProperties: real.additionalProperties,
                    'x-ui-hints': { ...option['x-ui-hints'], dynamic: true, ...(real['x-ui-hints']?.template ? { template: true } : {}) },
                };
            }
            return originalMethod?.call(this, path);
        };

        // Render using FormField
        const result = FormField.renderField(this, key);

        // Restore original method
        this._getSchemaForPath = originalMethod;

        return result;
    }

    /**
     * Handle component option value changes
     * @param {string} key - Option key (may be nested path like 'style.border.radius')
     * @param {any} value - New value
     * @private
     */
    _handleComponentOptionChanged(key, value) {
        const pathParts = key.split('.');
        const newConfig = { ...this.config };

        // Navigate to the parent object
        let target = newConfig;
        for (let i = 0; i < pathParts.length - 1; i++) {
            const part = pathParts[i];
            if (part === '__proto__' || part === 'constructor' || part === 'prototype') return; // never config (prototype pollution)
            if (!target[part]) target[part] = {};
            target = target[part];
        }

        // Set the final value
        const last = pathParts[pathParts.length - 1];
        if (last === '__proto__' || last === 'constructor' || last === 'prototype') return;
        target[last] = value;

        this._updateConfig(newConfig);
    }

    /**
     * Format option key into human-readable label
     * @param {string} key - Option key (e.g., 'show_animation' or 'style.border.radius')
     * @returns {string} Formatted label
     * @private
     */
    _formatOptionLabel(key) {
        // Get the last part of dotted path
        const parts = key.split('.');
        const lastPart = parts[parts.length - 1];

        // Convert snake_case to Title Case
        return lastPart
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    /**
     * Render component information panel with features as chips
     * @param {string} componentName - Component name
     * @returns {TemplateResult}
     * @private
     */
    _renderComponentInfo(componentName) {
        const metadata = this._getComponentMetadata(componentName);

        if (!metadata) {
            return html``;
        }

        const features = metadata.features || [];
        const configurableOptions = metadata.configurableOptions || [];
        const orientation = metadata.orientation || 'auto';

        return html`
            <div style="margin-top: 12px; padding: 12px; background: var(--primary-background-color); border-radius: var(--ha-card-border-radius, 12px);">
                <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px; color: var(--primary-text-color); font-size: var(--ha-font-size-l);">
                    ${metadata.displayName || componentName}
                </div>
                ${metadata.description ? html`
                    <div style="margin-bottom: 12px; font-size: var(--ha-font-size-m); color: var(--secondary-text-color);">
                        ${metadata.description}
                    </div>
                ` : ''}

                <!-- Orientation Info -->
                <div style="margin-bottom: 8px;">
                    <div style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color); margin-bottom: 6px;">
                        Orientation:
                    </div>
                    <ha-chip-set>
                        <ha-assist-chip
                            .label=${orientation === 'auto' ? 'Flexible' : orientation}
                            .filled=${true}
                            style="
                                --ha-assist-chip-filled-container-color: var(--primary-color);
                                --ha-assist-chip-label-text-color: white;
                            ">
                            <ha-icon icon="mdi:phone-rotate-landscape" slot="icon"></ha-icon>
                        </ha-assist-chip>
                    </ha-chip-set>
                </div>

                <!-- Features as chips -->
                ${features.length > 0 ? html`
                    <div style="margin-bottom: 8px;">
                        <div style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color); margin-bottom: 6px;">
                            Features:
                        </div>
                        <ha-chip-set>
                            ${features.map(feature => html`
                                <ha-assist-chip
                                    .label=${feature}
                                    .filled=${true}
                                    style="
                                        --ha-assist-chip-filled-container-color: var(--success-color, #4caf50);
                                        --ha-assist-chip-label-text-color: white;
                                    ">
                                    <ha-icon icon="mdi:check" slot="icon"></ha-icon>
                                </ha-assist-chip>
                            `)}
                        </ha-chip-set>
                    </div>
                ` : ''}

                <!-- Configurable Options Info -->
                ${configurableOptions.length > 0 ? html`
                    <div style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color);">
                        <ha-icon icon="mdi:tune" style="--mdc-icon-size: 16px; vertical-align: middle; margin-right: 4px;"></ha-icon>
                        <strong>${configurableOptions.length}</strong> configurable option${configurableOptions.length !== 1 ? 's' : ''} available
                        <span style="color: var(--primary-color); font-weight: var(--ha-font-weight-medium);"> → See "Component Options" tab</span>
                    </div>
                ` : ''}
            </div>
        `;
    }
}

// Register custom element
if (!customElements.get('lcards-slider-editor')) customElements.define('lcards-slider-editor', LCARdSSliderEditor);

lcardsLog.debug('[LCARdSSliderEditor] Standalone editor module loaded');
