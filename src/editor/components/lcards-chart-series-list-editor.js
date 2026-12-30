/**
 * @fileoverview Chart series list editor (used by Chart Studio).
 *
 * Edits `config.sources[]` only. Each series is one of:
 * - entity history:    { entity, attribute? }
 * - entity statistics: { entity, statistics: { type, period } }
 * - data source:       { datasource, buffer? }
 * plus optional group_by and display fields (name, unit, float_precision,
 * type, curve, stroke_width, stroke_dash, color, opacity, yaxis_id, stack, marks).
 *
 * Emits `config-changed` with `{ config: { ...config, sources } }`.
 * Never writes data_sources (named data sources are edited in the Data
 * Sources studio).
 */

import { LitElement, html, css, nothing } from 'lit';
import { fireEvent } from 'custom-card-helpers';
import { toNumericValue } from '../../core/data-sources/ha-history-utils.js';
import { renderTargetFilter } from './shared/target-filter.js';
import { editorStyles } from '../base/editor-styles.js';
import { arrayChartProblem, followedColor, longHistoryHint, normalizeChartSources, readsPlace, UNRECORDED_ATTRIBUTES, unrecordedAttributeProblem } from '../../charts/chart-sources.js';
import { migrateChartConfig } from '../../charts/chart-config-migration.js';
import { sourceOptionApplies, LATEST_VALUE_TYPES } from '../../charts/chart-type-options.js';
import { chartVariantOf } from '../../charts/chart-types.js';
import './shared/lcards-form-section.js';
import './shared/lcards-message.js';
import './shared/lcards-color-picker.js';
import './editors/lcards-color-section-v2.js';
import { FIXED_DOMAIN_STATES } from '../../utils/ha-state-color.js';

/** The sankey picker's "(Top level)" choice (part of nothing). */
const SOURCE_KINDS = [
  { value: 'history', label: 'Entity history' },
  { value: 'statistics', label: 'Entity long-term statistics' },
  { value: 'datasource', label: 'Data source' }
];
const STAT_TYPES = ['mean', 'min', 'max', 'sum', 'state', 'change'];
/** @type {Record<string, string>} */
const STAT_LABELS = { mean: 'Average (mean)', min: 'Lowest (min)', max: 'Highest (max)', sum: 'Total meter reading (sum)', state: 'Meter state (state)', change: 'Change in the period (change)' };
const STAT_PERIODS = [
  { value: '5minute', label: '5 minutes' },
  { value: 'hour', label: 'Hour' },
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' }
];
const GROUP_FUNCS = [
  { value: '', label: '(No grouping)' },
  { value: 'avg', label: 'Average' },
  { value: 'min', label: 'Minimum' },
  { value: 'max', label: 'Maximum' },
  { value: 'first', label: 'First' },
  { value: 'last', label: 'Last' },
  { value: 'sum', label: 'Sum' },
  { value: 'median', label: 'Median' },
  { value: 'delta', label: 'Delta (last minus first)' },
  { value: 'diff', label: 'Difference from previous bucket' },
  { value: 'minmax', label: 'Min/max band (range area)' },
  { value: 'box', label: 'Box plot values' },
  { value: 'ohlc', label: 'Open/high/low/close (candlestick)' }
];
const FILL_MODES = [
  { value: 'last', label: 'Repeat last value' },
  { value: 'null', label: 'Leave a gap' },
  { value: 'zero', label: 'Zero' }
];
const SERIES_TYPES = [
  { value: '', label: '(Same as chart type)' },
  { value: 'auto', label: 'Automatic (by the kind of data)' },
  { value: 'line', label: 'Line' },
  { value: 'area', label: 'Area' },
  { value: 'column', label: 'Column' },
  { value: 'scatter', label: 'Scatter' },
  { value: 'blocks', label: 'Blocks (an index)' },
  { value: 'arrows', label: 'Arrows (a direction)' }
];
/** Marks a series can show (`marks`). */
const MARKS = [
  { value: 'min', label: 'Lowest' },
  { value: 'max', label: 'Highest' },
  { value: 'average', label: 'Average' },
  { value: 'last', label: 'Latest' },
  { value: 'source', label: 'Next weather source' }
];

const CURVES = [
  { value: '', label: '(Chart default)' },
  { value: 'smooth', label: 'Smooth' },
  { value: 'straight', label: 'Straight' },
  { value: 'stepline', label: 'Step' },
  { value: 'monotoneCubic', label: 'Monotone' }
];

/** Grouping functions that make a chart type's own values: offered on that type only. */
const TYPE_FUNCS = { minmax: 'rangeArea', box: 'boxPlot', ohlc: 'candlestick' };
/** Charts whose series can each be drawn as another kind (a series' `type`). */
const MIXED_TYPES = new Set(['line', 'area', 'bar', 'column', 'scatter']);

/**
 * What a new series starts with on a chart type: the grouping range, candle and
 * box charts need, buckets for heatmaps and theme rivers, daily statistics for a
 * calendar (entity history covers only the recorder's last days).
 * @param {string|undefined} chartType
 * @returns {Record<string, any>}
 */
export function seriesPreset(chartType) {
  const group = (func, duration = '1h', fill = 'null') => ({ group_by: { func, duration, fill } });
  switch (chartType) {
    case 'candlestick': return group('ohlc');
    case 'boxPlot': return group('box');
    case 'rangeArea': return group('minmax');
    case 'heatmap':
    case 'column':
    case 'bar': return group('avg', '1h', 'last');
    case 'themeRiver': return group('avg', '30min', 'last');
    case 'calendar': return { statistics: { type: 'mean', period: 'day' } };
    default: return {};
  }
}

/** Fields that belong to one source kind; dropped when switching kinds. */
const KIND_FIELDS = ['entity', 'entity_key', 'place', 'place_key', 'forecast', 'attribute', 'attribute_key', 'statistics', 'datasource', 'buffer'];

/** Keys of a source that picks its entities with a Home Assistant target. */
const TARGET_FIELDS = ['target', 'filter', 'sort', 'max_items'];

/**
 * @param {Object} series
 * @returns {'history'|'statistics'|'datasource'}
 */
const kindOf = (series) => (series.datasource !== undefined ? 'datasource' : (series.statistics ? 'statistics' : 'history'));

