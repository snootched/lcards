var M=Object.defineProperty;var F=(g,e,t)=>e in g?M(g,e,{enumerable:true,configurable:true,writable:true,value:t}):g[e]=t;var m=(g,e)=>M(g,"name",{value:e,configurable:true});var S=(g,e,t)=>F(g,typeof e!="symbol"?e+"":e,t);import{i as Y,ba as X,bb as W,bc as Z,g as K,A as v,b as d,bd as V,be as p,bf as J,bg as Q,bh as ee,bi as I,b4 as k,bj as C,bk as E,bl as D,bm as O,bn as te,t as N,bo as re,bp as ae,l as P,bq as se,br as q,bs as ie,bt as oe,bu as ne,bv as le,b6 as ce}from"./lcards-main-DwGTr9sB.js";import{w as he}from"./lcards-color-picker-C8Olu9zP.js";import"./lcards-form-section-BuyXo6GG.js";import{e as de,r as ue}from"./layout-entrance-settings-CELU-JUE.js";const pe=[{value:"stretch",label:"Stretch (default)"},{value:"start",label:"Top"},{value:"center",label:"Center"},{value:"end",label:"Bottom"}],ge=[{value:"stretch",label:"Stretch (default)"},{value:"start",label:"Left"},{value:"center",label:"Center"},{value:"end",label:"Right"}],B=[{value:"visible",label:"Visible: bleeds beyond cell"},{value:"clip",label:"Clip: hard clip, no scroll"},{value:"hidden",label:"Hidden: clip + block context"},{value:"auto",label:"Scroll when needed (auto)"},{value:"scroll",label:"Always scroll"}],ve=[{value:"none",label:"None"},{value:"solid",label:"Solid"},{value:"dashed",label:"Dashed"},{value:"dotted",label:"Dotted"}],me=[{value:"cover",label:"Cover (fill & crop)"},{value:"contain",label:"Contain (fit whole)"},{value:"100% 100%",label:"Stretch"},{value:"auto",label:"Auto (natural size)"}],fe=[{value:"center",label:"Center"},{value:"top",label:"Top"},{value:"bottom",label:"Bottom"},{value:"left",label:"Left"},{value:"right",label:"Right"}],_e=[{value:"no-repeat",label:"No repeat"},{value:"repeat",label:"Repeat"},{value:"repeat-x",label:"Repeat X"},{value:"repeat-y",label:"Repeat Y"}],H=[{bg:"var(--lcars-ui-primary)",text:"var(--lcars-ui-primary)"},{bg:"var(--lcars-ui-quaternary)",text:"var(--lcars-ui-quaternary)"},{bg:"var(--lcars-ui-secondary)",text:"var(--lcars-ui-secondary)"},{bg:"var(--lcars-blue)",text:"var(--lcars-blue)"},{bg:"var(--lcards-green)",text:"var(--lcards-green)"},{bg:"var(--lcars-ui-tertiary)",text:"var(--lcars-ui-tertiary)"}];function be(g){let e=0;for(let t=0;t<g.length;t++)e=e*31+g.charCodeAt(t)|0;return H[Math.abs(e)%H.length]}m(be,"areaColor");const G=60,z="lcards-layout-area-tint";let L=(()=>{try{const g=Number(localStorage.getItem(z));return localStorage.getItem(z)!=null&&Number.isFinite(g)?Math.max(0,Math.min(100,g)):G}catch{return G}})();function we(g){L=g;try{localStorage.setItem(z,String(g))}catch{}}m(we,"setStickyAreaTint");const b=le,w=3,y=10,f={cell:10,area:20,handle:30,header:40,gutterHandle:45,areaGrip:48,selection:50,bar:60,panel:70,chip:80},x=class x2 extends Y{constructor(){super(),this.hass=void 0,this.columns=["1fr","1fr","1fr"],this.rows=["1fr","1fr","1fr"],this.areas=Array(3).fill(null).map(()=>Array(3).fill(".")),this.gap="5px",this.cardConfigs=[],this.getCardElements=null,this.layout={},this.measureColumns=void 0,this.measureRows=void 0,this.measureOffset=void 0,this.hideCardMode=false,this.hideSettings=false,this._selectedArea=null,this._renaming=null,this._trackPopover=null,this._showSettings=false,this._selStart=null,this._selEnd=null,this._selectionName="",this._showNameInput=false,this._nameError="",this._reorderPreview=null,this._areaSettings=null,this._dockWasOpen=false,this._areaTint=L,this._areaDrag=null,this._areaDragPreview=null,this._cells=[],this._overlayRect=null,this._measureScheduled=false,this._resizeDrag=null,this._reorderDrag=null,this._selDrag=false,this._selMoved=false,this._boundPointerMove=this._onAnyPointerMove.bind(this),this._boundPointerUp=this._onAnyPointerUp.bind(this),this._boundPointerCancel=this._onAnyPointerCancel.bind(this),this._boundKeydown=this._onDocKeydown.bind(this)}_qh(e){return this.renderRoot?this.renderRoot.querySelector(e):null}connectedCallback(){super.connectedCallback(),this.addEventListener("pointermove",this._boundPointerMove),this.addEventListener("pointerup",this._boundPointerUp),this.addEventListener("pointercancel",this._boundPointerCancel),document.addEventListener("keydown",this._boundKeydown,true),this._resizeObserver=new ResizeObserver(()=>this._scheduleMeasure()),this._resizeObserver.observe(this)}disconnectedCallback(){super.disconnectedCallback(),this.removeEventListener("pointermove",this._boundPointerMove),this.removeEventListener("pointerup",this._boundPointerUp),this.removeEventListener("pointercancel",this._boundPointerCancel),document.removeEventListener("keydown",this._boundKeydown,true),this._resizeObserver?.disconnect(),this._resizeObserver=null}_onDocKeydown(e){if(e.key!=="Escape")return;let t=true;this._renaming?this._renaming=null:this._trackPopover?this._trackPopover=null:this._showNameInput?this._cancelSelection():this._areaSettings?this._areaSettings=null:this._showSettings?this._showSettings=false:t=false,t&&(e.stopImmediatePropagation(),e.preventDefault())}_onAnyPointerMove(e){this._resizeDrag&&this._resizeMove(e),this._reorderDrag&&this._reorderMove(e),this._selDrag&&this._selMove(e),this._areaDrag&&this._areaDragMove(e)}_onAnyPointerUp(e){this._resizeDrag&&this._resizeUp(e),this._reorderDrag&&this._reorderUp(e),this._selDrag&&this._selUp(e),this._areaDrag&&this._areaDragEnd(e,true)}_onAnyPointerCancel(e){this._resizeDrag&&this._resizeUp(e),this._reorderDrag&&this._cancelReorder(),this._selDrag&&(this._selDrag=false,this._cancelSelection()),this._areaDrag&&this._areaDragEnd(e,false)}_cellAtPoint(e,t){const{x:r,y:a}=this._toLocal(e,t);for(let s=0;s<this._cells.length;s++)for(let o=0;o<(this._cells[s]?.length??0);o++){const n=this._cells[s][o];if(n&&r>=n.left&&r<=n.right&&a>=n.top&&a<=n.bottom)return{r:s,c:o}}return null}updated(){this.style.setProperty("--area-tint",`${this._areaTint}%`),this.toggleAttribute("spotlight",!!(this._highlightedArea||this._pulsedArea)),this._scheduleMeasure();const e=this._dockOpen;e!==this._dockWasOpen&&(this._dockWasOpen=e,this.dispatchEvent(new CustomEvent("dock-changed",{detail:{open:e},bubbles:false})))}refresh(){this._scheduleMeasure()}_scheduleMeasure(){this._measureScheduled||(this._measureScheduled=true,requestAnimationFrame(()=>{this._measureScheduled=false,this._measure()}))}_scale(){const e=this.getBoundingClientRect();return{r:e,sx:this.offsetWidth&&e.width/this.offsetWidth||1,sy:this.offsetHeight&&e.height/this.offsetHeight||1}}_toLocal(e,t){const{r,sx:a,sy:s}=this._scale();return{x:(e-r.left)/a,y:(t-r.top)/s}}_measure(){const e=this._qh("#ghost-grid");if(!e)return;const{r:t,sx:r,sy:a}=this._scale();this._overlayRect={left:0,top:0,width:this.offsetWidth,height:this.offsetHeight};const s=[],o=this.rows.length,n=this.columns.length;for(let i=0;i<o;i++){s[i]=[];for(let c=0;c<n;c++){const l=e.querySelector(`.gc[data-r="${i}"][data-c="${c}"]`);if(l){const h=l.getBoundingClientRect();s[i][c]={left:(h.left-t.left)/r,top:(h.top-t.top)/a,right:(h.right-t.left)/r,bottom:(h.bottom-t.top)/a,width:h.width/r,height:h.height/a}}}}this._cells=s,this._positionElements()}_positionElements(){this._cells.length&&(this._positionColumnHeaders(),this._positionRowHeaders(),this._positionResizeHandles(),this._positionAreaOverlays(),this._positionCellTargets(),this._positionSelectionRect(),this._positionNamePopup(),this._positionAreaGrips(),this._positionAreaPreview())}render(){return d`
            ${this._renderGhostGrid()}
            ${this._renderColumnHeaders()}
            ${this._renderRowHeaders()}
            ${this._renderResizeHandles()}
            ${this._renderAreaOverlays()}
            ${this._renderCellTargets()}
            ${this._selStart&&this._selEnd?d`<div class="sel-rect" id="sel-rect"></div>`:v}
            ${this._showNameInput?this._renderNamePopup():v}
            ${this._renderAreaGrips()}
            ${this._renderCardSpot()}
            ${this._areaDragPreview?d`<div class="area-preview ${this._areaDragPreview.ok?"ok":"blocked"}" id="area-preview"></div>`:v}
            ${this._renderToolbar()}
            ${this._renderDock()}
            <div class="drag-chip" id="drag-chip"></div>
        `}_renderGhostGrid(){const e=this.measureColumns?.length?this.measureColumns:this.columns,t=this.measureRows?.length?this.measureRows:this.rows,r=this.measureOffset??V("grid"),a=[`padding: ${r.top}px 0 0 ${r.left}px`,`grid-template-columns: ${e.join(" ")}`,`grid-template-rows: ${t.join(" ")}`,`gap: ${this.gap}`].join("; "),s=[];for(let o=0;o<this.rows.length;o++)for(let n=0;n<this.columns.length;n++)s.push(d`<div class="gc" data-r="${o}" data-c="${n}"></div>`);return d`<div id="ghost-grid" style="${a}">${s}</div>`}_renderToolbar(){const e=this._selectedArea?`Area "${this._selectedArea}": drag its edges to resize, its name to move · ⋮ for more`:"Click or drag across empty cells to create an area · click a column or row header for its size";return d`
            <div class="edit-bar" id="toolbar" role="toolbar" aria-label="Layout editor">
                ${this.hideCardMode?v:d`
                    ${J("grid",()=>this.dispatchEvent(new CustomEvent("switch-to-cards-mode",{bubbles:false})))}
                    <div class="edit-bar-sep"></div>
                `}
                <ha-button appearance="plain" size="s" @click=${()=>this._addTrack("col")}>
                    <ha-svg-icon slot="start" .path=${p.colAfter}></ha-svg-icon>
                    Column
                </ha-button>
                <ha-button appearance="plain" size="s" @click=${()=>this._addTrack("row")}>
                    <ha-svg-icon slot="start" .path=${p.rowAfter}></ha-svg-icon>
                    Row
                </ha-button>
                <div class="edit-bar-sep"></div>
                <label class="t-tint" title="Area tint: raise it when an area's colour is close to its cards">
                    <ha-svg-icon .path=${p.opacity}></ha-svg-icon>
                    <input type="range" min="0" max="100" step="5" aria-label="Area tint"
                        .value=${String(this._areaTint)}
                        @input=${t=>{this._areaTint=Number(t.target.value),we(this._areaTint)}}
                    >
                </label>
                ${this.hideSettings?v:d`
                    <div class="edit-bar-sep"></div>
                    <ha-icon-button
                        class=${this._showSettings?"active":""}
                        .path=${p.tune}
                        .label=${"Grid settings (gap, height, margins)"}
                        title="Grid settings (gap, height, margins)"
                        @click=${()=>this._openDock(this._showSettings?null:{settings:true})}
                    ></ha-icon-button>
                `}
                ${Q(e)}
            </div>
        `}_openDock(e){this._showSettings=!!e?.settings&&!this.hideSettings,this._trackPopover=e?.track??null,this._areaSettings=e?.area??null,e?.area&&(this._selectedArea=e.area)}get _dockOpen(){return!!(this._areaSettings||this._trackPopover||this._showSettings&&!this.hideSettings)}_renderDock(){let e,t;if(this._areaSettings)e=`Area: ${this._areaSettings}`,t=this._renderAreaSettingsBody();else if(this._trackPopover){const{axis:r,index:a}=this._trackPopover;e=`${r==="col"?"Column":"Row"} ${a+1}`,t=this._renderTrackBody()}else if(this._showSettings&&!this.hideSettings)e="Grid settings",t=this._renderSettingsBody();else return v;return d`
            <aside class="edit-dock" id="dock" aria-label="${e}"
                @click=${r=>r.stopPropagation()}
                @keydown=${r=>{r.key!=="Escape"&&r.stopPropagation()}}>
                ${ee()}
                ${I(e,()=>this._openDock(null))}
                <div class="edit-dock-body">${t}</div>
            </aside>
        `}_renderSettingsBody(){const e=this.layout??{};return d`
            <div class="settings-hint">Press Enter or click away to apply each value.</div>
            <ha-input
                label="Gap"
                .value=${this.gap??""}
                title="Space between grid cells (e.g. 5px, 8px)"
                @change=${t=>this._emitGridState(this.columns,this.rows,this.areas,t.target.value)}
            ></ha-input>
            <ha-input
                label="Height"
                .value=${e.height??"calc(100dvh - var(--header-height, 56px))"}
                title="View height (e.g. calc(100dvh - 56px), 800px)"
                @change=${t=>this._emitLayoutProp("height",t.target.value)}
            ></ha-input>
            <ha-input
                label="Card margin"
                .value=${e.card_margin??""}
                placeholder="4px"
                title="Margin around each card (e.g. 4px, 0)"
                @change=${t=>this._emitLayoutProp("card_margin",t.target.value||void 0)}
            ></ha-input>
            <ha-input
                label="Padding"
                .value=${e.padding??""}
                placeholder="none"
                title="Inner padding of the grid container"
                @change=${t=>this._emitLayoutProp("padding",t.target.value||void 0)}
            ></ha-input>
            ${this._renderEntranceSettings(e)}
        `}highlightArea(e,{pulse:t=false}={}){if(!t){this._highlightedArea=e;return}clearTimeout(this._pulseTimer),this._pulsedArea=null,requestAnimationFrame(()=>{this._pulsedArea=e,this._pulseTimer=setTimeout(()=>{this._pulsedArea=null},2500)})}entranceRects(){const e=new Map;for(const r of k(this.areas)){const a=C(this.areas,r),s=a&&this._cells[a.r1]?.[a.c1],o=a&&this._cells[a.r2-1]?.[a.c2-1];s&&o&&e.set(r,{x:s.left,y:s.top,width:o.right-s.left,height:o.bottom-s.top})}const t=this.getCardElements?.()??[];return(this.cardConfigs??[]).forEach((r,a)=>{if(r?.view_layout?.["grid-area"])return;const s=this._cardRect(t[a]);s&&e.set(`#${a}`,s)}),e}_cardRect(e){if(!e?.isConnected)return null;const t=e.getBoundingClientRect();if(!t.width&&!t.height)return null;const r=this._toLocal(t.left,t.top),a=this._toLocal(t.right,t.bottom);return{x:r.x,y:r.y,width:a.x-r.x,height:a.y-r.y}}_renderCardSpot(){const e=this._pulsedArea??this._highlightedArea;if(!e?.startsWith("#"))return v;const t=this._cardRect(this.getCardElements?.()?.[Number(e.slice(1))]);return t?d`<div class="area-overlay card-spot ${this._pulsedArea===e?"pulsed":"highlighted"}"
            style="left:${t.x}px; top:${t.y}px; width:${t.width}px; height:${t.height}px;"></div>`:v}_renderEntranceSettings(e){return ue({layout:e,hass:this.hass,areas:this.areas,cards:this.cardConfigs??[],rects:this._cells.length?this.entranceRects():null,onChange:m(t=>this._emitLayoutProp("entrance",t),"onChange"),onOrderChange:m(({areaSettings:t,cards:r})=>{const a={...this.layout??{}};t?a.areas=t:delete a.areas,this.dispatchEvent(new CustomEvent("entrance-order-changed",{detail:{layout:a,cards:r},bubbles:false}))},"onOrderChange"),onAreaHighlight:m((t,r)=>this.highlightArea(t,{pulse:r}),"onAreaHighlight"),onPlay:m(()=>this.dispatchEvent(new CustomEvent("play-entrance",{bubbles:false})),"onPlay")})}_renderTrackBody(){if(!this._trackPopover)return v;const{axis:e,index:t}=this._trackPopover,r=e==="col",a=r?this.columns[t]:this.rows[t],s=r?this.columns.length:this.rows.length,o=r?["1fr","2fr","3fr","auto","100px","200px","300px","50%","clamp(100px,12vw,200px)"]:["1fr","2fr","auto","60px","80px","120px","50%","clamp(40px,8vh,100px)"],n=E(D(a??""));return d`
            <div class="settings-hint">Size of this ${r?"column":"row"}${n?"":" (not resizable by dragging: set it here)"}.</div>
            <div class="tp-presets">
                ${o.map(i=>d`
                    <button class="tp-preset ${i===a?"current":""}"
                        @click=${()=>this._commitTrack(e,t,i)}
                    >${i}</button>
                `)}
            </div>
            <ha-input
                id="track-size"
                label="Custom size"
                .value=${a}
                placeholder="e.g. 1fr, 200px, 25%"
                @keydown=${i=>{i.key==="Enter"&&this._commitTrack(e,t,i.target.value)}}
                @change=${i=>this._commitTrack(e,t,i.target.value)}
            ></ha-input>
            <div class="edit-panel-actions">
                <ha-button appearance="plain" size="s" @click=${()=>this._insertTrackAt(e,t)}>
                    <ha-svg-icon slot="start" .path=${r?p.colBefore:p.rowBefore}></ha-svg-icon>
                    ${r?"Insert left":"Insert above"}
                </ha-button>
                <ha-button appearance="plain" size="s" @click=${()=>this._insertTrackAt(e,t+1)}>
                    <ha-svg-icon slot="start" .path=${r?p.colAfter:p.rowAfter}></ha-svg-icon>
                    ${r?"Insert right":"Insert below"}
                </ha-button>
                <ha-button appearance="plain" variant="danger" size="s" ?disabled=${s<=1}
                    @click=${()=>{this._openDock(null),this._deleteTrack(e,t)}}>
                    <ha-svg-icon slot="start" .path=${p.delete}></ha-svg-icon>
                    Delete
                </ha-button>
            </div>
        `}_openTrackPopover(e,t){this._openDock({track:{axis:e,index:t}})}_emitLayoutProp(e,t){const r={...this.layout??{}};t==null||t===""?delete r[e]:r[e]=t,this.dispatchEvent(new CustomEvent("layout-settings-changed",{detail:{layout:r},bubbles:false}))}_renderColumnHeaders(){return this.columns.map((e,t)=>this._renderTrackHeader("col",t,e))}_renderRowHeaders(){return this.rows.map((e,t)=>this._renderTrackHeader("row",t,e))}_renderTrackHeader(e,t,r){const a=this._reorderDrag?.axis===e&&this._reorderDrag?.fromIndex===t,s=this._reorderPreview?.axis===e&&this._reorderPreview?.to===t,o=this._trackPopover?.axis===e&&this._trackPopover?.index===t,n=`${e==="col"?"Column":"Row"} ${t+1}`;return d`
            <div
                class="${e}-header ${a?"dragging":""} ${s?"drop-target":""} ${o?"open":""}"
                id="${e==="col"?"ch":"rh"}-${t}"
                role="button"
                tabindex="0"
                aria-label="${n}: ${r}. Click for size options, drag to reorder."
                title="${n}: ${r} · click for options, drag to reorder"
                @pointerdown=${i=>this._headerPointerDown(i,e,t)}
                @click=${i=>{i.stopPropagation(),!this._consumeReorderClick()&&this._openTrackPopover(e,t)}}
                @keydown=${i=>{(i.key==="Enter"||i.key===" ")&&(i.preventDefault(),this._openTrackPopover(e,t))}}
            >
                <span class="track-label">${r}</span>
            </div>
        `}_renderResizeHandles(){const e=[];for(const t of["col","row"]){const r=t==="col"?this.columns:this.rows,a=t==="col"?this.rows.length:this.columns.length;for(let s=0;s<r.length-1;s++){const o=E(D(r[s]))&&E(D(r[s+1])),n=o?l=>this._resizePointerDown(l,t,s):v,i=o?"Drag to resize":"Not resizable by dragging (clamp/minmax/auto track)",c=`rh-seg ${t} ${o?"":"disabled"}`;e.push(d`<div class="${c} gutter" id="rh-${t}-${s}-g" data-b="${t}-${s}" title=${i} @pointerdown=${n}></div>`);for(let l=0;l<a;l++)e.push(d`<div class="${c}" id="rh-${t}-${s}-${l}" data-b="${t}-${s}" title=${i} @pointerdown=${n}></div>`)}}return e}_insertTrackAt(e,t){const{grid2d:r,columns:a,rows:s}=O(this.areas,this.columns,this.rows,e,t,"1fr");this._emitGridState(a,s,r)}_renderAreaOverlays(){return k(this.areas).map(e=>{const t=this._selectedArea===e,r=this._renaming===e,{bg:a}=be(e),s=(this.cardConfigs??[]).filter(i=>i?.view_layout?.["grid-area"]===e).map(i=>String(i?.type??"card").replace("custom:","")),o=s.length>1?`${s.length} cards (stacked)`:s[0]??"empty",n=r?d`
                    <div class="area-rename" @click=${i=>i.stopPropagation()}>
                        <input
                            .value=${e}
                            placeholder="area-name"
                            aria-label="Area name"
                            @keydown=${i=>{i.stopPropagation(),i.key==="Enter"&&this._commitRenameFromBar(e,i.target.value),i.key==="Escape"&&(this._renaming=null)}}
                            @blur=${i=>{this._renaming===e&&this._commitRenameFromBar(e,i.target.value)}}
                        >
                        <ha-icon-button .path=${p.check} .label=${"Confirm rename"}
                            @pointerdown=${i=>i.preventDefault()}
                            @click=${i=>{const c=this._qh(`#ao-${e} .area-rename input`);c&&this._commitRenameFromBar(e,c.value)}}></ha-icon-button>
                        <ha-icon-button .path=${p.close} .label=${"Cancel rename"}
                            @pointerdown=${i=>i.preventDefault()}
                            @click=${()=>{this._renaming=null}}></ha-icon-button>
                    </div>`:d`
                    <ha-dropdown class="area-menu" placement="bottom-end"
                        @click=${i=>i.stopPropagation()}
                        @wa-select=${i=>this._onAreaMenuSelect(e,i.detail?.item?.value)}>
                        <ha-icon-button slot="trigger" .path=${p.dotsVertical} .label=${`Area ${e} options`}></ha-icon-button>
                        <ha-dropdown-item value="rename">
                            <ha-svg-icon slot="icon" .path=${p.rename}></ha-svg-icon>
                            Rename
                        </ha-dropdown-item>
                        <ha-dropdown-item value="add">
                            <ha-svg-icon slot="icon" .path=${p.plus}></ha-svg-icon>
                            ${s.length?"Add another card":"Add card"}
                        </ha-dropdown-item>
                        <ha-dropdown-item value="settings">
                            <ha-svg-icon slot="icon" .path=${p.tune}></ha-svg-icon>
                            Area settings
                        </ha-dropdown-item>
                        <div class="menu-sep" role="separator"></div>
                        <ha-dropdown-item value="delete" variant="danger">
                            <ha-svg-icon slot="icon" .path=${p.delete}></ha-svg-icon>
                            Delete area
                        </ha-dropdown-item>
                    </ha-dropdown>`;return d`
                <div
                    class="area-overlay ${t?"selected":""} ${r?"renaming":""} ${this._areaDrag?.name===e&&this._areaDrag.moved?"dragging":""} ${this._highlightedArea===e?"highlighted":""} ${this._pulsedArea===e?"pulsed":""}"
                    id="ao-${e}"
                    style="display:none; --area-color: ${a};"
                    @click=${i=>{i.stopPropagation(),!this._consumeReorderClick()&&this._selectArea(e)}}
                >
                    <div class="area-label">
                        <span class="area-name" title="Drag to move the area"
                            @pointerdown=${i=>this._areaDragStart(i,e,"move")}>${e}</span>
                        <span class="area-cards">${o}</span>
                    </div>
                    ${n}
                </div>
            `})}_onAreaMenuSelect(e,t){this._selectedArea=e,t==="rename"&&this._startBarRename(e),t==="add"&&this._addCardToArea(e),t==="settings"&&this._openAreaSettings(e),t==="delete"&&this._deleteArea(e)}_renderCellTargets(){const e=[];for(let t=0;t<this.rows.length;t++)for(let r=0;r<this.columns.length;r++){if(this.areas[t]?.[r]!==".")continue;const s=this._isCellInSel(t,r);e.push(d`
                    <div
                        class="cell-target ${s?"in-sel":""}"
                        id="ct-${t}-${r}"
                        data-r="${t}" data-c="${r}"
                        style="display:none;"
                        @pointerdown=${o=>this._cellPointerDown(o,t,r)}
                    >
                        <button
                            class="cell-add-btn"
                            title="Create area here (or drag across cells)"
                            @click=${o=>{o.stopPropagation(),o.detail===0&&this._createSingleCellArea(t,r)}}
                        >
                            <ha-svg-icon .path=${p.plus}></ha-svg-icon>
                            <span>Create area</span>
                        </button>
                    </div>
                `)}return e}_renderNamePopup(){return d`
            <div class="edit-panel name-popup" id="name-popup" style="display:none;">
                ${I("Name this area",()=>this._cancelSelection())}
                <div class="edit-panel-body">
                    <ha-input
                        .value=${this._selectionName}
                        placeholder="area-name"
                        hint="Letters, numbers, - and _"
                        ?invalid=${!!this._nameError}
                        validation-message=${this._nameError||""}
                        @input=${e=>{this._selectionName=e.target.value,this._nameError=""}}
                        @keydown=${this._nameInputKeydown}
                        autofocus
                    ></ha-input>
                    <div class="edit-panel-actions">
                        <ha-button appearance="plain" @click=${this._cancelSelection}>Cancel</ha-button>
                        <ha-button variant="brand" @click=${this._confirmSelection}>Create</ha-button>
                    </div>
                </div>
            </div>
        `}_positionColumnHeaders(){const e=this._cells;if(!(!e.length||!e[0]?.length))for(let t=0;t<this.columns.length;t++){const r=this._qh(`#ch-${t}`),a=e[0]?.[t];!r||!a||(r.style.left=`${a.left+w}px`,r.style.width=`${Math.max(0,a.width-2*w)}px`,r.style.top=`${a.top-b+w}px`,r.style.height=`${b-2*w}px`)}}_positionRowHeaders(){const e=this._cells;if(e.length)for(let t=0;t<this.rows.length;t++){const r=this._qh(`#rh-${t}`),a=e[t]?.[0];!r||!a||(r.style.top=`${a.top+w}px`,r.style.height=`${Math.max(0,a.height-2*w)}px`,r.style.left=`${a.left-b+w}px`,r.style.width=`${b-2*w}px`)}}_positionResizeHandles(){const e=this._cells;if(!e.length)return;const t=m((a,s,o,n,i)=>{a&&(a.style.display="flex",a.style.left=`${s}px`,a.style.top=`${o}px`,a.style.width=`${n}px`,a.style.height=`${i}px`)},"place"),r=m((a,s)=>a!=null&&a!=="."&&a===s,"sameArea");for(let a=0;a<this.columns.length-1;a++){const s=e[0]?.[a],o=e[0]?.[a+1];if(!s||!o)continue;const n=(s.right+o.left)/2-y/2;t(this._qh(`#rh-col-${a}-g`),n,s.top-b,y,b);for(let i=0;i<this.rows.length;i++){const c=this._qh(`#rh-col-${a}-${i}`),l=e[i]?.[a];if(!c||!l)continue;if(r(this.areas[i]?.[a],this.areas[i]?.[a+1])){c.style.display="none";continue}const h=e[i+1]?.[a];t(c,n,l.top,y,(h?h.top:l.bottom)-l.top)}}for(let a=0;a<this.rows.length-1;a++){const s=e[a]?.[0],o=e[a+1]?.[0];if(!s||!o)continue;const n=(s.bottom+o.top)/2-y/2;t(this._qh(`#rh-row-${a}-g`),s.left-b,n,b,y);for(let i=0;i<this.columns.length;i++){const c=this._qh(`#rh-row-${a}-${i}`),l=e[a]?.[i];if(!c||!l)continue;if(r(this.areas[a]?.[i],this.areas[a+1]?.[i])){c.style.display="none";continue}const h=e[a]?.[i+1];t(c,l.left,n,(h?h.left:l.right)-l.left,y)}}}_positionAreaOverlays(){const e=this._cells;if(e.length)for(const t of k(this.areas)){const r=this._qh(`#ao-${t}`);if(!r)continue;const a=C(this.areas,t);if(!a)continue;const{r1:s,c1:o,r2:n,c2:i}=a,c=e[s]?.[o],l=e[n-1]?.[i-1];!c||!l||(r.style.display="block",r.style.left=`${c.left}px`,r.style.top=`${c.top}px`,r.style.width=`${l.right-c.left}px`,r.style.height=`${l.bottom-c.top}px`)}}_positionCellTargets(){const e=this._cells;if(e.length)for(let t=0;t<this.rows.length;t++)for(let r=0;r<this.columns.length;r++){if(this.areas[t]?.[r]!==".")continue;const a=this._qh(`#ct-${t}-${r}`);if(!a)continue;const s=e[t]?.[r];s&&(a.style.display="block",a.style.left=`${s.left}px`,a.style.top=`${s.top}px`,a.style.width=`${s.width}px`,a.style.height=`${s.height}px`)}}_positionSelectionRect(){if(!this._selStart||!this._selEnd)return;const e=this._cells;if(!e.length)return;const{r:t,c:r}=this._selStart,{r:a,c:s}=this._selEnd,o=Math.min(t,a),n=Math.max(t,a),i=Math.min(r,s),c=Math.max(r,s),l=e[o]?.[i],h=e[n]?.[c];if(!l||!h)return;const u=this._qh("#sel-rect");u&&(u.style.left=`${l.left}px`,u.style.top=`${l.top}px`,u.style.width=`${h.right-l.left}px`,u.style.height=`${h.bottom-l.top}px`)}_positionNamePopup(){if(!this._showNameInput||!this._selStart||!this._selEnd)return;const e=this._cells;if(!e.length)return;const{r:t,c:r}=this._selStart,{r:a,c:s}=this._selEnd,o=Math.min(t,a),n=Math.max(t,a),i=Math.min(r,s),c=Math.max(r,s),l=e[o]?.[i],h=e[n]?.[c];if(!l||!h)return;const u=this._qh("#name-popup");if(!u)return;u.style.display="block";const _=l.left+(h.right-l.left)/2,A=l.top+(h.bottom-l.top)/2,$=u.offsetWidth,R=u.offsetHeight,U=this._overlayRect?.width??800,j=this._overlayRect?.height??600;u.style.left=`${Math.max(4,Math.min(_-$/2,U-$-4))}px`,u.style.top=`${Math.max(te+4,Math.min(A-R/2,j-R-4))}px`,u.dataset.focused||(u.dataset.focused="1",requestAnimationFrame(()=>u.querySelector("ha-input")?.focus()))}_commitTrack(e,t,r){const a=r?.trim();if(!a)return;const s=e==="col"?[...this.columns]:[...this.rows];s[t]=a,this._emitGridState(e==="col"?s:this.columns,e==="row"?s:this.rows)}_addTrack(e){const{grid2d:t,columns:r,rows:a}=O(this.areas,this.columns,this.rows,e,e==="col"?this.columns.length:this.rows.length,"1fr");this._emitGridState(r,a,t)}async _deleteTrack(e,t){if(e==="col"&&this.columns.length<=1||e==="row"&&this.rows.length<=1)return;const r=e==="col"?`column ${t+1}`:`row ${t+1}`;if(!await N({title:`Delete ${r}?`,message:`Removing this ${e==="col"?"column":"row"} will resize the grid and delete any areas (and the cards inside them) that fit only within it.`}))return;const{grid2d:s,columns:o,rows:n}=re(this.areas,this.columns,this.rows,e,t);this._emitGridState(o,n,s)}_headerPointerDown(e,t,r){e.button===0&&(e.stopPropagation(),e.currentTarget.setPointerCapture(e.pointerId),this._reorderDrag={axis:t,fromIndex:r,currentIndex:r},this._reorderStart={x:e.clientX,y:e.clientY},this._reorderMoved=false,this._updateDragChip(e.clientX,e.clientY))}_consumeReorderClick(){return this._suppressClick?(this._suppressClick=false,true):false}_updateDragChip(e,t){const r=this._qh("#drag-chip");if(!r||!this._reorderDrag)return;const{axis:a,fromIndex:s,currentIndex:o}=this._reorderDrag,n=a==="col"?"Col":"Row";r.textContent=o!==s?`${n} ${s+1} → ${o+1}`:`${n} ${s+1}`;const{x:i,y:c}=this._toLocal(e,t);r.style.left=`${i+14}px`,r.style.top=`${c+14}px`,r.style.display="block"}_hideDragChip(){const e=this._qh("#drag-chip");e&&(e.style.display="none")}_reorderMove(e){if(!this._reorderDrag)return;const{axis:t,fromIndex:r}=this._reorderDrag,a=this._cells;if(!a.length)return;if(!this._reorderMoved&&this._reorderStart){const l=e.clientX-this._reorderStart.x,h=e.clientY-this._reorderStart.y;l*l+h*h>16&&(this._reorderMoved=true)}const s=this._toLocal(e.clientX,e.clientY),o=t==="col"?s.x:s.y,n=t==="col"?this.columns.length:this.rows.length;let i=this._reorderDrag.currentIndex,c=1/0;for(let l=0;l<n;l++){const h=t==="col"?a[0]?.[l]:a[l]?.[0];if(!h)continue;const u=t==="col"?(h.left+h.right)/2:(h.top+h.bottom)/2,_=Math.abs(o-u);_<c&&(c=_,i=l)}i!==this._reorderDrag.currentIndex&&(this._reorderDrag={...this._reorderDrag,currentIndex:i},this._reorderPreview={axis:t,from:r,to:i},this.requestUpdate()),this._updateDragChip(e.clientX,e.clientY)}_cancelReorder(){this._reorderDrag=null,this._reorderPreview=null,this._reorderMoved=false,this._hideDragChip(),this.requestUpdate()}_reorderUp(e){if(!this._reorderDrag)return;const{axis:t,fromIndex:r,currentIndex:a}=this._reorderDrag;if(this._reorderDrag=null,this._reorderPreview=null,this._hideDragChip(),this._reorderMoved&&(this._suppressClick=true,setTimeout(()=>{this._suppressClick=false},0)),this._reorderMoved=false,r===a){this.requestUpdate();return}const s=t==="col"?this.columns:this.rows,o=ae(this.areas,s,t,r,a);if(!o.safe){P.warn(`[GridEditOverlay] Reorder blocked by: ${o.blockedBy}`),this.requestUpdate();return}this._emitGridState(t==="col"?o.tracks:this.columns,t==="row"?o.tracks:this.rows,o.grid2d)}_setBoundaryActive(e,t,r){this.renderRoot?.querySelectorAll(`[data-b="${e}-${t}"]`).forEach(a=>a.classList.toggle("active",r))}_resizePointerDown(e,t,r){if(e.button!==0)return;e.stopPropagation(),e.currentTarget.setPointerCapture(e.pointerId),this._setBoundaryActive(t,r,true);const a=this._qh("#ghost-grid"),s=t==="col"?a?.clientWidth??800:a?.clientHeight??600;this._resizeDrag={axis:t,index:r,startPos:t==="col"?e.clientX:e.clientY,scale:t==="col"?this._scale().sx:this._scale().sy,origTracks:t==="col"?[...this.columns]:[...this.rows],containerPx:s}}_resizeMove(e){if(!this._resizeDrag)return;const{axis:t,index:r,startPos:a,origTracks:s,containerPx:o,scale:n}=this._resizeDrag,i=((t==="col"?e.clientX:e.clientY)-a)/(n||1),c=se(s,r,i,o,this.gap);this._resizeDrag._pendingTracks=c;const l=this._qh("#ghost-grid");if(l){const h=t==="col"?"gridTemplateColumns":"gridTemplateRows";l.style[h]=c.join(" ")}this.dispatchEvent(new CustomEvent("grid-preview-changed",{detail:{columns:t==="col"?c:this.columns,rows:t==="row"?c:this.rows,gap:this.gap},bubbles:false})),this._scheduleMeasure()}_resizeUp(e){if(!this._resizeDrag)return;const{axis:t,index:r,_pendingTracks:a}=this._resizeDrag;if(this._resizeDrag=null,this._setBoundaryActive(t,r,false),!a)return;const s=this._qh("#ghost-grid");s&&(s.style.gridTemplateColumns="",s.style.gridTemplateRows=""),this._emitGridState(t==="col"?a:this.columns,t==="row"?a:this.rows)}_selectArea(e){this._selectedArea=e===this._selectedArea?null:e,this._renaming=null,this._areaSettings&&this._selectedArea&&(this._areaSettings=this._selectedArea)}_renderAreaGrips(){if(!this._selectedArea||this._renaming===this._selectedArea)return v;const e=this._selectedArea,t={n:"top",s:"bottom",e:"right",w:"left"};return["n","s","e","w"].map(r=>d`
            <div class="area-grip ${r}" id="ag-${r}" title="Drag to move the ${t[r]} edge"
                @pointerdown=${a=>this._areaDragStart(a,e,r)}></div>
        `)}_positionAreaGrips(){const e=this._selectedArea,t=e?this._qh(`#ao-${e}`):null;if(!e||!t)return;const r=parseFloat(t.style.left),a=parseFloat(t.style.top),s=parseFloat(t.style.width),o=parseFloat(t.style.height);if(![r,a,s,o].every(Number.isFinite))return;const n=Math.min(32,Math.max(16,Math.min(s,o)/3)),i=8,c={n:[r+s/2-n/2,a-i/2,n,i],s:[r+s/2-n/2,a+o-i/2,n,i],w:[r-i/2,a+o/2-n/2,i,n],e:[r+s-i/2,a+o/2-n/2,i,n]};for(const[l,[h,u,_,A]]of Object.entries(c)){const $=this._qh(`#ag-${l}`);$&&Object.assign($.style,{display:"block",left:`${h}px`,top:`${u}px`,width:`${_}px`,height:`${A}px`})}}_positionAreaPreview(){const e=this._areaDragPreview,t=this._qh("#area-preview");if(!e||!t)return;const r=this._cells[e.bounds.r1]?.[e.bounds.c1],a=this._cells[e.bounds.r2-1]?.[e.bounds.c2-1];!r||!a||Object.assign(t.style,{left:`${r.left}px`,top:`${r.top}px`,width:`${a.right-r.left}px`,height:`${a.bottom-r.top}px`})}_areaDragStart(e,t,r){if(e.button!==0||this._renaming===t)return;const a=C(this.areas,t);a&&(e.stopPropagation(),e.currentTarget.setPointerCapture?.(e.pointerId),this._areaDrag={name:t,mode:r,orig:a,anchor:r==="move"?this._cellAtPoint(e.clientX,e.clientY):null,target:null,ok:false,moved:false})}_areaDragMove(e){const t=this._areaDrag;if(!t)return;const r=this._cellAtPoint(e.clientX,e.clientY);if(!r)return;const{r1:a,c1:s,r2:o,c2:n}=t.orig;let i={r1:a,c1:s,r2:o,c2:n};if(t.mode==="move"){if(!t.anchor){t.anchor=r;return}const l=this.rows.length,h=this.columns.length,u=Math.max(-a,Math.min(l-o,r.r-t.anchor.r)),_=Math.max(-s,Math.min(h-n,r.c-t.anchor.c));i={r1:a+u,c1:s+_,r2:o+u,c2:n+_}}else t.mode==="n"?i.r1=Math.min(r.r,o-1):t.mode==="s"?i.r2=Math.max(r.r+1,a+1):t.mode==="w"?i.c1=Math.min(r.c,n-1):t.mode==="e"&&(i.c2=Math.max(r.c+1,s+1));const c=i.r1===a&&i.c1===s&&i.r2===o&&i.c2===n;c||(t.moved=true),t.moved&&(t.target=i,t.ok=!c&&q(this.areas,t.name,i).ok,this._areaDragPreview={bounds:i,ok:t.ok||c},this.updateComplete.then(()=>this._positionAreaPreview()))}_areaDragEnd(e,t){const r=this._areaDrag;if(this._areaDrag=null,this._areaDragPreview=null,!r||(r.moved&&(this._suppressClick=true,setTimeout(()=>{this._suppressClick=false},0)),!t||!r.moved||!r.ok||!r.target))return;const a=q(this.areas,r.name,r.target);a.ok&&(this._selectedArea=r.name,this._emitGridState(this.columns,this.rows,a.grid2d))}_startBarRename(e){this._renaming=e,this.updateComplete.then(()=>{this._qh(`#ao-${e} .aab-rename-input`)?.select()})}_commitRenameFromBar(e,t){this._renaming=null;const r=t?.trim();r&&r!==e&&this._commitRename(e,r)}_commitRename(e,t){const r=t?.trim();if(!r||r===e)return;if(!/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(r)){P.warn(`[GridEditOverlay] Invalid area name: ${r}`);return}const a=ie(this.areas,e,r),s=(this.cardConfigs??[]).map(o=>o?.view_layout?.["grid-area"]===e?{...o,view_layout:{...o.view_layout,"grid-area":r}}:o);this._selectedArea=r,this._areaSettings===e&&(this._areaSettings=r),this.dispatchEvent(new CustomEvent("area-renamed",{detail:{from:e,to:r},bubbles:false})),this._emitGridState(this.columns,this.rows,a),this._emitAreaCards(s)}async _deleteArea(e){if(!await N({title:`Delete area "${e}"?`,message:"This will remove the area and all cards placed inside it.",confirmText:"Delete"}))return;const r=oe(this.areas,e),a=(this.cardConfigs??[]).filter(s=>s?.view_layout?.["grid-area"]!==e);this._selectedArea=null,this._areaSettings===e&&(this._areaSettings=null),this._emitGridState(this.columns,this.rows,r),this._emitAreaCards(a)}_openAreaSettings(e){this._openDock({area:e})}_updateAreaSettings(e,t){this.dispatchEvent(new CustomEvent("area-settings-changed",{detail:{name:e,patch:t},bubbles:false}))}_renderAreaSettingsBody(){const e=this._areaSettings;if(!e)return v;const t=this.layout?.areas?.[e]??{},r=m((s,o)=>this._updateAreaSettings(e,{[s]:o}),"set"),a=m(s=>this._updateAreaSettings(e,s),"setMany");return d`
                <div class="area-body">
                    <lcards-form-section header="Surface" icon="mdi:palette-outline" ?expanded=${true} ?outlined=${true}>
                        <div class="ap-field">
                            <label>Background</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${t.background??""}
                                ?showPreview=${true}
                                ?showBuilder=${true}
                                @value-changed=${s=>r("background",s.detail.value||void 0)}
                            ></lcards-color-picker>
                        </div>
                        <div class="ap-field">
                            <label>Image</label>
                            <ha-input
                                .value=${t["background-image"]??""}
                                placeholder="url(...) or linear-gradient(...)"
                                @change=${s=>r("background-image",s.target.value||void 0)}
                            ></ha-input>
                        </div>
                        ${t["background-image"]?d`
                            <div class="ap-field">
                                <label>Fit</label>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{select:{mode:"dropdown",options:me}}}
                                    .value=${t["background-size"]??"cover"}
                                    @value-changed=${s=>r("background-size",s.detail.value==="cover"?void 0:s.detail.value)}
                                ></ha-selector>
                            </div>
                            <div class="ap-field">
                                <label>Position</label>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{select:{mode:"dropdown",options:fe}}}
                                    .value=${t["background-position"]??"center"}
                                    @value-changed=${s=>r("background-position",s.detail.value==="center"?void 0:s.detail.value)}
                                ></ha-selector>
                            </div>
                            <div class="ap-field">
                                <label>Repeat</label>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{select:{mode:"dropdown",options:_e}}}
                                    .value=${t["background-repeat"]??"no-repeat"}
                                    @value-changed=${s=>r("background-repeat",s.detail.value==="no-repeat"?void 0:s.detail.value)}
                                ></ha-selector>
                            </div>
                        `:v}
                        <div class="ap-field">
                            <label>Border style</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:ve}}}
                                .value=${t["border-style"]??"none"}
                                @value-changed=${s=>r("border-style",s.detail.value==="none"?void 0:s.detail.value)}
                            ></ha-selector>
                        </div>
                        ${he(ce,s=>t[s])?d`
                        <div class="ap-field">
                            <label>Border width</label>
                            <ha-input
                                .value=${t["border-width"]??""}
                                placeholder="2px"
                                @change=${s=>r("border-width",s.target.value||void 0)}
                            ></ha-input>
                        </div>
                        <div class="ap-field">
                            <label>Border color</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${t["border-color"]??""}
                                ?showPreview=${true}
                                ?showBuilder=${true}
                                @value-changed=${s=>r("border-color",s.detail.value||void 0)}
                            ></lcards-color-picker>
                        </div>
                        `:v}
                        <div class="ap-field">
                            <label>Radius</label>
                            <ha-input
                                .value=${t["border-radius"]??""}
                                placeholder="0"
                                title="Corner radius (e.g. 12px, var(--ha-border-radius-lg))"
                                @change=${s=>r("border-radius",s.target.value||void 0)}
                            ></ha-input>
                        </div>
                    </lcards-form-section>

                    <lcards-form-section header="Placement" icon="mdi:move-resize" ?expanded=${false} ?outlined=${true}>
                        <div class="ap-field">
                            <label>Align ↕</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:pe}}}
                                .value=${t["align-self"]??t["place-self"]??"stretch"}
                                @value-changed=${s=>{const o=s.detail.value,n=t["justify-self"]??t["place-self"]??"stretch";a({"place-self":void 0,"align-self":o==="stretch"?void 0:o,"justify-self":n==="stretch"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Align ↔</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:ge}}}
                                .value=${t["justify-self"]??t["place-self"]??"stretch"}
                                @value-changed=${s=>{const o=t["align-self"]??t["place-self"]??"stretch",n=s.detail.value;a({"place-self":void 0,"align-self":o==="stretch"?void 0:o,"justify-self":n==="stretch"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Inset</label>
                            <ha-input
                                .value=${t.margin??""}
                                placeholder=${this.layout?.card_margin??"none"}
                                title="Space around the card within the area (margin)"
                                @change=${s=>r("margin",s.target.value||void 0)}
                            ></ha-input>
                        </div>
                        <div class="ap-field">
                            <label>Overflow X</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:B}}}
                                .value=${t["overflow-x"]??t.overflow??"visible"}
                                @value-changed=${s=>{const o=s.detail.value,n=t["overflow-y"]??t.overflow??"visible";a({overflow:void 0,"overflow-x":o==="visible"?void 0:o,"overflow-y":n==="visible"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Overflow Y</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:B}}}
                                .value=${t["overflow-y"]??t.overflow??"visible"}
                                @value-changed=${s=>{const o=t["overflow-x"]??t.overflow??"visible",n=s.detail.value;a({overflow:void 0,"overflow-x":o==="visible"?void 0:o,"overflow-y":n==="visible"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Layer (z)</label>
                            <ha-input
                                type="number"
                                .value=${t["z-index"]??""}
                                placeholder="0"
                                title="Stacking order of this area's backing surface"
                                @change=${s=>r("z-index",s.target.value===""?void 0:Number(s.target.value))}
                            ></ha-input>
                        </div>
                    </lcards-form-section>

                    <lcards-form-section header="Entrance" icon="mdi:television-play" ?expanded=${false} ?outlined=${true}
                        description="This area's turn when the layout comes on (Grid settings, Entrance)">
                        <div class="ap-field">
                            <label>Order</label>
                            <ha-input
                                type="number"
                                .value=${t.entrance?.order??""}
                                placeholder="automatic"
                                title="Areas with a number come on first, lowest first; the rest follow the automatic order"
                                @change=${s=>r("entrance",this._cellEntrance(t.entrance,{order:s.target.value===""?void 0:Number(s.target.value)}))}
                            ></ha-input>
                        </div>
                        <ha-switch
                            .checked=${t.entrance?.skip===true}
                            @change=${s=>r("entrance",this._cellEntrance(t.entrance,{skip:s.target.checked||void 0}))}
                        >No entrance (always there)</ha-switch>
                    </lcards-form-section>

                    <lcards-form-section header="Rules" icon="mdi:script-text-outline" ?expanded=${false} ?outlined=${true}
                        description="Name this area so a rule can animate it, surface and cards together">
                        <ha-input
                            label="ID"
                            .value=${t.id??""}
                            hint="A rule animation with overlay: this id plays on the whole area (letters, digits, _ and -)"
                            @change=${s=>{const o=String(s.target.value??"").trim();r("id",/^[a-zA-Z0-9_-]+$/.test(o)?o:void 0)}}
                        ></ha-input>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Tags"}
                            .helper=${"A rule animation with tag: one of these plays on every area and card with it"}
                            .selector=${{select:{multiple:true,custom_value:true,options:[]}}}
                            .value=${Array.isArray(t.tags)?t.tags:[]}
                            @value-changed=${s=>{const o=(s.detail.value??[]).filter(n=>/^[a-zA-Z0-9_-]+$/.test(n));r("tags",o.length?o:void 0)}}
                        ></ha-selector>
                    </lcards-form-section>
                </div>
        `}_cellEntrance(e,t){const r={...e??{},...t};for(const a of Object.keys(r))(r[a]===void 0||Number.isNaN(r[a]))&&delete r[a];return Object.keys(r).length?r:void 0}_addCardToArea(e){const t=(this.cardConfigs??[]).filter(r=>r?.view_layout?.["grid-area"]===e);t.length>0&&P.info(`[GridEditOverlay] Area "${e}" already has ${t.length} card(s). Use vertical-stack to group multiple cards.`),this.dispatchEvent(new CustomEvent("add-card-to-area",{detail:{areaName:e},bubbles:true,composed:true}))}_cellPointerDown(e,t,r){this._showNameInput||e.button!==0||(e.stopPropagation(),e.currentTarget.setPointerCapture?.(e.pointerId),this._selStart={r:t,c:r},this._selEnd={r:t,c:r},this._selDrag=true,this._selMoved=false,this._selectedArea=null)}_selMove(e){if(!this._selDrag||!this._selStart||!this._selEnd)return;const t=this._cellAtPoint(e.clientX,e.clientY);if(t&&this.areas[t.r]?.[t.c]==="."&&(t.r!==this._selEnd.r||t.c!==this._selEnd.c)){this._selEnd=t,this._selMoved=this._selMoved||t.r!==this._selStart.r||t.c!==this._selStart.c,this._positionSelectionRect();for(let r=0;r<this.rows.length;r++)for(let a=0;a<this.columns.length;a++){const s=this._qh(`#ct-${r}-${a}`);s&&s.classList.toggle("in-sel",this._isCellInSel(r,a))}}}_selUp(e){if(!this._selDrag)return;this._selDrag=false;const t=this._cellAtPoint(e.clientX,e.clientY);this._selStart&&this._selEnd&&(this._selMoved||t)?(this._showNameInput=true,this._selectionName=""):(this._selStart=null,this._selEnd=null),this.requestUpdate()}_createSingleCellArea(e,t){this._selStart={r:e,c:t},this._selEnd={r:e,c:t},this._showNameInput=true,this._selectionName="",this.requestUpdate()}_isCellInSel(e,t){if(!this._selStart||!this._selEnd)return false;const{r,c:a}=this._selStart,{r:s,c:o}=this._selEnd;return e>=Math.min(r,s)&&e<=Math.max(r,s)&&t>=Math.min(a,o)&&t<=Math.max(a,o)}_nameInputKeydown(e){e.key==="Enter"&&this._confirmSelection(),e.key==="Escape"&&this._cancelSelection()}_confirmSelection(){const e=this._selectionName?.trim();if(!e){this._nameError="Enter a name";return}if(!/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(e)){this._nameError="Use letters, numbers, - and _ (no spaces; not starting with a number)";return}if(k(this.areas).includes(e)){this._nameError=`"${e}" is already used`;return}if(!this._selStart||!this._selEnd)return;const{r:t,c:r}=this._selStart,{r:a,c:s}=this._selEnd,o={r1:Math.min(t,a),c1:Math.min(r,s),r2:Math.max(t,a)+1,c2:Math.max(r,s)+1},n=ne(this.areas,o,e);if(!n.ok){this._nameError=n.error??"Cannot create the area here";return}this._selStart=null,this._selEnd=null,this._showNameInput=false,this._nameError="",this._selectedArea=e,this._emitGridState(this.columns,this.rows,n.grid2d)}_cancelSelection(){this._nameError="",this._selStart=null,this._selEnd=null,this._showNameInput=false,this._selectionName=""}_emitGridState(e,t,r,a){this.dispatchEvent(new CustomEvent("grid-state-changed",{detail:{columns:e??this.columns,rows:t??this.rows,areas:r??this.areas,gap:a??this.gap},bubbles:false}))}_emitAreaCards(e){this.dispatchEvent(new CustomEvent("area-cards-changed",{detail:{cards:e},bubbles:false}))}};m(x,"LCARdSGridEditOverlay"),S(x,"properties",{hass:{attribute:false},columns:{attribute:false},rows:{attribute:false},areas:{attribute:false},gap:{attribute:false},measureColumns:{attribute:false},measureRows:{attribute:false},measureOffset:{attribute:false},cardConfigs:{attribute:false},getCardElements:{attribute:false},layout:{attribute:false},hideCardMode:{attribute:false},hideSettings:{attribute:false},_selectedArea:{state:true},_highlightedArea:{state:true},_pulsedArea:{state:true},_renaming:{state:true},_trackPopover:{state:true},_selStart:{state:true},_selEnd:{state:true},_selectionName:{state:true},_showNameInput:{state:true},_nameError:{state:true},_showSettings:{state:true},_reorderPreview:{state:true},_areaSettings:{state:true},_areaDragPreview:{state:true},_areaTint:{state:true}}),S(x,"styles",[X,W,Z,de,K`
        :host {
            display: block;
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 100;
            font-family: var(--ha-font-family-body);
        }

        /* ─── Ghost grid (measurement only) ──────────────────────────────── */
        /* Padded (inline style) by the real grid's content offset, so ghost
           cells line up with the real #grid-root cells. */
        #ghost-grid {
            position: absolute;
            inset: 0;
            display: grid;
            opacity: 0;
            pointer-events: none;
            box-sizing: border-box;
        }
        .gc { min-width: 0; min-height: 0; }

        .edit-bar { z-index: ${f.bar}; }

        .t-tint {
            display: flex;
            align-items: center;
            gap: var(--ha-space-1);
            color: var(--secondary-text-color);
            --mdc-icon-size: 18px;
        }
        .t-tint input[type=range] {
            width: 90px;
            accent-color: var(--primary-color);
            cursor: pointer;
        }

        /* ─── Column / row headers (live in the reserved gutter) ──────────── */
        .col-header,
        .row-header {
            position: absolute;
            display: flex;
            align-items: center;
            justify-content: center;
            box-sizing: border-box;
            overflow: hidden;
            pointer-events: auto;
            cursor: grab;
            user-select: none;
            touch-action: none;
            background: var(--secondary-background-color);
            border: var(--ha-border-width-sm) solid var(--divider-color);
            border-radius: var(--ha-border-radius-sm);
            color: var(--secondary-text-color);
            z-index: ${f.header};
            transition: background var(--ha-animation-duration-fast, 150ms), color var(--ha-animation-duration-fast, 150ms), border-color var(--ha-animation-duration-fast, 150ms);
        }
        .row-header { writing-mode: vertical-rl; }
        .col-header:hover, .row-header:hover,
        .col-header.open, .row-header.open {
            background: color-mix(in srgb, var(--primary-color) 18%, var(--secondary-background-color));
            border-color: var(--primary-color);
            color: var(--primary-text-color);
        }
        .col-header.dragging, .row-header.dragging { opacity: 0.5; cursor: grabbing; }
        .col-header.drop-target, .row-header.drop-target {
            background: color-mix(in srgb, var(--primary-color) 35%, var(--secondary-background-color));
            border-color: var(--primary-color);
        }
        .track-label {
            font-size: var(--ha-font-size-s);
            font-weight: var(--ha-font-weight-medium, 500);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            padding: 0 var(--ha-space-1);
            max-width: 100%;
        }

        /* ─── Resize handles ──────────────────────────────────────────────── */
        /* One segment per row (column boundaries) or column (row boundaries),
           plus one in the header gutter. Segments inside an area that spans the
           boundary are hidden, so the middle of a spanning area stays the area. */
        .rh-seg {
            position: absolute;
            display: none;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
            touch-action: none;
            z-index: ${f.handle};
        }
        .rh-seg.col { cursor: col-resize; }
        .rh-seg.row { cursor: row-resize; }
        .rh-seg.disabled { cursor: not-allowed; }
        .rh-seg::after {
            content: '';
            position: absolute;
            background: var(--primary-color);
            border-radius: var(--ha-border-radius-pill);
            opacity: 0;
            transition: opacity var(--ha-animation-duration-fast, 150ms);
        }
        .rh-seg.col::after { top: 4px; bottom: 4px; left: 50%; width: 3px; transform: translateX(-50%); }
        .rh-seg.row::after { left: 4px; right: 4px; top: 50%; height: 3px; transform: translateY(-50%); }
        .rh-seg:not(.disabled):hover::after,
        .rh-seg.active::after { opacity: 1; }
        .rh-seg.gutter { z-index: ${f.gutterHandle}; }
        /* ─── Area overlays ───────────────────────────────────────────────── */
        /* Outline areas: a coloured outline and a light tint (--area-color, set
           per area), so the real cards stay readable while laying out. */
        .area-overlay {
            position: absolute;
            pointer-events: auto;
            box-sizing: border-box;
            border: var(--ha-border-width-md) solid color-mix(in srgb, var(--area-color) 75%, transparent);
            border-radius: var(--ha-border-radius-md);
            background: color-mix(in srgb, var(--area-color) var(--area-tint, 60%), transparent);
            cursor: pointer;
            z-index: ${f.area};
            transition: background var(--ha-animation-duration-fast, 150ms);
        }
        .area-overlay:hover { background: color-mix(in srgb, var(--area-color) min(100%, calc(var(--area-tint, 60%) + 10%)), transparent); }
        .area-overlay.selected {
            border-color: var(--primary-color);
            box-shadow: inset 0 0 0 var(--ha-border-width-sm) var(--primary-color);
            background: color-mix(in srgb, var(--area-color) min(100%, calc(var(--area-tint, 60%) + 10%)), transparent);
        }
        .area-overlay.dragging { opacity: 0.4; }
        /* Pointed at from a list outside the grid (the entrance's Area order) */
        /* The others dim so the one pointed at stands out whatever its colours */
        :host([spotlight]) .area-overlay:not(.highlighted):not(.pulsed) {
            /* the card background (HA-LCARS's --primary-background-color does not resolve here) */
            background: color-mix(in srgb, var(--card-background-color, var(--secondary-background-color)) 80%, transparent);
            border-color: transparent;
        }
        .area-overlay.highlighted,
        .area-overlay.pulsed {
            border: var(--ha-border-width-lg) solid var(--primary-text-color);
            box-shadow: 0 0 0 var(--ha-border-width-md) var(--primary-color), inset 0 0 0 var(--ha-border-width-md) var(--primary-color);
            background: transparent;
        }
        .area-overlay.card-spot { display: block; pointer-events: none; }
        .area-overlay.pulsed { animation: area-pulse 0.8s ease-in-out 3; }
        @keyframes area-pulse {
            0%, 100% { background: transparent; }
            50% { background: color-mix(in srgb, var(--primary-text-color) 30%, transparent); }
        }
        @media (prefers-reduced-motion: reduce) {
            .area-overlay.pulsed { animation: none; }
        }
        .area-label {
            position: absolute;
            top: 50%;
            left: var(--ha-space-2);
            right: var(--ha-space-2);
            transform: translateY(-50%);
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 2px;
            pointer-events: none;
            text-align: center;
        }
        /* Area chips: the name (with the area's colour bar) and its card(s), on
           an HA card surface so they read over any card behind them. */
        .area-name, .area-cards {
            max-width: 100%;
            box-sizing: border-box;
            padding: var(--ha-space-1) var(--ha-space-3);
            border-radius: var(--ha-border-radius-md);
            background: var(--card-background-color, var(--primary-background-color));
            border: var(--ha-border-width-sm) solid var(--divider-color);
            box-shadow: var(--ha-box-shadow-s);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: 1.3;
        }
        .area-name {
            pointer-events: auto;
            cursor: move;
            touch-action: none;
            border-left: 4px solid var(--area-color);
            font-size: var(--ha-font-size-l, 16px);
            font-weight: var(--ha-font-weight-bold, 700);
            color: var(--primary-text-color);
        }
        .area-cards {
            font-size: var(--ha-font-size-m, 14px);
            color: var(--secondary-text-color);
        }
        .area-label { gap: var(--ha-space-1); }
        /* The ⋮ area menu (HA's card edit-mode pattern). Always shown at reduced
           opacity so it can be found (and tapped on touch screens). */
        /* ha-dropdown is display: contents, so the trigger button is what gets
           positioned (as in hui-card-edit-mode). */
        .area-menu ha-icon-button {
            position: absolute;
            top: var(--ha-space-1);
            right: var(--ha-space-1);
            z-index: 1;
            --ha-icon-button-size: 32px;
            --mdc-icon-size: 20px;
            border-radius: var(--ha-border-radius-circle);
            background: var(--secondary-background-color);
            color: var(--primary-text-color);
            opacity: 0.75;
            transition: opacity var(--ha-animation-duration-fast, 150ms);
        }
        .area-overlay:hover .area-menu ha-icon-button,
        .area-overlay.selected .area-menu ha-icon-button,
        .area-menu ha-icon-button:focus-visible { opacity: 1; }
        .menu-sep {
            height: var(--ha-border-width-sm);
            margin: var(--ha-space-1) 0;
            background: var(--divider-color);
        }
        .area-rename {
            position: absolute;
            top: var(--ha-space-1);
            right: var(--ha-space-1);
            left: var(--ha-space-1);
            z-index: 1;
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 2px;
        }
        .area-rename input {
            flex: 1;
            min-width: 0;
            max-width: 200px;
            font: inherit;
            font-size: var(--ha-font-size-m);
            padding: var(--ha-space-1) var(--ha-space-2);
            border: var(--ha-border-width-sm) solid var(--primary-color);
            border-radius: var(--ha-border-radius-sm);
            background: var(--card-background-color, var(--primary-background-color));
            color: var(--primary-text-color);
            outline: none;
        }
        .area-rename ha-icon-button {
            --ha-icon-button-size: 32px;
            border-radius: var(--ha-border-radius-circle);
            background: var(--secondary-background-color);
            color: var(--primary-text-color);
        }

        /* ─── Empty cells (click: create area; drag: rubber-band) ─────────── */
        .cell-target {
            position: absolute;
            pointer-events: auto;
            cursor: crosshair;
            box-sizing: border-box;
            touch-action: none;
            z-index: ${f.cell};
        }
        .cell-add-btn {
            position: absolute;
            inset: 0;
            opacity: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: var(--ha-space-1);
            border-radius: var(--ha-border-radius-md);
            border: var(--ha-border-width-md) dashed var(--primary-color);
            background: color-mix(in srgb, var(--primary-color) 8%, transparent);
            color: var(--primary-text-color);
            font: inherit;
            font-size: var(--ha-font-size-s);
            font-weight: var(--ha-font-weight-medium, 500);
            cursor: crosshair;
            pointer-events: none;
            transition: opacity var(--ha-animation-duration-fast, 150ms);
            --mdc-icon-size: 22px;
        }
        .cell-target:hover .cell-add-btn,
        .cell-add-btn:focus-visible { opacity: 1; }
        .cell-target.in-sel .cell-add-btn {
            opacity: 1;
            background: color-mix(in srgb, var(--primary-color) 20%, transparent);
        }

        /* ─── Rubber-band selection rect ──────────────────────────────────── */
        .sel-rect {
            position: absolute;
            pointer-events: none;
            z-index: ${f.selection};
            border: var(--ha-border-width-md) dashed var(--primary-color);
            border-radius: var(--ha-border-radius-md);
            background: color-mix(in srgb, var(--primary-color) 15%, transparent);
        }

        /* ─── Floating panels ─────────────────────────────────────────────── */
        .edit-panel { z-index: ${f.panel}; }
        .edit-dock { z-index: ${f.panel}; }
        .name-popup { width: 240px; }
        .edit-dock ha-input, .name-popup ha-input { display: block; width: 100%; }
        .settings-hint {
            font-size: var(--ha-font-size-s);
            color: var(--secondary-text-color);
        }
        .tp-presets {
            display: flex;
            flex-wrap: wrap;
            gap: var(--ha-space-1);
        }
        .tp-preset {
            padding: 2px var(--ha-space-2);
            border-radius: var(--ha-border-radius-pill);
            font: inherit;
            font-size: var(--ha-font-size-s);
            cursor: pointer;
            background: var(--secondary-background-color);
            color: var(--primary-text-color);
            border: var(--ha-border-width-sm) solid var(--divider-color);
        }
        .tp-preset:hover { border-color: var(--primary-color); }
        .tp-preset.current {
            background: color-mix(in srgb, var(--primary-color) 20%, var(--secondary-background-color));
            border-color: var(--primary-color);
        }

        /* Area move / resize: grips on the selected area's edges, and a preview
           of the target cells while dragging (red when it would overlap). */
        .area-grip {
            position: absolute;
            display: none;
            box-sizing: border-box;
            pointer-events: auto;
            touch-action: none;
            z-index: ${f.areaGrip};
            background: var(--primary-color);
            border: var(--ha-border-width-md) solid var(--card-background-color, var(--primary-background-color));
            border-radius: var(--ha-border-radius-pill);
            box-shadow: var(--ha-box-shadow-s);
        }
        .area-grip.n, .area-grip.s { cursor: ns-resize; }
        .area-grip.e, .area-grip.w { cursor: ew-resize; }
        .area-preview {
            position: absolute;
            pointer-events: none;
            box-sizing: border-box;
            z-index: ${f.selection};
            border: var(--ha-border-width-md) dashed var(--primary-color);
            border-radius: var(--ha-border-radius-md);
            background: color-mix(in srgb, var(--primary-color) 18%, transparent);
        }
        .area-preview.blocked {
            border-color: var(--error-color);
            background: color-mix(in srgb, var(--error-color) 18%, transparent);
        }

        /* Per-area settings in the dock */
        .area-body { display: flex; flex-direction: column; gap: var(--ha-space-2); }
        /* Each setting is its own row with a faint rule, so complex controls
           (e.g. the color picker's buttons + input) read as one unit. */
        .ap-field {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 0;
            border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
        }
        .ap-field:last-child { border-bottom: none; padding-bottom: 2px; }
        .ap-field > label {
            font-size: var(--ha-font-size-m);
            color: var(--primary-text-color);
            width: 92px;
            flex-shrink: 0;
        }
        .ap-field lcards-color-picker,
        .ap-field ha-input,
        .ap-field ha-selector { flex: 1; min-width: 0; }

        /* ─── Reorder drag chip (follows the cursor) ──────────────────────── */
        .drag-chip {
            position: absolute;
            display: none;
            z-index: ${f.chip};
            pointer-events: none;
            padding: var(--ha-space-1) var(--ha-space-2);
            border-radius: var(--ha-border-radius-pill);
            font-size: var(--ha-font-size-s);
            font-weight: var(--ha-font-weight-bold, 700);
            background: var(--primary-color);
            color: var(--text-primary-color);
            box-shadow: var(--ha-box-shadow-m);
            white-space: nowrap;
        }
    `]);let T=x;customElements.get("lcards-grid-edit-overlay")||customElements.define("lcards-grid-edit-overlay",T);export{T as LCARdSGridEditOverlay};
//# sourceMappingURL=lcards-grid-edit-overlay-B7eSukiF.js.map
