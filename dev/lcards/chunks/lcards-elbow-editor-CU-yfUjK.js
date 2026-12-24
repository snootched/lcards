var de=Object.defineProperty;var C=(T,e)=>de(T,"name",{value:e,configurable:true});import{l as G,v as ce,m as ae,o as re,h as he,b as i,w as ue,x as me,y as ge,z as J,A as ne,C as fe,D as I,E as Q}from"./lcards-main-DwGTr9sB.js";import{a as pe,L as Z,r as be}from"./LCARdSBaseEditor-DTEv-Ma0.js";import{e as _e}from"./lcards-shape-texture-editor-DXMYj8-N.js";import{c as $e,y as ve}from"./lcards-yaml-editor-I_tgmrOx.js";import{r as oe}from"./lcards-sound-source-selector-C3vtF4OW.js";import"./lcards-form-section-BuyXo6GG.js";import"./lcards-color-picker-C8Olu9zP.js";import"./lcards-multi-action-editor-Dn6SnaZA.js";import"./lcards-padding-editor-bffkOj3t.js";import"./lcards-filter-editor-CPCOvvmi.js";import"./lcards-background-animation-editor-_3ibJALS.js";const xe=[["top","Top"],["bottom","Bottom"],["left","Left"],["right","Right"]];function ye(T={}){return{body:T.type==="frame"?"Body (interior)":ie(T.type)?"Body (the bar)":"Body (open area)",full:"Full (entire card)",...we(T)}}C(ye,"elbowEditorZones");function ie(T){return String(T||"").startsWith("bar-")}C(ie,"isBarType");function we(T){const e=T.type||"header-left",t=T.style||"simple";if(ie(e))return{};if(e==="frame"){const a=T.frame||{},r={};for(const[n,u]of xe){const o=a[n]||{},p=o.bar_width??o.bar_height??o.thickness;o.enabled===false||p===0||(r[n]=u)}return r}return t==="segmented"?{outer_vertical_bar:"Outer Vertical Bar",inner_vertical_bar:"Inner Vertical Bar",outer_horizontal_bar:"Outer Horizontal Bar",inner_horizontal_bar:"Inner Horizontal Bar"}:e.endsWith("-open")?{horizontal_bar:"Horizontal Bar"}:e.endsWith("-contained")?{left_bar:"Left Bar",right_bar:"Right Bar",horizontal_bar:"Horizontal Bar"}:{vertical_bar:"Vertical Bar",horizontal_bar:"Horizontal Bar"}}C(we,"shapeZones");const te=class te2 extends pe{static get properties(){return{...super.properties,_liveOuterCurve:{type:Number,state:true},_liveInnerCurve:{type:Number,state:true},_liveSegOuterOC:{type:Number,state:true},_liveSegOuterIC:{type:Number,state:true},_liveSegInnerOC:{type:Number,state:true},_liveSegInnerIC:{type:Number,state:true},_segCurveTab:{type:String,state:true}}}constructor(){super(),this.cardType="elbow",this._cardElement=null,this._symbioCardPickerDialogRef=null,this._symbioCardEditorDialogRef=null,this._yamlDebounceTimer=null,this._cssDebounceTimer=null,this._liveOuterCurve=null,this._liveInnerCurve=null,this._liveSegOuterOC=null,this._liveSegOuterIC=null,this._liveSegInnerOC=null,this._liveSegInnerIC=null,this._segCurveTab="outer"}firstUpdated(){super.firstUpdated?.({}),this._tryFindCardElement()}_tryFindCardElement(){let e=0;const t=10,a=C(()=>{e++,this._findCardElement(),!this._cardElement&&e<t&&requestAnimationFrame(a)},"tryFind");requestAnimationFrame(a)}_findCardElement(){const e=`lcards-${this.cardType}`;if(this._cardElement?.isConnected)return;let t=null;const a=this.closest(".wrapper");if(a){const r=a.getRootNode();if(r instanceof ShadowRoot){const n=r.host;if(n){const u=n.parentElement;if(u){const o=u.parentElement;if(o){const p=o.querySelector(".element-preview");if(p){const l=C((m,y=0)=>{if(y>5)return null;const x=m.querySelector(e);if(x)return x;const k=m.querySelectorAll("*");for(const g of k)if(g.shadowRoot){const d=l(g.shadowRoot,y+1);if(d)return d}return null},"searchInShadows");t=p.querySelector(e)||l(p)}}}}}}if(!t&&(t=document.querySelector(e),!t)){for(const r of document.querySelectorAll("*"))if(r.shadowRoot&&(t=r.shadowRoot.querySelector(e),t))break}t&&t!==this._cardElement&&(this._cardElement=t,this.requestUpdate())}connectedCallback(){super.connectedCallback?.(),this._boundHandleCardPickerResult=this._handleSymbiontCardPickerResult.bind(this),document.addEventListener("lcards-symbiont-card-picker-result",this._boundHandleCardPickerResult)}disconnectedCallback(){super.disconnectedCallback?.(),this._boundHandleCardPickerResult&&document.removeEventListener("lcards-symbiont-card-picker-result",this._boundHandleCardPickerResult),this._symbioCardPickerDialogRef&&(this._symbioCardPickerDialogRef.remove(),this._symbioCardPickerDialogRef=null),this._symbioCardEditorDialogRef&&(this._symbioCardEditorDialogRef.remove(),this._symbioCardEditorDialogRef=null),clearTimeout(this._yamlDebounceTimer??void 0),clearTimeout(this._cssDebounceTimer??void 0)}static get styles(){return[super.styles,_e]}_getTabDefinitions(){return[{label:"Config",content:C(()=>this._renderFromConfig(this._getConfigTabConfig()),"content")},{label:"Elbow Design",content:C(()=>this._renderElbowDesignTab(),"content")},{label:"Zones",content:C(()=>this._renderZonesTab(),"content")},{label:"Text",content:C(()=>this._renderTextTab(),"content")},{label:"Symbiont",content:C(()=>this._renderSymbiontTab(),"content")},{label:"Actions",content:C(()=>this._renderActionsTab(),"content")},{label:"Effects",content:C(()=>this._renderEffectsTab(),"content")},{label:"Sound",content:C(()=>this._renderSoundTab(["card_tap","card_hold","card_double_tap","card_hover","card_denied","toggle_on","toggle_off"]),"content")},...this._getUtilityTabs()]}async _openSymbiontCardPicker(){if(!customElements.get("hui-card-picker")){G.warn('[ElbowEditor] hui-card-picker not loaded yet. Click "Add Card" on the dashboard once to prime it, then try again.'),ce({title:"Card picker not ready",message:"Home Assistant hasn’t loaded its card picker yet. On any dashboard, click “Add card” once (you can cancel it), then come back and try again."});return}this._symbioCardPickerDialogRef&&(this._symbioCardPickerDialogRef.remove(),this._symbioCardPickerDialogRef=null);const e=document.createElement("ha-dialog");e.headerTitle="Select Symbiont Card Type",this._symbioCardPickerDialogRef=e,ae(e,this),e.open=true,await e.updateComplete;const t=document.createElement("hui-card-picker");t.hass=this.hass,t.lovelace=this._getSymbiontLovelace(),t.style.cssText="padding: 24px; display: block;",e.appendChild(t),await new Promise(a=>setTimeout(a,100)),t.requestUpdate?.(),t.updateComplete&&await t.updateComplete,t.addEventListener("config-changed",a=>{const r=a.detail?.config;G.debug("[ElbowEditor] Symbiont card type selected:",r?.type),document.dispatchEvent(new CustomEvent("lcards-symbiont-card-picker-result",{detail:{config:r}})),e.open=false}),re(e,()=>{e.remove(),this._symbioCardPickerDialogRef===e&&(this._symbioCardPickerDialogRef=null)})}_handleSymbiontCardPickerResult(e){const t=e.detail?.config;t&&(G.debug("[ElbowEditor] Applying symbiont card config from picker:",t.type),this._setConfigValue("symbiont.card",t))}async _openSymbiontCardEditor(){const e=this.config?.symbiont?.card;if(!e?.type)return;if(!customElements.get("hui-card-element-editor")){G.warn("[ElbowEditor] hui-card-element-editor not available yet");return}this._symbioCardEditorDialogRef&&(this._symbioCardEditorDialogRef.remove(),this._symbioCardEditorDialogRef=null);const t=document.createElement("ha-dialog");t.headerTitle=`Edit: ${e.type}`,t.setAttribute("prevent-scrim-close",""),this._symbioCardEditorDialogRef=t;const a=document.createElement("div");a.style.cssText="padding: 16px; min-height: 300px; min-width: 420px; box-sizing: border-box;";const r=document.createElement("hui-card-element-editor");r.hass=this.hass,r.lovelace=this._getSymbiontLovelace(),r.value=JSON.parse(JSON.stringify(e));let n=JSON.parse(JSON.stringify(e));r.addEventListener("config-changed",p=>{p.detail?.config&&typeof p.detail.config=="object"&&p.detail.config.type&&(n=p.detail.config)}),r.addEventListener("value-changed",p=>{p.detail?.value&&typeof p.detail.value=="object"&&p.detail.value.type&&(n=p.detail.value)}),a.appendChild(r),t.appendChild(a);const u=document.createElement("ha-button");u.textContent="Cancel",u.setAttribute("appearance","plain"),u.addEventListener("click",()=>{t.open=false});const o=document.createElement("ha-button");o.textContent="Save",o.setAttribute("variant","brand"),o.addEventListener("click",()=>{n?.type&&(this._setConfigValue("symbiont.card",JSON.parse(JSON.stringify(n))),G.debug("[ElbowEditor] Symbiont card config saved from editor:",n.type)),t.open=false}),t.appendChild(he({secondary:[u],primary:[o]})),re(t,()=>{t.remove(),this._symbioCardEditorDialogRef===t&&(this._symbioCardEditorDialogRef=null)}),ae(t,this),setTimeout(()=>{t.open=true},10),G.debug("[ElbowEditor] Opened symbiont card editor dialog for:",e.type)}_getSymbiontLovelace(){let e=this.lovelace?.config||this.lovelace||{};return e.views||(e={...e,views:[]}),e.views.length===0&&(e={...e,views:[{title:"Home",path:"home",cards:[]}]}),e}_getElbowComponent(e){return window.lcards?.core?.componentManager?.getComponent(e)}_getElbowComponentEntries(){const e=window.lcards?.core?.componentManager;return e?e.getComponentsByType("elbow").map(t=>[t,e.getComponent(t)]):[]}_getConfigTabConfig(){const e=this.config.elbow?.type||"header-left",t=this._getElbowStyle(),n=(this._getElbowComponent(e)?.features||["simple"]).includes("segmented"),u=[{value:"simple",label:"Simple (single elbow)"}];return n&&u.push({value:"segmented",label:"Segmented (Picard-style double)"}),[...this._buildConfigTab({infoMessage:"Configure your LCARS elbow card. Elbows are positioned borders with rounded corners that create the iconic LCARS interface aesthetic.",modeSections:[{type:"section",header:"Elbow Configuration",description:"Choose elbow position and style",icon:"mdi:vector-polyline",expanded:false,outlined:true,children:[{type:"custom",render:C(()=>i`
                                ${this._renderFieldWithHandler("elbow.type",{label:"Elbow Position",helper:"Position of the elbow corner on the card",value:e,selectorOverride:{select:{mode:"dropdown",options:this._getElbowComponentEntries().map(([o,p])=>({value:o,label:p.metadata?.name||o}))}}},o=>this._handleElbowTypeChange(o))}

                                ${this._renderFieldWithHandler("elbow.style",{label:"Elbow Style",helper:n?t==="simple"?"Simple: Single elbow with one curve":"Segmented: Double concentric elbows with gap (TNG aesthetic)":"This component only supports simple style",value:t,disabled:!n,selectorOverride:{select:{mode:"dropdown",options:u}}},o=>this._handleStyleChange(o))}
                            `,"render")}]},{type:"section",header:"Entity",description:"Entity to observe and attribute for state range conditions",icon:"mdi:home-automation",expanded:false,outlined:true,children:[{type:"custom",render:C(()=>i`
                                ${this._renderFieldWithHandler("entity",{label:"Entity",helper:"[Optional] Entity whose state drives colour and icon changes",value:this.config?.entity||"",selectorOverride:{entity:{}}},o=>{o?this._setConfigValue("entity",o):this._removeConfigPath("entity")})}
                            `,"render")},{type:"custom",render:C(()=>this._renderRangesAttributeSelector(),"render")},{type:"custom",render:C(()=>this._renderStateAttributeSelector(),"render")},{type:"custom",render:C(()=>this._renderStateClassificationElseSelector(),"render")}]}],basicFields:[{path:"id",label:"Card ID",helper:"[Optional] Custom ID for targeting with rules and animations"},{path:"tags",label:"Tags",helper:"Select existing tags or type new ones for rule targeting"}],showBasicSection:true,basicSectionHeader:"Card Identification"}),{type:"section",header:"Sizing",description:"Override card dimensions: useful in stacks, overlays, or any auto-height container",icon:"mdi:resize",expanded:false,outlined:true,children:[{type:"grid",columns:2,children:[{type:"field",path:"height"},{type:"field",path:"width"},{type:"field",path:"min_height"},{type:"field",path:"min_width"},{type:"field",path:"max_height"},{type:"field",path:"max_width"},{type:"field",path:"overflow"},{type:"field",path:"z_index"},{type:"field",path:"overflow_x"},{type:"field",path:"overflow_y"}]},{type:"custom",render:C(()=>this._renderLayoutCardHint(),"render")}]}]}_renderElbowDesignTab(){const e=this.config.elbow?.type||"header-left",t=this._getElbowStyle();return e==="frame"?this._renderFrameDesign():t==="segmented"?this._renderSegmentedDesign():this._renderSimpleDesign()}_renderFrameDesign(){const e=this.config.elbow?.frame||{},t=this._getElbowStyle(),a=t==="segmented",r=e.bar_width??90,n=e.bar_height??r,u=e.outer_curve??Math.round(r/2),o=e.inner_curve??Math.round(u/2),p=C(s=>{const _=e[s]||{},h=_.bar_width??_.bar_height??_.thickness;return h!==void 0?h:s==="top"||s==="bottom"?n:r},"sideThickness"),l=C(s=>(e[s]||{}).enabled!==false,"sideEnabled"),m=e.segments?.inner_frame||{},y=m.bar_width??28,x=m.bar_height??y,k=m.outer_curve??Math.round(y/2),g=m.inner_curve??Math.round(k/2),d=e.segments?.gap??4,b=ue(e,t).corners,S=C(s=>e.corners?.[s]?.outer_curve??b[s]?.outer??u,"cornerOuter"),v=C(s=>e.corners?.[s]?.inner_curve??b[s]?.inner??o,"cornerInner"),c=C((s,_,h,{min:w=0,max:R=250,mode:N="slider",helper:W=void 0,style:P=""}={})=>{const L=this._getConfigValue(s),A=this._isCssExpr(L)?this._renderCssField(_,L,s,typeof h=="number"?h:void 0):Z.renderField(this,s,{label:_,helper:W,value:h,selectorOverride:{number:{min:w,max:R,step:1,mode:N,unit_of_measurement:"px"}}});return P?i`<div style=${P}>${A}</div>`:A},"lengthField"),F=C((s,_)=>i`
            <div style="display: flex; align-items: center; gap: 12px; padding: 4px 0;">
                <div style="flex: 0 0 140px;">
                    ${Z.renderField(this,`elbow.frame.${s}.enabled`,{label:_,value:l(s)})}
                </div>
                ${l(s)?c(`elbow.frame.${s}.${s==="top"||s==="bottom"?"bar_height":"bar_width"}`,"Thickness (px)",p(s),{min:1,max:500,mode:"box",style:"flex: 1;"}):""}
            </div>
        `,"renderSideRow"),f=C((s,_)=>{const h=s.includes("right")&&!l("right")||s.includes("left")&&!l("left")||s.includes("top")&&!l("top")||s.includes("bottom")&&!l("bottom"),w=h?"End cap outer (px)":"Outer curve (px)",R=h?"End cap inner (px)":"Inner curve (px)";return i`
                <div style="display: flex; align-items: center; gap: 8px; padding: 2px 0;">
                    <span style="flex: 0 0 130px; font-size: var(--ha-font-size-m); color: var(--secondary-text-color);">${_}</span>
                    ${c(`elbow.frame.corners.${s}.outer_curve`,w,S(s),{mode:"box",style:"flex: 1;"})}
                    ${c(`elbow.frame.corners.${s}.inner_curve`,R,v(s),{mode:"box",style:"flex: 1;",helper:"Rounded curve on the inner corner of the bar; only applied when both adjacent sides are enabled"})}
                </div>
            `},"renderCornerRow");return i`
            <lcards-message
                type="info"
                message="A frame draws a border around the card. Each side can be turned on and sized; open sides get rounded end-caps.">
            </lcards-message>

            <!-- Shorthand defaults -->
            <lcards-form-section
                header="Default Dimensions"
                description="Shorthand values applied to all sides/corners unless individually overridden below"
                icon="mdi:border-all"
                ?expanded=${true}
                ?outlined=${true}>

                ${c("elbow.frame.bar_width","Default Side Width (left/right)",r,{min:1,max:500,mode:"slider",helper:"Applied to left and right bars unless overridden"})}

                ${c("elbow.frame.bar_height","Default Side Height (top/bottom)",n,{min:1,max:500,mode:"slider",helper:"Applied to top and bottom bars unless overridden"})}

                ${c("elbow.frame.outer_curve","Default Outer Corner Curve",u,{min:0,max:250,mode:"slider",helper:"Outer corner/end-cap arc radius: applied to all 4 corners unless overridden"})}

                ${c("elbow.frame.inner_curve","Default Inner Corner Curve",o,{min:0,max:250,mode:"slider",helper:"Default inner corner curve; only applied when both adjacent sides are enabled; open-side corners are always square"})}
            </lcards-form-section>

            <!-- Per-side control -->
            <lcards-form-section
                header="Per-Side Control"
                description="Enable or disable each side and override its thickness. Disabled sides create open ends with rounded end-caps."
                icon="mdi:border-style"
                ?expanded=${true}
                ?outlined=${true}>

                ${F("top","Top bar")}
                ${F("bottom","Bottom bar")}
                ${F("left","Left bar")}
                ${F("right","Right bar")}
            </lcards-form-section>

            <!-- Per-corner curves -->
            <lcards-form-section
                header="Per-Corner Curves"
                description="Override outer and inner arc radii per corner. When an adjacent side is disabled, these become end-cap arcs."
                icon="mdi:vector-curve"
                ?expanded=${false}
                ?outlined=${true}>

                ${f("top_left","Top-left")}
                ${f("top_right","Top-right")}
                ${f("bottom_left","Bottom-left")}
                ${f("bottom_right","Bottom-right")}
            </lcards-form-section>

            <!-- Segmented (double ring) -->
            ${a?i`
                <lcards-form-section
                    header="Inner Ring (Segmented)"
                    description="Configure the inner frame ring dimensions. The inner ring is inset from the outer ring by the gap."
                    icon="mdi:border-inside"
                    ?expanded=${true}
                    ?outlined=${true}>

                    ${c("elbow.frame.segments.gap","Gap between rings (px)",d,{min:0,max:50,mode:"box"})}

                    <!-- the inner ring's sides, as the frame's own above -->
                    <lcards-grid-layout columns="2">
                        ${[["top","Top"],["bottom","Bottom"],["left","Left"],["right","Right"]].map(([s,_])=>Z.renderField(this,`elbow.frame.segments.inner_frame.${s}.enabled`,{label:`Inner ${_.toLowerCase()} side`,value:(m[s]||{}).enabled!==false}))}
                    </lcards-grid-layout>

                    ${c("elbow.frame.segments.inner_frame.bar_width","Inner ring width (left/right)",y,{min:1,max:500,mode:"slider"})}

                    ${c("elbow.frame.segments.inner_frame.bar_height","Inner ring height (top/bottom)",x,{min:1,max:500,mode:"slider"})}

                    ${c("elbow.frame.segments.inner_frame.outer_curve","Inner ring outer curve",k,{min:0,max:250,mode:"slider"})}

                    ${c("elbow.frame.segments.inner_frame.inner_curve","Inner ring inner curve",g,{min:0,max:250,mode:"slider",helper:"Inner ring corner curve; only applied when both adjacent sides are enabled; open-side corners are always square"})}
                </lcards-form-section>

                <lcards-form-section
                    header="Inner Ring Colours"
                    description="State-based colours for the inner (secondary) frame ring"
                    icon="mdi:palette-outline"
                    ?expanded=${false}
                    ?outlined=${true}>

                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="elbow.frame.segments.inner_frame.color"
                        header="Inner Ring Colours"
                        description="Inner ring colour per entity state"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>
            `:""}

            <!-- Frame colour -->
            <lcards-form-section
                header="Frame Colours"
                description="State-based colours for the frame ring"
                icon="mdi:palette"
                ?expanded=${true}
                ?outlined=${true}>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="elbow.segment.color"
                    header="Frame Colours"
                    description="Frame colour per entity state"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            ${this._renderShapeTextureSection()}
        `}_plain(e){return Object.fromEntries(Object.entries(e||{}).filter(([,t])=>!me(t)&&!ge(t)))}_follow(e,t,a,r){return be(this,e,t,a,r)}_isCssExpr(e){return!(typeof e!="string"||e===""||e==="theme"||e==="auto"||["arm_width","arm_height","arm_max","arm_min","arm_fill"].includes(e)||/^\s*-?\d+(\.\d+)?\s*(px)?\s*$/.test(e))}_renderCssField(e,t,a,r){return this._renderFieldWithHandler(a,{label:e,helper:"CSS length: vw, vh, clamp(), calc(), etc. Switch mode dropdown to revert to slider.",value:t||"",selectorOverride:{text:{}}},n=>{const u=String(n??"").trim();this._setConfigValue(a,u===""?r:u)})}_renderSimpleDesign(){const e=this._plain(this.config.elbow?.segment),t=e.bar_width!==void 0?e.bar_width:90,a=e.bar_height!==void 0?e.bar_height:typeof t=="number"?t:90,r=e.outer_curve??"auto",n=e.inner_curve,o=["auto","arm_width","arm_height","arm_max","arm_min","arm_fill"].includes(n),p=this._isCssExpr(t),l=this._isCssExpr(a),m=this._isCssExpr(r),y=!o&&this._isCssExpr(n),x=e.outer_curve_clamp??"card",k=typeof x=="number",g=k?"manual":x,d=typeof t=="number"?t:90,b=typeof a=="number"?a:90,S=Math.min(d,b),v=Math.max(d,b),c=r==="arm_height"?b/2:r==="arm_max"?v/2:r==="arm_min"?S/2:r==="arm_fill"?v:d/2,F=typeof r=="number"?r:c,f=n==="arm_width"?d/2:n==="arm_height"?b/2:n==="arm_max"?v/2:n==="arm_min"?S/2:n==="arm_fill"?v:n===void 0?Q(F,d,b):F/2,s=m?"css":typeof r=="number"?"manual":r,_=y?"css":typeof n=="number"?"manual":n??"auto";return i`
            ${this._isBarType()?this._renderBarSlant(e):i`
            <!-- Static reference diagram -->
            <lcards-form-section
                variant="guide"
                header="Elbow Geometry Reference"
                description="How the four dimensions map to the physical LCARS elbow shape"
                icon="mdi:ruler-square"
                ?expanded=${false}
                ?outlined=${true}>

                <div style="padding: 16px; text-align: center;">
                    ${this._renderElbowReferenceDiagram()}
                </div>
            </lcards-form-section>

            <lcards-form-section
                header="Bar Dimensions"
                description="Thickness of the two arms"
                icon="mdi:resize"
                ?expanded=${true}
                ?outlined=${true}>

                ${this._follow("elbow.segment.bar_width","Bar width",i`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Bar Width Mode (Vertical)"}
                    .helper=${p?"CSS expression: edit via YAML":t==="theme"?"Dynamic: follows input_number.lcars_vertical":"Static pixel value"}
                    .selector=${{select:{mode:"dropdown",options:[{value:"static",label:"Static Value"},{value:"theme",label:"Theme Binding (input_number.lcars_vertical)"},{value:"css",label:"CSS Expression (YAML only)"}]}}}
                    .value=${p?"css":t==="theme"?"theme":"static"}
                    @value-changed=${h=>this._handleBarWidthModeChange(h)}>
                </ha-selector>

                ${p?this._renderCssField("Bar Width (Vertical)",t,"elbow.segment.bar_width",90):t!=="theme"?i`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Bar Width (Vertical)"}
                            .helper=${"Thickness of the vertical sidebar"}
                            .selector=${{number:{min:10,max:500,step:5,mode:"slider",unit_of_measurement:"px"}}}
                            .value=${typeof t=="number"?t:90}
                            @value-changed=${h=>this._setConfigValue("elbow.segment.bar_width",h.detail.value)}>
                        </ha-selector>
                    `:i`
                        <lcards-message type="info" title="Theme Integration">
                            Bar width will dynamically follow <code>input_number.lcars_vertical</code> entity state.
                            Create this helper in Home Assistant configuration to enable theme integration.
                        </lcards-message>
                    `}
                `,d)}

                ${this._follow("elbow.segment.bar_height","Bar height",i`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Bar Height Mode (Horizontal)"}
                    .helper=${l?"CSS expression: edit via YAML":a==="theme"?"Dynamic: follows input_number.lcars_horizontal":"Static pixel value"}
                    .selector=${{select:{mode:"dropdown",options:[{value:"static",label:"Static Value"},{value:"theme",label:"Theme Binding (input_number.lcars_horizontal)"},{value:"css",label:"CSS Expression (YAML only)"}]}}}
                    .value=${l?"css":a==="theme"?"theme":"static"}
                    @value-changed=${h=>this._handleBarHeightModeChange(h)}>
                </ha-selector>

                ${l?this._renderCssField("Bar Height (Horizontal)",a,"elbow.segment.bar_height",90):a!=="theme"?i`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Bar Height (Horizontal)"}
                            .helper=${"Thickness of the horizontal bar"}
                            .selector=${{number:{min:10,max:500,step:5,mode:"slider",unit_of_measurement:"px"}}}
                            .value=${typeof a=="number"?a:90}
                            @value-changed=${h=>this._setConfigValue("elbow.segment.bar_height",h.detail.value)}>
                        </ha-selector>
                    `:i`
                        <lcards-message type="info" title="Theme Integration">
                            Bar height will dynamically follow <code>input_number.lcars_horizontal</code> entity state.
                            Create this helper in Home Assistant configuration to enable theme integration.
                        </lcards-message>
                    `}
                `,b)}
            </lcards-form-section>

            <lcards-form-section
                header="Corner Curves"
                description="Arc radii for the outer and inner corners"
                icon="mdi:vector-curve"
                ?expanded=${true}
                ?outlined=${true}>

                <!-- Live arc preview — uses live slider value during drag, config value otherwise -->
                <div style="padding: 12px 0 4px; text-align: center;">
                    ${this._renderCurveLivePreview(this._liveOuterCurve??(typeof r=="number"?r:c),this._liveInnerCurve??(typeof n=="number"?n:f),d,b,g,x,this._parseStylePx(this.config?.style?.height??this.config?.height),this._parseStylePx(this.config?.style?.width??this.config?.width))}
                </div>

                <!-- Outer curve -->
                ${this._follow("elbow.segment.outer_curve","Outer arc radius",i`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Outer Arc Radius"}
                    .helper=${m?"CSS expression: edit via YAML":`→ ${c.toFixed(1)} px`}
                    .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:"auto / arm_width  (bar_width ÷ 2)"},{value:"arm_height",label:"arm_height  (bar_height ÷ 2)"},{value:"arm_max",label:"arm_max  (max arm ÷ 2), for paired elbows"},{value:"arm_min",label:"arm_min  (min arm ÷ 2)"},{value:"arm_fill",label:"arm_fill  (max arm, full sweep)"},{value:"manual",label:"manual  (explicit px)"},...m?[{value:"css",label:"CSS expression (YAML only)"}]:[]]}}}
                    .value=${s}
                    @value-changed=${this._handleOuterCurveModeChange}>
                </ha-selector>

                ${m?this._renderCssField("Outer Curve Radius",r,"elbow.segment.outer_curve","auto"):s==="manual"?i`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Outer Curve Radius"}
                            .selector=${{number:{min:0,max:250,step:5,mode:"slider",unit_of_measurement:"px"}}}
                            .value=${typeof r=="number"?r:c}
                            @input=${h=>{const w=Number(h.composedPath?.()?.[0]?.value);isNaN(w)||(this._liveOuterCurve=w)}}
                            @value-changed=${h=>{this._liveOuterCurve=null,this._setConfigValue("elbow.segment.outer_curve",h.detail.value)}}>
                        </ha-selector>
                    `:this._renderCurveModeMessage("outer",s,c,d,b)}
                `,Math.round(c))}

                <!-- Inner curve -->
                ${this._follow("elbow.segment.inner_curve","Inner arc radius",i`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Inner Arc Radius"}
                    .helper=${y?"CSS expression: edit via YAML":`→ ${f.toFixed(1)} px`}
                    .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:"auto  (outer ÷ 2, LCARS formula)"},{value:"arm_max",label:"arm_max  (max arm ÷ 2)"},{value:"arm_width",label:"arm_width  (bar_width ÷ 2)"},{value:"arm_height",label:"arm_height  (bar_height ÷ 2)"},{value:"arm_min",label:"arm_min  (min arm ÷ 2)"},{value:"arm_fill",label:"arm_fill  (max arm)"},{value:"manual",label:"manual  (explicit px)"},...y?[{value:"css",label:"CSS expression (YAML only)"}]:[]]}}}
                    .value=${_}
                    @value-changed=${this._handleInnerCurveModeChange}>
                </ha-selector>

                ${y?this._renderCssField("Inner Curve Radius",n,"elbow.segment.inner_curve","auto"):_==="manual"?i`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Inner Curve Radius"}
                            .selector=${{number:{min:0,max:250,step:5,mode:"slider",unit_of_measurement:"px"}}}
                            .value=${typeof n=="number"?n:f}
                            @input=${h=>{const w=Number(h.composedPath?.()?.[0]?.value);isNaN(w)||(this._liveInnerCurve=w)}}
                            @value-changed=${h=>{this._liveInnerCurve=null,this._setConfigValue("elbow.segment.inner_curve",h.detail.value)}}>
                        </ha-selector>
                    `:this._renderCurveModeMessage("inner",_,f,d,b,c)}
                `,Math.round(f))}

                <!-- Curve clamp -->
                ${this._follow("elbow.segment.outer_curve_clamp","Curve clamp",i`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Curve Clamp"}
                    .helper=${"Controls how the arc radius is limited at render time"}
                    .selector=${{select:{mode:"dropdown",options:[{value:"card",label:"card: clamp to card viewport (default)"},{value:"none",label:"none: no clamp (consistent paired elbows)"},{value:"manual",label:"manual: explicit px ceiling"}]}}}
                    .value=${g}
                    @value-changed=${this._handleClampModeChange}>
                </ha-selector>

                ${k?i`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Clamp Ceiling"}
                        .selector=${{number:{min:0,max:500,step:5,mode:"slider",unit_of_measurement:"px"}}}
                        .value=${typeof x=="number"?x:60}
                        @value-changed=${h=>this._setConfigValue("elbow.segment.outer_curve_clamp",h.detail.value)}>
                    </ha-selector>
                `:i`
                    <lcards-message
                        type=${g==="none"?"success":"info"}
                        message=${g==="none"?"No clamping: the arc radius is exactly the computed value. The SVG clips overflow at the card edge. Use this for paired elbows in different-height cards so both render identically.":"The arc radius is clamped to min(card_width, card_height) at render time. Two elbows with the same config in differently-sized cards may render with different radii. Use none to prevent this."}>
                    </lcards-message>
                `}
                `,k?x:Math.round(F))}

                ${this._isDiagonalCapType()?i`
                    ${this._follow("elbow.segment.diagonal_angle","Diagonal angle",i`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Diagonal Angle Mode"}
                        .helper=${e.diagonal_angle==="theme"?"Dynamic: follows input_number.lcars_elbow_angle":"Static angle value"}
                        .selector=${{select:{mode:"dropdown",options:[{value:"static",label:"Static Value"},{value:"theme",label:"Theme Binding (input_number.lcars_elbow_angle)"}]}}}
                        .value=${e.diagonal_angle==="theme"?"theme":"static"}
                        @value-changed=${h=>this._handleDiagonalAngleModeChange(h)}>
                    </ha-selector>

                    ${e.diagonal_angle!=="theme"?i`
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Diagonal Cut Angle"}
                            .helper=${"Angle of diagonal cuts (0° = horizontal, 45° = diagonal, 90° = vertical)"}
                            .selector=${{number:{min:0,max:90,step:5,mode:"slider",unit_of_measurement:"°"}}}
                            .value=${typeof e.diagonal_angle=="number"?e.diagonal_angle:45}
                            @value-changed=${h=>this._setConfigValue("elbow.segment.diagonal_angle",h.detail.value)}>
                        </ha-selector>
                    `:i`
                        <lcards-message type="info" title="Theme Integration">
                            Diagonal angle will dynamically follow <code>input_number.lcars_elbow_angle</code> entity state.
                            Create this helper in Home Assistant configuration to enable theme integration.
                        </lcards-message>
                    `}
                    `,typeof e.diagonal_angle=="number"?e.diagonal_angle:45)}
                `:""}
            </lcards-form-section>
            `}

            <lcards-form-section
                header="Elbow Colours"
                description="State-based colours for the elbow"
                icon="mdi:palette"
                ?expanded=${true}
                ?outlined=${true}>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="elbow.segment.color"
                    header="Segment Colours"
                    description="Elbow segment colour for each state - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            ${this._renderShapeTextureSection()}
        `}_renderShapeTextureSection(){return i`
            <lcards-form-section
                header="Shape Texture"
                description="Apply an SVG texture or animation pattern inside the elbow shape"
                icon="mdi:texture"
                ?expanded=${!!this.config?.shape_texture?.preset}
                ?outlined=${true}>
                <lcards-shape-texture-editor
                    .hass=${this.hass}
                    .config=${this.config?.shape_texture??null}
                    @texture-changed=${e=>{e.detail.value?this._setConfigValue("shape_texture",e.detail.value):this._removeConfigPath("shape_texture")}}>
                </lcards-shape-texture-editor>
            </lcards-form-section>
        `}_renderSegmentedDesign(){const e=this._plain(this.config.elbow?.segments),t=e.gap??4,a=this._plain(e.outer_segment),r=this._plain(e.inner_segment),n=["auto","arm_width","arm_height","arm_max","arm_min","arm_fill"],u=typeof a.bar_width=="number"?a.bar_width:90,o=typeof a.bar_height=="number"?a.bar_height:u,p=Math.min(u,o),l=Math.max(u,o),m=a.outer_curve??"auto",x=!n.includes(m)&&this._isCssExpr(m),k=x?"css":typeof m=="number"?"manual":m,g=typeof m=="number"?m:m==="arm_height"?o/2:m==="arm_max"?l/2:m==="arm_min"?p/2:m==="arm_fill"?l:u/2,d=a.inner_curve,S=!n.includes(d)&&this._isCssExpr(d),v=S?"css":typeof d=="number"?"manual":d??"auto",c=typeof d=="number"?d:d==="arm_width"?u/2:d==="arm_height"?o/2:d==="arm_max"?l/2:d==="arm_min"?p/2:d==="arm_fill"?l:d===void 0?Q(g,u,o):g/2,F=a.outer_curve_clamp??"card",f=typeof F=="number"?"manual":F,s=typeof r.bar_width=="number"?r.bar_width:60,_=typeof r.bar_height=="number"?r.bar_height:s,h=Math.min(s,_),w=Math.max(s,_),R=this._parseStylePx(this.config?.style?.height??this.config?.height),W=Math.max(0,Math.min(g,f==="none"?1/0:typeof F=="number"?F:R??1/0)),P=g>0?Math.max(0,c*(W/g)):0,L=Math.max(0,P-t),A=r.outer_curve,Y=n.includes(A),q=!Y&&this._isCssExpr(A),U=q?"css":typeof A=="number"?"manual":A??"auto",E=typeof A=="number"?A:A==="arm_height"?_/2:A==="arm_max"?w/2:A==="arm_min"?h/2:A==="arm_fill"?w:Y?s/2:L,M=r.inner_curve,O=!n.includes(M)&&this._isCssExpr(M),j=O?"css":typeof M=="number"?"manual":M??"auto",H=typeof M=="number"?M:M==="arm_width"?s/2:M==="arm_height"?_/2:M==="arm_max"?w/2:M==="arm_min"?h/2:M==="arm_fill"?w:M===void 0&&A===void 0?Q(E,s,_):E/2,K=this._liveSegOuterOC??(typeof m=="number"?m:g),B=this._liveSegOuterIC??(typeof d=="number"?d:c),z=this._liveSegInnerOC??E,X=this._liveSegInnerIC??H;return i`
            <lcards-message
                type="info"
                message="Picard-style double elbow: an outer frame segment and an inner content segment separated by a gap.">
            </lcards-message>

            <!-- ── Geometry Reference ──────────────────────────────────────── -->
            <lcards-form-section
                variant="guide"
                header="Geometry Reference"
                description="Fixed-proportion diagram showing the segmented elbow structure"
                icon="mdi:help-circle-outline"
                ?expanded=${false}
                ?outlined=${true}>
                <div style="padding: 8px 0; text-align: center;">
                    ${this._renderSegmentedElbowReferenceDiagram()}
                </div>
            </lcards-form-section>

            <!-- ── Segment Spacing ─────────────────────────────────────────── -->
            <lcards-form-section
                header="Segment Spacing"
                description="Gap between outer and inner segments"
                icon="mdi:resize"
                ?expanded=${true}
                ?outlined=${true}>

                ${this._follow("elbow.segments.gap","Segment gap",i`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Segment Gap"}
                    .helper=${"Space between the two segments (default: 4px)"}
                    .selector=${{number:{min:0,max:50,step:1,mode:"slider",unit_of_measurement:"px"}}}
                    .value=${t}
                    @value-changed=${$=>this._setConfigValue("elbow.segments.gap",$.detail.value)}>
                </ha-selector>
                `,t)}
            </lcards-form-section>

            <!-- ── Outer Segment ────────────────────────────────────────────── -->
            <lcards-form-section
                header="Outer Segment (Frame)"
                description="Colour and dimensions for the outer elbow"
                icon="mdi:vector-square"
                ?expanded=${true}
                ?outlined=${true}>

                ${this._renderSegmentEntityAndActions("outer_segment",a)}

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${J(a)||this.config?.entity||""}
                    basePath="elbow.segments.outer_segment.color"
                    header="Colour"
                    description="Colour states for outer frame segment (matched against its entity)"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-form-section
                    header="Bar Dimensions"
                    icon="mdi:ruler"
                    ?expanded=${true}
                    ?outlined=${false}>

                    ${this._renderSegmentBar(a.bar_width,"elbow.segments.outer_segment.bar_width",{label:"Bar Width",helper:"Vertical bar thickness",shown:90,fallback:90,css:"clamp(60px, 8vw, 120px)",theme:"input_number.lcars_vertical"})}

                    ${this._renderSegmentBar(a.bar_height,"elbow.segments.outer_segment.bar_height",{label:"Bar Height",helper:"Horizontal bar thickness",shown:u,fallback:90,css:"clamp(40px, 6vh, 90px)",theme:"input_number.lcars_horizontal"})}

                    ${this._isDiagonalCapType()?i`
                        ${this._follow("elbow.segments.outer_segment.diagonal_angle","Diagonal angle",i`
                        <ha-selector .hass=${this.hass}
                            .label=${"Diagonal Angle Mode"}
                            .helper=${a.diagonal_angle==="theme"?"Dynamic: follows the input_number.lcars_elbow_angle helper":"Static: fixed angle value"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"static",label:"Static Value"},{value:"theme",label:"Theme Binding (input_number.lcars_elbow_angle)"}]}}}
                            .value=${a.diagonal_angle==="theme"?"theme":"static"}
                            @value-changed=${$=>this._handleOuterDiagonalAngleModeChange($)}>
                        </ha-selector>
                        ${a.diagonal_angle!=="theme"?i`
                            <ha-selector .hass=${this.hass} .label=${"Diagonal Cut Angle"}
                                .helper=${"Angle of diagonal cuts (0° = horizontal, 45° = diagonal, 90° = vertical)"}
                                .selector=${{number:{min:0,max:90,step:5,mode:"slider",unit_of_measurement:"°"}}}
                                .value=${typeof a.diagonal_angle=="number"?a.diagonal_angle:45}
                                @value-changed=${$=>this._setConfigValue("elbow.segments.outer_segment.diagonal_angle",$.detail.value)}>
                            </ha-selector>
                        `:i`
                            <lcards-message type="info" title="Theme Integration">
                                Diagonal angle will dynamically follow <code>input_number.lcars_elbow_angle</code>.
                            </lcards-message>
                        `}
                        `,typeof a.diagonal_angle=="number"?a.diagonal_angle:45)}
                    `:""}
                </lcards-form-section>
            </lcards-form-section>

            <!-- ── Inner Segment ─────────────────────────────────────────────── -->
            <lcards-form-section
                header="Inner Segment (Content Area)"
                description="Colour and dimensions for the inner elbow"
                icon="mdi:vector-square-open"
                ?expanded=${true}
                ?outlined=${true}>

                ${this._renderSegmentEntityAndActions("inner_segment",r)}

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${J(r)||this.config?.entity||""}
                    basePath="elbow.segments.inner_segment.color"
                    header="Colour"
                    description="Colour states for inner content segment (matched against its entity)"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-form-section
                    header="Bar Dimensions"
                    icon="mdi:ruler"
                    ?expanded=${true}
                    ?outlined=${false}>

                    ${this._renderSegmentBar(r.bar_width,"elbow.segments.inner_segment.bar_width",{label:"Bar Width",helper:"Vertical bar thickness",shown:60,fallback:60,css:"clamp(40px, 5vw, 80px)",theme:"input_number.lcars_vertical"})}

                    ${this._renderSegmentBar(r.bar_height,"elbow.segments.inner_segment.bar_height",{label:"Bar Height",helper:"Horizontal bar thickness",shown:s,fallback:60,css:"clamp(30px, 4vh, 60px)",theme:"input_number.lcars_horizontal"})}

                    ${this._isDiagonalCapType()?i`
                        ${this._follow("elbow.segments.inner_segment.diagonal_angle","Diagonal angle",i`
                        <ha-selector .hass=${this.hass}
                            .label=${"Diagonal Angle Mode"}
                            .helper=${r.diagonal_angle==="theme"?"Dynamic: follows the input_number.lcars_elbow_angle helper":"Static: fixed angle value"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"static",label:"Static Value"},{value:"theme",label:"Theme Binding (input_number.lcars_elbow_angle)"}]}}}
                            .value=${r.diagonal_angle==="theme"?"theme":"static"}
                            @value-changed=${$=>this._handleInnerDiagonalAngleModeChange($)}>
                        </ha-selector>
                        ${r.diagonal_angle!=="theme"?i`
                            <ha-selector .hass=${this.hass} .label=${"Diagonal Cut Angle"}
                                .helper=${"Angle of diagonal cuts (defaults to outer segment angle)"}
                                .selector=${{number:{min:0,max:90,step:5,mode:"slider",unit_of_measurement:"°"}}}
                                .value=${typeof r.diagonal_angle=="number"?r.diagonal_angle:a.diagonal_angle??45}
                                @value-changed=${$=>this._setConfigValue("elbow.segments.inner_segment.diagonal_angle",$.detail.value)}>
                            </ha-selector>
                        `:i`
                            <lcards-message type="info" title="Theme Integration">
                                Diagonal angle will dynamically follow <code>input_number.lcars_elbow_angle</code>.
                            </lcards-message>
                        `}
                        `,typeof r.diagonal_angle=="number"?r.diagonal_angle:45)}
                    `:""}
                </lcards-form-section>
            </lcards-form-section>

            <!-- ── Corner Curves ────────────────────────────────────────────── -->
            <lcards-form-section
                header="Corner Curves"
                description="Arc radii for both segments: dual preview updates live as you drag"
                icon="mdi:vector-curve"
                ?expanded=${true}
                ?outlined=${true}>

                <!-- Dual-segment live preview -->
                <div style="padding: 8px 0 4px; text-align: center;">
                    ${this._renderSegmentedLivePreview(K,B,u,o,z,X,s,_,t,f,F,this._parseStylePx(this.config?.style?.height??this.config?.height),this._parseStylePx(this.config?.style?.width??this.config?.width),A===void 0,r.inner_curve===void 0||r.inner_curve==="auto")}
                </div>

                <!-- Outer segment curves subsection -->
                <lcards-form-section
                    header="Outer Segment"
                    icon="mdi:vector-square"
                    ?expanded=${true}
                    ?outlined=${false}>

                    ${this._follow("elbow.segments.outer_segment.outer_curve","Outer arc radius",i`
                    <ha-selector .hass=${this.hass}
                        .label=${"Outer Arc Radius"}
                        .helper=${x?"CSS expression: edit via YAML":`→ ${g.toFixed(1)} px`}
                        .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:"auto / arm_width  (bar_width ÷ 2)"},{value:"arm_height",label:"arm_height  (bar_height ÷ 2)"},{value:"arm_max",label:"arm_max  (max arm ÷ 2), for paired elbows"},{value:"arm_min",label:"arm_min  (min arm ÷ 2)"},{value:"arm_fill",label:"arm_fill  (max arm, full sweep)"},{value:"manual",label:"manual  (explicit px)"},...x?[{value:"css",label:"CSS expression (YAML only)"}]:[]]}}}
                        .value=${k}
                        @value-changed=${$=>this._handleSegCurveModeChange("elbow.segments.outer_segment.outer_curve",$.detail.value,Math.round(g),"clamp(30px, 4vw, 60px)",true)}>
                    </ha-selector>
                    ${x?this._renderCssField("Outer Arc Radius",m,"elbow.segments.outer_segment.outer_curve",Math.round(g)):k==="manual"?i`
                            <ha-selector .hass=${this.hass} .label=${"Outer Arc Radius"}
                                .selector=${{number:{min:0,max:250,step:5,mode:"slider",unit_of_measurement:"px"}}}
                                .value=${typeof m=="number"?m:g}
                                @input=${$=>{const V=Number($.composedPath?.()?.[0]?.value);isNaN(V)||(this._liveSegOuterOC=V)}}
                                @value-changed=${$=>{this._liveSegOuterOC=null,this._setConfigValue("elbow.segments.outer_segment.outer_curve",$.detail.value)}}>
                            </ha-selector>
                        `:this._renderCurveModeMessage("outer",k,g,u,o)}
                    `,Math.round(g))}

                    ${this._follow("elbow.segments.outer_segment.inner_curve","Inner arc radius",i`
                    <ha-selector .hass=${this.hass}
                        .label=${"Inner Arc Radius"}
                        .helper=${S?"CSS expression: edit via YAML":`→ ${c.toFixed(1)} px`}
                        .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:"auto  (outer ÷ 2, LCARS formula)"},{value:"arm_max",label:"arm_max  (max arm ÷ 2)"},{value:"arm_width",label:"arm_width  (bar_width ÷ 2)"},{value:"arm_height",label:"arm_height  (bar_height ÷ 2)"},{value:"arm_min",label:"arm_min  (min arm ÷ 2)"},{value:"arm_fill",label:"arm_fill  (max arm)"},{value:"manual",label:"manual  (explicit px)"},...S?[{value:"css",label:"CSS expression (YAML only)"}]:[]]}}}
                        .value=${v}
                        @value-changed=${$=>this._handleSegCurveModeChange("elbow.segments.outer_segment.inner_curve",$.detail.value,Math.round(c),"clamp(15px, 2vw, 30px)",false)}>
                    </ha-selector>
                    ${S?this._renderCssField("Inner Arc Radius",d,"elbow.segments.outer_segment.inner_curve",Math.round(c)):v==="manual"?i`
                            <ha-selector .hass=${this.hass} .label=${"Inner Arc Radius"}
                                .selector=${{number:{min:0,max:250,step:5,mode:"slider",unit_of_measurement:"px"}}}
                                .value=${typeof d=="number"?d:c}
                                @input=${$=>{const V=Number($.composedPath?.()?.[0]?.value);isNaN(V)||(this._liveSegOuterIC=V)}}
                                @value-changed=${$=>{this._liveSegOuterIC=null,this._setConfigValue("elbow.segments.outer_segment.inner_curve",$.detail.value)}}>
                            </ha-selector>
                        `:this._renderCurveModeMessage("inner",v,c,u,o,g)}
                    `,Math.round(c))}

                    ${this._follow("elbow.segments.outer_segment.outer_curve_clamp","Curve clamp",i`
                    <ha-selector .hass=${this.hass}
                        .label=${"Curve Clamp"}
                        .helper=${{card:"card: clamp to card dimensions (default)",none:"none: no clamp; card clips SVG overflow",manual:`manual: ceiling at ${typeof F=="number"?F:100} px`}[f]??""}
                        .selector=${{select:{mode:"dropdown",options:[{value:"card",label:"card  (clamp to card size)"},{value:"none",label:"none  (no clamp; use with arm_max for paired elbows)"},{value:"manual",label:"manual  (explicit px ceiling)"}]}}}
                        .value=${f}
                        @value-changed=${$=>this._handleSegClampModeChange("elbow.segments.outer_segment.outer_curve_clamp",$.detail.value,100)}>
                    </ha-selector>
                    ${f==="manual"?i`
                        <ha-selector .hass=${this.hass} .label=${"Clamp Ceiling"}
                            .selector=${{number:{min:0,max:500,step:5,mode:"slider",unit_of_measurement:"px"}}}
                            .value=${typeof F=="number"?F:100}
                            @value-changed=${$=>this._setConfigValue("elbow.segments.outer_segment.outer_curve_clamp",$.detail.value)}>
                        </ha-selector>
                    `:""}
                    `,typeof F=="number"?F:Math.round(g))}
                </lcards-form-section>

                <!-- Inner segment curves subsection -->
                <lcards-form-section
                    header="Inner Segment"
                    icon="mdi:vector-square-open"
                    ?expanded=${true}
                    ?outlined=${false}>

                    ${this._follow("elbow.segments.inner_segment.outer_curve","Outer arc radius",i`
                    <ha-selector .hass=${this.hass}
                        .label=${"Outer Arc Radius"}
                        .helper=${q?"CSS expression: edit via YAML":`→ ${E.toFixed(1)} px`}
                        .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:`auto  (concentric → ${L.toFixed(1)} px)`},{value:"arm_height",label:"arm_height  (bar_height ÷ 2)"},{value:"arm_max",label:"arm_max  (max arm ÷ 2)"},{value:"arm_min",label:"arm_min  (min arm ÷ 2)"},{value:"arm_fill",label:"arm_fill  (max arm)"},{value:"manual",label:"manual  (explicit px)"},...q?[{value:"css",label:"CSS expression (YAML only)"}]:[]]}}}
                        .value=${U}
                        @value-changed=${$=>this._handleSegCurveModeChange("elbow.segments.inner_segment.outer_curve",$.detail.value,Math.round(E),"clamp(20px, 3vw, 45px)",true)}>
                    </ha-selector>
                    ${q?this._renderCssField("Outer Arc Radius",A,"elbow.segments.inner_segment.outer_curve",Math.round(E)):U==="manual"?i`
                            <ha-selector .hass=${this.hass} .label=${"Outer Arc Radius"}
                                .selector=${{number:{min:0,max:250,step:5,mode:"slider",unit_of_measurement:"px"}}}
                                .value=${typeof A=="number"?A:E}
                                @input=${$=>{const V=Number($.composedPath?.()?.[0]?.value);isNaN(V)||(this._liveSegInnerOC=V)}}
                                @value-changed=${$=>{this._liveSegInnerOC=null,this._setConfigValue("elbow.segments.inner_segment.outer_curve",$.detail.value)}}>
                            </ha-selector>
                        `:this._renderCurveModeMessage("outer",U,E,s,_)}
                    `,Math.round(E))}

                    ${this._follow("elbow.segments.inner_segment.inner_curve","Inner arc radius",i`
                    <ha-selector .hass=${this.hass}
                        .label=${"Inner Arc Radius"}
                        .helper=${O?"CSS expression: edit via YAML":`→ ${H.toFixed(1)} px`}
                        .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:"auto  (outer ÷ 2, LCARS formula)"},{value:"arm_max",label:"arm_max  (max arm ÷ 2)"},{value:"arm_width",label:"arm_width  (bar_width ÷ 2)"},{value:"arm_height",label:"arm_height  (bar_height ÷ 2)"},{value:"arm_min",label:"arm_min  (min arm ÷ 2)"},{value:"arm_fill",label:"arm_fill  (max arm)"},{value:"manual",label:"manual  (explicit px)"},...O?[{value:"css",label:"CSS expression (YAML only)"}]:[]]}}}
                        .value=${j}
                        @value-changed=${$=>this._handleSegCurveModeChange("elbow.segments.inner_segment.inner_curve",$.detail.value,Math.round(H),"clamp(10px, 1.5vw, 22px)",false)}>
                    </ha-selector>
                    ${O?this._renderCssField("Inner Arc Radius",M,"elbow.segments.inner_segment.inner_curve",Math.round(H)):j==="manual"?i`
                            <ha-selector .hass=${this.hass} .label=${"Inner Arc Radius"}
                                .selector=${{number:{min:0,max:250,step:5,mode:"slider",unit_of_measurement:"px"}}}
                                .value=${typeof M=="number"?M:H}
                                @input=${$=>{const V=Number($.composedPath?.()?.[0]?.value);isNaN(V)||(this._liveSegInnerIC=V)}}
                                @value-changed=${$=>{this._liveSegInnerIC=null,this._setConfigValue("elbow.segments.inner_segment.inner_curve",$.detail.value)}}>
                            </ha-selector>
                        `:this._renderCurveModeMessage("inner",j,H,s,_,E)}
                    `,Math.round(H))}

                </lcards-form-section>
            </lcards-form-section>
        `}_renderSymbiontTab(){const e=this.config?.symbiont||{},t=e.enabled||false,a=e.imprint||{},r=a.enabled!==false,n=a.border_radius||{},u=e.card?$e(e.card):"";return i`
            <div class="tab-content-container">
                ${oe({header:"How the symbiont card works",body:i`
                        <p>Any Home Assistant card can sit inside the elbow's content area.</p>
                        <ul>
                            <li><strong>Imprint</strong> gives it the elbow's background colour, text colour and font, without UIX.</li>
                            <li>A <code>uix</code> block on the embedded card still applies, but where both set the same property, imprint wins. Turn imprint off to let UIX style the card alone.</li>
                        </ul>
                    `})}

                <!-- Master Enable -->
                <lcards-form-section
                    header="Symbiont"
                    description="Embed another Home Assistant card inside the elbow content area"
                    icon="mdi:card-multiple"
                    ?expanded=${true}
                    ?outlined=${true}>

                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Enable Symbiont"}
                        .helper=${"Embed another Home Assistant card in the elbow content area"}
                        .selector=${{boolean:{}}}
                        .value=${t}
                        @value-changed=${o=>this._setConfigValue("symbiont.enabled",o.detail.value)}>
                    </ha-selector>
                </lcards-form-section>

                ${t?i`

                    <!-- Embedded Card Selection -->
                    <lcards-form-section
                        header="Embedded Card"
                        description="Choose the card type and configure it"
                        icon="mdi:card-multiple-outline"
                        ?expanded=${true}
                        ?outlined=${true}>

                        ${e.card?i`
                            <div style="display:flex; align-items:center; gap:8px; padding: 4px 0 8px;">
                                <ha-icon icon="mdi:card-outline" style="color: var(--primary-color);"></ha-icon>
                                <span style="font-weight:var(--ha-font-weight-medium);">${e.card.type}</span>
                            </div>
                        `:i`
                            <lcards-message type="warning" message="No card selected. Use the button below to pick a card type.">
                            </lcards-message>
                        `}

                        <div style="display:flex; gap:8px; flex-wrap:wrap; padding-bottom:8px;">
                            <ha-button @click=${()=>this._openSymbiontCardPicker()}>
                                <ha-icon icon="mdi:cards-playing-outline" slot="start"></ha-icon>
                                ${e.card?"Change Card Type":"Select Card Type"}
                            </ha-button>
                            ${e.card?i`
                                <ha-button
                                    .title=${"Open the card's own graphical editor"}
                                    @click=${()=>this._openSymbiontCardEditor()}>
                                    <ha-icon icon="mdi:pencil" slot="start"></ha-icon>
                                    Edit Card
                                </ha-button>
                                <ha-button
                                    .title=${"Clear selected card"}
                                    @click=${()=>this._setConfigValue("symbiont.card",void 0)}>
                                    <ha-icon icon="mdi:close" slot="start"></ha-icon>
                                    Remove Card
                                </ha-button>
                            `:""}
                        </div>

                        ${e.card?i`
                            <lcards-message type="info" message="Edit the full card configuration as YAML below. The card type field must remain as-is or use the 'Change Card Type' button above.">
                            </lcards-message>
                            <ha-code-editor
                                .hass=${this.hass}
                                .value=${u}
                                mode="yaml"
                                @value-changed=${o=>{const p=o.detail.value;clearTimeout(this._yamlDebounceTimer??void 0),this._yamlDebounceTimer=setTimeout(()=>{try{const l=ve(p);l&&typeof l=="object"&&this._setConfigValue("symbiont.card",l)}catch{}},750)}}>
                            </ha-code-editor>
                        `:""}
                    </lcards-form-section>

                    <!-- Container Behavior -->
                    <lcards-form-section
                        header="Container"
                        description="Overflow and scrolling behavior for the symbiont content area"
                        icon="mdi:dock-window"
                        ?expanded=${false}
                        ?outlined=${true}>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Overflow"}
                            .helper=${"Sets both axes unless overridden below. Default: hidden (clips content)."}
                            .selector=${{select:{mode:"dropdown",options:[{value:"hidden",label:"Hidden: clips content (default)"},{value:"visible",label:"Visible: content paints outside"},{value:"clip",label:"Clip: hard clip, no scroll"},{value:"scroll",label:"Scroll: always shows scrollbar"},{value:"auto",label:"Auto: scrollbar only when needed"}]}}}
                            .value=${e.overflow??"hidden"}
                            @value-changed=${o=>this._setConfigValue("symbiont.overflow",o.detail.value==="hidden"?void 0:o.detail.value)}>
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Overflow X (horizontal)"}
                            .helper=${"Overrides the Overflow setting for the horizontal axis only."}
                            .selector=${{select:{mode:"dropdown",options:[{value:"",label:"(inherit from Overflow)"},{value:"hidden",label:"Hidden"},{value:"visible",label:"Visible"},{value:"clip",label:"Clip"},{value:"scroll",label:"Scroll"},{value:"auto",label:"Auto"}]}}}
                            .value=${e.overflow_x??""}
                            @value-changed=${o=>this._setConfigValue("symbiont.overflow_x",o.detail.value||void 0)}>
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Overflow Y (vertical)"}
                            .helper=${"Overrides the Overflow setting for the vertical axis only."}
                            .selector=${{select:{mode:"dropdown",options:[{value:"",label:"(inherit from Overflow)"},{value:"hidden",label:"Hidden"},{value:"visible",label:"Visible"},{value:"clip",label:"Clip"},{value:"scroll",label:"Scroll"},{value:"auto",label:"Auto"}]}}}
                            .value=${e.overflow_y??""}
                            @value-changed=${o=>this._setConfigValue("symbiont.overflow_y",o.detail.value||void 0)}>
                        </ha-selector>
                    </lcards-form-section>

                    <!-- Position / Padding -->
                    <lcards-form-section
                        header="Position"
                        description="Additional padding inside the elbow content area (px, on top of bar offsets)"
                        icon="mdi:move-resize"
                        ?expanded=${false}
                        ?outlined=${true}>

                        <lcards-padding-editor
                            .editor=${this}
                            .config=${this.config}
                            path="symbiont.position"
                            label="Content Area Padding"
                            helper="Extra inset from each edge of the elbow content area (the card already starts inside the elbow bars automatically)">
                        </lcards-padding-editor>
                    </lcards-form-section>

                    <!-- Size & Anchor -->
                    <lcards-form-section
                        header="Size & Anchor"
                        description="Constrain the symbiont to an explicit size and anchor it within the content area"
                        icon="mdi:arrow-expand-all"
                        ?expanded=${false}
                        ?outlined=${true}>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Width"}
                            .helper=${'CSS width of the symbiont container, e.g. "50%" or "200px". Leave blank to fill the available area.'}
                            .selector=${{text:{}}}
                            .value=${e.size?.width??""}
                            @value-changed=${o=>this._setConfigValue("symbiont.size.width",o.detail.value||null)}>
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Height"}
                            .helper=${'CSS height of the symbiont container, e.g. "50%" or "150px". Leave blank to fill the available area.'}
                            .selector=${{text:{}}}
                            .value=${e.size?.height??""}
                            @value-changed=${o=>this._setConfigValue("symbiont.size.height",o.detail.value||null)}>
                        </ha-selector>

                        ${e.size?.width!=null||e.size?.height!=null?i`
                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Anchor"}
                                .helper=${"Where to place the sized container within the content area"}
                                .selector=${{select:{mode:"dropdown",options:[{value:"top-left",label:"Top Left"},{value:"top-center",label:"Top Center"},{value:"top-right",label:"Top Right"},{value:"middle-left",label:"Middle Left"},{value:"center",label:"Center"},{value:"middle-right",label:"Middle Right"},{value:"bottom-left",label:"Bottom Left"},{value:"bottom-center",label:"Bottom Center"},{value:"bottom-right",label:"Bottom Right"}]}}}
                                .value=${e.anchor??"top-left"}
                                @value-changed=${o=>this._setConfigValue("symbiont.anchor",o.detail.value)}>
                            </ha-selector>
                        `:""}

                    </lcards-form-section>

                    <!-- Imprint -->
                    <lcards-form-section
                        header="Imprint"
                        description="Inject styles directly into the embedded card&#39;s shadow root"
                        icon="mdi:palette-swatch"
                        ?expanded=${true}
                        ?outlined=${true}>

                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Enable Imprint"}
                            .helper=${"Inject background color, text color, and font into the embedded card (no UIX required). Applied after any uix block on the embedded card, so imprint wins where both set the same property; turn this off to let UIX style the card alone."}
                            .selector=${{boolean:{}}}
                            .value=${r}
                            @value-changed=${o=>this._setConfigValue("symbiont.imprint.enabled",o.detail.value)}>
                        </ha-selector>

                        ${r?i`

                            <!-- Background Color -->
                            <lcards-form-section
                                header="Background Colour"
                                description="Background colour injected into the embedded card (state-aware)"
                                icon="mdi:format-color-fill"
                                ?expanded=${false}
                                ?outlined=${true}>

                                <lcards-color-section-v2
                                    .editor=${this}
                                    .entityId=${this.config?.entity||""}
                                    basePath="symbiont.imprint.background"
                                    header="Background"
                                    description="Background colour for each state: null = transparent (do not imprint)"
                                    .suggestedStates=${["default","active","inactive","zero","non_zero"]}
                                    ?allowCustomStates=${true}
                                    ?expanded=${false}>
                                </lcards-color-section-v2>
                            </lcards-form-section>

                            <!-- Text -->
                            <lcards-form-section
                                header="Text"
                                description="Text colour, font size, and font family"
                                icon="mdi:format-text"
                                ?expanded=${false}
                                ?outlined=${true}>

                                <lcards-color-section-v2
                                    .editor=${this}
                                    .entityId=${this.config?.entity||""}
                                    basePath="symbiont.imprint.text.color"
                                    header="Text Colour"
                                    description="Text colour for each state: null = do not imprint"
                                    .suggestedStates=${["default","active","inactive","zero","non_zero"]}
                                    ?allowCustomStates=${true}
                                    ?expanded=${false}>
                                </lcards-color-section-v2>

                                <ha-selector
                                    .hass=${this.hass}
                                    .label=${"Font Size"}
                                    .helper=${'Font size injected into embedded card (e.g. "14px"). Leave empty to not imprint.'}
                                    .selector=${{text:{}}}
                                    .value=${a.text?.font_size||""}
                                    @value-changed=${o=>this._setConfigValue("symbiont.imprint.text.font_size",o.detail.value||void 0)}>
                                </ha-selector>

                                <lcards-font-selector
                                    .hass=${this.hass}
                                    .value=${a.text?.font_family||""}
                                    .showPreview=${true}
                                    .label=${"Font Family"}
                                    .helper=${"Font family injected into the embedded card. Leave empty to not imprint."}
                                    @value-changed=${o=>this._setConfigValue("symbiont.imprint.text.font_family",o.detail.value||void 0)}>
                                </lcards-font-selector>
                            </lcards-form-section>

                            <!-- Border Radius -->
                            <lcards-form-section
                                header="Border Radius"
                                description="Per-corner radius injected into the embedded card"
                                icon="mdi:rounded-corner"
                                ?expanded=${false}
                                ?outlined=${true}>

                                <lcards-message type="info" message="Each corner can be: Default (don't inject), Match (use elbow inner arc radius), or Custom (explicit px value).">
                                </lcards-message>

                                ${["top_left","top_right","bottom_left","bottom_right"].map(o=>{const p=o.replace(/_/g," ").replace(/\b\w/g,x=>x.toUpperCase()),l=n[o],m=l==="match"?"match":l==null?"default":"custom",y=typeof l=="number"?l:0;return i`
                                        <div style="display:flex; align-items:center; gap:8px; padding:6px 0; border-bottom:1px solid var(--divider-color); overflow:hidden;">
                                            <span style="flex:0 0 90px; font-size:var(--ha-font-size-m); color:var(--secondary-text-color); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p}</span>
                                            <ha-selector
                                                .hass=${this.hass}
                                                .selector=${{select:{mode:"dropdown",options:[{value:"default",label:"Default (no inject)"},{value:"match",label:"Match elbow arc"},{value:"custom",label:"Custom (px)"}]}}}
                                                .value=${m}
                                                style="flex:1; min-width:0;"
                                                @value-changed=${x=>{const k=x.detail.value;k==="default"?this._setConfigValue("symbiont.imprint.border_radius."+o,void 0):k==="match"?this._setConfigValue("symbiont.imprint.border_radius."+o,"match"):this._setConfigValue("symbiont.imprint.border_radius."+o,y)}}>
                                            </ha-selector>
                                            ${m==="custom"?i`
                                                <ha-selector
                                                    .hass=${this.hass}
                                                    .selector=${{number:{min:0,max:200,step:1,mode:"box",unit_of_measurement:"px"}}}
                                                    .value=${y}
                                                    style="flex:0 0 110px;"
                                                    @value-changed=${x=>this._setConfigValue("symbiont.imprint.border_radius."+o,x.detail.value)}>
                                                </ha-selector>
                                            `:""}
                                        </div>
                                    `})}
                            </lcards-form-section>

                        `:""}
                    </lcards-form-section>

                    <!-- Advanced / Custom Style -->
                    <lcards-form-section
                        header="Advanced"
                        description="Raw CSS injected into child card shadow root after imprint styles"
                        icon="mdi:code-tags"
                        ?expanded=${false}
                        ?outlined=${true}>

                        <lcards-message type="info" message="Raw CSS for the embedded card, applied after the imprint styles and after any uix block on the embedded card. Off when imprint is off.">
                        </lcards-message>

                        <ha-code-editor
                            .hass=${this.hass}
                            .value=${e.custom_style||""}
                            @value-changed=${o=>{const p=o.detail.value;clearTimeout(this._cssDebounceTimer??void 0),this._cssDebounceTimer=setTimeout(()=>{this._setConfigValue("symbiont.custom_style",p||void 0)},750)}}>
                        </ha-code-editor>
                    </lcards-form-section>

                `:""}
            </div>
        `}_buildAvailableZones(e){return ye(e)}_renderTextTab(){const e=this.config?.text||{},t={...this._buildAvailableZones(this.config?.elbow||{})};for(const a of Object.keys(this.config?.zones||{}))t[a]||(t[a]=a.replace(/_/g," ").replace(/\b\w/g,r=>r.toUpperCase()));return i`
            <lcards-multi-text-editor-v2
                .editor=${this}
                .text=${e}
                .hass=${this.hass}
                .availableZones=${t}
                @text-changed=${a=>{this.config={...this.config,text:a.detail.value},this._updateConfig(this.config,"visual")}}>
            </lcards-multi-text-editor-v2>
        `}_renderActionsTab(){const e=this.config.interactive!==false,t=[{value:"pointer",label:"Pointer (hand), default"},{value:"default",label:"Default (arrow)"},{value:"none",label:"None (hidden)"},{value:"not-allowed",label:"Not allowed"},{value:"crosshair",label:"Crosshair"},{value:"grab",label:"Grab"},{value:"zoom-in",label:"Zoom in"},{value:"help",label:"Help"},{value:"wait",label:"Wait"},{value:"progress",label:"Progress"},{value:"move",label:"Move"},{value:"copy",label:"Copy"},{value:"text",label:"Text"}];return i`
            <lcards-form-section
                header="Hover & Cursor"
                icon="mdi:cursor-default-click"
                ?expanded=${true}>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Show hover effects (colour change & hover animations)"}
                    .helper=${"When off, mouse-over does not change the elbow colour or trigger hover animations. Tap/hold actions are unaffected."}
                    .selector=${{boolean:{}}}
                    .value=${e}
                    @value-changed=${a=>{this._updateConfig({interactive:a.detail.value!==false})}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Cursor style"}
                    .helper=${"CSS cursor shown when hovering over the elbow. Leave blank to use the default (pointer when interactive, arrow when hover effects are off)."}
                    .selector=${{select:{mode:"dropdown",custom_value:true,options:t}}}
                    .value=${this.config.style?.cursor??""}
                    @value-changed=${a=>{const r=a.detail.value;if(r)this._updateConfig({style:{cursor:r}});else{const n={...this.config.style||{}};delete n.cursor,this._updateConfig({style:n})}}}>
                </ha-selector>
            </lcards-form-section>
            <lcards-multi-action-editor
                .hass=${this.hass}
                .actions=${{tap_action:this.config.tap_action,hold_action:this.config.hold_action,double_tap_action:this.config.double_tap_action}}
                @value-changed=${this._handleActionsChange}>
            </lcards-multi-action-editor>
        `}_isDiagonalCapType(){return(this.config.elbow?.type||"header-left").includes("diagonal-cap")}_isBarType(){return String(this.config.elbow?.type||"").startsWith("bar-")}_renderBarSlant(e){const t=e.diagonal_angle;return i`
            <lcards-form-section
                header="Slant"
                description="The bar fills the card; its height is the bar's thickness"
                icon="mdi:angle-acute"
                ?expanded=${true}
                ?outlined=${true}>
                ${this._follow("elbow.segment.diagonal_angle","Slant angle",i`
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Slant Angle Mode"}
                    .helper=${t==="theme"?"Dynamic: follows input_number.lcars_elbow_angle":"Static angle value"}
                    .selector=${{select:{mode:"dropdown",options:[{value:"static",label:"Static Value"},{value:"theme",label:"Theme Binding (input_number.lcars_elbow_angle)"}]}}}
                    .value=${t==="theme"?"theme":"static"}
                    @value-changed=${a=>this._handleDiagonalAngleModeChange(a)}>
                </ha-selector>
                ${t!=="theme"?i`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Slant Angle"}
                        .helper=${"90° = a square end; 45° = a cut as long as the bar is thick; lower is a longer slant"}
                        .selector=${{number:{min:10,max:90,step:5,mode:"slider",unit_of_measurement:"°"}}}
                        .value=${typeof t=="number"?t:45}
                        @value-changed=${a=>this._setConfigValue("elbow.segment.diagonal_angle",a.detail.value)}>
                    </ha-selector>
                `:ne}
                `,typeof t=="number"?t:45)}
            </lcards-form-section>
        `}_getElbowStyle(){return this.config.elbow?.style||"simple"}_getInnerCurveHelperText(e,t){return t!==void 0?`Current: ${t}px (default would be ${e.toFixed(1)}px using LCARS formula: outer / 2)`:`LCARS formula: outer_curve / 2 = ${e.toFixed(1)}px (default if not specified)`}_renderFieldWithHandler(e,t,a){const r={hass:this.hass,_getSchemaForPath:C(n=>this._getSchemaForPath(n),"_getSchemaForPath"),_getConfigValue:C(n=>this._getConfigValue(n),"_getConfigValue"),_setConfigValue:C((n,u)=>a(u),"_setConfigValue")};return Z.renderField(r,e,t)}_handleElbowTypeChange(e){this._setConfigValue("elbow.type",e);const a=this._getElbowComponent(e)?.features||["simple"];this._getElbowStyle()==="segmented"&&!a.includes("segmented")&&(this._setConfigValue("elbow.style","simple"),this.dispatchEvent(new CustomEvent("hass-notification",{bubbles:true,composed:true,detail:{message:"Style changed to Simple - selected component does not support Segmented mode",duration:3e3}})))}_handleStyleChange(e){const t=this._getElbowStyle();if(e===t)return;const a=fe({availablePresets:[],positionEnum:[]}),r={type:this.config.elbow?.type||"header-left",style:e};if(e==="simple"){const n=a.properties.elbow.properties.segment.default||{bar_width:90,bar_height:90,outer_curve:"auto"};r.segment={...n}}else{const n=a.properties.elbow.properties.segments.default||{gap:4,outer_segment:{bar_width:90,bar_height:90},inner_segment:{bar_width:60,bar_height:60}};r.segments=JSON.parse(JSON.stringify(n))}this._setConfigValue("elbow",r),this.requestUpdate()}_handleOuterCurveModeChange(e){const t=e.detail.value;if(t!=="css"){if(t==="manual"){const a=this.config.elbow?.segment?.bar_width,r=typeof a=="number"?a:90;this._setConfigValue("elbow.segment.outer_curve",r/2)}else this._setConfigValue("elbow.segment.outer_curve",t==="arm_width"?"auto":t);this.requestUpdate()}}_renderSegmentedElbowReferenceDiagram(){return i`
            <svg viewBox="0 0 380 185" style="width: 100%; max-width: 480px; height: auto;" overflow="hidden">
                <defs>
                    <marker id="sgA" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="var(--secondary-text-color,#aaa)"/>
                    </marker>
                    <marker id="sgDH" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto-start-reverse">
                        <polygon points="0 0,8 2.5,0 5" fill="var(--secondary-text-color,#aaa)"/>
                    </marker>
                    <marker id="sgC" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="#00CFFF"/>
                    </marker>
                    <marker id="sgB" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="#5599FF"/>
                    </marker>
                    <marker id="sgO" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="#FF8C00"/>
                    </marker>
                    <marker id="sgY" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="#FFAA33"/>
                    </marker>
                </defs>

                <g transform="translate(120, 28)">
                    <!-- Card outline -->
                    <rect x="0" y="0" width="${230}" height="${140}" fill="none"
                          stroke="var(--divider-color,#333)" stroke-width="1" stroke-dasharray="3,2"/>

                    <!-- Outer segment (blue) -->
                    <path d="${"M 65 0 L 230 0 L 230 18 L 73 18 A 28 28 0 0 0 45 46 L 45 140 L 0 140 L 0 65 A 65 65 0 0 1 65 0 Z"}" fill="#5599FF" opacity="0.80"/>

                    <!-- Inner segment (orange) -->
                    <path d="${"M 82 22 L 230 22 L 230 33 L 90 33 A 13 13 0 0 0 77 46 L 77 140 L 49 140 L 49 55 A 33 33 0 0 1 82 22 Z"}" fill="#FF8C00" opacity="0.85"/>

                    <!-- outer seg. outer_curve arc — cyan -->
                    <path d="M ${65} 0 A ${65} ${65} 0 0 0 0 ${65}"
                          fill="none" stroke="#00CFFF" stroke-width="2" stroke-dasharray="5,3"/>
                    <line x1="-15" y1="18" x2="14" y2="18" stroke="#00CFFF" stroke-width="1.5" marker-end="url(#sgC)"/>
                    <text x="-17" y="13" fill="#00CFFF" font-size="11" text-anchor="end" font-family="monospace">outer_curve</text>
                    <text x="-17" y="25" fill="#00CFFF" font-size="9" text-anchor="end">outer seg.</text>

                    <!-- outer seg. inner_curve arc — blue -->
                    <path d="M ${73} ${18} A ${28} ${28} 0 0 0 ${45} ${46}"
                          fill="none" stroke="#5599FF" stroke-width="2" stroke-dasharray="5,3"/>
                    <line x1="-15" y1="40" x2="${65}" y2="${38}"
                          stroke="#5599FF" stroke-width="1.5" marker-end="url(#sgB)"/>
                    <text x="-17" y="36" fill="#5599FF" font-size="11" text-anchor="end" font-family="monospace">inner_curve</text>
                    <text x="-17" y="48" fill="#5599FF" font-size="9" text-anchor="end">outer seg.</text>

                    <!-- bar_width: horizontal double-headed arrow showing width of vertical arm -->
                    <line x1="0" y1="115" x2="${45}" y2="115"
                          stroke="var(--secondary-text-color,#aaa)" stroke-width="1.5"
                          marker-start="url(#sgDH)" marker-end="url(#sgDH)"/>
                    <line x1="0" y1="111" x2="0" y2="119" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <line x1="${45}" y1="111" x2="${45}" y2="119" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <text x="-6" y="110" fill="var(--primary-text-color,#fff)" font-size="11" text-anchor="end" font-family="monospace">bar_width</text>
                    <text x="-6" y="122" fill="var(--secondary-text-color,#aaa)" font-size="9" text-anchor="end">outer seg.</text>

                    <!-- bar_height: vertical double-headed arrow showing height of horizontal arm -->
                    <line x1="${205}" y1="0" x2="${205}" y2="${18}"
                          stroke="var(--secondary-text-color,#aaa)" stroke-width="1.5"
                          marker-start="url(#sgDH)" marker-end="url(#sgDH)"/>
                    <line x1="${201}" y1="0" x2="${209}" y2="0" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <line x1="${201}" y1="${18}" x2="${209}" y2="${18}" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <text x="${205}" y="-13" fill="var(--primary-text-color,#fff)" font-size="11" text-anchor="middle" font-family="monospace">bar_height</text>
                    <text x="${205}" y="-2" fill="var(--secondary-text-color,#aaa)" font-size="9" text-anchor="middle">outer seg.</text>

                    <!-- gap annotation: dashed guide at inner left edge + measurement label -->
                    <line x1="${49}" y1="${20}" x2="${49}" y2="${138}"
                          stroke="var(--divider-color,#555)" stroke-width="1" stroke-dasharray="2,2"/>
                    <line x1="${46}" y1="${140*.62}" x2="${48}" y2="${140*.62}"
                          stroke="var(--secondary-text-color,#888)" stroke-width="1.5"/>
                    <text x="${94/2}" y="${140*.62-4}" fill="var(--secondary-text-color,#aaa)"
                          font-size="9" text-anchor="middle" font-family="monospace">gap</text>

                    <!-- inner seg. outer_curve arc — orange, leader into content area -->
                    <path d="M ${82} ${22} A ${33} ${33} 0 0 0 ${49} ${55}"
                          fill="none" stroke="#FF8C00" stroke-width="1.8" stroke-dasharray="4,3" opacity="0.9"/>
                    <line x1="${95}" y1="${69}" x2="${73}" y2="${46}"
                          stroke="#FF8C00" stroke-width="1.5" marker-end="url(#sgO)"/>
                    <text x="${97}" y="${66}" fill="#FF8C00" font-size="9" text-anchor="start">inner seg.</text>
                    <text x="${97}" y="${78}" fill="#FF8C00" font-size="11" text-anchor="start" font-family="monospace">outer_curve</text>

                    <!-- inner seg. inner_curve arc — amber, L-shaped leader routes below orange labels then up to arc -->
                    <path d="M ${90} ${33} A ${13} ${13} 0 0 0 ${77} ${46}"
                          fill="none" stroke="#FFAA33" stroke-width="1.8" stroke-dasharray="4,3" opacity="0.9"/>
                    <polyline points="${159},${117} ${86},${117} ${86},${44}"
                              fill="none" stroke="#FFAA33" stroke-width="1.5" marker-end="url(#sgY)"/>
                    <text x="${161}" y="${104}" fill="#FFAA33" font-size="9" text-anchor="start">inner seg.</text>
                    <text x="${161}" y="${116}" fill="#FFAA33" font-size="11" text-anchor="start" font-family="monospace">inner_curve</text>
                </g>
            </svg>
        `}_renderSegmentedLivePreview(e,t,a,r,n,u,o,p,l,m,y,x,k,g=false,d=false){if(!a||!r)return i``;const b=Math.min(90/a,50/r,110/Math.max(e||1,1),2.5),S=a*b,v=r*b,c=e*b,F=Math.min(t*b,Math.max(0,c-.5)),f=Math.max(c+28,v*2.5,70),s=Math.max(S*2,170),_=typeof x=="number"&&x>0?x*b:null,h=typeof k=="number"&&k>0?k*b:null,w=m==="manual"&&typeof y=="number"?Math.min(c,y*b,f-1,s-1):m==="card"&&(_!==null||h!==null)?Math.min(c,_??1/0,h??1/0,f-1,s-1):Math.min(c,f-1,s-1),R=c>0?Math.max(0,F*(w/c)):0,N=_!==null&&_>2&&_<f,W=h!==null&&h>2&&h<s,P=N&&w>_,L=W&&w>h,A=w<c-.5?w/b:null,Y=R<F-.5?R/b:null,q=`M ${w} 0 L ${s} 0 L ${s} ${v} L ${S+R} ${v} A ${R} ${R} 0 0 0 ${S} ${v+R} L ${S} ${f} L 0 ${f} L 0 ${w} A ${w} ${w} 0 0 1 ${w} 0 Z`,U=Math.max(l*b,4),E=o*b,M=p*b,D=S+U,O=v+U,j=s-D,H=f-O,K=g?Math.max(0,R-l*b):n*b,B=Math.max(0,Math.min(K,H-.5,j-.5)),z=g&&d?Math.max(0,Math.min(B/2,B-.5)):Math.max(0,Math.min(u*b,B-.5)),X=E>0&&M>0&&j>E&&H>M,$=X?`M ${D+B} ${O} L ${s} ${O} L ${s} ${O+M} L ${D+E+z} ${O+M} A ${z} ${z} 0 0 0 ${D+E} ${O+M+z} L ${D+E} ${f} L ${D} ${f} L ${D} ${O+B} A ${B} ${B} 0 0 1 ${D+B} ${O} Z`:null,se=f+(X?74:46),le=s+20;return i`
            <svg viewBox="0 0 ${le} ${se}" style="width: 100%; max-width: 380px; height: auto;" overflow="hidden">
                <g transform="translate(8, 6)">
                    <!-- Card background — makes the gap between segments visible -->
                    <rect x="0" y="0" width="${s}" height="${f}"
                          fill="var(--ha-card-background,var(--card-background-color,#1c1c2a))"
                          stroke="var(--divider-color,#444)" stroke-width="1" stroke-dasharray="4,3" rx="2"/>

                    <!-- Outer segment arms — blue, L-path naturally excludes the content area -->
                    <path d="${q}" fill="#5599FF" opacity="0.85"/>
                    <!-- outer outer_curve arc -->
                    <path d="M ${w} 0 A ${w} ${w} 0 0 0 0 ${w}"
                          fill="none" stroke="#00CFFF" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.9"/>
                    <!-- outer inner_curve arc -->
                    ${R>2?I`
                        <path d="M ${S+R} ${v} A ${R} ${R} 0 0 0 ${S} ${v+R}"
                              fill="none" stroke="#5599FF" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.9"/>
                    `:""}

                    <!-- Inner segment — orange, sits inside the gap -->
                    ${X?I`
                        <path d="${$}" fill="#FF8C00" opacity="0.85"/>
                        <!-- inner outer_curve arc -->
                        ${B>2?I`
                            <path d="M ${D+B} ${O} A ${B} ${B} 0 0 0 ${D} ${O+B}"
                                  fill="none" stroke="#FF8C00" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.85"/>
                        `:""}
                        <!-- inner inner_curve arc -->
                        ${z>2?I`
                            <path d="M ${D+E+z} ${O+M} A ${z} ${z} 0 0 0 ${D+E} ${O+M+z}"
                                  fill="none" stroke="#FFAA33" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.9"/>
                        `:""}
                    `:""}

                    <!-- Card boundary lines — dashed line + faint overlay shows what the card clips -->
                    ${N?I`
                        ${P?I`
                            <rect x="0" y="${_}" width="${s}" height="${f-_}"
                                  fill="#FF4444" opacity="0.10"/>
                        `:""}
                        <line x1="0" y1="${_}" x2="${s}" y2="${_}"
                              stroke="#FF4444" stroke-width="1.5" stroke-dasharray="5,3" opacity="0.8"/>
                        <text x="${s-3}" y="${_-3}" fill="#FF4444" font-size="8" text-anchor="end" opacity="0.9">↕ ${x}px</text>
                    `:""}
                    ${W?I`
                        ${L?I`
                            <rect x="${h}" y="0" width="${s-h}" height="${f}"
                                  fill="#FF4444" opacity="0.10"/>
                        `:""}
                        <line x1="${h}" y1="0" x2="${h}" y2="${f}"
                              stroke="#FF4444" stroke-width="1.5" stroke-dasharray="5,3" opacity="0.8"/>
                        <text x="${h+3}" y="10" fill="#FF4444" font-size="8" text-anchor="start" opacity="0.9">↔ ${k}px</text>
                    `:""}

                    <!-- Clamp indicator (bottom-right) -->
                    ${m==="none"?I`
                        <text x="${s-2}" y="${f-5}" fill="#7BCF7B" font-size="9" text-anchor="end" opacity="0.8">no clamp</text>
                    `:m==="card"?I`
                        <text x="${s-2}" y="${f-5}" fill="var(--secondary-text-color,#888)" font-size="9" text-anchor="end" opacity="0.7">card clamp</text>
                    `:I`
                        <text x="${s-2}" y="${f-5}" fill="var(--warning-color,#FFA500)" font-size="9" text-anchor="end" opacity="0.8">fixed clamp</text>
                    `}

                    <!-- Legend -->
                    <circle cx="4" cy="${f+14}" r="4" fill="#00CFFF" opacity="0.9"/>
                    <text x="12" y="${f+18}" fill="#00CFFF" font-size="9" font-family="monospace">outer_curve = ${A!==null?`${e.toFixed(1)}→${A.toFixed(1)}px`:`${e.toFixed(1)}px`}</text>
                    <circle cx="4" cy="${f+30}" r="4" fill="#5599FF" opacity="0.9"/>
                    <text x="12" y="${f+34}" fill="#5599FF" font-size="9" font-family="monospace">inner_curve = ${Y!==null?`${t.toFixed(1)}→${Y.toFixed(1)}px`:`${t.toFixed(1)}px`}</text>
                    ${X?I`
                        <circle cx="4" cy="${f+46}" r="4" fill="#FF8C00" opacity="0.9"/>
                        <text x="12" y="${f+50}" fill="#FF8C00" font-size="9" font-family="monospace">outer_curve = ${g?`${(B/b).toFixed(1)}px`:`${n.toFixed(1)}px`}</text>
                        <circle cx="4" cy="${f+62}" r="4" fill="#FFAA33" opacity="0.9"/>
                        <text x="12" y="${f+66}" fill="#FFAA33" font-size="9" font-family="monospace">inner_curve = ${g&&d?`${(z/b).toFixed(1)}px`:`${u.toFixed(1)}px`}</text>
                    `:""}
                </g>
            </svg>
        `}_renderElbowReferenceDiagram(){return i`
            <svg viewBox="0 0 380 185" style="width: 100%; max-width: 480px; height: auto;" overflow="hidden">
                <defs>
                    <marker id="rda" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="var(--secondary-text-color,#aaa)"/>
                    </marker>
                    <marker id="rdaDH" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto-start-reverse">
                        <polygon points="0 0,8 2.5,0 5" fill="var(--secondary-text-color,#aaa)"/>
                    </marker>
                    <marker id="rdc" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="#00CFFF"/>
                    </marker>
                    <marker id="rdy" markerWidth="8" markerHeight="8" refX="7" refY="2.5" orient="auto">
                        <polygon points="0 0,8 2.5,0 5" fill="#FFAA33"/>
                    </marker>
                </defs>

                <g transform="translate(120, 28)">
                    <!-- Elbow fill -->
                    <path d="${"M 60 0 L 230 0 L 230 22 L 110 22 A 30 30 0 0 0 80 52 L 80 140 L 0 140 L 0 60 A 60 60 0 0 1 60 0 Z"}" fill="var(--primary-color,#FF9900)" opacity="0.75"/>

                    <!-- bar_width: horizontal double-headed arrow showing width (thickness) of vertical arm -->
                    <line x1="0" y1="115" x2="${80}" y2="115"
                          stroke="var(--secondary-text-color,#aaa)" stroke-width="1.5"
                          marker-start="url(#rdaDH)" marker-end="url(#rdaDH)"/>
                    <line x1="0" y1="111" x2="0" y2="119" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <line x1="${80}" y1="111" x2="${80}" y2="119" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <text x="-6" y="110" fill="var(--primary-text-color,#fff)" font-size="11" text-anchor="end" font-family="monospace">bar_width</text>
                    <text x="-6" y="122" fill="var(--secondary-text-color,#aaa)" font-size="9" text-anchor="end">vertical arm</text>

                    <!-- bar_height: vertical double-headed arrow showing height (thickness) of horizontal arm -->
                    <line x1="${205}" y1="0" x2="${205}" y2="${22}"
                          stroke="var(--secondary-text-color,#aaa)" stroke-width="1.5"
                          marker-start="url(#rdaDH)" marker-end="url(#rdaDH)"/>
                    <line x1="${201}" y1="0" x2="${209}" y2="0" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <line x1="${201}" y1="${22}" x2="${209}" y2="${22}" stroke="var(--secondary-text-color,#aaa)" stroke-width="1"/>
                    <text x="${205}" y="-13" fill="var(--primary-text-color,#fff)" font-size="11" text-anchor="middle" font-family="monospace">bar_height</text>
                    <text x="${205}" y="-2" fill="var(--secondary-text-color,#aaa)" font-size="9" text-anchor="middle">horiz. arm</text>

                    <!-- outer_curve arc highlight — leader line points at arc midpoint (18,18) -->
                    <path d="M ${60} 0 A ${60} ${60} 0 0 0 0 ${60}"
                          fill="none" stroke="#00CFFF" stroke-width="2.5" stroke-dasharray="5,3"/>
                    <line x1="-15" y1="18" x2="14" y2="18" stroke="#00CFFF" stroke-width="1.5" marker-end="url(#rdc)"/>
                    <text x="-17" y="13" fill="#00CFFF" font-size="11" text-anchor="end" font-family="monospace">outer_curve</text>
                    <text x="-17" y="25" fill="#4DDDFF" font-size="9" text-anchor="end">sweep radius</text>

                    <!-- inner_curve arc highlight -->
                    <path d="M ${110} ${22} A ${30} ${30} 0 0 0 ${80} ${52}"
                          fill="none" stroke="#FFAA33" stroke-width="2.5" stroke-dasharray="5,3"/>
                    <line x1="${80}" y1="${52}" x2="${110}" y2="${82}" stroke="#FFAA33" stroke-width="1.5" marker-end="url(#rdy)"/>
                    <text x="${112}" y="${87}" fill="#FFAA33" font-size="11" text-anchor="start" font-family="monospace">inner_curve</text>
                    <text x="${112}" y="${99}" fill="#FFCC77" font-size="9" text-anchor="start">concave corner</text>
                </g>
            </svg>
        `}_renderCurveLivePreview(e,t,a,r,n,u,o,p){const l=Math.min(90/a,50/r,110/(e||1),2.5),m=a*l,y=r*l,x=e*l,k=Math.min(t*l,x-.5),g=Math.max(x+28,y*2.5,70),d=Math.max(m*2,170),b=typeof o=="number"&&o>0?o*l:null,S=typeof p=="number"&&p>0?p*l:null,v=n==="manual"&&typeof u=="number"?Math.min(x,u*l,g-1,d-1):n==="card"&&(b!==null||S!==null)?Math.min(x,b??1/0,S??1/0,g-1,d-1):Math.min(x,g-1,d-1),c=x>0?Math.max(0,k*(v/x)):0,F=b!==null&&b>2&&b<g,f=S!==null&&S>2&&S<d,s=F&&v>b,_=f&&v>S,h=v<x-.5?v/l:null,w=c<k-.5?c/l:null,R=`M ${v} 0 L ${d} 0 L ${d} ${y} L ${m+c} ${y} A ${c} ${c} 0 0 0 ${m} ${y+c} L ${m} ${g} L 0 ${g} L 0 ${v} A ${v} ${v} 0 0 1 ${v} 0 Z`,N=v>40?v/2-4:v+8,W=v>40?v/2-4:4,P=m+c/2,L=y+c+14,A=g+44,Y=d+20;return i`
            <svg viewBox="0 0 ${Y} ${A}" style="width: 100%; max-width: 380px; height: auto;" overflow="hidden">
                <defs>
                    <marker id="lpa" markerWidth="7" markerHeight="7" refX="6" refY="2.5" orient="auto">
                        <polygon points="0 0,7 2.5,0 5" fill="#00CFFF"/>
                    </marker>
                    <marker id="lpb" markerWidth="7" markerHeight="7" refX="6" refY="2.5" orient="auto">
                        <polygon points="0 0,7 2.5,0 5" fill="#FFAA33"/>
                    </marker>
                </defs>

                <g transform="translate(8, 6)">
                    <!-- Card outline -->
                    <rect x="0" y="0" width="${d}" height="${g}"
                          fill="none" stroke="var(--divider-color,#444)" stroke-width="1" stroke-dasharray="4,3" rx="2"/>

                    <!-- Elbow fill -->
                    <path d="${R}" fill="var(--primary-color,#FF9900)" opacity="0.8"/>

                    <!-- Outer arc annotation -->
                    <path d="M ${v} 0 A ${v} ${v} 0 0 0 0 ${v}"
                          fill="none" stroke="#00CFFF" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.9"/>
                    <text x="${N}" y="${W}"
                          fill="#00CFFF" font-size="10" text-anchor="middle" font-family="monospace"
                          dominant-baseline="auto">${h!==null?`${e.toFixed(1)}→${h.toFixed(1)}px`:`${e.toFixed(1)}px`}</text>

                    <!-- Inner arc annotation -->
                    <path d="M ${m+c} ${y} A ${c} ${c} 0 0 0 ${m} ${y+c}"
                          fill="none" stroke="#FFAA33" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.9"/>
                    ${c>6?I`
                        <text x="${P}" y="${L}"
                              fill="#FFAA33" font-size="10" text-anchor="middle" font-family="monospace">${w!==null?`${t.toFixed(1)}→${w.toFixed(1)}px`:`${t.toFixed(1)}px`}</text>
                    `:""}

                    <!-- Card boundary lines — dashed line + faint overlay shows what the card clips -->
                    ${F?I`
                        ${s?I`
                            <rect x="0" y="${b}" width="${d}" height="${g-b}"
                                  fill="#FF4444" opacity="0.10"/>
                        `:""}
                        <line x1="0" y1="${b}" x2="${d}" y2="${b}"
                              stroke="#FF4444" stroke-width="1.5" stroke-dasharray="5,3" opacity="0.8"/>
                        <text x="${d-3}" y="${b-3}" fill="#FF4444" font-size="8" text-anchor="end" opacity="0.9">↕ ${o}px</text>
                    `:""}
                    ${f?I`
                        ${_?I`
                            <rect x="${S}" y="0" width="${d-S}" height="${g}"
                                  fill="#FF4444" opacity="0.10"/>
                        `:""}
                        <line x1="${S}" y1="0" x2="${S}" y2="${g}"
                              stroke="#FF4444" stroke-width="1.5" stroke-dasharray="5,3" opacity="0.8"/>
                        <text x="${S+3}" y="10" fill="#FF4444" font-size="8" text-anchor="start" opacity="0.9">↔ ${p}px</text>
                    `:""}

                    <!-- Clamp-mode indicator (bottom-right) -->
                    ${n==="none"?I`
                        <text x="${d-2}" y="${g-5}" fill="#7BCF7B" font-size="9" text-anchor="end" opacity="0.8">no clamp</text>
                    `:n==="card"?I`
                        <text x="${d-2}" y="${g-5}" fill="var(--secondary-text-color,#888)" font-size="9" text-anchor="end" opacity="0.7">card clamp</text>
                    `:I`
                        <text x="${d-2}" y="${g-5}" fill="var(--warning-color,#FFA500)" font-size="9" text-anchor="end" opacity="0.8">fixed clamp</text>
                    `}

                    <!-- Legend row below card -->
                    <circle cx="4" cy="${g+14}" r="4" fill="#00CFFF" opacity="0.9"/>
                    <text x="12" y="${g+18}" fill="#00CFFF" font-size="10" font-family="monospace">outer_curve = ${h!==null?`${e.toFixed(1)}→${h.toFixed(1)}px`:`${e.toFixed(1)}px`}</text>
                    <circle cx="4" cy="${g+30}" r="4" fill="#FFAA33" opacity="0.9"/>
                    <text x="12" y="${g+34}" fill="#FFAA33" font-size="10" font-family="monospace">inner_curve = ${w!==null?`${t.toFixed(1)}→${w.toFixed(1)}px`:`${t.toFixed(1)}px`}</text>
                </g>
            </svg>
        `}_renderCurveModeMessage(e,t,a,r,n,u){const o=C(m=>m.toFixed(1),"f"),l=(e==="outer"?{auto:`bar_width ÷ 2 = ${o(r/2)} px. Classic LCARS sweep from the vertical arm.`,arm_height:`bar_height ÷ 2 = ${o(n/2)} px. Based on the horizontal arm: ${n<r?"smaller than auto for this config":"useful when bar_height is the dominant arm"}.`,arm_max:`max(${r}, ${n}) ÷ 2 = ${o(Math.max(r,n)/2)} px. Uses the larger arm; same as auto when bar_width ≥ bar_height. Recommended for consistent paired elbows.`,arm_min:`min(${r}, ${n}) ÷ 2 = ${o(Math.min(r,n)/2)} px. Tightest arc, based on the thinner arm. ${r!==n?"Significantly smaller than auto for asymmetric bars.":"Equal bars: same as auto."}`,arm_fill:`max(${r}, ${n}) = ${o(Math.max(r,n))} px. Maximum sweep: fills the entire dominant arm. Dramatic effect; arc may be clipped by the card edge.`}:{auto:`outer_curve ÷ 2 = ${o((u||a*2)/2)} px. LCARS concentric formula: matches the outer arc's curvature family.`,arm_max:`max(${r}, ${n}) ÷ 2 = ${o(Math.max(r,n)/2)} px. Independent of outer_curve, based on the larger arm.`,arm_width:`bar_width ÷ 2 = ${o(r/2)} px. Based on the vertical arm width.`,arm_height:`bar_height ÷ 2 = ${o(n/2)} px. Based on the horizontal arm: ${n<r?"tighter than arm_width for this config":"same as arm_width for this config"}.`,arm_min:`min(${r}, ${n}) ÷ 2 = ${o(Math.min(r,n)/2)} px. Tightest inner arc.`,arm_fill:`max(${r}, ${n}) = ${o(Math.max(r,n))} px. Very large inner arc; likely exceeds the outer. Use with care.`})[t];return l?i`
            <lcards-message type="info" message="${l}"></lcards-message>
        `:""}_handleInnerCurveModeChange(e){const t=e.detail.value;if(t!=="css"){if(t==="manual"){const a=this.config.elbow?.segment||{},r=typeof a.bar_width=="number"?a.bar_width:90;this._setConfigValue("elbow.segment.inner_curve",Math.round(r/4))}else t==="auto"?this._setConfigValue("elbow.segment.inner_curve",void 0):this._setConfigValue("elbow.segment.inner_curve",t);this.requestUpdate()}}_handleClampModeChange(e){const t=e.detail.value;t==="manual"?this._setConfigValue("elbow.segment.outer_curve_clamp",60):t==="card"?this._setConfigValue("elbow.segment.outer_curve_clamp",void 0):this._setConfigValue("elbow.segment.outer_curve_clamp",t),this.requestUpdate()}_handleSegCurveModeChange(e,t,a,r,n){t==="manual"?this._setConfigValue(e,a):t==="css"?this._setConfigValue(e,r):t==="auto"?this._setConfigValue(e,void 0):this._setConfigValue(e,n&&t==="arm_width"?"auto":t),this.requestUpdate()}_handleSegClampModeChange(e,t,a){t==="manual"?this._setConfigValue(e,a):t==="card"?this._setConfigValue(e,void 0):this._setConfigValue(e,t),this.requestUpdate()}_renderSegmentBar(e,t,{label:a,helper:r,shown:n,fallback:u,css:o,theme:p}){const l=this._isCssExpr(e)?"css":e==="theme"?"theme":"static",m=C(y=>{y!==l&&(this._setConfigValue(t,y==="css"?o:y==="theme"?"theme":u),this.requestUpdate())},"setMode");return this._follow(t,a,i`
            <ha-selector .hass=${this.hass} .label=${`${a} Mode`}
                .helper=${l==="css"?"CSS expression active":l==="theme"?`Follows ${p}`:"Static: fixed pixel value"}
                .selector=${{select:{mode:"dropdown",options:[{value:"static",label:"Static Value"},{value:"theme",label:`Theme Binding (${p})`},{value:"css",label:"CSS Expression (vw/vh/clamp/calc)"}]}}}
                .value=${l}
                @value-changed=${y=>m(y.detail.value)}>
            </ha-selector>
            ${l==="css"?this._renderCssField(a,e,t,u):l==="static"?i`
                    <ha-selector .hass=${this.hass} .label=${a} .helper=${r}
                        .selector=${{number:{min:10,max:500,step:5,mode:"slider",unit_of_measurement:"px"}}}
                        .value=${typeof e=="number"?e:n}
                        @value-changed=${y=>this._setConfigValue(t,y.detail.value)}>
                    </ha-selector>`:ne}
        `,typeof e=="number"?e:n)}_handleBarWidthModeChange(e){const t=e.detail.value;if(t==="css")this._setConfigValue("elbow.segment.bar_width","clamp(60px, 8vw, 120px)");else if(t==="theme")this._setConfigValue("elbow.segment.bar_width","theme");else{const a=this.config.elbow?.segment?.bar_width,r=typeof a=="number"?a:90;this._setConfigValue("elbow.segment.bar_width",r)}this.requestUpdate()}_handleBarHeightModeChange(e){const t=e.detail.value;if(t==="css"){this._setConfigValue("elbow.segment.bar_height","clamp(40px, 6vh, 90px)"),this.requestUpdate();return}if(t==="theme")this._setConfigValue("elbow.segment.bar_height","theme");else{const a=this.config.elbow?.segment?.bar_height,r=typeof a=="number"?a:90;this._setConfigValue("elbow.segment.bar_height",r)}this.requestUpdate()}_handleInnerOuterCurveToggle(e){if(e.detail.value){const a=this._calculateInnerOuterCurveAuto();this._setConfigValue("elbow.segments.inner_segment.outer_curve",a)}else this.config.elbow?.segments?.inner_segment?.outer_curve!==void 0&&this._removeConfigPath("elbow.segments.inner_segment.outer_curve");this.requestUpdate()}_handleDiagonalAngleModeChange(e){if(e.detail.value==="theme")this._setConfigValue("elbow.segment.diagonal_angle","theme");else{const a=this.config.elbow?.segment?.diagonal_angle,r=typeof a=="number"?a:45;this._setConfigValue("elbow.segment.diagonal_angle",r)}this.requestUpdate()}_handleOuterDiagonalAngleModeChange(e){if(e.detail.value==="theme")this._setConfigValue("elbow.segments.outer_segment.diagonal_angle","theme");else{const a=this.config.elbow?.segments?.outer_segment?.diagonal_angle,r=typeof a=="number"?a:45;this._setConfigValue("elbow.segments.outer_segment.diagonal_angle",r)}this.requestUpdate()}_handleInnerDiagonalAngleModeChange(e){if(e.detail.value==="theme")this._setConfigValue("elbow.segments.inner_segment.diagonal_angle","theme");else{const a=this.config.elbow?.segments?.inner_segment?.diagonal_angle,r=this.config.elbow?.segments?.outer_segment?.diagonal_angle,n=typeof a=="number"?a:typeof r=="number"?r:45;this._setConfigValue("elbow.segments.inner_segment.diagonal_angle",n)}this.requestUpdate()}_calculateInnerOuterCurveAuto(){const e=this.config.elbow?.segments?.outer_segment||{},t=this.config.elbow?.segments?.gap??4,a=e.bar_width??90,r=this.config.elbow?.segments?.inner_segment?.bar_width??60,n=e.outer_curve??a/2;return Math.max(0,n-t-r)}_setSegmentEntity(e,t){const a=structuredClone(this.config??{}),r=a.elbow?.segments?.[e];if(!r&&!t)return;a.elbow??={},a.elbow.segments??={};const n={...r??{}};delete n.entity_id,t?n.entity=t:delete n.entity,a.elbow.segments[e]=n,this._replaceConfig(a)}_renderSegmentEntityAndActions(e,t){const a=`elbow.segments.${e}`;return i`
            <lcards-form-section
                header="Entity and actions"
                description="This segment's own entity and tap actions (default: the card's)"
                icon="mdi:gesture-tap"
                ?expanded=${false}
                ?outlined=${false}>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Entity"}
                    .helper=${"Its colour state map and actions follow this entity (default: the card's entity)"}
                    .selector=${{entity:{}}}
                    .value=${J(t)||""}
                    @value-changed=${r=>this._setSegmentEntity(e,r.detail.value)}>
                </ha-selector>
                <lcards-multi-action-editor
                    .hass=${this.hass}
                    .actions=${{tap_action:t.tap_action,hold_action:t.hold_action,double_tap_action:t.double_tap_action}}
                    @value-changed=${r=>this._handleSegmentActionsChange(a,r)}>
                </lcards-multi-action-editor>
            </lcards-form-section>
        `}_handleSegmentActionsChange(e,t){t.stopPropagation();const a=t.detail.value||{},r=e.split(".").reduce((n,u)=>n?.[u],this.config)||{};for(const n of["tap_action","hold_action","double_tap_action"])a[n]?this._setConfigValue(`${e}.${n}`,a[n]):r[n]&&this._removeConfigPath(`${e}.${n}`)}_handleActionsChange(e){const t=e.detail.value,a={};t.tap_action&&(a.tap_action=t.tap_action),t.hold_action&&(a.hold_action=t.hold_action),t.double_tap_action&&(a.double_tap_action=t.double_tap_action);const r={...this.config,...a};!t.tap_action&&this.config.tap_action&&delete r.tap_action,!t.hold_action&&this.config.hold_action&&delete r.hold_action,!t.double_tap_action&&this.config.double_tap_action&&delete r.double_tap_action,this._replaceConfig(r)}_renderEffectsTab(){return i`
            <div class="tab-content-container">
                ${oe({header:"Combining effects",icon:"mdi:lightbulb-outline",body:i`
                        <p>Animations and filters work together. A few ideas:</p>
                        <ul>
                            <li>A <strong>glow</strong> filter with a <strong>pulse</strong> animation, for a breathing light.</li>
                            <li><strong>Blur</strong> and <strong>brightness</strong> filters with <strong>hover</strong> animations, for depth.</li>
                            <li><strong>SVG filters</strong> for displacement maps, morphology and more.</li>
                        </ul>
                    `})}

                <!-- Animations Section -->
                <lcards-form-section
                    header="Animations"
                    description="Trigger visual animations on user interactions or entity state changes"
                    icon="mdi:animation"
                    ?expanded=${true}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${this.config.animations||[]}
                        .cardElement=${this._cardElement}
                        @animations-changed=${e=>{this._updateConfig({animations:e.detail.value})}}>
                    </lcards-animation-editor>
                </lcards-form-section>

                <!-- Filters Section -->
                <lcards-form-section
                    header="Filters"
                    description="Apply visual filters to the entire elbow (CSS and SVG filter primitives)"
                    icon="mdi:auto-fix"
                    ?expanded=${true}>

                    <lcards-filter-editor
                        .hass=${this.hass}
                        .filters=${this.config.filters||[]}
                        @filters-changed=${e=>{this._updateConfig({filters:e.detail.value})}}>
                    </lcards-filter-editor>
                </lcards-form-section>

                <!-- Background Animation Section -->
                <lcards-form-section
                    header="Background Animation"
                    description="Animated canvas backgrounds (grids, hexagons, diagonals, nebulas, starfields, etc.)"
                    icon="mdi:grid"
                    ?expanded=${true}>

                    <lcards-background-animation-editor
                        .hass=${this.hass}
                        .config=${this.config.background_animation??[]}
                        @effects-changed=${e=>{const t={...this.config};delete t.background_animation,this.config=t,this._updateConfig({background_animation:e.detail.value})}}>
                    </lcards-background-animation-editor>

                </lcards-form-section>
            </div>
        `}_parseStylePx(e){if(typeof e!="string")return null;const t=e.match(/^(\d+(?:\.\d+)?)px$/);return t?parseFloat(t[1]):null}};C(te,"LCARdSElbowEditor");let ee=te;customElements.get("lcards-elbow-editor")||customElements.define("lcards-elbow-editor",ee);export{ee as LCARdSElbowEditor};
//# sourceMappingURL=lcards-elbow-editor-CU-yfUjK.js.map
