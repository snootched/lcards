/**
 * @fileoverview LCARdS Form Section
 *
 * Collapsible section component for organizing form fields into logical groups.
 * Uses Home Assistant's ha-expansion-panel component.
 *
 * variant="guide": the editors' explainer (renderInfoGuide in info-guide.js):
 * the same section, dark, with the theme's primary colour on the border and
 * header, so it reads apart from settings sections.
 *
 * @example
 * <lcards-form-section
 *   header="Color Settings"
 *   description="Configure colors for different button states"
 *   ?expanded=${true}>
 *   ${FormField.renderField(this, 'style.color.default', { label: 'Default Color' })}
 *   ${FormField.renderField(this, 'style.color.active', { label: 'Active Color' })}
 * </lcards-form-section>
 */

import { LitElement, html, css } from 'lit';

export class LCARdSFormSection extends LitElement {

    static get properties() {
        return {
            header: { type: String },         // Section header text
            description: { type: String },    // Optional description
            expanded: { type: Boolean },      // Expanded state
            outlined: { type: Boolean },      // Show border
            leftChevron: { type: Boolean },   // Chevron position
            icon: { type: String },           // Icon for section header
            headerLevel: { type: Number },    // Header level (h1-h6)
            secondary: { type: String },      // Secondary text for header
            noCollapse: { type: Boolean },    // Disable collapsing
            compact: { type: Boolean },       // Use compact spacing
            nested: { type: Boolean },        // Use nested spacing
            variant: { type: String, reflect: true } // '' (settings) | 'guide' (explainer)
        };
    }

    constructor() {
        super();
        this.header = '';
        this.description = '';
        this.expanded = false;
        this.outlined = true;
        this.leftChevron = false;
        this.icon = '';
        this.headerLevel = 4;
        this.secondary = '';
        this.noCollapse = false;
        this.compact = false;
        this.nested = false;
        this.variant = '';
    }

    static get styles() {
        return css`
            :host {
                display: block;
                margin-bottom: var(--lcards-section-spacing, 16px);
            }

            ha-expansion-panel {
                border-radius: var(--ha-card-border-radius, var(--ha-border-radius-3xl));
                --expansion-panel-summary-padding: 0 var(--ha-space-2) 0 var(--ha-space-4);
                background-color: color-mix(
                    in srgb,
                    var(--secondary-background-color) 30%,
                    color-mix(in srgb, var(--primary-background-color) 25%, transparent)
                );
            }

            ha-expansion-panel[outlined] {
                border: var(--ha-border-width-md) solid var(--chip-background-color, #e0e0e0);
            }

            ha-expansion-panel[expanded] {
                background-color: color-mix(
                    in srgb,
                    var(--secondary-background-color) 30%,
                    color-mix(in srgb, var(--primary-background-color) 25%, transparent)
                );
            }

            /* Override focused state background */
            ha-expansion-panel:focus-within,
            ha-expansion-panel.focused {
                background-color: color-mix(
                    in srgb,
                    var(--secondary-background-color) 65%,
                    color-mix(in srgb, var(--primary-background-color) 35%, transparent)
                );
                --input-fill-color: color-mix(
                    in srgb,
                    var(--secondary-background-color) 65%,
                    color-mix(in srgb, var(--primary-background-color) 35%, transparent)
                );
            }

            .section-content {
                padding: var(--ha-space-3);
            }

            .section-content.compact,
            .section-content.nested {
                padding: var(--ha-space-2);
            }

            /* The icon, then the words in a column of their own: a long secondary text wraps beside the icon, not under it */
            [slot="header"] {
                display: flex;
                align-items: center;
                gap: var(--ha-space-1);
            }

            [slot="header"] > ha-icon {
                flex: none;
            }

            .header-text {
                min-width: 0;
            }

            /* Secondary text beside the header (a count, an entity id) */
            .header-secondary {
                margin-left: var(--ha-space-2);
                font-weight: var(--ha-font-weight-normal, 400);
                font-size: 0.9em;
                color: var(--secondary-text-color);
            }

            .section-description {
                font-size: var(--ha-font-size-m);
                color: var(--secondary-text-color, #727272);
                margin-bottom: var(--ha-space-3);
                line-height: 1.5;
            }

            ::slotted(*) {
                display: block;
            }

            /* Add spacing between ha-selector elements to prevent cramping when helper text is present */
            ::slotted(ha-selector) {
                margin-bottom: var(--ha-space-4);
            }

            /* Explainer (variant="guide"): dark, primary colour on border and header,
               staying dark when open or focused */
            :host([variant="guide"]) ha-expansion-panel,
            :host([variant="guide"]) ha-expansion-panel[expanded],
            :host([variant="guide"]) ha-expansion-panel:focus-within,
            :host([variant="guide"]) ha-expansion-panel.focused {
                background-color: var(--primary-background-color);
            }

            :host([variant="guide"]) ha-expansion-panel[outlined] {
                border-color: color-mix(in srgb, var(--primary-color) 50%, transparent);
            }

            :host([variant="guide"]) [slot="header"] {
                color: var(--primary-color);
                font-weight: var(--ha-font-weight-medium);
            }

            /* Icon spacing in headers */
            h1 ha-icon,
            h2 ha-icon,
            h3 ha-icon,
            h4 ha-icon,
            h5 ha-icon,
            h6 ha-icon {
                margin-right: var(--ha-space-2);
                vertical-align: middle;
            }
        `;
    }

    render() {
        // Build class list for section content
        const contentClasses = ['section-content'];
        if (this.compact) contentClasses.push('compact');
        if (this.nested) contentClasses.push('nested');

        return html`
            <ha-expansion-panel
                .header=${this.header}
                ?expanded=${this.expanded}
                ?outlined=${this.outlined}
                ?leftChevron=${this.leftChevron}
                .noCollapse=${this.noCollapse}
                .secondary=${this.secondary}
                @expanded-changed=${this._handleExpandedChange}>
                ${this.icon || this.secondary ? html`
                    <div slot="header">
                        ${this.icon ? html`<ha-icon icon="${this.icon}"></ha-icon>` : ''}
                        <div class="header-text">
                            <span>${this.header}</span>
                            ${this.secondary ? html`<span class="header-secondary">${this.secondary}</span>` : ''}
                        </div>
                    </div>
                ` : ''}
                <slot name="header-icons" slot="icons"></slot>
                <div class="${contentClasses.join(' ')}"
                    @closed=${(e) => e.stopPropagation()}>
                    ${this.description ? html`
                        <div class="section-description">${this.description}</div>
                    ` : ''}
                    <slot></slot>
                </div>
            </ha-expansion-panel>
        `;
    }

    /**
     * Handle expansion state change
     * @param {CustomEvent} ev - expanded-changed event
     * @private
     */
    _handleExpandedChange(ev) {
        // Stop propagation to prevent nested sections from affecting parents
        ev.stopPropagation();

        this.expanded = ev.detail.expanded;
        // Emit a non-bubbling event so parent sections don't react to nested toggles
        this.dispatchEvent(new CustomEvent('expanded-changed', {
            detail: { expanded: this.expanded },
            bubbles: false,
            composed: false
        }));
    }
}

if (!customElements.get('lcards-form-section')) customElements.define('lcards-form-section', LCARdSFormSection);
