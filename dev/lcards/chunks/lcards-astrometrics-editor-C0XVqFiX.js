var Bt=Object.defineProperty;var ha=(i,e,t)=>e in i?Bt(i,e,{enumerable:true,configurable:true,writable:true,value:t}):i[e]=t;var c=(i,e)=>Bt(i,"name",{value:e,configurable:true});var Ut=(i,e,t)=>ha(i,typeof e!="symbol"?e+"":e,t);import{bw as Ft,bn as Ui,bx as ua,bf as W,bd as Fi,by as pa,bz as Vt,bA as ma,bB as Ht,bC as fa,bD as ba,a1 as jt,i as _e,g as le,A as g,b as p,w as j,_ as Ot,bE as ya,bF as ga,bG as Vi,bH as _a,bI as Hi,bJ as wa,bK as Kt,bL as va,bM as $a,k as ka,m as Ki,o as Gi,bN as xa,bi as Sa,bO as Tt,l as Gt,Z as Wi,Y as Wt,bP as Yt,bQ as Aa}from"./lcards-main-DSQFKyJq.js";import{f as dt,L as C,b as ja,s as Oa,n as Ta,a as Ea}from"./LCARdSBaseEditor-UDbTcVcm.js";import{A as I,c as Yi,y as Pa}from"./lcards-yaml-editor-CUTPXSds.js";import"./lcards-form-section-vyPhKxLi.js";import{r as we,e as Na,m as za}from"./lcards-message-BA7vm-b_.js";import{astrometricsSchema as Q,objectSchema as Ca}from"./astrometrics-schema-q45tPik5.js";import{c as Ia}from"./studio-history-CTJ17rfd.js";import{S as qt}from"./volume-CMfIHweo.js";import"./lcards-color-picker-BSG0fLaL.js";import"./lcards-color-list-Dr4Rwee6.js";import"./lcards-text-field-editor-CtGTR0Va.js";import"./lcards-color-section-v2-CA9ddYbZ.js";import"./lcards-background-animation-editor-BFkG4Bpj.js";import{B as ee}from"./label-text-DMqiOmnJ.js";const V=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$9"),He=c(i=>!!i&&(i===Ft||Array.isArray(i.allOf)&&i.allOf.includes(Ft)),"isPlainColor"),ht=c(i=>He(i)||Array.isArray(i?.anyOf)&&i.anyOf.some(He)&&i.anyOf.every(e=>He(e)||X(e)),"isColor"),Jt=c(i=>$(i,"array")&&ht(i.items),"isColorArray"),Re=c(i=>V(i?.["x-ui-hints"])?i["x-ui-hints"]:{},"uiHints"),$=c((i,e)=>i?.type===e||Array.isArray(i?.type)&&i.type.includes(e),"hasType"),Z=c(i=>$(i,"number")||$(i,"integer"),"isNumberSchema"),qi=c(i=>$(i,"array")&&(Z(i.items)||!!ve(i.items)),"isNumberArray"),be=c(i=>qi(i)&&i.minItems!==void 0&&i.minItems===i.maxItems&&i.minItems>=2&&i.minItems<=4,"isTuple"),Ma=c(i=>{if(!$(i,"array")||i.minItems!==2||i.maxItems!==2)return false;const e=ve(i.items)??i.items;return Z(e)&&Number.isFinite(e.minimum)&&Number.isFinite(e.maximum)},"isRange"),La=c(i=>ve(i?.items)??i?.items??{},"rangeItem"),Qt=c(i=>Array.isArray(i?.oneOf)&&i.oneOf.length===2&&i.oneOf.some(e=>$(e,"string")&&!e.enum)&&i.oneOf.some(e=>be(e)&&e.minItems===3),"isPointRef"),X=c(i=>$(i,"object")&&!!i?.properties?.entity&&Array.isArray(i?.required)&&i.required.includes("entity"),"isBindingSchema"),De=c(i=>$(i,"string")&&!i.enum&&typeof i.pattern=="string","isTemplateSchema");function ve(i){const e=i?.anyOf;if(!Array.isArray(e)||!e.some(X))return null;const t=e.filter(a=>!X(a)&&!De(a));return t.length===1&&Z(t[0])?t[0]:null}c(ve,"settingNumber");const J=c(i=>V(i)&&typeof i.entity=="string","isBoundValue"),se=c(i=>(i?.oneOf??i?.anyOf??[]).find(X)??null,"bindingBranch");function Ra(i){const e=(i?.oneOf??i?.anyOf??[]).find(t=>t?.type==="array");return e?.items&&se(e.items)?e.items:null}c(Ra,"pairItemSchema");const Da=c(i=>(i?.oneOf??i?.anyOf??[]).some(De),"takesTemplate"),Y=c(i=>typeof i=="string"&&/\[\[\[|\{\{|\{[A-Za-z_]/.test(i),"isTemplateValue"),Ke=c(i=>!!se(i)?.properties?.views,"isTour"),me=c(i=>$(i,"object")&&V(i.properties)&&!i.additionalProperties,"isWalkable"),Ba=new Set(["tap_action","hold_action"]);function ue(i,e){if(!V(i)||e&&Ba.has(e))return"yaml";if(ht(i))return"color";const t=Re(i).widget;if(t==="font"||i.format==="font-family")return"font";if(t==="rate")return"rate";if(t==="date")return"date";if(t==="shape"&&Array.isArray(i.enum))return"shape";if(t==="textDefault")return"textDefault";if(Ma(i))return"range";if(Jt(i))return"colorList";if(Qt(i))return"pointRef";if(ve(i))return"number";const a=i.oneOf??i.anyOf;if(Array.isArray(a)){if(a.length===2&&a.some(n=>$(n,"string")&&!n.enum)&&a.some(X))return"text";const s=a.filter(n=>!X(n)&&!De(n));if(s.length===1&&$(s[0],"boolean"))return"boolean";if(s.length===2){if(s.some(ht)&&s.some(Jt))return"colorList";if(s.some(Z)&&s.some(be))return"numberOrTuple";if(s.some(n=>$(n,"boolean"))&&s.some(me))return"boolOrObject";if(s.some(n=>$(n,"boolean"))&&s.some(Z))return"boolOrNumber";if(s.some(n=>$(n,"boolean"))&&s.some(n=>$(n,"array")&&$(n.items,"string")))return"boolOrList";if(s.some(me)&&s.some(n=>!me(n)&&!$(n,"boolean")))return"valueOrObject"}return Ji(i)?"choice":"yaml"}return i.const!==void 0?"yaml":Array.isArray(i.enum)&&i.enum.every(s=>typeof s=="string")?"enum":$(i,"boolean")&&!Array.isArray(i.type)?"boolean":Z(i)&&!Array.isArray(i.type)?"number":$(i,"string")&&(i.assetSource==="model"||i.assetSource==="image")?"asset":$(i,"string")&&!Array.isArray(i.type)||Array.isArray(i.type)&&i.type.every(s=>["string","number","integer"].includes(s))?"text":$(i,"array")?be(i)?"tuple":qi(i)&&!$(i.items,"string")?"numbers":$(i.items,"string")&&!i.items.enum?"strings":Qt(i.items)?"pointList":V(i.items?.properties)?"objectList":"yaml":me(i)?"object":"yaml"}c(ue,"fieldKind");function Ji(i){const e=i?.oneOf??i?.anyOf;if(!Array.isArray(e))return null;const t=e.filter(r=>!X(r)&&!De(r)),a=t.filter(r=>$(r,"string")&&Array.isArray(r.enum)),s=t.some(r=>$(r,"boolean")),n=t.some(Z);return!a.length||a.length+(s?1:0)+(n?1:0)!==t.length?null:{words:a.flatMap(r=>r.enum),bool:s,number:n}}c(Ji,"choiceOptions");function Ua(i,{bool:e,number:t}){if(i===""||i===void 0||i===null)return;if(e&&(i==="true"||i===true))return true;if(e&&(i==="false"||i===false))return false;const a=Number(i);return t&&String(i).trim()!==""&&Number.isFinite(a)?a:String(i)}c(Ua,"choiceValue");function Fa(i){const e=Re(i).selector;if(e?.number)return e;const t=ve(i)??i,a=$(t,"integer"),{minimum:s,maximum:n}=t??{};return Number.isFinite(s)&&Number.isFinite(n)?{number:{mode:"slider",min:s,max:n,step:a?1:"any"}}:{number:{mode:"box",min:s,max:n,step:a?1:"any"}}}c(Fa,"numberSelector");function Va(i,e){const t=String(i??""),a=t.match(/(per )?scene units?(\s*\/\s*s\b| a second| per second)?/);if(a&&!a[1])return`${e||"units"}${a[2]?"/s":""}`;if(/\bpx (per|a) second\b/.test(t))return"px/s";if(/\bpx\b|\bpixels\b/.test(t))return"px";if(/\bmetres\b/.test(t))return"m"}c(Va,"unitSuffix");function Ha(i,e,t){return t&&/scene units/.test(String(e??""))?`${i} (${t})`:i}c(Ha,"unitsLabel");const Ka=[{id:"main",header:"",icon:""},{id:"appearance",header:"Appearance",icon:"mdi:palette-outline"},{id:"position",header:"Position and motion",icon:"mdi:axis-arrow"},{id:"visibility",header:"Visibility and distance",icon:"mdi:map-marker-distance"},{id:"actions",header:"Actions and tags",icon:"mdi:gesture-tap"},{id:"advanced",header:"Advanced",icon:"mdi:tune-variant"}],Ga={appearance:["opacity"],position:["at","rotation","face","spin"],visibility:["visible","min_distance","max_distance","fade","hide_in_systems","look"],actions:["tags","tap_action","hold_action","view"]},Wa=/(^|_)(colou?rs?|opacity|glow|dash|blend|material|scanlines|edges)$|^(colou?r_|line_width|width|image|scan|fill$|style|falloff|pulse$)/,Ya=new Set(["occlude"]);function qa(i,e){const t=Re(e).group;if(typeof t=="string")return t;for(const[a,s]of Object.entries(Ga))if(s.includes(i))return a;return Ya.has(i)?"advanced":Wa.test(i)?"appearance":"main"}c(qa,"groupOf");const Ja={backdrop:"mdi:weather-night",stars:"mdi:star-four-points-outline",dust:"mdi:blur",labels:"mdi:label-outline",clock:"mdi:clock-outline",buttons:"mdi:gesture-tap-button",limits:"mdi:arrow-expand-all",target:"mdi:crosshairs",fill:"mdi:texture-box",effect:"mdi:texture-box",deform:"mdi:waves",cells:"mdi:grid",ring_labels:"mdi:label-multiple-outline",axis_labels:"mdi:label-multiple-outline",pulse:"mdi:pulse",clouds:"mdi:weather-cloudy",text:"mdi:format-text",default:"mdi:format-text",styles:"mdi:format-list-text",outline:"mdi:vector-polygon",animation:"mdi:animation-play",sky:"mdi:weather-sunset",body:"mdi:earth",orbit:"mdi:orbit",well:"mdi:chart-bell-curve",edges:"mdi:vector-square",major:"mdi:grid-large",scan:"mdi:radar",band:"mdi:ring",faces:"mdi:cube-outline",rim:"mdi:circle-outline",core:"mdi:circle-slice-8",nucleus:"mdi:circle-small",coma:"mdi:blur-radial",tail:"mdi:arrow-right-thin",ion_tail:"mdi:arrow-right-thin",dust_tail:"mdi:weather-windy",activity:"mdi:sun-thermometer-outline",arms:"mdi:rotate-orbit",bar:"mdi:minus",spectrum:"mdi:looks",glow:"mdi:brightness-7"};function te(i,e){const t=Ja[i];return t||(e==="objectList"?"mdi:format-list-bulleted":e==="item"?"mdi:circle-medium":e==="yaml"?"mdi:code-braces":"mdi:tune-variant")}c(te,"sectionIcon");const ut=c(i=>(i?.oneOf??i?.anyOf??[]).find(me)??null,"objectAlternative");function Qa(i){const e=ut(i);if(!e)return null;const t=(i.oneOf??i.anyOf).find(s=>s!==e),a=Object.keys(e.properties);return a.find(s=>e.properties[s]===t)??a[0]??null}c(Qa,"shorthandKey");function Zt(i,e){for(const t of String(i??"").matchAll(/\[([^\]]+)\]/g)){const a=t[1].split(",").map(s=>s.trim());if(a.length===e&&a.every(s=>s&&s.length<=16&&!/^-?\d/.test(s)))return a}return Array.from({length:e},(t,a)=>String(a+1))}c(Zt,"tupleLabels");const Za=c(i=>be(i)?i.minItems:(i?.oneOf??i?.anyOf)?.find(be)?.minItems??0,"tupleSize");function Ae(i){const e=String(i).replace(/_/g," ");return e.charAt(0).toUpperCase()+e.slice(1)}c(Ae,"labelFor");function Ge(i){const e=String(i??"").trim();if(!e)return"";const t=e.split(new RegExp("(?<=[.!?])\\s+")).map(n=>n.trim()).filter(Boolean),a=t[0],s=t.slice(1).find(n=>/^Default\b/.test(n));return s?`${a} ${s}`:a}c(Ge,"helperText");function Xa(i,e){const t=String(i??"").split(/;\s+/).map(n=>es(n,e)),a=t[0];if(!a||a.values===null)return a;const s=new Set(a.values);for(const n of t.slice(1))n&&n.key===a.key&&n.values&&n.values.forEach(r=>s.add(r));return{key:a.key,values:[...s]}}c(Xa,"scopeOf");function es(i,e){const t=/^([a-z_]+(?: [a-z_]+)?(?:(?:, | or | and )[a-z_]+)*)(?: \([^)]*\))?:\s/.exec(i);if(!t)return null;const a=t[1],s=/^([a-z_]+) ([a-z_]+)$/.exec(a);if(s&&Array.isArray(e[s[1]]?.enum)&&e[s[1]].enum.includes(s[2]))return{key:s[1],values:[s[2]]};const n=a.split(/, | or | and /).map(r=>r.trim());if(n.some(r=>r.includes(" ")))return null;for(const[r,l]of Object.entries(e)){const o=Array.isArray(l?.enum)?l.enum:null;if(o&&n.every(d=>o.includes(d)))return{key:r,values:n}}return n.length===1&&e[n[0]]!==void 0?{key:n[0],values:null}:null}c(es,"scopeOfSegment");function ts(i,e,t){if(t?.[i]!==void 0)return true;const a=Xa(e[i]?.description,e);if(!a||a.key===i)return true;const s=t?.[a.key]??e[a.key]?.default;return a.values===null?s!==void 0:s===void 0?true:a.values.includes(s)}c(ts,"appliesTo");function is(i,e){const t=(i?.oneOf??[]).find(n=>n?.properties?.type?.const===e);if(!t)return null;const a={};for(const n of t.allOf??[])Object.assign(a,n?.properties??{});const s={...t.properties};delete s.type;for(const n of Object.keys(s))delete a[n];return{branch:t,own:s,common:a}}c(is,"objectBranch");const Pe=c(i=>i==null||i===""||typeof i=="number"&&Number.isNaN(i)||Array.isArray(i)&&i.length===0||V(i)&&Object.keys(i).length===0,"isUnset");function We(i,e,t){const a={...i??{}};return Pe(t)?delete a[e]:a[e]=t,a}c(We,"withKey");function as(i){const e=String(i??"").split(/[\s,]+/).filter(Boolean).map(Number).filter(t=>Number.isFinite(t));return e.length?e:void 0}c(as,"parseNumbers");function ss(i){if(!V(i))return"";const e=[i.shape??i.material??i.sky].filter(Boolean).map(String),t=i.radius??i.size;(typeof t=="number"||Array.isArray(t))&&e.push(Array.isArray(t)?t.map(s=>J(s)?"entity":Y(s)?"template":s).join(" x "):String(t)),i.type==="system"&&i.units&&e.push(`in ${i.units}`),typeof i.at=="string"&&e.push(`at ${i.at}`),!e.length&&typeof i.from=="string"&&typeof i.to=="string"&&e.push(`${i.from} to ${i.to}`),!e.length&&i.type==="path"&&Array.isArray(i.points)&&e.push(`${i.points.length} points`),!e.length&&typeof i.point=="string"&&e.push(`behind ${i.point}`),i.visible===false&&e.push("hidden");const a=ne(i);return a.length&&e.push(`follows ${a.join(", ")}`),e.join(" · ")}c(ss,"objectSummary");const ns=new Set(["label","text","tap_action","hold_action","card"]);function ne(i){const e=new Set,t=c(a=>{if(J(a)){e.add(a.entity?String(a.entity):"an entity");return}if(typeof a=="string"){/\[\[\[|\{\{|\{[A-Za-z_]/.test(a)&&e.add("a template");return}if(Array.isArray(a)){a.forEach(t);return}if(V(a))for(const[s,n]of Object.entries(a))ns.has(s)||t(n)},"walk");return t(i),[...e]}c(ne,"boundIn");const rs=c((i,e)=>e.some(t=>ne(i?.[t]).length>0),"keysBound");function pt(i,e){const t=new Set([...e].map(String));let a=1;for(;t.has(`${i}${a}`);)a++;return`${i}${a}`}c(pt,"freshId");const Xt={grid:c(i=>({size:200*i,line_spacing:10*i}),"grid"),volume:c(i=>({radius:[50*i,100*i],height:[0,10*i]}),"volume"),sphere:c(i=>({radius:10*i}),"sphere"),image:c(i=>({size:200*i}),"image"),glow:c(i=>({size:60*i}),"glow"),nebula:c(i=>({radius:100*i}),"nebula"),model:c(i=>({size:50*i}),"model"),belt:c(i=>({radius:[80*i,100*i],size:[.4*i,1.6*i]}),"belt"),asteroid:c(i=>({size:4*i}),"asteroid"),comet:c(i=>({nucleus:{size:2*i},coma:{size:10*i},tail:{length:60*i}}),"comet"),cube:c(i=>({size:20*i}),"cube")},os=new Set(["path","beam","trail","satellites"]);function ls(i){if(!(i>0)||!Number.isFinite(i))return 1;const e=i/280;if(e>=1/3&&e<=3)return 1;const t=Math.floor(Math.log10(e)),a=e/10**t,s=a<1.5?1:a<3.5?2:a<7.5?5:10;return Number((s*10**t).toPrecision(1))}c(ls,"viewScale");function cs(i,e,t,a={}){const s={type:i,id:pt(i,e)},n=a.scale??1,r=a.at,l=Array.isArray(r)?r:[0,0,0],o=c(m=>[l[0]+m*n,l[1],l[2]].map(R),"end");r!==void 0&&!os.has(i)&&(s.at=r);const[d,u]=t;switch(i){case"model":s.src="builtin:constitution_class_refit";break;case"ring":s.radius=R(50*n);break;case"path":d&&u?s.points=[d,u]:s.points=[o(-50),o(50)];break;case"beam":s.from=d??o(-50),s.to=u??o(50);break;case"trail":d&&(s.point=d);break;case"galaxy":s.radius=R(100*n);break;case"satellites":s.object=a.sphere??"earth",s.group="gps",s.heights="diagram",s.orbits=true;break}if(n!==1&&Xt[i]&&!(i==="model"&&a.real)){const m=c(h=>Array.isArray(h)?h.map(R):V(h)?Object.fromEntries(Object.entries(h).map(([f,b])=>[f,m(b)])):R(h),"scaled");for(const[h,f]of Object.entries(Xt[i](n)))s[h]=m(f)}return s}c(cs,"newObject");function ds(i,e){if(!i||e.shape===i.shape)return e;const t={...e},a=c(n=>Array.isArray(n)?Number(n[1]??n[0]):Number(n),"outer"),s=c(n=>Array.isArray(n)?Math.max(...n.map(Number)):Number(n),"widest");if(i.type==="grid"){const n=(e.shape??"plane")==="plane";n&&t.size===void 0&&i.radius!==void 0&&(t.size=R(a(i.radius)*2)),!n&&t.radius===void 0&&i.size!==void 0&&(t.radius=R(s(i.size)/2))}else if(i.type==="volume"&&(e.shape==="box"&&t.size===void 0&&i.radius!==void 0&&(t.size=R(a(i.radius))),(e.shape??"sector")==="sector"&&t.radius===void 0&&i.size!==void 0)){const n=s(i.size);t.radius=[R(n/2),R(n)]}return t}c(ds,"reshape");function R(i){return Number.isFinite(i)&&i!==0?Number(i.toPrecision(3)):i}c(R,"round");const hs=40,us=.1,oe=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$8");function D(i){return oe(i)&&oe(i.views)?i.views:{}}c(D,"viewsOf");function ps(i){const e=D(i),t=i?.view;return t!==void 0&&e[t]?String(t):Object.keys(e)[0]}c(ps,"startViewName");function ms(i,e){let t=null,a=us;for(const[s,n]of Object.entries(e)){const r=Math.hypot(n[0]-i[0],n[1]-i[1],n[2]-i[2]);r<=a&&(t=s,a=r)}return t}c(ms,"pointAt");function fs(i,e,t={}){const{fov:a,projection:s,...n}=oe(t)?t:{},r={...n,target:ms(i.target,e)??i.target,yaw:i.yaw,tilt:i.tilt,distance:i.distance};return i.projection==="orthographic"?r.projection="orthographic":(i.fov!==hs||t?.fov!==void 0)&&(r.fov=i.fov),r}c(fs,"captureView");function bs(i){let e=1;for(;`view${e}`in i;)e++;return`view${e}`}c(bs,"freshViewName");function ye(i,e){const t={...oe(i)?i:{}};return Object.keys(e).length?t.views=e:delete t.views,t.view!==void 0&&!(t.view in e)&&delete t.view,Object.keys(t).length?t:void 0}c(ye,"withViews");function ei(i,e,t){return ye(i,{...D(i),[e]:t})}c(ei,"setView");function ys(i,e){const{[e]:t,...a}=D(i);return ye(i,a)}c(ys,"deleteView");function ti(i,e,t){const a=Object.entries(D(i)),s=a.findIndex(([r])=>r===e),n=s+t;return s<0||n<0||n>=a.length?ye(i,D(i)):([a[s],a[n]]=[a[n],a[s]],ye(i,Object.fromEntries(a)))}c(ti,"moveView");function gs(i,e,t){return e.trim()?e!==t&&e in i?`There is already a view named ${e}.`:null:"A view needs a name."}c(gs,"viewNameProblem");function _s(i,e,t){if(e===t)return i;const a=i.camera,s=Object.fromEntries(Object.entries(D(a)).map(([r,l])=>[r===e?t:r,l])),n=mt({...i},e,t);return n.camera={...ye(a,s),...a?.view===e?{view:t}:{}},n}c(_s,"renameView");function mt(i,e,t){if(Array.isArray(i))return i.map(s=>mt(s,e,t));if(!oe(i))return i;const a={};for(const[s,n]of Object.entries(i))a[s]=s==="camera"?n:mt(n,e,t);return a.action==="fly-to"&&a.view===e&&a.card===void 0&&(a.view=t),a}c(mt,"renameFlyTo");function ws(i){if(!oe(i))return"";const e=c(a=>typeof a=="number"?Math.round(a*10)/10:a,"r"),t=Array.isArray(i.target)?i.target.map(e).join(", "):i.target;return[t!==void 0?`at ${t}`:null,i.yaw!==void 0?`yaw ${e(i.yaw)}`:null,i.tilt!==void 0?`tilt ${e(i.tilt)}`:null,i.distance!==void 0?`distance ${e(i.distance)}`:null,i.projection==="orthographic"?"flat":null].filter(Boolean).join(" · ")}c(ws,"viewSummary");const vs={id:"galaxy",kind:"scene",title:"Galaxy with territories",summary:"A galaxy disc with Federation and Borg space and a route",description:"A galaxy disc with its core, Federation and Borg space as see-through volumes, crossing beams, a planet with an away team (it appears as you fly in) and a route between two stars.",icon:"mdi:star-four-points-outline",params:[],build:c(()=>({views:{galaxy:{target:"core",yaw:20,tilt:35,distance:280},map:{target:"core",tilt:90,distance:300},planet:{target:"nimbus",yaw:60,tilt:20,distance:40}},camera:{view:"galaxy"},backdrop:{stars:{count:2500}},points:[{id:"core",xyz:[0,0,0],label:"GALACTIC CORE",style:"title"},{id:"sagittarius",polar:[45,300],label:"Sagittarius Arm",style:"major"},{id:"federation",polar:[75,135],alt:22,label:"FEDERATION",style:"major",color:"var(--lcars-blue)"},{id:"borg",polar:[30,345],alt:44,label:"BORG SPACE",style:"major",color:"var(--lcars-green)"},{id:"talos",polar:[52,310],marker:"dot",label:"Talos IV",style:"tiny",max_distance:200},{id:"vega",polar:[64,160],marker:"triangle",label:"Vega",style:"minor"},{id:"nimbus",polar:[72,236],alt:12,marker:"reticle",label:"NIMBUS III",tap_action:{action:"fly-to",view:"planet"}},{id:"away",latlon:[10,40],object:"planet",alt:.3,marker:"dot",label:"AWAY TEAM",style:"tiny",color:"var(--lcars-orange)",max_distance:100}],objects:[{type:"grid",shape:"disc",radius:100,pattern:"polar",line_spacing:10,spoke_count:36,major:{row_interval:3},ring_labels:{step:10,radius:106}},{type:"ring",radius:100,width:3,color:"theme:colors.ui.secondary"},{type:"volume",id:"federation_space",shape:"sector",radius:[55,95],angle:[100,170],height:[-6,18],cells:{ring:10,angle:10,layer:8},color:"var(--lcars-blue)",tap_action:{action:"fly-to"}},{type:"volume",shape:"sector",radius:[18,42],angle:[330,360],height:[0,40],color:"var(--lcars-green)"},{type:"glow",at:"core",size:70},{type:"beam",from:[-180,0,0],to:[180,0,0]},{type:"beam",from:[0,0,-180],to:[0,0,180]},{type:"sphere",id:"planet",at:"nimbus",radius:6,spin:8,max_distance:100},{type:"ring",at:"nimbus",radius:10,inclination:20,width:1.5,max_distance:100},{type:"path",points:["talos","vega"],arc:12,dash:[6,4],color:"var(--lcars-orange)"}]}),"build")},$s={id:"sector_map",kind:"scene",title:"Sector map",summary:"A flat lettered grid, seen from above, filled cell by cell",description:"A flat lettered grid seen from straight above, territories filled cell by cell; the tilt is locked, so a drag pans the map.",icon:"mdi:grid",params:[],build:c(()=>({views:{map:{target:[0,0,0],tilt:90,distance:1250,projection:"orthographic"}},camera:{view:"map",limits:{tilt:[90,90]}},objects:[{type:"grid",id:"sectors",shape:"plane",size:[1200,600],line_spacing:40,axis_labels:{columns:"letters",rows:"numbers",column_start:"AD"},cells:[{from:"AF3",to:"AH6",color:"var(--lcars-blue)",opacity:.3,shade:.4,edges:true},{from:"AL2",to:"AO5",color:"var(--lcars-green)",opacity:.25,shade:.4},{from:"AL9",to:"AP12",color:"var(--lcars-red)",opacity:.3,shade:.4}]}],points:[{id:"ufp",cell:"AG4",object:"sectors",label:"UNITED FEDERATION OF PLANETS",style:"major"},{id:"sb10",cell:"AJ2",object:"sectors",offset:[8,0,12],marker:"triangle",label:"Starbase 10"},{id:"achernar",cell:"AN3",object:"sectors",marker:"diamond",label:"Achernar"},{id:"qualor",cell:"AL6",object:"sectors",marker:"dot",label:"Qualor",style:"tiny",max_distance:1300}]}),"build")},ks={id:"sky_dome",kind:"scene",title:"Sky dome: the sun and moon",summary:"The sun and moon over your home, where they are now",description:"A dome over your home with the sun and moon where they are now and today's tracks across the sky, from your Home Assistant location.",icon:"mdi:weather-sunset",params:[],build:c(()=>({views:{horizon:{target:[0,15,0],yaw:180,tilt:28,distance:260},zenith:{target:[0,0,0],tilt:90,distance:260}},camera:{view:"horizon"},objects:[{type:"grid",id:"sky",shape:"dome",radius:100,pattern:"both",line_spacing_deg:15},{type:"ring",radius:100,width:3,color:"theme:colors.ui.primary"},{type:"path",sky:"sun",object:"sky",dash:[6,4],color:"var(--lcars-yellow)"},{type:"path",sky:"moon",object:"sky",dash:[6,4],color:"var(--lcars-blue)"}],points:[{id:"sun",sky:"sun",object:"sky",marker:"reticle",label:"SOL"},{id:"moon",sky:"moon",object:"sky",marker:"moon_phase",label:"LUNA"},{id:"north",altaz:[0,0],object:"sky",label:"N",style:"major",overlap:true},{id:"east",altaz:[90,0],object:"sky",label:"E",style:"major",overlap:true},{id:"south",altaz:[180,0],object:"sky",label:"S",style:"major",overlap:true},{id:"west",altaz:[270,0],object:"sky",label:"W",style:"major",overlap:true}]}),"build")},ii=[["mercury","MERCURY",20,1.2,24,40,7,48.3],["venus","VENUS",30,2,16,150,3.39,76.7],["earth","EARTH",42,2.4,10,250,0,0],["mars","MARS",56,1.6,6,320,1.85,49.6],["jupiter","JUPITER",82,5,2.5,100,1.3,100.5],["saturn","SATURN",112,4.2,1.6,200,2.49,113.7],["uranus","URANUS",138,3,1.1,20,.77,74],["neptune","NEPTUNE",160,3,.8,280,1.77,131.8],["pluto","PLUTO",184,.9,.55,160,17.16,110.3]],xs={mercury:{image:"builtin:mercury_messenger"},venus:{fill:{effect:{preset:"clouds"}}},earth:{image:"builtin:earth_blue_marble"},mars:{image:"builtin:mars_viking"},jupiter:{image:"builtin:jupiter_cassini"},saturn:{fill:{effect:{preset:"ringed_giant"}}},uranus:{fill:{effect:{preset:"ice_giant"}}},neptune:{fill:{effect:{preset:"storm_giant"}}},pluto:{image:"builtin:pluto_new_horizons"}},Ss={id:"solar_system",kind:"scene",title:"Solar system",summary:"The Sun, eight planets and Pluto on their tilted orbits, with maps",description:"The Sun, eight planets and Pluto, each orbit tilted as the real one is and each planet with its map or planet type, Saturn with its rings and the Moon going round the Earth. Tap a planet to fly to it.",icon:"mdi:orbit",params:[],build:c(()=>({views:{system:{target:"sun",yaw:20,tilt:40,distance:440},top:{target:"sun",tilt:90,distance:460},earth:{target:"earth",yaw:30,tilt:20,distance:22}},camera:{view:"system"},backdrop:{stars:{count:2e3}},points:[{id:"sun",xyz:[0,0,0],label:"SOL",style:"major"},...ii.map(([i,e,t,,,a])=>({id:i,polar:[t,a],object:`${i}_orbit`,marker:"dot",label:e,style:"minor",tap_action:{action:"fly-to"}})),{id:"moon",polar:[5,0],object:"moon_orbit",marker:"dot",label:"LUNA",style:"tiny",max_distance:80}],objects:[{type:"glow",at:"sun",size:40,color:"var(--lcars-yellow)"},{type:"sphere",id:"sun_body",at:"sun",radius:5,fill:{color:"var(--lcars-yellow)"},color:"var(--lcars-orange)",line_spacing_deg:30},...ii.flatMap(([i,,e,t,a,,s,n])=>[{type:"ring",id:`${i}_orbit`,radius:e,spin:a,width:1,color:"theme:colors.ui.secondary",opacity:.6,...s?{rotation:[s,n,0]}:{}},{type:"sphere",id:`${i}_body`,at:i,radius:t,...xs[i],line_spacing_deg:30,line_width:.5,spin:i==="earth"?20:15}]),{type:"ring",id:"saturn_rings",at:"saturn",radius:9.8,inclination:27,band:{image:"builtin:saturn_rings",inner_radius:4.66}},{type:"ring",id:"moon_orbit",at:"earth",radius:5,spin:40,width:1,dash:[3,3],opacity:.6,max_distance:80},{type:"sphere",id:"moon_body",at:"moon",radius:.6,image:"builtin:moon_lroc",line_spacing_deg:45,line_width:.5,max_distance:80}]}),"build")},As={id:"federation_map",kind:"scene",title:"Federation map",summary:"The Alpha and Beta Quadrant powers as territories on a disc",description:"The Alpha and Beta Quadrant powers as territories on a disc, their capitals, the Romulan Neutral Zone and a route from Earth to Qo'noS.",icon:"mdi:map-legend",params:[],build:c(()=>({views:{overview:{target:[0,0,-10],yaw:200,tilt:50,distance:350},top:{target:[0,0,0],tilt:90,distance:300,projection:"orthographic"},sol:{target:"earth",yaw:220,tilt:35,distance:80}},camera:{view:"overview"},backdrop:{stars:{count:1500}},points:[{id:"federation",polar:[60,165],alt:14,label:"UNITED FEDERATION OF PLANETS",style:"major",color:"var(--lcars-blue)"},{id:"klingon",polar:[80,45],alt:14,label:"KLINGON EMPIRE",style:"major",color:"var(--lcars-red)"},{id:"romulan",polar:[90,320],alt:14,label:"ROMULAN STAR EMPIRE",style:"major",color:"var(--lcars-green)"},{id:"cardassian",polar:[85,235],alt:14,label:"CARDASSIAN UNION",style:"major",color:"var(--lcars-orange)"},{id:"earth",polar:[45,170],marker:"reticle",label:"Earth",tap_action:{action:"fly-to",view:"sol"}},{id:"vulcan",polar:[52,150],marker:"dot",label:"Vulcan",style:"tiny"},{id:"qonos",polar:[80,40],marker:"diamond",label:"Qo'noS"},{id:"romulus",polar:[95,325],marker:"diamond",label:"Romulus"},{id:"cardassia",polar:[90,230],marker:"diamond",label:"Cardassia Prime"},{id:"neutral_zone",polar:[60,330],label:"NEUTRAL ZONE",style:"tiny",color:"var(--lcars-green)"}],objects:[{type:"grid",shape:"disc",radius:130,pattern:"polar",line_spacing:10,spoke_count:36,major:{row_interval:3},opacity:.6},{type:"ring",radius:130,width:2,color:"theme:colors.ui.secondary"},{type:"volume",id:"federation_space",shape:"sector",radius:[25,75],angle:[130,200],height:[-4,6],color:"var(--lcars-blue)",tap_action:{action:"fly-to"}},{type:"volume",id:"klingon_space",shape:"sector",radius:[50,110],angle:[15,75],height:[-4,6],color:"var(--lcars-red)",tap_action:{action:"fly-to"}},{type:"volume",id:"romulan_space",shape:"sector",radius:[65,120],angle:[295,350],height:[-4,6],color:"var(--lcars-green)",tap_action:{action:"fly-to"}},{type:"volume",id:"cardassian_space",shape:"sector",radius:[60,115],angle:[210,255],height:[-4,6],color:"var(--lcars-orange)",tap_action:{action:"fly-to"}},{type:"ring",radius:62,arc:[295,350],width:2,dash:[6,4],color:"var(--lcars-green)"},{type:"path",points:["earth","qonos"],arc:10,dash:{pattern:[6,4],speed:20},color:"var(--lcars-orange)"},{type:"glow",at:[0,0,0],size:40,opacity:.6}]}),"build")},js={id:"starbase_approach",kind:"scene",title:"Starbase approach",summary:"A starship flying into Earth Spacedock, to scale",description:"The built-in refit Constitution-class starship on its way into Earth Spacedock through the space doors, with its bridge and nacelles marked and the approach lane drawn. To scale: the ship is 305 m long, Spacedock about 5.5 km tall and its doors 700 m wide.",icon:"mdi:space-station",params:[],build:c(()=>({views:{approach:{target:[0,90,15],yaw:125,tilt:20,distance:300},starbase:{target:"dock",yaw:200,tilt:30,distance:420},ship:{target:"ship_centre",yaw:140,tilt:25,distance:50}},camera:{view:"approach"},backdrop:{stars:{count:2e3}},points:[{id:"ship_centre",xyz:[0,129,41]},{id:"ship_name",at:"ship_centre",offset:[0,12,0],label:"USS ENTERPRISE",style:"major",tap_action:{action:"fly-to",view:"ship"}},{id:"bridge",object:"ship",part:"bridge",marker:"dot",label:"BRIDGE",style:"tiny"},{id:"port",object:"ship",part:"nacelle_port",marker:"dot",label:"PORT NACELLE",style:"tiny"},{id:"starboard",object:"ship",part:"nacelle_starboard",marker:"dot",label:"STARBOARD NACELLE",style:"tiny"},{id:"doors",xyz:[0,62,-9],marker:"dot",label:"SPACE DOORS",style:"minor"},{id:"dock",at:"doors",offset:[0,50,0],label:"SPACEDOCK",style:"major",tap_action:{action:"fly-to",view:"starbase"}}],objects:[{type:"model",id:"ship",src:"builtin:constitution_class_refit",at:"ship_centre",size:26.7,rotation:[0,180,0],scan:{period:6},animation:"all"},{type:"model",id:"spacedock",src:"builtin:earth_spacedock",at:[0,-110,-110],size:480,material:"original"},{type:"path",points:["ship_centre","doors"],dash:{pattern:[4,6],speed:-30},color:"var(--lcars-orange)"}]}),"build")},Os={id:"deep_space_nine",kind:"scene",title:"Deep Space 9",summary:"Deep Space 9 with its parts marked, the wormhole and Bajor",description:"The built-in Deep Space 9 station with Ops, the Promenade and its docking pylons marked, the Bajoran wormhole off its bow and Bajor below. Tap a name to fly to it.",icon:"mdi:space-station",params:[],build:c(()=>({views:{station:{target:"ds9_centre",yaw:30,tilt:10,distance:190},ops:{target:"ops",yaw:50,tilt:25,distance:70},wormhole:{target:"wormhole",yaw:150,tilt:8,distance:120},sector:{target:[0,-40,120],yaw:60,tilt:20,distance:520}},camera:{view:"station"},backdrop:{stars:{count:2500}},points:[{id:"ds9_centre",xyz:[0,0,0]},{id:"ds9_name",at:"ds9_centre",offset:[0,70,0],label:"DEEP SPACE 9",style:"major",tap_action:{action:"fly-to",view:"station"}},{id:"ops",object:"ds9",part:"ops",marker:"dot",label:"OPS",style:"minor",tap_action:{action:"fly-to",view:"ops"}},{id:"promenade",object:"ds9",part:"promenade",marker:"dot",label:"PROMENADE",style:"tiny"},{id:"habitat",object:"ds9",part:"habitat_ring",marker:"dot",label:"HABITAT RING",style:"tiny"},{id:"pylon1",object:"ds9",part:"upper_pylon_1",marker:"dot",label:"UPPER PYLON 1",style:"tiny"},{id:"pylon2",object:"ds9",part:"upper_pylon_2",marker:"dot",label:"UPPER PYLON 2",style:"tiny"},{id:"pylon3",object:"ds9",part:"upper_pylon_3",marker:"dot",label:"UPPER PYLON 3",style:"tiny"},{id:"wormhole",xyz:[0,10,300],label:"BAJORAN WORMHOLE",style:"minor",tap_action:{action:"fly-to",view:"wormhole"}},{id:"bajor",xyz:[-160,-260,-40]},{id:"bajor_name",at:"bajor",offset:[0,30,125],label:"BAJOR",style:"minor"}],objects:[{type:"model",id:"ds9",src:"builtin:deep_space_nine",at:"ds9_centre",size:100,material:"original"},{type:"glow",at:"wormhole",size:90,color:"var(--lcars-blue)"},{type:"glow",at:"wormhole",size:40,color:"var(--lcards-moonlight)"},{type:"ring",at:"wormhole",radius:26,rotation:[90,0,0],spin:40,dash:[2,4],width:1.5,color:"var(--lcars-blue)"},{type:"sphere",at:"bajor",radius:120,fill:{effect:{preset:"terran"}},line_spacing_deg:30,line_width:.5,opacity:.3,spin:3}]}),"build")},ft=[0,0,26e3],fe=c((i,e,t=0)=>[i,t,ft[2]+e],"nearSol"),Ts=[[-.0548755604,-.8734370902,-.4838350155],[.4941094279,-.44482963,.7469822445],[-.867666149,-.1980763734,.4559837762]];function Es(i,e,t){const a=i*15*Math.PI/180,s=e*Math.PI/180,n=[Math.cos(s)*Math.cos(a),Math.cos(s)*Math.sin(a),Math.sin(s)],r=Ts.map(o=>o[0]*n[0]+o[1]*n[1]+o[2]*n[2]),l=c(o=>Math.round(o*100)/100,"r");return[l(-r[1]*t),l(r[2]*t),l(-r[0]*t)]}c(Es,"starOffset");const Ps=[["vulcan","Vulcan (40 Eridani)",4.2545,-7.6529,16.26,"dot","var(--lcars-blue)"],["andoria","Andoria (Procyon)",7.655,5.225,11.46,"dot","var(--lcars-blue)"],["tellar","Tellar (61 Cygni)",21.115,38.7494,11.4,"dot","var(--lcars-blue)"],["alpha_centauri","Alpha Centauri",14.66,-60.834,4.37,"dot","var(--lcards-moonlight)"],["wolf_359","Wolf 359",10.9414,7.0147,7.86,"dot","var(--lcards-moonlight)"],["vega","Vega",18.6156,38.7837,25.04,"dot","var(--lcards-moonlight)"],["altair","Altair",19.8464,8.8683,16.73,"dot","var(--lcards-moonlight)"]],Ns=[["qonos","Qo'noS",64,-90,"diamond","var(--lcars-red)"],["romulus","Romulus",112,26,"diamond","var(--lcars-green)"],["remus","Remus",113,27.5,"dot","var(--lcars-green)"],["bajor","Bajor",-46,24,"diamond","var(--lcars-yellow)"],["cardassia","Cardassia Prime",-50.9,26,"diamond","var(--lcars-orange)"]],ai=[["federation","UNITED FEDERATION OF PLANETS","var(--lcars-blue)",[[-4800,23200],[-1200,21800],[2200,23e3],[2600,27200],[800,3e4],[-3200,30400],[-5200,27600]],[-1200,26e3],true],["klingon","KLINGON EMPIRE","var(--lcars-red)",[[2400,22600],[6200,21400],[8400,24200],[7400,27600],[3e3,27e3]],[5600,24400],true],["romulan","ROMULAN STAR EMPIRE","var(--lcars-green)",[[2800,27400],[7200,28e3],[7800,31800],[3600,32600],[1200,30400]],[4800,30200],true],["cardassian","CARDASSIAN UNION","var(--lcars-orange)",[[-5400,27800],[-8800,26600],[-10400,29600],[-8200,32200],[-4600,31e3]],[-7600,29400],true],["dominion","THE DOMINION","var(--lcars-violet)",[[-3e4,-27e3],[-41e3,-22e3],[-46e3,-32e3],[-4e4,-41e3],[-29e3,-37e3]],[-41e3,-25500],false],["borg","BORG COLLECTIVE","var(--lcars-green)",[[14e3,-14e3],[3e4,-1e4],[4e4,-24e3],[32e3,-4e4],[16e3,-34e3],[1e4,-22e3]],[24e3,-24e3],false]],si=[["ocampa","OCAMPA",37e3,-33e3],["nekrit","Nekrit Expanse",31e3,-22e3],["northwest_passage","Northwest Passage",22e3,-9e3],["endgame","Transwarp conduit",9e3,8e3]],Qi=4e3,ni=Math.round(Math.PI*Qi),Et=Object.freeze({color:"var(--lcars-blue)",width:8,line_look:"tube",glow:3,pulse:true,dash:{speed:30}}),zs=Object.freeze(["var(--lcards-moonlight)","var(--lcards-orange-lightest)","var(--lcars-violet)","var(--lcards-blue-medium)","var(--lcars-violet)","var(--lcards-blue-medium-dark)","var(--lcards-blue-medium)","var(--lcards-blue-dark)"]),Cs=Object.freeze({swirl:zs,diagram:"var(--lcars-blue)",arms:"var(--lcards-blue-light)",heart:"var(--lcards-orange-lightest)",wisps:["var(--lcars-violet)","var(--lcards-blue-medium)"],haze:["var(--lcards-orange-lightest)","var(--lcards-blue-light)"]}),ri=Array.from({length:16},(i,e)=>{const t=e/15;return[.15+5*t,.7+1.8*t,.65*(1-t)**1.5+.04]}),G=c(i=>Math.round(i*1e3)/1e3,"r3");function Zi(i){let e=null;const t={};let a;if(typeof i=="string"&&i.trim())e={entity:i.trim()};else if(i&&typeof i=="object"&&typeof i.entity=="string"&&i.entity.trim()){e={entity:i.entity.trim()},typeof i.attribute=="string"&&i.attribute.trim()&&(e.attribute=i.attribute.trim()),Array.isArray(i.input)&&i.input.length===2&&i.input.every(Number.isFinite)&&(e.input=[...i.input]),i.clamp===false&&(e.clamp=false);for(const[l,o]of Object.entries(i))l==="default"?typeof o=="number"&&Number.isFinite(o)&&(a=o):!Ui.includes(l)&&typeof o=="number"&&Number.isFinite(o)&&(t[l]=o)}const s=typeof i=="number"?i:Number.NaN,n=e||!Number.isFinite(s)?null:Math.min(100,Math.max(0,s));return{bind:e,fixed:n,follow:c((l,o,{smooth:d,closed:u}={})=>{const m=c(h=>G(l+(o-l)*Math.min(1,Math.max(0,h/100)))||0,"at");return{...e,output:[G(l)||0,G(o)],...Object.fromEntries(Object.entries(t).map(([h,f])=>[h,m(f)])),default:a!==void 0?m(a):G(u??l)||0,...d?{smooth:d}:{}}},"follow")}}c(Zi,"wormholePower");function Xi({prefix:i,at:e,aim:t,radius:a,depth:s,power:n,extra:r={},stars:l=4e3,glow:o=5,palette:d={},turn:u=1}){const m={...Cs,...d},{bind:h,fixed:f,follow:b}=Zi(n),y=f===null?1:f/100,_=c((x,k,B)=>h?b(x,k,{smooth:B}):G(x+(k-x)*y),"opens"),S=!!h||y<1,A=c((x,k)=>h?b(-x*k/(1-k),x,{smooth:1500,closed:0}):G(Math.max(0,x*(y-k)/(1-k))),"shaftOpacity"),O=`${i}_mouth`,v={shape:"well",well:{shape:"trumpet",throat:.1},at:e,face:t,radius:_(.15*a,a,1500),depth:s},L={type:"wobble",lobes:0,waves:2,period:3,amplitude:h?b(0,.1):G(.06*y)},w=1.5*a;return{points:[{id:`${i}_throat`,object:O,xyz:[0,-s,0]},{id:`${i}_out`,object:O,xyz:[0,6*a,0]},{id:`${i}_haze`,object:O,xyz:[0,1.6*a,0]},...ri.map(([x],k)=>({id:`${i}_shaft_${k+1}`,object:O,xyz:[0,G(x*a),0]}))],objects:[{type:"grid",id:O,...v,line_spacing_deg:20,color:m.diagram,scan:{period:4},look:"diagram",deform:[{type:"twist",angle:60*u,anchor:"top"},L],...r},{type:"ring",id:`${i}_ring`,at:e,face:t,radius:1.75*a,dash:{pattern:[6,10],speed:40},width:2,spin:_(0,90*u),look:"diagram",...d.diagram?{color:m.diagram}:{},...r},{type:"glow",id:`${i}_glow`,at:e,color:m.diagram,size:_(.5*a,o*a),look:"diagram",...r},{type:"grid",id:`${i}_funnel`,...v,radius:w,line_width:0,edges:false,look:"realistic",well:{...v.well,throat:.07,...S?{to:{profile:[.02,.02]},morph:_(1,0,1200)}:{}},depth:_(.02*s,s,700),fill:{effect:{type:"swirl",colors:[...m.swirl],speed:.2*w*u,turbulence:.8,num_octaves:5}},deform:[{type:"twist",angle:80*u,anchor:"top",period:6},L],...r},{type:"nebula",id:`${i}_gas`,render:"volume",shape:"whirlpool",at:e,face:t,look:"realistic",radius:_(.15*1.05*w,1.05*w,1500),opacity:_(0,1),arms:{count:3,pitch:18},thickness:.1,turbulence:.6,seed:4,colors:[...m.gas??[m.swirl[0],m.swirl[2],m.swirl[3],m.swirl[m.swirl.length-1]]],core:{color:m.heart},spin:_(4*u,15*u),...r},{type:"galaxy",id:`${i}_vortex`,at:e,face:t,look:"realistic",radius:_(.02*w,w,1500),opacity:_(0,.45,1500),arms:{count:4,pitch:20,color:m.arms},bar:{length:0},thickness:.02,stars:{count:l},seed:4,glow:0,dust:{amount:0},core:{color:"var(--lcards-moonlight)"},spin:_(5*u,25*u),...r},{type:"glow",id:`${i}_heart`,at:e,color:m.heart,size:_(.2*a,.8*a),look:"realistic",...r},...ri.map(([x,k,B],he)=>({type:"glow",id:`${i}_light_${he+1}`,at:`${i}_shaft_${he+1}`,size:_(.02*k*a,k*a,1500),color:m.heart,opacity:A(B,.6*he/15),look:"realistic",...r})),{type:"nebula",id:`${i}_wisps`,at:e,radius:1.2*w,count:6,seed:7,drift:.6,brightness:[.15,.35],colors:[...m.wisps],opacity:_(.1,1),look:"realistic",...r},{type:"nebula",id:`${i}_wisps_out`,at:`${i}_haze`,radius:.45*w,count:3,seed:3,drift:1,brightness:[.1,.25],colors:[...m.haze],opacity:_(0,1),look:"realistic",...r},{type:"path",id:`${i}_throat_tube`,points:[e,`${i}_throat`],...Et,...r}]}}c(Xi,"wormholeMouth");const Is=new Set(["milky_way","voyager_route","wormhole_link"]);function Be(i){const e=c(t=>Is.has(t.id)?t:{...t,hide_in_systems:true},"mark");return{...i,points:(i.points??[]).map(e),objects:(i.objects??[]).map(e)}}c(Be,"galaxyScale");const Ms={id:"star_trek_galaxy",kind:"scene",title:"Star Trek galaxy",summary:"The Milky Way in four quadrants with the great powers",description:"The Milky Way in light years cut into the four quadrants (the Alpha/Beta line runs from Sol to the core), with the Federation, the Klingon, Romulan and Cardassian empires, the Dominion and the Borg, the Bajoran wormhole to the Gamma Quadrant, Voyager's route home from Ocampa and the Great Barrier. Fly in to Sol for Federation space: Vulcan, Andoria and Tellar at their real stars (40 Eridani, Procyon, 61 Cygni), the Klingon, Romulan and Cardassian capitals at the distances the reference charts give. The galaxy view sizes the empires to be seen, so the two scales do not overlay exactly.",icon:"mdi:star-david",params:[],build:c(()=>{const i=c((a,s)=>Xi({prefix:`wormhole_${a}`,at:`wormhole_${a}`,aim:`wormhole_aim_${s}`,radius:.6,depth:1.6,extra:{max_distance:200}}),"mouth"),e=[i("alpha","gamma"),i("gamma","alpha")],t=c((a,s,n)=>({id:a,polar:[4e4,n],alt:6e3,label:s,style:"title",min_distance:7e4}),"quadrant");return Be({units:"ly",views:{galaxy:{target:"core",yaw:20,tilt:40,distance:13e4},quadrants:{target:"core",tilt:90,distance:15e4},federation:{target:"sol",yaw:200,tilt:45,distance:380},neighbours:{target:"sol",yaw:200,tilt:35,distance:50},bajor:{target:"bajor",yaw:160,tilt:20,distance:12},gamma:{target:"idran",yaw:30,tilt:30,distance:9e3},delta:{target:"ocampa",yaw:330,tilt:40,distance:45e3},barrier:{target:"core",yaw:40,tilt:25,distance:3e4}},camera:{view:"galaxy",fly_duration:4500,buttons:true},backdrop:{stars:{count:1500}},points:[{id:"core",xyz:[0,0,0],label:"GALACTIC CORE",style:"major",tap_action:{action:"fly-to",view:"barrier"}},t("alpha","ALPHA QUADRANT",225),t("beta","BETA QUADRANT",135),t("gamma_q","GAMMA QUADRANT",315),t("delta_q","DELTA QUADRANT",45),...ai.map(([a,s,n,,[r,l],o],d)=>({id:`${a}_name`,xyz:o?[-9e3,1500+3500*d,ft[2]]:[r,1500,l],label:s,style:o?"minor":"major",color:n,...o?{min_distance:2500}:{}})),{id:"sol",xyz:[...ft],marker:"reticle",label:"SOL",style:"major",overlap:true,tap_action:{action:"fly-to",view:"neighbours"}},...Ps.map(([a,s,n,r,l,o,d])=>{const[u,m,h]=Es(n,r,l),f=["vulcan","andoria","tellar"].includes(a);return{id:a,xyz:fe(u,h,m),marker:o,label:s,style:f?"minor":"tiny",...f?{priority:90}:{},color:d,max_distance:150}}),...Ns.map(([a,s,n,r,l,o])=>({id:a,xyz:fe(n,r),marker:l,label:s,style:"minor",color:o,max_distance:3e3,...a==="bajor"?{priority:85,tap_action:{action:"fly-to",view:"bajor"}}:{}})),{id:"wormhole_alpha",xyz:fe(-45,21.5,1),label:"BAJORAN WORMHOLE",style:"tiny",max_distance:60},{id:"idran",xyz:[-38e3,0,-32e3],marker:"diamond",label:"IDRAN",style:"minor",tap_action:{action:"fly-to",view:"gamma"}},{id:"wormhole_gamma",xyz:[-37997,1,-31996.5],label:"WORMHOLE (GAMMA END)",style:"tiny",max_distance:60},{id:"wormhole_aim_gamma",at:"wormhole_gamma",offset:[0,ni,0]},{id:"wormhole_aim_alpha",at:"wormhole_alpha",offset:[0,ni,0]},...e.flatMap(a=>a.points),{id:"founders",xyz:[-39500,0,-31200],marker:"dot",label:"Founders' homeworld",style:"tiny",max_distance:2e4},{id:"unicomplex",xyz:[26e3,0,-26e3],marker:"diamond",label:"Unicomplex",style:"minor",max_distance:6e4},...si.map(([a,s,n,r])=>({id:a,xyz:[n,0,r],marker:"dot",label:s,style:a==="ocampa"?"minor":"tiny",color:"var(--lcars-orange)",...a==="ocampa"?{tap_action:{action:"fly-to",view:"delta"}}:{}}))],objects:[{type:"galaxy",id:"milky_way",glow:.5},{type:"beam",id:"alpha_beta_line",from:[0,0,-52e3],to:[0,0,52e3],width:1.5,color:"theme:colors.ui.secondary",min_distance:2e3},{type:"beam",id:"gamma_delta_line",from:[-52e3,0,0],to:[52e3,0,0],width:1.5,color:"theme:colors.ui.secondary",min_distance:2e3},{type:"grid",id:"great_barrier",shape:"sphere",radius:7500,line_spacing_deg:20,color:"var(--lcars-yellow)",opacity:.4,scan:{period:6}},{type:"glow",at:"core",size:7e3,color:"var(--lcars-yellow)",opacity:.5},...ai.map(([a,,s,n,,r])=>({type:"volume",id:`${a}_space`,shape:"prism",outline:n,height:[-1200,1200],color:s,faces:{opacity:.25},cells:{width:2e3,depth:2e3,height:1200},...r?{min_distance:6e3}:{}})),{type:"grid",id:"sectors",shape:"plane",at:"sol",size:[400,400],line_spacing:20,major:{row_interval:5},opacity:.5,max_distance:3e3},{type:"volume",id:"romulan_neutral_zone",shape:"prism",at:"sol",outline:[[70,-40],[78,-40],[80,60],[72,60]],height:[-4,4],color:"var(--lcars-green)",faces:{opacity:.35},max_distance:3e3},{type:"volume",id:"cardassian_dmz",shape:"prism",at:"sol",outline:[[-38,12],[-42,8],[-48,34],[-44,38]],height:[-4,4],color:"var(--lcars-orange)",faces:{opacity:.35},max_distance:3e3},{type:"path",id:"wormhole_link",points:["wormhole_alpha_throat","wormhole_gamma_throat"],arc:Qi,...Et},...e.flatMap(a=>a.objects),{type:"path",id:"voyager_route",points:[...si.map(([a])=>a),"sol"],dash:{pattern:[10,6],speed:40},color:"var(--lcars-orange)",width:2}]})},"build")},Ye="var(--lcars-blue)",je="var(--lcards-moonlight)",oi=[.1,.7,.98,1,.85,.45,.1],li=[.1,.85,1,.95,.6,.1],ci=[.3,.85,1,.9,.55,.25],di=[[57,11],[62,14],[68,17]];function Ls(i,e){const t=[];for(let r=0;r<40;r++)t.push([0,-7-10*(r/39),0]);for(let r=1;r<30;r++){const l=Math.PI*r/29;t.push([3-3*Math.cos(l),-17-1.8*Math.sin(l),0])}for(let r=1;r<60;r++){const l=r/59;t.push([6+14*l,-17+8*l+2.2*Math.sin(l*3*Math.PI)*(1-l),0])}const a=t.length,s=.9,n=c(r=>Math.round(r*1e3)/1e3,"round");return t.map(([r,l,o],d)=>{const u=i+d/a*4*Math.PI;return[n(r*e),n((l+.5*s*Math.cos(u))*e),n((o+s*Math.sin(u))*e)]})}c(Ls,"pipelineStrand");function ea({prefix:i,at:e,size:t=70,power:a,extra:s={},stars:n=6e3,labels:r=true,inside:l=true}){const o=t/70,d=c(v=>`${i}_${v}`,"id"),u=c((v,P,L={})=>({id:d(v),at:e,offset:P.map(w=>Math.round(w*o*1e3)/1e3),...L}),"pt"),m=c((v,P,L)=>u(v,P,{label:L,style:"minor",look:"diagram",tap_action:{action:"fly-to"}}),"label"),{bind:h,fixed:f,follow:b}=Zi(a),_=[{type:"wobble",lobes:0,waves:2,period:4,amplitude:h?b(0,.05):Math.round(30*(f===null?1:f/100))/1e3}],S=c((v,P,L,w,x,k)=>({type:"grid",id:d(v),shape:"well",well:{profile:L},at:P,face:d("east"),radius:w*o,depth:x*o,pattern:"polar",spoke_count:16,line_spacing:2.4*o,color:Ye,opacity:k,look:"diagram",deform:_,...s}),"lobe"),A=Xi({prefix:i,at:e,aim:d("down"),radius:9*o,depth:7*o,power:a,extra:s,stars:n,glow:2}),O={type:"grid",id:d("entrance"),shape:"disc",at:e,radius:9*o,pattern:"polar",line_spacing_deg:20,color:Ye,opacity:.8,look:"diagram",...s};return l?{points:[...A.points,u("down",[0,-1e3,0]),u("east",[1e3,-9,0]),u("west",[-1e3,-9,0]),u("negative",[20,-9,0]),u("negative_cone",[21,-9,0]),u("ring_singularity",[33,-9,0]),u("positive",[33.5,-9,0]),u("point_singularity",[52,-9,0]),u("membrane",[52,-9,0]),u("membrane_centre",[58,-9,0]),u("middle",[34,-9,0]),...di.map(([v],P)=>u(`far_mouth_${P+1}`,[v,-9,0])),...r?[m("label_pipeline",[-4,-15,0],"PIPELINE"),m("label_negative",[26,-18,0],"NEGATIVE CTL REGION"),m("label_ring",[33,1,0],"RING SINGULARITY"),m("label_positive",[40,-19,0],"POSITIVE CTL REGION"),m("label_point",[50,-17,0],"POINT SINGULARITY"),m("label_membrane",[60,2,0],"VERTERON MEMBRANE")]:[]],objects:[...A.objects.map(v=>v.id===d("throat_tube")?{...v,look:"diagram"}:v),O,...[0,2.1,4.2].map((v,P)=>({type:"path",id:d(`strand_${P+1}`),at:e,points:Ls(v,o),...Et,width:4,glow:2,look:"diagram",...s})),S("negative_outer",d("negative"),oi,7,13,1),S("negative_inner",d("negative"),oi,4.8,13,.6),{type:"grid",id:d("negative_cone_grid"),shape:"well",well:{shape:"cone",throat:.05},at:d("negative_cone"),face:d("east"),radius:2.5*o,depth:11*o,line_spacing_deg:30,color:je,opacity:.8,look:"diagram",...s},{type:"ring",id:d("ring_singularity_ring"),at:d("ring_singularity"),face:d("east"),radius:1.6*o,width:3,glow:2,color:je,look:"diagram",...s},S("positive_outer",d("positive"),li,7.5,18.5,1),S("positive_inner",d("positive"),li,5,18.5,.6),{type:"grid",id:d("point_singularity_cone"),shape:"well",well:{shape:"cone",throat:.04},at:d("point_singularity"),face:d("west"),radius:3*o,depth:9*o,line_spacing_deg:24,color:je,look:"diagram",...s},{type:"glow",id:d("point_glow"),at:d("point_singularity"),size:5*o,color:je,look:"diagram",...s},S("membrane_outer",d("membrane"),ci,8,13,1),S("membrane_inner",d("membrane"),ci,5.5,13,.6),...di.map(([,v],P)=>({type:"ring",id:d(`far_mouth_ring_${P+1}`),at:d(`far_mouth_${P+1}`),face:d("east"),radius:v*o,width:2,color:Ye,opacity:.8,look:"diagram",...s}))]}:{points:[...A.points,u("down",[0,-1e3,0])],objects:[...A.objects.filter(v=>v.id!==d("throat_tube")),O]}}c(ea,"bajoranWormhole$1");const Rs={id:"bajoran_wormhole",kind:"scene",title:"Bajoran wormhole",summary:"The wormhole's mouth and the regions inside it",description:"The Bajoran wormhole as the station displays draw it: the mouth (a whirlpool of 3D gas wound into spiral arms round a warm heart and a funnel in the realistic look, an entrance disc and funnel in the diagram) and, diagram only, its inside: the pipeline, the negative CTL region, the ring singularity, the positive CTL region, the point singularity and the verteron membrane. Switch the card's look to see one or the other, or leave the inside out for the mouth alone. Tap a name to fly to it. Its power (0 to 100, or an entity to follow) opens the mouth and wobbles the regions.",icon:"mdi:vector-ellipse",params:[{key:"inside",label:"Inside",type:"text",default:"diagram",options:[{value:"diagram",label:"The mouth and the diagram of its inside"},{value:"none",label:"The mouth only"}]},{key:"power",label:"Power",type:"setting",default:100,helper:"How open, 0 (closed) to 100, or an entity to follow (the link button). A light or switch opens it when on; its brightness_pct opens it by steps; By state gives each state its power (playing 100, paused 40)."}],build:c(({power:i,inside:e})=>{const t=e!=="none",a=ea({prefix:"wormhole",at:"mouth",power:i,stars:8e3,inside:t});return t?{views:{overview:{target:"wormhole_middle",yaw:40,tilt:14,distance:92},mouth:{target:"mouth",yaw:20,tilt:40,distance:34},inside:{target:"wormhole_ring_singularity",yaw:60,tilt:10,distance:30},membrane:{target:"wormhole_membrane_centre",yaw:50,tilt:15,distance:52}},camera:{view:"overview"},backdrop:{stars:{count:2500}},points:[{id:"mouth",xyz:[0,0,0]},{id:"name",at:"mouth",offset:[0,14,0],label:"BAJORAN WORMHOLE",style:"major",tap_action:{action:"fly-to",view:"mouth"}},...a.points],objects:a.objects}:{views:{mouth:{target:"mouth",yaw:20,tilt:40,distance:34},side:{target:"mouth",yaw:30,tilt:12,distance:40}},camera:{view:"mouth"},backdrop:{stars:{count:2500}},points:[{id:"mouth",xyz:[0,0,0]},{id:"name",at:"mouth",offset:[0,14,0],label:"BAJORAN WORMHOLE",style:"major",tap_action:{action:"fly-to",view:"mouth"}},...a.points],objects:a.objects}},"build")},qe=[["dock1","DRYDOCK 1",[-70,30,20],true],["dock2","DRYDOCK 2",[0,38,0],false],["dock3","DRYDOCK 3",[70,30,-20],false]],Ds={id:"utopia_planitia",kind:"scene",title:"Utopia Planitia yards",summary:"Three drydocks in orbit over Mars, a starship in the first",description:"Three drydocks of the Utopia Planitia Fleet Yards in orbit over Mars (its USGS Viking map), a Galaxy-class starship in the first. Tap a drydock to fly to it.",icon:"mdi:factory",params:[],build:c(()=>({views:{yards:{target:[0,20,0],yaw:20,tilt:22,distance:260},...Object.fromEntries(qe.map(([i])=>[i,{target:i,yaw:35,tilt:20,distance:80}]))},camera:{view:"yards"},backdrop:{stars:{count:2e3}},points:[{id:"mars",xyz:[0,-200,0]},{id:"mars_name",at:"mars",offset:[0,40,200],label:"MARS",style:"major"},...qe.flatMap(([i,e,t])=>[{id:i,xyz:[...t]},{id:`${i}_name`,at:i,offset:[0,14,0],marker:"reticle",label:e,style:"minor",tap_action:{action:"fly-to",view:i}}])],objects:[{type:"sphere",id:"mars_body",at:"mars",radius:190,image:"builtin:mars_viking",line_spacing_deg:30,line_width:.5,opacity:.3,spin:2},...qe.flatMap(([i,,,e])=>[{type:"model",id:`${i}_frame`,src:"builtin:utopia_planitia_drydock",at:i,size:40,material:"original"},...e?[{type:"model",id:`${i}_ship`,src:"builtin:galaxy_class",at:i,size:33.8,scan:{period:6}}]:[]])]}),"build")},Bs={id:"borg_encounter",kind:"scene",title:"Borg encounter",summary:"A Borg cube bearing down on a starship, tractor beam locked on",description:"A Borg cube with its green halo bearing down on the built-in Galaxy-class starship, its tractor beam locked on. Tap a name to fly to it.",icon:"mdi:cube",params:[],build:c(()=>({views:{encounter:{target:[0,0,20],yaw:120,tilt:15,distance:170},cube:{target:"cube",yaw:30,tilt:20,distance:90},ship:{target:"ship",yaw:150,tilt:20,distance:45}},camera:{view:"encounter"},backdrop:{stars:{count:2500}},points:[{id:"cube",xyz:[0,0,-20]},{id:"cube_name",at:"cube",offset:[0,32,0],label:"BORG CUBE",style:"major",tap_action:{action:"fly-to",view:"cube"}},{id:"ship",xyz:[0,4,70]},{id:"ship_name",at:"ship",offset:[0,10,0],label:"USS ENTERPRISE",style:"minor",tap_action:{action:"fly-to",view:"ship"}},{id:"emitter",xyz:[0,2,0]}],objects:[{type:"glow",at:"cube",size:110,color:"var(--lcards-green-medium)",opacity:.45},{type:"cube",id:"borg",at:"cube",size:40,spin:3,rotation:[8,25,0]},{type:"model",id:"hull",src:"builtin:galaxy_class",at:"ship",size:22,rotation:[0,160,0],scan:{period:5}},{type:"beam",from:"emitter",to:"ship",width:10,color:"var(--lcards-green-medium)",pulse:true}]}),"build")},ie=1495978707e-1,Je=[["mercury","MERCURY","tiny"],["venus","VENUS","tiny"],["earth","EARTH","minor"],["mars","MARS","minor"],["ceres","CERES","tiny"],["jupiter","JUPITER","minor"],["saturn","SATURN","minor"],["uranus","URANUS","tiny"],["neptune","NEPTUNE","tiny"],["pluto","PLUTO","tiny"]],Qe=[["moon","LUNA","earth",384400],["phobos","PHOBOS","mars",9375],["deimos","DEIMOS","mars",23457],["io","IO","jupiter",421800],["europa","EUROPA","jupiter",671100],["ganymede","GANYMEDE","jupiter",1070400],["callisto","CALLISTO","jupiter",1882700],["titan","TITAN","saturn",1221900],["triton","TRITON","neptune",354800],["charon","CHARON","pluto",19600]],hi={sun:695700,mercury:2439.7,venus:6051.8,earth:6371,moon:1737.4,mars:3389.5,phobos:11.08,deimos:6.27,ceres:469.7,jupiter:69911,io:1821.6,europa:1560.8,ganymede:2634.1,callisto:2410.3,saturn:58232,titan:2574.7,uranus:25362,neptune:24622,triton:1353.4,pluto:1188.3,charon:606},ui={sun:{image:"builtin:sun_sdo"},mercury:{image:"builtin:mercury_messenger"},venus:{fill:{effect:{preset:"clouds"}}},earth:{image:"builtin:earth_blue_marble"},moon:{image:"builtin:moon_lroc"},mars:{image:"builtin:mars_viking"},phobos:{image:"builtin:phobos_viking"},deimos:{fill:{color:"var(--lcards-gray-medium)",opacity:1}},ceres:{image:"builtin:ceres_dawn"},jupiter:{image:"builtin:jupiter_cassini"},io:{image:"builtin:io_galileo"},europa:{image:"builtin:europa_galileo"},ganymede:{image:"builtin:ganymede_galileo"},callisto:{image:"builtin:callisto_galileo"},saturn:{fill:{effect:{preset:"ringed_giant"}}},titan:{image:"builtin:titan_cassini"},uranus:{fill:{effect:{preset:"ice_giant"}}},neptune:{fill:{effect:{preset:"storm_giant"}}},triton:{image:"builtin:triton_voyager"},pluto:{image:"builtin:pluto_new_horizons"},charon:{image:"builtin:charon_new_horizons"}},Pt={system:{target:"sun",yaw:40,tilt:35,distance:16e9},inner:{target:"sun",yaw:40,tilt:35,distance:9e8},earth:{target:"earth",yaw:225,tilt:12,distance:7e4},mars:{target:"mars",yaw:200,tilt:15,distance:6e4},jupiter:{target:"jupiter",yaw:200,tilt:10,distance:45e5},saturn:{target:"saturn",yaw:160,tilt:20,distance:35e5},neptune:{target:"neptune",yaw:160,tilt:20,distance:1e6},pluto:{target:"pluto",yaw:120,tilt:20,distance:8e4}},Us={target:"ds9",yaw:330,tilt:6,distance:4},ta={date:"now",rate:"1 h/s"};function ia({station:i=false}={}){const e=Pt;return{points:[{id:"sun",xyz:[0,0,0],label:"SOL",style:"major"},...Je.map(([t,a,s])=>({id:t,body:t,marker:"dot",label:a,style:s,...e[t]?{tap_action:{action:"fly-to",view:t}}:{}})),...Qe.map(([t,a,,s])=>({id:t,body:t,label:a,style:"tiny",max_distance:s*50})),...i?[{id:"ds9",at:"earth",offset:[-21082,0,36515],label:"DEEP SPACE 9",style:"tiny",max_distance:3e6,tap_action:{action:"fly-to",view:"station"}}]:[]],objects:[{type:"glow",at:"sun",size:9e6,color:"var(--lcars-yellow)"},{type:"sphere",id:"sun_body",at:"sun",radius:hi.sun,body:"sun",...ui.sun,line_spacing_deg:30,line_width:.5},...Je.map(([t])=>({type:"ring",id:`${t}_orbit`,orbit:t,width:1,opacity:t==="earth"?.7:.5,tags:["orbits"],...t==="earth"?{color:"var(--lcars-blue)"}:{}})),...Qe.map(([t,,a,s])=>({type:"ring",id:`${t}_orbit`,at:a,orbit:t,width:1,opacity:.4,tags:["orbits"],max_distance:s*50})),...[...Je.map(([t])=>t),...Qe.map(([t])=>t)].map(t=>({type:"sphere",id:`${t}_body`,at:t,radius:hi[t],body:t,...ui[t],line_spacing_deg:30,line_width:.5})),{type:"ring",id:"saturn_rings",at:"saturn",radius:140180,body:"saturn",band:{image:"builtin:saturn_rings",inner_radius:66900}},{type:"belt",id:"main_belt",at:"sun",radius:[2.1*ie,3.3*ie],thickness:.15*ie,count:1500,size:[5,300],tumble:0,seed:4},{type:"belt",id:"kuiper_belt",at:"sun",radius:[30*ie,50*ie],thickness:3*ie,count:2e3,size:[50,1200],tumble:0,seed:9,color:"var(--lcars-blue)"},...i?[{type:"model",id:"station",at:"ds9",src:"builtin:deep_space_nine",material:"original"}]:[]]}}c(ia,"solSystem");const Fs={id:"true_scale_solar_system",kind:"scene",title:"Solar system (real positions)",summary:"The Solar System at real scale, where the planets are today",description:"The Sun, the planets, Pluto, Ceres and the major moons in km, where they really are today and moving a day a second: real orbits, sizes, tilts and spins, Saturn's rings, the asteroid and Kuiper belts. Tap a planet to fly to it; the time slider runs the date faster, slower or back.",icon:"mdi:orbit",params:[],build:c(()=>({units:"km",clock:{...ta},views:Pt,camera:{view:"system",fly_duration:4e3,buttons:true},backdrop:{stars:{count:2e3}},...ia()}),"build")},Vs={id:"true_scale_dive",kind:"scene",title:"Galaxy to station at true scale",summary:"Dive from the galaxy to Earth and Deep Space 9 at real scale",description:"A galaxy in light years with the Sol system in km inside it, 26,000 light years from the core: tap SOL and dive from the galaxy to the planets, Earth and Deep Space 9, all at their real sizes and distances, with the planets where they are today.",icon:"mdi:magnify-plus-outline",params:[],build:c(()=>({units:"ly",clock:{...ta},views:{galaxy:{target:"core",yaw:20,tilt:35,distance:14e4},...Pt,station:Us},camera:{view:"galaxy",fly_duration:5e3},backdrop:{stars:{count:2e3}},points:[{id:"core",xyz:[0,0,0],label:"GALACTIC CORE",style:"title"},{id:"sol",polar:[26e3,200],alt:60,marker:"dot",label:"SOL",style:"major",tap_action:{action:"fly-to",view:"inner"}}],objects:[{type:"grid",shape:"disc",radius:5e4,pattern:"polar",line_spacing:5e3,spoke_count:36,min_distance:20},{type:"glow",at:"core",size:3e4},{type:"system",id:"sol_system",at:"sol",units:"km",...ia({station:true})}]}),"build")},Oe=20,Hs={id:"earth_orbit",kind:"scene",title:"Earth orbit: real satellites",summary:"The ISS, Hubble, GPS, Galileo and the weather satellites where they are now",description:"The Earth turning as it really does, with the ISS, Tiangong and Hubble, the GPS and Galileo constellations and the geostationary weather satellites where they are now, from orbits shipped with LCARdS. Diagram heights lift the low orbits clear of the surface; real heights show them to scale.",icon:"mdi:satellite-variant",params:[{key:"heights",label:"Heights",type:"text",default:"diagram",options:[{value:"diagram",label:"Diagram (low orbits lifted, high ones brought in)"},{value:"real",label:"Real (to scale)"}]}],build:c(i=>{const e=i.heights==="real"?"real":"diagram",t=e==="real"?6.6:3.7,a=c((s,n)=>({id:s,satellite:s,object:"earth",heights:e,marker:"dot",label:n,style:"tiny",color:"var(--lcars-orange)"}),"low");return{clock:{date:"now",rate:"live"},views:{orbits:{target:[0,0,0],yaw:30,tilt:30,distance:Math.round(Oe*t*2.6)},earth:{target:[0,0,0],yaw:30,tilt:15,distance:Math.round(Oe*(e==="real"?3.2:4.2))},pole:{target:[0,0,0],tilt:90,distance:Math.round(Oe*t*2.8)}},camera:{view:"orbits"},backdrop:{stars:{count:1500}},points:[a("iss","ISS"),a("tiangong","TIANGONG"),a("hubble","HUBBLE")],objects:[{type:"sphere",id:"earth",radius:Oe,body:"earth",image:"builtin:earth_blue_marble"},{type:"ring",id:"iss_orbit",satellite:"iss",width:1.5,color:"var(--lcars-orange)"},{type:"ring",id:"tiangong_orbit",satellite:"tiangong",width:1,opacity:.6,color:"var(--lcars-orange)"},{type:"ring",id:"hubble_orbit",satellite:"hubble",width:1,opacity:.6,color:"var(--lcars-orange)"},{type:"satellites",id:"gps",group:"gps",object:"earth",heights:e,color:"var(--lcars-yellow)",orbits:{width:.75,opacity:.35}},{type:"satellites",id:"galileo",group:"galileo",object:"earth",heights:e,color:"var(--lcars-violet)",orbits:{width:.75,opacity:.35}},{type:"satellites",id:"weather",group:"geostationary",object:"earth",heights:e,color:"var(--lcars-blue)",label:true,orbits:{width:1,opacity:.5}}]}},"build")},N=100,pi=Array.from({length:10},(i,e)=>[e*3,Math.round(100*.9*(1-e/10)**1.6)/100]),Ks={id:"radar_scope",kind:"scene",title:"Radar scope",summary:"A sensor scope with range rings, a turning sweep and contacts",description:"A round sensor scope: range rings with their distances, cross hairs, a sweep turning round with a fading afterglow, and contacts placed by distance and bearing. Give a contact polar: { entity } to place it from an entity's distance and bearing attributes, and tilt the camera to see the scope in perspective.",icon:"mdi:radar",params:[{key:"speed",label:"Sweep speed (degrees a second)",type:"number",default:60}],build:c(({speed:i})=>{const e=Number.isFinite(Number(i))?Number(i):60,t=c((a,s,n,r,l)=>({id:a,polar:[n,r],marker:"dot",label:s,style:"tiny",color:l}),"contact");return{views:{scope:{target:[0,0,0],tilt:90,distance:330},tilted:{target:[0,0,0],yaw:0,tilt:35,distance:300}},camera:{view:"scope"},points:[{id:"centre",xyz:[0,0,0]},...pi.map(([a],s)=>({id:`sweep_${s+1}`,polar:[N,-a],object:"sweep_ring"})),...[1,2,3,4].map(a=>({id:`range_${a}`,polar:[a*N/4,135],label:String(a*N/4),style:"tiny",overlap:true})),{id:"north",polar:[N+12,0],label:"000",style:"minor",overlap:true},{id:"east",polar:[N+12,90],label:"090",style:"minor",overlap:true},{id:"south",polar:[N+12,180],label:"180",style:"minor",overlap:true},{id:"west",polar:[N+12,270],label:"270",style:"minor",overlap:true},t("contact_1","CONTACT 1",62,40,"var(--lcars-orange)"),t("contact_2","CONTACT 2",35,215,"var(--lcars-orange)"),t("contact_3","UNKNOWN",85,300,"var(--lcars-red)")],objects:[{type:"grid",id:"scope",shape:"disc",radius:N,pattern:"polar",line_spacing:N/4,spoke_count:12,opacity:.6},{type:"ring",id:"rim",radius:N,width:3,color:"theme:colors.ui.primary"},{type:"beam",id:"cross_ns",from:[0,0,-N],to:[0,0,N],width:1,color:"theme:colors.ui.secondary"},{type:"beam",id:"cross_ew",from:[-N,0,0],to:[N,0,0],width:1,color:"theme:colors.ui.secondary"},{type:"ring",id:"sweep_ring",radius:N,spin:-e,opacity:0},...pi.map(([,a],s)=>({type:"beam",id:`sweep_line_${s+1}`,from:"centre",to:`sweep_${s+1}`,width:s===0?3:2,opacity:a,color:"var(--lcars-green)"})),{type:"glow",at:"contact_1",size:10,color:"var(--lcars-orange)"},{type:"glow",at:"contact_2",size:10,color:"var(--lcars-orange)"},{type:"glow",at:"contact_3",size:10,color:"var(--lcars-red)"}]}},"build")},mi=[["ferenginar","Ferenginar",-105.9,28.1,"var(--lcars-yellow)"],["breen","Breen",-150,95,"var(--lcars-lilac)"],["tzenkethi","Tzenkethi",-175,20,"var(--lcars-magenta)"],["tholia","Tholia",40,140,"var(--lcars-orange)"],["gorn","Gorn Hegemony",150,-40,"var(--lcars-green)"]],Gs={id:"st_minor_powers",kind:"part",title:"Star Trek: minor powers",summary:"The Ferengi, Breen, Tzenkethi, Tholian and Gorn homeworlds",description:"For the Star Trek galaxy: the Ferengi, Breen, Tzenkethi, Tholian and Gorn homeworlds round Federation space, each with a small territory, at the close-up's scale (Ferenginar at its recorded 55 ly from Cardassia and 60 from Bajor).",icon:"mdi:account-group-outline",scene:"star_trek_galaxy",picture:{camera:{target:[-60,0,26060],yaw:20,tilt:45,distance:420}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:""}],build:c(()=>Be({units:"ly",points:mi.map(([i,e,t,a,s])=>({id:i,xyz:fe(t,a),marker:"diamond",label:e,style:"minor",color:s,max_distance:3e3})),objects:mi.map(([i,,,,e])=>({type:"volume",id:`${i}_space`,shape:"prism",at:i,height:[-6,6],color:e,faces:{opacity:.25},max_distance:3e3,outline:[[-18,-10],[-4,-20],[16,-12],[20,8],[4,20],[-16,14]]}))}),"build")},fi=[["kazon","KAZON SECTS","var(--lcars-orange)",[[33e3,-38e3],[41e3,-36e3],[42e3,-29e3],[35e3,-27e3],[31e3,-31e3]],[37e3,-33e3]],["vidiian","VIDIIAN SODALITY","var(--lcars-red)",[[3e4,-29e3],[35e3,-26e3],[33e3,-2e4],[27e3,-21e3]],[31e3,-24e3]],["hirogen","HIROGEN HUNTING GROUNDS","var(--lcars-violet)",[[16e3,-8e3],[26e3,-6e3],[27e3,2e3],[17e3,3e3],[12e3,-2e3]],[2e4,-3e3]]],Ws={id:"st_delta_powers",kind:"part",title:"Star Trek: Delta Quadrant powers",summary:"Kazon, Vidiian and Hirogen space along Voyager's route",description:"For the Star Trek galaxy: Kazon, Vidiian and Hirogen space along Voyager's route home, in the order Voyager met them.",icon:"mdi:map-marker-path",scene:"star_trek_galaxy",picture:{camera:{target:[3e4,0,-22e3],yaw:20,tilt:50,distance:42e3}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:""}],build:c(()=>Be({units:"ly",points:fi.map(([i,e,t,,[a,s]])=>({id:`${i}_name`,xyz:[a,1500,s],label:e,style:"minor",color:t})),objects:fi.map(([i,,e,t])=>({type:"volume",id:`${i}_space`,shape:"prism",outline:t,height:[-1e3,1e3],color:e,faces:{opacity:.25},cells:{width:2e3,depth:2e3,height:1e3}}))}),"build")},bi=[["tw_unicomplex","Unicomplex",26e3,-26e3],["tw_exit_1","Conduit exit",36e3,-14e3],["tw_exit_2","Conduit exit",18e3,-38e3],["tw_exit_3","Conduit exit",8e3,-12e3]],Ys={id:"st_transwarp",kind:"part",title:"Star Trek: Borg transwarp network",summary:"A Borg transwarp hub with conduits across the galaxy",description:"For the Star Trek galaxy: a Borg transwarp hub in the Delta Quadrant with flowing conduits across Borg space and one to the aperture near Earth.",icon:"mdi:hub-outline",scene:"star_trek_galaxy",picture:{camera:{target:[14e3,0,-2e3],yaw:20,tilt:55,distance:75e3}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:""}],build:c(()=>Be({units:"ly",points:[{id:"tw_hub",xyz:[22e3,0,-18e3],marker:"diamond",label:"TRANSWARP HUB",style:"minor",color:"var(--lcars-green)"},...bi.map(([i,e,t,a])=>({id:i,xyz:[t,0,a],marker:"dot",label:e,style:"tiny",color:"var(--lcars-green)",max_distance:6e4})),{id:"tw_earth",xyz:fe(.6,-.5,.2),label:"Transwarp aperture",style:"tiny",color:"var(--lcars-green)",max_distance:30}],objects:[...bi.map(([i])=>i),"tw_earth"].map(i=>({type:"path",id:`conduit_${i}`,points:["tw_hub",i],arc:i==="tw_earth"?6e3:1500,dash:{pattern:[4,6],speed:60},color:"var(--lcars-green)",width:1.5,glow:true}))}),"build")},yi=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$7"),K=c(i=>Number.isFinite(Number(i))?Math.abs(Number(i)):0,"num$1"),Ze=c(i=>Math.hypot(...i.slice(0,3).map(K)),"len");function gi(i){const e=Array.isArray(i.size)?Math.max(0,...i.size.map(K)):K(i.size),t=Array.isArray(i.radius)?Math.max(0,...i.radius.map(K)):K(i.radius);return Math.max(t,e/2,K(i.length)/2)}c(gi,"objectReach");function _i(i){const e=Array.isArray(i?.points)?i.points.filter(yi):[],t=Array.isArray(i?.objects)?i.objects.filter(yi):[],a=new Map(e.filter(h=>h.id!==void 0).map(h=>[String(h.id),h])),s=new Map(t.filter(h=>h.id!==void 0).map(h=>[String(h.id),h])),n=new Map,r=new Set,l=c(h=>{if(n.has(h))return n.get(h);if(r.has(h))return 0;r.add(h);let f=0;const b=typeof h.object=="string"?s.get(h.object):void 0,y=b?o(b):0;return Array.isArray(h.xyz)?f=y+Ze(h.xyz):Array.isArray(h.polar)?f=y+K(h.polar[0]):b&&(f=y+gi(b)),f+=K(h.alt)+(Array.isArray(h.offset)?Ze(h.offset):0),r.delete(h),n.set(h,f),f},"pointDist"),o=c(h=>{if(n.has(h))return n.get(h);if(r.has(h))return 0;r.add(h);let f=0;return Array.isArray(h.at)?f=Ze(h.at):typeof h.at=="string"&&a.has(h.at)&&(f=l(a.get(h.at))),r.delete(h),n.set(h,f),f},"placeDist"),d=new Set([...t,...e].map(h=>h.at).filter(h=>typeof h=="string")),u=c(h=>h.id===void 0||h.label!==void 0||h.marker!==void 0||d.has(String(h.id)),"shown");let m=0;for(const h of e)u(h)&&(m=Math.max(m,l(h)));for(const h of t)m=Math.max(m,o(h)+(h.type==="system"?0:gi(h)));return m}c(_i,"sceneExtent");function M(i){return typeof i=="string"&&i?{ref:i,points:[]}:{ref:"centre",points:[{id:"centre",xyz:Array.isArray(i)&&i.length===3?i.map(Number):[0,0,0]}]}}c(M,"centreRef");function E(i){return Number.isFinite(i)&&i!==0?Number(i.toPrecision(3)):i}c(E,"sigFigs");function qs(i){const e=String(i??"").trim();return e?/^(builtin:|\/|https?:)/.test(e)?{image:e}:{fill:{effect:{preset:e}}}:{}}c(qs,"surface");const Js=[36,22,14,9],Qs={scene:[2,3.2,4.4,5.6],real:[30,60,95,150]},Zs=1495978707e-1,Xs={id:"planet",kind:"part",title:"Planet with moons",summary:"A planet on its orbit ring with up to four moons",description:"A planet orbiting a centre point on its own ring, with up to four moons going round it. Tap the planet to fly to it.",icon:"mdi:earth",picture:{camera:{target:"planet_body",yaw:30,tilt:25,distance:34}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"planet"},{key:"label",label:"Label",type:"text",default:"PLANET"},{key:"centre",label:"Orbits round",type:"point",default:[0,0,0],helper:"A point id (a star) or x, y, z."},{key:"orbit",label:"Orbit radius",type:"number",default:40,real:Zs,fit:true},{key:"radius",label:"Planet radius",type:"number",default:3,real:6371,fit:true},{key:"moons",label:"Moons (0 to 4)",type:"number",default:2},{key:"look",label:"Surface",type:"text",default:"rocky",helper:"A planet type (gas_giant, ringed_giant, ice_giant, storm_giant, clouds, lava, ice, rocky, terran), a map (builtin:mars_viking) or your own picture (/local/planet.jpg).",options:ua.map(i=>({value:i,label:i.replace(/_/g," ")})),custom:true}],build:c(({label:i,centre:e,orbit:t,radius:a,moons:s,look:n},{units:r})=>{const l=M(e),o=Number(a)||3,d=Math.max(0,Math.min(4,Math.round(Number(s)||0))),u=Qs[r?"real":"scene"],m=Array.from({length:d},(f,b)=>({id:`moon${b+1}`,orbit:Xe(o*u[b]),spin:Js[b],bearing:b*110})),h=Xe(Math.max(o*40,(m[m.length-1]?.orbit??0)*4));return{points:[...l.points,{id:"body",polar:[Number(t)||40,0],object:"orbit",marker:"dot",label:String(i),style:"minor",tap_action:{action:"fly-to"}},...m.map(f=>({id:f.id,polar:[f.orbit,f.bearing],object:`${f.id}_orbit`,marker:"dot",label:f.id.toUpperCase(),style:"tiny",max_distance:h}))],objects:[{type:"ring",id:"orbit",at:l.ref,radius:Number(t)||40,spin:5,width:1,color:"theme:colors.ui.secondary",opacity:.6},{type:"sphere",id:"globe",at:"body",radius:o,...qs(n),line_spacing_deg:30,spin:15},...m.flatMap(f=>[{type:"ring",id:`${f.id}_orbit`,at:"body",radius:f.orbit,spin:f.spin,width:1,dash:[3,3],opacity:.5,max_distance:h},{type:"sphere",id:`${f.id}_globe`,at:f.id,radius:r?Xe(o*.27):Math.max(.3,o*.25),line_spacing_deg:45,max_distance:h}])]}},"build")},Xe=c(i=>Number(i.toPrecision(3)),"sig$1"),wi=1495978707e-1,en={id:"asteroid_belt",kind:"part",fitShare:.45,title:"Asteroid belt",summary:"A band of rocks going round a centre, lit by its star",description:"A band of rocks going round a centre, the inner ones faster, lit from the centre as by its star, with a label on its edge.",icon:"mdi:dots-circle",params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"belt"},{key:"label",label:"Label",type:"text",default:"ASTEROID BELT"},{key:"centre",label:"Centre",type:"point",default:[0,0,0],helper:"A point id (a star) or x, y, z."},{key:"radius",label:"Radius",type:"number",default:65,real:2.7*wi,fit:true},{key:"width",label:"Width",type:"number",default:8,real:wi,fit:true}],build:c(({label:i,centre:e,radius:t,width:a},{units:s})=>{const n=M(e),r=Number(t)||65,l=Number(a)||8,o=W(s),d=c(m=>o?Number(m.toPrecision(3)):Math.round(m*10)/10,"round"),u=o?[d(5/o),d(300/o)]:[.2,d(Math.max(.6,l/6))];return{points:[...n.points,{id:"label",at:n.ref,offset:[0,0,-(r+l)],label:String(i),style:"tiny"}],objects:[{type:"belt",id:"rocks",at:n.ref,radius:[d(r-l/2),d(r+l/2)],count:900,size:u,period:60,colors:["var(--lcards-gray-light)","var(--lcards-gray-medium)","var(--lcards-yellow-dark)"]}]}},"build")},tn={id:"asteroid",kind:"part",title:"Asteroid",summary:"One tumbling rock, lit from its star",description:"One asteroid with lumps and craters, tumbling, lit from its star, with a label above it. Tap it to fly to it.",icon:"mdi:meteor",picture:{camera:{target:[30,0,0],yaw:270,tilt:15,distance:26}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"asteroid"},{key:"label",label:"Label",type:"text",default:"ASTEROID"},{key:"at",label:"Where",type:"point",default:[30,0,0],helper:"A point id or x, y, z."},{key:"light",label:"Lit from",type:"point",default:[0,0,0],helper:"A point id (its star) or x, y, z."},{key:"size",label:"Size",type:"number",default:8,real:30},{key:"seed",label:"Shape (any whole number)",type:"number",default:4}],build:c(({label:i,at:e,light:t,size:a,seed:s})=>{const n=M(e),r=Number(a)||8,l=typeof t=="string"&&t?{light:t}:{light:Array.isArray(t)&&t.length===3?t.map(Number):[0,0,0]};return{points:[...n.points,{id:"body",at:n.ref,label:String(i),style:"minor",offset:[0,r*.8,0],tap_action:{action:"fly-to"}}],objects:[{type:"asteroid",id:"rock",at:n.ref,size:r,seed:Math.round(Number(s)||1),...l}]}},"build")},vi=1495978707e-1,an={id:"comet",kind:"part",title:"Comet",summary:"A comet swinging round its star, its tails away from it",description:"A comet on an orbit centred off its star, so it swings in close and out far. Its tails point away from the star and it grows and brightens near it (activity.mode: distance). Tap it to fly to it.",icon:"mdi:star-shooting",picture:{camera:{target:[0,0,0],yaw:0,tilt:55,distance:220}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"comet"},{key:"label",label:"Label",type:"text",default:"COMET"},{key:"centre",label:"Star",type:"point",default:[0,0,0],helper:"A point id (a star) or x, y, z."},{key:"near",label:"Closest to the star",type:"number",default:25,real:.6*vi,fit:true},{key:"far",label:"Farthest from the star",type:"number",default:175,real:35*vi,fit:true},{key:"period",label:"Seconds per orbit",type:"number",default:36}],build:c(({label:i,centre:e,near:t,far:a,period:s})=>{const n=M(e),r=Math.max(0,Number(t)||25),l=Number(a)||175,o=l>r?l:r*2||1,d=(r+o)/2,u=(o-r)/2,m=360/Math.max(1,Number(s)||36),h=typeof e=="string"&&e?"ring_centre":[...Array.isArray(e)?e.map(Number):[0,0,0]].map((f,b)=>b===0?f+u:f);return{points:[...n.points,...h==="ring_centre"?[{id:"ring_centre",at:n.ref,offset:[u,0,0]}]:[],{id:"body",polar:[d,270],object:"orbit",label:String(i),style:"tiny",tap_action:{action:"fly-to"}}],objects:[{type:"ring",id:"orbit",at:h,radius:d,spin:m,width:1,color:"theme:colors.ui.secondary",opacity:.4},{type:"comet",id:"comet",at:"body",light:n.ref,nucleus:{size:E(d/50)},tail:{length:E(d*.9)},coma:{size:E(d/12)},activity:{mode:"distance",range:[r,o]}}]}},"build")},sn=94607304725808e-1,nn={id:"nebula_field",kind:"part",title:"Nebula field",summary:"Drifting gas you can fly into, with a glow at its heart",description:"A slowly drifting body of gas (render: volume, so the camera can fly into it) with drawn-out clouds, a pale core and a dust lane, a veil of lighter puffs, a soft glow at the heart and a label.",icon:"mdi:weather-cloudy",params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"nebula"},{key:"label",label:"Label",type:"text",default:"NEBULA"},{key:"centre",label:"Centre",type:"point",default:[0,10,0],helper:"A point id or x, y, z."},{key:"radius",label:"Radius",type:"number",default:40,real:2*sn,fit:true}],build:c(({label:i,centre:e,radius:t})=>{const a=M(e),s=Number(t)||40;return{points:[...a.points,{id:"heart",at:a.ref,label:String(i),style:"major"}],objects:[{type:"nebula",id:"clouds",at:"heart",render:"volume",radius:s,count:8,seed:7,drift:.5,stretch:.4,dust:{count:1},core:{color:"var(--lcars-ice)"}},{type:"nebula",id:"veil",at:"heart",radius:s*.6,count:6,seed:23,drift:.8,colors:["var(--lcars-violet)","var(--lcars-blue)"]},{type:"glow",id:"glow",at:"heart",size:s*.5,opacity:.7}]}},"build")},rn={id:"wormhole",kind:"part",title:"Wormhole",summary:"A wormhole mouth and the diagram of its inside",description:"The Bajoran wormhole as the station displays draw it. Its mouth is a whirlpool of 3D gas wound into spiral arms round a warm heart and a funnel in the realistic look, an entrance disc and funnel in the diagram. Past it, diagram only, the inside runs along +x (leave it out for the mouth alone): a pipeline of twisted strands, the negative CTL region, the ring singularity, the positive CTL region and the point singularity opening into the verteron membrane. Its power (0 to 100, or an entity to follow) opens the mouth and wobbles the regions.",icon:"mdi:vector-ellipse",picture:{camera:{target:[30,-9,0],yaw:28,tilt:14,distance:74}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"bajoran"},{key:"centre",label:"Mouth",type:"point",default:[0,0,0],helper:"A point id or x, y, z. The inside runs along +x from here."},{key:"size",label:"Length",type:"number",default:70,real:40,fit:true},{key:"inside",label:"Inside",type:"text",default:"diagram",options:[{value:"diagram",label:"The mouth and the diagram of its inside"},{value:"none",label:"The mouth only"}]},{key:"power",label:"Power",type:"setting",default:100,helper:"How open, 0 (closed) to 100, or an entity to follow (the link button). A light or switch opens it when on; its brightness_pct opens it by steps; By state gives each state its power (playing 100, paused 40)."}],build:c(({centre:i,size:e,power:t,inside:a})=>{const s=M(i),n=ea({prefix:"wormhole",at:s.ref,size:Math.max(1,Number(e)||70),power:t,inside:a!=="none"});return{points:[...s.points,...n.points],objects:n.objects}},"build")},$i=94607304725808e-1,ki=[{id:"a",label:"TERRITORY A",color:"var(--lcars-blue)",angle:[0,60]},{id:"b",label:"TERRITORY B",color:"var(--lcars-red)",angle:[70,130]},{id:"c",label:"TERRITORY C",color:"var(--lcars-green)",angle:[140,200]}],on={id:"sector_volumes",kind:"part",title:"Sector volume set",summary:"Three territories as see-through volumes of cells",description:"Three territories side by side round a centre, each a see-through volume of cells in its own colour with its name above it. Tap one to fly to it.",icon:"mdi:cube-outline",params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"zone"},{key:"centre",label:"Centre",type:"point",default:[0,0,0],helper:"A point id or x, y, z."},{key:"inner",label:"Inner radius",type:"number",default:30,real:5*$i,fit:true},{key:"outer",label:"Outer radius",type:"number",default:80,real:20*$i,fit:true}],build:c(({centre:i,inner:e,outer:t})=>{const a=M(i),s=Number(e)||30,n=Number(t)||80,r=Math.abs(n-s)/50||1,l=c(o=>Number(o.toPrecision(3)),"sig");return{points:[...a.points,...ki.map(o=>({id:o.id,at:a.ref,offset:ln((s+n)/2,(o.angle[0]+o.angle[1])/2,l(16*r)),label:o.label,style:"major",color:o.color}))],objects:ki.map(o=>({type:"volume",id:`${o.id}_space`,at:a.ref,shape:"sector",radius:[s,n],angle:o.angle,height:[l(-4*r),l(10*r)],cells:{ring:10,angle:10,layer:7},color:o.color,tap_action:{action:"fly-to"}}))}},"build")};function ln(i,e,t){const a=e*Math.PI/180,s=c(n=>Math.round(n*10)/10,"r1");return[s(i*Math.sin(a)),t,s(-i*Math.cos(a))]}c(ln,"polarOffset");const xi={deep_space_nine:[["ops","OPS"],["promenade","PROMENADE"],["docking_ring","DOCKING RING"]],earth_spacedock:[["space_doors","SPACE DOORS"],["hull","HULL"]],utopia_planitia_drydock:[["bow","BOW"],["berth","BERTH"]]},et={deep_space_nine:1.452,earth_spacedock:5.48,utopia_planitia_drydock:.76},cn={id:"starbase",kind:"part",title:"Starbase",summary:"A built-in starbase model with its parts labelled",description:"A built-in starbase model (Deep Space 9, Earth Spacedock or a Utopia Planitia drydock) at a point, with its name and main parts labelled; far away a starbase marker stands in for it. Tap the name to fly to it.",icon:"mdi:space-station",params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"starbase"},{key:"label",label:"Label",type:"text",default:"DEEP SPACE 9"},{key:"model",label:"Model",type:"text",default:"deep_space_nine",helper:"deep_space_nine, earth_spacedock or utopia_planitia_drydock.",options:[{value:"deep_space_nine",label:"Deep Space 9"},{value:"earth_spacedock",label:"Earth Spacedock"},{value:"utopia_planitia_drydock",label:"Utopia Planitia drydock"}]},{key:"centre",label:"At",type:"point",default:[0,0,0],helper:"A point id or x, y, z."},{key:"size",label:"Size (its largest extent)",type:"number",default:60,real:c(({model:i})=>et[String(i)]??et.deep_space_nine,"real")}],build:c(({label:i,model:e,centre:t,size:a},{units:s})=>{const n=M(t),r=xi[String(e)]?String(e):"deep_space_nine",l=Number(a)||60,o=W(s),d=o!==null&&Number((et[r]/o).toPrecision(3))===l;return{points:[...n.points,{id:"name",at:n.ref,offset:[0,l*.7,0],label:String(i),style:"minor",tap_action:{action:"fly-to",view:"view"}},...xi[r].map(([u,m])=>({id:u,object:"station",part:u,marker:"dot",label:m,style:"tiny",max_distance:l*6})),{id:"far",at:n.ref,marker:"starbase",min_distance:l*12,tap_action:{action:"fly-to",view:"view"}}],objects:[{type:"model",id:"station",src:`builtin:${r}`,at:n.ref,...d?{}:{size:l},material:"original",max_distance:l*12}],views:{view:{target:n.ref,yaw:30,tilt:15,distance:l*2}}}},"build")},dn=94607304725808e-1,hn={id:"badlands",kind:"part",title:"Badlands (Deep Space Nine)",summary:"Plasma sheets, a glowing band and fire columns to fly between",description:"The Badlands as Deep Space Nine drew them (nebula preset: badlands): a floor and a ceiling of liquid fire in yellow, orange and red, an orange band glowing in the gap between them and fire columns, thick and thin, standing from the floor to the ceiling. Fly the camera into the gap. Every key of the preset can be set on the nebula to change it.",icon:"mdi:fire",picture:{camera:{target:[0,0,0],yaw:30,tilt:22,distance:620}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"badlands"},{key:"label",label:"Label",type:"text",default:"BADLANDS"},{key:"centre",label:"Centre",type:"point",default:[0,0,0],helper:"A point id or x, y, z."},{key:"width",label:"Width",type:"number",default:500,real:10*dn,fit:true}],build:c(({label:i,centre:e,width:t})=>{const a=M(e),s=Number(t)||500;return{points:[...a.points,{id:"heart",at:a.ref,label:String(i),style:"major"}],objects:[{type:"nebula",id:"plasma",at:"heart",preset:"badlands",size:[s,E(s*.28),s]}]}},"build")},un=94607304725808e-1,pn={id:"badlands_voyager",kind:"part",title:"Badlands (Voyager)",summary:"Mauve plasma layers with lightning columns and strikes",description:"The Badlands as Voyager drew them (nebula preset: badlands_voyager): a floor and a ceiling of peach and mauve gas with a pale band between, held pink lightning columns crawling from the floor to the ceiling, and strikes that flash in the gap and light the gas round them. Fly the camera into the gap. Every key of the preset can be set on the nebula to change it.",icon:"mdi:lightning-bolt",picture:{camera:{target:[0,0,0],yaw:200,tilt:4,distance:160}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"badlands"},{key:"label",label:"Label",type:"text",default:"BADLANDS"},{key:"centre",label:"Centre",type:"point",default:[0,0,0],helper:"A point id or x, y, z."},{key:"width",label:"Width",type:"number",default:500,real:10*un,fit:true}],build:c(({label:i,centre:e,width:t})=>{const a=M(e),s=Number(t)||500;return{points:[...a.points,{id:"heart",at:a.ref,label:String(i),style:"major"}],objects:[{type:"nebula",id:"plasma",at:"heart",preset:"badlands_voyager",size:[s,E(s*.32),s]}]}},"build")},mn=94607304725808e-1,fn={id:"nexus",kind:"part",title:"The Nexus",summary:"A white-hot ribbon of energy trailing a wake of pink gas",description:"The Nexus as Generations drew it (nebula preset: nexus): a white-hot ribbon waving across space, its waves running along it, a wake of pink and red gas streaming out behind it, and small discharges crawling off it and lighting the gas. Set travel to orbit to send it round the centre on a wide orbit, its wake trailing behind. Every key of the preset can be set on the nebula to change it.",icon:"mdi:wave",picture:{camera:{target:[0,-60,0],yaw:8,tilt:6,distance:1500}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"nexus"},{key:"label",label:"Label",type:"text",default:"NEXUS"},{key:"centre",label:"Centre",type:"point",default:[0,0,0],helper:"A point id or x, y, z."},{key:"length",label:"Length",type:"number",default:2e3,real:mn,fit:true},{key:"travel",label:"Travel",type:"text",default:"still",options:[{value:"still",label:"Still (its waves still run)"},{value:"orbit",label:"Round the centre on a wide orbit"}]}],build:c(({label:i,centre:e,length:t,travel:a})=>{const s=M(e),n=Number(t)||2e3;if(a!=="orbit")return{points:[...s.points,{id:"heart",at:s.ref,label:String(i),style:"major"}],objects:[{type:"nebula",id:"ribbon",at:"heart",preset:"nexus",size:[n,E(n/4),E(n/4)]}]};const r=n*1.5;return{points:[...s.points,{id:"heart",polar:[r,0],object:"track",label:String(i),style:"major"}],objects:[{type:"ring",id:"track",at:s.ref,radius:r,spin:2,width:.5,opacity:0},{type:"nebula",id:"ribbon",at:"heart",preset:"nexus",size:[n,E(n/4),E(n/4)],face:"motion",rotation:[-90,0,0]}]}},"build")},bn=.6425/3,yn={id:"crystalline-entity",kind:"part",title:"Crystalline Entity",summary:"The Crystalline Entity, with a ship beside it for scale",description:`The Crystalline Entity ("Datalore", "Silicon Avatar"): a crystalline object 3 km tall, turning slowly about its glowing spine, its core pulsing. With a ship, a Galaxy-class starship (the Enterprise of both episodes) stands off its side at the same scale (642.5 m against 3 km), and with the beam the entity's core fires on it. Change the crystal colour on the object (var(--lcars-african-violet) for the lavender of the show).`,icon:"mdi:snowflake",picture:{camera:{target:[-800,0,0],yaw:0,tilt:5,distance:5e3}},params:[{key:"prefix",label:"Name (prefix for its ids)",type:"text",default:"entity"},{key:"label",label:"Label",type:"text",default:"CRYSTALLINE ENTITY"},{key:"centre",label:"Centre",type:"point",default:[0,0,0],helper:"A point id or x, y, z."},{key:"size",label:"Height",type:"number",default:3e3,real:3,fit:true},{key:"ship",label:"Ship for scale",type:"text",default:"beam",options:[{value:"beam",label:"A ship, and the entity's beam on it"},{value:"ship",label:"A ship"},{value:"none",label:"No ship"}]}],build:c(({label:i,centre:e,size:t,ship:a})=>{const s=M(e),n=Number(t)||3e3,r=[...s.points,{id:"core",at:s.ref},{id:"tag",at:"core",offset:[0,E(n*.56),0],label:String(i),style:"major"}],l=[{type:"crystalline",id:"crystal",at:"core",size:n,spin:2}];return(a==="ship"||a==="beam")&&(r.push({id:"ship_at",at:"core",offset:[E(-n*.7),E(-n*.03),E(n*.1)],label:"USS ENTERPRISE",style:"minor"}),l.push({type:"model",id:"ship",src:"builtin:galaxy_class",at:"ship_at",size:E(n*bn)}),a==="beam"&&l.push({type:"beam",id:"beam",from:"core",to:"ship_at",width:10,color:"var(--lcards-moonlight)",pulse:true})),{points:r,objects:l}},"build")},ae=[vs,$s,ks,Ss,As,js,Os,Rs,Ds,Bs,Fs,Vs,Hs,Ks,Ms,Xs,en,tn,an,nn,hn,pn,fn,yn,rn,on,cn,Gs,Ws,Ys],gn=new Set(["id","at","object","target","from","to","points","view","light","face","point"]),Ie=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$6"),_n=.25,wn=c((i,e)=>{const t=i[e.key];return t===void 0||t===""||t===null?void 0:t},"typedValue");function aa(i,e,t=null,a={}){if(i.kind!=="part"||i.scene||W(t)!==null||!e)return null;const s=i.params.filter(o=>o.fit);if(!s.length||!ke(e))return null;const n=_i(e),r=Object.fromEntries(Object.entries(a).filter(([o])=>!s.some(d=>d.key===o))),l=_i(i.build($e(i,r),{units:null}));return!(n>0)||!(l>0)?null:(i.fitShare??_n)*n/l}c(aa,"fitFactor");function $e(i,e={},t=null,a=null){const s={},n=W(t),r=c(o=>wn(e,o),"typed");for(const o of i.params)(o.real===void 0||n===null)&&(s[o.key]=Si(o,r(o)??o.default));for(const o of i.params){if(o.real===void 0||n===null)continue;const d=typeof o.real=="function"?o.real(s):o.real;s[o.key]=Si(o,r(o)??E(d/n))}const l=a?aa(i,a,t,e):null;if(l!==null)for(const o of i.params)o.fit&&r(o)===void 0&&(s[o.key]=E(Number(o.default)*l));return s}c($e,"starterParams");const Si=c((i,e)=>i.type==="point"?$n(e):i.type==="number"?Number(e):e,"convert");function Nt(i,e){if(e===void 0||e<0)return i.units??null;const t=Array.isArray(i.objects)?i.objects[e]:void 0;return t?.units!==void 0?t.units:t?.scale===void 0?i.units??null:null}c(Nt,"targetUnits");const vn=c((i,e,t,a=null)=>i.build($e(i,e,t,a),{units:W(t)===null?null:t}),"buildStarter");function $n(i){if(Array.isArray(i))return i.map(Number);const e=String(i??"").trim(),t=e.replace(/^\[|\]$/g,"").split(/[\s,]+/).filter(Boolean).map(Number);return t.length===3&&t.every(Number.isFinite)?t:e}c($n,"parsePointParam");function sa(i){return i=Fi(i),{points:(i.points??[]).map(e=>e?.id).filter(e=>e!==void 0).map(String),objects:(i.objects??[]).map(e=>e?.id).filter(e=>e!==void 0).map(String),views:Object.keys(i.views??{})}}c(sa,"fragmentIds");function kn(i,e){if(!e)return i;const t=sa(i),a=new Set([...t.points,...t.objects,...t.views]),s=c(l=>`${e}_${l}`,"name"),n=c((l,o)=>typeof l=="string"?o&&gn.has(o)&&a.has(l)?s(l):l:Array.isArray(l)?l.map(d=>n(d,o==="points"?o:null)):Ie(l)?Object.fromEntries(Object.entries(l).map(([d,u])=>[d,n(u,d)])):l,"walk"),r={...i};return i.points&&(r.points=n(i.points,null)),i.objects&&(r.objects=n(i.objects,null)),i.views&&(r.views=Object.fromEntries(Object.entries(i.views).map(([l,o])=>[s(l),n(o,null)]))),r}c(kn,"prefixFragment");function na(i){i=Fi(i);const e=Array.isArray(i.points)?i.points:[],t=Array.isArray(i.objects)?i.objects:[];return{points:new Set(e.map(a=>a?.id).filter(a=>a!==void 0).map(String)),objects:new Set(t.map(a=>a?.id).filter(a=>a!==void 0).map(String)),views:new Set(Object.keys(Ie(i.camera?.views)?i.camera.views:{}))}}c(na,"configIds");function ke(i){const e=na(i);return e.points.size>0||Array.isArray(i.objects)&&i.objects.length>0||e.views.size>0}c(ke,"hasScene");const xn=["points","objects","camera","backdrop","labels","background_animation","units","clock"];function Sn(i,e,t={},a){const s=Nt(i,a),n=vn(e,t,s,ge(i,a));return n.units!==void 0&&s!==n.units&&ke(ge(i,a))?n.units:null}c(Sn,"unitsClash");const ge=c((i,e)=>e===void 0||e<0?i:i.objects?.[e]??{},"targetOf");function Ne(i,e,t={},{mode:a,system:s}={}){const n=(a??(e.kind==="scene"?"replace":"merge"))==="replace",r=s!==void 0&&s>=0?s:void 0;if(r!==void 0){if(e.kind!=="part"||n)return{error:"Only a part can go into a system, added next to what is there."};if(i.objects?.[r]?.type!=="system")return{error:`Object ${r} is not a system.`}}const l={...i};if(n)for(const _ of xn)delete l[_];const o=Nt(l,r),d=$e(e,t,o,ge(l,r));let u=e.build(d,{units:W(o)===null?null:o});e.kind==="part"&&(u=kn(u,String(d.prefix??"").trim()));const m=ge(l,r);if(u.units!==void 0&&!n&&o!==u.units&&ke(m)){const _=r===void 0?"the card":"this system",S=r===void 0?"replace the scene instead":"add it to the scene instead";return{error:`This ${e.kind} is in ${u.units} and ${_} is in ${o??"scene units"}: ${S}.`}}const h=na(l),f=sa(u),b=[...f.points.filter(_=>h.points.has(_)).map(_=>`point ${_}`),...f.objects.filter(_=>h.objects.has(_)).map(_=>`object ${_}`),...f.views.filter(_=>h.views.has(_)).map(_=>`view ${_}`)];if(b.length){const _=e.kind==="part"?" Choose another prefix.":" Replace the scene, or rename them first.";return{error:`Already in this card: ${b.join(", ")}.${_}`}}const y=l;if(r!==void 0){const _={...l.objects[r]};u.points?.length&&(_.points=[...Array.isArray(_.points)?_.points:[],...u.points]),u.objects?.length&&(_.objects=[...Array.isArray(_.objects)?_.objects:[],...u.objects]),u.units!==void 0&&o!==u.units&&(_.units=u.units,delete _.scale),y.objects=l.objects.map((S,A)=>A===r?_:S)}else u.points?.length&&(y.points=[...Array.isArray(l.points)?l.points:[],...u.points]),u.objects?.length&&(y.objects=[...Array.isArray(l.objects)?l.objects:[],...u.objects]);if(u.views||u.camera){const _={...Ie(l.camera)?l.camera:{}};if(u.camera)for(const[S,A]of Object.entries(u.camera))(n||_[S]===void 0)&&(_[S]=A);u.views&&(_.views={...Ie(_.views)?_.views:{},...u.views}),y.camera=_}return u.backdrop&&(n||y.backdrop===void 0)&&(y.backdrop=u.backdrop),u.units!==void 0&&r===void 0&&(y.units=u.units),u.clock&&(n||y.clock===void 0)&&(y.clock=u.clock),{config:y,added:u}}c(Ne,"applyStarter");const Ai=130,ze=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$5");function Me(i){return Array.isArray(i)?`[${i.map(Me).join(", ")}]`:ze(i)?Object.keys(i).length===0?"{}":`{ ${Object.entries(i).map(([e,t])=>`${bt(e)}: ${Me(t)}`).join(", ")} }`:bt(i)}c(Me,"flow");function bt(i){const e=pa.dump(i,{lineWidth:-1}).trim();return typeof i=="string"&&!/^['"]/.test(e)&&/[,[\]{}]/.test(i)?JSON.stringify(i):e}c(bt,"scalar");function yt(i,e){const t=[];if(Array.isArray(i)){for(const a of i){const s=`${e}- ${Me(a)}`;if(!ze(a)&&!Array.isArray(a)||s.length<=Ai){t.push(s);continue}const n=yt(a,`${e}  `);t.push(`${e}- ${n[0].trimStart()}`,...n.slice(1))}return t}for(const[a,s]of Object.entries(i)){const n=`${e}${bt(a)}:`,r=`${n} ${Me(s)}`;!ze(s)&&!Array.isArray(s)||r.length<=Ai||Array.isArray(s)&&!s.some(l=>ze(l)||Array.isArray(l))?t.push(r):t.push(n,...yt(s,`${e}  `))}return t}c(yt,"block");function An(i){return`${yt(i,"").join(`
`)}
`}c(An,"starterYaml");const T=-1,xe=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$4"),gt=c(i=>i==null||i==="","blank"),ce=c(i=>Array.isArray(i?.objects)?i.objects:[],"rootObjects");function de(i,e){const t=e>=0?ce(i)[e]:void 0;return xe(t)&&t.type==="system"?t:null}c(de,"scopeSystem");function jn(i,e){return de(i,e)?e:T}c(jn,"validScope");function _t(i,e,t){const a=de(i,e)??i;return Array.isArray(a?.[t])?a[t]:[]}c(_t,"scopedList");function ji(i,e,t,a){const s=c((r,l)=>{const o={...r};return!a||!a.length&&!l?delete o[t]:o[t]=a,o},"put"),n=de(i,e);return n?{...i,objects:ce(i).map((r,l)=>l===e?s(n,false):r)}:s(i,t==="points")}c(ji,"setScopedList");function Ue(i){const e={};let t=0;const a=c(r=>{if(r?.type==="system")return t++,gt(r.id)?`system#${t}`:String(r.id);const l=String(r?.type);return e[l]=(e[l]??0)+1,gt(r?.id)?`${l}#${e[l]}`:String(r.id)},"name"),s=[],n=new Map;return ce(i).forEach((r,l)=>{s.push(a(r)),xe(r)&&r.type==="system"&&n.set(l,(Array.isArray(r.objects)?r.objects:[]).map(a))}),{scene:s,systems:n}}c(Ue,"sceneObjectIds");function On(i,e){const t=Ue(i);return de(i,e)?t.systems.get(e)??[]:t.scene}c(On,"scopedObjectIds");function tt(i,e){const t=c(s=>Array.isArray(s)&&s.some(n=>n&&String(n.id)===e),"has");if(t(i?.points))return T;const a=ce(i).findIndex(s=>xe(s)&&s.type==="system"&&t(s.points));return a>=0?a:null}c(tt,"pointScope");function Tn(i,e){const t=Ue(i),a=t.scene.indexOf(e);if(a>=0)return{scope:T,index:a};for(const[s,n]of t.systems){const r=n.indexOf(e);if(r>=0)return{scope:s,index:r}}return null}c(Tn,"objectScope");function En(i){return[i?.points,...ce(i).filter(t=>xe(t)&&t.type==="system").map(t=>t.points)].flatMap(t=>Array.isArray(t)?t:[]).map(t=>t?.id).filter(t=>!gt(t)).map(String)}c(En,"allPointIds");function Pn(i,e){if(!de(i,e))return i;const t=ce(i).flatMap(a=>xe(a)&&a.type==="system"?[a,...Array.isArray(a.objects)?a.objects:[]]:[a]);return{...i,points:_t(i,e,"points"),objects:t}}c(Pn,"pointsEditorConfig");function Oi(i){const e=Ue(i);return[...e.scene,...[...e.systems.values()].flat()]}c(Oi,"allObjectIds");const Ce=[{name:"top",label:"Top",yaw:0,tilt:90},{name:"front",label:"Front",yaw:0,tilt:0},{name:"side",label:"Side",yaw:90,tilt:0}];function Nn(i,e){const t=Ce[i];return{target:e.target,distance:e.distance,fov:e.fov,yaw:t.yaw,tilt:t.tilt,projection:"orthographic"}}c(Nn,"quickViewKeys");const it=[null,"diagram","realistic","mixed"];function Ti(i){const e=it.indexOf(i);return it[(e+1)%it.length]}c(Ti,"nextLook");const at=c(i=>{const e=Math.abs(i);if(e>=1e6){for(const[t,a]of[[1e12,"trillion"],[1e9,"billion"],[1e6,"million"]])if(e>=t)return`${Number((i/t).toPrecision(3)).toLocaleString("en-US")} ${a}`}return Number(i.toPrecision(3)).toLocaleString("en-US")},"sig"),Te=["m","km","au","ly","pc"];function zn(i,e,t){const a=Math.hypot(e[0]-i[0],e[1]-i[1],e[2]-i[2]),s=Te.indexOf(t);if(s<0)return`${at(a)} ${t||"scene units"}`;const n=a*Vt[Te[s]],r=[Te[s-1],Te[s+1]].filter(l=>l!==void 0&&l!=="m").map(l=>[l,n/Vt[l]]).find(([,l])=>l>=.01&&l<1e9);return`${at(a)} ${t}${r?` (${at(r[1])} ${r[0]})`:""}`}c(zn,"measureText");function Cn(i,e){const t=Array.isArray(i?.objects)?i.objects:[],a=Ue(i),s=c(l=>l&&typeof l=="object"?{...l,visible:false}:l,"hide");let n=false;const r=t.map((l,o)=>{if(a.scene[o]===e)return n=true,l;const d=a.systems.get(o);if(d){const u=d.indexOf(e);u>=0&&(n=true);const m=Array.isArray(l.objects)?l.objects.map((h,f)=>f===u?h:s(h)):l.objects;return{...l,objects:m,...u>=0?{}:{visible:false}}}return s(l)});return n?{...i,objects:r}:i}c(Cn,"isolateConfig");function H(i){if(!Number.isFinite(i))return"-";if(i===0)return"0";const e=Math.abs(i);return e<.001||e>=1e9?i.toExponential(2).replace(/\.?0+e/,"e"):Number(i.toPrecision(3)).toLocaleString("en-US",{maximumFractionDigits:6})}c(H,"shortNumber");function wt(i){if(!(i>0)||!Number.isFinite(i))return 1;const e=Math.floor(Math.log10(i)),t=i/10**e;return Number(((t>=5?5:t>=2?2:1)*10**e).toPrecision(1))}c(wt,"roundLength");function In(i){return wt(i/5)}c(In,"fitToViewSize");function Mn(i,e,t){const a=ma[i?.file_units]!==void 0?String(i.file_units):"m",s=e?Math.max(...e):null,n=e?`${e.map(H).join(" x ")} ${a} (largest ${H(s)} ${a})`:null,r=Ht(a,W(t)),l=fa(i),[o,d]=l!==null?[l,"m"]:[s,a],u=l!==null?Ht("m",W(t)):r,m=o!==null&&u!==null?o*u:null,h=m===null?null:d===t?`${H(m)} ${t}`:`${l!==null?l.toLocaleString("en-US",{maximumFractionDigits:3}):H(o)} ${d} = ${H(m)} ${t}`,f=ba(i);return f!==null?{file:n,largest:s,mode:"size",real:h,realSize:m,note:`Drawn at size ${H(f)}${t?` ${t}`:""} across.`}:r!==null&&l!==null?{file:n,largest:s,mode:"real",real:h,realSize:m,note:`Drawn at its real length: ${h}.`}:r!==null?{file:n,largest:s,mode:"real",real:h,realSize:m,note:h?`Drawn at its real size, as the file measures: ${h}. Set Length (m) if the file is not at its true scale.`:"Drawn at its real size."}:{file:n,largest:s,mode:"default",real:null,realSize:null,note:"Drawn at 50 across: the scene has no units, so there is no real size. Give the scene units (km, au, ly) in the Scene tab for one, or set a size."}}c(Mn,"modelSizeReadout");const zt="/lcards/images/astro-studio/";function Ei(i){return jt(`${zt}starter-${i}.webp`)}c(Ei,"starterPicture");function Ln(i){return jt(`${zt}type-${i}.webp`)}c(Ln,"typePicture");function Rn(i,e){return jt(`${zt}shape-${i}-${e}.webp`)}c(Rn,"shapePicture");const Dn=[{id:"maps",header:"Maps and grids",icon:"mdi:grid",types:["grid","volume","image"]},{id:"bodies",header:"Bodies",icon:"mdi:earth",types:["sphere","satellites","belt","asteroid","comet"]},{id:"routes",header:"Routes and motion",icon:"mdi:vector-polyline",types:["ring","path","beam","trail"]},{id:"light",header:"Light and clouds",icon:"mdi:white-balance-sunny",types:["glow","nebula","galaxy","lightning"]},{id:"models",header:"Ships and models",icon:"mdi:rocket",types:["model","cube","crystalline"]},{id:"systems",header:"Systems",icon:"mdi:folder-outline",types:["system"]}],Bn={type:"object",required:["entity"],properties:{entity:{type:"string"},attribute:{type:"string"},input:{type:"array",items:{type:"number"},minItems:2,maxItems:2},default:{type:"number"},active:{type:"number"},inactive:{type:"number"},unavailable:{type:"number"},zero:{type:"number"},non_zero:{type:"number"}},additionalProperties:{type:"number"}},Un={oneOf:[{type:"string"},{type:"array",items:{type:"number"},minItems:3,maxItems:3}]};function Fn(i){const e={};for(const t of i.params){const a={"x-ui-hints":{label:t.label}},s=t.real!==void 0?`In scene units; in named units (km, au, ly) it starts at a real size${t.fit?", in a scene without named units at a size that fits it":""}.`:t.fit?"In scene units; it starts at a size that fits the scene.":void 0,n=[t.helper,s].filter(Boolean).join(" ")||void 0;t.type==="number"?e[t.key]={type:"number",description:n,...a}:t.type==="setting"?e[t.key]={anyOf:[{type:"number"},Bn],description:n,...a}:t.type==="point"?e[t.key]={...Un,description:n,...a}:t.options?.length&&!t.custom?e[t.key]={type:"string",enum:t.options.map(r=>r.value),default:t.default,description:n,...a,enumDescriptions:Object.fromEntries(t.options.map(r=>[r.value,r.label]))}:e[t.key]={type:"string",description:n,...a}}return e}c(Fn,"starterParamSchema");function Vn(i){return Object.fromEntries(i.params.filter(e=>e.options?.length&&e.custom).map(e=>[e.key,(e.options??[]).map(t=>t.value)]))}c(Vn,"starterParamChoices");function Hn(i,e={},t=null,a=null){const s=$e(i,e,t,a);return{...Object.fromEntries(i.params.map(n=>[n.key,n.real!==void 0||n.fit?s[n.key]:n.default])),...e}}c(Hn,"starterParamValues");function ra(i){const e=c((t,a)=>t?`${t} ${a}${t===1?"":"s"}`:null,"n");return[e(i.points?.length??0,"point"),e(i.objects?.length??0,"object"),e(Object.keys(i.views??{}).length,"view")].filter(Boolean).join(", ")}c(ra,"fragmentCounts");function Kn(i,e={}){const t=Ne({},i,e);return t.added?ra(t.added):String(t.error)}c(Kn,"starterAdds");const Gn={m:"metres",km:"kilometres",au:"astronomical units",ly:"light years",pc:"parsecs"};function Wn(i){const e=i.build($e(i),{units:null}).units;return e?`In ${Gn[e]??e}: sizes and distances are real, and parts you add start at their real size.`:"In scene units, sized to be seen: parts you add are sized to fit it."}c(Wn,"sceneUnitsText");const Pi=c(i=>Array.from({length:28},(e,t)=>{const a=t/27,s=i+a*4.6,n=5+a*46;return`${(60+Math.cos(s)*n).toFixed(1)},${(60+Math.sin(s)*n*.55).toFixed(1)}`}).join(" "),"ARM"),U=c((i,e,t,a,s=120)=>j`
  <g transform="translate(${i} 0)">
    <rect class="frame" x="0.5" y="0.5" width=${s-1} height="120" rx="6"></rect>
    ${a}
    <text class="title" x=${s/2} y="137" text-anchor="middle">${e}</text>
    <text class="caption" x=${s/2} y="152" text-anchor="middle">${t}</text>
  </g>`,"panel"),Yn={scale:{label:"A scene in light years holds a star system in kilometres at one of its points; a planet in that system has points on its surface",body:c(()=>j`
      ${U(0,"SCENE","light years",j`
        <polyline class="arm" points=${Pi(0)}></polyline><polyline class="arm" points=${Pi(Math.PI)}></polyline>
        <ellipse class="fill" cx="60" cy="60" rx="5" ry="3"></ellipse>
        <circle class="point" cx="88" cy="76" r="2.4"></circle>
        <text class="label" x="84" y="92">SOL</text>`)}
      <line class="zoom" x1="90" y1="76" x2="140" y2="0.5"></line>
      <line class="zoom" x1="90" y1="76" x2="140" y2="120.5"></line>
      ${U(140,"SYSTEM","km or au, at a point",j`
        <ellipse class="line" cx="60" cy="60" rx="22" ry="12"></ellipse>
        <ellipse class="line" cx="60" cy="60" rx="44" ry="24"></ellipse>
        <circle class="star" cx="60" cy="60" r="6"></circle>
        <circle class="body" cx="98" cy="72" r="4"></circle>
        <text class="label" x="84" y="90">EARTH</text>`)}
      <line class="zoom" x1="240" y1="72" x2="280" y2="0.5"></line>
      <line class="zoom" x1="240" y1="72" x2="280" y2="120.5"></line>
      ${U(280,"OBJECT + POINTS","points stand on it",j`
        <circle class="body" cx="60" cy="60" r="38"></circle>
        <ellipse class="line" cx="60" cy="60" rx="38" ry="12"></ellipse>
        <ellipse class="line" cx="60" cy="60" rx="14" ry="38"></ellipse>
        <circle class="point" cx="44" cy="48" r="2.4"></circle>
        <text class="label" x="48" y="45">BASE</text>
        <circle class="point" cx="72" cy="70" r="2.4"></circle>
        <text class="label" x="76" y="67">PORT</text>`)}`,"body")},starters:{label:"A scene starter replaces the card's scene or merges into it; a part adds one thing with ids that start with its name",body:c(()=>j`
      ${U(0,"SCENE","replace or merge",j`
        <rect class="line" x="12" y="30" width="38" height="44" rx="3"></rect>
        <circle class="point" cx="24" cy="44" r="2.4"></circle><circle class="point" cx="38" cy="60" r="2.4"></circle>
        <text class="small" x="31" y="88" text-anchor="middle">yours</text>
        <path class="arrow" d="M54 52 H66 M62 48 L66 52 L62 56"></path>
        <rect class="fill-soft" x="70" y="30" width="38" height="44" rx="3"></rect>
        <polyline class="arm" points="80,60 86,48 96,46 100,54"></polyline>
        <text class="small" x="89" y="88" text-anchor="middle">starter</text>`,120)}
      ${U(140,"PART","adds one thing",j`
        <rect class="line" x="12" y="30" width="60" height="50" rx="3"></rect>
        <circle class="point" cx="26" cy="46" r="2.4"></circle><circle class="point" cx="44" cy="64" r="2.4"></circle>
        <text class="small" x="42" y="94" text-anchor="middle">your scene</text>
        <text class="label big" x="82" y="58" text-anchor="middle">+</text>
        <circle class="body" cx="102" cy="54" r="9"></circle>
        <ellipse class="line" cx="102" cy="54" rx="15" ry="5"></ellipse>
        <text class="small" x="102" y="78" text-anchor="middle">mars_body</text>
        <text class="small" x="102" y="88" text-anchor="middle">mars_orbit</text>`,130)}
      ${U(290,"COPIED","yours to change",j`
        <rect class="fill-soft" x="15" y="25" width="80" height="60" rx="3"></rect>
        <text class="small" x="24" y="42">points:</text>
        <text class="small" x="24" y="56">objects:</text>
        <text class="small" x="24" y="70">camera:</text>`,110)}`,"body")},placement:{label:"A point stands on the ground plane by coordinates or bearing and range, on a sphere by latitude and longitude, or in a sector map cell",body:c(()=>j`
      ${U(0,"XYZ · POLAR","the ground plane",j`
        <polygon class="line" points="10,90 40,40 110,40 80,90"></polygon>
        <circle class="star" cx="60" cy="65" r="2.4"></circle>
        <line class="zoom" x1="60" y1="65" x2="88" y2="52"></line>
        <path class="line" d="M74 65 A 14 6 0 0 0 72 59"></path>
        <circle class="point" cx="88" cy="52" r="2.6"></circle>
        <text class="label" x="60" y="28" text-anchor="middle">[distance, bearing]</text>`)}
      ${U(140,"LATLON","on a sphere",j`
        <circle class="body" cx="60" cy="60" r="38"></circle>
        <ellipse class="line" cx="60" cy="60" rx="38" ry="11"></ellipse>
        <ellipse class="line" cx="60" cy="60" rx="15" ry="38"></ellipse>
        <circle class="point" cx="73" cy="44" r="2.6"></circle>
        <text class="label" x="78" y="40">[lat, lon]</text>`)}
      ${U(280,"CELL","on a sector map",j`
        ${[0,1,2,3].map(i=>j`<line class="line" x1=${20+i*27} y1="30" x2=${20+i*27} y2="111"></line><line class="line" x1="20" y1=${30+i*27} x2="101" y2=${30+i*27}></line>`)}
        ${["A","B","C"].map((i,e)=>j`<text class="small" x=${33+e*27} y="24" text-anchor="middle">${i}</text>`)}
        ${[1,2,3].map((i,e)=>j`<text class="small" x="12" y=${47+e*27} text-anchor="middle">${i}</text>`)}
        <rect class="fill-soft" x="47" y="57" width="27" height="27"></rect>
        <circle class="point" cx="60.5" cy="70.5" r="2.6"></circle>
        <text class="label" x="60.5" y="80" text-anchor="middle">B2</text>`)}`,"body")},camera:{label:"A camera view: the target it looks at, the yaw it is turned round the target, the tilt it looks down at, and its distance",body:c(()=>j`
      <g>
        <rect class="frame" x="0.5" y="0.5" width="399" height="120" rx="6"></rect>
        <ellipse class="line" cx="170" cy="84" rx="140" ry="18"></ellipse>
        <circle class="point" cx="170" cy="84" r="3"></circle>
        <text class="label" x="150" y="80" text-anchor="end">target</text>
        <line class="zoom" x1="170" y1="84" x2="300" y2="30"></line>
        <text class="label" x="236" y="48">distance</text>
        <line class="zoom" x1="300" y1="30" x2="296" y2="90"></line>
        <line class="zoom" x1="170" y1="84" x2="296" y2="90"></line>
        <path class="arrow" d="M150 101 A 50 9 0 0 0 214 95"></path>
        <text class="label" x="182" y="114">yaw</text>
        <path class="arrow" d="M216 86 A 46 46 0 0 0 212.5 66.3"></path>
        <text class="label" x="222" y="76">tilt</text>
        <g transform="translate(300 30) rotate(25)">
          <rect class="fill" x="-10" y="-7" width="20" height="14" rx="2"></rect>
          <polygon class="fill" points="-10,-4 -18,-8 -18,8 -10,4"></polygon>
        </g>
        <text class="label" x="318" y="28">camera</text>
        <text class="title" x="200" y="137" text-anchor="middle">A VIEW</text>
        <text class="caption" x="200" y="152" text-anchor="middle">looks at a target, from yaw, tilt and distance</text>
      </g>`,"body")},distance:{label:"An object shows while the camera is between its min_distance and max_distance, fading in and out at the edges",body:c(()=>j`
      <g>
        <rect class="frame" x="0.5" y="0.5" width="399" height="120" rx="6"></rect>
        <line class="line" x1="20" y1="96" x2="384" y2="96"></line>
        <path class="arrow" d="M378 92 L384 96 L378 100"></path>
        <text class="small" x="384" y="112" text-anchor="end">camera distance</text>
        <polyline class="curve" points="20,90 100,90 124,40 270,40 296,90 380,90"></polyline>
        <line class="zoom" x1="112" y1="30" x2="112" y2="96"></line>
        <line class="zoom" x1="283" y1="30" x2="283" y2="96"></line>
        <text class="label" x="112" y="24" text-anchor="middle">min_distance</text>
        <text class="label" x="283" y="24" text-anchor="middle">max_distance</text>
        <text class="small" x="60" y="80" text-anchor="middle">too close: hidden</text>
        <text class="small" x="197" y="60" text-anchor="middle">shown</text>
        <text class="small" x="336" y="80" text-anchor="middle">too far: hidden</text>
        <text class="title" x="200" y="137" text-anchor="middle">DISTANCE</text>
        <text class="caption" x="200" y="152" text-anchor="middle">shown between the two, fading in and out at the edges</text>
      </g>`,"body")}},Le=class Le2 extends _e{static get properties(){return{kind:{type:String}}}constructor(){super(),this.kind="scale"}render(){const e=Yn[this.kind];return e?p`<svg viewBox="0 -4 400 162" role="img" aria-label=${e.label}>${e.body()}</svg>`:g}};c(Le,"LCARdSAstroDiagram"),Ut(Le,"styles",le`
    :host { display: block; padding: var(--ha-space-2) 0; }
    svg { display: block; width: 100%; height: auto; max-width: 520px; margin: 0 auto; overflow: visible; }
    .frame { fill: none; stroke: var(--divider-color, #888); stroke-width: 1; }
    .title { fill: var(--primary-text-color, #ddd); font-size: 11px; font-weight: 600; letter-spacing: 0.5px; }
    .caption { fill: var(--secondary-text-color, #aaa); font-size: 10px; }
    .label { fill: var(--primary-text-color, #ddd); font-size: 9px; }
    .label.big { font-size: 18px; }
    .small { fill: var(--secondary-text-color, #aaa); font-size: 8.5px; }
    .arm, .curve { fill: none; stroke: var(--primary-color, #ff9900); stroke-width: 1.6; }
    .arm { opacity: 0.7; }
    .fill { fill: var(--primary-color, #ff9900); }
    .fill-soft { fill: color-mix(in srgb, var(--primary-color, #ff9900) 18%, transparent); stroke: var(--primary-color, #ff9900); stroke-width: 1; }
    .line { fill: none; stroke: var(--secondary-text-color, #aaa); stroke-width: 0.8; }
    .star { fill: var(--accent-color, #ffcc66); }
    .body { fill: color-mix(in srgb, var(--primary-color, #ff9900) 15%, transparent); stroke: var(--primary-color, #ff9900); stroke-width: 1; }
    .point { fill: var(--primary-text-color, #ddd); }
    .zoom { fill: none; stroke: var(--secondary-text-color, #aaa); stroke-width: 0.8; stroke-dasharray: 3 2; }
    .arrow { fill: none; stroke: var(--primary-text-color, #ddd); stroke-width: 1; }
  `);let vt=Le;customElements.get("lcards-astro-diagram")||customElements.define("lcards-astro-diagram",vt);const Se=c(i=>p`
  <div class="info-guide-links">
    ${i.map(([e,t])=>p`<a href=${Ot(t)} target="_blank" rel="noopener">${e}</a>`)}
  </div>`,"links");function qn({open:i=false}={}){return we({id:"astro-overview",header:"How an Astrometrics scene works",icon:"mdi:telescope",open:i,body:p`
      <lcards-astro-diagram kind="scale"></lcards-astro-diagram>
      <ul>
        <li><b>Objects</b> are what is drawn: grids and sector maps, planets, rings and orbits, routes, nebulae, galaxies, ships and stations.</li>
        <li><b>Points</b> are named places. They carry labels and markers, and objects, routes and camera views name them by id. A point can stand on an object: a city on a planet, a cell of a sector map, a part of a ship.</li>
        <li><b>Units</b> are yours to pick (Scene tab, Units). Positions, sizes and distances are all in scene units; name them (light years, au, km) when you use real numbers. Each length field shows its unit, and a part you add is sized to fit the scene, or at its real size when the units are named.</li>
        <li><b>Systems</b> hold their own points and objects in units of their own at a point of the scene: a galaxy in light years with a solar system in km inside it. Open one from its row in the Objects tab. The camera works in a system's units while it is near.</li>
        <li><b>Camera views</b> are named places to look from. Tap actions fly to them, and one is where the card starts.</li>
      </ul>
      <div class="info-guide-tip">Build in tab order: pick a starter, set the scene, add objects, put points on them, then capture views.</div>
      ${Se([["The Astrometrics card",I.card],["Scale and units",I.scale],["Star systems",I.systems],["The Studio",I.studio]])}
    `})}c(qn,"overviewGuide");function Jn(){return we({id:"astro-starters",header:"About starters",icon:"mdi:rocket-launch-outline",body:p`
      <lcards-astro-diagram kind="starters"></lcards-astro-diagram>
      <ul>
        <li><b>Scenes</b> are whole cards: points, objects, views, backdrop and labels. Use one to start over, or merge it into what is here.</li>
        <li><b>Parts</b> add one thing next to your scene, such as a planet with moons or an asteroid belt. Their ids start with the name you give, so the same part can go in twice.</li>
        <li><b>Try in the preview</b> shows a starter on the card without changing anything; <b>Keep</b> puts it in, <b>Discard</b> goes back. Its settings can still change while you try it.</li>
        <li>A starter is copied into your config: change anything afterwards, nothing refers back to it. <b>Undo</b> (Ctrl+Z, or the preview's toolbar) takes it out again, and Cancel leaves the card as it was.</li>
      </ul>
      ${Se([["Every starter",I.starters]])}
    `})}c(Jn,"startersGuide");function Qn(){return we({id:"astro-objects",header:"How objects work",icon:"mdi:shape-outline",body:p`
      <lcards-astro-diagram kind="distance"></lcards-astro-diagram>
      <ul>
        <li><b>Add object</b> lists every type by what it is for. A new object gets an id and the keys its type needs.</li>
        <li>Every object takes a place (<code>at</code>: coordinates or a point), rotation, spin, opacity and visibility; the rest is its type's own.</li>
        <li><b>On the scene:</b> an object standing at a point moves with it: select the object and drag it, and its point moves. The toolbar's <b>Preview</b> group can show it alone or hold the motion while you work (not saved).</li>
        <li><b>Distance</b> keys pick what shows from how far away (above), so a busy scene stays readable as you zoom.</li>
        <li>Some types come in shapes or patterns (a grid is a plane, disc, dome, sphere, cylinder or well). A form shows only the keys for the object's own shape.</li>
        <li>An object's form starts with its shape and size, then <b>Appearance</b> (colours, opacity, lines), <b>Position and motion</b>, <b>Visibility and distance</b> and <b>Actions and tags</b>.</li>
        <li>Points stand on objects by the object's <b>id</b>: give a planet or a grid an id to place points on it.</li>
        <li>A <b>system</b> holds its own points and objects in its own units. Open it from its row; the Points and Objects tabs then edit its lists.</li>
      </ul>
      ${Se([["Which type for what",I.objectTypes],["Distance",I.distance],["Star systems",I.systems]])}
    `})}c(Qn,"objectsGuide");function Zn(){return we({id:"astro-points",header:"How points work",icon:"mdi:map-marker-multiple",body:p`
      <lcards-astro-diagram kind="placement"></lcards-astro-diagram>
      <ul>
        <li>A point is placed once, in one form: coordinates (<code>xyz</code>), a distance and bearing on the plane (<code>polar</code>), latitude and longitude on a sphere, altitude and azimuth on a dome, a sector map cell, another point (<code>at</code>), the sun or moon, a real planet, or an entity's attributes.</li>
        <li><b>On the scene:</b> tap a point to open it, drag it to move it, or use <b>Place a point</b> in the toolbar to add one where you tap.</li>
        <li>A <b>label</b> and a <b>marker</b> make it show; a <b>style</b> picks the label size (title, major, minor, tiny or your own).</li>
        <li>An <b>entity</b> colours the label by state and can move the point.</li>
      </ul>
      ${Se([["Placement forms",I.placement],["Labels and styles",I.labels],["Points",I.points]])}
    `})}c(Zn,"pointsGuide");function Xn(){return we({id:"astro-camera",header:"How the camera works",icon:"mdi:video-3d",body:p`
      <lcards-astro-diagram kind="camera"></lcards-astro-diagram>
      <ul>
        <li>A <b>view</b> is where the camera looks (a target point or coordinates) and from where (yaw, tilt, distance). Move the preview, then <b>Capture view</b>.</li>
        <li>The <b>start view</b> (the star) is where the card opens. Without views it frames the whole scene.</li>
        <li>A tap action with <code>action: fly-to</code> and a <code>view</code> flies there; a tour steps through views by an entity's state.</li>
        <li>Below the views: how people can move the camera (drag, zoom, buttons), its limits, auto-rotate and the fly-to speed.</li>
      </ul>
      ${Se([["Camera and views",I.camera]])}
    `})}c(Xn,"cameraGuide");const oa=[["s","second"],["min","minute"],["h","hour"],["d","day"],["w","week"],["mo","month"],["y","year"]],st="custom";function er(i,e){const t=oa.find(([s])=>s===e)?.[1]??e,a=Math.abs(i);return`${a} ${t}${a===1?"":"s"} a second${i<0?", backward":""}`}c(er,"rateWords");const tr=c(i=>{const e=/^(-?\d+(?:\.\d+)?)\s*([a-z]+)\/s$/.exec(i);return e?{amount:Number(e[1]),unit:e[2]}:null},"stopParts"),la=ya.map(i=>{if(i.rate===ga)return{value:"live",label:"Live (real time)",rate:i.rate};if(i.rate===0)return{value:"0",label:"Paused",rate:0};const e=tr(i.label);return{value:i.label,label:e?er(e.amount,e.unit):i.label,rate:i.rate}});function ir(i){const e=Vi(i);if(e===null)return{preset:"live"};const t=la.find(a=>Math.abs(a.rate-e)<=Math.abs(e)*1e-9);if(t)return{preset:t.value};if(typeof i=="string"&&new RegExp(_a).test(i.trim().toLowerCase())){const a=/^(-?\d+(?:\.\d+)?)\s*([a-z]+)/.exec(i.trim().toLowerCase());if(a)return{amount:Number(a[1]),unit:a[2]}}return{amount:e,unit:"d"}}c(ir,"rateField");function Ni(i){if(i==null||i===""||i==="live")return{amount:1,unit:"s"};if(typeof i=="string"){const t=/^\s*(-?\d+(?:\.\d+)?)\s*([a-z]+)/.exec(i.toLowerCase());if(t&&t[2]in Hi)return{amount:Number(t[1]),unit:t[2]}}return{amount:Vi(i)??1,unit:"d"}}c(Ni,"customParts");function ar(i){if(i!=="live")return i==="0"?0:i}c(ar,"presetValue");function nt(i,e){return`${Number.isFinite(i)?Number(i):1} ${e in Hi?e:"d"}/s`}c(nt,"customRateValue");const ca=c(i=>i==null||i===""||i==="now","isNowDate");function zi(i){if(ca(i)||typeof i!="string")return;if(/T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)$/i.test(i.trim())){const a=new Date(i.trim());if(!Number.isNaN(a.getTime())){const s=c(n=>String(n).padStart(2,"0"),"p");return`${a.getFullYear()}-${s(a.getMonth()+1)}-${s(a.getDate())} ${s(a.getHours())}:${s(a.getMinutes())}:${s(a.getSeconds())}`}}const e=/^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d(?::\d\d)?))?/.exec(i.trim());if(!e)return;const t=e[2]?e[2].length===5?`${e[2]}:00`:e[2]:"00:00:00";return`${e[1]} ${t}`}c(zi,"dateSelectorValue");function sr(i=new Date){const e=c(t=>String(t).padStart(2,"0"),"p");return`${i.getFullYear()}-${e(i.getMonth()+1)}-${e(i.getDate())} 00:00:00`}c(sr,"todayValue");const re=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$3"),nr=c(i=>i==null||i===""||re(i)&&Object.keys(i).length===0,"empty");function da(i,e,t){const[a,...s]=e,n={...re(i)?i:{}},r=s.length?da(n[a],s,t):t;return nr(r)?delete n[a]:n[a]=r,n}c(da,"setPath");function rr(i,e){let t=i;for(const a of String(e).split(".")){if(!re(t))return null;if(re(t.properties)&&t.properties[a])t=t.properties[a];else if(re(t.additionalProperties))t=t.additionalProperties;else return null}return t??null}c(rr,"schemaAt");function Ct({hass:i,schema:e,value:t,onChange:a}){const s={hass:i,config:re(t)?t:{},_getSchemaForPath:c(n=>rr(e,n),"_getSchemaForPath"),_getConfigValue:c(n=>String(n).split(".").reduce((r,l)=>r?.[l],s.config),"_getConfigValue"),_setConfigValue:c((n,r)=>{s.config=da(s.config,String(n).split("."),r),a(s.config)},"_setConfigValue"),requestUpdate:c(()=>{},"requestUpdate")};return s}c(Ct,"valueEditor");const z=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$2"),or=new Set(["boolean","enum","choice","number","text","strings","numbers","font"]),rt="coords",lr=c(i=>i?.type==="array","hasArrayType"),F=c(i=>i===""||i===null||i===void 0||Number.isNaN(Number(i))?void 0:Number(i),"num"),It=class It2 extends _e{static get properties(){return{hass:{attribute:false},schema:{attribute:false},value:{attribute:false},keys:{attribute:false},pointIds:{attribute:false},choices:{attribute:false},units:{type:String},systemIds:{attribute:false},_open:{state:true},_customRates:{state:true}}}constructor(){super(),this._bindModes=new Map,this.hass=null,this.schema={},this.value={},this.keys=null,this.pointIds=[],this.choices={},this.units="",this.systemIds=[],this._open=new Set,this._customRates=new Set}static get styles(){return le`
      :host { display: block; font-family: var(--ha-font-family-body); }
      .wrap { container-type: inline-size; }
      /* minmax(0, ...): a field never widens its column (sliders and their boxes would push past the panel) */
      .fields { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--ha-space-4); align-items: start; margin-bottom: var(--ha-space-4); }
      .fields > *, .row > * { min-width: 0; }
      .full { grid-column: 1 / -1; }
      .row { display: grid; gap: var(--ha-space-2); grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
      .field-label { display: block; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-bottom: var(--ha-space-1); }
      .hint { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-top: var(--ha-space-1); }
      .list-item { display: flex; gap: var(--ha-space-1); align-items: flex-start; }
      .list-item > :first-child { flex: 1; min-width: 0; }
      .list-actions { display: flex; justify-content: flex-end; }
      lcards-form-section { display: block; }
      .bindable { display: flex; align-items: flex-start; gap: var(--ha-space-1); }
      .bindable > ha-selector, .bindable > div, .bindable > lcards-font-selector { flex: 1; min-width: 0; }
      /* a side of a pair that follows an entity: its panel is under the row */
      .side-bound { display: flex; align-items: center; min-height: 56px; padding: 0 var(--ha-space-3); font-size: var(--ha-font-size-s);
        color: var(--secondary-text-color); border: var(--ha-border-width-sm) dashed var(--divider-color); border-radius: var(--ha-border-radius-sm); }
      /* what a key holds besides its plain value: a nested section under the key's name */
      .sub-body { display: grid; gap: var(--ha-space-3); }
      .stack { display: grid; gap: var(--ha-space-2); }
      .stack > .field-label, .stack > .hint { margin: 0; }
      .stop { display: flex; gap: var(--ha-space-1); align-items: flex-start; }
      .stop > div { flex: 1; min-width: 0; display: grid; gap: var(--ha-space-2); }
      .pills { display: flex; align-items: center; gap: var(--ha-space-2); }
      .shape-picker { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: var(--ha-space-2); }
      .shape-tile { display: flex; flex-direction: column; gap: var(--ha-space-1); padding: 0 0 var(--ha-space-1); cursor: pointer; overflow: hidden;
        font: inherit; color: var(--primary-text-color); background: none; text-align: center;
        border: var(--ha-border-width-sm) solid var(--divider-color); border-radius: var(--ha-border-radius-md); }
      .shape-tile:hover, .shape-tile:focus-visible { border-color: var(--primary-color); outline: none; }
      .shape-tile[aria-checked='true'] { border: var(--ha-border-width-md) solid var(--primary-color); }
      .shape-picture { position: relative; aspect-ratio: 16 / 9; background: black; }
      .shape-picture img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
      .pills wa-button-group ha-button::part(base) { border-radius: 0; }
      .pills wa-button-group ha-button:first-child::part(base) {
        border-start-start-radius: var(--ha-border-radius-pill); border-end-start-radius: var(--ha-border-radius-pill);
      }
      .pills wa-button-group ha-button:last-child::part(base) {
        border-start-end-radius: var(--ha-border-radius-pill); border-end-end-radius: var(--ha-border-radius-pill);
      }
      /* one column in a narrow panel (the Studio's third), two when there is room; last, so it wins */
      @container (max-width: 600px) { .fields { grid-template-columns: 1fr; } }
    `}_emit(e){this.dispatchEvent(new CustomEvent("form-changed",{detail:{value:e}}))}_set(e,t){this._emit(We(this.value??{},e,t))}_get(e){return this.value?.[e]}render(){const e=this.schema??{},t=(this.keys??Object.keys(e)).filter(l=>e[l]&&ts(l,e,this.value??{})),a=["object","objectList","boolOrObject","valueOrObject","textDefault"],s=t.filter(l=>![...a,"yaml"].includes(ue(e[l],l))),n=t.filter(l=>a.includes(ue(e[l],l))),r=t.filter(l=>ue(e[l],l)==="yaml");return p`
      <div class="wrap">
        <div class="fields">${s.map(l=>this._field(l,e[l]))}</div>
        ${n.map(l=>this._nested(l,e[l]))}
        ${r.map(l=>this._yaml(l,e[l]))}
      </div>
    `}_field(e,t){const a=ue(t,e),s=Re(t),n=a==="number"?Va(t.description,this.units):void 0,r=n?s.label??Ae(e):Ha(s.label??Ae(e),t.description,this.units),l=Ge(t.description),o=this._get(e),d=or.has(a)?"":"full";if(J(o)&&se(t))return Ke(t)?this._tour(e,o,r,l):this._binding(e,t,a,o,r,l);if(Y(o)&&Da(t))return this._templateField(e,o,r);switch(a){case"boolean":return Array.isArray(o)||z(o)?this._yaml(e,t):this._bindable(e,t,d,this._selector(e,{boolean:{}},o??t.default??false,r,l,"",u=>u));case"boolOrList":return this._boolOrList(e,o,r,l);case"enum":{const u=t.enumDescriptions??{},m=t.enum.map(h=>({value:h,label:u[h]?`${h}: ${u[h]}`:h}));return t.default===void 0&&m.unshift({value:"",label:s.empty??"(Not set)"}),this._selector(e,{select:{mode:"dropdown",options:m}},o??t.default??"",r,l,d,h=>!h||h===t.default?void 0:h)}case"number":{const u=Fa(t),m=n?{number:{...u.number,unit_of_measurement:n}}:u,h=m.number.mode==="slider",f=t.default!==void 0&&!/Default/.test(l)?`${l} Default ${t.default}.`.trim():l,b=o===void 0&&h?t.default:o;return this._bindable(e,t,h?"full":d,this._selector(e,m,b,r,f,"",F))}case"text":{if(this.choices?.[e]||Array.isArray(t.pointWords)){const u=this.choices?.[e]??[...t.pointWords,...this.pointIds],m=[{value:"",label:"(Not set)"},...u.map(f=>({value:f,label:f}))],h=this._selector(e,{select:{mode:"dropdown",options:m,custom_value:true}},o??"",r,l,"",f=>f||void 0);return Ke(t)?p`
              <div class="bindable ${d}">
                ${h}
                <ha-icon-button data-key=${`${e}-tour`} .label=${"Make it a guided tour"} title="Make it a guided tour"
                  @click=${()=>this._set(e,{entity:"",views:o?[o]:[]})}>
                  <ha-icon icon="mdi:map-marker-path"></ha-icon>
                </ha-icon-button>
              </div>`:p`<div class=${d}>${h}</div>`}return z(o)?this._yaml(e,t):this._bindable(e,t,d,this._selector(e,{text:{}},o===void 0?"":String(o),r,l,"",u=>u||void 0))}case"range":return this._range(e,t,o,r,l);case"shape":return this._shape(e,t,o,r,l);case"rate":return this._bindable(e,t,"full",this._rate(e,o,r,l,u=>this._set(e,u)));case"date":return Y(o)?this._templateField(e,o,r):this._bindable(e,t,"full",this._date(e,o,r,l,u=>this._set(e,u)));case"font":return p`
          <lcards-font-selector class=${d} data-key=${e} .hass=${this.hass} .value=${o??""} .label=${r} .helper=${l}
            @value-changed=${u=>{u.stopPropagation(),this._set(e,u.detail.value||void 0)}}>
          </lcards-font-selector>`;case"asset":{const u=t.assetSource==="model";return p`
          <lcards-asset-source-picker class="full" data-key=${e} .hass=${this.hass} .value=${o===void 0?"":String(o)}
            .label=${r} .assetTypes=${u?["model"]:["image"]} .accept=${u?["model/*"]:["image/*"]}
            .assetLabel=${u?"Built-in model":"Built-in image"}
            .customHelper=${u?"A .glb or .gltf file: /local/... (in /config/www) or an https:// URL.":"An image: /local/... (in /config/www) or an https:// URL."}
            .mediaHelper=${u?"Your own models: put .glb files in /config/www/lcards/models, then find them under LCARdS, My models.":"Browse or upload an image in the Home Assistant media library."}
            @value-changed=${m=>{m.stopPropagation(),this._set(e,m.detail.value||void 0)}}>
          </lcards-asset-source-picker>
          ${l?p`<div class="hint full">${l}</div>`:g}`}case"strings":return this._selector(e,{text:{}},Array.isArray(o)?o.join(", "):"",r,`${l} Separate with commas.`,d,u=>String(u??"").split(",").map(m=>m.trim()).filter(Boolean));case"numbers":return this._selector(e,{text:{}},Array.isArray(o)?o.join(", "):"",r,`${l} Numbers separated by commas.`,d,as);case"color":return Y(o)?this._templateField(e,o,r,void 0,"Back to a colour"):this._bindable(e,t,"full",this._color(e,o,r,l));case"colorList":{if((Array.isArray(o)?o:[o]).some(h=>z(h)||Y(h)))return this._yaml(e,t);const u=!lr(t),m=Array.isArray(o)?o:typeof o=="string"&&o?[o]:[];return p`
          <lcards-color-list class="full" data-key=${e} .hass=${this.hass} .colors=${m} .label=${r} .description=${l}
            @colors-changed=${h=>{h.stopPropagation();const f=(h.detail.colors??[]).filter(Boolean);this._set(e,u&&f.length===1?f[0]:f)}}>
          </lcards-color-list>`}case"tuple":return this._tuple(e,t,o,r,l,"tuple");case"numberOrTuple":return this._bindable(e,t,"full",this._tuple(e,t,o,r,l,"numberOrTuple"));case"pointRef":return this._pointRef(r,l,o,u=>this._set(e,u));case"pointList":return this._pointList(e,r,l,o);case"choice":{if(z(o))return this._yaml(e,t);const u=Ji(t),m=Object.assign({},...(t.oneOf??t.anyOf).map(f=>f.enumDescriptions??{}));if(s.widget==="pills")return this._pills(e,t,u.words,m,o,r,l);const h=[{value:"",label:"(Not set)"},...u.bool?[{value:"true",label:"true"},{value:"false",label:"false"}]:[],...u.words.map(f=>({value:f,label:m[f]?`${f}: ${m[f]}`:f}))];return this._bindable(e,t,d,this._selector(e,{select:{mode:"dropdown",options:h,custom_value:u.number}},o===void 0?"":String(o),r,u.number?`${l?`${l} `:""}(or type a number)`:l,"",f=>Ua(f,u)))}case"boolOrNumber":return p`
          <div class="full row">
            ${this._selector(`${e}-on`,{boolean:{}},o!==void 0&&o!==false,r,l,"",u=>this._set(e,u?true:void 0))}
            ${o!==void 0&&o!==false?this._selector(`${e}-n`,{number:{mode:"box",step:"any"}},typeof o=="number"?o:void 0,"Factor","(Blank: the default)","",u=>this._set(e,F(u)??true)):g}
          </div>`;default:return g}}_color(e,t,a,s,n=r=>this._set(e,r)){return p`
      <div data-key=${e}>
        <span class="field-label">${a}</span>
        <lcards-color-picker .hass=${this.hass} .value=${t??""}
          @value-changed=${r=>{r.stopPropagation(),n(r.detail.value||void 0)}}>
        </lcards-color-picker>
        ${s?p`<div class="hint">${s}</div>`:g}
      </div>`}_bindable(e,t,a,s){return!se(t)||Ke(t)?p`<div class=${a}>${s}</div>`:p`
      <div class="bindable ${a}">
        ${s}
        <ha-icon-button class="bind" data-key=${`${e}-bind`} .label=${"Follow an entity"} title="Follow an entity"
          @click=${()=>this._set(e,{entity:""})}>
          <ha-icon icon="mdi:link-variant"></ha-icon>
        </ha-icon-button>
      </div>`}_subPanel(e,t,a,s,n,r=l=>this._set(e,l)){return p`
      <lcards-form-section class="full binding" data-key=${e} header=${a} icon=${t} nested outlined ?expanded=${true}>
        <ha-icon-button slot="header-icons" data-key=${`${e}-unbind`} .label=${s} title=${s}
          @click=${l=>{l.stopPropagation(),r(void 0)}}>
          <ha-icon icon="mdi:link-variant-off"></ha-icon>
        </ha-icon-button>
        <div class="sub-body">${n}</div>
      </lcards-form-section>`}_binding(e,t,a,s,n,r,l=o=>this._set(e,o)){const o=se(t)?.properties??{},d=a!=="text"&&a!=="boolean",u=c(w=>{const x={...s,...w};for(const k of Object.keys(x))x[k]===void 0&&delete x[k];l(x)},"set"),m=c((w,x,k)=>p`
      <div class="row">
        ${[0,1].map(B=>this._selector(`${e}~${w}${B}`,{number:{mode:"box",step:"any"}},Array.isArray(s[w])?s[w][B]:void 0,x[B],k[B],"",he=>{const Fe=Array.isArray(s[w])?[...s[w]]:[void 0,void 0];Fe[B]=F(he),u({[w]:Fe.every(Ve=>Ve===void 0)?void 0:Fe.map(Ve=>Ve??0)})}))}
      </div>`,"pair"),h=a==="color",f=h?"Back to a colour":a==="choice"||a==="boolean"?"Back to a fixed value":"Back to a number",b=h||d&&!!o.active,y=c(w=>h?w!=="entity"&&w!=="attribute":w==="default"||!Ui.includes(w),"isState"),_=!h&&Object.keys(s).some(w=>w!=="default"&&y(w)),S=["input","output","clamp"],A=S.some(w=>s[w]!==void 0),O=!b||h?"range":_?"state":this._bindModes.get(e)??"range",v=c(w=>{if(w===O)return;this._bindModes.set(e,w);const x=Object.fromEntries(Object.entries(s).filter(([k])=>w==="state"?!S.includes(k):!y(k)||k==="default"));JSON.stringify(x)===JSON.stringify(s)?this.requestUpdate():l(x)},"setMode"),P=!h&&b?p`
      <div class="pills full" data-key=${`${e}~mode`}>
        <wa-button-group childSelector="ha-button">
          <ha-button size="s" variant="brand" data-value="range" .appearance=${O==="range"?"accent":"filled"} @click=${()=>v("range")}>Range</ha-button>
          <ha-button size="s" variant="brand" data-value="state" .appearance=${O==="state"?"accent":"filled"} @click=${()=>v("state")}>By state</ha-button>
        </wa-button-group>
      </div>`:g,L=b?p`
      <lcards-color-section-v2 class="full" data-key=${`${e}~states`}
        .editor=${{hass:this.hass,config:{entity:s.entity},_getConfigValue:c(()=>Object.fromEntries(Object.entries(s).filter(([w])=>y(w))),"_getConfigValue"),_setConfigValue:c((w,x)=>l({...Object.fromEntries(Object.entries(s).filter(([k])=>!y(k))),...x}),"_setConfigValue")}}
        basePath="states" .entityId=${s.entity||""} .valueKind=${h?"color":"number"}
        header=${h?"Colour by state":`${n} by state`}
        description=${h?"The first state that matches gives the colour; none: the entity's own colour (attribute: rgb_color on a light), else Default.":`The first state that matches gives the ${n.toLowerCase()}; Default when none does.${A?" The range in YAML (input, output) applies when no state matches.":""}`}
        .suggestedStates=${["default","active","inactive","unavailable","zero","non_zero"]}
        ?allowCustomStates=${true} ?expanded=${true}>
      </lcards-color-section-v2>`:g;return this._subPanel(e,"mdi:link-variant",`${n}: follows an entity`,f,p`
      ${this._selector(`${e}~entity`,{entity:{}},s.entity||void 0,"Entity",h?"":r,"",w=>u({entity:w||"",attribute:void 0}))}
      ${o.attribute?this._attribute(e,s,u):g}
      ${h?L:g}
      ${P}
      ${d&&!h&&O==="range"?p`
        ${o.input?m("input",["Entity low","Entity high"],["Default: its min (else 0)","Default: its max (else 100)"]):g}
        ${o.output?m("output",[`${n} at entity low`,`${n} at entity high`],["Both empty: the entity's own number","Held at the ends outside the entity range"]):g}
        ${o.clamp?this._selector(`${e}~clamp`,{boolean:{}},s.clamp!==false,"Clamp","Off: values past the entity range carry on past the ends.","",w=>u({clamp:w?void 0:false})):g}
        ${o.default?this._selector(`${e}~default`,{number:{mode:"box",step:"any"}},s.default,`${n} with no value`,"While the entity has no number (unavailable). Read by its state alone, on, playing or home is the entity high and off the entity low.","",w=>u({default:F(w)})):g}`:g}
      ${!h&&b&&O==="state"?L:g}
      ${d&&o.smooth?this._selector(`${e}~smooth`,{number:{mode:"box",min:0,step:50}},s.smooth,"Smooth (ms)","opacity, radius, size and spin ease over this; default 600, 0 steps.","",w=>u({smooth:F(w)})):g}`,l)}_templateField(e,t,a,s=r=>this._set(e,r),n="Back to a number"){return this._subPanel(e,"mdi:code-braces",`${a}: a template`,n,this._selector(`${e}~template`,{text:{multiline:true}},t,"","JavaScript [[[ ]]], Jinja2 {{ }} or a {entity.state} token.","",r=>s(r||void 0)),s)}_tour(e,t,a,s){const n=Array.isArray(t.views)?t.views:[],r=this.choices?.[e]??[],l=c(h=>{const f={...t,...h};for(const b of Object.keys(f))f[b]===void 0&&delete f[b];this._set(e,f)},"set"),o=c(h=>l({views:h.length?h:void 0}),"setStops"),d=c((h,f)=>o(n.map((b,y)=>y===h?f:b)),"setStop"),u=c(h=>typeof h=="string"?h:String(h?.view??""),"viewOf"),m=r.map(h=>({value:h,label:h}));return p`
      <lcards-form-section class="full binding" data-key=${e} header=${`${a}: a guided tour`} icon="mdi:map-marker-path" nested outlined ?expanded=${true}>
        <ha-icon-button slot="header-icons" data-key=${`${e}-unbind`} .label=${"Back to one view"} title="Back to one view"
          @click=${h=>{h.stopPropagation(),this._set(e,u(n[0])||void 0)}}>
          <ha-icon icon="mdi:link-variant-off"></ha-icon>
        </ha-icon-button>
        <div class="sub-body">
        ${this._selector(`${e}~entity`,{entity:{}},t.entity||void 0,"Entity","An input_number picks the nth stop (from 0); an input_select names the view. "+s,"",h=>l({entity:h||"",attribute:void 0}))}
        ${this._attribute(e,t,l)}
        <span class="field-label">Stops</span>
        ${n.length?g:p`<div class="hint">No stops: the entity's state names the view (an input_select of view names).</div>`}
        ${n.map((h,f)=>{const b=z(h);return p`
            <div class="stop" data-key=${`${e}~stop${f}`}>
              <div>
                ${this._selector(`${e}~view${f}`,{select:{mode:"dropdown",options:m,custom_value:true}},u(h),`${f}`,"","",y=>d(f,b?{...h,view:y||""}:y||""))}
                ${b?p`
                  ${this._date(`${e}~date${f}`,h.date,"Date there","",y=>d(f,We(h,"date",y)))}
                  ${this._rate(`${e}~rate${f}`,h.rate,"Rate there","",y=>d(f,We(h,"rate",y)))}`:g}
              </div>
              <ha-icon-button .label=${b?"Leave the clock as it is":"Set the clock here"} title=${b?"Leave the clock as it is":"Set the clock here"}
                @click=${()=>d(f,b?u(h):{view:u(h)})}>
                <ha-icon icon=${b?"mdi:clock-remove-outline":"mdi:clock-outline"}></ha-icon>
              </ha-icon-button>
              <ha-icon-button .label=${"Move up"} ?disabled=${f===0}
                @click=${()=>{const y=[...n];[y[f-1],y[f]]=[y[f],y[f-1]],o(y)}}>
                <ha-icon icon="mdi:arrow-up"></ha-icon>
              </ha-icon-button>
              <ha-icon-button .label=${"Remove"} @click=${()=>o(n.filter((y,_)=>_!==f))}><ha-icon icon="mdi:close"></ha-icon></ha-icon-button>
            </div>`})}
        <div class="list-actions">
          <ha-button appearance="plain" size="s" data-key=${`${e}~add`} @click=${()=>o([...n,r[n.length]??r[0]??""])}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon> Add stop
          </ha-button>
        </div>
        </div>
      </lcards-form-section>`}_attribute(e,t,a){if(!t.entity)return g;if(String(t.entity).startsWith("light.")){const s=Object.keys(this.hass?.states?.[t.entity]?.attributes??{}).sort();s.includes("brightness")||s.push("brightness");const n=[{value:"",label:"(Use entity state)"}];for(const r of s)n.push({value:r,label:r==="brightness"?"brightness (0 to 255)":r}),r==="brightness"&&n.push({value:"brightness_pct",label:"brightness_pct (0 to 100 %, 0 while off)"});return this._selector(`${e}~attribute`,{select:{mode:"dropdown",options:n,custom_value:true}},t.attribute??"","Attribute (optional)","Leave empty to read the state (on and off). brightness_pct reads the brightness as 0 to 100 %.","",r=>a({attribute:r||void 0}))}return this._selector(`${e}~attribute`,{attribute:{entity_id:t.entity}},t.attribute??"","Attribute (optional)","Leave empty to read the state.","",s=>a({attribute:s||void 0}))}_range(e,t,a,s,n){const r=La(t),l=Zt(t.description,2),o=Array.isArray(t.default)?t.default:[r.minimum,r.maximum],d=Array.isArray(a)?a:o,u=c((m,h)=>{const f=[0,1].map(b=>b===m?F(h)??o[b]:typeof d[b]=="number"?d[b]:o[b]);this._set(e,f[0]===o[0]&&f[1]===o[1]?void 0:f)},"change");return p`
      <div class="full" data-key=${e}>
        <span class="field-label">${s}</span>
        <div class="row">
          ${l.map((m,h)=>p`
            <ha-selector data-key=${`${e}~${h}`} .hass=${this.hass} .selector=${{number:{mode:"slider",min:r.minimum,max:r.maximum,step:"any"}}}
              .value=${typeof d[h]=="number"?d[h]:o[h]} .label=${m.charAt(0).toUpperCase()+m.slice(1)} .required=${false}
              @value-changed=${f=>{f.stopPropagation(),u(h,f.detail.value)}}>
            </ha-selector>`)}
        </div>
        ${n?p`<div class="hint">${n}</div>`:g}
      </div>`}_shape(e,t,a,s,n){const r=String(this.value?.type??""),l=t.enumDescriptions??{},o=a??t.default;return p`
      <div class="full" data-key=${e}>
        <span class="field-label" id="shape-${e}">${s}</span>
        <div class="shape-picker" role="radiogroup" aria-labelledby="shape-${e}">
          ${t.enum.map(d=>p`
            <button type="button" class="shape-tile" role="radio" data-shape=${d} aria-checked=${d===o?"true":"false"}
              title=${l[d]??d} @click=${()=>this._set(e,d===t.default?void 0:d)}>
              <span class="shape-picture"><img src=${Rn(r,d)} alt="" loading="lazy"
                @error=${u=>{u.target.hidden=true}}></span>
              <span>${d}</span>
            </button>`)}
        </div>
        ${n?p`<div class="hint">${n}</div>`:g}
      </div>`}_rate(e,t,a,s,n){const r=ir(t),l=!("preset"in r)||this._customRates.has(e),o=l?Ni(t):{amount:0,unit:"d"},d=[...la.map(u=>({value:u.value,label:u.label})),{value:st,label:"Custom"}];return p`
      <div class="stack" data-key=${e}>
        <ha-selector data-key=${`${e}~preset`} .hass=${this.hass} .selector=${{select:{mode:"dropdown",options:d}}}
          .value=${l||!("preset"in r)?st:r.preset} .label=${a} .required=${false}
          @value-changed=${u=>{u.stopPropagation();const m=u.detail.value,h=new Set(this._customRates);if(m===st){h.add(e),this._customRates=h;const f=Ni(t);n(nt(f.amount,f.unit))}else h.delete(e),this._customRates=h,n(ar(m??"live"))}}>
        </ha-selector>
        ${l?p`
          <div class="row">
            ${this._selector(`${e}~amount`,{number:{mode:"box",step:"any"}},o.amount,"Amount","Negative runs backward.","",u=>n(nt(F(u),o.unit)))}
            ${this._selector(`${e}~unit`,{select:{mode:"dropdown",options:oa.map(([u,m])=>({value:u,label:`${m}s a second`}))}},o.unit,"Unit","","",u=>n(nt(o.amount,u||"d")))}
          </div>`:g}
        <div class="hint">The scene's date moves on by this much each real second. Live keeps it on the real date and time; Paused holds it.</div>
      </div>`}_date(e,t,a,s,n){const r=ca(t);return p`
      <div class="stack" data-key=${e}>
        <span class="field-label">${a}</span>
        <div class="pills">
          <wa-button-group childSelector="ha-button">
            <ha-button size="s" variant="brand" data-value="now" .appearance=${r?"accent":"filled"} @click=${()=>n(void 0)}>Now</ha-button>
            <ha-button size="s" variant="brand" data-value="date" .appearance=${r?"filled":"accent"}
              @click=${()=>{r&&n(sr())}}>Date and time</ha-button>
          </wa-button-group>
        </div>
        ${r?g:this._selector(`${e}~datetime`,{datetime:{}},zi(t),"","","",l=>n(l&&l===zi(t)?t:l||void 0))}
        ${s?p`<div class="hint">${s}</div>`:g}
      </div>`}_boolOrList(e,t,a,s){const n=t===true||Array.isArray(t),r=Array.isArray(t)?t.map(String):[],l=[...new Set([...this.systemIds,...r])];return p`
      <div class="full">
        ${this._selector(`${e}-on`,{boolean:{}},n,a,s,"",o=>this._set(e,o?r.length?r:true:void 0))}
        ${n&&l.length?this._selector(`${e}~list`,{select:{multiple:true,options:l.map(o=>({value:o,label:o}))}},r,"Only in these systems","None picked: every system.","",o=>this._set(e,Array.isArray(o)&&o.length?o:true)):g}
      </div>`}_pills(e,t,a,s,n,r,l){const o=n??t.default;return p`
      <div class="full" data-key=${e}>
        <span class="field-label">${r}</span>
        <div class="pills">
          <wa-button-group childSelector="ha-button">
            ${a.map(d=>p`
              <ha-button size="s" variant="brand" data-value=${d} .appearance=${o===d?"accent":"filled"} title=${s[d]??d}
                @click=${()=>this._set(e,d===t.default?void 0:d)}>
                ${d.charAt(0).toUpperCase()+d.slice(1)}
              </ha-button>`)}
          </wa-button-group>
          ${se(t)?p`
            <ha-icon-button class="bind" data-key=${`${e}-bind`} .label=${"Follow an entity"} title="Follow an entity"
              @click=${()=>this._set(e,{entity:""})}>
              <ha-icon icon="mdi:link-variant"></ha-icon>
            </ha-icon-button>`:g}
        </div>
        ${l?p`<div class="hint">${l}</div>`:g}
      </div>`}_selector(e,t,a,s,n,r,l){return p`
      <ha-selector class=${r} data-key=${e} .hass=${this.hass} .selector=${t} .value=${a} .label=${s}
        .helper=${n} .required=${false}
        @value-changed=${o=>{o.stopPropagation();const d=l(o.detail.value);!e.includes("~")&&!e.endsWith("-on")&&!e.endsWith("-n")&&this._set(e,d)}}>
      </ha-selector>`}_tuple(e,t,a,s,n,r){const l=Za(t),o=Zt(t.description??t.oneOf?.find(b=>b.description)?.description,l),d=Array.isArray(a)?a:typeof a=="number"?[a]:[],u=Ra(t),m=c(b=>J(b)||Y(b)?b:F(b),"keep"),h=c((b,y)=>{const _=Array.from({length:l},(A,O)=>m(O===b?y:d[O]));if(_.every(A=>A===void 0))return this._set(e,void 0);if(r==="numberOrTuple"&&_.slice(1).every(A=>A===void 0)&&typeof _[0]=="number")return this._set(e,_[0]);const S=_.find(A=>typeof A=="number")??0;this._set(e,_.map(A=>A===void 0?r==="numberOrTuple"?S:0:A))},"change"),f=o.map((b,y)=>J(d[y])||Y(d[y]));return p`
      <div class="full" data-key=${e}>
        <span class="field-label">${s}</span>
        <div class="row">
          ${o.map((b,y)=>f[y]?p`
            <div class="side-bound" data-side=${y}>${b}: ${J(d[y])?"follows an entity":"a template"}</div>`:p`
            <div class=${u?"bindable":""}>
              <ha-selector .hass=${this.hass} .selector=${{number:{mode:"box",step:"any"}}} .value=${d[y]} .label=${b} .required=${false}
                @value-changed=${_=>{_.stopPropagation(),h(y,_.detail.value)}}>
              </ha-selector>
              ${u?p`
                <ha-icon-button class="bind" data-key=${`${e}-${y}-bind`} .label=${`${b}: follow an entity`} title=${`${b}: follow an entity`}
                  @click=${()=>h(y,{entity:""})}>
                  <ha-icon icon="mdi:link-variant"></ha-icon>
                </ha-icon-button>`:g}
            </div>`)}
        </div>
        ${n?p`<div class="hint">${n}${r==="numberOrTuple"?" Fill only the first box for one number.":""}${u?" Each side can follow an entity of its own (its link button).":""}</div>`:g}
        ${u?o.map((b,y)=>{if(!f[y])return g;const _=c(S=>h(y,S===void 0?Number(d[y]?.output?.[0])||0:S),"put");return J(d[y])?this._binding(`${e}~${y}`,u,"number",d[y],`${s} ${b}`,"",_):this._templateField(`${e}~${y}`,d[y],`${s} ${b}`,_)}):g}
      </div>`}_pointRef(e,t,a,s){const n=Array.isArray(a),r=[{value:"",label:"(None)"},...this.pointIds.map(l=>({value:l,label:l})),{value:rt,label:"Coordinates [x, y, z]"}];return p`
      <div class="full">
        <ha-selector .hass=${this.hass} .selector=${{select:{mode:"dropdown",options:r,custom_value:true}}}
          .value=${n?rt:a??""} .label=${e} .helper=${t} .required=${false}
          @value-changed=${l=>{l.stopPropagation();const o=l.detail.value;s(o===rt?n?a:[0,0,0]:o||void 0)}}>
        </ha-selector>
        ${n?p`
          <div class="row">
            ${["x","y","z"].map((l,o)=>p`
              <ha-selector .hass=${this.hass} .selector=${{number:{mode:"box",step:"any"}}} .value=${a[o]} .label=${l} .required=${false}
                @value-changed=${d=>{d.stopPropagation();const u=[...a];u[o]=F(d.detail.value)??0,s(u)}}>
              </ha-selector>`)}
          </div>`:g}
      </div>`}_pointList(e,t,a,s){const n=Array.isArray(s)?s:[],r=c(l=>this._set(e,l),"set");return p`
      <div class="full" data-key=${e}>
        <span class="field-label">${t}</span>
        ${n.map((l,o)=>p`
          <div class="list-item">
            ${this._pointRef(`${o+1}`,"",l,d=>r(n.map((u,m)=>m===o?d:u).filter(u=>!Pe(u))))}
            <ha-icon-button .label=${"Remove"} @click=${()=>r(n.filter((d,u)=>u!==o))}><ha-icon icon="mdi:close"></ha-icon></ha-icon-button>
          </div>`)}
        <div class="list-actions">
          <ha-button appearance="plain" size="s" @click=${()=>r([...n,this.pointIds[0]??[0,0,0]])}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon> Add point
          </ha-button>
        </div>
        ${a?p`<div class="hint">${a}</div>`:g}
      </div>`}_nested(e,t){const a=ue(t,e),s=this._get(e),n=Ae(e),r=Ge(t.description);if(a==="object")return p`
        <lcards-form-section data-key=${e} header=${n} description=${r} secondary=${ne(s).length?"follows an entity":""}
          icon=${te(e,a)} nested outlined ?expanded=${ne(s).length>0}>
          ${this._sub(t.properties,z(s)?s:{},m=>this._set(e,m))}
        </lcards-form-section>`;if(a==="textDefault"){const m=Ct({hass:this.hass,schema:t,value:z(s)?s:{},onChange:c(h=>this._set(e,h),"onChange")});return p`
        <lcards-form-section data-key=${e} header=${n} description=${r} icon=${te(e,a)} nested outlined
          ?expanded=${z(s)&&Object.keys(s).length>0}>
          <lcards-text-field-editor .editor=${m} .config=${m.config} basePath="default"></lcards-text-field-editor>
        </lcards-form-section>`}if(a==="boolOrObject"){const m=ut(t),h=s===true||z(s);return p`
        <lcards-form-section data-key=${e} header=${n} description=${r} secondary=${h?"":"off"} icon=${te(e,a)} nested outlined ?expanded=${h}>
          <ha-switch slot="header-icons" data-key=${`${e}-on`} .checked=${h} title=${h?`Turn ${n.toLowerCase()} off`:`Turn ${n.toLowerCase()} on`}
            @click=${f=>f.stopPropagation()}
            @change=${f=>this._set(e,f.target.checked?true:void 0)}>
          </ha-switch>
          ${h?this._sub(m.properties,z(s)?s:{},f=>this._set(e,Pe(f)?true:f)):p`<div class="hint">Off. Turn it on with the switch to set it up.</div>`}
        </lcards-form-section>`}if(a==="valueOrObject"){const m=ut(t),h=Qa(t),f=z(s)?s:s===void 0?{}:{[h]:s},b=c(y=>this._set(e,Pe(y)?void 0:z(y)&&Object.keys(y).length===1&&y[h]!==void 0?y[h]:y),"set");return p`
        <lcards-form-section data-key=${e} header=${n} description=${r} icon=${te(e,a)} nested outlined ?expanded=${s!==void 0}>
          ${this._sub(m.properties,f,b)}
        </lcards-form-section>`}const l=Array.isArray(s)?s:[],o=t.items,d=Array.isArray(o.required)&&o.required.includes("type")&&Array.isArray(o.properties?.type?.enum)?"type":null,u=c(m=>this._set(e,m),"set");return p`
      <lcards-form-section data-key=${e} header=${n} description=${r} secondary=${l.length?`${l.length}`:""} icon=${te(e,a)} nested outlined ?expanded=${l.length>0}>
        ${l.map((m,h)=>p`
          <lcards-form-section header=${`${h+1}${d&&m?.[d]?` · ${m[d]}`:""}`}
            secondary=${ne(m).length?"follows an entity":""} icon=${te(e,"item")} nested outlined ?expanded=${ne(m).length>0}>
            <ha-icon-button slot="header-icons" .label=${"Move up"} ?disabled=${h===0}
              @click=${f=>{f.stopPropagation();const b=[...l];[b[h-1],b[h]]=[b[h],b[h-1]],u(b)}}>
              <ha-icon icon="mdi:arrow-up"></ha-icon>
            </ha-icon-button>
            <ha-icon-button slot="header-icons" .label=${"Remove"}
              @click=${f=>{f.stopPropagation(),u(l.filter((b,y)=>y!==h))}}>
              <ha-icon icon="mdi:delete"></ha-icon>
            </ha-icon-button>
            ${this._sub(o.properties,z(m)?m:{},f=>u(l.map((b,y)=>y===h?f:b)))}
          </lcards-form-section>`)}
        <div class="list-actions">
          <ha-button appearance="plain" size="s"
            @click=${()=>u([...l,d?{[d]:o.properties.type.enum[0]}:{}])}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon> Add
          </ha-button>
        </div>
      </lcards-form-section>`}_sub(e,t,a){return p`
      <lcards-astro-schema-form .hass=${this.hass} .schema=${e} .value=${t} .pointIds=${this.pointIds}
        .units=${this.units} .systemIds=${this.systemIds}
        @form-changed=${s=>{s.stopPropagation(),a(s.detail.value)}}>
      </lcards-astro-schema-form>`}_yaml(e,t){const a=this._get(e),s=this._open.has(e)||false;return p`
      <lcards-form-section data-key=${e} header=${Ae(e)} description=${Ge(t.description)}
        secondary=${a===void 0?"":"set"} icon="mdi:code-braces" nested outlined ?expanded=${s}
        @expanded-changed=${n=>{const r=new Set(this._open);n.detail.expanded?r.add(e):r.delete(e),this._open=r}}>
        ${s?p`
          <lcards-yaml-editor .hass=${this.hass} .schema=${t} .value=${a===void 0?"":Yi(a)}
            @value-changed=${n=>{n.stopPropagation();const r=String(n.detail.value??"").trim();if(!r)return this._set(e,void 0);try{this._set(e,Pa(r))}catch{}}}>
          </lcards-yaml-editor>`:g}
      </lcards-form-section>`}};c(It,"LCARdSAstroSchemaForm");let $t=It;customElements.get("lcards-astro-schema-form")||customElements.define("lcards-astro-schema-form",$t);const q={xyz:{label:"x, y, z",inputs:["x","y","z"],pick:true,value:[0,0,0]},polar:{label:"Distance and bearing",inputs:["Distance","Bearing (°)"],pick:true,value:[0,0]},latlon:{label:"Latitude and longitude (a sphere)",inputs:["Latitude (°)","Longitude (°)"],host:"sphere",pick:true,value:[0,0]},altaz:{label:"Azimuth and altitude (a dome)",inputs:["Azimuth (°)","Altitude (°)"],host:"dome",pick:true,value:[0,30]},sky:{label:"Sun or moon (a dome)",host:"dome",value:"sun"},body:{label:"A real Solar System body (scene date)",value:"earth"},satellite:{label:"A real Earth satellite (an Earth sphere)",host:"sphere",value:"iss"},at:{label:"At another point",value:""},cell:{label:"Sector map cell (a plane grid)",host:"plane",pick:true,value:""},part:{label:"A part of a model",host:"model",value:""}},cr=[{value:"tap",label:"On tap (opens with a tap on the point)"},{value:"always",label:"Always"}],Ci=c(i=>i==="moon"?"Moon (Luna)":i.charAt(0).toUpperCase()+i.slice(1),"bodyLabel"),dr=["polar","latlon","altaz","sky"],ot=c(i=>Object.fromEntries(Object.entries(i).filter(([e,t])=>t!=null&&t!==""&&(!(typeof t=="object"&&!Array.isArray(t)&&Object.keys(t).length===0)||Tt.includes(e)))),"prune"),lt=c(i=>i?.part!==void 0?"part":Tt.find(e=>i?.[e]!==void 0)??null,"formOf"),hr=c(i=>{if(i?.type==="sphere")return"sphere";if(i?.type==="model")return"model";if(i?.type!=="grid")return null;const e=i.shape??"plane";return["dome","sphere","plane"].includes(e)?e:null},"hostKind"),Ii=c((i,e)=>{const t={...i};for(const a of Tt)delete t[a];return delete t.part,delete t.center,delete t.heights,t[e]=structuredClone(q[e]?.value??null),t},"withForm"),ur=c(i=>{const e=typeof i?.src=="string"?i.src:"";if(!e.startsWith("builtin:"))return null;try{const t=window.lcards?.core?.assetManager?.getRegistry?.("model")?.assets?.get(e.slice(8))?.metadata?.parts;return Array.isArray(t)?t:null}catch{return null}},"builtinParts");let pr=0;const mr=Q.properties.points.items.properties,fr=[{header:"Visibility and distance",icon:"mdi:map-marker-distance",description:"When the label and marker show",keys:["visible","opacity","fade","min_distance","max_distance","hide_in_systems","look","below_horizon"]},{header:"Label placement",icon:"mdi:layers-outline",description:"Which label wins when two overlap, and standing off a model at the point",keys:["priority","overlap","leader"]},{header:"Actions and tags",icon:"mdi:gesture-tap",description:"Tap and hold, the view a fly-to lands on, and tags for rules",keys:["tap_action","hold_action","view","tags"]}];function br(i){if(!i||typeof i!="object")return i||void 0;const e=Object.fromEntries(Object.entries(i).filter(([,a])=>a!=null&&a!=="")),t=Object.keys(e);if(t.length)return t.length===1&&t[0]==="default"?e.default:e}c(br,"colorOf");function Mi(i,e,t){const a=Array.isArray(i)?[...i]:[0,0];return a[e]=t??0,a[0]||a[1]?a.map(s=>s??0):void 0}c(Mi,"offsetOf");const Mt=class Mt2 extends _e{static get properties(){return{hass:{type:Object},config:{type:Object},preview:{attribute:false},takenIds:{attribute:false},selected:{type:String},_expanded:{type:Number,state:true},_picking:{type:String,state:true},_parts:{type:Object,state:true}}}static get styles(){return le`
      :host { display: block; }
      .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--ha-space-2); }
      .header h3 { margin: 0; }
      .point { margin-bottom: var(--ha-space-2); }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--ha-space-2); }
      .grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: var(--ha-space-2); }
      .full { grid-column: 1 / -1; }
      .pick-row { display: flex; align-items: center; gap: var(--ha-space-2); grid-column: 1 / -1; }
      .hint { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
      .empty { padding: var(--ha-space-4); text-align: center; color: var(--secondary-text-color); }
      .card-actions { display: flex; justify-content: flex-end; }
      .card-editor-host { margin-top: var(--ha-space-2); }
    `}constructor(){super(),this.hass=null,this.config={},this._expanded=-1,this.preview=null,this.takenIds=void 0,this.selected=null,this._picking="",this._pickSeq=0,this._parts={},this._partsAsked=new Set,this._partsTimers=[],this._pickerDialog=null}willUpdate(e){if(e.has("selected")&&this.selected){const t=this._points.findIndex(a=>String(a?.id)===this.selected);t>=0&&t!==this._expanded&&(this._expanded=t,this.updateComplete.then(()=>this.renderRoot.querySelector(`[data-index="${t}"]`)?.scrollIntoView({block:"nearest",behavior:"smooth"})))}}_toggle(e){this._expanded=this._expanded===e?-1:e;const t=this._expanded>=0?String(this._points[this._expanded]?.id??""):null;dt(this,"point-selected",{id:t})}disconnectedCallback(){this._partsTimers.forEach(clearTimeout),this._partsTimers=[],this._pickerDialog?.remove(),this._cancelPick(),super.disconnectedCallback()}get _points(){return Array.isArray(this.config?.points)?this.config.points:[]}_commit(e){dt(this,"points-changed",{value:e})}_patch(e,t){this._commit(this._points.map((a,s)=>s===e?ot({...a,...t}):a))}_replace(e,t){this._commit(this._points.map((a,s)=>s===e?ot(t):a))}_freshId(e="point"){const t=new Set([...this._points.map(s=>String(s?.id)),...this.takenIds??[]]);let a=1;for(;t.has(`${e}${a}`);)a++;return`${e}${a}`}_add(){const e=[...this._points,{id:this._freshId(),xyz:[0,0,0],marker:"dot",label:"NEW POINT"}];this._expanded=e.length-1,this._commit(e)}_duplicate(e){const t=this._points[e],a={...structuredClone(t),id:this._freshId(`${t?.id??"point"}_`)},s=[...this._points.slice(0,e+1),a,...this._points.slice(e+1)];this._expanded=e+1,this._commit(s)}_remove(e){this._commit(this._points.filter((t,a)=>a!==e))}_move(e,t){const a=[...this._points],s=e+t;s<0||s>=a.length||([a[e],a[s]]=[a[s],a[e]],this._expanded=s,this._commit(a))}async _pick(e){const t=lt(e),a=t?e[t]:void 0;if(!this.preview||!t||!q[t]?.pick||a&&typeof a=="object"&&!Array.isArray(a))return;this._cancelPick();const s=String(e.id),n=++pr;this._pickSeq=n,this._picking=s;const r=await this.preview.pickPosition({pointId:s,form:t,object:e.object,label:e.label??e.text?.label?.content??s});if(this._pickSeq!==n||(this._picking="",r==null))return;const l=this._points.findIndex(o=>String(o?.id)===s);l<0||this._replace(l,{...Ii(this._points[l],t),[t]:r})}_cancelPick(){this._picking&&(this._pickSeq=0,this._picking="",this.preview?.cancelPick())}_partsFor(e){const t=(Array.isArray(this.config?.objects)?this.config.objects:[]).find(s=>s?.id===e);if(t?.type!=="model")return null;const a=ur(t)??this._parts[e];return a||(this._partsAsked.has(e)||(this._partsAsked.add(e),this._askParts(e,0)),null)}_askParts(e,t){const a=this.preview?.partNames?.(e);if(Array.isArray(a)){this._parts={...this._parts,[e]:a};return}t>=8||this._partsTimers.push(setTimeout(()=>{this.isConnected&&!this._parts[e]&&this._askParts(e,t+1)},1500))}_modelIds(){return(Array.isArray(this.config?.objects)?this.config.objects:[]).filter(e=>e?.type==="model"&&typeof e.id=="string").map(e=>e.id)}_setForm(e,t,a){const s=Ii(t,a);if(a==="part"){const n=this._modelIds(),r=n.includes(t.object)?t.object:n[0];s.object=r,s.part=r&&this._partsFor(r)?.[0]||"part"}this._replace(e,s)}_select(e,t,a,s,n={}){return p`
      <ha-selector .hass=${this.hass} .required=${false} .label=${e} .value=${t??""}
        .selector=${{select:{mode:"dropdown",options:a,...n}}}
        @value-changed=${r=>s(r.detail.value)}>
      </ha-selector>
    `}_text(e,t,a,s=""){return p`
      <ha-selector .hass=${this.hass} .required=${false} .label=${e} .value=${t??""} .helper=${s}
        .selector=${{text:{}}}
        @value-changed=${n=>a(n.detail.value===""?void 0:n.detail.value)}>
      </ha-selector>
    `}_number(e,t,a,s={}){return p`
      <ha-selector .hass=${this.hass} .required=${false} .label=${e} .value=${t??""}
        .selector=${{number:{mode:"box",step:"any",...s}}}
        @value-changed=${n=>{const r=n.detail.value;a(r===""||r===null||r===void 0||!Number.isFinite(Number(r))?void 0:Number(r))}}>
      </ha-selector>
    `}_objectOptions(e){return(Array.isArray(this.config?.objects)?this.config.objects:[]).filter(a=>a&&typeof a.id=="string"&&(!e||hr(a)===e)).map(a=>({value:a.id,label:`${a.id} (${a.type}${a.shape?` ${a.shape}`:""})`}))}_renderPlacement(e,t){const a=lt(e),s=a?q[a]:null,n=a?e[a]:void 0,r=n&&typeof n=="object"&&!Array.isArray(n),l=this._objectOptions(s?.host??null),o=this._picking===String(e.id);return p`
      <div class="grid">
        <div class="full">
          ${this._select("Placed by",a??"",Object.entries(q).filter(([d])=>d!=="part"||a==="part"||this._modelIds().length).map(([d,u])=>({value:d,label:u.label})),d=>d&&d!==a&&this._setForm(t,e,d))}
        </div>
        ${r?p`<div class="full hint">Position from ${n.entity??"the point's entity"} (edit the binding in YAML).</div>`:g}
        ${!r&&s?.inputs?p`
          <div class="full ${s.inputs.length===3?"grid3":"grid"}">
            ${s.inputs.map((d,u)=>this._number(d,Array.isArray(n)?n[u]:void 0,m=>{const h=Array.isArray(n)?[...n]:[...q[a].value];h[u]=m??0,this._patch(t,{[a]:h})}))}
          </div>`:g}
        ${a==="sky"?this._select("Body",n,wa.map(d=>({value:d,label:d})),d=>this._patch(t,{sky:d})):g}
        ${a==="body"?p`
          ${this._select("Body",n,Kt.map(d=>({value:d,label:Ci(d)})),d=>this._patch(t,{body:d}))}
          ${this._select("Measured from",e.center??"",[{value:"",label:"(The Sun)"},...Kt.filter(d=>d!=="sun").map(d=>({value:d,label:Ci(d)}))],d=>this._patch(t,{center:d||void 0}))}
          <div class="full hint">Where it is at the scene date (the card's clock), in the scene's or system's units (set units: km or au).</div>`:g}
        ${a==="satellite"?p`
          ${this._select("Satellite",String(n??""),va.map(d=>({value:d,label:d})),d=>d&&this._patch(t,{satellite:/^\d+$/.test(d)?Number(d):d}),{custom_value:true})}
          ${this._select("Heights",e.heights??"real",$a.map(d=>({value:d,label:d==="real"?"Real (to scale)":"Diagram (low orbits lifted)"})),d=>this._patch(t,{heights:d==="real"?void 0:d}))}
          <div class="full hint">Where it is at the scene date, round an Earth sphere (body: earth turns it as Earth turns). A built-in name or a NORAD number; give the point an entity with latitude and longitude for live fixes.</div>`:g}
        ${a==="at"?this._select("Point",n,this._points.filter(d=>d!==e&&d?.id!==void 0).map(d=>({value:String(d.id),label:String(d.id)})),d=>this._patch(t,{at:d})):g}
        ${a==="cell"?this._text("Cell",n,d=>this._patch(t,{cell:d}),"Such as AF3"):g}
        ${a==="part"?this._renderPart(e,t):g}
        ${a!=="at"&&a!=="body"?this._select(s?.host?"On object":"On object (optional)",e.object??"",[{value:"",label:"(None)"},...l],d=>this._patch(t,{object:d||void 0}),{custom_value:true}):g}
        ${a&&dr.includes(a)?this._number("Height above (alt)",e.alt,d=>this._patch(t,{alt:d})):g}
        ${s?.pick&&!r?p`
          <div class="pick-row">
            <ha-button appearance=${o?"filled":"outlined"} @click=${()=>o?this._cancelPick():this._pick(e)}>
              <ha-icon icon=${o?"mdi:close":"mdi:crosshairs-gps"} slot="start"></ha-icon>
              ${o?"Cancel pick":"Pick on preview"}
            </ha-button>
            <span class="hint">${o?"Tap the preview where the point goes.":"Then tap the preview where the point goes."}</span>
          </div>`:g}
      </div>
    `}_renderPart(e,t){const a=e.object?this._partsFor(e.object):null,s=Array.isArray(e.xyz)?e.xyz:void 0;return p`
      <div class="full">
        ${a?this._select("Part",e.part,a.map(n=>({value:n,label:n})),n=>n&&this._patch(t,{part:n}),{custom_value:true}):this._text("Part",e.part,n=>n&&this._patch(t,{part:n}),"The name of a node in the model file (the list fills in when the preview has loaded it)")}
      </div>
      <div class="full grid3">
        ${["Offset x","Offset y","Offset z"].map((n,r)=>this._number(n,s?.[r],l=>{const o=s?[...s]:[0,0,0];o[r]=l??0,this._patch(t,{xyz:o.every(d=>d===0)?void 0:o})}))}
      </div>
      <div class="full hint">The offset is in the part's own coordinates (the model file's units).</div>
    `}_childLovelace(){return{views:[{title:"Home",path:"home",cards:[]}]}}async _openCardPicker(e){if(!customElements.get("hui-card-picker")){ka({title:"Card picker not ready",message:'Home Assistant has not loaded its card picker yet. On any dashboard, select "Add card" once (you can cancel it), then come back and try again.'});return}this._pickerDialog?.remove();const t=document.createElement("ha-dialog");t.headerTitle="Select a card",this._pickerDialog=t,Ki(t,this),t.open=true,await t.updateComplete;const a=document.createElement("hui-card-picker");a.hass=this.hass,a.lovelace=this._childLovelace(),a.style.cssText="padding: var(--ha-space-6); display: block;",t.appendChild(a),await new Promise(s=>setTimeout(s,80)),a.requestUpdate?.(),a.addEventListener("config-changed",s=>{s.stopPropagation();const n=s.detail?.config;t.open=false,n&&e(JSON.parse(JSON.stringify(n)))}),Gi(t,s=>{s.stopPropagation(),t.remove(),this._pickerDialog===t&&(this._pickerDialog=null)})}_chooseCard(e){this._openCardPicker(t=>{const a=this._points[e];a&&this._patch(e,{card:{...a.card??{},card:t}})})}_onCardConfigChanged(e,t){t.stopPropagation();const a=t.detail?.config??t.detail?.value,s=this._points[e];!a?.type||!s?.card||this._patch(e,{card:{...s.card,card:a}})}_renderCard(e,t){const a=e.card&&typeof e.card=="object"?e.card:null,s=c(r=>this._patch(t,{card:ot({...a,...r})}),"patchPin");if(!a?.card)return p`
        <div class="pick-row">
          <ha-button appearance="outlined" @click=${()=>this._chooseCard(t)}>
            <ha-icon icon="mdi:card-plus-outline" slot="start"></ha-icon>
            Add card
          </ha-button>
          <span class="hint">Any Lovelace card, shown beside the point.</span>
        </div>
      `;const n=String(a.card.type??"card").replace("custom:","");return p`
      <div class="grid">
        ${this._select("Show",a.show??"tap",cr,r=>s({show:r==="tap"?void 0:r}))}
        <lcards-position-picker .value=${a.position??"center-right"} .label=${"Position"} .helper=${"Where the card sits round the point"}
          @value-changed=${r=>{r.stopPropagation(),s({position:r.detail.value==="center-right"?void 0:r.detail.value})}}>
        </lcards-position-picker>
        ${this._number("Width (px)",a.width,r=>s({width:r}),{min:80,max:1200})}
        ${this._number("Height (px)",a.height,r=>s({height:r}),{min:40})}
        ${this._number("Offset x (px)",a.offset?.[0],r=>s({offset:Mi(a.offset,0,r)}))}
        ${this._number("Offset y (px)",a.offset?.[1],r=>s({offset:Mi(a.offset,1,r)}))}
        <ha-selector .hass=${this.hass} .label=${"Leader line"} .value=${a.leader===true}
          .helper=${"A thin line from the point to the card, in the point's colour"}
          .selector=${{boolean:{}}}
          @value-changed=${r=>s({leader:r.detail.value||void 0})}>
        </ha-selector>
        <div class="card-actions">
          <ha-button appearance="plain" @click=${()=>this._chooseCard(t)}>
            <ha-icon icon="mdi:swap-horizontal" slot="start"></ha-icon>Change card
          </ha-button>
          <ha-button variant="danger" appearance="plain" @click=${()=>this._patch(t,{card:void 0})}>
            <ha-icon icon="mdi:delete-outline" slot="start"></ha-icon>Remove card
          </ha-button>
        </div>
      </div>
      ${customElements.get("hui-card-element-editor")?p`
          <div class="card-editor-host">
            <hui-card-element-editor
              .hass=${this.hass}
              .lovelace=${this._childLovelace()}
              .value=${a.card}
              @config-changed=${r=>this._onCardConfigChanged(t,r)}>
            </hui-card-element-editor>
          </div>`:p`<lcards-message type="info">Edit the ${n} card in YAML (Home Assistant's card editor is not loaded here).</lcards-message>`}
    `}_renderLabel(e,t){const a=Object.keys(this.config?.labels?.styles??{}),s=Ct({hass:this.hass,schema:Q.properties.points.items,value:e,onChange:c(r=>this._patch(t,{text:r.text}),"onChange")}),n=e.color;return p`
      <div class="grid">
        <div class="full">${this._text("Label",e.label,r=>this._patch(t,{label:r}),"Templates work here; leave empty for a marker only")}</div>
        ${this._select("Style",e.style??"",[{value:"",label:"(Default: minor)"},...[...xa,...a].map(r=>({value:r,label:r}))],r=>this._patch(t,{style:r||void 0}))}
        ${this._select("Marker",e.marker??"",[{value:"",label:"(None)"},...Sa.filter(r=>r!=="none").map(r=>({value:r,label:r}))],r=>this._patch(t,{marker:r||void 0}))}
        <ha-selector class="full" .hass=${this.hass} .required=${false} .label=${"Entity"} .value=${e.entity??""}
          .helper=${"Label templates read it; state colours and more-info follow it"}
          .selector=${{entity:{}}}
          @value-changed=${r=>this._patch(t,{entity:r.detail.value||void 0})}>
        </ha-selector>
        <div class="full">
          ${n&&typeof n=="object"||e.entity?p`<lcards-color-section-v2
                .editor=${{hass:this.hass,config:{entity:e.entity},_getConfigValue:c(()=>n&&typeof n=="object"?n:n?{default:n}:{},"_getConfigValue"),_setConfigValue:c((r,l)=>this._patch(t,{color:br(l)}),"_setConfigValue")}}
                basePath="color" .entityId=${e.entity||""}
                header="Colour" description="The marker, and the default for the label text. By the point's entity state, else Default."
                .suggestedStates=${["default","active","inactive","unavailable"]}
                ?allowCustomStates=${true} ?expanded=${true}>
              </lcards-color-section-v2>`:p`<lcards-color-picker .hass=${this.hass} .value=${n??""} .showPreview=${true}
                @value-changed=${r=>this._patch(t,{color:r.detail.value||void 0})}>
              </lcards-color-picker>`}
        </div>
      </div>
      <lcards-form-section header="Label text" description="Position round the point, font, size, colours and background (over its style)" icon="mdi:format-text" nested outlined>
        <lcards-text-field-editor .editor=${s} .config=${s.config} basePath="text.label" .omit=${["content"]}
          .suggestedStates=${["default","active","inactive","unavailable","selected"]}>
        </lcards-text-field-editor>
      </lcards-form-section>
    `}_renderPoint(e,t,a){const s=lt(e),n=String(e?.id??`Point ${t+1}`),r=s?e[s]:void 0,l=!!(s&&q[s]?.pick&&!(r&&typeof r=="object"&&!Array.isArray(r)));return p`
      <lcards-form-section class="point" header=${n} data-index=${t}
        secondary=${[e.label,s?q[s]?.label:"no position"].filter(Boolean).join(" · ")}
        icon="mdi:map-marker"
        ?expanded=${this._expanded===t}
        @expanded-changed=${o=>{o.detail.expanded!==(this._expanded===t)&&this._toggle(t)}}
        outlined>
        ${l?p`
          <ha-icon-button slot="header-icons" .label=${"Pick on preview"}
            @click=${o=>{o.stopPropagation(),this._pick(e)}}>
            <ha-icon icon="mdi:crosshairs-gps"></ha-icon>
          </ha-icon-button>`:g}
        <ha-icon-button slot="header-icons" .label=${"Move up"} ?disabled=${t===0}
          @click=${o=>{o.stopPropagation(),this._move(t,-1)}}>
          <ha-icon icon="mdi:arrow-up"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Move down"} ?disabled=${t===a-1}
          @click=${o=>{o.stopPropagation(),this._move(t,1)}}>
          <ha-icon icon="mdi:arrow-down"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Duplicate"}
          @click=${o=>{o.stopPropagation(),this._duplicate(t)}}>
          <ha-icon icon="mdi:content-copy"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Remove point"}
          @click=${o=>{o.stopPropagation(),this._remove(t)}}>
          <ha-icon icon="mdi:delete"></ha-icon>
        </ha-icon-button>

        ${s?g:p`<lcards-message type="warning">This point has no position: choose how it is placed.</lcards-message>`}
        <div class="grid">
          <div class="full">${this._text("Id",e.id,o=>o&&this._patch(t,{id:o}),"Paths, views and rules refer to it by this name")}</div>
        </div>
        <lcards-form-section header="Position" icon="mdi:axis-arrow" nested outlined ?expanded=${true}>
          ${this._renderPlacement(e,t)}
        </lcards-form-section>
        <lcards-form-section header="Label and marker" icon="mdi:label-outline" nested outlined ?expanded=${true}>
          ${this._renderLabel(e,t)}
        </lcards-form-section>
        <lcards-form-section header="Card" description="A Lovelace card pinned to the point" icon="mdi:card-text-outline" nested outlined
          ?expanded=${!!e.card}>
          ${this._renderCard(e,t)}
        </lcards-form-section>
        ${fr.map(o=>p`
          <lcards-form-section header=${o.header} description=${o.description} icon=${o.icon} nested outlined
            ?expanded=${o.keys.some(d=>e[d]!==void 0)}>
            <lcards-astro-schema-form .hass=${this.hass} .schema=${mr} .keys=${o.keys} .value=${e}
              .pointIds=${this._points.map(d=>d?.id).filter(Boolean)} .units=${this.config?.units??""}
              @form-changed=${d=>{d.stopPropagation(),this._replace(t,d.detail.value)}}>
            </lcards-astro-schema-form>
          </lcards-form-section>`)}
      </lcards-form-section>
    `}render(){const e=this._points;return p`
      <div class="header">
        <h3>Points</h3>
        <ha-button @click=${this._add}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          Add point
        </ha-button>
      </div>
      ${e.length?e.map((t,a)=>this._renderPoint(t,a,e.length)):p`<div class="empty">No points yet. Add one to label a place on the scene.</div>`}
    `}};c(Mt,"LCARdSAstroPointsEditor");let kt=Mt;customElements.get("lcards-astro-points-editor")||customElements.define("lcards-astro-points-editor",kt);const Li=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj$1"),Ri=["default","active","inactive","unavailable","selected"];function Di(i,e){const t=[];return i.font_size!==void 0&&t.push(typeof i.font_size=="number"?`${i.font_size} px`:String(i.font_size)),i.priority!==void 0&&t.push(`priority ${i.priority}`),e&&t.push("changed"),t.join(" · ")}c(Di,"styleSummary");const Lt=class Lt2 extends _e{static get properties(){return{hass:{attribute:false},value:{attribute:false},_newName:{state:true}}}constructor(){super(),this.hass=null,this.value={},this._newName=""}static get styles(){return le`
      :host { display: block; font-family: var(--ha-font-family-body); }
      .group-title { font-weight: var(--ha-font-weight-medium); margin: var(--ha-space-4) 0 var(--ha-space-1); }
      .hint { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); margin-bottom: var(--ha-space-2); }
      .switches { display: grid; grid-template-columns: 1fr 1fr; gap: var(--ha-space-4); margin-top: var(--ha-space-4); }
      .add { display: flex; gap: var(--ha-space-2); align-items: center; margin-top: var(--ha-space-2); }
      .add ha-input { flex: 1; }
      lcards-form-section { display: block; margin-bottom: var(--ha-space-2); }
    `}_emit(e){this.dispatchEvent(new CustomEvent("value-changed",{detail:{value:e}}))}render(){const e=Li(this.value)?this.value:{},t=Ct({hass:this.hass,schema:Q.properties.labels,value:e,onChange:c(r=>this._emit(r),"onChange")}),a=Li(e.styles)?e.styles:{},s=Object.keys(ee),n=Object.keys(a).filter(r=>!s.includes(r));return p`
      <lcards-form-section data-key="default" header="Every label" icon="mdi:format-text" outlined nested
        description="Text settings every label on the card starts from (a font, letter spacing, a colour), under the styles.">
        <lcards-text-field-editor .editor=${t} .config=${t.config} basePath="default" .suggestedStates=${Ri}>
        </lcards-text-field-editor>
      </lcards-form-section>

      <div class="group-title">Label styles</div>
      <div class="hint">A point picks a style (its style key); a style sets the size, colour and priority. Change a built-in one here, or add your own.</div>
      ${s.map(r=>this._style(t,r,{...ee[r],...a[r]??{}},a[r]!==void 0,true))}
      ${n.map(r=>this._style(t,r,a[r],false,false))}
      <div class="add">
        <ha-input .label=${"New style name"} .value=${this._newName}
          @input=${r=>{this._newName=r.target.value}}></ha-input>
        <ha-button appearance="plain" data-key="add-style" ?disabled=${!this._validName(this._newName,a)}
          @click=${()=>this._addStyle(t,a)}>
          <ha-icon icon="mdi:plus" slot="start"></ha-icon> Add style
        </ha-button>
      </div>

      <div class="switches">
        ${C.renderField(t,"overlap",{label:"Labels may overlap"})}
        ${C.renderField(t,"snap",{label:"Pixel snap"})}
      </div>
    `}_style(e,t,a,s,n){return p`
      <lcards-form-section data-style=${t} header=${t} secondary=${Di(a,s)}
        icon=${n?"mdi:format-size":"mdi:format-letter-case"} outlined nested>
        ${n&&s?p`
          <ha-icon-button slot="header-icons" .label=${"Back to the built-in style"} title="Back to the built-in style" data-key=${`reset-${t}`}
            @click=${r=>{r.stopPropagation(),e._setConfigValue(`styles.${t}`,void 0)}}>
            <ha-icon icon="mdi:restore"></ha-icon>
          </ha-icon-button>`:g}
        ${n?g:p`
          <ha-icon-button slot="header-icons" .label=${"Delete style"} title="Delete style" data-key=${`delete-${t}`}
            @click=${r=>{r.stopPropagation(),e._setConfigValue(`styles.${t}`,void 0)}}>
            <ha-icon icon="mdi:delete"></ha-icon>
          </ha-icon-button>`}
        ${n?p`<div class="hint">Built in: ${Di(ee[t],false)}. What you set here wins.</div>`:g}
        ${C.renderField(e,`styles.${t}.priority`,{label:"Priority",helper:"Which label wins when two overlap (higher wins)."})}
        ${C.renderField(e,`styles.${t}.overlap`,{label:"Never hidden by another label"})}
        <lcards-text-field-editor .editor=${e} .config=${e.config} basePath=${`styles.${t}`} .suggestedStates=${Ri}>
        </lcards-text-field-editor>
      </lcards-form-section>`}_validName(e,t){const a=String(e??"").trim();return/^[a-z][a-z0-9_]*$/.test(a)&&!(a in ee)&&!(a in t)}_addStyle(e,t){const a=this._newName.trim();this._validName(a,t)&&(this._newName="",e._setConfigValue(`styles.${a}`,{font_size:ee.minor.font_size,priority:ee.minor.priority}))}};c(Lt,"LCARdSAstroLabelsEditor");let xt=Lt;customElements.get("lcards-astro-labels-editor")||customElements.define("lcards-astro-labels-editor",xt);const pe=c(i=>JSON.parse(JSON.stringify(i??{})),"clone"),Ee=c(i=>!!i&&typeof i=="object"&&!Array.isArray(i),"isObj"),yr=["points","objects","camera","backdrop"];function gr(i){if(!ke(i))return true;const e=customElements.get("lcards-astrometrics-card")?.getStubConfig?.();return!!e&&yr.every(t=>JSON.stringify(i[t])===JSON.stringify(e[t]))}c(gr,"isStarterCard");const Bi=150,_r={"":"mdi:eye-outline",diagram:"mdi:vector-polyline",realistic:"mdi:earth",mixed:"mdi:layers-triple-outline"},wr=5*60*1e3,vr=[{id:"units",header:"Units",icon:"mdi:ruler",hint:"Scene units are your own: every position, size and distance is in them. Name them (km, au, ly) for real data: parts and models then start at their real size, and bodies sit at real distances. In scene units, a part is sized to fit what is already there. Naming the units does not rescale the scene.",parts:[{path:"",keys:["units"]}]},{id:"look",header:"Look",icon:"mdi:eye-outline",hint:"Which objects and points show: the diagram ones, the realistic ones, or both. Each object and point can pick its look. Model scale: models at their real size, or drawn larger when they would be too small to see.",parts:[{path:"",keys:["look","model_scale"]}]},{id:"time",header:"Time",icon:"mdi:clock-outline",hint:"The scene date moves bodies and orbits; the time scale speeds up or slows the decorative motion.",parts:[{path:"clock",keys:["date","rate"]},{path:"",keys:["time_scale"]}]},{id:"warp",header:"Warp",icon:"mdi:rocket-launch-outline",hint:"Stars and dust stream past while the scene is at warp.",parts:[{path:"",keys:["warp","warp_factor"]}]},{id:"space",header:"Space",icon:"mdi:star-four-points-outline",hint:"Part of the 3D scene: stars at infinity turn with the camera; depth dust fills the space round the camera and shows depth on every move.",parts:[{path:"backdrop",keys:["stars","dust"]}]}],$r=[{id:"controls",header:"Controls",icon:"mdi:gesture-swipe",hint:"How dragging, the wheel, pinching and double-taps move the camera.",keys:["controls","drag","pan","zoom_to","wheel","double_tap","zoom_step"]},{id:"buttons",header:"On-card buttons",icon:"mdi:gesture-tap-button",hint:"Pan, zoom, reset and time buttons on the card.",keys:["buttons"]},{id:"flying",header:"Flying",icon:"mdi:airplane",hint:"How the camera flies to a view, point or object.",keys:["fly_duration","ease","follow","warp"]},{id:"turning",header:"Turning",icon:"mdi:rotate-3d-variant",hint:"Turn round the target on its own.",keys:["auto_rotate"]},{id:"limits",header:"Limits",icon:"mdi:arrow-expand-all",hint:"How far the camera may tilt, zoom and wander.",keys:["limits"]}];function ct(i){const e=c((t,a)=>{const s=Array.isArray(t)?t.length:0;return`${s} ${a}${s===1?"":"s"}`},"n");return`${e(i?.points,"point")}, ${e(i?.objects,"object")}`}c(ct,"systemCounts");const Rt=class Rt2 extends _e{static get properties(){return{hass:{attribute:false},_workingConfig:{state:true},_activeTab:{state:true},_expandedObject:{state:true},_scope:{state:true},_selectedPoint:{state:true},_addingObject:{state:true},_placing:{state:true},_measuring:{state:true},_quickView:{state:true},_previewLook:{state:true},_held:{state:true},_isolated:{state:true},_status:{state:true},_scaleBar:{state:true},_expandedView:{state:true},_openStarter:{state:true},_starterParams:{state:true},_starterMessage:{state:true},_trying:{state:true},_toolbarExpanded:{state:true},_modelScale:{state:true},_outlineEdit:{state:true},_hasRealModels:{state:true},_historyVersion:{state:true},_viewError:{state:true},_modelExtents:{state:true}}}constructor(){super(),this.hass=null,this._initialConfig={},this._workingConfig={},this._activeTab="objects",this._expandedObject=-1,this._scope=T,this._selectedPoint=null,this._addingObject=false,this._placing=false,this._measuring=false,this._measureA=null,this._measureB=null,this._quickView=-1,this._previewLook=null,this._held=false,this._isolated=null,this._status="",this._scaleBar=null,this._expandedView=null,this._viewError="",this._modelExtents={},this._extentPending=new Set,this._openStarter=null,this._starterParams={},this._starterMessage=null,this._trying=null,this._toolbarExpanded=true,this._history=Ia(),this._historyVersion=0,this._tryTimer=void 0,this._onKey=this._onKey.bind(this),this._previewRef=ja(),this._onPlaceKey=this._onPlaceKey.bind(this),this._previewCard=null,this._outlineEdit=null,this._modelScale="real",this._hasRealModels=false,this._previewTimer=void 0}set config(e){this._initialConfig=e??{}}get config(){return this._workingConfig}connectedCallback(){super.connectedCallback(),this._workingConfig=pe(this._initialConfig),this._workingConfig.type||="custom:lcards-astrometrics-card",this._activeTab=gr(this._workingConfig)?"starters":"objects",window.addEventListener("keydown",this._onKey)}disconnectedCallback(){super.disconnectedCallback(),clearTimeout(this._previewTimer),clearTimeout(this._tryTimer),window.removeEventListener("keydown",this._onKey),window.removeEventListener("keydown",this._onPlaceKey,true),this._previewCard?.attachStudio?.(null),this._outlineEdit=null}firstUpdated(){this._mountPreview()}updated(e){if(e.has("hass")&&this._previewCard&&(this._previewCard.hass=this.hass),(e.has("_scope")||e.has("_trying")||e.has("_workingConfig"))&&this._updateScaleBar(),this._outlineEdit&&(e.has("_workingConfig")||e.has("_expandedObject")||e.has("_scope")||e.has("_activeTab"))){const t=this._objects[this._expandedObject];this._activeTab!=="objects"||!t||String(t.id)!==this._outlineEdit.id||t.shape!=="prism"?this._endOutline():this._outlineEdit.draw||this._outlineSync(t)}}get _points(){return _t(this._workingConfig,this._scope,"points")}get _objects(){return _t(this._workingConfig,this._scope,"objects")}get _pointIds(){return En(this._workingConfig)}get _system(){return de(this._workingConfig,this._scope)}get _units(){const e=this._system;return e?e.units??(e.scale!==void 0?"":this._workingConfig.units??""):this._workingConfig.units??""}get _systemIds(){return(Array.isArray(this._workingConfig.objects)?this._workingConfig.objects:[]).filter(t=>Ee(t)&&t.type==="system"&&t.id!==void 0).map(t=>String(t.id))}_commit(e,{now:t=false,step:a=false}={}){this._history.push(this._workingConfig,e,{step:a}),this._historyVersion++,this._show(e,{now:t})}_show(e,{now:t=false}={}){this._workingConfig=e;const a=jn(e,this._scope);a!==this._scope&&this._openScope(a),clearTimeout(this._previewTimer),t?this._updatePreview():this._previewTimer=setTimeout(()=>this._updatePreview(),Bi)}_undo(){const e=this._trying?null:this._history.undo(this._workingConfig);e&&(this._historyVersion++,this._show(e,{now:true}))}_redo(){const e=this._trying?null:this._history.redo(this._workingConfig);e&&(this._historyVersion++,this._show(e,{now:true}))}_onKey(e){const t=e.key.toLowerCase(),a=t==="f"&&!(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)&&!e.defaultPrevented&&!e.repeat;if(!a&&(!(e.ctrlKey||e.metaKey)||e.altKey||t!=="z"&&t!=="y"))return;const s=e.composedPath(),n=document.activeElement;if(!(!s.includes(this)&&n&&n!==document.body||s.some(l=>l instanceof HTMLElement&&l.matches('input, textarea, [contenteditable=""], [contenteditable="true"], ha-code-editor, .cm-editor')))){if(e.preventDefault(),a){this._frameSelected();return}e.stopPropagation(),t==="y"||e.shiftKey?this._redo():this._undo()}}_setTop(e,t){const a={...this._workingConfig};t===void 0||Array.isArray(t)&&!t.length&&e!=="points"?delete a[e]:a[e]=t,this._commit(a)}_setList(e,t,a={}){this._commit(ji(this._workingConfig,this._scope,e,t),a)}_setObjects(e){this._setList("objects",e.length?e:void 0)}_openScope(e,{fly:t=false}={}){e!==this._scope&&(this._trying&&this._discardTry(),this._scope=e,this._expandedObject=-1,this._addingObject=false,this._selectedPoint=null,t&&this._flyToScope())}async _updateScaleBar(){const e=await this._previewCard?.studioScene?.();if(!e?.viewIn)return;const t=!this._trying&&this._system?this._objectIdIn(T,this._scope):void 0,{width:a,px:s}=e.viewIn(t);if(!(a>0)||!(s>0)||!Number.isFinite(a)){this._scaleBar=null;return}const n=a/5,r=Math.floor(Math.log10(n)),l=n/10**r,o=(l>=5?5:l>=2?2:1)*10**r,d=t?this._units:(this._trying?.config??this._workingConfig).units,u=`${o.toLocaleString(void 0,{maximumSignificantDigits:1})} ${d||"units"}`,m=Math.round(o/a*s);(this._scaleBar?.px!==m||this._scaleBar?.label!==u)&&(this._scaleBar={px:m,label:u})}async _flyToScope(){const e=await this._previewCard?.studioScene?.();if(!e)return;const t=this._system?this._objectIdIn(T,this._scope):void 0;t!==void 0?e.frameObject(t):e.home()}_previewConfig(){let e=pe(this._trying?.config??this._workingConfig);return this._previewLook&&(e.look=this._previewLook),this._isolated&&!this._trying&&(e=Cn(e,this._isolated)),{...e,height:"100%"}}_mountPreview(){const e=this._previewRef.value;if(!e)return;const t=document.createElement("lcards-astrometrics-card");try{t.setConfig(this._previewConfig())}catch(a){Gt.warn("[AstrometricsStudio] Preview config rejected",a)}t.hass=this.hass,e.replaceChildren(t),this._previewCard=t,this._held=false,this._measuring=false,this._quickView=-1,t.addEventListener("astro-model-scale",a=>{this._modelScale=a.detail.mode,this._hasRealModels=a.detail.hasRealModels}),t.attachStudio?.({onView:c(()=>this._updateScaleBar(),"onView"),onSelect:c(a=>this._onSceneSelect(a),"onSelect"),onDrag:c((a,s,n,r,l)=>this._onPointDrag(a,s,n,r,l),"onDrag")})}_updatePreview(){const e=this._previewCard;if(e)try{e.setConfig(this._previewConfig())}catch(t){Gt.warn("[AstrometricsStudio] Preview config rejected",t)}}_onSceneSelect(e){if(!e){this._selectPoint(null),this._activeTab==="objects"&&(this._expandedObject=-1);return}if(e.kind==="point"){const s=tt(this._workingConfig,e.id);s!==null&&this._openScope(s),this._activeTab="points",this._selectPoint(e.id);return}const t=Tn(this._workingConfig,e.id);if(!t)return;this._openScope(t.scope);const a=t.index;this._activeTab="objects",this._selectObject(a),this.updateComplete.then(()=>this.renderRoot.querySelector(`[data-object="${a}"]`)?.scrollIntoView({block:"nearest",behavior:"smooth"}))}async _selectPoint(e){this._selectedPoint=e,(await this._previewCard?.studioScene?.())?.highlight(e)}async _selectObject(e){this._expandedObject=e,this._selectedPoint=null;const t=this._objects[e];(await this._previewCard?.studioScene?.())?.highlight(t?this._objectId(t,e):null,"object")}_onPointDrag(e,t,a,s,n){const r=Array.isArray(a)?a.join(", "):a;if(!s){this._status=n?`Moving point ${e} (${n} stands at it): ${t} ${r}`:`${e}: ${t} ${r}`;return}this._status="";const l=tt(this._workingConfig,e);l!==null&&this._openScope(l);const o=this._points.map(d=>d&&String(d.id)===e?{...d,[t]:a}:d);this._setList("points",o,{now:true}),n===void 0&&(this._activeTab="points",this._selectPoint(e))}async _frameSelected(){await(await this._previewCard?.studioScene?.().catch(()=>null))?.frameSelected?.()}async _setPlacing(e){const t=this._previewCard,a=await t?.studioScene?.();if(a)if(e){this._measuring&&await this._setMeasuring(false),t.cancelPick?.(),this._placing=true;const s=this._system?this._objectIdIn(T,this._scope):void 0;this._status=s?`Tap the scene to place a new point in ${s}. Escape cancels.`:"Tap the scene to place a new point. Escape cancels.",window.addEventListener("keydown",this._onPlaceKey,true),a.setPickHandler((n,r)=>{const l=a.placementAt(n,r,s);if(!l){this._status="Nothing to stand on there: tap an object or the ground plane.";return}this._setPlacing(false),this._addPlacedPoint(l)})}else this._placing&&(this._placing=false,this._status="",window.removeEventListener("keydown",this._onPlaceKey,true),a.setPickHandler(null))}_onPlaceKey(e){e.key!=="Escape"||!(this._placing||this._measuring)||(e.stopPropagation(),e.preventDefault(),this._measuring?this._setMeasuring(false):this._setPlacing(false))}async _setMeasuring(e){const t=this._previewCard,a=await t?.studioScene?.();if(a)if(e){this._placing&&await this._setPlacing(false),t.cancelPick?.(),this._measuring=true,this._measureA=this._measureB=null;const s=this._system?this._objectIdIn(T,this._scope):void 0;this._status="Tap where to measure from: a point, an object or the ground. Escape stops.",window.addEventListener("keydown",this._onPlaceKey,true);const n=c(r=>r.point??`[${r.at.map(l=>H(l)).join(", ")}]`,"where");a.setPickHandler((r,l)=>{const o=a.measureAt(r,l,s);if(!o){this._status="Nothing there to measure to: tap a point, an object or the ground.";return}if(!this._measureA||this._measureB){this._measureA=o,this._measureB=null,a.showMeasure(null),this._status=`From ${n(o)}: tap where to measure to.`;return}this._measureB=o,a.showMeasure(this._measureA.at,o.at,s),this._status=`${n(this._measureA)} to ${n(o)}: ${zn(this._measureA.at,o.at,this._units||void 0)}. Tap again to measure anew.`})}else this._measuring&&(this._measuring=false,this._measureA=this._measureB=null,this._status="",window.removeEventListener("keydown",this._onPlaceKey,true),a.setPickHandler(null),a.showMeasure(null))}async _toggleHold(){const e=await this._previewCard?.studioScene?.();e&&(this._held=!this._held,e.setHold(this._held))}async _nextQuickView(){const e=await this._previewCard?.studioScene?.();e&&(this._quickView=(this._quickView+1)%Ce.length,e.flyTo(Nn(this._quickView,e.cameraKeys()),{duration:600}))}_nextLook(){this._previewLook=Ti(this._previewLook),this._updatePreview()}_toggleIsolate(){const e=this._objects[this._expandedObject];this._isolated=this._isolated||!e?null:this._objectId(e,this._expandedObject),this._updatePreview()}_addPlacedPoint({form:e,value:t,object:a}){const s=pt("point",this._pointIds),n={id:s,...a?{object:a}:{},[e]:t,marker:"dot",label:"NEW POINT"};this._setList("points",[...this._points,n]),this._activeTab="points",this._selectPoint(s)}_objectId(e,t){return this._objectIdIn(this._scope,t)??(e?.id!==void 0?String(e.id):`${e?.type}#${t+1}`)}_objectIdIn(e,t){return On(this._workingConfig,e)[t]}static get styles(){return[Na,Oa,za,le`
        :host { display: block; }
        /* The MSD studio's split: a third for the forms, two thirds for the scene.
           Rows too, or the shared sheet's narrow-screen rule leaves an empty row. */
        .studio-layout { grid-template-columns: 33.3% 66.6%; grid-template-rows: minmax(0, 1fr); }
        .tab-content { flex: 1; overflow-y: auto; overflow-x: hidden; padding: var(--ha-space-4); min-height: 0; }
        ha-tab-group { flex-shrink: 0; }
        .preview-stage { position: relative; flex: 1; min-height: 0; }
        .preview-host { position: absolute; inset: 0; }
        .tab-header { display: flex; align-items: center; justify-content: space-between; gap: var(--ha-space-2); margin-bottom: var(--ha-space-2); }
        .tab-header h3 { margin: 0; }
        .info-guide { display: block; margin-bottom: var(--ha-space-3); }
        .object { margin-bottom: var(--ha-space-2); display: block; }
        .empty { padding: var(--ha-space-4); text-align: center; color: var(--secondary-text-color); }
        .type-picker { margin-bottom: var(--ha-space-3); }
        .scope-bar { display: flex; align-items: center; gap: var(--ha-space-2); margin-bottom: var(--ha-space-3); padding: var(--ha-space-2) var(--ha-space-3); border: var(--ha-border-width-sm) solid var(--divider-color); border-radius: var(--ha-border-radius-md); }
        .scope-bar span { flex: 1; }
        .system-open { margin: var(--ha-space-2) 0; }
        .type-picker-actions { display: flex; justify-content: flex-end; gap: var(--ha-space-2); margin-top: var(--ha-space-2); }
        lcards-form-section { display: block; }
        .canvas-toolbar { align-items: center; }
        .canvas-toolbar-button:disabled { opacity: 0.4; cursor: default; pointer-events: none; }
        .preview-notes { position: absolute; left: var(--ha-space-3); bottom: var(--ha-space-3); max-width: calc(100% - 24px); pointer-events: none; }
        .preview-notes > * { pointer-events: auto; }
        .try-bar { display: flex; align-items: center; gap: var(--ha-space-2); padding: var(--ha-space-1) var(--ha-space-1) var(--ha-space-1) var(--ha-space-4);
          border-radius: var(--ha-border-radius-pill); background: rgba(0, 0, 0, 0.75); color: white; box-shadow: var(--ha-box-shadow-m); }
        .try-bar span { font-weight: var(--ha-font-weight-medium); }
        .view-actions { display: flex; flex-wrap: wrap; gap: var(--ha-space-2); margin-bottom: var(--ha-space-3); }
        .outline-panel { display: flex; flex-direction: column; gap: var(--ha-space-2); margin-bottom: var(--ha-space-3); }
        .outline-row { display: grid; grid-template-columns: 24px 1fr 1fr repeat(3, 40px); align-items: center; gap: var(--ha-space-2); }
        .outline-n { text-align: right; opacity: 0.7; }
        .view-name { display: block; margin-bottom: var(--ha-space-3); }
        .views-section { display: block; margin-bottom: var(--ha-space-4); }
        .views-actions { display: flex; justify-content: flex-end; margin-bottom: var(--ha-space-2); }
        .start-view { margin-top: var(--ha-space-3); }
        .start-view .field-label { display: block; font-weight: var(--ha-font-weight-medium); }
        .views-section > .hint { margin-bottom: var(--ha-space-2); }
        .starter-group { margin-bottom: var(--ha-space-3); }
        .starter-tile.clash .starter-picture { opacity: 0.4; }
        .starter-note { display: flex; align-items: flex-start; gap: var(--ha-space-1); margin-top: var(--ha-space-1); padding: 0 var(--ha-space-2);
          font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-medium); color: var(--primary-text-color); }
        .starter-note ha-icon { --mdc-icon-size: 18px; flex-shrink: 0; }
        .starter-clash { display: block; margin-bottom: var(--ha-space-3); }
        /* bottom right, as a map's scale: the toolbar has the top */
        .units-chip { position: absolute; bottom: var(--ha-space-3); right: var(--ha-space-3); display: flex; flex-direction: column; align-items: flex-end; }
        .units-chip ha-assist-chip { --ha-assist-chip-filled-container-color: var(--primary-color); --ha-assist-chip-label-text-color: white;
          --ha-chip-label-size: var(--ha-font-size-l, 16px); }
        .units-chip ha-icon { --mdc-icon-size: 18px; color: white; }
        .scale-bar { display: flex; align-items: center; gap: var(--ha-space-2); margin-top: var(--ha-space-2);
          color: var(--lcards-moonlight); font-size: var(--ha-font-size-s, 12px); pointer-events: none; }
        .scale-line { height: 6px; box-sizing: border-box; border: var(--ha-border-width-md) solid currentColor; border-top: none; }
        .starter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: var(--ha-space-3); }
        .starter-tile { display: flex; flex-direction: column; gap: var(--ha-space-1); padding: 0 0 var(--ha-space-2); text-align: start; cursor: pointer;
          font: inherit; color: inherit; background: none; overflow: hidden;
          border: var(--ha-border-width-sm) solid var(--divider-color); border-radius: var(--ha-border-radius-lg); }
        .starter-tile:hover, .starter-tile:focus-visible { border-color: var(--primary-color); outline: none; }
        .starter-tile .starter-title, .starter-tile .starter-summary { padding: 0 var(--ha-space-2); }
        .starter-title { font-weight: var(--ha-font-weight-medium); }
        .starter-summary { font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); }
        .starter-picture { position: relative; aspect-ratio: 16 / 9; display: flex; align-items: center; justify-content: center; background: black; }
        .starter-picture ha-icon { --mdc-icon-size: 32px; color: var(--secondary-text-color); }
        .starter-picture img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .starter-detail > .starter-picture { border-radius: var(--ha-border-radius-lg); overflow: hidden; margin-bottom: var(--ha-space-3); }
        .starter-detail-title { display: flex; align-items: center; gap: var(--ha-space-2); margin: 0 0 var(--ha-space-2); }
        .starter-description { margin: 0 0 var(--ha-space-2); }
        .starter-adds { margin: 0 0 var(--ha-space-3); }
        .starter-units { display: flex; align-items: center; gap: var(--ha-space-1); margin: 0 0 var(--ha-space-2); }
        .starter-units ha-icon { --mdc-icon-size: 18px; flex-shrink: 0; }
        .starter-fit { margin: 0 0 var(--ha-space-2); }
        .starter-detail lcards-form-section { margin-bottom: var(--ha-space-3); }
        .starter-yaml { max-height: 320px; overflow: auto; margin: 0; padding: var(--ha-space-2) var(--ha-space-3);
          font-family: var(--ha-font-family-code, monospace); font-size: var(--ha-font-size-s, 12px); white-space: pre;
          border-radius: var(--ha-border-radius-md); background-color: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent)); }
        .starter-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--ha-space-2); }
        .toolbar-status { display: inline-block; color: white; font-size: var(--ha-font-size-m, 14px); padding: var(--ha-space-1) var(--ha-space-3);
          border-radius: var(--ha-border-radius-pill); background: rgba(0, 0, 0, 0.6); max-width: 48ch; }
      `]}render(){const e=[{id:"starters",label:"Starters",icon:"mdi:rocket-launch-outline"},{id:"scene",label:"Scene",icon:"mdi:star-four-points-outline"},{id:"objects",label:"Objects",icon:"mdi:shape-outline"},{id:"points",label:"Points",icon:"mdi:map-marker-multiple"},{id:"camera",label:"Camera",icon:"mdi:video-3d"},{id:"yaml",label:"YAML",icon:"mdi:code-braces"}];return p`
      <ha-dialog open flexcontent @closed=${this._onDialogClosed} header-title="Astrometrics Studio">
        <div class="dialog-content">
          <div class="studio-layout">
            <div class="config-panel">
              <ha-tab-group @wa-tab-show=${this._onTab}>
                ${e.map(t=>p`
                  <ha-tab-group-tab value=${t.id} ?active=${this._activeTab===t.id} ?disabled=${!!this._trying&&t.id!=="starters"}>
                    <ha-icon icon=${t.icon}></ha-icon>
                    ${t.label}
                  </ha-tab-group-tab>`)}
              </ha-tab-group>
              <div class="tab-content">${this._renderActiveTab()}</div>
            </div>
            <div class="preview-panel">
              <div class="preview-stage">
                <div class="preview-host" ${Ta(this._previewRef)}></div>
                ${this._renderToolbar()}
                ${this._renderUnitsChip()}
                <div class="preview-notes">
                  ${this._trying?p`
                    <div class="try-bar" role="status">
                      <span>Trying: ${this._trying.title}</span>
                      <ha-button size="s" appearance="plain" data-try="discard" @click=${this._discardTry}>Discard</ha-button>
                      <ha-button size="s" variant="brand" data-try="keep" @click=${this._keepTry}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        Keep
                      </ha-button>
                    </div>`:p`
                    <span class="toolbar-status">${this._status||"Tap a point or object to edit it; drag a point, or an object standing at one, to move it. F flies to the selection."}</span>`}
                </div>
              </div>
            </div>
          </div>
        </div>
        <ha-dialog-footer slot="footer">
          <div class="footer-start" slot="secondaryAction">
            <ha-button appearance="plain" @click=${()=>window.open(Ot(Wi.astrometricsStudio),"_blank","noopener")}>
              <ha-icon icon="mdi:book-open-variant" slot="start"></ha-icon>
              Documentation
            </ha-button>
          </div>
          <ha-button slot="secondaryAction" appearance="plain" @click=${this._close}>Cancel</ha-button>
          <ha-button slot="primaryAction" variant="brand" @click=${this._save}>
            <ha-icon icon="mdi:check" slot="start"></ha-icon>
            Save
          </ha-button>
        </ha-dialog-footer>
      </ha-dialog>
    `}_renderToolbar(){this._historyVersion;const e=!!this._trying,t=!!this._objects[this._expandedObject],a=c(r=>p`
      <button class="canvas-toolbar-button ${r.active?"active":""}" data-tool=${r.id} title=${r.title} aria-label=${r.title}
        aria-pressed=${r.active===void 0?g:r.active?"true":"false"} ?disabled=${!!r.disabled} @click=${r.action}>
        <ha-icon icon=${r.icon}></ha-icon>
      </button>`,"button"),s=c(r=>p`
      <button class="canvas-toolbar-button" data-tool=${r.id} title=${r.title} aria-label=${r.title}
        @pointerdown=${l=>{l.button===0&&this._press(r.id)}}
        @pointerup=${()=>this._release()} @pointerleave=${()=>this._release()} @pointercancel=${()=>this._release()}>
        <ha-icon icon=${r.icon}></ha-icon>
      </button>`,"hold"),n=c(()=>{this._toolbarExpanded=!this._toolbarExpanded},"toggle");return this._toolbarExpanded?p`
      <div class="canvas-toolbar">
        <div class="canvas-toolbar-buttons">
          <div class="canvas-toolbar-group">
            <span class="canvas-toolbar-group-label">Tools</span>
            ${a({id:"place",icon:"mdi:map-marker-plus-outline",title:"Place a point",active:this._placing,disabled:e,action:c(()=>this._setPlacing(!this._placing),"action")})}
            ${a({id:"measure",icon:"mdi:ruler",title:"Measure: tap two places (Escape stops)",active:this._measuring,action:c(()=>this._setMeasuring(!this._measuring),"action")})}
          </div>
          <div class="canvas-toolbar-group">
            <span class="canvas-toolbar-group-label">View</span>
            ${a({id:"home",icon:"mdi:home-outline",title:"Back to the start view",action:c(()=>this._home(),"action")})}
            ${a({id:"frame-selected",icon:"mdi:image-filter-center-focus",disabled:e||this._selectedPoint===null&&!t,title:"Fly to what is selected (F)",action:c(()=>this._frameSelected(),"action")})}
            ${a({id:"quick-view",icon:"mdi:axis-arrow",active:this._quickView>=0,title:`${Ce[(this._quickView+1)%Ce.length].label} view, flat (orthographic); press again for the next, Home goes back`,action:c(()=>this._nextQuickView(),"action")})}
            ${s({id:"fly-forward",icon:"mdi:arrow-up-bold-outline",title:"Fly forward (W, Page Up); hold to keep going"})}
            ${s({id:"fly-back",icon:"mdi:arrow-down-bold-outline",title:"Fly back (S, Page Down); hold to keep going"})}
          </div>
          <div class="canvas-toolbar-group">
            <span class="canvas-toolbar-group-label">Preview</span>
            ${a({id:"model-scale",icon:"mdi:magnify-plus-outline",active:this._modelScale==="visible",disabled:!this._hasRealModels,title:this._hasRealModels?"Draw small models larger, to see them (V); not saved":"Draw small models larger: no model is at its real size",action:c(()=>this._previewCard?.setModelScale?.("toggle"),"action")})}
            ${a({id:"look",icon:_r[this._previewLook??""],active:this._previewLook!==null,title:`Look: ${this._previewLook??"the card's"}; press for ${Ti(this._previewLook)??"the card's"} (not saved)`,action:c(()=>this._nextLook(),"action")})}
            ${a({id:"hold",icon:this._held?"mdi:play":"mdi:pause",active:this._held,title:this._held?"Run the motion and the clock again":"Hold all motion and the scene clock, to work on moving things (not saved)",action:c(()=>this._toggleHold(),"action")})}
            ${a({id:"isolate",icon:"mdi:eye-off-outline",active:!!this._isolated,disabled:!this._isolated&&(e||!t),title:this._isolated?`Show everything again (${this._isolated} is shown alone)`:"Show the selected object alone (not saved)",action:c(()=>this._toggleIsolate(),"action")})}
          </div>
          <div class="canvas-toolbar-group">
            <span class="canvas-toolbar-group-label">Edit</span>
            ${a({id:"undo",icon:"mdi:undo",title:"Undo (Ctrl+Z)",disabled:e||!this._history.canUndo,action:c(()=>this._undo(),"action")})}
            ${a({id:"redo",icon:"mdi:redo",title:"Redo (Ctrl+Shift+Z)",disabled:e||!this._history.canRedo,action:c(()=>this._redo(),"action")})}
          </div>
        </div>
        <button class="canvas-toolbar-toggle" data-tool="toggle" title="Hide the toolbar" aria-label="Hide the toolbar" @click=${n}>
          <ha-icon icon="mdi:chevron-right"></ha-icon>
        </button>
      </div>`:p`
        <div class="canvas-toolbar collapsed">
          <button class="canvas-toolbar-toggle" data-tool="toggle" title="Show the toolbar" aria-label="Show the toolbar" @click=${n}>
            <ha-icon icon="mdi:tools"></ha-icon>
          </button>
        </div>`}_renderUnitsChip(){const e=this._trying?.config??this._workingConfig,t=this._trying?null:this._system,a=t?this._objectIdIn(T,this._scope):"",s=t?this._units:e.units,n=`${t?`System ${a}`:"Scene"}: ${s||"scene units"}`;return p`
      <div class="units-chip" data-units=${s||""} title="Positions, sizes and distances are in these units">
        <ha-assist-chip filled label=${n}><ha-icon slot="icon" icon="mdi:arrow-expand-horizontal"></ha-icon></ha-assist-chip>
        ${this._scaleBar?p`
          <div class="scale-bar" title="This length on the preview, where the camera looks">
            <span class="scale-line" style=${`width: ${this._scaleBar.px}px`}></span>
            <span class="scale-label">${this._scaleBar.label}</span>
          </div>`:g}
      </div>`}_renderActiveTab(){switch(this._activeTab){case"scene":return this._renderSceneTab();case"points":return this._renderPointsTab();case"camera":return this._renderCameraTab();case"starters":return this._renderStartersTab();case"yaml":return p`
        <lcards-studio-yaml-tab
          .hass=${this.hass}
          .config=${this._workingConfig}
          .schema=${Q}
          cardType="astrometrics"
          @yaml-config-changed=${e=>this._commit(pe(e.detail.config))}>
        </lcards-studio-yaml-tab>`;default:return this._renderObjectsTab()}}_renderSceneTab(){const e=this._workingConfig,t=Q.properties,a=c(n=>n?t[n].properties:t,"schemaAt"),s=c(n=>n?Ee(e[n])?e[n]:{}:e,"valueAt");return p`
      ${qn()}
      ${vr.map(n=>p`
        <lcards-form-section data-group=${n.id} header=${n.header} icon=${n.icon} description=${n.hint} outlined ?expanded=${n.id==="look"||n.id==="time"||n.id==="units"}>
          ${n.parts.map(r=>p`
            <lcards-astro-schema-form .hass=${this.hass} .schema=${a(r.path)} .keys=${r.keys} .value=${s(r.path)}
              .pointIds=${this._pointIds} .units=${e.units??""}
              @form-changed=${l=>r.path?this._setTop(r.path,Object.keys(l.detail.value).length?l.detail.value:void 0):this._commit(l.detail.value)}>
            </lcards-astro-schema-form>`)}
        </lcards-form-section>`)}
      <lcards-form-section data-group="background" header="Background" icon="mdi:image-filter-hdr" outlined
        description="A flat animation behind the scene, as on other LCARdS cards. It does not turn with the camera: for a sky that turns, use Space, Stars.">
        <lcards-background-animation-editor .hass=${this.hass} .config=${e.background_animation??[]}
          @effects-changed=${n=>{n.stopPropagation();const r=n.detail.value;this._setTop("background_animation",Array.isArray(r)&&!r.length?void 0:r)}}>
        </lcards-background-animation-editor>
      </lcards-form-section>
      <lcards-form-section data-group="labels" header="Labels" icon="mdi:label-outline" outlined
        description="How every label looks, and the styles points pick (title, major, minor, tiny, and your own).">
        <lcards-astro-labels-editor .hass=${this.hass} .value=${Ee(e.labels)?e.labels:{}}
          @value-changed=${n=>{n.stopPropagation(),n.composedPath()[0]===n.currentTarget&&this._setTop("labels",Object.keys(n.detail.value??{}).length?n.detail.value:void 0)}}>
        </lcards-astro-labels-editor>
      </lcards-form-section>
    `}_renderPointsTab(){return p`
      ${Zn()}
      ${this._renderScopeBar("points")}
      <lcards-astro-points-editor
        .hass=${this.hass}
        .config=${Pn(this._workingConfig,this._scope)}
        .preview=${this._previewCard}
        .takenIds=${this._pointIds}
        .selected=${this._selectedPoint}
        @point-selected=${e=>{e.stopPropagation(),this._selectPoint(e.detail.id)}}
        @points-changed=${e=>{e.stopPropagation(),this._setList("points",e.detail.value)}}>
      </lcards-astro-points-editor>
    `}_renderCameraTab(){const e=Q.properties.camera.properties,t=Ee(this._workingConfig.camera)?this._workingConfig.camera:{},a=c(s=>p`
      <lcards-astro-schema-form .hass=${this.hass} .schema=${e} .keys=${s} .value=${t} .pointIds=${this._pointIds}
        .units=${this._workingConfig.units??""} .choices=${{view:Object.keys(D(t))}}
        @form-changed=${n=>this._setTop("camera",Object.keys(n.detail.value).length?n.detail.value:void 0)}>
      </lcards-astro-schema-form>`,"form");return p`
      ${Xn()}
      ${this._renderViews(t,a(["view"]))}
      ${$r.map(s=>p`
        <lcards-form-section data-group=${s.id} header=${s.header} icon=${s.icon} description=${s.hint} outlined>
          ${a(s.keys.filter(n=>e[n]))}
        </lcards-form-section>`)}
    `}_renderViews(e,t){const a=D(e),s=Object.keys(a),n=ps(e);return p`
      <lcards-form-section class="views-section" data-group="views" header="Views" icon="mdi:video-outline" outlined ?expanded=${true}
        description="Named camera views: capture one from the preview, fly between them, and pick the one the card starts with.">
        <div class="views-actions">
          <ha-button @click=${()=>this._captureView(null)}>
            <ha-icon icon="mdi:camera-plus-outline" slot="start"></ha-icon>
            Capture view
          </ha-button>
        </div>
        <div class="hint">Move the preview's camera, then capture it as a named view. A tap_action with action: fly-to and view: its name flies there.</div>
        ${s.length?s.map((r,l)=>this._renderView(r,a[r],l,s.length,r===n)):p`<div class="empty">No views yet: the card frames the whole scene.</div>`}
        <div class="start-view">
          <span class="field-label">Start with</span>
          <div class="hint">The view the card opens on (the star in the list), or a guided tour that follows an entity through views.</div>
          ${t}
        </div>
      </lcards-form-section>
    `}_renderView(e,t,a,s,n){const r=this._expandedView===e,l=Q.properties.camera.properties.views.additionalProperties.properties;return p`
      <lcards-form-section class="object" data-view=${e} header=${e}
        secondary=${[n?"start view":null,ws(t)].filter(Boolean).join(" · ")}
        icon=${n?"mdi:star":"mdi:video-outline"} outlined ?expanded=${r}
        @expanded-changed=${o=>{o.detail.expanded?this._expandedView=e:this._expandedView===e&&(this._expandedView=null),this._viewError=""}}>
        <ha-icon-button slot="header-icons" .label=${"Fly to"}
          @click=${o=>{o.stopPropagation(),this._flyToView(t)}}>
          <ha-icon icon="mdi:airplane"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Move up"} ?disabled=${a===0}
          @click=${o=>{o.stopPropagation(),this._setCamera(ti(this._workingConfig.camera,e,-1))}}>
          <ha-icon icon="mdi:arrow-up"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Move down"} ?disabled=${a===s-1}
          @click=${o=>{o.stopPropagation(),this._setCamera(ti(this._workingConfig.camera,e,1))}}>
          <ha-icon icon="mdi:arrow-down"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Delete view"}
          @click=${o=>{o.stopPropagation(),this._deleteView(e)}}>
          <ha-icon icon="mdi:delete"></ha-icon>
        </ha-icon-button>
        ${r?p`
          <div class="view-actions">
            <ha-button appearance="plain" @click=${()=>this._captureView(e)}>
              <ha-icon icon="mdi:camera-outline" slot="start"></ha-icon>
              Capture over this view
            </ha-button>
            <ha-button appearance="plain" ?disabled=${n&&this._workingConfig.camera?.view===e}
              @click=${()=>this._setCamera({...this._workingConfig.camera,view:e})}>
              <ha-icon icon="mdi:star-outline" slot="start"></ha-icon>
              Start here
            </ha-button>
          </div>
          <ha-input class="view-name" .label=${"Name"} .value=${e}
            @change=${o=>this._renameView(e,o.target.value)}></ha-input>
          ${this._viewError?p`<lcards-message type="error">${this._viewError}</lcards-message>`:g}
          <lcards-astro-schema-form .hass=${this.hass} .schema=${l} .keys=${Object.keys(l)} .value=${t} .pointIds=${this._pointIds}
            .units=${this._workingConfig.units??""}
            @form-changed=${o=>{o.stopPropagation(),this._setCamera(ei(this._workingConfig.camera,e,o.detail.value))}}>
          </lcards-astro-schema-form>`:g}
      </lcards-form-section>
    `}_setCamera(e,{now:t=false}={}){const a={...this._workingConfig};e?a.camera=e:delete a.camera,this._commit(a,{now:t})}async _captureView(e){const t=await this._previewCard?.studioScene?.();if(!t)return;const a=this._workingConfig.camera,s=D(a),n=e??bs(s);this._setCamera(ei(a,n,fs(t.viewNow?.()??t.cameraKeys(),t.pointPositions(),s[n])),{now:true}),this._expandedView=n,this._viewError=""}async _flyToView(e){(await this._previewCard?.studioScene?.())?.flyTo(e)}_renameView(e,t){const a=String(t??"").trim(),s=gs(D(this._workingConfig.camera),a,e);this._viewError=s??"",!(s||a===e)&&(this._expandedView=a,this._commit(_s(this._workingConfig,e,a)))}async _deleteView(e){await Wt({title:"Delete view",message:`Delete the view ${e}? Actions that fly to it stop working.`})&&(this._expandedView===e&&(this._expandedView=null),this._setCamera(ys(this._workingConfig.camera,e)))}_renderStartersTab(){const e=ae.find(s=>s.id===this._openStarter);if(e)return p`${this._renderScopeBar("starters")}${this._renderStarterDetail(e)}`;const t=!!this._system,a=c((s,n,r,l)=>p`
      <lcards-form-section class="starter-group" data-group=${s} header=${n} icon=${r} description=${l} outlined expanded>
        <div class="starter-grid">${ae.filter(o=>o.kind===s).map(o=>this._renderStarterTile(o))}</div>
      </lcards-form-section>`,"group");return p`
      ${Jn()}
      ${this._renderScopeBar("starters")}
      ${a("scene","Scenes","mdi:image-filter-hdr-outline",t?"A whole scene: it acts on the whole card, not only this system.":"A whole scene: use it in place of yours, or merge it into yours.")}
      ${a("part","Parts","mdi:puzzle-outline",t?"One thing to add to this system, sized in its units, such as a planet with moons.":"One thing to add next to your scene, such as a planet with moons.")}
    `}_picture(e,t){return p`
      <div class="starter-picture">
        <ha-icon icon=${t}></ha-icon>
        <img src=${e} alt="" loading="lazy"
          @error=${a=>{a.target.hidden=true}}>
      </div>`}get _starterSystem(){return this._system?this._scope:void 0}get _starterUnits(){return Nt(this._workingConfig,this._starterSystem)??""}_starterClash(e,t){return Sn(this._workingConfig,e,t,e.kind==="part"?this._starterSystem:void 0)}_renderStarterTile(e){const t=e.kind==="part"?this._starterClash(e):null;return p`
      <button class="starter-tile ${t?"clash":""}" data-starter=${e.id} @click=${()=>{this._openStarter=e.id}}>
        ${this._picture(Ei(e.id),e.icon)}
        <span class="starter-title">${e.title}</span>
        <span class="starter-summary">${e.summary}</span>
        ${t?p`<span class="starter-note"><ha-icon icon="mdi:arrow-expand-horizontal"></ha-icon>In ${t}; this ${this._system?"system":"scene"} is in ${this._starterUnits||"scene units"}</span>`:g}
      </button>`}_starterMode(e){return e.kind==="scene"?"replace":this._system||!this._starterClash(e,this._starterParams[e.id])?"merge":e.scene?"scene":"replace"}_renderStarterDetail(e){const t=this._starterParams[e.id]??{},a=this._trying?.id===e.id,s=e.kind==="scene",n=this._starterClash(e,t),r=this._starterMode(e),l=e.scene?ae.find(y=>y.id===e.scene):void 0,o=this._workingConfig.units??"scene units",d=!s&&this._system?this._objectIdIn(T,this._scope):null,u=!!(d&&n),m=s?this._workingConfig.units??"":this._starterUnits,h=s||r!=="merge"?null:ge(this._workingConfig,this._starterSystem),f=Hn(e,t,m||null,h),b=h&&aa(e,h,m||null,t)!==null;return p`
      <div class="starter-detail" data-starter-detail=${e.id}>
        <div class="tab-header">
          <ha-button appearance="plain" size="s" ?disabled=${!!this._trying} @click=${()=>{this._openStarter=null,this._starterMessage=null}}>
            <ha-icon icon="mdi:arrow-left" slot="start"></ha-icon>
            All starters
          </ha-button>
        </div>
        ${this._picture(Ei(e.id),e.icon)}
        <h3 class="starter-detail-title"><ha-icon icon=${e.icon}></ha-icon>${e.title}</h3>
        <p class="starter-description">${e.description}</p>
        ${s?p`<p class="hint starter-units"><ha-icon icon="mdi:ruler"></ha-icon>${Wn(e)}</p>`:g}
        <p class="hint starter-adds">${r==="scene"?`Replaces the scene with ${l?.title}, then adds`:s||r==="replace"?"Replaces the scene with":"Adds"} ${Kn(e,t)}${d&&!u?` to system ${d}`:""}.</p>
        ${u?p`
          <lcards-message type="info" class="starter-clash">
            This part is in ${n} and system ${d} is in ${m||"its parent's units"}, so it cannot go into it. Go back to the scene to add it there.
          </lcards-message>`:n&&!s?p`
          <lcards-message type="info" class="starter-clash">
            This part is in ${n} and your scene is in ${o}, so it cannot go next to it.
            ${l?p`It is made for ${l.title}: start with that scene and add this part to it.`:"It can replace the scene instead."}
            Undo brings your scene back.
          </lcards-message>`:g}
        ${e.params.length?p`
          <lcards-form-section header="Settings" icon="mdi:tune-variant" outlined expanded>
            ${b?p`<p class="hint starter-fit">Sized to fit this ${this._system?"system":"scene"} (its units have no name). Change the sizes as you like.</p>`:g}
            <lcards-astro-schema-form .hass=${this.hass} .schema=${Fn(e)} .value=${f}
              .pointIds=${this._pointIds} .choices=${Vn(e)} .units=${m}
              @form-changed=${y=>{y.stopPropagation(),this._setStarterParams(e,y.detail.value)}}>
            </lcards-astro-schema-form>
          </lcards-form-section>`:g}
        <lcards-form-section header="YAML" icon="mdi:code-braces" description="What it puts into the card" outlined>
          <pre class="starter-yaml">${this._starterYaml(e,f,m)}</pre>
        </lcards-form-section>
        ${this._starterMessage?.starter===e.id?p`<lcards-message type=${this._starterMessage.type}>${this._starterMessage.text}</lcards-message>`:g}
        <div class="starter-actions">
          ${u?p`
            <ha-button data-action="to-scene" @click=${()=>this._openScope(T,{fly:true})}>
              <ha-icon icon="mdi:arrow-left" slot="start"></ha-icon>
              Back to the scene to add it
            </ha-button>`:a?p`
            <ha-button appearance="plain" @click=${this._discardTry}>Discard</ha-button>
            <ha-button variant="brand" @click=${this._keepTry}>
              <ha-icon icon="mdi:check" slot="start"></ha-icon>
              Keep
            </ha-button>`:p`
            <ha-button appearance="plain" data-action="try" @click=${()=>this._tryStarter(e,r)}>
              <ha-icon icon="mdi:eye-outline" slot="start"></ha-icon>
              Try in the preview
            </ha-button>
            ${s?p`
              <ha-button appearance="plain" ?disabled=${!ke(this._workingConfig)||!!n}
                title=${n?`This scene is in ${n} and yours is in ${o}: only replacing works`:""}
                @click=${()=>this._insertStarter(e,"merge")}>
                <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                Merge into the scene
              </ha-button>
              <ha-button @click=${()=>this._insertStarter(e,"replace")}>
                <ha-icon icon="mdi:swap-horizontal" slot="start"></ha-icon>
                Use this scene
              </ha-button>`:p`
              <ha-button data-action="insert" @click=${()=>this._insertStarter(e,r)}>
                <ha-icon icon=${r==="merge"?"mdi:plus":"mdi:swap-horizontal"} slot="start"></ha-icon>
                ${r==="merge"?d?`Add to system ${d}`:"Add to the scene":r==="scene"?`Start with ${l?.title} and add it`:"Replace the scene with it"}
              </ha-button>`}`}
        </div>
      </div>
    `}_setStarterParams(e,t){if(this._starterParams={...this._starterParams,[e.id]:t},this._trying?.id!==e.id)return;const a=this._trying.mode;clearTimeout(this._tryTimer),this._tryTimer=setTimeout(()=>this._tryStarter(e,a),Bi)}_starterYaml(e,t,a=""){const s=Ne(a?{units:a}:{},e,t);if(!s.config)return s.error;const{type:n,...r}=s.config;return s.added.units===void 0&&delete r.units,An(r)}_withStarter(e,t){let a=this._workingConfig;const s=t==="scene"?ae.find(l=>l.id===e.scene):void 0;s&&(a=Ne(a,s,this._starterParams[s.id]??{},{mode:"replace"}).config??a);const n=e.kind==="part"&&t==="merge"?this._starterSystem:void 0,r=Ne(a,e,this._starterParams[e.id]??{},{mode:t==="scene"?"merge":t,system:n});return!r.config||!r.added?(this._starterMessage={starter:e.id,type:"error",text:String(r.error)},null):{config:r.config,added:r.added}}async _tryStarter(e,t){const a=this._withStarter(e,t);if(!a){this._trying&&this._discardTry();return}await this._setPlacing(false),this._starterMessage=null,this._trying={id:e.id,mode:t,title:e.title,config:a.config},this._updatePreview()}_keepTry(){const e=this._trying;if(!e)return;clearTimeout(this._tryTimer);const t=ae.find(a=>a.id===e.id);this._trying=null,t&&this._insertStarter(t,e.mode)}_discardTry(){clearTimeout(this._tryTimer),this._trying=null,this._updatePreview()}_insertStarter(e,t){const a=this._withStarter(e,t);if(!a)return;const s=t==="scene"?ae.find(r=>r.id===e.scene):void 0,n=`${s?`${s.title}, then `:""}${e.title}: added ${ra(a.added)}.`;this._starterMessage={starter:e.id,type:"success",text:`${n} Undo takes it out again.`},this._expandedObject=-1,this._selectedPoint=null,this._commit(a.config,{now:true,step:true})}_renderObjectsTab(){const e=this._objects;return p`
      ${Qn()}
      ${this._renderScopeBar("objects")}
      <div class="tab-header">
        <h3>Objects</h3>
        <div>
          <ha-button @click=${()=>{this._addingObject=!this._addingObject}}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
            Add object
          </ha-button>
        </div>
      </div>
      ${this._addingObject?this._renderTypePicker():g}
      ${e.length?e.map((t,a)=>this._renderObject(t,a,e.length)):p`<div class="empty">${this._system?"No objects in this system yet. Add a sphere for its star or a planet, or another type.":"No objects yet. Add a grid, a sphere or another type to draw something."}</div>`}
    `}_renderScopeBar(e){const t=this._system;if(!t)return g;const a=this._objectIdIn(T,this._scope),s=t.units?`in ${t.units}`:t.scale!==void 0?`scale ${t.scale}`:`in ${this._workingConfig.units??"scene units"}`;return p`
      <div class="scope-bar">
        <ha-icon icon="mdi:white-balance-sunny"></ha-icon>
        <span>${e==="starters"?"Parts go into system":e==="points"?"Points of system":"Objects of system"} <b>${a}</b> (${s})</span>
        <ha-button appearance="plain" @click=${()=>this._openScope(T,{fly:true})}>
          <ha-icon icon="mdi:arrow-left" slot="start"></ha-icon>
          Back to the scene
        </ha-button>
      </div>`}_renderTypePicker(){const e=Yt.filter(t=>!(this._system&&t.type==="system"));return p`
      <lcards-form-section class="type-picker" header="Add an object" icon="mdi:shape-plus-outline" outlined ?expanded=${true}>
        ${Dn.map(t=>{const a=e.filter(s=>t.types.includes(s.type));return a.length?p`
            <lcards-form-section class="starter-group" data-type-group=${t.id} header=${t.header} icon=${t.icon} nested outlined expanded>
              <div class="starter-grid">${a.map(s=>p`
                <button class="starter-tile" data-type=${s.type} @click=${()=>this._addObject(s.type)}>
                  ${this._picture(Ln(s.type),s.icon)}
                  <span class="starter-title">${s.type}</span>
                  <span class="starter-summary">${s.use}</span>
                </button>`)}
              </div>
            </lcards-form-section>`:g})}
        <div class="type-picker-actions">
          <ha-button appearance="plain" @click=${()=>{this._addingObject=false}}>Cancel</ha-button>
        </div>
      </lcards-form-section>
    `}async _addObject(e){const t=Oi(this._workingConfig);this._addingObject=false;const a=await this._previewCard?.studioScene?.().catch(()=>null),s=this._system?this._objectIdIn(T,this._scope):void 0,n={real:!!this._units},r=this._objects.find(d=>d?.type==="sphere"&&typeof d.id=="string");if(r&&(n.sphere=r.id),a?.viewIn){const d=a.viewIn(s);n.scale=ls(d.distance);const u=a.viewNow?.().target;if(typeof u=="string"&&tt(this._workingConfig,u)===this._scope)n.at=u;else{const m=10**Math.floor(Math.log10(d.distance*.001)),h=d.target.map(f=>Number((Math.round(f/m)*m).toPrecision(12)));h.some(f=>f!==0)&&(n.at=h)}}const l=this._objects;this._expandedObject=l.length;const o=cs(e,t,this._pointIds,n);this._setObjects([...l,o]),e==="model"&&this._showModelWhenLoaded(String(o.id),String(o.src))}_renderObject(e,t,a){const s=is(Ca,e?.type),n=Yt.find(d=>d.type===e?.type),r=this._objectId(e,t),l=c(d=>{this._setObjects(this._objects.map((u,m)=>m===t?ds(u,d):u)),e?.type==="model"&&d.src&&d.src!==e.src&&d.id!==void 0&&this._showModelWhenLoaded(String(d.id),String(d.src))},"set"),o=this._expandedObject===t;return p`
      <lcards-form-section class="object" data-object=${t} header=${r}
        secondary=${[e?.type,ss(e)].filter(Boolean).join(" · ")}
        icon=${n?.icon??"mdi:shape-outline"} outlined ?expanded=${o}
        @expanded-changed=${d=>{d.detail.expanded?this._selectObject(t):this._expandedObject===t&&this._selectObject(-1)}}>
        ${e?.type==="system"&&!this._system?p`
          <ha-button slot="header-icons" size="s" class="open-system" data-action="open-system"
            title=${`Open the system: its ${ct(e)}`}
            @click=${d=>{d.stopPropagation(),this._openScope(t,{fly:true})}}>
            <ha-icon icon="mdi:folder-open-outline" slot="start"></ha-icon>
            Open
          </ha-button>`:g}
        <ha-icon-button slot="header-icons" .label=${"Move up"} ?disabled=${t===0}
          @click=${d=>{d.stopPropagation(),this._moveObject(t,-1)}}>
          <ha-icon icon="mdi:arrow-up"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Move down"} ?disabled=${t===a-1}
          @click=${d=>{d.stopPropagation(),this._moveObject(t,1)}}>
          <ha-icon icon="mdi:arrow-down"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Duplicate"}
          @click=${d=>{d.stopPropagation(),this._duplicateObject(t)}}>
          <ha-icon icon="mdi:content-copy"></ha-icon>
        </ha-icon-button>
        <ha-icon-button slot="header-icons" .label=${"Delete object"}
          @click=${d=>{d.stopPropagation(),this._deleteObject(t)}}>
          <ha-icon icon="mdi:delete"></ha-icon>
        </ha-icon-button>
        ${o?s?this._renderObjectForm(e,s,l):p`
          <lcards-message type="warning">Unknown type ${String(e?.type)}: edit this object in the YAML tab.</lcards-message>`:g}
      </lcards-form-section>
    `}_renderObjectForm(e,t,a){const s={...t.common,...t.own},n=["id",...Object.keys(t.own),...Object.keys(t.common).filter(o=>o!=="id"&&!t.own[o])].filter(o=>s[o]&&!(e?.type==="system"&&(o==="points"||o==="objects"))),r=c(o=>o==="id"||e?.type==="system"?"main":qa(o,s[o]),"groupFor"),l=c(o=>p`
      <lcards-astro-schema-form .hass=${this.hass} .schema=${s} .keys=${o} .value=${e} .pointIds=${this._pointIds}
        .units=${this._units} .systemIds=${this._systemIds}
        @form-changed=${d=>{d.stopPropagation(),a({type:e.type,...d.detail.value})}}>
      </lcards-astro-schema-form>`,"form");return p`
      ${t.branch.description?p`<div class="hint">${t.branch.description}</div>`:g}
      ${Ka.map(o=>{const d=n.filter(m=>r(m)===o.id);if(!d.length)return g;if(o.id==="main"){if(e?.type==="volume"&&e.shape==="prism")return p`${l(d.filter(h=>h!=="outline"))}${this._renderOutline(e)}`;const m=e?.type==="model"?Math.max(d.indexOf("size"),d.indexOf("file_units"))+1:0;return m>0?p`${l(d.slice(0,m))}${this._renderModelSize(e,a)}${d.length>m?l(d.slice(m)):g}`:p`${l(d)}${e?.type==="system"?p`
            <div class="hint system-open">Holds ${ct(e)}.</div>`:g}`}const u=rs(e,d);return p`<lcards-form-section data-group=${o.id} header=${o.header} icon=${o.icon} secondary=${u?"follows an entity":""}
          nested outlined ?expanded=${u||o.id==="appearance"}>${l(d)}</lcards-form-section>`})}
    `}_renderOutline(e){const t=Array.isArray(e.outline)?e.outline.map(u=>Array.isArray(u)?[Number(u[0])||0,Number(u[1])||0]:[0,0]):[],a=e.id===void 0?null:String(e.id),s=!!a&&this._outlineEdit?.id===a,n=s&&!!this._outlineEdit?.draw,r=this._units?` (${this._units})`:"",l=c(u=>this._commitOutline(a,u,e),"put"),o=c((u,m,h)=>{const f=Number(h);Number.isFinite(f)&&l(t.map((b,y)=>y===u?m===0?[f,b[1]]:[b[0],f]:b))},"setAt"),d=c((u,m)=>{const h=[...t];[h[u],h[u+m]]=[h[u+m],h[u]],l(h)},"swap");return p`
      <div class="outline-panel" data-outline>
        <div class="hint">Outline: ${t.length} corners, x and z${r} from the object's position (-z is north). At least 3.</div>
        ${t.map((u,m)=>p`
          <div class="outline-row" data-corner=${m}>
            <span class="outline-n">${m+1}</span>
            <ha-input type="number" .label=${"x"} .value=${String(u[0])} @change=${h=>o(m,0,h.target.value)}></ha-input>
            <ha-input type="number" .label=${"z"} .value=${String(u[1])} @change=${h=>o(m,1,h.target.value)}></ha-input>
            <ha-icon-button .label=${"Move up"} ?disabled=${m===0} @click=${()=>d(m,-1)}><ha-icon icon="mdi:arrow-up"></ha-icon></ha-icon-button>
            <ha-icon-button .label=${"Move down"} ?disabled=${m===t.length-1} @click=${()=>d(m,1)}><ha-icon icon="mdi:arrow-down"></ha-icon></ha-icon-button>
            <ha-icon-button .label=${"Remove corner"} ?disabled=${t.length<=3} @click=${()=>l(t.filter((h,f)=>f!==m))}><ha-icon icon="mdi:close"></ha-icon></ha-icon-button>
          </div>`)}
        <div class="view-actions">
          <ha-button appearance="plain" size="s" data-action="outline-add" ?disabled=${t.length<2}
            @click=${()=>l(t.length>=2?[...t,[Number(((t[0][0]+t[t.length-1][0])/2).toPrecision(6)),Number(((t[0][1]+t[t.length-1][1])/2).toPrecision(6))]]:t)}>
            <ha-icon icon="mdi:plus" slot="start"></ha-icon>Add corner
          </ha-button>
          <ha-button appearance=${s&&!n?"filled":"plain"} size="s" data-action="outline-edit" ?disabled=${!a||t.length<3}
            @click=${()=>s&&!n?this._endOutline():this._startOutline(e,false)}>
            <ha-icon icon=${s&&!n?"mdi:check":"mdi:vector-polygon"} slot="start"></ha-icon>${s&&!n?"Done":"Edit on preview"}
          </ha-button>
          <ha-button appearance=${n?"filled":"plain"} size="s" data-action="outline-draw" ?disabled=${!a}
            @click=${()=>n?this._finishDraw():this._startOutline(e,true)}>
            <ha-icon icon=${n?"mdi:check":"mdi:draw"} slot="start"></ha-icon>${n?"Close outline":"Draw new outline"}
          </ha-button>
        </div>
        ${s?p`<div class="hint" data-outline-hint>${n?"Tap the ground for each corner in order, then tap the first corner (or Close outline) to finish. Shift: no snapping. Esc stops.":p`Drag a corner to move it (it snaps to ${H(this._outlineSnapValue(e,t))}${r}; Shift: no snapping). Tap a + to add a corner there; select a corner and press Delete to remove it. Esc or Done to finish.`}</div>`:g}
      </div>`}_outlineSnapValue(e,t,a){const s=this._objects.find(n=>n?.type==="grid"&&Number(n.line_spacing)>0);if(s)return Number(s.line_spacing);if(t.length>=3){const n=t.map(l=>l[0]),r=t.map(l=>l[1]);return wt(Math.max(Math.max(...n)-Math.min(...n),Math.max(...r)-Math.min(...r))/20)}return wt((a??100)/50)}_commitOutline(e,t,a){const s=this._objects.map(n=>(e!==null?String(n?.id)===e:n===a)?{...n,outline:t}:n);this._commit(ji(this._workingConfig,this._scope,"objects",s),{step:true})}async _startOutline(e,t){const a=await this._previewCard?.studioScene?.().catch(()=>null);if(!a?.editOutline||e.id===void 0)return;const s=String(e.id),n=qt(e.outline)??[],r=this._system?this._objectIdIn(T,this._scope):void 0,l=this._outlineSnapValue(e,t?[]:n,a.viewIn?.(r)?.width);this._outlineEdit={id:s,draw:t},a.editOutline(s,{snap:l,draw:t,outline:n,onChange:c((o,d)=>{d&&(this._commitOutline(s,o),this._outlineEdit?.draw&&(this._outlineEdit={id:s,draw:false}))},"onChange"),onExit:c(()=>this._endOutline(),"onExit")})}async _finishDraw(){const e=await this._previewCard?.studioScene?.().catch(()=>null);e?.finishOutline&&!e.finishOutline()&&(this._status="An outline needs at least 3 corners.")}async _outlineSync(e){const t=this._outlineEdit,a=await this._previewCard?.studioScene?.().catch(()=>null);if(!a?.editOutline||!t||t.draw)return;const s=qt(e.outline)??[],n=this._system?this._objectIdIn(T,this._scope):void 0;a.editOutline(t.id,{snap:this._outlineSnapValue(e,s,a.viewIn?.(n)?.width),draw:false,outline:s,onChange:c((r,l)=>{l&&this._commitOutline(t.id,r)},"onChange"),onExit:c(()=>this._endOutline(),"onExit")})}async _endOutline(){this._outlineEdit=null,(await this._previewCard?.studioScene?.().catch(()=>null))?.editOutline?.(null)}_renderModelSize(e,t){const a=String(e.src??""),s=this._modelExtents[a]??null;!s&&a&&e.id!==void 0&&this._readModelExtent(String(e.id),a);const n=this._units,r=Mn(e,s,n),{size:l,...o}=e;return p`
      <div class="model-size" data-mode=${r.mode}>
        <div class="hint">${r.file?p`File: ${r.file}.`:"File: measured once the preview has loaded it."} ${r.note}</div>
        <div class="view-actions">
          <ha-button appearance="plain" size="s" data-action="show-model" ?disabled=${e.id===void 0}
            @click=${()=>this._showObject(String(e.id))}>
            <ha-icon icon="mdi:crosshairs-gps" slot="start"></ha-icon>Show
          </ha-button>
          <ha-button appearance="plain" size="s" data-action="fit-view" @click=${()=>this._fitModelToView(e,t)}>
            <ha-icon icon="mdi:fit-to-screen-outline" slot="start"></ha-icon>Fit to view
          </ha-button>
          <ha-button appearance="plain" size="s" data-action="file-size" ?disabled=${r.largest===null}
            @click=${()=>{r.largest!==null&&t({...e,size:Number(r.largest.toPrecision(4))})}}>
            <ha-icon icon="mdi:file-outline" slot="start"></ha-icon>File size
          </ha-button>
          <ha-button appearance="plain" size="s" data-action="real-size" ?disabled=${!n||r.mode==="real"}
            @click=${()=>t(o)}>
            <ha-icon icon="mdi:ruler" slot="start"></ha-icon>Real size
          </ha-button>
        </div>
      </div>`}async _showObject(e){await(await this._previewCard?.studioScene?.().catch(()=>null))?.frameObject(e)}async _showModelWhenLoaded(e,t){await this._whenModelLoaded(e,t)&&await this._showObject(e)}async _whenModelLoaded(e,t){const a=Date.now()+wr;for(;this.isConnected&&Date.now()<a;){const s=await this._previewCard?.studioScene?.().catch(()=>null),n=s?.modelState?.(e);if(n?.src===t&&n.state==="failed")return null;const r=n?.src===t&&n.state==="ready"?s?.modelInfo?.(e):null;if(r)return r;await new Promise(l=>setTimeout(l,250))}return null}async _readModelExtent(e,t){if(!this._extentPending.has(t)){this._extentPending.add(t);try{const a=await this._whenModelLoaded(e,t);a&&(this._modelExtents={...this._modelExtents,[t]:a.extent})}finally{this._extentPending.delete(t)}}}async _fitModelToView(e,t){const a=await this._previewCard?.studioScene?.().catch(()=>null);if(!a?.viewIn)return;const s=this._system?this._objectIdIn(T,this._scope):void 0;t({...e,size:In(a.viewIn(s).width)})}_moveObject(e,t){const a=[...this._objects],s=e+t;s<0||s>=a.length||([a[e],a[s]]=[a[s],a[e]],this._expandedObject=s,this._setObjects(a))}_duplicateObject(e){const t=this._objects,a=t[e],s=Oi(this._workingConfig),n={...pe(a),id:pt(`${a?.id??a?.type}_`,s)};this._expandedObject=e+1,this._setObjects([...t.slice(0,e+1),n,...t.slice(e+1)])}async _deleteObject(e){const t=this._objects[e];await Wt({title:"Delete object",message:t?.type==="system"?`Delete ${this._objectId(t,e)} with its ${ct(t)}?`:`Delete ${this._objectId(t,e)}? Points standing on it lose their surface.`})&&(this._expandedObject===e&&(this._expandedObject=-1),this._setObjects(this._objects.filter((s,n)=>n!==e)))}async _home(){const e=await this._previewCard?.studioScene?.();this._quickView=-1,e?.home()}async _press(e){(await this._previewCard?.studioScene?.())?.press(e)}async _release(){(await this._previewCard?.studioScene?.())?.release()}_onTab(e){const t=e.target.activeTab?.getAttribute("value");t&&(this._activeTab=t)}_onDialogClosed(e){e.stopPropagation(),e.target===e.currentTarget&&this._close()}_save(){this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:pe(this._workingConfig)}})),this._close()}_close(){this.dispatchEvent(new CustomEvent("closed"))}};c(Rt,"LCARdSAstrometricsStudioDialog");let St=Rt;customElements.get("lcards-astrometrics-studio-dialog")||customElements.define("lcards-astrometrics-studio-dialog",St);const Dt=class Dt2 extends Ea{constructor(){super(),this.cardType="astrometrics",this._studio=null,Aa().then(()=>this.requestUpdate())}updated(e){super.updated(e),e.has("hass")&&this._studio&&(this._studio.hass=this.hass)}_getTabDefinitions(){return[{label:"Configuration",content:c(()=>this._renderConfigurationTab(),"content")},...this._getUtilityTabs()]}_renderConfigurationTab(){const e=this.config??{},t=Array.isArray(e.points)?e.points.length:0,a=Array.isArray(e.objects)?e.objects.length:0,s=Object.keys(e.camera?.views??{});return p`
            <div class="info-card">
                <div class="info-card-content">
                    <h3>Astrometrics Studio</h3>
                    <p>
                        <strong>Full-screen workspace</strong> with the live scene: points and objects
                        (tap one on the scene to edit it), camera views and scene settings.
                    </p>
                    <div class="astro-stats">
                        <span><b>${t}</b> point${t===1?"":"s"}</span>
                        <span><b>${a}</b> object${a===1?"":"s"}</span>
                        <span><b>${s.length}</b> view${s.length===1?"":"s"}</span>
                    </div>
                </div>
                <div class="info-card-actions">
                    <ha-button @click=${this._openStudio}>
                        <ha-icon icon="mdi:pencil-ruler" slot="start"></ha-icon>
                        Open Astrometrics Studio
                    </ha-button>
                    <ha-button appearance="plain" @click=${()=>window.open(Ot(Wi.astrometricsStudio),"_blank","noopener")}>
                        Docs
                        <ha-icon icon="mdi:open-in-new" slot="end"></ha-icon>
                    </ha-button>
                </div>
            </div>

            <lcards-form-section
                header="Card Identification"
                description="Identification for rules engine targeting"
                icon="mdi:tag"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                ${C.renderField(this,"id",{label:"Card ID",helper:"Unique identifier for rules engine targeting"})}
                ${C.renderField(this,"tags",{label:"Tags",helper:"Tags for rules engine categorization"})}
            </lcards-form-section>

            <lcards-form-section
                header="Sizing"
                description="The scene fills the card"
                icon="mdi:resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                <div class="astro-pair">
                    ${C.renderField(this,"height",{label:"Height"})}
                    ${C.renderField(this,"width",{label:"Width"})}
                    ${C.renderField(this,"min_height")}
                    ${C.renderField(this,"max_height")}
                    ${C.renderField(this,"min_width")}
                    ${C.renderField(this,"max_width")}
                </div>
                ${this._renderLayoutCardHint()}
            </lcards-form-section>
        `}_openStudio(){const e=document.createElement("lcards-astrometrics-studio-dialog");e.hass=this.hass,e.config=JSON.parse(JSON.stringify(this.config||{})),this._studio=e,e.addEventListener("config-changed",t=>{this.config=t.detail.config,this._isUpdatingYaml=true,this._yamlValue=Yi(this.config),requestAnimationFrame(()=>{this._isUpdatingYaml=false}),dt(this,"config-changed",{config:this.config}),this.requestUpdate()}),Gi(e,()=>{e.remove(),this._studio===e&&(this._studio=null)}),Ki(e,this)}static get styles(){return[...super.styles,le`
                .astro-stats { display: flex; gap: var(--ha-space-4); margin: var(--ha-space-2) 0 var(--ha-space-1); font-size: 13px; color: var(--primary-text-color); }
                .astro-stats b { color: var(--lcars-ui-primary, var(--primary-color)); }
                .astro-pair { display: grid; grid-template-columns: 1fr 1fr; gap: var(--ha-space-2); }
            `]}};c(Dt,"LCARdSAstrometricsEditor");let At=Dt;customElements.get("lcards-astrometrics-editor")||customElements.define("lcards-astrometrics-editor",At);export{At as LCARdSAstrometricsEditor};
//# sourceMappingURL=lcards-astrometrics-editor-C0XVqFiX.js.map
