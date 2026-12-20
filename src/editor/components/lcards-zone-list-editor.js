/**
 * @fileoverview LCARdS Zone List Editor
 *
 * Visual editor for config.zones — custom/override named zones.
 * Each zone defines a named rectangular area (x, y, width, height) in the
 * card's SVG coordinate space.  Text fields route to a zone by name using the
 * `zone:` key.  A zone defined here can either create a brand-new named area
 * or override the bounds of an auto-calculated card zone (e.g. 'body').
 *
 * Supports both pixel (px) and percentage (%) dimensions per zone.
 * Percent values are resolved at render time against the card's pixel dimensions.
 *
 * Usage:
 * ```html
 * <lcards-zone-list-editor
 *   .zones=${this.config.zones}
 *   @zones-changed=${this._handleZonesChanged}>
 * </lcards-zone-list-editor>
 * ```
 *
 * Config format emitted via zones-changed:
 * ```yaml
 * zones:
 *   sidebar:
 *     x: 0
 *     y: 0
 *     width: 80
 *     height_percent: 100    # mix px + percent is supported
 *   value_area:
 *     x_percent: 30
 *     y_percent: 20
 *     width_percent: 70
 *     height_percent: 60
 * ```
 *
 * @fires zones-changed - { detail: { value: Object } } updated zones config object
 */

import { LitElement, html, css, nothing } from 'lit';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { editorWidgetStyles } from './editors/editor-widget-styles.js';
import { renderFollowFor, isMapRangeValue } from './shared/follow-entity-field.js';

export class LCARdSZoneListEditor extends LitElement {

    static get properties() {
        return {
            zones: { type: Object },
            /** for the "follows an entity" panel's entity picker */
            hass: { attribute: false },
            /** the card's own entity: what an empty Entity field in the panel means */
            cardEntity: { attribute: false },
            /** whether the card's zone bounds can follow an entity (its schema says so) */
            canFollow: { type: Boolean, attribute: false },
            _expandedIndex: { type: Number, state: true },
        };
    }

    constructor() {
        super();
        this.zones = {};
        this.hass = null;
        this.cardEntity = null;
        this.canFollow = false;
        /** the number each bound held before it was linked here: unlink puts it back (`<zone>.<bound>`) */
        this._plain = new Map();
        this._expandedIndex = null;
        lcardsLog.debug('[ZoneListEditor] Initialized');
    }

    static get styles() {
        return [
            editorWidgetStyles,
            css`
                :host {
                    display: block;
                }

                .zone-editor {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .empty-state {
                    text-align: center;
                    padding: 24px 16px;
                    color: var(--secondary-text-color);
                    border: 1px dashed var(--divider-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                }

                .empty-state-title {
                    font-weight: var(--ha-font-weight-medium);
                    margin-bottom: 8px;
                }

                .empty-state-desc {
                    font-size: var(--ha-font-size-m);
                    line-height: 1.5;
                }

                .unit-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 16px;
                }

                .unit-row span {
                    font-size: var(--ha-font-size-m);
                    font-weight: var(--ha-font-weight-medium);
                    color: var(--secondary-text-color);
                    white-space: nowrap;
                }

                .unit-select {
                    flex: 1;
                }

                .dim-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 12px;
                    margin-bottom: 16px;
                }

                /* a bound that follows an entity: its panel takes the row */
                .dim-grid lcards-form-section {
                    grid-column: 1 / -1;
                }

                .help-text {
                    font-size: var(--ha-font-size-s);
                    color: var(--secondary-text-color);
                    line-height: 1.5;
                    padding: 10px 12px;
                    background: var(--secondary-background-color);
                    border-radius: 6px;
                    margin-top: 8px;
                }

                .help-text code {
                    font-family: monospace;
                    background: var(--code-editor-background-color, rgba(0,0,0,0.1));
                    padding: 1px 4px;
                    border-radius: 3px;
                }
            `
        ];
    }

    // ──────────────────────────────────────────────────────────────
    // Data helpers
    // ──────────────────────────────────────────────────────────────

    /** Convert config object → ordered array for rendering */
    _toArray() {
        if (!this.zones || typeof this.zones !== 'object') return [];
        return Object.entries(this.zones).map(([name, def]) => ({ name, ...(def || {}) }));
    }

    /** Convert array back → config object (preserves order) */
    _toConfig(arr) {
        const out = {};
        for (const { name, ...rest } of arr) {
            if (name) out[name] = rest;
        }
        return out;
    }

    _emit(arr) {
        this.dispatchEvent(new CustomEvent('zones-changed', {
            detail: { value: this._toConfig(arr) },
            bubbles: true,
            composed: true
        }));
    }

    /** Detect whether a zone def uses percent mode for any axis */
    _isPercent(zone) {
        return zone.x_percent != null || zone.y_percent != null ||
               zone.width_percent != null || zone.height_percent != null;
    }

