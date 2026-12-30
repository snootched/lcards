/**
 * @fileoverview LCARdS Forecast Editor: the weather and its days, the readings, the console key, the look.
 */
import { html } from 'lit';
import { LCARdSBaseEditor } from '../base/LCARdSBaseEditor.js';
import { LCARdSFormFieldHelper as FormField } from '../components/shared/lcards-form-field.js';
import { PLACE_READINGS } from '../../core/places/readings.js';
import { readingName } from '../../forecast/forecast-model.js';
import '../components/shared/lcards-message.js';
import '../components/shared/lcards-form-section.js';

/** What a forecast says of a day that the card does not show already */
const OFFERED = ['wind_speed', 'wind_gust_speed', 'wind_bearing', 'humidity', 'pressure', 'cloud_coverage', 'uv_index', 'dew_point', 'apparent_temperature', 'visibility', 'precipitation', 'precipitation_probability'];

export class LCARdSForecastEditor extends LCARdSBaseEditor {
    constructor() {
        super();
        this.cardType = 'forecast';
    }

    /** @protected */
    _getTabDefinitions() {
        return [{ label: 'Config', content: () => this._renderConfig() }, ...this._getUtilityTabs()];
    }

    /** The readings as a list of names; one that stays keeps its own settings. @param {string[]} picked @private */
    _pickReadings(picked) {
        const now = Array.isArray(this.config?.readings) ? this.config.readings : [];
        const next = picked.map((attribute) => now.find((/** @type {any} */ r) => r?.attribute === attribute) ?? { attribute });
        if (next.length) this._setConfigValue('readings', next);
        else this._removeConfigPath('readings');
    }

    /** @private */
    _renderConfig() {
        const picked = (Array.isArray(this.config?.readings) ? this.config.readings : []).map((/** @type {any} */ r) => r?.attribute).filter(Boolean);
        const options = [...new Set([...OFFERED.filter((a) => a in PLACE_READINGS), ...picked])].map((attribute) => ({ value: attribute, label: readingName({ attribute }) }));
        const colors = Object.keys(this._getSchemaForPath('style.colors')?.properties ?? {});
        const sizes = ['height', 'width', 'min_height', 'min_width', 'max_height', 'max_width'];
        return html`
            <lcards-form-section header="Weather" description="Whose days, and how many" icon="mdi:weather-partly-cloudy" ?expanded=${true} outlined headerLevel="4">
                ${FormField.renderField(this, 'entity')}
                ${this._renderEntityKeyField()}
                ${this._renderPlaceFields()}
                ${FormField.renderField(this, 'days')}
            </lcards-form-section>

            <lcards-form-section header="Readings" description="A line under each day for each of these" icon="mdi:format-list-bulleted" ?expanded=${true} outlined headerLevel="4">
                <ha-selector data-field="readings" .hass=${this.hass} .label=${'Readings'} .required=${false}
                    .helper=${'The sky, the temperatures and the rain are always there. A reading the forecast does not have takes no line.'}
                    .selector=${{ select: { mode: 'dropdown', multiple: true, reorder: true, options } }}
                    .value=${picked}
                    @value-changed=${(/** @type {any} */ e) => { e.stopPropagation(); this._pickReadings(e.detail.value ?? []); }}></ha-selector>
                ${FormField.renderField(this, 'max_readings')}
            </lcards-form-section>

            <lcards-form-section header="Follow a timeline" description="Light the day a console key stands on, and move it with a tap" icon="mdi:timeline-clock-outline" ?expanded=${!!this.config?.control} outlined headerLevel="4">
                ${FormField.renderField(this, 'console')}
                ${FormField.renderField(this, 'control.key')}
            </lcards-form-section>

            <lcards-form-section header="Look" description="Sizes and colours" icon="mdi:palette-outline" ?expanded=${false} outlined headerLevel="4">
                ${FormField.renderField(this, 'style.font_size')}
                ${FormField.renderField(this, 'style.gap')}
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

if (!customElements.get('lcards-forecast-editor')) customElements.define('lcards-forecast-editor', LCARdSForecastEditor);
