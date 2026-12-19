/**
 * "Follow an entity" for an editor field: the link button beside a setting that
 * can follow one, and the panel a setting shows while it does (the same control
 * the Astrometrics Studio has for its bindings).
 *
 * A card setting follows an entity as `{ map_range: { entity, attribute, input,
 * output, clamp } }` (src/core/bindings/dynamic-values.js). The panel edits the
 * keys of the `map_range` it finds and leaves any other key in it alone.
 *
 * @module editor/components/shared/follow-entity-field
 */
import { html, nothing } from 'lit';
import './lcards-form-section.js';
import './lcards-color-picker.js';
import { takesMapRange, followKind } from '../../../cards/schemas/dynamic-values-schema.js';
import { isMapRangeValue } from '../../../core/bindings/dynamic-values.js';

export { isMapRangeValue };

/**
 * Whether the field at a schema can follow an entity in this editor.
 * @param {any} editor - needs _setConfigValue and _removeConfigPath
 * @param {any} schema - the setting's schema as the card schema has it
 * @returns {boolean}
 */
export function canFollow(editor, schema) {
    return typeof editor?._setConfigValue === 'function' && typeof editor?._removeConfigPath === 'function' && takesMapRange(schema);
}

/**
 * The `map_range` a setting starts with when it is linked: the entity's 0 to 100
 * onto a range that ends at the setting's current value.
 * @param {any} schema @param {any} current - the setting's value until now
 * @returns {{ map_range: Record<string, any> }}
 */
export function startMapRange(schema, current) {
    if (followKind(schema) === 'color') {
        const from = typeof current === 'string' && current ? current : 'var(--lcars-blue)';
        return { map_range: { input: [0, 100], output: [from, 'var(--lcars-red)'] } };
    }
    const num = typeof current === 'number' && Number.isFinite(current) ? current : null;
    const low = Number.isFinite(schema?.minimum) ? schema.minimum : 0;
    const high = num !== null && num > low ? num : Number.isFinite(schema?.maximum) ? schema.maximum : 100;
    return { map_range: { input: [0, 100], output: [low, high] } };
}

/**
 * A field with the "Follow an entity" button beside it.
 * @param {any} editor @param {string} path @param {any} schema @param {any} current @param {any} field - the field's template
 */
export function renderFollowButton(editor, path, schema, current, field) {
    const link = () => {
        // an object value (a width per side) goes first: a merge would keep its keys beside map_range
        if (current && typeof current === 'object') editor._removeConfigPath(path);
        editor._setConfigValue(path, startMapRange(schema, current));
    };
    return html`
        <div class="follow-field" data-follow=${path} style="display: flex; align-items: flex-start; gap: var(--ha-space-1);">
            <div style="flex: 1; min-width: 0;">${field}</div>
            <ha-icon-button data-follow-link=${path} .label=${'Follow an entity'} title="Follow an entity" @click=${link}>
                <ha-icon icon="mdi:link-variant"></ha-icon>
            </ha-icon-button>
        </div>`;
}

/**
 * The panel of a setting that follows an entity.
 * @param {any} editor @param {string} path @param {any} schema @param {{ map_range: Record<string, any> }} value
 * @param {string} label
 * @param {'number' | 'color'} [kind] - for a caller that knows it without a schema (a colour section)
 */
