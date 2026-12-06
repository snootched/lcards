/**
 * Flat LCARS drawing on WebGL (lazy chunk): the shapes LCARS screens are
 * made of (rectangles, strokes with round caps, discs, rings) and text, laid out
 * on the CPU each frame and drawn in two instanced calls.
 *
 * A scene calls `begin()`, adds shapes in painting order (later on top, as in a
 * 2D canvas), adds text (always over the shapes), then `end()`. Edges are
 * anti-aliased in the fragment shader from a signed distance, so they stay crisp
 * at any size. Coordinates are CSS px with a top-left origin; `frame.rotate()`
 * turns the whole drawing a quarter for tall cards.
 *
 * Text comes from one glyph atlas (the LCARS font drawn once into a texture,
 * redrawn when the font finishes loading), so moving numbers cost no uploads.
 *
 * @module core/packs/backgrounds/webgl/scenes/flat-kit
 */
import {
  Group, PlaneGeometry, InstancedBufferGeometry, InstancedBufferAttribute, Mesh, ShaderMaterial,
  CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NormalBlending, DoubleSide
} from 'three';

const SHAPE_VERT = /* glsl */ `
attribute vec4 aA;
attribute vec4 aB;
attribute vec4 aCol;
attribute float aKind;
varying vec2 vPx;
varying vec4 vA;
varying vec4 vB;
varying vec4 vCol;
varying float vKind;
void main() {
  vA = aA; vB = aB; vCol = aCol; vKind = aKind;
  vec2 p;
  if ( aKind < 0.5 ) {
    // rectangle: aA = x, y, w, h
    p = aA.xy + ( position.xy + 0.5 ) * aA.zw + position.xy * 2.0;
  } else if ( aKind < 1.5 ) {
    // stroke: aA = x0, y0, x1, y1; aB.x = width (round caps)
    vec2 d = aA.zw - aA.xy;
    float len = max( length( d ), 0.001 );
    vec2 t = d / len, n = vec2( -t.y, t.x );
    float r = aB.x * 0.5 + 1.0;
    p = aA.xy + t * ( ( position.x + 0.5 ) * ( len + 2.0 * r ) - r ) + n * position.y * 2.0 * r;
  } else {
    // disc / ring: aA = cx, cy, r; aB.x = ring width (0 = filled)
    p = aA.xy + position.xy * 2.0 * ( aA.z + 1.5 );
  }
  vPx = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 0.0, 1.0 );
}`;

const SHAPE_FRAG = /* glsl */ `
varying vec2 vPx;
varying vec4 vA;
varying vec4 vB;
varying vec4 vCol;
varying float vKind;
void main() {
  float d;
  if ( vKind < 0.5 ) {
    vec2 c = vA.xy + vA.zw * 0.5;
    vec2 q = abs( vPx - c ) - vA.zw * 0.5;
    d = length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 );
  } else if ( vKind < 1.5 ) {
    vec2 pa = vPx - vA.xy, ba = vA.zw - vA.xy;
    float h = clamp( dot( pa, ba ) / max( dot( ba, ba ), 0.0001 ), 0.0, 1.0 );
    d = length( pa - ba * h ) - vB.x * 0.5;
  } else {
    float r = length( vPx - vA.xy );
    d = vB.x > 0.0 ? abs( r - vA.z + vB.x * 0.5 ) - vB.x * 0.5 : r - vA.z;
  }
  float a = clamp( 0.5 - d, 0.0, 1.0 ) * vCol.a;
  if ( a <= 0.0 ) discard;
  gl_FragColor = vec4( vCol.rgb * a, a );
}`;

const GLYPH_VERT = /* glsl */ `
attribute vec4 aG;
attribute vec4 aUv;
attribute vec4 aCol;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  // aG = x, y (top-left), w, h; aUv = u0, v0, u1, v1
  vec2 f = position.xy + 0.5;
  vUv = mix( aUv.xy, aUv.zw, f );
  vCol = aCol;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( aG.xy + f * aG.zw, 0.0, 1.0 );
}`;

