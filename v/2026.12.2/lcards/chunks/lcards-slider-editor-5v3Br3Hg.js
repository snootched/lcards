var H=Object.defineProperty;var m=(k,t)=>H(k,"name",{value:t,configurable:true});import{l as _,i as U,g as W,b as s,a8 as G,a9 as q}from"./lcards-main-DlEgyQTM.js";import{a as X,f as Z,L as a}from"./LCARdSBaseEditor-BFBYOIyU.js";import"./lcards-color-section-v2-DWsy6TYj.js";import"./lcards-border-editor-Ckr3zxAc.js";import"./lcards-message-qHHlyaYF.js";import"./lcards-form-section-BoHXQgXq.js";import"./lcards-color-picker-CXH_Pk-k.js";import"./lcards-multi-action-editor-NGHueXlX.js";function Y(k){var r;const t=(r=k==null?void 0:k.style)==null?void 0:r.ranges,e=m(o=>o&&typeof o=="object"&&"label"in o&&(o.label===null||typeof o.label!="object"),"stray");if(!Array.isArray(t)||!t.some(e))return{config:k,changed:false};const i=t.map(o=>{if(!e(o))return o;const{label:n,...d}=o;return d});return{config:{...k,style:{...k.style,ranges:i}},changed:true}}m(Y,"dropStrayRangeLabels");const I=class I2 extends U{static get properties(){return{hass:{type:Object},displayMin:{type:Number},displayMax:{type:Number},controlMin:{type:Number},controlMax:{type:Number},orientation:{type:String},hideOrientation:{type:Boolean},invertFill:{type:Boolean},invertValue:{type:Boolean},currentValue:{type:Number},unit:{type:String},disabled:{type:Boolean},_dragging:{type:Object,state:true},_previewValue:{type:Number,state:true}}}static get styles(){return W`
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
                font-weight: 600;
                font-size: 14px;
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
                font-size: 12px;
                font-weight: 500;
                color: var(--secondary-text-color);
            }

            .range-bar-values {
                position: absolute;
                bottom: -20px;
                left: 0;
                right: 0;
                display: flex;
                justify-content: space-between;
                font-size: 11px;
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
                font-size: 13px;
                font-weight: 600;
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
                font-weight: bold;
                line-height: 1;
            }

            .direction-label {
                font-size: 10px;
                font-weight: 600;
                text-align: center;
            }

            .direction-values {
                font-size: 9px;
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
                font-size: 14px;
                font-weight: 700;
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
                font-size: 13px;
                font-weight: 600;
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
                font-size: 11px;
                font-weight: 600;
                color: var(--secondary-text-color);
                text-transform: uppercase;
            }

            .input-field {
                padding: 6px 8px;
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: 4px;
                background: var(--card-background-color);
                color: var(--primary-text-color);
                font-size: 13px;
                width: 100%;
            }

            .input-field:focus {
                outline: none;
                border-color: var(--primary-color);
            }
        `}constructor(){super(),this.hass=void 0,this.displayMin=0,this.displayMax=100,this.controlMin=0,this.controlMax=100,this.orientation="horizontal",this.hideOrientation=false,this.invertFill=false,this.invertValue=false,this.currentValue=50,this.unit="",this.disabled=false,this._dragging=null,this._previewValue=50}connectedCallback(){super.connectedCallback(),this._previewValue=this.currentValue}_getBufferRange(){const t=Math.max(this.displayMax-this.displayMin,10),e=t*.15;return{min:this.displayMin-e,max:this.displayMax+e,range:t+e*2}}_valueToPercent(t){const e=this._getBufferRange();return(t-e.min)/e.range*100}_percentToValue(t){const e=this._getBufferRange();return e.min+t/100*e.range}_getRelationship(){return this.controlMin===this.displayMin&&this.controlMax===this.displayMax?"simple":this.controlMin>this.displayMin||this.controlMax<this.displayMax?"clamped":"extended"}_applyPreset(t){let e={};switch(t){case"simple":e={controlMin:this.displayMin,controlMax:this.displayMax};break;case"reset":e={displayMin:0,displayMax:100,controlMin:0,controlMax:100};break}this._fireRangeChanged(e)}_applyDirection(t,e){const i={orientation:t,invertFill:e,invertValue:false};this.dispatchEvent(new CustomEvent("direction-changed",{detail:i,bubbles:true,composed:true}))}_handleBarClick(t,e){if(this.disabled)return;const i=t.currentTarget.getBoundingClientRect(),r=(t.clientX-i.left)/i.width*100,o=Math.round(this._percentToValue(r)),n={};e==="control-min"?n.controlMin=Math.min(o,this.controlMax-1):e==="control-max"&&(n.controlMax=Math.max(o,this.controlMin+1)),this._fireRangeChanged(n)}_startDrag(t,e){if(this.disabled)return;t.preventDefault(),this._dragBufferRange=this._getBufferRange(),this._dragging={type:e,startX:t.clientX,startValue:this[e]};const i=m(o=>this._handleDrag(o),"handleMove"),r=m(()=>{document.removeEventListener("mousemove",i),document.removeEventListener("mouseup",r),this._dragging=null},"handleEnd");document.addEventListener("mousemove",i),document.addEventListener("mouseup",r)}_handleDrag(t){var c;if(!this._dragging)return;const e=(c=this.shadowRoot)==null?void 0:c.querySelector(`.range-handle[data-type="${this._dragging.type}"]`);if(!e)return;const i=e.closest(".range-bar"),r=this._dragBufferRange;if(!i||!r)return;const o=i.getBoundingClientRect(),n=(t.clientX-o.left)/o.width*100,d=Math.round(r.min+n/100*r.range),h={};switch(this._dragging.type){case"displayMin":h.displayMin=Math.min(d,this.displayMax-1);break;case"displayMax":h.displayMax=Math.max(d,this.displayMin+1);break;case"controlMin":h.controlMin=Math.max(this.displayMin,Math.min(d,this.controlMax-1));break;case"controlMax":h.controlMax=Math.min(this.displayMax,Math.max(d,this.controlMin+1));break}this._fireRangeChanged(h)}_fireRangeChanged(t){const e=t.displayMin!==void 0?t.displayMin:this.displayMin,i=t.displayMax!==void 0?t.displayMax:this.displayMax,r=t.controlMin!==void 0?t.controlMin:this.controlMin,o=t.controlMax!==void 0?t.controlMax:this.controlMax;(t.displayMin!==void 0||t.displayMax!==void 0)&&(t.controlMin=Math.max(e,Math.min(r,i)),t.controlMax=Math.min(i,Math.max(o,e))),this.dispatchEvent(new CustomEvent("range-changed",{detail:t,bubbles:true,composed:true}))}_handleInputChange(t,e){const i=parseFloat(t.target.value);isNaN(i)||this._fireRangeChanged({[e]:i})}_renderRangeVisualizer(){const t=this._valueToPercent(this.displayMin),e=this._valueToPercent(this.displayMax),i=this._valueToPercent(this.controlMin),r=this._valueToPercent(this.controlMax),o=r-i,n=this._getRelationship();let d="",h="";switch(n){case"simple":d="Control and display ranges match.";break;case"clamped":d="Clamped: the control range stops short of the display range.",h="clamped";break;case"extended":d="Extended: the display shows more than the settable range.",h="extended";break}return s`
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
                        @mousedown="${c=>this._startDrag(c,"displayMin")}">
                        <div class="range-handle-label">${this.invertFill?this.displayMax:this.displayMin}${this.unit}</div>
                    </div>

                    <div
                        class="range-handle display-handle"
                        data-type="displayMax"
                        style="left: ${e}%; opacity: 0.6;"
                        @mousedown="${c=>this._startDrag(c,"displayMax")}">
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
                        style="left: ${i}%; width: ${o}%">
                    </div>

                    <!-- Control handles (foreground) -->
                    <div
                        class="range-handle"
                        data-type="controlMin"
                        style="left: ${i}%"
                        @mousedown="${c=>this._startDrag(c,"controlMin")}">
                        <div class="range-handle-label">${this.invertFill?this.controlMax:this.controlMin}${this.unit}</div>
                    </div>

                    <div
                        class="range-handle"
                        data-type="controlMax"
                        style="left: ${r}%"
                        @mousedown="${c=>this._startDrag(c,"controlMax")}">
                        <div class="range-handle-label">${this.invertFill?this.controlMin:this.controlMax}${this.unit}</div>
                    </div>
                </div>

                <!-- Relationship Indicator -->
                ${d?s`
                    <lcards-message
                        type="${h==="clamped"?"warning":h==="extended"?"info":"success"}"
                        message="${d}">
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
                            @change="${c=>this._handleInputChange(c,"displayMin")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                    <div class="input-group">
                        <label class="input-label">Display Max</label>
                        <ha-input
                            type="number"
                            .value="${String(this.displayMax)}"
                            @change="${c=>this._handleInputChange(c,"displayMax")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                    <div class="input-group">
                        <label class="input-label">Control Min</label>
                        <ha-input
                            type="number"
                            .value="${String(this.controlMin)}"
                            @change="${c=>this._handleInputChange(c,"controlMin")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                    <div class="input-group">
                        <label class="input-label">Control Max</label>
                        <ha-input
                            type="number"
                            .value="${String(this.controlMax)}"
                            @change="${c=>this._handleInputChange(c,"controlMax")}"
                            ?disabled="${this.disabled}">
                        </ha-input>
                    </div>
                </div>
            </div>
        `}_renderDirectionPresets(){const t=this.orientation==="horizontal"&&!this.invertFill,e=this.orientation==="horizontal"&&this.invertFill,i=this.orientation==="vertical"&&!this.invertFill,r=this.orientation==="vertical"&&this.invertFill;return s`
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
                        class="direction-button ${i?"active":""}"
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
                        @change="${o=>this._toggleSetting("invertFill",o.target.checked)}"
                        ?disabled="${this.disabled}">Invert Fill</ha-switch>

                    <ha-switch
                        .checked="${this.invertValue}"
                        @change="${o=>this._toggleSetting("invertValue",o.target.checked)}"
                        ?disabled="${this.disabled}">Invert Value</ha-switch>
                </div>
            </div>
        `}_toggleSetting(t,e){t==="invertFill"?this.dispatchEvent(new CustomEvent("direction-changed",{detail:{orientation:this.orientation,invertFill:e,invertValue:this.invertValue},bubbles:true,composed:true})):t==="invertValue"&&this.dispatchEvent(new CustomEvent("direction-changed",{detail:{orientation:this.orientation,invertFill:this.invertFill,invertValue:e},bubbles:true,composed:true}))}_renderPreview(){const t=this._valueToPercent(this._previewValue);let e,i,r;return this.invertFill?(e=t,i=100-t,r=100-t):(e=t,i=0,r=t),s`
            <div class="preview-container">
                <div class="preview-label">Live Preview</div>
                <div class="preview-slider">
                    <div
                        class="preview-fill"
                        style="width: ${e}%; left: ${i}%">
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
                    @value-changed=${o=>{this._previewValue=parseFloat(o.detail.value)}}>
                </ha-selector>
            </div>
        `}render(){return s`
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
        `}};m(I,"LCARdSSliderRangeVisualizer");let B=I;customElements.get("lcards-slider-range-visualizer")||customElements.define("lcards-slider-range-visualizer",B);_.debug("[LCARdSSliderRangeVisualizer] Component registered");const O=class O2{constructor(t){this.config=t}get component(){return this.config.component||"basic"}get preset(){return this.config.preset||null}get trackType(){var e,i,r,o;return(this.config.component||((e=this.config.style)==null?void 0:e.component))==="ring"?"ring":(r=(i=this.config.style)==null?void 0:i.track)!=null&&r.type?this.config.style.track.type:(this.config.component||((o=this.config.style)==null?void 0:o.component))==="shaped"?"shaped":this.preset?this.preset.includes("gauge")?"gauge":this.preset.includes("shaped")?"shaped":"pills":"pills"}get orientation(){var t,e;return((e=(t=this.config.style)==null?void 0:t.track)==null?void 0:e.orientation)||"horizontal"}getConfigSource(){return this.preset?"preset":this.component?"component":"manual"}};m(O,"SliderConfigState");let T=O;const V=class V2 extends X{constructor(){super(),this.cardType="slider",this._previousTrackType=null,this._expandedRanges={},this._handleRangeChanged=this._handleRangeChanged.bind(this),this._handleDirectionChanged=this._handleDirectionChanged.bind(this),_.debug("[LCARdSSliderEditor] Editor initialized with cardType: slider (5 tabs + utility tabs)")}setConfig(t){const{config:e,changed:i}=Y(t);t=e;const r=!this._openedConfigSeen;this._openedConfigSeen=true,super.setConfig(t),i&&r&&(_.info("[LCARdSSliderEditor] Removed empty range labels from the config"),this.updateComplete.then(()=>Z(this,"config-changed",{config:this.config})))}_handleRangeChanged(t){const e=t.detail,i={},r={};"controlMin"in e&&(i.min=e.controlMin),"controlMax"in e&&(i.max=e.controlMax),"displayMin"in e&&(r.min=e.displayMin),"displayMax"in e&&(r.max=e.displayMax),this._updateConfig({...Object.keys(i).length?{control:i}:{},...Object.keys(r).length?{style:{track:{display:r}}}:{}})}_handleDirectionChanged(t){const{orientation:e,invertFill:i,invertValue:r}=t.detail;this._updateConfig({style:{track:{orientation:e,invert_fill:i}},control:{invert_value:r}})}updated(t){var e,i,r,o,n,d;if(super.updated(t),_.debug("[LCARdSSliderEditor] updated() called",{hasConfig:t.has("config"),changedKeys:Array.from(t.keys()),preset:(e=this.config)==null?void 0:e.preset}),t.has("config")){const c=this._getSliderState().trackType;_.debug("[LCARdSSliderEditor] Config changed, checking track type",{previousTrackType:this._previousTrackType,currentTrackType:c,preset:(i=this.config)==null?void 0:i.preset,trackTypeInConfig:(n=(o=(r=this.config)==null?void 0:r.style)==null?void 0:o.track)==null?void 0:n.type}),this._previousTrackType!==c&&(_.debug("[LCARdSSliderEditor] Track type changed - forcing re-render",{from:this._previousTrackType,to:c,preset:(d=this.config)==null?void 0:d.preset}),this._previousTrackType=c,this.requestUpdate())}}_getSliderState(){return new T(this.config)}_getComponentMetadata(t){var i,r,o;if(!t)return null;const e=(o=(r=(i=window.lcards)==null?void 0:i.core)==null?void 0:r.getComponentManager)==null?void 0:o.call(r);return e?e.getComponentMetadata(t):(_.warn("[LCARdSSliderEditor] ComponentManager not available"),null)}_renderOrientationSelector(){var i;const t=(i=this.config)==null?void 0:i.component;if(this._getSliderState().trackType==="ring")return s``;const e=this._getComponentMetadata(t);if(e!=null&&e.orientation&&e.orientation!=="auto"){const r=e.orientation.charAt(0).toUpperCase()+e.orientation.slice(1);return s`
                <ha-input
                    .label=${"Orientation"}
                    .value=${`${r} (fixed)`}
                    .disabled=${true}
                    .hint=${`This component only supports ${e.orientation} orientation`}
                ></ha-input>
            `}return a.renderField(this,"style.track.orientation",{label:"Orientation"})}_selectPreset(t){var o,n,d,h;const e=t?(d=(n=(o=window.lcards)==null?void 0:o.core)==null?void 0:n.stylePresetManager)==null?void 0:d.getPreset("slider",t):null,i=e==null?void 0:e.compatibleComponents,r=((h=this.config)==null?void 0:h.component)||"";if(r&&i&&!i.includes(r)){this._updateConfig({preset:t,component:e.component??i[0]});return}this._setConfigValue("preset",t)}_renderPresetSelector(){var c,f,l,u;const t=(f=(c=window.lcards)==null?void 0:c.core)==null?void 0:f.stylePresetManager;if(!t)return s``;const e=t.getAvailablePresets("slider"),i=((l=this.config)==null?void 0:l.component)||"",r=e.filter(p=>{const g=t.getPreset("slider",p);if(!g)return true;const b=g.compatibleComponents;return b?i?b.includes(i):b.includes("default"):true});if(r.length===0)return s`
                <ha-input
                    .label=${"Style Preset"}
                    .value=${"No presets available for this component"}
                    .disabled=${true}
                    .hint=${"Change or clear the component to see presets"}
                ></ha-input>
            `;const o=[{value:"",label:"(None)"},...r.map(p=>({value:p,label:p.replace(/-/g," ").replace(/\b\w/g,g=>g.toUpperCase())}))],n=((u=this.config)==null?void 0:u.preset)||"",d=n&&!r.includes(n),h=i?`Presets compatible with the '${i}' component`:"Quick styling: select a component first to narrow the list";return s`
            <ha-selector
                .hass=${this.hass}
                .label=${"Style Preset"}
                .helper=${h}
                .selector=${{select:{mode:"dropdown",options:o}}}
                .value=${n}
                @value-changed=${p=>this._selectPreset(p.detail.value||void 0)}>
            </ha-selector>
            ${d?s`
                <lcards-message type="warning">
                    Preset '${n}' doesn't work with component '${i}'.
                    Choose a compatible preset, or clear the component.
                </lcards-message>
            `:""}
        `}_renderAttributeSelector(){var d,h,c,f,l,u,p;const t=(d=this.config)==null?void 0:d.entity,e=((c=(h=this.config)==null?void 0:h.control)==null?void 0:c.attribute)||"",i=(l=(f=this.hass)==null?void 0:f.states)==null?void 0:l[t],r=!e||(i==null?void 0:i.attributes)&&e in i.attributes,o=t&&((p=(u=this.hass)==null?void 0:u.states)!=null&&p[t])?Object.keys(this.hass.states[t].attributes||{}).sort().map(g=>({value:g,label:g})):[],n=[{value:"__none__",label:"(Control entity state)"},...o];return s`
            <ha-selector
                .hass=${this.hass}
                .label=${"Attribute"}
                .helper=${'Entity attribute to control (e.g. brightness). Select "(Control entity state)" to clear.'}
                .disabled=${!t}
                .selector=${{select:{mode:"dropdown",options:n,custom_value:true}}}
                .value=${e||"__none__"}
                @value-changed=${g=>this._handleAttributeChange(g)}>
            </ha-selector>

            ${!r&&e&&!e.includes("{")&&!e.includes("[[[")?s`
                <lcards-message
                    type="warning"
                    message="Attribute '${e}' does not exist on entity '${t}' right now. The slider reads the entity state until it does.">
                </lcards-message>
            `:""}
            ${t&&e&&!e.includes("{")&&!e.includes("[[[")&&!G(t.split(".")[0],e)?s`
                <lcards-message
                    type="info"
                    message="The slider can show '${e}' but no action sets it, so the slider is read-only. Attributes it can set here: ${q(t.split(".")[0]).join(", ")||"none"}.">
                </lcards-message>
            `:""}
        `}_handleAttributeChange(t){var r,o;const e=(((r=t.detail)==null?void 0:r.value)??"").trim(),i={...(o=this.config)==null?void 0:o.control};e&&e!=="__none__"?i.attribute=e:delete i.attribute,this.config={...this.config,control:i},this._updateConfig({})}_getTabDefinitions(){var i,r;const t=[{label:"Config",content:m(()=>this._renderFromConfig(this._getConfigTabConfig()),"content")}],e=(i=this.config)==null?void 0:i.component;if(e){const o=this._getComponentMetadata(e);((r=o==null?void 0:o.configurableOptions)==null?void 0:r.length)>0&&t.push({label:"Component Options",docs:e==="picard"?"/cards/slider-card/components#picard-component":e==="ring"?"/cards/slider-card/components#ring-gauge":"/cards/slider-card/components#shaped-component",content:m(()=>this._renderComponentOptionsTab(),"content")})}return t.push({label:"Slider Track",content:m(()=>this._renderTrackTab(),"content")},...this._getSliderState().trackType==="ring"?[]:[{label:"Borders",content:m(()=>this._renderBordersTab(),"content")}],{label:"Zones",content:m(()=>this._renderZonesTab(),"content")},{label:"Text Fields",content:m(()=>this._renderTextTab(),"content")},{label:"Actions",content:m(()=>this._renderActionsTab(),"content")},{label:"Sound",content:m(()=>this._renderSoundTab(["slider_drag_start","slider_change","slider_drag_end","card_tap","card_hold","card_double_tap","toggle_on","toggle_off"]),"content")}),[...t,...this._getUtilityTabs()]}_getConfigTabConfig(){return this._getSliderState(),[{type:"section",header:"Component & Preset",description:"Choose your slider type and a style presets",icon:"mdi:shape",expanded:true,outlined:true,children:[{type:"grid",columns:2,children:[{type:"field",path:"component",label:"Component",helper:"Shell SVG (basic, picard, etc.)"},{type:"custom",render:m(()=>this._renderOrientationSelector(),"render")}]},{type:"custom",render:m(()=>this._renderPresetSelector(),"render")},...this.config.component?[{type:"custom",render:m(()=>this._renderComponentInfo(this.config.component),"render")}]:[]]},{type:"section",header:"Card Identification",description:"ID and tags for rule targeting",icon:"mdi:tag",expanded:false,outlined:true,children:[{type:"field",path:"id",label:"Card ID",helper:"[Optional] Custom ID for targeting with rules and animations"},{type:"field",path:"tags",label:"Tags",helper:"Select existing tags or type new ones for rule targeting"}]},{type:"section",header:"Sizing",description:"Override card dimensions: useful in stacks, overlays, or any auto-height container",icon:"mdi:resize",expanded:false,outlined:true,children:[{type:"grid",columns:2,children:[{type:"field",path:"height"},{type:"field",path:"width"},{type:"field",path:"min_height"},{type:"field",path:"min_width"},{type:"field",path:"max_height"},{type:"field",path:"max_width"},{type:"field",path:"overflow"},{type:"field",path:"z_index"},{type:"field",path:"overflow_x"},{type:"field",path:"overflow_y"}]},{type:"custom",render:m(()=>this._renderLayoutCardHint(),"render")}]}]}_renderTrackTab(){var i,r,o,n,d,h,c,f,l,u,p,g,b,y,$,x,w,S,C,M,F,z,v,R,P,E,D,A,j,N;const t=this._getSliderState(),e=t.trackType;return _.debug("[LCARdSSliderEditor] Rendering track tab with type:",e,"Full state:",t),s`
            <!-- Entity Configuration -->
            <lcards-form-section
                header="Entity Configuration"
                description="Entity to control and basic settings"
                icon="mdi:home-automation"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                ${a.renderField(this,"entity",{label:"Entity",helper:"Entity to control/display (light, cover, fan, sensor, etc.)"})}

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
                    ${a.renderField(this,"control.locked",{label:"Display Only",helper:"Only show the value. Always on when nothing can be set (sensors, attributes no action sets)"})}

                    ${a.renderField(this,"control.step",{label:"Step Size",helper:"Increment size"})}

                    ${a.renderField(this,"control.live_update",{label:"Live update",helper:"The entity follows the slider while you drag it. On for lights, off for everything else unless set",value:((r=(i=this.config)==null?void 0:i.control)==null?void 0:r.live_update)??String(((o=this.config)==null?void 0:o.entity)??"").startsWith("light.")})}
                </lcards-grid-layout>

                <lcards-slider-range-visualizer
                    .hass=${this.hass}
                    .displayMin=${((c=(h=(d=(n=this.config)==null?void 0:n.style)==null?void 0:d.track)==null?void 0:h.display)==null?void 0:c.min)??((l=(f=this.config)==null?void 0:f.control)==null?void 0:l.min)??0}
                    .displayMax=${((b=(g=(p=(u=this.config)==null?void 0:u.style)==null?void 0:p.track)==null?void 0:g.display)==null?void 0:b.max)??(($=(y=this.config)==null?void 0:y.control)==null?void 0:$.max)??100}
                    .controlMin=${((w=(x=this.config)==null?void 0:x.control)==null?void 0:w.min)??0}
                    .controlMax=${((C=(S=this.config)==null?void 0:S.control)==null?void 0:C.max)??100}
                    .orientation=${t.orientation}
                    ?hideOrientation=${e==="ring"}
                    .invertFill=${((z=(F=(M=this.config)==null?void 0:M.style)==null?void 0:F.track)==null?void 0:z.invert_fill)??false}
                    .invertValue=${((R=(v=this.config)==null?void 0:v.control)==null?void 0:R.invert_value)??false}
                    .currentValue=${50}
                    .unit=${((A=(D=(E=(P=this.config)==null?void 0:P.style)==null?void 0:E.track)==null?void 0:D.display)==null?void 0:A.unit)??""}
                    @range-changed=${this._handleRangeChanged}
                    @direction-changed=${this._handleDirectionChanged}>
                </lcards-slider-range-visualizer>
            </lcards-form-section>

            <!-- Dynamic: Pills, Gauge, or Shaped Configuration -->
            ${e==="pills"?this._renderPillsConfiguration():e==="shaped"?this._renderShapedConfiguration():e==="ring"?this._renderRingConfiguration():this._renderGaugeConfiguration()}

            <!-- Track Margins (not for the ring: it sizes itself from the card) -->
            ${e==="ring"?"":s`<lcards-form-section
                header="Track Margins"
                description="Spacing around slider track"
                icon="mdi:arrow-expand-all"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-object-editor
                    .editor=${this}
                    path="style.track.margin"
                    .properties=${["top","right","bottom","left"]}
                    controlType="number"
                    .controlConfig=${{min:0,max:100,mode:"box",unit_of_measurement:"px"}}
                    columns="2">
                </lcards-object-editor>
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
                    ${a.renderField(this,"value_tween.enabled",{label:"Enable Value Tween"})}

                    ${a.renderField(this,"value_tween.duration",{label:"Duration"})}

                    ${a.renderField(this,"value_tween.ease",{label:"Easing"})}
                </lcards-grid-layout>

                ${((N=(j=this.config)==null?void 0:j.value_tween)==null?void 0:N.enabled)!==false?s`
                    <lcards-grid-layout columns="2">
                        <!--
                            "track" always applies (it covers whichever value
                            representation the current track type has: gauge/shaped
                            fill, or pills opacity).
                            "markers" is hidden in shaped mode, which never renders them.
                        -->
                        ${a.renderField(this,"value_tween.targets.track",{label:"Track"})}

                        ${e!=="shaped"?a.renderField(this,"value_tween.targets.markers",{label:"Markers"}):""}
                    </lcards-grid-layout>
                `:""}
            </lcards-form-section>

            <!-- Live Drag-Value Badge -->
            ${this._renderDragBadgeConfiguration()}

            <!-- Color-Coded Ranges -->
            ${this._renderRangesConfiguration()}
        `}_renderDragBadgeConfiguration(){var o,n,d,h,c,f,l,u,p,g,b,y,$,x;const t=((n=(o=this.config)==null?void 0:o.drag_badge)==null?void 0:n.enabled)===true,e=((c=(h=(d=this.config)==null?void 0:d.drag_badge)==null?void 0:h.background)==null?void 0:c.enabled)!==false,i=((u=(l=(f=this.config)==null?void 0:f.drag_badge)==null?void 0:l.border)==null?void 0:u.enabled)!==false,r=((b=(g=(p=this.config)==null?void 0:p.drag_badge)==null?void 0:g.release)==null?void 0:b.behavior)??"fade";return s`
            <lcards-form-section
                header="Live Value Badge"
                description="Floating badge that follows the drag position while dragging; shows the value before it's committed to the entity, like Home Assistant's native slider drag indicator."
                icon="mdi:tooltip-text"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${a.renderField(this,"drag_badge.enabled",{label:"Enable Value Badge"})}

                ${t?s`
                    <lcards-grid-layout columns="2">
                        ${a.renderField(this,"drag_badge.format.decimals",{label:"Decimal Places",helper:"Leave blank for locale-default formatting"})}
                        ${a.renderField(this,"drag_badge.format.show_unit",{label:"Show Unit"})}
                    </lcards-grid-layout>
                    ${a.renderField(this,"drag_badge.format.unit",{label:"Unit Override",helper:"Leave blank to use the track's display unit"})}

                    <lcards-grid-layout columns="2">
                        ${a.renderField(this,"drag_badge.font_size",{label:"Font Size (px)"})}
                        ${a.renderField(this,"drag_badge.offset.x",{label:"Offset X (px)"})}
                    </lcards-grid-layout>
                    ${a.renderField(this,"drag_badge.offset.y",{label:"Offset Y (px)",helper:"Default anchor is above the track (horizontal) or beside it (vertical)"})}

                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${((y=this.config)==null?void 0:y.entity)||""}
                        basePath="drag_badge.color"
                        header="Badge Text Colour"
                        description="State-based colour of the badge text"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>

                    ${a.renderField(this,"drag_badge.background.enabled",{label:"Show Background"})}
                    ${e?s`
                        <lcards-color-section-v2
                            .editor=${this}
                            .entityId=${(($=this.config)==null?void 0:$.entity)||""}
                            basePath="drag_badge.background.color"
                            header="Badge Background Colour"
                            description="State-based colour of the badge background chip"
                            .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                            ?allowCustomStates=${true}
                            ?expanded=${false}>
                        </lcards-color-section-v2>
                    `:""}

                    ${a.renderField(this,"drag_badge.border.enabled",{label:"Show Border"})}
                    ${i?s`
                        ${a.renderField(this,"drag_badge.border.width",{label:"Border Width (px)"})}
                        <lcards-color-section-v2
                            .editor=${this}
                            .entityId=${((x=this.config)==null?void 0:x.entity)||""}
                            basePath="drag_badge.border.color"
                            header="Badge Border Colour"
                            description="State-based colour of the badge border"
                            .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                            ?allowCustomStates=${true}
                            ?expanded=${false}>
                        </lcards-color-section-v2>
                    `:""}

                    <lcards-grid-layout columns="2">
                        ${a.renderField(this,"drag_badge.release.behavior",{label:"Release Behaviour",helper:"What happens when you let go, before the entity commit. Always instant when reduced-motion is enabled."})}
                        ${r==="fade"?a.renderField(this,"drag_badge.release.duration",{label:"Fade Duration"}):""}
                    </lcards-grid-layout>
                `:""}
            </lcards-form-section>
        `}_renderRangesConfiguration(){var i,r;const t=((r=(i=this.config)==null?void 0:i.style)==null?void 0:r.ranges)||[],e=this._getSliderState().trackType;return s`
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
                    ${t.length===0?s`
                        <div style="text-align: center; padding: 32px 16px; color: var(--secondary-text-color);">
                            <ha-icon icon="mdi:palette-outline" style="font-size: 48px; opacity: 0.3; display: block; margin: 0 auto 12px;"></ha-icon>
                            <div style="font-weight: 600; margin-bottom: 4px;">No ranges defined</div>
                            <div>Add a band range or a value marker</div>
                        </div>
                    `:s`
                        ${t.map((o,n)=>this._renderRangeItem(o,n,e))}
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
        `}_renderRangeItem(t,e,i="pills"){const r=`style.ranges.${e}`,o=this._expandedRanges[e]||false,n="value"in t,d=n?`Marker: ${String(t.value).substring(0,40)}`:`Band: ${t.min??0} – ${t.max??100}`,h="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: var(--ha-card-border-radius, 12px); overflow: hidden;",c="display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; user-select: none; background: var(--secondary-background-color);",l=`color: ${typeof t.color=="string"&&t.color||"var(--primary-color)"}; --mdc-icon-size: 24px;`,u="flex: 1; min-width: 0;",p="font-weight: 600; font-size: 14px;",g="font-size: 12px; color: var(--secondary-text-color); margin-top: 2px;",b=`font-size: 10px; font-weight: 700; letter-spacing: 0.5px; padding: 2px 6px; border-radius: 4px; background: ${n?"var(--info-color, #4fc3f7)":"var(--success-color, #4caf50)"}22; color: ${n?"var(--info-color, #4fc3f7)":"var(--success-color, #4caf50)"};`,y="display: flex; gap: 4px; align-items: center;",$=`transition: transform 0.2s;${o?" transform: rotate(180deg);":""}`;return s`
            <div class="range-item" style="${h}">
                <!-- Range Header -->
                <div class="range-header" style="${c}" @click=${()=>this._toggleRangeExpanded(e)}>
                    <ha-icon style="${l}" icon="${n?"mdi:map-marker":"mdi:chart-box"}"></ha-icon>

                    <div style="${u}">
                        <div style="${p}">
                            ${n?"Value Marker":"Band Range"} ${e+1}
                            <span style="${b}">${n?"MARKER":"BAND"}</span>
                        </div>
                        <div style="${g}">${d}</div>
                    </div>

                    <div style="${y}">
                        <ha-icon-button
                            @click=${w=>this._deleteRange(w,e)}
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                        </ha-icon-button>
                    </div>

                    <ha-icon style="${$}" icon="mdi:chevron-down"></ha-icon>
                </div>

                <!-- Expanded Content -->
                ${o?s`
                    <div style="${"padding: 16px; border-top: 1px solid var(--divider-color); display: flex; flex-direction: column; gap: 12px;"}">
                        ${n?this._renderMarkerRangeContent(t,r,i):this._renderBandRangeContent(t,r,i)}
                    </div>
                `:""}
            </div>
        `}_renderBandRangeContent(t,e,i="gauge"){var o;const r=i==="pills"?"Gauge mode only. In pills mode use Track Settings › Appearance › Unfilled Opacity instead.":i==="shaped"||i==="ring"?"Opacity (0–1, default: 1)":"Background opacity (0–1, default: 0.3)";return s`
            <lcards-grid-layout columns="2">
                ${a.renderField(this,`${e}.min`,{label:"Min Value",helper:"Range start (in display space)"})}
                ${a.renderField(this,`${e}.max`,{label:"Max Value",helper:"Range end (in display space)"})}
            </lcards-grid-layout>

            <lcards-color-section-v2
                .editor=${this}
                .entityId=${((o=this.config)==null?void 0:o.entity)||""}
                basePath="${e}.color"
                header="Band Colour"
                description="State-based background colour for this zone"
                .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                ?allowCustomStates=${true}
                ?expanded=${true}>
            </lcards-color-section-v2>

            ${a.renderField(this,`${e}.opacity`,{label:"Opacity",helper:r})}
        `}_renderMarkerRangeContent(t,e,i){var c,f,l,u;const r=i==="gauge",o=i==="ring",n=i==="pills";if(i==="shaped")return s`
                ${a.renderField(this,`${e}.value`,{label:"Marker Value / Template"})}
                <lcards-message type="info"
                    message="The shaped component doesn't draw value markers. Switch to a gauge, pills or ring style to see them.">
                </lcards-message>
            `;if(o)return this._renderRingMarkerContent(e);const d=this._expandedRanges[`${e}_ind`]||false,h=this._expandedRanges[`${e}_pill`]||false;return s`
            <!-- Value template -->
            ${a.renderField(this,`${e}.value`,{label:"Marker Value / Template",helper:'Template resolving to a position on the track. Examples: {entity.attributes.current_temperature}, {states.sensor.outdoor_temp.state}, [[[return hass.states["sensor.x"].state]]], {datasource:name}'})}

            ${n?s`
                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((c=this.config)==null?void 0:c.entity)||""}
                    basePath="${e}.color"
                    header="Pill Highlight Colour"
                    description="State-based colour used to highlight this marker pill"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>
            `:""}

            <!-- Indicator shape settings (gauge mode) -->
            ${r?s`<lcards-form-section
                header="Indicator Shape"
                description="Gauge mode: shape used for this marker. Falls back to the global gauge indicator settings if not set."
                icon="mdi:map-marker"
                ?expanded=${d}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${p=>{this._expandedRanges[`${e}_ind`]=p.detail.expanded,this.requestUpdate()}}>


                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${e}.indicator.type`,{label:"Shape",helper:"Defaults to style.gauge.indicator.type"})}

                    ${a.renderField(this,`${e}.indicator.rotation`,{label:"Rotation (°)",helper:"Rotation in degrees"})}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${e}.indicator.size.width`,{label:"Width (px)",helper:"Indicator width"})}
                    ${a.renderField(this,`${e}.indicator.size.height`,{label:"Height (px)",helper:"Indicator height"})}
                </lcards-grid-layout>

                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${e}.indicator.offset.x`,{label:"Offset X (px)"})}
                    ${a.renderField(this,`${e}.indicator.offset.y`,{label:"Offset Y (px)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((f=this.config)==null?void 0:f.entity)||""}
                    basePath="${e}.indicator.color"
                    header="Indicator Colour"
                    description="State-based colour of the indicator shape. Fallback: style.gauge.marker_indicator.color → white"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${e}.indicator.border.enabled`,{value:this._getConfigValue(`${e}.indicator.border.enabled`)===true,label:"Show Border",helper:"Outline border on the indicator shape"})}
                    ${a.renderField(this,`${e}.indicator.border.width`,{label:"Border Width (px)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((l=this.config)==null?void 0:l.entity)||""}
                    basePath="${e}.indicator.border.color"
                    header="Border Colour"
                    description="State-based colour of the indicator border"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>`:""}

            <!-- Pill style settings (pills mode) -->
            ${n?s`<lcards-form-section
                header="Pill Marker Style"
                description="Pills mode: how the highlighted pill looks."
                icon="mdi:pill"
                ?expanded=${h}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${p=>{this._expandedRanges[`${e}_pill`]=p.detail.expanded,this.requestUpdate()}}>


                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${e}.pill_style.stroke`,{label:"Show Outline",helper:"Draw a border on the marker pill to distinguish it from neighbours"})}
                    ${a.renderField(this,`${e}.pill_style.stroke_width`,{label:"Outline Width (px)",helper:"Border thickness (default: 2)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((u=this.config)==null?void 0:u.entity)||""}
                    basePath="${e}.pill_style.stroke_color"
                    header="Outline Colour"
                    description="State-based outline colour. Falls back to the pill fill colour (Pill Highlight Colour above) if unset."
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>`:""}

            ${this._renderMarkerLabelSection(e)}
        `}_renderMarkerLabelSection(t){var r;const e=this._expandedRanges[`${t}_label`]||false,i=this._getSliderState().trackType==="ring";return s`
            <!-- Label settings (optional text caption) -->
            <lcards-form-section
                header="Label"
                description="${i?"Optional text caption outside the ring, beyond the marker":"Optional text caption shown next to the marker (gauge mode) or highlighted pill (pills mode)"}"
                icon="mdi:tag-text"
                ?expanded=${e}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${o=>{this._expandedRanges[`${t}_label`]=o.detail.expanded,this.requestUpdate()}}>

                ${a.renderField(this,`${t}.label.text`,{label:"Label Text",helper:"Static text or a template: {entity.attributes.x} / {states.entity_id.state} tokens, {{ Jinja2 }}, [[[ JS ]]], or {datasource:name} are all supported."})}

                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${t}.label.font_size`,{label:"Font Size (px)",helper:i?"Default 12px on the ring":"Defaults to the gauge tick-label size (14px)"})}
                    ${a.renderField(this,`${t}.label.offset.x`,{label:"Offset X (px)"})}
                </lcards-grid-layout>
                ${a.renderField(this,`${t}.label.offset.y`,{label:"Offset Y (px)"})}

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((r=this.config)==null?void 0:r.entity)||""}
                    basePath="${t}.label.color"
                    header="Label Colour"
                    description="State-based colour of the label text"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>
        `}_renderRingMarkerContent(t){var i,r;const e=this._expandedRanges[`${t}_ind`]??true;return s`
            ${a.renderField(this,`${t}.value`,{label:"Marker Value / Template",helper:"Template resolving to a position on the ring. Examples: {entity.attributes.current_temperature}, {states.sensor.outdoor_temp.state}, {datasource:name}"})}

            <lcards-form-section
                header="Marker Shape"
                description="Line (default) across the ring, triangle pointing at it, or a dot"
                icon="mdi:map-marker"
                ?expanded=${e}
                ?outlined=${true}
                headerLevel="5"
                @expanded-changed=${o=>{this._expandedRanges[`${t}_ind`]=o.detail.expanded,this.requestUpdate()}}>

                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${t}.indicator.type`,{label:"Shape",helper:"line (default), triangle or round"})}
                    ${a.renderField(this,`${t}.indicator.align`,{label:"Anchor",helper:"start = inner edge, center = band, end = outer edge"})}
                    ${a.renderField(this,`${t}.indicator.size.width`,{label:"Width (px)",helper:"Across the ring (a dot: its diameter)"})}
                    ${a.renderField(this,`${t}.indicator.size.height`,{label:"Length (px)",helper:"Along the radius (line, triangle)"})}
                    ${a.renderField(this,`${t}.indicator.offset.y`,{label:"Radial Offset (px)",helper:"Positive moves it outward"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((i=this.config)==null?void 0:i.entity)||""}
                    basePath="${t}.indicator.color"
                    header="Marker Colour"
                    description="State-based colour of the marker"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="2">
                    ${a.renderField(this,`${t}.indicator.border.enabled`,{value:this._getConfigValue(`${t}.indicator.border.enabled`)===true,label:"Show Border",helper:"Outline on a triangle or dot"})}
                    ${a.renderField(this,`${t}.indicator.border.width`,{label:"Border Width (px)"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((r=this.config)==null?void 0:r.entity)||""}
                    basePath="${t}.indicator.border.color"
                    header="Border Colour"
                    .suggestedStates=${["default","active","inactive","unavailable"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>

            ${this._renderMarkerLabelSection(t)}
        `}_toggleRangeExpanded(t){this._expandedRanges[t]=!this._expandedRanges[t],this.requestUpdate()}_addBandRange(){var i,r;const t=((r=(i=this.config)==null?void 0:i.style)==null?void 0:r.ranges)||[],e={min:0,max:100,color:"var(--primary-color)",opacity:.3};this._updateConfig({style:{...this.config.style,ranges:[...t,e]}}),this._expandedRanges[t.length]=true,this.requestUpdate()}_addMarkerRange(){var i,r;const t=((r=(i=this.config)==null?void 0:i.style)==null?void 0:r.ranges)||[],e={value:"",color:"var(--warning-color)"};this._updateConfig({style:{...this.config.style,ranges:[...t,e]}}),this._expandedRanges[t.length]=true,this.requestUpdate()}_deleteRange(t,e){var o,n;t.stopPropagation(),t.preventDefault();const r=(((n=(o=this.config)==null?void 0:o.style)==null?void 0:n.ranges)||[]).filter((d,h)=>h!==e);this._updateConfig({style:{...this.config.style,ranges:r}})}_renderPillsConfiguration(){var t,e;return s`
            <lcards-form-section
                header="Pills Settings"
                description="Segment configuration and appearance"
                icon="mdi:view-sequential"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="1">
                    ${a.renderField(this,"style.track.segments.count",{label:"Segment Count",helper:"Number of pill segments"})}

                    ${a.renderField(this,"style.track.segments.gap",{label:"Gap Size (px)",helper:"Space between segments"})}

                    ${a.renderField(this,"style.track.segments.shape.radius",{label:"Border Radius (px)",helper:"Roundness of pill corners"})}

                    ${a.renderField(this,"style.track.segments.size.height",{label:"Pill Height (px)",helper:"Height of each pill"})}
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
                    .entityId=${((t=this.config)==null?void 0:t.entity)||""}
                    basePath="style.track.segments.gradient.start"
                    header="Gradient Start Colour"
                    description="State-based colour at minimum value (left/bottom)"
                    .suggestedStates=${["default","active","inactive","unavailable"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((e=this.config)==null?void 0:e.entity)||""}
                    basePath="style.track.segments.gradient.end"
                    header="Gradient End Colour"
                    description="State-based colour at maximum value (right/top)"
                    .suggestedStates=${["default","active","inactive","unavailable"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-grid-layout columns="1">
                    ${a.renderField(this,"style.track.segments.appearance.unfilled.opacity",{label:"Unfilled Opacity",helper:"Opacity for unfilled pills (0-1, default: 0.2)"})}

                    ${a.renderField(this,"style.track.segments.appearance.filled.opacity",{label:"Filled Opacity",helper:"Opacity for filled pills (0-1, default: 1.0)"})}
                </lcards-grid-layout>
            </lcards-form-section>
        `}_renderGaugeConfiguration(){var t,e,i,r,o,n,d,h,c,f,l,u;return s`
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
                        ${a.renderField(this,"style.gauge.progress_bar.height",{label:"Height",helper:"Cross-sectional thickness (width in vertical, height in horizontal)"})}
                        ${a.renderField(this,"style.gauge.progress_bar.align",{label:"Alignment",helper:"Cross-sectional alignment"})}
                        ${a.renderField(this,"style.gauge.progress_bar.layer",{label:"Layer",helper:"Render behind or in front of tick marks"})}
                    </lcards-grid-layout>

                    <!-- Fill radius: per-end controls (start = left/bottom, end = right/top) -->
                    <lcards-grid-layout>
                        ${a.renderField(this,"style.gauge.progress_bar.radius.start",{label:"Radius Start",helper:"Fill bar start-end radius: left (horizontal) or bottom (vertical)"})}
                        ${a.renderField(this,"style.gauge.progress_bar.radius.end",{label:"Radius End",helper:"Fill bar end radius: right (horizontal) or top (vertical)"})}
                    </lcards-grid-layout>

                    <!-- Padding -->
                    <lcards-grid-layout>
                        ${a.renderField(this,"style.gauge.progress_bar.padding.top",{label:"Padding Top",helper:"Top padding in pixels"})}
                        ${a.renderField(this,"style.gauge.progress_bar.padding.right",{label:"Padding Right",helper:"Right padding in pixels"})}
                        ${a.renderField(this,"style.gauge.progress_bar.padding.bottom",{label:"Padding Bottom",helper:"Bottom padding in pixels"})}
                        ${a.renderField(this,"style.gauge.progress_bar.padding.left",{label:"Padding Left",helper:"Left padding in pixels"})}
                    </lcards-grid-layout>

                    <!-- Fill colour -->
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${((t=this.config)==null?void 0:t.entity)||""}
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
                        ${a.renderField(this,"style.gauge.progress_bar.background.height",{label:"Thickness",helper:"Background track cross-section. Defaults to the fill bar height."})}
                        ${a.renderField(this,"style.gauge.progress_bar.background.min",{label:"Start Value",helper:"Value where the background track starts. Defaults to control.min."})}
                        ${a.renderField(this,"style.gauge.progress_bar.background.max",{label:"End Value",helper:"Value where the background track ends. Defaults to control.max."})}
                    </lcards-grid-layout>

                    <!-- Background radius: per-end controls -->
                    <lcards-grid-layout>
                        ${a.renderField(this,"style.gauge.progress_bar.background.radius.start",{label:"Radius Start",helper:"Background start-end radius: left (horizontal) or bottom (vertical). Defaults to fill radius."})}
                        ${a.renderField(this,"style.gauge.progress_bar.background.radius.end",{label:"Radius End",helper:"Background end radius: right (horizontal) or top (vertical). Defaults to fill radius."})}
                    </lcards-grid-layout>

                    <!-- Background colour -->
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${((e=this.config)==null?void 0:e.entity)||""}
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
                        ${a.renderField(this,"style.gauge.scale.tick_marks.major.enabled",{label:"Show Major Ticks"})}

                        ${a.renderField(this,"style.gauge.scale.tick_marks.major.interval",{label:"Interval",helper:"Value interval between major ticks"})}

                        ${a.renderField(this,"style.gauge.scale.tick_marks.major.width",{label:"Line Width",helper:"Major tick line width in pixels"})}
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
                        ${a.renderField(this,"style.gauge.scale.tick_marks.minor.enabled",{label:"Show Minor Ticks"})}

                        ${a.renderField(this,"style.gauge.scale.tick_marks.minor.interval",{label:"Interval",helper:"Value interval between minor ticks"})}

                        ${a.renderField(this,"style.gauge.scale.tick_marks.minor.height",{label:"Height",helper:"Minor tick height in pixels"})}

                        ${a.renderField(this,"style.gauge.scale.tick_marks.minor.width",{label:"Line Width",helper:"Minor tick line width in pixels"})}
                    </lcards-grid-layout>
                </lcards-form-section>

                <!-- State-aware color sections for ticks -->
                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((i=this.config)==null?void 0:i.entity)||""}
                    basePath="style.gauge.scale.tick_marks.major.color"
                    header="Major Tick Colours"
                    description="State-based colours for major tick marks - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((r=this.config)==null?void 0:r.entity)||""}
                    basePath="style.gauge.scale.tick_marks.minor.color"
                    header="Minor Tick Colours"
                    description="State-based colours for minor tick marks - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <!-- Scale Labels Subsection with INLINE COLOR -->
                <lcards-form-section
                    header="Scale Labels"
                    description="Numeric labels on scale"
                    icon="mdi:format-text"
                    ?expanded=${false}
                    ?outlined=${false}
                    headerLevel="5">

                    <lcards-grid-layout>
                        ${a.renderField(this,"style.gauge.scale.labels.enabled",{label:"Show Scale Labels"})}

                        ${a.renderField(this,"style.gauge.scale.labels.show_unit",{label:"Show Unit",helper:"Show unit suffix on labels. Disable to hide even when entity has a unit."})}

                        ${((c=(h=(d=(n=(o=this.config)==null?void 0:o.style)==null?void 0:n.gauge)==null?void 0:d.scale)==null?void 0:h.labels)==null?void 0:c.show_unit)??true?a.renderField(this,"style.gauge.scale.labels.unit",{label:"Unit",helper:"Unit to append to values (e.g. °C, %, W). Leave empty to use entity unit."}):s``}

                        ${a.renderField(this,"style.gauge.scale.labels.font_size",{label:"Font Size",helper:"Label font size in pixels"})}

                        ${a.renderField(this,"style.gauge.scale.labels.padding",{label:"Padding",helper:"Space between tick and label in pixels"})}

                        ${a.renderField(this,"style.gauge.scale.labels.align",{label:"Label position",helper:"Beside the ticks, or at the far edge of the track"})}
                    </lcards-grid-layout>

                    <!-- State-aware label colors -->
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${((f=this.config)==null?void 0:f.entity)||""}
                        basePath="style.gauge.scale.labels.color"
                        header="Label Colours"
                        description="State-based colours for scale numeric labels - supports custom states"
                        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>
            </lcards-form-section>

            <!-- Value Indicator with INLINE COLORS -->
            <lcards-form-section
                header="Value Indicator"
                description="Current value marker (optional)"
                icon="mdi:arrow-up-bold"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${a.renderField(this,"style.gauge.indicator.enabled",{label:"Show Indicator",helper:"Display a marker at the current value"})}

                ${a.renderField(this,"style.gauge.indicator.type",{label:"Indicator Type",helper:"line: rectangle, round: ellipse/circle, triangle: rotatable triangle"})}

                ${a.renderField(this,"style.gauge.indicator.size.width",{label:"Width",helper:"Indicator width in pixels (or rx for round type)"})}

                ${a.renderField(this,"style.gauge.indicator.size.height",{label:"Height",helper:"Indicator height in pixels (or ry for round type)"})}

                ${a.renderField(this,"style.gauge.indicator.rotation",{label:"Rotation",helper:"Rotation angle in degrees (for triangle type, -180 to 180)"})}

                ${a.renderField(this,"style.gauge.indicator.offset.x",{label:"Offset X",helper:"Horizontal offset from progress bar end (pixels)"})}

                ${a.renderField(this,"style.gauge.indicator.offset.y",{label:"Offset Y",helper:"Vertical offset from progress bar end (pixels)"})}

                ${a.renderField(this,"style.gauge.indicator.border.enabled",{label:"Show Border",helper:"Add border around indicator"})}

                ${a.renderField(this,"style.gauge.indicator.border.width",{label:"Border Width",helper:"Border width in pixels"})}

                <!-- INLINE: Indicator colors -->
                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((l=this.config)==null?void 0:l.entity)||""}
                    basePath="style.gauge.indicator.color"
                    header="Indicator Colour"
                    description="State-based colour of value indicator"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((u=this.config)==null?void 0:u.entity)||""}
                    basePath="style.gauge.indicator.border.color"
                    header="Indicator Border Colour"
                    description="State-based colour of indicator border"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>
        `}_ringScaleShown(t){var i;const e=(i=this._getConfigValue)==null?void 0:i.call(this,t);return!!e&&typeof e=="object"&&e.enabled!==false}_renderRingConfiguration(){var t,e,i,r,o;return s`
            <lcards-form-section
                header="Ring"
                description="Arc angles (0 = top, clockwise), thickness and ends"
                icon="mdi:circle-slice-7"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                <lcards-grid-layout columns="2">
                    ${a.renderField(this,"style.ring.start_angle",{label:"Start Angle",helper:"Where the minimum sits (default -135)"})}
                    ${a.renderField(this,"style.ring.end_angle",{label:"End Angle",helper:"Where the maximum sits (default 135); equal to start = full ring"})}
                    ${a.renderField(this,"style.ring.thickness",{label:"Thickness",helper:"Percent of the diameter (12%) or pixels (14)"})}
                    ${a.renderField(this,"style.ring.cap",{label:"Arc Ends"})}
                    ${a.renderField(this,"style.ring.focus_ring",{label:"Show Focus Outline",helper:"Outline while focused from the keyboard (off by default)"})}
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
                    .entityId=${((t=this.config)==null?void 0:t.entity)||""}
                    basePath="style.ring.fill.color"
                    header="Value Arc Colour"
                    description="State-based colour of the value arc"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((e=this.config)==null?void 0:e.entity)||""}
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
                        ${a.renderField(this,"style.ring.scale.tick_marks.major.enabled",{label:"Show",value:this._ringScaleShown("style.ring.scale.tick_marks.major")})}
                        ${a.renderField(this,"style.ring.scale.tick_marks.major.interval",{label:"Interval",helper:"Value units (default 10)"})}
                        ${a.renderField(this,"style.ring.scale.tick_marks.major.height",{label:"Length (px)"})}
                        ${a.renderField(this,"style.ring.scale.tick_marks.major.width",{label:"Width (px)"})}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${((i=this.config)==null?void 0:i.entity)||""}
                        basePath="style.ring.scale.tick_marks.major.color"
                        header="Major Tick Colour"
                        .suggestedStates=${["default","active","inactive","unavailable"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                <lcards-form-section header="Minor Ticks" icon="mdi:format-line-style" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${a.renderField(this,"style.ring.scale.tick_marks.minor.enabled",{label:"Show",value:this._ringScaleShown("style.ring.scale.tick_marks.minor")})}
                        ${a.renderField(this,"style.ring.scale.tick_marks.minor.interval",{label:"Interval",helper:"Value units (default 2)"})}
                        ${a.renderField(this,"style.ring.scale.tick_marks.minor.height",{label:"Length (px)"})}
                        ${a.renderField(this,"style.ring.scale.tick_marks.minor.width",{label:"Width (px)"})}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${((r=this.config)==null?void 0:r.entity)||""}
                        basePath="style.ring.scale.tick_marks.minor.color"
                        header="Minor Tick Colour"
                        .suggestedStates=${["default","active","inactive","unavailable"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                <lcards-form-section header="Labels" icon="mdi:numeric" ?expanded=${false} ?outlined=${true} headerLevel="5">
                    <lcards-grid-layout columns="2">
                        ${a.renderField(this,"style.ring.scale.labels.enabled",{label:"Show",value:this._ringScaleShown("style.ring.scale.labels")})}
                        ${a.renderField(this,"style.ring.scale.labels.show_unit",{label:"Show Unit"})}
                        ${a.renderField(this,"style.ring.scale.labels.unit",{label:"Unit Override"})}
                        ${a.renderField(this,"style.ring.scale.labels.font_size",{label:"Font Size (px)"})}
                        ${a.renderField(this,"style.ring.scale.labels.padding",{label:"Gap (px)"})}
                    </lcards-grid-layout>
                    <lcards-color-section-v2
                        .editor=${this}
                        .entityId=${((o=this.config)==null?void 0:o.entity)||""}
                        basePath="style.ring.scale.labels.color"
                        header="Label Colour"
                        .suggestedStates=${["default","active","inactive","unavailable"]}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                ${a.renderField(this,"style.ring.padding",{label:"Outside Padding (px)",helper:"Room outside the ring for the scale and marker labels; empty = sized automatically"})}
            </lcards-form-section>
        `}_renderShapedConfiguration(){var i,r,o,n,d;const e=(((o=(r=(i=this.config)==null?void 0:i.style)==null?void 0:r.track)==null?void 0:o.orientation)||"vertical")==="vertical";return s`
            <!-- Shape Type -->
            <lcards-form-section
                header="Shape"
                description="Geometry used to clip the slider fill"
                icon="mdi:shape"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${a.renderField(this,"style.shaped.type",{label:"Shape Type",helper:"lozenge (pill), rect, rounded, diamond, hexagon, polygon, path"})}

                ${a.renderField(this,"style.shaped.radius",{label:"Corner Radius (px)",helper:"Override auto radius: lozenge defaults to min(w,h)/2, rounded defaults to 8"})}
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
                    .entityId=${((n=this.config)==null?void 0:n.entity)||""}
                    basePath="style.shaped.fill.color"
                    header="Fill Colour"
                    description="State-based colour of the value fill (the filled portion)"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
                    ?allowCustomStates=${true}
                    ?expanded=${true}>
                </lcards-color-section-v2>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((d=this.config)==null?void 0:d.entity)||""}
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

                ${e?s`
                    <lcards-grid-layout columns="2">
                        ${a.renderField(this,"style.shaped.text_bands.top.size",{label:"Top Band (px)",helper:"Space above shape: typically for value label"})}
                        ${a.renderField(this,"style.shaped.text_bands.bottom.size",{label:"Bottom Band (px)",helper:"Space below shape: typically for name label"})}
                    </lcards-grid-layout>
                `:s`
                    <lcards-grid-layout columns="2">
                        ${a.renderField(this,"style.shaped.text_bands.left.size",{label:"Left Band (px)",helper:"Space to the left of the shape"})}
                        ${a.renderField(this,"style.shaped.text_bands.right.size",{label:"Right Band (px)",helper:"Space to the right of the shape"})}
                    </lcards-grid-layout>
                `}

                <lcards-message type="info"
                    message="Text fields go in these bands by default. To put one inside the shape, set its zone to Track (inner) on the Text Fields tab.">
                </lcards-message>
            </lcards-form-section>
        `}_renderTextTab(){var n,d,h,c,f,l,u,p,g,b,y,$,x,w,S,C,M,F,z;const t=((n=this.config)==null?void 0:n.text)||{},e=((h=(d=this.config)==null?void 0:d.style)==null?void 0:h.border)||{},i=m(v=>(v==null?void 0:v.size)??(v==null?void 0:v.width)??0,"getBorderSize"),r={},o=((c=this.config)==null?void 0:c.component)||"default";if(o==="ring")r.label="Label (above the value)",r.value="Value (middle)",r.sublabel="Sublabel (below the value)",r.center="Centre (whole inner area)";else if(o==="shaped"){const v=((u=(l=(f=this.config)==null?void 0:f.style)==null?void 0:l.shaped)==null?void 0:u.text_bands)||{};(((b=(g=(p=this.config)==null?void 0:p.style)==null?void 0:g.track)==null?void 0:b.orientation)??"vertical")==="horizontal"?((((y=v.left)==null?void 0:y.size)??60)>0&&(r.left="Left Band"),((($=v.right)==null?void 0:$.size)??60)>0&&(r.right="Right Band")):((((x=v.top)==null?void 0:x.size)??36)>0&&(r.top="Top Band"),(((w=v.bottom)==null?void 0:w.size)??36)>0&&(r.bottom="Bottom Band"))}else(S=e.left)!=null&&S.enabled&&i(e.left)>0&&(r.left="Left Border"),(C=e.right)!=null&&C.enabled&&i(e.right)>0&&(r.right="Right Border"),(M=e.top)!=null&&M.enabled&&i(e.top)>0&&(r.top="Top Border"),(F=e.bottom)!=null&&F.enabled&&i(e.bottom)>0&&(r.bottom="Bottom Border");r.track="Track (inner)";for(const v of Object.keys(((z=this.config)==null?void 0:z.zones)||{}))r[v]||(r[v]=v.replace(/_/g," ").replace(/\b\w/g,R=>R.toUpperCase()));return s`
            <lcards-multi-text-editor-v2
                .editor=${this}
                .text=${t}
                .hass=${this.hass}
                .availableZones=${r}
                @text-changed=${v=>{this.config={...this.config,text:v.detail.value},this._updateConfig(this.config,"visual")}}>
            </lcards-multi-text-editor-v2>
        `}_renderBorderRadiusSection(){var h,c,f;const t=(f=(c=(h=this.config)==null?void 0:h.style)==null?void 0:c.border)==null?void 0:f.radius,e=typeof t=="object"&&t!==null,i=m(l=>l==null?"":String(l),"toStr"),r=m(l=>{if(!l||!l.trim())return;const u=l.trim(),p=parseFloat(u);return!isNaN(p)&&String(p)===u?p:u},"parseVal"),o=m(l=>{const u=r(l.target.value);this._setConfigValue("style.border.radius",u)},"handleUniform"),n=m((l,u)=>{var y,$,x;const p=r(u.target.value),g=(x=($=(y=this.config)==null?void 0:y.style)==null?void 0:$.border)==null?void 0:x.radius,b=typeof g=="object"&&g!==null?{...g}:{top_left:0,top_right:0,bottom_right:0,bottom_left:0};p===void 0?delete b[l]:b[l]=p,this._setConfigValue("style.border.radius",b)},"handleCorner"),d=m(l=>{const u=l.detail.value;if(u&&!e){const p=t,g=typeof p=="number"?p:typeof p=="string"&&parseFloat(p)||0;this._setConfigValue("style.border.radius",{top_left:g,top_right:g,bottom_right:g,bottom_left:g})}else if(!u&&e){const p=Object.values(t).map(b=>typeof b=="number"?b:parseFloat(b)||0).filter(b=>!isNaN(b)),g=p.length?Math.round(p.reduce((b,y)=>b+y,0)/p.length):0;this._setConfigValue("style.border.radius",g||void 0)}},"handleModeToggle");return s`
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

                <ha-selector
                    .hass=${this.hass}
                    .selector=${{boolean:{}}}
                    .value=${e}
                    .label=${"Per-Corner Radius"}
                    @value-changed=${d}>
                </ha-selector>

                ${e?s`
                    <lcards-grid-layout>
                        <ha-input
                            label="Top Left"
                            .value=${i(t==null?void 0:t.top_left)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("top_left",l)}>
                        </ha-input>
                        <ha-input
                            label="Top Right"
                            .value=${i(t==null?void 0:t.top_right)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("top_right",l)}>
                        </ha-input>
                        <ha-input
                            label="Bottom Left"
                            .value=${i(t==null?void 0:t.bottom_left)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("bottom_left",l)}>
                        </ha-input>
                        <ha-input
                            label="Bottom Right"
                            .value=${i(t==null?void 0:t.bottom_right)}
                            hint="Number, px, rem, or CSS var"
                            @change=${l=>n("bottom_right",l)}>
                        </ha-input>
                    </lcards-grid-layout>
                `:s`
                    <ha-input
                        label="Radius"
                        .value=${i(t)}
                        hint="Number (12), px (12px), rem (0.75rem), or CSS var: var(--ha-card-border-radius)"
                        helperPersistent
                        @change=${o}>
                    </ha-input>
                `}
            </lcards-form-section>
        `}_renderBordersTab(){var t,e,i,r;return s`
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
                    ${a.renderField(this,"style.border.left.enabled",{label:"Enabled",helper:"Show left border cap"})}

                    ${a.renderField(this,"style.border.left.size",{label:"Size (px)",helper:"Border width in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((t=this.config)==null?void 0:t.entity)||""}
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
                    ${a.renderField(this,"style.border.top.enabled",{label:"Enabled",helper:"Show top border cap"})}

                    ${a.renderField(this,"style.border.top.size",{label:"Size (px)",helper:"Border height in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((e=this.config)==null?void 0:e.entity)||""}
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
                    ${a.renderField(this,"style.border.right.enabled",{label:"Enabled",helper:"Show right border cap"})}

                    ${a.renderField(this,"style.border.right.size",{label:"Size (px)",helper:"Border width in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((i=this.config)==null?void 0:i.entity)||""}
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
                    ${a.renderField(this,"style.border.bottom.enabled",{label:"Enabled",helper:"Show bottom border cap"})}

                    ${a.renderField(this,"style.border.bottom.size",{label:"Size (px)",helper:"Border height in pixels"})}
                </lcards-grid-layout>

                <lcards-color-section-v2
                    .editor=${this}
                    .entityId=${((r=this.config)==null?void 0:r.entity)||""}
                    basePath="style.border.bottom.color"
                    header="Bottom Border Colours"
                    description="State-based colours for bottom border - supports custom states"
                    .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero","hover","pressed"]}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            </lcards-form-section>
        `}_renderActionsTab(){return s`
            <lcards-multi-action-editor
                .hass=${this.hass}
                .actions=${{tap_action:this.config.tap_action,hold_action:this.config.hold_action,double_tap_action:this.config.double_tap_action}}
                @value-changed=${this._handleActionsChange}>
            </lcards-multi-action-editor>
        `}_handleActionsChange(t){const e=t.detail.value,i={...this.config,tap_action:e.tap_action,hold_action:e.hold_action,double_tap_action:e.double_tap_action};this._updateConfig(i)}_renderComponentOptionsTab(){var i;const t=(i=this.config)==null?void 0:i.component,e=this._getComponentMetadata(t);return!(e!=null&&e.configurableOptions)||e.configurableOptions.length===0?s`
                <lcards-message
                    type="info"
                    message="No component-specific options available.">
                </lcards-message>
            `:s`
            <lcards-form-section
                header="${e.displayName||t} Options"
                description="Component-specific configuration options"
                icon="mdi:tune-variant"
                ?expanded=${true}
                ?outlined=${true}
                headerLevel="4">

                <lcards-message style="margin-bottom: 16px;"
                    type="info"
                    message="These options are specific to the <strong>${e.displayName||t}</strong> component. Changes will only affect cards using this component."></lcards-message>
                </lcards-message>

                ${e.configurableOptions.map(r=>this._renderComponentOption(r))}
            </lcards-form-section>
        `}_renderComponentOption(t){var n,d,h,c;const{key:e,type:i,description:r,default:o}=t;if(i==="color"||((n=t["x-ui-hints"])==null?void 0:n.format)==="color-lcards"){const f=e.split(".");let l=this.config;for(const g of f)l=l==null?void 0:l[g];l===void 0&&(l=o);const u=((d=t["x-ui-hints"])==null?void 0:d.label)||this._formatOptionLabel(e),p=((h=t["x-ui-hints"])==null?void 0:h.helper)||(o!==void 0?`${r} (default: ${o})`:r);return s`
                <div style="margin-bottom: 8px;">
                    <div style="font-size: 14px; font-weight: 500; color: var(--secondary-text-color); margin-bottom: 4px; padding: 0 8px;">
                        ${u}
                    </div>
                    <lcards-color-picker
                        .hass=${this.hass}
                        .value=${String(l||"")}
                        .showPreview=${true}
                        ?allowMatchLight=${this._isLightEntity}
                        .entityId=${((c=this.config)==null?void 0:c.entity)||""}
                        @value-changed=${g=>this._handleComponentOptionChanged(e,g.detail.value)}>
                    </lcards-color-picker>
                    ${p?s`
                        <div style="font-size: 12px; color: var(--secondary-text-color); margin-top: 4px; padding: 0 8px;">
                            ${p}
                        </div>
                    `:""}
                </div>
            `}return s`
            <div style="margin-bottom: 8px;">
                ${this._renderComponentOptionField(e,t)}
            </div>
        `}_renderComponentOptionField(t,e){const i=this._getSchemaForPath;this._getSchemaForPath=o=>o===t?e:i==null?void 0:i.call(this,o);const r=a.renderField(this,t);return this._getSchemaForPath=i,r}_handleComponentOptionChanged(t,e){const i=t.split("."),r={...this.config};let o=r;for(let d=0;d<i.length-1;d++){const h=i[d];if(h==="__proto__"||h==="constructor"||h==="prototype")return;o[h]||(o[h]={}),o=o[h]}const n=i[i.length-1];n==="__proto__"||n==="constructor"||n==="prototype"||(o[n]=e,this._updateConfig(r))}_formatOptionLabel(t){const e=t.split(".");return e[e.length-1].split("_").map(r=>r.charAt(0).toUpperCase()+r.slice(1)).join(" ")}_renderComponentInfo(t){const e=this._getComponentMetadata(t);if(!e)return s``;const i=e.features||[],r=e.configurableOptions||[],o=e.orientation||"auto";return s`
            <div style="margin-top: 12px; padding: 12px; background: var(--primary-background-color); border-radius: var(--ha-card-border-radius, 12px);">
                <div style="font-weight: 600; margin-bottom: 8px; color: var(--primary-text-color); font-size: 15px;">
                    ${e.displayName||t}
                </div>
                ${e.description?s`
                    <div style="margin-bottom: 12px; font-size: 14px; color: var(--secondary-text-color);">
                        ${e.description}
                    </div>
                `:""}

                <!-- Orientation Info -->
                <div style="margin-bottom: 8px;">
                    <div style="font-size: 13px; color: var(--secondary-text-color); margin-bottom: 6px;">
                        Orientation:
                    </div>
                    <ha-chip-set>
                        <ha-assist-chip
                            .label=${o==="auto"?"Flexible":o}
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
                ${i.length>0?s`
                    <div style="margin-bottom: 8px;">
                        <div style="font-size: 13px; color: var(--secondary-text-color); margin-bottom: 6px;">
                            Features:
                        </div>
                        <ha-chip-set>
                            ${i.map(n=>s`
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
                ${r.length>0?s`
                    <div style="font-size: 13px; color: var(--secondary-text-color);">
                        <ha-icon icon="mdi:tune" style="--mdc-icon-size: 16px; vertical-align: middle; margin-right: 4px;"></ha-icon>
                        <strong>${r.length}</strong> configurable option${r.length!==1?"s":""} available
                        <span style="color: var(--primary-color); font-weight: 500;"> → See "Component Options" tab</span>
                    </div>
                `:""}
            </div>
        `}};m(V,"LCARdSSliderEditor");let L=V;customElements.get("lcards-slider-editor")||customElements.define("lcards-slider-editor",L);_.debug("[LCARdSSliderEditor] Standalone editor module loaded");export{L as LCARdSSliderEditor};
//# sourceMappingURL=lcards-slider-editor-5v3Br3Hg.js.map
