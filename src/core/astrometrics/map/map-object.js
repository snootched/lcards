/**
 * `type: map`: a flat map of a region, drawn by LCARdS from Home Assistant's vector map
 * tiles (the `map_tiles` integration): sea and lakes as a dark fill with a coastline,
 * borders, rivers and roads as thin lines, and place names as the card's own labels, all
 * in theme colours. `detail` says how much of what the tiles hold is drawn
 * (map-features.js).
 *
 * The map lies on the object's own plane: `latlon` is its centre, `span` its width on
 * the ground in kilometres, `size` its width and depth in scene units. That scale is
 * fixed; what is drawn follows the camera (`lod`, before each render):
 *
 * - The tile zoom is the one whose tiles are about a third of the ground in view, so
 *   zooming in brings finer tiles. A new zoom is drawn hidden and shown when all of it
 *   is in, then the old one goes: no gap, no doubled lines.
 * - The tiles are the ones under the view, on the plane (`size` is the map's edge) or,
 *   with `endless`, wherever the camera looks. Tiles left behind are removed.
 * - The names are chosen again for the view.
 *
 * A tile that was decoded before is drawn at once, so a rebuild (a colour change,
 * another detail) does not wait.
 *
 * @module core/astrometrics/map/map-object
 */
import { BufferGeometry, Color, Matrix4, Vector3, Float32BufferAttribute, Group, LineBasicMaterial, LineLoop, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry, ShapeUtils, Vector2, DoubleSide, SRGBColorSpace } from 'three';
import { built, num, pair } from '../objects/common.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { tileKey } from './tile-math.js';
import { mapDetail, tileFeatures, mapNames } from './map-features.js';
import { mapFrame, lonLatOnPlane, tileOnPlane, clipPieces, clipRing, zoomForView, tilesForRect, viewRect, rectMeet, pictureSurface } from './map-geometry.js';
import { decodeTile } from './map-decode.js';

/** Decoded tiles, by name: the newest MAX_TILES are kept (a map of nine tiles and its neighbours) */
const MAX_TILES = 64;
/** Tiles a map draws at once, and fetches at once */
const MAX_SHOWN = 25;
const MAX_LOADING = 6;
/** Points round a zone ring */
const RING_STEPS = 72;
/** @type {Map<string, any>} */
const decoded = new Map();
/** @type {Map<string, Promise<any>>} tiles being fetched */
const loading = new Map();

/** Forget every decoded tile (tests) */
export function clearMapTiles() {
    decoded.clear();
    loading.clear();
}

/** A decoded tile, marked as just used (the least recently used go first) @param {string} key */
function recent(key) {
    const layers = decoded.get(key);
    decoded.delete(key);
    decoded.set(key, layers);
    return layers;
}

/**
 * A tile, decoded: from memory, else fetched through the adapter (once, however many
 * maps ask). null when it cannot be had.
 * @param {any} adapter - map-tiles.js
 * @param {{ z: number, x: number, y: number }} tile
 * @returns {Promise<any>}
 */
function loadTile(adapter, tile) {
    const key = tileKey(tile);
    if (decoded.has(key)) return Promise.resolve(recent(key));
    let pending = loading.get(key);
    if (!pending) {
        pending = Promise.resolve(adapter?.vectorTile?.(tile)).then((bytes) => {
            loading.delete(key);
            if (!bytes) return null;
            const layers = decodeTile(bytes);
            decoded.set(key, layers);
            // the longest unused go first (a Map keeps the order things were added in)
            while (decoded.size > MAX_TILES) decoded.delete(decoded.keys().next().value);
            return layers;
        }).catch((/** @type {any} */ err) => {
            loading.delete(key);
            lcardsLog.debug(`[Astrometrics] map tile ${key} failed`, err);
            return null;
        });
        loading.set(key, pending);
    }
    return pending;
}