    /** Build a subtitle string summarising bounds for the collapsed header */
    _subtitle(zone) {
        // (a bound that follows an entity has no one number to show)
        const of = (/** @type {any} */ v, /** @type {string} */ unit) => (v == null ? '?' : typeof v === 'object' ? 'follows' : `${v}${unit}`);
        if (this._isPercent(zone)) {
            return `x:${of(zone.x_percent, '%')} y:${of(zone.y_percent, '%')} w:${of(zone.width_percent, '%')} h:${of(zone.height_percent, '%')}`;
        }
        return `x:${of(zone.x, 'px')} y:${of(zone.y, 'px')} w:${of(zone.width, 'px')} h:${of(zone.height, 'px')}`;
    }

    /**
     * A bound's number field, with the link button beside it, or its panel while it follows an entity.
     * @param {any} zone @param {number} index @param {string} key - x, y, width, height or their _percent form
     * @param {string} label @param {number} shown - the value the field shows while the bound is unset
     */
    _renderBound(zone, index, key, label, shown) {
        const percent = key.endsWith('_percent');
        const value = zone[key];
        const field = html`
            <ha-selector
                .selector=${percent ? { number: { min: 0, max: 100, step: 0.1, mode: 'box', unit_of_measurement: '%' } } : { number: { min: 0, step: 1, mode: 'box', unit_of_measurement: 'px' } }}
                .value=${typeof value === 'number' ? value : shown}
                .label=${label}
                @value-changed=${(/** @type {CustomEvent} */ e) => this._updateField(index, key, e.detail.value)}>
            </ha-selector>`;
        if (!this.canFollow) return field;
        const id = `zones.${zone.name}.${key}`;
        const memo = `${zone.name}.${key}`;
        return renderFollowFor(id, label, value, {
            kind: 'number', hass: this.hass, cardEntity: this.cardEntity ?? undefined, smooth: true, onOff: true,
            low: 0, high: percent ? 100 : undefined,
            write: (v) => {
                if (isMapRangeValue(v) && !isMapRangeValue(value)) this._plain.set(memo, value);
                this._updateField(index, key, v);
            },
            // a zone needs every bound: back to the number it had, else the top of its range
            unlink: () => {
                const top = value?.map_range?.output?.[1];
                const back = this._plain.get(memo) ?? (typeof top === 'number' ? top : shown);
                this._plain.delete(memo);
                this._updateField(index, key, back);
            },
        }, field);
    }

    // ──────────────────────────────────────────────────────────────
    // Mutation helpers
    // ──────────────────────────────────────────────────────────────

    _addZone() {
        const arr = this._toArray();
        let n = arr.length + 1;
        while (arr.some(z => z.name === `zone_${n}`)) n++;
        arr.push({ name: `zone_${n}`, x: 0, y: 0, width: 100, height: 50 });
        this._expandedIndex = arr.length - 1;
        this._emit(arr);
    }

    _deleteZone(e, index) {
        e.stopPropagation();
        const arr = this._toArray();
        arr.splice(index, 1);
        if (this._expandedIndex >= arr.length) this._expandedIndex = null;
        this._emit(arr);
    }

    _moveZone(e, index, dir) {
        e.stopPropagation();
        const arr = this._toArray();
        const target = index + dir;
        if (target < 0 || target >= arr.length) return;
        [arr[index], arr[target]] = [arr[target], arr[index]];
        this._expandedIndex = target;
        this._emit(arr);
    }

    _updateField(index, field, value) {
        const arr = this._toArray();
        arr[index] = { ...arr[index], [field]: value };
        this._emit(arr);
    }

    _rename(index, newName) {
        const arr = this._toArray();
        arr[index] = { ...arr[index], name: newName };
        this._emit(arr);
    }

    /**
     * Switch a zone between px and percent unit mode.
     * Converts existing values proportionally if possible (assume 500px card as an
     * approximation when the actual card size is unknown to the editor component).
     */
    _toggleUnits(index, usePercent) {
        const arr = this._toArray();
        const z = arr[index];
        // a bound that follows an entity is carried across as it is (its range is the user's to adjust)
        const follows = (/** @type {any} */ v) => v !== null && typeof v === 'object';
        const px = (/** @type {any} */ v, /** @type {any} */ pct, /** @type {number} */ fallback) => (follows(v) ? v : v ?? (follows(pct) ? pct : pct != null ? Math.round(pct * 5) : fallback));
        const pc = (/** @type {any} */ v, /** @type {any} */ pxv, /** @type {number} */ fallback) => (follows(v) ? v : v ?? (follows(pxv) ? pxv : pxv != null ? parseFloat((pxv / 5).toFixed(1)) : fallback));
        if (usePercent) {
            // Strip px fields, initialise percent fields from existing px (÷500 heuristic)
            // or keep existing percent values if already present.
            arr[index] = {
                name: z.name,
                x_percent:      pc(z.x_percent, z.x, 0),
                y_percent:      pc(z.y_percent, z.y, 0),
                width_percent:  pc(z.width_percent, z.width, 50),
                height_percent: pc(z.height_percent, z.height, 100),
            };
        } else {
            // Strip percent fields, seed px from existing px or percent (×5 heuristic).
            arr[index] = {
                name: z.name,
                x:      px(z.x, z.x_percent, 0),
                y:      px(z.y, z.y_percent, 0),
                width:  px(z.width, z.width_percent, 100),
                height: px(z.height, z.height_percent, 50),
            };
        }
        this._emit(arr);
    }

