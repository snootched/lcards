/**
 * @fileoverview LCARdS Chart Configuration Studio
 *
 * Full-screen immersive editor for configuring chart cards.
 * Phase 1: Foundation with 10-tab structure and live preview.
 *
 * Tab Structure:
 * 1. Data Sources - Entity picker, multi-series, DataSource config
 * 2. Chart Type - Visual type selector (16 types) + dimensions
 * 3. Colors - Series, stroke, fill, background, markers, legend
 * 4. Stroke & Fill - Line styling, fill types, gradients
 * 5. Markers & Grid - Data points, grid configuration
 * 6. Axes - X/Y axis styling, labels, borders, ticks
 * 7. Legend & Labels - Legend position, data labels
 * 8. Theme - Mode, palette, monochrome settings
 * 9. Animation - Preset selector, animation configuration
 * 10. Advanced - Formatters, typography, display options, raw echarts_options
 *
 * @element lcards-chart-studio-dialog
 * @fires config-changed - When configuration is saved (detail: { config })
 * @fires closed - When dialog is closed
 *
 * @property {Object} hass - Home Assistant instance
 * @property {Object} config - Initial card configuration
 */

import { LitElement, html, css, svg, nothing } from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { appliesAlong } from '../utils/applies-when.js';
import { haFormatState, haFormatEntityName } from '../../utils/ha-entity-display.js';
import { editorStyles } from '../base/editor-styles.js';
import { messageStyles } from '../base/surface-styles.js';
import { studioDialogStyles } from './studio-dialog-styles.js';
import { LCARdSFormFieldHelper as FormField } from '../components/shared/lcards-form-field.js';
import { renderFollowable } from '../components/shared/follow-entity-field.js';
import '../components/shared/lcards-form-section.js';
import '../components/shared/lcards-message.js';
import '../components/datasources/lcards-datasource-editor-tab.js';
import { seriesPreset } from '../components/lcards-chart-series-list-editor.js';
import '../../cards/lcards-chart.js';  // Import card directly for manual instantiation
import { getChartSchema } from '../../cards/schemas/chart-schema.js';
import { optionApplies, optionDefault, LATEST_VALUE_TYPES } from '../../charts/chart-type-options.js';
import { sankeyFlows } from '../../charts/echarts/families/sankey.js';
import { showPromptDialog } from '../../views/layout-edit-dialogs.js';
import { showChoiceDialog } from '../../utils/lcards-confirm-dialog.js';
import { renderFilterChips } from '../components/shared/filter-chips.js';

/** Charts whose series can each be a line, area, column, bar or scatter. */
const MIXED_TYPES = new Set(['line', 'area', 'bar', 'column', 'scatter']);
/** Options for lines (shown when a series draws a line or an area). */
const LINE_OPTIONS = new Set(['style.stroke.curve', 'style.stroke.dash_array', 'style.data_labels.end', 'style.markers.tracer.length', 'style.markers.tracer.duration', 'style.markers.tracer.repeat', 'style.markers.tracer.tail']);
/** Options for points (shown when a series draws a line, an area or dots). */
const MARKER_OPTIONS = new Set(['style.markers.size', 'style.markers.shape', 'style.markers.stroke.width', 'style.colors.marker.fill', 'style.colors.marker.stroke', 'style.markers.live']);
/** Options for bars (shown when a series draws columns or bars). */
const BAR_OPTIONS = new Set(['style.bar.segments.size', 'style.bar.segments.gap']);

/** The sankey guide's picture: supplies feed the house, which holds rooms that hold devices. */
const SANKEY_DIAGRAM = svg`
    <svg viewBox="0 0 360 120" width="100%" role="img" aria-label="Grid and Solar feed House; House holds Kitchen and Living room; Living room holds Lamp and TV" style="max-width: 420px; display: block; margin: 0 auto var(--ha-space-2);">
        <g fill="none" stroke="var(--secondary-text-color)" stroke-opacity="0.5" stroke-width="10">
            <path d="M 52 26 C 90 26, 90 52, 128 52"/>
            <path d="M 52 86 C 90 86, 90 64, 128 64"/>
            <path d="M 152 50 C 190 50, 190 28, 228 28"/>
            <path d="M 152 66 C 190 66, 190 86, 228 86"/>
            <path d="M 252 80 C 280 80, 280 70, 308 70"/>
            <path d="M 252 94 C 280 94, 280 104, 308 104"/>
        </g>
        <g fill="var(--primary-color)">
            <rect x="36" y="14" width="16" height="24" rx="3"/><rect x="36" y="74" width="16" height="24" rx="3"/>
            <rect x="128" y="40" width="24" height="36" rx="3"/>
            <rect x="228" y="18" width="24" height="20" rx="3"/><rect x="228" y="72" width="24" height="30" rx="3"/>
            <rect x="308" y="62" width="16" height="16" rx="3"/><rect x="308" y="96" width="16" height="16" rx="3"/>
        </g>
        <g fill="var(--primary-text-color)" font-size="11" font-family="var(--ha-font-family-body)">
            <text x="0" y="30">Grid</text><text x="0" y="90">Solar</text>
            <text x="112" y="34">House</text>
            <text x="258" y="32">Kitchen</text><text x="236" y="64">Living room</text>
            <text x="328" y="74">Lamp</text><text x="328" y="108">TV</text>
        </g>
        <g fill="var(--secondary-text-color)" font-size="9" font-family="var(--ha-font-family-body)">
            <text x="62" y="12">feed</text><text x="166" y="20">parts</text>
        </g>
    </svg>`;

/** Chart types with X and Y axes. */
const CARTESIAN_TYPES = new Set(['line', 'area', 'bar', 'column', 'scatter', 'rangeArea', 'candlestick', 'boxPlot']);

/** Chart types drawn in 3D (echarts-gl). */
const CHART_3D_TYPES = new Set(['bar3D', 'surface', 'scatter3D']);
import '../components/shared/lcards-color-picker.js';
import '../components/shared/lcards-asset-source-picker.js';
import '../components/shared/lcards-color-list.js';
import { mountDialogNearHomeAssistant } from '../../utils/lcards-shared-helpers.js';
import { renderInfoGuide } from '../components/shared/info-guide.js';
import { migrateChartConfig, isTargetSource } from '../../charts/chart-config-migration.js';
import { normalizeChartSources, readsPlace, UNRECORDED_ATTRIBUTES, unrecordedAttributeProblem } from '../../charts/chart-sources.js';
import { resolveTarget, orderTargetIds, filterTargetIds } from '../../utils/ha-targets.js';
import { bundleUrl } from '../../utils/bundle-url.js';
import { showConfirmDeleteDialog } from '../../views/layout-edit-dialogs.js';
import '../components/yaml/lcards-studio-yaml-tab.js';
import { docsUrl, DOCS } from '../../utils/docs-url.js';
import { CHART_TYPE_VARIANTS, chartVariantOf } from '../../charts/chart-types.js';
import { chartPictureName } from '../../charts/chart-type-samples.js';
import { prefersReducedMotion } from '../../utils/reduced-motion.js';

/** How long a hovered tile shows each variant's picture, in ms. */
const VARIANT_CYCLE_MS = 1400;

/**
 * A chart type's picture in the type tiles (scripts/chart-type-pictures.mjs renders them
 * into src/assets/images/chart-types/, served at /lcards/images/chart-types/).
 * @param {string} type
 * @param {string} [variant] - a variant other than the type's default has its own picture
 */
export function chartTypePicture(type, variant) {
    return bundleUrl(`/lcards/images/chart-types/${chartPictureName(type, variant)}`);
}

export class LCARdSChartStudioDialog extends LitElement {
    static get properties() {
        return {
            hass: { type: Object },
            _initialConfig: { type: Object }, // Store initial config
            _workingConfig: { type: Object, state: true },
            _activeTab: { type: String, state: true },
            _showDataSourceEditor: { type: Boolean, state: true }, // DataSource editor overlay
            _previewError: { type: String, state: true },
            // the type tile being hovered and the variant picture it shows
            _tileHover: { type: Object, state: true }
        };
    }

    constructor() {
        super();
        this.hass = null;
        this._initialConfig = null;
        this._workingConfig = {};
        /** Read by the follow panel: a chart's followed settings step (no Smooth field) */
        this.cardType = 'chart';
        this._activeTab = 'data';

        // Create ref for preview container
        this._previewRef = createRef();
        /** @type {any} The preview card in the mount, kept in sync with hass */
        this._previewCard = null;

        // Debounce timer for preview updates
        this._previewUpdateTimer = null;

        // Preview state
        /** @type {Map<number, string>} a state band's Shade when (states or range), kept while its values are filled in */
        this._bandModes = new Map();
        /** @type {Map<number, {op: string, a: any, b: any}>} */
        this._bandDrafts = new Map();
        /** @type {any} the places service, undefined until asked for */
        this._placesService = undefined;
        this._previewError = null;

        this._showDataSourceEditor = false;

        // Initialize chart schema
        this._chartSchema = getChartSchema();
    }

    /**
     * Getter for config property that returns _workingConfig
     */
    get config() {
        return this._workingConfig;
    }

    /**
     * Setter for config property. The first value is the baseline for the
     * unsaved-changes check; later values only replace the working copy.
     */
    set config(value) {
        if (this._initialConfig === null) {
            this._initialConfig = value;
        }
        this._workingConfig = JSON.parse(JSON.stringify(value || {}));
    }

    /**
     * Host object for the embedded DataSource editor tab. It reads and writes
     * this studio's working config and its events stay inside the studio
     * (firing on the dialog would commit to the card before Save).
     * @returns {Object}
     * @private
     */
    get _dataSourceHost() {
        const studio = this;
        return {
            get hass() { return studio.hass; },
            get config() { return studio._workingConfig; },
            set config(value) { studio._workingConfig = JSON.parse(JSON.stringify(value || {})); },
            get _cardGuid() { return studio._workingConfig?.id ?? 'chart-studio'; },
            requestUpdate: () => {
                studio.requestUpdate();
                studio._schedulePreviewUpdate();
            },
            dispatchEvent: () => {
                studio.requestUpdate();
                studio._schedulePreviewUpdate();
                return true;
            }
        };
    }

    connectedCallback() {
        super.connectedCallback();
        // Deep clone initial config
        this._workingConfig = JSON.parse(JSON.stringify(this._initialConfig || {}));

        // Ensure type is set
        if (!this._workingConfig.type) {
            this._workingConfig.type = 'custom:lcards-chart';
        }

        // Ensure chart_type default
        if (!this._workingConfig.chart_type) {
            this._workingConfig.chart_type = 'line';
        }

        // Migrate old color format (style.colors as array) to new nested format
        this._migrateColorConfig();

        // Legacy series formats (source, series_N data_sources, series_names...)
        this._workingConfig = migrateChartConfig(this._workingConfig).config;

        lcardsLog.debug('[ChartStudio] Opened with config:', this._workingConfig);

        // Schedule initial preview update
        this.updateComplete.then(() => this._updatePreviewCard());
    }

    /**
     * Migrate old color configuration format to new nested format
     * Old: style.colors = ['#FF0000', '#00FF00']
     * New: style.colors.series = ['#FF0000', '#00FF00']
     * @private
     */
    _migrateColorConfig() {
        if (!this._workingConfig.style?.colors) {
            return; // No colors config
        }

        const colors = this._workingConfig.style.colors;

        // Check if colors is an array (old format)
        if (Array.isArray(colors)) {
            lcardsLog.debug('[ChartStudio] Migrating old color format to style.colors.series');
            this._workingConfig.style.colors = {
                series: colors
            };
        }
    }

    /**
     * Get schema for a given path (required for FormField)
     * @param {string} path - Config path
     * @param {boolean} [_onTheWay] - an object above a field (x-ui-hints.when lookups; tests skip them)
     * @returns {Object|null} Schema definition
     * @private
     */
    _getSchemaForPath(path, _onTheWay) {
        return this._getSchemaByPath(path);
    }

    /**
     * Get config value at path (required for FormField)
     * @param {string} path - Config path
     * @returns {*} Config value
     * @private
     */
    _getConfigValue(path) {
        const parts = path.split('.');
        let value = /** @type {any} */ (this._workingConfig);

        for (const part of parts) {
            if (value === undefined || value === null) { value = undefined; break; }
            value = value[part];
        }
        // unset: what this chart type draws without it (the schema has one default for all)
        if (value === undefined) {
            if (path === 'style.markers.size' && this._hasScatter()) return 6;
            return optionDefault(path, this._workingConfig);
        }

        return value;
    }

    /**
     * What the config holds at a path, undefined when unset (no default): what
     * "unlink" puts back for a setting that was linked here.
     * @param {string} path
     * @returns {any}
     */
    _getRawConfigValue(path) {
        return this._getNestedValue(path);
    }

    /**
     * Set config value at path (required for FormField)
     * @param {string} path - Config path
     * @param {*} value - New value
     * @private
     */
    _setConfigValue(path, value) {
        this._updateConfig(path, value);
    }

