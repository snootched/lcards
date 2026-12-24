/**
 * The sphere layer material: the body's base map (or its fill colour) and eight
 * layer slots in one shader, compiled once. Every slot with a weight above zero
 * is sampled each frame; a weight of zero skips its texture read, so toggling a
 * layer never compiles a program. (Chosen by the S1 spike over baking the layers
 * into one texture: the console mostly plays, and slots cost the same whether
 * anything changes or not.)
 *
 * Colours are blended as displayed (textures carry no colour space, the output is
 * written as it is), which is what a picture editor's layer stack does.
 *
 * The output is premultiplied. With `base: false` the material draws only the
 * layers (over an animated fill, or as a further pass for layers past eight).
 *
 * @module core/astrometrics/layers/layer-material
 */
import { ShaderMaterial, DataTexture, NormalBlending } from 'three';
import { SLOTS } from './layer-list.js';

const VERT = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAG = /* glsl */`
  uniform sampler2D uBase;
  uniform float uBaseMode;   // 0 none (layers only), 1 the fill colour, 2 the map
  uniform vec4 uBaseColor;
  uniform float uBaseOpacity;
  uniform float uOpacity;
  uniform sampler2D uLayers[${SLOTS}];
  uniform float uWeights[${SLOTS}];
  uniform int uBlends[${SLOTS}];
  varying vec2 vUv;
  // c is premultiplied; s is a picture's straight colour
  vec4 blendLayer(vec4 c, vec4 s, float w, int m) {
    float a = s.a * w;
    vec3 rgb = mix(c.rgb, s.rgb, a);                                  // normal
    if (m == 1) rgb = c.rgb + s.rgb * a;                              // add
    else if (m == 2) rgb = 1.0 - (1.0 - c.rgb) * (1.0 - s.rgb * a);   // screen
    return vec4(rgb, c.a + a * (1.0 - c.a));
  }
  #define LAYER(i) if (uWeights[i] > 0.0) c = blendLayer(c, texture2D(uLayers[i], vUv), uWeights[i], uBlends[i]);
  void main() {
    vec4 c = vec4(0.0);
    if (uBaseMode > 1.5) c = vec4(texture2D(uBase, vUv).rgb, 1.0) * uBaseOpacity;
    else if (uBaseMode > 0.5) c = vec4(uBaseColor.rgb, 1.0) * (uBaseColor.a * uBaseOpacity);
    LAYER(0) LAYER(1) LAYER(2) LAYER(3) LAYER(4) LAYER(5) LAYER(6) LAYER(7)
    gl_FragColor = c * uOpacity;
  }`;

/** @type {DataTexture | null} a clear pixel for the slots nothing is in */
let blank = null;

/** One clear pixel, shared by every layer material @returns {DataTexture} */
export function blankTexture() {
  if (!blank) {
    blank = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    blank.needsUpdate = true;
  }
  return blank;
}

/**
 * @param {{ base: boolean }} options - false: the layers alone, drawn over what is there
 * @returns {ShaderMaterial}
 */
export function layerMaterial({ base }) {
  const clear = blankTexture();
  return new ShaderMaterial({
    uniforms: {
      uBase: { value: clear },
      uBaseMode: { value: base ? 1 : 0 },
      uBaseColor: { value: [0, 0, 0, 1] },
      uBaseOpacity: { value: 1 },
      // (the scene's fades multiply this: distance-fade.js)
      uOpacity: { value: 1 },
      uLayers: { value: new Array(SLOTS).fill(clear) },
      uWeights: { value: new Array(SLOTS).fill(0) },
      uBlends: { value: new Array(SLOTS).fill(0) }
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    premultipliedAlpha: true,
    blending: NormalBlending,
    depthTest: true,
    // the body hides what is behind it; a pass of layers alone sits on it
    depthWrite: base,
    ...(base ? {} : { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  });
}
