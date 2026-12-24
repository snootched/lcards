var h=Object.defineProperty;var s=(c,e)=>h(c,"name",{value:e,configurable:true});import{i as u,g,b as d,x as f}from"./lcards-main-DwGTr9sB.js";import{w as p,u as b,g as m,h as v,i as x,c as y,d as w}from"./LCARdSBaseEditor-DTEv-Ma0.js";const n=class n2 extends u{static get properties(){return{editor:{type:Object},path:{type:String},label:{type:String},helper:{type:String},disabled:{type:Boolean}}}constructor(){super(),this.hass=void 0,this.editor=null,this.path="",this.label="Padding",this.helper="",this.disabled=false}static get styles(){return g`
            :host {
                display: block;
            }

            .padding-editor {
                display: flex;
                flex-direction: column;
                gap: 12px;
                padding: 8px;
            }

            .label {
                font-weight: var(--ha-font-weight-medium);
                color: var(--primary-text-color, #212121);
                font-size: var(--ha-font-size-m);
                padding: 2px 8px;
            }

            .padding-grid {
                display: grid;
                grid-template-columns: 80px 80px 80px;
                grid-template-rows: 60px 60px 60px;
                gap: 8px;
                justify-content: center;
                align-items: center;
                padding: 16px 16px 24px 16px;
                background: var(--primary-background-color, #fff);
                border: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                border-radius: var(--ha-card-border-radius, 12px);
            }

            .padding-cell {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 4px;
            }

            .padding-cell.top {
                grid-column: 2;
                grid-row: 1;
            }

            .padding-cell.left {
                grid-column: 1;
                grid-row: 2;
            }

            .padding-cell.center {
                grid-column: 2;
                grid-row: 2;
                background: var(--primary-color, #f5f5f5);
                border: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                border-radius: 12px;
                font-size: var(--ha-font-size-s);
                color: var(--text-primary-color, #757575);
                font-weight: var(--ha-font-weight-medium);
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            .padding-cell.right {
                grid-column: 3;
                grid-row: 2;
            }

            .padding-cell.bottom {
                grid-column: 2;
                grid-row: 3;
            }

            .padding-label {
                font-size: var(--ha-font-size-s);
                font-weight: var(--ha-font-weight-bold);
                color: var(--secondary-text-color, #757575);
                text-transform: uppercase;
                letter-spacing: 1px;
                margin-bottom: 2px;
            }

            input[type="number"] {
                width: 70px;
                height: 36px;
                padding: 8px;
                border: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                border-radius: 4px;
                background: var(--card-background-color, #fff);
                color: var(--primary-text-color, #212121);
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                text-align: center;
                font-family: inherit;
                transition: all 0.2s ease;
                box-sizing: border-box;
            }

            input[type="number"]:focus {
                outline: none;
                border-color: var(--primary-color, #03a9f4);
                box-shadow: 0 0 0 1px var(--primary-color, #03a9f4);
            }

            input[type="number"]:hover:not(:disabled) {
                border-color: var(--primary-color, #03a9f4);
            }

            input[type="number"]:disabled {
                opacity: 0.5;
                cursor: not-allowed;
                background: var(--disabled-color, #f0f0f0);
            }

            .helper {
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #757575);
                padding: 0 8px;
                font-style: italic;
            }
        `}_getValue(){return this.editor?._getConfigValue(this.path)}_getSideValue(e){const t=this._getValue();return t==null?"":typeof t=="number"?t:typeof t=="object"&&t[e]||""}_isUniform(){const e=this._getValue();return typeof e=="number"||e===null||e===void 0}_handleSelectorChange(e,t){if(this.disabled)return;const r=t.detail.value,i=this._getValue();if(typeof i=="number"||i===null||i===void 0){const a=i||0,l={top:a,right:a,bottom:a,left:a};l[e]=r===""?0:Number(r),this.editor._setConfigValue(this.path,l)}else{const a={...i};a[e]=r===""?0:Number(r),this.editor._setConfigValue(this.path,a)}this.requestUpdate()}_renderSideInput(e,t){const r=this._getSideValue(e);return d`
            <div class="padding-cell ${e}">
                <div class="padding-label">${t}</div>
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{number:{min:0,step:1,mode:"box"}}}
                    .value=${r}
                    .disabled=${this.disabled}
                    @value-changed=${i=>this._handleSelectorChange(e,i)}>
                </ha-selector>
            </div>
        `}connectedCallback(){super.connectedCallback(),p(this)}updated(){p(this)}disconnectedCallback(){super.disconnectedCallback(),b(this)}render(){const e=this._getValue(),t=this.path?this.editor?._getSchemaForPath?.(this.path):null;if(f(e))return m(this.editor,this.path,t,e,this.label||"Padding","number");if(v(this.editor,this.path,e))return x(this.editor,this.path,e,this.label||"Padding");const r=this._renderGrid();return!this.disabled&&y(this.editor,t)?w(this.editor,this.path,t,e,r):r}_renderGrid(){return d`
            <div class="padding-editor">
                ${this.label?d`<div class="label">${this.label}</div>`:""}

                <div class="padding-grid">
                    ${this._renderSideInput("top","TOP")}
                    ${this._renderSideInput("left","LEFT")}

                    <div class="padding-cell center">
                        Content
                    </div>

                    ${this._renderSideInput("right","RIGHT")}
                    ${this._renderSideInput("bottom","BOTTOM")}
                </div>

                ${this.helper?d`<div class="helper">${this.helper}</div>`:""}
            </div>
        `}};s(n,"LCARdSPaddingEditor");let o=n;customElements.get("lcards-padding-editor")||customElements.define("lcards-padding-editor",o);
//# sourceMappingURL=lcards-padding-editor-bffkOj3t.js.map