/** Remove keys whose value is empty, so YAML stays clean. */
const prune = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) =>
  v !== undefined && v !== null && v !== '' && !(typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0)));

export class LCARdSChartSeriesListEditor extends LitElement {
  static get properties() {
    return {
      hass: { type: Object },
      config: { type: Object },
      /** The chart type's icon, for each series' header */
      chartIcon: { type: String },
      /** How many more series the chart type needs */
      short: { type: Number },
      _expanded: { type: Number, state: true }
    };
  }

  static get styles() {
    return [editorStyles, css`
      .band-other {
        margin-top: var(--ha-space-4);
      }
      /* editorStyles gives a card background: the list sits inside the studio's Series section */
      :host {
        display: block;
        background: none;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--ha-space-2);
      }
      .header h3 {
        margin: 0;
      }
      .series {
        margin-bottom: var(--ha-space-2);
      }
      .flow-summary {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        margin-top: var(--ha-space-2);
        color: var(--secondary-text-color);
      }
      .flow-summary span { flex: 1; min-width: 0; }
      .flow-summary strong { color: var(--primary-text-color); }
      .grid {
        display: grid;
        /* minmax(0, ...): a long dropdown label must not push the column past the section */
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--ha-space-2);
      }
      .series-slot.dragging {
        opacity: 0.5;
      }
      .series-slot.drag-over {
        outline: var(--ha-border-width-md) dashed var(--primary-color);
        outline-offset: 2px;
        border-radius: var(--ha-border-radius-lg);
      }
      .drag-handle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        cursor: grab;
        color: var(--secondary-text-color);
        align-self: center;
        margin-right: var(--ha-space-1);
      }
      .drag-handle:active {
        cursor: grabbing;
      }
      .short {
        margin-left: auto;
        margin-right: var(--ha-space-2);
        color: var(--warning-color);
      }
      .list-item {
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
        padding: var(--ha-space-2);
        background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
      }
      .band-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) auto;
        gap: var(--ha-space-2);
        align-items: center;
        margin: var(--ha-space-2) 0;
      }
      .ring-field {
        grid-column: 1 / -2;
      }
      .band-colour {
        grid-column: 1 / -1;
      }
      .field-label {
        display: block;
        font-size: var(--ha-font-size-m);
        margin: var(--ha-space-1) 0;
        color: var(--secondary-text-color);
      }
      .full {
        grid-column: 1 / -1;
      }
      .empty {
        padding: var(--ha-space-4);
        text-align: center;
        color: var(--secondary-text-color);
      }
      ha-alert {
        display: block;
        margin-bottom: var(--ha-space-2);
      }
    `];
  }

  constructor() {
    super();
    /** @type {any} */
    this.hass = null;
    /** @type {any} */
    this.config = {};
    /** @type {any} the places service, undefined until asked for */
    this._placesService = undefined;
    /** @type {string} */
    this.chartIcon = '';
    this.short = 0;
    this._expanded = 0;
    /** @type {number|null} the series being dragged, and the place it is over */
    this._dragFrom = null;
    /** @type {number|null} */
    this._dragOver = null;
    /** @type {Map<number, string[]>} sunburst rings being edited (empty rings aren't in the config yet) */
    this._ringDrafts = new Map();
    /** @type {Map<number, Array<any>>} colour-by-value rows being edited (unfinished rows aren't in the config yet) */
    this._bandDrafts = new Map();
    /** @type {Map<number, string>} the Other values colour, kept while the bands are being filled in */
    this._bandOther = new Map();
  }

  /** Current series list (canonical; legacy configs are migrated for editing). */
  get _sources() {
    const { config } = migrateChartConfig(this.config ?? {});
    return Array.isArray(config.sources) ? config.sources : [];
  }

  /**
   * Replace the series list and notify the studio.
   * @param {Array<Object>} sources
   */
  _commit(sources) {
    fireEvent(this, 'config-changed', { config: { ...this.config, sources } });
  }

  /**
   * Merge a patch into one series.
   * @param {number} index
   * @param {Object} patch - undefined values remove keys
   */
  _patch(index, patch) {
    const sources = this._sources.map((s, i) => {
      if (i !== index) return s;
      const next = prune({ ...s, ...patch });
      // an entity series keeps its (empty) entity until one is picked: without it the
      // series reads as the old format and its name turns into a data source
      if (next.datasource === undefined && !next.target && next.entity === undefined && !next.entity_key && !readsPlace(next)) next.entity = '';
      // (a source that takes its entity from a console key needs none of its own)
      if (next.entity === '' && next.entity_key) delete next.entity;
      return next;
    });
    this._commit(sources);
  }

  _add() {
    const sources = [...this._sources, { entity: '', ...seriesPreset(this.config?.chart_type) }];
    this._expanded = sources.length - 1;
    this._commit(sources);
  }

  _remove(index) {
    this._commit(this._sources.filter((_, i) => i !== index));
  }

  _move(index, delta) {
    this._moveTo(index, index + delta);
  }

  /**
   * Move a series to another place (a drag, or the up and down buttons).
   * @param {number} from
   * @param {number} to
   */
  _moveTo(from, to) {
    const sources = [...this._sources];
    if (from === to || to < 0 || to >= sources.length || from < 0 || from >= sources.length) return;
    const [moved] = sources.splice(from, 1);
    sources.splice(to, 0, moved);
    // rows being edited belong to places that just moved
    this._bandDrafts.clear();
    this._ringDrafts.clear();
    this._expanded = to;
    this._commit(sources);
  }

  /**
   * Switch a series between entity history, statistics and data source.
   * @param {number} index
   * @param {string} kind
   */
  _setKind(index, kind) {
    const current = this._sources[index];
    if (kindOf(current) === kind) return;
    // a data source has no Home Assistant target; history and statistics keep theirs
    const dropped = kind === 'datasource' ? [...KIND_FIELDS, ...TARGET_FIELDS] : KIND_FIELDS;
    const display = Object.fromEntries(Object.entries(current).filter(([k]) => !dropped.includes(k)));
    const pick = current.target && kind !== 'datasource' ? {} : { entity: current.entity ?? '', ...(current.entity_key ? { entity_key: current.entity_key } : {}) };
    // a range area's band from statistics is each period's min and max: no grouping
    if (kind === 'statistics' && this.config?.chart_type === 'rangeArea') delete display.group_by;
    const next = kind === 'datasource'
      ? { datasource: '', ...display }
      : kind === 'statistics'
        ? { ...pick, statistics: { type: 'mean', period: this.config?.chart_type === 'calendar' ? 'day' : 'hour' }, ...display }
        : { ...pick, ...display };
    const sources = this._sources.map((s, i) => (i === index ? next : s));
    this._commit(sources);
  }

