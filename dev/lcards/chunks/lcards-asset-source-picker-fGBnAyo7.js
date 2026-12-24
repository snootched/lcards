var p=Object.defineProperty;var r=(o,e)=>p(o,"name",{value:e,configurable:true});import{i as m,A as u,b as n,g as b}from"./lcards-main-DwGTr9sB.js";import"./lcards-sound-source-selector-C3vtF4OW.js";function f(o){const e=window.lcards?.core?.assetManager;if(!e)return[];const t=new Map;for(const i of o){let a=[];try{a=e.listAssets?.(i)??[]}catch{a=[]}for(const l of a){const s=e.getMetadata?.(i,l);!s?.pack||t.has(l)||t.set(l,s.label?`${s.label} (${l})`:l)}}return[...t].sort((i,a)=>i[0].localeCompare(a[0])).map(([i,a])=>({value:`builtin:${i}`,label:a}))}r(f,"assetLibraryOptions");function d(o,e={}){const t=typeof o=="string"?o:"";return e.none&&(t===""||t==="none")?"none":t.startsWith("builtin:")?"asset":t.startsWith("media-source://")?"media":e.bareKeys&&t&&!t.includes("/")&&!t.includes(":")?"asset":"custom"}r(d,"sourceMode");const c=class c2 extends m{static get properties(){return{hass:{attribute:false},value:{type:String},assetTypes:{attribute:false},assetOptions:{attribute:false},accept:{attribute:false},label:{type:String},assetLabel:{type:String},assetHelper:{type:String},customLabel:{type:String},customHelper:{type:String},mediaHelper:{type:String},noneLabel:{type:String},bareKeys:{type:Boolean},disabled:{type:Boolean},_mode:{state:true}}}constructor(){super(),this.hass=null,this.value="",this.assetTypes=["image","svg"],this.assetOptions=null,this.accept=["image/*"],this.label="Source",this.assetLabel="Built-in file",this.assetHelper="",this.customLabel="Path or URL",this.customHelper="A file in /config/www as /local/..., or an https:// URL.",this.mediaHelper="Browse the Home Assistant media library.",this.noneLabel="",this.bareKeys=false,this.disabled=false,this._mode=void 0}get _opts(){return{none:!!this.noneLabel,bareKeys:this.bareKeys}}willUpdate(e){(this._mode===void 0||e.has("value")&&!(this._mode==="custom"&&!this.value))&&(this._mode=d(this.value,this._opts))}get _options(){return this.assetOptions??f(this.assetTypes)}_emitValue(e){this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:e},bubbles:true,composed:true}))}_setMode(e){const t=this._mode;if(e!==t){if(this._mode=e,e==="asset"&&d(this.value,this._opts)!=="asset"){const i=this._options[0]?.value;i&&this._emitValue(i)}else e==="none"&&this._emitValue("none");this.dispatchEvent(new CustomEvent("mode-changed",{detail:{mode:e,previous:t},bubbles:true,composed:true}))}}render(){const e=this._mode??"custom",t=typeof this.value=="string"?this.value:"",i=[...Array.isArray(this.assetOptions)&&this.assetOptions.length===0?[]:[{value:"asset",label:"Asset library"}],{value:"custom",label:"Custom path"},{value:"media",label:"Browse Home Assistant media"},...this.noneLabel?[{value:"none",label:this.noneLabel}]:[]],a=this._options,l=e==="custom"&&t.startsWith("http:")&&typeof location<"u"&&location.protocol==="https:";return n`
      <ha-selector class="mode" .hass=${this.hass} ?disabled=${this.disabled}
        .selector=${{select:{mode:"dropdown",options:i}}}
        .value=${e} .label=${this.label}
        @value-changed=${s=>{s.stopPropagation(),this._setMode(s.detail.value)}}
      ></ha-selector>
      ${e==="asset"?n`
        <ha-selector class="asset" .hass=${this.hass} ?disabled=${this.disabled}
          .selector=${{select:{mode:"dropdown",custom_value:a.length>=10,options:a}}}
          .value=${a.some(s=>s.value===t)||this.bareKeys?t:a[0]?.value??""}
          .label=${this.assetLabel} .helper=${this.assetHelper}
          @value-changed=${s=>{s.stopPropagation(),this._emitValue(s.detail.value)}}
        ></ha-selector>`:e==="media"?n`
        <ha-selector class="media" .hass=${this.hass} ?disabled=${this.disabled}
          .selector=${{media:{accept:this.accept}}}
          .value=${t.startsWith("media-source://")?{media_content_id:t,media_content_type:""}:void 0}
          .label=${"Home Assistant media"} .helper=${this.mediaHelper}
          @value-changed=${s=>{s.stopPropagation(),this._emitValue(s.detail.value?.media_content_id??"")}}
        ></ha-selector>`:e==="custom"?n`
        <ha-selector class="custom" .hass=${this.hass} ?disabled=${this.disabled}
          .selector=${{text:{}}}
          .value=${this.noneLabel&&t==="none"?"":t}
          .label=${this.customLabel} .helper=${this.customHelper}
          @value-changed=${s=>{s.stopPropagation(),this._emitValue(s.detail.value??"")}}
        ></ha-selector>`:u}
      ${l?n`<lcards-message type="warning"
        .message=${"http:// URLs are blocked as mixed content when Home Assistant is served over HTTPS. Use an https:// URL or a /local/ path instead."}></lcards-message>`:u}
    `}static get styles(){return b`
      :host { display: flex; flex-direction: column; gap: var(--ha-space-3); }
      ha-selector { display: block; width: 100%; }
    `}};r(c,"LCARdSAssetSourcePicker");let h=c;customElements.get("lcards-asset-source-picker")||customElements.define("lcards-asset-source-picker",h);
//# sourceMappingURL=lcards-asset-source-picker-fGBnAyo7.js.map
