var x=Object.defineProperty;var f=(w,e)=>x(w,"name",{value:e,configurable:true});import{i as k,dP as m,dQ as z,dR as T,aB as b,dS as $,dT as C,dU as S,dV as y,dW as E,dX as L,dY as R,dZ as O,l as q,b as d,g as W}from"./lcards-main-DSQFKyJq.js";const _=["backdrop","color","canvas"],u=class u2 extends k{static get properties(){return{hass:{attribute:false},config:{attribute:false},condition:{type:String},screenSize:{attribute:false},_dismissed:{state:true},_scale:{state:true},_screen:{state:true}}}constructor(){super(),this.hass=null,this.config=null,this.condition="red_alert",this.screenSize=null,this._dismissed=false,this._scale=.5,this._screen={width:window.innerWidth||1600,height:window.innerHeight||900},this._cleanups=[],this._contentEl=null,this._syncToken=0,this._syncTimer=null,this._resizeObserver=null,this._onWindowResize=()=>{this.screenSize||(this._screen={width:window.innerWidth,height:window.innerHeight}),this._measure()}}connectedCallback(){super.connectedCallback(),window.addEventListener("resize",this._onWindowResize),this._resizeObserver=new ResizeObserver(()=>this._measure()),this.updateComplete.then(()=>{const e=this.renderRoot.querySelector(".frame");e&&this._resizeObserver?.observe(e)})}disconnectedCallback(){window.removeEventListener("resize",this._onWindowResize),this._resizeObserver?.disconnect(),this._resizeObserver=null,this._syncTimer&&clearTimeout(this._syncTimer),this._clear(),super.disconnectedCallback()}setConfig(e){this.config=e}replay(){this._dismissed=false,this._scheduleSync(0)}_measure(){const e=this.renderRoot.querySelector(".frame");e?.clientWidth&&(this._scale=e.clientWidth/this._screen.width)}willUpdate(e){e.has("condition")&&(this._dismissed=false),e.has("screenSize")&&this.screenSize&&(this._screen={...this.screenSize})}updated(e){e.has("_screen")&&this._measure(),e.has("config")||e.has("condition")||e.has("_dismissed")?this._scheduleSync(e.has("condition")?0:150):e.has("hass")&&this._contentEl&&this.hass&&m(this._contentEl,this.hass,"alert-preview")}_scheduleSync(e){this._syncTimer&&clearTimeout(this._syncTimer),this._syncTimer=setTimeout(()=>{this._syncTimer=null,this._sync()},e)}_clear(){for(const e of this._cleanups)try{e()}catch{}this._cleanups=[],this._contentEl?.remove(),this._contentEl=null;for(const e of _){const s=this.renderRoot.querySelector(`.layer-${e}`);s&&(s.replaceChildren(),s.removeAttribute("style"),s instanceof HTMLCanvasElement&&(s.width=1,s.height=1))}}async _sync(){const e=++this._syncToken;this._clear();const s=this.config??{},i=this.condition;if(this._dismissed)return;const n=z(s,i);if(!n)return;const o=await T(n,this.hass);if(e!==this._syncToken)return;const a=b(s,i)==="band",l=a?$(s,i):C(s,i);this._enterLayers(l);const t=this.renderRoot.querySelector(".content"),c=this.renderRoot.querySelector(".wrap");if(!t||!c)return;const v=a?{type:"custom:lcards-alert-band",condition:i,band:S(s,i),emblem:o,dismiss:s?.dismiss_mode!=="none"}:o,g=y[a?"top-left":E(s,i)]??y.center,h=a?{width:"100%",height:"100%"}:L(s,i);c.style.alignItems=g.alignItems,c.style.justifyContent=g.justifyContent,t.style.width=h.width,t.style.height=h.height,t.classList.toggle("auto-height",h.height==="auto"),t.classList.toggle("pass-through",a);const r=await R(v.type,"alert-preview");if(e!==this._syncToken||!r){r?.remove();return}this._contentEl=r,t.appendChild(r),this.hass&&m(r,this.hass,"alert-preview"),await O(r,v,"alert-preview")}_enterLayers(e){const s=window.lcards?.core?.screenEffectManager;if(!(!e||!s))for(const i of _){const n=e[i];if(!n?.preset)continue;const o=this.renderRoot.querySelector(`.layer-${i}`);if(!o)continue;const{preset:a,...l}=n,t=s.enterPreset(o,a,l);t?this._cleanups.push(t):q.debug(`[AlertPreview] Layer '${a}' not shown in the preview`)}}_onBackdropClick(){this.config?.dismiss_mode!=="none"&&b(this.config,this.condition)==="overlay"&&(this._dismissed=true)}_onBandDismiss(e){e.stopPropagation(),this._dismissed=true}render(){const{width:e,height:s}=this._screen;return d`
            <div class="frame" style="aspect-ratio: ${e} / ${s}; width: min(100cqw, calc(100cqh * ${e/s}))">
                <div class="screen" style="width: ${e}px; height: ${s}px; transform: scale(${this._scale})"
                    @lcards-alert-band-dismiss=${this._onBandDismiss}>
                    ${this._renderDashboard()}
                    <div class="dismiss-target" @click=${this._onBackdropClick}></div>
                    <div class="layer layer-backdrop"></div>
                    <div class="layer layer-color"></div>
                    <!-- The canvas presets draw into a <canvas>, as in the real overlay's canvas slot.
                         Their sizes are screen pixels (line height, grain, block size), so the canvas
                         is drawn at the size shown, not shrunk with the screen (3 px scanlines would
                         blur into grey): a box the frame's size, scaled back up inside the screen. -->
                    <div class="canvas-box" style="width: ${e*this._scale}px; height: ${s*this._scale}px; transform: scale(${1/this._scale})">
                        <canvas class="layer layer-canvas" width="1" height="1"></canvas>
                    </div>
                    <div class="wrap"><div class="content"></div></div>
                </div>
                ${this._dismissed?d`
                    <div class="dismissed">
                        <span>Dismissed</span>
                        <ha-button size="s" @click=${()=>this.replay()}>
                            <ha-icon icon="mdi:replay" slot="start"></ha-icon>
                            Show again
                        </ha-button>
                    </div>`:""}
            </div>
        `}_renderDashboard(){return d`
            <div class="dash" aria-hidden="true">
                <div class="dash-top"><div class="elbow"></div><div class="bar b1"></div><div class="bar b2"></div><div class="bar b3"></div></div>
                <div class="dash-side">
                    ${[1,2,3,4,5,6].map(e=>d`<div class="pill p${e%3}"></div>`)}
                </div>
                <div class="dash-main">
                    ${[1,2,3,4,5,6].map(e=>d`<div class="panel"><div class="panel-head h${e%3}"></div><div class="panel-body"></div></div>`)}
                </div>
            </div>
        `}static get styles(){return W`
            /* Fills its box (the studio's preview stage); the frame fits inside it at the screen's aspect ratio */
            :host {
                display: flex;
                align-items: center;
                justify-content: center;
                container-type: size;
            }
            .frame {
                position: relative;
                flex: none;
                overflow: hidden;
                border-radius: var(--ha-border-radius-md);
                border: var(--ha-border-width-sm) solid var(--divider-color);
                background: var(--primary-background-color);
            }
            .screen {
                position: absolute;
                top: 0;
                left: 0;
                transform-origin: 0 0;
                overflow: hidden;
                background: var(--primary-background-color);
            }
            .dash {
                position: absolute;
                inset: 0;
                display: grid;
                grid-template-columns: 220px 1fr;
                grid-template-rows: 120px 1fr;
                gap: 16px;
                padding: 24px;
            }
            .dash-top {
                grid-column: 1 / -1;
                display: flex;
                gap: 8px;
                align-items: flex-start;
            }
            .elbow {
                width: 220px;
                height: 100px;
                border-top-left-radius: 70px;
                background: var(--lcards-orange);
            }
            .bar {
                height: 32px;
                border-radius: 0 var(--ha-border-radius-pill) var(--ha-border-radius-pill) 0;
            }
            .b1 { flex: 2; background: var(--lcards-blue); }
            .b2 { flex: 1; background: var(--lcards-orange); }
            .b3 { flex: 3; background: var(--lcards-gray); }
            .dash-side {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .pill {
                height: 56px;
                border-radius: var(--ha-border-radius-pill);
            }
            .p0 { background: var(--lcards-orange); }
            .p1 { background: var(--lcards-blue); }
            .p2 { background: var(--lcards-gray); }
            .dash-main {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 16px;
                align-content: start;
            }
            .panel {
                height: 220px;
                border-radius: var(--ha-border-radius-lg);
                border: var(--ha-border-width-md) solid var(--lcards-gray);
                overflow: hidden;
            }
            .panel-head { height: 36px; }
            .h0 { background: var(--lcards-orange); }
            .h1 { background: var(--lcards-blue); }
            .h2 { background: var(--lcards-gray); }
            .canvas-box {
                position: absolute;
                top: 0;
                left: 0;
                transform-origin: 0 0;
                pointer-events: none;
            }
            .dismiss-target, .layer, .wrap {
                position: absolute;
                inset: 0;
            }
            .layer { pointer-events: none; }
            /* As the real slot: the buffer size changes, the box stays the whole screen */
            canvas.layer {
                width: 100%;
                height: 100%;
            }
            .wrap {
                display: flex;
                pointer-events: none;
            }
            .content {
                display: flex;
                align-items: stretch;
                pointer-events: auto;
            }
            .content.pass-through { pointer-events: none; }
            /* As the portal: fill a definite box; with height auto keep the card's aspect ratio */
            .content > * {
                width: 100% !important;
                min-height: 0 !important;
            }
            .content:not(.auto-height) > * {
                height: 100% !important;
                aspect-ratio: unset !important;
            }
            .content.auto-height > * {
                height: auto !important;
            }
            .dismissed {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: var(--ha-space-2);
                color: var(--secondary-text-color);
            }
        `}};f(u,"LCARdSAlertPreview");let p=u;customElements.get("lcards-alert-preview")||customElements.define("lcards-alert-preview",p);export{p as LCARdSAlertPreview};
//# sourceMappingURL=lcards-alert-preview-BBVTHDn0.js.map