  /** Data source names: this card's data_sources plus any registered globally. */
  _dataSourceNames() {
    const local = Object.keys(this.config?.data_sources ?? {});
    const global = [...(window.lcards?.core?.dataSourceManager?.sources?.keys?.() ?? [])];
    return [...new Set([...local, ...global])].sort();
  }

  /** Processor keys of a data source (from this card's config, else the live source). */
  _bufferNames(datasource) {
    const local = this.config?.data_sources?.[datasource]?.processing;
    if (local) return Object.keys(local);
    const live = window.lcards?.core?.dataSourceManager?.getSource?.(datasource);
    return [...(live?.processorManager?.processors?.keys?.() ?? [])];
  }

  /**
   * Warnings for one series (non-numeric entity, array chart types).
   * @param {Object} series
   * @returns {string[]}
   */
  _warnings(series) {
    const warnings = [];
    const unrecorded = kindOf(series) === 'history' && unrecordedAttributeProblem(series.entity, series.attribute);
    if (unrecorded) warnings.push(`${unrecorded}.`);
    // a timeline draws states as they are: text is what it plots
    if (series.entity && kindOf(series) === 'history' && this.config?.chart_type !== 'rangeBar') {
      const state = this.hass?.states?.[series.entity];
      const raw = series.attribute ? state?.attributes?.[series.attribute] : state?.state;
      if (state && raw !== undefined && toNumericValue(raw) === null && !['unavailable', 'unknown'].includes(String(raw))) {
        warnings.push(`The current value "${raw}" isn't numeric, so it won't plot. Pick a numeric attribute, or use a data source with enum_mapping.`);
      }
    }
    const [normalized] = normalizeChartSources({ chart_type: this.config?.chart_type, sources: [series] });
    const problem = normalized && arrayChartProblem(normalized, this.config?.chart_type || 'line');
    if (problem) warnings.push(`${problem}.`);
    return warnings;
  }

  /**
   * Advice for one series: entity history over a long window (longHistoryHint).
   * @param {Object} series
   * @returns {string|null}
   */
  _longHistoryHint(series) {
    if (kindOf(series) !== 'history') return null;
    const [normalized] = normalizeChartSources({ chart_type: this.config?.chart_type, sources: [series] });
    const hint = normalized && longHistoryHint(normalized, this.config ?? {}, (id) => this.hass?.states?.[id]);
    return hint ? `${hint}.` : null;
  }

  _select(label, value, options, onChange, extra = {}, helper = '') {
    return html`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${label}
        .helper=${helper}
        .value=${value ?? ''}
        .selector=${{ select: { mode: 'dropdown', options, ...extra } }}
        @value-changed=${(e) => onChange(e.detail.value)}>
      </ha-selector>
    `;
  }

  /** A text field with help under it. */
  _textHelp(label, value, onChange, placeholder, helper) {
    return html`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${label}
        .helper=${helper}
        .value=${value ?? ''}
        .selector=${{ text: placeholder ? { placeholder } : {} }}
        @value-changed=${(e) => onChange(e.detail.value || undefined)}>
      </ha-selector>
    `;
  }

  _text(label, value, onChange, placeholder = '') {
    return html`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${label}
        .value=${value ?? ''}
        .selector=${{ text: placeholder ? { placeholder } : {} }}
        @value-changed=${(e) => onChange(e.detail.value || undefined)}>
      </ha-selector>
    `;
  }

  /**
   * @param {string} label
   * @param {any} value
   * @param {(v: number|undefined) => void} onChange
   * @param {{min?: number, max?: number, step?: number|string}} [limits] - step 'any' for any number
   */
  _number(label, value, onChange, { min = 0, max = 20, step = /** @type {number|string} */ (1) } = {}) {
    return html`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${label}
        .value=${value}
        .selector=${{ number: { min, max, step, mode: 'box' } }}
        @value-changed=${(e) => onChange(e.detail.value === '' || e.detail.value === null ? undefined : Number(e.detail.value))}>
      </ha-selector>
    `;
  }

