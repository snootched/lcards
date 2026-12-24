var n=Object.defineProperty;var e=(l,r)=>n(l,"name",{value:r,configurable:true});import{b as i}from"./lcards-main-DwGTr9sB.js";function h({options:l,selected:r,onSelect:s,className:c="",disabled:d=false}){return i`
        <div class="filter-chips ${c}" role="radiogroup"
            style="display: flex; flex-wrap: wrap; gap: var(--ha-space-2);">
            ${l.map(a=>i`
                <ha-button
                    role="radio"
                    aria-checked=${r===a.value?"true":"false"}
                    variant=${r===a.value?"brand":"neutral"}
                    appearance=${r===a.value?"accent":"filled"}
                    title=${a.title??""}
                    ?disabled=${d}
                    @click=${()=>{r!==a.value&&s(a.value)}}>
                    ${a.icon?i`<ha-icon slot="start" icon=${a.icon}></ha-icon>`:""}
                    ${a.swatch?i`<span slot="start" style="display: inline-block; width: 10px; height: 10px; border-radius: var(--ha-border-radius-circle); border: var(--ha-border-width-sm) solid var(--divider-color); background-color: ${a.swatch};"></span>`:""}
                    ${a.label}
                </ha-button>
            `)}
        </div>
    `}e(h,"renderFilterChips");export{h as r};
//# sourceMappingURL=filter-chips-DZ8GrePw.js.map
