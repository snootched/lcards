var cs=Object.defineProperty;var c=(r,e)=>cs(r,"name",{value:e,configurable:true});import{i as S,cp as ds,A as m,cq as hs,b as o,g as k,l as v,x as U,M as us,r as ps,h as Yt,o as Jt,m as Gt,as as fs,at as Aa,cr as $e,cs as ct,y as L,bS as dt,ct as ms,cu as Zt,cv as gs,cw as vs,cx as bs,cy as te,aG as K,cz as ht,cA as ys,cB as _s,cC as $s,aI as ws,cD as J,cE as Ta,cF as xs,cG as ks,ad as W,ab as Z,cH as Cs,cI as Oa,t as ut,cJ as Ea,cK as Ss,cL as As,c5 as za,cM as Xt,cN as je,cO as Ts,cP as Os,cQ as ja,s as Es,bN as Ma,bR as Pa,cR as Da,cS as Qt,cT as zs,cU as js}from"./lcards-main-DwGTr9sB.js";import{e as we,s as Ms,m as M,C as Ps,r as Ds}from"./lcards-sound-source-selector-C3vtF4OW.js";import{c as V,y as oe,M as Ns,D as Is,V as Rs,E as Ce,a as Fs,v as Bs,h as Ls,p as Vs,b as Us,k as Ks,d as Ws,e as Hs,f as qs,s as ea,g as Ys,i as Js}from"./lcards-yaml-editor-I_tgmrOx.js";import{a as Na,w as Gs}from"./lcards-color-picker-C8Olu9zP.js";import"./lcards-form-section-BuyXo6GG.js";var ta;(function(r){r.language="language",r.system="system",r.comma_decimal="comma_decimal",r.decimal_comma="decimal_comma",r.space_comma="space_comma",r.none="none"})(ta||(ta={}));var aa;(function(r){r.language="language",r.system="system",r.am_pm="12",r.twenty_four="24"})(aa||(aa={}));var sa;(function(r){r.local="local",r.server="server"})(sa||(sa={}));var ia;(function(r){r.language="language",r.system="system",r.DMY="DMY",r.MDY="MDY",r.YMD="YMD"})(ia||(ia={}));var ra;(function(r){r.language="language",r.monday="monday",r.tuesday="tuesday",r.wednesday="wednesday",r.thursday="thursday",r.friday="friday",r.saturday="saturday",r.sunday="sunday"})(ra||(ra={}));const ne=c((r,e,t,a)=>{a=a||{},t=t??{};const s=new Event(e,{bubbles:a.bubbles===void 0?true:a.bubbles,cancelable:!!a.cancelable,composed:a.composed===void 0?true:a.composed});return s.detail=t,r.dispatchEvent(s),s},"fireEvent");function Ia(r,e){if(!e||!r?.states?.[e])return[];const t=Object.keys(r.states[e].attributes||{}).sort(),a=[];for(const s of t)a.push({value:s,label:s}),s==="brightness"&&a.push({value:"brightness_pct",label:"brightness_pct  (auto 0–100%)"});return a}c(Ia,"getAttributeOptions");const Zs={entity:"On the entity",device:"On the entity's device",area:"On the entity's area"},bt=class bt2 extends S{static get properties(){return{hass:{attribute:false},entity:{type:String},_registry:{state:true}}}constructor(){super(),this.hass=null,this.entity="",this._registry=null,this._fetching=false}willUpdate(e){e.has("hass")&&this.hass&&!this._registry&&!this._fetching&&(this._fetching=true,ds(this.hass).then(t=>{this._registry=t,this._fetching=false}))}render(){if(!this.entity)return m;const e=hs(this.hass,this.entity);return e.length?o`
            <div class="title">Home Assistant labels</div>
            <ha-chip-set>
                ${e.map(({id:t,from:a})=>{const s=this._registry?.get(t),i=s?.name;return o`
                        <ha-assist-chip
                            .filled=${true}
                            .label=${i&&i!==t?`${i} · ${t}`:t}
                            title=${`${Zs[a]}. In rules: ha_label:${t}`}>
                            ${s?.icon?o`<ha-icon slot="icon" .icon=${s.icon}></ha-icon>`:m}
                        </ha-assist-chip>`})}
            </ha-chip-set>
            <div class="hint">Set in Home Assistant. Rules can target them with ha_label:&lt;id&gt;, beside the tags above.</div>
        `:o`<div class="hint">This entity has no labels in Home Assistant.</div>`}static get styles(){return k`
            :host {
                display: block;
                margin-top: var(--ha-space-2);
            }
            .title {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                margin-bottom: var(--ha-space-1);
            }
            .hint {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                margin-top: var(--ha-space-1);
            }
            ha-assist-chip {
                cursor: default;
            }
        `}};c(bt,"LCARdSHaLabels");let Me=bt;customElements.get("lcards-ha-labels")||customElements.define("lcards-ha-labels",Me);const Ra=k`
    /* List Container */
    .editor-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 12px;
    }

    /* List Item */
    .editor-item {
        background: var(--card-background-color);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-card-border-radius, 12px);
        overflow: hidden;
        transition: border-color 0.2s;
    }

    .editor-item:hover {
        border-color: var(--primary-color);
    }

    /* Item Header (clickable, expandable) */
    .editor-item-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        cursor: pointer;
        user-select: none;
        background: var(--secondary-background-color);
        transition: background 0.2s;
    }

    .editor-item-header:hover {
        background: var(--primary-background-color);
    }

    /* Drag Handle */
    .drag-handle {
        cursor: grab;
        color: var(--secondary-text-color);
        padding: 4px;
        margin-left: -4px;
        transition: color 0.2s;
    }

    .drag-handle:hover {
        color: var(--primary-text-color);
    }

    .drag-handle:active {
        cursor: grabbing;
    }

    /* Item Icon */
    .editor-item-icon {
        color: var(--primary-color);
        --mdc-icon-size: 24px;
    }

    /* Item Info */
    .editor-item-info {
        flex: 1;
        min-width: 0;
    }

    .editor-item-title {
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-l);
        color: var(--primary-text-color);
    }

    .editor-item-subtitle {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        font-family: monospace;
        margin-top: 4px;
    }

    /* Item Actions */
    .editor-item-actions {
        display: flex;
        gap: 4px;
    }

    .editor-item-actions ha-icon-button {
        --ha-icon-button-size: 36px;
        --mdc-icon-size: 20px;
    }

    /* Expand Icon */
    .expand-icon {
        transition: transform 0.2s;
    }

    .expand-icon.expanded {
        transform: rotate(180deg);
    }

    /* Item Content (collapsible) */
    .editor-item-content {
        padding: 16px;
        background: var(--primary-background-color);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
    }

    /* Dragging States */
    .editor-item.dragging {
        opacity: 0.5;
    }

    .editor-item.drag-over {
        border-top: 3px solid var(--primary-color);
    }

    /* Add Button */
    .add-button {
        width: 100%;
        margin-top: 8px;
    }

    /* Form Sections within Item Content */
    .editor-item-content .section {
        margin-bottom: 24px;
    }

    .editor-item-content .section:last-child {
        margin-bottom: 0;
    }

    .editor-item-content .section-header {
        font-size: var(--ha-font-size-l);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
        margin-bottom: 16px;
        padding-bottom: 8px;
        border-bottom: var(--ha-border-width-md) solid var(--primary-color);
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .editor-item-content .form-row {
        margin-bottom: 16px;
    }

    .editor-item-content .form-row:last-child {
        margin-bottom: 0;
    }

    /* Help Text */
    .help-text {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        margin-top: 6px;
        line-height: 1.4;
    }

    .help-icon {
        font-size: var(--ha-font-size-l);
        color: var(--secondary-text-color);
        cursor: help;
    }

    /* Toggle Row Pattern */
    .toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px;
        background: var(--secondary-background-color);
        border-radius: 6px;
        margin-bottom: 16px;
    }

    .toggle-label {
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-m);
        display: flex;
        align-items: center;
        gap: 8px;
    }

    /* Field Label */
    .field-label {
        display: block;
        margin-bottom: 8px;
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-m);
        color: var(--primary-text-color);
    }

    /* Warning Banner */
    .warning-banner {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 12px 16px;
        background: var(--warning-color);
        color: white;
        border-radius: 6px;
        margin-bottom: 16px;
        font-size: var(--ha-font-size-m);
        line-height: 1.4;
    }

    .warning-banner ha-icon {
        --mdc-icon-size: 20px;
        flex-shrink: 0;
    }
`,yt=class yt2 extends S{static get properties(){return{editor:{type:Object},basePath:{type:String},header:{type:String},description:{type:String},expanded:{type:Boolean},allowMatchLight:{type:Boolean},statesOnly:{type:Boolean},entityId:{type:String},suggestedStates:{type:Array},allowCustomStates:{type:Boolean},showPreview:{type:Boolean},valueKind:{type:String},variablePrefixes:{type:Array},_expandedStates:{attribute:false,state:true},_customStateInput:{type:String,state:true},_rangeOperator:{type:String,state:true},_rangeMin:{type:String,state:true},_rangeMax:{type:String,state:true},_guideExpanded:{type:Boolean,state:true}}}constructor(){super(),this.editor=null,this.basePath="",this.header="Colours",this.description="",this.expanded=false,this.allowMatchLight=false,this.statesOnly=false,this.entityId="",this.suggestedStates=["default","active","inactive","unavailable","zero","non_zero","hover","pressed"],this.allowCustomStates=true,this.showPreview=true,this.valueKind="color",this.variablePrefixes=["--lcards-","--lcars-","--cblcars-"],this._expandedStates=new Set,this._customStateInput="",this._rangeOperator="above",this._rangeMin="",this._rangeMax="",this._guideExpanded=false,v.debug("[ColorSectionV2] Initialized",{basePath:this.basePath,suggestedStates:this.suggestedStates})}static get styles(){return[Ra,k`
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

                /* Color preview bar */
                .color-preview-bar {
                    height: 6px;
                    width: 100%;
                    border-radius: 3px;
                    margin-top: 6px;
                    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.2);
                    transition: height 0.2s;
                }

                .editor-item-header:hover .color-preview-bar {
                    height: 8px;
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
                    flex-wrap: wrap;
                    gap: 8px;
                    align-items: center;
                    padding-top: 12px;
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                /* Action buttons - ensure visibility */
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

                /* Fix dropdown clipping from overflow:hidden */
                .editor-item-content {
                    position: relative;
                }

                .editor-item-content lcards-color-picker {
                    position: relative;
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
            `]}connectedCallback(){super.connectedCallback(),la(this)}updated(){la(this)}disconnectedCallback(){super.disconnectedCallback(),ei(this)}render(){if(!this.editor)return o`
                <ha-alert alert-type="error">
                    Color section v2 requires 'editor' property
                </ha-alert>
            `;const e=this.editor._getConfigValue(this.basePath);if(U(e))return this._renderFollows(this.basePath,e,this.header);const t=this._getCurrentStates(),a=Object.keys(t).length;return o`
            <lcards-form-section
                header="${this.header}"
                description="${this.description}"
                ?expanded=${this.expanded}
                icon=${this.valueKind==="number"?"mdi:numeric":"mdi:palette"}
                outlined>

                <!-- Existing States (List) -->
                ${a===0?this._renderEmptyState():o`
                    <div class="editor-list">
                        ${Object.entries(t).map(([s,i])=>this._renderColorStateItem(s,i))}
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
                    ${this._guideExpanded?o`
                    <div class="state-mapping-info-body">
                        <br>
                        Use custom state names (e.g., <code>heat</code>, <code>cool</code>, <code>playing</code>) for exact entity states, or use mapped states:<br>
                        • <strong>active</strong> → on, locked, open, home, playing, heating, cooling, etc.<br>
                        • <strong>inactive</strong> → off, paused, idle, stopped, unlocked, closed, etc.<br>
                        • <strong>unavailable</strong> → unavailable, unknown<br>
                        • <strong>default</strong> → fallback for all other states
                        ${this.statesOnly?"":o`<br><br>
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
                        ${this.valueKind==="number"?"":o`<br>
                        Interactive element states (if supported by card):<br>
                        • <strong>hover</strong> · <strong>pressed</strong>`}`}
                    </div>
                    `:""}
                </div>

                <!-- Add State Controls -->
                ${this._renderAddStateControls()}
            </lcards-form-section>
        `}_renderEmptyState(){return o`
            <div class="empty-state">
                <ha-icon icon=${this.valueKind==="number"?"mdi:numeric":"mdi:palette"}></ha-icon>
                <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">${this.valueKind==="number"?"No states yet":"No color states configured"}</div>
                <div style="font-size: var(--ha-font-size-m);">
                    Add a suggested state or create a custom state below
                </div>
            </div>
        `}_renderColorStateItem(e,t){const a=U(t),s=`${this.basePath}.${e}`;if(a&&(e.includes(".")||typeof this.editor._setConfigValue!="function"||typeof this.editor._removeConfigPath!="function"))return o`<div class="editor-item" data-state-follows=${e}>
                ${this._renderFollows(s,t,this._formatStateLabel(e),true)}
            </div>`;const i=a?t.map_range??{}:null,n=Array.isArray(i?.output)?i.output:[],l=this._expandedStates.has(e);return o`
            <div class="editor-item" data-state-follows=${a?e:m}>
                <!-- Header (Clickable to Expand) -->
                <div class="editor-item-header" @click=${()=>this._toggleState(e)}>
                    <!-- State Info -->
                    <div class="editor-item-info">
                        <div class="editor-item-title">${this._formatStateLabel(e)}</div>
                        <div class="editor-item-subtitle">${a?`Follows ${i.entity||i.entity_id||"the card's entity"}`:t===""||t===void 0||t===null?"Not set":String(t)}</div>

                        <!-- Color Preview Bar (a followed colour: from one end of its range to the other) -->
                        ${a&&this.showPreview&&this.valueKind!=="number"&&typeof n[0]=="string"&&typeof n[1]=="string"?o`
                            <div class="color-preview-bar"
                                style="background: linear-gradient(to right, ${this._resolveColorForPreview(n[0])}, ${this._resolveColorForPreview(n[1])})">
                            </div>
                        `:!a&&t&&this.showPreview&&this.valueKind!=="number"?o`
                            <div class="color-preview-bar"
                                style="background: ${this._resolveColorForPreview(t)}">
                            </div>
                        `:""}
                    </div>

                    <!-- Actions -->
                    <div class="editor-item-actions">
                        ${a?o`
                            <ha-icon-button data-follow-unlink=${s} .label=${this.valueKind==="number"?"Back to a number":"Back to a colour"} title=${this.valueKind==="number"?"Back to a number":"Back to a colour"}
                                @click=${d=>{d.stopPropagation(),this._unlinkState(s,t)}}>
                                <ha-icon icon="mdi:link-variant-off"></ha-icon>
                            </ha-icon-button>`:this._canFollow(e)?o`
                            <ha-icon-button data-follow-link=${`${this.basePath}.${e}`} .label=${"Follow an entity"} title="Follow an entity"
                                @click=${d=>this._followState(d,e,t)}>
                                <ha-icon icon="mdi:link-variant"></ha-icon>
                            </ha-icon-button>`:""}
                        <ha-icon-button
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}
                            @click=${d=>this._deleteState(d,e)}>
                        </ha-icon-button>
                    </div>

                    <!-- Expand Icon -->
                    <ha-icon
                        class="expand-icon ${l?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>
                </div>

                <!-- Content (the follow fields, a number box, or the Color Picker) -->
                ${l&&a?o`
                    <div class="editor-item-content">
                        ${fe(this.editor,s,null,t,this._formatStateLabel(e),this.valueKind==="number"?"number":"color",void 0,true)}
                    </div>
                `:l&&this.valueKind==="number"?o`
                    <div class="editor-item-content">
                        <ha-selector
                            .hass=${this.editor.hass}
                            .label=${"Value"}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            .value=${typeof t=="number"?t:null}
                            @value-changed=${d=>this._handleColorChange(e,d)}>
                        </ha-selector>
                    </div>
                `:l?o`
                    <div class="editor-item-content">
                        <lcards-color-picker
                            .hass=${this.editor.hass}
                            .value=${t||""}
                            .variablePrefixes=${this.variablePrefixes}
                            ?showPreview=${true}
                            ?allowMatchLight=${this.entityId?this.entityId.startsWith("light."):this.allowMatchLight||(this.editor?._isLightEntity??false)}
                            .entityId=${this.entityId||this.editor?.config?.entity||""}
                            @value-changed=${d=>this._handleColorChange(e,d)}>
                        </lcards-color-picker>
                    </div>
                `:""}
            </div>
        `}_renderAddStateControls(){const e=this._getCurrentStates(),t=Object.keys(e),a=this.suggestedStates.filter(s=>!t.includes(s));return o`
            <div class="add-state-controls">
                <!-- Quick Add Buttons for Suggested States -->
                ${a.length>0?o`
                    <div class="quick-add-section">
                        <div class="field-label">Quick Add States</div>
                        <div class="quick-add-buttons">
                            ${a.map(s=>o`
                                <ha-button
                                    @click=${()=>this._addState(s)}
                                    outlined>
                                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                                    ${this._formatStateLabel(s)}
                                </ha-button>
                            `)}
                        </div>
                    </div>
                `:o`
                    <div class="no-suggested-states">
                        All suggested states have been added
                    </div>
                `}

                <!-- Custom State Input (if enabled) -->
                ${this.allowCustomStates?o`
                    <div class="custom-state-input">
                        <ha-selector
                            style="flex:1; min-width:160px;"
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
                ${this.statesOnly?"":o`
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
                        ${this._isBetweenOperator()?o`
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
                </div>`}
            </div>
        `}_getCurrentStates(){const e=this.editor._getConfigValue(this.basePath);return typeof e=="string"?{default:e}:typeof e=="object"&&e!==null?{...e}:{}}_toggleState(e){this._expandedStates.has(e)?this._expandedStates.delete(e):this._expandedStates.add(e),this.requestUpdate()}_handleColorChange(e,t){t?.stopPropagation?.();const a=this._getCurrentStates(),s=t.detail.value;a[e]=this.valueKind==="number"?s===""||s===null||s===void 0||!Number.isFinite(Number(s))?0:Number(s):s,this.editor._setConfigValue(this.basePath,a),v.debug("[ColorSectionV2] Color changed",{state:e,value:t.detail.value})}_handleCustomStateInput(e){e?.stopPropagation?.(),this._customStateInput=e.detail.value??""}_handleCustomStateKeydown(e){e.key==="Enter"&&(e.preventDefault(),this._addCustomState())}_addCustomState(){const e=(this._customStateInput||"").trim().toLowerCase();if(!e){this._showError("Please enter a state name");return}if(!/^[a-z0-9_-]+$/.test(e)){this._showError("State name must be alphanumeric with optional underscores/hyphens");return}if(this._hasState(e)){this._showError(`State "${e}" already exists`);return}this._addState(e),this._customStateInput="",v.debug("[ColorSectionV2] Added custom state",{state:e})}_handleRangeOperatorChange(e){e?.stopPropagation?.(),this._rangeOperator=e.detail.value}_handleRangeMinChange(e){e?.stopPropagation?.();const t=e.detail?.value;this._rangeMin=t!=null?String(t):""}_handleRangeMaxChange(e){e?.stopPropagation?.();const t=e.detail?.value;this._rangeMax=t!=null?String(t):""}_isBetweenOperator(){return this._rangeOperator==="between"||this._rangeOperator==="between_exclusive"}_isValidRangeForm(){const e=parseFloat(this._rangeMin);if(isNaN(e))return false;if(this._isBetweenOperator()){const t=parseFloat(this._rangeMax);if(isNaN(t)||e>=t)return false}return true}_buildRangeKey(){return this._isBetweenOperator()?`${this._rangeOperator}:${this._rangeMin}:${this._rangeMax}`:`${this._rangeOperator}:${this._rangeMin}`}_addRangeCondition(){if(!this._isValidRangeForm())return;const e=this._buildRangeKey();if(this._hasState(e)){this._showError(`Range condition "${e}" already exists`);return}this._addState(e),this._rangeMin="",this._rangeMax="",v.debug("[ColorSectionV2] Added range condition",{key:e})}_addState(e){const t=this._getCurrentStates();if(t[e]!==void 0){v.debug("[ColorSectionV2] State already exists:",e);return}const a={...t,[e]:this.valueKind==="number"?0:""};this.editor._setConfigValue(this.basePath,a),this._expandedStates.add(e),this.requestUpdate(),v.debug("[ColorSectionV2] Added state",{state:e})}async _deleteState(e,t){if(e?.stopPropagation?.(),!await this._showConfirmDialog("Delete State",`Delete "${t}" state?`))return;const s=this._getCurrentStates();delete s[t],typeof this.editor._removeConfigPath=="function"?z(this.editor,this.basePath,Object.keys(s).length?s:void 0):Object.keys(s).length&&this.editor._setConfigValue(this.basePath,s),this._expandedStates.delete(t),this.requestUpdate(),v.debug("[ColorSectionV2] Deleted state",{state:t})}_resolveMatchLightColor(){const e=this.entityId||this.editor?.config?.entity||"",t=e?this.editor?.hass?.states?.[e]:null;if(!t||t.state!=="on")return"transparent";if(t.attributes.rgb_color){const[i,n,l]=t.attributes.rgb_color;return`rgb(${i}, ${n}, ${l})`}if(t.attributes.color_temp){const i=t.attributes.color_temp_kelvin??Math.round(1e6/t.attributes.color_temp),[n,l,d]=us.kelvinToRgb(i);return`rgb(${n}, ${l}, ${d})`}const a=t.attributes.brightness??255,s=Math.round(a/255*255);return`rgb(${s}, ${Math.round(s*.97)}, ${Math.round(s*.85)})`}_renderFollows(e,t,a,s=false){const i=this.editor;if(!s&&typeof i._setConfigValue=="function"&&typeof i._removeConfigPath=="function"){const n=t?.map_range?.output?.[0],l=typeof n=="string"||typeof n=="number"?()=>z(i,e,n):void 0;return fe(i,e,null,t,a,this.valueKind==="number"?"number":"color",l)}return o`<lcards-message type="info" .message=${`${a} follows an entity. Edit it on the YAML tab.`}></lcards-message>`}_unlinkState(e,t){const a=t?.map_range?.output?.[0];z(this.editor,e,typeof a=="string"||typeof a=="number"?a:void 0)}_canFollow(e){return!e.includes(".")&&le(this.editor,this.editor._getSchemaForPath?.(this.basePath))}_followState(e,t,a){e.stopPropagation(),this._expandedStates.add(t);const s=this.valueKind==="number"?[0,typeof a=="number"&&a>0?a:100]:[typeof a=="string"&&a?a:"var(--lcars-blue)","var(--lcars-red)"],i={map_range:{input:[0,100],output:s}},n=this.editor._getConfigValue(this.basePath);n===null||typeof n!="object"?z(this.editor,this.basePath,i):this.editor._setConfigValue(`${this.basePath}.${t}`,i)}_resolveColorForPreview(e){if(!e||typeof e!="string")return"transparent";if(e==="match-light")return this._resolveMatchLightColor();if(e.includes("match-brightness")){const t=this.entityId||this.editor?.config?.entity||"",a=t?this.editor?.hass?.states?.[t]:null,s=a?.state==="on"?((a.attributes.brightness??255)/255).toFixed(3):"1";e=e.replace(/match-brightness/g,s)}return e.includes("match-light")&&(e=e.replace(/match-light/g,this._resolveMatchLightColor())),ps(e,{concrete:true,element:this,fallback:e})}_formatStateLabel(e){if(e.startsWith("above:"))return`Above ${e.slice(6)}`;if(e.startsWith("at_least:"))return`At Least ${e.slice(9)}`;if(e.startsWith("below:"))return`Below ${e.slice(6)}`;if(e.startsWith("at_most:"))return`At Most ${e.slice(8)}`;const t=e.match(/^between_exclusive:(-?[\d.]+):(-?[\d.]+)$/);if(t)return`Between ${t[1]}–${t[2]} (exclusive)`;const a=e.match(/^between:(-?[\d.]+):(-?[\d.]+)$/);return a?`Between ${a[1]}–${a[2]}`:e.split(/[-_]/).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ")}_hasState(e){return this._getCurrentStates()[e]!==void 0}async _showError(e){await this._showDialog("Error",e,"error"),v.warn("[ColorSectionV2] Error",{message:e})}async _showDialog(e,t,a="info"){return new Promise(s=>{const i=document.createElement("ha-dialog");i.headerTitle=e,i.open=true;const n=document.createElement("div");n.textContent=t,n.style.whiteSpace="pre-line",n.style.padding="16px",i.appendChild(n);const l=document.createElement("ha-button");l.textContent="OK",l.autofocus=true,l.addEventListener("click",()=>{i.open=false,s(void 0)}),i.appendChild(Yt({primary:[l]})),Jt(i,()=>{i.remove()}),Gt(i,this)})}async _showConfirmDialog(e,t){return new Promise(a=>{const s=document.createElement("ha-dialog");s.headerTitle=e,s.open=true;const i=document.createElement("div");i.textContent=t,i.style.whiteSpace="pre-line",i.style.padding="16px",i.style.lineHeight="1.5",s.appendChild(i);const n=document.createElement("ha-button");n.textContent="Cancel",n.setAttribute("appearance","plain"),n.autofocus=true,n.addEventListener("click",()=>{s.open=false,a(false)});const l=document.createElement("ha-button");l.textContent="Delete",l.setAttribute("variant","danger"),l.addEventListener("click",()=>{s.open=false,a(true)}),s.appendChild(Yt({secondary:[n],primary:[l]})),Jt(s,()=>{s.remove()}),Gt(s,this)})}};c(yt,"LCARdSColorSectionV2");let Pe=yt;customElements.get("lcards-color-section-v2")||customElements.define("lcards-color-section-v2",Pe);function le(r,e){return typeof r?._setConfigValue=="function"&&typeof r?._removeConfigPath=="function"&&(fs(e)||Aa(e))}c(le,"canFollow");function Fa(r,e){return Aa(r)?{when:{state:"on"}}:pt($e(r)==="color"?"color":"number",e,{low:r?.minimum,high:r?.maximum})}c(Fa,"startMapRange");function pt(r,e,t={}){if(r==="color")return{map_range:{input:[0,100],output:[typeof e=="string"&&e?e:"var(--lcars-blue)","var(--lcars-red)"]}};const a=typeof e=="number"&&Number.isFinite(e)?e:null,s=Number.isFinite(t.low)?t.low:0,i=a!==null&&a>s?a:Number.isFinite(t.high)?t.high:100;return{map_range:{input:[0,100],output:[s,i]}}}c(pt,"startFollow");const Xs=c((r,e)=>"brightness"in(r?.states?.[e]?.attributes??{}),"hasBrightness");function Ba(r,e){return Xs(r,e)?{select:{mode:"dropdown",custom_value:true,options:Ia(r,e)}}:{attribute:{entity_id:e}}}c(Ba,"attributeSelector");function La(r,e,t,a="Follow an entity"){return o`
        <div class="follow-field" data-follow=${r} style="display: flex; align-items: flex-start; gap: var(--ha-space-1);">
            <div style="flex: 1; min-width: 0;">${e}</div>
            <ha-icon-button data-follow-link=${r} .label=${a} title=${a} @click=${s=>{s.stopPropagation(),t()}}>
                <ha-icon icon="mdi:link-variant"></ha-icon>
            </ha-icon-button>
        </div>`}c(La,"renderFollowButtonWith");const ue="grid-column: 1 / -1; min-width: 0;",pe="display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-3);",Va="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--ha-space-3);";function ae(r,e,t,a,s,i="number"){return o`
        <ha-input data-follow-key=${r} type=${i} step="any" .label=${e} .hint=${t} .value=${a==null?"":String(a)}
            @change=${n=>{n.stopPropagation(),s(n.target.value)}}
            @value-changed=${n=>n.stopPropagation()}></ha-input>`}c(ae,"typedField");function Ua(r,e,t,a){const s=t.map_range??{},i=a.kind==="color",n=i?"Back to a colour":"Back to a number",l=c((g,$)=>a.writeKey(g,$==null||$===""?void 0:$),"put"),d=c((g,$,E,j,I,R)=>o`
        <ha-selector data-follow-key=${`${r}~${g}`} .hass=${a.hass} .selector=${$} .value=${E} .label=${j} .helper=${I} .required=${false}
            @value-changed=${qt=>{qt.stopPropagation(),R(qt.detail?.value)}}></ha-selector>`,"selector"),h=c((g,$,E)=>{const j=Array.isArray(s[g])?[...s[g]]:g==="input"?[0,100]:[void 0,void 0];j[$]=E,a.writeKey(g,j.map(I=>I??(i?"":0)))},"putEnd"),u=c((g,$,E,j)=>ae(`${r}~${g}${$}`,E,j,Array.isArray(s[g])?s[g][$]:void 0,I=>{const R=I===""||I===null||I===void 0?void 0:Number(I);h(g,$,Number.isFinite(R)?R:void 0)}),"number"),p=c((g,$,E="")=>o`
        <lcards-form-section data-follow-key=${`${r}~output${g}`} .label=${$} header=${$} description=${E} icon="mdi:palette" nested outlined noCollapse ?expanded=${true} style="min-width: 0;">
            <lcards-color-picker .hass=${a.hass} .value=${Array.isArray(s.output)?s.output[g]??"":""}
                @value-changed=${j=>{j.stopPropagation(),h("output",g,j.detail?.value||void 0)}}></lcards-color-picker>
        </lcards-form-section>`,"colour"),b=Va,f=s.entity||s.entity_id||a.cardEntity||"",w=c((g,$)=>!!a.onOff&&!!gs({attribute:$},a.hass?.states?.[g])?.onOff,"isOnOff"),C=w(f,s.attribute),O=C&&Array.isArray(s.input)&&Number(s.input[0])===0&&Number(s.input[1])===1,y="Off, closed, idle and other inactive states",A="On, open, playing, home and other active states",_=ms(s),x=Object.keys(_).length>0,T=a.states===false?"range":x?"state":na.get(r)??"range",P=["input","output","clamp"],D=c(g=>{if(a.writeAll){a.writeAll(g);return}for(const $ of new Set([...Object.keys(s),...Object.keys(g)]))JSON.stringify(s[$])!==JSON.stringify(g[$])&&a.writeKey($,g[$])},"writeAll"),N=c(g=>{na.set(r,g);const $=c(R=>g==="state"?P.includes(R):R in _,"leaving"),E=oa.get(r)??{},j=Object.fromEntries(Object.entries(s).filter(([R])=>$(R)));Object.keys(j).length&&(E[g==="state"?"range":"state"]=j),oa.set(r,E);const I={...Object.fromEntries(Object.entries(s).filter(([R])=>!$(R))),...E[g]??{}};JSON.stringify(I)===JSON.stringify(s)?a.redraw?.():D(I)},"pickWay"),H=a.states===false?m:Ya(r,"data-follow-way",T,[["range","Range","The entity's number mapped onto the setting"],["state","By state","A value for each state"]],N),X=o`
        <lcards-color-section-v2 data-follow-key=${`${r}~states`}
            .editor=${{hass:a.hass,config:{entity:f},_getConfigValue:c(()=>_,"_getConfigValue"),_setConfigValue:c((g,$)=>D({...Object.fromEntries(Object.entries(s).filter(([E])=>!(E in _))),...$}),"_setConfigValue")}}
            basePath="states" .entityId=${f} .valueKind=${i?"color":"number"}
            header=${i?"Colour by state":`${e} by state`}
            description=${`The first state that matches gives the ${i?"colour":e.toLowerCase()}; Default when none does.`}
            .suggestedStates=${["active","inactive","unavailable","zero","non_zero"]}
            ?allowCustomStates=${true} ?expanded=${true}></lcards-color-section-v2>`,ke=i?o`
            <lcards-form-section data-follow-key=${`${r}~default`} header="Default colour" description="While no state matches and the entity gives no colour." icon="mdi:palette" nested outlined noCollapse ?expanded=${true} style="min-width: 0;">
                <lcards-color-picker .hass=${a.hass} .value=${typeof s.default=="string"?s.default:""}
                    @value-changed=${g=>{g.stopPropagation(),l("default",g.detail?.value||void 0)}}></lcards-color-picker>
            </lcards-form-section>`:ae(`${r}~default`,"Default",T==="state"?"When no state matches.":"While the entity has no number (unavailable, a light that is off).",s.default,g=>{const $=g===""||g===null||g===void 0?void 0:Number(g);l("default",Number.isFinite($)?$:void 0)}),Ht=o`
            <div style=${pe}>
                ${a.toTemplate?mt(r,"entity",a.toTemplate):m}
                ${d("entity",{entity:{}},s.entity||s.entity_id||void 0,"Entity",a.entityRequired?"The entity to follow.":"Empty: the card's own entity.",g=>{l(s.entity_id!==void 0&&s.entity===void 0?"entity_id":"entity",g||void 0),s.attribute!==void 0&&l("attribute",void 0),w(g||a.cardEntity||"",void 0)&&a.writeKey("input",[0,1])})}
                ${f?d("attribute",Ba(a.hass,f),s.attribute,"Attribute","Follow this attribute instead of the state.",g=>{l("attribute",g||void 0),w(f,g||void 0)&&a.writeKey("input",[0,1])}):m}
                ${H}
                ${T==="state"?X:o`
                ${O?m:o`
                    ${C?o`
                        <lcards-message data-follow-key=${`${r}~onoff-note`} type="info" .message=${"This entity is on or off. It counts as 1 while it is on and 0 while it is off."}></lcards-message>
                        <ha-button data-follow-key=${`${r}~onoff`} appearance="outlined" @click=${g=>{g.stopPropagation(),a.writeKey("input",[0,1])}}>Set a value for off and for on</ha-button>`:m}
                    <div style=${b}>
                        ${u("input",0,"Entity low","The entity's number at the low end")}
                        ${u("input",1,"Entity high","The entity's number at the high end")}
                    </div>`}
                <div style=${i?pe:b}>
                    ${i?p(0,O?`${e} when off`:`${e} at entity low`,O?y:""):u("output",0,O?`${e} when off`:`${e} at entity low`,O?y:"")}
                    ${i?p(1,O?`${e} when on`:`${e} at entity high`,O?A:""):u("output",1,O?`${e} when on`:`${e} at entity high`,O?A:"")}
                </div>
                ${i?m:d("clamp",{boolean:{}},s.clamp!==false,"Clamp","Off: values past the entity range carry on past the ends.",g=>l("clamp",g?void 0:false))}
                `}
                ${ke}
                ${a.smooth?ae(`${r}~smooth`,"Smooth (ms)","How long the value glides to a new one. 0 changes it at once.",s.smooth??a.defaultSmooth??Zt,g=>{const $=g===""||g===null||g===void 0?void 0:Number(g);l("smooth",$===void 0||!Number.isFinite($)||$<0||$===(a.defaultSmooth??Zt)?void 0:$)}):m}
            </div>`;return a.bare?o`<div data-follow=${r} data-follow-bare style=${ue}>${Ht}</div>`:o`
        <lcards-form-section style=${ue} data-follow=${r} header=${`${e}: follows an entity`} icon="mdi:link-variant" nested outlined ?expanded=${true}>
            <ha-icon-button slot="header-icons" data-follow-unlink=${r} .label=${n} title=${n}
                @click=${g=>{g.stopPropagation(),a.unlink()}}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
            ${Ht}
        </lcards-form-section>`}c(Ua,"renderFollowPanelWith");function Ka(r,e,t,a,s){if(!U(t))return La(r,s,()=>a.write(pt(a.kind,t,a)));const i={...t.map_range};return Ua(r,e,t,{kind:a.kind,hass:a.hass,cardEntity:a.cardEntity,entityRequired:a.entityRequired,smooth:a.smooth,onOff:a.onOff,unlink:a.unlink,writeKey:c((n,l)=>{l===void 0?delete i[n]:i[n]=l,a.write({map_range:{...i}})},"writeKey"),writeAll:c(n=>{for(const l of Object.keys(i))delete i[l];Object.assign(i,n),a.write({map_range:{...i}})},"writeAll"),redraw:a.redraw,defaultSmooth:a.defaultSmooth,toTemplate:a.toTemplate??null})}c(Ka,"renderFollowFor");function z(r,e,t){if(typeof r._setConfigExact=="function"){r._setConfigExact(e,t);return}r._removeConfigPath(e),t!==void 0&&r._setConfigValue(e,t)}c(z,"setExact");const se=new WeakMap,na=new Map,oa=new Map;function Qs(r,e){const t=typeof r._getRawConfigValue=="function"?r._getRawConfigValue(e):r._getConfigValue?.(e);U(t)||dt(t)||(se.has(r)||se.set(r,new Map),se.get(r).set(e,t))}c(Qs,"rememberPlain");function ft(r,e){const t=se.get(r),a=t?.get(e);t?.delete(e),z(r,e,a)}c(ft,"backToPlain");function Wa(r,e,t,a,s){return La(e,s,()=>{Qs(r,e),z(r,e,Fa(t,a))},ct(t??r._getSchemaForPath?.(e))?"Follow an entity or use a template":"Follow an entity")}c(Wa,"renderFollowButton");function fe(r,e,t,a,s,i,n,l=false){const d=i??($e(t)==="color"?"color":"number");return Ua(e,s,a,{kind:d,hass:r.hass,cardEntity:r.config?.entity,bare:l,smooth:r.cardType!=="chart",onOff:true,unlink:n??(()=>ft(r,e)),toTemplate:d!=="color"&&ct(t??r._getSchemaForPath?.(e))?()=>qa(r,e,a):null,writeKey:c((h,u)=>{z(r,`${e}.map_range.${h}`,u)},"writeKey"),writeAll:c(h=>z(r,`${e}.map_range`,h),"writeAll"),redraw:c(()=>r.requestUpdate?.(),"redraw")})}c(fe,"renderFollowPanel");function vr(r,e,t,a,s){const i=r?._getSchemaForPath?.(e);if(!le(r,i))return a;const n=r._getConfigValue?.(e);return U(n)?fe(r,e,i,n,t):$e(i)==="number"&&Ha(r,e,n)?Ja(r,e,n,t,"number"):Wa(r,e,i,n??s,a)}c(vr,"renderFollowable");const ie=new WeakMap;function la(r,e){const t=r.editor,a=ie.get(r);if(a?.editor===t||(a?.off(),ie.delete(r),typeof t?.addEventListener!="function"))return;const s=c(()=>{e?.(),r.requestUpdate()},"handler");t.addEventListener("config-changed",s),t.addEventListener(De,s),ie.set(r,{editor:t,off:c(()=>{t.removeEventListener("config-changed",s),t.removeEventListener(De,s)},"off")})}c(la,"watchEditorConfig");function ei(r){ie.get(r)?.off(),ie.delete(r)}c(ei,"unwatchEditorConfig");const De="lcards-follow-mode-changed",ca=new WeakMap;function G(r,e,t=false){if(!r||typeof r!="object")return;let a=ca.get(r);if(!a){if(!t)return;a=new Map,ca.set(r,a)}let s=a.get(e);return!s&&t&&(s={template:false},a.set(e,s)),s}c(G,"modeOf");function da(r){r.requestUpdate?.(),r.dispatchEvent?.(new Event(De))}c(da,"modeChanged");function Ha(r,e,t){if(L(t))return true;const a=G(r,e);return a?.template?U(t)||dt(t)||L(a.text)?(a.template=false,false):true:false}c(Ha,"showsTemplate");function me(r,e){return se.get(r)?.get(e)}c(me,"plainOf");function qa(r,e,t){const a=G(r,e,true);a.linked=t;const s=me(r,e),i=t?.map_range?.output,n=typeof s=="number"||typeof s=="boolean"?s:t?.when?true:Array.isArray(i)&&typeof i[1]=="number"?i[1]:0;a.text=a.last??`[[[ return ${n} ]]]`,a.template=true,z(r,e,a.text)}c(qa,"toTemplate");function ti(r,e,t,a){const s=G(r,e,true),i=r._getConfigValue?.(e);L(a)?s.last=a:L(i)&&(s.last=i),s.template=false,s.text=void 0,z(r,e,s.linked??(t?Fa(t,me(r,e)):pt("number",me(r,e))))}c(ti,"toEntity");function mt(r,e,t){return Ya(r,"data-follow-mode",e,[["entity","Entity","Follow an entity with a few fields"],["template","Template","Write a JavaScript template"]],()=>t())}c(mt,"renderModeChoice");function Ya(r,e,t,a,s){const i=c((n,l,d)=>o`
        <ha-button iconTag="ha-svg-icon" variant="brand" size="s" role="radio" aria-checked=${t===n?"true":"false"} title=${d} data-value=${n}
            .appearance=${t===n?"accent":"filled"}
            @click=${h=>{h.stopPropagation(),t!==n&&s(n)}}>${l}</ha-button>`,"pill");return o`
        <div class="follow-mode" data-follow-mode=${e==="data-follow-mode"?r:m} data-follow-way=${e==="data-follow-way"?r:m} data-mode=${t} role="radiogroup" style="display: flex; align-items: center; justify-content: flex-end;">
            <style>
                .follow-mode wa-button-group ha-button::part(base) { min-height: 28px; height: 28px; padding-block: 0; font-size: var(--ha-font-size-s); }
                .follow-mode wa-button-group ha-button:first-child::part(base) {
                    border-start-start-radius: var(--ha-border-radius-pill); border-end-start-radius: var(--ha-border-radius-pill);
                    border-start-end-radius: 0; border-end-end-radius: 0; border-inline-end: none;
                }
                .follow-mode wa-button-group ha-button:last-child::part(base) {
                    border-start-start-radius: 0; border-end-start-radius: 0;
                    border-start-end-radius: var(--ha-border-radius-pill); border-end-end-radius: var(--ha-border-radius-pill);
                }
            </style>
            <wa-button-group childSelector="ha-button">
                ${a.map(([n,l,d])=>i(n,l,d))}
            </wa-button-group>
        </div>`}c(Ya,"renderPills");function Ja(r,e,t,a,s="number"){const i=s==="boolean"?"Back to a switch":"Back to a number",n=s==="boolean"?"true or false":"the number",l=G(r,e),d=l?.template&&typeof l.text=="string"&&!L(l.text)?l.text:L(t)?t:"",h=d.trim()!==""&&!L(d),u=r._getSchemaForPath?.(e),p=le(r,u);return o`
        <lcards-form-section style=${ue} data-follow=${e} data-follow-template header=${`${a}: a template`} icon="mdi:code-braces" nested outlined ?expanded=${true}
            description=${`A JavaScript template that returns ${n}. It runs again when the card's entity changes.`}>
            <ha-icon-button slot="header-icons" data-follow-unlink=${e} .label=${i} title=${i}
                @click=${b=>{b.stopPropagation();const f=G(r,e);f&&(f.template=false,f.text=void 0),ft(r,e),da(r)}}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
            <div style=${pe}>
                ${p?mt(e,"template",()=>ti(r,e,u,d)):m}
                <ha-code-editor data-follow-key=${`${e}~template`} mode="yaml" .hass=${r.hass} .value=${d}
                    @value-changed=${b=>{b.stopPropagation();const f=typeof b.detail?.value=="string"?b.detail.value:"",w=r._getConfigValue?.(e),C=G(r,e,true);C.template=true,C.text=f,L(f)?L(w)?r._setConfigValue(e,f):z(r,e,f):f.trim()===""&&L(w)&&z(r,e,me(r,e)),da(r)}}></ha-code-editor>
                ${h?o`<lcards-message data-follow-key=${`${e}~template-note`} type="info"
                    .message=${"Not a complete template yet: it starts with [[[ and ends with ]]]. Until it is, the card keeps what it had."}></lcards-message>`:m}
            </div>
        </lcards-form-section>`}c(Ja,"renderTemplatePanel");const ai=[{value:"state",label:"is"},{value:"not_state",label:"is not"},{value:"above",label:"is above"},{value:"at_least",label:"is at least"},{value:"below",label:"is below"},{value:"at_most",label:"is at most"},{value:"between",label:"is between"}];function si(r){const e=r.above!==void 0?"above":r.at_least!==void 0?"at_least":null,t=r.below!==void 0?"below":r.at_most!==void 0?"at_most":null;return e&&t?"between":r.state!==void 0?"state":r.not_state!==void 0?"not_state":e??t??"state"}c(si,"comparisonOf");function ii(r,e,t,a){const s=t.when??{},i=si(s),n=c(y=>{z(r,`${e}.when`,y)},"write"),l=c((y,A)=>{const _={...s};A==null||A===""?delete _[y]:_[y]=A,n(["state","not_state","above","at_least","below","at_most"].some(x=>_[x]!==void 0)?_:{..._,state:"on"})},"put"),d=c((y,A,_,x,T,P)=>o`
        <ha-selector data-follow-key=${`${e}~${y}`} .hass=${r.hass} .selector=${A} .value=${_} .label=${x} .helper=${T} .required=${y==="comparison"}
            @value-changed=${D=>{D.stopPropagation(),P(D.detail?.value)}}></ha-selector>`,"selector"),h=s.entity||r.config?.entity||"",u=c(y=>y===""||y===null||y===void 0||!Number.isFinite(Number(y))?void 0:Number(y),"num"),p=c((y,A)=>ae(`${e}~${y}`,A,"",s[y],_=>l(y,u(_))),"number"),b=c(y=>{if(!y||y===i)return;const{state:A,not_state:_,above:x,at_least:T,below:P,at_most:D,...N}=s,H=x??T,X=P??D,ke=s.state??s.not_state??"on";n(y==="state"||y==="not_state"?{...N,[y]:ke}:y==="between"?{...N,above:H??0,below:X??100}:{...N,[y]:(y==="above"||y==="at_least"?H??X:X??H)??50})},"compare"),f=i==="not_state"?"not_state":"state",w=s.at_least!==void 0?"at_least":"above",C=s.at_most!==void 0?"at_most":"below",O=Va;return o`
        <lcards-form-section style=${ue} data-follow=${e} data-follow-when header=${`${a}: follows an entity`} icon="mdi:link-variant" nested outlined ?expanded=${true}
            description="On while the entity meets the condition, off otherwise.">
            <ha-icon-button slot="header-icons" data-follow-unlink=${e} .label=${"Back to a switch"} title="Back to a switch"
                @click=${y=>{y.stopPropagation(),ft(r,e)}}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
            <div style=${pe}>
                ${ct(r._getSchemaForPath?.(e))?mt(e,"entity",()=>qa(r,e,t)):m}
                ${d("entity",{entity:{}},s.entity||void 0,"Entity","Empty: the card's own entity.",y=>{const A={...s};y?A.entity=y:delete A.entity,delete A.attribute,n(A)})}
                ${h?d("attribute",Ba(r.hass,h),s.attribute,"Attribute","Compare this attribute instead of the state.",y=>l("attribute",y||void 0)):m}
                ${d("comparison",{select:{mode:"dropdown",options:ai}},i,"On while it","",b)}
                ${i==="state"||i==="not_state"?h&&!s.attribute?d(f,{state:{entity_id:h}},s[f]===void 0?"":String(s[f]),"State","",y=>l(f,y)):ae(`${e}~${f}`,"State","",s[f],y=>l(f,y),"text"):i==="between"?o`<div style=${O}>${p(w,"Above")}${p(C,"Below")}</div>`:p(i,"Number")}
            </div>
        </lcards-form-section>`}c(ii,"renderWhenPanel");function Q(r,e){return r?.format===e?true:Array.isArray(r?.oneOf)?r.oneOf.some(t=>t.format===e):false}c(Q,"hasFormat");function q(r,e){return r?.type===e?true:Array.isArray(r?.oneOf)?r.oneOf.some(t=>t.type===e):false}c(q,"isType");function ge(r){return Array.isArray(r?.enum)&&r.enum.length>0?true:Array.isArray(r?.oneOf)?r.oneOf.some(e=>Array.isArray(e.enum)&&e.enum.length>0):false}c(ge,"hasEnum");const ri=/^(top|bottom|left|right|center|middle)(-(top|bottom|left|right|center|middle))?$/;function ni(r){if(!ge(r))return false;const e=r.enum;return Array.isArray(e)&&e.every(t=>typeof t=="string"&&ri.test(t))&&e.some(t=>t.includes("-"))}c(ni,"isPositionEnum");function ha(r){return ge(r)?r.enum.map(e=>({value:e,label:r["x-enum-labels"]?.[e]||Ga(String(e))})):[]}c(ha,"getEnumOptions");function Ga(r){if(!r)return"";let e=r.replace(/([A-Z])/g," $1");return e=e.replace(/[-_]/g," "),e=e.split(" ").map(t=>t.charAt(0).toUpperCase()+t.slice(1).toLowerCase()).join(" ").trim(),e}c(Ga,"formatLabel");function oi(r,e,t){if(r?.title)return r.title;const a=e.split(".").pop();return Ga(a)}c(oi,"getEffectiveLabel");const _t=class _t2{static renderField(e,t,a={}){if(!e||!t)return o`
                <ha-alert alert-type="error">
                    Form field requires 'editor' and 'path' parameters
                </ha-alert>
            `;const s=e._getSchemaForPath?.(t),i=vs(s);if(!i)return o`
                <ha-alert alert-type="warning">
                    No schema found for path: ${t}
                </ha-alert>
            `;if(!Na(t,(w,C)=>e._getSchemaForPath?.(w,C),w=>e._getConfigValue?.(w)??e._getSchemaForPath?.(w)?.default))return o``;const n=a.value!==void 0?a.value:e._getConfigValue?.(t)??i?.default,l=i?.["x-ui-hints"]||{},d=a.selectorOverride||l.selector||this._getSelectorConfig(i),h=a.label||l.label||oi(i,t),u=a.helper||l.helper||i?.description||"",p=e._getConfigValue?.(t);if(!a._plain&&!a.disabled&&le(e,s)){if(U(p))return fe(e,t,s,p,h);const w=$e(s);return dt(p)&&w==="boolean"?ii(e,t,p,h):w!=="color"&&Ha(e,t,p)?Ja(e,t,p,h,w):Wa(e,t,s,p??a.value,this.renderField(e,t,{...a,_plain:true}))}const b=!a._plain&&a.value===void 0&&!a.disabled?e._followFor?.(t):null;if(b)return Ka(t,h,p,b,this.renderField(e,t,{...a,_plain:true}));if(Q(i,"font-family"))return this._renderFontSelector(e,t,n,h,u,a.disabled);if(ni(i))return this._renderPositionPicker(e,t,n,h,u,a.disabled);if(l.widget==="lcards-color-picker")return this._renderLcardsColorPicker(e,t,n,h,u,a.disabled);if(t==="tags")return this._renderTagsSelector(e,t,n,h,u);const f=this._prepareValueForSelector(n,d);return o`
            <ha-selector
                .hass=${e.hass}
                .selector=${d}
                .value=${f}
                .label=${h}
                .helper=${u}
                .disabled=${a.disabled||false}
                .required=${a.required||false}
                @value-changed=${w=>this._handleChange(w,e,t,d)}>
            </ha-selector>
        `}static _prepareValueForSelector(e,t){if(!t?.choose?.choices)return e;const a=t.choose.choices;if(e==null){const n=Object.keys(a)[0],l=a[n]?.selector;l?.number?e=l.number.min??0:l?.text?e="":e=null}let s=null;typeof e=="number"?s=Object.keys(a).find(n=>a[n]?.selector?.number):typeof e=="string"?((e.startsWith("{theme:")||e.includes("var(--"))&&(s=Object.keys(a).find(n=>(n.includes("theme")||n==="theme_token")&&a[n]?.selector?.text)),!s&&e==="theme"&&(s=Object.keys(a).find(n=>n.includes("theme")||n.includes("binding"))),s||(s=Object.keys(a).find(n=>a[n]?.selector?.text||a[n]?.selector?.select))):typeof e=="object"&&e!==null&&!Array.isArray(e)&&(s=Object.keys(a).find(n=>a[n]?.selector?.object)),s||(s=Object.keys(a)[0]);const i={active_choice:s};return Object.keys(a).forEach(n=>{if(n===s)i[n]=e;else{const l=a[n]?.selector;l?.number?i[n]=l.number.min??0:l?.text?i[n]="":l?.select?i[n]=l.select.options?.[0]?.value??"":i[n]=null}}),v.trace("[FormFieldHelper] Value prepared for choose selector:",{path:"(see render context)",rawValue:e,activeChoice:s,chooseValue:i}),i}static _handleChange(e,t,a,s){if(e.stopPropagation(),!t||!a)return;let i;if(e.target?.tagName==="HA-SWITCH"?i=e.target.checked??e.target.__checked:i=e.detail?.value,s?.object&&!s.object.multiple&&i===""&&(i=void 0),i&&typeof i=="object"&&i.active_choice){const n=i.active_choice,l=i[n];v.trace("[FormFieldHelper] Choose value extracted:",{path:a,rawValue:i,activeChoice:n,extractedValue:l}),i=l}t._setConfigValue?.(a,i)}static _getSelectorConfig(e){if(!e)return{text:{}};const t=e["x-ui-hints"];return t?.selector?t.selector:Array.isArray(e.oneOf)&&e.oneOf.length>0?this._generateChooseSelectorForOneOf(e):this._autoGenerateSelector(e)}static _autoGenerateSelector(e){return e?q(e,"number")||q(e,"integer")?{number:{mode:e.maximum&&e.maximum<=100?"slider":"box",min:e.minimum,max:e.maximum,step:q(e,"integer")?1:e.multipleOf||.1}}:q(e,"boolean")?{boolean:{}}:q(e,"string")?Q(e,"entity")?{entity:{}}:Q(e,"icon")?{icon:{}}:Q(e,"color")?{ui_color:{}}:Q(e,"action")?{ui_action:{}}:ge(e)?{select:{mode:"dropdown",options:ha(e)}}:{text:{}}:q(e,"object")?{object:{}}:ge(e)?{select:{mode:"dropdown",options:ha(e)}}:{text:{}}:{text:{}}}static _generateChooseSelectorForOneOf(e){const t={};return e.oneOf.forEach((a,s)=>{const i=this._getLabelForOneOfBranch(a),n=this._autoGenerateSelector(a),l=i.toLowerCase().replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,"")||`option_${s}`;t[l]={selector:n}}),{choose:{choices:t}}}static _getLabelForOneOfBranch(e){if(e.title)return e.title;if(e.type==="number"||e.type==="integer")return"Number";if(e.type==="string")return e.pattern?.includes("theme:")||e.pattern?.includes("\\{theme:")?"Theme Token":e.enum?.includes("theme")?"Theme Binding":"Text";if(e.type==="object"){const t=e.properties||{};return t.top&&t.right&&t.bottom&&t.left?"Per Side":t.default&&t.active?"By State":t.top_left||t.top_right?"Per Corner":"Advanced"}return e.type==="boolean"?"Toggle":"Option"}static _renderFontSelector(e,t,a,s,i,n){return o`
            <lcards-font-selector
                .hass=${e.hass}
                .value=${a||"Antonio"}
                .label=${s}
                .helper=${i}
                .disabled=${n||false}
                .showPreview=${true}
                @value-changed=${l=>this._handleChange(l,e,t)}>
            </lcards-font-selector>
        `}static _renderLcardsColorPicker(e,t,a,s,i,n){return o`
            <div class="param-full">
                ${s?o`<label class="field-label">${s}</label>`:""}
                <lcards-color-picker
                    .hass=${e.hass}
                    .value=${a??""}
                    .disabled=${n||false}
                    @value-changed=${l=>this._handleChange(l,e,t)}>
                </lcards-color-picker>
                ${i?o`<div class="field-helper">${i}</div>`:""}
            </div>
        `}static _renderPositionPicker(e,t,a,s,i,n){return o`
            <lcards-position-picker
                .value=${a}
                .label=${s}
                .helper=${i}
                .disabled=${n||false}
                @value-changed=${l=>this._handleChange(l,e,t)}>
            </lcards-position-picker>
        `}static _renderTagsSelector(e,t,a,s,i){const d=(window.lcards?.core?.systemsManager?.getAllTags()||[]).map(h=>({value:h,label:h}));return o`
            <ha-selector
                .hass=${e.hass}
                .selector=${{select:{mode:"list",multiple:true,custom_value:true,options:d}}}
                .value=${a||[]}
                .label=${s}
                .helper=${i}
                @value-changed=${h=>this._handleChange(h,e,t)}>
            </ha-selector>
            <lcards-ha-labels .hass=${e.hass} .entity=${e.config?.entity||""}></lcards-ha-labels>
        `}};c(_t,"LCARdSFormFieldHelper");let B=_t;const $t=class $t2 extends S{static get properties(){return{editor:{type:Object},hass:{type:Object},events:{type:Array},_audioAssets:{type:Array,state:true}}}constructor(){super(),this.editor,this.hass=void 0,this.events=["card_tap","card_hold","card_double_tap","card_hover","card_denied"],this._audioAssets=[]}connectedCallback(){super.connectedCallback(),this._loadAssets()}_loadAssets(){const e=window.lcards?.core?.assetManager;if(e)try{const t=e.getRegistry("audio");this._audioAssets=Array.from(t.assets.entries()).map(([a,s])=>({key:a,description:s.metadata?.description||a,pack:s.metadata?.pack||"unknown"}))}catch{this._audioAssets=[]}}get _sounds(){return this.editor?.config?.sounds??{}}_isMasterEnabled(){return this._sounds.enabled!==false}_overrideValueFor(e){const t=this._sounds;return e in t?t[e]===null?"__mute__":t[e]:"__scheme__"}_updateSounds(e){if(!this.editor)return;const t={...this._sounds,...e};t.enabled===true&&delete t.enabled;for(const[a,s]of Object.entries(t))s==="__scheme__"&&delete t[a];this._commitSounds(t)}_setMasterEnabled(e){if(e){const{enabled:t,...a}=this._sounds;this._commitSounds(a)}else this._updateSounds({enabled:false})}_setOverride(e,t){if(t==="__scheme__"){const a={...this._sounds};delete a[e],a.enabled===true&&delete a.enabled,this._commitSounds(a)}else t==="__mute__"?this._updateSounds({[e]:null}):this._updateSounds({[e]:t})}_clearAllOverrides(){const e={};this._sounds.enabled===false&&(e.enabled=false),this._commitSounds(e)}_commitSounds(e){if(!this.editor)return;const t={...this.editor.config};Object.keys(e).length===0?delete t.sounds:t.sounds=e,this.editor.config=t,ne(this.editor,"config-changed",{config:t}),this.requestUpdate()}_previewAsset(e){!e||e==="__scheme__"||e==="__mute__"||window.lcards?.core?.soundManager?.preview(e)}_previewEvent(e){window.lcards?.core?.soundManager?.previewEvent(e)}render(){const e=this._sounds,t=this._isMasterEnabled(),a=this.hass?.states?.["input_boolean.lcards_sound_enabled"]?.state==="on",s=Object.keys(e).filter(i=>i!=="enabled").length;return o`
      <div class="tab-body">

        <!-- Informational banner when global sounds are disabled -->
        ${a?"":o`
          <div class="banner info">
            <ha-icon icon="mdi:volume-off"></ha-icon>
            Global sounds are currently disabled. Enable them in
            <strong>Config Panel → Sound</strong> for card overrides to take effect.
          </div>
        `}

        <!-- ── Master card sound toggle ── -->
        <lcards-form-section
          header="Card Sound Control"
          icon="mdi:volume-high"
          description="Control whether this card participates in the global sound system"
          ?expanded=${true}
          ?outlined=${true}>

          <div class="control-row">
            <div class="control-label">
              <ha-icon icon="${t?"mdi:volume-high":"mdi:volume-off"}"></ha-icon>
              <span>
                Sounds enabled for this card
                <span class="hint">When off, this card is always silent regardless of global settings</span>
              </span>
            </div>
            <ha-switch
              .checked=${t}
              @change=${i=>this._setMasterEnabled(i.target.checked)}
            ></ha-switch>
          </div>

        </lcards-form-section>

        <!-- ── Per-event overrides ── -->
        <lcards-form-section
          header="Per-Event Overrides"
          icon="mdi:tune-variant"
          description="Override individual sounds for this card. Omitted events use the active global scheme."
          ?expanded=${true}
          ?outlined=${true}
          class="${t?"":"dimmed"}">

          ${this._audioAssets.length===0?o`
            <div class="empty-hint">
              <ha-icon icon="mdi:information-outline"></ha-icon>
              No audio assets registered. Load a sound pack to enable per-event overrides.
            </div>
          `:""}

          <div class="overrides-table-wrapper">
            <table class="overrides-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Override</th>
                  <th style="width:52px;"></th>
                </tr>
              </thead>
              <tbody>
                ${this.events.filter(i=>window.lcards?.core?.soundManager?.eventCategoryOn?.(i)!==false).map(i=>{const n=bs[i]||i,l=this._overrideValueFor(i);return o`
                    <tr class="${l!=="__scheme__"?"has-override":""}">
                      <td class="event-label">${n}</td>
                      <td>
                        <lcards-sound-source-selector
                          .hass=${this.hass}
                          .value=${l}
                          .audioAssets=${this._audioAssets}
                          .schemeLabel=${"(use global)"}
                          ?disabled=${!t}
                          @value-changed=${h=>this._setOverride(i,h.detail.value)}
                        ></lcards-sound-source-selector>
                      </td>
                      <td>
                        ${l!=="__mute__"?o`
                          <ha-icon-button
                            .label=${"Preview"}
                            @click=${()=>l==="__scheme__"?this._previewEvent(i):this._previewAsset(l)}
                            ?disabled=${!t}
                          >
                            <ha-icon icon="mdi:play"></ha-icon>
                          </ha-icon-button>
                        `:""}
                      </td>
                    </tr>
                  `})}
              </tbody>
            </table>
          </div>

          ${s>0?o`
            <ha-button @click=${()=>this._clearAllOverrides()} style="margin-top:8px">
              <ha-icon slot="start" icon="mdi:close-circle-outline"></ha-icon>
              Clear all overrides
            </ha-button>
          `:""}

        </lcards-form-section>

      </div>
    `}static get styles(){return[we,k`
        :host {
          display: block;
          padding: 8px 0;
        }

        .tab-body {
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding-bottom: 8px;
          --lcards-section-spacing: 0;
        }

        .banner {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          border-radius: 8px;
          font-size: 0.9em;
        }
        .banner.info {
          background: color-mix(in srgb, var(--info-color, #03a9f4) 15%, transparent);
          border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--info-color, #03a9f4) 40%, transparent);
          color: var(--primary-text-color);
        }

        .control-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 8px 4px;
        }
        .control-label {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 0.95em;
        }
        .control-label span {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .hint {
          font-size: 0.8em;
          color: var(--secondary-text-color);
        }

        /* Override table */
        .overrides-table-wrapper {
          overflow-x: auto;
        }
        .overrides-table {
          width: 100%;
          border-collapse: collapse;
        }
        .overrides-table th {
          text-align: left;
          padding: 6px 8px;
          color: var(--secondary-text-color);
          border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
          position: sticky;
          top: 0;
          background: var(--card-background-color, #1c1c1c);
        }
        .overrides-table td {
          padding: 4px 8px;
          vertical-align: middle;
          border-bottom: var(--ha-border-width-sm) solid
            color-mix(in srgb, var(--divider-color) 40%, transparent);
        }
        ha-icon-button {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        ha-icon-button ha-icon {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .overrides-table tr.has-override td {
          background: color-mix(in srgb, var(--primary-color) 8%, transparent);
        }
        .event-label {
          white-space: nowrap;
        }

        .empty-hint {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--secondary-text-color);
          font-size: 0.85em;
          padding: 8px 0;
        }

        /* Dim the overrides section when card sounds are disabled */
        .dimmed {
          opacity: 0.5;
          pointer-events: none;
        }
      `,Ms]}};c($t,"LCARdSCardSoundTab");let Ne=$t;customElements.get("lcards-card-sound-tab")||customElements.define("lcards-card-sound-tab",Ne);const wt=class wt2 extends S{static get properties(){return{zones:{type:Object},hass:{attribute:false},cardEntity:{attribute:false},canFollow:{type:Boolean,attribute:false},_expandedIndex:{type:Number,state:true}}}constructor(){super(),this.zones={},this.hass=null,this.cardEntity=null,this.canFollow=false,this._plain=new Map,this._expandedIndex=null,v.debug("[ZoneListEditor] Initialized")}static get styles(){return[Ra,k`
                :host {
                    display: block;
                }

                .zone-editor {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .empty-state {
                    text-align: center;
                    padding: 24px 16px;
                    color: var(--secondary-text-color);
                    border: 1px dashed var(--divider-color);
                    border-radius: var(--ha-card-border-radius, 12px);
                }

                .empty-state-title {
                    font-weight: var(--ha-font-weight-medium);
                    margin-bottom: 8px;
                }

                .empty-state-desc {
                    font-size: var(--ha-font-size-m);
                    line-height: 1.5;
                }

                .unit-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 16px;
                }

                .unit-row span {
                    font-size: var(--ha-font-size-m);
                    font-weight: var(--ha-font-weight-medium);
                    color: var(--secondary-text-color);
                    white-space: nowrap;
                }

                .unit-select {
                    flex: 1;
                }

                .dim-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 12px;
                    margin-bottom: 16px;
                }

                /* a bound that follows an entity: its panel takes the row */
                .dim-grid lcards-form-section {
                    grid-column: 1 / -1;
                }

                .help-text {
                    font-size: var(--ha-font-size-s);
                    color: var(--secondary-text-color);
                    line-height: 1.5;
                    padding: 10px 12px;
                    background: var(--secondary-background-color);
                    border-radius: 6px;
                    margin-top: 8px;
                }

                .help-text code {
                    font-family: monospace;
                    background: var(--code-editor-background-color, rgba(0,0,0,0.1));
                    padding: 1px 4px;
                    border-radius: 3px;
                }
            `]}_toArray(){return!this.zones||typeof this.zones!="object"?[]:Object.entries(this.zones).map(([e,t])=>({name:e,...t||{}}))}_toConfig(e){const t={};for(const{name:a,...s}of e)a&&(t[a]=s);return t}_emit(e){this.dispatchEvent(new CustomEvent("zones-changed",{detail:{value:this._toConfig(e)},bubbles:true,composed:true}))}_isPercent(e){return e.x_percent!=null||e.y_percent!=null||e.width_percent!=null||e.height_percent!=null}_subtitle(e){const t=c((a,s)=>a==null?"?":typeof a=="object"?"follows":`${a}${s}`,"of");return this._isPercent(e)?`x:${t(e.x_percent,"%")} y:${t(e.y_percent,"%")} w:${t(e.width_percent,"%")} h:${t(e.height_percent,"%")}`:`x:${t(e.x,"px")} y:${t(e.y,"px")} w:${t(e.width,"px")} h:${t(e.height,"px")}`}_renderBound(e,t,a,s,i){const n=a.endsWith("_percent"),l=e[a],d=o`
            <ha-selector
                .selector=${n?{number:{min:0,max:100,step:.1,mode:"box",unit_of_measurement:"%"}}:{number:{min:0,step:1,mode:"box",unit_of_measurement:"px"}}}
                .value=${typeof l=="number"?l:i}
                .label=${s}
                @value-changed=${p=>this._updateField(t,a,p.detail.value)}>
            </ha-selector>`;if(!this.canFollow)return d;const h=`zones.${e.name}.${a}`,u=`${e.name}.${a}`;return Ka(h,s,l,{kind:"number",hass:this.hass,cardEntity:this.cardEntity??void 0,smooth:true,onOff:true,low:0,high:n?100:void 0,write:c(p=>{U(p)&&!U(l)&&this._plain.set(u,l),this._updateField(t,a,p)},"write"),unlink:c(()=>{const p=l?.map_range?.output?.[1],b=this._plain.get(u)??(typeof p=="number"?p:i);this._plain.delete(u),this._updateField(t,a,b)},"unlink")},d)}_addZone(){const e=this._toArray();let t=e.length+1;for(;e.some(a=>a.name===`zone_${t}`);)t++;e.push({name:`zone_${t}`,x:0,y:0,width:100,height:50}),this._expandedIndex=e.length-1,this._emit(e)}_deleteZone(e,t){e.stopPropagation();const a=this._toArray();a.splice(t,1),this._expandedIndex>=a.length&&(this._expandedIndex=null),this._emit(a)}_moveZone(e,t,a){e.stopPropagation();const s=this._toArray(),i=t+a;i<0||i>=s.length||([s[t],s[i]]=[s[i],s[t]],this._expandedIndex=i,this._emit(s))}_updateField(e,t,a){const s=this._toArray();s[e]={...s[e],[t]:a},this._emit(s)}_rename(e,t){const a=this._toArray();a[e]={...a[e],name:t},this._emit(a)}_toggleUnits(e,t){const a=this._toArray(),s=a[e],i=c(d=>d!==null&&typeof d=="object","follows"),n=c((d,h,u)=>i(d)?d:d??(i(h)?h:h!=null?Math.round(h*5):u),"px"),l=c((d,h,u)=>i(d)?d:d??(i(h)?h:h!=null?parseFloat((h/5).toFixed(1)):u),"pc");t?a[e]={name:s.name,x_percent:l(s.x_percent,s.x,0),y_percent:l(s.y_percent,s.y,0),width_percent:l(s.width_percent,s.width,50),height_percent:l(s.height_percent,s.height,100)}:a[e]={name:s.name,x:n(s.x,s.x_percent,0),y:n(s.y,s.y_percent,0),width:n(s.width,s.width_percent,100),height:n(s.height,s.height_percent,50)},this._emit(a)}render(){const e=this._toArray();return o`
            <div class="zone-editor">

                <ha-button class="add-button" @click=${this._addZone}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Zone
                </ha-button>

                ${e.length===0?this._renderEmptyState():o`
                    <div class="editor-list">
                        ${e.map((t,a)=>this._renderItem(t,a,e.length))}
                    </div>
                `}

            </div>
        `}_renderEmptyState(){return o`
            <div class="empty-state">
                <div class="empty-state-title">No custom zones defined</div>
                <div class="empty-state-desc">
                    Custom zones let you define named rectangular areas that text fields
                    can target via <code>zone:</code>. They can override auto-calculated
                    card zones (e.g. <code>body</code>) or add entirely new ones.
                </div>
            </div>
        `}_renderItem(e,t,a){const s=this._expandedIndex===t,i=this._isPercent(e);return o`
            <div class="editor-item">

                <div class="editor-item-header"
                     @click=${()=>{this._expandedIndex=s?null:t,this.requestUpdate()}}>

                    <ha-icon class="editor-item-icon" icon="mdi:vector-rectangle"></ha-icon>

                    <div class="editor-item-info">
                        <div class="editor-item-title">${e.name||"(unnamed)"}</div>
                        <div class="editor-item-subtitle">${this._subtitle(e)}</div>
                    </div>

                    <div class="editor-item-actions">
                        <ha-icon-button
                            .label=${"Move Up"}
                            .disabled=${t===0}
                            @click=${n=>this._moveZone(n,t,-1)}>
                            <ha-icon icon="mdi:arrow-up"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            .label=${"Move Down"}
                            .disabled=${t===a-1}
                            @click=${n=>this._moveZone(n,t,1)}>
                            <ha-icon icon="mdi:arrow-down"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            .label=${"Delete"}
                            @click=${n=>this._deleteZone(n,t)}>
                            <ha-icon icon="mdi:delete"></ha-icon>
                        </ha-icon-button>
                    </div>

                    <ha-icon
                        class="expand-icon ${s?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>

                </div>

                ${s?this._renderItemContent(e,t,i):m}

            </div>
        `}_renderItemContent(e,t,a){return o`
            <div class="editor-item-content">

                <!-- Zone name -->
                <div class="form-row">
                    <ha-selector
                        .selector=${{text:{}}}
                        .value=${e.name}
                        .label=${"Zone name: referenced as zone: in text fields"}
                        @value-changed=${s=>this._rename(t,s.detail.value)}>
                    </ha-selector>
                </div>

                <!-- Unit mode toggle -->
                <div class="unit-row">
                    <span>Units:</span>
                    <div class="unit-select">
                        <ha-selector
                            .selector=${{select:{options:[{value:"px",label:"Pixels (px)"},{value:"percent",label:"Percent (%)"}],mode:"dropdown"}}}
                            .value=${a?"percent":"px"}
                            @value-changed=${s=>this._toggleUnits(t,s.detail.value==="percent")}>
                        </ha-selector>
                    </div>
                </div>

                <!-- Dimension inputs — px mode -->
                ${a?m:o`
                    <div class="dim-grid">
                        ${this._renderBound(e,t,"x","X  (left edge)",0)}
                        ${this._renderBound(e,t,"y","Y  (top edge)",0)}
                        ${this._renderBound(e,t,"width","Width",100)}
                        ${this._renderBound(e,t,"height","Height",50)}
                    </div>
                `}

                <!-- Dimension inputs — percent mode -->
                ${a?o`
                    <div class="dim-grid">
                        ${this._renderBound(e,t,"x_percent","X  (left edge)",0)}
                        ${this._renderBound(e,t,"y_percent","Y  (top edge)",0)}
                        ${this._renderBound(e,t,"width_percent","Width",50)}
                        ${this._renderBound(e,t,"height_percent","Height",100)}
                    </div>
                `:m}

                <div class="help-text">
                    Reference this zone in any text field with <code>zone: ${e.name||"zone_name"}</code>.
                    Percent values are resolved against the card's rendered pixel size at runtime.
                    You can also mix units per axis (e.g. <code>x: 10</code> with <code>height_percent: 100</code>).
                </div>

            </div>
        `}};c(wt,"LCARdSZoneListEditor");let Ie=wt;customElements.get("lcards-zone-list-editor")||customElements.define("lcards-zone-list-editor",Ie);const ce=k`
  .launcher {
    background: var(--primary-background-color);
    border: var(--ha-border-width-sm) solid var(--divider-color);
    border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
    padding: var(--ha-space-5) var(--ha-space-6);
    margin-bottom: var(--lcards-section-spacing, var(--ha-space-4));
    box-shadow: var(--ha-box-shadow-s);
  }
  .launcher-head {
    display: flex;
    align-items: center;
    gap: var(--ha-space-3);
    margin: 0 0 var(--ha-space-2);
  }
  .launcher-head ha-icon {
    --mdc-icon-size: 24px;
    color: var(--primary-color);
    flex: none;
  }
  .launcher-head h3 {
    margin: 0;
    font-size: var(--ha-font-size-xl);
    font-weight: var(--ha-font-weight-medium);
    color: var(--primary-text-color);
  }
  .launcher-desc {
    margin: 0 0 var(--ha-space-3);
    font-size: var(--ha-font-size-m);
    line-height: 1.5;
    color: var(--secondary-text-color);
  }
  .launcher-stats {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ha-space-1) var(--ha-space-4);
    margin: 0 0 var(--ha-space-4);
    font-size: var(--ha-font-size-m);
    color: var(--primary-text-color);
  }
  .launcher-stats strong {
    font-weight: var(--ha-font-weight-medium);
  }
  .launcher-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--ha-space-2);
    padding-top: var(--ha-space-3);
    border-top: var(--ha-border-width-sm) solid var(--divider-color);
  }
`;function de({icon:r,title:e,description:t,stats:a=[],actions:s}){return o`
    <div class="launcher">
      <div class="launcher-head">
        <ha-icon icon=${r}></ha-icon>
        <h3>${e}</h3>
      </div>
      <p class="launcher-desc">${t}</p>
      ${a.length?o`
        <div class="launcher-stats">
          ${a.map(i=>o`<span><strong>${i.value}</strong> ${i.label}</span>`)}
        </div>
      `:m}
      <div class="launcher-actions">
        ${s.map((i,n)=>o`
          <ha-button variant="brand" appearance=${n===0?"accent":"outlined"} @click=${i.onClick}>
            <ha-icon icon=${i.icon} slot="start"></ha-icon>
            ${i.label}
          </ha-button>
        `)}
      </div>
    </div>
  `}c(de,"renderLauncher");const li=ht;function ci(r){return[...r?.resolution_chain??[]].reverse().find(a=>a.step==="value")?.value??r?.resolved_value}c(ci,"tokenValue");function di(r){return Object.entries(r?.theme_tokens??{}).map(([e,t])=>({path:e,value:ci(t),fields:t.used_by_fields??[],overridden:(t.resolution_chain??[]).some(a=>a.step==="override")})).sort((e,t)=>e.path.localeCompare(t.path))}c(di,"cardTokens");const xt=class xt2 extends S{static get properties(){return{config:{type:Object},hass:{type:Object},_provenance:{type:Object,state:true},_cardFound:{type:Boolean,state:true}}}constructor(){super(),this.config=void 0,this.hass=void 0,this._provenance=null,this._cardFound=false,this._card=null,this._unsubscribe=null}static get styles(){return[M,ce,k`
            :host {
                display: block;
            }

            .tokens {
                display: flex;
                flex-direction: column;
                background: var(--primary-background-color);
                border-radius: var(--ha-border-radius-lg);
                padding: var(--ha-space-1) var(--ha-space-4);
            }

            .token {
                display: flex;
                align-items: center;
                gap: var(--ha-space-3);
                padding: var(--ha-space-2) 0;
                border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
            }

            .token:last-child {
                border-bottom: none;
            }

            .swatch {
                flex: none;
                width: 24px;
                height: 24px;
                border-radius: var(--ha-border-radius-sm);
                border: var(--ha-border-width-sm) solid var(--divider-color);
            }

            .swatch.none {
                display: flex;
                align-items: center;
                justify-content: center;
                border: none;
                color: var(--secondary-text-color);
                --mdc-icon-size: 18px;
            }

            .main {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 2px;
            }

            .path {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
                overflow-wrap: anywhere;
            }

            .sub {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                overflow-wrap: anywhere;
            }

            .sub code {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
            }

            .chip {
                padding: 1px var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                background: color-mix(in srgb, var(--warning-color) 22%, transparent);
                color: var(--primary-text-color);
                white-space: nowrap;
            }

            ha-icon-button {
                --ha-icon-button-size: 32px;
                --mdc-icon-size: 18px;
                color: var(--primary-color);
            }

            .empty {
                margin: 0;
            }
        `]}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribe?.(),this._unsubscribe=null,this._card=null}updated(e){e.has("config")&&this._load()}_load(){let e=null;try{e=this.config?window.lcards?.findCardByConfig?.(this.config):null}catch(t){v.debug("[CardThemeTab] No card for this config",{error:t?.message})}typeof e?.getProvenance!="function"&&(e=null),e!==this._card&&(this._unsubscribe?.(),this._unsubscribe=e?.subscribeProvenance?.(()=>this._read())??null,this._card=e),this._read()}_read(){this._cardFound=!!this._card,this._provenance=this._card?this._card.getProvenance():null}_openPanel(e){window.open(`${Ps}?tab=${e}`,"_blank","noopener")}render(){const e=di(this._provenance),t=e.filter(s=>s.overridden).length,a=window.lcards?.core?.themeManager?.getActiveTheme?.();return o`
            ${de({icon:"mdi:palette",title:"Theme",description:"The theme tokens this card uses and their values here. Browse every token, the alert mode lab and theme packs in the LCARdS panel.",stats:[...a?.name?[{value:a.name,label:"theme"}]:[],{value:e.length,label:e.length===1?"token on this card":"tokens on this card"},...t?[{value:t,label:"overridden"}]:[]],actions:[{label:"Open Theme Studio",icon:"mdi:palette-swatch",onClick:c(()=>this._openPanel("theme"),"onClick")},{label:"Pack Explorer",icon:"mdi:package-variant",onClick:c(()=>this._openPanel("packs"),"onClick")}]})}
            ${this._cardFound?e.length?o`<div class="tokens">${e.map(s=>this._renderToken(s))}</div>`:o`<p class="hint empty">This card uses no theme tokens.</p>`:o`<p class="hint empty">No rendered card for this config yet: the tokens come from the card editor's preview.</p>`}
        `}_renderToken(e){const t=`theme:${e.path}`;return o`
            <div class="token" data-path=${e.path}>
                ${li(e.value)?o`<span class="swatch" style=${te({background:e.value})}></span>`:o`<span class="swatch none"><ha-icon icon="mdi:palette-outline"></ha-icon></span>`}
                <div class="main">
                    <span class="path">${t}</span>
                    <span class="sub"><code>${e.value===void 0?"-":String(e.value)}</code>${e.fields.length?o` · ${e.fields.join(", ")}`:m}</span>
                </div>
                ${e.overridden?o`<span class="chip" title="Changed by a theme override">override</span>`:m}
                <ha-icon-button .label=${"Copy token"} title="Copy token" @click=${()=>K(t)}>
                    <ha-icon icon="mdi:content-copy"></ha-icon>
                </ha-icon-button>
            </div>
        `}};c(xt,"LCARdSCardThemeTab");let Re=xt;customElements.get("lcards-card-theme-tab")||customElements.define("lcards-card-theme-tab",Re);const kt=class kt2 extends S{static get properties(){return{columns:{type:Number},gap:{type:String}}}constructor(){super(),this.columns=2,this.gap="12px"}static get styles(){return k`
            :host {
                display: block;
                margin-bottom: 12px; /* Reduced from 16px for consistency */
            }

            .grid-layout {
                display: grid;
                gap: var(--grid-gap, 12px); /* Changed from 8px to 12px for tighter layout */
                grid-template-columns: var(--grid-columns, 1fr 1fr);
            }

            @media (max-width: 768px) {
                .grid-layout {
                    grid-template-columns: 1fr;
                }
            }

            ::slotted(*) {
                display: block;
            }

            /* Match legacy two-controls styling */
            ::slotted(lcards-form-field) {
                margin-bottom: 0;
            }
        `}render(){const e=Array(this.columns).fill("1fr").join(" ");return o`
            <div class="grid-layout" style="
                --grid-gap: ${this.gap};
                --grid-columns: ${e};
            ">
                <slot></slot>
            </div>
        `}};c(kt,"LCARdSGridLayout");let Fe=kt;customElements.get("lcards-grid-layout")||customElements.define("lcards-grid-layout",Fe);const Ct=class Ct2 extends S{static get properties(){return{editor:{type:Object},path:{type:String},properties:{type:Array},controlType:{type:String},controlConfig:{type:Object},columns:{type:Number},gap:{type:String},disabled:{type:Boolean}}}constructor(){super(),this.editor=null,this.path="",this.properties=[],this.controlType="number",this.controlConfig={},this.columns=2,this.gap="8px",this.disabled=false}static get styles(){return k`
            :host {
                display: block;
            }

            .object-editor {
                display: grid;
                gap: var(--grid-gap, 8px);
            }

            .object-editor.cols-1 {
                grid-template-columns: 1fr;
            }

            .object-editor.cols-2 {
                grid-template-columns: 1fr 1fr;
            }

            .object-editor.cols-3 {
                grid-template-columns: 1fr 1fr 1fr;
            }

            .object-editor.cols-4 {
                grid-template-columns: 1fr 1fr 1fr 1fr;
            }

            @media (max-width: 768px) {
                .object-editor.cols-2,
                .object-editor.cols-3,
                .object-editor.cols-4 {
                    grid-template-columns: 1fr;
                }
            }

            @media (min-width: 769px) and (max-width: 1024px) {
                .object-editor.cols-3,
                .object-editor.cols-4 {
                    grid-template-columns: 1fr 1fr;
                }
            }

            .property-field {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }

            .property-label {
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                color: var(--secondary-text-color, #727272);
                padding: 0 8px;
            }

            .property-control {
                padding: 2px 8px;
            }

            ha-selector {
                width: 100%;
            }
        `}render(){return this.querySelector("[slot]")||this.children.length>0?this._renderSlottedMode():this._renderAutoGeneratedMode()}_renderAutoGeneratedMode(){return!this.editor||!this.path||!this.properties.length?o`
                <ha-alert alert-type="error">
                    Object editor requires 'editor', 'path', and 'properties'
                </ha-alert>
            `:o`
            <div
                class="object-editor cols-${this.columns}"
                style="--grid-gap: ${this.gap}">
                ${this.properties.map(e=>this._renderProperty(e))}
            </div>
        `}_renderSlottedMode(){return o`
            <div
                class="object-editor cols-${this.columns}"
                style="--grid-gap: ${this.gap}">
                <slot></slot>
            </div>
        `}_renderProperty(e){const t=`${this.path}.${e}`,a=this._formatPropertyLabel(e),s=this.editor._getConfigValue(t);return o`
            <div class="property-field">
                <div class="property-label">${a}</div>
                <div class="property-control">
                    ${this._renderControl(t,s)}
                </div>
            </div>
        `}_renderControl(e,t){switch(this.controlType){case"number":return this._renderNumberControl(e,t);case"text":return this._renderTextControl(e,t);case"boolean":return this._renderBooleanControl(e,t);case"select":return this._renderSelectControl(e,t);default:return this._renderTextControl(e,t)}}_renderNumberControl(e,t){const a={mode:"box",...this.controlConfig};return o`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{number:a}}
                .value=${t??a.min??0}
                .disabled=${this.disabled}
                @value-changed=${s=>this._handleValueChange(e,s)}>
            </ha-selector>
        `}_renderTextControl(e,t){return o`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{text:this.controlConfig}}
                .value=${t||""}
                .disabled=${this.disabled}
                @value-changed=${a=>this._handleValueChange(e,a)}>
            </ha-selector>
        `}_renderBooleanControl(e,t){return o`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{boolean:{}}}
                .value=${t??false}
                .disabled=${this.disabled}
                @value-changed=${a=>this._handleValueChange(e,a)}>
            </ha-selector>
        `}_renderSelectControl(e,t){const a={mode:"dropdown",...this.controlConfig};return o`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{select:a}}
                .value=${t||""}
                .disabled=${this.disabled}
                @value-changed=${s=>this._handleValueChange(e,s)}>
            </ha-selector>
        `}_handleValueChange(e,t){if(this.disabled)return;const a=t.detail.value;this.editor._setConfigValue(e,a),this.dispatchEvent(new CustomEvent("property-changed",{detail:{path:e,value:a},bubbles:true,composed:true}))}_formatPropertyLabel(e){return e.split(/[-_]/).map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" ")}};c(Ct,"LCARdSObjectEditor");let Be=Ct;customElements.get("lcards-object-editor")||customElements.define("lcards-object-editor",Be);/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const re=c((r,e)=>{const t=r._$AN;if(t===void 0)return false;for(const a of t)a._$AO?.(e,false),re(a,e);return true},"s"),ve=c(r=>{let e,t;do{if((e=r._$AM)===void 0)break;t=e._$AN,t.delete(r),r=e}while(t?.size===0)},"o$1"),Za=c(r=>{for(let e;e=r._$AM;r=e){let t=e._$AN;if(t===void 0)e._$AN=t=new Set;else if(t.has(r))break;t.add(r),pi(e)}},"r");function hi(r){this._$AN!==void 0?(ve(this),this._$AM=r,Za(this)):this._$AM=r}c(hi,"h$1");function ui(r,e=false,t=0){const a=this._$AH,s=this._$AN;if(s!==void 0&&s.size!==0)if(e)if(Array.isArray(a))for(let i=t;i<a.length;i++)re(a[i],false),ve(a[i]);else a!=null&&(re(a,false),ve(a));else re(this,r)}c(ui,"n$1");const pi=c(r=>{r.type==$s.CHILD&&(r._$AP??=ui,r._$AQ??=hi)},"c"),St=class St2 extends ys{constructor(){super(...arguments),this._$AN=void 0}_$AT(e,t,a){super._$AT(e,t,a),Za(this),this.isConnected=e._$AU}_$AO(e,t=true){e!==this.isConnected&&(this.isConnected=e,e?this.reconnected?.():this.disconnected?.()),t&&(re(this,e),ve(this))}setValue(e){if(_s(this._$Ct))this._$Ct._$AI(e,this);else{const t=[...this._$Ct._$AH];t[this._$Ci]=e,this._$Ct._$AI(t,this,0)}}disconnected(){}reconnected(){}};c(St,"f");let Le=St;/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const fi=c(()=>new Ve,"e"),At=class At2{};c(At,"h");let Ve=At;const Se=new WeakMap,mi=ws(class extends Le{render(r){return m}update(r,[e]){const t=e!==this.G;return t&&this.rt(void 0),(t||this.lt!==this.ct)&&(this.G=e,this.ht=r.options?.host,this.rt(this.ct=r.element)),m}rt(r){if(this.G!==void 0)if(this.isConnected||(r=void 0),typeof this.G=="function"){const e=this.ht??globalThis;let t=Se.get(e);t===void 0&&(t=new WeakMap,Se.set(e,t)),t.get(this.G)!==void 0&&this.G.call(this.ht,void 0),t.set(this.G,r),r!==void 0&&this.G.call(this.ht,r)}else this.G.value=r}get lt(){return typeof this.G=="function"?Se.get(this.ht??globalThis)?.get(this.G):this.G?.value}disconnected(){this.lt===this.ct&&this.rt(void 0)}reconnected(){this.rt(this.ct)}}),Xa=k`
  .datasources-list {
    display: flex;
    flex-direction: column;
    gap: var(--ha-space-3);
    --lcards-section-spacing: 0;
  }

  .datasource-details {
    padding: var(--ha-space-2);
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    gap: var(--ha-space-3);
    padding: 6px 0;
    border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
  }

  .info-row:last-of-type {
    border-bottom: none;
  }

  .info-row .label {
    font-weight: var(--ha-font-weight-medium);
    color: var(--secondary-text-color);
  }

  .info-row .value {
    color: var(--primary-text-color);
    font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
    text-align: right;
    overflow-wrap: anywhere;
  }

  .info-row .value.name {
    font-weight: var(--ha-font-weight-medium);
    color: var(--primary-color);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ha-space-1);
    justify-content: flex-end;
  }

  .chip {
    padding: 2px var(--ha-space-2);
    border-radius: var(--ha-border-radius-pill);
    background: color-mix(in srgb, var(--primary-color) 18%, transparent);
    color: var(--primary-text-color);
    font-size: var(--ha-font-size-s);
    font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
  }

  .chip.auto {
    background: color-mix(in srgb, var(--warning-color, #ff9800) 22%, transparent);
  }

  .action-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ha-space-2);
    margin-top: var(--ha-space-3);
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--ha-space-2);
    padding: var(--ha-space-10) var(--ha-space-6);
    text-align: center;
    color: var(--secondary-text-color);
  }

  .empty-state ha-icon {
    --mdc-icon-size: 48px;
    color: var(--disabled-text-color);
  }

  .empty-state p {
    margin: 0;
  }
`,Tt=class Tt2 extends S{static get properties(){return{editor:{type:Object},config:{type:Object},hass:{type:Object},_expandedSources:{state:true}}}constructor(){super(),this.config,this._expandedSources=new Set}static get styles(){return[M,Xa,k`
      :host {
        display: block;
      }
    `]}render(){const e=this.config?.data_sources||{},t=Object.keys(e);return t.length===0?o`
        <div class="empty-state">
          <ha-icon icon="mdi:database-off-outline"></ha-icon>
          <p>This card has no data sources.</p>
          <p class="hint">Add one, or write them on the YAML tab.</p>
        </div>
      `:o`
      <div class="datasources-list">
        ${t.map(a=>this._renderDataSource(a,e[a]))}
      </div>
    `}_renderDataSource(e,t){const a=this._expandedSources.has(e);return o`
      <lcards-form-section
        header="${e}"
        secondary="${t.entity||"No entity"}"
        icon="mdi:database"
        ?expanded=${a}
        ?outlined=${true}
        headerLevel="4"
        @expanded-changed=${s=>this._toggleExpanded(e,s)}>

        ${a?o`
          <div class="datasource-details">
            <div class="info-row">
              <span class="label">Name</span>
              <span class="value name">${e}</span>
            </div>

            <!-- Basic Info -->
            <div class="info-row">
              <span class="label">Entity</span>
              <span class="value">${t.entity||"N/A"}</span>
            </div>

            ${t.attribute?o`
              <div class="info-row">
                <span class="label">Attribute</span>
                <span class="value">${t.attribute}</span>
              </div>
            `:""}

            <div class="info-row">
              <span class="label">Window</span>
              <span class="value">${t.window_seconds??t.windowSeconds??60}s</span>
            </div>

            <!-- Processors -->
            ${t.processing?o`
              <div class="info-row">
                <span class="label">Processors</span>
                <span class="value">${Object.keys(t.processing).length}</span>
              </div>
            `:""}

            <!-- History preload (on by default) -->
            <div class="info-row">
              <span class="label">History</span>
              <span class="value">${J(t).enabled?`last ${J(t).hours} h preloaded`:"not preloaded"}</span>
            </div>

            <!-- Edit and Remove Actions -->
            <div class="action-buttons">
              <ha-button
                @click=${()=>this._handleInspect(e)}>
                <ha-icon icon="mdi:magnify" slot="start"></ha-icon>
                Inspect
              </ha-button>
              <ha-button
                @click=${()=>this._handleEdit(e,t)}>
                <ha-icon icon="mdi:pencil" slot="start"></ha-icon>
                Edit
              </ha-button>
              <ha-button
                appearance="filled"
                variant="danger"
                @click=${()=>this._handleDelete(e)}>
                <ha-icon icon="mdi:delete" slot="start"></ha-icon>
                Remove
              </ha-button>
            </div>
          </div>
        `:""}
      </lcards-form-section>
    `}_toggleExpanded(e,t){t.detail.expanded?this._expandedSources.add(e):this._expandedSources.delete(e),this.requestUpdate()}_handleInspect(e){this.dispatchEvent(new CustomEvent("inspect-source",{detail:{sourceName:e},bubbles:true,composed:true}))}_handleEdit(e,t){this.dispatchEvent(new CustomEvent("edit-datasource",{detail:{name:e,config:t},bubbles:true,composed:true}))}_handleDelete(e){this.dispatchEvent(new CustomEvent("delete-datasource",{detail:{name:e},bubbles:true,composed:true}))}};c(Tt,"LCARdSCardDataSourcesList");let Ue=Tt;customElements.get("lcards-card-datasources-list")||customElements.define("lcards-card-datasources-list",Ue);const Ot=class Ot2 extends S{static get properties(){return{hass:{type:Object},_stats:{type:Object,state:true}}}constructor(){super(),this._stats=null,this._refreshInterval=null}static get styles(){return[M,Xa,k`
      :host {
        display: block;
      }

      .intro {
        margin: var(--ha-space-3) 0;
      }
    `]}connectedCallback(){super.connectedCallback(),this._refreshStats(),this._refreshInterval=setInterval(()=>this._refreshStats(),5e3)}disconnectedCallback(){this._refreshInterval&&clearInterval(this._refreshInterval),super.disconnectedCallback()}_refreshStats(){const e=window.lcards?.core?.dataSourceManager;if(!e){this._stats=null;return}try{this._stats=e.getStats(),this.requestUpdate()}catch(t){v.error("❌ [GlobalDataSourcesPanel] Error fetching stats:",t)}}render(){if(!this._stats)return o`
        <lcards-message type="warning"
          message="The data source manager isn't running yet: it starts with the first LCARdS card on the page.">
        </lcards-message>
      `;const e=Object.entries(this._stats.sources||{});return e.length===0?o`
        <div class="empty-state">
          <ha-icon icon="mdi:database-off-outline"></ha-icon>
          <p>No data sources are running on this page.</p>
          <p class="hint">They appear here when cards create them.</p>
        </div>
      `:o`
      <p class="hint intro">Every data source running on this page, shared by all its cards. Read-only; updates every few seconds.</p>
      <div class="datasources-list">
        ${e.map(([t,a])=>this._renderGlobalSource(t,a))}
      </div>
    `}_renderGlobalSource(e,t){const a=t.autoCreated||false,s=t.usedByCards||[],i=t.buffer?.size||0,n=t.processors?.size||0;return o`
      <lcards-form-section
        header=${e}
        secondary=${t.config?.entity||"-"}
        icon=${a?"mdi:auto-fix":"mdi:database"}
        ?outlined=${true}
        headerLevel="4">
        <div class="datasource-details">
          <div class="info-row">
            <span class="label">Created</span>
            <span class="chips"><span class="chip ${a?"auto":""}">${a?"automatically (from a template or chart)":"from a card config"}</span></span>
          </div>
          <div class="info-row">
            <span class="label">Entity</span>
            <span class="value">${t.config?.entity||"-"}</span>
          </div>
          <div class="info-row">
            <span class="label">Window</span>
            <span class="value">${t.config?.windowSeconds||60}s</span>
          </div>
          ${n>0?o`
            <div class="info-row">
              <span class="label">Processors</span>
              <span class="value">${n}</span>
            </div>
          `:""}
          <div class="info-row">
            <span class="label">Buffer</span>
            <span class="value">${i} points</span>
          </div>
          <div class="info-row">
            <span class="label">Used by</span>
            ${s.length?o`<span class="chips">${s.map(l=>o`<span class="chip">${l}</span>`)}</span>`:o`<span class="value">no cards</span>`}
          </div>
          ${t.sourceCard?o`
            <div class="info-row">
              <span class="label">Defined in</span>
              <span class="value">${t.sourceCard}</span>
            </div>
          `:""}
          ${t.lastUpdate?o`
            <div class="info-row">
              <span class="label">Last update</span>
              <span class="value">${this._formatTimestamp(t.lastUpdate)}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>
    `}_formatTimestamp(e){const t=Math.floor((Date.now()-e)/1e3);if(t<60)return`${t}s ago`;const a=Math.floor(t/60);return a<60?`${a}m ago`:`${Math.floor(a/60)}h ago`}};c(Ot,"LCARdSGlobalDataSourcesPanel");let Ke=Ot;customElements.get("lcards-global-datasources-panel")||customElements.define("lcards-global-datasources-panel",Ke);const xe=k`
    /* Dialog Sizing - Web Awesome ha-dialog uses --ha-dialog-* CSS properties */
    ha-dialog {
        --ha-dialog-width-md: min(95vw, 95vw);
        --ha-dialog-width-lg: min(95vw, 95vw);
        --ha-dialog-min-height: 90vh;
        --ha-dialog-max-height: 90vh;
    }

    /* Ensure ha-dialog's internal structure respects height */
    ha-dialog::part(dialog) {
        max-height: 90vh;
        display: flex;
        flex-direction: column;
    }

    /* ha-dialog::part(body) is the scrollable body container in WA-based ha-dialog */
    ha-dialog::part(body) {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;
    }

    /* Footer: HA lays it out as a flex row aligned to the end (Cancel, then
       the brand Save). Secondary actions (Documentation, Reset) go in a
       .footer-start group, which sits at the left. */
    .footer-start {
        display: flex;
        align-items: center;
        gap: var(--ha-space-3);
        margin-inline-end: auto;
    }

    /* The ha-dialog needs the flexcontent attribute: it makes HA's own .body
       a flex column, so .dialog-content (and the inset) fill the fixed dialog
       height instead of shrinking to a short tab's content.

       .dialog-content is the direct light-DOM child slotted into that body —
       without its own flex sizing it defaults to its content's natural
       height, which can exceed the body and force the *whole dialog* to
       scroll instead of just .tab-content. Keeping it in the same flex chain
       (flex:1, min-height:0, overflow:hidden) means only .tab-content (which
       opts in below) ever actually scrolls; the tab headers and canvas
       toolbar stay put.

       font-family: Home Assistant's panel typography (as haStyle and the
       config panel host). Without it LCARdS text inherits the page's
       hardcoded Roboto while HA controls follow the theme font (Antonio
       under HA-LCARS), so one studio showed two fonts. */
    .dialog-content {
        font-family: var(--ha-font-family-body);
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        min-height: 0;
    }

    /* Split Panel Layout (50/50 ratio - balanced config and preview) */
    .studio-layout {
        flex: 1;
        display: grid;
        grid-template-columns: 50% 50%;
        gap: 0;
        overflow: hidden;
        background: var(--primary-background-color);
        min-height: 0;
        border-radius: var(--ha-card-border-radius, 12px);
    }

    .config-panel {
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border-right: 2px solid var(--divider-color);
        min-height: 0;
    }

    /* Tab content scrolling */
    /* .tab-content (the scrolling tab body) is defined below with its padding. */

    /* Never scrolls — always consumes exactly the space it's given. Overflow
       within the canvas is handled by d3-zoom pan/zoom, not a scrollbar. */
    .preview-panel {
        position: relative;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        min-height: 0;
    }

    /* Floating Toolbar Pattern — a dark scrim is still needed here for icon
       legibility over arbitrary base_svg/canvas content behind it, but tinted
       with the theme's own accent color (rather than flat neutral black)
       so it reads as part of the LCARdS palette, matching the
       rgba(var(--rgb-primary-color, ...), alpha) pattern already used
       elsewhere in the Studio dialogs (e.g. lcards-data-grid-studio-dialog.js). */
    .canvas-toolbar {
        position: absolute;
        top: 12px;
        right: 12px;
        max-width: calc(100% - 24px);
        display: flex;
        gap: 8px;
        background: color-mix(in srgb, rgba(var(--rgb-primary-color, 3, 169, 244), 0.9) 12%, rgba(0, 0, 0, 0.8) 88%);
        backdrop-filter: blur(8px);
        border-radius: 20px;
        padding: 8px;
        box-shadow: var(--ha-box-shadow-l);
        z-index: 1000;
        transition: all 0.3s ease;
    }

    .canvas-toolbar-toggle {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--primary-color);
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        flex-shrink: 0;
    }

    .canvas-toolbar-toggle:hover {
        background: var(--primary-color);
        filter: brightness(1.2);
    }

    .canvas-toolbar-toggle ha-icon {
        --mdc-icon-size: 24px;
        color: white;
    }

    .canvas-toolbar-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
    }

    /* Groups related buttons into a visually distinct "chip" (e.g. Tools,
       Edit Mode, View aids, Overlay toggles) — a subtly lighter capsule
       floating within the toolbar's own dark pill, so it's clear at a glance
       which buttons belong together without relying on a thin, easy-to-miss
       divider line. Never splits across a wrap boundary — the whole group
       moves to the next row together. */
    .canvas-toolbar-group {
        display: flex;
        flex-wrap: nowrap;
        flex-shrink: 0;
        gap: 4px;
        align-items: center;
        background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.18);
        border: 1px solid rgba(var(--rgb-primary-color, 3, 169, 244), 0.32);
        /* Full pill, not a fixed radius — each group is always exactly one
           row tall (button height + padding), so this keeps the chip's end
           curvature concentric with the fully-round buttons inside it. */
        border-radius: var(--ha-border-radius-pill, 9999px);
        padding: 4px;
    }

    /* Group caption — sits inline as the first item in its group's row, next
       to the buttons (not stacked above them, so the group's height/pill
       shape never changes). Muted relative to the icons so it reads as a
       label, not another control. */
    .canvas-toolbar-group-label {
        font-size: var(--ha-font-size-xs);
        font-weight: var(--ha-font-weight-medium);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: white;
        opacity: 0.7;
        padding: 0 2px 0 8px;
        white-space: nowrap;
        flex-shrink: 0;
        user-select: none;
    }

    .canvas-toolbar-button {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
        border: 2px solid transparent;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        flex-shrink: 0;
    }

    .canvas-toolbar-button:hover {
        background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.3);
        border-color: var(--primary-color);
    }

    .canvas-toolbar-button.active {
        background: var(--primary-color);
        border-color: var(--primary-color);
    }

    .canvas-toolbar-button ha-icon {
        --mdc-icon-size: 20px;
        color: white;
    }

    /* Zoom Controls Pattern — same palette-tinted dark scrim as .canvas-toolbar above */
    .zoom-controls {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 8px;
        align-items: center;
        background: color-mix(in srgb, rgba(var(--rgb-primary-color, 3, 169, 244), 0.9) 12%, rgba(0, 0, 0, 0.85) 88%);
        backdrop-filter: blur(8px);
        border-radius: 24px;
        padding: 8px 16px;
        box-shadow: var(--ha-box-shadow-l);
        z-index: 1000;
    }

    .zoom-level {
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        color: white;
        min-width: 48px;
        text-align: center;
        user-select: none;
    }

    /* Tab Navigation */
    ha-tab-group {
        display: block;
        margin-bottom: 0;
        border-bottom: 2px solid var(--divider-color);
    }

    ha-tab-group-tab ha-icon {
        --mdc-icon-size: 18px;
        margin-right: 8px;
    }

    /* Tab Content - Independent Scrolling */
    .tab-content {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 16px;
        min-height: 0; /* Allow flex item to shrink */
    }

    /* Placeholder Content */
    .placeholder-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 48px 24px;
        text-align: center;
        color: var(--secondary-text-color);
    }

    .placeholder-content ha-icon {
        --mdc-icon-size: 64px;
        margin-bottom: 16px;
        opacity: 0.5;
    }

    .placeholder-title {
        font-size: var(--ha-font-size-xl);
        font-weight: var(--ha-font-weight-medium);
        margin: 0 0 12px 0;
    }

    .placeholder-description {
        font-size: var(--ha-font-size-m);
        margin: 0;
        max-width: 500px;
    }

    /* Responsive: the default 50/50 layout stacks. A studio that sets its own
       grid-template-columns must set grid-template-rows too, or it keeps these
       two rows beside its two columns (tests/editor/studio-layout-css.test.js). */
    @media (max-width: 1024px) {
        .studio-layout {
            grid-template-columns: 1fr;
            grid-template-rows: 1fr 1fr;
        }

        .config-panel {
            border-right: none;
            border-bottom: 2px solid var(--divider-color);
        }
    }
`,gi=new Set(["oldest","newest","window","t","duration_human","in_condition"]),ua=5;function vi(r,e){if(typeof e=="number")return Number.isFinite(e)?[[r,e]]:[];const t=Array.isArray(e)?e[e.length-1]:e;return!t||typeof t!="object"?[]:"duration_ms"in t?[[`${r} (min)`,t.duration_ms/6e4]]:Object.entries(t).filter(([a,s])=>!gi.has(a)&&typeof s=="number"&&Number.isFinite(s)).map(([a,s])=>[`${r}.${a}`,s])}c(vi,"numericFields");function bi(r){const e=c(a=>Number.isInteger(a)?String(a):Number(a.toPrecision(6)).toString(),"num");if(r==null)return"-";if(typeof r=="number")return Number.isFinite(r)?e(r):String(r);const t=Array.isArray(r)?r[r.length-1]:r;return t&&typeof t=="object"?Object.entries(t).filter(([a])=>!["oldest","newest","t"].includes(a)).map(([a,s])=>`${a}: ${typeof s=="number"?e(s):s}`).join(" · "):String(t)}c(bi,"formatResult");const pa=c(r=>r.reduce((e,t)=>Math.max(e,Math.abs(t.v)),0),"magnitude");function Qa(r,e,{entityState:t=null}={}){const a=[],s=r?.processing,i=(e??[]).filter(_=>Number.isFinite(_?.v)&&Number.isFinite(_?.t)),l={order:[],series:[{name:"raw",points:i,axis:0,raw:true}],latest:[],errors:a};if(s!==void 0&&(s===null||typeof s!="object"||Array.isArray(s)))return a.push("processing must be a map of processor names to processors."),l;for(const[_,x]of Object.entries(s??{}))!x||typeof x!="object"?a.push(`${_}: a processor needs a type, e.g. type: smooth.`):x.from!==void 0&&x.type!=="convert_unit"&&a.push(`${_}: "from" is not a chaining key (it is convert_unit's unit). Use input_source: <processor>.`);if(a.length)return l;const{capacity:d}=Ta(r),h=new xs(d),u={cfg:{entity:r?.entity},hass:{states:r?.entity&&t?{[r.entity]:t}:{}}},p=new ks(u,s??{});try{p.initialize(s??{},h)}catch(_){return a.push(_.message),l}const b=p._executionOrder??[],f=new Set,w=new Map,C=[{name:"raw",points:i,axis:0,raw:true}];for(const _ of i){h.push(_.t,_.v);const x=p.process(_.v,_.t,h);for(const T of b){x[T]!==null&&x[T]!==void 0&&f.add(T);for(const[P,D]of vi(T,x[T])){let N=w.get(P);N||(N={name:P,points:[],axis:0},w.set(P,N),C.push(N)),N.points.push({t:_.t,v:D})}}}const O=pa(i);for(const _ of C.slice(1)){const x=pa(_.points);O>0&&x>0&&(x/O>ua||O/x>ua)&&(_.axis=1)}const y=p.getStats().processorStats;for(const{key:_,stats:x}of y)x?.errors&&a.push(`${_}: ${x.errors} of ${x.executions+x.errors} samples failed (see the browser console).`);if(i.length)for(const _ of b)f.has(_)||a.push(`${_}: produced no values (check its settings).`);const A=b.map(_=>{const x=p.getProcessor(_),T=x?.getDependency()??null,P=(x?.getDependencies?.()??[]).filter(D=>D!==T);return{key:_,type:x?.type??"",input:[T??"raw",...P].join(" + "),value:bi(p.processorResults.get(_))}});return{order:b,series:C,latest:A,errors:a}}c(Qa,"runProcessorPreview");const yi=W(Z.processors),es=[{type:"smooth",label:"Smooth",description:"Reduce noise: exponential, moving average or gaussian",defaults:{method:"exponential",alpha:.3}},{type:"scale",label:"Scale",description:"Map an input range to an output range (optionally curved)",defaults:{input_range:[0,100],output_range:[0,1]}},{type:"convert_unit",label:"Convert unit",description:"Unit conversion, e.g. °C to °F or W to kW",defaults:{from:"c",to:"f"}},{type:"round",label:"Round",description:"Round to a number of decimals (round, floor or ceil)",defaults:{precision:1}},{type:"clamp",label:"Clamp",description:"Keep the value within a minimum and maximum",defaults:{min:0,max:100}},{type:"delta",label:"Delta",description:"Change since the previous value",defaults:{}},{type:"rate",label:"Rate",description:"Rate of change per second, minute or hour",defaults:{unit:"per_hour"}},{type:"statistics",label:"Statistics",description:"Min, max, mean and more over a time window",defaults:{window:"1h",stats:["min","max","mean"]}},{type:"trend",label:"Trend",description:"Increasing, decreasing or stable (a word, not charted)",defaults:{samples:5,threshold:.01}},{type:"threshold",label:"Threshold",description:"Two outputs (1/0 by default) either side of a threshold",defaults:{threshold:0,hysteresis:0}},{type:"duration",label:"Duration",description:"Time spent while a condition holds",defaults:{condition:"> 0"}},{type:"expression",label:"Expression",description:"A JavaScript expression of value, sources and Math",defaults:{expression:"value"}}],he=c(r=>es.find(e=>e.type===r),"processorType"),_i=c(r=>`${yi}#${String(r).replace(/_/g,"-")}`,"processorDocsUrl"),ts=[{label:"Temperature",units:[["c","°C"],["f","°F"],["k","K"]]},{label:"Power",units:[["w","W"],["kw","kW"],["mw","MW"],["gw","GW"]]},{label:"Energy",units:[["wh","Wh"],["kwh","kWh"],["mwh","MWh"],["j","J"]]},{label:"Distance",units:[["mm","mm"],["cm","cm"],["m","m"],["km","km"],["in","in"],["ft","ft"],["yd","yd"],["mi","mi"]]},{label:"Speed",units:[["ms","m/s"],["kmh","km/h"],["mph","mph"],["knot","kn"]]},{label:"Pressure",units:[["hpa","hPa"],["bar","bar"],["psi","psi"],["mmhg","mmHg"],["inhg","inHg"]]},{label:"Data",units:[["b","B"],["kb","kB"],["mb","MB"],["gb","GB"],["tb","TB"]]},{label:"Volume",units:[["ml","mL"],["l","L"],["gal","gal"]]},{label:"Mass",units:[["g","g"],["kg","kg"],["lb","lb"],["oz","oz"]]},{label:"Light",units:[["brightness","brightness (0-255)"],["percent","percent (0-100)"]]}];function fa(r=null){return ts.flatMap(e=>e.units.filter(([t])=>!r||r.includes(t)).map(([t,a])=>({value:t,label:`${e.label}: ${a}`})))}c(fa,"unitOptions");function ma(r){return ts.flatMap(e=>e.units.map(([t])=>t)).filter(e=>{if(e===r)return false;try{return new Cs({key:"check",type:"convert_unit",from:r,to:e}),true}catch{return false}})}c(ma,"unitTargets");function $i(r,e,t){if(!r?.[e]||!t||t===e||r[t])return r;const a={};for(const[s,i]of Object.entries(r)){const n={...i};n.input_source===e&&(n.input_source=t),Array.isArray(n.sources)&&(n.sources=n.sources.map(l=>l===e?t:l)),a[s===e?t:s]=n}return a}c($i,"renameProcessor");function ga(r,e){const t=String(e||"processor").toLowerCase().replace(/[^a-z0-9_]/g,"_");if(!r?.[t])return t;let a=2;for(;r[`${t}_${a}`];)a++;return`${t}_${a}`}c(ga,"uniqueProcessorKey");const as=/^[a-z_][a-z0-9_]*$/,wi=Oa.additionalProperties.properties.processing.additionalProperties,Ae="__raw__",xi=[["min","Minimum"],["max","Maximum"],["mean","Mean"],["median","Median"],["std_dev","Standard deviation"],["q1","Q1 (25th percentile)"],["q3","Q3 (75th percentile)"],["range","Range (max - min)"],["count","Count"],["sum","Sum"]],Et=class Et2 extends S{static get properties(){return{hass:{attribute:false},processorKey:{type:String},config:{attribute:false},processorKeys:{attribute:false},latestValue:{type:String},_yaml:{state:true},_yamlError:{state:true},_nameError:{state:true}}}constructor(){super(),this.hass=void 0,this.processorKey="",this.config={},this.processorKeys=[],this.latestValue="",this._yaml=null,this._yamlError="",this._nameError=""}static get styles(){return k`
      :host {
        display: block;
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ha-space-2);
        margin-bottom: var(--ha-space-3);
      }
      .type {
        padding: 2px var(--ha-space-2);
        border-radius: var(--ha-border-radius-pill);
        background: var(--primary-color);
        color: var(--text-primary-color);
        font-size: var(--ha-font-size-s);
        font-weight: var(--ha-font-weight-medium);
      }
      .description {
        flex: 1 1 200px;
        font-size: var(--ha-font-size-m);
        color: var(--secondary-text-color);
      }
      .description a {
        color: var(--primary-color);
      }
      .fields {
        display: grid;
        gap: var(--ha-space-3);
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--ha-space-3);
      }
      @media (max-width: 600px) {
        .row {
          grid-template-columns: 1fr;
        }
      }
      ha-selector {
        display: block;
      }
      .help {
        margin-top: calc(var(--ha-space-2) * -1);
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
      }
      .help code {
        font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
      }
      .latest {
        font-size: var(--ha-font-size-m);
        color: var(--secondary-text-color);
      }
      .latest strong {
        color: var(--primary-text-color);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ha-space-2);
        margin-top: var(--ha-space-4);
      }
      .error {
        color: var(--error-color);
        font-size: var(--ha-font-size-s);
      }
    `}willUpdate(e){e.has("processorKey")&&e.get("processorKey")!==void 0&&(this._yaml=null,this._yamlError="",this._nameError="")}render(){const e=this.config?.type,t=he(e);return o`
      <div class="head">
        <span class="type">${t?.label??e}</span>
        <span class="description">
          ${t?.description??""}
          <a href=${_i(e)} target="_blank" rel="noreferrer">Docs</a>
        </span>
      </div>

      <div class="fields">
        <ha-selector
          .hass=${this.hass}
          .selector=${{text:{}}}
          .label=${"Name"}
          .value=${this.processorKey}
          .helper=${"Used in templates as {source.name} and by other processors as their input"}
          @value-changed=${this._rename}>
        </ha-selector>
        ${this._nameError?o`<div class="error">${this._nameError}</div>`:m}

        ${this._renderInput()}

        ${this._yaml===null?this._renderTypeFields(e):this._renderYaml()}

        ${this.latestValue?o`<div class="latest">Latest value in the preview: <strong>${this.latestValue}</strong></div>`:m}
      </div>

      <div class="actions">
        <ha-button appearance="plain" @click=${this._toggleYaml}>
          <ha-icon icon=${this._yaml===null?"mdi:code-braces":"mdi:form-select"} slot="start"></ha-icon>
          ${this._yaml===null?"Edit as YAML":"Back to the form"}
        </ha-button>
        <ha-button appearance="plain" @click=${()=>this._fire("processor-duplicate",{key:this.processorKey})}>
          <ha-icon icon="mdi:content-copy" slot="start"></ha-icon>
          Duplicate
        </ha-button>
        <ha-button appearance="plain" variant="danger" @click=${()=>this._fire("processor-delete",{key:this.processorKey})}>
          <ha-icon icon="mdi:delete" slot="start"></ha-icon>
          Delete
        </ha-button>
      </div>
    `}_renderInput(){const e=this.processorKeys.filter(t=>t!==this.processorKey);return o`
      <ha-selector
        .hass=${this.hass}
        .selector=${{select:{mode:"dropdown",options:[{value:Ae,label:"(Raw entity value)"},...e.map(t=>({value:t,label:t}))]}}}
        .label=${"Input"}
        .required=${false}
        .value=${this.config?.input_source??Ae}
        .helper=${"What this processor works on: the raw value, or another processor's output (input_source)"}
        @value-changed=${t=>this._set("input_source",t.detail.value===Ae?"":t.detail.value)}>
      </ha-selector>
    `}_num(e,t,a,s={}){return o`
      <ha-selector
        .hass=${this.hass}
        .selector=${{number:{mode:s.mode??"box",step:s.step??"any",...s.min!==void 0&&{min:s.min},...s.max!==void 0&&{max:s.max}}}}
        .label=${t}
        .value=${this.config?.[e]??a}
        @value-changed=${i=>this._set(e,i.detail.value)}>
      </ha-selector>
    `}_select(e,t,a,s,i={}){return o`
      <ha-selector
        .hass=${this.hass}
        .selector=${{select:{mode:"dropdown",options:a,...i}}}
        .label=${t}
        .required=${false}
        .value=${this.config?.[e]??s}
        @value-changed=${n=>this._set(e,n.detail.value)}>
      </ha-selector>
    `}_text(e,t,a="",s=""){return o`
      <ha-selector
        .hass=${this.hass}
        .selector=${{text:{}}}
        .label=${t}
        .helper=${s}
        .value=${this.config?.[e]??a}
        @value-changed=${i=>this._set(e,i.detail.value)}>
      </ha-selector>
    `}_renderTypeFields(e){const t=this.config??{};switch(e){case"smooth":{const a=t.method??"exponential";return o`
          ${this._select("method","Method",[{value:"exponential",label:"Exponential (weights recent values)"},{value:"moving_average",label:"Moving average (last N samples)"},{value:"gaussian",label:"Gaussian (bell-weighted last N samples)"}],"exponential")}
          ${a==="exponential"?o`${this._num("alpha","Alpha",.3,{mode:"slider",min:.01,max:1,step:.01})}
                <div class="help">Lower is smoother but lags more; higher follows the value closely.</div>`:o`${this._num("window","Window (samples)",10,{min:2,step:1})}`}
        `}case"scale":return o`
          <div class="row">${this._range("input_range","Input",[0,100])}</div>
          <div class="row">${this._range("output_range","Output",[0,1])}</div>
          ${this._select("curve","Curve",["linear","exponential","logarithmic","sigmoid"].map(a=>({value:a,label:a})),"linear")}
        `;case"convert_unit":{const a=t.from??"c";return o`
          <div class="row">
            <ha-selector
              .hass=${this.hass}
              .selector=${{select:{mode:"dropdown",options:fa()}}}
              .label=${"From"}
              .value=${a}
              @value-changed=${s=>this._setUnits(s.detail.value)}>
            </ha-selector>
            ${this._select("to","To",fa(ma(a)),"")}
          </div>
          <div class="help">To lists the units this conversion supports from the chosen unit.</div>
        `}case"round":return o`
          <div class="row">
            ${this._num("precision","Decimal places",0,{min:0,max:10,step:1})}
            ${this._select("method","Method",[{value:"round",label:"Round (nearest)"},{value:"floor",label:"Floor (down)"},{value:"ceil",label:"Ceil (up)"}],"round")}
          </div>
        `;case"clamp":return o`
          <div class="row">${this._num("min","Minimum","")}${this._num("max","Maximum","")}</div>
          <div class="help">Leave one empty for no limit on that side.</div>
        `;case"delta":return o`
          <ha-selector .hass=${this.hass} .selector=${{boolean:{}}} .label=${"Absolute (always positive)"}
            .value=${t.absolute??false} @value-changed=${a=>this._set("absolute",a.detail.value)}></ha-selector>
          <div class="help">The change since the previous value.</div>
        `;case"rate":return o`
          <div class="row">
            ${this._select("unit","Per",[{value:"per_second",label:"Second"},{value:"per_minute",label:"Minute"},{value:"per_hour",label:"Hour"}],"per_second")}
            <ha-selector .hass=${this.hass} .selector=${{boolean:{}}} .label=${"Smooth the rate"}
              .value=${t.smoothing??false} @value-changed=${a=>this._set("smoothing",a.detail.value)}></ha-selector>
          </div>
          <div class="help">(Change in value) / (time between values). A kWh meter per hour gives kW.</div>
        `;case"statistics":return o`
          ${this._select("window","Window",[{value:"session",label:"Session (since the dashboard loaded)"},...["15m","1h","6h","12h","24h"].map(a=>({value:a,label:`Last ${a}`}))],"session",{custom_value:true})}
          <ha-selector .hass=${this.hass}
            .selector=${{select:{multiple:true,mode:"list",options:xi.map(([a,s])=>({value:a,label:s}))}}}
            .label=${"Statistics"} .value=${t.stats??["min","max","mean"]}
            @value-changed=${a=>this._set("stats",a.detail.value)}></ha-selector>
          <div class="help">A time window covers this processor's recent inputs, up to the data source's buffer (see the Timing tab). Output is an object: use <code>{source.name.mean}</code> in templates.</div>
        `;case"trend":return o`
          <div class="row">${this._num("samples","Samples",5,{min:2,step:1})}${this._num("threshold","Stable below (slope per sample)",.01,{min:0})}</div>
          <div class="help">Outputs a word (increasing, decreasing or stable), so it shows in templates, not on charts.</div>
        `;case"threshold":return o`
          ${this._num("threshold","Threshold",0)}
          <div class="row">${this._num("above","Output when above",1)}${this._num("below","Output when below",0)}</div>
          ${this._num("hysteresis","Hysteresis",0,{min:0})}
          <div class="help">A dead band of this width centred on the threshold: it switches up at threshold + hysteresis / 2 and down at threshold - hysteresis / 2.</div>
        `;case"duration":return o`
          ${this._text("condition","Condition","> 0","A comparison with a number: >, >=, <, <=, == or !=, e.g. > 20. On/off entities are 1/0.")}
          ${this._text("reset_on","Reset when (optional)","","Same form, e.g. < 15")}
          <div class="help">Outputs { duration_ms, duration_human, in_condition }; the chart shows minutes.</div>
        `;case"expression":{const a=this.processorKeys.filter(s=>s!==this.processorKey);return o`
          <ha-selector .hass=${this.hass} .selector=${{text:{multiline:true}}} .label=${"Expression"}
            .value=${t.expression??""} @value-changed=${s=>this._set("expression",s.detail.value)}></ha-selector>
          ${a.length?o`
            <ha-selector .hass=${this.hass}
              .selector=${{select:{multiple:true,mode:"list",options:a.map(s=>({value:s,label:s}))}}}
              .label=${"Sources (sources[0], sources[1], ...)"} .value=${t.sources??[]}
              @value-changed=${s=>this._set("sources",s.detail.value)}></ha-selector>
          `:m}
          <div class="help">
            One JavaScript expression (no statements). Available: <code>value</code> (<code>v</code>), <code>sources[n]</code>,
            <code>timestamp</code> (<code>t</code>), <code>entity</code>, <code>Math</code>, <code>abs</code>, <code>min</code>,
            <code>max</code>, <code>round</code>. E.g. <code>value * 1.8 + 32</code> or <code>value &gt; 20 ? 1 : 0</code>.
          </div>
        `}default:return o`<lcards-message type="warning" .message=${`Unknown processor type "${e}": edit it as YAML.`}></lcards-message>`}}_range(e,t,a){const s=Array.isArray(this.config?.[e])?this.config[e]:a,i=c((n,l)=>{const d=[...s];d[n]=l,this._set(e,d)},"set");return o`
      <ha-selector .hass=${this.hass} .selector=${{number:{mode:"box",step:"any"}}} .label=${`${t} min`}
        .value=${s[0]} @value-changed=${n=>i(0,n.detail.value)}></ha-selector>
      <ha-selector .hass=${this.hass} .selector=${{number:{mode:"box",step:"any"}}} .label=${`${t} max`}
        .value=${s[1]} @value-changed=${n=>i(1,n.detail.value)}></ha-selector>
    `}_renderYaml(){return o`
      <lcards-yaml-editor
        .hass=${this.hass}
        .value=${this._yaml}
        .schema=${wi}
        cardType="processor-lab"
        @value-changed=${e=>{e.stopPropagation(),this._applyYaml(e.detail.value)}}>
      </lcards-yaml-editor>
      ${this._yamlError?o`<div class="error">${this._yamlError}</div>`:o`<div class="help">Applies a moment after you stop typing.</div>`}
    `}_toggleYaml(){this._yamlError="",this._yaml=this._yaml===null?V(this.config??{}):null}_applyYaml(e){this._yaml=e;let t;try{t=oe(e)}catch(a){this._yamlError=`YAML: ${a.message}`;return}if(!t||typeof t!="object"||!t.type){this._yamlError="A processor needs a type, e.g. type: smooth";return}this._yamlError="",this._fire("processor-change",{config:t})}_set(e,t){const a={...this.config??{}};t===""||t===null||t===void 0||Array.isArray(t)&&t.length===0&&e==="sources"?delete a[e]:a[e]=t,this._fire("processor-change",{config:a})}_setUnits(e){const t=ma(e),a=t.includes(this.config?.to)?this.config.to:t[0];this._fire("processor-change",{config:{...this.config??{},from:e,...a&&{to:a}}})}_rename(e){const t=String(e.detail.value??"").trim();if(t===this.processorKey){this._nameError="";return}if(!as.test(t)){this._nameError="Use lowercase letters, digits and underscores, starting with a letter or underscore.";return}if(this.processorKeys.includes(t)){this._nameError=`"${t}" is already used by another processor.`;return}this._nameError="",this._fire("processor-rename",{from:this.processorKey,to:t})}_fire(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:true,composed:true}))}};c(Et,"LCARdSProcessorForm");let We=Et;customElements.get("lcards-processor-form")||customElements.define("lcards-processor-form",We);const zt=class zt2 extends S{static get properties(){return{hass:{attribute:false},value:{attribute:false},previewResult:{attribute:false},label:{type:String},_selectedKey:{state:true},_adding:{state:true},_newType:{state:true},_newName:{state:true}}}constructor(){super(),this.hass=void 0,this.value={},this.previewResult=null,this.label="Processors",this._selectedKey="",this._adding=false,this._newType="smooth",this._newName=""}static get styles(){return k`
      :host {
        display: block;
        container-type: inline-size;
      }
      .errors {
        display: grid;
        gap: var(--ha-space-1);
        margin-bottom: var(--ha-space-3);
      }
      .split {
        display: grid;
        grid-template-columns: minmax(200px, 32%) 1fr;
        gap: var(--ha-space-4);
        min-height: 280px;
      }
      /* Tree above the form when the pane is narrow */
      @container (max-width: 560px) {
        .split {
          grid-template-columns: 1fr;
        }
      }
      .tree {
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
        padding: var(--ha-space-2);
        align-self: start;
      }
      .tree-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ha-space-2);
        padding: var(--ha-space-1) var(--ha-space-1) var(--ha-space-2);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }
      .node {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        width: 100%;
        box-sizing: border-box;
        padding: var(--ha-space-2);
        padding-left: calc(var(--ha-space-2) + var(--depth, 0) * var(--ha-space-4));
        border: none;
        border-radius: var(--ha-border-radius-sm);
        background: none;
        color: var(--primary-text-color);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .node:hover {
        background: var(--secondary-background-color);
      }
      .node.selected {
        background: var(--primary-color);
        color: var(--text-primary-color);
      }
      .order {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        border-radius: var(--ha-border-radius-circle);
        background: color-mix(in srgb, var(--primary-color) 20%, transparent);
        font-size: var(--ha-font-size-s);
        font-weight: var(--ha-font-weight-medium);
      }
      .node.selected .order {
        background: color-mix(in srgb, var(--text-primary-color) 25%, transparent);
      }
      .name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        font-weight: var(--ha-font-weight-medium);
      }
      .node-type {
        flex: none;
        font-size: var(--ha-font-size-s);
        opacity: 0.8;
      }
      .empty {
        padding: var(--ha-space-4) var(--ha-space-2);
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-m);
        text-align: center;
      }
      .add {
        display: grid;
        gap: var(--ha-space-2);
        padding: var(--ha-space-2);
        margin-bottom: var(--ha-space-2);
        border-radius: var(--ha-border-radius-sm);
        background-color: color-mix(
          in srgb,
          var(--secondary-background-color) 50%,
          color-mix(in srgb, var(--primary-background-color) 25%, transparent)
        );
      }
      .add-actions {
        display: flex;
        justify-content: flex-end;
        gap: var(--ha-space-2);
      }
      .add-help {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
      }
      .detail-empty {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 200px;
        color: var(--secondary-text-color);
        text-align: center;
      }
    `}get _structure(){return Qa({processing:this.value??{}},[])}willUpdate(e){if(e.has("value")){const t=Object.keys(this.value??{});t.includes(this._selectedKey)||(this._selectedKey=t[0]??"")}}updated(e){e.has("_selectedKey")&&this.dispatchEvent(new CustomEvent("processor-selected",{detail:{key:this._selectedKey},bubbles:true,composed:true}))}render(){const e=this.value??{},t=Object.keys(e),a=this._structure,s=(this.previewResult?.errors??[]).filter(l=>!a.errors.includes(l)),i=[...a.errors,...s],n=Object.fromEntries((this.previewResult?.latest??[]).map(l=>[l.key,l.value]));return o`
      ${i.length?o`
        <div class="errors">
          ${i.map(l=>o`<lcards-message type="error" .message=${l}></lcards-message>`)}
        </div>
      `:m}

      <div class="split">
        <div class="tree">
          <div class="tree-head">
            <span>${this.label} (${t.length})</span>
            ${this._adding?m:o`
              <ha-button appearance="filled" variant="brand" size="s" @click=${this._startAdd}>
                <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                Add
              </ha-button>
            `}
          </div>
          ${this._adding?this._renderAdd(e):m}
          ${t.length?this._renderTree(e,a.order):this._adding?m:o`
            <div class="empty">No processors yet. Add one to smooth, convert, scale or analyse the values.</div>
          `}
        </div>

        <div class="detail">
          ${this._selectedKey&&e[this._selectedKey]?o`
            <lcards-processor-form
              .hass=${this.hass}
              .processorKey=${this._selectedKey}
              .config=${e[this._selectedKey]}
              .processorKeys=${t}
              .latestValue=${n[this._selectedKey]??""}
              @processor-change=${this._onChange}
              @processor-rename=${this._onRename}
              @processor-duplicate=${this._onDuplicate}
              @processor-delete=${this._onDelete}>
            </lcards-processor-form>
          `:o`<div class="detail-empty">${t.length?"Select a processor to edit it.":"Its settings will appear here."}</div>`}
        </div>
      </div>
    `}_renderTree(e,t){const a=Object.keys(e),s=new Map(a.map(h=>[h,[]])),i=[];for(const h of a){const u=e[h]?.input_source,p=u&&u!==h?s.get(u):void 0;p?p.push(h):i.push(h)}const n=new Set,l=[],d=c((h,u)=>{if(!n.has(h)){n.add(h),l.push({key:h,depth:u});for(const p of s.get(h)??[])d(p,u+1)}},"walk");return i.forEach(h=>d(h,0)),a.filter(h=>!n.has(h)).forEach(h=>d(h,0)),l.map(({key:h,depth:u})=>{const p=t.indexOf(h),b=e[h]?.type;return o`
        <button type="button" class="node ${h===this._selectedKey?"selected":""}" style="--depth: ${u}"
          @click=${()=>{this._selectedKey=h}}>
          <span class="order">${p>=0?p+1:"!"}</span>
          <span class="name">${h}</span>
          <span class="node-type">${he(b)?.label??b}</span>
        </button>
      `})}_renderAdd(e){const t=this._newName||ga(e,this._newType),a=as.test(t)?e[t]?`"${t}" is already used.`:"":"Lowercase letters, digits and underscores, starting with a letter or underscore.";return o`
      <div class="add">
        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{mode:"dropdown",options:es.map(s=>({value:s.type,label:s.label}))}}}
          .label=${"Type"}
          .required=${false}
          .value=${this._newType}
          @value-changed=${s=>{this._newType=s.detail.value||"smooth",this._newName=""}}>
        </ha-selector>
        <div class="add-help">${he(this._newType)?.description??""}</div>
        <ha-selector
          .hass=${this.hass}
          .selector=${{text:{}}}
          .label=${"Name"}
          .value=${t}
          @value-changed=${s=>{this._newName=String(s.detail.value??"").trim()}}>
        </ha-selector>
        ${a?o`<div class="add-help" style="color: var(--error-color)">${a}</div>`:o`<div class="add-help">It starts on the raw entity value; pick another processor as its Input to chain them.</div>`}
        <div class="add-actions">
          <ha-button appearance="plain" size="s" @click=${()=>{this._adding=false}}>Cancel</ha-button>
          <ha-button variant="brand" size="s" .disabled=${!!a} @click=${()=>this._add(t)}>Create</ha-button>
        </div>
      </div>
    `}_startAdd(){this._adding=true,this._newType="smooth",this._newName=""}_add(e){const t=he(this._newType);this._emit({...this.value??{},[e]:{type:this._newType,...structuredClone(t?.defaults??{})}}),this._adding=false,this._selectedKey=e}_onChange(e){e.stopPropagation(),this._emit({...this.value??{},[this._selectedKey]:e.detail.config})}_onRename(e){e.stopPropagation();const{from:t,to:a}=e.detail,s=$i(this.value??{},t,a);s!==this.value&&(this._selectedKey=a,this._emit(s))}_onDuplicate(e){e.stopPropagation();const t=e.detail.key,a=ga(this.value,t);this._emit({...this.value??{},[a]:structuredClone(this.value[t])}),this._selectedKey=a}async _onDelete(e){e.stopPropagation();const t=e.detail.key,a=Object.entries(this.value??{}).filter(([i,n])=>i!==t&&(n.input_source===t||Array.isArray(n.sources)&&n.sources.includes(t))).map(([i])=>i);if(a.length&&!await ut({title:`Delete ${t}?`,message:`${a.join(", ")} ${a.length>1?"use":"uses"} it as input. ${a.length>1?"They switch":"It switches"} to the raw value.`}))return;const s={};for(const[i,n]of Object.entries(this.value??{})){if(i===t)continue;const l={...n};l.input_source===t&&delete l.input_source,Array.isArray(l.sources)&&(l.sources=l.sources.filter(d=>d!==t)),s[i]=l}this._emit(s)}_emit(e){this.dispatchEvent(new CustomEvent("change",{detail:{value:e},bubbles:true,composed:true}))}};c(zt,"LCARdSProcessorTreeEditor");let He=zt;customElements.get("lcards-processor-tree-editor")||customElements.define("lcards-processor-tree-editor",He);const ss=["#ff9966","#99ccff","#ffcc66","#cc99ff","#66cc99","#ff6666","#9999ff","#ffaacc"];function va(r){if(!Number.isFinite(r))return"";const e=Math.abs(r);return e>=100?r.toFixed(0):e>=1?r.toFixed(1):e===0?"0":r.toPrecision(2)}c(va,"formatAxisValue");function ki(r){return String(r).replace(/ \(min\)$/,"").replace(/\.[a-z_]+$/,"")}c(ki,"seriesProcessorKey");function Ci(r,{colors:e=ss,rawColor:t="#8a8a99",textColor:a="#cfcfd8",gridColor:s="#333",selected:i=null,mode:n="dark"}={}){const d=(r.length?r:[{name:"raw",points:[],axis:0,raw:true}]).map((f,w)=>({...f,color:f.raw?t:e[(w-1+e.length)%e.length]})),h=d.some(f=>f.axis===1),u=c(f=>!f.raw&&i&&ki(f.name)===i,"isSelected"),p=c(f=>f.raw?1.5:u(f)?3.5:i?1.5:2.5,"width"),b=c(f=>({type:"value",scale:true,show:f,axisLabel:{color:a,formatter:va},splitLine:{lineStyle:{color:s}}}),"axis");return{animation:false,backgroundColor:"transparent",textStyle:{color:a},color:d.map(f=>f.color),grid:{left:8,right:8,top:36,bottom:8,outerBoundsMode:"same",outerBoundsContain:"axisLabel"},legend:{show:true,top:0,left:"left",type:"scroll",textStyle:{color:a},data:d.map(f=>f.name)},tooltip:{trigger:"axis",confine:true,backgroundColor:n==="light"?"rgba(255, 255, 255, 0.95)":"rgba(0, 0, 0, 0.85)",textStyle:{color:n==="light"?"#000000":a},valueFormatter:c(f=>typeof f=="number"?va(f):String(f??"-"),"valueFormatter")},xAxis:{type:"time",axisLabel:{color:a,hideOverlap:true},axisLine:{lineStyle:{color:s}}},yAxis:h?[b(true),{...b(true),position:"right",splitLine:{show:false}}]:[b(true)],series:d.map((f,w)=>({id:`p${w}`,name:f.name,type:"line",yAxisIndex:f.axis===1&&h?1:0,showSymbol:false,data:f.points.map(C=>[C.t,C.v]),lineStyle:{color:f.color,width:p(f),type:f.raw?[3,3]:"solid"},itemStyle:{color:f.color}}))}}c(Ci,"processorPreviewChartOptions");const Te=new Map,Si=5*6e4,Ai={statistics:"hourly long-term statistics",history:"state history",rest:"state history",none:"no history"},Oe=[[1,"1 h"],[6,"6 h"],[12,"12 h"],[24,"24 h"],[48,"48 h"],[168,"7 days"]],Ti=["--lcars-orange","--lcars-blue","--lcars-yellow","--lcars-violet","--lcars-green","--lcars-red","--lcars-lilac","--lcars-african-violet"],jt=class jt2 extends S{static get properties(){return{hass:{attribute:false},entry:{attribute:false},selectedKey:{type:String},showErrors:{type:Boolean},_span:{state:true},_status:{state:true},_result:{state:true},_history:{state:true}}}constructor(){super(),this.hass=void 0,this.entry={},this.selectedKey="",this.showErrors=true,this._span=null,this._status="empty",this._result=null,this._history=null,this._chart=null,this._timer=null,this._historyKey="",this._run=0}static get styles(){return k`
      :host {
        display: block;
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ha-space-2);
        margin-bottom: var(--ha-space-1);
      }
      .title {
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }
      .meta {
        flex: 1;
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
      }
      .span {
        width: 170px;
      }
      .panel {
        position: relative;
        min-height: 200px;
        padding: var(--ha-space-2);
        border-radius: var(--ha-border-radius-md);
        background-color: color-mix(
          in srgb,
          var(--secondary-background-color) 50%,
          color-mix(in srgb, var(--primary-background-color) 25%, transparent)
        );
      }
      .chart {
        height: 240px;
      }
      .overlay {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--ha-space-2);
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-m);
      }
      .messages {
        display: grid;
        gap: var(--ha-space-1);
        margin-top: var(--ha-space-2);
      }
      .caveat {
        margin-top: var(--ha-space-1);
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
      }
    `}render(){const e=this._history,t=this.entry?.entity,a=this.showErrors||this._status==="error"?this._result?.errors??[]:[];return o`
      <div class="head">
        <span class="title">Preview</span>
        <span class="meta">${e&&t?`${t} · ${e.points.length} points from ${Ai[e.method]??e.method}`:""}</span>
        <ha-selector
          class="span"
          .hass=${this.hass}
          .selector=${{select:{mode:"dropdown",options:this._spans().map(([s,i])=>({value:String(s),label:`Last ${i}`}))}}}
          .label=${"Preview span"}
          .required=${false}
          .value=${String(this._hours())}
          @value-changed=${s=>{s.detail.value&&(this._span=Number(s.detail.value),this._schedule())}}>
        </ha-selector>
      </div>
      <div class="panel">
        <div class="chart"></div>
        ${this._status==="empty"?o`<div class="overlay">Choose an entity on the Source tab to preview its history.</div>`:m}
        ${this._status==="loading"?o`<div class="overlay"><ha-spinner size="small"></ha-spinner>Loading history...</div>`:m}
        ${this._status==="ready"&&!e?.points.length?o`<div class="overlay">${this._noPointsText()}</div>`:m}
      </div>
      ${a.length||e?.previewOnly?o`
        <div class="messages">
          ${a.map(s=>o`<lcards-message type="error" .message=${s}></lcards-message>`)}
          ${e?.previewOnly?o`<lcards-message type="info"
            .message=${"History preload is off for this data source, so on a dashboard it starts empty and fills as values arrive. The preview still loads history to show the processors."}></lcards-message>`:m}
        </div>
      `:m}
      <div class="caveat">
        The real processors, run over this history in order. A data source keeps its last
        ${this._capacityText()} points; between state changes, live-only behaviour (such as a duration's ticking) isn't shown.
      </div>
    `}_hours(){return this._span??J(this.entry??{}).hours}_noPointsText(){const e=this.entry?.entity,t=this.hass?.states?.[e]?.state;return t!==void 0&&!Number.isFinite(parseFloat(t))&&!this.entry?.enum_mapping&&!this.entry?.attribute?`No numeric history for ${e} (state "${t}"). Map text states to numbers with enum_mapping on the YAML tab.`:`No history recorded for ${e} in the last ${this._history?.hours??Ea} hours.`}_spans(){const e=J(this.entry??{}).hours;return Oe.some(([a])=>a===e)?Oe:[...Oe,[e,`${e} h`]].sort((a,s)=>a[0]-s[0])}_capacityText(){const e=Number(this.entry?.window_seconds);return String(Math.min(1e3,Math.max(60,Math.floor((Number.isFinite(e)&&e>0?e:60)*10))))}updated(e){(e.has("entry")||e.has("selectedKey")||e.has("hass")&&!this._history)&&this._schedule()}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._timer??void 0),this._resizeObserver?.disconnect(),this._resizeObserver=null,this._chart?.dispose(),this._chart=null}_schedule(){clearTimeout(this._timer??void 0),this._timer=setTimeout(()=>this._refresh(),300)}async _refresh(){const e=this.entry??{};if(!e.entity||!this.hass){this._status="empty",this._result=null;return}const t=++this._run,a=J(e),s=this._hours(),i=JSON.stringify([e.entity,e.attribute??"",e.attribute_path??"",e.enum_mapping??null,s]);if(i!==this._historyKey||!this._history){this._status="loading";try{const{points:l,method:d}=await this._fetchHistory(i,e,s);if(t!==this._run)return;this._historyKey=i,this._history={points:l,method:d,hours:s,previewOnly:!a.enabled}}catch(l){if(v.warn("[ProcessorPreview] History fetch failed:",l),t!==this._run)return;this._status="error",this._result={errors:[`Could not load history: ${l.message}`]};return}}else this._history={...this._history,previewOnly:!a.enabled};if(!this.isConnected)return;const n=Qa(e,this._history.points,{entityState:this.hass.states?.[e.entity]??null});this._result=n,this._status="ready",this.dispatchEvent(new CustomEvent("preview-result",{detail:{...n,hours:this._history.hours},bubbles:true,composed:true})),await this.updateComplete,await this._draw(n.series)}_fetchHistory(e,t,a){const s=Te.get(e);if(s&&Date.now()-s.at<Si)return s.promise;const i=Ss(this.hass,t,{hours:a});return Te.set(e,{at:Date.now(),promise:i}),i.catch(()=>Te.delete(e)),i}_themeColors(){const e=getComputedStyle(this),t=c((a,s)=>e.getPropertyValue(a).trim()||s,"read");return{colors:Ti.map((a,s)=>t(a,ss[s])),rawColor:t("--primary-text-color","#cfcfd8"),textColor:t("--primary-text-color","#cfcfd8"),gridColor:t("--divider-color","#333"),mode:this.hass?.themes?.darkMode===false?"light":"dark"}}async _draw(e){const t=this.renderRoot.querySelector(".chart");if(!t)return;const a=Ci(e,{...this._themeColors(),selected:this.selectedKey||null});try{if(!this._chart||this._chart.el!==t||this._chart.disposed){this._chart?.dispose();const s=await As.create(t,{hass:this.hass,isCurrent:c(()=>this.isConnected&&t.isConnected,"isCurrent")});if(!s)return;this._chart=s,this._resizeObserver?.disconnect(),this._resizeObserver=new ResizeObserver(()=>s.resize()),this._resizeObserver.observe(t)}this._chart.setOption(a,{replace:true})}catch(s){this.isConnected&&v.error("[ProcessorPreview] Chart failed:",s)}}};c(jt,"LCARdSProcessorPreview");let qe=jt;customElements.get("lcards-processor-preview")||customElements.define("lcards-processor-preview",qe);const Mt=class Mt2 extends S{static get properties(){return{hass:{type:Object},config:{type:Object},schema:{type:Object},cardType:{type:String},note:{type:String},_text:{type:String,state:true}}}constructor(){super(),this.hass=null,this.config=null,this.schema=null,this.cardType="",this.note="",this._text="",this._lastJson=null,this._echoPending=false}static get styles(){return k`
            :host {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
            }
        `}willUpdate(e){if(!e.has("config"))return;const t=JSON.stringify(this.config??{}),a=this._echoPending;this._echoPending=false,t!==this._lastJson&&(this._lastJson=t,!a&&(this._text=V(this.config??{})))}render(){return o`
            <lcards-message type="info">
                ${this.note||"Edit the whole configuration as YAML. Changes show in the preview; Save keeps them."}
            </lcards-message>
            <lcards-yaml-editor
                .value=${this._text}
                .schema=${this.schema}
                .cardType=${this.cardType}
                .hass=${this.hass}
                @value-changed=${this._onChange}>
            </lcards-yaml-editor>
        `}_onChange(e){e.stopPropagation();let t;try{t=oe(e.detail.value)}catch(a){v.debug("[StudioYamlTab] YAML does not parse yet; not applied",a?.message);return}!t||typeof t!="object"||Array.isArray(t)||(this._text=e.detail.value,this._lastJson=JSON.stringify(t),this._echoPending=true,this.dispatchEvent(new CustomEvent("yaml-config-changed",{detail:{config:t}})))}};c(Mt,"LCARdSStudioYamlTab");let Ye=Mt;customElements.get("lcards-studio-yaml-tab")||customElements.define("lcards-studio-yaml-tab",Ye);function Oi(r,e){return r||String(e??"").split(".").pop().replace(/[^a-z0-9_]/gi,"_")||"source"}c(Oi,"sourceName");function Ei(r,e,{name:t,hours:a}={}){if(!r?.entity||!e?.length)return null;const s=Oi(t,r.entity),i=a??r.history?.hours??24,n={...r.processing??{}},l=[],d=e.some(p=>p.axis===1),h=[];for(const p of e){const b=p.raw?{datasource:s,name:"Raw",stroke_dash:4}:{datasource:s};if(!p.raw){const f=/^(.+)\.([a-z_]+)$/.exec(p.name),w=/^(.+) \(min\)$/.exec(p.name);let C=p.name;f&&n[f[1]]?.type==="statistics"?(C=`${f[1]}_${f[2]}`,n[C]={type:"expression",sources:[f[1]],expression:`sources[0] ? sources[0].${f[2]} : null`},l.push(C)):w&&n[w[1]]?.type==="duration"&&(C=`${w[1]}_minutes`,n[C]={type:"expression",sources:[w[1]],expression:"sources[0] ? sources[0].duration_ms / 60000 : null"},l.push(C)),b.buffer=C,b.name=p.name}d&&p.axis===1&&(b.yaxis_id="second"),h.push(b)}const u={type:"custom:lcards-chart",graph_span:`${i}h`,data_sources:{[s]:{entity:r.entity,history:r.history?.enabled===false?r.history:{...r.history??{},hours:i},...Object.fromEntries(Object.entries(r).filter(([p])=>!["entity","history","processing"].includes(p))),processing:n}},sources:h};return d&&(u.yaxis=[{id:"main"},{id:"second",opposite:true}]),{chart:u,helpers:l}}c(Ei,"processorChartConfig");function zi(r,e,t={}){const a=Ei(r,e,t);return a?(a.helpers.length?`# Added for the chart (a series plots numbers): ${a.helpers.join(", ")}
`:"")+za.dump(a.chart,{lineWidth:120,noRefs:true,flowLevel:-1}):""}c(zi,"processorChartYaml");const ji=[{id:"basic",icon:"mdi:database",label:"Source"},{id:"timing",icon:"mdi:history",label:"History & Timing"},{id:"transform",icon:"mdi:function-variant",label:"Processing"},{id:"advanced",icon:"mdi:cog",label:"Advanced"},{id:"yaml",icon:"mdi:code-braces",label:"YAML"}],Pt=class Pt2 extends S{static get properties(){return{hass:{type:Object},mode:{type:String},sourceName:{type:String},sourceConfig:{type:Object},cardConfig:{type:Object},open:{type:Boolean},_activeTab:{type:String,state:true},_name:{type:String,state:true},_workingConfig:{type:Object,state:true},_validationErrors:{type:Array,state:true},_showErrors:{type:Boolean,state:true},_selectedProcessor:{type:String,state:true},_preview:{state:true},_copied:{type:Boolean,state:true}}}constructor(){super(),this.hass=null,this.mode="add",this.sourceName="",this.sourceConfig=null,this.cardConfig=null,this.open=false,this._activeTab="basic",this._name="",this._workingConfig={},this._validationErrors=[],this._showErrors=false,this._selectedProcessor="",this._preview=null,this._copied=false}static get styles(){return[we,xe,M,k`
                :host {
                    display: block;
                }

                /* Config | preview, as in the chart studio */
                .studio-layout {
                    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
                    grid-template-rows: minmax(0, 1fr); /* one row at every width (see studio-dialog-styles.js) */
                }

                .validation-errors {
                    display: grid;
                    gap: var(--ha-space-1);
                    padding: var(--ha-space-3) var(--ha-space-4) 0;
                }

                .tab-content lcards-form-section {
                    display: block;
                    margin-bottom: var(--ha-space-4);
                }

                .grid-2col {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: var(--ha-space-3);
                }

                @media (max-width: 600px) {
                    .grid-2col {
                        grid-template-columns: 1fr;
                    }
                }

                ha-selector {
                    display: block;
                    margin-bottom: var(--ha-space-3);
                }

                .tab-hint {
                    margin: 0 0 var(--ha-space-3);
                }

                .tab-hint a,
                .hint a {
                    color: var(--primary-color);
                }

                /* Preview pane */
                .preview-panel {
                    overflow-y: auto;
                    padding: var(--ha-space-4);
                    gap: var(--ha-space-4);
                }

                .chart-yaml summary {
                    cursor: pointer;
                    font-weight: var(--ha-font-weight-medium);
                    color: var(--primary-text-color);
                }

                .chart-yaml-body {
                    display: grid;
                    gap: var(--ha-space-2);
                    margin-top: var(--ha-space-2);
                }

                .chart-yaml-actions {
                    display: flex;
                    align-items: center;
                    gap: var(--ha-space-2);
                }

                ha-code-editor.chart-yaml-code {
                    display: block;
                    border: var(--ha-border-width-sm) solid var(--divider-color);
                    border-radius: var(--ha-border-radius-md);
                    overflow: hidden;
                    max-height: 320px;
                    overflow-y: auto;
                }
            `]}willUpdate(e){e.has("open")&&this.open&&this._resetForm()}render(){if(!this.open)return o``;const e=this._showErrors?this._validationErrors:[];return o`
            <ha-dialog
                open
                flexcontent
                @closed=${this._handleDialogClosed}
                header-title=${this.mode==="add"?"Add Data Source":`Edit Data Source: ${this.sourceName}`}>

                <div class="dialog-content">
                    <div class="studio-layout">
                        <div class="config-panel">
                            <ha-tab-group @wa-tab-show=${this._handleTabChange}>
                                ${ji.map(t=>o`
                                    <ha-tab-group-tab value=${t.id} ?active=${this._activeTab===t.id}>
                                        <ha-icon icon=${t.icon}></ha-icon>
                                        ${t.label}
                                    </ha-tab-group-tab>
                                `)}
                            </ha-tab-group>

                            ${e.length?o`
                                <div class="validation-errors">
                                    ${e.map(t=>o`<lcards-message type="error" .message=${t}></lcards-message>`)}
                                </div>
                            `:m}

                            <div class="tab-content" @click=${this._handleContentClick}>
                                ${this._renderTab()}
                            </div>
                        </div>

                        <div class="preview-panel">
                            ${this._renderPreview()}
                        </div>
                    </div>
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" @click=${this._handleCancel}>Cancel</ha-button>
                    <ha-button slot="primaryAction" variant="brand" @click=${this._handleSave} .disabled=${!this._isValid()}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        ${this.mode==="add"?"Create":"Save"}
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_renderTab(){switch(this._activeTab){case"timing":return this._renderTimingTab();case"transform":return this._renderTransformTab();case"advanced":return this._renderAdvancedTab();case"yaml":return o`
                <lcards-studio-yaml-tab
                    .hass=${this.hass}
                    .config=${this._workingConfig}
                    .schema=${Oa.additionalProperties}
                    cardType="datasource"
                    note="This data source as YAML (its name is on the Source tab)."
                    @yaml-config-changed=${e=>{this._workingConfig=e.detail.config,this._validate()}}>
                </lcards-studio-yaml-tab>
            `;default:return this._renderBasicTab()}}_renderPreview(){const e=this._preview?.series?.length&&!this._preview.errors?.length?zi(this._workingConfig,this._preview.series,{name:this._name||void 0,hours:this._preview.hours}):"";return o`
            <lcards-processor-preview
                .hass=${this.hass}
                .entry=${this._workingConfig}
                .selectedKey=${this._activeTab==="transform"?this._selectedProcessor:""}
                .showErrors=${this._activeTab!=="transform"}
                @preview-result=${t=>{t.stopPropagation(),this._preview=t.detail}}>
            </lcards-processor-preview>

            ${e?o`
                <details class="chart-yaml">
                    <summary>Use in a chart</summary>
                    <div class="chart-yaml-body">
                        <div class="hint">An lcards-chart card that plots this data source the way the preview does.</div>
                        <div class="chart-yaml-actions">
                            <ha-button size="s" @click=${()=>this._copyChart(e)}>
                                <ha-icon icon=${this._copied?"mdi:check":"mdi:content-copy"} slot="start"></ha-icon>
                                ${this._copied?"Copied":"Copy chart YAML"}
                            </ha-button>
                        </div>
                        <ha-code-editor class="chart-yaml-code" mode="yaml" read-only .value=${e}></ha-code-editor>
                    </div>
                </details>
            `:m}
        `}async _copyChart(e){await K(e),this._copied=true,setTimeout(()=>{this._copied=false},1500)}_renderBasicTab(){return o`
            <lcards-form-section header="Source" icon="mdi:database" ?expanded=${true} noCollapse
                description="What to track. The name is how cards and templates refer to it, e.g. {ds:name}.">
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{text:{}}}
                    .value=${this._name}
                    .label=${"Name"}
                    .helper=${"Lowercase letters, digits and underscores, e.g. living_room_temp"}
                    .disabled=${this.mode==="edit"}
                    .required=${true}
                    @value-changed=${e=>{this._name=e.detail.value,this._showErrors=true,this._validate()}}>
                </ha-selector>

                <ha-selector
                    .hass=${this.hass}
                    .selector=${{entity:{}}}
                    .value=${this._workingConfig.entity||""}
                    .label=${"Entity"}
                    .required=${true}
                    @value-changed=${e=>this._updateConfig("entity",e.detail.value)}>
                </ha-selector>

                ${this._workingConfig.entity?o`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{mode:"dropdown",options:this._getAttributeOptions(this._workingConfig.entity)}}}
                        .value=${this._workingConfig.attribute||"__state__"}
                        .label=${"Attribute"}
                        .helper=${"Track the state, or one of its attributes"}
                        .required=${false}
                        @value-changed=${e=>this._setAttribute(e.detail.value)}>
                    </ha-selector>
                `:m}
            </lcards-form-section>
        `}_renderTimingTab(){const e=J(this._workingConfig);return o`
            <lcards-form-section header="History" icon="mdi:history" ?expanded=${true} noCollapse
                description="Recent history loaded from Home Assistant when the data source starts, so charts aren't empty.">
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{boolean:{}}}
                    .value=${e.enabled}
                    .label=${"Preload history"}
                    @value-changed=${t=>this._setHistory({enabled:t.detail.value})}>
                </ha-selector>
                ${e.enabled?o`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:1,max:168,mode:"box",unit_of_measurement:"h"}}}
                        .value=${e.hours}
                        .label=${"Hours to load"}
                        .helper=${`1 to 168 (default ${Ea}). Every recorded change; hourly statistics fill in when none are recorded.`}
                        @value-changed=${t=>this._setHistory({hours:t.detail.value})}>
                    </ha-selector>
                `:m}
            </lcards-form-section>

            <lcards-form-section header="Buffer and updates" icon="mdi:timer-outline" ?expanded=${true} noCollapse
                description="How many points the data source keeps, and how often it updates cards.">
                <div class="grid-2col">
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:1,max:3600,mode:"box",unit_of_measurement:"s"}}}
                        .value=${this._workingConfig.window_seconds||60}
                        .label=${"Window"}
                        .helper=${`Keeps about 10 points per second of window (now ${Ta(this._workingConfig).capacity}). Charts and window-based processors see only these.`}
                        @value-changed=${t=>this._updateConfig("window_seconds",t.detail.value)}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:10,max:5e3,mode:"box",unit_of_measurement:"ms"}}}
                        .value=${this._workingConfig.min_emit_ms||100}
                        .label=${"Update rate"}
                        .helper=${"Minimum time between card updates"}
                        @value-changed=${t=>this._updateConfig("min_emit_ms",t.detail.value)}>
                    </ha-selector>
                </div>
            </lcards-form-section>
        `}_renderTransformTab(){return o`
            <p class="hint tab-hint">
                Smooth, convert or analyse the values. Chain processors by picking another one as a processor's Input.
                <a href=${W(Z.processors)} target="_blank" rel="noreferrer">Processor reference</a>
            </p>
            <lcards-processor-tree-editor
                .value=${this._workingConfig.processing||{}}
                .hass=${this.hass}
                .previewResult=${this._preview}
                @change=${this._handleProcessingChange}
                @processor-selected=${e=>{this._selectedProcessor=e.detail.key}}
                label="Processors">
            </lcards-processor-tree-editor>
        `}_renderAdvancedTab(){return o`
            <lcards-form-section header="Rate control" icon="mdi:timer-sand" ?expanded=${true} noCollapse
                description="Merge rapid changes into fewer updates. The defaults suit most sensors.">
                <div class="grid-2col">
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:0,max:1e3,mode:"box",unit_of_measurement:"ms"}}}
                        .value=${this._workingConfig.coalesce_ms||0}
                        .label=${"Coalesce"}
                        .helper=${"Wait after the last of rapid changes. 0: default, 40% of the update rate (at least 20 ms)"}
                        @value-changed=${e=>this._updateConfig("coalesce_ms",e.detail.value)}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:0,max:1e4,mode:"box",unit_of_measurement:"ms"}}}
                        .value=${this._workingConfig.max_delay_ms||0}
                        .label=${"Max delay"}
                        .helper=${"Longest a merged update may wait. 0: default, 3 x coalesce (at least the update rate)"}
                        @value-changed=${e=>this._updateConfig("max_delay_ms",e.detail.value)}>
                    </ha-selector>
                </div>
            </lcards-form-section>

            <lcards-form-section header="Behaviour" icon="mdi:cog" ?expanded=${true} noCollapse>
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{boolean:{}}}
                    .value=${this._workingConfig.emit_on_same_value??true}
                    .label=${"Update when the value is unchanged"}
                    @value-changed=${e=>this._updateConfig("emit_on_same_value",e.detail.value)}>
                </ha-selector>
            </lcards-form-section>
        `}_handleTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&(this._activeTab=t)}_handleContentClick(e){e.type==="closed"&&e.stopPropagation()}_handleDialogClosed(e){e.stopPropagation(),e.target.tagName==="HA-DIALOG"&&(this.open=false,this.dispatchEvent(new CustomEvent("cancel",{bubbles:true,composed:true})))}_resetForm(){this._activeTab="basic",this._name=this.sourceName||"",this._validationErrors=[],this._showErrors=false,this.sourceConfig?this._workingConfig=JSON.parse(JSON.stringify(this.sourceConfig)):this._workingConfig={entity:"",window_seconds:60,min_emit_ms:100,emit_on_same_value:true,coalesce_ms:0,max_delay_ms:0},v.debug("[DataSourceStudio] Form reset:",{mode:this.mode,name:this._name,config:this._workingConfig})}_updateConfig(e,t){const a=e.split("."),s=JSON.parse(JSON.stringify(this._workingConfig));let i=s;for(let l=0;l<a.length-1;l++){const d=a[l];if(d==="__proto__"||d==="constructor"||d==="prototype")return;i[d]||(i[d]={}),i=i[d]}const n=a[a.length-1];n==="__proto__"||n==="constructor"||n==="prototype"||(i[n]=t,this._workingConfig=s,this._showErrors=true,this._validate(),v.debug("[DataSourceStudio] Config updated:",{path:e,value:t}))}_setAttribute(e){const t={...this._workingConfig};!e||e==="__state__"?delete t.attribute:t.attribute=e,this._workingConfig=t,this._showErrors=true,this._validate()}_setHistory(e){this._workingConfig=Xt(this._workingConfig,e),this._showErrors=true,this._validate()}_handleProcessingChange(e){const t=e.detail.value,a=JSON.parse(JSON.stringify(this._workingConfig));Object.keys(t).length===0?delete a.processing:a.processing=t,this._workingConfig=a}_validate(){return this._validationErrors=this._errors(),this._validationErrors.length===0}_errors(){const e=[];return!this._name||this._name.trim()===""?e.push("DataSource name is required"):/^[a-z_][a-z0-9_]*$/.test(this._name)?this.mode==="add"&&this._isNameAlreadyDefined(this._name)&&e.push(`DataSource "${this._name}" already exists. Choose a different name.`):e.push("Name must start with lowercase letter or underscore, and contain only lowercase letters, numbers, and underscores"),(!this._workingConfig.entity||this._workingConfig.entity.trim()==="")&&e.push("Entity is required"),e}_isNameAlreadyDefined(e){return!!(this.cardConfig?.data_sources&&this.cardConfig.data_sources[e]||window.lcards?.core?.dataSourceManager?.sources?.has(e))}_isValid(){return this._errors().length===0}_handleSave(){if(this._showErrors=true,!this._validate()){v.warn("[DataSourceStudio] Validation failed:",this._validationErrors);return}const e=JSON.parse(JSON.stringify(this._workingConfig));(!e.attribute||e.attribute==="__state__")&&delete e.attribute;const{history:t}=Xt(e,{});t?e.history=t:delete e.history,e.coalesce_ms===0&&delete e.coalesce_ms,e.max_delay_ms===0&&delete e.max_delay_ms,e.processing&&Object.keys(e.processing).length===0&&delete e.processing,v.debug("[DataSourceStudio] Saving DataSource:",{name:this._name,config:e}),this.dispatchEvent(new CustomEvent("save",{detail:{name:this._name,config:e},bubbles:true,composed:true})),this.open=false}_handleCancel(){this.open=false,this.dispatchEvent(new CustomEvent("cancel",{bubbles:true,composed:true}))}_getAttributeOptions(e){if(!e||!this.hass)return[{value:"__state__",label:"State"}];const t=this.hass.states[e];if(!t)return[{value:"__state__",label:"State"}];const a=[{value:"__state__",label:"State"}];return t.attributes&&Object.keys(t.attributes).forEach(s=>{a.push({value:s,label:s.replace(/_/g," ").replace(/\b\w/g,i=>i.toUpperCase())})}),a}};c(Pt,"LCARdSDataSourceStudioDialog");let Je=Pt;customElements.get("lcards-datasource-studio-dialog")||customElements.define("lcards-datasource-studio-dialog",Je);const Dt=class Dt2 extends S{static get properties(){return{hass:{type:Object},cardConfig:{type:Object},open:{type:Boolean},_selectedNode:{type:Object,state:true},_expandedNodes:{state:true,attribute:false},_treeData:{type:Array,state:true},_subscriptions:{state:true,attribute:false}}}constructor(){super(),this.hass,this.cardConfig,this.open=false,this._selectedNode=null,this._expandedNodes=new Set,this._treeData=[],this._subscriptions=new Map}updated(e){super.updated(e),e.has("open")&&this.open&&(this._buildTreeData(),this._subscribeToDataSources()),e.has("open")&&!this.open&&this._unsubscribeAll()}selectDataSource(e){const t=this._treeData.find(a=>a.label===e);t?(this._selectedNode=t,this._expandedNodes.add(t.id),this.requestUpdate()):v.warn(`[DataSourceBrowser] DataSource "${e}" not found in tree`)}_handleClose(){this._unsubscribeAll(),this.dispatchEvent(new CustomEvent("close"))}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribeAll()}_buildTreeData(){const e=window.lcards?.core?.dataSourceManager;if(!e){v.warn("[DataSourceBrowser] DataSourceManager not available"),this._treeData=[];return}const t=[];(e.sources||new Map).forEach((s,i)=>{const n={id:`ds_${i}`,type:"datasource",label:i,icon:"mdi:database",data:s,children:[]};if(s.cfg?.entity&&n.children.push({id:`${n.id}_entity`,type:"entity",label:s.cfg.entity,icon:"mdi:home-assistant",data:{entityId:s.cfg.entity},children:[]}),s.processorManager&&s.processorManager.processors.size>0){const d={id:`${n.id}_processors`,type:"processors",label:`Processors (${s.processorManager.processors.size})`,icon:"mdi:cog-outline",data:Array.from(s.processorManager.processors.entries()),children:[]};let h=0;s.processorManager.processors.forEach((u,p)=>{d.children.push({id:`${n.id}_processor_${h}`,type:"processor",label:`${p} (${u.config.type})`,icon:"mdi:function-variant",data:{key:p,processor:u,type:u.config.type},children:[]}),h++}),n.children.push(d)}const l={id:`${n.id}_buffers`,type:"buffers",label:"Buffers",icon:"mdi:database-outline",data:{},children:[]};s.buffer&&l.children.push({id:`${n.id}_buffer_main`,type:"buffer",label:`Main Buffer (${s.buffer.size()} values)`,icon:"mdi:database-outline",data:{buffer:s.buffer,bufferType:"main"},children:[]}),s.processorManager&&s.processorManager.processorBuffers.size>0&&s.processorManager.processorBuffers.forEach((d,h)=>{l.children.push({id:`${n.id}_buffer_${h}`,type:"buffer",label:`${h} Buffer (${d.size()} values)`,icon:"mdi:database-outline",data:{buffer:d,bufferType:h},children:[]})}),l.children.length>0&&n.children.push(l),t.push(n)}),this._treeData=t,v.debug("[DataSourceBrowser] Tree data built",{nodeCount:t.length})}_subscribeToDataSources(){const e=window.lcards?.core?.dataSourceManager;if(!e)return;(e.sources||new Map).forEach((a,s)=>{if(a.subscribe){const i=a.subscribe(()=>{this.requestUpdate()});this._subscriptions.set(s,i)}}),v.debug("[DataSourceBrowser] Subscribed to datasources",{count:this._subscriptions.size})}_unsubscribeAll(){this._subscriptions.forEach(e=>{typeof e=="function"&&e()}),this._subscriptions.clear()}_toggleNode(e){this._expandedNodes.has(e)?this._expandedNodes.delete(e):this._expandedNodes.add(e),this.requestUpdate()}_selectNode(e){this._selectedNode=e,this.requestUpdate()}_renderTreeNodes(e,t=0){return e.map(a=>o`
      <div class="tree-node" style="--node-level: ${t}">
        <div
          class="tree-node-content ${this._selectedNode?.id===a.id?"selected":""}"
          @click=${()=>this._selectNode(a)}>
          <span
            class="tree-expander ${a.children.length===0?"leaf":""} ${this._expandedNodes.has(a.id)?"expanded":""}"
            @click=${s=>{s.stopPropagation(),a.children.length>0&&this._toggleNode(a.id)}}>
            ${a.children.length>0?this._expandedNodes.has(a.id)?"▼":"▶":""}
          </span>
          <ha-icon icon="${a.icon}"></ha-icon>
          <span class="node-label">${a.label}</span>
        </div>
        ${this._expandedNodes.has(a.id)&&a.children.length>0?o`<div class="tree-node-children">${this._renderTreeNodes(a.children,t+1)}</div>`:""}
      </div>
    `)}_renderNodeDetail(){if(!this._selectedNode)return o`
        <div class="detail-panel-empty">
          <ha-icon icon="mdi:cursor-pointer"></ha-icon>
          <p>Select a data source, entity, processor or buffer on the left.</p>
        </div>
      `;const{type:e,label:t,data:a}=this._selectedNode;return o`
      <div class="detail-panel">
        <div class="detail-header">
          <ha-icon icon="${this._selectedNode.icon}"></ha-icon>
          <h3>${t}</h3>
          <span class="type-chip">${e}</span>
        </div>

        ${this._renderActionButtons()}

        <div class="detail-content">
          ${this._renderDetailContent(e,a,t)}
        </div>
      </div>
    `}_renderActionButtons(){if(!this._selectedNode)return o``;const{type:e,label:t}=this._selectedNode;if(e!=="datasource")return o``;const a=this._isCardLocalSource(t);return o`
      <div class="action-buttons">
        ${a?o`
          <ha-button
            appearance="filled"
            variant="neutral"
            @click=${()=>this._handleEditSource(t)}>
            <ha-icon icon="mdi:pencil" slot="start"></ha-icon>
            Edit source
          </ha-button>
        `:""}
        <ha-button
          appearance="filled"
          variant="neutral"
          @click=${()=>this._handleCopyConfig(t)}>
          <ha-icon icon="mdi:content-copy" slot="start"></ha-icon>
          Copy config
        </ha-button>
      </div>
    `}_isCardLocalSource(e){const t=this.cardConfig?.data_sources||{};return e in t}_handleEditSource(e){this.dispatchEvent(new CustomEvent("edit-source",{detail:{sourceName:e},bubbles:true,composed:true}))}async _handleCopyConfig(e){const t=window.lcards?.core?.dataSourceManager;if(!t)return;const a=t.sources?.get(e);if(!a)return;const s={...a.cfg};delete s.hass;const i=JSON.stringify(s,null,2),n=await K(i);this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:n?`Config for "${e}" copied to clipboard`:"Failed to copy config to clipboard"},bubbles:true,composed:true}))}_renderDetailContent(e,t,a){switch(e){case"datasource":return this._renderDataSourceDetail(t);case"entity":return this._renderEntityDetail(t);case"processors":return this._renderProcessorsOverview(t);case"processor":return this._renderProcessorDetail(t);case"buffers":return this._renderBuffersOverview(t);case"buffer":return this._renderBufferDetail(t);default:return o`<p>No detail view for ${e}</p>`}}_renderDataSourceDetail(e){return o`
      <div class="detail-section">
        <h4>Configuration</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Entity ID:</span>
            <span class="detail-value">${e.cfg?.entity||"N/A"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Attribute:</span>
            <span class="detail-value">${e.cfg?.attribute||"State"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Window:</span>
            <span class="detail-value">${e.windowSeconds||60}s</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Min Emit:</span>
            <span class="detail-value">${e.minEmitMs||0}ms</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Buffer Size:</span>
            <span class="detail-value">${e.buffer?.size()||0} / ${e.buffer?.capacity||0}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Subscribers:</span>
            <span class="detail-value">${e.subscribers?.size||0}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h4>Current Value</h4>
        <div class="current-value">
          ${e.buffer&&e.buffer.size()>0?o`
              <div class="value-display">
                <div><strong>Value:</strong> ${e.buffer.last()?.v??"N/A"}</div>
                <div><strong>Timestamp:</strong> ${e.buffer.last()?.t?new Date(e.buffer.last().t).toLocaleString():"N/A"}</div>
              </div>
            `:o`<em>No data</em>`}
        </div>
      </div>
    `}_renderEntityDetail(e){const t=this.hass?.states?.[e.entityId];return t?o`
      <div class="detail-section">
        <h4>Entity State</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">State:</span>
            <span class="detail-value">${je(this.hass,t)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Last Changed:</span>
            <span class="detail-value">${new Date(t.last_changed).toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h4>Attributes</h4>
        <div class="attributes-table">
          ${Object.entries(t.attributes).map(([a,s])=>o`
            <div class="attribute-row">
              <span class="attribute-key">${Ts(this.hass,t,a)}:</span>
              <span class="attribute-value">${Os(this.hass,t,a)}</span>
            </div>
          `)}
        </div>
      </div>
    `:o`<p>Entity not found: ${e.entityId}</p>`}_renderProcessorDetail(e){const{key:t,processor:a,type:s}=e,i=a.buffer?a.buffer.size():0,n=a.buffer?a.buffer.capacity:0,l=a.config?.from?[a.config.from]:[],d=this._sanitizeForDisplay(a.config);return o`
      <div class="detail-section">
        <h4>Processor: ${t}</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Type:</span>
            <span class="detail-value">${s}</span>
          </div>
          ${l.length>0?o`
            <div class="detail-item">
              <span class="detail-label">Dependencies:</span>
              <span class="detail-value">${l.join(", ")}</span>
            </div>
          `:""}
          <div class="detail-item">
            <span class="detail-label">Buffer:</span>
            <span class="detail-value">${i} / ${n} points</span>
          </div>
          ${a.lastValue!==void 0?o`
            <div class="detail-item">
              <span class="detail-label">Current Value:</span>
              <span class="detail-value">${a.lastValue}</span>
            </div>
          `:""}
        </div>
      </div>

      <div class="detail-section">
        <h4>Configuration</h4>
        <pre class="config-block">${JSON.stringify(d,null,2)}</pre>
      </div>
    `}_sanitizeForDisplay(e,t=0,a=new WeakSet){if(t>10)return"[Max Depth]";if(e==null||typeof e!="object"&&typeof e!="function")return e;if(typeof e=="function")return"[Function]";if(a.has(e))return"[Circular]";if(a.add(e),Array.isArray(e))return e.map(i=>this._sanitizeForDisplay(i,t+1,a));const s={};for(const[i,n]of Object.entries(e)){if(i==="hass"||i==="_hass"||i==="hassInstance"){s[i]="[HASS Object - Hidden]";continue}typeof n!="function"&&(s[i]=this._sanitizeForDisplay(n,t+1,a))}return s}_renderBufferDetail(e){const{buffer:t,bufferType:a}=e;if(!t||!t.size||t.size()===0)return o`
        <div class="detail-section">
          <h4>${a} Buffer</h4>
          <p><em>No data in buffer</em></p>
        </div>
      `;const s=t.size(),n=t.getAll().slice(-10).reverse();return o`
      <div class="detail-section">
        <h4>${a} Buffer (${s} / ${t.capacity} values)</h4>
        <div class="buffer-table">
          ${n.map((l,d)=>o`
            <div class="buffer-row">
              <span class="buffer-index">#${s-d}</span>
              <span class="buffer-time">${new Date(l.t).toLocaleTimeString()}</span>
              <span class="buffer-value">${l.v}</span>
            </div>
          `)}
        </div>
        ${s>10?o`<p class="buffer-note">Showing last 10 of ${s} values</p>`:""}
      </div>
    `}_renderProcessorsOverview(e){if(!e||e.length===0)return o`<p><em>No processors configured</em></p>`;const t={},a=new Map;return e.forEach(([s,i])=>{const n=i.config?.type||"unknown";t[n]=(t[n]||0)+1,i.config?.from&&a.set(s,i.config.from)}),o`
      <div class="detail-section">
        <h4>Processing Pipeline Summary</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Total Processors:</span>
            <span class="detail-value">${e.length}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Dependencies:</span>
            <span class="detail-value">${a.size} processors with dependencies</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h4>By Type</h4>
        <div class="detail-grid">
          ${Object.entries(t).sort((s,i)=>i[1]-s[1]).map(([s,i])=>o`
            <div class="detail-item">
              <span class="detail-label">${s}:</span>
              <span class="detail-value">${i}</span>
            </div>
          `)}
        </div>
      </div>

      <div class="detail-section">
        <h4>All Processors</h4>
        <div class="detail-grid">
          ${e.map(([s,i])=>{const n=i.config?.type||"unknown",l=i.config?.from,d=l?` ← ${l}`:"",h=i.buffer?i.buffer.size():0;return o`
              <div class="detail-item">
                <span class="detail-label">${s}:</span>
                <span class="detail-value">${n}${d} (${h} points)</span>
              </div>
            `})}
        </div>
      </div>

      ${a.size>0?o`
        <div class="detail-section">
          <h4>Dependency Graph</h4>
          <div class="dependency-tree">
            ${e.map(([s,i])=>{const n=i.config?.from;return n?o`
                <div class="dependency-item">
                  <span class="dep-source">${n}</span>
                  <span class="dep-arrow">→</span>
                  <span class="dep-target">${s}</span>
                </div>
              `:""})}
          </div>
        </div>
      `:""}
    `}_renderBuffersOverview(e){const t=this._selectedNode?.id?.split("_");if(!t||t.length<3||t[0]!=="ds")return o`<p><em>Could not determine datasource from node ID</em></p>`;const a=t.slice(1,-1).join("_"),i=window.lcards?.core?.dataSourceManager?.getSource(a);if(!i)return o`<p><em>DataSource "${a}" not found</em></p>`;const n=[];i.buffer&&n.push({name:"Main",buffer:i.buffer,size:i.buffer.size(),capacity:i.buffer.capacity}),i.processorManager?.processorBuffers&&i.processorManager.processorBuffers.size>0&&i.processorManager.processorBuffers.forEach((u,p)=>{n.push({name:`Processor: ${p}`,buffer:u,size:u.size(),capacity:u.capacity})});const l=n.reduce((u,p)=>u+p.size,0),d=n.reduce((u,p)=>u+p.capacity,0),h=l*16;return o`
      <div class="detail-section">
        <h4>Buffers Summary</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Total Buffers:</span>
            <span class="detail-value">${n.length}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Total Entries:</span>
            <span class="detail-value">${l} / ${d}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Est. Memory:</span>
            <span class="detail-value">${h<1024?`${h} B`:`${(h/1024).toFixed(1)} KB`}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h4>All Buffers</h4>
        <div class="detail-grid">
          ${n.map(u=>o`
            <div class="detail-item">
              <span class="detail-label">${u.name}:</span>
              <span class="detail-value">${u.size} / ${u.capacity} (${Math.round(u.size/u.capacity*100)}%)</span>
            </div>
          `)}
        </div>
      </div>
    `}static get styles(){return[xe,M,k`
      :host {
        display: block;
      }

      /* Tree | detail, as a studio's config | preview */
      .studio-layout {
        grid-template-columns: minmax(240px, 32%) 1fr;
        grid-template-rows: minmax(0, 1fr); /* one row at every width (see studio-dialog-styles.js) */
      }

      .tree-head {
        padding: var(--ha-space-3) var(--ha-space-4);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .tree-container {
        flex: 1;
        overflow-y: auto;
        padding: var(--ha-space-2);
        min-height: 0;
      }

      .tree-empty {
        padding: var(--ha-space-6);
        text-align: center;
      }

      .tree-node-content {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        padding: var(--ha-space-2);
        padding-left: calc(var(--ha-space-2) + var(--node-level, 0) * var(--ha-space-4));
        border-radius: var(--ha-border-radius-sm);
        color: var(--primary-text-color);
        cursor: pointer;
        user-select: none;
      }

      .tree-node-content:hover {
        background: var(--secondary-background-color);
      }

      .tree-node-content.selected {
        background: var(--primary-color);
        color: var(--text-primary-color);
      }

      .tree-expander {
        width: 16px;
        flex: none;
        text-align: center;
        font-size: var(--ha-font-size-s);
      }

      .tree-expander.leaf {
        visibility: hidden;
      }

      .tree-node-content ha-icon {
        --mdc-icon-size: 18px;
        flex: none;
      }

      .node-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* Detail pane */
      .preview-panel {
        overflow-y: auto;
        padding: var(--ha-space-4);
      }

      .detail-panel-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: var(--ha-space-3);
        height: 100%;
        color: var(--secondary-text-color);
      }

      .detail-panel-empty ha-icon {
        --mdc-icon-size: 48px;
        opacity: 0.5;
      }

      .detail-header {
        display: flex;
        align-items: center;
        gap: var(--ha-space-3);
        margin-bottom: var(--ha-space-3);
      }

      .detail-header h3 {
        flex: 1;
        margin: 0;
        font-size: var(--ha-font-size-xl);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }

      .type-chip {
        padding: 2px var(--ha-space-2);
        border-radius: var(--ha-border-radius-pill);
        background: var(--primary-color);
        color: var(--text-primary-color);
        font-size: var(--ha-font-size-s);
        font-weight: var(--ha-font-weight-medium);
      }

      .action-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ha-space-2);
        margin-bottom: var(--ha-space-4);
      }

      /* Each block reads like an lcards-form-section card */
      .detail-section {
        margin-bottom: var(--ha-space-3);
        padding: var(--ha-space-3);
        border-radius: var(--ha-border-radius-lg);
        background-color: color-mix(
          in srgb,
          var(--secondary-background-color) 30%,
          color-mix(in srgb, var(--primary-background-color) 25%, transparent)
        );
      }

      .detail-section h4 {
        margin: 0 0 var(--ha-space-3);
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }

      .detail-grid,
      .attributes-table {
        display: grid;
        gap: var(--ha-space-1);
      }

      .detail-item,
      .attribute-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: var(--ha-space-3);
        padding: 6px 0;
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .detail-item:last-child,
      .attribute-row:last-child {
        border-bottom: none;
      }

      .detail-label,
      .attribute-key {
        font-weight: var(--ha-font-weight-medium);
        color: var(--secondary-text-color);
      }

      .detail-value,
      .attribute-value {
        font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
        color: var(--primary-text-color);
        text-align: right;
        overflow-wrap: anywhere;
      }

      /* Code-like blocks */
      .current-value,
      .config-block,
      .value-display,
      .dependency-tree,
      .buffer-table {
        padding: var(--ha-space-3);
        border-radius: var(--ha-border-radius-md);
        background: var(--primary-background-color);
        font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
        font-size: var(--ha-font-size-m);
        color: var(--primary-text-color);
        overflow-x: auto;
      }

      .value-display div {
        margin: var(--ha-space-1) 0;
      }

      .dependency-tree,
      .buffer-table {
        display: grid;
        gap: var(--ha-space-1);
      }

      .buffer-table {
        max-height: 400px;
        overflow-y: auto;
      }

      .dependency-item,
      .buffer-row {
        display: grid;
        align-items: center;
        gap: var(--ha-space-3);
        padding: 6px var(--ha-space-2);
        border-radius: var(--ha-border-radius-sm);
        background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
      }

      .dependency-item {
        display: flex;
      }

      .buffer-row {
        grid-template-columns: 48px 120px 1fr;
      }

      .dep-source,
      .buffer-value {
        color: var(--primary-color);
        overflow-wrap: anywhere;
      }

      .dep-arrow,
      .buffer-index,
      .buffer-time {
        color: var(--secondary-text-color);
      }

      .dep-target {
        color: var(--accent-color, var(--primary-color));
      }

      .buffer-note {
        margin-top: var(--ha-space-2);
      }
    `]}render(){return this.open?o`
      <ha-dialog
        open
        flexcontent
        @closed=${e=>{e.stopPropagation(),e.target===e.currentTarget&&this._handleClose()}}
        header-title="Data Source Browser">
        <div class="dialog-content">
          <div class="studio-layout">
            <div class="config-panel">
              <div class="tree-head">Data sources on this page (${this._treeData.length})</div>
              <div class="tree-container">
                ${this._treeData.length>0?this._renderTreeNodes(this._treeData):o`<p class="hint tree-empty">No data sources are running on this page.</p>`}
              </div>
            </div>
            <div class="preview-panel">
              ${this._renderNodeDetail()}
            </div>
          </div>
        </div>

        <ha-dialog-footer slot="footer">
          <ha-button slot="primaryAction" @click=${this._handleClose} data-dialog="close">Close</ha-button>
        </ha-dialog-footer>
      </ha-dialog>
    `:o``}};c(Dt,"LCARdSDataSourceBrowser");let Ge=Dt;customElements.get("lcards-datasource-browser")||customElements.define("lcards-datasource-browser",Ge);const Nt=class Nt2 extends S{static get properties(){return{editor:{type:Object},hass:{type:Object},_activeSubTab:{type:String,state:true},_dialogOpen:{type:Boolean,state:true},_dialogMode:{type:String,state:true},_editingSource:{type:Object,state:true},_browserOpen:{type:Boolean,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this._activeSubTab="card",this._dialogOpen=false,this._dialogMode="add",this._editingSource=null,this._browserOpen=false,this._browserRef=fi()}static get styles(){return[we,M,ce,k`
        :host {
          display: block;
        }

        ha-tab-group {
          display: block;
          margin-top: var(--ha-space-4);
        }

        ha-tab-group-tab ha-icon {
          --mdc-icon-size: 18px;
          margin-right: var(--ha-space-2);
        }

        .card-sources-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: var(--ha-space-3);
          margin: var(--ha-space-3) 0;
        }
      `]}render(){const e=this.editor?.config?.data_sources||{},t=Object.keys(e).length,s=window.lcards?.core?.dataSourceManager?.sources?.size||0;return o`
      ${de({icon:"mdi:database-search",title:"Data sources",description:"Live state of every data source on this page: values, buffers and processors.",stats:[{value:t,label:t===1?"card source":"card sources"},{value:s,label:"running on this page"}],actions:[{label:"Browse sources",icon:"mdi:database-search",onClick:c(()=>this._openBrowser(),"onClick")}]})}

      <ha-tab-group @wa-tab-show=${this._handleTabChange}>
        <ha-tab-group-tab value="card" ?active=${this._activeSubTab==="card"}>
          <ha-icon icon="mdi:card-outline"></ha-icon>
          This card
        </ha-tab-group-tab>
        <ha-tab-group-tab value="global" ?active=${this._activeSubTab==="global"}>
          <ha-icon icon="mdi:earth"></ha-icon>
          All on this page
        </ha-tab-group-tab>

        <div class="tab-panel">
          ${this._activeSubTab==="global"?this._renderGlobalSources():this._renderCardSources()}
        </div>
      </ha-tab-group>

      <lcards-datasource-studio-dialog
        .hass=${this.hass}
        .mode=${this._dialogMode}
        .sourceName=${this._editingSource?.name}
        .sourceConfig=${this._editingSource?.config}
        .cardConfig=${this.editor?.config}
        .open=${this._dialogOpen}
        @save=${this._handleDialogSave}
        @cancel=${()=>this._dialogOpen=false}>
      </lcards-datasource-studio-dialog>

      <lcards-datasource-browser
        ${mi(this._browserRef)}
        .hass=${this.hass}
        .cardConfig=${this.editor?.config}
        .open=${this._browserOpen}
        @close=${()=>this._browserOpen=false}
        @edit-source=${this._handleBrowserEditSource}>
      </lcards-datasource-browser>
    `}_renderCardSources(){return o`
      <div class="card-sources-header">
        <span class="hint">Data sources defined in this card's config.</span>
        <ha-button variant="brand" appearance="accent" @click=${this._handleAddSource}>
          <ha-icon slot="start" icon="mdi:plus"></ha-icon>
          Add source
        </ha-button>
      </div>

      <lcards-card-datasources-list
        .editor=${this.editor}
        .config=${this.editor.config}
        .hass=${this.hass}
        @edit-datasource=${this._handleEditRequest}
        @delete-datasource=${this._handleDeleteRequest}
        @inspect-source=${this._handleInspectSource}>
      </lcards-card-datasources-list>
    `}_renderGlobalSources(){return o`
      <lcards-global-datasources-panel
        .hass=${this.hass}>
      </lcards-global-datasources-panel>
    `}_handleTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&this._setActiveTab(t)}_setActiveTab(e){this._activeSubTab=e}_openBrowser(){this._browserOpen=true}_handleInspectSource(e){const{sourceName:t}=e.detail;this._browserOpen=true,requestAnimationFrame(()=>{this._browserRef.value&&this._browserRef.value.selectDataSource(t)})}_handleBrowserEditSource(e){const{sourceName:t}=e.detail;this._browserOpen=false,this._activeSubTab="card";const s=(this.editor?.config?.data_sources||{})[t];if(!s){v.warn(`⚠️ [DataSourceEditorTab] Source "${t}" not found in card config`);return}this._dialogMode="edit",this._editingSource={name:t,config:s},this._dialogOpen=true}_handleAddSource(){this._dialogMode="add",this._editingSource=null,this._dialogOpen=true}_handleEditRequest(e){this._dialogMode="edit",this._editingSource=e.detail,this._dialogOpen=true}async _handleDeleteRequest(e){const{name:t}=e.detail,a=window.lcards?.core?.dataSourceManager;if(!a){v.warn("⚠️ [LCARdS] DataSourceManager not available");return}const s=a.getSourceDependents(t);if(s.length>0&&!await this._showDependencyWarningDialog(t,s))return;const i={...this.editor.config.data_sources||{}};if(delete i[t],this.editor.config.data_sources=i,ne(this.editor,"config-changed",{config:this.editor.config}),this.editor._yamlValue!==void 0){this.editor._isUpdatingYaml=true;const{configToYaml:n}=await import("./lcards-yaml-editor-I_tgmrOx.js").then(l=>l.j);this.editor._yamlValue=n(this.editor.config),requestAnimationFrame(()=>{this.editor._isUpdatingYaml=false})}a.removeCardFromSource(t,this.editor.config.id||this.editor._cardGuid),this.editor.requestUpdate(),this.requestUpdate()}_handleDialogSave(e){const{name:t,config:a}=e.detail,s={...this.editor.config.data_sources||{}};if(s[t]=a,this.editor.config={...this.editor.config,data_sources:s},ne(this.editor,"config-changed",{config:this.editor.config}),this._dialogMode==="add"){const i=window.lcards?.core?.dataSourceManager;i&&i.createDataSource(t,a,this.editor.config.id||this.editor._cardGuid,false)}this._dialogOpen=false,this._activeSubTab="card",this.requestUpdate()}_showDependencyWarningDialog(e,t){return ut({title:`Delete ${e}?`,message:`Other cards use it: ${t.join(", ")}. They show errors until their configs stop referring to it. This can't be undone.`,confirmText:"Delete anyway"})}};c(Nt,"LCARdSDataSourceEditorTab");let Ze=Nt;customElements.get("lcards-datasource-editor-tab")||customElements.define("lcards-datasource-editor-tab",Ze);const Mi=[{category:"Entity",items:[{value:"entity",label:"Entity State"},{value:"entity_attr",label:"Entity Attribute"},{value:"target",label:"Entities by label, area or device"}]},{category:"Template",items:[{value:"jinja2",label:"Jinja2 Template"},{value:"javascript",label:"JavaScript Template"}]},{category:"Time",items:[{value:"time_between",label:"Time Between"},{value:"weekday_in",label:"Weekday"},{value:"sun_elevation",label:"Sun Elevation"}]},{category:"Advanced",items:[{value:"map_range_cond",label:"Map Range"},{value:"random_chance",label:"Random Chance"}]},{category:"Logic",items:[{value:"all",label:"ALL (AND sub-group)"},{value:"any",label:"ANY (OR sub-group)"},{value:"not",label:"NOT (negate)"}]}],Pi=Mi.flatMap(r=>r.items.map(e=>({value:e.value,label:`${r.category}: ${e.label}`}))),Di=[{value:"equals",label:"equals"},{value:"not_equals",label:"not equals"},{value:"above",label:"above"},{value:"at_least",label:"at least (≥)"},{value:"below",label:"below"},{value:"at_most",label:"at most (≤)"},{value:"between",label:"between (≥ and ≤)"},{value:"between_exclusive",label:"between (exclusive, > and <)"},{value:"in",label:"in list"},{value:"not_in",label:"not in list"},{value:"regex",label:"regex match"}],ee={between:{loKey:"at_least",hiKey:"at_most"},between_exclusive:{loKey:"above",hiKey:"below"}},Ni=["mon","tue","wed","thu","fri","sat","sun"],It=class It2 extends S{static get properties(){return{value:{type:Object},hass:{type:Object},_operator:{type:String,state:true},_conditions:{type:Array,state:true}}}constructor(){super(),this.value=null,this.hass=null,this._operator="single",this._conditions=[]}static get styles(){return k`
            :host { display: block; }

            .group-header {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 12px;
            }

            .group-header ha-selector {
                flex: 0 0 180px;
                margin-bottom: 0;
            }

            .conditions-list {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .condition-row {
                display: flex;
                gap: 8px;
                align-items: flex-start;
                background: var(--secondary-background-color, rgba(0,0,0,0.05));
                border-radius: 8px;
                padding: 8px;
                border: var(--ha-border-width-sm) solid var(--divider-color, #e0e0e0);
            }

            .condition-row .type-select {
                flex: 0 0 200px;
            }

            .condition-row .condition-fields {
                flex: 1;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .condition-row .delete-btn {
                flex: 0 0 auto;
            }

            .add-condition-row {
                margin-top: 8px;
            }

            .inline-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
            }

            .nested-group {
                border: var(--ha-border-width-sm) solid var(--primary-color, #03a9f4);
                border-radius: 8px;
                padding: 8px;
            }

            ha-selector {
                display: block;
            }
        `}willUpdate(e){e.has("value")&&this._parseValue(this.value)}_parseValue(e){if(!e||typeof e!="object"||Object.keys(e).length===0){this._operator="single",this._conditions=[];return}e.all?(this._operator="all",this._conditions=Array.isArray(e.all)?e.all.map(t=>this._deserializeCondition(t)):[]):e.any?(this._operator="any",this._conditions=Array.isArray(e.any)?e.any.map(t=>this._deserializeCondition(t)):[]):(this._operator="single",this._conditions=[this._deserializeCondition(e)])}_deserializeCondition(e){if(!e||typeof e!="object")return{_type:"entity",entity:""};if(e.all)return{_type:"all",all:e.all};if(e.any)return{_type:"any",any:e.any};if(e.not!==void 0)return{_type:"not",not:e.not};if(e.target!==void 0){const t=this._detectOperator(e);return{_type:"target",target:e.target||{},match:e.match==="all"?"all":"any",attribute:e.attribute||"",operator:t.key,value:t.value}}if(e.entity_attr!==void 0||e.entity!==void 0&&e.attribute!==void 0){const t=this._detectOperator(e);return{_type:"entity_attr",entity:e.entity_attr||e.entity||"",attribute:e.attribute||"",operator:t.key,value:t.value}}if(e.entity!==void 0){const t=this._detectOperator(e);return{_type:"entity",entity:e.entity||"",operator:t.key,value:t.value}}if(e.condition!==void 0){const t=String(e.condition);return t.includes("[[[")&&t.includes("]]]")?{_type:"javascript",template:t.trim().slice(3,-3).trim()}:{_type:"jinja2",template:t}}if(e.jinja2!==void 0)return{_type:"jinja2",template:e.jinja2};if(e.javascript!==void 0)return{_type:"javascript",template:e.javascript};if(e.time_between!==void 0){const t=String(e.time_between).split("-");return{_type:"time_between",after:t[0]||"",before:t[1]||""}}if(e.weekday_in!==void 0)return{_type:"weekday_in",weekdays:e.weekday_in||[]};if(e.sun_elevation!==void 0){const t=e.sun_elevation||{};return{_type:"sun_elevation",above:t.above,below:t.below,at_least:t.at_least,at_most:t.at_most}}if(e.random_chance!==void 0)return{_type:"random_chance",probability:e.random_chance};if(e.map_range_cond!==void 0){const t=e.map_range_cond||{},{entity:a,input:s,output:i,...n}=t;return{_type:"map_range_cond",entity:a||"",input_min:s?.[0]??0,input_max:s?.[1]??100,output_min:i?.[0]??0,output_max:i?.[1]??100,_kept:n}}return e._type?e:{_type:"entity",entity:"",operator:"equals",value:""}}_detectOperator(e){for(const[t,{loKey:a,hiKey:s}]of Object.entries(ee))if(e[a]!==void 0&&e[s]!==void 0)return{key:t,value:{lo:e[a],hi:e[s]}};for(const t of["equals","not_equals","above","at_least","below","at_most","in","not_in","regex"])if(e[t]!==void 0)return{key:t,value:e[t]};return e.state!==void 0?{key:"equals",value:e.state}:{key:"equals",value:""}}_serializeCondition(e){switch(e._type||this._getConditionType(e)){case"entity":{const a=e.operator||"equals",s=ee[a];if(s){const n=e.value||{};return{entity:e.entity||"",[s.loKey]:Number(n.lo??0),[s.hiKey]:Number(n.hi??100)}}const i=e.value!==void 0?e.value:"";return{entity:e.entity||"",[a]:i}}case"entity_attr":{const a=e.operator||"equals",s=ee[a];if(s){const n=e.value||{};return{entity:e.entity||"",attribute:e.attribute||"",[s.loKey]:Number(n.lo??0),[s.hiKey]:Number(n.hi??100)}}const i=e.value!==void 0?e.value:"";return{entity:e.entity||"",attribute:e.attribute||"",[a]:i}}case"target":{const a=e.operator||"equals",s=ee[a],i={target:e.target||{},...e.match==="all"?{match:"all"}:{},...e.attribute?{attribute:e.attribute}:{}};if(s){const n=e.value||{};return{...i,[s.loKey]:Number(n.lo??0),[s.hiKey]:Number(n.hi??100)}}return{...i,[a]:e.value!==void 0?e.value:""}}case"jinja2":return{condition:e.template||""};case"javascript":return{condition:`[[[ ${(e.template||"").trim()} ]]]`};case"time_between":return{time_between:`${e.after||"00:00"}-${e.before||"23:59"}`};case"weekday_in":return{weekday_in:e.weekdays||[]};case"sun_elevation":{const a={};return e.above!==void 0&&e.above!==""&&(a.above=Number(e.above)),e.at_least!==void 0&&e.at_least!==""&&(a.at_least=Number(e.at_least)),e.below!==void 0&&e.below!==""&&(a.below=Number(e.below)),e.at_most!==void 0&&e.at_most!==""&&(a.at_most=Number(e.at_most)),{sun_elevation:a}}case"random_chance":return{random_chance:e.probability!==void 0?Number(e.probability):.5};case"map_range_cond":return{map_range_cond:{...e._kept||{},entity:e.entity||"",input:[e.input_min??0,e.input_max??100],output:[e.output_min??0,e.output_max??100]}};case"all":return{all:e.all||[]};case"any":return{any:e.any||[]};case"not":return{not:e.not!==void 0?e.not:{}};default:{const{_type:a,...s}=e;return s}}}_emit(){const e=this._conditions.map(a=>this._serializeCondition(a));let t;this._operator==="all"?t=e.length>0?{all:e}:null:this._operator==="any"?t=e.length>0?{any:e}:null:t=e.length>0?e[0]:null,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:t},bubbles:true,composed:true}))}_handleOperatorChange(e){const t=e.detail.value;t!==this._operator&&(t==="single"&&this._conditions.length>1&&(this._conditions=[this._conditions[0]]),this._operator=t,this._emit())}_handleAddCondition(){const e={_type:"entity",entity:""};this._operator==="single"&&this._conditions.length===0?this._conditions=[e]:this._operator==="single"?(this._operator="all",this._conditions=[...this._conditions,e]):this._conditions=[...this._conditions,e],this._emit()}_handleDeleteCondition(e){const t=[...this._conditions];t.splice(e,1),this._conditions=t,this._emit()}_handleConditionTypeChange(e,t){const a=[...this._conditions],s=a[e],i=this._getConditionType(s);(i==="entity"||i==="entity_attr")&&(t==="entity"||t==="entity_attr")?a[e]={_type:t,entity:s.entity||"",operator:s.operator||"equals",value:s.value}:a[e]={_type:t},this._conditions=a,this._emit()}_handleConditionFieldChange(e,t,a){const s=[...this._conditions];s[e]={...s[e],[t]:a},this._conditions=s,this._emit()}_handleNestedGroupChange(e,t){const a=[...this._conditions],s=a[e]._type||"all",i=t.detail.value;s==="not"?a[e]={_type:"not",not:i}:a[e]={_type:s,...i||{}},this._conditions=a,this._emit()}_getConditionType(e){return e?e._type?e._type:e.all?"all":e.any?"any":e.not?"not":e.target!==void 0?"target":e.entity!==void 0&&e.attribute!==void 0?"entity_attr":e.entity!==void 0?"entity":e.template!==void 0&&e.template_type==="javascript"?"javascript":e.template!==void 0?"jinja2":e.time_range!==void 0||e.after!==void 0?"time_between":e.weekdays!==void 0?"weekday_in":e.sun_elevation!==void 0||e.sun!==void 0?"sun_elevation":e.probability!==void 0?"random_chance":e.datasource!==void 0?"map_range_cond":"entity":"entity"}render(){const e=[{value:"all",label:"ALL (AND)"},{value:"any",label:"ANY (OR)"},{value:"single",label:"Single condition"}];return o`
            <div @value-changed=${t=>t.stopPropagation()}>
                <div class="group-header">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Operator"}
                        .selector=${{select:{mode:"dropdown",options:e}}}
                        .value=${this._operator}
                        @value-changed=${this._handleOperatorChange}>
                    </ha-selector>
                </div>

                <div class="conditions-list">
                    ${this._conditions.map((t,a)=>this._renderConditionRow(t,a))}
                </div>

                <div class="add-condition-row">
                    <ha-button @click=${this._handleAddCondition}>
                        <ha-icon icon="mdi:plus" slot="icon"></ha-icon>
                        Add Condition
                    </ha-button>
                </div>
            </div>
        `}_renderConditionRow(e,t){const a=this._getConditionType(e);return o`
            <div class="condition-row">
                <div class="type-select">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Type"}
                        .selector=${{select:{mode:"dropdown",options:Pi}}}
                        .value=${a}
                        @value-changed=${s=>this._handleConditionTypeChange(t,s.detail.value)}>
                    </ha-selector>
                </div>
                <div class="condition-fields">
                    ${this._renderConditionFields(e,a,t)}
                </div>
                <ha-icon-button
                    .label=${"Remove condition"}
                    .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}
                    style="color: var(--error-color, #f44336); flex: 0 0 auto; align-self: flex-start; margin-top: 4px;"
                    @click=${()=>this._handleDeleteCondition(t)}>
                </ha-icon-button>
            </div>
        `}_renderConditionFields(e,t,a){const s=c((i,n)=>this._handleConditionFieldChange(a,i,n),"set");switch(t){case"entity":return this._renderEntityFields(e,a,false);case"entity_attr":return this._renderEntityFields(e,a,true);case"target":return this._renderTargetFields(e,a);case"jinja2":return o`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Jinja2 Template"}
                        .helper=${"Must evaluate to true/false, e.g. {{ states('sensor.temp') | float > 20 }}"}
                        .selector=${{template:{}}}
                        .value=${e.template||""}
                        @value-changed=${i=>{s("template",i.detail.value),s("_type","jinja2")}}>
                    </ha-selector>
                `;case"javascript":return o`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"JavaScript Template"}
                        .helper=${"Return true/false, e.g. [[[ return states['sensor.temp'].state > 20; ]]]"}
                        .selector=${{text:{multiline:true}}}
                        .value=${e.template||""}
                        @value-changed=${i=>{s("template",i.detail.value),s("template_type","javascript"),s("_type","javascript")}}>
                    </ha-selector>
                `;case"time_between":return o`
                    <div class="inline-grid">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Start time (HH:MM)"}
                            .selector=${{text:{}}}
                            .value=${e.after||""}
                            @value-changed=${i=>s("after",i.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"End time (HH:MM)"}
                            .selector=${{text:{}}}
                            .value=${e.before||""}
                            @value-changed=${i=>s("before",i.detail.value)}>
                        </ha-selector>
                    </div>
                `;case"weekday_in":return o`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Weekdays"}
                        .selector=${{select:{multiple:true,options:Ni.map(i=>({value:i,label:i.charAt(0).toUpperCase()+i.slice(1)}))}}}
                        .value=${e.weekdays||[]}
                        @value-changed=${i=>s("weekdays",i.detail.value)}>
                    </ha-selector>
                `;case"sun_elevation":return o`
                    <div class="inline-grid">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Above (degrees)"}
                            .selector=${{number:{min:-90,max:90,mode:"box"}}}
                            .value=${e.above??""}
                            @value-changed=${i=>s("above",i.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Below (degrees)"}
                            .selector=${{number:{min:-90,max:90,mode:"box"}}}
                            .value=${e.below??""}
                            @value-changed=${i=>s("below",i.detail.value)}>
                        </ha-selector>
                    </div>
                    <div class="inline-grid">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"At Least (degrees, ≥)"}
                            .selector=${{number:{min:-90,max:90,mode:"box"}}}
                            .value=${e.at_least??""}
                            @value-changed=${i=>s("at_least",i.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"At Most (degrees, ≤)"}
                            .selector=${{number:{min:-90,max:90,mode:"box"}}}
                            .value=${e.at_most??""}
                            @value-changed=${i=>s("at_most",i.detail.value)}>
                        </ha-selector>
                    </div>
                `;case"random_chance":return o`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Probability (0–1)"}
                        .helper=${"e.g. 0.3 = 30% chance"}
                        .selector=${{number:{min:0,max:1,step:.01,mode:"box"}}}
                        .value=${e.probability??.5}
                        @value-changed=${i=>s("probability",i.detail.value)}>
                    </ha-selector>
                `;case"map_range_cond":return o`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Entity"}
                        .selector=${{entity:{}}}
                        .value=${e.entity||""}
                        @value-changed=${i=>s("entity",i.detail.value)}>
                    </ha-selector>
                    <div class="inline-grid">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Input Min"}
                            .selector=${{number:{mode:"box"}}}
                            .value=${e.input_min??0}
                            @value-changed=${i=>s("input_min",i.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Input Max"}
                            .selector=${{number:{mode:"box"}}}
                            .value=${e.input_max??100}
                            @value-changed=${i=>s("input_max",i.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Output Min"}
                            .selector=${{number:{mode:"box"}}}
                            .value=${e.output_min??0}
                            @value-changed=${i=>s("output_min",i.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Output Max"}
                            .selector=${{number:{mode:"box"}}}
                            .value=${e.output_max??100}
                            @value-changed=${i=>s("output_max",i.detail.value)}>
                        </ha-selector>
                    </div>
                `;case"all":case"any":{const i=t==="all"?e.all?{all:e.all}:null:e.any?{any:e.any}:null;return o`
                    <div class="nested-group">
                        <lcards-condition-group-editor
                            .hass=${this.hass}
                            .value=${i}
                            @value-changed=${n=>this._handleNestedGroupChange(a,n)}>
                        </lcards-condition-group-editor>
                    </div>
                `}case"not":{const i=e.not||null;return o`
                    <div class="nested-group">
                        <lcards-condition-group-editor
                            .hass=${this.hass}
                            .value=${i}
                            @value-changed=${n=>this._handleConditionFieldChange(a,"not",n.detail.value)}>
                        </lcards-condition-group-editor>
                    </div>
                `}default:return o`<div>Unknown condition type: ${t}</div>`}}_getAttributeOptions(e){return!e||!this.hass?.states?.[e]?[]:Object.keys(this.hass.states[e].attributes||{}).map(t=>({value:t,label:t}))}_renderEntityFields(e,t,a){const s=c((n,l)=>this._handleConditionFieldChange(t,n,l),"set"),i=a?this._getAttributeOptions(e.entity):[];return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"Entity"}
                .selector=${{entity:{}}}
                .value=${e.entity||""}
                @value-changed=${n=>s("entity",n.detail.value)}>
            </ha-selector>
            ${a?o`
                ${i.length>0?o`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Attribute"}
                            .selector=${{select:{mode:"dropdown",custom_value:true,options:i}}}
                            .value=${e.attribute||""}
                            @value-changed=${n=>s("attribute",n.detail.value)}>
                        </ha-selector>`:o`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Attribute"}
                            .helper=${"Select an entity first to see available attributes"}
                            .selector=${{text:{}}}
                            .value=${e.attribute||""}
                            @value-changed=${n=>s("attribute",n.detail.value)}>
                        </ha-selector>`}
            `:""}
            ${this._renderOperatorFields(e,t)}
        `}_renderOperatorFields(e,t){const a=c((s,i)=>this._handleConditionFieldChange(t,s,i),"set");return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"Operator"}
                .selector=${{select:{mode:"dropdown",options:Di}}}
                .value=${e.operator||"equals"}
                @value-changed=${s=>a("operator",s.detail.value)}>
            </ha-selector>
            ${ee[e.operator]?o`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Min"}
                    .selector=${{text:{}}}
                    .value=${e.value?.lo!==void 0?String(e.value.lo):""}
                    @value-changed=${s=>a("value",{...e.value||{},lo:s.detail.value})}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Max"}
                    .selector=${{text:{}}}
                    .value=${e.value?.hi!==void 0?String(e.value.hi):""}
                    @value-changed=${s=>a("value",{...e.value||{},hi:s.detail.value})}>
                </ha-selector>
            `:o`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Value"}
                    .selector=${{text:{}}}
                    .value=${e.value!==void 0?String(e.value):e.state!==void 0?String(e.state):""}
                    @value-changed=${s=>a("value",s.detail.value)}>
                </ha-selector>
            `}
        `}_renderTargetFields(e,t){const a=c((s,i)=>this._handleConditionFieldChange(t,s,i),"set");return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"Entities"}
                .helper=${"Pick a label, area, device or entities: every entity they include is checked"}
                .selector=${{target:{}}}
                .value=${e.target||{}}
                @value-changed=${s=>a("target",s.detail.value||{})}>
            </ha-selector>
            <ha-selector
                .hass=${this.hass}
                .label=${"Match"}
                .selector=${{select:{mode:"dropdown",options:[{value:"any",label:"Any entity matches"},{value:"all",label:"Every entity matches"}]}}}
                .value=${e.match||"any"}
                @value-changed=${s=>a("match",s.detail.value)}>
            </ha-selector>
            <ha-selector
                .hass=${this.hass}
                .label=${"Attribute"}
                .helper=${"Leave empty to compare the state"}
                .selector=${{text:{}}}
                .value=${e.attribute||""}
                @value-changed=${s=>a("attribute",s.detail.value)}>
            </ha-selector>
            ${this._renderOperatorFields(e,t)}
        `}};c(It,"LCARdSConditionGroupEditor");let Xe=It;customElements.get("lcards-condition-group-editor")||customElements.define("lcards-condition-group-editor",Xe);const Ii=new Set(["type","id","tags","rules","data_sources","grid_options","view_layout","visibility"]);function Qe(r){if(Array.isArray(r))return r.map(Qe);if(!r||typeof r!="object")return r;const e={};for(const[t,a]of Object.entries(r))t==="required"&&Array.isArray(a)||(e[t]=Qe(a));return e}c(Qe,"withoutRequired");function Ri(r,e){if(!r?.properties)return{type:"object",description:e,additionalProperties:true};const t=Object.fromEntries(Object.entries(r.properties).filter(([a])=>!Ii.has(a)));return{type:"object",description:e,properties:Qe(t),additionalProperties:true}}c(Ri,"patchSchema");function is({overlays:r=[],card:e={},getCardSchema:t=c(()=>null,"getCardSchema")}={}){const a=ja.items.properties.apply,s=new Map(r.filter(p=>p?.id).map(p=>[p.id,p]));e.id&&!s.has(e.id)&&s.set(e.id,{id:e.id,type:e.type});const i=new Map,n=c(p=>{const b=p||"unknown";return i.has(b)||i.set(b,t(b)),i.get(b)},"patchFor"),l={};for(const{id:p,type:b}of s.values()){const f=b&&b!=="unknown"?`${b} card`:"overlay";l[p]=Ri(n(b),`Changes to ${p} (${f}) while the rule matches`)}l.all={type:"object",description:"Changes to every overlay on the page (minus exclude)",additionalProperties:true},l.exclude={type:"array",items:{type:"string",enum:[...s.keys()]},description:"Overlay IDs the all/type:/tag:/pattern: selectors skip"};const d=[...new Set(r.flatMap(p=>p.tags??[]))],h=[...s.keys()],u=a.properties.animations.items;return{...a,properties:{...a.properties,overlays:{...a.properties.overlays,description:"What to change, per overlay ID, or per selector: type:<card type>, tag:<tag>, pattern:<regex>",properties:l,additionalProperties:{type:"object",description:"Changes for a type:, tag: or pattern: selector",additionalProperties:true}},animations:{...a.properties.animations,items:{...u,properties:{...u.properties,overlay:{...u.properties.overlay,...h.length?{examples:h}:{}},tag:{...u.properties.tag,...d.length?{examples:d}:{}}}}}}}}c(is,"ruleApplySchema");function Fi(r){const e=ja.items;return{...e,properties:{...e.properties,apply:is(r)}}}c(Fi,"ruleSchema");const gt=c(r=>String(r?.type??"").replace(/^custom:lcards-/,""),"cardTypeOf");function rs(r){const e=window.lcards?.core,t=r?.config??{};let a=[];try{a=e?.systemsManager?.getAllTargetableOverlays?.()??[]}catch{}return{overlays:a,card:{id:t.id,type:gt(t)},getCardSchema:c(s=>e?.configManager?.getCardSchema?.(s)??null,"getCardSchema")}}c(rs,"pageSchemaOptions");const Rt=class Rt2 extends S{static get properties(){return{value:{type:Object},hass:{type:Object},editor:{type:Object},_yamlText:{type:String,state:true},_yamlError:{type:String,state:true},_refExpanded:{type:Boolean,state:true}}}constructor(){super(),this.hass=void 0,this.editor=void 0,this.value={},this._yamlText="",this._yamlError="",this._refExpanded=false,this._emitted=null,this._schema=null}static get styles(){return[M,k`
            :host { display: block; }

            .yaml-error {
                color: var(--error-color);
                font-size: var(--ha-font-size-s);
                margin-top: var(--ha-space-1);
            }

            .table-wrapper {
                overflow-x: auto;
            }

            .ref-table {
                min-width: 100%;
                width: max-content;
                border-collapse: collapse;
                font-size: var(--ha-font-size-m);
            }

            .ref-table th {
                padding: var(--ha-space-2) var(--ha-space-3);
                text-align: left;
                font-weight: var(--ha-font-weight-medium);
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                border-bottom: var(--ha-border-width-md) solid var(--divider-color);
                white-space: nowrap;
            }

            .ref-table td {
                padding: var(--ha-space-1) var(--ha-space-3);
                border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
                white-space: nowrap;
                color: var(--secondary-text-color);
            }

            .ref-table tr:last-child td {
                border-bottom: none;
            }

            .ref-table tbody tr:hover {
                background: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
            }

            .ref-id {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
            }

            .ref-table ha-icon-button {
                --ha-icon-button-size: 28px;
                --mdc-icon-size: 16px;
            }

            .ref-empty {
                margin: 0;
            }

            .starter {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: var(--ha-space-2);
                margin-bottom: var(--ha-space-2);
            }

            .selectors {
                margin: var(--ha-space-2) 0 0;
            }

            .selectors code {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
            }
        `]}willUpdate(e){e.has("value")&&this.value!==this._emitted&&this._syncFromValue()}connectedCallback(){super.connectedCallback(),this._schema=null}_syncFromValue(){try{const e=this.value||{};this._yamlText=Object.keys(e).length?V(e):"",this._yamlError=""}catch(e){this._yamlError=String(e)}}_getDiscoverableOverlays(){try{return window.lcards?.core?.systemsManager?.getAllTargetableOverlays()||[]}catch{return[]}}_getSchema(){return this._schema||(this._schema=is(rs(this.editor))),this._schema}flush(){this.renderRoot?.querySelector("lcards-yaml-editor")?.flush?.()}_emit(e){this._emitted=e,this.value=e,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:e},bubbles:true,composed:true}))}_handleYamlChange(e){e.stopPropagation();const t=e.detail.value;this._yamlText=t;try{const a=t.trim()?oe(t):{};this._yamlError="",this._emit(a||{})}catch(a){this._yamlError=`YAML error: ${a.message}`}}async _startWithCard(){const e=this.editor?.config??{};let t=e.id;if(!t){const a=new Set(this._getDiscoverableOverlays().map(n=>n.id)),s=String(e.entity??"").split(".")[1]||gt(e).replace(/-/g,"_")||"card";let i=s;for(let n=2;a.has(i);n++)i=`${s}_${n}`;if(t=await Es({title:"Give this card an id",message:"Rules target cards by id. This card has none, so it gets a new random one on every page load.",label:"Card ID",value:i,confirmText:"Set id"}),!t)return;if(!/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(t)){this._yamlError="A card id starts with a letter or _, then letters, digits, _ or -.";return}this.editor._updateConfig({id:t}),this._schema=null}this._yamlError="",this._yamlText=`overlays:
  ${t}:
    `}render(){const e=this.editor?.config?.id;return o`
            ${this._yamlText.trim()?"":o`
                <div class="starter">
                    <span class="hint">Type an overlay ID, or start with this card. Ctrl+Space lists what can go next.</span>
                    <ha-button appearance="outlined" variant="brand" size="s" @click=${()=>this._startWithCard()}>
                        <ha-icon icon="mdi:target" slot="start"></ha-icon>
                        ${e?`Start with ${e}`:"Start with this card"}
                    </ha-button>
                </div>
            `}
            <lcards-yaml-editor
                .hass=${this.hass}
                .schema=${this._getSchema()}
                .value=${this._yamlText}
                @value-changed=${this._handleYamlChange}>
            </lcards-yaml-editor>
            ${this._yamlError?o`<div class="yaml-error">${this._yamlError}</div>`:""}

            <lcards-form-section
                header="Targets on this page"
                description="Overlay IDs, card types and tags you can change"
                icon="mdi:layers-search"
                ?expanded=${this._refExpanded}
                ?outlined=${false}
                @expanded-changed=${t=>this._refExpanded=t.detail.expanded}>
                ${this._renderOverlayReference()}
            </lcards-form-section>
        `}_renderOverlayReference(){const e=this._getDiscoverableOverlays();return e.length===0?o`<p class="hint ref-empty">No targets on this page yet: cards register when they render.</p>`:o`
            <div class="table-wrapper"><table class="ref-table">
                <thead>
                    <tr><th>ID</th><th>Type</th><th>Tags</th><th></th></tr>
                </thead>
                <tbody>
                    ${e.map(t=>o`
                        <tr>
                            <td class="ref-id">${t.id}</td>
                            <td>${t.type||"-"}</td>
                            <td>${t.tags?.length?t.tags.join(", "):"-"}</td>
                            <td>
                                <ha-icon-button .label=${"Copy ID"} title="Copy ID" @click=${()=>K(t.id)}>
                                    <ha-icon icon="mdi:content-copy"></ha-icon>
                                </ha-icon-button>
                            </td>
                        </tr>
                    `)}
                </tbody>
            </table></div>
            <p class="hint selectors">
                Selectors: <code>all</code>, <code>type:button</code>, <code>tag:name</code>,
                <code>pattern:regex</code>; <code>exclude: [id]</code> skips IDs.
            </p>
        `}};c(Rt,"LCARdSRuleApplyEditor");let et=Rt;customElements.get("lcards-rule-apply-editor")||customElements.define("lcards-rule-apply-editor",et);const Ft=class Ft2 extends S{static get properties(){return{hass:{type:Object},mode:{type:String},rule:{type:Object},open:{type:Boolean},editor:{type:Object},_ruleId:{type:String,state:true},_ruleName:{type:String,state:true},_priority:{type:Number,state:true},_enabled:{type:Boolean,state:true},_stop:{type:Boolean,state:true},_when:{type:Object,state:true},_apply:{type:Object,state:true},_errors:{type:Object,state:true},_applyWarning:{type:Boolean,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this.mode="add",this.open=false,this.rule=null,this._resetForm()}static get styles(){return k`
            :host { display: block; }

            ha-dialog {
                --ha-dialog-width-md: min(900px, 95vw);
            }

            .form-content {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-4);
                padding: var(--ha-space-2) 0;
                --lcards-section-spacing: 0;
            }

            ha-selector {
                display: block;
                margin-bottom: var(--ha-space-3);
            }

            .identity-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: var(--ha-space-3);
                align-items: start;
            }

            .identity-right {
                display: grid;
                grid-template-columns: 1fr 1fr 1fr;
                gap: var(--ha-space-3);
                align-items: start;
            }

            .error-text {
                color: var(--error-color);
                font-size: var(--ha-font-size-s);
                margin-top: calc(-1 * var(--ha-space-2));
                margin-bottom: var(--ha-space-1);
            }

            lcards-message {
                display: block;
                margin-bottom: var(--ha-space-2);
            }

            @media (max-width: 600px) {
                .identity-grid {
                    grid-template-columns: 1fr;
                }
                .identity-right {
                    grid-template-columns: 1fr;
                }
            }
        `}_resetForm(){const e=this.rule||{};this._ruleId=e.id||"",this._ruleName=e.name||"",this._priority=e.priority!==void 0?e.priority:0,this._enabled=e.enabled!==false,this._stop=e.stop===true,this._when=e.when||null,this._apply=e.apply||{},this._errors={},this._applyWarning=false}willUpdate(e){e.has("open")&&this.open&&this._resetForm()}_validateId(e=false){const t=this._ruleId?this._ruleId.trim():"";let a=null;if(t?/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(t)?this.mode==="add"&&(this.editor?.config?.rules||[]).some(i=>i.id===t)&&(a=`A rule with id "${t}" already exists`):a="ID must start with a letter or _, then letters/digits/_ or -":a="Rule ID is required",!e)if(a)this._errors={...this._errors,id:a};else{const s={...this._errors};delete s.id,this._errors=s}return a===null}_isValid(){return this._validateId(true)}_handleSave(){if(this.renderRoot.querySelector("lcards-rule-apply-editor")?.flush?.(),!this._validateId())return;const e={id:this._ruleId.trim(),name:this._ruleName||void 0,priority:this._priority,enabled:this._enabled,stop:this._stop,when:this._when||void 0,apply:this._apply||{}},t=Object.fromEntries(Object.entries(e).filter(([,s])=>s!==void 0));if(!(t.apply&&(Object.keys(t.apply.overlays||{}).length>0||t.apply.tags&&t.apply.tags.length>0||t.apply.animations&&t.apply.animations.length>0||!!t.apply.base_svg))&&!this._applyWarning){v.warn("[RuleEditorDialog] Apply section is empty — showing warning before save:",t.id),this._applyWarning=true;return}v.debug("[RuleEditorDialog] Saving rule:",t.id),this.dispatchEvent(new CustomEvent("save",{detail:{rule:t},bubbles:true,composed:true}))}_handleCancel(){this.dispatchEvent(new CustomEvent("cancel",{bubbles:true,composed:true}))}_handleDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._handleCancel()}_ignoreKeydown(e){e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.stopPropagation()}render(){return this.open?o`
            <ha-dialog
                open
                prevent-scrim-close
                header-title=${this.mode==="add"?"Add Rule":`Edit Rule: ${this.rule?.id||""}`}
                @closed=${this._handleDialogClosed}>

                <div @keydown=${this._ignoreKeydown}>
                    ${this._renderForm()}
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" @click=${this._handleCancel}>Cancel</ha-button>
                    <ha-button slot="primaryAction"
                        variant="brand"
                        @click=${this._handleSave}
                        ?disabled=${!this._isValid()}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        ${this.mode==="add"?"Create rule":"Save rule"}
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `:o``}_renderForm(){return o`
            <div class="form-content">

                <!-- Rule Identity -->
                <lcards-form-section
                    header="Rule Identity"
                    icon="mdi:identifier"
                    ?expanded=${true}
                    ?outlined=${false}>

                    <!-- ID + Name row -->
                    <div class="identity-grid">
                        <div>
                            <ha-selector
                                ?autofocus=${this.mode!=="edit"}
                                .hass=${this.hass}
                                .label=${"Rule ID"}
                                .required=${true}
                                .helper=${"Unique identifier: letters, digits, _ or - (must start with letter or _)"}
                                .selector=${{text:{}}}
                                .value=${this._ruleId}
                                .disabled=${this.mode==="edit"}
                                @value-changed=${e=>{this._ruleId=e.detail.value,this._validateId()}}>
                            </ha-selector>
                            ${this._errors.id?o`<div class="error-text">${this._errors.id}</div>`:""}
                        </div>
                        <div>
                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Name (optional)"}
                                .required=${false}
                                .helper=${"Human-readable label for this rule"}
                                .selector=${{text:{}}}
                                .value=${this._ruleName}
                                @value-changed=${e=>this._ruleName=e.detail.value}>
                            </ha-selector>
                        </div>
                    </div>

                    <!-- Priority + Enabled + Stop row -->
                    <div class="identity-right">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Priority"}
                            .required=${false}
                            .helper=${"Higher values execute first (0–1000)"}
                            .selector=${{number:{min:0,max:1e3,mode:"box"}}}
                            .value=${this._priority}
                            @value-changed=${e=>this._priority=e.detail.value}>
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Enabled"}
                            .helper=${"Disable to temporarily skip this rule"}
                            .selector=${{boolean:{}}}
                            .value=${this._enabled}
                            @value-changed=${e=>this._enabled=e.detail.value}>
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Stop Processing"}
                            .helper=${"When true, lower-priority rules will not be evaluated after this one matches"}
                            .selector=${{boolean:{}}}
                            .value=${this._stop}
                            @value-changed=${e=>this._stop=e.detail.value}>
                        </ha-selector>
                    </div>
                </lcards-form-section>

                <!-- Conditions (when) -->
                <lcards-form-section
                    header="Conditions"
                    description="Rule fires when these conditions are met. Leave empty to always apply."
                    icon="mdi:filter"
                    ?expanded=${true}
                    ?outlined=${false}>

                    <lcards-condition-group-editor
                        .hass=${this.hass}
                        .value=${this._when}
                        @value-changed=${e=>this._when=e.detail.value}>
                    </lcards-condition-group-editor>
                </lcards-form-section>

                <!-- Apply -->
                <lcards-form-section
                    header="Apply"
                    description="What to change while the rule matches: an overlay ID (or selector) and its changes, as YAML."
                    icon="mdi:magic-staff"
                    ?expanded=${true}
                    ?outlined=${false}>

                    ${this._applyWarning?o`
                        <lcards-message type="warning">
                            Apply is empty: the rule will match but change nothing. Add at least one target.
                        </lcards-message>
                    `:""}

                    <lcards-rule-apply-editor
                        .hass=${this.hass}
                        .editor=${this.editor}
                        .value=${this._apply}
                        @value-changed=${e=>{this._apply=e.detail.value,this._applyWarning=false}}>
                    </lcards-rule-apply-editor>
                </lcards-form-section>

            </div>
        `}};c(Ft,"LCARdSRuleEditorDialog");let tt=Ft;customElements.get("lcards-rule-editor-dialog")||customElements.define("lcards-rule-editor-dialog",tt);const Bi=W(Z.rules),Li={new:"New: applies when you save",changed:"Changed: applies when you save",removed:"Removed: applies when you save"};function Vi(r,e){const t=c(a=>Array.isArray(a)?a.map(t):a&&typeof a=="object"?Object.fromEntries(Object.keys(a).filter(s=>!s.startsWith("_")).sort().map(s=>[s,t(a[s])])):a,"canon");return JSON.stringify(t(r))===JSON.stringify(t(e))}c(Vi,"sameRule");const Ui=[["id","Rule"],["priority","Priority"],["enabled","Status"],["source","Source card"],["target","Target"],[null,"Conditions"],["actions","Changes"]],Bt=class Bt2 extends S{static get properties(){return{editor:{type:Object},cardId:{type:String},hass:{type:Object},_rules:{type:Array,state:true},_sortColumn:{type:String,state:true},_sortDirection:{type:String,state:true},_previewDialogOpen:{type:Boolean,state:true},_previewRule:{type:Object,state:true},_previewEditable:{type:Boolean,state:true},_previewError:{type:String,state:true},_editDialogOpen:{type:Boolean,state:true},_editingRule:{type:Object,state:true},_editMode:{type:String,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this._rules=[],this._sortColumn="id",this._sortDirection="asc",this.cardId="",this._previewDialogOpen=false,this._previewRule=null,this._previewEditable=false,this._previewError="",this._refreshTimer=null,this._editDialogOpen=false,this._editingRule=null,this._editMode="add"}static get styles(){return[M,ce,k`
            :host {
                display: block;
                padding: var(--ha-space-4) 0;
            }

            .rules-dashboard {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
                --lcards-section-spacing: 0;
            }

            .empty {
                margin: 0;
            }

            /* The table on the black inset, so rows read clearly on any card background */
            .table-wrapper {
                overflow-x: auto;
                background: var(--primary-background-color);
                border-radius: var(--ha-border-radius-lg);
                padding: var(--ha-space-2) var(--ha-space-3);
            }

            .pending {
                margin-top: 2px;
                font-size: var(--ha-font-size-s);
                color: var(--warning-color);
            }

            ha-dialog.rule-details {
                --ha-dialog-width-md: min(900px, 95vw);
            }

            .rules-table {
                min-width: 100%;
                width: max-content;
                border-collapse: collapse;
                font-size: var(--ha-font-size-m);
            }

            .rules-table th {
                padding: var(--ha-space-2) var(--ha-space-3);
                text-align: left;
                font-weight: var(--ha-font-weight-medium);
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                border-bottom: var(--ha-border-width-md) solid var(--divider-color);
                white-space: nowrap;
            }

            .rules-table th.sortable {
                cursor: pointer;
                user-select: none;
            }

            .rules-table th.sortable:hover,
            .rules-table th.sorted {
                color: var(--primary-text-color);
            }

            .rules-table th ha-icon {
                --mdc-icon-size: 14px;
                margin-left: var(--ha-space-1);
                opacity: 0.5;
            }

            .rules-table th.sorted ha-icon {
                opacity: 1;
            }

            .rules-table td {
                padding: var(--ha-space-2) var(--ha-space-3);
                border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
                white-space: nowrap;
                color: var(--primary-text-color);
            }

            .rules-table tr:last-child td {
                border-bottom: none;
            }

            .rules-table tbody tr:hover {
                background: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
            }

            .rules-table tr.highlight {
                background: color-mix(in srgb, var(--primary-color) 12%, transparent);
                box-shadow: inset var(--ha-border-width-lg) 0 0 var(--primary-color);
            }

            .mono {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
            }

            .rule-id {
                font-weight: var(--ha-font-weight-medium);
            }

            .sub {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }

            .muted {
                color: var(--secondary-text-color);
            }

            .status {
                display: inline-flex;
                align-items: center;
                gap: var(--ha-space-1);
            }

            .status-dot {
                width: 8px;
                height: 8px;
                border-radius: var(--ha-border-radius-circle);
                background: var(--error-color);
            }

            .status-dot.enabled {
                background: var(--success-color);
            }

            .stop-icon {
                --mdc-icon-size: 16px;
                color: var(--warning-color);
                vertical-align: middle;
                margin-left: var(--ha-space-1);
            }

            .row-actions {
                display: flex;
                align-items: center;
                justify-content: flex-end;
                --ha-icon-button-size: 32px;
                --mdc-icon-size: 18px;
                color: var(--primary-color);
            }

            .row-actions .danger {
                color: var(--error-color);
            }

            /* Rule details dialog */
            .details {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
            }

            .details-inset {
                background: var(--primary-background-color);
                border-radius: var(--ha-border-radius-lg);
                padding: var(--ha-space-2) var(--ha-space-4);
            }

            .info-row {
                display: flex;
                justify-content: space-between;
                gap: var(--ha-space-4);
                padding: 6px 0;
                border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
            }

            .info-row:last-child {
                border-bottom: none;
            }

            .info-row .label {
                font-weight: var(--ha-font-weight-medium);
                color: var(--secondary-text-color);
            }

            .info-row .value {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                text-align: right;
                overflow-wrap: anywhere;
            }

            .details ha-code-editor {
                --code-mirror-max-height: 40vh;
            }
        `]}connectedCallback(){super.connectedCallback(),this._loadRules()}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._refreshTimer??void 0)}willUpdate(){this._loadRules()}_loadRules(){const e=window.lcards?.core?.rulesManager;e&&typeof e.getAllRules=="function"?this._rules=[...e.getAllRules()||[]]:(v.warn("⚠️ [RulesDashboard] RulesManager not available or getAllRules not implemented"),this._rules=[])}_rows(){const e=this.editor?.config??{},t=e.rules||[],a=new Set(t.map(n=>n.id)),s=new Map(this._rules.map(n=>[n.id,n])),i=[];for(const n of this._rules){if(a.has(n.id))continue;const l=this.cardId&&n._sourceCardId===this.cardId;i.push(l?{...n,_pending:"removed"}:n)}for(const n of t){const l=s.get(n.id);i.push({...n,_sourceCardId:l?._sourceCardId??(this.cardId||"this card"),_sourceCardType:l?._sourceCardType??`lcards-${gt(e)}`,_pending:l?Vi(l,n)?void 0:"changed":"new"})}return i}_isTargetingCard(e,t){return!e||!t?false:e.target===t||e.cardId===t||Array.isArray(e.target)&&e.target.includes(t)?true:e.tags&&Array.isArray(e.tags)?false:!!(e.apply&&e.apply.overlays&&Object.keys(e.apply.overlays).includes(t))}_isOwnedRule(e){return e._pending==="removed"?false:(this.editor?.config?.rules||[]).some(a=>a.id===e.id)}_handleAddRule(){this._editingRule=null,this._editMode="add",this._editDialogOpen=true}_handleEditRule(e){this._editingRule=typeof globalThis.structuredClone=="function"?globalThis.structuredClone(e):JSON.parse(JSON.stringify(e)),this._editMode="edit",this._editDialogOpen=true}async _handleDeleteRule(e){if(!await ut({title:`Delete ${e.id}?`,message:"It's removed from this card's config. Cards keep its effect until you save the card."}))return;const a=this.editor?.config?.rules||[];this._applyRulesChange(a.filter(s=>s.id!==e.id))}_handleToggleRule(e){const a=(this.editor?.config?.rules||[]).map(s=>s.id===e.id?{...s,enabled:s.enabled===false}:s);this._applyRulesChange(a)}_handleMoveUp(e){const t=[...this.editor?.config?.rules||[]],a=t.findIndex(s=>s.id===e.id);a<=0||([t[a-1],t[a]]=[t[a],t[a-1]],this._applyRulesChange(t))}_handleMoveDown(e){const t=[...this.editor?.config?.rules||[]],a=t.findIndex(s=>s.id===e.id);a<0||a>=t.length-1||([t[a],t[a+1]]=[t[a+1],t[a]],this._applyRulesChange(t))}_handleRuleSave(e){const t=e.detail.rule,a=[...this.editor?.config?.rules||[]];if(this._editMode==="add")a.push(t);else{const s=a.findIndex(i=>i.id===t.id);s>=0?a[s]=t:a.push(t)}this._applyRulesChange(a),this._editDialogOpen=false,this._editingRule=null}_handleRuleDialogClose(){this._editDialogOpen=false,this._editingRule=null}_applyRulesChange(e){this.editor&&(this.editor.config={...this.editor.config,rules:e},ne(this.editor,"config-changed",{config:this.editor.config}),this.requestUpdate(),clearTimeout(this._refreshTimer??void 0),this._refreshTimer=setTimeout(()=>this.requestUpdate(),1e3))}_handleSort(e){this._sortColumn===e?this._sortDirection=this._sortDirection==="asc"?"desc":"asc":(this._sortColumn=e,this._sortDirection="asc"),this.requestUpdate()}_getSortedRules(e){const t=[...e],a=this._sortColumn,s=this._sortDirection;return t.sort((i,n)=>{let l,d;switch(a){case"id":l=i.id||"",d=n.id||"";break;case"type":l=i.type||"overlay",d=n.type||"overlay";break;case"priority":l=i.priority||0,d=n.priority||0;break;case"enabled":l=i.enabled!==false?1:0,d=n.enabled!==false?1:0;break;case"target":l=this._getRuleTargets(i),d=this._getRuleTargets(n);break;case"source":l=this._getSourceCard(i),d=this._getSourceCard(n);break;case"actions":l=this._getActionsCount(i),d=this._getActionsCount(n);break;default:return 0}return l<d?s==="asc"?-1:1:l>d?s==="asc"?1:-1:0}),t}_getConditionSummary(e){const t=e.when||e.conditions;if(!t)return"No conditions";const a=t.all?"all":t.any?"any":t.not?"not":null;if(a){const s=t[a],i=Array.isArray(s)?s.length:0;return`${a.toUpperCase()} (${i} condition${i!==1?"s":""})`}if(t.entity){let s=`entity: ${t.entity}`;return t.state&&(s+=`, state: ${t.state}`),t.above!==void 0&&(s+=`, above: ${t.above}`),t.below!==void 0&&(s+=`, below: ${t.below}`),s}return"Custom condition"}_getRuleTargets(e){if(e.target)return Array.isArray(e.target)?e.target.join(", "):e.target;if(e.apply&&e.apply.overlays){const t=Object.keys(e.apply.overlays);if(t.length>0)return t.join(", ")}return"Global"}_getActionsCount(e){if(e.actions&&Array.isArray(e.actions))return e.actions.length;if(e.apply){let t=0;return e.apply.overlays&&(t+=Object.keys(e.apply.overlays).length),e.apply.animations&&(t+=e.apply.animations.length),e.apply.base_svg&&(t+=1),t}return 0}_getSourceCard(e){if(e._sourceCardId)return e._sourceCardId;const t=this._getRuleTargets(e);return t&&t!=="Global"?t.split(", ")[0]:"Unknown"}_getSourceCardType(e){return e._sourceCardType||"unknown"}_ruleYaml(e){const t=Object.fromEntries(Object.entries(e).filter(([a])=>!a.startsWith("_")));return V([t])}_handleCopyYAML(e){K(this._ruleYaml(e)).then(t=>{t&&v.info("[RulesDashboard] Copied rule YAML to clipboard:",e.id)})}_handlePreview(e,t=false){this._previewRule=e,this._previewEditable=t,this._previewError="",this._previewDialogOpen=true}_closePreviewDialog(){this._previewDialogOpen=false,this._previewRule=null,this._previewError=""}_savePreviewYaml(){const e=this.renderRoot.querySelector("ha-dialog.rule-details lcards-yaml-editor");e?.flush?.();let t;try{t=oe(e?.value??"")}catch(i){this._previewError=`YAML error: ${i.message}`;return}if(Array.isArray(t)&&(t=t[0]),!t||typeof t!="object"||typeof t.id!="string"||!t.id.trim()){this._previewError="A rule needs an id.";return}const a=[...this.editor?.config?.rules||[]],s=a.findIndex(i=>i.id===this._previewRule.id);if(t.id!==this._previewRule.id&&a.some(i=>i.id===t.id)){this._previewError=`This card already has a rule with id ${t.id}.`;return}s>=0?a[s]=t:a.push(t),this._applyRulesChange(a),this._closePreviewDialog()}_renderRulesTable(e,t=false){const a=this._getSortedRules(e),s=c(i=>this._sortColumn!==i?"mdi:swap-vertical":this._sortDirection==="asc"?"mdi:arrow-up":"mdi:arrow-down","sortIcon");return o`
            <div class="table-wrapper">
                <table class="rules-table">
                    <thead>
                        <tr>
                            ${Ui.map(([i,n])=>i?o`
                                <th class="sortable ${this._sortColumn===i?"sorted":""}"
                                    @click=${()=>this._handleSort(i)}>
                                    ${n}<ha-icon icon=${s(i)}></ha-icon>
                                </th>
                            `:o`<th>${n}</th>`)}
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${a.map(i=>{const n=i.enabled!==false,l=this._getActionsCount(i);return o`
                                <tr class=${t&&this._isTargetingCard(i,this.cardId)?"highlight":""}>
                                    <td class="mono rule-id">${i.id||"-"}</td>
                                    <td class="mono">
                                        ${i.priority??0}
                                        ${i.stop===true?o`<ha-icon class="stop-icon" icon="mdi:octagon" title="Stops lower-priority rules"></ha-icon>`:m}
                                    </td>
                                    <td>
                                        <span class="status">
                                            <span class="status-dot ${n?"enabled":""}"></span>
                                            ${n?"Enabled":"Disabled"}
                                        </span>
                                        ${i._pending?o`<div class="pending">${Li[i._pending]}</div>`:m}
                                    </td>
                                    <td>
                                        <div class="mono">${this._getSourceCard(i)}</div>
                                        <div class="sub">${this._getSourceCardType(i)}</div>
                                    </td>
                                    <td class="mono muted">${this._getRuleTargets(i)}</td>
                                    <td class="muted">${this._getConditionSummary(i)}</td>
                                    <td>${l}</td>
                                    <td>${this._renderRowActions(i,n)}</td>
                                </tr>
                            `})}
                    </tbody>
                </table>
            </div>
        `}_renderRowActions(e,t){const a=c((s,i,n,l="")=>o`
            <ha-icon-button class=${l} .label=${s} title=${s} @click=${n}>
                <ha-icon icon=${i}></ha-icon>
            </ha-icon-button>
        `,"button");return o`
            <div class="row-actions">
                ${this._isOwnedRule(e)?a("Edit as YAML","mdi:code-braces",()=>this._handlePreview(e,true)):a("View rule","mdi:eye",()=>this._handlePreview(e))}
                ${a("Copy rule YAML","mdi:content-copy",()=>this._handleCopyYAML(e))}
                ${this._isOwnedRule(e)?o`
                    ${a("Edit rule","mdi:pencil",()=>this._handleEditRule(e))}
                    ${a(t?"Disable rule":"Enable rule",t?"mdi:toggle-switch":"mdi:toggle-switch-off",()=>this._handleToggleRule(e))}
                    ${a("Move up","mdi:arrow-up",()=>this._handleMoveUp(e))}
                    ${a("Move down","mdi:arrow-down",()=>this._handleMoveDown(e))}
                    ${a("Delete rule","mdi:delete",()=>this._handleDeleteRule(e),"danger")}
                `:m}
            </div>
        `}_renderPreviewDialog(){if(!this._previewRule)return m;const e=this._previewRule,t=this._previewEditable,a=this._getActionsCount(e),s=Object.fromEntries(Object.entries(e).filter(([n])=>!n.startsWith("_"))),i=[["Source card",`${this._getSourceCard(e)} (${this._getSourceCardType(e)})`],["Target",this._getRuleTargets(e)],["Conditions",this._getConditionSummary(e)],["Changes",`${a} change${a!==1?"s":""}`]];return o`
            <ha-dialog
                class="rule-details"
                .open=${this._previewDialogOpen}
                ?prevent-scrim-close=${t}
                @closed=${n=>{n.stopPropagation(),n.target===n.currentTarget&&this._closePreviewDialog()}}
                header-title=${t?`Edit ${e.id} as YAML`:e.id||"Rule"}>
                <div class="details">
                    <div class="details-inset">
                        ${i.map(([n,l])=>o`
                            <div class="info-row"><span class="label">${n}</span><span class="value">${l}</span></div>
                        `)}
                    </div>
                    ${t?o`<p class="hint">The whole rule: id, when, apply, priority, ... Ctrl+Space lists what can go next.</p>`:m}
                    <lcards-yaml-editor
                        .hass=${this.hass}
                        .schema=${Fi(rs(this.editor))}
                        .value=${V(s)}
                        .readOnly=${!t}>
                    </lcards-yaml-editor>
                    ${this._previewError?o`<div class="banner error">${this._previewError}</div>`:m}
                </div>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" @click=${()=>this._handleCopyYAML(e)}>
                        <ha-icon icon="mdi:content-copy" slot="start"></ha-icon>
                        Copy YAML
                    </ha-button>
                    ${t?o`
                        <ha-button slot="secondaryAction" appearance="plain" data-dialog="close">Cancel</ha-button>
                        <ha-button slot="primaryAction" variant="brand" @click=${()=>this._savePreviewYaml()}>
                            <ha-icon icon="mdi:check" slot="start"></ha-icon>
                            Save
                        </ha-button>
                    `:o`<ha-button slot="primaryAction" data-dialog="close">Close</ha-button>`}
                </ha-dialog-footer>
            </ha-dialog>
        `}render(){const e=this._rows(),t=e.filter(i=>i._pending!=="removed"&&this._isTargetingCard(i,this.cardId)),a=e.filter(i=>i._pending!=="removed"),s=a.filter(i=>i.enabled!==false).length;return o`
            <div class="rules-dashboard">
                ${de({icon:"mdi:format-list-checks",title:"Rules",description:"Rules change cards' settings while their conditions are met, on any card on the page.",stats:[{value:t.length,label:"targeting this card"},{value:a.length,label:"on this page"},{value:s,label:"enabled"}],actions:[{label:"Add rule",icon:"mdi:plus",onClick:c(()=>this._handleAddRule(),"onClick")},{label:"Rules guide",icon:"mdi:book-open-variant",onClick:c(()=>window.open(Bi,"_blank","noopener"),"onClick")}]})}

                <div class="banner info refresh-notice">
                    <ha-icon icon="mdi:information-outline"></ha-icon>
                    Rule changes show in the preview straight away and on the dashboard when you save the card.
                </div>

                <lcards-form-section
                    header="Rules targeting this card"
                    icon="mdi:target"
                    ?expanded=${true}>
                    ${t.length>0?this._renderRulesTable(t):o`<p class="hint empty">No rules target this card. Add one above, or write them on the YAML tab.</p>`}
                </lcards-form-section>

                <lcards-form-section
                    header="All rules on this page"
                    description="Rules that target this card are highlighted."
                    icon="mdi:format-list-bulleted"
                    ?expanded=${false}>
                    ${e.length>0?this._renderRulesTable(e,true):o`<p class="hint empty">No rules are registered on this page.</p>`}
                </lcards-form-section>
            </div>

            ${this._renderPreviewDialog()}
            ${this._renderEditDialog()}
        `}_renderEditDialog(){return o`
            <lcards-rule-editor-dialog
                .hass=${this.hass}
                .mode=${this._editMode}
                .rule=${this._editingRule}
                .open=${this._editDialogOpen}
                .editor=${this.editor}
                @save=${this._handleRuleSave}
                @cancel=${this._handleRuleDialogClose}>
            </lcards-rule-editor-dialog>
        `}};c(Bt,"LCARdSRulesDashboard");let at=Bt;customElements.get("lcards-rules-dashboard")||customElements.define("lcards-rules-dashboard",at);const Ki=/\{\{\s*states\(\s*(['"])([a-z_]+\.[a-z0-9_]+)\1\s*\)\s*\}\}/,Wi=new Set(["lcards-button","lcards-elbow","lcards-slider"]);function Hi(r){return/^text\.[^.[\]]+\.content$/.test(r)}c(Hi,"isTokenTextPath");function qi(r,e){if(typeof r!="string"||r.includes("{%")||(r.match(/\{\{/g)??[]).length!==1)return null;const t=r.match(Ki);if(!t)return null;const a=t[2],s=a===e,i=s?"{entity.state}":`{states.${a}.state}`;return{expression:t[0],entity:a,own:s,token:i,replaced:r.replace(t[0],i),message:`${t[0]} only reads a state: ${i} gives it in the browser, with no template subscription in each tab`+(s?"":` (add ${a} to triggers_update so the card follows it)`)+". A token shows the state as Home Assistant does (translated, with its unit); display_format: raw gives the plain state, as Jinja2 did"}}c(qi,"plainJinjaStateHint");function ns({hass:r,config:e={},entity:t=null,variables:a={},theme:s}={}){return{entity:t,config:e,hass:r,states:r?.states,variables:{...e?.variables||{},...a},theme:s,displayFormat:"friendly"}}c(ns,"templateContext");function Yi(r){if(typeof r!="string"||!r)return false;const e=Ma.detectTemplateTypes(r);return e.hasJavaScript||e.hasTokens||e.hasDatasources||e.hasJinja2}c(Yi,"hasTemplate");function os(r){if(typeof r!="string")return[];const e=Ma.detectTemplateTypes(r),t=[];return e.hasJavaScript&&t.push("JavaScript"),/\{theme:/.test(r)&&t.push("Theme"),/\{(?:datasource|ds):/.test(r)&&t.push("Data source"),/\{(?!theme:|datasource:|ds:|\{|%)[a-z_][\w.]*\}/i.test(r)&&t.push("Token"),e.hasJinja2&&t.push("Jinja2"),t}c(os,"templateKinds");const Ji=[[/\{\{\s*theme:[^}]*\}\}/g,"Theme tokens use single braces: {theme:colors.text.onDark}"],[/\{(?:datasource|ds)\.[^}]*\}/g,"Data sources use a colon: {ds:name}"],[/\{(?:colors|typography|components|palette)\.[^}]*\}/g,"Missing the theme: prefix: {theme:colors.text.onDark}"]];function Gi(r){if(typeof r!="string")return[];const e=[];for(const[t,a]of Ji)for(const s of r.matchAll(t))e.push({match:s[0],message:a});return e}c(Gi,"templateMistakes");function Zi(r){const e=[],t=new Set(["type","rules","data_sources","grid_options","view_layout","visibility"]),a=String(r?.type??"").replace(/^custom:/,""),s=Wi.has(a),i=c((n,l)=>{if(typeof n=="string"){const d=Gi(n),h=s&&Hi(l)?qi(n,r?.entity):null;(Yi(n)||d.length)&&e.push({path:l,value:n,kinds:os(n),mistakes:d,suggestion:h});return}if(Array.isArray(n)){n.forEach((d,h)=>i(d,`${l}[${h}]`));return}if(n&&typeof n=="object")for(const[d,h]of Object.entries(n))!l&&t.has(d)||i(h,l?`${l}.${d}`:d)},"walk");return i(r??{},""),e}c(Zi,"templateFields");function be(r){const e=[];for(const t of String(r).split(".")){const a=/^([^[\]]*)((?:\[\d+\])*)$/.exec(t);if(!a){e.push(t);continue}a[1]&&e.push(a[1]);for(const s of a[2].matchAll(/\[(\d+)\]/g))e.push(Number(s[1]))}return e}c(be,"pathSegments");function ba(r,e,t){const a=be(e),s=c((i,n)=>{if(n===a.length)return t;const l=a[n],d=Array.isArray(i)?[...i]:{...i??{}};return d[l]=s(i?.[l],n+1),d},"set");return s(r,0)}c(ba,"withValueAt");function Xi(r){if(!String(r??"").trim())return{value:{},error:""};try{const e=za.load(r);return e==null?{value:{},error:""}:typeof e!="object"||Array.isArray(e)?{value:{},error:"Write name: value lines (a YAML mapping)."}:{value:e,error:""}}catch(e){return{value:{},error:`YAML error: ${String(e.message).split(`
`)[0]}`}}}c(Xi,"parseTestValues");function ls(r){const e=String(r??""),t=[...e.matchAll(/\[\[\[[\s\S]*?\]\]\]/g),...e.matchAll(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g),...e.matchAll(/\{(?:theme|datasource|ds):[^}]*\}/g),...e.matchAll(/\{(?:entity|states|config|variables|hass)\.[^}]*\}/g),...e.matchAll(/\{(?:entity|states|config|variables|hass)\.[^{}]*$|\{(?:theme|datasource|ds):[^{}]*$/g)].map(a=>a[0]);return[...new Set(t)]}c(ls,"unresolvedParts");function ya(r,e,t){const a=new Date().toISOString();return{entity_id:r,last_changed:a,last_updated:a,context:{id:"lcards-test",parent_id:null,user_id:null},...e??{},state:String(t?.state??e?.state??""),attributes:{...e?.attributes??{},...t?.attributes??{}}}}c(ya,"testState");function _a({hass:r,entityId:e,test:t={}}){const a=t&&typeof t=="object"?t:{},s=c(u=>u&&typeof u=="object"&&!Array.isArray(u),"isObj"),i=e?r?.states?.[e]??null:null,n=s(a.entity)?ya(e||"test.entity",i,a.entity):i,l={};if(s(a.states))for(const[u,p]of Object.entries(a.states))l[u]=ya(u,r?.states?.[u],s(p)?p:{state:p});s(a.entity)&&e&&(l[e]=n);const d=Object.keys(l);return{hass:d.length?{...r,states:{...r?.states??{},...l}}:r,entity:n,variables:s(a.variables)?a.variables:{},ds:s(a.ds)?a.ds:{},testEntities:d}}c(_a,"withTestValues");const st={"entity-state":{name:"The card's entity state",template:"{entity.state}",description:"The state, as Home Assistant shows it"},"entity-attribute":{name:"An attribute",template:"Brightness: {entity.attributes.brightness}",description:"Any attribute of the entity",test:{entity:{state:"on",attributes:{brightness:200}}}},"other-entity":{name:"Another entity's state",template:"Outside: {states.sensor.outdoor_temperature.state}",description:"Any entity, by its full ID",test:{states:{"sensor.outdoor_temperature":{state:"12.5",attributes:{unit_of_measurement:"°C"}}}}},datasource:{name:"A data source, formatted",template:"Core temperature: {ds:core_temp:.1f} °C",description:"A data source value with a number format",test:{ds:{core_temp:87.468}}},variables:{name:"A card variable",template:"Deck {variables.deck}: {variables.section}",description:"Values from the card's variables",test:{variables:{deck:7,section:"Sickbay"}}},"theme-token":{name:"A theme token",template:"{theme:colors.text.onDark}",description:"A value from the active LCARdS theme"},user:{name:"The current user",template:"Welcome aboard, {hass.user.name}",description:"Who is looking at the dashboard"},"js-conditional":{name:"JavaScript: a condition",template:"[[[ return entity.state === 'on' ? 'ACTIVE' : 'STANDBY' ]]]",description:"JavaScript with entity, states, variables, config, hass, theme and user",test:{entity:{state:"on",attributes:{}}}},"js-calculation":{name:"JavaScript: a calculation",template:"[[[ return Math.round(parseFloat(entity.state) * 1.8 + 32) + ' °F' ]]]",description:"Convert a Celsius reading to Fahrenheit",test:{entity:{state:"21",attributes:{unit_of_measurement:"°C"}}}},"jinja-state":{name:"Jinja2: a state",template:"{{ states('sun.sun') }}",description:"Home Assistant's own template engine (runs in Home Assistant)"},"jinja-conditional":{name:"Jinja2: a condition",template:"{% if is_state('sun.sun', 'above_horizon') %}Day watch{% else %}Night watch{% endif %}",description:"Jinja2 if / else"},mixed:{name:"Mixed: tokens, a data source and JavaScript",template:"{entity.state} · {ds:core_temp:.0f}° · [[[ return new Date().getHours() < 12 ? 'AM' : 'PM' ]]]",description:"All four kinds can share one string; they run in order JavaScript, tokens, data sources, Jinja2",test:{entity:{state:"on",attributes:{}},ds:{core_temp:87.4}}}};function Qi(){return Object.keys(st)}c(Qi,"getExampleIds");const er=[{label:"entity.",detail:"the card's entity",type:"namespace"},{label:"states.",detail:"another entity",type:"namespace"},{label:"ds:",detail:"data source value",type:"namespace"},{label:"theme:",detail:"theme token",type:"namespace"},{label:"variables.",detail:"the card's variables",type:"namespace"},{label:"config.",detail:"card config",type:"namespace"},{label:"hass.user.name",apply:"hass.user.name}",detail:"current user",type:"property"}];function vt(r){if(r==null)return"";if(typeof r=="object")return Array.isArray(r)?`list (${r.length})`:"object";const e=String(r);return e.length>28?`${e.slice(0,27)}…`:e}c(vt,"preview");function Y(r,e="}"){return!r||typeof r!="object"?[]:Object.entries(r).map(([t,a])=>a&&typeof a=="object"&&!Array.isArray(a)?{label:t,apply:`${t}.`,detail:"object",type:"namespace"}:{label:t,apply:`${t}${e}`,detail:vt(a),type:"property"})}c(Y,"keyOptions");function it(r,e){return Object.entries(r||{}).map(([t,a])=>({label:t,apply:`${t}${e}`,detail:vt(a?.attributes?.friendly_name??a?.state),type:"variable"}))}c(it,"entityOptions");const $a=c(r=>[{label:"state",apply:"state}",detail:vt(r?.state),type:"property"},{label:"attributes.",detail:"attributes",type:"namespace"}],"stateParts");function tr(r,e){if(!/[.:]/.test(r))return{offset:0,options:er};for(const l of["ds:","datasource:"])if(r.startsWith(l))return{offset:l.length,options:(e.datasources||[]).map(d=>({label:d,apply:`${d}}`,detail:"data source",type:"variable"}))};if(r.startsWith("theme:")){const l=r.slice(6).split(".");l.pop();let d=e.themeTokens;for(const h of l)d=d?.[h];return{offset:r.lastIndexOf(".")>=6?r.lastIndexOf(".")+1:6,options:Y(d)}}if(r.startsWith("states.")){const l=r.slice(7),d=/^([a-z_]+\.[a-z0-9_]+)\.(.*)$/i.exec(l);if(!d)return{offset:7,options:it(e.states,".")};const h=e.states?.[d[1]],u=d[2].split("."),p=7+d[1].length+1;return u.length===1?{offset:p,options:$a(h)}:u[0]==="attributes"&&u.length===2?{offset:p+11,options:Y(h?.attributes)}:null}const t=r.split("."),a=r.length-t[t.length-1].length,s=t.slice(0,-1),[i,...n]=s;if(i==="entity")return n.length===0?{offset:a,options:$a(e.entity)}:n.length===1&&n[0]==="attributes"?{offset:a,options:Y(e.entity?.attributes)}:null;if(i==="variables"||i==="config"){let l=i==="variables"?e.variables:e.config;for(const d of n)l=l?.[d];return{offset:a,options:Y(l)}}if(i==="hass"){if(n.length===0)return{offset:a,options:[{label:"user.",detail:"current user",type:"namespace"}]};if(n.length===1&&n[0]==="user")return{offset:a,options:[{label:"name",apply:"name}",detail:"user name",type:"property"}]}}return null}c(tr,"tokenOptions");function ar(r,e={}){const t=/\b(?:states|is_state|state_attr|has_value)\(\s*['"]([\w.]*)$/.exec(r);if(t)return{from:r.length-t[1].length,options:it(e.states,"")};const a=r.lastIndexOf("[[[");if(a>=0&&r.indexOf("]]]",a)<0){const n=/(?:\b(entity\.attributes|variables)\.|states\[\s*['"])([\w.]*)$/.exec(r);if(!n)return null;const l=n[2],d=n[1]==="entity.attributes"?Y(e.entity?.attributes,""):n[1]==="variables"?Y(e.variables,""):it(e.states,"");return{from:r.length-l.length,options:d}}const s=/\{([^{}\s]*)$/.exec(r);if(!s||r[s.index-1]==="{"||s[1].startsWith("%"))return null;const i=tr(s[1],e);return i?{from:s.index+1+i.offset,options:i.options}:null}c(ar,"templateCompletions");const wa=new Ns({regexp:/\[\[\[|\]\]\]|\{\{[^\n]*?\}\}|\{%[^\n]*?%\}|\{(?:theme|ds|datasource):[^{}\n]*\}|\{[a-z_][\w.]*\}/gi,decoration:c(r=>Is.mark({class:r[0].startsWith("[[[")||r[0].startsWith("]]]")?"tpl-js":r[0].startsWith("{{")||r[0].startsWith("{%")?"tpl-jinja":"tpl-token"}),"decoration")}),sr=Rs.fromClass(class{constructor(r){this.decorations=wa.createDeco(r)}update(r){this.decorations=wa.updateDeco(r,this.decorations)}},{decorations:c(r=>r.decorations,"decorations")}),Lt=class Lt2 extends S{static get properties(){return{value:{type:String},placeholder:{type:String},getCompletionData:{attribute:false}}}constructor(){super(),this.value="",this.placeholder="Type a template. Ctrl+Space lists what can go next.",this.getCompletionData=()=>({}),this._view=null,this._timer=null,this._updating=false}static get styles(){return k`
            :host {
                display: block;
            }
            .mount {
                border-radius: var(--ha-border-radius-md);
                overflow: hidden;
                border: var(--ha-border-width-sm) solid var(--divider-color);
            }
            .mount:focus-within {
                border-color: var(--primary-color);
            }
            .cm-editor {
                min-height: 140px;
                max-height: 40vh;
                font-size: var(--ha-font-size-m);
            }
            .cm-editor.cm-focused {
                outline: none;
            }
            .cm-scroller {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                line-height: 1.6;
            }
            .tpl-token {
                color: #4ec9b0;
            }
            .tpl-jinja {
                color: #c586c0;
            }
            .tpl-js {
                color: #dcdcaa;
                font-weight: var(--ha-font-weight-medium);
            }
        `}render(){return o`<div class="mount" @keydown=${this._keepKeys}></div>`}_keepKeys(e){e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.stopPropagation(),e.key==="Escape"&&e.defaultPrevented&&e.stopPropagation()}firstUpdated(){const e=c(t=>{const a=t.state.doc.lineAt(t.pos),s=t.state.sliceDoc(Math.max(0,t.pos-400),t.pos),i=ar(s,this.getCompletionData?.()??{});if(!i)return null;const n=t.pos-(s.length-i.from);return n<a.from&&!t.explicit?null:{from:n,options:i.options,validFor:/^[\w.]*$/}},"source");this._view=new Ce({parent:this.renderRoot.querySelector(".mount")??void 0,state:Fs.create({doc:this.value??"",extensions:[Ls(),Ce.lineWrapping,Vs(this.placeholder),Us({override:[e],activateOnTyping:true,maxRenderedOptions:40}),Ks.of([...Ws,...Hs,...qs]),Bs,sr,Ce.updateListener.of(t=>{if(t.docChanged&&!this._updating&&this._schedule(),t.docChanged&&t.transactions.some(a=>a.isUserEvent("input.type"))){let a="";t.changes.iterChanges((s,i,n,l,d)=>{a=d.toString()}),/[.:{'"[]$/.test(a)&&queueMicrotask(()=>this._view&&ea(this._view))}})]})})}updated(e){e.has("value")&&this._view&&this.value!==this._view.state.doc.toString()&&(this._updating=true,this._view.dispatch({changes:{from:0,to:this._view.state.doc.length,insert:this.value??""}}),this._updating=false)}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._timer??void 0),this._view?.destroy(),this._view=null}_schedule(){clearTimeout(this._timer??void 0),this._timer=setTimeout(()=>this._emit(),300)}_emit(){this._timer=null;const e=this._view?.state.doc.toString()??this.value;this.value=e,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:e},bubbles:true,composed:true}))}flush(){this._timer&&(clearTimeout(this._timer??void 0),this._emit())}insert(e,t=0){const a=this._view;if(!a)return;const{from:s,to:i}=a.state.selection.main;a.dispatch({changes:{from:s,to:i,insert:e},selection:{anchor:s+e.length+t}}),a.focus(),/[.:{]$/.test(e)&&t===0&&ea(a)}focus(){this._view?.focus()}};c(Lt,"LCARdSTemplateEditor");let rt=Lt;customElements.get("lcards-template-editor")||customElements.define("lcards-template-editor",rt);const ir=W(Z.templates),rr=[{label:"Entity",text:"{entity."},{label:"Other entity",text:"{states."},{label:"Data source",text:"{ds:"},{label:"Theme",text:"{theme:"},{label:"Variable",text:"{variables."},{label:"JavaScript",text:"[[[ return  ]]]",caret:-4},{label:"Jinja2",text:"{{  }}",caret:-3}],nr=[["{entity.state}","The card's entity (also entity.attributes.NAME)"],["{states.light.desk.state}","Any entity by its ID"],["{ds:name:.1f}","A data source value, with an optional number format"],["{theme:colors.text.onDark}","A theme token"],["{variables.NAME}","One of the card's variables"],["[[[ return ... ]]]","JavaScript: entity, states, variables, config, hass, theme, user"],["{{ states('sun.sun') }}","Jinja2, run by Home Assistant (test values don't apply)"]],or={ok:{icon:"mdi:check-circle",text:"Resolved"},partial:{icon:"mdi:alert",text:"Resolved with gaps"},failed:{icon:"mdi:close-circle",text:"Didn't resolve"},empty:{icon:"mdi:circle-outline",text:"Empty result"}},Vt=class Vt2 extends S{static get properties(){return{hass:{type:Object},config:{type:Object},open:{type:Boolean},initialData:{type:Object},_template:{type:String,state:true},_path:{type:String,state:true},_entityId:{type:String,state:true},_testText:{type:String,state:true},_result:{type:Object,state:true},_evaluating:{type:Boolean,state:true}}}constructor(){super(),this.hass=void 0,this.config=void 0,this.open=false,this.initialData=null,this._template="",this._path="",this._entityId="",this._testText="",this._result=null,this._evaluating=false,this._run=0,this._subscriptions=new Map,this._seenStates=new Map}static get styles(){return[xe,M,k`
            .studio-layout {
                grid-template-columns: minmax(320px, 1fr) minmax(300px, 1fr);
                grid-template-rows: minmax(0, 1fr); /* one row at every width (see studio-dialog-styles.js) */
            }

            .tab-content {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
                --lcards-section-spacing: 0;
            }

            .preview-panel {
                overflow-y: auto;
                padding: var(--ha-space-4);
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
                --lcards-section-spacing: 0;
            }

            .editor-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--ha-space-2);
                flex-wrap: wrap;
            }

            .editor-head h3 {
                margin: 0;
                font-size: var(--ha-font-size-l);
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
            }

            .kinds {
                display: flex;
                gap: var(--ha-space-1);
                flex-wrap: wrap;
            }

            .kind {
                padding: 2px var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                background: color-mix(in srgb, var(--primary-color) 18%, transparent);
                color: var(--primary-text-color);
            }

            .inserts {
                display: flex;
                flex-wrap: wrap;
                gap: var(--ha-space-1);
                align-items: center;
            }

            .inserts .hint {
                margin-right: var(--ha-space-1);
            }

            .inserts ha-button {
                --ha-button-height: 28px;
            }

            .examples ha-selector {
                display: block;
            }

            .entity-live {
                margin: var(--ha-space-1) 0 0;
            }

            /* Result: the black inset */
            .result {
                background: var(--primary-background-color);
                border-radius: var(--ha-border-radius-lg);
                padding: var(--ha-space-4);
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
            }

            .status {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
                font-weight: var(--ha-font-weight-medium);
                font-size: var(--ha-font-size-m);
            }

            .status ha-icon {
                --mdc-icon-size: 18px;
            }

            .status.ok { color: var(--success-color); }
            .status.partial, .status.empty { color: var(--warning-color); }
            .status.failed { color: var(--error-color); }

            .status .time {
                margin-left: auto;
                font-weight: var(--ha-font-weight-normal);
                color: var(--secondary-text-color);
            }

            .value {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-xl);
                line-height: 1.4;
                color: var(--primary-text-color);
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                min-height: 1.4em;
            }

            .value.placeholder {
                font-size: var(--ha-font-size-m);
                color: var(--secondary-text-color);
                font-family: inherit;
            }

            .gaps {
                margin: 0;
                padding-left: var(--ha-space-5);
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }

            .gaps code {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                color: var(--warning-color);
            }

            /* What it used */
            .used {
                width: 100%;
                border-collapse: collapse;
                font-size: var(--ha-font-size-m);
            }

            .used td {
                padding: 6px var(--ha-space-2);
                border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
                vertical-align: middle;
            }

            .used tr:last-child td {
                border-bottom: none;
            }

            .used .name {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                color: var(--primary-text-color);
                overflow-wrap: anywhere;
            }

            .used .val {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                color: var(--secondary-text-color);
                overflow-wrap: anywhere;
            }

            .used ha-icon {
                --mdc-icon-size: 16px;
                color: var(--secondary-text-color);
            }

            .swatch {
                display: inline-block;
                width: 12px;
                height: 12px;
                border-radius: var(--ha-border-radius-sm);
                border: var(--ha-border-width-sm) solid var(--divider-color);
                vertical-align: middle;
                margin-right: var(--ha-space-1);
            }

            .src {
                font-size: var(--ha-font-size-s);
                padding: 1px var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                white-space: nowrap;
            }

            .src.live { background: color-mix(in srgb, var(--success-color) 20%, transparent); }
            .src.test { background: color-mix(in srgb, var(--info-color, #03a9f4) 22%, transparent); }
            .src.missing { background: color-mix(in srgb, var(--error-color) 22%, transparent); }

            /* Syntax reference */
            .syntax {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-1);
            }

            .syntax button {
                all: unset;
                cursor: pointer;
                display: grid;
                grid-template-columns: minmax(160px, auto) 1fr;
                gap: var(--ha-space-3);
                padding: var(--ha-space-1) var(--ha-space-2);
                border-radius: var(--ha-border-radius-sm);
                font-size: var(--ha-font-size-s);
            }

            .syntax button:hover,
            .syntax button:focus-visible {
                background: color-mix(in srgb, var(--primary-color) 14%, transparent);
            }

            .syntax code {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                color: var(--primary-color);
            }

            .syntax span {
                color: var(--secondary-text-color);
            }

            .docs {
                margin: var(--ha-space-2) 0 0;
                font-size: var(--ha-font-size-s);
            }

            .docs a {
                color: var(--primary-color);
            }

            .test-error {
                margin-top: var(--ha-space-1);
            }
        `]}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribeAll()}willUpdate(e){e.has("open")&&this.open&&this._reset()}updated(e){e.has("open")&&!this.open&&this._unsubscribeAll(),e.has("hass")&&this.open&&this._result&&this._usedStatesChanged()&&this._evaluate()}_reset(){const e=this.initialData||{};this._template=e.template??"",this._path=e.path??"",this._entityId=e.entity??this.config?.entity??"",this._testText="",this._result=null,this._evaluate()}get _test(){return Xi(this._testText)}_dataSourceManager(e){const t=window.lcards?.core?.dataSourceManager;return{sources:t?.sources??new Map,getSource:c(a=>{if(e[a]!==void 0){const s=e[a];return{id:a,_isTest:true,getCurrentData:c(()=>({v:s,value:s,t:Date.now(),metadata:{}}),"getCurrentData"),subscribe:c(()=>()=>{},"subscribe"),unsubscribe(){}}}return t?.getSource?.(a)??null},"getSource")}}async _evaluate(){const e=this._template,t=++this._run;if(!e.trim()){this._result=null,this._syncSubscriptions([]);return}const{value:a}=this._test,s=_a({hass:this.hass,entityId:this._entityId,test:a}),i=Pa(e,{entityId:this._entityId});this._syncSubscriptions(i.datasources),this._evaluating=true;const n=performance.now();let l="",d="";try{const f=new Da({hass:s.hass,context:ns({hass:s.hass,config:this.config??{},entity:s.entity,variables:s.variables,theme:window.lcards?.core?.themeManager?.getActiveTheme?.()}),dataSourceManager:this._dataSourceManager(s.ds)});l=String(await f.evaluateAsync(e)??"")}catch(f){d=f?.message??String(f),v.debug("[TemplateSandbox] Evaluation failed",{error:d})}if(t!==this._run)return;const h=this._used(i,s),u=ls(l),p=h.filter(f=>f.source==="missing"),b=d||u.length&&l.trim()===e.trim()?"failed":u.length||p.length?"partial":l.trim()?"ok":"empty";this._result={value:l,error:d,gaps:u,used:h,status:b,ms:Math.round(performance.now()-n)},this._rememberStates(i.entities),this._evaluating=false}_used(e,t){const a=[],s=t.hass?.states??{};for(const d of e.entities){const h=s[d];a.push({kind:"entity",icon:"mdi:home-outline",name:d,value:h?je(t.hass,h):"",source:h?t.testEntities.includes(d)?"test":"live":"missing"})}const i=window.lcards?.core?.dataSourceManager;for(const d of e.datasources){const h=t.ds[d]!==void 0,u=h?{v:t.ds[d]}:i?.getSource?.(d)?.getCurrentData?.();a.push({kind:"ds",icon:"mdi:database",name:d,value:u&&u.v!==void 0&&u.v!==null?String(u.v):"",source:h?"test":u?"live":"missing"})}const n=this.config?.variables??{};for(const d of e.variables){const h=t.variables[d]!==void 0,u=h?t.variables[d]:n[d];a.push({kind:"variable",icon:"mdi:variable",name:d,value:u===void 0?"":typeof u=="object"?JSON.stringify(u):String(u),source:h?"test":u!==void 0?"card":"missing"})}const l=window.lcards?.core?.themeManager;for(const d of e.themeTokens){const h=l?.getToken?.(d);a.push({kind:"theme",icon:"mdi:palette",name:d,value:h==null?"":typeof h=="object"?JSON.stringify(h):String(h),source:h==null?"missing":"theme"})}return a}_rememberStates(e){this._seenStates=new Map(e.map(t=>[t,this.hass?.states?.[t]]))}_usedStatesChanged(){for(const[e,t]of this._seenStates)if(this.hass?.states?.[e]!==t)return true;return false}_syncSubscriptions(e){const t=window.lcards?.core?.dataSourceManager;for(const[a,s]of this._subscriptions)e.includes(a)||(s?.(),this._subscriptions.delete(a));for(const a of e){if(this._subscriptions.has(a))continue;const s=t?.getSource?.(a);typeof s?.subscribe=="function"&&this._subscriptions.set(a,s.subscribe(()=>this._scheduleEvaluate()))}}_unsubscribeAll(){for(const e of this._subscriptions.values())e?.();this._subscriptions.clear(),clearTimeout(this._evalTimer)}_scheduleEvaluate(){clearTimeout(this._evalTimer),this._evalTimer=setTimeout(()=>this._evaluate(),250)}_completionData(){const{value:e}=this._test,t=_a({hass:this.hass,entityId:this._entityId,test:e}),a=window.lcards?.core?.dataSourceManager;return{entity:t.entity,states:t.hass?.states??{},datasources:[...new Set([...a?.sources?.keys?.()??[],...Object.keys(t.ds)])],themeTokens:window.lcards?.core?.themeManager?.getActiveTheme?.()?.tokens??{},variables:{...this.config?.variables??{},...t.variables},config:this.config??{}}}get _editor(){return this.renderRoot.querySelector("lcards-template-editor")}_onTemplate(e){e.stopPropagation(),this._template=e.detail.value,this._evaluate()}_insert(e,t=0){this._editor?.insert(e,t)}_loadExample(e){const t=st[e];t&&(this._template=t.template,this._testText=t.test?V(t.test):"",this._evaluate())}_onEntity(e){e.stopPropagation(),this._entityId=e.detail.value??"",this._evaluate()}_onTestValues(e){e.stopPropagation(),this._testText=e.detail.value??"",this._scheduleEvaluate()}_close(){this.open=false,this.dispatchEvent(new CustomEvent("sandbox-closed",{bubbles:true,composed:true}))}_save(){this._editor?.flush(),this.dispatchEvent(new CustomEvent("template-save",{detail:{path:this._path,value:this._template},bubbles:true,composed:true})),this._close()}render(){return this.open?o`
            <ha-dialog
                open
                flexcontent
                ?prevent-scrim-close=${!!this._path}
                header-title=${this._path?`Template: ${this._path}`:"Template Sandbox"}
                @closed=${e=>{e.stopPropagation(),e.target===e.currentTarget&&this._close()}}>
                <div class="dialog-content">
                    <div class="studio-layout">
                        <div class="config-panel">
                            <div class="tab-content">
                                ${this._renderEditor()}
                                ${this._renderContext()}
                            </div>
                        </div>
                        <div class="preview-panel">
                            ${this._renderResult()}
                            ${this._renderUsed()}
                            ${this._renderSyntax()}
                        </div>
                    </div>
                </div>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" @click=${()=>K(this._editor?.value??this._template)}>
                        <ha-icon icon="mdi:content-copy" slot="start"></ha-icon>
                        Copy template
                    </ha-button>
                    ${this._path?o`
                        <ha-button slot="secondaryAction" appearance="plain" data-dialog="close">Cancel</ha-button>
                        <ha-button slot="primaryAction" variant="brand" @click=${this._save}>
                            <ha-icon icon="mdi:check" slot="start"></ha-icon>
                            Save to ${this._path}
                        </ha-button>
                    `:o`<ha-button slot="primaryAction" data-dialog="close">Close</ha-button>`}
                </ha-dialog-footer>
            </ha-dialog>
        `:m}_renderEditor(){const e=os(this._template);return o`
            <div class="editor-head">
                <h3>Template</h3>
                <div class="kinds">${e.map(t=>o`<span class="kind">${t}</span>`)}</div>
            </div>
            <lcards-template-editor
                .value=${this._template}
                .getCompletionData=${()=>this._completionData()}
                @value-changed=${this._onTemplate}>
            </lcards-template-editor>
            <div class="inserts">
                <span class="hint">Insert</span>
                ${rr.map(t=>o`
                    <ha-button size="s" appearance="outlined" variant="brand" @click=${()=>this._insert(t.text,t.caret??0)}>${t.label}</ha-button>
                `)}
            </div>
            <div class="examples">
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Load an example"}
                    .required=${false}
                    .selector=${{select:{mode:"dropdown",options:Qi().map(t=>({value:t,label:st[t].name}))}}}
                    .value=${""}
                    @value-changed=${t=>{t.stopPropagation(),t.detail.value&&this._loadExample(t.detail.value)}}>
                </ha-selector>
            </div>
        `}_renderContext(){const e=this._entityId?this.hass?.states?.[this._entityId]:null,{error:t}=this._test;return o`
            <lcards-form-section
                header="Context"
                description="What entity means, and test values to try the template with"
                icon="mdi:tune"
                ?expanded=${true}>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Entity"}
                    .required=${false}
                    .selector=${{entity:{}}}
                    .value=${this._entityId}
                    @value-changed=${this._onEntity}>
                </ha-selector>
                <p class="hint entity-live">
                    ${this._entityId?e?`Live: ${je(this.hass,e)} · ${Object.keys(e.attributes??{}).length} attributes`:`${this._entityId} isn't in Home Assistant: give it test values below.`:"No entity: {entity.…} has nothing to read."}
                </p>
                <p class="hint">
                    Test values (YAML) replace live ones: <code>entity:</code> state and attributes,
                    <code>states:</code> other entities by ID, <code>ds:</code> data sources, <code>variables:</code>.
                </p>
                <ha-code-editor
                    mode="yaml"
                    class="test-values"
                    .hass=${this.hass}
                    .value=${this._testText}
                    @value-changed=${this._onTestValues}>
                </ha-code-editor>
                ${t?o`<div class="banner error test-error">${t}</div>`:m}
            </lcards-form-section>
        `}_renderResult(){const e=this._result;if(!e)return o`
                <div class="result">
                    <div class="value placeholder">The result shows here as you type.</div>
                </div>
            `;const t=or[e.status];return o`
            <div class="result">
                <div class="status ${e.status}">
                    <ha-icon icon=${t.icon}></ha-icon>
                    ${t.text}
                    <span class="time">${this._evaluating?"Running…":`${e.ms} ms`}</span>
                </div>
                <div class="value">${e.error||e.value||" "}</div>
                ${e.gaps.length?o`
                    <ul class="gaps">${e.gaps.map(a=>o`<li>Not resolved: <code>${a}</code></li>`)}</ul>
                `:m}
            </div>
        `}_renderUsed(){const e=this._result?.used??[];return e.length?o`
            <lcards-form-section header="What it used" icon="mdi:link-variant" ?expanded=${true}>
                <table class="used">
                    ${e.map(t=>o`
                        <tr>
                            <td><ha-icon icon=${t.icon}></ha-icon></td>
                            <td class="name">${t.name}</td>
                            <td class="val">
                                ${t.kind==="theme"&&ht(t.value)?o`<span class="swatch" style=${te({background:t.value})}></span>`:m}
                                ${t.value||"-"}
                            </td>
                            <td><span class="src ${t.source==="card"||t.source==="theme"?"live":t.source}">${t.source}</span></td>
                        </tr>
                    `)}
                </table>
            </lcards-form-section>
        `:m}_renderSyntax(){return o`
            <lcards-form-section header="Syntax" icon="mdi:code-braces" ?expanded=${!this._template}>
                <div class="syntax">
                    ${nr.map(([e,t])=>o`
                        <button @click=${()=>this._insert(e)} title="Insert">
                            <code>${e}</code><span>${t}</span>
                        </button>
                    `)}
                </div>
                <p class="docs"><a href=${ir} target="_blank" rel="noopener">Templates guide</a></p>
            </lcards-form-section>
        `}};c(Vt,"LCARdSTemplateSandbox");let nt=Vt;customElements.get("lcards-template-sandbox")||customElements.define("lcards-template-sandbox",nt);const Ut=class Ut2 extends S{static get properties(){return{editor:{type:Object},config:{type:Object},hass:{type:Object},_rows:{type:Array,state:true},_sandboxOpen:{type:Boolean,state:true},_sandboxInitialData:{type:Object,state:true}}}constructor(){super(),this.editor=void 0,this.config=void 0,this.hass=void 0,this._rows=[],this._sandboxOpen=false,this._sandboxInitialData=null,this._run=0,this._seenStates=new Map}static get styles(){return[M,ce,k`
            :host {
                display: block;
            }

            .fields {
                display: flex;
                flex-direction: column;
                background: var(--primary-background-color);
                border-radius: var(--ha-border-radius-lg);
                padding: var(--ha-space-1) var(--ha-space-4);
            }

            .field {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-1);
                padding: var(--ha-space-3) 0;
                border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
            }

            .field:last-child {
                border-bottom: none;
            }

            .field-head {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
            }

            .path {
                flex: 1;
                min-width: 0;
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
                overflow-wrap: anywhere;
            }

            .kind {
                padding: 1px var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                background: color-mix(in srgb, var(--primary-color) 18%, transparent);
                color: var(--primary-text-color);
                white-space: nowrap;
            }

            .actions {
                display: flex;
                --ha-icon-button-size: 32px;
                --mdc-icon-size: 18px;
                color: var(--primary-color);
            }

            .template {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                max-height: 6.5em;
                overflow-y: auto;
            }

            .result {
                display: flex;
                align-items: flex-start;
                gap: var(--ha-space-2);
                font-size: var(--ha-font-size-m);
                color: var(--primary-text-color);
            }

            .result ha-icon {
                --mdc-icon-size: 16px;
                flex: none;
                margin-top: 1px;
            }

            .result.ok ha-icon { color: var(--success-color); }
            .result.partial ha-icon { color: var(--warning-color); }
            .result.failed ha-icon { color: var(--error-color); }

            .result .value {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                overflow-wrap: anywhere;
                white-space: pre-wrap;
            }

            .result.pending {
                color: var(--secondary-text-color);
            }

            .mistake {
                font-size: var(--ha-font-size-s);
                color: var(--warning-color);
            }

            .mistake code,
            .suggestion code {
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
            }

            .suggestion {
                display: flex;
                align-items: flex-start;
                gap: var(--ha-space-2);
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }

            .suggestion ha-icon {
                --mdc-icon-size: 16px;
                flex: none;
                margin-top: 1px;
            }

            .suggestion-body {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                gap: var(--ha-space-1);
            }

            .suggestion-text {
                overflow-wrap: anywhere;
            }

            .empty {
                margin: 0;
            }
        `]}updated(e){e.has("config")?this._discover():e.has("hass")&&this._statesChanged()&&this._evaluate()}_discover(){this._rows=Zi(this.config??{}).map(e=>({...e,status:"pending",result:""})),this._evaluate()}async _evaluate(){const e=++this._run,t=this.config??{},a=t.entity?this.hass?.states?.[t.entity]??null:null,s=new Set,i=await Promise.all(this._rows.map(async n=>{Pa(n.value,{entityId:t.entity}).entities.forEach(l=>s.add(l));try{const l=new Da({hass:this.hass,context:ns({hass:this.hass,config:t,entity:a,theme:window.lcards?.core?.themeManager?.getActiveTheme?.()}),dataSourceManager:window.lcards?.core?.dataSourceManager}),d=String(await l.evaluateAsync(n.value)??""),h=ls(d),u=h.length&&d.trim()===n.value.trim()?"failed":h.length?"partial":"ok";return{...n,result:d,status:u}}catch(l){return v.debug("[TemplateEvaluationTab] Evaluation failed",{path:n.path,error:l?.message}),{...n,result:l?.message??String(l),status:"failed"}}}));e===this._run&&(this._seenStates=new Map([...s].map(n=>[n,this.hass?.states?.[n]])),this._rows=i)}_statesChanged(){for(const[e,t]of this._seenStates)if(this.hass?.states?.[e]!==t)return true;return false}render(){const e=new Set(this._rows.flatMap(a=>a.kinds)),t=this._rows.filter(a=>a.status==="failed"||a.status==="partial"||a.mistakes.length).length;return o`
            ${de({icon:"mdi:code-braces-box",title:"Templates",description:"Every template in this card's config, evaluated live. Test one, or try new ones, in the sandbox.",stats:[{value:this._rows.length,label:this._rows.length===1?"field with a template":"fields with templates"},{value:e.size,label:e.size===1?"kind":"kinds"},...t?[{value:t,label:t===1?"needs a look":"need a look"}]:[]],actions:[{label:"Open sandbox",icon:"mdi:flask-outline",onClick:c(()=>this._openSandbox(),"onClick")}]})}
            ${this._rows.length?o`
                <div class="fields">${this._rows.map(a=>this._renderRow(a))}</div>
            `:o`<p class="hint empty">No templates in this card's config yet. Try one in the sandbox.</p>`}
            <lcards-template-sandbox
                .hass=${this.hass}
                .config=${this.config}
                .open=${this._sandboxOpen}
                .initialData=${this._sandboxInitialData}
                @sandbox-closed=${this._handleSandboxClosed}
                @template-save=${this._handleSave}>
            </lcards-template-sandbox>
        `}_renderRow(e){const t={ok:"mdi:check-circle",partial:"mdi:alert",failed:"mdi:close-circle",pending:"mdi:timer-sand"}[e.status];return o`
            <div class="field">
                <div class="field-head">
                    <span class="path">${e.path}</span>
                    ${e.kinds.map(a=>o`<span class="kind">${a}</span>`)}
                    <div class="actions">
                        <ha-icon-button .label=${"Copy template"} title="Copy template" @click=${()=>K(e.value)}>
                            <ha-icon icon="mdi:content-copy"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button .label=${"Open in sandbox"} title="Open in sandbox" @click=${()=>this._openSandbox({template:e.value,path:e.path})}>
                            <ha-icon icon="mdi:flask-outline"></ha-icon>
                        </ha-icon-button>
                    </div>
                </div>
                <div class="template">${e.value}</div>
                <div class="result ${e.status}">
                    <ha-icon icon=${t}></ha-icon>
                    <span class="value">${e.status==="pending"?"Evaluating…":e.result||"(empty)"}</span>
                </div>
                ${e.mistakes.map(a=>o`<div class="mistake"><code>${a.match}</code>: ${a.message}</div>`)}
                ${e.suggestion?this._renderSuggestion(e):""}
            </div>
        `}_renderSuggestion(e){const t=e.suggestion;return o`
            <div class="suggestion">
                <ha-icon icon="mdi:lightbulb-outline"></ha-icon>
                <div class="suggestion-body">
                    <span class="suggestion-text">
                        This only reads a state: <code>${t.token}</code> gives it in the browser,
                        with no template kept open with Home Assistant in each tab.
                        ${t.own?"":o`The card follows ${t.entity} through <code>triggers_update</code>, which this adds.`}
                        A token shows the state as Home Assistant does (translated, with its unit); set the field's display format to raw for the plain state.
                    </span>
                    <ha-button size="s" appearance="plain" @click=${()=>this._applySuggestion(e)}>Use the token</ha-button>
                </div>
            </div>
        `}_applySuggestion(e){const t=e.suggestion;if(!t||!this.editor?._updateConfig)return;const a=this.editor.config??this.config??{},s=be(e.path)[0],i=ba(a,e.path,t.replaced),n={[s]:i[s]};if(!t.own){const l=Array.isArray(a.triggers_update)?a.triggers_update:[];l.includes(t.entity)||(n.triggers_update=[...l,t.entity])}this.editor._updateConfig(n),v.debug("[TemplateEvaluationTab] Applied token suggestion to",e.path)}_openSandbox(e={}){this._sandboxInitialData={entity:this.config?.entity,...e},this._sandboxOpen=true}_handleSandboxClosed(){this._sandboxOpen=false,this._sandboxInitialData=null}_handleSave(e){const{path:t,value:a}=e.detail??{};if(!t||!this.editor?._updateConfig)return;const s=be(t)[0],i=ba(this.editor.config??this.config??{},t,a);this.editor._updateConfig({[s]:i[s]}),v.debug("[TemplateEvaluationTab] Saved template to",t)}};c(Ut,"LCARdSTemplateEvaluationTab");let ot=Ut;customElements.get("lcards-template-evaluation-tab")||customElements.define("lcards-template-evaluation-tab",ot);const ye={card_defaults:{label:"Card defaults",icon:"mdi:cog"},theme_defaults:{label:"Theme defaults",icon:"mdi:palette"},user_config:{label:"Your config",icon:"mdi:account"}},_e={"built-in":{label:"Built-in default",icon:"mdi:cog-outline"},component:{label:"Component",icon:"mdi:puzzle"},"component-preset":{label:"Component preset",icon:"mdi:puzzle-star"},range:{label:"Range",icon:"mdi:arrow-expand-horizontal"},"preset-default":{label:"Preset default",icon:"mdi:package-variant"},state:{label:"State branch",icon:"mdi:toggle-switch"}},Ee={override:{label:"Override",icon:"mdi:account-edit"},lookup:{label:"Theme token",icon:"mdi:palette"},reference:{label:"Refers to",icon:"mdi:arrow-right"},computed:{label:"Computed",icon:"mdi:function-variant"},"css-var":{label:"CSS variable",icon:"mdi:variable"},value:{label:"Value on this card",icon:"mdi:eyedropper"},missing:{label:"Not in the theme",icon:"mdi:alert"},circular:{label:"Circular reference",icon:"mdi:alert"}},lr=[{value:"all",label:"All fields"},{value:"changed",label:"Changed from defaults"},{value:"rules",label:"Set by rules now"},{value:"templates",label:"Templates"},{value:"tokens",label:"Theme tokens"},{value:"runtime",label:"Set by the card"}];function ze(r){if(ye[r])return ye[r].label;if(_e[r])return _e[r].label;if(r==="rules")return"Rule";const e=/^(preset|component)_(.+)$/.exec(r??"");return e?`${e[1]==="preset"?"Preset":"Component"}: ${e[2]}`:r??""}c(ze,"layerLabel");function xa(r){return ye[r]?ye[r].icon:_e[r]?_e[r].icon:r==="rules"?"mdi:format-list-checks":/^preset_/.test(r??"")?"mdi:package-variant-closed":/^component_/.test(r??"")?"mdi:puzzle":"mdi:circle-small"}c(xa,"layerIcon");function cr(r){return r==="user_config"?"user":r==="rules"?"rule":/^preset|^component/.test(r??"")?"preset":r==="theme_defaults"?"theme":"card"}c(cr,"badgeClass");function F(r){if(r===void 0)return"(not set)";if(r===null)return"null";if(typeof r=="object")try{return JSON.stringify(r)}catch{return String(r)}return String(r)}c(F,"show");const ka=ht,Ca=c(r=>/^[\w[\].-]+$/.test(r),"isFieldPath");function dr(r,e){let t=r;for(const a of be(e)){if(t==null)return;t=t[a]}return t}c(dr,"valueAt");const Kt=class Kt2 extends S{static get properties(){return{editor:{type:Object},config:{type:Object},hass:{type:Object},_provenance:{type:Object,state:true},_cardConfig:{type:Object,state:true},_open:{type:Boolean,state:true},_view:{type:String,state:true},_search:{type:String,state:true},_show:{type:String,state:true},_selected:{type:String,state:true},_selectedToken:{type:String,state:true},_live:{type:Boolean,state:true},_stale:{type:Boolean,state:true},_collapsed:{type:Object,state:true}}}constructor(){super(),this.editor=void 0,this.config=void 0,this.hass=void 0,this._provenance=null,this._provenanceTracker=null,this._card=void 0,this._cardConfig=null,this._open=false,this._view="fields",this._search="",this._show="all",this._selected="",this._selectedToken="",this._live=true,this._stale=false,this._collapsed=new Set,this._unsubscribe=null}static get styles(){return[xe,M,ce,k`
            :host {
                display: block;
            }

            .studio-layout {
                grid-template-columns: minmax(280px, 38%) 1fr;
                grid-template-rows: minmax(0, 1fr); /* one row at every width (see studio-dialog-styles.js) */
            }

            .left-head {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-2);
                padding: var(--ha-space-3) var(--ha-space-4) var(--ha-space-2);
                border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
            }

            .left-head ha-input,
            .left-head ha-selector {
                display: block;
                width: 100%;
            }

            .list {
                flex: 1;
                overflow-y: auto;
                padding: var(--ha-space-2);
                min-height: 0;
            }

            .row {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
                padding: 5px var(--ha-space-2);
                padding-left: calc(var(--ha-space-2) + var(--depth, 0) * var(--ha-space-4));
                border-radius: var(--ha-border-radius-sm);
                cursor: pointer;
                color: var(--primary-text-color);
                font-size: var(--ha-font-size-m);
                user-select: none;
            }

            .row:hover {
                background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
            }

            .row.selected {
                background: color-mix(in srgb, var(--primary-color) 28%, transparent);
            }

            .row .name {
                flex: 1;
                min-width: 0;
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .row .twisty {
                --mdc-icon-size: 16px;
                width: 16px;
                flex: none;
                color: var(--secondary-text-color);
            }

            .row .marks {
                display: flex;
                gap: 2px;
                --mdc-icon-size: 14px;
                color: var(--secondary-text-color);
            }

            .badge {
                flex: none;
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                padding: 2px var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                white-space: nowrap;
                color: var(--primary-text-color);
                background: color-mix(in srgb, var(--secondary-text-color) 22%, transparent);
            }

            .badge.user { background: color-mix(in srgb, var(--success-color) 30%, transparent); }
            .badge.preset { background: color-mix(in srgb, var(--warning-color) 30%, transparent); }
            .badge.theme { background: color-mix(in srgb, var(--info-color, #03a9f4) 30%, transparent); }
            .badge.rule { background: color-mix(in srgb, var(--error-color) 32%, transparent); }

            .empty {
                padding: var(--ha-space-6) var(--ha-space-4);
                text-align: center;
            }

            /* Detail pane */
            .preview-panel {
                overflow-y: auto;
                padding: var(--ha-space-4);
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
            }

            .head-row {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
                flex-wrap: wrap;
            }

            .head-row .live {
                display: flex;
                align-items: center;
                gap: var(--ha-space-1);
                margin-left: auto;
            }

            .chip {
                font-size: var(--ha-font-size-s);
                padding: 2px var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                background: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
                color: var(--secondary-text-color);
            }

            .chip.alert {
                background: color-mix(in srgb, var(--error-color) 30%, transparent);
                color: var(--primary-text-color);
            }

            .detail-title {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
            }

            .detail-title h3 {
                margin: 0;
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-l);
                color: var(--primary-text-color);
                overflow-wrap: anywhere;
            }

            .detail-title ha-icon-button,
            .head-row ha-icon-button {
                --ha-icon-button-size: 32px;
                --mdc-icon-size: 18px;
                color: var(--secondary-text-color);
            }

            .now {
                background: var(--primary-background-color);
                border-radius: var(--ha-border-radius-lg);
                padding: var(--ha-space-3) var(--ha-space-4);
            }

            .now .label {
                font-size: var(--ha-font-size-s);
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: var(--secondary-text-color);
            }

            .now .value {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
                margin-top: var(--ha-space-1);
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-xl);
                color: var(--primary-text-color);
                overflow-wrap: anywhere;
            }

            .now .hint {
                margin: var(--ha-space-1) 0 0;
            }

            .swatch {
                flex: none;
                display: inline-block;
                width: 16px;
                height: 16px;
                border-radius: var(--ha-border-radius-sm);
                border: var(--ha-border-width-sm) solid var(--divider-color);
            }

            .trail-title {
                margin: var(--ha-space-2) 0 0;
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
            }

            .trail {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-2);
                background: var(--primary-background-color);
                border-radius: var(--ha-border-radius-lg);
                padding: var(--ha-space-3);
            }

            .step {
                display: grid;
                grid-template-columns: 24px 1fr;
                gap: var(--ha-space-2);
                align-items: start;
                padding: var(--ha-space-2);
                border-radius: var(--ha-border-radius-md);
                background: color-mix(in srgb, var(--primary-text-color) 5%, transparent);
            }

            .step.wins {
                box-shadow: inset var(--ha-border-width-lg) 0 0 var(--primary-color);
                background: color-mix(in srgb, var(--primary-color) 12%, transparent);
            }

            .step.overridden {
                opacity: 0.6;
            }

            .step > ha-icon {
                --mdc-icon-size: 18px;
                color: var(--secondary-text-color);
                margin-top: 1px;
            }

            .step .what {
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
            }

            .step .what .tag {
                font-weight: var(--ha-font-weight-normal);
                color: var(--secondary-text-color);
                margin-left: var(--ha-space-1);
            }

            .step .val {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
                margin-top: 2px;
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-m);
                color: var(--secondary-text-color);
                overflow-wrap: anywhere;
            }

            .step .swatch {
                width: 12px;
                height: 12px;
            }

            .step .sub {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                margin-top: 2px;
                overflow-wrap: anywhere;
            }

            .chain {
                display: flex;
                flex-direction: column;
                gap: 2px;
                margin-top: var(--ha-space-1);
            }

            .uses {
                display: flex;
                flex-wrap: wrap;
                gap: var(--ha-space-1);
            }

            .uses button,
            .link {
                all: unset;
                cursor: pointer;
                font-family: var(--code-font-family, var(--ha-font-family-code, monospace));
                font-size: var(--ha-font-size-m);
                padding: 2px var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                background: color-mix(in srgb, var(--primary-color) 18%, transparent);
                color: var(--primary-text-color);
            }

            .uses button:focus-visible,
            .uses button:hover,
            .link:focus-visible,
            .link:hover {
                background: color-mix(in srgb, var(--primary-color) 32%, transparent);
            }

            .placeholder {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: var(--ha-space-2);
                flex: 1;
                color: var(--secondary-text-color);
                text-align: center;
            }

            .placeholder ha-icon {
                --mdc-icon-size: 40px;
                opacity: 0.6;
            }
        `]}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribe?.(),this._unsubscribe=null,this._card=void 0}updated(e){e.has("config")&&this.config&&this._loadProvenance()}async _loadProvenance(){try{const e=this.config?window.lcards?.findCardByConfig?.(this.config):null;this._setCard(e&&typeof e.getProvenance=="function"?e:null)}catch(e){v.error("[ProvenanceTab] Failed to load provenance:",e),this._setCard(null)}}_setCard(e){e!==this._card&&(this._unsubscribe?.(),this._unsubscribe=e?.subscribeProvenance?.(()=>{this._live?this._read():this._stale=true})??null,this._card=e),this._read()}_read(){const e=this._card;this._provenance=e?e.getProvenance():null,this._provenanceTracker=e?._provenanceTracker??null,this._cardConfig=e?.config??null,this._stale=false}_fields(){const e=this._provenance;if(!e)return[];const t=new Map,a=c(s=>(t.has(s)||t.set(s,{path:s,layers:null,final:null,runtime:[],rule:null,template:null,tokens:[]}),t.get(s)),"get");for(const[s,i]of Object.entries(e.config?.field_sources??{})){const n=a(s);n.layers=typeof i=="string"?{[i]:void 0}:i.layers,n.final=typeof i=="string"?i:i.final}for(const[s,i]of Object.entries(e.runtime??{}))a(s).runtime=i;for(const[s,i]of Object.entries(e.rule_patches??{}))a(s).rule=i;for(const[s,i]of Object.entries(e.templates??{}))s.startsWith("template:")||(a(s).template=i);for(const[s,i]of Object.entries(e.theme_tokens??{}))for(const n of i.used_by_fields??[])Ca(n)&&a(n).tokens.push(s);for(const s of t.values())s.source=s.rule?"rules":s.final??(s.runtime.length?s.runtime[s.runtime.length-1].layer:null);return[...t.values()].sort((s,i)=>s.path.localeCompare(i.path))}_filtered(){const e=this._search.trim().toLowerCase(),t={all:c(()=>true,"all"),changed:c(a=>a.final==="user_config"||!!a.rule||!!a.template,"changed"),rules:c(a=>!!a.rule,"rules"),templates:c(a=>!!a.template,"templates"),tokens:c(a=>a.tokens.length>0,"tokens"),runtime:c(a=>a.runtime.length>0,"runtime")}[this._show]??(()=>true);return this._fields().filter(a=>t(a)&&(!e||a.path.toLowerCase().includes(e)))}_rows(e){const t={children:new Map};for(const n of e){const l=n.path.split(".");let d=t;l.forEach((h,u)=>{const p=l.slice(0,u+1).join(".");d.children.has(h)||d.children.set(h,{seg:h,path:p,children:new Map,field:null}),d=d.children.get(h)}),d.field=n}const a=[],s=!!this._search.trim()||this._show!=="all",i=c((n,l)=>{for(const d of[...n.children.values()].sort((h,u)=>h.seg.localeCompare(u.seg))){const h=d.children.size>0,u=s||!this._collapsed.has(d.path);a.push({...d,depth:l,folder:h,open:u}),h&&u&&i(d,l+1)}},"walk");return i(t,0),a}_tokens(){const e=this._search.trim().toLowerCase();return Object.entries(this._provenance?.theme_tokens??{}).map(([t,a])=>({path:t,...a})).filter(t=>!e||t.path.toLowerCase().includes(e)||(t.used_by_fields??[]).some(a=>a.toLowerCase().includes(e))).sort((t,a)=>t.path.localeCompare(a.path))}_concrete(e){return[...e?.resolution_chain??[]].reverse().find(s=>s.step==="value")?.value??e?.resolved_value}_openInspector(){this._loadProvenance(),this._open=true}_close(){this._open=false}_toggleLive(e){this._live=e.target.checked,this._live&&this._read()}_toggleFolder(e){const t=new Set(this._collapsed);t.has(e)?t.delete(e):t.add(e),this._collapsed=t}_selectField(e){this._view="fields",this._selected=e}_selectToken(e){this._view="tokens",this._selectedToken=e}render(){const e=this._provenance,t=this._fields();return o`
            ${de({icon:"mdi:layers-search",title:"Provenance",description:"Where each of this card's values comes from: its config and preset, the theme, rules, templates and the card itself.",stats:e?[{value:t.length,label:"fields"},{value:Object.keys(e.theme_tokens??{}).length,label:"theme tokens"},{value:new Set(Object.values(e.rule_patches??{}).map(a=>a.rule_id)).size,label:"rules applying now"},{value:t.filter(a=>a.template).length,label:"templates"}]:[],actions:[{label:"Open inspector",icon:"mdi:file-tree",onClick:c(()=>this._openInspector(),"onClick")}]})}
            ${!e&&this._card===null?o`<p class="hint">No rendered card for this config yet: provenance comes from the card editor's preview. Layout cards and the alert overlay don't record provenance.</p>`:m}
            ${this._open?this._renderInspector():m}
        `}_renderInspector(){const e=this._provenance,t=e?.context??{};return o`
            <ha-dialog
                open
                flexcontent
                header-title=${`Provenance: ${t.card_id||t.card_type||"card"}`}
                @closed=${a=>{a.stopPropagation(),a.target===a.currentTarget&&this._close()}}>
                <div class="dialog-content">
                    <div class="studio-layout">
                        <div class="config-panel">
                            <ha-tab-group @wa-tab-show=${a=>{a.stopPropagation();const s=a.target.activeTab?.getAttribute?.("value");s&&(this._view=s)}}>
                                <ha-tab-group-tab value="fields" ?active=${this._view==="fields"}>
                                    <ha-icon icon="mdi:file-tree"></ha-icon>
                                    Fields
                                </ha-tab-group-tab>
                                <ha-tab-group-tab value="tokens" ?active=${this._view==="tokens"}>
                                    <ha-icon icon="mdi:palette"></ha-icon>
                                    Tokens
                                </ha-tab-group-tab>
                            </ha-tab-group>
                            ${this._renderLeft()}
                        </div>
                        <div class="preview-panel">
                            ${this._renderHeadRow(t)}
                            ${e?this._view==="tokens"?this._renderTokenDetail():this._renderFieldDetail():o`<div class="placeholder"><ha-icon icon="mdi:card-search-outline"></ha-icon><p>No rendered card for this config.</p></div>`}
                        </div>
                    </div>
                </div>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="primaryAction" data-dialog="close">Close</ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_renderHeadRow(e){return o`
            <div class="head-row">
                ${e.theme?o`<span class="chip">Theme: ${e.theme}</span>`:m}
                ${e.alert_mode&&e.alert_mode!=="green_alert"?o`<span class="chip alert">Alert mode: ${e.alert_mode}</span>`:m}
                ${e.token_overrides?o`<span class="chip">${e.token_overrides} token overrides</span>`:m}
                ${e.entity?o`<span class="chip">${e.entity}: ${e.entity_state??"-"}</span>`:m}
                <span class="live">
                    ${this._live?m:o`
                        <ha-icon-button class="refresh" .label=${"Refresh"} title="Refresh" @click=${()=>this._read()}>
                            <ha-icon icon=${this._stale?"mdi:refresh-circle":"mdi:refresh"}></ha-icon>
                        </ha-icon-button>
                    `}
                    <ha-switch class="live-switch" .checked=${this._live} @change=${this._toggleLive}>${this._live?"Live":this._stale?"Paused (changed)":"Paused"}</ha-switch>
                </span>
            </div>
        `}_renderLeft(){return o`
            <div class="left-head">
                <ha-input
                    class="search"
                    .value=${this._search}
                    .label=${this._view==="tokens"?"Search tokens or fields":"Search fields"}
                    @input=${e=>{this._search=e.target.value??""}}>
                </ha-input>
                ${this._view==="fields"?o`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Show"}
                        .required=${false}
                        .selector=${{select:{mode:"dropdown",options:lr}}}
                        .value=${this._show}
                        @value-changed=${e=>{e.stopPropagation(),this._show=e.detail.value||"all"}}>
                    </ha-selector>
                `:m}
            </div>
            <div class="list">
                ${this._view==="tokens"?this._renderTokenList():this._renderFieldList()}
            </div>
        `}_renderFieldList(){const e=this._filtered();return e.length?this._rows(e).map(t=>o`
            <div class="row field-row ${t.field&&t.path===this._selected?"selected":""}"
                data-path=${t.path}
                style=${te({"--depth":String(t.depth)})}
                @click=${()=>t.folder&&!t.field?this._toggleFolder(t.path):this._selectField(t.path)}>
                ${t.folder?o`<ha-icon class="twisty" icon=${t.open?"mdi:chevron-down":"mdi:chevron-right"}
                        @click=${a=>{a.stopPropagation(),this._toggleFolder(t.path)}}></ha-icon>`:o`<span class="twisty"></span>`}
                <span class="name">${t.seg}</span>
                ${t.field?o`
                    <span class="marks">
                        ${t.field.template?o`<ha-icon icon="mdi:code-braces" title="Template"></ha-icon>`:m}
                        ${t.field.tokens.length?o`<ha-icon icon="mdi:palette" title="Theme token"></ha-icon>`:m}
                    </span>
                    <span class="badge ${cr(t.field.source)}">${ze(t.field.source)}</span>
                `:m}
            </div>
        `):o`<p class="hint empty">No fields match.</p>`}_renderTokenList(){const e=this._tokens();return e.length?e.map(t=>{const a=this._concrete(t);return o`
                <div class="row token-row ${t.path===this._selectedToken?"selected":""}" data-path=${t.path} @click=${()=>this._selectToken(t.path)}>
                    ${ka(a)?o`<span class="swatch" style=${te({background:a})}></span>`:o`<ha-icon class="twisty" icon="mdi:palette"></ha-icon>`}
                    <span class="name">${t.path}</span>
                    <span class="badge" title="Fields using it">${(t.used_by_fields??[]).length}</span>
                </div>
            `}):o`<p class="hint empty">No theme tokens recorded for this card.</p>`}_renderFieldDetail(){const e=this._fields().find(n=>n.path===this._selected);if(!e)return o`<div class="placeholder"><ha-icon icon="mdi:cursor-default-click-outline"></ha-icon>
                <p>Select a field to see its value and how it got there.</p></div>`;const t=e.runtime.find(n=>n.layer==="state"),a=dr(this._cardConfig,e.path),s=t?t.value:a!==void 0?a:e.rule?.patched_value??e.runtime[e.runtime.length-1]?.value,i=e.tokens.length?this._concrete(this._provenance.theme_tokens[e.tokens[0]]):void 0;return o`
            <div class="detail-title">
                <h3>${e.path}</h3>
                <ha-icon-button .label=${"Copy field path"} title="Copy field path" @click=${()=>K(e.path)}>
                    <ha-icon icon="mdi:content-copy"></ha-icon>
                </ha-icon-button>
            </div>
            <div class="now">
                <div class="label">Value now</div>
                <div class="value">${this._swatch(i??s)}${F(s)}</div>
                ${i!==void 0&&i!==s?o`<p class="hint">On this card: ${F(i)}</p>`:m}
            </div>
            <p class="trail-title">How it got here</p>
            <div class="trail">
                ${this._configSteps(e)}
                ${e.runtime.map(n=>this._runtimeStep(n))}
                ${e.tokens.map(n=>this._tokenStep(n))}
                ${e.template?this._templateStep(e.template):m}
                ${e.rule?this._ruleStep(e.rule):m}
            </div>
        `}_configSteps(e){return e.layers?(this._provenance.config?.merge_order??Object.keys(e.layers)).filter(a=>a in e.layers).map(a=>{const s=a===e.final&&!e.rule;return o`
                <div class="step config-step ${s?"wins":"overridden"}">
                    <ha-icon icon=${xa(a)}></ha-icon>
                    <div>
                        <div class="what">${ze(a)}<span class="tag">${s?"sets it":"replaced below"}</span></div>
                        <div class="val">${this._swatch(e.layers[a])}${F(e.layers[a])}</div>
                    </div>
                </div>
            `}):m}_runtimeStep(e){const t=e.detail??{},a=[e.layer==="state"&&`branch "${t.state??"none"}" for state ${t.entityState??"-"}${t.classified?` (${t.classified})`:""}`,t.matchLight!==void 0&&`light colour ${t.matchLight}`,t.component&&`component ${t.component}`,t.preset&&`preset ${t.preset}`,t.token&&`from theme:${t.token}${t.fallback?" (not in the theme: the card's fallback)":""}`,t.from].filter(Boolean);return o`
            <div class="step runtime-step" data-layer=${e.layer}>
                <ha-icon icon=${xa(e.layer)}></ha-icon>
                <div>
                    <div class="what">${ze(e.layer)}<span class="tag">applied by the card</span></div>
                    <div class="val">${this._swatch(e.value)}${F(e.value)}</div>
                    ${a.length?o`<div class="sub">${a.join(" · ")}</div>`:m}
                </div>
            </div>
        `}_tokenStep(e){const t=this._provenance.theme_tokens[e];return t?o`
            <div class="step token-step">
                <ha-icon icon="mdi:palette"></ha-icon>
                <div>
                    <div class="what">Theme token<span class="tag">${t.original_ref}</span></div>
                    <div class="chain">${(t.resolution_chain??[]).map(a=>this._chainLine(a))}</div>
                    <div class="sub"><button class="link" @click=${()=>this._selectToken(e)}>Open token</button></div>
                </div>
            </div>
        `:m}_templateStep(e){return o`
            <div class="step template-step">
                <ha-icon icon="mdi:code-braces"></ha-icon>
                <div>
                    <div class="what">Template<span class="tag">${e.processor}</span></div>
                    <div class="val">${e.original}</div>
                    <div class="sub">Result: ${F(e.processed)}</div>
                    ${e.dependencies?.length?o`<div class="sub">Uses: ${e.dependencies.join(", ")}</div>`:m}
                </div>
            </div>
        `}_ruleStep(e){return o`
            <div class="step rule-step wins">
                <ha-icon icon="mdi:format-list-checks"></ha-icon>
                <div>
                    <div class="what">Rule ${e.rule_id}<span class="tag">applying now</span></div>
                    <div class="val">${this._swatch(e.patched_value)}${F(e.patched_value)}</div>
                    <div class="sub">Was ${F(e.original_value)} · when ${e.rule_condition}</div>
                </div>
            </div>
        `}_chainLine(e){const t=Ee[e.step]?.label??e.step,a=e.path??e.variable??e.expression;return o`
            <div class="val">
                ${this._swatch(e.value)}
                <span>${t}${e.scope?` (${e.scope})`:""}: ${a??""}${a&&e.value!==void 0?" → ":""}${e.value!==void 0?F(e.value):""}</span>
            </div>
        `}_swatch(e){return ka(e)?o`<span class="swatch" style=${te({background:e})}></span>`:m}_renderTokenDetail(){const e=this._provenance.theme_tokens?.[this._selectedToken];if(!e)return o`<div class="placeholder"><ha-icon icon="mdi:palette-outline"></ha-icon>
                <p>Select a theme token to see how it resolves and where this card uses it.</p></div>`;const t=this._concrete(e);return o`
            <div class="detail-title">
                <h3>theme:${this._selectedToken}</h3>
                <ha-icon-button .label=${"Copy token"} title="Copy token" @click=${()=>K(`theme:${this._selectedToken}`)}>
                    <ha-icon icon="mdi:content-copy"></ha-icon>
                </ha-icon-button>
            </div>
            <div class="now">
                <div class="label">Value on this card</div>
                <div class="value">${this._swatch(t)}${F(t)}</div>
            </div>
            <p class="trail-title">How it resolves</p>
            <div class="trail">
                ${(e.resolution_chain??[]).map(a=>o`
                    <div class="step chain-step ${a.step==="value"||a.step==="override"?"wins":""}" data-step=${a.step}>
                        <ha-icon icon=${Ee[a.step]?.icon??"mdi:circle-small"}></ha-icon>
                        <div>
                            <div class="what">${Ee[a.step]?.label??a.step}${a.scope?o`<span class="tag">${a.scope} scope</span>`:m}</div>
                            <div class="val">${this._swatch(a.value)}${a.path??a.variable??a.expression??F(a.value)}${(a.path||a.variable||a.expression)&&a.value!==void 0?` → ${F(a.value)}`:""}</div>
                        </div>
                    </div>
                `)}
            </div>
            <p class="trail-title">Used by</p>
            <div class="uses">
                ${(e.used_by_fields??[]).map(a=>Ca(a)?o`<button @click=${()=>this._selectField(a)}>${a}</button>`:o`<span class="chip">${a}</span>`)}
            </div>
        `}};c(Kt,"LCARdSProvenanceTab");let lt=Kt;customElements.get("lcards-provenance-tab")||customElements.define("lcards-provenance-tab",lt);const Wt=class Wt2 extends S{static get properties(){return{hass:{type:Object},config:{type:Object},cardType:{type:String},_selectedTab:{type:Number,state:true},_yamlValue:{type:String,state:true},_validationErrors:{type:Array,state:true},_singletons:{type:Object,state:true},_schemaMissing:{type:Boolean,state:true},_developerSubTab:{type:Number,state:true}}}constructor(){super(),Qt()&&zs().then(()=>this.requestUpdate()),this.hass=void 0,this.lovelace=void 0,this.config={},this.cardType="",this._selectedTab=0,this._yamlValue="",this._validationErrors=[],this._singletons=null,this._isUpdatingYaml=false,this._configUpdateDebounce=null,this._schemaMissing=false,this._developerSubTab=0}static get styles(){return[we,M,k`
            .main-engineering-hint {
                margin: 0 0 var(--ha-space-2);
            }
            ha-tab-group-tab ha-icon {
                --mdc-icon-size: 18px;
                margin-right: var(--ha-space-2);
            }
            /* "Docs" link at the top of each tab: opens the page in a new tab */
            .tab-docs {
                display: flex;
                justify-content: flex-end;
                margin: var(--ha-space-3) 0 var(--ha-space-3);
            }
            .tab-docs a {
                display: inline-flex;
                align-items: center;
                gap: var(--ha-space-1);
                padding: var(--ha-space-1) var(--ha-space-3);
                background: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
                border-radius: var(--ha-border-radius-pill);
                color: var(--primary-text-color);
                font-size: var(--ha-font-size-m, 14px);
                font-weight: var(--ha-font-weight-medium, 500);
                line-height: 1.4;
                text-decoration: none;
            }
            .tab-docs a:hover {
                background: color-mix(in srgb, var(--primary-text-color) 20%, transparent);
            }
            .tab-docs ha-icon {
                --mdc-icon-size: 18px;
            }
        `]}setConfig(e){if(!e)throw new Error("Invalid configuration");this._configUpdateDebounce&&this._reportedConfig!==void 0&&this.config&&JSON.stringify(e)===this._reportedConfig||(v.debug("[LCARdSBaseEditor] setConfig called with:",e),this.config=typeof globalThis.structuredClone=="function"?globalThis.structuredClone(e):JSON.parse(JSON.stringify(e)),!this.config.type&&this.cardType&&(v.warn('[LCARdSBaseEditor] Config is missing required "type" property! Auto-restoring...'),this.config.type=`custom:lcards-${this.cardType}`,v.warn(`[LCARdSBaseEditor] Auto-restored type to: ${this.config.type}`)),this._yamlValue=V(this.config),this._validateConfig(),v.debug("[LCARdSBaseEditor] Config initialized:",{config:this.config,yaml:this._yamlValue}),window.lcards?.core&&(this._singletons=window.lcards.core),this.requestUpdate("config"))}_handleChildConfigChange(e){e.stopPropagation();const t=e.detail?.config;t&&this._updateConfig(t)}_getTabDefinitions(){return[]}render(){if(Qt())return o`<div style="display: flex; justify-content: center; padding: var(--ha-space-6);"><ha-spinner size="small"></ha-spinner></div>`;const e=this._getTabDefinitions();return o`
            <div class="editor-container" @config-changed=${this._handleChildConfigChange}>
                ${this._schemaMissing?o`
                    <ha-alert alert-type="error" title="Schema Not Registered">
                        <p>
                            The schema for card type <code>${this.cardType}</code> is not registered.
                        </p>
                        <p>
                            <strong>For maintainers:</strong> Register a schema for this card type using:
                            <code>core.configManager.registerCardSchema('${this.cardType}', schema)</code>
                        </p>
                        <p>
                            See <a href=${W(Z.buildingAnEditor)} target="_blank" rel="noopener">Building a Studio Editor</a>
                            for more information on schema registration.
                        </p>
                    </ha-alert>
                `:""}

                ${this._renderValidationErrors()}

                <!-- Using HA native tab components (Issue #82) -->
                <ha-tab-group @wa-tab-show=${this._handleTabChange}>
                    ${e.map((t,a)=>o`
                        <ha-tab-group-tab value="${a}" ?active=${this._selectedTab===a}>
                            ${t.label}
                        </ha-tab-group-tab>
                    `)}

                    ${e.map((t,a)=>o`
                        <div class="tab-panel" ?hidden=${this._selectedTab!==a}>
                            ${this._renderTabContent(t)}
                        </div>
                    `)}
                </ha-tab-group>
            </div>
        `}_renderTabContent(e){if(!e||!e.content)return o`<div>No content available</div>`;const t=e.docs??Ys(this.cardType,e.label);return o`
            ${t?o`
                <div class="tab-docs">
                    <a href=${W(t)} target="_blank" rel="noopener noreferrer">
                        Docs<ha-icon icon="mdi:open-in-new"></ha-icon>
                    </a>
                </div>
            `:""}
            ${e.content()}
        `}_handleTabChange(e){const t=e.target.activeTab?.getAttribute("value");t!=null&&(this._selectedTab=parseInt(t,10),this.requestUpdate())}_updateConfig(e,t="visual"){if(!e||typeof e!="object"){v.warn("[LCARdSBaseEditor] Invalid config updates:"+JSON.stringify(e));return}this.config,this.config=js(this.config,e),this.config.type||(v.warn('[LCARdSBaseEditor] Config is missing required "type" property after merge! Auto-restoring...'),this.config.type=`custom:lcards-${this.cardType}`,v.warn(`[LCARdSBaseEditor] Auto-restored type to: ${this.config.type}`)),this._validateConfig(),t==="visual"&&!this._isUpdatingYaml&&(this._isUpdatingYaml=true,this._yamlValue=V(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false})),this._configUpdateDebounce&&clearTimeout(this._configUpdateDebounce),this._configUpdateDebounce=setTimeout(()=>{this._reportConfig(),this._configUpdateDebounce=null},50)}_handleYamlChange(e){if(this._isUpdatingYaml)return;this._yamlValue=e.detail.value;const t=Js(this._yamlValue);if(!t.valid){this._validationErrors=[{message:`YAML Syntax Error: ${t.error}`,line:t.lineNumber}],this.requestUpdate();return}try{const a=oe(this._yamlValue),s=this._validateConfigWithSingleton(a);this._validationErrors=s.errors.map(i=>({path:i.field||"",message:i.message})),s.valid&&(this._isUpdatingYaml=true,this.config=a,this._reportConfig(),requestAnimationFrame(()=>{this._isUpdatingYaml=false})),this.requestUpdate()}catch(a){this._validationErrors=[{message:`Parse Error: ${a.message}`}],this.requestUpdate()}}_validateConfigWithSingleton(e){const t=window.lcards?.core?.validationService,a=this._getSchema();return!t||!a?{valid:true,errors:[],warnings:[]}:t.validate(e,a,{cardType:this.cardType,source:"editor"})}_validateConfig(){const e=this._validateConfigWithSingleton(this.config),t=(e.errors||[]).map(s=>({path:s.field||"",message:s.message,severity:"error"})),a=(e.warnings||[]).map(s=>({path:s.field||"",message:s.message,severity:"warning"}));this._validationErrors=[...t,...a]}get _isLightEntity(){return typeof this.config?.entity=="string"&&this.config.entity.startsWith("light.")}_getSchema(){const e=window.lcards?.core?.configManager;if(!e)return v.warn("⚠️ [LCARdSBaseEditor] CoreConfigManager not available"),this._schemaMissing=true,{};const t=e.getCardSchema(this.cardType);return t?(this._schemaMissing=false,t):(v.warn(`⚠️ [LCARdSBaseEditor] No schema registered for card type: ${this.cardType}`),this._schemaMissing=true,{})}_getConfigValue(e){if(!e)return;const t=e.split(".");let a=this.config;for(const s of t){if(a==null)return;a=a[s]}return a}_setConfigValue(e,t){if(!e){v.warn("⚠️ [LCARdSBaseEditor] Cannot set config value with empty path");return}const a=e.split(".");if(a.some(d=>!isNaN(Number(d)))){const d=JSON.parse(JSON.stringify(this.config||{}));let h=d;for(let b=0;b<a.length-1;b++){const f=a[b];if(f==="__proto__"||f==="constructor"||f==="prototype")return;const w=a[b+1];!isNaN(Number(w))?Array.isArray(h[f])||(h[f]=[]):(!h[f]||typeof h[f]!="object")&&(h[f]={}),h=h[f]}const u=a[a.length-1];if(u==="__proto__"||u==="constructor"||u==="prototype")return;h[u]=t;const p=this.config;this.config=d,this._reportConfig(),this.requestUpdate("config",p);return}const i={};let n=i;for(let d=0;d<a.length-1;d++){const h=a[d];if(h==="__proto__"||h==="constructor"||h==="prototype")return;n[h]={},n=n[h]}const l=a[a.length-1];l==="__proto__"||l==="constructor"||l==="prototype"||(n[l]=t,t==null||t===""?this._removeConfigPath(e):this._updateConfig(i))}_removeConfigPath(e){if(!e)return;const t=e.split(".");if(t.some(i=>i==="__proto__"||i==="constructor"||i==="prototype"))return;const a=JSON.parse(JSON.stringify(this.config||{}));let s=a;for(let i=0;i<t.length-1;i++){if(!s[t[i]])return;s=s[t[i]]}delete s[t[t.length-1]];for(let i=t.length-2;i>=0;i--){const n=t.slice(0,i+1);let l=a;for(let u=0;u<n.length-1;u++)l=l[n[u]];const d=n[n.length-1],h=l[d];if(h&&typeof h=="object"&&!Array.isArray(h))if(Object.keys(h).length===0)delete l[d];else break;else break}this._replaceConfig(a)}_reportConfig(){this._reportedConfig=JSON.stringify(this.config),ne(this,"config-changed",{config:this.config})}_setConfigExact(e,t){if(!e)return;if(t===void 0){this._removeConfigPath(e);return}const a=e.split(".");if(a.some(n=>n==="__proto__"||n==="constructor"||n==="prototype"))return;const s=JSON.parse(JSON.stringify(this.config||{}));let i=s;for(const n of a.slice(0,-1))(!i[n]||typeof i[n]!="object")&&(i[n]={}),i=i[n];i[a[a.length-1]]=t,this._replaceConfig(s)}_replaceConfig(e){if(!e||typeof e!="object")return;const t=this.config;this.config=e,!this.config.type&&this.cardType&&(this.config.type=`custom:lcards-${this.cardType}`),this._validateConfig(),this._isUpdatingYaml||(this._yamlValue=V(this.config)),this._configUpdateDebounce&&(clearTimeout(this._configUpdateDebounce),this._configUpdateDebounce=null),this._reportConfig(),this.requestUpdate("config",t)}_getSchemaForPath(e){if(!e)return null;const t=this._getSchema();if(!t||!t.properties)return null;const a=e.split(".");let s=t;for(const i of a){if(!isNaN(Number(i))&&s.type==="array"&&s.items){s=s.items;continue}if(s.properties&&s.properties[i]){s=s.properties[i];continue}if(s.patternProperties){let n=false,l=0,d=null;for(const[h,u]of Object.entries(s.patternProperties))try{new RegExp(h).test(i)&&(l++,n||(s=u,d=h,n=true))}catch(p){v.warn("⚠️ [LCARdSBaseEditor] Invalid regex in patternProperties:",h,p)}if(l>1&&v.warn(`[BaseEditor] Multiple patternProperties matched key "${i}"; using first match.`),n)continue}if(s.additionalProperties){if(typeof s.additionalProperties=="object"){s=s.additionalProperties;continue}else if(s.additionalProperties===true)return{type:["string","number","boolean","object","array"],description:"Additional property (no specific schema defined)"}}if(Array.isArray(s.oneOf)){let n=false;for(const l of s.oneOf)if(l&&l.properties&&l.properties[i]){s=l.properties[i],n=true;break}if(n)continue}return null}return s}_pathApplies(e){return Na(e,t=>this._getSchemaForPath(t),t=>this._getConfigValue(t)??this._getSchemaForPath(t)?.default)}_whenHolds(e){return Gs(e,t=>{const a=t.replace(/^\//,"");return this._getConfigValue(a)??this._getSchemaForPath(a)?.default})}_renderValidationErrors(){if(!this._validationErrors||this._validationErrors.length===0)return o``;const e=this._validationErrors.filter(a=>a.severity==="error"),t=this._validationErrors.filter(a=>a.severity==="warning");return o`
            ${e.length>0?o`
                <ha-alert alert-type="error" title="Validation Errors (${e.length})">
                    <ul>
                        ${e.map(a=>o`
                            <li>${a.path?`${a.path}: `:""}${a.message}</li>
                        `)}
                    </ul>
                </ha-alert>
            `:""}

            ${t.length>0?o`
                <ha-alert alert-type="warning" title="Validation Warnings (${t.length})">
                    <ul>
                        ${t.map(a=>o`
                            <li>${a.path?`${a.path}: `:""}${a.message}</li>
                        `)}
                    </ul>
                </ha-alert>
            `:""}
        `}_renderFromConfig(e){if(!e)return o``;if(Array.isArray(e))return o`${e.map(t=>this._renderFromConfig(t))}`;if(e.when&&!this._whenHolds(e.when))return o``;switch(e.type){case"section":return this._renderConfigSection(e);case"grid":return this._renderConfigGrid(e);case"field":return this._renderConfigField(e);case"custom":return this._renderConfigCustom(e);default:return v.warn("⚠️ [LCARdSBaseEditor] Unknown config type:",e.type),o``}}_renderConfigSection(e){const{header:t="",description:a="",icon:s="",expanded:i=false,outlined:n=true,headerLevel:l="4",children:d=[]}=e;return o`
            <lcards-form-section
                header="${t}"
                description="${a}"
                icon="${s}"
                ?expanded=${i}
                ?outlined=${n}
                headerLevel="${l}">
                ${this._renderFromConfig(d)}
            </lcards-form-section>
        `}_renderConfigGrid(e){const{children:t=[]}=e;return o`
            <lcards-grid-layout>
                ${this._renderFromConfig(t)}
            </lcards-grid-layout>
        `}_renderConfigField(e){const{path:t,label:a="",helper:s=""}=e;return t?B.renderField(this,t,{label:a,helper:s}):(v.warn('⚠️ [LCARdSBaseEditor] Field config missing required "path":',e),o``)}_renderConfigCustom(e){const{render:t}=e;return typeof t!="function"?(v.warn('⚠️ [LCARdSBaseEditor] Custom config missing "render" function:',e),o``):t.call(this)}_renderTextPadding(e){const t=this._getSchemaForPath(e);return t&&Array.isArray(t.oneOf)?B.renderField(this,e,{label:"Padding"}):o`
            <lcards-object-editor
                .editor=${this}
                .config=${this.config}
                path="${e}"
                .properties=${["top","right","bottom","left"]}
                controlType="number"
                .controlConfig=${{min:0,max:100,mode:"box"}}
                columns="2">
            </lcards-object-editor>
        `}_renderFontConfig(e){return o`
            <lcards-form-section
                header="Font Settings"
                description="Configure font size, weight, and family"
                icon="mdi:format-text"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <lcards-grid-layout>
                    ${B.renderField(this,`${e}.font_size`,{label:"Font Size"})}

                    ${B.renderField(this,`${e}.font_weight`,{label:"Font Weight"})}

                    ${B.renderField(this,`${e}.font_family`,{label:"Font Family"})}
                </lcards-grid-layout>
            </lcards-form-section>
        `}_renderTextAlignment(e){return o`
            <lcards-form-section
                header="Text Alignment"
                description="Configure text alignment and positioning"
                icon="mdi:format-align-center"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <lcards-grid-layout>
                    ${B.renderField(this,`${e}.position`,{label:"Position"})}

                    ${B.renderField(this,`${e}.rotation`,{label:"Rotation"})}

                    ${B.renderField(this,`${e}.justify`,{label:"Horizontal Align"})}

                    ${B.renderField(this,`${e}.align`,{label:"Vertical Align"})}
                </lcards-grid-layout>
            </lcards-form-section>
        `}_getRangesAttributeOptions(e=this.config?.entity){return Ia(this.hass,e)}_renderRangesAttributeSelector(){if(!this._pathApplies("ranges_attribute"))return o``;const e=this.config?.entity,t=this.config?.ranges_attribute||"",a=[{value:"__none__",label:"(Use entity state)"},...this._getRangesAttributeOptions()];return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"Range Attribute"}
                .helper=${'Attribute value compared against range conditions (above:/below:/between:). Select "(Use entity state)" to clear.'}
                .disabled=${!e}
                .selector=${{select:{mode:"dropdown",options:a,custom_value:true}}}
                .value=${t||"__none__"}
                @value-changed=${s=>{let i=(s.detail.value??"").trim();if(i==="__none__"||!i){this._removeConfigPath("ranges_attribute");return}i==="brightness"&&(i="brightness_pct"),this._setConfigValue("ranges_attribute",i)}}>
            </ha-selector>
        `}_getStateAttributeOptions(){const e=this.config?.entity,t=[];if(!e||!this.hass?.states?.[e])return t;const a=Object.keys(this.hass.states[e].attributes||{}).sort();for(const s of a)t.push({value:s,label:s});return t}_renderStateAttributeSelector(){if(!this._pathApplies("state_attribute"))return o``;const e=this.config?.entity,t=this.config?.state_attribute||"",a=e&&this.hass?.states?.[e]?Object.keys(this.hass.states[e].attributes||{}).sort().map(i=>({value:i,label:i})):[],s=[{value:"__none__",label:"(Use entity state)"},...a];return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"State Attribute"}
                .helper=${'Attribute whose string value is matched against color-config keys (e.g. "fade", "true"). Select "(Use entity state)" to clear.'}
                .disabled=${!e}
                .selector=${{select:{mode:"dropdown",options:s,custom_value:true}}}
                .value=${t||"__none__"}
                @value-changed=${i=>{const n=(i.detail.value??"").trim();if(n==="__none__"||!n){this._removeConfigPath("state_attribute");return}this._setConfigValue("state_attribute",n)}}>
            </ha-selector>
        `}_renderStateClassificationElseSelector(){if(!this._pathApplies("state_classification"))return o``;const e=this.config?.state_classification?.else??"__none__",t=[{value:"__none__",label:"(Inactive, default)"},{value:"default",label:"Default"},{value:"active",label:"Active"},{value:"inactive",label:"Inactive"}];return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"Unmapped State Class"}
                .helper=${'Style bucket for states not in the active/inactive lists. Use "Default" so custom zones reach your default colour instead of the preset inactive colour.'}
                .selector=${{select:{mode:"dropdown",options:t}}}
                .value=${e}
                @value-changed=${a=>{const s=(a.detail.value??"").trim();if(s==="__none__"||!s){const i={...this.config?.state_classification??{}};delete i.else,Object.keys(i).length===0?this._removeConfigPath("state_classification"):this._setConfigValue("state_classification",i);return}this._setConfigValue("state_classification",{...this.config?.state_classification??{},else:s})}}>
            </ha-selector>
        `}_buildConfigTab(e={}){const{infoMessage:t="Configure your LCARdS card settings.",modeSections:a=[],basicFields:s=[{path:"entity"},{path:"id",label:"Card ID",helper:"[Optional] Custom ID for targeting with rules and animations"},{path:"tags",label:"Tags",helper:"Select existing tags or type new ones for rule targeting"}],showBasicSection:i=true,basicSectionHeader:n="Card Identification",basicSectionDescription:l="Identification for rules engine targeting",basicSectionIcon:d="mdi:cog",basicSectionExpanded:h=false}=e,u=[{type:"custom",render:c(()=>o`
                    <lcards-message type="info" message="${t}"></lcards-message>
                `,"render")},...a];return i&&s.length>0&&u.push({type:"section",header:n,description:l,icon:d,expanded:h,outlined:true,children:s.map(p=>({type:"field",path:p.path,label:p.label||"",helper:p.helper||""}))}),u}_cleanConfigForMode(e,t,a=[]){const s=["type","entity","id","tap_action","hold_action","double_tap_action","style"],i={};return s.forEach(n=>{e[n]!==void 0&&(i[n]=e[n])}),a.forEach(n=>{e[n]!==void 0&&(i[n]=e[n])}),i}_renderLayoutCardHint(){return customElements.get("layout-card")?o`
            ${Ds({header:"Inside a custom:layout-card?",icon:"mdi:view-grid-outline",body:o`
                    <p>Cards can collapse to their minimum height in a <code>custom:layout-card</code> grid, and its
                        <code>card_margin</code> is ignored. Use LCARdS's own <strong>Layout Card</strong> instead:
                        change <code>type</code> to <code>custom:lcards-layout-card</code> and remove
                        <code>layout_type</code>. Your <code>layout</code> and <code>view_layout</code> keys stay the same.</p>
                    <div class="info-guide-links">
                        <a href=${W(Z.sizingInLayoutCard)} target="_blank" rel="noopener noreferrer">Documentation</a>
                    </div>
                `})}
        `:o``}_renderDataSourcesTab(){return o`
            <lcards-datasource-editor-tab
                .editor=${this}
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-datasource-editor-tab>
        `}_renderRulesTab(){return o`
            <lcards-rules-dashboard
                .editor=${this}
                .cardId=${this.config.id||this.config.cardId||""}
                .hass=${this.hass}>
            </lcards-rules-dashboard>
        `}_renderTemplatesTab(){return o`
            <lcards-template-evaluation-tab
                .editor=${this}
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-template-evaluation-tab>
        `}_renderThemeTokensTab(){return o`
            <lcards-card-theme-tab
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-card-theme-tab>
        `}_renderProvenanceTab(){return o`
            <lcards-provenance-tab
                .editor=${this}
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-provenance-tab>
        `}_renderDeveloperTab(){const e=this._developerSubTab||0,t=[{icon:"mdi:database",label:"Data Sources",render:c(()=>this._renderDataSourcesTab(),"render")},{icon:"mdi:format-list-checks",label:"Rules",render:c(()=>this._renderRulesTab(),"render")},{icon:"mdi:palette-swatch",label:"Theme",render:c(()=>this._renderThemeTokensTab(),"render")},{icon:"mdi:layers-search",label:"Provenance",render:c(()=>this._renderProvenanceTab(),"render")},{icon:"mdi:code-braces-box",label:"Templates",render:c(()=>this._renderTemplatesTab(),"render")}];return o`
            <p class="hint main-engineering-hint">
                This card's data sources, rules, theme tokens, templates, and where each setting comes from.
            </p>

            <ha-tab-group @wa-tab-show=${this._handleDeveloperSubTabChange}>
                ${t.map((a,s)=>o`
                    <ha-tab-group-tab value=${String(s)} ?active=${e===s}>
                        <ha-icon icon=${a.icon}></ha-icon>
                        ${a.label}
                    </ha-tab-group-tab>
                `)}
                <!-- Only the active sub-tab is rendered (the others would poll and load for nothing). -->
                <div class="tab-panel">${t[e]?.render()}</div>
            </ha-tab-group>
        `}_handleDeveloperSubTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t!==null&&(this._developerSubTab=parseInt(t,10),this.requestUpdate())}_getUtilityTabs(){return[{label:"🖖 Main Engineering",content:c(()=>this._renderDeveloperTab(),"content")},{label:"YAML",content:c(()=>this._renderYamlTab(),"content")}]}_renderZonesTab(){const e=this.config?.zones||{},t=this.config?.debug_zones===true;return o`
            <lcards-form-section
                header="Custom Zones"
                icon="mdi:vector-rectangle"
                ?expanded=${true}>
                <lcards-zone-list-editor
                    .zones=${e}
                    .hass=${this.hass}
                    .cardEntity=${this.config?.entity}
                    .canFollow=${le(this,this._getSchemaForPath("zones._.x"))}
                    @zones-changed=${a=>{this.config={...this.config,zones:a.detail.value},this._updateConfig(this.config,"visual")}}>
                </lcards-zone-list-editor>
            </lcards-form-section>

            <lcards-form-section
                header="Developer Tools"
                icon="mdi:bug-outline"
                ?expanded=${t}>
                <div class="control-row" style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;">
                    <div class="control-label" style="display:flex;flex-direction:column;gap:2px;">
                        <span>Show zone debug overlay</span>
                        <span class="hint" style="font-size:0.8em;opacity:0.7;">Renders coloured outlines and labels over each zone</span>
                    </div>
                    <ha-switch
                        .checked=${t}
                        @change=${a=>{const s={...this.config};a.target.checked?s.debug_zones=true:delete s.debug_zones,this.config=s,this._updateConfig(this.config,"visual")}}
                    ></ha-switch>
                </div>
            </lcards-form-section>
        `}_renderSoundTab(e=["card_tap","card_hold","card_double_tap","card_hover","card_denied"]){return o`
            <lcards-card-sound-tab
                .editor=${this}
                .hass=${this.hass}
                .events=${e}
            ></lcards-card-sound-tab>
        `}_renderYamlTab(){return o`
            <div class="section">
                <div class="section-description">
                    Advanced YAML editor with schema-based autocomplete and inline validation.
                    Changes made here will be reflected in the visual tabs.
                </div>

                <lcards-yaml-editor
                    .value=${this._yamlValue}
                    .schema=${this._getSchema()}
                    .hass=${this.hass}
                    .cardType=${this.cardType}
                    @value-changed=${this._handleYamlChange}>
                </lcards-yaml-editor>
            </div>
        `}};c(Wt,"LCARdSBaseEditor");let Sa=Wt;export{B as L,Sa as a,fi as b,le as c,Wa as d,Ra as e,ne as f,fe as g,Ha as h,Ja as i,Ka as j,Ia as k,Ya as l,ii as m,mi as n,Ua as o,ft as p,La as q,vr as r,xe as s,qa as t,ei as u,Qs as v,la as w,pt as x};
//# sourceMappingURL=LCARdSBaseEditor-DTEv-Ma0.js.map
