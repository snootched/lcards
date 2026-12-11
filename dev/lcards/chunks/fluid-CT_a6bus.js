var l=Object.defineProperty;var a=(e,t)=>l(e,"name",{value:t,configurable:true});import{c as f}from"./field-scene-BZl_7IOE.js";import{M as s}from"./noise-glsl-vRdwOZ-I.js";import{r as m}from"./scene-helpers-DKqLr9K0.js";const i=4,v=`
uniform int uOctaves;
uniform vec4 uColor;

void main() {
  float raw = lcFbm( lcCell(), lcLocal( lcPixel() ), uOctaves );
  float a = clamp( ( raw + 1.0 ) * 0.5 * uColor.a, 0.0, 1.0 );
  gl_FragColor = vec4( uColor.rgb * a, a );
}`;function d({params:e,colors:t}){const r={uOctaves:{value:4},uColor:{value:[.39215686274509803,.7058823529411765,1,.8]}};function c(o,u){o==="num_octaves"&&(r.uOctaves.value=Math.max(1,Math.min(s,Math.round(u))))}a(c,"setParam"),e.num_octaves!==void 0&&c("num_octaves",e.num_octaves);function n(o){r.uColor.value=m(o.wash?.[0],[100/255,180/255,1,.8])}return a(n,"setColors"),n(t),f({fragment:v,uniforms:r,pan:a(o=>({offsetX:o._offsetX,offsetY:o._offsetY,block:i,k:o.params.base_frequency??.01}),"pan"),setParam:c,setColors:n})}a(d,"createScene");export{d as createScene};
//# sourceMappingURL=fluid-CT_a6bus.js.map
