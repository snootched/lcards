/**
 * A sphere's layer set: the layer material on the body, the pictures it loads
 * and lets go, and the weights that ease in place.
 *
 * - One material draws the base map and up to eight layers; layers past eight
 *   get a further pass on the same geometry, so none is dropped.
 * - `opacity` and `visible` reach it through `live()` and only change a weight.
 * - A layer with several pictures plays them as a loop once the whole loop is
 *   loaded (uploading a picture blocks the page, so not while it plays).
 * - A layer loads nothing until it is first shown and gives its pictures back
 *   after a minute hidden. Every picture counts against the page's budget.
 *
 * @module core/astrometrics/layers/sphere-layers
 */
import { Mesh, Texture, ImageLoader, NoColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { parseLayerLiveKey } from '../names.js';
import { layerMaterial, blankTexture } from './layer-material.js';
import { normalizeLayers, loopAt, assignSlots, textureBytes, loadWidth, TextureBudget, SLOTS, RELEASE_AFTER } from './layer-list.js';

/** Every layer picture on the page (all astrometrics cards share the layers chunk, so this one budget) */
export const layerBudget = new TextureBudget();

const loader = new ImageLoader();
loader.setCrossOrigin('anonymous');

/**
 * A picture as a texture the layer material reads: no colour space (blended as
 * displayed), mipmaps (the globe is drawn at every size).
 * @param {any} image - an ImageBitmap flipped at decode, or an image element
 * @param {boolean} flipped
 */
function pictureTexture(image, flipped) {
  const t = new Texture(image);
  // (WebGL ignores flipY for an ImageBitmap: it is flipped when decoded)
  t.flipY = !flipped;
  t.premultiplyAlpha = false;
  t.colorSpace = NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * Load a picture at most `width` wide, decoded off the main thread where the browser can.
 * @param {string} url @param {number} width
 * @returns {Promise<{ texture: Texture, bytes: number }>}
 */
async function loadPicture(url, width) {
  const img = await loader.loadAsync(url);
  const w = Math.min(width, img.naturalWidth || img.width);
  const h = Math.max(1, Math.round(w * ((img.naturalHeight || img.height) / (img.naturalWidth || img.width || 1))));
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(img, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
      const texture = pictureTexture(bitmap, true);
      // once it is on the GPU the decoded picture can go: only the GPU copy is kept
      texture.onUpdate = () => { bitmap.close?.(); /** @type {any} */ (texture).onUpdate = null; };
      return { texture, bytes: textureBytes(w, h) };
    } catch {
      // (an engine that cannot flip or resize at decode: the image element as it is)
    }
  }
  return { texture: pictureTexture(img, false), bytes: textureBytes(img.naturalWidth || img.width, img.naturalHeight || img.height) };
}

/**
 * @typedef {Object} SphereLayers
 * @property {Mesh[]} meshes - the passes, first the body (or the first pass of layers alone)
 * @property {(dt: number) => boolean} tick - true while a loop plays
 * @property {(key: string, value: number | null) => boolean} live - a layer's opacity or visible, by layer id
 * @property {() => void} dispose
 * @property {() => any} debug
 */

/**
 * @param {any} cfg - the sphere's config
 * @param {import('../objects/common.js').BuildContext & { fileUrl?: (src: string) => Promise<string>, uploadTexture?: (t: Texture) => void }} ctx
 * @param {{ geometry: import('three').BufferGeometry, base: { map: Texture | null, color: number[], opacity: number } | null }} o -
 *   base: what the body shows under the layers; null when something else paints the body (fill.effect) and the layers go over it
 * @returns {SphereLayers | null} null without a layer that has a picture
 */
export function sphereLayers(cfg, ctx, o) {
  const defs = normalizeLayers(cfg.layers);
  if (!defs.length) return null;
  const passes = Math.max(1, Math.ceil(defs.length / SLOTS));
  const clear = blankTexture();
  /** @type {import('three').ShaderMaterial[]} */
  const mats = [];
  /** @type {Mesh[]} */
  const meshes = [];
  for (let p = 0; p < passes; p++) {
    const mat = layerMaterial({ base: p === 0 && !!o.base });
    if (p === 0 && o.base) {
      const u = mat.uniforms;
      if (o.base.map) {
        // blended as displayed, like the layers
        o.base.map.colorSpace = NoColorSpace;
        /** @type {any} */ (u.uBase).value = o.base.map;
        /** @type {any} */ (u.uBaseMode).value = 2;
      }
      /** @type {any} */ (u.uBaseColor).value = [o.base.color[0], o.base.color[1], o.base.color[2], o.base.color[3] ?? 1];
      /** @type {any} */ (u.uBaseOpacity).value = o.base.opacity;
    }
    if (p > 0 || !o.base) { mat.polygonOffsetFactor = -(p + 1); mat.polygonOffsetUnits = -(p + 1); }
    const mesh = new Mesh(o.geometry, mat);
    mesh.renderOrder = 0;
    mats.push(mat);
    meshes.push(mesh);
  }

  let disposed = false;
  /**
   * @typedef {Object} LayerState
   * @property {import('./layer-list.js').LayerDef} def
   * @property {number | null} opacity - a live value, null: as configured
   * @property {number | null} visible - how visible, 0..1 (a live value), null: as configured
   * @property {number} elapsed - ms its loop has played
   * @property {(Texture | null)[]} textures - by picture
   * @property {number} load - the load in flight (or done): a newer one, or a release, makes its pictures stale
   * @property {boolean} wanted @property {number} width @property {any} timer
   */
  /** @type {LayerState[]} */
  const layers = defs.map((def) => ({ def, opacity: null, visible: null, elapsed: 0, textures: def.frames.map(() => null), load: 0, wanted: false, width: 0, timer: undefined }));
  /** @type {import('./layer-list.js').SlotUse[]} */
  let slots = [];

  /** @param {LayerState} l */
  const weight = (l) => (l.opacity ?? l.def.opacity) * (l.visible ?? (l.def.visible ? 1 : 0));
  /** @param {LayerState} l */
  const loaded = (l) => l.textures.every(Boolean);

  /** @param {LayerState} l */
  function release(l) {
    l.load++;
    l.wanted = false;
    l.textures.forEach((t, i) => {
      if (!t) return;
      layerBudget.remove(t);
      t.dispose();
      l.textures[i] = null;
    });
  }

  /** @param {LayerState} l */
  function want(l) {
    clearTimeout(l.timer);
    l.timer = undefined;
    for (const t of l.textures) if (t) layerBudget.use(t, true);
    if (l.wanted) return;
    l.wanted = true;
    const gen = ++l.load;
    // a loop that would not fit beside what is in use loads smaller
    l.width = loadWidth(l.def.frames.length, layerBudget.inUse);
    l.def.frames.forEach((src, i) => {
      if (l.textures[i]) return;
      Promise.resolve(ctx.fileUrl ? ctx.fileUrl(src) : src).then((url) => loadPicture(url, l.width)).then(({ texture, bytes }) => {
        if (disposed || gen !== l.load) { texture.dispose(); return; }
        l.textures[i] = texture;
        // upload now, off the loop: a picture first drawn mid-loop would drop a frame there
        ctx.uploadTexture?.(texture);
        layerBudget.add(texture, bytes, () => {
          // the budget took it back (the page is over, and this layer is hidden)
          texture.dispose();
          if (l.textures[i] === texture) { l.textures[i] = null; l.wanted = false; }
        }, weight(l) > 0);
        update();
        ctx.requestFrame();
      }, (error) => {
        if (!disposed) lcardsLog.warn(`[Astrometrics] layer '${l.def.id}': could not load ${src}`, error?.message ?? error);
      });
    });
  }

  /** @param {LayerState} l */
  function idle(l) {
    for (const t of l.textures) if (t) layerBudget.use(t, false);
    if (l.timer !== undefined || !l.textures.some(Boolean)) return;
    l.timer = setTimeout(() => { l.timer = undefined; if (!(weight(l) > 0)) release(l); }, RELEASE_AFTER);
  }

  /** The weights and pictures as they are now, onto the materials */
  function update() {
    if (disposed) return;
    const draws = layers.map((l) => {
      const w = Math.min(1, Math.max(0, weight(l)));
      if (w > 0) want(l); else idle(l);
      // a loop plays once every picture is in; until then its first picture stands
      const at = loaded(l) ? loopAt(l.def.frames.length, l.def.interval, l.def.crossfade, l.elapsed) : { from: 0, to: 0, mix: 0 };
      return { weight: l.textures[at.from] && l.textures[at.to] ? w : 0, blend: l.def.blend, ...at };
    });
    slots = assignSlots(draws, SLOTS * passes);
    mats.forEach((mat, p) => {
      const u = /** @type {any} */ (mat.uniforms);
      for (let i = 0; i < SLOTS; i++) {
        const s = slots[p * SLOTS + i];
        u.uLayers.value[i] = s ? /** @type {any} */ (layers[s.layer]).textures[s.frame] : clear;
        u.uWeights.value[i] = s ? s.weight : 0;
        u.uBlends.value[i] = s ? s.blend : 0;
      }
    });
  }
  update();

  return {
    meshes,
    tick(dt) {
      let playing = false;
      for (const l of layers) {
        if (l.def.frames.length < 2 || !(weight(l) > 0) || !loaded(l)) continue;
        l.elapsed += dt;
        playing = true;
      }
      if (playing) update();
      return playing;
    },
    live(key, value) {
      const at = parseLayerLiveKey(key);
      const l = at ? layers.find((x) => x.def.id === at.layer) : undefined;
      if (!at || !l) return false;
      const v = typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : null;
      if (at.key === 'opacity') l.opacity = v; else l.visible = v;
      update();
      ctx.requestFrame();
      return true;
    },
    dispose() {
      disposed = true;
      for (const l of layers) { clearTimeout(l.timer); release(l); }
      for (const mat of mats) mat.dispose();
    },
    debug() {
      return {
        passes,
        slots: slots.map((s) => ({ layer: /** @type {any} */ (layers[s.layer]).def.id, frame: s.frame, weight: s.weight, blend: s.blend })),
        weights: mats.flatMap((mat) => [.../** @type {any} */ (mat.uniforms).uWeights.value]),
        layers: Object.fromEntries(layers.map((l) => [l.def.id, {
          weight: weight(l), loaded: l.textures.filter(Boolean).length, of: l.def.frames.length, width: l.width,
          playing: l.def.frames.length > 1 && weight(l) > 0 && loaded(l), elapsed: l.elapsed, releasing: l.timer !== undefined
        }])),
        bytes: layerBudget.bytes,
        inUse: layerBudget.inUse,
        limit: layerBudget.limit
      };
    }
  };
}
