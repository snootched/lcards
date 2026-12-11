import{c as m,M as n}from"./field-scene.C5Lp5QfW.js";import{r as i}from"./scene-helpers.Bhl_VU5l.js";import"./instance.CLvY3TMk.js";import"./number.Bx7EVHc7.js";import"./target.FfaGmL8c.js";import"./BackgroundAnimationRenderer.kl31VfWE.js";import"./lcards-logging.BkMNBuzN.js";import"./reduced-motion.CR8xNM6Y.js";import"./resolve-color.pMdjTiYE.js";import"./ColorUtils.Dg3XX0SW.js";import"./theme.CdV1mCXh.js";import"./framework.A8OUm2mp.js";import"./update-notice.DsBlVMzC.js";import"./template-string.D_XUSOOq.js";import"./ha-entity-display.CZm-V4fY.js";import"./effect-handle.DIca0fFo.js";const f=`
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
}`;function x({params:t,colors:c}){const a={uOctaves:{value:3},uColorA:{value:[0,0,1,.9]},uColorB:{value:[1,0,.5,.9]}};function e(o,r){o==="num_octaves"&&(a.uOctaves.value=Math.max(1,Math.min(n,Math.round(r))))}t.num_octaves!==void 0&&e("num_octaves",t.num_octaves);function l(o){var r,u;a.uColorA.value=i((r=o.a)==null?void 0:r[0],[80/255,0,1,.9]),a.uColorB.value=i((u=o.b)==null?void 0:u[0],[1,40/255,120/255,.9])}return l(c),m({fragment:f,uniforms:a,pan:o=>({offsetX:o._offsetX,offsetY:o._offsetY,block:0,k:o.params.base_frequency??.012}),setParam:e,setColors:l})}export{x as createScene};
