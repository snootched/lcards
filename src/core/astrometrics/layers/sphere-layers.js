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
 * - A catalogue layer (`layer: clouds`) takes its pictures from the weather
 *   layer service: it picks a frame from the layer's frame list for the scene
 *   date (frames.js), loads it, and crossfades from the frame it showed. It
 *   picks again when the date moves and when a new frame arrives. A frame a newer
 *   model run replaces is loaded again, and the old picture stands until then.
 *
 * @module core/astrometrics/layers/sphere-layers
 */
import { Mesh, Texture, ImageLoader, NoColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { parseLayerLiveKey } from '../names.js';
import { layerMaterial, blankTexture } from './layer-material.js';
import { normalizeLayers, loopAt, assignSlots, textureBytes, loadWidth, detailWidth, boxUv, WHOLE_BOX, TextureBudget, SLOTS, RELEASE_AFTER, SMALL_WIDTH } from './layer-list.js';
import { pickFrame, renewal, nearerHour, aheadWant, isStale, tagLine, tagStatus, PICK_REST, SPARE_FRAMES, PLAY_SPARES, MOVING_RATE, REASK_AFTER, RENEW_AFTER } from './frames.js';

/** Every layer picture on the page (all astrometrics cards share the layers chunk, so this one budget) */
export const layerBudget = new TextureBudget();

/** How strong a held picture is drawn, of its layer's own weight */
const HELD_WEIGHT = 0.4;
/** How long a frame that failed is left alone before it is asked for again, ms */
const FAILED_REST = 30_000;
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
 * @returns {Promise<{ texture: Texture, bytes: number, size: number[] }>} size: the pixels it was loaded at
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
      return { texture, bytes: textureBytes(w, h), size: [w, h] };
    } catch {
      // (an engine that cannot flip or resize at decode: the image element as it is)
    }
  }
  return { texture: pictureTexture(img, false), bytes: textureBytes(img.naturalWidth || img.width, img.naturalHeight || img.height), size: [img.naturalWidth || img.width, img.naturalHeight || img.height] };
}

/**
 * @typedef {Object} SphereLayers
 * @property {Mesh[]} meshes - the passes, first the body (or the first pass of layers alone)
 * @property {(dt: number) => boolean} tick - true while a loop plays
 * @property {(key: string, value: number | null) => boolean} live - a layer's opacity or visible, by layer id
 * @property {(direction: number[]) => void} setSun - toward the Sun in the body's own frame (day and night shading)
 * @property {(strength: number) => void} setRim - how strong the air at the limb is
 * @property {() => void} dispose
 * @property {() => (import('./frames.js').LayerTag & { line: string })[]} tags - a source tag for each visible catalogue layer, in list order, with its line of text
 * @property {() => any} debug
 */

/**
 * A catalogue layer's frames. `textures[0]` is the frame shown and `textures[1]` the one it fades to.
 * @typedef {Object} FeedState
 * @property {string | null} shown - the shown frame's key (its data time) @property {string | null} next
 * @property {number} mix - how far the fade to `next` is, 0..1
 * @property {Map<string, { texture: Texture, bytes: number }>} spare - frames kept beside the shown one
 * @property {Map<string, { dataTime: string, basis: string, run: string | null, fetched?: string | null }>} meta - by key (fetched: when the integration received the picture)
 * @property {Map<string, string>} resolved - what the endpoint sent for a time asked: asked time -> frame key
 * @property {string | null} loading - the key being loaded
 * @property {string | null} lastPick @property {number} pickedAt
 * @property {'ok' | 'loading' | 'nodata' | 'noservice' | 'off'} state @property {boolean} stale
 * @property {boolean} [failing] - the integration's last fetch of the layer failed (its frame list says so)
 * @property {string | null} none - a time the endpoint had nothing for (until the frame list changes)
 * @property {(() => void) | null} unwatch @property {any} timer @property {any} retry
 * @property {string | null} asked - the time the integration was last asked to fetch @property {number} askedAt
 * @property {number} rate - how fast the scene date moves, date ms per wall ms (0 for a jump) @property {number} rawRate - the last sample @property {number | null} wantWas @property {number} wantAt
 * @property {string | null} readying - the frame being made ready ahead of a moving date @property {string | null} askedAhead @property {number} askedAheadAt
 * @property {Map<string, number>} resting - frames that did not come, and until when each is left alone (performance.now())
 * @property {string | null} renewed - the last frame asked for again because of a newer model run @property {number} renewedAt
 * @property {string | null} nearer - the forecast hour asked for last, between the frame shown and the date @property {number} nearerAt
 */

