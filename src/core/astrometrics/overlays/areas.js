/**
 * `type: areas`: the outlines of an area feed (weather alert areas, or any other
 * shapes a feed holds) on the map or sphere named in `object`. The feed comes
 * from the weather layer service (`ctx.weather.watchAreas`): the integration
 * fetches it, thins it and serves one common shape, so nothing here knows a
 * provider. `feed: enabled` draws every feed that is switched on (less `exclude`), as they are
 * switched on and off (`ctx.weather.watchAreaFeeds`). On a map the outlines and their insides are cut to the map's edge
 * by the map itself (`shapeOnPlane`); on a sphere the outlines only.
 *
 * Colours come from the theme by severity, never from the source. Nothing is
 * built again when the set changes: the lines and fills are filled in place.
 *
 * @module core/astrometrics/overlays/areas
 */
import { Group, LineSegments, Mesh, BufferGeometry, Float32BufferAttribute, LineBasicMaterial, MeshBasicMaterial, Color, SRGBColorSpace, DoubleSide, Matrix4, Vector3 } from 'three';
import { built, num } from '../objects/common.js';
import { latlonToLocal } from '../placements.js';
import { AREA_SEVERITIES, AREA_COLORS } from '../names.js';
import { tagLine, tagStatus } from '../layers/frames.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';

/** Severity colours: none, then 1 to 3 (yellow, orange and red in the Canadian scheme; minor to extreme elsewhere) */
const DEFAULT_COLORS = AREA_COLORS;
/** A scene date this long before now is the past, where no alert is known; a clock a little behind is not */
const PAST_MS = 5 * 60000;
/** The most areas that get a name (a label each) */
const MAX_NAMES = 200;
/** How far an outline stands off a sphere, in radii */
const LIFT = 0.006;
/** A sphere's outline is cut into pieces no longer than this, degrees, so it follows the surface */
const MAX_STEP = 2;

/**
 * When an area ends (ms), NaN when its source does not say. One an entity speaks for (`open`) has no end of
 * its own and is in force as the entity says now: it holds to the end of today, not at every hour of a timeline.
 * @param {any} area @param {number} [now]
 */
export function areaEnd(area, now = Date.now()) {
  if (area.until) return Date.parse(area.until);
  return area.open ? new Date(now).setHours(24, 0, 0, 0) : NaN;
}

/** An alert's name, to tell whether two feeds speak of the same one */
const plain = (/** @type {any} */ text) => String(text ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * The areas of a list without those an entity repeats: an alert with no outline (`at`) that an area
 * of the same name holds is the same alert, told by an integration and by its country's feed.
 * @param {any[]} areas @returns {any[]}
 */
export function foldAreas(areas) {
  const drawn = areas.filter((a) => a.shape?.length);
  if (!drawn.length || drawn.length === areas.length) return areas;
  return areas.filter((a) => {
    if (a.shape?.length || !Array.isArray(a.at)) return true;
    const names = [a.title, a.short].map(plain).filter(Boolean);
    return !drawn.some((b) => [b.title, b.short].map(plain).some((name) => name && names.includes(name)) && areaHolds(b, a.at[0], a.at[1]));
  });
}

/**
 * Which areas of a feed show: by kind (one without a kind always passes), by severity,
 * and in force at `at` (ms). The most severe last, so it is drawn over the others.
 * @param {any[]} areas @param {{ kinds: readonly string[], minSeverity: number, at: number }} o
 */
export function chooseAreas(areas, { kinds, minSeverity, at }) {
  return areas.filter((a) => {
    if (a.kind && !kinds.includes(a.kind)) return false;
    if ((a.severity ?? 0) < minSeverity) return false;
    const from = a.from ? Date.parse(a.from) : NaN, until = areaEnd(a);
    return !(at < from) && !(at >= until);
  }).sort((a, b) => (a.severity ?? 0) - (b.severity ?? 0) || (a.id < b.id ? -1 : 1));
}

/**
 * The span of scene dates over which the same areas show: from the last start or end at or
 * before `at` to the next one after it (ms; infinite where there is none). A scene that
 * stands still is woken when its date leaves it.
 * @param {any[]} areas @param {{ kinds: readonly string[], minSeverity: number, at: number }} o
 * @returns {[number, number]}
 */
export function areaSpan(areas, { kinds, minSeverity, at }) {
  let before = -Infinity, after = Infinity;
  for (const a of areas) {
    if ((a.kind && !kinds.includes(a.kind)) || (a.severity ?? 0) < minSeverity) continue;
    for (const t of [a.from ? Date.parse(a.from) : NaN, areaEnd(a)]) {
      if (t <= at) before = Math.max(before, t);
      else if (t > at) after = Math.min(after, t);
    }
  }
  return [before, after];
}

/** The `feed` that stands for every feed that is switched on */
export const EVERY_FEED = 'enabled';

/** A feed not received for this many of its checks is out of date */
export const STALE_CHECKS = 2.5;

/**
 * The state of a feed for its source tag, and when (wall ms) that next changes by itself.
 * A feed that fails says so even while its last areas are drawn: they may have been changed or lifted.
 * @param {any} set - the feed as the weather layer service has it @param {boolean} service - whether there is one @param {number} now
 * @returns {{ state: import('../layers/frames.js').LayerTag['state'], stale: boolean, until: number }}
 */
export function feedState(set, service, now) {
  const tell = (/** @type {any} */ state, stale = false, until = Infinity) => ({ state, stale, until });
  if (!service) return tell('noservice');
  if (set.status === 'disabled') return tell('off');
  if (set.status === 'unknown') return tell('nodata');
  if (set.status === 'error' || set.error) return tell('failing');
  const got = Date.parse(set.fetched ?? '');
  if (set.status === 'loading' || !Number.isFinite(got)) return tell('loading');
  const until = got + STALE_CHECKS * (Number(set.refresh) || 600) * 1000;
  return now >= until ? tell('ok', true) : tell('ok', false, until);
}

/** The box round an outline, worked out once (an area's outline is never changed in place) @type {WeakMap<object, number[]>} */
const boxes = new WeakMap();
/** @param {number[][][][]} shape @returns {number[]} west, south, east, north */
function shapeBox(shape) {
  let box = boxes.get(shape);
  if (!box) {
    box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const polygon of shape) {
      for (const [x, y] of polygon[0] ?? []) {
        if (x < box[0]) box[0] = x;
        if (y < box[1]) box[1] = y;
        if (x > box[2]) box[2] = x;
        if (y > box[3]) box[3] = y;
      }
    }
    boxes.set(shape, box);
  }
  return box;
}

