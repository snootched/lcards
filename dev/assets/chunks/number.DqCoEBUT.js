import{l as o,s as d,c as n,r as p}from"./target.xIbcqaDK.js";/**
 * Anime.js - utils - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */const c=(t,a)=>(+t).toFixed(a),l=(t,a,s)=>`${t}`.padStart(a,s),u=(t,a,s)=>`${t}`.padEnd(a,s),g=(t,a,s)=>((t-a)%(s-a)+(s-a))%(s-a)+a,b=(t,a,s,e,r)=>e+(t-a)/(s-a)*(r-e),M=t=>t*Math.PI/180,P=t=>t*180/Math.PI,S=(t,a,s,e)=>e?e===1?a:o(t,a,1-Math.exp(-e*s*.1)):t,h=Object.freeze(Object.defineProperty({__proto__:null,clamp:n,damp:S,degToRad:M,lerp:o,mapRange:b,padEnd:u,padStart:l,radToDeg:P,round:p,roundPad:c,snap:d,wrap:g},Symbol.toStringTag,{value:"Module"}));export{S as a,M as d,b as m,h as n,P as r};
