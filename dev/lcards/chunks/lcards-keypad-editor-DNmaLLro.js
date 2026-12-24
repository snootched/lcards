var v=Object.defineProperty;var h=(m,t)=>v(m,"name",{value:t,configurable:true});import{g as w,b as l,aX as y,aY as f,t as K,aZ as b,q as S,a_ as O}from"./lcards-main-DwGTr9sB.js";import{LCARdSSelectMenuEditor as x}from"./lcards-select-menu-editor-IdylJnpC.js";import{l as C,L as d}from"./LCARdSBaseEditor-DTEv-Ma0.js";import{r as $}from"./filter-chips-DZ8GrePw.js";import{r as E}from"./lcards-sound-source-selector-C3vtF4OW.js";import"./lcards-color-list-8S36F70F.js";import"./lcards-color-picker-C8Olu9zP.js";const P=[{value:"phone",label:"Phone (1 2 3 on top)",title:"1 2 3 on top, then CLR 0 ENT"},{value:"calculator",label:"Calculator (7 8 9 on top)",title:"7 8 9 on top, then CLR 0 ENT"},{value:"alarm",label:"Alarm (with arm keys)",title:"Phone digits, DEL, and ARM HOME, ARM AWAY, DISARM"},{value:"own",label:"Your own",title:"Your own list of keys"}],T=[["top-left","Top left"],["top-center","Top centre"],["top-right","Top right"],["center-left","Centre left"],["center","Centre"],["center-right","Centre right"],["bottom-left","Bottom left"],["bottom-center","Bottom centre"],["bottom-right","Bottom right"]].map(([m,t])=>({value:m,label:t})),g={digit:"Types its value",clear:"Clear (CLR)",backspace:"Delete the last character (DEL)",enter:"Send (ENT)",readout:"Readout: shows the entry",arm_home:"Arm home",arm_away:"Arm away",arm_night:"Arm night",arm_vacation:"Arm vacation",disarm:"Disarm",action:"Runs its own tap action"},A="M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z",R="M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",k=class k2 extends x{static get properties(){return{...super.properties,_expandedKey:{type:Number,state:true},_expandedRole:{type:String,state:true},_sendMode:{type:String,state:true},_keysOpen:{type:Boolean,state:true}}}static get styles(){return[super.styles,w`
                .key-role { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
                /* the keypad's own sections: an even gap between stacked fields */
                lcards-form-section.kp > * + * { margin-top: var(--ha-space-3); }
                lcards-form-section.kp > ha-switch { display: flex; }
                .option-body > * + * { margin-top: var(--ha-space-3); }
            `]}constructor(){super(),this.cardType="keypad",this._expandedKey=null,this._expandedRole=null,this._addKeyValue="",this._rolesOpen=false,this._keysOpen=false,this._sendMode=""}_getTabDefinitions(){return[{label:"Config",content:h(()=>this._renderKeypadConfigTab(),"content")},{label:"Keys",content:h(()=>this._renderKeysTab(),"content")},{label:"Grid",content:h(()=>this._renderGridTab(),"content")},{label:"Style",content:h(()=>this._renderStyleTab(),"content")},...this._getUtilityTabs()]}_gridDefaultsNote(){return"Defaults: 3 columns with an 8 px gap, the rows sharing the card's height. Set columns for your own keys."}_templateKeepsPreset(){return true}_templateGuide(){return l`
            <ul>
                <li><strong>preset</strong>: a button preset for every key, in place of the keypad preset's (lozenge, barrel, outline ...).</li>
                <li><strong>style</strong>: fill, border and radius. A fill here replaces the colours the keys take in turn and the role keys' own.</li>
                <li><strong>text.label</strong>: where a key's label sits and its size; <strong>text.code</strong>: the small corner number.</li>
                <li><strong>animations</strong>: in place of the short pulse on a key press.</li>
            </ul>
            <p>The readout is not a key: it has its own settings under <code>roles.readout</code>. One role's keys are set on the Keys tab.</p>
        `}_getKeypadPresetOptions(){return(window.lcards?.core?.stylePresetManager?.getAvailablePresets?.("keypad")||[]).map(s=>({value:s,label:`${s.replace(/-/g," ").replace(/\b\w/g,i=>i.toUpperCase())}${s===y?" (default)":""}`}))}_getKeyShapeOptions(){const t=this._keypadPreset().key?.preset,s=window.lcards?.core?.stylePresetManager,i=h(o=>(s?.getPreset?.("button",o)??{}).height==null,"fits"),e=(s?.getAvailablePresets?.("button")||[]).filter(o=>i(o)||o===this.config?.button_template?.preset),a=h(o=>o.replace(/-/g," ").replace(/\b\w/g,n=>n.toUpperCase()),"title");return[{value:"",label:`(The keypad preset's${t?`: ${a(t)}`:""})`},...e.map(o=>({value:o,label:a(o)}))]}_setTemplatePreset(t){const s=JSON.parse(JSON.stringify(this.config?.button_template??{}));t?s.preset=t:delete s.preset,Object.keys(s).length?this._setConfigExact("button_template",s):this._removeConfigPath("button_template")}_keypadPreset(){const t=window.lcards?.core?.stylePresetManager;return t?.getPreset?.("keypad",this.config?.preset||y)??t?.getPreset?.("keypad",y)??{}}_presetLabel(){const t=this._keypadPreset().key??{},s=this.config?.button_template?.preset||t.preset;return{...(s?window.lcards?.core?.stylePresetManager?.getPreset?.("button",s):null)?.text?.label??{},...t.text?.label??{}}}_roles(){const t=this._keypadPreset().roles??{},s=this.config?.roles??{},i={};for(const e of new Set([...Object.keys(t),...Object.keys(s)]))i[e]={...t[e]??{},...s[e]??{}};return i}_renderKeypadConfigTab(){const t=this.config?.mask??true,s=t===false?"show":t===true?"dots":"char",i=!!this.config?.submit_action||this._sendMode==="action",e=this.config?.button_template?.text?.label??{},a=this._presetLabel();return l`
            <lcards-form-section class="kp"
                header="Send to"
                description="What the entry goes to when a send key is pressed"
                icon="mdi:send-lock-outline"
                ?expanded=${true}
                outlined>
                ${C("keypad-send","data-keypad-send",i?"action":"entity",[["entity","An entity","An alarm panel, a lock, or a text or number entity"],["action","An action","An action of your own, a script that checks the code for example"]],o=>this._pickSendMode(o))}
                ${i?l`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Action"}
                        .helper=${"Runs when a send key is pressed (a script that checks the code, say); the entry is added to its data"}
                        .required=${false}
                        .selector=${{ui_action:{actions:["perform-action"],default_action:"perform-action"}}}
                        .value=${{action:"perform-action",...this.config?.submit_action??{}}}
                        @value-changed=${o=>this._setSubmitAction(o.detail.value)}>
                    </ha-selector>
                    ${d.renderField(this,"entry_key",{label:"Data key for the entry",helper:"The entry goes into the action's data under this name (code by default)"})}
                `:l`
                    ${d.renderField(this,"entity",{label:"Entity",helper:"An alarm panel or lock takes the entry as its code; a text or number entity is set to it"})}
                    ${d.renderField(this,"arm_mode",{label:"Arm mode",helper:"How the send key arms an alarm that is disarmed"})}
                `}
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Entry"
                description="How long an entry is, how the readout shows it and when it clears"
                icon="mdi:form-textbox-password"
                ?expanded=${true}
                outlined>
                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                    ${d.renderField(this,"max_length",{label:"Longest entry"})}
                    ${d.renderField(this,"clear_after",{label:"Clear after (seconds)"})}
                </div>
                ${d.renderField(this,"auto_submit",{label:"Send when the entry is full"})}
                ${$({options:[{value:"dots",label:"Dots"},{value:"char",label:"Own character"},{value:"show",label:"Show the entry"}],selected:s,onSelect:h(o=>{o==="dots"?this._removeConfigPath("mask"):o==="show"?this._setConfigValue("mask",false):this._setConfigValue("mask","*")},"onSelect")})}
                ${s==="char"?l`<div class="mask-char">${d.renderField(this,"mask",{label:"Mask character",selectorOverride:{text:{}}})}</div>`:""}
                ${d.renderField(this,"denied_text",{label:"Refused text"})}
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Look"
                description="The keypad preset sets the whole look; change parts of it here, per role on the Keys tab, or for every key on the Style tab"
                icon="mdi:palette-outline"
                ?expanded=${true}
                outlined>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Keypad preset"}
                    .required=${false}
                    .helper=${"The keys' shape and text, their colours, the readout and the role keys"}
                    .selector=${{select:{mode:"dropdown",options:this._getKeypadPresetOptions()}}}
                    .value=${this.config?.preset||y}
                    @value-changed=${o=>this._setConfigValue("preset",!o.detail.value||o.detail.value===y?void 0:o.detail.value)}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Key shape"}
                    .required=${false}
                    .helper=${"A button preset for every key, in place of the keypad preset's. A role can have its own shape under Roles on the Keys tab (Full style)"}
                    .selector=${{select:{mode:"dropdown",options:this._getKeyShapeOptions()}}}
                    .value=${this.config?.button_template?.preset??""}
                    @value-changed=${o=>this._setTemplatePreset(o.detail.value)}>
                </ha-selector>
                <ha-switch
                    .checked=${this.config?.decorations??this._keypadPreset().decorations??false}
                    @change=${o=>{const n=o.target.checked;n===(this._keypadPreset().decorations??false)?this._removeConfigPath("decorations"):this._setConfigValue("decorations",n)}}>
                    Numbers in the key corners
                </ha-switch>
                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Label position"}
                        .helper=${"Where the label sits on every key"}
                        .required=${false}
                        .selector=${{select:{mode:"dropdown",options:T}}}
                        .value=${e.position??a.position??"center"}
                        @value-changed=${o=>this._setTemplateLabel("position",o.detail.value,a.position??"center")}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Label size"}
                        .helper=${"Per cent of the key's height"}
                        .required=${false}
                        .selector=${{number:{mode:"box",min:5,max:100,step:1,unit_of_measurement:"%"}}}
                        .value=${e.font_size_percent??a.font_size_percent??""}
                        @value-changed=${o=>this._setTemplateLabel("font_size_percent",o.detail.value,a.font_size_percent)}>
                    </ha-selector>
                </div>
                <div class="helper-text">Key colours: the keys take these in turn (the list repeats). Keys whose role has a colour of its own keep it: CLR, DEL and ENT, and any role you colour under Roles on the Keys tab. Empty uses the preset's colours.</div>
                <lcards-color-list
                    .hass=${this.hass}
                    .colors=${Array.isArray(this.config?.colors)?this.config.colors:[]}
                    .label=${"Key colours"}
                    .description=${"The keys take these in turn. Empty: the preset's colours."}
                    @colors-changed=${o=>{const n=o.detail.colors?.filter(Boolean)??[];n.length?this._setConfigExact("colors",n):this._removeConfigPath("colors")}}>
                </lcards-color-list>
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Card Identification"
                description="ID and tags for rules engine and animation targeting"
                icon="mdi:tag"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                ${d.renderField(this,"id",{label:"Card ID",helper:"Unique identifier for rules engine targeting"})}
                ${d.renderField(this,"tags",{label:"Tags",helper:"Tags for rules engine categorization"})}
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Card Dimensions"
                description="Override height and width: most layouts size the card"
                icon="mdi:resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                    ${d.renderField(this,"height")}
                    ${d.renderField(this,"width")}
                    ${d.renderField(this,"min_height")}
                    ${d.renderField(this,"min_width")}
                </div>
            </lcards-form-section>
        `}_pickSendMode(t){if(this._sendMode=t==="action"?"action":"",t==="action"||!this.config?.submit_action)return;const{submit_action:s,entry_key:i,...e}=this.config;this._replaceConfig(e)}_setSubmitAction(t){const{perform_action:s,data:i,target:e}=t??{};if(!s)return;const a={perform_action:s};i&&Object.keys(i).length&&(a.data=i),e&&Object.keys(e).length&&(a.target=e),this._setConfigExact("submit_action",a)}_setTemplateLabel(t,s,i){const e=JSON.parse(JSON.stringify(this.config?.button_template??{})),a=e.text??={},o=a.label??={};s==null||s===""||s===i?delete o[t]:o[t]=s,Object.keys(o).length||delete a.label,Object.keys(a).length||delete e.text,Object.keys(e).length?this._setConfigExact("button_template",e):this._removeConfigPath("button_template")}_keySet(){const t=this.config?.keys;return Array.isArray(t)?"own":typeof t=="string"&&t in f?t:"phone"}_ownKeys(){return Array.isArray(this.config?.keys)?[...this.config.keys]:[]}async _pickKeySet(t){const s=this._keySet();if(t!==s){if(t==="own"){this._keysOpen=true;const i=f[s]??f.phone;this._setConfigExact("keys",JSON.parse(JSON.stringify(i)));return}s==="own"&&!await K({title:"Use a built-in key set?",message:"Your own keys are deleted and the built-in set takes their place.",confirmText:"Use the set"})||(this._expandedKey=null,t==="phone"?this._removeConfigPath("keys"):this._setConfigExact("keys",t))}}_writeKeys(t){this._setConfigExact("keys",t)}_compactKey(t){const s={};for(const[e,a]of Object.entries(t))a!=null&&a!==""&&(s[e]=a);s.role==="digit"&&delete s.role;const i=Object.keys(s);return i.length===1&&i[0]==="value"?String(s.value):s}_setKeyField(t,s,i){const e=this._ownKeys(),a=e[t],o=typeof a=="object"&&a!==null?{...a}:{value:String(a)};o[s]=i,s==="role"&&i!=="digit"&&i!=="action"&&delete o.value,s==="role"&&i!=="action"&&delete o.tap_action,e[t]=this._compactKey(o),this._writeKeys(e)}_moveKey(t,s){if(t===s)return;const i=this._ownKeys(),[e]=i.splice(t,1);i.splice(s,0,e),this._expandedKey=null,this._writeKeys(i)}_removeKey(t){const s=this._ownKeys();s.splice(t,1),this._expandedKey=null,this._writeKeys(s)}_addKey(){const t=this._addKeyValue.trim();t&&(this._writeKeys([...this._ownKeys(),t]),this._addKeyValue="",this.requestUpdate())}_setRoleSetting(t,s,i){const e=JSON.parse(JSON.stringify(this.config?.roles??{})),a=i==null||i==="",o=[e];let n=e[t]??={};o.push(n);for(const p of s.slice(0,-1))n=n[p]??={},o.push(n);const c=s[s.length-1];a?delete n[c]:n[c]=i;const r=[t,...s.slice(0,-1)];for(let p=o.length-1;p>0&&!Object.keys(o[p]).length;p--)delete o[p-1][r[p-1]];Object.keys(e).length?this._setConfigExact("roles",e):this._removeConfigPath("roles")}_setRoleColor(t,s){const i=JSON.parse(JSON.stringify(this.config?.roles??{})),e=i[t]??={};s?e.color=s:delete e.color,typeof e.style?.card?.color?.background=="string"&&(delete e.style.card.color.background,Object.keys(e.style.card.color).length||delete e.style.card.color,Object.keys(e.style.card).length||delete e.style.card,Object.keys(e.style).length||delete e.style),this._writeRoles(i,t)}_resetRole(t){const s=JSON.parse(JSON.stringify(this.config?.roles??{}));delete s[t],this._writeRoles(s,t)}_writeRoles(t,s){t[s]&&!Object.keys(t[s]).length&&delete t[s],Object.keys(t).length?this._setConfigExact("roles",t):this._removeConfigPath("roles")}_openRoleStyleEditor(t){const s=["preset","style","text","animations"],i=this.config?.roles?.[t]??{};this._openButtonEditorDialog({title:`Style of the ${g[t]??t} keys`,value:Object.fromEntries(Object.entries(i).filter(([e])=>s.includes(e))),onSave:h(e=>{const a=this._sanitizeButtonTemplate(e),o=JSON.parse(JSON.stringify(this.config?.roles??{})),n=Object.fromEntries(Object.entries(o[t]??{}).filter(([c])=>!s.includes(c)));for(const c of s){const r=a[c];r!=null&&!(typeof r=="object"&&!Object.keys(r).length)&&(n[c]=r)}o[t]=n,this._writeRoles(o,t)},"onSave")})}_openKeyStyleEditor(t){const s=["preset","style","text","animations"],i=this._ownKeys()[t],e=typeof i=="object"&&i!==null?i:{value:String(i)};this._openButtonEditorDialog({title:`Style of the ${b(i,t,this._roles()).label||e.role||"key"} key`,value:Object.fromEntries(Object.entries(e).filter(([a])=>s.includes(a))),onSave:h(a=>{const o=this._sanitizeButtonTemplate(a),n=this._ownKeys(),c=n[t],r=Object.fromEntries(Object.entries(typeof c=="object"&&c!==null?c:{value:String(c)}).filter(([p])=>!s.includes(p)));for(const p of s){const u=o[p];u!=null&&!(typeof u=="object"&&!Object.keys(u).length)&&(r[p]=u)}n[t]=this._compactKey(r),this._writeKeys(n)},"onSave")})}_renderRolesSection(t){const s=this.config?.roles??{},i=this._keypadPreset().roles??{};return l`
            <lcards-form-section class="kp"
                header="Roles"
                description="Every key of one kind at once: a label, icon, colour or full style for the role's keys. One key alone is under Keys below"
                icon="mdi:shape-outline"
                ?expanded=${this._rolesOpen}
                outlined>
                <div class="options-list">
                    ${t.map(e=>{const a=s[e]??{},o=this._expandedRole===e,n=a.style?.card?.color?.background,c=a.color??(typeof n=="string"?n:"");return l`
                            <div class="option-row">
                                <div class="option-header" @click=${()=>{this._expandedRole=o?null:e}}>
                                    <ha-icon class="option-icon" icon=${a.icon||i[e]?.icon||(e==="digit"?"mdi:numeric":"mdi:keyboard-outline")}></ha-icon>
                                    <div class="option-info">
                                        <div class="option-title-row">
                                            <span class="option-title">${g[e]??e}</span>
                                            ${Object.keys(a).length?l`<span class="layer-badge">SET</span>`:""}
                                        </div>
                                        <div class="option-details key-role">${e}</div>
                                    </div>
                                    <ha-icon class="expand-icon ${o?"expanded":""}" icon="mdi:chevron-down"></ha-icon>
                                </div>
                                ${o?l`
                                    <div class="option-body">
                                        ${e==="digit"||e==="readout"?"":l`
                                            <ha-input .label=${"Label"} .hint=${`Blank: ${i[e]?.label??"the role's name"}`}
                                                .value=${a.label??""}
                                                @change=${r=>this._setRoleSetting(e,["label"],r.target.value)}>
                                            </ha-input>`}
                                        ${e==="readout"?"":l`
                                            <ha-selector .hass=${this.hass} .label=${"Icon"} .required=${false}
                                                .selector=${{icon:{}}}
                                                .value=${a.icon||""}
                                                @value-changed=${r=>this._setRoleSetting(e,["icon"],r.detail.value)}>
                                            </ha-selector>`}
                                        <lcards-color-picker
                                            .hass=${this.hass}
                                            .label=${e==="readout"?"Background":"Colour"}
                                            .value=${c}
                                            ?showPreview=${true}
                                            @value-changed=${r=>this._setRoleColor(e,r.detail.value)}>
                                        </lcards-color-picker>
                                        <div style="display:flex;gap:var(--ha-space-2);flex-wrap:wrap">
                                            ${c?l`
                                                <ha-button appearance="filled" variant="neutral" size="s" @click=${()=>this._setRoleColor(e,void 0)}>
                                                    <ha-icon slot="start" icon="mdi:palette-swatch-outline"></ha-icon>
                                                    Clear colour
                                                </ha-button>`:""}
                                            <ha-button appearance="filled" variant="neutral" size="s" @click=${()=>this._openRoleStyleEditor(e)}>
                                                <ha-icon slot="start" icon="mdi:pencil"></ha-icon>
                                                Full style…
                                            </ha-button>
                                            ${Object.keys(a).length?l`
                                                <ha-button appearance="filled" variant="neutral" size="s" @click=${()=>this._resetRole(e)}>
                                                    <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                                                    Reset this role
                                                </ha-button>`:""}
                                        </div>
                                    </div>`:""}
                            </div>`})}
                </div>
                ${E({header:"Colour, or the full style",icon:"mdi:palette-outline",body:l`
                        <p><strong>Colour</strong> is the quick way: it is the keys' fill, or their outline and label when their button preset has no fill (outline).</p>
                        <p><strong>Full style…</strong> opens the button editor for the role's keys: a button preset of their own, fill and border separately, a colour by the entity's state, text, animations.</p>
                        <p>The key colours on the Config tab go to the keys whose role has no colour; a colour here wins over them.</p>
                    `})}
            </lcards-form-section>
        `}_renderKeysTab(){const t=this._keySet(),s=t==="own",i=s?this._ownKeys():[...f[t]??[]];return l`
            <lcards-form-section class="kp"
                header="Key set"
                description="A built-in set, or your own list of keys"
                icon="mdi:dialpad"
                ?expanded=${true}
                outlined>
                ${$({options:P,selected:t,onSelect:h(e=>this._pickKeySet(e),"onSelect")})}
                ${s?"":l`<lcards-message type="info">Pick Your own to change, add or move keys. It starts from this set.</lcards-message>`}
            </lcards-form-section>

            ${this._renderRolesSection([...new Set(i.map((e,a)=>b(e,a).role))])}

            <lcards-form-section class="kp"
                header="Keys"
                description="${i.length} key${i.length===1?"":"s"}, in grid order${s?": each with its own settings":""}"
                icon="mdi:format-list-bulleted"
                ?expanded=${this._keysOpen}
                outlined>
                <ha-sortable handle-selector=".drag-handle" draggable-selector=".option-row" .disabled=${!s}
                    @item-moved=${e=>this._moveKey(e.detail.oldIndex,e.detail.newIndex)}>
                    <div class="options-list">
                        ${S(i,(e,a)=>a,(e,a)=>this._renderKeyRow(e,a,s))}
                    </div>
                </ha-sortable>
                ${s?l`
                    <div class="add-option-row">
                        <ha-input
                            label="New key (what it types)"
                            .value=${this._addKeyValue}
                            @input=${e=>{this._addKeyValue=e.target.value}}
                            @keydown=${e=>{e.key==="Enter"&&this._addKey()}}>
                        </ha-input>
                        <ha-icon-button .label=${"Add key"} .path=${R} @click=${()=>this._addKey()}></ha-icon-button>
                    </div>`:""}
            </lcards-form-section>
        `}_renderKeyRow(t,s,i){const e=b(t,s,this._roles()),a=i&&this._expandedKey===s,o=e.role==="readout"?"Readout":e.label||e.value;return l`
            <div class="option-row">
                <div class="option-header" @click=${()=>{i&&(this._expandedKey=a?null:s)}}>
                    ${i?l`<ha-icon class="drag-handle" icon="mdi:drag" @click=${n=>n.stopPropagation()}></ha-icon>`:""}
                    <ha-icon class="option-icon" icon=${e.icon||(e.role==="digit"?"mdi:numeric":"mdi:keyboard-outline")}></ha-icon>
                    <div class="option-info">
                        <div class="option-title-row">
                            <span class="option-title">${o}</span>
                            ${e.span>1?l`<span class="layer-badge">SPAN ${e.span}</span>`:""}
                        </div>
                        <div class="option-details key-role">${g[e.role]??e.role}</div>
                    </div>
                    ${i?l`
                        <div class="option-actions">
                            <ha-icon-button .label=${"Delete"} .path=${A}
                                @click=${n=>{n.stopPropagation(),this._removeKey(s)}}></ha-icon-button>
                        </div>
                        <ha-icon class="expand-icon ${a?"expanded":""}" icon="mdi:chevron-down"></ha-icon>`:""}
                </div>
                ${a?l`<div class="option-body">${this._renderKeyBody(e,t,s)}</div>`:""}
            </div>
        `}_renderKeyBody(t,s,i){const e=typeof s=="object"&&s!==null?s:{value:s},a=h((o,n,c)=>l`
            <ha-input .label=${n} .hint=${c}
                .value=${e[o]!=null?String(e[o]):""}
                @change=${r=>this._setKeyField(i,o,r.target.value||void 0)}>
            </ha-input>`,"text");return l`
            <ha-selector .hass=${this.hass} .label=${"Role"} .required=${false}
                .selector=${{select:{mode:"dropdown",options:O.map(o=>({value:o,label:g[o]??o}))}}}
                .value=${t.role}
                @value-changed=${o=>this._setKeyField(i,"role",o.detail.value||"digit")}>
            </ha-selector>
            <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                ${t.role==="digit"||t.role==="action"?a("value","Value","What the key types"):""}
                ${t.role==="readout"?"":a("label","Label","Blank: its value, or CLR, ENT, ...")}
                <ha-selector .hass=${this.hass} .label=${"Columns it spans"} .required=${false}
                    .selector=${{number:{mode:"box",min:1,max:12}}}
                    .value=${e.span??1}
                    @value-changed=${o=>this._setKeyField(i,"span",o.detail.value>1?o.detail.value:void 0)}>
                </ha-selector>
                ${t.role==="readout"?"":a("code","Corner number","Blank: a number of its own")}
            </div>
            ${t.role==="readout"?"":l`
                <ha-selector .hass=${this.hass} .label=${"Icon"} .required=${false}
                    .selector=${{icon:{}}}
                    .value=${e.icon||""}
                    @value-changed=${o=>this._setKeyField(i,"icon",o.detail.value||void 0)}>
                </ha-selector>`}
            ${t.role==="readout"?"":l`
                <lcards-color-picker
                    .hass=${this.hass}
                    .value=${e.color??""}
                    ?showPreview=${true}
                    @value-changed=${o=>this._setKeyField(i,"color",o.detail.value||void 0)}>
                </lcards-color-picker>`}
            ${t.role==="readout"?"":l`
                <div style="display:flex;gap:var(--ha-space-2);flex-wrap:wrap">
                    <ha-button appearance="filled" variant="neutral" size="s" @click=${()=>this._openKeyStyleEditor(i)}>
                        <ha-icon slot="start" icon="mdi:pencil"></ha-icon>
                        Full style…
                    </ha-button>
                </div>`}
            ${t.role==="action"?l`
                <ha-selector .hass=${this.hass} .label=${"Tap action"} .required=${false}
                    .selector=${{ui_action:{}}}
                    .value=${e.tap_action||{action:"none"}}
                    @value-changed=${o=>{const n=o.detail.value;this._setKeyField(i,"tap_action",!n||n.action==="none"?void 0:n)}}>
                </ha-selector>`:""}
        `}};h(k,"LCARdSKeypadEditor");let _=k;customElements.get("lcards-keypad-editor")||customElements.define("lcards-keypad-editor",_);export{_ as LCARdSKeypadEditor};
//# sourceMappingURL=lcards-keypad-editor-DNmaLLro.js.map
