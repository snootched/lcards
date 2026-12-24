var Me=Object.defineProperty;var y=(B,e)=>Me(B,"name",{value:e,configurable:true});import{V as Fe,i as Ee,g as Be,K as ee,M as le,N as ze,O as de,P as qe,b as l,U as Oe,Q as Ue,A as O,w as Ie,R as He,l as L,W as se,Y as je,Z as U,_ as j,$ as Ve,a0 as Ge,a as Ye,s as We,a1 as Xe,o as Je,m as Ke}from"./lcards-main-DlEgyQTM.js";import{f as ce,b as Ze,s as Qe,L as M,n as et,a as tt}from"./LCARdSBaseEditor-BFBYOIyU.js";import{c as at}from"./lcards-yaml-editor-DxmZsmKz.js";import{e as Pe,m as st,r as Se}from"./lcards-message-qHHlyaYF.js";import"./lcards-form-section-BoHXQgXq.js";import{r as rt}from"./target-filter-Cr_E7AgM.js";import"./lcards-color-picker-CXH_Pk-k.js";import"./lcards-color-section-v2-DWsy6TYj.js";import{H as it}from"./sankey-RJ5FtJJf.js";import"./lcards-color-list-C7ttGYJc.js";const T=Fe,I=["line","area","bar","column","scatter"],S=[...I,"rangeArea","candlestick","boxPlot"],K=[...I,"rangeArea"],X=[...I,"rangeArea"],H=["pie","donut","polarArea"],te=["bar3D","surface","scatter3D"],G=[...S,"heatmap",...H,"radialBar","radar","gauge","polarBar","themeRiver","bar3D"],Te=[...S,"heatmap",...H,"treemap","sankey","sunburst"],ot=[...S,"rangeBar","heatmap","radar","calendar","gauge","barRace","polarBar","themeRiver",...te],V=[...I,"rangeArea",...H,"radar"],nt=[...I,"rangeArea","boxPlot","rangeBar",...H,"radar","sankey","barRace","polarBar","themeRiver",...te],re=["line","area","column","scatter","rangeArea","candlestick","boxPlot"],lt=["line","area","column","scatter","rangeArea","rangeBar","candlestick","boxPlot"],dt=["line","area","column","scatter","rangeArea","candlestick","boxPlot","rangeBar","heatmap"],Y=new Set(["pie","donut","polarArea","radialBar","radar","treemap","gauge","barRace","sunburst","sankey"]),Ne=[...Y],ct=new Set(["pie","donut","polarArea","radialBar","radar","treemap","calendar","sankey","gauge","barRace","sunburst","themeRiver","surface","scatter3D"]),R=y((B,e)=>B.filter(t=>!e.includes(t)),"except"),ht={graph_span:T,"span.start":T,"span.end":T,"span.offset":T,sync_group:R(T,Ne),yaxis:S,state_bands:lt,"style.colors.series":R(T,["treemap"]),"style.colors.stroke":[...R(S,["candlestick"]),...H,"radar"],"style.colors.fill":[...R(S,["candlestick","boxPlot"]),"radar"],"style.colors.background":T,"style.colors.foreground":T,"style.colors.grid":R(T,[...H,"radialBar","treemap","sankey","sunburst"]),"style.colors.marker.fill":X,"style.colors.marker.stroke":X,"style.colors.axis.x":ot,"style.colors.axis.y":[...S,"rangeBar","heatmap"],"style.colors.axis.border":S,"style.colors.axis.ticks":S,"style.colors.legend.default":G,"style.colors.legend.items":G,"style.colors.data_labels":[...S,...H],"style.colors.candlestick.up":["candlestick"],"style.colors.candlestick.down":["candlestick"],"style.stroke.width":[...R(S,["candlestick"]),"rangeBar",...H,"radar"],"style.stroke.curve":K,"style.stroke.dash_array":K,"style.fill.type":V,"style.fill.opacity":nt,"style.fill.image":V,"style.fill.gradient.type":V,"style.fill.gradient.shade":V,"style.fill.gradient.shade_intensity":V,"style.fill.gradient.opacity_from":V,"style.fill.gradient.opacity_to":V,"style.bar.border_radius":["bar","column","barRace"],"style.markers.size":[...X,"radar","scatter3D"],"style.markers.shape":[...X,"scatter3D"],"style.markers.stroke.width":X,"style.grid.show":[...S,"rangeBar","barRace","polarBar","themeRiver"],"style.grid.stroke_dash_array":[...S,"radar","barRace"],"style.grid.row_colors":R(S,["bar"]),"style.grid.column_colors":R(S,["bar"]),"style.xaxis.labels.show":[...S,"rangeBar","heatmap","radar","barRace"],"style.xaxis.labels.rotate":S,"style.xaxis.border.show":[...S,"rangeBar","heatmap"],"style.xaxis.ticks.show":[...S,"rangeBar"],"style.yaxis.labels.show":[...S,"rangeBar","heatmap","polarBar"],"style.yaxis.labels.width":[...S,"rangeBar","heatmap"],"style.yaxis.border.show":S,"style.yaxis.ticks.show":S,"style.yaxis.decimals":R(T,["rangeBar"]),"style.zero_line":re,"style.zero_line_color":re,"style.thresholds":re,"style.legend.show":[...G,"calendar"],"style.legend.position":G,"style.legend.align":G,"style.legend.font_size":G,"style.data_labels.show":Te,"style.data_labels.offset_y":S,"style.data_labels.font_size":[...Te,"rangeBar"],"style.display.tooltip.show":T,"style.display.tooltip.theme":T,"style.theme.mode":T,"style.theme.monochrome.enabled":R(T,["treemap"]),"style.theme.monochrome.color":R(T,["treemap"]),"style.theme.monochrome.shade_to":R(T,["treemap"]),"style.theme.monochrome.shade_intensity":R(T,["treemap"]),"style.animation.preset":T,"style.typography.font_family":T,"style.typography.font_size":T,"style.formatters.xaxis_label":[...S,"rangeBar","heatmap"],"style.formatters.yaxis_label":S,"style.formatters.tooltip":[...S,"rangeBar"],"style.display.toolbar":[...S,"rangeBar","heatmap"],"style.display.zoom_slider":dt,"style.renderer":T,"style.echarts_options":T,"style.box_plot.color":["boxPlot"],"style.gauge.percent":["radialBar"],"style.gauge.start_angle":["radialBar","gauge"],"style.gauge.end_angle":["radialBar","gauge"],"style.gauge.total":["radialBar"],"style.gauge.hollow":["radialBar"],"style.gauge.min":["gauge"],"style.gauge.max":["gauge"],"style.timeline.group_rows":["rangeBar"],"style.timeline.show_labels":["rangeBar"],"style.radar.min":["radar"],"style.radar.max":["radar"],"style.sunburst.levels":["sunburst"],"style.sankey.boxes":["sankey"],"style.sankey.levels":["sankey"],"style.sankey.untracked":["sankey"],"style.sankey.untracked_name":["sankey"],"style.sankey.total_name":["sankey"],"style.bar_race.max_items":["barRace"],"style.grid3d.rotate":te,"style.grid3d.rows":["bar3D","surface"],"style.surface.wireframe":["surface"]},ut={name:T,unit:R(T,["rangeBar"]),float_precision:R(T,["rangeBar","polarBar","sunburst","themeRiver"]),group_by:R(T,["rangeBar",...Ne]),type:I,curve:K,stroke_width:[...K,"boxPlot"],stroke_dash:K,color:R(T,["radar"]),opacity:[...I,"rangeArea","boxPlot",...H,"polarBar",...te],yaxis_id:S,stack:I,marks:I,part_of:["sankey"],feeds:["sankey"],path:["sunburst"],states:["rangeBar"],min_duration:["rangeBar"],echarts_options:T};function pt(B,e){const t=ht[B];return!t||t.includes(e??"line")}y(pt,"optionApplies");function gt(B,e,t=0){const s=e??"line";if(B==="echarts_options"&&ct.has(s)&&t>0)return false;const a=ut[B];return!a||a.includes(s)}y(gt,"sourceOptionApplies");function ie(B,e){var a,r,o,i,d,n,h;const t=(e==null?void 0:e.chart_type)??"line",s=(((a=e==null?void 0:e.sources)==null?void 0:a.length)??0)>1;switch(B){case"style.legend.show":return["pie","donut","polarArea","themeRiver","calendar"].includes(t)?true:["radialBar","gauge","polarBar","bar3D","line","area","bar","column","scatter","rangeArea","candlestick","boxPlot"].includes(t)?s:false;case"style.data_labels.show":return["treemap","sankey","sunburst"].includes(t);case"style.data_labels.font_size":{const c=Number(((o=(r=e==null?void 0:e.style)==null?void 0:r.typography)==null?void 0:o.font_size)??12);return["heatmap","rangeBar"].includes(t)?c-2:c}case"style.fill.opacity":return{rangeArea:.35,radar:.35,polarArea:.8,polarBar:.9,themeRiver:.85,sankey:.45,barRace:1,rangeBar:1,bar3D:1,surface:1,scatter3D:1}[t]??.7;case"style.stroke.width":return{rangeArea:1,rangeBar:0}[t]??2;case"style.stroke.curve":return t==="rangeArea"?"straight":"smooth";case"style.xaxis.labels.show":return t!=="barRace";case"style.markers.size":return["scatter","scatter3D"].includes(t)?6:0;case"style.markers.stroke.width":return t==="scatter"?0:2;case"style.legend.font_size":return Number(((d=(i=e==null?void 0:e.style)==null?void 0:i.typography)==null?void 0:d.font_size)??12)+2;case"style.gauge.hollow":return 65;case"style.display.tooltip.theme":return((h=(n=e==null?void 0:e.style)==null?void 0:n.theme)==null?void 0:h.mode)==="light"?"light":"dark";default:return}}y(ie,"optionDefault");const Z="(Top level)",Ae=[{value:"history",label:"Entity history"},{value:"statistics",label:"Entity long-term statistics"},{value:"datasource",label:"Data source"}],ft=["mean","min","max","sum","state","change"],mt={mean:"Average (mean)",min:"Lowest (min)",max:"Highest (max)",sum:"Total meter reading (sum)",state:"Meter state (state)",change:"Change in the period (change)"},yt=[{value:"5minute",label:"5 minutes"},{value:"hour",label:"Hour"},{value:"day",label:"Day"},{value:"week",label:"Week"},{value:"month",label:"Month"}],bt=[{value:"",label:"(No grouping)"},{value:"avg",label:"Average"},{value:"min",label:"Minimum"},{value:"max",label:"Maximum"},{value:"first",label:"First"},{value:"last",label:"Last"},{value:"sum",label:"Sum"},{value:"median",label:"Median"},{value:"delta",label:"Delta (last minus first)"},{value:"diff",label:"Difference from previous bucket"},{value:"minmax",label:"Min/max band (range area)"},{value:"box",label:"Box plot values"},{value:"ohlc",label:"Open/high/low/close (candlestick)"}],_t=[{value:"last",label:"Repeat last value"},{value:"null",label:"Leave a gap"},{value:"zero",label:"Zero"}],vt=[{value:"",label:"(Same as chart type)"},{value:"line",label:"Line"},{value:"area",label:"Area"},{value:"column",label:"Column"},{value:"scatter",label:"Scatter"}],$t=[{value:"min",label:"Lowest"},{value:"max",label:"Highest"},{value:"average",label:"Average"},{value:"last",label:"Latest"}],wt=[{value:"",label:"(Chart default)"},{value:"smooth",label:"Smooth"},{value:"straight",label:"Straight"},{value:"stepline",label:"Step"},{value:"monotoneCubic",label:"Monotone"}],oe={minmax:"rangeArea",box:"boxPlot",ohlc:"candlestick"},Q=new Set(["line","area","bar","column","scatter"]);function Re(B){const e=y((t,s="1h",a="null")=>({group_by:{func:t,duration:s,fill:a}}),"group");switch(B){case"candlestick":return e("ohlc");case"boxPlot":return e("box");case"rangeArea":return e("minmax");case"heatmap":case"column":case"bar":return e("avg","1h","last");case"themeRiver":return e("avg","30min","last");case"calendar":return{statistics:{type:"mean",period:"day"}};default:return{}}}y(Re,"seriesPreset");const De=["entity","attribute","statistics","datasource","buffer"],kt=["target","filter","sort","max_items"],J=y(B=>B.datasource!==void 0?"datasource":B.statistics?"statistics":"history","kindOf"),xt=y(B=>Object.fromEntries(Object.entries(B).filter(([,e])=>e!=null&&e!==""&&!(typeof e=="object"&&!Array.isArray(e)&&Object.keys(e).length===0))),"prune"),ge=class ge2 extends Ee{static get properties(){return{hass:{type:Object},config:{type:Object},chartIcon:{type:String},short:{type:Number},_expanded:{type:Number,state:true}}}static get styles(){return[Pe,Be`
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
    `]}constructor(){super(),this.hass=null,this.config={},this.chartIcon="",this.short=0,this._expanded=0,this._sankeyRoles=new Map,this._dragFrom=null,this._dragOver=null,this._ringDrafts=new Map,this._bandDrafts=new Map,this._bandOther=new Map}get _sources(){const{config:e}=ee(this.config??{});return Array.isArray(e.sources)?e.sources:[]}_commit(e){ce(this,"config-changed",{config:{...this.config,sources:e}})}_patch(e,t){const s=this._sources.map((a,r)=>{if(r!==e)return a;const o=xt({...a,...t});return o.datasource===void 0&&!o.target&&o.entity===void 0&&(o.entity=""),o});this._commit(s)}_add(){var t;const e=[...this._sources,{entity:"",...Re((t=this.config)==null?void 0:t.chart_type)}];this._expanded=e.length-1,this._commit(e)}_remove(e){this._commit(this._sources.filter((t,s)=>s!==e))}_move(e,t){this._moveTo(e,e+t)}_moveTo(e,t){const s=[...this._sources];if(e===t||t<0||t>=s.length||e<0||e>=s.length)return;const[a]=s.splice(e,1);s.splice(t,0,a),this._bandDrafts.clear(),this._ringDrafts.clear(),this._sankeyRoles.clear(),this._expanded=t,this._commit(s)}_setKind(e,t){var n,h;const s=this._sources[e];if(J(s)===t)return;const a=t==="datasource"?[...De,...kt]:De,r=Object.fromEntries(Object.entries(s).filter(([c])=>!a.includes(c))),o=s.target&&t!=="datasource"?{}:{entity:s.entity??""};t==="statistics"&&((n=this.config)==null?void 0:n.chart_type)==="rangeArea"&&delete r.group_by;const i=t==="datasource"?{datasource:"",...r}:t==="statistics"?{...o,statistics:{type:"mean",period:((h=this.config)==null?void 0:h.chart_type)==="calendar"?"day":"hour"},...r}:{...o,...r},d=this._sources.map((c,g)=>g===e?i:c);this._commit(d)}_dataSourceNames(){var s,a,r,o,i,d;const e=Object.keys(((s=this.config)==null?void 0:s.data_sources)??{}),t=[...((d=(i=(o=(r=(a=window.lcards)==null?void 0:a.core)==null?void 0:r.dataSourceManager)==null?void 0:o.sources)==null?void 0:i.keys)==null?void 0:d.call(i))??[]];return[...new Set([...e,...t])].sort()}_bufferNames(e){var a,r,o,i,d,n,h,c,g,f;const t=(o=(r=(a=this.config)==null?void 0:a.data_sources)==null?void 0:r[e])==null?void 0:o.processing;if(t)return Object.keys(t);const s=(h=(n=(d=(i=window.lcards)==null?void 0:i.core)==null?void 0:d.dataSourceManager)==null?void 0:n.getSource)==null?void 0:h.call(n,e);return[...((f=(g=(c=s==null?void 0:s.processorManager)==null?void 0:c.processors)==null?void 0:g.keys)==null?void 0:f.call(g))??[]]}_warnings(e){var o,i,d,n,h,c;const t=[],s=J(e)==="history"&&le(e.entity,e.attribute);if(s&&t.push(`${s}.`),e.entity&&J(e)==="history"&&((o=this.config)==null?void 0:o.chart_type)!=="rangeBar"){const g=(d=(i=this.hass)==null?void 0:i.states)==null?void 0:d[e.entity],f=e.attribute?(n=g==null?void 0:g.attributes)==null?void 0:n[e.attribute]:g==null?void 0:g.state;g&&f!==void 0&&ze(f)===null&&!["unavailable","unknown"].includes(String(f))&&t.push(`The current value "${f}" isn't numeric, so it won't plot. Pick a numeric attribute, or use a data source with enum_mapping.`)}const[a]=de({chart_type:(h=this.config)==null?void 0:h.chart_type,sources:[e]}),r=a&&qe(a,((c=this.config)==null?void 0:c.chart_type)||"line");return r&&t.push(`${r}.`),t}_select(e,t,s,a,r={},o=""){return l`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .helper=${o}
        .value=${t??""}
        .selector=${{select:{mode:"dropdown",options:s,...r}}}
        @value-changed=${i=>a(i.detail.value)}>
      </ha-selector>
    `}_textHelp(e,t,s,a,r){return l`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .helper=${r}
        .value=${t??""}
        .selector=${{text:a?{placeholder:a}:{}}}
        @value-changed=${o=>s(o.detail.value||void 0)}>
      </ha-selector>
    `}_text(e,t,s,a=""){return l`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .value=${t??""}
        .selector=${{text:a?{placeholder:a}:{}}}
        @value-changed=${r=>s(r.detail.value||void 0)}>
      </ha-selector>
    `}_number(e,t,s,{min:a=0,max:r=20,step:o=1}={}){return l`
      <ha-selector .required=${false}
        .hass=${this.hass}
        .label=${e}
        .value=${t}
        .selector=${{number:{min:a,max:r,step:o,mode:"box"}}}
        @value-changed=${i=>s(i.detail.value===""||i.detail.value===null?void 0:Number(i.detail.value))}>
      </ha-selector>
    `}_renderSource(e,t){var r,o;const s=J(e);if(s==="datasource"){const i=this._dataSourceNames(),d=e.datasource?this._bufferNames(e.datasource):[];return l`
        ${this._select("Data source",e.datasource,i.map(n=>({value:n,label:n})),n=>this._patch(t,{datasource:n,buffer:void 0}),{custom_value:true})}
        ${this._select("Buffer",e.buffer??"",[{value:"",label:"(Raw values)"},...d.map(n=>({value:n,label:n}))],n=>this._patch(t,{buffer:n||void 0}))}
      `}const a=!!e.target;return l`
      <div class="full">
        ${this._select("Entities",a?"target":"one",[{value:"one",label:"One entity"},{value:"target",label:"Every entity of a label, area or device"}],i=>this._patch(t,i==="target"?{target:e.target??{label_id:[]},entity:void 0,attribute:void 0,name:void 0,color:typeof e.color=="object"?e.color:void 0}:{target:void 0,filter:void 0,sort:void 0,max_items:void 0,entity:""}))}
      </div>
      ${a?l`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${"Label, area or device"}
          .helper=${"One series per entity, named by it and coloured from the palette"}
          .value=${e.target}
          .selector=${{target:{}}}
          @value-changed=${i=>this._patch(t,{target:i.detail.value&&Object.keys(i.detail.value).length?i.detail.value:{label_id:[]}})}>
        </ha-selector>
        ${rt({hass:this.hass,target:e.target,filter:e.filter,what:"series",onChange:y(i=>this._patch(t,{filter:i}),"onChange")})}
        ${this._select("Order",e.sort??"name",[{value:"name",label:"By name"},{value:"state",label:"By current value"},{value:"none",label:"As Home Assistant lists them"}],i=>this._patch(t,{sort:i==="name"?void 0:i}))}
        ${this._number("Most entities",e.max_items,i=>this._patch(t,{max_items:i&&i>0?i:void 0}),{min:1,max:50})}
      `:l`
      <ha-selector
        class=${s==="statistics"?"":"full"}
        .hass=${this.hass}
        .label=${"Entity"}
        .value=${e.entity??""}
        .required=${true}
        .selector=${{entity:{}}}
        @value-changed=${i=>this._patch(t,{entity:i.detail.value,attribute:void 0})}>
      </ha-selector>`}
      ${s==="statistics"?l`
        ${this._select("Statistic",((r=e.statistics)==null?void 0:r.type)??"mean",ft.map(i=>({value:i,label:mt[i]??i})),i=>this._patch(t,{statistics:{...e.statistics,type:i}}))}
        ${this._select("Period",((o=e.statistics)==null?void 0:o.period)??"hour",yt,i=>this._patch(t,{statistics:{...e.statistics,period:i}}))}
      `:l`
        <ha-selector .required=${false}
          class="full"
          .hass=${this.hass}
          .label=${"Attribute (optional)"}
          .value=${e.attribute??""}
          .selector=${a?{text:{}}:{attribute:{entity_id:e.entity,hide_attributes:Oe[String(e.entity??"").split(".")[0]]??[]}}}
          @value-changed=${i=>this._patch(t,{attribute:i.detail.value||void 0})}>
        </ha-selector>
      `}
    `}_knownStates(e){var r,o,i;if(!e)return[];const t=e.split(".")[0],s=((i=(o=(r=this.hass)==null?void 0:r.states)==null?void 0:o[e])==null?void 0:i.attributes)??{};return[...Ue[t]??s.options??s.hvac_modes??[]]}_renderTimelineFields(e,t){const s=this._knownStates(e.entity),a=["active","inactive","unavailable",...s].map(o=>({value:o,label:o})),r={hass:this.hass,config:{entity:e.entity},_getConfigValue:y(()=>e.color,"_getConfigValue"),_setConfigValue:y((o,i)=>this._patch(t,{color:i&&(typeof i!="object"||Object.keys(i).length)?i:void 0}),"_setConfigValue")};return l`
      <lcards-form-section header="Timeline" icon="mdi:chart-timeline" nested outlined>
        <div class="grid">
          ${e.target?O:this._text("Name",e.name,o=>this._patch(t,{name:o}))}
          ${this._text("Shortest state",e.min_duration,o=>this._patch(t,{min_duration:o}),"e.g. 30s")}
          <ha-selector .required=${false}
            class="full"
            .hass=${this.hass}
            .label=${"States to draw (default: all)"}
            .value=${e.states??[]}
            .selector=${{select:{multiple:true,custom_value:true,mode:"dropdown",options:a}}}
            @value-changed=${o=>{var i;return this._patch(t,{states:(i=o.detail.value)!=null&&i.length?o.detail.value:void 0})}}>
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
    `}_renderColour(e,t,s){var n;const a=e.color&&typeof e.color=="object"?e.color:null,r=s&&(!!a||this._bandDrafts.has(t)),o=y((h,c,g,f=true)=>l`
      <label class="field-label">${h}</label>
      <lcards-color-picker .hass=${this.hass} .value=${c??""} .showPreview=${f}
        @value-changed=${p=>g(p.detail.value||void 0)}>
      </lcards-color-picker>`,"picker");if(!s)return a?l`<div class="full"><lcards-message type="info">This series has colours by value, which this chart type doesn't use: picking a colour here replaces them.</lcards-message>${o("Colour","",h=>this._patch(t,{color:h}))}</div>`:l`<div class="full">${o("Colour",e.color,h=>this._patch(t,{color:h}))}</div>`;const i=this._bandRows(t,a),d=y(h=>{this._bandDrafts.set(t,h),this.requestUpdate();const c={};for(const f of h){const p=Number(f.a),v=Number(f.b);!f.color||!Number.isFinite(p)||f.a===""||f.a===void 0||(f.op==="between"?Number.isFinite(v)&&f.b!==""&&f.b!==void 0&&(c[`between:${p}:${v}`]=f.color):c[`${f.op}:${p}`]=f.color)}const g=(a==null?void 0:a.default)??this._bandOther.get(t);g&&(c.default=g),this._patch(t,{color:Object.keys(c).length?c:void 0})},"commit");return l`
      <div class="full">
        ${this._select("Colour",r?"value":"one",[{value:"one",label:"One colour"},{value:"value",label:"By value (bands)"}],h=>{h&&(h==="value"&&!r?(this._bandDrafts.set(t,[{op:"below",a:"",color:""}]),this._patch(t,{color:void 0})):h==="one"&&r&&(this._bandDrafts.delete(t),this._patch(t,{color:void 0})))})}
        ${r?l`
          <p class="hint">${((n=this.config)==null?void 0:n.chart_type)==="gauge"?"Each band colours its part of the dial.":"The line takes the colour of the band its value is in."}</p>
          ${i.map((h,c)=>l`
            <div class="band-row list-item">
              <ha-selector .required=${true} .hass=${this.hass} .label=${"When"} .value=${h.op}
                .selector=${{select:{mode:"dropdown",options:[{value:"below",label:"Below"},{value:"above",label:"Above"},{value:"between",label:"Between"}]}}}
                @value-changed=${g=>{const f=g.detail.value;f&&d(i.map((p,v)=>v===c?{...p,op:f}:p))}}>
              </ha-selector>
              ${this._number(h.op==="between"?"From":"Value",h.a===""?void 0:h.a,g=>d(i.map((f,p)=>p===c?{...f,a:g??""}:f)),{min:-1e9,max:1e9,step:"any"})}
              ${h.op==="between"?this._number("To",h.b===""?void 0:h.b,g=>d(i.map((f,p)=>p===c?{...f,b:g??""}:f)),{min:-1e9,max:1e9,step:"any"}):l`<span></span>`}
              <ha-icon-button .label=${"Remove band"} @click=${()=>d(i.filter((g,f)=>f!==c))}>
                <ha-icon icon="mdi:delete"></ha-icon>
              </ha-icon-button>
              <div class="band-colour">${o("Band colour",h.color,g=>d(i.map((f,p)=>p===c?{...f,color:g??""}:f)),false)}</div>
            </div>
          `)}
          <ha-button appearance="outlined" @click=${()=>d([...i,{op:"above",a:"",color:""}])}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
            Add band
          </ha-button>
          <div class="band-other">${o("Other values",a==null?void 0:a.default,h=>{this._bandOther.set(t,h);const c={...a??{}};h?c.default=h:delete c.default,this._patch(t,{color:Object.keys(c).length?c:void 0})})}</div>
        `:o("Colour",typeof e.color=="string"?e.color:"",h=>this._patch(t,{color:h}))}
      </div>
    `}_bandRows(e,t){const s=Object.entries(t??{}).filter(([r])=>r!=="default").map(([r,o])=>{const[i,d,n]=r.split(":");return{op:i==="at_least"?"above":i==="at_most"?"below":i.startsWith("between")?"between":i,a:Number(d),b:n!==void 0?Number(n):"",color:String(o)}}),a=this._bandDrafts.get(e);if(a){const r=a.filter(o=>o.color&&o.a!==""&&(o.op!=="between"||o.b!==""));if(JSON.stringify(r.map(o=>[o.op,Number(o.a),o.op==="between"?Number(o.b):"",o.color]))===JSON.stringify(s.map(o=>[o.op,o.a,o.op==="between"?o.b:"",o.color])))return a}return s.length?s:[{op:"below",a:"",color:""}]}_renderRings(e,t){const s=Array.isArray(e.path)?e.path.map(String):[],a=this._ringDrafts.get(t),r=a&&a.filter(Boolean).join("|")===s.join("|")?a:s.length?s:[""],o=y(d=>{this._ringDrafts.set(t,d);const n=d.map(h=>String(h??"").trim()).filter(Boolean);this._patch(t,{path:n.length?n:void 0}),this.requestUpdate()},"commit"),i=y(d=>[...new Set(this._sources.filter((n,h)=>h!==t).map(n=>Array.isArray(n.path)?n.path[d]:void 0).filter(Boolean).map(String))],"usedAt");return l`
      <lcards-form-section header="Rings" icon="mdi:chart-donut-variant" nested outlined ?expanded=${true}
        description="The rings this series sits in, from the middle out (Ground, then Kitchen). None: its floor and area in Home Assistant">
        ${r.map((d,n)=>l`
          <div class="band-row list-item">
            <div class="ring-field">
              <ha-selector .required=${false} .hass=${this.hass}
                .label=${n===0?"Middle ring":`Ring ${n+1}`}
                .helper=${"Pick a name another series uses, or type one and press Enter"}
                .selector=${{select:{mode:"dropdown",custom_value:true,options:[...new Set([...i(n),...d?[d]:[]])].map(h=>({value:h,label:h}))}}}
                .value=${d??""}
                @value-changed=${h=>o(r.map((c,g)=>g===n?String(h.detail.value??"").trim():c))}>
              </ha-selector>
            </div>
            <ha-icon-button .label=${"Remove ring"} @click=${()=>o(r.filter((h,c)=>c!==n))}>
              <ha-icon icon="mdi:delete"></ha-icon>
            </ha-icon-button>
          </div>
        `)}
        <ha-button appearance="outlined" @click=${()=>o([...r,""])}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add ring
        </ha-button>
      </lcards-form-section>
    `}_kinds(e){return Y.has(e)?Ae.map(t=>t.value==="history"?{...t,label:"Entity (current value)"}:t):Ae}_displayName(e){var s,a,r;if(e.name)return String(e.name).trim();const t=e.entity?(a=(s=this.hass)==null?void 0:s.states)==null?void 0:a[e.entity]:void 0;return String(((r=t==null?void 0:t.attributes)==null?void 0:r.friendly_name)??e.entity??e.datasource??"").trim()}_sankeyBoxes(){var a,r,o;const e=new Map,t=[],s=y(i=>{i&&!t.includes(i)&&t.push(i)},"add");for(const i of this._sources){const d=this._displayName(i);s(d),i.part_of&&(s(String(i.part_of).trim()),e.set(d,String(i.part_of).trim())),i.feeds&&s(String(i.feeds).trim())}for(const i of((o=(r=(a=this.config)==null?void 0:a.style)==null?void 0:r.sankey)==null?void 0:o.boxes)??[])s(String((i==null?void 0:i.name)??"").trim()),i!=null&&i.part_of&&(s(String(i.part_of).trim()),e.set(String(i.name).trim(),String(i.part_of).trim()));return{names:t,parentOf:e}}_areaNames(){var a,r,o,i,d,n;const e=this.hass,t=(e==null?void 0:e.areas)??{},s=new Set;for(const h of this._sources){const c=h.entity?(a=e==null?void 0:e.entities)==null?void 0:a[h.entity]:null,g=(c==null?void 0:c.area_id)??(c!=null&&c.device_id?(o=(r=e==null?void 0:e.devices)==null?void 0:r[c.device_id])==null?void 0:o.area_id:null);g&&((i=t[g])!=null&&i.name)&&s.add(t[g].name);for(const f of[].concat(((d=h.target)==null?void 0:d.area_id)??[]))(n=t[f])!=null&&n.name&&s.add(t[f].name)}return[...s]}_renderFlowFields(e,t){var m,$;const s=this._displayName(e),a=e.feeds?"feeds":e.part_of?"part_of":this._sankeyRoles.get(t)??"part_of",{names:r,parentOf:o}=this._sankeyBoxes(),i=y(b=>{for(let x=b,C=0;x&&C<r.length+1;x=o.get(x)??"",C++)if(x===s)return true;return false},"inside"),d=y(b=>{for(let x=o.get(s),C=0;x&&C<r.length;x=o.get(x),C++)if(x===b)return true;return false},"above"),n=new Set(this._sources.filter(b=>b.feeds).map(b=>this._displayName(b))),h=(($=(m=this.config)==null?void 0:m.style)==null?void 0:$.sankey)??{},c=String(h.total_name??"").trim()||"Total",g=Array.isArray(h.levels)&&h.levels.includes("area")?this._areaNames():[],p=[...new Set([...r,...g])].filter(b=>b!==s&&b!==c&&(a==="part_of"?!i(b)&&!n.has(b):!d(b)&&!n.has(b))),v=String(e[a]??"").trim(),A=[...a==="part_of"?[{value:Z,label:Z}]:[],...a==="feeds"?[{value:c,label:`${c} (everything at the top)`}]:[],...p.map(b=>({value:b,label:b}))];return v&&!A.some(b=>b.value===v)&&A.push({value:v,label:v}),l`
      <lcards-form-section header="Flow" icon="mdi:source-branch" nested outlined ?expanded=${true}
        description="Each series is a box as big as its value. Put it in another box, or have it feed one.">
        <div class="grid">
          ${this._text("Box name",e.name,b=>this._patch(t,{name:b}),s||"From entity")}
          ${this._select("This series",a,[{value:"part_of",label:"Is part of a box (uses power)"},{value:"feeds",label:"Feeds a box (supplies power)"}],b=>{if(!b||b===a)return;this._sankeyRoles.set(t,b);const x=e[a];x?this._patch(t,b==="feeds"?{feeds:x,part_of:void 0}:{part_of:x,feeds:void 0}):this.requestUpdate()})}
          <div class="full">
            <ha-selector .required=${false}
              .hass=${this.hass}
              .label=${a==="part_of"?"Part of":"Feeds"}
              .helper=${a==="part_of"?"Pick a box, or type a new name (a room, a circuit) and press Enter: series in the same box are drawn side by side inside it":"Pick the box it supplies, or type a new name (the house) and press Enter: it is drawn on the left, flowing in"}
              .selector=${{select:{mode:"dropdown",custom_value:true,options:A}}}
              .value=${v||(a==="part_of"?Z:"")}
              @value-changed=${b=>{const x=String(b.detail.value??"").trim();this._patch(t,{[a]:x&&x!==Z?x:void 0})}}>
            </ha-selector>
          </div>
        </div>
      </lcards-form-section>
    `}_renderSeries(e,t,s){var b,x,C;const a=J(e),r=((b=this.config)==null?void 0:b.chart_type)??"line",o=r==="rangeBar";Y.has(r);const i=e.target?"Entities from Home Assistant":this._displayName(e),d=i||`Series ${t+1}`,n=((x=this._kinds(r).find(u=>u.value===a))==null?void 0:x.label)??"",h=[e.entity&&e.entity!==d?e.entity:"",n].filter(Boolean).join(" · "),c=Q.has(r)?e.type??r:r,g=!Q.has(r)||c==="line"||c==="area",f=!Q.has(r)||["area","column","bar"].includes(c),p=Q.has(r)&&(c==="line"||c==="area")||r==="gauge"&&t===0,v=bt.filter(u=>{var E;return!oe[u.value]||oe[u.value]===r||u.value===((E=e.group_by)==null?void 0:E.func)}),A=(((C=this.config)==null?void 0:C.yaxis)??[]).map(u=>u.id).filter(Boolean),m=e.group_by??{},$=y(u=>{var E;return gt(u,(E=this.config)==null?void 0:E.chart_type,t)},"on");return l`
      <lcards-form-section
        class="series"
        header=${d}
        secondary=${h}
        icon=${a==="datasource"?"mdi:database":a==="statistics"?"mdi:chart-box-outline":this.chartIcon||"mdi:chart-line"}
        ?expanded=${this._expanded===t}
        outlined>
        ${s>1?l`<span slot="header-icons" class="drag-handle" title="Drag to reorder"
          draggable="true"
          @click=${u=>u.stopPropagation()}
          @dragstart=${u=>{u.stopPropagation(),this._dragFrom=t,u.dataTransfer&&(u.dataTransfer.effectAllowed="move",u.dataTransfer.setData("text/plain",String(t))),this.requestUpdate()}}
          @dragend=${()=>{this._dragFrom=null,this._dragOver=null,this.requestUpdate()}}><ha-icon icon="mdi:drag"></ha-icon></span>`:O}
        <ha-icon-button slot="header-icons" .label=${"Move up"} ?disabled=${t===0}
          @click=${u=>{u.stopPropagation(),this._move(t,-1)}}>
          <ha-icon icon="mdi:arrow-up"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Move down"} ?disabled=${t===s-1}
          @click=${u=>{u.stopPropagation(),this._move(t,1)}}>
          <ha-icon icon="mdi:arrow-down"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Remove series"}
          @click=${u=>{u.stopPropagation(),this._remove(t)}}>
          <ha-icon icon="mdi:delete"></ha-icon>
        </ha-icon-button>

        ${this._warnings(e).map(u=>l`<lcards-message type="warning">${u}</lcards-message>`)}

        <div class="grid">
          <div class="full">
            ${this._select("Source",a,o?this._kinds(r).filter(u=>u.value==="history"||u.value===a):this._kinds(r),u=>this._setKind(t,u))}
          </div>
          ${this._renderSource(e,t)}
          ${e.target||$("part_of")||o?O:this._text("Name",e.name,u=>this._patch(t,{name:u}),i||"From entity")}
        </div>

        ${$("part_of")&&!e.target?this._renderFlowFields(e,t):O}
        ${$("path")&&!e.target?this._renderRings(e,t):O}

        ${o?this._renderTimelineFields(e,t):l`
        ${$("group_by")&&!(["rangeArea","calendar"].includes(r)&&a==="statistics")?l`<lcards-form-section header="Grouping" icon="mdi:group" nested outlined>
          <div class="grid">
            ${this._select("Group points by",m.func??"",v,u=>this._patch(t,{group_by:u?{duration:"1h",fill:oe[u]?"null":"last",...m,func:u}:void 0}))}
            ${m.func?l`
              ${this._textHelp("Bucket length",m.duration,u=>this._patch(t,{group_by:{...m,duration:u??"1h"}}),"1h","e.g. 15min, 1h, 1d")}
              ${this._select("Empty buckets",m.fill??"last",_t,u=>this._patch(t,{group_by:{...m,fill:u}}),{},"A bucket with no readings: repeat the value before it, leave a gap, or count it as 0")}
            `:O}
          </div>
        </lcards-form-section>`:O}

        <lcards-form-section header="Display" icon="mdi:palette" nested outlined>
          <div class="grid">
            ${$("unit")?this._text("Unit",e.unit,u=>this._patch(t,{unit:u}),"From entity"):O}
            ${$("type")?this._select("Series type",e.type??"",vt,u=>this._patch(t,{type:u||void 0})):O}
            ${!$("curve")||!g?O:this._select("Line",e.curve??"",wt,u=>this._patch(t,{curve:u||void 0}))}
            ${!$("stroke_width")||!g?O:this._number("Line width",e.stroke_width,u=>this._patch(t,{stroke_width:u}))}
            ${!$("stroke_dash")||!g?O:this._number("Dash length",e.stroke_dash,u=>this._patch(t,{stroke_dash:u}))}
            ${$("float_precision")?this._number("Decimals",e.float_precision,u=>this._patch(t,{float_precision:u}),{max:6}):O}
            ${!$("opacity")||!f?O:this._number("Fill opacity",e.opacity,u=>this._patch(t,{opacity:u}),{max:1,step:.1})}
            ${$("stack")?this._text("Stack",e.stack,u=>this._patch(t,{stack:u||void 0}),"Not stacked"):O}
            ${$("marks")?l`<ha-selector .required=${false}
              .hass=${this.hass}
              .label=${"Marks"}
              .helper=${"Label the lowest, highest and latest values, and draw the average (the first of tied points)"}
              .selector=${{select:{multiple:true,mode:"dropdown",options:$t}}}
              .value=${Array.isArray(e.marks)?e.marks:[]}
              @value-changed=${u=>{var E;return this._patch(t,{marks:(E=u.detail.value)!=null&&E.length?u.detail.value:void 0})}}>
            </ha-selector>`:O}
            ${A.length&&$("yaxis_id")?this._select("Y axis",e.yaxis_id??"",[{value:"",label:"(First axis)"},...A.map(u=>({value:u,label:u}))],u=>this._patch(t,{yaxis_id:u||void 0})):O}
            ${e.target||!$("color")?O:this._renderColour(e,t,p)}
          </div>
        </lcards-form-section>`}

        ${$("echarts_options")?l`<lcards-form-section header="Raw ECharts options" icon="mdi:code-braces" nested outlined
          description="Apache ECharts series options for this series alone, merged over what the card sets"
          ?expanded=${!!e.echarts_options}>
          <ha-yaml-editor
            .hass=${this.hass}
            .defaultValue=${e.echarts_options??{}}
            @value-changed=${u=>{if(u.detail.isValid===false)return;const E=u.detail.value;this._patch(t,{echarts_options:E&&typeof E=="object"&&Object.keys(E).length?E:void 0})}}>
          </ha-yaml-editor>
        </lcards-form-section>`:O}
      </lcards-form-section>
    `}render(){const e=this._sources;return l`
      <div class="header">
        <!-- the studio's Series section is the heading -->
        <span class="short">${this.short>0?this.short===1?"Add 1 more series":`Add ${this.short} more series`:""}</span>
        <ha-button @click=${this._add}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add series
        </ha-button>
      </div>
      ${e.length?e.map((t,s)=>l`
          <div class="series-slot ${this._dragOver===s&&this._dragFrom!==s?"drag-over":""} ${this._dragFrom===s?"dragging":""}"
            @dragover=${a=>{this._dragFrom!==null&&(a.preventDefault(),a.dataTransfer&&(a.dataTransfer.dropEffect="move"),this._dragOver!==s&&(this._dragOver=s,this.requestUpdate()))}}
            @drop=${a=>{if(this._dragFrom===null)return;a.preventDefault();const r=this._dragFrom;this._dragFrom=null,this._dragOver=null,this._moveTo(r,s)}}>
            ${this._renderSeries(t,s,e.length)}
          </div>`):l`<div class="empty">No series yet. Add one to plot an entity or a data source.</div>`}
    `}};y(ge,"LCARdSChartSeriesListEditor");let he=ge;customElements.get("lcards-chart-series-list-editor")||customElements.define("lcards-chart-series-list-editor",he);const Ct=new Set(["line","area","bar","column","scatter"]),St=new Set(["style.stroke.curve","style.stroke.dash_array"]),Tt=new Set(["style.markers.size","style.markers.shape","style.markers.stroke.width","style.colors.marker.fill","style.colors.marker.stroke"]),At=Ie`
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
    </svg>`,ne=new Set(["line","area","bar","column","scatter","rangeArea","candlestick","boxPlot"]),Dt=new Set(["bar3D","surface","scatter3D"]);function Et(B){return Xe(`/lcards/images/chart-types/${B}.webp`)}y(Et,"chartTypePicture");const fe=class fe2 extends Ee{static get properties(){return{hass:{type:Object},_initialConfig:{type:Object},_workingConfig:{type:Object,state:true},_activeTab:{type:String,state:true},_showDataSourceEditor:{type:Boolean,state:true},_previewEmpty:{type:Boolean,state:true},_previewError:{type:String,state:true}}}constructor(){super(),this.hass=null,this._initialConfig=null,this._workingConfig={},this._activeTab="data",this._previewRef=Ze(),this._previewCard=null,this._previewUpdateTimer=null,this._previewEmpty=false,this._bandModes=new Map,this._bandDrafts=new Map,this._previewError=null,this._showDataSourceEditor=false,this._chartSchema=He()}get config(){return this._workingConfig}set config(e){this._initialConfig===null&&(this._initialConfig=e),this._workingConfig=JSON.parse(JSON.stringify(e||{}))}get _dataSourceHost(){const e=this;return{get hass(){return e.hass},get config(){return e._workingConfig},set config(t){e._workingConfig=JSON.parse(JSON.stringify(t||{}))},get _cardGuid(){var t;return((t=e._workingConfig)==null?void 0:t.id)??"chart-studio"},requestUpdate:y(()=>{e.requestUpdate(),e._schedulePreviewUpdate()},"requestUpdate"),dispatchEvent:y(()=>(e.requestUpdate(),e._schedulePreviewUpdate(),true),"dispatchEvent")}}connectedCallback(){super.connectedCallback(),this._workingConfig=JSON.parse(JSON.stringify(this._initialConfig||{})),this._workingConfig.type||(this._workingConfig.type="custom:lcards-chart"),this._workingConfig.chart_type||(this._workingConfig.chart_type="line"),this._migrateColorConfig(),this._workingConfig=ee(this._workingConfig).config,L.debug("[ChartStudio] Opened with config:",this._workingConfig),this.updateComplete.then(()=>this._updatePreviewCard())}_migrateColorConfig(){var t;if(!((t=this._workingConfig.style)!=null&&t.colors))return;const e=this._workingConfig.style.colors;Array.isArray(e)&&(L.debug("[ChartStudio] Migrating old color format to style.colors.series"),this._workingConfig.style.colors={series:e})}_getSchemaForPath(e){return this._getSchemaByPath(e)}_getConfigValue(e){const t=e.split(".");let s=this._workingConfig;for(const a of t){if(s==null){s=void 0;break}s=s[a]}return s===void 0?e==="style.markers.size"&&this._hasScatter()?6:ie(e,this._workingConfig):s}_setConfigValue(e,t){this._updateConfig(e,t)}disconnectedCallback(){super.disconnectedCallback(),this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer)}updated(e){super.updated(e),e.has("hass")&&this._previewCard&&(this._previewCard.hass=this.hass)}static get styles(){return[Pe,Qe,st,Be`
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
            `]}_updateConfig(e,t){var o,i;e==="style.sankey.total_name"&&this._renameSankeyBox(String(((i=(o=this._workingConfig.style)==null?void 0:o.sankey)==null?void 0:i.total_name)??"").trim()||"Total",String(t??"").trim()||"Total");const s=e.split("."),a=s.pop();this._workingConfig={...this._workingConfig};let r=this._workingConfig;for(const d of s)(!r[d]||typeof r[d]!="object")&&(r[d]={}),r=r[d];t==null||t===""?delete r[a]:r[a]=t,L.debug(`[ChartStudio] Updated ${e} =`,t),this.requestUpdate(),this._schedulePreviewUpdate()}_renameSankeyBox(e,t){var o,i;if(!e||e===t)return;const s=y(d=>{if(!d||typeof d!="object")return d;const n={...d};return typeof n.feeds=="string"&&n.feeds.trim()===e&&(n.feeds=t),typeof n.part_of=="string"&&n.part_of.trim()===e&&(n.part_of=t),n},"swap"),a=this._workingConfig.sources,r=(i=(o=this._workingConfig.style)==null?void 0:o.sankey)==null?void 0:i.boxes;this._workingConfig={...this._workingConfig,...Array.isArray(a)&&{sources:a.map(s)},...Array.isArray(r)&&{style:{...this._workingConfig.style,sankey:{...this._workingConfig.style.sankey,boxes:r.map(s)}}}}}_schedulePreviewUpdate(){this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer),this._previewUpdateTimer=setTimeout(()=>{this._previewUpdateTimer=null,this._updatePreviewCard()},300)}_updatePreviewCard(){const e=this._previewRef.value;if(!e)return;e.replaceChildren(),this._previewCard=null;const t=this._seriesShort()>0?null:this._getPreviewConfig();if(this._previewEmpty=!t,this._previewError=null,!!t)try{const s=document.createElement("lcards-chart");s.setConfig(t),s.hass=this.hass,e.appendChild(s),this._previewCard=s}catch(s){L.error("[ChartStudio] Failed to update preview:",s),this._previewError=s.message||"Failed to render chart"}}_getPreviewConfig(){var e,t,s;if(!this._workingConfig)return null;try{const a=JSON.parse(JSON.stringify(this._workingConfig));return a.type||(a.type="custom:lcards-chart"),a.chart_type||(a.chart_type="line"),this._activeTab!=="effects"&&!((t=(e=a.style)==null?void 0:e.animation)!=null&&t.preset)&&(a.style={...a.style??{},animation:{...((s=a.style)==null?void 0:s.animation)??{},preset:"none"}}),this._hasValidDataConfig(a)?a:(L.debug("[ChartStudio] Skipping preview - config incomplete (no valid data sources)"),null)}catch(a){return L.error("[ChartStudio] Error preparing preview config:",a),null}}_hasValidDataConfig(e){return de(e).length>0||Array.isArray(e==null?void 0:e.sources)&&e.sources.some(se)}_handleMainTabChange(e){var s;const t=(s=e.target.activeTab)==null?void 0:s.getAttribute("value");t!=null&&(this._activeTab=t,L.debug("[ChartStudio] Switched to tab:",t),this.requestUpdate())}_handleSave(){L.debug("[ChartStudio] Saving config:",this._workingConfig),this._workingConfig.data_sources&&Object.keys(this._workingConfig.data_sources).length===0&&(delete this._workingConfig.data_sources,L.debug("[ChartStudio] Removed empty data_sources object")),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._workingConfig},bubbles:true,composed:true})),this._handleClose()}_handleCancel(){if(this._configHasChanges()){this._confirmAction("Discard unsaved changes?").then(e=>{e&&(L.debug("[ChartStudio] Cancelled - changes discarded"),this._handleClose())});return}L.debug("[ChartStudio] Cancelled"),this._handleClose()}_configHasChanges(){const e=JSON.stringify(this._initialConfig),t=JSON.stringify(this._workingConfig);return e!==t}_confirmAction(e){return je({title:"Discard changes?",message:e,confirmText:"Discard"})}_onDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._handleClose()}_handleClose(){this.dispatchEvent(new CustomEvent("closed",{bubbles:true,composed:true}))}_handleYamlConfig(e){const t=ee(e.detail.config).config;t.type||(t.type="custom:lcards-chart"),this._workingConfig=t,this.requestUpdate(),this._schedulePreviewUpdate()}_hasScatter(){const e=this._workingConfig||{};return e.chart_type==="scatter"||Array.isArray(e.sources)&&e.sources.some(t=>(t==null?void 0:t.type)==="scatter")}_legendShown(){return this._getConfigValue("style.legend.show")===true}_tabDocs(){switch(this._activeTab){case"data":return U.chartSeries;case"appearance":case"elements":case"theme":case"effects":return U.chartStyling;case"advanced":return U.chartRawOptions;default:return U.chart}}_renderTabNavigation(){const e=[{id:"data",icon:"mdi:database-arrow-right",label:"Data"},{id:"appearance",icon:"mdi:palette-advanced",label:"Appearance"},{id:"elements",icon:"mdi:widgets",label:"Elements"},{id:"theme",icon:"mdi:theme-light-dark",label:"Theme"},{id:"effects",icon:"mdi:shimmer",label:"Effects"},{id:"advanced",icon:"mdi:cog",label:"Advanced"},{id:"yaml",icon:"mdi:code-braces",label:"YAML"}];return l`
            <ha-tab-group @wa-tab-show=${this._handleMainTabChange}>
                ${e.map(t=>l`
                    <ha-tab-group-tab value="${t.id}" ?active=${this._activeTab===t.id}>
                        <ha-icon icon="${t.icon}"></ha-icon>
                        ${t.label}
                    </ha-tab-group-tab>
                `)}
            </ha-tab-group>
        `}_renderTabContent(){switch(this._activeTab){case"data":return this._renderDataTab();case"appearance":return this._renderAppearanceTab();case"elements":return this._renderElementsTab();case"theme":return this._renderThemeTab();case"effects":return this._renderEffectsTab();case"advanced":return this._renderAdvancedTab();case"yaml":return l`
                    <lcards-studio-yaml-tab
                        .hass=${this.hass}
                        .config=${this._workingConfig}
                        .schema=${this._chartSchema}
                        cardType="chart"
                        @yaml-config-changed=${this._handleYamlConfig}>
                    </lcards-studio-yaml-tab>
                `;default:return l`<p>Unknown tab: ${this._activeTab}</p>`}}_renderDataTab(){var e;return l`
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
                        .chartIcon=${((e=this._chartTypes().find(t=>t.value===(this._workingConfig.chart_type||"line")))==null?void 0:e.icon)??""}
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
        `}_minSeries(){var e;return((e=this._chartTypes().find(t=>{var s;return t.value===(((s=this._workingConfig)==null?void 0:s.chart_type)||"line")}))==null?void 0:e.minSeries)??1}_seriesShort(){if(!this._workingConfig)return 0;const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources.length:0;return Math.max(0,this._minSeries()-e)}_pickChartType(e){const t={minmax:"rangeArea",box:"boxPlot",ohlc:"candlestick"},s=Re(e).group_by,a=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],r=a.map(i=>{var n;if(!i||typeof i!="object"||i.statistics||i.datasource!==void 0)return i;const d=(n=i.group_by)==null?void 0:n.func;if(d&&t[d]&&t[d]!==e){const{group_by:h,...c}=i;return t[s==null?void 0:s.func]===e?{...c,group_by:s}:c}return!d&&s?{...i,group_by:s}:i});r.some((i,d)=>i!==a[d])&&this._updateConfig("sources",r);const o={bar3D:"7d",surface:"7d",polarBar:"7d",calendar:"90d"}[e];o&&!this._workingConfig.graph_span&&this._updateConfig("graph_span",o),this._setConfigValue("chart_type",e)}_chartTypes(){const e="Plots the latest value of each series, not its history: add one series per item (each entity becomes one";return[{value:"line",label:"Line",icon:"mdi:chart-line",minSeries:1,desc:"Trends over time",docs:"chartTypes",infoText:"Plots each series' history as a line. Works with any entity history, long-term statistics or data source. Best for temperature, power, or any value that changes over time."},{value:"area",label:"Area",icon:"mdi:chart-areaspline",minSeries:1,desc:"Filled lines over time",docs:"chartTypes",infoText:"Like Line, but fills the area below the curve. Good for showing volume or magnitude over time."},{value:"bar",label:"Bar",icon:"mdi:chart-bar",minSeries:1,desc:"Horizontal bars over time",docs:"chartTypes",infoText:"Horizontal bars, one per data point. Use Grouping on the series (for example Average per hour) to get one bar per time bucket."},{value:"column",label:"Column",icon:"mdi:chart-bar-stacked",minSeries:1,desc:"Upright bars over time",docs:"chartGrouping",infoText:"Vertical bars over time. Works best with Grouping on the series (for example Average per hour, or Delta per day for energy meters)."},{value:"scatter",label:"Scatter",icon:"mdi:chart-scatter-plot",minSeries:1,desc:"Readings as dots",docs:"chartTypes",infoText:"Plots individual readings as dots without connecting lines. Useful for spotting patterns and outliers. Tip: increase Marker Size in the Elements tab if the dots are too small."},{value:"heatmap",label:"Heatmap",icon:"mdi:grid",minSeries:1,desc:"A row of shaded cells per series",docs:"chartGallery",infoText:"Cells shaded by value: each series is one row, time runs across. Each row is shaded on its own scale, lowest to highest, written at its right end, so compare a row with itself, not with the others. New series are grouped by the hour for you (change it under Grouping)."},{value:"pie",label:"Pie",icon:"mdi:chart-pie",minSeries:2,desc:"Shares of a whole",docs:"chartGallery",infoText:`${e} slice, named by the series Name). Use two or more, for example power per room.`},{value:"donut",label:"Donut",icon:"mdi:chart-donut",minSeries:2,desc:"Shares, with a hole",docs:"chartGallery",infoText:`${e} slice). Like Pie with an open centre; use two or more series.`},{value:"radar",label:"Radar",icon:"mdi:radar",minSeries:3,desc:"Values on spokes",docs:"chartGallery",infoText:`${e} axis of the polygon, labelled by the series Name). Use three or more series that share a unit, for example the temperature of each room.`},{value:"radialBar",label:"Radial Bar",icon:"mdi:chart-arc",minSeries:1,desc:"A ring per series",docs:"chartTypeOptions",infoText:`${e} gauge arc). Values from 0 to 100 work best (battery %, humidity, CPU %).`},{value:"polarArea",label:"Polar Area",icon:"mdi:chart-donut-variant",minSeries:1,desc:"Equal wedges sized by value",docs:"chartGallery",infoText:`${e} equal-angle segment, sized by its value).`},{value:"treemap",label:"Treemap",icon:"mdi:view-grid",minSeries:1,desc:"Boxes sized by value",docs:"chartGallery",infoText:`${e} rectangle, its area sized by the value). Good for breakdowns like power or cost by room.`},{value:"rangeBar",label:"Timeline",icon:"mdi:chart-timeline",minSeries:1,desc:"States over time (range bars)",docs:"chartTimeline",needs:"entity history",infoText:"Each series is a row of bars, one bar for each stretch of time the entity held a state (on, heat, playing), coloured by state as Home Assistant's history does. Use entity series with their history (not statistics or data sources); in each series' Timeline section, States to draw picks some states only."},{value:"rangeArea",label:"Range Area",icon:"mdi:chart-bell-curve",minSeries:1,desc:"A low to high band",docs:"chartRangeCharts",infoText:"A shaded band from the low to the high value of each time bucket. New series are grouped into a Min/max band by the hour for you; with long-term statistics the band runs from each period's min to max."},{value:"candlestick",label:"Candlestick",icon:"mdi:finance",minSeries:1,desc:"Open, high, low, close",docs:"chartRangeCharts",infoText:"Open, high, low and close of each time bucket. New series are grouped by the hour for you (change the bucket under Grouping)."},{value:"boxPlot",label:"Box Plot",icon:"mdi:chart-box-outline",minSeries:1,desc:"The spread of values",docs:"chartRangeCharts",infoText:"Distribution per time bucket (min, quartiles, median, max). Each series is grouped into Box plot values per bucket (1h to start; 1d gives one box a day)."},{value:"calendar",label:"Calendar",icon:"mdi:calendar-month",minSeries:1,desc:"Days shaded by value",docs:"chartCalendar",infoText:"A grid of days, weeks across like a wall calendar, each shaded by its value. A new series uses daily long-term statistics, which go back months. If the calendar stays empty, the entity keeps no statistics: switch its Source to Entity history, which covers only the last days the recorder keeps. A Time span of 90d shows about three months."},{value:"sankey",label:"Sankey",icon:"mdi:source-branch",minSeries:1,desc:"Where power goes",docs:"chartSankey",infoText:"Where power or energy goes. Each series is a box as big as its value: in its Flow settings, put it inside another box (an outlet part of the living room; a new name makes a new box) or have it feed one (grid and solar feeding the house). Boxes left at the top stand side by side under a total. With statistics, a box is the total over the window."},{value:"gauge",label:"Gauge (needle)",icon:"mdi:gauge",minSeries:1,desc:"A dial with a needle",docs:"chartGaugeDial",infoText:"A dial with ticks and a needle per series, from the Lowest to the Highest value in Appearance > Dial. The first series' Colour by value bands the dial (red below 20, say)."},{value:"barRace",label:"Bar Race",icon:"mdi:podium",minSeries:2,desc:"Live ranking",docs:"chartBarRace",infoText:"One bar per series, highest first, re-sorting as the values change. Works well with a source that targets a label."},{value:"polarBar",label:"24-hour Clock",icon:"mdi:clock-time-four-outline",minSeries:1,desc:"Values by hour of day",docs:"chartPolarBar",infoText:"Bars around a dial, one per hour of the day, midnight at the top: each bar is the average of that hour's readings over the window (a Time span of 7d or more). The scale fits your values, so small differences show; the rings are labelled. Several series stack."},{value:"sunburst",label:"Sunburst",icon:"mdi:chart-donut-variant",minSeries:2,desc:"Rings by area and floor",docs:"chartSunburst",infoText:"Rings from the middle out by each entity's area in Home Assistant (add floor or device in the Rings section of Appearance), or a series' own path; each slice as big as its value."},{value:"themeRiver",label:"Theme River",icon:"mdi:waves",minSeries:2,desc:"Bands flowing over time",docs:"chartThemeRiver",infoText:"Every series as a band flowing along time, stacked around the middle: how a whole is made up over the day. New series are grouped by 30 minutes for you (change it under Grouping; keep the same bucket on every series)."},{value:"bar3D",label:"3D Skyline",icon:"mdi:chart-box",minSeries:1,desc:"Hour by day in 3D",docs:"chartBar3D",infoText:"A 3D block of bars: hour of the day across, each day (or day of the week) back into the scene, each as tall as that hour's value. Over a Time span of 7d or more; several series stack. Rows and turning are in Appearance > 3D. Drag to turn it."},{value:"surface",label:"3D Surface",icon:"mdi:image-filter-hdr",minSeries:1,desc:"Hour by day as a sheet",docs:"chartSurface",infoText:"The 3D skyline as one smooth sheet: hour of the day across, each day (or day of the week) back into the scene. One series over a Time span of 7d or more. Drag to turn it; grid lines and rows are in Appearance > 3D."},{value:"scatter3D",label:"3D Scatter",icon:"mdi:scatter-plot",minSeries:3,desc:"Three values against each other",docs:"chartScatter3D",infoText:"The first three series as the x, y and z axes, a dot for every moment, so values that move together show as a shape. A fourth series colours the dots; else they fade from oldest to newest."}]}_renderChartTypeSelector(){const e=this._workingConfig.chart_type||"line",t=this._getSeriesCount(),s=this._chartTypes();return l`
            <lcards-form-section
                header="Chart Type"
                description="Choose visualization - some types require multiple series"
                icon="mdi:chart-line-variant"
                ?expanded=${true}>

                <!-- Contextual info panel - shown ABOVE tiles so it's immediately visible -->
                ${(()=>{const a=s.find(r=>r.value===e);return a?l`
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
                                    ${a.needs?l`<span style="font-size: 11px; font-weight: 400; opacity: 0.8;"> (needs ${a.needs})</span>`:""}
                                </div>
                                <div style="font-size: 13px; line-height: 1.5; color: var(--secondary-text-color);">
                                    ${a.infoText}
                                </div>
                                ${t<a.minSeries?l`
                                    <div style="font-size: 13px; line-height: 1.5; margin-top: var(--ha-space-1);">
                                        ${t===0?`Next, add ${a.minSeries>1?`${a.minSeries} series`:"a series"} below.`:`Add ${a.minSeries-t} more series below: this type needs ${a.minSeries}.`}
                                    </div>
                                `:""}
                                <div class="info-guide-links" style="margin-top: var(--ha-space-2); font-size: 13px;">
                                    <a href=${j(U[a.docs])} target="_blank" rel="noopener noreferrer">${a.label} chart docs →</a>
                                </div>
                            </div>
                        </div>
                    `:""})()}

                <div style="
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
                    gap: 10px;">
                    ${s.map(a=>{const r=t>=a.minSeries,o=e===a.value;return l`
                            <div
                                class="chart-type-card ${o?"selected":""}"
                                style="
                                    padding: 8px 8px 10px;
                                    border: 2px solid ${o?"var(--primary-color)":"var(--divider-color)"};
                                    border-radius: 8px;
                                    cursor: pointer;
                                    transition: all 0.2s;
                                    background: ${o?"var(--primary-color)":"var(--card-background-color)"};
                                    color: ${o?"white":"var(--primary-text-color)"};
                                    text-align: center;
                                    position: relative;
                                "
                                @click=${()=>this._pickChartType(a.value)}
                                title="${a.minSeries>1?`${a.desc} (needs ${a.minSeries} or more series)`:a.desc}">

                                <img class="chart-type-picture" src=${Et(a.value)} alt="" loading="lazy" decoding="async"
                                    @error=${i=>{i.target.replaceWith(Object.assign(document.createElement("ha-icon"),{icon:a.icon}))}}>
                                <div style="font-weight: 600; font-size: 13px; margin-bottom: 2px;">
                                    ${a.label}
                                </div>
                                <div style="font-size: 11px; opacity: 0.8; margin-top: 2px;">
                                    ${a.desc}
                                </div>
                                ${a.minSeries>1?l`
                                    <div style="
                                        font-size: 10px;
                                        opacity: 0.8;
                                        margin-top: 4px;
                                        padding: 2px 6px;
                                        background: ${r?"rgba(0,0,0,0.2)":"rgba(255,0,0,0.2)"};
                                        border-radius: 4px;
                                        display: inline-block;">
                                        ${a.minSeries}+ series
                                    </div>
                                `:""}
                            </div>
                        `})}
                </div>

            </lcards-form-section>
        `}_targetIds(e){var t;return Ve(Ge(this.hass,Ye(this.hass,e.target),e.filter,e.target),(t=this.hass)==null?void 0:t.states,e)}_sankeySeries(){var a;const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],t=((a=this.hass)==null?void 0:a.states)??{},s=y(r=>{var o,i;return String(r.name??((i=(o=t[r.entity])==null?void 0:o.attributes)==null?void 0:i.friendly_name)??r.entity??r.datasource??"").trim()},"nameOf");return e.flatMap((r,o)=>{if(!se(r))return[{...r,name:s(r),sourceIndex:o}];const{target:i,filter:d,sort:n,max_items:h,name:c,color:g,...f}=r;return this._targetIds(r).map(p=>({...f,entity:p,name:s({entity:p}),sourceIndex:o,fromTarget:true}))})}_getSeriesCount(){return de(this._workingConfig,e=>this._targetIds(e)).length}_showsTimeWindow(){return Y.has(this._workingConfig.chart_type)?(this._workingConfig.sources??[]).some(e=>e==null?void 0:e.statistics):true}_renderTimeAndAxes(){var o,i,d;const e=this._workingConfig,t=Array.isArray(e.yaxis)?e.yaxis:[],s=[{value:"",label:"(Not aligned: ends now)"},...["minute","hour","day","week","month","year"].map(n=>({value:n,label:`Start of ${n}`}))],a=y(n=>this._updateConfig("yaxis",n.length?n:void 0),"setAxes"),r=y((n,h)=>a(t.map((c,g)=>{if(g!==n)return c;const f={...c,...h};return Object.fromEntries(Object.entries(f).filter(([,p])=>p!==void 0&&p!==""&&p!==null))})),"patchAxis");return l`
            <lcards-form-section header=${Y.has(e.chart_type)?"Time window":"Time and axes"} icon="mdi:clock-outline" ?expanded=${true}
                description=${Y.has(e.chart_type)?"Long-term statistics series add up over this window; the others show their current value":""}>
                <div class="time-grid">
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Time span"}
                        .helper=${"e.g. 6h, 2d, 1w, 2mo (default 24h)"}
                        .value=${e.graph_span??""}
                        .selector=${{text:{placeholder:"24h"}}}
                        @value-changed=${n=>this._updateConfig("graph_span",n.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Align window"}
                        .helper=${"Start at the start of this unit, then run on for the Time span (Start of day with 24h shows today, into the evening)"}
                        .value=${((o=e.span)==null?void 0:o.start)??""}
                        .selector=${{select:{mode:"dropdown",options:s}}}
                        @value-changed=${n=>this._updateConfig("span.start",n.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"End window"}
                        .helper=${"End at the end of this unit instead (the window then starts that much earlier)"}
                        .value=${((i=e.span)==null?void 0:i.end)??""}
                        .selector=${{select:{mode:"dropdown",options:s.map(n=>n.value?{...n,label:`End of ${n.value}`}:n)}}}
                        @value-changed=${n=>this._updateConfig("span.end",n.detail.value)}>
                    </ha-selector>
                    <ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Offset"}
                        .helper=${"e.g. -1d to show the same window yesterday"}
                        .value=${((d=e.span)==null?void 0:d.offset)??""}
                        .selector=${{text:{}}}
                        @value-changed=${n=>this._updateConfig("span.offset",n.detail.value)}>
                    </ha-selector>
                    ${this._applies("sync_group")?l`<ha-selector .required=${false}
                        .hass=${this.hass}
                        .label=${"Sync group"}
                        .helper=${"Charts with the same name (e.g. climate) share a hover cursor and zoom"}
                        .value=${e.sync_group??""}
                        .selector=${{text:{}}}
                        @value-changed=${n=>this._updateConfig("sync_group",n.detail.value||void 0)}>
                    </ha-selector>`:""}
                </div>

                ${this._applies("yaxis")?l`
                <h4>Y axes</h4>
                ${t.length===0?l`
                    <p class="hint">One automatic axis. Add axes to give series different scales.</p>
                `:t.map((n,h)=>l`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${"Id"} .required=${false} .value=${n.id??""}
                            .selector=${{text:{}}}
                            @value-changed=${c=>r(h,{id:c.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Min"} .required=${false} .value=${n.min}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${c=>r(h,{min:c.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Max"} .required=${false} .value=${n.max}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${c=>r(h,{max:c.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Decimals"} .required=${false} .value=${n.decimals}
                            .selector=${{number:{mode:"box",min:0,max:6,step:1}}}
                            @value-changed=${c=>r(h,{decimals:c.detail.value})}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Right side"} .value=${n.opposite??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${c=>r(h,{opposite:c.detail.value||void 0})}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Logarithmic"} .value=${n.logarithmic??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${c=>r(h,{logarithmic:c.detail.value||void 0})}>
                            </ha-selector>
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shown"} .value=${n.show??true}
                                .selector=${{boolean:{}}}
                                @value-changed=${c=>r(h,{show:c.detail.value===false?false:void 0})}>
                            </ha-selector>
                            <ha-icon-button .label=${"Remove axis"}
                                @click=${()=>a(t.filter((c,g)=>g!==h))}>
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
        `}_ringShape(){var a;const e=((a=this._workingConfig.style)==null?void 0:a.gauge)??{},t=e.start_angle??-90,s=e.end_angle??90;return{"-90,90":"half","-135,135":"three_quarters","0,360":"full"}[`${t},${s}`]??"custom"}_renderRingShape(){const e=[{value:"half",label:"Half ring",start:-90,end:90},{value:"three_quarters",label:"Three quarters",start:-135,end:135},{value:"full",label:"Full ring",start:0,end:360}],t=this._ringShape();return l`
            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shape"}
                .value=${t}
                .selector=${{select:{mode:"dropdown",options:[...e.map(s=>({value:s.value,label:s.label})),{value:"custom",label:"Custom (the angles below)"}]}}}
                @value-changed=${s=>{var r;const a=e.find(o=>o.value===s.detail.value);if(s.detail.value==="custom"&&this._ringShape()!=="custom"){const o=((r=this._workingConfig.style)==null?void 0:r.gauge)??{};this._updateConfig("style.gauge.end_angle",(o.end_angle??90)-1);return}a&&(this._updateConfig("style.gauge.start_angle",a.start===-90?void 0:a.start),this._updateConfig("style.gauge.end_angle",a.end===90?void 0:a.end))}}>
            </ha-selector>
        `}_renderMixedUnits(){var a;if(!["pie","donut","polarArea","radar","treemap","barRace","sunburst","sankey"].includes(this._workingConfig.chart_type))return"";const t=((a=this.hass)==null?void 0:a.states)??{},s=[...new Set((this._workingConfig.sources??[]).map(r=>{var o,i;return(r==null?void 0:r.unit)??((i=(o=t[r==null?void 0:r.entity])==null?void 0:o.attributes)==null?void 0:i.unit_of_measurement)}).filter(Boolean))];return s.length<2?"":l`<lcards-message type="warning">These series are in different units (${s.join(", ")}): the chart sizes them by their numbers only. Set the same Unit on each, or chart like with like.</lcards-message>`}_renderSankeySettings(){return l`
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
        `}_renderSankeyBoard(e,t,s){var _e,ve,$e,we,ke,xe,Ce;const a=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],r=Array.isArray((ve=(_e=this._workingConfig.style)==null?void 0:_e.sankey)==null?void 0:ve.boxes)?this._workingConfig.style.sankey.boxes:[],o=String(((we=($e=this._workingConfig.style)==null?void 0:$e.sankey)==null?void 0:we.total_name)??"").trim()||"Total",i=((ke=this.hass)==null?void 0:ke.states)??{},{boxes:d,parentOf:n,feedsInto:h}=s,c=new Map;d.forEach((_,w)=>{_.kind!=="untracked"&&c.set(_.name,w)});const g=d.findIndex(_=>_.kind==="total"),f=new Set([...h.values()].flat()),p=y(_=>d.map((w,k)=>k).filter(w=>n.get(w)===_&&d[w].kind!=="untracked"&&!f.has(w)),"partsOf"),v=y(_=>h.get(_)??[],"fedOf"),A=d.map((_,w)=>w).filter(_=>d[_].kind!=="total"&&d[_].kind!=="untracked"&&!f.has(_)&&(!n.has(_)||n.get(_)===g)),m=g>=0?v(g):c.has(o)?v(c.get(o)):[],$=e.map(_=>{var w,k;return _.unit??((k=(w=i[_.entity])==null?void 0:w.attributes)==null?void 0:k.unit_of_measurement)}).find(Boolean)??"",b=y((_,w)=>{const k=c.get(w);for(let D=c.get(_),P=0;D!==void 0&&P<=d.length;D=n.get(D),P++)if(D===k)return true;return false},"inside"),x=y(_=>{const w=c.get(_),k=w===void 0?void 0:d[w].index;return k===void 0?null:e[k]},"seriesOf"),C=y((_,w,k)=>{if(_===w||_===o||w&&k==="part_of"&&b(w,_))return;const D=x(_);if(D){const P=a.map((N,F)=>F===D.sourceIndex?Object.fromEntries(Object.entries({...N,part_of:k==="part_of"?w:void 0,feeds:k==="feeds"?w:void 0}).filter(([,z])=>z!=null&&z!=="")):N);this._updateConfig("sources",P)}else{const P=r.filter(q=>String((q==null?void 0:q.name)??"").trim()!==_),N={name:_,...w&&k==="part_of"&&{part_of:w},...w&&k==="feeds"&&{feeds:w}},z=r.some(q=>String((q==null?void 0:q.name)??"").trim()===_)||Object.keys(N).length>1?[...P,N]:P;this._updateConfig("style.sankey.boxes",z.length?z:void 0)}},"place"),u=y((_,w)=>({dragover:y(k=>{!this._boardDrag||this._boardDrag===_||(k.preventDefault(),k.stopPropagation(),k.currentTarget.classList.add("drop-here"))},"dragover"),dragleave:y(k=>k.currentTarget.classList.remove("drop-here"),"dragleave"),drop:y(k=>{k.preventDefault(),k.stopPropagation(),k.currentTarget.classList.remove("drop-here");const D=this._boardDrag;this._boardDrag=null,D&&C(D,_,w)},"drop")}),"drop"),E=y(_=>{const w=d[_].name,k=x(w),D=k?t[d[_].index]:d[_].value,P=k!=null&&k.fromTarget?e.filter(F=>F.sourceIndex===k.sourceIndex).length:0,N=P>1?`One of ${P} entities from the same source: dragging moves all of them`:"Drag into a box, onto Fed by, or to Top level";return l`<span class="board-chip ${k?"":"named"}" draggable="true" title=${N}
                @dragstart=${F=>{var z,q;F.stopPropagation(),this._boardDrag=w,F.dataTransfer&&(F.dataTransfer.effectAllowed="move",F.dataTransfer.setData("text/plain",w)),(q=(z=this.shadowRoot)==null?void 0:z.querySelector(".sankey-board"))==null||q.classList.add("dragging")}}
                @dragend=${()=>{var F,z;this._boardDrag=null,(z=(F=this.shadowRoot)==null?void 0:F.querySelector(".sankey-board"))==null||z.classList.remove("dragging")}}>
                <ha-icon icon=${k?P>1?"mdi:flash-outline":"mdi:flash":"mdi:package-variant"}></ha-icon>${w}${D!=null&&D>.001?l`<span class="board-value">${Math.round(D*10)/10} ${$}</span>`:""}
            </span>`},"chip"),W=y((_,w,k,D,P=false)=>{const N=u(_,"feeds");return l`
                <div class="board-fed ${w.length||P?"":"board-empty-row"}" @dragover=${N.dragover} @dragleave=${N.dragleave} @drop=${N.drop}>
                    <span class="board-label">${k}</span>${w.length?w.map(E):l`<span class="board-empty">${D}</span>`}
                </div>`},"fedStrip"),ye=y((_,w)=>{const k=d[_].name,D=p(_),P=u(k,"part_of");return l`
                <div class="board-box" @dragover=${P.dragover} @dragleave=${P.dragleave} @drop=${P.drop}>
                    <div class="board-box-head">${E(_)}</div>
                    ${W(k,v(_),"Fed by","drop a supply here")}
                    <div class="board-parts ${D.length?"":"board-empty-row"}">
                        ${D.length?D.map(N=>p(N).length||v(N).length||!x(d[N].name)&&w<4?ye(N,w+1):E(N)):l`<span class="board-empty">drop its parts here</span>`}
                        ${D.length?l`<span class="board-empty board-slot">drop another part here</span>`:""}
                    </div>
                </div>
            `},"box"),ae=u(null,null),Le=a.some(se),be=(Ce=(xe=this._workingConfig.style)==null?void 0:xe.sankey)==null?void 0:Ce.levels;return l`
            <div class="sankey-board">
                <p class="hint">Drag a box into another to make it a part of it, onto Fed by to make it a supply, or to Top level. A supply on Top level's Fed by feeds everything.</p>
                ${Le&&!(Array.isArray(be)&&be.length)?l`
                    <lcards-message type="info">The entities of a label or area stand at the top. Group them by area to put each under its room.</lcards-message>
                    <ha-button appearance="outlined" @click=${()=>this._updateConfig("style.sankey.levels",["area"])}>
                        <ha-icon icon="mdi:home-group" slot="start"></ha-icon>
                        Group by area
                    </ha-button>
                `:""}
                <div class="board-top" @dragover=${ae.dragover} @dragleave=${ae.dragleave} @drop=${ae.drop}>
                    <span class="board-label">Top level</span>
                    ${W(o,m,"Fed by (everything)","drop a supply here to feed everything",true)}
                    ${A.map(_=>ye(_,0))}
                </div>
                <ha-button appearance="outlined" @click=${async()=>{const _=await We({title:"New box",message:"A box without a series of its own, such as a room or a floor. Drag series into it.",label:"Box name"});!_||c.has(_)||this._updateConfig("style.sankey.boxes",[...r,{name:_}])}}>
                    <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                    New box
                </ha-button>
            </div>
        `}_renderSankeyBoxes(e){var f;const t="(Top level)",s=((f=this._workingConfig.style)==null?void 0:f.sankey)??{},a=Array.isArray(s.boxes)?s.boxes:[],r=new Set(e.map(p=>p.name).filter(Boolean)),o=[...new Set([...e.flatMap(p=>[p.part_of,p.feeds]),...a.flatMap(p=>[p.name,p.part_of])].filter(Boolean).map(p=>String(p).trim()))],i=String(s.total_name??"").trim()||"Total",d=o.filter(p=>!r.has(p)&&p!==i);if(!d.length)return"";const n=y(p=>{var v;return(v=a.find(A=>String(A.name).trim()===p))==null?void 0:v.part_of},"partOf"),h=new Map(a.filter(p=>p.part_of).map(p=>[String(p.name).trim(),String(p.part_of).trim()]));e.forEach(p=>{p.part_of&&h.set(p.name,String(p.part_of).trim())});const c=y((p,v)=>{for(let A=p,m=0;A&&m<o.length+r.size+1;A=h.get(A)??"",m++)if(A===v)return true;return false},"inside"),g=y((p,v)=>{const A=v&&v!==t?String(v).trim():void 0,m=a.filter(b=>String(b.name).trim()!==p),$=A?[...m,{name:p,part_of:A}]:m;this._updateConfig("style.sankey.boxes",$.length?$:void 0)},"setPartOf");return l`
            <h4>Boxes without a series</h4>
            ${d.map(p=>l`
                <ha-selector .required=${false} .hass=${this.hass}
                    .label=${`${p}: part of`}
                    .helper=${"Put this box inside another (a room on a floor), or leave it at the top"}
                    .value=${n(p)??t}
                    .selector=${{select:{mode:"dropdown",custom_value:true,options:[{value:t,label:"(Top level)"},...[...r,...o].filter((v,A,m)=>m.indexOf(v)===A&&v!==p&&!c(v,p)).map(v=>({value:v,label:v}))]}}}
                    @value-changed=${v=>g(p,v.detail.value)}>
                </ha-selector>
            `)}
        `}_renderSankeyFlows(){var A;const e=Array.isArray(this._workingConfig.sources)?this._workingConfig.sources:[],t=((A=this.hass)==null?void 0:A.states)??{},s=this._sankeySeries(),a=s.map(m=>{var b;const $=Number((b=t[m.entity])==null?void 0:b.state);return m.statistics||m.datasource||!Number.isFinite($)?null:$}),r=it({series:s,amounts:a.map(m=>m===null?1:Math.max(m,0)||1e-4),style:this._workingConfig.style??{},hass:this.hass}),{boxes:o,flows:i,warnings:d}=r,n=y(m=>{var $,b,x,C;return(($=s[m])==null?void 0:$.unit)??((C=(x=t[(b=s[m])==null?void 0:b.entity])==null?void 0:x.attributes)==null?void 0:C.unit_of_measurement)??""},"unitOf"),h=y(m=>{var x;const $=m.index??((x=i.find(C=>(C.from===m.to||C.to===m.to)&&C.index!==void 0))==null?void 0:x.index);if(m.index!==void 0&&a[m.index]===null)return"";const b=($!==void 0?n($):"")||s.map((C,u)=>n(u)).find(Boolean)||"";return`${Math.round(m.value*10)/10} ${b}`.trim()},"valueOf"),c=new Set(i.map(m=>m.to)),g=o.map((m,$)=>$).filter(m=>!c.has(m)&&i.some($=>$.from===m)),f=[],p=new Set,v=y((m,$)=>{if(!p.has(m)){p.add(m);for(const b of i.filter(x=>x.from===m))f.push({depth:$,text:`${o[b.from].name} → ${o[b.to].name}`,value:h(b),muted:b.kind==="untracked"||b.kind==="total"}),v(b.to,$+1)}},"walk");for(const m of g)v(m,0);return l`
            <lcards-form-section header="Flows" icon="mdi:source-branch" ?expanded=${true}
                description="How the boxes connect: build it here by dragging, after adding a series per meter below">
                ${Se({header:"How a sankey is built",icon:"mdi:source-branch",open:s.length<2,body:l`
                        ${At}
                        <p>Each series is a box as big as its value. Supplies (grid, solar) <strong>feed</strong> a box from the left; a box holds its <strong>parts</strong> (rooms, circuits, devices). What the parts don't account for shows as Untracked.</p>
                        <p><strong>Every power meter of your rooms at once:</strong> add one series, set Entities to "Every entity of a label, area or device", pick your areas and Only these device classes: power, then Group by area. Or add a series per meter.</p>
                        <p>Then drag the boxes here: into a box makes it a part, onto Fed by makes it a supply, and onto Top level's Fed by feeds everything. New box adds a room or a floor without a series.</p>
                        <div class="info-guide-links"><a href=${j(U.chartSankey)} target="_blank" rel="noopener noreferrer">Sankey docs →</a></div>
                    `})}
                ${d.map(m=>l`<lcards-message type="warning">${m}</lcards-message>`)}
                ${this._renderSankeyBoard(s,a,r)}
                ${this._renderSankeyBoxes(s)}
                ${f.length?l`
                    <div class="flow-list">
                        ${f.map(m=>l`<div class="flow-line ${m.muted?"muted":""}" style="padding-left: calc(${m.depth} * var(--ha-space-4))">
                            <span>${m.text}</span><span class="flow-value">${m.value}</span>
                        </div>`)}
                    </div>
                `:l`<p class="hint">${e.length?"One box so far. Add more series below: they stand side by side under a total until you drag them into a box here.":"Add a series for each meter: a device, a circuit or the whole house."}</p>`}
            </lcards-form-section>
        `}_renderBandWhen(e,t,s){var $,b,x;const a=Array.isArray(e.states)?e.states:[],r=a.find(C=>/^(above|below|at_least|at_most|between|between_exclusive):/.test(String(C))),o=this._bandModes.get(t)??(r?"range":"states"),[i="above",d="",n=""]=r?String(r).split(":"):[],h=this._bandDrafts.get(t),c=(h==null?void 0:h.op)??(i.startsWith("between")?"between":i==="at_least"?"above":i==="at_most"?"below":i),g=h?h.a:d,f=h?h.b:n,p=e.entity?(b=($=this.hass)==null?void 0:$.states)==null?void 0:b[e.entity]:void 0,v=e.attribute?(x=p==null?void 0:p.attributes)==null?void 0:x[e.attribute]:p==null?void 0:p.state,A=v!=null&&v!==""&&Number.isFinite(Number(v)),m=y((C,u,E)=>{const W=C==="between"?u!==""&&E!==""?`between:${u}:${E}`:null:u!==""?`${C}:${u}`:null;this._bandDrafts.set(t,{op:C,a:u,b:E}),s({states:W?[W]:void 0}),this.requestUpdate()},"writeRange");return l`
            <ha-selector .required=${false} .hass=${this.hass} .label=${"Shade when"}
                .value=${o}
                .helper=${A&&o==="states"?`Its value is a number (now ${v}): shade a range of it instead`:""}
                .selector=${{select:{mode:"dropdown",options:[{value:"states",label:"It is in one of these states"},{value:"range",label:"Its value is in a range"}]}}}
                @value-changed=${C=>{const u=C.detail.value;!u||u===o||(this._bandModes.set(t,u),this._bandDrafts.delete(t),s({states:void 0}),this.requestUpdate())}}>
            </ha-selector>
            ${o==="states"?l`
                <ha-selector .required=${false} .hass=${this.hass} .label=${"States"} .value=${a.length?a:["active"]}
                    .helper=${"Exact states (heat, playing) or active, inactive, unavailable. Default: active"}
                    .selector=${{select:{multiple:true,custom_value:true,options:["active","inactive","unavailable"]}}}
                    @value-changed=${C=>{const u=C.detail.value;s({states:Array.isArray(u)&&u.length&&!(u.length===1&&u[0]==="active")?u:void 0})}}>
                </ha-selector>
            `:l`
                <div class="band-range">
                    <ha-selector .required=${false} .hass=${this.hass} .label=${"When"} .value=${c}
                        .selector=${{select:{mode:"dropdown",options:[{value:"above",label:"Above"},{value:"below",label:"Below"},{value:"between",label:"Between"}]}}}
                        @value-changed=${C=>{C.detail.value&&m(C.detail.value,g,f)}}>
                    </ha-selector>
                    <ha-selector .required=${false} .hass=${this.hass} .label=${c==="between"?"From":"Value"} .value=${g===""?void 0:Number(g)}
                        .selector=${{number:{mode:"box",step:"any"}}}
                        @value-changed=${C=>m(c,C.detail.value??"",f)}>
                    </ha-selector>
                    ${c==="between"?l`<ha-selector .required=${false} .hass=${this.hass} .label=${"To"} .value=${f===""?void 0:Number(f)}
                        .selector=${{number:{mode:"box",step:"any"}}}
                        @value-changed=${C=>m(c,g,C.detail.value??"")}>
                    </ha-selector>`:""}
                </div>
            `}
        `}_renderStateBands(){const e=Array.isArray(this._workingConfig.state_bands)?this._workingConfig.state_bands:[],t=y(a=>this._updateConfig("state_bands",a.length?a:void 0),"setBands"),s=y((a,r)=>t(e.map((o,i)=>{if(i!==a)return o;const d={...o,...r};return Object.fromEntries(Object.entries(d).filter(([,n])=>n!==void 0&&n!==""&&n!==null))})),"patch");return l`
            <lcards-form-section header="State bands" icon="mdi:texture-box"
                description="Shade the times an entity was in a state (a thermostat heating) behind the series"
                ?expanded=${e.length>0}>
                ${e.map((a,r)=>l`
                    <lcards-form-section header=${a.entity||`Band ${r+1}`} icon="mdi:texture-box" nested outlined ?expanded=${true}>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Entity"} .value=${a.entity??""}
                            .selector=${{entity:{}}}
                            @value-changed=${o=>s(r,{entity:o.detail.value})}>
                        </ha-selector>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Attribute"} .value=${a.attribute??""}
                            .helper=${"Shade an attribute instead of the state, e.g. hvac_action"}
                            .selector=${{attribute:{entity_id:a.entity,hide_attributes:Oe[String(a.entity??"").split(".")[0]]??[]}}}
                            @value-changed=${o=>s(r,{attribute:o.detail.value})}>
                        </ha-selector>
                        ${le(a.entity,a.attribute)?l`<lcards-message type="warning">${le(a.entity,a.attribute)}.</lcards-message>`:""}
                        ${this._renderBandWhen(a,r,o=>s(r,o))}
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Minimum duration"} .value=${a.min_duration??""}
                            .helper=${"Shorter states join the run before them, e.g. 30s, 5min"}
                            .selector=${{text:{}}}
                            @value-changed=${o=>s(r,{min_duration:o.detail.value})}>
                        </ha-selector>
                        <label class="field-label">Colour</label>
                        <div class="hint">Blank: the theme's state colours, as Home Assistant's history uses</div>
                        <lcards-color-picker .hass=${this.hass}
                            .value=${typeof a.color=="string"?a.color:""}
                            @value-changed=${o=>s(r,{color:o.detail.value})}>
                        </lcards-color-picker>
                        ${a.color&&typeof a.color=="object"?l`<div class="hint">A colour per state is set in YAML; picking one here replaces it.</div>`:""}
                        <ha-selector .hass=${this.hass} .label=${"Opacity"} .required=${false} .value=${a.opacity??.2}
                            .selector=${{number:{mode:"slider",min:0,max:1,step:.05}}}
                            @value-changed=${o=>s(r,{opacity:o.detail.value===.2?void 0:o.detail.value})}>
                        </ha-selector>
                        <ha-selector .required=${false} .hass=${this.hass} .label=${"Write the state on each band"} .value=${a.label??false}
                            .selector=${{boolean:{}}}
                            @value-changed=${o=>s(r,{label:o.detail.value||void 0})}>
                        </ha-selector>
                        <ha-button variant="danger" appearance="plain" @click=${()=>{this._bandModes.clear(),this._bandDrafts.clear(),t(e.filter((o,i)=>i!==r))}}>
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
        `}_renderDataSourceHelp(){return l`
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
                        <a href=${j(U.chartSeries)} target="_blank" rel="noopener noreferrer">Series and time →</a>
                        <a href=${j(U.chartGrouping)} target="_blank" rel="noopener noreferrer">Grouping →</a>
                        <a href=${j(U.chartStatistics)} target="_blank" rel="noopener noreferrer">Long-term statistics →</a>
                        <a href=${j(U.datasources)} target="_blank" rel="noopener noreferrer">Data sources →</a>
                    </div>
                </div>
            </lcards-form-section>
        `}_closeDataSourceEditor(){this._showDataSourceEditor=false,this.requestUpdate(),L.debug("[ChartStudio] Closed inline DataSource editor")}_handleSeriesConfigChanged(e){var a;e.stopPropagation();const t=e.detail.config,s={...this._workingConfig};t.sources!==void 0&&(s.sources=t.sources),t.data_sources!==void 0&&(s.data_sources={...t.data_sources}),this._workingConfig=s,L.debug("[ChartStudio] Series configuration updated:",{seriesCount:((a=this._workingConfig.sources)==null?void 0:a.length)||0,dataSourceCount:Object.keys(this._workingConfig.data_sources||{}).length}),this._updatePreviewCard(),this.requestUpdate()}_getNestedValue(e){const t=e.split(".");let s=this._workingConfig;for(const a of t)if(s=s==null?void 0:s[a],s===void 0)return;return s}_setNestedValue(e,t){const s=e.split("."),a=s.pop();this._workingConfig={...this._workingConfig};let r=this._workingConfig;for(const o of s)r[o]||(r[o]={}),r=r[o];t==null||t===""?delete r[a]:r[a]=t,e.includes("colors")&&L.debug(`[ChartStudio] Color config updated: ${e} =`,t),this.requestUpdate(),this._schedulePreviewUpdate()}_getSchemaByPath(e){const t=e.split(".");let s=this._chartSchema;for(const a of t)if(s.properties&&s.properties[a])s=s.properties[a];else return{type:"string","x-ui-hints":{selector:{text:{}}}};return s}_applies(e){if(!pt(e,this._workingConfig.chart_type))return false;const t=this._workingConfig.chart_type??"line";return Ct.has(t)?St.has(e)?this._drawsAny(["line","area"]):Tt.has(e)?this._drawsAny(["line","area","scatter"]):true:true}_drawsAny(e){const t=this._workingConfig.chart_type??"line";return(Array.isArray(this._workingConfig.sources)&&this._workingConfig.sources.length?this._workingConfig.sources:[{}]).some(a=>e.includes((a==null?void 0:a.type)??t))}_anyApplies(e){return e.some(t=>this._applies(t))}_field(e,t){return this._applies(e)?M.renderField(this,e,t):""}_renderSingleColorPicker(e,t,s=""){if(!this._applies(e))return"";const a=this._getNestedValue(e)||"";return l`
            <div style="margin-bottom: 12px;">
                <label class="field-label">${t}</label>
                ${s?l`<div class="hint">${s}</div>`:""}
                <lcards-color-picker
                    .hass=${this.hass}
                    .value=${a}
                    @value-changed=${r=>{this._setNestedValue(e,r.detail.value)}}>
                </lcards-color-picker>
            </div>
        `}_renderColorList(e,t,s=""){if(!this._applies(e))return"";const a=this._getNestedValue(e)||[];return l`
            <lcards-color-list
                .hass=${this.hass}
                .colors=${a}
                .label=${t}
                .description=${s}
                @colors-changed=${r=>{this._setNestedValue(e,r.detail.colors)}}>
            </lcards-color-list>
        `}_renderGradientConfig(){return this._getNestedValue("style.fill.gradient.type"),this._getNestedValue("style.fill.gradient.shade_intensity"),l`
            <div class="gradient-config" style="padding-left: 16px; border-left: 2px solid var(--divider-color); margin-top: 16px;">
                <h4 style="margin: 0 0 12px 0;">Gradient Settings</h4>

                ${this._field("style.fill.gradient.type",{label:"Gradient Direction"})}

                ${this._field("style.fill.gradient.shade_intensity",{label:"Shade Intensity"})}

                ${this._field("style.fill.gradient.shade",{label:"Shade"})}
                ${this._field("style.fill.gradient.opacity_from",{label:"Start opacity"})}
                ${this._field("style.fill.gradient.opacity_to",{label:"End opacity"})}
            </div>
        `}_renderAppearanceTab(){const e=this._getNestedValue("style.fill.type")||"solid";return l`
            <lcards-message type="info">
                Colours are any LCARdS colour: a CSS variable (<code>var(--lcars-blue)</code>), a theme: token, alpha() or mix(), or hex and rgba; a list cycles through the series.
            </lcards-message>

            ${this._workingConfig.chart_type==="rangeBar"?l`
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

            ${this._workingConfig.chart_type==="radialBar"?l`
                <lcards-form-section
                    header="Gauges"
                    description="The arc, the rings and the value in the middle"
                    icon="mdi:gauge"
                    ?expanded=${true}>
                    ${this._renderRingShape()}
                    ${this._ringShape()==="custom"?l`
                        ${this._field("style.gauge.start_angle",{label:"Start angle",helper:"Degrees clockwise from the top (0 is the top)"})}
                        ${this._field("style.gauge.end_angle",{label:"End angle",helper:"Degrees clockwise from the top"})}
                    `:""}
                    ${this._field("style.gauge.hollow",{label:"Hollow",helper:"The empty middle, in percent of the radius (default 65)"})}
                    ${this._field("style.gauge.total",{label:"Show the total",helper:"The sum of all gauges in the centre (with two or more series)"})}
                    ${this._field("style.gauge.percent",{label:"Values as percent",helper:"Write each gauge's value as a percent of its range"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="gauge"?l`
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

            ${this._workingConfig.chart_type==="barRace"?l`
                <lcards-form-section
                    header="Bar race"
                    description="How many bars the ranking shows"
                    icon="mdi:podium"
                    ?expanded=${true}>
                    ${this._field("style.bar_race.max_items",{label:"Most bars",helper:"Show only the highest ones (default all)"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="sunburst"?l`
                <lcards-form-section
                    header="Rings"
                    description="The rings from the middle out"
                    icon="mdi:chart-donut-variant"
                    ?expanded=${true}>
                    ${this._field("style.sunburst.levels",{label:"Rings",helper:"From each entity's place in Home Assistant (default: area). A series path overrides them"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="sankey"?this._renderSankeySettings():""}

            ${this._workingConfig.chart_type==="radar"?l`
                <lcards-form-section
                    header="Scale"
                    description="The values at the middle and at the rim, shared by every spoke"
                    icon="mdi:radar"
                    ?expanded=${true}>
                    ${this._field("style.radar.min",{label:"Middle",helper:"Default 0"})}
                    ${this._field("style.radar.max",{label:"Rim",helper:"Default: just above the highest value"})}
                </lcards-form-section>
            `:""}

            ${this._workingConfig.chart_type==="boxPlot"?l`
                <lcards-form-section
                    header="Boxes"
                    description="The colour of the boxes"
                    icon="mdi:chart-box-outline"
                    ?expanded=${true}>
                    ${this._renderSingleColorPicker("style.box_plot.color","Box colour","Default: LCARS blue")}
                </lcards-form-section>
            `:""}

            ${Dt.has(this._workingConfig.chart_type)?l`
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

            ${this._workingConfig.chart_type==="candlestick"?l`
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
            ${this._anyApplies(["style.stroke.width","style.stroke.curve","style.stroke.dash_array","style.colors.stroke"])?l`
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
            ${this._anyApplies(["style.fill.type","style.fill.opacity","style.colors.fill","style.bar.border_radius"])?l`
            <lcards-form-section
                header="Fill Configuration"
                description="Area and background fill styling"
                icon="mdi:format-color-fill"
                ?expanded=${true}>

                ${this._field("style.fill.type",{label:"Fill Type"})}

                ${this._field("style.fill.opacity",{label:"Fill Opacity",helper:`0 see-through to 1 solid (default here: ${ie("style.fill.opacity",this._workingConfig)})`})}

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
            ${this._anyApplies(["style.colors.marker.fill","style.colors.marker.stroke"])?l`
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
            ${this._anyApplies(["style.colors.axis.x","style.colors.axis.y","style.colors.axis.border","style.colors.axis.ticks"])?l`
            <lcards-form-section
                header="Axis Colors"
                description=${ne.has(this._workingConfig.chart_type??"line")?"The X and Y axes":"The axes and their labels"}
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
            ${this._anyApplies(["style.colors.legend.default","style.colors.legend.items"])?l`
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
            ${this._anyApplies(["style.colors.data_labels"])?l`
            <lcards-form-section
                header="Data Label Colors"
                description="On-chart data label styling (array)"
                icon="mdi:label-variant"
                ?expanded=${false}>

                ${this._renderColorList("style.colors.data_labels","Data Label Colors","Colors for data point labels")}
            </lcards-form-section>
            `:""}
        `}_renderElementsTab(){var t,s;const e=this._getNestedValue("style.grid.show")??true;return l`
            <lcards-message type="info">
                What is drawn around the data: only what this chart type has is shown. The defaults suit most charts.
            </lcards-message>

            <!-- Markers Configuration -->
            ${this._anyApplies(["style.markers.size","style.markers.shape","style.markers.stroke.width"])?l`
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
            ${this._anyApplies(["style.grid.show","style.grid.stroke_dash_array","style.grid.row_colors","style.grid.column_colors"])?l`
            <lcards-form-section
                header="Grid Configuration"
                description="Background grid styling"
                icon="mdi:grid"
                ?expanded=${true}>

                ${this._field("style.grid.show",{label:"Show Grid"})}

                ${e?l`
                    ${this._field("style.grid.stroke_dash_array",{label:"Dash length",helper:"0 draws solid lines"})}
                    ${this._renderColorList("style.grid.row_colors","Grid Row Colors","Alternating row background colors")}
                    ${this._renderColorList("style.grid.column_colors","Grid Column Colors","Alternating column background colors")}
                `:""}
            </lcards-form-section>
            `:""}

            <!-- X-Axis Configuration -->
            ${this._anyApplies(["style.xaxis.labels.show","style.xaxis.labels.rotate","style.xaxis.border.show","style.xaxis.ticks.show"])?l`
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
            ${this._anyApplies(["style.yaxis.labels.show","style.yaxis.labels.width","style.yaxis.border.show","style.yaxis.ticks.show","style.yaxis.decimals"])?l`
            <lcards-form-section
                header=${["rangeBar","heatmap",...ne].includes(this._workingConfig.chart_type??"line")?this._workingConfig.chart_type==="bar"?"Value axis (bottom)":"Y-Axis Configuration":"Values"}
                description=${["rangeBar","heatmap",...ne].includes(this._workingConfig.chart_type??"line")?"The axis the values are measured on":"How the values are written"}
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
            ${this._anyApplies(["style.legend.show"])?l`
            <lcards-form-section
                header="Legend Configuration"
                description="Chart legend positioning and styling"
                icon="mdi:label-multiple"
                ?expanded=${true}>

                ${this._field("style.legend.show",this._workingConfig.chart_type==="calendar"?{label:"Show the colour scale",helper:"The scale under the days, from the lowest value to the highest"}:{label:"Show Legend",helper:`The series' names and colours (${ie("style.legend.show",this._workingConfig)?"on":"off"} by default here)`})}

                ${this._legendShown()?l`
                    ${this._field("style.legend.position",{label:"Legend Position"})}

                    ${["left","right"].includes((s=(t=this._workingConfig.style)==null?void 0:t.legend)==null?void 0:s.position)?"":this._field("style.legend.align",{label:"Horizontal Alignment"})}

                    ${this._field("style.legend.font_size",{label:"Font size",helper:"Default: the chart's font size plus 2"})}
                `:""}
            </lcards-form-section>
            `:""}

            <!-- Data Labels Configuration -->
            ${this._anyApplies(["style.data_labels.show"])?l`
            <lcards-form-section
                header="Data Labels"
                description="Labels displayed on data points"
                icon="mdi:label-variant"
                ?expanded=${false}>

                ${this._field("style.data_labels.show",{label:"Show Data Labels",helper:"Write each value on the chart (a slice's percentage on pies); can be cluttered with many points"})}

                ${this._getConfigValue("style.data_labels.show")===true?l`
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

                ${this._getNestedValue("style.display.tooltip.show")!==false?l`
                    ${this._field("style.display.tooltip.theme",{label:"Tooltip Theme",helper:"Default: follows the Theme Mode (dark)"})}
                `:""}
            </lcards-form-section>
        `}_firstValue(){var s,a,r,o;const e=(s=(this._workingConfig.sources??[])[0])==null?void 0:s.entity,t=Number((o=(r=(a=this.hass)==null?void 0:a.states)==null?void 0:r[e])==null?void 0:o.state);return Number.isFinite(t)?Math.round(t):0}_renderReferenceLines(){var a,r,o;const e=Array.isArray((a=this._workingConfig.style)==null?void 0:a.thresholds)?this._workingConfig.style.thresholds:[],t=y(i=>this._updateConfig("style.thresholds",i.length?i:void 0),"setLines"),s=y((i,d)=>t(e.map((n,h)=>{if(h!==i)return n;const c={...n,...d};return Object.fromEntries(Object.entries(c).filter(([,g])=>g!==void 0&&g!==""&&g!==null))})),"patchLine");return l`
            <lcards-form-section
                header="Reference lines"
                description="Horizontal lines at fixed values: a zero line and thresholds"
                icon="mdi:format-horizontal-align-center"
                ?expanded=${e.length>0||!!((r=this._workingConfig.style)!=null&&r.zero_line)}>

                ${this._field("style.zero_line",{label:"Line at zero"})}
                ${(o=this._workingConfig.style)!=null&&o.zero_line?this._renderSingleColorPicker("style.zero_line_color","Zero line colour","Default: grey"):""}

                <h4>Thresholds</h4>
                ${e.length===0?l`
                    <p class="hint">A line at a value, such as a high or low limit, with an optional label.</p>
                `:e.map((i,d)=>l`
                    <div class="axis-row list-item">
                        <ha-selector .hass=${this.hass} .label=${"Value"} .required=${false} .value=${i.value}
                            .selector=${{number:{mode:"box",step:"any"}}}
                            @value-changed=${n=>s(d,{value:n.detail.value??0})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Label"} .required=${false} .value=${i.label??""}
                            .selector=${{text:{}}}
                            @value-changed=${n=>s(d,{label:n.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Width"} .required=${false} .value=${i.width}
                            .selector=${{number:{mode:"box",min:0,max:10,step:1}}}
                            @value-changed=${n=>s(d,{width:n.detail.value})}>
                        </ha-selector>
                        <ha-selector .hass=${this.hass} .label=${"Opacity"} .required=${false} .value=${i.opacity}
                            .selector=${{number:{mode:"box",min:0,max:1,step:.1}}}
                            @value-changed=${n=>s(d,{opacity:n.detail.value})}>
                        </ha-selector>
                        <div class="axis-toggles">
                            <ha-selector .required=${false} .hass=${this.hass} .label=${"Dashed"} .value=${i.dash??false}
                                .selector=${{boolean:{}}}
                                @value-changed=${n=>s(d,{dash:n.detail.value||void 0})}>
                            </ha-selector>
                            <ha-icon-button .label=${"Remove line"}
                                @click=${()=>t(e.filter((n,h)=>h!==d))}>
                                <ha-icon icon="mdi:delete"></ha-icon>
                            </ha-icon-button>
                        </div>
                        <div class="axis-colour">
                            <label class="field-label">Line colour</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${i.color??""}
                                .showPreview=${false}
                                @value-changed=${n=>s(d,{color:n.detail.value})}>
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
        `}_renderEffectsTab(){return this._renderAnimationTab()}_renderThemeTab(){const e=this._getNestedValue("style.theme.monochrome.enabled")??false;return l`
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
            ${this._anyApplies(["style.theme.monochrome.enabled"])?l`
            <lcards-form-section
                header="Monochrome Mode"
                description="Single color with shade variations"
                icon="mdi:invert-colors"
                ?expanded=${false}>

                ${this._field("style.theme.monochrome.enabled",{label:"Enable Monochrome"})}

                ${e?l`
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
        `}_renderAnimationTab(){return l`
            <lcards-form-section
                header="Animation Configuration"
                description="Chart animation and transitions"
                icon="mdi:animation"
                ?expanded=${true}>

                ${this._field("style.animation.preset",{label:"Animation Preset"})}

                ${Se({header:"Animation presets",body:l`
                        <ul>
                            <li><strong>lcars_standard</strong>: balanced speed and smoothness.</li>
                            <li><strong>lcars_dramatic</strong>: slower, more cinematic.</li>
                            <li><strong>lcars_minimal</strong>: fast, subtle transitions.</li>
                            <li><strong>lcars_realtime</strong>: no entrance animation and quick updates, for live data.</li>
                            <li><strong>lcars_alert</strong>: quick and attention-grabbing, for alert displays.</li>
                            <li><strong>none</strong>: no animations at all.</li>
                        </ul>
                    `})}
            </lcards-form-section>
        `}_renderAdvancedTab(){return l`
            <!-- Formatters -->
            ${this._anyApplies(["style.formatters.xaxis_label","style.formatters.yaxis_label","style.formatters.tooltip"])?l`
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
        `}render(){return l`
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
                                <div class="preview-mount" ${et(this._previewRef)}></div>

                                ${this._previewEmpty?l`
                                    <div class="preview-state">
                                        <ha-icon icon="mdi:chart-line-variant"></ha-icon>
                                        <div class="preview-state-title">${this._seriesShort()>1?`Add ${this._seriesShort()} more series`:"Add a series"}</div>
                                        <div>${this._seriesShort()>0?`This chart type needs ${this._minSeries()} or more${this._workingConfig.chart_type==="scatter3D"?": one each for x, y and z":""}.`:"Add at least one series to see the chart preview."}</div>
                                    </div>
                                `:""}

                                ${this._previewError?l`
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
                    ${this._showDataSourceEditor?l`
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
                        <ha-button appearance="plain" @click=${()=>window.open(j(this._tabDocs()),"_blank","noopener")}>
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
        `}};y(fe,"LCARdSChartStudioDialog");let ue=fe;customElements.get("lcards-chart-studio-dialog")||customElements.define("lcards-chart-studio-dialog",ue);const me=class me2 extends tt{constructor(){super(),this.cardType="chart",this._openedConfigSeen=false,this._upgradeNotes=[],this._studio=null}updated(e){super.updated(e),e.has("hass")&&this._studio&&(this._studio.hass=this.hass)}setConfig(e){const{config:t,changed:s,notes:a}=ee(e),r=!this._openedConfigSeen;this._openedConfigSeen=true,super.setConfig(t),r&&s&&(this._upgradeNotes=a,L.info("[LCARdSChartEditor] Upgraded legacy chart config",a),this.updateComplete.then(()=>ce(this,"config-changed",{config:this.config})))}_getTabDefinitions(){return[{label:"Configuration",content:y(()=>this._renderConfigurationTab(),"content")},...this._getUtilityTabs()]}_renderConfigurationTab(){return l`
            ${this._upgradeNotes.length?l`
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

                ${M.renderField(this,"id",{label:"Card ID",helper:"Unique identifier for rules engine targeting"})}

                ${M.renderField(this,"tags",{label:"Tags",helper:"Tags for rules engine categorization"})}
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
                    ${M.renderField(this,"height",{label:"Height"})}

                    ${M.renderField(this,"width",{label:"Width"})}

                    ${M.renderField(this,"min_height",{label:"Min Height"})}

                    ${M.renderField(this,"min_width",{label:"Min Width"})}

                    ${M.renderField(this,"max_height",{label:"Max Height"})}

                    ${M.renderField(this,"max_width",{label:"Max Width"})}

                    ${M.renderField(this,"overflow")}

                    ${M.renderField(this,"z_index")}

                    ${M.renderField(this,"overflow_x")}

                    ${M.renderField(this,"overflow_y")}
                </div>
                ${this._renderLayoutCardHint()}
            </lcards-form-section>
        `}async _openChartStudio(){L.debug("[ChartEditor] Opening Chart Configuration Studio");const e=document.createElement("lcards-chart-studio-dialog");e.hass=this.hass,e.config=JSON.parse(JSON.stringify(this.config||{})),this._studio=e,e.addEventListener("config-changed",t=>{this.config=t.detail.config,this._isUpdatingYaml=true,this._yamlValue=at(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false}),ce(this,"config-changed",{config:this.config}),this.requestUpdate()}),Je(e,()=>{e.remove(),this._studio===e&&(this._studio=null)}),Ke(e,this)}};y(me,"LCARdSChartEditor");let pe=me;customElements.get("lcards-chart-editor")||customElements.define("lcards-chart-editor",pe);export{pe as LCARdSChartEditor};
//# sourceMappingURL=lcards-chart-editor-CRxUoQDE.js.map
