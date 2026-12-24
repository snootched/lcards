var et=Object.defineProperty;var kt=(p,e,t)=>e in p?et(p,e,{enumerable:true,configurable:true,writable:true,value:t}):p[e]=t;var b=(p,e)=>et(p,"name",{value:e,configurable:true});var $=(p,e,t)=>kt(p,typeof e!="symbol"?e+"":e,t);import{i as L,g as T,b as o,D as O,M as de,dw as Ce,l as c,A as w,dx as Ct,dy as G,dz as oe,dA as M,dB as At,dC as Tt,dD as Et,cz as Lt,aG as R,dE as Ot,dF as Nt,dG as Qe,dH as Mt,aT as Vt,G as tt,dI as at,aS as It,ah as xe,dJ as C,dK as E,dL as A,dM as F,t as z,ad as P,ab as B,dN as rt,dO as Dt,dP as Ht,dQ as st,dR as Rt,m as Pt,dS as zt,dT as Ae,dU as I,dV as Y,dW as he,dX as pe,dY as ue,dZ as me,d_ as q,d$ as ge,e0 as ve,e1 as K,e2 as W,e3 as fe,e4 as be,e5 as _e,e6 as ye,e7 as we,e8 as $e,e9 as Te,ea as Q,eb as Ee,ec as ne,ed as Le,ee as Oe,ef as Ne,eg as J,c5 as x,eh as Ft,ei as Me,cT as Ut,ej as it}from"./lcards-main-DwGTr9sB.js";import{F as ot,b as Bt,c as jt,e as Gt,f as Yt,g as nt,h as qt,w as yt}from"./lcards-color-picker-C8Olu9zP.js";import{a as N,e as Kt,r as Wt}from"./lcards-sound-source-selector-C3vtF4OW.js";import"./lcards-form-section-BuyXo6GG.js";import{r as Z}from"./filter-chips-DZ8GrePw.js";import{i as Qt}from"./keyed-B94w6Rzz.js";import{v as Jt,r as Xt}from"./effect-param-fields-Nk_koouH.js";const te=class te2 extends L{constructor(){super(),this.anchorConfig=void 0,this.hueShift=void 0,this.originalColors=void 0,this.showArrows=void 0,this.transformedColors=void 0,this.hiddenVariables=new Set}render(){return o`
      <div class="color-wheel-container">
        <svg viewBox="-130 -130 260 260" xmlns="http://www.w3.org/2000/svg">
          <!-- Define arrow markers -->
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto">
              <polygon points="0 0, 10 3, 0 6" fill="rgba(255, 255, 255, 0.8)" />
            </marker>
            <marker
              id="transform-arrowhead"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="2.5"
              orient="auto">
              <polygon points="0 0, 8 2.5, 0 5" fill="rgba(255, 255, 255, 0.5)" />
            </marker>
          </defs>

          <!-- Background HSL wheel -->
          ${this._renderHSLWheel()}

          <!-- Anchor range (if configured) -->
          ${this.anchorConfig?this._renderAnchorRange():""}

          <!-- Hue shift target indicator -->
          ${this.hueShift!==null&&this.hueShift!==void 0?this._renderHueShiftTarget():""}

          <!-- Transformation arrows -->
          ${this.showArrows?this._renderTransformationArrows():""}

          <!-- Original color positions -->
          ${this._renderOriginalDots()}

          <!-- Transformed color positions -->
          ${this._renderTransformedDots()}

          <!-- Center circle for reference -->
          <circle cx="0" cy="0" r="20" fill="none" stroke="var(--divider-color)" stroke-width="1" />
        </svg>
      </div>

      ${this._renderInteractiveLegend()}
    `}_renderInteractiveLegend(){return!this.originalColors||this.originalColors.length===0?o``:o`
      <div class="legend">
        ${this.originalColors.map((e,t)=>{const a=this.hiddenVariables.has(e.varName),r=this.transformedColors[t];return o`
            <div
              class="legend-item ${a?"hidden":""}"
              @click="${()=>this._toggleVariable(e.varName)}"
              title="${a?"Click to show":"Click to hide"}"
            >
              <div class="legend-shapes">
                <div class="legend-circle" style="background-color: ${e.color};"></div>
                <div class="legend-square" style="background-color: ${r?.color||e.color};"></div>
              </div>
              <span class="legend-label" title="${e.varName}">${e.name}</span>
            </div>
          `})}
      </div>
    `}_toggleVariable(e){this.hiddenVariables.has(e)?this.hiddenVariables.delete(e):this.hiddenVariables.add(e),this.hiddenVariables=new Set(this.hiddenVariables),this.requestUpdate()}_renderHSLWheel(){return O`
      <g class="hsl-wheel">
        ${Array.from({length:36}).map((r,s)=>{const i=s*360/36,n=(s+1)*360/36,l=(i+n)/2,d=this._hslToRgb(l,70,60);return O`
            <path
              class="hsl-wheel-segment"
              d="${this._createArcPath(25,100,i,n)}"
              fill="${d}"
            />
          `})}
      </g>
    `}_renderAnchorRange(){const{centerHue:e,range:t}=this.anchorConfig,a=(e-t+360)%360,r=(e+t)%360;return O`
      <path
        class="anchor-range"
        d="${this._createArcPath(95,115,a,r)}"
      />
      <text
        x="0"
        y="-110"
        class="wheel-label"
        style="font-weight: var(--ha-font-weight-medium);">
        Anchor Range
      </text>
    `}_renderHueShiftTarget(){const e=this.hueShift*Math.PI/180,t=105,a=125,r=Math.cos(e-Math.PI/2)*t,s=Math.sin(e-Math.PI/2)*t,i=Math.cos(e-Math.PI/2)*a,n=Math.sin(e-Math.PI/2)*a;return O`
      <line
        class="hue-shift-indicator"
        x1="${r}"
        y1="${s}"
        x2="${i}"
        y2="${n}"
      />
      <text
        x="${i*1.1}"
        y="${n*1.1}"
        class="wheel-label"
        style="font-weight: var(--ha-font-weight-medium);">
        Target Hue: ${this.hueShift}°
      </text>
    `}_renderTransformationArrows(){return this.originalColors.length!==this.transformedColors.length?"":O`
      <g class="transform-arrows">
        ${this.originalColors.filter(e=>!this.hiddenVariables.has(e.varName)).map((e,t)=>{const a=this.originalColors.indexOf(e),r=this.transformedColors[a],s=this._colorToPosition(e.color),i=this._colorToPosition(r.color);return Math.sqrt(Math.pow(i.x-s.x,2)+Math.pow(i.y-s.y,2))<2?"":O`
              <line
                class="transform-arrow"
                x1="${s.x}"
                y1="${s.y}"
                x2="${i.x}"
                y2="${i.y}"
              />
            `})}
      </g>
    `}_renderOriginalDots(){return O`
      <g class="original-dots">
        ${this.originalColors.filter(e=>!this.hiddenVariables.has(e.varName)).map(e=>{const t=this._colorToPosition(e.color);return O`
              <circle
                class="original-dot"
                cx="${t.x}"
                cy="${t.y}"
                r="5"
                fill="${e.color}"
                stroke="#000000"
                stroke-width="1"
                @mouseenter="${a=>this._handleDotHover(a,true)}"
                @mouseleave="${a=>this._handleDotHover(a,false)}"
              >
                <title>Original: ${e.name||e.varName||"Color"}
${e.color}</title>
              </circle>
            `})}
      </g>
    `}_renderTransformedDots(){return O`
      <g class="transformed-dots">
        ${this.transformedColors.filter((e,t)=>!this.hiddenVariables.has(this.originalColors[t]?.varName)).map(e=>{const t=this._colorToPosition(e.color),a=9;return O`
              <rect
                class="transformed-dot"
                x="${t.x-a/2}"
                y="${t.y-a/2}"
                width="${a}"
                height="${a}"
                fill="${e.color}"
                stroke="#ffffff"
                stroke-width="1"
                @mouseenter="${r=>this._handleDotHover(r,true)}"
                @mouseleave="${r=>this._handleDotHover(r,false)}"
              >
                <title>Transformed: ${e.name||"Color"}
${e.color}</title>
              </rect>
            `})}
      </g>
    `}_handleDotHover(e,t){const a=e.target;if(t){if(a.tagName==="circle")a.setAttribute("r","7");else{const s=parseFloat(a.getAttribute("x")),i=parseFloat(a.getAttribute("y")),n=parseFloat(a.getAttribute("width")),l=13,d=(l-n)/2;a.setAttribute("x",s-d),a.setAttribute("y",i-d),a.setAttribute("width",l),a.setAttribute("height",l)}a.setAttribute("stroke-width","2")}else{if(a.tagName==="circle")a.setAttribute("r","5");else{const s=parseFloat(a.getAttribute("x")),i=parseFloat(a.getAttribute("y")),n=parseFloat(a.getAttribute("width")),l=9,d=(n-l)/2;a.setAttribute("x",s+d),a.setAttribute("y",i+d),a.setAttribute("width",l),a.setAttribute("height",l)}a.setAttribute("stroke-width","1")}}_colorToPosition(e){const t=this._parseHSL(e);if(!t)return{x:0,y:0};const{hue:a,saturation:r}=t,s=a*Math.PI/180-Math.PI/2,i=25+r/100*75;return{x:Math.cos(s)*i,y:Math.sin(s)*i}}_createArcPath(e,t,a,r){const s=(a-90)*Math.PI/180,i=(r-90)*Math.PI/180,n=Math.cos(s)*e,l=Math.sin(s)*e,d=Math.cos(i)*e,u=Math.sin(i)*e,f=Math.cos(i)*t,h=Math.sin(i)*t,g=Math.cos(s)*t,v=Math.sin(s)*t,_=r-a>180?1:0;return`
      M ${n} ${l}
      A ${e} ${e} 0 ${_} 1 ${d} ${u}
      L ${f} ${h}
      A ${t} ${t} 0 ${_} 0 ${g} ${v}
      Z
    `}_parseHSL(e){if(!e)return null;if(e.startsWith("hsl")){const a=e.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);if(a)return{hue:parseInt(a[1]),saturation:parseInt(a[2]),lightness:parseInt(a[3])}}const t=this._parseRGB(e);return t?this._rgbToHsl(t.r,t.g,t.b):null}_parseRGB(e){const t=de.parseColor(e);return t?{r:t[0],g:t[1],b:t[2]}:null}_rgbToHsl(e,t,a){const[r,s,i]=de.rgbToHsl(e,t,a);return{hue:Math.round(r),saturation:Math.round(s),lightness:Math.round(i)}}_hslToRgb(e,t,a){return de.hslToRgb(e,t,a)}};b(te,"AlertModeColorWheel"),$(te,"properties",{originalColors:{type:Array},transformedColors:{type:Array},anchorConfig:{type:Object},hueShift:{type:Number},showLabels:{type:Boolean},showArrows:{type:Boolean},hiddenVariables:{type:Set,state:true}}),$(te,"styles",T`
    :host {
      display: block;
      width: 100%;
    }

    .color-wheel-container {
      width: 100%;
      max-width: 500px;
      margin: 0 auto;
      aspect-ratio: 1;
    }

    svg {
      width: 100%;
      height: 100%;
    }

    .hsl-wheel-segment {
      opacity: 0.7;
      transition: opacity 0.2s;
    }

    .hsl-wheel-segment:hover {
      opacity: 1;
      filter: brightness(1.1);
    }

    .anchor-range {
      fill: rgba(255, 255, 255, 0.15);
      stroke: rgba(255, 255, 255, 0.4);
      stroke-width: 2;
      stroke-dasharray: 5, 5;
    }

    .hue-shift-indicator {
      stroke: rgba(255, 255, 255, 0.8);
      stroke-width: 3;
      fill: none;
      marker-end: url(#arrowhead);
    }

    .original-dot {
      stroke: rgba(0, 0, 0, 0.8);
      stroke-width: 1;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .original-dot:hover {
      stroke-width: 2;
      filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.5));
      transform-origin: center;
    }

    .transformed-dot {
      stroke: rgba(255, 255, 255, 0.9);
      stroke-width: 1;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .transformed-dot:hover {
      stroke-width: 2;
      filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.8));
    }

    .transform-arrow {
      stroke: rgba(255, 255, 255, 0.5);
      stroke-width: 1.5;
      fill: none;
      marker-end: url(#transform-arrowhead);
    }

    .wheel-label {
      font-size: var(--ha-font-size-xs);
      fill: var(--primary-text-color);
      text-anchor: middle;
      pointer-events: none;
    }

    .legend {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 8px 12px;
      margin-top: 16px;
      font-size: var(--ha-font-size-s);
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s;
      user-select: none;
      border: var(--ha-border-width-sm) solid transparent;
    }

    .legend-item:hover {
      background: var(--secondary-background-color);
      border-color: var(--divider-color);
    }

    .legend-item.hidden {
      opacity: 0.4;
      text-decoration: line-through;
    }

    .legend-shapes {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }

    .legend-circle {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      border: var(--ha-border-width-sm) solid rgba(0, 0, 0, 0.8);
      flex-shrink: 0;
    }

    .legend-square {
      width: 8px;
      height: 8px;
      border: var(--ha-border-width-sm) solid rgba(255, 255, 255, 0.9);
      flex-shrink: 0;
    }

    .legend-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `);let Re=te;customElements.get("alert-mode-color-wheel")||customElements.define("alert-mode-color-wheel",Re);const ke=class ke2 extends L{constructor(){super(),this.hass=void 0,this.showGlobal=false,this.disabled=false,this._scopeTab="user",this._adminScopeUserId=null,this._adminScopeDeviceId=null,this._adminUserList=[],this._adminDeviceList=[],this._adminListsLoaded=false,this._globalWasShown=false,this._announcePending=false}_globalShown(){return this.showGlobal===true&&Ce(this.hass)}willUpdate(e){if(!e.has("showGlobal")&&!e.has("hass"))return;const t=this._globalShown();t!==this._globalWasShown&&(this._globalWasShown=t,t?(this._scopeTab="global",this._announcePending=true):this._scopeTab==="global"&&(this._scopeTab="user",this._announcePending=true))}updated(){this._announcePending&&(this._announcePending=false,this._fireChange())}connectedCallback(){super.connectedCallback(),this._loadAdminLists()}setScope(e){e==="global"&&!this._globalShown()||typeof e=="string"&&(this._scopeTab=e)}getCurrentScope(){return this._buildScopeDescriptor()}_isAdmin(){return this.hass?.user?.is_admin===true}_buildScopeDescriptor(){const e=this._scopeTab,t=e==="user"?this._adminScopeUserId??null:null,a=e==="device"?this._adminScopeDeviceId??null:null,r=this._isAdmin()&&(e==="user"&&t!==null||e==="device"&&a!==null);return{scope:e,userId:t,deviceId:a,isAdminTarget:r}}_fireChange(){this.dispatchEvent(new CustomEvent("scope-changed",{detail:this._buildScopeDescriptor(),bubbles:true,composed:true}))}_adminTargetName(){const e=this._scopeTab;return e==="user"&&this._adminScopeUserId?this._adminUserList.find(a=>a.id===this._adminScopeUserId)?.name??this._adminScopeUserId:e==="device"&&this._adminScopeDeviceId?this._adminDeviceList.find(a=>a.id===this._adminScopeDeviceId)?.name??this._adminScopeDeviceId:null}async _loadAdminLists(){if(!this._isAdmin()||this._adminListsLoaded)return;const e=this.hass?.connection;if(e){try{const[t,a,r]=await Promise.all([e.sendMessagePromise({type:"lcards/storage/users/list"}).catch(()=>({users:{}})),e.sendMessagePromise({type:"lcards/storage/devices/list"}).catch(()=>({devices:{}})),e.sendMessagePromise({type:"config/auth/list"}).catch(()=>[])]),s=new Set(Object.keys(t?.users??{}));this._adminUserList=(Array.isArray(r)?r:[]).filter(i=>i?.id&&!i.system_generated).map(i=>({id:i.id,name:i.name??i.id})),this._adminDeviceList=Object.entries(a?.devices??{}).map(([i,n])=>({id:i,name:n?.display_name??i})),this._adminListsLoaded=true,c.debug("[ScopeSelector] Loaded admin lists",{users:this._adminUserList.length,devices:this._adminDeviceList.length})}catch(t){c.warn("[ScopeSelector] Failed to load admin lists:",t)}this.requestUpdate()}}_onTabClick(e){this._scopeTab!==e&&(this._scopeTab=e,this._adminScopeUserId=null,this._adminScopeDeviceId=null,this._fireChange())}_onAdminTargetChange(e){const t=e.detail.value==="__own__"?null:e.detail.value||null,a=this._scopeTab==="user"?this._adminScopeUserId:this._adminScopeDeviceId;t!==a&&(this._scopeTab==="user"?this._adminScopeUserId=t:this._adminScopeDeviceId=t,this._fireChange())}static get styles(){return T`
      :host { display: block; }

      .scope-tabs {
        margin-bottom: var(--ha-space-2);
      }

      .admin-selector-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      .admin-selector-label {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        white-space: nowrap;
      }
      .admin-selector-input {
        flex: 1;
        min-width: 0;
      }

      .scope-context-banner {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 6px;
        font-size: var(--ha-font-size-s);
        background: color-mix(in srgb, var(--info-color, #03a9f4) 12%, transparent);
        border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--info-color, #03a9f4) 30%, transparent);
        margin-bottom: 8px;
      }
      .scope-context-banner.admin {
        background: color-mix(in srgb, var(--warning-color, #ff9800) 12%, transparent);
        border-color: color-mix(in srgb, var(--warning-color, #ff9800) 30%, transparent);
      }
    `}render(){const e=this._scopeTab,t=this._isAdmin(),a=e==="user"?this._adminScopeUserId:this._adminScopeDeviceId,r=t&&a!==null,s=this._adminTargetName();return o`
      <!-- ── SCOPE PILL SWITCHER ── -->
      ${Z({className:"scope-tabs",options:[...this._globalShown()?[{value:"global",label:"Global",icon:"mdi:earth"}]:[],{value:"user",label:"User",icon:"mdi:account"},{value:"device",label:"Device",icon:"mdi:laptop"}],selected:e,disabled:this.disabled,onSelect:b(i=>this._onTabClick(i),"onSelect")})}

      <!-- ── ADMIN SUBJECT SELECTOR (non-Global scopes only) ── -->
      ${t&&this._adminListsLoaded&&e!=="global"?o`
        <div class="admin-selector-row">
          <ha-icon icon="mdi:shield-account" style="color:var(--warning-color,#ff9800);flex-shrink:0;"></ha-icon>
          <span class="admin-selector-label">Edit as admin:</span>
          <ha-selector
            class="admin-selector-input"
            .hass=${this.hass}
            .selector=${{select:{options:[{value:"__own__",label:e==="user"?"My user (own)":"This device (own)"},...e==="user"?this._adminUserList.map(i=>({value:i.id,label:i.name||i.id})):this._adminDeviceList.map(i=>({value:i.id,label:i.name||i.id}))],mode:"dropdown"}}}
            .value=${a??"__own__"}
            @value-changed=${this._onAdminTargetChange}
          ></ha-selector>
        </div>
      `:w}

      <!-- ── SCOPE CONTEXT BANNER ── -->
      <div class="scope-context-banner ${r?"admin":"own"}">
        <ha-icon icon="${e==="device"?"mdi:laptop":e==="global"?"mdi:earth":"mdi:account-circle"}"></ha-icon>
        <span>
          ${r?o`Editing <strong>${e}</strong> overrides for <strong>${s}</strong>`:e==="global"?o`Editing <strong>global</strong> settings: the defaults for everyone on this install`:o`Editing your own <strong>${e}</strong> overrides`}
        </span>
      </div>
    `}};b(ke,"LCARdSScopeSelector"),$(ke,"properties",{hass:{type:Object},showGlobal:{type:Boolean},disabled:{type:Boolean},_scopeTab:{type:String,state:true},_adminScopeUserId:{type:String,state:true},_adminScopeDeviceId:{type:String,state:true},_adminUserList:{type:Array,state:true},_adminDeviceList:{type:Array,state:true},_adminListsLoaded:{type:Boolean,state:true}});let Pe=ke;customElements.get("lcards-scope-selector")||customElements.define("lcards-scope-selector",Pe);const S=b(p=>`Text colour rendered on top of ${p}.`,"textOn"),Zt=b(p=>`Icon colour rendered on top of ${p}.`,"iconOn"),U=b(p=>`Indicator colour HA-LCARS switches --lcars-alert-color to during a ${p} alert.`,"alertVariant"),X=b(p=>`Background colour for a ${p}-variant ha-label-badge.`,"labelBadgeVariant"),ea=[{key:"primary-color",label:"Primary Colour",group:"Core",role:"primary",tone:40,description:"Home Assistant's own accent colour: buttons, active toggles, selected tabs, and focus rings across stock Home Assistant UI."},{key:"accent-color",label:"Accent Colour",group:"Core",role:"primary",tone:40,description:"A secondary accent used alongside Primary Colour for less prominent highlights in stock Home Assistant components."},{key:"primary-background-color",label:"Primary Background",group:"Core",live:true,description:"The base page background behind every card and panel."},{key:"secondary-background-color",label:"Secondary Background",group:"Core",role:"neutral",tone:20,description:"Background for secondary surfaces: dialogs, list rows, form fields."},{key:"card-background-color",label:"Card Background",group:"Core",role:"neutral",tone:20,description:"Background colour of ha-card and every Lovelace card by default."},{key:"lcars-background-color",label:"LCARS Background",group:"Core",live:true,description:"HA-LCARS's own page background, layered under Primary Background for the LCARS look."},{key:"divider-color",label:"Divider",group:"Core",live:true,description:"Colour of divider lines between list items and sections (HA-LCARS's own default is transparent)."},{key:"primary-text-color",label:"Primary Text",group:"Text",live:true,description:"Default text colour used almost everywhere in stock Home Assistant UI."},{key:"secondary-text-color",label:"Secondary Text",group:"Text",live:true,description:"Muted/secondary text: captions, helper text, timestamps."},{key:"text-primary-color",label:"Text on Primary Background",group:"Text",live:true,description:"Text/icon colour placed on surfaces coloured with Primary Colour (e.g. filled buttons)."},{key:"text-accent-color",label:"Text on Accent Background",group:"Text",live:true,description:"Text/icon colour placed on surfaces coloured with Accent Colour."},{key:"disabled-text-color",label:"Disabled Text",group:"Text",live:true,description:"Text colour for disabled controls and unavailable entities."},{key:"lcars-primary-text",label:"LCARS Primary Text",group:"Text",live:true,description:"Default LCARS-styled text colour, layered under Home Assistant's own Primary Text."},{key:"lcars-secondary-text",label:"LCARS Secondary Text",group:"Text",fixed:"#bebebe",fixedDark:"#ffffff",description:"A dimmer LCARS text tone, derived from LCARS Primary Text for less prominent labels."},{key:"lcars-background-text",label:"LCARS Background Text",group:"Text",live:true,description:S("LCARS Background")},{key:"success-color",label:"Success",group:"Status Colours",role:"green",tone:40,description:"Colour for success alerts, badges, and positive indicators across stock Home Assistant UI."},{key:"warning-color",label:"Warning",group:"Status Colours",role:"orange",tone:40,description:"Colour for warning alerts and caution indicators."},{key:"error-color",label:"Error",group:"Status Colours",role:"red",tone:40,description:"Colour for error alerts and failure indicators."},{key:"info-color",label:"Info",group:"Status Colours",role:"primary",tone:40,description:"Colour for informational alerts and neutral notices."},{key:"state-active-color",label:"State: Active",group:"Status Colours",live:true,description:"Global Fallback: an entity icon's colour for any 'active' state with no more specific var set (see Domain & State Colours)."},{key:"state-inactive-color",label:"State: Inactive",group:"Status Colours",live:true,description:"Global Fallback: an entity icon's colour for any 'inactive' state with no more specific var set."},{key:"state-unavailable-color",label:"State: Unavailable",group:"Status Colours",live:true,description:"Icon colour for an entity whose state is unavailable."},{key:"state-unknown-color",label:"State: Unknown",group:"Status Colours",live:true,description:"Icon colour for an entity whose state is unknown."},{key:"state-color",label:"State: Default Icon",group:"Status Colours",live:true,description:"Default icon colour for domains/states with no active/inactive distinction at all."},{key:"label-badge-text-color",label:"Label Badge Text",group:"Status Colours",live:true,description:"Text colour shown on every ha-label-badge, regardless of its background variant."},{key:"label-badge-red",label:"Label Badge: Red",group:"Status Colours",role:"red",tone:40,description:X("red")},{key:"label-badge-yellow",label:"Label Badge: Yellow",group:"Status Colours",role:"orange",tone:40,description:X("yellow")},{key:"label-badge-blue",label:"Label Badge: Blue",group:"Status Colours",role:"primary",tone:40,description:X("blue")},{key:"label-badge-green",label:"Label Badge: Green",group:"Status Colours",role:"green",tone:40,description:X("green")},{key:"label-badge-grey",label:"Label Badge: Grey",group:"Status Colours",role:"neutral",tone:60,description:X("grey")},{key:"energy-non-fossil-color",label:"Energy: Non-Fossil",group:"Status Colours",role:"green",tone:40,description:"Colour for the non-fossil energy indicator on the Energy dashboard's distribution card."},{key:"lcars-ui-primary",label:"LCARS UI Primary",group:"LCARS UI",role:"primary",tone:40,description:"The boldest of HA-LCARS's 4 UI colour tiers: the most prominent chrome elements (see UI Colour Tiers preview)."},{key:"lcars-ui-primary-text",label:"LCARS UI Primary Text",group:"LCARS UI",live:true,description:S("LCARS UI Primary")},{key:"lcars-ui-secondary",label:"LCARS UI Secondary",group:"LCARS UI",role:"neutral",tone:60,description:"The second of HA-LCARS's 4 UI colour tiers."},{key:"lcars-ui-secondary-text",label:"LCARS UI Secondary Text",group:"LCARS UI",live:true,description:S("LCARS UI Secondary")},{key:"lcars-ui-tertiary",label:"LCARS UI Tertiary",group:"LCARS UI",role:"primary",tone:40,description:"The third of HA-LCARS's 4 UI colour tiers."},{key:"lcars-ui-tertiary-text",label:"LCARS UI Tertiary Text",group:"LCARS UI",live:true,description:S("LCARS UI Tertiary")},{key:"lcars-ui-quaternary",label:"LCARS UI Quaternary",group:"LCARS UI",role:"neutral",tone:20,description:"The most muted of HA-LCARS's 4 UI colour tiers."},{key:"lcars-ui-quaternary-text",label:"LCARS UI Quaternary Text",group:"LCARS UI",role:"neutral",tone:90,description:S("LCARS UI Quaternary")},{key:"lcars-ui-accent-color",label:"LCARS UI Accent",group:"LCARS UI",role:"primary",tone:40,description:"A dedicated accent tier, separate from the primary/secondary/tertiary/quaternary stack, for standout chrome elements."},{key:"lcars-ui-accent-text",label:"LCARS UI Accent Text",group:"LCARS UI",live:true,description:S("LCARS UI Accent")},{key:"lcars-ui-text-heading",label:"LCARS UI Heading Text",group:"LCARS UI",role:"neutral",tone:90,description:"Heading text colour for LCARS-styled panels and section titles."},{key:"lcars-ui-app-header-background-color",label:"App Header Background",group:"LCARS UI",role:"primary",tone:40,description:"Background colour of Home Assistant's top app header bar."},{key:"lcars-ui-app-header-text-color",label:"App Header Text",group:"LCARS UI",live:true,description:S("App Header Background")},{key:"lcars-ui-app-header-clock",label:"App Header Clock",group:"LCARS UI",role:"neutral",tone:90,description:"Colour of the clock shown in the app header, if enabled."},{key:"lcars-ui-config-button",label:"Config Button",group:"LCARS UI",role:"primary",tone:40,description:"Background colour of the settings/config button chip."},{key:"lcars-ui-config-icon",label:"Config Icon",group:"LCARS UI",live:true,description:Zt("Config Button")},{key:"lcars-card-top-color",label:"Card Top",group:"Cards",role:"primary",tone:40,description:"Top band colour for HA-LCARS's card_mod card styling (header-*/top card_mod classes)."},{key:"lcars-card-top-text",label:"Card Top Text",group:"Cards",live:true,description:S("Card Top")},{key:"lcars-card-mid-color",label:"Card Middle",group:"Cards",role:"neutral",tone:60,description:"Middle band colour for HA-LCARS's card_mod card styling (middle-* card_mod classes)."},{key:"lcars-card-mid-text",label:"Card Middle Text",group:"Cards",live:true,description:S("Card Middle")},{key:"lcars-card-button-color",label:"Card Button",group:"Cards",role:"primary",tone:40,description:"Colour for HA-LCARS's card_mod button classes (button-small/-large/-lozenge/-bullet)."},{key:"lcars-card-button-text",label:"Card Button Text",group:"Cards",live:true,description:S("Card Button")},{key:"lcars-card-bottom-color",label:"Card Bottom",group:"Cards",role:"neutral",tone:60,description:"Bottom band colour for HA-LCARS's card_mod card styling (footer-*/bottom card_mod classes)."},{key:"lcars-card-bottom-text",label:"Card Bottom Text",group:"Cards",live:true,description:S("Card Bottom")},{key:"lcars-settings-card-color",label:"Settings Card",group:"Cards",role:"neutral",tone:60,description:"Background colour for HA-LCARS's settings-card card_mod class."},{key:"lcars-settings-card-text",label:"Settings Card Text",group:"Cards",role:"neutral",tone:90,description:S("Settings Card")},{key:"mdc-theme-primary",label:"MDC Theme Primary",group:"Cards",role:"neutral",tone:90,description:"Primary colour for legacy Material (MWC) components still used in Home Assistant: alerts, dialogs, entity pickers."},{key:"mdc-theme-secondary",label:"MDC Theme Secondary",group:"Cards",role:"neutral",tone:90,description:"Secondary colour for the same legacy Material components."},{key:"mdc-theme-on-primary",label:"MDC Theme On Primary",group:"Cards",live:true,description:S("MDC Theme Primary")},{key:"mdc-theme-on-secondary",label:"MDC Theme On Secondary",group:"Cards",live:true,description:S("MDC Theme Secondary")},{key:"control-circular-slider-background",label:"Thermostat Slider Background",group:"Cards",role:"neutral",tone:20,description:"Track background colour for the circular thermostat/climate slider control."},{key:"lcars-sidebar-background",label:"Sidebar Background",group:"Sidebar",live:true,description:"Background colour of the Home Assistant sidebar navigation panel."},{key:"lcars-sidebar-text",label:"Sidebar Text",group:"Sidebar",role:"neutral",tone:90,description:"Heading/label text colour in the sidebar, distinct from individual item text."},{key:"lcars-sidebar-icon-color",label:"Sidebar Icon",group:"Sidebar",role:"neutral",tone:90,description:"Icon colour for unselected sidebar navigation items."},{key:"lcars-sidebar-icon-background",label:"Sidebar Icon Background",group:"Sidebar",role:"neutral",tone:20,description:"Background chip colour behind each sidebar item's icon."},{key:"lcars-sidebar-item-color",label:"Sidebar Item",group:"Sidebar",role:"neutral",tone:90,description:"Text colour for unselected sidebar navigation items."},{key:"lcars-sidebar-selected-color",label:"Sidebar Selected",group:"Sidebar",role:"primary",tone:40,description:"Colour used for the currently-selected sidebar item (icon and text)."},{key:"lcars-sidebar-notification-color",label:"Sidebar Notification",group:"Sidebar",role:"red",tone:40,description:"Background colour for the notification-count badge on sidebar items."},{key:"lcars-tooltip-background",label:"Tooltip Background",group:"Tooltip & Misc",role:"neutral",tone:60,description:"Background colour of Home Assistant's hover tooltips (e.g. an entity's more-info tooltip)."},{key:"lcars-tooltip-text",label:"Tooltip Text",group:"Tooltip & Misc",live:true,description:S("Tooltip Background")},{key:"lcars-ripple-color",label:"Ripple Effect",group:"Tooltip & Misc",role:"primary",tone:40,description:"Tint colour for the press/hover ripple effect on interactive HA-LCARS elements."},{key:"input-dropdown-icon-color",label:"Input Dropdown Icon",group:"Tooltip & Misc",role:"neutral",tone:90,description:"Dropdown-arrow icon colour on multi-select form fields."},{key:"ha-outlined-field-container-color",label:"Outlined Field Container",group:"Tooltip & Misc",role:"neutral",tone:90,description:"Border/container colour for Home Assistant's newer outlined text-field component."},{key:"markdown-code-text-color",label:"Markdown Code Text",group:"Tooltip & Misc",live:true,description:"Text colour for inline code blocks rendered inside markdown cards and the assist chat."},{key:"code-editor-background-color",label:"Code Editor Background",group:"Tooltip & Misc",live:true,description:"Background colour of Home Assistant's built-in YAML/code editor."},{key:"lcars-alert-color",label:"Alert (current)",group:"Alert Colours",live:true,description:"The currently-active alert indicator colour. HA-LCARS switches this between the variants below at runtime."},{key:"lcars-alert-red",label:"Alert: Red",group:"Alert Colours",live:true,description:U("Red")},{key:"lcars-alert-yellow",label:"Alert: Yellow",group:"Alert Colours",live:true,description:U("Yellow")},{key:"lcars-alert-blue",label:"Alert: Blue",group:"Alert Colours",live:true,description:U("Blue")},{key:"lcars-alert-white",label:"Alert: White",group:"Alert Colours",live:true,description:U("White")},{key:"lcars-alert-uv",label:"Alert: UV",group:"Alert Colours",live:true,description:U("UV")},{key:"lcars-alert-uvc",label:"Alert: UVC",group:"Alert Colours",live:true,description:U("UVC")}],ta=new Set(ea.map(p=>p.key)),Ve=[{value:"green_alert",label:"Green alert (normal)",short:"GRN",dot:"var(--success-color)"},{value:"red_alert",label:"Red alert",short:"RED",dot:"var(--error-color)"},{value:"blue_alert",label:"Blue alert",short:"BLU",dot:"var(--info-color)"},{value:"yellow_alert",label:"Yellow alert",short:"YEL",dot:"var(--warning-color)"},{value:"gray_alert",label:"Gray alert",short:"GRY",dot:"var(--disabled-color)"},{value:"black_alert",label:"Black alert",short:"BLK",dot:"var(--primary-background-color)"}],aa=[{title:"UI Colours",colors:[{name:"Primary",key:"lcars-ui-primary"},{name:"Secondary",key:"lcars-ui-secondary"},{name:"Tertiary",key:"lcars-ui-tertiary"},{name:"Quaternary",key:"lcars-ui-quaternary"},{name:"Accent",key:"lcars-ui-accent-color"}]},{title:"Card Colours",colors:[{name:"Top",key:"lcars-card-top-color"},{name:"Mid",key:"lcars-card-mid-color"},{name:"Button",key:"lcars-card-button-color"},{name:"Bottom",key:"lcars-card-bottom-color"},{name:"Settings",key:"lcars-settings-card-color"}]},{title:"Alert Colours",colors:[{name:"Current",key:"lcars-alert-color"},{name:"Red",key:"lcars-alert-red"},{name:"Yellow",key:"lcars-alert-yellow"},{name:"Blue",key:"lcars-alert-blue"},{name:"White",key:"lcars-alert-white"},{name:"UV",key:"lcars-alert-uv"},{name:"UVC",key:"lcars-alert-uvc"}]},{title:"State Colours",colors:[{name:"Success",key:"success-color"},{name:"Warning",key:"warning-color"},{name:"Error",key:"error-color"},{name:"Info",key:"info-color"},{name:"Active",key:"state-active-color"},{name:"Inactive",key:"state-inactive-color"},{name:"Unavailable",key:"state-unavailable-color"},{name:"Unknown",key:"state-unknown-color"}]}];function lt(){return aa.map(p=>({title:p.title,colors:p.colors.filter(e=>ta.has(e.key)).map(e=>({name:e.name,cssVar:`--${e.key}`}))}))}b(lt,"getAlertLabColorGroups");const Je=class Je2 extends L{static get properties(){return{hass:{type:Object},_tokens:{type:Array,state:true},_filteredTokens:{type:Array,state:true},_searchQuery:{type:String,state:true},_selectedCategory:{type:String,state:true},_isLoading:{type:Boolean,state:true},_activeTheme:{type:Object,state:true},_sortColumn:{type:String,state:true},_sortDirection:{type:String,state:true},_activeView:{type:String,state:true},_cssVariables:{type:Array,state:true},_filteredCssVars:{type:Array,state:true},_haThemeName:{type:String,state:true},_allCssVariables:{type:Array,state:true},_filteredAllVars:{type:Array,state:true},_selectedAllVarsCategory:{type:String,state:true},_selectedFamily:{type:String,state:true},_cssVarSortColumn:{type:String,state:true},_cssVarSortDirection:{type:String,state:true},_alertModePreview:{type:Boolean,state:true},_selectedAlertMode:{type:String,state:true},_alertLabParams:{type:Object,state:true},_livePreviewEnabled:{type:Boolean,state:true},_originalLcarsColors:{type:Object,state:true},_showFullPreview:{type:Boolean,state:true},_activeVizTab:{type:String,state:true},_helperSaveMessage:{type:Object,state:true},_overridesScopeInfo:{type:Object,state:true},_overridesError:{type:String,state:true},_overridesFilter:{type:String,state:true},_activeEditToken:{type:String,state:true},_editPendingValue:{type:String,state:true},_scopeOverridesCache:{type:Object,state:true},_overridesLoading:{type:Boolean,state:true}}}constructor(){super(),this.hass=void 0,this._tokens=[],this._filteredTokens=[],this._searchQuery="",this._selectedCategory="all",this._isLoading=false,this._selectedFamily="all",this._activeTheme=null,this._sortColumn="path",this._sortDirection="asc",this._cssVarSortColumn="hue",this._cssVarSortDirection="asc",this._activeView="alert-lab",this._cssVariables=[],this._filteredCssVars=[],this._haThemeName="Unknown",this._allCssVariables=[],this._filteredAllVars=[],this._selectedAllVarsCategory="all",this._expandedCategories=new Set,this._expandedTokenCategories=new Set,this._alertModePreview=false,this._selectedAlertMode="red_alert",this._alertLabParams={},this._livePreviewEnabled=false,this._originalLcarsColors=null,this._showFullPreview=false,this._activeVizTab="preview",this._helperSaveMessage=null,this._overridesScopeInfo={scope:"user",userId:null,deviceId:null,isAdminTarget:false},this._overridesError=null,this._overridesFilter="",this._activeEditToken=null,this._editPendingValue="",this._scopeOverridesCache=null,this._overridesLoading=false,this._handleKeydown=this._handleKeydown.bind(this)}connectedCallback(){super.connectedCallback(),document.addEventListener("keydown",this._handleKeydown,true),this._initialize()}_initialize(){c.debug("[ThemeTokenBrowser] Initializing"),this._scanCssVariables(),this._scanAllCssVariables(),this._detectHaTheme(),this._applyFilters(),this._originalLcarsColors=Ct(document.documentElement),window.lcards?.getAlertMode&&(this._selectedAlertMode=window.lcards.getAlertMode(),c.debug("[AlertLab] Initialized with current mode:",this._selectedAlertMode)),this._loadAlertLabFromHelpers()}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("keydown",this._handleKeydown,true)}_handleKeydown(e){if((e.ctrlKey||e.metaKey)&&e.key==="f"){e.preventDefault(),e.stopPropagation();const t=this.shadowRoot?.querySelector(".dialog-search");t&&t.focus();return}}static get styles(){return[N,Kt,T`
        :host {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 0;
          overflow: hidden;
        }

        /* Studio Layout Container */

        /* Dialog styles */
        ha-dialog {
          --ha-dialog-width-md: 90vw;
          --ha-dialog-min-height: 80vh;
          --ha-dialog-max-height: 80vh;
        }

        ha-tab-group-tab ha-icon {
          --mdc-icon-size: 18px;
          margin-right: var(--ha-space-2);
        }

      .dialog-content {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        overflow: hidden;

      .tabs-container {
        display: flex;
        overflow-x: auto;
        overflow-y: hidden;
        flex-wrap: nowrap;
        scroll-behavior: smooth;
        scrollbar-width: thin;
        border-bottom: var(--ha-border-width-md) solid var(--divider-color);
        margin-bottom: 0;
      }

      .tabs-container::-webkit-scrollbar {
        height: 4px;
      }

      .tabs-container::-webkit-scrollbar-thumb {
        background: var(--primary-color);
        border-radius: 2px;
      }

      /* HA native tab styling (Issue #82) */
      ha-tab-group {
        display: block;
        margin-bottom: var(--ha-space-3);
        padding: 0;
      }

      .theme-info {
        display: flex;
        gap: var(--ha-space-3);
        padding: var(--ha-space-3) var(--ha-space-6);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
        background: var(--secondary-background-color);
      }

      .theme-info-badge {
        padding: var(--ha-space-2) var(--ha-space-4);
        background: var(--secondary-background-color);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-sm);
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
      }

      .theme-info-badge strong {
        color: var(--secondary-text-color);
        font-weight: var(--ha-font-weight-normal);
      }

      .theme-info-badge .theme-name {
        color: var(--primary-color);
        font-weight: var(--ha-font-weight-medium);
      }

      .search-container {
        padding: var(--ha-space-3) var(--ha-space-6);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
        display: flex;
        gap: var(--ha-space-3);
        align-items: center;
      }

      .search-wrapper {
        flex: 1;
        position: relative;
        min-width: 400px;
      }

      .dialog-search {
        width: 100%;
      }

      .search-clear {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        --ha-icon-button-size: 32px;
      }

      .search-result-count {
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-m);
        white-space: nowrap;
        padding: 0 var(--ha-space-2);
      }

      .category-filters {
        display: flex;
        gap: var(--ha-space-2);
        flex-wrap: wrap;
        padding: var(--ha-space-4) var(--ha-space-6);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .chip-swatch {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: var(--ha-border-radius-circle);
        border: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .dialog-body {
        flex: 1;
        overflow: auto;
        padding: 0;
      }

      /* Alert Lab: dialog-body becomes flex container without scroll */
      .dialog-body:has(.alert-lab-container) {
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      .css-vars-columns {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0;
        height: 100%;
      }

      .css-vars-column {
        overflow: auto;
        border-right: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .css-vars-column:last-child {
        border-right: none;
      }

      .css-vars-column h4 {
        position: sticky;
        top: 0;
        background: var(--primary-background-color);
        padding: var(--ha-space-4) var(--ha-space-6) var(--ha-space-2);
        margin: 0;
        color: var(--primary-text-color);
        border-bottom: var(--ha-border-width-md) solid var(--divider-color);
        z-index: 1;
      }

      .token-table {
        width: 100%;
        border-collapse: collapse;
        background: var(--primary-background-color);
      }

      .token-table thead {
        position: sticky;
        top: 0;
        background: var(--primary-background-color);
        z-index: 1;
        box-shadow: var(--ha-box-shadow-s);
      }

      .token-table th {
        text-align: left;
        padding: var(--ha-space-3) var(--ha-space-4);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
        border-bottom: var(--ha-border-width-md) solid var(--divider-color);
        cursor: pointer;
        user-select: none;
      }

      .token-table th:hover {
        background: var(--secondary-background-color);
      }

      .token-table th .sort-indicator {
        margin-left: var(--ha-space-1);
        font-size: var(--ha-font-size-xs);
        color: var(--secondary-text-color);
      }

      .token-table td {
        padding: var(--ha-space-3) var(--ha-space-4);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
        vertical-align: middle;
      }

      .token-table tbody tr:hover {
        background: var(--secondary-background-color);
      }

      .token-path-cell {
        font-family: 'Courier New', monospace;
        font-size: var(--ha-font-size-s);
        color: var(--primary-color);
        word-break: break-all;
        max-width: 300px;
      }

      .token-value-cell {
        font-family: 'Courier New', monospace;
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        word-break: break-all;
        max-width: 300px;
      }

      .token-resolution {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
      }

      .raw-value {
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s);
        opacity: 0.8;
      }

      .resolution-arrow {
        color: var(--primary-color);
        font-size: var(--ha-font-size-xs);
        font-weight: var(--ha-font-weight-bold);
        padding: 2px 0;
      }

      .resolved-value {
        color: var(--primary-text-color);
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-s);
      }

      .token-preview-cell {
        width: 60px;
        text-align: center;
      }

      .color-preview {
        width: 32px;
        height: 32px;
        border-radius: var(--ha-border-radius-sm);
        border: var(--ha-border-width-md) solid var(--divider-color);
        display: inline-block;
        box-shadow: inset 0 0 0 var(--ha-border-width-sm) var(--divider-color);
      }

      /* Alert mode preview swatches */
      .alert-mode-swatches {
        display: flex;
        gap: 3px;
        flex-wrap: nowrap;
        align-items: center;
        justify-content: flex-start;
      }

      .alert-swatch {
        width: 22px;
        height: 22px;
        border-radius: 3px;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        cursor: pointer;
        transition: transform 0.1s ease;
        box-shadow: inset 0 0 0 var(--ha-border-width-sm) var(--divider-color);
        position: relative;
        flex-shrink: 0;
      }

      .alert-swatch:hover {
        transform: scale(1.3);
        z-index: 10;
      }

      .alert-swatch.active-mode {
        border: var(--ha-border-width-md) solid var(--primary-color);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-color) 30%, transparent);
      }

      /* Alert mode toggle button in header */
      .alert-mode-toggle {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        padding: var(--ha-space-2) var(--ha-space-4);
        background: var(--secondary-background-color);
        border-radius: var(--ha-border-radius-md);
        cursor: pointer;
        user-select: none;
        transition: background var(--ha-animation-duration-normal, 0.2s) ease;
      }

      .alert-mode-toggle:hover {
        background: var(--divider-color);
      }

      .alert-mode-toggle.active {
        background: var(--primary-color);
        color: var(--text-primary-color);
      }

      .alert-mode-toggle ha-icon {
        --mdc-icon-size: 20px;
      }

      .alert-mode-toggle-label {
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
      }

      .alert-mode-info {
        display: flex;
        align-items: center;
        gap: var(--ha-space-3);
        flex-wrap: wrap;
      }

      .hsl-formula-info {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        padding: 6px var(--ha-space-3);
        background: var(--secondary-background-color);
        border-radius: 6px;
      }

      /* HSL Formula Table */
      .hsl-formula-table {
        margin-top: var(--ha-space-3);
        border-radius: var(--ha-border-radius-md);
        overflow: hidden;
        border: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .hsl-formula-table table {
        width: 100%;
        border-collapse: collapse;
      }

      .hsl-formula-table th,
      .hsl-formula-table td {
        padding: var(--ha-space-2) var(--ha-space-3);
        text-align: left;
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
        font-size: var(--ha-font-size-m);
      }

      .hsl-formula-table th {
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }

      .hsl-formula-table td {
        font-family: 'Courier New', monospace;
        color: var(--secondary-text-color);
      }

      .hsl-formula-table tr:last-child td {
        border-bottom: none;
      }

      .hsl-formula-table .mode-name {
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
        font-family: inherit;
      }

      .hsl-formula-table .mode-dot {
        display: inline-block;
        width: 10px;
        height: 10px;
        margin-right: 6px;
        border-radius: var(--ha-border-radius-circle);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        vertical-align: middle;
      }

      /* Alert mode swatch legend */
      .alert-mode-legend {
        display: flex;
        gap: 3px;
        flex-wrap: nowrap;
        align-items: center;
        justify-content: flex-start;
        margin-top: 2px;
      }

      .alert-legend-label {
        width: 22px;
        height: 12px;
        font-size: var(--ha-font-size-xs);
        text-align: center;
        color: var(--secondary-text-color);
        flex-shrink: 0;
        line-height: 12px;
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        border: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .hsl-formula-info code {
        background: var(--secondary-background-color);
        padding: 2px 6px;
        border-radius: 3px;
        font-family: 'Roboto Mono', monospace;
        font-size: var(--ha-font-size-s);
        color: var(--primary-text-color);
      }

      .hsl-formula-info strong {
        color: var(--primary-text-color);
      }

      .token-actions-cell {
        width: 100px;
        text-align: right;
      }

      .token-actions {
        display: flex;
        gap: var(--ha-space-1);
        justify-content: flex-end;
      }

      .token-actions ha-icon-button {
        --ha-icon-button-size: 36px;
        --mdc-icon-size: 20px;
        color: var(--primary-text-color);
      }

      .token-actions ha-icon-button:hover {
        color: var(--primary-color);
      }

      .text-preview {
        font-family: var(--token-font-family, inherit);
        font-size: var(--token-font-size, 14px);
        font-weight: var(--token-font-weight, normal);
        line-height: 1.5;
        padding: var(--ha-space-1) var(--ha-space-2);
        background: var(--secondary-background-color);
        border-radius: var(--ha-border-radius-sm);
        display: inline-block;
      }

      .empty-state {
        text-align: center;
        padding: var(--ha-space-12) var(--ha-space-6);
        color: var(--secondary-text-color);
      }

      .loading-state {
        text-align: center;
        padding: var(--ha-space-12) var(--ha-space-6);
      }

      /* Alert Mode Lab Styles */
      .alert-lab-container {
        padding: var(--ha-space-5);
        display: grid;
        grid-template-columns: 450px 1fr;
        gap: var(--ha-space-8);
        min-height: 0;
        flex: 1;
      }

      @media (max-width: 1200px) {
        .alert-lab-container {
          grid-template-columns: 1fr;
        }
      }

      .alert-lab-left-column {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
        align-self: start;
        overflow-y: auto;
        overflow-x: hidden;
        max-height: 100%;
      }

      .alert-lab-right-column {
        display: flex;
        flex-direction: column;
        min-height: 0;
        flex: 1;
        overflow: hidden;
      }

      /* Alert Lab: HA native tab styling for visualization tabs (Issue #82) */
      .alert-lab-right-column ha-tab-group {
        display: block;
        margin-bottom: var(--ha-space-3);
        flex-shrink: 0;
      }

      /* Alert Lab: Scrollable visualization content container (like main dialog-body) */
      .alert-lab-viz-content {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 0;
        min-height: 0;
      }

      /* Alert Lab: Scrollable content containers */
      .preview-section,
      .visualization-section,
      .comparison-section {
        padding: var(--ha-space-4);
      }

      .preview-section h4,
      .visualization-section h4 {
        margin-top: 0;
      }

      .alert-lab-header {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
        padding-bottom: var(--ha-space-4);
        border-bottom: var(--ha-border-width-md) solid var(--divider-color);
      }

      .mode-selection-controls {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
      }


      .live-preview-toggle {
        display: flex;
        align-items: center;
      }

      .live-preview-toggle label {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        cursor: pointer;
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-m);
      }

      .live-preview-toggle input[type="checkbox"] {
        cursor: pointer;
      }

      .parameter-controls {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
        margin-bottom: var(--ha-space-3);
      }

      .slider-control {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-2);
        padding: var(--ha-space-3) 0;
      }

      .slider-label-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .slider-label-row label {
        font-size: var(--ha-font-size-m);
        color: var(--primary-text-color);
        font-weight: var(--ha-font-weight-medium);
      }

      .slider-value {
        font-size: var(--ha-font-size-m);
        color: var(--primary-color);
        font-weight: var(--ha-font-weight-medium);
        font-family: 'Roboto Mono', monospace;
        min-width: 60px;
        text-align: right;
      }

      .parameter-slider {
        width: 100%;
        height: 6px;
        border-radius: 3px;
        background: var(--divider-color);
        outline: none;
        -webkit-appearance: none;
        appearance: none;
      }

      .parameter-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 18px;
        height: 18px;
        border-radius: var(--ha-border-radius-circle);
        background: var(--primary-color);
        cursor: pointer;
        box-shadow: var(--ha-box-shadow-s);
      }

      .parameter-slider::-moz-range-thumb {
        width: 18px;
        height: 18px;
        border-radius: var(--ha-border-radius-circle);
        background: var(--primary-color);
        cursor: pointer;
        border: none;
        box-shadow: var(--ha-box-shadow-s);
      }

      .parameter-slider:focus::-webkit-slider-thumb {
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color) 20%, transparent);
      }

      .parameter-slider:focus::-moz-range-thumb {
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color) 20%, transparent);
      }

      .alert-lab-actions {
        display: flex;
        gap: var(--ha-space-3);
        margin-bottom: var(--ha-space-3);
        flex-wrap: wrap;
      }

      .alert-lab-actions ha-button {
        flex: 1;
        min-width: 140px;
      }

      .preview-section {
        background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-card-border-radius, 12px);
        padding: var(--ha-space-5);
      }

      .preview-section h4 {
        margin: 0 0 var(--ha-space-2) 0;
        color: var(--primary-text-color);
        font-size: var(--ha-font-size-l);
        font-weight: var(--ha-font-weight-medium);
      }

      .preview-hint {
        margin: 0 0 var(--ha-space-4) 0;
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-m);
      }

      .preview-swatches-container {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
      }

      .preview-swatch-group {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
      }

      .swatch-group-title {
        margin: 0;
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
        padding-bottom: var(--ha-space-2);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .preview-swatches-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: var(--ha-space-3);
      }

      .preview-swatch-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ha-space-2);
      }

      .preview-swatch {
        width: 60px;
        height: 60px;
        border-radius: var(--ha-border-radius-md);
        border: var(--ha-border-width-md) solid var(--divider-color);
        box-shadow: var(--ha-box-shadow-s);
        transition: transform var(--ha-animation-duration-normal, 0.2s);
      }

      .preview-swatch:hover {
        transform: scale(1.1);
      }

      .swatch-label {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        text-align: center;
      }

      /* Color Comparison Grid Styles */
      .comparison-grid-container {
        display: flex;
        flex-direction: column;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-sm);
        overflow: auto;
      }

      .comparison-grid-header {
        display: grid;
        grid-template-columns: 200px 1fr 1fr;
        gap: var(--ha-space-3);
        padding: var(--ha-space-3) var(--ha-space-4);
        border-bottom: var(--ha-border-width-md) solid var(--divider-color);
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-m);
      }

      .comparison-column-label {
        color: var(--primary-text-color);
      }

      .comparison-grid-body {
        display: flex;
        flex-direction: column;
      }

      .comparison-row {
        display: grid;
        grid-template-columns: 200px 1fr 1fr;
        gap: var(--ha-space-3);
        padding: var(--ha-space-3) var(--ha-space-4);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
        transition: background-color var(--ha-animation-duration-normal, 0.2s);
      }

      .comparison-row:hover {
        background-color: var(--secondary-background-color);
      }

      .comparison-var-name {
        display: flex;
        align-items: center;
      }

      .comparison-var-name code {
        font-size: var(--ha-font-size-s);
        color: var(--primary-color);
        word-break: break-all;
      }

      .comparison-color-cell {
        display: flex;
        align-items: center;
        gap: var(--ha-space-3);
      }

      .comparison-swatch {
        width: 40px;
        height: 40px;
        border-radius: var(--ha-border-radius-sm);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        flex-shrink: 0;
      }

      .comparison-hex {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        font-family: monospace;
      }

      /* Color Wheel Visualization Styles */
      .visualization-section {
        padding: var(--ha-space-5);
        border-radius: var(--ha-card-border-radius, 12px);
        background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        border: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .visualization-section h4 {
        margin: 0 0 var(--ha-space-2) 0;
        font-size: var(--ha-font-size-l);
        font-weight: var(--ha-font-weight-medium);
      }

      .visualization-section .preview-hint {
        margin: 0 0 var(--ha-space-4) 0;
        font-size: var(--ha-font-size-m);
        color: var(--secondary-text-color);
      }

      .color-wheel-layout {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--ha-space-8);
        align-items: start;
      }

      .color-wheel-visual {
        display: flex;
        justify-content: center;
        align-items: center;
      }

      .color-wheel-explanation {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
      }

      .color-wheel-explanation h5 {
        margin: 0;
        font-size: var(--ha-font-size-l);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }

      .color-wheel-explanation h6 {
        margin: 0 0 var(--ha-space-2) 0;
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }

      .explanation-section {
        padding: var(--ha-space-3) var(--ha-space-4);
        background: var(--secondary-background-color);
        border-radius: var(--ha-border-radius-sm);
        border-left: var(--ha-border-width-lg) solid var(--primary-color);
      }

      .explanation-section p {
        margin: 0;
        font-size: var(--ha-font-size-m);
        line-height: 1.5;
        color: var(--secondary-text-color);
      }

      .explanation-section ul {
        margin: var(--ha-space-2) 0 0 0;
        padding-left: var(--ha-space-5);
        font-size: var(--ha-font-size-m);
        line-height: 1.6;
      }

      .explanation-section li {
        margin-bottom: 6px;
        color: var(--secondary-text-color);
      }

      .explanation-tip {
        padding: var(--ha-space-3) var(--ha-space-4);
        background: color-mix(in srgb, var(--info-color) 10%, transparent);
        border-radius: var(--ha-border-radius-sm);
        border-left: var(--ha-border-width-lg) solid var(--info-color);
        font-size: var(--ha-font-size-m);
        line-height: 1.5;
        color: var(--secondary-text-color);
      }

      /* Responsive: stack on smaller screens */
      @media (max-width: 900px) {
        .color-wheel-layout {
          grid-template-columns: 1fr;
        }
      }

      /* ── Overrides View ───────────────────────────────────────── */
      .overrides-view {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
        padding: var(--ha-space-3) 0;
      }

      .overrides-toolbar {
        display: flex;
        align-items: center;
        gap: var(--ha-space-3);
        padding: 0 var(--ha-space-4);
      }

      .overrides-filter-wrapper {
        flex: 1;
      }

      .overrides-summary {
        font-size: var(--ha-font-size-m);
        color: var(--secondary-text-color);
        white-space: nowrap;
      }

      .overrides-load-hint {
        padding: 0 var(--ha-space-4);
      }

      .overrides-table-wrapper {
        overflow-x: auto;
        padding: 0 var(--ha-space-4) var(--ha-space-4);
      }

      .overrides-table {
        width: 100%;
      }

      .override-token-row.has-override {
        background: color-mix(in srgb, var(--accent-color) 6%, transparent);
      }

      .override-token-row.is-editing {
        background: color-mix(in srgb, var(--accent-color) 12%, transparent);
      }

      .override-path-cell {
        vertical-align: middle;
      }

      .override-token-path {
        font-family: monospace;
        font-size: var(--ha-font-size-s);
      }

      .override-origin-badge {
        display: inline-block;
        margin-left: 6px;
        padding: 1px 6px;
        border-radius: var(--ha-border-radius-pill);
        background: var(--accent-color);
        color: var(--text-accent-color, var(--text-primary-color));
        font-size: var(--ha-font-size-xs);
        font-weight: var(--ha-font-weight-medium);
        vertical-align: middle;
      }

      .override-default-cell,
      .override-value-cell {
        vertical-align: middle;
        max-width: 180px;
      }

      .override-color-swatch {
        display: inline-block;
        width: 14px;
        height: 14px;
        border-radius: 3px;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        vertical-align: middle;
        margin-right: var(--ha-space-1);
      }

      .override-value-text {
        font-family: monospace;
        font-size: var(--ha-font-size-s);
        vertical-align: middle;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 160px;
        display: inline-block;
      }

      .override-value-active {
        color: var(--accent-color);
        font-weight: var(--ha-font-weight-medium);
      }

      .override-value-empty {
        color: var(--disabled-text-color);
      }

      .override-actions-cell {
        vertical-align: middle;
        white-space: nowrap;
      }

      .override-actions {
        display: flex;
        align-items: center;
        gap: 2px;
      }

      .override-edit-panel-row td {
        padding: 0;
      }

      .override-edit-panel {
        margin: var(--ha-space-1) var(--ha-space-2) var(--ha-space-3);
        padding: var(--ha-space-4);
        border: var(--ha-border-width-sm) solid var(--accent-color);
        border-radius: 6px;
        background: var(--card-background-color);
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
      }

      .override-edit-panel-header {
        display: flex;
        align-items: baseline;
        gap: var(--ha-space-4);
        flex-wrap: wrap;
      }

      .override-edit-token-path {
        font-family: monospace;
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
      }

      .override-edit-default {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
      }

      .override-edit-default code {
        font-family: monospace;
      }

      .override-edit-control {
        min-height: 40px;
      }

      .override-edit-actions {
        display: flex;
        gap: var(--ha-space-2);
      }
      `]}firstUpdated(){this._loadTokens()}render(){return o`
      <div class="studio-layout">
        <div class="dialog-content">
          ${this._renderDialogHeader()}
          ${this._activeView==="tokens"?this._renderCategoryFilters():""}
          ${this._activeView==="all-vars"?this._renderAllVarsCategoryFilters():""}
          ${this._activeView==="css-vars"?this._renderFamilyFilters(this._cssVariables.filter(e=>e.category==="lcars")):""}
          ${this._activeView==="all-vars"?this._renderFamilyFilters(this._allCssVariables):""}
          ${this._renderDialogBody()}
        </div>
      </div>
    `}_renderDialogHeader(){return o`
      <div class="dialog-header">
        <!-- Using HA native tab components (Issue #82) -->
        <ha-tab-group @wa-tab-show=${this._handleTabChange}>
          <ha-tab-group-tab value="alert-lab" ?active=${this._activeView==="alert-lab"}>
            <ha-icon icon="mdi:flask-outline"></ha-icon>
            LCARdS Alert Mode Lab
          </ha-tab-group-tab>
          <ha-tab-group-tab value="generator" ?active=${this._activeView==="generator"}>
            <ha-icon icon="mdi:auto-fix"></ha-icon>
            HA-LCARS Theme Lab
          </ha-tab-group-tab>
          <ha-tab-group-tab value="tokens" ?active=${this._activeView==="tokens"}>
            LCARdS Theme Tokens (${this._tokens.length})
          </ha-tab-group-tab>
          <ha-tab-group-tab value="css-vars" ?active=${this._activeView==="css-vars"}>
            LCARS CSS Variables (${this._cssVariables.length})
          </ha-tab-group-tab>
          <ha-tab-group-tab value="all-vars" ?active=${this._activeView==="all-vars"}>
            All CSS Variables (${this._allCssVariables.length})
          </ha-tab-group-tab>
          <ha-tab-group-tab value="overrides" ?active=${this._activeView==="overrides"}>
            Token Overrides
          </ha-tab-group-tab>
        </ha-tab-group>
        ${this._activeView==="css-vars"?o`
          <lcards-form-section
            .header=${"Alert Mode Transformation Values"}
            .description=${"HSL transformation parameters for each alert mode"}
            ?expanded=${this._alertModePreviewExpanded}
            @expanded-changed=${this._toggleAlertModePreviewSection}>
            <div class="hsl-formula-table">
              <table>
                <thead>
                  <tr>
                    <th>Mode</th>
                    <th>Hue Shift</th>
                    <th>Hue Strength</th>
                    <th>Saturation ×</th>
                    <th>Lightness ×</th>
                    <th>Additional Settings</th>
                  </tr>
                </thead>
                <tbody>
                  ${Ve.map(e=>this._renderAlertModeConfigRow(e))}
                </tbody>
              </table>
            </div>
          </lcards-form-section>
        `:""}
        ${this._activeView!=="alert-lab"&&this._activeView!=="overrides"&&this._activeView!=="generator"?o`
          <div class="search-container">
            <div class="search-wrapper">
              <ha-input
                class="dialog-search"
                .value=${this._searchQuery}
                @input=${this._handleSearchInput}
                placeholder="${this._activeView==="tokens"?"Search tokens... (Ctrl+F)":this._activeView==="all-vars"?"Search all variables... (Ctrl+F)":"Search CSS variables... (Ctrl+F)"}"
                .label=${"Search"}>
                <ha-icon slot="leadingIcon" icon="mdi:magnify"></ha-icon>
              </ha-input>
              ${this._searchQuery?o`
                <ha-icon-button
                  class="search-clear"
                  @click=${this._clearSearch}
                  .label=${"Clear search"}
                  .path=${"M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"}>
                </ha-icon-button>
              `:""}
            </div>
            ${this._renderResultCount()}
          </div>
        `:""}
      </div>
    `}_renderResultCount(){if(!this._searchQuery)return"";let e,t;return this._activeView==="tokens"?(e=this._tokens.length,t=this._filteredTokens.length):this._activeView==="css-vars"?(e=this._cssVariables.length,t=this._filteredCssVars.length):(e=this._allCssVariables.length,t=this._filteredAllVars.length),o`
      <div class="search-result-count">
        Showing ${t} of ${e}
      </div>
    `}_clearSearch(){this._searchQuery="",this._activeView==="tokens"?this._applyFilters():this._activeView==="css-vars"?this._applyCssVarFilters():this._activeView==="all-vars"&&this._applyAllVarsFilters();const e=this.shadowRoot?.querySelector(".dialog-search");e&&e.focus()}_renderCategoryFilters(){const e=this._getCategories(),t=[{label:"All",value:"all",count:this._tokens.length},...e];return Z({className:"category-filters",options:t.map(a=>({value:a.value,label:`${a.label} (${a.count})`})),selected:this._selectedCategory,onSelect:b(a=>this._selectCategory(a),"onSelect")})}_renderAllVarsCategoryFilters(){const e=this._allCssVariables||[],t={"ha-legacy":{label:"Home Assistant Legacy",count:0},"ha-color":{label:"Home Assistant Color",count:0},"ha-space":{label:"Home Assistant Spacing",count:0},"ha-shape":{label:"Home Assistant Shape",count:0},"ha-motion":{label:"Home Assistant Motion",count:0},"ha-type":{label:"Home Assistant Typography",count:0},"ha-elevation":{label:"Home Assistant Elevation",count:0},"ha-system":{label:"Home Assistant System",count:0},material:{label:"Material",count:0},wa:{label:"WebAwesome",count:0},states:{label:"States",count:0},"card-mod":{label:"Card-Mod",count:0},lcars:{label:"LCARS",count:0},lcards:{label:"LCARdS",count:0},app:{label:"App",count:0},other:{label:"Other",count:0}};e.forEach(r=>{t[r.category]&&t[r.category].count++});const a=[{label:"All",value:"all",count:e.length},...Object.entries(t).filter(([r,s])=>s.count>0).map(([r,s])=>({label:s.label,value:r,count:s.count}))];return Z({className:"category-filters",options:a.map(r=>({value:r.value,label:`${r.label} (${r.count})`})),selected:this._selectedAllVarsCategory,onSelect:b(r=>this._selectAllVarsCategory(r),"onSelect")})}_renderDialogBody(){if(this._activeView==="css-vars")return this._renderCssVarsView();if(this._activeView==="all-vars")return this._renderAllVarsView();if(this._activeView==="alert-lab")return this._renderAlertLab();if(this._activeView==="generator")return import("./lcards-theme-generator-view-Dpkxv86N.js").catch(e=>c.error("[ThemeTokenBrowser] Failed to load the theme generator:",e)),o`
        <div class="dialog-body">
          <lcards-theme-generator-view .hass=${this.hass}></lcards-theme-generator-view>
        </div>
      `;if(this._activeView==="overrides")return this._renderOverridesView();try{if(c.debug("[ThemeTokenBrowser] Rendering dialog body",{filteredTokens:this._filteredTokens?.length}),!this._filteredTokens||this._filteredTokens.length===0)return o`
          <div class="empty-state">
            <ha-icon icon="mdi:${this._searchQuery?"magnify-remove-outline":"palette"}"></ha-icon>
            <p>${this._searchQuery?`No tokens found matching "${this._searchQuery}"`:"No tokens found"}</p>
            <p style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color); max-width: 400px;">
              ${this._searchQuery?"Try a different search term, or clear the search to see all tokens.":this._selectedCategory!=="all"?'Try selecting a different category or "All" to see more tokens.':"No theme tokens are available in the current theme."}
            </p>
          </div>
        `;const e=this._groupTokensByCategory(this._getSortedTokens());return o`
        <div class="dialog-body">
          ${Object.entries(e).map(([t,a])=>{const r=this._expandedTokenCategories.has(`token-${t}`);return o`
              <lcards-form-section
                .header=${this._formatCategoryName(t)}
                .secondary=${`${a.length} tokens`}
                ?expanded=${r}
                @expanded-changed=${()=>this._toggleTokenCategory(t)}>
                <table class="token-table">
                  <thead>
                    <tr>
                      <th @click=${()=>this._sortBy("path")}>
                        Token Path
                        ${this._sortColumn==="path"?o`<span class="sort-indicator">${this._sortDirection==="asc"?"▲":"▼"}</span>`:""}
                      </th>
                      <th @click=${()=>this._sortBy("value")}>
                        Value
                        ${this._sortColumn==="value"?o`<span class="sort-indicator">${this._sortDirection==="asc"?"▲":"▼"}</span>`:""}
                      </th>
                      <th>Preview</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${a.map(s=>this._renderTokenRow(s))}
                  </tbody>
                </table>
              </lcards-form-section>
            `})}
        </div>
      `}catch(e){return c.error("[ThemeTokenBrowser] Error rendering dialog body:",e),o`
        <div class="empty-state">
          <ha-icon icon="mdi:alert-circle"></ha-icon>
          <p>Error loading tokens</p>
          <p style="font-size: var(--ha-font-size-s);">Check console for details</p>
        </div>
      `}}_formatTokenValue(e){if(e==null)return"(no value)";if(typeof e=="object"){if(Array.isArray(e))return`[Array: ${e.length} items]`;try{const t=JSON.stringify(e,null,2);return t.length<100?t:`{Object: ${Object.keys(e).length} keys}`}catch{return"[Complex Object]"}}return String(e)}_renderTokenRow(e){const t=this._formatTokenValue(e.value),a=e.resolvedFrom&&e.resolvedFrom!==e.value,r=this._formatTokenValue(e.rawValue!==void 0?e.rawValue:e.value);return o`
      <tr>
        <td class="token-path-cell">theme:${e.path}</td>
        <td class="token-value-cell">
          ${a?o`
            <div class="token-resolution">
              <div class="raw-value" title="Raw value in theme">
                ${r}
              </div>
              <div class="resolution-arrow">↓ resolves to</div>
              <div class="resolved-value" title="Fully resolved value">
                ${t}
              </div>
            </div>
          `:o`
            <div title="${t}">${t}</div>
          `}
        </td>
        <td class="token-preview-cell">
          ${this._renderTokenPreview(e)}
        </td>
        <td class="token-actions-cell">
          <div class="token-actions">
            <ha-icon-button
              @click=${s=>this._copyTokenSyntax(e.path,s)}
              .label=${"Copy token syntax"}
              .path=${"M8 3C9.66 3 11 4.34 11 6S9.66 9 8 9 5 7.66 5 6 6.34 3 8 3M8 11C10.76 11 16 12.36 16 15V17H0V15C0 12.36 5.24 11 8 11M6 8C6 9.11 6.9 10 8 10 9.11 10 10 9.11 10 8V7H12V8C12 10.21 10.21 12 8 12S4 10.21 4 8V7H6V8M13.54 5.29C13.54 6.31 13.08 7.2 12.38 7.83L13.5 8.95L14.91 7.54C16.18 6.27 16.95 4.55 16.95 2.67V1H15.28V2.67C15.28 4.03 14.77 5.3 13.91 6.24L12.5 7.65C12.13 7.28 11.85 6.82 11.68 6.31L10 6.31C10.15 7.19 10.6 7.97 11.26 8.55L9.85 9.96C9.11 9.32 8.54 8.47 8.22 7.5H6.5C6.82 8.93 7.65 10.2 8.85 11.09L10.26 9.68C9.6 9.09 9.08 8.32 8.75 7.45L10.43 7.45C10.77 8.31 11.37 9.05 12.15 9.55L13.56 8.14C14.63 7.07 15.21 5.63 15.21 4.04V2.37H13.54V4.04C13.54 4.47 13.54 4.88 13.54 5.29Z"}>
            </ha-icon-button>
            <ha-icon-button
              @click=${s=>this._copyValue(e.value,s)}
              .label=${"Copy value"}
              .path=${"M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"}>
            </ha-icon-button>
          </div>
        </td>
      </tr>
    `}_renderTokenPreview(e){try{const t=String(e.finalValue||e.value||"");return e.category==="colors"||this._isColorValue(t)?this._alertModePreviewExpanded?this._renderAlertModeSwatches(t,e.path):o`
          <div
            class="color-preview"
            style="background-color: ${t}; cursor: pointer;"
            title="${t} (click to copy hex value)"
            @click=${a=>this._copyResolvedColor(t,a)}>
          </div>
        `:e.category==="fonts"||e.category==="typography"?this._renderTextPreview(e):o``}catch(t){return c.warn("[ThemeTokenBrowser] Error rendering preview:",t),o``}}_renderAlertModeSwatches(e,t,a=false){const r=Ve.map(l=>({name:l.value,label:l.label,shortLabel:l.short})),s=this._getCurrentAlertMode(),i=a?t:`--lcards-${t.split(".").pop()}`,n=this._originalLcarsColors?.[i]||e;return o`
      <div>
        <div class="alert-mode-swatches">
          ${r.map(l=>{const d=l.name==="green_alert"?n:this._getAlertModeColor(n,i,l.name),u=l.name===s;return o`
              <div
                class="alert-swatch ${u?"active-mode":""}"
                style="background-color: ${d};"
                title="${l.label}: ${d}"
                @click=${f=>this._copyResolvedColor(d,f)}>
              </div>
            `})}
        </div>
        <div class="alert-mode-legend">
          ${r.map(l=>o`
            <div class="alert-legend-label">${l.shortLabel}</div>
          `)}
        </div>
      </div>
    `}_renderTextPreview(e){try{const t=e.path.toLowerCase(),a=e.value;let r="";if(t.includes("family")&&typeof a=="string")r=`font-family: ${a};`;else if(t.includes("size")&&typeof a=="string")r=`font-size: ${a};`;else if(t.includes("weight")&&(typeof a=="string"||typeof a=="number"))r=`font-weight: ${a};`;else if(t.includes("line-height")&&typeof a=="string")r=`line-height: ${a};`;else return o``;return o`
        <div class="text-preview" style="${r}">Aa</div>
      `}catch(t){return c.warn("[ThemeTokenBrowser] Error rendering text preview:",t),o``}}_renderCssVarsView(){const e=this._filteredCssVars||this._cssVariables||[];if(e.length===0)return o`
        <div class="empty-state">
          <ha-icon icon="mdi:palette-swatch-outline"></ha-icon>
          <p>No CSS variables found</p>
        </div>
      `;const t=b(i=>this._selectedFamily==="all"||i.isColor&&i.colorSortKey?.family===this._selectedFamily,"matchesFamily");let a=e.filter(i=>i.category==="lcars"&&t(i)),r=e.filter(i=>i.category==="lcards"&&t(i));const s=this._getCssVarComparator();return a=[...a].sort(s),r=[...r].sort(s),o`
      <div class="dialog-body">
        <div class="css-vars-columns">
          <div class="css-vars-column">
            ${a.length>0?o`
              <h4>HA-LCARS Theme (${a.length})</h4>
              <table class="token-table">
                <thead>
                  <tr>
                    ${this._renderCssVarSortHeader("name","Variable Name")}
                    ${this._renderCssVarSortHeader("value","Value")}
                    ${this._renderCssVarSortHeader("hue","Preview")}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${a.map(i=>this._renderCssVarRow(i))}
                </tbody>
              </table>
            `:o`
              <h4>HA-LCARS Theme (0)</h4>
              <div style="padding: 24px; text-align: center; color: var(--secondary-text-color);">
                No HA-LCARS variables found
              </div>
            `}
          </div>

          <div class="css-vars-column">
            ${r.length>0?o`
              <h4>LCARdS Injected (${r.length})</h4>
              <table class="token-table">
                <thead>
                  <tr>
                    ${this._renderCssVarSortHeader("name","Variable Name")}
                    ${this._renderCssVarSortHeader("value","Value")}
                    ${this._renderCssVarSortHeader("hue","Preview")}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${r.map(i=>this._renderCssVarRow(i))}
                </tbody>
              </table>
            `:o`
              <h4>LCARdS Injected (0)</h4>
              <div style="padding: 24px; text-align: center; color: var(--secondary-text-color);">
                No LCARdS variables found
              </div>
            `}
          </div>
        </div>
      </div>
    `}_renderAllVarsView(){let e=this._filteredAllVars||this._allCssVariables||[];if(this._selectedFamily!=="all"&&(e=e.filter(r=>!r.isColor||r.colorSortKey?.family===this._selectedFamily)),e.length===0)return o`
        <div class="empty-state">
          <ha-icon icon="mdi:palette-swatch-outline"></ha-icon>
          <p>No CSS variables found</p>
        </div>
      `;const t={"ha-legacy":{title:"Home Assistant Legacy Semantic (--primary-*, --text-*, etc.)",vars:[]},"ha-color":{title:"Home Assistant Color System (--ha-color-*)",vars:[]},"ha-space":{title:"Home Assistant Spacing Scale (--ha-space-*)",vars:[]},"ha-shape":{title:"Home Assistant Shape: Border Radius & Width",vars:[]},"ha-motion":{title:"Home Assistant Motion: Animation Durations",vars:[]},"ha-type":{title:"Home Assistant Typography: Font & Line Height",vars:[]},"ha-elevation":{title:"Home Assistant Elevation: Box Shadows",vars:[]},"ha-system":{title:"Home Assistant System (icons, chips, dialogs, …)",vars:[]},material:{title:"Material Design (--mdc-*, --md-*)",vars:[]},wa:{title:"WebAwesome (--wa-*)",vars:[]},states:{title:"Entity State Colours (--state-*)",vars:[]},"card-mod":{title:"Card-Mod Variables",vars:[]},lcars:{title:"HA-LCARS Theme (--lcars-*)",vars:[]},lcards:{title:"LCARdS Injected (--lcards-*)",vars:[]},app:{title:"App-Specific (--app-*)",vars:[]},other:{title:"Other Variables",vars:[]}};e.forEach(r=>{t[r.category]&&t[r.category].vars.push(r)});const a=this._selectedAllVarsCategory==="all"?t:{[this._selectedAllVarsCategory]:t[this._selectedAllVarsCategory]};return o`
      <div class="dialog-body">
        ${Object.entries(a).map(([r,s])=>{if(!s||s.vars.length===0)return"";const i=this._expandedCategories.has(r);return o`
            <lcards-form-section
              .header=${s.title}
              .secondary=${`${s.vars.length} variables`}
              ?expanded=${i}
              @expanded-changed=${()=>this._toggleCategory(r)}>
              <table class="token-table">
                <thead>
                  <tr>
                    <th>Variable Name</th>
                    <th>Value</th>
                    <th>Preview</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${s.vars.map(n=>this._renderCssVarRow(n))}
                </tbody>
              </table>
            </lcards-form-section>
          `})}
      </div>
    `}_toggleCategory(e){this._expandedCategories.has(e)?this._expandedCategories.delete(e):this._expandedCategories.add(e),this.requestUpdate()}_toggleTokenCategory(e){const t=`token-${e}`;this._expandedTokenCategories.has(t)?this._expandedTokenCategories.delete(t):this._expandedTokenCategories.add(t),this.requestUpdate()}_renderCssVarRow(e){return o`
      <tr>
        <td class="token-path-cell">
          <code>${e.name}</code>
        </td>
        <td class="token-value-cell">
          <div title="${e.value}">${e.value}</div>
        </td>
        <td class="token-preview-cell">
          ${e.isColor?this._alertModePreviewExpanded?this._renderAlertModeSwatches(e.value,e.name,true):o`
                <div
                  class="color-preview"
                  style="background-color: var(${e.name});"
                  title="Live preview of ${e.name}">
                </div>
              `:""}
        </td>
        <td class="token-actions-cell">
          <div class="token-actions">
            <ha-icon-button
              @click=${t=>this._copyCssVar(e.name,t)}
              .label=${"Copy CSS variable syntax"}
              title="Copy var(${e.name})"
              .path=${"M12,2A2,2 0 0,1 14,4V8H20A2,2 0 0,1 22,10V20A2,2 0 0,1 20,22H4A2,2 0 0,1 2,20V10A2,2 0 0,1 4,10H10V4A2,2 0 0,1 12,2M12,4V8H14V4H12M4,10V20H20V10H4M7,12H9V18H7V12M11,12H13V18H11V12M15,12H17V18H15V12Z"}>
            </ha-icon-button>
            <ha-icon-button
              @click=${t=>this._copyValue(e.value,t)}
              .label=${"Copy value"}
              .path=${"M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"}>
            </ha-icon-button>
          </div>
        </td>
      </tr>
    `}_renderAlertLab(){const e=G(this._selectedAlertMode);return o`
      <div class="alert-lab-container">
        <!-- LEFT COLUMN: Controls -->
        <div class="alert-lab-left-column">
          <!-- Mode Selection Section -->
          <lcards-form-section
            .header=${"Alert mode"}
            .description=${"The mode to tune, and whether choosing it applies it"}
            ?expanded=${true}
            noCollapse
          >
            <div class="mode-selection-controls">
              <ha-selector
                .hass=${this.hass}
                .label=${"Alert mode"}
                .value=${this._selectedAlertMode}
                .selector=${{select:{mode:"dropdown",options:Ve.map(t=>({value:t.value,label:t.label}))}}}
                @value-changed=${this._handleModeChange}
              ></ha-selector>

              <ha-selector
                .hass="${this.hass}"
                .label="${"Apply the mode when selected"}"
                .value="${this._livePreviewEnabled}"
                .selector=${{boolean:{}}}
                @value-changed="${t=>this._livePreviewEnabled=t.detail.value}"
              ></ha-selector>
            </div>
          </lcards-form-section>

          <!-- Parameter Controls -->
          ${this._selectedAlertMode!=="green_alert"?o`
            <div class="parameter-controls">
              <lcards-form-section
                .header=${"Core Transform Parameters"}
                .description=${"Fundamental HSL transformation settings"}
                ?expanded=${true}
              >
                ${this._renderParameterSlider("hueShift","Hue Target",0,360,1,"°",e.hueShift)}
                ${this._renderParameterSlider("hueStrength","Hue Strength",0,1,.05,"",e.hueStrength)}
                ${this._renderParameterSlider("saturationMultiplier","Saturation",0,3,.05,"×",e.saturationMultiplier)}
                ${this._renderParameterSlider("lightnessMultiplier","Lightness",0,2,.05,"×",e.lightnessMultiplier)}
              </lcards-form-section>

              ${e.hueAnchor?o`
                <lcards-form-section
                  .header=${"Hue Anchoring"}
                  .description=${"Pull colors toward a target hue range"}
                  ?expanded=${false}
                >
                  ${this._renderParameterSlider("hueAnchor.centerHue","Center Hue",0,360,1,"°",e.hueAnchor.centerHue)}
                  ${this._renderParameterSlider("hueAnchor.range","Range",0,180,5,"°",e.hueAnchor.range)}
                  ${this._renderParameterSlider("hueAnchor.strength","Pull Strength",0,1,.05,"",e.hueAnchor.strength)}
                </lcards-form-section>
              `:""}

              ${e.contrastEnhancement?.enabled?o`
                <lcards-form-section
                  .header=${"Contrast Enhancement"}
                  .description=${"Improve readability in dark modes"}
                  ?expanded=${false}
                >
                  ${this._renderParameterSlider("contrastEnhancement.threshold","Threshold",0,100,1,"%",e.contrastEnhancement.threshold)}
                  ${this._renderParameterSlider("contrastEnhancement.darkMultiplier","Dark Multiplier",0,1,.05,"",e.contrastEnhancement.darkMultiplier)}
                  ${this._renderParameterSlider("contrastEnhancement.lightMultiplier","Light Multiplier",1,2,.05,"",e.contrastEnhancement.lightMultiplier)}
                </lcards-form-section>
              `:""}
            </div>
          `:o`
            <div class="parameter-controls">
              <lcards-message type="info" message="Green alert is the baseline: the theme's own colours. Pick another mode to tune it."></lcards-message>
            </div>
          `}

          <!-- Action Buttons -->
          <div class="alert-lab-actions">
            <ha-button @click="${this._applyAlertMode}">
              <ha-icon icon="mdi:play" slot="start"></ha-icon>
              Apply Live
            </ha-button>
            <ha-button @click="${this._resetToDefaults}">
              <ha-icon icon="mdi:restore" slot="start"></ha-icon>
              Reset
            </ha-button>
            <ha-button @click="${this._saveToHelpers}">
              <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
              Save to helpers
            </ha-button>
          </div>

          <!-- Helper Save Feedback Message -->
          ${this._helperSaveMessage?o`
            <lcards-message
              .type=${this._helperSaveMessage.type}
              .message=${this._helperSaveMessage.message}
              @dismissed=${()=>{this._helperSaveMessage=null,this.requestUpdate()}}
            ></lcards-message>
          `:""}
        </div>

        <!-- RIGHT COLUMN: Visualizations -->
        <div class="alert-lab-right-column">
          <!-- Visualization Tabs using HA native components (Issue #82) -->
          <ha-tab-group @wa-tab-show=${this._handleVizTabChange}>
            <ha-tab-group-tab value="preview" ?active=${this._activeVizTab==="preview"}>
              Live Preview
            </ha-tab-group-tab>
            <ha-tab-group-tab value="wheel" ?active=${this._activeVizTab==="wheel"}>
              HSL Wheel
            </ha-tab-group-tab>
            <ha-tab-group-tab value="comparison" ?active=${this._activeVizTab==="comparison"}>
              Full Comparison
            </ha-tab-group-tab>
          </ha-tab-group>

          <!-- Tab Content - Wrapped in scrollable container like main tabs -->
          <div class="alert-lab-viz-content">
            ${this._activeVizTab==="preview"?o`
              <div class="preview-section">
                <h4>Live Preview</h4>
                <p class="preview-hint">Key LCARS colors in selected alert mode:</p>
                ${this._renderAlertModePreviewSwatches()}
              </div>
            `:""}

            ${this._activeVizTab==="wheel"?o`
              <div class="visualization-section">
                <h4>HSL colour wheel</h4>
                <p class="preview-hint">How the Live Preview colours move in HSL space. Click a legend item to hide or show it.</p>
                ${this._renderColorWheel()}
              </div>
            `:""}

            ${this._activeVizTab==="comparison"?o`
              <div class="comparison-section">
                <lcards-form-section
                  .header=${"Full Color Comparison"}
                  .description=${"Side-by-side comparison of all LCARS color variables"}
                  ?expanded=${true}
                >
                  ${this._renderColorComparisonGrid()}
                </lcards-form-section>
              </div>
            `:""}
          </div>
        </div>
      </div>
    `}_renderParameterSlider(e,t,a,r,s,i,n){return o`
      <ha-selector
        .hass="${this.hass}"
        .label="${t}"
        .value="${n||a}"
        .selector=${{number:{min:a,max:r,step:s,mode:"slider",unit_of_measurement:i}}}
        @value-changed="${l=>this._handleParamChange(e,l.detail.value)}"
      ></ha-selector>
    `}_renderAlertModePreviewSwatches(){const e=lt();return o`
      <div class="preview-swatches-container">
        ${e.map(t=>o`
          <div class="preview-swatch-group">
            <h5 class="swatch-group-title">${t.title}</h5>
            <div class="preview-swatches-grid">
              ${t.colors.map(a=>{const r=this._originalLcarsColors?.[a.cssVar]||getComputedStyle(document.documentElement).getPropertyValue(a.cssVar).trim(),s=oe(r,this._selectedAlertMode);return o`
                  <div class="preview-swatch-item">
                    <div
                      class="preview-swatch"
                      style="background-color: ${s}"
                      title="${a.name}: ${s}"
                    ></div>
                    <span class="swatch-label">${a.name}</span>
                  </div>
                `})}
            </div>
          </div>
        `)}
      </div>
    `}_renderColorComparisonGrid(){if(!this._originalLcarsColors||Object.keys(this._originalLcarsColors).length===0)return o`
        <lcards-message type="warning" message="The theme's original colours weren't captured. Reload the page to compare."></lcards-message>
      `;const e=Object.keys(this._originalLcarsColors).sort();return o`
      <div class="comparison-grid-container">
        <div class="comparison-grid-header">
          <div class="comparison-column-label">Variable Name</div>
          <div class="comparison-column-label">Original (Green Alert)</div>
          <div class="comparison-column-label">Transformed (${this._selectedAlertMode.replace("_"," ").replace(/\b\w/g,t=>t.toUpperCase())})</div>
        </div>
        <div class="comparison-grid-body">
          ${e.map(t=>{const a=this._originalLcarsColors[t],r=oe(a,this._selectedAlertMode);return o`
              <div class="comparison-row">
                <div class="comparison-var-name">
                  <code>${t}</code>
                </div>
                <div class="comparison-color-cell">
                  <div class="comparison-swatch" style="background-color: ${a}"></div>
                  <code class="comparison-hex">${a}</code>
                </div>
                <div class="comparison-color-cell">
                  <div class="comparison-swatch" style="background-color: ${r}"></div>
                  <code class="comparison-hex">${r}</code>
                </div>
              </div>
            `})}
        </div>
      </div>
    `}_renderColorWheel(){if(!this._originalLcarsColors||Object.keys(this._originalLcarsColors).length===0)return o`
        <lcards-message type="warning" message="The theme's original colours weren't captured. Reload the page to see the wheel."></lcards-message>
      `;const t=lt().flatMap(s=>s.colors).filter(s=>this._originalLcarsColors[s.cssVar]).map(s=>({color:this._originalLcarsColors[s.cssVar],varName:s.cssVar,name:s.name})),a=t.map(s=>({color:oe(s.color,this._selectedAlertMode),name:s.name})),r=G(this._selectedAlertMode);return o`
      <div class="color-wheel-layout">
        <div class="color-wheel-visual">
          <alert-mode-color-wheel
            .originalColors=${t}
            .transformedColors=${a}
            .anchorConfig=${r.hueAnchor||null}
            .hueShift=${r.hueShift}
            .showArrows=${true}
          ></alert-mode-color-wheel>
        </div>

        <div class="color-wheel-explanation">
          ${Wt({header:"Reading the wheel",icon:"mdi:help-circle-outline",open:true,body:o`
              <ul>
                <li><strong>Circles</strong> (black border): the theme's colours in green alert.</li>
                <li><strong>Squares</strong> (white border): the same colours in ${this._getModeName(this._selectedAlertMode)}.</li>
                <li><strong>Arrows</strong>: how each colour moves. Hover a shape to enlarge it.</li>
                <li><strong>Distance from the centre</strong> is saturation (grey in the middle, vivid at the edge); <strong>angle</strong> is hue (0° red, 120° green, 240° blue).</li>
              </ul>
              ${r.hueAnchor?o`<p><strong>Hue anchor:</strong> the shaded arc is the target range (${r.hueAnchor.centerHue-r.hueAnchor.range}° to ${r.hueAnchor.centerHue+r.hueAnchor.range}°); colours are pulled toward it at ${Math.round(r.hueAnchor.strength*100)}% strength.</p>`:""}
              ${r.hueShift!==void 0?o`<p><strong>Hue shift:</strong> toward ${r.hueShift}° (${this._getHueName(r.hueShift)}) at ${Math.round(r.hueStrength*100)}% strength.</p>`:""}
              <p><strong>Saturation</strong> ${r.saturationMultiplier}× (${r.saturationMultiplier>1?"more vivid":"more muted"}), <strong>lightness</strong> ${r.lightnessMultiplier}× (${r.lightnessMultiplier>1?"brighter":"darker"}).</p>
              <p class="info-guide-tip">Move the sliders and watch the squares follow.</p>
            `})}
        </div>
      </div>
    `}_getModeName(e){return{green_alert:"Green Alert",red_alert:"Red Alert",blue_alert:"Blue Alert",yellow_alert:"Yellow Alert",gray_alert:"Gray Alert",black_alert:"Black Alert"}[e]||e}_getHueName(e){return e<30||e>=330?"Red":e<60?"Orange":e<90?"Yellow":e<150?"Green":e<210?"Cyan":e<270?"Blue":e<330?"Magenta":"Red"}_loadAlertLabFromHelpers(){if(!window.lcards?.core?.helperManager){c.debug("[AlertLab] HelperManager not available, skipping helper load");return}const e=window.lcards.core.helperManager;["red","yellow","blue","gray","black"].forEach(t=>{const a=`alert_lab_${t}_hue`,r=`alert_lab_${t}_hue_strength`,s=`alert_lab_${t}_saturation`,i=`alert_lab_${t}_lightness`;if(e.helperExists(a)){const n=parseFloat(e.getHelperValue(a)),l=e.helperExists(r)?parseFloat(e.getHelperValue(r)):0,d=parseFloat(e.getHelperValue(s))/100,u=parseFloat(e.getHelperValue(i))/100,f=`${t}_alert`;M(f,"hueShift",n),M(f,"hueStrength",l),M(f,"saturationMultiplier",d),M(f,"lightnessMultiplier",u),c.debug(`[AlertLab] Loaded ${f} from helpers:`,{hue:n,hueStrength:l,saturation:d,lightness:u})}if(["red","yellow","blue"].includes(t)){const n=`alert_lab_${t}_center_hue`,l=`alert_lab_${t}_range`,d=`alert_lab_${t}_strength`;if(e.helperExists(n)){const u=parseFloat(e.getHelperValue(n)),f=parseFloat(e.getHelperValue(l)),h=parseFloat(e.getHelperValue(d)),g=`${t}_alert`;M(g,"hueAnchor",{centerHue:u,range:f,strength:h}),c.debug(`[AlertLab] Loaded ${g} hue anchor from helpers:`,{centerHue:u,range:f,strength:h})}}if(t==="black"){const n="alert_lab_black_threshold",l="alert_lab_black_dark_multiplier",d="alert_lab_black_light_multiplier";if(e.helperExists(n)){const u=parseFloat(e.getHelperValue(n)),f=parseFloat(e.getHelperValue(l)),h=parseFloat(e.getHelperValue(d));M("black_alert","contrastEnhancement",{enabled:true,threshold:u,darkMultiplier:f,lightMultiplier:h}),c.debug("[AlertLab] Loaded black_alert contrast enhancement from helpers:",{threshold:u,darkMultiplier:f,lightMultiplier:h})}}}),this.requestUpdate()}_handleTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&this._switchView(t)}_switchView(e){this._activeView=e,this._searchQuery="",this._selectedFamily="all",e==="all-vars"&&(this._selectedAllVarsCategory="all"),e==="tokens"?this._applyFilters():e==="css-vars"?this._applyCssVarFilters():e==="all-vars"?this._applyAllVarsFilters():e==="overrides"&&this._scopeOverridesCache===null&&!this._overridesLoading&&this._loadScopeOverrides(),this.requestUpdate()}_handleSearchInput(e){this._searchQuery=e.target.value.toLowerCase(),this._activeView==="tokens"?this._applyFilters():this._activeView==="css-vars"?this._applyCssVarFilters():this._activeView==="all-vars"&&this._applyAllVarsFilters()}_selectCategory(e){this._selectedCategory=e,this._applyFilters()}_handleVizTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&(this._activeVizTab=t,this.requestUpdate())}_selectAllVarsCategory(e){this._selectedAllVarsCategory=e,this.requestUpdate()}_matchesFamilySearch(e){const t=e.colorSortKey?.family;return t?ot[t].toLowerCase().includes(this._searchQuery):false}_selectFamily(e){this._selectedFamily=e,this.requestUpdate()}_buildFamilyFilters(e){const t={};let a=0;return e.forEach(r=>{const s=r.colorSortKey?.family;s&&(a++,t[s]=(t[s]||0)+1)}),[{label:"All",value:"all",count:a},...Bt.filter(r=>t[r]>0).map(r=>({label:ot[r],value:r,count:t[r]}))]}_renderFamilyFilters(e){const t=this._buildFamilyFilters(e);return Z({className:"category-filters color-family-filters",options:t.map(a=>({value:a.value,label:`${a.label} (${a.count})`,title:Gt[a.value]||"",swatch:a.value!=="all"?jt[a.value]:void 0})),selected:this._selectedFamily,onSelect:b(a=>this._selectFamily(a),"onSelect")})}_sortBy(e){this._sortColumn===e?this._sortDirection=this._sortDirection==="asc"?"desc":"asc":(this._sortColumn=e,this._sortDirection="asc"),this.requestUpdate()}_sortCssVarsBy(e){this._cssVarSortColumn===e?this._cssVarSortDirection=this._cssVarSortDirection==="asc"?"desc":"asc":(this._cssVarSortColumn=e,this._cssVarSortDirection="asc"),this.requestUpdate()}_getCssVarComparator(){const e=this._cssVarSortDirection==="asc"?1:-1;switch(this._cssVarSortColumn){case"name":return(t,a)=>e*t.name.localeCompare(a.name);case"value":return(t,a)=>e*String(t.value).localeCompare(String(a.value));case"hue":default:return(t,a)=>e*(Yt(t.colorSortKey,a.colorSortKey)||t.name.localeCompare(a.name))}}_renderCssVarSortHeader(e,t){return o`
      <th @click=${()=>this._sortCssVarsBy(e)}>
        ${t}
        ${this._cssVarSortColumn===e?o`<span class="sort-indicator">${this._cssVarSortDirection==="asc"?"▲":"▼"}</span>`:""}
      </th>
    `}_getSortedTokens(){try{if(!this._filteredTokens||!Array.isArray(this._filteredTokens))return c.warn("[ThemeTokenBrowser] Invalid filtered tokens:",this._filteredTokens),[];const e=[...this._filteredTokens];return e.sort((t,a)=>{let r,s;this._sortColumn==="path"?(r=t.path||"",s=a.path||""):this._sortColumn==="value"&&(r=String(t.value||""),s=String(a.value||""));const i=r.localeCompare(s);return this._sortDirection==="asc"?i:-i}),e}catch(e){return c.error("[ThemeTokenBrowser] Error sorting tokens:",e),this._filteredTokens||[]}}_groupTokensByCategory(e){const t={};e.forEach(r=>{const s=r.path.split(".")[0]||"other";t[s]||(t[s]=[]),t[s].push(r)});const a={};return Object.keys(t).sort().forEach(r=>{a[r]=t[r]}),a}_formatCategoryName(e){return e.split(/[_-]/).map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" ")}_getCategories(){const e={};return this._tokens.forEach(t=>{e[t.category]=(e[t.category]||0)+1}),Object.entries(e).map(([t,a])=>({value:t,label:t.charAt(0).toUpperCase()+t.slice(1),count:a}))}_applyFilters(){let e=this._tokens;this._selectedCategory!=="all"&&(e=e.filter(t=>t.category===this._selectedCategory)),this._searchQuery&&(e=e.filter(t=>t.path.toLowerCase().includes(this._searchQuery)||String(t.value).toLowerCase().includes(this._searchQuery))),this._filteredTokens=e,this.requestUpdate()}_scanCssVariables(){try{const e=[],t=getComputedStyle(document.documentElement);for(let a=0;a<t.length;a++){const r=t[a];if(r.startsWith("--lcars-")||r.startsWith("--lcards-")){const s=t.getPropertyValue(r).trim(),i=r.startsWith("--lcars-")?"HA-LCARS Theme":"LCARdS Injected",n=r.startsWith("--lcars-")?"lcars":"lcards",l=this._isColorValue(s);e.push({name:r,value:s,source:i,category:n,isColor:l,colorSortKey:l?nt(s):null})}}e.sort((a,r)=>a.name.localeCompare(r.name)),this._cssVariables=e,this._filteredCssVars=e,c.debug("[ThemeTokenBrowser] Scanned CSS variables",{total:e.length,lcars:e.filter(a=>a.category==="lcars").length,lcards:e.filter(a=>a.category==="lcards").length})}catch(e){c.error("[ThemeTokenBrowser] Error scanning CSS variables:",e),this._cssVariables=[],this._filteredCssVars=[]}}_detectHaTheme(){this._haThemeName=At(this.hass)||"Default",c.debug("[ThemeTokenBrowser] Detected HA theme:",this._haThemeName)}_applyCssVarFilters(){let e=this._cssVariables;this._searchQuery&&(e=e.filter(t=>t.name.toLowerCase().includes(this._searchQuery)||t.value.toLowerCase().includes(this._searchQuery)||t.source.toLowerCase().includes(this._searchQuery)||this._matchesFamilySearch(t))),this._filteredCssVars=e,this.requestUpdate()}_scanAllCssVariables(){try{const e=[],t=getComputedStyle(document.documentElement);for(let a=0;a<t.length;a++){const r=t[a];if(r.startsWith("--")){const s=t.getPropertyValue(r).trim(),i=qt(r),n=this._isColorValue(s);e.push({name:r,value:s,category:i,isColor:n,colorSortKey:n?nt(s):null})}}e.sort((a,r)=>{if(a.category!==r.category){const s=["ha-legacy","ha-color","ha-space","ha-shape","ha-motion","ha-type","ha-elevation","ha-system","material","wa","states","card-mod","lcars","lcards","app","other"];return s.indexOf(a.category)-s.indexOf(r.category)}return a.name.localeCompare(r.name)}),this._allCssVariables=e,this._filteredAllVars=e,c.debug("[ThemeTokenBrowser] Scanned all CSS variables",{total:e.length,byCategory:{"ha-legacy":e.filter(a=>a.category==="ha-legacy").length,"ha-color":e.filter(a=>a.category==="ha-color").length,"ha-space":e.filter(a=>a.category==="ha-space").length,"ha-shape":e.filter(a=>a.category==="ha-shape").length,"ha-motion":e.filter(a=>a.category==="ha-motion").length,"ha-type":e.filter(a=>a.category==="ha-type").length,"ha-elevation":e.filter(a=>a.category==="ha-elevation").length,"ha-system":e.filter(a=>a.category==="ha-system").length,material:e.filter(a=>a.category==="material").length,wa:e.filter(a=>a.category==="wa").length,states:e.filter(a=>a.category==="states").length,"card-mod":e.filter(a=>a.category==="card-mod").length,lcars:e.filter(a=>a.category==="lcars").length,lcards:e.filter(a=>a.category==="lcards").length,app:e.filter(a=>a.category==="app").length,other:e.filter(a=>a.category==="other").length}})}catch(e){c.error("[ThemeTokenBrowser] Error scanning all CSS variables:",e),this._allCssVariables=[],this._filteredAllVars=[]}}_applyAllVarsFilters(){let e=this._allCssVariables;this._searchQuery&&(e=e.filter(t=>t.name.toLowerCase().includes(this._searchQuery)||t.value.toLowerCase().includes(this._searchQuery)||t.category.toLowerCase().includes(this._searchQuery)||this._matchesFamilySearch(t))),this._filteredAllVars=e,this.requestUpdate()}async _loadTokens(){this._isLoading=true,this.requestUpdate();try{const e=window.lcards?.core?.themeManager;if(!e){c.warn("[ThemeTokenBrowser] ThemeManager not available (unexpected at editor load time)"),this._tokens=[],this._filteredTokens=[],this._isLoading=false,this.requestUpdate();return}const t=e.getActiveTheme();if(!t||!t.tokens){c.warn("[ThemeTokenBrowser] No active theme or tokens available"),this._tokens=[],this._filteredTokens=[],this._isLoading=false,this.requestUpdate();return}this._activeTheme={name:t.name||"Unknown Theme",description:t.description||""};const a=this._extractTokensFromObject(t.tokens);this._tokens=a,this._filteredTokens=a,c.debug("[ThemeTokenBrowser] Loaded tokens",{count:a.length,categories:Object.keys(t.tokens)})}catch(e){c.error("[ThemeTokenBrowser] Error loading tokens:",e),this._tokens=[],this._filteredTokens=[]}finally{this._isLoading=false,this.requestUpdate()}}_extractTokensFromObject(e){const t=[];return!e||typeof e!="object"||this._extractTokensRecursive(e,"",t),t}_extractTokensRecursive(e,t,a,r=""){if(!(!e||typeof e!="object"))for(const[s,i]of Object.entries(e)){const n=t?`${t}.${s}`:s,l=r||s;if(typeof i=="object"&&i!==null&&!Array.isArray(i))this._extractTokensRecursive(i,n,a,l);else{const d=this._fullyResolveTokenValue(n,i);a.push({path:n,value:d.finalValue,rawValue:i,resolvedFrom:d.resolvedFrom,resolutionChain:d.chain,category:l})}}}_fullyResolveTokenValue(e,t,a=new Set,r=[]){if(a.has(e)||r.length>=10)return c.warn("[ThemeTokenBrowser] Circular reference or max depth:",e,r),{finalValue:t,resolvedFrom:null,chain:[...r,"circular reference or too deep"],error:"Circular reference or max recursion depth"};a.add(e),r.push(e);try{const i=window.lcards?.core?.themeManager;if(!i)return{finalValue:t,resolvedFrom:null,chain:[...r]};if(typeof t!="string")return{finalValue:t,resolvedFrom:null,chain:[...r]};if(this._isUnprefixedTokenReference(t)){const n=this._getTokenByPath(t);if(n!=null){const l=this._fullyResolveTokenValue(t,n,a,[...r,`→ ${t}`]);return{finalValue:l.finalValue,resolvedFrom:t,chain:l.chain}}else return{finalValue:t,resolvedFrom:t,chain:[...r,"not found"],error:`Token reference not found: ${t}`}}if(this._looksLikeComputedToken(t)){const n={value:`theme:${t}`},l=Tt(n,i);return{finalValue:l.value,resolvedFrom:t,chain:[...r,`computed → ${l.value}`]}}return{finalValue:t,resolvedFrom:null,chain:[...r]}}catch(i){return c.warn("[ThemeTokenBrowser] Error resolving token:",e,i),{finalValue:t,resolvedFrom:null,chain:[...r,"error"],error:i.message}}}_isUnprefixedTokenReference(e){return typeof e!="string"?false:["colors","typography","spacing","borders","effects","animations","components"].some(a=>e.startsWith(`${a}.`))}_getTokenByPath(e){try{const t=window.lcards?.core?.themeManager;if(!t)return;const a=t.getActiveTheme();if(!a||!a.tokens)return;const r=e.split(".");let s=a.tokens;for(const i of r)if(s&&typeof s=="object"&&i in s)s=s[i];else return;return s}catch(t){c.warn("[ThemeTokenBrowser] Error getting token by path:",e,t);return}}_looksLikeComputedToken(e){return typeof e!="string"?false:Et(e.replace(/^theme:/,""))}_isColorValue(e){return Lt(e)}async _copyTokenSyntax(e,t){const a=`theme:${e}`,r=t.target.closest("ha-icon-button");if(!r)return;const s=r.icon;try{if(!await R(a))throw new Error("Clipboard write returned failure");c.info("[ThemeTokenBrowser] Copied token syntax:",a),r.icon="mdi:check",r.style.color="var(--success-color)",setTimeout(()=>{r.icon=s,r.style.color=""},2e3)}catch(i){c.error("[ThemeTokenBrowser] Failed to copy to clipboard:",i),r.icon="mdi:alert-circle",r.style.color="var(--error-color)",setTimeout(()=>{r.icon=s,r.style.color=""},2e3)}}async _copyCssVar(e,t){const a=`var(${e})`,r=t.target.closest("ha-icon-button");if(!r)return;const s=r.icon;try{if(!await R(a))throw new Error("Clipboard write returned failure");c.info("[ThemeTokenBrowser] Copied CSS var syntax:",a),r.icon="mdi:check",r.style.color="var(--success-color)",setTimeout(()=>{r.icon=s,r.style.color=""},2e3)}catch(i){c.error("[ThemeTokenBrowser] Failed to copy to clipboard:",i),r.icon="mdi:alert-circle",r.style.color="var(--error-color)",setTimeout(()=>{r.icon=s,r.style.color=""},2e3)}}_toggleAlertModePreview(){this._alertModePreview=!this._alertModePreview,c.debug("[ThemeTokenBrowser] Alert mode preview:",this._alertModePreview)}_toggleAlertModePreviewSection(e){this._alertModePreviewExpanded=e.detail.expanded,c.debug("[ThemeTokenBrowser] Alert mode preview section expanded:",this._alertModePreviewExpanded),this.requestUpdate()}_renderAlertModeConfigRow({value:e,label:t,dot:a}){const r=G(e);if(!r)return o`<tr><td colspan="6">Unknown mode ${e}</td></tr>`;let s="-";if(e==="black_alert"&&r.contrastEnhancement){const i=r.contrastEnhancement;s=o`
        <div style="font-size: 0.9em; line-height: 1.4;">
          <div><strong>Contrast:</strong> ${i.enabled?"Enabled":"Disabled"}</div>
          <div>Threshold: ${i.threshold}</div>
          <div>Dark ×: ${i.darkMultiplier}</div>
          <div>Light ×: ${i.lightMultiplier}</div>
        </div>
      `}else if(r.hueAnchor){const i=r.hueAnchor;s=o`
        <div style="font-size: 0.9em; line-height: 1.4;">
          <div><strong>Hue Anchor:</strong></div>
          <div>Center: ${i.centerHue}°</div>
          <div>Range: ±${i.range}°</div>
          <div>Strength: ${i.strength}</div>
        </div>
      `}return o`
      <tr>
        <td><span class="mode-dot" style="background: ${a}"></span><span class="mode-name">${t}</span></td>
        <td>${r.hueShift}°</td>
        <td>${r.hueStrength}</td>
        <td>${r.saturationMultiplier}</td>
        <td>${r.lightnessMultiplier}</td>
        <td>${s}</td>
      </tr>
    `}_getAlertModeColor(e,t,a){try{return oe(e,a)}catch(r){return c.warn("[ThemeTokenBrowser] Error transforming color:",r),e}}_getCurrentAlertMode(){return window.lcards?.core?.themeManager?.getAlertMode?.()||"green_alert"}async _copyValue(e,t){const a=t.target.closest("ha-icon-button");if(!a)return;const r=a.icon;try{if(!await R(String(e)))throw new Error("Clipboard write returned failure");c.info("[ThemeTokenBrowser] Copied value:",e),a.icon="mdi:check",a.style.color="var(--success-color)",setTimeout(()=>{a.icon=r,a.style.color=""},2e3)}catch(s){c.error("[ThemeTokenBrowser] Failed to copy to clipboard:",s),a.icon="mdi:alert-circle",a.style.color="var(--error-color)",setTimeout(()=>{a.icon=r,a.style.color=""},2e3)}}async _copyResolvedColor(e,t){const a=t.target;if(a)try{const r=this._getHexColor(e);if(!await R(r))throw new Error("Clipboard write returned failure");c.info("[ThemeTokenBrowser] Copied hex color:",r);const i=a.style.border;a.style.border="var(--ha-border-width-lg) solid var(--success-color)",a.style.boxShadow="0 0 8px var(--success-color)",setTimeout(()=>{a.style.border=i,a.style.boxShadow=""},1e3)}catch(r){c.error("[ThemeTokenBrowser] Failed to copy color:",r);const s=a.style.border;a.style.border="var(--ha-border-width-lg) solid var(--error-color)",setTimeout(()=>{a.style.border=s},1e3)}}_getHexColor(e){return/^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/.test(e)?e:de.toHex(e)??e}async _handleModeChange(e){!e.detail?.value||e.detail.value===this._selectedAlertMode||(this._selectedAlertMode=e.detail.value,c.debug("[AlertLab] Mode changed to:",this._selectedAlertMode),this._livePreviewEnabled&&await this._applyAlertMode(),this.requestUpdate())}_handleParamChange(e,t){if(c.debug("[AlertLab] Parameter changed:",e,t),e.includes(".")){const[a,r]=e.split("."),i={...G(this._selectedAlertMode)[a],[r]:t};M(this._selectedAlertMode,a,i)}else M(this._selectedAlertMode,e,t);this.requestUpdate(),this._livePreviewEnabled&&(clearTimeout(this._applyDebounceTimeout),this._applyDebounceTimeout=setTimeout(()=>{this._applyAlertMode()},150))}async _applyAlertMode(){c.info("[AlertLab] Applying alert mode:",this._selectedAlertMode);const e=this.hass||window.lcards?.core?._currentHass;if(!e){c.warn("[AlertLab] No hass instance available");return}try{window.lcards?.core?.themeManager&&(window.lcards.core.themeManager.updateHass(e),await window.lcards.core.themeManager.setAlertMode(this._selectedAlertMode,{skipHelperLoad:true}),c.debug("[AlertLab] Alert mode applied successfully"),this.requestUpdate())}catch(t){c.error("[AlertLab] Error applying alert mode:",t)}}async _resetToDefaults(){c.info("[AlertLab] Resetting to defaults:",this._selectedAlertMode),Ot(this._selectedAlertMode),this.requestUpdate(),this._livePreviewEnabled&&await this._applyAlertMode()}async _saveToHelpers(){if(!window.lcards?.core?.helperManager){c.error("[AlertLab] HelperManager not available"),this._showSaveError("Helper Manager is not initialized. Cannot save parameters.");return}const e=window.lcards.core.helperManager,t=G(this._selectedAlertMode),a=this._selectedAlertMode.replace("_alert","");if(a==="green"){c.warn("[AlertLab] Cannot save green_alert parameters"),this._showSaveError("Green Alert is the baseline mode and cannot be saved.");return}try{const r=`alert_lab_${a}_hue`,s=`alert_lab_${a}_hue_strength`,i=`alert_lab_${a}_saturation`,n=`alert_lab_${a}_lightness`;if(!(e.helperExists(r)&&e.helperExists(s)&&e.helperExists(i)&&e.helperExists(n))){const d=[];e.helperExists(r)||d.push(r),e.helperExists(s)||d.push(s),e.helperExists(i)||d.push(i),e.helperExists(n)||d.push(n),c.warn("[AlertLab] Missing helpers:",d),this._showSaveError(`Required helpers not found: ${d.join(", ")}. Please create these input_number helpers in Home Assistant first.`);return}if(await e.setHelperValue(r,t.hueShift),await e.setHelperValue(s,t.hueStrength),await e.setHelperValue(i,t.saturationMultiplier*100),await e.setHelperValue(n,t.lightnessMultiplier*100),t.hueAnchor){const d=`alert_lab_${a}_center_hue`,u=`alert_lab_${a}_range`,f=`alert_lab_${a}_strength`;e.helperExists(d)&&e.helperExists(u)&&e.helperExists(f)?(await e.setHelperValue(d,t.hueAnchor.centerHue),await e.setHelperValue(u,t.hueAnchor.range),await e.setHelperValue(f,t.hueAnchor.strength),c.info("[AlertLab] Saved hue anchor parameters:",{centerHue:t.hueAnchor.centerHue,range:t.hueAnchor.range,strength:t.hueAnchor.strength})):c.debug("[AlertLab] Hue anchor helpers not found, skipping")}if(a==="black"&&t.contrastEnhancement){const d="alert_lab_black_threshold",u="alert_lab_black_dark_multiplier",f="alert_lab_black_light_multiplier";if(e.helperExists(d)&&e.helperExists(u)&&e.helperExists(f)){const g=t.contrastEnhancement;await e.setHelperValue(d,g.threshold),await e.setHelperValue(u,g.darkMultiplier),await e.setHelperValue(f,g.lightMultiplier),c.info("[AlertLab] Saved contrast enhancement parameters:",{threshold:g.threshold,darkMultiplier:g.darkMultiplier,lightMultiplier:g.lightMultiplier})}else c.debug("[AlertLab] Contrast enhancement helpers not found, skipping")}c.info("[AlertLab] Saved parameters to helpers:",{mode:this._selectedAlertMode,hue:t.hueShift,hueStrength:t.hueStrength,saturation:t.saturationMultiplier,lightness:t.lightnessMultiplier}),this._showSaveSuccess()}catch(r){c.error("[AlertLab] Failed to save to helpers:",r),this._showSaveError(`Failed to save parameters: ${r.message}`)}}_showSaveSuccess(){this._helperSaveMessage={type:"info",message:`Successfully saved ${this._getModeName(this._selectedAlertMode)} parameters to helpers.`},this.requestUpdate()}_showSaveError(e){this._helperSaveMessage={type:"error",message:e},this.requestUpdate()}_onOverridesScopeChanged(e){this._overridesScopeInfo=e.detail,this._overridesError=null,this._activeEditToken=null,this._editPendingValue="",this._scopeOverridesCache=null,this._loadScopeOverrides()}async _loadScopeOverrides(){const e=window.lcards?.core?.scopedSettingsService;if(!e){this._scopeOverridesCache={};return}this._overridesLoading=true,this.requestUpdate();try{const t=this._overridesScopeInfo?.scope??"user",a=await e.read(Nt,[t])??{};this._scopeOverridesCache=a}catch(t){c.error("[ThemeTokenBrowser] Failed to load scope overrides:",t),this._scopeOverridesCache={}}finally{this._overridesLoading=false,this.requestUpdate()}}_startEditOverride(e,t,a){const r=String(t!==void 0?t:a??"");this._activeEditToken=e,this._editPendingValue=r,this.requestUpdate()}_cancelEditOverride(){this._activeEditToken=null,this._editPendingValue="",this.requestUpdate()}async _saveOverride(){const e=this._activeEditToken;if(!e)return;const t=window.lcards?.core?.themeManager;if(!t){c.error("[ThemeTokenBrowser] No themeManager available");return}const a=this._overridesScopeInfo?.scope??"user",r=this._editPendingValue,s=r!==""&&!isNaN(Number(r))&&!r.includes(" ")?Number(r):r;try{const i=await t.setOverride(e,s,a);if(this._overridesError=i?null:this._overrideWriteError(a),!i)return;this._activeEditToken=null,this._editPendingValue="",await this._loadScopeOverrides()}catch(i){c.error("[ThemeTokenBrowser] Failed to save override:",i)}}_overrideWriteError(e){return e==="global"&&!Ce(this.hass)?Qe:"Could not save the override."}async _clearScopeOverride(e){const t=window.lcards?.core?.themeManager;if(!t)return;const a=this._overridesScopeInfo?.scope??"user";try{const r=await t.clearOverride(e,a);if(this._overridesError=r?null:this._overrideWriteError(a),!r)return;this._activeEditToken===e&&(this._activeEditToken=null,this._editPendingValue=""),await this._loadScopeOverrides()}catch(r){c.error("[ThemeTokenBrowser] Failed to clear override:",r)}}_getTokenEditorType(e){return e.startsWith("colors.")?"color":/fontSize|radius|width|gap|height|padding|margin|size/i.test(e)?"number":/fontWeight/i.test(e)?"select-weight":/textTransform/i.test(e)?"select-transform":"text"}_renderOverrideEditPanel(e,t){const a=this._getTokenEditorType(e),r=this._editPendingValue,s=a==="color",i=typeof r=="string"&&r.trim().startsWith("var("),n=s&&r&&!i;return o`
      <tr class="override-edit-panel-row">
        <td colspan="4">
          <div class="override-edit-panel">
            <div class="override-edit-panel-header">
              <span class="override-edit-token-path">theme:${e}</span>
              <span class="override-edit-default">Default: <code>${String(t??"-")}</code></span>
            </div>

            ${n?o`
              <lcards-message type="warning">
                Using a fixed colour value (not <code>var(--lcars-…)</code>) will pin this token and it won't respond to Alert Mode transformations.
              </lcards-message>
            `:""}

            <div class="override-edit-control">
              ${a==="color"?o`
                <lcards-color-picker
                  .hass=${this.hass}
                  .value=${r}
                  showBuilder
                  showPreview
                  @value-changed=${l=>{this._editPendingValue=l.detail.value,this.requestUpdate()}}>
                </lcards-color-picker>
              `:a==="select-weight"?o`
                <ha-selector
                  .hass=${this.hass}
                  .selector=${{select:{options:["normal","bold","100","200","300","400","500","600","700","800","900"].map(l=>({value:l,label:l}))}}}
                  .value=${r}
                  @value-changed=${l=>{this._editPendingValue=l.detail.value,this.requestUpdate()}}>
                </ha-selector>
              `:a==="select-transform"?o`
                <ha-selector
                  .hass=${this.hass}
                  .selector=${{select:{options:["none","uppercase","lowercase","capitalize"].map(l=>({value:l,label:l}))}}}
                  .value=${r}
                  @value-changed=${l=>{this._editPendingValue=l.detail.value,this.requestUpdate()}}>
                </ha-selector>
              `:a==="number"?o`
                <ha-selector
                  .hass=${this.hass}
                  .selector=${{number:{mode:"box"}}}
                  .value=${Number(r)||0}
                  @value-changed=${l=>{this._editPendingValue=String(l.detail.value),this.requestUpdate()}}>
                </ha-selector>
              `:o`
                <ha-input
                  .value=${r}
                  placeholder="Enter value (e.g. #93e1ff, var(--lcars-blue), 14px)"
                  style="width: 100%"
                  @input=${l=>{this._editPendingValue=l.target.value}}>
                </ha-input>
              `}
            </div>

            <div class="override-edit-actions">
              <ha-button @click=${()=>this._saveOverride()}>
                <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
                Save
              </ha-button>
              <ha-button appearance="plain" @click=${()=>this._cancelEditOverride()}>
                Cancel
              </ha-button>
            </div>
          </div>
        </td>
      </tr>
    `}_renderOverrideTokenRow(e){const t=this._scopeOverridesCache?.[e.path],a=t!=null,s=window.lcards?.core?.themeManager?.getThemeDefault(e.path,e.value??""),i=this._activeEditToken===e.path,n=this._getTokenEditorType(e.path)==="color";return o`
      <tr class="override-token-row ${a?"has-override":""} ${i?"is-editing":""}">
        <td class="override-path-cell">
          <span class="override-token-path">theme:${e.path}</span>
          ${a?o`<span class="override-origin-badge">overridden</span>`:""}
        </td>
        <td class="override-default-cell">
          ${n?o`
            <span class="override-color-swatch" style="background:${s}"></span>
          `:""}
          <span class="override-value-text" title="${s}">${String(s??"-")}</span>
        </td>
        <td class="override-value-cell">
          ${a?o`
            ${n?o`
              <span class="override-color-swatch" style="background:${t}"></span>
            `:""}
            <span class="override-value-text override-value-active" title="${t}">${String(t)}</span>
          `:o`<span class="override-value-empty">-</span>`}
        </td>
        <td class="override-actions-cell">
          <div class="override-actions">
            <ha-icon-button
              @click=${()=>i?this._cancelEditOverride():this._startEditOverride(e.path,t,s)}
              .label=${i?"Cancel edit":"Edit override"}
              .path=${"M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"}>
            </ha-icon-button>
            ${a?o`
              <ha-icon-button
                @click=${()=>this._clearScopeOverride(e.path)}
                .label=${"Clear override"}
                .path=${"M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"}>
              </ha-icon-button>
            `:""}
          </div>
        </td>
      </tr>
      ${i?this._renderOverrideEditPanel(e.path,s):""}
    `}_renderOverridesView(){const e=this._overridesFilter.toLowerCase(),t=this._scopeOverridesCache??{},a=this._tokens.filter(s=>e?s.path.toLowerCase().includes(e):true),r=Object.keys(t).length;return o`
      <div class="dialog-body overrides-view">
        <!-- Scope selector -->
        <lcards-scope-selector
          .hass=${this.hass}
          showGlobal
          @scope-changed=${this._onOverridesScopeChanged}>
        </lcards-scope-selector>
        ${this._overridesError?o`
          <lcards-message type="error" .message=${this._overridesError}></lcards-message>
        `:""}

        <!-- Filter + summary bar -->
        <div class="overrides-toolbar">
          <div class="overrides-filter-wrapper">
            <ha-input
              .value=${this._overridesFilter}
              @input=${s=>{this._overridesFilter=s.target.value,this.requestUpdate()}}
              placeholder="Filter tokens..."
              label="Filter">
              <ha-icon slot="leadingIcon" icon="mdi:magnify"></ha-icon>
            </ha-input>
          </div>
          <div class="overrides-summary">
            ${this._overridesLoading?o`<ha-spinner size="small"></ha-spinner>`:o`<span>${r} override${r!==1?"s":""} in this scope</span>`}
          </div>
        </div>

        ${!this._scopeOverridesCache&&!this._overridesLoading?o`
          <div class="overrides-load-hint">
            <ha-button @click=${()=>this._loadScopeOverrides()}>Load overrides</ha-button>
          </div>
        `:""}

        <!-- Token table -->
        <div class="overrides-table-wrapper">
          <table class="token-table overrides-table">
            <thead>
              <tr>
                <th>Token Path</th>
                <th>Theme Default</th>
                <th>Override (this scope)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${a.length===0?o`
                <tr><td colspan="4" style="text-align:center;padding:24px;color:var(--secondary-text-color)">
                  No tokens match your filter.
                </td></tr>
              `:a.map(s=>this._renderOverrideTokenRow(s))}
            </tbody>
          </table>
        </div>
      </div>
    `}};b(Je,"LCARdSThemeTokenBrowserTab");let ze=Je;customElements.get("lcards-theme-token-browser-tab")||customElements.define("lcards-theme-token-browser-tab",ze);function ra(p){return o`
    <div class="theme-preview">
      <div class="preview-label">Theme Preview</div>
      <div class="preview-note">
        Theme contains ${p.tokenCount||0} design tokens.
        ${p.hasCssFile?"Includes custom CSS file.":""}
      </div>
    </div>
  `}b(ra,"renderThemePreview");const sa=T`
  .theme-preview,
  .preset-preview,
  .animation-preview,
  .svg-preview {
    background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
    border: 1px solid var(--divider-color);
    border-radius: var(--ha-card-border-radius, 12px);
    padding: 16px;
    margin: 12px 0;
  }

  .preview-label {
    font-size: var(--ha-font-size-m);
    font-weight: var(--ha-font-weight-medium);
    margin-bottom: 8px;
    color: var(--primary-text-color);
  }

  .preview-note {
    font-size: var(--ha-font-size-m);
    color: var(--secondary-text-color);
    margin-bottom: 12px;
  }

  .preview-placeholder {
    background: rgba(255,255,255,0.5);
    border: 2px dashed var(--divider-color);
    border-radius: var(--ha-card-border-radius, 12px);
    padding: 24px;
    text-align: center;
    color: var(--secondary-text-color);
    font-style: italic;
  }

  .animation-details {
    font-size: var(--ha-font-size-m);
    line-height: 1.6;
  }

  .animation-details div {
    margin: 4px 0;
  }

  .animation-details strong {
    color: var(--primary-text-color);
  }
`,Xe=class Xe2 extends L{static get properties(){return{hass:{type:Object},_selectedNode:{type:Object,state:true},_expandedNodes:{state:true,attribute:false},_treeData:{type:Array,state:true},_loadingSvg:{type:Boolean,state:true},_svgContent:{type:String,state:true}}}constructor(){super(),this.hass,this._selectedNode=null,this._expandedNodes=new Set,this._treeData=[],this._loadingSvg=false,this._svgContent=null,this._cardPreviews=new Map}static get styles(){return[N,sa,T`
      :host {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: hidden;
        font-family: var(--ha-font-family-body);
      }

      /* Split pane: tree | detail */
      .split-pane-container {
        display: grid;
        grid-template-columns: minmax(240px, 35%) 1fr;
        grid-template-rows: minmax(0, 1fr);
        gap: var(--ha-space-4);
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }

      /* Tree pane: a section card on the inset, like lcards-form-section */
      .tree-pane {
        display: flex;
        flex-direction: column;
        overflow: hidden;
        min-height: 0;
        border: var(--ha-border-width-md) solid var(--chip-background-color);
        border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
        background-color: color-mix(
          in srgb,
          var(--secondary-background-color) 30%,
          color-mix(in srgb, var(--primary-background-color) 25%, transparent)
        );
      }

      .tree-pane-header {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        padding: var(--ha-space-3) var(--ha-space-4);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
        flex-shrink: 0;
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-m);
        color: var(--primary-text-color);
      }

      .tree-pane-header ha-icon {
        --mdc-icon-size: 20px;
      }

      .tree-count {
        margin-left: auto;
        font-weight: var(--ha-font-weight-normal, 400);
        color: var(--secondary-text-color);
      }

      .tree-container {
        flex: 1;
        overflow-y: auto;
        padding: var(--ha-space-2);
      }

      /* Tree nodes */
      .tree-node {
        margin-left: calc(var(--node-level, 0) * var(--ha-space-4));
        margin-bottom: 2px;
      }

      .tree-node-content {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
        padding: 6px var(--ha-space-2);
        border-radius: var(--ha-border-radius-md);
        cursor: pointer;
        transition: background var(--ha-animation-duration-fast, 0.15s);
        user-select: none;
      }

      .tree-node-content:hover {
        background: color-mix(in srgb, var(--secondary-background-color) 70%, transparent);
      }

      .tree-node-content.selected {
        background: var(--primary-color);
        color: var(--text-primary-color);
      }

      .tree-node-content.selected .node-icon {
        color: inherit;
      }

      .tree-expander {
        --mdc-icon-size: 18px;
        flex: none;
        transition: transform var(--ha-animation-duration-fast, 0.15s);
      }

      .tree-expander.leaf {
        visibility: hidden;
      }

      .tree-expander.expanded {
        transform: rotate(90deg);
      }

      .node-icon {
        --mdc-icon-size: 16px;
        flex: none;
        color: var(--secondary-text-color);
      }

      .node-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* Detail pane: the inset's scrolling column (scroll-body) of form sections */
      .detail-pane {
        min-height: 0;
      }

      .detail-panel-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        color: var(--secondary-text-color);
        gap: var(--ha-space-3);
      }

      .detail-panel-empty ha-icon {
        --mdc-icon-size: 48px;
        opacity: 0.5;
      }

      .detail-panel {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-4);
        /* lcards-form-section's own margin is replaced by the gap */
        --lcards-section-spacing: 0;
      }

      .detail-header {
        display: flex;
        align-items: center;
        gap: var(--ha-space-3);
      }

      .detail-header h3 {
        margin: 0;
        flex: 1;
        min-width: 0;
        font-size: var(--ha-font-size-xl, 20px);
        font-weight: var(--ha-font-weight-medium, 500);
        overflow-wrap: anywhere;
      }

      .type-chip {
        --ha-assist-chip-filled-container-color:
          color-mix(in srgb, var(--primary-color) 18%, transparent);
        --ha-assist-chip-label-text-color: var(--primary-color);
        flex-shrink: 0;
      }

      .detail-content {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-4);
      }

      .detail-grid {
        display: grid;
        gap: var(--ha-space-1);
      }

      /* Key/value rows (the Users tab's field rows) */
      .detail-item {
        display: grid;
        grid-template-columns: minmax(120px, 30%) 1fr;
        gap: var(--ha-space-3);
        align-items: baseline;
        padding: var(--ha-space-1) 0;
      }

      .detail-label {
        color: var(--secondary-text-color);
      }

      .detail-value {
        color: var(--primary-text-color);
        overflow-wrap: anywhere;
      }

      .empty-state {
        padding: var(--ha-space-12) var(--ha-space-4);
        text-align: center;
        color: var(--secondary-text-color);
      }

      ha-code-editor {
        display: block;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
        overflow: hidden;
      }

      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
        gap: 8px;
        margin-bottom: 16px;
      }

      .stat-card {
        background: color-mix(in srgb, var(--primary-color) 18%, transparent);
        border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--primary-color) 35%, transparent);
        padding: 10px var(--ha-space-2);
        border-radius: var(--ha-border-radius-md);
        text-align: center;
        color: var(--primary-text-color);
      }

      .stat-card .stat-icon {
        color: var(--primary-color);
      }

      .stat-card.zero {
        opacity: 0.35;
      }

      .stat-card .stat-icon {
        --mdc-icon-size: 20px;
        margin-bottom: var(--ha-space-1);
      }

      .stat-value {
        font-size: var(--ha-font-size-2xl);
        font-weight: var(--ha-font-weight-medium);
        line-height: 1;
      }

      .stat-label {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        margin-top: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .svg-preview-container {
        background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        border-radius: var(--ha-card-border-radius, 12px);
        padding: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 200px;
        max-height: 600px;
        overflow: auto;
      }

      .svg-preview-container svg {
        max-width: 100%;
        max-height: 550px;
        height: auto;
      }

      .preview-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 32px;
        gap: 12px;
      }

      .preview-placeholder {
        background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        border: var(--ha-border-width-md) dashed var(--divider-color);
        border-radius: var(--ha-card-border-radius, 12px);
        padding: 24px;
        text-align: center;
      }

      .preview-note {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        margin-top: 8px;
      }

      .font-preview-container {
        background: var(--card-background-color);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
        padding: var(--ha-space-6);
      }

      .font-sample {
        font-size: var(--ha-font-size-l);
        line-height: 1.8;
        color: var(--primary-text-color);
        margin: 0;
      }

      .audio-preview-container {
        background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        border-radius: var(--ha-card-border-radius, 12px);
        padding: 16px;
        display: flex;
        justify-content: center;
      }

      .audio-preview-container audio {
        width: 100%;
        max-width: 400px;
      }

      .image-preview-container {
        background: var(--secondary-background-color);
        border-radius: var(--ha-card-border-radius, 12px);
        padding: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 120px;
        overflow: hidden;
      }

      .image-preview-container img {
        max-width: 100%;
        max-height: 400px;
        border-radius: 6px;
        object-fit: contain;
      }

      .texture-swatch {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-family: var(--ha-font-family-code);
        font-size: var(--ha-font-size-s);
      }

      .texture-swatch-dot {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        flex-shrink: 0;
      }

      .preset-preview-frame > * {
        width: 100%;
        height: 100%;
      }

      .preset-preview-container {
        background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-card-border-radius, 12px);
        padding: 24px;
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100px;
      }

      @media (max-width: 768px) {
        .split-pane-container {
          grid-template-columns: 1fr;
          grid-template-rows: auto minmax(0, 1fr);
        }

        .tree-pane {
          max-height: 300px;
        }
      }
    `]}connectedCallback(){super.connectedCallback(),this._buildTreeData()}updated(e){super.updated(e),e.has("hass")&&this.hass&&this._buildTreeData()}_buildTreeData(){const e=window.lcards?.core;if(!e){c.warn("[PackExplorer] LCARdS core not available"),this._treeData=[];return}const t=[];(e.packManager?.getLoadedPacks()||[]).forEach(r=>{const s={id:`pack_${r.id}`,type:"pack",label:r.id,icon:"mdi:package-variant",data:r,children:[]};if(r.themeCount>0){const h={id:`${s.id}_themes`,type:"category",label:`Themes (${r.themeCount})`,icon:"mdi:palette",data:{category:"themes",packId:r.id},children:[]};(e.themeManager?.getThemesByPack(r.id)||[]).forEach(v=>{h.children.push({id:`theme_${v.id}`,type:"theme",label:v.name||v.id,icon:"mdi:palette",data:v})}),s.children.push(h)}if(r.presetCount>0){const h={id:`${s.id}_presets`,type:"category",label:`Presets (${r.presetCount})`,icon:"mdi:tune-variant",data:{category:"presets",packId:r.id},children:[]},g=e.packManager?.getPackMetadata(r.id);g?.presets&&Object.entries(g.presets).forEach(([v,_])=>{const m={id:`${s.id}_presets_${v}`,type:"preset-type",label:`${v} (${_.length})`,icon:"mdi:tune-variant",data:{presetType:v,packId:r.id},children:[]};_.forEach(y=>{m.children.push({id:`preset_${v}_${y.id}`,type:"preset",label:y.id,icon:"mdi:tune-variant",data:y})}),h.children.push(m)}),s.children.push(h)}const i=this._getComponentsForPack(r.id);if(i.length>0){const h={id:`${s.id}_components`,type:"category",label:`Components (${i.length})`,icon:"mdi:puzzle",data:{category:"components",packId:r.id},children:[]};i.forEach(g=>{const v=g.definition?.presets?Object.keys(g.definition.presets):[],_={id:`component_${g.name}`,type:"component",label:g.name,icon:"mdi:puzzle",data:g,children:v.map(m=>({id:`component_${g.name}_preset_${m}`,type:"component-preset",label:m,icon:"mdi:tune-variant",data:{componentName:g.name,presetName:m,preset:g.definition.presets[m],pack:r.id}}))};h.children.push(_)}),s.children.push(h)}const n=this._getAnimationPresetsForPack(r.id);if(n.length>0){const h={id:`${s.id}_animations`,type:"category",label:`Animations (${n.length})`,icon:"mdi:animation-play",data:{category:"animations",packId:r.id},children:[]},g=new Map;n.forEach(v=>{const _=v.category||"other";g.has(_)||g.set(_,[]),g.get(_).push(v)}),g.forEach((v,_)=>{h.children.push({id:`${s.id}_animations_${_}`,type:"preset-type",label:`${_} (${v.length})`,icon:"mdi:animation-play",data:{presetType:_,packId:r.id},children:v.map(m=>({id:`animation_${r.id}_${m.name}`,type:"animation",label:m.name,icon:"mdi:animation-play",data:m}))})}),s.children.push(h)}const l=this._getAssetsForPack("svg",r.id);if(l.length>0){const h={id:`${s.id}_svg_assets`,type:"category",label:`SVG Assets (${l.length})`,icon:"mdi:image-outline",data:{category:"svg_assets",packId:r.id},children:[]};l.forEach(g=>{h.children.push({id:`svg_${g.key}`,type:"svg_asset",label:g.key,icon:"mdi:image-outline",data:g})}),s.children.push(h)}const d=this._getAssetsForPack("font",r.id);if(d.length>0){const h={id:`${s.id}_font_assets`,type:"category",label:`Font Assets (${d.length})`,icon:"mdi:format-font",data:{category:"font_assets",packId:r.id},children:[]};d.forEach(g=>{h.children.push({id:`font_${g.key}`,type:"font_asset",label:g.key,icon:"mdi:format-font",data:g})}),s.children.push(h)}const u=this._getAssetsForPack("audio",r.id);if(u.length>0){const h={id:`${s.id}_audio_assets`,type:"category",label:`Audio Assets (${u.length})`,icon:"mdi:volume-high",data:{category:"audio_assets",packId:r.id},children:[]};u.forEach(g=>{h.children.push({id:`audio_${g.key}`,type:"audio_asset",label:g.key,icon:"mdi:volume-high",data:g})}),s.children.push(h)}const f=this._getAssetsForPack("image",r.id);if(f.length>0){const h={id:`${s.id}_image_assets`,type:"category",label:`Images (${f.length})`,icon:"mdi:image-outline",data:{category:"image_assets",packId:r.id},children:[]};f.forEach(g=>{h.children.push({id:`image_${g.key}`,type:"image_asset",label:g.label||g.key,icon:"mdi:image-outline",data:g})}),s.children.push(h)}if(r.id==="lcards_textures"){const h=Object.entries(tt),g={id:`${s.id}_texture_presets`,type:"category",label:`Texture Presets (${h.length})`,icon:"mdi:texture-box",data:{category:"texture_presets",packId:r.id},children:[]};h.forEach(([v,_])=>{g.children.push({id:`texture_${v}`,type:"texture_preset",label:_.name,icon:"mdi:texture-box",data:{key:v,..._}})}),s.children.push(g)}t.push(s)}),this._treeData=t,c.debug("[PackExplorer] Tree data built:",t)}_getAssetCountForPack(e){const t=this._getAssetsForPack("svg",e).length,a=this._getAssetsForPack("font",e).length,r=this._getAssetsForPack("audio",e).length,s=this._getAssetsForPack("image",e).length;return t+a+r+s}_getComponentsForPack(e){const t=window.lcards?.core?.componentManager;return t?t.getAllComponentNames().map(a=>({name:a,definition:t.getComponent(a)})).filter(({definition:a})=>(a?.pack||a?.metadata?.pack||"core")===e).map(({name:a,definition:r})=>({name:a,definition:r,pack:e})):[]}_getAssetsForPack(e,t){const a=window.lcards?.core;if(!a?.assetManager)return[];try{const r=a.assetManager.getRegistry(e),s=[];return r.assets.forEach((i,n)=>{(i.metadata?.pack||i.pack)===t&&s.push({key:n,...i.metadata,hasContent:!!i.content,url:i.url})}),s}catch(r){return c.warn(`[PackExplorer] Failed to get ${e} assets for pack ${t}:`,r),[]}}_handleNodeClick(e){this._selectedNode=e,this._svgContent=null,this._loadingSvg=false,e.children&&e.children.length>0&&(this._expandedNodes.has(e.id)?this._expandedNodes.delete(e.id):this._expandedNodes.add(e.id),this.requestUpdate())}_renderTreeNode(e,t=0){const a=this._expandedNodes.has(e.id),r=this._selectedNode?.id===e.id,s=e.children&&e.children.length>0;return o`
      <div class="tree-node" style="--node-level: ${t}">
        <div
          class="tree-node-content ${r?"selected":""}"
          @click=${()=>this._handleNodeClick(e)}>
          <ha-icon
            class="tree-expander ${s?a?"expanded":"":"leaf"}"
            icon="mdi:chevron-right"></ha-icon>
          ${e.icon?o`<ha-icon class="node-icon" icon=${e.icon}></ha-icon>`:""}
          <span class="node-label">${e.label}</span>
        </div>
      </div>
      ${s&&a?e.children.map(i=>this._renderTreeNode(i,t+1)):""}
    `}_countItems(e){return(e.children??[]).reduce((t,a)=>t+(a.type==="preset-type"?this._countItems(a):1),0)}_renderCode(e){return o`<ha-code-editor mode="yaml" read-only .value=${e}></ha-code-editor>`}_renderTreeNodes(e){return e.map(t=>this._renderTreeNode(t))}_renderDetailPanel(){if(!this._selectedNode)return o`
        <div class="detail-panel-empty">
          <ha-icon icon="mdi:package-variant"></ha-icon>
          <p>Select an item from the tree to view details</p>
        </div>
      `;const e=this._selectedNode;return o`
      <div class="detail-panel">
        <div class="detail-header">
          <h3>${e.label}</h3>
          <ha-assist-chip
            class="type-chip"
            .filled=${true}
            .label=${String(e.type).replace(/[_-]/g," ")}
          ></ha-assist-chip>
        </div>
        <div class="detail-content">
          ${this._renderDetailContent(e)}
        </div>
      </div>
    `}_renderDetailContent(e){switch(e.type){case"pack":return this._renderPackDetail(e.data);case"theme":return this._renderThemeDetail(e.data);case"preset":return this._renderPresetDetail(e.data);case"component":return this._renderComponentDetail(e.data);case"component-preset":return this._renderComponentPresetDetail(e.data);case"animation":return this._renderAnimationDetail(e.data);case"svg_asset":return this._renderSvgAssetDetail(e.data);case"font_asset":return this._renderFontAssetDetail(e.data);case"audio_asset":return this._renderAudioAssetDetail(e.data);case"image_asset":return this._renderImageAssetDetail(e.data);case"texture_preset":return this._renderTexturePresetDetail(e.data);case"category":case"preset-type":return this._renderCategoryDetail(e);default:return o`
          <lcards-form-section header="Information" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
            <div class="detail-grid">
              <div class="detail-item">
                <span class="detail-label">Type</span>
                <span class="detail-value">${e.type}</span>
              </div>
            </div>
          </lcards-form-section>
        `}}_renderCategoryDetail(e){const t=this._countItems(e);return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Category</span>
            <span class="detail-value">${e.data?.category||e.data?.presetType||"Unknown"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Items</span>
            <span class="detail-value">${t}</span>
          </div>
        </div>
      </lcards-form-section>
    `}_renderPackDetail(e){return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">ID</span>
            <span class="detail-value">${e.id}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Description</span>
            <span class="detail-value">${e.description||"No description available"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Version</span>
            <span class="detail-value">${e.version||"Unknown"}</span>
          </div>
        </div>
      </lcards-form-section>

      <lcards-form-section header="Statistics" icon="mdi:chart-box-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="stats-grid">
          ${this._renderStatCard("mdi:palette",e.themeCount||0,"Themes")}
          ${this._renderStatCard("mdi:tune-variant",e.presetCount||0,"Presets")}
          ${this._renderStatCard("mdi:puzzle",this._getComponentsForPack(e.id).length,"Components")}
          ${this._renderStatCard("mdi:format-list-checks",e.ruleCount||0,"Rules")}
          ${this._renderStatCard("mdi:animation-play",this._getAnimationCountForPack(e.id),"Animations")}
          ${this._renderStatCard("mdi:image-outline",this._getAssetsForPack("svg",e.id).length,"SVG")}
          ${this._renderStatCard("mdi:format-font",this._getAssetsForPack("font",e.id).length,"Fonts")}
          ${this._renderStatCard("mdi:volume-high",this._getAssetsForPack("audio",e.id).length,"Audio")}
          ${this._renderStatCard("mdi:image",this._getAssetsForPack("image",e.id).length,"Images")}
          ${this._renderStatCard("mdi:texture-box",this._getTextureCountForPack(e.id),"Textures")}
        </div>
      </lcards-form-section>
    `}_renderStatCard(e,t,a){return o`
      <div class="stat-card ${t===0?"zero":""}">
        <ha-icon class="stat-icon" icon=${e}></ha-icon>
        <div class="stat-value">${t}</div>
        <div class="stat-label">${a}</div>
      </div>
    `}_getAnimationPresetsForPack(e){return Mt().filter(t=>(t.pack||"core")===e)}_getAnimationCountForPack(e){return this._getAnimationPresetsForPack(e).length}_animationPresetParams(e){const t=e?.properties||{},a=Vt;return Object.entries(t).filter(([r,s])=>a[r]!==s).map(([r,s])=>{const i=s.type??s.oneOf?.map(n=>n.type).filter(Boolean)??(s.enum?"enum":"");return{key:r,type:Array.isArray(i)?[...new Set(i.flat())].join(" / "):String(i||""),def:s.default,description:s.description||""}})}_getTextureCountForPack(e){return e==="lcards_textures"?Object.keys(tt).length:0}_renderThemeDetail(e){return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">ID</span>
            <span class="detail-value">${e.id}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Name</span>
            <span class="detail-value">${e.name||e.id}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Description</span>
            <span class="detail-value">${e.description||"No description available"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Pack</span>
            <span class="detail-value">${e.pack||"unknown"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Version</span>
            <span class="detail-value">${e.version||"Unknown"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Token Count</span>
            <span class="detail-value">${e.tokenCount||0}</span>
          </div>
        </div>
      </lcards-form-section>

      <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${ra(e)}
      </lcards-form-section>
    `}_renderPresetDetail(e){return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">ID</span>
            <span class="detail-value">${e.id}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Description</span>
            <span class="detail-value">${e.description||"No description available"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Type</span>
            <span class="detail-value">${e.presetType||e.type}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Pack</span>
            <span class="detail-value">${e.pack||"unknown"}</span>
          </div>
          ${e.extends?o`
            <div class="detail-item">
              <span class="detail-label">Extends</span>
              <span class="detail-value">${e.extends}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      <lcards-form-section header="Live Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderPresetLivePreview(e)}
      </lcards-form-section>
    `}_renderPresetLivePreview(e){const t=e.presetType||e.type,a=e.id;let r,s,i;if(t==="button"||t?.includes("button"))r="lcards-button",a.startsWith("bar-label")?(s="width: 100%; max-width: 520px; height: 48px;",i={preset:a,interactive:false,text:{label:{content:"ENGINEERING"}}}):a.startsWith("panel-")?(s="width: 240px; height: 120px;",i={preset:a}):(s="width: 240px; height: 60px;",i={preset:a,icon:"mdi:lightbulb",...a==="icon"?{}:{text:{label:{content:"MAIN LIGHTS",show:true}}}});else if(t==="slider"||t?.includes("slider"))r="lcards-slider",s=a.includes("vertical")?"width: 160px; height: 320px;":"width: 100%; max-width: 360px; height: 80px;",i={preset:a};else if(t==="keypad")r="lcards-keypad",s="width: 100%; max-width: 320px; height: 300px;",i={preset:a,max_length:4};else return o`<div class="preview-placeholder">Preview not available for this preset type</div>`;return this._renderCardPreview(`preset:${r}:${a}`,r,i,s)}_renderCardPreview(e,t,a,r){let s=this._cardPreviews.get(e);if(!s){s=document.createElement(t);try{s.setConfig({type:`custom:${t}`,...a})}catch(i){return c.error("[PackExplorer] Failed to set config on preview card:",i),o`<div class="preview-placeholder">Error creating preview: ${i.message}</div>`}this._cardPreviews.set(e,s)}return s.hass=this.hass,o`
      <div class="preset-preview-container">
        <div class="preset-preview-frame" style=${r}>${s}</div>
      </div>
    `}_componentPreview(e,t,a){return t==="lcards_buttons"?{cardType:"lcards-button",config:{component:e},size:"width: 220px; height: 220px;"}:t==="lcards_sliders"?{cardType:"lcards-slider",config:{component:e},size:a==="vertical"?"width: 160px; height: 320px;":"width: 100%; max-width: 360px; height: 80px;"}:t==="lcards_elbows"?{cardType:"lcards-elbow",config:{elbow:{type:e,segment:{bar_width:90,bar_height:20}}},size:"width: 100%; max-width: 360px; height: 140px;"}:null}_renderComponentDetail(e){const t=e.definition||{},a=t.svg?.length||0,r=t.features&&t.features.length>0;return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Name</span>
            <span class="detail-value">${e.name}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Pack</span>
            <span class="detail-value">${e.pack||"unknown"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Orientation</span>
            <span class="detail-value">${t.orientation||t.metadata?.orientation||"auto"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">SVG Size</span>
            <span class="detail-value">${a} characters</span>
          </div>
          ${r?o`
            <div class="detail-item">
              <span class="detail-label">Features</span>
              <span class="detail-value">${t.features.join(", ")}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${this._renderComponentPreviewSection(e.name,e.pack,t)}
    `}_renderComponentPreviewSection(e,t,a){const r=a?.orientation??a?.metadata?.orientation,s=this._componentPreview(e,t,r);return s?o`
        <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          ${this._renderCardPreview(`component:${t}:${e}`,s.cardType,s.config,s.size)}
        </lcards-form-section>
      `:a?.svg?o`
      <lcards-form-section header="SVG Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="svg-preview-container">
          ${at(a.svg)}
        </div>
      </lcards-form-section>
    `:""}_renderComponentPresetDetail(e){const{componentName:t,presetName:a,preset:r,pack:s}=e,i=r?.segments?Object.keys(r.segments):[],n=r?.text&&Object.keys(r.text).length>0,l=r?.animations&&r.animations.length>0;return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Preset</span>
            <span class="detail-value">${a}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Component</span>
            <span class="detail-value">${t}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Pack</span>
            <span class="detail-value">${s}</span>
          </div>
          ${i.length?o`
            <div class="detail-item">
              <span class="detail-label">Segments</span>
              <span class="detail-value">${i.join(", ")}</span>
            </div>
          `:""}
          ${l?o`
            <div class="detail-item">
              <span class="detail-label">Animations</span>
              <span class="detail-value">${r.animations.map(d=>d.id).join(", ")}</span>
            </div>
          `:""}
          ${n?o`
            <div class="detail-item">
              <span class="detail-label">Text overrides</span>
              <span class="detail-value">${Object.keys(r.text).join(", ")}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${this._renderComponentPreviewSection(t,s,null)}

      <lcards-form-section header="Usage" icon="mdi:code-braces" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderCode(`component: ${t}
preset: ${a}`)}
      </lcards-form-section>
    `}_renderAnimationDetail(e){const a=It[e.name],r=this._animationPresetParams(a);return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Name</span>
            <span class="detail-value">${e.name}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Pack</span>
            <span class="detail-value">${e.pack||"core"}</span>
          </div>
          ${e.category?o`
            <div class="detail-item">
              <span class="detail-label">Category</span>
              <span class="detail-value">${e.category}</span>
            </div>
          `:""}
          ${a?.description?o`
            <div class="detail-item">
              <span class="detail-label">Description</span>
              <span class="detail-value">${a.description}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${r.length?o`
        <lcards-form-section header="Params" icon="mdi:tune-variant" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="detail-grid">
            ${r.map(s=>o`
              <div class="detail-item">
                <span class="detail-label">${s.key}</span>
                <span class="detail-value">
                  ${s.description}
                  ${s.type||s.def!==void 0?o`<br><span class="detail-label">${[s.type,s.def!==void 0?`default ${JSON.stringify(s.def)}`:""].filter(Boolean).join(" · ")}</span>`:""}
                </span>
              </div>
            `)}
          </div>
        </lcards-form-section>
      `:""}

      <lcards-form-section header="Usage" icon="mdi:code-braces" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderCode(`animations:
  - trigger: on_tap
    preset: ${e.name}`)}
      </lcards-form-section>
    `}_renderSvgAssetDetail(e){return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Key</span>
            <span class="detail-value">${e.key}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Loaded</span>
            <span class="detail-value">${e.hasContent?"Yes":"Not yet"}</span>
          </div>
          ${e.url?o`
            <div class="detail-item">
              <span class="detail-label">URL</span>
              <span class="detail-value">${e.url}</span>
            </div>
          `:""}
          ${e.ship?o`
            <div class="detail-item">
              <span class="detail-label">Ship</span>
              <span class="detail-value">${e.ship}</span>
            </div>
          `:""}
          ${e.registry?o`
            <div class="detail-item">
              <span class="detail-label">Registry</span>
              <span class="detail-value">${e.registry}</span>
            </div>
          `:""}
          ${e.class?o`
            <div class="detail-item">
              <span class="detail-label">Class</span>
              <span class="detail-value">${e.class}</span>
            </div>
          `:""}
          ${e.era?o`
            <div class="detail-item">
              <span class="detail-label">Era</span>
              <span class="detail-value">${e.era}</span>
            </div>
          `:""}
          ${e.approximate_size?o`
            <div class="detail-item">
              <span class="detail-label">Size</span>
              <span class="detail-value">${e.approximate_size}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${e.description?o`
        <lcards-form-section header="Description" icon="mdi:text" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <p>${e.description}</p>
        </lcards-form-section>
      `:""}

      <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderSvgPreview(e)}
      </lcards-form-section>

      ${e.author||e.license?o`
        <lcards-form-section header="Attribution" icon="mdi:copyright" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="detail-grid">
            ${e.author?o`
              <div class="detail-item">
                <span class="detail-label">Author</span>
                <span class="detail-value">${e.author}</span>
              </div>
            `:""}
            ${e.source?o`
              <div class="detail-item">
                <span class="detail-label">Source</span>
                <span class="detail-value">${/^https?:\/\//.test(e.source)?o`<a href=${e.source} target="_blank" rel="noopener noreferrer">${e.source}</a>`:e.source}</span>
              </div>
            `:""}
            ${e.license?o`
              <div class="detail-item">
                <span class="detail-label">License</span>
                <span class="detail-value">${/^https?:\/\//.test(e.license_url??"")?o`<a href=${e.license_url} target="_blank" rel="noopener noreferrer">${e.license}</a>`:e.license}</span>
              </div>
            `:""}
          </div>
        </lcards-form-section>
      `:""}
    `}_renderSvgPreview(e){if(e.hasContent){const t=window.lcards?.core;t?.assetManager&&t.assetManager.get("svg",e.key).then(a=>{a&&a!==this._svgContent&&(this._svgContent=a,this._loadingSvg=false,this.requestUpdate())}).catch(a=>{c.error("[PackExplorer] Failed to load SVG:",a),this._loadingSvg=false,this.requestUpdate()})}return this._loadingSvg?o`
        <div class="preview-loading">
          <ha-spinner size="small"></ha-spinner>
          <p>Loading SVG preview</p>
        </div>
      `:this._svgContent?o`
        <div class="svg-preview-container">
          ${at(this._svgContent)}
        </div>
      `:e.url?o`
        <div class="preview-placeholder">
          <ha-button @click=${()=>this._loadSvgPreview(e)}>
            <ha-icon slot="start" icon="mdi:eye-outline"></ha-icon>
            Load Preview
          </ha-button>
          <p class="preview-note">Click to load ${e.approximate_size||"SVG"}</p>
        </div>
      `:o`
      <div class="preview-placeholder">
        <p>No preview available</p>
      </div>
    `}async _loadSvgPreview(e){const t=window.lcards?.core;if(t?.assetManager){this._loadingSvg=true,this._svgContent=null,this.requestUpdate();try{const a=await t.assetManager.get("svg",e.key);this._svgContent=a,this._loadingSvg=false,this.requestUpdate()}catch(a){c.error("[PackExplorer] Failed to load SVG preview:",a),this._loadingSvg=false,this.requestUpdate()}}}_loadPreviewFont(e){return e&&window.lcards?.core?.assetManager?.loadFont?.(e)?.catch?.(()=>{}),""}_renderFontAssetDetail(e){return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Key</span>
            <span class="detail-value">${e.key}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Loaded</span>
            <span class="detail-value">${e.hasContent?"Yes":"Not yet"}</span>
          </div>
          ${e.url?o`
            <div class="detail-item">
              <span class="detail-label">URL</span>
              <span class="detail-value">${e.url}</span>
            </div>
          `:""}
          ${e.family?o`
            <div class="detail-item">
              <span class="detail-label">Family</span>
              <span class="detail-value">${e.family}</span>
            </div>
          `:""}
          ${e.weight?o`
            <div class="detail-item">
              <span class="detail-label">Weight</span>
              <span class="detail-value">${e.weight}</span>
            </div>
          `:""}
          ${e.style?o`
            <div class="detail-item">
              <span class="detail-label">Style</span>
              <span class="detail-value">${e.style}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${this._loadPreviewFont(e.key)}
      ${e.key?o`
        <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="font-preview-container">
            <p class="font-sample" style="font-family: '${e.family||e.key}', sans-serif;">
              ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>
              abcdefghijklmnopqrstuvwxyz<br>
              0123456789
            </p>
          </div>
        </lcards-form-section>
      `:""}
    `}_renderImageAssetDetail(e){return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Key</span>
            <span class="detail-value">${e.key}</span>
          </div>
          ${e.label?o`
            <div class="detail-item">
              <span class="detail-label">Label</span>
              <span class="detail-value">${e.label}</span>
            </div>
          `:""}
          ${e.category?o`
            <div class="detail-item">
              <span class="detail-label">Category</span>
              <span class="detail-value">${e.category}</span>
            </div>
          `:""}
          ${e.url?o`
            <div class="detail-item">
              <span class="detail-label">URL</span>
              <span class="detail-value" style="word-break:break-all">${e.url}</span>
            </div>
          `:""}
          ${e.description?o`
            <div class="detail-item">
              <span class="detail-label">Description</span>
              <span class="detail-value">${e.description}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${e.url?o`
        <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="image-preview-container">
            <img
              src="${xe(e.url)}"
              alt="${e.label||e.key}"
              @error=${t=>{t.target.style.display="none",t.target.insertAdjacentHTML("afterend",'<span style="color:var(--secondary-text-color)">Image not found</span>')}}
            />
          </div>
        </lcards-form-section>
        <lcards-form-section header="Usage" icon="mdi:code-braces" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          ${this._renderCode(`source: builtin:${e.key}`)}
        </lcards-form-section>
      `:""}
    `}_renderTexturePresetDetail(e){const{key:t,name:a,description:r,defaults:s}=e,i=Object.entries(s||{}).filter(([l,d])=>typeof d=="string"&&d.startsWith("rgba")),n=JSON.stringify(Object.fromEntries(Object.entries(s||{}).map(([l,d])=>[l,d])),null,2);return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Key</span>
            <span class="detail-value">${t}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Name</span>
            <span class="detail-value">${a}</span>
          </div>
          ${r?o`
            <div class="detail-item">
              <span class="detail-label">Description</span>
              <span class="detail-value">${r}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${i.length>0?o`
        <lcards-form-section header="Default Colours" icon="mdi:palette-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="detail-grid">
            ${i.map(([l,d])=>o`
              <div class="detail-item">
                <span class="detail-label">${l}</span>
                <span class="texture-swatch">
                  <span class="texture-swatch-dot" style="background:${d}"></span>
                  ${d}
                </span>
              </div>
            `)}
          </div>
        </lcards-form-section>
      `:""}

      <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderCardPreview(`texture:${t}`,"lcards-button",{preset:"lozenge",shape_texture:{preset:t},text:{label:{content:a||t,show:true}}},"width: 100%; max-width: 360px; height: 80px;")}
      </lcards-form-section>

      <lcards-form-section header="Default Config" icon="mdi:cog-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderCode(n)}
      </lcards-form-section>

      <lcards-form-section header="Usage" icon="mdi:code-braces" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderCode(`shape_texture:
  preset: ${t}`)}
      </lcards-form-section>
    `}_renderAudioAssetDetail(e){return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Key</span>
            <span class="detail-value">${e.key}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Loaded</span>
            <span class="detail-value">${e.hasContent?"Yes":"Not yet"}</span>
          </div>
          ${e.url?o`
            <div class="detail-item">
              <span class="detail-label">URL</span>
              <span class="detail-value">${e.url}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${e.description?o`
        <lcards-form-section header="Description" icon="mdi:text" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <p>${e.description}</p>
        </lcards-form-section>
      `:""}

      ${e.url?o`
        <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="audio-preview-container">
            <audio controls src="${xe(e.url)}">
              Your browser does not support the audio element.
            </audio>
          </div>
        </lcards-form-section>
      `:""}
    `}render(){return o`
      <div class="studio-layout">
        <div class="split-pane-container">
          <!-- Left pane: tree -->
          <div class="tree-pane">
            <div class="tree-pane-header">
              <ha-icon icon="mdi:package-variant"></ha-icon>
              <span>Packs</span>
              <span class="tree-count">${this._treeData.length}</span>
            </div>
            <div class="tree-container">
              ${this._treeData.length===0?o`<p class="empty-state">No packs loaded</p>`:this._renderTreeNodes(this._treeData)}
            </div>
          </div>

          <!-- Right pane: detail -->
          <div class="detail-pane scroll-body">
            ${this._renderDetailPanel()}
          </div>
        </div>
      </div>
    `}};b(Xe,"LCARdSPackExplorerTab");let Fe=Xe;customElements.get("lcards-pack-explorer-tab")||customElements.define("lcards-pack-explorer-tab",Fe);function ee(p,e=false){return o`<ha-assist-chip
      .filled=${true}
      .label=${e?"override":p}
      style="
        --ha-assist-chip-filled-container-color: ${p==="user"?"color-mix(in srgb, var(--info-color, #03a9f4) 25%, transparent)":p==="device"?"color-mix(in srgb, var(--success-color, #4caf50) 25%, transparent)":"color-mix(in srgb, var(--primary-color, #7b6ff0) 30%, transparent)"};
        --ha-assist-chip-label-text-color: ${p==="user"?"var(--info-color, #03a9f4)":p==="device"?"var(--success-color, #4caf50)":"var(--primary-color, #7b6ff0)"};
      "
    ></ha-assist-chip>`}b(ee,"originBadge");const ct={cards:"Card Interactions",ui:"UI Navigation",alerts:"Alerts & System"},dt={cards:"color-mix(in srgb, var(--info-color, #03a9f4) 20%, transparent)",ui:"color-mix(in srgb, var(--success-color, #4caf50) 20%, transparent)",alerts:"color-mix(in srgb, var(--warning-color, #ff9800) 20%, transparent)"},ht={cards:"var(--info-color, #03a9f4)",ui:"var(--success-color, #4caf50)",alerts:"var(--warning-color, #ff9800)"},ae=class ae2 extends L{constructor(){super(),this.hass=void 0,this._helpers=[],this._audioAssets=[],this._overrides={},this._overridesScheme=void 0,this._schemeNames=["none"],this._eventTypes=[],this._creatingHelpers=false,this._helperSubscriptions=[],this._scopeTab="user",this._scopedValues=null,this._scopedLoading=false,this._scopedOverrides=null,this._scopedOverridesLoading=false,this._adminScopeUserId=null,this._adminScopeDeviceId=null,this._adminTargetBasic=null,this._savingScheme=false,this._newSchemeName="",this._saveSchemeError=null,this._overridesError=null,this._overridesDirty=false}connectedCallback(){super.connectedCallback(),this._refresh(),this._subscribeToHelpers()}disconnectedCallback(){super.disconnectedCallback(),this._helperSubscriptions.forEach(e=>e()),this._helperSubscriptions=[]}willUpdate(e){super.willUpdate(e),e.has("hass")&&this.hass&&this._refresh()}_refresh(){const e=window.lcards?.core?.soundManager,t=window.lcards?.core?.helperManager,a=window.lcards?.core?.assetManager;if(t){if(this._helpers=(t.getHelpersByCategory("sound")||[]).map(r=>{const s=this.hass?.states?.[r.entity_id];return{...r,exists:!!s,currentValue:s?s.state:t.getHelperValue(r.key)??r.default_value}}),a)try{const r=a.getRegistry("audio");this._audioAssets=Array.from(r.assets.entries()).map(([s,i])=>({key:s,description:i.metadata?.description||s,pack:i.metadata?.pack||"unknown"}))}catch{this._audioAssets=[]}if(e){this._schemeNames=e.getSchemeNames(),this._eventTypes=e.getEventTypes();const r=this._getHelperValue("sound_scheme")||"none";(!this._overridesDirty||r!==this._overridesScheme)&&this._reloadOverridesForActiveScheme()}this.requestUpdate()}}_reloadOverridesForActiveScheme(){const e=window.lcards?.core?.soundManager;if(!e)return;const t=this._getHelperValue("sound_scheme")||"none";this._overridesScheme=t,this._overrides=e.isCustomScheme(t)?e.getSchemeMapping(t):e.getOverrides("global"),this._overridesDirty=false}_subscribeToHelpers(){const e=window.lcards?.core?.helperManager;if(!e)return;const t=(e.getHelpersByCategory("sound")||[]).map(a=>a.key);t.forEach(a=>{const r=e.subscribeToHelper(a,s=>{this._helpers=this._helpers.map(i=>i.key===a?{...i,currentValue:s}:i),a==="sound_scheme"&&this._reloadOverridesForActiveScheme(),this.requestUpdate(),c.trace(`[SoundConfigTab] Helper updated: ${a} = ${s}`)});this._helperSubscriptions.push(r)}),c.debug(`[SoundConfigTab] Subscribed to ${t.length} sound helpers`)}async _createAllMissingHelpers(){const e=window.lcards?.core?.helperManager;if(e){this._creatingHelpers=true,this.requestUpdate();try{for(const t of this._helpers.filter(a=>!a.exists))await e.ensureHelper(t.key),c.info(`[SoundConfigTab] Created helper: ${t.key}`)}catch(t){c.error("[SoundConfigTab] Failed to create helpers:",t)}this._creatingHelpers=false,this._refresh()}}async _createHelper(e){const t=window.lcards?.core?.helperManager;if(t)try{await t.ensureHelper(e),this._refresh()}catch(a){c.error(`[SoundConfigTab] Failed to create helper ${e}:`,a)}}async _setHelperValue(e,t){const a=window.lcards?.core?.helperManager;if(a)try{await a.setHelperValue(e,t),this._helpers=this._helpers.map(r=>r.key===e?{...r,currentValue:t}:r),this.requestUpdate()}catch(r){c.error(`[SoundConfigTab] Failed to set ${e}:`,r)}}async _selectScheme(e){const t=window.lcards?.core?.soundManager;t&&await t.waitForSchemeSync(),await this._setHelperValue("sound_scheme",e)}async _loadScopedValues(){const e=window.lcards?.core?.scopedSettingsService,t=window.lcards?.core?.helperManager;if(!(!e||this._scopedLoading)){this._scopedLoading=true,this.requestUpdate();try{const[a,r,s]=await Promise.all([e.readAllScopes(C,()=>t?.getHelperValue("sound_volume")),e.readAllScopes(E,()=>t?.getHelperValue("sound_scheme")),e.readAllScopes(A,()=>t?.getHelperValue("sound_enabled"))]);this._scopedValues={[C]:a,[E]:r,[A]:s},c.debug("[SoundConfigTab] Loaded scoped values",this._scopedValues)}catch(a){c.error("[SoundConfigTab] Failed to load scoped values:",a)}finally{this._scopedLoading=false,this.requestUpdate()}}}async _setScopedValue(e,t,a){const r=window.lcards?.core?.scopedSettingsService;if(r){try{await r.write(e,t,a),c.info(`[SoundConfigTab] Wrote ${e}=${t} to ${a} scope`)}catch(s){c.error(`[SoundConfigTab] Failed to write ${e} to ${a}:`,s)}this._scopedValues=null,await this._loadScopedValues(),await window.lcards?.core?.soundManager?.refreshScopedCache()}}async _clearScopedValue(e,t){const a=window.lcards?.core?.scopedSettingsService;if(a){try{await a.clear(e,t),c.info(`[SoundConfigTab] Cleared ${e} from ${t} scope`)}catch(r){c.error(`[SoundConfigTab] Failed to clear ${e} from ${t}:`,r)}this._scopedValues=null,await this._loadScopedValues(),await window.lcards?.core?.soundManager?.refreshScopedCache()}}async _setScopedValueAdmin(e,t,a){const r=this.hass?.connection;if(r)try{a==="user"&&this._adminScopeUserId?await r.sendMessagePromise({type:"lcards/storage/users/set",user_id:this._adminScopeUserId,data:{[e]:t}}):a==="device"&&this._adminScopeDeviceId&&await r.sendMessagePromise({type:"lcards/storage/devices/set",device_id:this._adminScopeDeviceId,data:{[e]:t}}),await this._loadScopedOverrides()}catch(s){c.error(`[SoundConfigTab] Admin write ${e} failed:`,s)}}_onScopeChanged(e){const{scope:t,userId:a,deviceId:r}=e.detail;this._scopeTab=t,this._adminScopeUserId=a??null,this._adminScopeDeviceId=r??null,this._scopedValues=null,this._scopedOverrides=null,this._adminTargetBasic=null,this._loadScopedValues(),this._loadScopedOverrides()}async _loadScopedOverrides(){const e=this.hass?.connection,t=window.lcards?.core?.scopedSettingsService;if(!(!t||!e)){this._scopedOverridesLoading=true,this.requestUpdate();try{const a=this._scopeTab;let r=null;if(a==="user"){const s=this._adminScopeUserId;if(s){const n=(await e.sendMessagePromise({type:"lcards/storage/users/get",user_id:s}))?.value??{};r=n[F]??null,this._adminTargetBasic={[C]:n[C]??null,[E]:n[E]??null,[A]:n[A]??null}}else r=(await t.readAllScopes(F,()=>({})))?.user??null,this._adminTargetBasic=null}else{const s=window.lcards?.core?.deviceIdentityManager,i=this._adminScopeDeviceId??s?.deviceId;if(i){const l=(await e.sendMessagePromise({type:"lcards/storage/device/get",device_id:i}))?.value??{};r=l[F]??null,this._adminScopeDeviceId?this._adminTargetBasic={[C]:l[C]??null,[E]:l[E]??null,[A]:l[A]??null}:this._adminTargetBasic=null}}this._scopedOverrides=r??{},c.debug("[SoundConfigTab] Loaded scoped overrides:",this._scopedOverrides)}catch(a){c.error("[SoundConfigTab] Failed to load scoped overrides:",a),this._scopedOverrides={}}finally{this._scopedOverridesLoading=false,this.requestUpdate()}}}_scopedTargetOpts(e){return e==="user"&&this._adminScopeUserId?{targetUserId:this._adminScopeUserId}:e==="device"&&this._adminScopeDeviceId?{targetDeviceId:this._adminScopeDeviceId}:{}}async _setScopedOverride(e,t,a){const r=window.lcards?.core?.scopedSettingsService;if(!r)return;const s=t==="__scheme__"?void 0:t==="__mute__"?null:t,i={...this._scopedOverrides??{}};s===void 0?delete i[e]:i[e]=s;const n=this._scopedTargetOpts(a);try{(Object.keys(i).length>0?await r.write(F,i,a,n):await r.clear(F,a,n))||c.warn(`[SoundConfigTab] Scoped override for ${e} not saved to ${a}`),await this._loadScopedOverrides(),await window.lcards?.core?.soundManager?.refreshScopedCache()}catch(l){c.error("[SoundConfigTab] Failed to set scoped override:",l)}}async _clearScopedOverride(e,t){return this._setScopedOverride(e,"__scheme__",t)}async _clearAllScopedOverrides(e){const t=window.lcards?.core?.scopedSettingsService;if(t)try{await t.clear(F,e,this._scopedTargetOpts(e)),await this._loadScopedOverrides(),await window.lcards?.core?.soundManager?.refreshScopedCache()}catch(a){c.error("[SoundConfigTab] Failed to clear all scoped overrides:",a)}}_isAdmin(){return this.hass?.user?.is_admin===true}_canEditGlobal(){return Ce(this.hass)}_globalWriteError(e){return this._canEditGlobal()?e||"Could not save.":Qe}_isPreviewEnabled(){return window.lcards?.core?.integrationService?.options?.enable_previews??false}_getHelperValue(e){return this._helpers.find(t=>t.key===e)?.currentValue}_helperExists(e){return this._helpers.find(t=>t.key===e)?.exists??false}_masterEnabled(){const e=this._getHelperValue("sound_enabled");return e===true||e==="on"}async _previewScheme(e){window.lcards?.core?.soundManager?.previewScheme(e)}async _previewAsset(e){!e||e==="__scheme__"||e==="__mute__"||window.lcards?.core?.soundManager?.preview(e)}_previewEvent(e){window.lcards?.core?.soundManager?.previewEvent(e)}_setOverride(e,t){const a={...this._overrides};t==="__scheme__"?delete a[e]:t==="__mute__"?a[e]=null:a[e]=t,this._overrides=a,this._overridesDirty=true,this.requestUpdate()}async _saveOverrideChanges(){const e=window.lcards?.core?.soundManager;if(!e)return;const t=this._getHelperValue("sound_scheme")||"none";if(e.isCustomScheme(t)){const a=await e.updateCustomScheme(t,this._overrides);if(!a.ok){c.error("[SoundConfigTab] Failed to save custom scheme changes:",a.error),this._overridesError=this._globalWriteError(a.error),this.requestUpdate();return}}else if(!await e.saveGlobalOverrides(this._overrides)){this._overridesError=this._globalWriteError("Could not save the overrides."),this.requestUpdate();return}this._overridesError=null,this._overridesDirty=false,this.requestUpdate()}_discardOverrideChanges(){this._reloadOverridesForActiveScheme(),this.requestUpdate()}async _askResetOverrides(){const e=Object.keys(this._overrides).length;await z({title:"Reset to scheme defaults?",message:`This clears all ${e} event override${e!==1?"s":""} and restores the scheme's own sounds.`,confirmText:"Reset all"})&&await this._resetOverrides()}async _resetOverrides(){const e=window.lcards?.core?.soundManager;if(e){if(!await e.clearAllOverrides("global")){this._overridesError=this._globalWriteError("Could not reset the overrides."),await e.refreshScopedCache(),this._overrides=e.getOverrides("global"),this.requestUpdate();return}this._overridesError=null,this._overrides=e.getOverrides("global"),this._overridesDirty=false,this.requestUpdate()}}_askSaveScheme(){this._savingScheme=true,this._newSchemeName="",this._saveSchemeError=null,this.requestUpdate()}_cancelSaveScheme(){this._savingScheme=false,this._saveSchemeError=null,this.requestUpdate()}async _confirmSaveScheme(){const e=window.lcards?.core?.soundManager;if(!e)return;const t=this._getHelperValue("sound_scheme")||"none",r=!e.isCustomScheme(t)?{...e.getActiveSchemeMapping(),...this._overrides}:{...this._overrides},s=await e.saveCustomScheme(this._newSchemeName,r);if(!s.ok){this._saveSchemeError=this._globalWriteError(s.error),this.requestUpdate();return}await e.waitForSchemeSync(),this._schemeNames=e.getSchemeNames(),this._savingScheme=false,this._saveSchemeError=null,await this._setHelperValue("sound_scheme",s.name),this._reloadOverridesForActiveScheme(),this.requestUpdate()}async _askDeleteScheme(){const e=this._getHelperValue("sound_scheme");await z({title:"Delete custom scheme?",message:`Permanently delete the custom scheme "${String(e).slice(7)}"? This cannot be undone.`})&&await this._deleteScheme(e)}async _deleteScheme(e){const t=window.lcards?.core?.soundManager;if(!t)return;const a=await t.deleteCustomScheme(e);if(!a.ok){c.error("[SoundConfigTab] Failed to delete custom scheme:",a.error),this._overridesError=this._globalWriteError(a.error),this.requestUpdate();return}await t.waitForSchemeSync(),this._schemeNames=t.getSchemeNames(),await this._setHelperValue("sound_scheme","none"),this._reloadOverridesForActiveScheme(),this.requestUpdate()}_overrideValueFor(e){if(e in this._overrides){const t=this._overrides[e];return t===null?"__mute__":t}return"__scheme__"}_eventApplies(e){return yt({key:`sound_${e.category}_enabled`,not_in:["off",false]},t=>this._getHelperValue(t))}render(){const e=this._helpers.filter(i=>!i.exists),t=this._masterEnabled(),a=this._getHelperValue("sound_scheme")||"none",r=parseFloat(this._getHelperValue("sound_volume")??.5),s=this._canEditGlobal();return o`
      <div class="studio-layout"><div class="scrollable-body">

        <!-- ── MISSING HELPERS BANNER ── -->
        ${e.length>0?o`
          <div class="banner warning">
            <ha-icon icon="mdi:alert-circle"></ha-icon>
            <span>${e.length} sound helper${e.length>1?"s are":" is"} missing in Home Assistant.</span>
            <ha-button
              @click=${this._createAllMissingHelpers}
              ?disabled=${this._creatingHelpers}
            >
              ${this._creatingHelpers?"Creating…":"Create All"}
            </ha-button>
          </div>
        `:""}

        <!-- ── BROWSER AUTOPLAY NOTICE ── -->
        <lcards-message
          type="info"
          markup
          .message=${`Most sounds play after your first tap. <em>System Ready</em> plays on page load only if the browser allows autoplay here. <a href="${P(B.soundAutoplay)}" target="_blank" rel="noopener noreferrer">Browser setup</a>`}
        ></lcards-message>

        <!-- ── GLOBAL SETTINGS GROUP ── -->
        <lcards-form-section
          header=${s?"Global Settings":"Shared Defaults"}
          icon="mdi:earth"
          description=${s?"Default sound behaviour for all users and devices. Per-user / per-device overrides are in the section below. Note: Sound Categories are global-only.":"The sound defaults every user and device starts from."}
          ?expanded=${true}
          ?outlined=${true}>
          <div class="nested-sections">
          ${s?"":o`
            <lcards-message
              type="info"
              message="An administrator sets these defaults. To change sound for yourself or this device, use Per-User / Per-Device Overrides below."
            ></lcards-message>
          `}

        <!-- ── MASTER CONTROLS ── -->
        <lcards-form-section
          header="Master Controls"
          icon="mdi:volume-high"
          ?expanded=${true}
          ?outlined=${true}>

          <div class="control-row">
            <ha-selector
              .hass=${this.hass}
              .label=${"Sound effects enabled"}
              .helper=${"Master on/off for all LCARdS sounds"}
              .selector=${{boolean:{}}}
              .value=${t}
              ?disabled=${!this._helperExists("sound_enabled")||!s}
              @value-changed=${i=>{i.stopPropagation(),this._setHelperValue("sound_enabled",i.detail.value)}}
            ></ha-selector>
          </div>

          <div class="control-row ${t?"":"dimmed"}">
            <ha-selector
              .hass=${this.hass}
              .label=${"Volume"}
              .helper=${"Master volume for all sound effects"}
              .selector=${{number:{min:0,max:1,step:.05,mode:"slider"}}}
              .value=${r}
              ?disabled=${!this._helperExists("sound_volume")||!t||!s}
              @value-changed=${i=>this._setHelperValue("sound_volume",i.detail.value)}
            ></ha-selector>
          </div>
        </lcards-form-section>

        <!-- ── CATEGORY TOGGLES ── -->
        <lcards-form-section
          header="Sound Categories"
          icon="mdi:tune"
          ?expanded=${false}
          ?outlined=${true}
          class="${t?"":"dimmed"}">

          ${[{key:"sound_cards_enabled",label:"Card interaction sounds",hint:"Button taps, holds, sliders, toggles"},{key:"sound_ui_enabled",label:"UI navigation sounds",hint:"Sidebar, page transitions, menus"},{key:"sound_alerts_enabled",label:"Alert and system sounds",hint:"Alert mode changes, system events"}].map(i=>o`
            <div class="control-row">
              <ha-selector
                .hass=${this.hass}
                .label=${i.label}
                .helper=${i.hint}
                .selector=${{boolean:{}}}
                .value=${this._getHelperValue(i.key)!=="off"&&this._getHelperValue(i.key)!==false}
                ?disabled=${!this._helperExists(i.key)||!t||!s}
                @value-changed=${n=>{n.stopPropagation(),this._setHelperValue(i.key,n.detail.value)}}
              ></ha-selector>
            </div>
          `)}
        </lcards-form-section>

        <!-- ── SOUND SCHEME ── -->
        <lcards-form-section
          header="Sound Scheme"
          icon="mdi:music-box-multiple"
          ?expanded=${false}
          ?outlined=${true}
          class="${t?"":"dimmed"}">

          ${this._schemeNames.length<=1?o`
            <div class="empty-hint">
              <ha-icon icon="mdi:information-outline"></ha-icon>
              No audio packs loaded. Add an audio pack to get sound schemes.
            </div>
          `:""}

          <div class="control-row">
            <div class="scheme-row">
              <ha-selector
                .hass=${this.hass}
                .label=${"Active scheme"}
                .helper=${'"None (silent)" plays nothing by default; per-event overrides below still apply on top of it'}
                .selector=${{select:{options:this._schemeNames.map(i=>({value:i,label:i==="none"?"None (silent)":i.startsWith("custom:")?`${i.slice(7)} (custom)`:i})),mode:"dropdown"}}}
                .value=${a}
                ?disabled=${!this._helperExists("sound_scheme")||!t||!s}
                @value-changed=${i=>this._selectScheme(i.detail.value)}
              ></ha-selector>
              ${a!=="none"?o`
                <ha-button
                  @click=${()=>this._previewScheme(a)}
                  ?disabled=${!t}
                >
                  <ha-icon slot="start" icon="mdi:play-circle"></ha-icon>
                  Preview
                </ha-button>
              `:""}
              ${this._canEditGlobal()&&window.lcards?.core?.soundManager?.isCustomScheme(a)?o`
                <ha-button
                  @click=${this._askDeleteScheme}
                  variant="danger"
                  ?disabled=${!t}
                >
                  <ha-icon slot="start" icon="mdi:delete"></ha-icon>
                  Delete
                </ha-button>
              `:""}
            </div>
          </div>

          <!-- ── PER-EVENT OVERRIDES (subsection — reflects whichever scheme is selected above;
               global overrides still apply on top of 'none', which is a genuine empty scheme) ── -->
          <lcards-form-section
              header="Per-Event Overrides"
              icon="mdi:tune-variant"
              description=${window.lcards?.core?.soundManager?.isCustomScheme(a)?`Editing "${a.slice(7)}" directly: click Save to commit changes to this custom scheme`:"Override individual events on top of the active (built-in) scheme. Click Save to commit changes"}
              ?expanded=${false}
              ?outlined=${true}
              class="${t?"":"dimmed"}">

              ${this._audioAssets.length===0?o`
                <div class="empty-hint">
                  <ha-icon icon="mdi:information-outline"></ha-icon>
                  No audio assets registered. Load an audio pack to enable overrides.
                </div>
              `:""}

              ${this._eventTypes.length>0?o`
                ${this._canEditGlobal()?o`
                  <lcards-message
                    type="info"
                    message="Overrides are stored in LCARdS Integration persistent storage.  See Storage tab for details."
                  ></lcards-message>
                `:o`
                  <lcards-message
                    type="info"
                    message="Only an administrator can change these overrides and custom schemes. Set your own sounds under Per-User / Per-Device Overrides below."
                  ></lcards-message>
                `}
                ${this._overridesError?o`
                  <lcards-message type="error" .message=${this._overridesError}></lcards-message>
                `:""}

                <!-- ── One dynamic action area — save-scheme form, reset confirm, or the
                     steady-state action row are mutually exclusive, so they share a single slot
                     instead of stacking as separate banners. ── -->
                ${this._canEditGlobal()?this._savingScheme?o`
                  <div class="banner info save-scheme-banner">
                    <div class="save-scheme-header">
                      <ha-icon icon="mdi:content-save-plus"></ha-icon>
                      <span>Save the current ${Object.keys(this._overrides).length} event${Object.keys(this._overrides).length!==1?"s":""} as a new, named sound scheme. Nothing currently active is changed.</span>
                    </div>
                    <ha-selector
                      .hass=${this.hass}
                      .selector=${{text:{}}}
                      .value=${this._newSchemeName}
                      .label=${"Scheme Name"}
                      @value-changed=${i=>{this._newSchemeName=i.detail.value}}
                    ></ha-selector>
                    ${this._saveSchemeError?o`<span class="error-text">${this._saveSchemeError}</span>`:""}
                    <div class="confirm-actions">
                      <ha-button @click=${this._confirmSaveScheme}>Save</ha-button>
                      <ha-button appearance="plain" @click=${this._cancelSaveScheme}>Cancel</ha-button>
                    </div>
                  </div>
                `:this._overridesDirty||Object.keys(this._overrides).length>0?o`
                  <div class="overrides-action-row ${this._overridesDirty?"dirty":""}">
                    ${this._overridesDirty?o`
                      <span class="dirty-indicator">
                        <ha-icon icon="mdi:content-save-alert"></ha-icon>
                        Unsaved changes
                      </span>
                      <ha-button @click=${this._saveOverrideChanges}>
                        <ha-icon slot="start" icon="mdi:content-save"></ha-icon>
                        Save
                      </ha-button>
                      <ha-button class="danger-btn" variant="danger" @click=${this._discardOverrideChanges}>Discard</ha-button>
                    `:""}
                    ${Object.keys(this._overrides).length>0?o`
                      <ha-button @click=${this._askSaveScheme} class="save-scheme-btn">
                        <ha-icon slot="start" icon="mdi:content-save-plus"></ha-icon>
                        Save as new scheme…
                      </ha-button>
                    `:""}
                    ${!window.lcards?.core?.soundManager?.isCustomScheme(a)&&Object.keys(this._overrides).length>0?o`
                      <ha-button @click=${this._askResetOverrides} class="reset-overrides-btn" variant="warning">
                        <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                        Reset to scheme defaults
                      </ha-button>
                    `:""}
                  </div>
                `:"":""}

                <div class="overrides-table-wrapper">
                  <table class="overrides-table">
                    <thead>
                      <tr>
                        <th>Event</th>
                        <th>Category</th>
                        <th>Override</th>
                        <th style="width:60px;"></th>
                      </tr>
                    </thead>
                    <tbody>
                      ${this._eventTypes.filter(i=>this._eventApplies(i)).map(i=>{const n=this._overrideValueFor(i.key);return o`
                          <tr class="${n!=="__scheme__"?"has-override":""}">
                            <td class="event-label">${i.label}</td>
                            <td>
                              <ha-assist-chip
                                .filled=${true}
                                .label=${ct[i.category]||i.category}
                                style="
                                  --ha-assist-chip-filled-container-color: ${dt[i.category]||"var(--secondary-background-color)"};
                                  --ha-assist-chip-label-text-color: ${ht[i.category]||"var(--primary-text-color)"};
                                "
                              ></ha-assist-chip>
                            </td>
                            <td>
                              <lcards-sound-source-selector
                                .hass=${this.hass}
                                .value=${n}
                                .audioAssets=${this._audioAssets}
                                .schemeLabel=${window.lcards?.core?.soundManager?.isCustomScheme(a)?"(Not set in this scheme: silent)":"(Use scheme default)"}
                                ?disabled=${!t||!this._canEditGlobal()}
                                @value-changed=${d=>this._setOverride(i.key,d.detail.value)}
                              ></lcards-sound-source-selector>
                            </td>
                            <td>
                              ${n!=="__mute__"?o`
                                <ha-icon-button
                                  .label=${"Preview"}
                                  @click=${()=>n==="__scheme__"?this._previewEvent(i.key):this._previewAsset(n)}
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
              `:""}
            </lcards-form-section>
        </lcards-form-section>

          </div><!-- /nested-sections -->
        </lcards-form-section><!-- /global-settings-group -->

        <!-- ── SCOPED OVERRIDES (User / Device level) ── -->
        ${this._renderScopedSection()}

        <!-- ── HELPER STATUS ── -->
        <lcards-form-section
          header="Sound Helpers Status"
          icon="mdi:cog"
          ?expanded=${false}
          ?outlined=${true}>
          <table class="helper-status-table">
            <thead>
              <tr>
                <th>Helper</th>
                <th>Entity ID</th>
                <th style="width:100px">Status</th>
                <th style="width:80px"></th>
              </tr>
            </thead>
            <tbody>
              ${this._helpers.map(i=>o`
                <tr>
                  <td>
                    <ha-icon icon="${i.icon||"mdi:cog"}" style="color: var(--primary-color);"></ha-icon>
                    <span class="helper-name">${i.name}</span>
                  </td>
                  <td><span class="entity-id">${i.entity_id}</span></td>
                  <td>
                    <ha-assist-chip
                      .label=${i.exists?"Exists":"Missing"}
                      style="
                        --ha-assist-chip-filled-container-color: ${i.exists?"var(--success-color)":"var(--error-color)"};
                        --ha-assist-chip-label-text-color: white;
                      "
                    >
                      <ha-icon icon="${i.exists?"mdi:check-circle":"mdi:alert-circle"}" slot="icon"></ha-icon>
                    </ha-assist-chip>
                  </td>
                  <td>
                    ${i.exists?"":o`
                      <ha-button @click=${()=>this._createHelper(i.key)}>
                        <ha-icon slot="start" icon="mdi:plus"></ha-icon>
                        Create
                      </ha-button>
                    `}
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </lcards-form-section>

      </div></div>
    `}_renderScopedSection(){if(!(window.lcards?.core?.scopedSettingsService&&window.lcards?.core?.integrationService?.capabilities?.has("scoped_storage")))return o`
        <lcards-form-section
          header="Per-User / Per-Device Overrides"
          icon="mdi:account-cog"
          ?expanded=${false}
          ?outlined=${true}>
          <lcards-message
            type="info"
            message="Needs the LCARdS integration, which stores these overrides per user and per device."
          ></lcards-message>
        </lcards-form-section>
      `;const a=this._scopeTab,r=this._isAdmin(),s=this._masterEnabled(),i=this._schemeNames;!this._scopedValues&&!this._scopedLoading&&this._loadScopedValues(),this._scopedOverrides===null&&!this._scopedOverridesLoading&&this._loadScopedOverrides();const n=a==="user"?this._adminScopeUserId:this._adminScopeDeviceId,l=r&&!!n,d=this._scopedValues,u=b(m=>l?this._adminTargetBasic?.[m]??null:d?.[m]?.[a]??null,"basicVal"),f=b(m=>u(m)!==null&&u(m)!==void 0,"basicHasOverride"),h=b((m,y)=>{l?this._setScopedValueAdmin(m,y,a):this._setScopedValue(m,y,a)},"setBasic"),g=b(m=>{l?this._setScopedValueAdmin(m,null,a):this._clearScopedValue(m,a)},"clearBasic"),v=b(m=>{const y=this._scopedOverrides?.[m];return y===null?"__mute__":y===void 0||!(m in(this._scopedOverrides??{}))?"__scheme__":y},"scopedOverrideValueFor"),_=Object.keys(this._scopedOverrides??{}).length>0;return o`
      <lcards-form-section
        header="Per-User / Per-Device Overrides"
        icon="mdi:account-cog"
        description="Override sound settings for a specific user or device, without changing the global defaults."
        ?expanded=${false}
        ?outlined=${true}>

        <!-- ── SCOPE SELECTOR (tabs + admin subject + context banner) ── -->
        <lcards-scope-selector
          .hass=${this.hass}
          .showGlobal=${false}
          @scope-changed=${this._onScopeChanged}
        ></lcards-scope-selector>

        <!-- ── LOADING / SETTINGS BODY ── -->
        ${this._scopedLoading&&!l||this._scopedOverridesLoading?o`
          <div class="scoped-loading">
            <ha-spinner size="small"></ha-spinner>
            Loading…
          </div>
        `:o`

          <!-- ╴╴╴ BASIC SETTINGS ╴╴╴ -->
          <!-- Master Enabled (user and device scope) -->
          <div class="scoped-row">
            <div class="scoped-label">
              <span>Sound Effects Enabled</span>
              ${ee(f(A)?a:"global",l)}
            </div>
            <div class="scoped-control">
              <ha-selector
                .hass=${this.hass}
                .selector=${{boolean:{}}}
                .value=${u(A)!==null?u(A)===true||u(A)==="on":s}
                @value-changed=${m=>{m.stopPropagation(),h(A,m.detail.value)}}
              ></ha-selector>
              ${f(A)?o`
                <ha-icon-button
                  .label=${"Clear override"}
                  @click=${()=>g(A)}
                ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>
              `:""}
            </div>
          </div>

          <!-- Volume -->
          <div class="scoped-row">
            <div class="scoped-label">
              <span>Volume</span>
              ${ee(f(C)?a:"global",l)}
            </div>
            <div class="scoped-control">
              <ha-selector
                .hass=${this.hass}
                .selector=${{number:{min:0,max:1,step:.05,mode:"slider"}}}
                .value=${u(C)!==null?parseFloat(u(C)):parseFloat(d?.[C]?.resolved??.5)}
                @value-changed=${m=>h(C,m.detail.value)}
              ></ha-selector>
              ${f(C)?o`
                <ha-icon-button
                  .label=${"Clear override"}
                  @click=${()=>g(C)}
                ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>
              `:""}
            </div>
          </div>

          <!-- Scheme -->
          <div class="scoped-row">
            <div class="scoped-label">
              <span>Sound Scheme</span>
              ${ee(f(E)?a:"global",l)}
            </div>
            <div class="scoped-control">
              <ha-selector
                .hass=${this.hass}
                .selector=${{select:{options:i.map(m=>({value:m,label:m==="none"?"None (silent)":m})),mode:"dropdown"}}}
                .value=${u(E)??d?.[E]?.resolved??"none"}
                ?disabled=${!s}
                @value-changed=${m=>h(E,m.detail.value)}
              ></ha-selector>
              ${f(E)?o`
                <ha-icon-button
                  .label=${"Clear override"}
                  @click=${()=>g(E)}
                ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>
              `:""}
            </div>
          </div>

          <!-- ╴╴╴ PER-EVENT OVERRIDES ╴╴╴ -->
          <div class="scoped-overrides-header">
            <ha-icon icon="mdi:tune"></ha-icon>
            <span>Per-Event Overrides
              <span class="hint">&nbsp;·&nbsp;override individual events at the ${a} level</span>
            </span>
            ${_?o`
              <ha-button
                class="clear-all-btn"
                @click=${()=>this._clearAllScopedOverrides(a)}
              >
                <ha-icon slot="start" icon="mdi:close-circle-outline"></ha-icon>
                Clear All
              </ha-button>
            `:""}
          </div>

          ${this._eventTypes.length===0?o`
            <div class="scoped-loading">No event types loaded yet.</div>
          `:o`
            <div class="overrides-table-wrapper">
              <table class="overrides-table scoped-overrides-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Category</th>
                    <th>Override</th>
                    <th style="width:60px;"></th>
                  </tr>
                </thead>
                <tbody>
                  ${this._eventTypes.filter(m=>this._eventApplies(m)).map(m=>{const y=v(m.key);return o`
                      <tr class="${y!=="__scheme__"?"has-override":""}">
                        <td class="event-label">${m.label}</td>
                        <td>
                          <ha-assist-chip
                            .filled=${true}
                            .label=${ct[m.category]||m.category}
                            style="
                              --ha-assist-chip-filled-container-color: ${dt[m.category]??"transparent"};
                              --ha-assist-chip-label-text-color: ${ht[m.category]??"inherit"};
                            "
                          ></ha-assist-chip>
                        </td>
                        <td>
                          <lcards-sound-source-selector
                            .hass=${this.hass}
                            .value=${y}
                            .audioAssets=${this._audioAssets}
                            .schemeLabel=${"Use scheme default"}
                            ?disabled=${!s}
                            @value-changed=${St=>this._setScopedOverride(m.key,St.detail.value,a)}
                          ></lcards-sound-source-selector>
                        </td>
                        <td>
                          ${y!=="__mute__"?o`
                            <ha-icon-button
                              .label=${"Preview"}
                              @click=${()=>y==="__scheme__"?this._previewEvent(m.key):this._previewAsset(y)}
                              ?disabled=${!s}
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
          `}

        `}
      </lcards-form-section>
    `}};b(ae,"LCARdSSoundConfigTab"),$(ae,"properties",{hass:{type:Object},_helpers:{type:Array,state:true},_audioAssets:{type:Array,state:true},_overrides:{type:Object,state:true},_schemeNames:{type:Array,state:true},_eventTypes:{type:Array,state:true},_creatingHelpers:{type:Boolean,state:true},_scopeTab:{type:String,state:true},_scopedValues:{type:Object,state:true},_scopedLoading:{type:Boolean,state:true},_scopedOverrides:{type:Object,state:true},_scopedOverridesLoading:{type:Boolean,state:true},_adminScopeUserId:{type:String,state:true},_adminScopeDeviceId:{type:String,state:true},_adminTargetBasic:{type:Object,state:true},_savingScheme:{type:Boolean,state:true},_newSchemeName:{type:String,state:true},_saveSchemeError:{type:String,state:true},_overridesError:{type:String,state:true},_overridesDirty:{type:Boolean,state:true}}),$(ae,"styles",[N,T`
    :host {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }



    .banner ha-button {
      margin-left: auto;
    }
    .save-scheme-banner {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
    }
    .save-scheme-header {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .save-scheme-header ha-icon {
      flex-shrink: 0;
    }
    .error-text {
      color: var(--error-color, #db4437);
      font-size: 0.85em;
    }
    .confirm-actions {
      display: flex;
      gap: 8px;
      margin-left: auto;
    }

    /* Dim sections or individual rows when sound is globally disabled */
    .dimmed {
      opacity: 0.5;
      pointer-events: none;
    }

    .control-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
    }
    .control-row:last-child { border-bottom: none; }
    .control-row > ha-selector { flex: 1; min-width: 0; }

    .scheme-row {
      flex: 1;
      display: flex;
      align-items: center;
      gap: var(--ha-space-2);
      min-width: 280px;
    }
    .scheme-row ha-selector {
      flex: 1;
    }

    .empty-hint {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--secondary-text-color);
      font-size: 0.85em;
      padding: 8px 0;
    }

    /* Overrides table */
    .overrides-table-wrapper {
      overflow-x: auto;
      max-height: 400px;
      overflow-y: auto;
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
      z-index: 1;
      /* Use a fully-opaque surface colour so content doesn't bleed through when scrolling.
         Cascade through the most-specific HA surface tokens to the primary BG fallback. */
      background: var(--ha-card-background, var(--card-background-color, var(--primary-background-color, #1c1c1c)));
    }
    .overrides-table td {
      padding: 4px 8px;
      vertical-align: middle;
      border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 40%, transparent);
    }
    .overrides-table tr.has-override td {
      background: color-mix(in srgb, var(--primary-color) 8%, transparent);
    }
    .event-label {
      white-space: nowrap;
    }
    .overrides-action-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding: 8px 4px;
      margin-top: 4px;
    }
    .overrides-action-row.dirty {
      background: color-mix(in srgb, var(--warning-color, #ff9800) 10%, transparent);
      border-radius: var(--ha-border-radius-md);
      padding: 8px 12px;
    }
    .dirty-indicator {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.9em;
      font-weight: var(--ha-font-weight-medium);
      color: var(--warning-color, #ff9800);
    }
    .reset-overrides-btn,
    .save-scheme-btn {
      flex-shrink: 0;
    }

    /* Helper status table */
    .helper-status-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85em;
    }
    .helper-status-table th {
      text-align: left;
      padding: 6px 8px;
      color: var(--secondary-text-color);
      border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
    }
    .helper-status-table td {
      padding: 6px 8px;
      vertical-align: middle;
      border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 40%, transparent);
    }
    .helper-status-table tr:last-child td { border-bottom: none; }
    .helper-name {
      margin-left: 6px;
      vertical-align: middle;
    }
    .entity-id {
      font-family: monospace;
      font-size: 0.85em;
      color: var(--secondary-text-color);
    }

    /* ── Scoped Overrides section ─────────────────────────────────────── */

    .scope-tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
    }

    .scoped-loading {
      padding: 8px;
      color: var(--secondary-text-color);
      font-size: 0.85rem;
    }

    .scoped-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 6px 0;
      border-bottom: var(--ha-border-width-sm) solid var(--divider-color, rgba(255,255,255,0.06));
    }
    .scoped-row:last-child { border-bottom: none; }

    .scoped-label {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 180px;
      font-size: 0.9rem;
      color: var(--primary-text-color);
    }

    .scoped-control {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .scoped-control ha-selector { flex: 1; }

    /* ── Admin Selector ── */
    .nested-sections {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .admin-selector-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      margin: 4px 0;
      background: color-mix(in srgb, var(--warning-color, #ff9800) 10%, transparent);
      border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--warning-color, #ff9800) 30%, transparent);
      border-radius: var(--ha-border-radius-md);
    }
    .admin-selector-label {
      font-size: 0.85rem;
      color: var(--secondary-text-color);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .admin-selector-input {
      flex: 1;
      min-width: 0;
    }

    /* ── Scope Context Banner ── */
    .scope-context-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 12px;
      border-radius: 6px;
      font-size: 0.85rem;
      margin: 4px 0 8px;
    }
    .scope-context-banner.own {
      background: color-mix(in srgb, var(--info-color, #03a9f4) 10%, transparent);
      border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--info-color, #03a9f4) 25%, transparent);
      color: var(--primary-text-color);
    }
    .scope-context-banner.own ha-icon {
      color: var(--info-color, #03a9f4);
      --mdc-icon-size: 18px;
    }
    .scope-context-banner.admin {
      background: color-mix(in srgb, var(--warning-color, #ff9800) 12%, transparent);
      border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--warning-color, #ff9800) 35%, transparent);
      color: var(--primary-text-color);
    }
    .scope-context-banner.admin ha-icon {
      color: var(--warning-color, #ff9800);
      --mdc-icon-size: 18px;
    }

    /* ── Per-Event Overrides Sub-header ── */
    .scoped-overrides-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 0 6px;
      margin-top: 8px;
      border-top: var(--ha-border-width-sm) solid var(--divider-color, rgba(255,255,255,0.08));
      font-size: 0.9rem;
      font-weight: var(--ha-font-weight-medium);
      color: var(--primary-text-color);
    }
    .scoped-overrides-header ha-icon {
      color: var(--primary-color);
      --mdc-icon-size: 18px;
    }
    .scoped-overrides-header .hint {
      font-weight: var(--ha-font-weight-normal);
      font-size: 0.82rem;
      color: var(--secondary-text-color);
    }
    .scoped-overrides-header .clear-all-btn {
      margin-left: auto;
    }

    /* Scoped overrides table inherits .overrides-table but can add specifics */
    .scoped-overrides-table {
      font-size: 0.88rem;
    }
  `]);let Ue=ae;customElements.get("lcards-sound-config-tab")||customElements.define("lcards-sound-config-tab",Ue);const wt=Object.freeze([".ttf",".otf",".woff",".woff2"]),ia=10*1024*1024,pt=16,ut=8,V="lcards_user_",oa=/^lcards_user_[a-z0-9_]{1,40}$/,na=/^[A-Za-z0-9][A-Za-z0-9 -]{0,39}$/,la=Object.freeze(new Set(["serif","sans-serif","monospace","cursive","fantasy","system-ui","ui-serif","ui-sans-serif","ui-monospace","ui-rounded","emoji","math","fangsong","inherit","initial","unset","revert","revert-layer","default"])),Be=Object.freeze({size_adjust:["size-adjust",50,200],ascent:["ascent-override",0,150],descent:["descent-override",0,150],line_gap:["line-gap-override",0,150]});function je(p){if(typeof p!="string")return null;const e=(p.split(/[\\/]/).pop()??"").trim().replace(/[^A-Za-z0-9 ._-]/g,"").replace(/^[. ]+/,"");return!e||e.length>100||!wt.some(t=>e.toLowerCase().endsWith(t))?null:e}b(je,"safeFileName");const ca=b(p=>typeof p=="string"&&je(p)===p,"isBareFileName");function da(p,e=[]){const t=new Set(e),a=String(p).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40).replace(/^_+|_+$/g,"")||"font";let r=`${V}${a}`;for(let s=2;t.has(r);s++){const i=`_${s}`;r=`${V}${a.slice(0,40-i.length)}${i}`}return r}b(da,"slugKey");function ha(p){const e=new Set(Object.keys(p).map(t=>t.toLowerCase()));for(const t of Object.values(p))t.status==="shipped"&&t.displayName&&e.add(t.displayName.toLowerCase());return e}b(ha,"reservedFamilyNames");function mt(p,e,t,a){if(typeof p!="number"||!Number.isFinite(p))throw new Error(`${a} must be a number`);if(p<e||p>t)throw new Error(`${a} must be from ${e} to ${t}`);return p}b(mt,"number");function pa(p,e){if(!p||typeof p!="object"||Array.isArray(p))throw new Error("fonts must be a map of font keys");const t=new Set(Object.entries(e).filter(([,n])=>n.status==="byof").map(([n])=>n)),a=ha(e),r=new Map,s=new Map,i={};for(const[n,l]of Object.entries(p)){if(!(t.has(n)||oa.test(n)))throw new Error(`${n}: not a bring-your-own font key or a lcards_user_ key`);if(!l||typeof l!="object"||Array.isArray(l))throw new Error(`${n}: must be a map`);const d={aliases:[],faces:[]};if(n.startsWith(V)){const _=typeof l.name=="string"?l.name.trim():"";if(!_||_.length>60)throw new Error(`${n}: needs a name of 1 to 60 characters`);d.name=_}const u=l.aliases??[];if(!Array.isArray(u)||u.length>ut)throw new Error(`${n}: at most ${ut} other names`);for(const _ of u){if(typeof _!="string"||!na.test(_.trim()))throw new Error(`${n}: "${_}": other names use 1 to 40 letters, digits, spaces and hyphens`);const m=_.trim(),y=m.toLowerCase();if(y.startsWith("lcards_"))throw new Error(`${n}: "${m}": other names can't start with lcards_`);if(la.has(y))throw new Error(`${n}: "${m}" is a CSS keyword`);if(a.has(y))throw new Error(`${n}: "${m}" is a font LCARdS includes`);if(r.has(y))throw new Error(`${n}: "${m}" is already used by ${r.get(y)}`);r.set(y,n),d.aliases.push(m)}const f=l.faces??[];if(!Array.isArray(f)||f.length>pt)throw new Error(`${n}: at most ${pt} files`);const h=new Set;for(const _ of f){if(!_||typeof _!="object"||!ca(_.file))throw new Error(`${n}: a file must be a font file name in the fonts folder`);const m=Math.trunc(mt(_.weight??400,1,1e3,`${n}: weight`)),y=_.style??"normal";if(y!=="normal"&&y!=="italic")throw new Error(`${n}: style must be normal or italic`);if(h.has(`${m} ${y}`))throw new Error(`${n}: two files for weight ${m} ${y}`);h.add(`${m} ${y}`),d.faces.push({file:_.file,weight:m,style:y})}const g=l.metrics??{};if(!g||typeof g!="object"||Array.isArray(g))throw new Error(`${n}: metrics must be a map`);const v={};for(const[_,m]of Object.entries(g)){if(!(_ in Be))throw new Error(`${n}: unknown metric ${_}`);if(m==null)continue;const[,y,ie]=Be[_];v[_]=mt(m,y,ie,`${n}: ${_}`)}if(Object.keys(v).length&&(d.metrics=v),n.startsWith(V)){const _=l.stands_in_for??[];if(!Array.isArray(_))throw new Error(`${n}: stands_in_for must be a list of bring-your-own font keys`);const m=[];for(const y of _){if(!t.has(y))throw new Error(`${n}: ${y} is not a bring-your-own font`);if(s.has(y))throw new Error(`${n}: ${y} already uses ${s.get(y)}`);s.set(y,n),m.push(y)}m.length&&(d.stands_in_for=m)}i[n]=d}for(const[n,l]of s)if(i[n]?.faces?.length)throw new Error(`${l}: ${n} has files of its own; remove them first`);return i}b(pa,"checkFonts");function ua(p){const e={};for(const[t,a]of Object.entries(p?.fonts??{}))for(const r of a.faces??[])e[r.file]??=[],e[r.file].includes(t)||e[r.file].push(t);return e}b(ua,"filesUsed");const ma=[[400,"normal"],[700,"normal"],[400,"italic"],[700,"italic"],[300,"normal"],[500,"normal"],[600,"normal"],[800,"normal"],[900,"normal"],[100,"normal"],[200,"normal"]];function gt(p,e){const t=new Set(p.map(r=>`${r.weight} ${r.style}`));if(!t.has(`${e.weight} ${e.style}`))return[...p,e];const a=ma.find(([r,s])=>!t.has(`${r} ${s}`));return a?[...p,{...e,weight:a[0],style:a[1]}]:p}b(gt,"placeFace");const ga={Antonio:{displayName:"Antonio",status:"shipped",files:["antonio-variablefont_wght-webfont.woff2","antonio-variablefont_wght-webfont.woff","antonio-variablefont_wght.ttf"],author:"The Antonio Project Authors",licence:"OFL-1.1",licence_file:"LICENSES/OFL-Antonio.txt",source:"https://github.com/googlefonts/antonioFont"},lcards_jeffries:{displayName:"Jeffries",status:"byof",fallback:"Antonio"},lcards_microgramma:{displayName:"Microgramma",status:"byof",fallback:"Antonio"},lcards_tungsten:{displayName:"Tungsten",status:"byof",fallback:"Antonio"},lcards_microgramma_regular:{displayName:"Microgramma Regular",status:"byof",fallback:"Antonio"},lcards_context_ultra_condensed:{displayName:"Context Ultra Condensed",status:"byof",fallback:"Antonio"},lcards_crillee:{displayName:"Crillee",status:"byof",fallback:"Antonio"},lcards_eurostile:{displayName:"Eurostile",status:"byof",fallback:"Antonio"},lcards_eurostile_oblique:{displayName:"Eurostile Oblique",status:"byof",fallback:"Antonio"},lcards_federation:{displayName:"Federation",status:"byof",fallback:"Antonio"},lcards_galaxy:{displayName:"Galaxy",status:"byof",fallback:"Antonio"},lcards_handel_gothic:{displayName:"Handel Gothic",status:"byof",fallback:"Antonio"},lcards_millenium_extended_bold:{displayName:"Millennium Extended Bold",status:"byof",fallback:"Antonio"},lcards_sonic:{displayName:"Sonic",status:"byof",fallback:"Antonio"},lcards_sqaure_721:{displayName:"Square 721",status:"byof",fallback:"Antonio"},lcards_stellar:{displayName:"Stellar",status:"byof",fallback:"Antonio"},lcards_swiss_911:{displayName:"Swiss 911",status:"byof",fallback:"Antonio"},lcards_trekarrowcaps:{displayName:"Trek Arrow Caps",status:"shipped",files:["trekarrowcaps.otf"],author:"Neale Davidson (Pixel Sagas)",licence:"OFL-1.1",licence_file:"LICENSES/OFL-PixelSagas.txt",source:"https://www.pixelsagas.com/?download=trek-arrowcaps",credit:"Shared in his memory",readme_file:"LICENSES/PixelSagas-README.txt"},lcards_bajoran_ancient:{displayName:"Bajoran Ancient",status:"shipped",files:["startrek_bajoran_ancient_i_canon_based.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_bajoran_ideogram:{displayName:"Bajoran Ideogram",status:"shipped",files:["st_bajoran_ideogram_regular.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_binar:{displayName:"Binar",status:"shipped",files:["st_binar_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_borg:{displayName:"Borg",status:"shipped",files:["borg_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_cardassian:{displayName:"Cardassian",status:"shipped",files:["startrek_cardassian_k_canon_based.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_changeling:{displayName:"Changeling",status:"byof",fallback:"Antonio"},lcards_dominion:{displayName:"Dominion",status:"shipped",files:["st_dominion_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_fabrini:{displayName:"Fabrini",status:"byof",fallback:"Antonio"},lcards_ferengi_left:{displayName:"Ferengi (Left)",status:"shipped",files:["startrek_ferengi_l_engi_1l.ttf"],author:null,licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_ferengi_right:{displayName:"Ferengi (Right)",status:"shipped",files:["startrek_ferengi_r_engi_1r.ttf"],author:null,licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_klingon:{displayName:"Klingon",status:"byof",fallback:"Antonio"},lcards_romulan:{displayName:"Romulan",status:"byof",fallback:"Antonio"},lcards_tellarite:{displayName:"Tellarite",status:"shipped",files:["tellarite.otf"],author:"Neale Davidson (Pixel Sagas)",licence:"OFL-1.1",licence_file:"LICENSES/OFL-PixelSagas.txt",source:"https://www.pixelsagas.com/?download=tellarite",credit:"Shared in his memory",readme_file:"LICENSES/PixelSagas-README.txt"},lcards_tholian:{displayName:"Tholian",status:"byof",fallback:"Antonio"},lcards_trill:{displayName:"Trill",status:"shipped",files:["trill_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_vulcan:{displayName:"Vulcan",status:"shipped",files:["modern_vulcan.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_michroma:{displayName:"Michroma",status:"shipped",files:["michroma-regular.woff2","michroma-regular.ttf"],author:"The Michroma Project Authors",licence:"OFL-1.1",licence_file:"LICENSES/OFL-Michroma.txt",source:"https://github.com/googlefonts/michroma-font"}},va={fonts:ga},k=va.fonts,le="/config/www/lcards/fonts/",vt="TRANSPORTER ROOM 3 · NCC-1701-D · 0123456789 · Warp core status",ce={key:"lcards_tungsten",alias:"Tungsten",metrics:{size_adjust:120,ascent:96,descent:12.5}},fa={"OFL-1.1":"SIL Open Font License",charityware:"Charityware (notice in the font)"},ba={antonio:"A dashboard resource loads Antonio from Google Fonts. LCARdS provides Antonio now, so you can remove that resource.",tungsten:"A dashboard resource loads tungsten.css. Once Tungsten is added here you can remove it; the old files can stay."},_a=[100,200,300,400,500,600,700,800,900],ya={100:"Thin",200:"Extra light",300:"Light",400:"Regular",500:"Medium",600:"Semi bold",700:"Bold",800:"Extra bold",900:"Black"},ft={size_adjust:["Size","Scales the font, so it matches Antonio at the same font size"],ascent:["Ascent","Space above the baseline, as a share of the font size"],descent:["Descent","Space below the baseline, as a share of the font size"],line_gap:["Line gap","Extra space between lines"]},Ie={not_a_font:"isn't a font file",collection:"is a font collection (.ttc), which isn't supported: add the single font files",too_large:"is larger than 10 MB",invalid_file:"needs to be a .ttf, .otf, .woff or .woff2 file",not_admin:"can only be added by an administrator"},wa=b(p=>p>=1024*1024?`${(p/(1024*1024)).toFixed(1)} MB`:`${Math.max(1,Math.round(p/1024))} KB`,"size"),re=class re2 extends L{constructor(){super(),this.hass=void 0,this._files=[],this._fonts={},this._loaded=false,this._error="",this._uploads=[],this._sample=vt,this._handMade=[],this._dragging=false,this._pickFor=null,this._saveTimer=void 0,this._onFontsChanged=()=>{this._saving||this._load()},this._saving=false}connectedCallback(){super.connectedCallback(),window.addEventListener("lcards-fonts-changed",this._onFontsChanged),this._load()}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("lcards-fonts-changed",this._onFontsChanged),clearTimeout(this._saveTimer)}get _admin(){return this.hass?.user?.is_admin===true}async _load(){if(this.hass?.callWS){try{if(this._admin){const e=await this.hass.callWS({type:"lcards/fonts/scan"});this._files=e.files??[],this._fonts=e.record?.fonts??{},this._findHandMadeResources()}else{const e=await this.hass.callWS({type:"lcards/fonts/get"});this._files=Object.entries(e.files??{}).map(([t,a])=>({file:t,...a})),this._fonts=e.record?.fonts??{}}this._error=""}catch(e){c.warn("[FontsTab] Could not read the fonts:",e),this._error=/unknown_command|not found/i.test(String(e?.code??e?.message))?"The LCARdS integration on this Home Assistant has no font manager yet: update it and restart Home Assistant.":`Could not read the fonts: ${e?.message??e}`}this._loaded=true}}async _findHandMadeResources(){try{const e=await this.hass.callWS({type:"lovelace/resources"});this._handMade=(e??[]).flatMap(t=>{const a=String(t?.url??"");return/fonts\.googleapis\.com\/css2?\?[^ ]*family=Antonio/i.test(a)?[{kind:"antonio",url:a}]:/tungsten\.css(\?|$)/i.test(a)?[{kind:"tungsten",url:a}]:[]})}catch(e){c.debug("[FontsTab] Dashboard resources not listed:",e)}}async _save(e){clearTimeout(this._saveTimer);try{pa(e,k)}catch(t){return this._error=t.message,false}this._saving=true;try{const t=await this.hass.callWS({type:"lcards/fonts/save",fonts:e});return this._fonts=t.record?.fonts??e,this._error="",this._files=this._files.map(a=>({...a,used_by:ua({fonts:this._fonts})[a.file]??[]})),true}catch(t){return this._error=`Not saved: ${t?.message??t}`,false}finally{this._saving=false}}_change(e,t,{later:a=false}={}){const r={...this._fonts};t===null?delete r[e]:r[e]=Object.assign({aliases:[],faces:[]},r[e],t),this._fonts=r,clearTimeout(this._saveTimer),a?this._saveTimer=setTimeout(()=>this._save(this._fonts),700):this._save(r)}_pickFiles(e){this._pickFor=e;const t=this.renderRoot.querySelector("#file-input");t&&(t.value="",t.click())}_onPicked(e){const a=[...e.target.files??[]],r=this._pickFor??(s=>this._upload(s));this._pickFor=null,a.length&&r(a)}_onDrop(e){e.preventDefault(),this._dragging=false;const t=[...e.dataTransfer?.files??[]];t.length&&this._admin&&this._upload(t)}async _upload(e,{assign:t=true}={}){const a=[];for(const r of e){const s=je(r.name),i={name:r.name,state:"uploading",message:""};this._uploads=[...this._uploads.filter(d=>d.name!==r.name),i];const n=b(d=>{i.state="error",i.message=d,this._uploads=[...this._uploads]},"fail");if(!s){n(`${r.name} ${Ie.invalid_file}`);continue}if(r.size>ia){n(`${r.name} ${Ie.too_large}`);continue}let l=await this._post(r,s,false);if(l.status===409){const d=this._files.find(f=>f.file===s)?.used_by??[];if(!await rt({title:`Replace ${s}?`,message:d.length?`${s} is already in the fonts folder and is used by ${d.map(f=>this._fontName(f)).join(", ")}. Cards using it change to the new file.`:`${s} is already in the fonts folder.`,confirmText:"Replace",startEl:this})){this._uploads=this._uploads.filter(f=>f!==i);continue}l=await this._post(r,s,true)}if(l.status!==200){n(`${s} ${Ie[l.body?.code]??`could not be added (${l.body?.message??l.status})`}`);continue}i.state="done",i.message=`${s} added${l.body?.family?` (${l.body.family}${l.body.subfamily?` ${l.body.subfamily}`:""})`:""}`,this._uploads=[...this._uploads],a.push(l.body)}if(await this._load(),t&&a.length){const r=await this._autoAssign(a);for(const s of this._uploads){const i=a.find(n=>n.file===je(s.name));s.state==="done"&&i&&r[i.file]&&(s.message=`${i.file} ${r[i.file]}`)}this._uploads=[...this._uploads]}return a}async _post(e,t,a){const r=new FormData;r.append("file",e,t);try{const s=await this.hass.fetchWithAuth(`/api/lcards/fonts/upload${a?"?overwrite=1":""}`,{method:"POST",body:r});return{status:s.status,body:await s.json().catch(()=>null)}}catch(s){return{status:0,body:{message:String(s?.message??s)}}}}async _deleteFile(e){const t=e.used_by??[],a=this._usedBy(e);if(await z({title:`Delete ${e.file}?`,message:a?`Used by ${a}: it shows Antonio until you give it another file. The file is deleted from ${le}.`:`The file is deleted from ${le}.`})){try{await this.hass.callWS({type:"lcards/fonts/delete",file:e.file,force:t.length>0})}catch(s){this._error=`Not deleted: ${s?.message??s}`}await this._load()}}_fontName(e){return this._fonts[e]?.name||k[e]?.displayName||e}_usedBy(e){const t=(e.used_by??[]).map(r=>this._fontName(r)),a=e.file.replace(/\.(woff2?|otf|ttf)$/i,"");return k[a]?.status==="byof"&&!(this._fonts[a]?.faces??[]).length&&t.push(`${this._fontName(a)} (named after it)`),t.join(", ")}_present(e){return this._files.some(t=>t.file===e)}_faceFor(e){const t=e?.weight&&e.weight>=1&&e.weight<=1e3&&Math.round(e.weight/100)*100||400;return{file:e?.file??"",weight:t,style:e?.style==="italic"?"italic":"normal"}}_ownFile(e){if(k[e]?.status==="byof")return["woff2","otf","ttf"].map(t=>`${e}.${t}`).find(t=>this._present(t))}_familyOf(e){return this._files.find(t=>t.file===e)?.family??void 0}_yourFontKeys(){const e=new Set(Object.keys(this._fonts).filter(t=>{const a=this._fonts[t];return t.startsWith(V)||(a.faces??[]).length||(a.aliases??[]).length||Object.keys(a.metrics??{}).length}));for(const[t,a]of Object.entries(k))a.status==="byof"&&this._ownFile(t)&&e.add(t);return[...e].sort((t,a)=>this._fontName(t).localeCompare(this._fontName(a)))}async _autoAssign(e){const t={...this._fonts},a={};let r=false;for(const s of e){const i=s.file.replace(/\.(woff2?|otf|ttf)$/i,"");if(k[i]?.status==="byof"){a[s.file]=`is ${k[i].displayName} (a bring-your-own font, by its file name)`;continue}const n=Object.keys(t).filter(g=>(t[g].faces??[]).some(v=>v.file===s.file));if(n.length){a[s.file]=`replaced the file of ${n.map(g=>De(t,g)).join(", ")}`;continue}const l=(s.family||i.replace(/[-_ ]?(regular|bold|italic|medium|light|black|thin|semibold|extrabold|oblique)$/i,"").replace(/[-_]+/g," ")).trim().slice(0,60)||i.slice(0,60),d=l.toLowerCase(),u=this._faceFor(s),f=`${u.weight} ${u.style}`;let h=Object.keys(t).find(g=>((t[g].name??"").toLowerCase()===d||(t[g].faces??[]).some(v=>(this._familyOf(v.file)??"").toLowerCase()===d))&&!(t[g].faces??[]).some(v=>`${v.weight} ${v.style}`===f));if(h)t[h]={...t[h],faces:[...t[h].faces??[],u]},a[s.file]=`added to your font ${De(t,h)}`;else{const g=new Set(Object.keys(t).map(_=>De(t,_).toLowerCase()));let v=l;for(let _=2;g.has(v.toLowerCase());_++)v=`${l.slice(0,54)} (${_})`;h=da(v,Object.keys(t)),t[h]={name:v,aliases:[],faces:[u]},a[s.file]=`added as your font ${v} (${h})`}r=true}return r&&!await this._save(t)?{}:a}_standIn(e){return Object.keys(this._fonts).find(t=>(this._fonts[t].stands_in_for??[]).includes(e))}_setStandsIn(e,t){this._change(e,{stands_in_for:[...new Set(t)]})}async _addTungsten(){this._pickFiles(async e=>{const t=await this._upload(e,{assign:false});if(!t.length)return;const a=this._fonts[ce.key]??{aliases:[],faces:[]},r=$a([...a.faces.filter(i=>!t.some(n=>n.file===i.file)),...t.map(i=>({file:i.file,weight:/bold/i.test(`${i.subfamily??""} ${i.file}`)?700:400,style:"normal"}))]),s=a.aliases.some(i=>i.toLowerCase()==="tungsten")?a.aliases:[...a.aliases,ce.alias];await this._save({...this._fonts,[ce.key]:{...a,aliases:s,faces:r,metrics:a.metrics??ce.metrics}})})}render(){if(!this._loaded)return o`<div class="studio-layout"><div class="scrollable-body"><ha-spinner size="small" aria-label="Loading fonts"></ha-spinner></div></div>`;const e=this._admin;return o`
            <div class="studio-layout"><div class="scrollable-body">
                <input id="file-input" type="file" multiple hidden accept=${wt.join(",")} @change=${this._onPicked}>
                ${e?w:o`<lcards-message type="info" message="Only an administrator can change fonts."></lcards-message>`}
                ${this._error?o`<lcards-message type="error" .message=${this._error}></lcards-message>`:w}
                ${this._renderHaLcars(e)}
                ${e?this._renderAdd():w}
                ${this._renderYourFonts(e)}
                ${this._renderByofChecklist(e)}
                ${this._renderIncluded()}
                ${this._renderFiles(e)}
            </div></div>
        `}_renderHaLcars(e){const t=Object.keys(this._fonts).find(r=>(this._fonts[r].aliases??[]).some(s=>s.toLowerCase()==="tungsten")),a=t&&(this._fonts[t].faces??[]).some(r=>this._present(r.file));return o`
            <lcards-form-section header="HA-LCARS theme fonts" icon="mdi:palette-outline"
                description="The HA-LCARS theme draws Home Assistant in Tungsten when it's there, else Antonio."
                ?expanded=${true} ?outlined=${true}>
                <div class="status-row">
                    <ha-icon icon="mdi:check-circle-outline" class="ok"></ha-icon>
                    <span><b>Antonio</b>: comes with LCARdS, on every page, without internet.</span>
                </div>
                <div class="status-row">
                    <ha-icon icon=${a?"mdi:check-circle-outline":"mdi:circle-outline"} class=${a?"ok":""}></ha-icon>
                    <span>${a?o`<b>Tungsten</b> (yours): the theme uses it on every page. Change it under ${this._fontName(t)} below.`:o`<b>Tungsten</b>: not added. LCARdS doesn't include it; add the Tungsten Medium and Bold files you have.`}</span>
                    ${e&&!a?o`<ha-button @click=${this._addTungsten}>Add Tungsten</ha-button>`:w}
                </div>
                ${this._handMade.map(r=>o`
                    <lcards-message type="info" .message=${ba[r.kind]}></lcards-message>
                `)}
                ${this._handMade.length?o`<div class="actions"><ha-button appearance="plain" href="/config/lovelace/resources">Open dashboard resources</ha-button></div>`:w}
            </lcards-form-section>
        `}_renderIncluded(){const e=Object.entries(k).filter(([,t])=>t.status==="shipped").sort(([t,a],[r,s])=>+(r==="Antonio")-+(t==="Antonio")||String(a.displayName).localeCompare(String(s.displayName)));return o`
            <lcards-form-section header="Included fonts" icon="mdi:format-font" secondary=${String(e.length)}
                description="The fonts that come with LCARdS. Pick them in the card editors, or copy the key into YAML."
                ?outlined=${true}>
                <div class="included" role="table" aria-label="Included fonts">
                    ${e.map(([t,a])=>o`
                        <div class="included-row" role="row">
                            <div class="included-name" role="cell">
                                <span>${a.displayName}${t==="Antonio"?" (default)":""}</span>
                                <span class="muted">${fa[a.licence]??a.licence??""}</span>
                            </div>
                            <div class="included-sample" role="cell" style="font-family: '${t}', monospace">${this._sample}</div>
                            <div class="included-key" role="cell">
                                <code>${t}</code>
                                <ha-button appearance="plain" size="s" @click=${()=>R(t)}>Copy</ha-button>
                            </div>
                        </div>`)}
                </div>
            </lcards-form-section>
        `}_renderAdd(){return o`
            <lcards-form-section header="Add fonts" icon="mdi:upload-outline"
                description="Add font files: each becomes a font you can pick in the card editors, named after the font in the file. Several weights of one font join it."
                ?expanded=${true} ?outlined=${true}>
                <div class="drop-zone ${this._dragging?"dragging":""}"
                    @dragover=${e=>{e.preventDefault(),this._dragging=true}}
                    @dragleave=${()=>{this._dragging=false}}
                    @drop=${this._onDrop}>
                    <ha-icon icon="mdi:tray-arrow-up"></ha-icon>
                    <span>Drop .ttf, .otf, .woff or .woff2 files here (up to 10 MB each), or</span>
                    <ha-button @click=${()=>this._pickFiles(e=>this._upload(e))}>Add font files</ha-button>
                </div>
                ${this._uploads.map(e=>o`
                    <div class="upload ${e.state}">
                        ${e.state==="uploading"?o`<ha-spinner size="small" aria-label="Uploading"></ha-spinner>`:o`<ha-icon icon=${e.state==="done"?"mdi:check":"mdi:alert-circle-outline"}></ha-icon>`}
                        <span>${e.state==="uploading"?`Adding ${e.name}`:e.message}</span>
                    </div>`)}
                <div class="hint">A .ttf or .otf also works in the voice skin and other Android apps; .woff and .woff2 work in browsers only.
                    The files go in <code>${le}</code>. <a href=${P(B.fonts)} target="_blank" rel="noopener noreferrer">Fonts docs</a></div>
            </lcards-form-section>
        `}_renderYourFonts(e){const t=this._yourFontKeys();return o`
            <lcards-form-section header="Your fonts" icon="mdi:folder-star-outline" secondary=${String(t.length)}
                description="Pick them in the card editors, or copy the key into YAML. A font can also stand in for a bring-your-own font."
                ?expanded=${true} ?outlined=${true}>
                <ha-selector class="sample"
                    .hass=${this.hass} .required=${false}
                    .label=${"Preview text"}
                    .selector=${{text:{}}}
                    .value=${this._sample}
                    @value-changed=${a=>{this._sample=a.detail.value||vt}}
                ></ha-selector>
                <div class="nested-sections">
                    ${t.length?t.map(a=>this._renderFontCard(a,e,t.length<=3)):o`<div class="empty-hint">No fonts of your own yet.${e?" Add a font file above.":""}</div>`}
                </div>
            </lcards-form-section>
        `}_renderFontCard(e,t,a){const r=this._fonts[e]??{faces:[]},s=k[e]?.status==="byof",i=r.faces??[],n=i.filter(m=>!this._present(m.file)).length,l=i.length-n,d=l?void 0:this._ownFile(e),u=!l&&!d,f=u?i.length?"File missing: shows Antonio":"No file yet: shows Antonio":d&&n?`File missing: uses ${d} instead`:n?`${n} file${n>1?"s":""} missing`:s?"Bring-your-own font":(r.stands_in_for??[]).length?`Your font, also ${(r.stands_in_for??[]).map(m=>this._fontName(m)).join(", ")}`:"Your font",h=e.startsWith(V),g=r.stands_in_for??[],v=this._yourFontKeys(),_=Object.keys(k).filter(m=>k[m].status==="byof"&&(g.includes(m)||!v.includes(m)&&!this._standIn(m))).map(m=>({value:m,label:String(k[m].displayName)})).sort((m,y)=>m.label.localeCompare(y.label));return o`
            <lcards-form-section data-key=${e} header=${this._fontName(e)} secondary=${f}
                icon=${u||n?"mdi:alert-outline":"mdi:check-circle-outline"}
                ?expanded=${a} ?outlined=${true}>
                <div class="preview" aria-label="Preview">
                    <div class="preview-line" style="font-family: '${e}', monospace"><span>${this._sample}</span></div>
                    <div class="preview-line antonio"><span>${this._sample}</span></div>
                    <div class="hint">Above: ${this._fontName(e)}. Below: Antonio at the same size, to compare. The shaded boxes show each line's height.</div>
                </div>
                <div class="key-row">
                    <span>YAML key <code>${e}</code></span>
                    <ha-button appearance="plain" size="s" @click=${()=>R(e)}>Copy</ha-button>
                </div>
                ${h&&(t||g.length)?o`
                    <ha-selector .hass=${this.hass} .required=${false}
                        .label=${"Stands in for"}
                        .helper=${"Fonts LCARdS no longer includes that this font draws too: cards using them show this font"}
                        .selector=${{select:{multiple:true,mode:"dropdown",options:_}}}
                        .value=${g}
                        ?disabled=${!t}
                        @value-changed=${m=>this._setStandsIn(e,Array.isArray(m.detail.value)?m.detail.value:[])}></ha-selector>`:w}
                ${e.startsWith(V)?o`
                    <ha-selector .hass=${this.hass} .required=${false}
                        .label=${"Name"}
                        .helper=${"Shown in the font pickers. Renaming keeps the key."}
                        .selector=${{text:{}}}
                        .value=${r.name??""}
                        ?disabled=${!t}
                        @value-changed=${m=>this._change(e,{name:m.detail.value??""},{later:true})}
                    ></ha-selector>`:w}
                ${d?o`<div class="hint">Uses <code>${d}</code>, named after the font${n?", because its own file is missing":""}. Choose other files below to use them instead.</div>`:w}
                ${this._renderFontEditor(e,t)}
                ${t&&this._fonts[e]?o`<div class="actions"><ha-button appearance="plain" variant="danger" @click=${()=>this._removeFont(e)}>Remove</ha-button></div>`:w}
            </lcards-form-section>
        `}async _removeFont(e){const t=k[e]?.status==="byof";await rt({title:`Remove ${this._fontName(e)}?`,message:t?`Cards using ${e} show Antonio again${this._ownFile(e)?` (or ${this._ownFile(e)}, named after it)`:""}. The files stay in the fonts folder.`:`Cards using ${e} show Antonio afterwards. The files stay in the fonts folder.`,confirmText:"Remove",destructive:true,startEl:this})&&this._change(e,null)}_renderByofChecklist(e){const t=Object.entries(k).filter(([,i])=>i.status==="byof").map(([i])=>i).sort((i,n)=>this._fontName(i).localeCompare(this._fontName(n))),a=this._yourFontKeys(),r=a.filter(i=>i.startsWith(V)),s=t.filter(i=>a.includes(i)||this._standIn(i)).length;return o`
            <lcards-form-section header="Bring your own fonts" icon="mdi:format-font" secondary=${`${s} of ${t.length} set`}
                description="Fonts LCARdS can't include. Cards using one show Antonio until it has a file: upload a file named after it, or let one of your fonts stand in for it."
                ?outlined=${true}>
                <div class="checklist" role="table" aria-label="Bring your own fonts">
                    ${t.map(i=>{const n=a.includes(i),l=n?void 0:this._standIn(i),d=n||!!l;return o`
                            <div class="check-row" role="row">
                                <ha-icon role="cell" class=${d?"ok":""} icon=${d?"mdi:check-circle-outline":"mdi:circle-outline"}></ha-icon>
                                <div role="cell" class="check-name"><span>${this._fontName(i)}</span><code class="muted">${i}</code></div>
                                <div role="cell" class="check-status">${n?o`<span>Its own file: see it under Your fonts</span>`:l?o`<span>Uses ${this._fontName(l)}</span>
                                        ${e?o`<ha-button appearance="plain" size="s"
                                            @click=${()=>this._setStandsIn(l,(this._fonts[l].stands_in_for??[]).filter(u=>u!==i))}>Clear</ha-button>`:w}`:e&&r.length?o`
                                        <ha-selector .hass=${this.hass} .required=${false}
                                            .label=${"Use one of your fonts"}
                                            .selector=${{select:{mode:"dropdown",options:r.map(u=>({value:u,label:this._fontName(u)}))}}}
                                            .value=${""}
                                            @value-changed=${u=>u.detail.value&&this._setStandsIn(u.detail.value,[...this._fonts[u.detail.value].stands_in_for??[],i])}></ha-selector>`:o`<span class="muted">Not set: shows Antonio</span>`}</div>
                            </div>`})}
                </div>
            </lcards-form-section>
        `}_renderFiles(e){return o`
            <lcards-form-section header="Files in your fonts folder" icon="mdi:folder-outline"
                secondary=${String(this._files.length)}
                description=${`Housekeeping: every file in ${le}, and the fonts that use it.`}
                ?outlined=${true}>
                ${this._files.length?o`
                    <div class="file-table" role="table" aria-label="Font files">
                        ${this._files.map(t=>{const a=this._usedBy(t);return o`
                            <div class="file-row ${t.valid===false?"invalid":""}" role="row">
                                <div class="file-name" role="cell">
                                    <span>${t.file}</span>
                                    <span class="muted">${t.valid===false?t.error==="collection"?"Font collection: not supported":t.error==="too_large"?"Larger than 10 MB":"Not a font file":[t.family,t.subfamily].filter(Boolean).join(" ")||""}${t.size?` · ${wa(t.size)}`:""}${t.native===false?" · browsers only":""}</span>
                                </div>
                                <div class="file-used" role="cell">${a?`Font: ${a}`:t.valid===false?"":o`<span class="muted">Not part of any font</span>
                                    ${e?o`<ha-button appearance="plain" size="s" @click=${()=>this._autoAssign([t])}>Make a font</ha-button>`:w}`}</div>
                                ${e?o`<ha-button role="cell" appearance="plain" variant="danger" size="s" @click=${()=>this._deleteFile(t)}>Delete</ha-button>`:w}
                            </div>`})}
                    </div>`:o`<div class="empty-hint">No font files yet.</div>`}
                ${e?o`<div class="actions"><ha-button appearance="plain" @click=${()=>this._load()}>Rescan</ha-button></div>`:w}
            </lcards-form-section>
        `}_renderFontEditor(e,t){const a=this._fonts[e]??{aliases:[],faces:[]},r=a.faces??[],s=this._files.filter(u=>u.valid!==false).map(u=>({value:u.file,label:u.file})),i=new Set(r.map(u=>u.file)),n=this._files.filter(u=>u.valid!==false&&!i.has(u.file)).sort((u,f)=>+!!this._usedBy(u)-+!!this._usedBy(f)),l=b((u,f)=>this._change(e,{faces:r.map((h,g)=>g===u?{...h,...f}:h)}),"setFace"),d=a.metrics??{};return o`
            <div class="faces">
                ${r.map((u,f)=>o`
                    <div class="face-row">
                        <ha-selector class="face-file" .hass=${this.hass} .required=${false} .label=${"File"}
                            .selector=${{select:{mode:"dropdown",options:this._present(u.file)?s:[{value:u.file,label:`${u.file} (missing)`},...s]}}}
                            .value=${u.file} ?disabled=${!t}
                            @value-changed=${h=>h.detail.value&&l(f,{file:h.detail.value})}></ha-selector>
                        <ha-selector class="face-weight" .hass=${this.hass} .required=${false} .label=${"Weight"}
                            .selector=${{select:{mode:"dropdown",options:_a.map(h=>({value:String(h),label:`${h} ${ya[h]}`}))}}}
                            .value=${String(u.weight)} ?disabled=${!t}
                            @value-changed=${h=>h.detail.value&&l(f,{weight:Number(h.detail.value)})}></ha-selector>
                        <ha-selector class="face-style" .hass=${this.hass} .required=${false} .label=${"Style"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"normal",label:"Normal"},{value:"italic",label:"Italic"}]}}}
                            .value=${u.style} ?disabled=${!t}
                            @value-changed=${h=>h.detail.value&&l(f,{style:h.detail.value})}></ha-selector>
                        ${t?o`<ha-button appearance="plain" size="s" @click=${()=>this._change(e,{faces:r.filter((h,g)=>g!==f)})}>Remove</ha-button>`:w}
                    </div>`)}
                ${t?o`
                    <div class="actions">
                        <ha-button appearance="plain" size="s" ?disabled=${!n.length}
                            title=${n.length?"":"Every font file in the folder is already in this font: upload another first"}
                            @click=${()=>this._change(e,{faces:gt(r,this._faceFor(n[0]))})}>
                            ${r.length?"Add a weight or style":"Use a file from the folder"}</ha-button>
                        <ha-button appearance="plain" size="s" @click=${()=>this._pickFiles(async u=>{const f=await this._upload(u,{assign:false});let h=this._fonts[e]?.faces??r;for(const g of f)h=gt(h,this._faceFor(g));f.length&&this._change(e,{faces:h})})}>Upload a file</ha-button>
                    </div>`:w}
            </div>
            <ha-selector .hass=${this.hass} .required=${false}
                .label=${"Also available as"}
                .helper=${"Other names for this font, separated by commas, so themes and other cards find it (like Tungsten for HA-LCARS)"}
                .selector=${{text:{}}}
                .value=${(a.aliases??[]).join(", ")}
                ?disabled=${!t}
                @value-changed=${u=>this._change(e,{aliases:String(u.detail.value??"").split(",").map(f=>f.trim()).filter(Boolean)},{later:true})}
            ></ha-selector>
            <lcards-form-section header="Size and spacing" icon="mdi:format-line-height"
                secondary=${Object.keys(d).length?"Adjusted":"The font's own"} ?outlined=${true}>
                <div class="metrics">
                    ${Object.entries(Be).map(([u,[,f,h]])=>o`
                        <ha-selector .hass=${this.hass} .required=${false}
                            .label=${ft[u][0]}
                            .helper=${ft[u][1]}
                            .selector=${{number:{min:f,max:h,step:.5,mode:"box",unit_of_measurement:"%"}}}
                            .value=${d[u]??null}
                            ?disabled=${!t}
                            @value-changed=${g=>{const v={...d},_=g.detail.value;_==null||_===""?delete v[u]:v[u]=Number(_),this._change(e,{metrics:v},{later:true})}}></ha-selector>`)}
                </div>
                ${t&&Object.keys(d).length?o`<div class="actions"><ha-button appearance="plain" size="s" @click=${()=>this._change(e,{metrics:{}})}>Reset</ha-button></div>`:w}
            </lcards-form-section>

        `}};b(re,"LCARdSFontsTab"),$(re,"properties",{hass:{type:Object},_files:{type:Array,state:true},_fonts:{type:Object,state:true},_loaded:{type:Boolean,state:true},_error:{type:String,state:true},_uploads:{type:Array,state:true},_sample:{type:String,state:true},_handMade:{type:Array,state:true},_dragging:{type:Boolean,state:true}}),$(re,"styles",[N,T`
        :host {
            flex: 1;
            display: flex;
            flex-direction: column;
            min-height: 0;
            overflow: hidden;
        }
        .scrollable-body > * + * { margin-top: var(--ha-space-3); }
        .nested-sections { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-2); }
        lcards-form-section { display: block; min-width: 0; }
        .status-row, .folder-row, .key-row, .upload {
            display: flex;
            align-items: center;
            gap: var(--ha-space-2);
            padding: var(--ha-space-1) 0;
            flex-wrap: wrap;
        }
        .status-row {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) auto;
            flex-wrap: nowrap;
        }
        .status-row ha-button { justify-self: end; }
        @media (max-width: 600px) {
            .status-row { grid-template-columns: auto minmax(0, 1fr); }
            .status-row ha-button { grid-column: 2; justify-self: start; }
        }
        .ok { color: var(--success-color); }
        .upload.error { color: var(--error-color); }
        .actions { display: flex; gap: var(--ha-space-2); justify-content: flex-end; flex-wrap: wrap; padding-top: var(--ha-space-2); }
        .drop-zone {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--ha-space-3);
            flex-wrap: wrap;
            padding: var(--ha-space-5);
            margin-top: var(--ha-space-2);
            border: var(--ha-border-width-md) dashed var(--divider-color);
            border-radius: var(--ha-border-radius-lg);
            text-align: center;
        }
        .drop-zone.dragging { border-color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 8%, transparent); }
        .hint, .muted, .empty-hint { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        /* The browser's link blue is unreadable on dark themes (HA-LCARS): links take the theme's primary colour, as in Home Assistant. */
        .hint a { color: var(--primary-color); }
        .file-table { display: grid; }
        .file-row {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) auto;
            gap: var(--ha-space-3);
            align-items: center;
            padding: var(--ha-space-2) 0;
            border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
        }
        .file-row:last-child { border-bottom: none; }
        .file-row.invalid .file-name > span:first-child { color: var(--error-color); }
        .file-name { display: grid; min-width: 0; overflow-wrap: anywhere; }
        .file-used { overflow-wrap: anywhere; }
        .checklist { display: grid; }
        .check-row {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) minmax(0, 1.4fr);
            gap: var(--ha-space-3);
            align-items: center;
            padding: var(--ha-space-1) 0;
            border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
        }
        .check-row:last-child { border-bottom: none; }
        .check-name { display: grid; min-width: 0; }
        .check-name code { font-size: var(--ha-font-size-s); }
        .included { display: grid; }
        .included-row {
            display: grid;
            grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto;
            gap: var(--ha-space-3);
            align-items: center;
            padding: var(--ha-space-2) 0;
            border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
        }
        .included-row:last-child { border-bottom: none; }
        .included-name { display: grid; min-width: 0; }
        .included-sample {
            font-size: var(--ha-font-size-l);
            color: var(--lcars-orange, var(--primary-color));
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .included-key { display: flex; align-items: center; gap: var(--ha-space-1); }
        .faces { display: grid; gap: var(--ha-space-2); margin: var(--ha-space-2) 0; }
        .face-row {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) auto;
            gap: var(--ha-space-2);
            align-items: center;
        }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--ha-space-2); }
        .preview {
            margin-top: var(--ha-space-3);
            padding: var(--ha-space-3);
            border-radius: var(--ha-border-radius-md);
            background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        }
        /* Normal line height and a tinted line box, so size, ascent, descent and line gap all show */
        .preview-line {
            font-size: var(--ha-font-size-2xl);
            line-height: normal;
            color: var(--lcars-orange, var(--primary-color));
            overflow-wrap: anywhere;
        }
        .preview-line span { background: color-mix(in srgb, currentColor 14%, transparent); }
        .preview-line.antonio { font-family: Antonio, sans-serif; color: var(--lcars-blue, var(--secondary-text-color)); }
        code { overflow-wrap: anywhere; }
        ha-selector.sample { display: block; }
        @media (max-width: 600px) {
            .face-row { grid-template-columns: 1fr 1fr; }
            .face-row .face-file { grid-column: 1 / -1; }
            .file-row { grid-template-columns: 1fr auto; }
            .file-used { grid-column: 1 / -1; grid-row: 2; }
            .included-row { grid-template-columns: minmax(0, 1fr) auto; }
            .preview-line { font-size: var(--ha-font-size-l); }
            .check-row { grid-template-columns: auto minmax(0, 1fr); }
            .check-status { grid-column: 2; }
            .included-sample { grid-column: 1 / -1; grid-row: 2; }
        }
    `]);let Ge=re;function De(p,e){return p[e]?.name||k[e]?.displayName||e}b(De,"nameIn");function $a(p){const e=new Map;for(const t of p)e.set(`${t.weight} ${t.style}`,t);return[...e.values()]}b($a,"dedupeFaces");customElements.get("lcards-fonts-tab")||customElements.define("lcards-fonts-tab",Ge);const xa=100,Sa=[{id:"devices",prefix:"_device_",label:"Devices",icon:"mdi:devices",description:"Per-device identity and overrides, one key per browser."},{id:"users",prefix:"_user_",label:"Users",icon:"mdi:account-multiple",description:"Per-user overrides."}];function ka(p){const e={id:"settings",label:"Settings",icon:"mdi:database-cog",description:"LCARdS-wide data. Use with care: deleting keys may reset service configuration.",keys:[]},t=Sa.map(a=>({...a,keys:[]}));for(const a of p)(t.find(s=>a.startsWith(s.prefix))??e).keys.push(a);return[e,...t].filter(a=>a.keys.length>0)}b(ka,"groupStorageKeys");const se=class se2 extends L{constructor(){super(),this.hass=void 0,this._data={},this._loading=false,this._error=null,this._expandedKeys=new Set,this._editingKey=null,this._editDraft="",this._editError=null,this._savingKey=null,this._deletingKey=null,this._resetting=false,this._available=false,this._loaded=false,this._filter="",this._openGroups=new Set(["settings"])}connectedCallback(){super.connectedCallback(),this._load()}willUpdate(e){super.willUpdate(e),e.has("hass")&&this.hass?.connection&&!this._loaded&&!this._loading&&this._load()}async _load(){const e=window.lcards?.core?.integrationService;this._loading=true,this._error=null;try{e&&!e.isReady&&await e.onReady(),this._available=!!e?.available;const t=this.hass?.connection;if(!this._available||!t)return;const r=(await t.sendMessagePromise({type:"lcards/storage/get"}))?.value;this._data=r&&typeof r=="object"&&!Array.isArray(r)?r:{},this._loaded=true,c.debug("[StorageExplorer] Loaded",Object.keys(this._data).length,"keys")}catch(t){this._error=`Failed to load storage: ${t?.message??t}`,c.error("[StorageExplorer] Load failed:",t)}finally{this._loading=false}}_beginEdit(e){this._editingKey=e,this._editDraft=JSON.stringify(this._data[e],null,2),this._editError=null,this.requestUpdate(),this.updateComplete.then(()=>{this.shadowRoot?.querySelector(".edit-area")?.focus()})}_cancelEdit(){this._editingKey=null,this._editDraft="",this._editError=null,this.requestUpdate()}async _saveEdit(e){let t;try{t=JSON.parse(this._editDraft)}catch(r){this._editError=`Invalid JSON: ${r.message}`,this.requestUpdate();return}const a=window.lcards?.core?.integrationService;if(a?.available){this._savingKey=e,this._editError=null,this.requestUpdate();try{await a.writeStorage({[e]:t}),this._data={...this._data,[e]:t},this._editingKey=null,this._editDraft="",c.info(`[StorageExplorer] Saved key "${e}"`)}catch(r){this._editError=`Save failed: ${r.message??r}`,c.error("[StorageExplorer] Save failed:",r)}finally{this._savingKey=null,this.requestUpdate()}}}async _askDelete(e){await z({title:"Delete storage key?",message:`Delete "${e}" from LCARdS storage? Services that use it go back to their defaults.`})&&await this._deleteKey(e)}async _deleteKey(e){const t=window.lcards?.core?.integrationService;if(t?.available){this._deletingKey=e;try{await t.deleteStorage(e);const a={...this._data};delete a[e],this._data=a,this._expandedKeys.delete(e),this._editingKey===e&&this._cancelEdit(),c.info(`[StorageExplorer] Deleted key "${e}"`)}catch(a){this._error=`Delete failed: ${a.message??a}`,c.error("[StorageExplorer] Delete failed:",a)}finally{this._deletingKey=null,this.requestUpdate()}}}async _askReset(){const e=Object.keys(this._data).length;await z({title:"Reset all storage?",message:`This permanently wipes all ${e} stored key${e!==1?"s":""}.`,confirmText:"Reset all"})&&await this._resetAll()}async _askResetGroup(e,t){const a=e.keys.length,r=t?`the ${a} ${e.label} key${a!==1?"s":""} matching "${this._filter}"`:`all ${a} ${e.label} key${a!==1?"s":""}`;if(await z({title:`Reset ${e.label}?`,message:`This permanently deletes ${r}. Other sections are kept.`+(e.id==="devices"?" Browsers register again on their next load, without their device overrides.":""),confirmText:"Delete"})){this._resetting=true;try{const i=await this.hass.connection.sendMessagePromise({type:"lcards/storage/delete_many",keys:e.keys}),n={...this._data};for(const l of e.keys)delete n[l],this._expandedKeys.delete(l);this._data=n,e.keys.includes(this._editingKey)&&this._cancelEdit(),c.info(`[StorageExplorer] Deleted ${i?.removed??a} key(s) from ${e.label}`)}catch(i){this._error=`Reset failed: ${i?.message??i}`,c.error("[StorageExplorer] Group reset failed:",i)}finally{this._resetting=false}}}async _resetAll(){const e=window.lcards?.core?.integrationService;if(e?.available){this._resetting=true;try{await e.resetStorage(),this._data={},this._expandedKeys=new Set,this._cancelEdit();const t=window.lcards?.core?.soundManager;t&&(t._overridesCache={},t._overridesLoaded=true,c.debug("[StorageExplorer] SoundManager cache cleared after reset")),c.info("[StorageExplorer] Reset all storage")}catch(t){this._error=`Reset failed: ${t.message??t}`,c.error("[StorageExplorer] Reset failed:",t)}finally{this._resetting=false,this.requestUpdate()}}}_formatPreview(e){const t=JSON.stringify(e);return t.length>80?t.slice(0,80)+"…":t}_typeLabel(e){return e===null?"null":Array.isArray(e)?`array[${e.length}]`:typeof e=="object"?`object{${Object.keys(e).length}}`:typeof e}render(){if(!this._available)return o`
        <div class="studio-layout">
          ${this._loading?o`
            <div class="empty-state">
              <ha-spinner size="small"></ha-spinner>
              <p>Loading storage</p>
            </div>
          `:o`
            <div class="empty-state">
              <ha-icon icon="mdi:connection"></ha-icon>
              <p class="empty-title">Integration not available</p>
              <p class="hint">The LCARdS integration isn't installed or set up yet. Backend storage needs it.</p>
            </div>
          `}
        </div>
      `;const e=Object.keys(this._data).sort(),t=this._filter.trim().toLowerCase(),a=t?e.filter(s=>s.toLowerCase().includes(t)):e,r=ka(a);return o`
      <div class="studio-layout">
        <div class="toolbar">
          <ha-input-search
            appearance="outlined"
            placeholder="Search keys"
            .value=${this._filter}
            @input=${s=>{this._filter=s.target.value??""}}
            @wa-clear=${()=>{this._filter=""}}>
          </ha-input-search>
          <ha-button appearance="plain" @click=${()=>{this._loaded=false,this._load()}} ?disabled=${this._loading}>
            <ha-icon slot="start" icon="mdi:refresh"></ha-icon>
            Refresh
          </ha-button>
          <ha-button
            variant="danger"
            @click=${this._askReset}
            ?disabled=${this._resetting||e.length===0}
          >
            <ha-icon slot="start" icon="mdi:delete-sweep"></ha-icon>
            Reset All
          </ha-button>
        </div>

        <div class="scrollable-body">
          ${this._error?o`
            <div class="banner error">
              <ha-icon icon="mdi:alert-circle"></ha-icon>
              <span class="banner-text">${this._error}</span>
              <ha-button appearance="plain" @click=${()=>{this._loaded=false,this._load()}}>Retry</ha-button>
            </div>
          `:""}

          ${this._loading&&!this._loaded?o`
            <div class="empty-state">
              <ha-spinner size="small"></ha-spinner>
              <p>Loading storage</p>
            </div>
          `:e.length===0&&this._loaded?o`
            <div class="empty-state">
              <ha-icon icon="mdi:database-off-outline"></ha-icon>
              <p>No keys stored yet.</p>
              <p class="hint">Values written by LCARdS services (sound overrides, for example) appear here.</p>
            </div>
          `:t&&a.length===0?o`
            <div class="empty-state">
              <ha-icon icon="mdi:filter-off"></ha-icon>
              <p>No keys match "${this._filter}"</p>
            </div>
          `:r.map(s=>this._renderGroup(s,!!t))}
        </div>
      </div>
    `}_renderGroup(e,t){const a=t||this._openGroups.has(e.id),r=this._showAll?.has(e.id)?1/0:xa;return o`
      <lcards-form-section
        header=${e.label}
        icon=${e.icon}
        secondary=${`${e.keys.length} key${e.keys.length!==1?"s":""}`}
        description=${e.description}
        ?expanded=${a}
        ?outlined=${true}
        @expanded-changed=${s=>{const i=new Set(this._openGroups);s.detail.expanded?i.add(e.id):i.delete(e.id),this._openGroups=i}}>
        <ha-button
          slot="header-icons"
          variant="danger"
          appearance="plain"
          size="s"
          ?disabled=${this._resetting}
          @click=${s=>{s.stopPropagation(),this._askResetGroup(e,t)}}>
          <ha-icon slot="start" icon="mdi:delete-sweep"></ha-icon>
          ${t?"Delete matches":"Reset section"}
        </ha-button>
        ${a?o`
          ${e.keys.slice(0,r).map(s=>this._renderKeyRow(s))}
          ${e.keys.length>r?o`
            <div class="more-row">
              <span class="hint">Showing ${r} of ${e.keys.length}. Search to narrow the list.</span>
              <ha-button appearance="plain" @click=${()=>{this._showAll=new Set([...this._showAll??[],e.id]),this.requestUpdate()}}>
                Show all
              </ha-button>
            </div>
          `:""}
        `:""}
      </lcards-form-section>
    `}_renderKeyRow(e){const t=this._data[e],a=this._expandedKeys.has(e),r=this._editingKey===e,s=this._deletingKey===e,i=this._savingKey===e;return o`
      <ha-expansion-panel
        class="key-panel ${s?"busy":""}"
        .header=${e}
        outlined
        ?expanded=${a||r}
        @expanded-changed=${n=>{n.stopPropagation();const l=new Set(this._expandedKeys);n.detail.expanded?l.add(e):l.delete(e),this._expandedKeys=l}}
      >
        <!-- ── TYPE CHIP + PREVIEW in header ── -->
        <div slot="description" class="panel-description">
          <ha-assist-chip
            .filled=${true}
            .label=${this._typeLabel(t)}
            class="type-chip"
          ></ha-assist-chip>
          ${!r&&!a?o`
            <span class="preview">${this._formatPreview(t)}</span>
          `:""}
        </div>

        <!-- ── ACTION BUTTONS in icons slot ── -->
        <div slot="icons" class="panel-icons" @click=${n=>n.stopPropagation()}>
          ${r?o`
            <ha-button
              @click=${n=>{n.stopPropagation(),this._saveEdit(e)}}
              ?disabled=${i}
            >
              ${i?o`<ha-spinner size="small"></ha-spinner>`:"Save"}
            </ha-button>
            <ha-button appearance="plain" @click=${n=>{n.stopPropagation(),this._cancelEdit()}}>Cancel</ha-button>
          `:o`
            <ha-icon-button
              .label=${"Edit"}
              @click=${n=>{n.stopPropagation(),this._beginEdit(e)}}
              ?disabled=${s||i}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </ha-icon-button>
            <ha-icon-button
              .label=${"Delete"}
              class="danger-icon"
              @click=${n=>{n.stopPropagation(),this._askDelete(e)}}
              ?disabled=${s}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </ha-icon-button>
          `}
        </div>

        <!-- ── PANEL CONTENT ── -->
        <div class="panel-content">

          <!-- EDIT AREA -->
          ${r?o`
            <!-- JSON is valid YAML: the YAML mode highlights it; the value is parsed as JSON. -->
            <ha-code-editor
              class="edit-area"
              mode="yaml"
              linewrap
              .value=${this._editDraft}
              @value-changed=${n=>{n.stopPropagation(),this._editDraft=n.detail.value,this._editError=null}}
            ></ha-code-editor>
            ${this._editError?o`
              <div class="edit-error">
                <ha-icon icon="mdi:alert-circle"></ha-icon>
                ${this._editError}
              </div>
            `:""}
          `:""}

          <!-- JSON VIEW (only while open: each one is a code editor) -->
          ${!r&&a?o`
            <ha-code-editor
              mode="yaml"
              read-only
              linewrap
              .value=${JSON.stringify(t,null,2)}
            ></ha-code-editor>
          `:""}

        </div>
      </ha-expansion-panel>
    `}};b(se,"LCARdSStorageExplorerTab"),$(se,"properties",{hass:{type:Object},_data:{state:true},_loading:{state:true},_error:{state:true},_expandedKeys:{state:true},_editingKey:{state:true},_editDraft:{state:true},_editError:{state:true},_savingKey:{state:true},_deletingKey:{state:true},_resetting:{state:true},_available:{state:true},_loaded:{state:true},_filter:{state:true},_openGroups:{state:true}}),$(se,"styles",[N,T`
    :host {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }

    .banner-text {
      flex: 1;
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2);
      margin-bottom: var(--ha-space-3);
    }

    .toolbar ha-input-search {
      flex: 1;
    }

    .more-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ha-space-2);
      padding-top: var(--ha-space-2);
    }

    /* ── Loading / empty / unavailable ── */
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--ha-space-2);
      padding: var(--ha-space-12) var(--ha-space-6);
      text-align: center;
      color: var(--secondary-text-color);
    }

    .empty-state ha-icon {
      --mdc-icon-size: 48px;
      opacity: 0.5;
    }

    .empty-state p {
      margin: 0;
      max-width: 480px;
    }

    .empty-title {
      color: var(--primary-text-color);
      font-weight: var(--ha-font-weight-medium, 500);
    }

    /* ── Key panels (ha-expansion-panel per key) ── */
    .key-panel {
      display: block;
      margin-bottom: 6px;
    }

    .key-panel.busy {
      opacity: 0.6;
      pointer-events: none;
    }

    /* Description row below the panel header (type chip + preview) */
    .panel-description {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2);
      padding-top: 2px;
    }

    .type-chip {
      --ha-assist-chip-filled-container-color:
        color-mix(in srgb, var(--primary-color) 18%, transparent);
      --ha-assist-chip-label-text-color: var(--primary-color);
      flex-shrink: 0;
    }

    .preview {
      font-family: var(--ha-font-family-code);
      font-size: 0.8em;
      color: var(--secondary-text-color);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
      min-width: 0;
    }

    .panel-icons {
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .danger-icon {
      color: var(--error-color);
    }

    .panel-content {
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-2);
      padding: var(--ha-space-2) 0 var(--ha-space-1);
    }

    ha-code-editor {
      display: block;
      border: var(--ha-border-width-sm) solid var(--divider-color);
      border-radius: var(--ha-border-radius-md);
      overflow: hidden;
    }

    .edit-error {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--error-color);
      font-size: 0.85em;
    }
  `]);let Ye=se;customElements.get("lcards-storage-explorer-tab")||customElements.define("lcards-storage-explorer-tab",Ye);const D=class D2 extends L{constructor(){super(),this.hass=void 0,this._report=null,this._reportLoading=false,this._includeConfig=false,this._supportNotice="",this._noticeTimer=null}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._noticeTimer??void 0)}updated(e){e.has("hass")&&this.hass&&!this._report&&!this._reportLoading&&this._refreshSupport()}async _refreshSupport(){this._reportLoading=true;try{this._report=await Dt({hass:this.hass,includeConfig:this._includeConfig})}catch(e){c.error("[AboutTab] Failed to collect support info",e)}finally{this._reportLoading=false}}_flashNotice(e){this._supportNotice=e,clearTimeout(this._noticeTimer??void 0),this._noticeTimer=setTimeout(()=>{this._supportNotice=""},6e3)}async _copySupport(){if(!this._report)return;const e=await R(this._report.markdown);this._flashNotice(e?"Support info copied to the clipboard.":"Copy failed: select the text in the preview below and copy it manually.")}_openIssue(){if(!this._report)return;const{truncated:e,copied:t}=Ht(this._report);t.then(a=>this._flashNotice(a?e?'GitHub opened with a summary: full support info is on your clipboard; paste it into "LCARdS support info".':"GitHub opened with your support info prefilled (also copied to the clipboard). Review it and describe the problem.":'GitHub opened: copy failed, so paste the preview text below into "LCARdS support info".'))}_toggleIncludeConfig(e){this._includeConfig=e.target.checked,this._refreshSupport()}_renderSupportSection(){const e={ok:"mdi:check-circle",warn:"mdi:alert",error:"mdi:close-circle",info:"mdi:information-outline"},t=this._report,a=t?.checks??[],r=a.filter(i=>i.status==="warn"||i.status==="error"),s=t?.info;return o`
      <div class="section">
        <div class="section-header">
          <ha-icon icon="mdi:lifebuoy"></ha-icon>
          Support &amp; system info
        </div>
        <p class="section-intro">
          A health check of your setup. If something isn't working, copy this info or open a pre-filled
          GitHub bug report: it's opened for you to review; nothing is sent automatically.
        </p>

        ${t?o`
          ${r.length?o`
            <lcards-message type="${r.some(i=>i.status==="error")?"error":"warning"}">
              <strong>${r.length} issue${r.length===1?"":"s"} found</strong>. See the checks below for fixes.
            </lcards-message>
          `:""}

          <div class="support-versions">
            <span><b>LCARdS</b> ${s?.lcards?.version??"-"}</span>
            <span><b>Integration</b> ${s?.lcards?.backendVersion??"-"}</span>
            <span><b>Home Assistant</b> ${s?.ha?.version??"-"}</span>
            <span><b>Frontend</b> ${s?.ha?.frontendVersion??"-"}</span>
          </div>

          <ul class="support-checks">
            ${a.map(i=>o`
              <li class="check ${i.status}">
                <ha-icon icon="${e[i.status]??"mdi:circle-small"}"></ha-icon>
                <div class="check-body">
                  <span class="check-title">${i.title}</span>
                  ${i.detail?o`<span class="check-detail">${i.detail}</span>`:""}
                  ${i.fix?o`<span class="check-fix">Fix: ${i.fix}</span>`:""}
                </div>
              </li>
            `)}
          </ul>

          <div class="support-actions">
            <ha-button appearance="filled" @click=${this._openIssue} ?disabled=${this._reportLoading}>
              <ha-icon icon="mdi:bug-outline" slot="start"></ha-icon>Report an issue
            </ha-button>
            <ha-button appearance="outlined" @click=${this._copySupport} ?disabled=${this._reportLoading}>
              <ha-icon icon="mdi:content-copy" slot="start"></ha-icon>Copy support info
            </ha-button>
            <ha-button appearance="plain" @click=${this._refreshSupport} ?disabled=${this._reportLoading}>
              <ha-icon icon="mdi:refresh" slot="start"></ha-icon>Refresh
            </ha-button>
            <ha-checkbox .checked=${this._includeConfig} @change=${this._toggleIncludeConfig}>
              Include data-source names &amp; entity IDs
            </ha-checkbox>
          </div>

          ${this._supportNotice?o`<div class="support-notice">${this._supportNotice}</div>`:""}

          <details class="support-preview">
            <summary>Preview what will be shared</summary>
            <pre>${t.markdown}</pre>
          </details>
        `:o`
          <div class="support-loading">${this._reportLoading?"Collecting system info…":"System info unavailable."}</div>
        `}
      </div>
    `}static get _TAB_GUIDE(){return[{index:1,icon:"mdi:cog",label:"Helpers",desc:"Create and manage the Home Assistant input helpers LCARdS and HA-LCARS use to store dynamic configuration values"},{index:2,icon:"mdi:palette-swatch",label:"Theme Studio",desc:"LCARdS Alert Mode Lab (fully customize alert colour transforms), HA-LCARS Theme Lab, browsable LCARdS/Home Assistant CSS variable references"},{index:3,icon:"mdi:wifi-off",label:"Connectivity",desc:'Configure the connection-lost overlay: what is shown when Home Assistant loses its WebSocket connection, and the "connection restored" confirmation banner'},{index:4,icon:"mdi:volume-high",label:"Sounds",desc:"Select sound schemes and customize/preview sounds for alert modes and interactions types"},{index:5,icon:"mdi:format-font",label:"Fonts",desc:"See the included fonts, add your own font files, give the bring-your-own fonts their files, and set up Tungsten for the HA-LCARS theme"},{index:7,icon:"mdi:package-variant",label:"Pack Explorer",desc:"Browse the pre-built content packs that add cards styles, fonts, sounds, images and more"},{index:8,icon:"mdi:database-cog",label:"Storage",desc:"Advanced: Inspect and manage the raw key/value data LCARdS stores for persistent configuration (data that is not stored in Home Assistant helpers - use with caution)"}]}static get _RESOURCE_LINKS(){return[{icon:"mdi:book-open-variant",title:"Documentation",caption:"lcards.unimatrix01.ca",href:P(B.home)},{icon:"mdi:lifebuoy",title:"Getting Help",caption:"Troubleshooting & reporting problems",href:P(B.gettingHelp)},{icon:"mdi:forum-outline",title:"Discussions",caption:"Questions, config help & showcase",href:"https://github.com/snootched/LCARdS/discussions"},{icon:"mdi:github",title:"GitHub Repository",caption:"github.com/snootched/LCARdS",href:"https://github.com/snootched/LCARdS"},{icon:"mdi:tag-multiple-outline",title:"Releases",caption:"What's new in each version",href:"https://github.com/snootched/LCARdS/releases"},{icon:"mdi:source-branch",title:"HA-LCARS Theme",caption:"By Jesse Wisener and contributors",href:"https://github.com/th3jesta/ha-lcars"},{icon:"mdi:puzzle-outline",title:"UI eXtension (UIX)",caption:"By Darryn Capes-Davis; required by HA-LCARS (replaces card-mod)",href:"https://github.com/Lint-Free-Technology/uix"},{icon:"mdi:hand-heart-outline",title:"Credits & licenses",caption:"Libraries, fonts and third-party material",href:P(B.credits)}]}_navigateToTab(e){this.dispatchEvent(new CustomEvent("lcards-navigate-tab",{detail:{tab:e},bubbles:true,composed:true})),c.debug(`[AboutTab] Navigating to tab ${e}`)}render(){return o`
      <div class="scrollable-body">

      <!-- ── Getting Started ───────────────────────────────────────── -->
      <div class="section">
        <div class="section-header">
          <ha-icon icon="mdi:rocket-launch-outline"></ha-icon>
          Getting Started
        </div>
        <p class="section-intro">Welcome to LCARdS for Home Assistant!   Follow these steps to get started:</p>
        <ol class="steps-list">
          <li class="step">
            <div class="step-number">1</div>
            <div class="step-body">
              <span class="step-title">Create Helpers</span>
              <span class="step-desc">Setup LCARdS and HA-LCARS input helper entities - used to dynamically configure certain settings</span>
            </div>
          </li>
          <li class="step">
            <div class="step-number">2</div>
            <div class="step-body">
              <span class="step-title">Customize ALERT Modes</span>
              <span class="step-desc">Customize your LCARS alert mode visuals from the Alert Lab</span>
            </div>
          </li>
          <li class="step">
            <div class="step-number">3</div>
            <div class="step-body">
              <span class="step-title">Customize Sounds</span>
              <span class="step-desc">Configure audio feedback for alert modes and card interactions: assign sounds and adjust volume levels</span>
            </div>
          </li>
        </ol>
      </div>

      <!-- ── Panel Guide ───────────────────────────────────────── -->
      <div class="section">
        <div class="section-header">
          <ha-icon icon="mdi:view-dashboard-outline"></ha-icon>
          Panel Guide
        </div>
        <div class="tab-guide-grid">
          ${D2._TAB_GUIDE.map(e=>o`
            <div
              class="tab-guide-card"
              role="button"
              tabindex="0"
              @click=${()=>this._navigateToTab(e.index)}
              @keydown=${t=>t.key==="Enter"&&this._navigateToTab(e.index)}
            >
              <div class="tab-guide-icon">
                <ha-icon icon="${e.icon}"></ha-icon>
              </div>
              <div class="tab-guide-body">
                <span class="tab-guide-title">${e.label}</span>
                <span class="tab-guide-desc">${e.desc}</span>
              </div>
              <ha-icon icon="mdi:arrow-right" class="tab-guide-arrow"></ha-icon>
            </div>
          `)}
          <div
              class="tab-guide-card"
              role="button"
              tabindex="0"
              @click=${()=>this._navigateToTab(5)}
              @keydown=${e=>e.key==="Enter"&&this._navigateToTab(5)}
            >
              <div class="tab-guide-icon">
                <ha-icon icon="mdi:account-multiple-outline"></ha-icon>
              </div>
              <div class="tab-guide-body">
                <span class="tab-guide-title">Users &amp; Devices</span>
                <span class="tab-guide-desc">Manage registered devices and users with stored per-user / per-device overrides. Edit or clear scoped settings centrally (admin only).</span>
              </div>
              <ha-icon icon="mdi:arrow-right" class="tab-guide-arrow"></ha-icon>
            </div>
        </div>
      </div>

      <!-- ── Support & system info ───────────────────────────────── -->
      ${this._renderSupportSection()}

      <!-- ── Resources ─────────────────────────────────────────── -->
      <div class="section">
        <div class="section-header">
          <ha-icon icon="mdi:link-variant"></ha-icon>
          Resources
        </div>
        <div class="links-grid">
          ${D2._RESOURCE_LINKS.map(e=>o`
            <a class="link-card" href="${e.href}" target="_blank" rel="noopener">
              <ha-icon icon="${e.icon}"></ha-icon>
              <div class="link-body">
                <span class="link-title">${e.title}</span>
                <span class="link-url">${e.caption}</span>
              </div>
              <ha-icon icon="mdi:open-in-new" class="link-external"></ha-icon>
            </a>
          `)}
        </div>
      </div>

      <!-- ── Legal / attribution ───────────────────────────────── -->
      <div class="footer">
        LCARdS is licensed <a href="https://github.com/snootched/lcards/blob/main/LICENSE" target="_blank" rel="noopener">MIT</a>
        · LCARS aesthetics inspired by Star Trek <a href=${P(B.credits)} target="_blank" rel="noopener">[disclaimer]</a>
      </div>

      </div>
    `}};b(D,"LCARdSAboutTab"),$(D,"properties",{hass:{type:Object},_report:{type:Object,state:true},_reportLoading:{type:Boolean,state:true},_includeConfig:{type:Boolean,state:true},_supportNotice:{type:String,state:true}}),$(D,"styles",[N,T`
    :host {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }

    /* Scrollable content area — same pattern as sound/storage tabs */
    .scrollable-body {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-bottom: 8px;
    }

    /* ── Sections — matches lcards-form-section background ─────── */
    .section {
      background: color-mix(
          in srgb,
          var(--secondary-background-color) 50%,
          color-mix(in srgb, var(--primary-background-color) 25%, transparent)
      );
      border-radius: var(--ha-card-border-radius, 12px);
      padding: 12px 16px;
    }

    .section-header {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1em;
      font-weight: var(--ha-font-weight-medium);
      color: var(--primary-text-color);
      padding-bottom: 12px;
      border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 60%, transparent);
      margin-bottom: 12px;
    }

    .section-header ha-icon {
      --mdc-icon-size: 20px;
      color: var(--primary-color);
    }

    /* ── Get Started steps ───────────────────────────── */
    .section-intro {
      margin: 0 0 12px 0;
      color: var(--secondary-text-color);
      line-height: 1.5;
    }

    .steps-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .step {
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }

    .step-number {
      flex-shrink: 0;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--primary-color, #1b4f8a);
      color: white;
      font-weight: var(--ha-font-weight-bold);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--lcars-font), var(--lcars-fallback-font), 'Antonio', sans-serif;
      letter-spacing: 0.05em;
      margin-top: 1px;
    }

    .step-body {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .step-title {
      font-weight: var(--ha-font-weight-medium);
      color: var(--primary-text-color);
    }

    .step-desc {
      color: var(--secondary-text-color);
      line-height: 1.5;
      font-size: 0.9em;
    }

    /* ── Panel Guide grid ────────────────────────────── */
    .tab-guide-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 6px;
    }

    .tab-guide-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--ha-card-border-radius, 12px);
      border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 60%, transparent);
      background: var(--secondary-background-color);
      cursor: pointer;
      color: var(--primary-text-color);
      transition: background var(--ha-animation-duration-fast), border-color var(--ha-animation-duration-fast);
    }

    .tab-guide-card:hover {
      background: color-mix(in srgb, var(--primary-color) 15%, var(--secondary-background-color));
      border-color: var(--primary-color);
    }

    .tab-guide-card:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }

    .tab-guide-icon {
      flex-shrink: 0;
      --mdc-icon-size: 22px;
      color: var(--primary-color);
    }

    .tab-guide-body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }

    .tab-guide-title {
      font-weight: var(--ha-font-weight-medium);
    }

    .tab-guide-desc {
      color: var(--secondary-text-color);
      line-height: 1.4;
      font-size: 0.9em;
    }

    .tab-guide-arrow {
      --mdc-icon-size: 16px;
      color: var(--secondary-text-color);
      flex-shrink: 0;
      transition: color var(--ha-animation-duration-fast);
    }

    .tab-guide-card:hover .tab-guide-arrow {
      color: var(--primary-color);
    }

    /* ── Links grid ──────────────────────────────────── */
    /* ── Support & system info ── */
    .support-loading,
    .support-notice {
      color: var(--secondary-text-color);
      font-size: var(--ha-font-size-s, 0.875rem);
      padding: var(--ha-space-2) 0;
    }

    .support-notice {
      color: var(--primary-text-color);
    }

    .support-versions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ha-space-2) var(--ha-space-5);
      margin: var(--ha-space-3) 0;
      color: var(--secondary-text-color);
      font-size: var(--ha-font-size-s, 0.875rem);
    }

    .support-versions b {
      color: var(--primary-text-color);
      font-weight: var(--ha-font-weight-medium);
    }

    .support-checks {
      list-style: none;
      margin: 0 0 var(--ha-space-3);
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ha-space-2);
    }

    .check {
      display: flex;
      gap: var(--ha-space-2);
      align-items: flex-start;
    }

    .check ha-icon {
      --mdc-icon-size: 20px;
      flex-shrink: 0;
    }

    .check.ok ha-icon    { color: var(--success-color); }
    .check.warn ha-icon  { color: var(--warning-color); }
    .check.error ha-icon { color: var(--error-color); }
    .check.info ha-icon  { color: var(--secondary-text-color); }

    .check-body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .check-title {
      color: var(--primary-text-color);
    }

    .check-detail,
    .check-fix {
      color: var(--secondary-text-color);
      font-size: var(--ha-font-size-s, 0.875rem);
      overflow-wrap: anywhere;
    }

    .check-fix {
      color: var(--primary-text-color);
    }

    .support-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ha-space-2);
    }

    .support-preview {
      margin-top: var(--ha-space-3);
    }

    .support-preview summary {
      cursor: pointer;
      color: var(--secondary-text-color);
    }

    .support-preview pre {
      max-height: 320px;
      overflow: auto;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      font-family: var(--ha-font-family-code, monospace);
      font-size: var(--ha-font-size-xs, 0.75rem);
      padding: var(--ha-space-3);
      border-radius: var(--ha-border-radius-md);
      background: var(--secondary-background-color);
      border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 60%, transparent);
    }

    .links-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 6px;
    }

    .link-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--ha-card-border-radius, 12px);
      border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 60%, transparent);
      background: var(--secondary-background-color);
      text-decoration: none;
      color: var(--primary-text-color);
      transition: background var(--ha-animation-duration-fast), border-color var(--ha-animation-duration-fast);
    }

    .link-card:hover {
      background: color-mix(in srgb, var(--primary-color) 15%, var(--secondary-background-color));
      border-color: var(--primary-color);
    }

    .link-card > ha-icon:first-child {
      --mdc-icon-size: 20px;
      color: var(--primary-color);
      flex-shrink: 0;
    }

    .link-body {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }

    .link-title {
      font-weight: var(--ha-font-weight-medium);
    }

    .link-url {
      color: var(--secondary-text-color);
      font-size: 0.85em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .link-external {
      --mdc-icon-size: 14px;
      color: var(--secondary-text-color);
      flex-shrink: 0;
    }

    /* ── Footer ──────────────────────────────────────── */
    .footer {
      text-align: center;
      font-size: 0.9em;
      color: var(--secondary-text-color);
      padding: 4px 0 12px;
    }

    .footer a {
      color: var(--primary-color);
      text-decoration: none;
    }

    .footer a:hover {
      text-decoration: underline;
    }
  `]);let qe=D;customElements.get("lcards-about-tab")||customElements.define("lcards-about-tab",qe);const Ze=class Ze2 extends L{static get properties(){return{hass:{type:Object},_users:{type:Array,state:true},_devices:{type:Array,state:true},_userNameMap:{type:Object,state:true},_deviceName:{type:String,state:true},_editingName:{type:Boolean,state:true},_kioskName:{type:String,state:true},_confirmDeleteUserId:{type:String,state:true},_confirmDeleteDeviceId:{type:String,state:true},_renamingDeviceId:{type:String,state:true},_renameValue:{type:String,state:true},_loading:{type:Boolean,state:true},_error:{type:String,state:true}}}constructor(){super(),this.hass=void 0,this._users=[],this._devices=[],this._userNameMap={},this._deviceName="",this._editingName=false,this._kioskName=null,this._confirmDeleteUserId=null,this._confirmDeleteDeviceId=null,this._renamingDeviceId=null,this._renameValue="",this._loading=false,this._error=null}connectedCallback(){super.connectedCallback(),this._refresh()}updated(e){if(super.updated(e),e.has("hass")&&this.hass&&!this._loading){const t=window.lcards?.core?.deviceIdentityManager;t&&!this._editingName&&(this._deviceName=t.displayName??"")}}async _refresh(){this._loading=true,this._error=null;const e=window.lcards?.core?.deviceIdentityManager;e&&(this._deviceName=e.displayName??""),e?.kioskName?.().then(t=>{this._kioskName=t}).catch(()=>{});try{this._isAdmin()&&await Promise.all([this._loadUsers(),this._loadDevices(),this._loadUserNames()])}catch(t){c.error("[UsersDevicesTab] Failed to load data:",t),this._error=`Failed to load data: ${t.message??t}`}finally{this._loading=false,this.requestUpdate()}}async _loadUsers(){const e=this.hass?.connection;if(!e)return;const a=(await e.sendMessagePromise({type:"lcards/storage/users/list"}))?.users??{};this._users=Object.entries(a).map(([r,s])=>({id:r,data:s}))}async _loadDevices(){const e=this.hass?.connection;if(!e)return;const a=(await e.sendMessagePromise({type:"lcards/storage/devices/list"}))?.devices??{};this._devices=Object.entries(a).map(([r,s])=>({id:r,data:s}))}async _loadUserNames(){const e=this.hass?.connection;if(!(!e||!this._isAdmin()))try{const t=await e.sendMessagePromise({type:"config/auth/list"}),a={};(Array.isArray(t)?t:[]).forEach(r=>{r?.id&&(a[r.id]=r.name??r.username??r.id)}),this._userNameMap=a,c.debug("[UsersDevicesTab] Loaded user name map:",this._userNameMap)}catch(t){c.warn("[UsersDevicesTab] Could not fetch HA user names:",t)}}async _saveDeviceName(){const e=window.lcards?.core?.deviceIdentityManager;if(!e)return;const t=this._deviceName.trim();if(t)try{await e.setDisplayName(t),this._editingName=false,c.info("[UsersDevicesTab] Device name updated:",t),this._isAdmin()&&await this._loadDevices()}catch(a){c.error("[UsersDevicesTab] Failed to save device name:",a),this._error=`Failed to save device name: ${a.message??a}`}}async _useKioskName(){this._kioskName&&(this._deviceName=this._kioskName,await this._saveDeviceName())}_cancelEditName(){const e=window.lcards?.core?.deviceIdentityManager;this._deviceName=e?.displayName??"",this._editingName=false}_startDeleteUser(e){this._confirmDeleteUserId=e,this._confirmDeleteDeviceId=null,this._renamingDeviceId=null}_cancelDeleteUser(){this._confirmDeleteUserId=null}async _executeDeleteUser(){const e=this._confirmDeleteUserId;if(!e)return;const t=this.hass?.connection;if(t)try{await t.sendMessagePromise({type:"lcards/storage/users/clear",user_id:e}),this._confirmDeleteUserId=null,await this._loadUsers(),c.info("[UsersDevicesTab] Cleared overrides for user:",e)}catch(a){c.error("[UsersDevicesTab] Failed to delete user data:",a),this._error=`Failed to delete user data: ${a.message??a}`,this._confirmDeleteUserId=null}}_startRenameDevice(e,t){this._renamingDeviceId=e,this._renameValue=t??"",this._confirmDeleteDeviceId=null}_cancelRenameDevice(){this._renamingDeviceId=null,this._renameValue=""}async _executeRenameDevice(){const e=this._renamingDeviceId,t=this._renameValue.trim();if(!e||!t)return;const a=this.hass?.connection;if(a)try{await a.sendMessagePromise({type:"lcards/storage/devices/set",device_id:e,data:{[st]:t}}),this._renamingDeviceId=null,this._renameValue="",await this._loadDevices()}catch(r){c.error("[UsersDevicesTab] Failed to rename device:",r),this._error=`Failed to rename device: ${r.message??r}`,this._renamingDeviceId=null}}_startDeleteDevice(e){this._confirmDeleteDeviceId=e,this._confirmDeleteUserId=null,this._renamingDeviceId=null}_cancelDeleteDevice(){this._confirmDeleteDeviceId=null}async _executeDeleteDevice(){const e=this._confirmDeleteDeviceId;if(!e)return;const t=this.hass?.connection;if(t)try{await t.sendMessagePromise({type:"lcards/storage/devices/clear",device_id:e}),this._confirmDeleteDeviceId=null,await this._loadDevices(),c.info("[UsersDevicesTab] Removed device record:",e)}catch(a){c.error("[UsersDevicesTab] Failed to delete device data:",a),this._error=`Failed to delete device data: ${a.message??a}`,this._confirmDeleteDeviceId=null}}_isAdmin(){return this.hass?.user?.is_admin===true}_dim(){return window.lcards?.core?.deviceIdentityManager}_formatDate(e){if(!e)return"-";try{return new Date(e).toLocaleString()}catch{return e}}_userName(e){return this._userNameMap?.[e]??null}render(){return o`
      <div class="studio-layout">
        ${this._error?o`
          <div class="banner error">
            <ha-icon icon="mdi:alert-circle"></ha-icon>
            <span>${this._error}</span>
            <ha-button @click=${()=>{this._error=null}}>Dismiss</ha-button>
          </div>
        `:""}
        <div class="scrollable-body">
          ${this._renderCurrentSession()}
          ${this._isAdmin()?this._renderUsersSection():""}
          ${this._isAdmin()?this._renderDevicesSection():""}
        </div>
      </div>
    `}_renderCurrentSession(){const e=this._dim(),t=e?.deviceId??"-",a=this._formatDate(e?.lastSeen),r=this.hass?.user?.name??"Unknown",s=this.hass?.user?.id??"-";return o`
      <lcards-form-section
        header="This Session"
        icon="mdi:laptop"
        description="Identity of this browser/device and the logged-in user."
        ?expanded=${true}
        ?outlined=${true}>

        <div class="field-group">
          <div class="field-row">
            <span class="field-label">
              <ha-icon icon="mdi:account"></ha-icon>
              Logged-in User
            </span>
            <span class="field-value">${r}</span>
          </div>
          <div class="field-row">
            <span class="field-label">
              <ha-icon icon="mdi:identifier"></ha-icon>
              User ID
            </span>
            <span class="field-value mono small muted">${s}</span>
          </div>
        </div>

        <div class="field-group">
          <div class="field-row">
            <span class="field-label">
              <ha-icon icon="mdi:fingerprint"></ha-icon>
              Device ID
            </span>
            <span class="field-value mono small">${t}</span>
          </div>

          <div class="field-row">
            <span class="field-label">
              <ha-icon icon="mdi:tag-text"></ha-icon>
              Display Name
            </span>
            <div class="field-value">
              ${this._editingName?o`
                  <div class="inline-edit-row">
                    <input
                      class="inline-input"
                      .value=${this._deviceName}
                      @input=${i=>this._deviceName=i.target.value}
                      @keydown=${i=>{i.key==="Enter"&&this._saveDeviceName(),i.key==="Escape"&&this._cancelEditName()}}
                      placeholder="e.g. Kitchen Tablet"
                    />
                    <ha-button @click=${this._saveDeviceName}>Save</ha-button>
                    <ha-button appearance="plain" @click=${this._cancelEditName}>Cancel</ha-button>
                  </div>
                `:o`
                  <div class="inline-edit-row">
                    <span>${this._deviceName||o`<em class="muted">Not set</em>`}</span>
                    <ha-icon-button
                      .label=${"Edit display name"}
                      @click=${()=>{this._editingName=true}}
                    ><ha-icon icon="mdi:pencil"></ha-icon></ha-icon-button>
                  </div>
                  ${this._kioskName&&this._kioskName!==this._deviceName.trim()?o`
                    <div class="inline-edit-row">
                      <span class="muted small">Kiosk Satellite calls this kiosk "${this._kioskName}". Its LCARdS apps find this dashboard by the LCARdS name.</span>
                      <ha-button appearance="plain" size="s" @click=${this._useKioskName}>Use kiosk name</ha-button>
                    </div>
                  `:""}
                `}
            </div>
          </div>

          <div class="field-row">
            <span class="field-label">
              <ha-icon icon="mdi:clock-outline"></ha-icon>
              Last Seen
            </span>
            <span class="field-value">${a}</span>
          </div>

          <div class="field-row">
            <span class="field-label">
              <ha-icon icon="mdi:web"></ha-icon>
              User Agent
            </span>
            <span class="field-value mono small wrap">${e?.userAgent??navigator.userAgent}</span>
          </div>
        </div>

      </lcards-form-section>
    `}_renderUsersSection(){return o`
      <lcards-form-section
        header="Users with Scoped Settings"
        icon="mdi:account-group"
        description="Home Assistant users who have stored per-user sound or other overrides."
        ?expanded=${false}
        ?outlined=${true}>

        <div class="section-actions">
          <ha-button @click=${this._loadUsers}>
            <ha-icon slot="start" icon="mdi:refresh"></ha-icon>
            Refresh
          </ha-button>
        </div>

        ${this._loading?o`
          <div class="loading-row">
            <ha-spinner size="small"></ha-spinner>
            Loading users…
          </div>
        `:this._users.length===0?o`
          <div class="empty-state">
            <ha-icon icon="mdi:account-off-outline"></ha-icon>
            <p>No per-user overrides stored yet.</p>
          </div>
        `:o`
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Stored Keys</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${this._users.map(e=>{const t=this._userName(e.id),a=this._confirmDeleteUserId===e.id;return o`
                    <tr class="${a?"confirming":""}">
                      <td>
                        <div class="user-cell">
                          ${t?o`<span class="user-display-name">${t}</span>`:o`<em class="muted">Unknown user</em>`}
                          <span class="mono small muted">${e.id}</span>
                        </div>
                      </td>
                      <td class="key-count">${e.data?.key_count??0}</td>
                      <td class="actions-cell">
                        ${a?o`
                            <div class="inline-confirm">
                              <ha-icon icon="mdi:alert"></ha-icon>
                              <span>Clear all overrides for <strong>${t??e.id}</strong>?</span>
                              <div class="confirm-actions">
                                <ha-button class="danger-btn" variant="danger" @click=${this._executeDeleteUser}>Delete</ha-button>
                                <ha-button appearance="plain" @click=${this._cancelDeleteUser}>Cancel</ha-button>
                              </div>
                            </div>
                          `:o`
                            <ha-icon-button
                              class="danger-icon"
                              .label=${"Clear all overrides for this user"}
                              @click=${()=>this._startDeleteUser(e.id)}
                            ><ha-icon icon="mdi:delete"></ha-icon></ha-icon-button>
                          `}
                      </td>
                    </tr>
                  `})}
              </tbody>
            </table>
          </div>
        `}
      </lcards-form-section>
    `}_renderDevicesSection(){return o`
      <lcards-form-section
        header="Registered Devices"
        icon="mdi:devices"
        description="Browsers/devices that have registered a device identity or device-level overrides."
        ?expanded=${false}
        ?outlined=${true}>

        <div class="section-actions">
          <ha-button @click=${this._loadDevices}>
            <ha-icon slot="start" icon="mdi:refresh"></ha-icon>
            Refresh
          </ha-button>
        </div>

        ${this._loading?o`
          <div class="loading-row">
            <ha-spinner size="small"></ha-spinner>
            Loading devices…
          </div>
        `:this._devices.length===0?o`
          <div class="empty-state">
            <ha-icon icon="mdi:laptop-off"></ha-icon>
            <p>No device registrations stored yet.</p>
          </div>
        `:o`
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Display Name</th>
                  <th>Device ID</th>
                  <th>Last Seen</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${this._devices.map(e=>{const t=e.data?.[st],a=this._renamingDeviceId===e.id,r=this._confirmDeleteDeviceId===e.id;return o`
                    <tr class="${a||r?"confirming":""}">
                      <td>
                        ${a?o`
                            <div class="inline-edit-row">
                              <input
                                class="inline-input"
                                .value=${this._renameValue}
                                @input=${s=>this._renameValue=s.target.value}
                                @keydown=${s=>{s.key==="Enter"&&this._executeRenameDevice(),s.key==="Escape"&&this._cancelRenameDevice()}}
                                placeholder="Device name…"
                              />
                              <ha-button @click=${this._executeRenameDevice}>Save</ha-button>
                              <ha-button appearance="plain" @click=${this._cancelRenameDevice}>Cancel</ha-button>
                            </div>
                          `:o`<span>${t??o`<em class="muted">Unnamed</em>`}</span>`}
                      </td>
                      <td class="mono small">${e.id}</td>
                      <td>${this._formatDate(e.data?.[Rt])}</td>
                      <td class="actions-cell">
                        ${r?o`
                            <div class="inline-confirm">
                              <ha-icon icon="mdi:alert"></ha-icon>
                              <span>Remove <strong>${t??e.id}</strong>?</span>
                              <div class="confirm-actions">
                                <ha-button class="danger-btn" variant="danger" @click=${this._executeDeleteDevice}>Delete</ha-button>
                                <ha-button appearance="plain" @click=${this._cancelDeleteDevice}>Cancel</ha-button>
                              </div>
                            </div>
                          `:o`
                            <ha-icon-button
                              .label=${"Rename device"}
                              @click=${()=>this._startRenameDevice(e.id,t)}
                            ><ha-icon icon="mdi:pencil"></ha-icon></ha-icon-button>
                            <ha-icon-button
                              class="danger-icon"
                              .label=${"Remove device record"}
                              @click=${()=>this._startDeleteDevice(e.id)}
                            ><ha-icon icon="mdi:delete"></ha-icon></ha-icon-button>
                          `}
                      </td>
                    </tr>
                  `})}
              </tbody>
            </table>
          </div>
        `}
      </lcards-form-section>
    `}static get styles(){return[N,T`
      :host {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: hidden;
      }



      /* ── Banners ── */
      .banner {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        padding: 10px 14px;
        border-radius: var(--ha-border-radius-md);
        font-size: 0.9em;
        flex-shrink: 0;
        margin-bottom: 8px;
      }
      .banner ha-button { margin-left: auto; }

      /* ── Section header actions ── */
      .section-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        padding-bottom: 8px;
      }

      /* ── Field groups ── */
      .field-group {
        display: flex;
        flex-direction: column;
        padding: 8px 0;
        border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 40%, transparent);
      }
      .field-group:last-child { border-bottom: none; }

      .field-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 5px 0;
      }

      .field-label {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 150px;
        font-size: 0.8em;
        color: var(--secondary-text-color);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        flex-shrink: 0;
        padding-top: 2px;
      }
      .field-label ha-icon {
        --mdc-icon-size: 16px;
        color: var(--primary-color);
      }

      .field-value {
        flex: 1;
        font-size: 0.9em;
        color: var(--primary-text-color);
        word-break: break-all;
      }
      .field-value.wrap { word-break: break-word; }

      /* ── Inline edit ── */
      .inline-edit-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .inline-input {
        flex: 1;
        min-width: 160px;
        background: var(--input-fill-color, rgba(255,255,255,0.05));
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-sm);
        color: var(--primary-text-color);
        padding: 5px 8px;
        font-size: 0.9em;
        outline: none;
      }
      .inline-input:focus {
        border-color: var(--primary-color);
      }

      /* ── Tables ── */
      .table-wrapper {
        overflow-x: auto;
      }

      .data-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.85em;
      }

      .data-table th {
        text-align: left;
        padding: 6px 8px;
        font-size: 0.85em;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
        font-weight: var(--ha-font-weight-medium);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      }

      .data-table td {
        padding: 6px 8px;
        border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 40%, transparent);
        vertical-align: middle;
      }

      .data-table tr:last-child td { border-bottom: none; }

      .data-table tr:hover td {
        background: var(--secondary-background-color, rgba(255,255,255,0.04));
      }

      .data-table tr.confirming td {
        background: color-mix(in srgb, var(--error-color, #f44336) 6%, transparent);
      }

      /* User cell: stacked display name + ID */
      .user-cell {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .user-display-name {
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
      }

      .key-count {
        text-align: center;
        color: var(--secondary-text-color);
      }

      .actions-cell {
        white-space: nowrap;
        text-align: right;
      }

      /* ── Inline confirm strip ── */
      .inline-confirm {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        background: color-mix(in srgb, var(--error-color, #f44336) 10%, transparent);
        border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--error-color, #f44336) 30%, transparent);
        border-radius: var(--ha-border-radius-md);
        font-size: 0.85em;
        flex-wrap: wrap;
      }
      .inline-confirm ha-icon {
        color: var(--error-color, #f44336);
        flex-shrink: 0;
      }
      .inline-confirm span { flex: 1; }
      .confirm-actions {
        display: flex;
        gap: 8px;
        margin-left: auto;
      }
      .danger-icon {
        color: var(--error-color, #f44336);
      }

      /* ── Loading / empty ── */
      .loading-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 24px;
        color: var(--secondary-text-color);
        justify-content: center;
      }

      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 32px 24px;
        text-align: center;
        color: var(--secondary-text-color);
        gap: 8px;
      }
      .empty-state ha-icon { --mdc-icon-size: 40px; opacity: 0.4; }
      .empty-state p { margin: 0; font-size: 0.9em; }

      /* ── Utilities ── */
      .mono { font-family: monospace; }
      .small { font-size: 0.75em; }
      .muted { color: var(--secondary-text-color); font-style: italic; }
    `]}};b(Ze,"LCARdsUsersDevicesTab");let Ke=Ze;customElements.get("lcards-users-devices-tab")||customElements.define("lcards-users-devices-tab",Ke);const $t=Object.freeze([{value:"text",label:"Simple text",desc:"A message over the dashboard, in your font and colours",picture:"mode-text",icon:"mdi:format-text"},{value:"card",label:"Custom card",desc:"Any Home Assistant card, from its YAML",picture:"mode-card",icon:"mdi:card-outline"},{value:"borg",label:"Resistance is Futile",desc:"The Borg assimilate the dashboard, and leave on reconnect",picture:"mode-borg",icon:"mdi:cube-outline"}]),xt=Object.freeze([{value:"borg-assimilation",label:"Tendrils",desc:"Tendrils overrun the screen and a cube emerges",picture:"scene-tendrils",icon:"mdi:vector-polyline"},{value:"borg-assault",label:"Assault",desc:"A cube cuts the dashboard apart or blasts it",picture:"scene-assault",icon:"mdi:cube-scan"},{value:"borg-queen",label:"Queen",desc:"The Queen docks into the dashboard, drones in alcoves",picture:"scene-queen",icon:"mdi:account-supervisor-circle"}]);Object.freeze([...new Set([...$t,...xt].map(p=>p.picture))]);function Ca(p){return xe(`/lcards/images/connectivity/${p}.webp`)}b(Ca,"connectivityPicture");function Aa(p,e,t,a){if(p.key==="Enter"||p.key===" "){p.preventDefault(),p.currentTarget.getAttribute("aria-checked")!=="true"&&a(e[t].value);return}const r=p.key==="ArrowRight"||p.key==="ArrowDown"?1:p.key==="ArrowLeft"||p.key==="ArrowUp"?-1:0;if(!r)return;p.preventDefault();const s=(t+r+e.length)%e.length;p.currentTarget.parentElement?.children[s]?.focus(),a(e[s].value)}b(Aa,"onTileKey");function He({tiles:p,value:e,label:t,onPick:a}){return o`
        <div class="picture-tiles" role="radiogroup" aria-label=${t}>
            ${p.map((r,s)=>{const i=r.value===e;return o`
                    <div
                        class="picture-tile ${i?"selected":""}"
                        role="radio"
                        aria-checked=${i?"true":"false"}
                        tabindex=${i||!p.some(n=>n.value===e)&&s===0?"0":"-1"}
                        data-value=${r.value}
                        title=${r.desc}
                        @click=${()=>{r.value!==e&&a(r.value)}}
                        @keydown=${n=>Aa(n,p,s,a)}>
                        <img class="picture-tile-picture" src=${Ca(r.picture)} alt="" loading="lazy"
                            @error=${n=>{n.target.replaceWith(Object.assign(document.createElement("ha-icon"),{icon:r.icon}))}}>
                        <span class="picture-tile-title">${r.label}</span>
                        <span class="picture-tile-summary">${r.desc}</span>
                    </div>
                `})}
        </div>
    `}b(He,"renderPictureTiles");const Ta=T`
    .picture-tiles {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
        gap: var(--ha-space-3);
        max-width: 720px;
    }
    .picture-tile {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        padding: 0 0 var(--ha-space-2);
        text-align: start;
        cursor: pointer;
        overflow: hidden;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-lg);
    }
    .picture-tile:hover,
    .picture-tile:focus-visible {
        border-color: var(--primary-color);
        outline: none;
    }
    .picture-tile.selected {
        border: var(--ha-border-width-md) solid var(--primary-color);
    }
    .picture-tile-title,
    .picture-tile-summary {
        padding: 0 var(--ha-space-2);
    }
    .picture-tile-title {
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
    }
    .picture-tile.selected .picture-tile-title {
        color: var(--primary-color);
    }
    .picture-tile-summary {
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
    }
    .picture-tile-picture {
        display: block;
        width: 100%;
        aspect-ratio: 16 / 9;
        object-fit: cover;
        background: black;
    }
    .picture-tile > ha-icon {
        --mdc-icon-size: 32px;
        align-self: center;
        display: flex;
        align-items: center;
        aspect-ratio: 16 / 9;
        color: var(--secondary-text-color);
    }
`;function Ea({onEnd:p,label:e="End test",startEl:t}){const a=document.createElement("div");a.dataset.lcardsTestEscape="true",Object.assign(a.style,{position:"fixed",left:"50%",bottom:"24px",transform:"translateX(-50%)",zIndex:"9200",display:"flex",alignItems:"center",gap:"12px",padding:"8px 14px 8px 8px",borderRadius:"999px",background:"var(--card-background-color, rgba(20, 20, 20, 0.92))",boxShadow:"var(--ha-box-shadow-l, 0 4px 16px rgba(0, 0, 0, 0.5))",font:'14px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',color:"var(--primary-text-color, #fff)"});const r=document.createElement("button");r.type="button",r.textContent=e,Object.assign(r.style,{padding:"8px 18px",border:"0",borderRadius:"999px",cursor:"pointer",background:"var(--primary-color, #03a9f4)",color:"var(--text-primary-color, #fff)",font:'600 15px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'});const s=document.createElement("span");s.textContent="or press Esc",s.style.opacity="0.75",a.append(r,s);let i=false;const n=b(()=>{i||p()},"end"),l=b(d=>{(d.key==="Escape"||d.key==="Esc"||d.keyCode===27)&&(d.preventDefault(),d.stopPropagation(),n())},"onKey");return r.addEventListener("click",d=>{d.stopPropagation(),n()}),a.addEventListener("pointerdown",d=>d.stopPropagation()),window.addEventListener("keydown",l,true),document.addEventListener("keydown",l,true),Pt(a,t),requestAnimationFrame(()=>{i||r.focus({preventScroll:true})}),()=>{i=true,window.removeEventListener("keydown",l,true),document.removeEventListener("keydown",l,true),a.remove()}}b(Ea,"showTestEscape");const La=[{id:"attack",label:"Attack",icon:"mdi:target"},{id:"scene",label:"Alcoves and tendrils",icon:"mdi:account-group-outline"},{id:"tendrils",label:"Tendrils",icon:"mdi:vector-polyline"},{id:"docking",label:"Docking",icon:"mdi:connection"},{id:"look",label:"Look",icon:"mdi:eye-outline"},{id:"signal",label:"Signal corruption",icon:"mdi:sine-wave"},{id:"colours",label:"Colours",icon:"mdi:palette"}],bt=o`<div class="hint">The YAML of any card, as on a dashboard: for example <code>type: markdown</code>, then <code>content: "# Offline"</code> on the next line.</div>`,Oa=[{value:"300",label:"Light (300)"},{value:"400",label:"Regular (400)"},{value:"500",label:"Medium (500)"},{value:"600",label:"Semi-bold (600)"},{value:"700",label:"Bold (700)"}],Na={key:"mode",not_in:["borg"]},Ma=[{value:"uppercase",label:"UPPERCASE"},{value:"capitalize",label:"Title Case"},{value:"none",label:"None"}],_t={text:$e,color:we,font:ye,size:_e,weight:be,transform:fe},Va={text:ve,color:ge,font:me,size:ue,weight:pe,transform:he},j=class j2 extends L{constructor(){super(),this.hass=void 0,this._scope="user",this._scopeInfo={scope:"user",userId:null,deviceId:null,isAdminTarget:false},this._scopeChosen=false,this._editConfig=null,this._contentYaml="",this._contentYamlError=null,this._reconnectedContentYaml="",this._reconnectedContentYamlError=null,this._loading=false,this._saving=false,this._error=null,this._testActive=false,this._scopedValues=null,this._scopedLoading=false,this._loadGeneration=0,this._isDirty=false,this._subTab="overlay",this._remoteUpdatePending=false,this._reloadSent=null,this._dirtyServiceKeys=new Set,this._boundHandleOverlayDismiss=()=>{this._testActive=false},this._boundBorgChanged=e=>{!e.detail?.assimilated&&this._editConfig?.message?.mode==="borg"&&(this._testActive=false)},this._removeTestEscape=null,this._boundHandleRemoteConfigChange=()=>this._handleRemoteConfigChange()}willUpdate(e){if(e.has("hass")&&this.hass?.user&&!this._scopeChosen){this._scopeChosen=true;const t=zt(this.hass);t!==this._scope&&(this._scope=t,this._scopeInfo={...this._scopeInfo,scope:t},this._scopedValues&&(this._editConfig=this._buildEffectiveConfig()))}}connectedCallback(){super.connectedCallback(),this._loadConfig(),document.addEventListener("lcards-connection-overlay-dismissed",this._boundHandleOverlayDismiss),window.addEventListener("lcards-borg-changed",this._boundBorgChanged),document.addEventListener("lcards-connection-config-changed",this._boundHandleRemoteConfigChange)}disconnectedCallback(){super.disconnectedCallback(),this._removeTestEscape?.(),this._removeTestEscape=null,window.removeEventListener("lcards-borg-changed",this._boundBorgChanged),document.removeEventListener("lcards-connection-overlay-dismissed",this._boundHandleOverlayDismiss),document.removeEventListener("lcards-connection-config-changed",this._boundHandleRemoteConfigChange)}async _loadScopedValues(e=false,t=null){const a=window.lcards?.core?.scopedSettingsService;if(!a||!e&&this._scopedLoading||!window.lcards?.core?.integrationService?.available)return;this._scopedLoading=true;const r=++this._loadGeneration,s=t??this._scopeInfoOpts();c.debug("[ConnectivityTab] _loadScopedValues start",{gen:r,force:e,opts:s});try{const i=await Promise.all(Ae.map(n=>a.readAllScopes(n,null,s)));if(r!==this._loadGeneration){c.debug("[ConnectivityTab] _loadScopedValues discarded (gen mismatch)",{gen:r,current:this._loadGeneration});return}this._scopedValues=Object.fromEntries(Ae.map((n,l)=>[n,i[l]])),c.debug("[ConnectivityTab] _loadScopedValues complete",{gen:r,enabled:this._scopedValues[I]})}catch(i){c.warn("[ConnectivityTab] Failed to load scope data:",i),r===this._loadGeneration&&(this._scopedValues=null)}finally{r===this._loadGeneration&&(this._scopedLoading=false)}}_scopeInfoOpts(){return{...this._scopeInfo.userId?{targetUserId:this._scopeInfo.userId}:{},...this._scopeInfo.deviceId?{targetDeviceId:this._scopeInfo.deviceId}:{}}}_buildEffectiveConfig(){const e=this._scopedValues,t=this._defaultConfig(),a=this._scope,r=b((s,i)=>e?.[s]?.[a]??e?.[s]?.global??i,"r");return{enabled:r(I,t.enabled),dismiss:r(J,t.dismiss),position:r(Ne,t.position),width:r(Oe,t.width),height:r(Le,t.height),content:r(ne,t.content),layers:r(Ee,t.layers),disconnect_delay_ms:r(Q,t.disconnect_delay_ms),message:{mode:r(Te,t.message.mode),text:r($e,t.message.text),color:r(we,t.message.color),font:r(ye,t.message.font),size:r(_e,t.message.size),weight:r(be,t.message.weight),transform:r(fe,t.message.transform),borgLayers:r(W,t.message.borgLayers)},reconnected:{enabled:r(K,t.reconnected.enabled),text:r(ve,t.reconnected.text),color:r(ge,t.reconnected.color),auto_dismiss_seconds:r(q,t.reconnected.auto_dismiss_seconds),font:r(me,t.reconnected.font),size:r(ue,t.reconnected.size),weight:r(pe,t.reconnected.weight),transform:r(he,t.reconnected.transform),content:r(Y,t.reconnected.content)}}}_loadConfig(){return this._loadConfigPromise??=this._doLoadConfig().finally(()=>{this._loadConfigPromise=null}),this._loadConfigPromise}async _doLoadConfig(){this._loading=true,this._error=null;try{const e=window.lcards?.core?.integrationService;if(e&&!e.isReady&&await e.onReady(),!this.isConnected)return;if(!e?.available){this._editConfig=this._defaultConfig();return}if(await this._loadScopedValues(true),!this._scopedValues&&this._scopedLoading)return;if(!this._scopedValues)throw new Error("scoped settings read failed");this._editConfig=this._buildEffectiveConfig(),this._isDirty=false;const t=this._editConfig;this._contentYaml=t.content?x.dump(t.content,{indent:2}):"",this._reconnectedContentYaml=t.reconnected?.content?x.dump(t.reconnected.content,{indent:2}):"",await window.lcards?.connectionOverlay?.loadConfig()}catch(e){c.warn("[ConnectivityTab] Config load failed:",e),this._error="Could not load settings from server.",this._editConfig=this._defaultConfig(),this._contentYaml="",this._reconnectedContentYaml=""}finally{this._loading=false}}async _saveConfig(){if(!this._editConfig)return;const e=this._scope,t=this._scopeInfoOpts(),a=this._editConfig.message?.mode??"text";let r=null,s=null;if(a==="card"){if(this._contentYaml?.trim())try{r=x.load(this._contentYaml),this._contentYamlError=null}catch(n){this._contentYamlError=`Invalid YAML: ${n.message}`;return}if(this._reconnectedContentYaml?.trim())try{s=x.load(this._reconnectedContentYaml),this._reconnectedContentYamlError=null}catch(n){this._reconnectedContentYamlError=`Invalid YAML: ${n.message}`;return}}const i=this._buildSparseConfig(this._editConfig,r,s);this._saving=true,this._error=null,c.debug("[ConnectivityTab] _saveConfig start",{savedScope:e,savedOpts:t,dirtyKeys:[...this._dirtyServiceKeys]});try{if(await window.lcards?.connectionOverlay?.saveConfig(i,e,t)===false){this._error=this._writeErrorText(e,"Could not save settings.");return}c.debug("[ConnectivityTab] _saveConfig write complete — force-reloading"),this._scopedValues=null,await this._loadScopedValues(true,t),c.debug("[ConnectivityTab] _saveConfig reload complete",{enabledSv:this._scopedValues?.[I],scope:this._scope}),this._editConfig=this._buildEffectiveConfig(),this._isDirty=false,this._dirtyServiceKeys=new Set;const l=this._editConfig;this._contentYaml=l.content?x.dump(l.content,{indent:2}):"",this._reconnectedContentYaml=l.reconnected?.content?x.dump(l.reconnected.content,{indent:2}):""}catch(n){c.warn("[ConnectivityTab] Config save failed:",n),this._error="Could not save settings."}finally{this._saving=false}}_writeErrorText(e,t){return e==="global"&&!Ce(this.hass)?Qe:t}async _resetScope(){const e=this._scope,t=this._scopeInfoOpts();this._saving=true,this._error=null;try{if(await window.lcards?.connectionOverlay?.clearConfig(e,t)===false){this._error=this._writeErrorText(e,"Could not reset settings.");return}this._scopedValues=null,await this._loadScopedValues(true,t),this._editConfig=this._buildEffectiveConfig(),this._isDirty=false,this._dirtyServiceKeys=new Set;const r=this._editConfig;this._contentYaml=r.content?x.dump(r.content,{indent:2}):"",this._reconnectedContentYaml=r.reconnected?.content?x.dump(r.reconnected.content,{indent:2}):""}catch(a){c.warn("[ConnectivityTab] Config reset failed:",a),this._error="Could not reset settings."}finally{this._saving=false}}async _reloadAllDevices(){const e=this.hass?.connection;if(e){this._saving=true,this._error=null;try{await e.sendMessagePromise({type:"lcards/fire_event",action:"reload_connection_config"}),c.info("[ConnectivityTab] Broadcast reload sent to all connected devices"),this._reloadSent="config",setTimeout(()=>{this._reloadSent=null},2e3)}catch(t){c.warn("[ConnectivityTab] Failed to broadcast reload:",t),this._error="Could not broadcast reload: requires admin access."}finally{this._saving=false}}}async _reloadAllPages(){const e=this.hass?.connection;if(e){this._saving=true,this._error=null;try{await e.sendMessagePromise({type:"lcards/fire_event",action:"reload"}),c.info("[ConnectivityTab] Broadcast page reload sent to all devices"),this._reloadSent="pages",setTimeout(()=>{this._reloadSent=null},2e3)}catch(t){c.warn("[ConnectivityTab] Failed to broadcast page reload:",t),this._error="Could not broadcast page reload: requires admin."}finally{this._saving=false}}}_handleRemoteConfigChange(){if(this._isDirty)this._remoteUpdatePending=true;else{const e=this._scopeInfoOpts();this._loadScopedValues(false,e).then(()=>{this._editConfig=this._buildEffectiveConfig()}).catch(()=>{})}}_applyRemoteUpdate(){this._isDirty=false,this._dirtyServiceKeys=new Set,this._remoteUpdatePending=false;const e=this._scopeInfoOpts();this._loadScopedValues(true,e).then(()=>{this._editConfig=this._buildEffectiveConfig()}).catch(()=>{})}_discardChanges(){this._isDirty=false,this._dirtyServiceKeys=new Set,this._editConfig=this._buildEffectiveConfig();const e=this._editConfig;this._contentYaml=e.content?x.dump(e.content,{indent:2}):"",this._reconnectedContentYaml=e.reconnected?.content?x.dump(e.reconnected.content,{indent:2}):""}async _clearScopedValue(e){const t=window.lcards?.core?.scopedSettingsService;if(!t)return;const a=this._scope,r=this._scopeInfoOpts();this._saving=true;try{await t.clear(e,a,r),this._scopedValues=null,await this._loadScopedValues(true,r),this._editConfig=this._buildEffectiveConfig();const s=this._editConfig;this._contentYaml=s.content?x.dump(s.content,{indent:2}):"",this._reconnectedContentYaml=s.reconnected?.content?x.dump(s.reconnected.content,{indent:2}):"",await window.lcards?.connectionOverlay?.loadConfig()}catch(s){c.warn("[ConnectivityTab] Failed to clear field override:",s)}finally{this._saving=false}}_defaultConfig(){return{enabled:false,dismiss:true,position:"center",width:"auto",height:"auto",disconnect_delay_ms:2500,message:{text:"Connection Lost",color:"var(--error-color)",mode:"text",font:"Antonio",size:42,weight:"400",transform:"uppercase",borgLayers:{canvas:{preset:"borg-assimilation"},backdrop:{preset:"saturate",amount:"200%"},color:{preset:"color-tint",color:"rgba(0,60,0,0.25)"},paletteHue:110,fontSwap:true}},reconnected:{enabled:true,text:"Connection Established",color:"var(--primary-color)",auto_dismiss_seconds:3,font:"Antonio",size:42,weight:"400",transform:"uppercase",content:null},layers:{backdrop:null,color:{preset:"color-tint",color:"rgba(0,0,0,0.55)"},canvas:{preset:"static",opacity:.55}},content:null}}_parseYamlContent(){if(!this._contentYaml?.trim())return null;try{return x.load(this._contentYaml)}catch{return null}}_parseReconnectedYamlContent(){if(!this._reconnectedContentYaml?.trim())return null;try{return x.load(this._reconnectedContentYaml)}catch{return null}}updated(e){super.updated?.(e),e.has("_testActive")&&(this._testActive&&!this._removeTestEscape?this._removeTestEscape=Ea({onEnd:b(()=>this._handleTestHide(),"onEnd"),startEl:this}):!this._testActive&&this._removeTestEscape&&(this._removeTestEscape(),this._removeTestEscape=null))}_handleTestShow(){const e=this._editConfig?.message?.mode??"text";if(e==="borg"){const s=Ft(this._editConfig?.message?.borgLayers);window.lcards?.core?.borgAssimilationManager?.assimilate(s),this._testActive=true;return}const t=e==="card"?this._parseYamlContent():null,a=e==="card"?this._parseReconnectedYamlContent():null,r={...this._editConfig,content:t,reconnected:{...this._editConfig?.reconnected??{},content:a}};window.lcards?.connectionOverlay?.showWith(r),this._testActive=true}_handleTestHide(){if((this._editConfig?.message?.mode??"text")==="borg"){window.lcards?.core?.borgAssimilationManager?.deassimilate(),this._testActive=false;return}window.lcards?.connectionOverlay?.hide(),this._testActive=false}_handleTestReconnect(){const e=this._editConfig?.message?.mode??"text";if(e==="borg"){window.lcards?.core?.borgAssimilationManager?.deassimilate(),this._testActive=false;return}const t=e==="card"?this._parseYamlContent():null,a=e==="card"?this._parseReconnectedYamlContent():null,r={...this._editConfig,content:t,reconnected:{...this._editConfig?.reconnected??{},content:a}};window.lcards?.connectionOverlay?.simulateReconnect(r)}_set(e,t){const a=e.split("."),r=JSON.parse(JSON.stringify(this._editConfig??this._defaultConfig()));let s=r;for(let l=0;l<a.length-1;l++){const d=a[l];if(d==="__proto__"||d==="constructor"||d==="prototype")return;(s[d]==null||typeof s[d]!="object")&&(s[d]={}),s=s[d]}const i=a[a.length-1];if(i==="__proto__"||i==="constructor"||i==="prototype")return;s[i]=t,this._editConfig=r,this._isDirty=true;const n=e.startsWith("layers")?Ee:j2._PATH_TO_KEY[e]??null;n&&this._dirtyServiceKeys.add(n)}_buildSparseConfig(e,t,a){const r=this._dirtyServiceKeys,s=e,i={},n=[[I,"enabled"],[J,"dismiss"],[Ne,"position"],[Oe,"width"],[Le,"height"],[Q,"disconnect_delay_ms"],[Ee,"layers"]];for(const[h,g]of n)r.has(h)&&(i[g]=s[g]);r.has(ne)&&(i.content=t);const d=[[Te,"mode"],[$e,"text"],[we,"color"],[ye,"font"],[_e,"size"],[be,"weight"],[fe,"transform"],[W,"borgLayers"]].filter(([h])=>r.has(h));if(d.length){i.message={};for(const[,h]of d)i.message[h]=s.message?.[h]}const f=[[K,"enabled"],[ve,"text"],[ge,"color"],[q,"auto_dismiss_seconds"],[me,"font"],[ue,"size"],[pe,"weight"],[he,"transform"]].filter(([h])=>r.has(h));if(f.length||r.has(Y)){i.reconnected={};for(const[,h]of f)i.reconnected[h]=s.reconnected?.[h];r.has(Y)&&(i.reconnected.content=a)}return i}_resolvePath(e){return e.split(".").reduce((t,a)=>t?.[a],this._editConfig)}_getLayerPreset(e,t="layers"){return this._resolvePath(t)?.[e]?.preset??"__none__"}_getLayerParam(e,t,a="layers"){return this._resolvePath(a)?.[e]?.[t]??""}_setLayerPreset(e,t,a="layers"){if(t==="__none__")this._set(`${a}.${e}`,null);else{const r=this._resolvePath(a)?.[e]??{};if(r.preset===t)return;const s=new Set((this._getSlotPresets(e).find(n=>n.name===t)?.params_schema??[]).map(n=>n.key)),i=Object.fromEntries(Object.entries(r).filter(([n,l])=>n!=="preset"&&s.has(n)&&l!==void 0&&l!==""));this._set(`${a}.${e}`,{preset:t,...i})}}_setLayerParam(e,t,a,r="layers"){const s=this._resolvePath(r)?.[e]??{};this._set(`${r}.${e}`,{...s,[t]:a})}async _handleScopeChange(e){const t=e.detail??{},a=t.scope??"user";if(this._scopeChosen=true,this._scope=a,this._scopeInfo={scope:a,userId:t.userId??null,deviceId:t.deviceId??null,isAdminTarget:t.isAdminTarget??false},this._isDirty=false,this._dirtyServiceKeys=new Set,this._scopedValues=null,await this._loadScopedValues(true),!this.isConnected||!this._scopedValues||this._isDirty)return;this._editConfig=this._buildEffectiveConfig();const r=this._editConfig;this._contentYaml=r.content?x.dump(r.content,{indent:2}):"",this._reconnectedContentYaml=r.reconnected?.content?x.dump(r.reconnected.content,{indent:2}):""}render(){if(this._loading||!this._editConfig&&!this._error)return o`<div class="loading">Loading settings…</div>`;const e=this._editConfig??this._defaultConfig(),t=e.message?.mode??"text",a=e.reconnected?.enabled??false,r=this._scopedValues,s=this._scope,i=this._scopeInfo?.isAdminTarget??false,n=b(v=>(r?.[v]?.[s]??null)!==null,"hasOverride"),l=b(v=>s!=="global"&&(r?.[v]?.global??null)!==null,"hasGlobal"),d=b(v=>!r||this._scopedLoading?w:n(v)?ee(s,i):l(v)?ee("global",i):w,"fieldBadge"),u=b(v=>n(v)?o`<ha-icon-button
              .label=${"Clear override"}
              style="--ha-icon-button-size:32px; --mdc-icon-size:18px;"
              @click=${()=>this._clearScopedValue(v)}
            ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>`:w,"fieldClearBtn"),f=Ae.some(v=>n(v)),h={cfg:e,messageMode:t,reconnectedEnabled:a,fieldBadge:d,fieldClearBtn:u},g=[{id:"overlay",label:"Overlay",icon:"mdi:monitor-shimmer"},{id:"effects",label:"Effects",icon:"mdi:layers-triple"},{id:"behaviour",label:"Behaviour",icon:"mdi:tune-variant"}];return o`
          <div class="studio-layout">

            ${this._error?o`
              <div class="banner warning">
                <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                ${this._error}
              </div>
            `:""}

            ${this._remoteUpdatePending?o`
              <div class="banner info">
                <ha-icon icon="mdi:information-outline"></ha-icon>
                Settings were updated from another device.
                <ha-button @click=${this._applyRemoteUpdate}>Discard edits &amp; refresh</ha-button>
              </div>
            `:""}

          <div class="scrollable-body">

            <!-- ── What it is, the scope, and the master switch ───────── -->
            <lcards-message type="info">
              Shows a full-screen overlay when the browser loses its connection to Home Assistant (useful for kiosks).
              Try it with <em>Simulate disconnect</em> below.
            </lcards-message>

            <div class="head-row">
              <lcards-scope-selector
                .hass=${this.hass}
                showGlobal
                ?disabled=${this._saving||this._loading}
                @scope-changed=${this._handleScopeChange}>
              </lcards-scope-selector>
              <div class="enable-row">
                <ha-switch
                  .checked=${!!e.enabled}
                  @change=${v=>this._set("enabled",v.target.checked)}>
                  Enable connection overlay
                </ha-switch>
                ${d(I)}
                ${u(I)}
              </div>
            </div>

            <ha-tab-group @wa-tab-show=${this._handleSubTabChange}>
              ${g.map(v=>o`
                <ha-tab-group-tab value=${v.id} ?active=${this._subTab===v.id}>
                  <ha-icon icon=${v.icon}></ha-icon>
                  ${v.label}
                </ha-tab-group-tab>
              `)}
            </ha-tab-group>

            <div class="tab-panel">
              ${this._subTab==="effects"?this._renderEffectsTab(h):this._subTab==="behaviour"?this._renderBehaviourTab(h):this._renderOverlayTab(h)}
            </div>

          </div>

          ${this._renderActionBar(f)}
          </div>
        `}_handleSubTabChange(e){const t=e.target?.activeTab?.getAttribute("value");t&&(this._subTab=t)}_renderOverlayTab({cfg:e,messageMode:t,reconnectedEnabled:a,fieldBadge:r,fieldClearBtn:s}){const i=this._getLayerPreset("canvas","message.borgLayers"),n=Me.includes(i)?i:Me[0],l=o`
            <lcards-form-section
              header="Display style"
              icon="mdi:monitor-shimmer"
              description="What shows while the connection is lost."
              ?expanded=${true}
              ?outlined=${true}>
              ${He({tiles:$t,value:t,label:"Display style",onPick:b(d=>this._set("message.mode",d),"onPick")})}
              ${t==="borg"?o`
                <div class="tile-row-head">
                  <ha-icon icon="mdi:cube-outline"></ha-icon>
                  <span class="tile-row-title">Scene</span>
                  <span class="tile-row-hint">Which assimilation plays. The Borg leave when the connection returns.</span>
                </div>
                ${He({tiles:xt,value:n,label:"Scene",onPick:b(d=>this._setLayerPreset("canvas",d,"message.borgLayers"),"onPick")})}
              `:""}
            </lcards-form-section>`;return t==="borg"?o`
              ${l}
              ${this._renderSlotPanel("canvas","Scene settings","mdi:tune-variant","message.borgLayers",{only:Me,part:"params",note:"The assault and the Queen need a device that draws in 3D (WebGL); without it the tendrils play. Slower devices may need lower settings."})}
            `:o`
            ${l}

            ${t==="text"?o`
              <div class="section-grid">
                <lcards-form-section
                  header="Connection lost"
                  icon="mdi:wifi-off"
                  description="The message while the connection is lost."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._renderTextStyleControls(_t,e.message,"#93e1ff",r,s)}
                </lcards-form-section>

                <lcards-form-section
                  header="Connection restored"
                  icon="mdi:wifi-check"
                  description="An optional short message when the connection returns."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._renderReconnectToggle(a,r,s)}
                  <div class="${a?"":"dimmed"}">
                    ${this._renderTextStyleControls(Va,e.reconnected,"#4caf50",r,s)}
                    ${this._renderAutoDismiss(e,r,s)}
                  </div>
                </lcards-form-section>
              </div>
            `:o`
              <div class="section-grid">
                <lcards-form-section
                  header="Connection lost card"
                  icon="mdi:wifi-off"
                  description="Any Home Assistant card shown while the connection is lost."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._contentYamlError?o`
                    <div class="banner warning">
                      <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                      ${this._contentYamlError}
                    </div>
                  `:""}
                  <ha-code-editor
                    .hass=${this.hass}
                    .value=${this._contentYaml}
                    mode="yaml"
                    @value-changed=${d=>{this._contentYaml=d.detail.value,this._contentYamlError=null,this._isDirty=true,this._dirtyServiceKeys.add(ne)}}>
                  </ha-code-editor>
                  ${bt}
                  <div class="field-grid card-size">
                    <lcards-position-picker
                      .value=${e.position??"center"}
                      .label=${"Position"}
                      .helper=${"Where the card sits on the screen"}
                      @value-changed=${d=>this._set("position",d.detail.value)}>
                    </lcards-position-picker>
                    <div class="size-fields">
                      <ha-selector
                        .hass=${this.hass}
                        .required=${false}
                        .label=${"Width"}
                        .helper=${"CSS width: 400px, 40vw, auto"}
                        .selector=${{text:{}}}
                        .value=${e.width??"auto"}
                        @value-changed=${d=>this._set("width",d.detail.value)}>
                      </ha-selector>
                      <ha-selector
                        .hass=${this.hass}
                        .required=${false}
                        .label=${"Height"}
                        .helper=${"CSS height: 300px, 30vh, auto"}
                        .selector=${{text:{}}}
                        .value=${e.height??"auto"}
                        @value-changed=${d=>this._set("height",d.detail.value)}>
                      </ha-selector>
                      <div class="hint">Layout cards (grids, stacks) may need a size here.</div>
                    </div>
                  </div>
                </lcards-form-section>

                <lcards-form-section
                  header="Connection restored card"
                  icon="mdi:wifi-check"
                  description="An optional card shown briefly when the connection returns. Left empty, the Simple text style's restored message shows instead."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._renderReconnectToggle(a,r,s)}
                  <div class="${a?"":"dimmed"}">
                    ${this._reconnectedContentYamlError?o`
                      <div class="banner warning">
                        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                        ${this._reconnectedContentYamlError}
                      </div>
                    `:""}
                    <ha-code-editor
                      .hass=${this.hass}
                      .value=${this._reconnectedContentYaml}
                      mode="yaml"
                      @value-changed=${d=>{this._reconnectedContentYaml=d.detail.value,this._reconnectedContentYamlError=null,this._isDirty=true,this._dirtyServiceKeys.add(Y)}}>
                    </ha-code-editor>
                    ${bt}
                    ${this._renderAutoDismiss(e,r,s)}
                  </div>
                </lcards-form-section>
              </div>
            `}
        `}_renderEffectsTab({messageMode:e}){return e==="borg"?o`
              <div class="section-grid">
                ${this._renderSlotPanel("backdrop","Backdrop filter","mdi:image-filter-center-focus","message.borgLayers")}
                ${this._renderSlotPanel("color","Colour overlay","mdi:palette","message.borgLayers")}
                <lcards-form-section
                  header="Palette and font"
                  icon="mdi:palette-swatch"
                  description="How the dashboard itself changes while it is assimilated."
                  ?expanded=${true}
                  ?outlined=${true}>
                  <ha-selector
                    .hass=${this.hass}
                    .required=${false}
                    .label=${"Palette hue (degrees)"}
                    .helper=${"The colours shift toward this hue. 0 red · 60 yellow · 110 Borg green (default) · 180 cyan · 240 blue · 300 magenta"}
                    .selector=${{number:{min:0,max:359,step:1,mode:"slider"}}}
                    .value=${this._editConfig?.message?.borgLayers?.paletteHue??110}
                    @value-changed=${t=>this._set("message.borgLayers.paletteHue",t.detail.value)}>
                  </ha-selector>
                  <div class="switch-field">
                    <ha-switch
                      .checked=${this._editConfig?.message?.borgLayers?.fontSwap??true}
                      @change=${t=>this._set("message.borgLayers.fontSwap",t.target.checked)}>
                      Borg font
                    </ha-switch>
                    <div class="hint">The dashboard's text turns to the Borg typeface; off keeps the font and plays the rest</div>
                  </div>
                </lcards-form-section>
              </div>
            `:o`
          <lcards-message type="info">
            Full-screen effects behind and over the message while the connection is lost. Set a layer to None to leave it out.
          </lcards-message>
          <div class="section-grid">
            ${this._renderSlotPanel("canvas","Canvas effect","mdi:image-multiple")}
            ${this._renderSlotPanel("color","Colour overlay","mdi:palette")}
            ${this._renderSlotPanel("backdrop","Backdrop filter","mdi:blur")}
          </div>
        `}_renderBehaviourTab({cfg:e,fieldBadge:t,fieldClearBtn:a}){return o`
          <lcards-form-section
            header="Behaviour"
            icon="mdi:tune-variant"
            description="When the overlay shows, and whether it can be put away."
            ?expanded=${true}
            ?outlined=${true}>
            <div class="field-grid">
              <div class="control-row">
                <ha-selector
                  .hass=${this.hass}
                  .required=${false}
                  .label=${"Disconnect tolerance"}
                  .helper=${"Wait this long after a disconnect before showing it. 2000 to 5000 on phones or unsteady connections avoids false alarms."}
                  .selector=${{number:{min:0,max:3e4,step:500,mode:"box",unit_of_measurement:"ms"}}}
                  .value=${e.disconnect_delay_ms??2500}
                  @value-changed=${r=>this._set("disconnect_delay_ms",r.detail.value)}>
                </ha-selector>
                ${t(Q)}
                ${a(Q)}
              </div>
              ${yt(Na,r=>e.message?.[r])?o`<div class="switch-field">
                <div class="switch-line">
                  <ha-switch
                    .checked=${e.dismiss!==false}
                    @change=${r=>this._set("dismiss",r.target.checked)}>
                    Allow user to dismiss
                  </ha-switch>
                  ${t(J)}
                  ${a(J)}
                </div>
                <div class="hint">A tap on the overlay puts it away until the next disconnect</div>
              </div>`:o`<div class="switch-field">
                <ha-switch disabled>Allow user to dismiss</ha-switch>
                <div class="hint">Not in the Borg style: a tap ends the intro, and the assimilation stays until the connection returns.</div>
              </div>`}
            </div>
          </lcards-form-section>
        `}_renderReconnectToggle(e,t,a){return o`
          <div class="header-switch" slot="header-icons" @click=${r=>r.stopPropagation()}>
            ${t(K)}
            ${a(K)}
            <ha-switch
              .checked=${e}
              title="Show when the connection returns"
              @change=${r=>this._set("reconnected.enabled",r.target.checked)}>
              Show
            </ha-switch>
          </div>
        `}_renderAutoDismiss(e,t,a){return o`
          <div class="control-row">
            <ha-selector
              .hass=${this.hass}
              .required=${false}
              .label=${"Auto-dismiss after (seconds)"}
              .helper=${"It clears by itself after this many seconds"}
              .selector=${{number:{min:1,max:30,step:1,mode:"box"}}}
              .value=${e.reconnected?.auto_dismiss_seconds??3}
              @value-changed=${r=>this._set("reconnected.auto_dismiss_seconds",r.detail.value)}>
            </ha-selector>
            ${t(q)}
            ${a(q)}
          </div>
        `}_renderActionBar(e){const t=this._scopeInfo.scope;return o`
          <div class="action-bar">
            <div class="bar-group">
              <ha-button appearance="outlined" ?disabled=${this._testActive} @click=${this._handleTestShow}>
                <ha-icon slot="start" icon="mdi:wifi-off"></ha-icon>
                Simulate disconnect
              </ha-button>
              <ha-button appearance="outlined" @click=${this._handleTestReconnect}>
                <ha-icon slot="start" icon="mdi:wifi"></ha-icon>
                Simulate reconnect
              </ha-button>
              <ha-button appearance="plain" @click=${this._handleTestHide}>
                <ha-icon slot="start" icon="mdi:close-circle-outline"></ha-icon>
                Clear test
              </ha-button>
            </div>
            <div class="bar-group">
              ${this._isDirty?o`<span class="unsaved">Unsaved changes</span>`:""}
              <ha-button appearance="plain" ?disabled=${this._saving||!this._isDirty} @click=${this._discardChanges}>
                Discard
              </ha-button>
              <ha-button variant="brand" ?disabled=${this._saving||!this._isDirty} @click=${this._saveConfig}>
                ${this._saving?"Saving…":`Save (${t})`}
              </ha-button>
              <ha-dropdown placement="top-end" @wa-select=${a=>this._onBarMenu(a.detail?.item?.value,e)}>
                <ha-icon-button slot="trigger" .label=${"More actions"}>
                  <ha-icon icon="mdi:dots-vertical"></ha-icon>
                </ha-icon-button>
                <ha-dropdown-item value="push" ?disabled=${this._saving||this._reloadSent==="config"}>
                  <ha-icon slot="icon" icon=${this._reloadSent==="config"?"mdi:check":"mdi:refresh-auto"}></ha-icon>
                  ${this._reloadSent==="config"?"Sent":"Push the saved settings to every browser"}
                </ha-dropdown-item>
                <ha-dropdown-item value="reload" ?disabled=${this._saving||this._reloadSent==="pages"}>
                  <ha-icon slot="icon" icon=${this._reloadSent==="pages"?"mdi:check":"mdi:reload-alert"}></ha-icon>
                  ${this._reloadSent==="pages"?"Sent":"Reload every browser"}
                </ha-dropdown-item>
                <div class="menu-sep" role="separator"></div>
                <ha-dropdown-item value="reset" variant="danger" ?disabled=${this._saving||!e}>
                  <ha-icon slot="icon" icon="mdi:delete-sweep-outline"></ha-icon>
                  Reset ${t} settings
                </ha-dropdown-item>
              </ha-dropdown>
            </div>
          </div>
        `}async _onBarMenu(e,t){if(e==="push")this._reloadAllDevices();else if(e==="reload")this._reloadAllPages();else if(e==="reset"&&t){const a=this._scopeInfo.scope;await z({title:`Reset ${a} settings?`,message:`This removes every connection overlay setting stored for ${a}; each falls back to the scope below it.`,confirmText:"Reset"})&&this._resetScope()}}_getSlotPresets(e){return(window.lcards?.screenEffect?.catalog()??[]).filter(t=>t.slot===e)}_renderSlotPanel(e,t,a,r="layers",{only:s,presetLabel:i="Effect preset",note:n,tiles:l,part:d,description:u}={}){const f=this._getSlotPresets(e),h=s?s.map(y=>f.find(ie=>ie.name===y)).filter(Boolean):f,g=this._getLayerPreset(e,r),v=s&&!s.includes(g)?s[0]:g,_=h.find(y=>y.name===v),m=[...s?[]:[{value:"__none__",label:"None (disabled)"}],...h.map(y=>({value:y.name,label:y.label??y.name}))];return o`
          <lcards-form-section
            header=${t}
            icon=${a}
            description=${u??w}
            ?expanded=${!!v&&v!=="__none__"}
            ?outlined=${true}>
            ${n?o`<lcards-message type="info">${n}</lcards-message>`:""}
            ${d==="params"?"":l?He({tiles:l,value:v,label:t,onPick:b(y=>this._setLayerPreset(e,y,r),"onPick")}):Qt(v,o`
              <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${i}
                .selector=${{select:{mode:"dropdown",options:m}}}
                .value=${v}
                @value-changed=${y=>this._setLayerPreset(e,y.detail.value,r)}>
              </ha-selector>
            `)}

            ${d!=="preset"&&_?.params_schema?.length?this._renderParams(e,_,r):""}

          </lcards-form-section>
        `}_renderParams(e,t,a){const r=Jt(t.params_schema,i=>{const n=this._getLayerParam(e,i,a);return n===""?t.defaults?.[i]:n}),s=b(i=>o`
          <div class="param ${i.wide?"wide":""}">
            ${this._renderParamField({spec:i,value:this._getLayerParam(e,i.key,a),fallback:t.defaults?.[i.key]??i.placeholder,onChange:b(n=>this._setLayerParam(e,i.key,n,a),"onChange")})}
          </div>`,"field");return r.some(i=>i.group)?o`
          <div class="param-groups">
            ${La.filter(i=>r.some(n=>n.group===i.id)).map(i=>o`
              <lcards-form-section
                header=${i.label}
                icon=${i.icon}
                ?expanded=${true}
                ?outlined=${true}
                ?nested=${true}>
                <div class="group-grid">
                  ${r.filter(n=>n.group===i.id).map(s)}
                </div>
              </lcards-form-section>
            `)}
          </div>
        `:o`<div class="field-grid params">${r.map(s)}</div>`}_renderParamField({spec:e,value:t,fallback:a,onChange:r}){const s=t!=null&&t!=="";if(e.type==="number"){const n=typeof t=="number"?t:typeof a=="number"?a:e.min??0;return o`
              <ha-selector
                .hass=${this.hass}
                .required=${false}
                .label=${e.label}
                .helper=${e.helper??""}
                .selector=${{number:{min:e.min??0,max:e.max??1,step:e.step??.1,mode:"slider"}}}
                .value=${n}
                @value-changed=${l=>r(l.detail.value)}>
              </ha-selector>
            `}if(e.type==="boolean")return o`
            <div class="switch-field">
                <ha-switch
                    .checked=${typeof t=="boolean"?t:a!==false}
                    @change=${n=>r(n.target.checked)}>
                    ${e.label}
                </ha-switch>
                ${e.helper?o`<div class="hint">${e.helper}</div>`:""}
            </div>
            `;if(e.type==="select")return o`
            <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${e.label}
                .helper=${e.helper??""}
                .selector=${{select:{mode:"dropdown",options:e.options??[]}}}
                .value=${s?t:a??""}
                @value-changed=${n=>r(n.detail.value||void 0)}>
            </ha-selector>
            `;const i=s?String(t):a!=null&&a!==void 0?String(a):"";return e.type==="model"?Xt({hass:this.hass,spec:e,value:i,onChange:r}):e.type==="color-text"?o`
              <div class="color-field">
                <div class="field-label">${e.label}</div>
                <lcards-color-picker
                  .hass=${this.hass}
                  .value=${i}
                  .showPreview=${false}
                  @value-changed=${n=>r(n.detail.value||void 0)}>
                </lcards-color-picker>
                ${e.helper?o`
                  <div style="font-size: var(--ha-font-size-s);color:var(--secondary-text-color);margin-top:2px;">
                    ${e.helper}
                  </div>`:""}
              </div>
            `:o`
          <ha-selector
            .hass=${this.hass}
            .required=${false}
            .label=${e.label}
            .helper=${e.helper??(e.placeholder?`e.g. ${e.placeholder}`:"")}
            .selector=${{text:{}}}
            .value=${i}
            @value-changed=${n=>r(n.detail.value||void 0)}>
          </ha-selector>
        `}_renderTextStyleControls(e,t,a="#93e1ff",r,s){const i=e===_t?"message":"reconnected";return o`
          <div class="control-row">
            <ha-selector
              .hass=${this.hass}
              .required=${false}
              .label=${"Message text"}
              .selector=${{text:{}}}
              .value=${t?.text??""}
              @value-changed=${n=>this._set(`${i}.text`,n.detail.value)}>
            </ha-selector>
            ${r(e.text)}
            ${s(e.text)}
          </div>
          <div class="color-field">
            <div class="field-label-row">
              <div class="field-label">Text colour</div>
              ${r(e.color)}
              ${s(e.color)}
            </div>
            <lcards-color-picker
              .hass=${this.hass}
              .value=${t?.color??a}
              .showPreview=${false}
              @value-changed=${n=>this._set(`${i}.color`,n.detail.value)}>
            </lcards-color-picker>
          </div>
          <div class="font-field">
            <lcards-font-selector
              .hass=${this.hass}
              label="Font"
              .value=${t?.font??"Antonio"}
              .showPreview=${true}
              @value-changed=${n=>this._set(`${i}.font`,n.detail.value)}>
            </lcards-font-selector>
            <div class="field-badge-row">
              ${r(e.font)}
              ${s(e.font)}
            </div>
          </div>
          <div class="typo-row">
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .required=${false}
                .label=${"Size"}
                .selector=${{number:{min:1,max:200,step:1,mode:"box",unit_of_measurement:"px"}}}
                .value=${t?.size??26}
                @value-changed=${n=>this._set(`${i}.size`,n.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${r(e.size)}
                ${s(e.size)}
              </div>
            </div>
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${"Weight"}
                .selector=${{select:{mode:"dropdown",custom_value:true,options:Oa}}}
                .value=${t?.weight??"400"}
                @value-changed=${n=>this._set(`${i}.weight`,n.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${r(e.weight)}
                ${s(e.weight)}
              </div>
            </div>
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .required=${true}
                .label=${"Transform"}
                .selector=${{select:{mode:"dropdown",options:Ma}}}
                .value=${t?.transform??"uppercase"}
                @value-changed=${n=>this._set(`${i}.transform`,n.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${r(e.transform)}
                ${s(e.transform)}
              </div>
            </div>
          </div>
        `}static get styles(){return[N,Ta,T`
            :host {
                flex: 1;
                display: flex;
                flex-direction: column;
                min-height: 0;
                overflow: hidden;
            }



            /* Re-establish spacing between form sections nested inside a parent section. */
            lcards-form-section lcards-form-section {
                --lcards-section-spacing: 12px;
            }

            .banner {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px 16px;
                border-radius: var(--ha-border-radius-md);
                font-size: 0.9em;
            }

            .dimmed {
                opacity: 0.5;
                pointer-events: none;
            }

            .control-row {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }
            .control-row:last-child { border-bottom: none; }
            .control-row ha-selector { flex: 1; }

            /* The scope chips and the master switch, side by side when there is room */
            .head-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: var(--ha-space-2) var(--ha-space-6);
            }
            .head-row lcards-scope-selector { flex: 0 1 auto; }
            .enable-row {
                display: flex;
                align-items: center;
                gap: var(--ha-space-2);
                min-height: 40px;
            }

            /* The scene row under the style tiles */
            .tile-row-head {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: var(--ha-space-2);
                margin: var(--ha-space-4) 0 var(--ha-space-2);
                padding-top: var(--ha-space-3);
                border-top: var(--ha-border-width-sm) solid var(--divider-color);
            }
            .tile-row-head ha-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }
            .tile-row-title { font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); }
            .tile-row-hint { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }

            /* A switch in a section header */
            .header-switch {
                display: flex;
                align-items: center;
                gap: var(--ha-space-1);
                margin-inline-end: var(--ha-space-2);
            }

            /* A preset's settings in titled groups: fields two to a row, a switch across it */
            .param-groups {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
                margin-top: var(--ha-space-3);
            }
            .group-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
                gap: var(--ha-space-3) var(--ha-space-6);
                align-items: start;
            }
            .switch-field {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-1);
                padding: var(--ha-space-2) 0;
            }
            .switch-field .hint { padding: 0; }
            .switch-line { display: flex; align-items: center; gap: var(--ha-space-2); }
            .group-grid .param.wide { grid-column: 1 / -1; }
            .field-grid.params { row-gap: var(--ha-space-3); }
            /* wrapped onto a second line, Save stays on the right */
            .action-bar .bar-group:last-child { margin-inline-start: auto; }
            .header-switch ha-switch { margin-inline-end: var(--ha-space-2); }

            ha-tab-group { display: block; }
            ha-tab-group-tab ha-icon { --mdc-icon-size: 18px; margin-inline-end: var(--ha-space-1); }
            .tab-panel {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-3);
            }
            .tab-panel > lcards-form-section,
            .section-grid > lcards-form-section {
                --lcards-section-spacing: 0;
            }

            /* Sections side by side on a wide panel, one column when narrow */
            .section-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 460px), 1fr));
                gap: var(--ha-space-3);
                align-items: start;
            }
            /* Fields two (or more) to a row on a wide panel */
            .field-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
                column-gap: var(--ha-space-4);
                align-items: start;
            }
            .field-grid.params { margin-top: var(--ha-space-2); }
            .field-grid.card-size { margin-top: var(--ha-space-3); }
            .size-fields {
                display: flex;
                flex-direction: column;
                gap: var(--ha-space-2);
            }
            .hint {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                padding: var(--ha-space-2) 0;
            }

            /* The bar at the bottom: stays in view while the settings scroll */
            .action-bar {
                display: flex;
                flex-wrap: wrap;
                justify-content: space-between;
                align-items: center;
                gap: var(--ha-space-2);
                padding: var(--ha-space-2) var(--ha-space-4);
                border-top: var(--ha-border-width-sm) solid var(--divider-color);
                background: var(--card-background-color, var(--primary-background-color));
            }
            .bar-group {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: var(--ha-space-2);
            }
            .unsaved {
                font-size: var(--ha-font-size-s);
                color: var(--warning-color);
            }
            .menu-sep {
                height: var(--ha-border-width-sm);
                margin: var(--ha-space-1) 0;
                background: var(--divider-color);
            }

            .loading {
                padding: 2rem;
                text-align: center;
                color: var(--secondary-text-color);
            }

            ha-code-editor {
                display: block;
                border-radius: 6px;
                overflow: hidden;
            }

            .color-field {
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }
            .color-field:last-child { border-bottom: none; }

            .font-field {
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }

            .typo-row {
                display: grid;
                grid-template-columns: 1fr 1fr 1fr;
                gap: 8px;
                padding: 8px 0;
                border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
            }
            .typo-row:last-child { border-bottom: none; }

            .field-label {
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                color: var(--secondary-text-color);
                margin-bottom: 4px;
                padding: 0 2px;
            }

            /* Label row: label text + scope badge + clear button inline */
            .field-label-row {
                display: flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
                margin-bottom: 4px;
                padding: 0 2px;
            }
            .field-label-row .field-label {
                margin-bottom: 0;
            }

            /* Badge + clear button row beneath a standalone control (font, typo cells) */
            .field-badge-row {
                display: flex;
                align-items: center;
                gap: 4px;
                min-height: 20px;
                margin-top: 2px;
                padding: 0 2px;
            }

            /* Wrapper for each cell in the 2×2 typography grid */
            .typo-cell {
                display: flex;
                flex-direction: column;
            }
        `]}};b(j,"LCARdSConnectivityTab"),$(j,"properties",{hass:{type:Object},_scope:{type:String,state:true},_scopeInfo:{type:Object,state:true},_editConfig:{type:Object,state:true},_contentYaml:{type:String,state:true},_contentYamlError:{type:String,state:true},_loading:{type:Boolean,state:true},_saving:{type:Boolean,state:true},_error:{type:String,state:true},_testActive:{type:Boolean,state:true},_reconnectedContentYaml:{type:String,state:true},_reconnectedContentYamlError:{type:String,state:true},_scopedValues:{type:Object,state:true},_scopedLoading:{type:Boolean,state:true},_isDirty:{type:Boolean,state:true},_subTab:{type:String,state:true},_remoteUpdatePending:{type:Boolean,state:true},_reloadSent:{type:String,state:true}}),$(j,"_PATH_TO_KEY",{enabled:I,dismiss:J,position:Ne,width:Oe,height:Le,disconnect_delay_ms:Q,content:ne,"message.mode":Te,"message.text":$e,"message.color":we,"message.font":ye,"message.size":_e,"message.weight":be,"message.transform":fe,"message.borgLayers":W,"message.borgLayers.paletteHue":W,"message.borgLayers.fontSwap":W,"reconnected.enabled":K,"reconnected.text":ve,"reconnected.color":ge,"reconnected.auto_dismiss_seconds":q,"reconnected.font":me,"reconnected.size":ue,"reconnected.weight":pe,"reconnected.transform":he,"reconnected.content":Y});let We=j;customElements.get("lcards-connectivity-tab")||customElements.define("lcards-connectivity-tab",We);const Ia={alert_system:"mdi:alert-octagon-outline",ha_lcars_theme:"mdi:palette-outline",sound:"mdi:volume-high"},H=class H2 extends L{constructor(){super(),this.hass=void 0,this._selectedTab=H2.TAB_NAMES[new URLSearchParams(window.location.search).get("tab")??""]??0,this._helpers=[],this._missingHelpers=[],this._createInProgress=false,this._filterText="",this._initialLoadDone=false,this._selectedCategory="all",this._expandedCategories=new Set,this._helperSubscriptions=[]}willUpdate(e){super.willUpdate(e),e.has("hass")&&this.hass&&(window.lcards?.core&&(c.debug("[ConfigPanel] Propagating hass to Core via initialize()"),window.lcards.core.initialize(this.hass).catch(t=>{c.warn("[ConfigPanel] Core initialize error:",t)})),window.lcards?.core?.helperManager&&(c.debug("[ConfigPanel] Propagating hass to HelperManager"),window.lcards.core.helperManager.updateHass(this.hass),this._initialLoadDone||(this._initialLoadDone=true,setTimeout(()=>this._loadHelperStatus(),100))))}connectedCallback(){super.connectedCallback(),Ut(),this._visibilityHandler=()=>{document.visibilityState==="visible"&&this.requestUpdate()},document.addEventListener("visibilitychange",this._visibilityHandler),window.lcards?.core?.helperManager||(c.warn("[ConfigPanel] LCARdS core not yet loaded"),setTimeout(()=>{window.lcards?.core?.helperManager||this._showWarning("LCARdS core did not initialize. Hard-refresh the browser (Ctrl+Shift+R). If this persists, check Settings → Integrations → LCARdS.")},2e3)),this._loadHelperStatus(),this._subscribeToHelperChanges();const e=window.lcards?.core?.integrationService;e&&(e.isReady?e.refreshOptions():e.onReady()).then(()=>this.requestUpdate()),c.debug("[ConfigPanel] Panel connected")}disconnectedCallback(){super.disconnectedCallback(),this._visibilityHandler&&(document.removeEventListener("visibilitychange",this._visibilityHandler),this._visibilityHandler=null),this._helperSubscriptions.forEach(e=>e()),this._helperSubscriptions=[],c.debug("[ConfigPanel] Panel disconnected, cleaned up subscriptions")}_subscribeToHelperChanges(){if(!window.lcards?.core?.helperManager)return;const e=window.lcards.core.helperManager;this._helpers.forEach(t=>{const a=e.subscribeToHelper(t.key,r=>{const s=this._helpers.findIndex(i=>i.key===t.key);s>=0&&(this._helpers[s]={...this._helpers[s],currentValue:r},this.requestUpdate())});this._helperSubscriptions.push(a)}),c.debug(`[ConfigPanel] Subscribed to ${this._helperSubscriptions.length} helper state changes`)}async _loadHelperStatus(){if(!this.hass||!window.lcards?.core?.helperManager){c.warn("[ConfigPanel] HASS or HelperManager not available");return}const e=window.lcards.core.helperManager;this._helpers=e.getAllHelpers().map(t=>({...t,exists:e.helperExists(t.key),currentValue:e.getHelperValue(t.key)})),this._missingHelpers=e.getMissingHelpers(),c.debug("[ConfigPanel] Loaded helper status:",{total:this._helpers.length,missing:this._missingHelpers.length}),this._helperSubscriptions.forEach(t=>t()),this._helperSubscriptions=[],this._subscribeToHelperChanges()}async _createAllHelpers(){if(!window.lcards?.core?.helperManager){this._showError("Helper Manager not available");return}this._createInProgress=true;const e=window.lcards.core.helperManager;try{const t=await e.ensureAllHelpers();t.created>0&&this._showSuccess(`Created ${t.created} helper(s)`),t.failed>0&&this._showError(`Failed to create ${t.failed} helper(s)`),await this._loadHelperStatus()}catch(t){c.error("[ConfigPanel] Failed to create helpers:",t),this._showError(`Error: ${t.message}`)}finally{this._createInProgress=false}}async _createHelper(e){if(!window.lcards?.core?.helperManager)return;const t=window.lcards.core.helperManager;try{await t.ensureHelper(e),this._showSuccess(`Created helper: ${e}`),await new Promise(a=>setTimeout(a,500)),await this._loadHelperStatus(),this.requestUpdate()}catch(a){c.error(`[ConfigPanel] Failed to create helper ${e}:`,a),this._showError(`Failed to create ${e}: ${a.message}`)}}async _resetCategoryToDefaults(e){if(!window.lcards?.core?.helperManager){this._showError("Helper Manager not available");return}const t=window.lcards.core.helperManager;try{const a=await t.resetCategoryToDefaults(e);a.success>0?this._showSuccess(`Reset ${a.success} helper(s) to defaults`):a.skipped>0&&a.failed===0&&this._showSuccess("All helpers already at defaults (or none exist yet)"),a.failed>0&&this._showError(`Failed to reset ${a.failed} helper(s)`),await this._loadHelperStatus(),this.requestUpdate()}catch(a){c.error("[ConfigPanel] Failed to reset category to defaults:",a),this._showError(`Error: ${a.message}`)}}async _setHelperValue(e,t){if(!window.lcards?.core?.helperManager)return;const a=window.lcards.core.helperManager,r=this._helpers.find(s=>s.key===e);try{if(r?.domain==="input_boolean"){const s=t?"turn_on":"turn_off";c.debug(`[ConfigPanel] Calling input_boolean.${s} for ${r.entity_id} (value: ${t})`),await this.hass.callService("input_boolean",s,{entity_id:r.entity_id}),setTimeout(()=>this._loadHelperStatus(),300)}else await a.setHelperValue(e,t),c.debug(`[ConfigPanel] Set helper value: ${e} = ${t}`)}catch(s){c.error("[ConfigPanel] Failed to set helper value:",s),this._showError(`Failed to set value: ${s.message}`)}}_showSuccess(e){c.info(`[ConfigPanel] Success: ${e}`),this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:e},bubbles:true,composed:true}))}_showError(e){c.error(`[ConfigPanel] Error: ${e}`),this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:`Error: ${e}`},bubbles:true,composed:true}))}_showWarning(e){c.warn(`[ConfigPanel] Warning: ${e}`),this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:`Warning: ${e}`},bubbles:true,composed:true}))}_showMoreInfo(e){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:e},bubbles:true,composed:true}))}_getVersion(){return window.lcards?.version??""}render(){const e=this._getVersion();return o`
      <div class="panel-container">
        <div class="header">
          <img
            class="banner-logo"
            src=${xe("/lcards/brand/icon@2x.png")}
            alt="LCARdS"
            @error=${t=>{t.target.style.display="none"}}
          />
          <div class="banner-content">
            <div class="banner-title">LCARdS</div>
            <div class="banner-subtitle">LCARS Card System for Home Assistant</div>
          </div>
          <div class="banner-version">${e?o`v${e}`:""}</div>
        </div>

        <ha-tab-group @wa-tab-show=${this._handleTabChange}>
          <ha-tab-group-tab value="0" ?active=${this._selectedTab===0}>
            <ha-icon icon="mdi:information-outline"></ha-icon>
            Welcome
          </ha-tab-group-tab>
          <ha-tab-group-tab value="1" ?active=${this._selectedTab===1}>
            <ha-icon icon="mdi:cog"></ha-icon>
            Helpers
          </ha-tab-group-tab>
          <ha-tab-group-tab value="2" ?active=${this._selectedTab===2}>
            <ha-icon icon="mdi:palette-swatch"></ha-icon>
            Theme Studio
          </ha-tab-group-tab>
          <ha-tab-group-tab value="3" ?active=${this._selectedTab===3}>
            <ha-icon icon="mdi:wifi-off"></ha-icon>
            Connectivity
          </ha-tab-group-tab>
          <ha-tab-group-tab value="4" ?active=${this._selectedTab===4}>
            <ha-icon icon="mdi:volume-high"></ha-icon>
            Sounds
          </ha-tab-group-tab>
          <ha-tab-group-tab value="5" ?active=${this._selectedTab===5}>
            <ha-icon icon="mdi:format-font"></ha-icon>
            Fonts
          </ha-tab-group-tab>
          <ha-tab-group-tab value="6" ?active=${this._selectedTab===6}>
            <ha-icon icon="mdi:account-multiple-outline"></ha-icon>
            Users & Devices
          </ha-tab-group-tab>
          <ha-tab-group-tab value="7" ?active=${this._selectedTab===7}>
            <ha-icon icon="mdi:package-variant"></ha-icon>
            Pack Explorer
          </ha-tab-group-tab>
          ${this._isAdmin()?o`
          <ha-tab-group-tab value="8" ?active=${this._selectedTab===8}>
            <ha-icon icon="mdi:database-cog"></ha-icon>
            Storage
          </ha-tab-group-tab>
          `:""}
        </ha-tab-group>

        <div class="tab-content">
          ${it[this._selectedTab]?o`
            <div class="tab-docs">
              <a href=${P(it[this._selectedTab])} target="_blank" rel="noopener noreferrer">
                Docs<ha-icon icon="mdi:open-in-new"></ha-icon>
              </a>
            </div>
          `:""}
          ${this._renderTabContent()}
        </div>
      </div>
    `}_handleTabChange(e){const t=e.target.activeTab?.getAttribute("value");t!=null&&(this._selectedTab=parseInt(t,10),this.requestUpdate())}_isAdmin(){return this.hass?.user?.is_admin===true}_renderTabContent(){switch(this._selectedTab){case 0:return this._renderAboutTab();case 1:return this._renderHelpersTab();case 2:return this._renderThemeBrowserTab();case 3:return this._renderConnectivityTab();case 4:return this._renderSoundTab();case 5:return o`<lcards-fonts-tab .hass=${this.hass}></lcards-fonts-tab>`;case 6:return this._renderUsersDevicesTab();case 7:return this._renderPackExplorerTab();case 8:return this._isAdmin()?this._renderStorageTab():o``;default:return o`<div>Unknown tab</div>`}}_renderConnectivityTab(){return o`
      <lcards-connectivity-tab
        .hass=${this.hass}
      ></lcards-connectivity-tab>
    `}_renderAboutTab(){return o`
      <div class="studio-layout">
        <lcards-about-tab
          .hass=${this.hass}
          @lcards-navigate-tab=${e=>{this._selectedTab=e.detail.tab,this.requestUpdate()}}
        ></lcards-about-tab>
      </div>
    `}_renderHelpersTab(){let e=this._helpers;if(this._filterText){const r=this._filterText.toLowerCase();e=e.filter(s=>s.name.toLowerCase().includes(r)||s.description.toLowerCase().includes(r)||s.key.toLowerCase().includes(r)||s.entity_id.toLowerCase().includes(r))}this._selectedCategory!=="all"&&(e=e.filter(r=>(r.category||"other")===this._selectedCategory));const t=e.reduce((r,s)=>{const i=s.category||"other";return r[i]||(r[i]=[]),r[i].push(s),r},{}),a={alert_system:"Alert Lab Configuration",ha_lcars_theme:"HA-LCARS Theme Settings",sound:"Sound System",other:"Other"};return o`
      <div class="studio-layout">
        ${this._missingHelpers.length>0?o`
          <div class="banner warning">
            <ha-icon icon="mdi:alert-circle"></ha-icon>
            <span class="banner-text">
              ${this._missingHelpers.length} helper${this._missingHelpers.length>1?"s are":" is"} missing in Home Assistant.
              Create them all here, or one at a time from the tables below.
            </span>
            <ha-button
              @click=${this._createAllHelpers}
              ?disabled=${this._createInProgress}>
              ${this._createInProgress?o`<ha-spinner slot="start" size="small"></ha-spinner>`:o`<ha-icon slot="start" icon="mdi:plus-circle"></ha-icon>`}
              Create All
            </ha-button>
          </div>
        `:""}

        <div class="search-container">
          <ha-input-search
            appearance="outlined"
            placeholder="Search helpers"
            .value=${this._filterText}
            @input=${r=>{this._filterText=r.target.value??""}}
            @wa-clear=${()=>{this._filterText=""}}>
          </ha-input-search>
          ${this._filterText?o`
            <span class="hint">Showing ${e.length} of ${this._helpers.length}</span>
          `:""}
        </div>

        ${this._renderCategoryFilters()}

        <div class="scrollable-body">
        ${Object.entries(t).length>0?Object.entries(t).map(([r,s])=>{const i=this._helpers.filter(d=>(d.category||"other")===r),n=i.filter(d=>d.exists).length,l=i.length;return o`
            <lcards-form-section
              header=${a[r]||r}
              icon=${Ia[r]||"mdi:cog"}
              secondary=${`${n} / ${l} created`}
              ?expanded=${this._expandedCategories.has(r)}
              ?outlined=${true}
              @expanded-changed=${d=>this._setCategoryExpanded(r,d.detail.expanded)}>
              <div class="category-actions">
                <ha-button
                  appearance="plain"
                  @click=${()=>this._resetCategoryToDefaults(r)}
                  title="Reset all helpers in this section to their registry default values">
                  <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                  Reset to Defaults
                </ha-button>
              </div>
              <table class="helper-table">
                <thead>
                  <tr>
                    <th class="col-icon"></th>
                    <th>Helper</th>
                    <th>Entity ID</th>
                    <th class="col-status">Status</th>
                    <th>Value</th>
                    <th class="col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${s.map(d=>this._renderHelperRow(d))}
                </tbody>
              </table>
            </lcards-form-section>
          `}):""}

        ${e.length===0&&this._filterText?o`
          <div class="empty-state">
            <ha-icon icon="mdi:filter-off"></ha-icon>
            <p>No helpers match "${this._filterText}"</p>
            <p class="hint">Try a different search term or category.</p>
          </div>
        `:""}

        ${this._helpers.length===0&&!this._filterText?o`
          <div class="empty-state">
            <ha-spinner size="small"></ha-spinner>
            <p>Loading helpers</p>
          </div>
        `:""}
        </div>
      </div>
    `}_renderCategoryFilters(){const e=this._helpers.reduce((a,r)=>{const s=r.category||"other";return a[s]=(a[s]||0)+1,a},{}),t=[{id:"all",label:"All",count:this._helpers.length},{id:"alert_system",label:"Alert Lab",count:e.alert_system||0},{id:"ha_lcars_theme",label:"HA-LCARS Theme",count:e.ha_lcars_theme||0},{id:"sound",label:"Sounds",count:e.sound||0}];return Z({className:"category-filters",options:t.map(a=>({value:a.id,label:`${a.label} (${a.count})`})),selected:this._selectedCategory,onSelect:b(a=>{this._selectedCategory=a},"onSelect")})}_setCategoryExpanded(e,t){const a=new Set(this._expandedCategories);t?a.add(e):a.delete(e),this._expandedCategories=a}_renderHelperRow(e){return o`
      <tr>
        <td>
          <ha-icon class="helper-icon" icon="${e.icon||"mdi:cog"}"></ha-icon>
        </td>
        <td>
          <div class="helper-name">${e.name}</div>
          <div class="helper-description">${e.description}</div>
        </td>
        <td>
          <span class="helper-entity-id">${e.entity_id}</span>
        </td>
        <td>
          <ha-assist-chip
            .label=${e.exists?"Exists":"Missing"}
            .type=${e.exists?"filled":"outlined"}
            .filled=${true}
            style="
              --ha-assist-chip-filled-container-color: ${e.exists?"var(--success-color)":"var(--error-color)"};
              --ha-assist-chip-label-text-color: white;
            "
          >
            <ha-icon icon="${e.exists?"mdi:check-circle":"mdi:alert-circle"}" slot="icon"></ha-icon>
          </ha-assist-chip>
        </td>
        <td>
          ${e.exists?this._renderValueControl(e):"-"}
        </td>
        <td>
          ${e.exists?o`
            <ha-button
              @click=${()=>this._showMoreInfo(e.entity_id)}
            >
              <ha-icon slot="start" icon="mdi:magnify"></ha-icon>
              Inspect
            </ha-button>
          `:e.ws_create_params!==null?o`
            <ha-button
              @click=${()=>this._createHelper(e.key)}
            >
              <ha-icon slot="start" icon="mdi:plus"></ha-icon>
              Create
            </ha-button>
          `:o`
            <span class="manual-setup">Manual setup required</span>
          `}
        </td>
      </tr>
    `}_renderValueControl(e){if(e.domain==="input_select"){const t=this.hass?.states?.[e.entity_id],a=t?.state||e.currentValue,r=t?.attributes?.options??e.ws_create_params.options??[];return o`
        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{options:r.map(s=>({value:s,label:s})),mode:"dropdown"}}}
          .value=${a}
          @value-changed=${s=>this._setHelperValue(e.key,s.detail.value)}
        ></ha-selector>
      `}else{if(e.domain==="input_number")return o`
        <ha-selector
          .hass=${this.hass}
          .selector=${{number:{min:e.ws_create_params.min,max:e.ws_create_params.max,step:e.ws_create_params.step,mode:"box",unit_of_measurement:e.ws_create_params.unit_of_measurement}}}
          .value=${e.currentValue}
          @value-changed=${t=>this._setHelperValue(e.key,t.detail.value)}
        ></ha-selector>
      `;if(e.domain==="input_boolean"){const t=this.hass?.states?.[e.entity_id]?.state??e.currentValue;return o`
        <ha-selector
          .hass=${this.hass}
          .selector=${{boolean:{}}}
          .value=${t==="on"}
          @value-changed=${a=>{a.stopPropagation();const r=a.detail.value;c.debug("[ConfigPanel] Boolean selector changed:",{key:e.key,newValue:r,detail:a.detail}),this._setHelperValue(e.key,r)}}
        ></ha-selector>
      `}}return e.currentValue}_renderSoundTab(){return o`
      <lcards-sound-config-tab
        .hass=${this.hass}
      ></lcards-sound-config-tab>
    `}_renderThemeBrowserTab(){return o`
      <lcards-theme-token-browser-tab
        .hass=${this.hass}
        ._dialogOpen=${true}
        ._inlineMode=${true}
      ></lcards-theme-token-browser-tab>
    `}_renderUsersDevicesTab(){return o`
      <lcards-users-devices-tab
        .hass=${this.hass}
      ></lcards-users-devices-tab>
    `}_renderStorageTab(){return o`
      <lcards-storage-explorer-tab
        .hass=${this.hass}
      ></lcards-storage-explorer-tab>
    `}_renderPackExplorerTab(){return o`
      <lcards-pack-explorer-tab
        .hass=${this.hass}
      ></lcards-pack-explorer-tab>
    `}};b(H,"LCARdSConfigPanel"),$(H,"TAB_NAMES",{welcome:0,helpers:1,theme:2,connectivity:3,sounds:4,fonts:5,users:6,packs:7,storage:8}),$(H,"properties",{hass:{type:Object},narrow:{type:Boolean},panel:{type:Object},_selectedTab:{type:Number,state:true},_helpers:{type:Array,state:true},_missingHelpers:{type:Array,state:true},_createInProgress:{type:Boolean,state:true},_filterText:{type:String,state:true},_initialLoadDone:{type:Boolean,state:true},_selectedCategory:{type:String,state:true},_expandedCategories:{type:Set,state:true}}),$(H,"styles",[N,T`
    :host {
      display: block;
      height: 100vh;
      background: var(--primary-background-color);
      overflow: hidden;
      /* HA's panel typography (haStyle): without it text inherits the page's
         hardcoded Roboto while HA controls follow the theme font. */
      font-family: var(--ha-font-family-body);
      -webkit-font-smoothing: var(--ha-font-smoothing);
      -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing);
      font-size: var(--ha-font-size-m);
      font-weight: var(--ha-font-weight-normal);
      line-height: var(--ha-line-height-normal);
    }

    .panel-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      margin: 0 auto;
      background-color: var(--lcars-ui-primary, var(--card-background-color, #1b4f8a));
    }

    .header {
      display: flex;
      align-items: center;
      gap: 0;
      background: var(--lcars-ui-primary, #1b4f8a);
      overflow: hidden;
      min-height: 68px;
      flex-shrink: 0;
    }

    .banner-logo {
      height: 52px;
      width: auto;
      margin: 0 16px 0 12px;
      flex-shrink: 0;
      object-fit: contain;
    }

    .banner-content {
      flex: 1;
      padding: 14px 20px;
    }

    .banner-title {
      font-size: 2em;
      font-weight: var(--ha-font-weight-bold);
      letter-spacing: 0.12em;
      color: var(--lcards-moonlight);
      line-height: 1;
      text-transform: uppercase;
      font-family: var(--lcars-font), var(--lcars-fallback-font), 'Antonio', sans-serif;
    }

    .banner-subtitle {
      font-size: 0.82em;
      color: var(--secondary-text-color);
      margin-top: 3px;
      letter-spacing: 0.04em;
    }

    .banner-version {
      padding: 0 20px;
      font-size: 0.95em;
      font-weight: var(--ha-font-weight-medium);
      color: var(--secondary-text-color);
      letter-spacing: 0.1em;
      white-space: nowrap;
      font-family: var(--lcars-font), var(--lcars-fallback-font), 'Antonio', sans-serif;
    }

    /* HA Native Tab Styling */
    ha-tab-group {
      display: block;
      margin: 0;
      border-bottom: 2px solid var(--divider-color);
      background: var(--card-background-color);
      flex-shrink: 0;
      border-top-left-radius: 17px;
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
    ha-tab-group-tab ha-icon {
      --mdc-icon-size: 18px;
      margin-right: 8px;
    }

    .tab-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: var(--ha-space-2);
      min-height: 0;
      background: var(--secondary-background-color);
    }

    .helper-table {
      width: 100%;
      border-collapse: collapse;
    }

    .helper-table th,
    .helper-table td {
      padding: var(--ha-space-2);
      text-align: left;
      border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      color: var(--primary-text-color);
    }

    .helper-table th {
      font-weight: var(--ha-font-weight-bold, 600);
    }

    .helper-table tr:hover td {
      background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
    }

    .col-icon { width: 40px; }
    .col-status { width: 120px; }
    .col-actions { width: 100px; }

    .helper-icon {
      color: var(--primary-color);
    }

    .helper-name {
      font-weight: var(--ha-font-weight-medium, 500);
    }

    .helper-entity-id {
      font-family: var(--ha-font-family-code);
      font-size: 0.9em;
      color: var(--secondary-text-color);
    }

    .helper-description {
      color: var(--secondary-text-color);
      font-size: 0.9em;
      margin-top: var(--ha-space-1);
    }

    .manual-setup {
      font-size: var(--ha-font-size-s);
      color: var(--secondary-text-color);
      font-style: italic;
    }

    .helper-value {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2);
    }

    /* Helpers tab: missing-helpers banner, search, category chips */
    .studio-layout > .banner {
      margin-bottom: var(--ha-space-3);
    }

    .banner-text {
      flex: 1;
    }

    .search-container {
      display: flex;
      align-items: center;
      gap: var(--ha-space-3);
      margin-bottom: var(--ha-space-3);
    }

    .search-container ha-input-search {
      flex: 1;
    }

    .category-filters {
      margin-bottom: var(--ha-space-3);
    }

    .category-actions {
      display: flex;
      justify-content: flex-end;
      padding-bottom: var(--ha-space-2);
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--ha-space-2);
      padding: var(--ha-space-12) var(--ha-space-6);
      text-align: center;
      color: var(--secondary-text-color);
    }

    .empty-state ha-icon {
      --mdc-icon-size: 48px;
      opacity: 0.5;
    }

    .empty-state p {
      margin: 0;
    }
  `]);let Se=H;customElements.get("lcards-config-panel-impl")||customElements.define("lcards-config-panel-impl",Se);const ja=Object.freeze(Object.defineProperty({__proto__:null,LCARdSConfigPanel:Se},Symbol.toStringTag,{value:"Module"}));export{ea as L,ja as l};
//# sourceMappingURL=lcards-config-panel-D0w6V33k.js.map
