var C=Object.defineProperty;var c=($,e)=>C($,"name",{value:e,configurable:true});import{i as E,a$ as k,b0 as h,b1 as S,b2 as T,b3 as O,b4 as v,b5 as x,b as d,A as u,b6 as A,b7 as L,t as P,v as N,m as _,o as y,b8 as R,b9 as D,g as w,ad as I,ab as G,l as B}from"./lcards-main-DwGTr9sB.js";import{s as z,a as W,f as J}from"./LCARdSBaseEditor-DTEv-Ma0.js";import{c as j}from"./lcards-yaml-editor-I_tgmrOx.js";import{e as q,m as H}from"./lcards-sound-source-selector-C3vtF4OW.js";import{r as U,e as M}from"./layout-entrance-settings-CELU-JUE.js";import"./lcards-form-section-BuyXo6GG.js";import{w as F}from"./lcards-color-picker-C8Olu9zP.js";import"./lcards-grid-edit-overlay-B7eSukiF.js";const Y=[{value:"stretch",label:"Stretch (default)"},{value:"start",label:"Top"},{value:"center",label:"Center"},{value:"end",label:"Bottom"}],V=[{value:"stretch",label:"Stretch (default)"},{value:"start",label:"Left"},{value:"center",label:"Center"},{value:"end",label:"Right"}],g=[{value:"visible",label:"Visible: bleeds beyond cell"},{value:"clip",label:"Clip: hard clip, no scroll"},{value:"hidden",label:"Hidden: clip + block context"},{value:"auto",label:"Scroll when needed (auto)"},{value:"scroll",label:"Always scroll"}],K=[{value:"none",label:"None"},{value:"solid",label:"Solid"},{value:"dashed",label:"Dashed"},{value:"dotted",label:"Dotted"}],Q=[{value:"cover",label:"Cover (fill & crop)"},{value:"contain",label:"Contain (fit whole)"},{value:"100% 100%",label:"Stretch"},{value:"auto",label:"Auto (natural size)"}],X=[{value:"center",label:"Center"},{value:"top",label:"Top"},{value:"bottom",label:"Bottom"},{value:"left",label:"Left"},{value:"right",label:"Right"}],Z=[{value:"no-repeat",label:"No repeat"},{value:"repeat",label:"Repeat"},{value:"repeat-x",label:"Repeat X"},{value:"repeat-y",label:"Repeat Y"}],b=class b2 extends E{static get properties(){return{hass:{attribute:false},_workingConfig:{state:true},_activeTab:{state:true}}}set config(e){this._handled=false,this._initialConfig=JSON.parse(JSON.stringify(e??{})),this._workingConfig=JSON.parse(JSON.stringify(e??{}))}get config(){return this._workingConfig}constructor(){super(),this.hass=void 0,this._initialConfig={},this._workingConfig={},this._handled=false,this._activeTab="layout",this._previewEl=null,this._overlayEl=null,this._pickerDialog=null}disconnectedCallback(){super.disconnectedCallback(),this._dockWidthUnsub?.(),this._dockWidthUnsub=this._dockWidthCanvas=null,this._realGridObserver?.disconnect(),this._realGridObserver=null,this._previewEl?.remove(),this._overlayEl?.remove(),this._pickerDialog?.remove(),this._previewEl=this._overlayEl=null}updated(e){if(e.size===1&&e.has("hass")&&this._previewEl){this._previewEl.hass=this.hass,this._overlayEl&&(this._overlayEl.hass=this.hass);return}this._syncCanvas()}_cardIndexFromTab(){return typeof this._activeTab=="string"&&this._activeTab.startsWith("card-")?Number(this._activeTab.slice(5)):null}_syncCanvas(){const e=this.renderRoot?.querySelector("#canvas");if(!e)return;if(this._dockWidthCanvas!==e&&(this._dockWidthUnsub?.(),this._dockWidthUnsub=k(e),this._dockWidthCanvas=e),this._previewEl||(this._previewEl=document.createElement("lcards-layout-card"),e.appendChild(this._previewEl)),this._previewEl.editing=true,this._previewEl.hass=this.hass,this._previewEl.setConfig?.(JSON.parse(JSON.stringify(this.config??{}))),this._previewEl.updateComplete?.then(()=>{const r=this._previewEl?.renderRoot?.querySelector("#grid-root");r&&!this._realGridObserver&&(this._realGridObserver=new ResizeObserver(()=>this._syncMeasureTracks()),this._realGridObserver.observe(r)),this._syncMeasureTracks()}),!this._overlayEl){const r=document.createElement("lcards-grid-edit-overlay");r.hideCardMode=true,r.hideSettings=true,r.addEventListener("grid-state-changed",o=>this._onGridStateChanged(o)),r.addEventListener("grid-preview-changed",o=>this._onGridPreviewChanged(o)),r.addEventListener("area-settings-changed",o=>this._onAreaSettingsChanged(o)),r.addEventListener("area-renamed",o=>this._onAreaRenamed(o)),r.addEventListener("layout-settings-changed",o=>this._onLayoutSettingsChanged(o)),r.addEventListener("area-cards-changed",o=>this._onAreaCardsChanged(o)),r.addEventListener("add-card-to-area",o=>this._onAddCardToArea(o)),r.addEventListener("dock-changed",o=>{e.classList.toggle("dock-open",!!o.detail?.open)}),e.appendChild(r),this._overlayEl=r,requestAnimationFrame(()=>this._overlayEl?.refresh?.()),setTimeout(()=>this._overlayEl?.refresh?.(),250)}const{columns:t,rows:a,areas:i,gap:s}=h(this.config?.layout),l=this._overlayEl;l.hass=this.hass,l.columns=t,l.rows=a,l.areas=i,l.gap=s,l.cardConfigs=this.config?.cards??[],l.getCardElements=()=>this._previewEl?._cardElements??[],l.layout=this.config?.layout??{}}_syncMeasureTracks(){const e=this._previewEl?.renderRoot?.querySelector("#grid-root");!e||!this._overlayEl||(Object.assign(this._overlayEl,S(e,this._overlayEl)),this._overlayEl.refresh?.())}_refreshPreview(){if(this._previewEl?.setConfig?.(JSON.parse(JSON.stringify(this.config??{}))),this._overlayEl){const{columns:e,rows:t,areas:a,gap:i}=h(this.config?.layout);this._overlayEl.columns=e,this._overlayEl.rows=t,this._overlayEl.areas=a,this._overlayEl.gap=i,this._overlayEl.cardConfigs=this.config?.cards??[],this._overlayEl.layout=this.config?.layout??{}}}_commit(e){this._workingConfig=e,this.requestUpdate(),this.updateComplete.then(()=>this._syncCanvas())}_commitQuiet(){this._refreshPreview()}_onGridPreviewChanged(e){e.stopPropagation();const{columns:t,rows:a,gap:i}=e.detail,s=this._previewEl?.renderRoot?.querySelector("#grid-root");s&&(t&&(s.style.gridTemplateColumns=t.join(" ")),a&&(s.style.gridTemplateRows=a.join(" ")),i&&(s.style.gap=i))}_onGridStateChanged(e){e.stopPropagation();const{columns:t,rows:a,areas:i,gap:s}=e.detail;let l=T(t,a,i,s,this.config?.layout??{});l.areas&&(l={...l,areas:O(l.areas,v(i))}),this._commit({...this.config,layout:l})}_onAreaRenamed(e){e.stopPropagation();const{from:t,to:a}=e.detail??{},i=this.config?.layout;!i?.areas||i.areas[t]===void 0||this._commit({...this.config,layout:{...i,areas:x(i.areas,t,a)}})}_onAreaSettingsChanged(e){e.stopPropagation();const{name:t,patch:a}=e.detail??{};if(!(!t||!a))for(const[i,s]of Object.entries(a))this._setAreaSetting(t,i,s)}_setAreaSetting(e,t,a){const i=this.config?.layout??{},s={...i.areas??{}},l={...s[e]??{}};a==null||a===""?delete l[t]:l[t]=a,Object.keys(l).length>0?s[e]=l:delete s[e],this._commit({...this.config,layout:{...i,areas:s}})}_onLayoutSettingsChanged(e){e.stopPropagation(),this._commit({...this.config,layout:e.detail.layout})}_onAreaCardsChanged(e){e.stopPropagation(),this._commit({...this.config,cards:e.detail.cards})}_onAddCardToArea(e){e.stopPropagation(),this._addCard(e.detail?.areaName)}render(){const e=this.config?.cards??[],t=this._cardIndexFromTab();return d`
            <ha-dialog
                open
                @closed=${this._onDialogClosed}
                flexcontent
                header-title="Layout Studio">

                <div class="dialog-content">
                    <div class="studio-layout">
                        <!-- Left: config tabs -->
                        <div class="config-panel">
                            <ha-tab-group @wa-tab-show=${this._handleTabChange}>
                                <ha-tab-group-tab value="layout" ?active=${this._activeTab==="layout"}>
                                    <ha-icon icon="mdi:grid"></ha-icon>
                                    Layout
                                </ha-tab-group-tab>
                                ${e.map((a,i)=>d`
                                    <ha-tab-group-tab value="card-${i}" ?active=${this._activeTab===`card-${i}`}>
                                        <ha-icon icon="mdi:card-outline"></ha-icon>
                                        ${i+1}: ${(a.type??"card").replace("custom:","")}
                                    </ha-tab-group-tab>
                                `)}
                                <ha-tab-group-tab value="yaml" ?active=${this._activeTab==="yaml"}>
                                    <ha-icon icon="mdi:code-braces"></ha-icon>
                                    YAML
                                </ha-tab-group-tab>
                            </ha-tab-group>

                            <div class="tab-content">
                                ${this._activeTab==="layout"?this._renderLayoutTab():this._activeTab==="yaml"?this._renderYamlTab():this._renderCardTab(t)}
                            </div>
                        </div>

                        <!-- Right: live preview canvas + overlay. Cards are added per
                             area via the overlay's area tools, so there's no global
                             "add card" here. -->
                        <div class="preview-panel">
                            <div class="preview-container">
                                <div id="canvas" class="canvas"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" @click=${this._handleCancel}>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" variant="brand" @click=${this._handleSave}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_renderLayoutTab(){const e=this.config?.layout??{},t=c((a,i)=>{const s={...e};i==null||i===""?delete s[a]:s[a]=i,this._commit({...this.config,layout:s})},"setLayout");return d`
            <div class="layout-tab">
                <div class="hint">Drag the handles on the canvas to size tracks, draw areas, and use each
                    area's tools for backgrounds &amp; cards.</div>
                <lcards-form-section
                    header="Grid settings"
                    description="Spacing and sizing for the whole grid"
                    icon="mdi:cog"
                    ?expanded=${true}
                    ?outlined=${true}
                    headerLevel="4">
                    <div class="grid2">
                        <label>Gap</label>
                        <ha-input .value=${e["grid-gap"]??e.gap??""} placeholder="5px"
                            @change=${a=>t("grid-gap",a.target.value||void 0)}></ha-input>
                        <label>Height</label>
                        <ha-input .value=${e.height??""} placeholder="100%"
                            @change=${a=>t("height",a.target.value||void 0)}></ha-input>
                        <label>Card margin</label>
                        <ha-input .value=${e.card_margin??""} placeholder="none"
                            @change=${a=>t("card_margin",a.target.value||void 0)}></ha-input>
                        <label>Card overflow</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{select:{mode:"dropdown",options:g}}}
                            .value=${e.card_overflow??"visible"}
                            @value-changed=${a=>t("card_overflow",a.detail.value==="visible"?void 0:a.detail.value)}></ha-selector>
                        <label>Padding</label>
                        <ha-input .value=${e.padding??""} placeholder="none"
                            @change=${a=>t("padding",a.target.value||void 0)}></ha-input>
                        <label>Margin</label>
                        <ha-input .value=${e.margin??""} placeholder="none"
                            @change=${a=>t("margin",a.target.value||void 0)}></ha-input>
                    </div>
                </lcards-form-section>
                ${U({layout:e,hass:this.hass,areas:h(e).areas,headerLevel:"4",onChange:c(a=>t("entrance",a),"onChange"),cards:this.config?.cards??[],rects:this._overlayEl?._cells?.length?this._overlayEl.entranceRects():null,onOrderChange:c(({areaSettings:a,cards:i})=>{const s={...e};a?s.areas=a:delete s.areas,this._commit({...this.config,layout:s,cards:i})},"onOrderChange"),onAreaHighlight:c((a,i)=>this._overlayEl?.highlightArea?.(a,{pulse:i}),"onAreaHighlight"),onPlay:c(()=>this._previewEl?.playEntrance?.(),"onPlay")})}
            </div>
        `}_renderCardTab(e){const t=this.config?.cards?.[e];if(e==null||!t)return d`<div class="hint">Select a card tab, or add a card.</div>`;const a=t.view_layout??{},{view_layout:i,...s}=t,l=v(h(this.config?.layout).areas),r=[{value:"",label:"(none)"},...l.map(n=>({value:n,label:n}))],o=a["grid-area"];return d`
            <div class="card-tab">
                <lcards-form-section
                    header="Card placement"
                    description="Where this card sits and how it fills its area"
                    icon="mdi:card-outline"
                    ?expanded=${true}
                    ?outlined=${true}
                    headerLevel="4">
                    <div class="ct-remove">
                        <ha-button variant="danger" appearance="plain" @click=${()=>this._removeCard(e)}>
                            <ha-icon icon="mdi:delete-outline" slot="start"></ha-icon>Remove card
                        </ha-button>
                    </div>
                    <div class="grid2">
                        <label>Area</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{select:{mode:"dropdown",options:r}}}
                            .value=${a["grid-area"]??""}
                            @value-changed=${n=>this._setPlacement(e,"grid-area",n.detail.value||void 0)}></ha-selector>
                        <label>Align ↕</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{select:{mode:"dropdown",options:Y}}}
                            .value=${a["align-self"]??a["place-self"]??"stretch"}
                            @value-changed=${n=>this._setAlignment(e,n.detail.value,a["justify-self"]??a["place-self"]??"stretch")}></ha-selector>
                        <label>Align ↔</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{select:{mode:"dropdown",options:V}}}
                            .value=${a["justify-self"]??a["place-self"]??"stretch"}
                            @value-changed=${n=>this._setAlignment(e,a["align-self"]??a["place-self"]??"stretch",n.detail.value)}></ha-selector>
                        <label>Margin</label>
                        <ha-input .value=${a.margin??""} placeholder=${this.config?.layout?.card_margin??"none"}
                            @change=${n=>this._setPlacement(e,"margin",n.target.value||void 0)}></ha-input>
                        <label>Overflow X</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{select:{mode:"dropdown",options:g}}}
                            .value=${a["overflow-x"]??a.overflow??"visible"}
                            @value-changed=${n=>this._setOverflow(e,n.detail.value,a["overflow-y"]??a.overflow??"visible")}></ha-selector>
                        <label>Overflow Y</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{select:{mode:"dropdown",options:g}}}
                            .value=${a["overflow-y"]??a.overflow??"visible"}
                            @value-changed=${n=>this._setOverflow(e,a["overflow-x"]??a.overflow??"visible",n.detail.value)}></ha-selector>
                    </div>
                </lcards-form-section>

                ${o?this._renderAreaStyleSection(o):u}

                <div class="card-editor-host">
                    <hui-card-element-editor
                        .hass=${this.hass}
                        .lovelace=${this._childLovelace()}
                        .value=${s}
                        @config-changed=${n=>this._onChildConfigChanged(e,n)}
                    ></hui-card-element-editor>
                </div>
            </div>
        `}_renderAreaStyleSection(e){const t=this.config?.layout?.areas?.[e]??{},a=c((i,s)=>this._setAreaSetting(e,i,s),"set");return d`
            <lcards-form-section
                header="Area background"
                description=${`Backing surface for area "${e}" (shows even when empty)`}
                icon="mdi:palette"
                ?outlined=${true}
                headerLevel="4">
                <div class="grid2">
                    <label>Background</label>
                    <lcards-color-picker .hass=${this.hass} .value=${t.background??""}
                        ?showPreview=${true} ?showBuilder=${true}
                        @value-changed=${i=>a("background",i.detail.value||void 0)}></lcards-color-picker>
                    <label>Image</label>
                    <ha-input .value=${t["background-image"]??""} placeholder="url(...) or linear-gradient(...)"
                        @change=${i=>a("background-image",i.target.value||void 0)}></ha-input>
                    ${t["background-image"]?d`
                        <label>Fit</label>
                        <ha-selector .hass=${this.hass} .selector=${{select:{mode:"dropdown",options:Q}}}
                            .value=${t["background-size"]??"cover"}
                            @value-changed=${i=>a("background-size",i.detail.value==="cover"?void 0:i.detail.value)}></ha-selector>
                        <label>Position</label>
                        <ha-selector .hass=${this.hass} .selector=${{select:{mode:"dropdown",options:X}}}
                            .value=${t["background-position"]??"center"}
                            @value-changed=${i=>a("background-position",i.detail.value==="center"?void 0:i.detail.value)}></ha-selector>
                        <label>Repeat</label>
                        <ha-selector .hass=${this.hass} .selector=${{select:{mode:"dropdown",options:Z}}}
                            .value=${t["background-repeat"]??"no-repeat"}
                            @value-changed=${i=>a("background-repeat",i.detail.value==="no-repeat"?void 0:i.detail.value)}></ha-selector>
                    `:u}
                    <label>Border</label>
                    <ha-selector .hass=${this.hass} .selector=${{select:{mode:"dropdown",options:K}}}
                        .value=${t["border-style"]??"none"}
                        @value-changed=${i=>a("border-style",i.detail.value==="none"?void 0:i.detail.value)}></ha-selector>
                    ${F(A,i=>t[i])?d`
                        <label>Border width</label>
                        <ha-input .value=${t["border-width"]??""} placeholder="2px"
                            @change=${i=>a("border-width",i.target.value||void 0)}></ha-input>
                        <label>Border color</label>
                        <lcards-color-picker .hass=${this.hass} .value=${t["border-color"]??""}
                            ?showPreview=${true} ?showBuilder=${true}
                            @value-changed=${i=>a("border-color",i.detail.value||void 0)}></lcards-color-picker>
                    `:u}
                    <label>Radius</label>
                    <ha-input .value=${t["border-radius"]??""} placeholder="0"
                        @change=${i=>a("border-radius",i.target.value||void 0)}></ha-input>
                </div>
            </lcards-form-section>
        `}_renderYamlTab(){return d`
            <div class="yaml-tab">
                <lcards-studio-yaml-tab
                    .hass=${this.hass}
                    .config=${this.config??{}}
                    .schema=${L}
                    cardType="layout-card"
                    @yaml-config-changed=${e=>this._commit(e.detail.config)}>
                </lcards-studio-yaml-tab>
            </div>
        `}_handleTabChange(e){const t=e.target?.activeTab?.getAttribute("value");t!=null&&(this._activeTab=t,this.requestUpdate())}_setPlacement(e,t,a){const i=[...this.config?.cards??[]],s=i[e];if(!s)return;const l={...s.view_layout??{}};a==null||a===""?delete l[t]:l[t]=a,i[e]={...s,view_layout:l},this._commit({...this.config,cards:i})}_setAlignment(e,t,a){const i=[...this.config?.cards??[]],s=i[e];if(!s)return;const l={...s.view_layout??{}};delete l["place-self"],delete l["align-self"],delete l["justify-self"],t===a?t!=="stretch"&&(l["place-self"]=t):(t!=="stretch"&&(l["align-self"]=t),a!=="stretch"&&(l["justify-self"]=a)),i[e]={...s,view_layout:l},this._commit({...this.config,cards:i})}_setOverflow(e,t,a){const i=[...this.config?.cards??[]],s=i[e];if(!s)return;const l={...s.view_layout??{}};delete l.overflow,delete l["overflow-x"],delete l["overflow-y"],t===a?t!=="visible"&&(l.overflow=t):(t!=="visible"&&(l["overflow-x"]=t),a!=="visible"&&(l["overflow-y"]=a)),i[e]={...s,view_layout:l},this._commit({...this.config,cards:i})}_onChildConfigChanged(e,t){t.stopPropagation();const a=t.detail?.config??t.detail?.value;if(!a?.type)return;const i=this.config?.cards;if(!i?.[e])return;const s=i[e].view_layout;i[e]=s?{...a,view_layout:s}:{...a},this._commitQuiet()}async _removeCard(e){const a=(this.config?.cards?.[e]?.type??"card").replace("custom:","");if(!await P({title:"Remove card?",message:`Remove the "${a}" card from this layout? Cancel the studio to get it back.`,confirmText:"Remove"}))return;const s=[...this.config?.cards??[]];s.splice(e,1),this._activeTab=s.length?`card-${Math.min(e,s.length-1)}`:"layout",this._commit({...this.config,cards:s})}_addCard(e){this._openCardPicker(t=>{const a=e?{"grid-area":e}:null,i=a?{...t,view_layout:a}:{...t},s=[...this.config?.cards??[],i];this._activeTab=`card-${s.length-1}`,this._commit({...this.config,cards:s})})}_childLovelace(){return{views:[{title:"Home",path:"home",cards:[]}]}}async _openCardPicker(e){if(!customElements.get("hui-card-picker")){N({title:"Card picker not ready",message:"Home Assistant hasn’t loaded its card picker yet. On any dashboard, click “Add card” once (you can cancel it), then come back and try again."});return}this._pickerDialog?.remove();const t=document.createElement("ha-dialog");t.headerTitle="Select a card",this._pickerDialog=t,_(t,this),t.open=true,await t.updateComplete;const a=document.createElement("hui-card-picker");a.hass=this.hass,a.lovelace=this._childLovelace(),a.style.cssText="padding:24px; display:block;",t.appendChild(a),await new Promise(i=>setTimeout(i,80)),a.requestUpdate?.(),a.addEventListener("config-changed",i=>{const s=i.detail?.config;t.open=false,s&&e(JSON.parse(JSON.stringify(s)))}),y(t,()=>{t.remove(),this._pickerDialog===t&&(this._pickerDialog=null)})}_handleSave(){this._handled||(this._handled=true,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._workingConfig},bubbles:true,composed:true})),this._handleClose())}_onDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._handleCancel()}_handleCancel(){this._handled||(this._handled=true,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._initialConfig},bubbles:true,composed:true})),this._handleClose())}_handleClose(){this.dispatchEvent(new CustomEvent("closed",{bubbles:true,composed:true}))}static get styles(){return[q,z,M,H,w`
                :host { display: block; }

                /* Left config pane ~1/3, preview ~2/3. Explicit row so panels take the
                   full height and scroll internally rather than sizing to content. */
                .studio-layout {
                    grid-template-columns: 1fr 2fr;
                    grid-template-rows: minmax(0, 1fr);
                    min-height: 0;
                }

                ha-tab-group { flex-shrink: 0; }
                ha-tab-group-tab { flex-shrink: 0; white-space: nowrap; }

                /* Preview element wraps the interactive canvas (matches other studios:
                   padded panel + framed inner surface). */
                .preview-panel { overflow: hidden; min-height: 0; }
                .preview-container {
                    flex: 1;
                    min-height: 0;
                    padding: 16px;
                    background: var(--primary-background-color);
                    display: flex;
                }
                /* No fill behind the grid — the user's own cell/area backgrounds
                   (colors, gradients, images) must show as-is. The opaque
                   preview-container behind prevents anything bleeding through. */
                .canvas {
                    flex: 1;
                    position: relative;
                    min-height: 0;
                    border-radius: var(--ha-border-radius-lg, 12px);
                    border: var(--ha-border-width-sm, 1px) solid var(--divider-color);
                    overflow: hidden;
                }
                .canvas lcards-layout-card { display: block; width: 100%; height: 100%; }
                .canvas.dock-open { padding-right: var(--lcards-edit-dock-width, ${R}px); }
                @media (max-width: ${D}px) {
                    .canvas.dock-open { padding-right: 0; }
                }

                .layout-tab { display: flex; flex-direction: column; gap: 12px; }
                .yaml-tab { display: flex; flex-direction: column; height: 100%; }
                .yaml-tab lcards-studio-yaml-tab { flex: 1; min-height: 0; }

                .card-tab { display: flex; flex-direction: column; gap: 14px; }
                .grid2 { display: grid; grid-template-columns: 92px 1fr; align-items: center; gap: 8px 10px; }
                .grid2 > label { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
                .grid2 lcards-color-picker,
                .grid2 ha-input,
                .grid2 ha-selector { min-width: 0; }
                .inline2 { display: flex; gap: 6px; min-width: 0; }
                .inline2 ha-input,
                .inline2 ha-selector { flex: 1; min-width: 0; }
                .ct-remove { display: flex; justify-content: flex-end; margin-bottom: 8px; }
                
                .card-editor-host {
                    border-top: var(--ha-border-width-sm, 1px) solid var(--divider-color);
                    padding-top: 12px;
                }
            `]}};c(b,"LCARdSLayoutStudioDialog");let p=b;customElements.get("lcards-layout-studio-dialog")||customElements.define("lcards-layout-studio-dialog",p);const m=class m2 extends W{constructor(){super(),this.cardType="layout-card",this._studio=null}updated(e){super.updated(e),e.has("hass")&&this._studio&&(this._studio.hass=this.hass)}disconnectedCallback(){super.disconnectedCallback?.(),this._studio?.remove(),this._studio=null}render(){const e=this.config?.cards??[],{columns:t,rows:a,areas:i}=h(this.config?.layout),s=v(i);return d`
            <div class="info-card">
                <div class="info-card-content">
                    <h3>Layout Studio</h3>
                    <p>
                        <strong>Full-screen grid workspace</strong> with live preview
                        <br />
                        Size tracks, draw areas, style backgrounds, and place cards visually.
                    </p>
                    <div class="lc-stats">
                        <span><b>${t.length}</b> cols × <b>${a.length}</b> rows</span>
                        <span><b>${s.length}</b> area${s.length===1?"":"s"}</span>
                        <span><b>${e.length}</b> card${e.length===1?"":"s"}</span>
                    </div>
                </div>
                <div class="info-card-actions">
                    <ha-button appearance="plain" @click=${()=>window.open(I(G.layoutCard),"_blank","noopener")}>
                        Docs
                        <ha-icon icon="mdi:open-in-new" slot="end"></ha-icon>
                    </ha-button>
                    <ha-button @click=${this._openStudio}>
                        <ha-icon icon="mdi:view-grid-plus" slot="start"></ha-icon>
                        Open Layout Studio
                    </ha-button>
                </div>
            </div>
        `}_openStudio(){const e=document.createElement("lcards-layout-studio-dialog");e.hass=this.hass,e.config=JSON.parse(JSON.stringify(this.config??{})),this._studio=e,e.addEventListener("config-changed",t=>{const a=t.detail?.config;a&&(this.config=a,this._yamlValue=j(this.config),J(this,"config-changed",{config:this.config}),this.requestUpdate())}),y(e,()=>{e.remove(),this._studio===e&&(this._studio=null)}),_(e,this),B.debug("[LayoutCardEditor] Opened Layout Studio")}static get styles(){return[...super.styles,w`
                .lc-stats { display: flex; gap: 16px; margin: 8px 0 4px; font-size: var(--ha-font-size-m); color: var(--primary-text-color); }
                .lc-stats b { color: var(--lcars-ui-primary, var(--primary-color)); }
            `]}};c(m,"LCARdSLayoutCardEditor");let f=m;customElements.get("lcards-layout-card-editor")||customElements.define("lcards-layout-card-editor",f);export{f as LCARdSLayoutCardEditor};
//# sourceMappingURL=lcards-layout-card-editor-B6oawyKv.js.map
