/**
 * @fileoverview LCARdS Message Component
 *
 * Display informational messages, warnings, or errors in the editor.
 * Wraps ha-alert for consistency with legacy formbuilder.
 *
 * `message` is plain text: entity ids, attribute names, error texts and other
 * values from the user's YAML are shown as typed, never parsed as markup. Set
 * `markup` only for a message LCARdS wrote itself (a link, an emphasis) with no
 * user value interpolated unescaped.
 *
 * @example
 * <lcards-message
 *   type="info"
 *   title="Configuration Note"
 *   message="This card requires an entity to be selected.">
 * </lcards-message>
 */

import { LitElement, html, css } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

export class LCARdSMessage extends LitElement {

    static get properties() {
        return {
            type: { type: String },      // Message type: info, warning, error, success
            title: { type: String },     // Optional title
            message: { type: String },   // Message content (plain text)
            markup: { type: Boolean }    // message is LCARdS-written markup
        };
    }

    constructor() {
        super();
        this.type = 'info';
        this.title = '';
        this.message = '';
        this.markup = false;
    }

    static get styles() {
        return css`
            :host {
                display: block;
                margin-bottom: 12px;
            }

            .form-control {
                padding: 2px 8px;
            }
        `;
    }

    render() {
        return html`
            <div class="form-control">
                <ha-alert alert-type="${this.type}" .title="${this.title || ''}">
                    ${this.markup
                        // trusted-markup: only set by callers passing text LCARdS wrote (see the file header)
                        ? unsafeHTML(this.message)
                        : this.message}
                    <slot></slot>
                </ha-alert>
            </div>
        `;
    }
}

if (!customElements.get('lcards-message')) customElements.define('lcards-message', LCARdSMessage);
