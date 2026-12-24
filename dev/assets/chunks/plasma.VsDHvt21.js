import{c as m,M as n}from"./field-scene.DlVIVG0E.js";import{r as i}from"./scene-helpers.DHIIab8B.js";import"./instance.CW5heQG3.js";import"./number.DqCoEBUT.js";import"./target.xIbcqaDK.js";import"./BackgroundAnimationRenderer.BalU7Y-h.js";import"./lcards-logging.DX0qEp8Z.js";import"./reduced-motion.CR8xNM6Y.js";import"./resolve-color.CkHXXXxk.js";import"./ColorUtils.CK1eQr2h.js";import"./theme.C5VbTLSx.js";import"./framework.bi0SQcyh.js";import"./update-notice.DCCAdgfX.js";import"./template-string.r0dYuHZa.js";import"./ha-entity-display.CZm-V4fY.js";import"./state-color-resolver.C_WpTj_8.js";import"./effect-handle.DIca0fFo.js";const f=`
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
}`;function X({params:t,colors:c}){const a={uOctaves:{value:3},uColorA:{value:[0,0,1,.9]},uColorB:{value:[1,0,.5,.9]}};function e(o,r){o==="num_octaves"&&(a.uOctaves.value=Math.max(1,Math.min(n,Math.round(r))))}t.num_octaves!==void 0&&e("num_octaves",t.num_octaves);function l(o){var r,u;a.uColorA.value=i((r=o.a)==null?void 0:r[0],[80/255,0,1,.9]),a.uColorB.value=i((u=o.b)==null?void 0:u[0],[1,40/255,120/255,.9])}return l(c),m({fragment:f,uniforms:a,pan:o=>({offsetX:o._offsetX,offsetY:o._offsetY,block:0,k:o.params.base_frequency??.012}),setParam:e,setColors:l})}export{X as createScene};