  _renderSource(series, index) {
    const kind = kindOf(series);
    if (kind === 'datasource') {
      const names = this._dataSourceNames();
      const buffers = series.datasource ? this._bufferNames(series.datasource) : [];
      return html`
        ${this._select('Data source', series.datasource, names.map(n => ({ value: n, label: n })),
          (v) => this._patch(index, { datasource: v, buffer: undefined }), { custom_value: true })}
        ${this._select('Buffer', series.buffer ?? '', [{ value: '', label: '(Raw values)' }, ...buffers.map(b => ({ value: b, label: b }))],
          (v) => this._patch(index, { buffer: v || undefined }))}
      `;
    }

    if (kind === 'history' && readsPlace(series)) return this._renderPlaceSource(series, index);
    const fromTarget = !!series.target;
    return html`
      <div class="full">
        ${this._select('Entities', fromTarget ? 'target' : 'one', [
          { value: 'one', label: 'One entity' },
          { value: 'target', label: 'Every entity of a label, area or device' },
          ...(kind === 'history' && this._places().length ? [{ value: 'place', label: 'The weather at a place' }] : [])
        ], (v) => this._patch(index, v === 'place'
          ? { place: this._places()[0].id, entity: undefined, entity_key: undefined, target: undefined, filter: undefined, sort: undefined, max_items: undefined, attribute: undefined }
          : v === 'target'
          ? { target: series.target ?? { label_id: [] }, entity: undefined, entity_key: undefined, attribute: undefined, name: undefined, color: typeof series.color === 'object' ? series.color : undefined }
          : { target: undefined, filter: undefined, sort: undefined, max_items: undefined, entity: '' }))}
      </div>
      ${fromTarget ? html`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${'Label, area or device'}
          .helper=${'One series per entity, named by it and coloured from the palette'}
          .value=${series.target}
          .selector=${{ target: {} }}
          @value-changed=${(e) => this._patch(index, { target: e.detail.value && Object.keys(e.detail.value).length ? e.detail.value : { label_id: [] } })}>
        </ha-selector>
        ${renderTargetFilter({ hass: this.hass, target: series.target, filter: series.filter, what: 'series',
          onChange: (filter) => this._patch(index, { filter }) })}
        ${this._select('Order', series.sort ?? 'name', [
          { value: 'name', label: 'By name' },
          { value: 'state', label: 'By current value' },
          { value: 'none', label: 'As Home Assistant lists them' }
        ], (v) => this._patch(index, { sort: v === 'name' ? undefined : v }))}
        ${this._number('Most entities', series.max_items, (v) => this._patch(index, { max_items: v && v > 0 ? v : undefined }), { min: 1, max: 50 })}
      ` : html`
      <ha-selector
        class=${kind === 'statistics' ? '' : 'full'}
        .hass=${this.hass}
        .label=${series.entity_key ? 'Entity (while the key has no value)' : 'Entity'}
        .value=${series.entity ?? ''}
        .required=${!series.entity_key}
        .selector=${{ entity: {} }}
        data-field="entity"
        @value-changed=${(e) => (e.detail.value ?? '') !== (series.entity ?? '') && this._patch(index, { entity: e.detail.value, attribute: undefined })}>
      </ha-selector>
      <div class="full" data-field="entity_key">
        ${this._textHelp('Entity from a console key (optional)', series.entity_key, (v) => this._patch(index, { entity_key: v }), 'place.weather',
          'A key of the card\'s console that holds the entity id to plot, so the chart follows a selected place. The card needs a console.')}
      </div>
      ${series.entity_key && !this.config?.console ? html`<lcards-message class="full" type="warning" data-entity-key-note="console"
        message="This source follows a console key, but the card names no console. Set Console on the card."></lcards-message>` : nothing}`}
      ${kind === 'statistics' ? html`
        ${this._select('Statistic', series.statistics?.type ?? 'mean', STAT_TYPES.map(t => ({ value: t, label: STAT_LABELS[t] ?? t })),
          (v) => this._patch(index, { statistics: { ...series.statistics, type: v } }))}
        ${this._select('Period', series.statistics?.period ?? 'hour', STAT_PERIODS,
          (v) => this._patch(index, { statistics: { ...series.statistics, period: v } }))}
      ` : html`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${'Attribute (optional)'}
          .value=${series.attribute ?? ''}
          .selector=${fromTarget ? { text: {} } : { attribute: { entity_id: series.entity, hide_attributes: UNRECORDED_ATTRIBUTES[String(series.entity ?? '').split('.')[0]] ?? [] } }}
          @value-changed=${(e) => this._patch(index, { attribute: e.detail.value || undefined })}>
        </ha-selector>
        ${fromTarget ? nothing : this._renderAttributeKey(series, index, 'Attribute from a console key (optional)', 'attribute')}
      `}
    `;
  }

