var g=Object.defineProperty;var f=(_,e)=>g(_,"name",{value:e,configurable:true});import{i as $,g as v,b as d}from"./lcards-main-I94FrSAC.js";import"./lcards-form-section-Pm0F4eiv.js";import"./lcards-color-section-v2-D9u47fDX.js";const m=class m2 extends ${static get properties(){return{editor:{type:Object},path:{type:String},label:{type:String},showPreview:{type:Boolean},_widthMode:{type:String,state:true},_radiusMode:{type:String,state:true},_borderConfig:{type:Object,state:true}}}constructor(){super(),this.hass=void 0,this.editor=null,this.path="style.border",this.label="Border Configuration",this.showPreview=true,this._widthMode="unified",this._radiusMode="unified",this._borderConfig={}}static get styles(){return v`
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
        `}connectedCallback(){super.connectedCallback(),this._loadBorderConfig()}_loadBorderConfig(){if(!this.editor)return;const e=this.editor._getConfigValue(this.path);this._borderConfig=e||{},typeof this._borderConfig.width=="object"?this._widthMode="per-side":this._widthMode="unified",typeof this._borderConfig.radius=="object"?this._radiusMode="per-corner":this._radiusMode="unified"}render(){return this.editor?d`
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
        `:d`<div>Border editor requires 'editor' property</div>`}_renderPreview(){const e=this._getEffectiveWidth(),o=this._getEffectiveRadius(),t=this._borderConfig.color?.default||"#03a9f4",n=Math.max(e.top,e.right,e.bottom,e.left),r=e.left,s=e.top,a=200-e.left-e.right,i=120-e.top-e.bottom,h=Math.min(o.top_left||0,a/2,i/2),l=Math.min(o.top_right||0,a/2,i/2),u=Math.min(o.bottom_right||0,a/2,i/2),p=Math.min(o.bottom_left||0,a/2,i/2),b=`
            M ${r+h} ${s}
            L ${r+a-l} ${s}
            ${l>0?`A ${l} ${l} 0 0 1 ${r+a} ${s+l}`:""}
            L ${r+a} ${s+i-u}
            ${u>0?`A ${u} ${u} 0 0 1 ${r+a-u} ${s+i}`:""}
            L ${r+p} ${s+i}
            ${p>0?`A ${p} ${p} 0 0 1 ${r} ${s+i-p}`:""}
            L ${r} ${s+h}
            ${h>0?`A ${h} ${h} 0 0 1 ${r+h} ${s}`:""}
            Z
        `;return d`
            <div class="preview-container">
                <svg width="200" height="120" viewBox="0 0 200 120">
                    <path
                        d="${b}"
                        fill="none"
                        stroke="${t}"
                        stroke-width="${n}" />
                </svg>
            </div>
        `}_renderWidthControls(){const e=this._borderConfig.width||2,o=this._widthMode==="unified";return d`
            <lcards-form-section
                header="Border Width"
                description="Configure border thickness"
                icon="mdi:border-style"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <ha-selector
                    .hass=${this.editor?.hass}
                    .selector=${{boolean:{}}}
                    .value=${!o}
                    .label=${"Per-Side Width"}
                    @value-changed=${t=>{t.detail.value!==!o&&this._toggleWidthMode()}}>
                </ha-selector>

                ${o?d`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Width (px)"}
                        .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                        .value=${typeof e=="number"?e:2}
                        @value-changed=${t=>this._updateBorderProperty("width",t.detail.value)}>
                    </ha-selector>
                `:d`
                    <div class="per-side-grid">
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Top (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.top||2}
                            @value-changed=${t=>this._updateBorderProperty("width.top",t.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Right (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.right||2}
                            @value-changed=${t=>this._updateBorderProperty("width.right",t.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Bottom (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.bottom||2}
                            @value-changed=${t=>this._updateBorderProperty("width.bottom",t.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Left (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.left||2}
                            @value-changed=${t=>this._updateBorderProperty("width.left",t.detail.value)}>
                        </ha-selector>
                    </div>
                `}
            </lcards-form-section>
        `}_renderColorControls(){return d`
            <lcards-color-section-v2
                .editor=${this.editor}
                basePath="${this.path}.color"
                header="Border Colours"
                .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                ?allowCustomStates=${true}
                ?expanded=${false}>
            </lcards-color-section-v2>
        `}_renderRadiusControls(){const e=this._borderConfig.radius||12,o=this._radiusMode==="unified";return d`
            <lcards-form-section
                header="Border Radius"
                description="Configure corner rounding"
                icon="mdi:border-radius"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="5">

                <ha-selector
                    .hass=${this.editor?.hass}
                    .selector=${{boolean:{}}}
                    .value=${!o}
                    .label=${"Per-Corner Radius"}
                    @value-changed=${t=>{t.detail.value!==!o&&this._toggleRadiusMode()}}>
                </ha-selector>

                ${o?d`
                    <ha-selector
                        .hass=${this.editor?.hass}
                        .label=${"Radius (px)"}
                        .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                        .value=${typeof e=="number"?e:12}
                        @value-changed=${t=>this._updateBorderProperty("radius",t.detail.value)}>
                    </ha-selector>
                `:d`
                    <div class="per-side-grid">
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Top-Left (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.top_left||12}
                            @value-changed=${t=>this._updateBorderProperty("radius.top_left",t.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Top-Right (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.top_right||12}
                            @value-changed=${t=>this._updateBorderProperty("radius.top_right",t.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Bottom-Right (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.bottom_right||12}
                            @value-changed=${t=>this._updateBorderProperty("radius.bottom_right",t.detail.value)}>
                        </ha-selector>
                        <ha-selector
                            .hass=${this.editor?.hass}
                            .label=${"Bottom-Left (px)"}
                            .selector=${{number:{min:0,max:100,step:1,mode:"box",unit_of_measurement:"px"}}}
                            .value=${e?.bottom_left||12}
                            @value-changed=${t=>this._updateBorderProperty("radius.bottom_left",t.detail.value)}>
                        </ha-selector>
                    </div>
                `}
            </lcards-form-section>
        `}_toggleWidthMode(){const e=this._borderConfig.width||2;if(this._widthMode==="unified"){const o=typeof e=="number"?e:2;this._widthMode="per-side",this._updateBorderProperty("width",{top:o,right:o,bottom:o,left:o})}else{const o=typeof e=="object"?Math.round((e.top+e.right+e.bottom+e.left)/4):2;this._widthMode="unified",this._updateBorderProperty("width",o)}}_toggleRadiusMode(){const e=this._borderConfig.radius||12;if(this._radiusMode==="unified"){const o=typeof e=="number"?e:12;this._radiusMode="per-corner",this._updateBorderProperty("radius",{top_left:o,top_right:o,bottom_right:o,bottom_left:o})}else{const o=typeof e=="object"?Math.round((e.top_left+e.top_right+e.bottom_right+e.bottom_left)/4):12;this._radiusMode="unified",this._updateBorderProperty("radius",o)}}_updateBorderProperty(e,o){const t=e.split("."),n={...this._borderConfig};let r=n;for(let a=0;a<t.length-1;a++){const i=t[a];if(i==="__proto__"||i==="constructor"||i==="prototype")return;(!r[i]||typeof r[i]!="object")&&(r[i]={}),r=r[i]}const s=t[t.length-1];s==="__proto__"||s==="constructor"||s==="prototype"||(r[s]=o,this._borderConfig=n,this.editor&&this.editor._setConfigValue(this.path,n),this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:n},bubbles:true,composed:true})),this.requestUpdate())}_getEffectiveWidth(){const e=this._borderConfig.width||2;return typeof e=="number"?{top:e,right:e,bottom:e,left:e}:{top:e.top||2,right:e.right||2,bottom:e.bottom||2,left:e.left||2}}_getEffectiveRadius(){const e=this._borderConfig.radius||12;return typeof e=="number"?{top_left:e,top_right:e,bottom_right:e,bottom_left:e}:{top_left:e.top_left||12,top_right:e.top_right||12,bottom_right:e.bottom_right||12,bottom_left:e.bottom_left||12}}};f(m,"LCARdSBorderEditor");let c=m;customElements.get("lcards-border-editor")||customElements.define("lcards-border-editor",c);
//# sourceMappingURL=lcards-border-editor-DnBs6cfZ.js.map
