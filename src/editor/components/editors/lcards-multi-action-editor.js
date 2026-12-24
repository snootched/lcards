/**
 * @fileoverview LCARdS Multi-Action Editor
 *
 * Unified view for tap, hold, and double-tap actions.
 * Provides a single interface for configuring all three action types
 * with clear visual separation and context.
 *
 * @example
 * <lcards-multi-action-editor
 *   .hass=${this.hass}
 *   .actions=${{ tap_action, hold_action, double_tap_action }}
 *   @value-changed=${this._handleActionsChange}>
 * </lcards-multi-action-editor>
 */

import { LitElement, html, css } from 'lit';
import '../shared/lcards-form-section.js';
import './lcards-action-picker.js';

/** The timing keys each action takes (actionSchema in common-schemas.js), as number boxes. */
const TIMING_FIELDS = {
    hold_action: [
        { key: 'hold_time', label: 'Hold time', helper: 'How long to press before the hold action runs (default 500 ms)', min: 100, max: 5000, step: 50, unit: 'ms' },
        { key: 'repeat', label: 'Repeat every', helper: 'Run the hold action again at this interval while held (empty: no repeat)', min: 100, max: 5000, step: 50, unit: 'ms' },
        { key: 'repeat_limit', label: 'Repeat limit', helper: 'The most times one press runs the action, the first hold included (empty: no limit)', min: 1, max: 1000, step: 1 }
    ],
    double_tap_action: [
        { key: 'window', label: 'Double-tap window', helper: 'How long after a tap a second tap counts (default 300 ms); a single tap waits this long', min: 100, max: 1000, step: 10, unit: 'ms' }
    ]
};

export class LCARdSMultiActionEditor extends LitElement {

    static get properties() {
        return {
            hass: { type: Object },           // Home Assistant instance
            actions: { type: Object },        // { tap_action, hold_action, double_tap_action }
            defaults: { type: Object },       // the card's own defaults, e.g. { tap_action: { action: 'toggle' } }
            cardConsole: { attribute: false } // the card's console: what a set-state action with no console writes to
        };
    }

    constructor() {
        super();
        this.hass = null;
        this.actions = {};
        this.defaults = {};
        /** @type {string | undefined} */
        this.cardConsole = undefined;
    }

    /** @param {string} type @returns {{ action: string }} the card's action when the key is unset */
    _default(type) {
        return this.defaults?.[type] || { action: 'none' };
    }

    /** @param {string} type @returns {string} */
    _describe(type) {
        const verb = { tap_action: 'tapped', hold_action: 'held', double_tap_action: 'double-tapped' }[type];
        return `Action to perform when ${verb} (default: ${this._default(type).action.replace(/-/g, ' ')})`;
    }

    static get styles() {
        return css`
            :host {
                display: block;
            }

            .action-section {
                margin-bottom: var(--lcards-section-spacing, 16px);
            }

            .timing {
                display: grid;
                gap: var(--ha-space-2);
                margin-top: var(--ha-space-3);
            }
        `;
    }

    render() {
        // An unset action shows what the card does without it (a button toggles)
        const tapAction = this.actions.tap_action || this._default('tap_action');
        const holdAction = this.actions.hold_action || this._default('hold_action');
        const doubleTapAction = this.actions.double_tap_action || this._default('double_tap_action');

        return html`
            <div class="action-section">
                <lcards-form-section
                    header="Tap Action"
                    icon="mdi:gesture-tap"
                    description=${this._describe('tap_action')}
                    ?expanded=${true}
                    ?outlined=${true}
                    headerLevel="5">

                    <lcards-action-picker
                        .hass=${this.hass}
                        .cardConsole=${this.cardConsole}
                        .value=${tapAction}
                        @value-changed=${(e) => this._handleActionChange('tap_action', e)}>
                    </lcards-action-picker>
                </lcards-form-section>
            </div>

            <div class="action-section">
                <lcards-form-section
                    header="Hold Action"
                    icon="mdi:gesture-tap-hold"
                    description=${this._describe('hold_action')}
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <lcards-action-picker
                        .hass=${this.hass}
                        .cardConsole=${this.cardConsole}
                        .value=${holdAction}
                        @value-changed=${(e) => this._handleActionChange('hold_action', e)}>
                    </lcards-action-picker>
                    ${this._renderTiming('hold_action', holdAction)}
                </lcards-form-section>
            </div>

            <div class="action-section">
                <lcards-form-section
                    header="Double-Tap Action"
                    icon="mdi:gesture-double-tap"
                    description=${this._describe('double_tap_action')}
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <lcards-action-picker
                        .hass=${this.hass}
                        .cardConsole=${this.cardConsole}
                        .value=${doubleTapAction}
                        @value-changed=${(e) => this._handleActionChange('double_tap_action', e)}>
                    </lcards-action-picker>
                    ${this._renderTiming('double_tap_action', doubleTapAction)}
                </lcards-form-section>
            </div>
        `;
    }

