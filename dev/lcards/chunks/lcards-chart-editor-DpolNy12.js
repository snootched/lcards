var Ee=Object.defineProperty;var m=(T,e)=>Ee(T,"name",{value:e,configurable:true});import{V as Be,i as ke,g as xe,K as J,M as ne,N as Oe,O as le,P as Pe,b as o,U as Ce,Q as Ne,A,w as Re,R as Le,l as O,W as ae,Y as Me,Z as R,_ as z,$ as Fe,a0 as ze,a as qe,s as Ue,a1 as Ie,o as He,m as je}from"./lcards-main-DSQFKyJq.js";import{f as de,b as Ve,s as Ge,L as N,n as Ye,a as We}from"./LCARdSBaseEditor-UDbTcVcm.js";import{c as Xe}from"./lcards-yaml-editor-CUTPXSds.js";import{e as Se,m as Je,r as _e}from"./lcards-message-BA7vm-b_.js";import"./lcards-form-section-vyPhKxLi.js";import{r as Ke}from"./target-filter-qwayTFUQ.js";import"./lcards-color-picker-BSG0fLaL.js";import"./lcards-color-section-v2-CA9ddYbZ.js";import{H as Ze}from"./sankey-C2IuKPgr.js";import"./lcards-color-list-Dr4Rwee6.js";const x=Be,M=["line","area","bar","column","scatter"],C=[...M,"rangeArea","candlestick","boxPlot"],G=[...M,"rangeArea"],j=[...M,"rangeArea"],F=["pie","donut","polarArea"],K=["bar3D","surface","scatter3D"],I=[...C,"heatmap",...F,"radialBar","radar","gauge","polarBar","themeRiver","bar3D"],ve=[...C,"heatmap",...F,"treemap","sankey","sunburst"],Qe=[...C,"rangeBar","heatmap","radar","calendar","gauge","barRace","polarBar","themeRiver",...K],q=[...M,"rangeArea",...F,"radar"],et=[...M,"rangeArea","boxPlot","rangeBar",...F,"radar","sankey","barRace","polarBar","themeRiver",...K],se=["line","area","column","scatter","rangeArea","candlestick","boxPlot"],tt=["line","area","column","scatter","rangeArea","rangeBar","candlestick","boxPlot"],at=["line","area","column","scatter","rangeArea","candlestick","boxPlot","rangeBar","heatmap"],H=new Set(["pie","donut","polarArea","radialBar","radar","treemap","gauge","barRace","sunburst","sankey"]),Te=[...H],st=new Set(["pie","donut","polarArea","radialBar","radar","treemap","calendar","sankey","gauge","barRace","sunburst","themeRiver","surface","scatter3D"]),D=m((T,e)=>T.filter(t=>!e.includes(t)),"except"),rt={graph_span:x,"span.start":x,"span.end":x,"span.offset":x,sync_group:D(x,Te),yaxis:C,state_bands:tt,"style.colors.series":D(x,["treemap"]),"style.colors.stroke":[...D(C,["candlestick"]),...F,"radar"],"style.colors.fill":[...D(C,["candlestick","boxPlot"]),"radar"],"style.colors.background":x,"style.colors.foreground":x,"style.colors.grid":D(x,[...F,"radialBar","treemap","sankey","sunburst"]),"style.colors.marker.fill":j,"style.colors.marker.stroke":j,"style.colors.axis.x":Qe,"style.colors.axis.y":[...C,"rangeBar","heatmap"],"style.colors.axis.border":C,"style.colors.axis.ticks":C,"style.colors.legend.default":I,"style.colors.legend.items":I,"style.colors.data_labels":[...C,...F],"style.colors.candlestick.up":["candlestick"],"style.colors.candlestick.down":["candlestick"],"style.stroke.width":[...D(C,["candlestick"]),"rangeBar",...F,"radar"],"style.stroke.curve":G,"style.stroke.dash_array":G,"style.fill.type":q,"style.fill.opacity":et,"style.fill.image":q,"style.fill.gradient.type":q,"style.fill.gradient.shade":q,"style.fill.gradient.shade_intensity":q,"style.fill.gradient.opacity_from":q,"style.fill.gradient.opacity_to":q,"style.bar.border_radius":["bar","column","barRace"],"style.markers.size":[...j,"radar","scatter3D"],"style.markers.shape":[...j,"scatter3D"],"style.markers.stroke.width":j,"style.grid.show":[...C,"rangeBar","barRace","polarBar","themeRiver"],"style.grid.stroke_dash_array":[...C,"radar","barRace"],"style.grid.row_colors":D(C,["bar"]),"style.grid.column_colors":D(C,["bar"]),"style.xaxis.labels.show":[...C,"rangeBar","heatmap","radar","barRace"],"style.xaxis.labels.rotate":C,"style.xaxis.border.show":[...C,"rangeBar","heatmap"],"style.xaxis.ticks.show":[...C,"rangeBar"],"style.yaxis.labels.show":[...C,"rangeBar","heatmap","polarBar"],"style.yaxis.labels.width":[...C,"rangeBar","heatmap"],"style.yaxis.border.show":C,"style.yaxis.ticks.show":C,"style.yaxis.decimals":D(x,["rangeBar"]),"style.zero_line":se,"style.zero_line_color":se,"style.thresholds":se,"style.legend.show":[...I,"calendar"],"style.legend.position":I,"style.legend.align":I,"style.legend.font_size":I,"style.data_labels.show":ve,"style.data_labels.offset_y":C,"style.data_labels.font_size":[...ve,"rangeBar"],"style.display.tooltip.show":x,"style.display.tooltip.theme":x,"style.theme.mode":x,"style.theme.monochrome.enabled":D(x,["treemap"]),"style.theme.monochrome.color":D(x,["treemap"]),"style.theme.monochrome.shade_to":D(x,["treemap"]),"style.theme.monochrome.shade_intensity":D(x,["treemap"]),"style.animation.preset":x,"style.animation.value_tween.enabled":D(x,["gauge","radialBar","barRace"]),"style.animation.value_tween.duration":D(x,["gauge","radialBar","barRace"]),"style.typography.font_family":x,"style.typography.font_size":x,"style.formatters.xaxis_label":[...C,"rangeBar","heatmap"],"style.formatters.yaxis_label":C,"style.formatters.tooltip":[...C,"rangeBar"],"style.display.toolbar":[...C,"rangeBar","heatmap"],"style.display.zoom_slider":at,"style.renderer":x,"style.echarts_options":x,"style.box_plot.color":["boxPlot"],"style.gauge.percent":["radialBar"],"style.gauge.start_angle":["radialBar","gauge"],"style.gauge.end_angle":["radialBar","gauge"],"style.gauge.total":["radialBar"],"style.gauge.hollow":["radialBar"],"style.gauge.min":["gauge"],"style.gauge.max":["gauge"],"style.timeline.group_rows":["rangeBar"],"style.timeline.show_labels":["rangeBar"],"style.radar.min":["radar"],"style.radar.max":["radar"],"style.sunburst.levels":["sunburst"],"style.sankey.boxes":["sankey"],"style.sankey.levels":["sankey"],"style.sankey.untracked":["sankey"],"style.sankey.untracked_name":["sankey"],"style.sankey.total_name":["sankey"],"style.bar_race.max_items":["barRace"],"style.grid3d.rotate":K,"style.grid3d.rows":["bar3D","surface"],"style.surface.wireframe":["surface"]},it={name:x,unit:D(x,["rangeBar"]),float_precision:D(x,["rangeBar","polarBar","sunburst","themeRiver"]),group_by:D(x,["rangeBar",...Te]),type:M,curve:G,stroke_width:[...G,"boxPlot"],stroke_dash:G,color:D(x,["radar"]),opacity:[...M,"rangeArea","boxPlot",...F,"polarBar",...K],yaxis_id:C,stack:M,marks:M,part_of:["sankey"],feeds:["sankey"],path:["sunburst"],states:["rangeBar"],min_duration:["rangeBar"],echarts_options:x};function ot(T,e){const t=rt[T];return!t||t.includes(e??"line")}m(ot,"optionApplies");function nt(T,e,t=0){const s=e??"line";if(T==="echarts_options"&&st.has(s)&&t>0)return false;const a=it[T];return!a||a.includes(s)}m(nt,"sourceOptionApplies");function re(T,e){const t=e?.chart_type??"line",s=(e?.sources?.length??0)>1;switch(T){case"style.legend.show":return["pie","donut","polarArea","themeRiver","calendar"].includes(t)?true:["radialBar","gauge","polarBar","bar3D","line","area","bar","column","scatter","rangeArea","candlestick","boxPlot"].includes(t)?s:false;case"style.data_labels.show":return["treemap","sankey","sunburst"].includes(t);case"style.data_labels.font_size":{const a=Number(e?.style?.typography?.font_size??12);return["heatmap","rangeBar"].includes(t)?a-2:a}case"style.fill.opacity":return{rangeArea:.35,radar:.35,polarArea:.8,polarBar:.9,themeRiver:.85,sankey:.45,barRace:1,rangeBar:1,bar3D:1,surface:1,scatter3D:1}[t]??.7;case"style.stroke.width":return{rangeArea:1,rangeBar:0}[t]??2;case"style.stroke.curve":return t==="rangeArea"?"straight":"smooth";case"style.xaxis.labels.show":return t!=="barRace";case"style.markers.size":return["scatter","scatter3D"].includes(t)?6:0;case"style.markers.stroke.width":return t==="scatter"?0:2;case"style.legend.font_size":return Number(e?.style?.typography?.font_size??12)+2;case"style.gauge.hollow":return 65;case"style.display.tooltip.theme":return e?.style?.theme?.mode==="light"?"light":"dark";default:return}}m(re,"optionDefault");const W="(Top level)",$e=[{value:"history",label:"Entity history"},{value:"statistics",label:"Entity long-term statistics"},{value:"datasource",label:"Data source"}],lt=["mean","min","max","sum","state","change"],dt={mean:"Average (mean)",min:"Lowest (min)",max:"Highest (max)",sum:"Total meter reading (sum)",state:"Meter state (state)",change:"Change in the period (change)"},ct=[{value:"5minute",label:"5 minutes"},{value:"hour",label:"Hour"},{value:"day",label:"Day"},{value:"week",label:"Week"},{value:"month",label:"Month"}],ht=[{value:"",label:"(No grouping)"},{value:"avg",label:"Average"},{value:"min",label:"Minimum"},{value:"max",label:"Maximum"},{value:"first",label:"First"},{value:"last",label:"Last"},{value:"sum",label:"Sum"},{value:"median",label:"Median"},{value:"delta",label:"Delta (last minus first)"},{value:"diff",label:"Difference from previous bucket"},{value:"minmax",label:"Min/max band (range area)"},{value:"box",label:"Box plot values"},{value:"ohlc",label:"Open/high/low/close (candlestick)"}],ut=[{value:"last",label:"Repeat last value"},{value:"null",label:"Leave a gap"},{value:"zero",label:"Zero"}],pt=[{value:"",label:"(Same as chart type)"},{value:"line",label:"Line"},{value:"area",label:"Area"},{value:"column",label:"Column"},{value:"scatter",label:"Scatter"}],gt=[{value:"min",label:"Lowest"},{value:"max",label:"Highest"},{value:"average",label:"Average"},{value:"last",label:"Latest"}],ft=[{value:"",label:"(Chart default)"},{value:"smooth",label:"Smooth"},{value:"straight",label:"Straight"},{value:"stepline",label:"Step"},{value:"monotoneCubic",label:"Monotone"}],ie={minmax:"rangeArea",box:"boxPlot",ohlc:"candlestick"},X=new Set(["line","area","bar","column","scatter"]);function Ae(T){const e=m((t,s="1h",a="null")=>({group_by:{func:t,duration:s,fill:a}}),"group");switch(T){case"candlestick":return e("ohlc");case"boxPlot":return e("box");case"rangeArea":return e("minmax");case"heatmap":case"column":case"bar":return e("avg","1h","last");case"themeRiver":return e("avg","30min","last");case"calendar":return{statistics:{type:"mean",period:"day"}};default:return{}}}m(Ae,"seriesPreset");const we=["entity","attribute","statistics","datasource","buffer"],mt=["target","filter","sort","max_items"],V=m(T=>T.datasource!==void 0?"datasource":T.statistics?"statistics":"history","kindOf"),yt=m(T=>Object.fromEntries(Object.entries(T).filter(([,e])=>e!=null&&e!==""&&!(typeof e=="object"&&!Array.isArray(e)&&Object.keys(e).length===0))),"prune"),pe=class pe2 extends ke{static get properties(){return{hass:{type:Object},config:{type:Object},chartIcon:{type:String},short:{type:Number},_expanded:{type:Number,state:true}}}static get styles(){return[Se,xe`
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
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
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
    `]}constructor(){super(),this.hass=null,this.config={},this.chartIcon="",this.short=0,this._expanded=0,this._sankeyRoles=new Map,this._dragFrom=null,this._dragOver=null,this._ringDrafts=new Map,this._bandDrafts=new Map,this._bandOther=new Map}get _sources(){const{config:e}=J(this.config??{});return Array.isArray(e.sources)?e.sources:[]}_commit(e){de(this,"config-changed",{config:{...this.config,sources:e}})}_patch(e,t){const s=this._sources.map((a,i)=>{if(i!==e)return a;const r=yt({...a,...t});return r.datasource===void 0&&!r.target&&r.entity===void 0&&(r.entity=""),r});this._commit(s)}_add(){const e=[...this._sources,{entity:"",...Ae(this.config?.chart_type)}];this._expanded=e.length-1,this._commit(e)}_remove(e){this._commit(this._sources.filter((t,s)=>s!==e))}_move(e,t){this._moveTo(e,e+t)}_moveTo(e,t){const s=[...this._sources];if(e===t||t<0||t>=s.length||e<0||e>=s.length)return;const[a]=s.splice(e,1);s.splice(t,0,a),this._bandDrafts.clear(),this._ringDrafts.clear(),this._sankeyRoles.clear(),this._expanded=t,this._commit(s)}_setKind(e,t){const s=this._sources[e];if(V(s)===t)return;const a=t==="datasource"?[...we,...mt]:we,i=Object.fromEntries(Object.entries(s).filter(([d])=>!a.includes(d))),r=s.target&&t!=="datasource"?{}:{entity:s.entity??""};t==="statistics"&&this.config?.chart_type==="rangeArea"&&delete i.group_by;const n=t==="datasource"?{datasource:"",...i}:t==="statistics"?{...r,statistics:{type:"mean",period:this.config?.chart_type==="calendar"?"day":"hour"},...i}:{...r,...i},c=this._sources.map((d,g)=>g===e?n:d);this._commit(c)}_dataSourceNames(){const e=Object.keys(this.config?.data_sources??{}),t=[...window.lcards?.core?.dataSourceManager?.sources?.keys?.()??[]];return[...new Set([...e,...t])].sort()}_bufferNames(e){const t=this.config?.data_sources?.[e]?.processing;return t?Object.keys(t):[...window.lcards?.core?.dataSourceManager?.getSource?.(e)?.processorManager?.processors?.keys?.()??[]]}_warnings(e){const t=[],s=V(e)==="history"&&ne(e.entity,e.attribute);if(s&&t.push(`${s}.`),e.entity&&V(e)==="history"&&this.config?.chart_type!=="rangeBar"){const r=this.hass?.states?.[e.entity],n=e.attribute?r?.attributes?.[e.attribute]:r?.state;r&&n!==void 0&&Oe(n)===null&&!["unavailable","unknown"].includes(String(n))&&t.push(`The current value "${n}" isn't numeric, so it won't plot. Pick a numeric attribute, or use a data source with enum_mapping.`)}const[a]=le({chart_type:this.config?.chart_type,sources:[e]}),i=a&&Pe(a,this.config?.chart_type||"line");return i&&t.push(`${i}.`),t}_select(e,t,s,a,i={},r=""){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .helper=${r}
        .value=${t??""}
        .selector=${{select:{mode:"dropdown",options:s,...i}}}
        @value-changed=${n=>a(n.detail.value)}>
      </ha-selector>
    `}_textHelp(e,t,s,a,i){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .helper=${i}
        .value=${t??""}
        .selector=${{text:a?{placeholder:a}:{}}}
        @value-changed=${r=>s(r.detail.value||void 0)}>
      </ha-selector>
    `}_text(e,t,s,a=""){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .value=${t??""}
        .selector=${{text:a?{placeholder:a}:{}}}
        @value-changed=${i=>s(i.detail.value||void 0)}>
      </ha-selector>
    `}_number(e,t,s,{min:a=0,max:i=20,step:r=1}={}){return o`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .value=${t}
        .selector=${{number:{min:a,max:i,step:r,mode:"box"}}}
        @value-changed=${n=>s(n.detail.value===""||n.detail.value===null?void 0:Number(n.detail.value))}>
      </ha-selector>
    `}_renderSource(e,t){const s=V(e);if(s==="datasource"){const i=this._dataSourceNames(),r=e.datasource?this._bufferNames(e.datasource):[];return o`
        ${this._select("Data source",e.datasource,i.map(n=>({value:n,label:n})),n=>this._patch(t,{datasource:n,buffer:void 0}),{custom_value:true})}
        ${this._select("Buffer",e.buffer??"",[{value:"",label:"(Raw values)"},...r.map(n=>({value:n,label:n}))],n=>this._patch(t,{buffer:n||void 0}))}
      `}const a=!!e.target;return o`
      <div class="full">
        ${this._select("Entities",a?"target":"one",[{value:"one",label:"One entity"},{value:"target",label:"Every entity of a label, area or device"}],i=>this._patch(t,i==="target"?{target:e.target??{label_id:[]},entity:void 0,attribute:void 0,name:void 0,color:typeof e.color=="object"?e.color:void 0}:{target:void 0,filter:void 0,sort:void 0,max_items:void 0,entity:""}))}
      </div>
      ${a?o`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${"Label, area or device"}
          .helper=${"One series per entity, named by it and coloured from the palette"}
          .value=${e.target}
          .selector=${{target:{}}}
          @value-changed=${i=>this._patch(t,{target:i.detail.value&&Object.keys(i.detail.value).length?i.detail.value:{label_id:[]}})}>
        </ha-selector>
        ${Ke({hass:this.hass,target:e.target,filter:e.filter,what:"series",onChange:m(i=>this._patch(t,{filter:i}),"onChange")})}
        ${this._select("Order",e.sort??"name",[{value:"name",label:"By name"},{value:"state",label:"By current value"},{value:"none",label:"As Home Assistant lists them"}],i=>this._patch(t,{sort:i==="name"?void 0:i}))}
        ${this._number("Most entities",e.max_items,i=>this._patch(t,{max_items:i&&i>0?i:void 0}),{min:1,max:50})}
      `:o`
      <ha-selector
        class=${s==="statistics"?"":"full"}
        .hass=${this.hass}
        .label=${"Entity"}
        .value=${e.entity??""}
        .required=${true}
        .selector=${{entity:{}}}
        @value-changed=${i=>this._patch(t,{entity:i.detail.value,attribute:void 0})}>
      </ha-selector>`}
      ${s==="statistics"?o`
        ${this._select("Statistic",e.statistics?.type??"mean",lt.map(i=>({value:i,label:dt[i]??i})),i=>this._patch(t,{statistics:{...e.statistics,type:i}}))}
        ${this._select("Period",e.statistics?.period??"hour",ct,i=>this._patch(t,{statistics:{...e.statistics,period:i}}))}
      `:o`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${"Attribute (optional)"}
          .value=${e.attribute??""}
          .selector=${a?{text:{}}:{attribute:{entity_id:e.entity,hide_attributes:Ce[String(e.entity??"").split(".")[0]]??[]}}}
          @value-changed=${i=>this._patch(t,{attribute:i.detail.value||void 0})}>
        </ha-selector>
      `}
    `}_knownStates(e){if(!e)return[];const t=e.split(".")[0],s=this.hass?.states?.[e]?.attributes??{};return[...Ne[t]??s.options??s.hvac_modes??[]]}_renderTimelineFields(e,t){const s=this._knownStates(e.entity),a=["active","inactive","unavailable",...s].map(r=>({value:r,label:r})),i={hass:this.hass,config:{entity:e.entity},_getConfigValue:m(()=>e.color,"_getConfigValue"),_setConfigValue:m((r,n)=>this._patch(t,{color:n&&(typeof n!="object"||Object.keys(n).length)?n:void 0}),"_setConfigValue")};return o`
      <lcards-form-section header="Timeline" icon="mdi:chart-timeline" nested outlined>
        <div class="grid">
          ${e.target?A:this._text("Name",e.name,r=>this._patch(t,{name:r}))}
          ${this._text("Shortest state",e.min_duration,r=>this._patch(t,{min_duration:r}),"e.g. 30s")}
          <ha-selector .required=${false}
            class="full"
            .hass=${this.hass}
            .label=${"States to draw (default: all)"}
            .value=${e.states??[]}
            .selector=${{select:{multiple:true,custom_value:true,mode:"dropdown",options:a}}}
            @value-changed=${r=>this._patch(t,{states:r.detail.value?.length?r.detail.value:void 0})}>
          </ha-selector>
          <div class="full">
            <lcards-color-section-v2
              .editor=${i}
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
    `}_renderColour(e,t,s){const a=e.color&&typeof e.color=="object"?e.color:null,i=s&&(!!a||this._bandDrafts.has(t)),r=m((d,g,y,b=true)=>o`
      <label class="field-label">${d}</label>
      <lcards-color-picker .hass=${this.hass} .value=${g??""} .showPreview=${b}
        @value-changed=${h=>y(h.detail.value||void 0)}>
      </lcards-color-picker>`,"picker");if(!s)return a?o`<div class="full"><lcards-message type="info">This series has colours by value, which this chart type doesn't use: picking a colour here replaces them.</lcards-message>${r("Colour","",d=>this._patch(t,{color:d}))}</div>`:o`<div class="full">${r("Colour",e.color,d=>this._patch(t,{color:d}))}</div>`;const n=this._bandRows(t,a),c=m(d=>{this._bandDrafts.set(t,d),this.requestUpdate();const g={};for(const b of d){const h=Number(b.a),$=Number(b.b);!b.color||!Number.isFinite(h)||b.a===""||b.a===void 0||(b.op==="between"?Number.isFinite($)&&b.b!==""&&b.b!==void 0&&(g[`between:${h}:${$}`]=b.color):g[`${b.op}:${h}`]=b.color)}const y=a?.default??this._bandOther.get(t);y&&(g.default=y),this._patch(t,{color:Object.keys(g).length?g:void 0})},"commit");return o`
      <div class="full">
        ${this._select("Colour",i?"value":"one",[{value:"one",label:"One colour"},{value:"value",label:"By value (bands)"}],d=>{d&&(d==="value"&&!i?(this._bandDrafts.set(t,[{op:"below",a:"",color:""}]),this._patch(t,{color:void 0})):d==="one"&&i&&(this._bandDrafts.delete(t),this._patch(t,{color:void 0})))})}
        ${i?o`
          <p class="hint">${this.config?.chart_type==="gauge"?"Each band colours its part of the dial.":"The line takes the colour of the band its value is in."}</p>
          ${n.map((d,g)=>o`
            <div class="band-row list-item">
              <ha-selector .required=${true} .hass=${this.hass} .label=${"When"} .value=${d.op}
                .selector=${{select:{mode:"dropdown",options:[{value:"below",label:"Below"},{value:"above",label:"Above"},{value:"between",label:"Between"}]}}}
                @value-changed=${y=>{const b=y.detail.value;b&&c(n.map((h,$)=>$===g?{...h,op:b}:h))}}>
              </ha-selector>
              ${this._number(d.op==="between"?"From":"Value",d.a===""?void 0:d.a,y=>c(n.map((b,h)=>h===g?{...b,a:y??""}:b)),{min:-1e9,max:1e9,step:"any"})}
              ${d.op==="between"?this._number("To",d.b===""?void 0:d.b,y=>c(n.map((b,h)=>h===g?{...b,b:y??""}:b)),{min:-1e9,max:1e9,step:"any"}):o`<span></span>`}
              <ha-icon-button .label=${"Remove band"} @click=${()=>c(n.filter((y,b)=>b!==g))}>
                <ha-icon icon="mdi:delete"></ha-icon>
              </ha-icon-button>
              <div class="band-colour">${r("Band colour",d.color,y=>c(n.map((b,h)=>h===g?{...b,color:y??""}:b)),false)}</div>
            </div>
          `)}
          <ha-button appearance="outlined" @click=${()=>c([...n,{op:"above",a:"",color:""}])}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
            Add band
          </ha-button>
          <div class="band-other">${r("Other values",a?.default,d=>{this._bandOther.set(t,d);const g={...a??{}};d?g.default=d:delete g.default,this._patch(t,{color:Object.keys(g).length?g:void 0})})}</div>
        `:r("Colour",typeof e.color=="string"?e.color:"",d=>this._patch(t,{color:d}))}
      </div>
    `}_bandRows(e,t){const s=Object.entries(t??{}).filter(([i])=>i!=="default").map(([i,r])=>{const[n,c,d]=i.split(":");return{op:n==="at_least"?"above":n==="at_most"?"below":n.startsWith("between")?"between":n,a:Number(c),b:d!==void 0?Number(d):"",color:String(r)}}),a=this._bandDrafts.get(e);if(a){const i=a.filter(r=>r.color&&r.a!==""&&(r.op!=="between"||r.b!==""));if(JSON.stringify(i.map(r=>[r.op,Number(r.a),r.op==="between"?Number(r.b):"",r.color]))===JSON.stringify(s.map(r=>[r.op,r.a,r.op==="between"?r.b:"",r.color])))return a}return s.length?s:[{op:"below",a:"",color:""}]}_renderRings(e,t){const s=Array.isArray(e.path)?e.path.map(String):[],a=this._ringDrafts.get(t),i=a&&a.filter(Boolean).join("|")===s.join("|")?a:s.length?s:[""],r=m(c=>{this._ringDrafts.set(t,c);const d=c.map(g=>String(g??"").trim()).filter(Boolean);this._patch(t,{path:d.length?d:void 0}),this.requestUpdate()},"commit"),n=m(c=>[...new Set(this._sources.filter((d,g)=>g!==t).map(d=>Array.isArray(d.path)?d.path[c]:void 0).filter(Boolean).map(String))],"usedAt");return o`
      <lcards-form-section header="Rings" icon="mdi:chart-donut-variant" nested outlined ?expanded=${true}
        description="The rings this series sits in, from the middle out (Ground, then Kitchen). None: its floor and area in Home Assistant">
        ${i.map((c,d)=>o`
          <div class="band-row list-item">
            <div class="ring-field">
              <ha-selector .required=${false} .hass=${this.hass}
                .label=${d===0?"Middle ring":`Ring ${d+1}`}
                .helper=${"Pick a name another series uses, or type one and press Enter"}
                .selector=${{select:{mode:"dropdown",custom_value:true,options:[...new Set([...n(d),...c?[c]:[]])].map(g=>({value:g,label:g}))}}}
                .value=${c??""}
                @value-changed=${g=>r(i.map((y,b)=>b===d?String(g.detail.value??"").trim():y))}>
              </ha-selector>
            </div>
            <ha-icon-button .label=${"Remove ring"} @click=${()=>r(i.filter((g,y)=>y!==d))}>
              <ha-icon icon="mdi:delete"></ha-icon>
            </ha-icon-button>
          </div>
        `)}
        <ha-button appearance="outlined" @click=${()=>r([...i,""])}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add ring
        </ha-button>
      </lcards-form-section>
    `}_kinds(e){return H.has(e)?$e.map(t=>t.value==="history"?{...t,label:"Entity (current value)"}:t):$e}_displayName(e){if(e.name)return String(e.name).trim();const t=e.entity?this.hass?.states?.[e.entity]:void 0;return String(t?.attributes?.friendly_name??e.entity??e.datasource??"").trim()}_sankeyBoxes(){const e=new Map,t=[],s=m(a=>{a&&!t.includes(a)&&t.push(a)},"add");for(const a of this._sources){const i=this._displayName(a);s(i),a.part_of&&(s(String(a.part_of).trim()),e.set(i,String(a.part_of).trim())),a.feeds&&s(String(a.feeds).trim())}for(const a of this.config?.style?.sankey?.boxes??[])s(String(a?.name??"").trim()),a?.part_of&&(s(String(a.part_of).trim()),e.set(String(a.name).trim(),String(a.part_of).trim()));return{names:t,parentOf:e}}_areaNames(){const e=this.hass,t=e?.areas??{},s=new Set;for(const a of this._sources){const i=a.entity?e?.entities?.[a.entity]:null,r=i?.area_id??(i?.device_id?e?.devices?.[i.device_id]?.area_id:null);r&&t[r]?.name&&s.add(t[r].name);for(const n of[].concat(a.target?.area_id??[]))t[n]?.name&&s.add(t[n].name)}return[...s]}_renderFlowFields(e,t){const s=this._displayName(e),a=e.feeds?"feeds":e.part_of?"part_of":this._sankeyRoles.get(t)??"part_of",{names:i,parentOf:r}=this._sankeyBoxes(),n=m(p=>{for(let u=p,l=0;u&&l<i.length+1;u=r.get(u)??"",l++)if(u===s)return true;return false},"inside"),c=m(p=>{for(let u=r.get(s),l=0;u&&l<i.length;u=r.get(u),l++)if(u===p)return true;return false},"above"),d=new Set(this._sources.filter(p=>p.feeds).map(p=>this._displayName(p))),g=this.config?.style?.sankey??{},y=String(g.total_name??"").trim()||"Total",b=Array.isArray(g.levels)&&g.levels.includes("area")?this._areaNames():[],$=[...new Set([...i,...b])].filter(p=>p!==s&&p!==y&&(a==="part_of"?!n(p)&&!d.has(p):!c(p)&&!d.has(p))),k=String(e[a]??"").trim(),f=[...a==="part_of"?[{value:W,label:W}]:[],...a==="feeds"?[{value:y,label:`${y} (everything at the top)`}]:[],...$.map(p=>({value:p,label:p}))];return k&&!f.some(p=>p.value===k)&&f.push({value:k,label:k}),o`
      <lcards-form-section header="Flow" icon="mdi:source-branch" nested outlined ?expanded=${true}
        description="Each series is a box as big as its value. Put it in another box, or have it feed one.">
        <div class="grid">
          ${this._text("Box name",e.name,p=>this._patch(t,{name:p}),s||"From entity")}
          ${this._select("This series",a,[{value:"part_of",label:"Is part of a box (uses power)"},{value:"feeds",label:"Feeds a box (supplies power)"}],p=>{if(!p||p===a)return;this._sankeyRoles.set(t,p);const u=e[a];u?this._patch(t,p==="feeds"?{feeds:u,part_of:void 0}:{part_of:u,feeds:void 0}):this.requestUpdate()})}
          <div class="full">
            <ha-selector .required=${false}
              .hass=${this.hass}
              .label=${a==="part_of"?"Part of":"Feeds"}
              .helper=${a==="part_of"?"Pick a box, or type a new name (a room, a circuit) and press Enter: series in the same box are drawn side by side inside it":"Pick the box it supplies, or type a new name (the house) and press Enter: it is drawn on the left, flowing in"}
              .selector=${{select:{mode:"dropdown",custom_value:true,options:f}}}
              .value=${k||(a==="part_of"?W:"")}
              @value-changed=${p=>{const u=String(p.detail.value??"").trim();this._patch(t,{[a]:u&&u!==W?u:void 0})}}>
            </ha-selector>
          </div>
        </div>
      </lcards-form-section>
    `}_renderSeries(e,t,s){const a=V(e),i=this.config?.chart_type??"line",r=i==="rangeBar";H.has(i);const n=e.target?"Entities from Home Assistant":this._displayName(e),c=n||`Series ${t+1}`,d=this._kinds(i).find(l=>l.value===a)?.label??"",g=[e.entity&&e.entity!==c?e.entity:"",d].filter(Boolean).join(" · "),y=X.has(i)?e.type??i:i,b=!X.has(i)||y==="line"||y==="area",h=!X.has(i)||["area","column","bar"].includes(y),$=X.has(i)&&(y==="line"||y==="area")||i==="gauge"&&t===0,k=ht.filter(l=>!ie[l.value]||ie[l.value]===i||l.value===e.group_by?.func),f=(this.config?.yaxis??[]).map(l=>l.id).filter(Boolean),p=e.group_by??{},u=m(l=>nt(l,this.config?.chart_type,t),"on");return o`
      <lcards-form-section
        class="series"
        header=${c}
        secondary=${g}
        icon=${a==="datasource"?"mdi:database":a==="statistics"?"mdi:chart-box-outline":this.chartIcon||"mdi:chart-line"}
        ?expanded=${this._expanded===t}
        outlined>
        ${s>1?o`<span slot="header-icons" class="drag-handle" title="Drag to reorder"
          draggable="true"
          @click=${l=>l.stopPropagation()}
          @dragstart=${l=>{l.stopPropagation(),this._dragFrom=t,l.dataTransfer&&(l.dataTransfer.effectAllowed="move",l.dataTransfer.setData("text/plain",String(t))),this.requestUpdate()}}
          @dragend=${()=>{this._dragFrom=null,this._dragOver=null,this.requestUpdate()}}><ha-icon icon="mdi:drag"></ha-icon></span>`:A}
        <ha-icon-button slot="header-icons" .label=${"Move up"} ?disabled=${t===0}
          @click=${l=>{l.stopPropagation(),this._move(t,-1)}}>
          <ha-icon icon="mdi:arrow-up"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Move down"} ?disabled=${t===s-1}
          @click=${l=>{l.stopPropagation(),this._move(t,1)}}>
          <ha-icon icon="mdi:arrow-down"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Remove series"}
          @click=${l=>{l.stopPropagation(),this._remove(t)}}>
          <ha-icon icon="mdi:delete"></ha-icon>
        </ha-icon-button>

        ${this._warnings(e).map(l=>o`<lcards-message type="warning">${l}</lcards-message>`)}

        <div class="grid">
          <div class="full">
            ${this._select("Source",a,r?this._kinds(i).filter(l=>l.value==="history"||l.value===a):this._kinds(i),l=>this._setKind(t,l))}
          </div>
          ${this._renderSource(e,t)}
          ${e.target||u("part_of")||r?A:this._text("Name",e.name,l=>this._patch(t,{name:l}),n||"From entity")}
        </div>

        ${u("part_of")&&!e.target?this._renderFlowFields(e,t):A}
        ${u("path")&&!e.target?this._renderRings(e,t):A}

        ${r?this._renderTimelineFields(e,t):o`
        ${u("group_by")&&!(["rangeArea","calendar"].includes(i)&&a==="statistics")?o`<lcards-form-section header="Grouping" icon="mdi:group" nested outlined>
          <div class="grid">
            ${this._select("Group points by",p.func??"",k,l=>this._patch(t,{group_by:l?{duration:"1h",fill:ie[l]?"null":"last",...p,func:l}:void 0}))}
            ${p.func?o`
              ${this._textHelp("Bucket length",p.duration,l=>this._patch(t,{group_by:{...p,duration:l??"1h"}}),"1h","e.g. 15min, 1h, 1d")}
              ${this._select("Empty buckets",p.fill??"last",ut,l=>this._patch(t,{group_by:{...p,fill:l}}),{},"A bucket with no readings: repeat the value before it, leave a gap, or count it as 0")}
            `:A}
          </div>
        </lcards-form-section>`:A}

        <lcards-form-section header="Display" icon="mdi:palette" nested outlined>
          <div class="grid">
            ${u("unit")?this._text("Unit",e.unit,l=>this._patch(t,{unit:l}),"From entity"):A}
            ${u("type")?this._select("Series type",e.type??"",pt,l=>this._patch(t,{type:l||void 0})):A}
            ${!u("curve")||!b?A:this._select("Line",e.curve??"",ft,l=>this._patch(t,{curve:l||void 0}))}
            ${!u("stroke_width")||!b?A:this._number("Line width",e.stroke_width,l=>this._patch(t,{stroke_width:l}))}
            ${!u("stroke_dash")||!b?A:this._number("Dash length",e.stroke_dash,l=>this._patch(t,{stroke_dash:l}))}
            ${u("float_precision")?this._number("Decimals",e.float_precision,l=>this._patch(t,{float_precision:l}),{max:6}):A}
            ${!u("opacity")||!h?A:this._number("Fill opacity",e.opacity,l=>this._patch(t,{opacity:l}),{max:1,step:.1})}
            ${u("stack")?this._text("Stack",e.stack,l=>this._patch(t,{stack:l||void 0}),"Not stacked"):A}
            ${u("marks")?o`<ha-selector .required=${false}
              .hass=${this.hass}
              .label=${"Marks"}
              .helper=${"Label the lowest, highest and latest values, and draw the average (the first of tied points)"}
              .selector=${{select:{multiple:true,mode:"dropdown",options:gt}}}
              .value=${Array.isArray(e.marks)?e.marks:[]}
              @value-changed=${l=>this._patch(t,{marks:l.detail.value?.length?l.detail.value:void 0})}>
            </ha-selector>`:A}
            ${f.length&&u("yaxis_id")?this._select("Y axis",e.yaxis_id??"",[{value:"",label:"(First axis)"},...f.map(l=>({value:l,label:l}))],l=>this._patch(t,{yaxis_id:l||void 0})):A}
            ${e.target||!u("color")?A:this._renderColour(e,t,$)}
          </div>
        </lcards-form-section>`}

        ${u("echarts_options")?o`<lcards-form-section header="Raw ECharts options" icon="mdi:code-braces" nested outlined
          description="Apache ECharts series options for this series alone, merged over what the card sets"
          ?expanded=${!!e.echarts_options}>
          <ha-yaml-editor
            .hass=${this.hass}
            .defaultValue=${e.echarts_options??{}}
            @value-changed=${l=>{if(l.detail.isValid===false)return;const P=l.detail.value;this._patch(t,{echarts_options:P&&typeof P=="object"&&Object.keys(P).length?P:void 0})}}>
          </ha-yaml-editor>
        </lcards-form-section>`:A}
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
            @drop=${a=>{if(this._dragFrom===null)return;a.preventDefault();const i=this._dragFrom;this._dragFrom=null,this._dragOver=null,this._moveTo(i,s)}}>
            ${this._renderSeries(t,s,e.length)}
          </div>`):o`<div class="empty">No series yet. Add one to plot an entity or a data source.</div>`}
    `}};m(pe,"LCARdSChartSeriesListEditor");let ce=pe;customElements.get("lcards-chart-series-list-editor")||customElements.define("lcards-chart-series-list-editor",ce);const bt=new Set(["line","area","bar","column","scatter"]),_t=new Set(["style.stroke.curve","style.stroke.dash_array"]),vt=new Set(["style.markers.size","style.markers.shape","style.markers.stroke.width","style.colors.marker.fill","style.colors.marker.stroke"]),$t=Re`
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
    </svg>`,oe=new Set(["line","area","bar","column","scatter","rangeArea","candlestick","boxPlot"]),wt=new Set(["bar3D","surface","scatter3D"]);function kt(T){return Ie(`/lcards/images/chart-types/${T}.webp`)}m(kt,"chartTypePicture");const ge=class ge2 extends ke{static get properties(){return{hass:{type:Object},_initialConfig:{type:Object},_workingConfig:{type:Object,state:true},_activeTab:{type:String,state:true},_showDataSourceEditor:{type:Boolean,state:true},_previewEmpty:{type:Boolean,state:true},_previewError:{type:String,state:true}}}constructor(){super(),this.hass=null,this._initialConfig=null,this._workingConfig={},this._activeTab="data",this._previewRef=Ve(),this._previewCard=null,this._previewUpdateTimer=null,this._previewEmpty=false,this._bandModes=new Map,this._bandDrafts=new Map,this._previewError=null,this._showDataSourceEditor=false,this._chartSchema=Le()}get config(){return this._workingConfig}set config(e){this._initialConfig===null&&(this._initialConfig=e),this._workingConfig=JSON.parse(JSON.stringify(e||{}))}get _dataSourceHost(){const e=this;return{get hass(){return e.hass},get config(){return e._workingConfig},set config(t){e._workingConfig=JSON.parse(JSON.stringify(t||{}))},get _cardGuid(){return e._workingConfig?.id??"chart-studio"},requestUpdate:m(()=>{e.requestUpdate(),e._schedulePreviewUpdate()},"requestUpdate"),dispatchEvent:m(()=>(e.requestUpdate(),e._schedulePreviewUpdate(),true),"dispatchEvent")}}connectedCallback(){super.connectedCallback(),this._workingConfig=JSON.parse(JSON.stringify(this._initialConfig||{})),this._workingConfig.type||(this._workingConfig.type="custom:lcards-chart"),this._workingConfig.chart_type||(this._workingConfig.chart_type="line"),this._migrateColorConfig(),this._workingConfig=J(this._workingConfig).config,O.debug("[ChartStudio] Opened with config:",this._workingConfig),this.updateComplete.then(()=>this._updatePreviewCard())}_migrateColorConfig(){if(!this._workingConfig.style?.colors)return;const e=this._workingConfig.style.colors;Array.isArray(e)&&(O.debug("[ChartStudio] Migrating old color format to style.colors.series"),this._workingConfig.style.colors={series:e})}_getSchemaForPath(e){return this._getSchemaByPath(e)}_getConfigValue(e){const t=e.split(".");let s=this._workingConfig;for(const a of t){if(s==null){s=void 0;break}s=s[a]}return s===void 0?e==="style.markers.size"&&this._hasScatter()?6:re(e,this._workingConfig):s}_setConfigValue(e,t){this._updateConfig(e,t)}disconnectedCallback(){super.disconnectedCallback(),this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer)}updated(e){super.updated(e),e.has("hass")&&this._previewCard&&(this._previewCard.hass=this.hass)}static get styles(){return[Se,Ge,Je,xe`
            :host {
                display: block;
            }

            /* a chart type tile's picture (the icon when it can't load) */
            .chart-type-picture {
                display: block;
                width: 100%;
                aspect-ratio: 16 / 9;
                object-fit: cover;
                border-radius: var(--ha-border-radius-sm);
                margin-bottom: var(--ha-space-2);
                background: #000;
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
                font-weight: 600;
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
            .board-chip.named {
                background: var(--secondary-background-color);
                color: var(--primary-text-color);
                border: var(--ha-border-width-sm) solid var(--divider-color);
            }
            .board-chip ha-icon {
                --mdc-icon-size: 16px;
            }
            .board-value {
                opacity: 0.8;
                margin-left: var(--ha-space-1);
            }
            .drop-here {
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

            /* Data Sources Tab Styles */
            .level-selector {
                display: flex;
                gap: 12px;
                margin-bottom: 24px;
            }

            .level-card {
                flex: 1;
                padding: 16px;
                border: 2px solid var(--divider-color);
                border-radius: 8px;
                cursor: pointer;
                transition: all 0.2s;
                background: var(--card-background-color);
            }

            .level-card:hover {
                border-color: var(--primary-color);
                background: var(--secondary-background-color);
            }

            .level-card.active {
                border-color: var(--primary-color);
                border-width: 3px;
                background: var(--primary-color);
                color: white;
            }

            .level-card-title {
                font-weight: 600;
                font-size: 16px;
                margin-bottom: 4px;
            }

            .level-card-description {
                font-size: 12px;
                opacity: 0.8;
            }

            .level-card.active .level-card-description {
                opacity: 1;
            }

            .form-field {
                margin-bottom: 12px;
            }

            .form-label {
                display: block;
                font-weight: 500;
                margin-bottom: 8px;
                font-size: 14px;
            }

            .entity-preview {
                padding: 12px;
                background: var(--secondary-background-color);
                border-radius: 8px;
                margin-top: 12px;
            }

            .entity-preview-header {
                font-weight: 600;
                margin-bottom: 8px;
            }

            .entity-preview-item {
                display: flex;
                gap: 8px;
                margin-bottom: 4px;
                font-size: 13px;
            }

            .entity-preview-label {
                font-weight: 500;
                min-width: 120px;
            }

            .entity-preview-value {
                color: var(--secondary-text-color);
            }

            .series-list {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .series-item {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 12px;
                background: var(--card-background-color);
                border: 1px solid var(--divider-color);
                border-radius: 8px;
            }

            .series-controls {
                display: flex;
                gap: 4px;
            }

            .series-content {
                flex: 1;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .add-button {
                margin-top: 12px;
            }

            .datasource-list {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }

            .datasource-item {
                padding: 12px;
                background: var(--card-background-color);
                border: 1px solid var(--divider-color);
                border-radius: 8px;
            }

            .datasource-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 8px;
            }

            .datasource-name {
                font-weight: 600;
                font-size: 14px;
            }

            .datasource-entity {
                font-size: 12px;
                color: var(--secondary-text-color);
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
            `]}_updateConfig(e,t){e==="style.sankey.total_name"&&this._renameSankeyBox(String(this._workingConfig.style?.sankey?.total_name??"").trim()||"Total",String(t??"").trim()||"Total");const s=e.split("."),a=s.pop();this._workingConfig={...this._workingConfig};let i=this._workingConfig;for(const r of s)(!i[r]||typeof i[r]!="object")&&(i[r]={}),i=i[r];t==null||t===""?delete i[a]:i[a]=t,O.debug(`[ChartStudio] Updated ${e} =`,t),this.requestUpdate(),this._schedulePreviewUpdate()}_renameSankeyBox(e,t){if(!e||e===t)return;const s=m(r=>{if(!r||typeof r!="object")return r;const n={...r};return typeof n.feeds=="string"&&n.feeds.trim()===e&&(n.feeds=t),typeof n.part_of=="string"&&n.part_of.trim()===e&&(n.part_of=t),n},"swap"),a=this._workingConfig.sources,i=this._workingConfig.style?.sankey?.boxes;this._workingConfig={...this._workingConfig,...Array.isArray(a)&&{sources:a.map(s)},...Array.isArray(i)&&{style:{...this._workingConfig.style,sankey:{...this._workingConfig.style.sankey,boxes:i.map(s)}}}}}_schedulePreviewUpdate(){this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer),this._previewUpdateTimer=setTimeout(()=>{this._previewUpdateTimer=null,this._updatePreviewCard()},300)}_updatePreviewCard(){const e=this._previewRef.value;if(!e)return;e.replaceChildren(),this._previewCard=null;const t=this._seriesShort()>0?null:this._getPreviewConfig();if(this._previewEmpty=!t,this._previewError=null,!!t)try{const s=document.createElement("lcards-chart");s.setConfig(t),s.hass=this.hass,e.appendChild(s),this._previewCard=s}catch(s){O.error("[ChartStudio] Failed to update preview:",s),this._previewError=s.message||"Failed to render chart"}}_getPreviewConfig(){if(!this._workingConfig)return null;try{const e=JSON.parse(JSON.stringify(this._workingConfig));return e.type||(e.type="custom:lcards-chart"),e.chart_type||(e.chart_type="line"),this._activeTab!=="effects"&&!e.style?.animation?.preset&&(e.style={...e.style??{},animation:{...e.style?.animation??{},preset:"none"}}),this._hasValidDataConfig(e)?e:(O.debug("[ChartStudio] Skipping preview - config incomplete (no valid data sources)"),null)}catch(e){return O.error("[ChartStudio] Error preparing preview config:",e),null}}_hasValidDataConfig(e){return le(e).length>0||Array.isArray(e?.sources)&&e.sources.some(ae)}_handleMainTabChange(e){const t=e.target.activeTab?.getAttribute("value");t!=null&&(this._activeTab=t,O.debug("[ChartStudio] Switched to tab:",t),this.requestUpdate())}_handleSave(){O.debug("[ChartStudio] Saving config:",this._workingConfig),this._workingConfig.data_sources&&Object.keys(this._workingConfig.data_sources).length===0&&(delete this._workingConfig.data_sources,O.debug("[ChartStudio] Removed empty data_sources object")),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._workingConfig},bubbles:true,composed:true})),this._handleClose()}_handleCancel(){if(this._configHasChanges()){this._confirmAction("Discard unsaved changes?").then(e=>{e&&(O.debug("[ChartStudio] Cancelled - changes discarded"),this._handleClose())});return}O.debug("[ChartStudio] Cancelled"),this._handleClose()}_configHasChanges(){const e=JSON.stringify(this._initialConfig),t=JSON.stringify(this._workingConfig);return e!==t}_confirmAction(e){return Me({title:"Discard changes?",message:e,confirmText:"Discard"})}_onDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._handleClose()}_handleClose(){this.dispatchEvent(new CustomEvent("closed",{bubbles:true,composed:true}))}_handleYamlConfig(e){const t=J(e.detail.config).config;t.type||(t.type="custom:lcards-chart"),this._workingConfig=t,this.requestUpdate(),this._schedulePreviewUpdate()}_hasScatter(){const e=this._workingConfig||{};return e.chart_type==="scatter"||Array.isArray(e.sources)&&e.sources.some(t=>t?.type==="scatter")}_legendShown(){return this._getConfigValue("style.legend.show")===true}_tabDocs(){switch(this._activeTab){case"data":return R.chartSeries;case"appearance":case"elements":case"theme":case"effects":return R.chartStyling;case"advanced":return R.chartRawOptions;default:return R.chart}}_renderTabNavigation(){const e=[{id:"data",icon:"mdi:database-arrow-right",label:"Data"},{id:"appearance",icon:"mdi:palette-advanced",label:"Appearance"},{id:"elements",icon:"mdi:widgets",label:"Elements"},{id:"theme",icon:"mdi:theme-light-dark",label:"Theme"},{id:"effects",icon:"mdi:shimmer",label:"Effects"},{id:"advanced",icon:"mdi:cog",label:"Advanced"},{id:"yaml",icon:"mdi:code-braces",label:"YAML"}];return o`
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
                `;default:return o`<p>Unknown tab: ${this._activeTab}</p>`}}_renderDataTab(){return o`
            <div class="data-tab">
                <!-- Help and the docs first, as in the other studios -->
                ${this._renderDataSourceHelp()}

                <!-- The chart type first: it decides which series fields there are -->
                ${this._renderChartTypeSelector()}

                <!-- A sankey is built on its board: before the series, so it is seen first -->
                ${this._workingConfig.chart_type==="sankey"?this._renderSankeyFlows():""}

                <!-- the series, in a section like the others on this tab (the user, 2026-12-05) -->
                <lcards-form-section header="Series" icon="mdi:chart-timeline-variant"
                    description="What the chart plots: one entry per sensor, or one for every entity of a label or area"
                    ?expanded=${true}>
                    <lcards-chart-series-list-editor
                        .hass=${this.hass}
                        .config=${this._workingConfig}
                        .short=${this._seriesShort()}
                        .chartIcon=${this._chartTypes().find(e=>e.value===(this._workingConfig.chart_type||"line"))?.icon??""}
                        @config-changed=${this._handleSeriesConfigChanged}>
                    </lcards-chart-series-list-editor>

                    ${this._renderMixedUnits()}

                    <div class="data-actions">
                        <ha-button appearance="outlined" @click=${()=>{this._showDataSourceEditor=true}}>
                            <ha-icon icon="mdi:database-cog" slot="start"></ha-icon>
                            Manage data sources
                        </ha-button>
                    </div>
                </lcards-form-section>

                ${this._showsTimeWindow()?this._renderTimeAndAxes():""}

                ${this._applies("state_bands")?this._renderStateBands():""}
            </div>
        `}_minSeries(){return this._chartTypes().find(e=>e.value===(this._workingConfig?.chart_type||"line"))?.minSeries??1}_seriesShort(){if(!this._workingConfig)return 0;const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources.length:0;return Math.max(0,this._minSeries()-e)}_pickChartType(e){const t={minmax:"rangeArea",box:"boxPlot",ohlc:"candlestick"},s=Ae(e).group_by,a=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],i=a.map(n=>{if(!n||typeof n!="object"||n.statistics||n.datasource!==void 0)return n;const c=n.group_by?.func;if(c&&t[c]&&t[c]!==e){const{group_by:d,...g}=n;return t[s?.func]===e?{...g,group_by:s}:g}return!c&&s?{...n,group_by:s}:n});i.some((n,c)=>n!==a[c])&&this._updateConfig("sources",i);const r={bar3D:"7d",surface:"7d",polarBar:"7d",calendar:"90d"}[e];r&&!this._workingConfig.graph_span&&this._updateConfig("graph_span",r),this._setConfigValue("chart_type",e)}_chartTypes(){const e="Plots the latest value of each series, not its history: add one series per item (each entity becomes one";return[{value:"line",label:"Line",icon:"mdi:chart-line",minSeries:1,desc:"Trends over time",docs:"chartTypes",infoText:"Plots each series' history as a line. Works with any entity history, long-term statistics or data source. Best for temperature, power, or any value that changes over time."},{value:"area",label:"Area",icon:"mdi:chart-areaspline",minSeries:1,desc:"Filled lines over time",docs:"chartTypes",infoText:"Like Line, but fills the area below the curve. Good for showing volume or magnitude over time."},{value:"bar",label:"Bar",icon:"mdi:chart-bar",minSeries:1,desc:"Horizontal bars over time",docs:"chartTypes",infoText:"Horizontal bars, one per data point. Use Grouping on the series (for example Average per hour) to get one bar per time bucket."},{value:"column",label:"Column",icon:"mdi:chart-bar-stacked",minSeries:1,desc:"Upright bars over time",docs:"chartGrouping",infoText:"Vertical bars over time. Works best with Grouping on the series (for example Average per hour, or Delta per day for energy meters)."},{value:"scatter",label:"Scatter",icon:"mdi:chart-scatter-plot",minSeries:1,desc:"Readings as dots",docs:"chartTypes",infoText:"Plots individual readings as dots without connecting lines. Useful for spotting patterns and outliers. Tip: increase Marker Size in the Elements tab if the dots are too small."},{value:"heatmap",label:"Heatmap",icon:"mdi:grid",minSeries:1,desc:"A row of shaded cells per series",docs:"chartGallery",infoText:"Cells shaded by value: each series is one row, time runs across. Each row is shaded on its own scale, lowest to highest, written at its right end, so compare a row with itself, not with the others. New series are grouped by the hour for you (change it under Grouping)."},{value:"pie",label:"Pie",icon:"mdi:chart-pie",minSeries:2,desc:"Shares of a whole",docs:"chartGallery",infoText:`${e} slice, named by the series Name). Use two or more, for example power per room.`},{value:"donut",label:"Donut",icon:"mdi:chart-donut",minSeries:2,desc:"Shares, with a hole",docs:"chartGallery",infoText:`${e} slice). Like Pie with an open centre; use two or more series.`},{value:"radar",label:"Radar",icon:"mdi:radar",minSeries:3,desc:"Values on spokes",docs:"chartGallery",infoText:`${e} axis of the polygon, labelled by the series Name). Use three or more series that share a unit, for example the temperature of each room.`},{value:"radialBar",label:"Radial Bar",icon:"mdi:chart-arc",minSeries:1,desc:"A ring per series",docs:"chartTypeOptions",infoText:`${e} gauge arc). Values from 0 to 100 work best (battery %, humidity, CPU %).`},{value:"polarArea",label:"Polar Area",icon:"mdi:chart-donut-variant",minSeries:1,desc:"Equal wedges sized by value",docs:"chartGallery",infoText:`${e} equal-angle segment, sized by its value).`},{value:"treemap",label:"Treemap",icon:"mdi:view-grid",minSeries:1,desc:"Boxes sized by value",docs:"chartGallery",infoText:`${e} rectangle, its area sized by the value). Good for breakdowns like power or cost by room.`},{value:"rangeBar",label:"Timeline",icon:"mdi:chart-timeline",minSeries:1,desc:"States over time (range bars)",docs:"chartTimeline",needs:"entity history",infoText:"Each series is a row of bars, one bar for each stretch of time the entity held a state (on, heat, playing), coloured by state as Home Assistant's history does. Use entity series with their history (not statistics or data sources); in each series' Timeline section, States to draw picks some states only."},{value:"rangeArea",label:"Range Area",icon:"mdi:chart-bell-curve",minSeries:1,desc:"A low to high band",docs:"chartRangeCharts",infoText:"A shaded band from the low to the high value of each time bucket. New series are grouped into a Min/max band by the hour for you; with long-term statistics the band runs from each period's min to max."},{value:"candlestick",label:"Candlestick",icon:"mdi:finance",minSeries:1,desc:"Open, high, low, close",docs:"chartRangeCharts",infoText:"Open, high, low and close of each time bucket. New series are grouped by the hour for you (change the bucket under Grouping)."},{value:"boxPlot",label:"Box Plot",icon:"mdi:chart-box-outline",minSeries:1,desc:"The spread of values",docs:"chartRangeCharts",infoText:"Distribution per time bucket (min, quartiles, median, max). Each series is grouped into Box plot values per bucket (1h to start; 1d gives one box a day)."},{value:"calendar",label:"Calendar",icon:"mdi:calendar-month",minSeries:1,desc:"Days shaded by value",docs:"chartCalendar",infoText:"A grid of days, weeks across like a wall calendar, each shaded by its value. A new series uses daily long-term statistics, which go back months. If the calendar stays empty, the entity keeps no statistics: switch its Source to Entity history, which covers only the last days the recorder keeps. A Time span of 90d shows about three months."},{value:"sankey",label:"Sankey",icon:"mdi:source-branch",minSeries:1,desc:"Where power goes",docs:"chartSankey",infoText:"Where power or energy goes. Each series is a box as big as its value: in its Flow settings, put it inside another box (an outlet part of the living room; a new name makes a new box) or have it feed one (grid and solar feeding the house). Boxes left at the top stand side by side under a total. With statistics, a box is the total over the window."},{value:"gauge",label:"Gauge (needle)",icon:"mdi:gauge",minSeries:1,desc:"A dial with a needle",docs:"chartGaugeDial",infoText:"A dial with ticks and a needle per series, from the Lowest to the Highest value in Appearance > Dial. The first series' Colour by value bands the dial (red below 20, say)."},{value:"barRace",label:"Bar Race",icon:"mdi:podium",minSeries:2,desc:"Live ranking",docs:"chartBarRace",infoText:"One bar per series, highest first, re-sorting as the values change. Works well with a source that targets a label."},{value:"polarBar",label:"24-hour Clock",icon:"mdi:clock-time-four-outline",minSeries:1,desc:"Values by hour of day",docs:"chartPolarBar",infoText:"Bars around a dial, one per hour of the day, midnight at the top: each bar is the average of that hour's readings over the window (a Time span of 7d or more). The scale fits your values, so small differences show; the rings are labelled. Several series stack."},{value:"sunburst",label:"Sunburst",icon:"mdi:chart-donut-variant",minSeries:2,desc:"Rings by area and floor",docs:"chartSunburst",infoText:"Rings from the middle out by each entity's area in Home Assistant (add floor or device in the Rings section of Appearance), or a series' own path; each slice as big as its value."},{value:"themeRiver",label:"Theme River",icon:"mdi:waves",minSeries:2,desc:"Bands flowing over time",docs:"chartThemeRiver",infoText:"Every series as a band flowing along time, stacked around the middle: how a whole is made up over the day. New series are grouped by 30 minutes for you (change it under Grouping; keep the same bucket on every series)."},{value:"bar3D",label:"3D Skyline",icon:"mdi:chart-box",minSeries:1,desc:"Hour by day in 3D",docs:"chartBar3D",infoText:"A 3D block of bars: hour of the day across, each day (or day of the week) back into the scene, each as tall as that hour's value. Over a Time span of 7d or more; several series stack. Rows and turning are in Appearance > 3D. Drag to turn it."},{value:"surface",label:"3D Surface",icon:"mdi:image-filter-hdr",minSeries:1,desc:"Hour by day as a sheet",docs:"chartSurface",infoText:"The 3D skyline as one smooth sheet: hour of the day across, each day (or day of the week) back into the scene. One series over a Time span of 7d or more. Drag to turn it; grid lines and rows are in Appearance > 3D."},{value:"scatter3D",label:"3D Scatter",icon:"mdi:scatter-plot",minSeries:3,desc:"Three values against each other",docs:"chartScatter3D",infoText:"The first three series as the x, y and z axes, a dot for every moment, so values that move together show as a shape. A fourth series colours the dots; else they fade from oldest to newest."}]}_renderChartTypeSelector(){const e=this._workingConfig.chart_type||"line",t=this._getSeriesCount(),s=this._chartTypes();return o`
            <lcards-form-section
                header="Chart Type"
                description="Choose visualization - some types require multiple series"
                icon="mdi:chart-line-variant"
                ?expanded=${true}>

                <!-- Contextual info panel - shown ABOVE tiles so it's immediately visible -->
                ${(()=>{const a=s.find(i=>i.value===e);return a?o`
                        <div style="
                            margin-bottom: 14px;
                            padding: 12px 14px;
                            border-radius: 8px;
                            border-left: 3px solid ${a.needs?"var(--warning-color, #f59e0b)":"var(--info-color, var(--primary-color))"} ;
                            background: ${a.needs?"rgba(245,158,11,0.08)":"rgba(var(--rgb-primary-color, 33,150,243), 0.07)"};
                            display: flex;
                            gap: 10px;
                            align-items: flex-start;">
                            <ha-icon
                                icon="${a.needs?"mdi:alert-circle-outline":"mdi:information-outline"}"
                                style="
                                    --mdc-icon-size: 20px;
                                    color: ${a.needs?"var(--warning-color, #f59e0b)":"var(--primary-color)"};
                                    flex-shrink: 0;
                                    margin-top: 1px;">
                            </ha-icon>
                            <div>
                                <div style="font-weight: 600; font-size: 13px; margin-bottom: 4px;">
                                    ${a.label}
                                    ${a.needs?o`<span style="font-size: 11px; font-weight: 400; opacity: 0.8;"> (needs ${a.needs})</span>`:""}
                                </div>
                                <div style="font-size: 13px; line-height: 1.5; color: var(--secondary-text-color);">
                                    ${a.infoText}
                                </div>
                                ${t<a.minSeries?o`
                                    <div style="font-size: 13px; line-height: 1.5; margin-top: var(--ha-space-1);">
                                        ${t===0?`Next, add ${a.minSeries>1?`${a.minSeries} series`:"a series"} below.`:`Add ${a.minSeries-t} more series below: this type needs ${a.minSeries}.`}
                                    </div>
                                `:""}
                                <div class="info-guide-links" style="margin-top: var(--ha-space-2); font-size: 13px;">
                                    <a href=${z(R[a.docs])} target="_blank" rel="noopener noreferrer">${a.label} chart docs →</a>
                                </div>
                            </div>
                        </div>
                    `:""})()}

                <div style="
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
                    gap: 10px;">
                    ${s.map(a=>{const i=t>=a.minSeries,r=e===a.value;return o`
                            <div
                                class="chart-type-card ${r?"selected":""}"
                                style="
                                    padding: 8px 8px 10px;
                                    border: 2px solid ${r?"var(--primary-color)":"var(--divider-color)"};
                                    border-radius: 8px;
                                    cursor: pointer;
                                    transition: all 0.2s;
                                    background: ${r?"var(--primary-color)":"var(--card-background-color)"};
                                    color: ${r?"white":"var(--primary-text-color)"};
                                    text-align: center;
                                    position: relative;
                                "
                                @click=${()=>this._pickChartType(a.value)}
                                title="${a.minSeries>1?`${a.desc} (needs ${a.minSeries} or more series)`:a.desc}">

                                <img class="chart-type-picture" src=${kt(a.value)} alt="" loading="lazy" decoding="async"
                                    @error=${n=>{n.target.replaceWith(Object.assign(document.createElement("ha-icon"),{icon:a.icon}))}}>
                                <div style="font-weight: 600; font-size: 13px; margin-bottom: 2px;">
                                    ${a.label}
                                </div>
                                <div style="font-size: 11px; opacity: 0.8; margin-top: 2px;">
                                    ${a.desc}
                                </div>
                                ${a.minSeries>1?o`
                                    <div style="
                                        font-size: 10px;
                                        opacity: 0.8;
                                        margin-top: 4px;
                                        padding: 2px 6px;
                                        background: ${i?"rgba(0,0,0,0.2)":"rgba(255,0,0,0.2)"};
                                        border-radius: 4px;
                                        display: inline-block;">
                                        ${a.minSeries}+ series
                                    </div>
                                `:""}
                            </div>
                        `})}
                </div>

            </lcards-form-section>
        `}_targetIds(e){return Fe(ze(this.hass,qe(this.hass,e.target),e.filter,e.target),this.hass?.states,e)}_sankeySeries(){const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],t=this.hass?.states??{},s=m(a=>String(a.name??t[a.entity]?.attributes?.friendly_name??a.entity??a.datasource??"").trim(),"nameOf");return e.flatMap((a,i)=>{if(!ae(a))return[{...a,name:s(a),sourceIndex:i}];const{target:r,filter:n,sort:c,max_items:d,name:g,color:y,...b}=a;return this._targetIds(a).map(h=>({...b,entity:h,name:s({entity:h}),sourceIndex:i,fromTarget:true}))})}_getSeriesCount(){return le(this._workingConfig,e=>this._targetIds(e)).length}_showsTimeWindow(){return H.has(this._workingConfig.chart_type)?(this._workingConfig.sources??[]).some(e=>e?.statistics):true}_renderTimeAndAxes(){const e=this._workingConfig,t=Array.isArray(e.yaxis)?e.yaxis:[],s=[{value:"",label:"(Not aligned: ends now)"},...["minute","hour","day","week","month","year"].map(r=>({value:r,label:`Start of ${r}`}))],a=m(r=>this._updateConfig("yaxis",r.length?r:void 0),"setAxes"),i=m((r,n)=>a(t.map((c,d)=>{if(d!==r)return c;const g={...c,...n};return Object.fromEntries(Object.entries(g).filter(([,y])=>y!==void 0&&y!==""&&y!==null))})),"patchAxis");return o`
            <lcards-form-section header=${H.has(e.chart_type)?"Time window":"Time and axes"} icon="mdi:clock-outline" ?expanded=${true}
                description=${H.has(e.chart_type)?"Long-term statistics series add up over this window; the others show their current value":""}>
                <div class="time-grid">
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Time span"}
                        .helper=${"e.g. 6h, 2d, 1w, 2mo (default 24h)"}
                        .value=${e.graph_span??""}
                        .selector=${{text:{placeholder:"24h"}}}
                        @value-changed=${r=>this._updateConfig("graph_span",r.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Align window"}
                        .helper=${"Start at the start of this unit, then run on for the Time span (Start of day with 24h shows today, into the evening)"}
                        .value=${e.span?.start??""}
                        .selector=${{select:{mode:"dropdown",options:s}}}
                        @value-changed=${r=>this._updateConfig("span.start",r.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"End window"}
                        .helper=${"End at the end of this unit instead (the window then starts that much earlier)"}
                        .value=${e.span?.end??""}
                        .selector=${{select:{mode:"dropdown",options:s.map(r=>r.value?{...r,label:`End of ${r.value}`}:r)}}}
                        @value-changed=${r=>this._updateConfig("span.end",r.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Offset"}
                        .helper=${"e.g. -1d to show the same window yesterday"}
                        .value=${e.span?.offset??""}
                        .selector=${{text:{}}}
                        @value-changed=${r=>this._updateConfig("span.offset",r.detail.value)}>
                    </ha-selector>
                    ${this._applies("sync_group")?o`<ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Sync group"}
                        .helper=${"Charts with the same name (e.g. climate) share a hover cursor and zoom"}
                        .value=${e.sync_group??""}
                        .selector=${{text:{}}}
                        @value-changed=${r=>this._updateConfig("sync_group",r.detail.value||void 0)}>
                    </ha-selector>`:""}
                </div>

                ${this._applies("yaxis")?o`
                <h4>Y axes</h4>
                ${t.length===0?o`
                    <p class="hint">One automatic axis. Add axes to give series different scales.</p>
                `:t.map((r,n)=>o`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${"Id"} .required=${false} .value=${r.id??""}
                            .selector=${{text:{}}}
                            @value-changed=${c=>i(n,{id:c.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Min"} .required=${false} .value=${r.min}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${c=>i(n,{min:c.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Max"} .required=${false} .value=${r.max}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${c=>i(n,{max:c.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Decimals"} .required=${false} .value=${r.decimals}
                            .selector=${{number:{mode:"box",min:0,max:6,step:1}}}
                            @value-changed=${c=>i(n,{decimals:c.detail.value})}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Right side"} .value=${r.opposite??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${c=>i(n,{opposite:c.detail.value||void 0})}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Logarithmic"} .value=${r.logarithmic??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${c=>i(n,{logarithmic:c.detail.value||void 0})}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shown"} .value=${r.show??true}
                                .selector=${{boolean:{}}}
                                @value-changed=${c=>i(n,{show:c.detail.value===false?false:void 0})}>
                            </ha-selector>
                            <ha-icon-button .label=${"Remove axis"}
                                @click=${()=>a(t.filter((c,d)=>d!==n))}>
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
        `}_ringShape(){const e=this._workingConfig.style?.gauge??{},t=e.start_angle??-90,s=e.end_angle??90;return{"-90,90":"half","-135,135":"three_quarters","0,360":"full"}[`${t},${s}`]??"custom"}_renderRingShape(){const e=[{value:"half",label:"Half ring",start:-90,end:90},{value:"three_quarters",label:"Three quarters",start:-135,end:135},{value:"full",label:"Full ring",start:0,end:360}],t=this._ringShape();return o`
            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shape"}
                .value=${t}
                .selector=${{select:{mode:"dropdown",options:[...e.map(s=>({value:s.value,label:s.label})),{value:"custom",label:"Custom (the angles below)"}]}}}
                @value-changed=${s=>{const a=e.find(i=>i.value===s.detail.value);if(s.detail.value==="custom"&&this._ringShape()!=="custom"){const i=this._workingConfig.style?.gauge??{};this._updateConfig("style.gauge.end_angle",(i.end_angle??90)-1);return}a&&(this._updateConfig("style.gauge.start_angle",a.start===-90?void 0:a.start),this._updateConfig("style.gauge.end_angle",a.end===90?void 0:a.end))}}>
            </ha-selector>
        `}_renderMixedUnits(){if(!["pie","donut","polarArea","radar","treemap","barRace","sunburst","sankey"].includes(this._workingConfig.chart_type))return"";const t=this.hass?.states??{},s=[...new Set((this._workingConfig.sources??[]).map(a=>a?.unit??t[a?.entity]?.attributes?.unit_of_measurement).filter(Boolean))];return s.length<2?"":o`<lcards-message type="warning">These series are in different units (${s.join(", ")}): the chart sizes them by their numbers only. Set the same Unit on each, or chart like with like.</lcards-message>`}_renderSankeySettings(){return o`
            <lcards-form-section
                header="Sankey"
                description="The total and untracked boxes, and grouping by area and floor"
                icon="mdi:source-branch"
                ?expanded=${true}>
                ${this._field("style.sankey.levels",{label:"Group by",helper:"Put series that are part of nothing under their area (and floor) in Home Assistant"})}
                ${this._field("style.sankey.total_name",{label:"Total box name",helper:"The box that holds several boxes at the top (default Total)"})}
                ${this._field("style.sankey.untracked",{label:"Show untracked",helper:"What a box's parts don't account for, as a box of its own"})}
                ${this._getConfigValue("style.sankey.untracked")!==false?this._field("style.sankey.untracked_name",{label:"Untracked box name",helper:"Default Untracked"}):""}

            </lcards-form-section>
        `}_renderSankeyBoard(e,t,s){const a=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],i=Array.isArray(this._workingConfig.style?.sankey?.boxes)?this._workingConfig.style.sankey.boxes:[],r=String(this._workingConfig.style?.sankey?.total_name??"").trim()||"Total",n=this.hass?.states??{},{boxes:c,parentOf:d,feedsInto:g}=s,y=new Map;c.forEach((_,v)=>{_.kind!=="untracked"&&y.set(_.name,v)});const b=c.findIndex(_=>_.kind==="total"),h=new Set([...g.values()].flat()),$=m(_=>c.map((v,w)=>w).filter(v=>d.get(v)===_&&c[v].kind!=="untracked"&&!h.has(v)),"partsOf"),k=m(_=>g.get(_)??[],"fedOf"),f=c.map((_,v)=>v).filter(_=>c[_].kind!=="total"&&c[_].kind!=="untracked"&&!h.has(_)&&(!d.has(_)||d.get(_)===b)),p=b>=0?k(b):y.has(r)?k(y.get(r)):[],u=e.map(_=>_.unit??n[_.entity]?.attributes?.unit_of_measurement).find(Boolean)??"",l=m((_,v)=>{const w=y.get(v);for(let S=y.get(_),E=0;S!==void 0&&E<=c.length;S=d.get(S),E++)if(S===w)return true;return false},"inside"),P=m(_=>{const v=y.get(_),w=v===void 0?void 0:c[v].index;return w===void 0?null:e[w]},"seriesOf"),Y=m((_,v,w)=>{if(_===v||_===r||v&&w==="part_of"&&l(v,_))return;const S=P(_);if(S){const E=a.map((B,L)=>L===S.sourceIndex?Object.fromEntries(Object.entries({...B,part_of:w==="part_of"?v:void 0,feeds:w==="feeds"?v:void 0}).filter(([,U])=>U!=null&&U!=="")):B);this._updateConfig("sources",E)}else{const E=i.filter(te=>String(te?.name??"").trim()!==_),B={name:_,...v&&w==="part_of"&&{part_of:v},...v&&w==="feeds"&&{feeds:v}},U=i.some(te=>String(te?.name??"").trim()===_)||Object.keys(B).length>1?[...E,B]:E;this._updateConfig("style.sankey.boxes",U.length?U:void 0)}},"place"),Z=m((_,v)=>({dragover:m(w=>{!this._boardDrag||this._boardDrag===_||(w.preventDefault(),w.stopPropagation(),w.currentTarget.classList.add("drop-here"))},"dragover"),dragleave:m(w=>w.currentTarget.classList.remove("drop-here"),"dragleave"),drop:m(w=>{w.preventDefault(),w.stopPropagation(),w.currentTarget.classList.remove("drop-here");const S=this._boardDrag;this._boardDrag=null,S&&Y(S,_,v)},"drop")}),"drop"),Q=m(_=>{const v=c[_].name,w=P(v),S=w?t[c[_].index]:c[_].value,E=w?.fromTarget?e.filter(L=>L.sourceIndex===w.sourceIndex).length:0,B=E>1?`One of ${E} entities from the same source: dragging moves all of them`:"Drag into a box, onto Fed by, or to Top level";return o`<span class="board-chip ${w?"":"named"}" draggable="true" title=${B}
                @dragstart=${L=>{L.stopPropagation(),this._boardDrag=v,L.dataTransfer&&(L.dataTransfer.effectAllowed="move",L.dataTransfer.setData("text/plain",v)),this.shadowRoot?.querySelector(".sankey-board")?.classList.add("dragging")}}
                @dragend=${()=>{this._boardDrag=null,this.shadowRoot?.querySelector(".sankey-board")?.classList.remove("dragging")}}>
                <ha-icon icon=${w?E>1?"mdi:flash-outline":"mdi:flash":"mdi:package-variant"}></ha-icon>${v}${S!=null&&S>.001?o`<span class="board-value">${Math.round(S*10)/10} ${u}</span>`:""}
            </span>`},"chip"),me=m((_,v,w,S,E=false)=>{const B=Z(_,"feeds");return o`
                <div class="board-fed ${v.length||E?"":"board-empty-row"}" @dragover=${B.dragover} @dragleave=${B.dragleave} @drop=${B.drop}>
                    <span class="board-label">${w}</span>${v.length?v.map(Q):o`<span class="board-empty">${S}</span>`}
                </div>`},"fedStrip"),ye=m((_,v)=>{const w=c[_].name,S=$(_),E=Z(w,"part_of");return o`
                <div class="board-box" @dragover=${E.dragover} @dragleave=${E.dragleave} @drop=${E.drop}>
                    <div class="board-box-head">${Q(_)}</div>
                    ${me(w,k(_),"Fed by","drop a supply here")}
                    <div class="board-parts ${S.length?"":"board-empty-row"}">
                        ${S.length?S.map(B=>$(B).length||k(B).length||!P(c[B].name)&&v<4?ye(B,v+1):Q(B)):o`<span class="board-empty">drop its parts here</span>`}
                        ${S.length?o`<span class="board-empty board-slot">drop another part here</span>`:""}
                    </div>
                </div>
            `},"box"),ee=Z(null,null),De=a.some(ae),be=this._workingConfig.style?.sankey?.levels;return o`
            <div class="sankey-board">
                <p class="hint">Drag a box into another to make it a part of it, onto Fed by to make it a supply, or to Top level. A supply on Top level's Fed by feeds everything.</p>
                ${De&&!(Array.isArray(be)&&be.length)?o`
                    <lcards-message type="info">The entities of a label or area stand at the top. Group them by area to put each under its room.</lcards-message>
                    <ha-button appearance="outlined" @click=${()=>this._updateConfig("style.sankey.levels",["area"])}>
                        <ha-icon icon="mdi:home-group" slot="start"></ha-icon>
                        Group by area
                    </ha-button>
                `:""}
                <div class="board-top" @dragover=${ee.dragover} @dragleave=${ee.dragleave} @drop=${ee.drop}>
                    <span class="board-label">Top level</span>
                    ${me(r,p,"Fed by (everything)","drop a supply here to feed everything",true)}
                    ${f.map(_=>ye(_,0))}
                </div>
                <ha-button appearance="outlined" @click=${async()=>{const _=await Ue({title:"New box",message:"A box without a series of its own, such as a room or a floor. Drag series into it.",label:"Box name"});!_||y.has(_)||this._updateConfig("style.sankey.boxes",[...i,{name:_}])}}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    New box
                </ha-button>
            </div>
        `}_renderSankeyBoxes(e){const t="(Top level)",s=this._workingConfig.style?.sankey??{},a=Array.isArray(s.boxes)?s.boxes:[],i=new Set(e.map(h=>h.name).filter(Boolean)),r=[...new Set([...e.flatMap(h=>[h.part_of,h.feeds]),...a.flatMap(h=>[h.name,h.part_of])].filter(Boolean).map(h=>String(h).trim()))],n=String(s.total_name??"").trim()||"Total",c=r.filter(h=>!i.has(h)&&h!==n);if(!c.length)return"";const d=m(h=>a.find($=>String($.name).trim()===h)?.part_of,"partOf"),g=new Map(a.filter(h=>h.part_of).map(h=>[String(h.name).trim(),String(h.part_of).trim()]));e.forEach(h=>{h.part_of&&g.set(h.name,String(h.part_of).trim())});const y=m((h,$)=>{for(let k=h,f=0;k&&f<r.length+i.size+1;k=g.get(k)??"",f++)if(k===$)return true;return false},"inside"),b=m((h,$)=>{const k=$&&$!==t?String($).trim():void 0,f=a.filter(u=>String(u.name).trim()!==h),p=k?[...f,{name:h,part_of:k}]:f;this._updateConfig("style.sankey.boxes",p.length?p:void 0)},"setPartOf");return o`
            <h4>Boxes without a series</h4>
            ${c.map(h=>o`
                <ha-selector .required=${false} .hass=${this.hass}
                    .label=${`${h}: part of`}
                    .helper=${"Put this box inside another (a room on a floor), or leave it at the top"}
                    .value=${d(h)??t}
                    .selector=${{select:{mode:"dropdown",custom_value:true,options:[{value:t,label:"(Top level)"},...[...i,...r].filter(($,k,f)=>f.indexOf($)===k&&$!==h&&!y($,h)).map($=>({value:$,label:$}))]}}}
                    @value-changed=${$=>b(h,$.detail.value)}>
                </ha-selector>
            `)}
        `}_renderSankeyFlows(){const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],t=this.hass?.states??{},s=this._sankeySeries(),a=s.map(f=>{const p=Number(t[f.entity]?.state);return f.statistics||f.datasource||!Number.isFinite(p)?null:p}),i=Ze({series:s,amounts:a.map(f=>f===null?1:Math.max(f,0)||1e-4),style:this._workingConfig.style??{},hass:this.hass}),{boxes:r,flows:n,warnings:c}=i,d=m(f=>s[f]?.unit??t[s[f]?.entity]?.attributes?.unit_of_measurement??"","unitOf"),g=m(f=>{const p=f.index??n.find(l=>(l.from===f.to||l.to===f.to)&&l.index!==void 0)?.index;if(f.index!==void 0&&a[f.index]===null)return"";const u=(p!==void 0?d(p):"")||s.map((l,P)=>d(P)).find(Boolean)||"";return`${Math.round(f.value*10)/10} ${u}`.trim()},"valueOf"),y=new Set(n.map(f=>f.to)),b=r.map((f,p)=>p).filter(f=>!y.has(f)&&n.some(p=>p.from===f)),h=[],$=new Set,k=m((f,p)=>{if(!$.has(f)){$.add(f);for(const u of n.filter(l=>l.from===f))h.push({depth:p,text:`${r[u.from].name} → ${r[u.to].name}`,value:g(u),muted:u.kind==="untracked"||u.kind==="total"}),k(u.to,p+1)}},"walk");for(const f of b)k(f,0);return o`
            <lcards-form-section header="Flows" icon="mdi:source-branch" ?expanded=${true}
                description="How the boxes connect: build it here by dragging, after adding a series per meter below">
                ${_e({header:"How a sankey is built",icon:"mdi:source-branch",open:s.length<2,body:o`
                        ${$t}
                        <p>Each series is a box as big as its value. Supplies (grid, solar) <strong>feed</strong> a box from the left; a box holds its <strong>parts</strong> (rooms, circuits, devices). What the parts don't account for shows as Untracked.</p>
                        <p><strong>Every power meter of your rooms at once:</strong> add one series, set Entities to "Every entity of a label, area or device", pick your areas and Only these device classes: power, then Group by area. Or add a series per meter.</p>
                        <p>Then drag the boxes here: into a box makes it a part, onto Fed by makes it a supply, and onto Top level's Fed by feeds everything. New box adds a room or a floor without a series.</p>
                        <div class="info-guide-links"><a href=${z(R.chartSankey)} target="_blank" rel="noopener noreferrer">Sankey docs →</a></div>
                    `})}
                ${c.map(f=>o`<lcards-message type="warning">${f}</lcards-message>`)}
                ${this._renderSankeyBoard(s,a,i)}
                ${this._renderSankeyBoxes(s)}
                ${h.length?o`
                    <div class="flow-list">
                        ${h.map(f=>o`<div class="flow-line ${f.muted?"muted":""}" style="padding-left: calc(${f.depth} * var(--ha-space-4))">
                            <span>${f.text}</span><span class="flow-value">${f.value}</span>
                        </div>`)}
                    </div>
                `:o`<p class="hint">${e.length?"One box so far. Add more series below: they stand side by side under a total until you drag them into a box here.":"Add a series for each meter: a device, a circuit or the whole house."}</p>`}
            </lcards-form-section>
        `}_renderBandWhen(e,t,s){const a=Array.isArray(e.states)?e.states:[],i=a.find(u=>/^(above|below|at_least|at_most|between|between_exclusive):/.test(String(u))),r=this._bandModes.get(t)??(i?"range":"states"),[n="above",c="",d=""]=i?String(i).split(":"):[],g=this._bandDrafts.get(t),y=g?.op??(n.startsWith("between")?"between":n==="at_least"?"above":n==="at_most"?"below":n),b=g?g.a:c,h=g?g.b:d,$=e.entity?this.hass?.states?.[e.entity]:void 0,k=e.attribute?$?.attributes?.[e.attribute]:$?.state,f=k!=null&&k!==""&&Number.isFinite(Number(k)),p=m((u,l,P)=>{const Y=u==="between"?l!==""&&P!==""?`between:${l}:${P}`:null:l!==""?`${u}:${l}`:null;this._bandDrafts.set(t,{op:u,a:l,b:P}),s({states:Y?[Y]:void 0}),this.requestUpdate()},"writeRange");return o`
            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shade when"}
                .value=${r}
                .helper=${f&&r==="states"?`Its value is a number (now ${k}): shade a range of it instead`:""}
                .selector=${{select:{mode:"dropdown",options:[{value:"states",label:"It is in one of these states"},{value:"range",label:"Its value is in a range"}]}}}
                @value-changed=${u=>{const l=u.detail.value;!l||l===r||(this._bandModes.set(t,l),this._bandDrafts.delete(t),s({states:void 0}),this.requestUpdate())}}>
            </ha-selector>
            ${r==="states"?o`
                <ha-selector .required=${false} .hass=${this.hass} .label=${"States"} .value=${a.length?a:["active"]}
                    .helper=${"Exact states (heat, playing) or active, inactive, unavailable. Default: active"}
                    .selector=${{select:{multiple:true,custom_value:true,options:["active","inactive","unavailable"]}}}
                    @value-changed=${u=>{const l=u.detail.value;s({states:Array.isArray(l)&&l.length&&!(l.length===1&&l[0]==="active")?l:void 0})}}>
                </ha-selector>
            `:o`
                <div class="band-range">
                    <ha-selector .required=${false} .hass=${this.hass} .label=${"When"} .value=${y}
                        .selector=${{select:{mode:"dropdown",options:[{value:"above",label:"Above"},{value:"below",label:"Below"},{value:"between",label:"Between"}]}}}
                        @value-changed=${u=>{u.detail.value&&p(u.detail.value,b,h)}}>
                    </ha-selector>
                    <ha-selector .required=${false} .hass=${this.hass} .label=${y==="between"?"From":"Value"} .value=${b===""?void 0:Number(b)}
                        .selector=${{number:{mode:"box",step:"any"}}}
                        @value-changed=${u=>p(y,u.detail.value??"",h)}>
                    </ha-selector>
                    ${y==="between"?o`<ha-selector .required=${false} .hass=${this.hass} .label=${"To"} .value=${h===""?void 0:Number(h)}
                        .selector=${{number:{mode:"box",step:"any"}}}
                        @value-changed=${u=>p(y,b,u.detail.value??"")}>
                    </ha-selector>`:""}
                </div>
            `}
        `}_renderStateBands(){const e=Array.isArray(this._workingConfig.state_bands)?this._workingConfig.state_bands:[],t=m(a=>this._updateConfig("state_bands",a.length?a:void 0),"setBands"),s=m((a,i)=>t(e.map((r,n)=>{if(n!==a)return r;const c={...r,...i};return Object.fromEntries(Object.entries(c).filter(([,d])=>d!==void 0&&d!==""&&d!==null))})),"patch");return o`
            <lcards-form-section header="State bands" icon="mdi:texture-box"
                description="Shade the times an entity was in a state (a thermostat heating) behind the series"
                ?expanded=${e.length>0}>
                ${e.map((a,i)=>o`
                    <lcards-form-section header=${a.entity||`Band ${i+1}`} icon="mdi:texture-box" nested outlined ?expanded=${true}>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Entity"} .value=${a.entity??""}
                            .selector=${{entity:{}}}
                            @value-changed=${r=>s(i,{entity:r.detail.value})}>
                        </ha-selector>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Attribute"} .value=${a.attribute??""}
                            .helper=${"Shade an attribute instead of the state, e.g. hvac_action"}
                            .selector=${{attribute:{entity_id:a.entity,hide_attributes:Ce[String(a.entity??"").split(".")[0]]??[]}}}
                            @value-changed=${r=>s(i,{attribute:r.detail.value})}>
                        </ha-selector>
                        ${ne(a.entity,a.attribute)?o`<lcards-message type="warning">${ne(a.entity,a.attribute)}.</lcards-message>`:""}
                        ${this._renderBandWhen(a,i,r=>s(i,r))}
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Minimum duration"} .value=${a.min_duration??""}
                            .helper=${"Shorter states join the run before them, e.g. 30s, 5min"}
                            .selector=${{text:{}}}
                            @value-changed=${r=>s(i,{min_duration:r.detail.value})}>
                        </ha-selector>
                        <label class="field-label">Colour</label>
                        <div class="hint">Blank: the theme's state colours, as Home Assistant's history uses</div>
                        <lcards-color-picker .hass=${this.hass}
                            .value=${typeof a.color=="string"?a.color:""}
                            @value-changed=${r=>s(i,{color:r.detail.value})}>
                        </lcards-color-picker>
                        ${a.color&&typeof a.color=="object"?o`<div class="hint">A colour per state is set in YAML; picking one here replaces it.</div>`:""}
                        <ha-selector .hass=${this.hass} .label=${"Opacity"} .required=${false} .value=${a.opacity??.2}
                            .selector=${{number:{mode:"slider",min:0,max:1,step:.05}}}
                            @value-changed=${r=>s(i,{opacity:r.detail.value===.2?void 0:r.detail.value})}>
                        </ha-selector>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Write the state on each band"} .value=${a.label??false}
                            .selector=${{boolean:{}}}
                            @value-changed=${r=>s(i,{label:r.detail.value||void 0})}>
                        </ha-selector>
                        <ha-button variant="danger" appearance="plain" @click=${()=>{this._bandModes.clear(),this._bandDrafts.clear(),t(e.filter((r,n)=>n!==i))}}>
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
                        <a href=${z(R.chartSeries)} target="_blank" rel="noopener noreferrer">Series and time →</a>
                        <a href=${z(R.chartGrouping)} target="_blank" rel="noopener noreferrer">Grouping →</a>
                        <a href=${z(R.chartStatistics)} target="_blank" rel="noopener noreferrer">Long-term statistics →</a>
                        <a href=${z(R.datasources)} target="_blank" rel="noopener noreferrer">Data sources →</a>
                    </div>
                </div>
            </lcards-form-section>
        `}_closeDataSourceEditor(){this._showDataSourceEditor=false,this.requestUpdate(),O.debug("[ChartStudio] Closed inline DataSource editor")}_handleSeriesConfigChanged(e){e.stopPropagation();const t=e.detail.config,s={...this._workingConfig};t.sources!==void 0&&(s.sources=t.sources),t.data_sources!==void 0&&(s.data_sources={...t.data_sources}),this._workingConfig=s,O.debug("[ChartStudio] Series configuration updated:",{seriesCount:this._workingConfig.sources?.length||0,dataSourceCount:Object.keys(this._workingConfig.data_sources||{}).length}),this._updatePreviewCard(),this.requestUpdate()}_getNestedValue(e){const t=e.split(".");let s=this._workingConfig;for(const a of t)if(s=s?.[a],s===void 0)return;return s}_setNestedValue(e,t){const s=e.split("."),a=s.pop();this._workingConfig={...this._workingConfig};let i=this._workingConfig;for(const r of s)i[r]||(i[r]={}),i=i[r];t==null||t===""?delete i[a]:i[a]=t,e.includes("colors")&&O.debug(`[ChartStudio] Color config updated: ${e} =`,t),this.requestUpdate(),this._schedulePreviewUpdate()}_getSchemaByPath(e){const t=e.split(".");let s=this._chartSchema;for(const a of t)if(s.properties&&s.properties[a])s=s.properties[a];else return{type:"string","x-ui-hints":{selector:{text:{}}}};return s}_applies(e){if(!ot(e,this._workingConfig.chart_type))return false;const t=this._workingConfig.chart_type??"line";return bt.has(t)?_t.has(e)?this._drawsAny(["line","area"]):vt.has(e)?this._drawsAny(["line","area","scatter"]):true:true}_drawsAny(e){const t=this._workingConfig.chart_type??"line";return(Array.isArray(this._workingConfig.sources)&&this._workingConfig.sources.length?this._workingConfig.sources:[{}]).some(a=>e.includes(a?.type??t))}_anyApplies(e){return e.some(t=>this._applies(t))}_field(e,t){return this._applies(e)?N.renderField(this,e,t):""}_renderSingleColorPicker(e,t,s=""){if(!this._applies(e))return"";const a=this._getNestedValue(e)||"";return o`
            <div style="margin-bottom: 12px;">
                <label class="field-label">${t}</label>
                ${s?o`<div class="hint">${s}</div>`:""}
                <lcards-color-picker
                    .hass=${this.hass}
                    .value=${a}
                    @value-changed=${i=>{this._setNestedValue(e,i.detail.value)}}>
                </lcards-color-picker>
            </div>
        `}_renderColorList(e,t,s=""){if(!this._applies(e))return"";const a=this._getNestedValue(e)||[];return o`
            <lcards-color-list
                .hass=${this.hass}
                .colors=${a}
                .label=${t}
                .description=${s}
                @colors-changed=${i=>{this._setNestedValue(e,i.detail.colors)}}>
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
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="sankey"?this._renderSankeySettings():""}

            ${this._workingConfig.chart_type==="radar"?o`
                <lcards-form-section
                    header="Scale"
                    description="The values at the middle and at the rim, shared by every spoke"
                    icon="mdi:radar"
                    ?expanded=${true}>
                    ${this._field("style.radar.min",{label:"Middle",helper:"Default 0"})}
                    ${this._field("style.radar.max",{label:"Rim",helper:"Default: just above the highest value"})}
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

            ${wt.has(this._workingConfig.chart_type)?o`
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

                ${this._field("style.fill.opacity",{label:"Fill Opacity",helper:`0 see-through to 1 solid (default here: ${re("style.fill.opacity",this._workingConfig)})`})}

                ${this._renderColorList("style.colors.fill","Fill Colors","Area fill colors - cycles through array")}

                ${e==="gradient"?this._renderGradientConfig():""}
                ${e==="image"?this._field("style.fill.image"):""}
                ${this._field("style.bar.border_radius")}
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
                description=${oe.has(this._workingConfig.chart_type??"line")?"The X and Y axes":"The axes and their labels"}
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
            ${this._anyApplies(["style.markers.size","style.markers.shape","style.markers.stroke.width"])?o`
            <lcards-form-section
                header="Markers Configuration"
                description="Data point marker styling"
                icon="mdi:circle"
                ?expanded=${true}>

                ${this._field("style.markers.size",{label:"Marker Size",helper:this._hasScatter()||this._workingConfig.chart_type==="scatter3D"?"Size of the dots (0 or blank uses 6)":this._workingConfig.chart_type==="radar"?"Size of the points (0 draws small dots)":"Size of the points (0 hides them)"})}

                ${this._field("style.markers.shape",{label:"Marker Shape"})}

                ${this._field("style.markers.stroke.width",{label:"Marker Stroke Width",helper:"Border width around markers"})}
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
                header=${["rangeBar","heatmap",...oe].includes(this._workingConfig.chart_type??"line")?this._workingConfig.chart_type==="bar"?"Value axis (bottom)":"Y-Axis Configuration":"Values"}
                description=${["rangeBar","heatmap",...oe].includes(this._workingConfig.chart_type??"line")?"The axis the values are measured on":"How the values are written"}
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

                ${this._field("style.legend.show",this._workingConfig.chart_type==="calendar"?{label:"Show the colour scale",helper:"The scale under the days, from the lowest value to the highest"}:{label:"Show Legend",helper:`The series' names and colours (${re("style.legend.show",this._workingConfig)?"on":"off"} by default here)`})}

                ${this._legendShown()?o`
                    ${this._field("style.legend.position",{label:"Legend Position"})}

                    ${["left","right"].includes(this._workingConfig.style?.legend?.position)?"":this._field("style.legend.align",{label:"Horizontal Alignment"})}

                    ${this._field("style.legend.font_size",{label:"Font size",helper:"Default: the chart's font size plus 2"})}
                `:""}
            </lcards-form-section>
            `:""}

            <!-- Data Labels Configuration -->
            ${this._anyApplies(["style.data_labels.show"])?o`
            <lcards-form-section
                header="Data Labels"
                description="Labels displayed on data points"
                icon="mdi:label-variant"
                ?expanded=${false}>

                ${this._field("style.data_labels.show",{label:"Show Data Labels",helper:"Write each value on the chart (a slice's percentage on pies); can be cluttered with many points"})}

                ${this._getConfigValue("style.data_labels.show")===true?o`
                    ${this._field("style.data_labels.offset_y",{label:"Vertical Offset"})}

                    ${this._field("style.data_labels.font_size",{label:"Font size"})}
                `:""}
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
        `}_firstValue(){const e=(this._workingConfig.sources??[])[0]?.entity,t=Number(this.hass?.states?.[e]?.state);return Number.isFinite(t)?Math.round(t):0}_renderReferenceLines(){const e=Array.isArray(this._workingConfig.style?.thresholds)?this._workingConfig.style.thresholds:[],t=m(a=>this._updateConfig("style.thresholds",a.length?a:void 0),"setLines"),s=m((a,i)=>t(e.map((r,n)=>{if(n!==a)return r;const c={...r,...i};return Object.fromEntries(Object.entries(c).filter(([,d])=>d!==void 0&&d!==""&&d!==null))})),"patchLine");return o`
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
                `:e.map((a,i)=>o`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${"Value"} .required=${false} .value=${a.value}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${r=>s(i,{value:r.detail.value??0})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Label"} .required=${false} .value=${a.label??""}
                            .selector=${{text:{}}}
                            @value-changed=${r=>s(i,{label:r.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Width"} .required=${false} .value=${a.width}
                            .selector=${{number:{mode:"box",min:0,max:10,step:1}}}
                            @value-changed=${r=>s(i,{width:r.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Opacity"} .required=${false} .value=${a.opacity}
                            .selector=${{number:{mode:"box",min:0,max:1,step:.1}}}
                            @value-changed=${r=>s(i,{opacity:r.detail.value})}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Dashed"} .value=${a.dash??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${r=>s(i,{dash:r.detail.value||void 0})}>
                            </ha-selector>
                            <ha-icon-button .label=${"Remove line"}
                                @click=${()=>t(e.filter((r,n)=>n!==i))}>
                                <ha-icon icon="mdi:delete"></ha-icon>
                            </ha-icon-button>
                        </div>
                        <div class="axis-colour">
                            <label class="field-label">Line colour</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${a.color??""}
                                .showPreview=${false}
                                @value-changed=${r=>s(i,{color:r.detail.value})}>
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
                    <lcards-color-picker
                        .hass=${this.hass}
                        .value=${this._getNestedValue("style.theme.monochrome.color")||""}
                        @value-changed=${t=>this._setNestedValue("style.theme.monochrome.color",t.detail.value)}>
                    </lcards-color-picker>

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

                ${_e({header:"Animation presets",body:o`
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
                                <div class="preview-mount" ${Ye(this._previewRef)}></div>

                                ${this._previewEmpty?o`
                                    <div class="preview-state">
                                        <ha-icon icon="mdi:chart-line-variant"></ha-icon>
                                        <div class="preview-state-title">${this._seriesShort()>1?`Add ${this._seriesShort()} more series`:"Add a series"}</div>
                                        <div>${this._seriesShort()>0?`This chart type needs ${this._minSeries()} or more${this._workingConfig.chart_type==="scatter3D"?": one each for x, y and z":""}.`:"Add at least one series to see the chart preview."}</div>
                                    </div>
                                `:""}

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
                        <ha-button appearance="plain" @click=${()=>window.open(z(this._tabDocs()),"_blank","noopener")}>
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
        `}};m(ge,"LCARdSChartStudioDialog");let he=ge;customElements.get("lcards-chart-studio-dialog")||customElements.define("lcards-chart-studio-dialog",he);const fe=class fe2 extends We{constructor(){super(),this.cardType="chart",this._openedConfigSeen=false,this._upgradeNotes=[],this._studio=null}updated(e){super.updated(e),e.has("hass")&&this._studio&&(this._studio.hass=this.hass)}setConfig(e){const{config:t,changed:s,notes:a}=J(e),i=!this._openedConfigSeen;this._openedConfigSeen=true,super.setConfig(t),i&&s&&(this._upgradeNotes=a,O.info("[LCARdSChartEditor] Upgraded legacy chart config",a),this.updateComplete.then(()=>de(this,"config-changed",{config:this.config})))}_getTabDefinitions(){return[{label:"Configuration",content:m(()=>this._renderConfigurationTab(),"content")},...this._getUtilityTabs()]}_renderConfigurationTab(){return o`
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
        `}async _openChartStudio(){O.debug("[ChartEditor] Opening Chart Configuration Studio");const e=document.createElement("lcards-chart-studio-dialog");e.hass=this.hass,e.config=JSON.parse(JSON.stringify(this.config||{})),this._studio=e,e.addEventListener("config-changed",t=>{this.config=t.detail.config,this._isUpdatingYaml=true,this._yamlValue=Xe(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false}),de(this,"config-changed",{config:this.config}),this.requestUpdate()}),He(e,()=>{e.remove(),this._studio===e&&(this._studio=null)}),je(e,this)}};m(fe,"LCARdSChartEditor");let ue=fe;customElements.get("lcards-chart-editor")||customElements.define("lcards-chart-editor",ue);export{ue as LCARdSChartEditor};
//# sourceMappingURL=lcards-chart-editor-DpolNy12.js.map
