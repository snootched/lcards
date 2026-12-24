var f=Object.defineProperty;var r=(p,t)=>f(p,"name",{value:t,configurable:true});import{aU as c,aV as u,ad as m,ab as b,b as g,aW as y,o as _,m as v,g as k}from"./lcards-main-DwGTr9sB.js";import{a as w,f as S}from"./LCARdSBaseEditor-DTEv-Ma0.js";import{c as E}from"./lcards-yaml-editor-I_tgmrOx.js";import"./lcards-sound-source-selector-C3vtF4OW.js";const D={dismiss:"Dismiss (hide only)",reset:"Reset to green alert","auto-dismiss":"Auto-dismiss","auto-reset":"Auto-reset to green alert",none:"None (stays until the alert clears)"},l=class l2 extends w{constructor(){super(),this.cardType="alert-overlay",this._studio=null}updated(t){super.updated(t),t.has("hass")&&this._studio&&(this._studio.hass=this.hass)}setConfig(t){const e=this._stripLegacyKeys(t);super.setConfig(e)}_stripLegacyKeys(t){if(!t||typeof t!="object")return t;const e=["backdrop_effect","backdrop_params"],s={...t};for(const a of e)delete s[a];if("backdrop"in s&&(typeof s.backdrop!="object"||s.backdrop===null)&&delete s.backdrop,s.conditions&&typeof s.conditions=="object"){const a={};for(const[n,o]of Object.entries(s.conditions))if(o&&typeof o=="object"){const i={...o};for(const h of e)delete i[h];"backdrop"in i&&(typeof i.backdrop!="object"||i.backdrop===null)&&delete i.backdrop,a[n]=i}else a[n]=o;s.conditions=a}return s}_getTabDefinitions(){return[{label:"Configuration",content:r(()=>this._renderConfigurationTab(),"content")},...this._getUtilityTabs()]}_renderConfigurationTab(){const t=this.config??{},e=c.filter(o=>u(t,o)==="band").length,s=c.filter(o=>t.conditions?.[o]?.content).length,a=e===0?"Overlay":e===c.length?"Band":`Overlay, band for ${e}`,n=D[t.dismiss_mode??"dismiss"]??t.dismiss_mode;return g`
            <div class="info-card">
                <div class="info-card-content">
                    <h3>Alert Studio</h3>
                    <p>
                        <strong>Full-screen workspace</strong> with a mock screen that shows each alert condition:
                        the alert symbol or your card, or the band, with its size, position and screen effects.
                        The preview never changes the alert mode.
                    </p>
                    <div class="alert-stats">
                        <span><b>${a}</b></span>
                        <span><b>${n}</b></span>
                        <span><b>${s}</b> custom card${s===1?"":"s"}</span>
                    </div>
                </div>
                <div class="info-card-actions">
                    <ha-button @click=${this._openAlertStudio}>
                        <ha-icon icon="mdi:alert-rhombus-outline" slot="start"></ha-icon>
                        Open Alert Studio
                    </ha-button>
                    <ha-button appearance="plain" @click=${()=>window.open(m(b.alertOverlay),"_blank","noopener")}>
                        Docs
                        <ha-icon icon="mdi:open-in-new" slot="end"></ha-icon>
                    </ha-button>
                </div>
            </div>
            <lcards-message type="info">
                Shows while <code>input_select.lcards_alert_mode</code> is an alert (red, yellow, blue, black or gray).
                Add one per dashboard; it takes no space on the dashboard.
            </lcards-message>
        `}async _openAlertStudio(){await y(()=>import("./lcards-alert-overlay-studio-dialog-Dl67-fxx.js"));const t=document.createElement("lcards-alert-overlay-studio-dialog");t.hass=this.hass,t.config=JSON.parse(JSON.stringify(this.config||{})),this._studio=t,t.addEventListener("config-changed",e=>{this.config=e.detail.config,this._isUpdatingYaml=true,this._yamlValue=E(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false}),S(this,"config-changed",{config:this.config}),this.requestUpdate()}),_(t,()=>{t.remove(),this._studio===t&&(this._studio=null)}),v(t,this)}static get styles(){return[...super.styles,k`
                .alert-stats { display: flex; flex-wrap: wrap; gap: var(--ha-space-4); margin: var(--ha-space-2) 0 var(--ha-space-1); font-size: var(--ha-font-size-m); color: var(--primary-text-color); }
                .alert-stats b { color: var(--lcars-ui-primary, var(--primary-color)); }
            `]}};r(l,"LCARdSAlertOverlayEditor");let d=l;customElements.get("lcards-alert-overlay-editor")||customElements.define("lcards-alert-overlay-editor",d);export{d as LCARdSAlertOverlayEditor};
//# sourceMappingURL=lcards-alert-overlay-editor-UPF9i2X0.js.map
