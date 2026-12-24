import{c,M as n}from"./field-scene.DlVIVG0E.js";import{r as u}from"./scene-helpers.DHIIab8B.js";import"./instance.CW5heQG3.js";import"./number.DqCoEBUT.js";import"./target.xIbcqaDK.js";import"./BackgroundAnimationRenderer.BalU7Y-h.js";import"./lcards-logging.DX0qEp8Z.js";import"./reduced-motion.CR8xNM6Y.js";import"./resolve-color.CkHXXXxk.js";import"./ColorUtils.CK1eQr2h.js";import"./theme.C5VbTLSx.js";import"./framework.bi0SQcyh.js";import"./update-notice.DCCAdgfX.js";import"./template-string.r0dYuHZa.js";import"./ha-entity-display.CZm-V4fY.js";import"./state-color-resolver.C_WpTj_8.js";import"./effect-handle.DIca0fFo.js";const l=4,s=`
uniform int uOctaves;
uniform vec4 uColor;

void main() {
  float raw = lcFbm( lcCell(), lcLocal( lcPixel() ), uOctaves );
  float a = clamp( ( raw + 1.0 ) * 0.5 * uColor.a, 0.0, 1.0 );
  gl_FragColor = vec4( uColor.rgb * a, a );
}`;function X({params:a,colors:i}){const r={uOctaves:{value:4},uColor:{value:[.39215686274509803,.7058823529411765,1,.8]}};function e(o,t){o==="num_octaves"&&(r.uOctaves.value=Math.max(1,Math.min(n,Math.round(t))))}a.num_octaves!==void 0&&e("num_octaves",a.num_octaves);function m(o){var t;r.uColor.value=u((t=o.wash)==null?void 0:t[0],[100/255,180/255,1,.8])}return m(i),c({fragment:s,uniforms:r,pan:o=>({offsetX:o._offsetX,offsetY:o._offsetY,block:l,k:o.params.base_frequency??.01}),setParam:e,setColors:m})}export{X as createScene};