/**
 * @param {any} cfg - the sphere's config
 * @param {import('../objects/common.js').BuildContext & { fileUrl?: (src: string) => Promise<string>, uploadTexture?: (t: Texture) => void }} ctx -
 *   `ctx.weather` is the weather layer service (catalogue layers), `ctx.layersChanged` tells the card its source tags changed
 * @param {{ geometry: import('three').BufferGeometry, base: { map: Texture | null, color: number[], opacity: number } | null,
 *   look?: { lighting: boolean, shade: number, terminator: number, night: Texture | null, rim: number[] | null } | null, detail?: boolean }} o -
 *   base: what the body shows under the layers; null when something else paints the body (fill.effect) and the layers go over it.
 *   look: the planet look (day and night, a night map, the air at the limb); with one the body uses this material even without layers.
 *   detail: a picture of a box loads at its own width (a map, where it is seen close); a globe keeps the usual width
 * @returns {SphereLayers | null} null with nothing to draw: no layer that has a picture and no planet look
 */
export function sphereLayers(cfg, ctx, o) {
  const defs = normalizeLayers(cfg.layers);
  if (!defs.length && !(o.look && o.base)) return null;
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
    if (o.look) {
      // day and night reach every pass (a lit layer in a later pass darkens too); the night map and the limb only the body
      const u = /** @type {any} */ (mat.uniforms);
      u.uLighting.value = o.look.lighting ? 1 : 0;
      u.uShade.value = o.look.shade;
      u.uTerminator.value = o.look.terminator;
      if (p === 0 && o.base) {
        if (o.look.night) { o.look.night.colorSpace = NoColorSpace; u.uNight.value = o.look.night; u.uNightOn.value = 1; }
        if (o.look.rim) u.uRim.value = [...o.look.rim];
      }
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
   * @property {FeedState | null} feed - a catalogue layer's frames
   */
  /** @type {LayerState[]} */
  const layers = defs.map((def) => ({
    def, opacity: null, visible: null, elapsed: 0, textures: def.layer ? [null, null] : def.frames.map(() => null), load: 0, wanted: false, width: 0, timer: undefined,
    feed: def.layer ? { shown: null, next: null, mix: 0, spare: new Map(), meta: new Map(), resolved: new Map(), loading: null, lastPick: null, pickedAt: 0, state: 'loading', stale: false, none: null, asked: null, askedAt: 0, rate: 0, rawRate: 0, wantWas: null, wantAt: 0, readying: null, askedAhead: null, askedAheadAt: 0, renewed: null, renewedAt: 0, nearer: null, nearerAt: 0, resting: new Map(), unwatch: null, timer: undefined, retry: undefined } : null
  }));
  const weather = /** @type {any} */ (ctx).weather ?? null;
  /** Where each picture of a box lies on the body (a picture of the globe has no entry) @type {WeakMap<object, readonly number[]>} */
  const boxes = new WeakMap();
  /** @param {Texture} texture @param {any} extent - the frame's own, as the endpoint said @param {number[]} size */
  const place = (texture, extent, size) => { const box = boxUv(extent); if (box !== WHOLE_BOX) boxes.set(texture, box); pixels.set(texture, size); };
  /** The pixels each catalogue frame was loaded at @type {WeakMap<object, number[]>} */
  const pixels = new WeakMap();
  /**
   * The width a catalogue layer's frame loads at, and the size to ask the endpoint for
   * (none: the picture as it is kept).
   * @param {LayerState} l @returns {{ width: number, ask: number | undefined }}
   */
  function frameWidth(l) {
    const size = weather?.layer(l.def.layer)?.size;
    const own = Number(size?.[0]) || 0;
    const width = o.detail ? detailWidth(l.width, size, 2, layerBudget.inUse) : l.width;
    return { width, ask: own > width || width <= SMALL_WIDTH ? width : undefined };
  }
  const tagsChanged = () => /** @type {any} */ (ctx).layersChanged?.();
  /** @type {import('./layer-list.js').SlotUse[]} */
  let slots = [];

  /** @param {LayerState} l */
  const weight = (l) => (l.opacity ?? l.def.opacity ?? (l.feed ? weather?.layer(l.def.layer)?.default_opacity : null) ?? 1) * (l.visible ?? (l.def.visible ? 1 : 0));
  /** @param {LayerState} l */
  const loaded = (l) => (l.feed ? !!l.textures[0] : l.textures.every(Boolean));

  // ── Catalogue layers ──────────────────────────────────────────────────────

  /** @param {LayerState} l @param {FeedState['state']} state */
  function setState(l, state) {
    const f = /** @type {FeedState} */ (l.feed);
    if (f.state === state) return;
    f.state = state;
    update();
    ctx.requestFrame();
    tagsChanged();
  }

  /** Free a frame's texture @param {{ texture: Texture }} held */
  function drop(held) {
    layerBudget.remove(held.texture);
    held.texture.dispose();
  }

  /**
   * The shown frame steps aside for another: kept as a spare (stepping back does not reload), the
   * oldest spares let go. A frame that makes way for a newer run of itself is not kept.
   * @param {LayerState} l @param {string | null} by - the frame that replaces it
   */
  function stash(l, by) {
    const f = /** @type {FeedState} */ (l.feed);
    const texture = l.textures[0];
    if (!texture || !f.shown) return;
    const key = f.shown;
    if (key === by) { drop({ texture }); return; }
    const held = f.spare.get(key);
    if (held && held.texture !== texture) drop(held);
    f.spare.delete(key);
    f.spare.set(key, { texture, bytes: 0 });
    layerBudget.use(texture, false);
    trimSpares(f);
  }

  /** Let the oldest spares go: one is kept, a few while the date moves (a played timeline steps back and forth without loading) @param {FeedState} f */
  function trimSpares(f) {
    while (f.spare.size > (Math.abs(f.rate) > MOVING_RATE ? PLAY_SPARES : SPARE_FRAMES)) {
      const [oldest, held] = /** @type {[string, { texture: Texture, bytes: number }]} */ (f.spare.entries().next().value);
      f.spare.delete(oldest);
      drop(held);
    }
  }

  /** A frame that did not come rests before it is asked for again: step() runs many times a second @param {FeedState} f @param {string} target @param {number} ms */
  function rest(f, target, ms) {
    f.resting.set(target, performance.now() + ms);
  }

  /** @param {FeedState} f @param {string} target */
  function resting(f, target) {
    const until = f.resting.get(target);
    if (until === undefined) return false;
    if (performance.now() < until) return true;
    f.resting.delete(target);
    return false;
  }

  /** Start the fade to a frame that is on the GPU @param {LayerState} l @param {string} key @param {Texture} texture */
  function fadeTo(l, key, texture) {
    const f = /** @type {FeedState} */ (l.feed);
    layerBudget.use(texture, true);
    if (!l.textures[0] || !(l.def.crossfade > 0)) {
      stash(l, key);
      l.textures[0] = texture;
      f.shown = key;
    } else {
      // (a fade under way lands at once: the frame it reached becomes the one this fade leaves)
      if (l.textures[1] && f.next) { stash(l, f.next); l.textures[0] = l.textures[1]; f.shown = f.next; }
      l.textures[1] = texture;
      f.next = key;
      f.mix = 0;
    }
    f.state = 'ok';
    update();
    ctx.requestFrame();
    tagsChanged();
  }

  /** The budget took a frame back: a spare, or while the layer is hidden the frame it showed @param {LayerState} l @param {Texture} texture */
  function taken(l, texture) {
    const f = /** @type {FeedState} */ (l.feed);
    texture.dispose();
    for (const [k, held] of f.spare) if (held.texture === texture) f.spare.delete(k);
    if (l.textures[0] === texture) { l.textures[0] = l.textures[1]; f.shown = f.next; l.textures[1] = null; f.next = null; f.mix = 0; }
    else if (l.textures[1] === texture) { l.textures[1] = null; f.next = null; f.mix = 0; }
  }

  /**
   * The date is moving (a timeline played or dragged): make the frame it reaches next ready as a
   * spare, so the layer fades to it without a load; a frame the cache lacks is asked for now.
   * @param {LayerState} l @param {any} info @param {number} want @param {number} at
   */
  function lookAhead(l, info, want, at) {
    const f = /** @type {FeedState} */ (l.feed);
    const list = weather.frames(l.def.layer);
    const ahead = aheadWant(list, info.time, want, f.rate);
    if (ahead === null) return;
    const pick = pickFrame(list, info.time, ahead);
    const target = pick.key ?? pick.ask;
    if (!target || target === 'latest' || target === f.none) return;
    const key = f.resolved.get(target) ?? target;
    if (key === f.shown || key === f.next || f.spare.has(key) || f.loading === target || f.readying === target || resting(f, `ahead|${target}`)) return;
    if (pick.state === 'loading') {
      if (f.askedAhead === target && at - f.askedAheadAt < REASK_AFTER) return;
      f.askedAhead = target;
      f.askedAheadAt = at;
      weather.requestFrame(l.def.layer, target).then((/** @type {string} */ state) => { if (state === 'none' && !disposed) f.none = target; });
      return;
    }
    if (pick.state !== 'ok') return;
    const gen = l.load;
    f.readying = target;
    const stale = () => disposed || gen !== l.load || f.readying !== target;
    const { width, ask } = frameWidth(l);
    weather.loadFrame(l.def.layer, target, ask).then(async (/** @type {import('../../services/WeatherLayerService.js').WeatherFrameResult} */ result) => {
      if (stale()) return;
      if (result.status !== 'ok' || !result.blob) { f.readying = null; rest(f, `ahead|${target}`, FAILED_REST); return; }
      const got = result.dataTime ?? target;
      f.resolved.set(target, got);
      f.meta.set(got, { dataTime: got, basis: result.basis ?? 'observed', run: result.run ?? null, fetched: result.fetched ?? null });
      if (got === f.shown || got === f.next || f.spare.has(got)) { f.readying = null; return; }
      const url = URL.createObjectURL(result.blob);
      try {
        const { texture, bytes, size: loadedAt } = await loadPicture(url, width);
        if (stale()) { texture.dispose(); return; }
        f.readying = null;
        place(texture, result.extent, loadedAt);
        ctx.uploadTexture?.(texture);
        layerBudget.add(texture, bytes, () => taken(l, texture), false);
        f.spare.set(got, { texture, bytes: 0 });
        trimSpares(f);
      } catch (error) {
        if (!stale()) { f.readying = null; rest(f, `ahead|${target}`, FAILED_REST); lcardsLog.warn(`[Astrometrics] layer '${l.def.id}': frame ${target} did not decode`, /** @type {any} */ (error)?.message ?? error); }
      } finally {
        URL.revokeObjectURL(url);
      }
    }, () => { if (!stale()) f.readying = null; });
  }

  /**
   * The source has a newer model run than the frame shown was made from: ask the integration for
   * the frame again, and load it once the list has it. The picture shown stands meanwhile.
   * @param {LayerState} l @param {string} key - the frame shown @param {number} at
   */
  function renew(l, key, at) {
    const f = /** @type {FeedState} */ (l.feed);
    if (f.loading || Math.abs(f.rate) > MOVING_RATE) return;
    const list = weather.frames(l.def.layer);
    const shown = f.meta.get(key);
    const what = renewal(list, key, shown?.run, Date.now(), shown?.fetched);
    if (!what) return;
    const listed = list.frames.find((/** @type {any} */ x) => x.time === key);
    const mark = `${what}|${key}|${listed.run}|${listed.fetched ?? ''}`;
    if (f.renewed === mark && at - f.renewedAt < RENEW_AFTER) return;
    f.renewed = mark;
    f.renewedAt = at;
    if (what === 'ask') weather.requestFrame(l.def.layer, key);
    else loadFrame(l, key, true);
  }

  /**
   * The frame shown is a forecast hour with a nearer one between it and the date: ask the integration
   * for that hour. It shows once the list has it; until then the picture shown stands.
   * @param {LayerState} l @param {any} info @param {string} key - the frame shown @param {number} want @param {number} at
   */
  function nearer(l, info, key, want, at) {
    const f = /** @type {FeedState} */ (l.feed);
    if (Math.abs(f.rate) > MOVING_RATE) return;
    const hour = nearerHour(weather.frames(l.def.layer), info.time, want, key);
    if (!hour || (f.nearer === hour && at - f.nearerAt < RENEW_AFTER)) return;
    f.nearer = hour;
    f.nearerAt = at;
    weather.requestFrame(l.def.layer, hour);
  }

  /**
   * Load a frame and fade to it.
   * @param {LayerState} l @param {string} ask - a time, or `latest`
   * @param {boolean} [again] - the frame shown, from a newer run or received again: until it is here nothing changes
   */
  function loadFrame(l, ask, again = false) {
    const f = /** @type {FeedState} */ (l.feed);
    const gen = l.load;
    f.loading = ask;
    const stale = () => disposed || gen !== l.load || f.loading !== ask;
    const { width, ask: size } = frameWidth(l);
    weather.loadFrame(l.def.layer, ask === 'latest' ? null : ask, size, again ? { fresh: true } : undefined).then(async (/** @type {import('../../services/WeatherLayerService.js').WeatherFrameResult} */ result) => {
      if (stale()) return;
      const current = () => f.next ?? f.shown;
      // (the same picture as the one shown: from the same run and received at the same moment)
      const same = (result.run ?? null) === (f.meta.get(ask)?.run ?? null) && (result.fetched ?? null) === (f.meta.get(ask)?.fetched ?? null);
      if (again && (result.status !== 'ok' || !result.blob || (result.dataTime ?? ask) !== current() || same)) {
        // (not there yet, or the date has moved on: the picture shown stands, and renew() tries again)
        f.loading = null;
        return;
      }
      if (result.status !== 'ok' || !result.blob) {
        f.loading = null;
        clearTimeout(f.retry);
        if (result.status === 'none') { f.none = ask; setState(l, 'nodata'); return; }
        if (result.status === 'disabled') { setState(l, 'off'); return; }
        // being fetched (or the request failed): the last frame stays up, and it is asked for again
        setState(l, 'loading');
        const wait = result.status === 'fetching' ? (result.retryAfter ?? 10) * 1000 : FAILED_REST;
        rest(f, ask, wait);
        f.retry = setTimeout(() => { f.resting.delete(ask); step(l, true); }, wait);
        return;
      }
      const key = result.dataTime ?? ask;
      f.resolved.set(ask, key);
      const meta = { dataTime: key, basis: result.basis ?? 'observed', run: result.run ?? null, fetched: result.fetched ?? null };
      // (the tag of a frame shown keeps its run until the newer picture is up)
      if (!again) f.meta.set(key, meta);
      if (!again && (key === f.shown || key === f.next)) { f.loading = null; setState(l, 'ok'); tagsChanged(); return; }
      const url = URL.createObjectURL(result.blob);
      try {
        const { texture, bytes, size: loadedAt } = await loadPicture(url, width);
        if (stale()) { texture.dispose(); return; }
        f.loading = null;
        if (again && key !== current()) { texture.dispose(); return; }
        f.meta.set(key, meta);
        place(texture, result.extent, loadedAt);
        ctx.uploadTexture?.(texture);
        layerBudget.add(texture, bytes, () => taken(l, texture), true);
        fadeTo(l, key, texture);
      } catch (error) {
        if (!stale()) { f.loading = null; rest(f, ask, FAILED_REST); lcardsLog.warn(`[Astrometrics] layer '${l.def.id}': frame ${key} did not decode`, /** @type {any} */ (error)?.message ?? error); }
      } finally {
        URL.revokeObjectURL(url);
      }
    });
  }

  /**
   * Pick the layer's frame for the scene date and move to it. A new choice rests PICK_REST
   * before it is loaded, so a timeline drag loads only where it stops.
   * @param {LayerState} l @param {boolean} [now] - the choice has rested (a retry, a new frame list)
   */
  function step(l, now = false) {
    const f = l.feed;
    if (disposed || !f || !l.wanted) return;
    if (!weather?.available) { setState(l, 'noservice'); return; }
    const info = weather.layer(l.def.layer);
    if (!info) { setState(l, weather.catalogueNow ? 'nodata' : 'loading'); return; }
    if (!info.enabled || !info.available) { setState(l, 'off'); return; }
    const want = l.def.time === 'clock' ? (ctx.date?.() ?? Date.now()) : l.def.time;
    const pick = pickFrame(weather.frames(l.def.layer), info.time, want);
    const target = pick.key ?? pick.ask;
    const at = performance.now();
    // how fast the date moves (sampled over a tenth of a second or more), and the frame it reaches next
    if (typeof want === 'number') {
      if (f.wantWas === null) { f.wantWas = want; f.wantAt = at; }
      else if (at - f.wantAt >= 100) {
        // (two samples the same way: one alone is a jump of the date, not motion)
        const raw = (want - f.wantWas) / (at - f.wantAt);
        f.rate = Math.abs(f.rawRate) > MOVING_RATE && Math.sign(raw) === Math.sign(f.rawRate) ? raw : 0;
        f.rawRate = raw; f.wantWas = want; f.wantAt = at;
      }
      if (Math.abs(f.rate) > MOVING_RATE) lookAhead(l, info, want, at);
    }
    // (a frame that is ready as a spare costs nothing to show: no rest for it)
    const ready = !!target && f.spare.has(f.resolved.get(target) ?? target);
    if (target !== f.lastPick) { f.lastPick = target; f.pickedAt = at; if (!now && !ready) return; }
    else if (!now && !ready && at - f.pickedAt < PICK_REST) return;
    if (pick.state === 'nodata' || target === null || target === f.none) {
      if (pick.state !== 'loading') setState(l, 'nodata');
      return;
    }
    const key = f.resolved.get(target) ?? target;
    if (key === (f.next ?? f.shown)) {
      if (f.state !== 'ok') setState(l, 'ok');
      // (a frame that has grown stale says so on its tag)
      const stale = isStale(info.time, key, typeof want === 'number' ? want : Date.now());
      if (stale !== f.stale) { f.stale = stale; tagsChanged(); }
      renew(l, key, at);
      if (typeof want === 'number') nearer(l, info, key, want, at);
      return;
    }
    if (f.loading === target || resting(f, target)) return;
    if (key === f.shown && f.next) {
      // back to the frame the fade was leaving: the fade turns round where it is
      const leaving = l.textures[0];
      l.textures[0] = l.textures[1]; l.textures[1] = leaving;
      f.shown = f.next; f.next = key; f.mix = 1 - f.mix;
      update();
      ctx.requestFrame();
      tagsChanged();
      return;
    }
    const spare = f.spare.get(key);
    if (spare) { f.spare.delete(key); fadeTo(l, key, spare.texture); return; }
    if (pick.state === 'loading') {
      // The cache lacks it and the source offers it: the integration is asked to fetch it, and the
      // layer waits for the frame to appear in its list (an HTTP request for it would only fail until then).
      if (f.state !== 'loading') setState(l, 'loading');
      if (f.asked === target && at - f.askedAt < REASK_AFTER) return;
      f.asked = target;
      f.askedAt = at;
      const gen = l.load;
      weather.requestFrame(l.def.layer, target === 'latest' ? null : target).then((/** @type {string} */ state) => {
        if (disposed || gen !== l.load || f.asked !== target) return;
        if (state === 'none') { f.none = target; setState(l, 'nodata'); }
        else if (state === 'disabled') setState(l, 'off');
      });
      return;
    }
    loadFrame(l, target);
  }

  /** @param {LayerState} l */
  function watch(l) {
    const f = /** @type {FeedState} */ (l.feed);
    if (f.unwatch || !weather) { step(l, true); return; }
    f.unwatch = weather.watch(l.def.layer, () => {
      f.none = null; f.resolved.clear(); f.resting.clear(); step(l, true); update();
      // (the list says whether the layer's fetch fails: its tag follows)
      const failing = weather.frames(l.def.layer)?.failing === true;
      if (failing !== f.failing) { f.failing = failing; tagsChanged(); }
    });
    f.timer = setInterval(() => step(l), PICK_REST);
    step(l, true);
  }

  /** @param {LayerState} l */
  function unwatch(l) {
    const f = /** @type {FeedState} */ (l.feed);
    f.unwatch?.();
    f.unwatch = null;
    clearInterval(f.timer);
    clearTimeout(f.retry);
    f.timer = f.retry = undefined;
    for (const held of f.spare.values()) drop(held);
    f.spare.clear();
    f.resolved.clear();
    f.shown = f.next = f.loading = f.lastPick = f.none = f.asked = f.readying = f.askedAhead = f.renewed = f.wantWas = null;
    f.resting.clear();
    f.rate = f.rawRate = 0;
    f.mix = 0;
  }

  /** @param {LayerState} l */
  function release(l) {
    l.load++;
    l.wanted = false;
    if (l.feed) unwatch(l);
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
    if (l.feed) {
      // the frame shown and the one it fades to, at a width the budget has room for
      l.width = loadWidth(2, layerBudget.inUse);
      watch(l);
      return;
    }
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
    if (l.timer !== undefined || !(l.textures.some(Boolean) || l.feed?.unwatch)) return;
    l.timer = setTimeout(() => { l.timer = undefined; if (!(weight(l) > 0)) release(l); }, RELEASE_AFTER);
  }

  /** A feed layer with no data for the scene's date that still has its last picture: it is held (grey, dimmed, HELD on its tag) @param {any} l */
  const isHeld = (l) => !!l.feed && l.feed.state === 'nodata' && !!l.textures[0] && !!l.feed.shown;

  /** The weights and pictures as they are now, onto the materials */
  function update() {
    if (disposed) return;
    const draws = layers.map((l) => {
      const w = Math.min(1, Math.max(0, weight(l)));
      if (w > 0) want(l); else idle(l);
      // a loop plays once every picture is in; until then its first picture stands
      if (l.feed) {
        // while its frame is fetched the last one stays up, dimmed; with no data for the scene date the last
        // picture is held, grey and dimmer (isHeld: a layer that never had a picture shows nothing)
        const shown = l.feed.state === 'ok' ? w : l.feed.state === 'loading' ? w * 0.5 : isHeld(l) ? w * HELD_WEIGHT : 0;
        const fading = !!l.textures[1];
        return { weight: l.textures[0] ? shown : 0, blend: l.def.blend, from: 0, to: fading ? 1 : 0, mix: fading ? l.feed.mix : 0 };
      }
      const at = loaded(l) ? loopAt(l.def.frames.length, l.def.interval, l.def.crossfade, l.elapsed) : { from: 0, to: 0, mix: 0 };
      return { weight: l.textures[at.from] && l.textures[at.to] ? w : 0, blend: l.def.blend, ...at };
    });
    slots = assignSlots(draws, SLOTS * passes);
    mats.forEach((mat, p) => {
      const u = /** @type {any} */ (mat.uniforms);
      for (let i = 0; i < SLOTS; i++) {
        const s = slots[p * SLOTS + i];
        const texture = s ? /** @type {any} */ (layers[s.layer]).textures[s.frame] : null;
        u.uLayers.value[i] = texture ?? clear;
        const box = (texture && boxes.get(texture)) || WHOLE_BOX;
        for (let k = 0; k < 4; k++) u.uBoxes.value[i * 4 + k] = box[k];
        u.uWeights.value[i] = s ? s.weight : 0;
        u.uBlends.value[i] = s ? s.blend : 0;
        u.uLit.value[i] = s && /** @type {any} */ (layers[s.layer]).def.lit ? 1 : 0;
        u.uHeld.value[i] = s && isHeld(/** @type {any} */ (layers[s.layer])) ? 1 : 0;
      }
    });
    // A pass past the first with no layer in it is not drawn: the layers that show fill the slots from
    // the first one, so a body that is written twenty layers (a console that follows the catalogue)
    // and shows one is drawn once, not three times
    for (let p = 1; p < meshes.length; p++) meshes[p].visible = slots.slice(p * SLOTS, (p + 1) * SLOTS).some(Boolean);
  }
  update();

  return {
    meshes,
    tick(dt) {
      let playing = false;
      for (const l of layers) {
        const f = l.feed;
        if (f) {
          // the fade from the frame shown to the one that arrived
          if (!l.textures[1]) continue;
          f.mix = Math.min(1, f.mix + dt / Math.max(1, l.def.crossfade));
          if (f.mix >= 1) {
            stash(l, f.next);
            l.textures[0] = l.textures[1]; f.shown = f.next;
            l.textures[1] = null; f.next = null; f.mix = 0;
          }
          playing = true;
          continue;
        }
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
      const before = weight(l) > 0;
      if (at.key === 'opacity') l.opacity = v; else l.visible = v;
      update();
      ctx.requestFrame();
      if (l.feed && before !== weight(l) > 0) tagsChanged();
      return true;
    },
    setSun(direction) {
      for (const mat of mats) /** @type {any} */ (mat.uniforms).uSun.value = direction;
    },
    setRim(strength) {
      const u = /** @type {any} */ (mats[0]?.uniforms);
      if (u && o.look?.rim) u.uRim.value = [u.uRim.value[0], u.uRim.value[1], u.uRim.value[2], strength];
    },
    tags() {
      /** @type {(import('./frames.js').LayerTag & { line: string })[]} */
      const out = [];
      for (const l of layers) {
        const f = l.feed;
        if (!f || !(weight(l) > 0)) continue;
        const info = weather?.layer(l.def.layer) ?? null;
        const key = f.next ?? f.shown;
        const held = isHeld(l);
        const meta = key && (f.state === 'ok' || f.state === 'loading' || held) ? f.meta.get(key) : undefined;
        const want = l.def.time === 'clock' ? (ctx.date?.() ?? Date.now()) : l.def.time === 'latest' ? Date.now() : l.def.time;
        // (a forecast's hours come one by one while the date runs: the one shown is not late for that)
        const stale = f.state === 'ok' && !!meta && !(info?.time?.mode === 'forecast' && Math.abs(f.rate) > MOVING_RATE) && isStale(info?.time, meta.dataTime, want);
        // the integration's last fetch of the layer failed: the picture on show is the last good one
        const failing = f.state === 'ok' && weather?.frames(l.def.layer)?.failing === true;
        /** @type {import('./frames.js').LayerTag} */
        const tag = {
          id: l.def.id, layer: info?.id ?? /** @type {string} */ (l.def.layer), name: info?.name ?? /** @type {string} */ (l.def.layer),
          credit: info?.credit?.credit_short ?? '', state: failing ? 'failing' : held ? 'held' : f.state,
          dataTime: meta?.dataTime ?? null, basis: meta?.basis ?? null, run: meta?.run ?? null,
          stale, source: info?.credit ?? null,
          kind: info?.kind, unit: info?.unit, legend: !!info?.legend?.image
        };
        out.push({ ...tag, line: tagLine(tag), status: tagStatus(tag) });
      }
      return out;
    },
    dispose() {
      disposed = true;
      for (const l of layers) { clearTimeout(l.timer); release(l); }
      for (const mat of mats) mat.dispose();
    },
    debug() {
      return {
        passes,
        // (how many of them are drawn now: the first, and each further one that holds a layer)
        drawn: meshes.filter((m) => m.visible).length,
        look: o.look ? { lighting: o.look.lighting, sun: [.../** @type {any} */ (mats[0]?.uniforms).uSun.value], shade: o.look.shade, night: !!o.look.night, rim: /** @type {any} */ (mats[0]?.uniforms).uRim.value[3] } : null,
        slots: slots.map((s) => ({ layer: /** @type {any} */ (layers[s.layer]).def.id, frame: s.frame, weight: s.weight, blend: s.blend })),
        weights: mats.flatMap((mat) => [.../** @type {any} */ (mat.uniforms).uWeights.value]),
        boxes: mats.flatMap((mat) => { const v = /** @type {any} */ (mat.uniforms).uBoxes.value; return Array.from({ length: SLOTS }, (_x, i) => v.slice(i * 4, i * 4 + 4)); }),
        layers: Object.fromEntries(layers.map((l) => [l.def.id, {
          ...(l.feed ? { layer: l.def.layer, state: l.feed.state, shown: l.feed.shown, next: l.feed.next, mix: l.feed.mix, spare: [...l.feed.spare.keys()] } : {}),
          weight: weight(l), loaded: l.textures.filter(Boolean).length, of: l.def.frames.length, width: l.width,
          ...(l.feed && l.textures[0] ? { pixels: pixels.get(/** @type {any} */ (l.textures[0])) ?? null, box: boxes.get(/** @type {any} */ (l.textures[0])) ?? null } : {}),
          playing: l.def.frames.length > 1 && weight(l) > 0 && loaded(l), elapsed: l.elapsed, releasing: l.timer !== undefined
        }])),
        bytes: layerBudget.bytes,
        inUse: layerBudget.inUse,
        limit: layerBudget.limit
      };
    }
  };
}
