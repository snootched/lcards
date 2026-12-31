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
import { BufferGeometry, CanvasTexture, Color, Matrix4, Vector3, Float32BufferAttribute, Group, LineBasicMaterial, LineLoop, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry, ShapeUtils, Vector2, DoubleSide, SRGBColorSpace } from 'three';
import { built, num, pair } from '../objects/common.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { tileKey } from './tile-math.js';
import { MAP_TAG, retryDelay } from './map-tiles.js';
import { mapDetail, tileFeatures, mapNames, MAP_EXTENT } from './map-features.js';
import { mapFrame, lonLatOnPlane, planeToLonLat, tileOnPlane, clipPieces, clipRing, zoomForView, tilesForRect, viewRect, rectMeet, pictureSurface, worldRect } from './map-geometry.js';
import { decodeTile } from './map-decode.js';

/** Decoded tiles, by name: the newest MAX_TILES are kept (a map of nine tiles and its neighbours) */
const MAX_TILES = 64;
/** Tiles a map draws at once, and fetches at once */
const MAX_SHOWN = 25;
const MAX_LOADING = 6;
/** The street map's canvas, CSS pixels (street/street-map.js STREET_PIXELS) */
const STREET_CANVAS = 1024;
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
/**
 * Default colours by part: the map's own theme tokens (components.map.*), each a CSS
 * variable of its own (--lcards-map-land, ...) over the palette colour (resolved by ctx.color)
 */
