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
 * The planet look is in the same shader, all of it switched by uniforms, so it
 * compiles nothing either: day and night shading from the Sun's direction
 * (`uSun`, in the body's own frame), a map for the night side (`uNight`), and
 * a tint toward the limb where the air is seen edge on (`uRim`). A layer
 * darkens with the body only when it is `lit`; data layers stay readable.
 *
 * @module core/astrometrics/layers/layer-material
 */
import { ShaderMaterial, DataTexture, NormalBlending } from 'three';
import { SLOTS } from './layer-list.js';

const VERT = /* glsl */`
  varying vec2 vUv;
  varying vec3 vLocal;   // the surface normal in the body's own frame (a sphere: its position)
  varying float vEdge;   // how edge on the surface is seen, 0 facing the camera to 1 at the limb, cubed
  void main() {
    vUv = uv;
    vLocal = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // worked out per vertex: it changes slowly over the body, and per pixel it cost frames on a tablet
    float facing = clamp(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)), 0.0, 1.0);
    vEdge = (1.0 - facing) * (1.0 - facing) * (1.0 - facing);
    gl_Position = projectionMatrix * mv;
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
  uniform float uLit[${SLOTS}];   // 1: the layer darkens on the night side with the body
  uniform float uHeld[${SLOTS}];  // 1: the picture is held past its time (no data for the scene's date): drawn grey
  uniform vec4 uBoxes[${SLOTS}];  // where a picture lies on the body: its corner (xy) and 1 / its size (zw), in uv; the globe is 0, 0, 1, 1
  uniform float uLighting;        // 0 none, 1 lit by the Sun
  uniform vec3 uSun;              // toward the Sun, in the body's own frame
  uniform float uShade;           // how dark the unlit side is, 0..1
  uniform float uTerminator;      // half the width of the soft edge, as a sine
  uniform sampler2D uNight;
  uniform float uNightOn;
  uniform vec4 uRim;              // the air seen edge on: colour, and strength in a
  varying vec2 vUv;
  varying vec3 vLocal;
  varying float vEdge;
  // c is premultiplied; s is a picture's straight colour
  vec4 blendLayer(vec4 c, vec4 s, float w, int m) {
    float a = s.a * w;
    vec3 rgb = mix(c.rgb, s.rgb, a);                                  // normal
    if (m == 1) rgb = c.rgb + s.rgb * a;                              // add
    else if (m == 2) rgb = 1.0 - (1.0 - c.rgb) * (1.0 - s.rgb * a);   // screen
    return vec4(rgb, c.a + a * (1.0 - c.a));
  }
  // (a lit layer takes the body's shade: day is 1 in daylight, 1 - uShade at night)
  // (a picture of a box is read everywhere and cleared outside it: a read inside a branch on q has no mip level at the edge)
  #define LAYER(i) if (uWeights[i] > 0.0) { vec2 q = (vUv - uBoxes[i].xy) * uBoxes[i].zw; vec4 s = texture2D(uLayers[i], q); s.a *= step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); s.rgb = mix(s.rgb, vec3(dot(s.rgb, vec3(0.299, 0.587, 0.114))), uHeld[i]); s.rgb *= mix(1.0, light, uLit[i]); c = blendLayer(c, s, uWeights[i], uBlends[i]); }
  void main() {
    // how much daylight this point has: 1 in the day, 0 at night, soft across the terminator
    // (vLocal is a unit vector at each vertex; between them it is short by far less than the soft edge is wide)
    float day = uLighting > 0.5 ? smoothstep(-uTerminator, uTerminator, dot(vLocal, uSun)) : 1.0;
    float light = mix(1.0 - uShade, 1.0, day);
    vec4 c = vec4(0.0);
    if (uBaseMode > 0.5) {
      vec3 base = uBaseMode > 1.5 ? texture2D(uBase, vUv).rgb : uBaseColor.rgb;
      float a = uBaseMode > 1.5 ? uBaseOpacity : uBaseColor.a * uBaseOpacity;
      base *= light;
      // the night side shows its own map (city lights) where it is brighter than the shaded day map
      // (read only on the night side and across the edge: in full daylight it adds nothing)
      if (uNightOn > 0.5 && day < 0.999) base = max(base, texture2D(uNight, vUv).rgb * (1.0 - day));
      c = vec4(base, 1.0) * a;
    }
    LAYER(0) LAYER(1) LAYER(2) LAYER(3) LAYER(4) LAYER(5) LAYER(6) LAYER(7)
    if (uRim.a > 0.0) {
      // thicker air toward the limb, on the sunlit side
      c.rgb += uRim.rgb * (vEdge * uRim.a * mix(0.15, 1.0, day)) * c.a;
    }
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
      uBlends: { value: new Array(SLOTS).fill(0) },
      uLit: { value: new Array(SLOTS).fill(0) },
      uHeld: { value: new Array(SLOTS).fill(0) },
      // (flat: four numbers a slot)
      uBoxes: { value: Array.from({ length: SLOTS * 4 }, (_v, i) => (i % 4 > 1 ? 1 : 0)) },
      uLighting: { value: 0 },
      uSun: { value: [0, 0, 1] },
      uShade: { value: 0.75 },
      uTerminator: { value: 0.05 },
      uNight: { value: clear },
      uNightOn: { value: 0 },
      uRim: { value: [0, 0, 0, 0] }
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
