var f=Object.defineProperty;var a=(e,l)=>f(e,"name",{value:l,configurable:true});import{c as s}from"./field-scene-BZl_7IOE.js";import{M as i}from"./noise-glsl-vRdwOZ-I.js";import{r as c}from"./scene-helpers-DKqLr9K0.js";const v=`
uniform int uOctaves;
uniform vec4 uColorA;
uniform vec4 uColorB;

void main() {
  float raw = lcFbm( lcCell(), lcLocal( lcPixel() ), uOctaves );
  float n = ( raw + 1.0 ) * 0.5;
  float pik = 3.141592653589793 * float( uOctaves );
  float alphaA = abs( sin( n * pik ) ) * uColorA.a;
  float alphaB = abs( cos( n * pik ) ) * uColorB.a;
  // Source-over: colour B over colour A
  float outA = alphaA + alphaB * ( 1.0 - alphaA );
  vec3 rgb = vec3( 0.0 );
  if ( outA > 0.001 ) rgb = ( uColorA.rgb * alphaA * ( 1.0 - alphaB ) + uColorB.rgb * alphaB ) / outA;
  gl_FragColor = vec4( rgb * outA, outA );
}`;function b({params:e,colors:l}){const r={uOctaves:{value:3},uColorA:{value:[0,0,1,.9]},uColorB:{value:[1,0,.5,.9]}};function u(o,n){o==="num_octaves"&&(r.uOctaves.value=Math.max(1,Math.min(i,Math.round(n))))}a(u,"setParam"),e.num_octaves!==void 0&&u("num_octaves",e.num_octaves);function t(o){r.uColorA.value=c(o.a?.[0],[80/255,0,1,.9]),r.uColorB.value=c(o.b?.[0],[1,40/255,120/255,.9])}return a(t,"setColors"),t(l),s({fragment:v,uniforms:r,pan:a(o=>({offsetX:o._offsetX,offsetY:o._offsetY,block:0,k:o.params.base_frequency??.012}),"pan"),setParam:u,setColors:t})}a(b,"createScene");export{b as createScene};
//# sourceMappingURL=plasma-ir0oyfS8.js.map