const COLORS = {
    land: 'theme:components.map.land',
    water: 'theme:components.map.water',
    rivers: 'theme:components.map.rivers',
    borders: 'theme:components.map.borders',
    states: 'theme:components.map.states',
    roads: 'theme:components.map.roads',
    fill: 'theme:components.map.fill',
    names: 'theme:components.map.names'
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
    /** Where an endless map ends all the same: the world, once (tiles, land, pictures, points and areas alike) */
    const world = worldRect(frame);
    const clipW = endless ? Infinity : frame.halfW, clipD = endless ? Infinity : frame.halfD;
    const plane = { x0: -frame.halfW, z0: -frame.halfD, x1: frame.halfW, z1: frame.halfD };

    // Every colour is asked for now (the build records them, so a theme change can fade
    // from one to the other); the materials are shared by every tile.
    const parts = { land: partOf(cfg.land), water: partOf(cfg.water), rivers: partOf(cfg.rivers), borders: partOf(cfg.borders), states: partOf(cfg.states), roads: partOf(cfg.roads), names: partOf(cfg.names) };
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

    // The land: one sheet under the water, the plane itself or what the view shows of an endless
    // map (out.lod moves it). Without it the land is whatever is behind the map: the stars.
    const landColor = cfg.render === 'streets' || parts.land.show === false ? null : ctx.color(parts.land.color, COLORS.land);
    const landMaterial = landColor ? new MeshBasicMaterial({ color: new Color().setRGB(landColor[0], landColor[1], landColor[2], SRGBColorSpace), transparent: true, opacity: (landColor[3] ?? 1) * opacity, depthWrite: false, side: DoubleSide }) : null;
    const landGeometry = new BufferGeometry();
    landGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(12), 3));
    landGeometry.setIndex([0, 2, 1, 1, 2, 3]);
    /** @type {import('./map-geometry.js').PlaneRect | null} */
    let landRect = null;
    const coverLand = (/** @type {import('./map-geometry.js').PlaneRect} */ rect) => {
        landRect = rect;
        const p = /** @type {any} */ (landGeometry.getAttribute('position'));
        [[rect.x0, rect.z0], [rect.x1, rect.z0], [rect.x0, rect.z1], [rect.x1, rect.z1]].forEach(([x, zz], i) => p.setXYZ(i, x, -0.02, zz));
        p.needsUpdate = true;
    };
    const land = landMaterial ? new Mesh(landGeometry, landMaterial) : null;
    if (land) {
        coverLand({ x0: -frame.halfW, z0: -frame.halfD, x1: frame.halfW, z1: frame.halfD });
        // under the water's fill; it moves with the view, so it is never culled by where it was.
        // Shown once a tile is drawn: a map with no tiles stays empty
        land.renderOrder = 0.5;
        land.frustumCulled = false;
        land.visible = false;
        node.add(land);
    }

    // what a tap can hit, and what the map's size is before a tile is in
    const ground = new Mesh(new PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new MeshBasicMaterial({ visible: false }));
    node.add(ground);
    out.pickMeshes.push(ground);

    // Pictures over the map (`layers`, as on a sphere: weather from the catalogue, or files):
    // the sphere's own layer set, on a surface whose corners know their latitude and longitude
    const pictures = new BufferGeometry();
    /** @type {import('./map-geometry.js').PlaneRect | null} what the pictures cover now */
    let pictureRect = null;
    const coverPictures = (/** @type {import('./map-geometry.js').PlaneRect} */ rect) => {
        pictureRect = rect;
        const surface = pictureSurface(frame, rect);
        pictures.setAttribute('position', new Float32BufferAttribute(surface.positions, 3));
        pictures.setAttribute('uv', new Float32BufferAttribute(surface.uvs, 2));
        pictures.setAttribute('normal', new Float32BufferAttribute(new Float32Array(surface.positions.length).map((_v, i) => (i % 3 === 1 ? 1 : 0)), 3));
        if (!pictures.index) pictures.setIndex(surface.index);
    };
    const layered = known && Array.isArray(cfg.layers) && cfg.layers.length && /** @type {any} */ (ctx).layers
        ? /** @type {any} */ (ctx).layers.sphereLayers(cfg, ctx, { geometry: pictures, base: null, look: null, detail: true }) : null;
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
    /**
     * Wanted tiles that could not be had, each with how often it failed and when it is asked for
     * again (`retryDelay`): a display on a wall never moves its view, so nothing else would.
     * @type {Map<string, { tile: any, tries: number, at: number }>}
     */
    const failed = new Map();
    /** Failed tiles being asked for again right now */
    const retrying = new Set();
    const fail = (/** @type {string} */ key, /** @type {any} */ tile) => {
        const f = failed.get(key) ?? { tile, tries: 0, at: 0 };
        f.tries++;
        f.at = Date.now() + retryDelay(f.tries);
        failed.set(key, f);
        // (the line that says why, and when it is asked for again)
        namesDue = true;
    };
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
        // (it comes after the build: a colour change compares the shared materials instead, recolor.js)
        group.userData.later = true;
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

    /**
     * What the map says of itself where it has nothing to draw: a line a little above the middle of the view.
     * @param {string} word
     * @param {Record<string, any>} [text] - its fields' look, and a line under it
     */
    const stateLine = (word, text = {}) => [{
        id: `${cfg.id ?? 'map'}.state`, object: cfg.id, xyz: [seen?.x ?? 0, 0, seen ? seen.z - seen.w * 0.12 : 0], label: word, style: 'major',
        color: COLORS.names, marker: 'none', priority: 90, overlap: true, tap_action: { action: 'none' }, text
    }];

    /**
     * MAP NOT AVAILABLE, in the card's own error look (large, the theme's orange, on a plate), with the
     * reason under it and when the map is asked for again.
     * @param {string} why
     * @param {number} [at] - the next try, ms (Infinity: none is due)
     */
    const notAvailable = (why, at = Infinity) => {
        const wait = at - Date.now();
        // (a try that is minutes away has its time; a near one needs no clock)
        const again = !Number.isFinite(at) ? '' : wait < 60_000 ? 'TRYING AGAIN' : `NEXT TRY ${new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        const reason = [why.toUpperCase(), again].filter(Boolean).join(' · ');
        const plate = { background: 'var(--primary-background-color, black)', background_radius: 0 };
        return stateLine('MAP NOT AVAILABLE', {
            label: { ...plate, font_size: 28, background_padding: 14, color: 'var(--lcars-orange, var(--lcards-orange-medium))' },
            ...(reason ? { reason: { ...plate, content: reason, template: false, position: 'center', font_size: 15, background_padding: 14, color: 'var(--lcards-moonlight)' } } : {})
        });
    };
    /** When the first of the failed tiles in view is asked for again, ms */
    const nextTry = () => { let at = Infinity; for (const [key, f] of failed) if (want.has(key)) at = Math.min(at, f.at); return at; };

    /** Whether nothing of the map can be drawn where the view is: none of its tiles could be had, and none on show reaches into it */
    const nothingHere = () => {
        if (!want.size || [...want.keys()].some((key) => !failed.has(key))) return false;
        for (const { tile, group } of shown.values()) {
            const at = tileOnPlane(frame, tile), [x0, z0] = at(0, 0), [x1, z1] = at(MAP_EXTENT, MAP_EXTENT);
            if (group.visible && x1 > nameRect.x0 && x0 < nameRect.x1 && z1 > nameRect.z0 && z0 < nameRect.z1) return false;
        }
        return true;
    };

    /** The place names in view, as points of this object: the card's label layer draws and spaces them */
    const namePoints = () => {
        if (!streets && nothingHere()) return notAvailable(adapter?.failure?.() ?? '', nextTry());
        if (streets) {
            const id = String(cfg.id ?? 'map');
            const word = { loading: 'LOADING STREET MAP', busy: 'STREET MAP IN USE ON ANOTHER CARD' }[streetWas];
            if (word) return stateLine(word);
            if (streetWas === 'lost') return notAvailable('The browser took back its graphics memory');
            if (streetWas === 'failed') return notAvailable(streetWhy || adapter?.failure?.() || '', streetRetryAt);
            if (parts.names.show === false || !street || !streetChunk || !streetWant) return [];
            // The names of places are the card's own labels: level and readable however the map is
            // turned (street names are in the map's picture and turn with their streets)
            const inView = [];
            for (const p of street.places()) {
                const [x, zz] = lonLatOnPlane(frame, p.lon, p.lat);
                if (x >= nameRect.x0 && x <= nameRect.x1 && zz >= nameRect.z0 && zz <= nameRect.z1 && Math.abs(x) <= clipW && Math.abs(zz) <= clipD) inView.push({ ...p, x, z: zz });
            }
            const used = new Set();
            return streetChunk.streetPlaces(inView, streetWant.zoom).map((/** @type {any} */ p) => {
                let slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || '_';
                while (used.has(slug)) slug += '_';
                used.add(slug);
                return {
                    id: `${id}.name.${slug}`, object: cfg.id, xyz: [p.x, 0, p.z], label: p.name.toUpperCase(),
                    style: parts.names.style ?? (p.rank === 0 ? 'major' : p.rank === 1 ? 'minor' : 'tiny'), color: parts.names.color ?? COLORS.names,
                    // a name on a map is always there: it moves to a free side when it can, and is never hidden by another label
                    marker: 'none', _textBorder: true, priority: 40 - p.rank * 6, overlap: true, tap_action: { action: 'none' }
                };
            });
        }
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
                marker: { shape: 'dot', border: true }, _textBorder: true, priority: 20 + Math.min(19, Math.round(Math.log10(Math.max(p.population, 1)) * 2)), overlap: true, tap_action: { action: 'none' }
            };
        });
    };

    /** Hand the names to the card when they changed (the scene takes points once it is built: `lod` calls this) */
    const publishNames = () => {
        namesDue = false;
        const points = namePoints();
        const sig = points.map((p) => `${p.id}@${p.xyz[0].toFixed(3)},${p.xyz[2].toFixed(3)}=${p.label}`).join('|');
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
            // (one that failed while it waited here has its own time to be asked for again)
            if (!want.has(key) || shown.has(key) || (failed.has(key) && !retrying.has(key))) { retrying.delete(key); continue; }
            loadingNow++;
            loadTile(adapter, tile).then((layers) => {
                loadingNow--;
                retrying.delete(key);
                if (gone) return;
                if (want.has(key) && !shown.has(key)) {
                    if (layers) { failed.delete(key); addTile(tile, layers, tile.z === level || level < 0); } else fail(key, tile);
                    settle();
                    // (a frame is drawn either way: it shows the tile, or sets the timer for the next try)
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
        for (const key of [...failed.keys()]) if (!want.has(key)) { failed.delete(key); retrying.delete(key); }
        // gone from the view; the zoom on show stays whole while another comes in
        for (const [key, entry] of shown) if (!want.has(key) && (wantZ === level || entry.tile.z !== level)) removeTile(key);
        const have = adapter?.available?.();
        queue = [];
        for (const tile of tiles) {
            const key = drawKey(tile);
            if (shown.has(key) || failed.has(key)) continue;
            if (decoded.has(tileKey(tile))) addTile(tile, recent(tileKey(tile)), z === level);
            else if (have) queue.push(tile);
            else fail(key, tile);
        }
        if (!have && failed.size) lcardsLog.debug('[Astrometrics] map: Home Assistant\'s map tiles integration is not there; the map stays empty');
        pump();
        settle();
    };

    /** Ask again for the failed tiles whose time has come (before a render: the scene's wake timer brings one) */
    const retryDue = () => {
        const now = Date.now(), have = adapter?.available?.();
        let any = false;
        for (const [key, f] of failed) {
            if (f.at > now || retrying.has(key) || !want.has(key)) continue;
            // (no map tiles integration: nothing to ask, the wait only grows)
            if (!have) { fail(key, f.tile); continue; }
            retrying.add(key);
            queue.push(f.tile);
            any = true;
        }
        if (any) pump();
    };

    // Before the first render: the whole plane, at the zoom its span asks for
    const streets = cfg.render === 'streets';
    if (known && !streets) show(tilesForRect(frame, plane, zoomForView(frame, width), { limit: MAX_SHOWN }), zoomForView(frame, width));

    // ── `render: streets`: MapLibre draws the map on a canvas of its own, shown here as a picture ──
    // (the street chunk, with MapLibre in it, is fetched the first time the map shows)
    /** @type {any} */ let streetChunk = null;
    /** @type {any} */ let street = null;
    let streetAsked = false, streetBusy = false, streetWas = '';
    /** A street map that did not start is started again: how often it failed, and when */
    let streetTries = 0, streetRetryAt = 0;
    /** Why it did not start, in words ('': its tiles could not be had, and the tiles say why) */
    let streetWhy = '';
    /** @type {{ x0: number, z0: number, side: number } | null} the square of the plane the canvas shows once it has drawn */
    let square = null;
    /** @type {{ lon: number, lat: number, zoom: number } | null} */ let streetWant = null;
    /** @type {CanvasTexture | null} */ let streetTexture = null;
    const streetGeometry = new BufferGeometry();
    streetGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(12), 3));
    streetGeometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(8), 2));
    streetGeometry.setIndex([0, 2, 1, 1, 2, 3]);
    const streetMaterial = new MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, toneMapped: false, side: DoubleSide });
    const streetMesh = new Mesh(streetGeometry, streetMaterial);
    streetMesh.visible = false;
    streetMesh.frustumCulled = false;
    streetMesh.renderOrder = 1;
    if (streets) node.add(streetMesh);

    /** A scene colour as CSS @param {number[]} c */
    const css = (c) => `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${c[3] ?? 1})`;
    /** The style as the theme and the config have it now, with what it was made from */
    const streetStyleNow = () => {
        const of = (/** @type {keyof typeof COLORS} */ part, /** @type {any} */ value) => css(ctx.color(value, COLORS[part]));
        const colors = {
            ground: parts.land.show === false ? '#000000' : of('land', parts.land.color),
            water: parts.water.fill === false ? (parts.land.show === false ? '#000000' : of('land', parts.land.color)) : of('fill', parts.water.fill),
            shore: of('water', parts.water.color ?? cfg.color), rivers: of('rivers', parts.rivers.color ?? cfg.color),
            borders: of('borders', parts.borders.color), states: of('states', parts.states.color),
            roads: of('roads', parts.roads.color), names: of('names', parts.names.color)
        };
        const show = { water: parts.water.show !== false, rivers: parts.rivers.show !== false, borders: parts.borders.show !== false, states: parts.states.show !== false, roads: parts.roads.show !== false, names: parts.names.show !== false };
        // the card's own font: the theme's, as the labels have it
        // (the theme's font, its fallback, then the one LCARdS ships: the first the page has is used)
        const root = globalThis.getComputedStyle?.(globalThis.document?.documentElement);
        const named = (/** @type {string} */ name) => root?.getPropertyValue(name)?.split(',')[0].trim().replace(/^['"]|['"]$/g, '') ?? '';
        const font = [...new Set([named('--lcars-font'), named('--lcars-fallback-font'), 'Antonio'].filter(Boolean))];
        const tiles = streetChunk.STREET_TILES;
        return { key: JSON.stringify([colors, show, font, tiles]), font, style: () => streetChunk.streetStyle({ tiles, colors, font, show }) };
    };

    /** The canvas has a new picture: show it where it belongs */
    const streetDrawn = () => {
        if (gone || !street || !streetTexture || !square) return;
        // the part of the canvas's square that is on the map
        const x0 = Math.max(square.x0, -clipW), x1 = Math.min(square.x0 + square.side, clipW);
        const z0 = Math.max(square.z0, -clipD), z1 = Math.min(square.z0 + square.side, clipD);
        const u = (/** @type {number} */ x) => (x - /** @type {any} */ (square).x0) / /** @type {any} */ (square).side;
        const v = (/** @type {number} */ zz) => 1 - (zz - /** @type {any} */ (square).z0) / /** @type {any} */ (square).side;
        const position = streetGeometry.attributes.position, uv = streetGeometry.attributes.uv;
        [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, zz], i) => { position.setXYZ(i, x, 0, zz); uv.setXY(i, u(x), v(zz)); });
        position.needsUpdate = uv.needsUpdate = true;
        streetTexture.needsUpdate = true;
        streetMesh.visible = x1 > x0 && z1 > z0 && !street.lost();
        streetState();
        ctx.requestFrame();
    };
    /** How the street map is doing; one whose tiles cannot be had is asked for them again, later each time (`lod`) */
    const streetState = () => {
        if (!street) return;
        const state = street.lost() ? 'lost' : street.missing() ? 'failed' : 'ready';
        if (state === streetWas) return;
        if (state === 'failed') { streetTries = 1; streetRetryAt = Date.now() + retryDelay(1); } else streetTries = 0;
        streetWas = state;
        namesDue = true;
    };

    /** Start the street map, or take it back: the chunk, the font, a token, then MapLibre */
    const startStreet = async () => {
        if (streetAsked) return;
        streetAsked = true;
        streetWas = 'loading';
        namesDue = true;
        try {
            if (!adapter?.available?.()) throw new Error('Home Assistant\'s map tiles integration is not there');
            streetChunk ??= await import('./street/index.js');
            const now = streetStyleNow();
            // the names are drawn with a font of the page: it has to be loaded before the first letter is
            await Promise.all(now.font.map((family) => globalThis.document?.fonts?.load?.(`16px "${family}"`).catch(() => {})));
            if (gone || !streetWant) { streetAsked = false; return; }
            street = streetChunk.acquireStreetMap(out, {
                style: now.style(), styleKey: now.key, view: streetWant, onRender: streetDrawn, onIdle: () => { if (!gone) { streetState(); namesDue = true; ctx.requestFrame(); } },
                tile: (/** @type {{ z: number, x: number, y: number }} */ t) => Promise.resolve(adapter.vectorTile(t))
            });
            if (!street) {
                // another map on the page has the one street map: this one waits for it
                if (!streetBusy) lcardsLog.warn('[Astrometrics] map: another card is showing the street map; one is drawn at a time');
                streetBusy = true; streetAsked = false; streetWas = 'busy'; namesDue = true;
                return;
            }
            streetBusy = false;
            streetTries = 0;
            streetWhy = '';
            streetTexture = new CanvasTexture(street.canvas);
            streetTexture.colorSpace = SRGBColorSpace;
            streetTexture.generateMipmaps = false;
            streetMaterial.map = streetTexture;
            streetMaterial.needsUpdate = true;
        } catch (/** @type {any} */ err) {
            lcardsLog.warn(`[Astrometrics] map: the street map did not start: ${err?.message ?? err}`);
            streetWas = 'failed'; namesDue = true;
            // (without the integration the tiles have the words for it)
            streetWhy = adapter?.available?.() ? 'The street map did not start' : '';
            streetTries++;
            streetRetryAt = Date.now() + retryDelay(streetTries);
            ctx.requestFrame();
        }
    };

    let styleChecked = 0;
    /** Point the street map at a rectangle of the plane @param {import('./map-geometry.js').PlaneRect} rect */
    const streetShow = (rect) => {
        const side = Math.max(rect.x1 - rect.x0, rect.z1 - rect.z0);
        const mx = (rect.x0 + rect.x1) / 2, mz = (rect.z0 + rect.z1) / 2;
        square = { x0: mx - side / 2, z0: mz - side / 2, side };
        // (the same arithmetic the chunk has: needed before it is loaded)
        const cy = Math.min(1, Math.max(0, frame.cy + mz / frame.k));
        streetWant = {
            lon: (frame.cx + mx / frame.k) * 360 - 180,
            lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * cy))) * 180) / Math.PI,
            zoom: Math.log2(STREET_CANVAS / (512 * Math.max(side / frame.k, 1e-12)))
        };
        if (!street) { startStreet(); return; }
        street.show(streetWant);
    };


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
    rings.userData.later = true;
    node.add(rings);
    // what the tiles and the rings are drawn with: an alert mode or a theme fades these, and the map stays
    out.materials = [...Object.values(lineMaterials), fillMaterial, ringMaterial].filter((m) => !!m);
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
        if (creditWas === null && !gone) { creditWas = credited(); ctx.layersChanged?.(); }
        if (gone || !known || hidden()) return;
        drawRings();
        if (streets) {
            // a street map that does not show yet (a level not reached) starts nothing
            if (!street && !((ctx.objectAlpha?.(String(cfg.id ?? '')) ?? 1) > 0)) return;
            // one that did not start is tried again, later each time
            if (!street && streetWas === 'failed' && Date.now() >= streetRetryAt) { streetAsked = false; startStreet(); }
            else if (street && streetWas === 'failed' && Date.now() >= streetRetryAt) { streetRetryAt = Date.now() + retryDelay(++streetTries); namesDue = true; street.retry(); }
            // an alert mode or a theme: the same map in the new colours (looked at about once a second)
            if (street && streetChunk && ++styleChecked % 60 === 0) { const now = streetStyleNow(); street.setStyle(now.style(), now.key); }
        }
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
                // (an areas object built before this map reads the new view in the next frame)
                ctx.requestFrame?.();
                const all = viewRect([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => meet(camera, x, y)), centre, w);
                const rect = rectMeet(all, edge ?? world);
                if (rect) {
                    // on a plane, a camera far enough to see all of it draws what the span asks for, no less
                    const z = zoomForView(frame, edge ? Math.min(w, width) : w, wantZ);
                    nameRect = rect;
                    // (past the rectangle by a fifth of the view: the view moves a tenth before this runs again.
                    // The pictures too: a flight that ended just short of that left a picture's edge in a corner)
                    const past = rectMeet({ x0: rect.x0 - w * 0.2, z0: rect.z0 - w * 0.2, x1: rect.x1 + w * 0.2, z1: rect.z1 + w * 0.2 }, world) ?? rect;
                    if (layered && !edge) coverPictures(past);
                    if (land && !edge) coverLand(past);
                    if (streets) streetShow(rect);
                    else show(tilesForRect(frame, rect, z, { limit: MAX_SHOWN, centre: edge ? undefined : centre }), z);
                }
            }
        }
        if (!streets && failed.size) retryDue();
        // the map's credit shows with the map, and goes when nothing of it is drawn
        if (credited() !== creditWas) { creditWas = credited(); ctx.layersChanged?.(); }
        if (land && land.visible !== credited()) { land.visible = credited(); ctx.requestFrame?.(); }
        if (namesDue) publishNames();
    };

    /** Whether anything of OpenStreetMap's is on show: a tile's lines, or the street map's picture */
    const credited = () => { if (streets) return streetMesh.visible; for (const entry of shown.values()) if (entry.group.visible) return true; return false; };
    // (not yet told: a map built again in place of one that showed tells the card once, whatever it draws)
    /** @type {boolean | null} */ let creditWas = null;
    /** The map's source tag: OpenStreetMap's credit, with its link in the credits panel */
    out.sourceTags = () => (credited() ? [MAP_TAG] : []);
    /** What a scene that stands still is woken for: the next try of a tile, or of a street map, that failed */
    out.nextChange = () => {
        let at = Infinity;
        for (const [key, f] of failed) if (want.has(key) && !retrying.has(key)) at = Math.min(at, f.at);
        if (streets && streetWas === 'failed') at = Math.min(at, streetRetryAt);
        return at < Infinity ? { at } : null;
    };

    // a point given as latitude and longitude stands on the map (`latlon` with `object`); off a map's edge it is not shown
    out.latlonLocal = (pLat, pLon, alt) => {
        if (!known) return null;
        const [x, zz] = lonLatOnPlane(frame, pLon, pLat);
        return Math.abs(x) <= clipW && Math.abs(zz) <= clipD ? new Vector3(x, alt, zz) : null;
    };

    // An areas object standing on the map: its outlines and insides on the plane, cut to the map's edge
    // (polygons: lists of rings of [lon, lat]; the first ring of each is the outline, the rest holes)
    /** @type {any} */ (out).shapeOnPlane = (/** @type {number[][][][]} */ polygons) => {
        /** @type {number[]} */ const lines = [];
        /** @type {number[]} */ const fill = [];
        if (!known) return { lines, fill };
        const flat = (/** @type {number[][]} */ ring) => { const o = new Array(ring.length * 2); for (let i = 0; i < ring.length; i++) { const [x, zz] = lonLatOnPlane(frame, ring[i][0], ring[i][1]); o[i * 2] = x; o[i * 2 + 1] = zz; } return o; };
        for (const polygon of polygons) {
            const rings = polygon.map(flat);
            for (const ring of rings) {
                const pieces = [];
                for (let i = 0; i + 3 < ring.length; i += 2) pieces.push(ring[i], ring[i + 1], ring[i + 2], ring[i + 3]);
                for (const n of clipPieces(pieces, clipW, clipD)) lines.push(n);
            }
            const outer = clipRing(rings[0] ?? [], clipW, clipD);
            if (outer.length < 6) continue;
            const holes = rings.slice(1).map((h) => clipRing(h, clipW, clipD)).filter((h) => h.length >= 6);
            const contour = toVectors(outer), holeVectors = holes.map(toVectors);
            const all = [contour, ...holeVectors].flat();
            for (const face of ShapeUtils.triangulateShape(contour, holeVectors)) for (const i of face) fill.push(all[i].x, all[i].y);
        }
        return { lines, fill };
    };
    /** The place under a point of the map's plane (a tap on an areas object), or null off its edge */
    /** @type {any} */ (out).lonLatAt = (/** @type {number} */ x, /** @type {number} */ zz) => (known && Math.abs(x) <= clipW && Math.abs(zz) <= clipD ? planeToLonLat(frame, x, zz) : null);

    /**
     * Where the camera's target may go on an endless map, in scene units: the world, less half of
     * what the view shows across, so a pan stops with the world's edge at the screen's edge and no
     * second world begins. Null for a map with an edge (the scene's own limit holds).
     * @returns {{ x: [number, number], z: [number, number] } | null}
     */
    /** @type {any} */ (out).targetBox = () => {
        if (!endless || !known) return null;
        node.updateWorldMatrix(true, false);
        const e = node.matrixWorld.elements;
        const half = Math.min((seen?.w ?? 0) / 2, frame.k * 0.45);
        const z0 = world.z0 + half, z1 = world.z1 - half;
        return { x: [e[12] + world.x0 + half, e[12] + world.x1 - half], z: z0 < z1 ? [e[14] + z0, e[14] + z1] : [e[14] + (world.z0 + world.z1) / 2, e[14] + (world.z0 + world.z1) / 2] };
    };

    /**
     * The part of the world the view shows of this map, in degrees; `e` is east of `w`, so past 180 where it
     * crosses the date line. An areas object lists what is in it (`list: in_view`). null while that is not known.
     * @returns {{ w: number, s: number, e: number, n: number } | null}
     */
    /** @type {any} */ (out).viewBounds = () => {
        if (!known || !seen) return null;
        const [w, n] = planeToLonLat(frame, nameRect.x0, nameRect.z0), [, s] = planeToLonLat(frame, nameRect.x1, nameRect.z1);
        return { w, s, n, e: w + Math.min(360, ((nameRect.x1 - nameRect.x0) / frame.k) * 360) };
    };

    /** What the map holds now (tests and the debug API) */
    /** @type {any} */ (out).mapInfo = () => {
        let drawn = 0, missing = 0, pieces = 0, triangles = 0;
        for (const key of want.keys()) { if (shown.has(key)) drawn++; else if (failed.has(key)) missing++; }
        for (const entry of shown.values()) if (entry.group.visible) { pieces += entry.pieces; triangles += entry.triangles; }
        return { street: streets ? { state: streetWas || 'idle', shown: streetMesh.visible, want: streetWant } : null, rings: rings.children.length, known: !!known, credited: credited(), retries: [...failed.values()].reduce((n, f) => Math.max(n, f.tries), streetTries), pictures: layered ? pictureRect : null, land: land ? { shown: land.visible, rect: landRect } : null, world: endless ? world : null, tiles: want.size, drawn, missing, pieces, triangles, names: namesCount, zoom: wantZ, level, held: shown.size, keys: [...want.keys()], span: spanKm, centre: [lat, lon] };
    };
    out.dispose = () => { gone = true; landGeometry.dispose(); landMaterial?.dispose(); layered?.dispose(); pictures.dispose(); street?.release(); streetTexture?.dispose(); streetGeometry.dispose(); streetMaterial.dispose(); };
    return out;
}

/** A flat ring as three.js points (x, and z as y) @param {number[]} flat @returns {Vector2[]} */
function toVectors(flat) {
    const out = [];
    for (let i = 0; i < flat.length; i += 2) out.push(new Vector2(flat[i], flat[i + 1]));
    return out;
}
