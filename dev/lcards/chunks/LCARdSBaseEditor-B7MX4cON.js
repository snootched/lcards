var na=Object.defineProperty;var d=(n,e)=>na(n,"name",{value:e,configurable:true});import{i as _,cd as la,A as f,ce as ca,b as r,g as b,l as g,cf as da,cg as B,aC as A,ch as Re,ci as ha,cj as ua,ck as pa,aE as ma,cl as D,cm as Rt,cn as fa,co as ga,ab as z,a9 as M,cp as va,cq as It,t as Ie,cr as Ft,cs as ba,ct as ya,bV as Bt,cu as mt,cv as le,cw as _a,cx as $a,cy as Lt,s as wa,bF as Ut,bI as Vt,cz as Ht,cA as xa}from"./lcards-main-I94FrSAC.js";import{e as Z,s as ka,m as k,C as Ca,r as Sa}from"./lcards-message-CSH8Kz8I.js";import{c as T,y as U,M as Ta,D as Aa,V as Oa,E as te,a as Ea,v as za,h as ja,p as Da,b as Ma,k as Na,d as Pa,e as Ra,f as Ia,s as ft,g as Fa,i as Ba}from"./lcards-yaml-editor-B_8bCrZM.js";import{a as Kt,w as La}from"./lcards-color-picker-GgYTjtih.js";import"./lcards-form-section-Pm0F4eiv.js";var gt;(function(n){n.language="language",n.system="system",n.comma_decimal="comma_decimal",n.decimal_comma="decimal_comma",n.space_comma="space_comma",n.none="none"})(gt||(gt={}));var vt;(function(n){n.language="language",n.system="system",n.am_pm="12",n.twenty_four="24"})(vt||(vt={}));var bt;(function(n){n.local="local",n.server="server"})(bt||(bt={}));var yt;(function(n){n.language="language",n.system="system",n.DMY="DMY",n.MDY="MDY",n.YMD="YMD"})(yt||(yt={}));var _t;(function(n){n.language="language",n.monday="monday",n.tuesday="tuesday",n.wednesday="wednesday",n.thursday="thursday",n.friday="friday",n.saturday="saturday",n.sunday="sunday"})(_t||(_t={}));const E=d((n,e,t,a)=>{a=a||{},t=t??{};const s=new Event(e,{bubbles:a.bubbles===void 0?true:a.bubbles,cancelable:!!a.cancelable,composed:a.composed===void 0?true:a.composed});return s.detail=t,n.dispatchEvent(s),s},"fireEvent");function Ua(n,e){if(!e||!n?.states?.[e])return[];const t=Object.keys(n.states[e].attributes||{}).sort(),a=[];for(const s of t)a.push({value:s,label:s}),s==="brightness"&&a.push({value:"brightness_pct",label:"brightness_pct  (auto 0–100%)"});return a}d(Ua,"getAttributeOptions");const Va={entity:"On the entity",device:"On the entity's device",area:"On the entity's area"},Le=class Le2 extends _{static get properties(){return{hass:{attribute:false},entity:{type:String},_registry:{state:true}}}constructor(){super(),this.hass=null,this.entity="",this._registry=null,this._fetching=false}willUpdate(e){e.has("hass")&&this.hass&&!this._registry&&!this._fetching&&(this._fetching=true,la(this.hass).then(t=>{this._registry=t,this._fetching=false}))}render(){if(!this.entity)return f;const e=ca(this.hass,this.entity);return e.length?r`
            <div class="title">Home Assistant labels</div>
            <ha-chip-set>
                ${e.map(({id:t,from:a})=>{const s=this._registry?.get(t),i=s?.name;return r`
                        <ha-assist-chip
                            .filled=${true}
                            .label=${i&&i!==t?`${i} · ${t}`:t}
                            title=${`${Va[a]}. In rules: ha_label:${t}`}>
                            ${s?.icon?r`<ha-icon slot="icon" .icon=${s.icon}></ha-icon>`:f}
                        </ha-assist-chip>`})}
            </ha-chip-set>
            <div class="hint">Set in Home Assistant. Rules can target them with ha_label:&lt;id&gt;, beside the tags above.</div>
        `:r`<div class="hint">This entity has no labels in Home Assistant.</div>`}static get styles(){return b`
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
        `}};d(Le,"LCARdSHaLabels");let ce=Le;customElements.get("lcards-ha-labels")||customElements.define("lcards-ha-labels",ce);function R(n,e){return n?.format===e?true:Array.isArray(n?.oneOf)?n.oneOf.some(t=>t.format===e):false}d(R,"hasFormat");function I(n,e){return n?.type===e?true:Array.isArray(n?.oneOf)?n.oneOf.some(t=>t.type===e):false}d(I,"isType");function Y(n){return Array.isArray(n?.enum)&&n.enum.length>0?true:Array.isArray(n?.oneOf)?n.oneOf.some(e=>Array.isArray(e.enum)&&e.enum.length>0):false}d(Y,"hasEnum");const Ha=/^(top|bottom|left|right|center|middle)(-(top|bottom|left|right|center|middle))?$/;function Ka(n){if(!Y(n))return false;const e=n.enum;return Array.isArray(e)&&e.every(t=>typeof t=="string"&&Ha.test(t))&&e.some(t=>t.includes("-"))}d(Ka,"isPositionEnum");function $t(n){return Y(n)?n.enum.map(e=>({value:e,label:n["x-enum-labels"]?.[e]||Yt(String(e))})):[]}d($t,"getEnumOptions");function Yt(n){if(!n)return"";let e=n.replace(/([A-Z])/g," $1");return e=e.replace(/[-_]/g," "),e=e.split(" ").map(t=>t.charAt(0).toUpperCase()+t.slice(1).toLowerCase()).join(" ").trim(),e}d(Yt,"formatLabel");function Ya(n,e,t){if(n?.title)return n.title;const a=e.split(".").pop();return Yt(a)}d(Ya,"getEffectiveLabel");const Ue=class Ue2{static renderField(e,t,a={}){if(!e||!t)return r`
                <ha-alert alert-type="error">
                    Form field requires 'editor' and 'path' parameters
                </ha-alert>
            `;const s=e._getSchemaForPath?.(t);if(!s)return r`
                <ha-alert alert-type="warning">
                    No schema found for path: ${t}
                </ha-alert>
            `;if(!Kt(t,(p,v)=>e._getSchemaForPath?.(p,v),p=>e._getConfigValue?.(p)??e._getSchemaForPath?.(p)?.default))return r``;const i=a.value!==void 0?a.value:e._getConfigValue?.(t)??s?.default,o=s?.["x-ui-hints"]||{},l=a.selectorOverride||o.selector||this._getSelectorConfig(s),c=a.label||o.label||Ya(s,t),h=a.helper||o.helper||s?.description||"";if(R(s,"font-family"))return this._renderFontSelector(e,t,i,c,h,a.disabled);if(Ka(s))return this._renderPositionPicker(e,t,i,c,h,a.disabled);if(o.widget==="lcards-color-picker")return this._renderLcardsColorPicker(e,t,i,c,h,a.disabled);if(t==="tags")return this._renderTagsSelector(e,t,i,c,h);const u=this._prepareValueForSelector(i,l);return r`
            <ha-selector
                .hass=${e.hass}
                .selector=${l}
                .value=${u}
                .label=${c}
                .helper=${h}
                .disabled=${a.disabled||false}
                .required=${a.required||false}
                @value-changed=${p=>this._handleChange(p,e,t,l)}>
            </ha-selector>
        `}static _prepareValueForSelector(e,t){if(!t?.choose?.choices)return e;const a=t.choose.choices;if(e==null){const o=Object.keys(a)[0],l=a[o]?.selector;l?.number?e=l.number.min??0:l?.text?e="":e=null}let s=null;typeof e=="number"?s=Object.keys(a).find(o=>a[o]?.selector?.number):typeof e=="string"?((e.startsWith("{theme:")||e.includes("var(--"))&&(s=Object.keys(a).find(o=>(o.includes("theme")||o==="theme_token")&&a[o]?.selector?.text)),!s&&e==="theme"&&(s=Object.keys(a).find(o=>o.includes("theme")||o.includes("binding"))),s||(s=Object.keys(a).find(o=>a[o]?.selector?.text||a[o]?.selector?.select))):typeof e=="object"&&e!==null&&!Array.isArray(e)&&(s=Object.keys(a).find(o=>a[o]?.selector?.object)),s||(s=Object.keys(a)[0]);const i={active_choice:s};return Object.keys(a).forEach(o=>{if(o===s)i[o]=e;else{const l=a[o]?.selector;l?.number?i[o]=l.number.min??0:l?.text?i[o]="":l?.select?i[o]=l.select.options?.[0]?.value??"":i[o]=null}}),g.trace("[FormFieldHelper] Value prepared for choose selector:",{path:"(see render context)",rawValue:e,activeChoice:s,chooseValue:i}),i}static _handleChange(e,t,a,s){if(e.stopPropagation(),!t||!a)return;let i;if(e.target?.tagName==="HA-SWITCH"?i=e.target.checked??e.target.__checked:i=e.detail?.value,s?.object&&!s.object.multiple&&i===""&&(i=void 0),i&&typeof i=="object"&&i.active_choice){const o=i.active_choice,l=i[o];g.trace("[FormFieldHelper] Choose value extracted:",{path:a,rawValue:i,activeChoice:o,extractedValue:l}),i=l}t._setConfigValue?.(a,i)}static _getSelectorConfig(e){if(!e)return{text:{}};const t=e["x-ui-hints"];return t?.selector?t.selector:Array.isArray(e.oneOf)&&e.oneOf.length>0?this._generateChooseSelectorForOneOf(e):this._autoGenerateSelector(e)}static _autoGenerateSelector(e){return e?I(e,"number")||I(e,"integer")?{number:{mode:e.maximum&&e.maximum<=100?"slider":"box",min:e.minimum,max:e.maximum,step:e.type==="integer"?1:e.multipleOf||.1}}:I(e,"boolean")?{boolean:{}}:I(e,"string")?R(e,"entity")?{entity:{}}:R(e,"icon")?{icon:{}}:R(e,"color")?{ui_color:{}}:R(e,"action")?{ui_action:{}}:Y(e)?{select:{mode:"dropdown",options:$t(e)}}:{text:{}}:I(e,"object")?{object:{}}:Y(e)?{select:{mode:"dropdown",options:$t(e)}}:{text:{}}:{text:{}}}static _generateChooseSelectorForOneOf(e){const t={};return e.oneOf.forEach((a,s)=>{const i=this._getLabelForOneOfBranch(a),o=this._autoGenerateSelector(a),l=i.toLowerCase().replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,"")||`option_${s}`;t[l]={selector:o}}),{choose:{choices:t}}}static _getLabelForOneOfBranch(e){if(e.title)return e.title;if(e.type==="number"||e.type==="integer")return"Number";if(e.type==="string")return e.pattern?.includes("theme:")||e.pattern?.includes("\\{theme:")?"Theme Token":e.enum?.includes("theme")?"Theme Binding":"Text";if(e.type==="object"){const t=e.properties||{};return t.top&&t.right&&t.bottom&&t.left?"Per Side":t.default&&t.active?"By State":t.top_left||t.top_right?"Per Corner":"Advanced"}return e.type==="boolean"?"Toggle":"Option"}static _renderFontSelector(e,t,a,s,i,o){return r`
            <lcards-font-selector
                .hass=${e.hass}
                .value=${a||"Antonio"}
                .label=${s}
                .helper=${i}
                .disabled=${o||false}
                .showPreview=${true}
                @value-changed=${l=>this._handleChange(l,e,t)}>
            </lcards-font-selector>
        `}static _renderLcardsColorPicker(e,t,a,s,i,o){return r`
            <div class="param-full">
                ${s?r`<label class="field-label">${s}</label>`:""}
                <lcards-color-picker
                    .hass=${e.hass}
                    .value=${a??""}
                    .disabled=${o||false}
                    @value-changed=${l=>this._handleChange(l,e,t)}>
                </lcards-color-picker>
                ${i?r`<div class="field-helper">${i}</div>`:""}
            </div>
        `}static _renderPositionPicker(e,t,a,s,i,o){return r`
            <lcards-position-picker
                .value=${a}
                .label=${s}
                .helper=${i}
                .disabled=${o||false}
                @value-changed=${l=>this._handleChange(l,e,t)}>
            </lcards-position-picker>
        `}static _renderTagsSelector(e,t,a,s,i){const c=(window.lcards?.core?.systemsManager?.getAllTags()||[]).map(h=>({value:h,label:h}));return r`
            <ha-selector
                .hass=${e.hass}
                .selector=${{select:{mode:"list",multiple:true,custom_value:true,options:c}}}
                .value=${a||[]}
                .label=${s}
                .helper=${i}
                @value-changed=${h=>this._handleChange(h,e,t)}>
            </ha-selector>
            <lcards-ha-labels .hass=${e.hass} .entity=${e.config?.entity||""}></lcards-ha-labels>
        `}};d(Ue,"LCARdSFormFieldHelper");let S=Ue;const Ve=class Ve2 extends _{static get properties(){return{editor:{type:Object},hass:{type:Object},events:{type:Array},_audioAssets:{type:Array,state:true}}}constructor(){super(),this.editor,this.hass=void 0,this.events=["card_tap","card_hold","card_double_tap","card_hover","card_denied"],this._audioAssets=[]}connectedCallback(){super.connectedCallback(),this._loadAssets()}_loadAssets(){const e=window.lcards?.core?.assetManager;if(e)try{const t=e.getRegistry("audio");this._audioAssets=Array.from(t.assets.entries()).map(([a,s])=>({key:a,description:s.metadata?.description||a,pack:s.metadata?.pack||"unknown"}))}catch{this._audioAssets=[]}}get _sounds(){return this.editor?.config?.sounds??{}}_isMasterEnabled(){return this._sounds.enabled!==false}_overrideValueFor(e){const t=this._sounds;return e in t?t[e]===null?"__mute__":t[e]:"__scheme__"}_updateSounds(e){if(!this.editor)return;const t={...this._sounds,...e};t.enabled===true&&delete t.enabled;for(const[a,s]of Object.entries(t))s==="__scheme__"&&delete t[a];this._commitSounds(t)}_setMasterEnabled(e){if(e){const{enabled:t,...a}=this._sounds;this._commitSounds(a)}else this._updateSounds({enabled:false})}_setOverride(e,t){if(t==="__scheme__"){const a={...this._sounds};delete a[e],a.enabled===true&&delete a.enabled,this._commitSounds(a)}else t==="__mute__"?this._updateSounds({[e]:null}):this._updateSounds({[e]:t})}_clearAllOverrides(){const e={};this._sounds.enabled===false&&(e.enabled=false),this._commitSounds(e)}_commitSounds(e){if(!this.editor)return;const t={...this.editor.config};Object.keys(e).length===0?delete t.sounds:t.sounds=e,this.editor.config=t,E(this.editor,"config-changed",{config:t}),this.requestUpdate()}_previewAsset(e){!e||e==="__scheme__"||e==="__mute__"||window.lcards?.core?.soundManager?.preview(e)}_previewEvent(e){window.lcards?.core?.soundManager?.previewEvent(e)}render(){const e=this._sounds,t=this._isMasterEnabled(),a=this.hass?.states?.["input_boolean.lcards_sound_enabled"]?.state==="on",s=Object.keys(e).filter(i=>i!=="enabled").length;return r`
      <div class="tab-body">

        <!-- Informational banner when global sounds are disabled -->
        ${a?"":r`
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

          ${this._audioAssets.length===0?r`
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
                ${this.events.filter(i=>window.lcards?.core?.soundManager?.eventCategoryOn?.(i)!==false).map(i=>{const o=da[i]||i,l=this._overrideValueFor(i);return r`
                    <tr class="${l!=="__scheme__"?"has-override":""}">
                      <td class="event-label">${o}</td>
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
                        ${l!=="__mute__"?r`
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

          ${s>0?r`
            <ha-button @click=${()=>this._clearAllOverrides()} style="margin-top:8px">
              <ha-icon slot="start" icon="mdi:close-circle-outline"></ha-icon>
              Clear all overrides
            </ha-button>
          `:""}

        </lcards-form-section>

      </div>
    `}static get styles(){return[Z,b`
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
      `,ka]}};d(Ve,"LCARdSCardSoundTab");let de=Ve;customElements.get("lcards-card-sound-tab")||customElements.define("lcards-card-sound-tab",de);const qa=b`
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
`,He=class He2 extends _{static get properties(){return{zones:{type:Object},_expandedIndex:{type:Number,state:true}}}constructor(){super(),this.zones={},this._expandedIndex=null,g.debug("[ZoneListEditor] Initialized")}static get styles(){return[qa,b`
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
            `]}_toArray(){return!this.zones||typeof this.zones!="object"?[]:Object.entries(this.zones).map(([e,t])=>({name:e,...t||{}}))}_toConfig(e){const t={};for(const{name:a,...s}of e)a&&(t[a]=s);return t}_emit(e){this.dispatchEvent(new CustomEvent("zones-changed",{detail:{value:this._toConfig(e)},bubbles:true,composed:true}))}_isPercent(e){return e.x_percent!=null||e.y_percent!=null||e.width_percent!=null||e.height_percent!=null}_subtitle(e){if(this._isPercent(e)){const o=e.x_percent??"?",l=e.y_percent??"?",c=e.width_percent??"?",h=e.height_percent??"?";return`x:${o}% y:${l}% w:${c}% h:${h}%`}const t=e.x??"?",a=e.y??"?",s=e.width??"?",i=e.height??"?";return`x:${t}px y:${a}px w:${s}px h:${i}px`}_addZone(){const e=this._toArray();let t=e.length+1;for(;e.some(a=>a.name===`zone_${t}`);)t++;e.push({name:`zone_${t}`,x:0,y:0,width:100,height:50}),this._expandedIndex=e.length-1,this._emit(e)}_deleteZone(e,t){e.stopPropagation();const a=this._toArray();a.splice(t,1),this._expandedIndex>=a.length&&(this._expandedIndex=null),this._emit(a)}_moveZone(e,t,a){e.stopPropagation();const s=this._toArray(),i=t+a;i<0||i>=s.length||([s[t],s[i]]=[s[i],s[t]],this._expandedIndex=i,this._emit(s))}_updateField(e,t,a){const s=this._toArray();s[e]={...s[e],[t]:a},this._emit(s)}_rename(e,t){const a=this._toArray();a[e]={...a[e],name:t},this._emit(a)}_toggleUnits(e,t){const a=this._toArray(),s=a[e];t?a[e]={name:s.name,x_percent:s.x_percent??(s.x!=null?parseFloat((s.x/5).toFixed(1)):0),y_percent:s.y_percent??(s.y!=null?parseFloat((s.y/5).toFixed(1)):0),width_percent:s.width_percent??(s.width!=null?parseFloat((s.width/5).toFixed(1)):50),height_percent:s.height_percent??(s.height!=null?parseFloat((s.height/5).toFixed(1)):100)}:a[e]={name:s.name,x:s.x??(s.x_percent!=null?Math.round(s.x_percent*5):0),y:s.y??(s.y_percent!=null?Math.round(s.y_percent*5):0),width:s.width??(s.width_percent!=null?Math.round(s.width_percent*5):100),height:s.height??(s.height_percent!=null?Math.round(s.height_percent*5):50)},this._emit(a)}render(){const e=this._toArray();return r`
            <div class="zone-editor">

                <ha-button class="add-button" @click=${this._addZone}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Zone
                </ha-button>

                ${e.length===0?this._renderEmptyState():r`
                    <div class="editor-list">
                        ${e.map((t,a)=>this._renderItem(t,a,e.length))}
                    </div>
                `}

            </div>
        `}_renderEmptyState(){return r`
            <div class="empty-state">
                <div class="empty-state-title">No custom zones defined</div>
                <div class="empty-state-desc">
                    Custom zones let you define named rectangular areas that text fields
                    can target via <code>zone:</code>. They can override auto-calculated
                    card zones (e.g. <code>body</code>) or add entirely new ones.
                </div>
            </div>
        `}_renderItem(e,t,a){const s=this._expandedIndex===t,i=this._isPercent(e);return r`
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
                            @click=${o=>this._moveZone(o,t,-1)}>
                            <ha-icon icon="mdi:arrow-up"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            .label=${"Move Down"}
                            .disabled=${t===a-1}
                            @click=${o=>this._moveZone(o,t,1)}>
                            <ha-icon icon="mdi:arrow-down"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            .label=${"Delete"}
                            @click=${o=>this._deleteZone(o,t)}>
                            <ha-icon icon="mdi:delete"></ha-icon>
                        </ha-icon-button>
                    </div>

                    <ha-icon
                        class="expand-icon ${s?"expanded":""}"
                        icon="mdi:chevron-down">
                    </ha-icon>

                </div>

                ${s?this._renderItemContent(e,t,i):f}

            </div>
        `}_renderItemContent(e,t,a){return r`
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
                ${a?f:r`
                    <div class="dim-grid">
                        <ha-selector
                            .selector=${{number:{min:0,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e.x??0}
                            .label=${"X  (left edge)"}
                            @value-changed=${s=>this._updateField(t,"x",s.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .selector=${{number:{min:0,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e.y??0}
                            .label=${"Y  (top edge)"}
                            @value-changed=${s=>this._updateField(t,"y",s.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .selector=${{number:{min:0,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e.width??100}
                            .label=${"Width"}
                            @value-changed=${s=>this._updateField(t,"width",s.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .selector=${{number:{min:0,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e.height??50}
                            .label=${"Height"}
                            @value-changed=${s=>this._updateField(t,"height",s.detail.value)}>
                        </ha-selector>
                    </div>
                `}

                <!-- Dimension inputs — percent mode -->
                ${a?r`
                    <div class="dim-grid">
                        <ha-selector
                            .selector=${{number:{min:0,max:100,step:.1,mode:"box",unit_of_measurement:"%"}}}
                            .value=${e.x_percent??0}
                            .label=${"X  (left edge)"}
                            @value-changed=${s=>this._updateField(t,"x_percent",s.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .selector=${{number:{min:0,max:100,step:.1,mode:"box",unit_of_measurement:"%"}}}
                            .value=${e.y_percent??0}
                            .label=${"Y  (top edge)"}
                            @value-changed=${s=>this._updateField(t,"y_percent",s.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .selector=${{number:{min:0,max:100,step:.1,mode:"box",unit_of_measurement:"%"}}}
                            .value=${e.width_percent??50}
                            .label=${"Width"}
                            @value-changed=${s=>this._updateField(t,"width_percent",s.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .selector=${{number:{min:0,max:100,step:.1,mode:"box",unit_of_measurement:"%"}}}
                            .value=${e.height_percent??100}
                            .label=${"Height"}
                            @value-changed=${s=>this._updateField(t,"height_percent",s.detail.value)}>
                        </ha-selector>
                    </div>
                `:f}

                <div class="help-text">
                    Reference this zone in any text field with <code>zone: ${e.name||"zone_name"}</code>.
                    Percent values are resolved against the card's rendered pixel size at runtime.
                    You can also mix units per axis (e.g. <code>x: 10</code> with <code>height_percent: 100</code>).
                </div>

            </div>
        `}};d(He,"LCARdSZoneListEditor");let he=He;customElements.get("lcards-zone-list-editor")||customElements.define("lcards-zone-list-editor",he);const V=b`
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
`;function H({icon:n,title:e,description:t,stats:a=[],actions:s}){return r`
    <div class="launcher">
      <div class="launcher-head">
        <ha-icon icon=${n}></ha-icon>
        <h3>${e}</h3>
      </div>
      <p class="launcher-desc">${t}</p>
      ${a.length?r`
        <div class="launcher-stats">
          ${a.map(i=>r`<span><strong>${i.value}</strong> ${i.label}</span>`)}
        </div>
      `:f}
      <div class="launcher-actions">
        ${s.map((i,o)=>r`
          <ha-button variant="brand" appearance=${o===0?"accent":"outlined"} @click=${i.onClick}>
            <ha-icon icon=${i.icon} slot="start"></ha-icon>
            ${i.label}
          </ha-button>
        `)}
      </div>
    </div>
  `}d(H,"renderLauncher");const Wa=Re;function Ja(n){return[...n?.resolution_chain??[]].reverse().find(a=>a.step==="value")?.value??n?.resolved_value}d(Ja,"tokenValue");function Ga(n){return Object.entries(n?.theme_tokens??{}).map(([e,t])=>({path:e,value:Ja(t),fields:t.used_by_fields??[],overridden:(t.resolution_chain??[]).some(a=>a.step==="override")})).sort((e,t)=>e.path.localeCompare(t.path))}d(Ga,"cardTokens");const Ke=class Ke2 extends _{static get properties(){return{config:{type:Object},hass:{type:Object},_provenance:{type:Object,state:true},_cardFound:{type:Boolean,state:true}}}constructor(){super(),this.config=void 0,this.hass=void 0,this._provenance=null,this._cardFound=false,this._card=null,this._unsubscribe=null}static get styles(){return[k,V,b`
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
        `]}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribe?.(),this._unsubscribe=null,this._card=null}updated(e){e.has("config")&&this._load()}_load(){let e=null;try{e=this.config?window.lcards?.findCardByConfig?.(this.config):null}catch(t){g.debug("[CardThemeTab] No card for this config",{error:t?.message})}typeof e?.getProvenance!="function"&&(e=null),e!==this._card&&(this._unsubscribe?.(),this._unsubscribe=e?.subscribeProvenance?.(()=>this._read())??null,this._card=e),this._read()}_read(){this._cardFound=!!this._card,this._provenance=this._card?this._card.getProvenance():null}_openPanel(e){window.open(`${Ca}?tab=${e}`,"_blank","noopener")}render(){const e=Ga(this._provenance),t=e.filter(s=>s.overridden).length,a=window.lcards?.core?.themeManager?.getActiveTheme?.();return r`
            ${H({icon:"mdi:palette",title:"Theme",description:"The theme tokens this card uses and their values here. Browse every token, the alert mode lab and theme packs in the LCARdS panel.",stats:[...a?.name?[{value:a.name,label:"theme"}]:[],{value:e.length,label:e.length===1?"token on this card":"tokens on this card"},...t?[{value:t,label:"overridden"}]:[]],actions:[{label:"Open Theme Studio",icon:"mdi:palette-swatch",onClick:d(()=>this._openPanel("theme"),"onClick")},{label:"Pack Explorer",icon:"mdi:package-variant",onClick:d(()=>this._openPanel("packs"),"onClick")}]})}
            ${this._cardFound?e.length?r`<div class="tokens">${e.map(s=>this._renderToken(s))}</div>`:r`<p class="hint empty">This card uses no theme tokens.</p>`:r`<p class="hint empty">No rendered card for this config yet: the tokens come from the card editor's preview.</p>`}
        `}_renderToken(e){const t=`theme:${e.path}`;return r`
            <div class="token" data-path=${e.path}>
                ${Wa(e.value)?r`<span class="swatch" style=${B({background:e.value})}></span>`:r`<span class="swatch none"><ha-icon icon="mdi:palette-outline"></ha-icon></span>`}
                <div class="main">
                    <span class="path">${t}</span>
                    <span class="sub"><code>${e.value===void 0?"-":String(e.value)}</code>${e.fields.length?r` · ${e.fields.join(", ")}`:f}</span>
                </div>
                ${e.overridden?r`<span class="chip" title="Changed by a theme override">override</span>`:f}
                <ha-icon-button .label=${"Copy token"} title="Copy token" @click=${()=>A(t)}>
                    <ha-icon icon="mdi:content-copy"></ha-icon>
                </ha-icon-button>
            </div>
        `}};d(Ke,"LCARdSCardThemeTab");let ue=Ke;customElements.get("lcards-card-theme-tab")||customElements.define("lcards-card-theme-tab",ue);const Ye=class Ye2 extends _{static get properties(){return{columns:{type:Number},gap:{type:String}}}constructor(){super(),this.columns=2,this.gap="12px"}static get styles(){return b`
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
        `}render(){const e=Array(this.columns).fill("1fr").join(" ");return r`
            <div class="grid-layout" style="
                --grid-gap: ${this.gap};
                --grid-columns: ${e};
            ">
                <slot></slot>
            </div>
        `}};d(Ye,"LCARdSGridLayout");let pe=Ye;customElements.get("lcards-grid-layout")||customElements.define("lcards-grid-layout",pe);const qe=class qe2 extends _{static get properties(){return{editor:{type:Object},path:{type:String},properties:{type:Array},controlType:{type:String},controlConfig:{type:Object},columns:{type:Number},gap:{type:String},disabled:{type:Boolean}}}constructor(){super(),this.editor=null,this.path="",this.properties=[],this.controlType="number",this.controlConfig={},this.columns=2,this.gap="8px",this.disabled=false}static get styles(){return b`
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
        `}render(){return this.querySelector("[slot]")||this.children.length>0?this._renderSlottedMode():this._renderAutoGeneratedMode()}_renderAutoGeneratedMode(){return!this.editor||!this.path||!this.properties.length?r`
                <ha-alert alert-type="error">
                    Object editor requires 'editor', 'path', and 'properties'
                </ha-alert>
            `:r`
            <div
                class="object-editor cols-${this.columns}"
                style="--grid-gap: ${this.gap}">
                ${this.properties.map(e=>this._renderProperty(e))}
            </div>
        `}_renderSlottedMode(){return r`
            <div
                class="object-editor cols-${this.columns}"
                style="--grid-gap: ${this.gap}">
                <slot></slot>
            </div>
        `}_renderProperty(e){const t=`${this.path}.${e}`,a=this._formatPropertyLabel(e),s=this.editor._getConfigValue(t);return r`
            <div class="property-field">
                <div class="property-label">${a}</div>
                <div class="property-control">
                    ${this._renderControl(t,s)}
                </div>
            </div>
        `}_renderControl(e,t){switch(this.controlType){case"number":return this._renderNumberControl(e,t);case"text":return this._renderTextControl(e,t);case"boolean":return this._renderBooleanControl(e,t);case"select":return this._renderSelectControl(e,t);default:return this._renderTextControl(e,t)}}_renderNumberControl(e,t){const a={mode:"box",...this.controlConfig};return r`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{number:a}}
                .value=${t??a.min??0}
                .disabled=${this.disabled}
                @value-changed=${s=>this._handleValueChange(e,s)}>
            </ha-selector>
        `}_renderTextControl(e,t){return r`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{text:this.controlConfig}}
                .value=${t||""}
                .disabled=${this.disabled}
                @value-changed=${a=>this._handleValueChange(e,a)}>
            </ha-selector>
        `}_renderBooleanControl(e,t){return r`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{boolean:{}}}
                .value=${t??false}
                .disabled=${this.disabled}
                @value-changed=${a=>this._handleValueChange(e,a)}>
            </ha-selector>
        `}_renderSelectControl(e,t){const a={mode:"dropdown",...this.controlConfig};return r`
            <ha-selector
                .hass=${this.editor?.hass}
                .selector=${{select:a}}
                .value=${t||""}
                .disabled=${this.disabled}
                @value-changed=${s=>this._handleValueChange(e,s)}>
            </ha-selector>
        `}_handleValueChange(e,t){if(this.disabled)return;const a=t.detail.value;this.editor._setConfigValue(e,a),this.dispatchEvent(new CustomEvent("property-changed",{detail:{path:e,value:a},bubbles:true,composed:true}))}_formatPropertyLabel(e){return e.split(/[-_]/).map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" ")}};d(qe,"LCARdSObjectEditor");let me=qe;customElements.get("lcards-object-editor")||customElements.define("lcards-object-editor",me);/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const L=d((n,e)=>{const t=n._$AN;if(t===void 0)return false;for(const a of t)a._$AO?.(e,false),L(a,e);return true},"s"),q=d(n=>{let e,t;do{if((e=n._$AM)===void 0)break;t=e._$AN,t.delete(n),n=e}while(t?.size===0)},"o$1"),qt=d(n=>{for(let e;e=n._$AM;n=e){let t=e._$AN;if(t===void 0)e._$AN=t=new Set;else if(t.has(n))break;t.add(n),Qa(e)}},"r");function Za(n){this._$AN!==void 0?(q(this),this._$AM=n,qt(this)):this._$AM=n}d(Za,"h$1");function Xa(n,e=false,t=0){const a=this._$AH,s=this._$AN;if(s!==void 0&&s.size!==0)if(e)if(Array.isArray(a))for(let i=t;i<a.length;i++)L(a[i],false),q(a[i]);else a!=null&&(L(a,false),q(a));else L(this,n)}d(Xa,"n$1");const Qa=d(n=>{n.type==pa.CHILD&&(n._$AP??=Xa,n._$AQ??=Za)},"c"),We=class We2 extends ha{constructor(){super(...arguments),this._$AN=void 0}_$AT(e,t,a){super._$AT(e,t,a),qt(this),this.isConnected=e._$AU}_$AO(e,t=true){e!==this.isConnected&&(this.isConnected=e,e?this.reconnected?.():this.disconnected?.()),t&&(L(this,e),q(this))}setValue(e){if(ua(this._$Ct))this._$Ct._$AI(e,this);else{const t=[...this._$Ct._$AH];t[this._$Ci]=e,this._$Ct._$AI(t,this,0)}}disconnected(){}reconnected(){}};d(We,"f");let fe=We;/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const es=d(()=>new ge,"e"),Je=class Je2{};d(Je,"h");let ge=Je;const ae=new WeakMap,ts=ma(class extends fe{render(n){return f}update(n,[e]){const t=e!==this.G;return t&&this.rt(void 0),(t||this.lt!==this.ct)&&(this.G=e,this.ht=n.options?.host,this.rt(this.ct=n.element)),f}rt(n){if(this.G!==void 0)if(this.isConnected||(n=void 0),typeof this.G=="function"){const e=this.ht??globalThis;let t=ae.get(e);t===void 0&&(t=new WeakMap,ae.set(e,t)),t.get(this.G)!==void 0&&this.G.call(this.ht,void 0),t.set(this.G,n),n!==void 0&&this.G.call(this.ht,n)}else this.G.value=n}get lt(){return typeof this.G=="function"?ae.get(this.ht??globalThis)?.get(this.G):this.G?.value}disconnected(){this.lt===this.ct&&this.rt(void 0)}reconnected(){this.rt(this.ct)}}),Wt=b`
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
`,Ge=class Ge2 extends _{static get properties(){return{editor:{type:Object},config:{type:Object},hass:{type:Object},_expandedSources:{state:true}}}constructor(){super(),this.config,this._expandedSources=new Set}static get styles(){return[k,Wt,b`
      :host {
        display: block;
      }
    `]}render(){const e=this.config?.data_sources||{},t=Object.keys(e);return t.length===0?r`
        <div class="empty-state">
          <ha-icon icon="mdi:database-off-outline"></ha-icon>
          <p>This card has no data sources.</p>
          <p class="hint">Add one, or write them on the YAML tab.</p>
        </div>
      `:r`
      <div class="datasources-list">
        ${t.map(a=>this._renderDataSource(a,e[a]))}
      </div>
    `}_renderDataSource(e,t){const a=this._expandedSources.has(e);return r`
      <lcards-form-section
        header="${e}"
        secondary="${t.entity||"No entity"}"
        icon="mdi:database"
        ?expanded=${a}
        ?outlined=${true}
        headerLevel="4"
        @expanded-changed=${s=>this._toggleExpanded(e,s)}>

        ${a?r`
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

            ${t.attribute?r`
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
            ${t.processing?r`
              <div class="info-row">
                <span class="label">Processors</span>
                <span class="value">${Object.keys(t.processing).length}</span>
              </div>
            `:""}

            <!-- History preload (on by default) -->
            <div class="info-row">
              <span class="label">History</span>
              <span class="value">${D(t).enabled?`last ${D(t).hours} h preloaded`:"not preloaded"}</span>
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
    `}_toggleExpanded(e,t){t.detail.expanded?this._expandedSources.add(e):this._expandedSources.delete(e),this.requestUpdate()}_handleInspect(e){this.dispatchEvent(new CustomEvent("inspect-source",{detail:{sourceName:e},bubbles:true,composed:true}))}_handleEdit(e,t){this.dispatchEvent(new CustomEvent("edit-datasource",{detail:{name:e,config:t},bubbles:true,composed:true}))}_handleDelete(e){this.dispatchEvent(new CustomEvent("delete-datasource",{detail:{name:e},bubbles:true,composed:true}))}};d(Ge,"LCARdSCardDataSourcesList");let ve=Ge;customElements.get("lcards-card-datasources-list")||customElements.define("lcards-card-datasources-list",ve);const Ze=class Ze2 extends _{static get properties(){return{hass:{type:Object},_stats:{type:Object,state:true}}}constructor(){super(),this._stats=null,this._refreshInterval=null}static get styles(){return[k,Wt,b`
      :host {
        display: block;
      }

      .intro {
        margin: var(--ha-space-3) 0;
      }
    `]}connectedCallback(){super.connectedCallback(),this._refreshStats(),this._refreshInterval=setInterval(()=>this._refreshStats(),5e3)}disconnectedCallback(){this._refreshInterval&&clearInterval(this._refreshInterval),super.disconnectedCallback()}_refreshStats(){const e=window.lcards?.core?.dataSourceManager;if(!e){this._stats=null;return}try{this._stats=e.getStats(),this.requestUpdate()}catch(t){g.error("❌ [GlobalDataSourcesPanel] Error fetching stats:",t)}}render(){if(!this._stats)return r`
        <lcards-message type="warning"
          message="The data source manager isn't running yet: it starts with the first LCARdS card on the page.">
        </lcards-message>
      `;const e=Object.entries(this._stats.sources||{});return e.length===0?r`
        <div class="empty-state">
          <ha-icon icon="mdi:database-off-outline"></ha-icon>
          <p>No data sources are running on this page.</p>
          <p class="hint">They appear here when cards create them.</p>
        </div>
      `:r`
      <p class="hint intro">Every data source running on this page, shared by all its cards. Read-only; updates every few seconds.</p>
      <div class="datasources-list">
        ${e.map(([t,a])=>this._renderGlobalSource(t,a))}
      </div>
    `}_renderGlobalSource(e,t){const a=t.autoCreated||false,s=t.usedByCards||[],i=t.buffer?.size||0,o=t.processors?.size||0;return r`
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
          ${o>0?r`
            <div class="info-row">
              <span class="label">Processors</span>
              <span class="value">${o}</span>
            </div>
          `:""}
          <div class="info-row">
            <span class="label">Buffer</span>
            <span class="value">${i} points</span>
          </div>
          <div class="info-row">
            <span class="label">Used by</span>
            ${s.length?r`<span class="chips">${s.map(l=>r`<span class="chip">${l}</span>`)}</span>`:r`<span class="value">no cards</span>`}
          </div>
          ${t.sourceCard?r`
            <div class="info-row">
              <span class="label">Defined in</span>
              <span class="value">${t.sourceCard}</span>
            </div>
          `:""}
          ${t.lastUpdate?r`
            <div class="info-row">
              <span class="label">Last update</span>
              <span class="value">${this._formatTimestamp(t.lastUpdate)}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>
    `}_formatTimestamp(e){const t=Math.floor((Date.now()-e)/1e3);if(t<60)return`${t}s ago`;const a=Math.floor(t/60);return a<60?`${a}m ago`:`${Math.floor(a/60)}h ago`}};d(Ze,"LCARdSGlobalDataSourcesPanel");let be=Ze;customElements.get("lcards-global-datasources-panel")||customElements.define("lcards-global-datasources-panel",be);const X=b`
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
`,as=new Set(["oldest","newest","window","t","duration_human","in_condition"]),wt=5;function ss(n,e){if(typeof e=="number")return Number.isFinite(e)?[[n,e]]:[];const t=Array.isArray(e)?e[e.length-1]:e;return!t||typeof t!="object"?[]:"duration_ms"in t?[[`${n} (min)`,t.duration_ms/6e4]]:Object.entries(t).filter(([a,s])=>!as.has(a)&&typeof s=="number"&&Number.isFinite(s)).map(([a,s])=>[`${n}.${a}`,s])}d(ss,"numericFields");function is(n){const e=d(a=>Number.isInteger(a)?String(a):Number(a.toPrecision(6)).toString(),"num");if(n==null)return"-";if(typeof n=="number")return Number.isFinite(n)?e(n):String(n);const t=Array.isArray(n)?n[n.length-1]:n;return t&&typeof t=="object"?Object.entries(t).filter(([a])=>!["oldest","newest","t"].includes(a)).map(([a,s])=>`${a}: ${typeof s=="number"?e(s):s}`).join(" · "):String(t)}d(is,"formatResult");const xt=d(n=>n.reduce((e,t)=>Math.max(e,Math.abs(t.v)),0),"magnitude");function Jt(n,e,{entityState:t=null}={}){const a=[],s=n?.processing,i=(e??[]).filter(y=>Number.isFinite(y?.v)&&Number.isFinite(y?.t)),l={order:[],series:[{name:"raw",points:i,axis:0,raw:true}],latest:[],errors:a};if(s!==void 0&&(s===null||typeof s!="object"||Array.isArray(s)))return a.push("processing must be a map of processor names to processors."),l;for(const[y,$]of Object.entries(s??{}))!$||typeof $!="object"?a.push(`${y}: a processor needs a type, e.g. type: smooth.`):$.from!==void 0&&$.type!=="convert_unit"&&a.push(`${y}: "from" is not a chaining key (it is convert_unit's unit). Use input_source: <processor>.`);if(a.length)return l;const{capacity:c}=Rt(n),h=new fa(c),u={cfg:{entity:n?.entity},hass:{states:n?.entity&&t?{[n.entity]:t}:{}}},p=new ga(u,s??{});try{p.initialize(s??{},h)}catch(y){return a.push(y.message),l}const v=p._executionOrder??[],m=new Set,x=new Map,w=[{name:"raw",points:i,axis:0,raw:true}];for(const y of i){h.push(y.t,y.v);const $=p.process(y.v,y.t,h);for(const O of v){$[O]!==null&&$[O]!==void 0&&m.add(O);for(const[N,ee]of ss(O,$[O])){let P=x.get(N);P||(P={name:N,points:[],axis:0},x.set(N,P),w.push(P)),P.points.push({t:y.t,v:ee})}}}const Q=xt(i);for(const y of w.slice(1)){const $=xt(y.points);Q>0&&$>0&&($/Q>wt||Q/$>wt)&&(y.axis=1)}const ra=p.getStats().processorStats;for(const{key:y,stats:$}of ra)$?.errors&&a.push(`${y}: ${$.errors} of ${$.executions+$.errors} samples failed (see the browser console).`);if(i.length)for(const y of v)m.has(y)||a.push(`${y}: produced no values (check its settings).`);const oa=v.map(y=>{const $=p.getProcessor(y),O=$?.getDependency()??null,N=($?.getDependencies?.()??[]).filter(ee=>ee!==O);return{key:y,type:$?.type??"",input:[O??"raw",...N].join(" + "),value:is(p.processorResults.get(y))}});return{order:v,series:w,latest:oa,errors:a}}d(Jt,"runProcessorPreview");const rs=z(M.processors),Gt=[{type:"smooth",label:"Smooth",description:"Reduce noise: exponential, moving average or gaussian",defaults:{method:"exponential",alpha:.3}},{type:"scale",label:"Scale",description:"Map an input range to an output range (optionally curved)",defaults:{input_range:[0,100],output_range:[0,1]}},{type:"convert_unit",label:"Convert unit",description:"Unit conversion, e.g. °C to °F or W to kW",defaults:{from:"c",to:"f"}},{type:"round",label:"Round",description:"Round to a number of decimals (round, floor or ceil)",defaults:{precision:1}},{type:"clamp",label:"Clamp",description:"Keep the value within a minimum and maximum",defaults:{min:0,max:100}},{type:"delta",label:"Delta",description:"Change since the previous value",defaults:{}},{type:"rate",label:"Rate",description:"Rate of change per second, minute or hour",defaults:{unit:"per_hour"}},{type:"statistics",label:"Statistics",description:"Min, max, mean and more over a time window",defaults:{window:"1h",stats:["min","max","mean"]}},{type:"trend",label:"Trend",description:"Increasing, decreasing or stable (a word, not charted)",defaults:{samples:5,threshold:.01}},{type:"threshold",label:"Threshold",description:"Two outputs (1/0 by default) either side of a threshold",defaults:{threshold:0,hysteresis:0}},{type:"duration",label:"Duration",description:"Time spent while a condition holds",defaults:{condition:"> 0"}},{type:"expression",label:"Expression",description:"A JavaScript expression of value, sources and Math",defaults:{expression:"value"}}],K=d(n=>Gt.find(e=>e.type===n),"processorType"),os=d(n=>`${rs}#${String(n).replace(/_/g,"-")}`,"processorDocsUrl"),Zt=[{label:"Temperature",units:[["c","°C"],["f","°F"],["k","K"]]},{label:"Power",units:[["w","W"],["kw","kW"],["mw","MW"],["gw","GW"]]},{label:"Energy",units:[["wh","Wh"],["kwh","kWh"],["mwh","MWh"],["j","J"]]},{label:"Distance",units:[["mm","mm"],["cm","cm"],["m","m"],["km","km"],["in","in"],["ft","ft"],["yd","yd"],["mi","mi"]]},{label:"Speed",units:[["ms","m/s"],["kmh","km/h"],["mph","mph"],["knot","kn"]]},{label:"Pressure",units:[["hpa","hPa"],["bar","bar"],["psi","psi"],["mmhg","mmHg"],["inhg","inHg"]]},{label:"Data",units:[["b","B"],["kb","kB"],["mb","MB"],["gb","GB"],["tb","TB"]]},{label:"Volume",units:[["ml","mL"],["l","L"],["gal","gal"]]},{label:"Mass",units:[["g","g"],["kg","kg"],["lb","lb"],["oz","oz"]]},{label:"Light",units:[["brightness","brightness (0-255)"],["percent","percent (0-100)"]]}];function kt(n=null){return Zt.flatMap(e=>e.units.filter(([t])=>!n||n.includes(t)).map(([t,a])=>({value:t,label:`${e.label}: ${a}`})))}d(kt,"unitOptions");function Ct(n){return Zt.flatMap(e=>e.units.map(([t])=>t)).filter(e=>{if(e===n)return false;try{return new va({key:"check",type:"convert_unit",from:n,to:e}),true}catch{return false}})}d(Ct,"unitTargets");function ns(n,e,t){if(!n?.[e]||!t||t===e||n[t])return n;const a={};for(const[s,i]of Object.entries(n)){const o={...i};o.input_source===e&&(o.input_source=t),Array.isArray(o.sources)&&(o.sources=o.sources.map(l=>l===e?t:l)),a[s===e?t:s]=o}return a}d(ns,"renameProcessor");function St(n,e){const t=String(e||"processor").toLowerCase().replace(/[^a-z0-9_]/g,"_");if(!n?.[t])return t;let a=2;for(;n[`${t}_${a}`];)a++;return`${t}_${a}`}d(St,"uniqueProcessorKey");const Xt=/^[a-z_][a-z0-9_]*$/,ls=It.additionalProperties.properties.processing.additionalProperties,se="__raw__",cs=[["min","Minimum"],["max","Maximum"],["mean","Mean"],["median","Median"],["std_dev","Standard deviation"],["q1","Q1 (25th percentile)"],["q3","Q3 (75th percentile)"],["range","Range (max - min)"],["count","Count"],["sum","Sum"]],Xe=class Xe2 extends _{static get properties(){return{hass:{attribute:false},processorKey:{type:String},config:{attribute:false},processorKeys:{attribute:false},latestValue:{type:String},_yaml:{state:true},_yamlError:{state:true},_nameError:{state:true}}}constructor(){super(),this.hass=void 0,this.processorKey="",this.config={},this.processorKeys=[],this.latestValue="",this._yaml=null,this._yamlError="",this._nameError=""}static get styles(){return b`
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
    `}willUpdate(e){e.has("processorKey")&&e.get("processorKey")!==void 0&&(this._yaml=null,this._yamlError="",this._nameError="")}render(){const e=this.config?.type,t=K(e);return r`
      <div class="head">
        <span class="type">${t?.label??e}</span>
        <span class="description">
          ${t?.description??""}
          <a href=${os(e)} target="_blank" rel="noreferrer">Docs</a>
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
        ${this._nameError?r`<div class="error">${this._nameError}</div>`:f}

        ${this._renderInput()}

        ${this._yaml===null?this._renderTypeFields(e):this._renderYaml()}

        ${this.latestValue?r`<div class="latest">Latest value in the preview: <strong>${this.latestValue}</strong></div>`:f}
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
    `}_renderInput(){const e=this.processorKeys.filter(t=>t!==this.processorKey);return r`
      <ha-selector
        .hass=${this.hass}
        .selector=${{select:{mode:"dropdown",options:[{value:se,label:"(Raw entity value)"},...e.map(t=>({value:t,label:t}))]}}}
        .label=${"Input"}
        .required=${false}
        .value=${this.config?.input_source??se}
        .helper=${"What this processor works on: the raw value, or another processor's output (input_source)"}
        @value-changed=${t=>this._set("input_source",t.detail.value===se?"":t.detail.value)}>
      </ha-selector>
    `}_num(e,t,a,s={}){return r`
      <ha-selector
        .hass=${this.hass}
        .selector=${{number:{mode:s.mode??"box",step:s.step??"any",...s.min!==void 0&&{min:s.min},...s.max!==void 0&&{max:s.max}}}}
        .label=${t}
        .value=${this.config?.[e]??a}
        @value-changed=${i=>this._set(e,i.detail.value)}>
      </ha-selector>
    `}_select(e,t,a,s,i={}){return r`
      <ha-selector
        .hass=${this.hass}
        .selector=${{select:{mode:"dropdown",options:a,...i}}}
        .label=${t}
        .required=${false}
        .value=${this.config?.[e]??s}
        @value-changed=${o=>this._set(e,o.detail.value)}>
      </ha-selector>
    `}_text(e,t,a="",s=""){return r`
      <ha-selector
        .hass=${this.hass}
        .selector=${{text:{}}}
        .label=${t}
        .helper=${s}
        .value=${this.config?.[e]??a}
        @value-changed=${i=>this._set(e,i.detail.value)}>
      </ha-selector>
    `}_renderTypeFields(e){const t=this.config??{};switch(e){case"smooth":{const a=t.method??"exponential";return r`
          ${this._select("method","Method",[{value:"exponential",label:"Exponential (weights recent values)"},{value:"moving_average",label:"Moving average (last N samples)"},{value:"gaussian",label:"Gaussian (bell-weighted last N samples)"}],"exponential")}
          ${a==="exponential"?r`${this._num("alpha","Alpha",.3,{mode:"slider",min:.01,max:1,step:.01})}
                <div class="help">Lower is smoother but lags more; higher follows the value closely.</div>`:r`${this._num("window","Window (samples)",10,{min:2,step:1})}`}
        `}case"scale":return r`
          <div class="row">${this._range("input_range","Input",[0,100])}</div>
          <div class="row">${this._range("output_range","Output",[0,1])}</div>
          ${this._select("curve","Curve",["linear","exponential","logarithmic","sigmoid"].map(a=>({value:a,label:a})),"linear")}
        `;case"convert_unit":{const a=t.from??"c";return r`
          <div class="row">
            <ha-selector
              .hass=${this.hass}
              .selector=${{select:{mode:"dropdown",options:kt()}}}
              .label=${"From"}
              .value=${a}
              @value-changed=${s=>this._setUnits(s.detail.value)}>
            </ha-selector>
            ${this._select("to","To",kt(Ct(a)),"")}
          </div>
          <div class="help">To lists the units this conversion supports from the chosen unit.</div>
        `}case"round":return r`
          <div class="row">
            ${this._num("precision","Decimal places",0,{min:0,max:10,step:1})}
            ${this._select("method","Method",[{value:"round",label:"Round (nearest)"},{value:"floor",label:"Floor (down)"},{value:"ceil",label:"Ceil (up)"}],"round")}
          </div>
        `;case"clamp":return r`
          <div class="row">${this._num("min","Minimum","")}${this._num("max","Maximum","")}</div>
          <div class="help">Leave one empty for no limit on that side.</div>
        `;case"delta":return r`
          <ha-selector .hass=${this.hass} .selector=${{boolean:{}}} .label=${"Absolute (always positive)"}
            .value=${t.absolute??false} @value-changed=${a=>this._set("absolute",a.detail.value)}></ha-selector>
          <div class="help">The change since the previous value.</div>
        `;case"rate":return r`
          <div class="row">
            ${this._select("unit","Per",[{value:"per_second",label:"Second"},{value:"per_minute",label:"Minute"},{value:"per_hour",label:"Hour"}],"per_second")}
            <ha-selector .hass=${this.hass} .selector=${{boolean:{}}} .label=${"Smooth the rate"}
              .value=${t.smoothing??false} @value-changed=${a=>this._set("smoothing",a.detail.value)}></ha-selector>
          </div>
          <div class="help">(Change in value) / (time between values). A kWh meter per hour gives kW.</div>
        `;case"statistics":return r`
          ${this._select("window","Window",[{value:"session",label:"Session (since the dashboard loaded)"},...["15m","1h","6h","12h","24h"].map(a=>({value:a,label:`Last ${a}`}))],"session",{custom_value:true})}
          <ha-selector .hass=${this.hass}
            .selector=${{select:{multiple:true,mode:"list",options:cs.map(([a,s])=>({value:a,label:s}))}}}
            .label=${"Statistics"} .value=${t.stats??["min","max","mean"]}
            @value-changed=${a=>this._set("stats",a.detail.value)}></ha-selector>
          <div class="help">A time window covers this processor's recent inputs, up to the data source's buffer (see the Timing tab). Output is an object: use <code>{source.name.mean}</code> in templates.</div>
        `;case"trend":return r`
          <div class="row">${this._num("samples","Samples",5,{min:2,step:1})}${this._num("threshold","Stable below (slope per sample)",.01,{min:0})}</div>
          <div class="help">Outputs a word (increasing, decreasing or stable), so it shows in templates, not on charts.</div>
        `;case"threshold":return r`
          ${this._num("threshold","Threshold",0)}
          <div class="row">${this._num("above","Output when above",1)}${this._num("below","Output when below",0)}</div>
          ${this._num("hysteresis","Hysteresis",0,{min:0})}
          <div class="help">A dead band of this width centred on the threshold: it switches up at threshold + hysteresis / 2 and down at threshold - hysteresis / 2.</div>
        `;case"duration":return r`
          ${this._text("condition","Condition","> 0","A comparison with a number: >, >=, <, <=, == or !=, e.g. > 20. On/off entities are 1/0.")}
          ${this._text("reset_on","Reset when (optional)","","Same form, e.g. < 15")}
          <div class="help">Outputs { duration_ms, duration_human, in_condition }; the chart shows minutes.</div>
        `;case"expression":{const a=this.processorKeys.filter(s=>s!==this.processorKey);return r`
          <ha-selector .hass=${this.hass} .selector=${{text:{multiline:true}}} .label=${"Expression"}
            .value=${t.expression??""} @value-changed=${s=>this._set("expression",s.detail.value)}></ha-selector>
          ${a.length?r`
            <ha-selector .hass=${this.hass}
              .selector=${{select:{multiple:true,mode:"list",options:a.map(s=>({value:s,label:s}))}}}
              .label=${"Sources (sources[0], sources[1], ...)"} .value=${t.sources??[]}
              @value-changed=${s=>this._set("sources",s.detail.value)}></ha-selector>
          `:f}
          <div class="help">
            One JavaScript expression (no statements). Available: <code>value</code> (<code>v</code>), <code>sources[n]</code>,
            <code>timestamp</code> (<code>t</code>), <code>entity</code>, <code>Math</code>, <code>abs</code>, <code>min</code>,
            <code>max</code>, <code>round</code>. E.g. <code>value * 1.8 + 32</code> or <code>value &gt; 20 ? 1 : 0</code>.
          </div>
        `}default:return r`<lcards-message type="warning" .message=${`Unknown processor type "${e}": edit it as YAML.`}></lcards-message>`}}_range(e,t,a){const s=Array.isArray(this.config?.[e])?this.config[e]:a,i=d((o,l)=>{const c=[...s];c[o]=l,this._set(e,c)},"set");return r`
      <ha-selector .hass=${this.hass} .selector=${{number:{mode:"box",step:"any"}}} .label=${`${t} min`}
        .value=${s[0]} @value-changed=${o=>i(0,o.detail.value)}></ha-selector>
      <ha-selector .hass=${this.hass} .selector=${{number:{mode:"box",step:"any"}}} .label=${`${t} max`}
        .value=${s[1]} @value-changed=${o=>i(1,o.detail.value)}></ha-selector>
    `}_renderYaml(){return r`
      <lcards-yaml-editor
        .hass=${this.hass}
        .value=${this._yaml}
        .schema=${ls}
        cardType="processor-lab"
        @value-changed=${e=>{e.stopPropagation(),this._applyYaml(e.detail.value)}}>
      </lcards-yaml-editor>
      ${this._yamlError?r`<div class="error">${this._yamlError}</div>`:r`<div class="help">Applies a moment after you stop typing.</div>`}
    `}_toggleYaml(){this._yamlError="",this._yaml=this._yaml===null?T(this.config??{}):null}_applyYaml(e){this._yaml=e;let t;try{t=U(e)}catch(a){this._yamlError=`YAML: ${a.message}`;return}if(!t||typeof t!="object"||!t.type){this._yamlError="A processor needs a type, e.g. type: smooth";return}this._yamlError="",this._fire("processor-change",{config:t})}_set(e,t){const a={...this.config??{}};t===""||t===null||t===void 0||Array.isArray(t)&&t.length===0&&e==="sources"?delete a[e]:a[e]=t,this._fire("processor-change",{config:a})}_setUnits(e){const t=Ct(e),a=t.includes(this.config?.to)?this.config.to:t[0];this._fire("processor-change",{config:{...this.config??{},from:e,...a&&{to:a}}})}_rename(e){const t=String(e.detail.value??"").trim();if(t===this.processorKey){this._nameError="";return}if(!Xt.test(t)){this._nameError="Use lowercase letters, digits and underscores, starting with a letter or underscore.";return}if(this.processorKeys.includes(t)){this._nameError=`"${t}" is already used by another processor.`;return}this._nameError="",this._fire("processor-rename",{from:this.processorKey,to:t})}_fire(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:true,composed:true}))}};d(Xe,"LCARdSProcessorForm");let ye=Xe;customElements.get("lcards-processor-form")||customElements.define("lcards-processor-form",ye);const Qe=class Qe2 extends _{static get properties(){return{hass:{attribute:false},value:{attribute:false},previewResult:{attribute:false},label:{type:String},_selectedKey:{state:true},_adding:{state:true},_newType:{state:true},_newName:{state:true}}}constructor(){super(),this.hass=void 0,this.value={},this.previewResult=null,this.label="Processors",this._selectedKey="",this._adding=false,this._newType="smooth",this._newName=""}static get styles(){return b`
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
    `}get _structure(){return Jt({processing:this.value??{}},[])}willUpdate(e){if(e.has("value")){const t=Object.keys(this.value??{});t.includes(this._selectedKey)||(this._selectedKey=t[0]??"")}}updated(e){e.has("_selectedKey")&&this.dispatchEvent(new CustomEvent("processor-selected",{detail:{key:this._selectedKey},bubbles:true,composed:true}))}render(){const e=this.value??{},t=Object.keys(e),a=this._structure,s=(this.previewResult?.errors??[]).filter(l=>!a.errors.includes(l)),i=[...a.errors,...s],o=Object.fromEntries((this.previewResult?.latest??[]).map(l=>[l.key,l.value]));return r`
      ${i.length?r`
        <div class="errors">
          ${i.map(l=>r`<lcards-message type="error" .message=${l}></lcards-message>`)}
        </div>
      `:f}

      <div class="split">
        <div class="tree">
          <div class="tree-head">
            <span>${this.label} (${t.length})</span>
            ${this._adding?f:r`
              <ha-button appearance="filled" variant="brand" size="s" @click=${this._startAdd}>
                <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                Add
              </ha-button>
            `}
          </div>
          ${this._adding?this._renderAdd(e):f}
          ${t.length?this._renderTree(e,a.order):this._adding?f:r`
            <div class="empty">No processors yet. Add one to smooth, convert, scale or analyse the values.</div>
          `}
        </div>

        <div class="detail">
          ${this._selectedKey&&e[this._selectedKey]?r`
            <lcards-processor-form
              .hass=${this.hass}
              .processorKey=${this._selectedKey}
              .config=${e[this._selectedKey]}
              .processorKeys=${t}
              .latestValue=${o[this._selectedKey]??""}
              @processor-change=${this._onChange}
              @processor-rename=${this._onRename}
              @processor-duplicate=${this._onDuplicate}
              @processor-delete=${this._onDelete}>
            </lcards-processor-form>
          `:r`<div class="detail-empty">${t.length?"Select a processor to edit it.":"Its settings will appear here."}</div>`}
        </div>
      </div>
    `}_renderTree(e,t){const a=Object.keys(e),s=new Map(a.map(h=>[h,[]])),i=[];for(const h of a){const u=e[h]?.input_source,p=u&&u!==h?s.get(u):void 0;p?p.push(h):i.push(h)}const o=new Set,l=[],c=d((h,u)=>{if(!o.has(h)){o.add(h),l.push({key:h,depth:u});for(const p of s.get(h)??[])c(p,u+1)}},"walk");return i.forEach(h=>c(h,0)),a.filter(h=>!o.has(h)).forEach(h=>c(h,0)),l.map(({key:h,depth:u})=>{const p=t.indexOf(h),v=e[h]?.type;return r`
        <button type="button" class="node ${h===this._selectedKey?"selected":""}" style="--depth: ${u}"
          @click=${()=>{this._selectedKey=h}}>
          <span class="order">${p>=0?p+1:"!"}</span>
          <span class="name">${h}</span>
          <span class="node-type">${K(v)?.label??v}</span>
        </button>
      `})}_renderAdd(e){const t=this._newName||St(e,this._newType),a=Xt.test(t)?e[t]?`"${t}" is already used.`:"":"Lowercase letters, digits and underscores, starting with a letter or underscore.";return r`
      <div class="add">
        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{mode:"dropdown",options:Gt.map(s=>({value:s.type,label:s.label}))}}}
          .label=${"Type"}
          .required=${false}
          .value=${this._newType}
          @value-changed=${s=>{this._newType=s.detail.value||"smooth",this._newName=""}}>
        </ha-selector>
        <div class="add-help">${K(this._newType)?.description??""}</div>
        <ha-selector
          .hass=${this.hass}
          .selector=${{text:{}}}
          .label=${"Name"}
          .value=${t}
          @value-changed=${s=>{this._newName=String(s.detail.value??"").trim()}}>
        </ha-selector>
        ${a?r`<div class="add-help" style="color: var(--error-color)">${a}</div>`:r`<div class="add-help">It starts on the raw entity value; pick another processor as its Input to chain them.</div>`}
        <div class="add-actions">
          <ha-button appearance="plain" size="s" @click=${()=>{this._adding=false}}>Cancel</ha-button>
          <ha-button variant="brand" size="s" .disabled=${!!a} @click=${()=>this._add(t)}>Create</ha-button>
        </div>
      </div>
    `}_startAdd(){this._adding=true,this._newType="smooth",this._newName=""}_add(e){const t=K(this._newType);this._emit({...this.value??{},[e]:{type:this._newType,...structuredClone(t?.defaults??{})}}),this._adding=false,this._selectedKey=e}_onChange(e){e.stopPropagation(),this._emit({...this.value??{},[this._selectedKey]:e.detail.config})}_onRename(e){e.stopPropagation();const{from:t,to:a}=e.detail,s=ns(this.value??{},t,a);s!==this.value&&(this._selectedKey=a,this._emit(s))}_onDuplicate(e){e.stopPropagation();const t=e.detail.key,a=St(this.value,t);this._emit({...this.value??{},[a]:structuredClone(this.value[t])}),this._selectedKey=a}async _onDelete(e){e.stopPropagation();const t=e.detail.key,a=Object.entries(this.value??{}).filter(([i,o])=>i!==t&&(o.input_source===t||Array.isArray(o.sources)&&o.sources.includes(t))).map(([i])=>i);if(a.length&&!await Ie({title:`Delete ${t}?`,message:`${a.join(", ")} ${a.length>1?"use":"uses"} it as input. ${a.length>1?"They switch":"It switches"} to the raw value.`}))return;const s={};for(const[i,o]of Object.entries(this.value??{})){if(i===t)continue;const l={...o};l.input_source===t&&delete l.input_source,Array.isArray(l.sources)&&(l.sources=l.sources.filter(c=>c!==t)),s[i]=l}this._emit(s)}_emit(e){this.dispatchEvent(new CustomEvent("change",{detail:{value:e},bubbles:true,composed:true}))}};d(Qe,"LCARdSProcessorTreeEditor");let _e=Qe;customElements.get("lcards-processor-tree-editor")||customElements.define("lcards-processor-tree-editor",_e);const Qt=["#ff9966","#99ccff","#ffcc66","#cc99ff","#66cc99","#ff6666","#9999ff","#ffaacc"];function Tt(n){if(!Number.isFinite(n))return"";const e=Math.abs(n);return e>=100?n.toFixed(0):e>=1?n.toFixed(1):e===0?"0":n.toPrecision(2)}d(Tt,"formatAxisValue");function ds(n){return String(n).replace(/ \(min\)$/,"").replace(/\.[a-z_]+$/,"")}d(ds,"seriesProcessorKey");function hs(n,{colors:e=Qt,rawColor:t="#8a8a99",textColor:a="#cfcfd8",gridColor:s="#333",selected:i=null,mode:o="dark"}={}){const c=(n.length?n:[{name:"raw",points:[],axis:0,raw:true}]).map((m,x)=>({...m,color:m.raw?t:e[(x-1+e.length)%e.length]})),h=c.some(m=>m.axis===1),u=d(m=>!m.raw&&i&&ds(m.name)===i,"isSelected"),p=d(m=>m.raw?1.5:u(m)?3.5:i?1.5:2.5,"width"),v=d(m=>({type:"value",scale:true,show:m,axisLabel:{color:a,formatter:Tt},splitLine:{lineStyle:{color:s}}}),"axis");return{animation:false,backgroundColor:"transparent",textStyle:{color:a},color:c.map(m=>m.color),grid:{left:8,right:8,top:36,bottom:8,outerBoundsMode:"same",outerBoundsContain:"axisLabel"},legend:{show:true,top:0,left:"left",type:"scroll",textStyle:{color:a},data:c.map(m=>m.name)},tooltip:{trigger:"axis",confine:true,backgroundColor:o==="light"?"rgba(255, 255, 255, 0.95)":"rgba(0, 0, 0, 0.85)",textStyle:{color:o==="light"?"#000000":a},valueFormatter:d(m=>typeof m=="number"?Tt(m):String(m??"-"),"valueFormatter")},xAxis:{type:"time",axisLabel:{color:a,hideOverlap:true},axisLine:{lineStyle:{color:s}}},yAxis:h?[v(true),{...v(true),position:"right",splitLine:{show:false}}]:[v(true)],series:c.map((m,x)=>({id:`p${x}`,name:m.name,type:"line",yAxisIndex:m.axis===1&&h?1:0,showSymbol:false,data:m.points.map(w=>[w.t,w.v]),lineStyle:{color:m.color,width:p(m),type:m.raw?[3,3]:"solid"},itemStyle:{color:m.color}}))}}d(hs,"processorPreviewChartOptions");const ie=new Map,us=5*6e4,ps={statistics:"hourly long-term statistics",history:"state history",rest:"state history",none:"no history"},re=[[1,"1 h"],[6,"6 h"],[12,"12 h"],[24,"24 h"],[48,"48 h"],[168,"7 days"]],ms=["--lcars-orange","--lcars-blue","--lcars-yellow","--lcars-violet","--lcars-green","--lcars-red","--lcars-lilac","--lcars-african-violet"],et=class et2 extends _{static get properties(){return{hass:{attribute:false},entry:{attribute:false},selectedKey:{type:String},showErrors:{type:Boolean},_span:{state:true},_status:{state:true},_result:{state:true},_history:{state:true}}}constructor(){super(),this.hass=void 0,this.entry={},this.selectedKey="",this.showErrors=true,this._span=null,this._status="empty",this._result=null,this._history=null,this._chart=null,this._timer=null,this._historyKey="",this._run=0}static get styles(){return b`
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
    `}render(){const e=this._history,t=this.entry?.entity,a=this.showErrors||this._status==="error"?this._result?.errors??[]:[];return r`
      <div class="head">
        <span class="title">Preview</span>
        <span class="meta">${e&&t?`${t} · ${e.points.length} points from ${ps[e.method]??e.method}`:""}</span>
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
        ${this._status==="empty"?r`<div class="overlay">Choose an entity on the Source tab to preview its history.</div>`:f}
        ${this._status==="loading"?r`<div class="overlay"><ha-spinner size="small"></ha-spinner>Loading history...</div>`:f}
        ${this._status==="ready"&&!e?.points.length?r`<div class="overlay">${this._noPointsText()}</div>`:f}
      </div>
      ${a.length||e?.previewOnly?r`
        <div class="messages">
          ${a.map(s=>r`<lcards-message type="error" .message=${s}></lcards-message>`)}
          ${e?.previewOnly?r`<lcards-message type="info"
            .message=${"History preload is off for this data source, so on a dashboard it starts empty and fills as values arrive. The preview still loads history to show the processors."}></lcards-message>`:f}
        </div>
      `:f}
      <div class="caveat">
        The real processors, run over this history in order. A data source keeps its last
        ${this._capacityText()} points; between state changes, live-only behaviour (such as a duration's ticking) isn't shown.
      </div>
    `}_hours(){return this._span??D(this.entry??{}).hours}_noPointsText(){const e=this.entry?.entity,t=this.hass?.states?.[e]?.state;return t!==void 0&&!Number.isFinite(parseFloat(t))&&!this.entry?.enum_mapping&&!this.entry?.attribute?`No numeric history for ${e} (state "${t}"). Map text states to numbers with enum_mapping on the YAML tab.`:`No history recorded for ${e} in the last ${this._history?.hours??Ft} hours.`}_spans(){const e=D(this.entry??{}).hours;return re.some(([a])=>a===e)?re:[...re,[e,`${e} h`]].sort((a,s)=>a[0]-s[0])}_capacityText(){const e=Number(this.entry?.window_seconds);return String(Math.min(1e3,Math.max(60,Math.floor((Number.isFinite(e)&&e>0?e:60)*10))))}updated(e){(e.has("entry")||e.has("selectedKey")||e.has("hass")&&!this._history)&&this._schedule()}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._timer??void 0),this._resizeObserver?.disconnect(),this._resizeObserver=null,this._chart?.dispose(),this._chart=null}_schedule(){clearTimeout(this._timer??void 0),this._timer=setTimeout(()=>this._refresh(),300)}async _refresh(){const e=this.entry??{};if(!e.entity||!this.hass){this._status="empty",this._result=null;return}const t=++this._run,a=D(e),s=this._hours(),i=JSON.stringify([e.entity,e.attribute??"",e.attribute_path??"",e.enum_mapping??null,s]);if(i!==this._historyKey||!this._history){this._status="loading";try{const{points:l,method:c}=await this._fetchHistory(i,e,s);if(t!==this._run)return;this._historyKey=i,this._history={points:l,method:c,hours:s,previewOnly:!a.enabled}}catch(l){if(g.warn("[ProcessorPreview] History fetch failed:",l),t!==this._run)return;this._status="error",this._result={errors:[`Could not load history: ${l.message}`]};return}}else this._history={...this._history,previewOnly:!a.enabled};if(!this.isConnected)return;const o=Jt(e,this._history.points,{entityState:this.hass.states?.[e.entity]??null});this._result=o,this._status="ready",this.dispatchEvent(new CustomEvent("preview-result",{detail:{...o,hours:this._history.hours},bubbles:true,composed:true})),await this.updateComplete,await this._draw(o.series)}_fetchHistory(e,t,a){const s=ie.get(e);if(s&&Date.now()-s.at<us)return s.promise;const i=ba(this.hass,t,{hours:a});return ie.set(e,{at:Date.now(),promise:i}),i.catch(()=>ie.delete(e)),i}_themeColors(){const e=getComputedStyle(this),t=d((a,s)=>e.getPropertyValue(a).trim()||s,"read");return{colors:ms.map((a,s)=>t(a,Qt[s])),rawColor:t("--primary-text-color","#cfcfd8"),textColor:t("--primary-text-color","#cfcfd8"),gridColor:t("--divider-color","#333"),mode:this.hass?.themes?.darkMode===false?"light":"dark"}}async _draw(e){const t=this.renderRoot.querySelector(".chart");if(!t)return;const a=hs(e,{...this._themeColors(),selected:this.selectedKey||null});try{if(!this._chart||this._chart.el!==t||this._chart.disposed){this._chart?.dispose();const s=await ya.create(t,{hass:this.hass,isCurrent:d(()=>this.isConnected&&t.isConnected,"isCurrent")});if(!s)return;this._chart=s,this._resizeObserver?.disconnect(),this._resizeObserver=new ResizeObserver(()=>s.resize()),this._resizeObserver.observe(t)}this._chart.setOption(a,{replace:true})}catch(s){this.isConnected&&g.error("[ProcessorPreview] Chart failed:",s)}}};d(et,"LCARdSProcessorPreview");let $e=et;customElements.get("lcards-processor-preview")||customElements.define("lcards-processor-preview",$e);const tt=class tt2 extends _{static get properties(){return{hass:{type:Object},config:{type:Object},schema:{type:Object},cardType:{type:String},note:{type:String},_text:{type:String,state:true}}}constructor(){super(),this.hass=null,this.config=null,this.schema=null,this.cardType="",this.note="",this._text="",this._lastJson=null,this._echoPending=false}static get styles(){return b`
            :host {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
            }
        `}willUpdate(e){if(!e.has("config"))return;const t=JSON.stringify(this.config??{}),a=this._echoPending;this._echoPending=false,t!==this._lastJson&&(this._lastJson=t,!a&&(this._text=T(this.config??{})))}render(){return r`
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
        `}_onChange(e){e.stopPropagation();let t;try{t=U(e.detail.value)}catch(a){g.debug("[StudioYamlTab] YAML does not parse yet; not applied",a?.message);return}!t||typeof t!="object"||Array.isArray(t)||(this._text=e.detail.value,this._lastJson=JSON.stringify(t),this._echoPending=true,this.dispatchEvent(new CustomEvent("yaml-config-changed",{detail:{config:t}})))}};d(tt,"LCARdSStudioYamlTab");let we=tt;customElements.get("lcards-studio-yaml-tab")||customElements.define("lcards-studio-yaml-tab",we);function fs(n,e){return n||String(e??"").split(".").pop().replace(/[^a-z0-9_]/gi,"_")||"source"}d(fs,"sourceName");function gs(n,e,{name:t,hours:a}={}){if(!n?.entity||!e?.length)return null;const s=fs(t,n.entity),i=a??n.history?.hours??24,o={...n.processing??{}},l=[],c=e.some(p=>p.axis===1),h=[];for(const p of e){const v=p.raw?{datasource:s,name:"Raw",stroke_dash:4}:{datasource:s};if(!p.raw){const m=/^(.+)\.([a-z_]+)$/.exec(p.name),x=/^(.+) \(min\)$/.exec(p.name);let w=p.name;m&&o[m[1]]?.type==="statistics"?(w=`${m[1]}_${m[2]}`,o[w]={type:"expression",sources:[m[1]],expression:`sources[0] ? sources[0].${m[2]} : null`},l.push(w)):x&&o[x[1]]?.type==="duration"&&(w=`${x[1]}_minutes`,o[w]={type:"expression",sources:[x[1]],expression:"sources[0] ? sources[0].duration_ms / 60000 : null"},l.push(w)),v.buffer=w,v.name=p.name}c&&p.axis===1&&(v.yaxis_id="second"),h.push(v)}const u={type:"custom:lcards-chart",graph_span:`${i}h`,data_sources:{[s]:{entity:n.entity,history:n.history?.enabled===false?n.history:{...n.history??{},hours:i},...Object.fromEntries(Object.entries(n).filter(([p])=>!["entity","history","processing"].includes(p))),processing:o}},sources:h};return c&&(u.yaxis=[{id:"main"},{id:"second",opposite:true}]),{chart:u,helpers:l}}d(gs,"processorChartConfig");function vs(n,e,t={}){const a=gs(n,e,t);return a?(a.helpers.length?`# Added for the chart (a series plots numbers): ${a.helpers.join(", ")}
`:"")+Bt.dump(a.chart,{lineWidth:120,noRefs:true,flowLevel:-1}):""}d(vs,"processorChartYaml");const bs=[{id:"basic",icon:"mdi:database",label:"Source"},{id:"timing",icon:"mdi:history",label:"History & Timing"},{id:"transform",icon:"mdi:function-variant",label:"Processing"},{id:"advanced",icon:"mdi:cog",label:"Advanced"},{id:"yaml",icon:"mdi:code-braces",label:"YAML"}],at=class at2 extends _{static get properties(){return{hass:{type:Object},mode:{type:String},sourceName:{type:String},sourceConfig:{type:Object},cardConfig:{type:Object},open:{type:Boolean},_activeTab:{type:String,state:true},_name:{type:String,state:true},_workingConfig:{type:Object,state:true},_validationErrors:{type:Array,state:true},_showErrors:{type:Boolean,state:true},_selectedProcessor:{type:String,state:true},_preview:{state:true},_copied:{type:Boolean,state:true}}}constructor(){super(),this.hass=null,this.mode="add",this.sourceName="",this.sourceConfig=null,this.cardConfig=null,this.open=false,this._activeTab="basic",this._name="",this._workingConfig={},this._validationErrors=[],this._showErrors=false,this._selectedProcessor="",this._preview=null,this._copied=false}static get styles(){return[Z,X,k,b`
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
            `]}willUpdate(e){e.has("open")&&this.open&&this._resetForm()}render(){if(!this.open)return r``;const e=this._showErrors?this._validationErrors:[];return r`
            <ha-dialog
                open
                flexcontent
                @closed=${this._handleDialogClosed}
                header-title=${this.mode==="add"?"Add Data Source":`Edit Data Source: ${this.sourceName}`}>

                <div class="dialog-content">
                    <div class="studio-layout">
                        <div class="config-panel">
                            <ha-tab-group @wa-tab-show=${this._handleTabChange}>
                                ${bs.map(t=>r`
                                    <ha-tab-group-tab value=${t.id} ?active=${this._activeTab===t.id}>
                                        <ha-icon icon=${t.icon}></ha-icon>
                                        ${t.label}
                                    </ha-tab-group-tab>
                                `)}
                            </ha-tab-group>

                            ${e.length?r`
                                <div class="validation-errors">
                                    ${e.map(t=>r`<lcards-message type="error" .message=${t}></lcards-message>`)}
                                </div>
                            `:f}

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
        `}_renderTab(){switch(this._activeTab){case"timing":return this._renderTimingTab();case"transform":return this._renderTransformTab();case"advanced":return this._renderAdvancedTab();case"yaml":return r`
                <lcards-studio-yaml-tab
                    .hass=${this.hass}
                    .config=${this._workingConfig}
                    .schema=${It.additionalProperties}
                    cardType="datasource"
                    note="This data source as YAML (its name is on the Source tab)."
                    @yaml-config-changed=${e=>{this._workingConfig=e.detail.config,this._validate()}}>
                </lcards-studio-yaml-tab>
            `;default:return this._renderBasicTab()}}_renderPreview(){const e=this._preview?.series?.length&&!this._preview.errors?.length?vs(this._workingConfig,this._preview.series,{name:this._name||void 0,hours:this._preview.hours}):"";return r`
            <lcards-processor-preview
                .hass=${this.hass}
                .entry=${this._workingConfig}
                .selectedKey=${this._activeTab==="transform"?this._selectedProcessor:""}
                .showErrors=${this._activeTab!=="transform"}
                @preview-result=${t=>{t.stopPropagation(),this._preview=t.detail}}>
            </lcards-processor-preview>

            ${e?r`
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
            `:f}
        `}async _copyChart(e){await A(e),this._copied=true,setTimeout(()=>{this._copied=false},1500)}_renderBasicTab(){return r`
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

                ${this._workingConfig.entity?r`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{mode:"dropdown",options:this._getAttributeOptions(this._workingConfig.entity)}}}
                        .value=${this._workingConfig.attribute||"__state__"}
                        .label=${"Attribute"}
                        .helper=${"Track the state, or one of its attributes"}
                        .required=${false}
                        @value-changed=${e=>this._setAttribute(e.detail.value)}>
                    </ha-selector>
                `:f}
            </lcards-form-section>
        `}_renderTimingTab(){const e=D(this._workingConfig);return r`
            <lcards-form-section header="History" icon="mdi:history" ?expanded=${true} noCollapse
                description="Recent history loaded from Home Assistant when the data source starts, so charts aren't empty.">
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{boolean:{}}}
                    .value=${e.enabled}
                    .label=${"Preload history"}
                    @value-changed=${t=>this._setHistory({enabled:t.detail.value})}>
                </ha-selector>
                ${e.enabled?r`
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:1,max:168,mode:"box",unit_of_measurement:"h"}}}
                        .value=${e.hours}
                        .label=${"Hours to load"}
                        .helper=${`1 to 168 (default ${Ft}). Every recorded change; hourly statistics fill in when none are recorded.`}
                        @value-changed=${t=>this._setHistory({hours:t.detail.value})}>
                    </ha-selector>
                `:f}
            </lcards-form-section>

            <lcards-form-section header="Buffer and updates" icon="mdi:timer-outline" ?expanded=${true} noCollapse
                description="How many points the data source keeps, and how often it updates cards.">
                <div class="grid-2col">
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:1,max:3600,mode:"box",unit_of_measurement:"s"}}}
                        .value=${this._workingConfig.window_seconds||60}
                        .label=${"Window"}
                        .helper=${`Keeps about 10 points per second of window (now ${Rt(this._workingConfig).capacity}). Charts and window-based processors see only these.`}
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
        `}_renderTransformTab(){return r`
            <p class="hint tab-hint">
                Smooth, convert or analyse the values. Chain processors by picking another one as a processor's Input.
                <a href=${z(M.processors)} target="_blank" rel="noreferrer">Processor reference</a>
            </p>
            <lcards-processor-tree-editor
                .value=${this._workingConfig.processing||{}}
                .hass=${this.hass}
                .previewResult=${this._preview}
                @change=${this._handleProcessingChange}
                @processor-selected=${e=>{this._selectedProcessor=e.detail.key}}
                label="Processors">
            </lcards-processor-tree-editor>
        `}_renderAdvancedTab(){return r`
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
        `}_handleTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&(this._activeTab=t)}_handleContentClick(e){e.type==="closed"&&e.stopPropagation()}_handleDialogClosed(e){e.stopPropagation(),e.target.tagName==="HA-DIALOG"&&(this.open=false,this.dispatchEvent(new CustomEvent("cancel",{bubbles:true,composed:true})))}_resetForm(){this._activeTab="basic",this._name=this.sourceName||"",this._validationErrors=[],this._showErrors=false,this.sourceConfig?this._workingConfig=JSON.parse(JSON.stringify(this.sourceConfig)):this._workingConfig={entity:"",window_seconds:60,min_emit_ms:100,emit_on_same_value:true,coalesce_ms:0,max_delay_ms:0},g.debug("[DataSourceStudio] Form reset:",{mode:this.mode,name:this._name,config:this._workingConfig})}_updateConfig(e,t){const a=e.split("."),s=JSON.parse(JSON.stringify(this._workingConfig));let i=s;for(let l=0;l<a.length-1;l++){const c=a[l];if(c==="__proto__"||c==="constructor"||c==="prototype")return;i[c]||(i[c]={}),i=i[c]}const o=a[a.length-1];o==="__proto__"||o==="constructor"||o==="prototype"||(i[o]=t,this._workingConfig=s,this._showErrors=true,this._validate(),g.debug("[DataSourceStudio] Config updated:",{path:e,value:t}))}_setAttribute(e){const t={...this._workingConfig};!e||e==="__state__"?delete t.attribute:t.attribute=e,this._workingConfig=t,this._showErrors=true,this._validate()}_setHistory(e){this._workingConfig=mt(this._workingConfig,e),this._showErrors=true,this._validate()}_handleProcessingChange(e){const t=e.detail.value,a=JSON.parse(JSON.stringify(this._workingConfig));Object.keys(t).length===0?delete a.processing:a.processing=t,this._workingConfig=a}_validate(){return this._validationErrors=this._errors(),this._validationErrors.length===0}_errors(){const e=[];return!this._name||this._name.trim()===""?e.push("DataSource name is required"):/^[a-z_][a-z0-9_]*$/.test(this._name)?this.mode==="add"&&this._isNameAlreadyDefined(this._name)&&e.push(`DataSource "${this._name}" already exists. Choose a different name.`):e.push("Name must start with lowercase letter or underscore, and contain only lowercase letters, numbers, and underscores"),(!this._workingConfig.entity||this._workingConfig.entity.trim()==="")&&e.push("Entity is required"),e}_isNameAlreadyDefined(e){return!!(this.cardConfig?.data_sources&&this.cardConfig.data_sources[e]||window.lcards?.core?.dataSourceManager?.sources?.has(e))}_isValid(){return this._errors().length===0}_handleSave(){if(this._showErrors=true,!this._validate()){g.warn("[DataSourceStudio] Validation failed:",this._validationErrors);return}const e=JSON.parse(JSON.stringify(this._workingConfig));(!e.attribute||e.attribute==="__state__")&&delete e.attribute;const{history:t}=mt(e,{});t?e.history=t:delete e.history,e.coalesce_ms===0&&delete e.coalesce_ms,e.max_delay_ms===0&&delete e.max_delay_ms,e.processing&&Object.keys(e.processing).length===0&&delete e.processing,g.debug("[DataSourceStudio] Saving DataSource:",{name:this._name,config:e}),this.dispatchEvent(new CustomEvent("save",{detail:{name:this._name,config:e},bubbles:true,composed:true})),this.open=false}_handleCancel(){this.open=false,this.dispatchEvent(new CustomEvent("cancel",{bubbles:true,composed:true}))}_getAttributeOptions(e){if(!e||!this.hass)return[{value:"__state__",label:"State"}];const t=this.hass.states[e];if(!t)return[{value:"__state__",label:"State"}];const a=[{value:"__state__",label:"State"}];return t.attributes&&Object.keys(t.attributes).forEach(s=>{a.push({value:s,label:s.replace(/_/g," ").replace(/\b\w/g,i=>i.toUpperCase())})}),a}};d(at,"LCARdSDataSourceStudioDialog");let xe=at;customElements.get("lcards-datasource-studio-dialog")||customElements.define("lcards-datasource-studio-dialog",xe);const st=class st2 extends _{static get properties(){return{hass:{type:Object},cardConfig:{type:Object},open:{type:Boolean},_selectedNode:{type:Object,state:true},_expandedNodes:{state:true,attribute:false},_treeData:{type:Array,state:true},_subscriptions:{state:true,attribute:false}}}constructor(){super(),this.hass,this.cardConfig,this.open=false,this._selectedNode=null,this._expandedNodes=new Set,this._treeData=[],this._subscriptions=new Map}updated(e){super.updated(e),e.has("open")&&this.open&&(this._buildTreeData(),this._subscribeToDataSources()),e.has("open")&&!this.open&&this._unsubscribeAll()}selectDataSource(e){const t=this._treeData.find(a=>a.label===e);t?(this._selectedNode=t,this._expandedNodes.add(t.id),this.requestUpdate()):g.warn(`[DataSourceBrowser] DataSource "${e}" not found in tree`)}_handleClose(){this._unsubscribeAll(),this.dispatchEvent(new CustomEvent("close"))}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribeAll()}_buildTreeData(){const e=window.lcards?.core?.dataSourceManager;if(!e){g.warn("[DataSourceBrowser] DataSourceManager not available"),this._treeData=[];return}const t=[];(e.sources||new Map).forEach((s,i)=>{const o={id:`ds_${i}`,type:"datasource",label:i,icon:"mdi:database",data:s,children:[]};if(s.cfg?.entity&&o.children.push({id:`${o.id}_entity`,type:"entity",label:s.cfg.entity,icon:"mdi:home-assistant",data:{entityId:s.cfg.entity},children:[]}),s.processorManager&&s.processorManager.processors.size>0){const c={id:`${o.id}_processors`,type:"processors",label:`Processors (${s.processorManager.processors.size})`,icon:"mdi:cog-outline",data:Array.from(s.processorManager.processors.entries()),children:[]};let h=0;s.processorManager.processors.forEach((u,p)=>{c.children.push({id:`${o.id}_processor_${h}`,type:"processor",label:`${p} (${u.config.type})`,icon:"mdi:function-variant",data:{key:p,processor:u,type:u.config.type},children:[]}),h++}),o.children.push(c)}const l={id:`${o.id}_buffers`,type:"buffers",label:"Buffers",icon:"mdi:database-outline",data:{},children:[]};s.buffer&&l.children.push({id:`${o.id}_buffer_main`,type:"buffer",label:`Main Buffer (${s.buffer.size()} values)`,icon:"mdi:database-outline",data:{buffer:s.buffer,bufferType:"main"},children:[]}),s.processorManager&&s.processorManager.processorBuffers.size>0&&s.processorManager.processorBuffers.forEach((c,h)=>{l.children.push({id:`${o.id}_buffer_${h}`,type:"buffer",label:`${h} Buffer (${c.size()} values)`,icon:"mdi:database-outline",data:{buffer:c,bufferType:h},children:[]})}),l.children.length>0&&o.children.push(l),t.push(o)}),this._treeData=t,g.debug("[DataSourceBrowser] Tree data built",{nodeCount:t.length})}_subscribeToDataSources(){const e=window.lcards?.core?.dataSourceManager;if(!e)return;(e.sources||new Map).forEach((a,s)=>{if(a.subscribe){const i=a.subscribe(()=>{this.requestUpdate()});this._subscriptions.set(s,i)}}),g.debug("[DataSourceBrowser] Subscribed to datasources",{count:this._subscriptions.size})}_unsubscribeAll(){this._subscriptions.forEach(e=>{typeof e=="function"&&e()}),this._subscriptions.clear()}_toggleNode(e){this._expandedNodes.has(e)?this._expandedNodes.delete(e):this._expandedNodes.add(e),this.requestUpdate()}_selectNode(e){this._selectedNode=e,this.requestUpdate()}_renderTreeNodes(e,t=0){return e.map(a=>r`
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
        ${this._expandedNodes.has(a.id)&&a.children.length>0?r`<div class="tree-node-children">${this._renderTreeNodes(a.children,t+1)}</div>`:""}
      </div>
    `)}_renderNodeDetail(){if(!this._selectedNode)return r`
        <div class="detail-panel-empty">
          <ha-icon icon="mdi:cursor-pointer"></ha-icon>
          <p>Select a data source, entity, processor or buffer on the left.</p>
        </div>
      `;const{type:e,label:t,data:a}=this._selectedNode;return r`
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
    `}_renderActionButtons(){if(!this._selectedNode)return r``;const{type:e,label:t}=this._selectedNode;if(e!=="datasource")return r``;const a=this._isCardLocalSource(t);return r`
      <div class="action-buttons">
        ${a?r`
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
    `}_isCardLocalSource(e){const t=this.cardConfig?.data_sources||{};return e in t}_handleEditSource(e){this.dispatchEvent(new CustomEvent("edit-source",{detail:{sourceName:e},bubbles:true,composed:true}))}async _handleCopyConfig(e){const t=window.lcards?.core?.dataSourceManager;if(!t)return;const a=t.sources?.get(e);if(!a)return;const s={...a.cfg};delete s.hass;const i=JSON.stringify(s,null,2),o=await A(i);this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:o?`Config for "${e}" copied to clipboard`:"Failed to copy config to clipboard"},bubbles:true,composed:true}))}_renderDetailContent(e,t,a){switch(e){case"datasource":return this._renderDataSourceDetail(t);case"entity":return this._renderEntityDetail(t);case"processors":return this._renderProcessorsOverview(t);case"processor":return this._renderProcessorDetail(t);case"buffers":return this._renderBuffersOverview(t);case"buffer":return this._renderBufferDetail(t);default:return r`<p>No detail view for ${e}</p>`}}_renderDataSourceDetail(e){return r`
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
          ${e.buffer&&e.buffer.size()>0?r`
              <div class="value-display">
                <div><strong>Value:</strong> ${e.buffer.last()?.v??"N/A"}</div>
                <div><strong>Timestamp:</strong> ${e.buffer.last()?.t?new Date(e.buffer.last().t).toLocaleString():"N/A"}</div>
              </div>
            `:r`<em>No data</em>`}
        </div>
      </div>
    `}_renderEntityDetail(e){const t=this.hass?.states?.[e.entityId];return t?r`
      <div class="detail-section">
        <h4>Entity State</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">State:</span>
            <span class="detail-value">${le(this.hass,t)}</span>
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
          ${Object.entries(t.attributes).map(([a,s])=>r`
            <div class="attribute-row">
              <span class="attribute-key">${_a(this.hass,t,a)}:</span>
              <span class="attribute-value">${$a(this.hass,t,a)}</span>
            </div>
          `)}
        </div>
      </div>
    `:r`<p>Entity not found: ${e.entityId}</p>`}_renderProcessorDetail(e){const{key:t,processor:a,type:s}=e,i=a.buffer?a.buffer.size():0,o=a.buffer?a.buffer.capacity:0,l=a.config?.from?[a.config.from]:[],c=this._sanitizeForDisplay(a.config);return r`
      <div class="detail-section">
        <h4>Processor: ${t}</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Type:</span>
            <span class="detail-value">${s}</span>
          </div>
          ${l.length>0?r`
            <div class="detail-item">
              <span class="detail-label">Dependencies:</span>
              <span class="detail-value">${l.join(", ")}</span>
            </div>
          `:""}
          <div class="detail-item">
            <span class="detail-label">Buffer:</span>
            <span class="detail-value">${i} / ${o} points</span>
          </div>
          ${a.lastValue!==void 0?r`
            <div class="detail-item">
              <span class="detail-label">Current Value:</span>
              <span class="detail-value">${a.lastValue}</span>
            </div>
          `:""}
        </div>
      </div>

      <div class="detail-section">
        <h4>Configuration</h4>
        <pre class="config-block">${JSON.stringify(c,null,2)}</pre>
      </div>
    `}_sanitizeForDisplay(e,t=0,a=new WeakSet){if(t>10)return"[Max Depth]";if(e==null||typeof e!="object"&&typeof e!="function")return e;if(typeof e=="function")return"[Function]";if(a.has(e))return"[Circular]";if(a.add(e),Array.isArray(e))return e.map(i=>this._sanitizeForDisplay(i,t+1,a));const s={};for(const[i,o]of Object.entries(e)){if(i==="hass"||i==="_hass"||i==="hassInstance"){s[i]="[HASS Object - Hidden]";continue}typeof o!="function"&&(s[i]=this._sanitizeForDisplay(o,t+1,a))}return s}_renderBufferDetail(e){const{buffer:t,bufferType:a}=e;if(!t||!t.size||t.size()===0)return r`
        <div class="detail-section">
          <h4>${a} Buffer</h4>
          <p><em>No data in buffer</em></p>
        </div>
      `;const s=t.size(),o=t.getAll().slice(-10).reverse();return r`
      <div class="detail-section">
        <h4>${a} Buffer (${s} / ${t.capacity} values)</h4>
        <div class="buffer-table">
          ${o.map((l,c)=>r`
            <div class="buffer-row">
              <span class="buffer-index">#${s-c}</span>
              <span class="buffer-time">${new Date(l.t).toLocaleTimeString()}</span>
              <span class="buffer-value">${l.v}</span>
            </div>
          `)}
        </div>
        ${s>10?r`<p class="buffer-note">Showing last 10 of ${s} values</p>`:""}
      </div>
    `}_renderProcessorsOverview(e){if(!e||e.length===0)return r`<p><em>No processors configured</em></p>`;const t={},a=new Map;return e.forEach(([s,i])=>{const o=i.config?.type||"unknown";t[o]=(t[o]||0)+1,i.config?.from&&a.set(s,i.config.from)}),r`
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
          ${Object.entries(t).sort((s,i)=>i[1]-s[1]).map(([s,i])=>r`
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
          ${e.map(([s,i])=>{const o=i.config?.type||"unknown",l=i.config?.from,c=l?` ← ${l}`:"",h=i.buffer?i.buffer.size():0;return r`
              <div class="detail-item">
                <span class="detail-label">${s}:</span>
                <span class="detail-value">${o}${c} (${h} points)</span>
              </div>
            `})}
        </div>
      </div>

      ${a.size>0?r`
        <div class="detail-section">
          <h4>Dependency Graph</h4>
          <div class="dependency-tree">
            ${e.map(([s,i])=>{const o=i.config?.from;return o?r`
                <div class="dependency-item">
                  <span class="dep-source">${o}</span>
                  <span class="dep-arrow">→</span>
                  <span class="dep-target">${s}</span>
                </div>
              `:""})}
          </div>
        </div>
      `:""}
    `}_renderBuffersOverview(e){const t=this._selectedNode?.id?.split("_");if(!t||t.length<3||t[0]!=="ds")return r`<p><em>Could not determine datasource from node ID</em></p>`;const a=t.slice(1,-1).join("_"),i=window.lcards?.core?.dataSourceManager?.getSource(a);if(!i)return r`<p><em>DataSource "${a}" not found</em></p>`;const o=[];i.buffer&&o.push({name:"Main",buffer:i.buffer,size:i.buffer.size(),capacity:i.buffer.capacity}),i.processorManager?.processorBuffers&&i.processorManager.processorBuffers.size>0&&i.processorManager.processorBuffers.forEach((u,p)=>{o.push({name:`Processor: ${p}`,buffer:u,size:u.size(),capacity:u.capacity})});const l=o.reduce((u,p)=>u+p.size,0),c=o.reduce((u,p)=>u+p.capacity,0),h=l*16;return r`
      <div class="detail-section">
        <h4>Buffers Summary</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Total Buffers:</span>
            <span class="detail-value">${o.length}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Total Entries:</span>
            <span class="detail-value">${l} / ${c}</span>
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
          ${o.map(u=>r`
            <div class="detail-item">
              <span class="detail-label">${u.name}:</span>
              <span class="detail-value">${u.size} / ${u.capacity} (${Math.round(u.size/u.capacity*100)}%)</span>
            </div>
          `)}
        </div>
      </div>
    `}static get styles(){return[X,k,b`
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
    `]}render(){return this.open?r`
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
                ${this._treeData.length>0?this._renderTreeNodes(this._treeData):r`<p class="hint tree-empty">No data sources are running on this page.</p>`}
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
    `:r``}};d(st,"LCARdSDataSourceBrowser");let ke=st;customElements.get("lcards-datasource-browser")||customElements.define("lcards-datasource-browser",ke);const it=class it2 extends _{static get properties(){return{editor:{type:Object},hass:{type:Object},_activeSubTab:{type:String,state:true},_dialogOpen:{type:Boolean,state:true},_dialogMode:{type:String,state:true},_editingSource:{type:Object,state:true},_browserOpen:{type:Boolean,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this._activeSubTab="card",this._dialogOpen=false,this._dialogMode="add",this._editingSource=null,this._browserOpen=false,this._browserRef=es()}static get styles(){return[Z,k,V,b`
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
      `]}render(){const e=this.editor?.config?.data_sources||{},t=Object.keys(e).length,s=window.lcards?.core?.dataSourceManager?.sources?.size||0;return r`
      ${H({icon:"mdi:database-search",title:"Data sources",description:"Live state of every data source on this page: values, buffers and processors.",stats:[{value:t,label:t===1?"card source":"card sources"},{value:s,label:"running on this page"}],actions:[{label:"Browse sources",icon:"mdi:database-search",onClick:d(()=>this._openBrowser(),"onClick")}]})}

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
        ${ts(this._browserRef)}
        .hass=${this.hass}
        .cardConfig=${this.editor?.config}
        .open=${this._browserOpen}
        @close=${()=>this._browserOpen=false}
        @edit-source=${this._handleBrowserEditSource}>
      </lcards-datasource-browser>
    `}_renderCardSources(){return r`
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
    `}_renderGlobalSources(){return r`
      <lcards-global-datasources-panel
        .hass=${this.hass}>
      </lcards-global-datasources-panel>
    `}_handleTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&this._setActiveTab(t)}_setActiveTab(e){this._activeSubTab=e}_openBrowser(){this._browserOpen=true}_handleInspectSource(e){const{sourceName:t}=e.detail;this._browserOpen=true,requestAnimationFrame(()=>{this._browserRef.value&&this._browserRef.value.selectDataSource(t)})}_handleBrowserEditSource(e){const{sourceName:t}=e.detail;this._browserOpen=false,this._activeSubTab="card";const s=(this.editor?.config?.data_sources||{})[t];if(!s){g.warn(`⚠️ [DataSourceEditorTab] Source "${t}" not found in card config`);return}this._dialogMode="edit",this._editingSource={name:t,config:s},this._dialogOpen=true}_handleAddSource(){this._dialogMode="add",this._editingSource=null,this._dialogOpen=true}_handleEditRequest(e){this._dialogMode="edit",this._editingSource=e.detail,this._dialogOpen=true}async _handleDeleteRequest(e){const{name:t}=e.detail,a=window.lcards?.core?.dataSourceManager;if(!a){g.warn("⚠️ [LCARdS] DataSourceManager not available");return}const s=a.getSourceDependents(t);if(s.length>0&&!await this._showDependencyWarningDialog(t,s))return;const i={...this.editor.config.data_sources||{}};if(delete i[t],this.editor.config.data_sources=i,E(this.editor,"config-changed",{config:this.editor.config}),this.editor._yamlValue!==void 0){this.editor._isUpdatingYaml=true;const{configToYaml:o}=await import("./lcards-yaml-editor-B_8bCrZM.js").then(l=>l.j);this.editor._yamlValue=o(this.editor.config),requestAnimationFrame(()=>{this.editor._isUpdatingYaml=false})}a.removeCardFromSource(t,this.editor.config.id||this.editor._cardGuid),this.editor.requestUpdate(),this.requestUpdate()}_handleDialogSave(e){const{name:t,config:a}=e.detail,s={...this.editor.config.data_sources||{}};if(s[t]=a,this.editor.config={...this.editor.config,data_sources:s},E(this.editor,"config-changed",{config:this.editor.config}),this._dialogMode==="add"){const i=window.lcards?.core?.dataSourceManager;i&&i.createDataSource(t,a,this.editor.config.id||this.editor._cardGuid,false)}this._dialogOpen=false,this._activeSubTab="card",this.requestUpdate()}_showDependencyWarningDialog(e,t){return Ie({title:`Delete ${e}?`,message:`Other cards use it: ${t.join(", ")}. They show errors until their configs stop referring to it. This can't be undone.`,confirmText:"Delete anyway"})}};d(it,"LCARdSDataSourceEditorTab");let Ce=it;customElements.get("lcards-datasource-editor-tab")||customElements.define("lcards-datasource-editor-tab",Ce);const ys=[{category:"Entity",items:[{value:"entity",label:"Entity State"},{value:"entity_attr",label:"Entity Attribute"},{value:"target",label:"Entities by label, area or device"}]},{category:"Template",items:[{value:"jinja2",label:"Jinja2 Template"},{value:"javascript",label:"JavaScript Template"}]},{category:"Time",items:[{value:"time_between",label:"Time Between"},{value:"weekday_in",label:"Weekday"},{value:"sun_elevation",label:"Sun Elevation"}]},{category:"Advanced",items:[{value:"map_range_cond",label:"Map Range"},{value:"random_chance",label:"Random Chance"}]},{category:"Logic",items:[{value:"all",label:"ALL (AND sub-group)"},{value:"any",label:"ANY (OR sub-group)"},{value:"not",label:"NOT (negate)"}]}],_s=ys.flatMap(n=>n.items.map(e=>({value:e.value,label:`${n.category}: ${e.label}`}))),$s=[{value:"equals",label:"equals"},{value:"not_equals",label:"not equals"},{value:"above",label:"above"},{value:"at_least",label:"at least (≥)"},{value:"below",label:"below"},{value:"at_most",label:"at most (≤)"},{value:"between",label:"between (≥ and ≤)"},{value:"between_exclusive",label:"between (exclusive, > and <)"},{value:"in",label:"in list"},{value:"not_in",label:"not in list"},{value:"regex",label:"regex match"}],F={between:{loKey:"at_least",hiKey:"at_most"},between_exclusive:{loKey:"above",hiKey:"below"}},ws=["mon","tue","wed","thu","fri","sat","sun"],rt=class rt2 extends _{static get properties(){return{value:{type:Object},hass:{type:Object},_operator:{type:String,state:true},_conditions:{type:Array,state:true}}}constructor(){super(),this.value=null,this.hass=null,this._operator="single",this._conditions=[]}static get styles(){return b`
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
        `}willUpdate(e){e.has("value")&&this._parseValue(this.value)}_parseValue(e){if(!e||typeof e!="object"||Object.keys(e).length===0){this._operator="single",this._conditions=[];return}e.all?(this._operator="all",this._conditions=Array.isArray(e.all)?e.all.map(t=>this._deserializeCondition(t)):[]):e.any?(this._operator="any",this._conditions=Array.isArray(e.any)?e.any.map(t=>this._deserializeCondition(t)):[]):(this._operator="single",this._conditions=[this._deserializeCondition(e)])}_deserializeCondition(e){if(!e||typeof e!="object")return{_type:"entity",entity:""};if(e.all)return{_type:"all",all:e.all};if(e.any)return{_type:"any",any:e.any};if(e.not!==void 0)return{_type:"not",not:e.not};if(e.target!==void 0){const t=this._detectOperator(e);return{_type:"target",target:e.target||{},match:e.match==="all"?"all":"any",attribute:e.attribute||"",operator:t.key,value:t.value}}if(e.entity_attr!==void 0||e.entity!==void 0&&e.attribute!==void 0){const t=this._detectOperator(e);return{_type:"entity_attr",entity:e.entity_attr||e.entity||"",attribute:e.attribute||"",operator:t.key,value:t.value}}if(e.entity!==void 0){const t=this._detectOperator(e);return{_type:"entity",entity:e.entity||"",operator:t.key,value:t.value}}if(e.condition!==void 0){const t=String(e.condition);return t.includes("[[[")&&t.includes("]]]")?{_type:"javascript",template:t.trim().slice(3,-3).trim()}:{_type:"jinja2",template:t}}if(e.jinja2!==void 0)return{_type:"jinja2",template:e.jinja2};if(e.javascript!==void 0)return{_type:"javascript",template:e.javascript};if(e.time_between!==void 0){const t=String(e.time_between).split("-");return{_type:"time_between",after:t[0]||"",before:t[1]||""}}if(e.weekday_in!==void 0)return{_type:"weekday_in",weekdays:e.weekday_in||[]};if(e.sun_elevation!==void 0){const t=e.sun_elevation||{};return{_type:"sun_elevation",above:t.above,below:t.below,at_least:t.at_least,at_most:t.at_most}}if(e.random_chance!==void 0)return{_type:"random_chance",probability:e.random_chance};if(e.map_range_cond!==void 0){const t=e.map_range_cond||{},{entity:a,input:s,output:i,...o}=t;return{_type:"map_range_cond",entity:a||"",input_min:s?.[0]??0,input_max:s?.[1]??100,output_min:i?.[0]??0,output_max:i?.[1]??100,_kept:o}}return e._type?e:{_type:"entity",entity:"",operator:"equals",value:""}}_detectOperator(e){for(const[t,{loKey:a,hiKey:s}]of Object.entries(F))if(e[a]!==void 0&&e[s]!==void 0)return{key:t,value:{lo:e[a],hi:e[s]}};for(const t of["equals","not_equals","above","at_least","below","at_most","in","not_in","regex"])if(e[t]!==void 0)return{key:t,value:e[t]};return e.state!==void 0?{key:"equals",value:e.state}:{key:"equals",value:""}}_serializeCondition(e){switch(e._type||this._getConditionType(e)){case"entity":{const a=e.operator||"equals",s=F[a];if(s){const o=e.value||{};return{entity:e.entity||"",[s.loKey]:Number(o.lo??0),[s.hiKey]:Number(o.hi??100)}}const i=e.value!==void 0?e.value:"";return{entity:e.entity||"",[a]:i}}case"entity_attr":{const a=e.operator||"equals",s=F[a];if(s){const o=e.value||{};return{entity:e.entity||"",attribute:e.attribute||"",[s.loKey]:Number(o.lo??0),[s.hiKey]:Number(o.hi??100)}}const i=e.value!==void 0?e.value:"";return{entity:e.entity||"",attribute:e.attribute||"",[a]:i}}case"target":{const a=e.operator||"equals",s=F[a],i={target:e.target||{},...e.match==="all"?{match:"all"}:{},...e.attribute?{attribute:e.attribute}:{}};if(s){const o=e.value||{};return{...i,[s.loKey]:Number(o.lo??0),[s.hiKey]:Number(o.hi??100)}}return{...i,[a]:e.value!==void 0?e.value:""}}case"jinja2":return{condition:e.template||""};case"javascript":return{condition:`[[[ ${(e.template||"").trim()} ]]]`};case"time_between":return{time_between:`${e.after||"00:00"}-${e.before||"23:59"}`};case"weekday_in":return{weekday_in:e.weekdays||[]};case"sun_elevation":{const a={};return e.above!==void 0&&e.above!==""&&(a.above=Number(e.above)),e.at_least!==void 0&&e.at_least!==""&&(a.at_least=Number(e.at_least)),e.below!==void 0&&e.below!==""&&(a.below=Number(e.below)),e.at_most!==void 0&&e.at_most!==""&&(a.at_most=Number(e.at_most)),{sun_elevation:a}}case"random_chance":return{random_chance:e.probability!==void 0?Number(e.probability):.5};case"map_range_cond":return{map_range_cond:{...e._kept||{},entity:e.entity||"",input:[e.input_min??0,e.input_max??100],output:[e.output_min??0,e.output_max??100]}};case"all":return{all:e.all||[]};case"any":return{any:e.any||[]};case"not":return{not:e.not!==void 0?e.not:{}};default:{const{_type:a,...s}=e;return s}}}_emit(){const e=this._conditions.map(a=>this._serializeCondition(a));let t;this._operator==="all"?t=e.length>0?{all:e}:null:this._operator==="any"?t=e.length>0?{any:e}:null:t=e.length>0?e[0]:null,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:t},bubbles:true,composed:true}))}_handleOperatorChange(e){const t=e.detail.value;t!==this._operator&&(t==="single"&&this._conditions.length>1&&(this._conditions=[this._conditions[0]]),this._operator=t,this._emit())}_handleAddCondition(){const e={_type:"entity",entity:""};this._operator==="single"&&this._conditions.length===0?this._conditions=[e]:this._operator==="single"?(this._operator="all",this._conditions=[...this._conditions,e]):this._conditions=[...this._conditions,e],this._emit()}_handleDeleteCondition(e){const t=[...this._conditions];t.splice(e,1),this._conditions=t,this._emit()}_handleConditionTypeChange(e,t){const a=[...this._conditions],s=a[e],i=this._getConditionType(s);(i==="entity"||i==="entity_attr")&&(t==="entity"||t==="entity_attr")?a[e]={_type:t,entity:s.entity||"",operator:s.operator||"equals",value:s.value}:a[e]={_type:t},this._conditions=a,this._emit()}_handleConditionFieldChange(e,t,a){const s=[...this._conditions];s[e]={...s[e],[t]:a},this._conditions=s,this._emit()}_handleNestedGroupChange(e,t){const a=[...this._conditions],s=a[e]._type||"all",i=t.detail.value;s==="not"?a[e]={_type:"not",not:i}:a[e]={_type:s,...i||{}},this._conditions=a,this._emit()}_getConditionType(e){return e?e._type?e._type:e.all?"all":e.any?"any":e.not?"not":e.target!==void 0?"target":e.entity!==void 0&&e.attribute!==void 0?"entity_attr":e.entity!==void 0?"entity":e.template!==void 0&&e.template_type==="javascript"?"javascript":e.template!==void 0?"jinja2":e.time_range!==void 0||e.after!==void 0?"time_between":e.weekdays!==void 0?"weekday_in":e.sun_elevation!==void 0||e.sun!==void 0?"sun_elevation":e.probability!==void 0?"random_chance":e.datasource!==void 0?"map_range_cond":"entity":"entity"}render(){const e=[{value:"all",label:"ALL (AND)"},{value:"any",label:"ANY (OR)"},{value:"single",label:"Single condition"}];return r`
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
        `}_renderConditionRow(e,t){const a=this._getConditionType(e);return r`
            <div class="condition-row">
                <div class="type-select">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Type"}
                        .selector=${{select:{mode:"dropdown",options:_s}}}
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
        `}_renderConditionFields(e,t,a){const s=d((i,o)=>this._handleConditionFieldChange(a,i,o),"set");switch(t){case"entity":return this._renderEntityFields(e,a,false);case"entity_attr":return this._renderEntityFields(e,a,true);case"target":return this._renderTargetFields(e,a);case"jinja2":return r`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Jinja2 Template"}
                        .helper=${"Must evaluate to true/false, e.g. {{ states('sensor.temp') | float > 20 }}"}
                        .selector=${{template:{}}}
                        .value=${e.template||""}
                        @value-changed=${i=>{s("template",i.detail.value),s("_type","jinja2")}}>
                    </ha-selector>
                `;case"javascript":return r`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"JavaScript Template"}
                        .helper=${"Return true/false, e.g. [[[ return states['sensor.temp'].state > 20; ]]]"}
                        .selector=${{text:{multiline:true}}}
                        .value=${e.template||""}
                        @value-changed=${i=>{s("template",i.detail.value),s("template_type","javascript"),s("_type","javascript")}}>
                    </ha-selector>
                `;case"time_between":return r`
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
                `;case"weekday_in":return r`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Weekdays"}
                        .selector=${{select:{multiple:true,options:ws.map(i=>({value:i,label:i.charAt(0).toUpperCase()+i.slice(1)}))}}}
                        .value=${e.weekdays||[]}
                        @value-changed=${i=>s("weekdays",i.detail.value)}>
                    </ha-selector>
                `;case"sun_elevation":return r`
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
                `;case"random_chance":return r`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Probability (0–1)"}
                        .helper=${"e.g. 0.3 = 30% chance"}
                        .selector=${{number:{min:0,max:1,step:.01,mode:"box"}}}
                        .value=${e.probability??.5}
                        @value-changed=${i=>s("probability",i.detail.value)}>
                    </ha-selector>
                `;case"map_range_cond":return r`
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
                `;case"all":case"any":{const i=t==="all"?e.all?{all:e.all}:null:e.any?{any:e.any}:null;return r`
                    <div class="nested-group">
                        <lcards-condition-group-editor
                            .hass=${this.hass}
                            .value=${i}
                            @value-changed=${o=>this._handleNestedGroupChange(a,o)}>
                        </lcards-condition-group-editor>
                    </div>
                `}case"not":{const i=e.not||null;return r`
                    <div class="nested-group">
                        <lcards-condition-group-editor
                            .hass=${this.hass}
                            .value=${i}
                            @value-changed=${o=>this._handleConditionFieldChange(a,"not",o.detail.value)}>
                        </lcards-condition-group-editor>
                    </div>
                `}default:return r`<div>Unknown condition type: ${t}</div>`}}_getAttributeOptions(e){return!e||!this.hass?.states?.[e]?[]:Object.keys(this.hass.states[e].attributes||{}).map(t=>({value:t,label:t}))}_renderEntityFields(e,t,a){const s=d((o,l)=>this._handleConditionFieldChange(t,o,l),"set"),i=a?this._getAttributeOptions(e.entity):[];return r`
            <ha-selector
                .hass=${this.hass}
                .label=${"Entity"}
                .selector=${{entity:{}}}
                .value=${e.entity||""}
                @value-changed=${o=>s("entity",o.detail.value)}>
            </ha-selector>
            ${a?r`
                ${i.length>0?r`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Attribute"}
                            .selector=${{select:{mode:"dropdown",custom_value:true,options:i}}}
                            .value=${e.attribute||""}
                            @value-changed=${o=>s("attribute",o.detail.value)}>
                        </ha-selector>`:r`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Attribute"}
                            .helper=${"Select an entity first to see available attributes"}
                            .selector=${{text:{}}}
                            .value=${e.attribute||""}
                            @value-changed=${o=>s("attribute",o.detail.value)}>
                        </ha-selector>`}
            `:""}
            ${this._renderOperatorFields(e,t)}
        `}_renderOperatorFields(e,t){const a=d((s,i)=>this._handleConditionFieldChange(t,s,i),"set");return r`
            <ha-selector
                .hass=${this.hass}
                .label=${"Operator"}
                .selector=${{select:{mode:"dropdown",options:$s}}}
                .value=${e.operator||"equals"}
                @value-changed=${s=>a("operator",s.detail.value)}>
            </ha-selector>
            ${F[e.operator]?r`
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
            `:r`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Value"}
                    .selector=${{text:{}}}
                    .value=${e.value!==void 0?String(e.value):e.state!==void 0?String(e.state):""}
                    @value-changed=${s=>a("value",s.detail.value)}>
                </ha-selector>
            `}
        `}_renderTargetFields(e,t){const a=d((s,i)=>this._handleConditionFieldChange(t,s,i),"set");return r`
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
        `}};d(rt,"LCARdSConditionGroupEditor");let Se=rt;customElements.get("lcards-condition-group-editor")||customElements.define("lcards-condition-group-editor",Se);const xs=new Set(["type","id","tags","rules","data_sources","grid_options","view_layout","visibility"]);function Te(n){if(Array.isArray(n))return n.map(Te);if(!n||typeof n!="object")return n;const e={};for(const[t,a]of Object.entries(n))t==="required"&&Array.isArray(a)||(e[t]=Te(a));return e}d(Te,"withoutRequired");function ks(n,e){if(!n?.properties)return{type:"object",description:e,additionalProperties:true};const t=Object.fromEntries(Object.entries(n.properties).filter(([a])=>!xs.has(a)));return{type:"object",description:e,properties:Te(t),additionalProperties:true}}d(ks,"patchSchema");function ea({overlays:n=[],card:e={},getCardSchema:t=d(()=>null,"getCardSchema")}={}){const a=Lt.items.properties.apply,s=new Map(n.filter(p=>p?.id).map(p=>[p.id,p]));e.id&&!s.has(e.id)&&s.set(e.id,{id:e.id,type:e.type});const i=new Map,o=d(p=>{const v=p||"unknown";return i.has(v)||i.set(v,t(v)),i.get(v)},"patchFor"),l={};for(const{id:p,type:v}of s.values()){const m=v&&v!=="unknown"?`${v} card`:"overlay";l[p]=ks(o(v),`Changes to ${p} (${m}) while the rule matches`)}l.all={type:"object",description:"Changes to every overlay on the page (minus exclude)",additionalProperties:true},l.exclude={type:"array",items:{type:"string",enum:[...s.keys()]},description:"Overlay IDs the all/type:/tag:/pattern: selectors skip"};const c=[...new Set(n.flatMap(p=>p.tags??[]))],h=[...s.keys()],u=a.properties.animations.items;return{...a,properties:{...a.properties,overlays:{...a.properties.overlays,description:"What to change, per overlay ID, or per selector: type:<card type>, tag:<tag>, pattern:<regex>",properties:l,additionalProperties:{type:"object",description:"Changes for a type:, tag: or pattern: selector",additionalProperties:true}},animations:{...a.properties.animations,items:{...u,properties:{...u.properties,overlay:{...u.properties.overlay,...h.length?{examples:h}:{}},tag:{...u.properties.tag,...c.length?{examples:c}:{}}}}}}}}d(ea,"ruleApplySchema");function Cs(n){const e=Lt.items;return{...e,properties:{...e.properties,apply:ea(n)}}}d(Cs,"ruleSchema");const Fe=d(n=>String(n?.type??"").replace(/^custom:lcards-/,""),"cardTypeOf");function ta(n){const e=window.lcards?.core,t=n?.config??{};let a=[];try{a=e?.systemsManager?.getAllTargetableOverlays?.()??[]}catch{}return{overlays:a,card:{id:t.id,type:Fe(t)},getCardSchema:d(s=>e?.configManager?.getCardSchema?.(s)??null,"getCardSchema")}}d(ta,"pageSchemaOptions");const ot=class ot2 extends _{static get properties(){return{value:{type:Object},hass:{type:Object},editor:{type:Object},_yamlText:{type:String,state:true},_yamlError:{type:String,state:true},_refExpanded:{type:Boolean,state:true}}}constructor(){super(),this.hass=void 0,this.editor=void 0,this.value={},this._yamlText="",this._yamlError="",this._refExpanded=false,this._emitted=null,this._schema=null}static get styles(){return[k,b`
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
        `]}willUpdate(e){e.has("value")&&this.value!==this._emitted&&this._syncFromValue()}connectedCallback(){super.connectedCallback(),this._schema=null}_syncFromValue(){try{const e=this.value||{};this._yamlText=Object.keys(e).length?T(e):"",this._yamlError=""}catch(e){this._yamlError=String(e)}}_getDiscoverableOverlays(){try{return window.lcards?.core?.systemsManager?.getAllTargetableOverlays()||[]}catch{return[]}}_getSchema(){return this._schema||(this._schema=ea(ta(this.editor))),this._schema}flush(){this.renderRoot?.querySelector("lcards-yaml-editor")?.flush?.()}_emit(e){this._emitted=e,this.value=e,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:e},bubbles:true,composed:true}))}_handleYamlChange(e){e.stopPropagation();const t=e.detail.value;this._yamlText=t;try{const a=t.trim()?U(t):{};this._yamlError="",this._emit(a||{})}catch(a){this._yamlError=`YAML error: ${a.message}`}}async _startWithCard(){const e=this.editor?.config??{};let t=e.id;if(!t){const a=new Set(this._getDiscoverableOverlays().map(o=>o.id)),s=String(e.entity??"").split(".")[1]||Fe(e).replace(/-/g,"_")||"card";let i=s;for(let o=2;a.has(i);o++)i=`${s}_${o}`;if(t=await wa({title:"Give this card an id",message:"Rules target cards by id. This card has none, so it gets a new random one on every page load.",label:"Card ID",value:i,confirmText:"Set id"}),!t)return;if(!/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(t)){this._yamlError="A card id starts with a letter or _, then letters, digits, _ or -.";return}this.editor._updateConfig({id:t}),this._schema=null}this._yamlError="",this._yamlText=`overlays:
  ${t}:
    `}render(){const e=this.editor?.config?.id;return r`
            ${this._yamlText.trim()?"":r`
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
            ${this._yamlError?r`<div class="yaml-error">${this._yamlError}</div>`:""}

            <lcards-form-section
                header="Targets on this page"
                description="Overlay IDs, card types and tags you can change"
                icon="mdi:layers-search"
                ?expanded=${this._refExpanded}
                ?outlined=${false}
                @expanded-changed=${t=>this._refExpanded=t.detail.expanded}>
                ${this._renderOverlayReference()}
            </lcards-form-section>
        `}_renderOverlayReference(){const e=this._getDiscoverableOverlays();return e.length===0?r`<p class="hint ref-empty">No targets on this page yet: cards register when they render.</p>`:r`
            <div class="table-wrapper"><table class="ref-table">
                <thead>
                    <tr><th>ID</th><th>Type</th><th>Tags</th><th></th></tr>
                </thead>
                <tbody>
                    ${e.map(t=>r`
                        <tr>
                            <td class="ref-id">${t.id}</td>
                            <td>${t.type||"-"}</td>
                            <td>${t.tags?.length?t.tags.join(", "):"-"}</td>
                            <td>
                                <ha-icon-button .label=${"Copy ID"} title="Copy ID" @click=${()=>A(t.id)}>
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
        `}};d(ot,"LCARdSRuleApplyEditor");let Ae=ot;customElements.get("lcards-rule-apply-editor")||customElements.define("lcards-rule-apply-editor",Ae);const nt=class nt2 extends _{static get properties(){return{hass:{type:Object},mode:{type:String},rule:{type:Object},open:{type:Boolean},editor:{type:Object},_ruleId:{type:String,state:true},_ruleName:{type:String,state:true},_priority:{type:Number,state:true},_enabled:{type:Boolean,state:true},_stop:{type:Boolean,state:true},_when:{type:Object,state:true},_apply:{type:Object,state:true},_errors:{type:Object,state:true},_applyWarning:{type:Boolean,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this.mode="add",this.open=false,this.rule=null,this._resetForm()}static get styles(){return b`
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
        `}_resetForm(){const e=this.rule||{};this._ruleId=e.id||"",this._ruleName=e.name||"",this._priority=e.priority!==void 0?e.priority:0,this._enabled=e.enabled!==false,this._stop=e.stop===true,this._when=e.when||null,this._apply=e.apply||{},this._errors={},this._applyWarning=false}willUpdate(e){e.has("open")&&this.open&&this._resetForm()}_validateId(e=false){const t=this._ruleId?this._ruleId.trim():"";let a=null;if(t?/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(t)?this.mode==="add"&&(this.editor?.config?.rules||[]).some(i=>i.id===t)&&(a=`A rule with id "${t}" already exists`):a="ID must start with a letter or _, then letters/digits/_ or -":a="Rule ID is required",!e)if(a)this._errors={...this._errors,id:a};else{const s={...this._errors};delete s.id,this._errors=s}return a===null}_isValid(){return this._validateId(true)}_handleSave(){if(this.renderRoot.querySelector("lcards-rule-apply-editor")?.flush?.(),!this._validateId())return;const e={id:this._ruleId.trim(),name:this._ruleName||void 0,priority:this._priority,enabled:this._enabled,stop:this._stop,when:this._when||void 0,apply:this._apply||{}},t=Object.fromEntries(Object.entries(e).filter(([,s])=>s!==void 0));if(!(t.apply&&(Object.keys(t.apply.overlays||{}).length>0||t.apply.tags&&t.apply.tags.length>0||t.apply.animations&&t.apply.animations.length>0||!!t.apply.base_svg))&&!this._applyWarning){g.warn("[RuleEditorDialog] Apply section is empty — showing warning before save:",t.id),this._applyWarning=true;return}g.debug("[RuleEditorDialog] Saving rule:",t.id),this.dispatchEvent(new CustomEvent("save",{detail:{rule:t},bubbles:true,composed:true}))}_handleCancel(){this.dispatchEvent(new CustomEvent("cancel",{bubbles:true,composed:true}))}_handleDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._handleCancel()}_ignoreKeydown(e){e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.stopPropagation()}render(){return this.open?r`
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
        `:r``}_renderForm(){return r`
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
                            ${this._errors.id?r`<div class="error-text">${this._errors.id}</div>`:""}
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

                    ${this._applyWarning?r`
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
        `}};d(nt,"LCARdSRuleEditorDialog");let Oe=nt;customElements.get("lcards-rule-editor-dialog")||customElements.define("lcards-rule-editor-dialog",Oe);const Ss=z(M.rules),Ts={new:"New: applies when you save",changed:"Changed: applies when you save",removed:"Removed: applies when you save"};function As(n,e){const t=d(a=>Array.isArray(a)?a.map(t):a&&typeof a=="object"?Object.fromEntries(Object.keys(a).filter(s=>!s.startsWith("_")).sort().map(s=>[s,t(a[s])])):a,"canon");return JSON.stringify(t(n))===JSON.stringify(t(e))}d(As,"sameRule");const Os=[["id","Rule"],["priority","Priority"],["enabled","Status"],["source","Source card"],["target","Target"],[null,"Conditions"],["actions","Changes"]],lt=class lt2 extends _{static get properties(){return{editor:{type:Object},cardId:{type:String},hass:{type:Object},_rules:{type:Array,state:true},_sortColumn:{type:String,state:true},_sortDirection:{type:String,state:true},_previewDialogOpen:{type:Boolean,state:true},_previewRule:{type:Object,state:true},_previewEditable:{type:Boolean,state:true},_previewError:{type:String,state:true},_editDialogOpen:{type:Boolean,state:true},_editingRule:{type:Object,state:true},_editMode:{type:String,state:true}}}constructor(){super(),this.editor=void 0,this.hass=void 0,this._rules=[],this._sortColumn="id",this._sortDirection="asc",this.cardId="",this._previewDialogOpen=false,this._previewRule=null,this._previewEditable=false,this._previewError="",this._refreshTimer=null,this._editDialogOpen=false,this._editingRule=null,this._editMode="add"}static get styles(){return[k,V,b`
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
        `]}connectedCallback(){super.connectedCallback(),this._loadRules()}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._refreshTimer??void 0)}willUpdate(){this._loadRules()}_loadRules(){const e=window.lcards?.core?.rulesManager;e&&typeof e.getAllRules=="function"?this._rules=[...e.getAllRules()||[]]:(g.warn("⚠️ [RulesDashboard] RulesManager not available or getAllRules not implemented"),this._rules=[])}_rows(){const e=this.editor?.config??{},t=e.rules||[],a=new Set(t.map(o=>o.id)),s=new Map(this._rules.map(o=>[o.id,o])),i=[];for(const o of this._rules){if(a.has(o.id))continue;const l=this.cardId&&o._sourceCardId===this.cardId;i.push(l?{...o,_pending:"removed"}:o)}for(const o of t){const l=s.get(o.id);i.push({...o,_sourceCardId:l?._sourceCardId??(this.cardId||"this card"),_sourceCardType:l?._sourceCardType??`lcards-${Fe(e)}`,_pending:l?As(l,o)?void 0:"changed":"new"})}return i}_isTargetingCard(e,t){return!e||!t?false:e.target===t||e.cardId===t||Array.isArray(e.target)&&e.target.includes(t)?true:e.tags&&Array.isArray(e.tags)?false:!!(e.apply&&e.apply.overlays&&Object.keys(e.apply.overlays).includes(t))}_isOwnedRule(e){return e._pending==="removed"?false:(this.editor?.config?.rules||[]).some(a=>a.id===e.id)}_handleAddRule(){this._editingRule=null,this._editMode="add",this._editDialogOpen=true}_handleEditRule(e){this._editingRule=typeof globalThis.structuredClone=="function"?globalThis.structuredClone(e):JSON.parse(JSON.stringify(e)),this._editMode="edit",this._editDialogOpen=true}async _handleDeleteRule(e){if(!await Ie({title:`Delete ${e.id}?`,message:"It's removed from this card's config. Cards keep its effect until you save the card."}))return;const a=this.editor?.config?.rules||[];this._applyRulesChange(a.filter(s=>s.id!==e.id))}_handleToggleRule(e){const a=(this.editor?.config?.rules||[]).map(s=>s.id===e.id?{...s,enabled:s.enabled===false}:s);this._applyRulesChange(a)}_handleMoveUp(e){const t=[...this.editor?.config?.rules||[]],a=t.findIndex(s=>s.id===e.id);a<=0||([t[a-1],t[a]]=[t[a],t[a-1]],this._applyRulesChange(t))}_handleMoveDown(e){const t=[...this.editor?.config?.rules||[]],a=t.findIndex(s=>s.id===e.id);a<0||a>=t.length-1||([t[a],t[a+1]]=[t[a+1],t[a]],this._applyRulesChange(t))}_handleRuleSave(e){const t=e.detail.rule,a=[...this.editor?.config?.rules||[]];if(this._editMode==="add")a.push(t);else{const s=a.findIndex(i=>i.id===t.id);s>=0?a[s]=t:a.push(t)}this._applyRulesChange(a),this._editDialogOpen=false,this._editingRule=null}_handleRuleDialogClose(){this._editDialogOpen=false,this._editingRule=null}_applyRulesChange(e){this.editor&&(this.editor.config={...this.editor.config,rules:e},E(this.editor,"config-changed",{config:this.editor.config}),this.requestUpdate(),clearTimeout(this._refreshTimer??void 0),this._refreshTimer=setTimeout(()=>this.requestUpdate(),1e3))}_handleSort(e){this._sortColumn===e?this._sortDirection=this._sortDirection==="asc"?"desc":"asc":(this._sortColumn=e,this._sortDirection="asc"),this.requestUpdate()}_getSortedRules(e){const t=[...e],a=this._sortColumn,s=this._sortDirection;return t.sort((i,o)=>{let l,c;switch(a){case"id":l=i.id||"",c=o.id||"";break;case"type":l=i.type||"overlay",c=o.type||"overlay";break;case"priority":l=i.priority||0,c=o.priority||0;break;case"enabled":l=i.enabled!==false?1:0,c=o.enabled!==false?1:0;break;case"target":l=this._getRuleTargets(i),c=this._getRuleTargets(o);break;case"source":l=this._getSourceCard(i),c=this._getSourceCard(o);break;case"actions":l=this._getActionsCount(i),c=this._getActionsCount(o);break;default:return 0}return l<c?s==="asc"?-1:1:l>c?s==="asc"?1:-1:0}),t}_getConditionSummary(e){const t=e.when||e.conditions;if(!t)return"No conditions";const a=t.all?"all":t.any?"any":t.not?"not":null;if(a){const s=t[a],i=Array.isArray(s)?s.length:0;return`${a.toUpperCase()} (${i} condition${i!==1?"s":""})`}if(t.entity){let s=`entity: ${t.entity}`;return t.state&&(s+=`, state: ${t.state}`),t.above!==void 0&&(s+=`, above: ${t.above}`),t.below!==void 0&&(s+=`, below: ${t.below}`),s}return"Custom condition"}_getRuleTargets(e){if(e.target)return Array.isArray(e.target)?e.target.join(", "):e.target;if(e.apply&&e.apply.overlays){const t=Object.keys(e.apply.overlays);if(t.length>0)return t.join(", ")}return"Global"}_getActionsCount(e){if(e.actions&&Array.isArray(e.actions))return e.actions.length;if(e.apply){let t=0;return e.apply.overlays&&(t+=Object.keys(e.apply.overlays).length),e.apply.animations&&(t+=e.apply.animations.length),e.apply.base_svg&&(t+=1),t}return 0}_getSourceCard(e){if(e._sourceCardId)return e._sourceCardId;const t=this._getRuleTargets(e);return t&&t!=="Global"?t.split(", ")[0]:"Unknown"}_getSourceCardType(e){return e._sourceCardType||"unknown"}_ruleYaml(e){const t=Object.fromEntries(Object.entries(e).filter(([a])=>!a.startsWith("_")));return T([t])}_handleCopyYAML(e){A(this._ruleYaml(e)).then(t=>{t&&g.info("[RulesDashboard] Copied rule YAML to clipboard:",e.id)})}_handlePreview(e,t=false){this._previewRule=e,this._previewEditable=t,this._previewError="",this._previewDialogOpen=true}_closePreviewDialog(){this._previewDialogOpen=false,this._previewRule=null,this._previewError=""}_savePreviewYaml(){const e=this.renderRoot.querySelector("ha-dialog.rule-details lcards-yaml-editor");e?.flush?.();let t;try{t=U(e?.value??"")}catch(i){this._previewError=`YAML error: ${i.message}`;return}if(Array.isArray(t)&&(t=t[0]),!t||typeof t!="object"||typeof t.id!="string"||!t.id.trim()){this._previewError="A rule needs an id.";return}const a=[...this.editor?.config?.rules||[]],s=a.findIndex(i=>i.id===this._previewRule.id);if(t.id!==this._previewRule.id&&a.some(i=>i.id===t.id)){this._previewError=`This card already has a rule with id ${t.id}.`;return}s>=0?a[s]=t:a.push(t),this._applyRulesChange(a),this._closePreviewDialog()}_renderRulesTable(e,t=false){const a=this._getSortedRules(e),s=d(i=>this._sortColumn!==i?"mdi:swap-vertical":this._sortDirection==="asc"?"mdi:arrow-up":"mdi:arrow-down","sortIcon");return r`
            <div class="table-wrapper">
                <table class="rules-table">
                    <thead>
                        <tr>
                            ${Os.map(([i,o])=>i?r`
                                <th class="sortable ${this._sortColumn===i?"sorted":""}"
                                    @click=${()=>this._handleSort(i)}>
                                    ${o}<ha-icon icon=${s(i)}></ha-icon>
                                </th>
                            `:r`<th>${o}</th>`)}
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${a.map(i=>{const o=i.enabled!==false,l=this._getActionsCount(i);return r`
                                <tr class=${t&&this._isTargetingCard(i,this.cardId)?"highlight":""}>
                                    <td class="mono rule-id">${i.id||"-"}</td>
                                    <td class="mono">
                                        ${i.priority??0}
                                        ${i.stop===true?r`<ha-icon class="stop-icon" icon="mdi:octagon" title="Stops lower-priority rules"></ha-icon>`:f}
                                    </td>
                                    <td>
                                        <span class="status">
                                            <span class="status-dot ${o?"enabled":""}"></span>
                                            ${o?"Enabled":"Disabled"}
                                        </span>
                                        ${i._pending?r`<div class="pending">${Ts[i._pending]}</div>`:f}
                                    </td>
                                    <td>
                                        <div class="mono">${this._getSourceCard(i)}</div>
                                        <div class="sub">${this._getSourceCardType(i)}</div>
                                    </td>
                                    <td class="mono muted">${this._getRuleTargets(i)}</td>
                                    <td class="muted">${this._getConditionSummary(i)}</td>
                                    <td>${l}</td>
                                    <td>${this._renderRowActions(i,o)}</td>
                                </tr>
                            `})}
                    </tbody>
                </table>
            </div>
        `}_renderRowActions(e,t){const a=d((s,i,o,l="")=>r`
            <ha-icon-button class=${l} .label=${s} title=${s} @click=${o}>
                <ha-icon icon=${i}></ha-icon>
            </ha-icon-button>
        `,"button");return r`
            <div class="row-actions">
                ${this._isOwnedRule(e)?a("Edit as YAML","mdi:code-braces",()=>this._handlePreview(e,true)):a("View rule","mdi:eye",()=>this._handlePreview(e))}
                ${a("Copy rule YAML","mdi:content-copy",()=>this._handleCopyYAML(e))}
                ${this._isOwnedRule(e)?r`
                    ${a("Edit rule","mdi:pencil",()=>this._handleEditRule(e))}
                    ${a(t?"Disable rule":"Enable rule",t?"mdi:toggle-switch":"mdi:toggle-switch-off",()=>this._handleToggleRule(e))}
                    ${a("Move up","mdi:arrow-up",()=>this._handleMoveUp(e))}
                    ${a("Move down","mdi:arrow-down",()=>this._handleMoveDown(e))}
                    ${a("Delete rule","mdi:delete",()=>this._handleDeleteRule(e),"danger")}
                `:f}
            </div>
        `}_renderPreviewDialog(){if(!this._previewRule)return f;const e=this._previewRule,t=this._previewEditable,a=this._getActionsCount(e),s=Object.fromEntries(Object.entries(e).filter(([o])=>!o.startsWith("_"))),i=[["Source card",`${this._getSourceCard(e)} (${this._getSourceCardType(e)})`],["Target",this._getRuleTargets(e)],["Conditions",this._getConditionSummary(e)],["Changes",`${a} change${a!==1?"s":""}`]];return r`
            <ha-dialog
                class="rule-details"
                .open=${this._previewDialogOpen}
                ?prevent-scrim-close=${t}
                @closed=${o=>{o.stopPropagation(),o.target===o.currentTarget&&this._closePreviewDialog()}}
                header-title=${t?`Edit ${e.id} as YAML`:e.id||"Rule"}>
                <div class="details">
                    <div class="details-inset">
                        ${i.map(([o,l])=>r`
                            <div class="info-row"><span class="label">${o}</span><span class="value">${l}</span></div>
                        `)}
                    </div>
                    ${t?r`<p class="hint">The whole rule: id, when, apply, priority, ... Ctrl+Space lists what can go next.</p>`:f}
                    <lcards-yaml-editor
                        .hass=${this.hass}
                        .schema=${Cs(ta(this.editor))}
                        .value=${T(s)}
                        .readOnly=${!t}>
                    </lcards-yaml-editor>
                    ${this._previewError?r`<div class="banner error">${this._previewError}</div>`:f}
                </div>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" @click=${()=>this._handleCopyYAML(e)}>
                        <ha-icon icon="mdi:content-copy" slot="start"></ha-icon>
                        Copy YAML
                    </ha-button>
                    ${t?r`
                        <ha-button slot="secondaryAction" appearance="plain" data-dialog="close">Cancel</ha-button>
                        <ha-button slot="primaryAction" variant="brand" @click=${()=>this._savePreviewYaml()}>
                            <ha-icon icon="mdi:check" slot="start"></ha-icon>
                            Save
                        </ha-button>
                    `:r`<ha-button slot="primaryAction" data-dialog="close">Close</ha-button>`}
                </ha-dialog-footer>
            </ha-dialog>
        `}render(){const e=this._rows(),t=e.filter(i=>i._pending!=="removed"&&this._isTargetingCard(i,this.cardId)),a=e.filter(i=>i._pending!=="removed"),s=a.filter(i=>i.enabled!==false).length;return r`
            <div class="rules-dashboard">
                ${H({icon:"mdi:format-list-checks",title:"Rules",description:"Rules change cards' settings while their conditions are met, on any card on the page.",stats:[{value:t.length,label:"targeting this card"},{value:a.length,label:"on this page"},{value:s,label:"enabled"}],actions:[{label:"Add rule",icon:"mdi:plus",onClick:d(()=>this._handleAddRule(),"onClick")},{label:"Rules guide",icon:"mdi:book-open-variant",onClick:d(()=>window.open(Ss,"_blank","noopener"),"onClick")}]})}

                <div class="banner info refresh-notice">
                    <ha-icon icon="mdi:information-outline"></ha-icon>
                    Rule changes show in the preview straight away and on the dashboard when you save the card.
                </div>

                <lcards-form-section
                    header="Rules targeting this card"
                    icon="mdi:target"
                    ?expanded=${true}>
                    ${t.length>0?this._renderRulesTable(t):r`<p class="hint empty">No rules target this card. Add one above, or write them on the YAML tab.</p>`}
                </lcards-form-section>

                <lcards-form-section
                    header="All rules on this page"
                    description="Rules that target this card are highlighted."
                    icon="mdi:format-list-bulleted"
                    ?expanded=${false}>
                    ${e.length>0?this._renderRulesTable(e,true):r`<p class="hint empty">No rules are registered on this page.</p>`}
                </lcards-form-section>
            </div>

            ${this._renderPreviewDialog()}
            ${this._renderEditDialog()}
        `}_renderEditDialog(){return r`
            <lcards-rule-editor-dialog
                .hass=${this.hass}
                .mode=${this._editMode}
                .rule=${this._editingRule}
                .open=${this._editDialogOpen}
                .editor=${this.editor}
                @save=${this._handleRuleSave}
                @cancel=${this._handleRuleDialogClose}>
            </lcards-rule-editor-dialog>
        `}};d(lt,"LCARdSRulesDashboard");let Ee=lt;customElements.get("lcards-rules-dashboard")||customElements.define("lcards-rules-dashboard",Ee);const Es=/\{\{\s*states\(\s*(['"])([a-z_]+\.[a-z0-9_]+)\1\s*\)\s*\}\}/,zs=new Set(["lcards-button","lcards-elbow","lcards-slider"]);function js(n){return/^text\.[^.[\]]+\.content$/.test(n)}d(js,"isTokenTextPath");function Ds(n,e){if(typeof n!="string"||n.includes("{%")||(n.match(/\{\{/g)??[]).length!==1)return null;const t=n.match(Es);if(!t)return null;const a=t[2],s=a===e,i=s?"{entity.state}":`{states.${a}.state}`;return{expression:t[0],entity:a,own:s,token:i,replaced:n.replace(t[0],i),message:`${t[0]} only reads a state: ${i} gives it in the browser, with no template subscription in each tab`+(s?"":` (add ${a} to triggers_update so the card follows it)`)+". A token shows the state as Home Assistant does (translated, with its unit); display_format: raw gives the plain state, as Jinja2 did"}}d(Ds,"plainJinjaStateHint");function aa({hass:n,config:e={},entity:t=null,variables:a={},theme:s}={}){return{entity:t,config:e,hass:n,states:n?.states,variables:{...e?.variables||{},...a},theme:s,displayFormat:"friendly"}}d(aa,"templateContext");function Ms(n){if(typeof n!="string"||!n)return false;const e=Ut.detectTemplateTypes(n);return e.hasJavaScript||e.hasTokens||e.hasDatasources||e.hasJinja2}d(Ms,"hasTemplate");function sa(n){if(typeof n!="string")return[];const e=Ut.detectTemplateTypes(n),t=[];return e.hasJavaScript&&t.push("JavaScript"),/\{theme:/.test(n)&&t.push("Theme"),/\{(?:datasource|ds):/.test(n)&&t.push("Data source"),/\{(?!theme:|datasource:|ds:|\{|%)[a-z_][\w.]*\}/i.test(n)&&t.push("Token"),e.hasJinja2&&t.push("Jinja2"),t}d(sa,"templateKinds");const Ns=[[/\{\{\s*theme:[^}]*\}\}/g,"Theme tokens use single braces: {theme:colors.text.onDark}"],[/\{(?:datasource|ds)\.[^}]*\}/g,"Data sources use a colon: {ds:name}"],[/\{(?:colors|typography|components|palette)\.[^}]*\}/g,"Missing the theme: prefix: {theme:colors.text.onDark}"]];function Ps(n){if(typeof n!="string")return[];const e=[];for(const[t,a]of Ns)for(const s of n.matchAll(t))e.push({match:s[0],message:a});return e}d(Ps,"templateMistakes");function Rs(n){const e=[],t=new Set(["type","rules","data_sources","grid_options","view_layout","visibility"]),a=String(n?.type??"").replace(/^custom:/,""),s=zs.has(a),i=d((o,l)=>{if(typeof o=="string"){const c=Ps(o),h=s&&js(l)?Ds(o,n?.entity):null;(Ms(o)||c.length)&&e.push({path:l,value:o,kinds:sa(o),mistakes:c,suggestion:h});return}if(Array.isArray(o)){o.forEach((c,h)=>i(c,`${l}[${h}]`));return}if(o&&typeof o=="object")for(const[c,h]of Object.entries(o))!l&&t.has(c)||i(h,l?`${l}.${c}`:c)},"walk");return i(n??{},""),e}d(Rs,"templateFields");function W(n){const e=[];for(const t of String(n).split(".")){const a=/^([^[\]]*)((?:\[\d+\])*)$/.exec(t);if(!a){e.push(t);continue}a[1]&&e.push(a[1]);for(const s of a[2].matchAll(/\[(\d+)\]/g))e.push(Number(s[1]))}return e}d(W,"pathSegments");function At(n,e,t){const a=W(e),s=d((i,o)=>{if(o===a.length)return t;const l=a[o],c=Array.isArray(i)?[...i]:{...i??{}};return c[l]=s(i?.[l],o+1),c},"set");return s(n,0)}d(At,"withValueAt");function Is(n){if(!String(n??"").trim())return{value:{},error:""};try{const e=Bt.load(n);return e==null?{value:{},error:""}:typeof e!="object"||Array.isArray(e)?{value:{},error:"Write name: value lines (a YAML mapping)."}:{value:e,error:""}}catch(e){return{value:{},error:`YAML error: ${String(e.message).split(`
`)[0]}`}}}d(Is,"parseTestValues");function ia(n){const e=String(n??""),t=[...e.matchAll(/\[\[\[[\s\S]*?\]\]\]/g),...e.matchAll(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g),...e.matchAll(/\{(?:theme|datasource|ds):[^}]*\}/g),...e.matchAll(/\{(?:entity|states|config|variables|hass)\.[^}]*\}/g),...e.matchAll(/\{(?:entity|states|config|variables|hass)\.[^{}]*$|\{(?:theme|datasource|ds):[^{}]*$/g)].map(a=>a[0]);return[...new Set(t)]}d(ia,"unresolvedParts");function Ot(n,e,t){const a=new Date().toISOString();return{entity_id:n,last_changed:a,last_updated:a,context:{id:"lcards-test",parent_id:null,user_id:null},...e??{},state:String(t?.state??e?.state??""),attributes:{...e?.attributes??{},...t?.attributes??{}}}}d(Ot,"testState");function Et({hass:n,entityId:e,test:t={}}){const a=t&&typeof t=="object"?t:{},s=d(u=>u&&typeof u=="object"&&!Array.isArray(u),"isObj"),i=e?n?.states?.[e]??null:null,o=s(a.entity)?Ot(e||"test.entity",i,a.entity):i,l={};if(s(a.states))for(const[u,p]of Object.entries(a.states))l[u]=Ot(u,n?.states?.[u],s(p)?p:{state:p});s(a.entity)&&e&&(l[e]=o);const c=Object.keys(l);return{hass:c.length?{...n,states:{...n?.states??{},...l}}:n,entity:o,variables:s(a.variables)?a.variables:{},ds:s(a.ds)?a.ds:{},testEntities:c}}d(Et,"withTestValues");const ze={"entity-state":{name:"The card's entity state",template:"{entity.state}",description:"The state, as Home Assistant shows it"},"entity-attribute":{name:"An attribute",template:"Brightness: {entity.attributes.brightness}",description:"Any attribute of the entity",test:{entity:{state:"on",attributes:{brightness:200}}}},"other-entity":{name:"Another entity's state",template:"Outside: {states.sensor.outdoor_temperature.state}",description:"Any entity, by its full ID",test:{states:{"sensor.outdoor_temperature":{state:"12.5",attributes:{unit_of_measurement:"°C"}}}}},datasource:{name:"A data source, formatted",template:"Core temperature: {ds:core_temp:.1f} °C",description:"A data source value with a number format",test:{ds:{core_temp:87.468}}},variables:{name:"A card variable",template:"Deck {variables.deck}: {variables.section}",description:"Values from the card's variables",test:{variables:{deck:7,section:"Sickbay"}}},"theme-token":{name:"A theme token",template:"{theme:colors.text.onDark}",description:"A value from the active LCARdS theme"},user:{name:"The current user",template:"Welcome aboard, {hass.user.name}",description:"Who is looking at the dashboard"},"js-conditional":{name:"JavaScript: a condition",template:"[[[ return entity.state === 'on' ? 'ACTIVE' : 'STANDBY' ]]]",description:"JavaScript with entity, states, variables, config, hass, theme and user",test:{entity:{state:"on",attributes:{}}}},"js-calculation":{name:"JavaScript: a calculation",template:"[[[ return Math.round(parseFloat(entity.state) * 1.8 + 32) + ' °F' ]]]",description:"Convert a Celsius reading to Fahrenheit",test:{entity:{state:"21",attributes:{unit_of_measurement:"°C"}}}},"jinja-state":{name:"Jinja2: a state",template:"{{ states('sun.sun') }}",description:"Home Assistant's own template engine (runs in Home Assistant)"},"jinja-conditional":{name:"Jinja2: a condition",template:"{% if is_state('sun.sun', 'above_horizon') %}Day watch{% else %}Night watch{% endif %}",description:"Jinja2 if / else"},mixed:{name:"Mixed: tokens, a data source and JavaScript",template:"{entity.state} · {ds:core_temp:.0f}° · [[[ return new Date().getHours() < 12 ? 'AM' : 'PM' ]]]",description:"All four kinds can share one string; they run in order JavaScript, tokens, data sources, Jinja2",test:{entity:{state:"on",attributes:{}},ds:{core_temp:87.4}}}};function Fs(){return Object.keys(ze)}d(Fs,"getExampleIds");const Bs=[{label:"entity.",detail:"the card's entity",type:"namespace"},{label:"states.",detail:"another entity",type:"namespace"},{label:"ds:",detail:"data source value",type:"namespace"},{label:"theme:",detail:"theme token",type:"namespace"},{label:"variables.",detail:"the card's variables",type:"namespace"},{label:"config.",detail:"card config",type:"namespace"},{label:"hass.user.name",apply:"hass.user.name}",detail:"current user",type:"property"}];function Be(n){if(n==null)return"";if(typeof n=="object")return Array.isArray(n)?`list (${n.length})`:"object";const e=String(n);return e.length>28?`${e.slice(0,27)}…`:e}d(Be,"preview");function j(n,e="}"){return!n||typeof n!="object"?[]:Object.entries(n).map(([t,a])=>a&&typeof a=="object"&&!Array.isArray(a)?{label:t,apply:`${t}.`,detail:"object",type:"namespace"}:{label:t,apply:`${t}${e}`,detail:Be(a),type:"property"})}d(j,"keyOptions");function je(n,e){return Object.entries(n||{}).map(([t,a])=>({label:t,apply:`${t}${e}`,detail:Be(a?.attributes?.friendly_name??a?.state),type:"variable"}))}d(je,"entityOptions");const zt=d(n=>[{label:"state",apply:"state}",detail:Be(n?.state),type:"property"},{label:"attributes.",detail:"attributes",type:"namespace"}],"stateParts");function Ls(n,e){if(!/[.:]/.test(n))return{offset:0,options:Bs};for(const l of["ds:","datasource:"])if(n.startsWith(l))return{offset:l.length,options:(e.datasources||[]).map(c=>({label:c,apply:`${c}}`,detail:"data source",type:"variable"}))};if(n.startsWith("theme:")){const l=n.slice(6).split(".");l.pop();let c=e.themeTokens;for(const h of l)c=c?.[h];return{offset:n.lastIndexOf(".")>=6?n.lastIndexOf(".")+1:6,options:j(c)}}if(n.startsWith("states.")){const l=n.slice(7),c=/^([a-z_]+\.[a-z0-9_]+)\.(.*)$/i.exec(l);if(!c)return{offset:7,options:je(e.states,".")};const h=e.states?.[c[1]],u=c[2].split("."),p=7+c[1].length+1;return u.length===1?{offset:p,options:zt(h)}:u[0]==="attributes"&&u.length===2?{offset:p+11,options:j(h?.attributes)}:null}const t=n.split("."),a=n.length-t[t.length-1].length,s=t.slice(0,-1),[i,...o]=s;if(i==="entity")return o.length===0?{offset:a,options:zt(e.entity)}:o.length===1&&o[0]==="attributes"?{offset:a,options:j(e.entity?.attributes)}:null;if(i==="variables"||i==="config"){let l=i==="variables"?e.variables:e.config;for(const c of o)l=l?.[c];return{offset:a,options:j(l)}}if(i==="hass"){if(o.length===0)return{offset:a,options:[{label:"user.",detail:"current user",type:"namespace"}]};if(o.length===1&&o[0]==="user")return{offset:a,options:[{label:"name",apply:"name}",detail:"user name",type:"property"}]}}return null}d(Ls,"tokenOptions");function Us(n,e={}){const t=/\b(?:states|is_state|state_attr|has_value)\(\s*['"]([\w.]*)$/.exec(n);if(t)return{from:n.length-t[1].length,options:je(e.states,"")};const a=n.lastIndexOf("[[[");if(a>=0&&n.indexOf("]]]",a)<0){const o=/(?:\b(entity\.attributes|variables)\.|states\[\s*['"])([\w.]*)$/.exec(n);if(!o)return null;const l=o[2],c=o[1]==="entity.attributes"?j(e.entity?.attributes,""):o[1]==="variables"?j(e.variables,""):je(e.states,"");return{from:n.length-l.length,options:c}}const s=/\{([^{}\s]*)$/.exec(n);if(!s||n[s.index-1]==="{"||s[1].startsWith("%"))return null;const i=Ls(s[1],e);return i?{from:s.index+1+i.offset,options:i.options}:null}d(Us,"templateCompletions");const jt=new Ta({regexp:/\[\[\[|\]\]\]|\{\{[^\n]*?\}\}|\{%[^\n]*?%\}|\{(?:theme|ds|datasource):[^{}\n]*\}|\{[a-z_][\w.]*\}/gi,decoration:d(n=>Aa.mark({class:n[0].startsWith("[[[")||n[0].startsWith("]]]")?"tpl-js":n[0].startsWith("{{")||n[0].startsWith("{%")?"tpl-jinja":"tpl-token"}),"decoration")}),Vs=Oa.fromClass(class{constructor(n){this.decorations=jt.createDeco(n)}update(n){this.decorations=jt.updateDeco(n,this.decorations)}},{decorations:d(n=>n.decorations,"decorations")}),ct=class ct2 extends _{static get properties(){return{value:{type:String},placeholder:{type:String},getCompletionData:{attribute:false}}}constructor(){super(),this.value="",this.placeholder="Type a template. Ctrl+Space lists what can go next.",this.getCompletionData=()=>({}),this._view=null,this._timer=null,this._updating=false}static get styles(){return b`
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
        `}render(){return r`<div class="mount" @keydown=${this._keepKeys}></div>`}_keepKeys(e){e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.stopPropagation(),e.key==="Escape"&&e.defaultPrevented&&e.stopPropagation()}firstUpdated(){const e=d(t=>{const a=t.state.doc.lineAt(t.pos),s=t.state.sliceDoc(Math.max(0,t.pos-400),t.pos),i=Us(s,this.getCompletionData?.()??{});if(!i)return null;const o=t.pos-(s.length-i.from);return o<a.from&&!t.explicit?null:{from:o,options:i.options,validFor:/^[\w.]*$/}},"source");this._view=new te({parent:this.renderRoot.querySelector(".mount")??void 0,state:Ea.create({doc:this.value??"",extensions:[ja(),te.lineWrapping,Da(this.placeholder),Ma({override:[e],activateOnTyping:true,maxRenderedOptions:40}),Na.of([...Pa,...Ra,...Ia]),za,Vs,te.updateListener.of(t=>{if(t.docChanged&&!this._updating&&this._schedule(),t.docChanged&&t.transactions.some(a=>a.isUserEvent("input.type"))){let a="";t.changes.iterChanges((s,i,o,l,c)=>{a=c.toString()}),/[.:{'"[]$/.test(a)&&queueMicrotask(()=>this._view&&ft(this._view))}})]})})}updated(e){e.has("value")&&this._view&&this.value!==this._view.state.doc.toString()&&(this._updating=true,this._view.dispatch({changes:{from:0,to:this._view.state.doc.length,insert:this.value??""}}),this._updating=false)}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._timer??void 0),this._view?.destroy(),this._view=null}_schedule(){clearTimeout(this._timer??void 0),this._timer=setTimeout(()=>this._emit(),300)}_emit(){this._timer=null;const e=this._view?.state.doc.toString()??this.value;this.value=e,this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:e},bubbles:true,composed:true}))}flush(){this._timer&&(clearTimeout(this._timer??void 0),this._emit())}insert(e,t=0){const a=this._view;if(!a)return;const{from:s,to:i}=a.state.selection.main;a.dispatch({changes:{from:s,to:i,insert:e},selection:{anchor:s+e.length+t}}),a.focus(),/[.:{]$/.test(e)&&t===0&&ft(a)}focus(){this._view?.focus()}};d(ct,"LCARdSTemplateEditor");let De=ct;customElements.get("lcards-template-editor")||customElements.define("lcards-template-editor",De);const Hs=z(M.templates),Ks=[{label:"Entity",text:"{entity."},{label:"Other entity",text:"{states."},{label:"Data source",text:"{ds:"},{label:"Theme",text:"{theme:"},{label:"Variable",text:"{variables."},{label:"JavaScript",text:"[[[ return  ]]]",caret:-4},{label:"Jinja2",text:"{{  }}",caret:-3}],Ys=[["{entity.state}","The card's entity (also entity.attributes.NAME)"],["{states.light.desk.state}","Any entity by its ID"],["{ds:name:.1f}","A data source value, with an optional number format"],["{theme:colors.text.onDark}","A theme token"],["{variables.NAME}","One of the card's variables"],["[[[ return ... ]]]","JavaScript: entity, states, variables, config, hass, theme, user"],["{{ states('sun.sun') }}","Jinja2, run by Home Assistant (test values don't apply)"]],qs={ok:{icon:"mdi:check-circle",text:"Resolved"},partial:{icon:"mdi:alert",text:"Resolved with gaps"},failed:{icon:"mdi:close-circle",text:"Didn't resolve"},empty:{icon:"mdi:circle-outline",text:"Empty result"}},dt=class dt2 extends _{static get properties(){return{hass:{type:Object},config:{type:Object},open:{type:Boolean},initialData:{type:Object},_template:{type:String,state:true},_path:{type:String,state:true},_entityId:{type:String,state:true},_testText:{type:String,state:true},_result:{type:Object,state:true},_evaluating:{type:Boolean,state:true}}}constructor(){super(),this.hass=void 0,this.config=void 0,this.open=false,this.initialData=null,this._template="",this._path="",this._entityId="",this._testText="",this._result=null,this._evaluating=false,this._run=0,this._subscriptions=new Map,this._seenStates=new Map}static get styles(){return[X,k,b`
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
        `]}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribeAll()}willUpdate(e){e.has("open")&&this.open&&this._reset()}updated(e){e.has("open")&&!this.open&&this._unsubscribeAll(),e.has("hass")&&this.open&&this._result&&this._usedStatesChanged()&&this._evaluate()}_reset(){const e=this.initialData||{};this._template=e.template??"",this._path=e.path??"",this._entityId=e.entity??this.config?.entity??"",this._testText="",this._result=null,this._evaluate()}get _test(){return Is(this._testText)}_dataSourceManager(e){const t=window.lcards?.core?.dataSourceManager;return{sources:t?.sources??new Map,getSource:d(a=>{if(e[a]!==void 0){const s=e[a];return{id:a,_isTest:true,getCurrentData:d(()=>({v:s,value:s,t:Date.now(),metadata:{}}),"getCurrentData"),subscribe:d(()=>()=>{},"subscribe"),unsubscribe(){}}}return t?.getSource?.(a)??null},"getSource")}}async _evaluate(){const e=this._template,t=++this._run;if(!e.trim()){this._result=null,this._syncSubscriptions([]);return}const{value:a}=this._test,s=Et({hass:this.hass,entityId:this._entityId,test:a}),i=Vt(e,{entityId:this._entityId});this._syncSubscriptions(i.datasources),this._evaluating=true;const o=performance.now();let l="",c="";try{const m=new Ht({hass:s.hass,context:aa({hass:s.hass,config:this.config??{},entity:s.entity,variables:s.variables,theme:window.lcards?.core?.themeManager?.getActiveTheme?.()}),dataSourceManager:this._dataSourceManager(s.ds)});l=String(await m.evaluateAsync(e)??"")}catch(m){c=m?.message??String(m),g.debug("[TemplateSandbox] Evaluation failed",{error:c})}if(t!==this._run)return;const h=this._used(i,s),u=ia(l),p=h.filter(m=>m.source==="missing"),v=c||u.length&&l.trim()===e.trim()?"failed":u.length||p.length?"partial":l.trim()?"ok":"empty";this._result={value:l,error:c,gaps:u,used:h,status:v,ms:Math.round(performance.now()-o)},this._rememberStates(i.entities),this._evaluating=false}_used(e,t){const a=[],s=t.hass?.states??{};for(const c of e.entities){const h=s[c];a.push({kind:"entity",icon:"mdi:home-outline",name:c,value:h?le(t.hass,h):"",source:h?t.testEntities.includes(c)?"test":"live":"missing"})}const i=window.lcards?.core?.dataSourceManager;for(const c of e.datasources){const h=t.ds[c]!==void 0,u=h?{v:t.ds[c]}:i?.getSource?.(c)?.getCurrentData?.();a.push({kind:"ds",icon:"mdi:database",name:c,value:u&&u.v!==void 0&&u.v!==null?String(u.v):"",source:h?"test":u?"live":"missing"})}const o=this.config?.variables??{};for(const c of e.variables){const h=t.variables[c]!==void 0,u=h?t.variables[c]:o[c];a.push({kind:"variable",icon:"mdi:variable",name:c,value:u===void 0?"":typeof u=="object"?JSON.stringify(u):String(u),source:h?"test":u!==void 0?"card":"missing"})}const l=window.lcards?.core?.themeManager;for(const c of e.themeTokens){const h=l?.getToken?.(c);a.push({kind:"theme",icon:"mdi:palette",name:c,value:h==null?"":typeof h=="object"?JSON.stringify(h):String(h),source:h==null?"missing":"theme"})}return a}_rememberStates(e){this._seenStates=new Map(e.map(t=>[t,this.hass?.states?.[t]]))}_usedStatesChanged(){for(const[e,t]of this._seenStates)if(this.hass?.states?.[e]!==t)return true;return false}_syncSubscriptions(e){const t=window.lcards?.core?.dataSourceManager;for(const[a,s]of this._subscriptions)e.includes(a)||(s?.(),this._subscriptions.delete(a));for(const a of e){if(this._subscriptions.has(a))continue;const s=t?.getSource?.(a);typeof s?.subscribe=="function"&&this._subscriptions.set(a,s.subscribe(()=>this._scheduleEvaluate()))}}_unsubscribeAll(){for(const e of this._subscriptions.values())e?.();this._subscriptions.clear(),clearTimeout(this._evalTimer)}_scheduleEvaluate(){clearTimeout(this._evalTimer),this._evalTimer=setTimeout(()=>this._evaluate(),250)}_completionData(){const{value:e}=this._test,t=Et({hass:this.hass,entityId:this._entityId,test:e}),a=window.lcards?.core?.dataSourceManager;return{entity:t.entity,states:t.hass?.states??{},datasources:[...new Set([...a?.sources?.keys?.()??[],...Object.keys(t.ds)])],themeTokens:window.lcards?.core?.themeManager?.getActiveTheme?.()?.tokens??{},variables:{...this.config?.variables??{},...t.variables},config:this.config??{}}}get _editor(){return this.renderRoot.querySelector("lcards-template-editor")}_onTemplate(e){e.stopPropagation(),this._template=e.detail.value,this._evaluate()}_insert(e,t=0){this._editor?.insert(e,t)}_loadExample(e){const t=ze[e];t&&(this._template=t.template,this._testText=t.test?T(t.test):"",this._evaluate())}_onEntity(e){e.stopPropagation(),this._entityId=e.detail.value??"",this._evaluate()}_onTestValues(e){e.stopPropagation(),this._testText=e.detail.value??"",this._scheduleEvaluate()}_close(){this.open=false,this.dispatchEvent(new CustomEvent("sandbox-closed",{bubbles:true,composed:true}))}_save(){this._editor?.flush(),this.dispatchEvent(new CustomEvent("template-save",{detail:{path:this._path,value:this._template},bubbles:true,composed:true})),this._close()}render(){return this.open?r`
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
                    <ha-button slot="secondaryAction" appearance="plain" @click=${()=>A(this._editor?.value??this._template)}>
                        <ha-icon icon="mdi:content-copy" slot="start"></ha-icon>
                        Copy template
                    </ha-button>
                    ${this._path?r`
                        <ha-button slot="secondaryAction" appearance="plain" data-dialog="close">Cancel</ha-button>
                        <ha-button slot="primaryAction" variant="brand" @click=${this._save}>
                            <ha-icon icon="mdi:check" slot="start"></ha-icon>
                            Save to ${this._path}
                        </ha-button>
                    `:r`<ha-button slot="primaryAction" data-dialog="close">Close</ha-button>`}
                </ha-dialog-footer>
            </ha-dialog>
        `:f}_renderEditor(){const e=sa(this._template);return r`
            <div class="editor-head">
                <h3>Template</h3>
                <div class="kinds">${e.map(t=>r`<span class="kind">${t}</span>`)}</div>
            </div>
            <lcards-template-editor
                .value=${this._template}
                .getCompletionData=${()=>this._completionData()}
                @value-changed=${this._onTemplate}>
            </lcards-template-editor>
            <div class="inserts">
                <span class="hint">Insert</span>
                ${Ks.map(t=>r`
                    <ha-button size="s" appearance="outlined" variant="brand" @click=${()=>this._insert(t.text,t.caret??0)}>${t.label}</ha-button>
                `)}
            </div>
            <div class="examples">
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Load an example"}
                    .required=${false}
                    .selector=${{select:{mode:"dropdown",options:Fs().map(t=>({value:t,label:ze[t].name}))}}}
                    .value=${""}
                    @value-changed=${t=>{t.stopPropagation(),t.detail.value&&this._loadExample(t.detail.value)}}>
                </ha-selector>
            </div>
        `}_renderContext(){const e=this._entityId?this.hass?.states?.[this._entityId]:null,{error:t}=this._test;return r`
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
                    ${this._entityId?e?`Live: ${le(this.hass,e)} · ${Object.keys(e.attributes??{}).length} attributes`:`${this._entityId} isn't in Home Assistant: give it test values below.`:"No entity: {entity.…} has nothing to read."}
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
                ${t?r`<div class="banner error test-error">${t}</div>`:f}
            </lcards-form-section>
        `}_renderResult(){const e=this._result;if(!e)return r`
                <div class="result">
                    <div class="value placeholder">The result shows here as you type.</div>
                </div>
            `;const t=qs[e.status];return r`
            <div class="result">
                <div class="status ${e.status}">
                    <ha-icon icon=${t.icon}></ha-icon>
                    ${t.text}
                    <span class="time">${this._evaluating?"Running…":`${e.ms} ms`}</span>
                </div>
                <div class="value">${e.error||e.value||" "}</div>
                ${e.gaps.length?r`
                    <ul class="gaps">${e.gaps.map(a=>r`<li>Not resolved: <code>${a}</code></li>`)}</ul>
                `:f}
            </div>
        `}_renderUsed(){const e=this._result?.used??[];return e.length?r`
            <lcards-form-section header="What it used" icon="mdi:link-variant" ?expanded=${true}>
                <table class="used">
                    ${e.map(t=>r`
                        <tr>
                            <td><ha-icon icon=${t.icon}></ha-icon></td>
                            <td class="name">${t.name}</td>
                            <td class="val">
                                ${t.kind==="theme"&&Re(t.value)?r`<span class="swatch" style=${B({background:t.value})}></span>`:f}
                                ${t.value||"-"}
                            </td>
                            <td><span class="src ${t.source==="card"||t.source==="theme"?"live":t.source}">${t.source}</span></td>
                        </tr>
                    `)}
                </table>
            </lcards-form-section>
        `:f}_renderSyntax(){return r`
            <lcards-form-section header="Syntax" icon="mdi:code-braces" ?expanded=${!this._template}>
                <div class="syntax">
                    ${Ys.map(([e,t])=>r`
                        <button @click=${()=>this._insert(e)} title="Insert">
                            <code>${e}</code><span>${t}</span>
                        </button>
                    `)}
                </div>
                <p class="docs"><a href=${Hs} target="_blank" rel="noopener">Templates guide</a></p>
            </lcards-form-section>
        `}};d(dt,"LCARdSTemplateSandbox");let Me=dt;customElements.get("lcards-template-sandbox")||customElements.define("lcards-template-sandbox",Me);const ht=class ht2 extends _{static get properties(){return{editor:{type:Object},config:{type:Object},hass:{type:Object},_rows:{type:Array,state:true},_sandboxOpen:{type:Boolean,state:true},_sandboxInitialData:{type:Object,state:true}}}constructor(){super(),this.editor=void 0,this.config=void 0,this.hass=void 0,this._rows=[],this._sandboxOpen=false,this._sandboxInitialData=null,this._run=0,this._seenStates=new Map}static get styles(){return[k,V,b`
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
        `]}updated(e){e.has("config")?this._discover():e.has("hass")&&this._statesChanged()&&this._evaluate()}_discover(){this._rows=Rs(this.config??{}).map(e=>({...e,status:"pending",result:""})),this._evaluate()}async _evaluate(){const e=++this._run,t=this.config??{},a=t.entity?this.hass?.states?.[t.entity]??null:null,s=new Set,i=await Promise.all(this._rows.map(async o=>{Vt(o.value,{entityId:t.entity}).entities.forEach(l=>s.add(l));try{const l=new Ht({hass:this.hass,context:aa({hass:this.hass,config:t,entity:a,theme:window.lcards?.core?.themeManager?.getActiveTheme?.()}),dataSourceManager:window.lcards?.core?.dataSourceManager}),c=String(await l.evaluateAsync(o.value)??""),h=ia(c),u=h.length&&c.trim()===o.value.trim()?"failed":h.length?"partial":"ok";return{...o,result:c,status:u}}catch(l){return g.debug("[TemplateEvaluationTab] Evaluation failed",{path:o.path,error:l?.message}),{...o,result:l?.message??String(l),status:"failed"}}}));e===this._run&&(this._seenStates=new Map([...s].map(o=>[o,this.hass?.states?.[o]])),this._rows=i)}_statesChanged(){for(const[e,t]of this._seenStates)if(this.hass?.states?.[e]!==t)return true;return false}render(){const e=new Set(this._rows.flatMap(a=>a.kinds)),t=this._rows.filter(a=>a.status==="failed"||a.status==="partial"||a.mistakes.length).length;return r`
            ${H({icon:"mdi:code-braces-box",title:"Templates",description:"Every template in this card's config, evaluated live. Test one, or try new ones, in the sandbox.",stats:[{value:this._rows.length,label:this._rows.length===1?"field with a template":"fields with templates"},{value:e.size,label:e.size===1?"kind":"kinds"},...t?[{value:t,label:t===1?"needs a look":"need a look"}]:[]],actions:[{label:"Open sandbox",icon:"mdi:flask-outline",onClick:d(()=>this._openSandbox(),"onClick")}]})}
            ${this._rows.length?r`
                <div class="fields">${this._rows.map(a=>this._renderRow(a))}</div>
            `:r`<p class="hint empty">No templates in this card's config yet. Try one in the sandbox.</p>`}
            <lcards-template-sandbox
                .hass=${this.hass}
                .config=${this.config}
                .open=${this._sandboxOpen}
                .initialData=${this._sandboxInitialData}
                @sandbox-closed=${this._handleSandboxClosed}
                @template-save=${this._handleSave}>
            </lcards-template-sandbox>
        `}_renderRow(e){const t={ok:"mdi:check-circle",partial:"mdi:alert",failed:"mdi:close-circle",pending:"mdi:timer-sand"}[e.status];return r`
            <div class="field">
                <div class="field-head">
                    <span class="path">${e.path}</span>
                    ${e.kinds.map(a=>r`<span class="kind">${a}</span>`)}
                    <div class="actions">
                        <ha-icon-button .label=${"Copy template"} title="Copy template" @click=${()=>A(e.value)}>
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
                ${e.mistakes.map(a=>r`<div class="mistake"><code>${a.match}</code>: ${a.message}</div>`)}
                ${e.suggestion?this._renderSuggestion(e):""}
            </div>
        `}_renderSuggestion(e){const t=e.suggestion;return r`
            <div class="suggestion">
                <ha-icon icon="mdi:lightbulb-outline"></ha-icon>
                <div class="suggestion-body">
                    <span class="suggestion-text">
                        This only reads a state: <code>${t.token}</code> gives it in the browser,
                        with no template kept open with Home Assistant in each tab.
                        ${t.own?"":r`The card follows ${t.entity} through <code>triggers_update</code>, which this adds.`}
                        A token shows the state as Home Assistant does (translated, with its unit); set the field's display format to raw for the plain state.
                    </span>
                    <ha-button size="s" appearance="plain" @click=${()=>this._applySuggestion(e)}>Use the token</ha-button>
                </div>
            </div>
        `}_applySuggestion(e){const t=e.suggestion;if(!t||!this.editor?._updateConfig)return;const a=this.editor.config??this.config??{},s=W(e.path)[0],i=At(a,e.path,t.replaced),o={[s]:i[s]};if(!t.own){const l=Array.isArray(a.triggers_update)?a.triggers_update:[];l.includes(t.entity)||(o.triggers_update=[...l,t.entity])}this.editor._updateConfig(o),g.debug("[TemplateEvaluationTab] Applied token suggestion to",e.path)}_openSandbox(e={}){this._sandboxInitialData={entity:this.config?.entity,...e},this._sandboxOpen=true}_handleSandboxClosed(){this._sandboxOpen=false,this._sandboxInitialData=null}_handleSave(e){const{path:t,value:a}=e.detail??{};if(!t||!this.editor?._updateConfig)return;const s=W(t)[0],i=At(this.editor.config??this.config??{},t,a);this.editor._updateConfig({[s]:i[s]}),g.debug("[TemplateEvaluationTab] Saved template to",t)}};d(ht,"LCARdSTemplateEvaluationTab");let Ne=ht;customElements.get("lcards-template-evaluation-tab")||customElements.define("lcards-template-evaluation-tab",Ne);const J={card_defaults:{label:"Card defaults",icon:"mdi:cog"},theme_defaults:{label:"Theme defaults",icon:"mdi:palette"},user_config:{label:"Your config",icon:"mdi:account"}},G={"built-in":{label:"Built-in default",icon:"mdi:cog-outline"},component:{label:"Component",icon:"mdi:puzzle"},"component-preset":{label:"Component preset",icon:"mdi:puzzle-star"},range:{label:"Range",icon:"mdi:arrow-expand-horizontal"},"preset-default":{label:"Preset default",icon:"mdi:package-variant"},state:{label:"State branch",icon:"mdi:toggle-switch"}},oe={override:{label:"Override",icon:"mdi:account-edit"},lookup:{label:"Theme token",icon:"mdi:palette"},reference:{label:"Refers to",icon:"mdi:arrow-right"},computed:{label:"Computed",icon:"mdi:function-variant"},"css-var":{label:"CSS variable",icon:"mdi:variable"},value:{label:"Value on this card",icon:"mdi:eyedropper"},missing:{label:"Not in the theme",icon:"mdi:alert"},circular:{label:"Circular reference",icon:"mdi:alert"}},Ws=[{value:"all",label:"All fields"},{value:"changed",label:"Changed from defaults"},{value:"rules",label:"Set by rules now"},{value:"templates",label:"Templates"},{value:"tokens",label:"Theme tokens"},{value:"runtime",label:"Set by the card"}];function ne(n){if(J[n])return J[n].label;if(G[n])return G[n].label;if(n==="rules")return"Rule";const e=/^(preset|component)_(.+)$/.exec(n??"");return e?`${e[1]==="preset"?"Preset":"Component"}: ${e[2]}`:n??""}d(ne,"layerLabel");function Dt(n){return J[n]?J[n].icon:G[n]?G[n].icon:n==="rules"?"mdi:format-list-checks":/^preset_/.test(n??"")?"mdi:package-variant-closed":/^component_/.test(n??"")?"mdi:puzzle":"mdi:circle-small"}d(Dt,"layerIcon");function Js(n){return n==="user_config"?"user":n==="rules"?"rule":/^preset|^component/.test(n??"")?"preset":n==="theme_defaults"?"theme":"card"}d(Js,"badgeClass");function C(n){if(n===void 0)return"(not set)";if(n===null)return"null";if(typeof n=="object")try{return JSON.stringify(n)}catch{return String(n)}return String(n)}d(C,"show");const Mt=Re,Nt=d(n=>/^[\w[\].-]+$/.test(n),"isFieldPath");function Gs(n,e){let t=n;for(const a of W(e)){if(t==null)return;t=t[a]}return t}d(Gs,"valueAt");const ut=class ut2 extends _{static get properties(){return{editor:{type:Object},config:{type:Object},hass:{type:Object},_provenance:{type:Object,state:true},_cardConfig:{type:Object,state:true},_open:{type:Boolean,state:true},_view:{type:String,state:true},_search:{type:String,state:true},_show:{type:String,state:true},_selected:{type:String,state:true},_selectedToken:{type:String,state:true},_live:{type:Boolean,state:true},_stale:{type:Boolean,state:true},_collapsed:{type:Object,state:true}}}constructor(){super(),this.editor=void 0,this.config=void 0,this.hass=void 0,this._provenance=null,this._provenanceTracker=null,this._card=void 0,this._cardConfig=null,this._open=false,this._view="fields",this._search="",this._show="all",this._selected="",this._selectedToken="",this._live=true,this._stale=false,this._collapsed=new Set,this._unsubscribe=null}static get styles(){return[X,k,V,b`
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
        `]}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribe?.(),this._unsubscribe=null,this._card=void 0}updated(e){e.has("config")&&this.config&&this._loadProvenance()}async _loadProvenance(){try{const e=this.config?window.lcards?.findCardByConfig?.(this.config):null;this._setCard(e&&typeof e.getProvenance=="function"?e:null)}catch(e){g.error("[ProvenanceTab] Failed to load provenance:",e),this._setCard(null)}}_setCard(e){e!==this._card&&(this._unsubscribe?.(),this._unsubscribe=e?.subscribeProvenance?.(()=>{this._live?this._read():this._stale=true})??null,this._card=e),this._read()}_read(){const e=this._card;this._provenance=e?e.getProvenance():null,this._provenanceTracker=e?._provenanceTracker??null,this._cardConfig=e?.config??null,this._stale=false}_fields(){const e=this._provenance;if(!e)return[];const t=new Map,a=d(s=>(t.has(s)||t.set(s,{path:s,layers:null,final:null,runtime:[],rule:null,template:null,tokens:[]}),t.get(s)),"get");for(const[s,i]of Object.entries(e.config?.field_sources??{})){const o=a(s);o.layers=typeof i=="string"?{[i]:void 0}:i.layers,o.final=typeof i=="string"?i:i.final}for(const[s,i]of Object.entries(e.runtime??{}))a(s).runtime=i;for(const[s,i]of Object.entries(e.rule_patches??{}))a(s).rule=i;for(const[s,i]of Object.entries(e.templates??{}))s.startsWith("template:")||(a(s).template=i);for(const[s,i]of Object.entries(e.theme_tokens??{}))for(const o of i.used_by_fields??[])Nt(o)&&a(o).tokens.push(s);for(const s of t.values())s.source=s.rule?"rules":s.final??(s.runtime.length?s.runtime[s.runtime.length-1].layer:null);return[...t.values()].sort((s,i)=>s.path.localeCompare(i.path))}_filtered(){const e=this._search.trim().toLowerCase(),t={all:d(()=>true,"all"),changed:d(a=>a.final==="user_config"||!!a.rule||!!a.template,"changed"),rules:d(a=>!!a.rule,"rules"),templates:d(a=>!!a.template,"templates"),tokens:d(a=>a.tokens.length>0,"tokens"),runtime:d(a=>a.runtime.length>0,"runtime")}[this._show]??(()=>true);return this._fields().filter(a=>t(a)&&(!e||a.path.toLowerCase().includes(e)))}_rows(e){const t={children:new Map};for(const o of e){const l=o.path.split(".");let c=t;l.forEach((h,u)=>{const p=l.slice(0,u+1).join(".");c.children.has(h)||c.children.set(h,{seg:h,path:p,children:new Map,field:null}),c=c.children.get(h)}),c.field=o}const a=[],s=!!this._search.trim()||this._show!=="all",i=d((o,l)=>{for(const c of[...o.children.values()].sort((h,u)=>h.seg.localeCompare(u.seg))){const h=c.children.size>0,u=s||!this._collapsed.has(c.path);a.push({...c,depth:l,folder:h,open:u}),h&&u&&i(c,l+1)}},"walk");return i(t,0),a}_tokens(){const e=this._search.trim().toLowerCase();return Object.entries(this._provenance?.theme_tokens??{}).map(([t,a])=>({path:t,...a})).filter(t=>!e||t.path.toLowerCase().includes(e)||(t.used_by_fields??[]).some(a=>a.toLowerCase().includes(e))).sort((t,a)=>t.path.localeCompare(a.path))}_concrete(e){return[...e?.resolution_chain??[]].reverse().find(s=>s.step==="value")?.value??e?.resolved_value}_openInspector(){this._loadProvenance(),this._open=true}_close(){this._open=false}_toggleLive(e){this._live=e.target.checked,this._live&&this._read()}_toggleFolder(e){const t=new Set(this._collapsed);t.has(e)?t.delete(e):t.add(e),this._collapsed=t}_selectField(e){this._view="fields",this._selected=e}_selectToken(e){this._view="tokens",this._selectedToken=e}render(){const e=this._provenance,t=this._fields();return r`
            ${H({icon:"mdi:layers-search",title:"Provenance",description:"Where each of this card's values comes from: its config and preset, the theme, rules, templates and the card itself.",stats:e?[{value:t.length,label:"fields"},{value:Object.keys(e.theme_tokens??{}).length,label:"theme tokens"},{value:new Set(Object.values(e.rule_patches??{}).map(a=>a.rule_id)).size,label:"rules applying now"},{value:t.filter(a=>a.template).length,label:"templates"}]:[],actions:[{label:"Open inspector",icon:"mdi:file-tree",onClick:d(()=>this._openInspector(),"onClick")}]})}
            ${!e&&this._card===null?r`<p class="hint">No rendered card for this config yet: provenance comes from the card editor's preview. Layout cards and the alert overlay don't record provenance.</p>`:f}
            ${this._open?this._renderInspector():f}
        `}_renderInspector(){const e=this._provenance,t=e?.context??{};return r`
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
                            ${e?this._view==="tokens"?this._renderTokenDetail():this._renderFieldDetail():r`<div class="placeholder"><ha-icon icon="mdi:card-search-outline"></ha-icon><p>No rendered card for this config.</p></div>`}
                        </div>
                    </div>
                </div>
                <ha-dialog-footer slot="footer">
                    <ha-button slot="primaryAction" data-dialog="close">Close</ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_renderHeadRow(e){return r`
            <div class="head-row">
                ${e.theme?r`<span class="chip">Theme: ${e.theme}</span>`:f}
                ${e.alert_mode&&e.alert_mode!=="green_alert"?r`<span class="chip alert">Alert mode: ${e.alert_mode}</span>`:f}
                ${e.token_overrides?r`<span class="chip">${e.token_overrides} token overrides</span>`:f}
                ${e.entity?r`<span class="chip">${e.entity}: ${e.entity_state??"-"}</span>`:f}
                <span class="live">
                    ${this._live?f:r`
                        <ha-icon-button class="refresh" .label=${"Refresh"} title="Refresh" @click=${()=>this._read()}>
                            <ha-icon icon=${this._stale?"mdi:refresh-circle":"mdi:refresh"}></ha-icon>
                        </ha-icon-button>
                    `}
                    <ha-switch class="live-switch" .checked=${this._live} @change=${this._toggleLive}>${this._live?"Live":this._stale?"Paused (changed)":"Paused"}</ha-switch>
                </span>
            </div>
        `}_renderLeft(){return r`
            <div class="left-head">
                <ha-input
                    class="search"
                    .value=${this._search}
                    .label=${this._view==="tokens"?"Search tokens or fields":"Search fields"}
                    @input=${e=>{this._search=e.target.value??""}}>
                </ha-input>
                ${this._view==="fields"?r`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Show"}
                        .required=${false}
                        .selector=${{select:{mode:"dropdown",options:Ws}}}
                        .value=${this._show}
                        @value-changed=${e=>{e.stopPropagation(),this._show=e.detail.value||"all"}}>
                    </ha-selector>
                `:f}
            </div>
            <div class="list">
                ${this._view==="tokens"?this._renderTokenList():this._renderFieldList()}
            </div>
        `}_renderFieldList(){const e=this._filtered();return e.length?this._rows(e).map(t=>r`
            <div class="row field-row ${t.field&&t.path===this._selected?"selected":""}"
                data-path=${t.path}
                style=${B({"--depth":String(t.depth)})}
                @click=${()=>t.folder&&!t.field?this._toggleFolder(t.path):this._selectField(t.path)}>
                ${t.folder?r`<ha-icon class="twisty" icon=${t.open?"mdi:chevron-down":"mdi:chevron-right"}
                        @click=${a=>{a.stopPropagation(),this._toggleFolder(t.path)}}></ha-icon>`:r`<span class="twisty"></span>`}
                <span class="name">${t.seg}</span>
                ${t.field?r`
                    <span class="marks">
                        ${t.field.template?r`<ha-icon icon="mdi:code-braces" title="Template"></ha-icon>`:f}
                        ${t.field.tokens.length?r`<ha-icon icon="mdi:palette" title="Theme token"></ha-icon>`:f}
                    </span>
                    <span class="badge ${Js(t.field.source)}">${ne(t.field.source)}</span>
                `:f}
            </div>
        `):r`<p class="hint empty">No fields match.</p>`}_renderTokenList(){const e=this._tokens();return e.length?e.map(t=>{const a=this._concrete(t);return r`
                <div class="row token-row ${t.path===this._selectedToken?"selected":""}" data-path=${t.path} @click=${()=>this._selectToken(t.path)}>
                    ${Mt(a)?r`<span class="swatch" style=${B({background:a})}></span>`:r`<ha-icon class="twisty" icon="mdi:palette"></ha-icon>`}
                    <span class="name">${t.path}</span>
                    <span class="badge" title="Fields using it">${(t.used_by_fields??[]).length}</span>
                </div>
            `}):r`<p class="hint empty">No theme tokens recorded for this card.</p>`}_renderFieldDetail(){const e=this._fields().find(o=>o.path===this._selected);if(!e)return r`<div class="placeholder"><ha-icon icon="mdi:cursor-default-click-outline"></ha-icon>
                <p>Select a field to see its value and how it got there.</p></div>`;const t=e.runtime.find(o=>o.layer==="state"),a=Gs(this._cardConfig,e.path),s=t?t.value:a!==void 0?a:e.rule?.patched_value??e.runtime[e.runtime.length-1]?.value,i=e.tokens.length?this._concrete(this._provenance.theme_tokens[e.tokens[0]]):void 0;return r`
            <div class="detail-title">
                <h3>${e.path}</h3>
                <ha-icon-button .label=${"Copy field path"} title="Copy field path" @click=${()=>A(e.path)}>
                    <ha-icon icon="mdi:content-copy"></ha-icon>
                </ha-icon-button>
            </div>
            <div class="now">
                <div class="label">Value now</div>
                <div class="value">${this._swatch(i??s)}${C(s)}</div>
                ${i!==void 0&&i!==s?r`<p class="hint">On this card: ${C(i)}</p>`:f}
            </div>
            <p class="trail-title">How it got here</p>
            <div class="trail">
                ${this._configSteps(e)}
                ${e.runtime.map(o=>this._runtimeStep(o))}
                ${e.tokens.map(o=>this._tokenStep(o))}
                ${e.template?this._templateStep(e.template):f}
                ${e.rule?this._ruleStep(e.rule):f}
            </div>
        `}_configSteps(e){return e.layers?(this._provenance.config?.merge_order??Object.keys(e.layers)).filter(a=>a in e.layers).map(a=>{const s=a===e.final&&!e.rule;return r`
                <div class="step config-step ${s?"wins":"overridden"}">
                    <ha-icon icon=${Dt(a)}></ha-icon>
                    <div>
                        <div class="what">${ne(a)}<span class="tag">${s?"sets it":"replaced below"}</span></div>
                        <div class="val">${this._swatch(e.layers[a])}${C(e.layers[a])}</div>
                    </div>
                </div>
            `}):f}_runtimeStep(e){const t=e.detail??{},a=[e.layer==="state"&&`branch "${t.state??"none"}" for state ${t.entityState??"-"}${t.classified?` (${t.classified})`:""}`,t.matchLight!==void 0&&`light colour ${t.matchLight}`,t.component&&`component ${t.component}`,t.preset&&`preset ${t.preset}`,t.token&&`from theme:${t.token}${t.fallback?" (not in the theme: the card's fallback)":""}`,t.from].filter(Boolean);return r`
            <div class="step runtime-step" data-layer=${e.layer}>
                <ha-icon icon=${Dt(e.layer)}></ha-icon>
                <div>
                    <div class="what">${ne(e.layer)}<span class="tag">applied by the card</span></div>
                    <div class="val">${this._swatch(e.value)}${C(e.value)}</div>
                    ${a.length?r`<div class="sub">${a.join(" · ")}</div>`:f}
                </div>
            </div>
        `}_tokenStep(e){const t=this._provenance.theme_tokens[e];return t?r`
            <div class="step token-step">
                <ha-icon icon="mdi:palette"></ha-icon>
                <div>
                    <div class="what">Theme token<span class="tag">${t.original_ref}</span></div>
                    <div class="chain">${(t.resolution_chain??[]).map(a=>this._chainLine(a))}</div>
                    <div class="sub"><button class="link" @click=${()=>this._selectToken(e)}>Open token</button></div>
                </div>
            </div>
        `:f}_templateStep(e){return r`
            <div class="step template-step">
                <ha-icon icon="mdi:code-braces"></ha-icon>
                <div>
                    <div class="what">Template<span class="tag">${e.processor}</span></div>
                    <div class="val">${e.original}</div>
                    <div class="sub">Result: ${C(e.processed)}</div>
                    ${e.dependencies?.length?r`<div class="sub">Uses: ${e.dependencies.join(", ")}</div>`:f}
                </div>
            </div>
        `}_ruleStep(e){return r`
            <div class="step rule-step wins">
                <ha-icon icon="mdi:format-list-checks"></ha-icon>
                <div>
                    <div class="what">Rule ${e.rule_id}<span class="tag">applying now</span></div>
                    <div class="val">${this._swatch(e.patched_value)}${C(e.patched_value)}</div>
                    <div class="sub">Was ${C(e.original_value)} · when ${e.rule_condition}</div>
                </div>
            </div>
        `}_chainLine(e){const t=oe[e.step]?.label??e.step,a=e.path??e.variable??e.expression;return r`
            <div class="val">
                ${this._swatch(e.value)}
                <span>${t}${e.scope?` (${e.scope})`:""}: ${a??""}${a&&e.value!==void 0?" → ":""}${e.value!==void 0?C(e.value):""}</span>
            </div>
        `}_swatch(e){return Mt(e)?r`<span class="swatch" style=${B({background:e})}></span>`:f}_renderTokenDetail(){const e=this._provenance.theme_tokens?.[this._selectedToken];if(!e)return r`<div class="placeholder"><ha-icon icon="mdi:palette-outline"></ha-icon>
                <p>Select a theme token to see how it resolves and where this card uses it.</p></div>`;const t=this._concrete(e);return r`
            <div class="detail-title">
                <h3>theme:${this._selectedToken}</h3>
                <ha-icon-button .label=${"Copy token"} title="Copy token" @click=${()=>A(`theme:${this._selectedToken}`)}>
                    <ha-icon icon="mdi:content-copy"></ha-icon>
                </ha-icon-button>
            </div>
            <div class="now">
                <div class="label">Value on this card</div>
                <div class="value">${this._swatch(t)}${C(t)}</div>
            </div>
            <p class="trail-title">How it resolves</p>
            <div class="trail">
                ${(e.resolution_chain??[]).map(a=>r`
                    <div class="step chain-step ${a.step==="value"||a.step==="override"?"wins":""}" data-step=${a.step}>
                        <ha-icon icon=${oe[a.step]?.icon??"mdi:circle-small"}></ha-icon>
                        <div>
                            <div class="what">${oe[a.step]?.label??a.step}${a.scope?r`<span class="tag">${a.scope} scope</span>`:f}</div>
                            <div class="val">${this._swatch(a.value)}${a.path??a.variable??a.expression??C(a.value)}${(a.path||a.variable||a.expression)&&a.value!==void 0?` → ${C(a.value)}`:""}</div>
                        </div>
                    </div>
                `)}
            </div>
            <p class="trail-title">Used by</p>
            <div class="uses">
                ${(e.used_by_fields??[]).map(a=>Nt(a)?r`<button @click=${()=>this._selectField(a)}>${a}</button>`:r`<span class="chip">${a}</span>`)}
            </div>
        `}};d(ut,"LCARdSProvenanceTab");let Pe=ut;customElements.get("lcards-provenance-tab")||customElements.define("lcards-provenance-tab",Pe);const pt=class pt2 extends _{static get properties(){return{hass:{type:Object},config:{type:Object},cardType:{type:String},_selectedTab:{type:Number,state:true},_yamlValue:{type:String,state:true},_validationErrors:{type:Array,state:true},_singletons:{type:Object,state:true},_schemaMissing:{type:Boolean,state:true},_developerSubTab:{type:Number,state:true}}}constructor(){super(),this.hass=void 0,this.lovelace=void 0,this.config={},this.cardType="",this._selectedTab=0,this._yamlValue="",this._validationErrors=[],this._singletons=null,this._isUpdatingYaml=false,this._configUpdateDebounce=null,this._schemaMissing=false,this._developerSubTab=0}static get styles(){return[Z,k,b`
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
        `]}setConfig(e){if(!e)throw new Error("Invalid configuration");g.debug("[LCARdSBaseEditor] setConfig called with:",e),this.config=typeof globalThis.structuredClone=="function"?globalThis.structuredClone(e):JSON.parse(JSON.stringify(e)),!this.config.type&&this.cardType&&(g.warn('[LCARdSBaseEditor] Config is missing required "type" property! Auto-restoring...'),this.config.type=`custom:lcards-${this.cardType}`,g.warn(`[LCARdSBaseEditor] Auto-restored type to: ${this.config.type}`)),this._yamlValue=T(this.config),this._validateConfig(),g.debug("[LCARdSBaseEditor] Config initialized:",{config:this.config,yaml:this._yamlValue}),window.lcards?.core&&(this._singletons=window.lcards.core),this.requestUpdate("config")}_handleChildConfigChange(e){e.stopPropagation();const t=e.detail?.config;t&&this._updateConfig(t)}_getTabDefinitions(){return[]}render(){const e=this._getTabDefinitions();return r`
            <div class="editor-container" @config-changed=${this._handleChildConfigChange}>
                ${this._schemaMissing?r`
                    <ha-alert alert-type="error" title="Schema Not Registered">
                        <p>
                            The schema for card type <code>${this.cardType}</code> is not registered.
                        </p>
                        <p>
                            <strong>For maintainers:</strong> Register a schema for this card type using:
                            <code>core.configManager.registerCardSchema('${this.cardType}', schema)</code>
                        </p>
                        <p>
                            See <a href=${z(M.buildingAnEditor)} target="_blank" rel="noopener">Building a Studio Editor</a>
                            for more information on schema registration.
                        </p>
                    </ha-alert>
                `:""}

                ${this._renderValidationErrors()}

                <!-- Using HA native tab components (Issue #82) -->
                <ha-tab-group @wa-tab-show=${this._handleTabChange}>
                    ${e.map((t,a)=>r`
                        <ha-tab-group-tab value="${a}" ?active=${this._selectedTab===a}>
                            ${t.label}
                        </ha-tab-group-tab>
                    `)}

                    ${e.map((t,a)=>r`
                        <div class="tab-panel" ?hidden=${this._selectedTab!==a}>
                            ${this._renderTabContent(t)}
                        </div>
                    `)}
                </ha-tab-group>
            </div>
        `}_renderTabContent(e){if(!e||!e.content)return r`<div>No content available</div>`;const t=e.docs??Fa(this.cardType,e.label);return r`
            ${t?r`
                <div class="tab-docs">
                    <a href=${z(t)} target="_blank" rel="noopener noreferrer">
                        Docs<ha-icon icon="mdi:open-in-new"></ha-icon>
                    </a>
                </div>
            `:""}
            ${e.content()}
        `}_handleTabChange(e){const t=e.target.activeTab?.getAttribute("value");t!=null&&(this._selectedTab=parseInt(t,10),this.requestUpdate())}_updateConfig(e,t="visual"){if(!e||typeof e!="object"){g.warn("[LCARdSBaseEditor] Invalid config updates:"+JSON.stringify(e));return}this.config,this.config=xa(this.config,e),this.config.type||(g.warn('[LCARdSBaseEditor] Config is missing required "type" property after merge! Auto-restoring...'),this.config.type=`custom:lcards-${this.cardType}`,g.warn(`[LCARdSBaseEditor] Auto-restored type to: ${this.config.type}`)),this._validateConfig(),t==="visual"&&!this._isUpdatingYaml&&(this._isUpdatingYaml=true,this._yamlValue=T(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false})),this._configUpdateDebounce&&clearTimeout(this._configUpdateDebounce),this._configUpdateDebounce=setTimeout(()=>{E(this,"config-changed",{config:this.config}),this._configUpdateDebounce=null},50)}_handleYamlChange(e){if(this._isUpdatingYaml)return;this._yamlValue=e.detail.value;const t=Ba(this._yamlValue);if(!t.valid){this._validationErrors=[{message:`YAML Syntax Error: ${t.error}`,line:t.lineNumber}],this.requestUpdate();return}try{const a=U(this._yamlValue),s=this._validateConfigWithSingleton(a);this._validationErrors=s.errors.map(i=>({path:i.field||"",message:i.message})),s.valid&&(this._isUpdatingYaml=true,this.config=a,E(this,"config-changed",{config:this.config}),requestAnimationFrame(()=>{this._isUpdatingYaml=false})),this.requestUpdate()}catch(a){this._validationErrors=[{message:`Parse Error: ${a.message}`}],this.requestUpdate()}}_validateConfigWithSingleton(e){const t=window.lcards?.core?.validationService,a=this._getSchema();return!t||!a?{valid:true,errors:[],warnings:[]}:t.validate(e,a,{cardType:this.cardType,source:"editor"})}_validateConfig(){const e=this._validateConfigWithSingleton(this.config),t=(e.errors||[]).map(s=>({path:s.field||"",message:s.message,severity:"error"})),a=(e.warnings||[]).map(s=>({path:s.field||"",message:s.message,severity:"warning"}));this._validationErrors=[...t,...a]}get _isLightEntity(){return typeof this.config?.entity=="string"&&this.config.entity.startsWith("light.")}_getSchema(){const e=window.lcards?.core?.configManager;if(!e)return g.warn("⚠️ [LCARdSBaseEditor] CoreConfigManager not available"),this._schemaMissing=true,{};const t=e.getCardSchema(this.cardType);return t?(this._schemaMissing=false,t):(g.warn(`⚠️ [LCARdSBaseEditor] No schema registered for card type: ${this.cardType}`),this._schemaMissing=true,{})}_getConfigValue(e){if(!e)return;const t=e.split(".");let a=this.config;for(const s of t){if(a==null)return;a=a[s]}return a}_setConfigValue(e,t){if(!e){g.warn("⚠️ [LCARdSBaseEditor] Cannot set config value with empty path");return}const a=e.split(".");if(a.some(c=>!isNaN(Number(c)))){const c=JSON.parse(JSON.stringify(this.config||{}));let h=c;for(let v=0;v<a.length-1;v++){const m=a[v];if(m==="__proto__"||m==="constructor"||m==="prototype")return;const x=a[v+1];!isNaN(Number(x))?Array.isArray(h[m])||(h[m]=[]):(!h[m]||typeof h[m]!="object")&&(h[m]={}),h=h[m]}const u=a[a.length-1];if(u==="__proto__"||u==="constructor"||u==="prototype")return;h[u]=t;const p=this.config;this.config=c,E(this,"config-changed",{config:this.config}),this.requestUpdate("config",p);return}const i={};let o=i;for(let c=0;c<a.length-1;c++){const h=a[c];if(h==="__proto__"||h==="constructor"||h==="prototype")return;o[h]={},o=o[h]}const l=a[a.length-1];l==="__proto__"||l==="constructor"||l==="prototype"||(o[l]=t,t==null||t===""?this._removeConfigPath(e):this._updateConfig(i))}_removeConfigPath(e){if(!e)return;const t=e.split(".");if(t.some(i=>i==="__proto__"||i==="constructor"||i==="prototype"))return;const a=JSON.parse(JSON.stringify(this.config||{}));let s=a;for(let i=0;i<t.length-1;i++){if(!s[t[i]])return;s=s[t[i]]}delete s[t[t.length-1]];for(let i=t.length-2;i>=0;i--){const o=t.slice(0,i+1);let l=a;for(let u=0;u<o.length-1;u++)l=l[o[u]];const c=o[o.length-1],h=l[c];if(h&&typeof h=="object"&&!Array.isArray(h))if(Object.keys(h).length===0)delete l[c];else break;else break}this._replaceConfig(a)}_replaceConfig(e){if(!e||typeof e!="object")return;const t=this.config;this.config=e,!this.config.type&&this.cardType&&(this.config.type=`custom:lcards-${this.cardType}`),this._validateConfig(),this._isUpdatingYaml||(this._yamlValue=T(this.config)),this._configUpdateDebounce&&(clearTimeout(this._configUpdateDebounce),this._configUpdateDebounce=null),E(this,"config-changed",{config:this.config}),this.requestUpdate("config",t)}_getSchemaForPath(e){if(!e)return null;const t=this._getSchema();if(!t||!t.properties)return null;const a=e.split(".");let s=t;for(const i of a){if(!isNaN(Number(i))&&s.type==="array"&&s.items){s=s.items;continue}if(s.properties&&s.properties[i]){s=s.properties[i];continue}if(s.patternProperties){let o=false,l=0,c=null;for(const[h,u]of Object.entries(s.patternProperties))try{new RegExp(h).test(i)&&(l++,o||(s=u,c=h,o=true))}catch(p){g.warn("⚠️ [LCARdSBaseEditor] Invalid regex in patternProperties:",h,p)}if(l>1&&g.warn(`[BaseEditor] Multiple patternProperties matched key "${i}"; using first match.`),o)continue}if(s.additionalProperties){if(typeof s.additionalProperties=="object"){s=s.additionalProperties;continue}else if(s.additionalProperties===true)return{type:["string","number","boolean","object","array"],description:"Additional property (no specific schema defined)"}}if(Array.isArray(s.oneOf)){let o=false;for(const l of s.oneOf)if(l&&l.properties&&l.properties[i]){s=l.properties[i],o=true;break}if(o)continue}return null}return s}_pathApplies(e){return Kt(e,t=>this._getSchemaForPath(t),t=>this._getConfigValue(t)??this._getSchemaForPath(t)?.default)}_whenHolds(e){return La(e,t=>{const a=t.replace(/^\//,"");return this._getConfigValue(a)??this._getSchemaForPath(a)?.default})}_renderValidationErrors(){if(!this._validationErrors||this._validationErrors.length===0)return r``;const e=this._validationErrors.filter(a=>a.severity==="error"),t=this._validationErrors.filter(a=>a.severity==="warning");return r`
            ${e.length>0?r`
                <ha-alert alert-type="error" title="Validation Errors (${e.length})">
                    <ul>
                        ${e.map(a=>r`
                            <li>${a.path?`${a.path}: `:""}${a.message}</li>
                        `)}
                    </ul>
                </ha-alert>
            `:""}

            ${t.length>0?r`
                <ha-alert alert-type="warning" title="Validation Warnings (${t.length})">
                    <ul>
                        ${t.map(a=>r`
                            <li>${a.path?`${a.path}: `:""}${a.message}</li>
                        `)}
                    </ul>
                </ha-alert>
            `:""}
        `}_renderFromConfig(e){if(!e)return r``;if(Array.isArray(e))return r`${e.map(t=>this._renderFromConfig(t))}`;if(e.when&&!this._whenHolds(e.when))return r``;switch(e.type){case"section":return this._renderConfigSection(e);case"grid":return this._renderConfigGrid(e);case"field":return this._renderConfigField(e);case"custom":return this._renderConfigCustom(e);default:return g.warn("⚠️ [LCARdSBaseEditor] Unknown config type:",e.type),r``}}_renderConfigSection(e){const{header:t="",description:a="",icon:s="",expanded:i=false,outlined:o=true,headerLevel:l="4",children:c=[]}=e;return r`
            <lcards-form-section
                header="${t}"
                description="${a}"
                icon="${s}"
                ?expanded=${i}
                ?outlined=${o}
                headerLevel="${l}">
                ${this._renderFromConfig(c)}
            </lcards-form-section>
        `}_renderConfigGrid(e){const{children:t=[]}=e;return r`
            <lcards-grid-layout>
                ${this._renderFromConfig(t)}
            </lcards-grid-layout>
        `}_renderConfigField(e){const{path:t,label:a="",helper:s=""}=e;return t?S.renderField(this,t,{label:a,helper:s}):(g.warn('⚠️ [LCARdSBaseEditor] Field config missing required "path":',e),r``)}_renderConfigCustom(e){const{render:t}=e;return typeof t!="function"?(g.warn('⚠️ [LCARdSBaseEditor] Custom config missing "render" function:',e),r``):t.call(this)}_renderTextPadding(e){const t=this._getSchemaForPath(e);return t&&Array.isArray(t.oneOf)?S.renderField(this,e,{label:"Padding"}):r`
            <lcards-object-editor
                .editor=${this}
                .config=${this.config}
                path="${e}"
                .properties=${["top","right","bottom","left"]}
                controlType="number"
                .controlConfig=${{min:0,max:100,mode:"box"}}
                columns="2">
            </lcards-object-editor>
        `}_renderFontConfig(e){return r`
            <lcards-form-section
                header="Font Settings"
                description="Configure font size, weight, and family"
                icon="mdi:format-text"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <lcards-grid-layout>
                    ${S.renderField(this,`${e}.font_size`,{label:"Font Size"})}

                    ${S.renderField(this,`${e}.font_weight`,{label:"Font Weight"})}

                    ${S.renderField(this,`${e}.font_family`,{label:"Font Family"})}
                </lcards-grid-layout>
            </lcards-form-section>
        `}_renderTextAlignment(e){return r`
            <lcards-form-section
                header="Text Alignment"
                description="Configure text alignment and positioning"
                icon="mdi:format-align-center"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <lcards-grid-layout>
                    ${S.renderField(this,`${e}.position`,{label:"Position"})}

                    ${S.renderField(this,`${e}.rotation`,{label:"Rotation"})}

                    ${S.renderField(this,`${e}.justify`,{label:"Horizontal Align"})}

                    ${S.renderField(this,`${e}.align`,{label:"Vertical Align"})}
                </lcards-grid-layout>
            </lcards-form-section>
        `}_getRangesAttributeOptions(e=this.config?.entity){return Ua(this.hass,e)}_renderRangesAttributeSelector(){if(!this._pathApplies("ranges_attribute"))return r``;const e=this.config?.entity,t=this.config?.ranges_attribute||"",a=[{value:"__none__",label:"(Use entity state)"},...this._getRangesAttributeOptions()];return r`
            <ha-selector
                .hass=${this.hass}
                .label=${"Range Attribute"}
                .helper=${'Attribute value compared against range conditions (above:/below:/between:). Select "(Use entity state)" to clear.'}
                .disabled=${!e}
                .selector=${{select:{mode:"dropdown",options:a,custom_value:true}}}
                .value=${t||"__none__"}
                @value-changed=${s=>{let i=(s.detail.value??"").trim();if(i==="__none__"||!i){this._removeConfigPath("ranges_attribute");return}i==="brightness"&&(i="brightness_pct"),this._setConfigValue("ranges_attribute",i)}}>
            </ha-selector>
        `}_getStateAttributeOptions(){const e=this.config?.entity,t=[];if(!e||!this.hass?.states?.[e])return t;const a=Object.keys(this.hass.states[e].attributes||{}).sort();for(const s of a)t.push({value:s,label:s});return t}_renderStateAttributeSelector(){if(!this._pathApplies("state_attribute"))return r``;const e=this.config?.entity,t=this.config?.state_attribute||"",a=e&&this.hass?.states?.[e]?Object.keys(this.hass.states[e].attributes||{}).sort().map(i=>({value:i,label:i})):[],s=[{value:"__none__",label:"(Use entity state)"},...a];return r`
            <ha-selector
                .hass=${this.hass}
                .label=${"State Attribute"}
                .helper=${'Attribute whose string value is matched against color-config keys (e.g. "fade", "true"). Select "(Use entity state)" to clear.'}
                .disabled=${!e}
                .selector=${{select:{mode:"dropdown",options:s,custom_value:true}}}
                .value=${t||"__none__"}
                @value-changed=${i=>{const o=(i.detail.value??"").trim();if(o==="__none__"||!o){this._removeConfigPath("state_attribute");return}this._setConfigValue("state_attribute",o)}}>
            </ha-selector>
        `}_renderStateClassificationElseSelector(){if(!this._pathApplies("state_classification"))return r``;const e=this.config?.state_classification?.else??"__none__",t=[{value:"__none__",label:"(Inactive, default)"},{value:"default",label:"Default"},{value:"active",label:"Active"},{value:"inactive",label:"Inactive"}];return r`
            <ha-selector
                .hass=${this.hass}
                .label=${"Unmapped State Class"}
                .helper=${'Style bucket for states not in the active/inactive lists. Use "Default" so custom zones reach your default colour instead of the preset inactive colour.'}
                .selector=${{select:{mode:"dropdown",options:t}}}
                .value=${e}
                @value-changed=${a=>{const s=(a.detail.value??"").trim();if(s==="__none__"||!s){const i={...this.config?.state_classification??{}};delete i.else,Object.keys(i).length===0?this._removeConfigPath("state_classification"):this._setConfigValue("state_classification",i);return}this._setConfigValue("state_classification",{...this.config?.state_classification??{},else:s})}}>
            </ha-selector>
        `}_buildConfigTab(e={}){const{infoMessage:t="Configure your LCARdS card settings.",modeSections:a=[],basicFields:s=[{path:"entity"},{path:"id",label:"Card ID",helper:"[Optional] Custom ID for targeting with rules and animations"},{path:"tags",label:"Tags",helper:"Select existing tags or type new ones for rule targeting"}],showBasicSection:i=true,basicSectionHeader:o="Card Identification",basicSectionDescription:l="Identification for rules engine targeting",basicSectionIcon:c="mdi:cog",basicSectionExpanded:h=false}=e,u=[{type:"custom",render:d(()=>r`
                    <lcards-message type="info" message="${t}"></lcards-message>
                `,"render")},...a];return i&&s.length>0&&u.push({type:"section",header:o,description:l,icon:c,expanded:h,outlined:true,children:s.map(p=>({type:"field",path:p.path,label:p.label||"",helper:p.helper||""}))}),u}_cleanConfigForMode(e,t,a=[]){const s=["type","entity","id","tap_action","hold_action","double_tap_action","style"],i={};return s.forEach(o=>{e[o]!==void 0&&(i[o]=e[o])}),a.forEach(o=>{e[o]!==void 0&&(i[o]=e[o])}),i}_renderLayoutCardHint(){return customElements.get("layout-card")?r`
            ${Sa({header:"Inside a custom:layout-card?",icon:"mdi:view-grid-outline",body:r`
                    <p>Cards can collapse to their minimum height in a <code>custom:layout-card</code> grid, and its
                        <code>card_margin</code> is ignored. Use LCARdS's own <strong>Layout Card</strong> instead:
                        change <code>type</code> to <code>custom:lcards-layout-card</code> and remove
                        <code>layout_type</code>. Your <code>layout</code> and <code>view_layout</code> keys stay the same.</p>
                    <div class="info-guide-links">
                        <a href=${z(M.sizingInLayoutCard)} target="_blank" rel="noopener noreferrer">Documentation</a>
                    </div>
                `})}
        `:r``}_renderDataSourcesTab(){return r`
            <lcards-datasource-editor-tab
                .editor=${this}
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-datasource-editor-tab>
        `}_renderRulesTab(){return r`
            <lcards-rules-dashboard
                .editor=${this}
                .cardId=${this.config.id||this.config.cardId||""}
                .hass=${this.hass}>
            </lcards-rules-dashboard>
        `}_renderTemplatesTab(){return r`
            <lcards-template-evaluation-tab
                .editor=${this}
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-template-evaluation-tab>
        `}_renderThemeTokensTab(){return r`
            <lcards-card-theme-tab
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-card-theme-tab>
        `}_renderProvenanceTab(){return r`
            <lcards-provenance-tab
                .editor=${this}
                .config=${this.config}
                .hass=${this.hass}>
            </lcards-provenance-tab>
        `}_renderDeveloperTab(){const e=this._developerSubTab||0,t=[{icon:"mdi:database",label:"Data Sources",render:d(()=>this._renderDataSourcesTab(),"render")},{icon:"mdi:format-list-checks",label:"Rules",render:d(()=>this._renderRulesTab(),"render")},{icon:"mdi:palette-swatch",label:"Theme",render:d(()=>this._renderThemeTokensTab(),"render")},{icon:"mdi:layers-search",label:"Provenance",render:d(()=>this._renderProvenanceTab(),"render")},{icon:"mdi:code-braces-box",label:"Templates",render:d(()=>this._renderTemplatesTab(),"render")}];return r`
            <p class="hint main-engineering-hint">
                This card's data sources, rules, theme tokens, templates, and where each setting comes from.
            </p>

            <ha-tab-group @wa-tab-show=${this._handleDeveloperSubTabChange}>
                ${t.map((a,s)=>r`
                    <ha-tab-group-tab value=${String(s)} ?active=${e===s}>
                        <ha-icon icon=${a.icon}></ha-icon>
                        ${a.label}
                    </ha-tab-group-tab>
                `)}
                <!-- Only the active sub-tab is rendered (the others would poll and load for nothing). -->
                <div class="tab-panel">${t[e]?.render()}</div>
            </ha-tab-group>
        `}_handleDeveloperSubTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t!==null&&(this._developerSubTab=parseInt(t,10),this.requestUpdate())}_getUtilityTabs(){return[{label:"🖖 Main Engineering",content:d(()=>this._renderDeveloperTab(),"content")},{label:"YAML",content:d(()=>this._renderYamlTab(),"content")}]}_renderZonesTab(){const e=this.config?.zones||{},t=this.config?.debug_zones===true;return r`
            <lcards-form-section
                header="Custom Zones"
                icon="mdi:vector-rectangle"
                ?expanded=${true}>
                <lcards-zone-list-editor
                    .zones=${e}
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
        `}_renderSoundTab(e=["card_tap","card_hold","card_double_tap","card_hover","card_denied"]){return r`
            <lcards-card-sound-tab
                .editor=${this}
                .hass=${this.hass}
                .events=${e}
            ></lcards-card-sound-tab>
        `}_renderYamlTab(){return r`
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
        `}};d(pt,"LCARdSBaseEditor");let Pt=pt;export{S as L,Pt as a,es as b,qa as e,E as f,Ua as g,ts as n,X as s};
//# sourceMappingURL=LCARdSBaseEditor-B7MX4cON.js.map
