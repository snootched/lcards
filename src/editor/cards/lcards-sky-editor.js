/**
 * @fileoverview LCARdS Sky Editor: whose sky, the time, the strips, the blocks, the look.
 */
import { html } from 'lit';
import { LCARdSBaseEditor } from '../base/LCARdSBaseEditor.js';
import { LCARdSFormFieldHelper as FormField } from '../components/shared/lcards-form-field.js';
import { PLACE_READINGS } from '../../core/places/readings.js';
import { readingName } from '../../forecast/forecast-model.js';
import { FACTS } from '../../sky/sky-model.js';
import '../components/shared/lcards-message.js';
import '../components/shared/lcards-form-section.js';

/** What goes up and down by the hour */
const OFFERED = ['cloud_coverage', 'uv_index', 'precipitation_probability', 'precipitation', 'humidity', 'wind_speed', 'wind_gust_speed', 'temperature', 'visibility'];
/** The strips a card without `readings` has */
const STRIPS = ['cloud_coverage', 'uv_index'];
/** @type {Record<string, string>} */
const FACT_NAMES = { daylight: 'Daylight', noon: 'Sun at its highest', moon: 'Moon', dark: 'Dark and clear' };

export class LCARdSSkyEditor extends LCARdSBaseEditor {
    constructor() {
        super();
        this.cardType = 'sky';
    }

    /** @protected */
    _getTabDefinitions() {
        return [{ label: 'Config', content: () => this._renderConfig() }, ...this._getUtilityTabs()];
    }

    /** A list as the picker gives it: the card's own default is left out of the config. @param {string} key @param {any[]} next @param {boolean} same @private */
    _pickList(key, next, same) {
        if (same) this._removeConfigPath(key);
        else this._setConfigValue(key, next);
    }

    /** A strip that stays keeps its own settings @param {string[]} picked @private */
    _pickReadings(picked) {
        const now = Array.isArray(this.config?.readings) ? this.config.readings : [];
        const next = picked.map((attribute) => now.find((/** @type {any} */ r) => r?.attribute === attribute) ?? { attribute });
        this._pickList('readings', next, JSON.stringify(next) === JSON.stringify(STRIPS.map((attribute) => ({ attribute }))));
    }

    /** @private */
    _renderConfig() {
        const picked = Array.isArray(this.config?.readings) ? this.config.readings.map((/** @type {any} */ r) => r?.attribute).filter(Boolean) : STRIPS;
        const options = [...new Set([...OFFERED.filter((a) => a in PLACE_READINGS), ...picked])].map((attribute) => ({ value: attribute, label: readingName({ attribute }) }));
        const facts = Array.isArray(this.config?.facts) ? this.config.facts : [...FACTS];
        const colors = Object.keys(this._getSchemaForPath('style.colors')?.properties ?? {});
        const sizes = ['height', 'width', 'min_height', 'min_width', 'max_height', 'max_width'];
        return html`
            <lcards-form-section header="Where" description="Whose sky" icon="mdi:weather-sunset" ?expanded=${true} outlined headerLevel="4">
                ${FormField.renderField(this, 'entity')}
                ${this._renderEntityKeyField()}
                ${this._renderPlaceFields()}
            </lcards-form-section>

            <lcards-form-section header="Contents" description="The strips under the horizon and the blocks beside it" icon="mdi:format-list-bulleted" ?expanded=${true} outlined headerLevel="4">
                <ha-selector data-field="readings" .hass=${this.hass} .label=${'Strips'} .required=${false}
                    .helper=${'A reading hour by hour, from the hourly forecast and, for a place, what was recorded.'}
                    .selector=${{ select: { mode: 'dropdown', multiple: true, reorder: true, options } }}
                    .value=${picked}
                    @value-changed=${(/** @type {any} */ e) => { e.stopPropagation(); this._pickReadings(e.detail.value ?? []); }}></ha-selector>
                <ha-selector data-field="facts" .hass=${this.hass} .label=${'Blocks'} .required=${false}
                    .helper=${'What stands beside the picture. With none the picture takes the whole width.'}
                    .selector=${{ select: { mode: 'dropdown', multiple: true, reorder: true, options: FACTS.map((value) => ({ value, label: FACT_NAMES[value] })) } }}
                    .value=${facts}
                    @value-changed=${(/** @type {any} */ e) => { e.stopPropagation(); const next = e.detail.value ?? []; this._pickList('facts', next, next.join() === FACTS.join()); }}></ha-selector>
            </lcards-form-section>

            <lcards-form-section header="Time" description="Where the line stands; the picture is the day it stands on" icon="mdi:timeline-clock-outline" ?expanded=${!!this.config?.cursor} outlined headerLevel="4">
                ${FormField.renderField(this, 'console')}
                ${FormField.renderField(this, 'cursor.offset')}
                ${FormField.renderField(this, 'cursor.color')}
            </lcards-form-section>

            <lcards-form-section header="Look" description="Sizes and colours" icon="mdi:palette-outline" ?expanded=${false} outlined headerLevel="4">
                ${FormField.renderField(this, 'style.font_size')}
                ${colors.map((name) => FormField.renderField(this, `style.colors.${name}`))}
            </lcards-form-section>

            <lcards-form-section header="Card Identification" description="Identification for rules engine targeting" icon="mdi:tag" ?expanded=${false} outlined headerLevel="4">
                ${FormField.renderField(this, 'id', { label: 'Card ID', helper: 'Unique identifier for rules engine targeting' })}
                ${FormField.renderField(this, 'tags', { label: 'Tags', helper: 'Tags for rules engine categorization' })}
            </lcards-form-section>

            <lcards-form-section header="Sizing" description="Override card dimensions" icon="mdi:resize" ?expanded=${false} outlined headerLevel="4">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--ha-space-2);">${sizes.map((name) => FormField.renderField(this, name))}</div>
                ${this._renderLayoutCardHint()}
            </lcards-form-section>
        `;
    }
}

if (!customElements.get('lcards-sky-editor')) customElements.define('lcards-sky-editor', LCARdSSkyEditor);
