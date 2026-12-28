/**
 * `type: geo_locations`: a dot for every geo_location entity of a source
 * (lightning strikes from Blitzortung, earthquakes from USGS, ...), on the
 * sphere or map named in `object`. The set comes and goes with the entities
 * (geo-feed.js); nothing is built again for it: one set of points on the
 * graphics card, filled in place. A new dot flashes, and with `max_age` a dot
 * fades as it ages and goes when it is that old. With `label`, the newest few
 * are also points of the card (a name each), as a map's place names are.
 *
 * @module core/astrometrics/overlays/geo-locations
 */
import { Group, Points, BufferGeometry, BufferAttribute, ShaderMaterial, Color, SRGBColorSpace, Matrix4, Vector3, NormalBlending, AdditiveBlending } from 'three';
import { built, num } from '../objects/common.js';
import { latlonToLocal } from '../placements.js';
import { geoSources, GEO_MOST } from './geo-feed.js';
import { prefersReducedMotion } from '../../../utils/reduced-motion.js';

/** How long a new dot flashes, seconds */
export const FLASH_SECONDS = 2.5;
/**
 * How far the scene's clock may be from now, ms, before the dots go: Home Assistant holds what
 * happens now, not what happened then or will, so a timeline in the past or the future shows none
 */
export const NOW_ONLY_MS = 5 * 60 * 1000;
/** With `max_age` a still scene is drawn again this many times over a dot's life, so its fade shows */
const FADE_STEPS = 20;
/** How far a dot stands off a sphere, in radii (clear of its layers and atmosphere shell) */
const LIFT = 0.012;
const DEFAULT_COLOR = 'var(--lcars-orange, var(--lcards-orange-medium))';

const VERTEX = /* glsl */`
attribute float aBorn;
uniform float uNow, uMaxAge, uSize, uFlash;
varying float vAlpha;
varying float vFlash;
void main() {
  float age = max(0.0, uNow - aBorn);
  vFlash = uFlash * clamp(1.0 - age / ${FLASH_SECONDS.toFixed(1)}, 0.0, 1.0);
  vAlpha = uMaxAge > 0.0 ? mix(0.3, 1.0, clamp(1.0 - age / uMaxAge, 0.0, 1.0)) * step(age, uMaxAge) : 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize * (1.0 + 2.0 * vFlash);
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
varying float vFlash;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  // a disc; while it flashes, a bright middle inside a soft halo
  float disc = 1.0 - smoothstep(0.75, 1.0, d);
  float a = mix(disc, (1.0 - d) * (1.0 - d) + step(d, 0.35), vFlash) * vAlpha * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), vFlash * 0.6), min(1.0, a));
  #include <colorspace_fragment>
}`;

/**
 * Which entities to draw, and which of them to name: the newest `max`, none
 * older than `maxAge` seconds; the newest `labels` of those get a label.
 * @param {import('./geo-feed.js').GeoLocation[]} list @param {{ max: number, maxAge: number, labels: number, now: number }} o
 */
export function chooseGeo(list, { max, maxAge, labels, now }) {
  const fresh = (maxAge > 0 ? list.filter((g) => now - g.time <= maxAge) : [...list]).sort((a, b) => b.time - a.time || (a.id < b.id ? -1 : 1));
  const drawn = fresh.slice(0, max);
  return { drawn, named: drawn.slice(0, Math.max(0, labels)) };
}

/**
 * @param {any} cfg
 * @param {import('../objects/common.js').BuildContext} ctx
 * @returns {import('../objects/common.js').BuiltObject}
 */
