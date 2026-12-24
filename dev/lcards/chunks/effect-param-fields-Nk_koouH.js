var t=Object.defineProperty;var a=(l,e)=>t(l,"name",{value:e,configurable:true});import{b as i}from"./lcards-main-DwGTr9sB.js";import"./lcards-asset-source-picker-fGBnAyo7.js";import{w as n}from"./lcards-color-picker-C8Olu9zP.js";function u(l,e){return(l??[]).filter(r=>n(r.when,e))}a(u,"visibleParamSpecs");function f({hass:l,spec:e,value:r,onChange:o}){return i`
        <lcards-asset-source-picker
            .hass=${l}
            .value=${r}
            .label=${e.label}
            .assetTypes=${["model"]}
            .accept=${["model/*"]}
            .assetLabel=${"Built-in model"}
            .assetHelper=${e.helper??""}
            .customHelper=${"A .glb or .gltf file: /local/... (in /config/www) or an https:// URL."}
            .mediaHelper=${"Your own models: put .glb files in /config/www/lcards/models, then find them under LCARdS, My models."}
            @value-changed=${s=>{s.stopPropagation(),o(s.detail.value||void 0)}}>
        </lcards-asset-source-picker>
    `}a(f,"renderModelParamField");export{f as r,u as v};
//# sourceMappingURL=effect-param-fields-Nk_koouH.js.map