export function renderFollowPanel(editor, path, schema, value, label, kind) {
    const mr = value.map_range ?? {};
    const color = (kind ?? followKind(schema)) === 'color';
    const back = color ? 'Back to a colour' : 'Back to a number';
    /** @param {string} key @param {any} v - undefined takes the key out */
    const put = (key, v) => {
        if (v === undefined || v === null || v === '') editor._removeConfigPath(`${path}.map_range.${key}`);
        else editor._setConfigValue(`${path}.map_range.${key}`, v);
    };
    const selector = (/** @type {string} */ key, /** @type {any} */ sel, /** @type {any} */ v, /** @type {string} */ fieldLabel, /** @type {string} */ fieldHelper, /** @type {(v: any) => void} */ change) => html`
        <ha-selector data-follow-key=${`${path}~${key}`} .hass=${editor.hass} .selector=${sel} .value=${v} .label=${fieldLabel} .helper=${fieldHelper} .required=${false}
            @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); change(e.detail?.value); }}></ha-selector>`;
    /** @param {'input' | 'output'} key @param {number} i @param {any} v */
    const putEnd = (key, i, v) => {
        const ends = Array.isArray(mr[key]) ? [...mr[key]] : (key === 'input' ? [0, 100] : [undefined, undefined]);
        ends[i] = v;
        // the list is replaced whole (a merge of lists is not by index)
        editor._removeConfigPath(`${path}.map_range.${key}`);
        editor._setConfigValue(`${path}.map_range.${key}`, ends.map((x) => x ?? (color ? '' : 0)));
    };
    const number = (/** @type {'input' | 'output'} */ key, /** @type {number} */ i, /** @type {string} */ l, /** @type {string} */ h) =>
        selector(`${key}${i}`, { number: { mode: 'box', step: 'any' } }, Array.isArray(mr[key]) ? mr[key][i] : undefined, l, h, (v) => {
            const n = v === '' || v === null || v === undefined ? undefined : Number(v);
            putEnd(key, i, Number.isFinite(n) ? n : undefined);
        });
    const colour = (/** @type {number} */ i, /** @type {string} */ l) => html`
        <div data-follow-key=${`${path}~output${i}`}>
            <label class="field-label">${l}</label>
            <lcards-color-picker .hass=${editor.hass} .value=${Array.isArray(mr.output) ? (mr.output[i] ?? '') : ''}
                @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); putEnd('output', i, e.detail?.value || undefined); }}></lcards-color-picker>
        </div>`;
    const row = 'display: grid; grid-template-columns: 1fr 1fr; gap: var(--ha-space-3);';
    const entityId = mr.entity || mr.entity_id || editor.config?.entity || '';
    return html`
        <lcards-form-section data-follow=${path} header=${`${label}: follows an entity`} icon="mdi:link-variant" nested outlined ?expanded=${true}>
            <ha-icon-button slot="header-icons" data-follow-unlink=${path} .label=${back} title=${back}
                @click=${(/** @type {Event} */ e) => { e.stopPropagation(); editor._removeConfigPath(path); }}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
            <div style="display: grid; gap: var(--ha-space-3);">
                ${selector('entity', { entity: {} }, mr.entity || mr.entity_id || undefined, 'Entity',
                    'Empty: the card\'s own entity.', (v) => {
                        // written under the key the config already uses
                        put(mr.entity_id !== undefined && mr.entity === undefined ? 'entity_id' : 'entity', v || undefined);
                        if (mr.attribute !== undefined) put('attribute', undefined);
                    })}
                ${entityId ? selector('attribute', { attribute: { entity_id: entityId } }, mr.attribute, 'Attribute',
                    'Follow this attribute instead of the state.', (v) => put('attribute', v || undefined)) : nothing}
                <div style=${row}>
                    ${number('input', 0, 'Entity low', 'The entity\'s number at the low end')}
                    ${number('input', 1, 'Entity high', 'The entity\'s number at the high end')}
                </div>
                <div style=${row}>
                    ${color ? colour(0, `${label} at entity low`) : number('output', 0, `${label} at entity low`, '')}
                    ${color ? colour(1, `${label} at entity high`) : number('output', 1, `${label} at entity high`, '')}
                </div>
                ${color ? nothing : selector('clamp', { boolean: {} }, mr.clamp !== false, 'Clamp',
                    'Off: values past the entity range carry on past the ends.', (v) => put('clamp', v ? undefined : false))}
            </div>
        </lcards-form-section>`;
}

/** @type {WeakMap<any, { editor: any, off: () => void }>} */
const watched = new WeakMap();

/**
 * Re-render a sub-editor when its card editor's config changes. The follow
 * button and panel write through the card editor, which does not re-render a
 * child whose properties stayed the same. Call from `updated()` (the editor
 * may be set after connect) and `unwatchEditorConfig()` on disconnect.
 * @param {any} host - the sub-editor (has `editor`)
 * @param {() => void} [onChange] - runs before the re-render (reload a copy of the config)
 */
export function watchEditorConfig(host, onChange) {
    const editor = host.editor;
    const now = watched.get(host);
    if (now?.editor === editor) return;
    now?.off();
    watched.delete(host);
    if (typeof editor?.addEventListener !== 'function') return;
    const handler = () => { onChange?.(); host.requestUpdate(); };
    editor.addEventListener('config-changed', handler);
    watched.set(host, { editor, off: () => editor.removeEventListener('config-changed', handler) });
}

/** @param {any} host */
export function unwatchEditorConfig(host) {
    watched.get(host)?.off();
    watched.delete(host);
}
