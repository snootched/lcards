var _=Object.defineProperty;var h=(v,e)=>_(v,"name",{value:e,configurable:true});import{g as y,l as m,b as n,h as $,o as x,m as w}from"./lcards-main-DSQFKyJq.js";import{a as O,L as r}from"./LCARdSBaseEditor-UDbTcVcm.js";import{r as f}from"./lcards-message-BA7vm-b_.js";import"./lcards-form-section-vyPhKxLi.js";import"./lcards-color-section-v2-CA9ddYbZ.js";const g=class g2 extends O{static get properties(){return{...super.properties,_expandedOption:{type:String,state:true},_dragIndex:{type:Number,state:true},_dragOverIndex:{type:Number,state:true},_confirmAction:{type:Object,state:true}}}static get styles(){return[super.styles,y`
                /* ── Options list (matches LCARS background-animation-editor style) ── */
                .options-list {
                    display: flex;
                    flex-direction: column;
                    gap: var(--ha-space-4);
                }

                .option-row {
                    background: var(--card-background-color, var(--ha-card-background));
                    border: var(--ha-border-width-sm) solid var(--divider-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                    overflow: hidden;
                    transition: transform var(--ha-animation-duration-fast, 0.1s) ease, opacity var(--ha-animation-duration-fast, 0.1s) ease;
                }
                .option-row.drag-over {
                    transform: translateY(-3px);
                    border-color: var(--primary-color);
                }
                .option-row.dragging { opacity: 0.4; }

                .option-header {
                    display: flex;
                    align-items: center;
                    gap: var(--ha-space-3);
                    padding: var(--ha-space-3);
                    cursor: pointer;
                    user-select: none;
                    background: var(--secondary-background-color);
                }
                .option-header:hover {
                    background: var(--primary-background-color);
                }

                .drag-handle {
                    cursor: grab;
                    color: var(--secondary-text-color);
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    --mdc-icon-size: 20px;
                }
                .drag-handle:active { cursor: grabbing; }

                .option-icon {
                    color: var(--primary-color);
                    --mdc-icon-size: 24px;
                    flex-shrink: 0;
                }

                .option-info {
                    flex: 1;
                    min-width: 0;
                }

                .option-title-row {
                    display: flex;
                    align-items: center;
                    gap: var(--ha-space-2);
                    margin-bottom: var(--ha-space-1);
                }

                .option-title {
                    font-weight: 600;
                    font-size: 18px;
                }

                .option-details {
                    font-size: 12px;
                    color: var(--secondary-text-color);
                    font-family: monospace;
                }

                .option-actions {
                    display: flex;
                    gap: var(--ha-space-1);
                }

                .layer-badge {
                    font-size: 11px;
                    padding: 2px var(--ha-space-2);
                    background: var(--primary-color);
                    color: var(--text-primary-color);
                    border-radius: var(--ha-border-radius-lg);
                    font-weight: 600;
                }

                ha-icon-button {
                    --ha-icon-button-size: 36px;
                    --mdc-icon-size: 20px;
                }

                .expand-icon {
                    transition: transform var(--ha-animation-duration-normal, 0.2s);
                    flex-shrink: 0;
                }

                .expand-icon.expanded {
                    transform: rotate(180deg);
                }

                .option-body {
                    padding: var(--ha-space-4) 14px;
                    background: var(--card-background-color);
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                /* ── Add option row ── */
                .add-option-row {
                    display: flex;
                    gap: var(--ha-space-2);
                    align-items: center;
                    margin-top: var(--ha-space-2);
                }
                .add-option-row ha-input { flex: 1; }

                /* ── Entity sync strip ── */
                .entity-sync-strip {
                    display: flex;
                    align-items: center;
                    gap: var(--ha-space-2);
                    padding: var(--ha-space-2) 10px;
                    background: color-mix(in srgb, var(--primary-color) 15%, transparent);
                    border-radius: 6px;
                    font-size: 12px;
                    margin-bottom: var(--ha-space-2);
                }
            `]}constructor(){super(),this.cardType="select-menu",this._expandedOption=null,this._dragIndex=-1,this._dragOverIndex=-1,this._addOptionValue="",this._confirmAction=null,this._buttonTemplateDialogRef=null,m.debug("[LCARdSSelectMenuEditor] Initialized")}_getPresetOptions(){const t=window.lcards?.core?.stylePresetManager?.getAvailablePresets?.("button")||[];return[{value:"",label:"(None)"},...t.map(i=>({value:i,label:i.replace(/-/g," ").replace(/\b\w/g,a=>a.toUpperCase())}))]}_getWorkingOptionsList(){const e=this.config?.options,t=this.config?.entity,i=t&&this.hass?this.hass.states[t]?.attributes?.options||[]:[];return e?Array.isArray(e)?e.map(a=>({...a,value:a.value,label:a.label??a.value,icon:a.icon??null,tap_action:a.tap_action??null,hold_action:a.hold_action??null,double_tap_action:a.double_tap_action??null})):i.map(a=>{const o=e[a]||{};return{...o,value:a,label:o.label??a,icon:o.icon??null,tap_action:o.tap_action??null,hold_action:o.hold_action??null,double_tap_action:o.double_tap_action??null}}):i.map(a=>({value:a,label:a,icon:null,tap_action:null,hold_action:null,double_tap_action:null}))}_hasExplicitOptions(){return!!this.config?.options}_hasEntityOptionMismatch(){const e=this.config?.entity;if(!e||!this.hass||!this._hasExplicitOptions())return false;const t=new Set(this.hass.states[e]?.attributes?.options||[]),i=new Set(this._getWorkingOptionsList().map(a=>a.value));return[...t].some(a=>!i.has(a))||[...i].some(a=>!t.has(a))}_syncFromEntity(){const e=this.config?.entity,t=this.hass?.states[e]?.attributes?.options||[],i=Object.fromEntries(this._getWorkingOptionsList().map(o=>[o.value,o])),a=t.map(o=>this._minimal({...i[o]||{},value:o}));this._updateConfig({options:a})}_setOptionField(e,t,i){const a=this._getWorkingOptionsList().map(l=>this._minimal(l)),o={...a[e]};i==null||i===""?delete o[t]:o[t]=i,a[e]=this._minimal(o),this._updateConfig({options:a})}_minimal(e){const{value:t,label:i,icon:a,tap_action:o,hold_action:l,double_tap_action:d,...c}=e,s={value:t};for(const[b,p]of Object.entries(c))p!=null&&(s[b]=p);return e.label&&e.label!==e.value&&(s.label=e.label),e.icon&&(s.icon=e.icon),e.tap_action&&(s.tap_action=e.tap_action),e.hold_action&&(s.hold_action=e.hold_action),e.double_tap_action&&(s.double_tap_action=e.double_tap_action),s}_moveOption(e,t){if(e===t)return;const i=this._getWorkingOptionsList().map(o=>this._minimal(o)),[a]=i.splice(e,1);i.splice(t,0,a),this._updateConfig({options:i})}_removeOption(e){const t=this._getWorkingOptionsList().map(i=>this._minimal(i));t.splice(e,1),this._updateConfig({options:t.length?t:void 0})}_addManualOption(e){if(!e?.trim())return;const t=this._getWorkingOptionsList().map(i=>this._minimal(i));t.find(i=>i.value===e)||(t.push({value:e.trim()}),this._updateConfig({options:t}),this._addOptionValue="",this.requestUpdate())}_clearExplicitOptions(){const e={...this.config};delete e.options,this._replaceConfig(e)}_setOptionValueKey(e,t){const i=this._getWorkingOptionsList().map(a=>this._minimal(a));i[e]=this._minimal({...i[e],value:t}),this._updateConfig({options:i}),this._expandedOption=t,this.requestUpdate()}_getTabDefinitions(){return[{label:"Config",content:h(()=>this._renderConfigTab(),"content")},{label:"Grid",content:h(()=>this._renderGridTab(),"content")},{label:"Style",content:h(()=>this._renderStyleTab(),"content")},{label:"Options",content:h(()=>this._renderOptionsTab(),"content")},{label:"Actions",content:h(()=>this._renderActionsTab(),"content")},...this._getUtilityTabs()]}_renderConfigTab(){return n`
            <lcards-form-section
                header="Entity"
                description="The input_select or select entity whose options become buttons"
                icon="mdi:list-box-outline"
                ?expanded=${true}
                outlined>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Entity"}
                    .helper=${"Only input_select and select domains are shown"}
                    .selector=${{entity:{filter:[{domain:"input_select"},{domain:"select"}]}}}
                    .value=${this.config?.entity||""}
                    @value-changed=${e=>this._setConfigValue("entity",e.detail.value||void 0)}>
                </ha-selector>
            </lcards-form-section>

            <lcards-form-section
                header="Style Preset"
                description="Button look applied to all options: lozenge, filled, outline, pill…"
                icon="mdi:palette-outline"
                ?expanded=${true}
                outlined>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Button Preset"}
                    .helper=${"Named style from StylePresetManager. Overridable per-option via style: config."}
                    .selector=${{select:{mode:"dropdown",options:this._getPresetOptions()}}}
                    .value=${this.config?.preset||""}
                    @value-changed=${e=>this._setConfigValue("preset",e.detail.value||void 0)}>
                </ha-selector>
            </lcards-form-section>

            <lcards-form-section
                header="Card Identification"
                description="ID and tags for rules engine and animation targeting"
                icon="mdi:tag"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                ${r.renderField(this,"id",{label:"Card ID",helper:"Unique identifier for rules engine targeting"})}
                ${r.renderField(this,"tags",{label:"Tags",helper:"Tags for rules engine categorization"})}
            </lcards-form-section>

            <lcards-form-section
                header="Card Dimensions"
                description="Override height/width: most layouts size automatically"
                icon="mdi:resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--ha-space-2)">
                    ${r.renderField(this,"height")}
                    ${r.renderField(this,"width")}
                    ${r.renderField(this,"min_height")}
                    ${r.renderField(this,"min_width")}
                    ${r.renderField(this,"max_height")}
                    ${r.renderField(this,"max_width")}
                    ${r.renderField(this,"overflow")}
                    ${r.renderField(this,"z_index")}
                    ${r.renderField(this,"overflow_x")}
                    ${r.renderField(this,"overflow_y")}
                </div>
                ${this._renderLayoutCardHint()}
            </lcards-form-section>
        `}_renderStyleTab(){const e=this.config?.button_template;return n`
            <lcards-form-section
                header="Button Style Template"
                description="Shared style applied to all option buttons"
                icon="mdi:palette-outline"
                ?expanded=${true}
                outlined>

                <lcards-message type=${e?"success":"info"}>
                    ${e?n`A button template is set. <strong>Edit Button Style…</strong> changes it.`:n`No template yet. <strong>Configure Button Style…</strong> opens the button editor to set the look of every option.`}
                </lcards-message>

                ${f({header:"What the template covers",body:n`
                        <ul>
                            <li><strong>style</strong>: fill, border and radius per state (<code>active</code> is the selected option, <code>inactive</code> the others, plus <code>hover</code> and <code>pressed</code>).</li>
                            <li><strong>text.default</strong>: font size, weight, transform and letter-spacing for all text.</li>
                            <li><strong>text.label</strong>: the style of each option's label (its text always comes from the option).</li>
                            <li><strong>min_height</strong> / <strong>padding</strong>: button size.</li>
                            <li><strong>animations</strong>: entrance and exit effects.</li>
                        </ul>
                        <p>The preset is on the Config tab; each option's label, icon and actions are on the Options tab, never in the template.</p>
                    `})}

                <div style="display:flex;gap:var(--ha-space-2);flex-wrap:wrap;margin-top:var(--ha-space-2)">
                    <ha-button @click=${()=>this._openButtonTemplateEditor()}>
                        <ha-icon icon="mdi:pencil" slot="start"></ha-icon>
                        ${e?"Edit Button Style…":"Configure Button Style…"}
                    </ha-button>
                    ${e?n`
                        <ha-button @click=${()=>this._updateConfig({button_template:void 0})}>
                            <ha-icon icon="mdi:delete-outline" slot="start"></ha-icon>
                            Clear Template
                        </ha-button>`:""}
                </div>
            </lcards-form-section>
        `}_renderGridTab(){const e=this.config?.grid||{};return n`
            <lcards-form-section
                header="Layout"
                description="Columns and row height"
                icon="mdi:view-grid-outline"
                ?expanded=${true}
                outlined>

                <lcards-message type="info">
                    Defaults: 1 column, 56 px row height, matching a standard Home Assistant button card row.
                    Increase columns to show options side-by-side.
                </lcards-message>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--ha-space-2);margin-top:var(--ha-space-2)">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Columns"}
                        .helper=${"Number (e.g. 3) or CSS (e.g. repeat(auto-fill, 100px))"}
                        .selector=${{text:{}}}
                        .value=${e.columns!==void 0?String(e.columns):""}
                        @value-changed=${t=>{const i=t.detail.value,a=Number(i);this._setConfigValue("grid.columns",i?isNaN(a)?i:a:void 0)}}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Row Height"}
                        .helper=${"e.g. 56px or minmax(40px,auto). Default: 56px"}
                        .selector=${{text:{}}}
                        .value=${e["grid-auto-rows"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.grid-auto-rows",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Rows"}
                        .helper=${"Number of rows (e.g. 2) or CSS grid-template-rows. Blank: as many as the options need"}
                        .selector=${{text:{}}}
                        .value=${e.rows!==void 0?String(e.rows):""}
                        @value-changed=${t=>{const i=t.detail.value,a=Number(i);this._setConfigValue("grid.rows",i?isNaN(a)?i:a:void 0)}}>
                    </ha-selector>
                </div>
            </lcards-form-section>

            <lcards-form-section
                header="Spacing"
                description="Gaps between option buttons"
                icon="mdi:arrow-expand-all"
                ?expanded=${true}
                outlined>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:var(--ha-space-2)">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Gap (all)"}
                        .helper=${"e.g. 4px. Overridden by row/col gap below."}
                        .selector=${{text:{}}}
                        .value=${e.gap||""}
                        @value-changed=${t=>this._setConfigValue("grid.gap",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Row Gap"}
                        .selector=${{text:{}}}
                        .value=${e["row-gap"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.row-gap",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Column Gap"}
                        .selector=${{text:{}}}
                        .value=${e["column-gap"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.column-gap",t.detail.value||void 0)}>
                    </ha-selector>
                </div>
            </lcards-form-section>

            <lcards-form-section
                header="Advanced CSS Grid"
                description="Power-user CSS Grid overrides"
                icon="mdi:code-braces"
                ?expanded=${false}
                outlined>
                <div style="display:flex;flex-direction:column;gap:var(--ha-space-2)">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"grid-template-columns (overrides Columns above)"}
                        .helper=${"Full CSS e.g. 60px 1fr 60px"}
                        .selector=${{text:{}}}
                        .value=${e["grid-template-columns"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.grid-template-columns",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"grid-auto-flow"}
                        .selector=${{select:{mode:"dropdown",options:[{value:"",label:"row (default)"},{value:"column",label:"column"},{value:"dense",label:"dense"},{value:"row dense",label:"row dense"},{value:"column dense",label:"column dense"}]}}}
                        .value=${e["grid-auto-flow"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.grid-auto-flow",t.detail.value||void 0)}>
                    </ha-selector>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--ha-space-2)">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"justify-items"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"",label:"(default)"},{value:"start",label:"start"},{value:"end",label:"end"},{value:"center",label:"center"},{value:"stretch",label:"stretch"}]}}}
                            .value=${e["justify-items"]||""}
                            @value-changed=${t=>this._setConfigValue("grid.justify-items",t.detail.value||void 0)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"align-items"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"",label:"(default)"},{value:"start",label:"start"},{value:"end",label:"end"},{value:"center",label:"center"},{value:"stretch",label:"stretch"}]}}}
                            .value=${e["align-items"]||""}
                            @value-changed=${t=>this._setConfigValue("grid.align-items",t.detail.value||void 0)}>
                        </ha-selector>
                    </div>
                </div>
            </lcards-form-section>
        `}_renderOptionsTab(){const e=!!this.config?.entity,t=this._hasExplicitOptions(),i=this._hasEntityOptionMismatch(),a=this._getWorkingOptionsList();return n`
            <lcards-form-section
                header="Options Source"
                description="Pull from entity automatically, or manage options manually"
                icon="mdi:shape-plus"
                ?expanded=${true}
                outlined>

                <div style="display:flex;gap:var(--ha-space-2);flex-wrap:wrap;margin-bottom:var(--ha-space-1)">
                    <ha-button
                            appearance=${t?"outlined":"accent"}
                            @click=${()=>t?this._requestConfirm("switch-to-entity"):null}>
                        <ha-icon icon="mdi:link-variant" slot="start"></ha-icon>
                        Entity-linked${t?"":" ✓"}
                    </ha-button>
                    <ha-button
                            appearance=${t?"accent":"outlined"}
                            @click=${()=>t?null:this._requestConfirm("switch-to-manual")}>
                        <ha-icon icon="mdi:playlist-edit" slot="start"></ha-icon>
                        Manual / Overrides${t?" ✓":""}
                    </ha-button>
                </div>

                ${t?n`
                    ${i?n`
                        <div class="entity-sync-strip">
                            <ha-icon icon="mdi:sync-alert"></ha-icon>
                            <span style="flex:1">Entity options have changed since last sync.</span>
                            <ha-button dense @click=${()=>this._requestConfirm("sync-from-entity")}>
                                Reset from entity…
                            </ha-button>
                        </div>`:""}
                    <lcards-message type="info">
                        Options below are stored in your card config.<br>
                        <strong>Drag</strong> to reorder &nbsp;\u2022&nbsp;
                        <strong>click a row</strong> to edit &nbsp;\u2022&nbsp;
                        <strong>trash icon</strong> to remove.<br>
                        Entity: ${e?this.config.entity:"<em>none (manual-only)</em>"}
                    </lcards-message>
                `:n`
                    <lcards-message type="info">
                        Options are read automatically from the entity attribute.<br>
                        Switch to <strong>Manual / Overrides</strong> to reorder, rename, filter,
                        or create options that aren't in the entity.
                    </lcards-message>
                    ${e?"":n`
                        <lcards-message type="warning">
                            No entity set. Configure one on the Config tab, or use Manual mode
                            to define options without an entity.
                        </lcards-message>`}
                `}
            </lcards-form-section>

            <lcards-form-section
                header="Options List"
                description="${a.length} option${a.length!==1?"s":""}"
                icon="mdi:format-list-bulleted"
                ?expanded=${true}
                outlined>

                ${a.length===0?n`
                    <lcards-message type="info">
                        No options yet.
                        ${e&&!t?"Waiting for entity to load, or switch to Manual mode.":e?'Click "Sync from entity" above to populate.':"Add options below."}
                    </lcards-message>`:""}

                <div class="options-list"
                     @dragover=${o=>o.preventDefault()}
                     @drop=${o=>{o.preventDefault(),this._onListDrop()}}>
                    ${a.map((o,l)=>this._renderOptionRow(o,l,t))}
                </div>

                ${this._renderAddRow(t)}
            </lcards-form-section>

            ${this._renderGlideSection()}

            ${this._renderConfirmDialog()}
        `}_renderGlideSection(){const e=this.config?.glide_changes,t=e&&typeof e=="object"?e:{};return n`
            <lcards-form-section
                header="Glide Changes"
                description="Options that move when the entity's option list changes glide to their new place"
                icon="mdi:swap-vertical"
                ?expanded=${false}
                outlined>
                <ha-switch
                    .checked=${e!==false}
                    @change=${i=>i.target.checked?this._removeConfigPath("glide_changes"):this._setConfigValue("glide_changes",false)}>
                    Glide moved options
                </ha-switch>
                ${e!==false?n`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{mode:"box",min:50,max:5e3,step:50,unit_of_measurement:"ms"}}}
                        .label=${"Duration"}
                        .value=${t.duration??350}
                        @value-changed=${i=>this._setGlideDuration(i.detail.value)}>
                    </ha-selector>
                `:""}
            </lcards-form-section>
        `}_setGlideDuration(e){const t=this.config?.glide_changes,i=t&&typeof t=="object";!i&&(e==null||e===350)||this._setConfigValue("glide_changes",{...i?t:{},duration:e})}_renderOptionRow(e,t,i){const a=this._expandedOption===e.value,o=this._dragIndex===t,l=this._dragOverIndex===t,d=e.label&&e.label!==e.value,c=d?e.label:e.value;return n`
            <div class="option-row ${o?"dragging":""} ${l?"drag-over":""}"
                 draggable="true"
                 @dragstart=${s=>this._onDragStart(s,t)}
                 @dragend=${()=>{this._dragIndex=-1,this._dragOverIndex=-1,this.requestUpdate()}}
                 @dragenter=${s=>{s.preventDefault(),this._dragOverIndex=t,this.requestUpdate()}}>

                <div class="option-header"
                     @click=${()=>{this._expandedOption=a?null:e.value,this.requestUpdate()}}>

                    <!-- Drag handle -->
                    <ha-icon
                        class="drag-handle"
                        icon="mdi:drag"
                        @click=${s=>s.stopPropagation()}>
                    </ha-icon>

                    <!-- Option icon -->
                    <ha-icon
                        class="option-icon"
                        icon=${e.icon||"mdi:circle-small"}>
                    </ha-icon>

                    <!-- Info block -->
                    <div class="option-info">
                        <div class="option-title-row">
                            <span class="option-title">${c}</span>
                            ${e.icon?n`<span class="layer-badge">ICON</span>`:""}
                            ${e.tap_action?n`<span class="layer-badge">TAP</span>`:""}
                            ${e.hold_action||e.double_tap_action?n`<span class="layer-badge">ACT</span>`:""}
                        </div>
                        ${d?n`<div class="option-details">${e.value}</div>`:""}
                    </div>

                    <!-- Action buttons -->
                    <div class="option-actions">
                        ${i?n`
                            <ha-icon-button
                                @click=${s=>{s.stopPropagation(),this._removeOption(t)}}
                                .label=${"Delete"}
                                .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                            </ha-icon-button>`:""}
                    </div>

                    <!-- Expand chevron -->
                    <ha-icon
                        class="expand-icon ${a?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>
                </div>

                ${a?n`
                    <div class="option-body">
                        ${this._renderOptionBody(e,t,i)}
                    </div>`:""}
            </div>
        `}_renderOptionBody(e,t,i){return n`
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--ha-space-2)">
                    ${i?n`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Value (entity key, case-sensitive)"}
                            .selector=${{text:{}}}
                            .value=${e.value}
                            @value-changed=${a=>{a.detail.value&&a.detail.value!==e.value&&this._setOptionValueKey(t,a.detail.value)}}>
                        </ha-selector>`:n`
                        <div>
                            <div style="font-size:11px;color:var(--secondary-text-color);padding-bottom:2px">Entity value (read-only)</div>
                            <div style="font-size:13px;font-family:var(--lcars-font,'Antonio',sans-serif);letter-spacing:0.04em;color:var(--primary-color,#ff9900)">${e.value}</div>
                        </div>`}

                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Display Label"}
                        .helper=${"Override the visible name (leave blank to use value)"}
                        .selector=${{text:{}}}
                        .value=${e.label!==e.value&&e.label||""}
                        @value-changed=${a=>this._setOptionField(t,"label",a.detail.value||void 0)}>
                    </ha-selector>
                </div>

                <ha-selector
                    .hass=${this.hass}
                    .label=${"Icon (optional, e.g. mdi:home)"}
                    .selector=${{icon:{}}}
                    .value=${e.icon||""}
                    @value-changed=${a=>this._setOptionField(t,"icon",a.detail.value||void 0)}>
                </ha-selector>

                <div style="font-size:12px;color:var(--secondary-text-color);margin-top:2px">
                    <strong>Per-option actions</strong>: override card-level actions for this option only.
                    Leave as “None” to fall back to the card-level setting.
                </div>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Tap action (this option only)"}
                    .selector=${{ui_action:{}}}
                    .value=${e.tap_action||{action:"none"}}
                    @value-changed=${a=>{const o=a.detail.value;this._setOptionField(t,"tap_action",!o||o.action==="none"?void 0:o)}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Hold action (this option only)"}
                    .selector=${{ui_action:{}}}
                    .value=${e.hold_action||{action:"none"}}
                    @value-changed=${a=>{const o=a.detail.value;this._setOptionField(t,"hold_action",!o||o.action==="none"?void 0:o)}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Double-tap action (this option only)"}
                    .selector=${{ui_action:{}}}
                    .value=${e.double_tap_action||{action:"none"}}
                    @value-changed=${a=>{const o=a.detail.value;this._setOptionField(t,"double_tap_action",!o||o.action==="none"?void 0:o)}}>
                </ha-selector>
        `}_renderAddRow(e){return e?n`
            <div class="add-option-row">
                <ha-input
                    label="New option value"
                    .value=${this._addOptionValue}
                    @input=${t=>{this._addOptionValue=t.target.value}}
                    @keydown=${t=>{t.key==="Enter"&&this._addManualOption(this._addOptionValue)}}>
                </ha-input>
                <ha-icon-button
                    .label=${"Add option"}
                    .path=${"M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z"}
                    @click=${()=>this._addManualOption(this._addOptionValue)}>
                </ha-icon-button>
            </div>
        `:n`
                <ha-button style="margin-top:var(--ha-space-2);width:100%" @click=${()=>this._syncFromEntity()}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Switch to Manual mode to add / edit options
                </ha-button>`}_onDragStart(e,t){this._dragIndex=t,e.dataTransfer.effectAllowed="move",e.dataTransfer.setData("text/plain",String(t)),this.requestUpdate()}_onListDrop(){this._dragIndex>=0&&this._dragOverIndex>=0&&this._dragIndex!==this._dragOverIndex&&this._moveOption(this._dragIndex,this._dragOverIndex),this._dragIndex=-1,this._dragOverIndex=-1,this.requestUpdate()}_renderActionsTab(){return n`
            ${f({header:"How actions work",id:"select-menu-actions",body:n`
                    <p>A tap uses the option's own action first, then the Tap Action below, then selects the option.</p>
                    <ol>
                        <li><strong>Per-option tap action</strong> (Options tab) wins, for that option only.</li>
                        <li><strong>Tap Action</strong> (below) applies to every option without its own.</li>
                        <li>Otherwise the tap selects the option (<code>select_option</code> / <code>input_select.select_option</code>).</li>
                    </ol>
                    <lcards-message type="info">
                        <strong>Hold</strong> and <strong>Double-Tap</strong> do nothing unless set here (for all options)
                        or per option; they don't fall back to the tap action.
                    </lcards-message>
                `})}

            <lcards-form-section
                header="Tap Action"
                description="Override the built-in select_option call for ALL options. Per-option tap actions (Options tab) take priority."
                icon="mdi:gesture-tap"
                ?expanded=${false}
                outlined>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Tap action (all options)"}
                    .helper=${"Overrides the default select_option call. Leave blank for default behavior."}
                    .selector=${{ui_action:{}}}
                    .value=${this.config?.tap_action||{action:"none"}}
                    @value-changed=${e=>{const t=e.detail.value;this._setConfigValue("tap_action",!t||t.action==="none"?void 0:t)}}>
                </ha-selector>
            </lcards-form-section>

            <lcards-form-section
                header="Hold Action"
                description="Long-press on any option button. Per-option (Options tab) overrides this."
                icon="mdi:gesture-tap-button"
                ?expanded=${false}
                outlined>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Hold action"}
                    .selector=${{ui_action:{}}}
                    .value=${this.config?.hold_action||{action:"none"}}
                    @value-changed=${e=>{const t=e.detail.value;this._setConfigValue("hold_action",!t||t.action==="none"?void 0:t)}}>
                </ha-selector>
            </lcards-form-section>

            <lcards-form-section
                header="Double-Tap Action"
                description="Double-tap on any option button. Per-option (Options tab) overrides this."
                icon="mdi:gesture-double-tap"
                ?expanded=${false}
                outlined>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Double-tap action"}
                    .selector=${{ui_action:{}}}
                    .value=${this.config?.double_tap_action||{action:"none"}}
                    @value-changed=${e=>{const t=e.detail.value;this._setConfigValue("double_tap_action",!t||t.action==="none"?void 0:t)}}>
                </ha-selector>
            </lcards-form-section>
        `}_requestConfirm(e){this._confirmAction=e,this.requestUpdate()}_cancelConfirm(){this._confirmAction=null,this.requestUpdate()}_executeConfirmedAction(){const e=this._confirmAction;this._confirmAction=null,this.requestUpdate(),e==="switch-to-entity"?this._clearExplicitOptions():e==="switch-to-manual"?this._syncFromEntity():e==="sync-from-entity"&&this._syncFromEntity()}_renderConfirmDialog(){if(!this._confirmAction)return"";const e={"switch-to-entity":{title:"Switch to Entity-linked?",body:"This will remove all stored option overrides. Options will be read live from the entity. This cannot be undone."},"switch-to-manual":{title:"Switch to Manual / Overrides?",body:"This will copy the current entity options into your config so you can reorder, rename, or add options. The entity will no longer be the live source."},"sync-from-entity":{title:"Reset options from entity?",body:"This will replace your stored options with the current entity options, preserving existing labels, icons, and actions for matching values. Values not in the entity will be removed."}},{title:t,body:i}=e[this._confirmAction]||{title:"Confirm",body:"Are you sure?"};return n`
            <ha-dialog open .headerTitle=${t} @closed=${a=>{a.stopPropagation(),a.target===a.currentTarget&&this._cancelConfirm()}}>
                <p style="margin:0;line-height:1.6">${i}</p>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" variant="neutral" autofocus @click=${()=>this._cancelConfirm()}>Cancel</ha-button>
                    <ha-button slot="primaryAction" variant="danger" @click=${()=>this._executeConfirmedAction()}>Confirm</ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_openButtonTemplateEditor(){if(!customElements.get("hui-card-element-editor")){m.warn("[LCARdSSelectMenuEditor] hui-card-element-editor not available");return}this._buttonTemplateDialogRef&&(this._buttonTemplateDialogRef.remove(),this._buttonTemplateDialogRef=null);const e=this.config?.button_template||{},t=JSON.parse(JSON.stringify({...e,type:"custom:lcards-button"})),i=document.createElement("ha-dialog");i.headerTitle="Button Style Template",i.setAttribute("prevent-scrim-close",""),this._buttonTemplateDialogRef=i;const a=document.createElement("div");a.style.cssText="padding:var(--ha-space-4);min-height:300px;min-width:min(480px,90vw);box-sizing:border-box";const o=document.createElement("hui-card-element-editor");o.hass=this.hass,o.lovelace=this._getButtonTemplateLovelace(),o.value=t;let l=t;o.addEventListener("config-changed",s=>{s.detail?.config&&typeof s.detail.config=="object"&&s.detail.config.type&&(l=s.detail.config)}),o.addEventListener("value-changed",s=>{s.detail?.value&&typeof s.detail.value=="object"&&s.detail.value.type&&(l=s.detail.value)}),a.appendChild(o),i.appendChild(a);const d=document.createElement("ha-button");d.setAttribute("appearance","plain"),d.setAttribute("variant","neutral"),d.textContent="Cancel",d.addEventListener("click",()=>{i.open=false});const c=document.createElement("ha-button");c.setAttribute("variant","brand"),c.textContent="Save",c.addEventListener("click",()=>{l?.type&&this._updateConfig({button_template:this._sanitizeButtonTemplate(l)}),i.open=false}),i.appendChild($({secondary:[d],primary:[c]})),x(i,()=>{i.remove(),this._buttonTemplateDialogRef===i&&(this._buttonTemplateDialogRef=null)}),w(i,this),setTimeout(()=>{i.open=true},10)}_getButtonTemplateLovelace(){let e=this.lovelace?.config||this.lovelace||{};return e.views||(e={...e,views:[]}),e.views.length===0&&(e={...e,views:[{title:"Home",path:"home",cards:[]}]}),e}_sanitizeButtonTemplate(e){if(!e||typeof e!="object")return e;const t=new Set(["type","entity","icon","show_icon","preset","tap_action","hold_action","double_tap_action","id","tags"]),i=Object.fromEntries(Object.entries(e).filter(([a])=>!t.has(a)));if(i.text!=null){const{content:a,...o}=i.text?.label||{},l={...i.text,...Object.keys(o).length?{label:o}:{}};Object.keys(o).length||delete l.label,Object.keys(l).length?i.text=l:delete i.text}return i}};h(g,"LCARdSSelectMenuEditor");let u=g;customElements.get("lcards-select-menu-editor")||customElements.define("lcards-select-menu-editor",u);export{u as LCARdSSelectMenuEditor};
//# sourceMappingURL=lcards-select-menu-editor-jFdBxfIc.js.map
