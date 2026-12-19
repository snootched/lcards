var N=Object.defineProperty;var c=(q,e)=>N(q,"name",{value:e,configurable:true});import{i as y,g as _,b as r,l as u,h as B,o as D,m as L,j as G,k as j,s as R,n as x,q as U,t as H,u as W}from"./lcards-main-I94FrSAC.js";import{i as F}from"./keyed-CRW8Oyuq.js";import{e as Z,L as f,a as J}from"./LCARdSBaseEditor-B7MX4cON.js";import"./lcards-message-CSH8Kz8I.js";import"./lcards-color-picker-GgYTjtih.js";import{e as K}from"./lcards-shape-texture-editor-gpLOMbB6.js";import{getComponentsForCard as Q,getComponent as Y,getComponentNames as X}from"./components-tB3nzuA7.js";import"./lcards-yaml-editor-B_8bCrZM.js";import"./lcards-form-section-Pm0F4eiv.js";import"./lcards-color-section-v2-D9u47fDX.js";import"./lcards-multi-action-editor-BmnRlbKU.js";import"./lcards-padding-editor-ET3xXR1_.js";import"./lcards-border-editor-DnBs6cfZ.js";import"./lcards-filter-editor-BDOFSDxT.js";import"./lcards-asset-source-picker-DK0-QIOT.js";import"./lcards-background-animation-editor-BMqC1Mhw.js";const z=class z2 extends y{static get properties(){return{value:{type:String},label:{type:String},helper:{type:String},disabled:{type:Boolean}}}constructor(){super(),this.value="left",this.label="",this.helper="",this.disabled=false}static get styles(){return _`
            :host {
                display: block;
            }

            .icon-area-picker {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .label {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color, #212121);
                font-size: var(--ha-font-size-m);
                padding: 2px 8px;
            }

            .grid-container {
                display: flex;
                gap: 12px;
                align-items: center;
                padding: 8px;
            }

            .icon-area-grid {
                display: grid;
                grid-template-columns: repeat(3, 50px);
                grid-template-rows: repeat(3, 50px);
                gap: 6px;
                background: var(--primary-background-color, #fff);
                border: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                border-radius: 8px;
                padding: 12px;
            }

            .area-cell {
                width: 50px;
                height: 50px;
                border: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                border-radius: 6px;
                cursor: pointer;
                transition: all 0.2s ease;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
                font-size: 20px;
            }

            .area-cell.clickable {
                background: var(--disabled-text-color, #9e9e9e);
            }

            .area-cell.clickable:hover:not(.disabled) {
                background: var(--primary-color, #03a9f4);
                border-color: var(--primary-color, #03a9f4);
                transform: scale(1.05);
            }

            .area-cell.selected {
                background: var(--primary-color, #03a9f4);
                border-color: var(--primary-color, #03a9f4);
                box-shadow: 0 0 0 2px var(--primary-color, #03a9f4);
            }

            .area-cell.selected::after {
                content: '✓';
                color: white;
                font-size: 24px;
                font-weight: var(--ha-font-weight-bold);
            }

            .area-cell.center {
                background: var(--primary-background-color, #f5f5f5);
                border-color: var(--secondary-text-color, #757575);
                cursor: default;
                pointer-events: none;
            }

            .area-cell.center::before {
                content: 'Text';
                color: var(--secondary-text-color, #757575);
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
            }

            .area-cell.none-option {
                grid-column: 1 / -1;
                width: auto;
                background: var(--disabled-text-color, #9e9e9e);
                cursor: pointer;
                margin-top: 6px;
            }

            .area-cell.none-option:hover:not(.disabled) {
                background: var(--primary-color, #03a9f4);
                border-color: var(--primary-color, #03a9f4);
            }

            .area-cell.none-option.selected {
                background: var(--primary-color, #03a9f4);
            }

            .area-cell.none-option::before {
                content: 'None (No Divider)';
                color: white;
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
            }

            .area-cell.none-option.selected::before {
                content: '';
            }

            .area-cell.disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }

            .selected-label {
                font-size: var(--ha-font-size-m);
                color: var(--primary-text-color, #212121);
                font-weight: var(--ha-font-weight-medium);
                padding: 4px 8px;
                background: var(--secondary-background-color, #fafafa);
                border-radius: 4px;
                min-width: 120px;
                text-align: center;
            }

            .helper {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #757575);
                padding: 0 8px;
            }

            /* Corner cells - not clickable, visual only */
            .area-cell.corner {
                background: transparent;
                border: none;
                pointer-events: none;
            }
        `}_getAreaValue(e,t){return{"0,1":"top","1,0":"left","1,2":"right","2,1":"bottom"}[`${e},${t}`]||null}_getGridCoordinates(e){return{top:{row:0,col:1},left:{row:1,col:0},right:{row:1,col:2},bottom:{row:2,col:1}}[e]||null}_handleCellClick(e,t){if(this.disabled)return;const s=this._getAreaValue(e,t);s&&(this.value=s,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:s},bubbles:true,composed:true})))}_handleNoneClick(){this.disabled||(this.value="none",this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:"none"},bubbles:true,composed:true})))}_getDisplayLabel(){return{top:"Top",bottom:"Bottom",left:"Left",right:"Right",none:"None (No Divider)"}[this.value]||"Left"}render(){const e=this._getGridCoordinates(this.value);return r`
            <div class="icon-area-picker">
                ${this.label?r`<div class="label">${this.label}</div>`:""}

                <div class="grid-container">
                    <div class="icon-area-grid">
                        ${[0,1,2].map(t=>[0,1,2].map(s=>{if(this._getAreaValue(t,s),t===1&&s===1)return r`
                                    <div class="area-cell center"></div>
                                `;if(t===0&&s===0||t===0&&s===2||t===2&&s===0||t===2&&s===2)return r`
                                    <div class="area-cell corner"></div>
                                `;const o=e&&e.row===t&&e.col===s&&this.value!=="none";return r`
                                <div
                                    class="area-cell clickable ${o?"selected":""} ${this.disabled?"disabled":""}"
                                    @click=${()=>this._handleCellClick(t,s)}>
                                </div>
                            `}))}

                        <!-- None option -->
                        <div
                            class="area-cell none-option ${this.value==="none"?"selected":""} ${this.disabled?"disabled":""}"
                            @click=${this._handleNoneClick}>
                        </div>
                    </div>

                    <div class="selected-label">
                        ${this._getDisplayLabel()}
                    </div>
                </div>

                ${this.helper?r`<div class="helper">${this.helper}</div>`:""}
            </div>
        `}};c(z,"LCARdSIconAreaPicker");let w=z;customElements.get("lcards-icon-area-picker")||customElements.define("lcards-icon-area-picker",w);const E=class E2 extends y{static get properties(){return{editor:{type:Object},basePath:{type:String},header:{type:String},description:{type:String},expanded:{type:Boolean},suggestedStates:{type:Array},allowCustomStates:{type:Boolean},_expandedStates:{attribute:false,state:true},_customStateInput:{type:String,state:true},_rangeOperator:{type:String,state:true},_rangeMin:{type:String,state:true},_rangeMax:{type:String,state:true},_guideExpanded:{type:Boolean,state:true}}}constructor(){super(),this.editor=null,this.basePath="",this.header="Per-state Icons",this.description="",this.expanded=false,this.suggestedStates=["default","active","inactive","unavailable","zero","non_zero"],this.allowCustomStates=true,this._expandedStates=new Set,this._customStateInput="",this._rangeOperator="above",this._rangeMin="",this._rangeMax="",this._guideExpanded=false}static get styles(){return[Z,_`
                :host {
                    display: block;
                }

                /* State mapping info box */
                .state-mapping-info {
                    background: var(--primary-background-color);
                    border: var(--ha-border-width-sm) solid var(--divider-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                    margin-bottom: 12px;
                    margin-top: 12px;
                    font-size: var(--ha-font-size-m);
                    overflow: hidden;
                }

                .state-mapping-info-header {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 12px;
                    cursor: pointer;
                    user-select: none;
                    color: var(--primary-color);
                    font-weight: var(--ha-font-weight-medium);
                }

                .state-mapping-info-header:hover {
                    background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.06);
                }

                .state-mapping-info-header ha-icon {
                    flex-shrink: 0;
                }

                .state-mapping-info-header .guide-chevron {
                    margin-left: auto;
                    transition: transform 0.2s;
                }

                .state-mapping-info-header .guide-chevron.expanded {
                    transform: rotate(180deg);
                }

                .state-mapping-info-body {
                    padding: 0 12px 12px 12px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                .state-mapping-info strong {
                    color: var(--primary-color);
                }

                .state-mapping-info code {
                    background: rgba(0, 0, 0, 0.1);
                    padding: 2px 6px;
                    border-radius: 3px;
                    font-family: monospace;
                    font-size: var(--ha-font-size-s);
                }

                /* Add state controls */
                .add-state-controls {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-top: 12px;
                    padding: 12px;
                    background: var(--secondary-background-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                }

                /* Quick Add Section */
                .quick-add-section {
                    margin-bottom: 12px;
                }

                .field-label {
                    font-size: var(--ha-font-size-m);
                    font-weight: var(--ha-font-weight-medium);
                    color: var(--primary-text-color);
                    margin-bottom: 8px;
                }

                .quick-add-buttons {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .quick-add-buttons ha-button {
                    flex: 0 1 auto;
                }

                .no-suggested-states {
                    font-size: var(--ha-font-size-m);
                    color: var(--secondary-text-color);
                    font-style: italic;
                    padding: 12px;
                    text-align: center;
                    background: var(--secondary-background-color);
                    border-radius: 8px;
                    margin-bottom: 12px;
                }

                .custom-state-input {
                    display: flex;
                    gap: 8px;
                    align-items: center;
                    padding-top: 12px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                /* Action buttons */
                .editor-item-actions {
                    display: flex;
                    gap: 4px;
                    flex-shrink: 0;
                    margin-left: 8px;
                }

                /* ha-icon-button (WebAwesome) draws its icon in currentColor */
                .editor-item-actions ha-icon-button {
                    --ha-icon-button-size: 40px;
                    --mdc-icon-size: 20px;
                    color: var(--primary-text-color);
                }

                .editor-item-actions ha-icon-button:hover {
                    color: var(--error-color);
                }

                /* Expand icon spacing */
                .expand-icon {
                    margin-left: 4px;
                    flex-shrink: 0;
                }

                /* Icon preview in header */
                .icon-preview {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: var(--secondary-text-color);
                    font-size: var(--ha-font-size-m);
                }

                /* Empty state */
                .empty-state {
                    text-align: center;
                    padding: 24px;
                    color: var(--secondary-text-color);
                }

                .empty-state ha-icon {
                    --mdc-icon-size: 48px;
                    color: var(--disabled-text-color);
                    margin-bottom: 12px;
                }

                /* Icon picker wrapper */
                .editor-item-content {
                    position: relative;
                    padding: 8px 12px 12px;
                }

                .editor-item-content ha-selector {
                    display: block;
                    width: 100%;
                }

                /* Range condition form */
                .range-condition-input {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    padding-top: 12px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                .range-condition-row {
                    display: flex;
                    gap: 8px;
                    align-items: flex-start;
                    flex-wrap: wrap;
                }
            `]}render(){if(!this.editor)return r`
                <ha-alert alert-type="error">
                    Icon section requires 'editor' property
                </ha-alert>
            `;const e=this._getCurrentStates(),t=Object.keys(e).length;return r`
            <lcards-form-section
                header="${this.header}"
                description="${this.description}"
                ?expanded=${this.expanded}
                icon="mdi:swap-horizontal"
                outlined>

                <!-- Existing States (List) -->
                ${t===0?this._renderEmptyState():r`
                    <div class="editor-list">
                        ${Object.entries(e).map(([s,o])=>this._renderIconStateItem(s,o))}
                    </div>
                `}

                <!-- State Mapping Info (collapsible) -->
                <div class="state-mapping-info">
                    <div class="state-mapping-info-header"
                         @click=${()=>{this._guideExpanded=!this._guideExpanded}}>
                        <ha-icon icon="mdi:information-outline"></ha-icon>
                        <span>State Mapping Guide</span>
                        <ha-icon
                            class="guide-chevron ${this._guideExpanded?"expanded":""}"
                            icon="mdi:chevron-down">
                        </ha-icon>
                    </div>
                    ${this._guideExpanded?r`
                    <div class="state-mapping-info-body">
                        <br>
                        Use custom state names (e.g., <code>heat</code>, <code>cool</code>, <code>playing</code>) for exact entity states, or use mapped states:<br>
                        • <strong>active</strong> → on, locked, open, home, playing, heating, cooling, etc.<br>
                        • <strong>inactive</strong> → off, paused, idle, stopped, unlocked, closed, etc.<br>
                        • <strong>unavailable</strong> → unavailable, unknown<br>
                        • <strong>default</strong> → fallback for all other states
                        <br><br>
                        Numeric states (e.g. counts, sensor values):<br>
                        • <strong>zero</strong> → entity state is exactly 0, higher priority than ranges<br>
                        • <strong>above:N</strong> → value &gt; N, e.g. <code>above:50</code><br>
                        • <strong>at_least:N</strong> → value ≥ N, e.g. <code>at_least:50</code><br>
                        • <strong>below:N</strong> → value &lt; N, e.g. <code>below:20</code><br>
                        • <strong>at_most:N</strong> → value ≤ N, e.g. <code>at_most:20</code><br>
                        • <strong>between:N:M</strong> → N ≤ value ≤ M, e.g. <code>between:20:80</code><br>
                        • <strong>between_exclusive:N:M</strong> → N &lt; value &lt; M, e.g. <code>between_exclusive:20:80</code><br>
                        When multiple ranges match, the most specific one wins (narrowest / highest above/at_least / lowest below/at_most).<br>
                        • <strong>non_zero</strong> → any non-zero number, catch-all when no range matched<br>
                    </div>
                    `:""}
                </div>

                <!-- Add State Controls -->
                ${this._renderAddStateControls()}
            </lcards-form-section>
        `}_renderEmptyState(){return r`
            <div class="empty-state">
                <ha-icon icon="mdi:shape"></ha-icon>
                <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">No per-state icons configured</div>
                <div style="font-size: var(--ha-font-size-m);">
                    Add a suggested state or create a custom state below.<br>
                    Falls back to the top-level <code>icon</code> field when no state matches.
                </div>
            </div>
        `}_renderIconStateItem(e,t){const s=this._expandedStates.has(e);return r`
            <div class="editor-item">
                <!-- Header (Clickable to Expand) -->
                <div class="editor-item-header" @click=${()=>this._toggleState(e)}>
                    <!-- State Info -->
                    <div class="editor-item-info">
                        <div class="editor-item-title">${this._formatStateLabel(e)}</div>
                        <div class="editor-item-subtitle icon-preview">
                            ${t?r`<ha-icon .icon=${t}></ha-icon> ${t}`:r`<span style="font-style:italic">Not set</span>`}
                        </div>
                    </div>

                    <!-- Actions -->
                    <div class="editor-item-actions">
                        <ha-icon-button
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}
                            @click=${o=>this._deleteState(o,e)}>
                        </ha-icon-button>
                    </div>

                    <!-- Expand Icon -->
                    <ha-icon
                        class="expand-icon ${s?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>
                </div>

                <!-- Content (Icon Picker) -->
                ${s?r`
                    <div class="editor-item-content">
                        <ha-selector
                            .hass=${this.editor.hass}
                            .label=${this._formatStateLabel(e)+" icon"}
                            .value=${t||""}
                            .selector=${{icon:{}}}
                            @value-changed=${o=>this._handleIconChange(e,o)}>
                        </ha-selector>
                    </div>
                `:""}
            </div>
        `}_renderAddStateControls(){const e=this._getCurrentStates(),t=Object.keys(e),s=this.suggestedStates.filter(o=>!t.includes(o));return r`
            <div class="add-state-controls">
                <!-- Quick Add Buttons for Suggested States -->
                ${s.length>0?r`
                    <div class="quick-add-section">
                        <div class="field-label">Quick Add States</div>
                        <div class="quick-add-buttons">
                            ${s.map(o=>r`
                                <ha-button
                                    @click=${()=>this._addState(o)}
                                    outlined>
                                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                                    ${this._formatStateLabel(o)}
                                </ha-button>
                            `)}
                        </div>
                    </div>
                `:r`
                    <div class="no-suggested-states">
                        All suggested states have been added
                    </div>
                `}

                <!-- Custom State Input (if enabled) -->
                ${this.allowCustomStates?r`
                    <div class="custom-state-input">
                        <ha-selector
                            style="flex:1;"
                            .hass=${this.editor.hass}
                            .label=${"Custom State Name"}
                            .selector=${{text:{}}}
                            .value=${this._customStateInput}
                            @value-changed=${this._handleCustomStateInput}
                            @keydown=${this._handleCustomStateKeydown}>
                        </ha-selector>
                        <ha-button
                            variant="brand"
                            @click=${this._addCustomState}
                            ?disabled=${!this._customStateInput.trim()}>
                            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                            Add Custom
                        </ha-button>
                    </div>
                `:""}

                <!-- Range Condition Input -->
                <div class="range-condition-input">
                    <div class="field-label">Add Range Condition</div>
                    <div class="range-condition-row">
                        <ha-selector
                            style="width:140px; flex-shrink:0;"
                            .hass=${this.editor.hass}
                            .label=${"Operator"}
                            .value=${this._rangeOperator}
                            .selector=${{select:{mode:"dropdown",options:[{value:"above",label:"Above (>)"},{value:"at_least",label:"At Least (≥)"},{value:"below",label:"Below (<)"},{value:"at_most",label:"At Most (≤)"},{value:"between",label:"Between (inclusive)"},{value:"between_exclusive",label:"Between (exclusive)"}]}}}
                            @value-changed=${this._handleRangeOperatorChange}>
                        </ha-selector>
                        <ha-selector
                            style="flex:1; min-width:80px;"
                            .hass=${this.editor.hass}
                            .label=${this._isBetweenOperator()?"From":"Threshold"}
                            .selector=${{number:{mode:"box",step:.01}}}
                            .value=${this._rangeMin===""?null:parseFloat(this._rangeMin)}
                            @value-changed=${this._handleRangeMinChange}>
                        </ha-selector>
                        ${this._isBetweenOperator()?r`
                            <ha-selector
                                style="flex:1; min-width:80px;"
                                .hass=${this.editor.hass}
                                .label=${"To"}
                                .selector=${{number:{mode:"box",step:.01}}}
                                .value=${this._rangeMax===""?null:parseFloat(this._rangeMax)}
                                @value-changed=${this._handleRangeMaxChange}>
                            </ha-selector>
                        `:""}
                        <ha-button
                            style="align-self: center;"
                            variant="brand"
                            @click=${this._addRangeCondition}
                            ?disabled=${!this._isValidRangeForm()}>
                            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                            Add
                        </ha-button>
                    </div>
                </div>
            </div>
        `}_getCurrentStates(){const e=this.editor._getConfigValue(this.basePath);return typeof e=="string"&&e?{default:e}:typeof e=="object"&&e!==null?e:{}}_toggleState(e){this._expandedStates.has(e)?this._expandedStates.delete(e):this._expandedStates.add(e),this.requestUpdate()}_handleIconChange(e,t){const s=this._getCurrentStates();s[e]=t.detail.value,this.editor._setConfigValue(this.basePath,s),u.debug("[IconSection] Icon changed",{state:e,value:t.detail.value})}_handleCustomStateInput(e){this._customStateInput=e.detail.value??""}_handleCustomStateKeydown(e){e.key==="Enter"&&(e.preventDefault(),this._addCustomState())}_addCustomState(){const e=(this._customStateInput||"").trim().toLowerCase();if(!e){this._showError("Please enter a state name");return}if(!/^[a-z0-9_-]+$/.test(e)){this._showError("State name must be alphanumeric with optional underscores/hyphens");return}if(this._hasState(e)){this._showError(`State "${e}" already exists`);return}this._addState(e),this._customStateInput="",u.debug("[IconSection] Added custom state",{state:e})}_handleRangeOperatorChange(e){this._rangeOperator=e.detail.value}_handleRangeMinChange(e){const t=e.detail?.value;this._rangeMin=t!=null?String(t):""}_handleRangeMaxChange(e){const t=e.detail?.value;this._rangeMax=t!=null?String(t):""}_isBetweenOperator(){return this._rangeOperator==="between"||this._rangeOperator==="between_exclusive"}_isValidRangeForm(){const e=parseFloat(this._rangeMin);if(isNaN(e))return false;if(this._isBetweenOperator()){const t=parseFloat(this._rangeMax);if(isNaN(t)||e>=t)return false}return true}_buildRangeKey(){return this._isBetweenOperator()?`${this._rangeOperator}:${this._rangeMin}:${this._rangeMax}`:`${this._rangeOperator}:${this._rangeMin}`}_addRangeCondition(){if(!this._isValidRangeForm())return;const e=this._buildRangeKey();if(this._hasState(e)){this._showError(`Range condition "${e}" already exists`);return}this._addState(e),this._rangeMin="",this._rangeMax="",u.debug("[IconSection] Added range condition",{key:e})}_addState(e){const t=this._getCurrentStates();if(t[e]!==void 0){u.debug("[IconSection] State already exists:",e);return}const s={...t,[e]:""};this.editor._setConfigValue(this.basePath,s),this._expandedStates.add(e),this.requestUpdate(),u.debug("[IconSection] Added state",{state:e})}async _deleteState(e,t){if(e.stopPropagation(),!await this._showConfirmDialog("Delete State",`Delete "${t}" icon state?`))return;const o=this._getCurrentStates();delete o[t],this.editor._setConfigValue(this.basePath,o),this._expandedStates.delete(t),this.requestUpdate(),u.debug("[IconSection] Deleted state",{state:t})}_formatStateLabel(e){if(e.startsWith("above:"))return`Above ${e.slice(6)}`;if(e.startsWith("at_least:"))return`At Least ${e.slice(9)}`;if(e.startsWith("below:"))return`Below ${e.slice(6)}`;if(e.startsWith("at_most:"))return`At Most ${e.slice(8)}`;const t=e.match(/^between_exclusive:(-?[\d.]+):(-?[\d.]+)$/);if(t)return`Between ${t[1]}–${t[2]} (exclusive)`;const s=e.match(/^between:(-?[\d.]+):(-?[\d.]+)$/);return s?`Between ${s[1]}–${s[2]}`:e.split(/[-_]/).map(o=>o.charAt(0).toUpperCase()+o.slice(1)).join(" ")}_hasState(e){return this._getCurrentStates()[e]!==void 0}async _showError(e){await this._showDialog("Error",e,"error"),u.warn("[IconSection] Error",{message:e})}async _showDialog(e,t,s="info"){return new Promise(o=>{const i=document.createElement("ha-dialog");i.headerTitle=e,i.open=true;const a=document.createElement("div");a.textContent=t,a.style.whiteSpace="pre-line",a.style.padding="16px",i.appendChild(a);const n=document.createElement("ha-button");n.textContent="OK",n.autofocus=true,n.addEventListener("click",()=>{i.open=false,o(void 0)}),i.appendChild(B({primary:[n]})),D(i,()=>i.remove()),L(i,this)})}async _showConfirmDialog(e,t){return new Promise(s=>{const o=document.createElement("ha-dialog");o.headerTitle=e,o.open=true;const i=document.createElement("div");i.textContent=t,i.style.whiteSpace="pre-line",i.style.padding="16px",i.style.lineHeight="1.5",o.appendChild(i);const a=document.createElement("ha-button");a.textContent="Cancel",a.setAttribute("appearance","plain"),a.autofocus=true,a.addEventListener("click",()=>{o.open=false,s(false)});const n=document.createElement("ha-button");n.textContent="Delete",n.setAttribute("variant","danger"),n.addEventListener("click",()=>{o.open=false,s(true)}),o.appendChild(B({secondary:[a],primary:[n]})),D(o,()=>o.remove()),L(o,this)})}};c(E,"LCARdSIconSection");let S=E;customElements.get("lcards-icon-section")||customElements.define("lcards-icon-section",S);const V=class V2 extends y{static get properties(){return{editor:{type:Object},hass:{type:Object},config:{type:Object}}}constructor(){super(),this.editor=null,this.hass=null,this.config=null}static get styles(){return _`
            :host {
                display: block;
            }
        `}_presetStyle(){const e=this.config?.preset,t=e?window.lcards?.core?.stylePresetManager?.getPreset("button",e):null;return{...t||{},...t?.style||{},...this.config?.style||{}}}render(){if(!this.editor)return r`<div>Icon editor requires 'editor' property</div>`;const e=this._presetStyle(),t=G(this.config,e),s=!!(this.config?.icon_only||e.icon_only),o=j(this.config,e),i=o!=="none";return r`
            <!-- Basic Icon Settings -->
            <lcards-form-section
                header="Icon Configuration"
                description="Enable and select icon"
                icon="mdi:shape"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                ${s?"":f.renderField(this.editor,"show_icon",{label:"Show Icon",value:t})}

                ${t?r`
                    ${f.renderField(this.editor,"icon",{label:"Icon"})}
                `:""}
            </lcards-form-section>

            ${t?r`
                <!-- Icon Area Section -->
                <lcards-form-section
                    header="Icon Area"
                    description="Reserved space for icon on button"
                    icon="mdi:page-layout-sidebar-left"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="4">

                    <lcards-icon-area-picker
                        .value=${o}
                        label="Icon Area"
                        helper="Where icon's reserved space is ('none' = no divider, absolute positioning)"
                        @value-changed=${a=>this.editor._setConfigValue("icon_area",a.detail.value)}>
                    </lcards-icon-area-picker>

                    ${i?r`
                    ${f.renderField(this.editor,"icon_area_size",{label:"Area Size",helper:"Override calculated area size (width for left/right, height for top/bottom)"})}

                    <lcards-color-section-v2
                        .editor=${this.editor}
                        .config=${this.editor.config}
                        basePath="icon_area_background"
                        header="Area Background"
                        description="Background colour for entire icon area (matches legacy cards)"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    <!-- Divider Configuration -->
                    <lcards-form-section
                        header="Divider"
                        description="Line between icon area and text area"
                        icon="mdi:format-line-weight"
                        ?expanded=${false}
                        ?outlined=${true}
                        headerLevel="5">

                        ${f.renderField(this.editor,"divider.width",{label:"Width",helper:"Divider line width (default: 6)"})}

                        <lcards-color-picker
                            .hass=${this.hass}
                            .value=${this.editor._getConfigValue("divider.color")||""}
                            @value-changed=${a=>this.editor._setConfigValue("divider.color",a.detail.value)}>
                        </lcards-color-picker>
                    </lcards-form-section>
                    `:""}
                </lcards-form-section>

                <!-- Icon Style Section -->
                <lcards-form-section
                    header="Icon Style"
                    description="Icon appearance and positioning"
                    icon="mdi:format-size"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="4">

                    ${f.renderField(this.editor,"icon_style.position",{label:"Position",helper:"Where to display the icon within its area"})}

                    ${f.renderField(this.editor,"icon_style.size",{label:"Size"})}

                    ${f.renderField(this.editor,"icon_style.rotation",{label:"Rotation (degrees)"})}

                    <!-- Padding Configuration -->
                    <lcards-form-section
                        header="Padding"
                        description="Space around icon"
                        icon="mdi:arrow-expand-all"
                        ?expanded=${false}
                        ?outlined=${true}
                        headerLevel="5">

                        <lcards-padding-editor
                            .editor=${this.editor}
                            path="icon_style.padding"
                            label="Icon Padding"
                            helper="Spacing around the icon">
                        </lcards-padding-editor>
                    </lcards-form-section>

                    <!-- Icon Colors -->
                    <lcards-color-section-v2
                        .editor=${this.editor}
                        .config=${this.editor.config}
                        basePath="icon_style.color"
                        header="Icon Colour"
                        description="Foreground icon colour"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    <!-- Per-state Icons -->
                    <lcards-icon-section
                        .editor=${this.editor}
                        basePath="icon_style.icon"
                        header="Per-state Icons"
                        description="Override icon based on entity state"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-icon-section>
                </lcards-form-section>
            `:""}
        `}};c(V,"LCARdSIconEditor");let C=V;customElements.get("lcards-icon-editor")||customElements.define("lcards-icon-editor",C);const I=class I2 extends y{static get properties(){return{editor:{type:Object},mode:{type:String},componentType:{type:String},segments:{type:Object},predefinedSegmentIds:{type:Array},discoveredSegmentIds:{type:Array},showDefaults:{type:Boolean},only:{attribute:false},scope:{type:String},groupInfo:{attribute:false},hass:{type:Object},_expandedSegments:{type:Set,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this.mode="custom",this.componentType=null,this.segments={},this.predefinedSegmentIds=[],this.discoveredSegmentIds=[],this.only=null,this.scope="segments",this.groupInfo=null,this.showDefaults=false,this._expandedSegments=new Set}_getBasePrefix(){return this.componentType?this.componentType:this.mode==="dpad"?"dpad":"svg"}static get styles(){return _`
            :host {
                display: block;
            }

            .segments-list {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }

            .add-button {
                margin-top: 16px;
            }

            .section-label {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color, #212121);
                font-size: var(--ha-font-size-m);
                margin-bottom: 8px;
            }

            .section-description {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #727272);
                margin-bottom: 12px;
            }

            .form-row {
                display: flex;
                flex-direction: column;
                gap: 8px;
                margin-bottom: 12px;
            }

            .form-row label {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color, #212121);
                font-size: var(--ha-font-size-m);
            }

            .helper-text {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #727272);
                margin-top: 4px;
            }

            .delete-button {
                margin-top: 16px;
            }

            .pair {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: var(--ha-space-2);
            }

            lcards-form-section ha-selector {
                display: block;
                margin-bottom: var(--ha-space-3);
            }
        `}_getSegmentIdList(){if(Array.isArray(this.only))return this.only;if(this.mode==="dpad")return this.predefinedSegmentIds;{const e=Object.keys(this.segments||{}).filter(s=>s!=="default"),t=new Set([...this.discoveredSegmentIds,...e]);return Array.from(t)}}_getSegmentIcon(e){return this.mode==="dpad"&&{center:"mdi:gamepad-round",up:"mdi:gamepad-up",down:"mdi:gamepad-down",left:"mdi:gamepad-left",right:"mdi:gamepad-right","up-left":"mdi:numeric-1-circle","up-right":"mdi:numeric-2-circle","down-left":"mdi:numeric-3-circle","down-right":"mdi:numeric-4-circle"}[e]||"mdi:vector-square"}_formatSegmentLabel(e){return e?e.split("-").map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" "):"Segment"}_getBasePath(e){return`${this._getBasePrefix()}.${this.scope==="groups"?"groups":"segments"}.${e}`}_spot(e,t=false){this.editor?._highlightSegments?.(e,{pulse:t})}_rowIds(e){return this.scope==="groups"?this.groupInfo?.groups?.[e]?.ids??[]:[e]}_renderSegmentAttribute(e){const t=this._getBasePath(e),s=this.editor._getConfigValue(`${t}.entity`)||this.editor?.config?.entity;return s?r`
            <ha-selector .hass=${this.hass} .label=${"Attribute"} .required=${false}
                .helper=${"Follow an attribute of the entity in place of its state (a light's brightness, a climate's hvac_action)."}
                .selector=${{attribute:{entity_id:s}}}
                .value=${this.editor._getConfigValue(`${t}.attribute`)??""}
                @value-changed=${o=>this._setOrRemove(`${t}.attribute`,o.detail.value)}></ha-selector>`:""}_setOrRemove(e,t){t==null||t===""?this.editor._removeConfigPath(e):this.editor._setConfigValue(e,t)}_renderGroup(e){const t=this._getBasePath(e),s=this.segments?.[e]||{},o=this.groupInfo?.groups?.[e]??{type:"state",ids:[]},i=o.ids?.length??0,a=this._expandedSegments.has(e),n=s.entity??o.entity??"",l=o.type==="level",[h,d]=Array.isArray(s.input)?s.input:[0,100],g=(this.editor?.config?.animations??[]).filter(p=>p?.target===e),m=[`${i} segment${i===1?"":"s"}`,n?l?`light in order with ${n}`:`follow ${n}`:"no entity yet"].join(" · ");return r`
            <lcards-form-section
                header="${e}"
                secondary="${m}"
                icon="${l?"mdi:signal-cellular-3":"mdi:group"}"
                ?expanded=${a}
                ?outlined=${true}
                headerLevel="4"
                @pointerenter=${p=>{p.pointerType==="mouse"&&this._spot(this._rowIds(e))}}
                @pointerleave=${p=>{p.pointerType==="mouse"&&this._spot(null)}}
                @expanded-changed=${p=>this._handleSegmentToggle(e,p)}>
                ${a?r`
                    <ha-selector .hass=${this.hass} .label=${"Entity"} .required=${false}
                        .helper=${"Every segment of the group follows it (default: the card's entity). A segment's own settings win over its group."}
                        .selector=${{entity:{}}}
                        .value=${n}
                        @value-changed=${p=>this._setOrRemove(`${t}.entity`,p.detail.value)}></ha-selector>
                    ${n?r`
                        <ha-selector .hass=${this.hass} .label=${"Attribute"} .required=${false}
                            .helper=${"Follow an attribute of the entity in place of its state."}
                            .selector=${{attribute:{entity_id:n}}}
                            .value=${s.attribute??""}
                            @value-changed=${p=>this._setOrRemove(`${t}.attribute`,p.detail.value)}></ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Light the segments in order by value"} .required=${false}
                            .helper=${"The segments light one by one, first to last, as the value rises. A lit segment takes the active colour (number colours such as above:80 still apply), an unlit one the inactive colour."}
                            .selector=${{boolean:{}}}
                            .value=${l}
                            @value-changed=${p=>this.editor._setConfigValue(`${t}.type`,p.detail.value?"level":"state")}></ha-selector>
                        ${l?r`<div class="pair">
                            ${["None lit at","All lit at"].map((p,b)=>r`<ha-selector .hass=${this.hass} .label=${p} .required=${false}
                                .selector=${{number:{mode:"box"}}} .value=${b===0?h:d}
                                @value-changed=${$=>{const M=[h,d];M[b]=Number($.detail.value),this.editor._setConfigValue(`${t}.input`,M)}}></ha-selector>`)}
                        </div>`:""}
                    `:""}

                    ${this._renderSegmentStyle(e)}

                    <lcards-form-section header="Actions" icon="mdi:gesture-tap"
                        description=${`For every segment of the group${n&&!l?" (default: a tap opens more-info)":""}`}
                        ?expanded=${false}>
                        <lcards-multi-action-editor
                            .hass=${this.hass}
                            .actions=${this._getSegmentActions(e)}
                            @value-changed=${p=>this._handleSegmentActionsChange(e,p)}>
                        </lcards-multi-action-editor>
                    </lcards-form-section>

                    <lcards-form-section header="Animations" icon="mdi:animation"
                        description="Run over the group's segments in their order (also listed on the Effects tab)"
                        ?expanded=${false}>
                        <lcards-animation-editor
                            .hass=${this.hass}
                            .animations=${g}
                            .cardElement=${this.editor._cardElement}
                            .groupTargets=${this.groupInfo?.groups??null}
                            fixedTarget=${e}
                            @animations-changed=${p=>this._setGroupAnimations(e,p.detail.value||[])}>
                        </lcards-animation-editor>
                    </lcards-form-section>
                `:""}
            </lcards-form-section>
        `}_setGroupAnimations(e,t){const o=[...(this.editor?.config?.animations??[]).filter(i=>i?.target!==e),...t.map(i=>({...i,target:e}))];this.editor._updateConfig({animations:o.length?o:void 0})}_deleteSegment(e){const t={...this.segments};delete t[e],this.editor._setConfigValue(`${this._getBasePrefix()}.segments`,t)}async _handleAddSegment(){const e=await R({title:"Add segment",message:"The segment ID must match an element id in your SVG.",label:"Segment ID",confirmText:"Add"});if(e){const t=`svg.segments.${e.trim()}`;this.editor._setConfigValue(`${t}.tap_action`,{action:"none"})}}render(){const e=this._getSegmentIdList();return r`
            ${this.showDefaults?this._renderDefaultSection():""}

            <div class="segments-list">
                ${e.map(t=>this._renderSegment(t))}
            </div>

            ${this.mode==="custom"&&!Array.isArray(this.only)?r`
                <ha-button
                    class="add-button"
                    appearance="filled"
                    variant="brand"
                    @click=${this._handleAddSegment}>
                    <ha-icon slot="start" icon="mdi:plus"></ha-icon>
                    Add Segment
                </ha-button>
            `:""}
        `}_renderDefaultSection(){const e=`${this._getBasePrefix()}.segments.default`,t=this.segments?.default||{};return r`
            <lcards-form-section
                header="Default Configuration"
                description="Applied to all segments unless overridden"
                icon="mdi:cog-outline"
                ?expanded=${true}
                ?outlined=${true}>

                <!-- Default Actions -->
                <div class="section-label">Default Actions</div>
                <div class="section-description">
                    Applied to all segments unless overridden (${e})
                </div>
                <lcards-multi-action-editor
                    .hass=${this.hass}
                    .actions=${this._getDefaultActions()}
                    @value-changed=${this._handleDefaultActionsChange}>
                </lcards-multi-action-editor>

                <!-- Default Style -->
                <lcards-form-section
                    header="Default SVG Style"
                    description="Default SVG styling properties"
                    icon="mdi:palette-outline"
                    ?expanded=${false}>

                    <lcards-color-section-v2
                        .editor=${this.editor}
                        .config=${this.editor.config}
                        basePath="${e}.style.fill"
                        header="Fill"
                        description="SVG fill colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    <lcards-color-section-v2
                        .editor=${this.editor}
                        .config=${this.editor.config}
                        basePath="${e}.style.stroke"
                        header="Stroke"
                        description="SVG stroke colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Stroke Width"}
                        .helper=${"SVG stroke width (number or string)"}
                        .selector=${{text:{}}}
                        .value=${this.editor._getConfigValue(`${e}.style.stroke-width`)||""}
                        @value-changed=${s=>this.editor._setConfigValue(`${e}.style.stroke-width`,s.detail.value)}>
                    </ha-selector>
                </lcards-form-section>

                <!-- Default Animations -->
                <lcards-form-section
                    header="Default Segment Animations"
                    description="Default animations for all segments"
                    icon="mdi:animation"
                    ?expanded=${false}>

                    <lcards-message type="info">
                        <p style="margin: 0; font-size: var(--ha-font-size-m); line-height: 1.4;">
                            These animations apply to <strong>all segments</strong> unless overridden. For card-wide animations, use the Effects tab.
                        </p>
                    </lcards-message>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${t.animations||[]}
                        .cardElement=${this.editor._cardElement}
                        @animations-changed=${s=>{this.editor._setConfigValue(`${e}.animations`,s.detail.value)}}>
                    </lcards-animation-editor>
                </lcards-form-section>
            </lcards-form-section>
        `}_getDefaultActions(){const e=this.segments?.default||{};return{tap_action:e.tap_action||{action:"none"},hold_action:e.hold_action||{action:"none"},double_tap_action:e.double_tap_action||{action:"none"}}}_handleDefaultActionsChange(e){const t=e.detail.value,s=`${this._getBasePrefix()}.segments.default`;["tap_action","hold_action","double_tap_action"].forEach(o=>{if(t[o]?.action!=="none")this.editor._setConfigValue(`${s}.${o}`,t[o]);else{const a={...this.editor._getConfigValue(s)||{}};delete a[o],this.editor._setConfigValue(s,a)}})}_renderSegment(e){if(this.scope==="groups")return this._renderGroup(e);this.segments?.[e];const t=this._getSegmentIcon(e),s=this._formatSegmentLabel(e),o=this._expandedSegments.has(e),i=this.mode==="dpad"||!!this.componentType,a=this.discoveredSegmentIds.includes(e);return r`
            <lcards-form-section
                header="${s}"
                secondary="${e}"
                icon="${t}"
                ?expanded=${o}
                ?outlined=${true}
                headerLevel="4"
                @pointerenter=${n=>{n.pointerType==="mouse"&&this._spot(this._rowIds(e))}}
                @pointerleave=${n=>{n.pointerType==="mouse"&&this._spot(null)}}
                @expanded-changed=${n=>this._handleSegmentToggle(e,n)}>

                ${o?r`
                    <!-- Show manual selector field for custom mode if not auto-discovered -->
                    ${!i&&!a?r`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"CSS Selector"}
                            .helper=${"Element selector (e.g., #id, .class, [data-segment='name'])"}
                            .selector=${{text:{}}}
                            .value=${this.editor._getConfigValue(`${this._getBasePath(e)}.selector`)||""}
                            @value-changed=${n=>this.editor._setConfigValue(`${this._getBasePath(e)}.selector`,n.detail.value)}>
                        </ha-selector>
                    `:""}

                    <!-- Entity Override -->
                    <div class="form-row">
                        <label>Entity Override</label>
                        <ha-entity-picker
                            .hass=${this.hass}
                            .value=${this.editor._getConfigValue(`${this._getBasePath(e)}.entity`)||""}
                            @value-changed=${n=>this.editor._setConfigValue(`${this._getBasePath(e)}.entity`,n.detail.value)}
                            allow-custom-entity>
                        </ha-entity-picker>
                        <div class="helper-text">Optional entity for this segment (overrides card entity)</div>
                    </div>

                    <!-- Attribute: of the segment's entity, else the card's -->
                    ${this._renderSegmentAttribute(e)}

                    <!-- Actions -->
                    <div class="section-label">Actions</div>
                    <div class="section-description">
                        Override default actions for this segment
                    </div>
                    <lcards-multi-action-editor
                        .hass=${this.hass}
                        .actions=${this._getSegmentActions(e)}
                        @value-changed=${n=>this._handleSegmentActionsChange(e,n)}>
                    </lcards-multi-action-editor>

                    <!-- Animations -->
                    ${this._renderSegmentAnimations(e)}

                    <!-- SVG Style -->
                    ${this._renderSegmentStyle(e)}

                    <!-- Delete Button (custom mode only) -->
                    ${i?"":r`
                        <ha-button
                            class="delete-button"
                            appearance="filled"
                            variant="danger"
                            @click=${()=>this._deleteSegment(e)}>
                            <ha-icon slot="start" icon="mdi:delete"></ha-icon>
                            Delete Segment
                        </ha-button>
                    `}
                `:""}
            </lcards-form-section>
        `}_handleSegmentToggle(e,t){t.target===t.currentTarget&&(t.detail.expanded?(this._spot(this._rowIds(e),true),this._expandedSegments.add(e)):this._expandedSegments.delete(e),this.requestUpdate())}_getSegmentActions(e){const t=this.segments?.[e]||{};return{tap_action:t.tap_action||{action:"none"},hold_action:t.hold_action||{action:"none"},double_tap_action:t.double_tap_action||{action:"none"}}}_handleSegmentActionsChange(e,t){const s=t.detail.value,o=this._getBasePath(e);["tap_action","hold_action","double_tap_action"].forEach(i=>{if(s[i]?.action!=="none")this.editor._setConfigValue(`${o}.${i}`,s[i]);else if(this.scope==="groups")this.editor._getConfigValue(`${o}.${i}`)!==void 0&&this.editor._removeConfigPath(`${o}.${i}`);else{const n={...this.editor._getConfigValue(o)||{}};delete n[i],this.editor._setConfigValue(o,n)}})}_renderSegmentAnimations(e){const t=this._getBasePath(e),o=(this.segments?.[e]||{}).animations||[],i=(this.editor._cardElement?._componentAnimations?.length??0)>0;return r`
            <lcards-form-section
                header="Segment Animations"
                description="Animations triggered only when this specific segment is interacted with"
                icon="mdi:animation"
                ?expanded=${false}>

                ${i?r`
                    <lcards-message type="warning">
                        This component has card-level animations (Effects tab). Segment animations run alongside them,
                        so don't repeat a preset here.
                    </lcards-message>
                `:r`
                    <lcards-message type="info">
                        <p style="margin: 0; font-size: var(--ha-font-size-m); line-height: 1.4;">
                            These animations trigger <strong>only for this segment</strong>. For card-wide animations, use the Effects tab.
                        </p>
                    </lcards-message>
                `}

                <lcards-animation-editor
                    .hass=${this.hass}
                    .animations=${o}
                    .cardElement=${this.editor._cardElement}
                    @animations-changed=${a=>{this.editor._setConfigValue(`${t}.animations`,a.detail.value)}}>
                </lcards-animation-editor>
            </lcards-form-section>
        `}_renderSegmentStyle(e){const t=this._getBasePath(e),s=this.scope==="groups";return r`
            <lcards-form-section
                header=${s?"Colours and style":"SVG Style Override"}
                description=${s?"State colours for every segment of the group (default: the drawing's colours)":"Override default SVG styling"}
                icon="mdi:palette-outline"
                ?expanded=${false}>

                <lcards-color-section-v2
                    .editor=${this.editor}
                    .config=${this.editor.config}
                    basePath="${t}.style.fill"
                    header="Fill"
                    description="SVG fill colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this.editor}
                    .config=${this.editor.config}
                    basePath="${t}.style.stroke"
                    header="Stroke"
                    description="SVG stroke colour states - supports custom states like 'heat', 'cool', 'playing', etc."
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <ha-selector
                    .hass=${this.hass}
                    .label=${"Stroke Width"}
                    .helper=${"SVG stroke width (overrides default)"}
                    .selector=${{text:{}}}
                    .value=${this.editor._getConfigValue(`${t}.style.stroke-width`)||""}
                    @value-changed=${o=>this.editor._setConfigValue(`${t}.style.stroke-width`,o.detail.value)}>
                </ha-selector>

                <ha-selector
                    .hass=${this.hass}
                    .label=${"Opacity"}
                    .helper=${"SVG opacity (0.0 = transparent, 1.0 = opaque)"}
                    .selector=${{number:{min:0,max:1,step:.1,mode:"box"}}}
                    .value=${this.editor._getConfigValue(`${t}.style.opacity`)||""}
                    @value-changed=${o=>this.editor._setConfigValue(`${t}.style.opacity`,o.detail.value)}>
                </ha-selector>
            </lcards-form-section>
        `}};c(I,"LCARdSUnifiedSegmentEditor");let k=I;customElements.get("lcards-unified-segment-editor")||customElements.define("lcards-unified-segment-editor",k);const v=" ungrouped",O=class O2 extends y{static get properties(){return{editor:{attribute:false},hass:{attribute:false},cardElement:{attribute:false},base:{type:String},content:{type:String},discoveredSegmentIds:{attribute:false}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this.cardElement=void 0,this.base="svg",this.content="",this.discoveredSegmentIds=[]}static get styles(){return _`
            :host { display: block; }
            .blocks { display: flex; flex-direction: column; gap: var(--ha-space-3); }
            .hint { margin: 0; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
            .board { display: grid; gap: var(--ha-space-2); }
            .box {
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: var(--ha-border-radius-md);
                padding: var(--ha-space-2);
                display: grid;
                gap: var(--ha-space-1);
                background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
            }
            .box.loose { border-style: dashed; background: none; }
            .box-head { display: flex; align-items: center; gap: var(--ha-space-2); min-height: var(--ha-space-8); }
            .box-name { font-weight: var(--ha-font-weight-medium); }
            .box-note { flex: 1; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
            .box-head ha-icon-button { --ha-icon-button-size: var(--ha-space-8); color: var(--secondary-text-color); }
            .pills { display: flex; flex-wrap: wrap; gap: var(--ha-space-1); min-height: var(--ha-space-7); align-items: center; }
            .pill {
                display: inline-flex;
                align-items: center;
                padding: var(--ha-space-1) var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                /* not the card colour: HA-LCARS makes it the box's own grey */
                border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--primary-color) 75%, transparent);
                background: color-mix(in srgb, var(--primary-color) 35%, var(--primary-background-color));
                color: var(--primary-text-color);
                font-size: var(--ha-font-size-s);
                cursor: grab;
                user-select: none;
            }
            .empty { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
            .actions { display: flex; justify-content: flex-end; }
            .edit-groups { display: block; margin-top: var(--ha-space-3); }
            .sortable-ghost { opacity: 0.4; }
        `}get _cfg(){return this.editor?.config?.[this.base]??{}}get _segmentEditorProps(){return this.base==="svg"?{mode:"custom",componentType:null}:{mode:"dpad",componentType:this.base}}_resolved(){return x(this.content,this._cfg.groups)}_spot(e,t=false){this.editor?._highlightSegments?.(e,{pulse:t})}_commitLists(e){const t={};for(const[s,o]of Object.entries(e))s!==v&&(t[s]={...this._cfg.groups?.[s]??{},segments:o});Object.keys(t).length&&this.editor._updateConfig({[this.base]:{groups:t}})}_onAdded(e,t,s){const{id:o,from:i}=s.detail?.data??{};if(!o||i===e)return;const a={};if(i!==v&&(a[i]=(t[i]??[]).filter(n=>n!==o)),e!==v){const n=(t[e]??[]).filter(l=>l!==o);n.splice(Math.min(s.detail.index,n.length),0,o),a[e]=n}this._commitLists(a)}_onMoved(e,t,s){if(e===v)return;const o=[...t],[i]=o.splice(s.detail.oldIndex,1);o.splice(s.detail.newIndex,0,i),this._commitLists({[e]:o})}_renderBox(e,t,s){const o=t[e]??[],i=e===v,a=!i&&Array.isArray(this._cfg.groups?.[e]?.segments);return r`
            <div class="box ${i?"loose":""}" data-box=${e}>
                <div class="box-head"
                    @pointerenter=${n=>{n.pointerType==="mouse"&&!i&&this._spot(o)}}
                    @pointerleave=${n=>{n.pointerType==="mouse"&&this._spot(null)}}
                    @click=${()=>{i||this._spot(o,true)}}>
                    <span class="box-name">${i?"Not in a group":e}</span>
                    <span class="box-note">${i?"":`${o.length} segment${o.length===1?"":"s"}, in this order${s.has(e)?" · from the drawing":""}`}</span>
                    ${i?"":s.has(e)?a?r`<ha-icon-button .label=${"Reset the segments to the drawing's"} title="Reset the segments to the drawing's" @click=${()=>this.editor._removeConfigPath(`${this.base}.groups.${e}.segments`)}><ha-icon icon="mdi:restore"></ha-icon></ha-icon-button>`:"":r`<ha-icon-button .label=${"Delete group"} title="Delete group" @click=${()=>this._remove(e)}><ha-icon icon="mdi:delete-outline"></ha-icon></ha-icon-button>`}
                </div>
                <ha-sortable group="lcards-svg-parts" draggable-selector=".pill"
                    @item-added=${n=>this._onAdded(e,t,n)}
                    @item-moved=${n=>this._onMoved(e,o,n)}>
                    <div class="pills">
                        ${U(o,n=>n,n=>r`<span class="pill" .sortableData=${{id:n,from:e}}
                            @pointerenter=${l=>{l.pointerType==="mouse"&&this._spot([n])}}
                            @pointerleave=${l=>{l.pointerType==="mouse"&&this._spot(null)}}
                            @click=${()=>this._spot([n],true)}>${n}</span>`)}
                        ${o.length?"":r`<span class="empty">${i?"Every segment is in a group.":"Drag segments here."}</span>`}
                    </div>
                </ha-sortable>
            </div>`}async _add(){const e=await R({title:"New group",message:"A name for the group: its key under groups, and what an animation targets. Then drag segments into it.",label:"Group name",confirmText:"Create"}),t=typeof e=="string"?e.trim().replace(/[^\w-]+/g,"_"):"";!t||this._resolved().groups[t]||this.editor._setConfigValue(`${this.base}.groups.${t}`,{segments:[]})}async _remove(e){await H({title:"Delete group",message:`Delete the group "${e}"? Its segments go back to "Not in a group" and keep their own settings.`})&&this.editor._removeConfigPath(`${this.base}.groups.${e}`)}render(){const e=this._resolved(),{groups:t,fromDrawing:s}=e,o=Object.keys(t),i=Object.fromEntries(o.map(h=>[h,t[h].ids])),a=new Set(Object.values(i).flat());i[v]=this.discoveredSegmentIds.filter(h=>!a.has(h));const{mode:n,componentType:l}=this._segmentEditorProps;return r`
            <div class="blocks">
                <lcards-form-section
                    header="Groups"
                    description=${o.length?"One entity, one set of colours and one animation for several segments":"Put segments in a group to give them one entity, one set of colours and one animation"}
                    icon="mdi:group"
                    ?expanded=${o.length>0}
                    ?outlined=${true}>
                    ${o.length?r`
                        <lcards-unified-segment-editor
                            scope="groups"
                            .editor=${this.editor}
                            .hass=${this.hass}
                            mode=${n}
                            .componentType=${l}
                            .segments=${this._cfg.groups||{}}
                            .groupInfo=${e}
                            .only=${o}>
                        </lcards-unified-segment-editor>`:""}
                    <lcards-form-section
                        class="edit-groups"
                        header="Edit groups"
                        description="Which segments belong together, and their order"
                        icon="mdi:drag-variant"
                        ?expanded=${false}
                        ?outlined=${true}
                        ?nested=${true}>
                        <p class="hint">Drag a segment to another group, or within its group to change the order the segments light in. Point at a segment or a group's name to see it in the preview.</p>
                        <div class="board">
                            ${o.map(h=>this._renderBox(h,i,s))}
                            ${this._renderBox(v,i,s)}
                        </div>
                        <div class="actions">
                            <ha-button appearance="outlined" @click=${()=>this._add()}>
                                <ha-icon slot="start" icon="mdi:plus"></ha-icon>
                                New group
                            </ha-button>
                        </div>
                    </lcards-form-section>
                </lcards-form-section>
                <lcards-form-section
                    header="Segments"
                    description=${o.length?"A segment's own settings win over its group":"Each segment of the drawing, and the defaults for all of them"}
                    icon="mdi:shape-outline"
                    ?expanded=${o.length===0}
                    ?outlined=${true}>
                    <lcards-unified-segment-editor
                        .editor=${this.editor}
                        .hass=${this.hass}
                        mode=${n}
                        .componentType=${l}
                        .segments=${this._cfg.segments||{}}
                        .predefinedSegmentIds=${this.discoveredSegmentIds}
                        .discoveredSegmentIds=${this.discoveredSegmentIds}
                        ?showDefaults=${true}>
                    </lcards-unified-segment-editor>
                </lcards-form-section>
            </div>`}};c(O,"LCARdSSvgPartsEditor");let P=O;customElements.get("lcards-svg-parts-editor")||customElements.define("lcards-svg-parts-editor",P);const T=class T2 extends J{constructor(){super(),this.editor=void 0,this.cardType="button",this._cardElement=null,this._svgSrcLoaded=null}_getButtonPresetOptions(){const e=window.lcards?.core?.stylePresetManager;return e?e.getAvailablePresets("button").map(t=>({value:t,label:t.replace(/-/g," ").replace(/\b\w/g,s=>s.toUpperCase())})):[]}static get styles(){return[super.styles,K]}firstUpdated(){super.firstUpdated?.({}),this._tryFindCardElement()}_tryFindCardElement(){let e=0;const t=10,s=c(()=>{e++,this._findCardElement(),!this._cardElement&&e<t&&requestAnimationFrame(s)},"tryFind");requestAnimationFrame(s)}_highlightSegments(e,t){this._cardElement?.isConnected||this._findCardElement(),this._cardElement?.highlightSegments?.(e,t)}_findCardElement(){const e=`lcards-${this.cardType}`;if(this._cardElement?.isConnected)return;let t=null;const s=this.closest(".wrapper");if(s){const o=s.getRootNode();if(o instanceof ShadowRoot){const i=o.host;if(i){const a=i.parentElement;if(a){const n=a.parentElement;if(n){const l=n.querySelector(".element-preview");if(l){const h=c((d,g=0)=>{if(g>5)return null;const m=d.querySelector(e);if(m)return m;const p=d.querySelectorAll("*");for(const b of p)if(b.shadowRoot){const $=h(b.shadowRoot,g+1);if($)return $}return null},"searchInShadows");t=l.querySelector(e),t||(t=h(l)),t||u.warn("[ButtonEditor] Card preview not found in .element-preview")}else a.classList?.contains("element-editor")?u.warn("[ButtonEditor] .element-preview not found in editor dialog"):u.debug("[ButtonEditor] Embedded editor without a preview pane; using the global search")}}}}}if(!t&&(t=document.querySelector(e),!t)){const o=document.querySelectorAll("*");for(const i of o)if(i.shadowRoot&&(t=i.shadowRoot.querySelector(e),t))break}t&&t!==this._cardElement&&(this._cardElement=t,this.requestUpdate())}get _effectiveAnimations(){const e=this._cardElement?._editorSystemAnimations||[],t=this.config.animations||[],s=new Set(e.map(i=>i.id).filter(Boolean)),o=e.map(i=>{const a=t.find(l=>l.id===i.id);if(!a)return{...i};const n={...i};return a.enabled===false?n.enabled=false:delete n.enabled,a.trigger!==void 0&&(n.trigger=a.trigger),a.params&&(n.params={...i.params,...a.params}),n});for(const i of t)(!i.id||!s.has(i.id))&&o.push({...i});return o}_getAttributeOptions(){const e=this.config?.entity;if(!e||!this.hass?.states?.[e])return[];const t=this.hass.states[e];return Object.keys(t.attributes||{}).sort()}_renderComponentPresetSelector(){const e=this.config?.component;if(!e)return r``;const s=window.lcards?.core?.getComponentManager?.()?.getComponent?.(e)?.getPresetNames?.()||[],o=Object.keys(this.config?.[e]?.custom_presets||{}),i=[...s];for(const l of o)i.includes(l)||i.push(l);if(i.length<=1&&!this.config?.preset)return r``;const a=i.map(l=>({value:l,label:l.replace(/_/g," ").replace(/\b\w/g,h=>h.toUpperCase())})),n=this.config?.preset||"default";return r`
            <ha-selector
                .hass=${this.hass}
                .label=${"Component Preset"}
                .helper=${`Choose the condition/state preset for this ${e} component`}
                .selector=${{select:{mode:"dropdown",options:a}}}
                .value=${n}
                @value-changed=${l=>this._setConfigValue("preset",l.detail.value)}>
            </ha-selector>
        `}_getMode(){return this.config.component?"component":this.config.svg!==void 0?"svg":"preset"}_getTabDefinitions(){const e=this._getMode(),t=[{label:"Config",content:c(()=>this._renderFromConfig(this._getConfigTabConfig()),"content")}];return e==="preset"&&t.push({label:"Card & Border",content:c(()=>this._renderFromConfig(this._getCardBorderTabConfig()),"content")},{label:"Zones",content:c(()=>this._renderZonesTab(),"content")},{label:"Text",content:c(()=>this._renderTextTab(),"content")},{label:"Icon",content:c(()=>this._renderIconTab(),"content")}),(e==="component"||e==="svg")&&t.push({label:"Segments",content:c(()=>this._renderSegmentsTab(),"content")}),e==="component"&&t.push({label:"Zones",content:c(()=>this._renderZonesTab(),"content")},{label:"Text",content:c(()=>this._renderTextTab(),"content")}),e==="preset"&&t.push({label:"Actions",content:c(()=>this._renderActionsTab(),"content")}),t.push({label:"Effects",content:c(()=>this._renderEffectsTab(),"content")}),t.push({label:"Sound",content:c(()=>this._renderSoundTab(["card_tap","card_hold","card_double_tap","card_hover","card_denied","toggle_on","toggle_off"]),"content")}),[...t,...this._getUtilityTabs()]}_getConfigTabConfig(){const e=this._getMode(),t=this._buildConfigTab({infoMessage:"Configure the basic settings for your LCARdS button card. Select an entity to control or leave blank for a static button.",showBasicSection:false,modeSections:[{type:"section",header:"Button Configuration",description:"Choose between preset buttons, custom SVG, or interactive components",icon:"mdi:cog",expanded:true,outlined:true,children:[{type:"custom",render:c(()=>r`
                                <ha-selector
                                    .hass=${this.hass}
                                    .label=${"Mode"}
                                    .helper=${e==="preset"?"Preset mode: Use shape presets with text, icons, and styling":e==="svg"?"Custom SVG mode: Use your own SVG with interactive segments":"Component mode: Use complex interactive components like dpads"}
                                    .selector=${{select:{mode:"dropdown",options:[{value:"preset",label:"Buttons (preset: lozenge, bullet, etc.)"},{value:"component",label:"SVG Components (component: dpad, etc.)"},{value:"svg",label:"Custom SVG with Segments (svg: )"}]}}}
                                    .value=${e}
                                    @value-changed=${this._handleModeChange}>
                                </ha-selector>
                            `,"render")},...e==="preset"?[{type:"custom",render:c(()=>F(e,r`
                                    <ha-selector
                                        .hass=${this.hass}
                                        .selector=${{select:{mode:"dropdown",options:this._getButtonPresetOptions()}}}
                                        .value=${this.config.preset||"lozenge"}
                                        .label=${"Preset Style"}
                                        @value-changed=${s=>this._setConfigValue("preset",s.detail.value)}>
                                    </ha-selector>
                                `),"render")}]:[],...e==="component"?[{type:"custom",render:c(()=>F(e,r`
                                    <ha-selector
                                        .hass=${this.hass}
                                        .selector=${{select:{mode:"dropdown",options:Q("button").map(s=>({value:s,label:Y(s)?.metadata?.name||s}))}}}
                                        .value=${this.config.component||"dpad"}
                                        .label=${"Component Type"}
                                        @value-changed=${s=>this._handleComponentTypeChange(s.detail.value)}>
                                    </ha-selector>
                                `),"render")},{type:"custom",render:c(()=>this._renderComponentPresetSelector(),"render")},{type:"custom",render:c(()=>r`
                                    <lcards-message
                                        type="info"
                                        message="Use the Segments tab to colour the component segments. Use the Text tab to override label content.">
                                    </lcards-message>
                                `,"render")}]:[],...e==="svg"?[{type:"custom",render:c(()=>r`
                                    <lcards-message
                                        type="info"
                                        message="Use the Segments tab to configure your custom SVG content and segment interactions.">
                                    </lcards-message>
                                `,"render")}]:[]]}]});return t.splice(2,0,{type:"section",header:"Entity Configuration",description:"Entity and the attributes that drive colours and ranges",icon:"mdi:home-automation",expanded:false,outlined:true,children:[{type:"custom",render:c(()=>r`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Entity"}
                            .value=${this.config?.entity||""}
                            .selector=${{entity:{}}}
                            @value-changed=${s=>{const o=s.detail.value;o?this._setConfigValue("entity",o):this._removeConfigPath("entity")}}>
                        </ha-selector>
                    `,"render")},{type:"custom",render:c(()=>this._renderRangesAttributeSelector(),"render")},{type:"custom",render:c(()=>this._renderStateAttributeSelector(),"render")},{type:"custom",render:c(()=>this._renderStateClassificationElseSelector(),"render")}]}),t.push({type:"section",header:"Card Identification",description:"Identification for rules engine targeting",icon:"mdi:tag",expanded:false,outlined:true,children:[{type:"field",path:"id",label:"Card ID",helper:"[Optional] Custom ID for targeting with rules and animations"},{type:"field",path:"tags",label:"Tags",helper:"Select existing tags or type new ones for rule targeting"}]}),t.push({type:"section",header:"Sizing",description:"Override card dimensions: useful in stacks, overlays, or any auto-height container",icon:"mdi:resize",expanded:false,outlined:true,children:[{type:"grid",columns:2,children:[{type:"field",path:"height",label:"Height",helper:"Fixed height (e.g. 56px). Overrides grid row height."},{type:"field",path:"width",label:"Width",helper:"Fixed width (e.g. 200px). Overrides grid column width."},{type:"field",path:"min_height",label:"Min Height",helper:"Floor height. Bare integer = px, or CSS units (e.g. 40px, 10vh)."},{type:"field",path:"min_width",label:"Min Width",helper:"Floor width. Bare integer = px, or CSS units (e.g. 80px, 10vw)."},{type:"field",path:"max_height",label:"Max Height",helper:"Ceiling height. Bare integer = px, or CSS units (e.g. 400px, 80vh)."},{type:"field",path:"max_width",label:"Max Width",helper:"Ceiling width. Bare integer = px, or CSS units (e.g. 600px, 80vw)."},{type:"field",path:"overflow",label:"Overflow",helper:"Sets both axes. Use overflow_x / overflow_y to override per axis."},{type:"field",path:"z_index",label:"Z-Index",helper:"Stacking order. Higher = in front within the same stacking context."},{type:"field",path:"overflow_x",label:"Overflow X",helper:"Horizontal axis: overrides the Overflow setting."},{type:"field",path:"overflow_y",label:"Overflow Y",helper:"Vertical axis: overrides the Overflow setting."}]},{type:"custom",render:c(()=>this._renderLayoutCardHint(),"render")}]}),t}_getCardBorderTabConfig(){return[{type:"section",header:"Card Background",description:"Background colours by state",icon:"mdi:format-color-fill",expanded:false,outlined:true,children:[{type:"custom",render:c(()=>r`
                            <lcards-color-section-v2
                                .editor=${this}
                                basePath="style.card.color.background"
                                header="Background Colours"
                                description="Card background colour for each state - supports custom states like 'idle', 'buffering', etc."
                                .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                                ?allowCustomStates=${true}
                                ?expanded=${false}>
                            </lcards-color-section-v2>
                        `,"render")}]},{type:"custom",render:c(()=>this._renderShapeTextureSection(),"render")},{type:"custom",render:c(()=>r`
                    <lcards-border-editor
                        .editor=${this}
                        path="style.border"
                        label="Borders & Corners"
                        ?showPreview=${true}>
                    </lcards-border-editor>
                `,"render")}]}_renderShapeTextureSection(){return r`
            <lcards-form-section
                header="Shape Texture"
                description="Apply an SVG texture or animation pattern inside the button shape"
                icon="mdi:texture"
                ?expanded=${!!this.config?.shape_texture?.preset}
                ?outlined=${true}>
                <lcards-shape-texture-editor
                    .hass=${this.hass}
                    .config=${this.config?.shape_texture??null}
                    @texture-changed=${e=>{e.detail.value?this._setConfigValue("shape_texture",e.detail.value):this._removeConfigPath("shape_texture")}}>
                </lcards-shape-texture-editor>
            </lcards-form-section>
        `}_renderTextTab(){const e=this.config?.text||{};let t={},s=[];if(this.config?.component){const o=window.lcards?.core?.getComponentManager?.()?.getComponent?.(this.config.component);t={...o?.zones||{}},Object.keys(t).length&&!t.full&&(t.full="Full (the whole symbol)");const i=Object.keys(o?.text||{}).filter(a=>a!=="default");s=i.length>0?i:[]}else t={body:"Body",full:"Full",...(this.config?.show_icon||this.config?.icon_only)&&(this.config?.icon_area||"left")!=="none"?{icon:"Icon"}:{}};for(const o of Object.keys(this.config?.zones||{}))t[o]||(t[o]=o.replace(/_/g," ").replace(/\b\w/g,i=>i.toUpperCase()));return r`
            <lcards-multi-text-editor-v2
                .editor=${this}
                .text=${e}
                .hass=${this.hass}
                .availableZones=${t}
                .componentTextFields=${s}
                @text-changed=${o=>{this.config={...this.config,text:o.detail.value},this._updateConfig(this.config,"visual")}}>
            </lcards-multi-text-editor-v2>
        `}_renderIconTab(){return r`
            <lcards-icon-editor
                .editor=${this}
                .hass=${this.hass}
                .config=${this.config}>
            </lcards-icon-editor>
        `}_renderActionsTab(){const e=W(this.config),t=[{value:"pointer",label:"Pointer (hand), default"},{value:"default",label:"Default (arrow)"},{value:"none",label:"None (hidden)"},{value:"not-allowed",label:"Not allowed"},{value:"crosshair",label:"Crosshair"},{value:"grab",label:"Grab"},{value:"zoom-in",label:"Zoom in"},{value:"help",label:"Help"},{value:"wait",label:"Wait"},{value:"progress",label:"Progress"},{value:"move",label:"Move"},{value:"copy",label:"Copy"},{value:"text",label:"Text"}];return r`
            <lcards-form-section
                header="Hover &amp; Cursor"
                icon="mdi:cursor-default-click"
                ?expanded=${true}>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Show hover effects (colour change & hover animations)"}
                    .helper=${"When off, mouse-over does not change the button colour or trigger hover animations. Tap/hold actions are unaffected. Left unset, it is on when the button has an action or an entity a tap can toggle."}
                    .selector=${{boolean:{}}}
                    .value=${e}
                    @value-changed=${s=>{this._updateConfig({interactive:s.detail.value!==false})}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Cursor style"}
                    .helper=${"CSS cursor shown when hovering over the button. Leave blank to use the default (pointer when interactive, arrow when hover effects are off)."}
                    .selector=${{select:{mode:"dropdown",custom_value:true,options:t}}}
                    .value=${this.config.style?.cursor??""}
                    @value-changed=${s=>{const o=s.detail.value;if(o)this._updateConfig({style:{cursor:o}});else{const i={...this.config.style||{}};delete i.cursor,this._updateConfig({style:i})}}}>
                </ha-selector>
            </lcards-form-section>
            <lcards-multi-action-editor
                .hass=${this.hass}
                .actions=${{tap_action:this.config.tap_action,hold_action:this.config.hold_action,double_tap_action:this.config.double_tap_action}}
                .defaults=${{tap_action:{action:"toggle"}}}
                @value-changed=${this._handleActionsChange}>
            </lcards-multi-action-editor>
        `}_renderSegmentsTab(){const e=this._getMode();if(e==="component"){const t=this.config.component||"dpad";if(t==="alert")return r`
                    <lcards-message
                        type="info"
                        message="Override the default segment colours for the alert shape and bars. Text labels are configured in the Text tab.">
                    </lcards-message>
                    ${this._renderAlertColorSection()}
                    <lcards-unified-segment-editor
                        .editor=${this}
                        mode="dpad"
                        componentType="alert"
                        .segments=${this.config.alert?.segments||{}}
                        .predefinedSegmentIds=${["shape","bars"]}
                        ?showDefaults=${false}
                        .hass=${this.hass}>
                    </lcards-unified-segment-editor>
                    ${this._renderCustomPresetsSection()}
                    ${this._renderRangesConfig()}
                `;const s=window.lcards?.core?.getComponentManager?.()?.getComponent?.(t);return s?.svg?r`
                    <lcards-svg-parts-editor
                        .editor=${this}
                        .hass=${this.hass}
                        .cardElement=${this._cardElement}
                        base=${t}
                        .content=${s.svg}
                        .discoveredSegmentIds=${this._componentPartIds(s)}>
                    </lcards-svg-parts-editor>
                    ${this._renderRangesConfig()}
                `:r`
                <lcards-message
                    type="info"
                    message="Segment editor for '${t}' is not yet available.">
                </lcards-message>
                ${this._renderRangesConfig()}
            `}else if(e==="svg"){const t=this.config.svg?.src!==void 0&&this.config.svg?.content===void 0,s=this._svgDrawingContent(),o=this._getDiscoveredSegmentIds(),i=this._getSvgParseError();return r`
                <lcards-form-section
                    header="Drawing"
                    description="Your SVG markup, or a file"
                    icon="mdi:vector-square"
                    ?expanded=${true}
                    ?outlined=${true}>
                    <ha-selector .hass=${this.hass} .label=${"Drawing from"}
                        .selector=${{select:{mode:"box",options:[{value:"inline",label:"SVG markup"},{value:"file",label:"A file"}]}}}
                        .value=${t?"file":"inline"}
                        @value-changed=${a=>this._setSvgSourceMode(a.detail.value)}></ha-selector>
                    ${t?r`
                        <lcards-asset-source-picker
                            .hass=${this.hass}
                            .value=${this.config.svg?.src||""}
                            .assetOptions=${[]}
                            .accept=${["image/svg+xml"]}
                            label="Source"
                            @value-changed=${a=>{a.stopPropagation(),this._setConfigValue("svg.src",a.detail.value)}}>
                        </lcards-asset-source-picker>
                    `:r`
                        <div class="form-row">
                            <ha-code-editor
                                mode="yaml"
                                linewrap
                                .value=${this.config.svg?.content||""}
                                placeholder="<svg viewBox='0 0 100 100'>...</svg>"
                                @value-changed=${a=>{a.stopPropagation(),this._setConfigValue("svg.content",a.detail.value)}}>
                            </ha-code-editor>
                        </div>
                    `}
                    <div class="helper-text">
                        ${o.length>0?`Found ${o.length} segment(s): ${o.join(", ")}`:t&&this.config.svg?.src&&s===null?"Loading the drawing...":"No segments found. Add id attributes to your SVG elements."}
                    </div>
                </lcards-form-section>

                ${i?r`
                    <lcards-message
                        type="error"
                        message="SVG Parse Error: ${i}">
                    </lcards-message>
                `:""}

                <lcards-svg-parts-editor
                    .editor=${this}
                    .hass=${this.hass}
                    .cardElement=${this._cardElement}
                    .content=${s||""}
                    .discoveredSegmentIds=${o}>
                </lcards-svg-parts-editor>
            `}return r`
            <lcards-message
                type="warning"
                message="Segments tab is only available in SVG or Component mode.">
            </lcards-message>
        `}_setSvgSourceMode(e){const t={...this.config.svg||{}};if(e==="file"){if(t.src!==void 0&&t.content===void 0)return;delete t.content,t.src=t.src||""}else{if(t.content!==void 0)return;delete t.src,t.content=""}this._replaceConfig({...this.config,svg:t})}_svgDrawingContent(){const e=this.config.svg;if(!e)return"";if(e.content!==void 0||!e.src)return e.content||"";const t=String(e.src);if(this._svgSrcLoaded?.src===t)return this._svgSrcLoaded.content;this._svgSrcLoaded={src:t,content:null};const s=window.lcards?.core?.assetManager,o=s?t.startsWith("media-source://")?s.loadSvgFromMediaSource(t):s.loadSvg(t):Promise.resolve(null);return Promise.resolve(o).then(i=>{this._svgSrcLoaded?.src===t&&(this._svgSrcLoaded={src:t,content:typeof i=="string"?i:""},this.requestUpdate())}).catch(()=>{this._svgSrcLoaded?.src===t&&(this._svgSrcLoaded={src:t,content:""}),this.requestUpdate()}),null}_getDiscoveredSegmentIds(){const e=this._svgDrawingContent();if(!e)return this._svgParseError=null,[];try{const s=new DOMParser().parseFromString(e,"image/svg+xml"),o=s.querySelector("parsererror");if(o)return this._svgParseError=o.textContent||"Invalid SVG markup",u.error("❌ [LCARdS Button Editor] SVG parse error:",this._svgParseError),[];this._svgParseError=null;const i=s.querySelectorAll("[id]"),a=Array.from(i).map(n=>n.id);return this._svgParseError=null,a}catch(t){return this._svgParseError=t.message||"Failed to parse SVG",u.error("❌ [LCARdS Button Editor] SVG parse exception:",t),[]}}_getSvgParseError(){return this._svgParseError||null}_drawingGroups(){const e=this._getMode();if(e==="component"){const t=this.config.component,s=window.lcards?.core?.getComponentManager?.()?.getComponent?.(t);return x(s?.svg||"",this.config[t]?.groups).groups}return e==="svg"?x(this._svgDrawingContent()||"",this.config.svg?.groups).groups:{}}_componentPartIds(e){const t=Object.keys(e.segments||{});if(t.length)return t;try{const s=new DOMParser().parseFromString(e.svg,"image/svg+xml");return Array.from(s.querySelectorAll("[id]"),o=>o.id)}catch{return[]}}_handleComponentTypeChange(e){if(!e||e===this.config.component)return;const t=this.config.component,s={...this.config};t&&delete s[t];for(const o of X())o!==e&&delete s[o];delete s.text,delete s.preset,delete s.animations,s.component=e,s[e]={segments:{}},this._replaceConfig(s),u.debug(`[LCARdSButtonEditor] Component type changed: ${t} → ${e}`)}_handleModeChange(e){const t=e.detail.value,s=this._getMode();if(t===s)return;let o=[],i={};if(t==="preset")o=["preset","text","icon","show_icon","icon_area","icon_style","icon_area_background"],i.preset="lozenge";else if(t==="component")o=["component","dpad","alert","preset","text","entity"],i.component="dpad",i.dpad={segments:{}};else if(t==="svg"){o=["svg"];const n=`<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
  <!-- Example interactive segments -->
  <rect id="segment-1" x="10" y="10" width="80" height="80" fill="#ff9800" rx="8"/>
  <text x="50" y="55" text-anchor="middle" fill="white" font-size="14">Segment 1</text>

  <circle id="segment-2" cx="150" cy="50" r="40" fill="#2196f3"/>
  <text x="150" y="55" text-anchor="middle" fill="white" font-size="14">Segment 2</text>

  <rect id="segment-3" x="210" y="10" width="80" height="80" fill="#4caf50" rx="8"/>
  <text x="250" y="55" text-anchor="middle" fill="white" font-size="14">Segment 3</text>

  <path id="segment-4" d="M 10 120 L 140 120 L 75 180 Z" fill="#9c27b0"/>
  <text x="75" y="150" text-anchor="middle" fill="white" font-size="14">Segment 4</text>

  <ellipse id="segment-5" cx="220" cy="150" rx="70" ry="40" fill="#f44336"/>
  <text x="220" y="155" text-anchor="middle" fill="white" font-size="14">Segment 5</text>
</svg>`;i.svg={content:this.config.svg?.content||n,segments:{}}}const a=this._cleanConfigForMode(this.config,t,o);Object.assign(a,i),this._replaceConfig(a)}_handleActionsChange(e){const t=e.detail.value,s={};t.tap_action&&(s.tap_action=t.tap_action),t.hold_action&&(s.hold_action=t.hold_action),t.double_tap_action&&(s.double_tap_action=t.double_tap_action);const o={...this.config,...s};!t.tap_action&&this.config.tap_action&&delete o.tap_action,!t.hold_action&&this.config.hold_action&&delete o.hold_action,!t.double_tap_action&&this.config.double_tap_action&&delete o.double_tap_action,this._replaceConfig(o)}_renderRangesConfig(){const e=this.config?.component,t=!!this.config?.entity,o=window.lcards?.core?.getComponentManager?.()?.getComponent?.(e)?.getPresetNames?.()||[],i=Object.keys(this.config?.[e]?.custom_presets||{}),a=[...o];for(const g of i)a.includes(g)||a.push(g);const n=a.map(g=>({value:g,label:g.replace(/_/g," ").replace(/\b\w/g,m=>m.toUpperCase())})),l=this.config?.ranges||[];return a.length<=1&&l.length===0?r``:r`
            <lcards-form-section
                header="State-Driven Presets (Ranges)"
                description="Auto-switch the component preset based on entity state value"
                icon="mdi:tune-variant"
                ?expanded=${l.length>0}
                ?outlined=${true}>

                ${t?r`
                    <lcards-message type="info">
                        Ranges run top to bottom; the first match sets the preset. The value compared is the
                        <strong>Range Attribute</strong> above.
                    </lcards-message>

                    <div style="${"display: flex; flex-direction: column; gap: 8px; margin: 12px 0 4px;"}">
                        ${l.length===0?r`
                            <div style="${"text-align: center; padding: 24px 16px; color: var(--secondary-text-color);"}">
                                <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 4px;">No ranges defined</div>
                                <div style="font-size: var(--ha-font-size-s);">Add a range to switch presets based on entity state</div>
                            </div>
                        `:l.map((g,m)=>this._renderRangeRow(g,m,n))}
                    </div>

                    <ha-button @click=${()=>this._addPresetRange()}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Range
                    </ha-button>
                `:r`
                    <lcards-message type="info"
                        message="Select an entity above to enable state-driven preset switching.">
                    </lcards-message>
                `}
            </lcards-form-section>
        `}_renderRangeRow(e,t,s){const o=e.equals!==void 0?"equals":e.above!==void 0&&e.below!==void 0?"between":e.above!==void 0?"above":e.at_least!==void 0?"at_least":e.below!==void 0?"below":e.at_most!==void 0?"at_most":"above",i=[{value:"above",label:"> Above"},{value:"at_least",label:"≥ At Least"},{value:"below",label:"< Below"},{value:"at_most",label:"≤ At Most"},{value:"between",label:"↔ Between"},{value:"equals",label:"= Equals (string)"}],a=["display: flex; flex-direction: column; gap: 10px;","padding: 12px;","background: var(--secondary-background-color);","border-radius: 8px;","border: 1px solid var(--divider-color);"].join(" ");return r`
            <div style="${a}">

                <!-- Row 1: Preset + Delete -->
                <div style="${"display: flex; align-items: flex-end; gap: 8px;"}">
                    <div style="flex: 1;">
                        ${s.length>0?r`
                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Preset"}
                                .selector=${{select:{mode:"dropdown",options:s}}}
                                .value=${e.preset||""}
                                @value-changed=${d=>this._updateRangeField(t,"preset",d.detail.value)}>
                            </ha-selector>
                        `:r`
                            <ha-input
                                style="width: 100%;"
                                .label=${"Preset name"}
                                .value=${e.preset||""}
                                @change=${d=>this._updateRangeField(t,"preset",d.target.value)}>
                            </ha-input>
                        `}
                    </div>
                    <ha-icon-button
                        .label=${"Remove range"}
                        .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}
                        @click=${()=>this._deletePresetRange(t)}>
                    </ha-icon-button>
                </div>

                <!-- Row 2: Condition + Value(s) -->
                <div style="${o==="between"?"display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; align-items: end;":"display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;"}">

                    <ha-selector
                        .hass=${this.hass}
                        .label=${"When"}
                        .selector=${{select:{mode:"dropdown",options:i}}}
                        .value=${o}
                        @value-changed=${d=>this._updateRangeCondition(t,d.detail.value,e)}>
                    </ha-selector>

                    ${o==="between"?r`
                        <ha-input
                            .label=${"From (>)"}
                            type="number"
                            .value=${String(e.above??"")}
                            @change=${d=>this._updateRangeField(t,"above",parseFloat(d.target.value))}>
                        </ha-input>
                        <ha-input
                            .label=${"To (<)"}
                            type="number"
                            .value=${String(e.below??"")}
                            @change=${d=>this._updateRangeField(t,"below",parseFloat(d.target.value))}>
                        </ha-input>
                    `:o==="equals"?r`
                        <ha-input
                            .label=${"Value"}
                            .value=${String(e.equals??"")}
                            @change=${d=>this._updateRangeField(t,"equals",d.target.value)}>
                        </ha-input>
                    `:r`
                        <ha-input
                            .label=${o==="above"?"Min (>)":o==="at_least"?"Min (≥)":o==="at_most"?"Max (≤)":"Max (<)"}
                            type="number"
                            .value=${String(e[o]??"")}
                            @change=${d=>this._updateRangeField(t,o,parseFloat(d.target.value))}>
                        </ha-input>
                    `}
                </div>

                ${this.config?.component==="alert"?r`
                    <!-- Row 3: Per-range color overrides (alert component only) -->
                    <details style="margin-top: 4px;" ?open=${!!(e.color?.shape||e.color?.bars)}>
                        <summary style="cursor: pointer; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); user-select: none; padding: 4px 0; list-style: none; display: flex; align-items: center; gap: 6px;">
                            <ha-icon icon="mdi:palette" style="--mdc-icon-size: 14px; opacity: 0.7;"></ha-icon>
                            Color override
                            ${e.color?.shape||e.color?.bars?r`<span style="color: var(--primary-color); font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium);">(active)</span>`:""}
                        </summary>
                        <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 8px;">
                            <!-- Shape picker card -->
                            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                                <div style="display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: var(--secondary-background-color);">
                                    <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 15px; flex-shrink: 0;"></ha-icon>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Shape fill</div>
                                </div>
                                <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                    <lcards-color-picker
                                        .hass=${this.hass}
                                        .value=${e.color?.shape||""}
                                        ?showPreview=${true}
                                        ?allowMatchLight=${this._isLightEntity}
                                        .entityId=${this.config?.entity||""}
                                        @value-changed=${d=>this._updateRangeColor(t,"shape",d.detail.value)}>
                                    </lcards-color-picker>
                                </div>
                            </div>
                            <!-- Bars picker card -->
                            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                                <div style="display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: var(--secondary-background-color);">
                                    <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 15px; flex-shrink: 0;"></ha-icon>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Bars stroke</div>
                                </div>
                                <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                    <lcards-color-picker
                                        .hass=${this.hass}
                                        .value=${e.color?.bars||""}
                                        ?showPreview=${true}
                                        ?allowMatchLight=${this._isLightEntity}
                                        .entityId=${this.config?.entity||""}
                                        @value-changed=${d=>this._updateRangeColor(t,"bars",d.detail.value)}>
                                    </lcards-color-picker>
                                </div>
                            </div>
                        </div>
                    </details>
                `:""}
            </div>
        `}_renderAlertColorSection(){const e=this.config?.alert?.color?.shape||"",t=this.config?.alert?.color?.bars||"";return r`
            <lcards-form-section
                header="Alert Colours"
                description="Override preset colours for the shield shape and animated bars."
                icon="mdi:palette"
                ?expanded=${!!(e||t)}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message type="info"
                    message="These colors take highest priority: they override both the active preset and the segments settings below. Leave blank to inherit from the active preset.">
                </lcards-message>

                <div style="display: flex; flex-direction: column; gap: 8px; padding: 8px 0;">
                    <!-- Shape picker card -->
                    <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                        <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--secondary-background-color);">
                            <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;"></ha-icon>
                            <div>
                                <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Shape fill</div>
                                <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Shield outline fill color</div>
                            </div>
                        </div>
                        <div style="padding: 12px 16px; background: var(--primary-background-color);">
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${e}
                                ?showPreview=${true}
                                ?allowMatchLight=${this._isLightEntity}
                                .entityId=${this.config?.entity||""}
                                @value-changed=${o=>{o.detail.value?this._setConfigValue("alert.color.shape",o.detail.value):this._removeConfigPath("alert.color.shape")}}>
                            </lcards-color-picker>
                        </div>
                    </div>
                    <!-- Bars picker card -->
                    <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                        <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--secondary-background-color);">
                            <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;"></ha-icon>
                            <div>
                                <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Bars stroke</div>
                                <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Animated bar line color</div>
                            </div>
                        </div>
                        <div style="padding: 12px 16px; background: var(--primary-background-color);">
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${t}
                                ?showPreview=${true}
                                ?allowMatchLight=${this._isLightEntity}
                                .entityId=${this.config?.entity||""}
                                @value-changed=${o=>{o.detail.value?this._setConfigValue("alert.color.bars",o.detail.value):this._removeConfigPath("alert.color.bars")}}>
                            </lcards-color-picker>
                        </div>
                    </div>
                </div>
            </lcards-form-section>
        `}_renderCustomPresetsSection(){const t=window.lcards?.core?.getComponentManager?.()?.getComponent?.("alert")?.getPresetNames?.()??[],s=this.config?.alert?.custom_presets??{},o=Object.keys(s);return r`
            <lcards-form-section
                header="Custom Presets"
                description="Define new alert presets or override built-in preset colours."
                icon="mdi:palette-swatch"
                ?expanded=${o.length>0}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message type="info"
                    message="Use the same name as a built-in preset (e.g. condition_red) to override its colors, or use a new name to define your own preset.">
                </lcards-message>

                <div style="display: flex; flex-direction: column; gap: 8px; margin: 8px 0;">
                    ${o.map(i=>this._renderCustomPresetRow(i,s[i],t))}
                </div>

                <ha-button @click=${()=>this._addCustomPreset()}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Custom Preset
                </ha-button>
            </lcards-form-section>
        `}_renderCustomPresetRow(e,t,s){const o=s.includes(e),i=this._expandedCustomPresets?.[e]??false,a=t?.segments?.shape?.style?.fill??"",n=t?.segments?.bars?.style?.stroke??"",l=t?.text?.alert_text?.color??"",h=t?.text?.sub_text?.color??"";return r`
            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden; transition: border-color 0.2s;">
                <!-- Row header -->
                <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer; user-select: none; background: var(--secondary-background-color); transition: background 0.2s;"
                     @click=${()=>this._toggleCustomPresetExpanded(e)}>
                    <ha-icon
                        icon=${o?"mdi:palette-advanced":"mdi:palette-swatch-outline"}
                        style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;">
                    </ha-icon>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: var(--ha-font-weight-medium); font-size: var(--ha-font-size-m); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${e}</div>
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">
                            ${o?"Overrides built-in preset":"Custom preset"}
                        </div>
                    </div>
                    <ha-icon-button
                        title="Delete"
                        style="--ha-icon-button-size: 36px; --mdc-icon-size: 18px;"
                        @click=${d=>{d.stopPropagation(),this._deleteCustomPreset(e)}}>
                        <ha-icon icon="mdi:delete-outline"></ha-icon>
                    </ha-icon-button>
                    <ha-icon
                        icon="mdi:chevron-down"
                        style="flex-shrink: 0; transition: transform 0.2s; ${i?"transform: rotate(180deg);":""}">
                    </ha-icon>
                </div>

                <!-- Expanded content -->
                ${i?r`
                    <div style="padding: 12px 16px; background: var(--primary-background-color); border-top: 1px solid var(--divider-color); display: flex; flex-direction: column; gap: 10px;">
                        <!-- Rename field -->
                        <div>
                            <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); margin-bottom: 6px; color: var(--primary-text-color);">Preset name</div>
                            <ha-input
                                style="width: 100%;"
                                .value=${e}
                                placeholder="e.g. condition_red or my_preset"
                                @change=${d=>this._renameCustomPreset(e,d.target.value.trim())}>
                            </ha-input>
                            ${o?r`
                                <div style="font-size: var(--ha-font-size-s); color: var(--warning-color, orange); margin-top: 4px;">
                                    Overrides built-in preset <strong>${e}</strong>
                                </div>
                            `:""}
                        </div>
                        <!-- Shape picker card -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Shape fill</div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${a}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${d=>this._setCustomPresetColor(e,"shape",d.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Bars picker card -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Bars stroke</div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${n}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${d=>this._setCustomPresetColor(e,"bars",d.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Alert text color picker -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:format-color-text" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Label color</div>
                                    <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Main alert label (alert_text)</div>
                                </div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${l}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${d=>this._setCustomPresetTextColor(e,"alert_text",d.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Sub text color picker -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:format-letter-case" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div>
                                    <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">Sub-label color</div>
                                    <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">Secondary label (sub_text)</div>
                                </div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${h}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${d=>this._setCustomPresetTextColor(e,"sub_text",d.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                    </div>
                `:""}
            </div>
        `}_toggleCustomPresetExpanded(e){this._expandedCustomPresets={...this._expandedCustomPresets??{},[e]:!this._expandedCustomPresets?.[e]},this.requestUpdate()}_addCustomPreset(){const e=`custom_preset_${Date.now()}`;this._setConfigValue(`alert.custom_presets.${e}`,{segments:{shape:{style:{}},bars:{style:{}}}}),this._expandedCustomPresets={...this._expandedCustomPresets??{},[e]:true},this.requestUpdate()}_deleteCustomPreset(e){const t={...this.config?.alert?.custom_presets??{}};delete t[e],Object.keys(t).length===0?this._removeConfigPath("alert.custom_presets"):this._setConfigValue("alert.custom_presets",t)}_setCustomPresetColor(e,t,s){const o=t==="shape"?`alert.custom_presets.${e}.segments.shape.style.fill`:`alert.custom_presets.${e}.segments.bars.style.stroke`;s?this._setConfigValue(o,s):this._removeConfigPath(o)}_setCustomPresetTextColor(e,t,s){const o=JSON.parse(JSON.stringify(this.config??{})),i=o?.alert?.custom_presets?.[e];i&&(s?(i.text=i.text??{},i.text[t]={...i.text[t]??{},color:s}):(i.text?.[t]&&(delete i.text[t].color,Object.keys(i.text[t]).length||delete i.text[t]),i.text&&!Object.keys(i.text).length&&delete i.text),this._replaceConfig(o))}_renameCustomPreset(e,t){if(!t||t===e)return;const s=this.config?.alert?.custom_presets??{};if(t in s)return;const o=Object.fromEntries(Object.entries(s).map(([n,l])=>[n===e?t:n,l])),i=JSON.parse(JSON.stringify(this.config??{}));i.alert||(i.alert={}),i.alert.custom_presets=o,this._replaceConfig(i);const a={...this._expandedCustomPresets??{}};a[t]=a[e]??true,delete a[e],this._expandedCustomPresets=a,this.requestUpdate()}_updateRangeColor(e,t,s){const o=[...this.config?.ranges??[]],i={...o[e]};if(s)i.color={...i.color??{},[t]:s};else if(i.color){const a={...i.color};delete a[t],Object.keys(a).length===0?delete i.color:i.color=a}o[e]=i,this._setConfigValue("ranges",o)}_addPresetRange(){const e=this.config?.ranges||[];this._setConfigValue("ranges",[...e,{preset:"",above:0}])}_deletePresetRange(e){const t=(this.config?.ranges||[]).filter((s,o)=>o!==e);t.length===0?this._removeConfigPath("ranges"):this._setConfigValue("ranges",t)}_updateRangeField(e,t,s){const o=[...this.config?.ranges||[]];o[e]={...o[e],[t]:s},this._setConfigValue("ranges",o)}_updateRangeCondition(e,t,s){const o=[...this.config?.ranges||[]],{preset:i}=s;let a={preset:i};t==="above"&&(a.above=s.above??0),t==="at_least"&&(a.at_least=s.at_least??0),t==="below"&&(a.below=s.below??100),t==="at_most"&&(a.at_most=s.at_most??100),t==="between"&&(a.above=s.above??0,a.below=s.below??100),t==="equals"&&(a.equals=s.equals??""),o[e]=a,this._setConfigValue("ranges",o)}_renderEffectsTab(){return r`
            <div class="tab-content-container">
                <lcards-message type="info">
                    Effects for the whole card: animations, filters and background animations.
                    Animations for one segment are on the <strong>Segments</strong> tab.
                </lcards-message>

                <!-- Animations Section -->
                <lcards-form-section
                    header="Animations"
                    description="Trigger visual animations on user interactions or entity state changes"
                    icon="mdi:animation"
                    ?expanded=${false}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${this._effectiveAnimations}
                        .cardElement=${this._cardElement}
                        .groupTargets=${this._drawingGroups()}
                        .systemAnimationIds=${(this._cardElement?._editorSystemAnimations||[]).map(e=>e.id).filter(Boolean)}
                        @animations-changed=${e=>{const t=e.detail.value||[],s=this._cardElement?._editorSystemAnimations||[],o=new Set(s.map(a=>a.id).filter(Boolean)),i=t.map(a=>{if(!a.id||!o.has(a.id))return a;const n=s.find(d=>d.id===a.id),l={id:a.id};a.enabled===false&&(l.enabled=false),a.trigger!==(n?.trigger||"on_load")&&(l.trigger=a.trigger);const h={};for(const[d,g]of Object.entries(a.params||{}))JSON.stringify(g)!==JSON.stringify(n?.params?.[d])&&(h[d]=g);return Object.keys(h).length>0&&(l.params=h),Object.keys(l).length>1?l:null}).filter(Boolean);this._updateConfig({animations:i.length>0?i:void 0})}}>
                    </lcards-animation-editor>
                </lcards-form-section>

                <!-- Filters Section -->
                <lcards-form-section
                    header="Filters"
                    description="Apply visual filters to the entire button (CSS and SVG filter primitives)"
                    icon="mdi:auto-fix"
                    ?expanded=${false}>

                    <lcards-filter-editor
                        .hass=${this.hass}
                        .filters=${this.config.filters||[]}
                        @filters-changed=${e=>{this._updateConfig({filters:e.detail.value})}}>
                    </lcards-filter-editor>
                </lcards-form-section>

                <!-- Background Animation Section -->
                <lcards-form-section
                    header="Background Animation"
                    description="Animated canvas backgrounds (grids, hexagons, diagonals, etc.)"
                    icon="mdi:grid"
                    ?expanded=${false}>

                    <lcards-background-animation-editor
                        .hass=${this.hass}
                        .config=${this.config.background_animation??[]}
                        @effects-changed=${e=>{const t={...this.config};delete t.background_animation,this.config=t,this._updateConfig({background_animation:e.detail.value})}}>
                    </lcards-background-animation-editor>
                </lcards-form-section>

            </div>
        `}};c(T,"LCARdSButtonEditor");let A=T;customElements.get("lcards-button-editor")||customElements.define("lcards-button-editor",A);export{A as LCARdSButtonEditor};
//# sourceMappingURL=lcards-button-editor-DAtvVH7B.js.map
