var R=Object.defineProperty;var h=(b,t)=>R(b,"name",{value:t,configurable:true});import{l as f,i as B,g as T,b as o,ap as L,aq as I,ar as O,as as V,at as P}from"./lcards-main-DwGTr9sB.js";import{a as E,f as A,L as i,r as m}from"./LCARdSBaseEditor-DTEv-Ma0.js";import"./lcards-border-editor-BG0pkuvz.js";import"./lcards-sound-source-selector-C3vtF4OW.js";import"./lcards-form-section-BuyXo6GG.js";import"./lcards-color-picker-C8Olu9zP.js";import"./lcards-multi-action-editor-Dn6SnaZA.js";function D(b){const t=b?.style?.ranges,e=h(r=>r&&typeof r=="object"&&"label"in r&&(r.label===null||typeof r.label!="object"),"stray");if(!Array.isArray(t)||!t.some(e))return{config:b,changed:false};const a=t.map(r=>{if(!e(r))return r;const{label:s,...n}=r;return n});return{config:{...b,style:{...b.style,ranges:a}},changed:true}}h(D,"dropStrayRangeLabels");const _=class _2 extends B{static get properties(){return{hass:{type:Object},displayMin:{type:Number},displayMax:{type:Number},controlMin:{type:Number},controlMax:{type:Number},orientation:{type:String},hideOrientation:{type:Boolean},invertFill:{type:Boolean},invertValue:{type:Boolean},currentValue:{type:Number},unit:{type:String},disabled:{type:Boolean},_dragging:{type:Object,state:true},_previewValue:{type:Number,state:true}}}static get styles(){return T`
            :host {
                display: block;
                padding: 16px;
                background: var(--card-background-color);
                border-radius: var(--ha-card-border-radius, 12px);
                border: var(--ha-border-width-sm) solid var(--divider-color);
            }

            .section {
                margin-bottom: 24px;
            }

            .section:last-child {
                margin-bottom: 0;
            }

            .section-header {
                font-weight: var(--ha-font-weight-medium);
                font-size: var(--ha-font-size-m);
                margin-bottom: 12px;
                color: var(--primary-text-color);
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .section-header ha-icon {
                --mdc-icon-size: 20px;
                color: var(--primary-color);
            }

            /* Range Visualizer */
            .range-visualizer {
                position: relative;
                padding: 8px 0;
            }

            .range-bar {
                position: relative;
                height: 40px;
                margin: 12px 0;
                background: var(--disabled-color);
                border-radius: 20px;
                overflow: visible;
            }

            .range-bar-label {
                position: absolute;
                top: -20px;
                left: 0;
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                color: var(--secondary-text-color);
            }

            .range-bar-values {
                position: absolute;
                bottom: -20px;
                left: 0;
                right: 0;
                display: flex;
                justify-content: space-between;
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color);
            }

            .control-range-overlay {
                position: absolute;
                top: 0;
                height: 100%;
                background: var(--primary-color);
                opacity: 0.6;
                border-radius: 8px;
                transition: left 0.1s, width 0.1s;
            }

            .range-handle {
                position: absolute;
                top: 50%;
                width: 20px;
                height: 20px;
                background: var(--primary-color);
                border: 3px solid var(--card-background-color);
                border-radius: 50%;
                transform: translate(-50%, -50%);
                cursor: grab;
                z-index: 10;
                box-shadow: var(--ha-box-shadow-m);
                transition: transform 0.1s, box-shadow 0.1s;
            }

            .range-handle:hover {
                transform: translate(-50%, -50%) scale(1.15);
                box-shadow: var(--ha-box-shadow-l);
            }

            .range-handle:active {
                cursor: grabbing;
                box-shadow: var(--ha-box-shadow-m);
            }

            .range-handle-label {
                position: absolute;
                top: -30px;
                left: 50%;
                transform: translateX(-50%);
                background: var(--primary-color);
                color: white;
                padding: 3px 10px;
                border-radius: 4px;
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                white-space: nowrap;
                pointer-events: none;
                opacity: 1; /* Always visible */
                transition: opacity 0.2s;
            }

            .range-handle:hover .range-handle-label,
            .range-handle:active .range-handle-label {
                opacity: 1;
            }

            /* Hide edge labels - they're misleading */
            .range-bar-values {
                display: none;
            }

            /* Preset Buttons */
            .preset-buttons {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 6px;
                margin-top: 8px;
            }

            .preset-buttons ha-button {
                width: 100%;
            }

            /* Direction Presets */
            .direction-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 6px;
            }

            .direction-button {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                padding: 10px 6px;
                background: var(--secondary-background-color);
                border: var(--ha-border-width-md) solid var(--divider-color);
                border-radius: 8px;
                cursor: pointer;
                transition: all 0.2s;
                position: relative;
            }

            .direction-button.active {
                background: var(--primary-color);
                color: white;
                border-color: var(--primary-color);
            }

            .direction-button:hover:not(.active) {
                border-color: var(--primary-color);
            }

            .direction-arrow {
                font-size: 24px;
                font-weight: var(--ha-font-weight-bold);
                line-height: 1;
            }

            .direction-label {
                font-size: var(--ha-font-size-xs);
                font-weight: var(--ha-font-weight-medium);
                text-align: center;
            }

            .direction-values {
                font-size: var(--ha-font-size-xs);
                opacity: 0.7;
                text-align: center;
            }

            /* Preview */
            .preview-container {
                margin-top: 12px;
                padding: 20px;
                background: var(--card-background-color);
                border-radius: 12px;
                border: var(--ha-border-width-md) solid var(--primary-color);
                box-shadow: var(--ha-box-shadow-m);
            }

            .preview-label {
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-bold);
                margin-bottom: 12px;
                color: var(--primary-text-color);
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            .preview-slider {
                position: relative;
                height: 32px;
                background: var(--disabled-color);
                border-radius: 16px;
                overflow: hidden;
            }

            .preview-fill {
                position: absolute;
                top: 0;
                height: 100%;
                background: var(--primary-color);
                transition: width 0.2s, left 0.2s;
            }

            .preview-thumb {
                position: absolute;
                top: 50%;
                width: 24px;
                height: 24px;
                background: white;
                border: 3px solid var(--primary-color);
                border-radius: 50%;
                transform: translate(-50%, -50%);
                box-shadow: var(--ha-box-shadow-s);
                transition: left 0.2s;
            }

            .preview-value {
                text-align: center;
                margin-top: 8px;
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color);
            }

            /* Manual Input Fields */
            .manual-inputs {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 8px;
                margin-top: 8px;
            }

            .input-group {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }

            .input-label {
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-medium);
                color: var(--secondary-text-color);
                text-transform: uppercase;
            }

            .input-field {
                padding: 6px 8px;
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: 4px;
                background: var(--card-background-color);
                color: var(--primary-text-color);
                font-size: var(--ha-font-size-m);
                width: 100%;
            }

            .input-field:focus {
                outline: none;
                border-color: var(--primary-color);
            }
        `}constructor(){super(),this.hass=void 0,this.displayMin=0,this.displayMax=100,this.controlMin=0,this.controlMax=100,this.orientation="horizontal",this.hideOrientation=false,this.invertFill=false,this.invertValue=false,this.currentValue=50,this.unit="",this.disabled=false,this._dragging=null,this._previewValue=50}connectedCallback(){super.connectedCallback(),this._previewValue=this.currentValue}_getBufferRange(){const t=Math.max(this.displayMax-this.displayMin,10),e=t*.15;return{min:this.displayMin-e,max:this.displayMax+e,range:t+e*2}}_valueToPercent(t){const e=this._getBufferRange();return(t-e.min)/e.range*100}_percentToValue(t){const e=this._getBufferRange();return e.min+t/100*e.range}_getRelationship(){return this.controlMin===this.displayMin&&this.controlMax===this.displayMax?"simple":this.controlMin>this.displayMin||this.controlMax<this.displayMax?"clamped":"extended"}_applyPreset(t){let e={};switch(t){case"simple":e={controlMin:this.displayMin,controlMax:this.displayMax};break;case"reset":e={displayMin:0,displayMax:100,controlMin:0,controlMax:100};break}this._fireRangeChanged(e)}_applyDirection(t,e){const a={orientation:t,invertFill:e,invertValue:false};this.dispatchEvent(new CustomEvent("direction-changed",{detail:a,bubbles:true,composed:true}))}_handleBarClick(t,e){if(this.disabled)return;const a=t.currentTarget.getBoundingClientRect(),r=(t.clientX-a.left)/a.width*100,s=Math.round(this._percentToValue(r)),n={};e==="control-min"?n.controlMin=Math.min(s,this.controlMax-1):e==="control-max"&&(n.controlMax=Math.max(s,this.controlMin+1)),this._fireRangeChanged(n)}_startDrag(t,e){if(this.disabled)return;t.preventDefault(),this._dragBufferRange=this._getBufferRange(),this._dragging={type:e,startX:t.clientX,startValue:this[e]};const a=h(s=>this._handleDrag(s),"handleMove"),r=h(()=>{document.removeEventListener("mousemove",a),document.removeEventListener("mouseup",r),this._dragging=null},"handleEnd");document.addEventListener("mousemove",a),document.addEventListener("mouseup",r)}_handleDrag(t){if(!this._dragging)return;const e=this.shadowRoot?.querySelector(`.range-handle[data-type="${this._dragging.type}"]`);if(!e)return;const a=e.closest(".range-bar"),r=this._dragBufferRange;if(!a||!r)return;const s=a.getBoundingClientRect(),n=(t.clientX-s.left)/s.width*100,c=Math.round(r.min+n/100*r.range),l={};switch(this._dragging.type){case"displayMin":l.displayMin=Math.min(c,this.displayMax-1);break;case"displayMax":l.displayMax=Math.max(c,this.displayMin+1);break;case"controlMin":l.controlMin=Math.max(this.displayMin,Math.min(c,this.controlMax-1));break;case"controlMax":l.controlMax=Math.min(this.displayMax,Math.max(c,this.controlMin+1));break}this._fireRangeChanged(l)}_fireRangeChanged(t){const e=t.displayMin!==void 0?t.displayMin:this.displayMin,a=t.displayMax!==void 0?t.displayMax:this.displayMax,r=t.controlMin!==void 0?t.controlMin:this.controlMin,s=t.controlMax!==void 0?t.controlMax:this.controlMax;(t.displayMin!==void 0||t.displayMax!==void 0)&&(t.controlMin=Math.max(e,Math.min(r,a)),t.controlMax=Math.min(a,Math.max(s,e))),this.dispatchEvent(new CustomEvent("range-changed",{detail:t,bubbles:true,composed:true}))}_handleInputChange(t,e){const a=parseFloat(t.target.value);isNaN(a)||this._fireRangeChanged({[e]:a})}_renderRangeVisualizer(){const t=this._valueToPercent(this.displayMin),e=this._valueToPercent(this.displayMax),a=this._valueToPercent(this.controlMin),r=this._valueToPercent(this.controlMax),s=r-a,n=this._getRelationship();let c="",l="";switch(n){case"simple":c="Control and display ranges match.";break;case"clamped":c="Clamped: the control range stops short of the display range.",l="clamped";break;case"extended":c="Extended: the display shows more than the settable range.",l="extended";break}return o`
            <div class="range-visualizer">
                <!-- Display Range Bar -->
                <div class="range-bar">
                    <div class="range-bar-label">Display Range (Visual Scale)</div>
                    <div class="range-bar-values">
                        <span>${this.displayMin}${this.unit}</span>
                        <span>${this.displayMax}${this.unit}</span>
                    </div>

                    <!-- Display handles (background) -->
                    <div
                        class="range-handle display-handle"
                        data-type="displayMin"
                        style="left: ${t}%; opacity: 0.6;"
                        @mousedown="${d=>this._startDrag(d,"displayMin")}">
                        <div class="range-handle-label">${this.invertFill?this.displayMax:this.displayMin}${this.unit}</div>
                    </div>

                    <div
                        class="range-handle display-handle"
                        data-type="displayMax"
                        style="left: ${e}%; opacity: 0.6;"
                        @mousedown="${d=>this._startDrag(d,"displayMax")}">
                        <div class="range-handle-label">${this.invertFill?this.displayMin:this.displayMax}${this.unit}</div>
                    </div>
                </div>

                <!-- Control Range Bar (separate) -->
                <div class="range-bar" style="margin-top: 36px;">
                    <div class="range-bar-label">Control Range (Settable Values)</div>
                    <div class="range-bar-values">
                        <span>${this.controlMin}${this.unit}</span>
                        <span>${this.controlMax}${this.unit}</span>
                    </div>

                    <!-- Control Range Overlay -->
                    <div
                        class="control-range-overlay"
                        style="left: ${a}%; width: ${s}%">
                    </div>

                    <!-- Control handles (foreground) -->
                    <div
                        class="range-handle"
                        data-type="controlMin"
                        style="left: ${a}%"
                        @mousedown="${d=>this._startDrag(d,"controlMin")}">
                        <div class="range-handle-label">${this.invertFill?this.controlMax:this.controlMin}${this.unit}</div>
                    </div>

                    <div
                        class="range-handle"
                        data-type="controlMax"
                        style="left: ${r}%"
                        @mousedown="${d=>this._startDrag(d,"controlMax")}">
                        <div class="range-handle-label">${this.invertFill?this.controlMin:this.controlMax}${this.unit}</div>
                    </div>
                </div>

                <!-- Relationship Indicator -->
                ${c?o`
                    <lcards-message
                        type="${l==="clamped"?"warning":l==="extended"?"info":"success"}"
                        message="${c}">
                    </lcards-message>
                `:""}

                <!-- Preset Buttons -->
                <div class="preset-buttons">
                    <ha-button
                        appearance="filled"
                        @click="${()=>this._applyPreset("simple")}"
                        ?disabled="${this.disabled}">
                        <ha-icon icon="mdi:equal" slot="start"></ha-icon>
                        Match ranges
                    </ha-button>

                    <ha-button
                        appearance="filled"
                        @click="${()=>this._applyPreset("reset")}"
                        ?disabled="${this.disabled}">
                        <ha-icon icon="mdi:restore" slot="start"></ha-icon>
                        Reset ranges
                    </ha-button>
                </div>

                <!-- Manual Inputs -->
                <div class="manual-inputs">
                    <div class="input-group">
                        <label class="input-label">Display Min</label>
                        <ha-input
                            type="number"
                            .value="${String(this.displayMin)}"
                            @change="${d=>this._handleInputChange(d,"displayMin")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                    <div class="input-group">
                        <label class="input-label">Display Max</label>
                        <ha-input
                            type="number"
                            .value="${String(this.displayMax)}"
                            @change="${d=>this._handleInputChange(d,"displayMax")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                    <div class="input-group">
                        <label class="input-label">Control Min</label>
                        <ha-input
                            type="number"
                            .value="${String(this.controlMin)}"
                            @change="${d=>this._handleInputChange(d,"controlMin")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                    <div class="input-group">
                        <label class="input-label">Control Max</label>
                        <ha-input
                            type="number"
                            .value="${String(this.controlMax)}"
                            @change="${d=>this._handleInputChange(d,"controlMax")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                </div>
            </div>
        `}_renderDirectionPresets(){const t=this.orientation==="horizontal"&&!this.invertFill,e=this.orientation==="horizontal"&&this.invertFill,a=this.orientation==="vertical"&&!this.invertFill,r=this.orientation==="vertical"&&this.invertFill;return o`
            <div style="display: flex; flex-direction: column; gap: 12px;">
                <!-- Direction Presets -->
                <div class="direction-grid" ?hidden=${this.hideOrientation}>
                    <button
                        class="direction-button ${t?"active":""}"
                        @click="${()=>this._applyDirection("horizontal",false)}"
                        ?disabled="${this.disabled}">
                        <div class="direction-arrow">→</div>
                        <div class="direction-label">Left→Right</div>
                        <div class="direction-values">0 → 100</div>
                    </button>

                    <button
                        class="direction-button ${e?"active":""}"
                        @click="${()=>this._applyDirection("horizontal",true)}"
                        ?disabled="${this.disabled}">
                        <div class="direction-arrow">←</div>
                        <div class="direction-label">Right→Left</div>
                        <div class="direction-values">100 ← 0</div>
                    </button>

                    <button
                        class="direction-button ${a?"active":""}"
                        @click="${()=>this._applyDirection("vertical",false)}"
                        ?disabled="${this.disabled}">
                        <div class="direction-arrow">↑</div>
                        <div class="direction-label">Bottom→Top</div>
                        <div class="direction-values">0 ↑ 100</div>
                    </button>

                    <button
                        class="direction-button ${r?"active":""}"
                        @click="${()=>this._applyDirection("vertical",true)}"
                        ?disabled="${this.disabled}">
                        <div class="direction-arrow">↓</div>
                        <div class="direction-label">Top→Bottom</div>
                        <div class="direction-values">100 ↓ 0</div>
                    </button>
                </div>

                <!-- Manual Toggles -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px; background: var(--secondary-background-color); border-radius: 8px;">
                    <ha-switch
                        .checked="${this.invertFill}"
                        @change="${s=>this._toggleSetting("invertFill",s.target.checked)}"
                        ?disabled="${this.disabled}">Invert Fill</ha-switch>

                    <ha-switch
                        .checked="${this.invertValue}"
                        @change="${s=>this._toggleSetting("invertValue",s.target.checked)}"
                        ?disabled="${this.disabled}">Invert Value</ha-switch>
                </div>
            </div>
        `}_toggleSetting(t,e){t==="invertFill"?this.dispatchEvent(new CustomEvent("direction-changed",{detail:{orientation:this.orientation,invertFill:e,invertValue:this.invertValue},bubbles:true,composed:true})):t==="invertValue"&&this.dispatchEvent(new CustomEvent("direction-changed",{detail:{orientation:this.orientation,invertFill:this.invertFill,invertValue:e},bubbles:true,composed:true}))}_renderPreview(){const t=this._valueToPercent(this._previewValue);let e,a,r;return this.invertFill?(e=t,a=100-t,r=100-t):(e=t,a=0,r=t),o`
            <div class="preview-container">
                <div class="preview-label">Live Preview</div>
                <div class="preview-slider">
                    <div
                        class="preview-fill"
                        style="width: ${e}%; left: ${a}%">
                    </div>
                    <div
                        class="preview-thumb"
                        style="left: ${r}%">
                    </div>
                </div>
                <div class="preview-value">
                    ${this._previewValue}${this.unit}
                    (${Math.round(t)}%)
                </div>

                <ha-selector
                    .hass=${this.hass}
                    .value=${this._previewValue}
                    .disabled=${this.disabled}
                    .selector=${{number:{min:this.controlMin,max:this.controlMax,step:"any",mode:"slider"}}}
                    @value-changed=${s=>{this._previewValue=parseFloat(s.detail.value)}}>
                </ha-selector>
            </div>
        `}render(){return o`
            <div class="section">
                <div class="section-header">
                    <ha-icon icon="mdi:arrow-decision"></ha-icon>
                    ${this.hideOrientation?"Direction":"Direction & Orientation"}
                </div>
                ${this._renderDirectionPresets()}
            </div>

            <div class="section">
                <div class="section-header">
                    <ha-icon icon="mdi:arrow-expand-horizontal"></ha-icon>
                    Range Configuration
                </div>
                ${this._renderRangeVisualizer()}
            </div>
        `}};h(_,"LCARdSSliderRangeVisualizer");let y=_;customElements.get("lcards-slider-range-visualizer")||customElements.define("lcards-slider-range-visualizer",y);f.debug("[LCARdSSliderRangeVisualizer] Component registered");const k=class k2{constructor(t){this.config=t}get component(){return this.config.component||"basic"}get preset(){return this.config.preset||null}get trackType(){return(this.config.component||this.config.style?.component)==="ring"?"ring":this.config.style?.track?.type?this.config.style.track.type:(this.config.component||this.config.style?.component)==="shaped"?"shaped":this.preset?this.preset.includes("gauge")?"gauge":this.preset.includes("shaped")?"shaped":"pills":"pills"}get orientation(){return this.config.style?.track?.orientation||"horizontal"}getConfigSource(){return this.preset?"preset":this.component?"component":"manual"}};h(k,"SliderConfigState");let $=k;const w=class w2 extends E{constructor(){super(),this.cardType="slider",this._previousTrackType=null,this._expandedRanges={},this._handleRangeChanged=this._handleRangeChanged.bind(this),this._handleDirectionChanged=this._handleDirectionChanged.bind(this),f.debug("[LCARdSSliderEditor] Editor initialized with cardType: slider (5 tabs + utility tabs)")}setConfig(t){const{config:e,changed:a}=D(t);t=e;const r=!this._openedConfigSeen;this._openedConfigSeen=true,super.setConfig(t),a&&r&&(f.info("[LCARdSSliderEditor] Removed empty range labels from the config"),this.updateComplete.then(()=>A(this,"config-changed",{config:this.config})))}_handleRangeChanged(t){const e=t.detail,a={},r={};"controlMin"in e&&(a.min=e.controlMin),"controlMax"in e&&(a.max=e.controlMax),"displayMin"in e&&(r.min=e.displayMin),"displayMax"in e&&(r.max=e.displayMax),this._updateConfig({...Object.keys(a).length?{control:a}:{},...Object.keys(r).length?{style:{track:{display:r}}}:{}})}_handleDirectionChanged(t){const{orientation:e,invertFill:a,invertValue:r}=t.detail;this._updateConfig({style:{track:{orientation:e,invert_fill:a}},control:{invert_value:r}})}updated(t){if(super.updated(t),f.debug("[LCARdSSliderEditor] updated() called",{hasConfig:t.has("config"),changedKeys:Array.from(t.keys()),preset:this.config?.preset}),t.has("config")){const a=this._getSliderState().trackType;f.debug("[LCARdSSliderEditor] Config changed, checking track type",{previousTrackType:this._previousTrackType,currentTrackType:a,preset:this.config?.preset,trackTypeInConfig:this.config?.style?.track?.type}),this._previousTrackType!==a&&(f.debug("[LCARdSSliderEditor] Track type changed - forcing re-render",{from:this._previousTrackType,to:a,preset:this.config?.preset}),this._previousTrackType=a,this.requestUpdate())}}_getSliderState(){return new $(this.config)}_getComponentMetadata(t){if(!t)return null;const e=window.lcards?.core?.getComponentManager?.();return e?e.getComponentMetadata(t):(f.warn("[LCARdSSliderEditor] ComponentManager not available"),null)}_renderOrientationSelector(){const t=this.config?.component;if(this._getSliderState().trackType==="ring")return o``;const e=this._getComponentMetadata(t);if(e?.orientation&&e.orientation!=="auto"){const a=e.orientation.charAt(0).toUpperCase()+e.orientation.slice(1);return o`
                <ha-input
                    .label=${"Orientation"}
                    .value=${`${a} (fixed)`}
                    .disabled=${true}
                    .hint=${`This component only supports ${e.orientation} orientation`}
                ></ha-input>
            `}return i.renderField(this,"style.track.orientation",{label:"Orientation"})}_selectPreset(t){const e=t?window.lcards?.core?.stylePresetManager?.getPreset("slider",t):null,a=e?.compatibleComponents,r=this.config?.component||"";if(r&&a&&!a.includes(r)){this._updateConfig({preset:t,component:e.component??a[0]});return}this._setConfigValue("preset",t)}_renderPresetSelector(){const t=window.lcards?.core?.stylePresetManager;if(!t)return o``;const e=t.getAvailablePresets("slider"),a=this.config?.component||"",r=e.filter(d=>{const u=t.getPreset("slider",d);if(!u)return true;const p=u.compatibleComponents;return p?a?p.includes(a):p.includes("default"):true});if(r.length===0)return o`
                <ha-input
                    .label=${"Style Preset"}
                    .value=${"No presets available for this component"}
                    .disabled=${true}
                    .hint=${"Change or clear the component to see presets"}
                ></ha-input>
            `;const s=[{value:"",label:"(None)"},...r.map(d=>({value:d,label:d.replace(/-/g," ").replace(/\b\w/g,u=>u.toUpperCase())}))],n=this.config?.preset||"",c=n&&!r.includes(n),l=a?`Presets compatible with the '${a}' component`:"Quick styling: select a component first to narrow the list";return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"Style Preset"}
                .helper=${l}
                .selector=${{select:{mode:"dropdown",options:s}}}
                .value=${n}
                @value-changed=${d=>this._selectPreset(d.detail.value||void 0)}>
            </ha-selector>
            ${c?o`
                <lcards-message type="warning">
                    Preset '${n}' doesn't work with component '${a}'.
                    Choose a compatible preset, or clear the component.
                </lcards-message>
            `:""}
        `}_renderAttributeSelector(){const t=this.config?.entity,e=this.config?.control?.attribute||"",a=this.hass?.states?.[t],r=!e||a?.attributes&&e in a.attributes,s=t&&this.hass?.states?.[t]?Object.keys(this.hass.states[t].attributes||{}).sort().map(c=>({value:c,label:c})):[],n=[{value:"__none__",label:"(Control entity state)"},...s];return o`
            <ha-selector
                .hass=${this.hass}
                .label=${"Attribute"}
                .helper=${'Entity attribute to control (e.g. brightness). Select "(Control entity state)" to clear.'}
                .disabled=${!t}
                .selector=${{select:{mode:"dropdown",options:n,custom_value:true}}}
                .value=${e||"__none__"}
                @value-changed=${c=>this._handleAttributeChange(c)}>
            </ha-selector>

            ${!r&&e&&!e.includes("{")&&!e.includes("[[[")?o`
                <lcards-message
                    type="warning"
                    message="Attribute '${e}' does not exist on entity '${t}' right now. The slider reads the entity state until it does.">
                </lcards-message>
            `:""}
            ${t&&e&&!e.includes("{")&&!e.includes("[[[")&&!L(t.split(".")[0],e)?o`
                <lcards-message
                    type="info"
                    message="The slider can show '${e}' but no action sets it, so the slider is read-only. Attributes it can set here: ${I(t.split(".")[0]).join(", ")||"none"}.">
                </lcards-message>
            `:""}
        `}_handleAttributeChange(t){const e=(t.detail?.value??"").trim(),a={...this.config?.control};e&&e!=="__none__"?a.attribute=e:delete a.attribute,this.config={...this.config,control:a},this._updateConfig({})}_getTabDefinitions(){const t=[{label:"Config",content:h(()=>this._renderFromConfig(this._getConfigTabConfig()),"content")}],e=this.config?.component;return e&&this._getComponentMetadata(e)?.configurableOptions?.length>0&&t.push({label:"Component Options",docs:e==="picard"?"/cards/slider-card/components#picard-component":e==="ring"?"/cards/slider-card/components#ring-gauge":"/cards/slider-card/components#shaped-component",content:h(()=>this._renderComponentOptionsTab(),"content")}),t.push({label:"Slider Track",content:h(()=>this._renderTrackTab(),"content")},...this._getSliderState().trackType==="ring"?[]:[{label:"Borders",content:h(()=>this._renderBordersTab(),"content")}],{label:"Zones",content:h(()=>this._renderZonesTab(),"content")},{label:"Text Fields",content:h(()=>this._renderTextTab(),"content")},{label:"Actions",content:h(()=>this._renderActionsTab(),"content")},{label:"Sound",content:h(()=>this._renderSoundTab(["slider_drag_start","slider_change","slider_drag_end","card_tap","card_hold","card_double_tap","card_denied","toggle_on","toggle_off"]),"content")}),[...t,...this._getUtilityTabs()]}_getConfigTabConfig(){return this._getSliderState(),[{type:"section",header:"Component & Preset",description:"Choose your slider type and a style presets",icon:"mdi:shape",expanded:true,outlined:true,children:[{type:"grid",columns:2,children:[{type:"field",path:"component",label:"Component",helper:"Shell SVG (basic, picard, etc.)"},{type:"custom",render:h(()=>this._renderOrientationSelector(),"render")}]},{type:"custom",render:h(()=>this._renderPresetSelector(),"render")},...this.config.component?[{type:"custom",render:h(()=>this._renderComponentInfo(this.config.component),"render")}]:[]]},{type:"section",header:"Card Identification",description:"ID and tags for rule targeting",icon:"mdi:tag",expanded:false,outlined:true,children:[{type:"field",path:"id",label:"Card ID",helper:"[Optional] Custom ID for targeting with rules and animations"},{type:"field",path:"tags",label:"Tags",helper:"Select existing tags or type new ones for rule targeting"}]},{type:"section",header:"Sizing",description:"Override card dimensions: useful in stacks, overlays, or any auto-height container",icon:"mdi:resize",expanded:false,outlined:true,children:[{type:"grid",columns:2,children:[{type:"field",path:"height"},{type:"field",path:"width"},{type:"field",path:"min_height"},{type:"field",path:"min_width"},{type:"field",path:"max_height"},{type:"field",path:"max_width"},{type:"field",path:"overflow"},{type:"field",path:"z_index"},{type:"field",path:"overflow_x"},{type:"field",path:"overflow_y"}]},{type:"custom",render:h(()=>this._renderLayoutCardHint(),"render")}]}]}_renderTrackTab(){const t=this._getSliderState(),e=t.trackType;return f.debug("[LCARdSSliderEditor] Rendering track tab with type:",e,"Full state:",t),o`
            <!-- Entity Configuration -->
            <lcards-form-section
                header="Entity Configuration"
                description="Entity to control and basic settings"
                icon="mdi:home-automation"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                ${i.renderField(this,"entity",{label:"Entity",helper:"Entity to control/display (light, cover, fan, sensor, etc.)"})}

                ${this._renderAttributeSelector()}

                ${this._renderRangesAttributeSelector()}

                ${this._renderStateAttributeSelector()}

                ${this._renderStateClassificationElseSelector()}
            </lcards-form-section>

            <!-- Visual Range & Direction Configurator -->
            <lcards-form-section
                header="Range & Direction"
                description="Interactive visual configuration for slider ranges and direction"
                icon="mdi:tune-variant"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,"control.locked",{label:"Display Only",helper:"Only show the value. Always on when nothing can be set (sensors, attributes no action sets)"})}

                    ${i.renderField(this,"control.step",{label:"Step Size",helper:"Increment size"})}

                    ${i.renderField(this,"control.live_update",{label:"Live update",helper:"The entity follows the slider while you drag it. On for lights, off for everything else unless set",value:this.config?.control?.live_update??String(this.config?.entity??"").startsWith("light.")})}

                    ${e==="ring"?"":i.renderField(this,"control.drag",{label:"Drag",helper:"Jump: a press sets the value there. Handle: only the handle drags, so the page scrolls over the track. Relative: a drag moves the value; taps do nothing"})}
                </lcards-grid-layout>

                <lcards-slider-range-visualizer
                    .hass=${this.hass}
                    .displayMin=${this.config?.style?.track?.display?.min??this.config?.control?.min??0}
                    .displayMax=${this.config?.style?.track?.display?.max??this.config?.control?.max??100}
                    .controlMin=${this.config?.control?.min??0}
                    .controlMax=${this.config?.control?.max??100}
                    .orientation=${t.orientation}
                    ?hideOrientation=${e==="ring"}
                    .invertFill=${this.config?.style?.track?.invert_fill??false}
                    .invertValue=${this.config?.control?.invert_value??false}
                    .currentValue=${50}
                    .unit=${this.config?.style?.track?.display?.unit??""}
                    @range-changed=${this._handleRangeChanged}
                    @direction-changed=${this._handleDirectionChanged}>
                </lcards-slider-range-visualizer>
            </lcards-form-section>

            <!-- Dynamic: Pills, Gauge, or Shaped Configuration -->
            ${e==="pills"?this._renderPillsConfiguration():e==="shaped"?this._renderShapedConfiguration():e==="ring"?this._renderRingConfiguration():this._renderGaugeConfiguration()}

            <!-- Track Margins (not for the ring: it sizes itself from the card) -->
            ${e==="ring"?"":o`<lcards-form-section
                header="Track Margins"
                description="Spacing around slider track"
                icon="mdi:arrow-expand-all"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${m(this,"style.track.margin","Track margin",o`<lcards-object-editor
                    .editor=${this}
                    path="style.track.margin"
                    .properties=${["top","right","bottom","left"]}
                    controlType="number"
                    .controlConfig=${{min:0,max:100,mode:"box",unit_of_measurement:"px"}}
                    columns="2">
                </lcards-object-editor>`)}
            </lcards-form-section>`}

            <!-- Value Tween -->
            <lcards-form-section
                header="Value Animation"
                description="Ease the track (fill or pills) and markers between old and new values when the entity changes on its own (does not affect dragging)"
                icon="mdi:motion"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,"value_tween.enabled",{label:"Enable Value Tween"})}

                    ${i.renderField(this,"value_tween.duration",{label:"Duration"})}

                    ${i.renderField(this,"value_tween.ease",{label:"Easing"})}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                        <!--
                            "track" always applies (it covers whichever value
                            representation the current track type has: gauge/shaped
                            fill, or pills opacity).
                            "markers" is hidden in shaped mode, which never renders them.
                        -->
                        ${i.renderField(this,"value_tween.targets.track",{label:"Track"})}

                        ${e!=="shaped"?i.renderField(this,"value_tween.targets.markers",{label:"Markers"}):""}
                    </lcards-grid-layout>
            </lcards-form-section>

            <!-- Live Drag-Value Badge -->
            ${this._renderDragBadgeConfiguration()}

            <!-- Color-Coded Ranges -->
            ${this._renderRangesConfiguration()}
        `}_renderDragBadgeConfiguration(){const t=this.config?.drag_badge?.enabled===true,e=this.config?.drag_badge?.background?.enabled!==false,a=this.config?.drag_badge?.border?.enabled!==false,r=this.config?.drag_badge?.release?.behavior??"fade";return this._pathApplies("drag_badge.enabled")?o`
            <lcards-form-section
                header="Live Value Badge"
                description="Floating badge that follows the drag position while dragging; shows the value before it's committed to the entity, like Home Assistant's native slider drag indicator."
                icon="mdi:tooltip-text"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${i.renderField(this,"drag_badge.enabled",{label:"Enable Value Badge"})}

                ${t?o`
                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"drag_badge.format.decimals",{label:"Decimal Places",helper:"Leave blank for locale-default formatting"})}
                        ${i.renderField(this,"drag_badge.format.show_unit",{label:"Show Unit"})}
                    </lcards-grid-layout>
                    ${i.renderField(this,"drag_badge.format.unit",{label:"Unit Override",helper:"Leave blank to use the track's display unit"})}

                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"drag_badge.font_size",{label:"Font Size (px)"})}
                        ${i.renderField(this,"drag_badge.offset.x",{label:"Offset X (px)"})}
                    </lcards-grid-layout>
                    ${i.renderField(this,"drag_badge.offset.y",{label:"Offset Y (px)",helper:"Default anchor is above the track (horizontal) or beside it (vertical)"})}

                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="drag_badge.color"
                        header="Badge Text Colour"
                        description="State-based colour of the badge text"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    ${i.renderField(this,"drag_badge.background.enabled",{label:"Show Background"})}
                    ${e?o`
                        <lcards-color-section-v2
                            .editor=${this}
                            .entityId=${this.config?.entity||""}
                            basePath="drag_badge.background.color"
                            header="Badge Background Colour"
                            description="State-based colour of the badge background chip"
                            .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                            ?allowCustomStates=${true}
                            ?expanded=${false}>
                        </lcards-color-section-v2>
                    `:""}

                    ${i.renderField(this,"drag_badge.border.enabled",{label:"Show Border"})}
                    ${a?o`
                        ${i.renderField(this,"drag_badge.border.width",{label:"Border Width (px)"})}
                        <lcards-color-section-v2
                            .editor=${this}
                            .entityId=${this.config?.entity||""}
                            basePath="drag_badge.border.color"
                            header="Badge Border Colour"
                            description="State-based colour of the badge border"
                            .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                            ?allowCustomStates=${true}
                            ?expanded=${false}>
                        </lcards-color-section-v2>
                    `:""}

                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"drag_badge.release.behavior",{label:"Release Behaviour",helper:"What happens when you let go, before the entity commit. Always instant when reduced-motion is enabled."})}
                        ${r==="fade"?i.renderField(this,"drag_badge.release.duration",{label:"Fade Duration"}):""}
                    </lcards-grid-layout>
                `:""}
            </lcards-form-section>
        `:o``}_renderRangesConfiguration(){const t=this.config?.style?.ranges||[],e=this._getSliderState().trackType;return o`
            <lcards-form-section
                header="Ranges &amp; Value Markers"
                description="Colour-coded bands and live-value indicators on the track"
                icon="mdi:palette"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message
                    type="info"
                    message="Bands colour a fixed part of the track. Value markers follow a live attribute: an indicator in gauge mode, a pill in pills mode, a line or shape on the ring.">
                </lcards-message>

                <div class="range-list" style="display: flex; flex-direction: column; gap: 8px; margin: 16px 0;">
                    ${t.length===0?o`
                        <div style="text-align: center; padding: 32px 16px; color: var(--secondary-text-color);">
                            <ha-icon icon="mdi:palette-outline" style="font-size: 48px; opacity: 0.3; display: block; margin: 0 auto 12px;"></ha-icon>
                            <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 4px;">No ranges defined</div>
                            <div>Add a band range or a value marker</div>
                        </div>
                    `:o`
                        ${t.map((a,r)=>this._renderRangeItem(a,r,e))}
                    `}
                </div>

                <!-- Add Buttons -->
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <ha-button @click=${()=>this._addBandRange()}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Band Range
                    </ha-button>
                    <ha-button @click=${()=>this._addMarkerRange()}>
                        <ha-icon icon="mdi:map-marker-plus" slot="start"></ha-icon>
                        Add Value Marker
                    </ha-button>
                </div>
            </lcards-form-section>
        `}_renderRangeItem(t,e,a="pills"){const r=`style.ranges.${e}`,s=this._expandedRanges[e]||false,n="value"in t,c=n?`Marker: ${String(t.value).substring(0,40)}`:`Band: ${t.min??0} – ${t.max??100}`,l="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;",d="display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; user-select: none; background: var(--secondary-background-color);",p=`color: ${typeof t.color=="string"&&t.color||"var(--primary-color)"}; --mdc-icon-size: 24px;`,g="flex: 1; min-width: 0;",v="font-weight: var(--ha-font-weight-medium); font-size: var(--ha-font-size-m);",S="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-top: 2px;",C=`font-size: var(--ha-font-size-xs); font-weight: var(--ha-font-weight-bold); letter-spacing: 0.5px; padding: 2px 6px; border-radius: 4px; background: ${n?"var(--info-color, #4fc3f7)":"var(--success-color, #4caf50)"}22; color: ${n?"var(--info-color, #4fc3f7)":"var(--success-color, #4caf50)"};`,M="display: flex; gap: 4px; align-items: center;",F=`transition: transform 0.2s;${s?" transform: rotate(180deg);":""}`;return o`
            <div class="range-item" style="${l}">
                <!-- Range Header -->
                <div class="range-header" style="${d}" @click=${()=>this._toggleRangeExpanded(e)}>
                    <ha-icon style="${p}" icon="${n?"mdi:map-marker":"mdi:chart-box"}"></ha-icon>

                    <div style="${g}">
                        <div style="${v}">
                            ${n?"Value Marker":"Band Range"} ${e+1}
                            <span style="${C}">${n?"MARKER":"BAND"}</span>
                        </div>
                        <div style="${S}">${c}</div>
                    </div>

                    <div style="${M}">
                        <ha-icon-button
                            @click=${z=>this._deleteRange(z,e)}
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                        </ha-icon-button>
                    </div>

                    <ha-icon style="${F}" icon="mdi:chevron-down"></ha-icon>
                </div>

                <!-- Expanded Content -->
                ${s?o`
                    <div style="${"padding: 16px; border-top: 1px solid var(--divider-color); display: flex; flex-direction: column; gap: 12px;"}">
                        ${n?this._renderMarkerRangeContent(t,r,a):this._renderBandRangeContent(t,r,a)}
                    </div>
                `:""}
            </div>
        `}_renderBandRangeContent(t,e,a="gauge"){const r=a==="pills"?"Gauge mode only. In pills mode use Track Settings › Appearance › Unfilled Opacity instead.":a==="shaped"||a==="ring"?"Opacity (0–1, default: 1)":"Background opacity (0–1, default: 0.3)";return o`
            <lcards-grid-layout columns="2">
                ${i.renderField(this,`${e}.min`,{label:"Min Value",helper:"Range start (in display space)"})}
                ${i.renderField(this,`${e}.max`,{label:"Max Value",helper:"Range end (in display space)"})}
            </lcards-grid-layout>

            <lcards-color-section-v2
                .editor=${this}
                .entityId=${this.config?.entity||""}
                basePath="${e}.color"
                header="Band Colour"
                description="State-based background colour for this zone"
                .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                ?allowCustomStates=${true}
                ?expanded=${true}>
            </lcards-color-section-v2>

            ${i.renderField(this,`${e}.opacity`,{label:"Opacity",helper:r})}
        `}_renderMarkerRangeContent(t,e,a){const r=a==="gauge",s=a==="ring",n=a==="pills";if(a==="shaped")return o`
                ${i.renderField(this,`${e}.value`,{label:"Marker Value / Template"})}
                <lcards-message type="info"
                    message="The shaped component doesn't draw value markers. Switch to a gauge, pills or ring style to see them.">
                </lcards-message>
            `;if(s)return this._renderRingMarkerContent(e);const c=this._expandedRanges[`${e}_ind`]||false,l=this._expandedRanges[`${e}_pill`]||false;return o`
            <!-- Value template -->
            ${i.renderField(this,`${e}.value`,{label:"Marker Value / Template",helper:'Template resolving to a position on the track. Examples: {entity.attributes.current_temperature}, {states.sensor.outdoor_temp.state}, [[[return hass.states["sensor.x"].state]]], {datasource:name}'})}

            ${n?o`
                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="${e}.color"
                    header="Pill Highlight Colour"
                    description="State-based colour used to highlight this marker pill"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>
            `:""}

            <!-- Indicator shape settings (gauge mode) -->
            ${r?o`<lcards-form-section
                header="Indicator Shape"
                description="Gauge mode: shape used for this marker. Falls back to the global gauge indicator settings if not set."
                icon="mdi:map-marker"
                ?expanded=${c}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${d=>{this._expandedRanges[`${e}_ind`]=d.detail.expanded,this.requestUpdate()}}>


                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${e}.indicator.type`,{label:"Shape",helper:"Defaults to style.gauge.indicator.type"})}

                    ${i.renderField(this,`${e}.indicator.rotation`,{label:"Rotation (°)",helper:"Rotation in degrees"})}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${e}.indicator.size.width`,{label:"Width (px)",helper:"Indicator width"})}
                    ${i.renderField(this,`${e}.indicator.size.height`,{label:"Height (px)",helper:"Indicator height"})}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${e}.indicator.offset.x`,{label:"Offset X (px)"})}
                    ${i.renderField(this,`${e}.indicator.offset.y`,{label:"Offset Y (px)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="${e}.indicator.color"
                    header="Indicator Colour"
                    description="State-based colour of the indicator shape. Fallback: style.gauge.marker_indicator.color → white"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${e}.indicator.border.enabled`,{value:this._getConfigValue(`${e}.indicator.border.enabled`)===true,label:"Show Border",helper:"Outline border on the indicator shape"})}
                    ${i.renderField(this,`${e}.indicator.border.width`,{label:"Border Width (px)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="${e}.indicator.border.color"
                    header="Border Colour"
                    description="State-based colour of the indicator border"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>`:""}

            <!-- Pill style settings (pills mode) -->
            ${n?o`<lcards-form-section
                header="Pill Marker Style"
                description="Pills mode: how the highlighted pill looks."
                icon="mdi:pill"
                ?expanded=${l}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${d=>{this._expandedRanges[`${e}_pill`]=d.detail.expanded,this.requestUpdate()}}>


                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${e}.pill_style.stroke`,{label:"Show Outline",helper:"Draw a border on the marker pill to distinguish it from neighbours"})}
                    ${i.renderField(this,`${e}.pill_style.stroke_width`,{label:"Outline Width (px)",helper:"Border thickness (default: 2)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="${e}.pill_style.stroke_color"
                    header="Outline Colour"
                    description="State-based outline colour. Falls back to the pill fill colour (Pill Highlight Colour above) if unset."
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>`:""}

            ${this._renderMarkerLabelSection(e)}
        `}_renderMarkerLabelSection(t){const e=this._expandedRanges[`${t}_label`]||false,a=this._getSliderState().trackType==="ring";return o`
            <!-- Label settings (optional text caption) -->
            <lcards-form-section
                header="Label"
                description="${a?"Optional text caption outside the ring, beyond the marker":"Optional text caption shown next to the marker (gauge mode) or highlighted pill (pills mode)"}"
                icon="mdi:tag-text"
                ?expanded=${e}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${r=>{this._expandedRanges[`${t}_label`]=r.detail.expanded,this.requestUpdate()}}>

                ${i.renderField(this,`${t}.label.text`,{label:"Label Text",helper:"Static text or a template: {entity.attributes.x} / {states.entity_id.state} tokens, {{ Jinja2 }}, [[[ JS ]]], or {datasource:name} are all supported."})}

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${t}.label.font_size`,{label:"Font Size (px)",helper:a?"Default 12px on the ring":"Defaults to the gauge tick-label size (14px)"})}
                    ${i.renderField(this,`${t}.label.offset.x`,{label:"Offset X (px)"})}
                </lcards-grid-layout>
                ${i.renderField(this,`${t}.label.offset.y`,{label:"Offset Y (px)"})}

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="${t}.label.color"
                    header="Label Colour"
                    description="State-based colour of the label text"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>
        `}_renderRingMarkerContent(t){const e=this._expandedRanges[`${t}_ind`]??true;return o`
            ${i.renderField(this,`${t}.value`,{label:"Marker Value / Template",helper:"Template resolving to a position on the ring. Examples: {entity.attributes.current_temperature}, {states.sensor.outdoor_temp.state}, {datasource:name}"})}

            <lcards-form-section
                header="Marker Shape"
                description="Line (default) across the ring, triangle pointing at it, or a dot"
                icon="mdi:map-marker"
                ?expanded=${e}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${a=>{this._expandedRanges[`${t}_ind`]=a.detail.expanded,this.requestUpdate()}}>

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${t}.indicator.type`,{label:"Shape",helper:"line (default), triangle or round"})}
                    ${i.renderField(this,`${t}.indicator.align`,{label:"Anchor",helper:"start = inner edge, center = band, end = outer edge"})}
                    ${i.renderField(this,`${t}.indicator.size.width`,{label:"Width (px)",helper:"Across the ring (a dot: its diameter)"})}
                    ${i.renderField(this,`${t}.indicator.size.height`,{label:"Length (px)",helper:"Along the radius (line, triangle)"})}
                    ${i.renderField(this,`${t}.indicator.offset.y`,{label:"Radial Offset (px)",helper:"Positive moves it outward"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="${t}.indicator.color"
                    header="Marker Colour"
                    description="State-based colour of the marker"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,`${t}.indicator.border.enabled`,{value:this._getConfigValue(`${t}.indicator.border.enabled`)===true,label:"Show Border",helper:"Outline on a triangle or dot"})}
                    ${i.renderField(this,`${t}.indicator.border.width`,{label:"Border Width (px)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="${t}.indicator.border.color"
                    header="Border Colour"
                    .suggestedStates=${["default","active","inactive","unavailable"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            ${this._renderMarkerLabelSection(t)}
        `}_toggleRangeExpanded(t){this._expandedRanges[t]=!this._expandedRanges[t],this.requestUpdate()}_addBandRange(){const t=this.config?.style?.ranges||[],e={min:0,max:100,color:"var(--primary-color)",opacity:.3};this._updateConfig({style:{...this.config.style,ranges:[...t,e]}}),this._expandedRanges[t.length]=true,this.requestUpdate()}_addMarkerRange(){const t=this.config?.style?.ranges||[],e={value:"",color:"var(--warning-color)"};this._updateConfig({style:{...this.config.style,ranges:[...t,e]}}),this._expandedRanges[t.length]=true,this.requestUpdate()}_deleteRange(t,e){t.stopPropagation(),t.preventDefault();const r=(this.config?.style?.ranges||[]).filter((s,n)=>n!==e);this._updateConfig({style:{...this.config.style,ranges:r}})}_renderPillsConfiguration(){return o`
            <lcards-form-section
                header="Pills Settings"
                description="Segment configuration and appearance"
                icon="mdi:view-sequential"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="1">
                    ${i.renderField(this,"style.track.segments.count",{label:"Segment Count",helper:"Number of pill segments"})}

                    ${i.renderField(this,"style.track.segments.gap",{label:"Gap Size (px)",helper:"Space between segments"})}

                    ${i.renderField(this,"style.track.segments.shape.radius",{label:"Border Radius (px)",helper:"Roundness of pill corners"})}

                    ${i.renderField(this,"style.track.segments.size.height",{label:"Pill Height (px)",helper:"Height of each pill"})}
                </lcards-grid-layout>

            </lcards-form-section>

            <!-- Opacity Settings -->
            <lcards-form-section
                header="Appearance"
                description="Opacity for filled and unfilled pills"
                icon="mdi:opacity"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <!-- Gradient colours — state-based pickers support match-light, active/inactive, etc. -->
                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.track.segments.gradient.start"
                    header="Gradient Start Colour"
                    description="State-based colour at minimum value (left/bottom)"
                    .suggestedStates=${["default","active","inactive","unavailable"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.track.segments.gradient.end"
                    header="Gradient End Colour"
                    description="State-based colour at maximum value (right/top)"
                    .suggestedStates=${["default","active","inactive","unavailable"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="1">
                    ${i.renderField(this,"style.track.segments.appearance.unfilled.opacity",{label:"Unfilled Opacity",helper:"Opacity for unfilled pills (0-1, default: 0.2)"})}

                    ${i.renderField(this,"style.track.segments.appearance.filled.opacity",{label:"Filled Opacity",helper:"Opacity for filled pills (0-1, default: 1.0)"})}
                </lcards-grid-layout>
            </lcards-form-section>
        `}_renderGaugeConfiguration(){return o`
            <!-- Progress Bar -->
            <lcards-form-section
                header="Progress Bar"
                description="Fill bar and background track"
                icon="mdi:progress-check"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <!-- Progress Bar Fill subsection -->
                <lcards-form-section
                    header="Progress Bar Fill"
                    description="Current value indicator bar"
                    icon="mdi:progress-check"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <!-- Layout: height, alignment, layer -->
                    <lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.progress_bar.height",{label:"Height",helper:"Cross-sectional thickness (width in vertical, height in horizontal)"})}
                        ${i.renderField(this,"style.gauge.progress_bar.align",{label:"Alignment",helper:"Cross-sectional alignment"})}
                        ${i.renderField(this,"style.gauge.progress_bar.layer",{label:"Layer",helper:"Render behind or in front of tick marks"})}
                    </lcards-grid-layout>

                    <!-- Fill radius: per-end controls (start = left/bottom, end = right/top) -->
                    ${m(this,"style.gauge.progress_bar.radius","Fill radius",o`<lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.progress_bar.radius.start",{label:"Radius Start",helper:"Fill bar start-end radius: left (horizontal) or bottom (vertical)"})}
                        ${i.renderField(this,"style.gauge.progress_bar.radius.end",{label:"Radius End",helper:"Fill bar end radius: right (horizontal) or top (vertical)"})}
                    </lcards-grid-layout>`)}

                    <!-- Padding -->
                    <lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.progress_bar.padding.top",{label:"Padding Top",helper:"Top padding in pixels"})}
                        ${i.renderField(this,"style.gauge.progress_bar.padding.right",{label:"Padding Right",helper:"Right padding in pixels"})}
                        ${i.renderField(this,"style.gauge.progress_bar.padding.bottom",{label:"Padding Bottom",helper:"Bottom padding in pixels"})}
                        ${i.renderField(this,"style.gauge.progress_bar.padding.left",{label:"Padding Left",helper:"Left padding in pixels"})}
                    </lcards-grid-layout>

                    <!-- Fill colour -->
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="style.gauge.progress_bar.color"
                        header="Progress Bar Colour"
                        description="State-based colour for the filled progress bar"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                </lcards-form-section>

                <!-- Background Track subsection -->
                <lcards-form-section
                    header="Background Track"
                    description="Optional track drawn behind the fill bar"
                    icon="mdi:rectangle-outline"
                    ?expanded=${false}
                    ?outlined=${true}
                    headerLevel="5">

                    <!-- Layout: thickness, extent min/max -->
                    <lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.progress_bar.background.height",{label:"Thickness",helper:"Background track cross-section. Defaults to the fill bar height."})}
                        ${i.renderField(this,"style.gauge.progress_bar.background.min",{label:"Start Value",helper:"Value where the background track starts. Defaults to control.min."})}
                        ${i.renderField(this,"style.gauge.progress_bar.background.max",{label:"End Value",helper:"Value where the background track ends. Defaults to control.max."})}
                    </lcards-grid-layout>

                    <!-- Background radius: per-end controls -->
                    ${m(this,"style.gauge.progress_bar.background.radius","Background radius",o`<lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.progress_bar.background.radius.start",{label:"Radius Start",helper:"Background start-end radius: left (horizontal) or bottom (vertical). Defaults to fill radius."})}
                        ${i.renderField(this,"style.gauge.progress_bar.background.radius.end",{label:"Radius End",helper:"Background end radius: right (horizontal) or top (vertical). Defaults to fill radius."})}
                    </lcards-grid-layout>`)}

                    <!-- Background colour -->
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="style.gauge.progress_bar.background.color"
                        header="Background Track Colour"
                        description="No colour = no background track is drawn"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                </lcards-form-section>
            </lcards-form-section>

            <!-- Tick Marks & Scale with INLINE COLOR -->
            <lcards-form-section
                header="Tick Marks & Scale"
                description="Major and minor tick marks"
                icon="mdi:ruler"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <!-- Major Ticks Subsection -->
                <lcards-form-section
                    header="Major Tick Marks"
                    description="Primary scale marks"
                    icon="mdi:format-list-bulleted"
                    ?expanded=${true}
                    ?outlined=${false}
                    headerLevel="5">

                    <lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.scale.tick_marks.major.enabled",{label:"Show Major Ticks"})}

                        ${i.renderField(this,"style.gauge.scale.tick_marks.major.interval",{label:"Interval",helper:"Value interval between major ticks"})}

                        ${i.renderField(this,"style.gauge.scale.tick_marks.major.width",{label:"Line Width",helper:"Major tick line width in pixels"})}
                    </lcards-grid-layout>
                </lcards-form-section>

                <!-- Minor Ticks Subsection -->
                <lcards-form-section
                    header="Minor Tick Marks"
                    description="Secondary scale marks"
                    icon="mdi:format-list-bulleted-square"
                    ?expanded=${false}
                    ?outlined=${false}
                    headerLevel="5">

                    <lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.scale.tick_marks.minor.enabled",{label:"Show Minor Ticks"})}

                        ${i.renderField(this,"style.gauge.scale.tick_marks.minor.interval",{label:"Interval",helper:"Value interval between minor ticks"})}

                        ${i.renderField(this,"style.gauge.scale.tick_marks.minor.height",{label:"Height",helper:"Minor tick height in pixels"})}

                        ${i.renderField(this,"style.gauge.scale.tick_marks.minor.width",{label:"Line Width",helper:"Minor tick line width in pixels"})}
                    </lcards-grid-layout>
                </lcards-form-section>

                <!-- State-aware color sections for ticks -->
                ${this._pathApplies("style.gauge.scale.tick_marks.major.color")?o`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.gauge.scale.tick_marks.major.color"
                    header="Major Tick Colours"
                    description="State-based colours for major tick marks - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>`:""}

                ${this._pathApplies("style.gauge.scale.tick_marks.minor.color")?o`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.gauge.scale.tick_marks.minor.color"
                    header="Minor Tick Colours"
                    description="State-based colours for minor tick marks - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>`:""}

                <!-- Scale Labels Subsection with INLINE COLOR -->
                ${this._pathApplies("style.gauge.scale.labels.enabled")?o`<lcards-form-section
                    header="Scale Labels"
                    description="Numeric labels on scale"
                    icon="mdi:format-text"
                    ?expanded=${false}
                    ?outlined=${false}
                    headerLevel="5">

                    <lcards-grid-layout>
                        ${i.renderField(this,"style.gauge.scale.labels.enabled",{label:"Show Scale Labels"})}

                        ${i.renderField(this,"style.gauge.scale.labels.show_unit",{label:"Show Unit",helper:"Show unit suffix on labels. Disable to hide even when entity has a unit."})}

                        ${i.renderField(this,"style.gauge.scale.labels.unit",{label:"Unit",helper:"Unit to append to values (e.g. °C, %, W). Leave empty to use entity unit."})}

                        ${i.renderField(this,"style.gauge.scale.labels.font_size",{label:"Font Size",helper:"Label font size in pixels"})}

                        ${i.renderField(this,"style.gauge.scale.labels.padding",{label:"Padding",helper:"Space between tick and label in pixels"})}

                        ${i.renderField(this,"style.gauge.scale.labels.align",{label:"Label position",helper:"Beside the ticks, or at the far edge of the track"})}
                    </lcards-grid-layout>

                    <!-- State-aware label colors -->
                    ${this._pathApplies("style.gauge.scale.labels.color")?o`<lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="style.gauge.scale.labels.color"
                        header="Label Colours"
                        description="State-based colours for scale numeric labels - supports custom states"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>`:""}
                </lcards-form-section>`:""}
            </lcards-form-section>

            <!-- Value Indicator with INLINE COLORS -->
            <lcards-form-section
                header="Value Indicator"
                description="Current value marker (optional)"
                icon="mdi:arrow-up-bold"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${i.renderField(this,"style.gauge.indicator.enabled",{label:"Show Indicator",helper:"Display a marker at the current value"})}

                ${i.renderField(this,"style.gauge.indicator.type",{label:"Indicator Type",helper:"line: rectangle, round: ellipse/circle, triangle: rotatable triangle"})}

                ${i.renderField(this,"style.gauge.indicator.size.width",{label:"Width",helper:"Indicator width in pixels (or rx for round type)"})}

                ${i.renderField(this,"style.gauge.indicator.size.height",{label:"Height",helper:"Indicator height in pixels (or ry for round type)"})}

                ${i.renderField(this,"style.gauge.indicator.rotation",{label:"Rotation",helper:"Rotation angle in degrees (for triangle type, -180 to 180)"})}

                ${i.renderField(this,"style.gauge.indicator.offset.x",{label:"Offset X",helper:"Horizontal offset from progress bar end (pixels)"})}

                ${i.renderField(this,"style.gauge.indicator.offset.y",{label:"Offset Y",helper:"Vertical offset from progress bar end (pixels)"})}

                ${i.renderField(this,"style.gauge.indicator.border.enabled",{label:"Show Border",helper:"Add border around indicator"})}

                ${i.renderField(this,"style.gauge.indicator.border.width",{label:"Border Width",helper:"Border width in pixels"})}

                <!-- INLINE: Indicator colors -->
                ${this._pathApplies("style.gauge.indicator.color")?o`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.gauge.indicator.color"
                    header="Indicator Colour"
                    description="State-based colour of value indicator"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>`:""}

                ${this._pathApplies("style.gauge.indicator.border.color")?o`<lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.gauge.indicator.border.color"
                    header="Indicator Border Colour"
                    description="State-based colour of indicator border"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>`:""}
            </lcards-form-section>
        `}_ringScaleShown(t){const e=this._getConfigValue?.(t);return!!e&&typeof e=="object"&&e.enabled!==false}_renderRingConfiguration(){return o`
            <lcards-form-section
                header="Ring"
                description="Arc angles (0 = top, clockwise), thickness and ends"
                icon="mdi:circle-slice-7"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="2">
                    ${i.renderField(this,"style.ring.start_angle",{label:"Start Angle",helper:"Where the minimum sits (default -135)"})}
                    ${i.renderField(this,"style.ring.end_angle",{label:"End Angle",helper:"Where the maximum sits (default 135); equal to start = full ring"})}
                    ${i.renderField(this,"style.ring.thickness",{label:"Thickness",helper:"Percent of the diameter (12%) or pixels (14)"})}
                    ${i.renderField(this,"style.ring.cap",{label:"Arc Ends"})}
                    ${i.renderField(this,"style.ring.focus_ring",{label:"Show Focus Outline",helper:"Outline while focused from the keyboard (off by default)"})}
                </lcards-grid-layout>
            </lcards-form-section>

            <lcards-form-section
                header="Colours"
                description="Value arc and track colours"
                icon="mdi:water"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.ring.fill.color"
                    header="Value Arc Colour"
                    description="State-based colour of the value arc"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.ring.track.color"
                    header="Track Colour"
                    description="State-based colour of the unfilled ring"
                    .suggestedStates=${["default","active","inactive","unavailable"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <lcards-form-section
                header="Scale"
                description="Ticks and value labels outside the ring (the same settings as the gauge scale)"
                icon="mdi:ruler"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message type="info"
                    message="A tick level or the labels show once one of their settings is set. Labels sit at the major tick interval.">
                </lcards-message>

                <lcards-form-section header="Major Ticks" icon="mdi:format-line-weight" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"style.ring.scale.tick_marks.major.enabled",{label:"Show",value:this._ringScaleShown("style.ring.scale.tick_marks.major")})}
                        ${i.renderField(this,"style.ring.scale.tick_marks.major.interval",{label:"Interval",helper:"Value units (default 10)"})}
                        ${i.renderField(this,"style.ring.scale.tick_marks.major.height",{label:"Length (px)"})}
                        ${i.renderField(this,"style.ring.scale.tick_marks.major.width",{label:"Width (px)"})}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="style.ring.scale.tick_marks.major.color"
                        header="Major Tick Colour"
                        .suggestedStates=${["default","active","inactive","unavailable"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                <lcards-form-section header="Minor Ticks" icon="mdi:format-line-style" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"style.ring.scale.tick_marks.minor.enabled",{label:"Show",value:this._ringScaleShown("style.ring.scale.tick_marks.minor")})}
                        ${i.renderField(this,"style.ring.scale.tick_marks.minor.interval",{label:"Interval",helper:"Value units (default 2)"})}
                        ${i.renderField(this,"style.ring.scale.tick_marks.minor.height",{label:"Length (px)"})}
                        ${i.renderField(this,"style.ring.scale.tick_marks.minor.width",{label:"Width (px)"})}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="style.ring.scale.tick_marks.minor.color"
                        header="Minor Tick Colour"
                        .suggestedStates=${["default","active","inactive","unavailable"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                <lcards-form-section header="Labels" icon="mdi:numeric" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"style.ring.scale.labels.enabled",{label:"Show",value:this._ringScaleShown("style.ring.scale.labels")})}
                        ${i.renderField(this,"style.ring.scale.labels.show_unit",{label:"Show Unit"})}
                        ${i.renderField(this,"style.ring.scale.labels.unit",{label:"Unit Override"})}
                        ${i.renderField(this,"style.ring.scale.labels.font_size",{label:"Font Size (px)"})}
                        ${i.renderField(this,"style.ring.scale.labels.padding",{label:"Gap (px)"})}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${this.config?.entity||""}
                        basePath="style.ring.scale.labels.color"
                        header="Label Colour"
                        .suggestedStates=${["default","active","inactive","unavailable"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                ${i.renderField(this,"style.ring.padding",{label:"Outside Padding (px)",helper:"Room outside the ring for the scale and marker labels; empty = sized automatically"})}
            </lcards-form-section>
        `}_renderShapedConfiguration(){const e=(this.config?.style?.track?.orientation||"vertical")==="vertical";return o`
            <!-- Shape Type -->
            <lcards-form-section
                header="Shape"
                description="Geometry used to clip the slider fill"
                icon="mdi:shape"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${i.renderField(this,"style.shaped.type",{label:"Shape Type",helper:"lozenge (pill), rect, rounded, diamond, hexagon, polygon, path"})}

                ${i.renderField(this,"style.shaped.radius",{label:"Corner Radius (px)",helper:"Override auto radius: lozenge defaults to min(w,h)/2, rounded defaults to 8"})}

                ${i.renderField(this,"style.shaped.polygon.points",{label:"Polygon points",helper:"A list of [x, y] pairs from 0 to 1, across and down the shape"})}

                ${i.renderField(this,"style.shaped.path.d",{label:"SVG path",helper:"The path's d attribute, absolute coordinates"})}

                ${i.renderField(this,"style.shaped.path.translate",{label:"Relative to the shape",helper:"Move the path to the shape body's origin"})}
            </lcards-form-section>

            <!-- Fill & Background Colors -->
            <lcards-form-section
                header="Colours"
                description="Fill and background colours for the shape interior"
                icon="mdi:water"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.shaped.fill.color"
                    header="Fill Colour"
                    description="State-based colour of the value fill (the filled portion)"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.shaped.track.background"
                    header="Background Colour"
                    description="State-based colour of the empty (unfilled) interior of the shape"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Label Band Sizes -->
            <lcards-form-section
                header="Label Bands"
                description="Pixels reserved outside the shape body for text fields"
                icon="mdi:format-text-rotation-none"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${e?o`
                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"style.shaped.text_bands.top.size",{label:"Top Band (px)",helper:"Space above shape: typically for value label"})}
                        ${i.renderField(this,"style.shaped.text_bands.bottom.size",{label:"Bottom Band (px)",helper:"Space below shape: typically for name label"})}
                    </lcards-grid-layout>
                `:o`
                    <lcards-grid-layout columns="2">
                        ${i.renderField(this,"style.shaped.text_bands.left.size",{label:"Left Band (px)",helper:"Space to the left of the shape"})}
                        ${i.renderField(this,"style.shaped.text_bands.right.size",{label:"Right Band (px)",helper:"Space to the right of the shape"})}
                    </lcards-grid-layout>
                `}

                <lcards-message type="info"
                    message="Text fields go in these bands by default. To put one inside the shape, set its zone to Track (inner) on the Text Fields tab.">
                </lcards-message>
            </lcards-form-section>
        `}_renderTextTab(){const t=this.config?.text||{},e=this.config?.style?.border||{},a=h(n=>n?.size??n?.width??0,"getBorderSize"),r={},s=this.config?.component||"default";if(s==="ring")r.label="Label (above the value)",r.value="Value (middle)",r.sublabel="Sublabel (below the value)",r.center="Centre (whole inner area)";else if(s==="shaped"){const n=this.config?.style?.shaped?.text_bands||{};(this.config?.style?.track?.orientation??"vertical")==="horizontal"?((n.left?.size??60)>0&&(r.left="Left Band"),(n.right?.size??60)>0&&(r.right="Right Band")):((n.top?.size??36)>0&&(r.top="Top Band"),(n.bottom?.size??36)>0&&(r.bottom="Bottom Band"))}else e.left?.enabled&&a(e.left)>0&&(r.left="Left Border"),e.right?.enabled&&a(e.right)>0&&(r.right="Right Border"),e.top?.enabled&&a(e.top)>0&&(r.top="Top Border"),e.bottom?.enabled&&a(e.bottom)>0&&(r.bottom="Bottom Border");r.track="Track (inner)";for(const n of Object.keys(this.config?.zones||{}))r[n]||(r[n]=n.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase()));return o`
            <lcards-multi-text-editor-v2
                .editor=${this}
                .text=${t}
                .hass=${this.hass}
                .availableZones=${r}
                @text-changed=${n=>{this.config={...this.config,text:n.detail.value},this._updateConfig(this.config,"visual")}}>
            </lcards-multi-text-editor-v2>
        `}_renderBorderRadiusSection(){const t=this.config?.style?.border?.radius,e=typeof t=="object"&&t!==null,a=h(l=>l==null?"":String(l),"toStr"),r=h(l=>{if(!l||!l.trim())return;const d=l.trim(),u=parseFloat(d);return!isNaN(u)&&String(u)===d?u:d},"parseVal"),s=h(l=>{const d=r(l.target.value);this._setConfigValue("style.border.radius",d)},"handleUniform"),n=h((l,d)=>{const u=r(d.target.value),p=this.config?.style?.border?.radius,g=typeof p=="object"&&p!==null?{...p}:{top_left:0,top_right:0,bottom_right:0,bottom_left:0};u===void 0?delete g[l]:g[l]=u,this._setConfigValue("style.border.radius",g)},"handleCorner"),c=h(l=>{const d=l.detail.value;if(d&&!e){const u=t,p=typeof u=="number"?u:typeof u=="string"&&parseFloat(u)||0;this._setConfigValue("style.border.radius",{top_left:p,top_right:p,bottom_right:p,bottom_left:p})}else if(!d&&e){const u=Object.values(t).map(g=>typeof g=="number"?g:parseFloat(g)||0).filter(g=>!isNaN(g)),p=u.length?Math.round(u.reduce((g,v)=>g+v,0)/u.length):0;this._setConfigValue("style.border.radius",p||void 0)}},"handleModeToggle");return o`
            <lcards-form-section
                header="Corner Radius"
                description="Round the card corners: clips all borders and content uniformly"
                icon="mdi:rounded-corner"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message
                    type="info"
                    message="Rounds the whole card: a number (12), a size (12px), a CSS variable, or each corner on its own for LCARS end-caps.">
                </lcards-message>

                ${m(this,"style.border.radius","Corner radius",o`
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{boolean:{}}}
                    .value=${e}
                    .label=${"Per-Corner Radius"}
                    @value-changed=${c}>
                </ha-selector>

                ${e?o`
                    <lcards-grid-layout>
                        <ha-input
                            label="Top Left"
                            .value=${a(t?.top_left)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("top_left",l)}>
                        </ha-input>
                        <ha-input
                            label="Top Right"
                            .value=${a(t?.top_right)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("top_right",l)}>
                        </ha-input>
                        <ha-input
                            label="Bottom Left"
                            .value=${a(t?.bottom_left)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("bottom_left",l)}>
                        </ha-input>
                        <ha-input
                            label="Bottom Right"
                            .value=${a(t?.bottom_right)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("bottom_right",l)}>
                        </ha-input>
                    </lcards-grid-layout>
                `:o`
                    <ha-input
                        label="Radius"
                        .value=${a(t)}
                        hint="Number (12), px (12px), rem (0.75rem), or CSS var: var(--ha-card-border-radius)"
                        helperPersistent
                        @change=${s}>
                    </ha-input>
                `}
                `)}
            </lcards-form-section>
        `}_renderBordersTab(){return o`
            <lcards-message
                type="info"
                message="Configure SVG border caps (left, top, right, bottom) with sizes and state-based colors.">
            </lcards-message>

            <!-- Corner Radius -->
            ${this._renderBorderRadiusSection()}

            <!-- Left Border -->
            <lcards-form-section
                header="Left Border"
                description="Left border cap configuration"
                icon="mdi:border-left"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${i.renderField(this,"style.border.left.enabled",{label:"Enabled",helper:"Show left border cap"})}

                    ${i.renderField(this,"style.border.left.size",{label:"Size (px)",helper:"Border width in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.border.left.color"
                    header="Left Border Colours"
                    description="State-based colours for left border - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Top Border -->
            <lcards-form-section
                header="Top Border"
                description="Top border cap configuration"
                icon="mdi:border-top"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${i.renderField(this,"style.border.top.enabled",{label:"Enabled",helper:"Show top border cap"})}

                    ${i.renderField(this,"style.border.top.size",{label:"Size (px)",helper:"Border height in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.border.top.color"
                    header="Top Border Colours"
                    description="State-based colours for top border - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Right Border -->
            <lcards-form-section
                header="Right Border"
                description="Right border cap configuration"
                icon="mdi:border-right"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${i.renderField(this,"style.border.right.enabled",{label:"Enabled",helper:"Show right border cap"})}

                    ${i.renderField(this,"style.border.right.size",{label:"Size (px)",helper:"Border width in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.border.right.color"
                    header="Right Border Colours"
                    description="State-based colours for right border - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            <!-- Bottom Border -->
            <lcards-form-section
                header="Bottom Border"
                description="Bottom border cap configuration"
                icon="mdi:border-bottom"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout>
                    ${i.renderField(this,"style.border.bottom.enabled",{label:"Enabled",helper:"Show bottom border cap"})}

                    ${i.renderField(this,"style.border.bottom.size",{label:"Size (px)",helper:"Border height in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${this.config?.entity||""}
                    basePath="style.border.bottom.color"
                    header="Bottom Border Colours"
                    description="State-based colours for bottom border - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>
        `}_renderActionsTab(){return o`
            <lcards-multi-action-editor
                .hass=${this.hass}
                .actions=${{tap_action:this.config.tap_action,hold_action:this.config.hold_action,double_tap_action:this.config.double_tap_action}}
                @value-changed=${this._handleActionsChange}>
            </lcards-multi-action-editor>
        `}_handleActionsChange(t){const e=t.detail.value,a={...this.config,tap_action:e.tap_action,hold_action:e.hold_action,double_tap_action:e.double_tap_action};this._updateConfig(a)}_renderComponentOptionsTab(){const t=this.config?.component,e=this._getComponentMetadata(t);return!e?.configurableOptions||e.configurableOptions.length===0?o`
                <lcards-message
                    type="info"
                    message="No component-specific options available.">
                </lcards-message>
            `:o`
            <lcards-form-section
                header="${e.displayName||t} Options"
                description="Component-specific configuration options"
                icon="mdi:tune-variant"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message style="margin-bottom: 16px;"
                    type="info"
                    markup
                    .message=${`These options are specific to the <strong>${O(e.displayName||t)}</strong> component. Changes will only affect cards using this component.`}></lcards-message>


                ${e.configurableOptions.map(a=>this._renderComponentOption(a))}
            </lcards-form-section>
        `}_renderComponentOption(t){const{key:e,type:a,description:r,default:s}=t;if(a==="color"||t["x-ui-hints"]?.format==="color-lcards"){const n=e.split(".");let c=this.config;for(const u of n)c=c?.[u];c===void 0&&(c=s);const l=t["x-ui-hints"]?.label||this._formatOptionLabel(e),d=t["x-ui-hints"]?.helper||(s!==void 0?`${r} (default: ${s})`:r);return o`
                <div style="margin-bottom: 8px;">
                    <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); color: var(--secondary-text-color); margin-bottom: 4px; padding: 0 8px;">
                        ${l}
                    </div>
                    <lcards-color-picker
                        .hass=${this.hass}
                        .value=${String(c||"")}
                        .showPreview=${true}
                        ?allowMatchLight=${this._isLightEntity}
                        .entityId=${this.config?.entity||""}
                        @value-changed=${u=>this._handleComponentOptionChanged(e,u.detail.value)}>
                    </lcards-color-picker>
                    ${d?o`
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-top: 4px; padding: 0 8px;">
                            ${d}
                        </div>
                    `:""}
                </div>
            `}return o`
            <div style="margin-bottom: 8px;">
                ${this._renderComponentOptionField(e,t)}
            </div>
        `}_renderComponentOptionField(t,e){const a=this._getSchemaForPath;this._getSchemaForPath=s=>{if(s===t){const n=a?.call(this,s);return!V(n)&&!P(n)?e:{...e,type:n.type,...n.pattern?{pattern:n.pattern}:{},properties:n.properties,additionalProperties:n.additionalProperties,"x-ui-hints":{...e["x-ui-hints"],dynamic:true,...n["x-ui-hints"]?.template?{template:true}:{}}}}return a?.call(this,s)};const r=i.renderField(this,t);return this._getSchemaForPath=a,r}_handleComponentOptionChanged(t,e){const a=t.split("."),r={...this.config};let s=r;for(let c=0;c<a.length-1;c++){const l=a[c];if(l==="__proto__"||l==="constructor"||l==="prototype")return;s[l]||(s[l]={}),s=s[l]}const n=a[a.length-1];n==="__proto__"||n==="constructor"||n==="prototype"||(s[n]=e,this._updateConfig(r))}_formatOptionLabel(t){const e=t.split(".");return e[e.length-1].split("_").map(r=>r.charAt(0).toUpperCase()+r.slice(1)).join(" ")}_renderComponentInfo(t){const e=this._getComponentMetadata(t);if(!e)return o``;const a=e.features||[],r=e.configurableOptions||[],s=e.orientation||"auto";return o`
            <div style="margin-top: 12px; padding: 12px; background: var(--primary-background-color); border-radius: var(--ha-card-border-radius, 12px);">
                <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px; color: var(--primary-text-color); font-size: var(--ha-font-size-l);">
                    ${e.displayName||t}
                </div>
                ${e.description?o`
                    <div style="margin-bottom: 12px; font-size: var(--ha-font-size-m); color: var(--secondary-text-color);">
                        ${e.description}
                    </div>
                `:""}

                <!-- Orientation Info -->
                <div style="margin-bottom: 8px;">
                    <div style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color); margin-bottom: 6px;">
                        Orientation:
                    </div>
                    <ha-chip-set>
                        <ha-assist-chip
                            .label=${s==="auto"?"Flexible":s}
                            .filled=${true}
                            style="
                                --ha-assist-chip-filled-container-color: var(--primary-color);
                                --ha-assist-chip-label-text-color: white;
                            ">
                            <ha-icon icon="mdi:phone-rotate-landscape" slot="icon"></ha-icon>
                        </ha-assist-chip>
                    </ha-chip-set>
                </div>

                <!-- Features as chips -->
                ${a.length>0?o`
                    <div style="margin-bottom: 8px;">
                        <div style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color); margin-bottom: 6px;">
                            Features:
                        </div>
                        <ha-chip-set>
                            ${a.map(n=>o`
                                <ha-assist-chip
                                    .label=${n}
                                    .filled=${true}
                                    style="
                                        --ha-assist-chip-filled-container-color: var(--success-color, #4caf50);
                                        --ha-assist-chip-label-text-color: white;
                                    ">
                                    <ha-icon icon="mdi:check" slot="icon"></ha-icon>
                                </ha-assist-chip>
                            `)}
                        </ha-chip-set>
                    </div>
                `:""}

                <!-- Configurable Options Info -->
                ${r.length>0?o`
                    <div style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color);">
                        <ha-icon icon="mdi:tune" style="--mdc-icon-size: 16px; vertical-align: middle; margin-right: 4px;"></ha-icon>
                        <strong>${r.length}</strong> configurable option${r.length!==1?"s":""} available
                        <span style="color: var(--primary-color); font-weight: var(--ha-font-weight-medium);"> → See "Component Options" tab</span>
                    </div>
                `:""}
            </div>
        `}};h(w,"LCARdSSliderEditor");let x=w;customElements.get("lcards-slider-editor")||customElements.define("lcards-slider-editor",x);f.debug("[LCARdSSliderEditor] Standalone editor module loaded");export{x as LCARdSSliderEditor};
//# sourceMappingURL=lcards-slider-editor-ChE6pfS1.js.map
