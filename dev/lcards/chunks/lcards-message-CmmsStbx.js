var _=Object.defineProperty;var z=(i,r,e)=>r in i?_(i,r,{enumerable:true,configurable:true,writable:true,value:e}):i[r]=e;var l=(i,r)=>_(i,"name",{value:r,configurable:true});var w=(i,r,e)=>z(i,typeof r!="symbol"?r+"":r,e);import{g as c,b as s,i as h,db as k,l as F,I as $,H as C,cz as S}from"./lcards-main-ObCcYsJJ.js";import"./lcards-form-section-B9rKtF-3.js";/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const L=l(i=>i.strings===void 0,"r"),V={},O=l((i,r=V)=>i._$AH=r,"p"),E=c`
  /* The info guide's body (renderInfoGuide: an lcards-form-section variant="guide") */
  .info-guide-body {
    color: var(--primary-text-color);
    font-size: 14px;
    line-height: 1.6;
  }

  .info-guide-body > :first-child {
    margin-top: 0;
  }

  .info-guide-body p {
    margin: 0 0 var(--ha-space-3);
    max-width: 75ch;
  }

  .info-guide-body ul,
  .info-guide-body ol {
    margin: 0 0 var(--ha-space-3);
    padding-left: var(--ha-space-5);
    max-width: 75ch;
  }

  .info-guide-body li {
    margin-bottom: var(--ha-space-1);
  }

  .info-guide-body code {
    background: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
    padding: 1px 6px;
    border-radius: var(--ha-border-radius-sm);
    font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
    font-size: 13px;
  }

  .info-guide-body a,
  .info-guide-links a {
    color: var(--primary-color);
  }

  .info-guide-example {
    background: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    border-radius: var(--ha-border-radius-sm);
    padding: var(--ha-space-2) var(--ha-space-3);
    margin: 0 0 var(--ha-space-3);
    font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
    font-size: 13px;
    white-space: pre;
    overflow-x: auto;
  }

  .info-guide-tip {
    margin: 0 0 var(--ha-space-3);
    padding: var(--ha-space-2) var(--ha-space-3);
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
    border-radius: var(--ha-border-radius-sm);
  }

  .info-guide-note {
    margin: 0 0 var(--ha-space-3);
    color: var(--secondary-text-color);
    font-size: 13px;
  }

  .info-guide-links {
    display: flex;
    gap: var(--ha-space-4);
    flex-wrap: wrap;
  }

  .info-guide-body lcards-message {
    display: block;
    margin-top: var(--ha-space-2);
  }
`,T=c`
    :host {
        display: block;
        padding: 0;
        background: var(--card-background-color, #fff);
    }

    .editor-container {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-2);
    }

    .tab-bar {
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color, #e0e0e0);
        margin-bottom: var(--ha-space-3);
    }

    .tab-content {
        padding: var(--ha-space-2) 0;
        min-height: 400px;
    }

    /* HA tab group styling */
    ha-tab-group {
        display: block;
        margin-bottom: 0;
        padding: var(--ha-space-3) 0;
    }

    /* Form field spacing */
    .form-field {
        margin-bottom: var(--lcards-section-spacing, 16px);
    }

    /* Common tab content container (used in Effects tabs, etc.) */
    .tab-content-container {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-4);
    }

    /* Section spacing with CSS variables for density control */
    .section {
        margin-bottom: var(--lcards-section-spacing, 16px);
    }

    .section-header {
        font-size: var(--ha-font-size-l);
        font-weight: 500;
        margin-bottom: var(--ha-space-3);
        color: var(--primary-text-color, #212121);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color, #e0e0e0);
        padding-bottom: var(--ha-space-2);
    }

    .section-description {
        font-size: var(--ha-font-size-m);
        color: var(--secondary-text-color, #727272);
        margin-bottom: var(--ha-space-3);
        line-height: 1.5;
    }

    .form-row {
        margin-bottom: var(--lcards-section-spacing, 16px);
        display: grid;
        grid-template-columns: 100%;
        grid-gap: var(--ha-space-2);
    }

    .form-row.two-controls {
        grid-template-columns: 50% 50%;
    }

    .form-row-group {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--ha-space-3);
        margin-bottom: var(--lcards-section-spacing, 16px);
    }

    .form-row label {
        font-weight: 500;
        color: var(--primary-text-color, #212121);
        font-size: var(--ha-font-size-m);
        display: block;
        padding: 2px var(--ha-space-2);
    }

    .form-control {
        padding: 2px var(--ha-space-2);
        border-radius: 10px;
        box-sizing: border-box;
    }

    .helper-text {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color, #727272);
        margin-top: var(--ha-space-1);
        line-height: 1.4;
        padding: 0 var(--ha-space-2);
    }

    .error-message {
        color: var(--error-color, #f44336);
        background: color-mix(in srgb, var(--error-color, #db4437) 10%, transparent);
        padding: var(--ha-space-2) var(--ha-space-3);
        border-radius: var(--ha-border-radius-sm);
        margin: var(--ha-space-2) 0;
        font-size: var(--ha-font-size-m);
    }

    .error-message ul {
        margin: var(--ha-space-2) 0 0 0;
        padding-left: var(--ha-space-5);
    }

    .error-message li {
        margin: var(--ha-space-1) 0;
    }

    .warning-message {
        color: var(--warning-color, #ff9800);
        background: color-mix(in srgb, var(--warning-color, #ffa600) 10%, transparent);
        padding: var(--ha-space-2) var(--ha-space-3);
        border-radius: var(--ha-border-radius-sm);
        margin: var(--ha-space-2) 0;
        font-size: var(--ha-font-size-m);
    }

    .info-message {
        color: var(--info-color, #2196f3);
        background: color-mix(in srgb, var(--info-color, #039be5) 10%, transparent);
        padding: var(--ha-space-2) var(--ha-space-3);
        border-radius: var(--ha-border-radius-sm);
        margin: var(--ha-space-2) 0;
        font-size: var(--ha-font-size-m);
    }

    /* Info card - standardized launcher card for tabs (Theme Browser, Provenance, Templates) */
    .info-card {
        background: var(--primary-background-color);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-card-border-radius, 12px);
        padding: var(--ha-space-6);
        margin-bottom: var(--lcards-section-spacing, 16px);
        box-shadow: var(--ha-box-shadow-s);
    }

    .info-card h3 {
        margin: 0 0 var(--ha-space-3) 0;
        color: var(--primary-text-color);
        font-size: 18px;
        font-weight: 500;
    }

    .info-card p {
        margin: var(--ha-space-2) 0;
        color: var(--secondary-text-color);
        line-height: 1.5;
    }

    .info-card code {
        background: var(--secondary-background-color);
        padding: 2px 6px;
        border-radius: 3px;
        font-family: 'Roboto Mono', monospace;
        font-size: 13px;
    }

    .info-card-content {
        margin-bottom: var(--ha-space-4);
    }

    .info-card-actions {
        display: flex;
        justify-content: flex-end;
        padding-top: var(--ha-space-2);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
        gap: var(--ha-space-2);
    }

    ha-input,
    ha-selector,
    ha-entity-picker {
        width: 100%;
    }

    /* Expansion panel styling to match legacy */
    ha-expansion-panel {
        margin-bottom: 10px;
        border-radius: var(--ha-card-border-radius, var(--ha-border-radius-3xl));
    }

    ha-expansion-panel[outlined] {
        border: var(--ha-border-width-md) solid var(--chip-background-color, #e0e0e0);
    }

    ha-expansion-panel[expanded] {
        background-color: var(--chip-background-color, #f5f5f5);
    }

    /* Icon spacing in headers - increased padding */
    h1 ha-icon,
    h2 ha-icon,
    h3 ha-icon,
    h4 ha-icon,
    h5 ha-icon,
    h6 ha-icon {
        margin-right: var(--lcards-icon-spacing, 12px);
        vertical-align: middle;
    }

    .button-group {
        display: flex;
        gap: var(--ha-space-2);
        margin-top: var(--ha-space-4);
    }

    .button-group mwc-button {
        flex: 1;
    }

    /* Monaco editor container */
    .monaco-container {
        height: 500px;
        border: var(--ha-border-width-sm) solid var(--divider-color, #e0e0e0);
        border-radius: var(--ha-border-radius-sm);
        overflow: hidden;
    }

    /* Horizontal rule styling */
    hr {
        width: 95%;
        border: var(--ha-border-width-sm) solid var(--chip-background-color, #e0e0e0);
        margin: var(--ha-space-4) auto;
    }

    /* YAML Editor Validation Errors */
    .validation-errors {
        margin-top: var(--ha-space-4);
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-2);
    }

    .validation-errors ha-alert {
        margin: 0;
    }

    /* Density Variants */

    /* Nested Section Spacing - tighter spacing for nested sections */
    lcards-form-section lcards-form-section {
        margin-bottom: var(--ha-space-2);
    }

    /* Section Content Variants */
    .section-content.nested {
        padding: var(--ha-space-2);
    }

    .section-content.compact {
        padding: var(--ha-space-2);
    }

    /* Compact Form Field Variant */
    .form-field.compact {
        margin-bottom: var(--ha-space-2);
        gap: 6px;
    }

    /* Form Row Variants */
    .form-row.compact {
        margin-bottom: var(--ha-space-2);
    }

    .form-row.nested {
        margin-bottom: var(--ha-space-2);
    }

    /* Responsive design */
    @media (max-width: 768px) {
        :host {
            padding: var(--ha-space-3);
        }

        .form-row-group,
        .form-row.two-controls {
            grid-template-columns: 1fr;
        }
    }


    ${E}
`,A=c`
  /* Status banners (tinted, outlined), for state the user should see at once. */
  .banner {
    display: flex;
    align-items: center;
    gap: var(--ha-space-3);
    padding: var(--ha-space-3) var(--ha-space-4);
    border-radius: var(--ha-border-radius-md);
    font-size: 0.9em;
    color: var(--primary-text-color);
  }
  .banner.info {
    background: color-mix(in srgb, var(--info-color, #03a9f4) 12%, transparent);
    border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--info-color, #03a9f4) 35%, transparent);
  }
  .banner.warning {
    background: color-mix(in srgb, var(--warning-color, #ff9800) 15%, transparent);
    border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--warning-color, #ff9800) 40%, transparent);
  }
  .banner.error {
    background: color-mix(in srgb, var(--error-color, #f44336) 15%, transparent);
    border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--error-color, #f44336) 40%, transparent);
  }
  .banner.success {
    background: color-mix(in srgb, var(--success-color, #4caf50) 15%, transparent);
    border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--success-color, #4caf50) 40%, transparent);
  }

  /* Helper text under a field or a section. */
  .hint {
    font-size: var(--ha-font-size-s);
    line-height: 1.4;
    color: var(--secondary-text-color);
  }
`,H=c`
  /* The inset content area: a darker card the content sits in. */
  .studio-layout,
  .inset-surface {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--primary-background-color);
    min-height: 0;
    border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
    padding: var(--ha-space-4);
  }

  /* The inset area's scrolling column; the gap spaces sections. */
  .scrollable-body,
  .scroll-body {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    gap: var(--ha-space-4);
    padding-bottom: var(--ha-space-2);
    /* lcards-form-section's own margin is replaced by the gap */
    --lcards-section-spacing: 0;
  }

  ${A}
`;function q({header:i,body:r,icon:e="mdi:information-outline",open:a=false,id:t=void 0}){return s`
        <lcards-form-section
            variant="guide"
            class="info-guide"
            data-guide=${t??i}
            header=${i}
            icon=${e}
            ?expanded=${a}
            outlined>
            <div class="info-guide-body">${r}</div>
        </lcards-form-section>
    `}l(q,"renderInfoGuide");const v=class v2 extends h{static get properties(){return{value:{type:String},label:{type:String},helper:{type:String},disabled:{type:Boolean}}}constructor(){super(),this.value="center",this.label="",this.helper="",this.disabled=false}static get styles(){return c`
            :host {
                display: block;
            }

            .position-picker {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .label {
                font-weight: 500;
                color: var(--primary-text-color, #212121);
                font-size: 14px;
                padding: 2px 8px;
            }

            .grid-container {
                display: flex;
                gap: 12px;
                align-items: center;
                padding: 8px;
            }

            .position-grid {
                display: grid;
                grid-template-columns: repeat(3, 40px);
                grid-template-rows: repeat(3, 40px);
                gap: 6px;
                background: var(--card-background-color, #fff);
                border: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                border-radius: 8px;
                padding: 8px;
            }

            .position-cell {
                width: 40px;
                height: 40px;
                border: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                border-radius: 6px;
                background: var(--disabled-text-color, #9e9e9e);
                cursor: pointer;
                transition: all 0.2s ease;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
            }

            .position-cell:hover:not(.disabled) {
                background: var(--primary-color, #03a9f4);
                border-color: var(--primary-color, #03a9f4);
                transform: scale(1.05);
            }

            .position-cell.selected {
                background: var(--primary-color, #03a9f4);
                border-color: var(--primary-color, #03a9f4);
                box-shadow: 0 0 0 2px var(--primary-color, #03a9f4);
            }

            .position-cell.selected::after {
                content: '✓';
                color: white;
                font-size: 24px;
                font-weight: bold;
            }

            .position-cell.disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }

            .position-label {
                font-size: 12px;
                color: var(--secondary-text-color, #727272);
                min-width: 120px;
                padding: 8px;
                background: var(--secondary-background-color, #fafafa);
                border-radius: 4px;
                text-align: center;
            }

            .helper-text {
                font-size: 12px;
                color: var(--secondary-text-color, #727272);
                line-height: 1.4;
                padding: 0 8px;
            }
        `}_getPositionValue(r,e){return[["top-left","top-center","top-right"],["center-left","center","center-right"],["bottom-left","bottom-center","bottom-right"]][r][e]}_getGridCoordinates(r){const e={top:"top-center",bottom:"bottom-center",left:"center-left",right:"center-right","left-center":"center-left","right-center":"center-right"}[r]||r;return{"top-left":[0,0],"top-center":[0,1],"top-right":[0,2],"center-left":[1,0],center:[1,1],"center-right":[1,2],"bottom-left":[2,0],"bottom-center":[2,1],"bottom-right":[2,2]}[e]||[1,1]}_formatPositionLabel(r){return r?r.split("-").map(e=>e.charAt(0).toUpperCase()+e.slice(1)).join(" "):"None"}_isSelected(r,e){const[a,t]=this._getGridCoordinates(this.value);return r===a&&e===t}_handleCellClick(r,e){if(this.disabled)return;const a=this._getPositionValue(r,e);this.value=a,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:a},bubbles:true,composed:true}))}render(){return s`
            <div class="position-picker">
                ${this.label?s`
                    <div class="label">${this.label}</div>
                `:""}

                <div class="grid-container">
                    <div class="position-grid">
                        ${[0,1,2].map(r=>s`
                            ${[0,1,2].map(e=>s`
                                <div
                                    class="position-cell ${this._isSelected(r,e)?"selected":""} ${this.disabled?"disabled":""}"
                                    @click=${()=>this._handleCellClick(r,e)}
                                    title=${this._formatPositionLabel(this._getPositionValue(r,e))}>
                                </div>
                            `)}
                        `)}
                    </div>

                    <div class="position-label">
                        ${this._formatPositionLabel(this.value)}
                    </div>
                </div>

                ${this.helper?s`
                    <div class="helper-text">${this.helper}</div>
                `:""}
            </div>
        `}};l(v,"LCARdSPositionPicker");let g=v;customElements.get("lcards-position-picker")||customElements.define("lcards-position-picker",g);const I=c`
  :host {
    --ha-generic-picker-width: max(var(--body-width, 0px), 480px);
    --ha-generic-picker-max-width: max(var(--body-width, 0px), 480px);
  }
`,N="/lcards-config",P=l(i=>`${N}?tab=${encodeURIComponent(i)}`,"configPanelTab"),b=class b2 extends h{constructor(){super();w(this,"_valueRenderer",l(e=>{const a=(this._fontOptions||[]).find(t=>t.value===e);return s`<span slot="headline">${(a==null?void 0:a.label)??e}</span>`},"_valueRenderer"));this.hass=void 0,this.value="",this.disabled=false,this.showPreview=false,this.label="Font Family",this.helper="",this._isCustomMode=false,this._displayValue="",this._installed=new Set,this._onFontsChanged=()=>this._refreshFonts()}static get properties(){return{hass:{type:Object},value:{type:String},disabled:{type:Boolean},showPreview:{type:Boolean},label:{type:String},helper:{type:String},_isCustomMode:{type:Boolean,state:true},_installed:{attribute:false,state:true},_displayValue:{type:String,state:true}}}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("lcards-fonts-changed",this._onFontsChanged)}_refreshFonts(){var a,t,o;const e=(t=(a=window.lcards)==null?void 0:a.core)==null?void 0:t.assetManager;e&&(this._fontOptions=k(e.listFonts(),this._installed),this.requestUpdate(),e.listInstalledUserFonts(this.hass??((o=document.querySelector("home-assistant"))==null?void 0:o.hass)).then(d=>{this._installed=d,this._fontOptions=k(e.listFonts(),d),this._isCustomMode&&this._isKnownFont(this._displayValue)&&(this._isCustomMode=false),this.requestUpdate()}))}static get styles(){return[c`
            :host {
                display: block;
            }

            .font-selector {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .selector-row {
                display: flex;
                gap: 8px;
                align-items: flex-end;
            }

            .selector-main {
                flex: 1;
            }

            .toggle-button {
                flex-shrink: 0;
            }

            .preview {
                margin-top: 8px;
                padding: 12px;
                border: var(--ha-border-width-sm) solid var(--divider-color, #e0e0e0);
                border-radius: var(--ha-card-border-radius, 12px);
                background: var(--primary-background-color, #fff);
                font-size: 16px;
                text-align: center;
            }

            .input-label {
                font-size: var(--ha-font-size-s);
                font-weight: 500;
                color: var(--secondary-text-color, #727272);
                padding: 0 8px;
                margin-bottom: 4px;
            }

            .helper-text {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #727272);
                padding: 0 8px;
            }

            .byof-note code {
                font-family: var(--ha-font-family-code);
            }

            .migration-notice {
                font-size: var(--ha-font-size-s);
                color: var(--warning-color, #ff9800);
                padding: 4px 8px;
                font-style: italic;
            }
        `,I]}connectedCallback(){var t;super.connectedCallback();const e=(t=window.lcards)==null?void 0:t.core;if(!(e!=null&&e.assetManager)){F.error("[LCARdSFontSelector] AssetManager not available"),this._fontOptions=[];return}window.addEventListener("lcards-fonts-changed",this._onFontsChanged),this._refreshFonts();const a=this._migrateFontName(this.value);a!==this.value?(this._displayValue=a,setTimeout(()=>{this.value=a,this._emitChange()},0)):this._displayValue=this.value,this._displayValue&&!this._isKnownFont(this._displayValue)&&this._displayValue!=="__custom__"&&(this._isCustomMode=true)}render(){const e=this.value&&this.value!==this._displayValue;return s`
            <div class="font-selector">
                ${this.label?s`<div class="input-label">${this.label}</div>`:""}

                <div class="selector-row">
                    <div class="selector-main">
                        ${this._isCustomMode?this._renderCustomInput():this._renderDropdown()}
                    </div>
                    <ha-button
                        class="toggle-button"
                        appearance="plain"
                        size="s"
                        @click=${this._toggleMode}
                        ?disabled=${this.disabled}>
                        ${this._isCustomMode?"Use preset":"Custom"}
                    </ha-button>
                </div>

                ${e?s`
                    <div class="migration-notice">
                        Migrated from legacy name: ${this.value}
                    </div>
                `:""}

                ${this.helper?s`<div class="helper-text">${this.helper}</div>`:""}
                ${this._renderByofNote()}
                ${this._renderUserNote()}
                ${this._isAdmin()?s`<div class="helper-text"><a href=${P("fonts")} target="_blank" rel="noopener">Manage fonts</a> in LCARdS Config: add your own font files.</div>`:""}
                ${this.showPreview?this._renderPreview():""}
            </div>
        `}_renderDropdown(){const e=this._fontOptions||[],a=this._displayValue||"Antonio";return customElements.get("ha-generic-picker")?s`
            <ha-generic-picker
                no-sort
                allow-custom-value
                .hass=${this.hass}
                .getItems=${this._pickerItems(e)}
                .valueRenderer=${this._valueRenderer}
                .value=${a}
                .disabled=${this.disabled}
                @value-changed=${this._handleDropdownChange}>
            </ha-generic-picker>
        `:(customElements.whenDefined("ha-generic-picker").then(()=>this.requestUpdate()),s`
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{select:{mode:"dropdown",custom_value:e.length>=10,options:e.map(({value:t,label:o})=>({value:t,label:o}))}}}
                    .value=${a}
                    .disabled=${this.disabled}
                    @value-changed=${this._handleDropdownChange}>
                </ha-selector>
            `)}_pickerItems(e){var d;if(((d=this._itemsFor)==null?void 0:d.options)===e)return this._itemsFor.getItems;const a=[];let t="";for(const n of e){n.section!==t&&(t=n.section,a.push(t));const M=n.label!==n.name&&/\(BYOF/.test(n.label);a.push({id:n.value,primary:n.name,secondary:n.missing?"File missing":M&&n.alien?"Alien script":void 0,sorting_label:n.name})}const o=l(()=>a,"getItems");return this._itemsFor={options:e,getItems:o},o}_renderCustomInput(){return s`
            <ha-selector
                .hass=${this.hass}
                .selector=${{text:{}}}
                .value=${this._displayValue||""}
                .disabled=${this.disabled}
                @value-changed=${this._handleTextChange}>
            </ha-selector>
        `}_renderByofNote(){var t,o;const e=this._fontInfo(this._displayValue);if(!(e!=null&&e.byof))return"";const a=((o=(t=this._fontInfo(e.fallback))==null?void 0:t.displayName)==null?void 0:o.replace(/\s*\(Default\)$/,""))||e.fallback;return this._installed.has(e.key)?s`
                <div class="helper-text byof-note">
                    Not included with LCARdS; your own file in <code>/config/www/lcards/fonts/</code> is used.
                    <a href=${$(C.byofFonts)} target="_blank" rel="noopener noreferrer">Bring your own fonts</a>
                </div>
            `:s`
            <div class="helper-text byof-note">
                Not included with LCARdS for licensing reasons. Add your file in LCARdS Config &gt; Fonts
                (or put a copy named <code>${e.key}.otf</code>, .ttf or .woff2 in
                <code>/config/www/lcards/fonts/</code>); until then ${a} is used.
                <a href=${$(C.byofFonts)} target="_blank" rel="noopener noreferrer">Bring your own fonts</a>
            </div>
        `}_renderUserNote(){const e=this._fontInfo(this._displayValue);return!(e!=null&&e.user)||e.installed!==false?"":s`<div class="helper-text byof-note">Its file is missing, so Antonio is used. Choose a file for it in LCARdS Config &gt; Fonts.</div>`}_isAdmin(){var a,t;const e=this.hass??((a=document.querySelector("home-assistant"))==null?void 0:a.hass);return((t=e==null?void 0:e.user)==null?void 0:t.is_admin)===true}_fontInfo(e){var t,o,d;return e?(((d=(o=(t=window.lcards)==null?void 0:t.core)==null?void 0:o.assetManager)==null?void 0:d.listFonts())||[]).find(n=>n.key===e||n.legacyName===e):void 0}_renderPreview(){var t;const e=this._displayValue||"Antonio",a=(t=window.lcards)==null?void 0:t.core;return a!=null&&a.assetManager&&a.assetManager.loadFont(e),s`
            <div class="preview" style="font-family: ${e}">
                Live Long and Prosper
            </div>
        `}async _handleDropdownChange(e){var o;e.stopPropagation();const a=e.detail.value;if(!a)return;this.value=a,this._displayValue=a;const t=(o=window.lcards)==null?void 0:o.core;t!=null&&t.assetManager&&a&&await t.assetManager.loadFont(a),this._emitChange()}_handleTextChange(e){this.value=e.detail.value,this._displayValue=e.detail.value,this._emitChange()}_toggleMode(){this._isCustomMode=!this._isCustomMode,!this._isCustomMode&&!this._isKnownFont(this._displayValue)&&(this.value="Antonio",this._displayValue="Antonio",this._emitChange())}_isKnownFont(e){var o;const a=(o=window.lcards)==null?void 0:o.core;return a!=null&&a.assetManager?typeof e=="string"&&/^lcards_user_[a-z0-9_]+$/.test(e)?true:a.assetManager.listFonts().some(d=>d.key===e||d.legacyName===e):false}_migrateFontName(e){var t;const a=(t=window.lcards)==null?void 0:t.core;return a!=null&&a.assetManager?a.assetManager._migrateLegacyFontName(e):e}_emitChange(){this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:this.value},bubbles:true,composed:true}))}};l(b,"LCARdSFontSelector");let u=b;customElements.get("lcards-font-selector")||customElements.define("lcards-font-selector",u);const p="__media__",y=class y2 extends h{static get properties(){return{hass:{type:Object},value:{type:String},audioAssets:{type:Array},disabled:{type:Boolean},schemeLabel:{type:String}}}constructor(){super(),this.hass=void 0,this.value="__scheme__",this.audioAssets=[],this.disabled=false,this.schemeLabel="(Use scheme default)",this._pendingMediaMode=false}get _isMediaSource(){return typeof this.value=="string"&&this.value.startsWith("media-source://")}willUpdate(r){r.has("value")&&!this._isMediaSource&&(this._pendingMediaMode=false)}_emit(r){this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:r},bubbles:true,composed:true}))}_handleDropdownChange(r){if(r===p){this._pendingMediaMode=true,this.requestUpdate();return}this._pendingMediaMode=false,this._emit(r)}render(){const r=this._isMediaSource||this._pendingMediaMode,e=r?p:this.value,a=this._isMediaSource?{media_content_id:this.value,media_content_type:""}:void 0;return s`
      <div class="selector-stack">
        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{mode:"dropdown",custom_value:3+this.audioAssets.length>=10,options:[{value:"__scheme__",label:this.schemeLabel},{value:"__mute__",label:"Mute this event"},{value:p,label:"Browse Home Assistant Media…"},...this.audioAssets.map(t=>({value:t.key,label:`${t.key} (${t.pack})`}))]}}}
          .value=${e}
          ?disabled=${this.disabled}
          @value-changed=${t=>{t.stopPropagation(),this._handleDropdownChange(t.detail.value)}}
        ></ha-selector>
        ${r?s`
          <ha-selector
            .hass=${this.hass}
            .selector=${{media:{accept:["audio/*"]}}}
            .value=${a}
            ?disabled=${this.disabled}
            @value-changed=${t=>{var o;t.stopPropagation(),this._emit(((o=t.detail.value)==null?void 0:o.media_content_id)??"")}}
          ></ha-selector>
        `:""}
      </div>
    `}static get styles(){return c`
      :host { display: block; }
      .selector-stack { display: flex; flex-direction: column; gap: 6px; }
      ha-selector { display: block; width: 100%; }
    `}};l(y,"LCARdSSoundSourceSelector");let m=y;customElements.get("lcards-sound-source-selector")||customElements.define("lcards-sound-source-selector",m);const x=class x2 extends h{static get properties(){return{type:{type:String},title:{type:String},message:{type:String}}}constructor(){super(),this.type="info",this.title="",this.message=""}static get styles(){return c`
            :host {
                display: block;
                margin-bottom: 12px;
            }

            .form-control {
                padding: 2px 8px;
            }
        `}render(){return s`
            <div class="form-control">
                <ha-alert alert-type="${this.type}" .title="${this.title||""}">
                    ${S(this.message)}
                    <slot></slot>
                </ha-alert>
            </div>
        `}};l(x,"LCARdSMessage");let f=x;customElements.get("lcards-message")||customElements.define("lcards-message",f);export{N as C,L as a,H as b,T as e,E as i,A as m,O as p,q as r,I as s};
//# sourceMappingURL=lcards-message-CmmsStbx.js.map
