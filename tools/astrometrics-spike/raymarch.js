/**
 * E6 step 6 spike (measure only): a box of gas raymarched through 3D noise,
 * added to a live astrometrics scene. Front-to-back accumulation, early out
 * at alpha 0.98, `steps` samples across the box, BackSide so it still
 * draws with the camera inside.
 */
import { Mesh, BoxGeometry, ShaderMaterial, BackSide, Vector3, AdditiveBlending, Data3DTexture, RedFormat, LinearFilter, RepeatWrapping } from 'three';
import { NOISE3_GLSL } from '../../src/core/astrometrics/effects/noise3-glsl.js';

/** A tileable 64^3 fBm texture (value noise, 4 octaves), made once */
let noiseTex = null;
function noiseTexture() {
  if (noiseTex) return noiseTex;
  const N = 64;
  const hash = (x, y, z, p) => {
    x = ((x % p) + p) % p; y = ((y % p) + p) % p; z = ((z % p) + p) % p;
    let h = (Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0x27d4eb2f)) >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x846ca68b) >>> 0; h ^= h >>> 16;
    return h / 4294967296;
  };
  const sm = (t) => t * t * (3 - 2 * t);
  const vnoise = (x, y, z, p) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
    const L = (a, b, t) => a + (b - a) * t;
    const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz, p);
    return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v), L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w);
  };
  const data = new Uint8Array(N * N * N);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0, amp = 0.5, f = 4, tot = 0;
    for (let o = 0; o < 4; o++) { v += amp * vnoise((x / N) * f, (y / N) * f, (z / N) * f, f); tot += amp; amp *= 0.5; f *= 2; }
    data[x + N * (y + N * z)] = Math.round((v / tot) * 255);
  }
  noiseTex = new Data3DTexture(data, N, N, N);
  noiseTex.format = RedFormat;
  noiseTex.minFilter = noiseTex.magFilter = LinearFilter;
  noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = RepeatWrapping;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

export function raymarchBox({ size = [220, 50, 220], steps = 48, color = [0.6, 0.4, 1], density = 6, tex = false } = {}) {
  const u = { uNoise: { value: tex ? noiseTexture() : null }, uCam: { value: new Vector3() }, uHalf: { value: new Vector3(size[0] / 2, size[1] / 2, size[2] / 2) }, uColor: { value: color }, uDensity: { value: density } };
  const material = new ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: BackSide,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${NOISE3_GLSL}
      precision highp sampler3D;
      uniform sampler3D uNoise;
      varying vec3 vLocal;
      uniform vec3 uCam;
      uniform vec3 uHalf;
      uniform vec3 uColor;
      uniform float uDensity;
      void main() {
        vec3 ro = uCam;
        vec3 rd = normalize( vLocal - uCam );
        vec3 inv = 1.0 / rd;
        vec3 t0 = ( -uHalf - ro ) * inv;
        vec3 t1 = ( uHalf - ro ) * inv;
        vec3 tmin = min( t0, t1 );
        vec3 tmax = max( t0, t1 );
        float a = max( max( tmin.x, tmin.y ), max( tmin.z, 0.0 ) );
        float b = min( min( tmax.x, tmax.y ), tmax.z );
        if ( b <= a ) discard;
        float dt = ( b - a ) / float( ${steps} );
        vec3 acc = vec3( 0.0 );
        float alpha = 0.0;
        for ( int i = 0; i < ${steps}; i++ ) {
          vec3 p = ro + rd * ( a + ( float( i ) + 0.5 ) * dt );
          vec3 q = p / uHalf;
          float fall = clamp( 1.0 - dot( q, q ) * 0.7, 0.0, 1.0 );
          ${tex ? 'float n = ( texture( uNoise, p * 0.0025 ).r * 0.7 + texture( uNoise, p * 0.006 ).r * 0.3 ) * 2.0 - 1.0;' : 'float n = lcFbm3( ivec3( 0 ), p * 0.025, 4 );'}
          float d = smoothstep( 0.05, 0.6, n ) * fall * uDensity * dt * 0.02;
          acc += ( 1.0 - alpha ) * uColor * d;
          alpha += ( 1.0 - alpha ) * d;
          if ( alpha > 0.98 ) break;
        }
        gl_FragColor = vec4( acc, alpha );
      }`
  });
  const mesh = new Mesh(new BoxGeometry(size[0], size[1], size[2]), material);
  mesh.renderOrder = 0.25;
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (_r, _s, camera) => { u.uCam.value.copy(camera.position); mesh.worldToLocal(u.uCam.value); };
  return mesh;
}