const GLYPH_FRAG = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  float a = texture2D( uAtlas, vUv ).a * vCol.a;
  if ( a <= 0.003 ) discard;
  gl_FragColor = vec4( vCol.rgb * a, a );
}`;

/** Characters in the atlas */
const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-./:·%';
/** Atlas glyph size (px) and layout */
const GLYPH_PX = 64;
const CELL_W = 48;
const CELL_H = 80;
const COLS = 16;
const FONT = "'Antonio', 'Roboto Condensed', 'Arial Narrow', sans-serif";

const material = () => ({
  transparent: true,
  premultipliedAlpha: true,
  depthTest: false,
  depthWrite: false,
  blending: NormalBlending,
  // the camera's y points down, which turns the quads' winding round
  side: DoubleSide,
});

/**
 * @param {Record<string, Float32Array>} attrs - name -> data (item size from the name table)
 * @param {Record<string, number>} sizes
 * @param {number} max
 */
function batchGeometry(attrs, sizes, max) {
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  /** @type {Record<string, InstancedBufferAttribute>} */
  const out = {};
  for (const [name, data] of Object.entries(attrs)) {
    const attr = new InstancedBufferAttribute(data, sizes[name]);
    attr.setUsage(35048); // DynamicDrawUsage
    geometry.setAttribute(name, attr);
    out[name] = attr;
  }
  geometry.instanceCount = 0;
  return { geometry, plane, attrs: out, max };
}

/**
 * @typedef {[number, number, number, number]} RGBA - 0-1 channels and alpha
 */

/**
 * @param {{ maxShapes?: number, maxGlyphs?: number }} [opts]
 */
export function createFlatKit({ maxShapes = 6000, maxGlyphs = 1500 } = {}) {
  // --- shapes ---
  const sA = new Float32Array(maxShapes * 4), sB = new Float32Array(maxShapes * 4);
  const sCol = new Float32Array(maxShapes * 4), sKind = new Float32Array(maxShapes);
  const shapes = batchGeometry({ aA: sA, aB: sB, aCol: sCol, aKind: sKind }, { aA: 4, aB: 4, aCol: 4, aKind: 1 }, maxShapes);
  const shapeMat = new ShaderMaterial({ vertexShader: SHAPE_VERT, fragmentShader: SHAPE_FRAG, ...material() });
  const shapeMesh = new Mesh(shapes.geometry, shapeMat);
  shapeMesh.frustumCulled = false;

  // --- glyphs ---
  const canvas = document.createElement('canvas');
  canvas.width = COLS * CELL_W;
  canvas.height = Math.ceil(CHARS.length / COLS) * CELL_H;
  const atlas = new CanvasTexture(canvas);
  atlas.premultiplyAlpha = true;
  atlas.minFilter = LinearMipmapLinearFilter;
  atlas.magFilter = LinearFilter;
  /** advance per char, as a share of the font size */
  const advance = new Map();
  function drawAtlas() {
    const c = canvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.font = `400 ${GLYPH_PX}px ${FONT}`;
    c.fillStyle = '#fff';
    c.textBaseline = 'alphabetic';
    [...CHARS].forEach((ch, i) => {
      const x = (i % COLS) * CELL_W, y = Math.floor(i / COLS) * CELL_H;
      c.fillText(ch, x + 2, y + GLYPH_PX);
      advance.set(ch, Math.min(CELL_W - 4, c.measureText(ch).width) / GLYPH_PX);
    });
    advance.set(' ', 0.25);
    atlas.needsUpdate = true;
  }
  drawAtlas();
  // the LCARS font may still be loading: draw again when it arrives
  document.fonts?.load?.(`400 ${GLYPH_PX}px Antonio`).then(drawAtlas, () => {});

  const gG = new Float32Array(maxGlyphs * 4), gUv = new Float32Array(maxGlyphs * 4), gCol = new Float32Array(maxGlyphs * 4);
  const glyphs = batchGeometry({ aG: gG, aUv: gUv, aCol: gCol }, { aG: 4, aUv: 4, aCol: 4 }, maxGlyphs);
  const glyphMat = new ShaderMaterial({ uniforms: { uAtlas: { value: atlas } }, vertexShader: GLYPH_VERT, fragmentShader: GLYPH_FRAG, ...material() });
  const glyphMesh = new Mesh(glyphs.geometry, glyphMat);
  glyphMesh.frustumCulled = false;
  glyphMesh.renderOrder = 1;

  const group = new Group();
  group.add(shapeMesh, glyphMesh);

  let ns = 0, ng = 0;

  /** @param {number} kind @param {number[]} a @param {number} b @param {RGBA} col */
  function push(kind, a, b, col) {
    if (ns >= maxShapes || col[3] <= 0) return;
    const i = ns * 4;
    sA[i] = a[0]; sA[i + 1] = a[1]; sA[i + 2] = a[2]; sA[i + 3] = a[3];
    sB[i] = b; sB[i + 1] = 0; sB[i + 2] = 0; sB[i + 3] = 0;
    sCol[i] = col[0]; sCol[i + 1] = col[1]; sCol[i + 2] = col[2]; sCol[i + 3] = col[3];
    sKind[ns] = kind;
    ns++;
  }

  const kit = {
    group,
    begin() { ns = 0; ng = 0; },
    /** @param {number} x @param {number} y @param {number} w @param {number} h @param {RGBA} col */
    rect(x, y, w, h, col) {
      if (w < 0) { x += w; w = -w; }
      if (h < 0) { y += h; h = -h; }
      if (w > 0 && h > 0) push(0, [x, y, w, h], 0, col);
    },
    /** @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 @param {number} width @param {RGBA} col */
    line(x0, y0, x1, y1, width, col) { push(1, [x0, y0, x1, y1], width, col); },
    /**
     * A smooth curve as joined strokes.
     * @param {(t: number) => [number, number]} f - t from 0 to 1
     * @param {number} steps @param {number} width @param {RGBA} col
     */
    curve(f, steps, width, col) {
      let [px, py] = f(0);
      for (let k = 1; k <= steps; k++) {
        const [x, y] = f(k / steps);
        push(1, [px, py, x, y], width, col);
        px = x; py = y;
      }
    },
    /** @param {number} cx @param {number} cy @param {number} r @param {RGBA} col */
    disc(cx, cy, r, col) { push(2, [cx, cy, r, 0], 0, col); },
    /** @param {number} cx @param {number} cy @param {number} r @param {number} width @param {RGBA} col */
    ring(cx, cy, r, width, col) { push(2, [cx, cy, r, 0], Math.max(0.5, width), col); },
    /**
     * Text with its baseline at y.
     * @param {string} str @param {number} x @param {number} y @param {number} size @param {RGBA} col
     * @param {'left'|'center'|'right'} [align]
     */
    text(str, x, y, size, col, align = 'left') {
      const s = String(str).toUpperCase();
      let w = 0;
      for (const ch of s) w += (advance.get(ch) ?? 0.5) * size;
      let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      const scale = size / GLYPH_PX;
      for (const ch of s) {
        const i = CHARS.indexOf(ch);
        if (i >= 0 && ng < maxGlyphs && col[3] > 0) {
          const ax = (i % COLS) * CELL_W, ay = Math.floor(i / COLS) * CELL_H;
          const j = ng * 4;
          gG[j] = cx - 2 * scale; gG[j + 1] = y - GLYPH_PX * scale; gG[j + 2] = CELL_W * scale; gG[j + 3] = CELL_H * scale;
          // the texture is flipped (v up): v0 is the cell's top
          gUv[j] = ax / canvas.width; gUv[j + 1] = 1 - ay / canvas.height;
          gUv[j + 2] = (ax + CELL_W) / canvas.width; gUv[j + 3] = 1 - (ay + CELL_H) / canvas.height;
          gCol[j] = col[0]; gCol[j + 1] = col[1]; gCol[j + 2] = col[2]; gCol[j + 3] = col[3];
          ng++;
        }
        cx += (advance.get(ch) ?? 0.5) * size;
      }
      return w;
    },
    end() {
      shapes.geometry.instanceCount = ns;
      glyphs.geometry.instanceCount = ng;
      for (const a of Object.values(shapes.attrs)) { a.needsUpdate = true; a.clearUpdateRanges?.(); a.addUpdateRange?.(0, ns * a.itemSize); }
      for (const a of Object.values(glyphs.attrs)) { a.needsUpdate = true; a.clearUpdateRanges?.(); a.addUpdateRange?.(0, ng * a.itemSize); }
    },
    /**
     * Turn the drawing a quarter for a tall card: local (along, across) maps to
     * (across, h - along), so local x runs up the card.
     * @param {boolean} on @param {number} h - card height
     */
    rotate(on, h) {
      group.rotation.z = on ? -Math.PI / 2 : 0;
      group.position.set(0, on ? h : 0, 0);
    },
    dispose() {
      shapes.geometry.dispose(); shapes.plane.dispose(); shapeMat.dispose();
      glyphs.geometry.dispose(); glyphs.plane.dispose(); glyphMat.dispose();
      atlas.dispose();
    }
  };
  return kit;
}

/**
 * Seeded hash of an integer to 0..1 (stable per lens, bar, node).
 * @param {number} n
 */
export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
