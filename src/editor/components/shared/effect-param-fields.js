/**
 * Shared pieces of the screen effect parameter fields (a preset's
 * `params_schema`), used by the Alert Studio and the Connectivity tab.
 *
 * @module editor/components/shared/effect-param-fields
 */
import { html } from 'lit';
import './lcards-asset-source-picker.js';

/**
 * The specs to show: a spec with `when: { key, equals }` only while that
 * parameter (or its default) has that value.
 * @param {any[]} specs - params_schema
 * @param {(key: string) => unknown} valueOf - the layer's value, else the preset's default
 * @returns {any[]}
 */
export function visibleParamSpecs(specs, valueOf) {
    return (specs ?? []).filter((spec) => !spec.when || valueOf(spec.when.key) === spec.when.equals);
}

/**
 * A `model` spec: a 3D model file, picked as astrometrics picks one (the
 * built-in library, a path or URL, or the media browser).
 * @param {{ hass: any, spec: any, value: string, onChange: (value: string | undefined) => void }} o
 */
export function renderModelParamField({ hass, spec, value, onChange }) {
    return html`
        <lcards-asset-source-picker
            .hass=${hass}
            .value=${value}
            .label=${spec.label}
            .assetTypes=${['model']}
            .accept=${['model/*']}
            .assetLabel=${'Built-in model'}
            .assetHelper=${spec.helper ?? ''}
            .customHelper=${'A .glb or .gltf file: /local/... (in /config/www) or an https:// URL.'}
            .mediaHelper=${'Your own models: put .glb files in /config/www/lcards/models, then find them under LCARdS, My models.'}
            @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); onChange(e.detail.value || undefined); }}>
        </lcards-asset-source-picker>
    `;
}
