var ot=Object.defineProperty;var At=(f,e,t)=>e in f?ot(f,e,{enumerable:true,configurable:true,writable:true,value:t}):f[e]=t;var w=(f,e)=>ot(f,"name",{value:e,configurable:true});var A=(f,e,t)=>At(f,typeof e!="symbol"?e+"":e,t);import{i as H,g as I,b as o,w as R,y as be,cL as Ve,l as h,A as k,cM as Tt,cN as ae,cO as me,cP as z,cQ as Et,cR as Lt,cS as Ot,bV as Nt,am as q,cT as Vt,cU as Mt,cV as at,cW as Dt,ax as It,C as nt,cX as lt,aw as Ht,a1 as Be,cY as V,cZ as D,c_ as M,c$ as Q,Y as ee,_ as K,Z as X,d0 as ct,d1 as Rt,d2 as Pt,d3 as zt,d4 as dt,d5 as Ft,d6 as Ut,d7 as Me,d8 as U,d9 as se,da as _e,db as ye,dc as we,dd as $e,de as B,df as xe,dg as Se,dh as j,di as re,dj as Ce,dk as ke,dl as Ae,dm as Te,dn as Ee,dp as Le,dq as De,dr as ie,ds as Ie,dt as ge,du as He,dv as Re,dw as Pe,dx as oe,bw as E,dy as Bt,dz as ht}from"./lcards-main-DlEgyQTM.js";import{F as pt,a as jt,b as Yt,c as Gt,d as qt,g as ut,e as Kt}from"./lcards-color-picker-CXH_Pk-k.js";import{b as P,e as Wt,r as Qt}from"./lcards-message-qHHlyaYF.js";import"./lcards-form-section-BoHXQgXq.js";import{i as Jt}from"./keyed-DgSWkGPd.js";const de=class de2 extends H{constructor(){super(),this.anchorConfig=void 0,this.hueShift=void 0,this.originalColors=void 0,this.showArrows=void 0,this.transformedColors=void 0,this.hiddenVariables=new Set}render(){return o`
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
        ${this.originalColors.map((e,t)=>{const a=this.hiddenVariables.has(e.varName),s=this.transformedColors[t];return o`
            <div
              class="legend-item ${a?"hidden":""}"
              @click="${()=>this._toggleVariable(e.varName)}"
              title="${a?"Click to show":"Click to hide"}"
            >
              <div class="legend-shapes">
                <div class="legend-circle" style="background-color: ${e.color};"></div>
                <div class="legend-square" style="background-color: ${(s==null?void 0:s.color)||e.color};"></div>
              </div>
              <span class="legend-label" title="${e.varName}">${e.name}</span>
            </div>
          `})}
      </div>
    `}_toggleVariable(e){this.hiddenVariables.has(e)?this.hiddenVariables.delete(e):this.hiddenVariables.add(e),this.hiddenVariables=new Set(this.hiddenVariables),this.requestUpdate()}_renderHSLWheel(){return R`
      <g class="hsl-wheel">
        ${Array.from({length:36}).map((s,r)=>{const i=r*360/36,n=(r+1)*360/36,c=(i+n)/2,l=this._hslToRgb(c,70,60);return R`
            <path
              class="hsl-wheel-segment"
              d="${this._createArcPath(25,100,i,n)}"
              fill="${l}"
            />
          `})}
      </g>
    `}_renderAnchorRange(){const{centerHue:e,range:t}=this.anchorConfig,a=(e-t+360)%360,s=(e+t)%360;return R`
      <path
        class="anchor-range"
        d="${this._createArcPath(95,115,a,s)}"
      />
      <text
        x="0"
        y="-110"
        class="wheel-label"
        style="font-weight: 600;">
        Anchor Range
      </text>
    `}_renderHueShiftTarget(){const e=this.hueShift*Math.PI/180,t=105,a=125,s=Math.cos(e-Math.PI/2)*t,r=Math.sin(e-Math.PI/2)*t,i=Math.cos(e-Math.PI/2)*a,n=Math.sin(e-Math.PI/2)*a;return R`
      <line
        class="hue-shift-indicator"
        x1="${s}"
        y1="${r}"
        x2="${i}"
        y2="${n}"
      />
      <text
        x="${i*1.1}"
        y="${n*1.1}"
        class="wheel-label"
        style="font-weight: 600;">
        Target Hue: ${this.hueShift}°
      </text>
    `}_renderTransformationArrows(){return this.originalColors.length!==this.transformedColors.length?"":R`
      <g class="transform-arrows">
        ${this.originalColors.filter(e=>!this.hiddenVariables.has(e.varName)).map((e,t)=>{const a=this.originalColors.indexOf(e),s=this.transformedColors[a],r=this._colorToPosition(e.color),i=this._colorToPosition(s.color);return Math.sqrt(Math.pow(i.x-r.x,2)+Math.pow(i.y-r.y,2))<2?"":R`
              <line
                class="transform-arrow"
                x1="${r.x}"
                y1="${r.y}"
                x2="${i.x}"
                y2="${i.y}"
              />
            `})}
      </g>
    `}_renderOriginalDots(){return R`
      <g class="original-dots">
        ${this.originalColors.filter(e=>!this.hiddenVariables.has(e.varName)).map(e=>{const t=this._colorToPosition(e.color);return R`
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
    `}_renderTransformedDots(){return R`
      <g class="transformed-dots">
        ${this.transformedColors.filter((e,t)=>{var a;return!this.hiddenVariables.has((a=this.originalColors[t])==null?void 0:a.varName)}).map(e=>{const t=this._colorToPosition(e.color),a=9;return R`
              <rect
                class="transformed-dot"
                x="${t.x-a/2}"
                y="${t.y-a/2}"
                width="${a}"
                height="${a}"
                fill="${e.color}"
                stroke="#ffffff"
                stroke-width="1"
                @mouseenter="${s=>this._handleDotHover(s,true)}"
                @mouseleave="${s=>this._handleDotHover(s,false)}"
              >
                <title>Transformed: ${e.name||"Color"}
${e.color}</title>
              </rect>
            `})}
      </g>
    `}_handleDotHover(e,t){const a=e.target;if(t){if(a.tagName==="circle")a.setAttribute("r","7");else{const r=parseFloat(a.getAttribute("x")),i=parseFloat(a.getAttribute("y")),n=parseFloat(a.getAttribute("width")),c=13,l=(c-n)/2;a.setAttribute("x",r-l),a.setAttribute("y",i-l),a.setAttribute("width",c),a.setAttribute("height",c)}a.setAttribute("stroke-width","2")}else{if(a.tagName==="circle")a.setAttribute("r","5");else{const r=parseFloat(a.getAttribute("x")),i=parseFloat(a.getAttribute("y")),n=parseFloat(a.getAttribute("width")),c=9,l=(n-c)/2;a.setAttribute("x",r+l),a.setAttribute("y",i+l),a.setAttribute("width",c),a.setAttribute("height",c)}a.setAttribute("stroke-width","1")}}_colorToPosition(e){const t=this._parseHSL(e);if(!t)return{x:0,y:0};const{hue:a,saturation:s}=t,r=a*Math.PI/180-Math.PI/2,i=25+s/100*75;return{x:Math.cos(r)*i,y:Math.sin(r)*i}}_createArcPath(e,t,a,s){const r=(a-90)*Math.PI/180,i=(s-90)*Math.PI/180,n=Math.cos(r)*e,c=Math.sin(r)*e,l=Math.cos(i)*e,d=Math.sin(i)*e,p=Math.cos(i)*t,u=Math.sin(i)*t,g=Math.cos(r)*t,b=Math.sin(r)*t,m=s-a>180?1:0;return`
      M ${n} ${c}
      A ${e} ${e} 0 ${m} 1 ${l} ${d}
      L ${p} ${u}
      A ${t} ${t} 0 ${m} 0 ${g} ${b}
      Z
    `}_parseHSL(e){if(!e)return null;if(e.startsWith("hsl")){const a=e.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);if(a)return{hue:parseInt(a[1]),saturation:parseInt(a[2]),lightness:parseInt(a[3])}}const t=this._parseRGB(e);return t?this._rgbToHsl(t.r,t.g,t.b):null}_parseRGB(e){const t=be.parseColor(e);return t?{r:t[0],g:t[1],b:t[2]}:null}_rgbToHsl(e,t,a){const[s,r,i]=be.rgbToHsl(e,t,a);return{hue:Math.round(s),saturation:Math.round(r),lightness:Math.round(i)}}_hslToRgb(e,t,a){return be.hslToRgb(e,t,a)}};w(de,"AlertModeColorWheel"),A(de,"properties",{originalColors:{type:Array},transformedColors:{type:Array},anchorConfig:{type:Object},hueShift:{type:Number},showLabels:{type:Boolean},showArrows:{type:Boolean},hiddenVariables:{type:Set,state:true}}),A(de,"styles",I`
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
      font-size: 8px;
      fill: var(--primary-text-color);
      text-anchor: middle;
      pointer-events: none;
    }

    .legend {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 8px 12px;
      margin-top: 16px;
      font-size: 12px;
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
  `);let je=de;customElements.get("alert-mode-color-wheel")||customElements.define("alert-mode-color-wheel",je);function le({options:f,selected:e,onSelect:t,className:a="",disabled:s=false}){return o`
        <div class="filter-chips ${a}" role="radiogroup"
            style="display: flex; flex-wrap: wrap; gap: var(--ha-space-2);">
            ${f.map(r=>o`
                <ha-button
                    role="radio"
                    aria-checked=${e===r.value?"true":"false"}
                    variant=${e===r.value?"brand":"neutral"}
                    appearance=${e===r.value?"accent":"filled"}
                    title=${r.title??""}
                    ?disabled=${s}
                    @click=${()=>{e!==r.value&&t(r.value)}}>
                    ${r.icon?o`<ha-icon slot="start" icon=${r.icon}></ha-icon>`:""}
                    ${r.swatch?o`<span slot="start" style="display: inline-block; width: 10px; height: 10px; border-radius: var(--ha-border-radius-circle); border: var(--ha-border-width-sm) solid var(--divider-color); background-color: ${r.swatch};"></span>`:""}
                    ${r.label}
                </ha-button>
            `)}
        </div>
    `}w(le,"renderFilterChips");const Ne=class Ne2 extends H{constructor(){super(),this.hass=void 0,this.showGlobal=false,this.disabled=false,this._scopeTab="user",this._adminScopeUserId=null,this._adminScopeDeviceId=null,this._adminUserList=[],this._adminDeviceList=[],this._adminListsLoaded=false,this._globalWasShown=false,this._announcePending=false}_globalShown(){return this.showGlobal===true&&Ve(this.hass)}willUpdate(e){if(!e.has("showGlobal")&&!e.has("hass"))return;const t=this._globalShown();t!==this._globalWasShown&&(this._globalWasShown=t,t?(this._scopeTab="global",this._announcePending=true):this._scopeTab==="global"&&(this._scopeTab="user",this._announcePending=true))}updated(){this._announcePending&&(this._announcePending=false,this._fireChange())}connectedCallback(){super.connectedCallback(),this._loadAdminLists()}setScope(e){e==="global"&&!this._globalShown()||typeof e=="string"&&(this._scopeTab=e)}getCurrentScope(){return this._buildScopeDescriptor()}_isAdmin(){var e,t;return((t=(e=this.hass)==null?void 0:e.user)==null?void 0:t.is_admin)===true}_buildScopeDescriptor(){const e=this._scopeTab,t=e==="user"?this._adminScopeUserId??null:null,a=e==="device"?this._adminScopeDeviceId??null:null,s=this._isAdmin()&&(e==="user"&&t!==null||e==="device"&&a!==null);return{scope:e,userId:t,deviceId:a,isAdminTarget:s}}_fireChange(){this.dispatchEvent(new CustomEvent("scope-changed",{detail:this._buildScopeDescriptor(),bubbles:true,composed:true}))}_adminTargetName(){const e=this._scopeTab;if(e==="user"&&this._adminScopeUserId){const t=this._adminUserList.find(a=>a.id===this._adminScopeUserId);return(t==null?void 0:t.name)??this._adminScopeUserId}if(e==="device"&&this._adminScopeDeviceId){const t=this._adminDeviceList.find(a=>a.id===this._adminScopeDeviceId);return(t==null?void 0:t.name)??this._adminScopeDeviceId}return null}async _loadAdminLists(){var t;if(!this._isAdmin()||this._adminListsLoaded)return;const e=(t=this.hass)==null?void 0:t.connection;if(e){try{const[a,s,r]=await Promise.all([e.sendMessagePromise({type:"lcards/storage/users/list"}).catch(()=>({users:{}})),e.sendMessagePromise({type:"lcards/storage/devices/list"}).catch(()=>({devices:{}})),e.sendMessagePromise({type:"config/auth/list"}).catch(()=>[])]),i=new Set(Object.keys((a==null?void 0:a.users)??{}));this._adminUserList=(Array.isArray(r)?r:[]).filter(n=>(n==null?void 0:n.id)&&!n.system_generated).map(n=>({id:n.id,name:n.name??n.id})),this._adminDeviceList=Object.entries((s==null?void 0:s.devices)??{}).map(([n,c])=>({id:n,name:(c==null?void 0:c.display_name)??n})),this._adminListsLoaded=true,h.debug("[ScopeSelector] Loaded admin lists",{users:this._adminUserList.length,devices:this._adminDeviceList.length})}catch(a){h.warn("[ScopeSelector] Failed to load admin lists:",a)}this.requestUpdate()}}_onTabClick(e){this._scopeTab!==e&&(this._scopeTab=e,this._adminScopeUserId=null,this._adminScopeDeviceId=null,this._fireChange())}_onAdminTargetChange(e){const t=e.detail.value==="__own__"?null:e.detail.value||null,a=this._scopeTab==="user"?this._adminScopeUserId:this._adminScopeDeviceId;t!==a&&(this._scopeTab==="user"?this._adminScopeUserId=t:this._adminScopeDeviceId=t,this._fireChange())}static get styles(){return I`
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
    `}render(){const e=this._scopeTab,t=this._isAdmin(),a=e==="user"?this._adminScopeUserId:this._adminScopeDeviceId,s=t&&a!==null,r=this._adminTargetName();return o`
      <!-- ── SCOPE PILL SWITCHER ── -->
      ${le({className:"scope-tabs",options:[...this._globalShown()?[{value:"global",label:"Global",icon:"mdi:earth"}]:[],{value:"user",label:"User",icon:"mdi:account"},{value:"device",label:"Device",icon:"mdi:laptop"}],selected:e,disabled:this.disabled,onSelect:w(i=>this._onTabClick(i),"onSelect")})}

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
      `:k}

      <!-- ── SCOPE CONTEXT BANNER ── -->
      <div class="scope-context-banner ${s?"admin":"own"}">
        <ha-icon icon="${e==="device"?"mdi:laptop":e==="global"?"mdi:earth":"mdi:account-circle"}"></ha-icon>
        <span>
          ${s?o`Editing <strong>${e}</strong> overrides for <strong>${r}</strong>`:e==="global"?o`Editing <strong>global</strong> overrides: applied to all users on this install`:o`Editing your own <strong>${e}</strong> overrides`}
        </span>
      </div>
    `}};w(Ne,"LCARdSScopeSelector"),A(Ne,"properties",{hass:{type:Object},showGlobal:{type:Boolean},disabled:{type:Boolean},_scopeTab:{type:String,state:true},_adminScopeUserId:{type:String,state:true},_adminScopeDeviceId:{type:String,state:true},_adminUserList:{type:Array,state:true},_adminDeviceList:{type:Array,state:true},_adminListsLoaded:{type:Boolean,state:true}});let Ye=Ne;customElements.get("lcards-scope-selector")||customElements.define("lcards-scope-selector",Ye);const O=w(f=>`Text colour rendered on top of ${f}.`,"textOn"),Xt=w(f=>`Icon colour rendered on top of ${f}.`,"iconOn"),J=w(f=>`Indicator colour HA-LCARS switches --lcars-alert-color to during a ${f} alert.`,"alertVariant"),ne=w(f=>`Background colour for a ${f}-variant ha-label-badge.`,"labelBadgeVariant"),Zt=[{key:"primary-color",label:"Primary Colour",group:"Core",role:"primary",tone:40,description:"Home Assistant's own accent colour: buttons, active toggles, selected tabs, and focus rings across stock Home Assistant UI."},{key:"accent-color",label:"Accent Colour",group:"Core",role:"primary",tone:40,description:"A secondary accent used alongside Primary Colour for less prominent highlights in stock Home Assistant components."},{key:"primary-background-color",label:"Primary Background",group:"Core",live:true,description:"The base page background behind every card and panel."},{key:"secondary-background-color",label:"Secondary Background",group:"Core",role:"neutral",tone:20,description:"Background for secondary surfaces: dialogs, list rows, form fields."},{key:"card-background-color",label:"Card Background",group:"Core",role:"neutral",tone:20,description:"Background colour of ha-card and every Lovelace card by default."},{key:"lcars-background-color",label:"LCARS Background",group:"Core",live:true,description:"HA-LCARS's own page background, layered under Primary Background for the LCARS look."},{key:"divider-color",label:"Divider",group:"Core",live:true,description:"Colour of divider lines between list items and sections (HA-LCARS's own default is transparent)."},{key:"primary-text-color",label:"Primary Text",group:"Text",live:true,description:"Default text colour used almost everywhere in stock Home Assistant UI."},{key:"secondary-text-color",label:"Secondary Text",group:"Text",live:true,description:"Muted/secondary text: captions, helper text, timestamps."},{key:"text-primary-color",label:"Text on Primary Background",group:"Text",live:true,description:"Text/icon colour placed on surfaces coloured with Primary Colour (e.g. filled buttons)."},{key:"text-accent-color",label:"Text on Accent Background",group:"Text",live:true,description:"Text/icon colour placed on surfaces coloured with Accent Colour."},{key:"disabled-text-color",label:"Disabled Text",group:"Text",live:true,description:"Text colour for disabled controls and unavailable entities."},{key:"lcars-primary-text",label:"LCARS Primary Text",group:"Text",live:true,description:"Default LCARS-styled text colour, layered under Home Assistant's own Primary Text."},{key:"lcars-secondary-text",label:"LCARS Secondary Text",group:"Text",fixed:"#bebebe",fixedDark:"#ffffff",description:"A dimmer LCARS text tone, derived from LCARS Primary Text for less prominent labels."},{key:"lcars-background-text",label:"LCARS Background Text",group:"Text",live:true,description:O("LCARS Background")},{key:"success-color",label:"Success",group:"Status Colours",role:"green",tone:40,description:"Colour for success alerts, badges, and positive indicators across stock Home Assistant UI."},{key:"warning-color",label:"Warning",group:"Status Colours",role:"orange",tone:40,description:"Colour for warning alerts and caution indicators."},{key:"error-color",label:"Error",group:"Status Colours",role:"red",tone:40,description:"Colour for error alerts and failure indicators."},{key:"info-color",label:"Info",group:"Status Colours",role:"primary",tone:40,description:"Colour for informational alerts and neutral notices."},{key:"state-active-color",label:"State: Active",group:"Status Colours",live:true,description:"Global Fallback: an entity icon's colour for any 'active' state with no more specific var set (see Domain & State Colours)."},{key:"state-inactive-color",label:"State: Inactive",group:"Status Colours",live:true,description:"Global Fallback: an entity icon's colour for any 'inactive' state with no more specific var set."},{key:"state-unavailable-color",label:"State: Unavailable",group:"Status Colours",live:true,description:"Icon colour for an entity whose state is unavailable."},{key:"state-unknown-color",label:"State: Unknown",group:"Status Colours",live:true,description:"Icon colour for an entity whose state is unknown."},{key:"state-color",label:"State: Default Icon",group:"Status Colours",live:true,description:"Default icon colour for domains/states with no active/inactive distinction at all."},{key:"label-badge-text-color",label:"Label Badge Text",group:"Status Colours",live:true,description:"Text colour shown on every ha-label-badge, regardless of its background variant."},{key:"label-badge-red",label:"Label Badge: Red",group:"Status Colours",role:"red",tone:40,description:ne("red")},{key:"label-badge-yellow",label:"Label Badge: Yellow",group:"Status Colours",role:"orange",tone:40,description:ne("yellow")},{key:"label-badge-blue",label:"Label Badge: Blue",group:"Status Colours",role:"primary",tone:40,description:ne("blue")},{key:"label-badge-green",label:"Label Badge: Green",group:"Status Colours",role:"green",tone:40,description:ne("green")},{key:"label-badge-grey",label:"Label Badge: Grey",group:"Status Colours",role:"neutral",tone:60,description:ne("grey")},{key:"energy-non-fossil-color",label:"Energy: Non-Fossil",group:"Status Colours",role:"green",tone:40,description:"Colour for the non-fossil energy indicator on the Energy dashboard's distribution card."},{key:"lcars-ui-primary",label:"LCARS UI Primary",group:"LCARS UI",role:"primary",tone:40,description:"The boldest of HA-LCARS's 4 UI colour tiers: the most prominent chrome elements (see UI Colour Tiers preview)."},{key:"lcars-ui-primary-text",label:"LCARS UI Primary Text",group:"LCARS UI",live:true,description:O("LCARS UI Primary")},{key:"lcars-ui-secondary",label:"LCARS UI Secondary",group:"LCARS UI",role:"neutral",tone:60,description:"The second of HA-LCARS's 4 UI colour tiers."},{key:"lcars-ui-secondary-text",label:"LCARS UI Secondary Text",group:"LCARS UI",live:true,description:O("LCARS UI Secondary")},{key:"lcars-ui-tertiary",label:"LCARS UI Tertiary",group:"LCARS UI",role:"primary",tone:40,description:"The third of HA-LCARS's 4 UI colour tiers."},{key:"lcars-ui-tertiary-text",label:"LCARS UI Tertiary Text",group:"LCARS UI",live:true,description:O("LCARS UI Tertiary")},{key:"lcars-ui-quaternary",label:"LCARS UI Quaternary",group:"LCARS UI",role:"neutral",tone:20,description:"The most muted of HA-LCARS's 4 UI colour tiers."},{key:"lcars-ui-quaternary-text",label:"LCARS UI Quaternary Text",group:"LCARS UI",role:"neutral",tone:90,description:O("LCARS UI Quaternary")},{key:"lcars-ui-accent-color",label:"LCARS UI Accent",group:"LCARS UI",role:"primary",tone:40,description:"A dedicated accent tier, separate from the primary/secondary/tertiary/quaternary stack, for standout chrome elements."},{key:"lcars-ui-accent-text",label:"LCARS UI Accent Text",group:"LCARS UI",live:true,description:O("LCARS UI Accent")},{key:"lcars-ui-text-heading",label:"LCARS UI Heading Text",group:"LCARS UI",role:"neutral",tone:90,description:"Heading text colour for LCARS-styled panels and section titles."},{key:"lcars-ui-app-header-background-color",label:"App Header Background",group:"LCARS UI",role:"primary",tone:40,description:"Background colour of Home Assistant's top app header bar."},{key:"lcars-ui-app-header-text-color",label:"App Header Text",group:"LCARS UI",live:true,description:O("App Header Background")},{key:"lcars-ui-app-header-clock",label:"App Header Clock",group:"LCARS UI",role:"neutral",tone:90,description:"Colour of the clock shown in the app header, if enabled."},{key:"lcars-ui-config-button",label:"Config Button",group:"LCARS UI",role:"primary",tone:40,description:"Background colour of the settings/config button chip."},{key:"lcars-ui-config-icon",label:"Config Icon",group:"LCARS UI",live:true,description:Xt("Config Button")},{key:"lcars-card-top-color",label:"Card Top",group:"Cards",role:"primary",tone:40,description:"Top band colour for HA-LCARS's card_mod card styling (header-*/top card_mod classes)."},{key:"lcars-card-top-text",label:"Card Top Text",group:"Cards",live:true,description:O("Card Top")},{key:"lcars-card-mid-color",label:"Card Middle",group:"Cards",role:"neutral",tone:60,description:"Middle band colour for HA-LCARS's card_mod card styling (middle-* card_mod classes)."},{key:"lcars-card-mid-text",label:"Card Middle Text",group:"Cards",live:true,description:O("Card Middle")},{key:"lcars-card-button-color",label:"Card Button",group:"Cards",role:"primary",tone:40,description:"Colour for HA-LCARS's card_mod button classes (button-small/-large/-lozenge/-bullet)."},{key:"lcars-card-button-text",label:"Card Button Text",group:"Cards",live:true,description:O("Card Button")},{key:"lcars-card-bottom-color",label:"Card Bottom",group:"Cards",role:"neutral",tone:60,description:"Bottom band colour for HA-LCARS's card_mod card styling (footer-*/bottom card_mod classes)."},{key:"lcars-card-bottom-text",label:"Card Bottom Text",group:"Cards",live:true,description:O("Card Bottom")},{key:"lcars-settings-card-color",label:"Settings Card",group:"Cards",role:"neutral",tone:60,description:"Background colour for HA-LCARS's settings-card card_mod class."},{key:"lcars-settings-card-text",label:"Settings Card Text",group:"Cards",role:"neutral",tone:90,description:O("Settings Card")},{key:"mdc-theme-primary",label:"MDC Theme Primary",group:"Cards",role:"neutral",tone:90,description:"Primary colour for legacy Material (MWC) components still used in Home Assistant: alerts, dialogs, entity pickers."},{key:"mdc-theme-secondary",label:"MDC Theme Secondary",group:"Cards",role:"neutral",tone:90,description:"Secondary colour for the same legacy Material components."},{key:"mdc-theme-on-primary",label:"MDC Theme On Primary",group:"Cards",live:true,description:O("MDC Theme Primary")},{key:"mdc-theme-on-secondary",label:"MDC Theme On Secondary",group:"Cards",live:true,description:O("MDC Theme Secondary")},{key:"control-circular-slider-background",label:"Thermostat Slider Background",group:"Cards",role:"neutral",tone:20,description:"Track background colour for the circular thermostat/climate slider control."},{key:"lcars-sidebar-background",label:"Sidebar Background",group:"Sidebar",live:true,description:"Background colour of the Home Assistant sidebar navigation panel."},{key:"lcars-sidebar-text",label:"Sidebar Text",group:"Sidebar",role:"neutral",tone:90,description:"Heading/label text colour in the sidebar, distinct from individual item text."},{key:"lcars-sidebar-icon-color",label:"Sidebar Icon",group:"Sidebar",role:"neutral",tone:90,description:"Icon colour for unselected sidebar navigation items."},{key:"lcars-sidebar-icon-background",label:"Sidebar Icon Background",group:"Sidebar",role:"neutral",tone:20,description:"Background chip colour behind each sidebar item's icon."},{key:"lcars-sidebar-item-color",label:"Sidebar Item",group:"Sidebar",role:"neutral",tone:90,description:"Text colour for unselected sidebar navigation items."},{key:"lcars-sidebar-selected-color",label:"Sidebar Selected",group:"Sidebar",role:"primary",tone:40,description:"Colour used for the currently-selected sidebar item (icon and text)."},{key:"lcars-sidebar-notification-color",label:"Sidebar Notification",group:"Sidebar",role:"red",tone:40,description:"Background colour for the notification-count badge on sidebar items."},{key:"lcars-tooltip-background",label:"Tooltip Background",group:"Tooltip & Misc",role:"neutral",tone:60,description:"Background colour of Home Assistant's hover tooltips (e.g. an entity's more-info tooltip)."},{key:"lcars-tooltip-text",label:"Tooltip Text",group:"Tooltip & Misc",live:true,description:O("Tooltip Background")},{key:"lcars-ripple-color",label:"Ripple Effect",group:"Tooltip & Misc",role:"primary",tone:40,description:"Tint colour for the press/hover ripple effect on interactive HA-LCARS elements."},{key:"input-dropdown-icon-color",label:"Input Dropdown Icon",group:"Tooltip & Misc",role:"neutral",tone:90,description:"Dropdown-arrow icon colour on multi-select form fields."},{key:"ha-outlined-field-container-color",label:"Outlined Field Container",group:"Tooltip & Misc",role:"neutral",tone:90,description:"Border/container colour for Home Assistant's newer outlined text-field component."},{key:"markdown-code-text-color",label:"Markdown Code Text",group:"Tooltip & Misc",live:true,description:"Text colour for inline code blocks rendered inside markdown cards and the assist chat."},{key:"code-editor-background-color",label:"Code Editor Background",group:"Tooltip & Misc",live:true,description:"Background colour of Home Assistant's built-in YAML/code editor."},{key:"lcars-alert-color",label:"Alert (current)",group:"Alert Colours",live:true,description:"The currently-active alert indicator colour. HA-LCARS switches this between the variants below at runtime."},{key:"lcars-alert-red",label:"Alert: Red",group:"Alert Colours",live:true,description:J("Red")},{key:"lcars-alert-yellow",label:"Alert: Yellow",group:"Alert Colours",live:true,description:J("Yellow")},{key:"lcars-alert-blue",label:"Alert: Blue",group:"Alert Colours",live:true,description:J("Blue")},{key:"lcars-alert-white",label:"Alert: White",group:"Alert Colours",live:true,description:J("White")},{key:"lcars-alert-uv",label:"Alert: UV",group:"Alert Colours",live:true,description:J("UV")},{key:"lcars-alert-uvc",label:"Alert: UVC",group:"Alert Colours",live:true,description:J("UVC")}],ea=new Set(Zt.map(f=>f.key)),ze=[{value:"green_alert",label:"Green alert (normal)",short:"GRN",dot:"var(--success-color)"},{value:"red_alert",label:"Red alert",short:"RED",dot:"var(--error-color)"},{value:"blue_alert",label:"Blue alert",short:"BLU",dot:"var(--info-color)"},{value:"yellow_alert",label:"Yellow alert",short:"YEL",dot:"var(--warning-color)"},{value:"gray_alert",label:"Gray alert",short:"GRY",dot:"var(--disabled-color)"},{value:"black_alert",label:"Black alert",short:"BLK",dot:"var(--primary-background-color)"}],ta=[{title:"UI Colours",colors:[{name:"Primary",key:"lcars-ui-primary"},{name:"Secondary",key:"lcars-ui-secondary"},{name:"Tertiary",key:"lcars-ui-tertiary"},{name:"Quaternary",key:"lcars-ui-quaternary"},{name:"Accent",key:"lcars-ui-accent-color"}]},{title:"Card Colours",colors:[{name:"Top",key:"lcars-card-top-color"},{name:"Mid",key:"lcars-card-mid-color"},{name:"Button",key:"lcars-card-button-color"},{name:"Bottom",key:"lcars-card-bottom-color"},{name:"Settings",key:"lcars-settings-card-color"}]},{title:"Alert Colours",colors:[{name:"Current",key:"lcars-alert-color"},{name:"Red",key:"lcars-alert-red"},{name:"Yellow",key:"lcars-alert-yellow"},{name:"Blue",key:"lcars-alert-blue"},{name:"White",key:"lcars-alert-white"},{name:"UV",key:"lcars-alert-uv"},{name:"UVC",key:"lcars-alert-uvc"}]},{title:"State Colours",colors:[{name:"Success",key:"success-color"},{name:"Warning",key:"warning-color"},{name:"Error",key:"error-color"},{name:"Info",key:"info-color"},{name:"Active",key:"state-active-color"},{name:"Inactive",key:"state-inactive-color"},{name:"Unavailable",key:"state-unavailable-color"},{name:"Unknown",key:"state-unknown-color"}]}];function mt(){return ta.map(f=>({title:f.title,colors:f.colors.filter(e=>ea.has(e.key)).map(e=>({name:e.name,cssVar:`--${e.key}`}))}))}w(mt,"getAlertLabColorGroups");const st=class st2 extends H{static get properties(){return{hass:{type:Object},_tokens:{type:Array,state:true},_filteredTokens:{type:Array,state:true},_searchQuery:{type:String,state:true},_selectedCategory:{type:String,state:true},_isLoading:{type:Boolean,state:true},_activeTheme:{type:Object,state:true},_sortColumn:{type:String,state:true},_sortDirection:{type:String,state:true},_activeView:{type:String,state:true},_cssVariables:{type:Array,state:true},_filteredCssVars:{type:Array,state:true},_haThemeName:{type:String,state:true},_allCssVariables:{type:Array,state:true},_filteredAllVars:{type:Array,state:true},_selectedAllVarsCategory:{type:String,state:true},_selectedFamily:{type:String,state:true},_cssVarSortColumn:{type:String,state:true},_cssVarSortDirection:{type:String,state:true},_alertModePreview:{type:Boolean,state:true},_selectedAlertMode:{type:String,state:true},_alertLabParams:{type:Object,state:true},_livePreviewEnabled:{type:Boolean,state:true},_originalLcarsColors:{type:Object,state:true},_showFullPreview:{type:Boolean,state:true},_activeVizTab:{type:String,state:true},_helperSaveMessage:{type:Object,state:true},_overridesScopeInfo:{type:Object,state:true},_overridesError:{type:String,state:true},_overridesFilter:{type:String,state:true},_activeEditToken:{type:String,state:true},_editPendingValue:{type:String,state:true},_scopeOverridesCache:{type:Object,state:true},_overridesLoading:{type:Boolean,state:true}}}constructor(){super(),this.hass=void 0,this._tokens=[],this._filteredTokens=[],this._searchQuery="",this._selectedCategory="all",this._isLoading=false,this._selectedFamily="all",this._activeTheme=null,this._sortColumn="path",this._sortDirection="asc",this._cssVarSortColumn="hue",this._cssVarSortDirection="asc",this._activeView="alert-lab",this._cssVariables=[],this._filteredCssVars=[],this._haThemeName="Unknown",this._allCssVariables=[],this._filteredAllVars=[],this._selectedAllVarsCategory="all",this._expandedCategories=new Set,this._expandedTokenCategories=new Set,this._alertModePreview=false,this._selectedAlertMode="red_alert",this._alertLabParams={},this._livePreviewEnabled=false,this._originalLcarsColors=null,this._showFullPreview=false,this._activeVizTab="preview",this._helperSaveMessage=null,this._overridesScopeInfo={scope:"user",userId:null,deviceId:null,isAdminTarget:false},this._overridesError=null,this._overridesFilter="",this._activeEditToken=null,this._editPendingValue="",this._scopeOverridesCache=null,this._overridesLoading=false,this._handleKeydown=this._handleKeydown.bind(this)}connectedCallback(){super.connectedCallback(),document.addEventListener("keydown",this._handleKeydown,true),this._initialize()}_initialize(){var e;h.debug("[ThemeTokenBrowser] Initializing"),this._scanCssVariables(),this._scanAllCssVariables(),this._detectHaTheme(),this._applyFilters(),this._originalLcarsColors=Tt(document.documentElement),(e=window.lcards)!=null&&e.getAlertMode&&(this._selectedAlertMode=window.lcards.getAlertMode(),h.debug("[AlertLab] Initialized with current mode:",this._selectedAlertMode)),this._loadAlertLabFromHelpers()}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("keydown",this._handleKeydown,true)}_handleKeydown(e){var t;if((e.ctrlKey||e.metaKey)&&e.key==="f"){e.preventDefault(),e.stopPropagation();const a=(t=this.shadowRoot)==null?void 0:t.querySelector(".dialog-search");a&&a.focus();return}}static get styles(){return[P,Wt,I`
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
        font-weight: 500;
        color: var(--primary-text-color);
        display: flex;
        align-items: center;
        gap: var(--ha-space-2);
      }

      .theme-info-badge strong {
        color: var(--secondary-text-color);
        font-weight: normal;
      }

      .theme-info-badge .theme-name {
        color: var(--primary-color);
        font-weight: 600;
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
        font-weight: 600;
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
        font-weight: bold;
        padding: 2px 0;
      }

      .resolved-value {
        color: var(--primary-text-color);
        font-weight: 500;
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
        font-weight: 500;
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
        font-weight: 600;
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
        font-weight: 500;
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
        font-size: 9px;
        text-align: center;
        color: var(--secondary-text-color);
        flex-shrink: 0;
        line-height: 12px;
        font-weight: 600;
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
        font-size: 14px;
        color: var(--primary-text-color);
        font-weight: 500;
      }

      .slider-value {
        font-size: var(--ha-font-size-m);
        color: var(--primary-color);
        font-weight: 600;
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
        font-size: 16px;
        font-weight: 500;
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
        font-size: 14px;
        font-weight: 600;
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
        font-weight: 600;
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
        font-size: 16px;
        font-weight: 600;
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
        font-size: 16px;
        font-weight: 600;
        color: var(--primary-text-color);
      }

      .color-wheel-explanation h6 {
        margin: 0 0 var(--ha-space-2) 0;
        font-size: 14px;
        font-weight: 600;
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
        font-weight: 600;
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
        font-weight: 600;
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
        font-weight: 600;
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
                  ${ze.map(e=>this._renderAlertModeConfigRow(e))}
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
    `}_clearSearch(){var t;this._searchQuery="",this._activeView==="tokens"?this._applyFilters():this._activeView==="css-vars"?this._applyCssVarFilters():this._activeView==="all-vars"&&this._applyAllVarsFilters();const e=(t=this.shadowRoot)==null?void 0:t.querySelector(".dialog-search");e&&e.focus()}_renderCategoryFilters(){const e=this._getCategories(),t=[{label:"All",value:"all",count:this._tokens.length},...e];return le({className:"category-filters",options:t.map(a=>({value:a.value,label:`${a.label} (${a.count})`})),selected:this._selectedCategory,onSelect:w(a=>this._selectCategory(a),"onSelect")})}_renderAllVarsCategoryFilters(){const e=this._allCssVariables||[],t={"ha-legacy":{label:"Home Assistant Legacy",count:0},"ha-color":{label:"Home Assistant Color",count:0},"ha-space":{label:"Home Assistant Spacing",count:0},"ha-shape":{label:"Home Assistant Shape",count:0},"ha-motion":{label:"Home Assistant Motion",count:0},"ha-type":{label:"Home Assistant Typography",count:0},"ha-elevation":{label:"Home Assistant Elevation",count:0},"ha-system":{label:"Home Assistant System",count:0},material:{label:"Material",count:0},wa:{label:"WebAwesome",count:0},states:{label:"States",count:0},"card-mod":{label:"Card-Mod",count:0},lcars:{label:"LCARS",count:0},lcards:{label:"LCARdS",count:0},app:{label:"App",count:0},other:{label:"Other",count:0}};e.forEach(s=>{t[s.category]&&t[s.category].count++});const a=[{label:"All",value:"all",count:e.length},...Object.entries(t).filter(([s,r])=>r.count>0).map(([s,r])=>({label:r.label,value:s,count:r.count}))];return le({className:"category-filters",options:a.map(s=>({value:s.value,label:`${s.label} (${s.count})`})),selected:this._selectedAllVarsCategory,onSelect:w(s=>this._selectAllVarsCategory(s),"onSelect")})}_renderDialogBody(){var e;if(this._activeView==="css-vars")return this._renderCssVarsView();if(this._activeView==="all-vars")return this._renderAllVarsView();if(this._activeView==="alert-lab")return this._renderAlertLab();if(this._activeView==="generator")return import("./lcards-theme-generator-view-07Ubzkrm.js").catch(t=>h.error("[ThemeTokenBrowser] Failed to load the theme generator:",t)),o`
        <div class="dialog-body">
          <lcards-theme-generator-view .hass=${this.hass}></lcards-theme-generator-view>
        </div>
      `;if(this._activeView==="overrides")return this._renderOverridesView();try{if(h.debug("[ThemeTokenBrowser] Rendering dialog body",{filteredTokens:(e=this._filteredTokens)==null?void 0:e.length}),!this._filteredTokens||this._filteredTokens.length===0)return o`
          <div class="empty-state">
            <ha-icon icon="mdi:${this._searchQuery?"magnify-remove-outline":"palette"}"></ha-icon>
            <p>${this._searchQuery?`No tokens found matching "${this._searchQuery}"`:"No tokens found"}</p>
            <p style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color); max-width: 400px;">
              ${this._searchQuery?"Try a different search term, or clear the search to see all tokens.":this._selectedCategory!=="all"?'Try selecting a different category or "All" to see more tokens.':"No theme tokens are available in the current theme."}
            </p>
          </div>
        `;const t=this._groupTokensByCategory(this._getSortedTokens());return o`
        <div class="dialog-body">
          ${Object.entries(t).map(([a,s])=>{const r=this._expandedTokenCategories.has(`token-${a}`);return o`
              <lcards-form-section
                .header=${this._formatCategoryName(a)}
                .secondary=${`${s.length} tokens`}
                ?expanded=${r}
                @expanded-changed=${()=>this._toggleTokenCategory(a)}>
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
                    ${s.map(i=>this._renderTokenRow(i))}
                  </tbody>
                </table>
              </lcards-form-section>
            `})}
        </div>
      `}catch(t){return h.error("[ThemeTokenBrowser] Error rendering dialog body:",t),o`
        <div class="empty-state">
          <ha-icon icon="mdi:alert-circle"></ha-icon>
          <p>Error loading tokens</p>
          <p style="font-size: var(--ha-font-size-s);">Check console for details</p>
        </div>
      `}}_formatTokenValue(e){if(e==null)return"(no value)";if(typeof e=="object"){if(Array.isArray(e))return`[Array: ${e.length} items]`;try{const t=JSON.stringify(e,null,2);return t.length<100?t:`{Object: ${Object.keys(e).length} keys}`}catch{return"[Complex Object]"}}return String(e)}_renderTokenRow(e){const t=this._formatTokenValue(e.value),a=e.resolvedFrom&&e.resolvedFrom!==e.value,s=this._formatTokenValue(e.rawValue!==void 0?e.rawValue:e.value);return o`
      <tr>
        <td class="token-path-cell">theme:${e.path}</td>
        <td class="token-value-cell">
          ${a?o`
            <div class="token-resolution">
              <div class="raw-value" title="Raw value in theme">
                ${s}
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
              @click=${r=>this._copyTokenSyntax(e.path,r)}
              .label=${"Copy token syntax"}
              .path=${"M8 3C9.66 3 11 4.34 11 6S9.66 9 8 9 5 7.66 5 6 6.34 3 8 3M8 11C10.76 11 16 12.36 16 15V17H0V15C0 12.36 5.24 11 8 11M6 8C6 9.11 6.9 10 8 10 9.11 10 10 9.11 10 8V7H12V8C12 10.21 10.21 12 8 12S4 10.21 4 8V7H6V8M13.54 5.29C13.54 6.31 13.08 7.2 12.38 7.83L13.5 8.95L14.91 7.54C16.18 6.27 16.95 4.55 16.95 2.67V1H15.28V2.67C15.28 4.03 14.77 5.3 13.91 6.24L12.5 7.65C12.13 7.28 11.85 6.82 11.68 6.31L10 6.31C10.15 7.19 10.6 7.97 11.26 8.55L9.85 9.96C9.11 9.32 8.54 8.47 8.22 7.5H6.5C6.82 8.93 7.65 10.2 8.85 11.09L10.26 9.68C9.6 9.09 9.08 8.32 8.75 7.45L10.43 7.45C10.77 8.31 11.37 9.05 12.15 9.55L13.56 8.14C14.63 7.07 15.21 5.63 15.21 4.04V2.37H13.54V4.04C13.54 4.47 13.54 4.88 13.54 5.29Z"}>
            </ha-icon-button>
            <ha-icon-button
              @click=${r=>this._copyValue(e.value,r)}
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
        `:e.category==="fonts"||e.category==="typography"?this._renderTextPreview(e):o``}catch(t){return h.warn("[ThemeTokenBrowser] Error rendering preview:",t),o``}}_renderAlertModeSwatches(e,t,a=false){var c;const s=ze.map(l=>({name:l.value,label:l.label,shortLabel:l.short})),r=this._getCurrentAlertMode(),i=a?t:`--lcards-${t.split(".").pop()}`,n=((c=this._originalLcarsColors)==null?void 0:c[i])||e;return o`
      <div>
        <div class="alert-mode-swatches">
          ${s.map(l=>{const d=l.name==="green_alert"?n:this._getAlertModeColor(n,i,l.name),p=l.name===r;return o`
              <div
                class="alert-swatch ${p?"active-mode":""}"
                style="background-color: ${d};"
                title="${l.label}: ${d}"
                @click=${u=>this._copyResolvedColor(d,u)}>
              </div>
            `})}
        </div>
        <div class="alert-mode-legend">
          ${s.map(l=>o`
            <div class="alert-legend-label">${l.shortLabel}</div>
          `)}
        </div>
      </div>
    `}_renderTextPreview(e){try{const t=e.path.toLowerCase(),a=e.value;let s="";if(t.includes("family")&&typeof a=="string")s=`font-family: ${a};`;else if(t.includes("size")&&typeof a=="string")s=`font-size: ${a};`;else if(t.includes("weight")&&(typeof a=="string"||typeof a=="number"))s=`font-weight: ${a};`;else if(t.includes("line-height")&&typeof a=="string")s=`line-height: ${a};`;else return o``;return o`
        <div class="text-preview" style="${s}">Aa</div>
      `}catch(t){return h.warn("[ThemeTokenBrowser] Error rendering text preview:",t),o``}}_renderCssVarsView(){const e=this._filteredCssVars||this._cssVariables||[];if(e.length===0)return o`
        <div class="empty-state">
          <ha-icon icon="mdi:palette-swatch-outline"></ha-icon>
          <p>No CSS variables found</p>
        </div>
      `;const t=w(i=>{var n;return this._selectedFamily==="all"||i.isColor&&((n=i.colorSortKey)==null?void 0:n.family)===this._selectedFamily},"matchesFamily");let a=e.filter(i=>i.category==="lcars"&&t(i)),s=e.filter(i=>i.category==="lcards"&&t(i));const r=this._getCssVarComparator();return a=[...a].sort(r),s=[...s].sort(r),o`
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
            ${s.length>0?o`
              <h4>LCARdS Injected (${s.length})</h4>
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
                  ${s.map(i=>this._renderCssVarRow(i))}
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
    `}_renderAllVarsView(){let e=this._filteredAllVars||this._allCssVariables||[];if(this._selectedFamily!=="all"&&(e=e.filter(s=>{var r;return!s.isColor||((r=s.colorSortKey)==null?void 0:r.family)===this._selectedFamily})),e.length===0)return o`
        <div class="empty-state">
          <ha-icon icon="mdi:palette-swatch-outline"></ha-icon>
          <p>No CSS variables found</p>
        </div>
      `;const t={"ha-legacy":{title:"Home Assistant Legacy Semantic (--primary-*, --text-*, etc.)",vars:[]},"ha-color":{title:"Home Assistant Color System (--ha-color-*)",vars:[]},"ha-space":{title:"Home Assistant Spacing Scale (--ha-space-*)",vars:[]},"ha-shape":{title:"Home Assistant Shape: Border Radius & Width",vars:[]},"ha-motion":{title:"Home Assistant Motion: Animation Durations",vars:[]},"ha-type":{title:"Home Assistant Typography: Font & Line Height",vars:[]},"ha-elevation":{title:"Home Assistant Elevation: Box Shadows",vars:[]},"ha-system":{title:"Home Assistant System (icons, chips, dialogs, …)",vars:[]},material:{title:"Material Design (--mdc-*, --md-*)",vars:[]},wa:{title:"WebAwesome (--wa-*)",vars:[]},states:{title:"Entity State Colours (--state-*)",vars:[]},"card-mod":{title:"Card-Mod Variables",vars:[]},lcars:{title:"HA-LCARS Theme (--lcars-*)",vars:[]},lcards:{title:"LCARdS Injected (--lcards-*)",vars:[]},app:{title:"App-Specific (--app-*)",vars:[]},other:{title:"Other Variables",vars:[]}};e.forEach(s=>{t[s.category]&&t[s.category].vars.push(s)});const a=this._selectedAllVarsCategory==="all"?t:{[this._selectedAllVarsCategory]:t[this._selectedAllVarsCategory]};return o`
      <div class="dialog-body">
        ${Object.entries(a).map(([s,r])=>{if(!r||r.vars.length===0)return"";const i=this._expandedCategories.has(s);return o`
            <lcards-form-section
              .header=${r.title}
              .secondary=${`${r.vars.length} variables`}
              ?expanded=${i}
              @expanded-changed=${()=>this._toggleCategory(s)}>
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
                  ${r.vars.map(n=>this._renderCssVarRow(n))}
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
    `}_renderAlertLab(){var t;const e=ae(this._selectedAlertMode);return o`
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
                .selector=${{select:{mode:"dropdown",options:ze.map(a=>({value:a.value,label:a.label}))}}}
                @value-changed=${this._handleModeChange}
              ></ha-selector>

              <ha-selector
                .hass="${this.hass}"
                .label="${"Apply the mode when selected"}"
                .value="${this._livePreviewEnabled}"
                .selector=${{boolean:{}}}
                @value-changed="${a=>this._livePreviewEnabled=a.detail.value}"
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

              ${(t=e.contrastEnhancement)!=null&&t.enabled?o`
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
    `}_renderParameterSlider(e,t,a,s,r,i,n){return o`
      <ha-selector
        .hass="${this.hass}"
        .label="${t}"
        .value="${n||a}"
        .selector=${{number:{min:a,max:s,step:r,mode:"slider",unit_of_measurement:i}}}
        @value-changed="${c=>this._handleParamChange(e,c.detail.value)}"
      ></ha-selector>
    `}_renderAlertModePreviewSwatches(){const e=mt();return o`
      <div class="preview-swatches-container">
        ${e.map(t=>o`
          <div class="preview-swatch-group">
            <h5 class="swatch-group-title">${t.title}</h5>
            <div class="preview-swatches-grid">
              ${t.colors.map(a=>{var i;const s=((i=this._originalLcarsColors)==null?void 0:i[a.cssVar])||getComputedStyle(document.documentElement).getPropertyValue(a.cssVar).trim(),r=me(s,this._selectedAlertMode);return o`
                  <div class="preview-swatch-item">
                    <div
                      class="preview-swatch"
                      style="background-color: ${r}"
                      title="${a.name}: ${r}"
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
          ${e.map(t=>{const a=this._originalLcarsColors[t],s=me(a,this._selectedAlertMode);return o`
              <div class="comparison-row">
                <div class="comparison-var-name">
                  <code>${t}</code>
                </div>
                <div class="comparison-color-cell">
                  <div class="comparison-swatch" style="background-color: ${a}"></div>
                  <code class="comparison-hex">${a}</code>
                </div>
                <div class="comparison-color-cell">
                  <div class="comparison-swatch" style="background-color: ${s}"></div>
                  <code class="comparison-hex">${s}</code>
                </div>
              </div>
            `})}
        </div>
      </div>
    `}_renderColorWheel(){if(!this._originalLcarsColors||Object.keys(this._originalLcarsColors).length===0)return o`
        <lcards-message type="warning" message="The theme's original colours weren't captured. Reload the page to see the wheel."></lcards-message>
      `;const t=mt().flatMap(r=>r.colors).filter(r=>this._originalLcarsColors[r.cssVar]).map(r=>({color:this._originalLcarsColors[r.cssVar],varName:r.cssVar,name:r.name})),a=t.map(r=>({color:me(r.color,this._selectedAlertMode),name:r.name})),s=ae(this._selectedAlertMode);return o`
      <div class="color-wheel-layout">
        <div class="color-wheel-visual">
          <alert-mode-color-wheel
            .originalColors=${t}
            .transformedColors=${a}
            .anchorConfig=${s.hueAnchor||null}
            .hueShift=${s.hueShift}
            .showArrows=${true}
          ></alert-mode-color-wheel>
        </div>

        <div class="color-wheel-explanation">
          ${Qt({header:"Reading the wheel",icon:"mdi:help-circle-outline",open:true,body:o`
              <ul>
                <li><strong>Circles</strong> (black border): the theme's colours in green alert.</li>
                <li><strong>Squares</strong> (white border): the same colours in ${this._getModeName(this._selectedAlertMode)}.</li>
                <li><strong>Arrows</strong>: how each colour moves. Hover a shape to enlarge it.</li>
                <li><strong>Distance from the centre</strong> is saturation (grey in the middle, vivid at the edge); <strong>angle</strong> is hue (0° red, 120° green, 240° blue).</li>
              </ul>
              ${s.hueAnchor?o`<p><strong>Hue anchor:</strong> the shaded arc is the target range (${s.hueAnchor.centerHue-s.hueAnchor.range}° to ${s.hueAnchor.centerHue+s.hueAnchor.range}°); colours are pulled toward it at ${Math.round(s.hueAnchor.strength*100)}% strength.</p>`:""}
              ${s.hueShift!==void 0?o`<p><strong>Hue shift:</strong> toward ${s.hueShift}° (${this._getHueName(s.hueShift)}) at ${Math.round(s.hueStrength*100)}% strength.</p>`:""}
              <p><strong>Saturation</strong> ${s.saturationMultiplier}× (${s.saturationMultiplier>1?"more vivid":"more muted"}), <strong>lightness</strong> ${s.lightnessMultiplier}× (${s.lightnessMultiplier>1?"brighter":"darker"}).</p>
              <p class="info-guide-tip">Move the sliders and watch the squares follow.</p>
            `})}
        </div>
      </div>
    `}_getModeName(e){return{green_alert:"Green Alert",red_alert:"Red Alert",blue_alert:"Blue Alert",yellow_alert:"Yellow Alert",gray_alert:"Gray Alert",black_alert:"Black Alert"}[e]||e}_getHueName(e){return e<30||e>=330?"Red":e<60?"Orange":e<90?"Yellow":e<150?"Green":e<210?"Cyan":e<270?"Blue":e<330?"Magenta":"Red"}_loadAlertLabFromHelpers(){var t,a;if(!((a=(t=window.lcards)==null?void 0:t.core)!=null&&a.helperManager)){h.debug("[AlertLab] HelperManager not available, skipping helper load");return}const e=window.lcards.core.helperManager;["red","yellow","blue","gray","black"].forEach(s=>{const r=`alert_lab_${s}_hue`,i=`alert_lab_${s}_hue_strength`,n=`alert_lab_${s}_saturation`,c=`alert_lab_${s}_lightness`;if(e.helperExists(r)){const l=parseFloat(e.getHelperValue(r)),d=e.helperExists(i)?parseFloat(e.getHelperValue(i)):0,p=parseFloat(e.getHelperValue(n))/100,u=parseFloat(e.getHelperValue(c))/100,g=`${s}_alert`;z(g,"hueShift",l),z(g,"hueStrength",d),z(g,"saturationMultiplier",p),z(g,"lightnessMultiplier",u),h.debug(`[AlertLab] Loaded ${g} from helpers:`,{hue:l,hueStrength:d,saturation:p,lightness:u})}if(["red","yellow","blue"].includes(s)){const l=`alert_lab_${s}_center_hue`,d=`alert_lab_${s}_range`,p=`alert_lab_${s}_strength`;if(e.helperExists(l)){const u=parseFloat(e.getHelperValue(l)),g=parseFloat(e.getHelperValue(d)),b=parseFloat(e.getHelperValue(p)),m=`${s}_alert`;z(m,"hueAnchor",{centerHue:u,range:g,strength:b}),h.debug(`[AlertLab] Loaded ${m} hue anchor from helpers:`,{centerHue:u,range:g,strength:b})}}if(s==="black"){const l="alert_lab_black_threshold",d="alert_lab_black_dark_multiplier",p="alert_lab_black_light_multiplier";if(e.helperExists(l)){const u=parseFloat(e.getHelperValue(l)),g=parseFloat(e.getHelperValue(d)),b=parseFloat(e.getHelperValue(p));z("black_alert","contrastEnhancement",{enabled:true,threshold:u,darkMultiplier:g,lightMultiplier:b}),h.debug("[AlertLab] Loaded black_alert contrast enhancement from helpers:",{threshold:u,darkMultiplier:g,lightMultiplier:b})}}}),this.requestUpdate()}_handleTabChange(e){var a;e.stopPropagation();const t=(a=e.target.activeTab)==null?void 0:a.getAttribute("value");t&&this._switchView(t)}_switchView(e){this._activeView=e,this._searchQuery="",this._selectedFamily="all",e==="all-vars"&&(this._selectedAllVarsCategory="all"),e==="tokens"?this._applyFilters():e==="css-vars"?this._applyCssVarFilters():e==="all-vars"?this._applyAllVarsFilters():e==="overrides"&&this._scopeOverridesCache===null&&!this._overridesLoading&&this._loadScopeOverrides(),this.requestUpdate()}_handleSearchInput(e){this._searchQuery=e.target.value.toLowerCase(),this._activeView==="tokens"?this._applyFilters():this._activeView==="css-vars"?this._applyCssVarFilters():this._activeView==="all-vars"&&this._applyAllVarsFilters()}_selectCategory(e){this._selectedCategory=e,this._applyFilters()}_handleVizTabChange(e){var a;e.stopPropagation();const t=(a=e.target.activeTab)==null?void 0:a.getAttribute("value");t&&(this._activeVizTab=t,this.requestUpdate())}_selectAllVarsCategory(e){this._selectedAllVarsCategory=e,this.requestUpdate()}_matchesFamilySearch(e){var a;const t=(a=e.colorSortKey)==null?void 0:a.family;return t?pt[t].toLowerCase().includes(this._searchQuery):false}_selectFamily(e){this._selectedFamily=e,this.requestUpdate()}_buildFamilyFilters(e){const t={};let a=0;return e.forEach(s=>{var i;const r=(i=s.colorSortKey)==null?void 0:i.family;r&&(a++,t[r]=(t[r]||0)+1)}),[{label:"All",value:"all",count:a},...jt.filter(s=>t[s]>0).map(s=>({label:pt[s],value:s,count:t[s]}))]}_renderFamilyFilters(e){const t=this._buildFamilyFilters(e);return le({className:"category-filters color-family-filters",options:t.map(a=>({value:a.value,label:`${a.label} (${a.count})`,title:Gt[a.value]||"",swatch:a.value!=="all"?Yt[a.value]:void 0})),selected:this._selectedFamily,onSelect:w(a=>this._selectFamily(a),"onSelect")})}_sortBy(e){this._sortColumn===e?this._sortDirection=this._sortDirection==="asc"?"desc":"asc":(this._sortColumn=e,this._sortDirection="asc"),this.requestUpdate()}_sortCssVarsBy(e){this._cssVarSortColumn===e?this._cssVarSortDirection=this._cssVarSortDirection==="asc"?"desc":"asc":(this._cssVarSortColumn=e,this._cssVarSortDirection="asc"),this.requestUpdate()}_getCssVarComparator(){const e=this._cssVarSortDirection==="asc"?1:-1;switch(this._cssVarSortColumn){case"name":return(t,a)=>e*t.name.localeCompare(a.name);case"value":return(t,a)=>e*String(t.value).localeCompare(String(a.value));case"hue":default:return(t,a)=>e*(qt(t.colorSortKey,a.colorSortKey)||t.name.localeCompare(a.name))}}_renderCssVarSortHeader(e,t){return o`
      <th @click=${()=>this._sortCssVarsBy(e)}>
        ${t}
        ${this._cssVarSortColumn===e?o`<span class="sort-indicator">${this._cssVarSortDirection==="asc"?"▲":"▼"}</span>`:""}
      </th>
    `}_getSortedTokens(){try{if(!this._filteredTokens||!Array.isArray(this._filteredTokens))return h.warn("[ThemeTokenBrowser] Invalid filtered tokens:",this._filteredTokens),[];const e=[...this._filteredTokens];return e.sort((t,a)=>{let s,r;this._sortColumn==="path"?(s=t.path||"",r=a.path||""):this._sortColumn==="value"&&(s=String(t.value||""),r=String(a.value||""));const i=s.localeCompare(r);return this._sortDirection==="asc"?i:-i}),e}catch(e){return h.error("[ThemeTokenBrowser] Error sorting tokens:",e),this._filteredTokens||[]}}_groupTokensByCategory(e){const t={};e.forEach(s=>{const r=s.path.split(".")[0]||"other";t[r]||(t[r]=[]),t[r].push(s)});const a={};return Object.keys(t).sort().forEach(s=>{a[s]=t[s]}),a}_formatCategoryName(e){return e.split(/[_-]/).map(t=>t.charAt(0).toUpperCase()+t.slice(1)).join(" ")}_getCategories(){const e={};return this._tokens.forEach(t=>{e[t.category]=(e[t.category]||0)+1}),Object.entries(e).map(([t,a])=>({value:t,label:t.charAt(0).toUpperCase()+t.slice(1),count:a}))}_applyFilters(){let e=this._tokens;this._selectedCategory!=="all"&&(e=e.filter(t=>t.category===this._selectedCategory)),this._searchQuery&&(e=e.filter(t=>t.path.toLowerCase().includes(this._searchQuery)||String(t.value).toLowerCase().includes(this._searchQuery))),this._filteredTokens=e,this.requestUpdate()}_scanCssVariables(){try{const e=[],t=getComputedStyle(document.documentElement);for(let a=0;a<t.length;a++){const s=t[a];if(s.startsWith("--lcars-")||s.startsWith("--lcards-")){const r=t.getPropertyValue(s).trim(),i=s.startsWith("--lcars-")?"HA-LCARS Theme":"LCARdS Injected",n=s.startsWith("--lcars-")?"lcars":"lcards",c=this._isColorValue(r);e.push({name:s,value:r,source:i,category:n,isColor:c,colorSortKey:c?ut(r):null})}}e.sort((a,s)=>a.name.localeCompare(s.name)),this._cssVariables=e,this._filteredCssVars=e,h.debug("[ThemeTokenBrowser] Scanned CSS variables",{total:e.length,lcars:e.filter(a=>a.category==="lcars").length,lcards:e.filter(a=>a.category==="lcards").length})}catch(e){h.error("[ThemeTokenBrowser] Error scanning CSS variables:",e),this._cssVariables=[],this._filteredCssVars=[]}}_detectHaTheme(){this._haThemeName=Et(this.hass)||"Default",h.debug("[ThemeTokenBrowser] Detected HA theme:",this._haThemeName)}_applyCssVarFilters(){let e=this._cssVariables;this._searchQuery&&(e=e.filter(t=>t.name.toLowerCase().includes(this._searchQuery)||t.value.toLowerCase().includes(this._searchQuery)||t.source.toLowerCase().includes(this._searchQuery)||this._matchesFamilySearch(t))),this._filteredCssVars=e,this.requestUpdate()}_scanAllCssVariables(){try{const e=[],t=getComputedStyle(document.documentElement);for(let a=0;a<t.length;a++){const s=t[a];if(s.startsWith("--")){const r=t.getPropertyValue(s).trim(),i=Kt(s),n=this._isColorValue(r);e.push({name:s,value:r,category:i,isColor:n,colorSortKey:n?ut(r):null})}}e.sort((a,s)=>{if(a.category!==s.category){const r=["ha-legacy","ha-color","ha-space","ha-shape","ha-motion","ha-type","ha-elevation","ha-system","material","wa","states","card-mod","lcars","lcards","app","other"];return r.indexOf(a.category)-r.indexOf(s.category)}return a.name.localeCompare(s.name)}),this._allCssVariables=e,this._filteredAllVars=e,h.debug("[ThemeTokenBrowser] Scanned all CSS variables",{total:e.length,byCategory:{"ha-legacy":e.filter(a=>a.category==="ha-legacy").length,"ha-color":e.filter(a=>a.category==="ha-color").length,"ha-space":e.filter(a=>a.category==="ha-space").length,"ha-shape":e.filter(a=>a.category==="ha-shape").length,"ha-motion":e.filter(a=>a.category==="ha-motion").length,"ha-type":e.filter(a=>a.category==="ha-type").length,"ha-elevation":e.filter(a=>a.category==="ha-elevation").length,"ha-system":e.filter(a=>a.category==="ha-system").length,material:e.filter(a=>a.category==="material").length,wa:e.filter(a=>a.category==="wa").length,states:e.filter(a=>a.category==="states").length,"card-mod":e.filter(a=>a.category==="card-mod").length,lcars:e.filter(a=>a.category==="lcars").length,lcards:e.filter(a=>a.category==="lcards").length,app:e.filter(a=>a.category==="app").length,other:e.filter(a=>a.category==="other").length}})}catch(e){h.error("[ThemeTokenBrowser] Error scanning all CSS variables:",e),this._allCssVariables=[],this._filteredAllVars=[]}}_applyAllVarsFilters(){let e=this._allCssVariables;this._searchQuery&&(e=e.filter(t=>t.name.toLowerCase().includes(this._searchQuery)||t.value.toLowerCase().includes(this._searchQuery)||t.category.toLowerCase().includes(this._searchQuery)||this._matchesFamilySearch(t))),this._filteredAllVars=e,this.requestUpdate()}async _loadTokens(){var e,t;this._isLoading=true,this.requestUpdate();try{const a=(t=(e=window.lcards)==null?void 0:e.core)==null?void 0:t.themeManager;if(!a){h.warn("[ThemeTokenBrowser] ThemeManager not available (unexpected at editor load time)"),this._tokens=[],this._filteredTokens=[],this._isLoading=false,this.requestUpdate();return}const s=a.getActiveTheme();if(!s||!s.tokens){h.warn("[ThemeTokenBrowser] No active theme or tokens available"),this._tokens=[],this._filteredTokens=[],this._isLoading=false,this.requestUpdate();return}this._activeTheme={name:s.name||"Unknown Theme",description:s.description||""};const r=this._extractTokensFromObject(s.tokens);this._tokens=r,this._filteredTokens=r,h.debug("[ThemeTokenBrowser] Loaded tokens",{count:r.length,categories:Object.keys(s.tokens)})}catch(a){h.error("[ThemeTokenBrowser] Error loading tokens:",a),this._tokens=[],this._filteredTokens=[]}finally{this._isLoading=false,this.requestUpdate()}}_extractTokensFromObject(e){const t=[];return!e||typeof e!="object"||this._extractTokensRecursive(e,"",t),t}_extractTokensRecursive(e,t,a,s=""){if(!(!e||typeof e!="object"))for(const[r,i]of Object.entries(e)){const n=t?`${t}.${r}`:r,c=s||r;if(typeof i=="object"&&i!==null&&!Array.isArray(i))this._extractTokensRecursive(i,n,a,c);else{const l=this._fullyResolveTokenValue(n,i);a.push({path:n,value:l.finalValue,rawValue:i,resolvedFrom:l.resolvedFrom,resolutionChain:l.chain,category:c})}}}_fullyResolveTokenValue(e,t,a=new Set,s=[]){var i,n;if(a.has(e)||s.length>=10)return h.warn("[ThemeTokenBrowser] Circular reference or max depth:",e,s),{finalValue:t,resolvedFrom:null,chain:[...s,"circular reference or too deep"],error:"Circular reference or max recursion depth"};a.add(e),s.push(e);try{const c=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.themeManager;if(!c)return{finalValue:t,resolvedFrom:null,chain:[...s]};if(typeof t!="string")return{finalValue:t,resolvedFrom:null,chain:[...s]};if(this._isUnprefixedTokenReference(t)){const l=this._getTokenByPath(t);if(l!=null){const d=this._fullyResolveTokenValue(t,l,a,[...s,`→ ${t}`]);return{finalValue:d.finalValue,resolvedFrom:t,chain:d.chain}}else return{finalValue:t,resolvedFrom:t,chain:[...s,"not found"],error:`Token reference not found: ${t}`}}if(this._looksLikeComputedToken(t)){const l={value:`theme:${t}`},d=Lt(l,c);return{finalValue:d.value,resolvedFrom:t,chain:[...s,`computed → ${d.value}`]}}return{finalValue:t,resolvedFrom:null,chain:[...s]}}catch(c){return h.warn("[ThemeTokenBrowser] Error resolving token:",e,c),{finalValue:t,resolvedFrom:null,chain:[...s,"error"],error:c.message}}}_isUnprefixedTokenReference(e){return typeof e!="string"?false:["colors","typography","spacing","borders","effects","animations","components"].some(a=>e.startsWith(`${a}.`))}_getTokenByPath(e){var t,a;try{const s=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.themeManager;if(!s)return;const r=s.getActiveTheme();if(!r||!r.tokens)return;const i=e.split(".");let n=r.tokens;for(const c of i)if(n&&typeof n=="object"&&c in n)n=n[c];else return;return n}catch(s){h.warn("[ThemeTokenBrowser] Error getting token by path:",e,s);return}}_looksLikeComputedToken(e){return typeof e!="string"?false:Ot(e.replace(/^theme:/,""))}_isColorValue(e){return Nt(e)}async _copyTokenSyntax(e,t){const a=`theme:${e}`,s=t.target.closest("ha-icon-button");if(!s)return;const r=s.icon;try{if(!await q(a))throw new Error("Clipboard write returned failure");h.info("[ThemeTokenBrowser] Copied token syntax:",a),s.icon="mdi:check",s.style.color="var(--success-color)",setTimeout(()=>{s.icon=r,s.style.color=""},2e3)}catch(i){h.error("[ThemeTokenBrowser] Failed to copy to clipboard:",i),s.icon="mdi:alert-circle",s.style.color="var(--error-color)",setTimeout(()=>{s.icon=r,s.style.color=""},2e3)}}async _copyCssVar(e,t){const a=`var(${e})`,s=t.target.closest("ha-icon-button");if(!s)return;const r=s.icon;try{if(!await q(a))throw new Error("Clipboard write returned failure");h.info("[ThemeTokenBrowser] Copied CSS var syntax:",a),s.icon="mdi:check",s.style.color="var(--success-color)",setTimeout(()=>{s.icon=r,s.style.color=""},2e3)}catch(i){h.error("[ThemeTokenBrowser] Failed to copy to clipboard:",i),s.icon="mdi:alert-circle",s.style.color="var(--error-color)",setTimeout(()=>{s.icon=r,s.style.color=""},2e3)}}_toggleAlertModePreview(){this._alertModePreview=!this._alertModePreview,h.debug("[ThemeTokenBrowser] Alert mode preview:",this._alertModePreview)}_toggleAlertModePreviewSection(e){this._alertModePreviewExpanded=e.detail.expanded,h.debug("[ThemeTokenBrowser] Alert mode preview section expanded:",this._alertModePreviewExpanded),this.requestUpdate()}_renderAlertModeConfigRow({value:e,label:t,dot:a}){const s=ae(e);if(!s)return o`<tr><td colspan="6">Unknown mode ${e}</td></tr>`;let r="-";if(e==="black_alert"&&s.contrastEnhancement){const i=s.contrastEnhancement;r=o`
        <div style="font-size: 0.9em; line-height: 1.4;">
          <div><strong>Contrast:</strong> ${i.enabled?"Enabled":"Disabled"}</div>
          <div>Threshold: ${i.threshold}</div>
          <div>Dark ×: ${i.darkMultiplier}</div>
          <div>Light ×: ${i.lightMultiplier}</div>
        </div>
      `}else if(s.hueAnchor){const i=s.hueAnchor;r=o`
        <div style="font-size: 0.9em; line-height: 1.4;">
          <div><strong>Hue Anchor:</strong></div>
          <div>Center: ${i.centerHue}°</div>
          <div>Range: ±${i.range}°</div>
          <div>Strength: ${i.strength}</div>
        </div>
      `}return o`
      <tr>
        <td><span class="mode-dot" style="background: ${a}"></span><span class="mode-name">${t}</span></td>
        <td>${s.hueShift}°</td>
        <td>${s.hueStrength}</td>
        <td>${s.saturationMultiplier}</td>
        <td>${s.lightnessMultiplier}</td>
        <td>${r}</td>
      </tr>
    `}_getAlertModeColor(e,t,a){try{return me(e,a)}catch(s){return h.warn("[ThemeTokenBrowser] Error transforming color:",s),e}}_getCurrentAlertMode(){var e,t,a,s;return((s=(a=(t=(e=window.lcards)==null?void 0:e.core)==null?void 0:t.themeManager)==null?void 0:a.getAlertMode)==null?void 0:s.call(a))||"green_alert"}async _copyValue(e,t){const a=t.target.closest("ha-icon-button");if(!a)return;const s=a.icon;try{if(!await q(String(e)))throw new Error("Clipboard write returned failure");h.info("[ThemeTokenBrowser] Copied value:",e),a.icon="mdi:check",a.style.color="var(--success-color)",setTimeout(()=>{a.icon=s,a.style.color=""},2e3)}catch(r){h.error("[ThemeTokenBrowser] Failed to copy to clipboard:",r),a.icon="mdi:alert-circle",a.style.color="var(--error-color)",setTimeout(()=>{a.icon=s,a.style.color=""},2e3)}}async _copyResolvedColor(e,t){const a=t.target;if(a)try{const s=this._getHexColor(e);if(!await q(s))throw new Error("Clipboard write returned failure");h.info("[ThemeTokenBrowser] Copied hex color:",s);const i=a.style.border;a.style.border="var(--ha-border-width-lg) solid var(--success-color)",a.style.boxShadow="0 0 8px var(--success-color)",setTimeout(()=>{a.style.border=i,a.style.boxShadow=""},1e3)}catch(s){h.error("[ThemeTokenBrowser] Failed to copy color:",s);const r=a.style.border;a.style.border="var(--ha-border-width-lg) solid var(--error-color)",setTimeout(()=>{a.style.border=r},1e3)}}_getHexColor(e){return/^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/.test(e)?e:be.toHex(e)??e}async _handleModeChange(e){var t;!((t=e.detail)!=null&&t.value)||e.detail.value===this._selectedAlertMode||(this._selectedAlertMode=e.detail.value,h.debug("[AlertLab] Mode changed to:",this._selectedAlertMode),this._livePreviewEnabled&&await this._applyAlertMode(),this.requestUpdate())}_handleParamChange(e,t){if(h.debug("[AlertLab] Parameter changed:",e,t),e.includes(".")){const[a,s]=e.split("."),i={...ae(this._selectedAlertMode)[a],[s]:t};z(this._selectedAlertMode,a,i)}else z(this._selectedAlertMode,e,t);this.requestUpdate(),this._livePreviewEnabled&&(clearTimeout(this._applyDebounceTimeout),this._applyDebounceTimeout=setTimeout(()=>{this._applyAlertMode()},150))}async _applyAlertMode(){var t,a,s,r;h.info("[AlertLab] Applying alert mode:",this._selectedAlertMode);const e=this.hass||((a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a._currentHass);if(!e){h.warn("[AlertLab] No hass instance available");return}try{(r=(s=window.lcards)==null?void 0:s.core)!=null&&r.themeManager&&(window.lcards.core.themeManager.updateHass(e),await window.lcards.core.themeManager.setAlertMode(this._selectedAlertMode,{skipHelperLoad:true}),h.debug("[AlertLab] Alert mode applied successfully"),this.requestUpdate())}catch(i){h.error("[AlertLab] Error applying alert mode:",i)}}async _resetToDefaults(){h.info("[AlertLab] Resetting to defaults:",this._selectedAlertMode),Vt(this._selectedAlertMode),this.requestUpdate(),this._livePreviewEnabled&&await this._applyAlertMode()}async _saveToHelpers(){var s,r;if(!((r=(s=window.lcards)==null?void 0:s.core)!=null&&r.helperManager)){h.error("[AlertLab] HelperManager not available"),this._showSaveError("Helper Manager is not initialized. Cannot save parameters.");return}const e=window.lcards.core.helperManager,t=ae(this._selectedAlertMode),a=this._selectedAlertMode.replace("_alert","");if(a==="green"){h.warn("[AlertLab] Cannot save green_alert parameters"),this._showSaveError("Green Alert is the baseline mode and cannot be saved.");return}try{const i=`alert_lab_${a}_hue`,n=`alert_lab_${a}_hue_strength`,c=`alert_lab_${a}_saturation`,l=`alert_lab_${a}_lightness`;if(!(e.helperExists(i)&&e.helperExists(n)&&e.helperExists(c)&&e.helperExists(l))){const p=[];e.helperExists(i)||p.push(i),e.helperExists(n)||p.push(n),e.helperExists(c)||p.push(c),e.helperExists(l)||p.push(l),h.warn("[AlertLab] Missing helpers:",p),this._showSaveError(`Required helpers not found: ${p.join(", ")}. Please create these input_number helpers in Home Assistant first.`);return}if(await e.setHelperValue(i,t.hueShift),await e.setHelperValue(n,t.hueStrength),await e.setHelperValue(c,t.saturationMultiplier*100),await e.setHelperValue(l,t.lightnessMultiplier*100),t.hueAnchor){const p=`alert_lab_${a}_center_hue`,u=`alert_lab_${a}_range`,g=`alert_lab_${a}_strength`;e.helperExists(p)&&e.helperExists(u)&&e.helperExists(g)?(await e.setHelperValue(p,t.hueAnchor.centerHue),await e.setHelperValue(u,t.hueAnchor.range),await e.setHelperValue(g,t.hueAnchor.strength),h.info("[AlertLab] Saved hue anchor parameters:",{centerHue:t.hueAnchor.centerHue,range:t.hueAnchor.range,strength:t.hueAnchor.strength})):h.debug("[AlertLab] Hue anchor helpers not found, skipping")}if(a==="black"&&t.contrastEnhancement){const p="alert_lab_black_threshold",u="alert_lab_black_dark_multiplier",g="alert_lab_black_light_multiplier";if(e.helperExists(p)&&e.helperExists(u)&&e.helperExists(g)){const m=t.contrastEnhancement;await e.setHelperValue(p,m.threshold),await e.setHelperValue(u,m.darkMultiplier),await e.setHelperValue(g,m.lightMultiplier),h.info("[AlertLab] Saved contrast enhancement parameters:",{threshold:m.threshold,darkMultiplier:m.darkMultiplier,lightMultiplier:m.lightMultiplier})}else h.debug("[AlertLab] Contrast enhancement helpers not found, skipping")}h.info("[AlertLab] Saved parameters to helpers:",{mode:this._selectedAlertMode,hue:t.hueShift,hueStrength:t.hueStrength,saturation:t.saturationMultiplier,lightness:t.lightnessMultiplier}),this._showSaveSuccess()}catch(i){h.error("[AlertLab] Failed to save to helpers:",i),this._showSaveError(`Failed to save parameters: ${i.message}`)}}_showSaveSuccess(){this._helperSaveMessage={type:"info",message:`Successfully saved ${this._getModeName(this._selectedAlertMode)} parameters to helpers.`},this.requestUpdate()}_showSaveError(e){this._helperSaveMessage={type:"error",message:e},this.requestUpdate()}_onOverridesScopeChanged(e){this._overridesScopeInfo=e.detail,this._overridesError=null,this._activeEditToken=null,this._editPendingValue="",this._scopeOverridesCache=null,this._loadScopeOverrides()}async _loadScopeOverrides(){var t,a,s;const e=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.scopedSettingsService;if(!e){this._scopeOverridesCache={};return}this._overridesLoading=true,this.requestUpdate();try{const r=((s=this._overridesScopeInfo)==null?void 0:s.scope)??"user",i=await e.read(Mt,[r])??{};this._scopeOverridesCache=i}catch(r){h.error("[ThemeTokenBrowser] Failed to load scope overrides:",r),this._scopeOverridesCache={}}finally{this._overridesLoading=false,this.requestUpdate()}}_startEditOverride(e,t,a){const s=String(t!==void 0?t:a??"");this._activeEditToken=e,this._editPendingValue=s,this.requestUpdate()}_cancelEditOverride(){this._activeEditToken=null,this._editPendingValue="",this.requestUpdate()}async _saveOverride(){var i,n,c;const e=this._activeEditToken;if(!e)return;const t=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.themeManager;if(!t){h.error("[ThemeTokenBrowser] No themeManager available");return}const a=((c=this._overridesScopeInfo)==null?void 0:c.scope)??"user",s=this._editPendingValue,r=s!==""&&!isNaN(Number(s))&&!s.includes(" ")?Number(s):s;try{const l=await t.setOverride(e,r,a);if(this._overridesError=l?null:this._overrideWriteError(a),!l)return;this._activeEditToken=null,this._editPendingValue="",await this._loadScopeOverrides()}catch(l){h.error("[ThemeTokenBrowser] Failed to save override:",l)}}_overrideWriteError(e){return e==="global"&&!Ve(this.hass)?at:"Could not save the override."}async _clearScopeOverride(e){var s,r,i;const t=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.themeManager;if(!t)return;const a=((i=this._overridesScopeInfo)==null?void 0:i.scope)??"user";try{const n=await t.clearOverride(e,a);if(this._overridesError=n?null:this._overrideWriteError(a),!n)return;this._activeEditToken===e&&(this._activeEditToken=null,this._editPendingValue=""),await this._loadScopeOverrides()}catch(n){h.error("[ThemeTokenBrowser] Failed to clear override:",n)}}_getTokenEditorType(e){return e.startsWith("colors.")?"color":/fontSize|radius|width|gap|height|padding|margin|size/i.test(e)?"number":/fontWeight/i.test(e)?"select-weight":/textTransform/i.test(e)?"select-transform":"text"}_renderOverrideEditPanel(e,t){const a=this._getTokenEditorType(e),s=this._editPendingValue,r=a==="color",i=typeof s=="string"&&s.trim().startsWith("var("),n=r&&s&&!i;return o`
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
                  .value=${s}
                  showBuilder
                  showPreview
                  @value-changed=${c=>{this._editPendingValue=c.detail.value,this.requestUpdate()}}>
                </lcards-color-picker>
              `:a==="select-weight"?o`
                <ha-selector
                  .hass=${this.hass}
                  .selector=${{select:{options:["normal","bold","100","200","300","400","500","600","700","800","900"].map(c=>({value:c,label:c}))}}}
                  .value=${s}
                  @value-changed=${c=>{this._editPendingValue=c.detail.value,this.requestUpdate()}}>
                </ha-selector>
              `:a==="select-transform"?o`
                <ha-selector
                  .hass=${this.hass}
                  .selector=${{select:{options:["none","uppercase","lowercase","capitalize"].map(c=>({value:c,label:c}))}}}
                  .value=${s}
                  @value-changed=${c=>{this._editPendingValue=c.detail.value,this.requestUpdate()}}>
                </ha-selector>
              `:a==="number"?o`
                <ha-selector
                  .hass=${this.hass}
                  .selector=${{number:{mode:"box"}}}
                  .value=${Number(s)||0}
                  @value-changed=${c=>{this._editPendingValue=String(c.detail.value),this.requestUpdate()}}>
                </ha-selector>
              `:o`
                <ha-input
                  .value=${s}
                  placeholder="Enter value (e.g. #93e1ff, var(--lcars-blue), 14px)"
                  style="width: 100%"
                  @input=${c=>{this._editPendingValue=c.target.value}}>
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
    `}_renderOverrideTokenRow(e){var c,l,d;const t=(c=this._scopeOverridesCache)==null?void 0:c[e.path],a=t!=null,s=(d=(l=window.lcards)==null?void 0:l.core)==null?void 0:d.themeManager,r=s==null?void 0:s.getThemeDefault(e.path,e.value??""),i=this._activeEditToken===e.path,n=this._getTokenEditorType(e.path)==="color";return o`
      <tr class="override-token-row ${a?"has-override":""} ${i?"is-editing":""}">
        <td class="override-path-cell">
          <span class="override-token-path">theme:${e.path}</span>
          ${a?o`<span class="override-origin-badge">overridden</span>`:""}
        </td>
        <td class="override-default-cell">
          ${n?o`
            <span class="override-color-swatch" style="background:${r}"></span>
          `:""}
          <span class="override-value-text" title="${r}">${String(r??"-")}</span>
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
              @click=${()=>i?this._cancelEditOverride():this._startEditOverride(e.path,t,r)}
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
      ${i?this._renderOverrideEditPanel(e.path,r):""}
    `}_renderOverridesView(){const e=this._overridesFilter.toLowerCase(),t=this._scopeOverridesCache??{},a=this._tokens.filter(r=>e?r.path.toLowerCase().includes(e):true),s=Object.keys(t).length;return o`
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
              @input=${r=>{this._overridesFilter=r.target.value,this.requestUpdate()}}
              placeholder="Filter tokens..."
              label="Filter">
              <ha-icon slot="leadingIcon" icon="mdi:magnify"></ha-icon>
            </ha-input>
          </div>
          <div class="overrides-summary">
            ${this._overridesLoading?o`<ha-spinner size="small"></ha-spinner>`:o`<span>${s} override${s!==1?"s":""} in this scope</span>`}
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
              `:a.map(r=>this._renderOverrideTokenRow(r))}
            </tbody>
          </table>
        </div>
      </div>
    `}};w(st,"LCARdSThemeTokenBrowserTab");let Ge=st;customElements.get("lcards-theme-token-browser-tab")||customElements.define("lcards-theme-token-browser-tab",Ge);function aa(f){return o`
    <div class="theme-preview">
      <div class="preview-label">Theme Preview</div>
      <div class="preview-note">
        Theme contains ${f.tokenCount||0} design tokens.
        ${f.hasCssFile?"Includes custom CSS file.":""}
      </div>
    </div>
  `}w(aa,"renderThemePreview");const sa=I`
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
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 8px;
    color: var(--primary-text-color);
  }

  .preview-note {
    font-size: 13px;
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
    font-size: 13px;
    line-height: 1.6;
  }

  .animation-details div {
    margin: 4px 0;
  }

  .animation-details strong {
    color: var(--primary-text-color);
  }
`,rt=class rt2 extends H{static get properties(){return{hass:{type:Object},_selectedNode:{type:Object,state:true},_expandedNodes:{state:true,attribute:false},_treeData:{type:Array,state:true},_loadingSvg:{type:Boolean,state:true},_svgContent:{type:String,state:true}}}constructor(){super(),this.hass,this._selectedNode=null,this._expandedNodes=new Set,this._treeData=[],this._loadingSvg=false,this._svgContent=null,this._cardPreviews=new Map}static get styles(){return[P,sa,I`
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
        font-weight: 600;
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
        font-weight: 600;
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
    `]}connectedCallback(){super.connectedCallback(),this._buildTreeData()}updated(e){super.updated(e),e.has("hass")&&this.hass&&this._buildTreeData()}_buildTreeData(){var s,r;const e=(s=window.lcards)==null?void 0:s.core;if(!e){h.warn("[PackExplorer] LCARdS core not available"),this._treeData=[];return}const t=[];(((r=e.packManager)==null?void 0:r.getLoadedPacks())||[]).forEach(i=>{var b,m;const n={id:`pack_${i.id}`,type:"pack",label:i.id,icon:"mdi:package-variant",data:i,children:[]};if(i.themeCount>0){const _={id:`${n.id}_themes`,type:"category",label:`Themes (${i.themeCount})`,icon:"mdi:palette",data:{category:"themes",packId:i.id},children:[]};(((b=e.themeManager)==null?void 0:b.getThemesByPack(i.id))||[]).forEach(y=>{_.children.push({id:`theme_${y.id}`,type:"theme",label:y.name||y.id,icon:"mdi:palette",data:y})}),n.children.push(_)}if(i.presetCount>0){const _={id:`${n.id}_presets`,type:"category",label:`Presets (${i.presetCount})`,icon:"mdi:tune-variant",data:{category:"presets",packId:i.id},children:[]},v=(m=e.packManager)==null?void 0:m.getPackMetadata(i.id);v!=null&&v.presets&&Object.entries(v.presets).forEach(([y,$])=>{const C={id:`${n.id}_presets_${y}`,type:"preset-type",label:`${y} (${$.length})`,icon:"mdi:tune-variant",data:{presetType:y,packId:i.id},children:[]};$.forEach(T=>{C.children.push({id:`preset_${y}_${T.id}`,type:"preset",label:T.id,icon:"mdi:tune-variant",data:T})}),_.children.push(C)}),n.children.push(_)}const c=this._getComponentsForPack(i.id);if(c.length>0){const _={id:`${n.id}_components`,type:"category",label:`Components (${c.length})`,icon:"mdi:puzzle",data:{category:"components",packId:i.id},children:[]};c.forEach(v=>{var C;const y=(C=v.definition)!=null&&C.presets?Object.keys(v.definition.presets):[],$={id:`component_${v.name}`,type:"component",label:v.name,icon:"mdi:puzzle",data:v,children:y.map(T=>({id:`component_${v.name}_preset_${T}`,type:"component-preset",label:T,icon:"mdi:tune-variant",data:{componentName:v.name,presetName:T,preset:v.definition.presets[T],pack:i.id}}))};_.children.push($)}),n.children.push(_)}const l=this._getAnimationPresetsForPack(i.id);if(l.length>0){const _={id:`${n.id}_animations`,type:"category",label:`Animations (${l.length})`,icon:"mdi:animation-play",data:{category:"animations",packId:i.id},children:[]},v=new Map;l.forEach(y=>{const $=y.category||"other";v.has($)||v.set($,[]),v.get($).push(y)}),v.forEach((y,$)=>{_.children.push({id:`${n.id}_animations_${$}`,type:"preset-type",label:`${$} (${y.length})`,icon:"mdi:animation-play",data:{presetType:$,packId:i.id},children:y.map(C=>({id:`animation_${i.id}_${C.name}`,type:"animation",label:C.name,icon:"mdi:animation-play",data:C}))})}),n.children.push(_)}const d=this._getAssetsForPack("svg",i.id);if(d.length>0){const _={id:`${n.id}_svg_assets`,type:"category",label:`SVG Assets (${d.length})`,icon:"mdi:image-outline",data:{category:"svg_assets",packId:i.id},children:[]};d.forEach(v=>{_.children.push({id:`svg_${v.key}`,type:"svg_asset",label:v.key,icon:"mdi:image-outline",data:v})}),n.children.push(_)}const p=this._getAssetsForPack("font",i.id);if(p.length>0){const _={id:`${n.id}_font_assets`,type:"category",label:`Font Assets (${p.length})`,icon:"mdi:format-font",data:{category:"font_assets",packId:i.id},children:[]};p.forEach(v=>{_.children.push({id:`font_${v.key}`,type:"font_asset",label:v.key,icon:"mdi:format-font",data:v})}),n.children.push(_)}const u=this._getAssetsForPack("audio",i.id);if(u.length>0){const _={id:`${n.id}_audio_assets`,type:"category",label:`Audio Assets (${u.length})`,icon:"mdi:volume-high",data:{category:"audio_assets",packId:i.id},children:[]};u.forEach(v=>{_.children.push({id:`audio_${v.key}`,type:"audio_asset",label:v.key,icon:"mdi:volume-high",data:v})}),n.children.push(_)}const g=this._getAssetsForPack("image",i.id);if(g.length>0){const _={id:`${n.id}_image_assets`,type:"category",label:`Images (${g.length})`,icon:"mdi:image-outline",data:{category:"image_assets",packId:i.id},children:[]};g.forEach(v=>{_.children.push({id:`image_${v.key}`,type:"image_asset",label:v.label||v.key,icon:"mdi:image-outline",data:v})}),n.children.push(_)}if(i.id==="lcards_textures"){const _=Object.entries(nt),v={id:`${n.id}_texture_presets`,type:"category",label:`Texture Presets (${_.length})`,icon:"mdi:texture-box",data:{category:"texture_presets",packId:i.id},children:[]};_.forEach(([y,$])=>{v.children.push({id:`texture_${y}`,type:"texture_preset",label:$.name,icon:"mdi:texture-box",data:{key:y,...$}})}),n.children.push(v)}t.push(n)}),this._treeData=t,h.debug("[PackExplorer] Tree data built:",t)}_getAssetCountForPack(e){const t=this._getAssetsForPack("svg",e).length,a=this._getAssetsForPack("font",e).length,s=this._getAssetsForPack("audio",e).length,r=this._getAssetsForPack("image",e).length;return t+a+s+r}_getComponentsForPack(e){var a,s;const t=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.componentManager;return t?t.getAllComponentNames().map(r=>({name:r,definition:t.getComponent(r)})).filter(({definition:r})=>{var n;return((r==null?void 0:r.pack)||((n=r==null?void 0:r.metadata)==null?void 0:n.pack)||"core")===e}).map(({name:r,definition:i})=>({name:r,definition:i,pack:e})):[]}_getAssetsForPack(e,t){var s;const a=(s=window.lcards)==null?void 0:s.core;if(!(a!=null&&a.assetManager))return[];try{const r=a.assetManager.getRegistry(e),i=[];return r.assets.forEach((n,c)=>{var d;(((d=n.metadata)==null?void 0:d.pack)||n.pack)===t&&i.push({key:c,...n.metadata,hasContent:!!n.content,url:n.url})}),i}catch(r){return h.warn(`[PackExplorer] Failed to get ${e} assets for pack ${t}:`,r),[]}}_handleNodeClick(e){this._selectedNode=e,this._svgContent=null,this._loadingSvg=false,e.children&&e.children.length>0&&(this._expandedNodes.has(e.id)?this._expandedNodes.delete(e.id):this._expandedNodes.add(e.id),this.requestUpdate())}_renderTreeNode(e,t=0){var i;const a=this._expandedNodes.has(e.id),s=((i=this._selectedNode)==null?void 0:i.id)===e.id,r=e.children&&e.children.length>0;return o`
      <div class="tree-node" style="--node-level: ${t}">
        <div
          class="tree-node-content ${s?"selected":""}"
          @click=${()=>this._handleNodeClick(e)}>
          <ha-icon
            class="tree-expander ${r?a?"expanded":"":"leaf"}"
            icon="mdi:chevron-right"></ha-icon>
          ${e.icon?o`<ha-icon class="node-icon" icon=${e.icon}></ha-icon>`:""}
          <span class="node-label">${e.label}</span>
        </div>
      </div>
      ${r&&a?e.children.map(n=>this._renderTreeNode(n,t+1)):""}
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
        `}}_renderCategoryDetail(e){var a,s;const t=this._countItems(e);return o`
      <lcards-form-section header="Details" icon="mdi:information-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Category</span>
            <span class="detail-value">${((a=e.data)==null?void 0:a.category)||((s=e.data)==null?void 0:s.presetType)||"Unknown"}</span>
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
    `}_getAnimationPresetsForPack(e){return Dt().filter(t=>(t.pack||"core")===e)}_getAnimationCountForPack(e){return this._getAnimationPresetsForPack(e).length}_animationPresetParams(e){const t=(e==null?void 0:e.properties)||{},a=It;return Object.entries(t).filter(([s,r])=>a[s]!==r).map(([s,r])=>{var n;const i=r.type??((n=r.oneOf)==null?void 0:n.map(c=>c.type).filter(Boolean))??(r.enum?"enum":"");return{key:s,type:Array.isArray(i)?[...new Set(i.flat())].join(" / "):String(i||""),def:r.default,description:r.description||""}})}_getTextureCountForPack(e){return e==="lcards_textures"?Object.keys(nt).length:0}_renderThemeDetail(e){return o`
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
        ${aa(e)}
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
    `}_renderPresetLivePreview(e){const t=e.presetType||e.type,a=e.id;let s,r,i;if(t==="button"||t!=null&&t.includes("button"))s="lcards-button",a.startsWith("bar-label")?(r="width: 100%; max-width: 520px; height: 48px;",i={preset:a,interactive:false,text:{label:{content:"ENGINEERING"}}}):a.startsWith("panel-")?(r="width: 240px; height: 120px;",i={preset:a}):(r="width: 240px; height: 60px;",i={preset:a,icon:"mdi:lightbulb",...a==="icon"?{}:{text:{label:{content:"MAIN LIGHTS",show:true}}}});else if(t==="slider"||t!=null&&t.includes("slider"))s="lcards-slider",r=a.includes("vertical")?"width: 160px; height: 320px;":"width: 100%; max-width: 360px; height: 80px;",i={preset:a};else return o`<div class="preview-placeholder">Preview not available for this preset type</div>`;return this._renderCardPreview(`preset:${s}:${a}`,s,i,r)}_renderCardPreview(e,t,a,s){let r=this._cardPreviews.get(e);if(!r){r=document.createElement(t);try{r.setConfig({type:`custom:${t}`,...a})}catch(i){return h.error("[PackExplorer] Failed to set config on preview card:",i),o`<div class="preview-placeholder">Error creating preview: ${i.message}</div>`}this._cardPreviews.set(e,r)}return r.hass=this.hass,o`
      <div class="preset-preview-container">
        <div class="preset-preview-frame" style=${s}>${r}</div>
      </div>
    `}_componentPreview(e,t,a){return t==="lcards_buttons"?{cardType:"lcards-button",config:{component:e},size:"width: 220px; height: 220px;"}:t==="lcards_sliders"?{cardType:"lcards-slider",config:{component:e},size:a==="vertical"?"width: 160px; height: 320px;":"width: 100%; max-width: 360px; height: 80px;"}:t==="lcards_elbows"?{cardType:"lcards-elbow",config:{elbow:{type:e,segment:{bar_width:90,bar_height:20}}},size:"width: 100%; max-width: 360px; height: 140px;"}:null}_renderComponentDetail(e){var r,i;const t=e.definition||{},a=((r=t.svg)==null?void 0:r.length)||0,s=t.features&&t.features.length>0;return o`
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
            <span class="detail-value">${t.orientation||((i=t.metadata)==null?void 0:i.orientation)||"auto"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">SVG Size</span>
            <span class="detail-value">${a} characters</span>
          </div>
          ${s?o`
            <div class="detail-item">
              <span class="detail-label">Features</span>
              <span class="detail-value">${t.features.join(", ")}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${this._renderComponentPreviewSection(e.name,e.pack,t)}
    `}_renderComponentPreviewSection(e,t,a){var i;const s=(a==null?void 0:a.orientation)??((i=a==null?void 0:a.metadata)==null?void 0:i.orientation),r=this._componentPreview(e,t,s);return r?o`
        <lcards-form-section header="Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          ${this._renderCardPreview(`component:${t}:${e}`,r.cardType,r.config,r.size)}
        </lcards-form-section>
      `:a!=null&&a.svg?o`
      <lcards-form-section header="SVG Preview" icon="mdi:eye-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        <div class="svg-preview-container">
          ${lt(a.svg)}
        </div>
      </lcards-form-section>
    `:""}_renderComponentPresetDetail(e){const{componentName:t,presetName:a,preset:s,pack:r}=e,i=s!=null&&s.segments?Object.keys(s.segments):[],n=(s==null?void 0:s.text)&&Object.keys(s.text).length>0,c=(s==null?void 0:s.animations)&&s.animations.length>0;return o`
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
            <span class="detail-value">${r}</span>
          </div>
          ${i.length?o`
            <div class="detail-item">
              <span class="detail-label">Segments</span>
              <span class="detail-value">${i.join(", ")}</span>
            </div>
          `:""}
          ${c?o`
            <div class="detail-item">
              <span class="detail-label">Animations</span>
              <span class="detail-value">${s.animations.map(l=>l.id).join(", ")}</span>
            </div>
          `:""}
          ${n?o`
            <div class="detail-item">
              <span class="detail-label">Text overrides</span>
              <span class="detail-value">${Object.keys(s.text).join(", ")}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${this._renderComponentPreviewSection(t,r,null)}

      <lcards-form-section header="Usage" icon="mdi:code-braces" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
        ${this._renderCode(`component: ${t}
preset: ${a}`)}
      </lcards-form-section>
    `}_renderAnimationDetail(e){const a=Ht[e.name],s=this._animationPresetParams(a);return o`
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
          ${a!=null&&a.description?o`
            <div class="detail-item">
              <span class="detail-label">Description</span>
              <span class="detail-value">${a.description}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${s.length?o`
        <lcards-form-section header="Params" icon="mdi:tune-variant" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="detail-grid">
            ${s.map(r=>o`
              <div class="detail-item">
                <span class="detail-label">${r.key}</span>
                <span class="detail-value">
                  ${r.description}
                  ${r.type||r.def!==void 0?o`<br><span class="detail-label">${[r.type,r.def!==void 0?`default ${JSON.stringify(r.def)}`:""].filter(Boolean).join(" · ")}</span>`:""}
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
    `}_renderSvgPreview(e){var t;if(e.hasContent){const a=(t=window.lcards)==null?void 0:t.core;a!=null&&a.assetManager&&a.assetManager.get("svg",e.key).then(s=>{s&&s!==this._svgContent&&(this._svgContent=s,this._loadingSvg=false,this.requestUpdate())}).catch(s=>{h.error("[PackExplorer] Failed to load SVG:",s),this._loadingSvg=false,this.requestUpdate()})}return this._loadingSvg?o`
        <div class="preview-loading">
          <ha-spinner size="small"></ha-spinner>
          <p>Loading SVG preview</p>
        </div>
      `:this._svgContent?o`
        <div class="svg-preview-container">
          ${lt(this._svgContent)}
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
    `}async _loadSvgPreview(e){var a;const t=(a=window.lcards)==null?void 0:a.core;if(t!=null&&t.assetManager){this._loadingSvg=true,this._svgContent=null,this.requestUpdate();try{const s=await t.assetManager.get("svg",e.key);this._svgContent=s,this._loadingSvg=false,this.requestUpdate()}catch(s){h.error("[PackExplorer] Failed to load SVG preview:",s),this._loadingSvg=false,this.requestUpdate()}}}_loadPreviewFont(e){var t,a,s,r,i,n;return e&&((n=(i=(r=(s=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.assetManager)==null?void 0:s.loadFont)==null?void 0:r.call(s,e))==null?void 0:i.catch)==null||n.call(i,()=>{})),""}_renderFontAssetDetail(e){return o`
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
              src="${Be(e.url)}"
              alt="${e.label||e.key}"
              @error=${t=>{t.target.style.display="none",t.target.insertAdjacentHTML("afterend",'<span style="color:var(--secondary-text-color)">Image not found</span>')}}
            />
          </div>
        </lcards-form-section>
        <lcards-form-section header="Usage" icon="mdi:code-braces" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          ${this._renderCode(`source: builtin:${e.key}`)}
        </lcards-form-section>
      `:""}
    `}_renderTexturePresetDetail(e){const{key:t,name:a,description:s,defaults:r}=e,i=Object.entries(r||{}).filter(([c,l])=>typeof l=="string"&&l.startsWith("rgba")),n=JSON.stringify(Object.fromEntries(Object.entries(r||{}).map(([c,l])=>[c,l])),null,2);return o`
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
          ${s?o`
            <div class="detail-item">
              <span class="detail-label">Description</span>
              <span class="detail-value">${s}</span>
            </div>
          `:""}
        </div>
      </lcards-form-section>

      ${i.length>0?o`
        <lcards-form-section header="Default Colours" icon="mdi:palette-outline" ?expanded=${true} ?outlined=${true} ?noCollapse=${true}>
          <div class="detail-grid">
            ${i.map(([c,l])=>o`
              <div class="detail-item">
                <span class="detail-label">${c}</span>
                <span class="texture-swatch">
                  <span class="texture-swatch-dot" style="background:${l}"></span>
                  ${l}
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
            <audio controls src="${Be(e.url)}">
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
    `}};w(rt,"LCARdSPackExplorerTab");let qe=rt;customElements.get("lcards-pack-explorer-tab")||customElements.define("lcards-pack-explorer-tab",qe);function ce(f,e=false){return o`<ha-assist-chip
      .filled=${true}
      .label=${e?"override":f}
      style="
        --ha-assist-chip-filled-container-color: ${f==="user"?"color-mix(in srgb, var(--info-color, #03a9f4) 25%, transparent)":f==="device"?"color-mix(in srgb, var(--success-color, #4caf50) 25%, transparent)":"color-mix(in srgb, var(--primary-color, #7b6ff0) 30%, transparent)"};
        --ha-assist-chip-label-text-color: ${f==="user"?"var(--info-color, #03a9f4)":f==="device"?"var(--success-color, #4caf50)":"var(--primary-color, #7b6ff0)"};
      "
    ></ha-assist-chip>`}w(ce,"originBadge");const gt={cards:"Card Interactions",ui:"UI Navigation",alerts:"Alerts & System"},vt={cards:"color-mix(in srgb, var(--info-color, #03a9f4) 20%, transparent)",ui:"color-mix(in srgb, var(--success-color, #4caf50) 20%, transparent)",alerts:"color-mix(in srgb, var(--warning-color, #ff9800) 20%, transparent)"},ft={cards:"var(--info-color, #03a9f4)",ui:"var(--success-color, #4caf50)",alerts:"var(--warning-color, #ff9800)"},he=class he2 extends H{constructor(){super(),this.hass=void 0,this._helpers=[],this._audioAssets=[],this._overrides={},this._overridesScheme=void 0,this._schemeNames=["none"],this._eventTypes=[],this._creatingHelpers=false,this._helperSubscriptions=[],this._scopeTab="user",this._scopedValues=null,this._scopedLoading=false,this._scopedOverrides=null,this._scopedOverridesLoading=false,this._adminScopeUserId=null,this._adminScopeDeviceId=null,this._adminTargetBasic=null,this._savingScheme=false,this._newSchemeName="",this._saveSchemeError=null,this._overridesError=null,this._overridesDirty=false}connectedCallback(){super.connectedCallback(),this._refresh(),this._subscribeToHelpers()}disconnectedCallback(){super.disconnectedCallback(),this._helperSubscriptions.forEach(e=>e()),this._helperSubscriptions=[]}willUpdate(e){super.willUpdate(e),e.has("hass")&&this.hass&&this._refresh()}_refresh(){var s,r,i,n,c,l;const e=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.soundManager,t=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.helperManager,a=(l=(c=window.lcards)==null?void 0:c.core)==null?void 0:l.assetManager;if(t){if(this._helpers=(t.getHelpersByCategory("sound")||[]).map(d=>{var u,g;const p=(g=(u=this.hass)==null?void 0:u.states)==null?void 0:g[d.entity_id];return{...d,exists:!!p,currentValue:p?p.state:t.getHelperValue(d.key)??d.default_value}}),a)try{const d=a.getRegistry("audio");this._audioAssets=Array.from(d.assets.entries()).map(([p,u])=>{var g,b;return{key:p,description:((g=u.metadata)==null?void 0:g.description)||p,pack:((b=u.metadata)==null?void 0:b.pack)||"unknown"}})}catch{this._audioAssets=[]}if(e){this._schemeNames=e.getSchemeNames(),this._eventTypes=e.getEventTypes();const d=this._getHelperValue("sound_scheme")||"none";(!this._overridesDirty||d!==this._overridesScheme)&&this._reloadOverridesForActiveScheme()}this.requestUpdate()}}_reloadOverridesForActiveScheme(){var a,s;const e=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.soundManager;if(!e)return;const t=this._getHelperValue("sound_scheme")||"none";this._overridesScheme=t,this._overrides=e.isCustomScheme(t)?e.getSchemeMapping(t):e.getOverrides("global"),this._overridesDirty=false}_subscribeToHelpers(){var a,s;const e=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.helperManager;if(!e)return;const t=(e.getHelpersByCategory("sound")||[]).map(r=>r.key);t.forEach(r=>{const i=e.subscribeToHelper(r,n=>{this._helpers=this._helpers.map(c=>c.key===r?{...c,currentValue:n}:c),r==="sound_scheme"&&this._reloadOverridesForActiveScheme(),this.requestUpdate(),h.trace(`[SoundConfigTab] Helper updated: ${r} = ${n}`)});this._helperSubscriptions.push(i)}),h.debug(`[SoundConfigTab] Subscribed to ${t.length} sound helpers`)}async _createAllMissingHelpers(){var t,a;const e=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.helperManager;if(e){this._creatingHelpers=true,this.requestUpdate();try{for(const s of this._helpers.filter(r=>!r.exists))await e.ensureHelper(s.key),h.info(`[SoundConfigTab] Created helper: ${s.key}`)}catch(s){h.error("[SoundConfigTab] Failed to create helpers:",s)}this._creatingHelpers=false,this._refresh()}}async _createHelper(e){var a,s;const t=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.helperManager;if(t)try{await t.ensureHelper(e),this._refresh()}catch(r){h.error(`[SoundConfigTab] Failed to create helper ${e}:`,r)}}async _setHelperValue(e,t){var s,r;const a=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.helperManager;if(a)try{await a.setHelperValue(e,t),this._helpers=this._helpers.map(i=>i.key===e?{...i,currentValue:t}:i),this.requestUpdate()}catch(i){h.error(`[SoundConfigTab] Failed to set ${e}:`,i)}}async _selectScheme(e){var a,s;const t=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.soundManager;t&&await t.waitForSchemeSync(),await this._setHelperValue("sound_scheme",e)}async _loadScopedValues(){var a,s,r,i;const e=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.scopedSettingsService,t=(i=(r=window.lcards)==null?void 0:r.core)==null?void 0:i.helperManager;if(!(!e||this._scopedLoading)){this._scopedLoading=true,this.requestUpdate();try{const[n,c,l]=await Promise.all([e.readAllScopes(V,()=>t==null?void 0:t.getHelperValue("sound_volume")),e.readAllScopes(D,()=>t==null?void 0:t.getHelperValue("sound_scheme")),e.readAllScopes(M,()=>t==null?void 0:t.getHelperValue("sound_enabled"))]);this._scopedValues={[V]:n,[D]:c,[M]:l},h.debug("[SoundConfigTab] Loaded scoped values",this._scopedValues)}catch(n){h.error("[SoundConfigTab] Failed to load scoped values:",n)}finally{this._scopedLoading=false,this.requestUpdate()}}}async _setScopedValue(e,t,a){var r,i,n,c,l;const s=(i=(r=window.lcards)==null?void 0:r.core)==null?void 0:i.scopedSettingsService;if(s){try{await s.write(e,t,a),h.info(`[SoundConfigTab] Wrote ${e}=${t} to ${a} scope`)}catch(d){h.error(`[SoundConfigTab] Failed to write ${e} to ${a}:`,d)}this._scopedValues=null,await this._loadScopedValues(),await((l=(c=(n=window.lcards)==null?void 0:n.core)==null?void 0:c.soundManager)==null?void 0:l.refreshScopedCache())}}async _clearScopedValue(e,t){var s,r,i,n,c;const a=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.scopedSettingsService;if(a){try{await a.clear(e,t),h.info(`[SoundConfigTab] Cleared ${e} from ${t} scope`)}catch(l){h.error(`[SoundConfigTab] Failed to clear ${e} from ${t}:`,l)}this._scopedValues=null,await this._loadScopedValues(),await((c=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.soundManager)==null?void 0:c.refreshScopedCache())}}async _setScopedValueAdmin(e,t,a){var r;const s=(r=this.hass)==null?void 0:r.connection;if(s)try{a==="user"&&this._adminScopeUserId?await s.sendMessagePromise({type:"lcards/storage/users/set",user_id:this._adminScopeUserId,data:{[e]:t}}):a==="device"&&this._adminScopeDeviceId&&await s.sendMessagePromise({type:"lcards/storage/devices/set",device_id:this._adminScopeDeviceId,data:{[e]:t}}),await this._loadScopedOverrides()}catch(i){h.error(`[SoundConfigTab] Admin write ${e} failed:`,i)}}_onScopeChanged(e){const{scope:t,userId:a,deviceId:s}=e.detail;this._scopeTab=t,this._adminScopeUserId=a??null,this._adminScopeDeviceId=s??null,this._scopedValues=null,this._scopedOverrides=null,this._adminTargetBasic=null,this._loadScopedValues(),this._loadScopedOverrides()}async _loadScopedOverrides(){var a,s,r,i,n;const e=(a=this.hass)==null?void 0:a.connection,t=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.scopedSettingsService;if(!(!t||!e)){this._scopedOverridesLoading=true,this.requestUpdate();try{const c=this._scopeTab;let l=null;if(c==="user"){const d=this._adminScopeUserId;if(d){const p=await e.sendMessagePromise({type:"lcards/storage/users/get",user_id:d}),u=(p==null?void 0:p.value)??{};l=u[Q]??null,this._adminTargetBasic={[V]:u[V]??null,[D]:u[D]??null,[M]:u[M]??null}}else{const p=await t.readAllScopes(Q,()=>({}));l=(p==null?void 0:p.user)??null,this._adminTargetBasic=null}}else{const d=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.deviceIdentityManager,p=this._adminScopeDeviceId??(d==null?void 0:d.deviceId);if(p){const u=await e.sendMessagePromise({type:"lcards/storage/device/get",device_id:p}),g=(u==null?void 0:u.value)??{};l=g[Q]??null,this._adminScopeDeviceId?this._adminTargetBasic={[V]:g[V]??null,[D]:g[D]??null,[M]:g[M]??null}:this._adminTargetBasic=null}}this._scopedOverrides=l??{},h.debug("[SoundConfigTab] Loaded scoped overrides:",this._scopedOverrides)}catch(c){h.error("[SoundConfigTab] Failed to load scoped overrides:",c),this._scopedOverrides={}}finally{this._scopedOverridesLoading=false,this.requestUpdate()}}}_scopedTargetOpts(e){return e==="user"&&this._adminScopeUserId?{targetUserId:this._adminScopeUserId}:e==="device"&&this._adminScopeDeviceId?{targetDeviceId:this._adminScopeDeviceId}:{}}async _setScopedOverride(e,t,a){var c,l,d,p,u;const s=(l=(c=window.lcards)==null?void 0:c.core)==null?void 0:l.scopedSettingsService;if(!s)return;const r=t==="__scheme__"?void 0:t==="__mute__"?null:t,i={...this._scopedOverrides??{}};r===void 0?delete i[e]:i[e]=r;const n=this._scopedTargetOpts(a);try{(Object.keys(i).length>0?await s.write(Q,i,a,n):await s.clear(Q,a,n))||h.warn(`[SoundConfigTab] Scoped override for ${e} not saved to ${a}`),await this._loadScopedOverrides(),await((u=(p=(d=window.lcards)==null?void 0:d.core)==null?void 0:p.soundManager)==null?void 0:u.refreshScopedCache())}catch(g){h.error("[SoundConfigTab] Failed to set scoped override:",g)}}async _clearScopedOverride(e,t){return this._setScopedOverride(e,"__scheme__",t)}async _clearAllScopedOverrides(e){var a,s,r,i,n;const t=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.scopedSettingsService;if(t)try{await t.clear(Q,e,this._scopedTargetOpts(e)),await this._loadScopedOverrides(),await((n=(i=(r=window.lcards)==null?void 0:r.core)==null?void 0:i.soundManager)==null?void 0:n.refreshScopedCache())}catch(c){h.error("[SoundConfigTab] Failed to clear all scoped overrides:",c)}}_isAdmin(){var e,t;return((t=(e=this.hass)==null?void 0:e.user)==null?void 0:t.is_admin)===true}_canEditGlobal(){return Ve(this.hass)}_globalWriteError(e){return this._canEditGlobal()?e||"Could not save.":at}_isPreviewEnabled(){var e,t,a,s;return((s=(a=(t=(e=window.lcards)==null?void 0:e.core)==null?void 0:t.integrationService)==null?void 0:a.options)==null?void 0:s.enable_previews)??false}_getHelperValue(e){var t;return(t=this._helpers.find(a=>a.key===e))==null?void 0:t.currentValue}_helperExists(e){var t;return((t=this._helpers.find(a=>a.key===e))==null?void 0:t.exists)??false}_masterEnabled(){const e=this._getHelperValue("sound_enabled");return e===true||e==="on"}async _previewScheme(e){var t,a,s;(s=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.soundManager)==null||s.previewScheme(e)}async _previewAsset(e){var t,a,s;!e||e==="__scheme__"||e==="__mute__"||(s=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.soundManager)==null||s.preview(e)}_previewEvent(e){var t,a,s;(s=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.soundManager)==null||s.previewEvent(e)}_setOverride(e,t){const a={...this._overrides};t==="__scheme__"?delete a[e]:t==="__mute__"?a[e]=null:a[e]=t,this._overrides=a,this._overridesDirty=true,this.requestUpdate()}async _saveOverrideChanges(){var a,s;const e=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.soundManager;if(!e)return;const t=this._getHelperValue("sound_scheme")||"none";if(e.isCustomScheme(t)){const r=await e.updateCustomScheme(t,this._overrides);if(!r.ok){h.error("[SoundConfigTab] Failed to save custom scheme changes:",r.error),this._overridesError=this._globalWriteError(r.error),this.requestUpdate();return}}else if(!await e.saveGlobalOverrides(this._overrides)){this._overridesError=this._globalWriteError("Could not save the overrides."),this.requestUpdate();return}this._overridesError=null,this._overridesDirty=false,this.requestUpdate()}_discardOverrideChanges(){this._reloadOverridesForActiveScheme(),this.requestUpdate()}async _askResetOverrides(){const e=Object.keys(this._overrides).length;await ee({title:"Reset to scheme defaults?",message:`This clears all ${e} event override${e!==1?"s":""} and restores the scheme's own sounds.`,confirmText:"Reset all"})&&await this._resetOverrides()}async _resetOverrides(){var t,a;const e=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.soundManager;if(e){if(!await e.clearAllOverrides("global")){this._overridesError=this._globalWriteError("Could not reset the overrides."),await e.refreshScopedCache(),this._overrides=e.getOverrides("global"),this.requestUpdate();return}this._overridesError=null,this._overrides=e.getOverrides("global"),this._overridesDirty=false,this.requestUpdate()}}_askSaveScheme(){this._savingScheme=true,this._newSchemeName="",this._saveSchemeError=null,this.requestUpdate()}_cancelSaveScheme(){this._savingScheme=false,this._saveSchemeError=null,this.requestUpdate()}async _confirmSaveScheme(){var i,n;const e=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.soundManager;if(!e)return;const t=this._getHelperValue("sound_scheme")||"none",s=!e.isCustomScheme(t)?{...e.getActiveSchemeMapping(),...this._overrides}:{...this._overrides},r=await e.saveCustomScheme(this._newSchemeName,s);if(!r.ok){this._saveSchemeError=this._globalWriteError(r.error),this.requestUpdate();return}await e.waitForSchemeSync(),this._schemeNames=e.getSchemeNames(),this._savingScheme=false,this._saveSchemeError=null,await this._setHelperValue("sound_scheme",r.name),this._reloadOverridesForActiveScheme(),this.requestUpdate()}async _askDeleteScheme(){const e=this._getHelperValue("sound_scheme");await ee({title:"Delete custom scheme?",message:`Permanently delete the custom scheme "${String(e).slice(7)}"? This cannot be undone.`})&&await this._deleteScheme(e)}async _deleteScheme(e){var s,r;const t=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.soundManager;if(!t)return;const a=await t.deleteCustomScheme(e);if(!a.ok){h.error("[SoundConfigTab] Failed to delete custom scheme:",a.error),this._overridesError=this._globalWriteError(a.error),this.requestUpdate();return}await t.waitForSchemeSync(),this._schemeNames=t.getSchemeNames(),await this._setHelperValue("sound_scheme","none"),this._reloadOverridesForActiveScheme(),this.requestUpdate()}_overrideValueFor(e){if(e in this._overrides){const t=this._overrides[e];return t===null?"__mute__":t}return"__scheme__"}render(){var i,n,c,l,d,p,u,g,b;const e=this._helpers.filter(m=>!m.exists),t=this._masterEnabled(),a=this._getHelperValue("sound_scheme")||"none",s=parseFloat(this._getHelperValue("sound_volume")??.5),r=this._canEditGlobal();return o`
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
          .message=${`Most sounds play after your first tap. <em>System Ready</em> plays on page load only if the browser allows autoplay here. <a href="${K(X.soundAutoplay)}" target="_blank" rel="noopener noreferrer">Browser setup</a>`}
        ></lcards-message>

        <!-- ── GLOBAL SETTINGS GROUP ── -->
        <lcards-form-section
          header=${r?"Global Settings":"Shared Defaults"}
          icon="mdi:earth"
          description=${r?"Default sound behaviour for all users and devices. Per-user / per-device overrides are in the section below. Note: Sound Categories are global-only.":"The sound defaults every user and device starts from."}
          ?expanded=${true}
          ?outlined=${true}>
          <div class="nested-sections">
          ${r?"":o`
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
              ?disabled=${!this._helperExists("sound_enabled")||!r}
              @value-changed=${m=>{m.stopPropagation(),this._setHelperValue("sound_enabled",m.detail.value)}}
            ></ha-selector>
          </div>

          <div class="control-row ${t?"":"dimmed"}">
            <ha-selector
              .hass=${this.hass}
              .label=${"Volume"}
              .helper=${"Master volume for all sound effects"}
              .selector=${{number:{min:0,max:1,step:.05,mode:"slider"}}}
              .value=${s}
              ?disabled=${!this._helperExists("sound_volume")||!t||!r}
              @value-changed=${m=>this._setHelperValue("sound_volume",m.detail.value)}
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

          ${[{key:"sound_cards_enabled",label:"Card interaction sounds",hint:"Button taps, holds, sliders, toggles"},{key:"sound_ui_enabled",label:"UI navigation sounds",hint:"Sidebar, page transitions, menus"},{key:"sound_alerts_enabled",label:"Alert and system sounds",hint:"Alert mode changes, system events"}].map(m=>o`
            <div class="control-row">
              <ha-selector
                .hass=${this.hass}
                .label=${m.label}
                .helper=${m.hint}
                .selector=${{boolean:{}}}
                .value=${this._getHelperValue(m.key)!=="off"&&this._getHelperValue(m.key)!==false}
                ?disabled=${!this._helperExists(m.key)||!t||!r}
                @value-changed=${_=>{_.stopPropagation(),this._setHelperValue(m.key,_.detail.value)}}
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
                .selector=${{select:{options:this._schemeNames.map(m=>({value:m,label:m==="none"?"None (silent)":m.startsWith("custom:")?`${m.slice(7)} (custom)`:m})),mode:"dropdown"}}}
                .value=${a}
                ?disabled=${!this._helperExists("sound_scheme")||!t||!r}
                @value-changed=${m=>this._selectScheme(m.detail.value)}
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
              ${this._canEditGlobal()&&((c=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.soundManager)!=null&&c.isCustomScheme(a))?o`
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
              description=${(p=(d=(l=window.lcards)==null?void 0:l.core)==null?void 0:d.soundManager)!=null&&p.isCustomScheme(a)?`Editing "${a.slice(7)}" directly: click Save to commit changes to this custom scheme`:"Override individual events on top of the active (built-in) scheme. Click Save to commit changes"}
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
                      @value-changed=${m=>{this._newSchemeName=m.detail.value}}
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
                    ${!((b=(g=(u=window.lcards)==null?void 0:u.core)==null?void 0:g.soundManager)!=null&&b.isCustomScheme(a))&&Object.keys(this._overrides).length>0?o`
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
                      ${this._eventTypes.map(m=>{var y,$,C;const _=this._overrideValueFor(m.key);return o`
                          <tr class="${_!=="__scheme__"?"has-override":""}">
                            <td class="event-label">${m.label}</td>
                            <td>
                              <ha-assist-chip
                                .filled=${true}
                                .label=${gt[m.category]||m.category}
                                style="
                                  --ha-assist-chip-filled-container-color: ${vt[m.category]||"var(--secondary-background-color)"};
                                  --ha-assist-chip-label-text-color: ${ft[m.category]||"var(--primary-text-color)"};
                                "
                              ></ha-assist-chip>
                            </td>
                            <td>
                              <lcards-sound-source-selector
                                .hass=${this.hass}
                                .value=${_}
                                .audioAssets=${this._audioAssets}
                                .schemeLabel=${(C=($=(y=window.lcards)==null?void 0:y.core)==null?void 0:$.soundManager)!=null&&C.isCustomScheme(a)?"(Not set in this scheme: silent)":"(Use scheme default)"}
                                ?disabled=${!t||!this._canEditGlobal()}
                                @value-changed=${T=>this._setOverride(m.key,T.detail.value)}
                              ></lcards-sound-source-selector>
                            </td>
                            <td>
                              ${_!=="__mute__"?o`
                                <ha-icon-button
                                  .label=${"Preview"}
                                  @click=${()=>_==="__scheme__"?this._previewEvent(m.key):this._previewAsset(_)}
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
              ${this._helpers.map(m=>o`
                <tr>
                  <td>
                    <ha-icon icon="${m.icon||"mdi:cog"}" style="color: var(--primary-color);"></ha-icon>
                    <span class="helper-name">${m.name}</span>
                  </td>
                  <td><span class="entity-id">${m.entity_id}</span></td>
                  <td>
                    <ha-assist-chip
                      .label=${m.exists?"Exists":"Missing"}
                      style="
                        --ha-assist-chip-filled-container-color: ${m.exists?"var(--success-color)":"var(--error-color)"};
                        --ha-assist-chip-label-text-color: white;
                      "
                    >
                      <ha-icon icon="${m.exists?"mdi:check-circle":"mdi:alert-circle"}" slot="icon"></ha-icon>
                    </ha-assist-chip>
                  </td>
                  <td>
                    ${m.exists?"":o`
                      <ha-button @click=${()=>this._createHelper(m.key)}>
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
    `}_renderScopedSection(){var _,v,y,$,C,T,te,x;if(!(((v=(_=window.lcards)==null?void 0:_.core)==null?void 0:v.scopedSettingsService)&&((T=(C=($=(y=window.lcards)==null?void 0:y.core)==null?void 0:$.integrationService)==null?void 0:C.capabilities)==null?void 0:T.has("scoped_storage"))))return o`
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
      `;const a=this._scopeTab,s=this._isAdmin(),r=this._masterEnabled(),i=this._schemeNames;!this._scopedValues&&!this._scopedLoading&&this._loadScopedValues(),this._scopedOverrides===null&&!this._scopedOverridesLoading&&this._loadScopedOverrides();const n=a==="user"?this._adminScopeUserId:this._adminScopeDeviceId,c=s&&!!n,l=this._scopedValues,d=w(S=>{var L,W;return c?((L=this._adminTargetBasic)==null?void 0:L[S])??null:((W=l==null?void 0:l[S])==null?void 0:W[a])??null},"basicVal"),p=w(S=>d(S)!==null&&d(S)!==void 0,"basicHasOverride"),u=w((S,L)=>{c?this._setScopedValueAdmin(S,L,a):this._setScopedValue(S,L,a)},"setBasic"),g=w(S=>{c?this._setScopedValueAdmin(S,null,a):this._clearScopedValue(S,a)},"clearBasic"),b=w(S=>{var W;const L=(W=this._scopedOverrides)==null?void 0:W[S];return L===null?"__mute__":L===void 0||!(S in(this._scopedOverrides??{}))?"__scheme__":L},"scopedOverrideValueFor"),m=Object.keys(this._scopedOverrides??{}).length>0;return o`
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
        ${this._scopedLoading&&!c||this._scopedOverridesLoading?o`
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
              ${ce(p(M)?a:"global",c)}
            </div>
            <div class="scoped-control">
              <ha-selector
                .hass=${this.hass}
                .selector=${{boolean:{}}}
                .value=${d(M)!==null?d(M)===true||d(M)==="on":r}
                @value-changed=${S=>{S.stopPropagation(),u(M,S.detail.value)}}
              ></ha-selector>
              ${p(M)?o`
                <ha-icon-button
                  .label=${"Clear override"}
                  @click=${()=>g(M)}
                ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>
              `:""}
            </div>
          </div>

          <!-- Volume -->
          <div class="scoped-row">
            <div class="scoped-label">
              <span>Volume</span>
              ${ce(p(V)?a:"global",c)}
            </div>
            <div class="scoped-control">
              <ha-selector
                .hass=${this.hass}
                .selector=${{number:{min:0,max:1,step:.05,mode:"slider"}}}
                .value=${d(V)!==null?parseFloat(d(V)):parseFloat(((te=l==null?void 0:l[V])==null?void 0:te.resolved)??.5)}
                @value-changed=${S=>u(V,S.detail.value)}
              ></ha-selector>
              ${p(V)?o`
                <ha-icon-button
                  .label=${"Clear override"}
                  @click=${()=>g(V)}
                ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>
              `:""}
            </div>
          </div>

          <!-- Scheme -->
          <div class="scoped-row">
            <div class="scoped-label">
              <span>Sound Scheme</span>
              ${ce(p(D)?a:"global",c)}
            </div>
            <div class="scoped-control">
              <ha-selector
                .hass=${this.hass}
                .selector=${{select:{options:i.map(S=>({value:S,label:S==="none"?"None (silent)":S})),mode:"dropdown"}}}
                .value=${d(D)??((x=l==null?void 0:l[D])==null?void 0:x.resolved)??"none"}
                ?disabled=${!r}
                @value-changed=${S=>u(D,S.detail.value)}
              ></ha-selector>
              ${p(D)?o`
                <ha-icon-button
                  .label=${"Clear override"}
                  @click=${()=>g(D)}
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
            ${m?o`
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
                  ${this._eventTypes.map(S=>{const L=b(S.key);return o`
                      <tr class="${L!=="__scheme__"?"has-override":""}">
                        <td class="event-label">${S.label}</td>
                        <td>
                          <ha-assist-chip
                            .filled=${true}
                            .label=${gt[S.category]||S.category}
                            style="
                              --ha-assist-chip-filled-container-color: ${vt[S.category]??"transparent"};
                              --ha-assist-chip-label-text-color: ${ft[S.category]??"inherit"};
                            "
                          ></ha-assist-chip>
                        </td>
                        <td>
                          <lcards-sound-source-selector
                            .hass=${this.hass}
                            .value=${L}
                            .audioAssets=${this._audioAssets}
                            .schemeLabel=${"Use scheme default"}
                            ?disabled=${!r}
                            @value-changed=${kt=>this._setScopedOverride(S.key,kt.detail.value,a)}
                          ></lcards-sound-source-selector>
                        </td>
                        <td>
                          ${L!=="__mute__"?o`
                            <ha-icon-button
                              .label=${"Preview"}
                              @click=${()=>L==="__scheme__"?this._previewEvent(S.key):this._previewAsset(L)}
                              ?disabled=${!r}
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
    `}};w(he,"LCARdSSoundConfigTab"),A(he,"properties",{hass:{type:Object},_helpers:{type:Array,state:true},_audioAssets:{type:Array,state:true},_overrides:{type:Object,state:true},_schemeNames:{type:Array,state:true},_eventTypes:{type:Array,state:true},_creatingHelpers:{type:Boolean,state:true},_scopeTab:{type:String,state:true},_scopedValues:{type:Object,state:true},_scopedLoading:{type:Boolean,state:true},_scopedOverrides:{type:Object,state:true},_scopedOverridesLoading:{type:Boolean,state:true},_adminScopeUserId:{type:String,state:true},_adminScopeDeviceId:{type:String,state:true},_adminTargetBasic:{type:Object,state:true},_savingScheme:{type:Boolean,state:true},_newSchemeName:{type:String,state:true},_saveSchemeError:{type:String,state:true},_overridesError:{type:String,state:true},_overridesDirty:{type:Boolean,state:true}}),A(he,"styles",[P,I`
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
      font-weight: 500;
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
      font-weight: 500;
      color: var(--primary-text-color);
    }
    .scoped-overrides-header ha-icon {
      color: var(--primary-color);
      --mdc-icon-size: 18px;
    }
    .scoped-overrides-header .hint {
      font-weight: 400;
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
  `]);let Ke=he;customElements.get("lcards-sound-config-tab")||customElements.define("lcards-sound-config-tab",Ke);const Ct=Object.freeze([".ttf",".otf",".woff",".woff2"]),ra=10*1024*1024,bt=16,_t=8,F="lcards_user_",ia=/^lcards_user_[a-z0-9_]{1,40}$/,oa=/^[A-Za-z0-9][A-Za-z0-9 -]{0,39}$/,na=Object.freeze(new Set(["serif","sans-serif","monospace","cursive","fantasy","system-ui","ui-serif","ui-sans-serif","ui-monospace","ui-rounded","emoji","math","fangsong","inherit","initial","unset","revert","revert-layer","default"])),We=Object.freeze({size_adjust:["size-adjust",50,200],ascent:["ascent-override",0,150],descent:["descent-override",0,150],line_gap:["line-gap-override",0,150]});function Qe(f){if(typeof f!="string")return null;const e=(f.split(/[\\/]/).pop()??"").trim().replace(/[^A-Za-z0-9 ._-]/g,"").replace(/^[. ]+/,"");return!e||e.length>100||!Ct.some(t=>e.toLowerCase().endsWith(t))?null:e}w(Qe,"safeFileName");const la=w(f=>typeof f=="string"&&Qe(f)===f,"isBareFileName");function ca(f,e=[]){const t=new Set(e),a=String(f).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40).replace(/^_+|_+$/g,"")||"font";let s=`${F}${a}`;for(let r=2;t.has(s);r++){const i=`_${r}`;s=`${F}${a.slice(0,40-i.length)}${i}`}return s}w(ca,"slugKey");function da(f){const e=new Set(Object.keys(f).map(t=>t.toLowerCase()));for(const t of Object.values(f))t.status==="shipped"&&t.displayName&&e.add(t.displayName.toLowerCase());return e}w(da,"reservedFamilyNames");function yt(f,e,t,a){if(typeof f!="number"||!Number.isFinite(f))throw new Error(`${a} must be a number`);if(f<e||f>t)throw new Error(`${a} must be from ${e} to ${t}`);return f}w(yt,"number");function ha(f,e){var n,c;if(!f||typeof f!="object"||Array.isArray(f))throw new Error("fonts must be a map of font keys");const t=new Set(Object.entries(e).filter(([,l])=>l.status==="byof").map(([l])=>l)),a=da(e),s=new Map,r=new Map,i={};for(const[l,d]of Object.entries(f)){if(!(t.has(l)||ia.test(l)))throw new Error(`${l}: not a bring-your-own font key or a lcards_user_ key`);if(!d||typeof d!="object"||Array.isArray(d))throw new Error(`${l}: must be a map`);const p={aliases:[],faces:[]};if(l.startsWith(F)){const v=typeof d.name=="string"?d.name.trim():"";if(!v||v.length>60)throw new Error(`${l}: needs a name of 1 to 60 characters`);p.name=v}const u=d.aliases??[];if(!Array.isArray(u)||u.length>_t)throw new Error(`${l}: at most ${_t} other names`);for(const v of u){if(typeof v!="string"||!oa.test(v.trim()))throw new Error(`${l}: "${v}": other names use 1 to 40 letters, digits, spaces and hyphens`);const y=v.trim(),$=y.toLowerCase();if($.startsWith("lcards_"))throw new Error(`${l}: "${y}": other names can't start with lcards_`);if(na.has($))throw new Error(`${l}: "${y}" is a CSS keyword`);if(a.has($))throw new Error(`${l}: "${y}" is a font LCARdS includes`);if(s.has($))throw new Error(`${l}: "${y}" is already used by ${s.get($)}`);s.set($,l),p.aliases.push(y)}const g=d.faces??[];if(!Array.isArray(g)||g.length>bt)throw new Error(`${l}: at most ${bt} files`);const b=new Set;for(const v of g){if(!v||typeof v!="object"||!la(v.file))throw new Error(`${l}: a file must be a font file name in the fonts folder`);const y=Math.trunc(yt(v.weight??400,1,1e3,`${l}: weight`)),$=v.style??"normal";if($!=="normal"&&$!=="italic")throw new Error(`${l}: style must be normal or italic`);if(b.has(`${y} ${$}`))throw new Error(`${l}: two files for weight ${y} ${$}`);b.add(`${y} ${$}`),p.faces.push({file:v.file,weight:y,style:$})}const m=d.metrics??{};if(!m||typeof m!="object"||Array.isArray(m))throw new Error(`${l}: metrics must be a map`);const _={};for(const[v,y]of Object.entries(m)){if(!(v in We))throw new Error(`${l}: unknown metric ${v}`);if(y==null)continue;const[,$,C]=We[v];_[v]=yt(y,$,C,`${l}: ${v}`)}if(Object.keys(_).length&&(p.metrics=_),l.startsWith(F)){const v=d.stands_in_for??[];if(!Array.isArray(v))throw new Error(`${l}: stands_in_for must be a list of bring-your-own font keys`);const y=[];for(const $ of v){if(!t.has($))throw new Error(`${l}: ${$} is not a bring-your-own font`);if(r.has($))throw new Error(`${l}: ${$} already uses ${r.get($)}`);r.set($,l),y.push($)}y.length&&(p.stands_in_for=y)}i[l]=p}for(const[l,d]of r)if((c=(n=i[l])==null?void 0:n.faces)!=null&&c.length)throw new Error(`${d}: ${l} has files of its own; remove them first`);return i}w(ha,"checkFonts");function pa(f){var t;const e={};for(const[a,s]of Object.entries((f==null?void 0:f.fonts)??{}))for(const r of s.faces??[])e[t=r.file]??(e[t]=[]),e[r.file].includes(a)||e[r.file].push(a);return e}w(pa,"filesUsed");const ua=[[400,"normal"],[700,"normal"],[400,"italic"],[700,"italic"],[300,"normal"],[500,"normal"],[600,"normal"],[800,"normal"],[900,"normal"],[100,"normal"],[200,"normal"]];function wt(f,e){const t=new Set(f.map(s=>`${s.weight} ${s.style}`));if(!t.has(`${e.weight} ${e.style}`))return[...f,e];const a=ua.find(([s,r])=>!t.has(`${s} ${r}`));return a?[...f,{...e,weight:a[0],style:a[1]}]:f}w(wt,"placeFace");const ma={Antonio:{displayName:"Antonio",status:"shipped",files:["antonio-variablefont_wght-webfont.woff2","antonio-variablefont_wght-webfont.woff","antonio-variablefont_wght.ttf"],author:"The Antonio Project Authors",licence:"OFL-1.1",licence_file:"LICENSES/OFL-Antonio.txt",source:"https://github.com/googlefonts/antonioFont"},lcards_jeffries:{displayName:"Jeffries",status:"byof",fallback:"Antonio"},lcards_microgramma:{displayName:"Microgramma",status:"byof",fallback:"Antonio"},lcards_tungsten:{displayName:"Tungsten",status:"byof",fallback:"Antonio"},lcards_microgramma_regular:{displayName:"Microgramma Regular",status:"byof",fallback:"Antonio"},lcards_context_ultra_condensed:{displayName:"Context Ultra Condensed",status:"byof",fallback:"Antonio"},lcards_crillee:{displayName:"Crillee",status:"byof",fallback:"Antonio"},lcards_eurostile:{displayName:"Eurostile",status:"byof",fallback:"Antonio"},lcards_eurostile_oblique:{displayName:"Eurostile Oblique",status:"byof",fallback:"Antonio"},lcards_federation:{displayName:"Federation",status:"byof",fallback:"Antonio"},lcards_galaxy:{displayName:"Galaxy",status:"byof",fallback:"Antonio"},lcards_handel_gothic:{displayName:"Handel Gothic",status:"byof",fallback:"Antonio"},lcards_millenium_extended_bold:{displayName:"Millennium Extended Bold",status:"byof",fallback:"Antonio"},lcards_sonic:{displayName:"Sonic",status:"byof",fallback:"Antonio"},lcards_sqaure_721:{displayName:"Square 721",status:"byof",fallback:"Antonio"},lcards_stellar:{displayName:"Stellar",status:"byof",fallback:"Antonio"},lcards_swiss_911:{displayName:"Swiss 911",status:"byof",fallback:"Antonio"},lcards_trekarrowcaps:{displayName:"Trek Arrow Caps",status:"shipped",files:["trekarrowcaps.otf"],author:"Neale Davidson (Pixel Sagas)",licence:"OFL-1.1",licence_file:"LICENSES/OFL-PixelSagas.txt",source:"https://www.pixelsagas.com/?download=trek-arrowcaps",credit:"Shared in his memory",readme_file:"LICENSES/PixelSagas-README.txt"},lcards_bajoran_ancient:{displayName:"Bajoran Ancient",status:"shipped",files:["startrek_bajoran_ancient_i_canon_based.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_bajoran_ideogram:{displayName:"Bajoran Ideogram",status:"shipped",files:["st_bajoran_ideogram_regular.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_binar:{displayName:"Binar",status:"shipped",files:["st_binar_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_borg:{displayName:"Borg",status:"shipped",files:["borg_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_cardassian:{displayName:"Cardassian",status:"shipped",files:["startrek_cardassian_k_canon_based.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_changeling:{displayName:"Changeling",status:"byof",fallback:"Antonio"},lcards_dominion:{displayName:"Dominion",status:"shipped",files:["st_dominion_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_fabrini:{displayName:"Fabrini",status:"byof",fallback:"Antonio"},lcards_ferengi_left:{displayName:"Ferengi (Left)",status:"shipped",files:["startrek_ferengi_l_engi_1l.ttf"],author:null,licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_ferengi_right:{displayName:"Ferengi (Right)",status:"shipped",files:["startrek_ferengi_r_engi_1r.ttf"],author:null,licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_klingon:{displayName:"Klingon",status:"byof",fallback:"Antonio"},lcards_romulan:{displayName:"Romulan",status:"byof",fallback:"Antonio"},lcards_tellarite:{displayName:"Tellarite",status:"shipped",files:["tellarite.otf"],author:"Neale Davidson (Pixel Sagas)",licence:"OFL-1.1",licence_file:"LICENSES/OFL-PixelSagas.txt",source:"https://www.pixelsagas.com/?download=tellarite",credit:"Shared in his memory",readme_file:"LICENSES/PixelSagas-README.txt"},lcards_tholian:{displayName:"Tholian",status:"byof",fallback:"Antonio"},lcards_trill:{displayName:"Trill",status:"shipped",files:["trill_normal.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_vulcan:{displayName:"Vulcan",status:"shipped",files:["modern_vulcan.ttf"],author:'"Tommy of Escondido"',licence:"charityware",licence_file:"LICENSES/NOTICES.txt",source:"the notice in the font file"},lcards_michroma:{displayName:"Michroma",status:"shipped",files:["michroma-regular.woff2","michroma-regular.ttf"],author:"The Michroma Project Authors",licence:"OFL-1.1",licence_file:"LICENSES/OFL-Michroma.txt",source:"https://github.com/googlefonts/michroma-font"}},ga={fonts:ma},N=ga.fonts,ve="/config/www/lcards/fonts/",$t="TRANSPORTER ROOM 3 · NCC-1701-D · 0123456789 · Warp core status",fe={key:"lcards_tungsten",alias:"Tungsten",metrics:{size_adjust:120,ascent:96,descent:12.5}},va={"OFL-1.1":"SIL Open Font License",charityware:"Charityware (notice in the font)"},fa={antonio:"A dashboard resource loads Antonio from Google Fonts. LCARdS provides Antonio now, so you can remove that resource.",tungsten:"A dashboard resource loads tungsten.css. Once Tungsten is added here you can remove it; the old files can stay."},ba=[100,200,300,400,500,600,700,800,900],_a={100:"Thin",200:"Extra light",300:"Light",400:"Regular",500:"Medium",600:"Semi bold",700:"Bold",800:"Extra bold",900:"Black"},xt={size_adjust:["Size","Scales the font, so it matches Antonio at the same font size"],ascent:["Ascent","Space above the baseline, as a share of the font size"],descent:["Descent","Space below the baseline, as a share of the font size"],line_gap:["Line gap","Extra space between lines"]},Fe={not_a_font:"isn't a font file",collection:"is a font collection (.ttc), which isn't supported: add the single font files",too_large:"is larger than 10 MB",invalid_file:"needs to be a .ttf, .otf, .woff or .woff2 file",not_admin:"can only be added by an administrator"},ya=w(f=>f>=1024*1024?`${(f/(1024*1024)).toFixed(1)} MB`:`${Math.max(1,Math.round(f/1024))} KB`,"size"),pe=class pe2 extends H{constructor(){super(),this.hass=void 0,this._files=[],this._fonts={},this._loaded=false,this._error="",this._uploads=[],this._sample=$t,this._handMade=[],this._dragging=false,this._pickFor=null,this._saveTimer=void 0,this._onFontsChanged=()=>{this._saving||this._load()},this._saving=false}connectedCallback(){super.connectedCallback(),window.addEventListener("lcards-fonts-changed",this._onFontsChanged),this._load()}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("lcards-fonts-changed",this._onFontsChanged),clearTimeout(this._saveTimer)}get _admin(){var e,t;return((t=(e=this.hass)==null?void 0:e.user)==null?void 0:t.is_admin)===true}async _load(){var e,t,a;if((e=this.hass)!=null&&e.callWS){try{if(this._admin){const s=await this.hass.callWS({type:"lcards/fonts/scan"});this._files=s.files??[],this._fonts=((t=s.record)==null?void 0:t.fonts)??{},this._findHandMadeResources()}else{const s=await this.hass.callWS({type:"lcards/fonts/get"});this._files=Object.entries(s.files??{}).map(([r,i])=>({file:r,...i})),this._fonts=((a=s.record)==null?void 0:a.fonts)??{}}this._error=""}catch(s){h.warn("[FontsTab] Could not read the fonts:",s),this._error=/unknown_command|not found/i.test(String((s==null?void 0:s.code)??(s==null?void 0:s.message)))?"The LCARdS integration on this Home Assistant has no font manager yet: update it and restart Home Assistant.":`Could not read the fonts: ${(s==null?void 0:s.message)??s}`}this._loaded=true}}async _findHandMadeResources(){try{const e=await this.hass.callWS({type:"lovelace/resources"});this._handMade=(e??[]).flatMap(t=>{const a=String((t==null?void 0:t.url)??"");return/fonts\.googleapis\.com\/css2?\?[^ ]*family=Antonio/i.test(a)?[{kind:"antonio",url:a}]:/tungsten\.css(\?|$)/i.test(a)?[{kind:"tungsten",url:a}]:[]})}catch(e){h.debug("[FontsTab] Dashboard resources not listed:",e)}}async _save(e){var t;clearTimeout(this._saveTimer);try{ha(e,N)}catch(a){return this._error=a.message,false}this._saving=true;try{const a=await this.hass.callWS({type:"lcards/fonts/save",fonts:e});return this._fonts=((t=a.record)==null?void 0:t.fonts)??e,this._error="",this._files=this._files.map(s=>({...s,used_by:pa({fonts:this._fonts})[s.file]??[]})),true}catch(a){return this._error=`Not saved: ${(a==null?void 0:a.message)??a}`,false}finally{this._saving=false}}_change(e,t,{later:a=false}={}){const s={...this._fonts};t===null?delete s[e]:s[e]=Object.assign({aliases:[],faces:[]},s[e],t),this._fonts=s,clearTimeout(this._saveTimer),a?this._saveTimer=setTimeout(()=>this._save(this._fonts),700):this._save(s)}_pickFiles(e){this._pickFor=e;const t=this.renderRoot.querySelector("#file-input");t&&(t.value="",t.click())}_onPicked(e){const a=[...e.target.files??[]],s=this._pickFor??(r=>this._upload(r));this._pickFor=null,a.length&&s(a)}_onDrop(e){var a;e.preventDefault(),this._dragging=false;const t=[...((a=e.dataTransfer)==null?void 0:a.files)??[]];t.length&&this._admin&&this._upload(t)}async _upload(e,{assign:t=true}={}){var s,r,i,n;const a=[];for(const c of e){const l=Qe(c.name),d={name:c.name,state:"uploading",message:""};this._uploads=[...this._uploads.filter(g=>g.name!==c.name),d];const p=w(g=>{d.state="error",d.message=g,this._uploads=[...this._uploads]},"fail");if(!l){p(`${c.name} ${Fe.invalid_file}`);continue}if(c.size>ra){p(`${c.name} ${Fe.too_large}`);continue}let u=await this._post(c,l,false);if(u.status===409){const g=((s=this._files.find(m=>m.file===l))==null?void 0:s.used_by)??[];if(!await ct({title:`Replace ${l}?`,message:g.length?`${l} is already in the fonts folder and is used by ${g.map(m=>this._fontName(m)).join(", ")}. Cards using it change to the new file.`:`${l} is already in the fonts folder.`,confirmText:"Replace",startEl:this})){this._uploads=this._uploads.filter(m=>m!==d);continue}u=await this._post(c,l,true)}if(u.status!==200){p(`${l} ${Fe[(r=u.body)==null?void 0:r.code]??`could not be added (${((i=u.body)==null?void 0:i.message)??u.status})`}`);continue}d.state="done",d.message=`${l} added${(n=u.body)!=null&&n.family?` (${u.body.family}${u.body.subfamily?` ${u.body.subfamily}`:""})`:""}`,this._uploads=[...this._uploads],a.push(u.body)}if(await this._load(),t&&a.length){const c=await this._autoAssign(a);for(const l of this._uploads){const d=a.find(p=>p.file===Qe(l.name));l.state==="done"&&d&&c[d.file]&&(l.message=`${d.file} ${c[d.file]}`)}this._uploads=[...this._uploads]}return a}async _post(e,t,a){const s=new FormData;s.append("file",e,t);try{const r=await this.hass.fetchWithAuth(`/api/lcards/fonts/upload${a?"?overwrite=1":""}`,{method:"POST",body:s});return{status:r.status,body:await r.json().catch(()=>null)}}catch(r){return{status:0,body:{message:String((r==null?void 0:r.message)??r)}}}}async _deleteFile(e){const t=e.used_by??[],a=this._usedBy(e);if(await ee({title:`Delete ${e.file}?`,message:a?`Used by ${a}: it shows Antonio until you give it another file. The file is deleted from ${ve}.`:`The file is deleted from ${ve}.`})){try{await this.hass.callWS({type:"lcards/fonts/delete",file:e.file,force:t.length>0})}catch(r){this._error=`Not deleted: ${(r==null?void 0:r.message)??r}`}await this._load()}}_fontName(e){var t,a;return((t=this._fonts[e])==null?void 0:t.name)||((a=N[e])==null?void 0:a.displayName)||e}_usedBy(e){var s,r;const t=(e.used_by??[]).map(i=>this._fontName(i)),a=e.file.replace(/\.(woff2?|otf|ttf)$/i,"");return((s=N[a])==null?void 0:s.status)==="byof"&&!(((r=this._fonts[a])==null?void 0:r.faces)??[]).length&&t.push(`${this._fontName(a)} (named after it)`),t.join(", ")}_present(e){return this._files.some(t=>t.file===e)}_faceFor(e){const t=e!=null&&e.weight&&e.weight>=1&&e.weight<=1e3&&Math.round(e.weight/100)*100||400;return{file:(e==null?void 0:e.file)??"",weight:t,style:(e==null?void 0:e.style)==="italic"?"italic":"normal"}}_ownFile(e){var t;if(((t=N[e])==null?void 0:t.status)==="byof")return["woff2","otf","ttf"].map(a=>`${e}.${a}`).find(a=>this._present(a))}_familyOf(e){var t;return((t=this._files.find(a=>a.file===e))==null?void 0:t.family)??void 0}_yourFontKeys(){const e=new Set(Object.keys(this._fonts).filter(t=>{const a=this._fonts[t];return t.startsWith(F)||(a.faces??[]).length||(a.aliases??[]).length||Object.keys(a.metrics??{}).length}));for(const[t,a]of Object.entries(N))a.status==="byof"&&this._ownFile(t)&&e.add(t);return[...e].sort((t,a)=>this._fontName(t).localeCompare(this._fontName(a)))}async _autoAssign(e){var r;const t={...this._fonts},a={};let s=false;for(const i of e){const n=i.file.replace(/\.(woff2?|otf|ttf)$/i,"");if(((r=N[n])==null?void 0:r.status)==="byof"){a[i.file]=`is ${N[n].displayName} (a bring-your-own font, by its file name)`;continue}const c=Object.keys(t).filter(b=>(t[b].faces??[]).some(m=>m.file===i.file));if(c.length){a[i.file]=`replaced the file of ${c.map(b=>Ue(t,b)).join(", ")}`;continue}const l=(i.family||n.replace(/[-_ ]?(regular|bold|italic|medium|light|black|thin|semibold|extrabold|oblique)$/i,"").replace(/[-_]+/g," ")).trim().slice(0,60)||n.slice(0,60),d=l.toLowerCase(),p=this._faceFor(i),u=`${p.weight} ${p.style}`;let g=Object.keys(t).find(b=>((t[b].name??"").toLowerCase()===d||(t[b].faces??[]).some(m=>(this._familyOf(m.file)??"").toLowerCase()===d))&&!(t[b].faces??[]).some(m=>`${m.weight} ${m.style}`===u));if(g)t[g]={...t[g],faces:[...t[g].faces??[],p]},a[i.file]=`added to your font ${Ue(t,g)}`;else{const b=new Set(Object.keys(t).map(_=>Ue(t,_).toLowerCase()));let m=l;for(let _=2;b.has(m.toLowerCase());_++)m=`${l.slice(0,54)} (${_})`;g=ca(m,Object.keys(t)),t[g]={name:m,aliases:[],faces:[p]},a[i.file]=`added as your font ${m} (${g})`}s=true}return s&&!await this._save(t)?{}:a}_standIn(e){return Object.keys(this._fonts).find(t=>(this._fonts[t].stands_in_for??[]).includes(e))}_setStandsIn(e,t){this._change(e,{stands_in_for:[...new Set(t)]})}async _addTungsten(){this._pickFiles(async e=>{const t=await this._upload(e,{assign:false});if(!t.length)return;const a=this._fonts[fe.key]??{aliases:[],faces:[]},s=wa([...a.faces.filter(i=>!t.some(n=>n.file===i.file)),...t.map(i=>({file:i.file,weight:/bold/i.test(`${i.subfamily??""} ${i.file}`)?700:400,style:"normal"}))]),r=a.aliases.some(i=>i.toLowerCase()==="tungsten")?a.aliases:[...a.aliases,fe.alias];await this._save({...this._fonts,[fe.key]:{...a,aliases:r,faces:s,metrics:a.metrics??fe.metrics}})})}render(){if(!this._loaded)return o`<div class="studio-layout"><div class="scrollable-body"><ha-spinner size="small" aria-label="Loading fonts"></ha-spinner></div></div>`;const e=this._admin;return o`
            <div class="studio-layout"><div class="scrollable-body">
                <input id="file-input" type="file" multiple hidden accept=${Ct.join(",")} @change=${this._onPicked}>
                ${e?k:o`<lcards-message type="info" message="Only an administrator can change fonts."></lcards-message>`}
                ${this._error?o`<lcards-message type="error" .message=${Rt(this._error)}></lcards-message>`:k}
                ${this._renderHaLcars(e)}
                ${e?this._renderAdd():k}
                ${this._renderYourFonts(e)}
                ${this._renderByofChecklist(e)}
                ${this._renderIncluded()}
                ${this._renderFiles(e)}
            </div></div>
        `}_renderHaLcars(e){const t=Object.keys(this._fonts).find(s=>(this._fonts[s].aliases??[]).some(r=>r.toLowerCase()==="tungsten")),a=t&&(this._fonts[t].faces??[]).some(s=>this._present(s.file));return o`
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
                    ${e&&!a?o`<ha-button @click=${this._addTungsten}>Add Tungsten</ha-button>`:k}
                </div>
                ${this._handMade.map(s=>o`
                    <lcards-message type="info" .message=${fa[s.kind]}></lcards-message>
                `)}
                ${this._handMade.length?o`<div class="actions"><ha-button appearance="plain" href="/config/lovelace/resources">Open dashboard resources</ha-button></div>`:k}
            </lcards-form-section>
        `}_renderIncluded(){const e=Object.entries(N).filter(([,t])=>t.status==="shipped").sort(([t,a],[s,r])=>+(s==="Antonio")-+(t==="Antonio")||String(a.displayName).localeCompare(String(r.displayName)));return o`
            <lcards-form-section header="Included fonts" icon="mdi:format-font" secondary=${String(e.length)}
                description="The fonts that come with LCARdS. Pick them in the card editors, or copy the key into YAML."
                ?outlined=${true}>
                <div class="included" role="table" aria-label="Included fonts">
                    ${e.map(([t,a])=>o`
                        <div class="included-row" role="row">
                            <div class="included-name" role="cell">
                                <span>${a.displayName}${t==="Antonio"?" (default)":""}</span>
                                <span class="muted">${va[a.licence]??a.licence??""}</span>
                            </div>
                            <div class="included-sample" role="cell" style="font-family: '${t}', monospace">${this._sample}</div>
                            <div class="included-key" role="cell">
                                <code>${t}</code>
                                <ha-button appearance="plain" size="s" @click=${()=>q(t)}>Copy</ha-button>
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
                    The files go in <code>${ve}</code>. <a href=${K(X.fonts)} target="_blank" rel="noopener noreferrer">Fonts docs</a></div>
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
                    @value-changed=${a=>{this._sample=a.detail.value||$t}}
                ></ha-selector>
                <div class="nested-sections">
                    ${t.length?t.map(a=>this._renderFontCard(a,e,t.length<=3)):o`<div class="empty-hint">No fonts of your own yet.${e?" Add a font file above.":""}</div>`}
                </div>
            </lcards-form-section>
        `}_renderFontCard(e,t,a){var _;const s=this._fonts[e]??{faces:[]},r=((_=N[e])==null?void 0:_.status)==="byof",i=s.faces??[],n=i.filter(v=>!this._present(v.file)).length,c=i.length-n,l=c?void 0:this._ownFile(e),d=!c&&!l,p=d?i.length?"File missing: shows Antonio":"No file yet: shows Antonio":l&&n?`File missing: uses ${l} instead`:n?`${n} file${n>1?"s":""} missing`:r?"Bring-your-own font":(s.stands_in_for??[]).length?`Your font, also ${(s.stands_in_for??[]).map(v=>this._fontName(v)).join(", ")}`:"Your font",u=e.startsWith(F),g=s.stands_in_for??[],b=this._yourFontKeys(),m=Object.keys(N).filter(v=>N[v].status==="byof"&&(g.includes(v)||!b.includes(v)&&!this._standIn(v))).map(v=>({value:v,label:String(N[v].displayName)})).sort((v,y)=>v.label.localeCompare(y.label));return o`
            <lcards-form-section data-key=${e} header=${this._fontName(e)} secondary=${p}
                icon=${d||n?"mdi:alert-outline":"mdi:check-circle-outline"}
                ?expanded=${a} ?outlined=${true}>
                <div class="preview" aria-label="Preview">
                    <div class="preview-line" style="font-family: '${e}', monospace"><span>${this._sample}</span></div>
                    <div class="preview-line antonio"><span>${this._sample}</span></div>
                    <div class="hint">Above: ${this._fontName(e)}. Below: Antonio at the same size, to compare. The shaded boxes show each line's height.</div>
                </div>
                <div class="key-row">
                    <span>YAML key <code>${e}</code></span>
                    <ha-button appearance="plain" size="s" @click=${()=>q(e)}>Copy</ha-button>
                </div>
                ${u&&(t||g.length)?o`
                    <ha-selector .hass=${this.hass} .required=${false}
                        .label=${"Stands in for"}
                        .helper=${"Fonts LCARdS no longer includes that this font draws too: cards using them show this font"}
                        .selector=${{select:{multiple:true,mode:"dropdown",options:m}}}
                        .value=${g}
                        ?disabled=${!t}
                        @value-changed=${v=>this._setStandsIn(e,Array.isArray(v.detail.value)?v.detail.value:[])}></ha-selector>`:k}
                ${e.startsWith(F)?o`
                    <ha-selector .hass=${this.hass} .required=${false}
                        .label=${"Name"}
                        .helper=${"Shown in the font pickers. Renaming keeps the key."}
                        .selector=${{text:{}}}
                        .value=${s.name??""}
                        ?disabled=${!t}
                        @value-changed=${v=>this._change(e,{name:v.detail.value??""},{later:true})}
                    ></ha-selector>`:k}
                ${l?o`<div class="hint">Uses <code>${l}</code>, named after the font${n?", because its own file is missing":""}. Choose other files below to use them instead.</div>`:k}
                ${this._renderFontEditor(e,t)}
                ${t&&this._fonts[e]?o`<div class="actions"><ha-button appearance="plain" variant="danger" @click=${()=>this._removeFont(e)}>Remove</ha-button></div>`:k}
            </lcards-form-section>
        `}async _removeFont(e){var s;const t=((s=N[e])==null?void 0:s.status)==="byof";await ct({title:`Remove ${this._fontName(e)}?`,message:t?`Cards using ${e} show Antonio again${this._ownFile(e)?` (or ${this._ownFile(e)}, named after it)`:""}. The files stay in the fonts folder.`:`Cards using ${e} show Antonio afterwards. The files stay in the fonts folder.`,confirmText:"Remove",destructive:true,startEl:this})&&this._change(e,null)}_renderByofChecklist(e){const t=Object.entries(N).filter(([,i])=>i.status==="byof").map(([i])=>i).sort((i,n)=>this._fontName(i).localeCompare(this._fontName(n))),a=this._yourFontKeys(),s=a.filter(i=>i.startsWith(F)),r=t.filter(i=>a.includes(i)||this._standIn(i)).length;return o`
            <lcards-form-section header="Bring your own fonts" icon="mdi:format-font" secondary=${`${r} of ${t.length} set`}
                description="Fonts LCARdS can't include. Cards using one show Antonio until it has a file: upload a file named after it, or let one of your fonts stand in for it."
                ?outlined=${true}>
                <div class="checklist" role="table" aria-label="Bring your own fonts">
                    ${t.map(i=>{const n=a.includes(i),c=n?void 0:this._standIn(i),l=n||!!c;return o`
                            <div class="check-row" role="row">
                                <ha-icon role="cell" class=${l?"ok":""} icon=${l?"mdi:check-circle-outline":"mdi:circle-outline"}></ha-icon>
                                <div role="cell" class="check-name"><span>${this._fontName(i)}</span><code class="muted">${i}</code></div>
                                <div role="cell" class="check-status">${n?o`<span>Its own file: see it under Your fonts</span>`:c?o`<span>Uses ${this._fontName(c)}</span>
                                        ${e?o`<ha-button appearance="plain" size="s"
                                            @click=${()=>this._setStandsIn(c,(this._fonts[c].stands_in_for??[]).filter(d=>d!==i))}>Clear</ha-button>`:k}`:e&&s.length?o`
                                        <ha-selector .hass=${this.hass} .required=${false}
                                            .label=${"Use one of your fonts"}
                                            .selector=${{select:{mode:"dropdown",options:s.map(d=>({value:d,label:this._fontName(d)}))}}}
                                            .value=${""}
                                            @value-changed=${d=>d.detail.value&&this._setStandsIn(d.detail.value,[...this._fonts[d.detail.value].stands_in_for??[],i])}></ha-selector>`:o`<span class="muted">Not set: shows Antonio</span>`}</div>
                            </div>`})}
                </div>
            </lcards-form-section>
        `}_renderFiles(e){return o`
            <lcards-form-section header="Files in your fonts folder" icon="mdi:folder-outline"
                secondary=${String(this._files.length)}
                description=${`Housekeeping: every file in ${ve}, and the fonts that use it.`}
                ?outlined=${true}>
                ${this._files.length?o`
                    <div class="file-table" role="table" aria-label="Font files">
                        ${this._files.map(t=>{const a=this._usedBy(t);return o`
                            <div class="file-row ${t.valid===false?"invalid":""}" role="row">
                                <div class="file-name" role="cell">
                                    <span>${t.file}</span>
                                    <span class="muted">${t.valid===false?t.error==="collection"?"Font collection: not supported":t.error==="too_large"?"Larger than 10 MB":"Not a font file":[t.family,t.subfamily].filter(Boolean).join(" ")||""}${t.size?` · ${ya(t.size)}`:""}${t.native===false?" · browsers only":""}</span>
                                </div>
                                <div class="file-used" role="cell">${a?`Font: ${a}`:t.valid===false?"":o`<span class="muted">Not part of any font</span>
                                    ${e?o`<ha-button appearance="plain" size="s" @click=${()=>this._autoAssign([t])}>Make a font</ha-button>`:k}`}</div>
                                ${e?o`<ha-button role="cell" appearance="plain" variant="danger" size="s" @click=${()=>this._deleteFile(t)}>Delete</ha-button>`:k}
                            </div>`})}
                    </div>`:o`<div class="empty-hint">No font files yet.</div>`}
                ${e?o`<div class="actions"><ha-button appearance="plain" @click=${()=>this._load()}>Rescan</ha-button></div>`:k}
            </lcards-form-section>
        `}_renderFontEditor(e,t){const a=this._fonts[e]??{aliases:[],faces:[]},s=a.faces??[],r=this._files.filter(d=>d.valid!==false).map(d=>({value:d.file,label:d.file})),i=new Set(s.map(d=>d.file)),n=this._files.filter(d=>d.valid!==false&&!i.has(d.file)).sort((d,p)=>+!!this._usedBy(d)-+!!this._usedBy(p)),c=w((d,p)=>this._change(e,{faces:s.map((u,g)=>g===d?{...u,...p}:u)}),"setFace"),l=a.metrics??{};return o`
            <div class="faces">
                ${s.map((d,p)=>o`
                    <div class="face-row">
                        <ha-selector class="face-file" .hass=${this.hass} .required=${false} .label=${"File"}
                            .selector=${{select:{mode:"dropdown",options:this._present(d.file)?r:[{value:d.file,label:`${d.file} (missing)`},...r]}}}
                            .value=${d.file} ?disabled=${!t}
                            @value-changed=${u=>u.detail.value&&c(p,{file:u.detail.value})}></ha-selector>
                        <ha-selector class="face-weight" .hass=${this.hass} .required=${false} .label=${"Weight"}
                            .selector=${{select:{mode:"dropdown",options:ba.map(u=>({value:String(u),label:`${u} ${_a[u]}`}))}}}
                            .value=${String(d.weight)} ?disabled=${!t}
                            @value-changed=${u=>u.detail.value&&c(p,{weight:Number(u.detail.value)})}></ha-selector>
                        <ha-selector class="face-style" .hass=${this.hass} .required=${false} .label=${"Style"}
                            .selector=${{select:{mode:"dropdown",options:[{value:"normal",label:"Normal"},{value:"italic",label:"Italic"}]}}}
                            .value=${d.style} ?disabled=${!t}
                            @value-changed=${u=>u.detail.value&&c(p,{style:u.detail.value})}></ha-selector>
                        ${t?o`<ha-button appearance="plain" size="s" @click=${()=>this._change(e,{faces:s.filter((u,g)=>g!==p)})}>Remove</ha-button>`:k}
                    </div>`)}
                ${t?o`
                    <div class="actions">
                        <ha-button appearance="plain" size="s" ?disabled=${!n.length}
                            title=${n.length?"":"Every font file in the folder is already in this font: upload another first"}
                            @click=${()=>this._change(e,{faces:wt(s,this._faceFor(n[0]))})}>
                            ${s.length?"Add a weight or style":"Use a file from the folder"}</ha-button>
                        <ha-button appearance="plain" size="s" @click=${()=>this._pickFiles(async d=>{var g;const p=await this._upload(d,{assign:false});let u=((g=this._fonts[e])==null?void 0:g.faces)??s;for(const b of p)u=wt(u,this._faceFor(b));p.length&&this._change(e,{faces:u})})}>Upload a file</ha-button>
                    </div>`:k}
            </div>
            <ha-selector .hass=${this.hass} .required=${false}
                .label=${"Also available as"}
                .helper=${"Other names for this font, separated by commas, so themes and other cards find it (like Tungsten for HA-LCARS)"}
                .selector=${{text:{}}}
                .value=${(a.aliases??[]).join(", ")}
                ?disabled=${!t}
                @value-changed=${d=>this._change(e,{aliases:String(d.detail.value??"").split(",").map(p=>p.trim()).filter(Boolean)},{later:true})}
            ></ha-selector>
            <lcards-form-section header="Size and spacing" icon="mdi:format-line-height"
                secondary=${Object.keys(l).length?"Adjusted":"The font's own"} ?outlined=${true}>
                <div class="metrics">
                    ${Object.entries(We).map(([d,[,p,u]])=>o`
                        <ha-selector .hass=${this.hass} .required=${false}
                            .label=${xt[d][0]}
                            .helper=${xt[d][1]}
                            .selector=${{number:{min:p,max:u,step:.5,mode:"box",unit_of_measurement:"%"}}}
                            .value=${l[d]??null}
                            ?disabled=${!t}
                            @value-changed=${g=>{const b={...l},m=g.detail.value;m==null||m===""?delete b[d]:b[d]=Number(m),this._change(e,{metrics:b},{later:true})}}></ha-selector>`)}
                </div>
                ${t&&Object.keys(l).length?o`<div class="actions"><ha-button appearance="plain" size="s" @click=${()=>this._change(e,{metrics:{}})}>Reset</ha-button></div>`:k}
            </lcards-form-section>

        `}};w(pe,"LCARdSFontsTab"),A(pe,"properties",{hass:{type:Object},_files:{type:Array,state:true},_fonts:{type:Object,state:true},_loaded:{type:Boolean,state:true},_error:{type:String,state:true},_uploads:{type:Array,state:true},_sample:{type:String,state:true},_handMade:{type:Array,state:true},_dragging:{type:Boolean,state:true}}),A(pe,"styles",[P,I`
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
    `]);let Je=pe;function Ue(f,e){var t,a;return((t=f[e])==null?void 0:t.name)||((a=N[e])==null?void 0:a.displayName)||e}w(Ue,"nameIn");function wa(f){const e=new Map;for(const t of f)e.set(`${t.weight} ${t.style}`,t);return[...e.values()]}w(wa,"dedupeFaces");customElements.get("lcards-fonts-tab")||customElements.define("lcards-fonts-tab",Je);const $a=100,xa=[{id:"devices",prefix:"_device_",label:"Devices",icon:"mdi:devices",description:"Per-device identity and overrides, one key per browser."},{id:"users",prefix:"_user_",label:"Users",icon:"mdi:account-multiple",description:"Per-user overrides."}];function Sa(f){const e={id:"settings",label:"Settings",icon:"mdi:database-cog",description:"LCARdS-wide data. Use with care: deleting keys may reset service configuration.",keys:[]},t=xa.map(a=>({...a,keys:[]}));for(const a of f)(t.find(r=>a.startsWith(r.prefix))??e).keys.push(a);return[e,...t].filter(a=>a.keys.length>0)}w(Sa,"groupStorageKeys");const ue=class ue2 extends H{constructor(){super(),this.hass=void 0,this._data={},this._loading=false,this._error=null,this._expandedKeys=new Set,this._editingKey=null,this._editDraft="",this._editError=null,this._savingKey=null,this._deletingKey=null,this._resetting=false,this._available=false,this._loaded=false,this._filter="",this._openGroups=new Set(["settings"])}connectedCallback(){super.connectedCallback(),this._load()}willUpdate(e){var t;super.willUpdate(e),e.has("hass")&&((t=this.hass)!=null&&t.connection)&&!this._loaded&&!this._loading&&this._load()}async _load(){var t,a,s;const e=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.integrationService;this._loading=true,this._error=null;try{e&&!e.isReady&&await e.onReady(),this._available=!!(e!=null&&e.available);const r=(s=this.hass)==null?void 0:s.connection;if(!this._available||!r)return;const i=await r.sendMessagePromise({type:"lcards/storage/get"}),n=i==null?void 0:i.value;this._data=n&&typeof n=="object"&&!Array.isArray(n)?n:{},this._loaded=true,h.debug("[StorageExplorer] Loaded",Object.keys(this._data).length,"keys")}catch(r){this._error=`Failed to load storage: ${(r==null?void 0:r.message)??r}`,h.error("[StorageExplorer] Load failed:",r)}finally{this._loading=false}}_beginEdit(e){this._editingKey=e,this._editDraft=JSON.stringify(this._data[e],null,2),this._editError=null,this.requestUpdate(),this.updateComplete.then(()=>{var t,a;(a=(t=this.shadowRoot)==null?void 0:t.querySelector(".edit-area"))==null||a.focus()})}_cancelEdit(){this._editingKey=null,this._editDraft="",this._editError=null,this.requestUpdate()}async _saveEdit(e){var s,r;let t;try{t=JSON.parse(this._editDraft)}catch(i){this._editError=`Invalid JSON: ${i.message}`,this.requestUpdate();return}const a=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.integrationService;if(a!=null&&a.available){this._savingKey=e,this._editError=null,this.requestUpdate();try{await a.writeStorage({[e]:t}),this._data={...this._data,[e]:t},this._editingKey=null,this._editDraft="",h.info(`[StorageExplorer] Saved key "${e}"`)}catch(i){this._editError=`Save failed: ${i.message??i}`,h.error("[StorageExplorer] Save failed:",i)}finally{this._savingKey=null,this.requestUpdate()}}}async _askDelete(e){await ee({title:"Delete storage key?",message:`Delete "${e}" from LCARdS storage? Services that use it go back to their defaults.`})&&await this._deleteKey(e)}async _deleteKey(e){var a,s;const t=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.integrationService;if(t!=null&&t.available){this._deletingKey=e;try{await t.deleteStorage(e);const r={...this._data};delete r[e],this._data=r,this._expandedKeys.delete(e),this._editingKey===e&&this._cancelEdit(),h.info(`[StorageExplorer] Deleted key "${e}"`)}catch(r){this._error=`Delete failed: ${r.message??r}`,h.error("[StorageExplorer] Delete failed:",r)}finally{this._deletingKey=null,this.requestUpdate()}}}async _askReset(){const e=Object.keys(this._data).length;await ee({title:"Reset all storage?",message:`This permanently wipes all ${e} stored key${e!==1?"s":""}.`,confirmText:"Reset all"})&&await this._resetAll()}async _askResetGroup(e,t){const a=e.keys.length,s=t?`the ${a} ${e.label} key${a!==1?"s":""} matching "${this._filter}"`:`all ${a} ${e.label} key${a!==1?"s":""}`;if(await ee({title:`Reset ${e.label}?`,message:`This permanently deletes ${s}. Other sections are kept.`+(e.id==="devices"?" Browsers register again on their next load, without their device overrides.":""),confirmText:"Delete"})){this._resetting=true;try{const i=await this.hass.connection.sendMessagePromise({type:"lcards/storage/delete_many",keys:e.keys}),n={...this._data};for(const c of e.keys)delete n[c],this._expandedKeys.delete(c);this._data=n,e.keys.includes(this._editingKey)&&this._cancelEdit(),h.info(`[StorageExplorer] Deleted ${(i==null?void 0:i.removed)??a} key(s) from ${e.label}`)}catch(i){this._error=`Reset failed: ${(i==null?void 0:i.message)??i}`,h.error("[StorageExplorer] Group reset failed:",i)}finally{this._resetting=false}}}async _resetAll(){var t,a,s,r;const e=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.integrationService;if(e!=null&&e.available){this._resetting=true;try{await e.resetStorage(),this._data={},this._expandedKeys=new Set,this._cancelEdit();const i=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.soundManager;i&&(i._overridesCache={},i._overridesLoaded=true,h.debug("[StorageExplorer] SoundManager cache cleared after reset")),h.info("[StorageExplorer] Reset all storage")}catch(i){this._error=`Reset failed: ${i.message??i}`,h.error("[StorageExplorer] Reset failed:",i)}finally{this._resetting=false,this.requestUpdate()}}}_formatPreview(e){const t=JSON.stringify(e);return t.length>80?t.slice(0,80)+"…":t}_typeLabel(e){return e===null?"null":Array.isArray(e)?`array[${e.length}]`:typeof e=="object"?`object{${Object.keys(e).length}}`:typeof e}render(){if(!this._available)return o`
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
      `;const e=Object.keys(this._data).sort(),t=this._filter.trim().toLowerCase(),a=t?e.filter(r=>r.toLowerCase().includes(t)):e,s=Sa(a);return o`
      <div class="studio-layout">
        <div class="toolbar">
          <ha-input-search
            appearance="outlined"
            placeholder="Search keys"
            .value=${this._filter}
            @input=${r=>{this._filter=r.target.value??""}}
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
          `:s.map(r=>this._renderGroup(r,!!t))}
        </div>
      </div>
    `}_renderGroup(e,t){var r;const a=t||this._openGroups.has(e.id),s=(r=this._showAll)!=null&&r.has(e.id)?1/0:$a;return o`
      <lcards-form-section
        header=${e.label}
        icon=${e.icon}
        secondary=${`${e.keys.length} key${e.keys.length!==1?"s":""}`}
        description=${e.description}
        ?expanded=${a}
        ?outlined=${true}
        @expanded-changed=${i=>{const n=new Set(this._openGroups);i.detail.expanded?n.add(e.id):n.delete(e.id),this._openGroups=n}}>
        <ha-button
          slot="header-icons"
          variant="danger"
          appearance="plain"
          size="s"
          ?disabled=${this._resetting}
          @click=${i=>{i.stopPropagation(),this._askResetGroup(e,t)}}>
          <ha-icon slot="start" icon="mdi:delete-sweep"></ha-icon>
          ${t?"Delete matches":"Reset section"}
        </ha-button>
        ${a?o`
          ${e.keys.slice(0,s).map(i=>this._renderKeyRow(i))}
          ${e.keys.length>s?o`
            <div class="more-row">
              <span class="hint">Showing ${s} of ${e.keys.length}. Search to narrow the list.</span>
              <ha-button appearance="plain" @click=${()=>{this._showAll=new Set([...this._showAll??[],e.id]),this.requestUpdate()}}>
                Show all
              </ha-button>
            </div>
          `:""}
        `:""}
      </lcards-form-section>
    `}_renderKeyRow(e){const t=this._data[e],a=this._expandedKeys.has(e),s=this._editingKey===e,r=this._deletingKey===e,i=this._savingKey===e;return o`
      <ha-expansion-panel
        class="key-panel ${r?"busy":""}"
        .header=${e}
        outlined
        ?expanded=${a||s}
        @expanded-changed=${n=>{n.stopPropagation();const c=new Set(this._expandedKeys);n.detail.expanded?c.add(e):c.delete(e),this._expandedKeys=c}}
      >
        <!-- ── TYPE CHIP + PREVIEW in header ── -->
        <div slot="description" class="panel-description">
          <ha-assist-chip
            .filled=${true}
            .label=${this._typeLabel(t)}
            class="type-chip"
          ></ha-assist-chip>
          ${!s&&!a?o`
            <span class="preview">${this._formatPreview(t)}</span>
          `:""}
        </div>

        <!-- ── ACTION BUTTONS in icons slot ── -->
        <div slot="icons" class="panel-icons" @click=${n=>n.stopPropagation()}>
          ${s?o`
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
              ?disabled=${r||i}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </ha-icon-button>
            <ha-icon-button
              .label=${"Delete"}
              class="danger-icon"
              @click=${n=>{n.stopPropagation(),this._askDelete(e)}}
              ?disabled=${r}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </ha-icon-button>
          `}
        </div>

        <!-- ── PANEL CONTENT ── -->
        <div class="panel-content">

          <!-- EDIT AREA -->
          ${s?o`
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
          ${!s&&a?o`
            <ha-code-editor
              mode="yaml"
              read-only
              linewrap
              .value=${JSON.stringify(t,null,2)}
            ></ha-code-editor>
          `:""}

        </div>
      </ha-expansion-panel>
    `}};w(ue,"LCARdSStorageExplorerTab"),A(ue,"properties",{hass:{type:Object},_data:{state:true},_loading:{state:true},_error:{state:true},_expandedKeys:{state:true},_editingKey:{state:true},_editDraft:{state:true},_editError:{state:true},_savingKey:{state:true},_deletingKey:{state:true},_resetting:{state:true},_available:{state:true},_loaded:{state:true},_filter:{state:true},_openGroups:{state:true}}),A(ue,"styles",[P,I`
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
  `]);let Xe=ue;customElements.get("lcards-storage-explorer-tab")||customElements.define("lcards-storage-explorer-tab",Xe);const Y=class Y2 extends H{constructor(){super(),this.hass=void 0,this._report=null,this._reportLoading=false,this._includeConfig=false,this._supportNotice="",this._noticeTimer=null}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._noticeTimer??void 0)}updated(e){e.has("hass")&&this.hass&&!this._report&&!this._reportLoading&&this._refreshSupport()}async _refreshSupport(){this._reportLoading=true;try{this._report=await Pt({hass:this.hass,includeConfig:this._includeConfig})}catch(e){h.error("[AboutTab] Failed to collect support info",e)}finally{this._reportLoading=false}}_flashNotice(e){this._supportNotice=e,clearTimeout(this._noticeTimer??void 0),this._noticeTimer=setTimeout(()=>{this._supportNotice=""},6e3)}async _copySupport(){if(!this._report)return;const e=await q(this._report.markdown);this._flashNotice(e?"Support info copied to the clipboard.":"Copy failed: select the text in the preview below and copy it manually.")}_openIssue(){if(!this._report)return;const{truncated:e,copied:t}=zt(this._report);t.then(a=>this._flashNotice(a?e?'GitHub opened with a summary: full support info is on your clipboard; paste it into "LCARdS support info".':"GitHub opened with your support info prefilled (also copied to the clipboard). Review it and describe the problem.":'GitHub opened: copy failed, so paste the preview text below into "LCARdS support info".'))}_toggleIncludeConfig(e){this._includeConfig=e.target.checked,this._refreshSupport()}_renderSupportSection(){var i,n,c,l;const e={ok:"mdi:check-circle",warn:"mdi:alert",error:"mdi:close-circle",info:"mdi:information-outline"},t=this._report,a=(t==null?void 0:t.checks)??[],s=a.filter(d=>d.status==="warn"||d.status==="error"),r=t==null?void 0:t.info;return o`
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
          ${s.length?o`
            <lcards-message type="${s.some(d=>d.status==="error")?"error":"warning"}">
              <strong>${s.length} issue${s.length===1?"":"s"} found</strong>. See the checks below for fixes.
            </lcards-message>
          `:""}

          <div class="support-versions">
            <span><b>LCARdS</b> ${((i=r==null?void 0:r.lcards)==null?void 0:i.version)??"-"}</span>
            <span><b>Integration</b> ${((n=r==null?void 0:r.lcards)==null?void 0:n.backendVersion)??"-"}</span>
            <span><b>Home Assistant</b> ${((c=r==null?void 0:r.ha)==null?void 0:c.version)??"-"}</span>
            <span><b>Frontend</b> ${((l=r==null?void 0:r.ha)==null?void 0:l.frontendVersion)??"-"}</span>
          </div>

          <ul class="support-checks">
            ${a.map(d=>o`
              <li class="check ${d.status}">
                <ha-icon icon="${e[d.status]??"mdi:circle-small"}"></ha-icon>
                <div class="check-body">
                  <span class="check-title">${d.title}</span>
                  ${d.detail?o`<span class="check-detail">${d.detail}</span>`:""}
                  ${d.fix?o`<span class="check-fix">Fix: ${d.fix}</span>`:""}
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
    `}static get _TAB_GUIDE(){return[{index:1,icon:"mdi:cog",label:"Helpers",desc:"Create and manage the Home Assistant input helpers LCARdS and HA-LCARS use to store dynamic configuration values"},{index:2,icon:"mdi:palette-swatch",label:"Theme Studio",desc:"LCARdS Alert Mode Lab (fully customize alert colour transforms), HA-LCARS Theme Lab, browsable LCARdS/Home Assistant CSS variable references"},{index:3,icon:"mdi:wifi-off",label:"Connectivity",desc:'Configure the connection-lost overlay: what is shown when Home Assistant loses its WebSocket connection, and the "connection restored" confirmation banner'},{index:4,icon:"mdi:volume-high",label:"Sounds",desc:"Select sound schemes and customize/preview sounds for alert modes and interactions types"},{index:5,icon:"mdi:format-font",label:"Fonts",desc:"See the included fonts, add your own font files, give the bring-your-own fonts their files, and set up Tungsten for the HA-LCARS theme"},{index:7,icon:"mdi:package-variant",label:"Pack Explorer",desc:"Browse the pre-built content packs that add cards styles, fonts, sounds, images and more"},{index:8,icon:"mdi:database-cog",label:"Storage",desc:"Advanced: Inspect and manage the raw key/value data LCARdS stores for persistent configuration (data that is not stored in Home Assistant helpers - use with caution)"}]}static get _RESOURCE_LINKS(){return[{icon:"mdi:book-open-variant",title:"Documentation",caption:"lcards.unimatrix01.ca",href:K(X.home)},{icon:"mdi:lifebuoy",title:"Getting Help",caption:"Troubleshooting & reporting problems",href:K(X.gettingHelp)},{icon:"mdi:forum-outline",title:"Discussions",caption:"Questions, config help & showcase",href:"https://github.com/snootched/LCARdS/discussions"},{icon:"mdi:github",title:"GitHub Repository",caption:"github.com/snootched/LCARdS",href:"https://github.com/snootched/LCARdS"},{icon:"mdi:tag-multiple-outline",title:"Releases",caption:"What's new in each version",href:"https://github.com/snootched/LCARdS/releases"},{icon:"mdi:source-branch",title:"HA-LCARS Theme",caption:"By Jesse Wisener and contributors",href:"https://github.com/th3jesta/ha-lcars"},{icon:"mdi:puzzle-outline",title:"UI eXtension (UIX)",caption:"By Darryn Capes-Davis; required by HA-LCARS (replaces card-mod)",href:"https://github.com/Lint-Free-Technology/uix"},{icon:"mdi:hand-heart-outline",title:"Credits & licenses",caption:"Libraries, fonts and third-party material",href:K(X.credits)}]}_navigateToTab(e){this.dispatchEvent(new CustomEvent("lcards-navigate-tab",{detail:{tab:e},bubbles:true,composed:true})),h.debug(`[AboutTab] Navigating to tab ${e}`)}render(){return o`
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
          ${Y2._TAB_GUIDE.map(e=>o`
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
          ${Y2._RESOURCE_LINKS.map(e=>o`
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
        · LCARS aesthetics inspired by Star Trek <a href=${K(X.credits)} target="_blank" rel="noopener">[disclaimer]</a>
      </div>

      </div>
    `}};w(Y,"LCARdSAboutTab"),A(Y,"properties",{hass:{type:Object},_report:{type:Object,state:true},_reportLoading:{type:Boolean,state:true},_includeConfig:{type:Boolean,state:true},_supportNotice:{type:String,state:true}}),A(Y,"styles",[P,I`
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
      font-weight: 600;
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
      font-weight: 700;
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
      font-weight: 600;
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
      font-weight: 600;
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
      font-weight: 500;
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
      font-weight: 500;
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
  `]);let Ze=Y;customElements.get("lcards-about-tab")||customElements.define("lcards-about-tab",Ze);const it=class it2 extends H{static get properties(){return{hass:{type:Object},_users:{type:Array,state:true},_devices:{type:Array,state:true},_userNameMap:{type:Object,state:true},_deviceName:{type:String,state:true},_editingName:{type:Boolean,state:true},_kioskName:{type:String,state:true},_confirmDeleteUserId:{type:String,state:true},_confirmDeleteDeviceId:{type:String,state:true},_renamingDeviceId:{type:String,state:true},_renameValue:{type:String,state:true},_loading:{type:Boolean,state:true},_error:{type:String,state:true}}}constructor(){super(),this.hass=void 0,this._users=[],this._devices=[],this._userNameMap={},this._deviceName="",this._editingName=false,this._kioskName=null,this._confirmDeleteUserId=null,this._confirmDeleteDeviceId=null,this._renamingDeviceId=null,this._renameValue="",this._loading=false,this._error=null}connectedCallback(){super.connectedCallback(),this._refresh()}updated(e){var t,a;if(super.updated(e),e.has("hass")&&this.hass&&!this._loading){const s=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.deviceIdentityManager;s&&!this._editingName&&(this._deviceName=s.displayName??"")}}async _refresh(){var t,a,s;this._loading=true,this._error=null;const e=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.deviceIdentityManager;e&&(this._deviceName=e.displayName??""),(s=e==null?void 0:e.kioskName)==null||s.call(e).then(r=>{this._kioskName=r}).catch(()=>{});try{this._isAdmin()&&await Promise.all([this._loadUsers(),this._loadDevices(),this._loadUserNames()])}catch(r){h.error("[UsersDevicesTab] Failed to load data:",r),this._error=`Failed to load data: ${r.message??r}`}finally{this._loading=false,this.requestUpdate()}}async _loadUsers(){var s;const e=(s=this.hass)==null?void 0:s.connection;if(!e)return;const t=await e.sendMessagePromise({type:"lcards/storage/users/list"}),a=(t==null?void 0:t.users)??{};this._users=Object.entries(a).map(([r,i])=>({id:r,data:i}))}async _loadDevices(){var s;const e=(s=this.hass)==null?void 0:s.connection;if(!e)return;const t=await e.sendMessagePromise({type:"lcards/storage/devices/list"}),a=(t==null?void 0:t.devices)??{};this._devices=Object.entries(a).map(([r,i])=>({id:r,data:i}))}async _loadUserNames(){var t;const e=(t=this.hass)==null?void 0:t.connection;if(!(!e||!this._isAdmin()))try{const a=await e.sendMessagePromise({type:"config/auth/list"}),s={};(Array.isArray(a)?a:[]).forEach(r=>{r!=null&&r.id&&(s[r.id]=r.name??r.username??r.id)}),this._userNameMap=s,h.debug("[UsersDevicesTab] Loaded user name map:",this._userNameMap)}catch(a){h.warn("[UsersDevicesTab] Could not fetch HA user names:",a)}}async _saveDeviceName(){var a,s;const e=(s=(a=window.lcards)==null?void 0:a.core)==null?void 0:s.deviceIdentityManager;if(!e)return;const t=this._deviceName.trim();if(t)try{await e.setDisplayName(t),this._editingName=false,h.info("[UsersDevicesTab] Device name updated:",t),this._isAdmin()&&await this._loadDevices()}catch(r){h.error("[UsersDevicesTab] Failed to save device name:",r),this._error=`Failed to save device name: ${r.message??r}`}}async _useKioskName(){this._kioskName&&(this._deviceName=this._kioskName,await this._saveDeviceName())}_cancelEditName(){var t,a;const e=(a=(t=window.lcards)==null?void 0:t.core)==null?void 0:a.deviceIdentityManager;this._deviceName=(e==null?void 0:e.displayName)??"",this._editingName=false}_startDeleteUser(e){this._confirmDeleteUserId=e,this._confirmDeleteDeviceId=null,this._renamingDeviceId=null}_cancelDeleteUser(){this._confirmDeleteUserId=null}async _executeDeleteUser(){var a;const e=this._confirmDeleteUserId;if(!e)return;const t=(a=this.hass)==null?void 0:a.connection;if(t)try{await t.sendMessagePromise({type:"lcards/storage/users/clear",user_id:e}),this._confirmDeleteUserId=null,await this._loadUsers(),h.info("[UsersDevicesTab] Cleared overrides for user:",e)}catch(s){h.error("[UsersDevicesTab] Failed to delete user data:",s),this._error=`Failed to delete user data: ${s.message??s}`,this._confirmDeleteUserId=null}}_startRenameDevice(e,t){this._renamingDeviceId=e,this._renameValue=t??"",this._confirmDeleteDeviceId=null}_cancelRenameDevice(){this._renamingDeviceId=null,this._renameValue=""}async _executeRenameDevice(){var s;const e=this._renamingDeviceId,t=this._renameValue.trim();if(!e||!t)return;const a=(s=this.hass)==null?void 0:s.connection;if(a)try{await a.sendMessagePromise({type:"lcards/storage/devices/set",device_id:e,data:{[dt]:t}}),this._renamingDeviceId=null,this._renameValue="",await this._loadDevices()}catch(r){h.error("[UsersDevicesTab] Failed to rename device:",r),this._error=`Failed to rename device: ${r.message??r}`,this._renamingDeviceId=null}}_startDeleteDevice(e){this._confirmDeleteDeviceId=e,this._confirmDeleteUserId=null,this._renamingDeviceId=null}_cancelDeleteDevice(){this._confirmDeleteDeviceId=null}async _executeDeleteDevice(){var a;const e=this._confirmDeleteDeviceId;if(!e)return;const t=(a=this.hass)==null?void 0:a.connection;if(t)try{await t.sendMessagePromise({type:"lcards/storage/devices/clear",device_id:e}),this._confirmDeleteDeviceId=null,await this._loadDevices(),h.info("[UsersDevicesTab] Removed device record:",e)}catch(s){h.error("[UsersDevicesTab] Failed to delete device data:",s),this._error=`Failed to delete device data: ${s.message??s}`,this._confirmDeleteDeviceId=null}}_isAdmin(){var e,t;return((t=(e=this.hass)==null?void 0:e.user)==null?void 0:t.is_admin)===true}_dim(){var e,t;return(t=(e=window.lcards)==null?void 0:e.core)==null?void 0:t.deviceIdentityManager}_formatDate(e){if(!e)return"-";try{return new Date(e).toLocaleString()}catch{return e}}_userName(e){var t;return((t=this._userNameMap)==null?void 0:t[e])??null}render(){return o`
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
    `}_renderCurrentSession(){var i,n,c,l;const e=this._dim(),t=(e==null?void 0:e.deviceId)??"-",a=this._formatDate(e==null?void 0:e.lastSeen),s=((n=(i=this.hass)==null?void 0:i.user)==null?void 0:n.name)??"Unknown",r=((l=(c=this.hass)==null?void 0:c.user)==null?void 0:l.id)??"-";return o`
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
            <span class="field-value">${s}</span>
          </div>
          <div class="field-row">
            <span class="field-label">
              <ha-icon icon="mdi:identifier"></ha-icon>
              User ID
            </span>
            <span class="field-value mono small muted">${r}</span>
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
                      @input=${d=>this._deviceName=d.target.value}
                      @keydown=${d=>{d.key==="Enter"&&this._saveDeviceName(),d.key==="Escape"&&this._cancelEditName()}}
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
            <span class="field-value mono small wrap">${(e==null?void 0:e.userAgent)??navigator.userAgent}</span>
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
                ${this._users.map(e=>{var s;const t=this._userName(e.id),a=this._confirmDeleteUserId===e.id;return o`
                    <tr class="${a?"confirming":""}">
                      <td>
                        <div class="user-cell">
                          ${t?o`<span class="user-display-name">${t}</span>`:o`<em class="muted">Unknown user</em>`}
                          <span class="mono small muted">${e.id}</span>
                        </div>
                      </td>
                      <td class="key-count">${((s=e.data)==null?void 0:s.key_count)??0}</td>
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
                ${this._devices.map(e=>{var r,i;const t=(r=e.data)==null?void 0:r[dt],a=this._renamingDeviceId===e.id,s=this._confirmDeleteDeviceId===e.id;return o`
                    <tr class="${a||s?"confirming":""}">
                      <td>
                        ${a?o`
                            <div class="inline-edit-row">
                              <input
                                class="inline-input"
                                .value=${this._renameValue}
                                @input=${n=>this._renameValue=n.target.value}
                                @keydown=${n=>{n.key==="Enter"&&this._executeRenameDevice(),n.key==="Escape"&&this._cancelRenameDevice()}}
                                placeholder="Device name…"
                              />
                              <ha-button @click=${this._executeRenameDevice}>Save</ha-button>
                              <ha-button appearance="plain" @click=${this._cancelRenameDevice}>Cancel</ha-button>
                            </div>
                          `:o`<span>${t??o`<em class="muted">Unnamed</em>`}</span>`}
                      </td>
                      <td class="mono small">${e.id}</td>
                      <td>${this._formatDate((i=e.data)==null?void 0:i[Ft])}</td>
                      <td class="actions-cell">
                        ${s?o`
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
    `}static get styles(){return[P,I`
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
        font-weight: 600;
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
        font-weight: 500;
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
    `]}};w(it,"LCARdsUsersDevicesTab");let et=it;customElements.get("lcards-users-devices-tab")||customElements.define("lcards-users-devices-tab",et);const Ca=[{value:"text",label:"Simple text"},{value:"card",label:"Custom card (YAML)"},{value:"borg",label:"Resistance is Futile"}],ka=[{value:"uppercase",label:"UPPERCASE"},{value:"capitalize",label:"Title Case"},{value:"none",label:"None"}],St={text:Le,color:Ee,font:Te,size:Ae,weight:ke,transform:Ce},Aa={text:Se,color:xe,font:$e,size:we,weight:ye,transform:_e},Z=class Z2 extends H{constructor(){super(),this.hass=void 0,this._scope="user",this._scopeInfo={scope:"user",userId:null,deviceId:null,isAdminTarget:false},this._scopeChosen=false,this._editConfig=null,this._contentYaml="",this._contentYamlError=null,this._reconnectedContentYaml="",this._reconnectedContentYamlError=null,this._loading=false,this._saving=false,this._error=null,this._testActive=false,this._scopedValues=null,this._scopedLoading=false,this._loadGeneration=0,this._isDirty=false,this._confirmClear=false,this._remoteUpdatePending=false,this._reloadSent=null,this._dirtyServiceKeys=new Set,this._boundHandleOverlayDismiss=()=>{this._testActive=false},this._boundHandleRemoteConfigChange=()=>this._handleRemoteConfigChange()}willUpdate(e){var t;if(e.has("hass")&&((t=this.hass)!=null&&t.user)&&!this._scopeChosen){this._scopeChosen=true;const a=Ut(this.hass);a!==this._scope&&(this._scope=a,this._scopeInfo={...this._scopeInfo,scope:a},this._scopedValues&&(this._editConfig=this._buildEffectiveConfig()))}}connectedCallback(){super.connectedCallback(),this._loadConfig(),document.addEventListener("lcards-connection-overlay-dismissed",this._boundHandleOverlayDismiss),document.addEventListener("lcards-connection-config-changed",this._boundHandleRemoteConfigChange)}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("lcards-connection-overlay-dismissed",this._boundHandleOverlayDismiss),document.removeEventListener("lcards-connection-config-changed",this._boundHandleRemoteConfigChange)}async _loadScopedValues(e=false,t=null){var i,n,c,l,d;const a=(n=(i=window.lcards)==null?void 0:i.core)==null?void 0:n.scopedSettingsService;if(!a||!e&&this._scopedLoading||!((d=(l=(c=window.lcards)==null?void 0:c.core)==null?void 0:l.integrationService)!=null&&d.available))return;this._scopedLoading=true;const s=++this._loadGeneration,r=t??this._scopeInfoOpts();h.debug("[ConnectivityTab] _loadScopedValues start",{gen:s,force:e,opts:r});try{const p=await Promise.all(Me.map(u=>a.readAllScopes(u,null,r)));if(s!==this._loadGeneration){h.debug("[ConnectivityTab] _loadScopedValues discarded (gen mismatch)",{gen:s,current:this._loadGeneration});return}this._scopedValues=Object.fromEntries(Me.map((u,g)=>[u,p[g]])),h.debug("[ConnectivityTab] _loadScopedValues complete",{gen:s,enabled:this._scopedValues[U]})}catch(p){h.warn("[ConnectivityTab] Failed to load scope data:",p),s===this._loadGeneration&&(this._scopedValues=null)}finally{s===this._loadGeneration&&(this._scopedLoading=false)}}_scopeInfoOpts(){return{...this._scopeInfo.userId?{targetUserId:this._scopeInfo.userId}:{},...this._scopeInfo.deviceId?{targetDeviceId:this._scopeInfo.deviceId}:{}}}_buildEffectiveConfig(){const e=this._scopedValues,t=this._defaultConfig(),a=this._scope,s=w((r,i)=>{var n,c;return((n=e==null?void 0:e[r])==null?void 0:n[a])??((c=e==null?void 0:e[r])==null?void 0:c.global)??i},"r");return{enabled:s(U,t.enabled),dismiss:s(oe,t.dismiss),position:s(Pe,t.position),width:s(Re,t.width),height:s(He,t.height),content:s(ge,t.content),layers:s(Ie,t.layers),disconnect_delay_ms:s(ie,t.disconnect_delay_ms),message:{mode:s(De,t.message.mode),text:s(Le,t.message.text),color:s(Ee,t.message.color),font:s(Te,t.message.font),size:s(Ae,t.message.size),weight:s(ke,t.message.weight),transform:s(Ce,t.message.transform),borgLayers:s(re,t.message.borgLayers)},reconnected:{enabled:s(j,t.reconnected.enabled),text:s(Se,t.reconnected.text),color:s(xe,t.reconnected.color),auto_dismiss_seconds:s(B,t.reconnected.auto_dismiss_seconds),font:s($e,t.reconnected.font),size:s(we,t.reconnected.size),weight:s(ye,t.reconnected.weight),transform:s(_e,t.reconnected.transform),content:s(se,t.reconnected.content)}}}_loadConfig(){return this._loadConfigPromise??(this._loadConfigPromise=this._doLoadConfig().finally(()=>{this._loadConfigPromise=null})),this._loadConfigPromise}async _doLoadConfig(){var e,t,a,s,r;this._loading=true,this._error=null;try{const i=(t=(e=window.lcards)==null?void 0:e.core)==null?void 0:t.integrationService;if(i&&!i.isReady&&await i.onReady(),!this.isConnected)return;if(!(i!=null&&i.available)){this._editConfig=this._defaultConfig();return}if(await this._loadScopedValues(true),!this._scopedValues&&this._scopedLoading)return;if(!this._scopedValues)throw new Error("scoped settings read failed");this._editConfig=this._buildEffectiveConfig(),this._isDirty=false;const n=this._editConfig;this._contentYaml=n.content?E.dump(n.content,{indent:2}):"",this._reconnectedContentYaml=(a=n.reconnected)!=null&&a.content?E.dump(n.reconnected.content,{indent:2}):"",await((r=(s=window.lcards)==null?void 0:s.connectionOverlay)==null?void 0:r.loadConfig())}catch(i){h.warn("[ConnectivityTab] Config load failed:",i),this._error="Could not load settings from server.",this._editConfig=this._defaultConfig(),this._contentYaml="",this._reconnectedContentYaml=""}finally{this._loading=false}}async _saveConfig(){var n,c,l,d,p,u,g;if(!this._editConfig)return;const e=this._scope,t=this._scopeInfoOpts(),a=((n=this._editConfig.message)==null?void 0:n.mode)??"text";let s=null,r=null;if(a==="card"){if((c=this._contentYaml)!=null&&c.trim())try{s=E.load(this._contentYaml),this._contentYamlError=null}catch(b){this._contentYamlError=`Invalid YAML: ${b.message}`;return}if((l=this._reconnectedContentYaml)!=null&&l.trim())try{r=E.load(this._reconnectedContentYaml),this._reconnectedContentYamlError=null}catch(b){this._reconnectedContentYamlError=`Invalid YAML: ${b.message}`;return}}const i=this._buildSparseConfig(this._editConfig,s,r);this._saving=true,this._error=null,h.debug("[ConnectivityTab] _saveConfig start",{savedScope:e,savedOpts:t,dirtyKeys:[...this._dirtyServiceKeys]});try{if(await((p=(d=window.lcards)==null?void 0:d.connectionOverlay)==null?void 0:p.saveConfig(i,e,t))===false){this._error=this._writeErrorText(e,"Could not save settings.");return}h.debug("[ConnectivityTab] _saveConfig write complete — force-reloading"),this._scopedValues=null,await this._loadScopedValues(true,t),h.debug("[ConnectivityTab] _saveConfig reload complete",{enabledSv:(u=this._scopedValues)==null?void 0:u[U],scope:this._scope}),this._editConfig=this._buildEffectiveConfig(),this._isDirty=false,this._dirtyServiceKeys=new Set;const m=this._editConfig;this._contentYaml=m.content?E.dump(m.content,{indent:2}):"",this._reconnectedContentYaml=(g=m.reconnected)!=null&&g.content?E.dump(m.reconnected.content,{indent:2}):""}catch(b){h.warn("[ConnectivityTab] Config save failed:",b),this._error="Could not save settings."}finally{this._saving=false}}_writeErrorText(e,t){return e==="global"&&!Ve(this.hass)?at:t}async _resetScope(){var a,s,r;const e=this._scope,t=this._scopeInfoOpts();this._saving=true,this._error=null,this._confirmClear=false;try{if(await((s=(a=window.lcards)==null?void 0:a.connectionOverlay)==null?void 0:s.clearConfig(e,t))===false){this._error=this._writeErrorText(e,"Could not reset settings.");return}this._scopedValues=null,await this._loadScopedValues(true,t),this._editConfig=this._buildEffectiveConfig(),this._isDirty=false,this._dirtyServiceKeys=new Set;const n=this._editConfig;this._contentYaml=n.content?E.dump(n.content,{indent:2}):"",this._reconnectedContentYaml=(r=n.reconnected)!=null&&r.content?E.dump(n.reconnected.content,{indent:2}):""}catch(i){h.warn("[ConnectivityTab] Config reset failed:",i),this._error="Could not reset settings."}finally{this._saving=false}}async _reloadAllDevices(){var t;const e=(t=this.hass)==null?void 0:t.connection;if(e){this._saving=true,this._error=null;try{await e.sendMessagePromise({type:"lcards/fire_event",action:"reload_connection_config"}),h.info("[ConnectivityTab] Broadcast reload sent to all connected devices"),this._reloadSent="config",setTimeout(()=>{this._reloadSent=null},2e3)}catch(a){h.warn("[ConnectivityTab] Failed to broadcast reload:",a),this._error="Could not broadcast reload: requires admin access."}finally{this._saving=false}}}async _reloadAllPages(){var t;const e=(t=this.hass)==null?void 0:t.connection;if(e){this._saving=true,this._error=null;try{await e.sendMessagePromise({type:"lcards/fire_event",action:"reload"}),h.info("[ConnectivityTab] Broadcast page reload sent to all devices"),this._reloadSent="pages",setTimeout(()=>{this._reloadSent=null},2e3)}catch(a){h.warn("[ConnectivityTab] Failed to broadcast page reload:",a),this._error="Could not broadcast page reload: requires admin."}finally{this._saving=false}}}_handleRemoteConfigChange(){if(this._isDirty)this._remoteUpdatePending=true;else{const e=this._scopeInfoOpts();this._loadScopedValues(false,e).then(()=>{this._editConfig=this._buildEffectiveConfig()}).catch(()=>{})}}_applyRemoteUpdate(){this._isDirty=false,this._dirtyServiceKeys=new Set,this._remoteUpdatePending=false;const e=this._scopeInfoOpts();this._loadScopedValues(true,e).then(()=>{this._editConfig=this._buildEffectiveConfig()}).catch(()=>{})}_discardChanges(){var t;this._isDirty=false,this._dirtyServiceKeys=new Set,this._editConfig=this._buildEffectiveConfig();const e=this._editConfig;this._contentYaml=e.content?E.dump(e.content,{indent:2}):"",this._reconnectedContentYaml=(t=e.reconnected)!=null&&t.content?E.dump(e.reconnected.content,{indent:2}):""}_requestClearScope(){this._confirmClear=true}_cancelClearScope(){this._confirmClear=false}async _clearScopedValue(e){var r,i,n,c,l;const t=(i=(r=window.lcards)==null?void 0:r.core)==null?void 0:i.scopedSettingsService;if(!t)return;const a=this._scope,s=this._scopeInfoOpts();this._saving=true;try{await t.clear(e,a,s),this._scopedValues=null,await this._loadScopedValues(true,s),this._editConfig=this._buildEffectiveConfig();const d=this._editConfig;this._contentYaml=d.content?E.dump(d.content,{indent:2}):"",this._reconnectedContentYaml=(n=d.reconnected)!=null&&n.content?E.dump(d.reconnected.content,{indent:2}):"",await((l=(c=window.lcards)==null?void 0:c.connectionOverlay)==null?void 0:l.loadConfig())}catch(d){h.warn("[ConnectivityTab] Failed to clear field override:",d)}finally{this._saving=false}}_defaultConfig(){return{enabled:false,dismiss:true,position:"center",width:"auto",height:"auto",disconnect_delay_ms:2500,message:{text:"Connection Lost",color:"var(--error-color)",mode:"text",font:"Antonio",size:42,weight:"400",transform:"uppercase",borgLayers:{canvas:{preset:"borg-assimilation",siteCount:8,tendrilsPerSite:5,tendrilLength:600,particleCount:2,color:"var(--lcars-martian)",glowColor:"var(--lcards-yellow)"},backdrop:{preset:"saturate",amount:"200%"},color:{preset:"color-tint",color:"rgba(0,60,0,0.25)"},paletteHue:110,fontSwap:true}},reconnected:{enabled:true,text:"Connection Established",color:"var(--primary-color)",auto_dismiss_seconds:3,font:"Antonio",size:42,weight:"400",transform:"uppercase",content:null},layers:{backdrop:null,color:{preset:"color-tint",color:"rgba(0,0,0,0.55)"},canvas:{preset:"static",opacity:.55}},content:null}}_parseYamlContent(){var e;if(!((e=this._contentYaml)!=null&&e.trim()))return null;try{return E.load(this._contentYaml)}catch{return null}}_parseReconnectedYamlContent(){var e;if(!((e=this._reconnectedContentYaml)!=null&&e.trim()))return null;try{return E.load(this._reconnectedContentYaml)}catch{return null}}_handleTestShow(){var r,i,n,c,l,d,p,u,g,b;const e=((i=(r=this._editConfig)==null?void 0:r.message)==null?void 0:i.mode)??"text";if(e==="borg"){const m=Bt((c=(n=this._editConfig)==null?void 0:n.message)==null?void 0:c.borgLayers);(p=(d=(l=window.lcards)==null?void 0:l.core)==null?void 0:d.borgAssimilationManager)==null||p.assimilate(m),this._testActive=true;return}const t=e==="card"?this._parseYamlContent():null,a=e==="card"?this._parseReconnectedYamlContent():null,s={...this._editConfig,content:t,reconnected:{...((u=this._editConfig)==null?void 0:u.reconnected)??{},content:a}};(b=(g=window.lcards)==null?void 0:g.connectionOverlay)==null||b.showWith(s),this._testActive=true}_handleTestHide(){var t,a,s,r,i,n,c;if((((a=(t=this._editConfig)==null?void 0:t.message)==null?void 0:a.mode)??"text")==="borg"){(i=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.borgAssimilationManager)==null||i.deassimilate(),this._testActive=false;return}(c=(n=window.lcards)==null?void 0:n.connectionOverlay)==null||c.hide(),this._testActive=false}_handleTestReconnect(){var r,i,n,c,l,d,p,u;const e=((i=(r=this._editConfig)==null?void 0:r.message)==null?void 0:i.mode)??"text";if(e==="borg"){(l=(c=(n=window.lcards)==null?void 0:n.core)==null?void 0:c.borgAssimilationManager)==null||l.deassimilate(),this._testActive=false;return}const t=e==="card"?this._parseYamlContent():null,a=e==="card"?this._parseReconnectedYamlContent():null,s={...this._editConfig,content:t,reconnected:{...((d=this._editConfig)==null?void 0:d.reconnected)??{},content:a}};(u=(p=window.lcards)==null?void 0:p.connectionOverlay)==null||u.simulateReconnect(s)}_set(e,t){const a=e.split("."),s=JSON.parse(JSON.stringify(this._editConfig??this._defaultConfig()));let r=s;for(let c=0;c<a.length-1;c++){const l=a[c];if(l==="__proto__"||l==="constructor"||l==="prototype")return;(r[l]==null||typeof r[l]!="object")&&(r[l]={}),r=r[l]}const i=a[a.length-1];if(i==="__proto__"||i==="constructor"||i==="prototype")return;r[i]=t,this._editConfig=s,this._isDirty=true;const n=e.startsWith("layers")?Ie:Z2._PATH_TO_KEY[e]??null;n&&this._dirtyServiceKeys.add(n)}_buildSparseConfig(e,t,a){var u,g;const s=this._dirtyServiceKeys,r=e,i={},n=[[U,"enabled"],[oe,"dismiss"],[Pe,"position"],[Re,"width"],[He,"height"],[ie,"disconnect_delay_ms"],[Ie,"layers"]];for(const[b,m]of n)s.has(b)&&(i[m]=r[m]);s.has(ge)&&(i.content=t);const l=[[De,"mode"],[Le,"text"],[Ee,"color"],[Te,"font"],[Ae,"size"],[ke,"weight"],[Ce,"transform"],[re,"borgLayers"]].filter(([b])=>s.has(b));if(l.length){i.message={};for(const[,b]of l)i.message[b]=(u=r.message)==null?void 0:u[b]}const p=[[j,"enabled"],[Se,"text"],[xe,"color"],[B,"auto_dismiss_seconds"],[$e,"font"],[we,"size"],[ye,"weight"],[_e,"transform"]].filter(([b])=>s.has(b));if(p.length||s.has(se)){i.reconnected={};for(const[,b]of p)i.reconnected[b]=(g=r.reconnected)==null?void 0:g[b];s.has(se)&&(i.reconnected.content=a)}return i}_resolvePath(e){return e.split(".").reduce((t,a)=>t==null?void 0:t[a],this._editConfig)}_getLayerPreset(e,t="layers"){var a,s;return((s=(a=this._resolvePath(t))==null?void 0:a[e])==null?void 0:s.preset)??"__none__"}_getLayerParam(e,t,a="layers"){var s,r;return((r=(s=this._resolvePath(a))==null?void 0:s[e])==null?void 0:r[t])??""}_setLayerPreset(e,t,a="layers"){var s;if(t==="__none__")this._set(`${a}.${e}`,null);else{const r=((s=this._resolvePath(a))==null?void 0:s[e])??{};this._set(`${a}.${e}`,r.preset===t?r:{preset:t})}}_setLayerParam(e,t,a,s="layers"){var i;const r=((i=this._resolvePath(s))==null?void 0:i[e])??{};this._set(`${s}.${e}`,{...r,[t]:a})}async _handleScopeChange(e){var r;const t=e.detail??{},a=t.scope??"user";if(this._scopeChosen=true,this._scope=a,this._scopeInfo={scope:a,userId:t.userId??null,deviceId:t.deviceId??null,isAdminTarget:t.isAdminTarget??false},this._isDirty=false,this._dirtyServiceKeys=new Set,this._confirmClear=false,this._scopedValues=null,await this._loadScopedValues(true),!this.isConnected||!this._scopedValues||this._isDirty)return;this._editConfig=this._buildEffectiveConfig();const s=this._editConfig;this._contentYaml=s.content?E.dump(s.content,{indent:2}):"",this._reconnectedContentYaml=(r=s.reconnected)!=null&&r.content?E.dump(s.reconnected.content,{indent:2}):""}render(){var u,g,b,m,_,v,y,$,C,T,te;if(this._loading||!this._editConfig&&!this._error)return o`<div class="loading">Loading settings…</div>`;const e=this._editConfig??this._defaultConfig(),t=((u=e.message)==null?void 0:u.mode)??"text",a=((g=e.reconnected)==null?void 0:g.enabled)??false,s=this._scopedValues,r=this._scope,i=((b=this._scopeInfo)==null?void 0:b.isAdminTarget)??false,n=w(x=>{var S;return(((S=s==null?void 0:s[x])==null?void 0:S[r])??null)!==null},"hasOverride"),c=w(x=>{var S;return r!=="global"&&(((S=s==null?void 0:s[x])==null?void 0:S.global)??null)!==null},"hasGlobal"),l=w(x=>!s||this._scopedLoading?k:n(x)?ce(r,i):c(x)?ce("global",i):k,"fieldBadge"),d=w(x=>n(x)?o`<ha-icon-button
              .label=${"Clear override"}
              style="--ha-icon-button-size:32px; --mdc-icon-size:18px;"
              @click=${()=>this._clearScopedValue(x)}
            ><ha-icon icon="mdi:close-circle-outline"></ha-icon></ha-icon-button>`:k,"fieldClearBtn"),p=Me.some(x=>n(x));return o`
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

            <!-- ── Feature overview ──────────────────────────────────── -->
            <lcards-message type="info">
              Shows a full-screen overlay when the browser loses its connection to Home Assistant (useful for kiosks).
              Preview it with <em>Simulate Disconnect</em> at the bottom.
            </lcards-message>

            <!-- ── Scope selector ────────────────────────────────────── -->
            <lcards-scope-selector
              .hass=${this.hass}
              showGlobal
              ?disabled=${this._saving||this._loading}
              @scope-changed=${this._handleScopeChange}>
            </lcards-scope-selector>

            ${this._isDirty?o`
              <lcards-message type="warning">
                <strong>Unsaved changes</strong>: your edits won't take effect until you click <em>Save</em> below.
              </lcards-message>
            `:""}

            <!-- ── General ────────────────────────────────────────────── -->
            <lcards-form-section
              header="General"
              icon="mdi:wifi-off"
              ?expanded=${true}
              ?outlined=${true}>
              <div class="control-row">
                <ha-selector
                  .hass=${this.hass}
                  .label=${"Enable connection overlay"}
                  .helper=${"Show full-screen overlay when Home Assistant connection is lost"}
                  .selector=${{boolean:{}}}
                  .value=${e.enabled}
                  @value-changed=${x=>this._set("enabled",x.detail.value)}>
                </ha-selector>
                ${l(U)}
                ${d(U)}
              </div>
              <div class="control-row">
                <ha-selector
                  .hass=${this.hass}
                  .label=${"Allow user to dismiss"}
                  .helper=${"User can click the overlay backdrop to dismiss it"}
                  .selector=${{boolean:{}}}
                  .value=${e.dismiss}
                  @value-changed=${x=>this._set("dismiss",x.detail.value)}>
                </ha-selector>
                ${l(oe)}
                ${d(oe)}
              </div>
              <div class="control-row">
                <ha-selector
                  .hass=${this.hass}
                  .label=${"Disconnect tolerance (ms)"}
                  .helper=${"Delay before showing the overlay after a disconnect. Use 2000–5000 on mobile or unstable connections to avoid spurious triggers."}
                  .selector=${{number:{min:0,max:3e4,step:500,mode:"box",unit_of_measurement:"ms"}}}
                  .value=${e.disconnect_delay_ms??2500}
                  @value-changed=${x=>this._set("disconnect_delay_ms",x.detail.value)}>
                </ha-selector>
                ${l(ie)}
                ${d(ie)}
              </div>
            </lcards-form-section>

            <!-- ── Screen Overlay ────────────────────────────────────────────── -->
            <lcards-form-section
              header="Screen Overlay"
              icon="mdi:message-text-outline"
              ?expanded=${false}
              ?outlined=${true}>

              <!-- Mode selector -->
              <div class="control-row">
                <ha-selector
                  .hass=${this.hass}
                  .label=${"Display style"}
                  .helper=${"Simple text with basic styling controls; Custom card renders any Home Assistant card YAML"}
                  .selector=${{select:{mode:"dropdown",options:Ca}}}
                  .value=${t}
                  @value-changed=${x=>this._set("message.mode",x.detail.value)}>
                </ha-selector>
              </div>

              ${t==="borg"?o`

                <lcards-message type="info">
                  On disconnect the Borg assimilation sequence runs instead of the overlay, and reverses on reconnect.
                  Messages and custom cards aren't used.
                </lcards-message>

                ${this._renderSlotPanel("canvas","Canvas Effect","mdi:monitor-shimmer","message.borgLayers",{lockPreset:true})}
                ${this._renderSlotPanel("backdrop","Backdrop Filter","mdi:image-filter-center-focus","message.borgLayers")}
                ${this._renderSlotPanel("color","Colour Tint","mdi:palette","message.borgLayers")}

                <lcards-form-section
                  header="Palette Hue"
                  icon="mdi:palette-swatch"
                  description="The UI colour palette is shifted toward this hue when assimilation is active. Default is 110° (Borg yellow-green)."
                  ?expanded=${true}
                  ?outlined=${true}>
                  <ha-selector
                    .hass=${this.hass}
                    .label=${"Palette hue (degrees)"}
                    .helper=${"0° = red · 60° = yellow · 110° = Borg green (default) · 180° = cyan · 240° = blue · 300° = magenta"}
                    .selector=${{number:{min:0,max:359,step:1,mode:"slider"}}}
                    .value=${((v=(_=(m=this._editConfig)==null?void 0:m.message)==null?void 0:_.borgLayers)==null?void 0:v.paletteHue)??110}
                    @value-changed=${x=>{this._set("message.borgLayers.paletteHue",x.detail.value)}}>
                  </ha-selector>
                </lcards-form-section>

                <lcards-form-section
                  header="Font Swap"
                  icon="mdi:format-font"
                  description="Replace the dashboard font with the Borg typeface during assimilation."
                  ?expanded=${true}
                  ?outlined=${true}>
                  <ha-selector
                    .hass=${this.hass}
                    .label=${"Enable Borg font replacement"}
                    .helper=${"When disabled, all other assimilation effects still run; only the font stays unchanged"}
                    .selector=${{boolean:{}}}
                    .value=${((C=($=(y=this._editConfig)==null?void 0:y.message)==null?void 0:$.borgLayers)==null?void 0:C.fontSwap)??true}
                    @value-changed=${x=>{this._set("message.borgLayers.fontSwap",x.detail.value)}}>
                  </ha-selector>
                </lcards-form-section>

              `:t==="text"?o`

                <!-- Text mode: Connection Lost subsection -->
                <lcards-form-section
                  header="Connection Lost"
                  icon="mdi:wifi-off"
                  description="Text and style shown when the connection is lost."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._renderTextStyleControls(St,e.message,"#93e1ff",l,d)}
                </lcards-form-section>

                <!-- Text mode: Connection Restored subsection -->
                <lcards-form-section
                  header="Connection Restored"
                  icon="mdi:wifi-check"
                  description="Optional brief confirmation when the connection returns."
                  ?expanded=${a}
                  ?outlined=${true}>
                  <div class="control-row">
                    <ha-selector
                      .hass=${this.hass}
                      .label=${"Show reconnect message"}
                      .selector=${{boolean:{}}}
                      .value=${a}
                      @value-changed=${x=>this._set("reconnected.enabled",x.detail.value)}>
                    </ha-selector>
                    ${l(j)}
                    ${d(j)}
                  </div>
                  <div class="${a?"":"dimmed"}">
                    ${this._renderTextStyleControls(Aa,e.reconnected,"#4caf50",l,d)}
                    <div class="control-row">
                      <ha-selector
                        .hass=${this.hass}
                        .label=${"Auto-dismiss after (seconds)"}
                        .helper=${"Overlay clears automatically after this many seconds"}
                        .selector=${{number:{min:1,max:30,step:1,mode:"box"}}}
                        .value=${((T=e.reconnected)==null?void 0:T.auto_dismiss_seconds)??3}
                        @value-changed=${x=>this._set("reconnected.auto_dismiss_seconds",x.detail.value)}>
                      </ha-selector>
                      ${l(B)}
                      ${d(B)}
                    </div>
                  </div>
                </lcards-form-section>

              `:o`

                <!-- Card mode: Connection Lost Card subsection -->
                <lcards-form-section
                  header="Connection Lost Card"
                  icon="mdi:wifi-off"
                  description="Any Home Assistant card shown when disconnected. Replaces the text message."
                  ?expanded=${true}
                  ?outlined=${true}>
                  ${this._contentYamlError?o`
                    <div class="banner warning" style="margin-bottom:8px">
                      <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                      ${this._contentYamlError}
                    </div>
                  `:""}
                  <ha-code-editor
                    .hass=${this.hass}
                    .value=${this._contentYaml}
                    mode="yaml"
                    @value-changed=${x=>{this._contentYaml=x.detail.value,this._contentYamlError=null,this._isDirty=true,this._dirtyServiceKeys.add(ge)}}>
                  </ha-code-editor>
                  <div class="control-row" style="margin-top:12px">
                    <lcards-position-picker
                      .value=${e.position??"center"}
                      .label=${"Position"}
                      .helper=${"Where to anchor the card within the overlay"}
                      @value-changed=${x=>this._set("position",x.detail.value)}>
                    </lcards-position-picker>
                  </div>
                  <lcards-message type="info">
                    Layout cards (grids, stacks) may need a size here: CSS units such as 400px, 30vw or auto.
                  </lcards-message>
                  <div class="control-row">
                    <ha-selector
                      .hass=${this.hass}
                      .label=${"Width"}
                      .helper=${"CSS width: e.g. 400px, 40vw, auto"}
                      .selector=${{text:{}}}
                      .value=${e.width??"auto"}
                      @value-changed=${x=>this._set("width",x.detail.value)}>
                    </ha-selector>
                  </div>
                  <div class="control-row">
                    <ha-selector
                      .hass=${this.hass}
                      .label=${"Height"}
                      .helper=${"CSS height: e.g. 300px, 30vh, auto"}
                      .selector=${{text:{}}}
                      .value=${e.height??"auto"}
                      @value-changed=${x=>this._set("height",x.detail.value)}>
                    </ha-selector>
                  </div>
                </lcards-form-section>

                <!-- Card mode: Connection Restored Card subsection -->
                <lcards-form-section
                  header="Connection Restored Card"
                  icon="mdi:wifi-check"
                  description="Optional card shown briefly when the connection returns. Leave empty to fall back to a text message."
                  ?expanded=${a}
                  ?outlined=${true}>
                  <div class="control-row">
                    <ha-selector
                      .hass=${this.hass}
                      .label=${"Show reconnect message"}
                      .selector=${{boolean:{}}}
                      .value=${a}
                      @value-changed=${x=>this._set("reconnected.enabled",x.detail.value)}>
                    </ha-selector>
                    ${l(j)}
                    ${d(j)}
                  </div>
                  <div class="${a?"":"dimmed"}">
                    ${this._reconnectedContentYamlError?o`
                      <div class="banner warning" style="margin-bottom:8px">
                        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
                        ${this._reconnectedContentYamlError}
                      </div>
                    `:""}
                    <ha-code-editor
                      .hass=${this.hass}
                      .value=${this._reconnectedContentYaml}
                      mode="yaml"
                      @value-changed=${x=>{this._reconnectedContentYaml=x.detail.value,this._reconnectedContentYamlError=null,this._isDirty=true,this._dirtyServiceKeys.add(se)}}>
                    </ha-code-editor>
                    <div class="control-row" style="margin-top:12px">
                      <ha-selector
                        .hass=${this.hass}
                        .label=${"Auto-dismiss after (seconds)"}
                        .helper=${"Overlay clears automatically after this many seconds"}
                        .selector=${{number:{min:1,max:30,step:1,mode:"box"}}}
                        .value=${((te=e.reconnected)==null?void 0:te.auto_dismiss_seconds)??3}
                        @value-changed=${x=>this._set("reconnected.auto_dismiss_seconds",x.detail.value)}>
                      </ha-selector>
                      ${l(B)}
                      ${d(B)}
                    </div>
                  </div>
                </lcards-form-section>

              `}

            </lcards-form-section>

            <!-- ── Effect Layers ──────────────────────────────────────── -->
            ${t!=="borg"?o`
            <lcards-form-section
              header="Effect Layers"
              icon="mdi:layers-triple"
              description="Configure each effect layer independently. Leave a slot set to None to disable it."
              ?expanded=${false}
              ?outlined=${true}>
              <lcards-message type="info">
                <strong>Screen Effect Layers</strong>
                <p style="margin:8px 0 0 0; font-size: var(--ha-font-size-s); line-height:1.4;">
                  Configure the full-screen effect composition applied during disconnection.
                  Presets and parameters are loaded from the registered SEM catalog.
                </p>
              </lcards-message>
              ${this._renderSlotPanel("canvas","Canvas Effect","mdi:image-multiple")}
              ${this._renderSlotPanel("color","Colour Overlay","mdi:palette")}
              ${this._renderSlotPanel("backdrop","Backdrop Filter","mdi:blur")}
            </lcards-form-section>
            `:""}

            <!-- ── Test Controls ──────────────────────────────────────── -->
            <lcards-form-section
              header="Test Controls"
              icon="mdi:flask-outline"
              description="Trigger the overlay live to preview your current panel settings. No save required."
              ?expanded=${true}
              ?outlined=${true}>
              <div class="control-row">
                <ha-button
                  ?disabled=${this._testActive}
                  @click=${this._handleTestShow}>
                  <ha-icon slot="icon" icon="mdi:wifi-off"></ha-icon>
                  Simulate Disconnect
                </ha-button>
                <ha-button
                  @click=${this._handleTestReconnect}>
                  <ha-icon slot="icon" icon="mdi:wifi"></ha-icon>
                  Simulate Reconnect
                </ha-button>
                <ha-button
                  @click=${this._handleTestHide}>
                  <ha-icon slot="icon" icon="mdi:close-circle-outline"></ha-icon>
                  Clear Test
                </ha-button>
              </div>
            </lcards-form-section>

            <!-- ── Actions ────────────────────────────────────────────── -->
            ${this._confirmClear?o`
              <div class="banner warning">
                <ha-icon icon="mdi:alert"></ha-icon>
                <span>This will remove <strong>all ${this._scopeInfo.scope}-scoped overrides</strong> for the connection overlay: fields will fall back to lower scopes. Are you sure?</span>
                <div class="confirm-actions">
                  <ha-button variant="danger" ?disabled=${this._saving} @click=${this._resetScope}>
                    ${this._saving?"Resetting…":"Yes, reset all"}
                  </ha-button>
                  <ha-button appearance="plain" ?disabled=${this._saving} @click=${this._cancelClearScope}>Cancel</ha-button>
                </div>
              </div>
            `:""}
            <div class="action-row">
              <ha-button
                variant="danger"
                ?disabled=${this._saving||!p||this._confirmClear}
                title="Remove all stored overrides at this scope; fields fall back to lower scopes"
                @click=${this._requestClearScope}>
                <ha-icon slot="icon" icon="mdi:delete-sweep-outline"></ha-icon>
                Reset ${this._scopeInfo.scope}
              </ha-button>
              <ha-button
                ?disabled=${this._saving||!this._isDirty}
                title="Discard unsaved changes and revert to stored values"
                @click=${this._discardChanges}>
                <ha-icon slot="icon" icon="mdi:undo"></ha-icon>
                Discard changes
              </ha-button>
              <ha-button
                ?disabled=${this._saving||!this._isDirty}
                @click=${this._saveConfig}>
                ${this._saving?"Saving…":`Save (${this._scopeInfo.scope})`}
              </ha-button>
              <ha-button
                ?disabled=${this._saving||this._reloadSent==="config"}
                title="Push current stored config to all connected browsers"
                @click=${this._reloadAllDevices}>
                <ha-icon slot="icon" icon=${this._reloadSent==="config"?"mdi:check":"mdi:refresh-auto"}></ha-icon>
                ${this._reloadSent==="config"?"Sent!":"Push Live Config"}
              </ha-button>
              <ha-button
                variant="warning"
                ?disabled=${this._saving||this._reloadSent==="pages"}
                title="Force a full page reload on all connected browsers (disruptive)"
                @click=${this._reloadAllPages}>
                <ha-icon slot="icon" icon=${this._reloadSent==="pages"?"mdi:check":"mdi:reload-alert"}></ha-icon>
                ${this._reloadSent==="pages"?"Sent!":"Reload All Clients"}
              </ha-button>
            </div>

          </div></div>
        `}_getSlotPresets(e){var t,a;return(((a=(t=window.lcards)==null?void 0:t.screenEffect)==null?void 0:a.catalog())??[]).filter(s=>s.slot===e)}_renderSlotPanel(e,t,a,s="layers",{lockPreset:r=false}={}){var d;const i=this._getSlotPresets(e),n=this._getLayerPreset(e,s),c=i.find(p=>p.name===n),l=[{value:"__none__",label:"None (disabled)"},...i.map(p=>({value:p.name,label:p.label??p.name}))];return o`
          <lcards-form-section
            header=${t}
            icon=${a}
            ?expanded=${!!n&&n!=="__none__"}
            ?outlined=${true}>
            ${r?o`
              <lcards-message type="info">
                Configure settings for the <strong>${n}</strong> screen effect.  Lower settings may be required for some devices.
              </lcards-message>
            `:o`
              ${Jt(n,o`
                <ha-selector
                  .hass=${this.hass}
                  .label=${"Effect Preset"}
                  .selector=${{select:{mode:"dropdown",options:l}}}
                  .value=${n}
                  @value-changed=${p=>this._setLayerPreset(e,p.detail.value,s)}>
                </ha-selector>
              `)}
            `}

            ${(d=c==null?void 0:c.params_schema)!=null&&d.length?o`
              ${c.params_schema.map(p=>{var u;return this._renderParamField({spec:p,value:this._getLayerParam(e,p.key,s),fallback:((u=c.defaults)==null?void 0:u[p.key])??p.placeholder,onChange:w(g=>this._setLayerParam(e,p.key,g,s),"onChange")})})}
            `:""}

          </lcards-form-section>
        `}_renderParamField({spec:e,value:t,fallback:a,onChange:s}){if(e.type==="number"){const i=typeof t=="number"?t:typeof a=="number"?a:e.min??0;return o`
              <ha-selector
                .hass=${this.hass}
                .label=${e.label}
                .helper=${e.helper??""}
                .selector=${{number:{min:e.min??0,max:e.max??1,step:e.step??.1,mode:"slider"}}}
                .value=${i}
                @value-changed=${n=>s(n.detail.value)}>
              </ha-selector>
            `}if(e.type==="boolean")return o`
            <ha-selector
                .hass=${this.hass}
                .label=${e.label}
                .helper=${e.helper??""}
                .selector=${{boolean:{}}}
                .value=${typeof t=="boolean"?t:a!==false}
                @value-changed=${i=>s(i.detail.value)}>
            </ha-selector>
            `;if(e.type==="select")return o`
            <ha-selector
                .hass=${this.hass}
                .label=${e.label}
                .helper=${e.helper??""}
                .selector=${{select:{mode:"dropdown",options:e.options??[]}}}
                .value=${t??a??""}
                @value-changed=${i=>s(i.detail.value||void 0)}>
            </ha-selector>
            `;const r=t!=null&&t!==void 0?String(t):a!=null&&a!==void 0?String(a):"";return e.type==="color-text"?o`
              <div class="color-field">
                <div class="field-label">${e.label}</div>
                <lcards-color-picker
                  .hass=${this.hass}
                  .value=${r}
                  .showPreview=${true}
                  @value-changed=${i=>s(i.detail.value||void 0)}>
                </lcards-color-picker>
                ${e.helper?o`
                  <div style="font-size: var(--ha-font-size-s);color:var(--secondary-text-color);margin-top:2px;">
                    ${e.helper}
                  </div>`:""}
              </div>
            `:o`
          <ha-selector
            .hass=${this.hass}
            .label=${e.label}
            .helper=${e.helper??(e.placeholder?`e.g. ${e.placeholder}`:"")}
            .selector=${{text:{}}}
            .value=${r}
            @value-changed=${i=>s(i.detail.value||void 0)}>
          </ha-selector>
        `}_renderTextStyleControls(e,t,a="#93e1ff",s,r){const i=e===St?"message":"reconnected";return o`
          <div class="control-row">
            <ha-selector
              .hass=${this.hass}
              .label=${"Message text"}
              .selector=${{text:{}}}
              .value=${(t==null?void 0:t.text)??""}
              @value-changed=${n=>this._set(`${i}.text`,n.detail.value)}>
            </ha-selector>
            ${s(e.text)}
            ${r(e.text)}
          </div>
          <div class="color-field">
            <div class="field-label-row">
              <div class="field-label">Text colour</div>
              ${s(e.color)}
              ${r(e.color)}
            </div>
            <lcards-color-picker
              .hass=${this.hass}
              .value=${(t==null?void 0:t.color)??a}
              .showPreview=${true}
              @value-changed=${n=>this._set(`${i}.color`,n.detail.value)}>
            </lcards-color-picker>
          </div>
          <div class="font-field">
            <lcards-font-selector
              .hass=${this.hass}
              label="Font"
              .value=${(t==null?void 0:t.font)??"Antonio"}
              .showPreview=${true}
              @value-changed=${n=>this._set(`${i}.font`,n.detail.value)}>
            </lcards-font-selector>
            <div class="field-badge-row">
              ${s(e.font)}
              ${r(e.font)}
            </div>
          </div>
          <div class="typo-row">
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .label=${"Size"}
                .selector=${{number:{min:1,max:200,step:1,mode:"box",unit_of_measurement:"px"}}}
                .value=${(t==null?void 0:t.size)??26}
                @value-changed=${n=>this._set(`${i}.size`,n.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${s(e.size)}
                ${r(e.size)}
              </div>
            </div>
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .label=${"Weight"}
                .helper=${"e.g. 400, 700, bold, lighter"}
                .selector=${{text:{}}}
                .value=${(t==null?void 0:t.weight)??"400"}
                @value-changed=${n=>this._set(`${i}.weight`,n.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${s(e.weight)}
                ${r(e.weight)}
              </div>
            </div>
            <div class="typo-cell">
              <ha-selector
                .hass=${this.hass}
                .label=${"Transform"}
                .selector=${{select:{mode:"dropdown",options:ka}}}
                .value=${(t==null?void 0:t.transform)??"uppercase"}
                @value-changed=${n=>this._set(`${i}.transform`,n.detail.value)}>
              </ha-selector>
              <div class="field-badge-row">
                ${s(e.transform)}
                ${r(e.transform)}
              </div>
            </div>
          </div>
        `}static get styles(){return[P,I`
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

            .action-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                padding: 8px 0;
            }

            .confirm-actions {
                display: flex;
                gap: 8px;
                margin-left: auto;
                flex-shrink: 0;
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
                font-weight: 500;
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
        `]}};w(Z,"LCARdSConnectivityTab"),A(Z,"properties",{hass:{type:Object},_scope:{type:String,state:true},_scopeInfo:{type:Object,state:true},_editConfig:{type:Object,state:true},_contentYaml:{type:String,state:true},_contentYamlError:{type:String,state:true},_loading:{type:Boolean,state:true},_saving:{type:Boolean,state:true},_error:{type:String,state:true},_testActive:{type:Boolean,state:true},_reconnectedContentYaml:{type:String,state:true},_reconnectedContentYamlError:{type:String,state:true},_scopedValues:{type:Object,state:true},_scopedLoading:{type:Boolean,state:true},_isDirty:{type:Boolean,state:true},_confirmClear:{type:Boolean,state:true},_remoteUpdatePending:{type:Boolean,state:true},_reloadSent:{type:String,state:true}}),A(Z,"_PATH_TO_KEY",{enabled:U,dismiss:oe,position:Pe,width:Re,height:He,disconnect_delay_ms:ie,content:ge,"message.mode":De,"message.text":Le,"message.color":Ee,"message.font":Te,"message.size":Ae,"message.weight":ke,"message.transform":Ce,"message.borgLayers":re,"message.borgLayers.paletteHue":re,"message.borgLayers.fontSwap":re,"reconnected.enabled":j,"reconnected.text":Se,"reconnected.color":xe,"reconnected.auto_dismiss_seconds":B,"reconnected.font":$e,"reconnected.size":we,"reconnected.weight":ye,"reconnected.transform":_e,"reconnected.content":se});let tt=Z;customElements.get("lcards-connectivity-tab")||customElements.define("lcards-connectivity-tab",tt);const Ta={alert_system:"mdi:alert-octagon-outline",ha_lcars_theme:"mdi:palette-outline",sound:"mdi:volume-high"},G=class G2 extends H{constructor(){super(),this.hass=void 0,this._selectedTab=G2.TAB_NAMES[new URLSearchParams(window.location.search).get("tab")??""]??0,this._helpers=[],this._missingHelpers=[],this._createInProgress=false,this._filterText="",this._initialLoadDone=false,this._selectedCategory="all",this._expandedCategories=new Set,this._helperSubscriptions=[]}willUpdate(e){var t,a,s;super.willUpdate(e),e.has("hass")&&this.hass&&((t=window.lcards)!=null&&t.core&&(h.debug("[ConfigPanel] Propagating hass to Core via initialize()"),window.lcards.core.initialize(this.hass).catch(r=>{h.warn("[ConfigPanel] Core initialize error:",r)})),(s=(a=window.lcards)==null?void 0:a.core)!=null&&s.helperManager&&(h.debug("[ConfigPanel] Propagating hass to HelperManager"),window.lcards.core.helperManager.updateHass(this.hass),this._initialLoadDone||(this._initialLoadDone=true,setTimeout(()=>this._loadHelperStatus(),100))))}connectedCallback(){var t,a,s,r;super.connectedCallback(),this._visibilityHandler=()=>{document.visibilityState==="visible"&&this.requestUpdate()},document.addEventListener("visibilitychange",this._visibilityHandler),(a=(t=window.lcards)==null?void 0:t.core)!=null&&a.helperManager||(h.warn("[ConfigPanel] LCARdS core not yet loaded"),setTimeout(()=>{var i,n;(n=(i=window.lcards)==null?void 0:i.core)!=null&&n.helperManager||this._showWarning("LCARdS core did not initialize. Hard-refresh the browser (Ctrl+Shift+R). If this persists, check Settings → Integrations → LCARdS.")},2e3)),this._loadHelperStatus(),this._subscribeToHelperChanges();const e=(r=(s=window.lcards)==null?void 0:s.core)==null?void 0:r.integrationService;e&&(e.isReady?e.refreshOptions():e.onReady()).then(()=>this.requestUpdate()),h.debug("[ConfigPanel] Panel connected")}disconnectedCallback(){super.disconnectedCallback(),this._visibilityHandler&&(document.removeEventListener("visibilitychange",this._visibilityHandler),this._visibilityHandler=null),this._helperSubscriptions.forEach(e=>e()),this._helperSubscriptions=[],h.debug("[ConfigPanel] Panel disconnected, cleaned up subscriptions")}_subscribeToHelperChanges(){var t,a;if(!((a=(t=window.lcards)==null?void 0:t.core)!=null&&a.helperManager))return;const e=window.lcards.core.helperManager;this._helpers.forEach(s=>{const r=e.subscribeToHelper(s.key,i=>{const n=this._helpers.findIndex(c=>c.key===s.key);n>=0&&(this._helpers[n]={...this._helpers[n],currentValue:i},this.requestUpdate())});this._helperSubscriptions.push(r)}),h.debug(`[ConfigPanel] Subscribed to ${this._helperSubscriptions.length} helper state changes`)}async _loadHelperStatus(){var t,a;if(!this.hass||!((a=(t=window.lcards)==null?void 0:t.core)!=null&&a.helperManager)){h.warn("[ConfigPanel] HASS or HelperManager not available");return}const e=window.lcards.core.helperManager;this._helpers=e.getAllHelpers().map(s=>({...s,exists:e.helperExists(s.key),currentValue:e.getHelperValue(s.key)})),this._missingHelpers=e.getMissingHelpers(),h.debug("[ConfigPanel] Loaded helper status:",{total:this._helpers.length,missing:this._missingHelpers.length}),this._helperSubscriptions.forEach(s=>s()),this._helperSubscriptions=[],this._subscribeToHelperChanges()}async _createAllHelpers(){var t,a;if(!((a=(t=window.lcards)==null?void 0:t.core)!=null&&a.helperManager)){this._showError("Helper Manager not available");return}this._createInProgress=true;const e=window.lcards.core.helperManager;try{const s=await e.ensureAllHelpers();s.created>0&&this._showSuccess(`Created ${s.created} helper(s)`),s.failed>0&&this._showError(`Failed to create ${s.failed} helper(s)`),await this._loadHelperStatus()}catch(s){h.error("[ConfigPanel] Failed to create helpers:",s),this._showError(`Error: ${s.message}`)}finally{this._createInProgress=false}}async _createHelper(e){var a,s;if(!((s=(a=window.lcards)==null?void 0:a.core)!=null&&s.helperManager))return;const t=window.lcards.core.helperManager;try{await t.ensureHelper(e),this._showSuccess(`Created helper: ${e}`),await new Promise(r=>setTimeout(r,500)),await this._loadHelperStatus(),this.requestUpdate()}catch(r){h.error(`[ConfigPanel] Failed to create helper ${e}:`,r),this._showError(`Failed to create ${e}: ${r.message}`)}}async _resetCategoryToDefaults(e){var a,s;if(!((s=(a=window.lcards)==null?void 0:a.core)!=null&&s.helperManager)){this._showError("Helper Manager not available");return}const t=window.lcards.core.helperManager;try{const r=await t.resetCategoryToDefaults(e);r.success>0?this._showSuccess(`Reset ${r.success} helper(s) to defaults`):r.skipped>0&&r.failed===0&&this._showSuccess("All helpers already at defaults (or none exist yet)"),r.failed>0&&this._showError(`Failed to reset ${r.failed} helper(s)`),await this._loadHelperStatus(),this.requestUpdate()}catch(r){h.error("[ConfigPanel] Failed to reset category to defaults:",r),this._showError(`Error: ${r.message}`)}}async _setHelperValue(e,t){var r,i;if(!((i=(r=window.lcards)==null?void 0:r.core)!=null&&i.helperManager))return;const a=window.lcards.core.helperManager,s=this._helpers.find(n=>n.key===e);try{if((s==null?void 0:s.domain)==="input_boolean"){const n=t?"turn_on":"turn_off";h.debug(`[ConfigPanel] Calling input_boolean.${n} for ${s.entity_id} (value: ${t})`),await this.hass.callService("input_boolean",n,{entity_id:s.entity_id}),setTimeout(()=>this._loadHelperStatus(),300)}else await a.setHelperValue(e,t),h.debug(`[ConfigPanel] Set helper value: ${e} = ${t}`)}catch(n){h.error("[ConfigPanel] Failed to set helper value:",n),this._showError(`Failed to set value: ${n.message}`)}}_showSuccess(e){h.info(`[ConfigPanel] Success: ${e}`),this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:e},bubbles:true,composed:true}))}_showError(e){h.error(`[ConfigPanel] Error: ${e}`),this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:`Error: ${e}`},bubbles:true,composed:true}))}_showWarning(e){h.warn(`[ConfigPanel] Warning: ${e}`),this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:`Warning: ${e}`},bubbles:true,composed:true}))}_showMoreInfo(e){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:e},bubbles:true,composed:true}))}_getVersion(){var e;return((e=window.lcards)==null?void 0:e.version)??""}render(){const e=this._getVersion();return o`
      <div class="panel-container">
        <div class="header">
          <img
            class="banner-logo"
            src=${Be("/lcards/brand/icon@2x.png")}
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
          ${ht[this._selectedTab]?o`
            <div class="tab-docs">
              <a href=${K(ht[this._selectedTab])} target="_blank" rel="noopener noreferrer">
                Docs<ha-icon icon="mdi:open-in-new"></ha-icon>
              </a>
            </div>
          `:""}
          ${this._renderTabContent()}
        </div>
      </div>
    `}_handleTabChange(e){var a;const t=(a=e.target.activeTab)==null?void 0:a.getAttribute("value");t!=null&&(this._selectedTab=parseInt(t,10),this.requestUpdate())}_isAdmin(){var e,t;return((t=(e=this.hass)==null?void 0:e.user)==null?void 0:t.is_admin)===true}_renderTabContent(){switch(this._selectedTab){case 0:return this._renderAboutTab();case 1:return this._renderHelpersTab();case 2:return this._renderThemeBrowserTab();case 3:return this._renderConnectivityTab();case 4:return this._renderSoundTab();case 5:return o`<lcards-fonts-tab .hass=${this.hass}></lcards-fonts-tab>`;case 6:return this._renderUsersDevicesTab();case 7:return this._renderPackExplorerTab();case 8:return this._isAdmin()?this._renderStorageTab():o``;default:return o`<div>Unknown tab</div>`}}_renderConnectivityTab(){return o`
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
    `}_renderHelpersTab(){let e=this._helpers;if(this._filterText){const s=this._filterText.toLowerCase();e=e.filter(r=>r.name.toLowerCase().includes(s)||r.description.toLowerCase().includes(s)||r.key.toLowerCase().includes(s)||r.entity_id.toLowerCase().includes(s))}this._selectedCategory!=="all"&&(e=e.filter(s=>(s.category||"other")===this._selectedCategory));const t=e.reduce((s,r)=>{const i=r.category||"other";return s[i]||(s[i]=[]),s[i].push(r),s},{}),a={alert_system:"Alert Lab Configuration",ha_lcars_theme:"HA-LCARS Theme Settings",sound:"Sound System",other:"Other"};return o`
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
            @input=${s=>{this._filterText=s.target.value??""}}
            @wa-clear=${()=>{this._filterText=""}}>
          </ha-input-search>
          ${this._filterText?o`
            <span class="hint">Showing ${e.length} of ${this._helpers.length}</span>
          `:""}
        </div>

        ${this._renderCategoryFilters()}

        <div class="scrollable-body">
        ${Object.entries(t).length>0?Object.entries(t).map(([s,r])=>{const i=this._helpers.filter(l=>(l.category||"other")===s),n=i.filter(l=>l.exists).length,c=i.length;return o`
            <lcards-form-section
              header=${a[s]||s}
              icon=${Ta[s]||"mdi:cog"}
              secondary=${`${n} / ${c} created`}
              ?expanded=${this._expandedCategories.has(s)}
              ?outlined=${true}
              @expanded-changed=${l=>this._setCategoryExpanded(s,l.detail.expanded)}>
              <div class="category-actions">
                <ha-button
                  appearance="plain"
                  @click=${()=>this._resetCategoryToDefaults(s)}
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
                  ${r.map(l=>this._renderHelperRow(l))}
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
    `}_renderCategoryFilters(){const e=this._helpers.reduce((a,s)=>{const r=s.category||"other";return a[r]=(a[r]||0)+1,a},{}),t=[{id:"all",label:"All",count:this._helpers.length},{id:"alert_system",label:"Alert Lab",count:e.alert_system||0},{id:"ha_lcars_theme",label:"HA-LCARS Theme",count:e.ha_lcars_theme||0},{id:"sound",label:"Sounds",count:e.sound||0}];return le({className:"category-filters",options:t.map(a=>({value:a.id,label:`${a.label} (${a.count})`})),selected:this._selectedCategory,onSelect:w(a=>{this._selectedCategory=a},"onSelect")})}_setCategoryExpanded(e,t){const a=new Set(this._expandedCategories);t?a.add(e):a.delete(e),this._expandedCategories=a}_renderHelperRow(e){return o`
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
    `}_renderValueControl(e){var t,a,s,r,i,n;if(e.domain==="input_select"){const c=(a=(t=this.hass)==null?void 0:t.states)==null?void 0:a[e.entity_id],l=(c==null?void 0:c.state)||e.currentValue,d=((s=c==null?void 0:c.attributes)==null?void 0:s.options)??e.ws_create_params.options??[];return o`
        <ha-selector
          .hass=${this.hass}
          .selector=${{select:{options:d.map(p=>({value:p,label:p})),mode:"dropdown"}}}
          .value=${l}
          @value-changed=${p=>this._setHelperValue(e.key,p.detail.value)}
        ></ha-selector>
      `}else{if(e.domain==="input_number")return o`
        <ha-selector
          .hass=${this.hass}
          .selector=${{number:{min:e.ws_create_params.min,max:e.ws_create_params.max,step:e.ws_create_params.step,mode:"box",unit_of_measurement:e.ws_create_params.unit_of_measurement}}}
          .value=${e.currentValue}
          @value-changed=${c=>this._setHelperValue(e.key,c.detail.value)}
        ></ha-selector>
      `;if(e.domain==="input_boolean"){const c=((n=(i=(r=this.hass)==null?void 0:r.states)==null?void 0:i[e.entity_id])==null?void 0:n.state)??e.currentValue;return o`
        <ha-selector
          .hass=${this.hass}
          .selector=${{boolean:{}}}
          .value=${c==="on"}
          @value-changed=${l=>{l.stopPropagation();const d=l.detail.value;h.debug("[ConfigPanel] Boolean selector changed:",{key:e.key,newValue:d,detail:l.detail}),this._setHelperValue(e.key,d)}}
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
    `}};w(G,"LCARdSConfigPanel"),A(G,"TAB_NAMES",{welcome:0,helpers:1,theme:2,connectivity:3,sounds:4,fonts:5,users:6,packs:7,storage:8}),A(G,"properties",{hass:{type:Object},narrow:{type:Boolean},panel:{type:Object},_selectedTab:{type:Number,state:true},_helpers:{type:Array,state:true},_missingHelpers:{type:Array,state:true},_createInProgress:{type:Boolean,state:true},_filterText:{type:String,state:true},_initialLoadDone:{type:Boolean,state:true},_selectedCategory:{type:String,state:true},_expandedCategories:{type:Set,state:true}}),A(G,"styles",[P,I`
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
      font-weight: 700;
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
      font-weight: 600;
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
  `]);let Oe=G;customElements.get("lcards-config-panel-impl")||customElements.define("lcards-config-panel-impl",Oe);const Da=Object.freeze(Object.defineProperty({__proto__:null,LCARdSConfigPanel:Oe},Symbol.toStringTag,{value:"Module"}));export{Zt as L,Da as l,le as r};
//# sourceMappingURL=lcards-config-panel-BNZf0nS9.js.map