/**
 * What the areas objects of one group work out together, kept for the rest of the frame: every
 * object of a group that fills tells the same report (20 of them on a console with five feeds and
 * four levels), and working it out goes through every area in force for every place.
 * @type {WeakMap<object, Map<string, { sources: any[], peers: any[], all: any[], known: any[], reports: Map<string, any> }>>}
 */
const groupFrames = new WeakMap();

/** An alert with no outline speaks for one place: it lies over the places this near to it, km */
export const AT_KM = 10;

/**
 * Whether a place is inside an area (its outline, less its holes). An alert with no outline
 * (`at`, from an entity) holds the place it speaks for.
 * @param {any} area @param {number} lon @param {number} lat
 */
export function areaHolds(area, lon, lat) {
  if (!area.shape?.length) return Array.isArray(area.at) && Math.hypot((lon - area.at[0]) * Math.cos((lat * Math.PI) / 180), lat - area.at[1]) * 111.2 <= AT_KM;
  // (its box first: a place is outside nearly every area there is, and an outline has hundreds of points)
  const box = shapeBox(area.shape);
  if (lon < box[0] || lon > box[2] || lat < box[1] || lat > box[3]) return false;
  const inside = (/** @type {number[][]} */ ring) => {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  return (area.shape ?? []).some((/** @type {number[][][]} */ polygon) => polygon.length && inside(polygon[0]) && !polygon.slice(1).some(inside));
}

/** What a list says of where an area is: its name, and that it has no outline */
export const areaName = (/** @type {any} */ a) => [a.area, a.at && !a.shape?.length ? 'no outline' : ''].filter(Boolean).join(' \u00b7 ');

/** How many of the areas in force a report lists (a console's alert list) */
export const AREAS_LIST_MAX = 24;
/** How many of the areas over the place it lists with their hours (a bar each on a timeline) */
export const PLACE_LIST_MAX = 8;

/**
 * The areas of several feeds as one list: each once (the same feed is on the globe and on a map),
 * the most severe last, as chooseAreas leaves them.
 * @param {any[][]} lists - each area with its `feed`
 * @returns {any[]}
 */
export function mergeAreas(lists) {
  /** @type {Map<string, any>} */
  const all = new Map();
  for (const list of lists) for (const a of list) if (!all.has(`${a.feed}|${a.id}`)) all.set(`${a.feed}|${a.id}`, a);
  return foldAreas([...all.values()]).sort((a, b) => (a.severity ?? 0) - (b.severity ?? 0) || (a.id < b.id ? -1 : 1));
}

/**
 * The areas in force in the order a list shows them and a step (`<select_key>.index`) goes through
 * them: the most severe first, and among equally severe ones those over the place first. A list
 * shows AREAS_LIST_MAX rows: an area over the place that would fall beyond them takes one of the
 * last (what it moves down is at least as severe, so the order stays by severity).
 * @param {any[]} inForce - the areas in force now (chooseAreas: the least severe first)
 * @param {[number, number] | null} place - [lat, lon], or null
 * @param {string} [order] - `feed`: grouped by feed (areasByFeed); else by severity
 * @returns {any[]}
 */
export function areasInOrder(inForce, place, order) {
  if (order === 'feed') return areasByFeed(areasInOrder(inForce, place));
  const all = [...inForce].reverse();
  if (!place) return all;
  const held = new Set(all.filter((a) => areaHolds(a, place[1], place[0])));
  if (!held.size) return all;
  const rank = (/** @type {any} */ a) => Number(a.severity ?? 0);
  // (a stable sort: equal ones keep the order they had)
  const sorted = all.sort((a, b) => rank(b) - rank(a) || Number(held.has(b)) - Number(held.has(a)));
  const beyond = sorted.slice(AREAS_LIST_MAX).filter((a) => held.has(a));
  if (!beyond.length) return sorted;
  const rows = sorted.slice(0, AREAS_LIST_MAX);
  // (the rows that make room: the last ones that are not over the place)
  const spare = rows.filter((a) => !held.has(a)).slice(-beyond.length);
  const shown = beyond.slice(0, spare.length), moved = new Set([...spare, ...shown]);
  return [...rows.filter((a) => !moved.has(a)), ...shown, ...sorted.filter((a, i) => spare.includes(a) || (i >= AREAS_LIST_MAX && !moved.has(a)))];
}

/**
 * A list's areas, feed by feed: the feed of the first one leads. A list shows AREAS_LIST_MAX rows, so
 * those are shared out between the feeds, or one with hundreds of areas would leave no row for the
 * others; the areas beyond the rows follow, feed by feed again.
 * @param {any[]} ordered - the areas by severity (areasInOrder), each with its `feed`
 * @param {number} [rows]
 * @returns {any[]}
 */
export function areasByFeed(ordered, rows = AREAS_LIST_MAX) {
  /** @type {Map<string, any[]>} */
  const feeds = new Map();
  for (const a of ordered) feeds.set(a.feed, [...feeds.get(a.feed) ?? [], a]);
  const groups = [...feeds.values()], share = groups.map(() => 0);
  // (a row each in turn, until the rows or the areas run out)
  for (let left = rows, given = true; left > 0 && given;) {
    given = false;
    groups.forEach((g, i) => { if (left > 0 && share[i] < g.length) { share[i]++; left--; given = true; } });
  }
  return [...groups.flatMap((g, i) => g.slice(0, share[i])), ...groups.flatMap((g, i) => g.slice(share[i]))];
}

/**
 * What an areas object reports beside drawing: how many areas are in force, the first of them as a
 * list (areasInOrder: a row each), and for a place (`place`) the ones that cover it, the most
 * severe first, with when the most severe area the feed has over it starts and ends (`known`:
 * whatever the scene's time, so a band on a timeline stays while the timeline is moved).
 * @param {any[]} inForce - the areas in force now (chooseAreas)
 * @param {[number, number] | null} place - [lat, lon], or null when there is none (or it is not known)
 * @param {any[]} [known] - the areas of the feed that pass its kinds and severity, at any time (default: those in force)
 * @param {Record<string, [number, number] | null> | null} [places] - named places (`places`), each [lat, lon] or null while it is not known: how many areas in force cover each, and the most severe one's severity
 * @param {any[]} [listed] - the areas the list is of (`list: in_view`: those on the map); default: all in force
 * @param {string} [order] - `feed`: the list feed by feed
 * @returns {{ count: number, list: { id: string, title: string, area: string, until: string | null, severity: number, level: string, over: boolean, source: string, first: boolean }[], place: { count: number, title: string, severity: number, id: string, from: string | null, until: string | null, ends: string | null, list: { title: string, severity: number, from: string | null, until: string | null }[] } | null, places?: Record<string, { count: number, severity: number }>, listed: number }} `listed`: how many areas the list is the first of
 */
export function areasReport(inForce, place, known = inForce, places = null, listed = inForce, order = 'severity') {
  if (places) {
    const each = Object.fromEntries(Object.entries(places).map(([name, at]) => {
      const over = at ? inForce.filter((a) => areaHolds(a, at[1], at[0])) : [];
      return [name, { count: over.length, severity: over.reduce((most, a) => Math.max(most, Number(a.severity ?? 0)), 0) }];
    }));
    return { ...areasReport(inForce, place, known, null, listed, order), places: each };
  }
  const count = inForce.length;
  const over = place ? inForce.filter((a) => areaHolds(a, place[1], place[0])) : [];
  const held = new Set(over);
  const list = areasInOrder(listed, place, order).slice(0, AREAS_LIST_MAX).map((a, i, rows) => ({
    // (by feed: the first row of each feed)
    first: order === 'feed' && a.feed !== rows[i - 1]?.feed,
    id: String(a.id), title: String(a.short ?? a.title ?? ''), area: areaName(a), until: a.until ?? null, severity: Number(a.severity ?? 0), level: String(a.level ?? ''), over: held.has(a), source: String(a.source ?? '')
  }));
  if (!place) return { count, list, listed: listed.length, place: null };
  const first = areasInOrder(over, null)[0];
  // (its hours: of the most severe area the feed has over the place, in force at the scene's time or not)
  const ever = known === inForce ? areasInOrder(over, null) : areasInOrder(known.filter((a) => areaHolds(a, place[1], place[0])), null);
  const timed = ever[0];
  return { count, list, listed: listed.length, place: { count: over.length, title: first ? String(first.short ?? first.title ?? '') : '', severity: first ? Number(first.severity ?? 0) : 0, id: first ? String(first.id) : '', from: timed?.from ?? null, until: timed?.until ?? null,
    // (and when the one named above ends: at a time a timeline was moved to it can be another one)
    ends: (first ?? timed)?.until ?? null,
    // (each of them with its hours, the most severe first)
    list: ever.slice(0, PLACE_LIST_MAX).map((a) => ({ title: String(a.short ?? a.title ?? ''), severity: Number(a.severity ?? 0), from: a.from ?? null, until: a.until ?? (a.open ? new Date(areaEnd(a)).toISOString() : null) })) } };
}

/**
 * Whether some of an area lies in a view of a map: `list: in_view` lists those.
 * @param {any} area
 * @param {{ w: number, s: number, e: number, n: number }} view - degrees; `e` may be past 180
 * @returns {boolean}
 */
export function areaInView(area, { w, s, e, n }) {
  // (a longitude as the view counts it: from its west edge on)
  const at = (/** @type {number} */ lon) => w + ((((lon - w) % 360) + 360) % 360);
  const within = (/** @type {number} */ lon, /** @type {number} */ lat) => lat >= s && lat <= n && at(lon) <= e;
  if (!area.shape?.length) return Array.isArray(area.at) && within(area.at[0], area.at[1]);
  // a point of the outline is in it, or the view lies inside the area, or an edge goes across it
  if (area.shape.some((/** @type {number[][][]} */ polygon) => (polygon[0] ?? []).some(([lon, lat]) => within(lon, lat)))) return true;
  const mid = (w + e) / 2;
  if (areaHolds(area, ((mid + 540) % 360) - 180, (s + n) / 2)) return true;
  return area.shape.some((/** @type {number[][][]} */ polygon) => {
    const ring = polygon[0] ?? [];
    for (let i = 0; i + 1 < ring.length; i++) {
      const y0 = ring[i][1], y1 = ring[i + 1][1], dx = ring[i + 1][0] - ring[i][0];
      // (counted from the middle of the view, the way round that is nearer)
      const x0 = mid + ((((ring[i][0] - mid + 180) % 360) + 360) % 360) - 180, x1 = x0 + dx;
      let t0 = 0, t1 = 1;
      for (const [p, q] of [[x0 - x1, x0 - w], [x1 - x0, e - x0], [y0 - y1, y0 - s], [y1 - y0, n - y0]]) {
        if (p === 0) { if (q < 0) t0 = 2; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p);
      }
      if (t0 <= t1) return true;
    }
    return false;
  });
}

/**
 * The middle of an area's box: [lat, lon] (where its label stands, and where the camera goes when it is
 * selected); the place it speaks for when it has no outline. The box is the narrower way round the globe:
 * an area with pieces on both sides of the date line (a warning for the Bering Sea) is some degrees wide
 * there, not the whole way round with its middle at Greenwich (the globe turned to the far side of the
 * Earth when one was tapped, 2027-01-01).
 */
export function areaCentre(area) {
  if (!area.shape?.length && Array.isArray(area.at)) return [area.at[1], area.at[0]];
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const polygon of area.shape ?? []) for (const [lon, lat] of polygon[0] ?? []) { w = Math.min(w, lon); e = Math.max(e, lon); s = Math.min(s, lat); n = Math.max(n, lat); }
  if (!Number.isFinite(w)) return null;
  if (e - w <= 180) return [(s + n) / 2, (w + e) / 2];
  // wider than half the globe as the numbers stand: the widest gap between its longitudes is where it is not
  const lons = [];
  for (const polygon of area.shape ?? []) for (const [lon] of polygon[0] ?? []) lons.push(((((lon + 180) % 360) + 360) % 360) - 180);
  lons.sort((a, b) => a - b);
  let gap = lons[0] + 360 - lons[lons.length - 1], from = lons[0];
  for (let i = 1; i < lons.length; i++) if (lons[i] - lons[i - 1] > gap) { gap = lons[i] - lons[i - 1]; from = lons[i]; }
  const middle = from + (360 - gap) / 2;
  return [(s + n) / 2, ((((middle + 180) % 360) + 360) % 360) - 180];
}