export function buildGeoLocations(cfg, ctx) {
  const id = String(cfg.id ?? 'geo_locations');
  const node = new Group();
  node.name = `geo_locations:${id}`;
  node.matrixAutoUpdate = false;
  const max = Math.min(GEO_MOST, Math.max(1, Math.round(num(cfg.max, 200))));
  const maxAge = Math.max(0, num(cfg.max_age, 0)) * 60;
  const labels = cfg.label === true ? Math.min(max, Math.max(0, Math.round(num(cfg.labels, 12)))) : 0;
  const size = Math.max(1, num(cfg.size, 6));
  const still = prefersReducedMotion();

  const positions = new Float32Array(max * 3), born = new Float32Array(max);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aBorn', new BufferAttribute(born, 1));
  geometry.setDrawRange(0, 0);
  const c = ctx.color(cfg.color, DEFAULT_COLOR);
  const material = new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
    blending: cfg.blend === 'add' ? AdditiveBlending : NormalBlending,
    uniforms: {
      uNow: { value: 0 }, uMaxAge: { value: maxAge }, uSize: { value: size }, uFlash: { value: cfg.flash === false || still ? 0 : 1 },
      uColor: { value: new Color().setRGB(c[0], c[1], c[2], SRGBColorSpace) }, uOpacity: { value: num(cfg.opacity, 1) * (c[3] ?? 1) }
    }
  });
  // (the scene fades an object through its materials' opacity: the shader reads it each frame)
  material.opacity = num(cfg.opacity, 1) * (c[3] ?? 1);
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  node.add(points);

  // Times are kept from when this was built, so a float holds them to the tenth of a second
  const t0 = Date.now() / 1000;
  /** @type {import('./geo-feed.js').GeoLocation[]} */
  let list = [];
  /** @type {Map<string, number>} when each entity was first seen here: only one that arrives flashes */
  const seenAt = new Map();
  let first = true, due = true, shown = 0, named = '', flashUntil = 0, placedOn = /** @type {any} */ (null), placedKey = '';
  /** When the oldest dot drawn is `max_age` old, seconds */
  let expires = Infinity;
  const local = new Vector3(), inverse = new Matrix4();

  const host = () => ctx.objects?.().get(String(cfg.object ?? '')) ?? null;
  /** The scene's clock is away from now (a timeline moved, a clock that runs fast): no dots, no names */
  let away = false;
  const awayNow = () => {
    const at = /** @type {any} */ (ctx.date?.());
    const ms = at instanceof Date ? at.getTime() : Number(at);
    return Number.isFinite(ms) && Math.abs(ms - Date.now()) > NOW_ONLY_MS;
  };

  /** Fill the points from the list: where each entity is on the host now */
  const fill = () => {
    due = false;
    const h = /** @type {any} */ (host());
    const now = Date.now() / 1000;
    const { drawn, named: toName } = away ? { drawn: [], named: [] } : chooseGeo(list, { max, maxAge, labels, now });
    expires = maxAge > 0 && drawn.length ? drawn[drawn.length - 1].time + maxAge : Infinity;
    let n = 0;
    if (h) {
      const R = (h.radius ?? 0) * (1 + LIFT) + num(cfg.alt, 0);
      for (const g of drawn) {
        let p = null;
        if (h.latlonLocal) p = h.latlonLocal(g.lat, g.lon, num(cfg.alt, 0) + 0.02);
        else if (h.radius) p = latlonToLocal(g.lat, g.lon, R, local);
        if (!p) continue;
        positions[n * 3] = p.x; positions[n * 3 + 1] = p.y; positions[n * 3 + 2] = p.z;
        // a dot is as old as its entity says; one that arrives while we watch flashes from when it came
        const arrived = seenAt.get(g.id);
        born[n] = (arrived && arrived - g.time < 60 ? arrived : g.time) - t0;
        n++;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aBorn.needsUpdate = true;
    geometry.setDrawRange(0, n);
    shown = n;
    placedOn = h;
    if (labels) {
      const defs = h ? toName.map((g) => ({
        id: `${id}.${g.id.replace(/^geo_location\./, '')}`, object: cfg.object, latlon: [g.lat, g.lon], text: { label: { content: g.name.toUpperCase(), position: 'center-right', padding: { left: Math.round(size / 2) + 4 } } },
        style: cfg.style ?? 'tiny', marker: 'none', priority: 15, tap_action: { action: 'more-info', entity: g.id }, entity: g.id,
        ...(cfg.color !== undefined ? { color: cfg.color } : {})
      })) : [];
      const key = defs.map((d) => `${d.id}@${d.latlon.join(',')}`).join('|');
      if (key !== named) { named = key; ctx.objectPoints?.(id, defs); }
    }
  };

  /** How many events were last reported (count_key) */
  let counted = -1;
  const stop = ctx.geo?.watch({ sources: geoSources(cfg.source), max }, (/** @type {import('./geo-feed.js').GeoLocation[]} */ next) => {
    const now = Date.now() / 1000;
    const ids = new Set(next.map((g) => g.id));
    for (const g of next) {
      if (seenAt.has(g.id)) continue;
      // (what was there when the card opened does not flash: it is not news)
      seenAt.set(g.id, first ? 0 : now);
      if (!first) flashUntil = now + FLASH_SECONDS;
    }
    for (const key of [...seenAt.keys()]) if (!ids.has(key)) seenAt.delete(key);
    first = false;
    list = next;
    due = true;
    // beside the drawing: how many events there are (the card writes it to the console: a switch that says EVENTS · 12)
    if (typeof cfg.count_key === 'string' && list.length !== counted) { counted = list.length; ctx.geoReport?.(cfg, { count: counted }); }
    ctx.requestFrame();
  }) ?? null;

  const out = built(cfg, node, {});
  /** Before each render: stand on the host as it is now (a sphere turns, a map moves), and age */
  out.lod = ({ dpr }) => {
    const h = /** @type {any} */ (host());
    const on = h?.placeNode ?? h?.node;
    if (on && node.parent) {
      on.updateWorldMatrix(true, false);
      node.parent.updateWorldMatrix(true, false);
      node.matrix.copy(inverse.copy(node.parent.matrixWorld).invert()).multiply(on.matrixWorld);
      node.matrixWorldNeedsUpdate = true;
    }
    // a map's own view (its centre, its zoom) decides where a place is on it
    const info = h?.mapInfo?.();
    const key = info ? `${info.centre}|${info.span}|${info.known}` : '';
    const now = Date.now() / 1000;
    if (awayNow() !== away) { away = !away; due = true; }
    if (due || h !== placedOn || key !== placedKey || now > expires) { placedKey = key; fill(); }
    material.uniforms.uNow.value = now - t0;
    material.uniforms.uSize.value = size * (dpr || 1);
    material.uniforms.uOpacity.value = material.opacity;
    if (now < flashUntil && material.uniforms.uFlash.value) ctx.requestFrame();
  };
  /** What a scene that stands still is woken for: a dot that goes, and the fade of the others */
  out.nextChange = () => (expires === Infinity ? null : { at: Math.min(expires * 1000 + 1, Date.now() + (maxAge / FADE_STEPS) * 1000) });
  /** @type {any} */ (out).geoInfo = () => ({ listed: list.length, away, shown, labels: named ? named.split('|').length : 0, on: placedOn?.id ?? null, flashing: Date.now() / 1000 < flashUntil });
  out.dispose = () => { stop?.(); geometry.dispose(); material.dispose(); };
  return out;
}
