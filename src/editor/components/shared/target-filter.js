/**
 * @fileoverview The fields for a target's `filter` (chart sources, data grid rows): keep
 * only the entities of a kind (domain, device class, unit, integration) from what a
 * label, area, device or floor brings in. Each field offers the values those entities
 * have now and takes others typed in. filterTargetIds (src/utils/ha-targets.js) applies it.
 */

import { html } from 'lit';
import { resolveTarget, filterTargetIds } from '../../../utils/ha-targets.js';

const list = (/** @type {any} */ v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** @typedef {{ key: string, label: string, read: (hass: any, id: string) => any }} FilterField */

/** @type {FilterField[]} The filter keys, their labels and how to read each from an entity. */
const FIELDS = [
    { key: 'domain', label: 'Only these domains', read: (_hass, id) => id.split('.')[0] },
    { key: 'device_class', label: 'Only these device classes', read: (hass, id) => hass?.states?.[id]?.attributes?.device_class },
    { key: 'unit_of_measurement', label: 'Only these units', read: (hass, id) => hass?.states?.[id]?.attributes?.unit_of_measurement },
    { key: 'integration', label: 'Only these integrations', read: (hass, id) => hass?.entities?.[id]?.platform }
];

/**
 * @param {Object} args
 * @param {any} args.hass
 * @param {any} args.target - the source's or row's target
 * @param {any} args.filter - its filter (or undefined)
 * @param {(filter: Object|undefined) => void} args.onChange - the new filter, undefined when empty
 * @param {string} [args.what] - what the entities become ("series", "rows")
 */
export function renderTargetFilter({ hass, target, filter, onChange, what = 'series' }) {
    const all = resolveTarget(hass, target);
    const kept = filterTargetIds(hass, all, filter, target);
    /** @type {Record<string, any>} */
    const current = filter && typeof filter === 'object' ? filter : {};
    const set = (/** @type {string} */ key, /** @type {any} */ value) => {
        const next = { ...current, [key]: Array.isArray(value) && value.length ? (value.length === 1 ? value[0] : value) : undefined };
        const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined));
        onChange(Object.keys(clean).length ? clean : undefined);
    };
    const filtered = Object.keys(current).length > 0;
    return html`
        ${FIELDS.map(({ key, label, read }) => {
            const seen = [...new Set(all.map((id) => read(hass, id)).filter((v) => v !== undefined && v !== null && v !== ''))].map(String).sort();
            const value = list(current[key]).map(String);
            const options = [...new Set([...seen, ...value])];
            return html`
                <ha-selector .required=${false} .hass=${hass} .label=${label} .value=${value}
                    .selector=${{ select: { multiple: true, custom_value: true, mode: 'dropdown', options } }}
                    @value-changed=${(/** @type {CustomEvent} */ e) => set(key, e.detail.value)}>
                </ha-selector>
            `;
        })}
        <div class="helper-text full">${filtered
            ? `${kept.length} of ${all.length} entities kept as ${what}. Entities picked by name always stay.`
            : `Empty: every entity the target brings in (${all.length} now). Pick a device class such as power to keep only those.`}</div>
    `;
}