/**
 * @param {any} cfg
 * @param {import('../objects/common.js').BuildContext} ctx
 * @returns {import('../objects/common.js').BuiltObject}
 */
export function buildAreas(cfg, ctx) {
  const id = String(cfg.id ?? 'areas');
  const node = new Group();
  node.name = `areas:${id}`;
  node.matrixAutoUpdate = false;
  const feed = String(cfg.feed ?? '');
  /** It draws every feed that is switched on, less those `exclude` names */
  const every = feed === EVERY_FEED;
  const excluded = every && Array.isArray(cfg.exclude) ? cfg.exclude.map(String) : [];
  const kinds = Array.isArray(cfg.kinds) && cfg.kinds.length ? cfg.kinds.map(String) : ['warning', 'watch', 'advisory'];
  const minSeverity = Math.max(0, Math.min(3, Math.round(num(cfg.min_severity, 0))));
  const fillAlpha = Math.max(0, Math.min(1, num(cfg.fill, 0.15)));
  const labels = cfg.label === true ? Math.max(0, Math.min(MAX_NAMES, Math.round(num(cfg.labels, MAX_NAMES)))) : 0;
  const opacity = num(cfg.opacity, 1);

  // one colour per severity: `color` for an area without one, `colors` for the three steps
  const written = [cfg.color, ...AREA_SEVERITIES.map((step) => cfg.colors?.[step])];
  const colours = DEFAULT_COLORS.map((fallback, i) => ctx.color(written[i] ?? (i > 0 && cfg.color !== undefined && cfg.colors === undefined ? cfg.color : undefined), fallback));
  const lineMaterials = colours.map((c) => new LineBasicMaterial({ color: new Color().setRGB(c[0], c[1], c[2], SRGBColorSpace), transparent: true, opacity: opacity * (c[3] ?? 1), depthWrite: false }));
  const fillMaterials = colours.map((c) => new MeshBasicMaterial({ color: new Color().setRGB(c[0], c[1], c[2], SRGBColorSpace), transparent: true, opacity: opacity * fillAlpha * (c[3] ?? 1), depthWrite: false, side: DoubleSide }));
  const lines = lineMaterials.map((m) => { const l = new LineSegments(new BufferGeometry(), m); l.frustumCulled = false; l.renderOrder = 4; node.add(l); return l; });
  const fills = fillMaterials.map((m) => { const f = new Mesh(new BufferGeometry(), m); f.frustumCulled = false; f.renderOrder = 3; f.visible = fillAlpha > 0; node.add(f); return f; });

  // the selected area (a tap, with select_key): its outline once more, bright, and the others dimmed
  const pickedMaterial = new LineBasicMaterial({ color: new Color(1, 1, 1), transparent: true, opacity: opacity, depthWrite: false });
  const picked = new LineSegments(new BufferGeometry(), pickedMaterial);
  picked.frustumCulled = false;
  picked.renderOrder = 5;
  node.add(picked);
  /** @type {string | null} */
  let selected = null;
  /** The feed the selected area is of: ids of two feeds can be the same */
  let selectedFeed = '';
  const isSelected = (/** @type {any} */ a) => selected !== null && a.id === selected && a.feed === selectedFeed;
  /** An area of another feed of the group is selected: these are dimmed as the others are */
  let elsewhere = false;
  /** @type {any[]} */
  let shown = [];
  /** It has drawn a ring: its points are told again when the last one goes */
  let ringed = false;
  let due = true, status = 'loading', placedOn = /** @type {any} */ (null), placedKey = '', named = '', tagged = '';
  /** The scene dates the areas drawn are good for @type {[number, number]} */
  let span = [-Infinity, Infinity];
  const inverse = new Matrix4();
  const host = () => ctx.objects?.().get(String(cfg.object ?? '')) ?? null;

  /** What was last reported (areasReport), and where the watched place was then */
  let reported = '', placeWas = '';
  /** The named places it counts for (`places`: a name to a point id), or null */
  const placeNames = cfg.places && typeof cfg.places === 'object' && !Array.isArray(cfg.places) ? Object.entries(cfg.places).filter(([, point]) => typeof point === 'string' && point) : null;
  /** Where the watched place and the named places are now: when one moves, the report is made again */
  const placesNow = () => {
    const at = cfg.place !== undefined ? ctx.latlonOf?.(cfg.place) ?? null : null;
    const each = placeNames ? Object.fromEntries(placeNames.map(([name, point]) => { const ll = ctx.latlonOf?.({ point }) ?? null; return [name, Array.isArray(ll) ? ll : null]; })) : null;
    return { at, each, key: JSON.stringify([at, each]) };
  };
  /** The feeds it draws now, each with what ends its watch @type {Map<string, (() => void) | null>} */
  const watched = new Map();
  /** A feed as the service has it now @param {string} [of] @returns {any} */
  const feedNow = (of = feed) => ctx.weather?.areas?.(of) ?? { status: 'unknown', areas: [] };
  const service = () => !!ctx.weather && ctx.weather.available !== false;
  /** A feed's areas, each with the feed it is of and the source's short name @type {Map<string, { of: any, areas: any[] }>} */
  const marked = new Map();
  const areasOf = (/** @type {string} */ of) => {
    const set = feedNow(of);
    let held = marked.get(of);
    if (!held || held.of !== set.areas) marked.set(of, held = { of: set.areas, areas: (set.areas ?? []).map((/** @type {any} */ a) => ({ ...a, feed: of, ...(set.credit?.entity && !a.until ? { open: true } : {}), source: set.credit?.entity ? `${set.credit.name} (entity)` : set.credit?.acronym ?? set.credit?.credit_short ?? set.name ?? '' })) });
    return held.areas;
  };
  const allAreas = () => [...watched.keys()].flatMap(areasOf);
  const choiceNow = () => ({ kinds, minSeverity, at: ctx.date?.() ?? Date.now() });
  /**
   * The areas objects that write the same keys of the same console: one list, one count and one
   * selection, whether they draw the same feed (on a globe and on a map) or feeds of their own.
   * @returns {any[]}
   */
  const group = () => {
    const console = (/** @type {any} */ c) => ctx.areaConsole?.(c) ?? c.console ?? '';
    const mine = console(cfg);
    const all = [...(ctx.objects?.().values() ?? [])].filter((/** @type {any} */ o) => o.areasNow && o.config?.select_key === cfg.select_key && console(o.config) === mine);
    return all.includes(/** @type {any} */ (out)) ? all : [out, ...all];
  };
  /** Another feed is in the group: one that is switched off is then nothing to speak of */
  const among = () => every || typeof cfg.select_key === 'string' && group().some((o) => o.config?.feed !== feed);

  /** The view of the map the list is of; null: every area in force @type {{ w: number, s: number, e: number, n: number } | null} */
  let view = null;
  /** How the list is ordered: the console key `<select_key>.order` */
  let order = 'severity';
  /** The feed the list is of: the console key `<select_key>.feed`; null: every feed (or one that no object of the group draws) @returns {string | null} */
  const onlyNow = () => {
    const of = ctx.consoleValue?.(`${cfg.select_key}.feed`, cfg.console);
    return typeof of === 'string' && of && group().some((o) => o.config?.feed === of) ? of : null;
  };
  /** @type {string | null} */ let only = null;
  /**
   * The list follows the map on show (`list: in_view` on an object of the group). Not while the camera
   * flies, nor while an area is selected: the camera goes to that one, and BACK and NEXT keep their list.
   * @returns {boolean} it changed
   */
  const viewMoved = () => {
    const by = ctx.consoleValue?.(`${cfg.select_key}.order`, cfg.console) === 'feed' ? 'feed' : 'severity';
    const of = onlyNow();
    const turned = by !== order || of !== only;
    order = by;
    only = of;
    const peers = group();
    let next = null;
    if (peers.some((o) => o.config?.list === 'in_view')) {
      if (peers.some((o) => o.hasSelected())) return turned;
      next = ctx.mapView?.();
      if (next === undefined) return turned;
    }
    if (JSON.stringify(next) === JSON.stringify(view)) return turned;
    view = next;
    return true;
  };
  /** Those of the areas that are on the map the list follows */
  const inMapView = (/** @type {any[]} */ areas) => (view ? areas.filter((a) => areaInView(a, /** @type {any} */ (view))) : areas);

  /**
   * The areas the list is of: one feed's, wherever the map looks, or those of every feed on the map.
   * @param {{ feed: string, inForce: any[] }[]} peers @param {string | null} of
   */
  const listed = (peers, of) => (of ? mergeAreas(peers.filter((x) => x.feed === of).map((x) => x.inForce)) : inMapView(mergeAreas(peers.map((x) => x.inForce))));

  /**
   * The group's areas now, shared by its objects for the rest of this frame (groupFrames): good while
   * every feed's areas are the ones they were worked out from.
   */
  const groupNow = () => {
    const scene = /** @type {object} */ (ctx.objects?.() ?? ctx), members = group();
    const name = `${ctx.areaConsole?.(cfg) ?? cfg.console ?? ''}|${cfg.select_key}`;
    const sources = members.flatMap((o) => o.areaSources?.() ?? []);
    let frames = groupFrames.get(scene);
    if (!frames) groupFrames.set(scene, frames = new Map());
    let now = frames.get(name);
    if (!now || now.sources.length !== sources.length || now.sources.some((v, i) => v !== sources[i])) {
      const peers = members.map((o) => o.areasNow());
      now = { sources, peers, all: mergeAreas(peers.map((x) => x.inForce)), known: mergeAreas(peers.map((x) => x.known)), reports: new Map() };
      frames.set(name, now);
      const kept = now;
      queueMicrotask(() => { if (frames.get(name) === kept) frames.delete(name); });
    }
    return now;
  };

  /** Tell the card what is in force: how many, which of them cover the place it watches, the list (it writes them to the console) */
  const tell = () => {
    if (typeof cfg.select_key !== 'string') return;
    const { at, each, key } = placesNow();
    placeWas = key;
    const { peers, all, known, reports } = groupNow();
    const place = Array.isArray(at) ? /** @type {[number, number]} */ (at) : null;
    // (alerts are not recorded: before now nothing says what was in force, and a count of those that had begun would read as one)
    const past = choiceNow().at < Date.now() - PAST_MS;
    // (a feed that never answered has no count, and with none known the whole is not 0)
    const count = past || (!all.length && peers.some((x) => x.unread)) ? null : all.length;
    const ofFeed = (/** @type {any} */ x) => (past || (x.unread && !x.inForce.length) ? null : all.filter((a) => x.of.includes(a.feed)).length);
    const of = onlyNow(), asked = `${key}|${order}|${of}|${JSON.stringify(view)}`;
    let made = reports.get(asked);
    if (!made) reports.set(asked, made = areasReport(all, place, known, /** @type {any} */ (each), listed(peers, of), order));
    const report = { past, waiting: Object.values(Object.assign({}, ...peers.map((x) => x.waiting))).reduce((/** @type {number} */ sum, /** @type {any} */ n) => sum + n, 0), ...made, count, feeds: Object.fromEntries(peers.map((x) => [x.feed, { count: ofFeed(x), enabled: x.enabled }])) };
    // (its hours are written as hours from now: told again as they pass, when the feed is received again)
    const told = JSON.stringify([report, Math.floor(Date.now() / 360000)]);
    if (told !== reported) { reported = told; ctx.areasReport?.(cfg, report); }
  };

  /** Draw the areas that show now on the host as it is now */
  const fill = () => {
    due = false;
    const h = /** @type {any} */ (host());
    const set = every ? { status: 'ok' } : feedNow();
    if (set.status !== status && (set.status === 'disabled' || set.status === 'unknown')) lcardsLog[among() ? 'debug' : 'warn'](`[Astrometrics] areas '${id}': the feed ${feed} is ${set.status === 'disabled' ? 'switched off (LCARdS Config > Weather > Alert feeds)' : 'not a feed the integration has'}`);
    status = set.status;
    const choice = choiceNow();
    // (an entity's alert that a feed of the group draws is not drawn a second time)
    const mine = chooseAreas(allAreas(), choice), told = mine.some((a) => !a.shape?.length) ? new Set(mergeAreas([mine, ...group().filter((o) => o !== out).map((o) => o.areasNow().inForce)])) : null;
    const inForce = told ? mine.filter((a) => told.has(a)) : mine;
    shown = h ? inForce : [];
    tell();
    span = areaSpan(allAreas(), choice);
    placedOn = h;
    /** @type {number[][]} */ const linePos = [[], [], [], []];
    /** @type {number[][]} */ const fillPos = [[], [], [], []];
    /** @type {number[]} */ const pickedPos = [];
    if (selected !== null && !shown.some(isSelected)) { selected = null; if (typeof cfg.select_key === 'string') for (const o of group()) if (o !== out) o.selectArea(null); }
    for (const area of shown) {
      const s = Math.max(0, Math.min(3, area.severity ?? 0));
      const from = linePos[s].length;
      if (h.shapeOnPlane) {
        const on = h.shapeOnPlane(area.shape ?? []);
        for (let i = 0; i + 1 < on.lines.length; i += 2) linePos[s].push(on.lines[i], 0.03, on.lines[i + 1]);
        for (let i = 0; i + 1 < on.fill.length; i += 2) fillPos[s].push(on.fill[i], 0.02, on.fill[i + 1]);
      } else if (h.radius) {
        const R = h.radius * (1 + LIFT);
        for (const polygon of area.shape ?? []) for (const ring of polygon) {
          for (let i = 0; i + 1 < ring.length; i++) {
            const [lon0, lat0] = ring[i], [lon1, lat1] = ring[i + 1];
            // (a long edge is drawn in steps: a straight line between its ends would cut through the globe)
            const steps = Math.max(1, Math.ceil(Math.max(Math.abs(lon1 - lon0), Math.abs(lat1 - lat0)) / MAX_STEP));
            for (let k = 0; k < steps; k++) {
              const a = latlonToLocal(lat0 + ((lat1 - lat0) * k) / steps, lon0 + ((lon1 - lon0) * k) / steps, R);
              linePos[s].push(a.x, a.y, a.z);
              const b = latlonToLocal(lat0 + ((lat1 - lat0) * (k + 1)) / steps, lon0 + ((lon1 - lon0) * (k + 1)) / steps, R);
              linePos[s].push(b.x, b.y, b.z);
            }
          }
        }
      }
      if (isSelected(area)) for (let i = from; i < linePos[s].length; i++) pickedPos.push(linePos[s][i]);
    }
    picked.geometry.dispose();
    picked.geometry = new BufferGeometry();
    picked.geometry.setAttribute('position', new Float32BufferAttribute(pickedPos, 3));
    for (let s = 0; s < 4; s++) {
      lineMaterials[s].opacity = opacity * (colours[s][3] ?? 1) * (selected === null && !elsewhere ? 1 : 0.45);
      lines[s].geometry.dispose();
      lines[s].geometry = new BufferGeometry();
      lines[s].geometry.setAttribute('position', new Float32BufferAttribute(linePos[s], 3));
      fills[s].geometry.dispose();
      fills[s].geometry = new BufferGeometry();
      fills[s].geometry.setAttribute('position', new Float32BufferAttribute(fillPos[s], 3));
    }
    // The selected area's middle is a point of the card, `<id>.selected`, while one is selected: a point
    // that stands in for it (`latlon: { point_key: <select_key>.point }`) takes the camera to the alert.
    const chosen = selected !== null ? shown.find(isSelected) : null;
    const middle = chosen ? areaCentre(chosen) : null;
    const selectedPoint = middle && typeof cfg.select_key === 'string' ? [{ id: `${id}.selected`, object: cfg.object, latlon: middle, marker: 'none', tap_action: { action: 'none' } }] : [];
    // An alert with no outline is a dashed ring round the place it speaks for (one ring for a place, in the
    // colour of the most severe): dashed, because it is not where the alert ends.
    /** @type {any[]} */
    const rings = [];
    for (const area of [...shown].reverse()) {
      if (area.shape?.length || !Array.isArray(area.at) || rings.some((r) => r.latlon[0] === area.at[1] && r.latlon[1] === area.at[0])) continue;
      const step = Math.max(0, Math.min(3, area.severity ?? 0));
      rings.push({ id: `${id}.at_${rings.length + 1}`, object: cfg.object, latlon: [area.at[1], area.at[0]], marker: 'ring', overlap: true, tap_action: { action: 'none' }, color: written[step] ?? DEFAULT_COLORS[step] });
    }
    ringed ||= rings.length > 0;
    if (labels || ringed || typeof cfg.select_key === 'string') {
      // the most severe first; an area's short name at the middle of its box.
      // Neighbours under the same alert share one name where theirs would touch; a different alert always shows
      const defs = [...shown].reverse().slice(0, labels || 0).map((area) => ({ area, at: areaCentre(area) })).filter((x) => x.at).map(({ area, at }) => ({
        id: `${id}.${every ? `${area.feed}.` : ''}${String(area.id).replace(/[^A-Za-z0-9_.-]+/g, '_')}`, object: cfg.object, latlon: at, label: String(area.short ?? area.title ?? '').toUpperCase(),
        style: cfg.style ?? 'tiny', marker: 'none', priority: 20 + (area.severity ?? 0) * 5, tap_action: { action: 'none' },
        group: `${id}|${area.severity ?? 0}|${area.short ?? area.title ?? ''}`,
        color: written[Math.max(0, Math.min(3, area.severity ?? 0))] ?? DEFAULT_COLORS[Math.max(0, Math.min(3, area.severity ?? 0))]
      }));
      const all = [...defs, ...selectedPoint, ...rings];
      const key = all.map((/** @type {any} */ d) => `${d.id}@${(d.latlon ?? []).join(',')}=${d.label ?? ''}:${d.color ?? ''}`).join('|');
      if (key !== named) { named = key; ctx.objectPoints?.(id, all); }
    }
  };

  const changed = () => { due = true; ctx.requestFrame(); };
  const watch = (/** @type {string} */ of) => watched.set(of, ctx.weather?.watchAreas?.(of, changed) ?? null);
  // (every feed that is on: one switched on is watched from then on, one switched off is let go)
  const follow = () => {
    const on = (ctx.weather?.onAreaFeeds?.() ?? []).filter((/** @type {string} */ f) => !excluded.includes(f));
    for (const [f, stop] of [...watched]) if (!on.includes(f)) { stop?.(); watched.delete(f); marked.delete(f); }
    for (const f of on) if (!watched.has(f)) watch(f);
    changed();
  };
  const stopList = every ? ctx.weather?.watchAreaFeeds?.(follow) ?? null : null;
  if (every) { if (ctx.weather?.onAreaFeeds?.()) follow(); } else if (feed) watch(feed);

  const out = built(cfg, node, {});
  out.lod = () => {
    const h = /** @type {any} */ (host());
    const on = h?.placeNode ?? h?.node;
    if (on && node.parent) {
      on.updateWorldMatrix(true, false);
      node.parent.updateWorldMatrix(true, false);
      node.matrix.copy(inverse.copy(node.parent.matrixWorld).invert()).multiply(on.matrixWorld);
      node.matrixWorldNeedsUpdate = true;
    }
    const info = h?.mapInfo?.();
    const key = info ? `${info.centre}|${info.span}|${info.known}` : '';
    // an area comes into force or ends as the scene clock moves
    const date = ctx.date?.() ?? Date.now();
    // (the place it watches moved: another one was selected; or a named place did: a zone was moved)
    // (told again, not drawn again: which areas cover a place is in the report, the outlines are the same.
    // Drawing them again for every object made selecting a place wait for 20 fills, 2026-12-31)
    if ((cfg.place !== undefined || placeNames) && typeof cfg.select_key === 'string' && placesNow().key !== placeWas) tell();
    if (typeof cfg.select_key === 'string' && viewMoved()) tell();
    if (due || h !== placedOn || key !== placedKey || date < span[0] || date >= span[1]) { placedKey = key; fill(); }
    // the feed was received again, went out of date, or fails: the card reads the source tags again
    const now = [...watched.keys()].map((f) => { const set = feedNow(f), at = feedState(set, service(), Date.now()); return `${f}|${at.state}|${at.stale}|${set.fetched}|${set.name}`; }).join(' ');
    if (now !== tagged) { tagged = now; ctx.layersChanged?.(); }
    // (the scene fades an object through its materials: the insides keep their share of it)
  };
  /** What a scene that stands still is woken for: the date leaving the span drawn, the feed going out of date */
  out.nextChange = () => ({ dates: span, at: Math.min(Infinity, ...[...watched.keys()].map((f) => feedState(feedNow(f), service(), Date.now()).until)) });
  /** The feed's source tag: its credit, when it was received, and whether it still updates */
  out.sourceTags = () => (every ? [...watched.keys()] : [feed]).flatMap((of) => {
    const set = feedNow(of), at = feedState(set, service(), Date.now());
    if (at.state === 'off' && among()) return [];
    /** @type {import('../layers/frames.js').LayerTag} */
    const tag = {
      id, layer: of, name: set.name ?? of.replace(/_/g, ' '), credit: set.credit?.credit_short ?? '', state: at.state,
      dataTime: set.fetched ?? null, basis: 'fetched', run: null, stale: at.stale, source: set.credit ?? null
    };
    return [{ ...tag, line: tagLine(tag), status: tagStatus(tag) }];
  });
  /** @type {any} */ (out).areasInfo = () => ({ feed, status, selected, shown: shown.map((a) => a.id), on: placedOn?.id ?? null, lines: lines.map((l) => (l.geometry.getAttribute('position')?.count ?? 0) / 2), triangles: fills.map((f) => (f.geometry.getAttribute('position')?.count ?? 0) / 3), labels: named ? named.split('|').length : 0 });
  const near = new Vector3(), far = new Vector3(), toHost = new Matrix4();
  /**
   * The areas under a point of the screen (-1 to 1 each way), the most severe first.
   * @returns {any[]}
   */
  /** @type {any} */ (out).areasUnder = (/** @type {any} */ camera, /** @type {number} */ nx, /** @type {number} */ ny) => {
    const h = /** @type {any} */ (host());
    const on = h?.placeNode ?? h?.node;
    if (!on || !shown.length) return [];
    on.updateWorldMatrix(true, false);
    toHost.copy(on.matrixWorld).invert();
    near.set(nx, ny, -1).unproject(camera).applyMatrix4(toHost);
    far.set(nx, ny, 1).unproject(camera).applyMatrix4(toHost);
    /** @type {number[] | null} */
    let place = null;
    if (h.lonLatAt) {
      const t = near.y / (near.y - far.y);
      if (Number.isFinite(t) && t > 0 && t <= 1) place = h.lonLatAt(near.x + (far.x - near.x) * t, near.z + (far.z - near.z) * t);
    } else if (h.radius) {
      // the ray's first meeting with the sphere
      const d = far.clone().sub(near).normalize();
      const b = near.dot(d), c = near.lengthSq() - h.radius * h.radius, disc = b * b - c;
      if (disc >= 0) {
        const p = near.clone().addScaledVector(d, -b - Math.sqrt(disc));
        place = [(Math.atan2(p.x, p.z) * 180) / Math.PI, (Math.asin(Math.max(-1, Math.min(1, p.y / h.radius))) * 180) / Math.PI];
      }
    }
    if (!place) return [];
    return [...shown].reverse().filter((a) => areaHolds(a, /** @type {number[]} */ (place)[0], /** @type {number[]} */ (place)[1]));
  };
  /** Whether one of its areas is the selected one */
  /** @type {any} */ (out).hasSelected = () => selected !== null;
  /** What its part of the group's areas is worked out from: each feed's areas, its state and what it waits for, and the scene's time */
  /** @type {any} */ (out).areaSources = () => [choiceNow().at, ...[...watched.keys()].flatMap((f) => { const set = feedNow(f); return [f, set.areas, set.status, set.fetched, set.waiting]; })];
  /** What it adds to its group's list: its areas in force and all it has, whether its feed is switched on (null: not known yet) */
  /** @type {any} */ (out).areasNow = () => {
    const areas = allAreas(), known = chooseAreas(areas, { kinds, minSeverity, at: NaN });
    // (every feed: it is switched on while one of them is; not known until the list was read)
    // (`of`: the feeds it draws; `unread`: one of them fails and was never received; `waiting`: how many alerts of each have no outline yet; the globe and the maps draw the same feeds)
    const sets = [...watched.keys()].map((f) => feedNow(f));
    const more = { of: [...watched.keys()], unread: sets.some((s) => s.status === 'error' && !s.fetched), waiting: Object.fromEntries([...watched.keys()].map((f, n) => [f, Number(sets[n].waiting) || 0])) };
    if (every) return { feed, ...more, inForce: chooseAreas(areas, choiceNow()), known, enabled: ctx.weather?.onAreaFeeds?.() ? watched.size > 0 : null };
    const set = feedNow();
    return { feed, ...more, inForce: chooseAreas(areas, choiceNow()), known, enabled: set.status === 'loading' || (set.status === 'error' && !set.fetched) ? null : set.status !== 'disabled' && set.status !== 'unknown' };
  };
  /** The group's areas in force, those over the place it watches first, then the most severe first: the order a list shows them and a step (`<select_key>.index`) goes through them; `everyFeed`: whatever feed the list is kept to */
  /** @type {any} */ (out).areasList = (/** @type {boolean} */ everyFeed = false) => {
    const at = placesNow().at;
    return areasInOrder(listed(group().map((o) => o.areasNow()), everyFeed ? null : onlyNow()), Array.isArray(at) ? /** @type {[number, number]} */ (at) : null, order);
  };
  /** Where in that list the most severe area over the place it watches stands, from 1; 0 when none does (`<select_key>.index: place`) */
  /** @type {any} */ (out).placeIndex = () => {
    const { at } = placesNow();
    if (!Array.isArray(at)) return 0;
    let best = 0, most = -1;
    /** @type {any} */ (out).areasList().forEach((/** @type {any} */ a, /** @type {number} */ i) => {
      if (Number(a.severity ?? 0) > most && areaHolds(a, at[1], at[0])) { best = i + 1; most = Number(a.severity ?? 0); }
    });
    return best;
  };
  /** Whether it draws an area now */
  /** @type {any} */ (out).showsArea = (/** @type {any} */ area) => !!area && shown.some((a) => a.id === area.id && a.feed === area.feed);
  /** Mark an area as the selected one (null: none); one of another feed only dims these */
  /** @type {any} */ (out).selectArea = (/** @type {any | null} */ area) => {
    const mine = !!area && watched.has(area.feed);
    const own = mine ? area.id : null, other = !!area && !mine, of = mine ? area.feed : '';
    if (own !== selected || of !== selectedFeed || other !== elsewhere) { selected = own; selectedFeed = of; elsewhere = other; due = true; ctx.requestFrame(); }
  };
  /** The areas that hold a place, the most severe first (a tap) */
  /** @type {any} */ (out).areasAt = (/** @type {number} */ lon, /** @type {number} */ lat) => [...shown].reverse().filter((a) => areaHolds(a, lon, lat));
  out.dispose = () => { stopList?.(); for (const stop of watched.values()) stop?.(); watched.clear(); for (const l of lines) l.geometry.dispose(); for (const f of fills) f.geometry.dispose(); for (const m of [...lineMaterials, ...fillMaterials, pickedMaterial]) m.dispose(); picked.geometry.dispose(); };
  return out;
}
