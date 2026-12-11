var $=Object.defineProperty;var n=(e,t)=>$(e,"name",{value:t,configurable:true});import{a as k,a0 as O,b as y}from"./lcards-main-DSQFKyJq.js";const _=n(e=>e==null?[]:Array.isArray(e)?e:[e],"list"),w=[{key:"domain",label:"Only these domains",read:n((e,t)=>t.split(".")[0],"read")},{key:"device_class",label:"Only these device classes",read:n((e,t)=>e?.states?.[t]?.attributes?.device_class,"read")},{key:"unit_of_measurement",label:"Only these units",read:n((e,t)=>e?.states?.[t]?.attributes?.unit_of_measurement,"read")},{key:"integration",label:"Only these integrations",read:n((e,t)=>e?.entities?.[t]?.platform,"read")}];function v({hass:e,target:t,filter:a,onChange:m,what:p="series"}){const l=k(e,t),h=O(e,l,a,t),d=a&&typeof a=="object"?a:{},g=n((i,s)=>{const u={...d,[i]:Array.isArray(s)&&s.length?s.length===1?s[0]:s:void 0},o=Object.fromEntries(Object.entries(u).filter(([,c])=>c!==void 0));m(Object.keys(o).length?o:void 0)},"set"),b=Object.keys(d).length>0;return y`
        ${w.map(({key:i,label:s,read:u})=>{const o=[...new Set(l.map(r=>u(e,r)).filter(r=>r!=null&&r!==""))].map(String).sort(),c=_(d[i]).map(String),f=[...new Set([...o,...c])];return y`
                <ha-selector .required=${false} .hass=${e} .label=${s} .value=${c}
                    .selector=${{select:{multiple:true,custom_value:true,mode:"dropdown",options:f}}}
                    @value-changed=${r=>g(i,r.detail.value)}>
                </ha-selector>
            `})}
        <div class="helper-text full">${b?`${h.length} of ${l.length} entities kept as ${p}. Entities picked by name always stay.`:`Empty: every entity the target brings in (${l.length} now). Pick a device class such as power to keep only those.`}</div>
    `}n(v,"renderTargetFilter");export{v as r};
//# sourceMappingURL=target-filter-qwayTFUQ.js.map
