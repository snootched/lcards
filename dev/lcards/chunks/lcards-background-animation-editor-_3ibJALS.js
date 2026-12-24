var w=Object.defineProperty;var h=(d,e)=>w(d,"name",{value:e,configurable:true});import{F as v,i as x,g as k,b as i,co as m,A as f,x as C,G as S,l as E}from"./lcards-main-DwGTr9sB.js";import{w as F}from"./lcards-color-picker-C8Olu9zP.js";import"./lcards-color-list-8S36F70F.js";import"./lcards-form-section-BuyXo6GG.js";import{i as z,s as P,r as M}from"./lcards-sound-source-selector-C3vtF4OW.js";import"./lcards-asset-source-picker-fGBnAyo7.js";import{B as A}from"./docs-links-C3tSNJgZ.js";import{j as D}from"./LCARdSBaseEditor-DTEv-Ma0.js";import{c as I}from"./grid-surface-model-bYZrjwPb.js";const L=["view","surface","surface_size","surface_length","well_shape","well_throat","well_profile","well_profile_to","well_morph","well_ripple","well_ripple_waves","well_ripple_speed","surface_axis","surface_rotate_x","surface_rotate_y","surface_rotate_z","surface_side","back_opacity","camera_tilt","camera_yaw","camera_roll","camera_distance","fov","scan_period","scan_color"],y={"warp-starfield":[{header:"Stars",icon:"mdi:star-shooting",keys:["seed","count","min_radius","max_radius","streak","spectrum","spectrum_direction","opacity"]},{header:"Camera",icon:"mdi:axis-arrow",keys:["camera_tilt","camera_yaw","camera_roll","fov"]}],"holo-sphere":[{header:"Sphere",icon:"mdi:earth",keys:["size","position_x","position_y","tilt","rotate_speed","latitude_lines","longitude_lines","line_width","back_opacity","opacity"]},{header:"Scan band",icon:"mdi:radar",keys:["scan_period"]},{header:"Colours",icon:"mdi:palette",keys:["color","scan_color"]}],"matrix-scan":[{header:"Scan",icon:"mdi:blur",keys:["value","busy","glow","cross","cell_size","seed","opacity"]},{header:"Grid",icon:"mdi:grid",keys:["grid_lines","minor_lines","labels"]},{header:"Colours",icon:"mdi:palette",keys:["color","grid_color","bracket_color","ring_color","label_color"]}],helix:[{header:"Helix",icon:"mdi:dna",keys:["style","orientation","value","busy","number","seed","opacity"]},{header:"Shape and motion",icon:"mdi:sine-wave",keys:["scroll_speed","amplitude","wavelength","thickness","mirror","scales","labels","alt_share"]},{header:"Colours",icon:"mdi:palette",keys:["color","text_color","alt_color","frame_color","mirror_color"]}]},O=["grid","grid-diagonal","grid-hexagonal"],H=h(d=>{const e=d.replace(/_/g," ");return e.charAt(0).toUpperCase()+e.slice(1)},"labelFor"),T=h(d=>d?d.split(new RegExp("(?<=\\.)\\s"))[0]:void 0,"firstSentence");function R(d,e){const a=e["x-ui-hints"]?.when,t={key:d,label:H(d),default:e.default,helper:T(e.description),...a?{when:a}:{}};if(e["x-ui-hints"]?.widget==="lcards-color-picker")return{...t,type:"color"};if(e.type==="boolean")return{...t,type:"boolean"};if(e.type==="array")return{...t,type:"list"};if(Array.isArray(e.enum))return{...t,type:"select",options:e.enum};const r=e["x-ui-hints"]?.selector?.number??{},l=e.type==="integer";return{...t,type:"number",min:r.min??e.minimum??0,max:r.max??e.maximum??100,step:r.step??(l?1:.1)}}h(R,"schemaField");function g(d,e){const a=v[d]?.properties??{};return e.filter(t=>a[t]).map(t=>R(t,a[t]))}h(g,"schemaFields");function _(d,e,a,t={}){const r=v[a]?.properties??{},l=d.when??r[d.key]?.["x-ui-hints"]?.when;return l?F(l,s=>s.startsWith("../")?t?.[s.slice(3)]:e?.[s]??r[s]?.default):true}h(_,"fieldApplies");function j(d,e){return(v[e]?.properties??{})[d.key]?.default??d.default}h(j,"fieldDefault");function N(d,e){const a=e.view==="floor",t=e.surface&&e.surface!=="plane";return d.key==="camera_tilt"&&t?{...d,default:I(e.surface,e.surface_side)}:d.key==="camera_tilt"?{...d,default:a?10:90}:d.key==="scan_period"?{...d,default:a?7:0}:d}h(N,"withViewDefault");const $=class $2 extends x{static get properties(){return{hass:{type:Object},config:{type:Object},_expandedIndex:{type:Number},_draggedIndex:{type:Number},_expandedEffects:{type:Object},_insetEnabled:{type:Boolean,state:true}}}static get styles(){return[k`
      :host {
        display: block;
        width: 100%;
      }

      .effects-container {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .effect-item {
        background: var(--card-background-color);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-card-border-radius, 12px);
        overflow: hidden;
        transition: transform 0.2s, opacity 0.2s;
      }

      .effect-item.dragging {
        opacity: 0.5;
      }

      .effect-item.drag-over {
        transform: translateY(-4px);
        border-color: var(--primary-color);
      }

      .effect-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        cursor: pointer;
        user-select: none;
        background: var(--secondary-background-color);
      }

      .effect-header:hover {
        background: var(--primary-background-color);
      }

      .drag-handle {
        cursor: grab;
        color: var(--secondary-text-color);
        --mdc-icon-size: 20px;
      }

      .drag-handle:active {
        cursor: grabbing;
      }

      .effect-icon {
        color: var(--primary-color);
        --mdc-icon-size: 24px;
      }

      .effect-info {
        flex: 1;
        min-width: 0;
      }

      .effect-type-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 4px;
      }

      .effect-type {
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-xl);
      }

      .effect-details {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        font-family: monospace;
      }

      .effect-actions {
        display: flex;
        gap: 4px;
      }

      .expand-icon {
        transition: transform 0.2s;
      }

      .expand-icon.expanded {
        transform: rotate(180deg);
      }

      .add-button {
        margin-bottom: 16px;
        align-self: flex-start;
      }

      .effect-content {
        padding: 20px;
        background: var(--card-background-color, #fff);
      }

      .section {
        margin-bottom: 24px;
      }

      .section:last-child {
        margin-bottom: 0;
      }

      .empty-state {
        text-align: center;
        padding: 32px 16px;
        color: var(--secondary-text-color);
      }

      .empty-state ha-icon {
        font-size: 64px;
        opacity: 0.3;
        margin-bottom: 16px;
      }

      .empty-state-title {
        font-size: var(--ha-font-size-l);
        font-weight: var(--ha-font-weight-medium);
        margin-bottom: 8px;
      }

      .empty-state-subtitle {
        font-size: var(--ha-font-size-m);
        opacity: 0.7;
      }

      .zoom-section {
        background: var(--secondary-background-color, #fafafa);
        border-radius: 8px;
        padding: 16px;
        margin-top: 16px;
      }

      .zoom-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }

      .zoom-title {
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-l);
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .param-grid {
        display: grid;
        /* minmax(0, 1fr) — a bare 1fr track's automatic minimum is content-based
           (min-content), so a long unbroken string (e.g. a picked HA media path)
           inside any field blows the track — and everything else in the row —
           wider than the section. Flooring the minimum at 0 lets descendants'
           own overflow/ellipsis rules (e.g. ha-selector-media's .title) actually
           take effect instead of forcing the grid to grow to fit them. */
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
      }

      .param-full {
        /* No longer needed with single column */
      }

      ha-selector {
        max-width: 100%;
        width: 100%;
        min-width: 0;
      }

      ha-icon-button {
        --ha-icon-button-size: 36px;
        --mdc-icon-size: 20px;
      }

      .layer-badge {
        font-size: var(--ha-font-size-s);
        padding: 2px 8px;
        background: var(--primary-color);
        color: var(--text-primary-color);
        border-radius: 12px;
        font-weight: var(--ha-font-weight-medium);
      }

      @media (max-width: 600px) {
        .param-grid {
          grid-template-columns: minmax(0, 1fr);
        }

        .effect-header {
          padding: 12px;
        }

        .effect-content {
          padding: 16px;
        }
      }
    `,z,P]}constructor(){super(),this.hass=void 0,this.config=null,this._expandedIndex=null,this._draggedIndex=null,this._expandedEffects={},this._insetEnabled=false}get _normalizedConfig(){const e=this.config;return e?Array.isArray(e)?{inset:null,fps:null,effects:e}:{inset:e.inset??null,fps:e.fps??null,effects:e.effects??[]}:{inset:null,fps:null,effects:[]}}render(){const{effects:e}=this._normalizedConfig;return i`
      <div class="effects-container">
        ${this._renderInfoBanner()}
        ${this._renderCanvasSettings()}

        <ha-button @click=${this._addEffect} class="add-button">
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add Background Effect
        </ha-button>

        ${e.length===0?this._renderEmptyState():""}
        ${e.map((a,t)=>this._renderEffectItem(a,t))}
      </div>
    `}_renderCanvasSettings(){const{inset:e,fps:a}=this._normalizedConfig,t=this._insetEnabled||e!=null,r=e==="auto",l=e&&typeof e=="object"?e:{top:0,right:0,bottom:0,left:0};return i`
      <lcards-form-section
        header="Canvas Settings"
        icon="mdi:crop"
        ?expanded=${t}>

        <ha-selector
          .hass=${this.hass}
          .selector=${{number:{min:1,max:120,step:1,mode:"slider"}}}
          .value=${a??30}
          .label=${"Animation FPS"}
          .helper=${"Max frames per second for the background animation. Default 30 is recommended for most devices. Use 60 for high-refresh displays."}
          @value-changed=${s=>{const o=s.detail.value;this._emitChange(this._normalizedConfig.effects,this._normalizedConfig.inset,o===30?null:o)}}
        ></ha-selector>

        <ha-selector
          .hass=${this.hass}
          .selector=${{boolean:{}}}
          .value=${t}
          .label=${"Enable canvas inset"}
          .helper=${"Offset the animation canvas from card edges"}
          @value-changed=${s=>{this._insetEnabled=s.detail.value,s.detail.value?this._emitChange(this._normalizedConfig.effects,r?"auto":{top:0,right:0,bottom:0,left:0}):this._emitChange(this._normalizedConfig.effects,null)}}
        ></ha-selector>

        ${t?i`
          <ha-selector
            .hass=${this.hass}
            .selector=${{boolean:{}}}
            .value=${r}
            .label=${"Auto inset (elbow cards)"}
            .helper=${"Automatically offset canvas to avoid elbow card bars"}
            @value-changed=${s=>{s.detail.value?this._emitChange(this._normalizedConfig.effects,"auto"):this._emitChange(this._normalizedConfig.effects,{top:0,right:0,bottom:0,left:0})}}
          ></ha-selector>

          ${r?"":this._renderManualInsetControls(l)}
        `:""}
      </lcards-form-section>
    `}_renderManualInsetControls(e){return[["top","Top"],["right","Right"],["bottom","Bottom"],["left","Left"]].map(([t,r])=>i`
      <ha-selector
        .hass=${this.hass}
        .selector=${{number:{min:0,max:500,step:1,mode:"slider"}}}
        .value=${e[t]??0}
        .label=${r}
        @value-changed=${l=>{const s={...e,[t]:l.detail.value};this._emitChange(this._normalizedConfig.effects,s)}}
      ></ha-selector>
    `)}_renderInfoBanner(){return i`
      <lcards-message type="info">
        <strong>Effect Stacking:</strong> Each effect renders as a layer. First effect = bottom layer, last = top layer.
        <strong>Drag to reorder!</strong>
      </lcards-message>
    `}_renderEmptyState(){return i`
      <div class="empty-state">
        <ha-icon icon="mdi:grid"></ha-icon>
        <div class="empty-state-title">No background effects configured</div>
        <div class="empty-state-subtitle">Add animated canvas backgrounds like grids, hexagons, or diagonals</div>
      </div>
    `}_renderEffectItem(e,a){const t=this._expandedEffects[a]||false,r=e.preset||"grid",s=m[r]?.name||r,o=this._draggedIndex===a,c=e.zoom&&Object.keys(e.zoom).length>0;return i`
      <div
        class="effect-item ${o?"dragging":""}"
        @dragover=${n=>this._handleDragOver(n,a)}
        @drop=${n=>this._handleDrop(n,a)}>

        <div
          class="effect-header"
          draggable="true"
          @dragstart=${n=>this._handleDragStart(n,a)}
          @dragend=${n=>this._handleDragEnd(n)}
          @click=${()=>this._toggleExpanded(a)}>
          <!-- Drag Handle -->
          <ha-icon
            class="drag-handle"
            icon="mdi:drag"
            @click=${n=>n.stopPropagation()}>
          </ha-icon>

          <ha-icon
            class="effect-icon"
            icon=${this._getPresetIcon(r)}>
          </ha-icon>

          <div class="effect-info">
            <div class="effect-type-row">
              <span class="effect-type">${s}</span>
              ${c?i`<span class="layer-badge">ZOOM</span>`:""}
              <span class="layer-badge">Layer ${a+1}</span>
            </div>
            <div class="effect-details">${this._getEffectDetails(e)}</div>
          </div>

          <div class="effect-actions">
            <ha-icon-button
              @click=${n=>this._duplicateEffect(n,a)}
              .label=${"Duplicate"}
              .path=${"M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"}>
            </ha-icon-button>
            <ha-icon-button
              @click=${n=>this._deleteEffect(n,a)}
              .label=${"Delete"}
              .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
            </ha-icon-button>
          </div>

          <ha-icon
            class="expand-icon ${t?"expanded":""}"
            icon="mdi:chevron-down">
          </ha-icon>
        </div>

        ${t?i`
          <div class="effect-content">
            ${this._renderEffectForm(e,a)}
          </div>
        `:""}
      </div>
    `}_renderEffectForm(e,a){const t=e.preset||"grid";return i`
      <!-- Preset Selection -->
      <lcards-form-section
        header="Effect Preset"
        icon="mdi:palette"
        ?expanded=${true}>

        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{mode:"dropdown",custom_value:true,options:this._getPresetOptions()}}}
          .value=${t}
          .label=${"Background effect type"}
          .helper=${this._getPresetHelp(t)}
          @value-changed=${r=>this._updateEffect(a,"preset",r.detail.value)}
        ></ha-selector>
        ${this._hasCanvasVersion(t)?i`
          <ha-selector
            .hass=${this.hass}
            .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:"Auto: WebGL when available"},{value:"webgl",label:"WebGL (Canvas2D without it)"},{value:"canvas",label:"Canvas2D only"}]}}}
            .value=${e.renderer??"auto"}
            .label=${"Renderer"}
            .helper=${"How this effect is drawn. Canvas2D only uses no GPU."}
            @value-changed=${r=>this._updateEffect(a,"renderer",r.detail.value==="auto"?void 0:r.detail.value)}
          ></ha-selector>
        `:""}
      </lcards-form-section>

      ${this._renderEffectInfoGuide(t,a)}

      <!-- Preset Configuration -->
      ${this._renderPresetConfig(e,a)}

      <!-- Speed + binding glide -->
      ${this._renderTimingSection(e,a)}

      <!-- Zoom Wrapper -->
      ${this._renderZoomSection(e,a)}
    `}_renderTimingSection(e,a){const t=e.preset||"grid",r=e.config||{},l=!["shimmer","image","solid"].includes(t),s=typeof r.speed=="number"?r.speed:1;return i`
      <lcards-form-section header="Timing" icon="mdi:timer-outline" ?expanded=${false}>
        <div class="param-grid">
          ${l?i`
            ${this._withFollow(a,"speed","number","Speed",r.speed,i`<ha-selector
              .hass=${this.hass}
              .selector=${{number:{min:0,max:10,step:.1,mode:"slider"}}}
              .value=${s}
              .label=${"Speed"}
              .helper=${"Time multiplier for the whole effect: 2 is twice as fast, 0 freezes it"}
              @value-changed=${o=>this._updateEffectConfig(a,"speed",o.detail.value)}
            ></ha-selector>`,{min:0,max:10})}
          `:""}
          <ha-selector
            .hass=${this.hass}
            .selector=${{number:{min:0,max:5e3,step:50,mode:"box",unit_of_measurement:"ms"}}}
            .value=${e.transition??500}
            .label=${"Binding transition"}
            .helper=${"How long an entity-bound value glides to its new value (0 snaps)"}
            @value-changed=${o=>this._updateEffect(a,"transition",o.detail.value)}
          ></ha-selector>
        </div>
      </lcards-form-section>
    `}_renderEffectInfoGuide(e,a){const t=m[e];if(!t?.guide)return"";const r=`${A}#${e}`,l=t.guide;return i`
      ${M({header:`How ${t.name} works`,icon:"mdi:information-outline",body:i`
            ${this._splitIntoSentences(l.summary).map(s=>i`<p>${s}</p>`)}
            ${l.params?.length?i`
              <strong>Params:</strong>
              <ul>
                ${l.params.map(s=>i`
                  <li>
                    <code>${s.key}</code>${s.default!==void 0?i` (default: <code>${JSON.stringify(s.default)}</code>)`:""}
                    ${s.description?`: ${s.description}`:""}
                  </li>
                `)}
              </ul>
            `:""}
            <strong>Example:</strong>
            <pre class="info-guide-example">${l.example}</pre>
            ${l.tip?i`
              <p class="info-guide-tip"><strong>Tip:</strong> ${l.tip}</p>
            `:""}
            ${this._renderEntityBindingNote()}
            <div class="info-guide-links">
              <a href=${r} target="_blank" rel="noopener noreferrer">View full docs →</a>
            </div>
          `})}
    `}_splitIntoSentences(e){return e?e.split(new RegExp("(?<=[.!?])\\s+(?=[A-Z`])")):[]}_renderPresetConfig(e,a){const t=e.preset||"grid",r=e.config||{};return y[t]?i`${this._renderSchemaSections(t,r,a)}`:t==="starfield"?i`
        ${this._renderStarfieldSection(r,a)}
        ${this._renderScrollingSection(r,a)}
      `:t==="nebula"?i`
        ${this._renderNebulaSection(r,a)}
        ${this._renderScrollingSection(r,a)}
      `:t==="contour-field"?i`
        ${this._renderContourFieldSection(r,a)}
        ${this._renderScrollingSection(r,a)}
      `:t==="cascade"?i`${this._renderCascadeSection(r,a)}`:t==="level"?i`${this._renderLevelSection(r,a)}`:["fluid","plasma","flow","shimmer","scanlines"].includes(t)?i`${this._renderTexturePresetSection(t,r,a)}`:t==="image"?i`${this._renderImageBackgroundSection(r,a)}`:t==="solid"?i`${this._renderSolidSection(r,a)}`:i`
      ${this._renderPatternSection(t,r,a)}
      ${this._renderMajorMinorSection(t,r,a)}
      ${this._renderScrollingSection(r,a)}
      ${this._renderColorSection(t,r,a)}
      ${O.includes(t)?this._renderGridViewSection(t,r,a):""}
    `}_renderSchemaSections(e,a,t){return i`
      ${y[e].map(r=>this._renderSchemaSection(r.header,r.icon,g(e,r.keys),a,t,r.description))}
      ${e==="warp-starfield"?i`
        <lcards-form-section header="Colours" icon="mdi:palette" ?expanded=${true}>
          <lcards-color-list
            .hass=${this.hass}
            .colors=${a.colors||(a.color?[a.color]:[])}
            .label=${"Star colours"}
            .description=${"Each star takes one of these. Empty: moonlight, which follows the alert palette."}
            @colors-changed=${r=>this._updateEffectConfig(t,"colors",r.detail.colors)}
          ></lcards-color-list>
        </lcards-form-section>
      `:""}
      ${e==="helix"?i`
        <lcards-form-section header="Accent colours" icon="mdi:palette-swatch" ?expanded=${false}>
          <lcards-color-list
            .hass=${this.hass}
            .colors=${a.accent_colors||[]}
            .label=${"Accent colours"}
            .description=${"Bars, stripes and nodes take one of these; base letters use them in the order A, C, G, T. Empty: orange, light orange, blue and moonlight."}
            @colors-changed=${r=>this._updateEffectConfig(t,"accent_colors",r.detail.colors)}
          ></lcards-color-list>
        </lcards-form-section>
      `:""}
    `}_renderSchemaSection(e,a,t,r,l,s=""){const o=t.filter(n=>n.type!=="color"),c=t.filter(n=>n.type==="color");return i`
      <lcards-form-section header=${e} icon=${a} description=${s} ?expanded=${true}>
        ${o.length?i`<div class="param-grid">${o.map(n=>this._renderField(n,r,l))}</div>`:""}
        ${c.map(n=>this._renderColorSlot(n,r,l))}
      </lcards-form-section>
    `}_renderGridViewSection(e,a,t){const r=g(e,L).map(s=>N(s,a)),l=this._normalizedConfig.effects[t];return r.some(s=>_(s,a,e,l))?i`
      <lcards-form-section header="View, surface and camera (WebGL)" icon="mdi:axis-arrow" ?expanded=${false}>
        <div class="param-grid">${r.filter(s=>s.type!=="color").map(s=>this._renderField(s,a,t))}</div>
        ${r.filter(s=>s.type==="color").map(s=>this._renderColorSlot(s,a,t))}
      </lcards-form-section>
    `:f}_renderColorSlot(e,a,t){return _(e,a,this._normalizedConfig.effects[t]?.preset,this._normalizedConfig.effects[t])?this._withFollow(t,e.key,"color",e.label,a[e.key],i`
      <div style="margin-bottom: 12px;">
        <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); margin-bottom: 8px; padding: 2px 8px;">${e.label}</div>
        <lcards-color-picker
          .hass=${this.hass}
          .value=${C(a[e.key])?"":a[e.key]||""}
          .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
          ?showPreview=${true}
          @value-changed=${r=>this._updateEffectConfig(t,e.key,r.detail.value)}>
        </lcards-color-picker>
        ${e.helper?i`<div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-top: 4px; padding: 0 8px;">${e.helper}</div>`:""}
      </div>
    `):f}_renderPatternSection(e,a,t){const r=[];return(e==="grid"||e==="grid-diagonal")&&r.push({key:"line_spacing",label:"Line Spacing (px)",type:"number",min:10,max:200,step:5,default:40}),e==="grid-hexagonal"&&r.push({key:"hex_radius",label:"Hex Radius (px)",type:"number",min:1,max:150,step:1,default:40}),e!=="grid-hexagonal"&&r.push({key:"line_width",label:"Line Width",type:"number",min:.5,max:10,step:.5,default:1}),e==="grid"&&(r.push({key:"pattern",label:"Pattern",type:"select",options:["both","horizontal","vertical","diagonal","hexagonal","dots","polar"],default:"both"}),a.pattern==="polar"&&r.push(...g("grid",["spoke_count","polar_x","polar_y"])),a.pattern==="dots"&&r.push({key:"dot_radius",label:"Dot Radius (px)",type:"number",min:.5,max:10,step:.5,default:2}),a.pattern==="hexagonal"&&r.push({key:"hex_radius",label:"Hex Radius (px)",type:"number",min:1,max:150,step:1,default:40})),r.push({key:"show_border_lines",label:"Show Border Lines",type:"boolean",default:true}),r.length===0?"":i`
      <lcards-form-section
        header="Pattern"
        icon="mdi:grid"
        ?expanded=${true}>
        <div class="param-grid">
          ${r.map(l=>this._renderField(l,a,t))}
        </div>
      </lcards-form-section>
    `}_renderMajorMinorSection(e,a,t){const r=[];return e==="grid"?r.push({key:"major_row_interval",label:"Major Row Interval (0=off)",type:"number",min:0,max:20,step:1,default:0},{key:"major_col_interval",label:"Major Col Interval (0=off)",type:"number",min:0,max:20,step:1,default:0},{key:"line_width_major",label:"Major Line Width",type:"number",min:.5,max:10,step:.5,default:2}):e==="grid-hexagonal"&&r.push({key:"line_width_minor",label:"Minor Line Width",type:"number",min:.5,max:10,step:.5,default:1},{key:"line_width_major",label:"Major Line Width",type:"number",min:.5,max:10,step:.5,default:2},{key:"major_row_interval",label:"Major Row Interval (0=off)",type:"number",min:0,max:10,step:1,default:3},{key:"major_col_interval",label:"Major Col Interval (0=off)",type:"number",min:0,max:10,step:1,default:3}),r.length===0?"":i`
      <lcards-form-section
        header="Major/Minor Lines"
        icon="mdi:format-line-weight"
        description="Configure major line divisions (set intervals to 0 to disable)"
        ?expanded=${true}>
        <div class="param-grid">
          ${r.map(l=>this._renderField(l,a,t))}
        </div>
      </lcards-form-section>
    `}_renderScrollingSection(e,a){return i`
      <lcards-form-section
        header="Scrolling"
        icon="mdi:arrow-all"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"scroll_speed_x",label:"Scroll Speed X (px/s)",type:"number",min:-200,max:200,step:5,default:20},e,a)}
          ${this._renderField({key:"scroll_speed_y",label:"Scroll Speed Y (px/s)",type:"number",min:-200,max:200,step:5,default:20},e,a)}
        </div>
      </lcards-form-section>
    `}_renderStarfieldSection(e,a){return i`
      <lcards-form-section
        header="Star Properties"
        icon="mdi:star-circle"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"seed",label:"Random Seed",type:"number",min:1,max:1e9,step:1,default:Math.floor(Math.random()*1e9),helper:"Change for different star patterns"},e,a)}
          ${this._renderField({key:"count",label:"Star Count",type:"number",min:50,max:500,step:10,default:150},e,a)}
          ${this._renderField({key:"min_radius",label:"Min Star Radius (px)",type:"number",min:.1,max:5,step:.1,default:.5},e,a)}
          ${this._renderField({key:"max_radius",label:"Max Star Radius (px)",type:"number",min:.5,max:10,step:.5,default:2},e,a)}
          ${this._renderField({key:"min_opacity",label:"Min Star Opacity",type:"number",min:0,max:1,step:.1,default:.3},e,a)}
          ${this._renderField({key:"max_opacity",label:"Max Star Opacity",type:"number",min:0,max:1,step:.1,default:1},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section
        header="Colour"
        icon="mdi:palette"
        ?expanded=${true}>
        <lcards-color-list
          .hass=${this.hass}
          .colors=${e.colors||(e.color?[e.color]:[])}
          .label=${"Star Colours"}
          .description=${"Stars will randomly use one of these colors"}
          @colors-changed=${t=>this._updateEffectConfig(a,"colors",t.detail.colors)}
        ></lcards-color-list>
      </lcards-form-section>

      <lcards-form-section
        header="Parallax Depth"
        icon="mdi:layers"
        description="Multiple layers create depth effect - closer layers scroll faster"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"parallax_layers",label:"Parallax Layers",type:"number",min:1,max:5,step:1,default:3,helper:"More layers = more depth"},e,a)}
          ${this._renderField({key:"depth_factor",label:"Depth Factor",type:"number",min:0,max:1,step:.1,default:.5,helper:"Speed variation between layers"},e,a)}
        </div>
      </lcards-form-section>
    `}_renderNebulaSection(e,a){return i`
      <lcards-form-section
        header="Cloud Properties"
        icon="mdi:cloud"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"seed",label:"Random Seed",type:"number",min:1,max:1e9,step:1,default:Math.floor(Math.random()*1e9),helper:"Change for different cloud patterns"},e,a)}
          ${this._renderField({key:"cloud_count",label:"Cloud Count",type:"number",min:1,max:10,step:1,default:4},e,a)}
          ${this._renderField({key:"min_radius",label:"Min Cloud Radius",type:"number",min:.05,max:.5,step:.05,default:.15,helper:"Fraction of canvas size (0-1)"},e,a)}
          ${this._renderField({key:"max_radius",label:"Max Cloud Radius",type:"number",min:.1,max:1,step:.05,default:.4,helper:"Fraction of canvas size (0-1)"},e,a)}
          ${this._renderField({key:"min_opacity",label:"Min Cloud Opacity",type:"number",min:0,max:1,step:.1,default:.3},e,a)}
          ${this._renderField({key:"max_opacity",label:"Max Cloud Opacity",type:"number",min:0,max:1,step:.1,default:.8},e,a)}
          ${g("nebula",["volumetric"]).map(t=>this._renderField(t,e,a))}
        </div>
      </lcards-form-section>

      <lcards-form-section
        header="Colour"
        icon="mdi:palette"
        ?expanded=${true}>
        <lcards-color-list
          .hass=${this.hass}
          .colors=${e.colors||(e.color?[e.color]:[])}
          .label=${"Cloud Colours"}
          .description=${"Clouds will randomly use one of these colors"}
          @colors-changed=${t=>this._updateEffectConfig(a,"colors",t.detail.colors)}
        ></lcards-color-list>
      </lcards-form-section>

      <lcards-form-section
        header="Turbulence"
        icon="mdi:waves"
        description="Perlin noise creates organic cloud movement"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"turbulence",label:"Turbulence Intensity",type:"number",min:0,max:1,step:.1,default:.5,helper:"How much clouds distort (0=none, 1=max)"},e,a)}
          ${this._renderField({key:"noise_scale",label:"Noise Scale",type:"number",min:.001,max:.01,step:.001,default:.003,helper:"Smaller = larger noise features"},e,a)}
        </div>
      </lcards-form-section>
    `}_renderContourFieldSection(e,a){return i`
      <lcards-form-section
        header="Noise"
        icon="mdi:waves"
        description="Shapes the raw terrain the bands are sliced from"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"seed",label:"Random Seed",type:"number",min:1,max:1e9,step:1,default:Math.floor(Math.random()*1e9),helper:"Same seed + settings = same field every time; change it to get a different layout without touching anything else"},e,a)}
          ${this._renderField({key:"noise_scale",label:"Noise Scale",type:"number",min:.001,max:.05,step:.001,default:.01,helper:"Smaller = a few large drifting blobs; larger = many small, busy ripples"},e,a)}
          ${this._renderField({key:"num_octaves",label:"Noise Octaves",type:"number",min:1,max:8,step:1,default:4,helper:"Layers of fine detail added on top of the base shape; 1 = smooth blobs, 8 = rough, cloud-like fuzz"},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section
        header="Contour Bands"
        icon="mdi:elevation-rise"
        description="Always sliced across the full peaks-and-valleys range, regardless of Fill below"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"num_bands",label:"Band Count",type:"number",min:2,max:64,step:1,default:8,helper:"Low (2-8) = bold stepped contour lines/rings; high (32+) = a smooth, almost continuous gradient"},e,a)}
          ${this._renderField({key:"cell_size",label:"Cell Size (px)",type:"number",min:1,max:16,step:1,default:3,helper:"Sample resolution. Larger = blockier/pixelated edges but cheaper to render; smaller = crisp smooth edges but more GPU/CPU cost"},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section
        header="Fill"
        icon="mdi:water"
        description="Floods or drains a waterline over the terrain above; doesn't change the terrain itself"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"fill_level",label:"Fill Level",type:"number",min:0,max:.95,step:.05,default:0,helper:"0 = no water, full terrain visible. Raise it to flood the lowest rings: they become Fill Colour instead of their normal colour, leaving isolated nebula-like blobs at the peaks."},e,a)}
          ${this._renderField({key:"fill_color",label:"Fill Colour",type:"color",default:"",fullWidth:true,helper:'Leave empty for literal transparency (the card background shows through as "space"). Set a colour (e.g. black) to bake the void into the effect itself.'},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section
        header="Colour"
        icon="mdi:palette"
        description="What fills each contour ring above the waterline"
        ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"blend_colors",label:"Blend Between Colours",type:"boolean",default:true,helper:"On = colours (and the Fill waterline) fade smoothly. Off = every edge is a hard cutoff with no blending anywhere: flat, solid rings and a crisp shoreline, matching real contour maps and the reference site's look."},e,a)}
        </div>
        <lcards-color-list
          .hass=${this.hass}
          .colors=${e.colors||(e.color?[e.color]:[])}
          .label=${"Band Colours"}
          .description=${"One colour or several stops spread evenly across the full contour range, from lowest ring to highest"}
          @colors-changed=${t=>this._updateEffectConfig(a,"colors",t.detail.colors)}
        ></lcards-color-list>
      </lcards-form-section>
    `}_renderCascadeSection(e,a){return i`
      <!-- Grid Sizing -->
      <lcards-form-section header="Grid" icon="mdi:grid" ?expanded=${true}>
        <div class="param-grid">
          <ha-input
            type="number"
            label="Rows (blank = auto)"
            hint="Leave empty to fill card height automatically"
            min="1"
            max="50"
            step="1"
            .value=${e.num_rows??""}
            placeholder="auto"
            @input=${t=>this._updateEffectConfig(a,"num_rows",t.target.value?Number(t.target.value):null)}
          ></ha-input>
          <ha-input
            type="number"
            label="Columns (blank = auto)"
            hint="Leave empty to fill card width automatically"
            min="1"
            max="100"
            step="1"
            .value=${e.num_cols??""}
            placeholder="auto"
            @input=${t=>this._updateEffectConfig(a,"num_cols",t.target.value?Number(t.target.value):null)}
          ></ha-input>
          ${this._renderField({key:"gap",label:"Cell Gap (px)",type:"number",min:0,max:20,step:1,default:4},e,a)}
        </div>
      </lcards-form-section>

      <!-- Data Format -->
      <lcards-form-section header="Data Format" icon="mdi:numeric" ?expanded=${true}>
        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{mode:"dropdown",options:[{value:"hex",label:"Hex (A3F1, 00FF)"},{value:"digit",label:"Digit (0042, 1337)"},{value:"float",label:"Float (42.17, 3.14)"},{value:"alpha",label:"Alpha (AB, XY)"},{value:"mixed",label:"Mixed (various)"}]}}}
          .value=${e.format??"hex"}
          .label=${"Cell data format"}
          @value-changed=${t=>this._updateEffectConfig(a,"format",t.detail.value)}
        ></ha-selector>
        <ha-selector
          .hass=${this.hass}
          .selector=${{number:{min:0,max:6e4,step:500,mode:"box"}}}
          .value=${e.refresh_interval??0}
          .label=${"Refresh Interval (ms, 0 = static)"}
          .helper=${"How often to regenerate random cell values. 0 = never refresh."}
          @value-changed=${t=>this._updateEffectConfig(a,"refresh_interval",t.detail.value)}
        ></ha-selector>
      </lcards-form-section>

      <!-- Typography -->
      <lcards-form-section header="Typography" icon="mdi:format-size" ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"font_size",label:"Font Size (px)",type:"number",min:6,max:48,step:1,default:10},e,a)}
          <ha-selector
            .hass=${this.hass}
            .selector=${{text:{}}}
            .value=${e.font_family??"'Antonio', monospace"}
            .label=${"Font Family"}
            .helper=${"CSS font-family string"}
            @value-changed=${t=>this._updateEffectConfig(a,"font_family",t.detail.value)}
          ></ha-selector>
        </div>
      </lcards-form-section>

      <!-- Cascade Animation Timing -->
      <lcards-form-section header="Cascade Timing" icon="mdi:timer-outline" ?expanded=${true}>
        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{mode:"dropdown",options:[{value:"default",label:"Default (authentic LCARS rhythm)"},{value:"niagara",label:"Niagara (smooth uniform waterfall)"},{value:"fast",label:"Fast (rapid cycling)"},{value:"custom",label:"Custom (manual per-row timing)"}]}}}
          .value=${e.pattern??"default"}
          .label=${"Timing Pattern"}
          @value-changed=${t=>this._updateEffectConfig(a,"pattern",t.detail.value)}
        ></ha-selector>
        ${(e.pattern??"default")==="custom"?i`
          <lcards-message type="info" .message=${`Custom timing requires a YAML-supplied "timing" array of { duration, delay } objects, one per row. Edit this card's YAML directly to set the timing property.`}></lcards-message>
        `:""}
        <div class="param-grid">
          ${this._renderField({key:"speed_multiplier",label:"Speed Multiplier (1.0 = normal)",type:"number",min:.1,max:10,step:.1,default:1,helper:"2.0 = twice as fast, 0.5 = half speed"},e,a)}
          ${this._renderField({key:"duration",label:"Duration Override (ms, 0 = use pattern)",type:"number",min:0,max:3e4,step:100,default:0,helper:"Overrides all row durations if > 0"},e,a)}
        </div>
      </lcards-form-section>

      <!-- Cascade Colors -->
      <lcards-form-section header="Cascade Colours" icon="mdi:palette" ?expanded=${true}>
        ${[{key:"start",label:"Start Colour",helper:"Bright hold colour (dominant, ~75% of cycle)",def:"var(--lcards-blue-light, #93e1ff)"},{key:"text",label:"Middle / Text Colour",helper:"Dark snap-to colour (~10% of cycle)",def:"var(--lcards-blue-darkest, #002241)"},{key:"end",label:"End Colour",helper:"Pale fade-out colour (~10% of cycle)",def:"var(--lcards-moonlight, #dfe1e8)"}].map(t=>i`
          <div style="margin-bottom: 12px;">
            <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); margin-bottom: 8px; padding: 2px 8px;">${t.label}</div>
            <lcards-color-picker
              .hass=${this.hass}
              .value=${e.colors?.[t.key]??t.def}
              .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
              ?showPreview=${true}
              @value-changed=${r=>{const l={...e.colors??{},[t.key]:r.detail.value};this._updateEffectConfig(a,"colors",l)}}>
            </lcards-color-picker>
            <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-top: 4px; padding: 0 8px;">${t.helper}</div>
          </div>
        `)}
      </lcards-form-section>
    `}_renderColorSection(e,a,t){const r=[{key:"color",label:"Line Colour",helper:"Main line colour"}];return(e==="grid"||e==="grid-hexagonal")&&r.push({key:"color_major",label:"Major Line Colour",helper:"Leave empty to use same as main colour"}),(e==="grid"||e==="grid-diagonal"||e==="grid-hexagonal")&&r.push({key:"fill_color",label:"Fill Colour",helper:"Cell/area background fill (leave empty for transparent)"}),i`
      <lcards-form-section header="Colours" icon="mdi:palette" ?expanded=${true}>
        ${r.map(l=>this._renderColorSlot(l,a,t))}
      </lcards-form-section>
    `}_renderLevelSection(e,a){return i`
      <lcards-form-section header="Fill" icon="mdi:water" ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"fill_pct",label:"Fill %",type:"number",min:0,max:100,step:1,default:50},e,a)}
          <ha-selector
            .hass=${this.hass}
            .selector=${{select:{mode:"dropdown",options:[{value:"up",label:"Up"},{value:"down",label:"Down"},{value:"left",label:"Left"},{value:"right",label:"Right"}]}}}
            .value=${e.direction??"up"}
            .label=${"Fill Direction"}
            @value-changed=${t=>this._updateEffectConfig(a,"direction",t.detail.value)}
          ></ha-selector>
          ${this._renderField({key:"opacity",label:"Opacity",type:"number",min:0,max:1,step:.05,default:1},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section header="Colours" icon="mdi:palette" ?expanded=${true}>
        <div style="margin-bottom:12px;">
          <div style="font-size:var(--ha-font-size-m);font-weight:var(--ha-font-weight-medium);margin-bottom:8px;padding:2px 8px;">Primary Colour</div>
          <lcards-color-picker
            .hass=${this.hass}
            .value=${e.color_a??e.color??"rgba(0,200,100,0.7)"}
            .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
            ?showPreview=${true}
            @value-changed=${t=>this._updateEffectConfig(a,"color_a",t.detail.value)}
          ></lcards-color-picker>
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:var(--ha-font-size-m);font-weight:var(--ha-font-weight-medium);margin-bottom:8px;padding:2px 8px;">Secondary Colour (gradient, optional)</div>
          <lcards-color-picker
            .hass=${this.hass}
            .value=${e.color_b??""}
            .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
            ?showPreview=${true}
            @value-changed=${t=>this._updateEffectConfig(a,"color_b",t.detail.value||null)}
          ></lcards-color-picker>
        </div>
        <div class="param-grid">
          ${this._renderField({key:"gradient_crossover",label:"Gradient Crossover %",type:"number",min:0,max:100,step:5,default:80,helper:"Where colour A blends into colour B"},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section header="Primary Wave" icon="mdi:sine-wave" ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"wave_height",label:"Wave Height (px)",type:"number",min:0,max:30,step:1,default:4},e,a)}
          ${this._renderField({key:"wave_count",label:"Wave Count",type:"number",min:1,max:20,step:1,default:4},e,a)}
          ${this._renderField({key:"wave_speed",label:"Wave Speed (px/s)",type:"number",min:-100,max:100,step:5,default:20},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section header="Secondary Wave" icon="mdi:sine-wave" ?expanded=${false}>
        <div class="param-grid">
          ${this._renderField({key:"wave2_height",label:"Wave 2 Height (px)",type:"number",min:0,max:30,step:1,default:0},e,a)}
          ${this._renderField({key:"wave2_count",label:"Wave 2 Count",type:"number",min:1,max:20,step:1,default:5},e,a)}
          ${this._renderField({key:"wave2_speed",label:"Wave 2 Speed (px/s)",type:"number",min:-100,max:100,step:5,default:-15},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section header="Sloshing" icon="mdi:waves" ?expanded=${false}>
        <div class="param-grid">
          ${this._renderField({key:"slosh_amount",label:"Slosh Amount",type:"number",min:0,max:1,step:.05,default:0,helper:"Tilt, 0 to 1 (0 = no sloshing)"},e,a)}
          ${this._renderField({key:"slosh_period",label:"Slosh Period (s)",type:"number",min:.5,max:10,step:.5,default:3},e,a)}
        </div>
      </lcards-form-section>

      <lcards-form-section header="Edge Glow" icon="mdi:flare" ?expanded=${false}>
        <div class="param-grid">
          <ha-selector
            .hass=${this.hass}
            .selector=${{boolean:{}}}
            .value=${e.edge_glow??true}
            .label=${"Enable Edge Glow"}
            @value-changed=${t=>this._updateEffectConfig(a,"edge_glow",t.detail.value)}
          ></ha-selector>
          ${this._renderField({key:"edge_glow_width",label:"Glow Width (px)",type:"number",min:1,max:30,step:1,default:6},e,a)}
        </div>
        ${_({key:"edge_glow_color"},e,"level",this._normalizedConfig.effects[a])?i`<div style="margin-top:12px;">
          <div style="font-size:var(--ha-font-size-m);font-weight:var(--ha-font-weight-medium);margin-bottom:8px;padding:2px 8px;">Glow Colour</div>
          <lcards-color-picker
            .hass=${this.hass}
            .value=${e.edge_glow_color??"rgba(255,255,255,0.7)"}
            .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
            ?showPreview=${true}
            @value-changed=${t=>this._updateEffectConfig(a,"edge_glow_color",t.detail.value)}
          ></lcards-color-picker>
        </div>`:f}
      </lcards-form-section>
    `}_renderImageBackgroundSection(e,a){const t=e.source??e.url??"";return i`
      <lcards-form-section header="Image" icon="mdi:image" ?expanded=${true}>
        <div class="param-grid">
          <lcards-asset-source-picker .hass=${this.hass} .value=${t}
            .label=${"Image Source"} .assetLabel=${"Built-in Image"}
            .assetHelper=${"Images and SVGs registered in the Asset Library"}
            .customLabel=${"Image URL"}
            .customHelper=${"Path to image: /local/images/room.jpg · https://… · or a template: {entity.attributes.entity_picture}"}
            .mediaHelper=${"Browse or upload an image via the Home Assistant media library"}
            @value-changed=${r=>{r.stopPropagation(),this._updateEffectConfig(a,"source",r.detail.value)}}
            style="grid-column: 1 / -1"
          ></lcards-asset-source-picker>

          <!-- Size -->
          <ha-selector
            .hass=${this.hass}
            .selector=${{select:{mode:"dropdown",options:[{value:"cover",label:"Cover (fill, may crop)"},{value:"contain",label:"Contain (fit, may letterbox)"},{value:"fill",label:"Fill (stretch to canvas)"}]}}}
            .value=${e.size??"cover"}
            .label=${"Size"}
            .helper=${"How the image is scaled to fit the card background"}
            @value-changed=${r=>this._updateEffectConfig(a,"size",r.detail.value)}
          ></ha-selector>

          <!-- Position -->
          <ha-selector
            .hass=${this.hass}
            .selector=${{text:{}}}
            .value=${e.position??"center"}
            .label=${"Position"}
            .helper=${'CSS background-position value, e.g. "center", "top left", "50% 20%"'}
            @value-changed=${r=>this._updateEffectConfig(a,"position",r.detail.value)}
          ></ha-selector>

          <!-- Opacity -->
          ${this._renderField({key:"opacity",label:"Opacity",type:"number",min:0,max:1,step:.05,default:1},e,a)}

          <!-- Repeat/Tile -->
          ${this._renderField({key:"repeat",label:"Tile / Repeat",type:"boolean",default:false},e,a)}
        </div>
      </lcards-form-section>
    `}_renderTexturePresetSection(e,a,t){const r=e==="plasma",l=["fluid","plasma","flow","scanlines"].includes(e);return i`
      <lcards-form-section header="Colour" icon="mdi:palette" ?expanded=${true}>
        ${r?i`
          <div style="margin-bottom:12px;">
            <div style="font-size:var(--ha-font-size-m);font-weight:var(--ha-font-weight-medium);margin-bottom:8px;padding:2px 8px;">Colour A</div>
            <lcards-color-picker
              .hass=${this.hass}
              .value=${a.color_a??"rgba(80,0,255,0.9)"}
              .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
              ?showPreview=${true}
              @value-changed=${s=>this._updateEffectConfig(t,"color_a",s.detail.value)}
            ></lcards-color-picker>
          </div>
          <div style="margin-bottom:12px;">
            <div style="font-size:var(--ha-font-size-m);font-weight:var(--ha-font-weight-medium);margin-bottom:8px;padding:2px 8px;">Colour B</div>
            <lcards-color-picker
              .hass=${this.hass}
              .value=${a.color_b??"rgba(255,40,120,0.9)"}
              .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
              ?showPreview=${true}
              @value-changed=${s=>this._updateEffectConfig(t,"color_b",s.detail.value)}
            ></lcards-color-picker>
          </div>
        `:i`
          <lcards-color-picker
            .hass=${this.hass}
            .value=${a.color??S[e]?.defaults?.color??"rgba(100,180,255,0.8)"}
            .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
            ?showPreview=${true}
            @value-changed=${s=>this._updateEffectConfig(t,"color",s.detail.value)}
          ></lcards-color-picker>
        `}
      </lcards-form-section>

      <lcards-form-section header="Parameters" icon="mdi:tune" ?expanded=${true}>
        <div class="param-grid">
          ${["fluid","plasma","flow"].includes(e)?this._renderField({key:"base_frequency",label:"Base Frequency",type:"number",min:.001,max:.1,step:.001,default:.01,helper:"Lower = larger features"},a,t):""}
          ${e==="fluid"?this._renderField({key:"num_octaves",label:"Noise Octaves",type:"number",min:1,max:8,step:1,default:4},a,t):""}
          ${e==="flow"?this._renderField({key:"wave_scale",label:"Wave Scale",type:"number",min:1,max:30,step:1,default:8},a,t):""}
          ${e==="shimmer"?i`
            ${this._renderField({key:"highlight_width",label:"Highlight Width (fraction)",type:"number",min:.05,max:.8,step:.05,default:.35},a,t)}
            ${this._renderField({key:"speed",label:"Sweep Speed",type:"number",min:.1,max:10,step:.1,default:2.5},a,t)}
            ${this._renderField({key:"angle",label:"Angle (degrees)",type:"number",min:-90,max:90,step:5,default:30},a,t)}
          `:""}
          ${e==="scanlines"?i`
            ${this._renderField({key:"line_spacing",label:"Line Spacing (px)",type:"number",min:1,max:20,step:1,default:4},a,t)}
            ${this._renderField({key:"line_width",label:"Line Width (px)",type:"number",min:.5,max:5,step:.5,default:1.5},a,t)}
            <ha-selector
              .hass=${this.hass}
              .selector=${{select:{mode:"dropdown",options:[{value:"horizontal",label:"Horizontal"},{value:"vertical",label:"Vertical"}]}}}
              .value=${a.direction??"horizontal"}
              .label=${"Direction"}
              @value-changed=${s=>this._updateEffectConfig(t,"direction",s.detail.value)}
            ></ha-selector>
          `:""}
          ${this._renderField({key:"opacity",label:"Opacity",type:"number",min:0,max:1,step:.05,default:1},a,t)}
        </div>
      </lcards-form-section>

      ${l?i`
        <lcards-form-section header="Scrolling" icon="mdi:arrow-all" ?expanded=${false}>
          <div class="param-grid">
            ${this._renderField({key:"scroll_speed_x",label:"Scroll Speed X (px/s)",type:"number",min:-200,max:200,step:5,default:0},a,t)}
            ${this._renderField({key:"scroll_speed_y",label:"Scroll Speed Y (px/s)",type:"number",min:-200,max:200,step:5,default:0},a,t)}
          </div>
        </lcards-form-section>
      `:""}
    `}_renderSolidSection(e,a){return i`
      <lcards-form-section header="Colour" icon="mdi:palette" ?expanded=${true}>
        <lcards-color-picker
          .hass=${this.hass}
          .value=${e.color??"rgba(0, 0, 0, 0.4)"}
          .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
          ?showPreview=${true}
          @value-changed=${t=>this._updateEffectConfig(a,"color",t.detail.value)}
        ></lcards-color-picker>
      </lcards-form-section>

      <lcards-form-section header="Parameters" icon="mdi:tune" ?expanded=${true}>
        <div class="param-grid">
          ${this._renderField({key:"opacity",label:"Opacity",type:"number",min:0,max:1,step:.05,default:1},e,a)}
        </div>
      </lcards-form-section>
    `}_withFollow(e,a,t,r,l,s,o={}){return D(`background.${e}.${a}`,r,l,{kind:t,hass:this.hass,low:o.min,high:o.max,write:h(c=>this._updateEffectConfig(e,a,c),"write"),unlink:h(()=>this._updateEffectConfig(e,a,void 0),"unlink")},s)}_renderField(e,a,t){if(!_(e,a,this._normalizedConfig.effects[t]?.preset,this._normalizedConfig.effects[t]))return f;const r=a[e.key]??j(e,this._normalizedConfig.effects[t]?.preset);if(e.type==="color")return this._withFollow(t,e.key,"color",e.label??e.key,a[e.key]??r,i`
        <lcards-color-picker
          .hass=${this.hass}
          .value=${r}
          .variablePrefixes=${["--lcards-","--lcars-","--cblcars-"]}
          ?showPreview=${true}
          @value-changed=${s=>this._updateEffectConfig(t,e.key,s.detail.value)}
        ></lcards-color-picker>
      `);if(e.type==="list")return i`
        <ha-selector
          .hass=${this.hass}
          .selector=${{text:{}}}
          .value=${Array.isArray(r)?r.join(", "):""}
          .label=${e.label}
          .helper=${e.helper}
          @value-changed=${s=>{const o=String(s.detail.value??"").split(",").map(c=>c.trim()).filter(Boolean).map(Number);o.some(c=>!Number.isFinite(c))||this._updateEffectConfig(t,e.key,o.length?o:void 0)}}
        ></ha-selector>
      `;const l=i`
      <ha-selector
        .hass=${this.hass}
        .selector=${this._getFieldSelector(e)}
        .value=${r}
        .label=${e.label}
        .helper=${e.helper}
        @value-changed=${s=>this._updateEffectConfig(t,e.key,s.detail.value)}
      ></ha-selector>
    `;return e.type==="number"?this._withFollow(t,e.key,"number",e.label??e.key,a[e.key]??r,l,e):l}_renderEntityBindingNote(){return i`
      <p class="info-guide-tip"><strong>Follow an entity:</strong> a number or colour parameter can track an entity (speed to brightness,
        say): use the link button beside it, or write it in this card's YAML. <code>map_range</code> is the usual way; a template is the advanced one.</p>
      <pre class="info-guide-example">scroll_speed_x: { map_range: { attribute: brightness, input: [0, 255], output: [-200, 200] } }
fill_pct: "[[[return entity.attributes.brightness / 2.55]]]"</pre>
    `}_renderZoomSection(e,a){const t=e.zoom||{},r=t&&Object.keys(t).length>0;return i`
      <div class="zoom-section">
        <div class="zoom-header">
          <div class="zoom-title">
            <ha-icon icon="mdi:magnify-expand"></ha-icon>
            <span>Zoom Effect (3D Depth)</span>
          </div>
          <ha-switch
            .checked=${r}
            @change=${l=>this._toggleZoom(a,l.target.checked)}
          ></ha-switch>
        </div>

        ${r?i`
          <div class="param-grid">
            <ha-selector
              .hass=${this.hass}
              .selector=${{number:{min:2,max:10,step:1,mode:"slider"}}}
              .value=${t.layers??4}
              .label=${"Zoom Layers"}
              .helper=${"Number of scaled instances (more = smoother but slower)"}
              @value-changed=${l=>this._updateZoomConfig(a,"layers",l.detail.value)}
            ></ha-selector>

            <ha-selector
              .hass=${this.hass}
              .selector=${{number:{min:.1,max:1,step:.1,mode:"slider"}}}
              .value=${t.scale_from??.5}
              .label=${"Scale From"}
              .helper=${"Starting scale (0.5 = half size)"}
              @value-changed=${l=>this._updateZoomConfig(a,"scale_from",l.detail.value)}
            ></ha-selector>

            <ha-selector
              .hass=${this.hass}
              .selector=${{number:{min:1,max:5,step:.1,mode:"slider"}}}
              .value=${t.scale_to??2}
              .label=${"Scale To"}
              .helper=${"Ending scale (2.0 = double size)"}
              @value-changed=${l=>this._updateZoomConfig(a,"scale_to",l.detail.value)}
            ></ha-selector>

            <ha-selector
              .hass=${this.hass}
              .selector=${{number:{min:5,max:60,step:1,mode:"slider"}}}
              .value=${t.duration??15}
              .label=${"Duration (seconds)"}
              .helper=${"Full zoom cycle duration"}
              @value-changed=${l=>this._updateZoomConfig(a,"duration",l.detail.value)}
            ></ha-selector>

            <ha-selector
              .hass=${this.hass}
              .selector=${{number:{min:0,max:100,step:5,mode:"slider"}}}
              .value=${t.opacity_fade_in??15}
              .label=${"Fade In (%)"}
              .helper=${"Opacity fade-in threshold"}
              @value-changed=${l=>this._updateZoomConfig(a,"opacity_fade_in",l.detail.value)}
            ></ha-selector>

            <ha-selector
              .hass=${this.hass}
              .selector=${{number:{min:0,max:100,step:5,mode:"slider"}}}
              .value=${t.opacity_fade_out??75}
              .label=${"Fade Out (%)"}
              .helper=${"Opacity fade-out threshold"}
              @value-changed=${l=>this._updateZoomConfig(a,"opacity_fade_out",l.detail.value)}
            ></ha-selector>
          </div>
        `:""}
      </div>
    `}_getPresetOptions(){return Object.entries(m).map(([e,a])=>({value:e,label:`${a.name} - ${a.description}`}))}_hasCanvasVersion(e){const a=m[e];return a?.renderer==="webgl"&&!!(a.fallback||a.createWebGLEffects)}_getPresetHelp(e){return m[e]?.description||""}_getPresetIcon(e){return{grid:"mdi:grid","grid-diagonal":"mdi:grid-large","grid-hexagonal":"mdi:hexagon-multiple",starfield:"mdi:star-circle",nebula:"mdi:cloud","contour-field":"mdi:elevation-rise",cascade:"mdi:format-columns",level:"mdi:water",fluid:"mdi:waves",plasma:"mdi:fire",flow:"mdi:wave",shimmer:"mdi:shimmer",scanlines:"mdi:television-classic",image:"mdi:image",solid:"mdi:square-rounded","matrix-scan":"mdi:blur",helix:"mdi:dna"}[e]||"mdi:blur"}_getFieldSelector(e){switch(e.type){case"number":return{number:{min:e.min,max:e.max,step:e.step,mode:"slider"}};case"color":return{text:{}};case"boolean":return{boolean:{}};case"select":return{select:{mode:"dropdown",options:e.options.map(a=>({value:a,label:a}))}};default:return{text:{}}}}_getEffectDetails(e){const a=e.config||{},t=e.preset||"grid",r=[];if(a.line_spacing&&r.push(`spacing: ${a.line_spacing}px`),a.hex_radius&&r.push(`radius: ${a.hex_radius}px`),a.color&&r.push(`color: ${a.color}`),e.zoom&&r.push(`zoom: ${e.zoom.layers||4} layers`),t==="cascade"&&(a.format&&r.push(`format: ${a.format}`),a.pattern&&r.push(`pattern: ${a.pattern}`)),t==="contour-field"&&(a.num_bands!==void 0&&r.push(`bands: ${a.num_bands}`),a.cell_size!==void 0&&r.push(`cell: ${a.cell_size}px`),a.fill_level!==void 0&&r.push(`fill: ${a.fill_level}`),a.blend_colors===false&&r.push("solid bands")),t==="level"&&(a.fill_pct!==void 0&&r.push(`fill: ${a.fill_pct}%`),a.direction&&r.push(`dir: ${a.direction}`),a.edge_glow===false&&r.push("glow: off")),["fluid","plasma","flow","shimmer","scanlines"].includes(t)&&a.opacity!==void 0&&a.opacity!==1&&r.push(`opacity: ${a.opacity}`),t==="image"){const l=a.source??a.url??"";l.startsWith("builtin:")?r.push(l.slice(8)):l?r.push(l.split("/").pop()||l):r.push("no source")}return r.join(" • ")||"No configuration"}_toggleExpanded(e){this._expandedEffects={...this._expandedEffects,[e]:!this._expandedEffects[e]}}_addEffect(){const e={preset:"grid",config:{}},{effects:a,inset:t}=this._normalizedConfig,r=[...a,e];this._expandedEffects={...this._expandedEffects,[r.length-1]:true},this._emitChange(r,t)}_duplicateEffect(e,a){e.stopPropagation();const{effects:t,inset:r}=this._normalizedConfig,l=JSON.parse(JSON.stringify(t[a])),s=[...t];s.splice(a+1,0,l),this._expandedEffects={...this._expandedEffects,[a+1]:true},this._emitChange(s,r)}_deleteEffect(e,a){e.stopPropagation();const{effects:t,inset:r}=this._normalizedConfig,l=t.filter((o,c)=>c!==a),s={};Object.keys(this._expandedEffects).forEach(o=>{const c=parseInt(o);c<a?s[c]=this._expandedEffects[c]:c>a&&(s[c-1]=this._expandedEffects[c])}),this._expandedEffects=s,this._emitChange(l,r)}_updateEffect(e,a,t){const{effects:r,inset:l}=this._normalizedConfig,s=[...r];s[e]={...s[e],[a]:t},t===void 0&&delete s[e][a],a==="preset"&&(s[e].config=this._getDefaultConfig(t)),this._emitChange(s,l)}_updateEffectConfig(e,a,t){const{effects:r,inset:l}=this._normalizedConfig,s=[...r],o={...s[e].config,[a]:t};t===void 0&&delete o[a],s[e]={...s[e],config:o},this._emitChange(s,l)}_toggleZoom(e,a){const{effects:t,inset:r}=this._normalizedConfig,l=[...t];a?l[e].zoom={layers:4,scale_from:.5,scale_to:2,duration:15,opacity_fade_in:15,opacity_fade_out:75}:delete l[e].zoom,this._emitChange(l,r)}_updateZoomConfig(e,a,t){const{effects:r,inset:l}=this._normalizedConfig,s=[...r];s[e]={...s[e],zoom:{...s[e].zoom,[a]:t}},this._emitChange(s,l)}_getDefaultConfig(e){switch(e){case"grid":case"grid-diagonal":case"grid-hexagonal":return{};case"starfield":return{seed:Math.floor(Math.random()*1e9)};case"nebula":return{seed:Math.floor(Math.random()*1e9)};case"scanlines":return{color:"rgba(255,255,255,0.15)"};case"cascade":return{format:"mixed",pattern:"default",font_size:24,gap:12};case"contour-field":return{seed:Math.floor(Math.random()*1e9),noise_scale:.005,num_octaves:2,num_bands:5,cell_size:1,blend_colors:true,fill_level:.45,fill_color:"alpha(var(--lcars-midnight-blue), 0.30)",colors:["alpha(#130b81, 0.08)","alpha(#130b81, 0.25)","alpha(#130b81, 0.42)","alpha(#130b81, 0.62)","alpha(#130b81, 0.80)"],scroll_speed_x:-3,scroll_speed_y:.45};default:return{}}}_handleDragStart(e,a){this._draggedIndex=a,e.dataTransfer&&(e.dataTransfer.effectAllowed="move"),e.dataTransfer.setData("text/html",e.target.innerHTML)}_handleDragEnd(e){this._draggedIndex=null,this.shadowRoot?.querySelectorAll(".effect-item").forEach(a=>{a.classList.remove("drag-over")})}_handleDragOver(e,a){e.preventDefault(),e.dataTransfer&&(e.dataTransfer.dropEffect="move");const t=this.shadowRoot?.querySelectorAll(".effect-item")??[];t.forEach(r=>r.classList.remove("drag-over")),t[a]?.classList.add("drag-over")}_handleDrop(e,a){e.preventDefault(),e.stopPropagation();const t=this._draggedIndex;if(t===null||t===a)return;const{effects:r,inset:l}=this._normalizedConfig,s=[...r],[o]=s.splice(t,1);s.splice(a,0,o);const c={};Object.keys(this._expandedEffects).forEach(n=>{const u=parseInt(n);let p=u;u===t?p=a:t<a&&u>t&&u<=a?p=u-1:t>a&&u>=a&&u<t&&(p=u+1),c[p]=this._expandedEffects[n]}),this._expandedEffects=c,this._draggedIndex=null,this.shadowRoot?.querySelectorAll(".effect-item").forEach(n=>{n.classList.remove("drag-over")}),this._emitChange(s,l)}_emitChange(e,a,t){const r=t!==void 0?t:this._normalizedConfig.fps,l=a!=null,s=r!=null,o=l||s?{...s&&{fps:r},...l&&{inset:a},effects:e}:e;E.debug("[BackgroundAnimationEditor] Effects changed",o),this.dispatchEvent(new CustomEvent("effects-changed",{detail:{value:o},bubbles:true,composed:true}))}};h($,"LCARdSBackgroundAnimationEditor");let b=$;customElements.get("lcards-background-animation-editor")||customElements.define("lcards-background-animation-editor",b);
//# sourceMappingURL=lcards-background-animation-editor-_3ibJALS.js.map
