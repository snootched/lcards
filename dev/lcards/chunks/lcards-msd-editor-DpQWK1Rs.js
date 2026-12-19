var Di=Object.defineProperty;var tn=(n12,e,t)=>e in n12?Di(n12,e,{enumerable:true,configurable:true,writable:true,value:t}):n12[e]=t;var h=(n12,e)=>Di(n12,"name",{value:e,configurable:true});var Mt=(n12,e,t)=>tn(n12,typeof e!="symbol"?e+"":e,t);import{aD as on,aE as nn,i as ni,g as vt,b as f,z as me,l as g,ap as Ut,aF as Ue,aG as rn,h as Fi,o as st,m as lt,aH as Mi,aI as Ai,aJ as an,aK as _e,ab as Pi,a9 as Li,aL as zi,aM as sn,aN as ln}from"./lcards-main-I94FrSAC.js";import{s as dn,a as cn,L as ie,f as hn}from"./LCARdSBaseEditor-B7MX4cON.js";import{c as un}from"./lcards-yaml-editor-B_8bCrZM.js";import{e as pn,m as gn,s as mn,i as fn,r as ve}from"./lcards-message-CSH8Kz8I.js";import"./lcards-form-section-Pm0F4eiv.js";import{w as _n}from"./lcards-color-picker-GgYTjtih.js";import"./lcards-asset-source-picker-DK0-QIOT.js";import{R as vn}from"./docs-links-Dyx9atcU.js";import"./lcards-filter-editor-BDOFSDxT.js";import"./lcards-background-animation-editor-BMqC1Mhw.js";import"./lcards-color-section-v2-D9u47fDX.js";import{c as bn}from"./studio-history-CTJ17rfd.js";/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const yi=class yi2 extends on{};h(yi,"t");let Oe=yi;Oe.directiveName="unsafeSVG",Oe.resultType=2;const Ce=nn(Oe),yn="50,8 62,14 58,26 74,22 68,36 88,38 76,48 90,58 72,60 78,78 60,68 54,90 46,68 28,78 34,60 16,58 30,48 18,38 38,36 32,22 48,26",wn="50,8 74,22 88,38 78,78 54,90 28,78 16,58 32,22",xn="50,10 68,16 84,32 90,55 78,78 55,90 25,80 12,55 20,30",ft=class ft2 extends ni{render(){return f`
            <div class="diagram-row">
                <div class="diagram-cell">
                    ${this._renderShape(yn,false)}
                    <span class="diagram-label">Raw trace<br>(many points)</span>
                </div>
                <div class="diagram-cell">
                    ${this._renderShape(wn,false)}
                    <span class="diagram-label">Simplified<br>(tolerance ↑)</span>
                </div>
                <div class="diagram-cell">
                    ${this._renderShape(xn,true)}
                    <span class="diagram-label">Roundness ↑<br>(toward ellipse)</span>
                </div>
            </div>
        `}_renderShape(e,t){const i=e.split(" ").map(o=>o.split(",").map(Number));return me`
            <svg viewBox="0 0 100 100">
                ${t?me`<ellipse class="ellipse-target" cx="50" cy="50" rx="40" ry="42" />`:""}
                <polygon class="outline" points="${e}" />
                ${i.map(([o,r])=>me`<circle class="vertex" cx="${o}" cy="${r}" r="2.5" />`)}
            </svg>
        `}};h(ft,"LCARdSShieldBubbleDiagram"),Mt(ft,"styles",vt`
        :host {
            display: block;
            padding: var(--ha-space-2) 0;
        }
        .diagram-row {
            display: flex;
            gap: var(--ha-space-4);
            justify-content: center;
            flex-wrap: wrap;
        }
        .diagram-cell {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: var(--ha-space-1);
        }
        .diagram-cell svg {
            width: 100px;
            height: 100px;
        }
        .diagram-label {
            font-size: 11px;
            color: var(--secondary-text-color);
            text-align: center;
            line-height: 1.3;
        }
        .outline {
            fill: rgba(255, 159, 10, 0.15);
            stroke: #FF9F0A;
            stroke-width: 2;
        }
        .vertex {
            fill: #FF9F0A;
        }
        .ellipse-target {
            fill: none;
            stroke: var(--secondary-text-color);
            stroke-width: 1;
            stroke-dasharray: 3, 3;
        }
    `);let qt=ft;customElements.get("lcards-shield-bubble-diagram")||customElements.define("lcards-shield-bubble-diagram",qt);const _t=class _t2 extends ni{constructor(){super(),this.hass=null,this.config=null,this.showRefreshButton=true,this._renderKey=0,this._debounceTimer=null}static get styles(){return vt`
            :host {
                display: block;
                height: 100%;
            }

            .preview-container {
                display: flex;
                flex-direction: column;
                height: 100%;
                background: var(--secondary-background-color, #fafafa);
                border-radius: 8px;
                overflow: hidden;
            }

            .preview-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 0px 16px;
                background: var(--card-background-color, white);
                border-bottom: var(--ha-border-width-md) solid var(--divider-color, #e0e0e0);
                font-weight: var(--ha-font-weight-medium);
                font-size: var(--ha-font-size-m);
            }

            .preview-title {
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .preview-card-container {
                flex: 1;
                padding: 16px;
                overflow: visible;  /* Allow zoomed content to extend beyond bounds */
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
                background: var(--primary-background-color, #fafafa);
            }

            .zoom-wrapper {
                width: 100%;
                height: 100%;
                transform-origin: 0 0;
            }

            lcards-msd-card {
                max-width: 100%;
                max-height: 100%;
                box-shadow: var(--ha-box-shadow-m);
                border-radius: 4px;
            }

            .preview-footer {
                padding: 8px 16px;
                background: var(--card-background-color, white);
                border-top: var(--ha-border-width-sm) solid var(--divider-color, #e0e0e0);
                font-size: var(--ha-font-size-s);
                color: var(--secondary-text-color, #727272);
                display: flex;
                align-items: center;
                gap: 4px;
            }

            .preview-empty {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 48px 24px;
                color: var(--disabled-text-color, #9e9e9e);
                text-align: center;
                height: 100%;
            }

            .preview-empty ha-icon {
                --mdc-icon-size: 64px;
                margin-bottom: 16px;
            }

            .empty-message {
                font-size: var(--ha-font-size-l);
                font-weight: var(--ha-font-weight-medium);
                margin: 0 0 8px 0;
            }

            .empty-helper {
                font-size: var(--ha-font-size-m);
                margin: 0;
            }

            .preview-error {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 48px 24px;
                color: var(--error-color, #ff0000);
                text-align: center;
                height: 100%;
            }

            .preview-error ha-icon {
                --mdc-icon-size: 64px;
                margin-bottom: 16px;
            }

            .error-message {
                font-size: var(--ha-font-size-l);
                font-weight: var(--ha-font-weight-medium);
                margin: 0 0 8px 0;
            }

            .error-details {
                font-size: var(--ha-font-size-m);
                margin: 0;
                font-family: monospace;
            }
        `}firstUpdated(e){super.firstUpdated(e),this._updatePreviewCard()}updated(e){if(super.updated(e),e.has("config"))this._schedulePreviewUpdate();else if(e.has("hass")){const t=this.shadowRoot?.querySelector(".preview-card-container lcards-msd-card");t?t.hass=this.hass:this._schedulePreviewUpdate()}}_schedulePreviewUpdate(){this._debounceTimer&&clearTimeout(this._debounceTimer),this._debounceTimer=setTimeout(()=>{this._renderKey++,this._updatePreviewCard(),this._debounceTimer=null,g.debug("[MSDLivePreview] Preview updated (debounced)")},300)}_forceRefresh(){this._debounceTimer&&(clearTimeout(this._debounceTimer),this._debounceTimer=null),this._renderKey++,this._updatePreviewCard(),g.debug("[MSDLivePreview] Preview refreshed (manual)")}_updatePreviewCard(){const e=this.shadowRoot?.querySelector(".preview-card-container");if(!e){g.warn("[MSDLivePreview] Card container not found");return}for(;e.firstChild;)e.firstChild.remove();if(!this._hasBaseSvg()){e.innerHTML=`
                <div class="preview-empty">
                    <ha-icon icon="mdi:image-off"></ha-icon>
                    <p class="empty-message">No base SVG configured</p>
                    <p class="empty-helper">
                        Configure a base SVG in the "Base SVG" tab to see the preview
                    </p>
                </div>
            `;return}const t=this._getPreviewConfig();if(!t){g.warn("[MSDLivePreview] No valid config for preview");return}try{const i=document.createElement("lcards-msd-card");g.debug("[MSDLivePreview] Creating preview card with config:",t),g.debug("[MSDLivePreview] HASS object available:",!!this.hass),i.setConfig(t),this.hass&&(i.hass=this.hass),e.appendChild(i),g.debug("[MSDLivePreview] Preview card configured and appended"),this._waitForPipelineReady(i).then(()=>{this.dispatchEvent(new CustomEvent("preview-ready",{bubbles:true,composed:true}))})}catch(i){g.error("[MSDLivePreview] Failed to update preview:",i),this._renderErrorInContainer(e,i)}}async _waitForPipelineReady(e,t=5e3){const i=Date.now();for(;!e._msdPipeline&&Date.now()-i<t&&(await e.updateComplete,!e._msdPipeline);)await new Promise(o=>setTimeout(o,50))}_renderErrorInContainer(e,t){e.innerHTML=`
            <div class="preview-error">
                <ha-icon icon="mdi:alert-circle"></ha-icon>
                <p class="error-message">Preview Error</p>
                <p class="error-details">${Ut(t?.message)}</p>
            </div>
        `}_getPreviewConfig(){const e=JSON.parse(JSON.stringify(this.config||{}));return e.msd||(e.msd={}),e}_hasBaseSvg(){return!!this.config?.msd?.base_svg}render(){return f`
            <div class="preview-container">
                <!-- Preview Card Container (populated by _updatePreviewCard) -->
                <!-- Parent .msd-zoom-wrapper provides CSS transform for zoom -->
                <div class="preview-card-container">
                </div>
            </div>
        `}};h(_t,"LCARdSMSDLivePreview"),Mt(_t,"properties",{hass:{type:Object},config:{type:Object},showRefreshButton:{type:Boolean},_renderKey:{type:Number,state:true},_debounceTimer:{state:true}});let It=_t;customElements.get("lcards-msd-live-preview")||customElements.define("lcards-msd-live-preview",It);var Sn={value:h(()=>{},"value")};function ri(){for(var n12=0,e=arguments.length,t={},i;n12<e;++n12){if(!(i=arguments[n12]+"")||i in t||/[\s.]/.test(i))throw new Error("illegal type: "+i);t[i]=[]}return new ot(t)}h(ri,"dispatch");function ot(n12){this._=n12}h(ot,"Dispatch");function $n(n12,e){return n12.trim().split(/^|\s+/).map(function(t){var i="",o=t.indexOf(".");if(o>=0&&(i=t.slice(o+1),t=t.slice(0,o)),t&&!e.hasOwnProperty(t))throw new Error("unknown type: "+t);return{type:t,name:i}})}h($n,"parseTypenames$1");ot.prototype=ri.prototype={constructor:ot,on:h(function(n12,e){var t=this._,i=$n(n12+"",t),o,r=-1,a=i.length;if(arguments.length<2){for(;++r<a;)if((o=(n12=i[r]).type)&&(o=Cn(t[o],n12.name)))return o;return}if(e!=null&&typeof e!="function")throw new Error("invalid callback: "+e);for(;++r<a;)if(o=(n12=i[r]).type)t[o]=Ei(t[o],n12.name,e);else if(e==null)for(o in t)t[o]=Ei(t[o],n12.name,null);return this},"on"),copy:h(function(){var n12={},e=this._;for(var t in e)n12[t]=e[t].slice();return new ot(n12)},"copy"),call:h(function(n12,e){if((o=arguments.length-2)>0)for(var t=new Array(o),i=0,o,r;i<o;++i)t[i]=arguments[i+2];if(!this._.hasOwnProperty(n12))throw new Error("unknown type: "+n12);for(r=this._[n12],i=0,o=r.length;i<o;++i)r[i].value.apply(e,t)},"call"),apply:h(function(n12,e,t){if(!this._.hasOwnProperty(n12))throw new Error("unknown type: "+n12);for(var i=this._[n12],o=0,r=i.length;o<r;++o)i[o].value.apply(e,t)},"apply")};function Cn(n12,e){for(var t=0,i=n12.length,o;t<i;++t)if((o=n12[t]).name===e)return o.value}h(Cn,"get$1");function Ei(n12,e,t){for(var i=0,o=n12.length;i<o;++i)if(n12[i].name===e){n12[i]=Sn,n12=n12.slice(0,i).concat(n12.slice(i+1));break}return t!=null&&n12.push({name:e,value:t}),n12}h(Ei,"set$1");var Nt="http://www.w3.org/1999/xhtml",Ri={svg:"http://www.w3.org/2000/svg",xhtml:Nt,xlink:"http://www.w3.org/1999/xlink",xml:"http://www.w3.org/XML/1998/namespace",xmlns:"http://www.w3.org/2000/xmlns/"};function bt(n12){var e=n12+="",t=e.indexOf(":");return t>=0&&(e=n12.slice(0,t))!=="xmlns"&&(n12=n12.slice(t+1)),Ri.hasOwnProperty(e)?{space:Ri[e],local:n12}:n12}h(bt,"namespace");function kn(n12){return function(){var e=this.ownerDocument,t=this.namespaceURI;return t===Nt&&e.documentElement.namespaceURI===Nt?e.createElement(n12):e.createElementNS(t,n12)}}h(kn,"creatorInherit");function Dn(n12){return function(){return this.ownerDocument.createElementNS(n12.space,n12.local)}}h(Dn,"creatorFixed");function go(n12){var e=bt(n12);return(e.local?Dn:kn)(e)}h(go,"creator");function Fn(){}h(Fn,"none");function ai(n12){return n12==null?Fn:function(){return this.querySelector(n12)}}h(ai,"selector");function Mn(n12){typeof n12!="function"&&(n12=ai(n12));for(var e=this._groups,t=e.length,i=new Array(t),o=0;o<t;++o)for(var r=e[o],a=r.length,s=i[o]=new Array(a),l,d,c=0;c<a;++c)(l=r[c])&&(d=n12.call(l,l.__data__,c,r))&&("__data__"in l&&(d.__data__=l.__data__),s[c]=d);return new ee(i,this._parents)}h(Mn,"selection_select");function An(n12){return n12==null?[]:Array.isArray(n12)?n12:Array.from(n12)}h(An,"array");function Pn(){return[]}h(Pn,"empty");function mo(n12){return n12==null?Pn:function(){return this.querySelectorAll(n12)}}h(mo,"selectorAll");function Ln(n12){return function(){return An(n12.apply(this,arguments))}}h(Ln,"arrayAll");function zn(n12){typeof n12=="function"?n12=Ln(n12):n12=mo(n12);for(var e=this._groups,t=e.length,i=[],o=[],r=0;r<t;++r)for(var a=e[r],s=a.length,l,d=0;d<s;++d)(l=a[d])&&(i.push(n12.call(l,l.__data__,d,a)),o.push(l));return new ee(i,o)}h(zn,"selection_selectAll");function fo(n12){return function(){return this.matches(n12)}}h(fo,"matcher");function _o(n12){return function(e){return e.matches(n12)}}h(_o,"childMatcher");var En=Array.prototype.find;function Rn(n12){return function(){return En.call(this.children,n12)}}h(Rn,"childFind");function Tn(){return this.firstElementChild}h(Tn,"childFirst");function Bn(n12){return this.select(n12==null?Tn:Rn(typeof n12=="function"?n12:_o(n12)))}h(Bn,"selection_selectChild");var Un=Array.prototype.filter;function qn(){return Array.from(this.children)}h(qn,"children");function In(n12){return function(){return Un.call(this.children,n12)}}h(In,"childrenFilter");function Nn(n12){return this.selectAll(n12==null?qn:In(typeof n12=="function"?n12:_o(n12)))}h(Nn,"selection_selectChildren");function On(n12){typeof n12!="function"&&(n12=fo(n12));for(var e=this._groups,t=e.length,i=new Array(t),o=0;o<t;++o)for(var r=e[o],a=r.length,s=i[o]=[],l,d=0;d<a;++d)(l=r[d])&&n12.call(l,l.__data__,d,r)&&s.push(l);return new ee(i,this._parents)}h(On,"selection_filter");function vo(n12){return new Array(n12.length)}h(vo,"sparse");function Hn(){return new ee(this._enter||this._groups.map(vo),this._parents)}h(Hn,"selection_enter");function dt(n12,e){this.ownerDocument=n12.ownerDocument,this.namespaceURI=n12.namespaceURI,this._next=null,this._parent=n12,this.__data__=e}h(dt,"EnterNode");dt.prototype={constructor:dt,appendChild:h(function(n12){return this._parent.insertBefore(n12,this._next)},"appendChild"),insertBefore:h(function(n12,e){return this._parent.insertBefore(n12,e)},"insertBefore"),querySelector:h(function(n12){return this._parent.querySelector(n12)},"querySelector"),querySelectorAll:h(function(n12){return this._parent.querySelectorAll(n12)},"querySelectorAll")};function Vn(n12){return function(){return n12}}h(Vn,"constant$2");function Wn(n12,e,t,i,o,r){for(var a=0,s,l=e.length,d=r.length;a<d;++a)(s=e[a])?(s.__data__=r[a],i[a]=s):t[a]=new dt(n12,r[a]);for(;a<l;++a)(s=e[a])&&(o[a]=s)}h(Wn,"bindIndex");function Yn(n12,e,t,i,o,r,a){var s,l,d=new Map,c=e.length,u=r.length,p=new Array(c),m;for(s=0;s<c;++s)(l=e[s])&&(p[s]=m=a.call(l,l.__data__,s,e)+"",d.has(m)?o[s]=l:d.set(m,l));for(s=0;s<u;++s)m=a.call(n12,r[s],s,r)+"",(l=d.get(m))?(i[s]=l,l.__data__=r[s],d.delete(m)):t[s]=new dt(n12,r[s]);for(s=0;s<c;++s)(l=e[s])&&d.get(p[s])===l&&(o[s]=l)}h(Yn,"bindKey");function Xn(n12){return n12.__data__}h(Xn,"datum");function Gn(n12,e){if(!arguments.length)return Array.from(this,Xn);var t=e?Yn:Wn,i=this._parents,o=this._groups;typeof n12!="function"&&(n12=Vn(n12));for(var r=o.length,a=new Array(r),s=new Array(r),l=new Array(r),d=0;d<r;++d){var c=i[d],u=o[d],p=u.length,m=jn(n12.call(c,c&&c.__data__,d,i)),_=m.length,v=s[d]=new Array(_),w=a[d]=new Array(_),y=l[d]=new Array(p);t(c,u,v,w,y,m,e);for(var x=0,$=0,k,M;x<_;++x)if(k=v[x]){for(x>=$&&($=x+1);!(M=w[$])&&++$<_;);k._next=M||null}}return a=new ee(a,i),a._enter=s,a._exit=l,a}h(Gn,"selection_data");function jn(n12){return typeof n12=="object"&&"length"in n12?n12:Array.from(n12)}h(jn,"arraylike");function Zn(){return new ee(this._exit||this._groups.map(vo),this._parents)}h(Zn,"selection_exit");function Kn(n12,e,t){var i=this.enter(),o=this,r=this.exit();return typeof n12=="function"?(i=n12(i),i&&(i=i.selection())):i=i.append(n12+""),e!=null&&(o=e(o),o&&(o=o.selection())),t==null?r.remove():t(r),i&&o?i.merge(o).order():o}h(Kn,"selection_join");function Jn(n12){for(var e=n12.selection?n12.selection():n12,t=this._groups,i=e._groups,o=t.length,r=i.length,a=Math.min(o,r),s=new Array(o),l=0;l<a;++l)for(var d=t[l],c=i[l],u=d.length,p=s[l]=new Array(u),m,_=0;_<u;++_)(m=d[_]||c[_])&&(p[_]=m);for(;l<o;++l)s[l]=t[l];return new ee(s,this._parents)}h(Jn,"selection_merge");function Qn(){for(var n12=this._groups,e=-1,t=n12.length;++e<t;)for(var i=n12[e],o=i.length-1,r=i[o],a;--o>=0;)(a=i[o])&&(r&&a.compareDocumentPosition(r)^4&&r.parentNode.insertBefore(a,r),r=a);return this}h(Qn,"selection_order");function er(n12){n12||(n12=tr);function e(u,p){return u&&p?n12(u.__data__,p.__data__):!u-!p}h(e,"compareNode");for(var t=this._groups,i=t.length,o=new Array(i),r=0;r<i;++r){for(var a=t[r],s=a.length,l=o[r]=new Array(s),d,c=0;c<s;++c)(d=a[c])&&(l[c]=d);l.sort(e)}return new ee(o,this._parents).order()}h(er,"selection_sort");function tr(n12,e){return n12<e?-1:n12>e?1:n12>=e?0:NaN}h(tr,"ascending");function ir(){var n12=arguments[0];return arguments[0]=this,n12.apply(null,arguments),this}h(ir,"selection_call");function or(){return Array.from(this)}h(or,"selection_nodes");function nr(){for(var n12=this._groups,e=0,t=n12.length;e<t;++e)for(var i=n12[e],o=0,r=i.length;o<r;++o){var a=i[o];if(a)return a}return null}h(nr,"selection_node");function rr(){let n12=0;for(const e of this)++n12;return n12}h(rr,"selection_size");function ar(){return!this.node()}h(ar,"selection_empty");function sr(n12){for(var e=this._groups,t=0,i=e.length;t<i;++t)for(var o=e[t],r=0,a=o.length,s;r<a;++r)(s=o[r])&&n12.call(s,s.__data__,r,o);return this}h(sr,"selection_each");function lr(n12){return function(){this.removeAttribute(n12)}}h(lr,"attrRemove$1");function dr(n12){return function(){this.removeAttributeNS(n12.space,n12.local)}}h(dr,"attrRemoveNS$1");function cr(n12,e){return function(){this.setAttribute(n12,e)}}h(cr,"attrConstant$1");function hr(n12,e){return function(){this.setAttributeNS(n12.space,n12.local,e)}}h(hr,"attrConstantNS$1");function ur(n12,e){return function(){var t=e.apply(this,arguments);t==null?this.removeAttribute(n12):this.setAttribute(n12,t)}}h(ur,"attrFunction$1");function pr(n12,e){return function(){var t=e.apply(this,arguments);t==null?this.removeAttributeNS(n12.space,n12.local):this.setAttributeNS(n12.space,n12.local,t)}}h(pr,"attrFunctionNS$1");function gr(n12,e){var t=bt(n12);if(arguments.length<2){var i=this.node();return t.local?i.getAttributeNS(t.space,t.local):i.getAttribute(t)}return this.each((e==null?t.local?dr:lr:typeof e=="function"?t.local?pr:ur:t.local?hr:cr)(t,e))}h(gr,"selection_attr");function bo(n12){return n12.ownerDocument&&n12.ownerDocument.defaultView||n12.document&&n12||n12.defaultView}h(bo,"defaultView");function mr(n12){return function(){this.style.removeProperty(n12)}}h(mr,"styleRemove$1");function fr(n12,e,t){return function(){this.style.setProperty(n12,e,t)}}h(fr,"styleConstant$1");function _r(n12,e,t){return function(){var i=e.apply(this,arguments);i==null?this.style.removeProperty(n12):this.style.setProperty(n12,i,t)}}h(_r,"styleFunction$1");function vr(n12,e,t){return arguments.length>1?this.each((e==null?mr:typeof e=="function"?_r:fr)(n12,e,t??"")):Me(this.node(),n12)}h(vr,"selection_style");function Me(n12,e){return n12.style.getPropertyValue(e)||bo(n12).getComputedStyle(n12,null).getPropertyValue(e)}h(Me,"styleValue");function br(n12){return function(){delete this[n12]}}h(br,"propertyRemove");function yr(n12,e){return function(){this[n12]=e}}h(yr,"propertyConstant");function wr(n12,e){return function(){var t=e.apply(this,arguments);t==null?delete this[n12]:this[n12]=t}}h(wr,"propertyFunction");function xr(n12,e){return arguments.length>1?this.each((e==null?br:typeof e=="function"?wr:yr)(n12,e)):this.node()[n12]}h(xr,"selection_property");function yo(n12){return n12.trim().split(/^|\s+/)}h(yo,"classArray");function si(n12){return n12.classList||new wo(n12)}h(si,"classList");function wo(n12){this._node=n12,this._names=yo(n12.getAttribute("class")||"")}h(wo,"ClassList");wo.prototype={add:h(function(n12){var e=this._names.indexOf(n12);e<0&&(this._names.push(n12),this._node.setAttribute("class",this._names.join(" ")))},"add"),remove:h(function(n12){var e=this._names.indexOf(n12);e>=0&&(this._names.splice(e,1),this._node.setAttribute("class",this._names.join(" ")))},"remove"),contains:h(function(n12){return this._names.indexOf(n12)>=0},"contains")};function xo(n12,e){for(var t=si(n12),i=-1,o=e.length;++i<o;)t.add(e[i])}h(xo,"classedAdd");function So(n12,e){for(var t=si(n12),i=-1,o=e.length;++i<o;)t.remove(e[i])}h(So,"classedRemove");function Sr(n12){return function(){xo(this,n12)}}h(Sr,"classedTrue");function $r(n12){return function(){So(this,n12)}}h($r,"classedFalse");function Cr(n12,e){return function(){(e.apply(this,arguments)?xo:So)(this,n12)}}h(Cr,"classedFunction");function kr(n12,e){var t=yo(n12+"");if(arguments.length<2){for(var i=si(this.node()),o=-1,r=t.length;++o<r;)if(!i.contains(t[o]))return false;return true}return this.each((typeof e=="function"?Cr:e?Sr:$r)(t,e))}h(kr,"selection_classed");function Dr(){this.textContent=""}h(Dr,"textRemove");function Fr(n12){return function(){this.textContent=n12}}h(Fr,"textConstant$1");function Mr(n12){return function(){var e=n12.apply(this,arguments);this.textContent=e??""}}h(Mr,"textFunction$1");function Ar(n12){return arguments.length?this.each(n12==null?Dr:(typeof n12=="function"?Mr:Fr)(n12)):this.node().textContent}h(Ar,"selection_text");function Pr(){this.innerHTML=""}h(Pr,"htmlRemove");function Lr(n12){return function(){this.innerHTML=n12}}h(Lr,"htmlConstant");function zr(n12){return function(){var e=n12.apply(this,arguments);this.innerHTML=e??""}}h(zr,"htmlFunction");function Er(n12){return arguments.length?this.each(n12==null?Pr:(typeof n12=="function"?zr:Lr)(n12)):this.node().innerHTML}h(Er,"selection_html");function Rr(){this.nextSibling&&this.parentNode.appendChild(this)}h(Rr,"raise");function Tr(){return this.each(Rr)}h(Tr,"selection_raise");function Br(){this.previousSibling&&this.parentNode.insertBefore(this,this.parentNode.firstChild)}h(Br,"lower");function Ur(){return this.each(Br)}h(Ur,"selection_lower");function qr(n12){var e=typeof n12=="function"?n12:go(n12);return this.select(function(){return this.appendChild(e.apply(this,arguments))})}h(qr,"selection_append");function Ir(){return null}h(Ir,"constantNull");function Nr(n12,e){var t=typeof n12=="function"?n12:go(n12),i=e==null?Ir:typeof e=="function"?e:ai(e);return this.select(function(){return this.insertBefore(t.apply(this,arguments),i.apply(this,arguments)||null)})}h(Nr,"selection_insert");function Or(){var n12=this.parentNode;n12&&n12.removeChild(this)}h(Or,"remove");function Hr(){return this.each(Or)}h(Hr,"selection_remove");function Vr(){var n12=this.cloneNode(false),e=this.parentNode;return e?e.insertBefore(n12,this.nextSibling):n12}h(Vr,"selection_cloneShallow");function Wr(){var n12=this.cloneNode(true),e=this.parentNode;return e?e.insertBefore(n12,this.nextSibling):n12}h(Wr,"selection_cloneDeep");function Yr(n12){return this.select(n12?Wr:Vr)}h(Yr,"selection_clone");function Xr(n12){return arguments.length?this.property("__data__",n12):this.node().__data__}h(Xr,"selection_datum");function Gr(n12){return function(e){n12.call(this,e,this.__data__)}}h(Gr,"contextListener");function jr(n12){return n12.trim().split(/^|\s+/).map(function(e){var t="",i=e.indexOf(".");return i>=0&&(t=e.slice(i+1),e=e.slice(0,i)),{type:e,name:t}})}h(jr,"parseTypenames");function Zr(n12){return function(){var e=this.__on;if(e){for(var t=0,i=-1,o=e.length,r;t<o;++t)r=e[t],(!n12.type||r.type===n12.type)&&r.name===n12.name?this.removeEventListener(r.type,r.listener,r.options):e[++i]=r;++i?e.length=i:delete this.__on}}}h(Zr,"onRemove");function Kr(n12,e,t){return function(){var i=this.__on,o,r=Gr(e);if(i){for(var a=0,s=i.length;a<s;++a)if((o=i[a]).type===n12.type&&o.name===n12.name){this.removeEventListener(o.type,o.listener,o.options),this.addEventListener(o.type,o.listener=r,o.options=t),o.value=e;return}}this.addEventListener(n12.type,r,t),o={type:n12.type,name:n12.name,value:e,listener:r,options:t},i?i.push(o):this.__on=[o]}}h(Kr,"onAdd");function Jr(n12,e,t){var i=jr(n12+""),o,r=i.length,a;if(arguments.length<2){var s=this.node().__on;if(s){for(var l=0,d=s.length,c;l<d;++l)for(o=0,c=s[l];o<r;++o)if((a=i[o]).type===c.type&&a.name===c.name)return c.value}return}for(s=e?Kr:Zr,o=0;o<r;++o)this.each(s(i[o],e,t));return this}h(Jr,"selection_on");function $o(n12,e,t){var i=bo(n12),o=i.CustomEvent;typeof o=="function"?o=new o(e,t):(o=i.document.createEvent("Event"),t?(o.initEvent(e,t.bubbles,t.cancelable),o.detail=t.detail):o.initEvent(e,false,false)),n12.dispatchEvent(o)}h($o,"dispatchEvent");function Qr(n12,e){return function(){return $o(this,n12,e)}}h(Qr,"dispatchConstant");function ea(n12,e){return function(){return $o(this,n12,e.apply(this,arguments))}}h(ea,"dispatchFunction");function ta(n12,e){return this.each((typeof e=="function"?ea:Qr)(n12,e))}h(ta,"selection_dispatch");function*ia(){for(var n12=this._groups,e=0,t=n12.length;e<t;++e)for(var i=n12[e],o=0,r=i.length,a;o<r;++o)(a=i[o])&&(yield a)}h(ia,"selection_iterator");var Co=[null];function ee(n12,e){this._groups=n12,this._parents=e}h(ee,"Selection$1");function Ze(){return new ee([[document.documentElement]],Co)}h(Ze,"selection");function oa(){return this}h(oa,"selection_selection");ee.prototype=Ze.prototype={constructor:ee,select:Mn,selectAll:zn,selectChild:Bn,selectChildren:Nn,filter:On,data:Gn,enter:Hn,exit:Zn,join:Kn,merge:Jn,selection:oa,order:Qn,sort:er,call:ir,nodes:or,node:nr,size:rr,empty:ar,each:sr,attr:gr,style:vr,property:xr,classed:kr,text:Ar,html:Er,raise:Tr,lower:Ur,append:qr,insert:Nr,remove:Hr,clone:Yr,datum:Xr,on:Jr,dispatch:ta,[Symbol.iterator]:ia};function Q(n12){return typeof n12=="string"?new ee([[document.querySelector(n12)]],[document.documentElement]):new ee([[n12]],Co)}h(Q,"select");var na=0;function Ti(){this._="@"+(++na).toString(36)}h(Ti,"Local");Ti.prototype={constructor:Ti,get:h(function(n12){for(var e=this._;!(e in n12);)if(!(n12=n12.parentNode))return;return n12[e]},"get"),set:h(function(n12,e){return n12[this._]=e},"set"),remove:h(function(n12){return this._ in n12&&delete n12[this._]},"remove"),toString:h(function(){return this._},"toString")};function ra(n12){let e;for(;e=n12.sourceEvent;)n12=e;return n12}h(ra,"sourceEvent");function be(n12,e){if(n12=ra(n12),e===void 0&&(e=n12.currentTarget),e){var t=e.ownerSVGElement||e;if(t.createSVGPoint){var i=t.createSVGPoint();return i.x=n12.clientX,i.y=n12.clientY,i=i.matrixTransform(e.getScreenCTM().inverse()),[i.x,i.y]}if(e.getBoundingClientRect){var o=e.getBoundingClientRect();return[n12.clientX-o.left-e.clientLeft,n12.clientY-o.top-e.clientTop]}}return[n12.pageX,n12.pageY]}h(be,"pointer");const Ot={capture:true,passive:false};function Ht(n12){n12.preventDefault(),n12.stopImmediatePropagation()}h(Ht,"noevent$1");function aa(n12){var e=n12.document.documentElement,t=Q(n12).on("dragstart.drag",Ht,Ot);"onselectstart"in e?t.on("selectstart.drag",Ht,Ot):(e.__noselect=e.style.MozUserSelect,e.style.MozUserSelect="none")}h(aa,"nodrag");function sa(n12,e){var t=n12.document.documentElement,i=Q(n12).on("dragstart.drag",null);e&&(i.on("click.drag",Ht,Ot),setTimeout(function(){i.on("click.drag",null)},0)),"onselectstart"in t?i.on("selectstart.drag",null):(t.style.MozUserSelect=t.__noselect,delete t.__noselect)}h(sa,"yesdrag");function Ee(n12,e,t){n12.prototype=e.prototype=t,t.constructor=n12}h(Ee,"define");function Ke(n12,e){var t=Object.create(n12.prototype);for(var i in e)t[i]=e[i];return t}h(Ke,"extend");function fe(){}h(fe,"Color");var Se=.7,Ae=1/Se,ke="\\s*([+-]?\\d+)\\s*",He="\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*",ae="\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*",la=/^#([0-9a-f]{3,8})$/,da=new RegExp(`^rgb\\(${ke},${ke},${ke}\\)$`),ca=new RegExp(`^rgb\\(${ae},${ae},${ae}\\)$`),ha=new RegExp(`^rgba\\(${ke},${ke},${ke},${He}\\)$`),ua=new RegExp(`^rgba\\(${ae},${ae},${ae},${He}\\)$`),pa=new RegExp(`^hsl\\(${He},${ae},${ae}\\)$`),ga=new RegExp(`^hsla\\(${He},${ae},${ae},${He}\\)$`),Bi={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074};Ee(fe,Ve,{copy(n12){return Object.assign(new this.constructor,this,n12)},displayable(){return this.rgb().displayable()},hex:Ui,formatHex:Ui,formatHex8:ma,formatHsl:fa,formatRgb:qi,toString:qi});function Ui(){return this.rgb().formatHex()}h(Ui,"color_formatHex");function ma(){return this.rgb().formatHex8()}h(ma,"color_formatHex8");function fa(){return ko(this).formatHsl()}h(fa,"color_formatHsl");function qi(){return this.rgb().formatRgb()}h(qi,"color_formatRgb");function Ve(n12){var e,t;return n12=(n12+"").trim().toLowerCase(),(e=la.exec(n12))?(t=e[1].length,e=parseInt(e[1],16),t===6?Ii(e):t===3?new Z(e>>8&15|e>>4&240,e>>4&15|e&240,(e&15)<<4|e&15,1):t===8?Qe(e>>24&255,e>>16&255,e>>8&255,(e&255)/255):t===4?Qe(e>>12&15|e>>8&240,e>>8&15|e>>4&240,e>>4&15|e&240,((e&15)<<4|e&15)/255):null):(e=da.exec(n12))?new Z(e[1],e[2],e[3],1):(e=ca.exec(n12))?new Z(e[1]*255/100,e[2]*255/100,e[3]*255/100,1):(e=ha.exec(n12))?Qe(e[1],e[2],e[3],e[4]):(e=ua.exec(n12))?Qe(e[1]*255/100,e[2]*255/100,e[3]*255/100,e[4]):(e=pa.exec(n12))?Hi(e[1],e[2]/100,e[3]/100,1):(e=ga.exec(n12))?Hi(e[1],e[2]/100,e[3]/100,e[4]):Bi.hasOwnProperty(n12)?Ii(Bi[n12]):n12==="transparent"?new Z(NaN,NaN,NaN,0):null}h(Ve,"color");function Ii(n12){return new Z(n12>>16&255,n12>>8&255,n12&255,1)}h(Ii,"rgbn");function Qe(n12,e,t,i){return i<=0&&(n12=e=t=NaN),new Z(n12,e,t,i)}h(Qe,"rgba");function li(n12){return n12 instanceof fe||(n12=Ve(n12)),n12?(n12=n12.rgb(),new Z(n12.r,n12.g,n12.b,n12.opacity)):new Z}h(li,"rgbConvert");function Vt(n12,e,t,i){return arguments.length===1?li(n12):new Z(n12,e,t,i??1)}h(Vt,"rgb$1");function Z(n12,e,t,i){this.r=+n12,this.g=+e,this.b=+t,this.opacity=+i}h(Z,"Rgb");Ee(Z,Vt,Ke(fe,{brighter(n12){return n12=n12==null?Ae:Math.pow(Ae,n12),new Z(this.r*n12,this.g*n12,this.b*n12,this.opacity)},darker(n12){return n12=n12==null?Se:Math.pow(Se,n12),new Z(this.r*n12,this.g*n12,this.b*n12,this.opacity)},rgb(){return this},clamp(){return new Z(we(this.r),we(this.g),we(this.b),ct(this.opacity))},displayable(){return-.5<=this.r&&this.r<255.5&&-.5<=this.g&&this.g<255.5&&-.5<=this.b&&this.b<255.5&&0<=this.opacity&&this.opacity<=1},hex:Ni,formatHex:Ni,formatHex8:_a,formatRgb:Oi,toString:Oi}));function Ni(){return`#${ye(this.r)}${ye(this.g)}${ye(this.b)}`}h(Ni,"rgb_formatHex");function _a(){return`#${ye(this.r)}${ye(this.g)}${ye(this.b)}${ye((isNaN(this.opacity)?1:this.opacity)*255)}`}h(_a,"rgb_formatHex8");function Oi(){const n12=ct(this.opacity);return`${n12===1?"rgb(":"rgba("}${we(this.r)}, ${we(this.g)}, ${we(this.b)}${n12===1?")":`, ${n12})`}`}h(Oi,"rgb_formatRgb");function ct(n12){return isNaN(n12)?1:Math.max(0,Math.min(1,n12))}h(ct,"clampa");function we(n12){return Math.max(0,Math.min(255,Math.round(n12)||0))}h(we,"clampi");function ye(n12){return n12=we(n12),(n12<16?"0":"")+n12.toString(16)}h(ye,"hex");function Hi(n12,e,t,i){return i<=0?n12=e=t=NaN:t<=0||t>=1?n12=e=NaN:e<=0&&(n12=NaN),new oe(n12,e,t,i)}h(Hi,"hsla");function ko(n12){if(n12 instanceof oe)return new oe(n12.h,n12.s,n12.l,n12.opacity);if(n12 instanceof fe||(n12=Ve(n12)),!n12)return new oe;if(n12 instanceof oe)return n12;n12=n12.rgb();var e=n12.r/255,t=n12.g/255,i=n12.b/255,o=Math.min(e,t,i),r=Math.max(e,t,i),a=NaN,s=r-o,l=(r+o)/2;return s?(e===r?a=(t-i)/s+(t<i)*6:t===r?a=(i-e)/s+2:a=(e-t)/s+4,s/=l<.5?r+o:2-r-o,a*=60):s=l>0&&l<1?0:a,new oe(a,s,l,n12.opacity)}h(ko,"hslConvert");function va(n12,e,t,i){return arguments.length===1?ko(n12):new oe(n12,e,t,i??1)}h(va,"hsl");function oe(n12,e,t,i){this.h=+n12,this.s=+e,this.l=+t,this.opacity=+i}h(oe,"Hsl");Ee(oe,va,Ke(fe,{brighter(n12){return n12=n12==null?Ae:Math.pow(Ae,n12),new oe(this.h,this.s,this.l*n12,this.opacity)},darker(n12){return n12=n12==null?Se:Math.pow(Se,n12),new oe(this.h,this.s,this.l*n12,this.opacity)},rgb(){var n12=this.h%360+(this.h<0)*360,e=isNaN(n12)||isNaN(this.s)?0:this.s,t=this.l,i=t+(t<.5?t:1-t)*e,o=2*t-i;return new Z(At(n12>=240?n12-240:n12+120,o,i),At(n12,o,i),At(n12<120?n12+240:n12-120,o,i),this.opacity)},clamp(){return new oe(Vi(this.h),et(this.s),et(this.l),ct(this.opacity))},displayable(){return(0<=this.s&&this.s<=1||isNaN(this.s))&&0<=this.l&&this.l<=1&&0<=this.opacity&&this.opacity<=1},formatHsl(){const n12=ct(this.opacity);return`${n12===1?"hsl(":"hsla("}${Vi(this.h)}, ${et(this.s)*100}%, ${et(this.l)*100}%${n12===1?")":`, ${n12})`}`}}));function Vi(n12){return n12=(n12||0)%360,n12<0?n12+360:n12}h(Vi,"clamph");function et(n12){return Math.max(0,Math.min(1,n12||0))}h(et,"clampt");function At(n12,e,t){return(n12<60?e+(t-e)*n12/60:n12<180?t:n12<240?e+(t-e)*(240-n12)/60:e)*255}h(At,"hsl2rgb");const Do=Math.PI/180,Fo=180/Math.PI,ht=18,Mo=.96422,Ao=1,Po=.82521,Lo=4/29,De=6/29,zo=3*De*De,ba=De*De*De;function Eo(n12){if(n12 instanceof se)return new se(n12.l,n12.a,n12.b,n12.opacity);if(n12 instanceof he)return Ro(n12);n12 instanceof Z||(n12=li(n12));var e=Et(n12.r),t=Et(n12.g),i=Et(n12.b),o=Pt((.2225045*e+.7168786*t+.0606169*i)/Ao),r,a;return e===t&&t===i?r=a=o:(r=Pt((.4360747*e+.3850649*t+.1430804*i)/Mo),a=Pt((.0139322*e+.0971045*t+.7141733*i)/Po)),new se(116*o-16,500*(r-o),200*(o-a),n12.opacity)}h(Eo,"labConvert");function ya(n12,e,t,i){return arguments.length===1?Eo(n12):new se(n12,e,t,i??1)}h(ya,"lab");function se(n12,e,t,i){this.l=+n12,this.a=+e,this.b=+t,this.opacity=+i}h(se,"Lab");Ee(se,ya,Ke(fe,{brighter(n12){return new se(this.l+ht*(n12??1),this.a,this.b,this.opacity)},darker(n12){return new se(this.l-ht*(n12??1),this.a,this.b,this.opacity)},rgb(){var n12=(this.l+16)/116,e=isNaN(this.a)?n12:n12+this.a/500,t=isNaN(this.b)?n12:n12-this.b/200;return e=Mo*Lt(e),n12=Ao*Lt(n12),t=Po*Lt(t),new Z(zt(3.1338561*e-1.6168667*n12-.4906146*t),zt(-.9787684*e+1.9161415*n12+.033454*t),zt(.0719453*e-.2289914*n12+1.4052427*t),this.opacity)}}));function Pt(n12){return n12>ba?Math.pow(n12,1/3):n12/zo+Lo}h(Pt,"xyz2lab");function Lt(n12){return n12>De?n12*n12*n12:zo*(n12-Lo)}h(Lt,"lab2xyz");function zt(n12){return 255*(n12<=.0031308?12.92*n12:1.055*Math.pow(n12,1/2.4)-.055)}h(zt,"lrgb2rgb");function Et(n12){return(n12/=255)<=.04045?n12/12.92:Math.pow((n12+.055)/1.055,2.4)}h(Et,"rgb2lrgb");function wa(n12){if(n12 instanceof he)return new he(n12.h,n12.c,n12.l,n12.opacity);if(n12 instanceof se||(n12=Eo(n12)),n12.a===0&&n12.b===0)return new he(NaN,0<n12.l&&n12.l<100?0:NaN,n12.l,n12.opacity);var e=Math.atan2(n12.b,n12.a)*Fo;return new he(e<0?e+360:e,Math.sqrt(n12.a*n12.a+n12.b*n12.b),n12.l,n12.opacity)}h(wa,"hclConvert");function xa(n12,e,t,i){return arguments.length===1?wa(n12):new he(n12,e,t,i??1)}h(xa,"hcl");function he(n12,e,t,i){this.h=+n12,this.c=+e,this.l=+t,this.opacity=+i}h(he,"Hcl");function Ro(n12){if(isNaN(n12.h))return new se(n12.l,0,0,n12.opacity);var e=n12.h*Do;return new se(n12.l,Math.cos(e)*n12.c,Math.sin(e)*n12.c,n12.opacity)}h(Ro,"hcl2lab");Ee(he,xa,Ke(fe,{brighter(n12){return new he(this.h,this.c,this.l+ht*(n12??1),this.opacity)},darker(n12){return new he(this.h,this.c,this.l-ht*(n12??1),this.opacity)},rgb(){return Ro(this).rgb()}}));var To=-.14861,di=1.78277,ci=-.29227,yt=-.90649,We=1.97294,Wi=We*yt,Yi=We*di,Xi=di*ci-yt*To;function Sa(n12){if(n12 instanceof xe)return new xe(n12.h,n12.s,n12.l,n12.opacity);n12 instanceof Z||(n12=li(n12));var e=n12.r/255,t=n12.g/255,i=n12.b/255,o=(Xi*i+Wi*e-Yi*t)/(Xi+Wi-Yi),r=i-o,a=(We*(t-o)-ci*r)/yt,s=Math.sqrt(a*a+r*r)/(We*o*(1-o)),l=s?Math.atan2(a,r)*Fo-120:NaN;return new xe(l<0?l+360:l,s,o,n12.opacity)}h(Sa,"cubehelixConvert");function Wt(n12,e,t,i){return arguments.length===1?Sa(n12):new xe(n12,e,t,i??1)}h(Wt,"cubehelix$1");function xe(n12,e,t,i){this.h=+n12,this.s=+e,this.l=+t,this.opacity=+i}h(xe,"Cubehelix");Ee(xe,Wt,Ke(fe,{brighter(n12){return n12=n12==null?Ae:Math.pow(Ae,n12),new xe(this.h,this.s,this.l*n12,this.opacity)},darker(n12){return n12=n12==null?Se:Math.pow(Se,n12),new xe(this.h,this.s,this.l*n12,this.opacity)},rgb(){var n12=isNaN(this.h)?0:(this.h+120)*Do,e=+this.l,t=isNaN(this.s)?0:this.s*e*(1-e),i=Math.cos(n12),o=Math.sin(n12);return new Z(255*(e+t*(To*i+di*o)),255*(e+t*(ci*i+yt*o)),255*(e+t*(We*i)),this.opacity)}}));var hi=h(n12=>()=>n12,"constant$1");function Bo(n12,e){return function(t){return n12+t*e}}h(Bo,"linear");function $a(n12,e,t){return n12=Math.pow(n12,t),e=Math.pow(e,t)-n12,t=1/t,function(i){return Math.pow(n12+i*e,t)}}h($a,"exponential");function Ca(n12,e){var t=e-n12;return t?Bo(n12,t>180||t<-180?t-360*Math.round(t/360):t):hi(isNaN(n12)?e:n12)}h(Ca,"hue$1");function ka(n12){return(n12=+n12)==1?Fe:function(e,t){return t-e?$a(e,t,n12):hi(isNaN(e)?t:e)}}h(ka,"gamma");function Fe(n12,e){var t=e-n12;return t?Bo(n12,t):hi(isNaN(n12)?e:n12)}h(Fe,"nogamma");var Gi=h(function n(e){var t=ka(e);function i(o,r){var a=t((o=Vt(o)).r,(r=Vt(r)).r),s=t(o.g,r.g),l=t(o.b,r.b),d=Fe(o.opacity,r.opacity);return function(c){return o.r=a(c),o.g=s(c),o.b=l(c),o.opacity=d(c),o+""}}return h(i,"rgb"),i.gamma=n,i},"rgbGamma")(1);function ge(n12,e){return n12=+n12,e=+e,function(t){return n12*(1-t)+e*t}}h(ge,"number");var Yt=/[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g,Rt=new RegExp(Yt.source,"g");function Da(n12){return function(){return n12}}h(Da,"zero");function Fa(n12){return function(e){return n12(e)+""}}h(Fa,"one");function Ma(n12,e){var t=Yt.lastIndex=Rt.lastIndex=0,i,o,r,a=-1,s=[],l=[];for(n12=n12+"",e=e+"";(i=Yt.exec(n12))&&(o=Rt.exec(e));)(r=o.index)>t&&(r=e.slice(t,r),s[a]?s[a]+=r:s[++a]=r),(i=i[0])===(o=o[0])?s[a]?s[a]+=o:s[++a]=o:(s[++a]=null,l.push({i:a,x:ge(i,o)})),t=Rt.lastIndex;return t<e.length&&(r=e.slice(t),s[a]?s[a]+=r:s[++a]=r),s.length<2?l[0]?Fa(l[0].x):Da(e):(e=l.length,function(d){for(var c=0,u;c<e;++c)s[(u=l[c]).i]=u.x(d);return s.join("")})}h(Ma,"string");var ji=180/Math.PI,Xt={translateX:0,translateY:0,rotate:0,skewX:0,scaleX:1,scaleY:1};function Uo(n12,e,t,i,o,r){var a,s,l;return(a=Math.sqrt(n12*n12+e*e))&&(n12/=a,e/=a),(l=n12*t+e*i)&&(t-=n12*l,i-=e*l),(s=Math.sqrt(t*t+i*i))&&(t/=s,i/=s,l/=s),n12*i<e*t&&(n12=-n12,e=-e,l=-l,a=-a),{translateX:o,translateY:r,rotate:Math.atan2(e,n12)*ji,skewX:Math.atan(l)*ji,scaleX:a,scaleY:s}}h(Uo,"decompose");var tt;function Aa(n12){const e=new(typeof DOMMatrix=="function"?DOMMatrix:WebKitCSSMatrix)(n12+"");return e.isIdentity?Xt:Uo(e.a,e.b,e.c,e.d,e.e,e.f)}h(Aa,"parseCss");function Pa(n12){return n12==null||(tt||(tt=document.createElementNS("http://www.w3.org/2000/svg","g")),tt.setAttribute("transform",n12),!(n12=tt.transform.baseVal.consolidate()))?Xt:(n12=n12.matrix,Uo(n12.a,n12.b,n12.c,n12.d,n12.e,n12.f))}h(Pa,"parseSvg");function qo(n12,e,t,i){function o(d){return d.length?d.pop()+" ":""}h(o,"pop");function r(d,c,u,p,m,_){if(d!==u||c!==p){var v=m.push("translate(",null,e,null,t);_.push({i:v-4,x:ge(d,u)},{i:v-2,x:ge(c,p)})}else(u||p)&&m.push("translate("+u+e+p+t)}h(r,"translate");function a(d,c,u,p){d!==c?(d-c>180?c+=360:c-d>180&&(d+=360),p.push({i:u.push(o(u)+"rotate(",null,i)-2,x:ge(d,c)})):c&&u.push(o(u)+"rotate("+c+i)}h(a,"rotate");function s(d,c,u,p){d!==c?p.push({i:u.push(o(u)+"skewX(",null,i)-2,x:ge(d,c)}):c&&u.push(o(u)+"skewX("+c+i)}h(s,"skewX");function l(d,c,u,p,m,_){if(d!==u||c!==p){var v=m.push(o(m)+"scale(",null,",",null,")");_.push({i:v-4,x:ge(d,u)},{i:v-2,x:ge(c,p)})}else(u!==1||p!==1)&&m.push(o(m)+"scale("+u+","+p+")")}return h(l,"scale"),function(d,c){var u=[],p=[];return d=n12(d),c=n12(c),r(d.translateX,d.translateY,c.translateX,c.translateY,u,p),a(d.rotate,c.rotate,u,p),s(d.skewX,c.skewX,u,p),l(d.scaleX,d.scaleY,c.scaleX,c.scaleY,u,p),d=c=null,function(m){for(var _=-1,v=p.length,w;++_<v;)u[(w=p[_]).i]=w.x(m);return u.join("")}}}h(qo,"interpolateTransform");var La=qo(Aa,"px, ","px)","deg)"),za=qo(Pa,", ",")",")"),Ea=1e-12;function Zi(n12){return((n12=Math.exp(n12))+1/n12)/2}h(Zi,"cosh");function Ra(n12){return((n12=Math.exp(n12))-1/n12)/2}h(Ra,"sinh");function Ta(n12){return((n12=Math.exp(2*n12))-1)/(n12+1)}h(Ta,"tanh");var Ba=h(function n2(e,t,i){function o(r,a){var s=r[0],l=r[1],d=r[2],c=a[0],u=a[1],p=a[2],m=c-s,_=u-l,v=m*m+_*_,w,y;if(v<Ea)y=Math.log(p/d)/e,w=h(function(C){return[s+C*m,l+C*_,d*Math.exp(e*C*y)]},"i");else{var x=Math.sqrt(v),$=(p*p-d*d+i*v)/(2*d*t*x),k=(p*p-d*d-i*v)/(2*p*t*x),M=Math.log(Math.sqrt($*$+1)-$),P=Math.log(Math.sqrt(k*k+1)-k);y=(P-M)/e,w=h(function(C){var E=C*y,I=Zi(M),D=d/(t*x)*(I*Ta(e*E+M)-Ra(M));return[s+D*m,l+D*_,d*I/Zi(e*E+M)]},"i")}return w.duration=Math.abs(y)*1e3*e/Math.SQRT2,w}return h(o,"zoom"),o.rho=function(r){var a=Math.max(.001,+r),s=a*a,l=s*s;return n2(a,s,l)},o},"zoomRho")(Math.SQRT2,2,4);function Io(n12){return h(function e(t){t=+t;function i(o,r){var a=n12((o=Wt(o)).h,(r=Wt(r)).h),s=Fe(o.s,r.s),l=Fe(o.l,r.l),d=Fe(o.opacity,r.opacity);return function(c){return o.h=a(c),o.s=s(c),o.l=l(Math.pow(c,t)),o.opacity=d(c),o+""}}return h(i,"cubehelix"),i.gamma=e,i},"cubehelixGamma")(1)}h(Io,"cubehelix");Io(Ca);Io(Fe);var Pe=0,qe=0,Re=0,No=1e3,ut,Ie,pt=0,$e=0,wt=0,Ye=typeof performance=="object"&&performance.now?performance:Date,Oo=typeof window=="object"&&window.requestAnimationFrame?window.requestAnimationFrame.bind(window):function(n12){setTimeout(n12,17)};function ui(){return $e||(Oo(Ua),$e=Ye.now()+wt)}h(ui,"now");function Ua(){$e=0}h(Ua,"clearNow");function gt(){this._call=this._time=this._next=null}h(gt,"Timer");gt.prototype=Ho.prototype={constructor:gt,restart:h(function(n12,e,t){if(typeof n12!="function")throw new TypeError("callback is not a function");t=(t==null?ui():+t)+(e==null?0:+e),!this._next&&Ie!==this&&(Ie?Ie._next=this:ut=this,Ie=this),this._call=n12,this._time=t,Gt()},"restart"),stop:h(function(){this._call&&(this._call=null,this._time=1/0,Gt())},"stop")};function Ho(n12,e,t){var i=new gt;return i.restart(n12,e,t),i}h(Ho,"timer");function qa(){ui(),++Pe;for(var n12=ut,e;n12;)(e=$e-n12._time)>=0&&n12._call.call(void 0,e),n12=n12._next;--Pe}h(qa,"timerFlush");function Ki(){$e=(pt=Ye.now())+wt,Pe=qe=0;try{qa()}finally{Pe=0,Na(),$e=0}}h(Ki,"wake");function Ia(){var n12=Ye.now(),e=n12-pt;e>No&&(wt-=e,pt=n12)}h(Ia,"poke");function Na(){for(var n12,e=ut,t,i=1/0;e;)e._call?(i>e._time&&(i=e._time),n12=e,e=e._next):(t=e._next,e._next=null,e=n12?n12._next=t:ut=t);Ie=n12,Gt(i)}h(Na,"nap");function Gt(n12){if(!Pe){qe&&(qe=clearTimeout(qe));var e=n12-$e;e>24?(n12<1/0&&(qe=setTimeout(Ki,Math.ceil(n12-Ye.now()-wt)+1)),Re&&(Re=clearInterval(Re))):(Re||(pt=Ye.now(),Re=setInterval(Ia,No)),Pe=1,Oo(Ki))}}h(Gt,"sleep");function Ji(n12,e,t){var i=new gt;return e=e==null?0:+e,i.restart(o=>{i.stop(),n12(o+e)},e,t),i}h(Ji,"timeout");function Oa(n12){return((n12*=2)<=1?n12*n12*n12:(n12-=2)*n12*n12+2)/2}h(Oa,"cubicInOut");var pi=3;h(function n3(e){e=+e;function t(i){return Math.pow(i,e)}return h(t,"polyIn"),t.exponent=n3,t},"custom")(pi);h(function n4(e){e=+e;function t(i){return 1-Math.pow(1-i,e)}return h(t,"polyOut"),t.exponent=n4,t},"custom")(pi);h(function n5(e){e=+e;function t(i){return((i*=2)<=1?Math.pow(i,e):2-Math.pow(2-i,e))/2}return h(t,"polyInOut"),t.exponent=n5,t},"custom")(pi);function mt(n12){return(Math.pow(2,-10*n12)-.0009765625)*1.0009775171065494}h(mt,"tpmt");var gi=1.70158;h(function n6(e){e=+e;function t(i){return(i=+i)*i*(e*(i-1)+i)}return h(t,"backIn"),t.overshoot=n6,t},"custom")(gi);h(function n7(e){e=+e;function t(i){return--i*i*((i+1)*e+i)+1}return h(t,"backOut"),t.overshoot=n7,t},"custom")(gi);h(function n8(e){e=+e;function t(i){return((i*=2)<1?i*i*((e+1)*i-e):(i-=2)*i*((e+1)*i+e)+2)/2}return h(t,"backInOut"),t.overshoot=n8,t},"custom")(gi);var Le=2*Math.PI,mi=1,fi=.3;h(function n9(e,t){var i=Math.asin(1/(e=Math.max(1,e)))*(t/=Le);function o(r){return e*mt(- --r)*Math.sin((i-r)/t)}return h(o,"elasticIn"),o.amplitude=function(r){return n9(r,t*Le)},o.period=function(r){return n9(e,r)},o},"custom")(mi,fi);h(function n10(e,t){var i=Math.asin(1/(e=Math.max(1,e)))*(t/=Le);function o(r){return 1-e*mt(r=+r)*Math.sin((r+i)/t)}return h(o,"elasticOut"),o.amplitude=function(r){return n10(r,t*Le)},o.period=function(r){return n10(e,r)},o},"custom")(mi,fi);h(function n11(e,t){var i=Math.asin(1/(e=Math.max(1,e)))*(t/=Le);function o(r){return((r=r*2-1)<0?e*mt(-r)*Math.sin((i-r)/t):2-e*mt(r)*Math.sin((i+r)/t))/2}return h(o,"elasticInOut"),o.amplitude=function(r){return n11(r,t*Le)},o.period=function(r){return n11(e,r)},o},"custom")(mi,fi);var Ha=ri("start","end","cancel","interrupt"),Va=[],Vo=0,Qi=1,jt=2,nt=3,eo=4,Zt=5,rt=6;function xt(n12,e,t,i,o,r){var a=n12.__transition;if(!a)n12.__transition={};else if(t in a)return;Wa(n12,t,{name:e,index:i,group:o,on:Ha,tween:Va,time:r.time,delay:r.delay,duration:r.duration,ease:r.ease,timer:null,state:Vo})}h(xt,"schedule");function _i(n12,e){var t=ne(n12,e);if(t.state>Vo)throw new Error("too late; already scheduled");return t}h(_i,"init");function le(n12,e){var t=ne(n12,e);if(t.state>nt)throw new Error("too late; already running");return t}h(le,"set");function ne(n12,e){var t=n12.__transition;if(!t||!(t=t[e]))throw new Error("transition not found");return t}h(ne,"get");function Wa(n12,e,t){var i=n12.__transition,o;i[e]=t,t.timer=Ho(r,0,t.time);function r(d){t.state=Qi,t.timer.restart(a,t.delay,t.time),t.delay<=d&&a(d-t.delay)}h(r,"schedule");function a(d){var c,u,p,m;if(t.state!==Qi)return l();for(c in i)if(m=i[c],m.name===t.name){if(m.state===nt)return Ji(a);m.state===eo?(m.state=rt,m.timer.stop(),m.on.call("interrupt",n12,n12.__data__,m.index,m.group),delete i[c]):+c<e&&(m.state=rt,m.timer.stop(),m.on.call("cancel",n12,n12.__data__,m.index,m.group),delete i[c])}if(Ji(function(){t.state===nt&&(t.state=eo,t.timer.restart(s,t.delay,t.time),s(d))}),t.state=jt,t.on.call("start",n12,n12.__data__,t.index,t.group),t.state===jt){for(t.state=nt,o=new Array(p=t.tween.length),c=0,u=-1;c<p;++c)(m=t.tween[c].value.call(n12,n12.__data__,t.index,t.group))&&(o[++u]=m);o.length=u+1}}h(a,"start");function s(d){for(var c=d<t.duration?t.ease.call(null,d/t.duration):(t.timer.restart(l),t.state=Zt,1),u=-1,p=o.length;++u<p;)o[u].call(n12,c);t.state===Zt&&(t.on.call("end",n12,n12.__data__,t.index,t.group),l())}h(s,"tick");function l(){t.state=rt,t.timer.stop(),delete i[e];for(var d in i)return;delete n12.__transition}h(l,"stop")}h(Wa,"create");function at(n12,e){var t=n12.__transition,i,o,r=true,a;if(t){e=e==null?null:e+"";for(a in t){if((i=t[a]).name!==e){r=false;continue}o=i.state>jt&&i.state<Zt,i.state=rt,i.timer.stop(),i.on.call(o?"interrupt":"cancel",n12,n12.__data__,i.index,i.group),delete t[a]}r&&delete n12.__transition}}h(at,"interrupt");function Ya(n12){return this.each(function(){at(this,n12)})}h(Ya,"selection_interrupt");function Xa(n12,e){var t,i;return function(){var o=le(this,n12),r=o.tween;if(r!==t){i=t=r;for(var a=0,s=i.length;a<s;++a)if(i[a].name===e){i=i.slice(),i.splice(a,1);break}}o.tween=i}}h(Xa,"tweenRemove");function Ga(n12,e,t){var i,o;if(typeof t!="function")throw new Error;return function(){var r=le(this,n12),a=r.tween;if(a!==i){o=(i=a).slice();for(var s={name:e,value:t},l=0,d=o.length;l<d;++l)if(o[l].name===e){o[l]=s;break}l===d&&o.push(s)}r.tween=o}}h(Ga,"tweenFunction");function ja(n12,e){var t=this._id;if(n12+="",arguments.length<2){for(var i=ne(this.node(),t).tween,o=0,r=i.length,a;o<r;++o)if((a=i[o]).name===n12)return a.value;return null}return this.each((e==null?Xa:Ga)(t,n12,e))}h(ja,"transition_tween");function vi(n12,e,t){var i=n12._id;return n12.each(function(){var o=le(this,i);(o.value||(o.value={}))[e]=t.apply(this,arguments)}),function(o){return ne(o,i).value[e]}}h(vi,"tweenValue");function Wo(n12,e){var t;return(typeof e=="number"?ge:e instanceof Ve?Gi:(t=Ve(e))?(e=t,Gi):Ma)(n12,e)}h(Wo,"interpolate");function Za(n12){return function(){this.removeAttribute(n12)}}h(Za,"attrRemove");function Ka(n12){return function(){this.removeAttributeNS(n12.space,n12.local)}}h(Ka,"attrRemoveNS");function Ja(n12,e,t){var i,o=t+"",r;return function(){var a=this.getAttribute(n12);return a===o?null:a===i?r:r=e(i=a,t)}}h(Ja,"attrConstant");function Qa(n12,e,t){var i,o=t+"",r;return function(){var a=this.getAttributeNS(n12.space,n12.local);return a===o?null:a===i?r:r=e(i=a,t)}}h(Qa,"attrConstantNS");function es(n12,e,t){var i,o,r;return function(){var a,s=t(this),l;return s==null?void this.removeAttribute(n12):(a=this.getAttribute(n12),l=s+"",a===l?null:a===i&&l===o?r:(o=l,r=e(i=a,s)))}}h(es,"attrFunction");function ts(n12,e,t){var i,o,r;return function(){var a,s=t(this),l;return s==null?void this.removeAttributeNS(n12.space,n12.local):(a=this.getAttributeNS(n12.space,n12.local),l=s+"",a===l?null:a===i&&l===o?r:(o=l,r=e(i=a,s)))}}h(ts,"attrFunctionNS");function is(n12,e){var t=bt(n12),i=t==="transform"?za:Wo;return this.attrTween(n12,typeof e=="function"?(t.local?ts:es)(t,i,vi(this,"attr."+n12,e)):e==null?(t.local?Ka:Za)(t):(t.local?Qa:Ja)(t,i,e))}h(is,"transition_attr");function os(n12,e){return function(t){this.setAttribute(n12,e.call(this,t))}}h(os,"attrInterpolate");function ns(n12,e){return function(t){this.setAttributeNS(n12.space,n12.local,e.call(this,t))}}h(ns,"attrInterpolateNS");function rs(n12,e){var t,i;function o(){var r=e.apply(this,arguments);return r!==i&&(t=(i=r)&&ns(n12,r)),t}return h(o,"tween"),o._value=e,o}h(rs,"attrTweenNS");function as(n12,e){var t,i;function o(){var r=e.apply(this,arguments);return r!==i&&(t=(i=r)&&os(n12,r)),t}return h(o,"tween"),o._value=e,o}h(as,"attrTween");function ss(n12,e){var t="attr."+n12;if(arguments.length<2)return(t=this.tween(t))&&t._value;if(e==null)return this.tween(t,null);if(typeof e!="function")throw new Error;var i=bt(n12);return this.tween(t,(i.local?rs:as)(i,e))}h(ss,"transition_attrTween");function ls(n12,e){return function(){_i(this,n12).delay=+e.apply(this,arguments)}}h(ls,"delayFunction");function ds(n12,e){return e=+e,function(){_i(this,n12).delay=e}}h(ds,"delayConstant");function cs(n12){var e=this._id;return arguments.length?this.each((typeof n12=="function"?ls:ds)(e,n12)):ne(this.node(),e).delay}h(cs,"transition_delay");function hs(n12,e){return function(){le(this,n12).duration=+e.apply(this,arguments)}}h(hs,"durationFunction");function us(n12,e){return e=+e,function(){le(this,n12).duration=e}}h(us,"durationConstant");function ps(n12){var e=this._id;return arguments.length?this.each((typeof n12=="function"?hs:us)(e,n12)):ne(this.node(),e).duration}h(ps,"transition_duration");function gs(n12,e){if(typeof e!="function")throw new Error;return function(){le(this,n12).ease=e}}h(gs,"easeConstant");function ms(n12){var e=this._id;return arguments.length?this.each(gs(e,n12)):ne(this.node(),e).ease}h(ms,"transition_ease");function fs(n12,e){return function(){var t=e.apply(this,arguments);if(typeof t!="function")throw new Error;le(this,n12).ease=t}}h(fs,"easeVarying");function _s(n12){if(typeof n12!="function")throw new Error;return this.each(fs(this._id,n12))}h(_s,"transition_easeVarying");function vs(n12){typeof n12!="function"&&(n12=fo(n12));for(var e=this._groups,t=e.length,i=new Array(t),o=0;o<t;++o)for(var r=e[o],a=r.length,s=i[o]=[],l,d=0;d<a;++d)(l=r[d])&&n12.call(l,l.__data__,d,r)&&s.push(l);return new pe(i,this._parents,this._name,this._id)}h(vs,"transition_filter");function bs(n12){if(n12._id!==this._id)throw new Error;for(var e=this._groups,t=n12._groups,i=e.length,o=t.length,r=Math.min(i,o),a=new Array(i),s=0;s<r;++s)for(var l=e[s],d=t[s],c=l.length,u=a[s]=new Array(c),p,m=0;m<c;++m)(p=l[m]||d[m])&&(u[m]=p);for(;s<i;++s)a[s]=e[s];return new pe(a,this._parents,this._name,this._id)}h(bs,"transition_merge");function ys(n12){return(n12+"").trim().split(/^|\s+/).every(function(e){var t=e.indexOf(".");return t>=0&&(e=e.slice(0,t)),!e||e==="start"})}h(ys,"start");function ws(n12,e,t){var i,o,r=ys(e)?_i:le;return function(){var a=r(this,n12),s=a.on;s!==i&&(o=(i=s).copy()).on(e,t),a.on=o}}h(ws,"onFunction");function xs(n12,e){var t=this._id;return arguments.length<2?ne(this.node(),t).on.on(n12):this.each(ws(t,n12,e))}h(xs,"transition_on");function Ss(n12){return function(){var e=this.parentNode;for(var t in this.__transition)if(+t!==n12)return;e&&e.removeChild(this)}}h(Ss,"removeFunction");function $s(){return this.on("end.remove",Ss(this._id))}h($s,"transition_remove");function Cs(n12){var e=this._name,t=this._id;typeof n12!="function"&&(n12=ai(n12));for(var i=this._groups,o=i.length,r=new Array(o),a=0;a<o;++a)for(var s=i[a],l=s.length,d=r[a]=new Array(l),c,u,p=0;p<l;++p)(c=s[p])&&(u=n12.call(c,c.__data__,p,s))&&("__data__"in c&&(u.__data__=c.__data__),d[p]=u,xt(d[p],e,t,p,d,ne(c,t)));return new pe(r,this._parents,e,t)}h(Cs,"transition_select");function ks(n12){var e=this._name,t=this._id;typeof n12!="function"&&(n12=mo(n12));for(var i=this._groups,o=i.length,r=[],a=[],s=0;s<o;++s)for(var l=i[s],d=l.length,c,u=0;u<d;++u)if(c=l[u]){for(var p=n12.call(c,c.__data__,u,l),m,_=ne(c,t),v=0,w=p.length;v<w;++v)(m=p[v])&&xt(m,e,t,v,p,_);r.push(p),a.push(c)}return new pe(r,a,e,t)}h(ks,"transition_selectAll");var Ds=Ze.prototype.constructor;function Fs(){return new Ds(this._groups,this._parents)}h(Fs,"transition_selection");function Ms(n12,e){var t,i,o;return function(){var r=Me(this,n12),a=(this.style.removeProperty(n12),Me(this,n12));return r===a?null:r===t&&a===i?o:o=e(t=r,i=a)}}h(Ms,"styleNull");function Yo(n12){return function(){this.style.removeProperty(n12)}}h(Yo,"styleRemove");function As(n12,e,t){var i,o=t+"",r;return function(){var a=Me(this,n12);return a===o?null:a===i?r:r=e(i=a,t)}}h(As,"styleConstant");function Ps(n12,e,t){var i,o,r;return function(){var a=Me(this,n12),s=t(this),l=s+"";return s==null&&(l=s=(this.style.removeProperty(n12),Me(this,n12))),a===l?null:a===i&&l===o?r:(o=l,r=e(i=a,s))}}h(Ps,"styleFunction");function Ls(n12,e){var t,i,o,r="style."+e,a="end."+r,s;return function(){var l=le(this,n12),d=l.on,c=l.value[r]==null?s||(s=Yo(e)):void 0;(d!==t||o!==c)&&(i=(t=d).copy()).on(a,o=c),l.on=i}}h(Ls,"styleMaybeRemove");function zs(n12,e,t){var i=(n12+="")=="transform"?La:Wo;return e==null?this.styleTween(n12,Ms(n12,i)).on("end.style."+n12,Yo(n12)):typeof e=="function"?this.styleTween(n12,Ps(n12,i,vi(this,"style."+n12,e))).each(Ls(this._id,n12)):this.styleTween(n12,As(n12,i,e),t).on("end.style."+n12,null)}h(zs,"transition_style");function Es(n12,e,t){return function(i){this.style.setProperty(n12,e.call(this,i),t)}}h(Es,"styleInterpolate");function Rs(n12,e,t){var i,o;function r(){var a=e.apply(this,arguments);return a!==o&&(i=(o=a)&&Es(n12,a,t)),i}return h(r,"tween"),r._value=e,r}h(Rs,"styleTween");function Ts(n12,e,t){var i="style."+(n12+="");if(arguments.length<2)return(i=this.tween(i))&&i._value;if(e==null)return this.tween(i,null);if(typeof e!="function")throw new Error;return this.tween(i,Rs(n12,e,t??""))}h(Ts,"transition_styleTween");function Bs(n12){return function(){this.textContent=n12}}h(Bs,"textConstant");function Us(n12){return function(){var e=n12(this);this.textContent=e??""}}h(Us,"textFunction");function qs(n12){return this.tween("text",typeof n12=="function"?Us(vi(this,"text",n12)):Bs(n12==null?"":n12+""))}h(qs,"transition_text");function Is(n12){return function(e){this.textContent=n12.call(this,e)}}h(Is,"textInterpolate");function Ns(n12){var e,t;function i(){var o=n12.apply(this,arguments);return o!==t&&(e=(t=o)&&Is(o)),e}return h(i,"tween"),i._value=n12,i}h(Ns,"textTween");function Os(n12){var e="text";if(arguments.length<1)return(e=this.tween(e))&&e._value;if(n12==null)return this.tween(e,null);if(typeof n12!="function")throw new Error;return this.tween(e,Ns(n12))}h(Os,"transition_textTween");function Hs(){for(var n12=this._name,e=this._id,t=Xo(),i=this._groups,o=i.length,r=0;r<o;++r)for(var a=i[r],s=a.length,l,d=0;d<s;++d)if(l=a[d]){var c=ne(l,e);xt(l,n12,t,d,a,{time:c.time+c.delay+c.duration,delay:0,duration:c.duration,ease:c.ease})}return new pe(i,this._parents,n12,t)}h(Hs,"transition_transition");function Vs(){var n12,e,t=this,i=t._id,o=t.size();return new Promise(function(r,a){var s={value:a},l={value:h(function(){--o===0&&r()},"value")};t.each(function(){var d=le(this,i),c=d.on;c!==n12&&(e=(n12=c).copy(),e._.cancel.push(s),e._.interrupt.push(s),e._.end.push(l)),d.on=e}),o===0&&r()})}h(Vs,"transition_end");var Ws=0;function pe(n12,e,t,i){this._groups=n12,this._parents=e,this._name=t,this._id=i}h(pe,"Transition");function Xo(){return++Ws}h(Xo,"newId");var ce=Ze.prototype;pe.prototype={constructor:pe,select:Cs,selectAll:ks,selectChild:ce.selectChild,selectChildren:ce.selectChildren,filter:vs,merge:bs,selection:Fs,transition:Hs,call:ce.call,nodes:ce.nodes,node:ce.node,size:ce.size,empty:ce.empty,each:ce.each,on:xs,attr:is,attrTween:ss,style:zs,styleTween:Ts,text:qs,textTween:Os,remove:$s,tween:ja,delay:cs,duration:ps,ease:ms,easeVarying:_s,end:Vs,[Symbol.iterator]:ce[Symbol.iterator]};var Ys={time:null,delay:0,duration:250,ease:Oa};function Xs(n12,e){for(var t;!(t=n12.__transition)||!(t=t[e]);)if(!(n12=n12.parentNode))throw new Error(`transition ${e} not found`);return t}h(Xs,"inherit");function Gs(n12){var e,t;n12 instanceof pe?(e=n12._id,n12=n12._name):(e=Xo(),(t=Ys).time=ui(),n12=n12==null?null:n12+"");for(var i=this._groups,o=i.length,r=0;r<o;++r)for(var a=i[r],s=a.length,l,d=0;d<s;++d)(l=a[d])&&xt(l,n12,e,d,a,t||Xs(l,e));return new pe(i,this._parents,n12,e)}h(Gs,"selection_transition");Ze.prototype.interrupt=Ya;Ze.prototype.transition=Gs;var it=h(n12=>()=>n12,"constant");function js(n12,{sourceEvent:e,target:t,transform:i,dispatch:o}){Object.defineProperties(this,{type:{value:n12,enumerable:true,configurable:true},sourceEvent:{value:e,enumerable:true,configurable:true},target:{value:t,enumerable:true,configurable:true},transform:{value:i,enumerable:true,configurable:true},_:{value:o}})}h(js,"ZoomEvent");function ue(n12,e,t){this.k=n12,this.x=e,this.y=t}h(ue,"Transform");ue.prototype={constructor:ue,scale:h(function(n12){return n12===1?this:new ue(this.k*n12,this.x,this.y)},"scale"),translate:h(function(n12,e){return n12===0&e===0?this:new ue(this.k,this.x+this.k*n12,this.y+this.k*e)},"translate"),apply:h(function(n12){return[n12[0]*this.k+this.x,n12[1]*this.k+this.y]},"apply"),applyX:h(function(n12){return n12*this.k+this.x},"applyX"),applyY:h(function(n12){return n12*this.k+this.y},"applyY"),invert:h(function(n12){return[(n12[0]-this.x)/this.k,(n12[1]-this.y)/this.k]},"invert"),invertX:h(function(n12){return(n12-this.x)/this.k},"invertX"),invertY:h(function(n12){return(n12-this.y)/this.k},"invertY"),rescaleX:h(function(n12){return n12.copy().domain(n12.range().map(this.invertX,this).map(n12.invert,n12))},"rescaleX"),rescaleY:h(function(n12){return n12.copy().domain(n12.range().map(this.invertY,this).map(n12.invert,n12))},"rescaleY"),toString:h(function(){return"translate("+this.x+","+this.y+") scale("+this.k+")"},"toString")};var Ne=new ue(1,0,0);ue.prototype;function Tt(n12){n12.stopImmediatePropagation()}h(Tt,"nopropagation");function Te(n12){n12.preventDefault(),n12.stopImmediatePropagation()}h(Te,"noevent");function Zs(n12){return(!n12.ctrlKey||n12.type==="wheel")&&!n12.button}h(Zs,"defaultFilter");function Ks(){var n12=this;return n12 instanceof SVGElement?(n12=n12.ownerSVGElement||n12,n12.hasAttribute("viewBox")?(n12=n12.viewBox.baseVal,[[n12.x,n12.y],[n12.x+n12.width,n12.y+n12.height]]):[[0,0],[n12.width.baseVal.value,n12.height.baseVal.value]]):[[0,0],[n12.clientWidth,n12.clientHeight]]}h(Ks,"defaultExtent");function to(){return this.__zoom||Ne}h(to,"defaultTransform");function Js(n12){return-n12.deltaY*(n12.deltaMode===1?.05:n12.deltaMode?1:.002)*(n12.ctrlKey?10:1)}h(Js,"defaultWheelDelta");function Qs(){return navigator.maxTouchPoints||"ontouchstart"in this}h(Qs,"defaultTouchable");function el(n12,e,t){var i=n12.invertX(e[0][0])-t[0][0],o=n12.invertX(e[1][0])-t[1][0],r=n12.invertY(e[0][1])-t[0][1],a=n12.invertY(e[1][1])-t[1][1];return n12.translate(o>i?(i+o)/2:Math.min(0,i)||Math.max(0,o),a>r?(r+a)/2:Math.min(0,r)||Math.max(0,a))}h(el,"defaultConstrain");function tl(){var n12=Zs,e=Ks,t=el,i=Js,o=Qs,r=[0,1/0],a=[[-1/0,-1/0],[1/0,1/0]],s=250,l=Ba,d=ri("start","zoom","end"),c,u,p,m=500,_=150,v=0,w=10;function y(b){b.property("__zoom",to).on("wheel.zoom",E,{passive:false}).on("mousedown.zoom",I).on("dblclick.zoom",D).filter(o).on("touchstart.zoom",L).on("touchmove.zoom",B).on("touchend.zoom touchcancel.zoom",z).style("-webkit-tap-highlight-color","rgba(0,0,0,0)")}h(y,"zoom"),y.transform=function(b,F,S,A){var R=b.selection?b.selection():b;R.property("__zoom",to),b!==R?M(b,F,S,A):R.interrupt().each(function(){P(this,arguments).event(A).start().zoom(null,typeof F=="function"?F.apply(this,arguments):F).end()})},y.scaleBy=function(b,F,S,A){y.scaleTo(b,function(){var R=this.__zoom.k,U=typeof F=="function"?F.apply(this,arguments):F;return R*U},S,A)},y.scaleTo=function(b,F,S,A){y.transform(b,function(){var R=e.apply(this,arguments),U=this.__zoom,q=S==null?k(R):typeof S=="function"?S.apply(this,arguments):S,N=U.invert(q),O=typeof F=="function"?F.apply(this,arguments):F;return t($(x(U,O),q,N),R,a)},S,A)},y.translateBy=function(b,F,S,A){y.transform(b,function(){return t(this.__zoom.translate(typeof F=="function"?F.apply(this,arguments):F,typeof S=="function"?S.apply(this,arguments):S),e.apply(this,arguments),a)},null,A)},y.translateTo=function(b,F,S,A,R){y.transform(b,function(){var U=e.apply(this,arguments),q=this.__zoom,N=A==null?k(U):typeof A=="function"?A.apply(this,arguments):A;return t(Ne.translate(N[0],N[1]).scale(q.k).translate(typeof F=="function"?-F.apply(this,arguments):-F,typeof S=="function"?-S.apply(this,arguments):-S),U,a)},A,R)};function x(b,F){return F=Math.max(r[0],Math.min(r[1],F)),F===b.k?b:new ue(F,b.x,b.y)}h(x,"scale");function $(b,F,S){var A=F[0]-S[0]*b.k,R=F[1]-S[1]*b.k;return A===b.x&&R===b.y?b:new ue(b.k,A,R)}h($,"translate");function k(b){return[(+b[0][0]+ +b[1][0])/2,(+b[0][1]+ +b[1][1])/2]}h(k,"centroid");function M(b,F,S,A){b.on("start.zoom",function(){P(this,arguments).event(A).start()}).on("interrupt.zoom end.zoom",function(){P(this,arguments).event(A).end()}).tween("zoom",function(){var R=this,U=arguments,q=P(R,U).event(A),N=e.apply(R,U),O=S==null?k(N):typeof S=="function"?S.apply(R,U):S,G=Math.max(N[1][0]-N[0][0],N[1][1]-N[0][1]),V=R.__zoom,X=typeof F=="function"?F.apply(R,U):F,H=l(V.invert(O).concat(G/V.k),X.invert(O).concat(G/X.k));return function(Y){if(Y===1)Y=X;else{var j=H(Y),te=G/j[2];Y=new ue(te,O[0]-j[0]*te,O[1]-j[1]*te)}q.zoom(null,Y)}})}h(M,"schedule");function P(b,F,S){return!S&&b.__zooming||new C(b,F)}h(P,"gesture");function C(b,F){this.that=b,this.args=F,this.active=0,this.sourceEvent=null,this.extent=e.apply(b,F),this.taps=0}h(C,"Gesture"),C.prototype={event:h(function(b){return b&&(this.sourceEvent=b),this},"event"),start:h(function(){return++this.active===1&&(this.that.__zooming=this,this.emit("start")),this},"start"),zoom:h(function(b,F){return this.mouse&&b!=="mouse"&&(this.mouse[1]=F.invert(this.mouse[0])),this.touch0&&b!=="touch"&&(this.touch0[1]=F.invert(this.touch0[0])),this.touch1&&b!=="touch"&&(this.touch1[1]=F.invert(this.touch1[0])),this.that.__zoom=F,this.emit("zoom"),this},"zoom"),end:h(function(){return--this.active===0&&(delete this.that.__zooming,this.emit("end")),this},"end"),emit:h(function(b){var F=Q(this.that).datum();d.call(b,this.that,new js(b,{sourceEvent:this.sourceEvent,target:y,transform:this.that.__zoom,dispatch:d}),F)},"emit")};function E(b,...F){if(!n12.apply(this,arguments))return;var S=P(this,F).event(b),A=this.__zoom,R=Math.max(r[0],Math.min(r[1],A.k*Math.pow(2,i.apply(this,arguments)))),U=be(b);if(S.wheel)(S.mouse[0][0]!==U[0]||S.mouse[0][1]!==U[1])&&(S.mouse[1]=A.invert(S.mouse[0]=U)),clearTimeout(S.wheel);else{if(A.k===R)return;S.mouse=[U,A.invert(U)],at(this),S.start()}Te(b),S.wheel=setTimeout(q,_),S.zoom("mouse",t($(x(A,R),S.mouse[0],S.mouse[1]),S.extent,a));function q(){S.wheel=null,S.end()}h(q,"wheelidled")}h(E,"wheeled");function I(b,...F){if(p||!n12.apply(this,arguments))return;var S=b.currentTarget,A=P(this,F,true).event(b),R=Q(b.view).on("mousemove.zoom",O,true).on("mouseup.zoom",G,true),U=be(b,S),q=b.clientX,N=b.clientY;aa(b.view),Tt(b),A.mouse=[U,this.__zoom.invert(U)],at(this),A.start();function O(V){if(Te(V),!A.moved){var X=V.clientX-q,H=V.clientY-N;A.moved=X*X+H*H>v}A.event(V).zoom("mouse",t($(A.that.__zoom,A.mouse[0]=be(V,S),A.mouse[1]),A.extent,a))}h(O,"mousemoved");function G(V){R.on("mousemove.zoom mouseup.zoom",null),sa(V.view,A.moved),Te(V),A.event(V).end()}h(G,"mouseupped")}h(I,"mousedowned");function D(b,...F){if(n12.apply(this,arguments)){var S=this.__zoom,A=be(b.changedTouches?b.changedTouches[0]:b,this),R=S.invert(A),U=S.k*(b.shiftKey?.5:2),q=t($(x(S,U),A,R),e.apply(this,F),a);Te(b),s>0?Q(this).transition().duration(s).call(M,q,A,b):Q(this).call(y.transform,q,A,b)}}h(D,"dblclicked");function L(b,...F){if(n12.apply(this,arguments)){var S=b.touches,A=S.length,R=P(this,F,b.changedTouches.length===A).event(b),U,q,N,O;for(Tt(b),q=0;q<A;++q)N=S[q],O=be(N,this),O=[O,this.__zoom.invert(O),N.identifier],R.touch0?!R.touch1&&R.touch0[2]!==O[2]&&(R.touch1=O,R.taps=0):(R.touch0=O,U=true,R.taps=1+!!c);c&&(c=clearTimeout(c)),U&&(R.taps<2&&(u=O[0],c=setTimeout(function(){c=null},m)),at(this),R.start())}}h(L,"touchstarted");function B(b,...F){if(this.__zooming){var S=P(this,F).event(b),A=b.changedTouches,R=A.length,U,q,N,O;for(Te(b),U=0;U<R;++U)q=A[U],N=be(q,this),S.touch0&&S.touch0[2]===q.identifier?S.touch0[0]=N:S.touch1&&S.touch1[2]===q.identifier&&(S.touch1[0]=N);if(q=S.that.__zoom,S.touch1){var G=S.touch0[0],V=S.touch0[1],X=S.touch1[0],H=S.touch1[1],Y=(Y=X[0]-G[0])*Y+(Y=X[1]-G[1])*Y,j=(j=H[0]-V[0])*j+(j=H[1]-V[1])*j;q=x(q,Math.sqrt(Y/j)),N=[(G[0]+X[0])/2,(G[1]+X[1])/2],O=[(V[0]+H[0])/2,(V[1]+H[1])/2]}else if(S.touch0)N=S.touch0[0],O=S.touch0[1];else return;S.zoom("touch",t($(q,N,O),S.extent,a))}}h(B,"touchmoved");function z(b,...F){if(this.__zooming){var S=P(this,F).event(b),A=b.changedTouches,R=A.length,U,q;for(Tt(b),p&&clearTimeout(p),p=setTimeout(function(){p=null},m),U=0;U<R;++U)q=A[U],S.touch0&&S.touch0[2]===q.identifier?delete S.touch0:S.touch1&&S.touch1[2]===q.identifier&&delete S.touch1;if(S.touch1&&!S.touch0&&(S.touch0=S.touch1,delete S.touch1),S.touch0)S.touch0[1]=this.__zoom.invert(S.touch0[0]);else if(S.end(),S.taps===2&&(q=be(q,this),Math.hypot(u[0]-q[0],u[1]-q[1])<w)){var N=Q(this).on("dblclick.zoom");N&&N.apply(this,arguments)}}}return h(z,"touchended"),y.wheelDelta=function(b){return arguments.length?(i=typeof b=="function"?b:it(+b),y):i},y.filter=function(b){return arguments.length?(n12=typeof b=="function"?b:it(!!b),y):n12},y.touchable=function(b){return arguments.length?(o=typeof b=="function"?b:it(!!b),y):o},y.extent=function(b){return arguments.length?(e=typeof b=="function"?b:it([[+b[0][0],+b[0][1]],[+b[1][0],+b[1][1]]]),y):e},y.scaleExtent=function(b){return arguments.length?(r[0]=+b[0],r[1]=+b[1],y):[r[0],r[1]]},y.translateExtent=function(b){return arguments.length?(a[0][0]=+b[0][0],a[1][0]=+b[1][0],a[0][1]=+b[0][1],a[1][1]=+b[1][1],y):[[a[0][0],a[0][1]],[a[1][0],a[1][1]]]},y.constrain=function(b){return arguments.length?(t=b,y):t},y.duration=function(b){return arguments.length?(s=+b,y):s},y.interpolate=function(b){return arguments.length?(l=b,y):l},y.on=function(){var b=d.on.apply(d,arguments);return b===d?y:b},y.clickDistance=function(b){return arguments.length?(v=(b=+b)*b,y):Math.sqrt(v)},y.tapDistance=function(b){return arguments.length?(w=+b,y):w},y}h(tl,"zoom");function il(n12,e,t,i=null){const o=e.querySelector(".preview-panel");if(!o)return null;const r=o.querySelector("lcards-msd-live-preview");if(!r)return null;const a=r.shadowRoot;if(!a)return null;const s=a.querySelector(".preview-card-container");if(!s)return null;const l=s.querySelector("lcards-msd-card");if(!l)return null;const d=l.shadowRoot||l.renderRoot;if(!d)return null;const c=d.querySelector("svg");if(!c)return null;const u=Ue(c);if(!u)return null;const{x:p,y:m,width:_,height:v}=u,w=c.getBoundingClientRect(),y=o.getBoundingClientRect(),x=_/w.width,$=v/w.height,k=Math.max(x,$),M=_/k,P=v/k,C=(w.width-M)/2,E=(w.height-P)/2,I=n12.clientX-y.left,D=n12.clientY-y.top,L=w.left-y.left,B=w.top-y.top,z=I-L-C,b=D-B-E,F=z*k+p,S=b*k+m;return{x:F,y:S}}h(il,"getPreviewCoordinatesFromMouseEvent");function io(n12,e,t,i){return[Math.round(n12/t)*t,Math.round(e/t)*t]}h(io,"snapToGrid");const ol=new Set(["hull_center","extremity_bow","extremity_stern","extremity_top","extremity_bottom","lateral_a","lateral_b"]);function nl(n12){const e={},t={};for(const[i,o]of Object.entries(n12))ol.has(i)?e[i]=o:t[i]=o;return{computed:e,harvested:t}}h(nl,"splitBaseSvgAnchorsBySource");function bi(n12,e){const t=n12.msd?.base_svg?.source;if(!t||!t.startsWith("builtin:"))return{};const i=e?.querySelector("lcards-msd-live-preview");if(!i)return{};const o=i.shadowRoot;if(!o)return{};const r=o.querySelector(".preview-card-container");if(!r)return{};const a=r.querySelector("lcards-msd-card");if(!a)return{};const s=a._msdPipeline?.getResolvedModel?.()?.anchors||{},l=n12.msd?.anchors||{},d={};for(const[c,u]of Object.entries(s))l[c]||(d[c]=u);return d}h(bi,"getBaseSvgAnchors");function Go(n12,e,t){if(g.debug("[MSDStudio] Resolving control position:",n12.id,"position:",n12.position,"anchor:",n12.anchor),n12.position&&Array.isArray(n12.position))return g.debug("[MSDStudio] Control has direct position:",n12.position),n12.position;if(n12.anchor){const i=e.msd?.anchors||{},o=bi(e,t),a={...i,...o}[n12.anchor];return g.debug("[MSDStudio] Control resolved from anchor:",n12.anchor,"→",a),a||null}return g.warn("[MSDStudio] Control has no position or anchor:",n12.id),null}h(Go,"resolveControlPosition");function rl(n12,e,t,i){const o=t.msd?.overlays||[],r=t.msd?.anchors||{},a=bi(t,i),s={...r,...a};if(s[n12])return s[n12];const l=o.find(d=>d.id===n12&&d.type==="control");if(l){const d=Go(l,t,i);if(!d)return null;const[c,u]=d,p=l.size||[100,100],[m,_]=p;if(!e||e==="center")return[c+m/2,u+_/2];switch(e){case"top":return[c+m/2,u];case"bottom":return[c+m/2,u+_];case"left":return[c,u+_/2];case"right":return[c+m,u+_/2];case"top-left":return[c,u];case"top-right":return[c+m,u];case"bottom-left":return[c,u+_];case"bottom-right":return[c+m,u+_];default:return[c+m/2,u+_/2]}}return null}h(rl,"resolvePositionWithSide");const al=vt`
    :host {
        display: block;
        color: var(--primary-text-color);
    }

    /* List item styled like ha-card but without transition:all or color inheritance issues */
    .list-item-card {
        background: var(--ha-card-background, var(--card-background-color, white));
        box-shadow: var(--ha-card-box-shadow, none);
        box-sizing: border-box;
        border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
        border-width: var(--ha-card-border-width, var(--ha-border-width-sm));
        border-style: solid;
        border-color: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
        padding: var(--ha-space-3);
        margin-bottom: var(--ha-space-2);
    }

    /* Locked control/shape overlay — its canvas hit-box is pointer-events:none
       (see _renderControlBboxItem/_renderShapeBboxItem), so this list row is
       the primary way to edit or unlock it; the dashed border/reduced opacity
       make locked items scannable at a glance. */
    .list-item-card.locked {
        opacity: 0.7;
        border-style: dashed;
    }

    /* Dialog Content */
    .dialog-content {
        display: flex;
        flex-direction: column;
        min-height: 70vh;
        max-height: 80vh;
        gap: 0;
    }

    /* Canvas Toolbar collapsed-state modifier (base .canvas-toolbar comes from studioDialogStyles) */
    .canvas-toolbar.collapsed {
        padding: 8px;
    }

    /* Zoom Level Display in Canvas Toolbar */
    .zoom-level-display {
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        color: white;
        padding: 0 8px;
        min-width: 52px;
        text-align: center;
        user-select: none;
        font-family: var(--lcars-font, var(--lcars-fallback-font, 'Antonio', sans-serif));
        letter-spacing: 0.5px;
    }

    /* Tab header icon button toggles - match canvas toolbar styling */
    ha-icon-button {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.1);
        border: 2px solid transparent;
        transition: all 0.2s;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        margin: 0;
        --ha-icon-button-size: 40px;
        --mdc-icon-size: 20px;
    }

    ha-icon-button:hover {
        background: rgba(255, 255, 255, 0.2);
        border-color: var(--primary-color);
    }

    ha-icon-button.active {
        background: var(--primary-color);
        border-color: var(--primary-color);
    }

    ha-icon-button ha-icon {
        --mdc-icon-size: 20px;
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    /* Zoom Controls (Floating) - MSD uses a bluish tint + border vs. the shared sheet's plain black */
    .zoom-controls {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 8px;
        align-items: center;
        background: rgba(30, 40, 60, 0.82);
        backdrop-filter: blur(8px);
        border-radius: 24px;
        padding: 8px 16px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        box-shadow: var(--ha-box-shadow-m);
        z-index: 1000;
    }

    .zoom-control-btn {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: transparent;
        border: 1px solid transparent;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
        flex-shrink: 0;
        padding: 0;
        color: white;
        --mdc-icon-size: 18px;
    }

    .zoom-control-btn ha-icon {
        --mdc-icon-size: 18px;
        color: white;
    }

    .zoom-control-btn:hover {
        background: rgba(255, 255, 255, 0.15);
        border-color: var(--primary-color);
    }

    .zoom-control-divider {
        width: 1px;
        height: 20px;
        background: rgba(255, 255, 255, 0.2);
        margin: 0 2px;
    }

    /* Grid Settings Popup — must sit above .canvas-toolbar (z-index: 1000),
       which opens it and can now wrap to multiple rows tall enough to
       otherwise cover this popup's top: 60px position. */
    .grid-settings-popup {
        position: absolute;
        top: 60px;
        right: 12px;
        width: 300px;
        background: var(--card-background-color);
        border: 1px solid var(--divider-color);
        border-radius: 12px;
        box-shadow: var(--ha-box-shadow-m);
        z-index: 1001;
        animation: slideIn 0.2s ease;
    }

    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    .grid-settings-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-bottom: 1px solid var(--divider-color);
    }

    .grid-settings-content {
        padding: 16px;
        max-height: 400px;
        overflow-y: auto;
    }

    /* Split Panel Layout override - MSD uses a 33.3/66.6 config/preview ratio
       (shared studioDialogStyles defaults to 50/50) */
    .studio-layout {
        grid-template-columns: 33.3% 66.6%;
        /* Set rows too: the shared sheet's <=1024px rule stacks into 1fr 1fr rows,
           which with these two columns left an empty half-height second row. */
        grid-template-rows: minmax(0, 1fr);
    }

    /* .preview-panel override - MSD needs plain overflow:hidden because
       d3-zoom owns pan itself; native scroll (the shared sheet's default)
       would fight the CSS transform it applies. */
    .preview-panel {
        overflow: hidden;
    }

    .preview-scroll-container {
        flex: 1;
        overflow: hidden;   /* d3-zoom owns pan — native scroll would fight the CSS transform */
        position: relative;
        padding-top: 48px;  /* Push content down below action bar */
    }

    /* Cursor feedback based on mode */
    .preview-panel.mode-view {
        cursor: default;
    }

    /* Grab cursor hints that the canvas can be panned by dragging */
    .preview-panel.mode-view .preview-scroll-container {
        cursor: grab;
    }

    /* Grabbing cursor while a pan drag is in progress (class added by d3-zoom start/end) */
    .preview-panel.mode-view .preview-scroll-container.panning {
        cursor: grabbing !important;
    }

    .preview-panel.mode-view.dragging {
        cursor: grabbing !important;
    }

    .preview-panel.mode-place_anchor,
    .preview-panel.mode-place_control {
        cursor: crosshair;
    }

    .preview-panel.mode-connect_line {
        cursor: crosshair;
    }

    .preview-panel.mode-draw_channel {
        cursor: crosshair;
    }

    .preview-panel.mode-draw_channel.drawing {
        cursor: crosshair;
    }

    .preview-panel.mode-add_waypoint {
        cursor: crosshair;
    }

    /* Tab Navigation override - MSD keeps 12px spacing below the tab group
       (shared sheet defaults to 0) */
    ha-tab-group {
        margin-bottom: 12px;
    }

    /* Card Picker Button Styling */
    .card-picker-button {
        height: 80px;
        flex-direction: column;
    }

    .card-picker-button ha-icon {
        --mdc-icon-size: 32px;
        margin-bottom: 8px;
    }

    .card-picker-button div {
        font-size: var(--ha-font-size-s);
    }

    /* Mode Status Badge */
    .mode-status {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        background: var(--primary-background-color);
        border-radius: 12px;
        font-size: var(--ha-font-size-s);
        font-weight: var(--ha-font-weight-medium);
        color: var(--primary-text-color);
        margin-left: auto;
    }

    /* Line Dialog - Connection Flow Layout */
    .line-connection-flow {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        gap: 16px;
        align-items: start;
        margin: 16px 0;
    }

    .connection-source,
    .connection-target {
        min-width: 0;
    }

    .connection-arrow {
        display: flex;
        align-items: center;
        justify-content: center;
        padding-top: 32px;
        color: var(--lcars-orange);
    }

    .connection-arrow ha-icon {
        --mdc-icon-size: 32px;
    }

    /* Routing Info Panel */
    .routing-info-panel {
        margin-top: 16px;
        padding: 16px;
        background: var(--card-background-color);
        border: 1px solid var(--divider-color);
        border-radius: 8px;
    }

    .routing-info-header {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: var(--ha-font-weight-medium);
        font-size: var(--ha-font-size-m);
        color: var(--primary-text-color);
        margin-bottom: 8px;
    }

    .routing-info-header ha-icon {
        --mdc-icon-size: 20px;
        color: var(--lcars-orange);
    }

    .routing-info-description {
        font-size: var(--ha-font-size-m);
        color: var(--secondary-text-color);
        line-height: 1.5;
        margin-bottom: 12px;
    }

    .routing-info-diagram {
        display: flex;
        justify-content: center;
        padding: 12px;
        background: var(--primary-background-color);
        border-radius: 4px;
    }

    .routing-info-diagram svg {
        max-width: 300px;
    }

    /* Routing 2-Column Layout */
    .routing-columns {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 24px;
        align-items: start;
    }

    .routing-mode-column,
    .routing-advanced-column {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    /* Interactive Bounding Boxes */
    .interactive-bbox {
        cursor: grab;
        transition: border-color 0.2s, box-shadow 0.2s;
    }

    .interactive-bbox:hover {
        border-color: #00CCFF !important;
        border-width: 3px !important;
        box-shadow: 0 0 12px rgba(0, 204, 255, 0.6);
    }

    .interactive-bbox:active {
        cursor: grabbing;
    }

    .bbox-dragging {
        cursor: grabbing !important;
        border-color: #FF9900 !important;
        border-width: 3px !important;
        box-shadow: 0 0 16px rgba(255, 153, 0, 0.8);
        opacity: 0.8;
    }

    .bbox-resizing {
        border-color: #9900FF !important;
        border-width: 3px !important;
        box-shadow: 0 0 16px rgba(153, 0, 255, 0.8);
        opacity: 0.8;
    }

    /* Locked overlay bbox is pointer-events:none (clicks fall through to
       whatever's underneath), so :hover/:active/cursor never actually
       trigger — this is purely self-documenting. */
    .bbox-locked {
        cursor: default;
    }

    /* Resize Handles */
    .resize-handle {
        position: absolute;
        background: white;
        border: 2px solid #0088FF;
        width: 10px;
        height: 10px;
        pointer-events: auto;
        z-index: 1000;
        transition: all 0.2s;
    }

    .resize-handle:hover {
        background: #00CCFF;
        border-color: #00CCFF;
        width: 12px;
        height: 12px;
        box-shadow: 0 0 8px rgba(0, 204, 255, 0.8);
    }

    .resize-handle.active {
        background: #9900FF;
        border-color: #9900FF;
        box-shadow: 0 0 12px rgba(153, 0, 255, 0.8);
    }

    /* Handle positions */
    .resize-handle.tl { top: -5px; left: -5px; cursor: nwse-resize; }
    .resize-handle.t  { top: -5px; left: 50%; transform: translateX(-50%); cursor: ns-resize; }
    .resize-handle.tr { top: -5px; right: -5px; cursor: nesw-resize; }
    .resize-handle.r  { top: 50%; right: -5px; transform: translateY(-50%); cursor: ew-resize; }
    .resize-handle.br { bottom: -5px; right: -5px; cursor: nwse-resize; }
    .resize-handle.b  { bottom: -5px; left: 50%; transform: translateX(-50%); cursor: ns-resize; }
    .resize-handle.bl { bottom: -5px; left: -5px; cursor: nesw-resize; }
    .resize-handle.l  { top: 50%; left: -5px; transform: translateY(-50%); cursor: ew-resize; }

    /* Live dimension/coordinate readout shown only while actively dragging or
       resizing a control/shape/channel — see _renderLiveCoordBadge. Matches
       the existing "Control ID label" diagnostic-badge styling (fixed blue,
       not theme-tinted — intentional: this overlays arbitrary base_svg/canvas
       content, same reasoning as anchor/bbox/route debug colors). */
    .live-coord-badge {
        position: absolute;
        background: rgba(0, 136, 255, 0.9);
        color: white;
        padding: 3px 8px;
        border-radius: 4px;
        font-family: 'Courier New', monospace;
        font-size: var(--ha-font-size-s);
        font-weight: var(--ha-font-weight-medium);
        white-space: nowrap;
        pointer-events: none;
        box-shadow: var(--ha-box-shadow-s);
    }

    /* Interactive Anchors */
    .interactive-anchor {
        cursor: grab;
        transition: all 0.2s;
    }

    .interactive-anchor:hover {
        background: #FFFF00 !important;
        width: 16px !important;
        height: 16px !important;
        box-shadow: 0 0 12px rgba(255, 255, 0, 0.8) !important;
    }

    .interactive-anchor:active {
        cursor: grabbing;
    }

    .anchor-dragging {
        cursor: grabbing !important;
        background: #FF9900 !important;
        width: 16px !important;
        height: 16px !important;
        box-shadow: 0 0 16px rgba(255, 153, 0, 0.9) !important;
        opacity: 0.9;
    }

    /* Interactive Channels */
    .interactive-channel {
        transition: border-color 0.2s, box-shadow 0.2s;
    }

    .interactive-channel:hover {
        border-color: #00FFFF !important;
        border-width: 3px !important;
        box-shadow: 0 0 12px rgba(0, 255, 255, 0.6);
    }

    .channel-resizing {
        border-color: #9900FF !important;
        border-width: 3px !important;
        box-shadow: 0 0 16px rgba(153, 0, 255, 0.8);
        opacity: 0.8;
    }

    .channel-dragging {
        cursor: grabbing !important;
        border-color: #FF9900 !important;
        border-width: 3px !important;
        box-shadow: 0 0 16px rgba(255, 153, 0, 0.8);
        opacity: 0.8;
    }

    /* Responsive - only MSD-specific rules; .studio-layout/.config-panel
       single-column fallback comes from the shared studioDialogStyles */
    @media (max-width: 1024px) {
        .line-connection-flow {
            grid-template-columns: 1fr;
            gap: 8px;
        }

        .connection-arrow {
            padding-top: 0;
            transform: rotate(90deg);
        }

        .routing-columns {
            grid-template-columns: 1fr;
            gap: 16px;
        }
    }

    /* HA Native Card Picker Styles */
    .card-picker-container {
        min-height: 300px;
        max-height: 500px;
        overflow-y: auto;
        padding: 16px;
        background: var(--card-background-color);
        border-radius: 8px;
    }

    .card-picker-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        min-height: 200px;
        color: var(--secondary-text-color);
    }

    hui-card-picker {
        display: block;
        width: 100%;
    }

    /* HA Native Card Editor Styles */
    .card-editor-container {
        min-height: 200px;
    }

    /* Selected Card Header */
    .selected-card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px;
        background: var(--card-background-color);
        border: 1px solid var(--divider-color);
        border-radius: 8px;
        transition: all 0.2s ease;
    }

    .selected-card-header:hover {
        border-color: var(--primary-color);
        box-shadow: var(--ha-box-shadow-s);
    }

    /* Preview Tab Styles */
    .control-preview-panel {
        background: var(--card-background-color);
        border-radius: 8px;
        min-height: 400px;
    }

    .preview-card-wrapper {
        background: var(--primary-background-color);
        border: 2px solid var(--divider-color);
        border-radius: 12px;
        padding: 20px;
        transition: border-color 0.3s ease;
    }

    .preview-card-wrapper:hover {
        border-color: var(--primary-color);
    }

    .preview-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--divider-color);
    }

    .preview-footer {
        padding-top: 12px;
        border-top: 1px solid var(--divider-color);
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
        text-align: center;
    }

    /* Channel Suggestion Panel */
    .channel-suggestion-panel {
        margin-top: 16px;
        padding: 12px;
        background: rgba(0, 255, 170, 0.1);
        border: 1px solid rgba(0, 255, 170, 0.3);
        border-radius: 4px;
    }

    .channel-suggestion-header {
        display: flex;
        align-items: center;
        margin-bottom: 8px;
    }

    .channel-suggestion-header ha-icon {
        color: #00FFAA;
        margin-right: 8px;
        --mdc-icon-size: 20px;
    }

    .channel-suggestion-title {
        margin: 0;
        color: #00FFAA;
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
    }

    .channel-suggestion-description {
        margin-bottom: 12px;
        font-size: var(--ha-font-size-m);
        color: var(--secondary-text-color);
    }

    .channel-suggestion-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
    }

    .channel-suggestion-actions ha-button[primary] {
        --primary-color: #00FFAA;
    }

    .channel-suggestion-affected-lines {
        margin-top: 8px;
        font-size: var(--ha-font-size-s);
        color: var(--disabled-text-color);
    }

    /* Waypoint Markers (Visual Editing) */
    .waypoint-marker {
        cursor: grab;
        transition: all 0.15s ease;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4));
    }

    .waypoint-marker:hover {
        filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.6));
    }

    .waypoint-marker.editing {
        cursor: grab;
    }

    .waypoint-marker.dragging {
        cursor: grabbing;
        filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.8));
    }

    .waypoint-marker circle {
        stroke-width: 2;
    }

    .waypoint-marker:hover circle {
        stroke-width: 3;
    }

    .waypoint-marker.dragging circle {
        stroke-width: 4;
    }

    /* Corner-Radius Handles (Visual Editing) — visuals are inline (see
       _renderCornerRadiusHandles), same as .waypoint-marker; these just add
       the hover/drag transition/shadow polish that div's inline style block
       doesn't cover. */
    .corner-radius-handle {
        transition: all 0.15s ease;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4));
    }

    .corner-radius-handle:hover {
        filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.6));
    }

    .corner-radius-handle.dragging {
        filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.8));
    }

    /* Line paths should capture pointer events for hover/click */
    .line-path {
        pointer-events: auto !important;
    }

    /* Selected line highlighting for waypoint editing */
    .line-path.line-selected {
        filter: drop-shadow(0 0 8px var(--lcars-blue)) drop-shadow(0 0 4px var(--lcars-blue)) !important;
        stroke-width: 4 !important;
    }

    /* Hover effect for lines - same intensity as selection for visibility */
    .line-path:hover {
        filter: drop-shadow(0 0 8px var(--lcars-blue)) drop-shadow(0 0 4px var(--lcars-blue)) !important;
        stroke-width: 4 !important;
        cursor: pointer;
    }

    /* Don't apply hover when already selected */
    .line-path.line-selected:hover {
        filter: drop-shadow(0 0 8px var(--lcars-blue)) drop-shadow(0 0 4px var(--lcars-blue)) !important;
        stroke-width: 4 !important;
    }

    /* Crosshair cursor when in ADD_WAYPOINT mode */
    .preview-container[data-mode="add-waypoint"] {
        cursor: crosshair !important;
    }

    .preview-container[data-mode="add-waypoint"] * {
        cursor: crosshair !important;
    }

    /* Quick label: style picker panel, bottom-left where the other modes show
       their hint (the expanded canvas toolbar can wrap across the whole top) */
    .preview-container[data-mode="quick_label"],
    .preview-container[data-mode="quick_label"] * {
        cursor: crosshair;
    }

    .quick-label-panel {
        position: absolute;
        bottom: 12px;
        left: 12px;
        width: 300px;
        max-width: calc(100% - 24px);
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-2);
        padding: var(--ha-space-3);
        background: var(--card-background-color);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
        box-shadow: var(--ha-box-shadow-m);
        font-family: var(--ha-font-family-body);
        pointer-events: auto;
        cursor: default;
    }

    .quick-label-row {
        display: flex;
        flex-wrap: wrap;
    }

    .quick-label-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin: calc(-1 * var(--ha-space-2)) calc(-1 * var(--ha-space-2)) 0 0;
    }

    .quick-label-handle {
        flex: 1 1 auto;
        display: flex;
        align-items: center;
        gap: var(--ha-space-1);
        cursor: grab;
        touch-action: none;
        user-select: none;
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s);
    }

    .quick-label-handle:active {
        cursor: grabbing;
    }

    .quick-label-step {
        font-weight: var(--ha-font-weight-medium);
    }

    .style-clipboard-bar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--ha-space-2);
        margin-bottom: var(--ha-space-4);
        padding: var(--ha-space-2) var(--ha-space-3);
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-lg);
        font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color);
    }

    .style-clipboard-bar span {
        flex: 1 1 auto;
    }

    .quick-label-fields {
        display: flex;
        gap: var(--ha-space-2);
    }

    .quick-label-text {
        flex: 1 1 0;
        min-width: 0;
    }

    .quick-label-panel wa-button-group ha-button::part(base) {
        min-height: 28px;
        height: 28px;
        padding-block: 0;
        font-size: var(--ha-font-size-s);
        border-radius: 0;
    }

    .quick-label-panel wa-button-group ha-button:not(:last-child)::part(base) {
        border-inline-end: none;
    }

    .quick-label-panel wa-button-group ha-button:first-child::part(base) {
        border-start-start-radius: var(--ha-border-radius-pill);
        border-end-start-radius: var(--ha-border-radius-pill);
    }

    .quick-label-panel wa-button-group ha-button:last-child::part(base) {
        border-start-end-radius: var(--ha-border-radius-pill);
        border-end-end-radius: var(--ha-border-radius-pill);
    }
`,sl=vt`
    /* Dialog sizing - canonical subform size, adopted from the line-edit form */
    .subform-dialog {
        --ha-dialog-width-md: 90vw;
        --ha-dialog-min-height: 80vh;
        --ha-dialog-max-height: 80vh;
    }

    /* Split Layout: config content (left) + live preview (right) */
    .subform-layout {
        display: grid;
        grid-template-columns: 70% 30%;
        height: 70vh;
        overflow: hidden;
    }

    .subform-config {
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border-right: var(--ha-border-width-md) solid var(--divider-color);
    }

    .subform-tabs {
        padding: 0 var(--ha-space-4);
        flex-shrink: 0;
    }

    .subform-tab-content {
        flex: 1;
        overflow-y: auto;
        padding: var(--ha-space-4);
    }

    .subform-preview {
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    /* Modifier for previews that are bare content (e.g. an SVG) needing the
       panel itself to supply background/padding - the line-edit form's case. */
    .subform-preview.padded {
        padding: var(--ha-space-4);
        background: var(--secondary-background-color);
    }

    /* Modifier for forms whose preview should stay in view while the config
       column scrolls (e.g. the control-edit form) rather than matching the
       line-edit form's fixed-height side-by-side split. Its preview content
       already boxes itself (background/border/padding), so this modifier
       intentionally does not add its own padding/background. */
    .subform-preview.sticky {
        overflow-y: auto;
        position: sticky;
        top: 0;
        height: fit-content;
    }

    .subform-preview-label {
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        margin-bottom: var(--ha-space-3);
        color: var(--primary-text-color);
    }

    /* Wraps a live card preview (card editor sub-form, and the control form's
       own card preview) - background matches HA's own .element-preview
       treatment in hui-dialog-edit-card; padding is more generous than HA's
       (4px) since a small padded card reads as cramped inside Studio's larger
       preview panes. Shared by both preview surfaces so they look consistent
       with each other, not just with HA. Distinct from .subform-preview.padded's
       --secondary-background-color (used by the line editor's SVG canvas),
       which should not change. */
    .card-editor-preview-surface {
        background: var(--primary-background-color);
        padding: var(--ha-space-6);
        border-radius: var(--ha-border-radius-md);
    }

    /* Vertical stack of fields with consistent spacing - replaces the
       repeated inline style="display:flex;flex-direction:column;gap:16px"
       (and per-field style="margin-top:12px") pattern in subform tab content */
    .subform-field-stack {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-4);
    }

    .subform-field-stack > * {
        margin-top: 0;
    }

    /* Two-column layout for subform tab content (distinct from editorStyles'
       .form-row.two-controls, which is sized/spaced for compact config-panel
       field rows rather than a pair of full lcards-form-section blocks) */
    .subform-columns-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--ha-space-4);
        align-items: start;
    }

    /* A primary control with a secondary control stacked below it (e.g. a
       position picker paired with a small numeric gap input) - distinct
       from editorStyles' .form-row.two-controls (even 50/50 split). Always
       stacked, not side-by-side: this only ever appears inside a
       .connection-source/.connection-target column (already squeezed to
       ~1/3 of the dialog width by .line-connection-flow's 3-column grid),
       where a fixed 120px second column routinely overflowed past the
       picker's own minimum width. */
    .subform-row-aside {
        display: grid;
        grid-template-columns: 1fr;
        gap: var(--ha-space-3);
        align-items: start;
    }

    @media (max-width: 1024px) {
        .subform-layout {
            grid-template-columns: 1fr;
            height: auto;
        }

        .subform-config {
            border-right: none;
            border-bottom: var(--ha-border-width-md) solid var(--divider-color);
        }

        .subform-columns-2 {
            grid-template-columns: 1fr;
        }
    }
`,wi=class wi2{constructor(e){this.dialog=e,this._cardPickerLoadThrottle=null,this._isLoaded=false}async ensureComponentsLoaded(){let t=0;if(customElements.get("hui-card-picker"))return this._isLoaded=true,true;for(g.debug("[MSDCardPickerManager] 🔄 Attempting to load card picker...");!customElements.get("hui-card-picker")&&t<10;){g.debug(`[MSDCardPickerManager] Load attempt ${t+1}/10`);try{if(await this.loadCustomElements(),customElements.get("hui-card-picker"))return this._isLoaded=true,g.debug(`[MSDCardPickerManager] ✅ Card picker loaded after ${t+1} attempts`),true}catch(i){g.trace("[MSDCardPickerManager] Load attempt failed:",i)}await new Promise(i=>setTimeout(i,100)),t++}return this._isLoaded||(g.debug("[MSDCardPickerManager] ℹ️ Card picker not available"),g.debug('[MSDCardPickerManager] 💡 To enable: Close this dialog, click dashboard "Add Card" button, then cancel and reopen MSD Studio')),false}async loadCustomElements(){if(customElements.get("hui-card-picker")){g.debug("[MSDCardPickerManager] hui-card-picker already available");return}try{let e=document.querySelector("home-assistant");if(!e){g.trace("[MSDCardPickerManager] home-assistant element not found");return}if(e=e.shadowRoot,!e){g.trace("[MSDCardPickerManager] home-assistant shadowRoot not found");return}if(e=e.querySelector("home-assistant-main"),e=e&&e.shadowRoot,e=e&&e.querySelector("app-drawer-layout partial-panel-resolver, ha-drawer partial-panel-resolver"),e=e&&e.shadowRoot||e,e=e&&e.querySelector("ha-panel-lovelace"),!e){g.trace("[MSDCardPickerManager] ha-panel-lovelace not found in shadow DOM");return}if(e=e.shadowRoot,e=e&&e.querySelector("hui-root"),!e){g.trace("[MSDCardPickerManager] hui-root not found");return}const t=(e.shadowRoot||e).querySelector("hui-view");if(!t){g.trace("[MSDCardPickerManager] hui-view not found");return}t.dispatchEvent(new CustomEvent("ll-create-card",{bubbles:true,composed:true,detail:{path:["views",t.index,"cards"],suggested:["lcards-button","lcards-slider","lcards-elbow","lcards-chart","lcards-data-grid"]}}));const i=document.querySelector("home-assistant"),o=20;let r=false;for(let a=0;a<o&&!r;a++){await new Promise(l=>setTimeout(l,50));const s=i?.shadowRoot?.querySelector("hui-dialog-create-card");if(s){g.trace(`[MSDCardPickerManager] Found hui-dialog-create-card (attempt ${a+1}), closing it...`),typeof s.closeDialog=="function"?s.closeDialog():s.close?s.close():s.opened!==void 0&&(s.opened=false);try{s.remove(),g.trace("[MSDCardPickerManager] Removed hui-dialog-create-card from DOM")}catch(l){g.trace("[MSDCardPickerManager] Could not remove dialog:",l.message)}r=true}}r||g.trace("[MSDCardPickerManager] hui-dialog-create-card never appeared within the poll window"),await new Promise(a=>setTimeout(a,100)),customElements.get("hui-card-picker")?g.debug("[MSDCardPickerManager] ✅ hui-card-picker loaded via ll-create-card event"):g.trace("[MSDCardPickerManager] hui-card-picker not loaded after event")}catch(e){g.trace("[MSDCardPickerManager] loadCustomElements failed:",e.message)}}isLoaded(){return this._isLoaded}cleanup(){this._cardPickerLoadThrottle&&(clearTimeout(this._cardPickerLoadThrottle),this._cardPickerLoadThrottle=null),g.debug("[MSDCardPickerManager] 🧹 Cleanup complete")}};h(wi,"MSDCardPickerManager");let Kt=wi;const xi=class xi2{constructor(e){this.dialog=e,this._boundCardPickerHandler=null,this._boundDialogClosedHandler=null,this._boundElementEditorHandler=null,this._elementEditSession={active:false,timestamp:0,savedState:null},this._lastElementEditorLogTime=0,this._elementEditorLogThrottle=1e3}setupEventInterception(){this._boundCardPickerHandler=e=>{if(this._isElementEditorEvent(e)){g.debug("[MSDEventInterceptor] Element editor event, allowing propagation"),this._elementEditSession.active=true,this._elementEditSession.timestamp=Date.now();return}if(e.type==="config-changed"&&e.detail?.config&&e.target?.tagName?.toLowerCase()==="hui-card-picker"){const t=e.composedPath?e.composedPath():[];if(this._isEventFromOurStudio(t)){g.debug("[MSDEventInterceptor] 🎯 Card picker selection captured:",e.detail.config.type),e.stopImmediatePropagation&&e.stopImmediatePropagation(),e.stopPropagation(),this.dialog._handleCardPickerSelection(e.detail.config);return}}},this._boundDialogClosedHandler=e=>{if(e.target?.tagName==="HUI-DIALOG-EDIT-CARD"){const t=e.target;this.dialog._activeChildEditors?.has(t)&&(g.debug("[MSDEventInterceptor] 🔒 Child editor closed"),this.dialog._activeChildEditors.delete(t),t._handlingElementEdit&&setTimeout(()=>{this._elementEditSession.active&&Date.now()-this._elementEditSession.timestamp>500&&(this._elementEditSession.active=false)},500),this.dialog.requestUpdate())}},this._boundElementEditorHandler=e=>{(e.type==="element-updated"||e.type==="show-edit-element")&&!this._elementEditSession.active&&(g.debug("[MSDEventInterceptor] 🎨 Element editor session started"),this._elementEditSession.active=true,this._elementEditSession.timestamp=Date.now())},document.addEventListener("config-changed",this._boundCardPickerHandler,{capture:true}),document.addEventListener("dialog-closed",this._boundDialogClosedHandler,{capture:true}),document.addEventListener("element-updated",this._boundElementEditorHandler,{capture:true}),document.addEventListener("show-edit-element",this._boundElementEditorHandler,{capture:true}),g.debug("[MSDEventInterceptor] ✅ Event interception setup complete")}_isElementEditorEvent(e){if(!e)return false;const t=Date.now(),i=t-this._lastElementEditorLogTime>this._elementEditorLogThrottle;if(e.detail&&(e.detail.fromElementEditor||e.detail.elementConfig||e.detail.elementToEdit||e.detail.element))return i&&(g.debug("[MSDEventInterceptor] 🔍 Element editor detected via event detail"),this._lastElementEditorLogTime=t),true;const o=e.composedPath?e.composedPath():[];for(const r of o)if(!(!r||!r.localName)&&(r.localName==="hui-element-editor"||r.localName==="hui-dialog-edit-element"||r.localName==="hui-card-element-editor"||r.localName.includes("element-editor")))return i&&(g.debug("[MSDEventInterceptor] 🔍 Element editor detected via path:",r.localName),this._lastElementEditorLogTime=t),true;return!!(this._elementEditSession.active&&Date.now()-this._elementEditSession.timestamp<5e3)}_isEventFromOurStudio(e){return e.some(t=>t===this.dialog||t.shadowRoot&&t.shadowRoot.contains(this.dialog)||this.dialog.shadowRoot&&this.dialog.shadowRoot.contains(t))}cleanupEventInterception(){this._boundCardPickerHandler&&document.removeEventListener("config-changed",this._boundCardPickerHandler,{capture:true}),this._boundDialogClosedHandler&&document.removeEventListener("dialog-closed",this._boundDialogClosedHandler,{capture:true}),this._boundElementEditorHandler&&(document.removeEventListener("element-updated",this._boundElementEditorHandler,{capture:true}),document.removeEventListener("show-edit-element",this._boundElementEditorHandler,{capture:true})),g.debug("[MSDEventInterceptor] 🧹 Event interception cleanup complete")}};h(xi,"MSDEventInterceptor");let Jt=xi;const ll="var(--lcars-card-top-color, var(--lcards-gray-medium))",Bt="theme:colors.ui.secondary",Xe={classic:{label:"Classic sweep",description:"Out of the side, one broad round bend into the part.",px:{font:13,line:2,gap:6}},picard:{label:"Picard tight",description:"Out of the side, one small bend; a thicker line.",px:{font:13,line:2.5,gap:6,radius:10}},bracket:{label:"Picard bracket",description:"A bar beside the label; the line leaves the top or bottom of the bar, straight or into one sharp diagonal.",px:{font:13,line:2.5,bar:6,stub:64}},tag:{label:"Picard tag",description:"A filled block; the line leaves its side.",px:{font:13,line:2.5,radius:10}}},dl={level:{label:"Level",description:"Straight out: the end of the bar sits at the part's height."},angled:{label:"Angled",description:"A stub along the bar, then one sharp diagonal."}},jo="NEW LABEL",J=h(n12=>Math.round(n12*10)/10,"r1");function cl(n12,e){return String(n12||"").length*e*.5}h(cl,"estimateTextWidth");function Zo(n12,e){return e?n12:8}h(Zo,"labelTextPad");function Ko(n12,e,t){return J(cl(n12,e)+Zo(e,t)*2+e)}h(Ko,"labelBoxWidth");function oo(n12){const e=Array.isArray(n12)?n12:[],t=new Map(e.filter(i=>i?.id).map(i=>[i.id,i]));for(const i of e){if(i?.type!=="line"||typeof i.anchor!="string")continue;const o=t.get(i.anchor),r=o?.type==="control"?o.card:null;if(!r||r.type!=="custom:lcards-button")continue;if(r.preset==="panel-dark"||r.preset==="panel-light")return{style:"tag",bracketKind:"level"};if(r.preset!=="text-only")continue;const a=r.style?.border?.width;return a&&typeof a=="object"&&(a.left||a.right)?{style:"bracket",bracketKind:i.route==="angled"?"angled":"level"}:i.corner_radius!==void 0&&i.corner_radius!==null?{style:"picard",bracketKind:"level"}:{style:"classic",bracketKind:"level"}}return null}h(oo,"guessQuickLabelStyle");const Ge={xsmall:{label:"XS",name:"Extra small",width:1e3},small:{label:"S",name:"Small",width:700},medium:{label:"M",name:"Medium",width:500},large:{label:"L",name:"Large",width:360},xlarge:{label:"XL",name:"Extra large",width:260}};function hl(n12,e){const t=(Ge[e]||Ge.medium).width;return n12>0?n12/t:1}h(hl,"unitsPerPxForSize");function ul(n12,e){for(const t of Array.isArray(n12)?n12:[]){const i=t?.type==="control"?t.card:null;if(!i||i.type!=="custom:lcards-button"||!["text-only","panel-dark","panel-light"].includes(i.preset))continue;const o=Number(i.text?.label?.font_size);if(!(o>0)||!(e>0))continue;const r=e*Xe.classic.px.font/o;let a="medium";for(const[s,l]of Object.entries(Ge))Math.abs(Math.log(r/l.width))<Math.abs(Math.log(r/Ge[a].width))&&(a=s);return a}return null}h(ul,"guessQuickLabelSize");function no(n12,e,t=new Set){const i=new Set([...(n12||[]).map(r=>r?.id),...t]);let o=1;for(;i.has(`${e}_${o}`);)o++;return`${e}_${o}`}h(no,"nextOverlayId");function pl(n12){const e=Xe[n12.style]?n12.style:"classic",t=Xe[e].px,i=n12.bracketKind==="angled"?"angled":"level",o=n12.unitsPerPx>0?n12.unitsPerPx:1,r=n12.text||jo,a=Array.isArray(n12.target)?n12.target:n12.targetPoint||n12.labelPoint,[s,l]=n12.labelPoint,d=a[0]>=s?"right":"left",c=J(t.font*o),u=J(c*1.45),p=a[1]<l?"top":"bottom",m=e==="bracket"&&i==="level"?a[1]+(p==="top"?u/2:-u/2):l,_=Zo(c,e==="bracket"),v=Ko(r,c,e==="bracket"),w=n12.overlays||[],y=no(w,"lbl"),x=no(w,"ln",new Set([y])),$={content:r,show:true,position:d==="right"?"center-right":"center-left",font_size:c,color:Bt},k={type:"custom:lcards-button",preset:e==="tag"?"panel-dark":"text-only",min_height:0,text:{label:$}};e==="bracket"&&(k.style={border:{width:{[d]:J(t.bar*o)},color:Bt}},$.padding={[d]:J(_)});const M={id:y,type:"control",attachment:d==="right"?"right":"left",position:[J(s),J(m)],size:[v,u],card:k},P={id:x,type:"line",anchor:y,attach_to:Array.isArray(n12.target)?[J(n12.target[0]),J(n12.target[1])]:n12.target,anchor_side:d,route:"manhattan",style:{color:e==="bracket"?Bt:ll,width:J(t.line*o)}};return Array.isArray(n12.target)||(P.attach_side=n12.targetSide||"center"),(e==="classic"||e==="picard")&&(P.anchor_gap=J(t.gap*o)),(e==="picard"||e==="tag")&&(P.corner_radius=J(t.radius*o)),e==="bracket"&&(P.anchor_side=`${p}-${d}`,P.route_hint="xy",P.corner_style="miter",i==="angled"&&(P.route="angled",P.stub_length=J(t.stub*o))),{label:M,line:P,side:d}}h(pl,"buildQuickLabel");const gl=["text-only","panel-dark","panel-light"];function ze(n12){return n12?.type==="control"&&n12.card?.type==="custom:lcards-button"&&gl.includes(n12.card.preset)}h(ze,"isLabelOverlay");const ro={"top-left":[0,0],top:[-.5,0],"top-center":[-.5,0],"top-right":[-1,0],left:[0,-.5],"center-left":[0,-.5],center:[-.5,-.5],right:[-1,-.5],"center-right":[-1,-.5],"bottom-left":[0,-1],bottom:[-.5,-1],"bottom-center":[-.5,-1],"bottom-right":[-1,-1]};function Jo(n12){const e=n12?.position,t=n12?.size;if(!Array.isArray(e)||!Array.isArray(t))return null;const[i,o]=t.map(Number),[r,a]=ro[n12.attachment||"center"]||ro.center;return{x:Number(e[0])+r*i,y:Number(e[1])+a*o,w:i,h:o}}h(Jo,"controlBox");function ml(n12,e,t){let[i,o]=n12,r=null,a=null,s=t,l=t;for(const d of Array.isArray(e)?e:[]){if(!ze(d))continue;const c=Jo(d);if(!c)continue;for(const m of[c.x,c.x+c.w]){const _=Math.abs(n12[0]-m);_<=s&&(s=_,i=m,r=m)}const u=c.y+c.h/2,p=Math.abs(n12[1]-u);p<=l&&(l=p,o=u,a=u)}return{point:[i,o],guideX:r,guideY:a}}h(ml,"snapLabelPoint");function fl(n12,e,t){let i=null,o=t;for(const r of e){const a=Math.hypot(n12[0]-r.point[0],n12[1]-r.point[1]);a<=o&&(o=a,i=r)}return i}h(fl,"nearestSnapTarget");function ao(n12){const e=Jo(n12);if(!e)return[];const{x:t,y:i,w:o,h:r}=e;return[[null,t+o/2,i+r/2],["top",t+o/2,i],["bottom",t+o/2,i+r],["left",t,i+r/2],["right",t+o,i+r/2],["top-left",t,i],["top-right",t+o,i],["bottom-left",t,i+r],["bottom-right",t+o,i+r]].map(([s,l,d])=>({id:n12.id,side:s,point:[l,d]}))}h(ao,"controlConnectionPoints");function _l(n12){return!/^(g|path|rect|circle|ellipse|polygon|polyline|line|text|tspan|use|image|layer|svg|defs|group|shape)[-_]?\d[\w-]*$/i.test(String(n12))}h(_l,"isNamedAnchor");const Qt=["style","anchor_gap","attach_gap","route","route_hint","route_hint_last","clearance","corner_style","corner_radius","corner_radius_mode","corner_room_weight","corner_angle","stub_length","smoothing_mode","smoothing_iterations"],Qo=["preset","style","min_height"],je=h(n12=>n12===void 0?void 0:JSON.parse(JSON.stringify(n12)),"clone");function ei(n12,e=""){if(Array.isArray(n12))return n12.map(t=>ei(t));if(n12&&typeof n12=="object"){const t={};for(const[i,o]of Object.entries(n12))t[so(i)]=ei(o,i);return t}return typeof n12=="string"&&/(^|_)(position|align|text_align|anchor_side)$/.test(e)?so(n12):n12}h(ei,"mirror");function so(n12){return n12.replace(/left|right/g,e=>e==="left"?"right":"left")}h(so,"swapLR");function en(n12,e){return(e||[]).filter(t=>t?.type==="line"&&t.anchor===n12)}h(en,"leaderLinesOf");function ti(n12,e){const t=typeof e?.anchor_side=="string"?e.anchor_side.match(/left|right/)?.[0]:null;if(t)return t;if(n12?.attachment==="left"||n12?.attachment==="right")return n12.attachment;const i=n12?.card?.text?.label?.position;return typeof i=="string"&&i.includes("left")?"left":"right"}h(ti,"labelSide");function vl(n12,e){if(ze(n12)){const t=en(n12.id,e)[0]||null,i=n12.card,o={};for(const a of Qo)i[a]!==void 0&&(o[a]=je(i[a]));const r={};for(const[a,s]of Object.entries(i.text||{})){if(!s||typeof s!="object")continue;const{content:l,...d}=s;r[a]=je(d)}return o.text=r,o.height=Array.isArray(n12.size)?n12.size[1]:void 0,{kind:"label",sourceId:n12.id,side:ti(n12,t),label:o,line:t?lo(t):null}}return n12?.type==="line"?{kind:"line",sourceId:n12.id,side:null,label:null,line:lo(n12)}:null}h(vl,"copyStyle");function lo(n12){const e={};for(const i of Qt)n12[i]!==void 0&&(e[i]=je(n12[i]));const t=typeof n12.anchor_side=="string"?n12.anchor_side.match(/^(top|bottom)-/)?.[1]:null;return e._end=t||null,e}h(lo,"lineStyleOf");function co(n12,e,t=null){const i={...n12};for(const o of Qt)delete i[o];for(const o of Qt)e[o]!==void 0&&(i[o]=je(e[o]));if(t){const o=e._end?t.partAbove===null?e._end:t.partAbove?"top":"bottom":null;i.anchor_side=o?`${o}-${t.side}`:t.side}return i}h(co,"applyLineStyle");function bl(n12,e,t,i){const r=t&&t!==i?ei(e):je(e),a={...n12.card};for(const u of Qo)r[u]!==void 0?a[u]=r[u]:delete a[u];const s={...n12.card?.text||{}};for(const[u,p]of Object.entries(r.text||{})){const m=n12.card?.text?.[u]?.content;s[u]=m!==void 0?{...p,content:m}:p}a.text=s;const l={...n12,card:a},d=Number(s.label?.font_size),c=Number(n12.card?.text?.label?.font_size);if(Array.isArray(n12.size)&&(r.height||d>0&&d!==c)){const u=a.style?.border?.width,p=!!(u&&typeof u=="object"&&(u.left||u.right)),m=d>0&&d!==c?Ko(String(s.label?.content??""),d,p):n12.size[0];l.size=[m,r.height||n12.size[1]]}return l}h(bl,"applyLabelStyle");function ho(n12,e,t,i=()=>null){const o=[...n12||[]],r=new Map(o.map((s,l)=>[s?.id,l])),a=new Set(e);for(const s of a){const l=r.get(s);if(l===void 0)continue;const d=o[l];if(ze(d)){const c=en(d.id,o),u=ti(d,c[0]);if(t.kind==="label"&&t.label&&(o[l]=bl(d,t.label,t.side,u)),t.line)for(const p of c){if(a.has(p.id))continue;const m=r.get(p.id);o[m]=co(o[m],t.line,{side:u,partAbove:uo(o[l],p,i)})}}else if(d?.type==="line"&&t.line){const c=o[r.get(d.anchor)??-1],u=ze(c)?{side:ti(c,d),partAbove:uo(c,d,i)}:null;o[l]=co(d,t.line,u)}}return o}h(ho,"pasteStyle");function uo(n12,e,t){const i=Array.isArray(e.attach_to)?e.attach_to:t(e.attach_to),o=Array.isArray(n12.position)?Number(n12.position[1]):null;return!i||o===null?null:Number(i[1])<=o}h(uo,"partAbove");let yl=null;const wl=h(()=>yl??=ln().properties.msd.properties.overlays.items.properties,"OVERLAY_PROPS"),xl=400,T={VIEW:"view",PLACE_ANCHOR:"place_anchor",PLACE_CONTROL:"place_control",CONNECT_LINE:"connect_line",DRAW_CHANNEL:"draw_channel",ADD_WAYPOINT:"add_waypoint",DRAW_SHAPE:"draw_shape",QUICK_LABEL:"quick_label"},Be=60,K={BASE_SVG:"base_svg",ANCHORS:"anchors",CONTROLS:"controls",LINES:"lines",SHAPES:"shapes",ROUTING:"routing",YAML:"yaml"},Sl=new Set(["type","id","kind","points","closed","position","size","z_index","locked","obstacle","entity","state_attribute","ranges_attribute","animations","corner_style","corner_radius","corner_angle","smoothing_mode","smoothing_iterations","style","_editorSelected"]),$l=new Set(["color","width","opacity","dash_array","fill","fill_opacity","line_cap","line_join","miter_limit","marker_end","marker_start"]),Cl=new Set(["type","id","anchor","attach_to","route","z_index","entity","state_attribute","ranges_attribute","anchor_side","attach_side","anchor_gap","attach_gap","clearance","stub_length","route_hint","route_hint_last","waypoints","route_channels","animations","corner_style","corner_radius","corner_radius_mode","corner_room_weight","corner_angle","smoothing_mode","smoothing_iterations","style","_editorSelected"]),kl=new Set(["color","width","opacity","dash_array","marker_end","marker_start"]);function po(n12,e,t,i){if(!n12)return e;const o={};for(const[a,s]of Object.entries(n12))t.has(a)||(o[a]=s);Object.assign(o,e);const r=n12.style&&typeof n12.style=="object"?n12.style:null;if(r){const a=Object.fromEntries(Object.entries(r).filter(([s])=>!i.has(s)));Object.keys(a).length&&(o.style={...a,...e.style||{}})}return o}h(po,"mergeFormOverlay");const Si=class Si2 extends ni{static get properties(){return{hass:{type:Object},lovelace:{type:Object},_initialConfig:{type:Object},_workingConfig:{type:Object,state:true},_activeTab:{type:String,state:true},_activeMode:{type:String,state:true},_validationErrors:{type:Array,state:true},_debugSettings:{type:Object,state:true},_viewBoxMode:{type:String,state:true},_svgSourceMode:{type:String,state:true},_extractedViewBox:{type:Array,state:true},_customFiltersEnabled:{type:Boolean,state:true},_showAnchorForm:{type:Boolean,state:true},_editingAnchorName:{type:String,state:true},_anchorFormName:{type:String,state:true},_anchorFormPosition:{type:Array,state:true},_anchorFormUnit:{type:String,state:true},_showGrid:{type:Boolean,state:true},_showGridSettings:{type:Boolean,state:true},_gridSpacing:{type:Number,state:true},_snapToGrid:{type:Boolean,state:true},_cursorPosition:{type:Object,state:true},_highlightedAnchor:{type:String,state:true},_highlightedControl:{type:String,state:true},_highlightedLine:{type:String,state:true},_highlightedChannel:{type:String,state:true},_canvasToolbarExpanded:{type:Boolean,state:true},_showCrosshairs:{type:Boolean,state:true},_enableSnapping:{type:Boolean,state:true},_showAnchorMarkers:{type:Boolean,state:true},_showBoundingBoxes:{type:Boolean,state:true},_showRoutingPaths:{type:Boolean,state:true},_showRoutingChannels:{type:Boolean,state:true},_showAttachmentPoints:{type:Boolean,state:true},_showRoutingGrid:{type:Boolean,state:true},_showTrunks:{type:Boolean,state:true},_baseSvgPreviewDimmed:{type:Boolean,state:true},_liveInteractionEnabled:{type:Boolean,state:true},_altKeyHeld:{type:Boolean,state:true},_editModeAutoShown:{type:Object,state:true},_showControlForm:{type:Boolean,state:true},_editingControlId:{type:String,state:true},_controlFormId:{type:String,state:true},_controlFormPosition:{type:Array,state:true},_controlFormSize:{type:Array,state:true},_controlFormAttachment:{type:String,state:true},_controlFormPositionSide:{type:String,state:true},_controlFormObstacle:{type:Boolean,state:true},_controlFormZIndex:{type:Number,state:true},_controlFormLocked:{type:Boolean,state:true},_controlFormCard:{type:Object,state:true},_controlFormAnimations:{type:Array,state:true},_controlFormActiveSubtab:{type:String,state:true},_showCardEditorForm:{type:Boolean,state:true},_cardEditorTempConfig:{type:Object,state:true},_showLineForm:{type:Boolean,state:true},_editingLineId:{type:String,state:true},_lineFormData:{type:Object,state:true},_lineFormActiveSubtab:{type:String,state:true},_connectLineState:{type:Object,state:true},_quickLabelState:{type:Object,state:true},_quickLabelPanelPos:{type:Object,state:true},_styleClipboard:{type:Object,state:true},_historyVersion:{type:Number,state:true},_selectedLineIds:{type:Object,state:true},_showShapeForm:{type:Boolean,state:true},_editingShapeId:{type:String,state:true},_shapeFormData:{type:Object,state:true},_shapeFormActiveSubtab:{type:String,state:true},_drawShapeState:{type:Object,state:true},_selectedShapeId:{type:String,state:true},_shapeDragState:{type:Object,state:true},_shapeResizeState:{type:Object,state:true},_shapeVertexDragState:{type:Object,state:true},_selectedShapeIds:{type:Object,state:true},_bulkEditKind:{type:String,state:true},_bulkEditTargetIds:{type:Array,state:true},_bulkEditSnapshot:{type:Object,state:true},_shieldBubbleState:{type:Object,state:true},_editingChannelId:{type:String,state:true},_channelFormData:{type:Object,state:true},_dragState:{type:Object,state:true},_draggedWaypointIndex:{type:Number,state:true},_resizeState:{type:Object,state:true},_anchorDragState:{type:Object,state:true},_channelResizeState:{type:Object,state:true},_lineEndpointDragState:{type:Object,state:true},_selectedLineId:{type:String,state:true},_waypointEditingLineId:{type:String,state:true},_waypointDragState:{type:Object,state:true},_cornerRadiusDragState:{type:Object,state:true},_showWaypointMarkers:{type:Boolean,state:true},_clickTimeout:{type:Number,state:true},_previewZoom:{type:Number,state:true},_currentZoom:{type:Number,state:true},_zoomBehavior:{type:Object,state:true},_zoomSvg:{type:Object,state:true},_haComponentsAvailable:{type:Boolean,state:true}}}constructor(){super(),g.debug("[MSDStudio] Constructor called"),this.hass=null,this._initialConfig=null,this._workingConfig={},this._activeTab=K.BASE_SVG,this._activeMode=T.VIEW,this._validationErrors=[],this._cardPickerRequestId=0,this._pendingCardPickerRequests=new Map,this._baseSvgPerformanceExpanded=null,this._debugSettings={anchors:true,bounding_boxes:true,attachment_points:false,routing_channels:false,line_paths:true,show_coordinates:false,grid_color:"#cccccc",grid_opacity:.3,debug_scale:1,auto_refresh:true,interactive_preview:false,anchor_color:"#00FFFF",bbox_color:"#FFA500",attachment_color:"#00FF00",bundling_color:"#00FF00",avoiding_color:"#FF0000",waypoint_color:"#0000FF"},this._previewUpdateTimer=null,this._previewReadyRafHandle=null,this._viewBoxMode="auto",this._extractedViewBox=null,this._svgSourceMode="asset",this._customFiltersEnabled=false,this._showAnchorForm=false,this._editingAnchorName=null,this._anchorFormName="",this._anchorFormPosition=[0,0],this._anchorFormUnit="vb",this._showGrid=true,this._showGridSettings=false,this._gridSpacing=50,this._snapToGrid=false,this._showCrosshairs=true,this._cursorPosition=null,this._highlightedAnchor=null,this._showAnchorMarkers=false,this._anchorFilterQuery="",this._showBoundingBoxes=false,this._showRoutingPaths=false,this._showRoutingChannels=false,this._showRoutingGrid=false,this._showTrunks=false,this._baseSvgPreviewDimmed=false,this._liveInteractionEnabled=true,this._altKeyHeld=false,this._editModeAutoShown=null,this._previewZoom=1,this._currentZoom={x:0,y:0,k:1},this._zoomBehavior=null,this._zoomContainer=null,this._zoomWrapper=null,this._zoomBaseWidth=0,this._zoomBaseHeight=0,this._fitPending=false,this._panJustEnded=false,this._zoomGestureStartTransform=null,this._showControlForm=false,this._editingControlId=null,this._placeControlDrawState={startPoint:null,currentPoint:null,drawing:false},this._controlDrawDragCandidate=null,this._controlFormId="",this._controlFormPosition=[0,0],this._controlFormSize=[100,100],this._controlFormAttachment="center",this._controlFormPositionSide="center",this._controlFormObstacle=true,this._controlFormZIndex=null,this._controlFormLocked=false,this._controlFormTriggersUpdateMode="specific",this._controlFormTriggersUpdateEntities=[],this._controlFormTriggersUpdateExpanded=false,this._controlFormCard={type:""},this._controlFormActiveSubtab="placement",this._showCardEditorForm=false,this._cardEditorTempConfig=null,this._showLineForm=false,this._editingLineId=null,this._waypointEditingLineId=null,this._waypointDragState=null,this._cornerRadiusDragState=null,this._showWaypointMarkers=true,this._lineFormData={id:"",anchor:"",attach_to:"",anchor_side:"center",attach_side:"center",route:"auto",style:{color:"var(--lcars-orange)",width:2,dash_array:"",marker_end:null}},this._lineFormActiveSubtab="basic",this._connectLineState={source:null,tempLineElement:null},this._quickLabelState={style:null,bracketKind:"level",text:jo,size:null,target:null,targetSide:null,targetPoint:null,currentPoint:null,snap:null},this._styleClipboard=null,this._quickLabelPanelPos=null,this._history=bn(),this._historyVersion=0,this._historyBase=null,this._historyTimer=null,this._selectedLineIds=new Set,this._bulkEditKind=null,this._bulkEditTargetIds=null,this._bulkEditSnapshot=null,this._showShapeForm=false,this._editingShapeId=null,this._shapeFormData={id:"",kind:"rect",position:[0,0],size:[100,60],points:[],closed:false,entity:"",state_attribute:"",ranges_attribute:"",z_index:null,locked:false,corner_style:"round",corner_radius:8,corner_angle:45,smoothing_mode:"none",smoothing_iterations:1,animations:[],style:{color:{default:"var(--lcars-orange)"},width:2,opacity:1,dash_array:"",fill:{default:"none"},fill_opacity:1,line_cap:"butt",line_join:"",miter_limit:4}},this._shapeFormActiveSubtab="geometry",this._drawShapeState={kind:null,points:[],drawing:false,currentPoint:null},this._shapeDrawDragCandidate=null,this._shieldBubbleState=this._defaultShieldBubbleState(),this._selectedShapeId=null,this._selectedShapeIds=new Set,this._shapeDragState={active:false,shapeId:null,startPos:null,originalPos:null,offsetX:0,offsetY:0},this._shapeResizeState={active:false,shapeId:null,handle:null,startPos:null,startSize:null,startPosition:null},this._shapeVertexDragState=null,this._editingChannelId=null,this._channelFormData={id:"",mode:"prefer",direction:"auto",bounds:[0,0,100,50],weight:.5,line_spacing:8,discoverable:true},this._drawChannelState={startPoint:null,currentPoint:null,drawing:false,tempRectElement:null},this._channelDrawDragCandidate=null,this._dragState={active:false,controlId:null,startPos:null,originalPos:null,offsetX:0,offsetY:0},this._resizeState={active:false,controlId:null,handle:null,startPos:null,startSize:null,startPosition:null},this._anchorDragState={active:false,anchorName:null,startPos:null,originalPos:null},this._channelResizeState={active:false,channelId:null,handle:null,startPos:null,startBounds:null},this._channelDragState={active:false,channelId:null,startPos:null,startBounds:null},this._lineEndpointDragState={active:false,lineId:null,endpoint:null,startPos:null,originalTarget:null},this._haComponentsAvailable=false,this._cardConfigMode="graphical",this._cardPickerManager=null,this._eventInterceptor=null,this._activeChildEditors=new Set,g.debug("[MSDStudio] Initialized")}get config(){return this._workingConfig}set config(e){this._initialConfig=e,(!this._workingConfig||Object.keys(this._workingConfig).length===0)&&(this._workingConfig=JSON.parse(JSON.stringify(e||{})))}connectedCallback(){super.connectedCallback(),this._workingConfig=JSON.parse(JSON.stringify(this._initialConfig||{})),this._workingConfig.type||(this._workingConfig.type="custom:lcards-msd"),this._workingConfig.msd||(this._workingConfig.msd={}),this._history.clear(),this._historyBase=JSON.stringify(this._workingConfig),this._historyVersion++,this._cardPickerManager=new Kt(this),this._eventInterceptor=new Jt(this),this._eventInterceptor.setupEventInterception(),setTimeout(async()=>{const e=this._cardPickerManager;if(e){try{await e.ensureComponentsLoaded()}catch{g.debug("[MSDStudio] Warning: Could not load card picker components")}e.isLoaded()?(g.debug("[MSDStudio] ✅ Card picker loaded successfully"),this.requestUpdate()):g.debug("[MSDStudio] ⚠️ Card picker not available, using manual config")}},50),this._boundKeyDownHandler=this._handleKeyDown.bind(this),window.addEventListener("keydown",this._boundKeyDownHandler,true),this._boundMouseUpHandler=this._handleDragEnd.bind(this),document.addEventListener("mouseup",this._boundMouseUpHandler),this._boundCardPickerResultHandler=this._handleCardPickerResult.bind(this),document.addEventListener("card-picker-result",this._boundCardPickerResultHandler),g.debug("[MSDStudio] Listening for card-picker-result events from editor"),this._detectSvgSourceMode(),this._detectViewBoxMode(),this._autoExtractViewBox(),this._haComponentsAvailable=!!customElements.get("hui-card-element-editor"),g.debug("[MSDStudio] Component availability:",{editor:!!customElements.get("hui-card-element-editor"),picker:!!customElements.get("hui-card-picker")}),g.debug("[MSDStudio] Opened with config:",this._workingConfig),this.updateComplete.then(()=>this._schedulePreviewUpdate())}disconnectedCallback(){super.disconnectedCallback(),this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer??void 0),this._previewReadyRafHandle&&(cancelAnimationFrame(this._previewReadyRafHandle),this._previewReadyRafHandle=null),this._eventInterceptor?.cleanupEventInterception(),this._cardPickerManager?.cleanup(),this._boundKeyDownHandler&&window.removeEventListener("keydown",this._boundKeyDownHandler,true),this._boundMouseUpHandler&&document.removeEventListener("mouseup",this._boundMouseUpHandler),this._boundCardPickerResultHandler&&document.removeEventListener("card-picker-result",this._boundCardPickerResultHandler);const e=[["_boundDragMouseMove","mousemove"],["_boundDragMouseUp","mouseup"],["_boundResizeMouseMove","mousemove"],["_boundResizeMouseUp","mouseup"],["_boundAnchorDragMouseMove","mousemove"],["_boundAnchorDragMouseUp","mouseup"],["_boundChannelDragMouseMove","mousemove"],["_boundChannelDragMouseUp","mouseup"],["_boundChannelResizeMouseMove","mousemove"],["_boundChannelResizeMouseUp","mouseup"],["_boundShapeDragMouseMove","mousemove"],["_boundShapeDragMouseUp","mouseup"],["_boundShapeResizeMouseMove","mousemove"],["_boundShapeResizeMouseUp","mouseup"],["_boundShapeVertexMouseMove","mousemove"],["_boundShapeVertexMouseUp","mouseup"],["_boundWaypointMouseMove","mousemove"],["_boundWaypointMouseUp","mouseup"],["_boundCornerRadiusMouseMove","mousemove"],["_boundCornerRadiusMouseUp","mouseup"]];for(const[t,i]of e)this[t]&&(document.removeEventListener(i,this[t]),this[t]=null);this._baseSvgDimObserver?.disconnect(),this._baseSvgDimObserver=null}async firstUpdated(e){super.firstUpdated(e),g.debug("[MSDStudio] firstUpdated called"),await this.updateComplete,g.debug("[MSDStudio] updateComplete, scheduling zoom init"),requestAnimationFrame(()=>{g.debug("[MSDStudio] requestAnimationFrame fired, calling _initializeZoom"),this._initializeZoom()})}updated(e){super.updated(e),this._scheduleHistoryCheck(),e.has("_workingConfig")&&requestAnimationFrame(()=>{this._reinitializeZoomIfNeeded(),this._applyBaseSvgPreviewDimming()})}_applyBaseSvgPreviewDimming(e=10){const i=this.shadowRoot?.querySelector("lcards-msd-live-preview")?.shadowRoot?.querySelector(".preview-card-container"),o=i?.querySelector("lcards-msd-card"),r=(o?.shadowRoot||o?.renderRoot)?.querySelector("#__msd-base-content");r?r.style.opacity=this._baseSvgPreviewDimmed?"0.15":"":e>0&&setTimeout(()=>this._applyBaseSvgPreviewDimming(e-1),200),i&&!this._baseSvgDimObserver&&(this._baseSvgDimObserver=new MutationObserver(()=>{requestAnimationFrame(()=>this._applyBaseSvgPreviewDimming())}),this._baseSvgDimObserver.observe(i,{childList:true}))}_reinitializeZoomIfNeeded(){const e=this._getCurrentZoomContainer();if(e&&(!this._zoomContainer||e!==this._zoomContainer)){g.debug("[MSDStudio] Zoom container changed, re-initializing zoom");const t=this._getZoomTransform();this._initializeZoom(),t&&t.k!==1&&this._zoomBehavior&&this._zoomContainer&&Q(this._zoomContainer).call(this._zoomBehavior.transform,Ne.translate(t.x,t.y).scale(t.k))}}_getCurrentZoomContainer(){const e=this.shadowRoot?.querySelector(".preview-panel");return e?e.querySelector(".preview-scroll-container"):null}_initializeZoom(){g.debug("[MSDStudio][ZOOM] _initializeZoom called");const e=this.shadowRoot?.querySelector(".preview-panel");if(!e){g.warn("[MSDStudio] Preview panel not found for zoom initialization");return}g.debug("[MSDStudio][ZOOM] Found preview panel");const t=e.querySelector(".preview-scroll-container");if(!t){g.warn("[MSDStudio] Preview scroll container not found for zoom initialization");return}g.debug("[MSDStudio][ZOOM] Found scroll container");const i=t.querySelector(".msd-zoom-wrapper");if(!i){g.warn("[MSDStudio] Zoomable wrapper not found for zoom initialization");return}g.debug("[MSDStudio][ZOOM] Found zoomable wrapper");const{width:o,height:r}=this._previewNaturalSize;this._zoomBaseWidth=o,this._zoomBaseHeight=r,this._zoomBehavior=tl().scaleExtent([.25,10]).filter(a=>["place_anchor","place_control","draw_channel","connect_line","quick_label"].includes(this._activeMode)?false:a.type==="wheel"||a.type==="touchstart"&&a.touches?.length===2?true:a.type==="mousedown"?!!(a.button===1||a.button===0&&a.shiftKey||a.button===0&&this._activeMode===T.VIEW):false).on("zoom",a=>{const s=a.transform;i.style.transform=`translate(${s.x}px, ${s.y}px) scale(${s.k})`,i.style.transformOrigin="top left",this._currentZoom={x:s.x,y:s.y,k:s.k},this.requestUpdate(),g.trace("[MSDStudio][ZOOM] Transform applied:",{x:s.x,y:s.y,k:s.k})}).on("start",a=>{this._zoomContainer&&this._zoomContainer.classList.add("panning"),this._zoomGestureStartTransform=a.transform}).on("end",a=>{this._zoomContainer&&this._zoomContainer.classList.remove("panning");const s=this._zoomGestureStartTransform,l=a.transform,d=!s||s.x!==l.x||s.y!==l.y||s.k!==l.k;this._zoomGestureStartTransform=null,d&&(this._panJustEnded=true,setTimeout(()=>{this._panJustEnded=false},0)),this.requestUpdate(),g.trace("[MSDStudio] Zoom/pan ended, refreshing overlays")}),Q(t).call(this._zoomBehavior),this._zoomContainer=t,this._zoomWrapper=i,g.debug("[MSDStudio][ZOOM] Zoom initialization complete with scroll sync"),g.debug("[MSDStudio] 🔍 Zoom behavior initialized on preview container"),this._fitPending||(this._fitPending=true,setTimeout(()=>{this._fitPending=false,this._fitToViewport()},400))}get _previewNaturalSize(){const e=this._workingConfig?.msd?.view_box||this._extractedViewBox;if(Array.isArray(e)&&e.length>=4&&e[2]>0&&e[3]>0)return{width:e[2],height:e[3]};const t=this._getPreviewSvgAndViewBox();return t?{width:t.viewBoxWidth,height:t.viewBoxHeight}:{width:1920,height:1080}}_fitToViewport(){if(!this._zoomBehavior||!this._zoomContainer)return;const e=this._zoomContainer.getBoundingClientRect(),t=parseFloat(getComputedStyle(this._zoomContainer).paddingTop)||0,i=e.width,o=e.height-t;if(!i||!o)return;const{width:r,height:a}=this._previewNaturalSize;this._zoomBaseWidth=r,this._zoomBaseHeight=a;const s=Math.min(1,(i-32)/r,(o-32)/a),l=(i-r*s)/2,d=Math.max(16,(o-a*s)/2);Q(this._zoomContainer).call(this._zoomBehavior.transform,Ne.translate(l,d).scale(s)),this.requestUpdate(),g.debug("[MSDStudio][ZOOM] Fit to viewport applied:",{k:s,tx:l,ty:d,natW:r,natH:a,availW:i,availH:o})}_zoomReset(){this._reinitializeZoomIfNeeded(),!(!this._zoomBehavior||!this._zoomContainer)&&(Q(this._zoomContainer).transition().duration(500).call(this._zoomBehavior.transform,Ne),setTimeout(()=>this.requestUpdate(),550))}_getZoomTransform(){return this._zoomContainer?Q(this._zoomContainer).property("__zoom")||{x:0,y:0,k:1}:{x:0,y:0,k:1}}static get styles(){return[pn,dn,gn,al,sl,mn,fn]}async _setMode(e){if(g.debug(`[MSDStudio] _setMode ENTRY: ${this._activeMode} → ${e}`),this._activeMode===e?(g.debug(`[MSDStudio] _setMode: Toggling off mode ${e}`),this._activeMode=T.VIEW):(g.debug(`[MSDStudio] _setMode: Activating mode ${e}`),this._activeMode=e),this._activeMode!==T.DRAW_CHANNEL&&(this._drawChannelState={startPoint:null,currentPoint:null,drawing:false,tempRectElement:null},this._channelDrawDragCandidate=null),this._activeMode!==T.CONNECT_LINE&&(this._connectLineState={source:null,tempLineElement:null}),this._quickLabelState={...this._quickLabelState,target:null,targetPoint:null,currentPoint:null},this._activeMode===T.QUICK_LABEL&&!this._quickLabelState.style){const t=oo(this._workingConfig.msd?.overlays);this._quickLabelState={...this._quickLabelState,style:t?.style||"classic",bracketKind:t?.bracketKind||"level"}}if(this._activeMode===T.QUICK_LABEL&&!this._quickLabelState.size){const t=this._getPreviewSvgAndViewBox()?.viewBoxWidth||0;this._quickLabelState={...this._quickLabelState,size:ul(this._workingConfig.msd?.overlays,t)||"medium"}}if(this._activeMode!==T.PLACE_CONTROL&&(this._placeControlDrawState={startPoint:null,currentPoint:null,drawing:false},this._controlDrawDragCandidate=null),this._activeMode!==T.DRAW_SHAPE&&(this._drawShapeState={kind:null,points:[],drawing:false,currentPoint:null},this._shapeDrawDragCandidate=null),this._activeMode!==T.ADD_WAYPOINT&&this._showWaypointMarkers){if(g.debug("[MSDStudio] _setMode: Clearing waypoint markers"),this._showWaypointMarkers=false,this._selectedLineId&&this._workingConfig.msd?.overlays){const t=this._workingConfig.msd.overlays.find(i=>i.id===this._selectedLineId);t&&delete t._editorSelected}this._selectedLineId=null}g.debug("[MSDStudio] Mode changed:",this._activeMode,"- requesting update"),this.requestUpdate(),g.debug("[MSDStudio] _setMode: Awaiting updateComplete..."),await this.updateComplete,g.debug(`[MSDStudio] _setMode EXIT: Mode ${this._activeMode} is now active, DOM updated`)}_setActiveTab(e){this._activeTab=e,g.debug("[MSDStudio] Tab changed:",this._activeTab),this.requestUpdate()}_handleMainTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&this._setActiveTab(t)}_scheduleHistoryCheck(){this._historyTimer||(this._historyTimer=setTimeout(()=>{this._historyTimer=null,this._recordHistory()},xl))}_recordHistory({step:e=false}={}){this._historyTimer&&(clearTimeout(this._historyTimer),this._historyTimer=null);const t=JSON.stringify(this._workingConfig??{});if(this._historyBase===null){this._historyBase=t;return}t!==this._historyBase&&(this._history.push(JSON.parse(this._historyBase),JSON.parse(t),{step:e}),this._historyBase=t,this._historyVersion++)}_historyBlocked(){return!!(this._showCardEditorForm||this._showLineForm||this._showShapeForm||this._showControlForm||this._showAnchorForm||this._editingChannelId!==null||this._bulkEditKind)}_undo(){if(this._historyBlocked())return;this._recordHistory();const e=this._history.undo(JSON.parse(this._historyBase??"{}"));e&&this._showHistoryConfig(e)}_redo(){if(this._historyBlocked())return;this._recordHistory();const e=this._history.redo(JSON.parse(this._historyBase??"{}"));e&&this._showHistoryConfig(e)}_showHistoryConfig(e){this._workingConfig=e,this._historyBase=JSON.stringify(e),this._historyVersion++,this._activeMode!==T.VIEW&&this._setMode(T.VIEW);const t=new Set((e.msd?.overlays||[]).map(i=>i?.id));this._selectedLineIds=new Set([...this._selectedLineIds].filter(i=>t.has(i))),this._selectedShapeId&&!t.has(this._selectedShapeId)&&(this._selectedShapeId=null),this._schedulePreviewUpdate(),this.requestUpdate()}_setNestedValue(e,t){const i=e.split(".");let o=this._workingConfig;for(let a=0;a<i.length-1;a++){const s=i[a];if(s==="__proto__"||s==="constructor"||s==="prototype")return;o[s]||(o[s]={}),o=o[s]}const r=i[i.length-1];r==="__proto__"||r==="constructor"||r==="prototype"||(o[r]=t,g.debug("[MSDStudio] Config updated:",{path:e,value:t}),this._schedulePreviewUpdate(),this.requestUpdate())}_schedulePreviewUpdate(){this._previewUpdateTimer&&clearTimeout(this._previewUpdateTimer??void 0),this._previewUpdateTimer=setTimeout(()=>{this._previewUpdateTimer=null,this.requestUpdate(),this.shadowRoot?.querySelector("lcards-msd-live-preview")?._forceRefresh()},300)}_markDirty(){this._schedulePreviewUpdate()}_zoom(e){if(this._reinitializeZoomIfNeeded(),!this._zoomBehavior||!this._zoomContainer){this._previewZoom=Math.max(.25,Math.min(10,this._previewZoom*e)),this.requestUpdate();return}Q(this._zoomContainer).transition().duration(200).call(this._zoomBehavior.scaleBy,e),setTimeout(()=>this.requestUpdate(),250)}_resetZoom(){this._zoomReset()}_detectSvgSourceMode(){const e=this._workingConfig.msd?.base_svg?.source||"";e==="none"||e===""?this._svgSourceMode="none":e.startsWith("builtin:")||!e.includes("/")&&!e.includes("http")?this._svgSourceMode="asset":e.startsWith("media-source://")?this._svgSourceMode="media":this._svgSourceMode="custom"}_detectViewBoxMode(){const e=this._workingConfig.msd?.view_box;this._viewBoxMode=Array.isArray(e)&&e.length===4?"custom":"auto"}_handleSave(){if(this._validationErrors=this._validateConfiguration(),this._validationErrors.length>0){this.requestUpdate(),this._showValidationErrors();return}for(const e of this._workingConfig.msd?.overlays||[])delete e._editorSelected;g.debug("[MSDStudio] Saving config:",this._workingConfig),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._workingConfig},bubbles:true,composed:true})),this._showSuccessToast("Configuration saved successfully!"),this._handleClose()}_handleCancel(){if(this._configHasChanges()){this._confirmAction("Discard unsaved changes?").then(e=>{e&&(g.debug("[MSDStudio] Cancelled - changes discarded"),this._handleClose())});return}g.debug("[MSDStudio] Cancelled"),this._handleClose()}_configHasChanges(){const e=JSON.stringify(this._initialConfig),t=JSON.stringify(this._workingConfig);return e!==t}async _handleReset(){await this._confirmAction("Reset to the configuration the Studio opened with? Undo brings your changes back.")&&(g.debug("[MSDStudio] Resetting to initial config"),this._recordHistory(),this._workingConfig=JSON.parse(JSON.stringify(this._initialConfig)),this._recordHistory({step:true}),this._validationErrors=[],this._showSuccessToast("Configuration reset to initial state"),this._schedulePreviewUpdate(),this.requestUpdate())}_onDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._handleClose()}_handleClose(){this.dispatchEvent(new CustomEvent("closed",{bubbles:true,composed:true}))}_toggleEditMode(){this._liveInteractionEnabled=!this._liveInteractionEnabled,this._liveInteractionEnabled?(this._editModeAutoShown?.boundingBoxes&&(this._showBoundingBoxes=false),this._editModeAutoShown?.anchorMarkers&&(this._showAnchorMarkers=false),this._editModeAutoShown?.routingChannels&&(this._showRoutingChannels=false),this._editModeAutoShown=null):(this._editModeAutoShown={boundingBoxes:!this._showBoundingBoxes,anchorMarkers:!this._showAnchorMarkers,routingChannels:!this._showRoutingChannels},this._showBoundingBoxes=true,this._showAnchorMarkers=true,this._showRoutingChannels=true),this.requestUpdate()}_renderCanvasToolbar(){const e=[{mode:T.VIEW,icon:"mdi:cursor-default",tooltip:"View Mode"},{mode:T.PLACE_ANCHOR,icon:"mdi:map-marker-plus",tooltip:"Place Anchor"},{mode:T.PLACE_CONTROL,icon:"mdi:widgets",tooltip:"Place Control"},{mode:T.CONNECT_LINE,icon:"mdi:vector-line",tooltip:"Connect Line"},{mode:T.QUICK_LABEL,icon:"mdi:label-outline",tooltip:"Quick label (a label and its leader line)"},{mode:T.DRAW_CHANNEL,icon:"mdi:chart-timeline-variant",tooltip:"Draw Channel"},{mode:T.ADD_WAYPOINT,icon:"mdi:map-marker-path",tooltip:"Add Waypoint (Select line first)"}],t=[{key:"show_anchor_markers",prop:"_showAnchorMarkers",icon:"mdi:map-marker",tooltip:"Anchors"},{key:"show_bounding_boxes",prop:"_showBoundingBoxes",icon:"mdi:border-outside",tooltip:"Bounding Boxes"},{key:"show_routing_paths",prop:"_showRoutingPaths",icon:"mdi:vector-line",tooltip:"Routing Paths"},{key:"show_channels",prop:"_showRoutingChannels",icon:"mdi:chart-timeline-variant",tooltip:"Routing Channels"},{key:"show_attachment_points",prop:"_showAttachmentPoints",icon:"mdi:target-variant",tooltip:"Attachment Points"},{key:"show_routing_grid",prop:"_showRoutingGrid",icon:"mdi:grid-large",tooltip:"Routing Grid (router's own search resolution)"},{key:"show_trunks",prop:"_showTrunks",icon:"mdi:source-branch",tooltip:"Discovered Trunks (trunk-and-branch bundling)"}];return f`
            <div class="canvas-toolbar ${this._canvasToolbarExpanded?"":"collapsed"}">
                ${this._canvasToolbarExpanded?f`
                    <div class="canvas-toolbar-buttons">
                        <!-- Tools group: canvas mode selection — changes what clicking on
                             the canvas does (place/draw/connect vs. plain view/select). -->
                        <div class="canvas-toolbar-group">
                            <span class="canvas-toolbar-group-label">Tools</span>
                            ${e.map(i=>f`
                                <button
                                    class="canvas-toolbar-button ${this._activeMode===i.mode?"active":""}"
                                    @click=${async o=>{o.stopPropagation(),await this._setMode(i.mode)}}
                                    title="${i.tooltip}">
                                    <ha-icon icon="${i.icon}"></ha-icon>
                                </button>
                            `)}

                            <!-- Draw Shape buttons: one per kind, since DRAW_SHAPE is a single
                                 mode whose behavior branches on _drawShapeState.kind. All three
                                 share the same mode identifier, so _setMode's own toggle-by-
                                 identity check can't distinguish "switch kind while staying in
                                 draw mode" from "toggle the whole mode off" - handled explicitly
                                 here instead. -->
                            ${[{kind:"polyline",icon:"mdi:vector-polyline",tooltip:"Draw Polyline/Path"},{kind:"rect",icon:"mdi:rectangle-outline",tooltip:"Draw Rectangle"},{kind:"circle",icon:"mdi:circle-outline",tooltip:"Draw Circle"}].map(i=>f`
                                <button
                                    class="canvas-toolbar-button ${this._activeMode===T.DRAW_SHAPE&&this._drawShapeState.kind===i.kind?"active":""}"
                                    @click=${async o=>{o.stopPropagation(),this._activeMode===T.DRAW_SHAPE?(this._drawShapeState.kind===i.kind?(this._activeMode=T.VIEW,this._drawShapeState={kind:null,points:[],drawing:false,currentPoint:null}):this._drawShapeState={kind:i.kind,points:[],drawing:false,currentPoint:null},this._shapeDrawDragCandidate=null,this.requestUpdate()):(await this._setMode(T.DRAW_SHAPE),this._drawShapeState={kind:i.kind,points:[],drawing:false,currentPoint:null},this._shapeDrawDragCandidate=null,this.requestUpdate())}}
                                    title="${i.tooltip}">
                                    <ha-icon icon="${i.icon}"></ha-icon>
                                </button>
                            `)}
                        </div>

                        <!-- Interaction group: Edit Mode (discussion #389) — pauses live-card
                             click interception so overlays can be dragged/resized directly. -->
                        <div class="canvas-toolbar-group">
                            <span class="canvas-toolbar-group-label">Interaction</span>
                            <button
                                class="canvas-toolbar-button ${this._liveInteractionEnabled?"":"active"}"
                                @click=${i=>{i.stopPropagation(),this._toggleEditMode()}}
                                title="${this._liveInteractionEnabled?"Live Preview (click or press E for Edit Mode)":"Edit Mode (click or press E to return to Live Preview)"}">
                                <ha-icon icon="${this._liveInteractionEnabled?"mdi:eye":"mdi:cursor-move"}"></ha-icon>
                            </button>
                        </div>

                        <!-- View-aids group: canvas guides/behavior that don't change what's
                             in the config, only how you see and interact with the canvas. -->
                        <div class="canvas-toolbar-group">
                            <span class="canvas-toolbar-group-label">View</span>
                            <button
                                class="canvas-toolbar-button ${this._showCrosshairs?"active":""}"
                                @click=${i=>{i.stopPropagation(),this._showCrosshairs=!this._showCrosshairs,this.requestUpdate()}}
                                title="Crosshairs">
                                <ha-icon icon="mdi:crosshairs"></ha-icon>
                            </button>

                            <button
                                class="canvas-toolbar-button ${this._showGrid?"active":""}"
                                @click=${i=>{i.stopPropagation(),this._showGridSettings=!this._showGridSettings,this.requestUpdate()}}
                                title="Grid Settings">
                                <ha-icon icon="mdi:grid"></ha-icon>
                            </button>

                            <button
                                class="canvas-toolbar-button ${this._enableSnapping?"active":""}"
                                @click=${i=>{i.stopPropagation(),this._enableSnapping=!this._enableSnapping,this.requestUpdate()}}
                                title="Grid Snapping">
                                <ha-icon icon="mdi:magnet"></ha-icon>
                            </button>
                        </div>

                        <!-- Overlays group: show/hide overlay-type visualizations on the canvas. -->
                        <div class="canvas-toolbar-group">
                            <span class="canvas-toolbar-group-label">Overlays</span>
                            ${t.map(i=>f`
                                <button
                                    class="canvas-toolbar-button ${this[i.prop]?"active":""}"
                                    @click=${o=>{o.stopPropagation(),this[i.prop]=!this[i.prop],this.requestUpdate()}}
                                    title="${i.tooltip}">
                                    <ha-icon icon="${i.icon}"></ha-icon>
                                </button>
                            `)}
                        </div>
                    </div>

                    <!-- Toggle Button (expanded state - right side) -->
                    <button
                        class="canvas-toolbar-toggle"
                        @click=${()=>{this._canvasToolbarExpanded=!this._canvasToolbarExpanded,this.requestUpdate()}}
                        title="Collapse Toolbar">
                        <ha-icon icon="mdi:chevron-right"></ha-icon>
                    </button>
                `:f`
                    <!-- Toggle Button (collapsed state - left side) -->
                    <button
                        class="canvas-toolbar-toggle"
                        @click=${()=>{this._canvasToolbarExpanded=!this._canvasToolbarExpanded,this.requestUpdate()}}
                        title="Expand Toolbar">
                        <ha-icon icon="mdi:tools"></ha-icon>
                    </button>
                `}
            </div>
        `}_renderGridSettingsPopup(){return this._showGridSettings?f`
            <div class="grid-settings-popup">
                <div class="grid-settings-header">
                    <span style="font-weight: var(--ha-font-weight-medium); font-size: var(--ha-font-size-m);">Grid Settings</span>
                    <ha-icon-button
                        @click=${()=>{this._showGridSettings=false,this.requestUpdate()}}
                        style="--mdc-icon-size: 20px;">
                        <ha-icon icon="mdi:close"></ha-icon>
                    </ha-icon-button>
                </div>

                <div class="grid-settings-content">
                    <!-- Enable/Disable Grid -->
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Show Grid"}
                        .selector=${{boolean:{}}}
                        .value=${this._showGrid}
                        @value-changed=${e=>{this._showGrid=e.detail.value,this._updateDebugSetting("grid",e.detail.value)}}>
                    </ha-selector>

                    ${this._showGrid?f`
                        <!-- Grid Spacing Slider -->
                        <div style="margin-top: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:10,max:150,step:5,mode:"slider"}}}
                                .value=${this._gridSpacing}
                                .label=${"Grid Size (vb units)"}
                                @value-changed=${e=>{this._gridSpacing=e.detail.value,this._updateDebugSetting("gridSpacing",e.detail.value)}}>
                            </ha-selector>
                        </div>

                        <!-- Snap to Grid -->
                        <ha-selector
                            style="margin-top: 12px; display: block;"
                            .hass=${this.hass}
                            .label=${"Snap to Grid"}
                            .selector=${{boolean:{}}}
                            .value=${this._enableSnapping}
                            @value-changed=${e=>{this._enableSnapping=e.detail.value}}>
                        </ha-selector>

                        <!-- Grid Color -->
                        <div style="margin-top: 12px;">
                            <label style="display: block; margin-bottom: 4px; font-size: var(--ha-font-size-m);">
                                Grid Color
                            </label>
                            <input
                                type="color"
                                .value=${this._debugSettings.grid_color||"#cccccc"}
                                @input=${e=>this._updateDebugSetting("grid_color",e.target.value)}
                                style="width: 100%; height: 32px; border: 1px solid var(--divider-color); border-radius: 4px; cursor: pointer;">
                        </div>

                        <!-- Grid Opacity -->
                        <div style="margin-top: 12px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:.1,max:1,step:.1,mode:"slider"}}}
                                .value=${this._debugSettings.grid_opacity||.3}
                                .label=${"Grid Opacity"}
                                @value-changed=${e=>this._updateDebugSetting("grid_opacity",e.detail.value)}>
                            </ha-selector>
                        </div>
                    `:""}
                </div>
            </div>
        `:""}_renderTabNav(){const e=[{id:K.BASE_SVG,label:"Base SVG",icon:"mdi:image"},{id:K.ANCHORS,label:"Anchors",icon:"mdi:map-marker"},{id:K.CONTROLS,label:"Controls",icon:"mdi:widgets"},{id:K.LINES,label:"Lines",icon:"mdi:vector-line"},{id:K.SHAPES,label:"Shapes",icon:"mdi:shape"},{id:K.ROUTING,label:"Routing",icon:"mdi:routes"},{id:K.YAML,label:"YAML",icon:"mdi:code-braces"}];return f`
            <ha-tab-group @wa-tab-show=${this._handleMainTabChange}>
                ${e.map(t=>f`
                    <ha-tab-group-tab value="${t.id}" ?active=${this._activeTab===t.id}>
                        <ha-icon icon="${t.icon}"></ha-icon>
                        ${t.label}
                    </ha-tab-group-tab>
                `)}
            </ha-tab-group>
        `}_renderTabContent(){switch(this._activeTab){case K.BASE_SVG:return this._renderBaseSvgTab();case K.ANCHORS:return this._renderAnchorsTab();case K.CONTROLS:return this._renderControlsTab();case K.LINES:return this._renderLinesTab();case K.SHAPES:return this._renderShapesTab();case K.ROUTING:return this._renderRoutingTab();case K.YAML:return this._renderYamlTab();default:return f`<div>Unknown tab</div>`}}_renderSvgSourceHelper(e=""){let t=null,i=null,o=false;e.startsWith("builtin:")?i=e.replace("builtin:",""):e.startsWith("/local/")||e.startsWith("/hacsfiles/")||e.startsWith("/lcards/")||e.startsWith(rn())||e.startsWith("http://")||e.startsWith("https://")?(i=e.trim(),o=true):e.startsWith("media-source://")?(i=e,o=true):e&&(i=e);const r=window.lcards?.core?.assetManager;if(r&&i&&(t=r.getMetadata("svg",i)),t&&Object.keys(t).length>2)return f`
                <div style="
                    margin-top: 12px;
                    padding: 16px;
                    background: linear-gradient(135deg, #4A5C7A 0%, #2C3E50 100%);
                    border-radius: 8px;
                    color: white;
                    box-shadow: var(--ha-box-shadow-m);
                    font-family: var(--lcars-font, var(--lcars-fallback-font, 'Antonio', sans-serif));
                ">
                    <!-- Header -->
                    <div style="
                        display: flex;
                        flex-wrap: wrap;
                        justify-content: space-between;
                        align-items: flex-start;
                        gap: 8px;
                        margin-bottom: 12px;
                        border-bottom: 2px solid rgba(255,255,255,0.3);
                        padding-bottom: 10px;
                    ">
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-size: var(--ha-font-size-xl); font-weight: var(--ha-font-weight-bold); letter-spacing: 1px; line-height: 1.2;">
                                ${t.ship||i}
                            </div>
                            ${t.registry?f`
                                <div style="font-size: var(--ha-font-size-l); font-weight: var(--ha-font-weight-light); letter-spacing: 2px; opacity: 0.9; margin-top: 2px;">
                                    ${t.registry}
                                </div>
                            `:""}
                        </div>
                        ${t.era?f`
                            <div style="
                                background: rgba(255,255,255,0.2);
                                padding: 4px 10px;
                                border-radius: 4px;
                                font-size: var(--ha-font-size-s);
                                font-weight: var(--ha-font-weight-medium);
                                letter-spacing: 0.5px;
                                text-transform: uppercase;
                                max-width: 100%;
                                text-align: right;
                                word-break: break-word;
                            ">
                                ${t.era}
                            </div>
                        `:""}
                    </div>

                    <!-- Ship Details Grid -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px 16px; margin-bottom: 12px; font-size: var(--ha-font-size-m); line-height: 1.5;">
                        ${t.class?f`
                            <div>
                                <div style="opacity: 0.8; font-size: var(--ha-font-size-xs); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Class</div>
                                <div style="font-weight: var(--ha-font-weight-medium);">${t.class}</div>
                            </div>
                        `:""}

                        ${t.author?f`
                            <div>
                                <div style="opacity: 0.8; font-size: var(--ha-font-size-xs); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Author</div>
                                <div style="font-weight: var(--ha-font-weight-medium);">${t.author}</div>
                            </div>
                        `:""}

                        ${t.source?f`
                            <div>
                                <div style="opacity: 0.8; font-size: var(--ha-font-size-xs); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Source</div>
                                <div style="font-weight: var(--ha-font-weight-medium);">${/^https?:\/\//.test(t.source)?f`<a href=${t.source} target="_blank" rel="noopener noreferrer">${t.source}</a>`:t.source}</div>
                            </div>
                        `:""}

                        ${t.license?f`
                            <div>
                                <div style="opacity: 0.8; font-size: var(--ha-font-size-xs); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">License</div>
                                <div style="font-weight: var(--ha-font-weight-medium);">${/^https?:\/\//.test(t.license_url??"")?f`<a href=${t.license_url} target="_blank" rel="noopener noreferrer">${t.license}</a>`:t.license}</div>
                            </div>
                        `:""}
                    </div>

                    <!-- Description -->
                    ${t.description?f`
                        <div style="
                            font-size: var(--ha-font-size-s);
                            line-height: 1.6;
                            opacity: 0.95;
                            font-style: italic;
                            background: rgba(0,0,0,0.15);
                            padding: 8px 10px;
                            border-radius: 4px;
                            margin-bottom: 8px;
                        ">
                            ${t.description}
                        </div>
                    `:""}

                    <!-- Variant Badge -->
                    ${t.variant?f`
                        <div style="
                            display: inline-block;
                            background: rgba(255,255,255,0.25);
                            padding: 4px 10px;
                            border-radius: 12px;
                            font-size: var(--ha-font-size-s);
                            font-weight: var(--ha-font-weight-medium);
                            letter-spacing: 0.5px;
                        ">
                            ${t.variant}
                        </div>
                    `:""}
                </div>
            `;if(o&&e){const s=e.split("/").pop(),l=e.substring(0,e.lastIndexOf("/"));return f`
                <div style="
                    margin-top: 12px;
                    padding: 14px;
                    background: var(--secondary-background-color);
                    border-left: 4px solid var(--info-color, #2196F3);
                    border-radius: 4px;
                    font-size: var(--ha-font-size-m);
                    line-height: 1.6;
                ">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                        <ha-icon icon="mdi:file-document-outline" style="--mdc-icon-size: 20px; color: var(--info-color, #2196F3);"></ha-icon>
                        <strong style="font-size: var(--ha-font-size-m);">External SVG File</strong>
                    </div>

                    <div style="display: grid; gap: 6px; font-size: var(--ha-font-size-s);">
                        <div>
                            <span style="opacity: 0.7;">Filename:</span>
                            <code style="background: var(--markdown-code-background-color, var(--primary-background-color)); padding: 2px 6px; border-radius: 3px; font-size: var(--ha-font-size-s);">${s}</code>
                        </div>
                        <div>
                            <span style="opacity: 0.7;">Path:</span>
                            <code style="background: var(--markdown-code-background-color, var(--primary-background-color)); padding: 2px 6px; border-radius: 3px; font-size: var(--ha-font-size-s);">${l}/</code>
                        </div>
                        <div>
                            <span style="opacity: 0.7;">Full URL:</span>
                            <code style="background: var(--markdown-code-background-color, var(--primary-background-color)); padding: 2px 6px; border-radius: 3px; font-size: var(--ha-font-size-s);">${e}</code>
                        </div>
                    </div>

                    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--divider-color); font-size: var(--ha-font-size-s); opacity: 0.7;">
                        External SVGs don't have embedded metadata. The file will be loaded from the specified path when the card renders.
                    </div>
                </div>
            `}return f`
            <lcards-message type="info">
                A path Home Assistant serves, usually <code>/local/my-ship.svg</code> for a file in your
                <code>www</code> folder, or a full URL (<code>https://…/my-ship.svg</code>; the site must allow it).
            </lcards-message>
        `}_renderViewBoxHelper(){return f`
            <lcards-message type="info">
                The viewBox is the MSD's coordinate system. <strong>Auto</strong> takes it from the SVG (recommended);
                <strong>Custom</strong> sets [minX, minY, width, height].
            </lcards-message>
        `}_handleFiltersChanged(e){g.debug("[MSDStudio] Filters changed:",e.detail.value),this._setNestedValue("msd.base_svg.filters",e.detail.value)}async _handleViewBoxModeChange(e){if(this._viewBoxMode=e,e==="auto")this._workingConfig.msd?.view_box&&(delete this._workingConfig.msd.view_box,this._schedulePreviewUpdate()),await this._autoExtractViewBox();else if(!this._workingConfig.msd.view_box){const t=await this._extractViewBoxFromSvg();t?this._setNestedValue("msd.view_box",t):this._setNestedValue("msd.view_box",[0,0,400,200])}this.requestUpdate()}async _handleSvgSourceChange(e){this._setNestedValue("msd.base_svg.source",e),this._viewBoxMode==="auto"&&await this._autoExtractViewBox()}async _autoExtractViewBox(){const e=this._workingConfig.msd?.base_svg?.source;if(!e||e==="none")return;const t=await this._extractViewBoxFromSvg();t&&this._viewBoxMode==="auto"&&(this._extractedViewBox=t,setTimeout(()=>this._fitToViewport(),50),g.trace("[MSDStudio] Auto-extracted viewBox for preview:",t))}async _extractViewBoxFromSvg(){const e=this._workingConfig.msd?.base_svg?.source;if(!e||e==="none")return null;try{const{getSvgContent:t,getSvgViewBox:i}=await import("./lcards-main-I94FrSAC.js").then(r=>r.f1),o=t(e);if(o){const r=i(o);return g.trace("[MSDStudio] Extracted viewBox from SVG:",r),r}}catch(t){g.error("[MSDStudio] Error extracting viewBox:",t)}return null}_updateViewBoxValue(e,t){const i=[...this._workingConfig.msd?.view_box||[0,0,400,200]];i[e]=parseFloat(t)||0,this._setNestedValue("msd.view_box",i)}_handleSvgSourceModeChange(e,t=this._svgSourceMode){this._svgSourceMode=e,e==="none"?this._viewBoxMode==="auto"&&this._handleViewBoxModeChange("custom"):t==="none"&&this._viewBoxMode==="custom"&&this._handleViewBoxModeChange("auto"),this._schedulePreviewUpdate(),this.requestUpdate()}_getAvailableSvgs(){const e=window.lcards?.core?.assetManager;if(!e)return[{value:"",label:"AssetManager not available"}];try{const i=e.listAssets("svg").filter(o=>!!e.getMetadata("svg",o)?.pack).map(o=>({value:`builtin:${o}`,label:o}));return i.sort((o,r)=>o.label.localeCompare(r.label)),i.length===0?[{value:"",label:"No SVG assets available"}]:i}catch(t){return g.error("[MSDStudio] Error listing SVG assets:",t),[{value:"",label:"Error loading SVG assets"}]}}_renderYamlTab(){return f`
            <div style="padding: 8px;">
                <lcards-studio-yaml-tab
                    .hass=${this.hass}
                    .config=${this._workingConfig}
                    .schema=${this._getMsdSchema()}
                    cardType="msd"
                    note="Edit the complete MSD configuration as YAML. Changes are applied when you save the dialog."
                    @yaml-config-changed=${e=>{this._workingConfig=e.detail.config,this.requestUpdate()}}>
                </lcards-studio-yaml-tab>
            </div>
        `}_lineApplies(e){const t=wl(),i=this._lineFormData??{};return _n(t[e]?.["x-ui-hints"]?.when,o=>i[o]??t[o]?.default)}_getMsdSchema(){try{const e=window.lcards?.core?.configManager;if(!e)return g.warn("[MSDStudio] CoreConfigManager not available"),null;const t=e.getCardSchema("msd");return t?(g.debug("[MSDStudio] Retrieved MSD schema for YAML editor autocomplete"),t):(g.warn("[MSDStudio] MSD schema not found in registry"),null)}catch(e){return g.error("[MSDStudio] Error getting MSD schema:",e),null}}_renderBaseSvgTab(){this._workingConfig.msd||(this._workingConfig.msd={}),this._workingConfig.msd.base_svg||(this._workingConfig.msd.base_svg={source:""});const e=this._workingConfig.msd.base_svg,t=this._workingConfig.msd.view_box||[],i=this._getAvailableSvgs();return this._baseSvgPerformanceExpanded===null&&(this._baseSvgPerformanceExpanded=this._workingConfig.msd?.triggers_update==="all"),f`
            <div style="padding: 8px;">
                <!-- SVG Source Section -->
                <lcards-form-section
                    header="SVG Source"
                    description="Configure the base SVG template for your MSD display"
                    icon="mdi:image"
                    ?expanded=${true}>
                    <div style="display: flex; flex-direction: column; gap: 12px;">
                        <lcards-asset-source-picker .hass=${this.hass} .value=${e.source||""}
                            .assetTypes=${["svg"]} .assetOptions=${i} bareKeys
                            .accept=${["image/svg+xml"]}
                            .label=${"SVG Source Mode"} .assetLabel=${"SVG Asset"}
                            .customLabel=${"Custom SVG Path"} .customHelper=${"Enter custom path (e.g., /local/my-ship.svg)"}
                            .mediaHelper=${"Browse or upload an SVG via the Home Assistant media library"}
                            .noneLabel=${"None (ViewBox Only)"}
                            @value-changed=${o=>{o.stopPropagation(),this._handleSvgSourceChange(o.detail.value)}}
                            @mode-changed=${o=>{o.stopPropagation(),this._handleSvgSourceModeChange(o.detail.mode,o.detail.previous)}}>
                        </lcards-asset-source-picker>
                        ${this._svgSourceMode==="none"?f`
                            <lcards-message type="info">
                                No base SVG: overlays draw on a transparent canvas, so set the viewBox below by hand.
                            </lcards-message>
                        `:""}
                        ${this._renderSvgSourceHelper(e.source)}
                    </div>
                </lcards-form-section>

                <!-- Visibility Section -->
                <lcards-form-section
                    header="Visibility"
                    description="Control whether the base SVG is shown as the visual background"
                    icon="mdi:eye-outline"
                    ?expanded=${false}>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Render base SVG as visible background"}
                        .helper=${"Turn off to use a Background Layer (below) as the visual background instead; the SVG is still parsed for anchors either way."}
                        .selector=${{boolean:{}}}
                        .value=${e.render_visual!==false}
                        @value-changed=${o=>{this._setNestedValue("msd.base_svg.render_visual",o.detail.value)}}>
                    </ha-selector>

                    <ha-selector
                        style="margin-top: 12px; display: block;"
                        .hass=${this.hass}
                        .label=${"Dim base SVG in this preview (not saved)"}
                        .helper=${"Editor convenience only: makes lines/controls easier to see while working here. Never affects the saved config or the live card."}
                        .selector=${{boolean:{}}}
                        .value=${this._baseSvgPreviewDimmed===true}
                        @value-changed=${o=>{this._baseSvgPreviewDimmed=o.detail.value,this._applyBaseSvgPreviewDimming()}}>
                    </ha-selector>
                </lcards-form-section>

                <!-- ViewBox Section -->
                <lcards-form-section
                    header="ViewBox"
                    description="Configure the coordinate system for your MSD display"
                    icon="mdi:grid"
                    ?expanded=${false}>
                    <div style="display: flex; flex-direction: column; gap: 12px;">
                        <ha-radio-group
                            .value=${this._viewBoxMode}
                            @change=${o=>this._handleViewBoxModeChange(o.target.value)}>
                            <ha-radio-option value="auto">Auto-detect from SVG</ha-radio-option>
                            <ha-radio-option value="custom">Custom viewBox</ha-radio-option>
                        </ha-radio-group>

                        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 8px;">
                            <ha-input
                                style="width: 100%; box-sizing: border-box; min-width: 0;"
                                type="number"
                                label="Min X"
                                .value=${String(t[0]||0)}
                                ?disabled=${this._viewBoxMode==="auto"}
                                @input=${o=>this._updateViewBoxValue(0,o.target.value)}>
                            </ha-input>
                            <ha-input
                                style="width: 100%; box-sizing: border-box; min-width: 0;"
                                type="number"
                                label="Min Y"
                                .value=${String(t[1]||0)}
                                ?disabled=${this._viewBoxMode==="auto"}
                                @input=${o=>this._updateViewBoxValue(1,o.target.value)}>
                            </ha-input>
                            <ha-input
                                style="width: 100%; box-sizing: border-box; min-width: 0;"
                                type="number"
                                label="Width"
                                .value=${String(t[2]||400)}
                                ?disabled=${this._viewBoxMode==="auto"}
                                @input=${o=>this._updateViewBoxValue(2,o.target.value)}>
                            </ha-input>
                            <ha-input
                                style="width: 100%; box-sizing: border-box; min-width: 0;"
                                type="number"
                                label="Height"
                                .value=${String(t[3]||200)}
                                ?disabled=${this._viewBoxMode==="auto"}
                                @input=${o=>this._updateViewBoxValue(3,o.target.value)}>
                            </ha-input>
                        </div>
                        ${this._renderViewBoxHelper()}
                    </div>
                </lcards-form-section>

                <!-- Filters Section -->
                <lcards-form-section
                    header="Filters (base_svg)"
                    description="Apply stackable visual filters to the base SVG"
                    icon="mdi:auto-fix"
                    ?expanded=${false}>

                    <lcards-filter-editor
                        .hass=${this.hass}
                        .filters=${e.filters||[]}
                        @filters-changed=${this._handleFiltersChanged}>
                    </lcards-filter-editor>

                </lcards-form-section>

                <!-- Animations Section -->
                <lcards-form-section
                    header="Animations (base_svg)"
                    description="Animate elements inside the base SVG by id/class, separate from the whole-group filter crossfades above"
                    icon="mdi:play-box-outline"
                    ?expanded=${false}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${e.animations||[]}
                        .cardElement=${this._getLivePreviewCardElement()}
                        .searchRootSelector=${"#__msd-base-content"}
                        @animations-changed=${o=>{this._setNestedValue("msd.base_svg.animations",o.detail.value)}}
                        @refresh-targets=${()=>this.requestUpdate()}>
                    </lcards-animation-editor>

                </lcards-form-section>

                <!-- Overlay Group Animations Section -->
                <lcards-form-section
                    header="Animations (Overlay Groups)"
                    description="Bulk-target overlays by CSS selector, e.g. animate every overlay whose id starts with 'shield_' with one declaration"
                    icon="mdi:play-box-multiple-outline"
                    ?expanded=${false}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${this._workingConfig.msd?.animations||[]}
                        .cardElement=${this._getLivePreviewCardElement()}
                        .searchRootSelector=${"#msd-overlay-container"}
                        @animations-changed=${o=>{this._setNestedValue("msd.animations",o.detail.value)}}
                        @refresh-targets=${()=>this.requestUpdate()}>
                    </lcards-animation-editor>

                </lcards-form-section>

                <!-- Background Layers Section -->
                <lcards-form-section
                    header="Background Effects (MSD Background)"
                    description="Animated or static-image backgrounds (grids, starfields, images, etc.), the same layer system used by buttons/elbows"
                    icon="mdi:layers-triple-outline"
                    ?expanded=${false}>

                    <lcards-background-animation-editor
                        .hass=${this.hass}
                        .config=${this._workingConfig.msd?.background_animation??[]}
                        @effects-changed=${o=>{this._setNestedValue("msd.background_animation",o.detail.value)}}>
                    </lcards-background-animation-editor>

                </lcards-form-section>

                <!-- Performance (Advanced) Section -->
                <lcards-form-section
                    header="Performance (Advanced)"
                    description="Card-wide override for how controls receive updates"
                    icon="mdi:speedometer-slow"
                    secondary=${this._workingConfig.msd?.triggers_update==="all"?"Always update all controls":"Default (per-control optimization)"}
                    ?expanded=${this._baseSvgPerformanceExpanded}
                    @expanded-changed=${o=>{this._baseSvgPerformanceExpanded=o.detail.expanded}}>

                    <lcards-message type="warning">
                        Not recommended: every control here then refreshes on every state change, which can make their
                        animations restart. Prefer Update Behavior on the one control that needs it (Controls tab).
                    </lcards-message>

                    <ha-selector
                        style="margin-top: 12px; display: block;"
                        .hass=${this.hass}
                        .label=${"Update all controls on every HASS change"}
                        .selector=${{boolean:{}}}
                        .value=${this._workingConfig.msd?.triggers_update==="all"}
                        @value-changed=${o=>{o.detail.value?(this._setNestedValue("msd.triggers_update","all"),this._baseSvgPerformanceExpanded=true):(this._workingConfig.msd&&delete this._workingConfig.msd.triggers_update,this._schedulePreviewUpdate(),this.requestUpdate())}}>
                    </ha-selector>
                </lcards-form-section>
            </div>
        `}_renderAnchorsTab(){this._workingConfig.msd||(this._workingConfig.msd={}),this._workingConfig.msd.anchors||(this._workingConfig.msd.anchors={});const e=this._workingConfig.msd.anchors,t=Object.entries(e),i=this._getBaseSvgAnchors(),{computed:o,harvested:r}=nl(i),a=Object.entries(r),s=Object.entries(o),l=(this._anchorFilterQuery||"").trim().toLowerCase(),d=h(_=>_.filter(([v])=>!l||v.toLowerCase().includes(l)),"applyFilter"),c=d(a),u=d(s),p=d(t),m=this._workingConfig.msd.base_svg||{};return f`
            <div style="padding: 8px;">
                <!-- Anchor Actions & Visualization Helpers -->
                <div style="display: flex; gap: 8px; margin-bottom: 16px; align-items: center;">
                    <ha-button @click=${this._openAnchorForm}>
                        <ha-icon icon="mdi:map-marker-plus" slot="start"></ha-icon>
                        Add Anchor
                    </ha-button>
                    <ha-button @click=${async _=>{_.stopPropagation(),await this._setMode(T.PLACE_ANCHOR)}}
                               ?disabled=${this._activeMode===T.PLACE_ANCHOR}>
                        <ha-icon icon="mdi:cursor-default-click" slot="start"></ha-icon>
                        Place on Canvas
                    </ha-button>

                    <!-- Right-aligned visualization helpers -->
                    <div style="flex: 1;"></div>
                    <ha-icon-button
                        class="${this._showAnchorMarkers?"active":""}"
                        @click=${()=>{this._showAnchorMarkers=!this._showAnchorMarkers,this.requestUpdate()}}
                        .label=${"Anchor Markers"}>
                        <ha-icon icon="mdi:map-marker"></ha-icon>
                    </ha-icon-button>
                </div>

                <!-- Base SVG Harvesting Controls -->
                <lcards-form-section
                    header="Anchor Harvesting"
                    description="Control which automatic anchor sources run against the base SVG"
                    icon="mdi:image-search-outline"
                    ?expanded=${false}
                    style="margin-bottom: 16px;">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Harvest SVG elements"}
                        .helper=${"Named <circle>/<ellipse>/<text>/<rect>/<g> elements embedded in the base SVG."}
                        .selector=${{boolean:{}}}
                        .value=${m.harvest_svg_elements!==false}
                        @value-changed=${_=>{this._setNestedValue("msd.base_svg.harvest_svg_elements",_.detail.value)}}>
                    </ha-selector>

                    <ha-selector
                        style="margin-top: 12px; display: block;"
                        .hass=${this.hass}
                        .label=${"Compute landmark anchors"}
                        .helper=${"hull_center, extremity_bow/stern/top/bottom, lateral_a/b - derived from the SVG silhouette."}
                        .selector=${{boolean:{}}}
                        .value=${m.harvest_landmarks!==false}
                        @value-changed=${_=>{this._setNestedValue("msd.base_svg.harvest_landmarks",_.detail.value)}}>
                    </ha-selector>
                </lcards-form-section>

                <div style="position: relative; margin-bottom: 16px;">
                    <ha-input
                        label="Filter anchors"
                        placeholder="Filter by name..."
                        .value=${this._anchorFilterQuery}
                        @input=${_=>{this._anchorFilterQuery=_.target.value,this.requestUpdate()}}
                        style="width: 100%;">
                        <ha-icon slot="leadingIcon" icon="mdi:magnify"></ha-icon>
                    </ha-input>
                    ${this._anchorFilterQuery?f`
                        <ha-icon-button
                            style="position: absolute; right: 4px; top: 4px;"
                            @click=${()=>{this._anchorFilterQuery="",this.requestUpdate()}}
                            .label=${"Clear filter"}
                            .path=${"M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"}>
                        </ha-icon-button>
                    `:""}
                </div>

                <!-- Base SVG: Harvested (named <circle>/<ellipse>/<text>/<rect>/<g> elements, read-only) -->
                ${a.length>0?f`
                    <lcards-form-section
                        header="Base SVG: Harvested"
                        description="Named elements harvested from the base SVG (read-only)"
                        icon="mdi:image-marker"
                        ?expanded=${false}
                        style="margin-bottom: 16px;">
                        <lcards-message type="info" style="margin-bottom: 12px;">
                            Anchors from named elements in your base SVG (ids may be tool-generated, like g293).
                            Define an anchor with the same name to override one, or Promote it into User Anchors to rename it.
                        </lcards-message>
                        <div style="display: flex; margin-bottom: 12px;">
                            <ha-button @click=${()=>this._promoteAllAnchors(c)}>
                                <ha-icon icon="mdi:content-duplicate" slot="start"></ha-icon>
                                Promote All${l?` (${c.length})`:""}
                            </ha-button>
                        </div>
                        ${c.length===0?f`
                            <div style="text-align: center; padding: 16px; color: var(--secondary-text-color);">
                                No harvested anchors match "${this._anchorFilterQuery}".
                            </div>
                        `:f`
                            <div style="display: flex; flex-direction: column; gap: 12px;">
                                ${c.map(([_,v])=>this._renderBaseSvgAnchorItem(_,v))}
                            </div>
                        `}
                    </lcards-form-section>
                `:""}

                <!-- Base SVG: Computed (SvgStructureAnalyzer landmarks, read-only) -->
                ${s.length>0?f`
                    <lcards-form-section
                        header="Base SVG: Computed"
                        description="Geometric landmark anchors computed from the SVG silhouette (read-only)"
                        icon="mdi:target"
                        ?expanded=${false}
                        style="margin-bottom: 16px;">
                        <lcards-message type="info" style="margin-bottom: 12px;">
                            These anchors are algorithmically derived from your base SVG's silhouette.
                            <strong>Define a custom anchor with the same name to override, or use Promote to copy one into User Anchors.</strong>
                        </lcards-message>
                        <div style="display: flex; margin-bottom: 12px;">
                            <ha-button @click=${()=>this._promoteAllAnchors(u)}>
                                <ha-icon icon="mdi:content-duplicate" slot="start"></ha-icon>
                                Promote All${l?` (${u.length})`:""}
                            </ha-button>
                        </div>
                        ${u.length===0?f`
                            <div style="text-align: center; padding: 16px; color: var(--secondary-text-color);">
                                No computed anchors match "${this._anchorFilterQuery}".
                            </div>
                        `:f`
                            <div style="display: flex; flex-direction: column; gap: 12px;">
                                ${u.map(([_,v])=>this._renderBaseSvgAnchorItem(_,v))}
                            </div>
                        `}
                    </lcards-form-section>
                `:""}

                <!-- User Anchors (Editable) -->
                <lcards-form-section
                    header="User Anchors"
                    description="Named reference points for positioning overlays"
                    icon="mdi:map-marker-multiple"
                    ?expanded=${true}>
                    ${t.length===0?f`
                        <div style="text-align: center; padding: 24px; color: var(--secondary-text-color);">
                            <ha-icon icon="mdi:map-marker-off" style="--mdc-icon-size: 48px; opacity: 0.5;"></ha-icon>
                            <p>No user anchors defined. Click "Add Anchor" or "Place on Canvas" to create one.</p>
                        </div>
                    `:p.length===0?f`
                        <div style="text-align: center; padding: 16px; color: var(--secondary-text-color);">
                            No user anchors match "${this._anchorFilterQuery}".
                        </div>
                    `:f`
                        <div style="display: flex; flex-direction: column; gap: 12px;">
                            ${p.map(([_,v])=>this._renderAnchorItem(_,v))}
                        </div>
                    `}
                </lcards-form-section>

            </div>
        `}_getLivePreviewCardElement(){return this.shadowRoot?.querySelector("lcards-msd-live-preview")?.shadowRoot?.querySelector(".preview-card-container")?.querySelector("lcards-msd-card")||null}_getBaseSvgAnchors(){return bi(this._workingConfig,this._root)}_renderBaseSvgAnchorItem(e,t){const[i,o]=Array.isArray(t)?t:[0,0];return f`
            <div class="list-item-card" style="opacity: 0.85;">
                <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <ha-icon icon="mdi:image-marker" style="--mdc-icon-size: 32px; color: var(--info-color, #2196F3); flex-shrink: 0;"></ha-icon>
                    <div style="flex: 1; min-width: 140px;">
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 4px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            ${e}
                            <span style="font-size: var(--ha-font-size-s); background: var(--info-color, #2196F3); color: white; padding: 2px 6px; border-radius: 4px;">BASE SVG</span>
                        </div>
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">
                            Position: [${i}, ${o}]
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px; flex-shrink: 0; margin-left: auto;">
                        <ha-icon-button
                            @click=${()=>this._promoteAnchorToUser(e,t)}
                            .label=${"Promote to User Anchor"}
                            .path=${"M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z"}>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._highlightAnchorInPreview(e)}
                            .label=${"Highlight"}
                            .path=${"M12,2A7,7 0 0,1 19,9C19,11.38 17.19,13.47 14.39,17.31C13.57,18.45 12.61,19.74 12,20.65C11.39,19.74 10.43,18.45 9.61,17.31C6.81,13.47 5,11.38 5,9A7,7 0 0,1 12,2M12,6A3,3 0 0,0 9,9A3,3 0 0,0 12,12A3,3 0 0,0 15,9A3,3 0 0,0 12,6Z"}>
                        </ha-icon-button>
                    </div>
                </div>
            </div>
        `}_renderAnchorItem(e,t){const[i,o]=Array.isArray(t)?t:[0,0];return f`
            <div class="list-item-card">
                <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <ha-icon icon="mdi:map-marker" style="--mdc-icon-size: 32px; color: var(--primary-color); flex-shrink: 0;"></ha-icon>
                    <div style="flex: 1; min-width: 140px;">
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 4px;">${e}</div>
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">
                            Position: [${i}, ${o}]
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px; flex-shrink: 0; margin-left: auto;">
                        <ha-icon-button
                            @click=${()=>this._editAnchor(e)}
                            .label=${"Edit"}
                            .path=${"M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"}>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._highlightAnchorInPreview(e)}
                            .label=${"Highlight"}
                            .path=${"M12,2A7,7 0 0,1 19,9C19,11.38 17.19,13.47 14.39,17.31C13.57,18.45 12.61,19.74 12,20.65C11.39,19.74 10.43,18.45 9.61,17.31C6.81,13.47 5,11.38 5,9A7,7 0 0,1 12,2M12,6A3,3 0 0,0 9,9A3,3 0 0,0 12,12A3,3 0 0,0 15,9A3,3 0 0,0 12,6Z"}>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._deleteAnchor(e)}
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                        </ha-icon-button>
                    </div>
                </div>
            </div>
        `}_renderAnchorFormDialog(){const t=!!this._editingAnchorName?`Edit Anchor: ${this._editingAnchorName}`:"Add Anchor",i=this._getBaseSvgAnchors(),o=this._anchorFormName&&i[this._anchorFormName];return f`
            <ha-dialog
                open
                @closed=${r=>{r.stopPropagation(),r.target===r.currentTarget&&this._closeAnchorForm()}}
                .headerTitle=${t}
                style="--ha-dialog-width-md: 500px;">
                <div style="padding: 12px 8px;">
                    ${o?f`
                        <lcards-message type="info" style="margin-bottom: 16px;">
                            This name exists in the base_svg. Your custom anchor will override the SVG anchor.
                        </lcards-message>
                    `:""}

                    <ha-input
                        autofocus
                        label="Anchor Name"
                        .value=${this._anchorFormName}
                        @input=${r=>{this._anchorFormName=r.target.value,this.requestUpdate()}}
                        required
                        hint="Unique identifier for this anchor"
                        style="width: 100%; margin-bottom: 16px;">
                    </ha-input>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <ha-input
                            type="number"
                            label="X Position"
                            .value=${String(this._anchorFormPosition[0]||0)}
                            @input=${r=>this._updateAnchorFormPosition(0,r.target.value)}>
                        </ha-input>
                        <ha-input
                            type="number"
                            label="Y Position"
                            .value=${String(this._anchorFormPosition[1]||0)}
                            @input=${r=>this._updateAnchorFormPosition(1,r.target.value)}>
                        </ha-input>
                    </div>
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" @click=${this._closeAnchorForm} appearance="plain">
                        <ha-icon icon="mdi:close" slot="start"></ha-icon>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" @click=${this._saveAnchor}>
                        <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_openAnchorForm(){this._showAnchorForm=true,this._editingAnchorName=null,this._anchorFormName=this._generateAnchorName(),this._anchorFormPosition=[0,0],this._anchorFormUnit="vb",this.requestUpdate()}_editAnchor(e){const t=this._workingConfig.msd?.anchors?.[e];t&&(this._showAnchorForm=true,this._editingAnchorName=e,this._anchorFormName=e,this._anchorFormPosition=Array.isArray(t)?[...t]:[0,0],this._anchorFormUnit="vb",this.requestUpdate())}_promoteAnchorToUser(e,t){this._showAnchorForm=true,this._editingAnchorName=null,this._anchorFormName=e,this._anchorFormPosition=Array.isArray(t)?[...t]:[0,0],this._anchorFormUnit="vb",this.requestUpdate()}async _promoteAllAnchors(e){const t=this._workingConfig.msd?.anchors||{},i=e.filter(([r])=>!t[r]);if(i.length===0){await this._showDialog("Nothing to Promote","All listed anchors already exist as user anchors.","info");return}if(await this._showConfirmDialog("Promote All",`Copy ${i.length} base SVG anchor${i.length===1?"":"s"} into User Anchors?`,{confirmLabel:"Promote",variant:"primary"})){for(const[r,a]of i){const s=[this._roundToPrecision(a[0]),this._roundToPrecision(a[1])];this._setNestedValue(`msd.anchors.${r}`,s)}g.debug(`[MSDStudio] Promoted ${i.length} base SVG anchors to user anchors`),this._schedulePreviewUpdate(),this.requestUpdate()}}async _saveAnchor(){if(!this._anchorFormName||this._anchorFormName.trim()===""){await this._showDialog("Missing Name","Anchor name is required","error");return}if(!this._editingAnchorName&&(this._workingConfig.msd?.anchors||{})[this._anchorFormName]){await this._showDialog("Duplicate Anchor",`Anchor name "${this._anchorFormName}" already exists`,"error");return}this._editingAnchorName&&this._editingAnchorName!==this._anchorFormName&&delete this._workingConfig.msd.anchors[this._editingAnchorName];const e=`msd.anchors.${this._anchorFormName}`,t=[this._roundToPrecision(this._anchorFormPosition[0]),this._roundToPrecision(this._anchorFormPosition[1])];this._setNestedValue(e,t),this._closeAnchorForm(),g.debug("[MSDStudio] Anchor saved:",this._anchorFormName,t)}async _deleteAnchor(e){await this._showConfirmDialog("Delete Anchor",`Are you sure you want to delete anchor "${e}"?`)&&this._workingConfig.msd?.anchors?.[e]&&(delete this._workingConfig.msd.anchors[e],this._schedulePreviewUpdate(),this.requestUpdate(),g.debug("[MSDStudio] Anchor deleted:",e))}async _showConfirmDialog(e,t,i={}){const{confirmLabel:o="Delete",variant:r="danger"}=i;return new Promise(a=>{const s=document.createElement("ha-dialog");s.headerTitle=e,s.open=true;const l=document.createElement("div");l.textContent=t,l.style.whiteSpace="pre-line",l.style.padding="16px",l.style.lineHeight="1.5",s.appendChild(l);const d=document.createElement("ha-button");d.textContent="Cancel",d.setAttribute("appearance","plain"),r==="danger"&&(d.autofocus=true),d.addEventListener("click",()=>{s.open=false,a(false)});const c=document.createElement("ha-button");c.textContent=o,c.setAttribute("variant",r),r!=="danger"&&(c.autofocus=true),c.addEventListener("click",()=>{s.open=false,a(true)}),s.appendChild(Fi({secondary:[d],primary:[c]})),st(s,()=>{s.remove()}),lt(s,this)})}_closeAnchorForm(){this._showAnchorForm=false,this._editingAnchorName=null,this._anchorFormName="",this._anchorFormPosition=[0,0],this.requestUpdate()}_highlightAnchorInPreview(e){g.trace("[MSDStudio] Highlight anchor in preview:",e),this._highlightedAnchor=e,this.requestUpdate(),setTimeout(()=>{this._highlightedAnchor=null,this.requestUpdate()},2500)}_updateAnchorFormPosition(e,t){this._anchorFormPosition=[...this._anchorFormPosition],this._anchorFormPosition[e]=this._roundToPrecision(parseFloat(t)||0),this.requestUpdate()}_generateAnchorName(){const e=this._workingConfig.msd?.anchors||{};let t=1,i=`anchor_${t}`;for(;e[i];)t++,i=`anchor_${t}`;return i}_handlePreviewDoubleClick(e){const i=e.composedPath()[0];if(this._lineClickTimer&&(clearTimeout(this._lineClickTimer??void 0),this._lineClickTimer=null),this._activeMode===T.DRAW_SHAPE&&this._drawShapeState.kind==="polyline"){e.stopPropagation(),e.preventDefault(),this._finishDrawShapePolyline();return}if(i.tagName==="path"&&i.classList.contains("line-path")||i.tagName==="path"&&i.classList.contains("line-hit-area")){let o;if(i.classList.contains("line-hit-area")?o=i.nextElementSibling?.getAttribute("data-line-id"):o=i.getAttribute("data-line-id"),o){g.debug("[MSDStudioDialog] Double-click on line:",o),this._activeMode===T.ADD_WAYPOINT&&this._exitWaypointMode();const a=(this._workingConfig.msd?.overlays||[]).find(s=>s.id===o&&s.type==="line");a?this._editLine(a):g.warn("[MSDStudioDialog] Line not found:",o),e.stopPropagation(),e.preventDefault();return}}if(this._shapeClickTimer&&(clearTimeout(this._shapeClickTimer??void 0),this._shapeClickTimer=null),i.classList?.contains("shape-path")||i.tagName==="path"&&i.classList.contains("shape-hit-area")){let o;if(i.classList.contains("shape-hit-area")?o=i.nextElementSibling?.getAttribute("data-shape-id"):o=i.getAttribute("data-shape-id"),o){const a=(this._workingConfig.msd?.overlays||[]).find(s=>s.id===o&&s.type==="shape");a?this._editShape(a):g.warn("[MSDStudioDialog] Shape not found:",o),e.stopPropagation(),e.preventDefault();return}}}_handlePreviewClick(e){const i=e.composedPath()[0];if(g.debug("[MSDStudioDialog] Preview click:",{mode:this._activeMode,tagName:i.tagName,classList:i.classList?Array.from(i.classList):[],dataset:i.dataset||{},hasAnchorName:i.hasAttribute?.("data-anchor-name")}),this._activeMode===T.VIEW||this._activeMode===T.ADD_WAYPOINT){if(i.tagName==="path"&&i.classList.contains("line-path")||i.tagName==="path"&&i.classList.contains("line-hit-area")){let o;if(i.classList.contains("line-hit-area")?o=i.nextElementSibling?.getAttribute("data-line-id"):o=i.getAttribute("data-line-id"),o){this._lineClickTimer&&(clearTimeout(this._lineClickTimer??void 0),this._lineClickTimer=null),this._lineClickTimer=setTimeout(()=>{this._selectLine(o),this._lineClickTimer=null},250),e.stopPropagation();return}}if(i.tagName==="path"&&i.classList.contains("shape-path")||i.tagName==="path"&&i.classList.contains("shape-hit-area")){let o;if(i.classList.contains("shape-hit-area")?o=i.nextElementSibling?.getAttribute("data-shape-id"):o=i.getAttribute("data-shape-id"),o){this._shapeClickTimer&&(clearTimeout(this._shapeClickTimer??void 0),this._shapeClickTimer=null),this._shapeClickTimer=setTimeout(()=>{this._selectedShapeId=o,this.requestUpdate(),this._shapeClickTimer=null},250),e.stopPropagation();return}}if(this._activeMode===T.VIEW){if(this._panJustEnded)return;this._selectedLineId=null,this._selectedShapeId=null,this.requestUpdate();return}}if(this._activeMode===T.ADD_WAYPOINT){if(i.classList?.contains("anchor-marker")||i.classList?.contains("interactive-anchor")||i.hasAttribute?.("data-anchor-name")){const a=i.getAttribute("data-anchor-name");if(a&&this._selectedLineId){this._addNamedWaypoint(a),e.stopPropagation();return}}if(i.classList?.contains("waypoint-marker")||i.classList?.contains("corner-radius-handle")){e.stopPropagation();return}if(i.tagName==="DIV"&&(i.classList.contains("preview-scroll-container")||i.classList.contains("preview-container"))&&!this._waypointDragInProgress&&!this._cornerRadiusDragInProgress){this._exitWaypointMode(),e.stopPropagation();return}if(this._selectedLineId){this._handleAddWaypointClick(e);return}}this._activeMode===T.PLACE_ANCHOR?this._handlePlaceAnchorClick(e):this._activeMode===T.PLACE_CONTROL?this._handlePlaceControlClick(e):this._activeMode===T.CONNECT_LINE?this._handleConnectLineClick(e):this._activeMode===T.DRAW_CHANNEL?this._handleDrawChannelClick(e):this._activeMode===T.DRAW_SHAPE?this._handleDrawShapeClick(e):this._activeMode===T.QUICK_LABEL&&this._handleQuickLabelClick(e)}_handlePreviewMouseDown(e){if(this._activeMode===T.DRAW_SHAPE&&(this._drawShapeState.kind==="rect"||this._drawShapeState.kind==="circle")&&this._drawShapeState.points.length===0){const t=this._getPreviewCoordinates(e);if(!t)return;this._shapeDrawDragCandidate={startClientX:e.clientX,startClientY:e.clientY,startCoords:[t.x,t.y],converted:false};return}if(this._activeMode===T.DRAW_CHANNEL&&!this._drawChannelState.startPoint){const t=this._getPreviewCoordinates(e);if(!t)return;this._channelDrawDragCandidate={startClientX:e.clientX,startClientY:e.clientY,startCoords:[t.x,t.y],converted:false};return}if(this._activeMode===T.PLACE_CONTROL&&!this._placeControlDrawState.startPoint){const t=this._getPreviewCoordinates(e);if(!t)return;this._controlDrawDragCandidate={startClientX:e.clientX,startClientY:e.clientY,startCoords:[t.x,t.y],converted:false}}}_handlePreviewMouseMove(e){if(this._shapeDrawDragCandidate&&!this._shapeDrawDragCandidate.converted){const i=e.clientX-this._shapeDrawDragCandidate.startClientX,o=e.clientY-this._shapeDrawDragCandidate.startClientY;Math.hypot(i,o)>4&&(this._shapeDrawDragCandidate.converted=true,this._drawShapeState={kind:this._drawShapeState.kind,points:[this._shapeDrawDragCandidate.startCoords],drawing:true,currentPoint:null})}if(this._channelDrawDragCandidate&&!this._channelDrawDragCandidate.converted){const i=e.clientX-this._channelDrawDragCandidate.startClientX,o=e.clientY-this._channelDrawDragCandidate.startClientY;Math.hypot(i,o)>4&&(this._channelDrawDragCandidate.converted=true,this._drawChannelState={startPoint:this._channelDrawDragCandidate.startCoords,currentPoint:null,drawing:true,tempRectElement:null})}if(this._controlDrawDragCandidate&&!this._controlDrawDragCandidate.converted){const i=e.clientX-this._controlDrawDragCandidate.startClientX,o=e.clientY-this._controlDrawDragCandidate.startClientY;Math.hypot(i,o)>4&&(this._controlDrawDragCandidate.converted=true,this._placeControlDrawState={startPoint:this._controlDrawDragCandidate.startCoords,currentPoint:null,drawing:true})}if(this._showCrosshairs||this._activeMode===T.PLACE_ANCHOR||this._activeMode===T.PLACE_CONTROL){const i=this._getPreviewCoordinatesWithPixels(e);i&&(this._cursorPosition=i,this.requestUpdate())}if(this._activeMode===T.DRAW_CHANNEL&&this._drawChannelState.drawing){const i=this._getPreviewCoordinates(e);i&&(this._drawChannelState.currentPoint=[i.x,i.y],this.requestUpdate())}if(this._activeMode===T.PLACE_CONTROL&&this._placeControlDrawState.drawing){const i=this._getPreviewCoordinates(e);i&&(this._placeControlDrawState.currentPoint=[i.x,i.y],this.requestUpdate())}if(this._activeMode===T.QUICK_LABEL){const i=this._quickLabelSnap(e);i&&(this._quickLabelState={...this._quickLabelState,currentPoint:this._quickLabelState.targetPoint?i.point:null,snap:i})}if(this._activeMode===T.DRAW_SHAPE&&this._drawShapeState.points.length>0){const i=this._getPreviewCoordinates(e);i&&(this._drawShapeState.currentPoint=[i.x,i.y],this.requestUpdate())}}_handlePreviewMouseLeave(){this._cursorPosition=null,this._drawChannelState.drawing&&(this._drawChannelState.currentPoint=null),this._placeControlDrawState.drawing&&(this._placeControlDrawState.currentPoint=null),(this._quickLabelState.currentPoint||this._quickLabelState.snap)&&(this._quickLabelState={...this._quickLabelState,currentPoint:null,snap:null}),this._shapeDrawDragCandidate&&!this._shapeDrawDragCandidate.converted&&(this._shapeDrawDragCandidate=null),this._channelDrawDragCandidate&&!this._channelDrawDragCandidate.converted&&(this._channelDrawDragCandidate=null),this._controlDrawDragCandidate&&!this._controlDrawDragCandidate.converted&&(this._controlDrawDragCandidate=null),this.requestUpdate()}_handlePlaceAnchorClick(e){g.debug(`[MSDStudio] _handlePlaceAnchorClick ENTRY - mode: ${this._activeMode}`);const t=this._getPreviewCoordinates(e);if(!t){g.warn("[MSDStudio] Could not get preview coordinates");return}g.debug("[MSDStudio] Place anchor at:",t);const{x:i,y:o}=t;this._showAnchorForm=true,this._editingAnchorName=null,this._anchorFormName=this._generateAnchorName(),this._anchorFormPosition=[i,o],this._anchorFormUnit="vb",this._activeMode=T.VIEW,this.requestUpdate()}_handlePlaceControlClick(e){g.debug(`[MSDStudio] _handlePlaceControlClick ENTRY - mode: ${this._activeMode}`);const t=this._getPreviewCoordinates(e);if(!t){g.warn("[MSDStudio] Could not get preview coordinates");return}if(!this._placeControlDrawState.startPoint){this._placeControlDrawState.startPoint=[t.x,t.y],this._placeControlDrawState.drawing=true,this._controlDrawDragCandidate=null,g.trace("[MSDStudio] Place control draw started at:",t),this.requestUpdate();return}this._finishPlaceControl(this._placeControlDrawState.startPoint,[t.x,t.y])}_finishPlaceControl(e,t){const[i,o]=e,[r,a]=t,s=Math.abs(r-i),l=Math.abs(a-o);let d,c,u,p;if(s<10&&l<10)d=i,c=o,u=100,p=100;else{const w=Math.min(i,r),y=Math.min(o,a);u=s,p=l,d=w+u/2,c=y+p/2}this._placeControlDrawState={startPoint:null,currentPoint:null,drawing:false},this._controlDrawDragCandidate=null;const m=this._workingConfig.msd?.overlays||[];let _=m.filter(w=>w.type==="control").length+1,v=`control_${_}`;for(;m.find(w=>w.id===v);)_++,v=`control_${_}`;this._editingControlId=v,this._controlFormId=v,this._controlFormPosition=[Math.round(d),Math.round(c)],this._controlFormSize=[Math.round(u),Math.round(p)],this._controlFormAttachment="center",this._controlFormPositionSide="center",this._controlFormObstacle=true,this._controlFormZIndex=null,this._controlFormLocked=false,this._controlFormTriggersUpdateMode="specific",this._controlFormTriggersUpdateEntities=[],this._controlFormTriggersUpdateExpanded=false,this._controlFormCard={type:""},this._controlFormAnimations=[],this._controlFormActiveSubtab="placement",this._showControlForm=true,this._activeMode=T.VIEW,this.requestUpdate()}_handleDragStart(e,t){e.stopPropagation(),e.preventDefault(),g.debug("[MSDStudio] Drag start:",t);const i=this._findControl(t);if(!i){g.warn("[MSDStudio] Control not found for drag:",t);return}if(i.locked)return;const l=this._root.querySelector("lcards-msd-live-preview")?.shadowRoot?.querySelector(".preview-card-container")?.querySelector("lcards-msd-card")?._msdPipeline?.getResolvedModel()?.anchors||{};let d;if(i.position&&Array.isArray(i.position))d=[...i.position];else if(i.position||i.anchor){if(d=this._resolveEditorControlPosition(i,l),!d){g.warn("[MSDStudio] Could not resolve position for drag:",i.position||i.anchor);return}d=[...d]}else{g.warn("[MSDStudio] Control has no position or anchor");return}const c=this._getPreviewCoordinatesFromMouseEvent(e);if(!c){g.warn("[MSDStudio] Could not get coordinates for drag start");return}const u=c.x-d[0],p=c.y-d[1];this._dragState={active:true,controlId:t,startPos:[c.x,c.y],originalPos:d,offsetX:u,offsetY:p};const m=this._root.querySelector(".preview-panel");m&&m.classList.add("dragging"),this._boundDragMouseMove&&document.removeEventListener("mousemove",this._boundDragMouseMove),this._boundDragMouseUp&&document.removeEventListener("mouseup",this._boundDragMouseUp),this._boundDragMouseMove=this._handleDrag.bind(this),this._boundDragMouseUp=this._handleDragMouseUp.bind(this),document.addEventListener("mousemove",this._boundDragMouseMove),document.addEventListener("mouseup",this._boundDragMouseUp),this.requestUpdate()}_roundToPrecision(e,t=2){const i=Math.pow(10,t);return Math.round(e*i)/i}_handleDrag(e){if(!this._dragState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);if(!t)return;let i=t.x-this._dragState.offsetX,o=t.y-this._dragState.offsetY;this._enableSnapping&&this._gridSpacing&&(i=Math.round(i/this._gridSpacing)*this._gridSpacing,o=Math.round(o/this._gridSpacing)*this._gridSpacing);const r=this._findControl(this._dragState.controlId);r&&(typeof r.position=="string"||r.anchor&&delete r.anchor,r.position=[this._roundToPrecision(i),this._roundToPrecision(o)],this.requestUpdate())}_handleDragMouseUp(e){if(!this._dragState.active)return;g.debug("[MSDStudio] Drag end:",this._dragState.controlId);const t=this._root.querySelector(".preview-panel");t&&t.classList.remove("dragging"),this._dragState={active:false,controlId:null,startPos:null,originalPos:null,offsetX:0,offsetY:0},this._boundDragMouseMove&&(document.removeEventListener("mousemove",this._boundDragMouseMove),this._boundDragMouseMove=null),this._boundDragMouseUp&&(document.removeEventListener("mouseup",this._boundDragMouseUp),this._boundDragMouseUp=null),this._schedulePreviewUpdate(),this.requestUpdate()}_handleDragEnd(e){if(this._mouseDownPos=null,this._shapeDrawDragCandidate?.converted){const t=this._getPreviewCoordinates(e);t&&this._drawShapeState.points.length?(this._finishDrawShapeRect(this._drawShapeState.kind,this._drawShapeState.points[0],[t.x,t.y]),this.requestUpdate()):this._shapeDrawDragCandidate=null}if(this._channelDrawDragCandidate?.converted){const t=this._getPreviewCoordinates(e);t&&this._drawChannelState.startPoint?(this._finishDrawChannel(this._drawChannelState.startPoint,[t.x,t.y]),this.requestUpdate()):this._channelDrawDragCandidate=null}if(this._controlDrawDragCandidate?.converted){const t=this._getPreviewCoordinates(e);t&&this._placeControlDrawState.startPoint?(this._finishPlaceControl(this._placeControlDrawState.startPoint,[t.x,t.y]),this.requestUpdate()):this._controlDrawDragCandidate=null}}_getAttachmentOffset(e,t,i){const o={"top-left":[0,0],top:[-t/2,0],"top-center":[-t/2,0],"top-right":[-t,0],left:[0,-i/2],center:[-t/2,-i/2],"middle-center":[-t/2,-i/2],right:[-t,-i/2],"bottom-left":[0,-i],bottom:[-t/2,-i],"bottom-center":[-t/2,-i],"bottom-right":[-t,-i]};return o[e]||o["top-left"]}_renderLiveCoordBadge(e,t,i,o){if(t&&Array.isArray(o)){const[r,a]=o;return f`
                <div class="live-coord-badge" style="top: 50%; left: 50%; transform: translate(-50%, -50%);">
                    ${Math.round(r)} × ${Math.round(a)}
                </div>
            `}if(e&&Array.isArray(i)){const[r,a]=i;return f`
                <div class="live-coord-badge" style="bottom: -28px; left: 50%; transform: translateX(-50%);">
                    ${Math.round(r)}, ${Math.round(a)}
                </div>
            `}return""}_renderResizeHandles(e,t,i,o){return f`
            ${["tl","t","tr","r","br","b","bl","l"].map(a=>{const s=o&&this._resizeState.handle===a;return f`
                    <div
                        class="resize-handle ${a} ${s?"active":""}"
                        data-handle="${a}"
                        @mousedown=${l=>this._handleResizeStart(l,e,a)}>
                    </div>
                `})}
        `}_handleResizeStart(e,t,i){e.stopPropagation(),e.preventDefault(),g.debug("[MSDStudio] Resize start:",t,i);const o=this._findControl(t);if(!o){g.warn("[MSDStudio] Control not found for resize:",t);return}if(o.locked)return;const d=this._root.querySelector("lcards-msd-live-preview")?.shadowRoot?.querySelector(".preview-card-container")?.querySelector("lcards-msd-card")?._msdPipeline?.getResolvedModel()?.anchors||{};let c;if(o.position&&Array.isArray(o.position))c=[...o.position];else if(o.position||o.anchor){if(c=this._resolveEditorControlPosition(o,d),!c){g.warn("[MSDStudio] Could not resolve position for resize:",o.position||o.anchor);return}c=[...c]}else{g.warn("[MSDStudio] Control has no position or anchor");return}const u=o.size?[...o.size]:[100,100],p=this._getPreviewCoordinatesFromMouseEvent(e);if(!p){g.warn("[MSDStudio] Could not get coordinates for resize start");return}const m=o.attachment||"center",_=this._getAttachmentOffset(m,u[0],u[1]),v=[c[0]+_[0],c[1]+_[1]];this._resizeState={active:true,controlId:t,handle:i,startPos:[p.x,p.y],startSize:u,startPosition:v},this._boundResizeMouseMove&&document.removeEventListener("mousemove",this._boundResizeMouseMove),this._boundResizeMouseUp&&document.removeEventListener("mouseup",this._boundResizeMouseUp),this._boundResizeMouseMove=this._handleResize.bind(this),this._boundResizeMouseUp=this._handleResizeMouseUp.bind(this),document.addEventListener("mousemove",this._boundResizeMouseMove),document.addEventListener("mouseup",this._boundResizeMouseUp),this.requestUpdate()}_handleResize(e){if(!this._resizeState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);if(!t)return;const i=t.x-this._resizeState.startPos[0],o=t.y-this._resizeState.startPos[1],r=this._findControl(this._resizeState.controlId);if(!r)return;typeof r.position=="string"||r.anchor&&delete r.anchor,r.size||(r.size=[100,100]);const[a,s]=this._resizeState.startSize,[l,d]=this._resizeState.startPosition,c=this._resizeState.handle;let u=a,p=s,m=l,_=d;switch(c){case"tl":u=a-i,p=s-o,m=l+i,_=d+o;break;case"t":p=s-o,_=d+o;break;case"tr":u=a+i,p=s-o,_=d+o;break;case"r":u=a+i;break;case"br":u=a+i,p=s+o;break;case"b":p=s+o;break;case"bl":u=a-i,p=s+o,m=l+i;break;case"l":u=a-i,m=l+i;break}const v=20;u<v&&(u=v,c.includes("l")&&(m=l+a-v)),p<v&&(p=v,c.includes("t")&&(_=d+s-v)),this._enableSnapping&&this._gridSpacing&&(u=Math.round(u/this._gridSpacing)*this._gridSpacing,p=Math.round(p/this._gridSpacing)*this._gridSpacing,m=Math.round(m/this._gridSpacing)*this._gridSpacing,_=Math.round(_/this._gridSpacing)*this._gridSpacing);const w=r.attachment||"center",y=this._getAttachmentOffset(w,u,p),x=m-y[0],$=_-y[1];r.size=[this._roundToPrecision(u),this._roundToPrecision(p)],r.position=[this._roundToPrecision(x),this._roundToPrecision($)],this.requestUpdate()}_handleResizeMouseUp(e){this._resizeState.active&&(g.debug("[MSDStudio] Resize end:",this._resizeState.controlId),this._resizeState={active:false,controlId:null,handle:null,startPos:null,startSize:null,startPosition:null},this._boundResizeMouseMove&&(document.removeEventListener("mousemove",this._boundResizeMouseMove),this._boundResizeMouseMove=null),this._boundResizeMouseUp&&(document.removeEventListener("mouseup",this._boundResizeMouseUp),this._boundResizeMouseUp=null),this._schedulePreviewUpdate(),this.requestUpdate())}_handleShapeDragStart(e,t){e.stopPropagation(),e.preventDefault();const i=this._findControl(t);if(!i||!Array.isArray(i.position)){g.warn("[MSDStudio] Shape not found or has no literal position for drag:",t);return}if(i.locked)return;const o=this._getPreviewCoordinatesFromMouseEvent(e);if(!o)return;const r=[...i.position];this._shapeDragState={active:true,shapeId:t,startPos:[o.x,o.y],originalPos:r,offsetX:o.x-r[0],offsetY:o.y-r[1]};const a=this._root.querySelector(".preview-panel");a&&a.classList.add("dragging"),this._boundShapeDragMouseMove&&document.removeEventListener("mousemove",this._boundShapeDragMouseMove),this._boundShapeDragMouseUp&&document.removeEventListener("mouseup",this._boundShapeDragMouseUp),this._boundShapeDragMouseMove=this._handleShapeDrag.bind(this),this._boundShapeDragMouseUp=this._handleShapeDragMouseUp.bind(this),document.addEventListener("mousemove",this._boundShapeDragMouseMove),document.addEventListener("mouseup",this._boundShapeDragMouseUp),this.requestUpdate()}_handleShapeDrag(e){if(!this._shapeDragState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);if(!t)return;let i=t.x-this._shapeDragState.offsetX,o=t.y-this._shapeDragState.offsetY;this._enableSnapping&&this._gridSpacing&&(i=Math.round(i/this._gridSpacing)*this._gridSpacing,o=Math.round(o/this._gridSpacing)*this._gridSpacing);const r=this._findControl(this._shapeDragState.shapeId);r&&(r.position=[this._roundToPrecision(i),this._roundToPrecision(o)],this.requestUpdate())}_handleShapeDragMouseUp(e){if(!this._shapeDragState.active)return;g.debug("[MSDStudio] Shape drag end:",this._shapeDragState.shapeId);const t=this._root.querySelector(".preview-panel");t&&t.classList.remove("dragging"),this._shapeDragState={active:false,shapeId:null,startPos:null,originalPos:null,offsetX:0,offsetY:0},this._boundShapeDragMouseMove&&(document.removeEventListener("mousemove",this._boundShapeDragMouseMove),this._boundShapeDragMouseMove=null),this._boundShapeDragMouseUp&&(document.removeEventListener("mouseup",this._boundShapeDragMouseUp),this._boundShapeDragMouseUp=null),this._schedulePreviewUpdate(),this.requestUpdate()}_renderShapeResizeHandles(e,t,i,o){return f`
            ${["tl","t","tr","r","br","b","bl","l"].map(a=>{const s=o&&this._shapeResizeState.handle===a;return f`
                    <div
                        class="resize-handle ${a} ${s?"active":""}"
                        data-handle="${a}"
                        @mousedown=${l=>this._handleShapeResizeStart(l,e,a)}>
                    </div>
                `})}
        `}_handleShapeResizeStart(e,t,i){e.stopPropagation(),e.preventDefault();const o=this._findControl(t);if(!o||!Array.isArray(o.position)){g.warn("[MSDStudio] Shape not found or has no literal position for resize:",t);return}if(o.locked)return;const r=this._getPreviewCoordinatesFromMouseEvent(e);r&&(this._shapeResizeState={active:true,shapeId:t,handle:i,startPos:[r.x,r.y],startSize:o.size?[...o.size]:[100,60],startPosition:[...o.position]},this._boundShapeResizeMouseMove&&document.removeEventListener("mousemove",this._boundShapeResizeMouseMove),this._boundShapeResizeMouseUp&&document.removeEventListener("mouseup",this._boundShapeResizeMouseUp),this._boundShapeResizeMouseMove=this._handleShapeResize.bind(this),this._boundShapeResizeMouseUp=this._handleShapeResizeMouseUp.bind(this),document.addEventListener("mousemove",this._boundShapeResizeMouseMove),document.addEventListener("mouseup",this._boundShapeResizeMouseUp),this.requestUpdate())}_handleShapeResize(e){if(!this._shapeResizeState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);if(!t)return;const i=t.x-this._shapeResizeState.startPos[0],o=t.y-this._shapeResizeState.startPos[1],r=this._findControl(this._shapeResizeState.shapeId);if(!r)return;const[a,s]=this._shapeResizeState.startSize,[l,d]=this._shapeResizeState.startPosition,c=this._shapeResizeState.handle;let u=a,p=s,m=l,_=d;switch(c){case"tl":u=a-i,p=s-o,m=l+i,_=d+o;break;case"t":p=s-o,_=d+o;break;case"tr":u=a+i,p=s-o,_=d+o;break;case"r":u=a+i;break;case"br":u=a+i,p=s+o;break;case"b":p=s+o;break;case"bl":u=a-i,p=s+o,m=l+i;break;case"l":u=a-i,m=l+i;break}const v=10;u<v&&(u=v,c.includes("l")&&(m=l+a-v)),p<v&&(p=v,c.includes("t")&&(_=d+s-v)),this._enableSnapping&&this._gridSpacing&&(u=Math.round(u/this._gridSpacing)*this._gridSpacing,p=Math.round(p/this._gridSpacing)*this._gridSpacing,m=Math.round(m/this._gridSpacing)*this._gridSpacing,_=Math.round(_/this._gridSpacing)*this._gridSpacing),r.size=[this._roundToPrecision(u),this._roundToPrecision(p)],r.position=[this._roundToPrecision(m),this._roundToPrecision(_)],this.requestUpdate()}_handleShapeResizeMouseUp(e){this._shapeResizeState.active&&(g.debug("[MSDStudio] Shape resize end:",this._shapeResizeState.shapeId),this._shapeResizeState={active:false,shapeId:null,handle:null,startPos:null,startSize:null,startPosition:null},this._boundShapeResizeMouseMove&&(document.removeEventListener("mousemove",this._boundShapeResizeMouseMove),this._boundShapeResizeMouseMove=null),this._boundShapeResizeMouseUp&&(document.removeEventListener("mouseup",this._boundShapeResizeMouseUp),this._boundShapeResizeMouseUp=null),this._schedulePreviewUpdate(),this.requestUpdate())}_handleShapeVertexMouseDown(e,t,i){e.stopPropagation(),e.preventDefault(),!this._findControl(t)?.locked&&(this._shapeVertexDragInProgress=true,this._shapeVertexDragState={shapeId:t,vertexIndex:i,startX:e.clientX,startY:e.clientY},this._boundShapeVertexMouseMove=this._handleShapeVertexMouseMove.bind(this),this._boundShapeVertexMouseUp=this._handleShapeVertexMouseUp.bind(this),document.addEventListener("mousemove",this._boundShapeVertexMouseMove),document.addEventListener("mouseup",this._boundShapeVertexMouseUp),this.requestUpdate())}_handleShapeVertexMouseMove(e){if(!this._shapeVertexDragState)return;e.preventDefault();const{shapeId:t,vertexIndex:i}=this._shapeVertexDragState,o=this._getPreviewCoordinatesFromMouseEvent(e);if(!o)return;let{x:r,y:a}=o;if(this._enableSnapping&&this._gridSpacing>0){const d=io(r,a,this._gridSpacing);r=d[0],a=d[1]}const l=(this._workingConfig.msd?.overlays||[]).find(d=>d.id===t&&d.type==="shape");l&&Array.isArray(l.points)&&l.points[i]!==void 0&&(l.points[i]=[this._roundToPrecision(r),this._roundToPrecision(a)],this._shapeFormData?.id===t&&this._shapeFormData.points&&(this._shapeFormData.points[i]=l.points[i]),this._schedulePreviewUpdate(),this.requestUpdate())}_handleShapeVertexMouseUp(e){this._shapeVertexDragState&&(e.preventDefault(),e.stopPropagation(),this._shapeVertexDragState=null,this._boundShapeVertexMouseMove&&(document.removeEventListener("mousemove",this._boundShapeVertexMouseMove),this._boundShapeVertexMouseMove=null),this._boundShapeVertexMouseUp&&(document.removeEventListener("mouseup",this._boundShapeVertexMouseUp),this._boundShapeVertexMouseUp=null),setTimeout(()=>{this._shapeVertexDragInProgress=false},150),this.requestUpdate())}_handleShapeVertexDoubleClick(e,t,i){e.stopPropagation(),e.preventDefault();const r=(this._workingConfig.msd?.overlays||[]).find(a=>a.id===t&&a.type==="shape");if(!r||!Array.isArray(r.points)||r.points.length<=2){g.warn("[MSDStudio] Cannot delete vertex — polyline needs at least 2 points");return}r.points.splice(i,1),this._shapeFormData?.id===t&&(this._shapeFormData.points=[...r.points]),this._schedulePreviewUpdate(),this.requestUpdate()}_handleShapeSegmentInsertClick(e,t,i,o,r){e.stopPropagation(),e.preventDefault();const s=(this._workingConfig.msd?.overlays||[]).find(l=>l.id===t&&l.type==="shape");!s||!Array.isArray(s.points)||(s.points.splice(i,0,[this._roundToPrecision(o),this._roundToPrecision(r)]),this._shapeFormData?.id===t&&(this._shapeFormData.points=[...s.points]),this._schedulePreviewUpdate(),this.requestUpdate())}_handleAnchorDragStart(e,t){e.stopPropagation(),e.preventDefault(),g.debug("[MSDStudio] Anchor drag start:",t);const o=(this._workingConfig.msd?.anchors||{})[t];if(!o||!Array.isArray(o)){g.warn("[MSDStudio] Anchor not found for drag:",t);return}const r=this._getPreviewCoordinatesFromMouseEvent(e);if(!r){g.warn("[MSDStudio] Could not get coordinates for anchor drag start");return}this._anchorDragState={active:true,anchorName:t,startPos:[r.x,r.y],originalPos:[...o]},this._boundAnchorDragMouseMove&&document.removeEventListener("mousemove",this._boundAnchorDragMouseMove),this._boundAnchorDragMouseUp&&document.removeEventListener("mouseup",this._boundAnchorDragMouseUp),this._boundAnchorDragMouseMove=this._handleAnchorDrag.bind(this),this._boundAnchorDragMouseUp=this._handleAnchorDragMouseUp.bind(this),document.addEventListener("mousemove",this._boundAnchorDragMouseMove),document.addEventListener("mouseup",this._boundAnchorDragMouseUp),this.requestUpdate()}_handleAnchorDrag(e){if(!this._anchorDragState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);if(!t)return;let i=t.x,o=t.y;this._enableSnapping&&this._gridSpacing&&(i=Math.round(i/this._gridSpacing)*this._gridSpacing,o=Math.round(o/this._gridSpacing)*this._gridSpacing);const r=this._workingConfig.msd?.anchors||{};r[this._anchorDragState.anchorName]&&(r[this._anchorDragState.anchorName]=[this._roundToPrecision(i),this._roundToPrecision(o)],this.requestUpdate())}_handleAnchorDragMouseUp(e){this._anchorDragState.active&&(g.debug("[MSDStudio] Anchor drag end:",this._anchorDragState.anchorName),this._anchorDragState={active:false,anchorName:null,startPos:null,originalPos:null},this._boundAnchorDragMouseMove&&(document.removeEventListener("mousemove",this._boundAnchorDragMouseMove),this._boundAnchorDragMouseMove=null),this._boundAnchorDragMouseUp&&(document.removeEventListener("mouseup",this._boundAnchorDragMouseUp),this._boundAnchorDragMouseUp=null),this._schedulePreviewUpdate(),this.requestUpdate())}_handleAnchorDoubleClick(e,t){e.stopPropagation(),e.preventDefault(),g.debug("[MSDStudio] Anchor double-click:",t);const o=(this._workingConfig.msd?.anchors||{})[t];if(!o||!Array.isArray(o)){g.warn("[MSDStudio] Anchor not found:",t);return}this._editingAnchorName=t,this._anchorFormName=t,this._anchorFormPosition=[...o],this._anchorFormUnit="vb",this._showAnchorForm=true,this.requestUpdate()}_renderChannelResizeHandles(e,t,i,o){return f`
            ${["tl","t","tr","r","br","b","bl","l"].map(a=>{const s=o&&this._channelResizeState.handle===a;return f`
                    <div
                        class="resize-handle ${a} ${s?"active":""}"
                        data-handle="${a}"
                        style="background: #00FFAA; border-color: #00FFAA;"
                        @mousedown=${l=>this._handleChannelResizeStart(l,e,a)}>
                    </div>
                `})}
        `}_handleChannelDragStart(e,t){e.stopPropagation(),e.preventDefault();const o=(this._workingConfig.msd?.channels||{})[t];if(!o||!o.bounds){g.warn("[MSDStudio] Channel not found or has no bounds for drag:",t);return}const r=this._getPreviewCoordinatesFromMouseEvent(e);if(!r){g.warn("[MSDStudio] Could not get coordinates for channel drag start");return}this._channelDragState={active:true,channelId:t,startPos:[r.x,r.y],startBounds:[...o.bounds]},this._boundChannelDragMouseMove&&document.removeEventListener("mousemove",this._boundChannelDragMouseMove),this._boundChannelDragMouseUp&&document.removeEventListener("mouseup",this._boundChannelDragMouseUp),this._boundChannelDragMouseMove=this._handleChannelDrag.bind(this),this._boundChannelDragMouseUp=this._handleChannelDragMouseUp.bind(this),document.addEventListener("mousemove",this._boundChannelDragMouseMove),document.addEventListener("mouseup",this._boundChannelDragMouseUp),this.requestUpdate()}_handleChannelDrag(e){if(!this._channelDragState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);if(!t)return;const i=t.x-this._channelDragState.startPos[0],o=t.y-this._channelDragState.startPos[1],a=(this._workingConfig.msd?.channels||{})[this._channelDragState.channelId];if(!a)return;const[s,l,d,c]=this._channelDragState.startBounds;let u=s+i,p=l+o;this._enableSnapping&&this._gridSpacing&&(u=Math.round(u/this._gridSpacing)*this._gridSpacing,p=Math.round(p/this._gridSpacing)*this._gridSpacing),a.bounds=[this._roundToPrecision(u),this._roundToPrecision(p),d,c],this.requestUpdate()}_handleChannelDragMouseUp(e){this._channelDragState.active&&(g.debug("[MSDStudio] Channel drag end:",this._channelDragState.channelId),this._channelDragState={active:false,channelId:null,startPos:null,startBounds:null},this._boundChannelDragMouseMove&&(document.removeEventListener("mousemove",this._boundChannelDragMouseMove),this._boundChannelDragMouseMove=null),this._boundChannelDragMouseUp&&(document.removeEventListener("mouseup",this._boundChannelDragMouseUp),this._boundChannelDragMouseUp=null),this._schedulePreviewUpdate(),this.requestUpdate())}_handleChannelResizeStart(e,t,i){e.stopPropagation(),e.preventDefault(),g.debug("[MSDStudio] Channel resize start:",t,i);const r=(this._workingConfig.msd?.channels||{})[t];if(!r||!r.bounds){g.warn("[MSDStudio] Channel not found or has no bounds:",t);return}const a=this._getPreviewCoordinatesFromMouseEvent(e);if(!a){g.warn("[MSDStudio] Could not get coordinates for channel resize start");return}this._channelResizeState={active:true,channelId:t,handle:i,startPos:[a.x,a.y],startBounds:[...r.bounds]},this._boundChannelResizeMouseMove&&document.removeEventListener("mousemove",this._boundChannelResizeMouseMove),this._boundChannelResizeMouseUp&&document.removeEventListener("mouseup",this._boundChannelResizeMouseUp),this._boundChannelResizeMouseMove=this._handleChannelResize.bind(this),this._boundChannelResizeMouseUp=this._handleChannelResizeMouseUp.bind(this),document.addEventListener("mousemove",this._boundChannelResizeMouseMove),document.addEventListener("mouseup",this._boundChannelResizeMouseUp),this.requestUpdate()}_handleChannelResize(e){if(!this._channelResizeState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);if(!t)return;const i=t.x-this._channelResizeState.startPos[0],o=t.y-this._channelResizeState.startPos[1],a=(this._workingConfig.msd?.channels||{})[this._channelResizeState.channelId];if(!a)return;const[s,l,d,c]=this._channelResizeState.startBounds,u=this._channelResizeState.handle;let p=s,m=l,_=d,v=c;switch(u){case"tl":_=d-i,v=c-o,p=s+i,m=l+o;break;case"t":v=c-o,m=l+o;break;case"tr":_=d+i,v=c-o,m=l+o;break;case"r":_=d+i;break;case"br":_=d+i,v=c+o;break;case"b":v=c+o;break;case"bl":_=d-i,v=c+o,p=s+i;break;case"l":_=d-i,p=s+i;break}const w=50;_<w&&(_=w,u.includes("l")&&(p=s+d-w)),v<w&&(v=w,u.includes("t")&&(m=l+c-w)),this._enableSnapping&&this._gridSpacing&&(_=Math.round(_/this._gridSpacing)*this._gridSpacing,v=Math.round(v/this._gridSpacing)*this._gridSpacing,p=Math.round(p/this._gridSpacing)*this._gridSpacing,m=Math.round(m/this._gridSpacing)*this._gridSpacing),a.bounds=[this._roundToPrecision(p),this._roundToPrecision(m),this._roundToPrecision(_),this._roundToPrecision(v)],this.requestUpdate()}_handleChannelResizeMouseUp(e){this._channelResizeState.active&&(g.debug("[MSDStudio] Channel resize end:",this._channelResizeState.channelId),this._channelResizeState={active:false,channelId:null,handle:null,startPos:null,startBounds:null},this._boundChannelResizeMouseMove&&(document.removeEventListener("mousemove",this._boundChannelResizeMouseMove),this._boundChannelResizeMouseMove=null),this._boundChannelResizeMouseUp&&(document.removeEventListener("mouseup",this._boundChannelResizeMouseUp),this._boundChannelResizeMouseUp=null),this._schedulePreviewUpdate(),this.requestUpdate())}_handleChannelDoubleClick(e,t){e.stopPropagation(),e.preventDefault(),g.debug("[MSDStudio] Channel double-click:",t);const o=(this._workingConfig.msd?.channels||{})[t];if(!o){g.warn("[MSDStudio] Channel not found:",t);return}this._editChannel(t,o)}_resolveControlPosition(e){return Go(e,this._workingConfig,this._root)}_resolvePositionWithSide(e,t){return rl(e,t,this._workingConfig,this._root)}_getAttachmentTargetAt(e){const[t,i]=e,o=30;g.trace("[MSDStudio] Checking snap at:",t,i);const a=(this._workingConfig.msd?.overlays||[]).filter(u=>u.type==="control");for(const u of a){const p=this._resolveControlPosition(u);if(!p)continue;const[m,_]=p,v=u.size||[100,100],[w,y]=v,x={center:[m+w/2,_+y/2],top:[m+w/2,_],bottom:[m+w/2,_+y],left:[m,_+y/2],right:[m+w,_+y/2],"top-left":[m,_],"top-right":[m+w,_],"bottom-left":[m,_+y],"bottom-right":[m+w,_+y]};for(const[$,[k,M]]of Object.entries(x)){const P=Math.sqrt(Math.pow(t-k,2)+Math.pow(i-M,2));if(P<o)return g.trace("[MSDStudio] Snap found on control:",u.id,"side:",$,"dist:",P),{type:"control",id:u.id,side:$==="center"?null:$}}}const s=this._getShapeOverlays();for(const u of s){if(u.kind==="polyline"){if(!Array.isArray(u.points))continue;for(let y=0;y<u.points.length;y++){const x=u.points[y];if(!Array.isArray(x)||x.length<2)continue;const[$,k]=x,M=Math.sqrt(Math.pow(t-$,2)+Math.pow(i-k,2));if(M<o)return g.trace("[MSDStudio] Snap found on shape vertex:",u.id,"vertex:",y,"dist:",M),{type:"shape",id:u.id,side:`vertex${y}`}}continue}if(!Array.isArray(u.position)||!Array.isArray(u.size))continue;const[p,m]=u.position,[_,v]=u.size,w={center:[p+_/2,m+v/2],top:[p+_/2,m],bottom:[p+_/2,m+v],left:[p,m+v/2],right:[p+_,m+v/2],"top-left":[p,m],"top-right":[p+_,m],"bottom-left":[p,m+v],"bottom-right":[p+_,m+v]};for(const[y,[x,$]]of Object.entries(w)){const k=Math.sqrt(Math.pow(t-x,2)+Math.pow(i-$,2));if(k<o)return g.trace("[MSDStudio] Snap found on shape:",u.id,"side:",y,"dist:",k),{type:"shape",id:u.id,side:y==="center"?null:y}}}const l=this._workingConfig.msd?.anchors||{},d=this._getBaseSvgAnchors(),c={...l,...d};if(!c||typeof c!="object"||Array.isArray(c))return g.warn("[MSDStudio] Invalid anchors data:",c),null;for(const[u,p]of Object.entries(c)){if(!Array.isArray(p)||p.length<2){g.trace("[MSDStudio] Invalid anchor position for",u,":",p);continue}const[m,_]=p;if(Math.sqrt(Math.pow(t-m,2)+Math.pow(i-_,2))<o)return{type:"anchor",id:u,side:null}}return null}_handleLineEndpointDragStart(e,t,i){if(e.stopPropagation(),e.preventDefault(),this._activeMode===T.ADD_WAYPOINT){g.debug("[MSDStudio] Endpoint dragging disabled in waypoint mode");return}g.debug("[MSDStudio] Line endpoint drag start:",t,i);const r=(this._workingConfig.msd?.overlays||[]).find(c=>c.id===t&&c.type==="line");if(!r){g.warn("[MSDStudio] Line not found:",t);return}const a=this._getPreviewCoordinatesFromMouseEvent(e);if(!a){g.warn("[MSDStudio] Could not get coordinates");return}let s=null;if(i==="start")s=r.anchor;else if(i==="end"){const c=r.attach_to;Array.isArray(c)?s=c[c.length-1]:s=c}this._lineEndpointDragState={active:true,lineId:t,endpoint:i,startPos:[a.x,a.y],currentPos:[a.x,a.y],originalTarget:s,originalShowAttachmentPoints:this._showAttachmentPoints},this._showAttachmentPoints=true;const l=h(c=>this._handleLineEndpointDrag(c),"handleMouseMove"),d=h(()=>{this._finishLineEndpointDrag(),document.removeEventListener("mousemove",l),document.removeEventListener("mouseup",d);const c=this._lineEndpointDragState.originalShowAttachmentPoints;this._lineEndpointDragState={active:false,lineId:null,endpoint:null,startPos:null,originalTarget:null},this._showAttachmentPoints=c,this.requestUpdate()},"handleMouseUp");document.addEventListener("mousemove",l),document.addEventListener("mouseup",d),g.trace("[MSDStudio] Line endpoint drag listeners added"),this.requestUpdate()}_handleLineEndpointDrag(e){if(!this._lineEndpointDragState.active)return;const t=this._getPreviewCoordinatesFromMouseEvent(e);t&&(this._lineEndpointDragState.currentPos=[t.x,t.y],this.requestUpdate())}_finishLineEndpointDrag(){if(!this._lineEndpointDragState.active||!this._lineEndpointDragState.currentPos)return;const{lineId:e,endpoint:t,currentPos:i,originalTarget:o}=this._lineEndpointDragState,r=this._getAttachmentTargetAt(i);if(!r){g.debug("[MSDStudio] No valid target found - canceling drag");return}const s=(this._workingConfig.msd?.overlays||[]).find(d=>d.id===e&&d.type==="line");if(!s)return;t==="start"?(s.anchor=r.id,(r.type==="control"||r.type==="shape")&&r.side?s.anchor_side=r.side:delete s.anchor_side,g.debug("[MSDStudio] Updated line start to:",r.id,"side:",r.side)):t==="end"&&(typeof s.attach_to=="string"||!s.attach_to?s.attach_to=r.id:Array.isArray(s.attach_to)&&(s.attach_to.length===0?s.attach_to.push(r.id):s.attach_to[s.attach_to.length-1]=r.id),(r.type==="control"||r.type==="shape")&&r.side?s.attach_side=r.side:delete s.attach_side,g.debug("[MSDStudio] Updated line end to:",r.id,"side:",r.side)),this._schedulePreviewUpdate(),this._showRoutingPaths?(this._showRoutingPaths=false,this.requestUpdate(),setTimeout(()=>{this._showRoutingPaths=true,this.requestUpdate()},50)):this.requestUpdate()}_handleControlDoubleClick(e,t){e.stopPropagation(),e.preventDefault(),g.debug("[MSDStudio] Control double-click:",t);const i=this._findControl(t);if(!i){g.warn("[MSDStudio] Control not found:",t);return}this._editControl(i)}_findControl(e){return(this._workingConfig.msd?.overlays||[]).find(i=>i.id===e)||null}_getPreviewCoordinatesFromMouseEvent(e){const t=this._getZoomTransform();return il(e,this._root,this._workingConfig,t)}_getPreviewCoordinates(e){const t=this._getPreviewSvgAndViewBox();if(!t)return g.warn("[MSDStudio] No preview SVG found for coordinate conversion"),null;const{svg:i,viewBoxX:o,viewBoxY:r,viewBoxWidth:a,viewBoxHeight:s}=t,l=i.getBoundingClientRect(),d=e.clientX-l.left,c=e.clientY-l.top,u=a/l.width,p=s/l.height,m=Math.max(u,p),_=a/m,v=s/m,w=(l.width-_)/2,y=(l.height-v)/2;let x=o+(d-w)*m,$=r+(c-y)*m;const k=this._enableSnapping||this._snapToGrid;if(k){const M=this._gridSpacing||50;x=Math.round(x/M)*M,$=Math.round($/M)*M}return g.trace("[MSDStudio] Converted coordinates:",{screen:{x:d,y:c},viewBox:{x,y:$},scale:m,rect:{width:l.width,height:l.height}}),k?{x,y:$}:{x:this._roundToPrecision(x),y:this._roundToPrecision($)}}_getPreviewCoordinatesWithPixels(e){const t=e.currentTarget,i=this._getPreviewSvgAndViewBox();if(!i)return null;const{svg:o,viewBoxX:r,viewBoxY:a,viewBoxWidth:s,viewBoxHeight:l}=i,d=o.getBoundingClientRect(),c=t.getBoundingClientRect(),u=e.clientX-d.left,p=e.clientY-d.top,m=s/d.width,_=l/d.height,v=Math.max(m,_),w=s/v,y=l/v,x=(d.width-w)/2,$=(d.height-y)/2,k=u-x,M=p-$;let P=r+k*v,C=a+M*v,E=e.clientX-c.left,I=e.clientY-c.top;const D=this._getDebugSettings();if(this._enableSnapping||this._snapToGrid){const B=D.grid_spacing||50;P=Math.round(P/B)*B,C=Math.round(C/B)*B;const z=(P-r)/v+x,b=(C-a)/v+$;E=d.left-c.left+z,I=d.top-c.top+b}return{x:Math.round(P),y:Math.round(C),pixelX:E,pixelY:I,panelWidth:c.width,panelHeight:c.height}}_handleDrawChannelClick(e){const t=this._getPreviewCoordinates(e);if(!t){g.warn("[MSDStudio] Could not get preview coordinates");return}this._drawChannelState.startPoint?this._finishDrawChannel(this._drawChannelState.startPoint,[t.x,t.y]):(this._drawChannelState.startPoint=[t.x,t.y],this._drawChannelState.drawing=true,this._channelDrawDragCandidate=null,g.trace("[MSDStudio] Draw channel started at:",t))}_finishDrawChannel(e,t){const[i,o]=e,[r,a]=t,s=Math.min(i,r),l=Math.min(o,a),d=Math.abs(r-i),c=Math.abs(a-o);g.trace("[MSDStudio] Draw channel finished:",{x:s,y:l,width:d,height:c}),this._drawChannelState.startPoint=null,this._drawChannelState.drawing=false,this._channelDrawDragCandidate=null;const u={x:s,y:l,width:d,height:c},p=this._findLinesIntersectingChannel(u);this._editingChannelId="",this._channelFormData={id:this._generateChannelId(),mode:"prefer",direction:"auto",bounds:[s,l,d,c],weight:.5,line_spacing:8,discoverable:true,suggestedLines:p.length>0?p.map(m=>m.id):null},this._activeMode=T.VIEW,this.requestUpdate()}_handleDrawShapeClick(e){const t=this._getPreviewCoordinates(e);if(!t){g.warn("[MSDStudio] Could not get preview coordinates");return}const i=this._drawShapeState.kind;if(i==="polyline"){this._drawShapeState.points=[...this._drawShapeState.points,[t.x,t.y]],this._drawShapeState.drawing=true,g.trace("[MSDStudio] Added polyline point:",t,"total:",this._drawShapeState.points.length),this.requestUpdate();return}if(!this._drawShapeState.points.length){this._drawShapeState.points=[[t.x,t.y]],this._drawShapeState.drawing=true,this._shapeDrawDragCandidate=null,g.trace("[MSDStudio] Draw shape started at:",t),this.requestUpdate();return}this._finishDrawShapeRect(i,this._drawShapeState.points[0],[t.x,t.y])}_finishDrawShapeRect(e,t,i){const[o,r]=t,[a,s]=i,l=Math.min(o,a),d=Math.min(r,s),c=Math.abs(a-o),u=Math.abs(s-r);if(this._drawShapeState={kind:null,points:[],drawing:false,currentPoint:null},this._shapeDrawDragCandidate=null,this._activeMode=T.VIEW,c<1||u<1){g.warn("[MSDStudio] Shape too small, ignoring"),this.requestUpdate();return}this._openShapeForm(e,{position:[l,d],size:[c,u]})}_finishDrawShapePolyline(){let e=this._drawShapeState.points;if(e.length>=2){const[t,i]=e[e.length-2],[o,r]=e[e.length-1];Math.abs(t-o)<=2&&Math.abs(i-r)<=2&&(e=e.slice(0,-1))}if(e.length<2){g.warn("[MSDStudio] Polyline needs at least 2 points to finish");return}this._drawShapeState={kind:null,points:[],drawing:false,currentPoint:null},this._activeMode=T.VIEW,this._openShapeForm("polyline",{points:e})}_injectLineHighlightStyles(){const e=this.shadowRoot?.querySelector("lcards-msd-live-preview");if(!e)return;const t=e.shadowRoot;if(!t)return;const i=t.querySelector(".preview-card-container");if(!i)return;const o=i.querySelector("lcards-msd-card");if(!o)return;const r=o.shadowRoot||o.renderRoot;if(!r)return;const a=document.createElement("style");a.id="msd-studio-highlight-styles",a.textContent=`
            .line-path {
                pointer-events: none !important;
                transition: none !important;
            }
            .line-hit-area {
                pointer-events: stroke !important;
                cursor: pointer !important;
            }
            /* Hover on hit area highlights the next sibling (visible path) */
            .line-hit-area:hover + .line-selection-indicator + .line-path,
            .line-hit-area:hover + .line-path {
                filter: drop-shadow(0 0 12px #66B0FF) drop-shadow(0 0 6px #66B0FF) !important;
                transition: none !important;
            }
        `,r.appendChild(a),g.debug("[MSDStudioDialog] Injected line highlight styles (hover only)"),g.debug("[MSDStudioDialog] Injected line highlight styles")}_selectLine(e){if(g.debug(`[MSDStudioDialog] Selecting line: ${e}`),this._selectedLineId&&this._workingConfig.msd?.overlays){const t=this._workingConfig.msd.overlays.find(i=>i.id===this._selectedLineId);t&&delete t._editorSelected}if(this._selectedLineId=e,this._showWaypointMarkers=true,this._workingConfig.msd?.overlays){const t=this._workingConfig.msd.overlays.find(i=>i.id===e);t&&(t._editorSelected=true)}g.debug(`[MSDStudio] Selected line: ${e} (waypoint markers enabled, static indicator added)`),this.requestUpdate()}_addNamedWaypoint(e){if(!this._selectedLineId)return;const t=this._workingConfig.msd?.overlays||[],i=t.findIndex(r=>r.id===this._selectedLineId&&r.type==="line");if(i===-1){g.warn(`[MSDStudio] Cannot find line overlay: ${this._selectedLineId}`);return}const o=t[i];o.route!=="manual"&&(g.debug(`[MSDStudio] Auto-converting line ${o.id} to manual mode`),o.route="manual",o.waypoints=[]),o.waypoints||(o.waypoints=[]),o.waypoints.push(e),this._lineFormData?.id===o.id&&(this._lineFormData.route="manual",this._lineFormData.waypoints=[...o.waypoints]),g.debug(`[MSDStudio] Added named waypoint "${e}" to line ${o.id} (total: ${o.waypoints.length})`),this.requestUpdate()}_exitWaypointMode(){if(g.debug("[MSDStudioDialog] Exiting waypoint mode"),this._selectedLineId&&this._workingConfig.msd?.overlays){const e=this._workingConfig.msd.overlays.find(t=>t.id===this._selectedLineId);e&&delete e._editorSelected}this._selectedLineId=null,this._showWaypointMarkers=false,this._activeMode=T.VIEW,this.requestUpdate()}_handleAddWaypointClick(e){if(!this._selectedLineId){g.warn("[MSDStudio] No line selected - click a line first");return}if(this._waypointDragInProgress||this._cornerRadiusDragInProgress){g.debug("[MSDStudio] Click ignored - waypoint/corner-radius drag in progress");return}this._clickTimeout&&(clearTimeout(this._clickTimeout??void 0),this._clickTimeout=null);const t=this._getPreviewCoordinates(e);if(!t){g.warn("[MSDStudio] Could not get preview coordinates");return}this._clickTimeout=setTimeout(()=>{this._addWaypointAtPosition(t.x,t.y),this._clickTimeout=null},250)}_addWaypointAtPosition(e,t){const i=this._workingConfig.msd?.overlays||[],o=i.findIndex(l=>l.id===this._selectedLineId);if(o===-1){g.warn("[MSDStudio] Selected line not found");return}const r=i[o];r.route!=="manual"&&(g.debug(`[MSDStudio] Auto-converting line ${r.id} to manual mode`),r.route="manual",r.waypoints=[]),r.waypoints||(r.waypoints=[]);const a=Math.round(e),s=Math.round(t);r.waypoints.push([a,s]),this._lineFormData?.id===r.id&&(this._lineFormData.route="manual",this._lineFormData.waypoints=[...r.waypoints]),g.debug(`[MSDStudio] Added waypoint to ${r.id} at [${a}, ${s}] (total: ${r.waypoints.length})`),this._schedulePreviewUpdate(),this.requestUpdate()}_renderCrosshairGuidelines(){const e=this._showCrosshairs||this._activeMode===T.PLACE_ANCHOR||this._activeMode===T.PLACE_CONTROL;if(!this._cursorPosition||!e)return"";let{x:t,y:i,pixelX:o,pixelY:r,panelWidth:a,panelHeight:s}=this._cursorPosition;const l=this._enableSnapping||this._snapToGrid;let d=t,c=i,u=o,p=r;if(l){const M=this._gridSpacing||50;d=Math.round(t/M)*M,c=Math.round(i/M)*M}const m=l?"rgba(0, 255, 0, 0.5)":"rgba(255, 153, 0, 0.5)",_=15,v=130,w=30,y=u+_+v>a;let x=null,$=null;y?$=Math.max(4,a-u+_):x=Math.max(4,Math.min(u+_,a-4));let k=p-30;return k<0&&(k=p+20),k=Math.max(4,Math.min(k,s-w-4)),f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 999;
                overflow: hidden;
            ">
                <!-- Vertical guideline -->
                <div style="
                    position: absolute;
                    left: ${u}px;
                    top: 0;
                    width: 2px;
                    height: 100%;
                    background: ${m};
                    box-shadow: 0 0 4px ${m};
                "></div>

                <!-- X coordinate label on vertical line -->
                <div style="
                    position: absolute;
                    left: ${u}px;
                    top: 8px;
                    transform: translateX(-50%);
                    background: rgba(0, 0, 0, 0.75);
                    color: ${l?"#00FF00":"#FF9900"};
                    padding: 2px 6px;
                    border-radius: 3px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-s);
                    font-weight: var(--ha-font-weight-medium);
                    white-space: nowrap;
                    box-shadow: var(--ha-box-shadow-s);
                ">
                    X: ${d}
                </div>

                <!-- Horizontal guideline -->
                <div style="
                    position: absolute;
                    top: ${p}px;
                    left: 0;
                    height: 2px;
                    width: 100%;
                    background: ${m};
                    box-shadow: 0 0 4px ${m};
                "></div>

                <!-- Y coordinate label on horizontal line -->
                <div style="
                    position: absolute;
                    left: 8px;
                    top: ${p}px;
                    transform: translateY(-50%);
                    background: rgba(0, 0, 0, 0.75);
                    color: ${l?"#00FF00":"#FF9900"};
                    padding: 2px 6px;
                    border-radius: 3px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-s);
                    font-weight: var(--ha-font-weight-medium);
                    white-space: nowrap;
                    box-shadow: var(--ha-box-shadow-s);
                ">
                    Y: ${c}
                </div>

                <!-- Floating coordinate tooltip near cursor -->
                <div style="
                    position: absolute;
                    ${x!==null?`left: ${x}px;`:`right: ${$}px;`}
                    top: ${k}px;
                    background: rgba(0, 0, 0, 0.85);
                    color: ${l?"#00FF00":"#FF9900"};
                    padding: 4px 8px;
                    border-radius: 4px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-s);
                    font-weight: var(--ha-font-weight-medium);
                    white-space: nowrap;
                    box-shadow: var(--ha-box-shadow-s);
                    pointer-events: none;
                ">
                    ${d}, ${c}${l?" ⊞":""}
                </div>
            </div>
        `}get _root(){return this.shadowRoot}_getPreviewSvgAndViewBox(){const e=this.shadowRoot?.querySelector("lcards-msd-live-preview");if(!e)return null;const t=e.shadowRoot;if(!t)return null;const i=t.querySelector(".preview-card-container");if(!i)return null;const o=i.querySelector("lcards-msd-card");if(!o)return null;const r=o.shadowRoot||o.renderRoot;if(!r)return null;const a=r.querySelector("svg");if(!a)return null;const s=this._workingConfig.msd?.view_box;let l=0,d=0,c=1920,u=1200;if(Array.isArray(s)&&s.length===4)[l,d,c,u]=s;else{const p=Ue(a);p&&({x:l,y:d,width:c,height:u}=p)}return{msdCard:o,svg:a,viewBoxX:l,viewBoxY:d,viewBoxWidth:c,viewBoxHeight:u}}_handlePreviewReady(e=30){if(this.requestUpdate(),this._getPreviewSvgAndViewBox()){this._previewReadyRafHandle=null;return}if(e<=0){this._previewReadyRafHandle=null;return}this._previewReadyRafHandle=requestAnimationFrame(()=>this._handlePreviewReady(e-1))}_renderAnchorHighlight(){if(!this._highlightedAnchor)return"";let t=(this._workingConfig.msd?.anchors||{})[this._highlightedAnchor];if(t||(t=this._getBaseSvgAnchors()[this._highlightedAnchor]),!t||!Array.isArray(t))return"";const[i,o]=t,r=this._getPreviewSvgAndViewBox();if(!r)return"";const{svg:a,viewBoxX:s,viewBoxY:l,viewBoxWidth:d,viewBoxHeight:c}=r,u=a.getBoundingClientRect(),p=this.shadowRoot?.querySelector(".preview-panel");if(!p)return"";const m=p.getBoundingClientRect(),_=d/u.width,v=c/u.height,w=Math.max(_,v),y=d/w,x=c/w,$=(u.width-y)/2,k=(u.height-x)/2,M=(i-s)/w+$,P=(o-l)/w+k,C=u.left-m.left+M,E=u.top-m.top+P;return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 998;
            ">
                <!-- Pulsing circle around anchor -->
                <div style="
                    position: absolute;
                    left: ${C}px;
                    top: ${E}px;
                    transform: translate(-50%, -50%);
                    width: 40px;
                    height: 40px;
                    border: 3px solid #FF9900;
                    border-radius: 50%;
                    box-shadow: 0 0 20px rgba(255, 153, 0, 0.8);
                    animation: anchor-pulse 1s ease-in-out infinite;
                "></div>

                <!-- Center dot -->
                <div style="
                    position: absolute;
                    left: ${C}px;
                    top: ${E}px;
                    transform: translate(-50%, -50%);
                    width: 8px;
                    height: 8px;
                    background: #FF9900;
                    border-radius: 50%;
                    box-shadow: 0 0 10px rgba(255, 153, 0, 0.8);
                "></div>

                <!-- Anchor name label -->
                <div style="
                    position: absolute;
                    left: ${C}px;
                    top: ${E-35}px;
                    transform: translateX(-50%);
                    background: rgba(255, 153, 0, 0.95);
                    color: black;
                    padding: 4px 10px;
                    border-radius: 4px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-s);
                    font-weight: var(--ha-font-weight-bold);
                    white-space: nowrap;
                    box-shadow: var(--ha-box-shadow-m);
                ">
                    ${this._highlightedAnchor}
                </div>
            </div>

            <style>
                @keyframes anchor-pulse {
                    0%, 100% {
                        transform: translate(-50%, -50%) scale(1);
                        opacity: 1;
                    }
                    50% {
                        transform: translate(-50%, -50%) scale(1.5);
                        opacity: 0.3;
                    }
                }
            </style>
        `}_renderControlHighlight(){if(!this._highlightedControl)return"";const t=(this._workingConfig.msd?.overlays||[]).find(U=>U.id===this._highlightedControl);if(!t)return"";const i=this._getPreviewSvgAndViewBox();if(!i)return"";const{msdCard:o,svg:r,viewBoxX:a,viewBoxY:s,viewBoxWidth:l,viewBoxHeight:d}=i,c=o._msdPipeline?.getResolvedModel()?.anchors||{},u=this._resolveEditorControlPosition(t,c);if(!u)return g.warn(`⚠️ [MSD Studio] Could not resolve position for control '${t.id}'`),"";const p=t.size||[100,100];if(!Array.isArray(p))return"";let[m,_]=u;const[v,w]=p,y=t.attachment||"center",x=this._getAttachmentOffset(y,v,w);m+=x[0],_+=x[1];const $=r.getBoundingClientRect(),k=this.shadowRoot?.querySelector(".preview-panel");if(!k)return"";const M=k.getBoundingClientRect(),P=l/$.width,C=d/$.height,E=Math.max(P,C),I=l/E,D=d/E,L=($.width-I)/2,B=($.height-D)/2,z=(m-a)/E+L,b=(_-s)/E+B,F=v/E,S=w/E,A=$.left-M.left+z,R=$.top-M.top+b;return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 998;
            ">
                <!-- Pulsing rectangle around control -->
                <div style="
                    position: absolute;
                    left: ${A}px;
                    top: ${R}px;
                    width: ${F}px;
                    height: ${S}px;
                    border: 3px solid #FF0099;
                    box-shadow: 0 0 20px rgba(255, 0, 153, 0.8);
                    animation: control-pulse 1s ease-in-out infinite;
                "></div>

                <!-- Control ID label -->
                <div style="
                    position: absolute;
                    left: ${A+F/2}px;
                    top: ${R-10}px;
                    transform: translate(-50%, -100%);
                    background: rgba(255, 0, 153, 0.95);
                    color: white;
                    padding: 4px 10px;
                    border-radius: 4px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-s);
                    font-weight: var(--ha-font-weight-bold);
                    white-space: nowrap;
                    box-shadow: var(--ha-box-shadow-m);
                ">
                    ${t.id}
                </div>
            </div>

            <style>
                @keyframes control-pulse {
                    0%, 100% {
                        opacity: 1;
                        transform: scale(1);
                    }
                    50% {
                        opacity: 0.5;
                        transform: scale(1.05);
                    }
                }
            </style>
        `}_renderLineHighlight(){if(!this._highlightedLine)return"";const i=(this._workingConfig.msd?.overlays||[]).filter(S=>S.type==="line").find(S=>S.id===this._highlightedLine);if(!i||!i.anchor||!i.attach_to)return"";const o={...this._workingConfig.msd?.anchors||{}},r=this._getBaseSvgAnchors();Object.assign(o,r);let a=o[i.anchor];if(!a){const A=(this._workingConfig.msd?.overlays||[]).find(R=>R.id===i.anchor);A&&(a=this._resolveEditorControlPosition(A,o))}let s=o[i.attach_to];if(!s){const A=(this._workingConfig.msd?.overlays||[]).find(R=>R.id===i.attach_to);A&&(s=this._resolveEditorControlPosition(A,o))}if(!a||!s)return"";const[l,d]=a,[c,u]=s,p=this._getPreviewSvgAndViewBox();if(!p)return"";const{svg:m,viewBoxX:_,viewBoxY:v,viewBoxWidth:w,viewBoxHeight:y}=p,x=m.getBoundingClientRect(),$=this.shadowRoot?.querySelector(".preview-panel");if(!$)return"";const k=$.getBoundingClientRect(),M=w/x.width,P=y/x.height,C=Math.max(M,P),E=w/C,I=y/C,D=(x.width-E)/2,L=(x.height-I)/2,B=(l-_)/C+D+(x.left-k.left),z=(d-v)/C+L+(x.top-k.top),b=(c-_)/C+D+(x.left-k.left),F=(u-v)/C+L+(x.top-k.top);return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 998;
            ">
                <svg style="
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                ">
                    <!-- Pulsing line path -->
                    <line
                        x1="${B}"
                        y1="${z}"
                        x2="${b}"
                        y2="${F}"
                        stroke="#00FFFF"
                        stroke-width="4"
                        opacity="0.9"
                        style="
                            filter: drop-shadow(0 0 10px rgba(0, 255, 255, 0.8));
                            animation: line-pulse 1s ease-in-out infinite;
                        "
                    />

                    <!-- Start point marker -->
                    <circle
                        cx="${B}"
                        cy="${z}"
                        r="6"
                        fill="#00FFFF"
                        stroke="white"
                        stroke-width="2"
                    />

                    <!-- End point marker -->
                    <circle
                        cx="${b}"
                        cy="${F}"
                        r="6"
                        fill="#00FFFF"
                        stroke="white"
                        stroke-width="2"
                    />
                </svg>

                <!-- Line ID label at midpoint -->
                <div style="
                    position: absolute;
                    left: ${(B+b)/2}px;
                    top: ${(z+F)/2-10}px;
                    transform: translate(-50%, -100%);
                    background: rgba(0, 255, 255, 0.95);
                    color: black;
                    padding: 4px 10px;
                    border-radius: 4px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-s);
                    font-weight: var(--ha-font-weight-bold);
                    white-space: nowrap;
                    box-shadow: var(--ha-box-shadow-m);
                ">
                    ${i.id}
                </div>
            </div>

            <style>
                @keyframes line-pulse {
                    0%, 100% {
                        opacity: 0.9;
                    }
                    50% {
                        opacity: 0.4;
                    }
                }
            </style>
        `}_renderGridOverlay(){if(!this._showGrid)return"";g.trace("[MSDStudio] _renderGridOverlay called, _showGrid:",this._showGrid);const e=this._getPreviewSvgAndViewBox();if(!e)return g.trace("[MSDStudio] Could not find preview SVG for grid overlay"),"";const{svg:t,viewBoxX:i,viewBoxY:o,viewBoxWidth:r,viewBoxHeight:a}=e,s=this._debugSettings.grid_color||"#cccccc",l=this._gridSpacing||50,d=[],c=i+r;for(let b=Math.ceil(i/l)*l;b<=c;b+=l)d.push(b);const u=[],p=o+a;for(let b=Math.ceil(o/l)*l;b<=p;b+=l)u.push(b);g.trace("[MSDStudio] Found SVG, calculating grid..."),g.trace("[MSDStudio] Grid lines:",{verticalLines:d.length,horizontalLines:u.length}),g.trace("[MSDStudio] ViewBox:",{viewBoxX:i,viewBoxY:o,viewBoxWidth:r,viewBoxHeight:a});const m=t.getBoundingClientRect(),_=this.shadowRoot?.querySelector(".preview-panel");if(!_)return"";const v=_.getBoundingClientRect(),w=r/m.width,y=a/m.height,x=Math.max(w,y),$=r/x,k=a/x,M=(m.width-$)/2,P=(m.height-k)/2,C=m.left-v.left+M,E=m.top-v.top+P,I=$,D=k,L=this._debugSettings.grid_opacity??.3,B=Math.min(L+.2,1),z=`
            background: rgba(0, 0, 0, 0.7);
            color: ${s};
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
            font-size: var(--ha-font-size-xs);
            white-space: nowrap;
            opacity: ${B};
            pointer-events: none;
        `;return f`
            <div style="
                position: absolute;
                left: ${C}px;
                top: ${E}px;
                width: ${I}px;
                height: ${D}px;
                pointer-events: none;
                z-index: 996;
            ">
                <!-- Base SVG Boundary -->
                <div style="
                    position: absolute;
                    left: 0;
                    top: 0;
                    width: 100%;
                    height: 100%;
                    border: 2px dashed ${s};
                    opacity: ${B};
                "></div>

                <!-- View box dimension labels -->
                <div style="position: absolute; left: 4px; top: 4px; ${z}">
                    (${Math.round(i)}, ${Math.round(o)})
                </div>
                <div style="position: absolute; right: 4px; bottom: 4px; ${z}">
                    (${Math.round(i+r)}, ${Math.round(o+a)})
                </div>
                <div style="position: absolute; left: 50%; top: -18px; transform: translateX(-50%); ${z}">
                    ${Math.round(r)} × ${Math.round(a)}
                </div>

                <!-- Grid Lines -->
                ${d.map(b=>{const F=(b-i)/x;return f`
                        <div style="
                            position: absolute;
                            left: ${F}px;
                            top: 0;
                            width: 1px;
                            height: 100%;
                            background: ${s};
                            opacity: ${L};
                        "></div>
                    `})}
                ${u.map(b=>{const F=(b-o)/x;return f`
                        <div style="
                            position: absolute;
                            left: 0;
                            top: ${F}px;
                            width: 100%;
                            height: 1px;
                            background: ${s};
                            opacity: ${L};
                        "></div>
                    `})}
            </div>
        `}_renderRoutingGridOverlay(){if(!this._showRoutingGrid)return"";const e=this._getPreviewSvgAndViewBox();if(!e)return"";const{svg:t,viewBoxX:i,viewBoxY:o,viewBoxWidth:r,viewBoxHeight:a,msdCard:s}=e,l=s._msdPipeline?.coordinator?.router;if(!l||typeof l.resolvedGridResolution!="function")return"";const d=l.resolvedGridResolution();if(!(d>0))return"";const c="#ffaa00",u=[],p=i+r;for(let L=Math.ceil(i/d)*d;L<=p;L+=d)u.push(L);const m=[],_=o+a;for(let L=Math.ceil(o/d)*d;L<=_;L+=d)m.push(L);const v=t.getBoundingClientRect(),w=this.shadowRoot?.querySelector(".preview-panel");if(!w)return"";const y=w.getBoundingClientRect(),x=r/v.width,$=a/v.height,k=Math.max(x,$),M=r/k,P=a/k,C=(v.width-M)/2,E=(v.height-P)/2,I=v.left-y.left+C,D=v.top-y.top+E;return f`
            <div style="
                position: absolute;
                left: ${I}px;
                top: ${D}px;
                width: ${M}px;
                height: ${P}px;
                pointer-events: none;
                z-index: 995;
            ">
                <div style="
                    position: absolute;
                    left: 4px;
                    top: 4px;
                    background: rgba(0, 0, 0, 0.7);
                    color: ${c};
                    padding: 2px 6px;
                    border-radius: 3px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-xs);
                    white-space: nowrap;
                    opacity: 0.9;
                ">routing grid: ${d%1===0?d:d.toFixed(2)}vb</div>
                ${u.map(L=>f`
                    <div style="
                        position: absolute;
                        left: ${(L-i)/k}px;
                        top: 0;
                        width: 1px;
                        height: 100%;
                        background: ${c};
                        opacity: 0.25;
                    "></div>
                `)}
                ${m.map(L=>f`
                    <div style="
                        position: absolute;
                        left: 0;
                        top: ${(L-o)/k}px;
                        width: 100%;
                        height: 1px;
                        background: ${c};
                        opacity: 0.25;
                    "></div>
                `)}
            </div>
        `}_renderTrunksOverlay(){if(!this._showTrunks)return"";const e=this._getPreviewSvgAndViewBox();if(!e)return"";const{svg:t,viewBoxX:i,viewBoxY:o,viewBoxWidth:r,viewBoxHeight:a,msdCard:s}=e,l=s._msdPipeline?.coordinator?.router;if(!l||typeof l.trunks!="function")return"";const d=l.trunks().filter(C=>C.origin==="discovered"&&C.members.length>0);if(!d.length)return"";const c=t.getBoundingClientRect(),u=this.shadowRoot?.querySelector(".preview-panel");if(!u)return"";const p=u.getBoundingClientRect(),m=r/c.width,_=a/c.height,v=Math.max(m,_),w=r/v,y=a/v,x=(c.width-w)/2,$=(c.height-y)/2,k=c.left-p.left+x,M=c.top-p.top+$,P="#00e5ff";return f`
            <div style="
                position: absolute;
                left: ${k}px;
                top: ${M}px;
                width: ${w}px;
                height: ${y}px;
                pointer-events: none;
                z-index: 997;
            ">
                ${d.map(C=>{const E=(C.bounds.x1-i)/v,I=(C.bounds.y1-o)/v,D=(C.bounds.x2-C.bounds.x1)/v,L=(C.bounds.y2-C.bounds.y1)/v,B=C.direction==="horizontal",z=B?(C.crossCenter-o)/v-I:(C.crossCenter-i)/v-E;return f`
                        <div style="
                            position: absolute;
                            left: ${E}px;
                            top: ${I}px;
                            width: ${D}px;
                            height: ${L}px;
                            background: ${P};
                            opacity: 0.12;
                            border: 1px dashed ${P};
                            box-sizing: border-box;
                        "></div>
                        <div style="
                            position: absolute;
                            left: ${B?E:E+z}px;
                            top: ${B?I+z:I}px;
                            width: ${B?D:1}px;
                            height: ${B?1:L}px;
                            background: ${P};
                            opacity: 0.6;
                        "></div>
                        <div style="
                            position: absolute;
                            left: ${E+3}px;
                            top: ${I+2}px;
                            background: rgba(0, 0, 0, 0.7);
                            color: ${P};
                            padding: 1px 5px;
                            border-radius: 3px;
                            font-family: 'Courier New', monospace;
                            font-size: var(--ha-font-size-xs);
                            white-space: nowrap;
                        ">${C.id} · ${C.members.length} line${C.members.length===1?"":"s"}</div>
                    `})}
            </div>
        `}_renderAnchorMarkers(){if(!this._showAnchorMarkers)return"";const e=this._workingConfig.msd?.anchors||{},t=this._getBaseSvgAnchors(),i={...e,...t};if(Object.keys(i).length===0)return"";const o=this._getPreviewSvgAndViewBox();if(!o)return"";const{svg:r,viewBoxX:a,viewBoxY:s,viewBoxWidth:l,viewBoxHeight:d}=o,c=r.getBoundingClientRect(),u=this.shadowRoot?.querySelector(".preview-panel");if(!u)return"";const p=u.getBoundingClientRect(),m=l/c.width,_=d/c.height,v=Math.max(m,_),w=l/v,y=d/v,x=(c.width-w)/2,$=(c.height-y)/2;return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 997;
            ">
                ${Object.entries(i).map(([k,M],P)=>{if(!Array.isArray(M))return"";const[C,E]=M,I=(C-a)/v+x,D=(E-s)/v+$,L=c.left-p.left+I,B=c.top-p.top+D;P===0&&g.debug("[MSDStudio][ANCHOR] First anchor position:",{name:k,viewBox:{x:C,y:E},svgPixel:{x:I,y:D},finalPixel:{x:L,y:B},calculation:`(${C} - ${a}) / ${v} + ${x} = ${I}`});const z=!e[k],b=z?"#888888":"#FFFF00",F=this._anchorDragState.active&&this._anchorDragState.anchorName===k,S=this._activeMode===T.ADD_WAYPOINT;return f`
                        <!-- Anchor marker -->
                        <div
                            class="${z?"":"interactive-anchor"} ${F?"anchor-dragging":""} anchor-marker"
                            data-anchor-name="${k}"
                            data-is-base-svg="${z}"
                            style="
                                position: absolute;
                                left: ${L}px;
                                top: ${B}px;
                                transform: translate(-50%, -50%);
                                width: ${S?"16px":"12px"};
                                height: ${S?"16px":"12px"};
                                background: ${b};
                                border: 2px solid ${S?"#00FFFF":"white"};
                                border-radius: 50%;
                                box-shadow: 0 0 ${S?"8px":"4px"} rgba(0, 0, 0, 0.5);
                                pointer-events: ${!z||S?"auto":"none"};
                                cursor: ${S?"pointer":"default"};
                                transition: all 0.2s ease;
                                z-index: ${S?"1001":"997"};
                            "
                            @mousedown=${!z&&this._activeMode!==T.ADD_WAYPOINT?A=>this._handleAnchorDragStart(A,k):null}
                            @dblclick=${!z&&this._activeMode!==T.ADD_WAYPOINT?A=>this._handleAnchorDoubleClick(A,k):null}>
                        </div>
                        <!-- Anchor label -->
                        <div style="
                            position: absolute;
                            left: ${L}px;
                            top: ${B+8}px;
                            transform: translateX(-50%);
                            background: rgba(0, 0, 0, 0.7);
                            color: ${b};
                            padding: 2px 6px;
                            border-radius: 3px;
                            font-family: 'Courier New', monospace;
                            font-size: var(--ha-font-size-xs);
                            white-space: nowrap;
                        ">
                            ${k}
                        </div>
                    `})}
            </div>
        `}_renderLockBadge(e){return f`
            <div
                style="
                    position: absolute;
                    top: 2px;
                    right: 2px;
                    pointer-events: auto;
                    cursor: pointer;
                    background: rgba(0, 0, 0, 0.6);
                    border-radius: 3px;
                    padding: 2px;
                    display: flex;
                "
                title="Unlock this overlay"
                @mousedown=${t=>t.stopPropagation()}
                @click=${t=>{t.stopPropagation(),this._toggleOverlayLocked(e)}}>
                <ha-icon icon="mdi:lock" style="--mdc-icon-size: 14px; color: #cccccc;"></ha-icon>
            </div>
        `}_renderControlBboxItem(e,t){const{rect:i,panelRect:o,scale:r,offsetX:a,offsetY:s,viewBoxX:l,viewBoxY:d,anchors:c}=t;if(!e.position&&!e.anchor)return g.warn("[MSDStudio] Control has no valid position:",e.id),"";const u=this._resolveEditorControlPosition(e,c);if(!u)return g.warn("[MSDStudio] Failed to resolve position:",e.position||e.anchor,e.id),"";const p=e.size||[100,100];if(!Array.isArray(p))return"";let[m,_]=u;const[v,w]=p,y=e.attachment||"center",x=this._getAttachmentOffset(y,v,w);m+=x[0],_+=x[1];const $=(m-l)/r+a,k=(_-d)/r+s,M=v/r,P=w/r,C=i.left-o.left+$,E=i.top-o.top+k,I=this._dragState.active&&this._dragState.controlId===e.id,D=this._resizeState.active&&this._resizeState.controlId===e.id,L=e.locked===true;return f`
            <!-- Bounding box (interactive) -->
            <div
                class="interactive-bbox ${I?"bbox-dragging":""} ${D?"bbox-resizing":""} ${L?"bbox-locked":""}"
                data-control-id="${e.id}"
                style="
                    position: absolute;
                    left: ${C}px;
                    top: ${E}px;
                    width: ${M}px;
                    height: ${P}px;
                    border: ${L?"2px dashed #888888":"2px solid #0088FF"};
                    opacity: 0.6;
                    pointer-events: ${L?"none":"auto"};
                "
                @mousedown=${B=>this._handleDragStart(B,e.id)}
                @dblclick=${B=>this._handleControlDoubleClick(B,e.id)}>

                <!-- Resize Handles — omitted entirely when locked: .resize-handle sets
                     pointer-events:auto on itself, which an ancestor's pointer-events:none
                     does NOT override, so simply not rendering them is required, not just
                     cosmetic. -->
                ${L?"":this._renderResizeHandles(e.id,M,P,D)}

                <!-- Live W×H / attach-point readout while actively dragging or resizing -->
                ${this._renderLiveCoordBadge(I,D,e.position,e.size)}

                ${L?this._renderLockBadge(e):""}
            </div>
            <!-- Control ID label -->
            <div style="
                position: absolute;
                left: ${C+4}px;
                top: ${E+4}px;
                background: rgba(0, 136, 255, 0.8);
                color: white;
                padding: 2px 6px;
                border-radius: 3px;
                font-family: 'Courier New', monospace;
                font-size: var(--ha-font-size-xs);
                white-space: nowrap;
                pointer-events: none;
            ">
                ${e.id}
            </div>
        `}_renderShapeBboxItem(e,t){const{rect:i,panelRect:o,scale:r,offsetX:a,offsetY:s,viewBoxX:l,viewBoxY:d}=t,[c,u]=e.position,[p,m]=e.size||[100,60],_=(c-l)/r+a,v=(u-d)/r+s,w=p/r,y=m/r,x=i.left-o.left+_,$=i.top-o.top+v,k=this._shapeDragState.active&&this._shapeDragState.shapeId===e.id,M=this._shapeResizeState.active&&this._shapeResizeState.shapeId===e.id,P=e.locked===true,C=e.kind==="circle"?"50%":"0";return f`
            <div
                class="interactive-bbox ${k?"bbox-dragging":""} ${M?"bbox-resizing":""} ${P?"bbox-locked":""}"
                data-shape-id="${e.id}"
                style="
                    position: absolute;
                    left: ${x}px;
                    top: ${$}px;
                    width: ${w}px;
                    height: ${y}px;
                    border: ${P?"2px dashed #888888":"2px solid #00CC88"};
                    border-radius: ${C};
                    opacity: 0.6;
                    pointer-events: ${P?"none":"auto"};
                "
                @mousedown=${E=>this._handleShapeDragStart(E,e.id)}
                @dblclick=${E=>{E.stopPropagation(),this._editShape(e)}}>
                ${P?"":this._renderShapeResizeHandles(e.id,w,y,M)}
                ${this._renderLiveCoordBadge(k,M,e.position,e.size)}
                ${P?this._renderLockBadge(e):""}
            </div>
            <div style="
                position: absolute;
                left: ${x+4}px;
                top: ${$+4}px;
                background: rgba(0, 204, 136, 0.8);
                color: white;
                padding: 2px 6px;
                border-radius: 3px;
                font-family: 'Courier New', monospace;
                font-size: var(--ha-font-size-xs);
                white-space: nowrap;
                pointer-events: none;
            ">
                ${e.id}
            </div>
        `}_renderInteractiveHitLayer(){if(!this._showBoundingBoxes)return"";const e=this._workingConfig.msd?.overlays||[],t=e.filter(D=>D.type==="control"),i=e.filter(D=>D.type==="shape"&&(D.kind==="rect"||D.kind==="circle")&&Array.isArray(D.position));if(t.length===0&&i.length===0)return"";const o=this._getPreviewSvgAndViewBox();if(!o)return"";const{msdCard:r,svg:a,viewBoxX:s,viewBoxY:l,viewBoxWidth:d,viewBoxHeight:c}=o,u=a.getBoundingClientRect(),p=this.shadowRoot?.querySelector(".preview-panel");if(!p)return"";const m=p.getBoundingClientRect(),_=d/u.width,v=c/u.height,w=Math.max(_,v),y=d/w,x=c/w,$=(u.width-y)/2,k=(u.height-x)/2,P=r._msdPipeline?.getResolvedModel?.()?.anchors||{},C={rect:u,panelRect:m,scale:w,offsetX:$,offsetY:k,viewBoxX:s,viewBoxY:l,anchors:P},E=Mi.buildDeclOrderMap(e),I=[...t.map(D=>({kind:"control",overlay:D})),...i.map(D=>({kind:"shape",overlay:D}))].sort((D,L)=>Mi.compareByZIndex(D.overlay,L.overlay,E));return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
            ">
                ${I.map(({kind:D,overlay:L})=>D==="control"?this._renderControlBboxItem(L,C):this._renderShapeBboxItem(L,C))}
            </div>
        `}_renderShapeSegmentInsertMarkers(){if(!this._selectedShapeId)return"";const t=(this._workingConfig.msd?.overlays||[]).find(a=>a.id===this._selectedShapeId&&a.type==="shape"&&a.kind==="polyline");if(!t||!Array.isArray(t.points)||t.points.length<2||t.locked||t.points.length>Be)return"";const i=this._getViewBoxToPixelConverter();if(!i)return"";const o=t.points,r=[];for(let a=0;a<o.length-1;a++)r.push({a:o[a],b:o[a+1],insertIndex:a+1});return t.closed&&r.push({a:o[o.length-1],b:o[0],insertIndex:o.length}),f`
            <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1000;">
                ${r.map(({a,b:s,insertIndex:l})=>{if(!Array.isArray(a)||a.length<2||!Array.isArray(s)||s.length<2)return"";const d=(a[0]+s[0])/2,c=(a[1]+s[1])/2,[u,p]=i(d,c);return f`
                        <div
                            class="shape-segment-insert-marker"
                            style="
                                position: absolute;
                                left: ${u}px;
                                top: ${p}px;
                                transform: translate(-50%, -50%) rotate(45deg);
                                width: 12px;
                                height: 12px;
                                background: rgba(0, 204, 136, 0.55);
                                border: 1px dashed #FFF;
                                cursor: pointer;
                                pointer-events: auto;
                                box-shadow: var(--ha-box-shadow-s);
                                z-index: 1000;
                            "
                            @click=${m=>this._handleShapeSegmentInsertClick(m,t.id,l,d,c)}
                            title="Click to insert a point here">
                        </div>
                    `})}
            </div>
        `}_renderShapeVertexMarkers(){if(!this._selectedShapeId)return"";const t=(this._workingConfig.msd?.overlays||[]).find(C=>C.id===this._selectedShapeId&&C.type==="shape"&&C.kind==="polyline");if(!t||!Array.isArray(t.points)||t.points.length===0||t.locked||t.points.length>Be)return"";const i=this.shadowRoot?.querySelector("lcards-msd-live-preview");if(!i)return"";const o=i.shadowRoot;if(!o)return"";const r=o.querySelector(".preview-card-container");if(!r)return"";const a=r.querySelector("lcards-msd-card");if(!a)return"";const s=a.shadowRoot||a.renderRoot;if(!s)return"";const l=s.querySelector("svg");if(!l)return"";const d=Ue(l);if(!d)return"";const c=[d.x,d.y,d.width,d.height],[u,p,m,_]=c,v=l.getBoundingClientRect(),w=this.shadowRoot?.querySelector(".preview-panel")?.getBoundingClientRect();if(!w)return"";const y=Math.max(m/v.width,_/v.height),x=m/y,$=_/y,k=(v.width-x)/2,M=(v.height-$)/2,P=h((C,E)=>{const I=(C-u)/y+k,D=(E-p)/y+M;return[I+(v.left-w.left),D+(v.top-w.top)]},"vbToPixel");return f`
            <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1000;">
                ${t.points.map((C,E)=>{if(!Array.isArray(C)||C.length<2)return"";const[I,D]=P(C[0],C[1]),L=this._shapeVertexDragState?.shapeId===t.id&&this._shapeVertexDragState?.vertexIndex===E;return f`
                        <div
                            class="waypoint-marker editing ${L?"dragging":""}"
                            style="
                                position: absolute;
                                left: ${I}px;
                                top: ${D}px;
                                transform: translate(-50%, -50%);
                                width: 24px;
                                height: 24px;
                                border-radius: 50%;
                                background: ${L?"#FFAA00":"#00CC88"};
                                border: 2px solid #FFF;
                                cursor: move;
                                pointer-events: auto;
                                box-shadow: var(--ha-box-shadow-m);
                                z-index: ${L?"1002":"1001"};
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-family: 'Antonio', sans-serif;
                                font-size: var(--ha-font-size-s);
                                font-weight: var(--ha-font-weight-bold);
                                color: #000;
                            "
                            @mousedown=${B=>this._handleShapeVertexMouseDown(B,t.id,E)}
                            @dblclick=${B=>this._handleShapeVertexDoubleClick(B,t.id,E)}
                            title="Point ${E+1} (Drag to move, Double-click to delete)">
                            ${E+1}
                        </div>
                    `})}
            </div>
        `}_renderRoutingPaths(){if(!this._showRoutingPaths)return"";g.trace("[MSDStudio] _renderRoutingPaths called, _showRoutingPaths:",this._showRoutingPaths);const t=(this._workingConfig.msd?.overlays||[]).filter(M=>M.type==="line");if(t.length===0)return g.trace("[MSDStudio] No line overlays found"),"";g.trace("[MSDStudio] Found",t.length,"line overlays");const i=this._workingConfig.msd?.anchors||{},o=this._getBaseSvgAnchors();({...i,...o});const r=this._getPreviewSvgAndViewBox();if(!r)return"";const{svg:a,viewBoxX:s,viewBoxY:l,viewBoxWidth:d,viewBoxHeight:c}=r,u=a.getBoundingClientRect(),p=this.shadowRoot?.querySelector(".preview-panel");if(!p)return"";const m=p.getBoundingClientRect(),_=d/u.width,v=c/u.height,w=Math.max(_,v),y=d/w,x=c/w,$=(u.width-y)/2,k=(u.height-x)/2;return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 997;
            ">
                ${t.map(M=>{const P=this._resolvePositionWithSide(M.anchor,M.anchor_side);if(!P)return"";let C=M.attach_to;Array.isArray(C)&&(C=C[C.length-1]);const E=this._resolvePositionWithSide(C,M.attach_side);if(!E||!P||!E)return"";const[I,D]=P,[L,B]=E,z=(I-s)/w+$,b=(D-l)/w+k,F=(L-s)/w+$,S=(B-l)/w+k,A=u.left-m.left+z,R=u.top-m.top+b,U=u.left-m.left+F,q=u.top-m.top+S,N=M.style?.color,O=typeof N=="object"&&N!==null?N.default||N.active||Object.values(N)[0]||"#00FFAA":N||"#00FFAA",G=Math.sqrt(Math.pow(U-A,2)+Math.pow(q-R,2)),V=Math.atan2(q-R,U-A)*180/Math.PI;return f`
                        <!-- Line -->
                        <div style="
                            position: absolute;
                            left: ${A}px;
                            top: ${R}px;
                            width: ${G}px;
                            height: 2px;
                            background: ${O};
                            opacity: 0.7;
                            transform-origin: 0 0;
                            transform: rotate(${V}deg);
                        "></div>
                        <!-- Start marker -->
                        <div style="
                            position: absolute;
                            left: ${A}px;
                            top: ${R}px;
                            width: 8px;
                            height: 8px;
                            background: ${O};
                            border-radius: 50%;
                            transform: translate(-50%, -50%);
                        "></div>
                        <!-- End marker -->
                        <div style="
                            position: absolute;
                            left: ${U}px;
                            top: ${q}px;
                            width: 8px;
                            height: 8px;
                            background: ${O};
                            border-radius: 50%;
                            transform: translate(-50%, -50%);
                        "></div>
                    `})}
            </div>
        `}_renderLineEndpointMarkers(){if(!this._showRoutingPaths)return"";const t=(this._workingConfig.msd?.overlays||[]).filter(D=>D.type==="line");if(t.length===0)return"";const i=this._workingConfig.msd?.anchors||{},o=this._getBaseSvgAnchors();({...i,...o});const r=this.shadowRoot?.querySelector("lcards-msd-live-preview");if(!r)return"";const a=r.shadowRoot;if(!a)return"";const s=a.querySelector(".preview-card-container");if(!s)return"";const l=s.querySelector("lcards-msd-card");if(!l)return"";const d=l.shadowRoot||l.renderRoot;if(!d)return"";const c=d.querySelector("svg");if(!c)return"";const u=Ue(c);if(!u)return"";const p=[u.x,u.y,u.width,u.height],[m,_,v,w]=p,y=c.getBoundingClientRect(),x=this.shadowRoot?.querySelector(".preview-panel")?.getBoundingClientRect();if(!x)return"";const $=Math.max(v/y.width,w/y.height),k=v/$,M=w/$,P=(y.width-k)/2,C=(y.height-M)/2,E=new Map;t.forEach(D=>{const L=this._resolvePositionWithSide(D.anchor,D.anchor_side);if(L){const b=`${L[0]},${L[1]}`;E.has(b)||E.set(b,[]),E.get(b).push({line:D,endpoint:"start",pos:L})}let B=D.attach_to;Array.isArray(B)&&(B=B[B.length-1]);const z=this._resolvePositionWithSide(B,D.attach_side);if(z){const b=`${z[0]},${z[1]}`;E.has(b)||E.set(b,[]),E.get(b).push({line:D,endpoint:"end",pos:z})}});const I=new Map;return E.forEach((D,L)=>{D.length>1&&D.forEach((z,b)=>{const F=b/D.length*2*Math.PI,S=Math.cos(F)*16,A=Math.sin(F)*16;I.set(`${z.line.id}:${z.endpoint}`,{dx:S,dy:A})})}),f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 999;
            ">
                ${t.map(D=>{const L=this._resolvePositionWithSide(D.anchor,D.anchor_side);if(!L)return"";let B=D.attach_to;Array.isArray(B)&&(B=B[B.length-1]);const z=this._resolvePositionWithSide(B,D.attach_side);if(!z)return"";const[b,F]=L,[S,A]=z,R=(b-m)/$+P,U=(F-_)/$+C,q=(S-m)/$+P,N=(A-_)/$+C,O=y.left-x.left+R,G=y.top-x.top+U,V=y.left-x.left+q,X=y.top-x.top+N,H=this._lineEndpointDragState.active&&this._lineEndpointDragState.lineId===D.id,Y=H?this._lineEndpointDragState.endpoint:null,j=I.get(`${D.id}:start`)||{dx:0,dy:0},te=I.get(`${D.id}:end`)||{dx:0,dy:0};let de=0,re=0;if(H&&this._lineEndpointDragState.currentPos){const[W,St]=this._lineEndpointDragState.currentPos,$t=(W-m)/$+P,Ct=(St-_)/$+C;de=y.left-x.left+$t,re=y.top-x.top+Ct}return this._activeMode===T.ADD_WAYPOINT&&this._selectedLineId===D.id?"":f`
                        <div class="line-endpoint-marker start"
                             data-line-id="${D.id}"
                             data-endpoint="start"
                             style="position: absolute;
                                    left: ${(Y==="start"&&H?de:O)+j.dx}px;
                                    top: ${(Y==="start"&&H?re:G)+j.dy}px;
                                    width: 12px;
                                    height: 12px;
                                    background: var(--lcars-blue, #9999ff);
                                    border: 2px solid var(--lcars-gold, #ff9900);
                                    border-radius: 50%;
                                    transform: translate(-50%, -50%);
                                    pointer-events: auto;
                                    cursor: move;
                                    z-index: 1000;
                                    transition: all 0.2s;"
                             @mousedown=${W=>this._handleLineEndpointDragStart(W,D.id,"start")}
                             @mouseenter=${W=>{W.target.style.transform="translate(-50%, -50%) scale(1.8)",W.target.style.zIndex="1100",W.target.style.boxShadow="0 0 12px rgba(153, 153, 255, 0.9), 0 0 20px rgba(153, 153, 255, 0.5)"}}
                             @mouseleave=${W=>{W.target.style.transform="translate(-50%, -50%) scale(1)",W.target.style.zIndex="1000",W.target.style.boxShadow="none"}}>
                        </div>
                        <div class="line-endpoint-marker end"
                             data-line-id="${D.id}"
                             data-endpoint="end"
                             style="position: absolute;
                                    left: ${(Y==="end"&&H?de:V)+te.dx}px;
                                    top: ${(Y==="end"&&H?re:X)+te.dy}px;
                                    width: 12px;
                                    height: 12px;
                                    background: var(--lcars-red, #ff6666);
                                    border: 2px solid var(--lcars-gold, #ff9900);
                                    border-radius: 50%;
                                    transform: translate(-50%, -50%);
                                    pointer-events: auto;
                                    cursor: move;
                                    z-index: 1000;
                                    transition: all 0.2s;"
                             @mousedown=${W=>this._handleLineEndpointDragStart(W,D.id,"end")}
                             @mouseenter=${W=>{W.target.style.transform="translate(-50%, -50%) scale(1.8)",W.target.style.zIndex="1100",W.target.style.boxShadow="0 0 12px rgba(255, 102, 102, 0.9), 0 0 20px rgba(255, 102, 102, 0.5)"}}
                             @mouseleave=${W=>{W.target.style.transform="translate(-50%, -50%) scale(1)",W.target.style.zIndex="1000",W.target.style.boxShadow="none"}}>
                        </div>
                    `})}
            </div>
        `}_renderDragAttachPoints(){return""}_renderChannelsOverlay(){if(!this._showRoutingChannels)return"";g.trace("[MSDStudio] _renderChannelsOverlay called, _showRoutingChannels:",this._showRoutingChannels);const e=this._workingConfig.msd?.channels||{};if(Object.keys(e).length===0)return g.trace("[MSDStudio] No channels found"),"";g.trace("[MSDStudio] Found",Object.keys(e).length,"channels");const t=this._getPreviewSvgAndViewBox();if(!t)return"";const{svg:i,viewBoxX:o,viewBoxY:r,viewBoxWidth:a,viewBoxHeight:s}=t,l=i.getBoundingClientRect(),d=this.shadowRoot?.querySelector(".preview-panel");if(!d)return"";const c=d.getBoundingClientRect(),u=a/l.width,p=s/l.height,m=Math.max(u,p),_=a/m,v=s/m,w=(l.width-_)/2,y=(l.height-v)/2;return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 997;
            ">
                ${Object.entries(e).map(([x,$])=>{if(!$.bounds||!Array.isArray($.bounds)||$.bounds.length!==4)return"";const[k,M,P,C]=$.bounds,E=(k-o)/m+w,I=(M-r)/m+y,D=P/m,L=C/m,B=l.left-c.left+E,z=l.top-c.top+I,b=$.color||"#00FFAA",F=this._channelResizeState.active&&this._channelResizeState.channelId===x,S=this._channelDragState.active&&this._channelDragState.channelId===x;let A=($.direction||"auto").toLowerCase();A==="auto"&&(A=P>=C?"horizontal":"vertical");const R=Math.min(D,L)*.3,U=D/2,q=L/2,N=A==="horizontal"?`M ${U-R} ${q} L ${U+R} ${q} M ${U+R-6} ${q-4} L ${U+R} ${q} L ${U+R-6} ${q+4}`:`M ${U} ${q-R} L ${U} ${q+R} M ${U-4} ${q+R-6} L ${U} ${q+R} L ${U+4} ${q+R-6}`;return f`
                        <!-- Channel rectangle (interactive) -->
                        <div
                            class="interactive-channel ${F?"channel-resizing":""} ${S?"channel-dragging":""}"
                            data-channel-id="${x}"
                            style="
                                position: absolute;
                                left: ${B}px;
                                top: ${z}px;
                                width: ${D}px;
                                height: ${L}px;
                                border: 2px dashed ${b};
                                background: ${b}22;
                                opacity: 0.6;
                                pointer-events: auto;
                                cursor: grab;
                            "
                            @mousedown=${O=>this._handleChannelDragStart(O,x)}
                            @dblclick=${O=>this._handleChannelDoubleClick(O,x)}>

                            <!-- Resize Handles (only render when not dragging) -->
                            ${this._renderChannelResizeHandles(x,D,L,F)}
                            ${this._renderLiveCoordBadge(S,F,[k,M],[P,C])}
                        </div>
                        <!-- Channel ID label -->
                        <div style="
                            position: absolute;
                            left: ${B+4}px;
                            top: ${z+4}px;
                            background: ${b};
                            color: black;
                            padding: 2px 6px;
                            border-radius: 3px;
                            font-family: 'Courier New', monospace;
                            font-size: var(--ha-font-size-xs);
                            font-weight: var(--ha-font-weight-bold);
                            white-space: nowrap;
                            pointer-events: none;
                        ">
                            ${x}
                        </div>
                        <!-- Direction arrow indicator -->
                        <svg style="
                            position: absolute;
                            left: ${B}px;
                            top: ${z}px;
                            width: ${D}px;
                            height: ${L}px;
                            pointer-events: none;
                            overflow: visible;
                        ">
                            <path
                                d="${N}"
                                stroke="${b}"
                                stroke-width="2"
                                fill="none"
                                opacity="0.8"
                            />
                        </svg>
                        ${this._renderChannelCenterlineOverlay(x,$,A,b,B,z,D,L)}
                    `})}
            </div>
        `}_renderChannelCenterlineOverlay(e,t,i,o,r,a,s,l){const[d,c,u,p]=t.bounds,m=i==="horizontal"?c+p/2:d+u/2,_=i==="horizontal",v=_?0:s/2,w=_?l/2:0,y=_?s:s/2,x=_?l/2:l;return f`
            <svg style="
                position: absolute;
                left: ${r}px;
                top: ${a}px;
                width: ${s}px;
                height: ${l}px;
                pointer-events: none;
                overflow: visible;
            ">
                <line
                    x1="${v}" y1="${w}" x2="${y}" y2="${x}"
                    stroke="${o}"
                    stroke-width="1.5"
                    stroke-dasharray="6,3"
                    opacity="0.95"
                />
                <text
                    x="${_?4:s/2+4}"
                    y="${_?l/2-4:12}"
                    fill="${o}"
                    font-family="'Courier New', monospace"
                    font-size="9"
                    font-weight="700"
                >crossCenter: ${m.toFixed(1)}</text>
            </svg>
        `}_renderWaypointInsertMarkers(){if(!this._showWaypointMarkers||!this._selectedLineId)return"";const t=(this._workingConfig.msd?.overlays||[]).find(m=>m.id===this._selectedLineId&&m.type==="line");if(!t)return"";const i=this._resolvePositionWithSide(t.anchor,t.anchor_side);if(!i)return"";let o=t.attach_to;Array.isArray(o)&&(o=o[o.length-1]);const r=this._resolvePositionWithSide(o,t.attach_side);if(!r)return"";const a=this._getViewBoxToPixelConverter();if(!a)return"";const s=this._workingConfig.msd?.anchors||{},d={...this._getBaseSvgAnchors(),...s},c=Array.isArray(t.waypoints)?t.waypoints:[],u=h(m=>Array.isArray(m)&&m.length>=2?[m[0],m[1]]:typeof m=="string"&&d[m]?d[m]:null,"resolveEntry"),p=[];for(let m=0;m<=c.length;m++){const _=m===0?i:u(c[m-1]),v=m===c.length?r:u(c[m]);!_||!v||p.push({segStart:_,segEnd:v,insertIndex:m})}return f`
            <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1000;">
                ${p.map(({segStart:m,segEnd:_,insertIndex:v})=>{const w=(m[0]+_[0])/2,y=(m[1]+_[1])/2,[x,$]=a(w,y);return f`
                        <div
                            class="waypoint-insert-marker"
                            style="
                                position: absolute;
                                left: ${x}px;
                                top: ${$}px;
                                transform: translate(-50%, -50%) rotate(45deg);
                                width: 12px;
                                height: 12px;
                                background: rgba(0, 255, 136, 0.5);
                                border: 1px dashed #FFF;
                                cursor: pointer;
                                pointer-events: auto;
                                box-shadow: var(--ha-box-shadow-s);
                                z-index: 1000;
                            "
                            @click=${k=>this._handleWaypointInsertClick(k,t.id,v,w,y)}
                            title="Click to insert a waypoint here">
                        </div>
                    `})}
            </div>
        `}_renderWaypointMarkers(){if(!this._showWaypointMarkers||!this._selectedLineId)return"";const t=(this._workingConfig.msd?.overlays||[]).find(D=>D.id===this._selectedLineId);if(!t||!t.waypoints||t.waypoints.length===0)return"";const i=this.shadowRoot?.querySelector("lcards-msd-live-preview");if(!i)return"";const o=i.shadowRoot;if(!o)return"";const r=o.querySelector(".preview-card-container");if(!r)return"";const a=r.querySelector("lcards-msd-card");if(!a)return"";const s=a.shadowRoot||a.renderRoot;if(!s)return"";const l=s.querySelector("svg");if(!l)return"";const d=Ue(l);if(!d)return"";const c=[d.x,d.y,d.width,d.height],[u,p,m,_]=c,v=l.getBoundingClientRect(),w=this.shadowRoot?.querySelector(".preview-panel")?.getBoundingClientRect();if(!w)return"";const y=Math.max(m/v.width,_/v.height),x=m/y,$=_/y,k=(v.width-x)/2,M=(v.height-$)/2,P=h((D,L)=>{const B=(D-u)/y+k,z=(L-p)/y+M,b=B+(v.left-w.left),F=z+(v.top-w.top);return[b,F]},"vbToPixel"),C=this._workingConfig.msd?.anchors||{},I={...this._getBaseSvgAnchors(),...C};return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 1000;
            ">
                ${t.waypoints.map((D,L)=>{let B,z,b=false,F="";if(Array.isArray(D)&&D.length>=2)[B,z]=D;else if(typeof D=="string"&&I[D])b=true,F=D,[B,z]=I[D];else return"";const[S,A]=P(B,z),R=this._waypointDragState?.lineId===t.id&&this._waypointDragState?.waypointIndex===L;return f`
                        <div
                            class="waypoint-marker editing ${R?"dragging":""} ${b?"named-anchor":""}"
                            style="
                                position: absolute;
                                left: ${S}px;
                                top: ${A}px;
                                transform: translate(-50%, -50%);
                                width: 24px;
                                height: 24px;
                                border-radius: 50%;
                                background: ${R?"#FFAA00":b?"#FFFF00":"#00FF88"};
                                border: 2px solid ${b?"#FF9900":"#FFF"};
                                cursor: move;
                                pointer-events: auto;
                                box-shadow: var(--ha-box-shadow-m);
                                transition: all 0.2s ease;
                                z-index: ${R?"1002":"1001"};
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-family: 'Antonio', sans-serif;
                                font-size: var(--ha-font-size-s);
                                font-weight: var(--ha-font-weight-bold);
                                color: #000;
                            "
                            @mousedown=${U=>this._handleWaypointMouseDown(U,t.id,L)}
                            @dblclick=${U=>this._handleWaypointDoubleClick(U,t.id,L)}
                            title="${b?`Named waypoint: ${F}`:`Waypoint ${L+1}`} (Drag to move, Double-click to delete)">
                            ${L+1}
                        </div>
                    `})}
            </div>
        `}_resolveCornerGeometry(e,t){const i=Array.isArray(e.waypoints)?e.waypoints:[],o=i[t];if(!Array.isArray(o))return null;const r=this._resolvePositionWithSide(e.anchor,e.anchor_side);let a=e.attach_to;Array.isArray(a)&&(a=a[a.length-1]);const s=this._resolvePositionWithSide(a,e.attach_side);if(!r||!s)return null;const l=this._workingConfig.msd?.anchors||{},c={...this._getBaseSvgAnchors(),...l},u=h(L=>Array.isArray(L)&&L.length>=2?[L[0],L[1]]:typeof L=="string"&&c[L]?c[L]:null,"resolveEntry"),p=[r,...i.map(u),s],m=t+1,_=p[m-1],v=p[m],w=p[m+1];if(!_||!v||!w)return null;const y=[v[0]-_[0],v[1]-_[1]],x=[w[0]-v[0],w[1]-v[1]],$=Math.hypot(y[0],y[1]),k=Math.hypot(x[0],x[1]);if($<.01||k<.01)return null;const M=[y[0]/$,y[1]/$],P=[x[0]/k,x[1]/k],C=y[0]*x[1]-y[1]*x[0],E=y[0]*x[0]+y[1]*x[1];if(C===0&&E>0)return null;const I=[P[0]-M[0],P[1]-M[1]],D=Math.hypot(I[0],I[1]);return D<.001?null:{p:v,bisectorUnit:[I[0]/D,I[1]/D],lenIn:$,lenOut:k}}_renderCornerRadiusHandles(){if(!this._showWaypointMarkers||!this._selectedLineId)return"";const t=(this._workingConfig.msd?.overlays||[]).find(s=>s.id===this._selectedLineId&&s.type==="line");if(!t||t.route!=="manual"||(t.corner_style||"round")==="miter")return"";const i=Array.isArray(t.waypoints)?t.waypoints:[];if(!i.length)return"";const o=this._getViewBoxToPixelConverter();if(!o)return"";const r=Number(t.corner_radius??34),a=[];for(let s=0;s<i.length;s++){const l=i[s];if(!Array.isArray(l))continue;const d=this._resolveCornerGeometry(t,s);if(!d)continue;const c=l.length>=3&&Number.isFinite(Number(l[2]))?Number(l[2]):r,u=[d.p[0]+c*d.bisectorUnit[0],d.p[1]+c*d.bisectorUnit[1]];a.push({wpIndex:s,handlePt:u,radius:c})}return a.length?f`
            <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1001;">
                ${a.map(({wpIndex:s,handlePt:l,radius:d})=>{const[c,u]=o(l[0],l[1]),p=this._cornerRadiusDragState?.lineId===t.id&&this._cornerRadiusDragState?.waypointIndex===s;return f`
                        <div
                            class="corner-radius-handle ${p?"dragging":""}"
                            style="
                                position: absolute;
                                left: ${c}px;
                                top: ${u}px;
                                transform: translate(-50%, -50%);
                                width: 14px;
                                height: 14px;
                                border-radius: 50%;
                                background: ${p?"#FF66FF":"#CC66FF"};
                                border: 2px solid #FFF;
                                cursor: ew-resize;
                                pointer-events: auto;
                                box-shadow: var(--ha-box-shadow-s);
                                z-index: ${p?"1003":"1001"};
                            "
                            @mousedown=${m=>this._handleCornerRadiusMouseDown(m,t.id,s)}
                            @dblclick=${m=>this._handleCornerRadiusDoubleClick(m,t.id,s)}
                            title="Corner radius: ${Math.round(d)} (drag to adjust, double-click to reset to line default)">
                        </div>
                        ${p?f`
                            <div class="live-coord-badge" style="position: absolute; left: ${c}px; top: ${u-24}px; transform: translate(-50%, -50%);">
                                ${Math.round(d)} vb
                            </div>
                        `:""}
                    `})}
            </div>
        `:""}_handleCornerRadiusMouseDown(e,t,i){e.stopPropagation(),e.preventDefault(),this._cornerRadiusDragInProgress=true,this._cornerRadiusDragState={lineId:t,waypointIndex:i},this._boundCornerRadiusMouseMove=this._handleCornerRadiusMouseMove.bind(this),this._boundCornerRadiusMouseUp=this._handleCornerRadiusMouseUp.bind(this),document.addEventListener("mousemove",this._boundCornerRadiusMouseMove),document.addEventListener("mouseup",this._boundCornerRadiusMouseUp),this.requestUpdate()}_handleCornerRadiusMouseMove(e){if(!this._cornerRadiusDragState)return;e.preventDefault();const{lineId:t,waypointIndex:i}=this._cornerRadiusDragState,r=(this._workingConfig.msd?.overlays||[]).find(m=>m.id===t);if(!r)return;const a=this._resolveCornerGeometry(r,i);if(!a)return;const s=this._getPreviewCoordinatesFromMouseEvent(e);if(!s)return;const l=s.x-a.p[0],d=s.y-a.p[1];let c=Math.max(0,l*a.bisectorUnit[0]+d*a.bisectorUnit[1]);c=this._enableSnapping&&this._gridSpacing>0?Math.round(c/this._gridSpacing)*this._gridSpacing:this._roundToPrecision(c);const u=r.waypoints[i],p=[u[0],u[1],c];r.waypoints[i]=p,this._lineFormData?.id===t&&Array.isArray(this._lineFormData.waypoints)&&(this._lineFormData.waypoints[i]=p),this._schedulePreviewUpdate(),this.requestUpdate()}_handleCornerRadiusMouseUp(e){this._cornerRadiusDragState&&(e.preventDefault(),e.stopPropagation(),this._cornerRadiusDragState=null,this._boundCornerRadiusMouseMove&&(document.removeEventListener("mousemove",this._boundCornerRadiusMouseMove),this._boundCornerRadiusMouseMove=null),this._boundCornerRadiusMouseUp&&(document.removeEventListener("mouseup",this._boundCornerRadiusMouseUp),this._boundCornerRadiusMouseUp=null),setTimeout(()=>{this._cornerRadiusDragInProgress=false},150),this.requestUpdate())}_handleCornerRadiusDoubleClick(e,t,i){e.stopPropagation(),e.preventDefault();const a=(this._workingConfig.msd?.overlays||[]).find(s=>s.id===t)?.waypoints?.[i];if(Array.isArray(a)&&a.length>=3){a.splice(2,a.length-2);const s=this._lineFormData?.id===t&&Array.isArray(this._lineFormData.waypoints)?this._lineFormData.waypoints[i]:null;Array.isArray(s)&&s.length>=3&&s.splice(2,s.length-2),this._schedulePreviewUpdate(),this.requestUpdate()}}_handleWaypointMouseDown(e,t,i){e.stopPropagation(),e.preventDefault(),this._waypointEditingLineId!==t&&(this._waypointEditingLineId=t),this._waypointDragInProgress=true,this._waypointDragState={lineId:t,waypointIndex:i,startX:e.clientX,startY:e.clientY},this._boundWaypointMouseMove=this._handleWaypointMouseMove.bind(this),this._boundWaypointMouseUp=this._handleWaypointMouseUp.bind(this),document.addEventListener("mousemove",this._boundWaypointMouseMove),document.addEventListener("mouseup",this._boundWaypointMouseUp),this.requestUpdate()}_handleWaypointMouseMove(e){if(!this._waypointDragState)return;e.preventDefault();const{lineId:t,waypointIndex:i}=this._waypointDragState,o=this._getPreviewCoordinatesFromMouseEvent(e);if(!o)return;let{x:r,y:a}=o;if(this._enableSnapping&&this._gridSpacing>0){const _=io(r,a,this._gridSpacing);r=_[0],a=_[1]}let s=[this._roundToPrecision(r),this._roundToPrecision(a)];const l=30,d=this._workingConfig.msd?.anchors||{},c=this._getBaseSvgAnchors(),u={...d,...c};if(u&&typeof u=="object"&&!Array.isArray(u)){for(const[_,v]of Object.entries(u))if(Array.isArray(v)&&v.length>=2){const[w,y]=v;if(Math.sqrt(Math.pow(r-w,2)+Math.pow(a-y,2))<l){s=_,g.debug(`[MSDStudio] Waypoint ${i} snapped to anchor: ${_}`);break}}}const p=this._workingConfig.msd?.overlays||[],m=p.findIndex(_=>_.id===t);if(m!==-1){const _=p[m];_.waypoints&&_.waypoints[i]!==void 0&&(_.waypoints[i]=s,this._lineFormData?.id===t&&this._lineFormData.waypoints&&(this._lineFormData.waypoints[i]=s),this._schedulePreviewUpdate(),this.requestUpdate())}}_handleWaypointMouseUp(e){this._waypointDragState&&(e.preventDefault(),e.stopPropagation(),this._waypointDragState=null,this._boundWaypointMouseMove&&(document.removeEventListener("mousemove",this._boundWaypointMouseMove),this._boundWaypointMouseMove=null),this._boundWaypointMouseUp&&(document.removeEventListener("mouseup",this._boundWaypointMouseUp),this._boundWaypointMouseUp=null),setTimeout(()=>{this._waypointDragInProgress=false},150),this.requestUpdate())}_handleWaypointDoubleClick(e,t,i){e.stopPropagation(),e.preventDefault(),this._clickTimeout&&(clearTimeout(this._clickTimeout??void 0),this._clickTimeout=null);const o=this._workingConfig.msd?.overlays||[],r=o.findIndex(a=>a.id===t);if(r!==-1){const a=o[r];a.waypoints&&a.waypoints.length>0&&(a.waypoints.splice(i,1),this._lineFormData?.id===t&&this._lineFormData.waypoints&&this._lineFormData.waypoints.splice(i,1),a.waypoints.length,g.debug(`[MSDStudio] Deleted waypoint ${i} from line ${t}`),this._schedulePreviewUpdate(),this.requestUpdate())}}_handleWaypointInsertClick(e,t,i,o,r){e.stopPropagation(),e.preventDefault();const s=(this._workingConfig.msd?.overlays||[]).find(l=>l.id===t&&l.type==="line");s&&(s.route!=="manual"&&(s.route="manual"),Array.isArray(s.waypoints)||(s.waypoints=[]),s.waypoints.splice(i,0,[this._roundToPrecision(o),this._roundToPrecision(r)]),this._lineFormData?.id===t&&(this._lineFormData.route="manual",this._lineFormData.waypoints=[...s.waypoints]),g.debug(`[MSDStudio] Inserted waypoint at index ${i} on line ${t}`),this._schedulePreviewUpdate(),this.requestUpdate())}_convertLineToManual(e){const t=this.shadowRoot?.querySelector("lcards-msd-live-preview");if(!t){g.warn("[MSDStudio] Cannot convert to manual: preview not found");return}const i=t.shadowRoot;if(!i)return;const o=i.querySelector(".preview-card-container");if(!o)return;const r=o.querySelector("lcards-msd-card");if(!r)return;const a=r.shadowRoot||r.renderRoot;if(!a)return;const s=a.querySelector("svg");if(!s)return;const l=s.querySelector(`g[data-overlay-id="${e}"] path.line-path`);if(!l){g.warn("[MSDStudio] Cannot convert to manual: line path not found in SVG");return}const d=l.getAttribute("d");if(!d)return;const c=[],u=d.match(/[ML]\s*[\d.]+,[\d.]+/g)||[];u.forEach((p,m)=>{if(m===0||m===u.length-1)return;const _=p.replace(/[ML]\s*/,"").split(",").map(Number);_.length===2&&c.push([_[0],_[1]])}),this._lineFormData.route="manual",this._lineFormData.waypoints=c,g.debug(`[MSDStudio] Converted line ${e} to manual mode with ${c.length} waypoints`),this.requestUpdate()}_renderChannelHighlight(){if(!this._highlightedChannel)return"";const t=(this._workingConfig.msd?.channels||{})[this._highlightedChannel];if(!t||!t.bounds)return"";const[i,o,r,a]=t.bounds,s=this._getPreviewSvgAndViewBox();if(!s)return"";const{svg:l,viewBoxX:d,viewBoxY:c,viewBoxWidth:u,viewBoxHeight:p}=s,m=l.getBoundingClientRect(),_=this.shadowRoot?.querySelector(".preview-panel");if(!_)return"";const v=_.getBoundingClientRect(),w=u/m.width,y=p/m.height,x=Math.max(w,y),$=u/x,k=p/x,M=(m.width-$)/2,P=(m.height-k)/2,C=(i-d)/x+M,E=(o-c)/x+P,I=r/x,D=a/x,L=m.left-v.left+C,B=m.top-v.top+E;return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 998;
            ">
                <!-- Pulsing rectangle around channel -->
                <div style="
                    position: absolute;
                    left: ${L}px;
                    top: ${B}px;
                    width: ${I}px;
                    height: ${D}px;
                    border: 3px solid #FFAA00;
                    box-shadow: 0 0 20px rgba(255, 170, 0, 0.8);
                    animation: channel-pulse 1s ease-in-out infinite;
                "></div>

                <!-- Channel ID label -->
                <div style="
                    position: absolute;
                    left: ${L+I/2}px;
                    top: ${B-10}px;
                    transform: translate(-50%, -100%);
                    background: rgba(255, 170, 0, 0.95);
                    color: black;
                    padding: 4px 10px;
                    border-radius: 4px;
                    font-family: 'Courier New', monospace;
                    font-size: var(--ha-font-size-s);
                    font-weight: var(--ha-font-weight-bold);
                    white-space: nowrap;
                    box-shadow: var(--ha-box-shadow-m);
                ">
                    ${this._highlightedChannel}
                </div>
            </div>

            <style>
                @keyframes channel-pulse {
                    0%, 100% {
                        opacity: 1;
                        transform: scale(1);
                    }
                    50% {
                        opacity: 0.5;
                        transform: scale(1.03);
                    }
                }
            </style>
        `}_renderAttachmentPointsOverlay(){if(this._activeMode===T.ADD_WAYPOINT||this._activeMode!==T.CONNECT_LINE&&!this._showAttachmentPoints)return"";const e=this._workingConfig.msd?.anchors||{},i={...this._getBaseSvgAnchors(),...e},o=this._getControlOverlays(),r=this._getPreviewSvgAndViewBox();if(!r)return"";const{svg:a,viewBoxX:s,viewBoxY:l,viewBoxWidth:d,viewBoxHeight:c}=r,u=a.getBoundingClientRect(),p=this.shadowRoot?.querySelector(".preview-panel");if(!p)return"";const m=p.getBoundingClientRect(),_=d/u.width,v=c/u.height,w=Math.max(_,v),y=d/w,x=c/w,$=(u.width-y)/2,k=(u.height-x)/2,M=h((z,b)=>{const F=(z-s)/w+$,S=(b-l)/w+k;return{x:u.left-m.left+F,y:u.top-m.top+S}},"toPixelPos"),P=[{name:"top-left",dx:-1,dy:-1},{name:"top",dx:0,dy:-1},{name:"top-right",dx:1,dy:-1},{name:"left",dx:-1,dy:0},{name:"center",dx:0,dy:0},{name:"right",dx:1,dy:0},{name:"bottom-left",dx:-1,dy:1},{name:"bottom",dx:0,dy:1},{name:"bottom-right",dx:1,dy:1}],C=Object.entries(i).map(([z,b])=>{if(!Array.isArray(b))return"";const[F,S]=b,A=M(F,S),R={name:"center"},U=A.x,q=A.y,N=this._connectLineState.source?.type==="anchor"&&this._connectLineState.source?.id===z&&this._connectLineState.source?.point===R.name;return f`
                <div
                    class="attachment-point"
                    data-connection-type="anchor"
                    data-connection-id="${z}"
                    data-connection-point="${R.name}"
                    @click=${this._handleAttachmentPointClick}
                    style="
                        position: absolute;
                        left: ${U}px;
                        top: ${q}px;
                        transform: translate(-50%, -50%);
                        width: 12px;
                        height: 12px;
                        background: ${N?"#2196F3":"#00FFFF"};
                        border: 2px solid ${N?"#1976D2":"#00BCD4"};
                        border-radius: 50%;
                        cursor: pointer;
                        box-shadow: 0 0 8px ${N?"rgba(33, 150, 243, 0.8)":"rgba(0, 255, 255, 0.6)"};
                        transition: all 0.2s;
                        pointer-events: auto;
                        z-index: 1000;
                    "
                    @mouseenter=${O=>O.target.style.transform="translate(-50%, -50%) scale(1.5)"}
                    @mouseleave=${O=>O.target.style.transform="translate(-50%, -50%) scale(1)"}
                ></div>
            `}),E=this._showControlForm&&typeof this._controlFormPosition=="string"?this._controlFormPosition:null,I=this._controlFormPositionSide||"center",D=o.map((z,b)=>{if(!z.position&&!z.anchor)return g.warn("[MSDStudio] Control has neither position nor anchor:",z.id),"";const F=this._resolveEditorControlPosition(z,i);if(!F)return g.warn("[MSDStudio] Failed to resolve position for control:",z.id,z.position||z.anchor),"";if(!z.size)return g.warn("[MSDStudio] Control missing size:",z.id),"";const[S,A]=F,[R,U]=z.size,q=z.attachment||"center",N=this._getAttachmentOffset(q,R,U),O=S+N[0],G=A+N[1],V=M(O,G),X=M(O+R,G+U),H=(V.x+X.x)/2,Y=(V.y+X.y)/2,j=X.x-V.x,te=X.y-V.y,de=this._showControlForm&&this._editingControlId===z.id?this._controlFormAttachment||"center":z.attachment||"center";return P.map(re=>{const Ci=H+re.dx*j/2,W=Y+re.dy*te/2,St=this._connectLineState.source?.type==="control"&&this._connectLineState.source?.id===z.id&&this._connectLineState.source?.point===re.name,$t=E===z.id&&re.name===I,Ct=re.name===de;let kt="#FF9900",Dt="#F57C00",ki="none",Je="0 0 8px rgba(255, 153, 0, 0.6)";return St?(kt="#2196F3",Dt="#1976D2",Je="0 0 8px rgba(33, 150, 243, 0.8)"):$t?(kt="#E040FB",Dt="#AA00FF",Je="0 0 8px rgba(224, 64, 251, 0.8)"):Ct&&(ki="2px solid #FFFFFF",Je="0 0 8px rgba(255, 153, 0, 0.6), 0 0 0 4px rgba(255, 255, 255, 0.35)"),f`
                    <div
                        class="attachment-point"
                        data-connection-type="control"
                        data-connection-id="${z.id}"
                        data-connection-point="${re.name}"
                        @click=${this._handleAttachmentPointClick}
                        style="
                            position: absolute;
                            left: ${Ci}px;
                            top: ${W}px;
                            transform: translate(-50%, -50%);
                            width: 12px;
                            height: 12px;
                            background: ${kt};
                            border: 2px solid ${Dt};
                            outline: ${ki};
                            outline-offset: 2px;
                            border-radius: 50%;
                            cursor: pointer;
                            box-shadow: ${Je};
                            transition: all 0.2s;
                            pointer-events: auto;
                            z-index: 1000;
                        "
                        @mouseenter=${Ft=>Ft.target.style.transform="translate(-50%, -50%) scale(1.5)"}
                        @mouseleave=${Ft=>Ft.target.style.transform="translate(-50%, -50%) scale(1)"}
                    ></div>
                `})}),B=this._getShapeOverlays().map(z=>{const b=h(H=>this._connectLineState.source?.type==="shape"&&this._connectLineState.source?.id===z.id&&this._connectLineState.source?.point===H,"isSourceAt"),F=h((H,Y,j)=>{const te=b(H);return f`
                    <div
                        class="attachment-point"
                        data-connection-type="shape"
                        data-connection-id="${z.id}"
                        data-connection-point="${H}"
                        @click=${this._handleAttachmentPointClick}
                        style="
                            position: absolute;
                            left: ${Y}px;
                            top: ${j}px;
                            transform: translate(-50%, -50%);
                            width: 12px;
                            height: 12px;
                            background: ${te?"#2196F3":"#00CC88"};
                            border: 2px solid ${te?"#1976D2":"#009966"};
                            border-radius: 50%;
                            cursor: pointer;
                            box-shadow: 0 0 8px ${te?"rgba(33, 150, 243, 0.8)":"rgba(0, 204, 136, 0.6)"};
                            transition: all 0.2s;
                            pointer-events: auto;
                            z-index: 1000;
                        "
                        @mouseenter=${de=>de.target.style.transform="translate(-50%, -50%) scale(1.5)"}
                        @mouseleave=${de=>de.target.style.transform="translate(-50%, -50%) scale(1)"}
                    ></div>
                `},"renderDot");if(z.kind==="polyline")return!Array.isArray(z.points)||z.points.length>Be?"":z.points.map((H,Y)=>{if(!Array.isArray(H)||H.length<2)return"";const j=M(H[0],H[1]);return F(`vertex${Y}`,j.x,j.y)});if(!Array.isArray(z.position)||!Array.isArray(z.size))return"";const[S,A]=z.position,[R,U]=z.size,q=M(S,A),N=M(S+R,A+U),O=(q.x+N.x)/2,G=(q.y+N.y)/2,V=N.x-q.x,X=N.y-q.y;return P.map(H=>F(H.name,O+H.dx*V/2,G+H.dy*X/2))});return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 1000;
            ">
                ${C}
                ${D}
                ${B}
            </div>
        `}_handleAttachmentPointClick(e){if(e.stopPropagation(),this._activeMode===T.QUICK_LABEL){const o=e.currentTarget;this._handleQuickLabelDotClick(o.dataset.connectionId||"",o.dataset.connectionPoint||"center");return}const t=e.currentTarget,i={type:t.dataset.connectionType,id:t.dataset.connectionId,point:t.dataset.connectionPoint,gap:0};this._connectLineState.source?(g.debug("[MSDStudio] Connect line target set:",i),this._openLineFormWithConnection(this._connectLineState.source,i),this._clearConnectLineState()):(this._connectLineState={...this._connectLineState,source:i},g.debug("[MSDStudio] Connect line source set:",i),this.requestUpdate())}_getViewBoxToPixelConverter(){const e=this._getPreviewSvgAndViewBox();if(!e)return null;const{svg:t,viewBoxX:i,viewBoxY:o,viewBoxWidth:r,viewBoxHeight:a}=e,s=t.getBoundingClientRect(),l=this.shadowRoot?.querySelector(".preview-panel");if(!l)return null;const d=l.getBoundingClientRect(),c=Math.max(r/s.width,a/s.height),u=r/c,p=a/c,m=(s.width-u)/2,_=(s.height-p)/2;return(v,w)=>{const y=(v-i)/c+m,x=(w-o)/c+_;return[y+(s.left-d.left),x+(s.top-d.top)]}}_renderDrawChannelOverlay(){if(this._activeMode!==T.DRAW_CHANNEL||!this._drawChannelState.drawing)return"";const e=this._renderModeHintLabel("Drag, or click twice, to draw · Esc to cancel");if(!this._drawChannelState.currentPoint)return f`
                <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                    ${e}
                </div>
            `;const t=this._getViewBoxToPixelConverter();if(!t)return"";const i=this._drawChannelState.startPoint;if(!i)return"";const[o,r]=t(i[0],i[1]),[a,s]=t(this._drawChannelState.currentPoint[0],this._drawChannelState.currentPoint[1]),l=Math.min(o,a),d=Math.min(r,s),c=Math.abs(a-o),u=Math.abs(s-r);return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                pointer-events: none;
                z-index: 1000;
            ">
                <svg style="width: 100%; height: 100%; position: absolute;">
                    <rect
                        x="${l}px"
                        y="${d}px"
                        width="${c}px"
                        height="${u}px"
                        fill="rgba(0, 255, 255, 0.2)"
                        stroke="#00FFFF"
                        stroke-width="2"
                        stroke-dasharray="5,5" />
                </svg>
                ${e}
            </div>
        `}_renderPlaceControlOverlay(){if(this._activeMode!==T.PLACE_CONTROL||!this._placeControlDrawState.drawing)return"";const e=this._renderModeHintLabel("Drag, or click twice, to size the control · Esc to cancel");if(!this._placeControlDrawState.currentPoint)return f`
                <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                    ${e}
                </div>
            `;const t=this._getViewBoxToPixelConverter();if(!t)return"";const i=this._placeControlDrawState.startPoint;if(!i)return"";const[o,r]=t(i[0],i[1]),[a,s]=t(this._placeControlDrawState.currentPoint[0],this._placeControlDrawState.currentPoint[1]),l=Math.min(o,a),d=Math.min(r,s),c=Math.abs(a-o),u=Math.abs(s-r);return f`
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                pointer-events: none;
                z-index: 1000;
            ">
                <svg style="width: 100%; height: 100%; position: absolute;">
                    <rect
                        x="${l}px"
                        y="${d}px"
                        width="${c}px"
                        height="${u}px"
                        fill="rgba(0, 255, 255, 0.2)"
                        stroke="#00FFFF"
                        stroke-width="2"
                        stroke-dasharray="5,5" />
                </svg>
                ${e}
            </div>
        `}_renderModeHintLabel(e){return f`
            <div style="
                position: absolute;
                bottom: 12px;
                left: 12px;
                max-width: 260px;
                background: rgba(0, 0, 0, 0.85);
                color: #00FFFF;
                padding: 5px 10px;
                border-radius: 4px;
                font-family: 'Courier New', monospace;
                font-size: var(--ha-font-size-m);
                font-weight: var(--ha-font-weight-medium);
                line-height: 1.4;
                white-space: normal;
                box-shadow: var(--ha-box-shadow-s);
            ">${e}</div>
        `}_handleQuickLabelClick(e){const t=this._quickLabelSnap(e);if(!t)return;const i=t.point;if(!this._quickLabelState.targetPoint){this._quickLabelState={...this._quickLabelState,target:t.target??i,targetSide:t.targetSide??null,targetPoint:i,currentPoint:null,snap:null};return}this._placeQuickLabel(i)}_handleQuickLabelDotClick(e,t){const i=t&&t!=="center"?t:null,o=this._quickLabelSnapTargets().find(r=>r.name===e&&r.side===i);if(o){if(!this._quickLabelState.targetPoint){this._quickLabelState={...this._quickLabelState,target:o.id??o.point,targetSide:o.id?i:null,targetPoint:o.point,currentPoint:null,snap:null};return}this._placeQuickLabel(o.point)}}_placeQuickLabel(e){const t=this._getPreviewSvgAndViewBox(),i=this._quickLabelState.style==="copied"&&this._styleClipboard?.kind==="label"?this._styleClipboard:null,o=i?oo([{id:"__src",type:"control",card:{type:"custom:lcards-button",...i.label}},{id:"__ln",type:"line",anchor:"__src",...i.line||{}}]):null,r=hl(t?.viewBoxWidth||0,this._quickLabelState.size||"medium");let a=[...this._workingConfig.msd?.overlays||[]];const{label:s,line:l}=pl({style:o?.style||(i?"classic":this._quickLabelState.style||"classic"),bracketKind:o?.bracketKind||this._quickLabelState.bracketKind,labelPoint:e,target:this._quickLabelState.target,targetSide:this._quickLabelState.targetSide,targetPoint:this._quickLabelState.targetPoint||void 0,unitsPerPx:r,overlays:a,text:this._quickLabelState.text});a.push(s,l),i&&(a=ho(a,[s.id],i,d=>this._stylePointOf(d))),this._setNestedValue("msd.overlays",a),this._quickLabelState={...this._quickLabelState,target:null,targetSide:null,targetPoint:null,currentPoint:null,snap:null},g.debug("[MSDStudio] Quick label added",{label:s.id,line:l.id})}_quickLabelEscape(){const e=this.renderRoot?.activeElement||null;e?.closest?.(".quick-label-panel")&&e.blur(),this._setMode(T.VIEW)}_startQuickLabelPanelDrag(e){if(e.button!==0)return;const t=e.currentTarget.closest(".quick-label-panel"),i=t?.offsetParent||t?.parentElement||null;if(!t||!i)return;e.preventDefault();const o={x:e.clientX,y:e.clientY,left:t.offsetLeft,top:t.offsetTop},r=h(s=>{const l=Math.max(0,i.clientWidth-t.offsetWidth),d=Math.max(0,i.clientHeight-t.offsetHeight);this._quickLabelPanelPos={left:Math.min(l,Math.max(0,o.left+s.clientX-o.x)),top:Math.min(d,Math.max(0,o.top+s.clientY-o.y))}},"move"),a=h(()=>{window.removeEventListener("pointermove",r),window.removeEventListener("pointerup",a),window.removeEventListener("pointercancel",a)},"up");window.addEventListener("pointermove",r),window.addEventListener("pointerup",a),window.addEventListener("pointercancel",a)}_previewUnitsPerScreenPx(){const e=this._getPreviewSvgAndViewBox(),t=e?.svg.getBoundingClientRect();return!e||!t||!(t.width>0)||!(t.height>0)?1:Math.max(e.viewBoxWidth/t.width,e.viewBoxHeight/t.height)}_quickLabelSnap(e){const t=this._getPreviewCoordinates(e);if(!t)return null;const i=[t.x,t.y],o=this._workingConfig.msd?.overlays||[];if(!this._quickLabelState.targetPoint){const a=e.composedPath().find(d=>d instanceof Element&&(d.hasAttribute("data-anchor-name")||d.hasAttribute("data-connection-id"))),s=a?.getAttribute("data-anchor-name")||a?.getAttribute("data-connection-id")||null;if(s){const d=a?.getAttribute("data-connection-point"),c=d&&d!=="center"?d:null,u=this._quickLabelSnapTargets().find(p=>p.name===s&&p.side===c);return u?{point:u.point,named:true,target:u.id??void 0,targetSide:u.id?c:null,guideX:null,guideY:null}:{point:i,named:true,target:s,targetSide:null,guideX:null,guideY:null}}if(e.altKey)return{point:i,named:false,guideX:null,guideY:null};const l=fl(i,this._quickLabelSnapTargets(),12*this._previewUnitsPerScreenPx());return l?{point:l.point,named:true,target:l.id??void 0,targetSide:l.side,guideX:null,guideY:null}:{point:i,named:false,guideX:null,guideY:null}}if(e.altKey)return{point:i,named:false,guideX:null,guideY:null};const r=ml(i,o,8*this._previewUnitsPerScreenPx());return{point:r.point,named:false,guideX:r.guideX,guideY:r.guideY}}_quickLabelSnapTargets(){const e=[],t={...this._getBaseSvgAnchors(),...this._workingConfig.msd?.anchors||{}},i=this._workingConfig.msd?.anchors||{};for(const[o,r]of Object.entries(t))!Array.isArray(r)||r.length<2||e.push({id:i[o]||_l(o)?o:null,name:o,side:null,point:[Number(r[0]),Number(r[1])]});for(const o of this._workingConfig.msd?.overlays||[])if(o?.type==="control"){const r=this._resolveControlPosition(o);r&&e.push(...ao({...o,position:r,size:o.size||[100,100]}).map(a=>({...a,name:o.id})))}for(const o of this._getShapeOverlays())o.kind==="polyline"?(o.points||[]).forEach((r,a)=>{Array.isArray(r)&&r.length>=2&&e.push({id:o.id,name:o.id,side:`vertex${a}`,point:[Number(r[0]),Number(r[1])]})}):Array.isArray(o.position)&&Array.isArray(o.size)&&e.push(...ao({...o,attachment:"top-left"}).map(r=>({...r,name:o.id})));return e}_stylePointOf(e){if(typeof e!="string")return null;const t=this._resolvePositionWithSide(e,null);return Array.isArray(t)?[Number(t[0]),Number(t[1])]:null}_copyOverlayStyle(e){const t=vl(e,this._workingConfig.msd?.overlays||[]);t&&(this._styleClipboard=t,g.debug("[MSDStudio] Style copied",{from:t.sourceId,kind:t.kind}))}_pasteOverlayStyle(e){const t=this._styleClipboard;if(!t||!e.length)return;const i=ho(this._workingConfig.msd?.overlays||[],e,t,o=>this._stylePointOf(o));this._setNestedValue("msd.overlays",i),g.debug("[MSDStudio] Style pasted",{from:t.sourceId,to:e})}_renderStyleClipboardButtons(e){const t=this._styleClipboard;if(!(e?.type==="line"||ze(e)))return f``;const o=t&&t.sourceId!==e.id&&(e.type==="line"?!!t.line:true);return f`
            <ha-icon-button
                class="${t?.sourceId===e.id?"active":""}"
                @click=${()=>this._copyOverlayStyle(e)}
                .label=${"Copy style"}>
                <ha-icon icon="mdi:format-paint"></ha-icon>
            </ha-icon-button>
            ${o?f`
                <ha-icon-button
                    @click=${()=>this._pasteOverlayStyle([e.id])}
                    .label=${"Paste style"}>
                    <ha-icon icon="mdi:clipboard-arrow-down-outline"></ha-icon>
                </ha-icon-button>
            `:""}
        `}_renderStyleClipboardBar(e){const t=this._styleClipboard;if(!t)return f``;const i=this._workingConfig.msd?.overlays||[],o=(e==="label"?i.filter(ze):i.filter(a=>a?.type==="line")).map(a=>a.id).filter(a=>a!==t.sourceId);if(e==="line"&&!t.line)return f``;const r=e==="line"?[...this._selectedLineIds].filter(a=>a!==t.sourceId):[];return f`
            <div class="style-clipboard-bar">
                <ha-icon icon="mdi:format-paint"></ha-icon>
                <span>Style of ${t.sourceId}</span>
                ${r.length?f`
                    <ha-button size="s" @click=${()=>this._pasteOverlayStyle(r)}>Paste to selected (${r.length})</ha-button>
                `:""}
                <ha-button size="s" ?disabled=${!o.length} @click=${()=>this._pasteOverlayStyle(o)}>
                    Paste to all ${e==="label"?"labels":"lines"} (${o.length})
                </ha-button>
                <ha-icon-button @click=${()=>{this._styleClipboard=null,this._quickLabelState.style==="copied"&&(this._quickLabelState={...this._quickLabelState,style:"classic"})}} .label=${"Clear copied style"}>
                    <ha-icon icon="mdi:close"></ha-icon>
                </ha-icon-button>
            </div>
        `}_renderQuickLabelOverlay(){if(this._activeMode!==T.QUICK_LABEL)return"";const e=this._quickLabelState,t=e.style||"classic";let i=f``;const o=e.targetPoint||e.snap?this._getViewBoxToPixelConverter():null;if(o){const l=e.targetPoint?o(e.targetPoint[0],e.targetPoint[1]):null,d=e.currentPoint?o(e.currentPoint[0],e.currentPoint[1]):null,c=!e.targetPoint&&e.snap?.named?o(e.snap.point[0],e.snap.point[1]):null,u=e.targetPoint&&e.snap?.guideX!=null?o(e.snap.guideX,0)[0]:null,p=e.targetPoint&&e.snap?.guideY!=null?o(0,e.snap.guideY)[1]:null;i=f`
                <svg class="quick-label-feedback" style="width: 100%; height: 100%; position: absolute; top: 0; left: 0; pointer-events: none;">
                    ${u!==null?me`<line class="quick-label-guide" x1="${u}" y1="0" x2="${u}" y2="100%" stroke="#00FFFF" stroke-width="1" stroke-dasharray="3,4" opacity="0.7"></line>`:""}
                    ${p!==null?me`<line class="quick-label-guide" x1="0" y1="${p}" x2="100%" y2="${p}" stroke="#00FFFF" stroke-width="1" stroke-dasharray="3,4" opacity="0.7"></line>`:""}
                    ${c?me`<circle class="quick-label-snap" cx="${c[0]}" cy="${c[1]}" r="9" fill="none" stroke="#00FFFF" stroke-width="2"></circle>`:""}
                    ${l?me`<circle cx="${l[0]}" cy="${l[1]}" r="5" fill="#00FFFF"></circle>`:""}
                    ${l&&d?me`<line x1="${l[0]}" y1="${l[1]}" x2="${d[0]}" y2="${d[1]}" stroke="#00FFFF" stroke-width="2" stroke-dasharray="5,5"></line>`:""}
                </svg>`}const r=e.targetPoint?"Click where the label goes (the line leaves it there) · Esc: cancel":"Click the part to label · Alt: no snap · Esc: cancel",a=this._quickLabelPanelPos,s=h(l=>l.stopPropagation(),"stop");return f`
            <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                ${i}
                <div class="quick-label-panel" @click=${s} @mousedown=${s} @pointerdown=${s} @wheel=${s}
                    style=${a?`left: ${a.left}px; top: ${a.top}px; bottom: auto;`:""}>
                    <div class="quick-label-header">
                        <div class="quick-label-handle" title="Drag to move" @pointerdown=${l=>this._startQuickLabelPanelDrag(l)}>
                            <ha-icon icon="mdi:drag"></ha-icon>
                            <span>Quick label</span>
                        </div>
                        <ha-icon-button class="quick-label-close" .label=${"Close quick label"} @click=${()=>this._setMode(T.VIEW)}>
                            <ha-icon icon="mdi:close"></ha-icon>
                        </ha-icon-button>
                    </div>
                    <div class="quick-label-step">${r}</div>
                    ${[["classic","picard"],["bracket","tag"]].map(l=>f`
                        <div class="quick-label-row">
                            <wa-button-group childSelector="ha-button">
                                ${l.map(d=>f`
                                    <ha-button iconTag="ha-svg-icon" variant="brand" size="s"
                                        title=${Xe[d].description}
                                        .appearance=${t===d?"accent":"filled"}
                                        @click=${()=>{this._quickLabelState={...this._quickLabelState,style:d}}}>
                                        ${Xe[d].label}
                                    </ha-button>
                                `)}
                            </wa-button-group>
                        </div>
                    `)}
                    ${this._styleClipboard?.kind==="label"?f`
                        <div class="quick-label-row">
                            <wa-button-group childSelector="ha-button">
                                <ha-button iconTag="ha-svg-icon" variant="brand" size="s"
                                    title="New labels in the style copied from ${this._styleClipboard.sourceId}"
                                    .appearance=${t==="copied"?"accent":"filled"}
                                    @click=${()=>{this._quickLabelState={...this._quickLabelState,style:"copied"}}}>
                                    Copied style (${this._styleClipboard.sourceId})
                                </ha-button>
                            </wa-button-group>
                        </div>
                    `:""}
                    ${t==="bracket"?f`
                        <div class="quick-label-row">
                            <wa-button-group childSelector="ha-button">
                                ${Object.entries(dl).map(([l,d])=>f`
                                    <ha-button iconTag="ha-svg-icon" variant="brand" size="s"
                                        title=${d.description}
                                        .appearance=${e.bracketKind===l?"accent":"filled"}
                                        @click=${()=>{this._quickLabelState={...this._quickLabelState,bracketKind:l}}}>
                                        ${d.label}
                                    </ha-button>
                                `)}
                            </wa-button-group>
                        </div>
                    `:""}
                    ${t==="copied"?"":f`<div class="quick-label-row">
                        <wa-button-group childSelector="ha-button">
                            ${Object.entries(Ge).map(([l,d])=>f`
                                <ha-button iconTag="ha-svg-icon" variant="brand" size="s"
                                    title="${d.name}: label size as a share of the drawing (it scales with the MSD)"
                                    .appearance=${(e.size||"medium")===l?"accent":"filled"}
                                    @click=${()=>{this._quickLabelState={...this._quickLabelState,size:l}}}>
                                    ${d.label}
                                </ha-button>
                            `)}
                        </wa-button-group>
                    </div>`}
                    <div class="quick-label-fields">
                        <ha-input
                            class="quick-label-text"
                            label="Label text"
                            .value=${e.text}
                            @input=${l=>{const d=l.target.value;this._quickLabelState={...this._quickLabelState,text:d}}}>
                        </ha-input>
                    </div>
                </div>
            </div>
        `}_renderConnectLineHint(){if(this._activeMode!==T.CONNECT_LINE)return"";const e=this._connectLineState.source?"Click a target anchor/control point to connect · Esc to cancel":"Click a source anchor/control point to start · Esc to cancel";return f`
            <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                ${this._renderModeHintLabel(e)}
            </div>
        `}_renderDrawShapeOverlay(){if(this._activeMode!==T.DRAW_SHAPE||!this._drawShapeState.drawing)return"";const{kind:e,points:t,currentPoint:i}=this._drawShapeState,o=e==="polyline"?"Click to add point · Enter/dbl-click to finish · Esc to cancel":"Drag, or click twice, to draw · Esc to cancel",r=this._renderModeHintLabel(o),a=this._getViewBoxToPixelConverter();if(!a)return"";if(e==="polyline"){if(t.length===0)return"";const w=t.map(C=>a(C[0],C[1])),y=w.map((C,E)=>`${E===0?"M":"L"} ${C[0]} ${C[1]}`).join(" "),x=w[w.length-1],$=i?(()=>{const[C,E]=a(i[0],i[1]);return`M ${x[0]} ${x[1]} L ${C} ${E}`})():"",k=w.map(C=>`<circle cx="${C[0]}" cy="${C[1]}" r="4" fill="#00FFFF" />`).join(""),M=$?`<path d="${$}" fill="none" stroke="#00FFFF" stroke-width="2" stroke-dasharray="5,5" />`:"",P=`<path d="${y}" fill="none" stroke="#00FFFF" stroke-width="2" />${k}${M}`;return f`
                <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                    <svg style="width: 100%; height: 100%; position: absolute;">
                        ${Ce(P)}
                    </svg>
                    ${r}
                </div>
            `}if(!i)return f`
                <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                    ${r}
                </div>
            `;const[s,l]=a(t[0][0],t[0][1]),[d,c]=a(i[0],i[1]),u=Math.min(s,d),p=Math.min(l,c),m=Math.abs(d-s),_=Math.abs(c-l),v=e==="circle"?`<ellipse
                    cx="${u+m/2}px" cy="${p+_/2}px"
                    rx="${m/2}px" ry="${_/2}px"
                    fill="rgba(0, 255, 255, 0.2)" stroke="#00FFFF" stroke-width="2" stroke-dasharray="5,5" />`:`<rect
                    x="${u}px" y="${p}px" width="${m}px" height="${_}px"
                    fill="rgba(0, 255, 255, 0.2)" stroke="#00FFFF" stroke-width="2" stroke-dasharray="5,5" />`;return f`
            <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                <svg style="width: 100%; height: 100%; position: absolute;">
                    ${Ce(v)}
                </svg>
                ${r}
            </div>
        `}_getDebugSettings(){const e={...this._debugSettings,grid:this._showGrid,gridSpacing:this._gridSpacing,grid_spacing:this._gridSpacing,snap_to_grid:this._snapToGrid,routing_channels:true,highlighted_anchor:this._highlightedAnchor};return this._activeTab===K.CONTROLS&&(e.bounding_boxes=true),e}_updateDebugSetting(e,t){this._debugSettings={...this._debugSettings,[e]:t},this._schedulePreviewUpdate(),this.requestUpdate()}_renderControlsTab(){const e=this._getControlOverlays(),t=e.length;return f`
            <div style="padding: 8px;">
                <!-- Control Actions & Visualization Helpers -->
                <div style="display: flex; gap: 8px; margin-bottom: 16px; align-items: center;">
                    <ha-button @click=${this._openControlForm}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Control
                    </ha-button>
                    <ha-button @click=${async i=>{i.stopPropagation(),await this._setMode("place_control")}}
                               ?disabled=${this._activeMode===T.PLACE_CONTROL}>
                        <ha-icon icon="mdi:cursor-default-click" slot="start"></ha-icon>
                        Place on Canvas
                    </ha-button>

                    <!-- Right-aligned visualization helpers -->
                    <div style="flex: 1;"></div>
                    <ha-icon-button
                        class="${this._showBoundingBoxes?"active":""}"
                        @click=${()=>{this._showBoundingBoxes=!this._showBoundingBoxes,this.requestUpdate()}}
                        .label=${"Bounding Boxes"}>
                        <ha-icon icon="mdi:border-outside"></ha-icon>
                    </ha-icon-button>
                    <ha-icon-button
                        class="${this._showAttachmentPoints?"active":""}"
                        @click=${()=>{this._showAttachmentPoints=!this._showAttachmentPoints,this.requestUpdate()}}
                        .label=${"Attachment Points"}>
                        <ha-icon icon="mdi:target-variant"></ha-icon>
                    </ha-icon-button>
                </div>

                ${this._renderStyleClipboardBar("label")}
                <!-- Controls Management -->
                <lcards-form-section
                    header="Control Overlays"
                    description="Home Assistant cards positioned on the MSD canvas"
                    icon="mdi:card-multiple"
                    ?expanded=${true}>

                    ${t===0?f`
                        <lcards-message type="info">
                            <strong>No control overlays defined yet.</strong>
                            <p style="margin: 8px 0; font-size: var(--ha-font-size-m);">
                                Control overlays are Home Assistant cards positioned on your MSD canvas.
                                Click "Add Control" to place your first control.
                            </p>
                        </lcards-message>
                    `:f`
                        <div class="control-list">
                            ${e.map(i=>this._renderControlItem(i))}
                        </div>
                    `}
                </lcards-form-section>

                ${this._renderControlHelp()}
            </div>
        `}_getControlOverlays(){return(this._workingConfig.msd?.overlays||[]).filter(t=>t.type==="control")}_resolveEditorControlPosition(e,t,i=new Set){const o=e.position??e.anchor;if(Array.isArray(o))return o;if(typeof o!="string")return null;if(t&&t[o])return t[o];if(i.has(e.id))return null;i.add(e.id);const r=this._getControlOverlays().find(_=>_.id===o);if(!r)return null;const a=this._resolveEditorControlPosition(r,t,i);if(!a)return null;const[s,l]=r.size||[100,100],d={"top-left":[0,0],top:[-s/2,0],"top-right":[-s,0],left:[0,-l/2],center:[-s/2,-l/2],right:[-s,-l/2],"bottom-left":[0,-l],bottom:[-s/2,-l],"bottom-right":[-s,-l]},c=d[r.attachment||"center"]||d["top-left"],u=a[0]+c[0],p=a[1]+c[1],m={center:[u+s/2,p+l/2],top:[u+s/2,p],bottom:[u+s/2,p+l],left:[u,p+l/2],right:[u+s,p+l/2],"top-left":[u,p],"top-right":[u+s,p],"bottom-left":[u,p+l],"bottom-right":[u+s,p+l]};return m[e.position_side||"center"]||m.center}_getRoutingModeInfo(e){const t={auto:{title:"Auto (Recommended)",icon:"mdi:auto-fix",description:"Always uses full pathfinding: automatically avoids obstacles, bundles with nearby parallel lines into shared trunks, and avoids crossing other lines, whether or not obstacles or channels are present. Best for most use cases. See Bundling and Crossing Avoidance below for how those two behaviors work.",diagram:f`
                    <svg viewBox="0 0 200 80" style="width: 100%; height: auto;">
                        <!-- Source -->
                        <rect x="10" y="25" width="30" height="30" fill="var(--lcars-blue)" rx="4"/>
                        <!-- Obstacle -->
                        <rect x="85" y="20" width="30" height="40" fill="var(--lcars-gray)" rx="4"/>
                        <!-- Target -->
                        <rect x="160" y="25" width="30" height="30" fill="var(--lcars-green)" rx="4"/>
                        <!-- Path around obstacle -->
                        <path d="M 40 40 L 75 40 L 75 15 L 125 15 L 125 40 L 160 40"
                              stroke="var(--lcars-orange)" stroke-width="3" fill="none"/>
                        <!-- Auto badge -->
                        <text x="100" y="75" text-anchor="middle" font-size="10" fill="var(--secondary-text-color)">Avoids obstacles automatically</text>
                    </svg>
                `},bundling:{title:"Bundling (Trunk-and-Branch)",icon:"mdi:transit-connection-variant",description:"Lines that run close and parallel automatically bundle into a shared trunk: the first line keeps its path as the centerline, and later lines ride evenly-spaced lanes beside it, branching apart where their destinations diverge. This happens spontaneously between any two auto-routed lines running near each other; no configuration or shared channel needed. Tunables: Trace Bundling & Crossings section.",diagram:f`
                    <svg viewBox="0 0 200 80" style="width: 100%; height: auto;">
                        <!-- Source A -->
                        <rect x="10" y="8" width="28" height="20" fill="var(--lcars-blue)" rx="4"/>
                        <!-- Source B -->
                        <rect x="10" y="52" width="28" height="20" fill="var(--lcars-blue)" rx="4"/>
                        <!-- Target A -->
                        <rect x="162" y="8" width="28" height="20" fill="var(--lcars-green)" rx="4"/>
                        <!-- Target B -->
                        <rect x="162" y="52" width="28" height="20" fill="var(--lcars-green)" rx="4"/>
                        <!-- Line A: converges into shared trunk, then diverges -->
                        <path d="M 38 18 L 70 18 L 70 37 L 130 37 L 130 18 L 162 18"
                              stroke="var(--lcars-orange)" stroke-width="3" fill="none"/>
                        <!-- Line B: converges into shared trunk (adjacent lane), then diverges -->
                        <path d="M 38 62 L 70 62 L 70 43 L 130 43 L 130 62 L 162 62"
                              stroke="var(--lcars-blue)" stroke-width="3" fill="none"/>
                        <text x="100" y="75" text-anchor="middle" font-size="10" fill="var(--secondary-text-color)">Parallel lines bundle, then branch apart</text>
                    </svg>
                `},crossing:{title:"Crossing Avoidance",icon:"mdi:vector-intersection",description:"A line's path is discouraged from cutting across another line's already-drawn segment: a soft deterrent, not a hard block. If the only alternative is a long detour, the line crosses cleanly rather than pay for an expensive detour. Tunables: Trace Bundling & Crossings section (Crossing Penalty).",diagram:f`
                    <svg viewBox="0 0 200 80" style="width: 100%; height: auto;">
                        <!-- Source -->
                        <rect x="10" y="8" width="28" height="20" fill="var(--lcars-blue)" rx="4"/>
                        <!-- Target -->
                        <rect x="162" y="52" width="28" height="20" fill="var(--lcars-green)" rx="4"/>
                        <!-- Another line's already-drawn segment -->
                        <path d="M 60 40 L 140 40" stroke="var(--lcars-red)" stroke-width="3" fill="none"/>
                        <text x="100" y="32" text-anchor="middle" font-size="9" fill="var(--lcars-red)">another line</text>
                        <!-- This line detours sideways rather than cross it -->
                        <path d="M 38 18 L 45 18 L 45 62 L 162 62"
                              stroke="var(--lcars-orange)" stroke-width="3" fill="none"/>
                        <text x="100" y="75" text-anchor="middle" font-size="10" fill="var(--secondary-text-color)">Detours around rather than crossing</text>
                    </svg>
                `},direct:{title:"Direct (Straight Line)",icon:"mdi:minus",description:"Simple straight line from source to target. No routing or obstacle avoidance. Best when you want a direct connection regardless of obstacles.",diagram:f`
                    <svg viewBox="0 0 200 80" style="width: 100%; height: auto;">
                        <!-- Source -->
                        <rect x="10" y="25" width="30" height="30" fill="var(--lcars-blue)" rx="4"/>
                        <!-- Target -->
                        <rect x="160" y="25" width="30" height="30" fill="var(--lcars-green)" rx="4"/>
                        <!-- Direct path -->
                        <path d="M 40 40 L 160 40"
                              stroke="var(--lcars-orange)" stroke-width="3" fill="none"/>
                    </svg>
                `},angled:{title:"Angled (Leader Line)",icon:"mdi:vector-polyline",description:"A short straight stub out of the anchor side (and into the attach side when set), then one straight run at any angle between them, like a callout leader line. No pathfinding: obstacles and other lines are ignored. Stub length: stub_length.",diagram:f`
                    <svg viewBox="0 0 200 80" style="width: 100%; height: auto;">
                        <!-- Source -->
                        <rect x="10" y="45" width="30" height="30" fill="var(--lcars-blue)" rx="4"/>
                        <!-- Target -->
                        <rect x="160" y="5" width="30" height="30" fill="var(--lcars-green)" rx="4"/>
                        <!-- Stub, angled run, stub -->
                        <path d="M 40 60 L 60 60 L 140 20 L 160 20"
                              stroke="var(--lcars-orange)" stroke-width="3" fill="none"/>
                    </svg>
                `},manual:{title:"Manual (Custom Waypoints)",icon:"mdi:map-marker-path",description:"Draw your own custom path by placing waypoints. Gives you complete control over the line shape. Best when you need precise, artistic routing that auto mode cannot achieve.",diagram:f`
                    <svg viewBox="0 0 200 80" style="width: 100%; height: auto;">
                        <!-- Source -->
                        <rect x="10" y="40" width="30" height="30" fill="var(--lcars-blue)" rx="4"/>
                        <!-- Waypoints -->
                        <circle cx="80" cy="20" r="4" fill="var(--lcars-orange)"/>
                        <circle cx="120" cy="60" r="4" fill="var(--lcars-orange)"/>
                        <!-- Target -->
                        <rect x="160" y="40" width="30" height="30" fill="var(--lcars-green)" rx="4"/>
                        <!-- Manual path through waypoints -->
                        <path d="M 40 55 L 80 20 L 120 60 L 160 55"
                              stroke="var(--lcars-orange)" stroke-width="3" fill="none"/>
                    </svg>
                `}};return t[e]||t.auto}_renderChannelRoutingOptions(){const e=this._workingConfig.msd?.channels||{},t=Object.keys(e);return this._lineFormData.route_channels||(this._lineFormData.route_channels=[]),t.length===0?f`
                <lcards-form-section
                    header="Channel Routing"
                    description="Route through specific channels (none defined)"
                    icon="mdi:vector-polyline"
                    ?expanded=${false}>

                    <div style="padding: 12px; background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: 4px; font-size: var(--ha-font-size-m); color: var(--secondary-text-color);">
                        <ha-icon icon="mdi:information" style="vertical-align: middle; --mdc-icon-size: 18px;"></ha-icon>
                        No routing channels defined. Create channels in the Channels tab to enable channel-based routing.
                    </div>
                </lcards-form-section>
            `:f`
            <lcards-form-section
                header="Channel Routing"
                description="Route through specific channels for bundling/organizing lines"
                icon="mdi:vector-polyline"
                ?expanded=${false}>

                <ha-selector
                    .hass=${this.hass}
                    .selector=${{select:{options:t,multiple:true,mode:"list"}}}
                    .value=${this._lineFormData.route_channels||[]}
                    .label=${"Select Channels"}
                    helper="Lines will route through selected channels based on channel behavior (prefer/avoid/force)"
                    @value-changed=${i=>{this._lineFormData.route_channels=i.detail.value||[],this.requestUpdate()}}>
                </ha-selector>

                ${this._lineFormData.route_channels&&this._lineFormData.route_channels.length>0?f`
                    <div style="margin-top: 12px; padding: 8px; background: var(--secondary-background-color); border-radius: 4px; font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">
                        <ha-icon icon="mdi:information-outline" style="vertical-align: middle; --mdc-icon-size: 16px;"></ha-icon>
                        Channel behavior (mode: prefer/avoid/force) and line spacing are configured on the channel, not per-line.
                    </div>
                `:""}
            </lcards-form-section>
        `}_toggleOverlayLocked(e){const t=[...this._workingConfig.msd?.overlays||[]],i=t.findIndex(r=>r.id===e.id);if(i===-1)return;const o={...t[i]};o.locked?delete o.locked:o.locked=true,t[i]=o,this._setNestedValue("msd.overlays",t)}_renderControlItem(e){const t=e.id||"unnamed",i=e.card?.type||"unknown",o=e.position||e.anchor||"not set",r=Array.isArray(o)?`[${o[0]}, ${o[1]}]`:o;e.card&&e.card.type;const a=e.locked===true;return f`
            <div class="list-item-card ${a?"locked":""}">
                <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <ha-icon icon="mdi:card-outline" style="--mdc-icon-size: 32px; color: var(--primary-color); flex-shrink: 0;"></ha-icon>
                    <div style="flex: 1; min-width: 140px;">
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                            ${t}
                            ${a?f`<ha-icon icon="mdi:lock" style="--mdc-icon-size: 16px; color: var(--secondary-text-color);" title="Locked"></ha-icon>`:""}
                        </div>
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); font-family: monospace; word-break: break-word;">
                            ${i} @ ${r}
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px; flex-shrink: 0; margin-left: auto;">
                        <ha-icon-button
                            @click=${()=>this._toggleOverlayLocked(e)}
                            .label=${a?"Unlock":"Lock"}>
                            <ha-icon icon="mdi:${a?"lock":"lock-open-variant"}"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._editControl(e)}
                            .label=${"Edit"}
                            .path=${"M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"}>
                        </ha-icon-button>
                        ${this._renderStyleClipboardButtons(e)}
                        <ha-icon-button
                            @click=${()=>this._duplicateControl(e)}
                            .label=${"Duplicate"}
                            .path=${"M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"}>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._highlightControlInPreview(e)}
                            .label=${"Highlight"}
                            .path=${"M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z"}>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._deleteControl(e)}
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                        </ha-icon-button>
                    </div>
                </div>
            </div>
        `}_renderControlHelp(){return f`
            ${ve({header:"About control overlays",body:f`
                    <ul>
                        <li>Control overlays are Home Assistant cards (buttons, entities, custom cards) placed on the MSD.</li>
                        <li>Place them by anchor or by coordinates.</li>
                        <li>Lines can connect them, for visual flow.</li>
                        <li>For example: a button card at anchor <code>warp_drive</code> showing its power state.</li>
                    </ul>
                `})}
        `}_openControlForm(){const e=this._workingConfig.msd?.overlays||[];let t=e.filter(o=>o.type==="control").length+1,i=`control_${t}`;for(;e.find(o=>o.id===i);)t++,i=`control_${t}`;this._editingControlId=i,this._controlFormId=i,this._controlFormPosition=[0,0],this._controlFormSize=[100,100],this._controlFormAttachment="center",this._controlFormPositionSide="center",this._controlFormObstacle=true,this._controlFormZIndex=null,this._controlFormLocked=false,this._controlFormTriggersUpdateMode="specific",this._controlFormTriggersUpdateEntities=[],this._controlFormTriggersUpdateExpanded=false,this._controlFormCard={type:""},this._controlFormAnimations=[],this._controlFormActiveSubtab="placement",this._showControlForm=true,this.requestUpdate()}_editControl(e){this._editingControlId=e.id,this._controlFormId=e.id,this._controlFormPosition=e.position||e.anchor||[0,0],this._controlFormSize=e.size||[100,100],this._controlFormAttachment=e.attachment||"center",this._controlFormPositionSide=e.position_side||"center",this._controlFormObstacle=e.obstacle===true,this._controlFormZIndex=e.z_index??null,this._controlFormLocked=e.locked===true,this._controlFormTriggersUpdateMode=e.triggers_update==="all"?"all":"specific",this._controlFormTriggersUpdateEntities=Array.isArray(e.triggers_update)?e.triggers_update:[],this._controlFormTriggersUpdateExpanded=this._controlFormTriggersUpdateMode==="all"||this._controlFormTriggersUpdateEntities.length>0,this._controlFormCard=e.card||{type:""},this._controlFormAnimations=e.animations||[],this._controlFormActiveSubtab="placement",this._showControlForm=true,this.requestUpdate()}_duplicateControl(e){const t=this._workingConfig.msd?.overlays||[];let i=t.filter(a=>a.type==="control").length+1,o=`control_${i}`;for(;t.find(a=>a.id===o);)i++,o=`control_${i}`;const r={...JSON.parse(JSON.stringify(e)),id:o};this._setNestedValue("msd.overlays",[...t,r]),this._editControl(r)}_highlightControlInPreview(e){this._highlightedControl=e.id,this._debugSettings={...this._debugSettings,bounding_boxes:true,highlighted_control:e.id},this._schedulePreviewUpdate(),this.requestUpdate(),setTimeout(()=>{this._highlightedControl=null;const{highlighted_control:t,...i}=this._debugSettings;this._debugSettings=i,this._schedulePreviewUpdate(),this.requestUpdate()},2500)}async _deleteControl(e){if(!await this._showConfirmDialog("Delete Control",`Delete control "${e.id}"? This will remove the overlay and its configuration.`))return;const i=[...this._workingConfig.msd?.overlays||[]],o=i.findIndex(r=>r.id===e.id);o>-1&&(i.splice(o,1),this._setNestedValue("msd.overlays",i))}_saveControl(){const e=[...this._workingConfig.msd?.overlays||[]],t=this._editingControlId?e.findIndex(s=>s.id===this._editingControlId):-1,i=t>=0?e[t]:null,o=this._controlFormTriggersUpdateMode==="all"?"all":this._controlFormTriggersUpdateEntities?.length?[...this._controlFormTriggersUpdateEntities]:void 0,r={...i||{},type:"control",id:this._controlFormId,position:this._controlFormPosition,size:this._controlFormSize,attachment:this._controlFormAttachment,obstacle:this._controlFormObstacle||void 0,z_index:this._controlFormZIndex??void 0,locked:this._controlFormLocked||void 0,triggers_update:o,card:this._controlFormCard,animations:this._controlFormAnimations?.length?this._controlFormAnimations:void 0};typeof this._controlFormPosition=="string"&&e.some(s=>s.type==="control"&&s.id===this._controlFormPosition)&&this._controlFormPositionSide&&this._controlFormPositionSide!=="center"?r.position_side=this._controlFormPositionSide:delete r.position_side,t>=0?e[t]=r:e.push(r),this._setNestedValue("msd.overlays",e),this._closeControlForm()}_closeControlForm(){this._showControlForm=false,this._editingControlId=null,this.requestUpdate()}_handleControlFormTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&(this._controlFormActiveSubtab=t,this.requestUpdate())}_renderControlFormDialog(){const t=!!this._editingControlId&&(this._workingConfig.msd?.overlays||[]).some(i=>i.id===this._editingControlId)?`Edit Control: ${this._controlFormId}`:"Add Control";return f`
            <ha-dialog
                class="subform-dialog"
                open
                @closed=${i=>{i.stopPropagation(),i.target===i.currentTarget&&this._closeControlForm()}}
                .headerTitle=${t}
                prevent-scrim-close>

                <!-- Split Layout: Config (Left) + Preview (Right), unified with the line-edit form's shell -->
                <div class="subform-layout">

                    <!-- LEFT COLUMN: Configuration Panel -->
                    <div class="subform-config">
                        <!-- Subtabs -->
                        <ha-tab-group @wa-tab-show=${this._handleControlFormTabChange} class="subform-tabs">
                            <ha-tab-group-tab value="placement" ?active=${this._controlFormActiveSubtab==="placement"}>Placement</ha-tab-group-tab>
                            <ha-tab-group-tab value="card" ?active=${this._controlFormActiveSubtab==="card"}>Card</ha-tab-group-tab>
                            <ha-tab-group-tab value="animation" ?active=${this._controlFormActiveSubtab==="animation"}>Animation</ha-tab-group-tab>
                        </ha-tab-group>

                        <!-- Subtab Content -->
                        <div class="subform-tab-content">
                            ${this._controlFormActiveSubtab==="placement"?this._renderControlFormPlacement():this._controlFormActiveSubtab==="card"?this._renderControlFormCard():this._renderControlFormAnimation()}
                        </div>
                    </div>

                    <!-- RIGHT COLUMN: Preview Panel (Sticky) -->
                    <div class="subform-preview sticky">
                        ${this._renderControlPreview()}
                    </div>

                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" @click=${this._closeControlForm} appearance="plain">
                        <ha-icon icon="mdi:close" slot="start"></ha-icon>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" @click=${this._saveControl}>
                        <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_getAllAvailableAnchors(){const e=this._getBaseSvgAnchors()||{},t=this._workingConfig.msd?.anchors||{},i=(this._workingConfig.msd?.overlays||[]).filter(o=>o.type==="control"&&o.id!==this._editingControlId).map(o=>o.id);return{...e,...t,...Object.fromEntries(i.map(o=>[o,null]))}}_renderControlFormPlacement(){const e=this._getAllAvailableAnchors(),t=[{value:"",label:"Use Coordinates"},...Object.keys(e).sort().map(a=>({value:a,label:a}))],i=typeof this._controlFormPosition=="string",o=i?this._controlFormPosition:"",r=i&&(this._workingConfig.msd?.overlays||[]).some(a=>a.type==="control"&&a.id===o);return f`
            <div class="subform-field-stack">
                <ha-input
                    label="Control ID"
                    .value=${this._controlFormId}
                    @input=${a=>this._controlFormId=a.target.value}
                    required
                    hint="Unique identifier for this control">
                </ha-input>

                <lcards-form-section
                    header="Position"
                    description="Set control position using anchor or coordinates"
                    icon="mdi:crosshairs-gps"
                    ?expanded=${true}>

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{mode:"dropdown",custom_value:t.length>=10,options:t}}}
                        .value=${o}
                        .label=${"Anchor (or use coordinates)"}
                        @value-changed=${a=>{a.detail.value?this._controlFormPosition=a.detail.value:this._controlFormPosition=[0,0],this.requestUpdate()}}>
                    </ha-selector>

                    ${i?"":f`
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px;">
                            <ha-input
                                type="number"
                                label="X Position"
                                .value=${String(this._controlFormPosition[0]||0)}
                                @input=${a=>{this._controlFormPosition=[this._roundToPrecision(Number(a.target.value)),this._controlFormPosition[1]],this.requestUpdate()}}>
                            </ha-input>
                            <ha-input
                                type="number"
                                label="Y Position"
                                .value=${String(this._controlFormPosition[1]||0)}
                                @input=${a=>{this._controlFormPosition=[this._controlFormPosition[0],this._roundToPrecision(Number(a.target.value))],this.requestUpdate()}}>
                            </ha-input>
                        </div>
                    `}

                    <!-- Attachment Point - defines where on control the position refers to -->
                    <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--divider-color);">
                        <lcards-position-picker
                            .value=${this._controlFormAttachment||"center"}
                            .label=${"Attachment Point"}
                            .helper=${"Which point of the control the position refers to (e.g., 'center' means coordinates specify the control's center)"}
                            @value-changed=${a=>{const s={"top-center":"top","bottom-center":"bottom","center-left":"left","center-right":"right"};this._controlFormAttachment=s[a.detail.value]||a.detail.value,this.requestUpdate()}}>
                        </lcards-position-picker>
                    </div>

                    ${r?f`
                        <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--divider-color);">
                            <lcards-position-picker
                                .value=${this._controlFormPositionSide||"center"}
                                .label=${"Target Attachment Point"}
                                .helper=${`Which point of "${o}" to attach to (instead of its center)`}
                                @value-changed=${a=>{const s={"top-center":"top","bottom-center":"bottom","center-left":"left","center-right":"right"};this._controlFormPositionSide=s[a.detail.value]||a.detail.value,this.requestUpdate()}}>
                            </lcards-position-picker>
                        </div>
                    `:""}
                </lcards-form-section>

                <lcards-form-section
                    header="Size"
                    description="Control dimensions in pixels"
                    icon="mdi:resize"
                    ?expanded=${true}>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <ha-input
                            type="number"
                            label="Width"
                            .value=${String(this._controlFormSize[0]||100)}
                            @input=${a=>{this._controlFormSize=[this._roundToPrecision(Number(a.target.value)),this._controlFormSize[1]],this.requestUpdate()}}>
                        </ha-input>
                        <ha-input
                            type="number"
                            label="Height"
                            .value=${String(this._controlFormSize[1]||100)}
                            @input=${a=>{this._controlFormSize=[this._controlFormSize[0],this._roundToPrecision(Number(a.target.value))],this.requestUpdate()}}>
                        </ha-input>
                    </div>
                </lcards-form-section>

                <lcards-form-section
                    header="Routing Behavior"
                    description="Control how lines route around this overlay"
                    icon="mdi:vector-polyline-remove"
                    ?expanded=${false}>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Treat as obstacle for line routing"}
                        .helper=${"When enabled, lines with route: auto will avoid this control overlay"}
                        .selector=${{boolean:{}}}
                        .value=${this._controlFormObstacle===true}
                        @value-changed=${a=>{this._controlFormObstacle=a.detail.value,this.requestUpdate()}}>
                    </ha-selector>
                </lcards-form-section>

                <lcards-form-section
                    header="Stacking Order"
                    description="Control paint order relative to other controls and lines"
                    icon="mdi:layers-outline"
                    secondary=${this._controlFormZIndex!=null?`Z-Index: ${this._controlFormZIndex} (custom)`:"Z-Index: 200 (default)"}
                    ?expanded=${this._controlFormZIndex!=null}>
                    <ha-input
                        type="number"
                        label="Z-Index"
                        .value=${this._controlFormZIndex!=null?String(this._controlFormZIndex):""}
                        @input=${a=>{const s=a.target.value;this._controlFormZIndex=s===""?null:Number(s),this.requestUpdate()}}
                        hint="Higher values paint on top. Leave blank to use the default (200, so controls paint over lines).">
                    </ha-input>
                </lcards-form-section>

                <lcards-form-section
                    header="Editor Lock"
                    description="Prevent accidental drag/resize on the MSD Studio canvas"
                    icon="mdi:lock-outline"
                    secondary=${this._controlFormLocked?"Locked":"Unlocked"}
                    ?expanded=${this._controlFormLocked}>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Lock this overlay"}
                        .helper=${"When enabled, this overlay can't be dragged or resized on the canvas. A large overlay that mostly covers other overlays (e.g. an elbow spanning a big area) can otherwise block clicks meant for whatever is visually underneath it. Edit it via this form or the list panel's Lock icon instead."}
                        .selector=${{boolean:{}}}
                        .value=${this._controlFormLocked===true}
                        @value-changed=${a=>{this._controlFormLocked=a.detail.value,this.requestUpdate()}}>
                    </ha-selector>
                </lcards-form-section>

                <lcards-form-section
                    header="Update Behavior (Advanced)"
                    description="Fine-tune which entity changes cause this control to refresh"
                    icon="mdi:refresh-circle"
                    secondary=${this._controlFormTriggersUpdateMode==="all"?"Always update":this._controlFormTriggersUpdateEntities?.length?`${this._controlFormTriggersUpdateEntities.length} extra ${this._controlFormTriggersUpdateEntities.length===1?"entity":"entities"}`:"Default (auto-detected)"}
                    ?expanded=${this._controlFormTriggersUpdateExpanded}
                    @expanded-changed=${a=>{this._controlFormTriggersUpdateExpanded=a.detail.expanded}}>

                    <lcards-message type="info">
                        Most entities are detected automatically. List them here only when the card finds entities
                        at runtime (computed keys, wildcards, device classes).
                    </lcards-message>

                    <ha-radio-group
                        style="margin-top: 12px; display: block;"
                        .value=${this._controlFormTriggersUpdateMode}
                        @change=${a=>{this._controlFormTriggersUpdateMode=a.target.value,this._controlFormTriggersUpdateExpanded=true,this.requestUpdate()}}>
                        <ha-radio-option value="specific">Specific entities</ha-radio-option>
                        <ha-radio-option value="all">Always update (any entity change)</ha-radio-option>
                    </ha-radio-group>

                    ${this._controlFormTriggersUpdateMode==="specific"?f`
                        <ha-selector
                            style="margin-top: 12px; display: block;"
                            .hass=${this.hass}
                            .selector=${{entity:{multiple:true}}}
                            .value=${this._controlFormTriggersUpdateEntities}
                            .label=${"Extra Entities"}
                            .helper=${"Entities this control depends on beyond what's auto-detected"}
                            @value-changed=${a=>{this._controlFormTriggersUpdateEntities=a.detail.value||[],this._controlFormTriggersUpdateExpanded=true,this.requestUpdate()}}>
                        </ha-selector>
                    `:f`
                        <lcards-message type="warning" style="margin-top: 12px;">
                            This control refreshes on every state change. Use it only when the card's entities can't be
                            listed; prefer "Specific entities".
                        </lcards-message>
                    `}
                </lcards-form-section>
            </div>
        `}_renderControlFormAnimation(){const e=this._editingControlId||this._controlFormId;return f`
            <div class="subform-field-stack">
                <lcards-form-section
                    header="Control Animations"
                    description="Configure animations for this control's positioned wrapper (opacity/transform/glow-style effects), not the embedded card's own internals"
                    icon="mdi:animation"
                    ?expanded=${true}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${this._controlFormAnimations||[]}
                        .cardElement=${this._getLivePreviewCardElement()}
                        .searchRootSelector=${e?`[data-overlay-id="${e}"]`:""}
                        @animations-changed=${t=>{this._controlFormAnimations=t.detail.value,this.requestUpdate()}}
                        @refresh-targets=${()=>this.requestUpdate()}
                    ></lcards-animation-editor>
                </lcards-form-section>
            </div>
        `}_renderControlFormCard(){return this._debugHAComponents(),this._renderControlFormCardLegacy()}_renderControlFormCardLegacy(){const e=this._controlFormCard?.type||"",t=this._getLovelace(),i=this._getAvailableCardTypes();return g.trace("[MSDStudio] Rendering Tier 2 Card tab (dropdown mode), cardType:",e),f`
            <div class="subform-field-stack">
                ${e?f`
                    <!-- Selected Card Info + Change Button -->
                    <div class="selected-card-info" style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: var(--primary-background-color, #03a9f4); color: white; border-radius: var(--ha-card-border-radius, 12px); margin-bottom: 16px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <ha-icon icon="${this._getCardIcon(e)}" style="--mdc-icon-size: 28px; color: white;"></ha-icon>
                            <div>
                                <div style="font-weight: var(--ha-font-weight-medium); font-size: var(--ha-font-size-l);">${this._getCardTypeName(e)}</div>
                                <div style="font-size: var(--ha-font-size-s); opacity: 0.9;">Selected card type</div>
                            </div>
                        </div>
                        <ha-button
                            @click=${()=>{this._previousCardConfig={...this._controlFormCard},this._controlFormCard={type:""},this.requestUpdate()}}>
                            <ha-icon icon="mdi:swap-horizontal" slot="start"></ha-icon>
                            Change
                        </ha-button>
                    </div>

                    <!-- HA Native Card Configuration Editor (same as Tier 1) -->
                    <lcards-form-section
                        header="Card Configuration"
                        description="Configure the card using graphical editor or view YAML"
                        icon="mdi:cog"
                        ?expanded=${true}>

                        <div class="card-editor-container" style="padding: 16px;">
                            ${this._cardConfigMode==="yaml"?f`
                                <!-- YAML Editor with Show Code toggle -->
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                                    <div style="font-weight: var(--ha-font-weight-medium);">YAML Configuration</div>
                                    <ha-button
                                        @click=${()=>{this._cardConfigMode="graphical",this.requestUpdate()}}>
                                        <ha-icon icon="mdi:form-select" slot="start"></ha-icon>
                                        Switch to Editor
                                    </ha-button>
                                </div>
                                <ha-yaml-editor
                                    .hass=${this.hass}
                                    .defaultValue=${this._controlFormCard}
                                    @value-changed=${o=>{o.detail.isValid&&(this._controlFormCard=o.detail.value,this.requestUpdate())}}>
                                </ha-yaml-editor>
                            `:t&&customElements.get("hui-card-element-editor")?f`
                                <!-- Graphical Editor (Modal) -->
                                <ha-button
                                    @click=${this._openCardEditorModal}
                                    style="width: 100%; margin-bottom: 12px;">
                                    <ha-icon icon="mdi:pencil" slot="start"></ha-icon>
                                    Open Card Editor
                                </ha-button>

                                <!-- Show Code toggle button (like HA dialogs) -->
                                <ha-button
                                    @click=${()=>{this._cardConfigMode="yaml",this.requestUpdate()}}
                                    style="width: 100%;">
                                    <ha-icon icon="mdi:code-braces" slot="start"></ha-icon>
                                    Show Code
                                </ha-button>
                            `:f`
                                <!-- Fallback: Basic UI Editor -->
                                <lcards-message type="warning">
                                    Graphical editor unavailable. Using YAML mode.
                                </lcards-message>
                                <ha-yaml-editor
                                    .hass=${this.hass}
                                    .defaultValue=${this._controlFormCard}
                                    @value-changed=${o=>{o.detail.isValid&&(this._controlFormCard=o.detail.value,this.requestUpdate())}}>
                                </ha-yaml-editor>
                            `}
                        </div>
                    </lcards-form-section>
                `:f`
                    <!-- Card Picker Button (opens in editor context) -->
                    <div style="padding: 16px; background: var(--card-background-color); border-radius: 8px; text-align: center;">
                        <div style="margin-bottom: 12px; font-weight: var(--ha-font-weight-medium);">Quick Add Card</div>
                        <ha-button
                            @click=${async()=>{try{const o=await this._requestCardFromPicker("control");o&&(this._controlFormCard=o,this._previousCardConfig=null,g.debug("[MSDStudio] Card selected:",o),this.requestUpdate())}catch(o){g.error("[MSDStudio] Card picker failed:",o)}}}>
                            <ha-icon icon="mdi:card-plus" slot="start"></ha-icon>
                            Open Card Picker
                        </ha-button>
                        <div style="margin-top: 8px; font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">
                            Opens card picker in a separate dialog
                        </div>
                    </div>

                    <div style="text-align: center; color: var(--secondary-text-color); font-size: var(--ha-font-size-s); margin: -8px 0;">
                        - OR -
                    </div>

                    <!-- Enhanced Dropdown Card Selector -->
                    <lcards-form-section
                        header="Select Card Type"
                        description="Choose a card to display in this control overlay"
                        icon="mdi:card-search"
                        ?expanded=${true}>
                        <div style="padding: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",custom_value:i.length>=10,options:i.map(o=>({value:o.type,label:o.name,icon:o.icon}))}}}
                                .value=${e}
                                .label=${"Card Type"}
                                @keydown=${o=>{o.key==="Escape"&&o.stopPropagation()}}
                                @value-changed=${o=>{const r=o.detail.value;r&&this._selectCardType(r)}}>
                            </ha-selector>

                            <!-- Cancel button if we had a previous card -->
                            ${this._previousCardConfig?f`
                                <div style="margin-top: 12px;">
                                    <ha-button
                                        @click=${this._cancelCardTypeChange}
                                        style="width: 100%;">
                                        <ha-icon icon="mdi:undo" slot="start"></ha-icon>
                                        Cancel - Keep Current Card
                                    </ha-button>
                                </div>
                            `:""}
                        </div>
                    </lcards-form-section>
                `}
            </div>
        `}async _createPreviewCardInTab(e,t){const i=this.shadowRoot?.getElementById(e);if(!i){g.trace("[MSDStudio] Preview container not found:",e);return}i.innerHTML="";try{const o=t.type,r=Ai(o);if(!r)throw new Error(`No card type given (${o})`);g.trace("[MSDStudio] Creating preview card in tab:",{cardType:o,normalizedType:r});let a=null;if(customElements.get(r))a=document.createElement(r),g.trace("[MSDStudio] Preview card created via createElement:",r);else if(i.innerHTML='<div style="padding: 20px; text-align: center; color: var(--secondary-text-color);">Loading card...</div>',await new Promise(s=>setTimeout(s,500)),customElements.get(r))a=document.createElement(r);else throw new Error(`Card type "${o}" not registered`);if(!a)throw new Error(`Failed to create card element for type: ${o}`);if(this.hass&&(a.hass=this.hass),typeof a.setConfig=="function")a.setConfig(t),g.trace("[MSDStudio] Preview card config set successfully");else{g.warn("[MSDStudio] Preview card has no setConfig method:",r),i.innerHTML='<div style="padding: 20px; text-align: center; color: var(--warning-color);">Card does not support configuration</div>';return}a.style.width="100%",a.style.display="block",i.innerHTML="",i.appendChild(a),g.trace("[MSDStudio] Preview card mounted successfully in tab")}catch(o){g.error("[MSDStudio] Failed to create preview card in tab:",o),i.innerHTML=`<div style="padding: 20px; text-align: center; color: var(--error-color);">
                <ha-icon icon="mdi:alert-circle" style="--mdc-icon-size: 32px; display: block; margin: 0 auto 8px;"></ha-icon>
                <strong>Preview Error</strong><br/>
                <span style="font-size: var(--ha-font-size-s);">${Ut(o?.message)}</span>
            </div>`}}_getAvailableCardTypes(){const e=[],t=[{type:"entities",name:"Entities",icon:"mdi:format-list-bulleted"},{type:"button",name:"Button",icon:"mdi:gesture-tap-button"},{type:"entity",name:"Entity",icon:"mdi:card-bulleted"},{type:"glance",name:"Glance",icon:"mdi:view-dashboard"},{type:"light",name:"Light",icon:"mdi:lightbulb"},{type:"thermostat",name:"Thermostat",icon:"mdi:thermostat"},{type:"sensor",name:"Sensor",icon:"mdi:eye"},{type:"gauge",name:"Gauge",icon:"mdi:gauge"},{type:"markdown",name:"Markdown",icon:"mdi:language-markdown"},{type:"media-control",name:"Media Control",icon:"mdi:play-circle"},{type:"weather-forecast",name:"Weather",icon:"mdi:weather-partly-cloudy"},{type:"history-graph",name:"History Graph",icon:"mdi:chart-line"},{type:"statistics-graph",name:"Statistics Graph",icon:"mdi:chart-box"},{type:"picture",name:"Picture",icon:"mdi:image"},{type:"picture-entity",name:"Picture Entity",icon:"mdi:image-frame"},{type:"picture-glance",name:"Picture Glance",icon:"mdi:view-carousel"},{type:"grid",name:"Grid",icon:"mdi:grid"},{type:"horizontal-stack",name:"Horizontal Stack",icon:"mdi:view-column"},{type:"vertical-stack",name:"Vertical Stack",icon:"mdi:view-sequential"},{type:"conditional",name:"Conditional",icon:"mdi:eye-check"},{type:"iframe",name:"iFrame",icon:"mdi:application-brackets"},{type:"map",name:"Map",icon:"mdi:map"},{type:"logbook",name:"Logbook",icon:"mdi:format-list-text"},{type:"humidifier",name:"Humidifier",icon:"mdi:air-humidifier"},{type:"alarm-panel",name:"Alarm Panel",icon:"mdi:shield-home"},{type:"area",name:"Area",icon:"mdi:texture-box"},{type:"tile",name:"Tile",icon:"mdi:view-dashboard-variant"},{type:"manual",name:"Manual (YAML)",icon:"mdi:code-braces"}];return e.push(...t),window.customCards&&window.customCards.filter(i=>!i.type?.startsWith("custom:lcards-")).forEach(i=>{e.push({type:i.type,name:i.name||i.type,icon:"mdi:puzzle"})}),e}_selectCardType(e){if(g.debug("[MSDStudio] Card type selected:",e),e==="manual"){this._controlFormCard={type:""},this._cardConfigMode="yaml",this.requestUpdate();return}const t=this._normalizeCardTypeForConfig(e),i=this._getCardStubConfig(t);this._controlFormCard=i,this._previousCardConfig=null,this.requestUpdate()}_cancelCardTypeChange(){this._previousCardConfig&&(g.debug("[MSDStudio] Restoring previous card config:",this._previousCardConfig),this._controlFormCard={...this._previousCardConfig},this._previousCardConfig=null,this.requestUpdate())}_normalizeCardTypeForConfig(e){return e==="manual"||e.startsWith("custom:")?e:e.includes("-")&&!an(e)?`custom:${e}`:e}_getCardStubConfig(e){try{const t=e.startsWith("custom:")?e.substring(7):`hui-${e}-card`,i=window.customElements?.get(t);if(i&&typeof i.getStubConfig=="function")return i.getStubConfig()}catch{}return{type:e}}_handleCardPicked(e){if(e.stopPropagation(),g.debug("[MSDStudio] Card picked from hui-card-picker:",e.detail),!e.detail?.config?.type){g.warn("[MSDStudio] Invalid card picked:",e.detail);return}const t=e.detail.config,i=this._getEnhancedStubConfig(t);this._controlFormCard=i,this._previousCardConfig=null,g.debug("[MSDStudio] Card set to:",this._controlFormCard),this.requestUpdate()}async _requestCardFromPicker(e="control"){return new Promise((t,i)=>{const o=++this._cardPickerRequestId;this._pendingCardPickerRequests.set(o,{resolve:t,reject:i,context:e}),g.debug("[MSDStudio] Requesting card picker:",{requestId:o,context:e});const r=new CustomEvent("open-card-picker",{bubbles:true,composed:true,detail:{requestId:o,context:e}});this.dispatchEvent(r),setTimeout(()=>{this._pendingCardPickerRequests.has(o)&&(this._pendingCardPickerRequests.delete(o),i(new Error("Card picker request timed out")))},6e4)})}_handleCardPickerResult(e){const{requestId:t,context:i,config:o}=e.detail;g.debug("[MSDStudio] Card picker result received:",{requestId:t,context:i,type:o?.type});const r=this._pendingCardPickerRequests.get(t);if(r){this._pendingCardPickerRequests.delete(t);const a=this._getEnhancedStubConfig(o);r.resolve(a)}else g.warn("[MSDStudio] Received result for unknown requestId:",t)}_getEnhancedStubConfig(e){try{const t=e.type,i=t.startsWith("custom:")?t.substring(7):`hui-${t}-card`,o=customElements.get(i);if(o&&typeof o.getStubConfig=="function"){const r=o.getStubConfig();return g.debug("[MSDStudio] Using card stub config from:",i,r),{...r,...e}}}catch(t){g.warn("[MSDStudio] Failed to get stub config:",t)}return e}_resetCardPicker(){this._controlFormCard={type:""},this.requestUpdate()}_getCardTypeName(e){return e?e.replace(/^custom:/,""):"Unknown"}_getCardIcon(e){if(!e)return"mdi:card-outline";const t={button:"mdi:gesture-tap-button",entities:"mdi:format-list-bulleted",entity:"mdi:card-bulleted",glance:"mdi:view-dashboard",light:"mdi:lightbulb",thermostat:"mdi:thermostat","media-control":"mdi:play-circle","weather-forecast":"mdi:weather-partly-cloudy",sensor:"mdi:eye",gauge:"mdi:gauge","history-graph":"mdi:chart-line",markdown:"mdi:language-markdown",picture:"mdi:image","picture-entity":"mdi:image-frame","picture-glance":"mdi:view-carousel",conditional:"mdi:eye-check",map:"mdi:map","custom:lcards-button":"mdi:gesture-tap-button","custom:lcards-gauge":"mdi:gauge","custom:lcards-slider":"mdi:tune","custom:lcards-label":"mdi:label","custom:lcards-chart":"mdi:chart-line"},i=e.replace(/^custom:/,"");return t[e]||t[i]||"mdi:puzzle"}_getRealLovelace(){try{let e=document.querySelector("home-assistant");if(e=e&&e.shadowRoot,e=e&&e.querySelector("home-assistant-main"),e=e&&e.shadowRoot,e=e&&e.querySelector("app-drawer-layout partial-panel-resolver, ha-drawer partial-panel-resolver"),e=e&&e.shadowRoot||e,e=e&&e.querySelector("ha-panel-lovelace"),e=e&&e.shadowRoot,e=e&&e.querySelector("hui-root"),e&&e.lovelace)return e.lovelace}catch(e){g.warn("[MSDStudio] Failed to get real Lovelace:",e)}return null}_getLovelace(){if(this.hass?.connection?.lovelace)return g.debug("[MSDStudio] Got Lovelace from hass.connection"),this.hass.connection.lovelace;const e=document.querySelector("home-assistant");if(e){const i=e.shadowRoot?.querySelector("home-assistant-main")?.shadowRoot?.querySelector("ha-panel-lovelace");if(i?.lovelace)return g.debug("[MSDStudio] Got Lovelace from ha-panel-lovelace"),i.lovelace;if(e.lovelace)return g.debug("[MSDStudio] Got Lovelace from home-assistant element"),e.lovelace}if(window.lovelace)return g.warn("[MSDStudio] Using deprecated window.lovelace"),window.lovelace;const t=this._getRealLovelace();return t?(g.debug("[MSDStudio] Got Lovelace from _getRealLovelace()"),t):(g.error("[MSDStudio] Could not access Lovelace instance"),null)}_openCardEditorModal(){this._cardEditorTempConfig=JSON.parse(JSON.stringify(this._controlFormCard)),this._showCardEditorForm=true,g.debug("[MSDStudio] Opening card editor form with config:",this._cardEditorTempConfig),this.requestUpdate()}_closeCardEditorForm(){this._showCardEditorForm=false,this._cardEditorTempConfig=null,this.requestUpdate()}_saveCardEditorForm(){let e=this._cardEditorTempConfig;(!e||!e.type)&&(g.error("[MSDStudio] Invalid card config from card editor form - missing type:",e),this._controlFormCard?.type&&(e={...e,type:this._controlFormCard.type})),this._controlFormCard=JSON.parse(JSON.stringify(e)),g.debug("[MSDStudio] Card config saved:",this._controlFormCard),this._closeCardEditorForm()}_handleCardEditorConfigChanged(e){const t=e.detail?.config??e.detail?.value;t&&typeof t=="object"&&!Array.isArray(t)&&t.type?(this._cardEditorTempConfig=t,g.trace("[MSDStudio] Card editor form config updated:",t),this.requestUpdate()):g.warn("[MSDStudio] Ignoring invalid card config from editor:",t)}_renderCardEditorFormDialog(){const e=this._getLovelace();return f`
            <ha-dialog
                class="subform-dialog"
                open
                @closed=${t=>{t.stopPropagation(),t.target===t.currentTarget&&this._closeCardEditorForm()}}
                .headerTitle=${"Edit Card Configuration"}
                prevent-scrim-close>

                <div class="subform-layout">
                    <div class="subform-config">
                        <div class="subform-tab-content">
                            <hui-card-element-editor
                                .hass=${this.hass}
                                .lovelace=${e}
                                .value=${this._cardEditorTempConfig}
                                @config-changed=${this._handleCardEditorConfigChanged}
                                @value-changed=${this._handleCardEditorConfigChanged}>
                            </hui-card-element-editor>
                        </div>
                    </div>

                    <div class="subform-preview sticky">
                        <div class="subform-preview-label">Live Preview</div>
                        ${this._renderCardEditorPreview()}
                    </div>
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" @click=${this._closeCardEditorForm} appearance="plain">
                        <ha-icon icon="mdi:close" slot="start"></ha-icon>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" @click=${this._saveCardEditorForm}>
                        <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_renderCardEditorPreview(){return this._cardEditorTempConfig?.type?customElements.get("hui-card")?f`
            <div class="card-editor-preview-surface">
                <hui-card
                    .hass=${this.hass}
                    .config=${this._cardEditorTempConfig}
                    .preview=${true}>
                </hui-card>
            </div>
        `:f`<lcards-message type="warning">Live preview unavailable in this context.</lcards-message>`:f`<lcards-message type="info">Select a card type to see a preview.</lcards-message>`}_debugHAComponents(){const e=customElements.get("hui-card-picker"),t=customElements.get("hui-card-element-editor"),i=this._getLovelace();g.debug("[MSDStudio] HA Component State:",{haComponentsAvailable:this._haComponentsAvailable,HuiCardPicker:!!e,HuiCardElementEditor:!!t,lovelace:!!i,lovelaceConfig:i?.config?"present":"missing",lovelaceResources:i?.config?.resources?.length||0,hass:!!this.hass,hassStates:Object.keys(this.hass?.states||{}).length}),i||(g.error("[MSDStudio] Lovelace not accessible - tried:"),g.error("  - hass.connection.lovelace"),g.error("  - ha-panel-lovelace.lovelace"),g.error("  - home-assistant.lovelace"),g.error("  - window.lovelace"),g.error("  - _getRealLovelace()"))}_renderControlPreview(){const e=this._controlFormPosition,t=this._controlFormSize,i=this._controlFormAttachment,o=this._controlFormCard?.type||"none",r=typeof e=="string"?`Anchor: ${e}`:`Coords: [${e[0]}, ${e[1]}]`;return f`
            <div style="background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: 8px; padding: 16px;">
                <h3 style="margin: 0 0 16px 0; font-size: var(--ha-font-size-l); font-weight: var(--ha-font-weight-medium);">Control Preview</h3>

                <!-- Preview Info -->
                <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;">
                    <div style="display: flex; justify-content: space-between; font-size: var(--ha-font-size-m);">
                        <strong>Card Type:</strong>
                        <span style="color: var(--primary-color);">${o}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: var(--ha-font-size-m);">
                        <strong>Position:</strong>
                        <span>${r}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: var(--ha-font-size-m);">
                        <strong>Size:</strong>
                        <span>${t[0]}px × ${t[1]}px</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: var(--ha-font-size-m);">
                        <strong>Attachment:</strong>
                        <span>${i}</span>
                    </div>
                </div>

                <!-- Card Preview -->
                ${o!=="none"?f`
                    <div style="padding: var(--ha-space-4); background: var(--card-background-color); border-radius: var(--ha-border-radius-md); border: var(--ha-border-width-sm) solid var(--divider-color);">
                        <div style="font-size: var(--ha-font-size-s); font-weight: var(--ha-font-weight-medium); margin-bottom: var(--ha-space-3); color: var(--secondary-text-color);">Card Preview</div>
                        <div class="card-editor-preview-surface" style="display: flex; justify-content: center; align-items: center; min-height: ${t[1]+20}px;">
                            <div style="width: ${t[0]}px; height: ${t[1]}px; overflow: hidden; box-shadow: var(--ha-box-shadow-s);">
                                ${this._renderControlCardPreview()}
                            </div>
                        </div>
                    </div>
                `:f`
                    <div style="padding: 20px; text-align: center; color: var(--secondary-text-color);">
                        <ha-icon icon="mdi:card-outline" style="font-size: 48px; opacity: 0.3;"></ha-icon>
                        <div style="margin-top: 8px;">Select a card type to preview</div>
                    </div>
                `}
            </div>
        `}_renderControlCardPreview(){const e={...this._controlFormCard};if(!e.type)return f`<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--secondary-text-color); font-size: var(--ha-font-size-s);">No card type selected</div>`;const t="control-card-preview-container",i=JSON.stringify(e);return this._lastPreviewConfigKey!==i&&(this._lastPreviewConfigKey=i,requestAnimationFrame(()=>{this._createPreviewCard(t,e)})),f`
            <div id="${t}" style="width: 100%; height: 100%;"></div>
        `}async _createPreviewCard(e,t){const i=this.shadowRoot?.getElementById(e);if(!i){g.warn("[MSD Studio] Preview container not found:",e);return}i.innerHTML="";try{const o=t.type,r=Ai(o);if(!r)throw new Error(`No card type given (${o})`);g.debug("[MSD Studio] Creating preview card:",{cardType:o,normalizedType:r});let a=null;if(window.customElements&&window.customElements.get(r)){const s=window.customElements.get(r);a=new s,g.debug("[MSD Studio] Card created via customElements.get:",r)}else a=document.createElement(r),g.debug("[MSD Studio] Card created via createElement:",r),await new Promise(s=>setTimeout(s,100));if(!a)throw new Error(`Failed to create card element for type: ${o}`);if(this.hass&&(a.hass=this.hass),typeof a.setConfig=="function")a.setConfig(t),g.debug("[MSD Studio] Card config set successfully");else{g.warn("[MSD Studio] Card element has no setConfig method:",r),i.innerHTML='<div style="padding: 8px; color: var(--error-color); font-size: var(--ha-font-size-s);">Card does not support configuration</div>';return}a.style.width="100%",a.style.height="100%",a.style.display="block",i.appendChild(a),g.debug("[MSD Studio] Card preview mounted successfully")}catch(o){g.error("[MSD Studio] Failed to create card preview:",o),i.innerHTML=`<div style="padding: 8px; color: var(--error-color); font-size: var(--ha-font-size-s);">Error: ${Ut(o?.message)}</div>`}}_renderLinesTab(){const e=this._getLineOverlays(),t=e.length;return f`
            <div style="padding: 8px;">
                <!-- Line Actions & Visualization Helpers -->
                <div style="display: flex; gap: 8px; margin-bottom: 16px; align-items: center;">
                    <ha-button @click=${this._openLineForm}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Line
                    </ha-button>
                    <ha-button @click=${async i=>{i.stopPropagation(),await this._setMode("connect_line")}}
                               ?disabled=${this._activeMode===T.CONNECT_LINE}>
                        <ha-icon icon="mdi:vector-line" slot="start"></ha-icon>
                        Enter Connect Mode
                    </ha-button>
                    ${this._selectedLineIds.size>=2?f`
                        <ha-button @click=${()=>this._openBulkStyleForm("line")}>
                            <ha-icon icon="mdi:pencil-box-multiple-outline" slot="start"></ha-icon>
                            Bulk Edit Style (${this._selectedLineIds.size})
                        </ha-button>
                    `:""}

                    <!-- Right-aligned visualization helpers -->
                    <div style="flex: 1;"></div>
                    <ha-icon-button
                        class="${this._showRoutingPaths?"active":""}"
                        @click=${()=>{this._showRoutingPaths=!this._showRoutingPaths,this.requestUpdate()}}
                        .label=${"Routing Paths"}>
                        <ha-icon icon="mdi:vector-line"></ha-icon>
                    </ha-icon-button>
                    <ha-icon-button
                        class="${this._showRoutingChannels?"active":""}"
                        @click=${()=>{this._showRoutingChannels=!this._showRoutingChannels,this.requestUpdate()}}
                        .label=${"Routing Channels"}>
                        <ha-icon icon="mdi:chart-timeline-variant"></ha-icon>
                    </ha-icon-button>
                </div>

                ${this._renderStyleClipboardBar("line")}
                <!-- Lines Management -->
                <lcards-form-section
                    header="Line Overlays"
                    description="Connect controls and anchors with lines"
                    icon="mdi:vector-line"
                    ?expanded=${true}>

                    ${t===0?f`
                        <lcards-message type="info">
                            <strong>No line overlays defined yet.</strong>
                            <p style="margin: 8px 0; font-size: var(--ha-font-size-m);">
                                Line overlays connect anchors and controls on your MSD canvas.
                                Click "Add Line" to create your first connection.
                            </p>
                        </lcards-message>
                    `:f`
                        <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: var(--ha-font-size-m); color: var(--secondary-text-color); cursor: pointer;">
                            <ha-checkbox
                                .checked=${t>0&&this._selectedLineIds.size===t}
                                @change=${()=>this._toggleSelectAllLines()}>
                            </ha-checkbox>
                            Select All
                        </label>
                        <div class="line-list">
                            ${e.map(i=>this._renderLineItem(i))}
                        </div>
                    `}
                </lcards-form-section>

                ${this._renderLineHelp()}
            </div>
        `}_getLineOverlays(){return(this._workingConfig.msd?.overlays||[]).filter(t=>t.type==="line")}_toggleLineSelection(e){const t=new Set(this._selectedLineIds);t.has(e.id)?t.delete(e.id):t.add(e.id),this._selectedLineIds=t}_toggleSelectAllLines(){const e=this._getLineOverlays();e.length>0&&this._selectedLineIds.size===e.length?this._selectedLineIds=new Set:this._selectedLineIds=new Set(e.map(t=>t.id))}_renderShapesTab(){const e=this._getShapeOverlays(),t=e.length;return f`
            <div style="padding: 8px;">
                <div style="display: flex; gap: 8px; margin-bottom: 16px; align-items: center;">
                    <ha-button @click=${()=>this._openShapeForm()}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Shape
                    </ha-button>
                    <ha-button @click=${()=>this._openShieldBubblePanel()} ?disabled=${!this._hasBaseSvgContent()}>
                        <ha-icon icon="mdi:shield-outline" slot="start"></ha-icon>
                        Suggest Shield Bubble
                    </ha-button>
                    ${this._selectedShapeIds.size>=2?f`
                        <ha-button @click=${()=>this._openBulkStyleForm("shape")}>
                            <ha-icon icon="mdi:pencil-box-multiple-outline" slot="start"></ha-icon>
                            Bulk Edit Style (${this._selectedShapeIds.size})
                        </ha-button>
                    `:""}

                    <!-- Right-aligned visualization helpers -->
                    <div style="flex: 1;"></div>
                    <ha-icon-button
                        class="${this._showBoundingBoxes?"active":""}"
                        @click=${()=>{this._showBoundingBoxes=!this._showBoundingBoxes,this.requestUpdate()}}
                        .label=${"Bounding Boxes"}>
                        <ha-icon icon="mdi:border-outside"></ha-icon>
                    </ha-icon-button>
                    <ha-icon-button
                        class="${this._showAttachmentPoints?"active":""}"
                        @click=${()=>{this._showAttachmentPoints=!this._showAttachmentPoints,this.requestUpdate()}}
                        .label=${"Attachment Points"}>
                        <ha-icon icon="mdi:target-variant"></ha-icon>
                    </ha-icon-button>
                </div>

                ${this._shieldBubbleState?.active?this._renderShieldBubblePanel():""}

                <lcards-form-section
                    header="Shape Overlays"
                    description="Freeform decorative/structural geometry: polylines, rectangles, circles. Draw directly on the canvas with the toolbar buttons, or add one here."
                    icon="mdi:shape"
                    ?expanded=${true}>

                    ${t===0?f`
                        <lcards-message type="info">
                            <strong>No shape overlays defined yet.</strong>
                            <p style="margin: 8px 0; font-size: var(--ha-font-size-m);">
                                Use the Draw Polyline/Rectangle/Circle buttons on the canvas
                                toolbar, or click "Add Shape" to create one manually.
                            </p>
                        </lcards-message>
                    `:f`
                        <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: var(--ha-font-size-m); color: var(--secondary-text-color); cursor: pointer;">
                            <ha-checkbox
                                .checked=${t>0&&this._selectedShapeIds.size===t}
                                @change=${()=>this._toggleSelectAllShapes()}>
                            </ha-checkbox>
                            Select All
                        </label>
                        <div class="line-list">
                            ${e.map(i=>this._renderShapeItem(i))}
                        </div>
                    `}
                </lcards-form-section>

                ${this._renderShapeHelp()}
            </div>
        `}_renderShapeHelp(){return f`
            ${ve({header:"About shape overlays",body:f`
                    <ul>
                        <li>Shapes draw free geometry on the MSD: polylines (walls, connectors), rectangles and circles (rooms, zones).</li>
                        <li>Draw them with the Polyline, Rectangle and Circle buttons on the canvas toolbar.</li>
                        <li>Select a shape to drag its points or resize handles on the canvas.</li>
                        <li>They style like lines: dashed or gradient strokes, state-based fill, animations and rules.</li>
                        <li>Lines can attach to a shape's corners or vertices, as they do to controls.</li>
                    </ul>
                `})}
        `}_hasBaseSvgContent(){const e=this._workingConfig.msd?.base_svg?.source;return!!e&&e!=="none"}_defaultShieldBubbleState(){return{active:false,loading:false,dilateRadius:18,simplifyTolerance:4,roundness:0,mode:"single",sectionCount:4,startAngleDeg:0,rawPoints:null,rawW:0,rawH:0,rawViewBox:null,points:null,error:null}}async _openShieldBubblePanel(){this._shieldBubbleState={...this._shieldBubbleState,active:true,error:null},await this._regenerateShieldBubblePreview()}_recomputeShieldBubblePoints(){const e=this._shieldBubbleState;if(!e.rawPoints?.length)return;const t=_e.simplifyClosedPolyline(e.rawPoints,e.simplifyTolerance),i=_e.blendTowardEllipse(t,e.roundness),o=_e.mapRasterPointsToViewBox(i,e.rawViewBox,e.rawW,e.rawH);this._shieldBubbleState={...this._shieldBubbleState,points:o}}async _regenerateShieldBubblePreview(){const e=this._workingConfig.msd?.base_svg?.source;if(!(!e||e==="none")){if(this._shieldBubbleState.loading){this._shieldBubblePendingRegenerate=true;return}this._shieldBubbleState={...this._shieldBubbleState,loading:true,error:null},this.requestUpdate(),await new Promise(t=>setTimeout(t,0));try{const{getSvgContent:t,getSvgViewBox:i}=await import("./lcards-main-I94FrSAC.js").then(c=>c.f1),o=t(e);if(!o)throw new Error("Base SVG not yet loaded");const r=i(o),{points:a,W:s,H:l,viewBox:d}=await _e.analyzeShieldBubbleRaw(o,r,{dilateRadius:this._shieldBubbleState.dilateRadius});this._shieldBubbleState={...this._shieldBubbleState,rawPoints:a,rawW:s,rawH:l,rawViewBox:d,loading:false},this._recomputeShieldBubblePoints()}catch(t){g.error("[MSDStudio] Shield-bubble generation failed:",t),this._shieldBubbleState={...this._shieldBubbleState,loading:false,error:t.message,points:null,rawPoints:null}}this.requestUpdate(),this._shieldBubblePendingRegenerate&&(this._shieldBubblePendingRegenerate=false,await this._regenerateShieldBubblePreview())}}_cancelShieldBubble(){this._shieldBubbleState={...this._shieldBubbleState,active:false,points:null,error:null,rawPoints:null,rawW:0,rawH:0,rawViewBox:null}}_shieldSectionNames(e){return e===4?["shield_fore","shield_starboard","shield_aft","shield_port"]:Array.from({length:e},(t,i)=>`shield_section_${i+1}`)}_generateUniqueOverlayId(e){const t=this._workingConfig.msd?.overlays||[];if(!t.find(o=>o.id===e))return e;let i=2;for(;t.find(o=>o.id===`${e}_${i}`);)i++;return`${e}_${i}`}_acceptShieldBubble(){const e=this._shieldBubbleState;if(!e?.points?.length)return;const t=this._workingConfig.msd?.overlays||[],i=[],o={color:{default:"var(--lcars-orange)"},width:2,opacity:.9,fill:{default:"none"},fill_opacity:1},r=h(()=>({...o,color:{...o.color},fill:{...o.fill}}),"cloneStyle");if(e.mode==="single")i.push({type:"shape",kind:"polyline",id:this._generateUniqueOverlayId("shield_bubble"),points:e.points,closed:true,style:r()});else{const a=_e.splitBoundaryIntoSections(e.points,e.sectionCount,{startAngleDeg:e.startAngleDeg}),s=this._shieldSectionNames(e.sectionCount);a.forEach((l,d)=>{i.push({type:"shape",kind:"polyline",id:this._generateUniqueOverlayId(s[d]),points:l,closed:false,style:r()})})}this._setNestedValue("msd.overlays",[...t,...i]),this._shieldBubbleState=this._defaultShieldBubbleState()}_renderShieldBubblePanel(){const e=this._shieldBubbleState,t=e.mode==="sections"&&e.points?.length?_e.splitBoundaryIntoSections(e.points,e.sectionCount,{startAngleDeg:e.startAngleDeg}):null;return f`
            <lcards-form-section
                header="Suggest Shield Bubble"
                description="Generate a shield-bubble outline (or angular sections) from the base SVG's own silhouette. Adjust settings, then click Preview. Nothing is saved to config until you Accept."
                icon="mdi:shield-outline"
                ?expanded=${true}
                style="margin-bottom: 16px;">

                <div class="subform-field-stack">
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{options:[{value:"single",label:"Single shape"},{value:"sections",label:"N sections"}]}}}
                        .value=${e.mode}
                        .label=${"Mode"}
                        @value-changed=${i=>{this._shieldBubbleState={...this._shieldBubbleState,mode:i.detail.value},this.requestUpdate()}}>
                    </ha-selector>

                    ${e.mode==="sections"?f`
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{mode:"box",min:2,max:16,step:1}}}
                            .value=${e.sectionCount}
                            .label=${"Section count"}
                            @value-changed=${i=>{this._shieldBubbleState={...this._shieldBubbleState,sectionCount:Number(i.detail.value)},this.requestUpdate()}}>
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{mode:"box",min:-180,max:180,step:1}}}
                            .value=${e.startAngleDeg}
                            .label=${"Section start angle (° from bow, clockwise)"}
                            @value-changed=${i=>{this._shieldBubbleState={...this._shieldBubbleState,startAngleDeg:Number(i.detail.value)},this.requestUpdate()}}>
                        </ha-selector>
                    `:""}

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{mode:"box",min:0,max:100,step:1}}}
                        .value=${e.dilateRadius}
                        .label=${"Dilate radius (px offset from hull)"}
                        @value-changed=${i=>{this._shieldBubbleState={...this._shieldBubbleState,dilateRadius:Number(i.detail.value)},this.requestUpdate()}}>
                    </ha-selector>

                    <div class="subform-field-stack" style="gap: var(--ha-space-1);">
                        <label style="font-size: var(--ha-font-size-m); color: var(--primary-text-color);">
                            Simplify tolerance: ${e.simplifyTolerance} (higher = fewer points)
                        </label>
                        <input
                            type="range"
                            min="0" max="20" step="0.5"
                            .value=${String(e.simplifyTolerance)}
                            style="width: 100%;"
                            @input=${i=>{this._shieldBubbleState={...this._shieldBubbleState,simplifyTolerance:parseFloat(i.target.value)},this._recomputeShieldBubblePoints(),this.requestUpdate()}}>
                    </div>

                    <div class="subform-field-stack" style="gap: var(--ha-space-1);">
                        <label style="font-size: var(--ha-font-size-m); color: var(--primary-text-color);">
                            Roundness: ${Math.round(e.roundness*100)}% (blend toward best-fit ellipse)
                        </label>
                        <input
                            type="range"
                            min="0" max="1" step="0.01"
                            .value=${String(e.roundness)}
                            style="width: 100%;"
                            @input=${i=>{this._shieldBubbleState={...this._shieldBubbleState,roundness:parseFloat(i.target.value)},this._recomputeShieldBubblePoints(),this.requestUpdate()}}>
                    </div>

                    <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); font-family: monospace;">
                        ${e.points?.length||0} points
                        ${t?f`
                            <br>${this._shieldSectionNames(e.sectionCount).map((i,o)=>`${i}: ${t[o]?.length||0} pts`).join(" · ")}
                        `:""}
                    </div>

                    ${this._renderShieldBubbleGuide()}

                    ${e.error?f`<lcards-message type="error">${e.error}</lcards-message>`:""}

                    <div style="display: flex; gap: 8px; margin-top: 8px;">
                        <ha-button @click=${()=>this._regenerateShieldBubblePreview()} ?disabled=${e.loading}>
                            ${e.loading?f`
                                <ha-spinner size="small" slot="start"></ha-spinner>
                                Generating…
                            `:f`
                                <ha-icon icon="mdi:refresh" slot="start"></ha-icon>
                                Preview
                            `}
                        </ha-button>
                        <ha-button @click=${()=>this._acceptShieldBubble()} ?disabled=${!e.points?.length||e.loading}>
                            <ha-icon icon="mdi:check" slot="start"></ha-icon>
                            Accept
                        </ha-button>
                        <ha-button appearance="plain" @click=${()=>this._cancelShieldBubble()}>
                            Cancel
                        </ha-button>
                    </div>
                </div>
            </lcards-form-section>
        `}_renderRoutingCheatSheet(){return ve({header:"Quick Tips: common routing goals",icon:"mdi:lightbulb-outline",id:"msd-routing-tips",body:f`
                        <ul>
                            <li><strong>Bundle two or more lines to run together:</strong> point them at the same channel and leave "Discoverable by nearby lines" on: no need to list it in every line's <code>route_channels</code>.</li>
                            <li><strong>A channel must always be used, no matter the cost:</strong> set its mode to <code>force</code>.</li>
                            <li><strong>A channel is just a suggestion, only worth it if it's actually shorter/cleaner:</strong> set its mode to <code>prefer</code>. It's compared against the plain route and only wins on real cost.</li>
                            <li><strong>Keep lines away from a region entirely:</strong> set its mode to <code>avoid</code>.</li>
                            <li><strong>Chaining two or more channels on one line</strong> (<code>route_channels: [a, b, ...]</code>): pick any order. The router figures out which one to visit first based on geometry, not the order you checked them in.</li>
                            <li><strong>Force a straight run north/south instead of east/west (or vice versa):</strong> set the channel's Flow Direction explicitly to <code>vertical</code>/<code>horizontal</code> instead of <code>auto</code>.</li>
                            <li><strong>A bundled corridor's lead-in run is longer than it looks like it needs to be:</strong> lower that line's <code>corner_radius</code>. It drives both the lane-separation reservation before a bundled line's first turn and (in <code>forced</code> mode) the mandatory cardinal stub. <code>min_stub_length_factor</code> (Common Routing Options) only affects the small safety floor underneath that, not the <code>corner_radius</code>-driven part.</li>
                            <li><strong>Lines splitting onto their own lanes get a tight/squashed corner right where they separate:</strong> increase Lane Spacing (per-channel, or <code>trunk_line_spacing</code> card-wide) instead of raising <code>corner_radius</code>. Those specific corners are capped by lane spacing, not by <code>corner_radius</code>.</li>
                            <li><strong>A corner elsewhere in the route (a tight detour, not a lane split) looks squashed:</strong> check Corner Room Weight (Common Routing Options, on by default). It's the general-purpose mechanism for recovering a tight detour's corner toward its full configured radius.</li>
                            <li><strong>A specific line's corner must render at its exact configured size everywhere, no matter what else is nearby:</strong> set that line's <code>corner_radius_mode</code> to <code>forced</code>. This accepts the tradeoff of removing its lead-in from crossing-avoidance consideration entirely, which can force otherwise-avoidable detours or line crossings near tight geometry.</li>
                        </ul>
                        <p>
                            For the full mental model (a decision-flow diagram of how routing modes interact), see the
                            <a href="${vn}" target="_blank" rel="noopener">Line Routing</a> guide.
                        </p>
            `})}_renderShieldBubbleGuide(){return f`
            ${ve({header:"How shield bubble generation works",icon:"mdi:information-outline",body:f`
                        <p><strong>Dilate radius</strong> offsets the traced boundary outward from the ship's own silhouette by this many pixels before tracing. This is the expensive step - it only re-runs when you click Preview.</p>
                        <p><strong>Simplify tolerance</strong> reduces the point count by dropping points that don't meaningfully change the outline's shape (corner-preserving simplification) - higher values mean fewer points but a coarser silhouette. Updates live as you drag.</p>
                        <p><strong>Roundness</strong> blends the traced outline toward a smooth best-fit oval, from 0% (exact traced shape) to 100% (pure ellipse) - useful for a cleaner, more stylized shield-bubble look instead of a literal hull outline. Updates live as you drag.</p>
                        <lcards-shield-bubble-diagram></lcards-shield-bubble-diagram>
                    `})}
        `}_renderShieldBubblePreview(){const e=this._shieldBubbleState;if(!e?.active||!e.points?.length)return"";const t=this._getViewBoxToPixelConverter();if(!t)return"";const i=h((r,a)=>r.map(l=>t(l[0],l[1])).map((l,d)=>`${d===0?"M":"L"} ${l[0]} ${l[1]}`).join(" ")+(a?" Z":""),"toPath");let o;if(e.mode==="single")o=`<path d="${i(e.points,true)}" fill="rgba(255,159,10,0.15)" stroke="#FF9F0A" stroke-width="2" stroke-dasharray="6,4" />`;else{const r=_e.splitBoundaryIntoSections(e.points,e.sectionCount,{startAngleDeg:e.startAngleDeg}),a=["#FF9F0A","#0AFFEF","#FF0A8C","#8CFF0A","#0A8CFF","#FF0A0A","#FFF00A","#B00AFF"];o=r.map((s,l)=>`<path d="${i(s,false)}" fill="none" stroke="${a[l%a.length]}" stroke-width="3" stroke-dasharray="6,4" />`).join("")}return f`
            <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; z-index: 1000;">
                <svg style="width: 100%; height: 100%; position: absolute;">
                    ${Ce(o)}
                </svg>
            </div>
        `}_getShapeOverlays(){return(this._workingConfig.msd?.overlays||[]).filter(t=>t.type==="shape")}_toggleShapeSelection(e){const t=new Set(this._selectedShapeIds);t.has(e.id)?t.delete(e.id):t.add(e.id),this._selectedShapeIds=t}_toggleSelectAllShapes(){const e=this._getShapeOverlays();e.length>0&&this._selectedShapeIds.size===e.length?this._selectedShapeIds=new Set:this._selectedShapeIds=new Set(e.map(t=>t.id))}_openBulkStyleForm(e){const t=e==="shape"?[...this._selectedShapeIds]:[...this._selectedLineIds];if(t.length<2)return;const o=(this._workingConfig.msd?.overlays||[]).find(r=>r.id===t[0]);o&&(this._bulkEditKind=e,this._bulkEditTargetIds=t,e==="shape"?(this._editShape(o),this._editingShapeId=null,this._shapeFormActiveSubtab="style",this._bulkEditSnapshot=JSON.parse(JSON.stringify(this._shapeFormData))):(this._editLine(o),this._editingLineId=null,this._lineFormActiveSubtab="style",this._bulkEditSnapshot=JSON.parse(JSON.stringify(this._lineFormData))),this.requestUpdate())}_diffStyleFields(e,t){const i={};for(const s of new Set([...Object.keys(e),...Object.keys(t)]))s!=="style"&&JSON.stringify(e[s])!==JSON.stringify(t[s])&&(i[s]=e[s]);const o=e.style||{},r=t.style||{},a={};for(const s of new Set([...Object.keys(o),...Object.keys(r)]))JSON.stringify(o[s])!==JSON.stringify(r[s])&&(a[s]=o[s]);return Object.keys(a).length>0&&(i.style=a),i}_applyTouchedFields(e,t){const i={...e};for(const[o,r]of Object.entries(t))o!=="style"&&(r===void 0?delete i[o]:i[o]=r);if(t.style){const o={...i.style||{}};for(const[r,a]of Object.entries(t.style))a===void 0?delete o[r]:o[r]=a;Object.keys(o).length>0?i.style=o:delete i.style}return i}_renderShapeItem(e){const t=e.id||"unnamed",i=e.kind||"polyline",o=e.style?.color,r=typeof o=="object"&&o!==null?o.default||Object.values(o)[0]||"var(--lcars-orange)":o||"var(--lcars-orange)",a=i==="rect"?"mdi:rectangle-outline":i==="circle"?"mdi:circle-outline":"mdi:vector-polyline",s=i==="polyline"?`${(e.points||[]).length} points${e.closed?" (closed)":""}`:`${(e.size||[0,0]).join("×")}`,l=e.locked===true;return f`
            <div class="list-item-card ${l?"locked":""}">
                <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <!-- Bulk-select checkbox, for Bulk Edit Style -->
                    <ha-checkbox
                        .checked=${this._selectedShapeIds.has(e.id)}
                        @change=${d=>{d.stopPropagation(),this._toggleShapeSelection(e)}}
                        style="flex-shrink: 0;">
                    </ha-checkbox>

                    <!-- Shape Preview -->
                    <div style="
                        width: 40px;
                        height: 40px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        border: 1px solid var(--divider-color);
                        border-radius: 4px;
                        background: var(--card-background-color);
                        flex-shrink: 0;
                    ">
                        <ha-icon icon="${a}" style="color: ${r};"></ha-icon>
                    </div>

                    <!-- Shape Info -->
                    <div style="flex: 1; min-width: 140px;">
                        <div style="font-weight: var(--ha-font-weight-medium); display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            ${t}
                            <span style="
                                font-size: var(--ha-font-size-xs);
                                padding: 2px 6px;
                                background: var(--primary-color);
                                color: var(--text-primary-color);
                                border-radius: 3px;
                                font-weight: var(--ha-font-weight-medium);
                            ">${i}</span>
                            ${l?f`<ha-icon icon="mdi:lock" style="--mdc-icon-size: 16px; color: var(--secondary-text-color);" title="Locked"></ha-icon>`:""}
                        </div>
                        <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); font-family: monospace;">
                            ${s}
                        </div>
                    </div>

                    <!-- Action Buttons -->
                    <div style="display: flex; gap: 8px; flex-shrink: 0; margin-left: auto;">
                        <ha-icon-button
                            @click=${()=>this._toggleOverlayLocked(e)}
                            .label=${l?"Unlock":"Lock"}>
                            <ha-icon icon="mdi:${l?"lock":"lock-open-variant"}"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._editShape(e)}
                            .label=${"Edit"}
                            .path=${"M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"}>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._duplicateShape(e)}
                            .label=${"Duplicate"}
                            .path=${"M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"}>
                        </ha-icon-button>
                        <ha-icon-button
                            @click=${()=>this._deleteShape(e)}
                            .label=${"Delete"}
                            .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                        </ha-icon-button>
                    </div>
                </div>
            </div>
        `}_generateShapeId(){const e=this._workingConfig.msd?.overlays||[];let t=e.filter(o=>o.type==="shape").length+1,i=`shape_${t}`;for(;e.find(o=>o.id===i);)t++,i=`shape_${t}`;return i}_openShapeForm(e="rect",t={}){this._editingShapeId=null,this._shapeFormData={id:this._generateShapeId(),kind:e,position:t.position||[100,100],size:t.size||[100,60],points:t.points||(e==="polyline"?[[100,100],[200,100]]:[]),closed:false,entity:"",state_attribute:"",ranges_attribute:"",z_index:null,locked:false,corner_style:"round",corner_radius:e==="rect"?8:34,corner_angle:45,smoothing_mode:"none",smoothing_iterations:1,animations:[],style:{color:{default:"var(--lcars-orange)"},width:2,opacity:1,dash_array:"",fill:{default:"none"},fill_opacity:1,line_cap:"butt",line_join:"",miter_limit:4,marker_end:null,marker_start:null}},this._shapeFormActiveSubtab="geometry",this._showShapeForm=true,this.requestUpdate()}_editShape(e){this._editingShapeId=e.id;const t=e.style?.color,i=typeof t=="object"&&t!==null?t:{default:t||"var(--lcars-orange)"},o=e.style?.fill,r=typeof o=="object"&&o!==null?o:{default:o||"none"};this._shapeFormData={id:e.id,kind:e.kind||"polyline",position:e.position||[100,100],size:e.size||[100,60],points:e.points||[],closed:e.closed===true,entity:e.entity||"",state_attribute:e.state_attribute||"",ranges_attribute:e.ranges_attribute||"",z_index:e.z_index??null,locked:e.locked===true,obstacle:e.obstacle===true,corner_style:e.corner_style||"round",corner_radius:e.corner_radius??(e.kind==="rect"?8:34),corner_angle:e.corner_angle??45,smoothing_mode:e.smoothing_mode||"none",smoothing_iterations:e.smoothing_iterations||1,animations:e.animations||[],style:{color:i,width:e.style?.width||2,opacity:e.style?.opacity??1,dash_array:e.style?.dash_array||"",fill:r,fill_opacity:e.style?.fill_opacity??1,line_cap:e.style?.line_cap||"butt",line_join:e.style?.line_join||"",miter_limit:e.style?.miter_limit??4,marker_end:e.style?.marker_end||null,marker_start:e.style?.marker_start||null}},this._shapeFormActiveSubtab="geometry",this._showShapeForm=true,this.requestUpdate()}_duplicateShape(e){const t=this._workingConfig.msd?.overlays||[],i=this._generateShapeId(),o={...JSON.parse(JSON.stringify(e)),id:i};this._setNestedValue("msd.overlays",[...t,o]),this._editShape(o)}async _deleteShape(e){if(!await this._showConfirmDialog("Delete Shape",`Delete shape "${e.id}"?`))return;const t=this._workingConfig.msd?.overlays||[],i=t.findIndex(o=>o.id===e.id);i>=0&&(t.splice(i,1),g.debug("[MSDStudio] Deleted shape:",e.id),this.requestUpdate(),this._schedulePreviewUpdate())}_buildShapeStyleFields(e){const t=e.kind,i={};e.corner_style&&e.corner_style!=="round"?i.corner_style=e.corner_style:e.corner_style==="round"&&e.corner_radius>0&&(i.corner_style="round"),e.corner_radius!=null&&e.corner_radius!==0&&(i.corner_radius=e.corner_radius),t==="polyline"&&(e.corner_style==="bevel"&&e.corner_angle!=null&&e.corner_angle!==45&&(i.corner_angle=e.corner_angle),e.smoothing_mode&&e.smoothing_mode!=="none"&&(i.smoothing_mode=e.smoothing_mode),e.smoothing_iterations!=null&&e.smoothing_iterations!==1&&(i.smoothing_iterations=e.smoothing_iterations));const o={},r=e.style||{};if(r.color!=null){const a=r.color,s=typeof a=="object"&&a!==null?Object.keys(a):null;o.color=s&&s.length===1&&s[0]==="default"?a.default:a}if(r.width!=null&&(o.width=r.width),r.opacity!=null&&r.opacity!==1&&(o.opacity=r.opacity),r.dash_array&&(o.dash_array=r.dash_array),r.fill!=null){const a=r.fill,s=typeof a=="object"&&a!==null?Object.keys(a):null,l=s&&s.length===1&&s[0]==="default"?a.default:a;l!=="none"&&l!==""&&(o.fill=l)}return r.fill_opacity!=null&&r.fill_opacity!==1&&(o.fill_opacity=r.fill_opacity),t==="polyline"&&(r.line_cap&&r.line_cap!=="butt"&&(o.line_cap=r.line_cap),r.line_join&&(o.line_join=r.line_join),r.miter_limit!=null&&r.miter_limit!==4&&(o.miter_limit=r.miter_limit),r.marker_end&&(o.marker_end=r.marker_end),r.marker_start&&(o.marker_start=r.marker_start)),Object.keys(o).length>0&&(i.style=o),i}_saveShape(e=false){if(!this._shapeFormData.id){g.warn("[MSDStudio] Cannot save shape without ID");return}const t=this._shapeFormData.kind,i={type:"shape",id:this._shapeFormData.id,kind:t};t==="polyline"?(i.points=this._shapeFormData.points||[],this._shapeFormData.closed&&(i.closed=true)):(i.position=this._shapeFormData.position||[0,0],i.size=this._shapeFormData.size||[100,60]),this._shapeFormData.z_index!=null&&(i.z_index=this._shapeFormData.z_index),this._shapeFormData.obstacle&&t!=="polyline"&&(i.obstacle=true),this._shapeFormData.locked&&(i.locked=true),this._shapeFormData.entity&&(i.entity=this._shapeFormData.entity),this._shapeFormData.state_attribute&&(i.state_attribute=this._shapeFormData.state_attribute),this._shapeFormData.ranges_attribute&&(i.ranges_attribute=this._shapeFormData.ranges_attribute),this._shapeFormData.animations&&this._shapeFormData.animations.length>0&&(i.animations=this._shapeFormData.animations),Object.assign(i,this._buildShapeStyleFields(this._shapeFormData)),this._workingConfig.msd||(this._workingConfig.msd={}),this._workingConfig.msd.overlays||(this._workingConfig.msd.overlays=[]);const o=this._editingShapeId?this._workingConfig.msd.overlays.findIndex(r=>r.id===this._editingShapeId):-1;if(o>=0){const r=this._workingConfig.msd.overlays[o];r._editorSelected&&(i._editorSelected=true),this._workingConfig.msd.overlays[o]=po(r,i,Sl,$l),g.debug("[MSDStudio] Updated shape:",this._shapeFormData.id)}else this._workingConfig.msd.overlays.push(i),g.debug("[MSDStudio] Added shape:",this._shapeFormData.id);e||this._closeShapeForm(),this._schedulePreviewUpdate()}_saveBulkShapeStyle(){const e=this._bulkEditTargetIds||[];if(e.length===0){this._closeShapeForm();return}const t=this._diffStyleFields(this._buildShapeStyleFields(this._shapeFormData),this._buildShapeStyleFields(this._bulkEditSnapshot));for(const o of["entity","state_attribute","ranges_attribute"])this._shapeFormData[o]!==this._bulkEditSnapshot[o]&&(t[o]=this._shapeFormData[o]||void 0);if(Object.keys(t).length===0){this._selectedShapeIds=new Set,this._closeShapeForm();return}const i=this._workingConfig.msd?.overlays||[];for(const o of e){const r=i.findIndex(a=>a.id===o);r<0||(i[r]=this._applyTouchedFields(i[r],t))}g.debug("[MSDStudio] Bulk-applied shape style to",e.length,"shapes:",Object.keys(t)),this._selectedShapeIds=new Set,this._closeShapeForm(),this._schedulePreviewUpdate()}_closeShapeForm(){this._showShapeForm=false,this._editingShapeId=null,this._bulkEditKind=null,this._bulkEditTargetIds=null,this._bulkEditSnapshot=null,this.requestUpdate()}_renderLineItem(e){const t=e.id||"unnamed",i=this._formatConnectionPoint(e.source||e.anchor),o=this._formatConnectionPoint(e.target||e.attach_to),r=e.route||"auto",a=e.style?.color,s=typeof a=="object"&&a!==null?a.default||a.active||Object.values(a)[0]||"#FF9900":a||"#FF9900",l=e.style?.width||2;let d=r;if(r==="auto"){const c=this._getControlOverlays().some(p=>p.obstacle===true);e.route_channels&&e.route_channels.length>0||c?d="auto → smart":d="auto → manhattan"}return f`
            <div class="list-item-card">
                <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <!-- Bulk-select checkbox, for Bulk Edit Style -->
                    <ha-checkbox
                        .checked=${this._selectedLineIds.has(e.id)}
                        @change=${c=>{c.stopPropagation(),this._toggleLineSelection(e)}}
                        style="flex-shrink: 0;">
                    </ha-checkbox>

                    <!-- Line Style Preview -->
                    <div style="
                        width: 40px;
                        height: 40px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        border: 1px solid var(--divider-color);
                        border-radius: 4px;
                        background: var(--card-background-color);
                        flex-shrink: 0;
                    ">
                        <svg width="30" height="20" style="overflow: visible;">
                            <line
                                x1="0" y1="10"
                            x2="30" y2="10"
                            stroke="${s}"
                            stroke-width="${l}"
                            stroke-dasharray="${e.style?.dash_array||""}">
                        </line>
                    </svg>
                </div>

                <!-- Line Info -->
                <div style="flex: 1; min-width: 140px;">
                    <div style="font-weight: var(--ha-font-weight-medium); display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        ${t}
                        <span style="
                            font-size: var(--ha-font-size-xs);
                            padding: 2px 6px;
                            background: var(--primary-color);
                            color: var(--text-primary-color);
                            border-radius: 3px;
                            font-weight: var(--ha-font-weight-medium);
                        ">${d}</span>
                    </div>
                    <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); font-family: monospace; word-break: break-word;">
                        ${i} → ${o}
                    </div>
                </div>

                <!-- Action Buttons -->
                <div style="display: flex; gap: 8px; flex-shrink: 0; margin-left: auto;">
                    <ha-icon-button
                        @click=${()=>this._editLine(e)}
                        .label=${"Edit"}
                        .path=${"M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"}>
                    </ha-icon-button>
                    ${this._renderStyleClipboardButtons(e)}
                    <ha-icon-button
                        @click=${()=>this._duplicateLine(e)}
                        .label=${"Duplicate"}
                        .path=${"M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"}>
                    </ha-icon-button>
                    <ha-icon-button
                        @click=${()=>this._highlightLineInPreview(e)}
                        .label=${"Highlight"}
                        .path=${"M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z"}>
                    </ha-icon-button>
                    <ha-icon-button
                        @click=${()=>this._deleteLine(e)}
                        .label=${"Delete"}
                        .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                    </ha-icon-button>
                </div>
            </div>
            </div>
        `}_formatConnectionPoint(e){if(!e)return"not set";if(typeof e=="string")return e;if(Array.isArray(e))return`[${e[0]}, ${e[1]}]`;if(e.type==="anchor")return`anchor:${e.id}`;if(e.type==="control"){const t=e.point?`@${e.point}`:"";return`control:${e.id}${t}`}return e.type==="coords"&&Array.isArray(e.position)?`[${e.position[0]}, ${e.position[1]}]`:"unknown"}_renderLineHelp(){return f`
            ${ve({header:"About line overlays",body:f`
                    <ul>
                        <li>Lines connect anchors and controls to show relationships or data flow.</li>
                        <li>"Enter Connect Mode" lets you click a source, then a target, to draw one.</li>
                        <li>Routing modes: direct (straight), manhattan (right angles), bezier (curved) and more.</li>
                        <li>Style: colour, width, dash pattern, markers and animations.</li>
                    </ul>
                `})}
        `}_renderRoutingTab(){const e=this._workingConfig.msd?.routing||{},t=this._workingConfig.msd?.channels||{},i=Object.keys(t).length;return f`
            <div style="padding: 8px;">
                <!-- Channel Actions & Visualization Helpers -->
                <div style="display: flex; gap: 8px; margin-bottom: 16px; align-items: center;">
                    <ha-button @click=${this._openChannelForm}>
                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                        Add Channel
                    </ha-button>
                    <ha-button @click=${async o=>{o.stopPropagation(),await this._setMode("draw_channel")}}
                               ?disabled=${this._activeMode===T.DRAW_CHANNEL}>
                        <ha-icon icon="mdi:vector-rectangle" slot="start"></ha-icon>
                        Draw on Canvas
                    </ha-button>

                    <!-- Right-aligned visualization helpers -->
                    <div style="flex: 1;"></div>
                    <ha-icon-button
                        class="${this._showRoutingChannels?"active":""}"
                        @click=${()=>{this._showRoutingChannels=!this._showRoutingChannels,this.requestUpdate()}}
                        .label=${"Routing Channels"}>
                        <ha-icon icon="mdi:chart-timeline-variant"></ha-icon>
                    </ha-icon-button>
                </div>

                <!-- Routing Modes Reference -->
                <lcards-form-section
                    variant="guide"
                    header="Routing Modes Reference"
                    description="Quick reference for routing behavior"
                    icon="mdi:book-open-variant"
                    ?expanded=${false}
                    style="margin-bottom: 16px;">

                    <!-- Topic selector for reference display -->
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{options:[{value:"auto",label:"Auto (Recommended)"},{value:"bundling",label:"Bundling (Trunk-and-Branch)"},{value:"crossing",label:"Crossing Avoidance"},{value:"direct",label:"Direct (Straight Line)"},{value:"angled",label:"Angled (Leader Line)"},{value:"manual",label:"Manual (Custom Waypoints)"}]}}}
                        .value=${this._routingModeReference||"auto"}
                        .label=${"Show Info For"}
                        @value-changed=${o=>{this._routingModeReference=o.detail.value,this.requestUpdate()}}
                        style="margin-bottom: 16px;">
                    </ha-selector>

                    <!-- Display routing info panel -->
                    ${this._renderRoutingModeInfoPanel(this._routingModeReference||"auto")}
                </lcards-form-section>

                ${this._renderRoutingCheatSheet()}

                <!-- Routing Channels -->
                <lcards-form-section
                    header="Routing Channels"
                    description="Define regions that influence line routing behavior"
                    icon="mdi:chart-timeline-variant"
                    ?expanded=${true}
                    style="margin-bottom: 16px;">

                    <!-- Channels List -->
                    ${i===0?f`
                        <lcards-message type="info">No routing channels yet.</lcards-message>
                        ${ve({header:"How routing channels work",body:f`
                                <p>Channels are rectangular corridors that guide line routing:</p>
                                <ul>
                                    <li><strong>Prefer</strong>: lines are rewarded for running through, and bundle into evenly spaced lanes.</li>
                                    <li><strong>Avoid</strong>: lines are penalised for entering.</li>
                                    <li><strong>Force</strong>: lines that reference the channel must route through it.</li>
                                </ul>
                                <p>Lines opt in with <code>route_channels: [channel_id]</code>. Lines routing nearby can also find
                                    and bundle with a channel on their own; turn off "Discoverable by nearby lines" to limit a
                                    channel to the lines that reference it.</p>
                            `})}
                    `:f`
                        <div class="channel-list">
                            ${Object.entries(t).map(([o,r])=>this._renderChannelItem(o,r))}
                        </div>
                    `}
                </lcards-form-section>

                <!-- Common Routing Options (general grid/A* tunables users adjust most) -->
                <lcards-form-section
                    header="Common Routing Options"
                    description="The big levers: how tightly lines can bend and detour, and how much they favor straight paths"
                    icon="mdi:routes"
                    ?expanded=${false}
                    style="margin-bottom: 16px;">

                    <lcards-message type="info" style="margin-bottom: 16px;">
                        Applies to <code>route: auto</code> (the default), <code>smart</code> and <code>grid</code> lines, not
                        manhattan, direct or manual. Separate from the canvas snap grid, which only affects editing here.
                    </lcards-message>

                    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:5,mode:"box",unit_of_measurement:"vb"}}}
                            .value=${e.grid_resolution}
                            .label=${"Grid Resolution"}
                            @value-changed=${o=>this._updateRoutingConfig("grid_resolution",o.detail.value)}
                            helper="Pathfinding cell size. Left blank: auto-scales from your view_box size (~1/12th of the shorter dimension, clamped 16-64). Smaller = tighter turns/detours, more precise, slower; values ≤ 4 are coerced to 32.">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,step:.1,mode:"box"}}}
                            .value=${e.min_stub_length_factor}
                            .label=${"Min Stub Length Factor"}
                            @value-changed=${o=>this._updateRoutingConfig("min_stub_length_factor",o.detail.value)}
                            helper="Multiplier on Grid Resolution for the minimum mandatory lead-out/lead-in every line reserves before routing runs (default: 1, i.e. one grid cell). Lower it on a small view_box, where a flat minimum would otherwise force lines to travel disproportionately far before their first turn.">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,step:.5,mode:"box"}}}
                            .value=${e.turn_penalty}
                            .label=${"Turn Penalty"}
                            @value-changed=${o=>this._updateRoutingConfig("turn_penalty",o.detail.value)}
                            helper="Cost for direction changes (default: 2). Higher = straighter paths with fewer bends.">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                            .value=${e.clearance}
                            .label=${"Clearance"}
                            @value-changed=${o=>this._updateRoutingConfig("clearance",o.detail.value)}
                            helper="Min distance from obstacles (default: 0).">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,mode:"box"}}}
                            .value=${e.corner_room_weight}
                            .label=${"Corner Room Weight"}
                            @value-changed=${o=>this._updateRoutingConfig("corner_room_weight",o.detail.value)}
                            helper="How strongly a tight detour's corner tries to recover its full corner_radius (default: 4, on; set 0 to disable). Also settable per-line. See Pathfinding Refinement under Advanced Routing Configuration for the related Proximity Band option.">
                        </ha-selector>
                    </div>
                </lcards-form-section>

                <!-- Trace Bundling & Crossing Avoidance (common tunables) -->
                <lcards-form-section
                    header="Trace Bundling & Crossings"
                    description="Cable-raceway behavior: lines travel together and avoid cutting across each other"
                    icon="mdi:transit-connection-variant"
                    ?expanded=${false}
                    style="margin-bottom: 16px;">

                    <lcards-message type="info" style="margin-bottom: 16px;">
                        Tunables for the bundling and crossing avoidance every <code>route: auto</code> line gets. See Bundling
                        and Crossing Avoidance in the Routing Modes Reference above. YAML order never changes the result.
                    </lcards-message>

                    <ha-selector
                        style="display: block; margin-bottom: 12px;"
                        .hass=${this.hass}
                        .selector=${{boolean:{}}}
                        .value=${e.trunk_bundling_enabled!==false}
                        .label=${"Bundle parallel lines (trunk-and-branch)"}
                        @value-changed=${o=>this._updateRoutingConfig("trunk_bundling_enabled",o.detail.value?void 0:false)}>
                    </ha-selector>
                    <ha-selector
                        style="display: block; margin-bottom: 16px;"
                        .hass=${this.hass}
                        .selector=${{boolean:{}}}
                        .value=${e.crossing_avoid_enabled!==false}
                        .label=${"Avoid line crossings"}
                        @value-changed=${o=>this._updateRoutingConfig("crossing_avoid_enabled",o.detail.value?void 0:false)}>
                    </ha-selector>

                    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                            .value=${e.trunk_line_spacing}
                            .label=${"Lane Spacing"}
                            @value-changed=${o=>this._updateRoutingConfig("trunk_line_spacing",o.detail.value)}
                            helper="Gap between bundled lines (default: 8). Also sets how rounded their lane-separation corners can get, independent of corner_radius: wider spacing allows a bigger achieved radius right where lines split onto their own lanes.">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                            .value=${e.trunk_proximity}
                            .label=${"Bundling Proximity"}
                            @value-changed=${o=>this._updateRoutingConfig("trunk_proximity",o.detail.value)}
                            helper="How close lines must run to bundle (default: 32)">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,step:.1,mode:"box"}}}
                            .value=${e.trunk_bundle_weight}
                            .label=${"Bundling Pull"}
                            @value-changed=${o=>this._updateRoutingConfig("trunk_bundle_weight",o.detail.value)}
                            helper="How strongly joining a bundle is rewarded (default: 0.5)">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,step:10,mode:"box"}}}
                            .value=${e.trunk_bundle_discount_cap}
                            .label=${"Bundling Reward Cap"}
                            @value-changed=${o=>this._updateRoutingConfig("trunk_bundle_discount_cap",o.detail.value)}
                            helper="Longest stretch of a bundle that earns the reward, so a long detour along one never pays (default: 150)">
                        </ha-selector>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,mode:"box"}}}
                            .value=${e.crossing_avoid_bias}
                            .label=${"Crossing Penalty"}
                            @value-changed=${o=>this._updateRoutingConfig("crossing_avoid_bias",o.detail.value)}
                            helper="Deterrent per crossing, not a hard block (default: 4; higher = longer detours accepted)">
                        </ha-selector>
                    </div>
                </lcards-form-section>

                <!-- Global Routing Defaults (Advanced) -->
                <lcards-form-section
                    header="Advanced Routing Configuration"
                    description="Deep router internals: rarely needed"
                    icon="mdi:tune"
                    ?expanded=${false}
                    style="margin-bottom: 16px;">

                    <!-- Help Text -->
                    <lcards-message type="info" style="margin-bottom: 16px;">
                        These affect every line that pathfinds (<code>route: auto</code>, <code>smart</code> or <code>grid</code>),
                        with or without obstacles and channels; manhattan, direct and manual lines never do.
                        <a href=${Pi(Li.msdRouting)} target="_blank" rel="noopener noreferrer">Routing documentation</a>
                    </lcards-message>

                    <!-- Parameter Explanations -->
                    ${ve({header:"Parameter guide",body:f`
                            <p><strong>Grid Resolution, Min Stub Length Factor, Corner Room Weight, Turn Penalty and Clearance</strong>
                                are common tunables: see Common Routing Options above. Corner Room Weight is one of the two main levers
                                for corner appearance (the other is each line's <code>corner_radius</code>).</p>
                            <p><strong>Path smoothing</strong></p>
                            <ul>
                                <li><strong>Chaikin smoothing</strong> rounds sharp corners by subdivision.</li>
                                <li><strong>Iterations</strong>: more is smoother but less grid-aligned.</li>
                                <li><strong>Max Points</strong> limits path complexity, for performance.</li>
                            </ul>
                            <p><strong>Pathfinding refinement</strong> (runs when Proximity Band here or Corner Room Weight above is above 0)</p>
                            <ul>
                                <li><strong>Proximity Band</strong>: extra distance from obstacles (0 turns this trigger off).</li>
                                <li><strong>Detour Span</strong>: how far ahead it looks for better paths.</li>
                                <li><strong>Max Extra Bends</strong>: extra turns allowed for a better path.</li>
                                <li><strong>Max Detours</strong>: alternate routes considered per segment.</li>
                            </ul>
                            <p><strong>Channel routing</strong></p>
                            <ul>
                                <li><strong>Force Penalty</strong>: the cost of not using a forced channel.</li>
                                <li><strong>Avoid Multiplier</strong>: how strongly "avoid" channels repel.</li>
                                <li><strong>Prefer / Avoid Bias</strong>: per-cell discount or penalty inside those channels.</li>
                            </ul>
                            <p><strong>Bundling and crossing internals</strong></p>
                            <ul>
                                <li><strong>Min Trunk Length / Overlap</strong>: how long a straight run must be to bundle with, and how much shared travel makes joining worth it.</li>
                                <li><strong>Max Join Candidates</strong>: nearby trunks one line considers chaining through.</li>
                                <li><strong>Discovery Passes</strong>: a cap on pre-render routing passes (order independence).</li>
                                <li><strong>Min Crossing Length</strong>: the shortest segment other lines still avoid crossing.</li>
                            </ul>
                            <p><strong>Cost function weights</strong></p>
                            <ul>
                                <li><strong>Bend / Proximity Cost</strong>: per-bend and per-obstacle-proximity costs.</li>
                                <li><strong>Hint Penalty</strong>: the cost of a first or last move against <code>route_hint</code> (soft: obstacles still win).</li>
                            </ul>
                        `})}

                    <!-- Path Smoothing -->
                    <div style="margin-bottom: 16px;">
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">Path Smoothing</div>
                        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"none",label:"None"},{value:"chaikin",label:"Chaikin"}]}}}
                                .value=${e.smoothing_mode??"none"}
                                .label=${"Smoothing Mode"}
                                @value-changed=${o=>this._updateRoutingConfig("smoothing_mode",o.detail.value)}>
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:1,max:5,mode:"box"}}}
                                .value=${e.smoothing_iterations}
                                .label=${"Iterations"}
                                @value-changed=${o=>this._updateRoutingConfig("smoothing_iterations",o.detail.value)}
                                helper="1-5 (default: 1)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:1,mode:"box"}}}
                                .value=${e.smoothing_max_points}
                                .label=${"Max Points"}
                                @value-changed=${o=>this._updateRoutingConfig("smoothing_max_points",o.detail.value)}
                                helper="Default: 160">
                            </ha-selector>
                        </div>
                    </div>

                    <!-- Smart Routing (renamed) -->
                    <div style="margin-bottom: 16px;">
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">
                            Pathfinding Refinement
                            <span style="font-weight: var(--ha-font-weight-normal); font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-left: 8px;">
                                (Runs whenever Proximity Band below is above 0, or Corner Room Weight (moved to Common Routing Options above, on by default) is above 0)
                            </span>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                                .value=${e.smart_proximity}
                                .label=${"Proximity Band"}
                                @value-changed=${o=>this._updateRoutingConfig("smart_proximity",o.detail.value)}
                                helper="Extra obstacle avoidance distance (default: 0, off unless > 0)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:1,mode:"box",unit_of_measurement:"vb"}}}
                                .value=${e.smart_detour_span}
                                .label=${"Detour Span"}
                                @value-changed=${o=>this._updateRoutingConfig("smart_detour_span",o.detail.value)}
                                helper="Max elbow shift (default: 48)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box"}}}
                                .value=${e.smart_max_extra_bends}
                                .label=${"Max Extra Bends"}
                                @value-changed=${o=>this._updateRoutingConfig("smart_max_extra_bends",o.detail.value)}
                                helper="Max added bends (default: 3)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                                .value=${e.smart_min_improvement}
                                .label=${"Min Improvement"}
                                @value-changed=${o=>this._updateRoutingConfig("smart_min_improvement",o.detail.value)}
                                helper="Min cost gain (default: 4)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:1,mode:"box"}}}
                                .value=${e.smart_max_detours_per_elbow}
                                .label=${"Max Detours Per Elbow"}
                                @value-changed=${o=>this._updateRoutingConfig("smart_max_detours_per_elbow",o.detail.value)}
                                helper="Default: 4">
                            </ha-selector>
                        </div>
                    </div>

                    <!-- Channel Configuration -->
                    <div style="margin-bottom: 16px;">
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">
                            Channel Routing
                            <span style="font-weight: var(--ha-font-weight-normal); font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-left: 8px;">
                                (Only when route_channels defined)
                            </span>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box"}}}
                                .value=${e.channel_force_penalty}
                                .label=${"Force Penalty"}
                                @value-changed=${o=>this._updateRoutingConfig("channel_force_penalty",o.detail.value)}
                                helper="Penalty for exiting forced channels (default: 800)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,step:.1,mode:"box"}}}
                                .value=${e.channel_avoid_multiplier}
                                .label=${"Avoid Multiplier"}
                                @value-changed=${o=>this._updateRoutingConfig("channel_avoid_multiplier",o.detail.value)}
                                helper="Avoid channel strength (default: 1.0)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,step:.1,mode:"box"}}}
                                .value=${e.channel_prefer_bias}
                                .label=${"Prefer Bias"}
                                @value-changed=${o=>this._updateRoutingConfig("channel_prefer_bias",o.detail.value)}
                                helper="Per-cell discount in prefer channels (default: 0.9)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,step:.5,mode:"box"}}}
                                .value=${e.channel_avoid_bias}
                                .label=${"Avoid Bias"}
                                @value-changed=${o=>this._updateRoutingConfig("channel_avoid_bias",o.detail.value)}
                                helper="Per-cell penalty in avoid channels (default: 3)">
                            </ha-selector>
                        </div>
                    </div>

                    <!-- Bundling & Crossing Internals -->
                    <div style="margin-bottom: 16px;">
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">
                            Bundling &amp; Crossing Internals
                            <span style="font-weight: var(--ha-font-weight-normal); font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-left: 8px;">
                                (Common tunables are in the Trace Bundling &amp; Crossings section above)
                            </span>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                                .value=${e.trunk_min_length}
                                .label=${"Min Trunk Length"}
                                @value-changed=${o=>this._updateRoutingConfig("trunk_min_length",o.detail.value)}
                                helper="Straight run needed to become a joinable trunk (default: 60)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                                .value=${e.trunk_min_overlap}
                                .label=${"Min Overlap"}
                                @value-changed=${o=>this._updateRoutingConfig("trunk_min_overlap",o.detail.value)}
                                helper="Shared travel needed for joining to be worthwhile (default: 60)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:1,mode:"box"}}}
                                .value=${e.trunk_max_join_candidates}
                                .label=${"Max Join Candidates"}
                                @value-changed=${o=>this._updateRoutingConfig("trunk_max_join_candidates",o.detail.value)}
                                helper="Trunks one line will consider chaining through (default: 2)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:1,mode:"box"}}}
                                .value=${e.trunk_discovery_max_passes}
                                .label=${"Discovery Passes"}
                                @value-changed=${o=>this._updateRoutingConfig("trunk_discovery_max_passes",o.detail.value)}
                                helper="Pre-render routing pass cap (default: 4)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box",unit_of_measurement:"vb"}}}
                                .value=${e.crossing_min_length}
                                .label=${"Min Crossing Length"}
                                @value-changed=${o=>this._updateRoutingConfig("crossing_min_length",o.detail.value)}
                                helper="Shortest segment others still avoid crossing (default: 12)">
                            </ha-selector>
                        </div>
                    </div>

                    <!-- Cost Function Weights -->
                    <div>
                        <div style="font-weight: var(--ha-font-weight-medium); margin-bottom: 8px;">Cost Function Weights</div>
                        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box"}}}
                                .value=${e.cost_defaults?.bend}
                                .label=${"Bend Cost"}
                                @value-changed=${o=>this._updateRoutingCostDefaults("bend",o.detail.value)}
                                helper="Cost per bend (default: 10)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,mode:"box"}}}
                                .value=${e.cost_defaults?.proximity}
                                .label=${"Proximity Cost"}
                                @value-changed=${o=>this._updateRoutingCostDefaults("proximity",o.detail.value)}
                                helper="Cost for obstacle proximity (default: 4)">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,step:.5,mode:"box"}}}
                                .value=${e.route_hint_penalty}
                                .label=${"Hint Penalty"}
                                @value-changed=${o=>this._updateRoutingConfig("route_hint_penalty",o.detail.value)}
                                helper="Cost for ignoring route_hint (default: 6)">
                            </ha-selector>
                        </div>
                    </div>
                </lcards-form-section>
        `}_renderRoutingModeInfoPanel(e){const t=this._getRoutingModeInfo(e);return f`
            <div class="routing-info-panel">
                <div class="routing-info-header">
                    <ha-icon icon="${t.icon}"></ha-icon>
                    <span>${t.title}</span>
                </div>
                <div class="routing-info-description">
                    ${t.description}
                </div>
                <div class="routing-info-diagram">
                    ${t.diagram}
                </div>
            </div>
        `}_renderChannelItem(e,t){const i={bundling:"#00FF00",avoiding:"#FF0000",waypoint:"#0000FF"},o={bundling:"Bundling",avoiding:"Avoiding",waypoint:"Waypoint"},[r,a,s,l]=t.bounds||[0,0,0,0],d=h(y=>{const x=Math.round(y*10)/10;return x%1===0?x.toFixed(0):x.toFixed(1)},"fmt"),c=`[${d(r)}, ${d(a)}] ${d(s)}×${d(l)}`,u={prefer:{label:"Prefer",color:"#4CAF50"},avoid:{label:"Avoid",color:"#F44336"},force:{label:"Force",color:"#FF9800"}},p={auto:{label:"Auto",icon:"↔"},horizontal:{label:"Horizontal",icon:"→"},vertical:{label:"Vertical",icon:"↓"}},m=t.mode||"prefer",_=t.direction||"auto",v=u[m]||u.prefer,w=p[_]||p.auto;return f`
            <div class="channel-item" style="
                display: flex;
                align-items: center;
                gap: 12px;
                flex-wrap: wrap;
                padding: 12px;
                border: 2px solid ${i[t.type]||"#888"};
                border-radius: 4px;
                margin-bottom: 8px;
                background: ${i[t.type]}22;
            ">
                <!-- Type Indicator -->
                <div style="
                    width: 40px;
                    height: 40px;
                    background: ${i[t.type]||"#888"};
                    border-radius: 4px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #000;
                    font-weight: var(--ha-font-weight-bold);
                    font-size: var(--ha-font-size-xs);
                    text-align: center;
                    line-height: 1.2;
                    flex-shrink: 0;
                ">
                    ${o[t.type]}
                </div>

                <!-- Channel Info -->
                <div style="flex: 1; min-width: 140px;">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">
                        <div style="font-weight: var(--ha-font-weight-medium);">${e}</div>
                        <!-- Mode Badge -->
                        <span style="
                            display: inline-flex;
                            align-items: center;
                            padding: 2px 8px;
                            border-radius: 12px;
                            background: ${v.color};
                            color: white;
                            font-size: var(--ha-font-size-xs);
                            font-weight: var(--ha-font-weight-medium);
                            white-space: nowrap;
                        ">${v.label}</span>
                        <!-- Direction Badge -->
                        <span style="
                            display: inline-flex;
                            align-items: center;
                            padding: 2px 8px;
                            border-radius: 12px;
                            background: var(--secondary-text-color);
                            color: var(--primary-background-color);
                            font-size: var(--ha-font-size-xs);
                            font-weight: var(--ha-font-weight-medium);
                            white-space: nowrap;
                        ">${w.icon} ${w.label}</span>
                        <!-- Discoverable Badge — only shown when explicitly scoped off,
                             matching the boolean field's own "off = exception" framing
                             (default true stays quiet, same as the other badges only
                             ever showing the channel's actual configured value). -->
                        ${t.discoverable===false?f`
                            <span
                                title="Only lines that explicitly list this channel in route_channels can use it"
                                style="
                                    display: inline-flex;
                                    align-items: center;
                                    padding: 2px 8px;
                                    border-radius: 12px;
                                    background: var(--secondary-text-color);
                                    color: var(--primary-background-color);
                                    font-size: var(--ha-font-size-xs);
                                    font-weight: var(--ha-font-weight-medium);
                                    white-space: nowrap;
                                ">Scoped</span>
                        `:""}
                    </div>
                    <div style="font-size: var(--ha-font-size-s); color: var(--secondary-text-color); font-family: monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${c}
                    </div>
                </div>

                <!-- Actions -->
                <div style="display: flex; gap: 8px; flex-shrink: 0;">
                    <ha-icon-button
                        @click=${()=>this._editChannel(e,t)}
                        .label=${"Edit"}
                        .path=${"M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"}>
                    </ha-icon-button>
                    <ha-icon-button
                        @click=${()=>this._highlightChannelInPreview(e)}
                        .label=${"Highlight"}
                        .path=${"M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z"}>
                    </ha-icon-button>
                    <ha-icon-button
                        @click=${()=>this._deleteChannel(e)}
                        .label=${"Delete"}
                        .path=${"M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"}>
                    </ha-icon-button>
                </div>
            </div>
        `}_renderChannelFormDialog(){const e=this._editingChannelId==="",t=e?"":this._editingChannelId,i=this._channelFormData;return f`
            <ha-dialog
                open
                @closed=${o=>{o.stopPropagation(),o.target===o.currentTarget&&this._closeChannelForm()}}
                .headerTitle=${e?"Add Routing Channel":`Edit Channel: ${t}`}
                style="--ha-dialog-width-md: 640px;">

                <div style="padding: 8px 16px;">
                    <ha-input
                        label="Channel ID"
                        ?autofocus=${e}
                        .value=${i.id}
                        ?disabled=${!e}
                        @input=${o=>this._updateChannelFormField("id",o.target.value)}
                        placeholder="power_corridor"
                        hint=${e?"Unique identifier (e.g., power_corridor)":""}
                        style="width: 100%; margin-bottom: 16px;">
                    </ha-input>

                    <!-- Full width: the 4-input bounds row needs more room than a
                         two-column layout can spare without forcing it to scroll. -->
                    <lcards-form-section
                        header="Channel Bounds"
                        description="Rectangle this channel covers, in viewBox units (x, y, w, h)"
                        icon="mdi:vector-rectangle"
                        ?expanded=${true}
                        style="margin-bottom: 16px;">
                        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 16px;">
                            <ha-input
                                type="number"
                                .value=${String(i.bounds[0])}
                                @input=${o=>this._updateChannelBounds(0,Number(o.target.value))}
                                label="X">
                            </ha-input>
                            <ha-input
                                type="number"
                                .value=${String(i.bounds[1])}
                                @input=${o=>this._updateChannelBounds(1,Number(o.target.value))}
                                label="Y">
                            </ha-input>
                            <ha-input
                                type="number"
                                .value=${String(i.bounds[2])}
                                @input=${o=>this._updateChannelBounds(2,Number(o.target.value))}
                                label="W">
                            </ha-input>
                            <ha-input
                                type="number"
                                .value=${String(i.bounds[3])}
                                @input=${o=>this._updateChannelBounds(3,Number(o.target.value))}
                                label="H">
                            </ha-input>
                        </div>
                    </lcards-form-section>

                    <!-- Two-column layout for the remaining, single-field settings -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px;">

                        <!-- Left Column -->
                        <div style="display: flex; flex-direction: column; gap: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Channel Mode"}
                                .helper=${"How lines interact with this channel"}
                                .selector=${{select:{options:[{value:"prefer",label:"Prefer (bundling)"},{value:"avoid",label:"Avoid (repel)"},{value:"force",label:"Force (mandatory)"}]}}}
                                .value=${i.mode}
                                @value-changed=${o=>this._updateChannelFormField("mode",o.detail.value)}>
                            </ha-selector>

                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Flow Direction"}
                                .selector=${{select:{options:[{value:"auto",label:"Auto-detect"},{value:"horizontal",label:"Horizontal →"},{value:"vertical",label:"Vertical ↓"}]}}}
                                .value=${i.direction||"auto"}
                                @value-changed=${o=>this._updateChannelFormField("direction",o.detail.value)}>
                            </ha-selector>
                        </div>

                        <!-- Right Column -->
                        <div style="display: flex; flex-direction: column; gap: 16px;">
                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Channel Weight (0-1)"}
                                .helper=${"Influence strength (higher = stronger)"}
                                .selector=${{number:{min:0,max:1,step:.1,mode:"slider"}}}
                                .value=${i.weight||.5}
                                @value-changed=${o=>this._updateChannelFormField("weight",o.detail.value)}>
                            </ha-selector>

                            <ha-selector
                                .hass=${this.hass}
                                .label=${"Line Spacing (vb units)"}
                                .helper=${"Gap between bundled lines (typical: 5-20). Also sets how rounded their lane-separation corners can get, independent of corner_radius."}
                                .selector=${{number:{min:0,max:100,step:1,mode:"slider"}}}
                                .value=${i.line_spacing??8}
                                @value-changed=${o=>this._updateChannelFormField("line_spacing",o.detail.value)}>
                            </ha-selector>
                        </div>
                    </div>

                    <ha-selector
                        style="margin-top: 16px; display: block;"
                        .hass=${this.hass}
                        .label=${"Discoverable by nearby lines"}
                        .helper=${"When off, only lines that explicitly list this channel in route_channels can ever use it. A nearby line that does NOT reference it will never spontaneously bundle into it, even if it routes close and parallel."}
                        .selector=${{boolean:{}}}
                        .value=${i.discoverable!==false}
                        @value-changed=${o=>this._updateChannelFormField("discoverable",o.detail.value)}>
                    </ha-selector>

                    <!-- Smart Routing Suggestions (full width if present) -->
                    ${i.suggestedLines&&i.suggestedLines.length>0?f`
                        <div class="channel-suggestion-panel" style="margin-top: 16px;">
                            <div class="channel-suggestion-header">
                                <ha-icon icon="mdi:auto-fix"></ha-icon>
                                <label class="channel-suggestion-title">Smart Routing Detected</label>
                            </div>
                            <div class="channel-suggestion-description">
                                ${i.suggestedLines.length} line(s) pass through this channel area.
                                Auto-configure them to route through this channel?
                            </div>
                            <div class="channel-suggestion-actions">
                                <ha-button
                                    primary
                                    @click=${()=>this._applyChannelToLines(i.id,i.suggestedLines,"prefer")}>
                                    <ha-icon icon="mdi:check-circle" slot="start"></ha-icon>
                                    Route Through (Prefer)
                                </ha-button>
                                <ha-button
                                    @click=${()=>this._applyChannelToLines(i.id,i.suggestedLines,"force")}>
                                    <ha-icon icon="mdi:lock" slot="start"></ha-icon>
                                    Force Through
                                </ha-button>
                                <ha-button
                                    @click=${()=>this._dismissChannelSuggestions()}>
                                    Skip
                                </ha-button>
                            </div>
                            <div class="channel-suggestion-affected-lines">
                                Affected lines: ${i.suggestedLines.join(", ")}
                            </div>
                        </div>
                    `:""}
                </div>

                <!-- Dialog Actions -->
                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" @click=${this._closeChannelForm} appearance="plain">
                        <ha-icon icon="mdi:close" slot="start"></ha-icon>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" @click=${this._saveChannel}>
                        <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
                        ${e?"Add":"Save"}
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_openChannelForm(){this._editingChannelId="",this._channelFormData={id:"",mode:"prefer",direction:"auto",bounds:[0,0,100,50],weight:.5,line_spacing:8,discoverable:true},this.requestUpdate()}_editChannel(e,t){this._editingChannelId=e;let i=t.mode;!i&&t.type&&(i={bundling:"prefer",avoiding:"avoid",waypoint:"force"}[t.type]||"prefer"),this._channelFormData={id:e,mode:i||"prefer",direction:t.direction||"auto",bounds:[...t.bounds||[0,0,100,50]],weight:t.weight||.5,line_spacing:t.line_spacing??8,discoverable:t.discoverable!==false},this.requestUpdate()}_closeChannelForm(){this._editingChannelId=null,this.requestUpdate()}_updateChannelFormField(e,t){this._channelFormData[e]=t,this.requestUpdate()}_updateChannelBounds(e,t){this._channelFormData.bounds[e]=t,this.requestUpdate()}async _saveChannel(){const e=this._channelFormData.id;if(!e||e.trim()===""){await this._showDialog("Missing ID","Channel ID is required","error");return}this._workingConfig.msd||(this._workingConfig.msd={}),this._workingConfig.msd.channels||(this._workingConfig.msd.channels={}),this._workingConfig.msd.channels[e]={mode:this._channelFormData.mode||"prefer",direction:this._channelFormData.direction||"auto",bounds:this._channelFormData.bounds,weight:this._channelFormData.weight||.5,line_spacing:this._channelFormData.line_spacing??8,discoverable:this._channelFormData.discoverable!==false},this._setNestedValue("msd.channels",this._workingConfig.msd.channels),this._closeChannelForm(),this._schedulePreviewUpdate()}async _deleteChannel(e){if(!await this._showConfirmDialog("Delete Channel",`Delete routing channel "${e}"?

Lines using this channel may be affected.`))return;const t={...this._workingConfig.msd?.channels||{}};delete t[e],this._setNestedValue("msd.channels",t),this._schedulePreviewUpdate()}_highlightChannelInPreview(e){this._highlightedChannel=e,this.requestUpdate(),setTimeout(()=>{this._highlightedChannel=null,this.requestUpdate()},2500)}_generateChannelId(){const e=this._workingConfig.msd?.channels||{};let t=Object.keys(e).length+1,i=`channel_${t}`;for(;e[i];)t++,i=`channel_${t}`;return i}_findLinesIntersectingChannel(e){const t=this._workingConfig.msd?.overlays||[],i=this._workingConfig.msd?.anchors||{},{x:o,y:r,width:a,height:s}=e,l=o+a,d=r+s,c=[];for(const u of t){if(u.type!=="line")continue;const p=u.anchor?i[u.anchor]:null,m=u.attach_to?i[u.attach_to]:null;if(!p||!m)continue;const[_,v]=p,[w,y]=m,x=Math.min(_,w),$=Math.max(_,w),k=Math.min(v,y),M=Math.max(v,y),P=$>=o&&x<=l,C=M>=r&&k<=d;if(P&&C){const E=_>=o&&_<=l&&v>=r&&v<=d,I=w>=o&&w<=l&&y>=r&&y<=d,D=x<o&&$>l,L=k<r&&M>d;(E||I||D||L)&&c.push(u)}}return g.debug(`[MSDStudio] Found ${c.length} line(s) intersecting channel bounds:`,c.map(u=>u.id).join(", ")),c}_applyChannelToLines(e,t,i="prefer"){g.debug(`[MSDStudio] Applying channel '${e}' to ${t.length} line(s) with mode: ${i}`);const o=this._workingConfig.msd?.overlays||[];let r=0;for(const a of o)a.type==="line"&&t.includes(a.id)&&(a.route_channels||(a.route_channels=[]),a.route_channels.includes(e)||a.route_channels.push(e),r++,g.debug(`[MSDStudio] Updated line '${a.id}' with channel routing`));this._setNestedValue("msd.overlays",o),this._channelFormData&&(this._channelFormData.suggestedLines=null),this._showDialog("Lines Configured",`Successfully configured ${r} line(s) to route through channel "${e}" (${i} mode is set on the channel itself).`,"success"),this._schedulePreviewUpdate(),this.requestUpdate()}_dismissChannelSuggestions(){g.debug("[MSDStudio] Dismissing channel suggestions"),this._channelFormData&&(this._channelFormData.suggestedLines=null),this.requestUpdate()}_openLineForm(){const e=this._workingConfig.msd?.overlays||[];let t=e.filter(o=>o.type==="line").length+1,i=`line_${t}`;for(;e.find(o=>o.id===i);)t++,i=`line_${t}`;this._editingLineId=null,this._lineFormData={id:i,entity:"",state_attribute:"",ranges_attribute:"",anchor:"",attach_to:"",anchor_side:"center",attach_side:"center",anchor_gap:0,attach_gap:0,route:"auto",z_index:null,clearance:void 0,stub_length:void 0,corner_style:"round",corner_radius:34,corner_radius_mode:"auto",corner_room_weight:void 0,corner_angle:45,smoothing_mode:"none",smoothing_iterations:1,route_channels:[],channel_mode:"prefer",style:{color:{default:"var(--lcars-orange)"},width:2,dash_array:"",marker_end:null}},this._lineFormActiveSubtab="basic",this._showLineForm=true,this.requestUpdate()}_editLine(e){this._editingLineId=e.id;const t=e.style?.color??e.style?.stroke,i=typeof t=="object"&&t!==null?t:{default:t||"var(--lcars-orange)"};this._lineFormData={id:e.id,entity:e.entity||"",state_attribute:e.state_attribute||"",ranges_attribute:e.ranges_attribute||"",anchor:e.anchor||"",attach_to:e.attach_to||"",anchor_side:e.anchor_side||"center",attach_side:e.attach_side||"center",anchor_gap:e.anchor_gap||0,attach_gap:e.attach_gap||0,route:e.route||"auto",z_index:e.z_index??null,clearance:e.clearance,stub_length:e.stub_length,route_hint:e.route_hint,route_hint_last:e.route_hint_last,waypoints:(e.waypoints||[]).map(o=>Array.isArray(o)?[...o]:o),corner_style:e.corner_style||"round",corner_radius:e.corner_radius??34,corner_radius_mode:e.corner_radius_mode||"auto",corner_room_weight:e.corner_room_weight,corner_angle:e.corner_angle??45,smoothing_mode:e.smoothing_mode||"none",smoothing_iterations:e.smoothing_iterations||1,route_channels:e.route_channels||[],animations:e.animations||[],style:{color:i,width:e.style?.width||e.style?.stroke_width||2,opacity:e.style?.opacity??1,dash_array:e.style?.dash_array||"",marker_end:e.style?.marker_end||null,marker_start:e.style?.marker_start||null}},this._lineFormActiveSubtab="basic",this._showLineForm=true,this.requestUpdate()}_duplicateLine(e){const t=this._workingConfig.msd?.overlays||[];let i=t.filter(a=>a.type==="line").length+1,o=`line_${i}`;for(;t.find(a=>a.id===o);)i++,o=`line_${i}`;const r={...JSON.parse(JSON.stringify(e)),id:o};this._setNestedValue("msd.overlays",[...t,r]),this._editLine(r)}_isOverlayId(e){return!e||typeof e!="string"?false:(this._workingConfig.msd?.overlays||[]).some(i=>i.id===e&&i.type!=="line")}_buildLineStyleFields(e){const t={};if(e.corner_style&&e.corner_style!=="round"&&(t.corner_style=e.corner_style),e.corner_radius!=null&&e.corner_radius!==34&&(t.corner_radius=e.corner_radius),e.corner_radius_mode==="forced"&&(t.corner_radius_mode=e.corner_radius_mode),e.corner_room_weight!=null&&(t.corner_room_weight=e.corner_room_weight),e.corner_style==="bevel"&&e.corner_angle!=null&&e.corner_angle!==45&&(t.corner_angle=e.corner_angle),e.smoothing_mode&&e.smoothing_mode!=="none"&&(t.smoothing_mode=e.smoothing_mode),e.smoothing_iterations!=null&&e.smoothing_iterations!==1&&(t.smoothing_iterations=e.smoothing_iterations),e.style&&Object.keys(e.style).length>0){const i={};if(e.style.color!=null){const o=e.style.color,r=typeof o=="object"&&o!==null?Object.keys(o):null;i.color=r&&r.length===1&&r[0]==="default"?o.default:o}e.style.width!=null&&(i.width=e.style.width),e.style.opacity!=null&&e.style.opacity!==1&&(i.opacity=e.style.opacity),e.style.dash_array&&(i.dash_array=e.style.dash_array),e.style.marker_end&&(i.marker_end=e.style.marker_end),e.style.marker_start&&(i.marker_start=e.style.marker_start),Object.keys(i).length>0&&(t.style=i)}return t}_saveLine(e=false){if(!this._lineFormData.id){g.warn("[MSDStudio] Cannot save line without ID");return}const t={type:"line",id:this._lineFormData.id,anchor:this._lineFormData.anchor,attach_to:this._lineFormData.attach_to,route:this._lineFormData.route||"auto"};this._lineFormData.z_index!=null&&(t.z_index=this._lineFormData.z_index),this._lineFormData.entity&&(t.entity=this._lineFormData.entity),this._lineFormData.state_attribute&&(t.state_attribute=this._lineFormData.state_attribute),this._lineFormData.ranges_attribute&&(t.ranges_attribute=this._lineFormData.ranges_attribute),this._lineFormData.anchor_side&&(t.anchor_side=this._lineFormData.anchor_side),this._lineFormData.attach_side&&(t.attach_side=this._lineFormData.attach_side),this._lineFormData.anchor_gap!=null&&this._lineFormData.anchor_gap!==0&&(t.anchor_gap=this._lineFormData.anchor_gap),this._lineFormData.attach_gap!=null&&this._lineFormData.attach_gap!==0&&(t.attach_gap=this._lineFormData.attach_gap),this._lineFormData.clearance!=null&&(t.clearance=this._lineFormData.clearance),this._lineFormData.stub_length!=null&&(t.stub_length=this._lineFormData.stub_length),this._lineFormData.route_hint&&(t.route_hint=this._lineFormData.route_hint),this._lineFormData.route_hint_last&&(t.route_hint_last=this._lineFormData.route_hint_last),this._lineFormData.waypoints&&this._lineFormData.waypoints.length>0&&(t.waypoints=this._lineFormData.waypoints),this._lineFormData.route_channels&&this._lineFormData.route_channels.length>0&&(t.route_channels=this._lineFormData.route_channels),Object.assign(t,this._buildLineStyleFields(this._lineFormData)),this._lineFormData.animations&&this._lineFormData.animations.length>0&&(t.animations=this._lineFormData.animations),this._workingConfig.msd||(this._workingConfig.msd={}),this._workingConfig.msd.overlays||(this._workingConfig.msd.overlays=[]);const i=this._editingLineId?this._workingConfig.msd.overlays.findIndex(o=>o.id===this._editingLineId):-1;if(i>=0){const o=this._workingConfig.msd.overlays[i];o._editorSelected&&(t._editorSelected=true),this._workingConfig.msd.overlays[i]=po(o,t,Cl,kl),g.debug("[MSDStudio] Updated line:",this._lineFormData.id)}else this._workingConfig.msd.overlays.push(t),g.debug("[MSDStudio] Added line:",this._lineFormData.id);e||this._closeLineForm(),this._schedulePreviewUpdate()}_saveBulkLineStyle(){const e=this._bulkEditTargetIds||[];if(e.length===0){this._closeLineForm();return}const t=this._diffStyleFields(this._buildLineStyleFields(this._lineFormData),this._buildLineStyleFields(this._bulkEditSnapshot));for(const o of["entity","state_attribute","ranges_attribute"])this._lineFormData[o]!==this._bulkEditSnapshot[o]&&(t[o]=this._lineFormData[o]||void 0);if(Object.keys(t).length===0){this._selectedLineIds=new Set,this._closeLineForm();return}const i=this._workingConfig.msd?.overlays||[];for(const o of e){const r=i.findIndex(a=>a.id===o);r<0||(i[r]=this._applyTouchedFields(i[r],t))}g.debug("[MSDStudio] Bulk-applied line style to",e.length,"lines:",Object.keys(t)),this._selectedLineIds=new Set,this._closeLineForm(),this._schedulePreviewUpdate()}_closeLineForm(){g.trace("[MSDStudio] _closeLineForm called",new Error().stack),this._showLineForm=false,this._editingLineId=null,this._bulkEditKind=null,this._bulkEditTargetIds=null,this._bulkEditSnapshot=null,this.requestUpdate()}_handleShapeFormTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&(this._shapeFormActiveSubtab=t,this.requestUpdate())}_renderShapeFormTabContent(){switch(this._shapeFormActiveSubtab){case"geometry":return this._renderShapeFormGeometry();case"style":return this._renderShapeFormStyle();case"animation":return this._renderShapeFormAnimation();default:return this._renderShapeFormGeometry()}}_renderShapeFormAnimation(){const e=this._editingShapeId||this._shapeFormData.id;return f`
            <div class="subform-field-stack">
                <lcards-form-section
                    header="Shape Animations"
                    description="Configure animations for this shape"
                    icon="mdi:animation"
                    ?expanded=${true}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${this._shapeFormData.animations||[]}
                        .cardElement=${this._getLivePreviewCardElement()}
                        .searchRootSelector=${e?`[data-overlay-id="${e}"]`:""}
                        @animations-changed=${t=>{this._shapeFormData.animations=t.detail.value,this.requestUpdate()}}
                        @refresh-targets=${()=>this.requestUpdate()}
                    ></lcards-animation-editor>
                </lcards-form-section>
            </div>
        `}_renderShapeFormGeometry(){const e=this._shapeFormData.kind;return f`
            <div class="subform-field-stack">
                <lcards-form-section header="Shape Kind" icon="mdi:shape" ?expanded=${true}>
                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{options:[{value:"polyline",label:"Polyline / Path"},{value:"rect",label:"Rectangle"},{value:"circle",label:"Circle / Ellipse"}]}}}
                        .value=${e}
                        .label=${"Kind"}
                        @value-changed=${t=>{const i=t.detail.value;this._shapeFormData={...this._shapeFormData,kind:i},i==="polyline"&&(!this._shapeFormData.points||this._shapeFormData.points.length<2)&&(this._shapeFormData.points=[[100,100],[200,100]]),this.requestUpdate()}}>
                    </ha-selector>
                </lcards-form-section>

                ${e==="polyline"?f`
                    <lcards-form-section header="Points" description="Ordered vertex list, in viewBox units" icon="mdi:vector-point" ?expanded=${true}>
                        ${(this._shapeFormData.points||[]).length>Be?f`
                            <lcards-message type="info">
                                ${(this._shapeFormData.points||[]).length} points: too many to edit here. Drag them on the canvas,
                                or edit them on the YAML tab.
                                <ha-button
                                    @click=${()=>{this._closeShapeForm(),this._activeTab=K.YAML,this.requestUpdate()}}>
                                    <ha-icon icon="mdi:code-braces" slot="start"></ha-icon>
                                    Edit in YAML
                                </ha-button>
                            </lcards-message>
                        `:(this._shapeFormData.points||[]).map((t,i)=>f`
                            <div style="display: flex; gap: 8px; align-items: center; margin-top: 8px;">
                                <span style="width: 20px; font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">${i+1}</span>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{mode:"box"}}}
                                    .value=${Array.isArray(t)?t[0]:0}
                                    .label=${"X"}
                                    @value-changed=${o=>{const r=[...this._shapeFormData.points];r[i]=[Number(o.detail.value),Array.isArray(t)?t[1]:0],this._shapeFormData={...this._shapeFormData,points:r},this.requestUpdate()}}
                                    style="flex: 1;">
                                </ha-selector>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{mode:"box"}}}
                                    .value=${Array.isArray(t)?t[1]:0}
                                    .label=${"Y"}
                                    @value-changed=${o=>{const r=[...this._shapeFormData.points];r[i]=[Array.isArray(t)?t[0]:0,Number(o.detail.value)],this._shapeFormData={...this._shapeFormData,points:r},this.requestUpdate()}}
                                    style="flex: 1;">
                                </ha-selector>
                                <ha-icon-button
                                    @click=${()=>{const o=this._shapeFormData.points.filter((r,a)=>a!==i);this._shapeFormData={...this._shapeFormData,points:o},this.requestUpdate()}}
                                    ?disabled=${(this._shapeFormData.points||[]).length<=2}
                                    .label=${"Remove point"}
                                    .path=${"M19,13H5V11H19V13Z"}>
                                </ha-icon-button>
                            </div>
                        `)}
                        ${(this._shapeFormData.points||[]).length>Be?"":f`
                        <ha-button
                            @click=${()=>{const t=[...this._shapeFormData.points||[]],i=t[t.length-1]||[100,100];t.push([Array.isArray(i)?i[0]+50:150,Array.isArray(i)?i[1]:100]),this._shapeFormData={...this._shapeFormData,points:t},this.requestUpdate()}}
                            style="margin-top: 12px;">
                            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                            Add Point
                        </ha-button>
                        `}

                        <ha-selector
                            style="margin-top: 16px; display: block;"
                            .hass=${this.hass}
                            .label=${"Closed (connect back to first point, allows fill)"}
                            .selector=${{boolean:{}}}
                            .value=${!!this._shapeFormData.closed}
                            @value-changed=${t=>{this._shapeFormData={...this._shapeFormData,closed:t.detail.value},this.requestUpdate()}}>
                        </ha-selector>
                    </lcards-form-section>
                `:f`
                    <lcards-form-section header="Position &amp; Size" icon="mdi:arrow-expand-all" ?expanded=${true}>
                        <div class="subform-columns-2">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{mode:"box"}}}
                                .value=${(this._shapeFormData.position||[0,0])[0]}
                                .label=${"X"}
                                @value-changed=${t=>{const i=[...this._shapeFormData.position||[0,0]];i[0]=Number(t.detail.value),this._shapeFormData={...this._shapeFormData,position:i},this.requestUpdate()}}>
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{mode:"box"}}}
                                .value=${(this._shapeFormData.position||[0,0])[1]}
                                .label=${"Y"}
                                @value-changed=${t=>{const i=[...this._shapeFormData.position||[0,0]];i[1]=Number(t.detail.value),this._shapeFormData={...this._shapeFormData,position:i},this.requestUpdate()}}>
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{mode:"box",min:1}}}
                                .value=${(this._shapeFormData.size||[100,60])[0]}
                                .label=${"Width"}
                                @value-changed=${t=>{const i=[...this._shapeFormData.size||[100,60]];i[0]=Number(t.detail.value),this._shapeFormData={...this._shapeFormData,size:i},this.requestUpdate()}}>
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{mode:"box",min:1}}}
                                .value=${(this._shapeFormData.size||[100,60])[1]}
                                .label=${"Height"}
                                @value-changed=${t=>{const i=[...this._shapeFormData.size||[100,60]];i[1]=Number(t.detail.value),this._shapeFormData={...this._shapeFormData,size:i},this.requestUpdate()}}>
                            </ha-selector>
                        </div>
                        <div style="margin-top: 8px; font-size: var(--ha-font-size-s); color: var(--secondary-text-color);">
                            Corner rounding, smoothing, and stroke details are on the Style tab.
                        </div>
                    </lcards-form-section>
                `}

                <lcards-form-section
                    header="Stacking Order"
                    description="Control paint order relative to other lines and controls"
                    icon="mdi:layers-outline"
                    secondary=${this._shapeFormData.z_index!=null?`Z-Index: ${this._shapeFormData.z_index} (custom)`:"Z-Index: 50 (default)"}
                    ?expanded=${this._shapeFormData.z_index!=null}>
                    <ha-input
                        type="number"
                        label="Z-Index"
                        .value=${this._shapeFormData.z_index!=null?String(this._shapeFormData.z_index):""}
                        @input=${t=>{const i=t.target.value;this._shapeFormData.z_index=i===""?null:Number(i),this.requestUpdate()}}
                        hint="Higher values paint on top. Leave blank to use the default (50, so shapes paint under lines and controls).">
                    </ha-input>
                </lcards-form-section>

                ${this._shapeFormData.kind!=="polyline"?f`
                    <lcards-form-section
                        header="Routing"
                        description="Whether routed lines go round this shape"
                        icon="mdi:sign-direction"
                        secondary=${this._shapeFormData.obstacle?"Obstacle":"Lines pass over"}
                        ?expanded=${this._shapeFormData.obstacle===true}>
                        <ha-selector
                            .hass=${this.hass}
                            .label=${"Treat as obstacle for line routing"}
                            .helper=${"When enabled, lines with route: auto go round this shape"}
                            .selector=${{boolean:{}}}
                            .value=${this._shapeFormData.obstacle===true}
                            @value-changed=${t=>{this._shapeFormData={...this._shapeFormData,obstacle:t.detail.value},this.requestUpdate()}}>
                        </ha-selector>
                    </lcards-form-section>
                `:""}

                <lcards-form-section
                    header="Editor Lock"
                    description="Prevent accidental drag/resize on the MSD Studio canvas"
                    icon="mdi:lock-outline"
                    secondary=${this._shapeFormData.locked?"Locked":"Unlocked"}
                    ?expanded=${this._shapeFormData.locked}>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Lock this overlay"}
                        .helper=${"When enabled, this overlay can't be dragged, resized, or (for polylines) have its vertices edited on the canvas. Edit it via this form or the list panel's Lock icon instead."}
                        .selector=${{boolean:{}}}
                        .value=${this._shapeFormData.locked===true}
                        @value-changed=${t=>{this._shapeFormData={...this._shapeFormData,locked:t.detail.value},this.requestUpdate()}}>
                    </ha-selector>
                </lcards-form-section>
            </div>
        `}_getShapeColorEditorAdapter(){const e=this;return{hass:this.hass,config:this._shapeFormData,_getConfigValue(t){return t.split(".").reduce((i,o)=>i?.[o],e._shapeFormData)},_setConfigValue(t,i){const o=t.split("."),r=o.pop();if(r==="__proto__"||r==="constructor"||r==="prototype")return;let a=e._shapeFormData;for(const s of o){if(s==="__proto__"||s==="constructor"||s==="prototype")return;(!a[s]||typeof a[s]!="object")&&(a[s]={}),a=a[s]}a[r]=i,e.requestUpdate()}}}_renderShapeEntityBindingSection(){const e=this._shapeFormData.entity||"",t=e&&this.hass?.states?.[e]?Object.keys(this.hass.states[e].attributes||{}).sort().map(r=>({value:r,label:r})):[],i=[...t],o=i.findIndex(r=>r.value==="brightness");return o>=0&&i.splice(o+1,0,{value:"brightness_pct",label:"brightness_pct  (auto 0–100%)"}),f`
            <ha-selector
                .hass=${this.hass}
                .selector=${{entity:{}}}
                .value=${e}
                .label=${"Entity"}
                .helper=${"Bind this shape's color and/or fill to an entity's state (optional). Leave blank for fixed colors"}
                @value-changed=${r=>{this._shapeFormData.entity=r.detail.value||"",this.requestUpdate()}}
                style="display: block; margin-bottom: 12px;">
            </ha-selector>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                <ha-selector
                    .hass=${this.hass}
                    .label=${"State Attribute"}
                    .helper=${"Match this attribute's value instead of raw entity state"}
                    .disabled=${!e}
                    .selector=${{select:{mode:"dropdown",options:[{value:"__none__",label:"(Use entity state)"},...t],custom_value:true}}}
                    .value=${this._shapeFormData.state_attribute||"__none__"}
                    @value-changed=${r=>{const a=(r.detail.value??"").trim();this._shapeFormData.state_attribute=a==="__none__"||!a?"":a,this.requestUpdate()}}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${"Range Attribute"}
                    .helper=${"Attribute compared against above:/below:/between: keys"}
                    .disabled=${!e}
                    .selector=${{select:{mode:"dropdown",options:[{value:"__none__",label:"(Use entity state)"},...i],custom_value:true}}}
                    .value=${this._shapeFormData.ranges_attribute||"__none__"}
                    @value-changed=${r=>{let a=(r.detail.value??"").trim();a==="brightness"&&(a="brightness_pct"),this._shapeFormData.ranges_attribute=a==="__none__"||!a?"":a,this.requestUpdate()}}>
                </ha-selector>
            </div>
        `}_renderShapeFormStyle(){const e=this._shapeFormData.kind,t=this._shapeFormData.style||{},i=t.dash_array||"";let o="solid";return i==="5,5"?o="dashed":i==="2,2"||i==="0,4"?o="dotted":i==="8,4,2,4"||i==="8,4,0,4"?o="dash-dot":i&&(o="custom"),f`
            <div class="subform-field-stack">
                <!-- Line Style | Shape, side by side -->
                <div class="subform-columns-2">
                    <lcards-form-section header="Line Style" description="Width, opacity and dash pattern" icon="mdi:ruler" ?expanded=${true}>
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,max:30,step:.5,mode:"slider"}}}
                            .value=${t.width??2}
                            .label=${"Width"}
                            @value-changed=${r=>{this._shapeFormData.style={...this._shapeFormData.style,width:r.detail.value},this.requestUpdate()}}
                            style="margin-top: 12px;">
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,max:1,step:.01,mode:"slider"}}}
                            .value=${t.opacity??1}
                            .label=${"Opacity"}
                            @value-changed=${r=>{this._shapeFormData.style={...this._shapeFormData.style,opacity:r.detail.value},this.requestUpdate()}}
                            style="margin-top: 12px;">
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{select:{options:[{value:"solid",label:"Solid"},{value:"dashed",label:"Dashed"},{value:"dotted",label:"Dotted"},{value:"dash-dot",label:"Dash-Dot"},{value:"custom",label:"Custom"}]}}}
                            .value=${o}
                            .label=${"Pattern"}
                            @value-changed=${r=>{const a=r.detail.value;let s=i,l=t.line_cap;a==="dashed"?s="5,5":a==="dotted"?(s="0,4",l="round"):a==="dash-dot"?(s="8,4,0,4",l="round"):a==="solid"&&(s=""),a!=="custom"&&(this._shapeFormData.style={...this._shapeFormData.style,dash_array:s,line_cap:l},this.requestUpdate())}}
                            style="margin-top: 12px;">
                        </ha-selector>

                        <!-- Dash Pattern Customization (conditional - all non-solid presets) -->
                        ${o!=="solid"?f`
                            <lcards-form-section
                                header="${o==="custom"?"Custom":"Customize"} Dash Pattern"
                                icon="mdi:dots-horizontal"
                                ?nested=${true}
                                ?expanded=${true}>

                                ${(()=>{const r=(i||"").split(",").map(c=>parseFloat(c.trim())||0),a=r[0]??5,s=r[1]??5,l=r[2]||0,d=r[3]||0;return f`
                                        <ha-selector
                                            .hass=${this.hass}
                                            .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                            .value=${a}
                                            .label=${"Dash Length"}
                                            @value-changed=${c=>{const u=c.detail.value,p=l>0?`${u},${s},${l},${d}`:`${u},${s}`;this._shapeFormData.style={...this._shapeFormData.style,dash_array:p},this.requestUpdate()}}>
                                        </ha-selector>

                                        <ha-selector
                                            .hass=${this.hass}
                                            .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                            .value=${s}
                                            .label=${"Gap Length"}
                                            @value-changed=${c=>{const u=c.detail.value,p=l>0?`${a},${u},${l},${d}`:`${a},${u}`;this._shapeFormData.style={...this._shapeFormData.style,dash_array:p},this.requestUpdate()}}
                                            style="margin-top: 12px;">
                                        </ha-selector>

                                        <ha-selector
                                            style="margin-top: 12px; display: block;"
                                            .hass=${this.hass}
                                            .label=${"Add secondary dash/gap"}
                                            .selector=${{boolean:{}}}
                                            .value=${l>0}
                                            @value-changed=${c=>{const u=c.detail.value?`${a},${s},2,2`:`${a},${s}`;this._shapeFormData.style={...this._shapeFormData.style,dash_array:u},this.requestUpdate()}}>
                                        </ha-selector>

                                        ${l>0?f`
                                            <ha-selector
                                                .hass=${this.hass}
                                                .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                                .value=${l}
                                                .label=${"Secondary Dash"}
                                                @value-changed=${c=>{const u=`${a},${s},${c.detail.value},${d}`;this._shapeFormData.style={...this._shapeFormData.style,dash_array:u},this.requestUpdate()}}
                                                style="margin-top: 12px;">
                                            </ha-selector>

                                            <ha-selector
                                                .hass=${this.hass}
                                                .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                                .value=${d}
                                                .label=${"Secondary Gap"}
                                                @value-changed=${c=>{const u=`${a},${s},${l},${c.detail.value}`;this._shapeFormData.style={...this._shapeFormData.style,dash_array:u},this.requestUpdate()}}
                                                style="margin-top: 12px;">
                                            </ha-selector>
                                        `:""}

                                        <div style="margin-top: 12px; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); font-family: monospace;">
                                            Pattern: ${l>0?`${a},${s},${l},${d}`:`${a},${s}`}
                                        </div>
                                    `})()}
                            </lcards-form-section>
                        `:""}
                    </lcards-form-section>

                    <lcards-form-section header="Shape" description="Corner and smoothing settings" icon="mdi:vector-curve" ?expanded=${true}>
                        ${e==="polyline"?f`
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"miter",label:"Miter (Sharp)"},{value:"round",label:"Round (Arc)"},{value:"bevel",label:"Bevel (Cut)"}]}}}
                                .value=${this._shapeFormData.corner_style||"round"}
                                .label=${"Corner Style"}
                                @value-changed=${r=>{this._shapeFormData={...this._shapeFormData,corner_style:r.detail.value},this.requestUpdate()}}>
                            </ha-selector>
                        `:f`
                            <div style="font-size: var(--ha-font-size-m); color: var(--secondary-text-color); margin-bottom: 8px;">
                                ${e==="rect"?"Rectangle corners: sharp or rounded.":"Corner settings not applicable to circle/ellipse."}
                            </div>
                            ${e==="rect"?f`
                                <ha-selector
                                    style="display: block; margin-bottom: 12px;"
                                    .hass=${this.hass}
                                    .label=${"Rounded Corners"}
                                    .selector=${{boolean:{}}}
                                    .value=${this._shapeFormData.corner_style==="round"}
                                    @value-changed=${r=>{this._shapeFormData={...this._shapeFormData,corner_style:r.detail.value?"round":"miter"},this.requestUpdate()}}>
                                </ha-selector>
                            `:""}

                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"butt",label:"Butt (Flat)"},{value:"round",label:"Round"},{value:"square",label:"Square (Extended)"}]}}}
                                .value=${t.line_cap||"butt"}
                                .label=${"Line Cap"}
                                helper="Shape of each dash segment's ends: set to Round for circular dots"
                                @value-changed=${r=>{this._shapeFormData.style={...this._shapeFormData.style,line_cap:r.detail.value},this.requestUpdate()}}
                                style="margin-top: 12px;">
                            </ha-selector>
                        `}

                        ${this._shapeFormData.corner_style==="round"&&e!=="circle"?f`
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,max:100,step:1,mode:"slider",unit_of_measurement:"vb"}}}
                                .value=${this._shapeFormData.corner_radius??(e==="rect"?8:34)}
                                .label=${"Corner Radius"}
                                @value-changed=${r=>{this._shapeFormData={...this._shapeFormData,corner_radius:r.detail.value},this.requestUpdate()}}
                                style="margin-top: 12px;">
                            </ha-selector>
                        `:""}

                        ${e==="polyline"&&this._shapeFormData.corner_style==="bevel"?f`
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,max:100,step:1,mode:"slider",unit_of_measurement:"vb"}}}
                                .value=${this._shapeFormData.corner_radius??34}
                                .label=${"Cut Size"}
                                @value-changed=${r=>{this._shapeFormData={...this._shapeFormData,corner_radius:r.detail.value},this.requestUpdate()}}
                                style="margin-top: 12px;">
                            </ha-selector>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,max:90,step:1,mode:"slider",unit_of_measurement:"°"}}}
                                .value=${this._shapeFormData.corner_angle??45}
                                .label=${"Cut Angle"}
                                @value-changed=${r=>{this._shapeFormData={...this._shapeFormData,corner_angle:r.detail.value},this.requestUpdate()}}
                                style="margin-top: 12px;">
                            </ha-selector>
                        `:""}

                        ${e==="polyline"?f`
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"none",label:"None"},{value:"chaikin",label:"Chaikin (Corner-cutting)"}]}}}
                                .value=${this._shapeFormData.smoothing_mode||"none"}
                                .label=${"Smoothing Mode"}
                                @value-changed=${r=>{this._shapeFormData={...this._shapeFormData,smoothing_mode:r.detail.value},this.requestUpdate()}}
                                style="margin-top: 12px;">
                            </ha-selector>

                            ${this._shapeFormData.smoothing_mode==="chaikin"?f`
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{min:1,max:5,step:1,mode:"slider"}}}
                                    .value=${this._shapeFormData.smoothing_iterations||1}
                                    .label=${"Smoothing Iterations"}
                                    @value-changed=${r=>{this._shapeFormData={...this._shapeFormData,smoothing_iterations:r.detail.value},this.requestUpdate()}}
                                    style="margin-top: 12px;">
                                </ha-selector>
                            `:""}

                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"butt",label:"Butt (Flat)"},{value:"round",label:"Round"},{value:"square",label:"Square (Extended)"}]}}}
                                .value=${t.line_cap||"butt"}
                                .label=${"Line Cap"}
                                @value-changed=${r=>{this._shapeFormData.style={...this._shapeFormData.style,line_cap:r.detail.value},this.requestUpdate()}}
                                style="margin-top: 12px;">
                            </ha-selector>

                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"miter",label:"Miter (Sharp)"},{value:"round",label:"Round"},{value:"bevel",label:"Bevel (Cut)"}]}}}
                                .value=${t.line_join||this._shapeFormData.corner_style||"miter"}
                                .label=${"Line Join"}
                                @value-changed=${r=>{this._shapeFormData.style={...this._shapeFormData.style,line_join:r.detail.value},this.requestUpdate()}}
                                style="margin-top: 12px;">
                            </ha-selector>

                            ${t.line_join==="miter"||!t.line_join&&this._shapeFormData.corner_style==="miter"?f`
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{min:1,max:20,step:.5,mode:"slider"}}}
                                    .value=${t.miter_limit||4}
                                    .label=${"Miter Limit"}
                                    @value-changed=${r=>{this._shapeFormData.style={...this._shapeFormData.style,miter_limit:r.detail.value},this.requestUpdate()}}
                                    style="margin-top: 12px;">
                                </ha-selector>
                            `:""}
                        `:""}
                    </lcards-form-section>
                </div>

                <!-- Shared entity binding for both Color and Fill below -->
                <lcards-form-section header="Entity Binding" description="Optional: powers state-based color and/or fill below" icon="mdi:target" ?expanded=${true}>
                    ${this._renderShapeEntityBindingSection()}
                </lcards-form-section>

                <lcards-form-section header="Color" description="Stroke color: fixed, or state/range keys bound to the entity above" icon="mdi:palette" ?expanded=${true}>
                    <lcards-color-section-v2
                        .editor=${this._getShapeColorEditorAdapter()}
                        .config=${this._shapeFormData}
                        .entityId=${this._shapeFormData.entity||""}
                        basePath="style.color"
                        header="Shape Color"
                        description="Fixed color, or add state/range keys to bind it to the entity above"
                        ?expanded=${true}>
                    </lcards-color-section-v2>
                </lcards-form-section>

                <lcards-form-section header="Fill" description="Only visible on closed shapes: fixed, or state/range keys bound to the same entity above" icon="mdi:format-color-fill" ?expanded=${true}>
                    <lcards-color-section-v2
                        .editor=${this._getShapeColorEditorAdapter()}
                        .config=${this._shapeFormData}
                        .entityId=${this._shapeFormData.entity||""}
                        basePath="style.fill"
                        header="Fill Color"
                        description="Fixed color, or add state/range keys to bind it to the entity above"
                        ?expanded=${true}>
                    </lcards-color-section-v2>

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{number:{min:0,max:1,step:.01,mode:"slider"}}}
                        .value=${t.fill_opacity??1}
                        .label=${"Fill Opacity"}
                        @value-changed=${r=>{this._shapeFormData.style={...this._shapeFormData.style,fill_opacity:r.detail.value},this.requestUpdate()}}
                        style="margin-top: 12px;">
                    </ha-selector>
                </lcards-form-section>
            </div>
        `}_renderShapeFormDialog(){const e=this._bulkEditKind==="shape"&&this._bulkEditTargetIds!==null,t=!!this._editingShapeId,i=e?`Bulk Edit Style: ${this._bulkEditTargetIds?.length} shapes selected`:t?`Edit Shape: ${this._shapeFormData.id}`:"Add Shape";return f`
            <ha-dialog
                class="subform-dialog"
                open
                @closed=${o=>{o.stopPropagation(),o.target===o.currentTarget&&this._closeShapeForm()}}
                .headerTitle=${i}
                prevent-scrim-close>

                <div class="subform-layout">
                    <div class="subform-config">
                        ${e?f`
                            <lcards-message type="info" style="margin-bottom: 12px;">
                                Only fields you change below are applied; untouched fields are left as-is on each of the ${this._bulkEditTargetIds?.length} selected shapes.
                            </lcards-message>
                        `:f`
                            <ha-tab-group @wa-tab-show=${this._handleShapeFormTabChange} class="subform-tabs">
                                <ha-tab-group-tab value="geometry" ?active=${this._shapeFormActiveSubtab==="geometry"}>Geometry</ha-tab-group-tab>
                                <ha-tab-group-tab value="style" ?active=${this._shapeFormActiveSubtab==="style"}>Style</ha-tab-group-tab>
                                <ha-tab-group-tab value="animation" ?active=${this._shapeFormActiveSubtab==="animation"}>Animation</ha-tab-group-tab>
                            </ha-tab-group>
                        `}

                        <div class="subform-tab-content">
                            ${e?this._renderShapeFormStyle():this._renderShapeFormTabContent()}
                        </div>
                    </div>

                    <div class="subform-preview padded">
                        <div class="subform-preview-label">Live Preview</div>
                        ${this._renderShapeStylePreviewVertical()}
                    </div>
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" @click=${this._closeShapeForm} appearance="plain">
                        <ha-icon icon="mdi:close" slot="start"></ha-icon>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" @click=${()=>e?this._saveBulkShapeStyle():this._saveShape()}>
                        <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
                        ${e?"Apply to Selected":"Save"}
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_handleWaypointDragStart(e,t){g.trace("[MSDStudio] Waypoint drag start:",t),this._draggedWaypointIndex=t,e.dataTransfer&&(e.dataTransfer.effectAllowed="move"),e.dataTransfer?.setData("text/plain",String(t)),this.requestUpdate()}_handleWaypointDragEnd(e){g.trace("[MSDStudio] Waypoint drag end"),this._draggedWaypointIndex=null,this.requestUpdate()}_handleWaypointDragOver(e,t){e.preventDefault(),e.dataTransfer&&(e.dataTransfer.dropEffect="move"),!(this._draggedWaypointIndex===null||this._draggedWaypointIndex===t)&&g.trace("[MSDStudio] Waypoint drag over:",t)}_handleWaypointDrop(e,t){g.trace("[MSDStudio] Waypoint drop at:",t),e.preventDefault(),e.stopPropagation();const i=this._draggedWaypointIndex;if(i===null||i===t){g.trace("[MSDStudio] Drop ignored - same position");return}const o=[...this._lineFormData.waypoints],[r]=o.splice(i,1);o.splice(t,0,r),this._lineFormData={...this._lineFormData,waypoints:o},this._draggedWaypointIndex=null,g.trace("[MSDStudio] Waypoints reordered"),this._schedulePreviewUpdate(),this.requestUpdate()}_handleLineFormTabChange(e){e.stopPropagation();const t=e.target.activeTab?.getAttribute("value");t&&(this._lineFormActiveSubtab=t,this.requestUpdate())}async _deleteLine(e){if(!await this._showConfirmDialog("Delete Line",`Delete line "${e.id}"?`))return;const t=this._workingConfig.msd?.overlays||[],i=t.findIndex(o=>o.id===e.id);i>=0&&(t.splice(i,1),g.debug("[MSDStudio] Deleted line:",e.id),this.requestUpdate(),this._schedulePreviewUpdate())}_highlightLineInPreview(e){g.debug("[MSDStudio] Highlight line:",e.id),this._highlightedLine=e.id,this._debugSettings={...this._debugSettings,line_paths:true,highlighted_line:e.id},this._schedulePreviewUpdate(),this.requestUpdate(),setTimeout(()=>{this._highlightedLine=null;const{highlighted_line:t,...i}=this._debugSettings;this._debugSettings=i,this._schedulePreviewUpdate(),this.requestUpdate()},2500)}_openLineFormWithConnection(e,t){this._openLineForm(),this._lineFormData.anchor=e.id,this._lineFormData.attach_to=t.id,e.point&&(this._lineFormData.anchor_side=this._convertPointToSide(e.point)),t.point&&(this._lineFormData.attach_side=this._convertPointToSide(t.point)),this.requestUpdate()}_convertPointToSide(e){return new Set(["top-left","top","top-right","left","center","right","bottom-left","bottom","bottom-right"]).has(e)||/^vertex\d+$/.test(e||"")?e:"center"}_handleConnectLineClick(e){const t=e.target.closest("[data-connection-type]");if(!t){g.debug("[MSDStudio] Connect line click on non-connection element");return}const i={type:t.dataset.connectionType,id:t.dataset.connectionId,point:t.dataset.connectionPoint||null,gap:0};this._connectLineState.source?(g.debug("[MSDStudio] Connect line target set:",i),this._openLineFormWithConnection(this._connectLineState.source,i),this._clearConnectLineState()):(this._connectLineState.source=i,g.debug("[MSDStudio] Connect line source set:",i),this.requestUpdate())}_clearConnectLineState(){this._connectLineState={source:null,tempLineElement:null},this._activeMode=T.VIEW,this.requestUpdate()}_renderLineFormDialog(){const e=this._bulkEditKind==="line"&&this._bulkEditTargetIds!==null,t=!!this._editingLineId,i=e?`Bulk Edit Style: ${this._bulkEditTargetIds?.length} lines selected`:t?`Edit Line: ${this._lineFormData.id}`:"Add Line";return f`
            <ha-dialog
                class="subform-dialog"
                open
                @closed=${o=>{o.stopPropagation(),o.target===o.currentTarget&&this._closeLineForm()}}
                .headerTitle=${i}
                prevent-scrim-close>

                <!-- Split Layout: Content Left, Preview Right -->
                <div class="subform-layout">

                    <!-- Left Panel: Tabs and Content -->
                    <div class="subform-config">
                        ${e?f`
                            <lcards-message type="info" style="margin-bottom: 12px;">
                                Only fields you change below are applied; untouched fields are left as-is on each of the ${this._bulkEditTargetIds?.length} selected lines.
                            </lcards-message>
                        `:f`
                            <!-- Subtabs -->
                            <ha-tab-group @wa-tab-show=${this._handleLineFormTabChange} class="subform-tabs">
                                <ha-tab-group-tab value="basic" ?active=${this._lineFormActiveSubtab==="basic"}>Basic</ha-tab-group-tab>
                                <ha-tab-group-tab value="style" ?active=${this._lineFormActiveSubtab==="style"}>Style</ha-tab-group-tab>
                                <ha-tab-group-tab value="markers" ?active=${this._lineFormActiveSubtab==="markers"}>Markers</ha-tab-group-tab>
                                <ha-tab-group-tab value="animation" ?active=${this._lineFormActiveSubtab==="animation"}>Animation</ha-tab-group-tab>
                                <ha-tab-group-tab value="routing" ?active=${this._lineFormActiveSubtab==="routing"}>Routing</ha-tab-group-tab>
                            </ha-tab-group>
                        `}

                        <!-- Scrollable Content -->
                        <div class="subform-tab-content">
                            ${e?this._renderLineFormStyle():this._renderLineFormTabContent()}
                        </div>
                    </div>

                    <!-- Right Panel: Vertical Line Preview -->
                    <div class="subform-preview padded">
                        <div class="subform-preview-label">Live Preview</div>
                        ${this._renderLineStylePreviewVertical()}
                    </div>
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" @click=${this._closeLineForm} appearance="plain">
                        <ha-icon icon="mdi:close" slot="start"></ha-icon>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" @click=${()=>e?this._saveBulkLineStyle():this._saveLine()}>
                        <ha-icon icon="mdi:content-save" slot="start"></ha-icon>
                        ${e?"Apply to Selected":"Save"}
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `}_renderLineFormTabContent(){switch(this._lineFormActiveSubtab){case"basic":return this._renderLineFormBasic();case"style":return this._renderLineFormStyle();case"markers":return this._renderLineFormMarkers();case"routing":return this._renderLineFormRouting();case"animation":return this._renderLineFormAnimation();default:return this._renderLineFormBasic()}}_renderLineFormBasic(){const e=this._workingConfig.msd?.anchors||{},t=this._getBaseSvgAnchors(),i=[...this._getControlOverlays(),...this._getShapeOverlays()],o=Object.keys(e).map(l=>({value:l,label:`Anchor: ${l}`})),r=Object.keys(t).map(l=>({value:l,label:`Base SVG: ${l}`})),a=i.map(l=>({value:l.id,label:`Overlay: ${l.id} (${l.type})`})),s=[...o,...r,...a];return this._isOverlayId(this._lineFormData.anchor),this._isOverlayId(this._lineFormData.attach_to),this._getRoutingModeInfo(this._lineFormData.route||"auto"),f`
            <div class="subform-field-stack">
                <!-- Line ID -->
                <ha-input
                    label="Line ID"
                    .value=${this._lineFormData.id}
                    @input=${l=>{this._lineFormData.id=l.target.value,this.requestUpdate()}}
                    required
                    hint="Unique identifier for this line">
                </ha-input>

                <!-- Horizontal Source → Target Layout -->
                <div class="line-connection-flow">
                    <!-- Source Column -->
                    <lcards-form-section
                        header="Source (Anchor)"
                        description="Starting point for the line"
                        icon="mdi:ray-start"
                        class="connection-source"
                        ?expanded=${true}>

                        <div class="subform-field-stack">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",custom_value:s.length>=10,options:s}}}
                                .value=${this._lineFormData.anchor}
                                .label=${"Select Anchor or Overlay"}
                                @value-changed=${l=>{this._lineFormData.anchor=l.detail.value,this.requestUpdate()}}>
                            </ha-selector>

                            <div class="subform-row-aside">
                                <lcards-position-picker
                                    .value=${this._lineFormData.anchor_side||"center"}
                                    .label=${"Anchor Side"}
                                    .helper=${"Select attachment point on the source"}
                                    @value-changed=${l=>{const d={"top-center":"top","bottom-center":"bottom","center-left":"left","center-right":"right"};this._lineFormData.anchor_side=d[l.detail.value]||l.detail.value,this.requestUpdate()}}>
                                </lcards-position-picker>

                                <ha-input
                                    style="width: 100%; box-sizing: border-box;"
                                    type="number"
                                    label="Gap (vb units)"
                                    .value=${String(this._lineFormData.anchor_gap||0)}
                                    @input=${l=>{this._lineFormData.anchor_gap=Number(l.target.value),this.requestUpdate()}}
                                    hint="Distance from point">
                                </ha-input>
                            </div>
                        </div>
                    </lcards-form-section>

                    <!-- Flow Arrow -->
                    <div class="connection-arrow">
                        <ha-icon icon="mdi:arrow-right-thick"></ha-icon>
                    </div>

                    <!-- Target Column -->
                    <lcards-form-section
                        header="Target (Attach To)"
                        description="Ending point for the line"
                        icon="mdi:ray-end"
                        class="connection-target"
                        ?expanded=${true}>

                        <div class="subform-field-stack">
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{mode:"dropdown",custom_value:s.length>=10,options:s}}}
                                .value=${this._lineFormData.attach_to}
                                .label=${"Select Anchor or Overlay"}
                                @value-changed=${l=>{this._lineFormData.attach_to=l.detail.value,this.requestUpdate()}}>
                            </ha-selector>

                            <div class="subform-row-aside">
                                <lcards-position-picker
                                    .value=${this._lineFormData.attach_side||"center"}
                                    .label=${"Attach Side"}
                                    .helper=${"Select attachment point on the target"}
                                    @value-changed=${l=>{const d={"top-center":"top","bottom-center":"bottom","center-left":"left","center-right":"right"};this._lineFormData.attach_side=d[l.detail.value]||l.detail.value,this.requestUpdate()}}>
                                </lcards-position-picker>

                                <ha-input
                                    style="width: 100%; box-sizing: border-box;"
                                    type="number"
                                    label="Gap (vb units)"
                                    .value=${String(this._lineFormData.attach_gap||0)}
                                    @input=${l=>{this._lineFormData.attach_gap=Number(l.target.value),this.requestUpdate()}}
                                    hint="Distance from point">
                                </ha-input>
                            </div>
                        </div>
                    </lcards-form-section>
                </div>

                <lcards-form-section
                    header="Stacking Order"
                    description="Control paint order relative to other lines and controls"
                    icon="mdi:layers-outline"
                    secondary=${this._lineFormData.z_index!=null?`Z-Index: ${this._lineFormData.z_index} (custom)`:"Z-Index: 100 (default)"}
                    ?expanded=${this._lineFormData.z_index!=null}>
                    <ha-input
                        type="number"
                        label="Z-Index"
                        .value=${this._lineFormData.z_index!=null?String(this._lineFormData.z_index):""}
                        @input=${l=>{const d=l.target.value;this._lineFormData.z_index=d===""?null:Number(d),this.requestUpdate()}}
                        hint="Higher values paint on top. Leave blank to use the default (100, so lines paint under controls).">
                    </ha-input>
                </lcards-form-section>
            </div>
        `}_renderLineFormRouting(){const e=this._lineFormData.route||"auto",t={direct:{icon:"mdi:vector-line",title:"Direct",description:"Straight line from source to target"},angled:{icon:"mdi:vector-polyline",title:"Angled",description:"A short straight stub out of the start side (and into the end side when one is set), then one straight run at any angle. No pathfinding. Set the start side so the stub leaves the label toward the part."},manual:{icon:"mdi:map-marker-path",title:"Manual",description:"Draw custom path through explicit waypoints"},auto:{icon:"mdi:routes",title:"Auto",description:"Full pathfinding: obstacle avoidance, trunk bundling with nearby lines, and crossing avoidance, always, whether or not obstacles/channels are present"},manhattan:{icon:"mdi:vector-polyline",title:"Manhattan (Advanced)",description:"A fixed single-bend elbow shape: no pathfinding, no obstacle avoidance, no bundling, no crossing avoidance. The cheap, fully predictable opt-out from Auto."},grid:{icon:"mdi:grid",title:"Grid (Advanced)",description:"Same full pathfinding as Auto: obstacle avoidance, bundling, crossing avoidance, but skips the extra local-search refinement pass Auto/Smart adds on top."}},i=t[e]||t.auto;let o="";if(e==="auto"){const r=this._getControlOverlays().some(s=>s.obstacle===true);this._lineFormData.route_channels&&this._lineFormData.route_channels.length>0?o="This line routes through its configured channel(s).":r?o="Obstacles are present on this card, so this line will avoid them.":o="No obstacles or channels on this card: a direct path with no avoidance needed. Still bundles with nearby parallel lines and avoids crossing them."}return f`
            <div class="subform-field-stack">
                <!-- Routing Mode -->
                <lcards-form-section
                    header="Routing Mode"
                    description="How the line is drawn between points"
                    icon="mdi:routes"
                    ?expanded=${true}>

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{mode:"dropdown",options:[{value:"auto",label:"Auto (Recommended)"},{value:"direct",label:"Direct (Straight line)"},{value:"angled",label:"Angled (Side stub, then straight)"},{value:"manual",label:"Manual (Custom waypoints)"},{value:"manhattan",label:"Manhattan (Advanced: opt out of bundling)"},{value:"grid",label:"Grid (Advanced: skip refinement pass)"}]}}}
                        .value=${e}
                        .label=${"Route"}
                        @value-changed=${r=>{this._lineFormData.route=r.detail.value,this.requestUpdate()}}>
                    </ha-selector>

                    <!-- Info Panel -->
                    <lcards-message
                        type="info"
                        .title=${i.title}
                        .message=${i.description}
                        style="margin-top: 12px;">
                    </lcards-message>

                    ${e==="auto"?f`
                        <lcards-message
                            type="tip"
                            .title=${"What this line will do"}
                            .message=${o}>
                        </lcards-message>
                    `:""}

                    ${e==="manhattan"?f`
                        <lcards-message
                            type="warning"
                            .title=${"Opting out of bundling and crossing avoidance"}
                            .message=${"This line won't bundle with nearby parallel lines, won't avoid obstacles, and won't avoid crossing other lines. Its geometry still registers, so other Auto/Smart/Grid lines can bundle alongside it or avoid crossing it."}>
                        </lcards-message>
                    `:""}

                    ${e==="grid"?f`
                        <lcards-message
                            type="tip"
                            .title=${"What this line will do"}
                            .message=${"Same bundling, crossing avoidance, and obstacle avoidance as Auto, just without the extra refinement pass. Rarely needed; use Auto unless you have a specific reason to skip refinement."}>
                        </lcards-message>
                    `:""}

                    ${e==="auto"||e==="direct"||e==="angled"?f`
                        <ha-button
                            @click=${()=>this._convertLineToManual(this._lineFormData.id)}
                            size="s">
                            <ha-icon icon="mdi:content-save-edit" slot="start"></ha-icon>
                            Freeze to Manual Mode
                        </ha-button>
                        <div class="hint">
                            Convert current auto-routed path to manual waypoints
                        </div>
                    `:""}
                </lcards-form-section>

                ${this._lineApplies("route_hint")?f`
                    <!-- Routing Hints: auto, smart, grid and manhattan follow them (x-ui-hints.when) -->
                    <lcards-form-section
                        header="Flow Direction Preferences"
                        description="Hint the router to prefer horizontal or vertical segments"
                        icon="mdi:arrow-decision"
                        ?expanded=${false}>

                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{select:{options:[{value:"",label:"Auto (No preference)"},{value:"xy",label:"Horizontal First (xy)"},{value:"yx",label:"Vertical First (yx)"}]}}}
                            .value=${this._lineFormData.route_hint||""}
                            .label=${"Initial Direction"}
                            helper="xy = horizontal then vertical, yx = vertical then horizontal"
                            @value-changed=${r=>{const a=r.detail.value;a===""?delete this._lineFormData.route_hint:this._lineFormData.route_hint=a,this.requestUpdate()}}>
                        </ha-selector>

                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{select:{options:[{value:"",label:"Auto (No preference)"},{value:"xy",label:"Horizontal Last (xy)"},{value:"yx",label:"Vertical Last (yx)"}]}}}
                            .value=${this._lineFormData.route_hint_last||""}
                            .label=${"Final Direction"}
                            helper="xy = horizontal then vertical, yx = vertical then horizontal"
                            @value-changed=${r=>{const a=r.detail.value;a===""?delete this._lineFormData.route_hint_last:this._lineFormData.route_hint_last=a,this.requestUpdate()}}
                            style="margin-top: 12px;">
                        </ha-selector>
                    </lcards-form-section>
                `:""}

                <!-- Manual Waypoints -->
                ${this._lineFormData.route==="manual"?f`
                        <lcards-form-section
                            header="Waypoints"
                            description="Define explicit path coordinates"
                            icon="mdi:map-marker-path"
                            ?expanded=${true}>

                            <!-- Waypoint List -->
                            <div style="margin-bottom: 12px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                    <span style="font-weight: var(--ha-font-weight-medium);">Waypoints (${(this._lineFormData.waypoints||[]).length})</span>
                                    <ha-button
                                        @click=${()=>{this._lineFormData.waypoints||(this._lineFormData.waypoints=[]);const r=this._workingConfig.msd?.view_box||this._extractedViewBox||[0,0,1920,1080],a=r[0]+r[2]/2,s=r[1]+r[3]/2;this._lineFormData.waypoints.push([a,s]),this._waypointEditingLineId=this._lineFormData.id,this._showWaypointMarkers=true,this.requestUpdate()}}
                                        size="s">
                                        <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                                        Add Waypoint
                                    </ha-button>
                                </div>

                                ${(this._lineFormData.waypoints||[]).length>0?f`
                                    <div style="display: flex; flex-direction: column; gap: 8px;">
                                        ${(this._lineFormData.waypoints||[]).map((r,a)=>f`
                                            <div style="
                                                display: flex;
                                                align-items: center;
                                                gap: 12px;
                                                padding: 12px;
                                                background: var(--card-background-color);
                                                border-radius: 42px;
                                                border: 1px solid ${this._draggedWaypointIndex===a?"var(--primary-color)":"var(--divider-color)"};
                                                opacity: ${this._draggedWaypointIndex===a?"0.5":"1"};
                                                transition: opacity 0.2s, border-color 0.2s;
                                                cursor: ${this._draggedWaypointIndex===a?"grabbing":"grab"};
                                            "
                                            draggable="true"
                                            @dragstart=${s=>this._handleWaypointDragStart(s,a)}
                                            @dragend=${s=>this._handleWaypointDragEnd(s)}
                                            @dragover=${s=>this._handleWaypointDragOver(s,a)}
                                            @drop=${s=>this._handleWaypointDrop(s,a)}>
                                                <!-- Drag Handle -->
                                                <ha-icon
                                                    icon="mdi:drag-vertical"
                                                    style="
                                                        --mdc-icon-size: 20px;
                                                        color: var(--secondary-text-color);
                                                        flex-shrink: 0;
                                                    "
                                                    title="Drag to reorder">
                                                </ha-icon>

                                                <!-- Index Badge -->
                                                <div style="
                                                    min-width: 28px;
                                                    height: 28px;
                                                    display: flex;
                                                    align-items: center;
                                                    justify-content: center;
                                                    font-weight: var(--ha-font-weight-medium);
                                                    font-size: var(--ha-font-size-m);
                                                    color: white;
                                                    background: var(--primary-color);
                                                    border-radius: 50%;
                                                    flex-shrink: 0;
                                                ">${a+1}</div>

                                                <!-- Waypoint Content (Coordinates or Named Anchor) -->
                                                ${typeof r=="string"?f`
                                                    <!-- Named Anchor -->
                                                    <ha-input
                                                        label="Anchor"
                                                        .value=${r}
                                                        @input=${s=>{this._lineFormData.waypoints[a]=s.target.value,this._schedulePreviewUpdate(),this.requestUpdate()}}
                                                        style="flex: 1; min-width: 120px;">
                                                    </ha-input>
                                                `:f`
                                                    <!-- Coordinates -->
                                                    <div style="flex: 1; display: flex; gap: 8px; min-width: 0;">
                                                        <ha-input
                                                            type="number"
                                                            label="X"
                                                            .value=${String(r[0]||0)}
                                                            @input=${s=>{this._lineFormData.waypoints[a][0]=this._roundToPrecision(Number(s.target.value)),this._schedulePreviewUpdate(),this.requestUpdate()}}
                                                            style="flex: 1; min-width: 80px;">
                                                        </ha-input>
                                                        <ha-input
                                                            type="number"
                                                            label="Y"
                                                            .value=${String(r[1]||0)}
                                                            @input=${s=>{this._lineFormData.waypoints[a][1]=this._roundToPrecision(Number(s.target.value)),this._schedulePreviewUpdate(),this.requestUpdate()}}
                                                            style="flex: 1; min-width: 80px;">
                                                        </ha-input>
                                                        <ha-input
                                                            type="number"
                                                            label=${this._lineFormData.corner_style==="bevel"?"Cut Size":"Radius"}
                                                            .value=${String(r[2]??"")}
                                                            @input=${s=>{const l=s.target.value,d=this._lineFormData.waypoints[a];if(l==="")d.length>=3&&d.splice(2,d.length-2);else{const c=Math.max(0,this._roundToPrecision(Number(l)));d.length>=3?d[2]=c:d.push(c)}this._schedulePreviewUpdate(),this.requestUpdate()}}
                                                            style="flex: 0.8; min-width: 70px;"
                                                            title="Overrides this corner's ${this._lineFormData.corner_style==="bevel"?"cut size":"radius"}. Blank inherits the line default (${this._lineFormData.corner_radius??34})">
                                                        </ha-input>
                                                    </div>
                                                `}

                                                <!-- Toggle Type Button -->
                                                <ha-icon-button
                                                    @click=${()=>{if(typeof r=="string"){const s=this._workingConfig.msd?.view_box||this._extractedViewBox||[0,0,1920,1080];this._lineFormData.waypoints[a]=[s[0]+s[2]/2,s[1]+s[3]/2]}else this._lineFormData.waypoints[a]="";this._schedulePreviewUpdate(),this.requestUpdate()}}
                                                    .label=${typeof r=="string"?"Switch to coordinates":"Switch to anchor"}
                                                    style="flex-shrink: 0;">
                                                    <ha-icon icon="${typeof r=="string"?"mdi:map-marker-outline":"mdi:crosshairs-gps"}"></ha-icon>
                                                </ha-icon-button>

                                                <!-- Delete Button -->
                                                <ha-icon-button
                                                    @click=${()=>{this._lineFormData.waypoints.splice(a,1),this._schedulePreviewUpdate(),this.requestUpdate()}}
                                                    .label=${"Delete waypoint"}
                                                    style="flex-shrink: 0;">
                                                    <ha-icon icon="mdi:delete"></ha-icon>
                                                </ha-icon-button>
                                            </div>
                                        `)}
                                    </div>
                                `:f`
                                    <div style="padding: 16px; text-align: center; color: var(--secondary-text-color); font-size: 0.875rem; border: 1px dashed var(--divider-color); border-radius: 12px;">
                                        No waypoints defined. Click "Add Waypoint" to begin.
                                    </div>
                                `}
                            </div>

                        </lcards-form-section>
                    `:""}

                    <!-- Channel Routing (only for auto/direct modes) -->
                    ${e!=="manual"?this._renderChannelRoutingOptions():""}

                    <!-- Auto Routing: Clearance -->
                    ${e==="auto"?f`
                        <lcards-form-section
                            header="Advanced Options"
                            description="Fine-tune pathfinding behavior"
                            icon="mdi:cog"
                            ?expanded=${false}>

                            <ha-input
                                type="number"
                                label="Clearance (vb units)"
                                .value=${String(this._lineFormData.clearance||"")}
                                @input=${r=>{const a=r.target.value;a===""?delete this._lineFormData.clearance:this._lineFormData.clearance=Number(a),this.requestUpdate()}}
                                hint="Minimum distance from obstacles, vb units (leave empty for default: 8)"
                                style="width: 100%;">
                            </ha-input>

                            <ha-input
                                type="number"
                                label="Stub Length (vb units)"
                                .value=${String(this._lineFormData.stub_length??"")}
                                @input=${r=>{const a=r.target.value;a===""?delete this._lineFormData.stub_length:this._lineFormData.stub_length=Number(a),this.requestUpdate()}}
                                hint="Overrides the mandatory departure/arrival stub length (leave empty to use the router's own auto/forced resolution: see Corner Size Mode on the Style tab). Going below one grid cell risks re-triggering an internal same-cell short-circuit; check window.lcards.debug.msd.routing.inspect(id).meta.debug for the router's resolved value first."
                                style="width: 100%; margin-top: 12px;">
                            </ha-input>

                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{number:{min:0,max:20,step:1,mode:"slider"}}}
                                .value=${this._lineFormData.corner_room_weight??4}
                                .label=${"Corner Room Weight"}
                                @value-changed=${r=>{this._lineFormData.corner_room_weight=r.detail.value,this.requestUpdate()}}
                                helper="How hard this line fights to keep its full Corner Radius when a tight detour would otherwise squash it: 0 = never bend the route for it (this line opts out), higher = more willing to accept a longer or more-bent route to keep corners full. Card-wide default is 4; a line with a small custom Corner Radius may need a higher value for a similar effect."
                                style="margin-top: 12px;">
                            </ha-selector>
                        </lcards-form-section>
                    `:""}
            </div>
        `}_getLineColorEditorAdapter(){const e=this;return{hass:this.hass,config:this._lineFormData,_getConfigValue(t){return t.split(".").reduce((i,o)=>i?.[o],e._lineFormData)},_setConfigValue(t,i){const o=t.split("."),r=o.pop();if(r==="__proto__"||r==="constructor"||r==="prototype")return;let a=e._lineFormData;for(const s of o){if(s==="__proto__"||s==="constructor"||s==="prototype")return;(!a[s]||typeof a[s]!="object")&&(a[s]={}),a=a[s]}a[r]=i,e.requestUpdate()}}}_renderLineColorSection(){const e=this._lineFormData.entity||"",t=e&&this.hass?.states?.[e]?Object.keys(this.hass.states[e].attributes||{}).sort().map(r=>({value:r,label:r})):[],i=[...t],o=i.findIndex(r=>r.value==="brightness");return o>=0&&i.splice(o+1,0,{value:"brightness_pct",label:"brightness_pct  (auto 0–100%)"}),f`
            <div style="margin-bottom: 12px;">
                <ha-selector
                    .hass=${this.hass}
                    .selector=${{entity:{}}}
                    .value=${e}
                    .label=${"Entity"}
                    .helper=${"Bind this line's color to an entity's state (optional). Leave blank for a fixed color"}
                    @value-changed=${r=>{this._lineFormData.entity=r.detail.value||"",this.requestUpdate()}}
                    style="display: block; margin-bottom: 12px;">
                </ha-selector>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"State Attribute"}
                        .helper=${"Match this attribute's value instead of raw entity state"}
                        .disabled=${!e}
                        .selector=${{select:{mode:"dropdown",options:[{value:"__none__",label:"(Use entity state)"},...t],custom_value:true}}}
                        .value=${this._lineFormData.state_attribute||"__none__"}
                        @value-changed=${r=>{const a=(r.detail.value??"").trim();this._lineFormData.state_attribute=a==="__none__"||!a?"":a,this.requestUpdate()}}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${"Range Attribute"}
                        .helper=${"Attribute compared against above:/below:/between: keys"}
                        .disabled=${!e}
                        .selector=${{select:{mode:"dropdown",options:[{value:"__none__",label:"(Use entity state)"},...i],custom_value:true}}}
                        .value=${this._lineFormData.ranges_attribute||"__none__"}
                        @value-changed=${r=>{let a=(r.detail.value??"").trim();a==="brightness"&&(a="brightness_pct"),this._lineFormData.ranges_attribute=a==="__none__"||!a?"":a,this.requestUpdate()}}>
                    </ha-selector>
                </div>

                <lcards-color-section-v2
                    .editor=${this._getLineColorEditorAdapter()}
                    .config=${this._lineFormData}
                    .entityId=${e}
                    basePath="style.color"
                    header="Line Color"
                    description="Fixed color, or add state/range keys to bind it to the entity above"
                    ?expanded=${true}>
                </lcards-color-section-v2>
            </div>
        `}_renderMarkerColorField(e,t,i){const o=this._lineFormData.style?.[e]||{},r=o[t]==="match_line";return f`
            <div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
                    <div style="font-size: var(--ha-font-size-m); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color);">${i}</div>
                    <ha-switch
                        .checked=${r}
                        @change=${a=>{this._lineFormData.style={...this._lineFormData.style,[e]:{...this._lineFormData.style[e],[t]:a.target.checked?"match_line":""}},this.requestUpdate()}}>Match Line Color</ha-switch>
                </div>
                ${r?"":f`
                    <lcards-color-picker
                        .hass=${this.hass}
                        .value=${o[t]||""}
                        ?showPreview=${true}
                        @value-changed=${a=>{this._lineFormData.style={...this._lineFormData.style,[e]:{...this._lineFormData.style[e],[t]:a.detail.value}},this.requestUpdate()}}>
                    </lcards-color-picker>
                `}
            </div>
        `}_renderMarkerAlignField(e){const t=this._lineFormData.style?.[e]||{};return["arrow","triangle","diamond","rect","square"].includes(t.type)?f`
            <ha-selector
                style="display: block; margin-top: 12px;"
                .hass=${this.hass}
                .selector=${{select:{mode:"dropdown",options:[{value:"center",label:"Center (default)"},{value:"edge",label:"Edge (projects past line end; hides thick-line overshoot)"}]}}}
                .value=${t.align==="edge"?"edge":"center"}
                .label=${"Attach Point"}
                .helper=${"Edge hides thick-line overshoot but extends past the anchor point; use Center if the marker must land exactly on it"}
                @value-changed=${i=>{this._lineFormData.style={...this._lineFormData.style,[e]:{...this._lineFormData.style[e],align:i.detail.value}},this.requestUpdate()}}>
            </ha-selector>
        `:""}_renderLineFormMarkers(){return f`
            <div class="subform-field-stack">
                <!-- Start/End Marker side-by-side (independent/parallel settings, see Phase 6.5) -->
                <div class="subform-columns-2">
                <lcards-form-section
                    header="Start Marker"
                    description="Marker at the beginning of the line"
                    icon="mdi:map-marker-plus"
                    ?expanded=${true}>

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{mode:"dropdown",options:[{value:"none",label:"None"},{value:"arrow",label:"Arrow"},{value:"dot",label:"Dot"},{value:"diamond",label:"Diamond"},{value:"line",label:"Line (Orthogonal)"},{value:"rect",label:"Rectangle"}]}}}
                        .value=${this._lineFormData.style?.marker_start?.type||"none"}
                        .label=${"Type"}
                        @value-changed=${e=>{const t=e.detail.value;if(t==="none"){const{marker_start:i,...o}=this._lineFormData.style||{};this._lineFormData.style=o}else{const i=this._lineFormData.style?.marker_start?.size??10;this._lineFormData.style={...this._lineFormData.style,marker_start:{type:t,size:i}}}this.requestUpdate()}}>
                    </ha-selector>

                    ${this._lineFormData.style?.marker_start?.type&&this._lineFormData.style.marker_start.type!=="none"?f`
                        <ha-input
                            type="number"
                            label="Size (vb units)"
                            .value=${String(this._lineFormData.style.marker_start.size??10)}
                            step="1"
                            min="1"
                            style="margin-top: 12px;"
                            @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_start:{...this._lineFormData.style.marker_start,size:Number(e.target.value)||10}},this.requestUpdate()}}>
                        </ha-input>

                        ${this._lineFormData.style.marker_start.type==="rect"?f`
                            <ha-selector
                                style="display: block; margin-top: 12px;"
                                .hass=${this.hass}
                                .label=${"Filled"}
                                .selector=${{boolean:{}}}
                                .value=${this._lineFormData.style.marker_start.filled===true}
                                @value-changed=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_start:{...this._lineFormData.style.marker_start,filled:e.detail.value}},this.requestUpdate()}}>
                            </ha-selector>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px;">
                                <ha-input
                                    type="number"
                                    label="Width (vb units)"
                                    .value=${String(this._lineFormData.style.marker_start.width??this._lineFormData.style.marker_start.size??10)}
                                    step="1"
                                    min="1"
                                    @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_start:{...this._lineFormData.style.marker_start,width:Number(e.target.value)||10}},this.requestUpdate()}}>
                                </ha-input>
                                <ha-input
                                    type="number"
                                    label="Height (vb units)"
                                    .value=${String(this._lineFormData.style.marker_start.height??this._lineFormData.style.marker_start.size??10)}
                                    step="1"
                                    min="1"
                                    @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_start:{...this._lineFormData.style.marker_start,height:Number(e.target.value)||10}},this.requestUpdate()}}>
                                </ha-input>
                            </div>
                        `:""}

                        ${this._renderMarkerAlignField("marker_start")}

                        <div style="margin-top: 12px;">
                            ${this._renderMarkerColorField("marker_start","fill","Fill Color")}
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 120px; gap: 12px; margin-top: 12px;">
                            ${this._renderMarkerColorField("marker_start","stroke","Stroke Color")}

                            <ha-input
                                type="number"
                                label="Stroke Width"
                                .value=${String(this._lineFormData.style.marker_start.stroke_width||0)}
                                @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_start:{...this._lineFormData.style.marker_start,stroke_width:Number(e.target.value)||0}},this.requestUpdate()}}>
                            </ha-input>
                        </div>
                    `:""}
                </lcards-form-section>

                <lcards-form-section
                    header="End Marker"
                    description="Marker at the end of the line"
                    icon="mdi:map-marker-check"
                    ?expanded=${true}>

                    <ha-selector
                        .hass=${this.hass}
                        .selector=${{select:{mode:"dropdown",options:[{value:"none",label:"None"},{value:"arrow",label:"Arrow"},{value:"dot",label:"Dot"},{value:"diamond",label:"Diamond"},{value:"line",label:"Line (Orthogonal)"},{value:"rect",label:"Rectangle"}]}}}
                        .value=${this._lineFormData.style?.marker_end?.type||"none"}
                        .label=${"Type"}
                        @value-changed=${e=>{const t=e.detail.value;if(t==="none")this._lineFormData.style={...this._lineFormData.style,marker_end:null};else{const i=this._lineFormData.style?.marker_end?.size??10;this._lineFormData.style={...this._lineFormData.style,marker_end:{type:t,size:i}}}this.requestUpdate()}}>
                    </ha-selector>

                    ${this._lineFormData.style?.marker_end?.type&&this._lineFormData.style.marker_end.type!=="none"?f`
                        <ha-input
                            type="number"
                            label="Size (vb units)"
                            .value=${String(this._lineFormData.style.marker_end.size??10)}
                            step="1"
                            min="1"
                            style="margin-top: 12px;"
                            @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_end:{...this._lineFormData.style.marker_end,size:Number(e.target.value)||10}},this.requestUpdate()}}>
                        </ha-input>

                        ${this._lineFormData.style.marker_end.type==="rect"?f`
                            <ha-selector
                                style="display: block; margin-top: 12px;"
                                .hass=${this.hass}
                                .label=${"Filled"}
                                .selector=${{boolean:{}}}
                                .value=${this._lineFormData.style.marker_end.filled===true}
                                @value-changed=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_end:{...this._lineFormData.style.marker_end,filled:e.detail.value}},this.requestUpdate()}}>
                            </ha-selector>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px;">
                                <ha-input
                                    type="number"
                                    label="Width (vb units)"
                                    .value=${String(this._lineFormData.style.marker_end.width??this._lineFormData.style.marker_end.size??10)}
                                    step="1"
                                    min="1"
                                    @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_end:{...this._lineFormData.style.marker_end,width:Number(e.target.value)||10}},this.requestUpdate()}}>
                                </ha-input>
                                <ha-input
                                    type="number"
                                    label="Height (vb units)"
                                    .value=${String(this._lineFormData.style.marker_end.height??this._lineFormData.style.marker_end.size??10)}
                                    step="1"
                                    min="1"
                                    @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_end:{...this._lineFormData.style.marker_end,height:Number(e.target.value)||10}},this.requestUpdate()}}>
                                </ha-input>
                            </div>
                        `:""}

                        ${this._renderMarkerAlignField("marker_end")}

                        <div style="margin-top: 12px;">
                            ${this._renderMarkerColorField("marker_end","fill","Fill Color")}
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 120px; gap: 12px; margin-top: 12px;">
                            ${this._renderMarkerColorField("marker_end","stroke","Stroke Color")}

                            <ha-input
                                type="number"
                                label="Stroke Width"
                                .value=${String(this._lineFormData.style.marker_end.stroke_width||0)}
                                @input=${e=>{this._lineFormData.style={...this._lineFormData.style,marker_end:{...this._lineFormData.style.marker_end,stroke_width:Number(e.target.value)||0}},this.requestUpdate()}}>
                            </ha-input>
                        </div>
                    `:""}
                </lcards-form-section>
                </div>
            </div>
        `}_renderLineFormAnimation(){const e=this._editingLineId||this._lineFormData.id;return f`
            <div class="subform-field-stack">
                <lcards-form-section
                    header="Line Animations"
                    description="Configure animations for this line"
                    icon="mdi:animation"
                    ?expanded=${true}>

                    <lcards-animation-editor
                        .hass=${this.hass}
                        .animations=${this._lineFormData.animations||[]}
                        .cardElement=${this._getLivePreviewCardElement()}
                        .searchRootSelector=${e?`[data-overlay-id="${e}"]`:""}
                        @animations-changed=${t=>{this._lineFormData.animations=t.detail.value,this.requestUpdate()}}
                        @refresh-targets=${()=>this.requestUpdate()}
                    ></lcards-animation-editor>
                </lcards-form-section>
            </div>
        `}_renderLineFormStyle(){const e=this._lineFormData.style?.dash_array||"";let t="solid";return e==="5,5"?t="dashed":e==="2,2"||e==="0,4"?t="dotted":e==="8,4,2,4"||e==="8,4,0,4"?t="dash-dot":e&&e!==""&&(t="custom"),[...(this._workingConfig.msd?.animations||[]).map(o=>({value:o.id,label:o.id}))],f`
            <div class="subform-field-stack">
                <!-- Color & Entity Binding (full width - pulled out of Line Style so the two
                     columns below stay balanced in height; see Phase 6.5) -->
                <lcards-form-section
                    header="Color"
                    description="Entity/state binding and color"
                    icon="mdi:palette"
                    ?expanded=${true}>
                    ${this._renderLineColorSection()}
                </lcards-form-section>

                <!-- Line Style / Line Shape stacked one-per-row (not the shared
                     .subform-columns-2's default 1fr-1fr) - side by side caused
                     horizontal scroll here, especially with the advanced stroke
                     properties section expanded. -->
                <div class="subform-columns-2" style="grid-template-columns: 1fr;">

                    <!-- Left Column: Width, Style -->
                    <lcards-form-section
                        header="Line Style"
                        description="Width, opacity and dash pattern"
                        icon="mdi:ruler"
                        ?expanded=${true}>

                        <!-- Width Slider -->
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:1,max:30,step:.5,mode:"slider"}}}
                            .value=${this._lineFormData.style?.width||2}
                            .label=${"Width"}
                            @value-changed=${o=>{this._lineFormData.style={...this._lineFormData.style,width:o.detail.value},this.requestUpdate()}}
                            style="margin-top: 12px;">
                        </ha-selector>

                        <!-- Opacity Slider -->
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{number:{min:0,max:1,step:.01,mode:"slider"}}}
                            .value=${this._lineFormData.style?.opacity??1}
                            .label=${"Opacity"}
                            @value-changed=${o=>{this._lineFormData.style={...this._lineFormData.style,opacity:o.detail.value},this.requestUpdate()}}
                            helper="Line opacity (0 = transparent, 1 = opaque)"
                            style="margin-top: 12px;">
                        </ha-selector>

                        <!-- Line Style Dropdown -->
                        <ha-selector
                            .hass=${this.hass}
                            .selector=${{select:{options:[{value:"solid",label:"Solid"},{value:"dashed",label:"Dashed"},{value:"dotted",label:"Dotted"},{value:"dash-dot",label:"Dash-Dot"},{value:"custom",label:"Custom"}]}}}
                            .value=${t}
                            .label=${"Style"}
                            @value-changed=${o=>{const r=o.detail.value;let a="",s=this._lineFormData.style?.line_cap;r==="dashed"?a="5,5":r==="dotted"?(a="0,4",s="round"):r==="dash-dot"?(a="8,4,0,4",s="round"):r==="solid"&&(a=""),r!=="custom"&&(this._lineFormData.style={...this._lineFormData.style,dash_array:a,line_cap:s},this.requestUpdate())}}
                            style="margin-top: 12px;">
                        </ha-selector>

                        <!-- Dash Pattern Customization (conditional - all non-solid presets) -->
                        ${t!=="solid"?f`
                            <lcards-form-section
                                header="${t==="custom"?"Custom":"Customize"} Dash Pattern"
                                icon="mdi:dots-horizontal"
                                ?nested=${true}
                                ?expanded=${true}>

                                <!-- Parse existing dash_array -->
                                ${(()=>{const o=(e||"").split(",").map(d=>parseFloat(d.trim())||0),r=o[0]??5,a=o[1]??5,s=o[2]||0,l=o[3]||0;return f`
                                        <!-- Dash 1 -->
                                        <ha-selector
                                            .hass=${this.hass}
                                            .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                            .value=${r}
                                            .label=${"Dash Length"}
                                            @value-changed=${d=>{const c=d.detail.value;let u;s>0?u=`${c},${a},${s},${l}`:u=`${c},${a}`,this._lineFormData.style={...this._lineFormData.style,dash_array:u},this.requestUpdate()}}>
                                        </ha-selector>

                                        <!-- Gap 1 -->
                                        <ha-selector
                                            .hass=${this.hass}
                                            .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                            .value=${a}
                                            .label=${"Gap Length"}
                                            @value-changed=${d=>{const c=d.detail.value;let u;s>0?u=`${r},${c},${s},${l}`:u=`${r},${c}`,this._lineFormData.style={...this._lineFormData.style,dash_array:u},this.requestUpdate()}}
                                            style="margin-top: 12px;">
                                        </ha-selector>

                                        <!-- Toggle for complex pattern (only show for simple patterns) -->
                                        ${t==="dotted"||t==="dashed"||t==="custom"?f`
                                            <ha-selector
                                                style="margin-top: 12px; display: block;"
                                                .hass=${this.hass}
                                                .label=${"Add secondary dash/gap"}
                                                .selector=${{boolean:{}}}
                                                .value=${s>0}
                                                @value-changed=${d=>{d.detail.value?this._lineFormData.style={...this._lineFormData.style,dash_array:`${r},${a},2,2`}:this._lineFormData.style={...this._lineFormData.style,dash_array:`${r},${a}`},this.requestUpdate()}}>
                                            </ha-selector>
                                        `:""}

                                        ${s>0?f`
                                            <!-- Dash 2 -->
                                            <ha-selector
                                                .hass=${this.hass}
                                                .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                                .value=${s}
                                                .label=${"Secondary Dash"}
                                                @value-changed=${d=>{const c=d.detail.value,u=`${r},${a},${c},${l}`;this._lineFormData.style={...this._lineFormData.style,dash_array:u},this.requestUpdate()}}
                                                style="margin-top: 12px;">
                                            </ha-selector>

                                            <!-- Gap 2 -->
                                            <ha-selector
                                                .hass=${this.hass}
                                                .selector=${{number:{min:0,max:50,step:1,mode:"slider"}}}
                                                .value=${l}
                                                .label=${"Secondary Gap"}
                                                @value-changed=${d=>{const c=d.detail.value,u=`${r},${a},${s},${c}`;this._lineFormData.style={...this._lineFormData.style,dash_array:u},this.requestUpdate()}}
                                                style="margin-top: 12px;">
                                            </ha-selector>
                                        `:""}

                                        <!-- Current Pattern Display -->
                                        <div style="margin-top: 12px; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); font-family: monospace;">
                                            Pattern: ${s>0?`${r},${a},${s},${l}`:`${r},${a}`}
                                        </div>
                                    `})()}
                            </lcards-form-section>
                        `:""}
                    </lcards-form-section>

                    <!-- Right Column: Line Shape (a direct line has no corners: x-ui-hints.when) -->
                    ${this._lineApplies("corner_style")?f`<lcards-form-section
                        header="Line Shape"
                        description="Corner and smoothing settings"
                        icon="mdi:vector-curve"
                        ?expanded=${true}>

                    <div class="subform-columns-2">
                        <!-- Left Column: Corner Settings -->
                        <div>
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"miter",label:"Miter (Sharp)"},{value:"round",label:"Round (Arc)"},{value:"bevel",label:"Bevel (Cut)"}]}}}
                                .value=${this._lineFormData.corner_style||"round"}
                                .label=${"Corner Style"}
                                @value-changed=${o=>{this._lineFormData.corner_style=o.detail.value,this.requestUpdate()}}>
                            </ha-selector>

                            ${this._lineApplies("corner_radius")&&(this._lineFormData.corner_style||"round")==="round"?f`
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{min:0,max:100,step:1,mode:"slider",unit_of_measurement:"vb"}}}
                                    .value=${this._lineFormData.corner_radius??34}
                                    .label=${"Corner Radius"}
                                    @value-changed=${o=>{this._lineFormData.corner_radius=o.detail.value,this.requestUpdate()}}
                                    helper="Arc radius for rounded corners (default: 34)"
                                    style="margin-top: 12px;">
                                </ha-selector>
                            `:""}

                            ${this._lineApplies("corner_angle")?f`
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{min:0,max:100,step:1,mode:"slider",unit_of_measurement:"vb"}}}
                                    .value=${this._lineFormData.corner_radius??34}
                                    .label=${"Cut Size"}
                                    @value-changed=${o=>{this._lineFormData.corner_radius=o.detail.value,this.requestUpdate()}}
                                    helper="Diagonal chamfer cut size, same concept as the elbow card's corner size (default: 34)"
                                    style="margin-top: 12px;">
                                </ha-selector>
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{min:0,max:90,step:1,mode:"slider",unit_of_measurement:"°"}}}
                                    .value=${this._lineFormData.corner_angle??45}
                                    .label=${"Cut Angle"}
                                    @value-changed=${o=>{this._lineFormData.corner_angle=o.detail.value,this.requestUpdate()}}
                                    helper="45° = symmetric diagonal, 0°/90° = flush with one edge (no visible cut) (default: 45)"
                                    style="margin-top: 12px;">
                                </ha-selector>
                            `:""}

                            ${this._lineApplies("corner_radius_mode")?f`
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{select:{options:[{value:"auto",label:"Auto (target size)"},{value:"forced",label:"Forced (always full size)"}]}}}
                                    .value=${this._lineFormData.corner_radius_mode||"auto"}
                                    .label=${"Corner Size Mode"}
                                    @value-changed=${o=>{this._lineFormData.corner_radius_mode=o.detail.value,this.requestUpdate()}}
                                    helper=${this._lineFormData.corner_radius_mode==="forced"?"Forced always reserves the full corner size, which can cause routing detours or line crossings near tight geometry.":"Auto (recommended): corner size may shrink so the router stays free to avoid forcing a detour or an unnecessary line crossing."}
                                    style="margin-top: 12px;">
                                </ha-selector>
                            `:""}

                            ${this._lineFormData.corner_style==="miter"?f`
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{min:1,max:20,step:.5,mode:"slider"}}}
                                    .value=${this._lineFormData.miter_limit||4}
                                    .label=${"Miter Limit"}
                                    @value-changed=${o=>{this._lineFormData.miter_limit=o.detail.value,this.requestUpdate()}}
                                    helper="Max ratio before clipping sharp corners (default: 4)"
                                    style="margin-top: 12px;">
                                </ha-selector>
                            `:""}

                        <!-- Smoothing Settings -->
                        <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"none",label:"None"},{value:"chaikin",label:"Chaikin (Corner-cutting)"}]}}}
                                .value=${this._lineFormData.smoothing_mode||"none"}
                                .label=${"Smoothing Mode"}
                                @value-changed=${o=>{this._lineFormData.smoothing_mode=o.detail.value,this.requestUpdate()}}
                                style="margin-top: 16px;">
                            </ha-selector>

                            ${this._lineApplies("smoothing_iterations")?f`
                                <ha-selector
                                    .hass=${this.hass}
                                    .selector=${{number:{min:1,max:5,step:1,mode:"slider"}}}
                                    .value=${this._lineFormData.smoothing_iterations||1}
                                    .label=${"Smoothing Iterations"}
                                    @value-changed=${o=>{this._lineFormData.smoothing_iterations=o.detail.value,this.requestUpdate()}}
                                    helper="More iterations = smoother curves (default: 1)"
                                    style="margin-top: 12px;">
                                </ha-selector>
                            `:""}
                    </lcards-form-section>`:""}
                </div>

                <!-- Advanced Stroke Properties (Full Width) -->
                <lcards-form-section
                    header="Advanced stroke properties"
                    description="Fine-tune SVG stroke rendering (for advanced users)"
                    icon="mdi:cog"
                    ?expanded=${false}>

                    <div class="subform-columns-2">
                        <!-- Left Column -->
                        <div>
                            <!-- Line Cap -->
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"butt",label:"Butt (Flat)"},{value:"round",label:"Round"},{value:"square",label:"Square (Extended)"}]}}}
                                .value=${this._lineFormData.style?.line_cap||"butt"}
                                .label=${"Line Cap"}
                                @value-changed=${o=>{this._lineFormData.style={...this._lineFormData.style,line_cap:o.detail.value},this.requestUpdate()}}
                                helper="How line endpoints are drawn">
                            </ha-selector>

                            <!-- Line Join -->
                            <ha-selector
                                .hass=${this.hass}
                                .selector=${{select:{options:[{value:"miter",label:"Miter (Sharp)"},{value:"round",label:"Round"},{value:"bevel",label:"Bevel (Cut)"}]}}}
                                .value=${this._lineFormData.style?.line_join||this._lineFormData.corner_style||"miter"}
                                .label=${"Line Join"}
                                @value-changed=${o=>{this._lineFormData.style={...this._lineFormData.style,line_join:o.detail.value},this.requestUpdate()}}
                                helper="How line segments connect"
                                style="margin-top: 12px;">
                            </ha-selector>
                        </div>

                        <!-- Right Column -->
                        <div>
                            <!-- Stroke Override -->
                            <ha-input
                                label="Stroke Override"
                                .value=${this._lineFormData.style?.stroke||""}
                                @input=${o=>{const r=o.target.value.trim();if(r===""){const{stroke:a,...s}=this._lineFormData.style||{};this._lineFormData.style=s}else this._lineFormData.style={...this._lineFormData.style,stroke:r};this.requestUpdate()}}
                                hint="Override color with custom stroke (e.g., url(#gradient))"
                                style="width: 100%;">
                            </ha-input>

                            <!-- Dash Offset -->
                            <ha-input
                                type="number"
                                label="Dash Offset"
                                .value=${String(this._lineFormData.style?.dash_offset||0)}
                                @input=${o=>{this._lineFormData.style={...this._lineFormData.style,dash_offset:Number(o.target.value)||0},this.requestUpdate()}}
                                hint="Shifts the dash pattern (vb units)"
                                style="margin-top: 12px; width: 100%;">
                            </ha-input>
                        </div>
                    </div>
                </lcards-form-section>
            </div>
        `}_renderLineStylePreviewVertical(){const e=this._lineFormData.style?.color,t=typeof e=="object"&&e!==null?e.default||e.active||Object.values(e)[0]:e,i=typeof t=="string"&&(t.includes("{{")||t.includes("{%")||t.includes("[[[")),o=i?"var(--lcars-orange)":t||"var(--lcars-orange)",r=this._lineFormData.style?.width||2,a=this._lineFormData.style?.opacity??1,s=this._lineFormData.style?.dash_array||"",l=this._lineFormData.style?.marker_start,d=this._lineFormData.style?.marker_end,c=this._lineFormData.corner_style||"round",u=this._lineFormData.style?.line_cap||"butt",p=this._lineFormData.style?.line_join||c;let m="M 20,40 L 20,240 L 180,240";try{const v=new zi({},{},[0,0,200,280]),w=this._lineFormData.route==="manual"?"manhattan":this._lineFormData.route||"auto",y={id:"style-preview",_raw:{...this._lineFormData,route:w}},x=v.buildRouteRequest(y,[20,40],[180,240]),$=v.computePath(x);$?.d&&(m=$.d)}catch(v){g.warn("[MSDStudio] Line style preview routing failed, using fallback path",v)}const _=h((v,w,y)=>{if(!v?.type||v.type==="none")return"";const x={...v,fill:v.fill==="match_line"?o:v.fill,stroke:v.stroke==="match_line"?o:v.stroke};return sn.prototype._createMarkerDefinition(x,w,y,a)},"createMarker");return f`
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center; padding: 20px; background: #0a0a0a; border-radius: 8px; border: 1px solid #333; overflow: hidden;">
                ${i?f`
                    <lcards-message type="info" message="Templates aren't evaluated in this preview: showing the default color." style="width: 100%;">
                    </lcards-message>
                `:""}
                <!-- color: sets currentColor fallback for unfilled markers (card host normally provides this) -->
                <svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid meet" style="flex: 1; width: 100%; min-height: 0; max-height: 500px; color: ${o};">
                    <defs>
                        ${Ce(_(l,"start-preview-v","start"))}
                        ${Ce(_(d,"end-preview-v","end"))}
                    </defs>
                    <path
                        d="${m}"
                        stroke="${o}"
                        stroke-width="${r}"
                        stroke-opacity="${a}"
                        stroke-dasharray="${s}"
                        stroke-linecap="${u}"
                        stroke-linejoin="${p}"
                        fill="none"
                        marker-start="${l?.type&&l.type!=="none"?"url(#start-preview-v)":""}"
                        marker-end="${d?.type&&d.type!=="none"?"url(#end-preview-v)":""}"
                    />
                </svg>
            </div>
        `}_renderShapeStylePreviewVertical(){const e=this._shapeFormData.kind,t=this._shapeFormData.style||{},i=h((_,v)=>{const w=typeof _=="object"&&_!==null?_.default||_.active||Object.values(_)[0]:_,y=typeof w=="string"&&(w.includes("{{")||w.includes("{%")||w.includes("[[["));return{value:y?v:w||v,isTemplate:y}},"resolveCandidate"),o=i(t.color,"var(--lcars-orange)"),r=i(t.fill,"none"),a=o.value,s=r.value,l=o.isTemplate||r.isTemplate,d=t.width??2,c=t.opacity??1,u=t.dash_array||"",p=t.fill_opacity??1;let m;if(e==="polyline"){const _=t.line_cap||"butt",v=t.line_join||this._shapeFormData.corner_style||"miter";let w="M 20,40 L 20,240 L 180,240";try{const y=new zi({},{},[0,0,200,280]),x={id:"shape-style-preview",_raw:{route:"manual",corner_style:this._shapeFormData.corner_style,corner_radius:this._shapeFormData.corner_radius,corner_angle:this._shapeFormData.corner_angle,smoothing_mode:this._shapeFormData.smoothing_mode,smoothing_iterations:this._shapeFormData.smoothing_iterations}},$=y.buildRouteRequest(x,[20,40],[180,240]),k=y.computePath($);k?.d&&(w=this._shapeFormData.closed?`${k.d} Z`:k.d)}catch(y){g.warn("[MSDStudio] Shape style preview routing failed, using fallback path",y)}m=`<path
                    d="${w}"
                    stroke="${a}"
                    stroke-width="${d}"
                    stroke-opacity="${c}"
                    stroke-dasharray="${u}"
                    stroke-linecap="${_}"
                    stroke-linejoin="${v}"
                    fill="${this._shapeFormData.closed?s:"none"}"
                    fill-opacity="${p}"
                />`}else if(e==="rect"){const _=this._shapeFormData.corner_style==="round"?this._shapeFormData.corner_radius??8:0;m=`<rect x="20" y="40" width="160" height="200" rx="${_}" ry="${_}"
                      stroke="${a}" stroke-width="${d}" stroke-opacity="${c}"
                      stroke-dasharray="${u}" fill="${s}" fill-opacity="${p}" />`}else m=`<ellipse cx="100" cy="140" rx="80" ry="100"
                         stroke="${a}" stroke-width="${d}" stroke-opacity="${c}"
                         stroke-dasharray="${u}" fill="${s}" fill-opacity="${p}" />`;return f`
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center; padding: 20px; background: #0a0a0a; border-radius: 8px; border: 1px solid #333; overflow: hidden;">
                ${l?f`
                    <lcards-message type="info" message="Templates aren't evaluated in this preview: showing the default color." style="width: 100%;">
                    </lcards-message>
                `:""}
                <svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid meet" style="flex: 1; width: 100%; min-height: 0; max-height: 500px; color: ${a};">
                    ${Ce(m)}
                </svg>
            </div>
        `}_handleKeyDown(e){if(e.key==="Escape"&&this._activeMode===T.QUICK_LABEL&&!this._showCardEditorForm&&!this._showLineForm&&!this._showShapeForm&&!this._showControlForm&&!this._showAnchorForm&&this._editingChannelId===null){e.preventDefault(),e.stopPropagation(),this._quickLabelEscape();return}const t=e.composedPath?.()?.[0],i=t?.tagName?.toLowerCase()??"";if(i==="input"||i==="textarea"||i==="select"||i.includes("input")||i.includes("textfield")||i.includes("textarea")||t?.isContentEditable)return;const o=e.target?.tagName??"";if(o==="INPUT"||o==="TEXTAREA"||o==="SELECT"||o==="HA-TEXTFIELD")return;if(e.key==="Escape"){e.preventDefault(),e.stopPropagation(),this._showCardEditorForm?this._closeCardEditorForm():this._showLineForm?this._closeLineForm():this._showShapeForm?this._closeShapeForm():this._showControlForm?this._closeControlForm():this._showAnchorForm?this._closeAnchorForm():this._editingChannelId!==null?this._closeChannelForm():this._activeMode!==T.VIEW?this._setMode(T.VIEW):this._selectedShapeId&&(this._selectedShapeId=null,this.requestUpdate());return}const r=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&!e.altKey&&(r==="z"||r==="y")){e.preventDefault(),e.stopPropagation(),r==="y"||e.shiftKey?this._redo():this._undo();return}if(e.key==="Enter"&&this._activeMode===T.DRAW_SHAPE&&this._drawShapeState.kind==="polyline"){e.preventDefault(),e.stopPropagation(),this._finishDrawShapePolyline();return}if((e.ctrlKey||e.metaKey)&&e.key==="s"){e.preventDefault(),this._handleSave();return}if(e.key==="Delete"){e.preventDefault(),g.debug("[MSDStudio] Delete key pressed - no item selected");return}if(e.key==="g"||e.key==="G"){e.preventDefault(),this._showGrid=!this._showGrid,this.requestUpdate();return}if(e.key==="e"||e.key==="E"){e.preventDefault(),this._toggleEditMode();return}}_updateRoutingConfig(e,t){this._workingConfig.msd||(this._workingConfig.msd={}),this._workingConfig.msd.routing||(this._workingConfig.msd.routing={}),t==null||t===""?delete this._workingConfig.msd.routing[e]:this._workingConfig.msd.routing[e]=t,this._markDirty(),this.requestUpdate()}_updateRoutingCostDefaults(e,t){this._workingConfig.msd||(this._workingConfig.msd={}),this._workingConfig.msd.routing||(this._workingConfig.msd.routing={}),this._workingConfig.msd.routing.cost_defaults||(this._workingConfig.msd.routing.cost_defaults={}),t==null||t===""?(delete this._workingConfig.msd.routing.cost_defaults[e],Object.keys(this._workingConfig.msd.routing.cost_defaults).length===0&&delete this._workingConfig.msd.routing.cost_defaults):this._workingConfig.msd.routing.cost_defaults[e]=t,this._markDirty(),this.requestUpdate()}_validateConfiguration(){const e=[],t=this._workingConfig.msd||{},i=t.anchors||{},r={...this._getBaseSvgAnchors(),...i},a=t.overlays||[];a.filter(c=>c.type==="line").forEach(c=>{c.anchor&&typeof c.anchor=="string"&&(r[c.anchor]||a.find(p=>p.id===c.anchor&&p.type!=="line")||e.push({type:"line",id:c.id,field:"anchor",message:`Line "${c.id}": Source anchor "${c.anchor}" does not exist`})),c.attach_to&&typeof c.attach_to=="string"&&(r[c.attach_to]||a.find(p=>p.id===c.attach_to&&p.type!=="line")||e.push({type:"line",id:c.id,field:"attach_to",message:`Line "${c.id}": Target "${c.attach_to}" does not exist`}))});const l=t.channels||{};return Object.entries(l).forEach(([c,u])=>{if(u.bounds&&Array.isArray(u.bounds)){const[p,m,_,v]=u.bounds;(_<=0||v<=0)&&e.push({type:"channel",id:c,field:"bounds",message:`Channel "${c}": Width and height must be positive (got ${_}×${v})`})}}),a.filter(c=>c.type==="control").forEach(c=>{if(c.size&&Array.isArray(c.size)){const[u,p]=c.size;(u<=0||p<=0)&&e.push({type:"control",id:c.id,field:"size",message:`Control "${c.id}": Width and height must be positive (got ${u}×${p})`})}c.position&&typeof c.position=="string"&&(c.position===c.id?e.push({type:"control",id:c.id,field:"position",message:`Control "${c.id}": cannot use itself as its own position anchor`}):r[c.position]||a.find(p=>p.id===c.position&&p.type!=="line")||e.push({type:"control",id:c.id,field:"position",message:`Control "${c.id}": position anchor "${c.position}" does not exist`}))}),e}_getValidationErrorCount(){return this._validationErrors.length}async _showValidationErrors(){const e=this._validationErrors.map(t=>`• ${t.message}`).join(`
`);await this._showDialog("Validation Errors",`${e}

Please fix these issues before saving.`,"warning")}_showSuccessToast(e){const t=document.createElement("div");t.textContent=e,t.style.cssText=`
            position: fixed;
            bottom: 24px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--success-color, #4caf50);
            color: white;
            padding: 12px 24px;
            border-radius: 4px;
            box-shadow: var(--ha-box-shadow-m);
            z-index: 10000;
            font-weight: var(--ha-font-weight-medium);
        `,document.body.appendChild(t),setTimeout(()=>{t.remove()},3e3)}async _confirmAction(e){return await this._showConfirmDialog("Confirm Action",e,{confirmLabel:"Discard",variant:"danger"})}async _showDialog(e,t,i="info"){return new Promise(o=>{const r=document.createElement("ha-dialog");r.headerTitle=e,r.open=true;const a=document.createElement("div");a.textContent=t,a.style.whiteSpace="pre-line",a.style.padding="16px",r.appendChild(a);const s=document.createElement("ha-button");s.textContent="OK",s.autofocus=true,s.addEventListener("click",()=>{r.open=false,o(void 0)}),r.appendChild(Fi({primary:[s]})),st(r,()=>{r.remove()}),lt(r,this)})}render(){return setTimeout(()=>this._injectLineHighlightStyles(),100),f`
            <ha-dialog
                open
                @closed=${this._onDialogClosed}
                prevent-scrim-close
                flexcontent
                header-title="MSD Configuration Studio">

                <ha-dialog-footer slot="footer">
                    <div slot="secondaryAction" class="footer-start">
                        <ha-button @click=${()=>window.open(Pi(Li.msd),"_blank","noopener")} appearance="plain">
                            <ha-icon icon="mdi:book-open-variant" slot="start"></ha-icon>
                            Documentation
                        </ha-button>
                        <ha-button class="history-undo" @click=${()=>this._undo()} appearance="plain"
                            title="Undo (Ctrl+Z)" ?disabled=${!this._history.canUndo||this._historyBlocked()}>
                            <ha-icon icon="mdi:undo" slot="start"></ha-icon>
                            Undo
                        </ha-button>
                        <ha-button class="history-redo" @click=${()=>this._redo()} appearance="plain"
                            title="Redo (Ctrl+Shift+Z)" ?disabled=${!this._history.canRedo||this._historyBlocked()}>
                            <ha-icon icon="mdi:redo" slot="start"></ha-icon>
                            Redo
                        </ha-button>
                        <ha-button @click=${this._handleReset} appearance="plain" variant="warning">
                            <ha-icon icon="mdi:restore" slot="start"></ha-icon>
                            Reset
                        </ha-button>
                    </div>
                    <ha-button slot="secondaryAction" @click=${this._handleCancel} appearance="plain">Cancel</ha-button>
                    <ha-button slot="primaryAction" variant="brand" @click=${this._handleSave}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>

                <div class="dialog-content">
                    <!-- Split Panel Layout -->
                    <div class="studio-layout">
                        <!-- Configuration Panel (50%) -->
                        <div class="config-panel">
                            ${this._renderTabNav()}
                            <div class="tab-content">
                                ${this._renderTabContent()}
                            </div>
                        </div>

                        <!-- Preview Panel (50%) -->
                        <div class="preview-panel mode-${this._activeMode}">

                            <!-- Scrollable content container -->
                            <div class="preview-scroll-container preview-container"
                                 data-mode="${this._activeMode}"
                                 @click=${this._handlePreviewClick}
                                 @dblclick=${this._handlePreviewDoubleClick}
                                 @mousedown=${this._handlePreviewMouseDown}
                                 @mousemove=${this._handlePreviewMouseMove}
                                 @mouseleave=${this._handlePreviewMouseLeave}>

                                <!-- Zoomable preview container (d3-zoom applies transform dynamically) -->
                                <!-- Explicit px dimensions from viewBox are required: lcards-msd-live-preview
                                     uses height:100% throughout, so without a concrete parent height the
                                     entire chain collapses to 0 and the SVG renders as a tiny dot. -->
                                <div class="msd-zoom-wrapper" style="transform-origin: top left; width: ${this._previewNaturalSize.width}px; height: ${this._previewNaturalSize.height}px;">
                                    <lcards-msd-live-preview
                                        .hass=${this.hass}
                                        .config=${this._workingConfig}
                                        .showRefreshButton=${true}
                                        @preview-ready=${()=>this._handlePreviewReady()}>
                                    </lcards-msd-live-preview>
                                </div>

                            </div>
                            <!-- End scrollable container -->

                            <!-- Overlays rendered OUTSIDE scroll container to prevent scroll affecting them -->
                            ${this._renderDrawChannelOverlay()}
                            ${this._renderDrawShapeOverlay()}
                            ${this._renderPlaceControlOverlay()}
                            ${this._renderConnectLineHint()}
                            ${this._renderQuickLabelOverlay()}
                            ${this._renderShieldBubblePreview()}
                            ${this._renderCrosshairGuidelines()}
                            ${this._renderGridOverlay()}
                            ${this._renderRoutingGridOverlay()}
                            ${this._renderAnchorMarkers()}
                            ${this._renderInteractiveHitLayer()}
                            ${this._renderRoutingPaths()}
                            ${this._renderLineEndpointMarkers()}
                            ${this._renderWaypointInsertMarkers()}
                            ${this._renderWaypointMarkers()}
                            ${this._renderCornerRadiusHandles()}
                            ${this._renderShapeSegmentInsertMarkers()}
                            ${this._renderShapeVertexMarkers()}
                            ${this._renderDragAttachPoints()}
                            ${this._renderChannelsOverlay()}
                            ${this._renderTrunksOverlay()}
                            ${this._renderAnchorHighlight()}
                            ${this._renderControlHighlight()}
                            ${this._renderLineHighlight()}
                            ${this._renderChannelHighlight()}
                            ${this._renderAttachmentPointsOverlay()}

                            <!-- Canvas Toolbar (Floating - outside scroll) -->
                            ${this._renderCanvasToolbar()}

                            <!-- Zoom Controls (outside scroll) -->
                            <div class="zoom-controls">
                                <button class="zoom-control-btn"
                                    @click=${e=>{e.stopPropagation(),this._zoom(.9)}}
                                    title="Zoom Out">
                                    <ha-icon icon="mdi:magnify-minus"></ha-icon>
                                </button>
                                <span class="zoom-level">${Math.round((this._currentZoom?.k||1)*100)}%</span>
                                <button class="zoom-control-btn"
                                    @click=${e=>{e.stopPropagation(),this._zoom(1.1)}}
                                    title="Zoom In">
                                    <ha-icon icon="mdi:magnify-plus"></ha-icon>
                                </button>
                                <div class="zoom-control-divider"></div>
                                <button class="zoom-control-btn"
                                    @click=${e=>{e.stopPropagation(),this._fitToViewport()}}
                                    title="Fit to viewport">
                                    <ha-icon icon="mdi:fit-to-page-outline"></ha-icon>
                                </button>
                                <button class="zoom-control-btn"
                                    @click=${e=>{e.stopPropagation(),this._resetZoom()}}
                                    title="Reset to 100%">
                                    <ha-icon icon="mdi:restore"></ha-icon>
                                </button>
                            </div>

                            <!-- Grid Settings Popup (when opened) -->
                            ${this._renderGridSettingsPopup()}
                        </div>
                    </div>
                </div>
            </ha-dialog>

            <!-- Anchor Form Dialog (outside main dialog, always available) -->
            ${this._showAnchorForm?this._renderAnchorFormDialog():""}

            <!-- Control Form Dialog -->
            ${this._showControlForm?this._renderControlFormDialog():""}

            <!-- Card Editor Sub-form Dialog (nested inside Control form's Card tab) -->
            ${this._showCardEditorForm?this._renderCardEditorFormDialog():""}

            <!-- Line Form Dialog -->
            ${this._showLineForm?this._renderLineFormDialog():""}

            <!-- Shape Form Dialog -->
            ${this._showShapeForm?this._renderShapeFormDialog():""}

            <!-- Channel Form Dialog -->
            ${this._editingChannelId!==null?this._renderChannelFormDialog():""}
        `}};h(Si,"LCARdSMSDStudioDialog");let ii=Si;customElements.get("lcards-msd-studio-dialog")||customElements.define("lcards-msd-studio-dialog",ii);const $i=class $i2 extends cn{constructor(){super(),this.cardType="msd",this._cardPickerDialogRef=null,this._studio=null,g.debug("[LCARdSMSDEditor] Editor initialized with cardType: msd (1 tab: Configuration Studio launcher)")}updated(e){super.updated(e),e.has("hass")&&this._studio&&(this._studio.hass=this.hass)}connectedCallback(){super.connectedCallback(),this._boundHandleCardPickerRequest=this._handleCardPickerRequest.bind(this),document.addEventListener("open-card-picker",this._boundHandleCardPickerRequest),g.debug("[MSDEditor] Listening for card picker requests from MSD Studio")}disconnectedCallback(){super.disconnectedCallback(),this._boundHandleCardPickerRequest&&document.removeEventListener("open-card-picker",this._boundHandleCardPickerRequest),this._cardPickerDialogRef&&(this._cardPickerDialogRef.remove(),this._cardPickerDialogRef=null)}_getTabDefinitions(){return[{label:"Configuration",content:h(()=>this._renderConfigurationTab(),"content")},...this._getUtilityTabs()]}_renderConfigurationTab(){return f`
            <!-- Studio Launcher Card (Top Priority) -->
            <div class="info-card">
                <div class="info-card-content">
                    <h3>MSD Configuration Studio</h3>
                    <p>
                        <strong>Full-screen visual editor</strong> with live preview
                        <br />
                        Build your Master Systems Display visually with instant feedback.
                        Configure backgroups, place controls, connect lines, add animations, and manage routing channels graphically.
                    </p>
                </div>
                <div class="info-card-actions">
                    <ha-button
                        @click=${this._openMsdStudio}>
                        <ha-icon icon="mdi:monitor-dashboard" slot="start"></ha-icon>
                        Open Configuration Studio
                    </ha-button>
                </div>
            </div>

            <!-- Card Identification -->
            <lcards-form-section
                header="Card Identification"
                description="Unique identifier for rules engine targeting"
                icon="mdi:tag"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                ${ie.renderField(this,"id",{label:"Card ID",helper:"Unique identifier for rules engine targeting"})}

                ${ie.renderField(this,"tags",{label:"Tags",helper:"Tags for rules engine categorization"})}
            </lcards-form-section>

            <!-- Sizing -->
            <lcards-form-section
                header="Sizing"
                description="Override card dimensions: useful in stacks, overlays, or any auto-height container"
                icon="mdi:resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    ${ie.renderField(this,"height")}

                    ${ie.renderField(this,"width")}

                    ${ie.renderField(this,"min_height")}

                    ${ie.renderField(this,"min_width")}

                    ${ie.renderField(this,"max_height")}

                    ${ie.renderField(this,"max_width")}

                    ${ie.renderField(this,"overflow")}

                    ${ie.renderField(this,"z_index")}

                    ${ie.renderField(this,"overflow_x")}

                    ${ie.renderField(this,"overflow_y")}
                </div>
                ${this._renderLayoutCardHint()}
            </lcards-form-section>
        `}async _handleCardPickerRequest(e){e.stopPropagation();const{requestId:t,context:i}=e.detail;g.debug("[MSDEditor] Card picker requested:",{requestId:t,context:i}),this._cardPickerDialogRef&&(this._cardPickerDialogRef.remove(),this._cardPickerDialogRef=null);const o=document.createElement("ha-dialog");o.headerTitle="Select Card Type";const r=this._getLovelace();this._cardPickerDialogRef=o,lt(o,this),o.open=true,await o.updateComplete;const a=document.createElement("hui-card-picker");a.hass=this.hass,a.lovelace=r,a.style.padding="24px",a.style.display="block",o.appendChild(a),await new Promise(s=>setTimeout(s,100)),a?(typeof a.requestUpdate=="function"&&a.requestUpdate(),a.updateComplete&&await a.updateComplete,a.addEventListener("config-changed",s=>{g.debug("[MSDEditor] Card selected:",s.detail?.config?.type);const l=new CustomEvent("card-picker-result",{bubbles:true,composed:true,detail:{requestId:t,context:i,config:s.detail.config}});document.dispatchEvent(l),o.open=false})):g.error("[MSDEditor] Failed to create hui-card-picker"),st(o,()=>{o.remove(),this._cardPickerDialogRef===o&&(this._cardPickerDialogRef=null)})}_getLovelace(){let e=this.lovelace?.config||this.lovelace||{};return e.views||(e={...e,views:[]}),e.views.length===0&&(e={...e,views:[{title:"Home",path:"home",cards:[]}]}),e}async _openMsdStudio(){g.debug("[MSDEditor] Opening MSD Configuration Studio");const e=document.createElement("lcards-msd-studio-dialog");e.hass=this.hass,e.config=JSON.parse(JSON.stringify(this.config||{})),this._studio=e;const t=h(i=>{i.target===this&&(g.debug("[MSDEditor] Forwarding card-picker-result to dialog:",i.detail),e.dispatchEvent(new CustomEvent("card-picker-result",{detail:i.detail})))},"cardPickerResultHandler");this.addEventListener("card-picker-result",t),e.addEventListener("config-changed",i=>{g.debug("[MSDEditor] Studio config changed:",i.detail.config),this.config=i.detail.config,this._isUpdatingYaml=true,this._yamlValue=un(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false}),hn(this,"config-changed",{config:this.config}),this.requestUpdate()}),st(e,()=>{this.removeEventListener("card-picker-result",t),e.remove(),this._studio===e&&(this._studio=null)}),lt(e,this)}};h($i,"LCARdSMSDEditor");let oi=$i;customElements.get("lcards-msd-editor")||customElements.define("lcards-msd-editor",oi);export{oi as LCARdSMSDEditor};
//# sourceMappingURL=lcards-msd-editor-DpQWK1Rs.js.map
