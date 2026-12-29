/**
 * @fileoverview The street map's MapLibre instance. MapLibre draws on a canvas of its
 * own, off screen (it needs its own WebGL context); the map object shows that canvas as
 * a texture on its plane.
 *
 * One instance for the page: a second WebGL context is the costly part on a tablet, so
 * only one map object holds it at a time. It is kept for a minute after it is let go,
 * so an object built again (another place, another colour) takes it back without the
 * seconds a new one takes to start.
 *
 * MapLibre GL JS is third-party code (BSD-3-Clause), at the version Home Assistant's
 * frontend uses.
 *
 * @module core/astrometrics/map/street/street-map
 */
import { Map as MapLibreMap, setWorkerUrl, addProtocol } from 'maplibre-gl';
import { lcardsLog } from '../../../../utils/lcards-logging.js';
import { bundleBase } from '../../../../utils/bundle-url.js';
import { STREET_SOURCE, STREET_MAX_ZOOM } from './street-style.js';

/** The tiles' address in the style: MapLibre asks this module, which asks the map tiles adapter (its token, and the tiles kept in the browser) */
const PROTOCOL = 'lcards-tiles';
export const STREET_TILES = `${PROTOCOL}://{z}/{x}/{y}`;

/** The canvas's width and height, CSS pixels */
export const STREET_PIXELS = 1024;
/** How long an instance nobody holds is kept, ms */
const KEEP_MS = 60_000;

/**
 * @typedef {Object} StreetMap
 * @property {HTMLCanvasElement} canvas
 * @property {(style: Record<string, any>, key: string) => void} setStyle - `key`: what the style was made from; the same key changes nothing
 * @property {(view: { lon: number, lat: number, zoom: number }) => void} show
 * @property {() => { name: string, kind: string, population: number, lon: number, lat: number }[]} places - the named places in the tiles it holds
 * @property {() => boolean} ready - a first picture has been drawn
 * @property {() => boolean} missing - the tile in the middle of the view could not be had
 * @property {() => void} retry - ask again for the tiles that could not be had
 * @property {() => boolean} lost - its WebGL context is gone
 * @property {() => void} release
 */

/** @typedef {(tile: { z: number, x: number, y: number }) => Promise<ArrayBuffer | null>} TileOf */
/** @type {{ map: any, container: HTMLElement, owner: object | null, styleKey: string, drawn: boolean, lost: boolean, timer: any, onRender: (() => void) | null, onIdle: (() => void) | null, tile: TileOf | null, bad: Set<string> } | null} */
let shared = null;
let workerSet = false;

function remove() {
    if (!shared) return;
    clearTimeout(shared.timer);
    try { shared.map.remove(); } catch { /* already gone */ }
    shared.container.remove();
    shared = null;
}

/**
 * Take the page's street map, starting it when there is none.
 * @param {object} owner - who holds it (a map object)
 * @param {Object} o
 * @param {Record<string, any>} o.style @param {string} o.styleKey
 * @param {{ lon: number, lat: number, zoom: number }} o.view
 * @param {TileOf} o.tile - a vector tile's bytes, or null (map-tiles.js vectorTile)
 * @param {() => void} o.onRender - the canvas has a new picture
 * @param {() => void} [o.onIdle] - every tile of the view is drawn
 * @returns {StreetMap | null} null when another object holds it
 */
