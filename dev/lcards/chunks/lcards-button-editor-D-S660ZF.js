var D=Object.defineProperty;var d=(B,e)=>D(B,"name",{value:e,configurable:true});import{i as f,g as v,b as r,l as p,h as z,o as V,m as O,s as T,j as F}from"./lcards-main-DSQFKyJq.js";import{i as I}from"./keyed-DZc_0-hV.js";import{e as L,L as g,a as R}from"./LCARdSBaseEditor-UDbTcVcm.js";import"./lcards-message-BA7vm-b_.js";import"./lcards-color-picker-BSG0fLaL.js";import{e as N}from"./lcards-shape-texture-editor-DDHbRxOI.js";import{getComponentsForCard as q,getComponent as j,getComponentNames as G}from"./components-BTv0DWnZ.js";import"./lcards-yaml-editor-CUTPXSds.js";import"./lcards-form-section-vyPhKxLi.js";import"./lcards-color-section-v2-CA9ddYbZ.js";import"./lcards-multi-action-editor-J3KN6SbC.js";import"./lcards-padding-editor-Cite96sW.js";import"./lcards-border-editor-CPSgYohS.js";import"./lcards-filter-editor-BCONCSVw.js";import"./lcards-background-animation-editor-BFkG4Bpj.js";const w=class w2 extends f{static get properties(){return{value:{type:String},label:{type:String},helper:{type:String},disabled:{type:Boolean}}}constructor(){super(),this.value="left",this.label="",this.helper="",this.disabled=false}static get styles(){return v`
            :host {
                display: block;
            }

            .icon-area-picker {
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
                font-weight: bold;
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
                font-size: 11px;
                font-weight: 500;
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
                font-size: 13px;
                font-weight: 500;
            }

            .area-cell.none-option.selected::before {
                content: '';
            }

            .area-cell.disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }

            .selected-label {
                font-size: 14px;
                color: var(--primary-text-color, #212121);
                font-weight: 500;
                padding: 4px 8px;
                background: var(--secondary-background-color, #fafafa);
                border-radius: 4px;
                min-width: 120px;
                text-align: center;
            }

            .helper {
                font-size: 12px;
                color: var(--secondary-text-color, #757575);
                padding: 0 8px;
            }

            /* Corner cells - not clickable, visual only */
            .area-cell.corner {
                background: transparent;
                border: none;
                pointer-events: none;
            }
        `}_getAreaValue(e,t){return{"0,1":"top","1,0":"left","1,2":"right","2,1":"bottom"}[`${e},${t}`]||null}_getGridCoordinates(e){return{top:{row:0,col:1},left:{row:1,col:0},right:{row:1,col:2},bottom:{row:2,col:1}}[e]||null}_handleCellClick(e,t){if(this.disabled)return;const o=this._getAreaValue(e,t);o&&(this.value=o,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:o},bubbles:true,composed:true})))}_handleNoneClick(){this.disabled||(this.value="none",this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:"none"},bubbles:true,composed:true})))}_getDisplayLabel(){return{top:"Top",bottom:"Bottom",left:"Left",right:"Right",none:"None (No Divider)"}[this.value]||"Left"}render(){const e=this._getGridCoordinates(this.value);return r`
            <div class="icon-area-picker">
                ${this.label?r`<div class="label">${this.label}</div>`:""}

                <div class="grid-container">
                    <div class="icon-area-grid">
                        ${[0,1,2].map(t=>[0,1,2].map(o=>{if(this._getAreaValue(t,o),t===1&&o===1)return r`
                                    <div class="area-cell center"></div>
                                `;if(t===0&&o===0||t===0&&o===2||t===2&&o===0||t===2&&o===2)return r`
                                    <div class="area-cell corner"></div>
                                `;const i=e&&e.row===t&&e.col===o&&this.value!=="none";return r`
                                <div
                                    class="area-cell clickable ${i?"selected":""} ${this.disabled?"disabled":""}"
                                    @click=${()=>this._handleCellClick(t,o)}>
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
        `}};d(w,"LCARdSIconAreaPicker");let b=w;customElements.get("lcards-icon-area-picker")||customElements.define("lcards-icon-area-picker",b);const S=class S2 extends f{static get properties(){return{editor:{type:Object},basePath:{type:String},header:{type:String},description:{type:String},expanded:{type:Boolean},suggestedStates:{type:Array},allowCustomStates:{type:Boolean},_expandedStates:{attribute:false,state:true},_customStateInput:{type:String,state:true},_rangeOperator:{type:String,state:true},_rangeMin:{type:String,state:true},_rangeMax:{type:String,state:true},_guideExpanded:{type:Boolean,state:true}}}constructor(){super(),this.editor=null,this.basePath="",this.header="Per-state Icons",this.description="",this.expanded=false,this.suggestedStates=["default","active","inactive","unavailable","zero","non_zero"],this.allowCustomStates=true,this._expandedStates=new Set,this._customStateInput="",this._rangeOperator="above",this._rangeMin="",this._rangeMax="",this._guideExpanded=false}static get styles(){return[L,v`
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
                    font-size: 13px;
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
                    font-weight: 500;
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
                    font-size: 12px;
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
                    font-size: 14px;
                    font-weight: 500;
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
                    font-size: 13px;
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
                    font-size: 13px;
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
                        ${Object.entries(e).map(([o,i])=>this._renderIconStateItem(o,i))}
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
                <div style="font-weight: 500; margin-bottom: 8px;">No per-state icons configured</div>
                <div style="font-size: 13px;">
                    Add a suggested state or create a custom state below.<br>
                    Falls back to the top-level <code>icon</code> field when no state matches.
                </div>
            </div>
        `}_renderIconStateItem(e,t){const o=this._expandedStates.has(e);return r`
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
                            @click=${i=>this._deleteState(i,e)}>
                        </ha-icon-button>
                    </div>

                    <!-- Expand Icon -->
                    <ha-icon
                        class="expand-icon ${o?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>
                </div>

                <!-- Content (Icon Picker) -->
                ${o?r`
                    <div class="editor-item-content">
                        <ha-selector
                            .hass=${this.editor.hass}
                            .label=${this._formatStateLabel(e)+" icon"}
                            .value=${t||""}
                            .selector=${{icon:{}}}
                            @value-changed=${i=>this._handleIconChange(e,i)}>
                        </ha-selector>
                    </div>
                `:""}
            </div>
        `}_renderAddStateControls(){const e=this._getCurrentStates(),t=Object.keys(e),o=this.suggestedStates.filter(i=>!t.includes(i));return r`
            <div class="add-state-controls">
                <!-- Quick Add Buttons for Suggested States -->
                ${o.length>0?r`
                    <div class="quick-add-section">
                        <div class="field-label">Quick Add States</div>
                        <div class="quick-add-buttons">
                            ${o.map(i=>r`
                                <ha-button
                                    @click=${()=>this._addState(i)}
                                    outlined>
                                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                                    ${this._formatStateLabel(i)}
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
        `}_getCurrentStates(){const e=this.editor._getConfigValue(this.basePath);return typeof e=="string"&&e?{default:e}:typeof e=="object"&&e!==null?e:{}}_toggleState(e){this._expandedStates.has(e)?this._expandedStates.delete(e):this._expandedStates.add(e),this.requestUpdate()}_handleIconChange(e,t){const o=this._getCurrentStates();o[e]=t.detail.value,this.editor._setConfigValue(this.basePath,o),p.debug("[IconSection] Icon changed",{state:e,value:t.detail.value})}_handleCustomStateInput(e){this._customStateInput=e.detail.value??""}_handleCustomStateKeydown(e){e.key==="Enter"&&(e.preventDefault(),this._addCustomState())}_addCustomState(){const e=(this._customStateInput||"").trim().toLowerCase();if(!e){this._showError("Please enter a state name");return}if(!/^[a-z0-9_-]+$/.test(e)){this._showError("State name must be alphanumeric with optional underscores/hyphens");return}if(this._hasState(e)){this._showError(`State "${e}" already exists`);return}this._addState(e),this._customStateInput="",p.debug("[IconSection] Added custom state",{state:e})}_handleRangeOperatorChange(e){this._rangeOperator=e.detail.value}_handleRangeMinChange(e){const t=e.detail?.value;this._rangeMin=t!=null?String(t):""}_handleRangeMaxChange(e){const t=e.detail?.value;this._rangeMax=t!=null?String(t):""}_isBetweenOperator(){return this._rangeOperator==="between"||this._rangeOperator==="between_exclusive"}_isValidRangeForm(){const e=parseFloat(this._rangeMin);if(isNaN(e))return false;if(this._isBetweenOperator()){const t=parseFloat(this._rangeMax);if(isNaN(t)||e>=t)return false}return true}_buildRangeKey(){return this._isBetweenOperator()?`${this._rangeOperator}:${this._rangeMin}:${this._rangeMax}`:`${this._rangeOperator}:${this._rangeMin}`}_addRangeCondition(){if(!this._isValidRangeForm())return;const e=this._buildRangeKey();if(this._hasState(e)){this._showError(`Range condition "${e}" already exists`);return}this._addState(e),this._rangeMin="",this._rangeMax="",p.debug("[IconSection] Added range condition",{key:e})}_addState(e){const t=this._getCurrentStates();if(t[e]!==void 0){p.debug("[IconSection] State already exists:",e);return}const o={...t,[e]:""};this.editor._setConfigValue(this.basePath,o),this._expandedStates.add(e),this.requestUpdate(),p.debug("[IconSection] Added state",{state:e})}async _deleteState(e,t){if(e.stopPropagation(),!await this._showConfirmDialog("Delete State",`Delete "${t}" icon state?`))return;const i=this._getCurrentStates();delete i[t],this.editor._setConfigValue(this.basePath,i),this._expandedStates.delete(t),this.requestUpdate(),p.debug("[IconSection] Deleted state",{state:t})}_formatStateLabel(e){if(e.startsWith("above:"))return`Above ${e.slice(6)}`;if(e.startsWith("at_least:"))return`At Least ${e.slice(9)}`;if(e.startsWith("below:"))return`Below ${e.slice(6)}`;if(e.startsWith("at_most:"))return`At Most ${e.slice(8)}`;const t=e.match(/^between_exclusive:(-?[\d.]+):(-?[\d.]+)$/);if(t)return`Between ${t[1]}–${t[2]} (exclusive)`;const o=e.match(/^between:(-?[\d.]+):(-?[\d.]+)$/);return o?`Between ${o[1]}–${o[2]}`:e.split(/[-_]/).map(i=>i.charAt(0).toUpperCase()+i.slice(1)).join(" ")}_hasState(e){return this._getCurrentStates()[e]!==void 0}async _showError(e){await this._showDialog("Error",e,"error"),p.warn("[IconSection] Error",{message:e})}async _showDialog(e,t,o="info"){return new Promise(i=>{const a=document.createElement("ha-dialog");a.headerTitle=e,a.open=true;const s=document.createElement("div");s.textContent=t,s.style.whiteSpace="pre-line",s.style.padding="16px",a.appendChild(s);const n=document.createElement("ha-button");n.textContent="OK",n.autofocus=true,n.addEventListener("click",()=>{a.open=false,i(void 0)}),a.appendChild(z({primary:[n]})),V(a,()=>a.remove()),O(a,this)})}async _showConfirmDialog(e,t){return new Promise(o=>{const i=document.createElement("ha-dialog");i.headerTitle=e,i.open=true;const a=document.createElement("div");a.textContent=t,a.style.whiteSpace="pre-line",a.style.padding="16px",a.style.lineHeight="1.5",i.appendChild(a);const s=document.createElement("ha-button");s.textContent="Cancel",s.setAttribute("appearance","plain"),s.autofocus=true,s.addEventListener("click",()=>{i.open=false,o(false)});const n=document.createElement("ha-button");n.textContent="Delete",n.setAttribute("variant","danger"),n.addEventListener("click",()=>{i.open=false,o(true)}),i.appendChild(z({secondary:[s],primary:[n]})),V(i,()=>i.remove()),O(i,this)})}};d(S,"LCARdSIconSection");let x=S;customElements.get("lcards-icon-section")||customElements.define("lcards-icon-section",x);const C=class C2 extends f{static get properties(){return{editor:{type:Object},hass:{type:Object},config:{type:Object}}}constructor(){super(),this.editor=null,this.hass=null,this.config=null}static get styles(){return v`
            :host {
                display: block;
            }
        `}render(){if(!this.editor)return r`<div>Icon editor requires 'editor' property</div>`;const e=this.config?.show_icon;return r`
            <!-- Basic Icon Settings -->
            <lcards-form-section
                header="Icon Configuration"
                description="Enable and select icon"
                icon="mdi:shape"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                ${g.renderField(this.editor,"show_icon",{label:"Show Icon"})}

                ${e?r`
                    ${g.renderField(this.editor,"icon",{label:"Icon"})}
                `:""}
            </lcards-form-section>

            ${e?r`
                <!-- Icon Area Section -->
                <lcards-form-section
                    header="Icon Area"
                    description="Reserved space for icon on button"
                    icon="mdi:page-layout-sidebar-left"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="4">

                    <lcards-icon-area-picker
                        .value=${this.config?.icon_area||"left"}
                        label="Icon Area"
                        helper="Where icon's reserved space is ('none' = no divider, absolute positioning)"
                        @value-changed=${t=>this.editor._setConfigValue("icon_area",t.detail.value)}>
                    </lcards-icon-area-picker>

                    ${g.renderField(this.editor,"icon_area_size",{label:"Area Size",helper:"Override calculated area size (width for left/right, height for top/bottom)"})}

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

                        ${g.renderField(this.editor,"divider.width",{label:"Width",helper:"Divider line width (default: 6)"})}

                        <lcards-color-picker
                            .hass=${this.hass}
                            .value=${this.editor._getConfigValue("divider.color")||""}
                            @value-changed=${t=>this.editor._setConfigValue("divider.color",t.detail.value)}>
                        </lcards-color-picker>
                    </lcards-form-section>
                </lcards-form-section>

                <!-- Icon Style Section -->
                <lcards-form-section
                    header="Icon Style"
                    description="Icon appearance and positioning"
                    icon="mdi:format-size"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="4">

                    ${g.renderField(this.editor,"icon_style.position",{label:"Position",helper:"Where to display the icon within its area"})}

                    ${g.renderField(this.editor,"icon_style.size",{label:"Size"})}

                    ${g.renderField(this.editor,"icon_style.rotation",{label:"Rotation (degrees)"})}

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
        `}};d(C,"LCARdSIconEditor");let y=C;customElements.get("lcards-icon-editor")||customElements.define("lcards-icon-editor",y);const k=class k2 extends f{static get properties(){return{editor:{type:Object},mode:{type:String},componentType:{type:String},segments:{type:Object},predefinedSegmentIds:{type:Array},discoveredSegmentIds:{type:Array},showDefaults:{type:Boolean},hass:{type:Object},_expandedSegments:{type:Set,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this.mode="custom",this.componentType=null,this.segments={},this.predefinedSegmentIds=[],this.discoveredSegmentIds=[],this.showDefaults=false,this._expandedSegments=new Set}_getBasePrefix(){return this.componentType?this.componentType:this.mode==="dpad"?"dpad":"svg"}static get styles(){return v`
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
                font-weight: 500;
                color: var(--primary-text-color, #212121);
                font-size: 14px;
                margin-bottom: 8px;
            }

            .section-description {
                font-size: 12px;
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
                font-weight: 500;
                color: var(--primary-text-color, #212121);
                font-size: 14px;
            }

            .helper-text {
                font-size: 12px;
                color: var(--secondary-text-color, #727272);
                margin-top: 4px;
            }

            .delete-button {
                margin-top: 16px;
            }
        `}_getSegmentIdList(){if(this.mode==="dpad")return this.predefinedSegmentIds;{const e=Object.keys(this.segments||{}).filter(o=>o!=="default"),t=new Set([...this.discoveredSegmentIds,...e]);return Array.from(t)}}_getSegmentIcon(e){return this.mode==="dpad"?{center:"mdi:gamepad-round",up:"mdi:gamepad-up",down:"mdi:gamepad-down",left:"mdi:gamepad-left",right:"mdi:gamepad-right","up-left":"mdi:numeric-1-circle","up-right":"mdi:numeric-2-circle","down-left":"mdi:numeric-3-circle","down-right":"mdi:numeric-4-circle"}[e]||"mdi:gamepad":"mdi:vector-square"}_formatSegmentLabel(e){return e?e.split("-").map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" "):"Segment"}_getBasePath(e){return`${this._getBasePrefix()}.segments.${e}`}_deleteSegment(e){const t={...this.segments};delete t[e],this.editor._setConfigValue(`${this._getBasePrefix()}.segments`,t)}async _handleAddSegment(){const e=await T({title:"Add segment",message:"The segment ID must match an element id in your SVG.",label:"Segment ID",confirmText:"Add"});if(e){const t=`svg.segments.${e.trim()}`;this.editor._setConfigValue(`${t}.tap_action`,{action:"none"})}}render(){const e=this._getSegmentIdList();return r`
            ${this.showDefaults?this._renderDefaultSection():""}

            <div class="segments-list">
                ${e.map(t=>this._renderSegment(t))}
            </div>

            ${this.mode==="custom"?r`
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
                        @value-changed=${o=>this.editor._setConfigValue(`${e}.style.stroke-width`,o.detail.value)}>
                    </ha-selector>
                </lcards-form-section>

                <!-- Default Animations -->
                <lcards-form-section
                    header="Default Segment Animations"
                    description="Default animations for all segments"
                    icon="mdi:animation"
                    ?expanded=${false}>

                    <lcards-message type="info">
                        <p style="margin: 0; font-size: 13px; line-height: 1.4;">
                            These animations apply to <strong>all segments</strong> unless overridden. For card-wide animations, use the Effects tab.
                        </p>
                    </lcards-message>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${t.animations||[]}
                        .cardElement=${this.editor._cardElement}
                        @animations-changed=${o=>{this.editor._setConfigValue(`${e}.animations`,o.detail.value)}}>
                    </lcards-animation-editor>
                </lcards-form-section>
            </lcards-form-section>
        `}_getDefaultActions(){const e=this.segments?.default||{};return{tap_action:e.tap_action||{action:"none"},hold_action:e.hold_action||{action:"none"},double_tap_action:e.double_tap_action||{action:"none"}}}_handleDefaultActionsChange(e){const t=e.detail.value,o=`${this._getBasePrefix()}.segments.default`;["tap_action","hold_action","double_tap_action"].forEach(i=>{if(t[i]?.action!=="none")this.editor._setConfigValue(`${o}.${i}`,t[i]);else{const s={...this.editor._getConfigValue(o)||{}};delete s[i],this.editor._setConfigValue(o,s)}})}_renderSegment(e){this.segments?.[e];const t=this._getSegmentIcon(e),o=this._formatSegmentLabel(e),i=this._expandedSegments.has(e),a=this.mode==="dpad"||!!this.componentType,s=this.discoveredSegmentIds.includes(e);return r`
            <lcards-form-section
                header="${o}"
                secondary="${e}"
                icon="${t}"
                ?expanded=${i}
                ?outlined=${true}
                headerLevel="4"
                @expanded-changed=${n=>this._handleSegmentToggle(e,n)}>

                ${i?r`
                    <!-- Show manual selector field for custom mode if not auto-discovered -->
                    ${!a&&!s?r`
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
                    ${a?"":r`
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
        `}_handleSegmentToggle(e,t){t.detail.expanded?this._expandedSegments.add(e):this._expandedSegments.delete(e),this.requestUpdate()}_getSegmentActions(e){const t=this.segments?.[e]||{};return{tap_action:t.tap_action||{action:"none"},hold_action:t.hold_action||{action:"none"},double_tap_action:t.double_tap_action||{action:"none"}}}_handleSegmentActionsChange(e,t){const o=t.detail.value,i=this._getBasePath(e);["tap_action","hold_action","double_tap_action"].forEach(a=>{if(o[a]?.action!=="none")this.editor._setConfigValue(`${i}.${a}`,o[a]);else{const n={...this.editor._getConfigValue(i)||{}};delete n[a],this.editor._setConfigValue(i,n)}})}_renderSegmentAnimations(e){const t=this._getBasePath(e),i=(this.segments?.[e]||{}).animations||[],a=(this.editor._cardElement?._componentAnimations?.length??0)>0;return r`
            <lcards-form-section
                header="Segment Animations"
                description="Animations triggered only when this specific segment is interacted with"
                icon="mdi:animation"
                ?expanded=${false}>

                ${a?r`
                    <lcards-message type="warning">
                        This component has card-level animations (Effects tab). Segment animations run alongside them,
                        so don't repeat a preset here.
                    </lcards-message>
                `:r`
                    <lcards-message type="info">
                        <p style="margin: 0; font-size: 13px; line-height: 1.4;">
                            These animations trigger <strong>only for this segment</strong>. For card-wide animations, use the Effects tab.
                        </p>
                    </lcards-message>
                `}

                <lcards-animation-editor
                    .hass=${this.hass}
                    .animations=${i}
                    .cardElement=${this.editor._cardElement}
                    @animations-changed=${s=>{this.editor._setConfigValue(`${t}.animations`,s.detail.value)}}>
                </lcards-animation-editor>
            </lcards-form-section>
        `}_renderSegmentStyle(e){const t=this._getBasePath(e);return r`
            <lcards-form-section
                header="SVG Style Override"
                description="Override default SVG styling"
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
        `}};d(k,"LCARdSUnifiedSegmentEditor");let _=k;customElements.get("lcards-unified-segment-editor")||customElements.define("lcards-unified-segment-editor",_);const P=class P2 extends R{constructor(){super(),this.editor=void 0,this.cardType="button",this._cardElement=null}_getButtonPresetOptions(){const e=window.lcards?.core?.stylePresetManager;return e?e.getAvailablePresets("button").map(t=>({value:t,label:t.replace(/-/g," ").replace(/\b\w/g,o=>o.toUpperCase())})):[]}static get styles(){return[super.styles,N]}firstUpdated(){super.firstUpdated?.({}),this._tryFindCardElement()}_tryFindCardElement(){let e=0;const t=10,o=d(()=>{e++,this._findCardElement(),!this._cardElement&&e<t&&requestAnimationFrame(o)},"tryFind");requestAnimationFrame(o)}_findCardElement(){const e=`lcards-${this.cardType}`;if(this._cardElement?.isConnected)return;let t=null;const o=this.closest(".wrapper");if(o){const i=o.getRootNode();if(i instanceof ShadowRoot){const a=i.host;if(a){const s=a.parentElement;if(s){const n=s.parentElement;if(n){const c=n.querySelector(".element-preview");if(c){const u=d((l,h=0)=>{if(h>5)return null;const m=l.querySelector(e);if(m)return m;const M=l.querySelectorAll("*");for(const E of M)if(E.shadowRoot){const A=u(E.shadowRoot,h+1);if(A)return A}return null},"searchInShadows");t=c.querySelector(e),t||(t=u(c)),t||p.warn("[ButtonEditor] Card preview not found in .element-preview")}else s.classList?.contains("element-editor")?p.warn("[ButtonEditor] .element-preview not found in editor dialog"):p.debug("[ButtonEditor] Embedded editor without a preview pane; using the global search")}}}}}if(!t&&(t=document.querySelector(e),!t)){const i=document.querySelectorAll("*");for(const a of i)if(a.shadowRoot&&(t=a.shadowRoot.querySelector(e),t))break}t&&t!==this._cardElement&&(this._cardElement=t,this.requestUpdate())}get _effectiveAnimations(){const e=this._cardElement?._componentAnimations||[],t=this.config.animations||[],o=new Set(e.map(a=>a.id).filter(Boolean)),i=e.map(a=>{const s=t.find(c=>c.id===a.id);if(!s)return{...a};const n={...a};return s.enabled===false?n.enabled=false:delete n.enabled,s.trigger!==void 0&&(n.trigger=s.trigger),s.params&&(n.params={...a.params,...s.params}),n});for(const a of t)(!a.id||!o.has(a.id))&&i.push({...a});return i}_getAttributeOptions(){const e=this.config?.entity;if(!e||!this.hass?.states?.[e])return[];const t=this.hass.states[e];return Object.keys(t.attributes||{}).sort()}_renderComponentPresetSelector(){const e=this.config?.component;if(!e)return r``;const o=window.lcards?.core?.getComponentManager?.()?.getComponent?.(e)?.getPresetNames?.()||[],i=Object.keys(this.config?.[e]?.custom_presets||{}),a=[...o];for(const c of i)a.includes(c)||a.push(c);if(a.length<=1&&!this.config?.preset)return r``;const s=a.map(c=>({value:c,label:c.replace(/_/g," ").replace(/\b\w/g,u=>u.toUpperCase())})),n=this.config?.preset||"default";return r`
            <ha-selector
                .hass=${this.hass}
                .label=${"Component Preset"}
                .helper=${`Choose the condition/state preset for this ${e} component`}
                .selector=${{select:{mode:"dropdown",options:s}}}
                .value=${n}
                @value-changed=${c=>this._setConfigValue("preset",c.detail.value)}>
            </ha-selector>
        `}_getMode(){return this.config.component?"component":this.config.svg!==void 0?"svg":"preset"}_getTabDefinitions(){const e=this._getMode(),t=[{label:"Config",content:d(()=>this._renderFromConfig(this._getConfigTabConfig()),"content")}];return e==="preset"&&t.push({label:"Card & Border",content:d(()=>this._renderFromConfig(this._getCardBorderTabConfig()),"content")},{label:"Zones",content:d(()=>this._renderZonesTab(),"content")},{label:"Text",content:d(()=>this._renderTextTab(),"content")},{label:"Icon",content:d(()=>this._renderIconTab(),"content")}),(e==="component"||e==="svg")&&t.push({label:"Segments",content:d(()=>this._renderSegmentsTab(),"content")}),e==="component"&&t.push({label:"Zones",content:d(()=>this._renderZonesTab(),"content")},{label:"Text",content:d(()=>this._renderTextTab(),"content")}),e==="preset"&&t.push({label:"Actions",content:d(()=>this._renderActionsTab(),"content")}),t.push({label:"Effects",content:d(()=>this._renderEffectsTab(),"content")}),t.push({label:"Sound",content:d(()=>this._renderSoundTab(["card_tap","card_hold","card_double_tap","card_hover","toggle_on","toggle_off"]),"content")}),[...t,...this._getUtilityTabs()]}_getConfigTabConfig(){const e=this._getMode(),t=this._buildConfigTab({infoMessage:"Configure the basic settings for your LCARdS button card. Select an entity to control or leave blank for a static button.",showBasicSection:false,modeSections:[{type:"section",header:"Button Configuration",description:"Choose between preset buttons, custom SVG, or interactive components",icon:"mdi:cog",expanded:true,outlined:true,children:[{type:"custom",render:d(()=>r`
                                <ha-selector
                                    .hass=${this.hass}
                                    .label=${"Mode"}
                                    .helper=${e==="preset"?"Preset mode: Use shape presets with text, icons, and styling":e==="svg"?"Custom SVG mode: Use your own SVG with interactive segments":"Component mode: Use complex interactive components like dpads"}
                                    .selector=${{select:{mode:"dropdown",options:[{value:"preset",label:"Buttons (preset: lozenge, bullet, etc.)"},{value:"component",label:"SVG Components (component: dpad, etc.)"},{value:"svg",label:"Custom SVG with Segments (svg: )"}]}}}
                                    .value=${e}
                                    @value-changed=${this._handleModeChange}>
                                </ha-selector>
                            `,"render")},...e==="preset"?[{type:"custom",render:d(()=>I(e,r`
                                    <ha-selector
                                        .hass=${this.hass}
                                        .selector=${{select:{mode:"dropdown",options:this._getButtonPresetOptions()}}}
                                        .value=${this.config.preset||"lozenge"}
                                        .label=${"Preset Style"}
                                        @value-changed=${o=>this._setConfigValue("preset",o.detail.value)}>
                                    </ha-selector>
                                `),"render")}]:[],...e==="component"?[{type:"custom",render:d(()=>I(e,r`
                                    <ha-selector
                                        .hass=${this.hass}
                                        .selector=${{select:{mode:"dropdown",options:q("button").map(o=>({value:o,label:j(o)?.metadata?.name||o}))}}}
                                        .value=${this.config.component||"dpad"}
                                        .label=${"Component Type"}
                                        @value-changed=${o=>this._handleComponentTypeChange(o.detail.value)}>
                                    </ha-selector>
                                `),"render")},{type:"custom",render:d(()=>this._renderComponentPresetSelector(),"render")},{type:"custom",render:d(()=>r`
                                    <lcards-message
                                        type="info"
                                        message="Use the Segments tab to colour the component segments. Use the Text tab to override label content.">
                                    </lcards-message>
                                `,"render")}]:[],...e==="svg"?[{type:"custom",render:d(()=>r`
                                    <lcards-message
                                        type="info"
                                        message="Use the Segments tab to configure your custom SVG content and segment interactions.">
                                    </lcards-message>
                                `,"render")}]:[]]}]});return t.splice(2,0,{type:"section",header:"Entity Configuration",description:"Entity and the attributes that drive colours and ranges",icon:"mdi:home-automation",expanded:false,outlined:true,children:[{type:"custom",render:d(()=>r`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Entity"}
                            .value=${this.config?.entity||""}
                            .selector=${{entity:{}}}
                            @value-changed=${o=>{const i=o.detail.value;i?this._setConfigValue("entity",i):this._removeConfigPath("entity")}}>
                        </ha-selector>
                    `,"render")},{type:"custom",render:d(()=>this._renderRangesAttributeSelector(),"render")},{type:"custom",render:d(()=>this._renderStateAttributeSelector(),"render")},{type:"custom",render:d(()=>this._renderStateClassificationElseSelector(),"render")}]}),t.push({type:"section",header:"Card Identification",description:"Identification for rules engine targeting",icon:"mdi:tag",expanded:false,outlined:true,children:[{type:"field",path:"id",label:"Card ID",helper:"[Optional] Custom ID for targeting with rules and animations"},{type:"field",path:"tags",label:"Tags",helper:"Select existing tags or type new ones for rule targeting"}]}),t.push({type:"section",header:"Sizing",description:"Override card dimensions: useful in stacks, overlays, or any auto-height container",icon:"mdi:resize",expanded:false,outlined:true,children:[{type:"grid",columns:2,children:[{type:"field",path:"height",label:"Height",helper:"Fixed height (e.g. 56px). Overrides grid row height."},{type:"field",path:"width",label:"Width",helper:"Fixed width (e.g. 200px). Overrides grid column width."},{type:"field",path:"min_height",label:"Min Height",helper:"Floor height. Bare integer = px, or CSS units (e.g. 40px, 10vh)."},{type:"field",path:"min_width",label:"Min Width",helper:"Floor width. Bare integer = px, or CSS units (e.g. 80px, 10vw)."},{type:"field",path:"max_height",label:"Max Height",helper:"Ceiling height. Bare integer = px, or CSS units (e.g. 400px, 80vh)."},{type:"field",path:"max_width",label:"Max Width",helper:"Ceiling width. Bare integer = px, or CSS units (e.g. 600px, 80vw)."},{type:"field",path:"overflow",label:"Overflow",helper:"Sets both axes. Use overflow_x / overflow_y to override per axis."},{type:"field",path:"z_index",label:"Z-Index",helper:"Stacking order. Higher = in front within the same stacking context."},{type:"field",path:"overflow_x",label:"Overflow X",helper:"Horizontal axis: overrides the Overflow setting."},{type:"field",path:"overflow_y",label:"Overflow Y",helper:"Vertical axis: overrides the Overflow setting."}]},{type:"custom",render:d(()=>this._renderLayoutCardHint(),"render")}]}),t}_getCardBorderTabConfig(){return[{type:"section",header:"Card Background",description:"Background colours by state",icon:"mdi:format-color-fill",expanded:false,outlined:true,children:[{type:"custom",render:d(()=>r`
                            <lcards-color-section-v2
                                .editor=${this}
                                basePath="style.card.color.background"
                                header="Background Colours"
                                description="Card background colour for each state - supports custom states like 'idle', 'buffering', etc."
                                .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                                ?allowCustomStates=${true}
                                ?expanded=${false}>
                            </lcards-color-section-v2>
                        `,"render")}]},{type:"custom",render:d(()=>this._renderShapeTextureSection(),"render")},{type:"custom",render:d(()=>r`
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
        `}_renderTextTab(){const e=this.config?.text||{};let t={},o=[];if(this.config?.component){const i=window.lcards?.core?.getComponentManager?.()?.getComponent?.(this.config.component);t={...i?.zones||{}},Object.keys(t).length&&!t.full&&(t.full="Full (the whole symbol)");const a=Object.keys(i?.text||{}).filter(s=>s!=="default");o=a.length>0?a:[]}else t={body:"Body",full:"Full",...(this.config?.show_icon||this.config?.icon_only)&&(this.config?.icon_area||"left")!=="none"?{icon:"Icon"}:{}};for(const i of Object.keys(this.config?.zones||{}))t[i]||(t[i]=i.replace(/_/g," ").replace(/\b\w/g,a=>a.toUpperCase()));return r`
            <lcards-multi-text-editor-v2
                .editor=${this}
                .text=${e}
                .hass=${this.hass}
                .availableZones=${t}
                .componentTextFields=${o}
                @text-changed=${i=>{this.config={...this.config,text:i.detail.value},this._updateConfig(this.config,"visual")}}>
            </lcards-multi-text-editor-v2>
        `}_renderIconTab(){return r`
            <lcards-icon-editor
                .editor=${this}
                .hass=${this.hass}
                .config=${this.config}>
            </lcards-icon-editor>
        `}_renderActionsTab(){const e=F(this.config),t=[{value:"pointer",label:"Pointer (hand), default"},{value:"default",label:"Default (arrow)"},{value:"none",label:"None (hidden)"},{value:"not-allowed",label:"Not allowed"},{value:"crosshair",label:"Crosshair"},{value:"grab",label:"Grab"},{value:"zoom-in",label:"Zoom in"},{value:"help",label:"Help"},{value:"wait",label:"Wait"},{value:"progress",label:"Progress"},{value:"move",label:"Move"},{value:"copy",label:"Copy"},{value:"text",label:"Text"}];return r`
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
                    @value-changed=${o=>{this._updateConfig({interactive:o.detail.value!==false})}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Cursor style"}
                    .helper=${"CSS cursor shown when hovering over the button. Leave blank to use the default (pointer when interactive, arrow when hover effects are off)."}
                    .selector=${{select:{mode:"dropdown",custom_value:true,options:t}}}
                    .value=${this.config.style?.cursor??""}
                    @value-changed=${o=>{const i=o.detail.value;if(i)this._updateConfig({style:{cursor:i}});else{const a={...this.config.style||{}};delete a.cursor,this._updateConfig({style:a})}}}>
                </ha-selector>
            </lcards-form-section>
            <lcards-multi-action-editor
                .hass=${this.hass}
                .actions=${{tap_action:this.config.tap_action,hold_action:this.config.hold_action,double_tap_action:this.config.double_tap_action}}
                .defaults=${{tap_action:{action:"toggle"}}}
                @value-changed=${this._handleActionsChange}>
            </lcards-multi-action-editor>
        `}_renderSegmentsTab(){const e=this._getMode();if(e==="component"){const t=this.config.component||"dpad";if(t==="dpad"){const a=["center","up","down","left","right","up-left","up-right","down-left","down-right"];return r`
                    <lcards-message
                        type="info"
                        message="Configure your D-pad remote control. Use 'Default' to set common properties for all segments, then override per-segment as needed.">
                    </lcards-message>
                    <lcards-unified-segment-editor
                        .editor=${this}
                        mode="dpad"
                        .segments=${this.config.dpad?.segments||{}}
                        .predefinedSegmentIds=${a}
                        ?showDefaults=${true}
                        .hass=${this.hass}>
                    </lcards-unified-segment-editor>
                    ${this._renderRangesConfig()}
                `}if(t==="alert")return r`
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
                `;const o=window.lcards?.core?.getComponentManager?.()?.getComponent?.(t),i=o?Object.keys(o.segments||{}):[];return i.length>0?r`
                    <lcards-unified-segment-editor
                        .editor=${this}
                        mode="dpad"
                        componentType=${t}
                        .segments=${this.config[t]?.segments||{}}
                        .predefinedSegmentIds=${i}
                        ?showDefaults=${false}
                        .hass=${this.hass}>
                    </lcards-unified-segment-editor>
                    ${this._renderRangesConfig()}
                `:r`
                <lcards-message
                    type="info"
                    message="Segment editor for '${t}' is not yet available.">
                </lcards-message>
                ${this._renderRangesConfig()}
            `}else if(e==="svg"){const t=this._getDiscoveredSegmentIds(),o=this._getSvgParseError();return r`
                <lcards-message
                    type="info"
                    message="Paste your SVG markup below. Elements with 'id' attributes become interactive segments.">
                </lcards-message>

                <!-- SVG Content Field -->
                <lcards-form-section
                    header="SVG Content"
                    description="Paste or edit your SVG markup here"
                    icon="mdi:xml"
                    ?expanded=${true}
                    ?outlined=${true}>
                    <div class="form-row">
                        <ha-code-editor
                            mode="yaml"
                            linewrap
                            .value=${this.config.svg?.content||""}
                            placeholder="<svg viewBox='0 0 100 100'>...</svg>"
                            @value-changed=${i=>{i.stopPropagation(),this.editor._setConfigValue("svg.content",i.detail.value)}}>
                        </ha-code-editor>
                        <div class="helper-text">
                            ${t.length>0?`Found ${t.length} segment(s): ${t.join(", ")}`:"No segments found. Add id attributes to your SVG elements."}
                        </div>
                    </div>
                </lcards-form-section>

                ${o?r`
                    <lcards-message
                        type="error"
                        message="SVG Parse Error: ${o}">
                    </lcards-message>
                `:""}

                <!-- Segment Configuration -->
                <lcards-message
                    type="info"
                    message="Configure segment interactions below. Use 'Default' to set common properties for all segments.">
                </lcards-message>

                <lcards-unified-segment-editor
                    .editor=${this}
                    mode="custom"
                    .segments=${this.config.svg?.segments||{}}
                    .discoveredSegmentIds=${t}
                    ?showDefaults=${true}
                    .hass=${this.hass}>
                </lcards-unified-segment-editor>
            `}return r`
            <lcards-message
                type="warning"
                message="Segments tab is only available in SVG or Component mode.">
            </lcards-message>
        `}_getDiscoveredSegmentIds(){const e=this.config.svg?.content;if(!e)return this._svgParseError=null,[];try{const o=new DOMParser().parseFromString(e,"image/svg+xml"),i=o.querySelector("parsererror");if(i)return this._svgParseError=i.textContent||"Invalid SVG markup",p.error("❌ [LCARdS Button Editor] SVG parse error:",this._svgParseError),[];this._svgParseError=null;const a=o.querySelectorAll("[id]"),s=Array.from(a).map(n=>n.id);return this._svgParseError=null,s}catch(t){return this._svgParseError=t.message||"Failed to parse SVG",p.error("❌ [LCARdS Button Editor] SVG parse exception:",t),[]}}_getSvgParseError(){return this._svgParseError||null}_handleComponentTypeChange(e){if(!e||e===this.config.component)return;const t=this.config.component,o={...this.config};t&&delete o[t];for(const i of G())i!==e&&delete o[i];delete o.text,delete o.preset,delete o.animations,o.component=e,o[e]={segments:{}},this._replaceConfig(o),p.debug(`[LCARdSButtonEditor] Component type changed: ${t} → ${e}`)}_handleModeChange(e){const t=e.detail.value,o=this._getMode();if(t===o)return;let i=[],a={};if(t==="preset")i=["preset","text","icon","show_icon","icon_area","icon_style","icon_area_background"],a.preset="lozenge";else if(t==="component")i=["component","dpad","alert","preset","text","entity"],a.component="dpad",a.dpad={segments:{}};else if(t==="svg"){i=["svg"];const n=`<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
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
</svg>`;a.svg={content:this.config.svg?.content||n,segments:{}}}const s=this._cleanConfigForMode(this.config,t,i);Object.assign(s,a),this._replaceConfig(s)}_handleActionsChange(e){const t=e.detail.value,o={};t.tap_action&&(o.tap_action=t.tap_action),t.hold_action&&(o.hold_action=t.hold_action),t.double_tap_action&&(o.double_tap_action=t.double_tap_action);const i={...this.config,...o};!t.tap_action&&this.config.tap_action&&delete i.tap_action,!t.hold_action&&this.config.hold_action&&delete i.hold_action,!t.double_tap_action&&this.config.double_tap_action&&delete i.double_tap_action,this._replaceConfig(i)}_renderRangesConfig(){const e=this.config?.component,t=!!this.config?.entity,i=window.lcards?.core?.getComponentManager?.()?.getComponent?.(e)?.getPresetNames?.()||[],a=Object.keys(this.config?.[e]?.custom_presets||{}),s=[...i];for(const h of a)s.includes(h)||s.push(h);const n=s.map(h=>({value:h,label:h.replace(/_/g," ").replace(/\b\w/g,m=>m.toUpperCase())})),c=this.config?.ranges||[];return s.length<=1&&c.length===0?r``:r`
            <lcards-form-section
                header="State-Driven Presets (Ranges)"
                description="Auto-switch the component preset based on entity state value"
                icon="mdi:tune-variant"
                ?expanded=${c.length>0}
                ?outlined=${true}>

                ${t?r`
                    <lcards-message type="info">
                        Ranges run top to bottom; the first match sets the preset. The value compared is the
                        <strong>Range Attribute</strong> above.
                    </lcards-message>

                    <div style="${"display: flex; flex-direction: column; gap: 8px; margin: 12px 0 4px;"}">
                        ${c.length===0?r`
                            <div style="${"text-align: center; padding: 24px 16px; color: var(--secondary-text-color);"}">
                                <div style="font-weight: 600; margin-bottom: 4px;">No ranges defined</div>
                                <div style="font-size: 12px;">Add a range to switch presets based on entity state</div>
                            </div>
                        `:c.map((h,m)=>this._renderRangeRow(h,m,n))}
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
        `}_renderRangeRow(e,t,o){const i=e.equals!==void 0?"equals":e.above!==void 0&&e.below!==void 0?"between":e.above!==void 0?"above":e.at_least!==void 0?"at_least":e.below!==void 0?"below":e.at_most!==void 0?"at_most":"above",a=[{value:"above",label:"> Above"},{value:"at_least",label:"≥ At Least"},{value:"below",label:"< Below"},{value:"at_most",label:"≤ At Most"},{value:"between",label:"↔ Between"},{value:"equals",label:"= Equals (string)"}],s=["display: flex; flex-direction: column; gap: 10px;","padding: 12px;","background: var(--secondary-background-color);","border-radius: 8px;","border: 1px solid var(--divider-color);"].join(" ");return r`
            <div style="${s}">

                <!-- Row 1: Preset + Delete -->
                <div style="${"display: flex; align-items: flex-end; gap: 8px;"}">
                    <div style="flex: 1;">
                        ${o.length>0?r`
                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Preset"}
                                .selector=${{select:{mode:"dropdown",options:o}}}
                                .value=${e.preset||""}
                                @value-changed=${l=>this._updateRangeField(t,"preset",l.detail.value)}>
                            </ha-selector>
                        `:r`
                            <ha-input
                                style="width: 100%;"
                                .label=${"Preset name"}
                                .value=${e.preset||""}
                                @change=${l=>this._updateRangeField(t,"preset",l.target.value)}>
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
                <div style="${i==="between"?"display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; align-items: end;":"display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;"}">

                    <ha-selector
                        .hass=${this.hass}
                        .label=${"When"}
                        .selector=${{select:{mode:"dropdown",options:a}}}
                        .value=${i}
                        @value-changed=${l=>this._updateRangeCondition(t,l.detail.value,e)}>
                    </ha-selector>

                    ${i==="between"?r`
                        <ha-input
                            .label=${"From (>)"}
                            type="number"
                            .value=${String(e.above??"")}
                            @change=${l=>this._updateRangeField(t,"above",parseFloat(l.target.value))}>
                        </ha-input>
                        <ha-input
                            .label=${"To (<)"}
                            type="number"
                            .value=${String(e.below??"")}
                            @change=${l=>this._updateRangeField(t,"below",parseFloat(l.target.value))}>
                        </ha-input>
                    `:i==="equals"?r`
                        <ha-input
                            .label=${"Value"}
                            .value=${String(e.equals??"")}
                            @change=${l=>this._updateRangeField(t,"equals",l.target.value)}>
                        </ha-input>
                    `:r`
                        <ha-input
                            .label=${i==="above"?"Min (>)":i==="at_least"?"Min (≥)":i==="at_most"?"Max (≤)":"Max (<)"}
                            type="number"
                            .value=${String(e[i]??"")}
                            @change=${l=>this._updateRangeField(t,i,parseFloat(l.target.value))}>
                        </ha-input>
                    `}
                </div>

                ${this.config?.component==="alert"?r`
                    <!-- Row 3: Per-range color overrides (alert component only) -->
                    <details style="margin-top: 4px;" ?open=${!!(e.color?.shape||e.color?.bars)}>
                        <summary style="cursor: pointer; font-size: 12px; color: var(--secondary-text-color); user-select: none; padding: 4px 0; list-style: none; display: flex; align-items: center; gap: 6px;">
                            <ha-icon icon="mdi:palette" style="--mdc-icon-size: 14px; opacity: 0.7;"></ha-icon>
                            Color override
                            ${e.color?.shape||e.color?.bars?r`<span style="color: var(--primary-color); font-size: 11px; font-weight: 600;">(active)</span>`:""}
                        </summary>
                        <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 8px;">
                            <!-- Shape picker card -->
                            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                                <div style="display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: var(--secondary-background-color);">
                                    <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 15px; flex-shrink: 0;"></ha-icon>
                                    <div style="font-size: 12px; font-weight: 600; color: var(--primary-text-color);">Shape fill</div>
                                </div>
                                <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                    <lcards-color-picker
                                        .hass=${this.hass}
                                        .value=${e.color?.shape||""}
                                        ?showPreview=${true}
                                        ?allowMatchLight=${this._isLightEntity}
                                        .entityId=${this.config?.entity||""}
                                        @value-changed=${l=>this._updateRangeColor(t,"shape",l.detail.value)}>
                                    </lcards-color-picker>
                                </div>
                            </div>
                            <!-- Bars picker card -->
                            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                                <div style="display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: var(--secondary-background-color);">
                                    <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 15px; flex-shrink: 0;"></ha-icon>
                                    <div style="font-size: 12px; font-weight: 600; color: var(--primary-text-color);">Bars stroke</div>
                                </div>
                                <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                    <lcards-color-picker
                                        .hass=${this.hass}
                                        .value=${e.color?.bars||""}
                                        ?showPreview=${true}
                                        ?allowMatchLight=${this._isLightEntity}
                                        .entityId=${this.config?.entity||""}
                                        @value-changed=${l=>this._updateRangeColor(t,"bars",l.detail.value)}>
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
                                <div style="font-size: 13px; font-weight: 600; color: var(--primary-text-color);">Shape fill</div>
                                <div style="font-size: 11px; color: var(--secondary-text-color);">Shield outline fill color</div>
                            </div>
                        </div>
                        <div style="padding: 12px 16px; background: var(--primary-background-color);">
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${e}
                                ?showPreview=${true}
                                ?allowMatchLight=${this._isLightEntity}
                                .entityId=${this.config?.entity||""}
                                @value-changed=${i=>{i.detail.value?this._setConfigValue("alert.color.shape",i.detail.value):this._removeConfigPath("alert.color.shape")}}>
                            </lcards-color-picker>
                        </div>
                    </div>
                    <!-- Bars picker card -->
                    <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                        <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: var(--secondary-background-color);">
                            <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;"></ha-icon>
                            <div>
                                <div style="font-size: 13px; font-weight: 600; color: var(--primary-text-color);">Bars stroke</div>
                                <div style="font-size: 11px; color: var(--secondary-text-color);">Animated bar line color</div>
                            </div>
                        </div>
                        <div style="padding: 12px 16px; background: var(--primary-background-color);">
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${t}
                                ?showPreview=${true}
                                ?allowMatchLight=${this._isLightEntity}
                                .entityId=${this.config?.entity||""}
                                @value-changed=${i=>{i.detail.value?this._setConfigValue("alert.color.bars",i.detail.value):this._removeConfigPath("alert.color.bars")}}>
                            </lcards-color-picker>
                        </div>
                    </div>
                </div>
            </lcards-form-section>
        `}_renderCustomPresetsSection(){const t=window.lcards?.core?.getComponentManager?.()?.getComponent?.("alert")?.getPresetNames?.()??[],o=this.config?.alert?.custom_presets??{},i=Object.keys(o);return r`
            <lcards-form-section
                header="Custom Presets"
                description="Define new alert presets or override built-in preset colours."
                icon="mdi:palette-swatch"
                ?expanded=${i.length>0}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message type="info"
                    message="Use the same name as a built-in preset (e.g. condition_red) to override its colors, or use a new name to define your own preset.">
                </lcards-message>

                <div style="display: flex; flex-direction: column; gap: 8px; margin: 8px 0;">
                    ${i.map(a=>this._renderCustomPresetRow(a,o[a],t))}
                </div>

                <ha-button @click=${()=>this._addCustomPreset()}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Custom Preset
                </ha-button>
            </lcards-form-section>
        `}_renderCustomPresetRow(e,t,o){const i=o.includes(e),a=this._expandedCustomPresets?.[e]??false,s=t?.segments?.shape?.style?.fill??"",n=t?.segments?.bars?.style?.stroke??"",c=t?.text?.alert_text?.color??"",u=t?.text?.sub_text?.color??"";return r`
            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden; transition: border-color 0.2s;">
                <!-- Row header -->
                <div style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer; user-select: none; background: var(--secondary-background-color); transition: background 0.2s;"
                     @click=${()=>this._toggleCustomPresetExpanded(e)}>
                    <ha-icon
                        icon=${i?"mdi:palette-advanced":"mdi:palette-swatch-outline"}
                        style="color: var(--primary-color); --mdc-icon-size: 18px; flex-shrink: 0;">
                    </ha-icon>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: 600; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${e}</div>
                        <div style="font-size: 11px; color: var(--secondary-text-color);">
                            ${i?"Overrides built-in preset":"Custom preset"}
                        </div>
                    </div>
                    <ha-icon-button
                        title="Delete"
                        style="--ha-icon-button-size: 36px; --mdc-icon-size: 18px;"
                        @click=${l=>{l.stopPropagation(),this._deleteCustomPreset(e)}}>
                        <ha-icon icon="mdi:delete-outline"></ha-icon>
                    </ha-icon-button>
                    <ha-icon
                        icon="mdi:chevron-down"
                        style="flex-shrink: 0; transition: transform 0.2s; ${a?"transform: rotate(180deg);":""}">
                    </ha-icon>
                </div>

                <!-- Expanded content -->
                ${a?r`
                    <div style="padding: 12px 16px; background: var(--primary-background-color); border-top: 1px solid var(--divider-color); display: flex; flex-direction: column; gap: 10px;">
                        <!-- Rename field -->
                        <div>
                            <div style="font-size: 12px; font-weight: 500; margin-bottom: 6px; color: var(--primary-text-color);">Preset name</div>
                            <ha-input
                                style="width: 100%;"
                                .value=${e}
                                placeholder="e.g. condition_red or my_preset"
                                @change=${l=>this._renameCustomPreset(e,l.target.value.trim())}>
                            </ha-input>
                            ${i?r`
                                <div style="font-size: 11px; color: var(--warning-color, orange); margin-top: 4px;">
                                    Overrides built-in preset <strong>${e}</strong>
                                </div>
                            `:""}
                        </div>
                        <!-- Shape picker card -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:shield-outline" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div style="font-size: 12px; font-weight: 600; color: var(--primary-text-color);">Shape fill</div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${s}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${l=>this._setCustomPresetColor(e,"shape",l.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Bars picker card -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:view-sequential" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div style="font-size: 12px; font-weight: 600; color: var(--primary-text-color);">Bars stroke</div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${n}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${l=>this._setCustomPresetColor(e,"bars",l.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Alert text color picker -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:format-color-text" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div>
                                    <div style="font-size: 12px; font-weight: 600; color: var(--primary-text-color);">Label color</div>
                                    <div style="font-size: 11px; color: var(--secondary-text-color);">Main alert label (alert_text)</div>
                                </div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${c}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${l=>this._setCustomPresetTextColor(e,"alert_text",l.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                        <!-- Sub text color picker -->
                        <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;">
                            <div style="display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--secondary-background-color);">
                                <ha-icon icon="mdi:format-letter-case" style="color: var(--primary-color); --mdc-icon-size: 16px; flex-shrink: 0;"></ha-icon>
                                <div>
                                    <div style="font-size: 12px; font-weight: 600; color: var(--primary-text-color);">Sub-label color</div>
                                    <div style="font-size: 11px; color: var(--secondary-text-color);">Secondary label (sub_text)</div>
                                </div>
                            </div>
                            <div style="padding: 10px 14px; background: var(--primary-background-color);">
                                <lcards-color-picker
                                    .hass=${this.hass}
                                    .value=${u}
                                    ?showPreview=${true}
                                    ?allowMatchLight=${this._isLightEntity}
                                    .entityId=${this.config?.entity||""}
                                    @value-changed=${l=>this._setCustomPresetTextColor(e,"sub_text",l.detail.value)}>
                                </lcards-color-picker>
                            </div>
                        </div>
                    </div>
                `:""}
            </div>
        `}_toggleCustomPresetExpanded(e){this._expandedCustomPresets={...this._expandedCustomPresets??{},[e]:!this._expandedCustomPresets?.[e]},this.requestUpdate()}_addCustomPreset(){const e=`custom_preset_${Date.now()}`;this._setConfigValue(`alert.custom_presets.${e}`,{segments:{shape:{style:{}},bars:{style:{}}}}),this._expandedCustomPresets={...this._expandedCustomPresets??{},[e]:true},this.requestUpdate()}_deleteCustomPreset(e){const t={...this.config?.alert?.custom_presets??{}};delete t[e],Object.keys(t).length===0?this._removeConfigPath("alert.custom_presets"):this._setConfigValue("alert.custom_presets",t)}_setCustomPresetColor(e,t,o){const i=t==="shape"?`alert.custom_presets.${e}.segments.shape.style.fill`:`alert.custom_presets.${e}.segments.bars.style.stroke`;o?this._setConfigValue(i,o):this._removeConfigPath(i)}_setCustomPresetTextColor(e,t,o){const i=JSON.parse(JSON.stringify(this.config??{})),a=i?.alert?.custom_presets?.[e];a&&(o?(a.text=a.text??{},a.text[t]={...a.text[t]??{},color:o}):(a.text?.[t]&&(delete a.text[t].color,Object.keys(a.text[t]).length||delete a.text[t]),a.text&&!Object.keys(a.text).length&&delete a.text),this._replaceConfig(i))}_renameCustomPreset(e,t){if(!t||t===e)return;const o=this.config?.alert?.custom_presets??{};if(t in o)return;const i=Object.fromEntries(Object.entries(o).map(([n,c])=>[n===e?t:n,c])),a=JSON.parse(JSON.stringify(this.config??{}));a.alert||(a.alert={}),a.alert.custom_presets=i,this._replaceConfig(a);const s={...this._expandedCustomPresets??{}};s[t]=s[e]??true,delete s[e],this._expandedCustomPresets=s,this.requestUpdate()}_updateRangeColor(e,t,o){const i=[...this.config?.ranges??[]],a={...i[e]};if(o)a.color={...a.color??{},[t]:o};else if(a.color){const s={...a.color};delete s[t],Object.keys(s).length===0?delete a.color:a.color=s}i[e]=a,this._setConfigValue("ranges",i)}_addPresetRange(){const e=this.config?.ranges||[];this._setConfigValue("ranges",[...e,{preset:"",above:0}])}_deletePresetRange(e){const t=(this.config?.ranges||[]).filter((o,i)=>i!==e);t.length===0?this._removeConfigPath("ranges"):this._setConfigValue("ranges",t)}_updateRangeField(e,t,o){const i=[...this.config?.ranges||[]];i[e]={...i[e],[t]:o},this._setConfigValue("ranges",i)}_updateRangeCondition(e,t,o){const i=[...this.config?.ranges||[]],{preset:a}=o;let s={preset:a};t==="above"&&(s.above=o.above??0),t==="at_least"&&(s.at_least=o.at_least??0),t==="below"&&(s.below=o.below??100),t==="at_most"&&(s.at_most=o.at_most??100),t==="between"&&(s.above=o.above??0,s.below=o.below??100),t==="equals"&&(s.equals=o.equals??""),i[e]=s,this._setConfigValue("ranges",i)}_renderEffectsTab(){return r`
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
                        .systemAnimationIds=${(this._cardElement?._componentAnimations||[]).map(e=>e.id).filter(Boolean)}
                        @animations-changed=${e=>{const t=e.detail.value||[],o=this._cardElement?._componentAnimations||[],i=new Set(o.map(s=>s.id).filter(Boolean)),a=t.map(s=>{if(!s.id||!i.has(s.id))return s;const n=o.find(l=>l.id===s.id),c={id:s.id};s.enabled===false&&(c.enabled=false),s.trigger!==(n?.trigger||"on_load")&&(c.trigger=s.trigger);const u={};for(const[l,h]of Object.entries(s.params||{}))JSON.stringify(h)!==JSON.stringify(n?.params?.[l])&&(u[l]=h);return Object.keys(u).length>0&&(c.params=u),Object.keys(c).length>1?c:null}).filter(Boolean);this._updateConfig({animations:a.length>0?a:void 0})}}>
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
        `}};d(P,"LCARdSButtonEditor");let $=P;customElements.get("lcards-button-editor")||customElements.define("lcards-button-editor",$);export{$ as LCARdSButtonEditor};
//# sourceMappingURL=lcards-button-editor-D-S660ZF.js.map
