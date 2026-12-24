var _=Object.defineProperty;var c=(b,e)=>_(b,"name",{value:e,configurable:true});import{g as y,l as f,b as n,q as $,h as w,o as x,m as O}from"./lcards-main-DwGTr9sB.js";import{a as C,L as h}from"./LCARdSBaseEditor-DTEv-Ma0.js";import{r as v}from"./lcards-sound-source-selector-C3vtF4OW.js";import"./lcards-form-section-BuyXo6GG.js";import{e as k,r as T}from"./layout-entrance-settings-CELU-JUE.js";const m=class m2 extends C{static get properties(){return{...super.properties,_expandedOption:{type:String,state:true},_confirmAction:{type:Object,state:true}}}static get styles(){return[super.styles,k,y`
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
                /* the grip takes the touch instead of scrolling the editor */
                .drag-handle { touch-action: none; }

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
                    font-weight: var(--ha-font-weight-medium);
                    font-size: var(--ha-font-size-xl);
                }

                .option-details {
                    font-size: var(--ha-font-size-s);
                    color: var(--secondary-text-color);
                    font-family: monospace;
                }

                .option-actions {
                    display: flex;
                    gap: var(--ha-space-1);
                }

                .layer-badge {
                    font-size: var(--ha-font-size-s);
                    padding: 2px var(--ha-space-2);
                    background: var(--primary-color);
                    color: var(--text-primary-color);
                    border-radius: var(--ha-border-radius-lg);
                    font-weight: var(--ha-font-weight-medium);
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
                    font-size: var(--ha-font-size-s);
                    margin-bottom: var(--ha-space-2);
                }
            `]}constructor(){super(),this.cardType="select-menu",this._expandedOption=null,this._addOptionValue="",this._confirmAction=null,this._buttonTemplateDialogRef=null,f.debug("[LCARdSSelectMenuEditor] Initialized")}_getPresetOptions(){const t=window.lcards?.core?.stylePresetManager?.getAvailablePresets?.("button")||[];return[{value:"",label:"(None)"},...t.map(a=>({value:a,label:a.replace(/-/g," ").replace(/\b\w/g,i=>i.toUpperCase())}))]}_getWorkingOptionsList(){const e=this.config?.options,t=this.config?.entity,a=t&&this.hass?this.hass.states[t]?.attributes?.options||[]:[];return e?Array.isArray(e)?e.map(i=>({...i,value:i.value,label:i.label??i.value,icon:i.icon??null,tap_action:i.tap_action??null,hold_action:i.hold_action??null,double_tap_action:i.double_tap_action??null})):a.map(i=>{const o=e[i]||{};return{...o,value:i,label:o.label??i,icon:o.icon??null,tap_action:o.tap_action??null,hold_action:o.hold_action??null,double_tap_action:o.double_tap_action??null}}):a.map(i=>({value:i,label:i,icon:null,tap_action:null,hold_action:null,double_tap_action:null}))}_hasExplicitOptions(){return!!this.config?.options}_hasEntityOptionMismatch(){const e=this.config?.entity;if(!e||!this.hass||!this._hasExplicitOptions())return false;const t=new Set(this.hass.states[e]?.attributes?.options||[]),a=new Set(this._getWorkingOptionsList().map(i=>i.value));return[...t].some(i=>!a.has(i))||[...a].some(i=>!t.has(i))}_syncFromEntity(){const e=this.config?.entity,t=this.hass?.states[e]?.attributes?.options||[],a=Object.fromEntries(this._getWorkingOptionsList().map(o=>[o.value,o])),i=t.map(o=>this._minimal({...a[o]||{},value:o}));this._updateConfig({options:i})}_setOptionField(e,t,a){const i=this._getWorkingOptionsList().map(s=>this._minimal(s)),o={...i[e]};a==null||a===""?delete o[t]:o[t]=a,i[e]=this._minimal(o),this._updateConfig({options:i})}_minimal(e){const{value:t,label:a,icon:i,tap_action:o,hold_action:s,double_tap_action:l,...p}=e,r={value:t};for(const[u,d]of Object.entries(p))d!=null&&(r[u]=d);return e.label&&e.label!==e.value&&(r.label=e.label),e.icon&&(r.icon=e.icon),e.tap_action&&(r.tap_action=e.tap_action),e.hold_action&&(r.hold_action=e.hold_action),e.double_tap_action&&(r.double_tap_action=e.double_tap_action),r}_moveOption(e,t){if(e===t)return;const a=this._getWorkingOptionsList().map(o=>this._minimal(o)),[i]=a.splice(e,1);a.splice(t,0,i),this._updateConfig({options:a})}_removeOption(e){const t=this._getWorkingOptionsList().map(a=>this._minimal(a));t.splice(e,1),this._updateConfig({options:t.length?t:void 0})}_addManualOption(e){if(!e?.trim())return;const t=this._getWorkingOptionsList().map(a=>this._minimal(a));t.find(a=>a.value===e)||(t.push({value:e.trim()}),this._updateConfig({options:t}),this._addOptionValue="",this.requestUpdate())}_clearExplicitOptions(){const e={...this.config};delete e.options,this._replaceConfig(e)}_setOptionValueKey(e,t){const a=this._getWorkingOptionsList().map(i=>this._minimal(i));a[e]=this._minimal({...a[e],value:t}),this._updateConfig({options:a}),this._expandedOption=t,this.requestUpdate()}_getTabDefinitions(){return[{label:"Config",content:c(()=>this._renderConfigTab(),"content")},{label:"Grid",content:c(()=>this._renderGridTab(),"content")},{label:"Style",content:c(()=>this._renderStyleTab(),"content")},{label:"Options",content:c(()=>this._renderOptionsTab(),"content")},{label:"Actions",content:c(()=>this._renderActionsTab(),"content")},...this._getUtilityTabs()]}_renderConfigTab(){return n`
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
                ${h.renderField(this,"id",{label:"Card ID",helper:"Unique identifier for rules engine targeting"})}
                ${h.renderField(this,"tags",{label:"Tags",helper:"Tags for rules engine categorization"})}
            </lcards-form-section>

            <lcards-form-section
                header="Card Dimensions"
                description="Override height/width: most layouts size automatically"
                icon="mdi:resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--ha-space-2)">
                    ${h.renderField(this,"height")}
                    ${h.renderField(this,"width")}
                    ${h.renderField(this,"min_height")}
                    ${h.renderField(this,"min_width")}
                    ${h.renderField(this,"max_height")}
                    ${h.renderField(this,"max_width")}
                    ${h.renderField(this,"overflow")}
                    ${h.renderField(this,"z_index")}
                    ${h.renderField(this,"overflow_x")}
                    ${h.renderField(this,"overflow_y")}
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

                ${v({header:"What the template covers",body:this._templateGuide()})}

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
        `}_templateKeepsPreset(){return false}_templateGuide(){return n`
                        <ul>
                            <li><strong>style</strong>: fill, border and radius per state (<code>active</code> is the selected option, <code>inactive</code> the others, plus <code>hover</code> and <code>pressed</code>).</li>
                            <li><strong>text.default</strong>: font size, weight, transform and letter-spacing for all text.</li>
                            <li><strong>text.label</strong>: the style of each option's label (its text always comes from the option).</li>
                            <li><strong>min_height</strong> / <strong>padding</strong>: button size.</li>
                            <li><strong>animations</strong>: entrance and exit effects.</li>
                        </ul>
                        <p>The preset is on the Config tab; each option's label, icon and actions are on the Options tab, never in the template.</p>
                    `}_renderGridTab(){const e=this.config?.grid||{};return n`
            <lcards-form-section
                header="Layout"
                description="Columns and row height"
                icon="mdi:view-grid-outline"
                ?expanded=${true}
                outlined>

                <lcards-message type="info">${this._gridDefaultsNote()}</lcards-message>

                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2);margin-top:var(--ha-space-2)">
                    ${this._pathApplies("grid.columns")?n`<ha-selector
                        .required=${false}
                        .hass=${this.hass}
                        .label=${"Columns"}
                        .helper=${"Number (e.g. 3) or CSS (e.g. repeat(auto-fill, 100px))"}
                        .selector=${{text:{}}}
                        .value=${e.columns!==void 0?String(e.columns):""}
                        @value-changed=${t=>{const a=t.detail.value,i=Number(a);this._setConfigValue("grid.columns",a?isNaN(i)?a:i:void 0)}}>
                    </ha-selector>`:""}
                    <ha-selector
                        .required=${false}
                        .hass=${this.hass}
                        .label=${"Row Height"}
                        .helper=${"e.g. 56px or minmax(40px,auto). Default: 56px"}
                        .selector=${{text:{}}}
                        .value=${e["grid-auto-rows"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.grid-auto-rows",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .required=${false}
                        .hass=${this.hass}
                        .label=${"Rows"}
                        .helper=${"Number of rows (e.g. 2) or CSS grid-template-rows. Blank: as many as the options need"}
                        .selector=${{text:{}}}
                        .value=${e.rows!==void 0?String(e.rows):""}
                        @value-changed=${t=>{const a=t.detail.value,i=Number(a);this._setConfigValue("grid.rows",a?isNaN(i)?a:i:void 0)}}>
                    </ha-selector>
                </div>
            </lcards-form-section>

            <lcards-form-section
                header="Spacing"
                description="Gaps between option buttons"
                icon="mdi:arrow-expand-all"
                ?expanded=${true}
                outlined>
                <div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:var(--ha-space-2)">
                    <ha-selector
                        .required=${false}
                        .hass=${this.hass}
                        .label=${"Gap (all)"}
                        .helper=${"e.g. 4px. Overridden by row/col gap below."}
                        .selector=${{text:{}}}
                        .value=${e.gap||""}
                        @value-changed=${t=>this._setConfigValue("grid.gap",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .required=${false}
                        .hass=${this.hass}
                        .label=${"Row Gap"}
                        .selector=${{text:{}}}
                        .value=${e["row-gap"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.row-gap",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .required=${false}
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
                        .required=${false}
                        .hass=${this.hass}
                        .label=${"grid-template-columns (overrides Columns)"}
                        .helper=${"Full CSS e.g. 60px 1fr 60px"}
                        .selector=${{text:{}}}
                        .value=${e["grid-template-columns"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.grid-template-columns",t.detail.value||void 0)}>
                    </ha-selector>
                    <ha-selector
                        .required=${false}
                        .hass=${this.hass}
                        .label=${"grid-auto-flow"}
                        .selector=${{select:{mode:"dropdown",options:[{value:"",label:"row (default)"},{value:"column",label:"column"},{value:"dense",label:"dense"},{value:"row dense",label:"row dense"},{value:"column dense",label:"column dense"}]}}}
                        .value=${e["grid-auto-flow"]||""}
                        @value-changed=${t=>this._setConfigValue("grid.grid-auto-flow",t.detail.value||void 0)}>
                    </ha-selector>
                    <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                        <ha-selector
                        .required=${false}
                            .hass=${this.hass}
                            .label=${"justify-items"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"",label:"(default)"},{value:"start",label:"start"},{value:"end",label:"end"},{value:"center",label:"center"},{value:"stretch",label:"stretch"}]}}}
                            .value=${e["justify-items"]||""}
                            @value-changed=${t=>this._setConfigValue("grid.justify-items",t.detail.value||void 0)}>
                        </ha-selector>
                        <ha-selector
                        .required=${false}
                            .hass=${this.hass}
                            .label=${"align-items"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"",label:"(default)"},{value:"start",label:"start"},{value:"end",label:"end"},{value:"center",label:"center"},{value:"stretch",label:"stretch"}]}}}
                            .value=${e["align-items"]||""}
                            @value-changed=${t=>this._setConfigValue("grid.align-items",t.detail.value||void 0)}>
                        </ha-selector>
                    </div>
                </div>
            </lcards-form-section>

            ${this._renderEntranceSection()}
        `}_gridDefaultsNote(){return"Defaults: 1 column, 56 px row height, matching a standard Home Assistant button card row. Increase columns to show options side-by-side."}_renderEntranceSection(){return T({layout:{entrance:this.config?.entrance},hass:this.hass,areas:[],headerLevel:"4",onChange:c(e=>this._setConfigExact("entrance",e),"onChange"),onOrderChange:c(()=>{},"onOrderChange"),onPlay:c(()=>this._previewCard()?.playEntrance?.(),"onPlay")})}_previewCard(){let e=this;for(;e&&e.localName!=="hui-dialog-edit-card";)e=e.parentNode||e.host||e.getRootNode?.()?.host;const t=this.config?.type?.replace(/^custom:/,""),a=c(i=>{if(!i||!t)return null;const o=i.querySelector(t);if(o)return o;for(const s of i.querySelectorAll("*")){const l=s.shadowRoot&&a(s.shadowRoot);if(l)return l}return null},"find");return e?a(e.shadowRoot??e):null}_renderOptionsTab(){const e=!!this.config?.entity,t=this._hasExplicitOptions(),a=this._hasEntityOptionMismatch(),i=this._getWorkingOptionsList();return n`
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
                    ${a?n`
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
                        Entity: ${e?this.config.entity:n`<em>none (manual-only)</em>`}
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
                description="${i.length} option${i.length!==1?"s":""}"
                icon="mdi:format-list-bulleted"
                ?expanded=${true}
                outlined>

                ${i.length===0?n`
                    <lcards-message type="info">
                        No options yet.
                        ${e&&!t?"Waiting for entity to load, or switch to Manual mode.":e?'Click "Sync from entity" above to populate.':"Add options below."}
                    </lcards-message>`:""}

                <!-- Home Assistant's sortable (mouse and touch): drag by the grip only, so
                     a click on the row still opens it. In entity-linked mode a move saves
                     the new order as the card's own list (as the old drag did). -->
                <ha-sortable handle-selector=".drag-handle" draggable-selector=".option-row"
                    @item-moved=${o=>this._moveOption(o.detail.oldIndex,o.detail.newIndex)}>
                    <div class="options-list">
                        ${$(i,o=>o.value,(o,s)=>this._renderOptionRow(o,s,t))}
                    </div>
                </ha-sortable>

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
                    @change=${a=>a.target.checked?this._removeConfigPath("glide_changes"):this._setConfigValue("glide_changes",false)}>
                    Glide moved options
                </ha-switch>
                ${e!==false?n`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{mode:"box",min:50,max:5e3,step:50,unit_of_measurement:"ms"}}}
                        .label=${"Duration"}
                        .value=${t.duration??350}
                        @value-changed=${a=>this._setGlideDuration(a.detail.value)}>
                    </ha-selector>
                `:""}
            </lcards-form-section>
        `}_setGlideDuration(e){const t=this.config?.glide_changes,a=t&&typeof t=="object";!a&&(e==null||e===350)||this._setConfigValue("glide_changes",{...a?t:{},duration:e})}_renderOptionRow(e,t,a){const i=this._expandedOption===e.value,o=e.label&&e.label!==e.value,s=o?e.label:e.value;return n`
            <div class="option-row">

                <div class="option-header"
                     @click=${()=>{this._expandedOption=i?null:e.value,this.requestUpdate()}}>

                    <!-- Drag handle -->
                    <ha-icon
                        class="drag-handle"
                        icon="mdi:drag"
                        @click=${l=>l.stopPropagation()}>
                    </ha-icon>

                    <!-- Option icon -->
                    <ha-icon
                        class="option-icon"
                        icon=${e.icon||"mdi:circle-small"}>
                    </ha-icon>

                    <!-- Info block -->
                    <div class="option-info">
                        <div class="option-title-row">
                            <span class="option-title">${s}</span>
                            ${e.icon?n`<span class="layer-badge">ICON</span>`:""}
                            ${e.tap_action?n`<span class="layer-badge">TAP</span>`:""}
                            ${e.hold_action||e.double_tap_action?n`<span class="layer-badge">ACT</span>`:""}
                        </div>
                        ${o?n`<div class="option-details">${e.value}</div>`:""}
                    </div>

                    <!-- Action buttons -->
                    <div class="option-actions">
                        ${a?n`
                            <ha-icon-button
                                @click=${l=>{l.stopPropagation(),this._removeOption(t)}}
                                .label=${"Delete"}
                                .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                            </ha-icon-button>`:""}
                    </div>

                    <!-- Expand chevron -->
                    <ha-icon
                        class="expand-icon ${i?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>
                </div>

                ${i?n`
                    <div class="option-body">
                        ${this._renderOptionBody(e,t,a)}
                    </div>`:""}
            </div>
        `}_renderOptionBody(e,t,a){return n`
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--ha-space-2)">
                    ${a?n`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Value (entity key, case-sensitive)"}
                            .selector=${{text:{}}}
                            .value=${e.value}
                            @value-changed=${i=>{i.detail.value&&i.detail.value!==e.value&&this._setOptionValueKey(t,i.detail.value)}}>
                        </ha-selector>`:n`
                        <div>
                            <div style="font-size:var(--ha-font-size-s);color:var(--secondary-text-color);padding-bottom:2px">Entity value (read-only)</div>
                            <div style="font-size:var(--ha-font-size-m);font-family:var(--lcars-font,'Antonio',sans-serif);letter-spacing:0.04em;color:var(--primary-color,#ff9900)">${e.value}</div>
                        </div>`}

                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Display Label"}
                        .helper=${"Override the visible name (leave blank to use value)"}
                        .selector=${{text:{}}}
                        .value=${e.label!==e.value&&e.label||""}
                        @value-changed=${i=>this._setOptionField(t,"label",i.detail.value||void 0)}>
                    </ha-selector>
                </div>

                <ha-selector
                    .hass=${this.hass}
                    .label=${"Icon (optional, e.g. mdi:home)"}
                    .selector=${{icon:{}}}
                    .value=${e.icon||""}
                    @value-changed=${i=>this._setOptionField(t,"icon",i.detail.value||void 0)}>
                </ha-selector>

                <div style="font-size:var(--ha-font-size-s);color:var(--secondary-text-color);margin-top:2px">
                    <strong>Per-option actions</strong>: override card-level actions for this option only.
                    Leave as “None” to fall back to the card-level setting.
                </div>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Tap action (this option only)"}
                    .selector=${{ui_action:{}}}
                    .value=${e.tap_action||{action:"none"}}
                    @value-changed=${i=>{const o=i.detail.value;this._setOptionField(t,"tap_action",!o||o.action==="none"?void 0:o)}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Hold action (this option only)"}
                    .selector=${{ui_action:{}}}
                    .value=${e.hold_action||{action:"none"}}
                    @value-changed=${i=>{const o=i.detail.value;this._setOptionField(t,"hold_action",!o||o.action==="none"?void 0:o)}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Double-tap action (this option only)"}
                    .selector=${{ui_action:{}}}
                    .value=${e.double_tap_action||{action:"none"}}
                    @value-changed=${i=>{const o=i.detail.value;this._setOptionField(t,"double_tap_action",!o||o.action==="none"?void 0:o)}}>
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
                </ha-button>`}_renderActionsTab(){return n`
            ${v({header:"How actions work",id:"select-menu-actions",body:n`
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
        `}_requestConfirm(e){this._confirmAction=e,this.requestUpdate()}_cancelConfirm(){this._confirmAction=null,this.requestUpdate()}_executeConfirmedAction(){const e=this._confirmAction;this._confirmAction=null,this.requestUpdate(),e==="switch-to-entity"?this._clearExplicitOptions():e==="switch-to-manual"?this._syncFromEntity():e==="sync-from-entity"&&this._syncFromEntity()}_renderConfirmDialog(){if(!this._confirmAction)return"";const e={"switch-to-entity":{title:"Switch to Entity-linked?",body:"This will remove all stored option overrides. Options will be read live from the entity. This cannot be undone."},"switch-to-manual":{title:"Switch to Manual / Overrides?",body:"This will copy the current entity options into your config so you can reorder, rename, or add options. The entity will no longer be the live source."},"sync-from-entity":{title:"Reset options from entity?",body:"This will replace your stored options with the current entity options, preserving existing labels, icons, and actions for matching values. Values not in the entity will be removed."}},{title:t,body:a}=e[this._confirmAction]||{title:"Confirm",body:"Are you sure?"};return n`
            <ha-dialog open .headerTitle=${t} @closed=${i=>{i.stopPropagation(),i.target===i.currentTarget&&this._cancelConfirm()}}>
                <p style="margin:0;line-height:1.6">${a}</p>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" variant="neutral" autofocus @click=${()=>this._cancelConfirm()}>Cancel</ha-button>
                    <ha-button slot="primaryAction" variant="danger" @click=${()=>this._executeConfirmedAction()}>Confirm</ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_openButtonTemplateEditor(){this._openButtonEditorDialog({title:"Button Style Template",value:this.config?.button_template||{},onSave:c(e=>this._updateConfig({button_template:this._sanitizeButtonTemplate(e)}),"onSave")})}_openButtonEditorDialog({title:e,value:t,onSave:a}){if(!customElements.get("hui-card-element-editor")){f.warn("[LCARdSSelectMenuEditor] hui-card-element-editor not available");return}this._buttonTemplateDialogRef&&(this._buttonTemplateDialogRef.remove(),this._buttonTemplateDialogRef=null);const i=JSON.parse(JSON.stringify({...t,type:"custom:lcards-button"})),o=document.createElement("ha-dialog");o.headerTitle=e,o.setAttribute("prevent-scrim-close",""),this._buttonTemplateDialogRef=o;const s=document.createElement("div");s.style.cssText="padding:var(--ha-space-4);min-height:300px;min-width:min(480px,90vw);box-sizing:border-box";const l=document.createElement("hui-card-element-editor");l.hass=this.hass,l.lovelace=this._getButtonTemplateLovelace(),l.value=i;let p=i;l.addEventListener("config-changed",d=>{d.detail?.config&&typeof d.detail.config=="object"&&d.detail.config.type&&(p=d.detail.config)}),l.addEventListener("value-changed",d=>{d.detail?.value&&typeof d.detail.value=="object"&&d.detail.value.type&&(p=d.detail.value)}),s.appendChild(l),o.appendChild(s);const r=document.createElement("ha-button");r.setAttribute("appearance","plain"),r.setAttribute("variant","neutral"),r.textContent="Cancel",r.addEventListener("click",()=>{o.open=false});const u=document.createElement("ha-button");u.setAttribute("variant","brand"),u.textContent="Save",u.addEventListener("click",()=>{p?.type&&a(p),o.open=false}),o.appendChild(w({secondary:[r],primary:[u]})),x(o,()=>{o.remove(),this._buttonTemplateDialogRef===o&&(this._buttonTemplateDialogRef=null)}),O(o,this),setTimeout(()=>{o.open=true},10)}_getButtonTemplateLovelace(){let e=this.lovelace?.config||this.lovelace||{};return e.views||(e={...e,views:[]}),e.views.length===0&&(e={...e,views:[{title:"Home",path:"home",cards:[]}]}),e}_sanitizeButtonTemplate(e){if(!e||typeof e!="object")return e;const t=new Set(["type","entity","icon","show_icon","preset","tap_action","hold_action","double_tap_action","id","tags"]);this._templateKeepsPreset()&&t.delete("preset");const a=Object.fromEntries(Object.entries(e).filter(([i])=>!t.has(i)));if(a.text!=null){const{content:i,...o}=a.text?.label||{},s={...a.text,...Object.keys(o).length?{label:o}:{}};Object.keys(o).length||delete s.label,Object.keys(s).length?a.text=s:delete a.text}return a}};c(m,"LCARdSSelectMenuEditor");let g=m;customElements.get("lcards-select-menu-editor")||customElements.define("lcards-select-menu-editor",g);export{g as LCARdSSelectMenuEditor};
//# sourceMappingURL=lcards-select-menu-editor-IdylJnpC.js.map