export function acquireStreetMap(owner, { style, styleKey, view, tile, onRender, onIdle }) {
    if (shared && shared.owner && shared.owner !== owner) return null;
    if (shared && shared.lost) remove();
    if (!shared) {
        if (!workerSet) {
            // the worker is a file of its own beside the chunks (scripts/copy-assets.js)
            setWorkerUrl(new URL(`${bundleBase()}chunks/maplibre-gl-worker.js`, location.href).href);
            addProtocol(PROTOCOL, async ({ url }) => {
                const key = url.slice(PROTOCOL.length + 3), from = shared;
                const [z, x, y] = key.split('/').map(Number);
                const data = await from?.tile?.({ z, x, y });
                if (!data) { from?.bad.add(key); throw new Error(`no tile ${key}`); }
                from?.bad.delete(key);
                return { data };
            });
            workerSet = true;
        }
        const container = document.createElement('div');
        // off screen, never seen or touched: the picture is shown by the scene
        container.style.cssText = `position:fixed;left:-20000px;top:0;width:${STREET_PIXELS}px;height:${STREET_PIXELS}px;pointer-events:none;contain:strict;`;
        container.setAttribute('aria-hidden', 'true');
        document.body.appendChild(container);
        const held = { map: /** @type {any} */ (null), container, owner: /** @type {object | null} */ (null), styleKey, drawn: false, lost: false, timer: /** @type {any} */ (undefined), onRender: /** @type {(() => void) | null} */ (null), onIdle: /** @type {(() => void) | null} */ (null), tile: /** @type {TileOf | null} */ (tile), bad: /** @type {Set<string>} */ (new Set()) };
        held.map = new MapLibreMap({
            container, style: /** @type {any} */ (style), center: [view.lon, view.lat], zoom: view.zoom,
            interactive: false, attributionControl: false, fadeDuration: 0,
            // read as a texture by another WebGL context, after MapLibre's own frame is over
            canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
            pixelRatio: Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1))
        });
        held.map.on('render', () => { held.drawn = true; held.onRender?.(); });
        // every tile of the view is in: the places can be read
        held.map.on('idle', () => held.onIdle?.());
        held.map.on('error', (/** @type {any} */ e) => lcardsLog.debug('[Astrometrics] street map:', e?.error?.message ?? e));
        held.map.on('webglcontextlost', () => { held.lost = true; lcardsLog.warn('[Astrometrics] the street map lost its WebGL context'); held.onRender?.(); });
        shared = held;
    }
    const held = shared;
    clearTimeout(held.timer);
    held.owner = owner;
    held.onRender = onRender;
    held.onIdle = onIdle ?? null;
    held.tile = tile;
    /** @type {StreetMap} */
    const api = {
        canvas: held.map.getCanvas(),
        setStyle(next, key) {
            if (key === held.styleKey) return;
            held.styleKey = key;
            held.map.setStyle(/** @type {any} */ (next), { diff: false });
        },
        show(v) { held.map.jumpTo({ center: [v.lon, v.lat], zoom: v.zoom }); },
        places() {
            /** @type {{ name: string, kind: string, population: number, lon: number, lat: number }[]} */
            const out = [];
            try {
                for (const f of held.map.querySourceFeatures(STREET_SOURCE, { sourceLayer: 'place_labels' })) {
                    const at = f.geometry?.type === 'Point' ? f.geometry.coordinates : null;
                    const name = f.properties?.name_en || f.properties?.name;
                    if (at && typeof name === 'string' && name) out.push({ name, kind: String(f.properties.kind ?? ''), population: Number(f.properties.population) || 0, lon: at[0], lat: at[1] });
                }
            } catch { /* the style is still loading */ }
            return out;
        },
        ready: () => held.drawn,
        missing() {
            if (!held.bad.size) return false;
            const { lng, lat } = held.map.getCenter();
            const z = Math.max(0, Math.min(STREET_MAX_ZOOM, Math.floor(held.map.getZoom()))), n = 2 ** z;
            const x = Math.floor((((lng + 180) / 360) % 1) * n), y = Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
            return held.bad.has(`${z}/${x}/${y}`);
        },
        // (by name: without names MapLibre waits for a failed tile instead of asking for it again)
        retry() { try { held.map.refreshTiles(STREET_SOURCE, [...held.bad].map((key) => { const [z, x, y] = key.split('/').map(Number); return { z, x, y }; })); } catch { /* the style is still loading */ } },
        lost: () => held.lost,
        release() {
            if (shared !== held || held.owner !== owner) return;
            held.owner = null;
            held.onRender = null;
            held.onIdle = null;
            held.timer = setTimeout(() => { if (shared === held && !held.owner) remove(); }, KEEP_MS);
        }
    };
    api.setStyle(style, styleKey);
    api.show(view);
    return api;
}

/** Whether a map object holds the street map now (another one then waits) */
export const streetMapHeld = () => !!shared?.owner;

/** Remove the page's street map now (tests) */
export function clearStreetMap() { remove(); }
