var x=Object.defineProperty;var _=(v,e)=>x(v,"name",{value:e,configurable:true});import{i as C,g as y,x as l,b as a}from"./lcards-main-DwGTr9sB.js";import"./lcards-form-section-BuyXo6GG.js";import{w as g,u as B,c as M,d as P,g as k,h as b,i as $}from"./LCARdSBaseEditor-DTEv-Ma0.js";const m=class m2 extends C{static get properties(){return{editor:{type:Object},path:{type:String},label:{type:String},showPreview:{type:Boolean},_widthMode:{type:String,state:true},_radiusMode:{type:String,state:true},_borderConfig:{type:Object,state:true}}}constructor(){super(),this.hass=void 0,this.editor=null,this.path="style.border",this.label="Border Configuration",this.showPreview=true,this._widthMode="unified",this._radiusMode="unified",this._borderConfig={}}static get styles(){return y`
            :host {
                display: block;
            }

            .form-row {
                margin-bottom: 12px;
            }

            .form-row label {
                display: block;
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
                font-size: var(--ha-font-size-m);
                margin-bottom: 8px;
                padding: 2px 8px;
            }

            .form-row .helper-text {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
                margin-top: 4px;
                padding: 0 8px;
            }

            .preview-container {
                display: flex;
                justify-content: center;
                align-items: center;
                padding: 24px;
                background: var(--primary-background-color);
                border-radius: var(--ha-card-border-radius, 12px);
                margin-bottom: 12px;
            }

            .preview-container svg {
                max-width: 200px;
                height: auto;
            }

            ha-input {
                width: 100%;
                display: block;
            }

            .per-side-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 12px;
            }

            @media (max-width: 768px) {
                .per-side-grid {
                    grid-template-columns: 1fr;
                }
            }
        `}connectedCallback(){super.connectedCallback(),this._loadBorderConfig(),g(this,()=>this._loadBorderConfig())}updated(){g(this,()=>this._loadBorderConfig())}disconnectedCallback(){super.disconnectedCallback(),B(this)}_withFollow(e,t){const o=`${this.path}.${e}`,h=this.editor?._getSchemaForPath?.(o);return M(this.editor,h)?P(this.editor,o,h,this._borderConfig[e],t):t}_followPanel(e,t){return k(this.editor,`${this.path}.${e}`,null,this._borderConfig[e],t,"number")}_loadBorderConfig(){if(!this.editor)return;const e=this.editor._getConfigValue(this.path);this._borderConfig=e||{},typeof this._borderConfig.width=="object"&&!l(this._borderConfig.width)?this._widthMode="per-side":this._widthMode="unified",typeof this._borderConfig.radius=="object"&&!l(this._borderConfig.radius)?this._radiusMode="per-corner":this._radiusMode="unified"}render(){return this.editor?a`
            <lcards-form-section
                header="${this.label}"
                description="Configure border styling and dimensions"
                icon="mdi:border-all"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${this.showPreview?this._renderPreview():""}

                ${this._renderWidthControls()}

                ${this._renderRadiusControls()}

                ${this._renderColorControls()}
            </lcards-form-section>
        `:a`<div>Border editor requires 'editor' property</div>`}_renderPreview(){const e=this._getEffectiveWidth(),t=this._getEffectiveRadius(),o=this._borderConfig.color?.default||"#03a9f4",h=Math.max(e.top,e.right,e.bottom,e.left),r=e.left,s=e.top,d=200-e.left-e.right,i=120-e.top-e.bottom,n=Math.min(t.top_left||0,d/2,i/2),u=Math.min(t.top_right||0,d/2,i/2),p=Math.min(t.bottom_right||0,d/2,i/2),c=Math.min(t.bottom_left||0,d/2,i/2),w=`
            M ${r+n} ${s}
            L ${r+d-u} ${s}
            ${u>0?`A ${u} ${u} 0 0 1 ${r+d} ${s+u}`:""}
            L ${r+d} ${s+i-p}
            ${p>0?`A ${p} ${p} 0 0 1 ${r+d-p} ${s+i}`:""}
            L ${r+c} ${s+i}
            ${c>0?`A ${c} ${c} 0 0 1 ${r} ${s+i-c}`:""}
            L ${r} ${s+n}
            ${n>0?`A ${n} ${n} 0 0 1 ${r+n} ${s}`:""}
            Z
        `;return a`
            <div class="preview-container">
                <svg width="200" height="120" viewBox="0 0 200 120">
                    <path
                        d="${w}"
                        fill="none"
                        stroke="${o}"
                        stroke-width="${h}" />
                </svg>
            </div>
        `}_renderWidthControls(){const e=this._borderConfig.width||2,t=this._widthMode==="unified";return a`
            <lcards-form-section
                header="Border Width"
                description="Configure border thickness"
                icon="mdi:border-style"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                ${l(this._borderConfig.width)?this._followPanel("width","Border width"):b(this.editor,`${this.path}.width`,this._borderConfig.width)?$(this.editor,`${this.path}.width`,this._borderConfig.width,"Border width"):a`
                <ha-selector
                    .hass=${this.editor?.hass}
                    .selector=${{boolean:{}}}
                    .value=${!t}
                    .label=${"Per-Side Width"}
                    @value-changed=${o=>{o.detail.value!==!t&&this._toggleWidthMode()}}>
                </ha-selector>

                ${t?this._withFollow("width",a`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Width (px)"}
                        .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                        .value=${typeof e=="number"?e:2}
                        @value-changed=${o=>this._updateBorderProperty("width",o.detail.value)}>
                    </ha-selector>
                `):a`
                    <div class="per-side-grid">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Top (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.top||2}
                            @value-changed=${o=>this._updateBorderProperty("width.top",o.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Right (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.right||2}
                            @value-changed=${o=>this._updateBorderProperty("width.right",o.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Bottom (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.bottom||2}
                            @value-changed=${o=>this._updateBorderProperty("width.bottom",o.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Left (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.left||2}
                            @value-changed=${o=>this._updateBorderProperty("width.left",o.detail.value)}>
                        </ha-selector>
                    </div>
                `}`}
            </lcards-form-section>
        `}_renderColorControls(){return a`
            <lcards-color-section-v2
                .editor=${this.editor}
                basePath="${this.path}.color"
                header="Border Colours"
                .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                ?allowCustomStates=${true}
                ?expanded=${false}>
            </lcards-color-section-v2>
        `}_renderRadiusControls(){const e=this._borderConfig.radius||12,t=this._radiusMode==="unified";return a`
            <lcards-form-section
                header="Border Radius"
                description="Configure corner rounding"
                icon="mdi:border-radius"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                ${l(this._borderConfig.radius)?this._followPanel("radius","Border radius"):b(this.editor,`${this.path}.radius`,this._borderConfig.radius)?$(this.editor,`${this.path}.radius`,this._borderConfig.radius,"Border radius"):a`
                <ha-selector
                    .hass=${this.editor?.hass}
                    .selector=${{boolean:{}}}
                    .value=${!t}
                    .label=${"Per-Corner Radius"}
                    @value-changed=${o=>{o.detail.value!==!t&&this._toggleRadiusMode()}}>
                </ha-selector>

                ${t?this._withFollow("radius",a`
                    <ha-selector
                        .hass=${this.editor?.hass}
                        .label=${"Radius (px)"}
                        .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                        .value=${typeof e=="number"?e:12}
                        @value-changed=${o=>this._updateBorderProperty("radius",o.detail.value)}>
                    </ha-selector>
                `):a`
                    <div class="per-side-grid">
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Top-Left (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.top_left||12}
                            @value-changed=${o=>this._updateBorderProperty("radius.top_left",o.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Top-Right (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.top_right||12}
                            @value-changed=${o=>this._updateBorderProperty("radius.top_right",o.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Bottom-Right (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.bottom_right||12}
                            @value-changed=${o=>this._updateBorderProperty("radius.bottom_right",o.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Bottom-Left (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.bottom_left||12}
                            @value-changed=${o=>this._updateBorderProperty("radius.bottom_left",o.detail.value)}>
                        </ha-selector>
                    </div>
                `}`}
            </lcards-form-section>
        `}_toggleWidthMode(){const e=this._borderConfig.width||2;if(this._widthMode==="unified"){const t=typeof e=="number"?e:2;this._widthMode="per-side",this._updateBorderProperty("width",{top:t,right:t,bottom:t,left:t})}else{const t=typeof e=="object"?Math.round((e.top+e.right+e.bottom+e.left)/4):2;this._widthMode="unified",this._updateBorderProperty("width",t)}}_toggleRadiusMode(){const e=this._borderConfig.radius||12;if(this._radiusMode==="unified"){const t=typeof e=="number"?e:12;this._radiusMode="per-corner",this._updateBorderProperty("radius",{top_left:t,top_right:t,bottom_right:t,bottom_left:t})}else{const t=typeof e=="object"?Math.round((e.top_left+e.top_right+e.bottom_right+e.bottom_left)/4):12;this._radiusMode="unified",this._updateBorderProperty("radius",t)}}_updateBorderProperty(e,t){const o=e.split("."),h={...this._borderConfig};let r=h;for(let d=0;d<o.length-1;d++){const i=o[d];if(i==="__proto__"||i==="constructor"||i==="prototype")return;(!r[i]||typeof r[i]!="object")&&(r[i]={}),r=r[i]}const s=o[o.length-1];s==="__proto__"||s==="constructor"||s==="prototype"||(r[s]=t,this._borderConfig=h,this.editor&&this.editor._setConfigValue(this.path,h),this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:h},bubbles:true,composed:true})),this.requestUpdate())}_getEffectiveWidth(){const e=l(this._borderConfig.width)?2:this._borderConfig.width||2;return typeof e=="number"?{top:e,right:e,bottom:e,left:e}:{top:e.top||2,right:e.right||2,bottom:e.bottom||2,left:e.left||2}}_getEffectiveRadius(){const e=l(this._borderConfig.radius)?12:this._borderConfig.radius||12;return typeof e=="number"?{top_left:e,top_right:e,bottom_right:e,bottom_left:e}:{top_left:e.top_left||12,top_right:e.top_right||12,bottom_right:e.bottom_right||12,bottom_left:e.bottom_left||12}}};_(m,"LCARdSBorderEditor");let f=m;customElements.get("lcards-border-editor")||customElements.define("lcards-border-editor",f);
//# sourceMappingURL=lcards-border-editor-BG0pkuvz.js.map
