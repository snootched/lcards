var p=Object.defineProperty;var r=(c,e)=>p(c,"name",{value:e,configurable:true});import{i as u,g as _,A as a,b as l}from"./lcards-main-I94FrSAC.js";import"./lcards-form-section-Pm0F4eiv.js";import{L as g}from"./LCARdSBaseEditor-B7MX4cON.js";import"./lcards-color-section-v2-D9u47fDX.js";import"./lcards-padding-editor-ET3xXR1_.js";const $=["default","active","inactive","unavailable","zero","non_zero"],d=class d2 extends u{static get properties(){return{editor:{type:Object},config:{type:Object},basePath:{type:String},name:{type:String},inherits:{type:Boolean},zones:{type:Object},suggestedStates:{type:Array},omit:{type:Array}}}constructor(){super(),this.editor=null,this.config=null,this.basePath="",this.name="",this.inherits=false,this.zones=null,this.suggestedStates=$,this.omit=[]}static get styles(){return _`
            :host { display: block; }
        `}_has(e){return this.omit?.includes(e)?false:!!this.editor?._getSchemaForPath?.(`${this.basePath}.${e}`)}_value(e){return this.editor?._getConfigValue?.(`${this.basePath}.${e}`)}_field(e,t){return this._has(e)?g.renderField(this.editor,`${this.basePath}.${e}`,t):a}_help(e,t,s="Inherits from defaults"){return this.inherits&&this._value(e)===void 0?s:t}_renderFit(){if(!this._has("fit")||this.editor?._pathApplies?.(`${this.basePath}.fit`)===false)return a;const e=this._value("fit"),t=e===true||e&&typeof e=="object",s=e&&typeof e=="object"?e:{},o=this.editor?.hass;return l`
            <ha-selector
                .hass=${o}
                .selector=${{boolean:{}}}
                .value=${t}
                .label=${"Fit text to its zone"}
                .helper=${this._help("fit","Shrink, then wrap, then cut text that is too long for its zone. Ignored with Stretch Width.","Inherits from defaults (off)")}
                @value-changed=${i=>this._setFit(i.detail.value?t?e:true:void 0)}>
            </ha-selector>
            ${t?l`
                <ha-selector .hass=${o} .selector=${{number:{mode:"box",min:1,unit_of_measurement:"px"}}}
                    .value=${s.min_font_size} .label=${"Smallest font size"}
                    .helper=${"Blank: 60% of the font size, not below 8"}
                    @value-changed=${i=>this._setFitOption("min_font_size",i.detail.value)}>
                </ha-selector>
                <ha-selector .hass=${o} .selector=${{number:{mode:"box",min:1,step:1}}}
                    .value=${s.max_lines} .label=${"Most lines"}
                    .helper=${"Blank: 2. 1 shrinks the text without wrapping it"}
                    @value-changed=${i=>this._setFitOption("max_lines",i.detail.value)}>
                </ha-selector>
                <ha-selector .hass=${o}
                    .selector=${{select:{mode:"dropdown",options:[{value:"ellipsis",label:"End with an ellipsis"},{value:"clip",label:"Cut it off"}]}}}
                    .value=${s.overflow??"ellipsis"} .label=${"Still too long"}
                    @value-changed=${i=>this._setFitOption("overflow",i.detail.value==="ellipsis"?void 0:i.detail.value)}>
                </ha-selector>
            `:a}
        `}_setFit(e){this.editor?._setConfigValue?.(`${this.basePath}.fit`,e)}_setFitOption(e,t){const s=this._value("fit"),o={...s&&typeof s=="object"?s:{}};t==null||t===""?delete o[e]:o[e]=t,this._setFit(Object.keys(o).length?o:true)}render(){const e=this.basePath,t=this.name?this.name.charAt(0).toUpperCase()+this.name.slice(1):"",s=this.zones&&Object.keys(this.zones).length>1?this.zones:null,o=r(i=>i.some(n=>this._has(n)),"any");return l`
            ${this._field("show",{label:t?`Show ${t}`:"Show"})}
            ${this._field("content",{label:"Content",helper:"Text content: supports templates like {entity.state}"})}
            ${this._field("display_format",{label:"Display Format",helper:this._help("display_format","How entity state tokens are rendered: friendly, raw, parts, or unit","Inherits from defaults: friendly = translated by Home Assistant, raw = actual state, parts = value+unit, unit = unit only")})}
            ${this._field("position",{label:"Position",helper:"Where to display this text"})}

            ${s?l`
                <ha-selector
                    .hass=${this.editor?.hass}
                    .selector=${{select:{mode:"dropdown",options:Object.entries(s).map(([i,n])=>({value:i,label:typeof n=="string"&&n?n:i.replace(/_/g," ").replace(/\b\w/g,f=>f.toUpperCase())}))}}}
                    .value=${this._value("zone")||Object.keys(s)[0]}
                    .label=${"Zone"}
                    .helper=${"Which named layout zone this text field is routed to"}
                    @value-changed=${i=>this.editor?._setConfigValue?.(`${e}.zone`,i.detail.value)}>
                </ha-selector>
            `:a}

            ${o(["font_weight","font_family","font_size","letter_spacing","fit"])?l`
                <lcards-form-section header="Font" description="Set font family, weight, size and spacing" icon="mdi:format-font"
                    ?expanded=${false} ?outlined=${true} headerLevel="6" ?compact=${true}>
                    ${this._field("font_family",{label:"Font Family",helper:this._help("font_family","")})}
                    ${this._field("font_weight",{label:"Font Weight",helper:this._help("font_weight","")})}
                    ${this._field("font_size",{label:"Font Size (px)",helper:this._has("font_size_percent")?this._help("font_size","Absolute font size in px: overrides Font Size % when set explicitly","Inherits from defaults: use this OR Font Size %, not both"):this._help("font_size","")})}
                    ${this._field("letter_spacing",{label:"Letter Spacing",helper:this._help("letter_spacing","")})}
                    ${this._renderFit()}

                    ${o(["font_size_percent","cap_height_ratio","stretch"])?l`
                        <lcards-form-section header="Fill Sizing"
                            description="Scale text to fill the card height. Use Font Size % + Cap Height Ratio instead of Font Size (px)."
                            icon="mdi:arrow-expand-vertical"
                            ?expanded=${!!(this._value("font_size_percent")||this._value("cap_height_ratio")||this._value("stretch"))}
                            ?outlined=${false} headerLevel="6" ?compact=${true}>
                            ${this._field("font_size_percent",{label:"Font Size (% of height)",helper:"Scales font so cap glyphs fill this % of the card height (when Cap Height Ratio is also set). Use instead of Font Size (px)."})}
                            ${this._field("cap_height_ratio",{label:"Cap Height Ratio",helper:"Ratio of visible cap glyph height to the font em-square. Antonio ≈ 0.86. Adjust per font until caps fill the box. Has no effect without Font Size %."})}
                            ${this._field("stretch",{label:"Stretch Width",helper:"Stretch/compress glyphs to fill a fraction of the available width. true or 1 = 100%, 0.8 = 80%"})}
                        </lcards-form-section>
                    `:a}
                </lcards-form-section>
            `:a}

            ${o(["anchor","baseline","text_transform","rotation"])?l`
                <lcards-form-section header="Alignment" description="Text transform and rotation, and anchor and baseline where the card takes them"
                    icon="mdi:format-align-left" ?expanded=${false} ?outlined=${true} headerLevel="6" ?compact=${true}>
                    ${this._field("anchor",{label:"Anchor",helper:this._help("anchor","Text anchor (start/middle/end)")})}
                    ${this._field("baseline",{label:"Baseline",helper:this._help("baseline","Baseline alignment")})}
                    ${this._field("text_transform",{label:"Text Transform",helper:this._help("text_transform","Text transformation")})}
                    ${this._field("rotation",{label:"Rotation",helper:this._help("rotation","Rotation angle in degrees","Inherits from defaults (0°)")})}
                </lcards-form-section>
            `:a}

            ${this._has("padding")?l`
                <lcards-form-section header="Padding" description="Override default padding settings" icon="mdi:move-resize"
                    ?expanded=${false} ?outlined=${true} headerLevel="6" ?compact=${true}>
                    <lcards-padding-editor
                        .editor=${this.editor}
                        .config=${this.config}
                        path="${e}.padding"
                        label="${t||"Field"} Padding"
                        helper="${this._help("padding","Custom padding for this field")}">
                    </lcards-padding-editor>
                </lcards-form-section>
            `:a}

            ${this._has("background")?l`
                <lcards-form-section header="Background" description="Text background rectangle (bar-break effect)" icon="mdi:rectangle"
                    ?expanded=${false} ?outlined=${true} headerLevel="6" ?compact=${true}>
                    <lcards-color-section-v2
                        .editor=${this.editor}
                        .config=${this.config}
                        basePath="${e}.background"
                        header="Background Colour"
                        description="${this.inherits?"Override default background colour per state":"Background colour for different entity states"}"
                        .suggestedStates=${this.suggestedStates}
                        ?allowCustomStates=${true}
                        ?expanded=${false}>
                    </lcards-color-section-v2>
                    ${this._field("background_padding",{label:"Background Padding",helper:this._help("background_padding","")})}
                    ${this._field("background_radius",{label:"Background Corner Radius",helper:this._help("background_radius","")})}
                    ${this._field("background_width",{label:"Background Width (Fixed)",helper:"Exact px width: overrides auto-sizing. Text overflows if content is wider."})}
                    ${this._field("background_min_width",{label:"Background Min Width",helper:"Auto-sizes with text but never shrinks below this value, so safe for dynamic content."})}
                </lcards-form-section>
            `:a}

            ${this._has("color")?l`
                <lcards-color-section-v2
                    .editor=${this.editor}
                    .config=${this.config}
                    basePath="${e}.color"
                    header="Field Colours"
                    description="Override default colour settings"
                    .suggestedStates=${this.suggestedStates}
                    ?allowCustomStates=${true}
                    ?expanded=${false}>
                </lcards-color-section-v2>
            `:a}
        `}};r(d,"LCARdSTextFieldEditor");let h=d;customElements.get("lcards-text-field-editor")||customElements.define("lcards-text-field-editor",h);
//# sourceMappingURL=lcards-text-field-editor-CBzOP00M.js.map