    /**
     * Take a key out of the config, and the objects it leaves empty (FormField's
     * "Follow an entity" control needs it: unlinking a setting removes it).
     * @param {string} path - Config path
     * @private
     */
    _removeConfigPath(path) {
        this._updateConfig(path, undefined);
        const parts = path.split('.');
        for (let depth = parts.length - 1; depth > 0; depth--) {
            const above = parts.slice(0, depth);
            let node = /** @type {any} */ (this._workingConfig);
            for (const part of above.slice(0, -1)) node = node?.[part];
            const key = above[above.length - 1];
            const value = node?.[key];
            if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length) break;
            delete node[key];
        }
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._stopTileCycle();
        if (this._previewUpdateTimer) {
            clearTimeout(this._previewUpdateTimer);
        }
    }

    /** @param {Map<string, unknown>} changed */
    updated(changed) {
        super.updated(changed);
        if (changed.has('hass') && this._previewCard) this._previewCard.hass = this.hass;
    }

    static get styles() {
        return [
            editorStyles,
            studioDialogStyles,
            messageStyles,
            css`
            :host {
                display: block;
            }

            /* the chart type tiles, in the Astrometrics studio's starter style (the user,
               2026-12-13): outlined, the picture edge to edge on top, text left-aligned */
            .chart-type-grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: var(--ha-space-3);
            }
            .chart-type-card {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-1);
                padding: 0 0 var(--ha-space-2);
                text-align: start;
                cursor: pointer;
                font: inherit;
                color: inherit;
                background: none;
                overflow: hidden;
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: var(--ha-border-radius-lg);
            }
            .chart-type-card:hover,
            .chart-type-card:focus-visible {
                border-color: var(--primary-color);
                outline: none;
            }
            /* picked: stays in the studio, so it keeps a stronger primary outline */
            .chart-type-card.selected {
                border: var(--ha-border-width-md) solid var(--primary-color);
            }
            .chart-type-title,
            .chart-type-summary,
            .chart-type-needs,
            .chart-type-card .variant-dots {
                padding: 0 var(--ha-space-2);
            }
            .chart-type-title {
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
            }
            .chart-type-card.selected .chart-type-title {
                color: var(--primary-color);
            }
            .chart-type-summary,
            .chart-type-needs {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }
            .chart-type-needs.short {
                color: var(--warning-color);
            }

            /* a chart type tile's picture (the icon when it can't load) */
            .chart-type-picture {
                display: block;
                width: 100%;
                aspect-ratio: 16 / 9;
                object-fit: cover;
                background: black;
            }
            .chart-type-card > ha-icon {
                --mdc-icon-size: 32px;
                align-self: center;
                aspect-ratio: 16 / 9;
                color: var(--secondary-text-color);
            }

            /* a type with variants: one picture per variant, the current one shown, dots over them */
            .chart-type-pictures {
                display: flex;
                flex-direction: column;
            }
            .chart-type-stack {
                position: relative;
            }
            .chart-type-pictures .chart-type-picture {
                margin-bottom: 0;
                transition: opacity var(--ha-animation-duration-slow, 0.3s) ease;
            }
            .chart-type-pictures .chart-type-picture + .chart-type-picture {
                position: absolute;
                inset: 0;
            }
            .chart-type-pictures .chart-type-picture:not(.current) {
                opacity: 0;
            }
            /* under the picture, lined up with its left corner */
            .variant-dots {
                display: flex;
                justify-content: flex-start;
                gap: var(--ha-space-1);
                margin-top: var(--ha-space-2);
                color: var(--secondary-text-color);
                pointer-events: none;
            }
            .variant-dots span {
                width: 8px;
                height: 8px;
                border-radius: var(--ha-border-radius-circle);
                border: var(--ha-border-width-sm) solid currentColor;
                box-sizing: border-box;
                opacity: 0.6;
            }
            .variant-dots span.current {
                color: var(--primary-color);
                background: currentColor;
                opacity: 1;
            }

            /* the variant picker: a pill toggle group */
            /* the selected type's info: under its row of tiles, across the grid */
            .type-info {
                grid-column: 1 / -1;
                padding: var(--ha-space-3);
                border: var(--ha-border-width-md) solid var(--primary-color);
                border-radius: var(--ha-border-radius-lg);
                font-size: var(--ha-font-size-m);
                line-height: 1.5;
            }
            .type-info.needs {
                border-color: var(--warning-color);
            }
            .type-info-head {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: var(--ha-space-2);
                margin-bottom: var(--ha-space-1);
            }
            .type-info-head ha-icon {
                --mdc-icon-size: 20px;
                color: var(--primary-color);
            }
            .type-info.needs .type-info-head ha-icon {
                color: var(--warning-color);
            }
            .type-info-label {
                font-weight: var(--ha-font-weight-medium);
                flex: 1;
            }
            .type-info-needs {
                font-weight: var(--ha-font-weight-normal, 400);
                font-size: var(--ha-font-size-s);
                opacity: 0.8;
            }
            .type-info-text {
                color: var(--secondary-text-color);
            }
            .type-info-next {
                margin-top: var(--ha-space-1);
            }
            .type-info .info-guide-links {
                margin-top: var(--ha-space-2);
            }
            .variant-picker {
                display: flex;
            }
            .variant-picker wa-button-group ha-button:first-child::part(base) {
                border-start-start-radius: var(--ha-border-radius-pill);
                border-end-start-radius: var(--ha-border-radius-pill);
                border-start-end-radius: 0;
                border-end-end-radius: 0;
                border-inline-end: none;
            }
            .variant-picker wa-button-group ha-button:last-child::part(base) {
                border-start-start-radius: 0;
                border-end-start-radius: 0;
                border-start-end-radius: var(--ha-border-radius-pill);
                border-end-end-radius: var(--ha-border-radius-pill);
            }

            /* Override studio layout for 40/60 split (more preview space for charts) */
            .studio-layout {
                grid-template-columns: 40% 60%;
                grid-template-rows: minmax(0, 1fr); /* one row at every width (see studio-dialog-styles.js) */
                gap: 24px;
            }

            /* Config panel - scrollable */
            .config-panel {
                display: flex;
                flex-direction: column;
            }

            /* The preview's buttons sit in a strip above the chart, not over it */
            .preview-panel .canvas-toolbar {
                position: static;
                align-self: flex-end;
                margin: var(--ha-space-2);
                box-shadow: none;
            }

            /* Chart preview container - dark background for charts */
            .preview-container {
                flex: 1;
                min-height: 400px;
                padding: 16px;
                overflow: auto;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background-color 0.3s ease;
                background: var(--primary-background-color);
                position: relative;
            }

            .preview-mount,
            .preview-mount > * {
                width: 100%;
                height: 100%;
            }

            /* Empty / error states sit over the preview mount */
            .preview-state {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                gap: var(--ha-space-2);
                padding: var(--ha-space-6);
                color: var(--secondary-text-color);
            }
            .preview-state ha-icon {
                --mdc-icon-size: 48px;
                opacity: 0.5;
            }
            .preview-state-title {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
            }
            .preview-error ha-icon {
                color: var(--error-color);
                opacity: 1;
            }

            .time-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
                gap: var(--ha-space-2);
            }
            .field-label {
                display: block;
                font-size: var(--ha-font-size-m);
                margin: var(--ha-space-1) 0;
                color: var(--secondary-text-color);
            }
            .sankey-board {
                display: grid;
                gap: var(--ha-space-2);
                margin-bottom: var(--ha-space-3);
            }
            .board-top, .board-box {
                border: var(--ha-border-width-sm) dashed var(--divider-color);
                border-radius: var(--ha-border-radius-md);
                padding: var(--ha-space-2);
                display: grid;
                gap: var(--ha-space-2);
            }
            .board-box {
                border-style: solid;
                background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
            }
            .board-parts {
                display: grid;
                gap: var(--ha-space-2);
                padding-left: var(--ha-space-3);
            }
            .board-fed {
                display: flex;
                flex-wrap: wrap;
                gap: var(--ha-space-1);
                align-items: center;
                padding: var(--ha-space-1);
                border-radius: var(--ha-border-radius-sm);
            }
            .board-parts > .board-chip {
                justify-self: start;
            }
            .board-slot {
                padding: var(--ha-space-2);
                border: var(--ha-border-width-sm) dashed var(--divider-color);
                border-radius: var(--ha-border-radius-sm);
            }
            .sankey-board:not(.dragging) .board-slot {
                display: none;
            }
            .sankey-board:not(.dragging) .board-empty-row {
                display: none;
            }
            .board-label, .board-empty {
                color: var(--secondary-text-color);
                font-size: var(--ha-font-size-s);
                margin-right: var(--ha-space-1);
            }
            .board-chip {
                display: inline-flex;
                align-items: center;
                gap: var(--ha-space-1);
                padding: var(--ha-space-1) var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                background: var(--primary-color);
                color: var(--text-primary-color);
                cursor: grab;
                font-size: var(--ha-font-size-m);
                width: fit-content;
            }
            .board-group {
                display: grid;
                gap: var(--ha-space-1);
            }
            /* before Home Assistant defines ha-dropdown (and in the test harness) its items
               would show as plain text around the chip: only the chip until then */
            ha-dropdown.chip-menu:not(:defined) > :not([slot="trigger"]) {
                display: none;
            }
            .chip-menu .menu-head {
                padding: var(--ha-space-1) var(--ha-space-3);
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }
            .chip-menu .menu-sep {
                border-top: var(--ha-border-width-sm) solid var(--divider-color);
                margin: var(--ha-space-1) 0;
            }
            /* the summary's "Arrange on the board" points here */
            .board-chip.located {
                outline: var(--ha-border-width-lg) solid var(--primary-color);
                outline-offset: 2px;
            }
            /* tinted, not the box's own grey (HA-LCARS makes secondary-background the card
               colour); entity nodes stay solid, so the two kinds still differ */
            .board-chip.named {
                background: color-mix(in srgb, var(--primary-color) 35%, var(--primary-background-color));
                color: var(--primary-text-color);
                border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--primary-color) 75%, transparent);
            }
            .board-chip ha-icon {
                --mdc-icon-size: 16px;
            }
            .board-value {
                opacity: 0.8;
                margin-left: var(--ha-space-1);
            }
            /* while a box is dragged every place it can land shows, not only the one under
               the pointer after a pause (the user, 2026-12-18) */
            .sankey-board.dragging .board-box,
            .sankey-board.dragging .board-fed,
            .sankey-board.dragging .board-slot {
                outline: var(--ha-border-width-sm) dashed color-mix(in srgb, var(--primary-color) 70%, transparent);
                outline-offset: 1px;
            }
            .drop-here,
            .sankey-board.dragging .drop-here {
                outline: var(--ha-border-width-md) solid var(--primary-color);
                outline-offset: 1px;
            }
            .list-item {
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: var(--ha-border-radius-md);
                padding: var(--ha-space-2);
                background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
            }
            .band-range {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: var(--ha-space-2);
            }
            .flow-list {
                display: grid;
                gap: var(--ha-space-1);
                font-size: var(--ha-font-size-m);
            }
            .flow-line {
                display: flex;
                justify-content: space-between;
                gap: var(--ha-space-4);
            }
            .flow-line.muted {
                color: var(--secondary-text-color);
            }
            .flow-value {
                color: var(--secondary-text-color);
                white-space: nowrap;
            }
            .axis-row {
                display: grid;
                grid-template-columns: 1.4fr 1fr 1fr 1fr;
                gap: var(--ha-space-2);
                align-items: center;
                margin-bottom: var(--ha-space-2);
            }
            .axis-toggles,
            .axis-colour {
                grid-column: 1 / -1;
                display: flex;
                align-items: center;
                gap: var(--ha-space-4);
            }
            .data-actions {
                display: flex;
                justify-content: flex-end;
                margin: var(--ha-space-2) 0 var(--ha-space-4);
            }

            ha-entity-picker {
                width: 100%;
            }

            ha-input {
                width: 100%;
            }

            /* Data sources dialog: sized to its content, not the studio's 90vh */
            ha-dialog.datasources-dialog {
                --ha-dialog-width-md: min(900px, 95vw);
                --ha-dialog-min-height: auto;
                --ha-dialog-max-height: 85vh;
            }
            `
        ];
    }

    /**
     * Update config value at path
     * @param {string} path - Dot-notation path (e.g., 'colors.series')
     * @param {*} value - New value
     * @private
     */
    _updateConfig(path, value) {
        // renaming the sankey's total carries what feeds it (feeds: Total) and what is part
        // of it along, so supplies stay on Top level's Fed by (the user, 2026-12-05)
        if (path === 'style.sankey.total_name') this._renameSankeyBox(
            String(this._workingConfig.style?.sankey?.total_name ?? '').trim() || 'Total',
            String(value ?? '').trim() || 'Total');
        const parts = path.split('.');
        const lastKey = parts.pop();

        // New top-level object so child editors bound to the config re-render
        this._workingConfig = { ...this._workingConfig };
        let target = this._workingConfig;

        // Navigate to parent object, creating if needed
        for (const part of parts) {
            if (!target[part] || typeof target[part] !== 'object') {
                target[part] = {};
            }
            target = target[part];
        }

        // Set value; empty values remove the key so YAML stays clean
        if (value === undefined || value === null || value === '') {
            delete target[lastKey];
        } else {
            target[lastKey] = value;
        }

        lcardsLog.debug(`[ChartStudio] Updated ${path} =`, value);

        // Re-render Lit template immediately so UI (e.g. chart type tiles, form values) reflects
        // the new config. Preview update is debounced separately below.
        this.requestUpdate();

        // Trigger debounced preview card rebuild
        this._schedulePreviewUpdate();
    }

    /**
     * Point every feeds and part_of that names one sankey box at another name (sources and
     * style.sankey.boxes).
     * @param {string} from
     * @param {string} to
     * @private
     */
    _renameSankeyBox(from, to) {
        if (!from || from === to) return;
        const swap = (/** @type {any} */ item) => {
            if (!item || typeof item !== 'object') return item;
            const next = { ...item };
            if (typeof next.feeds === 'string' && next.feeds.trim() === from) next.feeds = to;
            if (typeof next.part_of === 'string' && next.part_of.trim() === from) next.part_of = to;
            return next;
        };
        const sources = this._workingConfig.sources;
        const boxes = this._workingConfig.style?.sankey?.boxes;
        this._workingConfig = {
            ...this._workingConfig,
            ...(Array.isArray(sources) && { sources: sources.map(swap) }),
            ...(Array.isArray(boxes) && { style: { ...this._workingConfig.style, sankey: { ...this._workingConfig.style.sankey, boxes: boxes.map(swap) } } })
        };
    }

    /**
     * Schedule preview update with debounce
     * @private
     */
    _schedulePreviewUpdate() {
        if (this._previewUpdateTimer) {
            clearTimeout(this._previewUpdateTimer);
        }

        this._previewUpdateTimer = setTimeout(() => {
            this._previewUpdateTimer = null;
            this._updatePreviewCard();
        }, 300);
    }

    /**
     * Rebuild the preview card in its mount element. The empty and error
     * states are rendered by Lit next to the mount, never inside it.
     * @private
     */
    _updatePreviewCard() {
        const mount = this._previewRef.value;
        if (!mount) return;

        mount.replaceChildren();
        this._previewCard = null;
        // too few series for this chart type: the card with none, so it shows its type's own
        // placeholder (its picture and "Add a series to show data") from the moment the type
        // is picked; the series list says how many more (the user, 2026-12-18)
        const config = this._getPreviewConfig();
        const previewConfig = config && this._seriesShort() > 0 ? { ...config, sources: [] } : config;
        this._previewError = null;
        if (!previewConfig) return;

        try {
            const card = /** @type {any} */ (document.createElement('lcards-chart'));
            // Config and hass before connecting, so the first update has both.
            card.setConfig(previewConfig);
            card.hass = this.hass;
            mount.appendChild(card);
            this._previewCard = card;
        } catch (error) {
            lcardsLog.error('[ChartStudio] Failed to update preview:', error);
            this._previewError = error.message || 'Failed to render chart';
        }
    }

    /**
     * Get preview config with sensible defaults
     * @private
     * @returns {Object|null} Preview config or null
     */
    _getPreviewConfig() {
        if (!this._workingConfig) return null;

        try {
            // Deep clone to avoid modifying working config
            const previewConfig = JSON.parse(JSON.stringify(this._workingConfig));

            // Ensure type is set
            if (!previewConfig.type) {
                previewConfig.type = 'custom:lcards-chart';
            }

            // Ensure chart_type default
            if (!previewConfig.chart_type) {
                previewConfig.chart_type = 'line';
            }

            // No height of its own: the card fills the preview (a set height shows as it will on the dashboard)

            // Every edit redraws the preview: without a preset of its own it draws at once (no entrance
            // animation replaying each time); the Effects tab shows the animation
            if (this._activeTab !== 'effects' && !previewConfig.style?.animation?.preset) {
                previewConfig.style = { ...(previewConfig.style ?? {}), animation: { ...(previewConfig.style?.animation ?? {}), preset: 'none' } };
            }

            // No plottable series yet (none, or one still without an entity): the card with no
            // sources, which shows its type's placeholder (the user, 2026-12-18)
            if (!this._hasValidDataConfig(previewConfig)) return { ...previewConfig, sources: [] };

            return previewConfig;
        } catch (error) {
            lcardsLog.error('[ChartStudio] Error preparing preview config:', error);
            return null;
        }
    }

    /**
     * Whether the config has at least one plottable series. Uses the same
     * normaliser as the card, so legacy and current formats agree.
     * @param {Object} config
     * @returns {boolean}
     * @private
     */
    _hasValidDataConfig(config) {
        // a source from a Home Assistant target counts even while it has no entities
        return normalizeChartSources(config).length > 0
            || (Array.isArray(config?.sources) && config.sources.some(isTargetSource));
    }

    /**
     * Handle tab switch
     * @private
     */
    _handleMainTabChange(e) {
        const value = e.target.activeTab?.getAttribute('value');
        if (value !== null && value !== undefined) {
            this._activeTab = value;
            lcardsLog.debug('[ChartStudio] Switched to tab:', value);
            this.requestUpdate();
        }
    }

    /**
     * Handle Save button
     * @private
     */
    _handleSave() {
        lcardsLog.debug('[ChartStudio] Saving config:', this._workingConfig);

        // Clean up empty data_sources object if no local sources defined
        if (this._workingConfig.data_sources && Object.keys(this._workingConfig.data_sources).length === 0) {
            delete this._workingConfig.data_sources;
            lcardsLog.debug('[ChartStudio] Removed empty data_sources object');
        }

        // Clean up transient datasources before saving

        // Dispatch config-changed event
        this.dispatchEvent(new CustomEvent('config-changed', {
            detail: { config: this._workingConfig },
            bubbles: true,
            composed: true
        }));

        // Close dialog
        this._handleClose();
    }

    /**
     * Handle Cancel button
     * @private
     */
    _handleCancel() {
        if (this._configHasChanges()) {
            // Show confirmation - only close if user confirms
            this._confirmAction('Discard unsaved changes?').then(confirmed => {
                if (confirmed) {
                    lcardsLog.debug('[ChartStudio] Cancelled - changes discarded');
                    this._handleClose();
                }
                // If not confirmed, do nothing - stay in studio
            });
            return;
        }
        lcardsLog.debug('[ChartStudio] Cancelled');
        this._handleClose();
    }

    /**
     * Check if config has changes
     * @returns {boolean}
     * @private
     */
    _configHasChanges() {
        const initial = JSON.stringify(this._initialConfig);
        const current = JSON.stringify(this._workingConfig);
        return initial !== current;
    }

    /**
     * Ask before discarding changes.
     * @param {string} message
     * @returns {Promise<boolean>}
     * @private
     */
    _confirmAction(message) {
        return showConfirmDeleteDialog({ title: 'Discard changes?', message, confirmText: 'Discard' });
    }

    /**
     * Only the dialog's own `closed` closes; closes bubbling from pickers and
     * selects inside it must not close the studio (or reach the card editor).
     * @param {Event} e
     * @private
     */
    _onDialogClosed(e) {
        e.stopPropagation();
        if (e.target === e.currentTarget) this._handleClose();
    }

    /**
     * Handle dialog close
     * @private
     */
    _handleClose() {
        this.dispatchEvent(new CustomEvent('closed', {
            bubbles: true,
            composed: true
        }));
    }

    /**
     * Apply a config edited in the YAML tab (legacy series formats are migrated).
     * @param {CustomEvent} e - detail: { config }
     * @private
     */
    _handleYamlConfig(e) {
        const config = migrateChartConfig(e.detail.config).config;
        if (!config.type) config.type = 'custom:lcards-chart';
        this._workingConfig = config;
        this.requestUpdate();
        this._schedulePreviewUpdate();
    }

    /** A scatter chart, or a scatter series in a mixed one (their markers default to 6, not 0). @returns {boolean} @private */
    _hasScatter() {
        const cfg = this._workingConfig || {};
        return cfg.chart_type === 'scatter' || (Array.isArray(cfg.sources) && cfg.sources.some((s) => s?.type === 'scatter'));
    }

    /**
     * Docs page for the active tab (footer Documentation button).
     * @returns {string}
     * @private
     */
    _tabDocs() {
        switch (this._activeTab) {
            case 'data': return DOCS.chartSeries;
            case 'appearance':
            case 'elements':
            case 'theme':
            case 'effects': return DOCS.chartStyling;
            case 'advanced': return DOCS.chartRawOptions;
            default: return DOCS.chart;
        }
    }

    /**
     * Render tab navigation
     * @returns {TemplateResult}
     * @private
     */
    _renderTabNavigation() {
        const tabs = [
            { id: 'data', icon: 'mdi:database-arrow-right', label: 'Data' },
            { id: 'appearance', icon: 'mdi:palette-advanced', label: 'Appearance' },
            { id: 'elements', icon: 'mdi:widgets', label: 'Elements' },
            { id: 'theme', icon: 'mdi:theme-light-dark', label: 'Theme' },
            { id: 'effects', icon: 'mdi:shimmer', label: 'Effects' },
            { id: 'advanced', icon: 'mdi:cog', label: 'Advanced' },
            { id: 'yaml', icon: 'mdi:code-braces', label: 'YAML' }
        ];

        return html`
            <ha-tab-group @wa-tab-show=${this._handleMainTabChange}>
                ${tabs.map(tab => html`
                    <ha-tab-group-tab value="${tab.id}" ?active=${this._activeTab === tab.id}>
                        <ha-icon icon="${tab.icon}"></ha-icon>
                        ${tab.label}
                    </ha-tab-group-tab>
                `)}
            </ha-tab-group>
        `;
    }

    /**
     * Render active tab content
     * @returns {TemplateResult}
     * @private
     */
    _renderTabContent() {
        switch (this._activeTab) {
            case 'data':
                return this._renderDataTab();
            case 'appearance':
                return this._renderAppearanceTab();
            case 'elements':
                return this._renderElementsTab();
            case 'theme':
                return this._renderThemeTab();
            case 'effects':
                return this._renderEffectsTab();
            case 'advanced':
                return this._renderAdvancedTab();
            case 'yaml':
                return html`
                    <lcards-studio-yaml-tab
                        .hass=${this.hass}
                        .config=${this._workingConfig}
                        .schema=${this._chartSchema}
                        cardType="chart"
                        @yaml-config-changed=${this._handleYamlConfig}>
                    </lcards-studio-yaml-tab>
                `;
            default:
                return html`<p>Unknown tab: ${this._activeTab}</p>`;
        }
    }

    // ============================================================================
    // TAB CONTENT RENDERERS (Phase 1 Placeholders)
    // ============================================================================

    /**
     * Render Data tab (merged Data Sources + Chart Type)
     * @returns {TemplateResult}
     * @private
     */
    _renderDataTab() {
        const sankey = this._workingConfig.chart_type === 'sankey';
        return html`
            <div class="data-tab">
                <!-- Help and the docs first, as in the other studios -->
                ${this._renderDataSourceHelp()}

                <!-- The chart type first: it decides which series fields there are -->
                ${this._renderChartTypeSelector()}

                <!-- the series, in a section like the others on this tab (the user, 2026-12-05).
                     A sankey is two steps: what to measure (here), then how it flows (the board
                     below, the only place for the tree; the user, 2026-12-18) -->
                <lcards-form-section header=${sankey ? '1. What to measure' : 'Series'} icon="mdi:chart-timeline-variant"
                    description=${sankey
                        ? 'One series per meter, or one for every entity of a label or area. Where each goes is step 2'
                        : 'What the chart plots: one entry per sensor, or one for every entity of a label or area'}
                    ?expanded=${true}>
                    <lcards-chart-series-list-editor
                        .hass=${this.hass}
                        .config=${this._workingConfig}
                        .short=${this._seriesShort()}
                        .chartIcon=${this._chartTypes().find((t) => t.value === (this._workingConfig.chart_type || 'line'))?.icon ?? ''}
                        @config-changed=${this._handleSeriesConfigChanged}
                        @sankey-locate=${this._locateOnBoard}>
                    </lcards-chart-series-list-editor>

                    ${this._renderMixedUnits()}

                    <div class="data-actions">
                        <ha-button appearance="outlined" @click=${() => { this._showDataSourceEditor = true; }}>
                            <ha-icon icon="mdi:database-cog" slot="start"></ha-icon>
                            Manage data sources
                        </ha-button>
                    </div>
                </lcards-form-section>

                ${sankey ? this._renderSankeyFlows() : ''}

                ${this._showsTimeWindow() ? this._renderTimeAndAxes() : ''}

                ${this._applies('state_bands') ? this._renderStateBands() : ''}

                ${this._applies('value_bands') ? this._renderValueBands() : ''}
            </div>
        `;
    }

    /** How many series this chart type needs. @private @returns {number} */
    _minSeries() {
        const type = this._chartTypes().find((t) => t.value === (this._workingConfig?.chart_type || 'line'));
        const variant = type?.variants?.find((/** @type {any} */ v) => v.value === chartVariantOf(this._workingConfig));
        return variant?.minSeries ?? type?.minSeries ?? 1;
    }

    /** How many more series this chart type needs (0 when it has enough). @private @returns {number} */
    _seriesShort() {
        if (!this._workingConfig) return 0;
        const count = Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources.length : 0;
        return Math.max(0, this._minSeries() - count);
    }

    /**
     * Pick a chart type and set up what it needs: the series' grouping for range,
     * candle and box charts (and none left from another type's), and a time span
     * long enough for the 3D charts, the 24-hour clock and the calendar.
     * @param {string} type
     * @private
     */
    _pickChartType(type) {
        const OWN = { minmax: 'rangeArea', box: 'boxPlot', ohlc: 'candlestick' };
        const preset = seriesPreset(type).group_by;
        const sources = Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources : [];
        const next = sources.map((s) => {
            if (!s || typeof s !== 'object' || s.statistics || s.datasource !== undefined) return s;
            const func = s.group_by?.func;
            // another chart type's grouping does nothing here
            if (func && OWN[func] && OWN[func] !== type) {
                const { group_by, ...rest } = s;
                return OWN[preset?.func] === type ? { ...rest, group_by: preset } : rest;
            }
            // the grouping this type starts with (candles, boxes, bands; buckets for columns, bars, heatmaps, rivers)
            if (!func && preset) return { ...s, group_by: preset };
            return s;
        });
        if (next.some((s, i) => s !== sources[i])) this._updateConfig('sources', next);
        const span = { bar3D: '7d', surface: '7d', polarBar: '7d', calendar: '90d' }[type];
        if (span && !this._workingConfig.graph_span) this._updateConfig('graph_span', span);
        // another type's variant means nothing here: a new type starts on its default variant
        if (type !== (this._workingConfig.chart_type || 'line') && this._workingConfig.chart_variant !== undefined) this._updateConfig('chart_variant', undefined);
        this._setConfigValue('chart_type', type);
    }

    /**
     * Pick a variant of the current chart type; the default variant leaves the key out.
     * @param {string} variant
     * @private
     */
    _pickChartVariant(variant) {
        const type = this._workingConfig.chart_type || 'line';
        const variants = CHART_TYPE_VARIANTS[type];
        if (!variants?.includes(variant)) return;
        const span = { wind_rose: '7d' }[variant];
        if (span && !this._workingConfig.graph_span) this._updateConfig('graph_span', span);
        this._setConfigValue('chart_variant', variant === variants[0] ? undefined : variant);
    }

    /**
     * The tile's variant pictures: on hover (a mouse or pen, not touch, and not with
     * reduced motion), step through them.
     * @param {PointerEvent} ev
     * @param {string} type
     * @private
     */
    _startTileCycle(ev, type) {
        const variants = CHART_TYPE_VARIANTS[type];
        if (!variants || ev.pointerType === 'touch' || prefersReducedMotion()) return;
        this._stopTileCycle();
        this._tileHover = { type, index: this._tileVariantIndex(type) };
        this._tileTimer = setInterval(() => {
            if (!this._tileHover) return;
            this._tileHover = { type, index: (this._tileHover.index + 1) % variants.length };
        }, VARIANT_CYCLE_MS);
    }

    /** @private */
    _stopTileCycle() {
        if (this._tileTimer) clearInterval(this._tileTimer);
        this._tileTimer = null;
        if (this._tileHover) this._tileHover = null;
    }

    /**
     * The variant a tile shows when it is not hovered: the chosen one on the current type, else the default.
     * @param {string} type
     * @private
     */
    _tileVariantIndex(type) {
        const variants = CHART_TYPE_VARIANTS[type] ?? [];
        if (type !== (this._workingConfig.chart_type || 'line')) return 0;
        return Math.max(0, variants.indexOf(chartVariantOf(this._workingConfig) ?? ''));
    }

    /**
     * A tile's picture, or for a type with variants one picture per variant (the
     * current one shown) with a dot per variant.
     * @param {Record<string, any>} type - a _chartTypes() entry
     * @private
     */
    _renderTilePicture(type) {
        const fallback = (/** @type {Event} */ e) => { /** @type {HTMLElement} */ (e.target).replaceWith(Object.assign(document.createElement('ha-icon'), { icon: type.icon })); };
        const variants = CHART_TYPE_VARIANTS[type.value];
        if (!variants) {
            return html`<img class="chart-type-picture" src=${chartTypePicture(type.value)} alt="" loading="lazy" decoding="async" @error=${fallback}>`;
        }
        const current = this._tileHover?.type === type.value ? this._tileHover.index : this._tileVariantIndex(type.value);
        return html`
            <div class="chart-type-pictures">
                <div class="chart-type-stack">
                    ${variants.map((variant, i) => html`
                        <img class="chart-type-picture ${i === current ? 'current' : ''}" src=${chartTypePicture(type.value, variant)} alt="" loading="lazy" decoding="async"
                            data-variant=${variant}>
                    `)}
                </div>
                <div class="variant-dots" aria-hidden="true">
                    ${variants.map((_, i) => html`<span class=${i === current ? 'current' : ''}></span>`)}
                </div>
            </div>
        `;
    }

    /**
     * The selected type's info as a full-width row right under the row of tiles that
     * holds it (three tiles a row), so what changes shows where the type was picked:
     * its label (a variant's own label, text and docs over its type's), what it needs,
     * how many series to add, the variant picker, and its docs link.
     * @param {number} index - the tile just rendered
     * @param {Array<Record<string, any>>} chartTypes
     * @param {string} currentType
     * @param {number} seriesCount
     * @private
     */
    _typeInfoRowAfter(index, chartTypes, currentType, seriesCount) {
        const selectedIndex = chartTypes.findIndex((t) => t.value === currentType);
        const type = chartTypes[selectedIndex];
        if (!type) return '';
        const rowEnd = Math.min(chartTypes.length - 1, Math.floor(selectedIndex / 3) * 3 + 2);
        if (index !== rowEnd) return '';
        const variant = type.variants?.find((/** @type {any} */ v) => v.value === chartVariantOf(this._workingConfig));
        const selected = variant ? { ...type, ...variant, value: type.value } : type;
        const minSeries = selected.minSeries ?? 1;
        return html`
            <div class="type-info ${selected.needs ? 'needs' : ''}">
                <div class="type-info-head">
                    <ha-icon icon=${selected.needs ? 'mdi:alert-circle-outline' : 'mdi:information-outline'}></ha-icon>
                    <span class="type-info-label">
                        ${selected.label}
                        ${selected.needs ? html`<span class="type-info-needs">(needs ${selected.needs})</span>` : ''}
                    </span>
                    ${type.variants ? this._renderVariantPicker(type) : ''}
                </div>
                <div class="type-info-text">${selected.infoText}</div>
                ${seriesCount < minSeries ? html`
                    <div class="type-info-next">
                        ${seriesCount === 0 ? `Next, add ${minSeries > 1 ? `${minSeries} series` : 'a series'} below.` : `Add ${minSeries - seriesCount} more series below: this type needs ${minSeries}.`}
                    </div>
                ` : ''}
                <div class="info-guide-links">
                    <a href=${docsUrl(DOCS[selected.docs])} target="_blank" rel="noopener noreferrer">${selected.label} chart docs →</a>
                </div>
            </div>
        `;
    }

    /**
     * The variant picker of the selected type.
     * @param {Record<string, any>} selected - a _chartTypes() entry with variants
     * @private
     */
    _renderVariantPicker(selected) {
        const current = chartVariantOf(this._workingConfig);
        return html`
            <div class="variant-picker">
                <wa-button-group childSelector="ha-button" label="Variant">
                    ${selected.variants.map((/** @type {any} */ v) => html`
                        <ha-button iconTag="ha-svg-icon" variant="brand" size="s"
                            data-variant=${v.value}
                            .appearance=${current === v.value ? 'accent' : 'filled'}
                            @click=${() => this._pickChartVariant(v.value)}>
                            ${v.label}
                        </ha-button>
                    `)}
                </wa-button-group>
            </div>
        `;
    }

    /**
     * The chart type tiles: label, icon, how many series a type needs, its info text.
     * @returns {Array<Record<string, any>>}
     * @private
     */
    _chartTypes() {
        const latest = 'Plots the latest value of each series, not its history: add one series per item (each entity becomes one';
        return [
            {
                value: 'line', label: 'Line', icon: 'mdi:chart-line', minSeries: 1,
                desc: 'Trends over time', docs: 'chartTypes',
                infoText: 'Plots each series\' history as a line. Works with any entity history, long-term statistics or data source. Best for temperature, power, or any value that changes over time.'
            },
            {
                value: 'area', label: 'Area', icon: 'mdi:chart-areaspline', minSeries: 1,
                desc: 'Filled lines over time', docs: 'chartTypes',
                infoText: 'Like Line, but fills the area below the curve. Good for showing volume or magnitude over time.'
            },
            {
                value: 'bar', label: 'Bar', icon: 'mdi:chart-bar', minSeries: 1,
                desc: 'Horizontal bars over time', docs: 'chartTypes',
                infoText: 'Horizontal bars, one per data point. Use Grouping on the series (for example Average per hour) to get one bar per time bucket.'
            },
            {
                value: 'column', label: 'Column', icon: 'mdi:chart-bar-stacked', minSeries: 1,
                desc: 'Upright bars over time', docs: 'chartGrouping',
                infoText: 'Vertical bars over time. Works best with Grouping on the series (for example Average per hour, or Delta per day for energy meters).'
            },
            {
                value: 'scatter', label: 'Scatter', icon: 'mdi:chart-scatter-plot', minSeries: 1,
                desc: 'Readings as dots', docs: 'chartTypes',
                infoText: 'Plots individual readings as dots without connecting lines. Useful for spotting patterns and outliers. Tip: increase Marker Size in the Elements tab if the dots are too small.'
            },
            {
                value: 'heatmap', label: 'Heatmap', icon: 'mdi:grid', minSeries: 1,
                desc: 'A row of shaded cells per series', docs: 'chartGallery',
                infoText: 'Cells shaded by value: each series is one row, time runs across. Each row is shaded on its own scale, lowest to highest, written at its right end, so compare a row with itself, not with the others. New series are grouped by the hour for you (change it under Grouping).'
            },
            {
                value: 'pie', label: 'Pie', icon: 'mdi:chart-pie', minSeries: 2,
                desc: 'Shares of a whole', docs: 'chartGallery',
                infoText: `${latest} slice, named by the series Name). Use two or more, for example power per room.`
            },
            {
                value: 'donut', label: 'Donut', icon: 'mdi:chart-donut', minSeries: 2,
                desc: 'Shares, with a hole', docs: 'chartGallery',
                infoText: `${latest} slice). Like Pie with an open centre; use two or more series.`
            },
            {
                value: 'radar', label: 'Radar', icon: 'mdi:radar', minSeries: 3,
                desc: 'Values on spokes', docs: 'chartGallery',
                infoText: `${latest} axis of the polygon, labelled by the series Name). Use three or more series that share a unit, for example the temperature of each room.`
            },
            {
                value: 'radialBar', label: 'Radial Bar', icon: 'mdi:chart-arc', minSeries: 1,
                desc: 'A ring per series', docs: 'chartTypeOptions',
                infoText: `${latest} gauge arc). Values from 0 to 100 work best (battery %, humidity, CPU %).`
            },
            {
                value: 'polarArea', label: 'Polar Area', icon: 'mdi:chart-donut-variant', minSeries: 1,
                desc: 'Equal wedges sized by value', docs: 'chartGallery',
                infoText: `${latest} equal-angle segment, sized by its value).`
            },
            {
                value: 'treemap', label: 'Treemap', icon: 'mdi:view-grid', minSeries: 1,
                desc: 'Boxes sized by value', docs: 'chartGallery',
                infoText: `${latest} rectangle, its area sized by the value). Good for breakdowns like power or cost by room.`
            },
            {
                value: 'rangeBar', label: 'Timeline', icon: 'mdi:chart-timeline', minSeries: 1,
                desc: 'States over time (range bars)', docs: 'chartTimeline',
                needs: 'entity history',
                infoText: 'Each series is a row of bars, one bar for each stretch of time the entity held a state (on, heat, playing), coloured by state as Home Assistant\'s history does. Use entity series with their history (not statistics or data sources); in each series\' Timeline section, States to draw picks some states only.'
            },
            {
                value: 'rangeArea', label: 'Range Area', icon: 'mdi:chart-bell-curve', minSeries: 1,
                desc: 'A low to high band', docs: 'chartRangeCharts',
                infoText: 'A shaded band from the low to the high value of each time bucket. New series are grouped into a Min/max band by the hour for you; with long-term statistics the band runs from each period\'s min to max.'
            },
            {
                value: 'candlestick', label: 'Candlestick', icon: 'mdi:finance', minSeries: 1,
                desc: 'Open, high, low, close', docs: 'chartRangeCharts',
                infoText: 'Open, high, low and close of each time bucket. New series are grouped by the hour for you (change the bucket under Grouping).'
            },
            {
                value: 'boxPlot', label: 'Box Plot', icon: 'mdi:chart-box-outline', minSeries: 1,
                desc: 'The spread of values', docs: 'chartRangeCharts',
                infoText: 'Distribution per time bucket (min, quartiles, median, max). Each series is grouped into Box plot values per bucket (1h to start; 1d gives one box a day).'
            },
            {
                value: 'calendar', label: 'Calendar', icon: 'mdi:calendar-month', minSeries: 1,
                desc: 'Days shaded by value', docs: 'chartCalendar',
                infoText: 'A grid of days, weeks across like a wall calendar, each shaded by its value. A new series uses daily long-term statistics, which go back months. If the calendar stays empty, the entity keeps no statistics: switch its Source to Entity history, which covers only the last days the recorder keeps. A Time span of 90d shows about three months.'
            },
            {
                value: 'sankey', label: 'Sankey', icon: 'mdi:source-branch', minSeries: 1,
                desc: 'Where power goes', docs: 'chartSankey',
                infoText: 'Where power or energy goes. Each series is a box as big as its value: in its Flow settings, put it inside another box (an outlet part of the living room; a new name makes a new box) or have it feed one (grid and solar feeding the house). Boxes left at the top stand side by side under a total. With statistics, a box is the total over the window.',
                variants: [
                    { value: 'flow', label: 'Flow' },
                    {
                        value: 'chord', label: 'Chord', docs: 'chartChord',
                        infoText: 'The same boxes and flows as the sankey, drawn as arcs round a ring with ribbons between them: good for seeing which boxes exchange the most. Each arc is as big as what flows through it. The total box is left out unless a supply feeds it.'
                    }
                ]
            },
            {
                value: 'gauge', label: 'Gauge (needle)', icon: 'mdi:gauge', minSeries: 1,
                desc: 'A dial with a needle', docs: 'chartGaugeDial',
                infoText: 'A dial with ticks and a needle per series, from the Lowest to the Highest value in Appearance > Dial. The first series\' Colour by value bands the dial (red below 20, say).'
            },
            {
                value: 'barRace', label: 'Bar Race', icon: 'mdi:podium', minSeries: 2,
                desc: 'Live ranking', docs: 'chartBarRace',
                infoText: 'One bar per series, highest first, re-sorting as the values change. Works well with a source that targets a label.'
            },
            {
                value: 'polarBar', label: '24-hour Clock', icon: 'mdi:clock-time-four-outline', minSeries: 1,
                desc: 'Values by hour of day', docs: 'chartPolarBar',
                infoText: 'Bars around a dial, one per hour of the day, midnight at the top: each bar is the average of that hour\'s readings over the window (a Time span of 7d or more). The scale fits your values, so small differences show; the rings are labelled. Several series stack.',
                variants: [
                    { value: 'clock', label: '24-hour clock' },
                    {
                        value: 'wind_rose', label: 'Wind rose', docs: 'chartWindRose', minSeries: 2,
                        infoText: 'Where the wind comes from and how strong it is. Add the wind direction (in degrees, 0 is north) as the first series and the wind speed as the second, both from entity history. Each bar is the share of the window the wind blew from that direction, split into speed ranges; set the ranges and the calm speed under Wind rose in Style.'
                    }
                ]
            },
            {
                value: 'sunburst', label: 'Sunburst', icon: 'mdi:chart-donut-variant', minSeries: 2,
                desc: 'Rings by area and floor', docs: 'chartSunburst',
                infoText: 'Rings from the middle out by each entity\'s area in Home Assistant (add floor or device in the Rings section of Appearance), or a series\' own path; each slice as big as its value.'
            },
            {
                value: 'themeRiver', label: 'Theme River', icon: 'mdi:waves', minSeries: 2,
                desc: 'Bands flowing over time', docs: 'chartThemeRiver',
                infoText: 'Every series as a band flowing along time, stacked around the middle: how a whole is made up over the day. New series are grouped by 30 minutes for you (change it under Grouping; keep the same bucket on every series).'
            },
            {
                value: 'bar3D', label: '3D Skyline', icon: 'mdi:chart-box', minSeries: 1,
                desc: 'Hour by day in 3D', docs: 'chartBar3D',
                infoText: 'A 3D block of bars: hour of the day across, each day (or day of the week) back into the scene, each as tall as that hour\'s value. Over a Time span of 7d or more; several series stack. Rows and turning are in Appearance > 3D. Drag to turn it.'
            },
            {
                value: 'surface', label: '3D Surface', icon: 'mdi:image-filter-hdr', minSeries: 1,
                desc: 'Hour by day as a sheet', docs: 'chartSurface',
                infoText: 'The 3D skyline as one smooth sheet: hour of the day across, each day (or day of the week) back into the scene. One series over a Time span of 7d or more. Drag to turn it; grid lines and rows are in Appearance > 3D.'
            },
            {
                value: 'scatter3D', label: '3D Scatter', icon: 'mdi:scatter-plot', minSeries: 3,
                desc: 'Three values against each other', docs: 'chartScatter3D',
                infoText: 'The first three series as the x, y and z axes, a dot for every moment, so values that move together show as a shape. A fourth series colours the dots; else they fade from oldest to newest.'
            }
        ];
    }

    /**
     * Render chart type selector with validation
     * @returns {TemplateResult}
     * @private
     */
    _renderChartTypeSelector() {
        const currentType = this._workingConfig.chart_type || 'line';
        const seriesCount = this._getSeriesCount();

        // Chart type definitions
        // needs   = extra setup this type needs (shown as a warning)
        // infoText = shown in the info panel when this type is selected
        // docs     = DOCS key for the "Learn more" link
        const chartTypes = this._chartTypes();

        return html`
            <lcards-form-section
                header="Chart Type"
                description="Choose visualization - some types require multiple series"
                icon="mdi:chart-line-variant"
                ?expanded=${true}>

                <div class="chart-type-grid">
                    ${chartTypes.map((type, index) => {
                        const isCompatible = seriesCount >= type.minSeries;
                        const isSelected = currentType === type.value;

                        return html`
                            <button
                                type="button"
                                class="chart-type-card ${isSelected ? 'selected' : ''}"
                                aria-pressed=${isSelected ? 'true' : 'false'}
                                @click=${() => this._pickChartType(type.value)}
                                @pointerenter=${(/** @type {PointerEvent} */ e) => this._startTileCycle(e, type.value)}
                                @pointerleave=${() => this._stopTileCycle()}
                                data-type=${type.value}
                                title="${(type.minSeries > 1 ? `${type.desc} (needs ${type.minSeries} or more series)` : type.desc) + (type.variants ? ` (${type.variants.length} variants)` : '')}">
                                ${this._renderTilePicture(type)}
                                <span class="chart-type-title">${type.label}</span>
                                <span class="chart-type-summary">${type.desc}</span>
                                ${type.minSeries > 1 ? html`
                                    <span class="chart-type-needs ${isCompatible ? '' : 'short'}">Needs ${type.minSeries}+ series</span>
                                ` : ''}
                            </button>
                            ${this._typeInfoRowAfter(index, chartTypes, currentType, seriesCount)}
                        `;
                    })}
                </div>

            </lcards-form-section>
        `;
    }

    /**
     * A target source's entities, as the card expands them (filtered, ordered).
     * @param {Record<string, any>} item
     * @returns {string[]}
     * @private
     */
    _targetIds(item) {
        return orderTargetIds(filterTargetIds(this.hass, resolveTarget(this.hass, item.target), item.filter, item.target), this.hass?.states, item);
    }

    /**
     * The sankey's series as the card draws them: a target source becomes one series per
     * entity, each named by it. sourceIndex is the source each came from (dragging one
     * that came from a target moves the whole source).
     * @returns {Array<Record<string, any>>}
     * @private
     */
    _sankeySeries() {
        const sources = Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources : [];
        const states = this.hass?.states ?? {};
        const nameOf = (/** @type {any} */ s) => String(s.name ?? states[s.entity]?.attributes?.friendly_name ?? s.entity ?? s.datasource ?? '').trim();
        return sources.flatMap((s, sourceIndex) => {
            if (!isTargetSource(s)) return [{ ...s, name: nameOf(s), sourceIndex }];
            const { target: _t, filter: _f, sort: _s, max_items: _m, name: _n, color: _c, ...rest } = s;
            return this._targetIds(s).map((entity) => ({ ...rest, entity, name: nameOf({ entity }), sourceIndex, fromTarget: true }));
        });
    }

    /**
     * Get current series count for validation
     * @returns {number}
     * @private
     */
    _getSeriesCount() {
        return normalizeChartSources(this._workingConfig, (item) => this._targetIds(item)).length;
    }

    /**
     * Whether the chart has a time window to set: every chart over time, and a
     * chart of latest values only when a series totals long-term statistics.
     * @returns {boolean}
     * @private
     */
    _showsTimeWindow() {
        if (!LATEST_VALUE_TYPES.has(this._workingConfig.chart_type)) return true;
        return (this._workingConfig.sources ?? []).some((s) => s?.statistics);
    }

    /**
     * Time window (graph_span, span) and Y axes (yaxis[]).
     * @returns {TemplateResult}
     * @private
     */
    _renderTimeAndAxes() {
        const config = this._workingConfig;
        const axes = Array.isArray(config.yaxis) ? config.yaxis : [];
        const spanUnits = [
            { value: '', label: '(Not aligned: ends now)' },
            ...['minute', 'hour', 'day', 'week', 'month', 'year'].map(u => ({ value: u, label: `Start of ${u}` }))
        ];
        const setAxes = (next) => this._updateConfig('yaxis', next.length ? next : undefined);
        const patchAxis = (index, patch) => setAxes(axes.map((a, i) => {
            if (i !== index) return a;
            const merged = { ...a, ...patch };
            return Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== undefined && v !== '' && v !== null));
        }));

        return html`
            <lcards-form-section header=${LATEST_VALUE_TYPES.has(config.chart_type) ? 'Time window' : 'Time and axes'} icon="mdi:clock-outline" ?expanded=${true}
                description=${LATEST_VALUE_TYPES.has(config.chart_type) ? 'Long-term statistics series add up over this window; the others show their current value' : ''}>
                <div class="time-grid">
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${'Time span'}
                        .helper=${'e.g. 6h, 2d, 1w, 2mo (default 24h)'}
                        .value=${config.graph_span ?? ''}
                        .selector=${{ text: { placeholder: '24h' } }}
                        @value-changed=${(e) => this._updateConfig('graph_span', e.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${'Align window'}
                        .helper=${'Start at the start of this unit, then run on for the Time span (Start of day with 24h shows today, into the evening)'}
                        .value=${config.span?.start ?? ''}
                        .selector=${{ select: { mode: 'dropdown', options: spanUnits } }}
                        @value-changed=${(e) => this._updateConfig('span.start', e.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${'End window'}
                        .helper=${'End at the end of this unit instead (the window then starts that much earlier)'}
                        .value=${config.span?.end ?? ''}
                        .selector=${{ select: { mode: 'dropdown', options: spanUnits.map(u => (u.value ? { ...u, label: `End of ${u.value}` } : u)) } }}
                        @value-changed=${(e) => this._updateConfig('span.end', e.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${'Offset'}
                        .helper=${'e.g. -1d to show the same window yesterday'}
                        .value=${config.span?.offset ?? ''}
                        .selector=${{ text: {} }}
                        @value-changed=${(e) => this._updateConfig('span.offset', e.detail.value)}>
                    </ha-selector>
                    ${this._applies('sync_group') ? html`<ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${'Sync group'}
                        .helper=${'Charts with the same name (e.g. climate) share a hover cursor and zoom'}
                        .value=${config.sync_group ?? ''}
                        .selector=${{ text: {} }}
                        @value-changed=${(e) => this._updateConfig('sync_group', e.detail.value || undefined)}>
                    </ha-selector>` : ''}
                    ${this._field('cursor.offset')}
                    ${this._workingConfig.cursor ? this._field('cursor.color') : ''}
                    ${this._field('count_key', { label: 'Count key', helper: 'A console key that gets how many names are drawn now, so a layout can close the chart\'s row while there are none' })}
                </div>

                ${this._applies('yaxis') ? html`
                <h4>Y axes</h4>
                ${axes.length === 0 ? html`
                    <p class="hint">One automatic axis. Add axes to give series different scales.</p>
                ` : axes.map((axis, index) => html`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${'Id'} .required=${false} .value=${axis.id ?? ''}
                            .selector=${{ text: {} }}
                            @value-changed=${(e) => patchAxis(index, { id: e.detail.value })}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${'Min'} .required=${false} .value=${axis.min}
                            .selector=${{ number: { mode: 'box', step: 'any' } }}
                            @value-changed=${(e) => patchAxis(index, { min: e.detail.value })}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${'Max'} .required=${false} .value=${axis.max}
                            .selector=${{ number: { mode: 'box', step: 'any' } }}
                            @value-changed=${(e) => patchAxis(index, { max: e.detail.value })}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${'Decimals'} .required=${false} .value=${axis.decimals}
                            .selector=${{ number: { mode: 'box', min: 0, max: 6, step: 1 } }}
                            @value-changed=${(e) => patchAxis(index, { decimals: e.detail.value })}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${'Right side'} .value=${axis.opposite ?? false}
                                .selector=${{ boolean: {} }}
                                @value-changed=${(e) => patchAxis(index, { opposite: e.detail.value || undefined })}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${'Logarithmic'} .value=${axis.logarithmic ?? false}
                                .selector=${{ boolean: {} }}
                                @value-changed=${(e) => patchAxis(index, { logarithmic: e.detail.value || undefined })}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${'Shown'} .value=${axis.show ?? true}
                                .selector=${{ boolean: {} }}
                                @value-changed=${(e) => patchAxis(index, { show: e.detail.value === false ? false : undefined })}>
                            </ha-selector>
                            <ha-icon-button .label=${'Remove axis'}
                                @click=${() => setAxes(axes.filter((_, i) => i !== index))}>
                                <ha-icon icon="mdi:delete"></ha-icon>
                            </ha-icon-button>
                        </div>
                    </div>
                `)}
                <ha-button appearance="outlined"
                    @click=${() => setAxes([...axes, { id: `axis_${axes.length + 1}`, ...(axes.length ? { opposite: true } : {}) }])}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Y axis
                </ha-button>
                ` : ''}
            </lcards-form-section>
        `;
    }

    /** The radial bar's shape from its angles: half, three_quarters, full or custom. @private */
    _ringShape(block = 'gauge', [d0, d1] = [-90, 90]) {
        const g = this._workingConfig.style?.[block] ?? {};
        const start = g.start_angle ?? d0;
        const end = g.end_angle ?? (block === 'pie' ? start + 360 : d1);
        return ({ '-90,90': 'half', '-135,135': 'three_quarters', '0,360': 'full' })[`${start},${end}`] ?? 'custom';
    }

    /**
     * Radial bar (style.gauge, half by default) and pie / donut (style.pie, full by
     * default): the ring's shape as a choice (half, three quarters, full), which sets the
     * start and end angles; Custom for anything else.
     * @param {string} [block] - style.gauge or style.pie
     * @param {[number, number]} [defaults] - the block's own start and end angles
     * @returns {TemplateResult}
     * @private
     */
    _renderRingShape(block = 'gauge', defaults = [-90, 90]) {
        const SHAPES = [
            { value: 'half', label: 'Half ring', start: -90, end: 90 },
            { value: 'three_quarters', label: 'Three quarters', start: -135, end: 135 },
            { value: 'full', label: 'Full ring', start: 0, end: 360 }
        ];
        const shape = this._ringShape(block, defaults);
        return html`
            <ha-selector .required=${false} .hass=${this.hass} .label=${'Shape'}
                .value=${shape}
                .selector=${{ select: { mode: 'dropdown', options: [...SHAPES.map((x) => ({ value: x.value, label: x.label })), { value: 'custom', label: 'Custom (the angles below)' }] } }}
                @value-changed=${(e) => {
                    const pick = SHAPES.find((x) => x.value === e.detail.value);
                    // Custom: start from the current arc, one degree off a preset so the angle fields show
                    if (e.detail.value === 'custom' && this._ringShape(block, defaults) !== 'custom') {
                        const g = this._workingConfig.style?.[block] ?? {};
                        this._updateConfig(`style.${block}.end_angle`, (g.end_angle ?? defaults[1]) - 1);
                        return;
                    }
                    if (!pick) return;
                    this._updateConfig(`style.${block}.start_angle`, pick.start === defaults[0] ? undefined : pick.start);
                    this._updateConfig(`style.${block}.end_angle`, pick.end === defaults[1] ? undefined : pick.end);
                }}>
            </ha-selector>
        `;
    }

    /**
     * Charts that size series against each other (slices, spokes, bars, boxes):
     * a warning when the series are in different units.
     * @returns {TemplateResult|string}
     * @private
     */
    _renderMixedUnits() {
        const compared = ['pie', 'donut', 'polarArea', 'radar', 'treemap', 'barRace', 'sunburst', 'sankey'];
        if (!compared.includes(this._workingConfig.chart_type)) return '';
        const states = this.hass?.states ?? {};
        const units = [...new Set((this._workingConfig.sources ?? [])
            .map((s) => s?.unit ?? states[s?.entity]?.attributes?.unit_of_measurement)
            .filter(Boolean))];
        if (units.length < 2) return '';
        return html`<lcards-message type="warning">These series are in different units (${units.join(', ')}): the chart sizes them by their numbers only. Set the same Unit on each, or chart like with like.</lcards-message>`;
    }

    /**
     * Split and join: a switch that adds or removes `split`, then its settings,
     * and what the chart needs (two series or more, an id for actions).
     * @returns {TemplateResult|string}
     * @private
     */
    _renderSplitSettings() {
        if (!this._applies('split.start')) return '';
        const on = !!this._workingConfig.split;
        const count = Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources.length : 0;
        const id = this._workingConfig.id;
        return html`
            <lcards-form-section
                header="Split"
                description="Split into a small chart per series, in the same space, and join back"
                icon="mdi:view-grid-outline"
                ?expanded=${true}>
                <ha-selector class="split-allow" .hass=${this.hass} .label=${'Can split'}
                    .helper=${count < 2 ? 'Needs two series or more' : 'A Split chip on the chart; buttons and automations can split it too'}
                    .selector=${{ boolean: {} }}
                    .value=${on}
                    @value-changed=${(/** @type {CustomEvent} */ e) => this._updateConfig('split', e.detail.value ? { ...(this._workingConfig.split ?? {}) } : undefined)}></ha-selector>
                ${on ? html`
                    ${this._field('split.start')}
                    ${this._field('split.chip')}
                    ${this._field('split.columns')}
                    ${this._field('split.same_scale')}
                    <lcards-message type="info">${id
                        ? `A button splits it with the split-chart action and card: ${id}; an automation with lcards.split_chart and card_id: ${id}.`
                        : 'To split it from a button or an automation, give the chart an id (YAML: id) and use the split-chart action or lcards.split_chart.'}</lcards-message>
                ` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * The heart-monitor tracer: a switch for style.markers.tracer (true), then its
     * length and run time (which make it an object).
     * @returns {TemplateResult|string}
     * @private
     */
    _renderTracerFields() {
        if (!this._applies('style.markers.tracer.length')) return '';
        const value = this._getConfigValue('style.markers.tracer');
        const on = value === true || (!!value && typeof value === 'object');
        return html`
            <ha-selector class="tracer-toggle" .hass=${this.hass} .label=${'Tracer'}
                .helper=${'A dot runs along the end of each line when a new value arrives, like a heart monitor (not with reduced motion)'}
                .selector=${{ boolean: {} }}
                .value=${on}
                @value-changed=${(/** @type {CustomEvent} */ e) => this._updateConfig('style.markers.tracer', e.detail.value ? (value && typeof value === 'object' ? value : true) : undefined)}></ha-selector>
            ${on ? html`
                ${this._field('style.markers.tracer.length')}
                ${this._field('style.markers.tracer.duration')}
                ${this._field('style.markers.tracer.tail')}
                ${this._field('style.markers.tracer.repeat')}
            ` : ''}
        `;
    }

    /**
     * The bar track (style.bar.track): a switch, then its colour and opacity. true while
     * neither is set; an object once one is. Plain bars only (segments draw no track).
     * @returns {TemplateResult|string}
     * @private
     */
    _renderBarTrack() {
        if (!this._applies('style.bar.track')) return '';
        const track = this._getConfigValue('style.bar.track');
        const on = track === true || (!!track && typeof track === 'object');
        const segmented = !!this._getConfigValue('style.bar.segments');
        const set = (/** @type {Record<string, any>} */ change) => {
            const next = { ...(typeof track === 'object' && track ? track : {}), ...change };
            for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === '') delete next[k];
            this._updateConfig('style.bar.track', Object.keys(next).length ? next : true);
        };
        return html`
            <ha-selector class="bar-track" .hass=${this.hass} .label=${'Track behind each bar'}
                .helper=${segmented ? 'Segmented bars draw no track: turn segments off to see it' : 'A full-length rail behind each bar, as a slider\'s track'}
                .selector=${{ boolean: {} }}
                .value=${on}
                @value-changed=${(/** @type {CustomEvent} */ e) => this._updateConfig('style.bar.track', e.detail.value ? true : undefined)}></ha-selector>
            ${on ? html`
                <label class="field-label">Track colour (default: the grid's colour)</label>
                <lcards-color-picker .hass=${this.hass}
                    .value=${typeof track === 'object' ? (track.color ?? '') : ''}
                    @value-changed=${(/** @type {CustomEvent} */ e) => set({ color: e.detail.value || undefined })}></lcards-color-picker>
                <ha-selector .hass=${this.hass} .label=${'Track opacity'} .helper=${'Default 0.25'} .required=${false}
                    .selector=${{ number: { min: 0, max: 1, step: 0.05, mode: 'slider' } }}
                    .value=${typeof track === 'object' ? track.opacity : undefined}
                    @value-changed=${(/** @type {CustomEvent} */ e) => set({ opacity: e.detail.value ?? undefined })}></ha-selector>
            ` : ''}
        `;
    }

    /**
     * Segmented bars: a switch that adds or removes style.bar.segments, then its
     * block size and gap. Stacked bars stay plain, and the switch says so.
     * @returns {TemplateResult|string}
     * @private
     */
    _renderSegmentFields() {
        if (!this._applies('style.bar.segments.size')) return '';
        const on = !!this._getConfigValue('style.bar.segments');
        const kinds = ['bar', 'column'];
        const type = this._workingConfig.chart_type ?? 'line';
        const stacked = (this._workingConfig.sources ?? []).some((/** @type {any} */ s) => kinds.includes(s?.type ?? type) && typeof s?.stack === 'string' && s.stack);
        return html`
            <ha-selector class="bar-segments" .hass=${this.hass} .label=${'Segmented bars'}
                .helper=${stacked ? 'A bar series stacks, so the bars stay plain: segments draw only unstacked bars' : 'Draw each bar as a row of blocks, the last one cut at the value'}
                .selector=${{ boolean: {} }}
                .value=${on}
                @value-changed=${(/** @type {CustomEvent} */ e) => this._updateConfig('style.bar.segments', e.detail.value ? { ...(this._getConfigValue('style.bar.segments') ?? {}), size: this._getConfigValue('style.bar.segments.size') ?? 6 } : undefined)}></ha-selector>
            ${on ? html`
                ${this._field('style.bar.segments.size')}
                ${this._field('style.bar.segments.gap')}
            ` : ''}
        `;
    }

    /**
     * The wind rose's settings. Directions is a number picked from a list (a select
     * gives its value back as text); the speed ranges are typed as a list of numbers
     * and saved when the field is left, so a half-typed "5," is not rewritten.
     * @returns {TemplateResult}
     * @private
     */
    _renderWindRoseFields() {
        const speeds = this._getConfigValue('style.wind_rose.speeds');
        const text = this._speedsDraft ?? (Array.isArray(speeds) ? speeds.join(', ') : '');
        const commitSpeeds = () => {
            if (this._speedsDraft === undefined) return;
            const list = this._speedsDraft.split(/[\s,;]+/).map(Number).filter((v) => Number.isFinite(v) && v > 0);
            this._speedsDraft = undefined;
            this._updateConfig('style.wind_rose.speeds', list.length ? [...new Set(list)].sort((a, b) => a - b) : undefined);
        };
        return html`
            <ha-selector class="wind-rose-directions" .hass=${this.hass} .label=${'Directions'} .helper=${'8, 16 or 32 compass directions (default 16)'}
                .selector=${{ select: { mode: 'dropdown', options: ['8', '16', '32'].map((v) => ({ value: v, label: v })) } }}
                .value=${String(this._getConfigValue('style.wind_rose.directions') ?? 16)}
                @value-changed=${(/** @type {CustomEvent} */ e) => this._updateConfig('style.wind_rose.directions', Number(e.detail.value) === 16 ? undefined : Number(e.detail.value))}></ha-selector>
            <ha-selector class="wind-rose-speeds" .hass=${this.hass} .label=${'Speed ranges'}
                .helper=${'Where each speed range starts, in the speed sensor\'s unit (e.g. 5, 10, 20, 30). Left empty: five even ranges up to the highest speed'}
                .selector=${{ text: {} }}
                .value=${text}
                @value-changed=${(/** @type {CustomEvent} */ e) => { this._speedsDraft = String(e.detail.value ?? ''); }}
                @focusout=${commitSpeeds}></ha-selector>
            ${this._field('style.wind_rose.calm', { label: 'Calm below', helper: 'Speeds below this count as calm and show in the middle. Left empty: no calm' })}
        `;
    }

    /**
     * Sankey settings: the total and untracked boxes (grouping by area and floor,
     * and the named boxes, are on the board).
     * @returns {TemplateResult}
     * @private
     */
    _renderSankeySettings() {
        return html`
            <lcards-form-section
                header="Sankey"
                description="The total and untracked boxes (grouping by area is on the board, Data tab)"
                icon="mdi:source-branch"
                ?expanded=${true}>
                ${this._field('style.sankey.total_name', { label: 'Total box name', helper: 'The box that holds several boxes at the top (default Total)' })}
                ${this._field('style.sankey.untracked', { label: 'Show untracked', helper: 'What a box\'s parts don\'t account for, as a box of its own' })}
                ${this._getConfigValue('style.sankey.untracked') !== false ? this._field('style.sankey.untracked_name', { label: 'Untracked box name', helper: 'Default Untracked' }) : ''}
                ${this._applies('style.sankey.orient') ? html`
                    <lcards-form-section header="Look" icon="mdi:palette-swatch-variant" nested outlined ?expanded=${true}
                        description="Which way the flows run, how the boxes line up, and the boxes' and flows' look">
                        ${this._field('style.sankey.orient', { helper: 'Left to right, or top to bottom with each box\'s label under it' })}
                        ${this._field('style.sankey.nodes.align', { helper: 'Justify puts the boxes without parts in the last column' })}
                        ${this._field('style.sankey.nodes.color_by', { helper: 'Column: every box in a column one colour, from the palette. A series\' own colour still wins' })}
                        ${this._field('style.sankey.nodes.width')}
                        ${this._field('style.sankey.nodes.gap')}
                        ${this._renderSankeyLinkColor()}
                        ${this._field('style.sankey.links.curveness', { helper: '0 is straight' })}
                    </lcards-form-section>
                ` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * Sankey flow colour: a word (gradient, source, target) or one colour for every flow.
     * @returns {TemplateResult}
     * @private
     */
    _renderSankeyLinkColor() {
        const value = this._getConfigValue('style.sankey.links.color');
        const words = ['gradient', 'source', 'target'];
        const mode = value === undefined || words.includes(value) ? (value ?? 'gradient') : 'color';
        return html`
            <ha-selector .hass=${this.hass} .label=${'Flow colour'} .required=${false}
                .selector=${{ select: { mode: 'dropdown', options: [
                    { value: 'gradient', label: 'Gradient (from box to box)' },
                    { value: 'source', label: 'The box it leaves' },
                    { value: 'target', label: 'The box it enters' },
                    { value: 'color', label: 'One colour' }
                ] } }}
                .value=${mode}
                @value-changed=${(/** @type {CustomEvent} */ e) => {
                    const v = e.detail.value;
                    if (v === mode) return;
                    this._updateConfig('style.sankey.links.color', v === 'gradient' ? undefined : v === 'color' ? 'var(--lcars-orange)' : v);
                }}>
            </ha-selector>
            ${mode === 'color' ? this._renderSingleColorPicker('style.sankey.links.color', 'One colour for every flow') : ''}
        `;
    }

    /**
     * Sankey: the boxes as a board to drag on, in the shape the chart draws them
     * (sankeyFlows' parentOf and feedsInto, so area boxes from Group by and the meters a
     * target brings in show too). Each box holds its parts (drop a series or box on it:
     * part of) and has a Fed by strip (drop a supply there: feeds). Top level is the
     * total: its Fed by feeds everything (feeds: the total's name); dropping on it clears
     * both. The dropdowns in each series do the same.
     * @param {Array<Record<string, any>>} series - _sankeySeries()
     * @param {Array<number|null>} now - current values
     * @param {ReturnType<typeof sankeyFlows>} layout - the chart's boxes for these series
     * @returns {TemplateResult}
     * @private
     */
    _renderSankeyBoard(series, now, layout) {
        const sources = Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources : [];
        const saved = Array.isArray(this._workingConfig.style?.sankey?.boxes) ? this._workingConfig.style.sankey.boxes : [];
        const totalName = String(this._workingConfig.style?.sankey?.total_name ?? '').trim() || 'Total';
        const states = this.hass?.states ?? {};
        const { boxes, parentOf, feedsInto } = layout;
        /** @type {Map<string, number>} box name -> its index (untracked boxes share a name: left out) */
        const index = new Map();
        boxes.forEach((b, i) => { if (b.kind !== 'untracked') index.set(b.name, i); });
        const total = boxes.findIndex((b) => b.kind === 'total');
        const supplies = new Set([...feedsInto.values()].flat());
        const partsOf = (/** @type {number} */ b) => boxes.map((_, c) => c).filter((c) => parentOf.get(c) === b && boxes[c].kind !== 'untracked' && !supplies.has(c));
        const fedOf = (/** @type {number} */ b) => feedsInto.get(b) ?? [];
        const tops = boxes.map((_, b) => b).filter((b) => boxes[b].kind !== 'total' && boxes[b].kind !== 'untracked' && !supplies.has(b)
            && (!parentOf.has(b) || parentOf.get(b) === total));
        // a supply that feeds a box with no name of its own yet (Total before there are two boxes)
        const topFed = total >= 0 ? fedOf(total) : (index.has(totalName) ? fedOf(/** @type {number} */ (index.get(totalName))) : []);
        const unit = series.map((s) => s.unit ?? states[s.entity]?.attributes?.unit_of_measurement).find(Boolean) ?? '';
        /** Is `name` this box or inside it? (a box can't go into one of its own parts) */
        const inside = (/** @type {string} */ name, /** @type {string} */ box) => {
            const target = index.get(box);
            for (let b = index.get(name), n = 0; b !== undefined && n <= boxes.length; b = parentOf.get(b), n++) if (b === target) return true;
            return false;
        };
        /** The series behind a box, if one is */
        const seriesOf = (/** @type {string} */ name) => {
            const b = index.get(name);
            const i = b === undefined ? undefined : boxes[b].index;
            return i === undefined ? null : series[i];
        };

        /** Put `name` in `target` with a role (part_of / feeds), or at the top (target null) */
        const place = async (/** @type {string} */ name, /** @type {string|null} */ target, /** @type {string|null} */ role) => {
            if (name === target || name === totalName) return;
            if (target && role === 'part_of' && inside(target, name)) return;
            const own = seriesOf(name);
            if (own) {
                const placed = (/** @type {Record<string, any>} */ s) => Object.fromEntries(Object.entries({ ...s, part_of: role === 'part_of' ? target : undefined, feeds: role === 'feeds' ? target : undefined })
                    .filter(([, v]) => v !== undefined && v !== null && v !== ''));
                // one entity of an area or label series: its part_of and feeds are every entity's,
                // so ask (the user, 2026-12-18: moving the lamp took the whole Saucer section along)
                const group = own.fromTarget ? series.filter((x) => x.sourceIndex === own.sourceIndex).length : 0;
                if (group > 1) {
                    const choice = await showChoiceDialog({
                        title: `Move ${name}`,
                        message: `${name} is one of ${group} entities this series brings in from an area or label. Move only it (the series leaves it out and it gets a series of its own), or all ${group}?`,
                        choices: [{ value: 'all', label: `Move all ${group}` }, { value: 'one', label: `Move only ${name}` }],
                        startEl: this,
                    });
                    if (!choice) return;
                    if (choice === 'one') return this._splitFromTarget(own.sourceIndex, own.entity, placed);
                }
                const next = sources.map((s, i) => (i === own.sourceIndex ? placed(s) : s));
                this._updateConfig('sources', next);
            } else {
                const rest = saved.filter((b) => String(b?.name ?? '').trim() !== name);
                const entry = { name, ...(target && role === 'part_of' && { part_of: target }), ...(target && role === 'feeds' && { feeds: target }) };
                const keep = saved.some((b) => String(b?.name ?? '').trim() === name) || Object.keys(entry).length > 1;
                const next = keep ? [...rest, entry] : rest;
                this._updateConfig('style.sankey.boxes', next.length ? next : undefined);
            }
        };
        const drop = (/** @type {string|null} */ target, /** @type {string|null} */ role) => ({
            dragover: (/** @type {DragEvent} */ e) => {
                if (!this._boardDrag || this._boardDrag === target) return;
                e.preventDefault();
                e.stopPropagation();
                /** @type {HTMLElement} */ (e.currentTarget).classList.add('drop-here');
            },
            dragleave: (/** @type {DragEvent} */ e) => /** @type {HTMLElement} */ (e.currentTarget).classList.remove('drop-here'),
            drop: (/** @type {DragEvent} */ e) => {
                e.preventDefault();
                e.stopPropagation();
                /** @type {HTMLElement} */ (e.currentTarget).classList.remove('drop-here');
                const name = this._boardDrag;
                this._boardDrag = null;
                if (name) place(name, target, role);
            }
        });
        const chip = (/** @type {number} */ b) => {
            const name = boxes[b].name;
            const own = seriesOf(name);
            const v = own ? now[/** @type {number} */ (boxes[b].index)] : boxes[b].value;
            const group = own?.fromTarget ? series.filter((s) => s.sourceIndex === own.sourceIndex).length : 0;
            const title = group > 1
                ? `One of ${group} entities from the same source: dragging moves all of them`
                : 'Drag into a box, onto Fed by, or to Top level';
            const chipEl = html`<span slot="trigger" class="board-chip ${own ? '' : 'named'}" draggable="true" title=${title}
                data-source=${own ? String(own.sourceIndex) : ''}
                @dragstart=${(/** @type {DragEvent} */ e) => {
                    e.stopPropagation();
                    this._boardDrag = name;
                    if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', name); }
                    // show the empty drop places while dragging (a class, not a render: the drag must keep its element)
                    this.shadowRoot?.querySelector('.sankey-board')?.classList.add('dragging');
                }}
                @dragend=${() => { this._boardDrag = null; this.shadowRoot?.querySelector('.sankey-board')?.classList.remove('dragging'); }}>
                <ha-icon icon=${own ? (group > 1 ? 'mdi:flash-outline' : 'mdi:flash') : 'mdi:package-variant'}></ha-icon>${name}${v !== null && v !== undefined && v > 0.001 ? html`<span class="board-value">${Math.round(v * 10) / 10} ${unit}</span>` : ''}
            </span>`;
            // the same moves as dragging, from a tap (touch, and anyone who doesn't think to drag)
            const others = boxes.map((x, c) => c).filter((c) => c !== b && boxes[c].kind !== 'untracked' && boxes[c].kind !== 'total' && !supplies.has(c));
            const partTargets = others.map((c) => boxes[c].name).filter((n) => !inside(n, name));
            // boxes that hold things (floors, areas, named boxes, a meter that already has parts)
            // first; a meter inside another meter (a power bar's outlets) under its own heading
            const holds = (/** @type {string} */ n) => !seriesOf(n) || partsOf(/** @type {number} */ (index.get(n))).length > 0;
            const holders = partTargets.filter(holds);
            const meters = partTargets.filter((n) => !holds(n));
            const feedTargets = others.map((c) => boxes[c].name).filter((n) => !inside(name, n));
            const current = parentOf.has(b) && parentOf.get(b) !== total ? boxes[/** @type {number} */ (parentOf.get(b))].name : null;
            const ownBox = !own && name !== totalName;
            return html`
                <ha-dropdown class="chip-menu" placement="bottom-start"
                    @wa-select=${(/** @type {CustomEvent} */ e) => this._onBoxMenu(name, String(e.detail?.item?.value ?? ''), place)}>
                    ${chipEl}
                    ${holders.length ? html`<div class="menu-head">Part of</div>
                        ${holders.map((n) => html`<ha-dropdown-item value=${`part_of:${n}`} ?disabled=${n === current}>
                            <ha-icon slot="icon" icon="mdi:package-variant"></ha-icon>${n}</ha-dropdown-item>`)}` : ''}
                    ${meters.length ? html`<div class="menu-head">Inside another meter</div>
                        ${meters.map((n) => html`<ha-dropdown-item value=${`part_of:${n}`} ?disabled=${n === current}>
                            <ha-icon slot="icon" icon="mdi:flash"></ha-icon>${n}</ha-dropdown-item>`)}` : ''}
                    <div class="menu-head">Feeds</div>
                    <ha-dropdown-item value=${`feeds:${totalName}`}>
                        <ha-icon slot="icon" icon="mdi:arrow-right-bold"></ha-icon>Everything at the top</ha-dropdown-item>
                    ${feedTargets.map((n) => html`<ha-dropdown-item value=${`feeds:${n}`}>
                        <ha-icon slot="icon" icon="mdi:arrow-right"></ha-icon>${n}</ha-dropdown-item>`)}
                    <div class="menu-sep" role="separator"></div>
                    <ha-dropdown-item value="top"><ha-icon slot="icon" icon="mdi:arrow-collapse-up"></ha-icon>Move to the top</ha-dropdown-item>
                    ${ownBox ? html`
                        <ha-dropdown-item value="rename"><ha-icon slot="icon" icon="mdi:rename"></ha-icon>Rename</ha-dropdown-item>
                        <ha-dropdown-item value="delete" variant="danger"><ha-icon slot="icon" icon="mdi:delete"></ha-icon>Delete box</ha-dropdown-item>
                    ` : ''}
                </ha-dropdown>`;
        };
        const fedStrip = (/** @type {string} */ name, /** @type {number[]} */ fed, /** @type {string} */ label, /** @type {string} */ empty, always = false) => {
            const f = drop(name, 'feeds');
            return html`
                <div class="board-fed ${fed.length || always ? '' : 'board-empty-row'}" @dragover=${f.dragover} @dragleave=${f.dragleave} @drop=${f.drop}>
                    <span class="board-label">${label}</span>${fed.length ? fed.map(chip) : html`<span class="board-empty">${empty}</span>`}
                </div>`;
        };
        const box = (/** @type {number} */ b, /** @type {number} */ depth) => {
            const name = boxes[b].name;
            const parts = partsOf(b);
            const d = drop(name, 'part_of');
            return html`
                <div class="board-box" @dragover=${d.dragover} @dragleave=${d.dragleave} @drop=${d.drop}>
                    <div class="board-box-head">${chip(b)}</div>
                    ${fedStrip(name, fedOf(b), 'Fed by', 'drop a supply here')}
                    <div class="board-parts ${parts.length ? '' : 'board-empty-row'}">
                        ${parts.length ? parts.map((p) => (
                            // a meter with nothing in it is a chip, so the rest of this box stays its drop place
                            // (walkthrough 3: a second meter dropped beside the first went inside it)
                            partsOf(p).length || fedOf(p).length || (!seriesOf(boxes[p].name) && depth < 4) ? box(p, depth + 1) : chip(p)
                        )) : html`<span class="board-empty">drop its parts here</span>`}
                        ${parts.length ? html`<span class="board-empty board-slot">drop another part here</span>` : ''}
                    </div>
                </div>
            `;
        };
        const top = drop(null, null);
        const fromTargets = sources.some(isTargetSource);
        const levels = this._workingConfig.style?.sankey?.levels;
        return html`
            <div class="sankey-board">
                <div class="board-group">
                    <span class="board-label">Group what's at the top by</span>
                    ${renderFilterChips({
                        options: [
                            { value: 'none', label: 'Nothing' },
                            { value: 'area', label: 'Area', icon: 'mdi:home-group' },
                            { value: 'floor', label: 'Floor and area', icon: 'mdi:home-floor-1' },
                        ],
                        selected: !Array.isArray(levels) || !levels.length ? 'none' : (levels.includes('floor') ? 'floor' : 'area'),
                        onSelect: (v) => this._updateConfig('style.sankey.levels', v === 'none' ? undefined : (v === 'floor' ? ['floor', 'area'] : ['area'])),
                    })}
                    ${fromTargets && !(Array.isArray(levels) && levels.length)
                        ? html`<span class="hint">The entities of a label or area stand at the top: group them by area to put each under its room.</span>` : ''}
                </div>
                <div class="board-top" @dragover=${top.dragover} @dragleave=${top.dragleave} @drop=${top.drop}>
                    <span class="board-label">Top level</span>
                    ${fedStrip(totalName, topFed, 'Fed by (everything)', 'drop a supply here to feed everything', true)}
                    ${tops.map((t) => box(t, 0))}
                </div>
                <ha-button appearance="outlined" @click=${async () => {
                    const name = await showPromptDialog({ title: 'New box', message: 'A box without a series of its own, such as a room or a floor. Drag series into it.', label: 'Box name' });
                    if (!name || index.has(name)) return;
                    this._updateConfig('style.sankey.boxes', [...saved, { name }]);
                }}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    New box
                </ha-button>
            </div>
        `;
    }

    /**
     * Take one entity out of an area or label series into a series of its own: the
     * target leaves it out (`exclude`, Home Assistant's own), and the new series keeps
     * the source's other settings and takes its new place.
     * @param {number} sourceIndex - the area or label series
     * @param {string} entity - the entity to take out
     * @param {(s: Record<string, any>) => Record<string, any>} placed - sets its part_of / feeds
     * @private
     */
    _splitFromTarget(sourceIndex, entity, placed) {
        const sources = Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources : [];
        const src = sources[sourceIndex];
        if (!src?.target || !entity) return;
        const left = [].concat(src.target.exclude?.entity_id ?? []);
        const target = { ...src.target, exclude: { ...(src.target.exclude ?? {}), entity_id: [...new Set([...left, entity])] } };
        // what a target series hands each entity (normalizeChartSources), minus where it sits
        const { target: _t, filter: _f, sort: _s, max_items: _m, name: _n, part_of: _p, feeds: _fe, ...rest } = src;
        const next = [...sources];
        next[sourceIndex] = { ...src, target };
        next.splice(sourceIndex + 1, 0, placed({ ...rest, entity }));
        this._updateConfig('sources', next);
    }

    /**
     * A choice from a board chip's menu: the same moves as dragging, plus rename and
     * delete for a box without a series.
     * @param {string} name - the box
     * @param {string} value - part_of:<box>, feeds:<box>, top, rename or delete
     * @param {(name: string, target: string|null, role: string|null) => void} place - the board's move
     * @private
     */
    async _onBoxMenu(name, value, place) {
        if (value === 'top') return place(name, null, null);
        const [role, ...rest] = value.split(':');
        if (role === 'part_of' || role === 'feeds') return place(name, rest.join(':'), role);
        if (value === 'rename') {
            const next = String(await showPromptDialog({ title: 'Rename box', message: 'A new name for the box. Everything part of it or feeding it follows.', label: 'Box name', value: name, confirmText: 'Rename' }) ?? '').trim();
            if (next && next !== name) this._changeSankeyBox(name, next);
        } else if (value === 'delete') {
            const ok = await showConfirmDeleteDialog({ title: 'Delete box', message: `Delete the box "${name}"? What was part of it or fed it moves to the top.` });
            if (ok) this._changeSankeyBox(name, null);
        }
    }

    /**
     * Rename a box without a series (its own entry and every part_of and feeds naming
     * it; _renameSankeyBox only repoints those), or delete it (next null: what pointed at it moves to
     * the top).
     * @param {string} name
     * @param {string|null} next
     * @private
     */
    _changeSankeyBox(name, next) {
        const swap = (/** @type {any} */ v) => (String(v ?? '').trim() === name ? (next ?? undefined) : v);
        const clean = (/** @type {Record<string, any>} */ o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
        const sources = (Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources : [])
            .map((src) => (src && typeof src === 'object' ? clean({ ...src, part_of: swap(src.part_of), feeds: swap(src.feeds) }) : src));
        const saved = Array.isArray(this._workingConfig.style?.sankey?.boxes) ? this._workingConfig.style.sankey.boxes : [];
        const boxes = saved
            .filter((b) => next !== null || String(b?.name ?? '').trim() !== name)
            .map((b) => clean({ ...b, name: String(b?.name ?? '').trim() === name ? next : b.name, part_of: swap(b.part_of), feeds: swap(b.feeds) }));
        this._updateConfig('sources', sources);
        this._updateConfig('style.sankey.boxes', boxes.length ? boxes : undefined);
    }

    /**
     * A series' "Arrange on the board": scroll to the board and outline the boxes of
     * that series for a moment.
     * @param {CustomEvent} e - detail: { sourceIndex }
     * @private
     */
    _locateOnBoard(e) {
        const i = e.detail?.sourceIndex;
        const board = this.shadowRoot?.querySelector('.sankey-board');
        if (!board) return;
        board.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        const chips = [...board.querySelectorAll(`.board-chip[data-source="${i}"]`)];
        chips.forEach((c) => c.classList.add('located'));
        setTimeout(() => chips.forEach((c) => c.classList.remove('located')), 1600);
    }

    /**
     * Sankey: the flows the series make now, as a tree (values from the
     * entities' current states), and what is wrong with the setup.
     * @returns {TemplateResult}
     * @private
     */
    _renderSankeyFlows() {
        const sources = Array.isArray(this._workingConfig.sources) ? this._workingConfig.sources : [];
        const states = this.hass?.states ?? {};
        // as the card draws them: a label or area source is one series per entity
        const series = this._sankeySeries();
        // the current state where there is one; 1 keeps a source with no value yet in the picture
        const now = series.map((s) => {
            const v = Number(states[s.entity]?.state);
            return s.statistics || s.datasource || !Number.isFinite(v) ? null : v;
        });
        const layout = sankeyFlows({ series, amounts: now.map((v) => (v === null ? 1 : Math.max(v, 0) || 0.0001)), style: this._workingConfig.style ?? {}, hass: this.hass });
        const { boxes, flows, warnings } = layout;
        const unitOf = (i) => series[i]?.unit ?? states[series[i]?.entity]?.attributes?.unit_of_measurement ?? '';
        const valueOf = (f) => {
            // a box without a series takes the unit of what flows out of it (or into it)
            const i = f.index ?? flows.find((g) => (g.from === f.to || g.to === f.to) && g.index !== undefined)?.index;
            if (f.index !== undefined && now[f.index] === null) return '';
            // the series' shared unit where a box has none of its own
            const unit = (i !== undefined ? unitOf(i) : '') || series.map((_, k) => unitOf(k)).find(Boolean) || '';
            return `${Math.round(f.value * 10) / 10} ${unit}`.trim();
        };
        // a tree from the left: supplies, then boxes without a parent
        const into = new Set(flows.map((f) => f.to));
        const roots = boxes.map((_, i) => i).filter((i) => !into.has(i) && flows.some((f) => f.from === i));
        const lines = [];
        // each box's flows once, where it is first reached (two supplies into one total
        // listed the whole tree twice, walkthrough 3)
        const listed = new Set();
        const walk = (b, depth) => {
            if (listed.has(b)) return;
            listed.add(b);
            for (const f of flows.filter((g) => g.from === b)) {
                lines.push({ depth, text: `${boxes[f.from].name} → ${boxes[f.to].name}`, value: valueOf(f), muted: f.kind === 'untracked' || f.kind === 'total' });
                walk(f.to, depth + 1);
            }
        };
        for (const r of roots) walk(r, 0);
        return html`
            <lcards-form-section header="2. How it flows" icon="mdi:source-branch" ?expanded=${true}
                description="Where each box goes: drag it, or tap it for a menu">
                ${renderInfoGuide({
                    header: 'How a sankey is built',
                    icon: 'mdi:source-branch',
                    // open while there is nothing to connect yet (walkthrough 3)
                    open: series.length < 2,
                    body: html`
                        ${SANKEY_DIAGRAM}
                        <p>Each series is a box as big as its value. A box can be <strong>part of</strong> another (a room in the house, a device in a room), or <strong>feed</strong> one (the grid or solar, flowing in from the left). What a box's parts don't account for shows as Untracked.</p>
                        <p>Drag a box into another to make it a part, onto <strong>Fed by</strong> to make it feed that box, or to <strong>Top level</strong>; or tap it for the same choices. <strong>New box</strong> adds a room or a floor without a series of its own.</p>
                        <div class="info-guide-links"><a href=${docsUrl(DOCS.chartSankey)} target="_blank" rel="noopener noreferrer">Sankey docs →</a></div>
                    `
                })}
                ${warnings.map((w) => html`<lcards-message type="warning">${w}</lcards-message>`)}
                ${sources.length ? this._renderSankeyBoard(series, now, layout) : html`<p class="hint">Add what to measure in step 1 first: a series per meter, or every power meter of an area or label.</p>`}
                ${lines.length ? html`
                    <lcards-form-section header="The flows as text" icon="mdi:format-list-text" nested outlined ?expanded=${false}
                        description="What the chart draws now, with today's values">
                        <div class="flow-list">
                            ${lines.map((l) => html`<div class="flow-line ${l.muted ? 'muted' : ''}" style="padding-left: calc(${l.depth} * var(--ha-space-4))">
                                <span>${l.text}</span><span class="flow-value">${l.value}</span>
                            </div>`)}
                        </div>
                    </lcards-form-section>
                ` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * A state band's "Shade when": some states (heat, active), or a range of its
     * value (a light's brightness above 50), written as range keys in states.
     * @param {Record<string, any>} band
     * @param {number} index
     * @param {(change: Record<string, any>) => void} patch
     * @returns {TemplateResult}
     * @private
     */
    _renderBandWhen(band, index, patch) {
        const states = Array.isArray(band.states) ? band.states : [];
        const range = states.find((k) => /^(above|below|at_least|at_most|between|between_exclusive):/.test(String(k)));
        const mode = this._bandModes.get(index) ?? (range ? 'range' : 'states');
        const [word = 'above', savedA = '', savedB = ''] = range ? String(range).split(':') : [];
        // a half-written range (Between with no To yet) is not saved: keep it as a draft
        const draft = this._bandDrafts.get(index);
        const op = draft?.op ?? (word.startsWith('between') ? 'between' : (word === 'at_least' ? 'above' : word === 'at_most' ? 'below' : word));
        const a = draft ? draft.a : savedA;
        const b = draft ? draft.b : savedB;
        const live = band.entity ? this.hass?.states?.[band.entity] : undefined;
        const now = band.attribute ? live?.attributes?.[band.attribute] : live?.state;
        const numeric = now !== undefined && now !== null && now !== '' && Number.isFinite(Number(now));
        const writeRange = (o, x, y) => {
            const key = o === 'between' ? (x !== '' && y !== '' ? `between:${x}:${y}` : null) : (x !== '' ? `${o}:${x}` : null);
            this._bandDrafts.set(index, { op: o, a: x, b: y });
            patch({ states: key ? [key] : undefined });
            this.requestUpdate();
        };
        return html`
            <ha-selector .required=${false} .hass=${this.hass} .label=${'Shade when'}
                .value=${mode}
                .helper=${numeric && mode === 'states' ? `Its value is a number (now ${now}): shade a range of it instead` : ''}
                .selector=${{ select: { mode: 'dropdown', options: [
                    { value: 'states', label: 'It is in one of these states' },
                    { value: 'range', label: 'Its value is in a range' }
                ] } }}
                @value-changed=${(e) => {
                    const v = e.detail.value;
                    if (!v || v === mode) return;
                    this._bandModes.set(index, v);
                    this._bandDrafts.delete(index);
                    patch({ states: undefined });
                    this.requestUpdate();
                }}>
            </ha-selector>
            ${mode === 'states' ? html`
                <ha-selector .required=${false} .hass=${this.hass} .label=${'States'} .value=${states.length ? states : ['active']}
                    .helper=${'Exact states (heat, playing) or active, inactive, unavailable. Default: active'}
                    .selector=${{ select: { multiple: true, custom_value: true, options: ['active', 'inactive', 'unavailable'] } }}
                    @value-changed=${(e) => {
                        const v = e.detail.value;
                        patch({ states: Array.isArray(v) && v.length && !(v.length === 1 && v[0] === 'active') ? v : undefined });
                    }}>
                </ha-selector>
            ` : html`
                <div class="band-range">
                    <ha-selector .required=${false} .hass=${this.hass} .label=${'When'} .value=${op}
                        .selector=${{ select: { mode: 'dropdown', options: [
                            { value: 'above', label: 'Above' }, { value: 'below', label: 'Below' }, { value: 'between', label: 'Between' }
                        ] } }}
                        @value-changed=${(e) => { if (e.detail.value) writeRange(e.detail.value, a, b); }}>
                    </ha-selector>
                    <ha-selector .required=${false} .hass=${this.hass} .label=${op === 'between' ? 'From' : 'Value'} .value=${a === '' ? undefined : Number(a)}
                        .selector=${{ number: { mode: 'box', step: 'any' } }}
                        @value-changed=${(e) => writeRange(op, e.detail.value ?? '', b)}>
                    </ha-selector>
                    ${op === 'between' ? html`<ha-selector .required=${false} .hass=${this.hass} .label=${'To'} .value=${b === '' ? undefined : Number(b)}
                        .selector=${{ number: { mode: 'box', step: 'any' } }}
                        @value-changed=${(e) => writeRange(op, a, e.detail.value ?? '')}>
                    </ha-selector>` : ''}
                </div>
            `}
        `;
    }

    /**
     * State bands (state_bands[]): an entity's states shaded behind the series.
     * Time charts only; the list is shown for every type with a note.
     * @returns {TemplateResult}
     * @private
     */
    _renderStateBands() {
        const bands = Array.isArray(this._workingConfig.state_bands) ? this._workingConfig.state_bands : [];
        const setBands = (next) => this._updateConfig('state_bands', next.length ? next : undefined);
        const patch = (index, change) => setBands(bands.map((b, i) => {
            if (i !== index) return b;
            const merged = { ...b, ...change };
            return Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== undefined && v !== '' && v !== null));
        }));
        return html`
            <lcards-form-section header="State bands" icon="mdi:texture-box"
                description="Shade the times an entity was in a state (a thermostat heating) behind the series"
                ?expanded=${bands.length > 0}>
                ${bands.map((band, index) => html`
                    <lcards-form-section header=${band.entity || (readsPlace(band) ? `Nights: ${this._placeName(band)}` : `Band ${index + 1}`)} icon="mdi:texture-box" nested outlined ?expanded=${true}>
                        ${this._renderBandPlace(band, 'The nights there are shaded, in the hours ahead too', (place) => setBands(bands.map((b, i) => (i !== index ? b : place ? { place, ...(b.opacity !== undefined && { opacity: b.opacity }) } : {}))), '(An entity\'s states)')}
                        ${readsPlace(band) ? nothing : html`<ha-selector .required=${false} .hass=${this.hass} .label=${'Entity'} .value=${band.entity ?? ''}
                            .selector=${{ entity: {} }}
                            @value-changed=${(e) => patch(index, { entity: e.detail.value })}>
                        </ha-selector>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${'Attribute'} .value=${band.attribute ?? ''}
                            .helper=${'Shade an attribute instead of the state, e.g. hvac_action'}
                            .selector=${{ attribute: { entity_id: band.entity, hide_attributes: UNRECORDED_ATTRIBUTES[String(band.entity ?? '').split('.')[0]] ?? [] } }}
                            @value-changed=${(e) => patch(index, { attribute: e.detail.value })}>
                        </ha-selector>
                        ${unrecordedAttributeProblem(band.entity, band.attribute)
                            ? html`<lcards-message type="warning">${unrecordedAttributeProblem(band.entity, band.attribute)}.</lcards-message>` : ''}
                        ${this._renderBandWhen(band, index, (change) => patch(index, change))}
                        <ha-selector .required=${false} .hass=${this.hass} .label=${'Minimum duration'} .value=${band.min_duration ?? ''}
                            .helper=${'Shorter states join the run before them, e.g. 30s, 5min'}
                            .selector=${{ text: {} }}
                            @value-changed=${(e) => patch(index, { min_duration: e.detail.value })}>
                        </ha-selector>`}
                        <label class="field-label">Colour</label>
                        <div class="hint">${readsPlace(band) ? 'Blank: the theme\'s grey' : 'Blank: the theme\'s state colours, as Home Assistant\'s history uses'}</div>
                        <lcards-color-picker .hass=${this.hass}
                            .value=${typeof band.color === 'string' ? band.color : ''}
                            @value-changed=${(e) => patch(index, { color: e.detail.value })}>
                        </lcards-color-picker>
                        ${band.color && typeof band.color === 'object' ? html`<div class="hint">A colour per state is set in YAML; picking one here replaces it.</div>` : ''}
                        <ha-selector .hass=${this.hass} .label=${'Opacity'} .required=${false} .value=${band.opacity ?? 0.2}
                            .selector=${{ number: { mode: 'slider', min: 0, max: 1, step: 0.05 } }}
                            @value-changed=${(e) => patch(index, { opacity: e.detail.value === 0.2 ? undefined : e.detail.value })}>
                        </ha-selector>
                        ${readsPlace(band) ? nothing : html`<ha-selector .required=${false} .hass=${this.hass} .label=${'Write the state on each band'} .value=${band.label ?? false}
                            .selector=${{ boolean: {} }}
                            @value-changed=${(e) => patch(index, { label: e.detail.value || undefined })}>
                        </ha-selector>`}
                        <ha-button variant="danger" appearance="plain" @click=${() => { this._bandModes.clear(); this._bandDrafts.clear(); setBands(bands.filter((_, i) => i !== index)); }}>
                            <ha-icon icon="mdi:delete" slot="start"></ha-icon>
                            Remove band
                        </ha-button>
                    </lcards-form-section>
                `)}
                <ha-button appearance="outlined" @click=${() => setBands([...bands, {}])}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add state band
                </ha-button>
            </lcards-form-section>
        `;
    }

    /** The places of LCARdS Config, read the first time a band is shown @returns {any[]} @private */
    _bandPlaces() {
        if (this._placesService === undefined) {
            this._placesService = null;
            window.lcards?.core?.placesService?.load().then(async (/** @type {any} */ service) => { await service?.load(); this._placesService = service; this.requestUpdate(); }, () => { /* no list: bands of entities and values */ });
        }
        return this._placesService?.places ?? [];
    }

    /** @param {any} band @returns {string} @private */
    _placeName(band) {
        return this._bandPlaces().find((p) => p.id === band.place)?.name ?? band.place ?? 'the selected place';
    }

    /**
     * What a band takes: something of its own, or a place of LCARdS Config.
     * @param {any} band @param {string} helper @param {(place: string) => void} pick @param {string} none
     * @private
     */
    _renderBandPlace(band, helper, pick, none) {
        const places = this._bandPlaces();
        if (!places.length && !readsPlace(band)) return nothing;
        const options = [{ value: '', label: none }, ...places.map((p) => ({ value: p.id, label: p.name }))];
        if (band.place && !options.some((o) => o.value === band.place)) options.push({ value: band.place, label: band.place });
        return html`
            <ha-selector .required=${false} .hass=${this.hass} .label=${'Place'} .value=${band.place ?? ''} .helper=${helper} data-band-place
                .selector=${{ select: { mode: 'dropdown', options } }}
                @value-changed=${(/** @type {CustomEvent} */ e) => { if ((e.detail.value ?? '') !== (band.place ?? '')) pick(e.detail.value ?? ''); }}>
            </ha-selector>
            ${band.place_key ? html`<div class="hint">Follows the console key ${band.place_key} (set in YAML).</div>` : nothing}`;
    }

    /**
     * Value bands (value_bands[]): ranges of values shaded behind the series.
     * @returns {TemplateResult}
     * @private
     */
    _renderValueBands() {
        const bands = Array.isArray(this._workingConfig.value_bands) ? this._workingConfig.value_bands : [];
        const setBands = (/** @type {any[]} */ next) => this._updateConfig('value_bands', next.length ? next : undefined);
        const patch = (/** @type {number} */ index, /** @type {Record<string, any>} */ change) => setBands(bands.map((b, i) => (i !== index ? b
            : Object.fromEntries(Object.entries({ ...b, ...change }).filter(([, v]) => v !== undefined && v !== '' && v !== null)))));
        const edge = (/** @type {number} */ index, /** @type {'min' | 'max'} */ key, /** @type {string} */ label) => html`
            <ha-selector .required=${false} .hass=${this.hass} .label=${label} .value=${bands[index][key]}
                .selector=${{ number: { mode: 'box', step: 'any' } }}
                @value-changed=${(/** @type {CustomEvent} */ e) => patch(index, { [key]: e.detail.value })}>
            </ha-selector>`;
        return html`
            <lcards-form-section header="Value bands" icon="mdi:arrow-expand-vertical" data-section="value-bands"
                description="Shade a range of values behind the series: a comfort zone, or a place's normal temperatures"
                ?expanded=${bands.length > 0}>
                ${bands.map((band, index) => html`
                    <lcards-form-section header=${band.label || (readsPlace(band) ? `Normals: ${this._placeName(band)}` : `Band ${index + 1}`)} icon="mdi:arrow-expand-vertical" nested outlined ?expanded=${true}>
                        ${this._renderBandPlace(band, 'Its normal low to high temperature, where its weather integration reports them', (place) => setBands(bands.map((b, i) => {
                            if (i !== index) return b;
                            const { min: _min, max: _max, place: _place, place_key: _key, ...look } = b;
                            return place ? { place, ...look } : { min: 0, max: 10, ...look };
                        })), '(Values of my own)')}
                        ${readsPlace(band) ? nothing : html`${edge(index, 'min', 'From')}${edge(index, 'max', 'To')}`}
                        <ha-selector .required=${false} .hass=${this.hass} .label=${'Label'} .value=${band.label ?? ''} .helper=${'Written at its right end, with its two values'}
                            .selector=${{ text: {} }}
                            @value-changed=${(/** @type {CustomEvent} */ e) => patch(index, { label: e.detail.value })}>
                        </ha-selector>
                        <label class="field-label">Colour</label>
                        <div class="hint">Blank: the theme's grey</div>
                        <lcards-color-picker .hass=${this.hass} .value=${band.color ?? ''}
                            @value-changed=${(/** @type {CustomEvent} */ e) => patch(index, { color: e.detail.value })}>
                        </lcards-color-picker>
                        <ha-selector .hass=${this.hass} .label=${'Opacity'} .required=${false} .value=${band.opacity ?? 0.2}
                            .selector=${{ number: { mode: 'slider', min: 0, max: 1, step: 0.05 } }}
                            @value-changed=${(/** @type {CustomEvent} */ e) => patch(index, { opacity: e.detail.value === 0.2 ? undefined : e.detail.value })}>
                        </ha-selector>
                        <ha-button variant="danger" appearance="plain" @click=${() => setBands(bands.filter((_, i) => i !== index))}>
                            <ha-icon icon="mdi:delete" slot="start"></ha-icon>
                            Remove band
                        </ha-button>
                    </lcards-form-section>
                `)}
                <ha-button appearance="outlined" data-action="add-value-band" @click=${() => setBands([...bands, { min: 0, max: 10 }])}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add value band
                </ha-button>
            </lcards-form-section>
        `;
    }

    /**
     * Render data source help documentation
     * @returns {TemplateResult}
     * @private
     */
    _renderDataSourceHelp() {
        return html`
            <lcards-form-section variant="guide" header="Help: where to start, sources and docs" icon="mdi:help-circle" ?expanded=${false} outlined>
                <div class="info-guide-body">
                    <h4>Where to start</h4>
                    <p>Pick a chart type below, then add a series for each sensor under Series (or one series for every entity of a label or area). The preview on the right draws as you go; Appearance, Elements and Theme style it.</p>

                    <h4>Entity history</h4>
                    <p>Plots an entity's recorded history for the chart's time span, then follows live changes.</p>

                    <h4>Entity long-term statistics</h4>
                    <p>Plots hourly, daily or monthly statistics (mean, min, max, sum, ...) for sensors with a state class. Best for long spans.</p>

                    <h4>Data source</h4>
                    <p>Plots a named data source, optionally one of its processor buffers (smoothing, rate, statistics, ...). Use "Manage data sources" to add one.</p>

                    <h4>Grouping</h4>
                    <p>Buckets points into fixed intervals. Range area, box plot and candlestick charts need min/max band, box plot values or open/high/low/close grouping.</p>

                    <div class="info-guide-links">
                        <a href=${docsUrl(DOCS.chartSeries)} target="_blank" rel="noopener noreferrer">Series and time →</a>
                        <a href=${docsUrl(DOCS.chartGrouping)} target="_blank" rel="noopener noreferrer">Grouping →</a>
                        <a href=${docsUrl(DOCS.chartStatistics)} target="_blank" rel="noopener noreferrer">Long-term statistics →</a>
                        <a href=${docsUrl(DOCS.datasources)} target="_blank" rel="noopener noreferrer">Data sources →</a>
                    </div>
                </div>
            </lcards-form-section>
        `;
    }

    /**
     * Close DataSource editor
     * @private
     */
    _closeDataSourceEditor() {
        this._showDataSourceEditor = false;
        this.requestUpdate();
        lcardsLog.debug('[ChartStudio] Closed inline DataSource editor');
    }

    /**
     * Handle series config changes from series-list-editor
     * @param {CustomEvent} event - config-changed event from series-list-editor
     * @private
     */
    _handleSeriesConfigChanged(event) {
        // Stop event from bubbling to parent editor
        event.stopPropagation();

        const updatedConfig = event.detail.config;

        // New object (not an in-place edit) so the series list sees a changed
        // `config` property and re-renders after add/remove.
        /** @type {any} */
        const next = { ...this._workingConfig };
        if (updatedConfig.sources !== undefined) {
            next.sources = updatedConfig.sources;
        }

        if (updatedConfig.data_sources !== undefined) {
            next.data_sources = { ...updatedConfig.data_sources };
        }
        this._workingConfig = next;

        lcardsLog.debug('[ChartStudio] Series configuration updated:',
            { seriesCount: this._workingConfig.sources?.length || 0,
              dataSourceCount: Object.keys(this._workingConfig.data_sources || {}).length });

        // Trigger preview update
        this._updatePreviewCard();
        this.requestUpdate();
    }

    /**
     * Get nested config value by dot-notation path
     * @private
     * @param {string} path - Dot-separated path (e.g., 'style.colors.series')
     * @returns {*} Value at path or undefined
     */
    _getNestedValue(path) {
        const parts = path.split('.');
        let value = this._workingConfig;
        for (const part of parts) {
            value = value?.[part];
            if (value === undefined) return undefined;
        }
        return value;
    }

    /**
     * Set nested config value by dot-notation path
     * @private
     * @param {string} path - Dot-separated path
     * @param {*} value - Value to set
     */
    _setNestedValue(path, value) {
        const parts = path.split('.');
        const lastPart = parts.pop();

        // New top-level object so child editors bound to the config re-render
        this._workingConfig = { ...this._workingConfig };

        let target = this._workingConfig;
        for (const part of parts) {
            if (!target[part]) {
                target[part] = {};
            }
            target = target[part];
        }

        // an empty value removes the key (a colour picker's (None) is ''): '' is no colour
        if (value === undefined || value === null || value === '') delete target[lastPart];
        else target[lastPart] = value;

        // Debug logging for color changes
        if (path.includes('colors')) {
            lcardsLog.debug(`[ChartStudio] Color config updated: ${path} =`, value);
        }

        // Re-render Lit template immediately so UI reflects the new value
        this.requestUpdate();

        // Debounced preview card rebuild
        this._schedulePreviewUpdate();
    }

    /**
     * Get schema by dot-notation path
     * Navigates nested schema structure for lcards-form-control
     * @private
     * @param {string} path - Dot-separated path (e.g., 'style.stroke.width')
     * @returns {Object} Schema object or fallback
     */
    _getSchemaByPath(path) {
        const parts = path.split('.');
        let schema = this._chartSchema;

        for (const part of parts) {
            if (schema.properties && schema.properties[part]) {
                schema = schema.properties[part];
            } else {
                // Fallback for missing schema paths
                return { type: 'string', 'x-ui-hints': { selector: { text: {} } } };
            }
        }

        return schema;
    }

    /**
     * Whether an option does anything on the chart type being edited.
     * @private
     * @param {string} path
     */
    _applies(path) {
        if (!optionApplies(path, this._workingConfig.chart_type, chartVariantOf(this._workingConfig))) return false;
        // x-ui-hints.when, read with this chart type's defaults (_getConfigValue); a check, not a field (true)
        if (!appliesAlong(path, (p) => this._getSchemaForPath(p, true), (p) => this._getConfigValue(p))) return false;
        // line, area, column, bar and scatter charts: line and marker options only when a series draws them
        const type = this._workingConfig.chart_type ?? 'line';
        if (!MIXED_TYPES.has(type)) return true;
        if (LINE_OPTIONS.has(path)) return this._drawsAny(['line', 'area']);
        if (MARKER_OPTIONS.has(path)) return this._drawsAny(['line', 'area', 'scatter']);
        if (BAR_OPTIONS.has(path)) return this._drawsAny(['bar', 'column']);
        return true;
    }

    /**
     * Whether any series draws as one of these kinds (its own type, else the chart's).
     * @private
     * @param {string[]} kinds
     */
    _drawsAny(kinds) {
        const type = this._workingConfig.chart_type ?? 'line';
        const sources = Array.isArray(this._workingConfig.sources) && this._workingConfig.sources.length ? this._workingConfig.sources : [{}];
        return sources.some((s) => kinds.includes(s?.type ?? type));
    }

    /**
     * Whether any of these options apply (a section with none is left out).
     * @private
     * @param {string[]} paths
     */
    _anyApplies(paths) {
        return paths.some((p) => this._applies(p));
    }

    /**
     * A form field, left out when its option does nothing on this chart type.
     * @private
     * @param {string} path
     * @param {Object} [options]
     */
    _field(path, options) {
        return this._applies(path) ? FormField.renderField(this, path, options) : '';
    }

    /**
     * Render single color picker using lcards-color-picker
     * @private
     * @param {string} path - Config path
     * @param {string} label - Field label
     * @returns {TemplateResult|string} '' when the option does nothing on this chart type
     */
    _renderSingleColorPicker(path, label, helper = '') {
        if (!this._applies(path)) return '';
        const value = this._getNestedValue(path) || '';

        // (a colour that follows an entity shows its panel; the picker takes a colour string)
        return renderFollowable(this, path, label, html`
            <div style="margin-bottom: 12px;">
                <label class="field-label">${label}</label>
                ${helper ? html`<div class="hint">${helper}</div>` : ''}
                <lcards-color-picker
                    .hass=${this.hass}
                    .value=${typeof value === 'string' ? value : ''}
                    @value-changed=${(e) => {
                        this._setNestedValue(path, e.detail.value);
                    }}>
                </lcards-color-picker>
            </div>
        `);
    }

    /**
     * Render color array editor using lcards-color-array
     * @private
     * @param {string} path - Config path
     * @param {string} label - Field label
     * @param {string} description - Optional description
     * @returns {TemplateResult|string} '' when the option does nothing on this chart type
     */
    _renderColorList(path, label, description = '') {
        if (!this._applies(path)) return '';
        const colors = this._getNestedValue(path) || [];

        return html`
            <lcards-color-list
                .hass=${this.hass}
                .colors=${colors}
                .label=${label}
                .description=${description}
                @colors-changed=${(e) => {
                    this._setNestedValue(path, e.detail.colors);
                }}>
            </lcards-color-list>
        `;
    }

    /**
     * Render gradient configuration (conditional)
     * @private
     * @returns {TemplateResult}
     */
    _renderGradientConfig() {
        const gradientType = this._getNestedValue('style.fill.gradient.type') || 'vertical';
        const shadeIntensity = this._getNestedValue('style.fill.gradient.shade_intensity') ?? 0.5;

        return html`
            <div class="gradient-config" style="padding-left: 16px; border-left: 2px solid var(--divider-color); margin-top: 16px;">
                <h4 style="margin: 0 0 12px 0;">Gradient Settings</h4>

                ${this._field('style.fill.gradient.type', {
                    label: 'Gradient Direction'
                })}

                ${this._field('style.fill.gradient.shade_intensity', {
                    label: 'Shade Intensity'
                })}

                ${this._field('style.fill.gradient.shade', { label: 'Shade' })}
                ${this._field('style.fill.gradient.opacity_from', { label: 'Start opacity' })}
                ${this._field('style.fill.gradient.opacity_to', { label: 'End opacity' })}
            </div>
        `;
    }

    /**
     * Render Appearance tab (merged Colors + Stroke & Fill)
     * @returns {TemplateResult}
     * @private
     */
    _renderAppearanceTab() {
        const fillType = this._getNestedValue('style.fill.type') || 'solid';

        return html`
            <lcards-message type="info">
                Colours are any LCARdS colour: a CSS variable (<code>var(--lcars-blue)</code>), a theme: token, alpha() or mix(), or hex and rgba; a list cycles through the series.
            </lcards-message>

            ${this._workingConfig.chart_type === 'rangeBar' ? html`
                <lcards-form-section
                    header="Timeline"
                    description="How the timeline's bars are laid out"
                    icon="mdi:chart-timeline"
                    ?expanded=${true}>
                    ${this._field('style.timeline.group_rows', { label: 'One row per name', helper: 'Series with the same name share a row' })}
                    ${this._field('style.timeline.show_labels', { label: 'Labels on the bars', helper: 'Write each bar\'s state on it' })}
                    ${this._field('style.data_labels.font_size', { label: 'Label size' })}
                </lcards-form-section>
            ` : ''}

            ${['pie', 'donut', 'polarArea'].includes(this._workingConfig.chart_type) ? html`
                <lcards-form-section
                    header="Slices"
                    description="The slices' corners and gaps, part of a circle, the donut's hole"
                    icon="mdi:chart-donut"
                    ?expanded=${true}>
                    ${this._renderRingShape('pie', [0, 360])}
                    ${this._ringShape('pie', [0, 360]) === 'custom' ? html`
                        ${this._field('style.pie.start_angle', { helper: 'Degrees clockwise from the top (0 is the top)' })}
                        ${this._field('style.pie.end_angle', { helper: 'Degrees clockwise from the top' })}
                    ` : ''}
                    ${this._field('style.pie.gap', { helper: 'Degrees between the slices (0: they touch)' })}
                    ${this._field('style.pie.border_radius')}
                    ${this._field('style.pie.hollow', { helper: 'The empty middle, in percent of the radius (default 60)' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'radialBar' ? html`
                <lcards-form-section
                    header="Gauges"
                    description="The arc, the rings and the value in the middle"
                    icon="mdi:gauge"
                    ?expanded=${true}>
                    ${this._renderRingShape()}
                    ${this._ringShape() === 'custom' ? html`
                        ${this._field('style.gauge.start_angle', { label: 'Start angle', helper: 'Degrees clockwise from the top (0 is the top)' })}
                        ${this._field('style.gauge.end_angle', { label: 'End angle', helper: 'Degrees clockwise from the top' })}
                    ` : ''}
                    ${this._field('style.gauge.hollow', { label: 'Hollow', helper: 'The empty middle, in percent of the radius (default 65)' })}
                    ${this._field('style.gauge.total', { label: 'Show the total', helper: 'The sum of all gauges in the centre (with two or more series)' })}
                    ${this._field('style.gauge.percent', { label: 'Values as percent', helper: 'Write each gauge\'s value as a percent of its range' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'gauge' ? html`
                <lcards-form-section
                    header="Dial"
                    description="The arc and the range of the needle gauge"
                    icon="mdi:gauge"
                    ?expanded=${true}>
                    <lcards-message type="info">Colour bands (red below 20, orange up to 80) are set on the series: Data tab, the series, Display, Colour: By value (bands).</lcards-message>
                    ${this._field('style.gauge.min', { label: 'Lowest value', helper: 'Default 0' })}
                    ${this._field('style.gauge.max', { label: 'Highest value', helper: 'Default 100' })}
                    ${this._field('style.gauge.start_angle', { label: 'Start angle', helper: 'Degrees clockwise from the top (default -135)' })}
                    ${this._field('style.gauge.end_angle', { label: 'End angle', helper: 'Degrees clockwise from the top (default 135)' })}
                    ${this._field('style.gauge.needle', { helper: 'None with a filled arc makes a ring gauge' })}
                    ${this._field('style.gauge.progress', { helper: 'Fill the arc up to the value, in the series\' colour (or the band the value is in)' })}
                    ${this._field('style.gauge.ticks', { helper: 'The ticks and numbers round the arc' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'barRace' ? html`
                <lcards-form-section
                    header="Bar race"
                    description="How many bars the ranking shows"
                    icon="mdi:podium"
                    ?expanded=${true}>
                    ${this._field('style.bar_race.max_items', { label: 'Most bars', helper: 'Show only the highest ones (default all)' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'sunburst' ? html`
                <lcards-form-section
                    header="Rings"
                    description="The rings from the middle out"
                    icon="mdi:chart-donut-variant"
                    ?expanded=${true}>
                    ${this._field('style.sunburst.levels', { label: 'Rings', helper: 'From each entity\'s place in Home Assistant (default: area). A series path overrides them' })}
                    ${this._field('style.sunburst.border_radius')}
                    ${this._field('style.sunburst.labels.rotate', { helper: 'Outward from the middle, round the ring, or level' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'treemap' ? html`
                <lcards-form-section
                    header="Rectangles"
                    description="The space between the rectangles and their corners"
                    icon="mdi:view-dashboard-variant"
                    ?expanded=${true}>
                    ${this._field('style.treemap.gap')}
                    ${this._field('style.treemap.border_radius')}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'sankey' ? this._renderSankeySettings() : ''}
            ${this._renderSplitSettings()}
            ${this._workingConfig.chart_type === 'polarBar' && chartVariantOf(this._workingConfig) === 'wind_rose' ? html`
                <lcards-form-section
                    header="Wind rose"
                    description="The compass directions, the speed ranges and calm"
                    icon="mdi:weather-windy"
                    ?expanded=${true}>
                    ${this._renderWindRoseFields()}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'radar' ? html`
                <lcards-form-section
                    header="Scale"
                    description="The values at the middle and at the rim, shared by every spoke"
                    icon="mdi:radar"
                    ?expanded=${true}>
                    ${this._field('style.radar.min', { label: 'Middle', helper: 'Default 0' })}
                    ${this._field('style.radar.max', { label: 'Rim', helper: 'Default: just above the highest value' })}
                    ${this._field('style.radar.shape', { helper: 'Circle: round rings, a sensor scope' })}
                    ${this._field('style.radar.bands', { helper: 'Shade every other ring, faintly' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'calendar' ? html`
                <lcards-form-section
                    header="Days"
                    description="How the days are laid out"
                    icon="mdi:calendar-month"
                    ?expanded=${true}>
                    ${this._field('style.calendar.orient', { helper: 'Weeks down suits a tall card' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'boxPlot' ? html`
                <lcards-form-section
                    header="Boxes"
                    description="The colour of the boxes"
                    icon="mdi:chart-box-outline"
                    ?expanded=${true}>
                    ${this._renderSingleColorPicker('style.box_plot.color', 'Box colour', 'Default: LCARS blue')}
                </lcards-form-section>
            ` : ''}

            ${CHART_3D_TYPES.has(this._workingConfig.chart_type) ? html`
                <lcards-form-section
                    header="3D"
                    description=${this._workingConfig.chart_type === 'scatter3D' ? 'The scene' : (this._workingConfig.chart_type === 'surface' ? 'The scene, its rows and the sheet' : 'The scene and its rows')}
                    icon="mdi:cube-outline"
                    ?expanded=${true}>
                    ${this._workingConfig.chart_type !== 'scatter3D' ? this._field('style.grid3d.rows', { label: 'Rows', helper: 'Days of the week combine every week in the window: a punch card' }) : ''}
                    ${this._field('style.grid3d.rotate', { label: 'Turn slowly by itself', helper: 'Not with reduced motion. Drag to turn it, ctrl and the wheel or a pinch to zoom' })}
                    ${this._field('style.grid3d.camera_distance', { label: 'Camera distance', helper: '1 is the usual distance. 0.7 fills more of a wide, low card, 2 is twice as far' })}
                    ${this._applies('style.grid3d.colors') ? this._renderColorList('style.grid3d.colors', 'Colours, low to high', 'Blank: blue, the series\' colour, red. For a skyline of one series, and a surface') : ''}
                    ${this._workingConfig.chart_type === 'surface' ? this._field('style.surface.wireframe', { label: 'Grid lines on the surface' }) : ''}
                </lcards-form-section>
            ` : ''}

            ${this._applies('style.heatmap.same_scale') ? html`
                <lcards-form-section header="Heatmap" description="How the rows are shaded" icon="mdi:grid" ?expanded=${true}>
                    ${this._field('style.heatmap.same_scale', { label: 'One scale for every row', helper: 'Compares rows of one unit with each other. Off: each row from its own lowest to its highest' })}
                </lcards-form-section>
            ` : ''}

            ${this._workingConfig.chart_type === 'candlestick' ? html`
                <lcards-form-section
                    header="Candles"
                    description="Rising and falling candle colours"
                    icon="mdi:chart-gantt"
                    ?expanded=${true}>
                    ${this._renderSingleColorPicker('style.colors.candlestick.up', 'Rising', 'Default: the theme\'s success colour')}
                    ${this._renderSingleColorPicker('style.colors.candlestick.down', 'Falling', 'Default: the theme\'s error colour')}
                </lcards-form-section>
            ` : ''}

            <!-- Series Colors (Primary) -->
            <lcards-form-section
                header="Series Colors"
                description="Primary colors for data series (array of colors)"
                icon="mdi:palette"
                ?expanded=${true}>

                ${this._renderColorList('style.colors.series', 'Series Colors', 'Colors for each data series - cycles through array')}
            </lcards-form-section>

            <!-- Stroke Configuration -->
            ${this._anyApplies(['style.stroke.width', 'style.stroke.curve', 'style.stroke.dash_array', 'style.colors.stroke']) ? html`
            <lcards-form-section
                header="Stroke Configuration"
                description="Line and border styling"
                icon="mdi:brush"
                ?expanded=${true}>

                ${this._field('style.stroke.width', {
                    label: 'Stroke Width',
                    helper: 'Line thickness in pixels (affects all series)'
                })}

                ${this._field('style.stroke.curve', {
                    label: 'Curve Type',
                    helper: 'Choose straight lines or smooth curves between data points'
                })}

                ${this._field('style.stroke.dash_array', {
                    label: 'Dash length',
                    helper: 'Dashed line pattern length (0 = solid line)'
                })}

                ${this._renderColorList('style.colors.stroke', 'Stroke Colors', 'Outline/line colors - cycles through array')}
            </lcards-form-section>
            ` : ''}

            <!-- Fill Configuration -->
            ${this._anyApplies(['style.fill.type', 'style.fill.opacity', 'style.colors.fill', 'style.bar.border_radius']) ? html`
            <lcards-form-section
                header="Fill Configuration"
                description="Area and background fill styling"
                icon="mdi:format-color-fill"
                ?expanded=${true}>

                ${this._field('style.fill.type', {
                    label: 'Fill Type'
                })}

                ${this._field('style.fill.opacity', {
                    label: 'Fill Opacity',
                    helper: `0 see-through to 1 solid (default here: ${optionDefault('style.fill.opacity', this._workingConfig)})`
                })}

                ${this._renderColorList('style.colors.fill', 'Fill Colors', 'Area fill colors - cycles through array')}

                ${fillType === 'gradient' ? this._renderGradientConfig() : ''}
                ${fillType === 'image' ? html`
                    <!-- the standard file picker: the LCARdS library, a path or URL, or the media browser -->
                    <lcards-asset-source-picker .hass=${this.hass}
                        .value=${this._getConfigValue('style.fill.image') ?? ''}
                        .label=${'Fill image'} .assetLabel=${'Built-in image'}
                        .assetTypes=${['image']}
                        .accept=${['image/*']}
                        .customHelper=${'A path or URL, such as /local/stripes.png; the picture is repeated'}
                        .mediaHelper=${'Pick an image from Home Assistant\'s media'}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); this._updateConfig('style.fill.image', e.detail.value || undefined); }}>
                    </lcards-asset-source-picker>
                ` : ''}
                ${this._field('style.bar.border_radius')}
                ${this._renderBarTrack()}
                ${this._renderSegmentFields()}
            </lcards-form-section>
            ` : ''}

            <!-- Background & Foreground (Single Colors) -->
            <lcards-form-section
                header="Background & Foreground"
                description="Base chart colors (single values)"
                icon="mdi:format-color-fill"
                ?expanded=${false}>

                <div style="display: grid; gap: 12px;">
                    ${this._renderSingleColorPicker('style.colors.background', 'Background', 'Chart background')}
                    ${this._renderSingleColorPicker('style.colors.foreground', 'Foreground', 'Text and labels')}
                    ${this._renderSingleColorPicker('style.colors.grid', 'Grid Lines', 'Grid line color')}
                </div>
            </lcards-form-section>

            <!-- Marker Colors (Collapsed by default) -->
            ${this._anyApplies(['style.colors.marker.fill', 'style.colors.marker.stroke']) ? html`
            <lcards-form-section
                header="Marker Colors"
                description="Data point marker styling (arrays)"
                icon="mdi:circle"
                ?expanded=${false}>

                ${this._renderColorList('style.colors.marker.fill', 'Marker Fill', 'Fill colors for markers')}
                ${this._renderColorList('style.colors.marker.stroke', 'Marker Stroke', 'Stroke colors for markers')}
            </lcards-form-section>
            ` : ''}

            <!-- Axis Colors (Collapsed) -->
            ${this._anyApplies(['style.colors.axis.x', 'style.colors.axis.y', 'style.colors.axis.border', 'style.colors.axis.ticks']) ? html`
            <lcards-form-section
                header="Axis Colors"
                description=${CARTESIAN_TYPES.has(this._workingConfig.chart_type ?? 'line') ? 'The X and Y axes' : 'The axes and their labels'}
                icon="mdi:axis-arrow"
                ?expanded=${false}>

                <div style="display: grid; gap: 12px;">
                    ${this._renderSingleColorPicker('style.colors.axis.x', 'X-Axis', 'X-axis color')}
                    ${this._renderSingleColorPicker('style.colors.axis.y', 'Y-Axis', 'Y-axis color')}
                    ${this._renderSingleColorPicker('style.colors.axis.border', 'Axis Lines', 'The axis lines (shown with Show X-Axis Border or Show Y-Axis Border)')}
                    ${this._renderSingleColorPicker('style.colors.axis.ticks', 'Axis Ticks', 'Tick mark color')}
                </div>
            </lcards-form-section>
            ` : ''}

            <!-- Legend Colors (Collapsed) -->
            ${this._anyApplies(['style.colors.legend.default', 'style.colors.legend.items']) ? html`
            <lcards-form-section
                header="Legend Colors"
                description="Legend text styling"
                icon="mdi:label"
                ?expanded=${false}>

                <div style="display: grid; gap: 12px;">
                    ${this._renderSingleColorPicker('style.colors.legend.default', 'Legend Text', 'Default legend text')}
                </div>
                ${this._renderColorList('style.colors.legend.items', 'Legend Items', 'Per-item legend colors (optional)')}
            </lcards-form-section>
            ` : ''}

            <!-- Data Label Colors (Collapsed) -->
            ${this._anyApplies(['style.colors.data_labels']) ? html`
            <lcards-form-section
                header="Data Label Colors"
                description="On-chart data label styling (array)"
                icon="mdi:label-variant"
                ?expanded=${false}>

                ${this._renderColorList('style.colors.data_labels', 'Data Label Colors', 'Colors for data point labels')}
            </lcards-form-section>
            ` : ''}
        `;
    }

    /**
     * Render Elements tab (merged Markers & Grid + Axes + Legend & Labels)
     * @returns {TemplateResult}
     * @private
     */
    _renderElementsTab() {
        const showGrid = this._getNestedValue('style.grid.show') ?? true;

        return html`
            <lcards-message type="info">
                What is drawn around the data: only what this chart type has is shown. The defaults suit most charts.
            </lcards-message>

            <!-- Markers Configuration -->
            ${this._anyApplies(['style.markers.size', 'style.markers.shape', 'style.markers.stroke.width', 'style.markers.live', 'style.markers.tracer.length']) ? html`
            <lcards-form-section
                header="Markers Configuration"
                description="Data point marker styling"
                icon="mdi:circle"
                ?expanded=${true}>

                ${this._field('style.markers.size', {
                    label: 'Marker Size',
                    helper: this._hasScatter() || this._workingConfig.chart_type === 'scatter3D'
                        ? 'Size of the dots (0 or blank uses 6)'
                        : this._workingConfig.chart_type === 'radar' ? 'Size of the points (0 draws small dots)' : 'Size of the points (0 hides them)'
                })}

                ${this._field('style.markers.shape', {
                    label: 'Marker Shape'
                })}

                ${this._field('style.markers.stroke.width', {
                    label: 'Marker Stroke Width',
                    helper: 'Border width around markers'
                })}

                ${this._field('style.markers.live', {
                    label: 'Live point',
                    helper: 'A rippling point on the newest value of each line, area and scatter series (a plain dot with reduced motion). It redraws the chart every frame while on screen'
                })}
                ${this._renderTracerFields()}
            </lcards-form-section>
            ` : ''}

            <!-- Grid Configuration -->
            ${this._anyApplies(['style.grid.show', 'style.grid.stroke_dash_array', 'style.grid.row_colors', 'style.grid.column_colors']) ? html`
            <lcards-form-section
                header="Grid Configuration"
                description="Background grid styling"
                icon="mdi:grid"
                ?expanded=${true}>

                ${this._field('style.grid.show', {
                    label: 'Show Grid'
                })}

                ${showGrid ? html`
                    ${this._field('style.grid.stroke_dash_array', { label: 'Dash length', helper: '0 draws solid lines' })}
                    ${this._renderColorList('style.grid.row_colors', 'Grid Row Colors', 'Alternating row background colors')}
                    ${this._renderColorList('style.grid.column_colors', 'Grid Column Colors', 'Alternating column background colors')}
                ` : ''}
            </lcards-form-section>
            ` : ''}

            <!-- X-Axis Configuration -->
            ${this._anyApplies(['style.xaxis.labels.show', 'style.xaxis.labels.rotate', 'style.xaxis.border.show', 'style.xaxis.ticks.show']) ? html`
            <lcards-form-section
                header=${({ bar: 'Category axis (left)', radar: 'Spoke names', barRace: 'Value labels' })[this._workingConfig.chart_type] ?? 'X-Axis Configuration'}
                description=${({ bar: 'The times or categories down the side', radar: 'The names at the end of each spoke', barRace: 'The values along the bottom' })[this._workingConfig.chart_type] ?? 'The axis along the bottom: times or categories'}
                icon="mdi:axis-x-arrow"
                ?expanded=${true}>

                ${this._field('style.xaxis.labels.show', {
                    label: 'Show X-Axis Labels',
                    helper: 'The times or categories along the X axis (the spoke names on a radar)'
                })}

                ${this._field('style.xaxis.labels.rotate', {
                    label: 'Label Rotation (degrees)',
                    helper: 'Rotate labels to prevent overlap (-90 for vertical)'
                })}

                ${this._field('style.xaxis.border.show', {
                    label: 'Show X-Axis Border'
                })}

                ${this._field('style.xaxis.ticks.show', {
                    label: 'Show X-Axis Ticks'
                })}
            </lcards-form-section>
            ` : ''}

            <!-- Y-Axis Configuration -->
            ${this._anyApplies(['style.yaxis.labels.show', 'style.yaxis.labels.width', 'style.yaxis.border.show', 'style.yaxis.ticks.show', 'style.yaxis.decimals']) ? html`
            <lcards-form-section
                header=${['rangeBar', 'heatmap', ...CARTESIAN_TYPES].includes(this._workingConfig.chart_type ?? 'line') ? (this._workingConfig.chart_type === 'bar' ? 'Value axis (bottom)' : 'Y-Axis Configuration') : 'Values'}
                description=${['rangeBar', 'heatmap', ...CARTESIAN_TYPES].includes(this._workingConfig.chart_type ?? 'line') ? 'The axis the values are measured on' : 'How the values are written'}
                icon="mdi:axis-y-arrow"
                ?expanded=${true}>

                ${this._field('style.yaxis.labels.show', {
                    label: 'Show Y-Axis Labels',
                    helper: 'The values along the Y axis'
                })}

                ${this._field('style.yaxis.labels.width', { label: 'Label width', helper: 'Room for the labels in px; longer ones are cut. Charts in one Sync group get the same width (default 60), so their plots line up' })}

                ${this._field('style.yaxis.show_range', { label: 'Write the scale\'s range', helper: 'Its lowest and highest value in the plot\'s top right corner, for a chart with its labels off' })}

                ${this._field('style.yaxis.border.show', {
                    label: 'Show Y-Axis Border'
                })}

                ${this._field('style.yaxis.ticks.show', {
                    label: 'Show Y-Axis Ticks'
                })}

                ${this._field('style.yaxis.decimals', {
                    label: 'Value Decimal Places',
                    helper: 'Round displayed values to N decimal places (applies to axis labels, tooltips, and data labels). Leave empty for full precision.'
                })}
            </lcards-form-section>
            ` : ''}

            ${this._anyApplies(['style.zero_line', 'style.thresholds']) ? this._renderReferenceLines() : ''}

            <!-- Legend Configuration -->
            ${this._anyApplies(['style.legend.show']) ? html`
            <lcards-form-section
                header="Legend Configuration"
                description="Chart legend positioning and styling"
                icon="mdi:label-multiple"
                ?expanded=${true}>

                ${this._field('style.legend.show', this._workingConfig.chart_type === 'calendar'
                    ? { label: 'Show the colour scale', helper: 'The scale under the days, from the lowest value to the highest' }
                    : {
                        label: 'Show Legend',
                        helper: `The series' names and colours (${optionDefault('style.legend.show', this._workingConfig) ? 'on' : 'off'} by default here)`
                    })}

                ${this._field('style.legend.position', {
                    label: 'Legend Position'
                })}

                ${this._field('style.legend.align', {
                    label: 'Horizontal Alignment'
                })}

                ${this._field('style.legend.show_icon', { label: 'Mark beside each name', helper: 'Off: the names alone, each in its series\' colour, as a title' })}
                ${this._field('style.legend.font_size', { label: 'Font size', helper: 'Default: the chart\'s font size plus 2' })}
                ${this._field('style.legend.text_transform', { label: 'Text transform', helper: 'The case the names are written in; a series keeps its own name in the tooltip' })}
            </lcards-form-section>
            ` : ''}

            <!-- Data Labels Configuration -->
            ${this._anyApplies(['style.data_labels.show', 'style.data_labels.end']) ? html`
            <lcards-form-section
                header="Data Labels"
                description="Labels displayed on data points"
                icon="mdi:label-variant"
                ?expanded=${false}>

                ${this._field('style.data_labels.show', {
                    label: 'Show Data Labels',
                    helper: 'Write each value on the chart (a slice\'s percentage on pies); can be cluttered with many points'
                })}

                ${this._field('style.data_labels.end', {
                    label: 'Name and value at the end of each line',
                    helper: 'Each line\'s name and newest value where it ends, in its colour'
                })}

                ${this._field('style.data_labels.offset_y', {
                    label: 'Vertical Offset'
                })}

                ${this._field('style.data_labels.font_size', { label: 'Font size' })}
            </lcards-form-section>
            ` : ''}

            <!-- Tooltip Configuration -->
            <lcards-form-section
                header="Tooltip Configuration"
                description="Interactive tooltip settings"
                icon="mdi:tooltip-text"
                ?expanded=${false}>

                ${this._field('style.display.tooltip.show', {
                    label: 'Show Tooltip'
                })}

                ${this._getNestedValue('style.display.tooltip.show') !== false ? html`
                    ${this._field('style.display.tooltip.theme', {
                        label: 'Tooltip Theme',
                        helper: 'Default: follows the Theme Mode (dark)'
                    })}
                ` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * A new threshold's value: the first series' current value, rounded (0 would
     * stretch the axis to zero on most charts).
     * @private
     * @returns {number}
     */
    _firstValue() {
        const entity = (this._workingConfig.sources ?? [])[0]?.entity;
        const v = Number(this.hass?.states?.[entity]?.state);
        return Number.isFinite(v) ? Math.round(v) : 0;
    }

    /**
     * Reference lines: the zero line and thresholds (style.thresholds[]).
     * @returns {TemplateResult}
     * @private
     */
    _renderReferenceLines() {
        const lines = Array.isArray(this._workingConfig.style?.thresholds) ? this._workingConfig.style.thresholds : [];
        const setLines = (next) => this._updateConfig('style.thresholds', next.length ? next : undefined);
        const patchLine = (index, patch) => setLines(lines.map((line, i) => {
            if (i !== index) return line;
            const merged = { ...line, ...patch };
            return Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== undefined && v !== '' && v !== null));
        }));

        return html`
            <lcards-form-section
                header="Reference lines"
                description="Horizontal lines at fixed values: a zero line and thresholds"
                icon="mdi:format-horizontal-align-center"
                ?expanded=${lines.length > 0 || !!this._workingConfig.style?.zero_line}>

                ${this._field('style.zero_line', { label: 'Line at zero' })}
                ${this._workingConfig.style?.zero_line ? this._renderSingleColorPicker('style.zero_line_color', 'Zero line colour', 'Default: grey') : ''}

                <h4>Thresholds</h4>
                ${lines.length === 0 ? html`
                    <p class="hint">A line at a value, such as a high or low limit, with an optional label.</p>
                ` : lines.map((line, index) => html`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${'Value'} .required=${false} .value=${line.value}
                            .selector=${{ number: { mode: 'box', step: 'any' } }}
                            @value-changed=${(e) => patchLine(index, { value: e.detail.value ?? 0 })}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${'Label'} .required=${false} .value=${line.label ?? ''}
                            .selector=${{ text: {} }}
                            @value-changed=${(e) => patchLine(index, { label: e.detail.value })}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${'Width'} .required=${false} .value=${line.width}
                            .selector=${{ number: { mode: 'box', min: 0, max: 10, step: 1 } }}
                            @value-changed=${(e) => patchLine(index, { width: e.detail.value })}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${'Opacity'} .required=${false} .value=${line.opacity}
                            .selector=${{ number: { mode: 'box', min: 0, max: 1, step: 0.1 } }}
                            @value-changed=${(e) => patchLine(index, { opacity: e.detail.value })}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${'Dashed'} .value=${line.dash ?? false}
                                .selector=${{ boolean: {} }}
                                @value-changed=${(e) => patchLine(index, { dash: e.detail.value || undefined })}>
                            </ha-selector>
                            <ha-icon-button .label=${'Remove line'}
                                @click=${() => setLines(lines.filter((_, i) => i !== index))}>
                                <ha-icon icon="mdi:delete"></ha-icon>
                            </ha-icon-button>
                        </div>
                        <div class="axis-colour">
                            <label class="field-label">Line colour</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${line.color ?? ''}
                                .showPreview=${false}
                                @value-changed=${(e) => patchLine(index, { color: e.detail.value })}>
                            </lcards-color-picker>
                        </div>
                    </div>
                `)}
                <ha-button appearance="outlined"
                    @click=${() => setLines([...lines, { value: this._firstValue() }])}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add threshold
                </ha-button>
            </lcards-form-section>
        `;
    }

    /**
     * Render Effects tab (renamed from Animation)
     * @returns {TemplateResult}
     * @private
     */
    _renderEffectsTab() {
        // Delegate to existing animation tab renderer
        return this._renderAnimationTab();
    }

    _renderThemeTab() {
        const monochromeEnabled = this._getNestedValue('style.theme.monochrome.enabled') ?? false;

        return html`
            <!-- Theme Mode -->
            <lcards-form-section
                header="Theme Mode"
                description="Text and tooltip colours for a dark or a light background"
                icon="mdi:theme-light-dark"
                ?expanded=${true}>

                <lcards-message type="info">
                    Light makes the default text dark and the tooltip light, for a chart on a light background. It doesn't change the background or series colours: set those in Appearance.
                </lcards-message>

                ${this._field('style.theme.mode', {
                    label: 'Theme Mode',
                    helper: 'Dark (default): light text; light: dark text'
                })}
            </lcards-form-section>



            <!-- Monochrome Mode -->
            ${this._anyApplies(['style.theme.monochrome.enabled']) ? html`
            <lcards-form-section
                header="Monochrome Mode"
                description="Single color with shade variations"
                icon="mdi:invert-colors"
                ?expanded=${false}>

                ${this._field('style.theme.monochrome.enabled', {
                    label: 'Enable Monochrome'
                })}

                ${monochromeEnabled ? html`
                    ${renderFollowable(this, 'style.theme.monochrome.color', 'Monochrome colour', html`<lcards-color-picker
                        .hass=${this.hass}
                        .value=${this._getNestedValue('style.theme.monochrome.color') || ''}
                        @value-changed=${(e) => this._setNestedValue('style.theme.monochrome.color', e.detail.value)}>
                    </lcards-color-picker>`)}

                    ${this._field('style.theme.monochrome.shade_to', {
                        label: 'Shade Direction'
                    })}

                    ${this._field('style.theme.monochrome.shade_intensity', {
                        label: 'Shade Intensity'
                    })}
                ` : ''}
            </lcards-form-section>
            ` : ''}
        `;
    }

    _renderAnimationTab() {
        return html`
            <lcards-form-section
                header="Animation Configuration"
                description="Chart animation and transitions"
                icon="mdi:animation"
                ?expanded=${true}>

                ${this._field('style.animation.preset', {
                    label: 'Animation Preset'
                })}

                ${this._field('style.animation.value_tween.enabled', {
                    label: 'Animate live updates'
                })}

                ${this._getNestedValue('style.animation.value_tween.enabled') === true ? this._field('style.animation.value_tween.duration', {
                    label: 'Update duration'
                }) : ''}

                ${renderInfoGuide({
                    header: 'Animation presets',
                    body: html`
                        <ul>
                            <li><strong>lcars_standard</strong>: balanced speed and smoothness.</li>
                            <li><strong>lcars_dramatic</strong>: slower, more cinematic.</li>
                            <li><strong>lcars_minimal</strong>: fast, subtle transitions.</li>
                            <li><strong>lcars_realtime</strong>: no entrance animation and quick updates, for live data.</li>
                            <li><strong>lcars_alert</strong>: quick and attention-grabbing, for alert displays.</li>
                            <li><strong>none</strong>: no animations at all.</li>
                        </ul>
                        <p>New data from the chart's sources draws at once, so a live chart keeps up with its sensor. <strong>Animate live updates</strong> glides each update instead (gauges, dials and bar races always do).</p>
                    `,
                })}
            </lcards-form-section>
        `;
    }

    _renderAdvancedTab() {
        return html`
            <!-- Formatters -->
            ${this._anyApplies(['style.formatters.xaxis_label', 'style.formatters.yaxis_label', 'style.formatters.tooltip']) ? html`
            <lcards-form-section
                header="Formatters"
                description="Custom label and tooltip formatting"
                icon="mdi:code-braces"
                ?expanded=${false}>

                ${this._field('style.formatters.xaxis_label', {
                    label: 'X-Axis Label Format',
                    helper: 'A date format such as HH:mm or MMM DD; {value} puts the raw value into text (on a numeric X axis)'
                })}

                ${this._field('style.formatters.yaxis_label', {
                    label: 'Y-Axis Label Format'
                })}

                ${this._field('style.formatters.tooltip', {
                    label: 'Tooltip Format',
                    helper: "Template: '{x|MMM DD}: {y}°C'"
                })}
            </lcards-form-section>
            ` : ''}

            <!-- Typography -->
            <lcards-form-section
                header="Typography"
                description="Font family and size"
                icon="mdi:format-text"
                ?expanded=${false}>

                ${this._field('style.typography.font_family', {
                    label: 'Font Family',
                    helper: 'Default: the theme\'s LCARS font'
                })}

                ${this._field('style.typography.font_size', {
                    label: 'Font Size'
                })}
            </lcards-form-section>

            <!-- Display Options -->
            <lcards-form-section
                header="Display Options"
                description=${this._applies('style.display.toolbar') ? 'The toolbar, the zoom slider and how the chart is drawn' : 'How the chart is drawn'}
                icon="mdi:eye"
                ?expanded=${false}>

                ${this._field('style.display.toolbar', {
                    label: 'Show Toolbar',
                    helper: 'Zoom, back, reset zoom and save as image (only save as image on a horizontal bar chart)'
                })}

                ${this._field('style.display.zoom_slider')}

                ${this._field('style.renderer')}
            </lcards-form-section>

            <!-- Raw ECharts options -->
            <lcards-form-section
                header="Raw ECharts options"
                description="Apache ECharts options merged over everything above"
                icon="mdi:code-json"
                ?expanded=${false}>

                <lcards-message type="warning">
                    These options are passed to Apache ECharts as they are and win over every setting above.
                </lcards-message>

                <ha-yaml-editor
                    .hass=${this.hass}
                    .value=${this._getNestedValue('style.echarts_options') || {}}
                    .label=${"echarts_options (YAML)"}
                    @value-changed=${(e) => this._setNestedValue('style.echarts_options', e.detail.value)}>
                </ha-yaml-editor>

                <lcards-message type="info">
                    <strong>Example:</strong>
                    <pre style="background: var(--secondary-background-color); padding: var(--ha-space-2); border-radius: var(--ha-border-radius-sm); overflow-x: auto;">
yAxis:
  min: 0
  max: 100
                    </pre>
                </lcards-message>
            </lcards-form-section>
        `;
    }

    render() {
        return html`
            <ha-dialog
                open
                @closed=${this._onDialogClosed}
                flexcontent
                header-title="Chart Studio">

                <div class="dialog-content">
                    <!-- Split Layout: Config (40%) | Preview (60%) -->
                    <div class="studio-layout">
                        <!-- Left Panel: Config -->
                        <div class="config-panel">
                            <!-- Tab Navigation -->
                            ${this._renderTabNavigation()}

                            <!-- Tab Content Wrapper (scrollable) -->
                            <div class="tab-content">
                                ${this._renderTabContent()}
                            </div>
                        </div>

                        <!-- Right Panel: Live Preview -->
                        <div class="preview-panel">
                            <!-- Preview Toolbar -->
                            <div class="canvas-toolbar">
                                <div class="canvas-toolbar-buttons">
                                    <ha-icon-button
                                        .label=${'Refresh preview'}
                                        @click=${() => this._updatePreviewCard()}>
                                        <ha-icon icon="mdi:refresh"></ha-icon>
                                    </ha-icon-button>
                                </div>
                            </div>

                            <!-- Live Preview Container -->
                            <div class="preview-container">
                                <div class="preview-mount" ${ref(this._previewRef)}></div>

                                ${this._previewError ? html`
                                    <div class="preview-state preview-error">
                                        <ha-icon icon="mdi:alert-circle"></ha-icon>
                                        <div class="preview-state-title">Chart error</div>
                                        <div>${this._previewError}</div>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>

                    <!-- Data sources: the Main Engineering tab, in its own dialog -->
                    ${this._showDataSourceEditor ? html`
                        <ha-dialog
                            open
                            class="datasources-dialog"
                            header-title="Data sources"
                            @closed=${(/** @type {Event} */ e) => { e.stopPropagation(); if (e.target === e.currentTarget) this._closeDataSourceEditor(); }}>
                            <lcards-datasource-editor-tab
                                .editor=${this._dataSourceHost}
                                .hass=${this.hass}>
                            </lcards-datasource-editor-tab>
                            <ha-dialog-footer slot="footer">
                                <ha-button slot="primaryAction" data-dialog="close">Close</ha-button>
                            </ha-dialog-footer>
                        </ha-dialog>
                    ` : ''}
                </div>

                <!-- Dialog Actions -->
                <ha-dialog-footer slot="footer">
                    <div slot="secondaryAction" class="footer-start">
                        <ha-button appearance="plain" @click=${() => window.open(docsUrl(this._tabDocs()), '_blank', 'noopener')}>
                            <ha-icon icon="mdi:book-open-variant" slot="start"></ha-icon>
                            Documentation
                        </ha-button>
                    </div>
                    <ha-button slot="secondaryAction"
                        appearance="plain"
                        @click=${this._handleCancel}>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction"
                        variant="brand"
                        @click=${this._handleSave}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `;
    }
}

// Register custom element
if (!customElements.get('lcards-chart-studio-dialog')) customElements.define('lcards-chart-studio-dialog', LCARdSChartStudioDialog);
