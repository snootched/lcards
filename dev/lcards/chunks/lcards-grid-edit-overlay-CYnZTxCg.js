var K=Object.defineProperty;var le=(u,e,t)=>e in u?K(u,e,{enumerable:true,configurable:true,writable:true,value:t}):u[e]=t;var v=(u,e)=>K(u,"name",{value:e,configurable:true});var P=(u,e,t)=>le(u,typeof e!="symbol"?e+"":e,t);import{b2 as ce,b3 as de,i as ie,g as W,A as b,b as f,aY as D,b4 as I,b5 as he,aO as ue,b6 as pe,b7 as ge,b8 as fe,b9 as me,ba as _,bb as ve,bc as be,bd as _e,be as Z,bf as N,bg as L,bh as q,bi as V,bj as ye,t as J,bk as we,bl as $e,l as H,bm as xe,bn as Q,bo as ke,bp as Ae,bq as Ee,br as Se,a_ as Ce}from"./lcards-main-I94FrSAC.js";import{w as De}from"./lcards-color-picker-GgYTjtih.js";import"./lcards-form-section-Pm0F4eiv.js";const Pe=v(u=>`#${u}`,"cardKey"),ee=v(u=>{const e=/^\s*(\d+)/.exec(String(u??""));return e?Number(e[1])-1:null},"startLine");function Te(u,e){return`${String(u?.type??"card").replace(/^custom:(lcards-)?/,"")} ${e+1}`}v(Te,"cardLabel");function ze({grid:u,areaSettings:e,cards:t=[],entrance:r=null,rects:s=null}){const o=new Map;(u??[]).forEach((h,m)=>h.forEach((y,k)=>{if(!y||y===".")return;const $=o.get(y);$?Object.assign($,{r1:Math.min($.r1,m),c1:Math.min($.c1,k),r2:Math.max($.r2,m+1),c2:Math.max($.c2,k+1)}):o.set(y,{r1:m,c1:k,r2:m+1,c2:k+1})}));const n=1e9,i=[];for(const[h,m]of o){const y=e?.[h]?.entrance;i.push({key:h,rect:s?.get(h)??{x:m.c1*100,y:m.r1*100,width:(m.c2-m.c1)*100,height:(m.r2-m.r1)*100},order:Number.isFinite(y?.order)?y.order:null,skip:y?.skip===true,item:{key:h,kind:"area",name:h,index:null,label:h,order:null,skip:false}})}t.forEach((h,m)=>{const y=h?.view_layout??{};if(y["grid-area"])return;const k=y.entrance,$=ee(y["grid-column"]),X=ee(y["grid-row"]),O=Pe(m);i.push({key:O,rect:s?.get(O)??($!=null||X!=null?{x:($??0)*100,y:(X??0)*100,width:100,height:100}:{x:n+m,y:n,width:1,height:1}),order:Number.isFinite(k?.order)?k.order:null,skip:k?.skip===true,item:{key:O,kind:"card",name:null,index:m,label:Te(h,m),order:null,skip:false}})});const c=r?.order==="random"?"reading":r?.order??ce.order,l=i.filter(h=>h.rect.x<n).map(h=>h.rect),d=l.length?{x:Math.min(...l.map(h=>h.x)),y:Math.min(...l.map(h=>h.y)),width:Math.max(...l.map(h=>h.x+h.width))-Math.min(...l.map(h=>h.x)),height:Math.max(...l.map(h=>h.y+h.height))-Math.min(...l.map(h=>h.y))}:void 0,g=de(i,{order:c,from:r?.from??null},d?{container:d}:{}),p=new Map(i.map(h=>[h.key,h]));return[...g,...i.filter(h=>h.skip).map(h=>h.key)].map(h=>{const m=p.get(h);return{...m.item,order:m.order,skip:m.skip}})}v(ze,"entranceList");function te({areaSettings:u,cards:e=[]},t){let r=u,s=e;return t?t.forEach((a,o)=>{a.startsWith("#")?s=F(s,Number(a.slice(1)),{order:o+1}):r=j(r,a,{order:o+1})}):(Object.keys(u??{}).forEach(a=>{r=j(r,a,{order:void 0})}),e.forEach((a,o)=>{a?.view_layout?.entrance?.order!=null&&(s=F(s,o,{order:void 0}))})),{areaSettings:r,cards:s}}v(te,"withEntranceOrder");function j(u,e,t){const r={...u??{}},s={...r[e]??{}},a=oe(s.entrance,t);return a?s.entrance=a:delete s.entrance,Object.keys(s).length?r[e]=s:delete r[e],Object.keys(r).length?r:void 0}v(j,"withAreaEntrance");function F(u,e,t){const r=u[e];if(!r)return u;const s={...r.view_layout??{}},a=oe(s.entrance,t);a?s.entrance=a:delete s.entrance;const o={...r};Object.keys(s).length?o.view_layout=s:delete o.view_layout;const n=[...u];return n[e]=o,n}v(F,"withCardEntrance");function oe(u,e){const t={...u??{},...e};for(const r of Object.keys(t))t[r]===void 0&&delete t[r];return Object.keys(t).length?t:null}v(oe,"patchEntrance");const T=class T2 extends ie{constructor(){super(),this.grid=[],this.areaSettings=void 0,this.entrance=null,this.cards=[],this.rects=null,this._dragFrom=null,this._dragOver=null}_highlight(e,t=false){this.dispatchEvent(new CustomEvent("area-highlight",{detail:{key:e,pulse:t}}))}disconnectedCallback(){super.disconnectedCallback(),this._highlight(null)}_emit(e){this.dispatchEvent(new CustomEvent("entrance-order-changed",{detail:e}))}get _config(){return{areaSettings:this.areaSettings,cards:this.cards??[]}}_reorder(e,t,r){if(t===r||r<0||r>=e.length)return;const s=[...e],[a]=s.splice(t,1);s.splice(r,0,a),this._emit(te(this._config,s))}_setSkip(e,t){const r={skip:t||void 0,order:void 0};this._emit(e.kind==="card"?{areaSettings:this.areaSettings,cards:F(this.cards??[],e.index,r)}:{areaSettings:j(this.areaSettings,e.name,r),cards:this.cards??[]})}render(){const e=ze({grid:this.grid??[],areaSettings:this.areaSettings,cards:this.cards??[],entrance:this.entrance,rects:this.rects});if(!e.length)return b;const t=e.filter(a=>!a.skip).map(a=>a.key),r=e.some(a=>a.order!=null),s=this.entrance?.order==="random";return f`
            <div class="title"><ha-icon icon="mdi:sort"></ha-icon>Entrance order</div>
            <div class="rows">
            ${e.map((a,o)=>{const n=a.skip?-1:o,i=!a.skip&&t.length>1;return f`
                    <div class="row ${a.kind} ${a.skip?"skipped":""} ${this._dragFrom===n?"dragging":""} ${this._dragOver===n&&this._dragFrom!==n?"drag-over":""}"
                        data-key=${a.key}
                        @pointerenter=${c=>{c.pointerType==="mouse"&&this._highlight(a.key)}}
                        @pointerleave=${c=>{c.pointerType==="mouse"&&this._highlight(null)}}
                        @dragover=${c=>{this._dragFrom===null||a.skip||(c.preventDefault(),c.dataTransfer&&(c.dataTransfer.dropEffect="move"),this._dragOver=n)}}
                        @drop=${c=>{if(this._dragFrom===null||a.skip)return;c.preventDefault();const l=this._dragFrom;this._dragFrom=null,this._dragOver=null,this._reorder(t,l,n)}}>
                        <span class="drag-handle ${i?"":"off"}" title="Drag to reorder"
                            draggable=${i?"true":"false"}
                            @dragstart=${c=>{this._dragFrom=n,c.dataTransfer&&(c.dataTransfer.effectAllowed="move",c.dataTransfer.setData("text/plain",a.label))}}
                            @dragend=${()=>{this._dragFrom=null,this._dragOver=null}}
                        ><ha-icon icon="mdi:drag"></ha-icon></span>
                        <span class="pos">${a.skip?"-":o+1}</span>
                        ${a.kind==="card"?f`<ha-icon class="kind" icon="mdi:card-outline" title="A card outside an area"></ha-icon>`:b}
                        <span class="name" role="button" tabindex="0" title=${a.kind==="card"?"Show this card on the grid":"Show this area on the grid"}
                            @click=${()=>this._highlight(a.key,true)}
                            @keydown=${c=>{c.key!=="Enter"&&c.key!==" "||(c.preventDefault(),this._highlight(a.key,true))}}>${a.label}</span>
                        <ha-icon-button .label=${"Move up"} ?disabled=${!i||n===0}
                            @click=${()=>this._reorder(t,n,n-1)}>
                            <ha-icon icon="mdi:arrow-up"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button .label=${"Move down"} ?disabled=${!i||n===t.length-1}
                            @click=${()=>this._reorder(t,n,n+1)}>
                            <ha-icon icon="mdi:arrow-down"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button .label=${a.skip?"Play an entrance":"No entrance (always there)"}
                            @click=${()=>this._setSkip(a,!a.skip)}>
                            <ha-icon icon=${a.skip?"mdi:eye-off-outline":"mdi:eye-outline"}></ha-icon>
                        </ha-icon-button>
                    </div>`})}
            </div>
            <div class="footer">
                <span class="hint">${s&&!r?"Random order: drag to fix one instead.":"Drag into the order they come on."}</span>
                ${r?f`
                    <ha-button appearance="plain" size="s" @click=${()=>this._emit(te(this._config,null))}>
                        <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                        Automatic order
                    </ha-button>`:b}
            </div>
        `}};v(T,"LCARdSEntranceAreaOrder"),P(T,"properties",{grid:{attribute:false},areaSettings:{attribute:false},entrance:{attribute:false},cards:{attribute:false},rects:{attribute:false},_dragFrom:{state:true},_dragOver:{state:true}}),P(T,"styles",W`
        :host { display: block; }
        .title {
            display: flex;
            align-items: center;
            gap: var(--ha-space-2);
            margin: var(--ha-space-2) 0 var(--ha-space-1);
            font-weight: var(--ha-font-weight-medium);
        }
        .title ha-icon { --mdc-icon-size: 18px; color: var(--secondary-text-color); }
        .rows {
            border: var(--ha-border-width-sm) solid var(--divider-color);
            border-radius: var(--ha-border-radius-md);
        }
        .row {
            display: flex;
            align-items: center;
            gap: var(--ha-space-1);
            padding: 2px var(--ha-space-1) 2px 0;
        }
        .row + .row { border-top: var(--ha-border-width-sm) solid var(--divider-color); }
        .row.dragging { opacity: 0.5; }
        .row.drag-over {
            outline: var(--ha-border-width-md) dashed var(--primary-color);
            outline-offset: -2px;
        }
        .row.skipped .name { color: var(--secondary-text-color); text-decoration: line-through; }
        .pos {
            min-width: 1.4em;
            text-align: end;
            color: var(--secondary-text-color);
            font-variant-numeric: tabular-nums;
        }
        .name {
            flex: 1;
            min-width: 0;
            overflow-wrap: anywhere;
            line-height: 1.25;
            cursor: pointer;
            border-radius: var(--ha-border-radius-sm);
        }
        .name:hover { color: var(--primary-color); }
        .name:focus-visible { outline: var(--ha-border-width-md) solid var(--primary-color); outline-offset: 2px; }
        .drag-handle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex: none;
            width: 24px;
            align-self: stretch;
            cursor: grab;
            color: var(--secondary-text-color);
        }
        .drag-handle:active { cursor: grabbing; }
        .drag-handle.off { visibility: hidden; }
        .kind { flex: none; --mdc-icon-size: 16px; color: var(--secondary-text-color); }
        ha-icon-button { flex: none; --ha-icon-button-size: 28px; --mdc-icon-size: 18px; color: var(--secondary-text-color); }
        .footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: var(--ha-space-1) var(--ha-space-2);
            margin-top: var(--ha-space-1);
        }
        .hint { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        .footer ha-button { flex: none; white-space: nowrap; margin-inline-start: auto; }
    `);let U=T;customElements.get("lcards-entrance-area-order")||customElements.define("lcards-entrance-area-order",U);const Re=W`
    .entrance-fields {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
    }
    .entrance-fields ha-switch { padding: var(--ha-space-1) 0; }
    /* the effect with a Play button beside it, to watch a change without scrolling */
    .entrance-effect {
        display: flex;
        align-items: center;
        gap: var(--ha-space-1);
    }
    .entrance-effect ha-selector { flex: 1; min-width: 0; }
    .entrance-effect ha-icon-button { flex: none; color: var(--primary-color); }
    .entrance-fields .entrance-play {
        display: flex;
        justify-content: flex-end;
        padding-top: var(--ha-space-1);
    }
`,x=v((u,e,t,r)=>({number:{mode:"box",min:u,max:e,step:t,...r?{unit_of_measurement:r}:{}}}),"num"),S={key:"duration",label:"Duration",selector:x(0,5e3,10,"ms"),helper:"How long each cell takes to come on"},G={key:"ease",label:"Easing",selector:{select:{mode:"dropdown",options:he}}},B={key:"seed",label:"Pattern",selector:x(0,99999,1),helper:"Any number repeats the same pattern every time; empty for a new one each time"},Me={fade:[S,G],slide:[S,G,{key:"from",label:"From",selector:{select:{mode:"dropdown",options:[{value:"bottom",label:"Below"},{value:"top",label:"Above"},{value:"left",label:"The left"},{value:"right",label:"The right"}]}}},{key:"distance",label:"Distance",selector:x(0,1e3,1,"px"),helper:"How far it slides in from"}],scale:[S,G,{key:"from",label:"Start size",selector:x(0,1,.01),helper:"1 is full size: 0.9 grows from 90%"}],flicker:[S,{key:"min_opacity",label:"Dimmest",selector:x(0,1,.05),helper:"The dimmest flash, 0 to 1"},B],"power-fluctuation":[S,{key:"steps",label:"Surges",selector:x(2,100,1),helper:"How many uneven stretches it powers up in"},{key:"randomness",label:"Unevenness",selector:x(0,4,.1),helper:"0 is a steady rise; higher is more uneven"},B],glitch:[S,{key:"intensity",label:"Intensity",selector:x(0,100,1,"px"),helper:"How far it jumps about"},{key:"frequency",label:"Jumps",selector:x(1,50,1),helper:"How many jumps while it comes on"},B],crt:[S,{key:"line_width",label:"Dot size",selector:x(.001,1,.005),helper:"The first dot, as a share of the width"},{key:"glare",label:"Glare",selector:x(1,10,.5),helper:"How bright the line flares (1 is none)"}]};function Oe(u,e,t){const r=I[e.preset]?e.preset:"fade",s=Me[r]??[];if(!s.length)return b;const a=e.params&&typeof e.params=="object"?e.params:{},o=ue[I[r].preset]?.properties??{},n={...Object.fromEntries(Object.entries(o).map(([l,d])=>[l,d?.default])),...I[r].params},i=v((l,d)=>{const g={...a};d===""||d==null||d===n[l]?delete g[l]:g[l]=d,t({params:Object.keys(g).length?g:void 0})},"setParam"),c=s.some(l=>a[l.key]!==void 0);return f`
        <lcards-form-section header="Effect options" icon="mdi:tune-variant" ?expanded=${false} ?outlined=${true} ?nested=${true}
            description="Timing and the effect's own settings">
            <div class="entrance-fields">
                ${s.map(l=>f`
                    <ha-selector
                    .required=${false}
                        .hass=${u}
                        .label=${l.label}
                        .helper=${l.helper??""}
                        .selector=${l.selector}
                        .value=${a[l.key]??n[l.key]??""}
                        @value-changed=${d=>i(l.key,d.detail.value)}
                    ></ha-selector>`)}
                ${c?f`
                    <div class="entrance-play">
                        <ha-button appearance="plain" size="s" @click=${()=>t({params:void 0})}>
                            <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                            Reset to the defaults
                        </ha-button>
                    </div>`:b}
            </div>
        </lcards-form-section>`}v(Oe,"renderEffectOptions");const R=v(u=>({select:{mode:"dropdown",options:u.map(([e,t])=>({value:e,label:t}))}}),"select");function Ie({layout:u,hass:e,areas:t,cards:r=[],rects:s=null,onChange:a,onOrderChange:o,onAreaHighlight:n,onPlay:i,headerLevel:c}){const l=u?.entrance??null,d=!!l&&l.enabled!==false,g=v(p=>{const h={...l??{},...p};for(const m of Object.keys(h))h[m]===void 0&&delete h[m];a(h)},"set");return f`
        <lcards-form-section header="Entrance" icon="mdi:television-play" ?expanded=${d} ?outlined=${true}
            headerLevel=${c??b}
            description="The cells come on one after another when the layout is shown">
            <div class="entrance-fields">
            <ha-switch
                .checked=${d}
                @change=${p=>p.target.checked?g({enabled:void 0}):l?g({enabled:false}):null}
            >Play an entrance</ha-switch>
            ${d?f`
                <div class="entrance-effect">
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"Effect"}
                    .selector=${R([["fade","Fade (default)"],["slide","Slide"],["scale","Grow"],["flicker","Flicker"],["power-fluctuation","Power surge"],["glitch","Glitch"],["crt","CRT power on"]])}
                    .value=${l.preset??"fade"}
                    @value-changed=${p=>{const h=!p.detail.value||p.detail.value==="fade"?void 0:p.detail.value;h!==l.preset&&g({preset:h,params:void 0})}}
                ></ha-selector>
                <ha-icon-button class="entrance-play-quick" .label=${"Play the entrance"} title="Play the entrance" @click=${i}>
                    <ha-icon icon="mdi:play"></ha-icon>
                </ha-icon-button>
                </div>
                ${Oe(e,l,g)}
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"Order"}
                    .helper=${"Areas and cards with their own order come first"}
                    .selector=${R([["reading","Reading order (default)"],["columns","Columns"],["outward","Outward from the centre"],["random","Random"]])}
                    .value=${l.order??"reading"}
                    @value-changed=${p=>g({order:!p.detail.value||p.detail.value==="reading"?void 0:p.detail.value})}
                ></ha-selector>
                ${l.order==="outward"?f`
                    <ha-selector
                    .required=${false}
                        .hass=${e}
                        .label=${"From area"}
                        .selector=${R([["","(The centre)"],...D(t).map(p=>[p,p])])}
                        .value=${l.from??""}
                        @value-changed=${p=>g({from:p.detail.value||void 0})}
                    ></ha-selector>`:b}
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"Step"}
                    .helper=${"Time between one cell and the next"}
                    .selector=${{number:{mode:"box",min:0,max:2e3,step:10,unit_of_measurement:"ms"}}}
                    .value=${l.step??60}
                    @value-changed=${p=>g({step:p.detail.value===60||p.detail.value==null||p.detail.value===""?void 0:p.detail.value})}
                ></ha-selector>
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"When"}
                    .selector=${R([["always","Every time it is shown (default)"],["first","Once per page load"]])}
                    .value=${l.when??"always"}
                    @value-changed=${p=>g({when:!p.detail.value||p.detail.value==="always"?void 0:p.detail.value})}
                ></ha-selector>
                ${D(t).length||r.some(p=>!p?.view_layout?.["grid-area"])?f`
                    <lcards-entrance-area-order
                        .cards=${r}
                        .rects=${s}
                        .grid=${t}
                        .areaSettings=${u?.areas}
                        .entrance=${l}
                        @entrance-order-changed=${p=>o(p.detail)}
                        @area-highlight=${p=>n?.(p.detail.key,!!p.detail.pulse)}
                    ></lcards-entrance-area-order>`:b}
                <div class="entrance-play">
                    <ha-button appearance="plain" @click=${i}>
                        <ha-icon slot="start" icon="mdi:play"></ha-icon>
                        Play
                    </ha-button>
                </div>
            `:b}
            </div>
        </lcards-form-section>
    `}v(Ie,"renderEntranceSettings");const Ne=[{value:"stretch",label:"Stretch (default)"},{value:"start",label:"Top"},{value:"center",label:"Center"},{value:"end",label:"Bottom"}],Le=[{value:"stretch",label:"Stretch (default)"},{value:"start",label:"Left"},{value:"center",label:"Center"},{value:"end",label:"Right"}],re=[{value:"visible",label:"Visible: bleeds beyond cell"},{value:"clip",label:"Clip: hard clip, no scroll"},{value:"hidden",label:"Hidden: clip + block context"},{value:"auto",label:"Scroll when needed (auto)"},{value:"scroll",label:"Always scroll"}],qe=[{value:"none",label:"None"},{value:"solid",label:"Solid"},{value:"dashed",label:"Dashed"},{value:"dotted",label:"Dotted"}],He=[{value:"cover",label:"Cover (fill & crop)"},{value:"contain",label:"Contain (fit whole)"},{value:"100% 100%",label:"Stretch"},{value:"auto",label:"Auto (natural size)"}],Ge=[{value:"center",label:"Center"},{value:"top",label:"Top"},{value:"bottom",label:"Bottom"},{value:"left",label:"Left"},{value:"right",label:"Right"}],Be=[{value:"no-repeat",label:"No repeat"},{value:"repeat",label:"Repeat"},{value:"repeat-x",label:"Repeat X"},{value:"repeat-y",label:"Repeat Y"}],ae=[{bg:"var(--lcars-ui-primary)",text:"var(--lcars-ui-primary)"},{bg:"var(--lcars-ui-quaternary)",text:"var(--lcars-ui-quaternary)"},{bg:"var(--lcars-ui-secondary)",text:"var(--lcars-ui-secondary)"},{bg:"var(--lcars-blue)",text:"var(--lcars-blue)"},{bg:"var(--lcards-green)",text:"var(--lcards-green)"},{bg:"var(--lcars-ui-tertiary)",text:"var(--lcars-ui-tertiary)"}];function je(u){let e=0;for(let t=0;t<u.length;t++)e=e*31+u.charCodeAt(t)|0;return ae[Math.abs(e)%ae.length]}v(je,"areaColor");const se=60,Y="lcards-layout-area-tint";let ne=(()=>{try{const u=Number(localStorage.getItem(Y));return localStorage.getItem(Y)!=null&&Number.isFinite(u)?Math.max(0,Math.min(100,u)):se}catch{return se}})();function Fe(u){ne=u;try{localStorage.setItem(Y,String(u))}catch{}}v(Fe,"setStickyAreaTint");const A=Se,E=3,C=10,w={cell:10,area:20,handle:30,header:40,gutterHandle:45,areaGrip:48,selection:50,bar:60,panel:70,chip:80},z=class z2 extends ie{constructor(){super(),this.hass=void 0,this.columns=["1fr","1fr","1fr"],this.rows=["1fr","1fr","1fr"],this.areas=Array(3).fill(null).map(()=>Array(3).fill(".")),this.gap="5px",this.cardConfigs=[],this.getCardElements=null,this.layout={},this.measureColumns=void 0,this.measureRows=void 0,this.measureOffset=void 0,this.hideCardMode=false,this.hideSettings=false,this._selectedArea=null,this._renaming=null,this._trackPopover=null,this._showSettings=false,this._selStart=null,this._selEnd=null,this._selectionName="",this._showNameInput=false,this._nameError="",this._reorderPreview=null,this._areaSettings=null,this._dockWasOpen=false,this._areaTint=ne,this._areaDrag=null,this._areaDragPreview=null,this._cells=[],this._overlayRect=null,this._measureScheduled=false,this._resizeDrag=null,this._reorderDrag=null,this._selDrag=false,this._selMoved=false,this._boundPointerMove=this._onAnyPointerMove.bind(this),this._boundPointerUp=this._onAnyPointerUp.bind(this),this._boundPointerCancel=this._onAnyPointerCancel.bind(this),this._boundKeydown=this._onDocKeydown.bind(this)}_qh(e){return this.renderRoot?this.renderRoot.querySelector(e):null}connectedCallback(){super.connectedCallback(),this.addEventListener("pointermove",this._boundPointerMove),this.addEventListener("pointerup",this._boundPointerUp),this.addEventListener("pointercancel",this._boundPointerCancel),document.addEventListener("keydown",this._boundKeydown,true),this._resizeObserver=new ResizeObserver(()=>this._scheduleMeasure()),this._resizeObserver.observe(this)}disconnectedCallback(){super.disconnectedCallback(),this.removeEventListener("pointermove",this._boundPointerMove),this.removeEventListener("pointerup",this._boundPointerUp),this.removeEventListener("pointercancel",this._boundPointerCancel),document.removeEventListener("keydown",this._boundKeydown,true),this._resizeObserver?.disconnect(),this._resizeObserver=null}_onDocKeydown(e){if(e.key!=="Escape")return;let t=true;this._renaming?this._renaming=null:this._trackPopover?this._trackPopover=null:this._showNameInput?this._cancelSelection():this._areaSettings?this._areaSettings=null:this._showSettings?this._showSettings=false:t=false,t&&(e.stopImmediatePropagation(),e.preventDefault())}_onAnyPointerMove(e){this._resizeDrag&&this._resizeMove(e),this._reorderDrag&&this._reorderMove(e),this._selDrag&&this._selMove(e),this._areaDrag&&this._areaDragMove(e)}_onAnyPointerUp(e){this._resizeDrag&&this._resizeUp(e),this._reorderDrag&&this._reorderUp(e),this._selDrag&&this._selUp(e),this._areaDrag&&this._areaDragEnd(e,true)}_onAnyPointerCancel(e){this._resizeDrag&&this._resizeUp(e),this._reorderDrag&&this._cancelReorder(),this._selDrag&&(this._selDrag=false,this._cancelSelection()),this._areaDrag&&this._areaDragEnd(e,false)}_cellAtPoint(e,t){const{x:r,y:s}=this._toLocal(e,t);for(let a=0;a<this._cells.length;a++)for(let o=0;o<(this._cells[a]?.length??0);o++){const n=this._cells[a][o];if(n&&r>=n.left&&r<=n.right&&s>=n.top&&s<=n.bottom)return{r:a,c:o}}return null}updated(){this.style.setProperty("--area-tint",`${this._areaTint}%`),this.toggleAttribute("spotlight",!!(this._highlightedArea||this._pulsedArea)),this._scheduleMeasure();const e=this._dockOpen;e!==this._dockWasOpen&&(this._dockWasOpen=e,this.dispatchEvent(new CustomEvent("dock-changed",{detail:{open:e},bubbles:false})))}refresh(){this._scheduleMeasure()}_scheduleMeasure(){this._measureScheduled||(this._measureScheduled=true,requestAnimationFrame(()=>{this._measureScheduled=false,this._measure()}))}_scale(){const e=this.getBoundingClientRect();return{r:e,sx:this.offsetWidth&&e.width/this.offsetWidth||1,sy:this.offsetHeight&&e.height/this.offsetHeight||1}}_toLocal(e,t){const{r,sx:s,sy:a}=this._scale();return{x:(e-r.left)/s,y:(t-r.top)/a}}_measure(){const e=this._qh("#ghost-grid");if(!e)return;const{r:t,sx:r,sy:s}=this._scale();this._overlayRect={left:0,top:0,width:this.offsetWidth,height:this.offsetHeight};const a=[],o=this.rows.length,n=this.columns.length;for(let i=0;i<o;i++){a[i]=[];for(let c=0;c<n;c++){const l=e.querySelector(`.gc[data-r="${i}"][data-c="${c}"]`);if(l){const d=l.getBoundingClientRect();a[i][c]={left:(d.left-t.left)/r,top:(d.top-t.top)/s,right:(d.right-t.left)/r,bottom:(d.bottom-t.top)/s,width:d.width/r,height:d.height/s}}}}this._cells=a,this._positionElements()}_positionElements(){this._cells.length&&(this._positionColumnHeaders(),this._positionRowHeaders(),this._positionResizeHandles(),this._positionAreaOverlays(),this._positionCellTargets(),this._positionSelectionRect(),this._positionNamePopup(),this._positionAreaGrips(),this._positionAreaPreview())}render(){return f`
            ${this._renderGhostGrid()}
            ${this._renderColumnHeaders()}
            ${this._renderRowHeaders()}
            ${this._renderResizeHandles()}
            ${this._renderAreaOverlays()}
            ${this._renderCellTargets()}
            ${this._selStart&&this._selEnd?f`<div class="sel-rect" id="sel-rect"></div>`:b}
            ${this._showNameInput?this._renderNamePopup():b}
            ${this._renderAreaGrips()}
            ${this._renderCardSpot()}
            ${this._areaDragPreview?f`<div class="area-preview ${this._areaDragPreview.ok?"ok":"blocked"}" id="area-preview"></div>`:b}
            ${this._renderToolbar()}
            ${this._renderDock()}
            <div class="drag-chip" id="drag-chip"></div>
        `}_renderGhostGrid(){const e=this.measureColumns?.length?this.measureColumns:this.columns,t=this.measureRows?.length?this.measureRows:this.rows,r=this.measureOffset??me("grid"),s=[`padding: ${r.top}px 0 0 ${r.left}px`,`grid-template-columns: ${e.join(" ")}`,`grid-template-rows: ${t.join(" ")}`,`gap: ${this.gap}`].join("; "),a=[];for(let o=0;o<this.rows.length;o++)for(let n=0;n<this.columns.length;n++)a.push(f`<div class="gc" data-r="${o}" data-c="${n}"></div>`);return f`<div id="ghost-grid" style="${s}">${a}</div>`}_renderToolbar(){const e=this._selectedArea?`Area "${this._selectedArea}": drag its edges to resize, its name to move · ⋮ for more`:"Click or drag across empty cells to create an area · click a column or row header for its size";return f`
            <div class="edit-bar" id="toolbar" role="toolbar" aria-label="Layout editor">
                ${this.hideCardMode?b:f`
                    ${ve("grid",()=>this.dispatchEvent(new CustomEvent("switch-to-cards-mode",{bubbles:false})))}
                    <div class="edit-bar-sep"></div>
                `}
                <ha-button appearance="plain" size="s" @click=${()=>this._addTrack("col")}>
                    <ha-svg-icon slot="start" .path=${_.colAfter}></ha-svg-icon>
                    Column
                </ha-button>
                <ha-button appearance="plain" size="s" @click=${()=>this._addTrack("row")}>
                    <ha-svg-icon slot="start" .path=${_.rowAfter}></ha-svg-icon>
                    Row
                </ha-button>
                <div class="edit-bar-sep"></div>
                <label class="t-tint" title="Area tint: raise it when an area's colour is close to its cards">
                    <ha-svg-icon .path=${_.opacity}></ha-svg-icon>
                    <input type="range" min="0" max="100" step="5" aria-label="Area tint"
                        .value=${String(this._areaTint)}
                        @input=${t=>{this._areaTint=Number(t.target.value),Fe(this._areaTint)}}
                    >
                </label>
                ${this.hideSettings?b:f`
                    <div class="edit-bar-sep"></div>
                    <ha-icon-button
                        class=${this._showSettings?"active":""}
                        .path=${_.tune}
                        .label=${"Grid settings (gap, height, margins)"}
                        title="Grid settings (gap, height, margins)"
                        @click=${()=>this._openDock(this._showSettings?null:{settings:true})}
                    ></ha-icon-button>
                `}
                ${be(e)}
            </div>
        `}_openDock(e){this._showSettings=!!e?.settings&&!this.hideSettings,this._trackPopover=e?.track??null,this._areaSettings=e?.area??null,e?.area&&(this._selectedArea=e.area)}get _dockOpen(){return!!(this._areaSettings||this._trackPopover||this._showSettings&&!this.hideSettings)}_renderDock(){let e,t;if(this._areaSettings)e=`Area: ${this._areaSettings}`,t=this._renderAreaSettingsBody();else if(this._trackPopover){const{axis:r,index:s}=this._trackPopover;e=`${r==="col"?"Column":"Row"} ${s+1}`,t=this._renderTrackBody()}else if(this._showSettings&&!this.hideSettings)e="Grid settings",t=this._renderSettingsBody();else return b;return f`
            <aside class="edit-dock" id="dock" aria-label="${e}"
                @click=${r=>r.stopPropagation()}
                @keydown=${r=>{r.key!=="Escape"&&r.stopPropagation()}}>
                ${_e()}
                ${Z(e,()=>this._openDock(null))}
                <div class="edit-dock-body">${t}</div>
            </aside>
        `}_renderSettingsBody(){const e=this.layout??{};return f`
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
        `}highlightArea(e,{pulse:t=false}={}){if(!t){this._highlightedArea=e;return}clearTimeout(this._pulseTimer),this._pulsedArea=null,requestAnimationFrame(()=>{this._pulsedArea=e,this._pulseTimer=setTimeout(()=>{this._pulsedArea=null},2500)})}entranceRects(){const e=new Map;for(const r of D(this.areas)){const s=N(this.areas,r),a=s&&this._cells[s.r1]?.[s.c1],o=s&&this._cells[s.r2-1]?.[s.c2-1];a&&o&&e.set(r,{x:a.left,y:a.top,width:o.right-a.left,height:o.bottom-a.top})}const t=this.getCardElements?.()??[];return(this.cardConfigs??[]).forEach((r,s)=>{if(r?.view_layout?.["grid-area"])return;const a=this._cardRect(t[s]);a&&e.set(`#${s}`,a)}),e}_cardRect(e){if(!e?.isConnected)return null;const t=e.getBoundingClientRect();if(!t.width&&!t.height)return null;const r=this._toLocal(t.left,t.top),s=this._toLocal(t.right,t.bottom);return{x:r.x,y:r.y,width:s.x-r.x,height:s.y-r.y}}_renderCardSpot(){const e=this._pulsedArea??this._highlightedArea;if(!e?.startsWith("#"))return b;const t=this._cardRect(this.getCardElements?.()?.[Number(e.slice(1))]);return t?f`<div class="area-overlay card-spot ${this._pulsedArea===e?"pulsed":"highlighted"}"
            style="left:${t.x}px; top:${t.y}px; width:${t.width}px; height:${t.height}px;"></div>`:b}_renderEntranceSettings(e){return Ie({layout:e,hass:this.hass,areas:this.areas,cards:this.cardConfigs??[],rects:this._cells.length?this.entranceRects():null,onChange:v(t=>this._emitLayoutProp("entrance",t),"onChange"),onOrderChange:v(({areaSettings:t,cards:r})=>{const s={...this.layout??{}};t?s.areas=t:delete s.areas,this.dispatchEvent(new CustomEvent("entrance-order-changed",{detail:{layout:s,cards:r},bubbles:false}))},"onOrderChange"),onAreaHighlight:v((t,r)=>this.highlightArea(t,{pulse:r}),"onAreaHighlight"),onPlay:v(()=>this.dispatchEvent(new CustomEvent("play-entrance",{bubbles:false})),"onPlay")})}_renderTrackBody(){if(!this._trackPopover)return b;const{axis:e,index:t}=this._trackPopover,r=e==="col",s=r?this.columns[t]:this.rows[t],a=r?this.columns.length:this.rows.length,o=r?["1fr","2fr","3fr","auto","100px","200px","300px","50%","clamp(100px,12vw,200px)"]:["1fr","2fr","auto","60px","80px","120px","50%","clamp(40px,8vh,100px)"],n=L(q(s??""));return f`
            <div class="settings-hint">Size of this ${r?"column":"row"}${n?"":" (not resizable by dragging: set it here)"}.</div>
            <div class="tp-presets">
                ${o.map(i=>f`
                    <button class="tp-preset ${i===s?"current":""}"
                        @click=${()=>this._commitTrack(e,t,i)}
                    >${i}</button>
                `)}
            </div>
            <ha-input
                id="track-size"
                label="Custom size"
                .value=${s}
                placeholder="e.g. 1fr, 200px, 25%"
                @keydown=${i=>{i.key==="Enter"&&this._commitTrack(e,t,i.target.value)}}
                @change=${i=>this._commitTrack(e,t,i.target.value)}
            ></ha-input>
            <div class="edit-panel-actions">
                <ha-button appearance="plain" size="s" @click=${()=>this._insertTrackAt(e,t)}>
                    <ha-svg-icon slot="start" .path=${r?_.colBefore:_.rowBefore}></ha-svg-icon>
                    ${r?"Insert left":"Insert above"}
                </ha-button>
                <ha-button appearance="plain" size="s" @click=${()=>this._insertTrackAt(e,t+1)}>
                    <ha-svg-icon slot="start" .path=${r?_.colAfter:_.rowAfter}></ha-svg-icon>
                    ${r?"Insert right":"Insert below"}
                </ha-button>
                <ha-button appearance="plain" variant="danger" size="s" ?disabled=${a<=1}
                    @click=${()=>{this._openDock(null),this._deleteTrack(e,t)}}>
                    <ha-svg-icon slot="start" .path=${_.delete}></ha-svg-icon>
                    Delete
                </ha-button>
            </div>
        `}_openTrackPopover(e,t){this._openDock({track:{axis:e,index:t}})}_emitLayoutProp(e,t){const r={...this.layout??{}};t==null||t===""?delete r[e]:r[e]=t,this.dispatchEvent(new CustomEvent("layout-settings-changed",{detail:{layout:r},bubbles:false}))}_renderColumnHeaders(){return this.columns.map((e,t)=>this._renderTrackHeader("col",t,e))}_renderRowHeaders(){return this.rows.map((e,t)=>this._renderTrackHeader("row",t,e))}_renderTrackHeader(e,t,r){const s=this._reorderDrag?.axis===e&&this._reorderDrag?.fromIndex===t,a=this._reorderPreview?.axis===e&&this._reorderPreview?.to===t,o=this._trackPopover?.axis===e&&this._trackPopover?.index===t,n=`${e==="col"?"Column":"Row"} ${t+1}`;return f`
            <div
                class="${e}-header ${s?"dragging":""} ${a?"drop-target":""} ${o?"open":""}"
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
        `}_renderResizeHandles(){const e=[];for(const t of["col","row"]){const r=t==="col"?this.columns:this.rows,s=t==="col"?this.rows.length:this.columns.length;for(let a=0;a<r.length-1;a++){const o=L(q(r[a]))&&L(q(r[a+1])),n=o?l=>this._resizePointerDown(l,t,a):b,i=o?"Drag to resize":"Not resizable by dragging (clamp/minmax/auto track)",c=`rh-seg ${t} ${o?"":"disabled"}`;e.push(f`<div class="${c} gutter" id="rh-${t}-${a}-g" data-b="${t}-${a}" title=${i} @pointerdown=${n}></div>`);for(let l=0;l<s;l++)e.push(f`<div class="${c}" id="rh-${t}-${a}-${l}" data-b="${t}-${a}" title=${i} @pointerdown=${n}></div>`)}}return e}_insertTrackAt(e,t){const{grid2d:r,columns:s,rows:a}=V(this.areas,this.columns,this.rows,e,t,"1fr");this._emitGridState(s,a,r)}_renderAreaOverlays(){return D(this.areas).map(e=>{const t=this._selectedArea===e,r=this._renaming===e,{bg:s}=je(e),a=(this.cardConfigs??[]).filter(i=>i?.view_layout?.["grid-area"]===e).map(i=>String(i?.type??"card").replace("custom:","")),o=a.length>1?`${a.length} cards (stacked)`:a[0]??"empty",n=r?f`
                    <div class="area-rename" @click=${i=>i.stopPropagation()}>
                        <input
                            .value=${e}
                            placeholder="area-name"
                            aria-label="Area name"
                            @keydown=${i=>{i.stopPropagation(),i.key==="Enter"&&this._commitRenameFromBar(e,i.target.value),i.key==="Escape"&&(this._renaming=null)}}
                            @blur=${i=>{this._renaming===e&&this._commitRenameFromBar(e,i.target.value)}}
                        >
                        <ha-icon-button .path=${_.check} .label=${"Confirm rename"}
                            @pointerdown=${i=>i.preventDefault()}
                            @click=${i=>{const c=this._qh(`#ao-${e} .area-rename input`);c&&this._commitRenameFromBar(e,c.value)}}></ha-icon-button>
                        <ha-icon-button .path=${_.close} .label=${"Cancel rename"}
                            @pointerdown=${i=>i.preventDefault()}
                            @click=${()=>{this._renaming=null}}></ha-icon-button>
                    </div>`:f`
                    <ha-dropdown class="area-menu" placement="bottom-end"
                        @click=${i=>i.stopPropagation()}
                        @wa-select=${i=>this._onAreaMenuSelect(e,i.detail?.item?.value)}>
                        <ha-icon-button slot="trigger" .path=${_.dotsVertical} .label=${`Area ${e} options`}></ha-icon-button>
                        <ha-dropdown-item value="rename">
                            <ha-svg-icon slot="icon" .path=${_.rename}></ha-svg-icon>
                            Rename
                        </ha-dropdown-item>
                        <ha-dropdown-item value="add">
                            <ha-svg-icon slot="icon" .path=${_.plus}></ha-svg-icon>
                            ${a.length?"Add another card":"Add card"}
                        </ha-dropdown-item>
                        <ha-dropdown-item value="settings">
                            <ha-svg-icon slot="icon" .path=${_.tune}></ha-svg-icon>
                            Area settings
                        </ha-dropdown-item>
                        <div class="menu-sep" role="separator"></div>
                        <ha-dropdown-item value="delete" variant="danger">
                            <ha-svg-icon slot="icon" .path=${_.delete}></ha-svg-icon>
                            Delete area
                        </ha-dropdown-item>
                    </ha-dropdown>`;return f`
                <div
                    class="area-overlay ${t?"selected":""} ${r?"renaming":""} ${this._areaDrag?.name===e&&this._areaDrag.moved?"dragging":""} ${this._highlightedArea===e?"highlighted":""} ${this._pulsedArea===e?"pulsed":""}"
                    id="ao-${e}"
                    style="display:none; --area-color: ${s};"
                    @click=${i=>{i.stopPropagation(),!this._consumeReorderClick()&&this._selectArea(e)}}
                >
                    <div class="area-label">
                        <span class="area-name" title="Drag to move the area"
                            @pointerdown=${i=>this._areaDragStart(i,e,"move")}>${e}</span>
                        <span class="area-cards">${o}</span>
                    </div>
                    ${n}
                </div>
            `})}_onAreaMenuSelect(e,t){this._selectedArea=e,t==="rename"&&this._startBarRename(e),t==="add"&&this._addCardToArea(e),t==="settings"&&this._openAreaSettings(e),t==="delete"&&this._deleteArea(e)}_renderCellTargets(){const e=[];for(let t=0;t<this.rows.length;t++)for(let r=0;r<this.columns.length;r++){if(this.areas[t]?.[r]!==".")continue;const a=this._isCellInSel(t,r);e.push(f`
                    <div
                        class="cell-target ${a?"in-sel":""}"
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
                            <ha-svg-icon .path=${_.plus}></ha-svg-icon>
                            <span>Create area</span>
                        </button>
                    </div>
                `)}return e}_renderNamePopup(){return f`
            <div class="edit-panel name-popup" id="name-popup" style="display:none;">
                ${Z("Name this area",()=>this._cancelSelection())}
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
        `}_positionColumnHeaders(){const e=this._cells;if(!(!e.length||!e[0]?.length))for(let t=0;t<this.columns.length;t++){const r=this._qh(`#ch-${t}`),s=e[0]?.[t];!r||!s||(r.style.left=`${s.left+E}px`,r.style.width=`${Math.max(0,s.width-2*E)}px`,r.style.top=`${s.top-A+E}px`,r.style.height=`${A-2*E}px`)}}_positionRowHeaders(){const e=this._cells;if(e.length)for(let t=0;t<this.rows.length;t++){const r=this._qh(`#rh-${t}`),s=e[t]?.[0];!r||!s||(r.style.top=`${s.top+E}px`,r.style.height=`${Math.max(0,s.height-2*E)}px`,r.style.left=`${s.left-A+E}px`,r.style.width=`${A-2*E}px`)}}_positionResizeHandles(){const e=this._cells;if(!e.length)return;const t=v((s,a,o,n,i)=>{s&&(s.style.display="flex",s.style.left=`${a}px`,s.style.top=`${o}px`,s.style.width=`${n}px`,s.style.height=`${i}px`)},"place"),r=v((s,a)=>s!=null&&s!=="."&&s===a,"sameArea");for(let s=0;s<this.columns.length-1;s++){const a=e[0]?.[s],o=e[0]?.[s+1];if(!a||!o)continue;const n=(a.right+o.left)/2-C/2;t(this._qh(`#rh-col-${s}-g`),n,a.top-A,C,A);for(let i=0;i<this.rows.length;i++){const c=this._qh(`#rh-col-${s}-${i}`),l=e[i]?.[s];if(!c||!l)continue;if(r(this.areas[i]?.[s],this.areas[i]?.[s+1])){c.style.display="none";continue}const d=e[i+1]?.[s];t(c,n,l.top,C,(d?d.top:l.bottom)-l.top)}}for(let s=0;s<this.rows.length-1;s++){const a=e[s]?.[0],o=e[s+1]?.[0];if(!a||!o)continue;const n=(a.bottom+o.top)/2-C/2;t(this._qh(`#rh-row-${s}-g`),a.left-A,n,A,C);for(let i=0;i<this.columns.length;i++){const c=this._qh(`#rh-row-${s}-${i}`),l=e[s]?.[i];if(!c||!l)continue;if(r(this.areas[s]?.[i],this.areas[s+1]?.[i])){c.style.display="none";continue}const d=e[s]?.[i+1];t(c,l.left,n,(d?d.left:l.right)-l.left,C)}}}_positionAreaOverlays(){const e=this._cells;if(e.length)for(const t of D(this.areas)){const r=this._qh(`#ao-${t}`);if(!r)continue;const s=N(this.areas,t);if(!s)continue;const{r1:a,c1:o,r2:n,c2:i}=s,c=e[a]?.[o],l=e[n-1]?.[i-1];!c||!l||(r.style.display="block",r.style.left=`${c.left}px`,r.style.top=`${c.top}px`,r.style.width=`${l.right-c.left}px`,r.style.height=`${l.bottom-c.top}px`)}}_positionCellTargets(){const e=this._cells;if(e.length)for(let t=0;t<this.rows.length;t++)for(let r=0;r<this.columns.length;r++){if(this.areas[t]?.[r]!==".")continue;const s=this._qh(`#ct-${t}-${r}`);if(!s)continue;const a=e[t]?.[r];a&&(s.style.display="block",s.style.left=`${a.left}px`,s.style.top=`${a.top}px`,s.style.width=`${a.width}px`,s.style.height=`${a.height}px`)}}_positionSelectionRect(){if(!this._selStart||!this._selEnd)return;const e=this._cells;if(!e.length)return;const{r:t,c:r}=this._selStart,{r:s,c:a}=this._selEnd,o=Math.min(t,s),n=Math.max(t,s),i=Math.min(r,a),c=Math.max(r,a),l=e[o]?.[i],d=e[n]?.[c];if(!l||!d)return;const g=this._qh("#sel-rect");g&&(g.style.left=`${l.left}px`,g.style.top=`${l.top}px`,g.style.width=`${d.right-l.left}px`,g.style.height=`${d.bottom-l.top}px`)}_positionNamePopup(){if(!this._showNameInput||!this._selStart||!this._selEnd)return;const e=this._cells;if(!e.length)return;const{r:t,c:r}=this._selStart,{r:s,c:a}=this._selEnd,o=Math.min(t,s),n=Math.max(t,s),i=Math.min(r,a),c=Math.max(r,a),l=e[o]?.[i],d=e[n]?.[c];if(!l||!d)return;const g=this._qh("#name-popup");if(!g)return;g.style.display="block";const p=l.left+(d.right-l.left)/2,h=l.top+(d.bottom-l.top)/2,m=g.offsetWidth,y=g.offsetHeight,k=this._overlayRect?.width??800,$=this._overlayRect?.height??600;g.style.left=`${Math.max(4,Math.min(p-m/2,k-m-4))}px`,g.style.top=`${Math.max(ye+4,Math.min(h-y/2,$-y-4))}px`,g.dataset.focused||(g.dataset.focused="1",requestAnimationFrame(()=>g.querySelector("ha-input")?.focus()))}_commitTrack(e,t,r){const s=r?.trim();if(!s)return;const a=e==="col"?[...this.columns]:[...this.rows];a[t]=s,this._emitGridState(e==="col"?a:this.columns,e==="row"?a:this.rows)}_addTrack(e){const{grid2d:t,columns:r,rows:s}=V(this.areas,this.columns,this.rows,e,e==="col"?this.columns.length:this.rows.length,"1fr");this._emitGridState(r,s,t)}async _deleteTrack(e,t){if(e==="col"&&this.columns.length<=1||e==="row"&&this.rows.length<=1)return;const r=e==="col"?`column ${t+1}`:`row ${t+1}`;if(!await J({title:`Delete ${r}?`,message:`Removing this ${e==="col"?"column":"row"} will resize the grid and delete any areas (and the cards inside them) that fit only within it.`}))return;const{grid2d:a,columns:o,rows:n}=we(this.areas,this.columns,this.rows,e,t);this._emitGridState(o,n,a)}_headerPointerDown(e,t,r){e.button===0&&(e.stopPropagation(),e.currentTarget.setPointerCapture(e.pointerId),this._reorderDrag={axis:t,fromIndex:r,currentIndex:r},this._reorderStart={x:e.clientX,y:e.clientY},this._reorderMoved=false,this._updateDragChip(e.clientX,e.clientY))}_consumeReorderClick(){return this._suppressClick?(this._suppressClick=false,true):false}_updateDragChip(e,t){const r=this._qh("#drag-chip");if(!r||!this._reorderDrag)return;const{axis:s,fromIndex:a,currentIndex:o}=this._reorderDrag,n=s==="col"?"Col":"Row";r.textContent=o!==a?`${n} ${a+1} → ${o+1}`:`${n} ${a+1}`;const{x:i,y:c}=this._toLocal(e,t);r.style.left=`${i+14}px`,r.style.top=`${c+14}px`,r.style.display="block"}_hideDragChip(){const e=this._qh("#drag-chip");e&&(e.style.display="none")}_reorderMove(e){if(!this._reorderDrag)return;const{axis:t,fromIndex:r}=this._reorderDrag,s=this._cells;if(!s.length)return;if(!this._reorderMoved&&this._reorderStart){const l=e.clientX-this._reorderStart.x,d=e.clientY-this._reorderStart.y;l*l+d*d>16&&(this._reorderMoved=true)}const a=this._toLocal(e.clientX,e.clientY),o=t==="col"?a.x:a.y,n=t==="col"?this.columns.length:this.rows.length;let i=this._reorderDrag.currentIndex,c=1/0;for(let l=0;l<n;l++){const d=t==="col"?s[0]?.[l]:s[l]?.[0];if(!d)continue;const g=t==="col"?(d.left+d.right)/2:(d.top+d.bottom)/2,p=Math.abs(o-g);p<c&&(c=p,i=l)}i!==this._reorderDrag.currentIndex&&(this._reorderDrag={...this._reorderDrag,currentIndex:i},this._reorderPreview={axis:t,from:r,to:i},this.requestUpdate()),this._updateDragChip(e.clientX,e.clientY)}_cancelReorder(){this._reorderDrag=null,this._reorderPreview=null,this._reorderMoved=false,this._hideDragChip(),this.requestUpdate()}_reorderUp(e){if(!this._reorderDrag)return;const{axis:t,fromIndex:r,currentIndex:s}=this._reorderDrag;if(this._reorderDrag=null,this._reorderPreview=null,this._hideDragChip(),this._reorderMoved&&(this._suppressClick=true,setTimeout(()=>{this._suppressClick=false},0)),this._reorderMoved=false,r===s){this.requestUpdate();return}const a=t==="col"?this.columns:this.rows,o=$e(this.areas,a,t,r,s);if(!o.safe){H.warn(`[GridEditOverlay] Reorder blocked by: ${o.blockedBy}`),this.requestUpdate();return}this._emitGridState(t==="col"?o.tracks:this.columns,t==="row"?o.tracks:this.rows,o.grid2d)}_setBoundaryActive(e,t,r){this.renderRoot?.querySelectorAll(`[data-b="${e}-${t}"]`).forEach(s=>s.classList.toggle("active",r))}_resizePointerDown(e,t,r){if(e.button!==0)return;e.stopPropagation(),e.currentTarget.setPointerCapture(e.pointerId),this._setBoundaryActive(t,r,true);const s=this._qh("#ghost-grid"),a=t==="col"?s?.clientWidth??800:s?.clientHeight??600;this._resizeDrag={axis:t,index:r,startPos:t==="col"?e.clientX:e.clientY,scale:t==="col"?this._scale().sx:this._scale().sy,origTracks:t==="col"?[...this.columns]:[...this.rows],containerPx:a}}_resizeMove(e){if(!this._resizeDrag)return;const{axis:t,index:r,startPos:s,origTracks:a,containerPx:o,scale:n}=this._resizeDrag,i=((t==="col"?e.clientX:e.clientY)-s)/(n||1),c=xe(a,r,i,o,this.gap);this._resizeDrag._pendingTracks=c;const l=this._qh("#ghost-grid");if(l){const d=t==="col"?"gridTemplateColumns":"gridTemplateRows";l.style[d]=c.join(" ")}this.dispatchEvent(new CustomEvent("grid-preview-changed",{detail:{columns:t==="col"?c:this.columns,rows:t==="row"?c:this.rows,gap:this.gap},bubbles:false})),this._scheduleMeasure()}_resizeUp(e){if(!this._resizeDrag)return;const{axis:t,index:r,_pendingTracks:s}=this._resizeDrag;if(this._resizeDrag=null,this._setBoundaryActive(t,r,false),!s)return;const a=this._qh("#ghost-grid");a&&(a.style.gridTemplateColumns="",a.style.gridTemplateRows=""),this._emitGridState(t==="col"?s:this.columns,t==="row"?s:this.rows)}_selectArea(e){this._selectedArea=e===this._selectedArea?null:e,this._renaming=null,this._areaSettings&&this._selectedArea&&(this._areaSettings=this._selectedArea)}_renderAreaGrips(){if(!this._selectedArea||this._renaming===this._selectedArea)return b;const e=this._selectedArea,t={n:"top",s:"bottom",e:"right",w:"left"};return["n","s","e","w"].map(r=>f`
            <div class="area-grip ${r}" id="ag-${r}" title="Drag to move the ${t[r]} edge"
                @pointerdown=${s=>this._areaDragStart(s,e,r)}></div>
        `)}_positionAreaGrips(){const e=this._selectedArea,t=e?this._qh(`#ao-${e}`):null;if(!e||!t)return;const r=parseFloat(t.style.left),s=parseFloat(t.style.top),a=parseFloat(t.style.width),o=parseFloat(t.style.height);if(![r,s,a,o].every(Number.isFinite))return;const n=Math.min(32,Math.max(16,Math.min(a,o)/3)),i=8,c={n:[r+a/2-n/2,s-i/2,n,i],s:[r+a/2-n/2,s+o-i/2,n,i],w:[r-i/2,s+o/2-n/2,i,n],e:[r+a-i/2,s+o/2-n/2,i,n]};for(const[l,[d,g,p,h]]of Object.entries(c)){const m=this._qh(`#ag-${l}`);m&&Object.assign(m.style,{display:"block",left:`${d}px`,top:`${g}px`,width:`${p}px`,height:`${h}px`})}}_positionAreaPreview(){const e=this._areaDragPreview,t=this._qh("#area-preview");if(!e||!t)return;const r=this._cells[e.bounds.r1]?.[e.bounds.c1],s=this._cells[e.bounds.r2-1]?.[e.bounds.c2-1];!r||!s||Object.assign(t.style,{left:`${r.left}px`,top:`${r.top}px`,width:`${s.right-r.left}px`,height:`${s.bottom-r.top}px`})}_areaDragStart(e,t,r){if(e.button!==0||this._renaming===t)return;const s=N(this.areas,t);s&&(e.stopPropagation(),e.currentTarget.setPointerCapture?.(e.pointerId),this._areaDrag={name:t,mode:r,orig:s,anchor:r==="move"?this._cellAtPoint(e.clientX,e.clientY):null,target:null,ok:false,moved:false})}_areaDragMove(e){const t=this._areaDrag;if(!t)return;const r=this._cellAtPoint(e.clientX,e.clientY);if(!r)return;const{r1:s,c1:a,r2:o,c2:n}=t.orig;let i={r1:s,c1:a,r2:o,c2:n};if(t.mode==="move"){if(!t.anchor){t.anchor=r;return}const l=this.rows.length,d=this.columns.length,g=Math.max(-s,Math.min(l-o,r.r-t.anchor.r)),p=Math.max(-a,Math.min(d-n,r.c-t.anchor.c));i={r1:s+g,c1:a+p,r2:o+g,c2:n+p}}else t.mode==="n"?i.r1=Math.min(r.r,o-1):t.mode==="s"?i.r2=Math.max(r.r+1,s+1):t.mode==="w"?i.c1=Math.min(r.c,n-1):t.mode==="e"&&(i.c2=Math.max(r.c+1,a+1));const c=i.r1===s&&i.c1===a&&i.r2===o&&i.c2===n;c||(t.moved=true),t.moved&&(t.target=i,t.ok=!c&&Q(this.areas,t.name,i).ok,this._areaDragPreview={bounds:i,ok:t.ok||c},this.updateComplete.then(()=>this._positionAreaPreview()))}_areaDragEnd(e,t){const r=this._areaDrag;if(this._areaDrag=null,this._areaDragPreview=null,!r||(r.moved&&(this._suppressClick=true,setTimeout(()=>{this._suppressClick=false},0)),!t||!r.moved||!r.ok||!r.target))return;const s=Q(this.areas,r.name,r.target);s.ok&&(this._selectedArea=r.name,this._emitGridState(this.columns,this.rows,s.grid2d))}_startBarRename(e){this._renaming=e,this.updateComplete.then(()=>{this._qh(`#ao-${e} .aab-rename-input`)?.select()})}_commitRenameFromBar(e,t){this._renaming=null;const r=t?.trim();r&&r!==e&&this._commitRename(e,r)}_commitRename(e,t){const r=t?.trim();if(!r||r===e)return;if(!/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(r)){H.warn(`[GridEditOverlay] Invalid area name: ${r}`);return}const s=ke(this.areas,e,r),a=(this.cardConfigs??[]).map(o=>o?.view_layout?.["grid-area"]===e?{...o,view_layout:{...o.view_layout,"grid-area":r}}:o);this._selectedArea=r,this._areaSettings===e&&(this._areaSettings=r),this.dispatchEvent(new CustomEvent("area-renamed",{detail:{from:e,to:r},bubbles:false})),this._emitGridState(this.columns,this.rows,s),this._emitAreaCards(a)}async _deleteArea(e){if(!await J({title:`Delete area "${e}"?`,message:"This will remove the area and all cards placed inside it.",confirmText:"Delete"}))return;const r=Ae(this.areas,e),s=(this.cardConfigs??[]).filter(a=>a?.view_layout?.["grid-area"]!==e);this._selectedArea=null,this._areaSettings===e&&(this._areaSettings=null),this._emitGridState(this.columns,this.rows,r),this._emitAreaCards(s)}_openAreaSettings(e){this._openDock({area:e})}_updateAreaSettings(e,t){this.dispatchEvent(new CustomEvent("area-settings-changed",{detail:{name:e,patch:t},bubbles:false}))}_renderAreaSettingsBody(){const e=this._areaSettings;if(!e)return b;const t=this.layout?.areas?.[e]??{},r=v((a,o)=>this._updateAreaSettings(e,{[a]:o}),"set"),s=v(a=>this._updateAreaSettings(e,a),"setMany");return f`
                <div class="area-body">
                    <lcards-form-section header="Surface" icon="mdi:palette-outline" ?expanded=${true} ?outlined=${true}>
                        <div class="ap-field">
                            <label>Background</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${t.background??""}
                                ?showPreview=${true}
                                ?showBuilder=${true}
                                @value-changed=${a=>r("background",a.detail.value||void 0)}
                            ></lcards-color-picker>
                        </div>
                        <div class="ap-field">
                            <label>Image</label>
                            <ha-input
                                .value=${t["background-image"]??""}
                                placeholder="url(...) or linear-gradient(...)"
                                @change=${a=>r("background-image",a.target.value||void 0)}
                            ></ha-input>
                        </div>
                        ${t["background-image"]?f`
                            <div class="ap-field">
                                <label>Fit</label>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{select:{mode:"dropdown",options:He}}}
                                    .value=${t["background-size"]??"cover"}
                                    @value-changed=${a=>r("background-size",a.detail.value==="cover"?void 0:a.detail.value)}
                                ></ha-selector>
                            </div>
                            <div class="ap-field">
                                <label>Position</label>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{select:{mode:"dropdown",options:Ge}}}
                                    .value=${t["background-position"]??"center"}
                                    @value-changed=${a=>r("background-position",a.detail.value==="center"?void 0:a.detail.value)}
                                ></ha-selector>
                            </div>
                            <div class="ap-field">
                                <label>Repeat</label>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{select:{mode:"dropdown",options:Be}}}
                                    .value=${t["background-repeat"]??"no-repeat"}
                                    @value-changed=${a=>r("background-repeat",a.detail.value==="no-repeat"?void 0:a.detail.value)}
                                ></ha-selector>
                            </div>
                        `:b}
                        <div class="ap-field">
                            <label>Border style</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:qe}}}
                                .value=${t["border-style"]??"none"}
                                @value-changed=${a=>r("border-style",a.detail.value==="none"?void 0:a.detail.value)}
                            ></ha-selector>
                        </div>
                        ${De(Ce,a=>t[a])?f`
                        <div class="ap-field">
                            <label>Border width</label>
                            <ha-input
                                .value=${t["border-width"]??""}
                                placeholder="2px"
                                @change=${a=>r("border-width",a.target.value||void 0)}
                            ></ha-input>
                        </div>
                        <div class="ap-field">
                            <label>Border color</label>
                            <lcards-color-picker
                                .hass=${this.hass}
                                .value=${t["border-color"]??""}
                                ?showPreview=${true}
                                ?showBuilder=${true}
                                @value-changed=${a=>r("border-color",a.detail.value||void 0)}
                            ></lcards-color-picker>
                        </div>
                        `:b}
                        <div class="ap-field">
                            <label>Radius</label>
                            <ha-input
                                .value=${t["border-radius"]??""}
                                placeholder="0"
                                title="Corner radius (e.g. 12px, var(--ha-border-radius-lg))"
                                @change=${a=>r("border-radius",a.target.value||void 0)}
                            ></ha-input>
                        </div>
                    </lcards-form-section>

                    <lcards-form-section header="Placement" icon="mdi:move-resize" ?expanded=${false} ?outlined=${true}>
                        <div class="ap-field">
                            <label>Align ↕</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:Ne}}}
                                .value=${t["align-self"]??t["place-self"]??"stretch"}
                                @value-changed=${a=>{const o=a.detail.value,n=t["justify-self"]??t["place-self"]??"stretch";s({"place-self":void 0,"align-self":o==="stretch"?void 0:o,"justify-self":n==="stretch"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Align ↔</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:Le}}}
                                .value=${t["justify-self"]??t["place-self"]??"stretch"}
                                @value-changed=${a=>{const o=t["align-self"]??t["place-self"]??"stretch",n=a.detail.value;s({"place-self":void 0,"align-self":o==="stretch"?void 0:o,"justify-self":n==="stretch"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Inset</label>
                            <ha-input
                                .value=${t.margin??""}
                                placeholder=${this.layout?.card_margin??"none"}
                                title="Space around the card within the area (margin)"
                                @change=${a=>r("margin",a.target.value||void 0)}
                            ></ha-input>
                        </div>
                        <div class="ap-field">
                            <label>Overflow X</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:re}}}
                                .value=${t["overflow-x"]??t.overflow??"visible"}
                                @value-changed=${a=>{const o=a.detail.value,n=t["overflow-y"]??t.overflow??"visible";s({overflow:void 0,"overflow-x":o==="visible"?void 0:o,"overflow-y":n==="visible"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Overflow Y</label>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",options:re}}}
                                .value=${t["overflow-y"]??t.overflow??"visible"}
                                @value-changed=${a=>{const o=t["overflow-x"]??t.overflow??"visible",n=a.detail.value;s({overflow:void 0,"overflow-x":o==="visible"?void 0:o,"overflow-y":n==="visible"?void 0:n})}}
                            ></ha-selector>
                        </div>
                        <div class="ap-field">
                            <label>Layer (z)</label>
                            <ha-input
                                type="number"
                                .value=${t["z-index"]??""}
                                placeholder="0"
                                title="Stacking order of this area's backing surface"
                                @change=${a=>r("z-index",a.target.value===""?void 0:Number(a.target.value))}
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
                                @change=${a=>r("entrance",this._cellEntrance(t.entrance,{order:a.target.value===""?void 0:Number(a.target.value)}))}
                            ></ha-input>
                        </div>
                        <ha-switch
                            .checked=${t.entrance?.skip===true}
                            @change=${a=>r("entrance",this._cellEntrance(t.entrance,{skip:a.target.checked||void 0}))}
                        >No entrance (always there)</ha-switch>
                    </lcards-form-section>

                    <lcards-form-section header="Rules" icon="mdi:script-text-outline" ?expanded=${false} ?outlined=${true}
                        description="Name this area so a rule can animate it, surface and cards together">
                        <ha-input
                            label="ID"
                            .value=${t.id??""}
                            hint="A rule animation with overlay: this id plays on the whole area (letters, digits, _ and -)"
                            @change=${a=>{const o=String(a.target.value??"").trim();r("id",/^[a-zA-Z0-9_-]+$/.test(o)?o:void 0)}}
                        ></ha-input>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Tags"}
                            .helper=${"A rule animation with tag: one of these plays on every area and card with it"}
                            .selector=${{select:{multiple:true,custom_value:true,options:[]}}}
                            .value=${Array.isArray(t.tags)?t.tags:[]}
                            @value-changed=${a=>{const o=(a.detail.value??[]).filter(n=>/^[a-zA-Z0-9_-]+$/.test(n));r("tags",o.length?o:void 0)}}
                        ></ha-selector>
                    </lcards-form-section>
                </div>
        `}_cellEntrance(e,t){const r={...e??{},...t};for(const s of Object.keys(r))(r[s]===void 0||Number.isNaN(r[s]))&&delete r[s];return Object.keys(r).length?r:void 0}_addCardToArea(e){const t=(this.cardConfigs??[]).filter(r=>r?.view_layout?.["grid-area"]===e);t.length>0&&H.info(`[GridEditOverlay] Area "${e}" already has ${t.length} card(s). Use vertical-stack to group multiple cards.`),this.dispatchEvent(new CustomEvent("add-card-to-area",{detail:{areaName:e},bubbles:true,composed:true}))}_cellPointerDown(e,t,r){this._showNameInput||e.button!==0||(e.stopPropagation(),e.currentTarget.setPointerCapture?.(e.pointerId),this._selStart={r:t,c:r},this._selEnd={r:t,c:r},this._selDrag=true,this._selMoved=false,this._selectedArea=null)}_selMove(e){if(!this._selDrag||!this._selStart||!this._selEnd)return;const t=this._cellAtPoint(e.clientX,e.clientY);if(t&&this.areas[t.r]?.[t.c]==="."&&(t.r!==this._selEnd.r||t.c!==this._selEnd.c)){this._selEnd=t,this._selMoved=this._selMoved||t.r!==this._selStart.r||t.c!==this._selStart.c,this._positionSelectionRect();for(let r=0;r<this.rows.length;r++)for(let s=0;s<this.columns.length;s++){const a=this._qh(`#ct-${r}-${s}`);a&&a.classList.toggle("in-sel",this._isCellInSel(r,s))}}}_selUp(e){if(!this._selDrag)return;this._selDrag=false;const t=this._cellAtPoint(e.clientX,e.clientY);this._selStart&&this._selEnd&&(this._selMoved||t)?(this._showNameInput=true,this._selectionName=""):(this._selStart=null,this._selEnd=null),this.requestUpdate()}_createSingleCellArea(e,t){this._selStart={r:e,c:t},this._selEnd={r:e,c:t},this._showNameInput=true,this._selectionName="",this.requestUpdate()}_isCellInSel(e,t){if(!this._selStart||!this._selEnd)return false;const{r,c:s}=this._selStart,{r:a,c:o}=this._selEnd;return e>=Math.min(r,a)&&e<=Math.max(r,a)&&t>=Math.min(s,o)&&t<=Math.max(s,o)}_nameInputKeydown(e){e.key==="Enter"&&this._confirmSelection(),e.key==="Escape"&&this._cancelSelection()}_confirmSelection(){const e=this._selectionName?.trim();if(!e){this._nameError="Enter a name";return}if(!/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(e)){this._nameError="Use letters, numbers, - and _ (no spaces; not starting with a number)";return}if(D(this.areas).includes(e)){this._nameError=`"${e}" is already used`;return}if(!this._selStart||!this._selEnd)return;const{r:t,c:r}=this._selStart,{r:s,c:a}=this._selEnd,o={r1:Math.min(t,s),c1:Math.min(r,a),r2:Math.max(t,s)+1,c2:Math.max(r,a)+1},n=Ee(this.areas,o,e);if(!n.ok){this._nameError=n.error??"Cannot create the area here";return}this._selStart=null,this._selEnd=null,this._showNameInput=false,this._nameError="",this._selectedArea=e,this._emitGridState(this.columns,this.rows,n.grid2d)}_cancelSelection(){this._nameError="",this._selStart=null,this._selEnd=null,this._showNameInput=false,this._selectionName=""}_emitGridState(e,t,r,s){this.dispatchEvent(new CustomEvent("grid-state-changed",{detail:{columns:e??this.columns,rows:t??this.rows,areas:r??this.areas,gap:s??this.gap},bubbles:false}))}_emitAreaCards(e){this.dispatchEvent(new CustomEvent("area-cards-changed",{detail:{cards:e},bubbles:false}))}};v(z,"LCARdSGridEditOverlay"),P(z,"properties",{hass:{attribute:false},columns:{attribute:false},rows:{attribute:false},areas:{attribute:false},gap:{attribute:false},measureColumns:{attribute:false},measureRows:{attribute:false},measureOffset:{attribute:false},cardConfigs:{attribute:false},getCardElements:{attribute:false},layout:{attribute:false},hideCardMode:{attribute:false},hideSettings:{attribute:false},_selectedArea:{state:true},_highlightedArea:{state:true},_pulsedArea:{state:true},_renaming:{state:true},_trackPopover:{state:true},_selStart:{state:true},_selEnd:{state:true},_selectionName:{state:true},_showNameInput:{state:true},_nameError:{state:true},_showSettings:{state:true},_reorderPreview:{state:true},_areaSettings:{state:true},_areaDragPreview:{state:true},_areaTint:{state:true}}),P(z,"styles",[pe,ge,fe,Re,W`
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

        .edit-bar { z-index: ${w.bar}; }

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
            z-index: ${w.header};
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
            z-index: ${w.handle};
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
        .rh-seg.gutter { z-index: ${w.gutterHandle}; }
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
            z-index: ${w.area};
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
            z-index: ${w.cell};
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
            z-index: ${w.selection};
            border: var(--ha-border-width-md) dashed var(--primary-color);
            border-radius: var(--ha-border-radius-md);
            background: color-mix(in srgb, var(--primary-color) 15%, transparent);
        }

        /* ─── Floating panels ─────────────────────────────────────────────── */
        .edit-panel { z-index: ${w.panel}; }
        .edit-dock { z-index: ${w.panel}; }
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
            z-index: ${w.areaGrip};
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
            z-index: ${w.selection};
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
            z-index: ${w.chip};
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
    `]);let M=z;customElements.get("lcards-grid-edit-overlay")||customElements.define("lcards-grid-edit-overlay",M);const Ke=Object.freeze(Object.defineProperty({__proto__:null,LCARdSGridEditOverlay:M},Symbol.toStringTag,{value:"Module"}));export{Re as e,Ke as l,Ie as r};
//# sourceMappingURL=lcards-grid-edit-overlay-CYnZTxCg.js.map
