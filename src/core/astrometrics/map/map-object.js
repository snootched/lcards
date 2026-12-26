/**
 * `type: map`: a flat map of a region, drawn by LCARdS from Home Assistant's vector map
 * tiles (the `map_tiles` integration): sea and lakes as a dark fill with a coastline,
 * borders, rivers and roads as thin lines, and place names as the card's own labels, all
 * in theme colours. `detail` says how much of what the tiles hold is drawn
 * (map-features.js).
 *
 * The map lies on the object's own plane: `latlon` is its centre, `span` its width on
 * the ground in kilometres, `size` its width and depth in scene units. Tiles arrive
 * after the build; each is added as it comes, and the names once all are in. A tile
 * that was decoded before is drawn at once, so a rebuild (a colour change, another
 * detail) does not wait.
 *
 * @module core/astrometrics/map/map-object
 */
import { BufferGeometry, Color, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry, ShapeUtils, Vector2, DoubleSide, SRGBColorSpace } from 'three';
import { built, num, pair } from '../objects/common.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { tilesForView, zoomForTileWidth, tileKey } from './tile-math.js';
import { mapDetail, tileFeatures, mapNames } from './map-features.js';
import { mapFrame, tileOnPlane, clipPieces, clipRing } from './map-geometry.js';
import { decodeTile } from './map-decode.js';

/** Decoded tiles, by name: the newest MAX_TILES are kept (a map of nine tiles and its neighbours) */
const MAX_TILES = 40;
/** @type {Map<string, any>} */
const decoded = new Map();
/** @type {Map<string, Promise<any>>} tiles being fetched */
const loading = new Map();

/** Forget every decoded tile (tests) */
export function clearMapTiles() {
    decoded.clear();
    loading.clear();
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
    if (decoded.has(key)) return Promise.resolve(decoded.get(key));
    let pending = loading.get(key);
    if (!pending) {
        pending = Promise.resolve(adapter?.vectorTile?.(tile)).then((bytes) => {
            loading.delete(key);
            if (!bytes) return null;
            const layers = decodeTile(bytes);
            decoded.set(key, layers);
            // the oldest go first (a Map keeps the order things were added in)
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
    const centre = Array.isArray(cfg.latlon) ? cfg.latlon : [0, 0];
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
    // about three tiles across the view: enough detail for the span, few enough to hold
    const z = zoomForTileWidth(spanKm / 3, lat);
    const tiles = tilesForView({ lon, lat, spanKm, aspect: width / Math.max(depth, 0.001), z, ring: 0, limit: 25 });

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

    let gone = false;
    /** @type {{ name: string, kind: string, population: number, x: number, z: number }[]} */
    const places = [];
    const stats = { tiles: tiles.length, drawn: 0, pieces: 0, triangles: 0, names: 0, zoom: z, missing: 0 };

    /** One tile's lines and fills, cut to the plane */
    const addTile = (/** @type {any} */ tile, /** @type {any} */ layers) => {
        const drawn = tileFeatures(layers, detail);
        const at = tileOnPlane(frame, tile);
        const onPlane = (/** @type {ArrayLike<number>} */ flat) => { const o = new Array(flat.length); for (let i = 0; i < flat.length; i += 2) { const [x, zz] = at(flat[i], flat[i + 1]); o[i] = x; o[i + 1] = zz; } return o; };
        for (const [key] of LINES) {
            const material = lineMaterials[key];
            const pieces = material ? clipPieces(onPlane(drawn.lines[key]), frame.halfW, frame.halfD) : [];
            if (!material || !pieces.length) continue;
            const positions = new Float32Array((pieces.length / 2) * 3);
            for (let i = 0, p = 0; i < pieces.length; i += 2, p += 3) { positions[p] = pieces[i]; positions[p + 1] = 0; positions[p + 2] = pieces[i + 1]; }
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
            const lines = new LineSegments(geometry, material);
            lines.renderOrder = 2;
            node.add(lines);
            stats.pieces += pieces.length / 4;
        }
        if (fillMaterial) {
            const positions = [];
            for (const body of drawn.water) {
                const outer = clipRing(onPlane(body.outer), frame.halfW, frame.halfD);
                if (!outer.length) continue;
                const holes = body.holes.map((h) => clipRing(onPlane(h), frame.halfW, frame.halfD)).filter((h) => h.length);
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
                node.add(mesh);
                stats.triangles += positions.length / 9;
            }
        }
        for (const p of drawn.places) {
            const [x, zz] = at(p.x, p.y);
            if (Math.abs(x) <= frame.halfW && Math.abs(zz) <= frame.halfD) places.push({ name: p.name, kind: p.kind, population: p.population, x, z: zz });
        }
        stats.drawn++;
    };

    /** The place names as points of this object: the card's label layer draws and spaces them */
    const namePoints = () => {
        if (parts.names.show === false || !detail.names) return [];
        const id = String(cfg.id ?? 'map');
        const shown = mapNames(places, detail.names);
        stats.names = shown.length;
        return shown.map((p, i) => ({
            id: `${id}.name.${i}`, object: cfg.id, xyz: [p.x, 0, p.z], label: p.name.toUpperCase(),
            style: parts.names.style ?? (p.population >= 1_000_000 ? 'minor' : 'tiny'), color: parts.names.color ?? COLORS.names,
            marker: 'dot', priority: 20 + Math.min(19, Math.round(Math.log10(Math.max(p.population, 1)) * 2)), tap_action: { action: 'none' }
        }));
    };

    const adapter = ctx.mapTiles ?? null;
    const waiting = [];
    for (const tile of tiles) {
        const key = tileKey(tile);
        if (decoded.has(key)) addTile(tile, decoded.get(key));
        else waiting.push(tile);
    }
    if (!waiting.length) out.points.push(...namePoints());
    else if (!adapter?.available?.()) {
        stats.missing = waiting.length;
        lcardsLog.debug('[Astrometrics] map: Home Assistant\'s map tiles integration is not there; the map stays empty');
    } else {
        // the tiles that are still to come: each is drawn as it arrives, the names when all are in
        Promise.all(waiting.map((tile) => loadTile(adapter, tile).then((layers) => {
            if (gone) return;
            if (layers) addTile(tile, layers); else stats.missing++;
            ctx.requestFrame();
        }))).then(() => {
            if (gone) return;
            ctx.objectPoints?.(String(cfg.id ?? 'map'), namePoints());
            ctx.requestFrame();
        });
    }

    /** What the map holds now (tests and the debug API) */
    /** @type {any} */ (out).mapInfo = () => ({ ...stats, span: spanKm, centre: [lat, lon] });
    out.dispose = () => { gone = true; };
    return out;
}

/** A flat ring as three.js points (x, and z as y) @param {number[]} flat @returns {Vector2[]} */
function toVectors(flat) {
    const out = [];
    for (let i = 0; i < flat.length; i += 2) out.push(new Vector2(flat[i], flat[i + 1]));
    return out;
}