  /** A source's attribute from a console key @param {Record<string, any>} series @param {number} index @param {string} label @param {string} what */
  _renderAttributeKey(series, index, label, what) {
    return html`
      <div class="full" data-field="attribute_key">
        ${this._textHelp(label, series.attribute_key, (v) => this._patch(index, { attribute_key: v }), 'reading.shown',
          `A key of the card's console that holds the ${what} to plot, for a chart that shows one at a time. The card needs a console.`)}
      </div>
      ${series.attribute_key && !this.config?.console ? html`<lcards-message class="full" type="warning" data-attribute-key-note="console"
        message="This source follows a console key, but the card names no console. Set Console on the card."></lcards-message>` : nothing}
    `;
  }

  /** The places of LCARdS Config, read the first time a source is shown @returns {any[]} */
  _places() {
    if (this._placesService === undefined) {
      this._placesService = null;
      window.lcards?.core?.placesService?.load().then(async (/** @type {any} */ service) => { await service?.load(); this._placesService = service ?? null; this.requestUpdate(); });
    }
    return this._placesService?.places ?? [];
  }

  /**
   * A source that plots the weather at a place of LCARdS Config.
   * @param {Record<string, any>} series
   * @param {number} index
   */
  _renderPlaceSource(series, index) {
    const places = this._places(), known = !series.place || places.some((p) => p.id === series.place);
    return html`
      <div class="full">
        ${this._select('Entities', 'place', [
          { value: 'one', label: 'One entity' },
          { value: 'target', label: 'Every entity of a label, area or device' },
          { value: 'place', label: 'The weather at a place' }
        ], (v) => v !== 'place' && this._patch(index, { place: undefined, place_key: undefined, forecast: undefined, attribute: undefined, ...(v === 'target' ? { target: { label_id: [] }, entity: undefined, entity_key: undefined } : { entity: series.entity ?? '' }) }))}
      </div>
      <div data-field="place">
        ${this._select(series.place_key ? 'Place (while the key has no value)' : 'Place', series.place, [...places.map((p) => ({ value: p.id, label: p.name })), ...(known ? [] : [{ value: series.place, label: `${series.place} (not in LCARdS Config)` }])],
          (v) => this._patch(index, { place: v || undefined }))}
      </div>
      <div data-field="place-shows">
        ${this._select('Shows', series.forecast ? (series.forecast.record ? 'both' : series.forecast.type ?? 'hourly') : 'recorded', [
          { value: 'both', label: 'What was recorded, then the hourly forecast' },
          { value: 'recorded', label: 'What was recorded' },
          { value: 'hourly', label: 'The hourly forecast' },
          { value: 'twice_daily', label: 'The twice-daily forecast' },
          { value: 'daily', label: 'The daily forecast' }
        ], (v) => this._patch(index, { forecast: !v || v === 'recorded' ? undefined : v === 'both' ? { type: 'hourly', record: true } : { type: v } }))}
      </div>
      <div class="full" data-field="place_key">
        ${this._textHelp('Place from a console key (optional)', series.place_key, (v) => this._patch(index, { place_key: v }), 'place',
          'A key of the card\'s console that holds the place\'s id, so the chart follows a selected place. The card needs a console.')}
      </div>
      ${series.place_key && !this.config?.console ? html`<lcards-message class="full" type="warning" data-place-key-note="console"
        message="This source follows a console key, but the card names no console. Set Console on the card."></lcards-message>` : nothing}
      <div class="full">
        ${this._textHelp('Reading (optional)', series.attribute, (v) => this._patch(index, { attribute: v }), 'temperature',
          'What to plot, as a weather entity names it: temperature, wind_speed, pressure, humidity and so on.')}
      </div>
      ${this._renderAttributeKey(series, index, 'Reading from a console key (optional)', 'reading')}
      ${sourceOptionApplies('compare', this.config?.chart_type) && !(series.compare && typeof series.compare === 'object') ? html`<div class="full" data-field="compare">
        <ha-selector .required=${false} .hass=${this.hass} .label=${'Compare its weather sources'} .value=${series.compare === true}
          .helper=${'A line for each source of the place that has the reading, named by the source'}
          .selector=${{ boolean: {} }}
          @value-changed=${(/** @type {CustomEvent} */ e) => this._patch(index, { compare: e.detail.value || undefined })}></ha-selector>
      </div>` : nothing}
    `;
  }

  /**
   * The states an entity can have, for the timeline's state list and colours:
   * Home Assistant's fixed list for the domain, else its options or modes.
   * @param {string|undefined} entityId
   * @returns {string[]}
   */
  _knownStates(entityId) {
    if (!entityId) return [];
    const domain = entityId.split('.')[0];
    const attrs = this.hass?.states?.[entityId]?.attributes ?? {};
    const fixed = /** @type {Record<string, readonly string[]>} */ (FIXED_DOMAIN_STATES)[domain];
    return [...(fixed ?? attrs.options ?? attrs.hvac_modes ?? [])];
  }

  /**
   * rangeBar timeline fields: which states to draw, the shortest state shown,
   * and the bar colours by state (lcards-color-section-v2, through a small
   * adapter onto this series' color).
   * @param {any} series
   * @param {number} index
   */
  _renderTimelineFields(series, index) {
    const known = this._knownStates(series.entity);
    const stateOptions = ['active', 'inactive', 'unavailable', ...known].map((value) => ({ value, label: value }));
    const colorHost = {
      hass: this.hass,
      config: { entity: series.entity },
      _getConfigValue: () => series.color,
      _setConfigValue: (/** @type {string} */ _path, /** @type {any} */ value) => this._patch(index, { color: value && (typeof value !== 'object' || Object.keys(value).length) ? value : undefined })
    };
    return html`
      <lcards-form-section header="Timeline" icon="mdi:chart-timeline" nested outlined>
        <div class="grid">
          ${series.target ? nothing : this._text('Name', series.name, (v) => this._patch(index, { name: v }))}
          ${this._text('Shortest state', series.min_duration, (v) => this._patch(index, { min_duration: v }), 'e.g. 30s')}
          <ha-selector .required=${false}
            class="full"
            .hass=${this.hass}
            .label=${'States to draw (default: all)'}
            .value=${series.states ?? []}
            .selector=${{ select: { multiple: true, custom_value: true, mode: 'dropdown', options: stateOptions } }}
            @value-changed=${(e) => this._patch(index, { states: e.detail.value?.length ? e.detail.value : undefined })}>
          </ha-selector>
          <div class="full">
            <lcards-color-section-v2
              .editor=${colorHost}
              .entityId=${series.entity ?? ''}
              basePath="color"
              header="Bar colours"
              description="States left out take the theme's state colours, as Home Assistant's history does"
              .suggestedStates=${known.length ? ['default', ...known, 'unavailable'] : ['default', 'active', 'inactive', 'unavailable']}
              ?statesOnly=${true}
              ?allowCustomStates=${true}
              ?expanded=${false}>
            </lcards-color-section-v2>
          </div>
        </div>
      </lcards-form-section>
    `;
  }

  /**
   * A series' colour: one colour, or (where the chart can) a colour by value as
   * bands (below 20 red, between 20 and 80 orange, the rest blue).
   * @param {Record<string, any>} series
   * @param {number} index
   * @param {boolean} bands - whether this series can colour by value
   */
  _renderColour(series, index, bands) {
    const map = series.color && typeof series.color === 'object' ? series.color : null;
    const byValue = bands && (!!map || this._bandDrafts.has(index));
    const picker = (label, value, onChange, preview = true) => html`
      <label class="field-label">${label}</label>
      <lcards-color-picker .hass=${this.hass} .value=${value ?? ''} .showPreview=${preview}
        @value-changed=${(e) => onChange(e.detail.value || undefined)}>
      </lcards-color-picker>`;
    // a colour that follows a key of the console is not a list of bands: say so and leave it alone
    const followed = followedColor(series);
    if (followed) return html`<div class="full" data-field="color-followed"><lcards-message type="info">This colour follows the console key ${followed.key}. Its values are set in YAML: picking a colour here replaces them.</lcards-message>${picker('Colour', '', (v) => v && this._patch(index, { color: v }))}</div>`;
    if (!bands) {
      if (map) return html`<div class="full"><lcards-message type="info">This series has colours by value, which this chart type doesn't use: picking a colour here replaces them.</lcards-message>${picker('Colour', '', (v) => this._patch(index, { color: v }))}</div>`;
      return html`<div class="full">${picker('Colour', series.color, (v) => this._patch(index, { color: v }))}</div>`;
    }
    const rows = this._bandRows(index, map);
    const commit = (next) => {
      this._bandDrafts.set(index, next);
      // an unfinished row changes the draft only, not the config: redraw for it
      this.requestUpdate();
      const out = {};
      for (const r of next) {
        const a = Number(r.a);
        const b = Number(r.b);
        if (!r.color || !Number.isFinite(a) || r.a === '' || r.a === undefined) continue;
        if (r.op === 'between') { if (Number.isFinite(b) && r.b !== '' && r.b !== undefined) out[`between:${a}:${b}`] = r.color; }
        else out[`${r.op}:${a}`] = r.color;
      }
      const other = map?.default ?? this._bandOther.get(index);
      if (other) out.default = other;
      this._patch(index, { color: Object.keys(out).length ? out : undefined });
    };
    return html`
      <div class="full">
        ${this._select('Colour', byValue ? 'value' : 'one', [
          { value: 'one', label: 'One colour' },
          { value: 'value', label: 'By value (bands)' }
        ], (v) => {
          if (!v) return;
          if (v === 'value' && !byValue) {
            this._bandDrafts.set(index, [{ op: 'below', a: '', color: '' }]);
            this._patch(index, { color: undefined });
          } else if (v === 'one' && byValue) {
            this._bandDrafts.delete(index);
            this._patch(index, { color: undefined });
          }
        })}
        ${byValue ? html`
          <p class="hint">${this.config?.chart_type === 'gauge' ? 'Each band colours its part of the dial.' : 'The line takes the colour of the band its value is in.'}</p>
          ${rows.map((r, i) => html`
            <div class="band-row list-item">
              <ha-selector .required=${true} .hass=${this.hass} .label=${'When'} .value=${r.op}
                .selector=${{ select: { mode: 'dropdown', options: [
                  { value: 'below', label: 'Below' },
                  { value: 'above', label: 'Above' },
                  { value: 'between', label: 'Between' }
                ] } }}
                @value-changed=${(/** @type {CustomEvent} */ e) => { const v = e.detail.value; if (v) commit(rows.map((x, j) => (j === i ? { ...x, op: v } : x))); }}>
              </ha-selector>
              ${this._number(r.op === 'between' ? 'From' : 'Value', r.a === '' ? undefined : r.a, (v) => commit(rows.map((x, j) => (j === i ? { ...x, a: v ?? '' } : x))), { min: -1e9, max: 1e9, step: 'any' })}
              ${r.op === 'between' ? this._number('To', r.b === '' ? undefined : r.b, (v) => commit(rows.map((x, j) => (j === i ? { ...x, b: v ?? '' } : x))), { min: -1e9, max: 1e9, step: 'any' }) : html`<span></span>`}
              <ha-icon-button .label=${'Remove band'} @click=${() => commit(rows.filter((_, j) => j !== i))}>
                <ha-icon icon="mdi:delete"></ha-icon>
              </ha-icon-button>
              <div class="band-colour">${picker('Band colour', r.color, (v) => commit(rows.map((x, j) => (j === i ? { ...x, color: v ?? '' } : x))), false)}</div>
            </div>
          `)}
          <ha-button appearance="outlined" @click=${() => commit([...rows, { op: 'above', a: '', color: '' }])}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
            Add band
          </ha-button>
          <div class="band-other">${picker('Other values', map?.default, (v) => {
            this._bandOther.set(index, v);
            const next = { ...(map ?? {}) };
            if (v) next.default = v; else delete next.default;
            this._patch(index, { color: Object.keys(next).length ? next : undefined });
          })}</div>
        ` : picker('Colour', typeof series.color === 'string' ? series.color : '', (v) => this._patch(index, { color: v }))}
      </div>
    `;
  }

  /**
   * The band rows of a series' colour by value: the draft being edited, else
   * read from its colour map.
   * @param {number} index
   * @param {Record<string, string>|null} map
   * @returns {Array<{op: string, a: any, b?: any, color: string}>}
   */
  _bandRows(index, map) {
    const fromMap = Object.entries(map ?? {}).filter(([k]) => k !== 'default').map(([key, color]) => {
      const [word, a, b] = key.split(':');
      const op = word === 'at_least' ? 'above' : word === 'at_most' ? 'below' : word.startsWith('between') ? 'between' : word;
      return { op, a: Number(a), b: b !== undefined ? Number(b) : '', color: String(color) };
    });
    const draft = this._bandDrafts.get(index);
    // a draft that still says the same as the config (plus unfinished rows) is kept; else the config wins
    if (draft) {
      const done = draft.filter((r) => r.color && r.a !== '' && (r.op !== 'between' || r.b !== ''));
      if (JSON.stringify(done.map((r) => [r.op, Number(r.a), r.op === 'between' ? Number(r.b) : '', r.color]))
        === JSON.stringify(fromMap.map((r) => [r.op, r.a, r.op === 'between' ? r.b : '', r.color]))) return draft;
    }
    return fromMap.length ? fromMap : [{ op: 'below', a: '', color: '' }];
  }

  /**
   * Sunburst: the rings a series sits in, from the middle out, one field per
   * ring. Each suggests the names other series use at that ring (a typo would
   * make a new slice); empty rings stay while being filled in.
   * @param {Record<string, any>} series
   * @param {number} index
   */
  _renderRings(series, index) {
    const saved = Array.isArray(series.path) ? series.path.map(String) : [];
    const draft = this._ringDrafts.get(index);
    const rows = draft && draft.filter(Boolean).join('|') === saved.join('|') ? draft : (saved.length ? saved : ['']);
    const commit = (next) => {
      this._ringDrafts.set(index, next);
      const path = next.map((p) => String(p ?? '').trim()).filter(Boolean);
      this._patch(index, { path: path.length ? path : undefined });
      this.requestUpdate();
    };
    const usedAt = (ring) => [...new Set(this._sources
      .filter((_, i) => i !== index)
      .map((s) => (Array.isArray(s.path) ? s.path[ring] : undefined))
      .filter(Boolean).map(String))];
    return html`
      <lcards-form-section header="Rings" icon="mdi:chart-donut-variant" nested outlined ?expanded=${true}
        description="The rings this series sits in, from the middle out (Ground, then Kitchen). None: its floor and area in Home Assistant">
        ${rows.map((ring, i) => html`
          <div class="band-row list-item">
            <div class="ring-field">
              <ha-selector .required=${false} .hass=${this.hass}
                .label=${i === 0 ? 'Middle ring' : `Ring ${i + 1}`}
                .helper=${'Pick a name another series uses, or type one and press Enter'}
                .selector=${{ select: { mode: 'dropdown', custom_value: true, options: [...new Set([...usedAt(i), ...(ring ? [ring] : [])])].map((n) => ({ value: n, label: n })) } }}
                .value=${ring ?? ''}
                @value-changed=${(e) => commit(rows.map((r, j) => (j === i ? String(e.detail.value ?? '').trim() : r)))}>
              </ha-selector>
            </div>
            <ha-icon-button .label=${'Remove ring'} @click=${() => commit(rows.filter((_, j) => j !== i))}>
              <ha-icon icon="mdi:delete"></ha-icon>
            </ha-icon-button>
          </div>
        `)}
        <ha-button appearance="outlined" @click=${() => commit([...rows, ''])}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add ring
        </ha-button>
      </lcards-form-section>
    `;
  }

  /**
   * The source kinds offered on a chart type.
   * @param {string} chartType
   */
  _kinds(chartType) {
    // a chart of latest values reads the entity's current value, not its history
    return LATEST_VALUE_TYPES.has(chartType)
      ? SOURCE_KINDS.map(k => (k.value === 'history' ? { ...k, label: 'Entity (current value)' } : k))
      : SOURCE_KINDS;
  }

  /**
   * A series' name as the chart shows it (its box on a sankey): its own name,
   * else its entity's friendly name.
   * @param {Record<string, any>} series
   */
  _displayName(series) {
    if (series.name) return String(series.name).trim();
    if (readsPlace(series)) return this._places().find((p) => p.id === series.place)?.name ?? series.place ?? 'The selected place';
    const state = series.entity ? this.hass?.states?.[series.entity] : undefined;
    return String(state?.attributes?.friendly_name ?? series.entity ?? series.datasource ?? '').trim();
  }

  /**
   * Sankey: where this series' box sits, in one line. The tree is set on the board
   * (step 2 of the Data tab, the only place for it): the button takes you there.
   * @param {Record<string, any>} series
   * @param {number} index
   */
  _renderFlowSummary(series, index) {
    const many = !!series.target;
    const box = String(series.part_of ?? series.feeds ?? '').trim();
    const where = series.feeds
      ? html`${many ? 'Feed' : 'Feeds'} <strong>${box}</strong>`
      : box ? html`Part of <strong>${box}</strong>` : html`At the top`;
    return html`
      <div class="flow-summary">
        <ha-icon icon="mdi:source-branch"></ha-icon>
        <span>${many ? html`Each entity: ${where}` : where}</span>
        <ha-button appearance="plain" size="s"
          @click=${() => this.dispatchEvent(new CustomEvent('sankey-locate', { detail: { sourceIndex: index }, bubbles: true, composed: true }))}>
          Arrange on the board
        </ha-button>
      </div>
    `;
  }

  _renderSeries(series, index, total) {
    const kind = kindOf(series);
    const chartType = this.config?.chart_type ?? 'line';
    const timeline = chartType === 'rangeBar';
    const latest = LATEST_VALUE_TYPES.has(chartType);
    const shown = series.target ? 'Entities from Home Assistant' : this._displayName(series);
    const title = shown || `Series ${index + 1}`;
    // the entity id beside a friendly name, then where the values come from
    const kindLabel = this._kinds(chartType).find(k => k.value === kind)?.label ?? '';
    const secondary = [series.entity && series.entity !== title ? series.entity : '', kindLabel].filter(Boolean).join(' · ');
    // what this series draws: on line, area, column, bar and scatter charts a series can be another kind
    const draws = MIXED_TYPES.has(chartType) ? (series.type ?? chartType) : chartType;
    const lines = !MIXED_TYPES.has(chartType) || draws === 'line' || draws === 'area';
    const fills = !MIXED_TYPES.has(chartType) || ['area', 'column', 'bar'].includes(draws);
    // colour by value: a line or area (the line takes the band's colour), or a needle gauge's dial (first series)
    const bands = (MIXED_TYPES.has(chartType) && (draws === 'line' || draws === 'area')) || (chartType === 'gauge' && index === 0);
    const funcs = GROUP_FUNCS.filter(f => !TYPE_FUNCS[f.value] || TYPE_FUNCS[f.value] === chartType || f.value === series.group_by?.func);
    const yaxisIds = (this.config?.yaxis ?? []).map(a => a.id).filter(Boolean);
    const groupBy = series.group_by ?? {};
    /** Whether a per-source option does anything on this chart type */
    const on = (/** @type {string} */ key) => sourceOptionApplies(key, this.config?.chart_type, index, chartVariantOf(this.config));

    return html`
      <lcards-form-section
        class="series"
        header=${title}
        secondary=${secondary}
        icon=${kind === 'datasource' ? 'mdi:database' : (kind === 'statistics' ? 'mdi:chart-box-outline' : (this.chartIcon || 'mdi:chart-line'))}
        ?expanded=${this._expanded === index}
        outlined>
        ${total > 1 ? html`<span slot="header-icons" class="drag-handle" title="Drag to reorder"
          draggable="true"
          @click=${(/** @type {Event} */ e) => e.stopPropagation()}
          @dragstart=${(/** @type {DragEvent} */ e) => {
            e.stopPropagation();
            this._dragFrom = index;
            if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(index)); }
            this.requestUpdate();
          }}
          @dragend=${() => { this._dragFrom = null; this._dragOver = null; this.requestUpdate(); }}><ha-icon icon="mdi:drag"></ha-icon></span>` : nothing}
        <ha-icon-button slot="header-icons" .label=${'Move up'} ?disabled=${index === 0}
          @click=${(e) => { e.stopPropagation(); this._move(index, -1); }}>
          <ha-icon icon="mdi:arrow-up"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${'Move down'} ?disabled=${index === total - 1}
          @click=${(e) => { e.stopPropagation(); this._move(index, 1); }}>
          <ha-icon icon="mdi:arrow-down"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${'Remove series'}
          @click=${(e) => { e.stopPropagation(); this._remove(index); }}>
          <ha-icon icon="mdi:delete"></ha-icon>
        </ha-icon-button>

        ${this._warnings(series).map(w => html`<lcards-message type="warning">${w}</lcards-message>`)}
        ${((hint) => hint ? html`<lcards-message type="info">${hint}</lcards-message>` : nothing)(this._longHistoryHint(series))}

        <div class="grid">
          <div class="full">
            ${this._select('Source', kind, timeline ? this._kinds(chartType).filter(k => k.value === 'history' || k.value === kind) : this._kinds(chartType), (v) => this._setKind(index, v))}
          </div>
          ${this._renderSource(series, index)}
          ${series.target || timeline ? nothing : this._text(on('part_of') ? 'Box name' : 'Name', series.name, (v) => this._patch(index, { name: v }), shown || 'From entity')}
        </div>

        ${on('part_of') ? this._renderFlowSummary(series, index) : nothing}
        ${on('path') && !series.target ? this._renderRings(series, index) : nothing}

        ${timeline ? this._renderTimelineFields(series, index) : html`
        ${on('group_by') && !(['rangeArea', 'calendar'].includes(chartType) && kind === 'statistics') ? html`<lcards-form-section header="Grouping" icon="mdi:group" nested outlined>
          <div class="grid">
            ${this._select('Group points by', groupBy.func ?? '', funcs,
              (v) => this._patch(index, { group_by: v ? { duration: '1h', fill: TYPE_FUNCS[v] ? 'null' : 'last', ...groupBy, func: v } : undefined }))}
            ${groupBy.func ? html`
              ${this._textHelp('Bucket length', groupBy.duration, (v) => this._patch(index, { group_by: { ...groupBy, duration: v ?? '1h' } }), '1h', 'e.g. 15min, 1h, 1d')}
              ${this._select('Empty buckets', groupBy.fill ?? 'last', FILL_MODES,
                (v) => this._patch(index, { group_by: { ...groupBy, fill: v } }), {}, 'A bucket with no readings: repeat the value before it, leave a gap, or count it as 0')}
            ` : nothing}
          </div>
        </lcards-form-section>` : nothing}

        <lcards-form-section header="Display" icon="mdi:palette" nested outlined>
          <div class="grid">
            ${!on('unit') ? nothing : this._text('Unit', series.unit, (v) => this._patch(index, { unit: v }), 'From entity')}
            ${!on('type') ? nothing : this._select('Series type', series.type ?? '', SERIES_TYPES, (v) => this._patch(index, { type: v || undefined }))}
            ${!on('curve') || !lines ? nothing : this._select('Line', series.curve ?? '', CURVES, (v) => this._patch(index, { curve: v || undefined }))}
            ${!on('stroke_width') || !lines ? nothing : this._number('Line width', series.stroke_width, (v) => this._patch(index, { stroke_width: v }))}
            ${!on('stroke_dash') || !lines ? nothing : this._number('Dash length', series.stroke_dash, (v) => this._patch(index, { stroke_dash: v }))}
            ${!on('float_precision') ? nothing : this._number('Decimals', series.float_precision, (v) => this._patch(index, { float_precision: v }), { max: 6 })}
            ${!on('opacity') || !fills ? nothing : this._number('Fill opacity', series.opacity, (v) => this._patch(index, { opacity: v }), { max: 1, step: 0.1 })}
            ${!on('stack') ? nothing : this._text('Stack', series.stack, (v) => this._patch(index, { stack: v || undefined }), 'Not stacked')}
            ${!on('marks') ? nothing : html`<ha-selector .required=${false}
              .hass=${this.hass}
              .label=${'Marks'}
              .helper=${'Label the lowest, highest and latest values, and draw the average (the first of tied points)'}
              .selector=${{ select: { multiple: true, mode: 'dropdown', options: MARKS } }}
              .value=${Array.isArray(series.marks) ? series.marks : []}
              @value-changed=${(/** @type {CustomEvent} */ e) => this._patch(index, { marks: e.detail.value?.length ? e.detail.value : undefined })}>
            </ha-selector>`}
            ${yaxisIds.length && on('yaxis_id') ? this._select('Y axis', series.yaxis_id ?? '',
              [{ value: '', label: '(First axis)' }, ...yaxisIds.map(id => ({ value: id, label: id }))],
              (v) => this._patch(index, { yaxis_id: v || undefined })) : nothing}
            ${series.target || !on('color') ? nothing : this._renderColour(series, index, bands)}
          </div>
        </lcards-form-section>`}

        ${!on('echarts_options') ? nothing : html`<lcards-form-section header="Raw ECharts options" icon="mdi:code-braces" nested outlined
          description="Apache ECharts series options for this series alone, merged over what the card sets"
          ?expanded=${!!series.echarts_options}>
          <ha-yaml-editor
            .hass=${this.hass}
            .defaultValue=${series.echarts_options ?? {}}
            @value-changed=${(/** @type {CustomEvent} */ e) => {
              if (e.detail.isValid === false) return;
              const value = e.detail.value;
              this._patch(index, { echarts_options: value && typeof value === 'object' && Object.keys(value).length ? value : undefined });
            }}>
          </ha-yaml-editor>
        </lcards-form-section>`}
      </lcards-form-section>
    `;
  }

  render() {
    const sources = this._sources;
    return html`
      <div class="header">
        <!-- the studio's Series section is the heading -->
        <span class="short">${this.short > 0 ? (this.short === 1 ? 'Add 1 more series' : `Add ${this.short} more series`) : ''}</span>
        <ha-button @click=${this._add}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add series
        </ha-button>
      </div>
      ${sources.length
        ? sources.map((series, index) => html`
          <div class="series-slot ${this._dragOver === index && this._dragFrom !== index ? 'drag-over' : ''} ${this._dragFrom === index ? 'dragging' : ''}"
            @dragover=${(/** @type {DragEvent} */ e) => {
              if (this._dragFrom === null) return;
              e.preventDefault();
              if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
              if (this._dragOver !== index) { this._dragOver = index; this.requestUpdate(); }
            }}
            @drop=${(/** @type {DragEvent} */ e) => {
              if (this._dragFrom === null) return;
              e.preventDefault();
              const from = this._dragFrom;
              this._dragFrom = null;
              this._dragOver = null;
              this._moveTo(from, index);
            }}>
            ${this._renderSeries(series, index, sources.length)}
          </div>`)
        : html`<div class="empty">No series yet. Add one to plot an entity or a data source.</div>`}
    `;
  }
}

if (!customElements.get('lcards-chart-series-list-editor')) {
  customElements.define('lcards-chart-series-list-editor', LCARdSChartSeriesListEditor);
}