/** The lines the map draws, with the config part each takes its colour and opacity from */
const LINES = /** @type {const} */ ([
    ['coast', 'water', 1], ['lake', 'water', 0.9], ['river', 'rivers', 0.5],
    ['state', 'states', 0.55], ['country', 'borders', 1], ['road', 'roads', 0.4]
]);
/** Default colours by part (theme tokens; resolved by ctx.color) */
const COLORS = {
    water: 'theme:colors.ui.primary',
    rivers: 'theme:colors.ui.primary',
    borders: 'theme:colors.ui.tertiary',
    states: 'theme:colors.ui.secondary',
    roads: 'theme:colors.ui.tertiary',
    fill: 'theme:darken(colors.ui.primary, 0.75)',
    names: 'theme:colors.ui.secondary'
};

/** A part's setting: `false` hides it, an object sets its keys @param {any} v */
const partOf = (v) => (v === false ? { show: false } : v && typeof v === 'object' ? v : {});

/**
 * @param {any} cfg
 * @param {import('../objects/common.js').BuildContext & { mapTiles?: any, objectPoints?: (id: string, defs: any[]) => void }} ctx
 * @returns {import('../objects/common.js').BuiltObject}
 */
export function buildMap(cfg, ctx) {
    const node = new Group();
    node.name = `map:${cfg.id ?? ''}`;
    const [width, depth] = pair(cfg.size, [60, 60]);
    const out = built(cfg, node, { flat: true });
    // the centre as written, or the place of the point it names; while that is not known the map draws nothing
    const known = ctx.latlonOf ? ctx.latlonOf(cfg.latlon) : Array.isArray(cfg.latlon) ? cfg.latlon : null;
    /** @type {any} */ (out).centreSeen = JSON.stringify(known);
    const centre = known ?? [0, 0];
    const lat = Math.max(-85, Math.min(85, num(centre[0], 0))), lon = num(centre[1], 0);
    const spanKm = Math.max(1, num(cfg.span, 1000));
    const detail = mapDetail(cfg.detail);
    // a part set on the object wins over the level: `rivers: false` hides them at any detail,
    // `states: true` (or its settings) draws them at low
    if (cfg.rivers !== undefined) detail.rivers = cfg.rivers !== false;
    if (cfg.borders !== undefined) detail.countries = cfg.borders !== false;
    if (cfg.states !== undefined) detail.states = cfg.states !== false;
    const opacity = num(cfg.opacity, 1);
    const frame = mapFrame({ lon, lat, spanKm, width, depth });
    const endless = cfg.endless === true;
    /** The map's edge: the plane, or none */
    const edge = endless ? null : { x0: -frame.halfW, z0: -frame.halfD, x1: frame.halfW, z1: frame.halfD };
    const clipW = endless ? Infinity : frame.halfW, clipD = endless ? Infinity : frame.halfD;
    const plane = { x0: -frame.halfW, z0: -frame.halfD, x1: frame.halfW, z1: frame.halfD };

    // Every colour is asked for now (the build records them, so a theme change can fade
    // from one to the other); the materials are shared by every tile.
    const parts = { water: partOf(cfg.water), rivers: partOf(cfg.rivers), borders: partOf(cfg.borders), states: partOf(cfg.states), roads: partOf(cfg.roads), names: partOf(cfg.names) };
    const colorOf = (/** @type {keyof typeof COLORS} */ part, /** @type {any} */ value) => ctx.color(value, COLORS[part]);
    /** @type {Record<string, LineBasicMaterial | null>} */
    const lineMaterials = {};
    for (const [key, part, alpha] of LINES) {
        const own = parts[/** @type {keyof typeof parts} */ (part)];
        if (own.show === false) { lineMaterials[key] = null; continue; }
        const c = colorOf(part, own.color ?? (part === 'water' || part === 'rivers' ? cfg.color : undefined));
        lineMaterials[key] = new LineBasicMaterial({ color: new Color().setRGB(c[0], c[1], c[2], SRGBColorSpace), transparent: true, opacity: alpha * (c[3] ?? 1) * opacity, depthWrite: false });
    }
    const fillColor = parts.water.show === false || parts.water.fill === false ? null : ctx.color(parts.water.fill, COLORS.fill);
    const fillMaterial = fillColor ? new MeshBasicMaterial({ color: new Color().setRGB(fillColor[0], fillColor[1], fillColor[2], SRGBColorSpace), transparent: true, opacity: (fillColor[3] ?? 1) * opacity, depthWrite: false, side: DoubleSide }) : null;

    // what a tap can hit, and what the map's size is before a tile is in
    const ground = new Mesh(new PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new MeshBasicMaterial({ visible: false }));
    node.add(ground);
    out.pickMeshes.push(ground);

    // Pictures over the map (`layers`, as on a sphere: weather from the catalogue, or files):
    // the sphere's own layer set, on a surface whose corners know their latitude and longitude
    const pictures = new BufferGeometry();
    const coverPictures = (/** @type {import('./map-geometry.js').PlaneRect} */ rect) => {
        const surface = pictureSurface(frame, rect);
        pictures.setAttribute('position', new Float32BufferAttribute(surface.positions, 3));
        pictures.setAttribute('uv', new Float32BufferAttribute(surface.uvs, 2));
        pictures.setAttribute('normal', new Float32BufferAttribute(new Float32Array(surface.positions.length).map((_v, i) => (i % 3 === 1 ? 1 : 0)), 3));
        if (!pictures.index) pictures.setIndex(surface.index);
    };
    const layered = known && Array.isArray(cfg.layers) && cfg.layers.length && /** @type {any} */ (ctx).layers
        ? /** @type {any} */ (ctx).layers.sphereLayers(cfg, ctx, { geometry: pictures, base: null, look: null }) : null;
    if (layered) {
        coverPictures({ x0: -frame.halfW, z0: -frame.halfD, x1: frame.halfW, z1: frame.halfD });
        for (const mesh of layered.meshes) {
            // over the water's fill, under the lines; the surface moves with the view, so it is never culled by where it was
            mesh.renderOrder = 1.5;
            mesh.frustumCulled = false;
            mesh.material.depthTest = false;
            node.add(mesh);
        }
        out.layers = layered;
        out.live = (key, value) => layered.live(key, value ?? null);
        out.tick = (dt) => layered.tick(dt);
    }

    let gone = false;
    /**
     * The tiles drawn, by tile and world copy. `group.visible` is false for a zoom that
     * is still coming in.
     * @type {Map<string, { tile: any, group: Group, places: { name: string, kind: string, population: number, x: number, z: number }[], pieces: number, triangles: number }>}
     */
    const shown = new Map();
    /** Wanted tiles that could not be had */
    const failed = new Set();
    /** @type {Map<string, any>} the tiles the view wants, by the same key */
    let want = new Map();
    /** The zoom the view wants, and the zoom on show (they differ while a new one comes in) */
    let wantZ = 0, level = -1;
    /** @type {any[]} wanted tiles still to fetch, nearest the view's middle first */
    let queue = [];
    let loadingNow = 0;
    /** The part of the plane the names are chosen from */
    let nameRect = plane;
    let namesShown = '', namesCount = 0, namesDue = false;
    const drawKey = (/** @type {any} */ t) => `${tileKey(t)}@${t.wrap ?? 0}`;

    /** One tile's lines and fills, cut to the map's edge */
    const addTile = (/** @type {any} */ tile, /** @type {any} */ layers, /** @type {boolean} */ visible) => {
        const drawn = tileFeatures(layers, detail);
        const at = tileOnPlane(frame, tile);
        const group = new Group();
        group.visible = visible;
        const entry = { tile, group, places: /** @type {any[]} */ ([]), pieces: 0, triangles: 0 };
        const onPlane = (/** @type {ArrayLike<number>} */ flat) => { const o = new Array(flat.length); for (let i = 0; i < flat.length; i += 2) { const [x, zz] = at(flat[i], flat[i + 1]); o[i] = x; o[i + 1] = zz; } return o; };
        for (const [key] of LINES) {
            const material = lineMaterials[key];
            const pieces = material ? clipPieces(onPlane(drawn.lines[key]), clipW, clipD) : [];
            if (!material || !pieces.length) continue;
            const positions = new Float32Array((pieces.length / 2) * 3);
            for (let i = 0, p = 0; i < pieces.length; i += 2, p += 3) { positions[p] = pieces[i]; positions[p + 1] = 0; positions[p + 2] = pieces[i + 1]; }
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
            const lines = new LineSegments(geometry, material);
            lines.renderOrder = 2;
            group.add(lines);
            entry.pieces += pieces.length / 4;
        }
        if (fillMaterial) {
            const positions = [];
            for (const body of drawn.water) {
                const outer = clipRing(onPlane(body.outer), clipW, clipD);
                if (!outer.length) continue;
                const holes = body.holes.map((h) => clipRing(onPlane(h), clipW, clipD)).filter((h) => h.length);
                const contour = toVectors(outer), holeVectors = holes.map(toVectors);
                const all = [contour, ...holeVectors].flat();
                for (const face of ShapeUtils.triangulateShape(contour, holeVectors)) for (const i of face) positions.push(all[i].x, 0, all[i].y);
            }
            if (positions.length) {
                const geometry = new BufferGeometry();
                geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
                const mesh = new Mesh(geometry, fillMaterial);
                mesh.position.y = -0.01;
                mesh.renderOrder = 1;
                group.add(mesh);
                entry.triangles += positions.length / 9;
            }
        }
        for (const p of drawn.places) {
            const [x, zz] = at(p.x, p.y);
            if (Math.abs(x) <= clipW && Math.abs(zz) <= clipD) entry.places.push({ name: p.name, kind: p.kind, population: p.population, x, z: zz });
        }
        node.add(group);
        shown.set(drawKey(tile), entry);
    };

    const removeTile = (/** @type {string} */ key) => {
        const entry = shown.get(key);
        if (!entry) return;
        node.remove(entry.group);
        // the materials are the map's own and stay
        for (const child of entry.group.children) /** @type {any} */ (child).geometry?.dispose();
        shown.delete(key);
    };

    /** The place names in view, as points of this object: the card's label layer draws and spaces them */
    const namePoints = () => {
        if (parts.names.show === false || !detail.names) return [];
        const id = String(cfg.id ?? 'map');
        const places = [];
        for (const entry of shown.values()) {
            if (!entry.group.visible) continue;
            for (const p of entry.places) if (p.x >= nameRect.x0 && p.x <= nameRect.x1 && p.z >= nameRect.z0 && p.z <= nameRect.z1) places.push(p);
        }
        // a name keeps its point as the view moves, so its label is moved, not made again
        const used = new Set();
        return mapNames(places, detail.names).map((p) => {
            let slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || '_';
            while (used.has(slug)) slug += '_';
            used.add(slug);
            return {
                id: `${id}.name.${slug}`, object: cfg.id, xyz: [p.x, 0, p.z], label: p.name.toUpperCase(),
                style: parts.names.style ?? (p.population >= 1_000_000 ? 'minor' : 'tiny'), color: parts.names.color ?? COLORS.names,
                marker: 'dot', priority: 20 + Math.min(19, Math.round(Math.log10(Math.max(p.population, 1)) * 2)), tap_action: { action: 'none' }
            };
        });
    };

    /** Hand the names to the card when they changed (the scene takes points once it is built: `lod` calls this) */
    const publishNames = () => {
        namesDue = false;
        const points = namePoints();
        const sig = points.map((p) => `${p.id}@${p.xyz[0].toFixed(3)},${p.xyz[2].toFixed(3)}`).join('|');
        namesCount = points.length;
        if (sig === namesShown) return;
        namesShown = sig;
        ctx.objectPoints?.(String(cfg.id ?? 'map'), points);
    };

    /** Every wanted tile is drawn or cannot be had: show a new zoom, drop the old, choose the names */
    const settle = () => {
        for (const key of want.keys()) if (!shown.has(key) && !failed.has(key)) return;
        // a zoom none of whose tiles could be had does not replace the one on show
        if (wantZ !== level && [...want.keys()].some((key) => shown.has(key))) {
            for (const [key, entry] of shown) if (entry.tile.z !== wantZ) removeTile(key);
            level = wantZ;
        }
        if (level === wantZ) for (const entry of shown.values()) entry.group.visible = true;
        namesDue = true;
    };

    const adapter = ctx.mapTiles ?? null;
    const pump = () => {
        while (loadingNow < MAX_LOADING && queue.length) {
            const tile = queue.shift();
            const key = drawKey(tile);
            if (!want.has(key) || shown.has(key)) continue;
            loadingNow++;
            loadTile(adapter, tile).then((layers) => {
                loadingNow--;
                if (gone) return;
                if (want.has(key) && !shown.has(key)) {
                    if (layers) addTile(tile, layers, tile.z === level || level < 0); else failed.add(key);
                    settle();
                    ctx.requestFrame();
                }
                pump();
            });
        }
    };

    /** Draw these tiles: the ones in memory now, the rest as they arrive; remove what the view left */
    const show = (/** @type {any[]} */ tiles, /** @type {number} */ z) => {
        want = new Map(tiles.map((t) => [drawKey(t), t]));
        wantZ = z;
        if (level < 0) level = z;
        for (const key of failed) if (!want.has(key)) failed.delete(key);
        // gone from the view; the zoom on show stays whole while another comes in
        for (const [key, entry] of shown) if (!want.has(key) && (wantZ === level || entry.tile.z !== level)) removeTile(key);
        const have = adapter?.available?.();
        queue = [];
        for (const tile of tiles) {
            const key = drawKey(tile);
            if (shown.has(key) || failed.has(key)) continue;
            if (decoded.has(tileKey(tile))) addTile(tile, recent(tileKey(tile)), z === level);
            else if (have) queue.push(tile);
            else failed.add(key);
        }
        if (!have && failed.size) lcardsLog.debug('[Astrometrics] map: Home Assistant\'s map tiles integration is not there; the map stays empty');
        pump();
        settle();
    };

    // Before the first render: the whole plane, at the zoom its span asks for
    if (known) show(tilesForRect(frame, plane, zoomForView(frame, width), { limit: MAX_SHOWN }), zoomForView(frame, width));

    // What the camera sees of the plane, before each render
    const toLocal = new Matrix4(), near = new Vector3(), far = new Vector3();
    /** Where a screen point (-1 to 1 each way) meets the plane, or null @param {any} camera @param {number} x @param {number} y @returns {[number, number] | null} */
    const meet = (camera, x, y) => {
        near.set(x, y, -1).unproject(camera).applyMatrix4(toLocal);
        far.set(x, y, 1).unproject(camera).applyMatrix4(toLocal);
        const t = near.y / (near.y - far.y);
        return Number.isFinite(t) && t > 0 && t <= 1 ? [near.x + (far.x - near.x) * t, near.z + (far.z - near.z) * t] : null;
    };
    /** @type {{ x: number, z: number, w: number } | null} the view the tiles were last chosen for */
    let seen = null;
    // Zone rings: the radius of each zone point standing on the map, drawn on the ground
    const ringColor = ctx.color(undefined, COLORS.names);
    const ringMaterial = new LineBasicMaterial({ color: new Color().setRGB(ringColor[0], ringColor[1], ringColor[2], SRGBColorSpace), transparent: true, opacity: 0.8 * opacity, depthWrite: false });
    const rings = new Group();
    node.add(rings);
    let ringsShown = '';
    const unitsPerKm = width / spanKm;
    const drawRings = () => {
        const list = ctx.zoneRings?.(String(cfg.id ?? '')) ?? [];
        const sig = JSON.stringify(list);
        if (sig === ringsShown) return;
        ringsShown = sig;
        for (const child of [...rings.children]) { rings.remove(child); /** @type {any} */ (child).geometry?.dispose(); }
        for (const ring of list) {
            const [x, zz] = lonLatOnPlane(frame, ring.lon, ring.lat);
            // (Mercator stretches the ground away from the map's own latitude; over a region the ring stays near enough round)
            const r = (ring.metres / 1000) * unitsPerKm;
            if (Math.abs(x) > clipW || Math.abs(zz) > clipD) continue;
            const positions = new Float32Array(RING_STEPS * 3);
            for (let i = 0; i < RING_STEPS; i++) { const a = (i / RING_STEPS) * Math.PI * 2; positions[i * 3] = x + Math.cos(a) * r; positions[i * 3 + 1] = 0.01; positions[i * 3 + 2] = zz + Math.sin(a) * r; }
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
            const loop = new LineLoop(geometry, ringMaterial);
            loop.renderOrder = 3;
            rings.add(loop);
        }
    };

    /** Whether the map is switched off (`visible: false`, on it or on what holds it): it then loads nothing */
    const hidden = () => { for (let n = /** @type {any} */ (node); n; n = n.parent) if (n.visible === false) return true; return false; };

    out.lod = ({ camera }) => {
        if (gone || !known || hidden()) return;
        drawRings();
        camera.updateMatrixWorld();
        node.updateWorldMatrix(true, false);
        toLocal.copy(node.matrixWorld).invert();
        const centre = meet(camera, 0, 0);
        const left = centre && meet(camera, -1, 0), right = centre && meet(camera, 1, 0);
        // looking away from the plane: what is drawn stays
        if (centre && left && right) {
            const w = Math.hypot(right[0] - left[0], right[1] - left[1]);
            // a small move changes nothing: the tiles and names are chosen again once the view has moved a tenth of its width, or zoomed that much
            if (!seen || Math.hypot(centre[0] - seen.x, centre[1] - seen.z) > w * 0.1 || Math.abs(Math.log2(w / seen.w)) > 0.12) {
                seen = { x: centre[0], z: centre[1], w };
                const all = viewRect([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => meet(camera, x, y)), centre, w);
                const rect = edge ? rectMeet(all, edge) : all;
                if (rect) {
                    // on a plane, a camera far enough to see all of it draws what the span asks for, no less
                    const z = zoomForView(frame, edge ? Math.min(w, width) : w, wantZ);
                    nameRect = rect;
                    if (layered && !edge) coverPictures(rect);
                    show(tilesForRect(frame, rect, z, { limit: MAX_SHOWN, centre: edge ? undefined : centre }), z);
                }
            }
        }
        if (namesDue) publishNames();
    };

    // a point given as latitude and longitude stands on the map (`latlon` with `object`); off a map's edge it is not shown
    out.latlonLocal = (pLat, pLon, alt) => {
        if (!known) return null;
        const [x, zz] = lonLatOnPlane(frame, pLon, pLat);
        return Math.abs(x) <= clipW && Math.abs(zz) <= clipD ? new Vector3(x, alt, zz) : null;
    };

    /** What the map holds now (tests and the debug API) */
    /** @type {any} */ (out).mapInfo = () => {
        let drawn = 0, missing = 0, pieces = 0, triangles = 0;
        for (const key of want.keys()) { if (shown.has(key)) drawn++; else if (failed.has(key)) missing++; }
        for (const entry of shown.values()) if (entry.group.visible) { pieces += entry.pieces; triangles += entry.triangles; }
        return { rings: rings.children.length, known: !!known, tiles: want.size, drawn, missing, pieces, triangles, names: namesCount, zoom: wantZ, level, held: shown.size, keys: [...want.keys()], span: spanKm, centre: [lat, lon] };
    };
    out.dispose = () => { gone = true; layered?.dispose(); pictures.dispose(); };
    return out;
}

/** A flat ring as three.js points (x, and z as y) @param {number[]} flat @returns {Vector2[]} */
function toVectors(flat) {
    const out = [];
    for (let i = 0; i < flat.length; i += 2) out.push(new Vector2(flat[i], flat[i + 1]));
    return out;
}
