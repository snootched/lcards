var Le=Object.defineProperty;var p=(x,e)=>Le(x,"name",{value:e,configurable:true});import{i as ke,g as xe,_ as U,$ as ee,a0 as Ne,a1 as W,a2 as Pe,a3 as Fe,b as o,a4 as Ce,a5 as Me,A as C,a6 as j,a7 as Re,Q as R,V as H,D as Be,a8 as ze,l as L,a9 as X,aa as K,t as ge,ab as F,ac as fe,ad as M,ae as Ve,af as He,a as je,s as me,ag as qe,ah as Ie,ai as Ue,o as We,m as Ge}from"./lcards-main-DwGTr9sB.js";import{f as te,b as Ye,s as Je,L as N,r as be,n as Xe,a as Ke}from"./LCARdSBaseEditor-DTEv-Ma0.js";import{c as Ze}from"./lcards-yaml-editor-I_tgmrOx.js";import{e as Se,m as Qe,r as ye}from"./lcards-sound-source-selector-C3vtF4OW.js";import"./lcards-form-section-BuyXo6GG.js";import{a as et}from"./lcards-color-picker-C8Olu9zP.js";import{r as tt}from"./target-filter-1VbYqQHG.js";import{A as at}from"./sankey-CucbYjHj.js";import{r as st}from"./filter-chips-DZ8GrePw.js";import"./lcards-asset-source-picker-fGBnAyo7.js";import"./lcards-color-list-8S36F70F.js";const _e=[{value:"history",label:"Entity history"},{value:"statistics",label:"Entity long-term statistics"},{value:"datasource",label:"Data source"}],rt=["mean","min","max","sum","state","change"],it={mean:"Average (mean)",min:"Lowest (min)",max:"Highest (max)",sum:"Total meter reading (sum)",state:"Meter state (state)",change:"Change in the period (change)"},ot=[{value:"5minute",label:"5 minutes"},{value:"hour",label:"Hour"},{value:"day",label:"Day"},{value:"week",label:"Week"},{value:"month",label:"Month"}],nt=[{value:"",label:"(No grouping)"},{value:"avg",label:"Average"},{value:"min",label:"Minimum"},{value:"max",label:"Maximum"},{value:"first",label:"First"},{value:"last",label:"Last"},{value:"sum",label:"Sum"},{value:"median",label:"Median"},{value:"delta",label:"Delta (last minus first)"},{value:"diff",label:"Difference from previous bucket"},{value:"minmax",label:"Min/max band (range area)"},{value:"box",label:"Box plot values"},{value:"ohlc",label:"Open/high/low/close (candlestick)"}],lt=[{value:"last",label:"Repeat last value"},{value:"null",label:"Leave a gap"},{value:"zero",label:"Zero"}],dt=[{value:"",label:"(Same as chart type)"},{value:"line",label:"Line"},{value:"area",label:"Area"},{value:"column",label:"Column"},{value:"scatter",label:"Scatter"}],ct=[{value:"min",label:"Lowest"},{value:"max",label:"Highest"},{value:"average",label:"Average"},{value:"last",label:"Latest"}],ht=[{value:"",label:"(Chart default)"},{value:"smooth",label:"Smooth"},{value:"straight",label:"Straight"},{value:"stepline",label:"Step"},{value:"monotoneCubic",label:"Monotone"}],Z={minmax:"rangeArea",box:"boxPlot",ohlc:"candlestick"},I=new Set(["line","area","bar","column","scatter"]);function Te(x){const e=p((t,s="1h",a="null")=>({group_by:{func:t,duration:s,fill:a}}),"group");switch(x){case"candlestick":return e("ohlc");case"boxPlot":return e("box");case"rangeArea":return e("minmax");case"heatmap":case"column":case"bar":return e("avg","1h","last");case"themeRiver":return e("avg","30min","last");case"calendar":return{statistics:{type:"mean",period:"day"}};default:return{}}}p(Te,"seriesPreset");const ve=["entity","attribute","statistics","datasource","buffer"],ut=["target","filter","sort","max_items"],B=p(x=>x.datasource!==void 0?"datasource":x.statistics?"statistics":"history","kindOf"),pt=p(x=>Object.fromEntries(Object.entries(x).filter(([,e])=>e!=null&&e!==""&&!(typeof e=="object"&&!Array.isArray(e)&&Object.keys(e).length===0))),"prune"),ie=class ie2 extends ke{static get properties(){return{hass:{type:Object},config:{type:Object},chartIcon:{type:String},short:{type:Number},_expanded:{type:Number,state:true}}}static get styles(){return[Se,xe`
      .band-other {
        margin-top: var(--ha-space-4);
      }
      /* editorStyles gives a card background: the list sits inside the studio's Series section */
      :host {
        display: block;
        background: none;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--ha-space-2);
      }
      .header h3 {
        margin: 0;
      }
      .series {
        margin-bottom: var(--ha-space-2);
      }
      .flow-summary {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        margin-top: var(--ha-space-2);
        color: var(--secondary-text-color);
      }
      .flow-summary span { flex: 1; min-width: 0; }
      .flow-summary strong { color: var(--primary-text-color); }
      .grid {
        display: grid;
        /* minmax(0, ...): a long dropdown label must not push the column past the section */
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--ha-space-2);
      }
      .series-slot.dragging {
        opacity: 0.5;
      }
      .series-slot.drag-over {
        outline: var(--ha-border-width-md) dashed var(--primary-color);
        outline-offset: 2px;
        border-radius: var(--ha-border-radius-lg);
      }
      .drag-handle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        cursor: grab;
        color: var(--secondary-text-color);
        align-self: center;
        margin-right: var(--ha-space-1);
      }
      .drag-handle:active {
        cursor: grabbing;
      }
      .short {
        margin-left: auto;
        margin-right: var(--ha-space-2);
        color: var(--warning-color);
      }
      .list-item {
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
        padding: var(--ha-space-2);
        background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
      }
      .band-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) auto;
        gap: var(--ha-space-2);
        align-items: center;
        margin: var(--ha-space-2) 0;
      }
      .ring-field {
        grid-column: 1 / -2;
      }
      .band-colour {
        grid-column: 1 / -1;
      }
      .field-label {
        display: block;
        font-size: var(--ha-font-size-m);
        margin: var(--ha-space-1) 0;
        color: var(--secondary-text-color);
      }
      .full {
        grid-column: 1 / -1;
      }
      .empty {
        padding: var(--ha-space-4);
        text-align: center;
        color: var(--secondary-text-color);
      }
      ha-alert {
        display: block;
        margin-bottom: var(--ha-space-2);
      }
    `]}constructor(){super(),this.hass=null,this.config={},this.chartIcon="",this.short=0,this._expanded=0,this._dragFrom=null,this._dragOver=null,this._ringDrafts=new Map,this._bandDrafts=new Map,this._bandOther=new Map}get _sources(){const{config:e}=U(this.config??{});return Array.isArray(e.sources)?e.sources:[]}_commit(e){te(this,"config-changed",{config:{...this.config,sources:e}})}_patch(e,t){const s=this._sources.map((a,r)=>{if(r!==e)return a;const i=pt({...a,...t});return i.datasource===void 0&&!i.target&&i.entity===void 0&&(i.entity=""),i});this._commit(s)}_add(){const e=[...this._sources,{entity:"",...Te(this.config?.chart_type)}];this._expanded=e.length-1,this._commit(e)}_remove(e){this._commit(this._sources.filter((t,s)=>s!==e))}_move(e,t){this._moveTo(e,e+t)}_moveTo(e,t){const s=[...this._sources];if(e===t||t<0||t>=s.length||e<0||e>=s.length)return;const[a]=s.splice(e,1);s.splice(t,0,a),this._bandDrafts.clear(),this._ringDrafts.clear(),this._expanded=t,this._commit(s)}_setKind(e,t){const s=this._sources[e];if(B(s)===t)return;const a=t==="datasource"?[...ve,...ut]:ve,r=Object.fromEntries(Object.entries(s).filter(([c])=>!a.includes(c))),i=s.target&&t!=="datasource"?{}:{entity:s.entity??""};t==="statistics"&&this.config?.chart_type==="rangeArea"&&delete r.group_by;const n=t==="datasource"?{datasource:"",...r}:t==="statistics"?{...i,statistics:{type:"mean",period:this.config?.chart_type==="calendar"?"day":"hour"},...r}:{...i,...r},l=this._sources.map((c,u)=>u===e?n:c);this._commit(l)}_dataSourceNames(){const e=Object.keys(this.config?.data_sources??{}),t=[...window.lcards?.core?.dataSourceManager?.sources?.keys?.()??[]];return[...new Set([...e,...t])].sort()}_bufferNames(e){const t=this.config?.data_sources?.[e]?.processing;return t?Object.keys(t):[...window.lcards?.core?.dataSourceManager?.getSource?.(e)?.processorManager?.processors?.keys?.()??[]]}_warnings(e){const t=[],s=B(e)==="history"&&ee(e.entity,e.attribute);if(s&&t.push(`${s}.`),e.entity&&B(e)==="history"&&this.config?.chart_type!=="rangeBar"){const i=this.hass?.states?.[e.entity],n=e.attribute?i?.attributes?.[e.attribute]:i?.state;i&&n!==void 0&&Ne(n)===null&&!["unavailable","unknown"].includes(String(n))&&t.push(`The current value "${n}" isn't numeric, so it won't plot. Pick a numeric attribute, or use a data source with enum_mapping.`)}const[a]=W({chart_type:this.config?.chart_type,sources:[e]}),r=a&&Pe(a,this.config?.chart_type||"line");return r&&t.push(`${r}.`),t}_longHistoryHint(e){if(B(e)!=="history")return null;const[t]=W({chart_type:this.config?.chart_type,sources:[e]}),s=t&&Fe(t,this.config??{},a=>this.hass?.states?.[a]);return s?`${s}.`:null}_select(e,t,s,a,r={},i=""){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .helper=${i}
        .value=${t??""}
        .selector=${{select:{mode:"dropdown",options:s,...r}}}
        @value-changed=${n=>a(n.detail.value)}>
      </ha-selector>
    `}_textHelp(e,t,s,a,r){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .helper=${r}
        .value=${t??""}
        .selector=${{text:a?{placeholder:a}:{}}}
        @value-changed=${i=>s(i.detail.value||void 0)}>
      </ha-selector>
    `}_text(e,t,s,a=""){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .value=${t??""}
        .selector=${{text:a?{placeholder:a}:{}}}
        @value-changed=${r=>s(r.detail.value||void 0)}>
      </ha-selector>
    `}_number(e,t,s,{min:a=0,max:r=20,step:i=1}={}){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .value=${t}
        .selector=${{number:{min:a,max:r,step:i,mode:"box"}}}
        @value-changed=${n=>s(n.detail.value===""||n.detail.value===null?void 0:Number(n.detail.value))}>
      </ha-selector>
    `}_renderSource(e,t){const s=B(e);if(s==="datasource"){const r=this._dataSourceNames(),i=e.datasource?this._bufferNames(e.datasource):[];return o`
        ${this._select("Data source",e.datasource,r.map(n=>({value:n,label:n})),n=>this._patch(t,{datasource:n,buffer:void 0}),{custom_value:true})}
        ${this._select("Buffer",e.buffer??"",[{value:"",label:"(Raw values)"},...i.map(n=>({value:n,label:n}))],n=>this._patch(t,{buffer:n||void 0}))}
      `}const a=!!e.target;return o`
      <div class="full">
        ${this._select("Entities",a?"target":"one",[{value:"one",label:"One entity"},{value:"target",label:"Every entity of a label, area or device"}],r=>this._patch(t,r==="target"?{target:e.target??{label_id:[]},entity:void 0,attribute:void 0,name:void 0,color:typeof e.color=="object"?e.color:void 0}:{target:void 0,filter:void 0,sort:void 0,max_items:void 0,entity:""}))}
      </div>
      ${a?o`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${"Label, area or device"}
          .helper=${"One series per entity, named by it and coloured from the palette"}
          .value=${e.target}
          .selector=${{target:{}}}
          @value-changed=${r=>this._patch(t,{target:r.detail.value&&Object.keys(r.detail.value).length?r.detail.value:{label_id:[]}})}>
        </ha-selector>
        ${tt({hass:this.hass,target:e.target,filter:e.filter,what:"series",onChange:p(r=>this._patch(t,{filter:r}),"onChange")})}
        ${this._select("Order",e.sort??"name",[{value:"name",label:"By name"},{value:"state",label:"By current value"},{value:"none",label:"As Home Assistant lists them"}],r=>this._patch(t,{sort:r==="name"?void 0:r}))}
        ${this._number("Most entities",e.max_items,r=>this._patch(t,{max_items:r&&r>0?r:void 0}),{min:1,max:50})}
      `:o`
      <ha-selector
        class=${s==="statistics"?"":"full"}
        .hass=${this.hass}
        .label=${"Entity"}
        .value=${e.entity??""}
        .required=${true}
        .selector=${{entity:{}}}
        @value-changed=${r=>this._patch(t,{entity:r.detail.value,attribute:void 0})}>
      </ha-selector>`}
      ${s==="statistics"?o`
        ${this._select("Statistic",e.statistics?.type??"mean",rt.map(r=>({value:r,label:it[r]??r})),r=>this._patch(t,{statistics:{...e.statistics,type:r}}))}
        ${this._select("Period",e.statistics?.period??"hour",ot,r=>this._patch(t,{statistics:{...e.statistics,period:r}}))}
      `:o`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${"Attribute (optional)"}
          .value=${e.attribute??""}
          .selector=${a?{text:{}}:{attribute:{entity_id:e.entity,hide_attributes:Ce[String(e.entity??"").split(".")[0]]??[]}}}
          @value-changed=${r=>this._patch(t,{attribute:r.detail.value||void 0})}>
        </ha-selector>
      `}
    `}_knownStates(e){if(!e)return[];const t=e.split(".")[0],s=this.hass?.states?.[e]?.attributes??{};return[...Me[t]??s.options??s.hvac_modes??[]]}_renderTimelineFields(e,t){const s=this._knownStates(e.entity),a=["active","inactive","unavailable",...s].map(i=>({value:i,label:i})),r={hass:this.hass,config:{entity:e.entity},_getConfigValue:p(()=>e.color,"_getConfigValue"),_setConfigValue:p((i,n)=>this._patch(t,{color:n&&(typeof n!="object"||Object.keys(n).length)?n:void 0}),"_setConfigValue")};return o`
      <lcards-form-section header="Timeline" icon="mdi:chart-timeline" nested outlined>
        <div class="grid">
          ${e.target?C:this._text("Name",e.name,i=>this._patch(t,{name:i}))}
          ${this._text("Shortest state",e.min_duration,i=>this._patch(t,{min_duration:i}),"e.g. 30s")}
          <ha-selector .required=${false}
            class="full"
            .hass=${this.hass}
            .label=${"States to draw (default: all)"}
            .value=${e.states??[]}
            .selector=${{select:{multiple:true,custom_value:true,mode:"dropdown",options:a}}}
            @value-changed=${i=>this._patch(t,{states:i.detail.value?.length?i.detail.value:void 0})}>
          </ha-selector>
          <div class="full">
            <lcards-color-section-v2
              .editor=${r}
              .entityId=${e.entity??""}
              basePath="color"
              header="Bar colours"
              description="States left out take the theme's state colours, as Home Assistant's history does"
              .suggestedStates=${s.length?["default",...s,"unavailable"]:["default","active","inactive","unavailable"]}
              ?statesOnly=${true}
              ?allowCustomStates=${true}
              ?expanded=${false}>
            </lcards-color-section-v2>
          </div>
        </div>
      </lcards-form-section>
    `}_renderColour(e,t,s){const a=e.color&&typeof e.color=="object"?e.color:null,r=s&&(!!a||this._bandDrafts.has(t)),i=p((c,u,g,f=true)=>o`
      <label class="field-label">${c}</label>
      <lcards-color-picker .hass=${this.hass} .value=${u??""} .showPreview=${f}
        @value-changed=${$=>g($.detail.value||void 0)}>
      </lcards-color-picker>`,"picker");if(!s)return a?o`<div class="full"><lcards-message type="info">This series has colours by value, which this chart type doesn't use: picking a colour here replaces them.</lcards-message>${i("Colour","",c=>this._patch(t,{color:c}))}</div>`:o`<div class="full">${i("Colour",e.color,c=>this._patch(t,{color:c}))}</div>`;const n=this._bandRows(t,a),l=p(c=>{this._bandDrafts.set(t,c),this.requestUpdate();const u={};for(const f of c){const $=Number(f.a),A=Number(f.b);!f.color||!Number.isFinite($)||f.a===""||f.a===void 0||(f.op==="between"?Number.isFinite(A)&&f.b!==""&&f.b!==void 0&&(u[`between:${$}:${A}`]=f.color):u[`${f.op}:${$}`]=f.color)}const g=a?.default??this._bandOther.get(t);g&&(u.default=g),this._patch(t,{color:Object.keys(u).length?u:void 0})},"commit");return o`
      <div class="full">
        ${this._select("Colour",r?"value":"one",[{value:"one",label:"One colour"},{value:"value",label:"By value (bands)"}],c=>{c&&(c==="value"&&!r?(this._bandDrafts.set(t,[{op:"below",a:"",color:""}]),this._patch(t,{color:void 0})):c==="one"&&r&&(this._bandDrafts.delete(t),this._patch(t,{color:void 0})))})}
        ${r?o`
          <p class="hint">${this.config?.chart_type==="gauge"?"Each band colours its part of the dial.":"The line takes the colour of the band its value is in."}</p>
          ${n.map((c,u)=>o`
            <div class="band-row list-item">
              <ha-selector .required=${true} .hass=${this.hass} .label=${"When"} .value=${c.op}
                .selector=${{select:{mode:"dropdown",options:[{value:"below",label:"Below"},{value:"above",label:"Above"},{value:"between",label:"Between"}]}}}
                @value-changed=${g=>{const f=g.detail.value;f&&l(n.map(($,A)=>A===u?{...$,op:f}:$))}}>
              </ha-selector>
              ${this._number(c.op==="between"?"From":"Value",c.a===""?void 0:c.a,g=>l(n.map((f,$)=>$===u?{...f,a:g??""}:f)),{min:-1e9,max:1e9,step:"any"})}
              ${c.op==="between"?this._number("To",c.b===""?void 0:c.b,g=>l(n.map((f,$)=>$===u?{...f,b:g??""}:f)),{min:-1e9,max:1e9,step:"any"}):o`<span></span>`}
              <ha-icon-button .label=${"Remove band"} @click=${()=>l(n.filter((g,f)=>f!==u))}>
                <ha-icon icon="mdi:delete"></ha-icon>
              </ha-icon-button>
              <div class="band-colour">${i("Band colour",c.color,g=>l(n.map((f,$)=>$===u?{...f,color:g??""}:f)),false)}</div>
            </div>
          `)}
          <ha-button appearance="outlined" @click=${()=>l([...n,{op:"above",a:"",color:""}])}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
            Add band
          </ha-button>
          <div class="band-other">${i("Other values",a?.default,c=>{this._bandOther.set(t,c);const u={...a??{}};c?u.default=c:delete u.default,this._patch(t,{color:Object.keys(u).length?u:void 0})})}</div>
        `:i("Colour",typeof e.color=="string"?e.color:"",c=>this._patch(t,{color:c}))}
      </div>
    `}_bandRows(e,t){const s=Object.entries(t??{}).filter(([r])=>r!=="default").map(([r,i])=>{const[n,l,c]=r.split(":");return{op:n==="at_least"?"above":n==="at_most"?"below":n.startsWith("between")?"between":n,a:Number(l),b:c!==void 0?Number(c):"",color:String(i)}}),a=this._bandDrafts.get(e);if(a){const r=a.filter(i=>i.color&&i.a!==""&&(i.op!=="between"||i.b!==""));if(JSON.stringify(r.map(i=>[i.op,Number(i.a),i.op==="between"?Number(i.b):"",i.color]))===JSON.stringify(s.map(i=>[i.op,i.a,i.op==="between"?i.b:"",i.color])))return a}return s.length?s:[{op:"below",a:"",color:""}]}_renderRings(e,t){const s=Array.isArray(e.path)?e.path.map(String):[],a=this._ringDrafts.get(t),r=a&&a.filter(Boolean).join("|")===s.join("|")?a:s.length?s:[""],i=p(l=>{this._ringDrafts.set(t,l);const c=l.map(u=>String(u??"").trim()).filter(Boolean);this._patch(t,{path:c.length?c:void 0}),this.requestUpdate()},"commit"),n=p(l=>[...new Set(this._sources.filter((c,u)=>u!==t).map(c=>Array.isArray(c.path)?c.path[l]:void 0).filter(Boolean).map(String))],"usedAt");return o`
      <lcards-form-section header="Rings" icon="mdi:chart-donut-variant" nested outlined ?expanded=${true}
        description="The rings this series sits in, from the middle out (Ground, then Kitchen). None: its floor and area in Home Assistant">
        ${r.map((l,c)=>o`
          <div class="band-row list-item">
            <div class="ring-field">
              <ha-selector .required=${false} .hass=${this.hass}
                .label=${c===0?"Middle ring":`Ring ${c+1}`}
                .helper=${"Pick a name another series uses, or type one and press Enter"}
                .selector=${{select:{mode:"dropdown",custom_value:true,options:[...new Set([...n(c),...l?[l]:[]])].map(u=>({value:u,label:u}))}}}
                .value=${l??""}
                @value-changed=${u=>i(r.map((g,f)=>f===c?String(u.detail.value??"").trim():g))}>
              </ha-selector>
            </div>
            <ha-icon-button .label=${"Remove ring"} @click=${()=>i(r.filter((u,g)=>g!==c))}>
              <ha-icon icon="mdi:delete"></ha-icon>
            </ha-icon-button>
          </div>
        `)}
        <ha-button appearance="outlined" @click=${()=>i([...r,""])}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add ring
        </ha-button>
      </lcards-form-section>
    `}_kinds(e){return j.has(e)?_e.map(t=>t.value==="history"?{...t,label:"Entity (current value)"}:t):_e}_displayName(e){if(e.name)return String(e.name).trim();const t=e.entity?this.hass?.states?.[e.entity]:void 0;return String(t?.attributes?.friendly_name??e.entity??e.datasource??"").trim()}_renderFlowSummary(e,t){const s=!!e.target,a=String(e.part_of??e.feeds??"").trim(),r=e.feeds?o`${s?"Feed":"Feeds"} <strong>${a}</strong>`:a?o`Part of <strong>${a}</strong>`:o`At the top`;return o`
      <div class="flow-summary">
        <ha-icon icon="mdi:source-branch"></ha-icon>
        <span>${s?o`Each entity: ${r}`:r}</span>
        <ha-button appearance="plain" size="s"
          @click=${()=>this.dispatchEvent(new CustomEvent("sankey-locate",{detail:{sourceIndex:t},bubbles:true,composed:true}))}>
          Arrange on the board
        </ha-button>
      </div>
    `}_renderSeries(e,t,s){const a=B(e),r=this.config?.chart_type??"line",i=r==="rangeBar";j.has(r);const n=e.target?"Entities from Home Assistant":this._displayName(e),l=n||`Series ${t+1}`,c=this._kinds(r).find(d=>d.value===a)?.label??"",u=[e.entity&&e.entity!==l?e.entity:"",c].filter(Boolean).join(" · "),g=I.has(r)?e.type??r:r,f=!I.has(r)||g==="line"||g==="area",$=!I.has(r)||["area","column","bar"].includes(g),A=I.has(r)&&(g==="line"||g==="area")||r==="gauge"&&t===0,D=nt.filter(d=>!Z[d.value]||Z[d.value]===r||d.value===e.group_by?.func),m=(this.config?.yaxis??[]).map(d=>d.id).filter(Boolean),w=e.group_by??{},b=p(d=>Re(d,this.config?.chart_type,t,R(this.config)),"on");return o`
      <lcards-form-section
        class="series"
        header=${l}
        secondary=${u}
        icon=${a==="datasource"?"mdi:database":a==="statistics"?"mdi:chart-box-outline":this.chartIcon||"mdi:chart-line"}
        ?expanded=${this._expanded===t}
        outlined>
        ${s>1?o`<span slot="header-icons" class="drag-handle" title="Drag to reorder"
          draggable="true"
          @click=${d=>d.stopPropagation()}
          @dragstart=${d=>{d.stopPropagation(),this._dragFrom=t,d.dataTransfer&&(d.dataTransfer.effectAllowed="move",d.dataTransfer.setData("text/plain",String(t))),this.requestUpdate()}}
          @dragend=${()=>{this._dragFrom=null,this._dragOver=null,this.requestUpdate()}}><ha-icon icon="mdi:drag"></ha-icon></span>`:C}
        <ha-icon-button slot="header-icons" .label=${"Move up"} ?disabled=${t===0}
          @click=${d=>{d.stopPropagation(),this._move(t,-1)}}>
          <ha-icon icon="mdi:arrow-up"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Move down"} ?disabled=${t===s-1}
          @click=${d=>{d.stopPropagation(),this._move(t,1)}}>
          <ha-icon icon="mdi:arrow-down"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Remove series"}
          @click=${d=>{d.stopPropagation(),this._remove(t)}}>
          <ha-icon icon="mdi:delete"></ha-icon>
        </ha-icon-button>

        ${this._warnings(e).map(d=>o`<lcards-message type="warning">${d}</lcards-message>`)}
        ${(d=>d?o`<lcards-message type="info">${d}</lcards-message>`:C)(this._longHistoryHint(e))}

        <div class="grid">
          <div class="full">
            ${this._select("Source",a,i?this._kinds(r).filter(d=>d.value==="history"||d.value===a):this._kinds(r),d=>this._setKind(t,d))}
          </div>
          ${this._renderSource(e,t)}
          ${e.target||i?C:this._text(b("part_of")?"Box name":"Name",e.name,d=>this._patch(t,{name:d}),n||"From entity")}
        </div>

        ${b("part_of")?this._renderFlowSummary(e,t):C}
        ${b("path")&&!e.target?this._renderRings(e,t):C}

        ${i?this._renderTimelineFields(e,t):o`
        ${b("group_by")&&!(["rangeArea","calendar"].includes(r)&&a==="statistics")?o`<lcards-form-section header="Grouping" icon="mdi:group" nested outlined>
          <div class="grid">
            ${this._select("Group points by",w.func??"",D,d=>this._patch(t,{group_by:d?{duration:"1h",fill:Z[d]?"null":"last",...w,func:d}:void 0}))}
            ${w.func?o`
              ${this._textHelp("Bucket length",w.duration,d=>this._patch(t,{group_by:{...w,duration:d??"1h"}}),"1h","e.g. 15min, 1h, 1d")}
              ${this._select("Empty buckets",w.fill??"last",lt,d=>this._patch(t,{group_by:{...w,fill:d}}),{},"A bucket with no readings: repeat the value before it, leave a gap, or count it as 0")}
            `:C}
          </div>
        </lcards-form-section>`:C}

        <lcards-form-section header="Display" icon="mdi:palette" nested outlined>
          <div class="grid">
            ${b("unit")?this._text("Unit",e.unit,d=>this._patch(t,{unit:d}),"From entity"):C}
            ${b("type")?this._select("Series type",e.type??"",dt,d=>this._patch(t,{type:d||void 0})):C}
            ${!b("curve")||!f?C:this._select("Line",e.curve??"",ht,d=>this._patch(t,{curve:d||void 0}))}
            ${!b("stroke_width")||!f?C:this._number("Line width",e.stroke_width,d=>this._patch(t,{stroke_width:d}))}
            ${!b("stroke_dash")||!f?C:this._number("Dash length",e.stroke_dash,d=>this._patch(t,{stroke_dash:d}))}
            ${b("float_precision")?this._number("Decimals",e.float_precision,d=>this._patch(t,{float_precision:d}),{max:6}):C}
            ${!b("opacity")||!$?C:this._number("Fill opacity",e.opacity,d=>this._patch(t,{opacity:d}),{max:1,step:.1})}
            ${b("stack")?this._text("Stack",e.stack,d=>this._patch(t,{stack:d||void 0}),"Not stacked"):C}
            ${b("marks")?o`<ha-selector .required=${false}
              .hass=${this.hass}
              .label=${"Marks"}
              .helper=${"Label the lowest, highest and latest values, and draw the average (the first of tied points)"}
              .selector=${{select:{multiple:true,mode:"dropdown",options:ct}}}
              .value=${Array.isArray(e.marks)?e.marks:[]}
              @value-changed=${d=>this._patch(t,{marks:d.detail.value?.length?d.detail.value:void 0})}>
            </ha-selector>`:C}
            ${m.length&&b("yaxis_id")?this._select("Y axis",e.yaxis_id??"",[{value:"",label:"(First axis)"},...m.map(d=>({value:d,label:d}))],d=>this._patch(t,{yaxis_id:d||void 0})):C}
            ${e.target||!b("color")?C:this._renderColour(e,t,A)}
          </div>
        </lcards-form-section>`}

        ${b("echarts_options")?o`<lcards-form-section header="Raw ECharts options" icon="mdi:code-braces" nested outlined
          description="Apache ECharts series options for this series alone, merged over what the card sets"
          ?expanded=${!!e.echarts_options}>
          <ha-yaml-editor
            .hass=${this.hass}
            .defaultValue=${e.echarts_options??{}}
            @value-changed=${d=>{if(d.detail.isValid===false)return;const E=d.detail.value;this._patch(t,{echarts_options:E&&typeof E=="object"&&Object.keys(E).length?E:void 0})}}>
          </ha-yaml-editor>
        </lcards-form-section>`:C}
      </lcards-form-section>
    `}render(){const e=this._sources;return o`
      <div class="header">
        <!-- the studio's Series section is the heading -->
        <span class="short">${this.short>0?this.short===1?"Add 1 more series":`Add ${this.short} more series`:""}</span>
        <ha-button @click=${this._add}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add series
        </ha-button>
      </div>
      ${e.length?e.map((t,s)=>o`
          <div class="series-slot ${this._dragOver===s&&this._dragFrom!==s?"drag-over":""} ${this._dragFrom===s?"dragging":""}"
            @dragover=${a=>{this._dragFrom!==null&&(a.preventDefault(),a.dataTransfer&&(a.dataTransfer.dropEffect="move"),this._dragOver!==s&&(this._dragOver=s,this.requestUpdate()))}}
            @drop=${a=>{if(this._dragFrom===null)return;a.preventDefault();const r=this._dragFrom;this._dragFrom=null,this._dragOver=null,this._moveTo(r,s)}}>
            ${this._renderSeries(t,s,e.length)}
          </div>`):o`<div class="empty">No series yet. Add one to plot an entity or a data source.</div>`}
    `}};p(ie,"LCARdSChartSeriesListEditor");let ae=ie;customElements.get("lcards-chart-series-list-editor")||customElements.define("lcards-chart-series-list-editor",ae);const gt=[{entity:"sensor.demo_temperature",name:"Inside"},{entity:"sensor.demo_outdoor_temperature",name:"Outside"}],$e=[{entity:"sensor.demo_temperature",name:"Inside"},{entity:"sensor.demo_humidity",name:"Humidity"},{entity:"sensor.demo_outdoor_temperature",name:"Outside"}];["Phone","Tablet","Watch","Remote"].map(x=>({entity:`sensor.demo_battery_${x.toLowerCase()}`,name:x}));gt.map(x=>({...x,group_by:{func:"avg",duration:"3h"}})),[...$e.map(x=>({...x,group_by:{duration:"30min"}}))],$e.map(x=>({...x,group_by:{duration:"30min"}}));function ft(x,e){return e&&e!==H[x]?.[0]?`${x}--${e}.webp`:`${x}.webp`}p(ft,"chartPictureName");const mt=new Set(["line","area","bar","column","scatter"]),bt=new Set(["style.stroke.curve","style.stroke.dash_array","style.data_labels.end","style.markers.tracer.length","style.markers.tracer.duration","style.markers.tracer.repeat","style.markers.tracer.tail"]),yt=new Set(["style.markers.size","style.markers.shape","style.markers.stroke.width","style.colors.marker.fill","style.colors.marker.stroke","style.markers.live"]),_t=new Set(["style.bar.segments.size","style.bar.segments.gap"]),vt=Be`
    <svg viewBox="0 0 360 120" width="100%" role="img" aria-label="Grid and Solar feed House; House holds Kitchen and Living room; Living room holds Lamp and TV" style="max-width: 420px; display: block; margin: 0 auto var(--ha-space-2);">
        <g fill="none" stroke="var(--secondary-text-color)" stroke-opacity="0.5" stroke-width="10">
            <path d="M 52 26 C 90 26, 90 52, 128 52"/>
            <path d="M 52 86 C 90 86, 90 64, 128 64"/>
            <path d="M 152 50 C 190 50, 190 28, 228 28"/>
            <path d="M 152 66 C 190 66, 190 86, 228 86"/>
            <path d="M 252 80 C 280 80, 280 70, 308 70"/>
            <path d="M 252 94 C 280 94, 280 104, 308 104"/>
        </g>
        <g fill="var(--primary-color)">
            <rect x="36" y="14" width="16" height="24" rx="3"/><rect x="36" y="74" width="16" height="24" rx="3"/>
            <rect x="128" y="40" width="24" height="36" rx="3"/>
            <rect x="228" y="18" width="24" height="20" rx="3"/><rect x="228" y="72" width="24" height="30" rx="3"/>
            <rect x="308" y="62" width="16" height="16" rx="3"/><rect x="308" y="96" width="16" height="16" rx="3"/>
        </g>
        <g fill="var(--primary-text-color)" font-size="11" font-family="var(--ha-font-family-body)">
            <text x="0" y="30">Grid</text><text x="0" y="90">Solar</text>
            <text x="112" y="34">House</text>
            <text x="258" y="32">Kitchen</text><text x="236" y="64">Living room</text>
            <text x="328" y="74">Lamp</text><text x="328" y="108">TV</text>
        </g>
        <g fill="var(--secondary-text-color)" font-size="9" font-family="var(--ha-font-family-body)">
            <text x="62" y="12">feed</text><text x="166" y="20">parts</text>
        </g>
    </svg>`,Q=new Set(["line","area","bar","column","scatter","rangeArea","candlestick","boxPlot"]),$t=new Set(["bar3D","surface","scatter3D"]),wt=1400;function we(x,e){return Ie(`/lcards/images/chart-types/${ft(x,e)}`)}p(we,"chartTypePicture");const oe=class oe2 extends ke{static get properties(){return{hass:{type:Object},_initialConfig:{type:Object},_workingConfig:{type:Object,state:true},_activeTab:{type:String,state:true},_showDataSourceEditor:{type:Boolean,state:true},_previewError:{type:String,state:true},_tileHover:{type:Object,state:true}}}constructor(){super(),this.hass=null,this._initialConfig=null,this._workingConfig={},this.cardType="chart",this._activeTab="data",this._previewRef=Ye(),this._previewCard=null,this._previewUpdateTimer=null,this._bandModes=new Map,this._bandDrafts=new Map,this._previewError=null,this._showDataSourceEditor=false,this._chartSchema=ze()}get config(){return this._workingConfig}set config(e){this._initialConfig===null&&(this._initialConfig=e),this._workingConfig=JSON.parse(JSON.stringify(e||{}))}get _dataSourceHost(){const e=this;return{get hass(){return e.hass},get config(){return e._workingConfig},set config(t){e._workingConfig=JSON.parse(JSON.stringify(t||{}))},get _cardGuid(){return e._workingConfig?.id??"chart-studio"},requestUpdate:p(()=>{e.requestUpdate(),e._schedulePreviewUpdate()},"requestUpdate"),dispatchEvent:p(()=>(e.requestUpdate(),e._schedulePreviewUpdate(),true),"dispatchEvent")}}connectedCallback(){super.connectedCallback(),this._workingConfig=JSON.parse(JSON.stringify(this._initialConfig||{})),this._workingConfig.type||(this._workingConfig.type="custom:lcards-chart"),this._workingConfig.chart_type||(this._workingConfig.chart_type="line"),this._migrateColorConfig(),this._workingConfig=U(this._workingConfig).config,L.debug("[ChartStudio] Opened with config:",this._workingConfig),this.updateComplete.then(()=>this._updatePreviewCard())}_migrateColorConfig(){if(!this._workingConfig.style?.colors)return;const e=this._workingConfig.style.colors;Array.isArray(e)&&(L.debug("[ChartStudio] Migrating old color format to style.colors.series"),this._workingConfig.style.colors={series:e})}_getSchemaForPath(e,t){return this._getSchemaByPath(e)}_getConfigValue(e){const t=e.split(".");let s=this._workingConfig;for(const a of t){if(s==null){s=void 0;break}s=s[a]}return s===void 0?e==="style.markers.size"&&this._hasScatter()?6:X(e,this._workingConfig):s}_getRawConfigValue(e){return this._getNestedValue(e)}_setConfigValue(e,t){this._updateConfig(e,t)}_removeConfigPath(e){this._updateConfig(e,void 0);const t=e.split(".");for(let s=t.length-1;s>0;s--){const a=t.slice(0,s);let r=this._workingConfig;for(const l of a.slice(0,-1))r=r?.[l];const i=a[a.length-1],n=r?.[i];if(!n||typeof n!="object"||Array.isArray(n)||Object.keys(n).length)break;delete r[i]}}disconnectedCallback(){super.disconnectedCallback(),this._stopTileCycle(),this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer)}updated(e){super.updated(e),e.has("hass")&&this._previewCard&&(this._previewCard.hass=this.hass)}static get styles(){return[Se,Je,Qe,xe`
            :host {
                display: block;
            }

            /* the chart type tiles, in the Astrometrics studio's starter style (the user,
               2026-12-13): outlined, the picture edge to edge on top, text left-aligned */
            .chart-type-grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: var(--ha-space-3);
            }
            .chart-type-card {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-1);
                padding: 0 0 var(--ha-space-2);
                text-align: start;
                cursor: pointer;
                font: inherit;
                color: inherit;
                background: none;
                overflow: hidden;
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: var(--ha-border-radius-lg);
            }
            .chart-type-card:hover,
            .chart-type-card:focus-visible {
                border-color: var(--primary-color);
                outline: none;
            }
            /* picked: stays in the studio, so it keeps a stronger primary outline */
            .chart-type-card.selected {
                border: var(--ha-border-width-md) solid var(--primary-color);
            }
            .chart-type-title,
            .chart-type-summary,
            .chart-type-needs,
            .chart-type-card .variant-dots {
                padding: 0 var(--ha-space-2);
            }
            .chart-type-title {
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
            }
            .chart-type-card.selected .chart-type-title {
                color: var(--primary-color);
            }
            .chart-type-summary,
            .chart-type-needs {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }
            .chart-type-needs.short {
                color: var(--warning-color);
            }

            /* a chart type tile's picture (the icon when it can't load) */
            .chart-type-picture {
                display: block;
                width: 100%;
                aspect-ratio: 16 / 9;
                object-fit: cover;
                background: black;
            }
            .chart-type-card > ha-icon {
                --mdc-icon-size: 32px;
                align-self: center;
                aspect-ratio: 16 / 9;
                color: var(--secondary-text-color);
            }

            /* a type with variants: one picture per variant, the current one shown, dots over them */
            .chart-type-pictures {
                display: flex;
                flex-direction: column;
            }
            .chart-type-stack {
                position: relative;
            }
            .chart-type-pictures .chart-type-picture {
                margin-bottom: 0;
                transition: opacity var(--ha-animation-duration-slow, 0.3s) ease;
            }
            .chart-type-pictures .chart-type-picture + .chart-type-picture {
                position: absolute;
                inset: 0;
            }
            .chart-type-pictures .chart-type-picture:not(.current) {
                opacity: 0;
            }
            /* under the picture, lined up with its left corner */
            .variant-dots {
                display: flex;
                justify-content: flex-start;
                gap: var(--ha-space-1);
                margin-top: var(--ha-space-2);
                color: var(--secondary-text-color);
                pointer-events: none;
            }
            .variant-dots span {
                width: 8px;
                height: 8px;
                border-radius: var(--ha-border-radius-circle);
                border: var(--ha-border-width-sm) solid currentColor;
                box-sizing: border-box;
                opacity: 0.6;
            }
            .variant-dots span.current {
                color: var(--primary-color);
                background: currentColor;
                opacity: 1;
            }

            /* the variant picker: a pill toggle group */
            /* the selected type's info: under its row of tiles, across the grid */
            .type-info {
                grid-column: 1 / -1;
                padding: var(--ha-space-3);
                border: var(--ha-border-width-md) solid var(--primary-color);
                border-radius: var(--ha-border-radius-lg);
                font-size: var(--ha-font-size-m);
                line-height: 1.5;
            }
            .type-info.needs {
                border-color: var(--warning-color);
            }
            .type-info-head {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: var(--ha-space-2);
                margin-bottom: var(--ha-space-1);
            }
            .type-info-head ha-icon {
                --mdc-icon-size: 20px;
                color: var(--primary-color);
            }
            .type-info.needs .type-info-head ha-icon {
                color: var(--warning-color);
            }
            .type-info-label {
                font-weight: var(--ha-font-weight-medium);
                flex: 1;
            }
            .type-info-needs {
                font-weight: var(--ha-font-weight-normal, 400);
                font-size: var(--ha-font-size-s);
                opacity: 0.8;
            }
            .type-info-text {
                color: var(--secondary-text-color);
            }
            .type-info-next {
                margin-top: var(--ha-space-1);
            }
            .type-info .info-guide-links {
                margin-top: var(--ha-space-2);
            }
            .variant-picker {
                display: flex;
            }
            .variant-picker wa-button-group ha-button:first-child::part(base) {
                border-start-start-radius: var(--ha-border-radius-pill);
                border-end-start-radius: var(--ha-border-radius-pill);
                border-start-end-radius: 0;
                border-end-end-radius: 0;
                border-inline-end: none;
            }
            .variant-picker wa-button-group ha-button:last-child::part(base) {
                border-start-start-radius: 0;
                border-end-start-radius: 0;
                border-start-end-radius: var(--ha-border-radius-pill);
                border-end-end-radius: var(--ha-border-radius-pill);
            }

            /* Override studio layout for 40/60 split (more preview space for charts) */
            .studio-layout {
                grid-template-columns: 40% 60%;
                grid-template-rows: minmax(0, 1fr); /* one row at every width (see studio-dialog-styles.js) */
                gap: 24px;
            }

            /* Config panel - scrollable */
            .config-panel {
                display: flex;
                flex-direction: column;
            }

            /* The preview's buttons sit in a strip above the chart, not over it */
            .preview-panel .canvas-toolbar {
                position: static;
                align-self: flex-end;
                margin: var(--ha-space-2);
                box-shadow: none;
            }

            /* Chart preview container - dark background for charts */
            .preview-container {
                flex: 1;
                min-height: 400px;
                padding: 16px;
                overflow: auto;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background-color 0.3s ease;
                background: var(--primary-background-color);
                position: relative;
            }

            .preview-mount,
            .preview-mount > * {
                width: 100%;
                height: 100%;
            }

            /* Empty / error states sit over the preview mount */
            .preview-state {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                gap: var(--ha-space-2);
                padding: var(--ha-space-6);
                color: var(--secondary-text-color);
            }
            .preview-state ha-icon {
                --mdc-icon-size: 48px;
                opacity: 0.5;
            }
            .preview-state-title {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
            }
            .preview-error ha-icon {
                color: var(--error-color);
                opacity: 1;
            }

            .time-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
                gap: var(--ha-space-2);
            }
            .field-label {
                display: block;
                font-size: var(--ha-font-size-m);
                margin: var(--ha-space-1) 0;
                color: var(--secondary-text-color);
            }
            .sankey-board {
                display: grid;
                gap: var(--ha-space-2);
                margin-bottom: var(--ha-space-3);
            }
            .board-top, .board-box {
                border: var(--ha-border-width-sm) dashed var(--divider-color);
                border-radius: var(--ha-border-radius-md);
                padding: var(--ha-space-2);
                display: grid;
                gap: var(--ha-space-2);
            }
            .board-box {
                border-style: solid;
                background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
            }
            .board-parts {
                display: grid;
                gap: var(--ha-space-2);
                padding-left: var(--ha-space-3);
            }
            .board-fed {
                display: flex;
                flex-wrap: wrap;
                gap: var(--ha-space-1);
                align-items: center;
                padding: var(--ha-space-1);
                border-radius: var(--ha-border-radius-sm);
            }
            .board-parts > .board-chip {
                justify-self: start;
            }
            .board-slot {
                padding: var(--ha-space-2);
                border: var(--ha-border-width-sm) dashed var(--divider-color);
                border-radius: var(--ha-border-radius-sm);
            }
            .sankey-board:not(.dragging) .board-slot {
                display: none;
            }
            .sankey-board:not(.dragging) .board-empty-row {
                display: none;
            }
            .board-label, .board-empty {
                color: var(--secondary-text-color);
                font-size: var(--ha-font-size-s);
                margin-right: var(--ha-space-1);
            }
            .board-chip {
                display: inline-flex;
                align-items: center;
                gap: var(--ha-space-1);
                padding: var(--ha-space-1) var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                background: var(--primary-color);
                color: var(--text-primary-color);
                cursor: grab;
                font-size: var(--ha-font-size-m);
                width: fit-content;
            }
            .board-group {
                display: grid;
                gap: var(--ha-space-1);
            }
            /* before Home Assistant defines ha-dropdown (and in the test harness) its items
               would show as plain text around the chip: only the chip until then */
            ha-dropdown.chip-menu:not(:defined) > :not([slot="trigger"]) {
                display: none;
            }
            .chip-menu .menu-head {
                padding: var(--ha-space-1) var(--ha-space-3);
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }
            .chip-menu .menu-sep {
                border-top: var(--ha-border-width-sm) solid var(--divider-color);
                margin: var(--ha-space-1) 0;
            }
            /* the summary's "Arrange on the board" points here */
            .board-chip.located {
                outline: var(--ha-border-width-lg) solid var(--primary-color);
                outline-offset: 2px;
            }
            /* tinted, not the box's own grey (HA-LCARS makes secondary-background the card
               colour); entity nodes stay solid, so the two kinds still differ */
            .board-chip.named {
                background: color-mix(in srgb, var(--primary-color) 35%, var(--primary-background-color));
                color: var(--primary-text-color);
                border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--primary-color) 75%, transparent);
            }
            .board-chip ha-icon {
                --mdc-icon-size: 16px;
            }
            .board-value {
                opacity: 0.8;
                margin-left: var(--ha-space-1);
            }
            /* while a box is dragged every place it can land shows, not only the one under
               the pointer after a pause (the user, 2026-12-18) */
            .sankey-board.dragging .board-box,
            .sankey-board.dragging .board-fed,
            .sankey-board.dragging .board-slot {
                outline: var(--ha-border-width-sm) dashed color-mix(in srgb, var(--primary-color) 70%, transparent);
                outline-offset: 1px;
            }
            .drop-here,
            .sankey-board.dragging .drop-here {
                outline: var(--ha-border-width-md) solid var(--primary-color);
                outline-offset: 1px;
            }
            .list-item {
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: var(--ha-border-radius-md);
                padding: var(--ha-space-2);
                background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
            }
            .band-range {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: var(--ha-space-2);
            }
            .flow-list {
                display: grid;
                gap: var(--ha-space-1);
                font-size: var(--ha-font-size-m);
            }
            .flow-line {
                display: flex;
                justify-content: space-between;
                gap: var(--ha-space-4);
            }
            .flow-line.muted {
                color: var(--secondary-text-color);
            }
            .flow-value {
                color: var(--secondary-text-color);
                white-space: nowrap;
            }
            .axis-row {
                display: grid;
                grid-template-columns: 1.4fr 1fr 1fr 1fr;
                gap: var(--ha-space-2);
                align-items: center;
                margin-bottom: var(--ha-space-2);
            }
            .axis-toggles,
            .axis-colour {
                grid-column: 1 / -1;
                display: flex;
                align-items: center;
                gap: var(--ha-space-4);
            }
            .data-actions {
                display: flex;
                justify-content: flex-end;
                margin: var(--ha-space-2) 0 var(--ha-space-4);
            }

            ha-entity-picker {
                width: 100%;
            }

            ha-input {
                width: 100%;
            }

            /* Data sources dialog: sized to its content, not the studio's 90vh */
            ha-dialog.datasources-dialog {
                --ha-dialog-width-md: min(900px, 95vw);
                --ha-dialog-min-height: auto;
                --ha-dialog-max-height: 85vh;
            }
            `]}_updateConfig(e,t){e==="style.sankey.total_name"&&this._renameSankeyBox(String(this._workingConfig.style?.sankey?.total_name??"").trim()||"Total",String(t??"").trim()||"Total");const s=e.split("."),a=s.pop();this._workingConfig={...this._workingConfig};let r=this._workingConfig;for(const i of s)(!r[i]||typeof r[i]!="object")&&(r[i]={}),r=r[i];t==null||t===""?delete r[a]:r[a]=t,L.debug(`[ChartStudio] Updated ${e} =`,t),this.requestUpdate(),this._schedulePreviewUpdate()}_renameSankeyBox(e,t){if(!e||e===t)return;const s=p(i=>{if(!i||typeof i!="object")return i;const n={...i};return typeof n.feeds=="string"&&n.feeds.trim()===e&&(n.feeds=t),typeof n.part_of=="string"&&n.part_of.trim()===e&&(n.part_of=t),n},"swap"),a=this._workingConfig.sources,r=this._workingConfig.style?.sankey?.boxes;this._workingConfig={...this._workingConfig,...Array.isArray(a)&&{sources:a.map(s)},...Array.isArray(r)&&{style:{...this._workingConfig.style,sankey:{...this._workingConfig.style.sankey,boxes:r.map(s)}}}}}_schedulePreviewUpdate(){this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer),this._previewUpdateTimer=setTimeout(()=>{this._previewUpdateTimer=null,this._updatePreviewCard()},300)}_updatePreviewCard(){const e=this._previewRef.value;if(!e)return;e.replaceChildren(),this._previewCard=null;const t=this._getPreviewConfig(),s=t&&this._seriesShort()>0?{...t,sources:[]}:t;if(this._previewError=null,!!s)try{const a=document.createElement("lcards-chart");a.setConfig(s),a.hass=this.hass,e.appendChild(a),this._previewCard=a}catch(a){L.error("[ChartStudio] Failed to update preview:",a),this._previewError=a.message||"Failed to render chart"}}_getPreviewConfig(){if(!this._workingConfig)return null;try{const e=JSON.parse(JSON.stringify(this._workingConfig));return e.type||(e.type="custom:lcards-chart"),e.chart_type||(e.chart_type="line"),this._activeTab!=="effects"&&!e.style?.animation?.preset&&(e.style={...e.style??{},animation:{...e.style?.animation??{},preset:"none"}}),this._hasValidDataConfig(e)?e:{...e,sources:[]}}catch(e){return L.error("[ChartStudio] Error preparing preview config:",e),null}}_hasValidDataConfig(e){return W(e).length>0||Array.isArray(e?.sources)&&e.sources.some(K)}_handleMainTabChange(e){const t=e.target.activeTab?.getAttribute("value");t!=null&&(this._activeTab=t,L.debug("[ChartStudio] Switched to tab:",t),this.requestUpdate())}_handleSave(){L.debug("[ChartStudio] Saving config:",this._workingConfig),this._workingConfig.data_sources&&Object.keys(this._workingConfig.data_sources).length===0&&(delete this._workingConfig.data_sources,L.debug("[ChartStudio] Removed empty data_sources object")),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._workingConfig},bubbles:true,composed:true})),this._handleClose()}_handleCancel(){if(this._configHasChanges()){this._confirmAction("Discard unsaved changes?").then(e=>{e&&(L.debug("[ChartStudio] Cancelled - changes discarded"),this._handleClose())});return}L.debug("[ChartStudio] Cancelled"),this._handleClose()}_configHasChanges(){const e=JSON.stringify(this._initialConfig),t=JSON.stringify(this._workingConfig);return e!==t}_confirmAction(e){return ge({title:"Discard changes?",message:e,confirmText:"Discard"})}_onDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._handleClose()}_handleClose(){this.dispatchEvent(new CustomEvent("closed",{bubbles:true,composed:true}))}_handleYamlConfig(e){const t=U(e.detail.config).config;t.type||(t.type="custom:lcards-chart"),this._workingConfig=t,this.requestUpdate(),this._schedulePreviewUpdate()}_hasScatter(){const e=this._workingConfig||{};return e.chart_type==="scatter"||Array.isArray(e.sources)&&e.sources.some(t=>t?.type==="scatter")}_tabDocs(){switch(this._activeTab){case"data":return F.chartSeries;case"appearance":case"elements":case"theme":case"effects":return F.chartStyling;case"advanced":return F.chartRawOptions;default:return F.chart}}_renderTabNavigation(){const e=[{id:"data",icon:"mdi:database-arrow-right",label:"Data"},{id:"appearance",icon:"mdi:palette-advanced",label:"Appearance"},{id:"elements",icon:"mdi:widgets",label:"Elements"},{id:"theme",icon:"mdi:theme-light-dark",label:"Theme"},{id:"effects",icon:"mdi:shimmer",label:"Effects"},{id:"advanced",icon:"mdi:cog",label:"Advanced"},{id:"yaml",icon:"mdi:code-braces",label:"YAML"}];return o`
            <ha-tab-group @wa-tab-show=${this._handleMainTabChange}>
                ${e.map(t=>o`
                    <ha-tab-group-tab value="${t.id}" ?active=${this._activeTab===t.id}>
                        <ha-icon icon="${t.icon}"></ha-icon>
                        ${t.label}
                    </ha-tab-group-tab>
                `)}
            </ha-tab-group>
        `}_renderTabContent(){switch(this._activeTab){case"data":return this._renderDataTab();case"appearance":return this._renderAppearanceTab();case"elements":return this._renderElementsTab();case"theme":return this._renderThemeTab();case"effects":return this._renderEffectsTab();case"advanced":return this._renderAdvancedTab();case"yaml":return o`
                    <lcards-studio-yaml-tab
                        .hass=${this.hass}
                        .config=${this._workingConfig}
                        .schema=${this._chartSchema}
                        cardType="chart"
                        @yaml-config-changed=${this._handleYamlConfig}>
                    </lcards-studio-yaml-tab>
                `;default:return o`<p>Unknown tab: ${this._activeTab}</p>`}}_renderDataTab(){const e=this._workingConfig.chart_type==="sankey";return o`
            <div class="data-tab">
                <!-- Help and the docs first, as in the other studios -->
                ${this._renderDataSourceHelp()}

                <!-- The chart type first: it decides which series fields there are -->
                ${this._renderChartTypeSelector()}

                <!-- the series, in a section like the others on this tab (the user, 2026-12-05).
                     A sankey is two steps: what to measure (here), then how it flows (the board
                     below, the only place for the tree; the user, 2026-12-18) -->
                <lcards-form-section header=${e?"1. What to measure":"Series"} icon="mdi:chart-timeline-variant"
                    description=${e?"One series per meter, or one for every entity of a label or area. Where each goes is step 2":"What the chart plots: one entry per sensor, or one for every entity of a label or area"}
                    ?expanded=${true}>
                    <lcards-chart-series-list-editor
                        .hass=${this.hass}
                        .config=${this._workingConfig}
                        .short=${this._seriesShort()}
                        .chartIcon=${this._chartTypes().find(t=>t.value===(this._workingConfig.chart_type||"line"))?.icon??""}
                        @config-changed=${this._handleSeriesConfigChanged}
                        @sankey-locate=${this._locateOnBoard}>
                    </lcards-chart-series-list-editor>

                    ${this._renderMixedUnits()}

                    <div class="data-actions">
                        <ha-button appearance="outlined" @click=${()=>{this._showDataSourceEditor=true}}>
                            <ha-icon icon="mdi:database-cog" slot="start"></ha-icon>
                            Manage data sources
                        </ha-button>
                    </div>
                </lcards-form-section>

                ${e?this._renderSankeyFlows():""}

                ${this._showsTimeWindow()?this._renderTimeAndAxes():""}

                ${this._applies("state_bands")?this._renderStateBands():""}
            </div>
        `}_minSeries(){const e=this._chartTypes().find(s=>s.value===(this._workingConfig?.chart_type||"line"));return e?.variants?.find(s=>s.value===R(this._workingConfig))?.minSeries??e?.minSeries??1}_seriesShort(){if(!this._workingConfig)return 0;const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources.length:0;return Math.max(0,this._minSeries()-e)}_pickChartType(e){const t={minmax:"rangeArea",box:"boxPlot",ohlc:"candlestick"},s=Te(e).group_by,a=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],r=a.map(n=>{if(!n||typeof n!="object"||n.statistics||n.datasource!==void 0)return n;const l=n.group_by?.func;if(l&&t[l]&&t[l]!==e){const{group_by:c,...u}=n;return t[s?.func]===e?{...u,group_by:s}:u}return!l&&s?{...n,group_by:s}:n});r.some((n,l)=>n!==a[l])&&this._updateConfig("sources",r);const i={bar3D:"7d",surface:"7d",polarBar:"7d",calendar:"90d"}[e];i&&!this._workingConfig.graph_span&&this._updateConfig("graph_span",i),e!==(this._workingConfig.chart_type||"line")&&this._workingConfig.chart_variant!==void 0&&this._updateConfig("chart_variant",void 0),this._setConfigValue("chart_type",e)}_pickChartVariant(e){const t=this._workingConfig.chart_type||"line",s=H[t];if(!s?.includes(e))return;const a={wind_rose:"7d"}[e];a&&!this._workingConfig.graph_span&&this._updateConfig("graph_span",a),this._setConfigValue("chart_variant",e===s[0]?void 0:e)}_startTileCycle(e,t){const s=H[t];!s||e.pointerType==="touch"||fe()||(this._stopTileCycle(),this._tileHover={type:t,index:this._tileVariantIndex(t)},this._tileTimer=setInterval(()=>{this._tileHover&&(this._tileHover={type:t,index:(this._tileHover.index+1)%s.length})},wt))}_stopTileCycle(){this._tileTimer&&clearInterval(this._tileTimer),this._tileTimer=null,this._tileHover&&(this._tileHover=null)}_tileVariantIndex(e){const t=H[e]??[];return e!==(this._workingConfig.chart_type||"line")?0:Math.max(0,t.indexOf(R(this._workingConfig)??""))}_renderTilePicture(e){const t=p(r=>{r.target.replaceWith(Object.assign(document.createElement("ha-icon"),{icon:e.icon}))},"fallback"),s=H[e.value];if(!s)return o`<img class="chart-type-picture" src=${we(e.value)} alt="" loading="lazy" decoding="async" @error=${t}>`;const a=this._tileHover?.type===e.value?this._tileHover.index:this._tileVariantIndex(e.value);return o`
            <div class="chart-type-pictures">
                <div class="chart-type-stack">
                    ${s.map((r,i)=>o`
                        <img class="chart-type-picture ${i===a?"current":""}" src=${we(e.value,r)} alt="" loading="lazy" decoding="async"
                            data-variant=${r}>
                    `)}
                </div>
                <div class="variant-dots" aria-hidden="true">
                    ${s.map((r,i)=>o`<span class=${i===a?"current":""}></span>`)}
                </div>
            </div>
        `}_typeInfoRowAfter(e,t,s,a){const r=t.findIndex(g=>g.value===s),i=t[r];if(!i)return"";const n=Math.min(t.length-1,Math.floor(r/3)*3+2);if(e!==n)return"";const l=i.variants?.find(g=>g.value===R(this._workingConfig)),c=l?{...i,...l,value:i.value}:i,u=c.minSeries??1;return o`
            <div class="type-info ${c.needs?"needs":""}">
                <div class="type-info-head">
                    <ha-icon icon=${c.needs?"mdi:alert-circle-outline":"mdi:information-outline"}></ha-icon>
                    <span class="type-info-label">
                        ${c.label}
                        ${c.needs?o`<span class="type-info-needs">(needs ${c.needs})</span>`:""}
                    </span>
                    ${i.variants?this._renderVariantPicker(i):""}
                </div>
                <div class="type-info-text">${c.infoText}</div>
                ${a<u?o`
                    <div class="type-info-next">
                        ${a===0?`Next, add ${u>1?`${u} series`:"a series"} below.`:`Add ${u-a} more series below: this type needs ${u}.`}
                    </div>
                `:""}
                <div class="info-guide-links">
                    <a href=${M(F[c.docs])} target="_blank" rel="noopener noreferrer">${c.label} chart docs →</a>
                </div>
            </div>
        `}_renderVariantPicker(e){const t=R(this._workingConfig);return o`
            <div class="variant-picker">
                <wa-button-group childSelector="ha-button" label="Variant">
                    ${e.variants.map(s=>o`
                        <ha-button iconTag="ha-svg-icon" variant="brand" size="s"
                            data-variant=${s.value}
                            .appearance=${t===s.value?"accent":"filled"}
                            @click=${()=>this._pickChartVariant(s.value)}>
                            ${s.label}
                        </ha-button>
                    `)}
                </wa-button-group>
            </div>
        `}_chartTypes(){const e="Plots the latest value of each series, not its history: add one series per item (each entity becomes one";return[{value:"line",label:"Line",icon:"mdi:chart-line",minSeries:1,desc:"Trends over time",docs:"chartTypes",infoText:"Plots each series' history as a line. Works with any entity history, long-term statistics or data source. Best for temperature, power, or any value that changes over time."},{value:"area",label:"Area",icon:"mdi:chart-areaspline",minSeries:1,desc:"Filled lines over time",docs:"chartTypes",infoText:"Like Line, but fills the area below the curve. Good for showing volume or magnitude over time."},{value:"bar",label:"Bar",icon:"mdi:chart-bar",minSeries:1,desc:"Horizontal bars over time",docs:"chartTypes",infoText:"Horizontal bars, one per data point. Use Grouping on the series (for example Average per hour) to get one bar per time bucket."},{value:"column",label:"Column",icon:"mdi:chart-bar-stacked",minSeries:1,desc:"Upright bars over time",docs:"chartGrouping",infoText:"Vertical bars over time. Works best with Grouping on the series (for example Average per hour, or Delta per day for energy meters)."},{value:"scatter",label:"Scatter",icon:"mdi:chart-scatter-plot",minSeries:1,desc:"Readings as dots",docs:"chartTypes",infoText:"Plots individual readings as dots without connecting lines. Useful for spotting patterns and outliers. Tip: increase Marker Size in the Elements tab if the dots are too small."},{value:"heatmap",label:"Heatmap",icon:"mdi:grid",minSeries:1,desc:"A row of shaded cells per series",docs:"chartGallery",infoText:"Cells shaded by value: each series is one row, time runs across. Each row is shaded on its own scale, lowest to highest, written at its right end, so compare a row with itself, not with the others. New series are grouped by the hour for you (change it under Grouping)."},{value:"pie",label:"Pie",icon:"mdi:chart-pie",minSeries:2,desc:"Shares of a whole",docs:"chartGallery",infoText:`${e} slice, named by the series Name). Use two or more, for example power per room.`},{value:"donut",label:"Donut",icon:"mdi:chart-donut",minSeries:2,desc:"Shares, with a hole",docs:"chartGallery",infoText:`${e} slice). Like Pie with an open centre; use two or more series.`},{value:"radar",label:"Radar",icon:"mdi:radar",minSeries:3,desc:"Values on spokes",docs:"chartGallery",infoText:`${e} axis of the polygon, labelled by the series Name). Use three or more series that share a unit, for example the temperature of each room.`},{value:"radialBar",label:"Radial Bar",icon:"mdi:chart-arc",minSeries:1,desc:"A ring per series",docs:"chartTypeOptions",infoText:`${e} gauge arc). Values from 0 to 100 work best (battery %, humidity, CPU %).`},{value:"polarArea",label:"Polar Area",icon:"mdi:chart-donut-variant",minSeries:1,desc:"Equal wedges sized by value",docs:"chartGallery",infoText:`${e} equal-angle segment, sized by its value).`},{value:"treemap",label:"Treemap",icon:"mdi:view-grid",minSeries:1,desc:"Boxes sized by value",docs:"chartGallery",infoText:`${e} rectangle, its area sized by the value). Good for breakdowns like power or cost by room.`},{value:"rangeBar",label:"Timeline",icon:"mdi:chart-timeline",minSeries:1,desc:"States over time (range bars)",docs:"chartTimeline",needs:"entity history",infoText:"Each series is a row of bars, one bar for each stretch of time the entity held a state (on, heat, playing), coloured by state as Home Assistant's history does. Use entity series with their history (not statistics or data sources); in each series' Timeline section, States to draw picks some states only."},{value:"rangeArea",label:"Range Area",icon:"mdi:chart-bell-curve",minSeries:1,desc:"A low to high band",docs:"chartRangeCharts",infoText:"A shaded band from the low to the high value of each time bucket. New series are grouped into a Min/max band by the hour for you; with long-term statistics the band runs from each period's min to max."},{value:"candlestick",label:"Candlestick",icon:"mdi:finance",minSeries:1,desc:"Open, high, low, close",docs:"chartRangeCharts",infoText:"Open, high, low and close of each time bucket. New series are grouped by the hour for you (change the bucket under Grouping)."},{value:"boxPlot",label:"Box Plot",icon:"mdi:chart-box-outline",minSeries:1,desc:"The spread of values",docs:"chartRangeCharts",infoText:"Distribution per time bucket (min, quartiles, median, max). Each series is grouped into Box plot values per bucket (1h to start; 1d gives one box a day)."},{value:"calendar",label:"Calendar",icon:"mdi:calendar-month",minSeries:1,desc:"Days shaded by value",docs:"chartCalendar",infoText:"A grid of days, weeks across like a wall calendar, each shaded by its value. A new series uses daily long-term statistics, which go back months. If the calendar stays empty, the entity keeps no statistics: switch its Source to Entity history, which covers only the last days the recorder keeps. A Time span of 90d shows about three months."},{value:"sankey",label:"Sankey",icon:"mdi:source-branch",minSeries:1,desc:"Where power goes",docs:"chartSankey",infoText:"Where power or energy goes. Each series is a box as big as its value: in its Flow settings, put it inside another box (an outlet part of the living room; a new name makes a new box) or have it feed one (grid and solar feeding the house). Boxes left at the top stand side by side under a total. With statistics, a box is the total over the window.",variants:[{value:"flow",label:"Flow"},{value:"chord",label:"Chord",docs:"chartChord",infoText:"The same boxes and flows as the sankey, drawn as arcs round a ring with ribbons between them: good for seeing which boxes exchange the most. Each arc is as big as what flows through it. The total box is left out unless a supply feeds it."}]},{value:"gauge",label:"Gauge (needle)",icon:"mdi:gauge",minSeries:1,desc:"A dial with a needle",docs:"chartGaugeDial",infoText:"A dial with ticks and a needle per series, from the Lowest to the Highest value in Appearance > Dial. The first series' Colour by value bands the dial (red below 20, say)."},{value:"barRace",label:"Bar Race",icon:"mdi:podium",minSeries:2,desc:"Live ranking",docs:"chartBarRace",infoText:"One bar per series, highest first, re-sorting as the values change. Works well with a source that targets a label."},{value:"polarBar",label:"24-hour Clock",icon:"mdi:clock-time-four-outline",minSeries:1,desc:"Values by hour of day",docs:"chartPolarBar",infoText:"Bars around a dial, one per hour of the day, midnight at the top: each bar is the average of that hour's readings over the window (a Time span of 7d or more). The scale fits your values, so small differences show; the rings are labelled. Several series stack.",variants:[{value:"clock",label:"24-hour clock"},{value:"wind_rose",label:"Wind rose",docs:"chartWindRose",minSeries:2,infoText:"Where the wind comes from and how strong it is. Add the wind direction (in degrees, 0 is north) as the first series and the wind speed as the second, both from entity history. Each bar is the share of the window the wind blew from that direction, split into speed ranges; set the ranges and the calm speed under Wind rose in Style."}]},{value:"sunburst",label:"Sunburst",icon:"mdi:chart-donut-variant",minSeries:2,desc:"Rings by area and floor",docs:"chartSunburst",infoText:"Rings from the middle out by each entity's area in Home Assistant (add floor or device in the Rings section of Appearance), or a series' own path; each slice as big as its value."},{value:"themeRiver",label:"Theme River",icon:"mdi:waves",minSeries:2,desc:"Bands flowing over time",docs:"chartThemeRiver",infoText:"Every series as a band flowing along time, stacked around the middle: how a whole is made up over the day. New series are grouped by 30 minutes for you (change it under Grouping; keep the same bucket on every series)."},{value:"bar3D",label:"3D Skyline",icon:"mdi:chart-box",minSeries:1,desc:"Hour by day in 3D",docs:"chartBar3D",infoText:"A 3D block of bars: hour of the day across, each day (or day of the week) back into the scene, each as tall as that hour's value. Over a Time span of 7d or more; several series stack. Rows and turning are in Appearance > 3D. Drag to turn it."},{value:"surface",label:"3D Surface",icon:"mdi:image-filter-hdr",minSeries:1,desc:"Hour by day as a sheet",docs:"chartSurface",infoText:"The 3D skyline as one smooth sheet: hour of the day across, each day (or day of the week) back into the scene. One series over a Time span of 7d or more. Drag to turn it; grid lines and rows are in Appearance > 3D."},{value:"scatter3D",label:"3D Scatter",icon:"mdi:scatter-plot",minSeries:3,desc:"Three values against each other",docs:"chartScatter3D",infoText:"The first three series as the x, y and z axes, a dot for every moment, so values that move together show as a shape. A fourth series colours the dots; else they fade from oldest to newest."}]}_renderChartTypeSelector(){const e=this._workingConfig.chart_type||"line",t=this._getSeriesCount(),s=this._chartTypes();return o`
            <lcards-form-section
                header="Chart Type"
                description="Choose visualization - some types require multiple series"
                icon="mdi:chart-line-variant"
                ?expanded=${true}>

                <div class="chart-type-grid">
                    ${s.map((a,r)=>{const i=t>=a.minSeries,n=e===a.value;return o`
                            <button
                                type="button"
                                class="chart-type-card ${n?"selected":""}"
                                aria-pressed=${n?"true":"false"}
                                @click=${()=>this._pickChartType(a.value)}
                                @pointerenter=${l=>this._startTileCycle(l,a.value)}
                                @pointerleave=${()=>this._stopTileCycle()}
                                data-type=${a.value}
                                title="${(a.minSeries>1?`${a.desc} (needs ${a.minSeries} or more series)`:a.desc)+(a.variants?` (${a.variants.length} variants)`:"")}">
                                ${this._renderTilePicture(a)}
                                <span class="chart-type-title">${a.label}</span>
                                <span class="chart-type-summary">${a.desc}</span>
                                ${a.minSeries>1?o`
                                    <span class="chart-type-needs ${i?"":"short"}">Needs ${a.minSeries}+ series</span>
                                `:""}
                            </button>
                            ${this._typeInfoRowAfter(r,s,e,t)}
                        `})}
                </div>

            </lcards-form-section>
        `}_targetIds(e){return Ve(He(this.hass,je(this.hass,e.target),e.filter,e.target),this.hass?.states,e)}_sankeySeries(){const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],t=this.hass?.states??{},s=p(a=>String(a.name??t[a.entity]?.attributes?.friendly_name??a.entity??a.datasource??"").trim(),"nameOf");return e.flatMap((a,r)=>{if(!K(a))return[{...a,name:s(a),sourceIndex:r}];const{target:i,filter:n,sort:l,max_items:c,name:u,color:g,...f}=a;return this._targetIds(a).map($=>({...f,entity:$,name:s({entity:$}),sourceIndex:r,fromTarget:true}))})}_getSeriesCount(){return W(this._workingConfig,e=>this._targetIds(e)).length}_showsTimeWindow(){return j.has(this._workingConfig.chart_type)?(this._workingConfig.sources??[]).some(e=>e?.statistics):true}_renderTimeAndAxes(){const e=this._workingConfig,t=Array.isArray(e.yaxis)?e.yaxis:[],s=[{value:"",label:"(Not aligned: ends now)"},...["minute","hour","day","week","month","year"].map(i=>({value:i,label:`Start of ${i}`}))],a=p(i=>this._updateConfig("yaxis",i.length?i:void 0),"setAxes"),r=p((i,n)=>a(t.map((l,c)=>{if(c!==i)return l;const u={...l,...n};return Object.fromEntries(Object.entries(u).filter(([,g])=>g!==void 0&&g!==""&&g!==null))})),"patchAxis");return o`
            <lcards-form-section header=${j.has(e.chart_type)?"Time window":"Time and axes"} icon="mdi:clock-outline" ?expanded=${true}
                description=${j.has(e.chart_type)?"Long-term statistics series add up over this window; the others show their current value":""}>
                <div class="time-grid">
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Time span"}
                        .helper=${"e.g. 6h, 2d, 1w, 2mo (default 24h)"}
                        .value=${e.graph_span??""}
                        .selector=${{text:{placeholder:"24h"}}}
                        @value-changed=${i=>this._updateConfig("graph_span",i.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Align window"}
                        .helper=${"Start at the start of this unit, then run on for the Time span (Start of day with 24h shows today, into the evening)"}
                        .value=${e.span?.start??""}
                        .selector=${{select:{mode:"dropdown",options:s}}}
                        @value-changed=${i=>this._updateConfig("span.start",i.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"End window"}
                        .helper=${"End at the end of this unit instead (the window then starts that much earlier)"}
                        .value=${e.span?.end??""}
                        .selector=${{select:{mode:"dropdown",options:s.map(i=>i.value?{...i,label:`End of ${i.value}`}:i)}}}
                        @value-changed=${i=>this._updateConfig("span.end",i.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Offset"}
                        .helper=${"e.g. -1d to show the same window yesterday"}
                        .value=${e.span?.offset??""}
                        .selector=${{text:{}}}
                        @value-changed=${i=>this._updateConfig("span.offset",i.detail.value)}>
                    </ha-selector>
                    ${this._applies("sync_group")?o`<ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Sync group"}
                        .helper=${"Charts with the same name (e.g. climate) share a hover cursor and zoom"}
                        .value=${e.sync_group??""}
                        .selector=${{text:{}}}
                        @value-changed=${i=>this._updateConfig("sync_group",i.detail.value||void 0)}>
                    </ha-selector>`:""}
                </div>

                ${this._applies("yaxis")?o`
                <h4>Y axes</h4>
                ${t.length===0?o`
                    <p class="hint">One automatic axis. Add axes to give series different scales.</p>
                `:t.map((i,n)=>o`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${"Id"} .required=${false} .value=${i.id??""}
                            .selector=${{text:{}}}
                            @value-changed=${l=>r(n,{id:l.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Min"} .required=${false} .value=${i.min}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${l=>r(n,{min:l.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Max"} .required=${false} .value=${i.max}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${l=>r(n,{max:l.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Decimals"} .required=${false} .value=${i.decimals}
                            .selector=${{number:{mode:"box",min:0,max:6,step:1}}}
                            @value-changed=${l=>r(n,{decimals:l.detail.value})}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Right side"} .value=${i.opposite??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${l=>r(n,{opposite:l.detail.value||void 0})}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Logarithmic"} .value=${i.logarithmic??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${l=>r(n,{logarithmic:l.detail.value||void 0})}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shown"} .value=${i.show??true}
                                .selector=${{boolean:{}}}
                                @value-changed=${l=>r(n,{show:l.detail.value===false?false:void 0})}>
                            </ha-selector>
                            <ha-icon-button .label=${"Remove axis"}
                                @click=${()=>a(t.filter((l,c)=>c!==n))}>
                                <ha-icon icon="mdi:delete"></ha-icon>
                            </ha-icon-button>
                        </div>
                    </div>
                `)}
                <ha-button appearance="outlined"
                    @click=${()=>a([...t,{id:`axis_${t.length+1}`,...t.length?{opposite:true}:{}}])}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add Y axis
                </ha-button>
                `:""}
            </lcards-form-section>
        `}_ringShape(e="gauge",[t,s]=[-90,90]){const a=this._workingConfig.style?.[e]??{},r=a.start_angle??t,i=a.end_angle??(e==="pie"?r+360:s);return{"-90,90":"half","-135,135":"three_quarters","0,360":"full"}[`${r},${i}`]??"custom"}_renderRingShape(e="gauge",t=[-90,90]){const s=[{value:"half",label:"Half ring",start:-90,end:90},{value:"three_quarters",label:"Three quarters",start:-135,end:135},{value:"full",label:"Full ring",start:0,end:360}],a=this._ringShape(e,t);return o`
            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shape"}
                .value=${a}
                .selector=${{select:{mode:"dropdown",options:[...s.map(r=>({value:r.value,label:r.label})),{value:"custom",label:"Custom (the angles below)"}]}}}
                @value-changed=${r=>{const i=s.find(n=>n.value===r.detail.value);if(r.detail.value==="custom"&&this._ringShape(e,t)!=="custom"){const n=this._workingConfig.style?.[e]??{};this._updateConfig(`style.${e}.end_angle`,(n.end_angle??t[1])-1);return}i&&(this._updateConfig(`style.${e}.start_angle`,i.start===t[0]?void 0:i.start),this._updateConfig(`style.${e}.end_angle`,i.end===t[1]?void 0:i.end))}}>
            </ha-selector>
        `}_renderMixedUnits(){if(!["pie","donut","polarArea","radar","treemap","barRace","sunburst","sankey"].includes(this._workingConfig.chart_type))return"";const t=this.hass?.states??{},s=[...new Set((this._workingConfig.sources??[]).map(a=>a?.unit??t[a?.entity]?.attributes?.unit_of_measurement).filter(Boolean))];return s.length<2?"":o`<lcards-message type="warning">These series are in different units (${s.join(", ")}): the chart sizes them by their numbers only. Set the same Unit on each, or chart like with like.</lcards-message>`}_renderSplitSettings(){if(!this._applies("split.start"))return"";const e=!!this._workingConfig.split,t=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources.length:0,s=this._workingConfig.id;return o`
            <lcards-form-section
                header="Split"
                description="Split into a small chart per series, in the same space, and join back"
                icon="mdi:view-grid-outline"
                ?expanded=${true}>
                <ha-selector class="split-allow" .hass=${this.hass} .label=${"Can split"}
                    .helper=${t<2?"Needs two series or more":"A Split chip on the chart; buttons and automations can split it too"}
                    .selector=${{boolean:{}}}
                    .value=${e}
                    @value-changed=${a=>this._updateConfig("split",a.detail.value?{...this._workingConfig.split??{}}:void 0)}></ha-selector>
                ${e?o`
                    ${this._field("split.start")}
                    ${this._field("split.chip")}
                    ${this._field("split.columns")}
                    ${this._field("split.same_scale")}
                    <lcards-message type="info">${s?`A button splits it with the split-chart action and card: ${s}; an automation with lcards.split_chart and card_id: ${s}.`:"To split it from a button or an automation, give the chart an id (YAML: id) and use the split-chart action or lcards.split_chart."}</lcards-message>
                `:""}
            </lcards-form-section>
        `}_renderTracerFields(){if(!this._applies("style.markers.tracer.length"))return"";const e=this._getConfigValue("style.markers.tracer"),t=e===true||!!e&&typeof e=="object";return o`
            <ha-selector class="tracer-toggle" .hass=${this.hass} .label=${"Tracer"}
                .helper=${"A dot runs along the end of each line when a new value arrives, like a heart monitor (not with reduced motion)"}
                .selector=${{boolean:{}}}
                .value=${t}
                @value-changed=${s=>this._updateConfig("style.markers.tracer",s.detail.value?e&&typeof e=="object"?e:true:void 0)}></ha-selector>
            ${t?o`
                ${this._field("style.markers.tracer.length")}
                ${this._field("style.markers.tracer.duration")}
                ${this._field("style.markers.tracer.tail")}
                ${this._field("style.markers.tracer.repeat")}
            `:""}
        `}_renderBarTrack(){if(!this._applies("style.bar.track"))return"";const e=this._getConfigValue("style.bar.track"),t=e===true||!!e&&typeof e=="object",s=!!this._getConfigValue("style.bar.segments"),a=p(r=>{const i={...typeof e=="object"&&e?e:{},...r};for(const n of Object.keys(i))(i[n]===void 0||i[n]==="")&&delete i[n];this._updateConfig("style.bar.track",Object.keys(i).length?i:true)},"set");return o`
            <ha-selector class="bar-track" .hass=${this.hass} .label=${"Track behind each bar"}
                .helper=${s?"Segmented bars draw no track: turn segments off to see it":"A full-length rail behind each bar, as a slider's track"}
                .selector=${{boolean:{}}}
                .value=${t}
                @value-changed=${r=>this._updateConfig("style.bar.track",r.detail.value?true:void 0)}></ha-selector>
            ${t?o`
                <label class="field-label">Track colour (default: the grid's colour)</label>
                <lcards-color-picker .hass=${this.hass}
                    .value=${typeof e=="object"?e.color??"":""}
                    @value-changed=${r=>a({color:r.detail.value||void 0})}></lcards-color-picker>
                <ha-selector .hass=${this.hass} .label=${"Track opacity"} .helper=${"Default 0.25"} .required=${false}
                    .selector=${{number:{min:0,max:1,step:.05,mode:"slider"}}}
                    .value=${typeof e=="object"?e.opacity:void 0}
                    @value-changed=${r=>a({opacity:r.detail.value??void 0})}></ha-selector>
            `:""}
        `}_renderSegmentFields(){if(!this._applies("style.bar.segments.size"))return"";const e=!!this._getConfigValue("style.bar.segments"),t=["bar","column"],s=this._workingConfig.chart_type??"line",a=(this._workingConfig.sources??[]).some(r=>t.includes(r?.type??s)&&typeof r?.stack=="string"&&r.stack);return o`
            <ha-selector class="bar-segments" .hass=${this.hass} .label=${"Segmented bars"}
                .helper=${a?"A bar series stacks, so the bars stay plain: segments draw only unstacked bars":"Draw each bar as a row of blocks, the last one cut at the value"}
                .selector=${{boolean:{}}}
                .value=${e}
                @value-changed=${r=>this._updateConfig("style.bar.segments",r.detail.value?{...this._getConfigValue("style.bar.segments")??{},size:this._getConfigValue("style.bar.segments.size")??6}:void 0)}></ha-selector>
            ${e?o`
                ${this._field("style.bar.segments.size")}
                ${this._field("style.bar.segments.gap")}
            `:""}
        `}_renderWindRoseFields(){const e=this._getConfigValue("style.wind_rose.speeds"),t=this._speedsDraft??(Array.isArray(e)?e.join(", "):""),s=p(()=>{if(this._speedsDraft===void 0)return;const a=this._speedsDraft.split(/[\s,;]+/).map(Number).filter(r=>Number.isFinite(r)&&r>0);this._speedsDraft=void 0,this._updateConfig("style.wind_rose.speeds",a.length?[...new Set(a)].sort((r,i)=>r-i):void 0)},"commitSpeeds");return o`
            <ha-selector class="wind-rose-directions" .hass=${this.hass} .label=${"Directions"} .helper=${"8, 16 or 32 compass directions (default 16)"}
                .selector=${{select:{mode:"dropdown",options:["8","16","32"].map(a=>({value:a,label:a}))}}}
                .value=${String(this._getConfigValue("style.wind_rose.directions")??16)}
                @value-changed=${a=>this._updateConfig("style.wind_rose.directions",Number(a.detail.value)===16?void 0:Number(a.detail.value))}></ha-selector>
            <ha-selector class="wind-rose-speeds" .hass=${this.hass} .label=${"Speed ranges"}
                .helper=${"Where each speed range starts, in the speed sensor's unit (e.g. 5, 10, 20, 30). Left empty: five even ranges up to the highest speed"}
                .selector=${{text:{}}}
                .value=${t}
                @value-changed=${a=>{this._speedsDraft=String(a.detail.value??"")}}
                @focusout=${s}></ha-selector>
            ${this._field("style.wind_rose.calm",{label:"Calm below",helper:"Speeds below this count as calm and show in the middle. Left empty: no calm"})}
        `}_renderSankeySettings(){return o`
            <lcards-form-section
                header="Sankey"
                description="The total and untracked boxes (grouping by area is on the board, Data tab)"
                icon="mdi:source-branch"
                ?expanded=${true}>
                ${this._field("style.sankey.total_name",{label:"Total box name",helper:"The box that holds several boxes at the top (default Total)"})}
                ${this._field("style.sankey.untracked",{label:"Show untracked",helper:"What a box's parts don't account for, as a box of its own"})}
                ${this._getConfigValue("style.sankey.untracked")!==false?this._field("style.sankey.untracked_name",{label:"Untracked box name",helper:"Default Untracked"}):""}
                ${this._applies("style.sankey.orient")?o`
                    <lcards-form-section header="Look" icon="mdi:palette-swatch-variant" nested outlined ?expanded=${true}
                        description="Which way the flows run, how the boxes line up, and the boxes' and flows' look">
                        ${this._field("style.sankey.orient",{helper:"Left to right, or top to bottom with each box's label under it"})}
                        ${this._field("style.sankey.nodes.align",{helper:"Justify puts the boxes without parts in the last column"})}
                        ${this._field("style.sankey.nodes.color_by",{helper:"Column: every box in a column one colour, from the palette. A series' own colour still wins"})}
                        ${this._field("style.sankey.nodes.width")}
                        ${this._field("style.sankey.nodes.gap")}
                        ${this._renderSankeyLinkColor()}
                        ${this._field("style.sankey.links.curveness",{helper:"0 is straight"})}
                    </lcards-form-section>
                `:""}
            </lcards-form-section>
        `}_renderSankeyLinkColor(){const e=this._getConfigValue("style.sankey.links.color"),s=e===void 0||["gradient","source","target"].includes(e)?e??"gradient":"color";return o`
            <ha-selector .hass=${this.hass} .label=${"Flow colour"} .required=${false}
                .selector=${{select:{mode:"dropdown",options:[{value:"gradient",label:"Gradient (from box to box)"},{value:"source",label:"The box it leaves"},{value:"target",label:"The box it enters"},{value:"color",label:"One colour"}]}}}
                .value=${s}
                @value-changed=${a=>{const r=a.detail.value;r!==s&&this._updateConfig("style.sankey.links.color",r==="gradient"?void 0:r==="color"?"var(--lcars-orange)":r)}}>
            </ha-selector>
            ${s==="color"?this._renderSingleColorPicker("style.sankey.links.color","One colour for every flow"):""}
        `}_renderSankeyBoard(e,t,s){const a=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],r=Array.isArray(this._workingConfig.style?.sankey?.boxes)?this._workingConfig.style.sankey.boxes:[],i=String(this._workingConfig.style?.sankey?.total_name??"").trim()||"Total",n=this.hass?.states??{},{boxes:l,parentOf:c,feedsInto:u}=s,g=new Map;l.forEach((h,y)=>{h.kind!=="untracked"&&g.set(h.name,y)});const f=l.findIndex(h=>h.kind==="total"),$=new Set([...u.values()].flat()),A=p(h=>l.map((y,v)=>v).filter(y=>c.get(y)===h&&l[y].kind!=="untracked"&&!$.has(y)),"partsOf"),D=p(h=>u.get(h)??[],"fedOf"),m=l.map((h,y)=>y).filter(h=>l[h].kind!=="total"&&l[h].kind!=="untracked"&&!$.has(h)&&(!c.has(h)||c.get(h)===f)),w=f>=0?D(f):g.has(i)?D(g.get(i)):[],b=e.map(h=>h.unit??n[h.entity]?.attributes?.unit_of_measurement).find(Boolean)??"",d=p((h,y)=>{const v=g.get(y);for(let k=g.get(h),T=0;k!==void 0&&T<=l.length;k=c.get(k),T++)if(k===v)return true;return false},"inside"),E=p(h=>{const y=g.get(h),v=y===void 0?void 0:l[y].index;return v===void 0?null:e[v]},"seriesOf"),z=p(async(h,y,v)=>{if(h===y||h===i||y&&v==="part_of"&&d(y,h))return;const k=E(h);if(k){const T=p(O=>Object.fromEntries(Object.entries({...O,part_of:v==="part_of"?y:void 0,feeds:v==="feeds"?y:void 0}).filter(([,P])=>P!=null&&P!=="")),"placed"),S=k.fromTarget?e.filter(O=>O.sourceIndex===k.sourceIndex).length:0;if(S>1){const O=await Ue({title:`Move ${h}`,message:`${h} is one of ${S} entities this series brings in from an area or label. Move only it (the series leaves it out and it gets a series of its own), or all ${S}?`,choices:[{value:"all",label:`Move all ${S}`},{value:"one",label:`Move only ${h}`}],startEl:this});if(!O)return;if(O==="one")return this._splitFromTarget(k.sourceIndex,k.entity,T)}const q=a.map((O,P)=>P===k.sourceIndex?T(O):O);this._updateConfig("sources",q)}else{const T=r.filter(P=>String(P?.name??"").trim()!==h),S={name:h,...y&&v==="part_of"&&{part_of:y},...y&&v==="feeds"&&{feeds:y}},O=r.some(P=>String(P?.name??"").trim()===h)||Object.keys(S).length>1?[...T,S]:T;this._updateConfig("style.sankey.boxes",O.length?O:void 0)}},"place"),G=p((h,y)=>({dragover:p(v=>{!this._boardDrag||this._boardDrag===h||(v.preventDefault(),v.stopPropagation(),v.currentTarget.classList.add("drop-here"))},"dragover"),dragleave:p(v=>v.currentTarget.classList.remove("drop-here"),"dragleave"),drop:p(v=>{v.preventDefault(),v.stopPropagation(),v.currentTarget.classList.remove("drop-here");const k=this._boardDrag;this._boardDrag=null,k&&z(k,h,y)},"drop")}),"drop"),Y=p(h=>{const y=l[h].name,v=E(y),k=v?t[l[h].index]:l[h].value,T=v?.fromTarget?e.filter(_=>_.sourceIndex===v.sourceIndex).length:0,S=T>1?`One of ${T} entities from the same source: dragging moves all of them`:"Drag into a box, onto Fed by, or to Top level",q=o`<span slot="trigger" class="board-chip ${v?"":"named"}" draggable="true" title=${S}
                data-source=${v?String(v.sourceIndex):""}
                @dragstart=${_=>{_.stopPropagation(),this._boardDrag=y,_.dataTransfer&&(_.dataTransfer.effectAllowed="move",_.dataTransfer.setData("text/plain",y)),this.shadowRoot?.querySelector(".sankey-board")?.classList.add("dragging")}}
                @dragend=${()=>{this._boardDrag=null,this.shadowRoot?.querySelector(".sankey-board")?.classList.remove("dragging")}}>
                <ha-icon icon=${v?T>1?"mdi:flash-outline":"mdi:flash":"mdi:package-variant"}></ha-icon>${y}${k!=null&&k>.001?o`<span class="board-value">${Math.round(k*10)/10} ${b}</span>`:""}
            </span>`,O=l.map((_,Oe)=>Oe).filter(_=>_!==h&&l[_].kind!=="untracked"&&l[_].kind!=="total"&&!$.has(_)),P=O.map(_=>l[_].name).filter(_=>!d(_,y)),ce=p(_=>!E(_)||A(g.get(_)).length>0,"holds"),he=P.filter(ce),ue=P.filter(_=>!ce(_)),De=O.map(_=>l[_].name).filter(_=>!d(y,_)),pe=c.has(h)&&c.get(h)!==f?l[c.get(h)].name:null,Ee=!v&&y!==i;return o`
                <ha-dropdown class="chip-menu" placement="bottom-start"
                    @wa-select=${_=>this._onBoxMenu(y,String(_.detail?.item?.value??""),z)}>
                    ${q}
                    ${he.length?o`<div class="menu-head">Part of</div>
                        ${he.map(_=>o`<ha-dropdown-item value=${`part_of:${_}`} ?disabled=${_===pe}>
                            <ha-icon slot="icon" icon="mdi:package-variant"></ha-icon>${_}</ha-dropdown-item>`)}`:""}
                    ${ue.length?o`<div class="menu-head">Inside another meter</div>
                        ${ue.map(_=>o`<ha-dropdown-item value=${`part_of:${_}`} ?disabled=${_===pe}>
                            <ha-icon slot="icon" icon="mdi:flash"></ha-icon>${_}</ha-dropdown-item>`)}`:""}
                    <div class="menu-head">Feeds</div>
                    <ha-dropdown-item value=${`feeds:${i}`}>
                        <ha-icon slot="icon" icon="mdi:arrow-right-bold"></ha-icon>Everything at the top</ha-dropdown-item>
                    ${De.map(_=>o`<ha-dropdown-item value=${`feeds:${_}`}>
                        <ha-icon slot="icon" icon="mdi:arrow-right"></ha-icon>${_}</ha-dropdown-item>`)}
                    <div class="menu-sep" role="separator"></div>
                    <ha-dropdown-item value="top"><ha-icon slot="icon" icon="mdi:arrow-collapse-up"></ha-icon>Move to the top</ha-dropdown-item>
                    ${Ee?o`
                        <ha-dropdown-item value="rename"><ha-icon slot="icon" icon="mdi:rename"></ha-icon>Rename</ha-dropdown-item>
                        <ha-dropdown-item value="delete" variant="danger"><ha-icon slot="icon" icon="mdi:delete"></ha-icon>Delete box</ha-dropdown-item>
                    `:""}
                </ha-dropdown>`},"chip"),le=p((h,y,v,k,T=false)=>{const S=G(h,"feeds");return o`
                <div class="board-fed ${y.length||T?"":"board-empty-row"}" @dragover=${S.dragover} @dragleave=${S.dragleave} @drop=${S.drop}>
                    <span class="board-label">${v}</span>${y.length?y.map(Y):o`<span class="board-empty">${k}</span>`}
                </div>`},"fedStrip"),de=p((h,y)=>{const v=l[h].name,k=A(h),T=G(v,"part_of");return o`
                <div class="board-box" @dragover=${T.dragover} @dragleave=${T.dragleave} @drop=${T.drop}>
                    <div class="board-box-head">${Y(h)}</div>
                    ${le(v,D(h),"Fed by","drop a supply here")}
                    <div class="board-parts ${k.length?"":"board-empty-row"}">
                        ${k.length?k.map(S=>A(S).length||D(S).length||!E(l[S].name)&&y<4?de(S,y+1):Y(S)):o`<span class="board-empty">drop its parts here</span>`}
                        ${k.length?o`<span class="board-empty board-slot">drop another part here</span>`:""}
                    </div>
                </div>
            `},"box"),J=G(null,null),Ae=a.some(K),V=this._workingConfig.style?.sankey?.levels;return o`
            <div class="sankey-board">
                <div class="board-group">
                    <span class="board-label">Group what's at the top by</span>
                    ${st({options:[{value:"none",label:"Nothing"},{value:"area",label:"Area",icon:"mdi:home-group"},{value:"floor",label:"Floor and area",icon:"mdi:home-floor-1"}],selected:!Array.isArray(V)||!V.length?"none":V.includes("floor")?"floor":"area",onSelect:p(h=>this._updateConfig("style.sankey.levels",h==="none"?void 0:h==="floor"?["floor","area"]:["area"]),"onSelect")})}
                    ${Ae&&!(Array.isArray(V)&&V.length)?o`<span class="hint">The entities of a label or area stand at the top: group them by area to put each under its room.</span>`:""}
                </div>
                <div class="board-top" @dragover=${J.dragover} @dragleave=${J.dragleave} @drop=${J.drop}>
                    <span class="board-label">Top level</span>
                    ${le(i,w,"Fed by (everything)","drop a supply here to feed everything",true)}
                    ${m.map(h=>de(h,0))}
                </div>
                <ha-button appearance="outlined" @click=${async()=>{const h=await me({title:"New box",message:"A box without a series of its own, such as a room or a floor. Drag series into it.",label:"Box name"});!h||g.has(h)||this._updateConfig("style.sankey.boxes",[...r,{name:h}])}}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    New box
                </ha-button>
            </div>
        `}_splitFromTarget(e,t,s){const a=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],r=a[e];if(!r?.target||!t)return;const i=[].concat(r.target.exclude?.entity_id??[]),n={...r.target,exclude:{...r.target.exclude??{},entity_id:[...new Set([...i,t])]}},{target:l,filter:c,sort:u,max_items:g,name:f,part_of:$,feeds:A,...D}=r,m=[...a];m[e]={...r,target:n},m.splice(e+1,0,s({...D,entity:t})),this._updateConfig("sources",m)}async _onBoxMenu(e,t,s){if(t==="top")return s(e,null,null);const[a,...r]=t.split(":");if(a==="part_of"||a==="feeds")return s(e,r.join(":"),a);if(t==="rename"){const i=String(await me({title:"Rename box",message:"A new name for the box. Everything part of it or feeding it follows.",label:"Box name",value:e,confirmText:"Rename"})??"").trim();i&&i!==e&&this._changeSankeyBox(e,i)}else t==="delete"&&await ge({title:"Delete box",message:`Delete the box "${e}"? What was part of it or fed it moves to the top.`})&&this._changeSankeyBox(e,null)}_changeSankeyBox(e,t){const s=p(l=>String(l??"").trim()===e?t??void 0:l,"swap"),a=p(l=>Object.fromEntries(Object.entries(l).filter(([,c])=>c!==void 0)),"clean"),r=(Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[]).map(l=>l&&typeof l=="object"?a({...l,part_of:s(l.part_of),feeds:s(l.feeds)}):l),n=(Array.isArray(this._workingConfig.style?.sankey?.boxes)?this._workingConfig.style.sankey.boxes:[]).filter(l=>t!==null||String(l?.name??"").trim()!==e).map(l=>a({...l,name:String(l?.name??"").trim()===e?t:l.name,part_of:s(l.part_of),feeds:s(l.feeds)}));this._updateConfig("sources",r),this._updateConfig("style.sankey.boxes",n.length?n:void 0)}_locateOnBoard(e){const t=e.detail?.sourceIndex,s=this.shadowRoot?.querySelector(".sankey-board");if(!s)return;s.scrollIntoView({block:"start",behavior:fe()?"auto":"smooth"});const a=[...s.querySelectorAll(`.board-chip[data-source="${t}"]`)];a.forEach(r=>r.classList.add("located")),setTimeout(()=>a.forEach(r=>r.classList.remove("located")),1600)}_renderSankeyFlows(){const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],t=this.hass?.states??{},s=this._sankeySeries(),a=s.map(m=>{const w=Number(t[m.entity]?.state);return m.statistics||m.datasource||!Number.isFinite(w)?null:w}),r=at({series:s,amounts:a.map(m=>m===null?1:Math.max(m,0)||1e-4),style:this._workingConfig.style??{},hass:this.hass}),{boxes:i,flows:n,warnings:l}=r,c=p(m=>s[m]?.unit??t[s[m]?.entity]?.attributes?.unit_of_measurement??"","unitOf"),u=p(m=>{const w=m.index??n.find(d=>(d.from===m.to||d.to===m.to)&&d.index!==void 0)?.index;if(m.index!==void 0&&a[m.index]===null)return"";const b=(w!==void 0?c(w):"")||s.map((d,E)=>c(E)).find(Boolean)||"";return`${Math.round(m.value*10)/10} ${b}`.trim()},"valueOf"),g=new Set(n.map(m=>m.to)),f=i.map((m,w)=>w).filter(m=>!g.has(m)&&n.some(w=>w.from===m)),$=[],A=new Set,D=p((m,w)=>{if(!A.has(m)){A.add(m);for(const b of n.filter(d=>d.from===m))$.push({depth:w,text:`${i[b.from].name} → ${i[b.to].name}`,value:u(b),muted:b.kind==="untracked"||b.kind==="total"}),D(b.to,w+1)}},"walk");for(const m of f)D(m,0);return o`
            <lcards-form-section header="2. How it flows" icon="mdi:source-branch" ?expanded=${true}
                description="Where each box goes: drag it, or tap it for a menu">
                ${ye({header:"How a sankey is built",icon:"mdi:source-branch",open:s.length<2,body:o`
                        ${vt}
                        <p>Each series is a box as big as its value. A box can be <strong>part of</strong> another (a room in the house, a device in a room), or <strong>feed</strong> one (the grid or solar, flowing in from the left). What a box's parts don't account for shows as Untracked.</p>
                        <p>Drag a box into another to make it a part, onto <strong>Fed by</strong> to make it feed that box, or to <strong>Top level</strong>; or tap it for the same choices. <strong>New box</strong> adds a room or a floor without a series of its own.</p>
                        <div class="info-guide-links"><a href=${M(F.chartSankey)} target="_blank" rel="noopener noreferrer">Sankey docs →</a></div>
                    `})}
                ${l.map(m=>o`<lcards-message type="warning">${m}</lcards-message>`)}
                ${e.length?this._renderSankeyBoard(s,a,r):o`<p class="hint">Add what to measure in step 1 first: a series per meter, or every power meter of an area or label.</p>`}
                ${$.length?o`
                    <lcards-form-section header="The flows as text" icon="mdi:format-list-text" nested outlined ?expanded=${false}
                        description="What the chart draws now, with today's values">
                        <div class="flow-list">
                            ${$.map(m=>o`<div class="flow-line ${m.muted?"muted":""}" style="padding-left: calc(${m.depth} * var(--ha-space-4))">
                                <span>${m.text}</span><span class="flow-value">${m.value}</span>
                            </div>`)}
                        </div>
                    </lcards-form-section>
                `:""}
            </lcards-form-section>
        `}_renderBandWhen(e,t,s){const a=Array.isArray(e.states)?e.states:[],r=a.find(b=>/^(above|below|at_least|at_most|between|between_exclusive):/.test(String(b))),i=this._bandModes.get(t)??(r?"range":"states"),[n="above",l="",c=""]=r?String(r).split(":"):[],u=this._bandDrafts.get(t),g=u?.op??(n.startsWith("between")?"between":n==="at_least"?"above":n==="at_most"?"below":n),f=u?u.a:l,$=u?u.b:c,A=e.entity?this.hass?.states?.[e.entity]:void 0,D=e.attribute?A?.attributes?.[e.attribute]:A?.state,m=D!=null&&D!==""&&Number.isFinite(Number(D)),w=p((b,d,E)=>{const z=b==="between"?d!==""&&E!==""?`between:${d}:${E}`:null:d!==""?`${b}:${d}`:null;this._bandDrafts.set(t,{op:b,a:d,b:E}),s({states:z?[z]:void 0}),this.requestUpdate()},"writeRange");return o`
            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shade when"}
                .value=${i}
                .helper=${m&&i==="states"?`Its value is a number (now ${D}): shade a range of it instead`:""}
                .selector=${{select:{mode:"dropdown",options:[{value:"states",label:"It is in one of these states"},{value:"range",label:"Its value is in a range"}]}}}
                @value-changed=${b=>{const d=b.detail.value;!d||d===i||(this._bandModes.set(t,d),this._bandDrafts.delete(t),s({states:void 0}),this.requestUpdate())}}>
            </ha-selector>
            ${i==="states"?o`
                <ha-selector .required=${false} .hass=${this.hass} .label=${"States"} .value=${a.length?a:["active"]}
                    .helper=${"Exact states (heat, playing) or active, inactive, unavailable. Default: active"}
                    .selector=${{select:{multiple:true,custom_value:true,options:["active","inactive","unavailable"]}}}
                    @value-changed=${b=>{const d=b.detail.value;s({states:Array.isArray(d)&&d.length&&!(d.length===1&&d[0]==="active")?d:void 0})}}>
                </ha-selector>
            `:o`
                <div class="band-range">
                    <ha-selector .required=${false} .hass=${this.hass} .label=${"When"} .value=${g}
                        .selector=${{select:{mode:"dropdown",options:[{value:"above",label:"Above"},{value:"below",label:"Below"},{value:"between",label:"Between"}]}}}
                        @value-changed=${b=>{b.detail.value&&w(b.detail.value,f,$)}}>
                    </ha-selector>
                    <ha-selector .required=${false} .hass=${this.hass} .label=${g==="between"?"From":"Value"} .value=${f===""?void 0:Number(f)}
                        .selector=${{number:{mode:"box",step:"any"}}}
                        @value-changed=${b=>w(g,b.detail.value??"",$)}>
                    </ha-selector>
                    ${g==="between"?o`<ha-selector .required=${false} .hass=${this.hass} .label=${"To"} .value=${$===""?void 0:Number($)}
                        .selector=${{number:{mode:"box",step:"any"}}}
                        @value-changed=${b=>w(g,f,b.detail.value??"")}>
                    </ha-selector>`:""}
                </div>
            `}
        `}_renderStateBands(){const e=Array.isArray(this._workingConfig.state_bands)?this._workingConfig.state_bands:[],t=p(a=>this._updateConfig("state_bands",a.length?a:void 0),"setBands"),s=p((a,r)=>t(e.map((i,n)=>{if(n!==a)return i;const l={...i,...r};return Object.fromEntries(Object.entries(l).filter(([,c])=>c!==void 0&&c!==""&&c!==null))})),"patch");return o`
            <lcards-form-section header="State bands" icon="mdi:texture-box"
                description="Shade the times an entity was in a state (a thermostat heating) behind the series"
                ?expanded=${e.length>0}>
                ${e.map((a,r)=>o`
                    <lcards-form-section header=${a.entity||`Band ${r+1}`} icon="mdi:texture-box" nested outlined ?expanded=${true}>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Entity"} .value=${a.entity??""}
                            .selector=${{entity:{}}}
                            @value-changed=${i=>s(r,{entity:i.detail.value})}>
                        </ha-selector>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Attribute"} .value=${a.attribute??""}
                            .helper=${"Shade an attribute instead of the state, e.g. hvac_action"}
                            .selector=${{attribute:{entity_id:a.entity,hide_attributes:Ce[String(a.entity??"").split(".")[0]]??[]}}}
                            @value-changed=${i=>s(r,{attribute:i.detail.value})}>
                        </ha-selector>
                        ${ee(a.entity,a.attribute)?o`<lcards-message type="warning">${ee(a.entity,a.attribute)}.</lcards-message>`:""}
                        ${this._renderBandWhen(a,r,i=>s(r,i))}
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Minimum duration"} .value=${a.min_duration??""}
                            .helper=${"Shorter states join the run before them, e.g. 30s, 5min"}
                            .selector=${{text:{}}}
                            @value-changed=${i=>s(r,{min_duration:i.detail.value})}>
                        </ha-selector>
                        <label class="field-label">Colour</label>
                        <div class="hint">Blank: the theme's state colours, as Home Assistant's history uses</div>
                        <lcards-color-picker .hass=${this.hass}
                            .value=${typeof a.color=="string"?a.color:""}
                            @value-changed=${i=>s(r,{color:i.detail.value})}>
                        </lcards-color-picker>
                        ${a.color&&typeof a.color=="object"?o`<div class="hint">A colour per state is set in YAML; picking one here replaces it.</div>`:""}
                        <ha-selector .hass=${this.hass} .label=${"Opacity"} .required=${false} .value=${a.opacity??.2}
                            .selector=${{number:{mode:"slider",min:0,max:1,step:.05}}}
                            @value-changed=${i=>s(r,{opacity:i.detail.value===.2?void 0:i.detail.value})}>
                        </ha-selector>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Write the state on each band"} .value=${a.label??false}
                            .selector=${{boolean:{}}}
                            @value-changed=${i=>s(r,{label:i.detail.value||void 0})}>
                        </ha-selector>
                        <ha-button variant="danger" appearance="plain" @click=${()=>{this._bandModes.clear(),this._bandDrafts.clear(),t(e.filter((i,n)=>n!==r))}}>
                            <ha-icon icon="mdi:delete" slot="start"></ha-icon>
                            Remove band
                        </ha-button>
                    </lcards-form-section>
                `)}
                <ha-button appearance="outlined" @click=${()=>t([...e,{}])}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add state band
                </ha-button>
            </lcards-form-section>
        `}_renderDataSourceHelp(){return o`
            <lcards-form-section variant="guide" header="Help: where to start, sources and docs" icon="mdi:help-circle" ?expanded=${false} outlined>
                <div class="info-guide-body">
                    <h4>Where to start</h4>
                    <p>Pick a chart type below, then add a series for each sensor under Series (or one series for every entity of a label or area). The preview on the right draws as you go; Appearance, Elements and Theme style it.</p>

                    <h4>Entity history</h4>
                    <p>Plots an entity's recorded history for the chart's time span, then follows live changes.</p>

                    <h4>Entity long-term statistics</h4>
                    <p>Plots hourly, daily or monthly statistics (mean, min, max, sum, ...) for sensors with a state class. Best for long spans.</p>

                    <h4>Data source</h4>
                    <p>Plots a named data source, optionally one of its processor buffers (smoothing, rate, statistics, ...). Use "Manage data sources" to add one.</p>

                    <h4>Grouping</h4>
                    <p>Buckets points into fixed intervals. Range area, box plot and candlestick charts need min/max band, box plot values or open/high/low/close grouping.</p>

                    <div class="info-guide-links">
                        <a href=${M(F.chartSeries)} target="_blank" rel="noopener noreferrer">Series and time →</a>
                        <a href=${M(F.chartGrouping)} target="_blank" rel="noopener noreferrer">Grouping →</a>
                        <a href=${M(F.chartStatistics)} target="_blank" rel="noopener noreferrer">Long-term statistics →</a>
                        <a href=${M(F.datasources)} target="_blank" rel="noopener noreferrer">Data sources →</a>
                    </div>
                </div>
            </lcards-form-section>
        `}_closeDataSourceEditor(){this._showDataSourceEditor=false,this.requestUpdate(),L.debug("[ChartStudio] Closed inline DataSource editor")}_handleSeriesConfigChanged(e){e.stopPropagation();const t=e.detail.config,s={...this._workingConfig};t.sources!==void 0&&(s.sources=t.sources),t.data_sources!==void 0&&(s.data_sources={...t.data_sources}),this._workingConfig=s,L.debug("[ChartStudio] Series configuration updated:",{seriesCount:this._workingConfig.sources?.length||0,dataSourceCount:Object.keys(this._workingConfig.data_sources||{}).length}),this._updatePreviewCard(),this.requestUpdate()}_getNestedValue(e){const t=e.split(".");let s=this._workingConfig;for(const a of t)if(s=s?.[a],s===void 0)return;return s}_setNestedValue(e,t){const s=e.split("."),a=s.pop();this._workingConfig={...this._workingConfig};let r=this._workingConfig;for(const i of s)r[i]||(r[i]={}),r=r[i];t==null||t===""?delete r[a]:r[a]=t,e.includes("colors")&&L.debug(`[ChartStudio] Color config updated: ${e} =`,t),this.requestUpdate(),this._schedulePreviewUpdate()}_getSchemaByPath(e){const t=e.split(".");let s=this._chartSchema;for(const a of t)if(s.properties&&s.properties[a])s=s.properties[a];else return{type:"string","x-ui-hints":{selector:{text:{}}}};return s}_applies(e){if(!qe(e,this._workingConfig.chart_type,R(this._workingConfig))||!et(e,s=>this._getSchemaForPath(s,true),s=>this._getConfigValue(s)))return false;const t=this._workingConfig.chart_type??"line";return mt.has(t)?bt.has(e)?this._drawsAny(["line","area"]):yt.has(e)?this._drawsAny(["line","area","scatter"]):_t.has(e)?this._drawsAny(["bar","column"]):true:true}_drawsAny(e){const t=this._workingConfig.chart_type??"line";return(Array.isArray(this._workingConfig.sources)&&this._workingConfig.sources.length?this._workingConfig.sources:[{}]).some(a=>e.includes(a?.type??t))}_anyApplies(e){return e.some(t=>this._applies(t))}_field(e,t){return this._applies(e)?N.renderField(this,e,t):""}_renderSingleColorPicker(e,t,s=""){if(!this._applies(e))return"";const a=this._getNestedValue(e)||"";return be(this,e,t,o`
            <div style="margin-bottom: 12px;">
                <label class="field-label">${t}</label>
                ${s?o`<div class="hint">${s}</div>`:""}
                <lcards-color-picker
                    .hass=${this.hass}
                    .value=${typeof a=="string"?a:""}
                    @value-changed=${r=>{this._setNestedValue(e,r.detail.value)}}>
                </lcards-color-picker>
            </div>
        `)}_renderColorList(e,t,s=""){if(!this._applies(e))return"";const a=this._getNestedValue(e)||[];return o`
            <lcards-color-list
                .hass=${this.hass}
                .colors=${a}
                .label=${t}
                .description=${s}
                @colors-changed=${r=>{this._setNestedValue(e,r.detail.colors)}}>
            </lcards-color-list>
        `}_renderGradientConfig(){return this._getNestedValue("style.fill.gradient.type"),this._getNestedValue("style.fill.gradient.shade_intensity"),o`
            <div class="gradient-config" style="padding-left: 16px; border-left: 2px solid var(--divider-color); margin-top: 16px;">
                <h4 style="margin: 0 0 12px 0;">Gradient Settings</h4>

                ${this._field("style.fill.gradient.type",{label:"Gradient Direction"})}

                ${this._field("style.fill.gradient.shade_intensity",{label:"Shade Intensity"})}

                ${this._field("style.fill.gradient.shade",{label:"Shade"})}
                ${this._field("style.fill.gradient.opacity_from",{label:"Start opacity"})}
                ${this._field("style.fill.gradient.opacity_to",{label:"End opacity"})}
            </div>
        `}_renderAppearanceTab(){const e=this._getNestedValue("style.fill.type")||"solid";return o`
            <lcards-message type="info">
                Colours are any LCARdS colour: a CSS variable (<code>var(--lcars-blue)</code>), a theme: token, alpha() or mix(), or hex and rgba; a list cycles through the series.
            </lcards-message>

            ${this._workingConfig.chart_type==="rangeBar"?o`
                <lcards-form-section
                    header="Timeline"
                    description="How the timeline's bars are laid out"
                    icon="mdi:chart-timeline"
                    ?expanded=${true}>
                    ${this._field("style.timeline.group_rows",{label:"One row per name",helper:"Series with the same name share a row"})}
                    ${this._field("style.timeline.show_labels",{label:"Labels on the bars",helper:"Write each bar's state on it"})}
                    ${this._field("style.data_labels.font_size",{label:"Label size"})}
                </lcards-form-section>
            `:""}

            ${["pie","donut","polarArea"].includes(this._workingConfig.chart_type)?o`
                <lcards-form-section
                    header="Slices"
                    description="The slices' corners and gaps, part of a circle, the donut's hole"
                    icon="mdi:chart-donut"
                    ?expanded=${true}>
                    ${this._renderRingShape("pie",[0,360])}
                    ${this._ringShape("pie",[0,360])==="custom"?o`
                        ${this._field("style.pie.start_angle",{helper:"Degrees clockwise from the top (0 is the top)"})}
                        ${this._field("style.pie.end_angle",{helper:"Degrees clockwise from the top"})}
                    `:""}
                    ${this._field("style.pie.gap",{helper:"Degrees between the slices (0: they touch)"})}
                    ${this._field("style.pie.border_radius")}
                    ${this._field("style.pie.hollow",{helper:"The empty middle, in percent of the radius (default 60)"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="radialBar"?o`
                <lcards-form-section
                    header="Gauges"
                    description="The arc, the rings and the value in the middle"
                    icon="mdi:gauge"
                    ?expanded=${true}>
                    ${this._renderRingShape()}
                    ${this._ringShape()==="custom"?o`
                        ${this._field("style.gauge.start_angle",{label:"Start angle",helper:"Degrees clockwise from the top (0 is the top)"})}
                        ${this._field("style.gauge.end_angle",{label:"End angle",helper:"Degrees clockwise from the top"})}
                    `:""}
                    ${this._field("style.gauge.hollow",{label:"Hollow",helper:"The empty middle, in percent of the radius (default 65)"})}
                    ${this._field("style.gauge.total",{label:"Show the total",helper:"The sum of all gauges in the centre (with two or more series)"})}
                    ${this._field("style.gauge.percent",{label:"Values as percent",helper:"Write each gauge's value as a percent of its range"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="gauge"?o`
                <lcards-form-section
                    header="Dial"
                    description="The arc and the range of the needle gauge"
                    icon="mdi:gauge"
                    ?expanded=${true}>
                    <lcards-message type="info">Colour bands (red below 20, orange up to 80) are set on the series: Data tab, the series, Display, Colour: By value (bands).</lcards-message>
                    ${this._field("style.gauge.min",{label:"Lowest value",helper:"Default 0"})}
                    ${this._field("style.gauge.max",{label:"Highest value",helper:"Default 100"})}
                    ${this._field("style.gauge.start_angle",{label:"Start angle",helper:"Degrees clockwise from the top (default -135)"})}
                    ${this._field("style.gauge.end_angle",{label:"End angle",helper:"Degrees clockwise from the top (default 135)"})}
                    ${this._field("style.gauge.needle",{helper:"None with a filled arc makes a ring gauge"})}
                    ${this._field("style.gauge.progress",{helper:"Fill the arc up to the value, in the series' colour (or the band the value is in)"})}
                    ${this._field("style.gauge.ticks",{helper:"The ticks and numbers round the arc"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="barRace"?o`
                <lcards-form-section
                    header="Bar race"
                    description="How many bars the ranking shows"
                    icon="mdi:podium"
                    ?expanded=${true}>
                    ${this._field("style.bar_race.max_items",{label:"Most bars",helper:"Show only the highest ones (default all)"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="sunburst"?o`
                <lcards-form-section
                    header="Rings"
                    description="The rings from the middle out"
                    icon="mdi:chart-donut-variant"
                    ?expanded=${true}>
                    ${this._field("style.sunburst.levels",{label:"Rings",helper:"From each entity's place in Home Assistant (default: area). A series path overrides them"})}
                    ${this._field("style.sunburst.border_radius")}
                    ${this._field("style.sunburst.labels.rotate",{helper:"Outward from the middle, round the ring, or level"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="treemap"?o`
                <lcards-form-section
                    header="Rectangles"
                    description="The space between the rectangles and their corners"
                    icon="mdi:view-dashboard-variant"
                    ?expanded=${true}>
                    ${this._field("style.treemap.gap")}
                    ${this._field("style.treemap.border_radius")}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="sankey"?this._renderSankeySettings():""}
            ${this._renderSplitSettings()}
            ${this._workingConfig.chart_type==="polarBar"&&R(this._workingConfig)==="wind_rose"?o`
                <lcards-form-section
                    header="Wind rose"
                    description="The compass directions, the speed ranges and calm"
                    icon="mdi:weather-windy"
                    ?expanded=${true}>
                    ${this._renderWindRoseFields()}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="radar"?o`
                <lcards-form-section
                    header="Scale"
                    description="The values at the middle and at the rim, shared by every spoke"
                    icon="mdi:radar"
                    ?expanded=${true}>
                    ${this._field("style.radar.min",{label:"Middle",helper:"Default 0"})}
                    ${this._field("style.radar.max",{label:"Rim",helper:"Default: just above the highest value"})}
                    ${this._field("style.radar.shape",{helper:"Circle: round rings, a sensor scope"})}
                    ${this._field("style.radar.bands",{helper:"Shade every other ring, faintly"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="calendar"?o`
                <lcards-form-section
                    header="Days"
                    description="How the days are laid out"
                    icon="mdi:calendar-month"
                    ?expanded=${true}>
                    ${this._field("style.calendar.orient",{helper:"Weeks down suits a tall card"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="boxPlot"?o`
                <lcards-form-section
                    header="Boxes"
                    description="The colour of the boxes"
                    icon="mdi:chart-box-outline"
                    ?expanded=${true}>
                    ${this._renderSingleColorPicker("style.box_plot.color","Box colour","Default: LCARS blue")}
                </lcards-form-section>
            `:""}

            ${$t.has(this._workingConfig.chart_type)?o`
                <lcards-form-section
                    header="3D"
                    description=${this._workingConfig.chart_type==="scatter3D"?"The scene":this._workingConfig.chart_type==="surface"?"The scene, its rows and the sheet":"The scene and its rows"}
                    icon="mdi:cube-outline"
                    ?expanded=${true}>
                    ${this._workingConfig.chart_type!=="scatter3D"?this._field("style.grid3d.rows",{label:"Rows",helper:"Days of the week combine every week in the window: a punch card"}):""}
                    ${this._field("style.grid3d.rotate",{label:"Turn slowly by itself",helper:"Not with reduced motion. Drag to turn it, ctrl and the wheel or a pinch to zoom"})}
                    ${this._workingConfig.chart_type==="surface"?this._field("style.surface.wireframe",{label:"Grid lines on the surface"}):""}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="candlestick"?o`
                <lcards-form-section
                    header="Candles"
                    description="Rising and falling candle colours"
                    icon="mdi:chart-gantt"
                    ?expanded=${true}>
                    ${this._renderSingleColorPicker("style.colors.candlestick.up","Rising","Default: the theme's success colour")}
                    ${this._renderSingleColorPicker("style.colors.candlestick.down","Falling","Default: the theme's error colour")}
                </lcards-form-section>
            `:""}

            <!-- Series Colors (Primary) -->
            <lcards-form-section
                header="Series Colors"
                description="Primary colors for data series (array of colors)"
                icon="mdi:palette"
                ?expanded=${true}>

                ${this._renderColorList("style.colors.series","Series Colors","Colors for each data series - cycles through array")}
            </lcards-form-section>

            <!-- Stroke Configuration -->
            ${this._anyApplies(["style.stroke.width","style.stroke.curve","style.stroke.dash_array","style.colors.stroke"])?o`
            <lcards-form-section
                header="Stroke Configuration"
                description="Line and border styling"
                icon="mdi:brush"
                ?expanded=${true}>

                ${this._field("style.stroke.width",{label:"Stroke Width",helper:"Line thickness in pixels (affects all series)"})}

                ${this._field("style.stroke.curve",{label:"Curve Type",helper:"Choose straight lines or smooth curves between data points"})}

                ${this._field("style.stroke.dash_array",{label:"Dash length",helper:"Dashed line pattern length (0 = solid line)"})}

                ${this._renderColorList("style.colors.stroke","Stroke Colors","Outline/line colors - cycles through array")}
            </lcards-form-section>
            `:""}

            <!-- Fill Configuration -->
            ${this._anyApplies(["style.fill.type","style.fill.opacity","style.colors.fill","style.bar.border_radius"])?o`
            <lcards-form-section
                header="Fill Configuration"
                description="Area and background fill styling"
                icon="mdi:format-color-fill"
                ?expanded=${true}>

                ${this._field("style.fill.type",{label:"Fill Type"})}

                ${this._field("style.fill.opacity",{label:"Fill Opacity",helper:`0 see-through to 1 solid (default here: ${X("style.fill.opacity",this._workingConfig)})`})}

                ${this._renderColorList("style.colors.fill","Fill Colors","Area fill colors - cycles through array")}

                ${e==="gradient"?this._renderGradientConfig():""}
                ${e==="image"?o`
                    <!-- the standard file picker: the LCARdS library, a path or URL, or the media browser -->
                    <lcards-asset-source-picker .hass=${this.hass}
                        .value=${this._getConfigValue("style.fill.image")??""}
                        .label=${"Fill image"} .assetLabel=${"Built-in image"}
                        .assetTypes=${["image"]}
                        .accept=${["image/*"]}
                        .customHelper=${"A path or URL, such as /local/stripes.png; the picture is repeated"}
                        .mediaHelper=${"Pick an image from Home Assistant's media"}
                        @value-changed=${t=>{t.stopPropagation(),this._updateConfig("style.fill.image",t.detail.value||void 0)}}>
                    </lcards-asset-source-picker>
                `:""}
                ${this._field("style.bar.border_radius")}
                ${this._renderBarTrack()}
                ${this._renderSegmentFields()}
            </lcards-form-section>
            `:""}

            <!-- Background & Foreground (Single Colors) -->
            <lcards-form-section
                header="Background & Foreground"
                description="Base chart colors (single values)"
                icon="mdi:format-color-fill"
                ?expanded=${false}>

                <div style="display: grid; gap: 12px;">
                    ${this._renderSingleColorPicker("style.colors.background","Background","Chart background")}
                    ${this._renderSingleColorPicker("style.colors.foreground","Foreground","Text and labels")}
                    ${this._renderSingleColorPicker("style.colors.grid","Grid Lines","Grid line color")}
                </div>
            </lcards-form-section>

            <!-- Marker Colors (Collapsed by default) -->
            ${this._anyApplies(["style.colors.marker.fill","style.colors.marker.stroke"])?o`
            <lcards-form-section
                header="Marker Colors"
                description="Data point marker styling (arrays)"
                icon="mdi:circle"
                ?expanded=${false}>

                ${this._renderColorList("style.colors.marker.fill","Marker Fill","Fill colors for markers")}
                ${this._renderColorList("style.colors.marker.stroke","Marker Stroke","Stroke colors for markers")}
            </lcards-form-section>
            `:""}

            <!-- Axis Colors (Collapsed) -->
            ${this._anyApplies(["style.colors.axis.x","style.colors.axis.y","style.colors.axis.border","style.colors.axis.ticks"])?o`
            <lcards-form-section
                header="Axis Colors"
                description=${Q.has(this._workingConfig.chart_type??"line")?"The X and Y axes":"The axes and their labels"}
                icon="mdi:axis-arrow"
                ?expanded=${false}>

                <div style="display: grid; gap: 12px;">
                    ${this._renderSingleColorPicker("style.colors.axis.x","X-Axis","X-axis color")}
                    ${this._renderSingleColorPicker("style.colors.axis.y","Y-Axis","Y-axis color")}
                    ${this._renderSingleColorPicker("style.colors.axis.border","Axis Lines","The axis lines (shown with Show X-Axis Border or Show Y-Axis Border)")}
                    ${this._renderSingleColorPicker("style.colors.axis.ticks","Axis Ticks","Tick mark color")}
                </div>
            </lcards-form-section>
            `:""}

            <!-- Legend Colors (Collapsed) -->
            ${this._anyApplies(["style.colors.legend.default","style.colors.legend.items"])?o`
            <lcards-form-section
                header="Legend Colors"
                description="Legend text styling"
                icon="mdi:label"
                ?expanded=${false}>

                <div style="display: grid; gap: 12px;">
                    ${this._renderSingleColorPicker("style.colors.legend.default","Legend Text","Default legend text")}
                </div>
                ${this._renderColorList("style.colors.legend.items","Legend Items","Per-item legend colors (optional)")}
            </lcards-form-section>
            `:""}

            <!-- Data Label Colors (Collapsed) -->
            ${this._anyApplies(["style.colors.data_labels"])?o`
            <lcards-form-section
                header="Data Label Colors"
                description="On-chart data label styling (array)"
                icon="mdi:label-variant"
                ?expanded=${false}>

                ${this._renderColorList("style.colors.data_labels","Data Label Colors","Colors for data point labels")}
            </lcards-form-section>
            `:""}
        `}_renderElementsTab(){const e=this._getNestedValue("style.grid.show")??true;return o`
            <lcards-message type="info">
                What is drawn around the data: only what this chart type has is shown. The defaults suit most charts.
            </lcards-message>

            <!-- Markers Configuration -->
            ${this._anyApplies(["style.markers.size","style.markers.shape","style.markers.stroke.width","style.markers.live","style.markers.tracer.length"])?o`
            <lcards-form-section
                header="Markers Configuration"
                description="Data point marker styling"
                icon="mdi:circle"
                ?expanded=${true}>

                ${this._field("style.markers.size",{label:"Marker Size",helper:this._hasScatter()||this._workingConfig.chart_type==="scatter3D"?"Size of the dots (0 or blank uses 6)":this._workingConfig.chart_type==="radar"?"Size of the points (0 draws small dots)":"Size of the points (0 hides them)"})}

                ${this._field("style.markers.shape",{label:"Marker Shape"})}

                ${this._field("style.markers.stroke.width",{label:"Marker Stroke Width",helper:"Border width around markers"})}

                ${this._field("style.markers.live",{label:"Live point",helper:"A rippling point on the newest value of each line, area and scatter series (a plain dot with reduced motion). It redraws the chart every frame while on screen"})}
                ${this._renderTracerFields()}
            </lcards-form-section>
            `:""}

            <!-- Grid Configuration -->
            ${this._anyApplies(["style.grid.show","style.grid.stroke_dash_array","style.grid.row_colors","style.grid.column_colors"])?o`
            <lcards-form-section
                header="Grid Configuration"
                description="Background grid styling"
                icon="mdi:grid"
                ?expanded=${true}>

                ${this._field("style.grid.show",{label:"Show Grid"})}

                ${e?o`
                    ${this._field("style.grid.stroke_dash_array",{label:"Dash length",helper:"0 draws solid lines"})}
                    ${this._renderColorList("style.grid.row_colors","Grid Row Colors","Alternating row background colors")}
                    ${this._renderColorList("style.grid.column_colors","Grid Column Colors","Alternating column background colors")}
                `:""}
            </lcards-form-section>
            `:""}

            <!-- X-Axis Configuration -->
            ${this._anyApplies(["style.xaxis.labels.show","style.xaxis.labels.rotate","style.xaxis.border.show","style.xaxis.ticks.show"])?o`
            <lcards-form-section
                header=${{bar:"Category axis (left)",radar:"Spoke names",barRace:"Value labels"}[this._workingConfig.chart_type]??"X-Axis Configuration"}
                description=${{bar:"The times or categories down the side",radar:"The names at the end of each spoke",barRace:"The values along the bottom"}[this._workingConfig.chart_type]??"The axis along the bottom: times or categories"}
                icon="mdi:axis-x-arrow"
                ?expanded=${true}>

                ${this._field("style.xaxis.labels.show",{label:"Show X-Axis Labels",helper:"The times or categories along the X axis (the spoke names on a radar)"})}

                ${this._field("style.xaxis.labels.rotate",{label:"Label Rotation (degrees)",helper:"Rotate labels to prevent overlap (-90 for vertical)"})}

                ${this._field("style.xaxis.border.show",{label:"Show X-Axis Border"})}

                ${this._field("style.xaxis.ticks.show",{label:"Show X-Axis Ticks"})}
            </lcards-form-section>
            `:""}

            <!-- Y-Axis Configuration -->
            ${this._anyApplies(["style.yaxis.labels.show","style.yaxis.labels.width","style.yaxis.border.show","style.yaxis.ticks.show","style.yaxis.decimals"])?o`
            <lcards-form-section
                header=${["rangeBar","heatmap",...Q].includes(this._workingConfig.chart_type??"line")?this._workingConfig.chart_type==="bar"?"Value axis (bottom)":"Y-Axis Configuration":"Values"}
                description=${["rangeBar","heatmap",...Q].includes(this._workingConfig.chart_type??"line")?"The axis the values are measured on":"How the values are written"}
                icon="mdi:axis-y-arrow"
                ?expanded=${true}>

                ${this._field("style.yaxis.labels.show",{label:"Show Y-Axis Labels",helper:"The values along the Y axis"})}

                ${this._field("style.yaxis.labels.width",{label:"Label width",helper:"Room for the labels in px; longer ones are cut. Charts in one Sync group get the same width (default 60), so their plots line up"})}

                ${this._field("style.yaxis.border.show",{label:"Show Y-Axis Border"})}

                ${this._field("style.yaxis.ticks.show",{label:"Show Y-Axis Ticks"})}

                ${this._field("style.yaxis.decimals",{label:"Value Decimal Places",helper:"Round displayed values to N decimal places (applies to axis labels, tooltips, and data labels). Leave empty for full precision."})}
            </lcards-form-section>
            `:""}

            ${this._anyApplies(["style.zero_line","style.thresholds"])?this._renderReferenceLines():""}

            <!-- Legend Configuration -->
            ${this._anyApplies(["style.legend.show"])?o`
            <lcards-form-section
                header="Legend Configuration"
                description="Chart legend positioning and styling"
                icon="mdi:label-multiple"
                ?expanded=${true}>

                ${this._field("style.legend.show",this._workingConfig.chart_type==="calendar"?{label:"Show the colour scale",helper:"The scale under the days, from the lowest value to the highest"}:{label:"Show Legend",helper:`The series' names and colours (${X("style.legend.show",this._workingConfig)?"on":"off"} by default here)`})}

                ${this._field("style.legend.position",{label:"Legend Position"})}

                ${this._field("style.legend.align",{label:"Horizontal Alignment"})}

                ${this._field("style.legend.font_size",{label:"Font size",helper:"Default: the chart's font size plus 2"})}
            </lcards-form-section>
            `:""}

            <!-- Data Labels Configuration -->
            ${this._anyApplies(["style.data_labels.show","style.data_labels.end"])?o`
            <lcards-form-section
                header="Data Labels"
                description="Labels displayed on data points"
                icon="mdi:label-variant"
                ?expanded=${false}>

                ${this._field("style.data_labels.show",{label:"Show Data Labels",helper:"Write each value on the chart (a slice's percentage on pies); can be cluttered with many points"})}

                ${this._field("style.data_labels.end",{label:"Name and value at the end of each line",helper:"Each line's name and newest value where it ends, in its colour"})}

                ${this._field("style.data_labels.offset_y",{label:"Vertical Offset"})}

                ${this._field("style.data_labels.font_size",{label:"Font size"})}
            </lcards-form-section>
            `:""}

            <!-- Tooltip Configuration -->
            <lcards-form-section
                header="Tooltip Configuration"
                description="Interactive tooltip settings"
                icon="mdi:tooltip-text"
                ?expanded=${false}>

                ${this._field("style.display.tooltip.show",{label:"Show Tooltip"})}

                ${this._getNestedValue("style.display.tooltip.show")!==false?o`
                    ${this._field("style.display.tooltip.theme",{label:"Tooltip Theme",helper:"Default: follows the Theme Mode (dark)"})}
                `:""}
            </lcards-form-section>
        `}_firstValue(){const e=(this._workingConfig.sources??[])[0]?.entity,t=Number(this.hass?.states?.[e]?.state);return Number.isFinite(t)?Math.round(t):0}_renderReferenceLines(){const e=Array.isArray(this._workingConfig.style?.thresholds)?this._workingConfig.style.thresholds:[],t=p(a=>this._updateConfig("style.thresholds",a.length?a:void 0),"setLines"),s=p((a,r)=>t(e.map((i,n)=>{if(n!==a)return i;const l={...i,...r};return Object.fromEntries(Object.entries(l).filter(([,c])=>c!==void 0&&c!==""&&c!==null))})),"patchLine");return o`
            <lcards-form-section
                header="Reference lines"
                description="Horizontal lines at fixed values: a zero line and thresholds"
                icon="mdi:format-horizontal-align-center"
                ?expanded=${e.length>0||!!this._workingConfig.style?.zero_line}>

                ${this._field("style.zero_line",{label:"Line at zero"})}
                ${this._workingConfig.style?.zero_line?this._renderSingleColorPicker("style.zero_line_color","Zero line colour","Default: grey"):""}

                <h4>Thresholds</h4>
                ${e.length===0?o`
                    <p class="hint">A line at a value, such as a high or low limit, with an optional label.</p>
                `:e.map((a,r)=>o`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${"Value"} .required=${false} .value=${a.value}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${i=>s(r,{value:i.detail.value??0})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Label"} .required=${false} .value=${a.label??""}
                            .selector=${{text:{}}}
                            @value-changed=${i=>s(r,{label:i.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Width"} .required=${false} .value=${a.width}
                            .selector=${{number:{mode:"box",min:0,max:10,step:1}}}
                            @value-changed=${i=>s(r,{width:i.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Opacity"} .required=${false} .value=${a.opacity}
                            .selector=${{number:{mode:"box",min:0,max:1,step:.1}}}
                            @value-changed=${i=>s(r,{opacity:i.detail.value})}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Dashed"} .value=${a.dash??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${i=>s(r,{dash:i.detail.value||void 0})}>
                            </ha-selector>
                            <ha-icon-button .label=${"Remove line"}
                                @click=${()=>t(e.filter((i,n)=>n!==r))}>
                                <ha-icon icon="mdi:delete"></ha-icon>
                            </ha-icon-button>
                        </div>
                        <div class="axis-colour">
                            <label class="field-label">Line colour</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${a.color??""}
                                .showPreview=${false}
                                @value-changed=${i=>s(r,{color:i.detail.value})}>
                            </lcards-color-picker>
                        </div>
                    </div>
                `)}
                <ha-button appearance="outlined"
                    @click=${()=>t([...e,{value:this._firstValue()}])}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    Add threshold
                </ha-button>
            </lcards-form-section>
        `}_renderEffectsTab(){return this._renderAnimationTab()}_renderThemeTab(){const e=this._getNestedValue("style.theme.monochrome.enabled")??false;return o`
            <!-- Theme Mode -->
            <lcards-form-section
                header="Theme Mode"
                description="Text and tooltip colours for a dark or a light background"
                icon="mdi:theme-light-dark"
                ?expanded=${true}>

                <lcards-message type="info">
                    Light makes the default text dark and the tooltip light, for a chart on a light background. It doesn't change the background or series colours: set those in Appearance.
                </lcards-message>

                ${this._field("style.theme.mode",{label:"Theme Mode",helper:"Dark (default): light text; light: dark text"})}
            </lcards-form-section>



            <!-- Monochrome Mode -->
            ${this._anyApplies(["style.theme.monochrome.enabled"])?o`
            <lcards-form-section
                header="Monochrome Mode"
                description="Single color with shade variations"
                icon="mdi:invert-colors"
                ?expanded=${false}>

                ${this._field("style.theme.monochrome.enabled",{label:"Enable Monochrome"})}

                ${e?o`
                    ${be(this,"style.theme.monochrome.color","Monochrome colour",o`<lcards-color-picker
                        .hass=${this.hass}
                        .value=${this._getNestedValue("style.theme.monochrome.color")||""}
                        @value-changed=${t=>this._setNestedValue("style.theme.monochrome.color",t.detail.value)}>
                    </lcards-color-picker>`)}

                    ${this._field("style.theme.monochrome.shade_to",{label:"Shade Direction"})}

                    ${this._field("style.theme.monochrome.shade_intensity",{label:"Shade Intensity"})}
                `:""}
            </lcards-form-section>
            `:""}
        `}_renderAnimationTab(){return o`
            <lcards-form-section
                header="Animation Configuration"
                description="Chart animation and transitions"
                icon="mdi:animation"
                ?expanded=${true}>

                ${this._field("style.animation.preset",{label:"Animation Preset"})}

                ${this._field("style.animation.value_tween.enabled",{label:"Animate live updates"})}

                ${this._getNestedValue("style.animation.value_tween.enabled")===true?this._field("style.animation.value_tween.duration",{label:"Update duration"}):""}

                ${ye({header:"Animation presets",body:o`
                        <ul>
                            <li><strong>lcars_standard</strong>: balanced speed and smoothness.</li>
                            <li><strong>lcars_dramatic</strong>: slower, more cinematic.</li>
                            <li><strong>lcars_minimal</strong>: fast, subtle transitions.</li>
                            <li><strong>lcars_realtime</strong>: no entrance animation and quick updates, for live data.</li>
                            <li><strong>lcars_alert</strong>: quick and attention-grabbing, for alert displays.</li>
                            <li><strong>none</strong>: no animations at all.</li>
                        </ul>
                        <p>New data from the chart's sources draws at once, so a live chart keeps up with its sensor. <strong>Animate live updates</strong> glides each update instead (gauges, dials and bar races always do).</p>
                    `})}
            </lcards-form-section>
        `}_renderAdvancedTab(){return o`
            <!-- Formatters -->
            ${this._anyApplies(["style.formatters.xaxis_label","style.formatters.yaxis_label","style.formatters.tooltip"])?o`
            <lcards-form-section
                header="Formatters"
                description="Custom label and tooltip formatting"
                icon="mdi:code-braces"
                ?expanded=${false}>

                ${this._field("style.formatters.xaxis_label",{label:"X-Axis Label Format",helper:"A date format such as HH:mm or MMM DD; {value} puts the raw value into text (on a numeric X axis)"})}

                ${this._field("style.formatters.yaxis_label",{label:"Y-Axis Label Format"})}

                ${this._field("style.formatters.tooltip",{label:"Tooltip Format",helper:"Template: '{x|MMM DD}: {y}°C'"})}
            </lcards-form-section>
            `:""}

            <!-- Typography -->
            <lcards-form-section
                header="Typography"
                description="Font family and size"
                icon="mdi:format-text"
                ?expanded=${false}>

                ${this._field("style.typography.font_family",{label:"Font Family",helper:"Default: the theme's LCARS font"})}

                ${this._field("style.typography.font_size",{label:"Font Size"})}
            </lcards-form-section>

            <!-- Display Options -->
            <lcards-form-section
                header="Display Options"
                description=${this._applies("style.display.toolbar")?"The toolbar, the zoom slider and how the chart is drawn":"How the chart is drawn"}
                icon="mdi:eye"
                ?expanded=${false}>

                ${this._field("style.display.toolbar",{label:"Show Toolbar",helper:"Zoom, back, reset zoom and save as image (only save as image on a horizontal bar chart)"})}

                ${this._field("style.display.zoom_slider")}

                ${this._field("style.renderer")}
            </lcards-form-section>

            <!-- Raw ECharts options -->
            <lcards-form-section
                header="Raw ECharts options"
                description="Apache ECharts options merged over everything above"
                icon="mdi:code-json"
                ?expanded=${false}>

                <lcards-message type="warning">
                    These options are passed to Apache ECharts as they are and win over every setting above.
                </lcards-message>

                <ha-yaml-editor
                    .hass=${this.hass}
                    .value=${this._getNestedValue("style.echarts_options")||{}}
                    .label=${"echarts_options (YAML)"}
                    @value-changed=${e=>this._setNestedValue("style.echarts_options",e.detail.value)}>
                </ha-yaml-editor>

                <lcards-message type="info">
                    <strong>Example:</strong>
                    <pre style="background: var(--secondary-background-color); padding: var(--ha-space-2); border-radius: var(--ha-border-radius-sm); overflow-x: auto;">
yAxis:
  min: 0
  max: 100
                    </pre>
                </lcards-message>
            </lcards-form-section>
        `}render(){return o`
            <ha-dialog
                open
                @closed=${this._onDialogClosed}
                flexcontent
                header-title="Chart Studio">

                <div class="dialog-content">
                    <!-- Split Layout: Config (40%) | Preview (60%) -->
                    <div class="studio-layout">
                        <!-- Left Panel: Config -->
                        <div class="config-panel">
                            <!-- Tab Navigation -->
                            ${this._renderTabNavigation()}

                            <!-- Tab Content Wrapper (scrollable) -->
                            <div class="tab-content">
                                ${this._renderTabContent()}
                            </div>
                        </div>

                        <!-- Right Panel: Live Preview -->
                        <div class="preview-panel">
                            <!-- Preview Toolbar -->
                            <div class="canvas-toolbar">
                                <div class="canvas-toolbar-buttons">
                                    <ha-icon-button
                                        .label=${"Refresh preview"}
                                        @click=${()=>this._updatePreviewCard()}>
                                        <ha-icon icon="mdi:refresh"></ha-icon>
                                    </ha-icon-button>
                                </div>
                            </div>

                            <!-- Live Preview Container -->
                            <div class="preview-container">
                                <div class="preview-mount" ${Xe(this._previewRef)}></div>

                                ${this._previewError?o`
                                    <div class="preview-state preview-error">
                                        <ha-icon icon="mdi:alert-circle"></ha-icon>
                                        <div class="preview-state-title">Chart error</div>
                                        <div>${this._previewError}</div>
                                    </div>
                                `:""}
                            </div>
                        </div>
                    </div>

                    <!-- Data sources: the Main Engineering tab, in its own dialog -->
                    ${this._showDataSourceEditor?o`
                        <ha-dialog
                            open
                            class="datasources-dialog"
                            header-title="Data sources"
                            @closed=${e=>{e.stopPropagation(),e.target===e.currentTarget&&this._closeDataSourceEditor()}}>
                            <lcards-datasource-editor-tab
                                .editor=${this._dataSourceHost}
                                .hass=${this.hass}>
                            </lcards-datasource-editor-tab>
                            <ha-dialog-footer slot="footer">
                                <ha-button slot="primaryAction" data-dialog="close">Close</ha-button>
                            </ha-dialog-footer>
                        </ha-dialog>
                    `:""}
                </div>

                <!-- Dialog Actions -->
                <ha-dialog-footer slot="footer">
                    <div slot="secondaryAction" class="footer-start">
                        <ha-button appearance="plain" @click=${()=>window.open(M(this._tabDocs()),"_blank","noopener")}>
                            <ha-icon icon="mdi:book-open-variant" slot="start"></ha-icon>
                            Documentation
                        </ha-button>
                    </div>
                    <ha-button slot="secondaryAction"
                        appearance="plain"
                        @click=${this._handleCancel}>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction"
                        variant="brand"
                        @click=${this._handleSave}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}};p(oe,"LCARdSChartStudioDialog");let se=oe;customElements.get("lcards-chart-studio-dialog")||customElements.define("lcards-chart-studio-dialog",se);const ne=class ne2 extends Ke{constructor(){super(),this.cardType="chart",this._openedConfigSeen=false,this._upgradeNotes=[],this._studio=null}updated(e){super.updated(e),e.has("hass")&&this._studio&&(this._studio.hass=this.hass)}setConfig(e){const{config:t,changed:s,notes:a}=U(e),r=!this._openedConfigSeen;this._openedConfigSeen=true,super.setConfig(t),r&&s&&(this._upgradeNotes=a,L.info("[LCARdSChartEditor] Upgraded legacy chart config",a),this.updateComplete.then(()=>te(this,"config-changed",{config:this.config})))}_getTabDefinitions(){return[{label:"Configuration",content:p(()=>this._renderConfigurationTab(),"content")},...this._getUtilityTabs()]}_renderConfigurationTab(){return o`
            ${this._upgradeNotes.length?o`
                <lcards-message type="info" title="Chart format upgraded">
                    This card was upgraded to the current chart format. Save to keep the change.
                </lcards-message>
            `:""}

            <!-- Studio Launcher Card (Top Priority) -->
            <div class="info-card">
                <div class="info-card-content">
                    <h3>Chart Configuration Studio</h3>
                    <p>
                        <strong>Full-screen workspace</strong> with live preview: series, time span,
                        axes, colours, animations and more.
                    </p>
                </div>
                <div class="info-card-actions">
                    <ha-button
                        @click=${this._openChartStudio}>
                        <ha-icon icon="mdi:chart-line" slot="start"></ha-icon>
                        Open Configuration Studio
                    </ha-button>
                </div>
            </div>

            <!-- Card Identification -->
            <lcards-form-section
                header="Card Identification"
                description="Identification for rules engine targeting"
                icon="mdi:tag"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${N.renderField(this,"id",{label:"Card ID",helper:"Unique identifier for rules engine targeting"})}

                ${N.renderField(this,"tags",{label:"Tags",helper:"Tags for rules engine categorization"})}
            </lcards-form-section>

            <!-- Sizing -->
            <lcards-form-section
                header="Sizing"
                description="Override card dimensions: useful in stacks, overlays, or any auto-height container"
                icon="mdi:resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--ha-space-2);">
                    ${N.renderField(this,"height",{label:"Height"})}

                    ${N.renderField(this,"width",{label:"Width"})}

                    ${N.renderField(this,"min_height",{label:"Min Height"})}

                    ${N.renderField(this,"min_width",{label:"Min Width"})}

                    ${N.renderField(this,"max_height",{label:"Max Height"})}

                    ${N.renderField(this,"max_width",{label:"Max Width"})}

                    ${N.renderField(this,"overflow")}

                    ${N.renderField(this,"z_index")}

                    ${N.renderField(this,"overflow_x")}

                    ${N.renderField(this,"overflow_y")}
                </div>
                ${this._renderLayoutCardHint()}
            </lcards-form-section>
        `}async _openChartStudio(){L.debug("[ChartEditor] Opening Chart Configuration Studio");const e=document.createElement("lcards-chart-studio-dialog");e.hass=this.hass,e.config=JSON.parse(JSON.stringify(this.config||{})),this._studio=e,e.addEventListener("config-changed",t=>{this.config=t.detail.config,this._isUpdatingYaml=true,this._yamlValue=Ze(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false}),te(this,"config-changed",{config:this.config}),this.requestUpdate()}),We(e,()=>{e.remove(),this._studio===e&&(this._studio=null)}),Ge(e,this)}};p(ne,"LCARdSChartEditor");let re=ne;customElements.get("lcards-chart-editor")||customElements.define("lcards-chart-editor",re);export{re as LCARdSChartEditor};
//# sourceMappingURL=lcards-chart-editor-C-WYfUUA.js.map
