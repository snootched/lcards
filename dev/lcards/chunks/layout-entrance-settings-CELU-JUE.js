var D=Object.defineProperty;var H=(s,e,a)=>e in s?D(s,e,{enumerable:true,configurable:true,writable:true,value:a}):s[e]=a;var f=(s,e)=>D(s,"name",{value:e,configurable:true});var T=(s,e,a)=>H(s,typeof e!="symbol"?e+"":e,a);import{bw as I,bx as G,i as U,g as q,A as w,b as v,b4 as A,by as O,bz as K,aS as W}from"./lcards-main-DwGTr9sB.js";const B=f(s=>`#${s}`,"cardKey"),P=f(s=>{const e=/^\s*(\d+)/.exec(String(s??""));return e?Number(e[1])-1:null},"startLine");function J(s,e){return`${String(s?.type??"card").replace(/^custom:(lcards-)?/,"")} ${e+1}`}f(J,"cardLabel");function Q({grid:s,areaSettings:e,cards:a=[],entrance:n=null,rects:l=null}){const u=new Map;(s??[]).forEach((r,h)=>r.forEach((b,k)=>{if(!b||b===".")return;const $=u.get(b);$?Object.assign($,{r1:Math.min($.r1,h),c1:Math.min($.c1,k),r2:Math.max($.r2,h+1),c2:Math.max($.c2,k+1)}):u.set(b,{r1:h,c1:k,r2:h+1,c2:k+1})}));const c=1e9,p=[];for(const[r,h]of u){const b=e?.[r]?.entrance;p.push({key:r,rect:l?.get(r)??{x:h.c1*100,y:h.r1*100,width:(h.c2-h.c1)*100,height:(h.r2-h.r1)*100},order:Number.isFinite(b?.order)?b.order:null,skip:b?.skip===true,item:{key:r,kind:"area",name:r,index:null,label:r,order:null,skip:false}})}a.forEach((r,h)=>{const b=r?.view_layout??{};if(b["grid-area"])return;const k=b.entrance,$=P(b["grid-column"]),C=P(b["grid-row"]),S=B(h);p.push({key:S,rect:l?.get(S)??($!=null||C!=null?{x:($??0)*100,y:(C??0)*100,width:100,height:100}:{x:c+h,y:c,width:1,height:1}),order:Number.isFinite(k?.order)?k.order:null,skip:k?.skip===true,item:{key:S,kind:"card",name:null,index:h,label:J(r,h),order:null,skip:false}})});const d=n?.order==="random"?"reading":n?.order??I.order,i=p.filter(r=>r.rect.x<c).map(r=>r.rect),m=i.length?{x:Math.min(...i.map(r=>r.x)),y:Math.min(...i.map(r=>r.y)),width:Math.max(...i.map(r=>r.x+r.width))-Math.min(...i.map(r=>r.x)),height:Math.max(...i.map(r=>r.y+r.height))-Math.min(...i.map(r=>r.y))}:void 0,g=G(p,{order:d,from:n?.from??null},m?{container:m}:{}),o=new Map(p.map(r=>[r.key,r]));return[...g,...p.filter(r=>r.skip).map(r=>r.key)].map(r=>{const h=o.get(r);return{...h.item,order:h.order,skip:h.skip}})}f(Q,"entranceList");function z({areaSettings:s,cards:e=[]},a){let n=s,l=e;return a?a.forEach((t,u)=>{t.startsWith("#")?l=N(l,Number(t.slice(1)),{order:u+1}):n=M(n,t,{order:u+1})}):(Object.keys(s??{}).forEach(t=>{n=M(n,t,{order:void 0})}),e.forEach((t,u)=>{t?.view_layout?.entrance?.order!=null&&(l=N(l,u,{order:void 0}))})),{areaSettings:n,cards:l}}f(z,"withEntranceOrder");function M(s,e,a){const n={...s??{}},l={...n[e]??{}},t=R(l.entrance,a);return t?l.entrance=t:delete l.entrance,Object.keys(l).length?n[e]=l:delete n[e],Object.keys(n).length?n:void 0}f(M,"withAreaEntrance");function N(s,e,a){const n=s[e];if(!n)return s;const l={...n.view_layout??{}},t=R(l.entrance,a);t?l.entrance=t:delete l.entrance;const u={...n};Object.keys(l).length?u.view_layout=l:delete u.view_layout;const c=[...s];return c[e]=u,c}f(N,"withCardEntrance");function R(s,e){const a={...s??{},...e};for(const n of Object.keys(a))a[n]===void 0&&delete a[n];return Object.keys(a).length?a:null}f(R,"patchEntrance");const E=class E2 extends U{constructor(){super(),this.grid=[],this.areaSettings=void 0,this.entrance=null,this.cards=[],this.rects=null,this._dragFrom=null,this._dragOver=null}_highlight(e,a=false){this.dispatchEvent(new CustomEvent("area-highlight",{detail:{key:e,pulse:a}}))}disconnectedCallback(){super.disconnectedCallback(),this._highlight(null)}_emit(e){this.dispatchEvent(new CustomEvent("entrance-order-changed",{detail:e}))}get _config(){return{areaSettings:this.areaSettings,cards:this.cards??[]}}_reorder(e,a,n){if(a===n||n<0||n>=e.length)return;const l=[...e],[t]=l.splice(a,1);l.splice(n,0,t),this._emit(z(this._config,l))}_setSkip(e,a){const n={skip:a||void 0,order:void 0};this._emit(e.kind==="card"?{areaSettings:this.areaSettings,cards:N(this.cards??[],e.index,n)}:{areaSettings:M(this.areaSettings,e.name,n),cards:this.cards??[]})}render(){const e=Q({grid:this.grid??[],areaSettings:this.areaSettings,cards:this.cards??[],entrance:this.entrance,rects:this.rects});if(!e.length)return w;const a=e.filter(t=>!t.skip).map(t=>t.key),n=e.some(t=>t.order!=null),l=this.entrance?.order==="random";return v`
            <div class="title"><ha-icon icon="mdi:sort"></ha-icon>Entrance order</div>
            <div class="rows">
            ${e.map((t,u)=>{const c=t.skip?-1:u,p=!t.skip&&a.length>1;return v`
                    <div class="row ${t.kind} ${t.skip?"skipped":""} ${this._dragFrom===c?"dragging":""} ${this._dragOver===c&&this._dragFrom!==c?"drag-over":""}"
                        data-key=${t.key}
                        @pointerenter=${d=>{d.pointerType==="mouse"&&this._highlight(t.key)}}
                        @pointerleave=${d=>{d.pointerType==="mouse"&&this._highlight(null)}}
                        @dragover=${d=>{this._dragFrom===null||t.skip||(d.preventDefault(),d.dataTransfer&&(d.dataTransfer.dropEffect="move"),this._dragOver=c)}}
                        @drop=${d=>{if(this._dragFrom===null||t.skip)return;d.preventDefault();const i=this._dragFrom;this._dragFrom=null,this._dragOver=null,this._reorder(a,i,c)}}>
                        <span class="drag-handle ${p?"":"off"}" title="Drag to reorder"
                            draggable=${p?"true":"false"}
                            @dragstart=${d=>{this._dragFrom=c,d.dataTransfer&&(d.dataTransfer.effectAllowed="move",d.dataTransfer.setData("text/plain",t.label))}}
                            @dragend=${()=>{this._dragFrom=null,this._dragOver=null}}
                        ><ha-icon icon="mdi:drag"></ha-icon></span>
                        <span class="pos">${t.skip?"-":u+1}</span>
                        ${t.kind==="card"?v`<ha-icon class="kind" icon="mdi:card-outline" title="A card outside an area"></ha-icon>`:w}
                        <span class="name" role="button" tabindex="0" title=${t.kind==="card"?"Show this card on the grid":"Show this area on the grid"}
                            @click=${()=>this._highlight(t.key,true)}
                            @keydown=${d=>{d.key!=="Enter"&&d.key!==" "||(d.preventDefault(),this._highlight(t.key,true))}}>${t.label}</span>
                        <ha-icon-button .label=${"Move up"} ?disabled=${!p||c===0}
                            @click=${()=>this._reorder(a,c,c-1)}>
                            <ha-icon icon="mdi:arrow-up"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button .label=${"Move down"} ?disabled=${!p||c===a.length-1}
                            @click=${()=>this._reorder(a,c,c+1)}>
                            <ha-icon icon="mdi:arrow-down"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button .label=${t.skip?"Play an entrance":"No entrance (always there)"}
                            @click=${()=>this._setSkip(t,!t.skip)}>
                            <ha-icon icon=${t.skip?"mdi:eye-off-outline":"mdi:eye-outline"}></ha-icon>
                        </ha-icon-button>
                    </div>`})}
            </div>
            <div class="footer">
                <span class="hint">${l&&!n?"Random order: drag to fix one instead.":"Drag into the order they come on."}</span>
                ${n?v`
                    <ha-button appearance="plain" size="s" @click=${()=>this._emit(z(this._config,null))}>
                        <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                        Automatic order
                    </ha-button>`:w}
            </div>
        `}};f(E,"LCARdSEntranceAreaOrder"),T(E,"properties",{grid:{attribute:false},areaSettings:{attribute:false},entrance:{attribute:false},cards:{attribute:false},rects:{attribute:false},_dragFrom:{state:true},_dragOver:{state:true}}),T(E,"styles",q`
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
    `);let j=E;customElements.get("lcards-entrance-area-order")||customElements.define("lcards-entrance-area-order",j);const ee=q`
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
`,y=f((s,e,a,n)=>({number:{mode:"box",min:s,max:e,step:a,...n?{unit_of_measurement:n}:{}}}),"num"),x={key:"duration",label:"Duration",selector:y(0,5e3,10,"ms"),helper:"How long each cell takes to come on"},L={key:"ease",label:"Easing",selector:{select:{mode:"dropdown",options:K}}},F={key:"seed",label:"Pattern",selector:y(0,99999,1),helper:"Any number repeats the same pattern every time; empty for a new one each time"},V={fade:[x,L],slide:[x,L,{key:"from",label:"From",selector:{select:{mode:"dropdown",options:[{value:"bottom",label:"Below"},{value:"top",label:"Above"},{value:"left",label:"The left"},{value:"right",label:"The right"}]}}},{key:"distance",label:"Distance",selector:y(0,1e3,1,"px"),helper:"How far it slides in from"}],scale:[x,L,{key:"from",label:"Start size",selector:y(0,1,.01),helper:"1 is full size: 0.9 grows from 90%"}],flicker:[x,{key:"min_opacity",label:"Dimmest",selector:y(0,1,.05),helper:"The dimmest flash, 0 to 1"},F],"power-fluctuation":[x,{key:"steps",label:"Surges",selector:y(2,100,1),helper:"How many uneven stretches it powers up in"},{key:"randomness",label:"Unevenness",selector:y(0,4,.1),helper:"0 is a steady rise; higher is more uneven"},F],glitch:[x,{key:"intensity",label:"Intensity",selector:y(0,100,1,"px"),helper:"How far it jumps about"},{key:"frequency",label:"Jumps",selector:y(1,50,1),helper:"How many jumps while it comes on"},F],crt:[x,{key:"line_width",label:"Dot size",selector:y(.001,1,.005),helper:"The first dot, as a share of the width"},{key:"glare",label:"Glare",selector:y(1,10,.5),helper:"How bright the line flares (1 is none)"}]};function X(s,e,a){const n=O[e.preset]?e.preset:"fade",l=V[n]??[];if(!l.length)return w;const t=e.params&&typeof e.params=="object"?e.params:{},u=W[O[n].preset]?.properties??{},c={...Object.fromEntries(Object.entries(u).map(([i,m])=>[i,m?.default])),...O[n].params},p=f((i,m)=>{const g={...t};m===""||m==null||m===c[i]?delete g[i]:g[i]=m,a({params:Object.keys(g).length?g:void 0})},"setParam"),d=l.some(i=>t[i.key]!==void 0);return v`
        <lcards-form-section header="Effect options" icon="mdi:tune-variant" ?expanded=${false} ?outlined=${true} ?nested=${true}
            description="Timing and the effect's own settings">
            <div class="entrance-fields">
                ${l.map(i=>v`
                    <ha-selector
                    .required=${false}
                        .hass=${s}
                        .label=${i.label}
                        .helper=${i.helper??""}
                        .selector=${i.selector}
                        .value=${t[i.key]??c[i.key]??""}
                        @value-changed=${m=>p(i.key,m.detail.value)}
                    ></ha-selector>`)}
                ${d?v`
                    <div class="entrance-play">
                        <ha-button appearance="plain" size="s" @click=${()=>a({params:void 0})}>
                            <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                            Reset to the defaults
                        </ha-button>
                    </div>`:w}
            </div>
        </lcards-form-section>`}f(X,"renderEffectOptions");const _=f(s=>({select:{mode:"dropdown",options:s.map(([e,a])=>({value:e,label:a}))}}),"select");function te({layout:s,hass:e,areas:a,cards:n=[],rects:l=null,onChange:t,onOrderChange:u,onAreaHighlight:c,onPlay:p,headerLevel:d}){const i=s?.entrance??null,m=!!i&&i.enabled!==false,g=f(o=>{const r={...i??{},...o};for(const h of Object.keys(r))r[h]===void 0&&delete r[h];t(r)},"set");return v`
        <lcards-form-section header="Entrance" icon="mdi:television-play" ?expanded=${m} ?outlined=${true}
            headerLevel=${d??w}
            description="The cells come on one after another when the layout is shown">
            <div class="entrance-fields">
            <ha-switch
                .checked=${m}
                @change=${o=>o.target.checked?g({enabled:void 0}):i?g({enabled:false}):null}
            >Play an entrance</ha-switch>
            ${m?v`
                <div class="entrance-effect">
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"Effect"}
                    .selector=${_([["fade","Fade (default)"],["slide","Slide"],["scale","Grow"],["flicker","Flicker"],["power-fluctuation","Power surge"],["glitch","Glitch"],["crt","CRT power on"]])}
                    .value=${i.preset??"fade"}
                    @value-changed=${o=>{const r=!o.detail.value||o.detail.value==="fade"?void 0:o.detail.value;r!==i.preset&&g({preset:r,params:void 0})}}
                ></ha-selector>
                <ha-icon-button class="entrance-play-quick" .label=${"Play the entrance"} title="Play the entrance" @click=${p}>
                    <ha-icon icon="mdi:play"></ha-icon>
                </ha-icon-button>
                </div>
                ${X(e,i,g)}
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"Order"}
                    .helper=${"Areas and cards with their own order come first"}
                    .selector=${_([["reading","Reading order (default)"],["columns","Columns"],["outward","Outward from the centre"],["random","Random"]])}
                    .value=${i.order??"reading"}
                    @value-changed=${o=>g({order:!o.detail.value||o.detail.value==="reading"?void 0:o.detail.value})}
                ></ha-selector>
                ${i.order==="outward"?v`
                    <ha-selector
                    .required=${false}
                        .hass=${e}
                        .label=${"From area"}
                        .selector=${_([["","(The centre)"],...A(a).map(o=>[o,o])])}
                        .value=${i.from??""}
                        @value-changed=${o=>g({from:o.detail.value||void 0})}
                    ></ha-selector>`:w}
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"Step"}
                    .helper=${"Time between one cell and the next"}
                    .selector=${{number:{mode:"box",min:0,max:2e3,step:10,unit_of_measurement:"ms"}}}
                    .value=${i.step??60}
                    @value-changed=${o=>g({step:o.detail.value===60||o.detail.value==null||o.detail.value===""?void 0:o.detail.value})}
                ></ha-selector>
                <ha-selector
                    .required=${false}
                    .hass=${e}
                    .label=${"When"}
                    .selector=${_([["always","Every time it is shown (default)"],["first","Once per page load"]])}
                    .value=${i.when??"always"}
                    @value-changed=${o=>g({when:!o.detail.value||o.detail.value==="always"?void 0:o.detail.value})}
                ></ha-selector>
                ${A(a).length||n.some(o=>!o?.view_layout?.["grid-area"])?v`
                    <lcards-entrance-area-order
                        .cards=${n}
                        .rects=${l}
                        .grid=${a}
                        .areaSettings=${s?.areas}
                        .entrance=${i}
                        @entrance-order-changed=${o=>u(o.detail)}
                        @area-highlight=${o=>c?.(o.detail.key,!!o.detail.pulse)}
                    ></lcards-entrance-area-order>`:w}
                <div class="entrance-play">
                    <ha-button appearance="plain" @click=${p}>
                        <ha-icon slot="start" icon="mdi:play"></ha-icon>
                        Play
                    </ha-button>
                </div>
            `:w}
            </div>
        </lcards-form-section>
    `}f(te,"renderEntranceSettings");export{ee as e,te as r};
//# sourceMappingURL=layout-entrance-settings-CELU-JUE.js.map
