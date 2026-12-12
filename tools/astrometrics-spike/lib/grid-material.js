/**
 * Spike: the grid line code of the analytic background shader as a mesh
 * material. The shared chunk is everything in grid.js's FRAG before
 * `struct Hit` (uniforms, over, band, lineCov, rect/hex/polar lines,
 * drawHit, derivLen): cut from the real source, so the test is honest.
 * A mesh supplies surface coordinates (world units: around, along) as an
 * attribute instead of a ray hit; px per unit come from the screen
 * derivatives the same way.
 */
import { ShaderMaterial, NormalBlending, AdditiveBlending, BackSide, FrontSide } from 'three';
import gridSrc from '../../../src/core/packs/backgrounds/webgl/scenes/grid.js?raw';
import { WELL_SEGMENTS } from '../../../src/core/packs/backgrounds/effects/grid-surface-model.js';

const frag = gridSrc.slice(gridSrc.indexOf('const FRAG = /* glsl */ `') + 25);
export const GRID_CHUNK = frag.slice(0, frag.indexOf('// A curved surface hit')).replaceAll('${WELL_SEGMENTS}', String(WELL_SEGMENTS));

const VERT = /* glsl */ `
attribute vec2 surf;
varying vec2 vSurf;
varying vec3 vWorld;
void main() {
  vSurf = surf;
  vec4 wp = modelMatrix * vec4( position, 1.0 );
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = GRID_CHUNK + /* glsl */ `
varying vec2 vSurf;
varying vec3 vWorld;
uniform float uMul;
uniform int uKind;     // 0 plane (polar from the plane), 1 curved surface
uniform float uRimLo;  // along of the open ends (rim lines), 1e9 = none
uniform float uRimHi;
uniform vec3 uFadeCam; // view-depth fade, as the analytic floor
uniform vec3 uFadeFwd;
uniform vec2 uFade;
void main() {
  acc = vec4( 0.0 );
  gMul = uMul;
  vec2 p = vSurf;
  float kx = 1.0 / max( derivLen( p.x ), 1e-6 );
  float ky = 1.0 / max( derivLen( p.y ), 1e-6 );
  if ( uKind == 0 && uPattern == 6 ) {
    vec2 q = p - uPolarC;
    float r = length( q );
    vec2 gx = dFdx( p ); vec2 gy = dFdy( p );
    float det = gx.x * gy.y - gy.x * gx.y;
    mat2 toPx = mat2( gy.y, -gx.y, -gy.x, gx.x ) / ( abs( det ) > 1e-12 ? det : 1e-12 );
    vec2 e = r > 1e-6 ? q / r : vec2( 1.0, 0.0 );
    gPolar = vec4( r, atan( q.y, q.x ), length( toPx * e ), length( toPx * vec2( -e.y, e.x ) ) );
  }
  float kAlong = uSwap ? kx : ky;
  float along = uSwap ? p.x : p.y;
  float rim = min( along - uRimLo, uRimHi - along );
  if ( rim >= 0.0 ) drawHit( p - uScroll, kx, ky, along, kAlong );
  if ( uKind == 1 && uBorder && rim < 1e8 ) over( uColorMajor, band( abs( rim ) * max( kAlong, 0.5 ), uWidthMajor, 0.5 ) );
  if ( uFade.y > 0.0 ) acc *= 1.0 - smoothstep( uFade.x, uFade.y, dot( vWorld - uFadeCam, uFadeFwd ) );
  gl_FragColor = acc;
}`;

/**
 * Two materials (far side first, then the near side) sharing the grid
 * uniforms: `base` is a uniforms object like grid.js createScene's `u`.
 * @param {Record<string, { value: any }>} base
 * @param {{ kind?: 0 | 1, rimLo?: number, rimHi?: number, additive?: boolean, back?: number }} [o]
 */
export function gridMaterials(base, { kind = 1, rimLo = -1e9, rimHi = 1e9, additive = false, back = 0.25 } = {}) {
  const make = (side, mul) => new ShaderMaterial({
    uniforms: {
      ...base,
      uMul: { value: mul },
      uKind: { value: kind },
      uRimLo: { value: rimLo },
      uRimHi: { value: rimHi },
      uFadeCam: { value: [0, 0, 0] },
      uFadeFwd: { value: [0, 0, -1] },
      uFade: { value: [0, 0] }
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending
  });
  return { back: make(BackSide, back), front: make(FrontSide, 1) };
}

/** Default grid uniforms (values as grid.js createScene sets them) */
export function gridUniforms(over = {}) {
  const u = {
    uSize: { value: [1, 1] }, uScroll: { value: [0, 0] }, uPattern: { value: 0 },
    uCell: { value: [40, 40] }, uCount: { value: [0, 0] }, uMajorRow: { value: 4 }, uMajorCol: { value: 4 },
    uBorder: { value: true }, uWidthMinor: { value: 1 }, uWidthMajor: { value: 2 }, uSpacing: { value: 40 },
    uHexR: { value: 40 }, uDotR: { value: 2 }, uColor: { value: [0.6, 0.8, 1, 0.5] }, uColorMajor: { value: [0.6, 0.8, 1, 0.9] },
    uFill: { value: [0, 0, 0, 0] }, uScan: { value: [0.87, 0.88, 0.91, 1] }, uScanZ: { value: 0 }, uScanStrength: { value: 0 },
    uSwap: { value: false }, uPolarC: { value: [0, 0] }, uSpokes: { value: 12 }, uSpokeOff: { value: 0 },
    uProfile: { value: new Array(WELL_SEGMENTS + 1).fill(0) }, uArc: { value: new Array(WELL_SEGMENTS + 1).fill(0) },
    uHalfLen: { value: 0 }, uBack: { value: 0.25 }
  };
  for (const [k, v] of Object.entries(over)) u[k] = { value: v };
  return u;
}