    // ──────────────────────────────────────────────────────────────
    // Render
    // ──────────────────────────────────────────────────────────────

    render() {
        const arr = this._toArray();
        return html`
            <div class="zone-editor">

                <ha-button class="add-button" @click=${this._addZone}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Zone
                </ha-button>

                ${arr.length === 0 ? this._renderEmptyState() : html`
                    <div class="editor-list">
                        ${arr.map((zone, i) => this._renderItem(zone, i, arr.length))}
                    </div>
                `}

            </div>
        `;
    }

    _renderEmptyState() {
        return html`
            <div class="empty-state">
                <div class="empty-state-title">No custom zones defined</div>
                <div class="empty-state-desc">
                    Custom zones let you define named rectangular areas that text fields
                    can target via <code>zone:</code>. They can override auto-calculated
                    card zones (e.g. <code>body</code>) or add entirely new ones.
                </div>
            </div>
        `;
    }

    _renderItem(zone, index, total) {
        const isExpanded = this._expandedIndex === index;
        const usePercent = this._isPercent(zone);

        return html`
            <div class="editor-item">

                <div class="editor-item-header"
                     @click=${() => { this._expandedIndex = isExpanded ? null : index; this.requestUpdate(); }}>

                    <ha-icon class="editor-item-icon" icon="mdi:vector-rectangle"></ha-icon>

                    <div class="editor-item-info">
                        <div class="editor-item-title">${zone.name || '(unnamed)'}</div>
                        <div class="editor-item-subtitle">${this._subtitle(zone)}</div>
                    </div>

                    <div class="editor-item-actions">
                        <ha-icon-button
                            .label=${'Move Up'}
                            .disabled=${index === 0}
                            @click=${(e) => this._moveZone(e, index, -1)}>
                            <ha-icon icon="mdi:arrow-up"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            .label=${'Move Down'}
                            .disabled=${index === total - 1}
                            @click=${(e) => this._moveZone(e, index, 1)}>
                            <ha-icon icon="mdi:arrow-down"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            .label=${'Delete'}
                            @click=${(e) => this._deleteZone(e, index)}>
                            <ha-icon icon="mdi:delete"></ha-icon>
                        </ha-icon-button>
                    </div>

                    <ha-icon
                        class="expand-icon ${isExpanded ? 'expanded' : ''}"
                        icon="mdi:chevron-down">
                    </ha-icon>

                </div>

                ${isExpanded ? this._renderItemContent(zone, index, usePercent) : nothing}

            </div>
        `;
    }

    _renderItemContent(zone, index, usePercent) {
        return html`
            <div class="editor-item-content">

                <!-- Zone name -->
                <div class="form-row">
                    <ha-selector
                        .selector=${{ text: {} }}
                        .value=${zone.name}
                        .label=${'Zone name: referenced as zone: in text fields'}
                        @value-changed=${(e) => this._rename(index, e.detail.value)}>
                    </ha-selector>
                </div>

                <!-- Unit mode toggle -->
                <div class="unit-row">
                    <span>Units:</span>
                    <div class="unit-select">
                        <ha-selector
                            .selector=${{ select: {
                                options: [
                                    { value: 'px',      label: 'Pixels (px)' },
                                    { value: 'percent', label: 'Percent (%)' }
                                ],
                                mode: 'dropdown'
                            }}}
                            .value=${usePercent ? 'percent' : 'px'}
                            @value-changed=${(e) => this._toggleUnits(index, e.detail.value === 'percent')}>
                        </ha-selector>
                    </div>
                </div>

                <!-- Dimension inputs — px mode -->
                ${!usePercent ? html`
                    <div class="dim-grid">
                        ${this._renderBound(zone, index, 'x', 'X  (left edge)', 0)}
                        ${this._renderBound(zone, index, 'y', 'Y  (top edge)', 0)}
                        ${this._renderBound(zone, index, 'width', 'Width', 100)}
                        ${this._renderBound(zone, index, 'height', 'Height', 50)}
                    </div>
                ` : nothing}

                <!-- Dimension inputs — percent mode -->
                ${usePercent ? html`
                    <div class="dim-grid">
                        ${this._renderBound(zone, index, 'x_percent', 'X  (left edge)', 0)}
                        ${this._renderBound(zone, index, 'y_percent', 'Y  (top edge)', 0)}
                        ${this._renderBound(zone, index, 'width_percent', 'Width', 50)}
                        ${this._renderBound(zone, index, 'height_percent', 'Height', 100)}
                    </div>
                ` : nothing}

                <div class="help-text">
                    Reference this zone in any text field with <code>zone: ${zone.name || 'zone_name'}</code>.
                    Percent values are resolved against the card's rendered pixel size at runtime.
                    You can also mix units per axis (e.g. <code>x: 10</code> with <code>height_percent: 100</code>).
                </div>

            </div>
        `;
    }
}

if (!customElements.get('lcards-zone-list-editor')) {
    customElements.define('lcards-zone-list-editor', LCARdSZoneListEditor);
}