    /**
     * The timing fields of a hold or double-tap action (hold_time, repeat,
     * repeat_limit; window), shown once the action does something. Number boxes
     * like the schema's (src/cards/schemas/common-schemas.js actionSchema).
     * @param {string} type - 'hold_action' or 'double_tap_action'
     * @param {any} action
     */
    _renderTiming(type, action) {
        if (!action?.action || action.action === 'none') return '';
        const fields = TIMING_FIELDS[type] || [];
        return html`
            <div class="timing">
                ${fields.map(f => html`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{ number: { mode: 'box', min: f.min, max: f.max, step: f.step, unit_of_measurement: f.unit } }}
                        .label=${f.label}
                        .helper=${f.helper}
                        .value=${action[f.key]}
                        @value-changed=${(e) => this._handleTimingChange(type, f.key, e)}>
                    </ha-selector>
                `)}
            </div>
        `;
    }

    /**
     * One timing field changed: set or clear the key on that action.
     * @param {string} type
     * @param {string} key
     * @param {CustomEvent} event
     * @private
     */
    _handleTimingChange(type, key, event) {
        event.stopPropagation();
        const value = event.detail.value;
        const action = { ...(this.actions[type] || this._default(type)) };
        if (value === undefined || value === null || value === '') delete action[key];
        else action[key] = value;
        this._commit({ ...this.actions, [type]: action });
    }

    /**
     * Handle action change for a specific action type
     * @param {string} actionType - Action type ('tap_action', 'hold_action', 'double_tap_action')
     * @param {CustomEvent} event - value-changed event from action editor
     * @private
     */
    _handleActionChange(actionType, event) {
        // Stop the inner action-editor event from bubbling
        event.stopPropagation();

        let actionValue = event.detail.value;
        // Home Assistant's action editor writes a new object when the action type
        // changes: keep this action's timing keys on it
        const previous = this.actions[actionType];
        if (actionValue?.action && actionValue.action !== 'none' && previous) {
            const kept = Object.fromEntries((TIMING_FIELDS[actionType] || [])
                .filter(f => previous[f.key] !== undefined && actionValue[f.key] === undefined)
                .map(f => [f.key, previous[f.key]]));
            actionValue = { ...actionValue, ...kept };
        }

        // Build updated actions object
        const updatedActions = { ...this.actions };

        // The card's own default (none, or a button's toggle) leaves the key out;
        // anything else is written, so None on a button that would toggle sticks
        if (!actionValue || JSON.stringify(actionValue) === JSON.stringify(this._default(actionType))) {
            delete updatedActions[actionType];
        } else {
            // Only add action if it's actually configured with something meaningful
            updatedActions[actionType] = actionValue;
        }

        this._commit(updatedActions);
    }

    /**
     * Keep the new actions and tell the editor.
     * @param {Record<string, any>} updatedActions
     * @private
     */
    _commit(updatedActions) {
        this.actions = updatedActions;
        // Dispatch value-changed event with all actions
        this.dispatchEvent(new CustomEvent('value-changed', {
            detail: { value: updatedActions },
            bubbles: true,
            composed: true
        }));
    }
}

if (!customElements.get('lcards-multi-action-editor')) customElements.define('lcards-multi-action-editor', LCARdSMultiActionEditor);
