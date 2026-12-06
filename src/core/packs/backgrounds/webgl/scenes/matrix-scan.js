/**
 * `matrix-scan` scene (lazy chunk): translucent blocks clustered about
 * the centre of a bracketed grid, as in a scan readout. The blocks add up where
 * they overlap and carry a soft halo, so the core glows; the grid, brackets
 * and the busy ring are drawn crisp on top.
 *
 * `value` (0 to 1) sets how far the cluster spreads: the blocks sit at fixed,
 * centre-weighted places and light from the centre out, so a rising value adds
 * outer blocks and brightens the core. `busy` (0 or 1) breathes the spread and
 * runs a ring out from the centre.
 *
 * Coordinates are CSS px, top-left origin (orthographic camera over the card).
 * Everything is placed in the shaders from one time uniform.
 *
 * @module core/packs/backgrounds/webgl/scenes/matrix-scan
 */
import {
  Scene, OrthographicCamera, PlaneGeometry, InstancedBufferGeometry, InstancedBufferAttribute,
  Mesh, ShaderMaterial, Vector2, CustomBlending, OneFactor, AddEquation, NormalBlending, DoubleSide,
  CanvasTexture, LinearFilter
} from 'three';
import { seededRandom, rgba } from './scene-helpers.js';

/** Blocks in the cluster (+ the two cross bars) */
const BLOCKS = 220;

const HASH = /* glsl */ `
float lcHash( float n ) { return fract( sin( n ) * 43758.5453123 ); }
`;

const BLOCK_VERT = /* glsl */ `
${HASH}
uniform vec2 uSize;
uniform float uCell;
uniform float uSpread;
uniform float uTime;
uniform float uHalo;
uniform float uCross;
attribute vec2 aPos;
attribute vec2 aDim;
attribute float aSeed;
// 0 block, 1 vertical bar, 2 horizontal bar
attribute float aKind;
varying vec2 vLocal;
varying vec2 vHalf;
varying float vAlpha;
void main() {
  vec2 centre = uSize * 0.5;
  vec2 dim;
  vec2 at;
  float alpha;
  if ( aKind < 0.5 ) {
    float r = min( 1.0, length( aPos ) );
    float spread = max( uSpread, 0.001 );
    // lit from the centre out; the outer edge of the lit area fades rather than pops
    float edge = 1.0 - smoothstep( spread - 0.08, spread, r );
    // each block flickers between brightness steps, eased so it never strobes
    float beat = uTime * 0.0025 + lcHash( aSeed ) * 3.0;
    float life = mix( lcHash( aSeed * 31.0 + floor( beat ) ), lcHash( aSeed * 31.0 + floor( beat ) + 1.0 ), smoothstep( 0.0, 1.0, fract( beat ) ) );
    alpha = edge * ( 0.03 + 0.09 * life ) * ( 0.7 + 0.5 * spread ) * ( 1.0 - 0.55 * r / spread );
    dim = aDim * uCell;
    // snapped to the cell grid, so blocks line up in columns and rows
    at = floor( ( centre + aPos * uSize * vec2( 0.45, 0.42 ) ) / uCell + 0.5 ) * uCell;
  } else if ( aKind < 1.5 ) {
    dim = vec2( uCell, uSize.y * 0.76 );
    at = centre;
    alpha = uCross * ( 0.5 + 0.5 * uSpread );
  } else {
    dim = vec2( uSize.x * 0.8, uCell );
    at = centre;
    alpha = uCross * ( 0.5 + 0.5 * uSpread );
  }
  vHalf = dim * 0.5;
  vAlpha = alpha;
  // the quad grows by the halo on every side
  vec2 quad = dim + vec2( uHalo * 2.0 );
  vLocal = position.xy * quad;
  gl_Position = projectionMatrix * viewMatrix * vec4( at + vLocal, 0.0, 1.0 );
}`;

const BLOCK_FRAG = /* glsl */ `
uniform vec4 uColor;
uniform float uHalo;
uniform float uGlow;
varying vec2 vLocal;
varying vec2 vHalf;
varying float vAlpha;
void main() {
  // distance outside the block's rectangle (0 inside)
  float d = length( max( abs( vLocal ) - vHalf, 0.0 ) );
  float core = 1.0 - smoothstep( 0.0, 1.0, d );
  float s = max( uHalo * 0.45, 0.001 );
  float halo = exp( -( d * d ) / ( 2.0 * s * s ) ) * ( 1.0 - core );
  float a = vAlpha * uColor.a * ( core + halo * uGlow );
  // premultiplied, added: overlaps grow brighter
  gl_FragColor = vec4( uColor.rgb * a, a );
}`;

