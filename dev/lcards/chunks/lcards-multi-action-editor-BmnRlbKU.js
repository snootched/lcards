var v=Object.defineProperty;var c=(b,e)=>v(b,"name",{value:e,configurable:true});import{i as f,g as x,b as d,v as _,l as r}from"./lcards-main-I94FrSAC.js";import{e as $,L as n}from"./LCARdSBaseEditor-B7MX4cON.js";import"./lcards-form-section-Pm0F4eiv.js";import"./lcards-color-section-v2-D9u47fDX.js";import"./lcards-padding-editor-ET3xXR1_.js";import"./lcards-text-field-editor-CBzOP00M.js";const p=class p2 extends f{static get properties(){return{editor:{type:Object},text:{type:Object},hass:{type:Object},availableZones:{type:Object},componentTextFields:{type:Array},_expandedFields:{type:Object,state:true},_showAddDialog:{type:Boolean,state:true},_newFieldName:{type:String,state:true}}}constructor(){super(),this.editor=null,this.text={},this.hass=null,this.availableZones=null,this.componentTextFields=null,this._expandedFields={},this._showAddDialog=false,this._newFieldName=""}updated(e){super.updated(e),e.has("text")&&this.requestUpdate()}static get styles(){return[$,x`
                :host {
                    display: block;
                }

                /* Add Dialog */
                .add-dialog {
                    background: var(--card-background-color);
                    border: var(--ha-border-width-md) solid var(--divider-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                    padding: 16px;
                    margin-top: 12px;
                }

                .add-dialog-header {
                    font-size: var(--ha-font-size-l);
                    font-weight: var(--ha-font-weight-medium);
                    color: var(--primary-text-color);
                    margin-bottom: 12px;
                }

                .add-dialog-content {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .quick-add-buttons {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .quick-add-buttons ha-button {
                    flex: 1;
                    min-width: 100px;
                }

                .custom-field-input {
                    display: flex;
                    gap: 8px;
                    align-items: center;
                    padding-top: 8px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                .custom-field-input ha-input {
                    flex: 1;
                }

                .empty-state {
                    text-align: center;
                    padding: 32px 16px;
                    color: var(--secondary-text-color);
                }

                .empty-state ha-icon {
                    font-size: 48px;
                    opacity: 0.3;
                    margin-bottom: 12px;
                    display: block;
                }

                .inherited-hint {
                    font-size: var(--ha-font-size-s);
                    color: var(--secondary-text-color);
                    font-style: italic;
                    margin-top: 4px;
                    padding: 0 8px;
                }

                /* Action buttons - ensure visibility */
                .editor-item-actions ha-icon-button {
                    --ha-icon-button-size: 40px;
                    --mdc-icon-size: 20px;
                    color: var(--primary-text-color);
                }

                .editor-item-actions ha-icon-button:hover {
                    color: var(--error-color);
                }
            `]}render(){const e=Object.keys(this.text).filter(t=>t!=="default");return d`
            <!-- Text Defaults Section -->
            <lcards-form-section
                header="Text Defaults"
                description="Default styling inherited by all text fields"
                icon="mdi:format-text"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                ${this._renderDefaultsConfig()}
            </lcards-form-section>

            <!-- Text Fields List -->
            <lcards-form-section
                header="Text Fields"
                description="Individual text fields (inherit from defaults)"
                icon="mdi:format-list-text"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                <!-- Add Button -->
                <ha-button class="add-button" @click=${this._toggleAddDialog}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Text Field
                </ha-button>

                <!-- Add Dialog -->
                ${this._showAddDialog?this._renderAddDialog():""}

                ${e.length===0?d`
                    <div class="empty-state">
                        <ha-icon icon="mdi:text-box-outline"></ha-icon>
                        <p>No text fields defined. Click "Add Text Field" to create one.</p>
                    </div>
                `:d`
                    <div class="editor-list">
                        ${e.map(t=>this._renderFieldItem(t))}
                    </div>
                `}
            </lcards-form-section>
        `}_renderDefaultsConfig(){return d`
            <!-- Display Format (card-wide default) -->
            ${n.renderField(this.editor,"text.default.display_format",{label:"Default Display Format",helper:"How {entity.state} tokens are rendered across all fields: friendly = translated by Home Assistant, raw = actual state, parts = value+unit, unit = unit only"})}

            <!-- Font Section -->
            <lcards-form-section
                header="Font"
                description="Default font settings for all text fields"
                icon="mdi:format-font"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                ${n.renderField(this.editor,"text.default.font_size",{label:"Font Size"})}

                ${n.renderField(this.editor,"text.default.font_weight",{label:"Font Weight"})}

                ${n.renderField(this.editor,"text.default.font_family",{label:"Font Family"})}

                ${n.renderField(this.editor,"text.default.letter_spacing",{label:"Letter Spacing"})}
            </lcards-form-section>

            <!-- Alignment Section -->
            <lcards-form-section
                header="Alignment"
                description="Anchor, baseline, text transform, and rotation settings"
                icon="mdi:format-align-left"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                ${n.renderField(this.editor,"text.default.anchor",{label:"Anchor",helper:"Text anchor (start/middle/end)"})}

                ${n.renderField(this.editor,"text.default.baseline",{label:"Baseline",helper:"Baseline alignment for text"})}

                ${n.renderField(this.editor,"text.default.text_transform",{label:"Text Transform",helper:"Text transformation (uppercase/lowercase/capitalize)"})}

                ${n.renderField(this.editor,"text.default.rotation",{label:"Rotation",helper:"Default rotation angle in degrees (0 = no rotation)"})}
            </lcards-form-section>

            <!-- Padding Section -->
            <lcards-form-section
                header="Padding"
                description="Padding around text content"
                icon="mdi:move-resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <lcards-padding-editor
                    .editor=${this.editor}
                    .config=${this.editor.config}
                    path="text.default.padding"
                    label="Default Text Padding"
                    helper="Spacing around text fields">
                </lcards-padding-editor>
            </lcards-form-section>

            <!-- Background Section (defaults) -->
            <lcards-form-section
                header="Background"
                description="Default text background (bar-break effect)"
                icon="mdi:rectangle"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <lcards-color-section-v2
                    .editor=${this.editor}
                    .config=${this.editor.config}
                    basePath="text.default.background"
                    header="Background Colour"
                    description="Background colour for different entity states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                ${n.renderField(this.editor,"text.default.background_padding",{label:"Background Padding"})}

                ${n.renderField(this.editor,"text.default.background_radius",{label:"Background Corner Radius"})}

                ${n.renderField(this.editor,"text.default.background_width",{label:"Background Width (Fixed)",helper:"Exact px width: overrides auto-sizing. Text overflows if content is wider."})}

                ${n.renderField(this.editor,"text.default.background_min_width",{label:"Background Min Width",helper:"Auto-sizes with text but never shrinks below this value, so safe for dynamic content."})}
            </lcards-form-section>

            <!-- Text Colors -->
            <lcards-color-section-v2
                .editor=${this.editor}
                .config=${this.editor.config}
                basePath="text.default.color"
                header="Text Colours"
                description="Default text colours for different states"
                .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                ?allowCustomStates=${true}
                ?expanded=${false}>
            </lcards-color-section-v2>
        `}_renderFieldItem(e){const t=this.text[e]||{},a=this._expandedFields[e]||false,i=t.content||e,o=i.length>50?i.substring(0,50)+"...":i;return d`
            <div class="editor-item" ?expanded=${a}>
                <div class="editor-item-header" @click=${()=>this._toggleField(e)}>
                    <ha-icon class="drag-handle" icon="mdi:drag"></ha-icon>
                    <ha-icon class="editor-item-icon" icon="mdi:format-text"></ha-icon>
                    <div class="editor-item-info">
                        <div class="editor-item-title">${e}</div>
                        <div class="editor-item-subtitle">${o}</div>
                    </div>
                    <div class="editor-item-actions" @click=${s=>s.stopPropagation()}>
                        <ha-icon-button
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}
                            @click=${s=>this._deleteField(s,e)}>
                        </ha-icon-button>
                    </div>
                    <ha-icon
                        class="expand-icon ${a?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>
                </div>
                ${a?d`
                    <div class="editor-item-content">
                        ${this._renderFieldConfig(e,t)}
                    </div>
                `:""}
            </div>
        `}_renderFieldConfig(e,t){return d`
            <lcards-text-field-editor
                .editor=${this.editor}
                .config=${this.editor?.config}
                basePath=${`text.${e}`}
                name=${e}
                ?inherits=${this.text.default!==void 0}
                .zones=${this.availableZones}>
            </lcards-text-field-editor>
        `}_renderAddDialog(){const e=Object.keys(this.text).filter(o=>o!=="default"),a=["name","label","state"].filter(o=>!e.includes(o)),i=this.componentTextFields?this.componentTextFields.filter(o=>!e.includes(o)):[];return d`
            <div class="add-dialog">
                <div class="add-dialog-header">Add Text Field</div>
                <div class="add-dialog-content">

                    <!-- Component preset fields (shown only in component mode) -->
                    ${i.length>0?d`
                        <div>
                            <div class="field-label" style="color: var(--accent-color); font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); margin-bottom: 6px;">
                                Component fields
                            </div>
                            <div class="quick-add-buttons">
                                ${i.map(o=>d`
                                    <ha-button
                                        @click=${()=>this._addField(o)}>
                                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                                        ${o}
                                    </ha-button>
                                `)}
                            </div>
                        </div>
                    `:""}

                    <!-- Generic quick-add fields -->
                    ${a.length>0?d`
                        <div>
                            <div class="field-label" style="font-size: var(--ha-font-size-s); margin-bottom: 6px;">Quick Add</div>
                            <div class="quick-add-buttons">
                                ${a.map(o=>d`
                                    <ha-button @click=${()=>this._addField(o)}>
                                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                                        ${o}
                                    </ha-button>
                                `)}
                            </div>
                        </div>
                    `:""}

                    <div class="custom-field-input">
                        <ha-input
                            .label=${"Custom Field Name"}
                            .hint=${"Alphanumeric and underscore only"}
                            .value=${this._newFieldName}
                            @input=${o=>this._newFieldName=o.target.value}
                            @keydown=${o=>{o.key==="Enter"&&this._isValidFieldName(this._newFieldName)&&this._addField(this._newFieldName)}}>
                        </ha-input>
                        <ha-button
                            variant="brand"
                            @click=${()=>this._addField(this._newFieldName)}
                            ?disabled=${!this._isValidFieldName(this._newFieldName)}>
                            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                            Add
                        </ha-button>
                    </div>

                    <ha-button appearance="plain" @click=${this._toggleAddDialog}>
                        Cancel
                    </ha-button>
                </div>
            </div>
        `}_toggleField(e){this._expandedFields={...this._expandedFields,[e]:!this._expandedFields[e]}}_toggleAddDialog(){this._showAddDialog=!this._showAddDialog,this._showAddDialog||(this._newFieldName="")}_isValidFieldName(e){return!!e&&/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(e)}_addField(e){if(!this._isValidFieldName(e))return;if(this.text[e]){_({title:"Field already exists",message:`This card already has a "${e}" text field.`});return}let t;switch(e.toLowerCase()){case"name":t="[[[return entity.attributes.friendly_name || entity.entity_id]]]";break;case"state":t="{entity.state}";break;case"label":t=`[[[ return (((Math.floor(Math.random() * 256).toString(16).padStart(2, '0')) + "-" + (Math.floor(Math.random() * 4096).toString(16).padStart(3, '0')))) ]]]`;break;default:t=e}const a={content:t,show:true},i={...this.text,[e]:a};this._expandedFields={...this._expandedFields,[e]:true},this._showAddDialog=false,this._newFieldName="",this._emitChange(i)}_deleteField(e,t){e.stopPropagation(),e.preventDefault(),r.debug(`[MultiTextEditorV2] Deleting field: ${t}`);const a={...this.text};delete a[t],delete this._expandedFields[t],this._emitChange(a)}_updateField(e,t,a){const i={...this.text};i[e]={...i[e],[t]:a},this._emitChange(i)}_emitChange(e){r.debug("[MultiTextEditorV2] _emitChange called"),r.debug("[MultiTextEditorV2] New text value:",e),r.debug("[MultiTextEditorV2] Event will bubble:",true,"composed:",true),this.text=e;const t=new CustomEvent("text-changed",{detail:{value:e},bubbles:true,composed:true});r.debug("[MultiTextEditorV2] Dispatching text-changed event"),this.dispatchEvent(t),this.requestUpdate()}};c(p,"LCARdSMultiTextEditorV2");let h=p;customElements.get("lcards-multi-text-editor-v2")||customElements.define("lcards-multi-text-editor-v2",h);const g={hold_action:[{key:"hold_time",label:"Hold time",helper:"How long to press before the hold action runs (default 500 ms)",min:100,max:5e3,step:50,unit:"ms"},{key:"repeat",label:"Repeat every",helper:"Run the hold action again at this interval while held (empty: no repeat)",min:100,max:5e3,step:50,unit:"ms"},{key:"repeat_limit",label:"Repeat limit",helper:"The most times one press runs the action, the first hold included (empty: no limit)",min:1,max:1e3,step:1}],double_tap_action:[{key:"window",label:"Double-tap window",helper:"How long after a tap a second tap counts (default 300 ms); a single tap waits this long",min:100,max:1e3,step:10,unit:"ms"}]},m=class m2 extends f{static get properties(){return{hass:{type:Object},actions:{type:Object},defaults:{type:Object}}}constructor(){super(),this.hass=null,this.actions={},this.defaults={}}_default(e){return this.defaults?.[e]||{action:"none"}}_describe(e){return`Action to perform when ${{tap_action:"tapped",hold_action:"held",double_tap_action:"double-tapped"}[e]} (default: ${this._default(e).action.replace(/-/g," ")})`}static get styles(){return x`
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
        `}render(){const e=this.actions.tap_action||this._default("tap_action"),t=this.actions.hold_action||this._default("hold_action"),a=this.actions.double_tap_action||this._default("double_tap_action");return d`
            <div class="action-section">
                <lcards-form-section
                    header="Tap Action"
                    icon="mdi:gesture-tap"
                    description=${this._describe("tap_action")}
                    ?expanded=${true}
                    ?outlined=${true}
                    headerLevel="5">

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{ui_action:{}}}
                        .value=${e}
                        @value-changed=${i=>this._handleActionChange("tap_action",i)}>
                    </ha-selector>
                </lcards-form-section>
            </div>

            <div class="action-section">
                <lcards-form-section
                    header="Hold Action"
                    icon="mdi:gesture-tap-hold"
                    description=${this._describe("hold_action")}
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{ui_action:{}}}
                        .value=${t}
                        @value-changed=${i=>this._handleActionChange("hold_action",i)}>
                    </ha-selector>
                    ${this._renderTiming("hold_action",t)}
                </lcards-form-section>
            </div>

            <div class="action-section">
                <lcards-form-section
                    header="Double-Tap Action"
                    icon="mdi:gesture-double-tap"
                    description=${this._describe("double_tap_action")}
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{ui_action:{}}}
                        .value=${a}
                        @value-changed=${i=>this._handleActionChange("double_tap_action",i)}>
                    </ha-selector>
                    ${this._renderTiming("double_tap_action",a)}
                </lcards-form-section>
            </div>
        `}_renderTiming(e,t){if(!t?.action||t.action==="none")return"";const a=g[e]||[];return d`
            <div class="timing">
                ${a.map(i=>d`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{mode:"box",min:i.min,max:i.max,step:i.step,unit_of_measurement:i.unit}}}
                        .label=${i.label}
                        .helper=${i.helper}
                        .value=${t[i.key]}
                        @value-changed=${o=>this._handleTimingChange(e,i.key,o)}>
                    </ha-selector>
                `)}
            </div>
        `}_handleTimingChange(e,t,a){a.stopPropagation();const i=a.detail.value,o={...this.actions[e]||this._default(e)};i==null||i===""?delete o[t]:o[t]=i,this._commit({...this.actions,[e]:o})}_handleActionChange(e,t){t.stopPropagation();let a=t.detail.value;const i=this.actions[e];if(a?.action&&a.action!=="none"&&i){const s=Object.fromEntries((g[e]||[]).filter(l=>i[l.key]!==void 0&&a[l.key]===void 0).map(l=>[l.key,i[l.key]]));a={...a,...s}}const o={...this.actions};!a||JSON.stringify(a)===JSON.stringify(this._default(e))?delete o[e]:o[e]=a,this._commit(o)}_commit(e){this.actions=e,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:e},bubbles:true,composed:true}))}};c(m,"LCARdSMultiActionEditor");let u=m;customElements.get("lcards-multi-action-editor")||customElements.define("lcards-multi-action-editor",u);
//# sourceMappingURL=lcards-multi-action-editor-BmnRlbKU.js.map