const FRAME_VERT = /* glsl */ `
void main() {
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;

const FRAME_FRAG = /* glsl */ `
uniform vec2 uSize;
uniform float uCell;
uniform float uSpread;
uniform float uBusy;
uniform float uTime;
uniform float uGridLines;
uniform float uMinor;
uniform sampler2D uLabels;
uniform vec4 uGrid;
uniform vec4 uBracket;
uniform vec4 uRing;
// 1 on a line of width w (px) at distance d, anti-aliased
float lcLine( float d, float w ) { return 1.0 - smoothstep( w * 0.5 - 0.5, w * 0.5 + 0.5, abs( d ) ); }
void main() {
  vec2 px = vec2( gl_FragCoord.x, uSize.y - gl_FragCoord.y );
  vec4 col = vec4( 0.0 );
  // grid: uGridLines divisions each way, 1 px lines
  vec2 pitch = uSize / uGridLines;
  vec2 g = px - floor( px / pitch + 0.5 ) * pitch;
  float grid = max( lcLine( g.x, 1.0 ), lcLine( g.y, 1.0 ) );
  // minor lines between the major ones, fainter; short ticks where they cross
  if ( uMinor > 1.0 ) {
    vec2 mp = pitch / uMinor;
    vec2 m = px - floor( px / mp + 0.5 ) * mp;
    float minor = max( lcLine( m.x, 1.0 ), lcLine( m.y, 1.0 ) ) * 0.35;
    float tick = lcLine( m.x, 1.0 ) * step( abs( g.y ), 3.0 ) + lcLine( m.y, 1.0 ) * step( abs( g.x ), 3.0 );
    grid = max( grid, max( minor, min( tick, 1.0 ) * 0.8 ) );
  }
  col = mix( col, vec4( uGrid.rgb, 1.0 ) * uGrid.a, grid * uGrid.a );
  // axis labels (a texture drawn on the CPU when the size or colour changes; premultiplied)
  vec4 lab = texture2D( uLabels, gl_FragCoord.xy / uSize );
  col = lab + col * ( 1.0 - lab.a );
  // brackets [ ] about the centre, widening a little with the spread
  vec2 c = uSize * 0.5;
  float bw = min( uSize.x * 0.6, uSize.y * 1.2 ) * ( 0.8 + 0.2 * uSpread );
  float top = uSize.y * 0.2, bottom = uSize.y * 0.8, arm = max( 12.0, uCell * 1.5 ), t = 3.0;
  float br = 0.0;
  for ( int side = 0; side < 2; side++ ) {
    float x = side == 0 ? c.x - bw * 0.5 : c.x + bw * 0.5;
    float dir = side == 0 ? 1.0 : -1.0;
    float inY = step( top - t * 0.5, px.y ) * step( px.y, bottom + t * 0.5 );
    br = max( br, lcLine( px.x - x, t ) * inY );
    float inX = step( 0.0, ( px.x - x ) * dir ) * step( ( px.x - x ) * dir, arm );
    br = max( br, lcLine( px.y - top, t ) * inX );
    br = max( br, lcLine( px.y - bottom, t ) * inX );
  }
  col = mix( col, vec4( uBracket.rgb, 1.0 ) * uBracket.a, br * uBracket.a );
  // busy: a ring running out from the centre
  if ( uBusy > 0.0 ) {
    float rad = uCell * 1.2 + mod( uTime * 0.02, uCell * 2.0 );
    float ring = lcLine( length( px - c ) - rad, 1.5 ) * uBusy;
    col = mix( col, vec4( uRing.rgb, 1.0 ) * uRing.a, ring * uRing.a );
  }
  gl_FragColor = col;
}`;

/**
 * @param {{ params: Record<string, any>, colors: Record<string, Array<{ r: number, g: number, b: number, a: number }>> }} opts
 */
export function createScene({ params, colors }) {
  const size = new Vector2(1, 1);
  const shared = {
    uSize: { value: size },
    uCell: { value: 10 },
    uSpread: { value: 0.4 },
    uTime: { value: 0 },
    uHalo: { value: 10 },
    uCross: { value: 0.18 },
  };

  // --- the blocks (one instanced quad, additive) ---
  const rand = seededRandom(params.seed ?? 7);
  const count = BLOCKS + 2;
  const pos = new Float32Array(count * 2);
  const dim = new Float32Array(count * 2);
  const seed = new Float32Array(count);
  const kind = new Float32Array(count);
  for (let k = 0; k < BLOCKS; k++) {
    // centre-weighted places (|u|^1.8 per axis), as the voice skin's matrix scan
    const a = rand() * 2 - 1, b = rand() * 2 - 1;
    pos[k * 2] = Math.sign(a) * Math.abs(a) ** 1.8;
    pos[k * 2 + 1] = Math.sign(b) * Math.abs(b) ** 1.8;
    dim[k * 2] = 1 + Math.round(rand() * 3);
    dim[k * 2 + 1] = 1 + Math.round(rand() * 2);
    seed[k] = k + 1;
  }
  kind[BLOCKS] = 1;
  kind[BLOCKS + 1] = 2;
  const geometry = new InstancedBufferGeometry();
  const plane = new PlaneGeometry(1, 1);
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('aPos', new InstancedBufferAttribute(pos, 2));
  geometry.setAttribute('aDim', new InstancedBufferAttribute(dim, 2));
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seed, 1));
  geometry.setAttribute('aKind', new InstancedBufferAttribute(kind, 1));
  geometry.instanceCount = count;

  const blockUniforms = {
    ...shared,
    uColor: { value: [0.5, 0.8, 1, 1] },
    uGlow: { value: 0.6 },
  };
  const blockMaterial = new ShaderMaterial({
    uniforms: blockUniforms,
    vertexShader: BLOCK_VERT,
    fragmentShader: BLOCK_FRAG,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendEquation: AddEquation,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneFactor,
    // the camera's y points down, which turns the quads' winding round
    side: DoubleSide,
  });
  const blocks = new Mesh(geometry, blockMaterial);
  blocks.frustumCulled = false;

  // --- the frame: grid, brackets, ring (one full-screen quad, drawn over the blocks) ---
  const frameUniforms = {
    ...shared,
    uBusy: { value: 0 },
    uGridLines: { value: 6 },
    uMinor: { value: 4 },
    uLabels: { value: /** @type {CanvasTexture|null} */ (null) },
    uGrid: { value: [0.4, 0.4, 0.5, 0.45] },
    uBracket: { value: [0.7, 0.7, 0.8, 1] },
    uRing: { value: [1, 1, 1, 1] },
  };
  const frameGeometry = new PlaneGeometry(2, 2);
  const frameMaterial = new ShaderMaterial({
    uniforms: frameUniforms,
    vertexShader: FRAME_VERT,
    fragmentShader: FRAME_FRAG,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
    blending: NormalBlending,
  });
  const frame = new Mesh(frameGeometry, frameMaterial);
  frame.frustumCulled = false;
  frame.renderOrder = 1;

  const scene = new Scene();
  scene.add(blocks, frame);
  const camera = new OrthographicCamera(0, 1, 0, 1, -1, 1);

  let value = 0.4;
  let busy = 0;
  let cellSize = 0;
  let showLabels = true;
  /** @type {[number, number, number, number]} */
  let labelColor = [0.6, 0.6, 0.7, 1];

  // --- axis labels: a 2D canvas uploaded as a texture ---
  const labelCanvas = document.createElement('canvas');
  const labelTexture = new CanvasTexture(labelCanvas);
  labelTexture.premultiplyAlpha = true;
  labelTexture.minFilter = LinearFilter;
  labelTexture.generateMipmaps = false;
  frameUniforms.uLabels.value = labelTexture;
  const codeRand = seededRandom((params.seed ?? 7) + 101);
  const codes = Array.from({ length: 24 }, () => {
    const L = 'ABCDEFGHJKLMNPRSTVWXZ';
    return `${L[Math.floor(codeRand() * L.length)]}.${L[Math.floor(codeRand() * L.length)]}.`;
  });

  /** Numbers up the right edge at the major lines, codes along the bottom. */
  function drawLabels() {
    const w = Math.max(1, Math.round(size.x)), h = Math.max(1, Math.round(size.y));
    if (labelCanvas.width !== w || labelCanvas.height !== h) {
      labelCanvas.width = w;
      labelCanvas.height = h;
      // a texture's GPU storage has a fixed size: drop it, three.js makes a new one
      labelTexture.dispose();
    }
    const c = labelCanvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, w, h);
    if (showLabels) {
      const n = Math.round(frameUniforms.uGridLines.value);
      const fs = Math.max(8, Math.min(12, Math.round(Math.min(w, h) / 32)));
      c.font = `400 ${fs}px Antonio, 'Roboto Condensed', sans-serif`;
      c.fillStyle = `rgba(${labelColor[0] * 255}, ${labelColor[1] * 255}, ${labelColor[2] * 255}, ${labelColor[3]})`;
      c.textAlign = 'right';
      // round steps (10, 15, 20 ...), as a scale would read
      const stepValue = Math.max(5, Math.round(100 / n / 5) * 5);
      for (let i = 1; i < n; i++) c.fillText(String((n - i) * stepValue).padStart(2, '0'), w - 4, (i * h) / n - 3);
      c.textAlign = 'center';
      for (let i = 1; i < n; i++) c.fillText(codes[i % codes.length], (i * w) / n, h - 4);
    }
    labelTexture.needsUpdate = true;
  }

  /** @param {string} key @param {any} v */
  function setParam(key, v) {
    if (key === 'value') value = Math.max(0, Math.min(1, Number(v) || 0));
    else if (key === 'busy') busy = v ? 1 : 0;
    else if (key === 'cell_size') cellSize = Math.max(0, Number(v) || 0);
    else if (key === 'glow') blockUniforms.uGlow.value = Math.max(0, Number(v) || 0);
    else if (key === 'grid_lines') { frameUniforms.uGridLines.value = Math.max(1, Math.round(Number(v) || 6)); drawLabels(); }
    else if (key === 'minor_lines') frameUniforms.uMinor.value = Math.max(1, Math.round(Number(v) || 1));
    else if (key === 'cross') shared.uCross.value = Math.max(0, Number(v) || 0);
    else if (key === 'labels') { showLabels = !!v; drawLabels(); }
  }
  for (const key of ['value', 'busy', 'cell_size', 'glow', 'grid_lines', 'minor_lines', 'cross', 'labels']) {
    if (params[key] !== undefined) setParam(key, params[key]);
  }

  /** @param {Record<string, Array<{ r: number, g: number, b: number, a: number }>>} cols */
  function setColors(cols) {
    blockUniforms.uColor.value = rgba(cols.blocks?.[0], [0.55, 0.8, 1, 1]);
    frameUniforms.uGrid.value = rgba(cols.grid?.[0], [0.4, 0.4, 0.5, 0.45]);
    frameUniforms.uBracket.value = rgba(cols.brackets?.[0], [0.7, 0.7, 0.8, 1]);
    frameUniforms.uRing.value = rgba(cols.ring?.[0], [1, 1, 1, 1]);
    labelColor = rgba(cols.labels?.[0], [0.6, 0.6, 0.7, 1]);
    drawLabels();
  }
  setColors(colors);

  return {
    scene,
    camera,
    /** @param {number} t - effect time, ms */
    seek(t) {
      shared.uTime.value = t;
      const spread = busy ? 0.35 + 0.1 * Math.sin(t * 0.003) : 0.18 + value * 0.82;
      shared.uSpread.value = spread;
      frameUniforms.uBusy.value = busy;
    },
    /** @param {number} w @param {number} h */
    resize(w, h) {
      size.set(w, h);
      camera.right = w;
      camera.bottom = h;
      camera.updateProjectionMatrix();
      const cell = cellSize || Math.max(5, Math.round(Math.min(w, h) / 20));
      shared.uCell.value = cell;
      shared.uHalo.value = cell * 1.6;
      drawLabels();
    },
    setParam,
    setColors,
    dispose() {
      geometry.dispose();
      plane.dispose();
      blockMaterial.dispose();
      frameGeometry.dispose();
      frameMaterial.dispose();
      labelTexture.dispose();
    }
  };
}
