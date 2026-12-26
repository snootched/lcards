/**
 * @fileoverview The street map's style document: what MapLibre draws from Home
 * Assistant's vector map tiles (the Shortbread layers), in the colours it is given.
 * Black ground, water a dark fill with a shore line, roads and borders as lines that
 * widen as the view closes in, buildings a faint fill, street names in the card's own font.
 *
 * The style names no glyph address, so MapLibre draws every letter with a font of the
 * page (`font`, a CSS family): the map's names are in the LCARS font, and no font file
 * is fetched from anywhere.
 *
 * Pure (no MapLibre, no DOM): tests/core/astro-street-style.test.js.
 *
 * @module core/astrometrics/map/street/street-style
 */

/** The source's name in the style, and the zooms the tiles have */
export const STREET_SOURCE = 'tiles';
export const STREET_MAX_ZOOM = 14;

/**
 * @typedef {Object} StreetColors
 * @property {string} ground @property {string} water @property {string} shore @property {string} rivers
 * @property {string} borders @property {string} states @property {string} roads @property {string} names
 */

/** A line's width by zoom: [zoom, px] pairs @param {...number} stops */
const widthAt = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
/** A road kind filter @param {string[]} kinds */
const kindIn = (kinds) => ['in', ['get', 'kind'], ['literal', kinds]];

/** The road classes, widest first: the kinds of each, the zoom it appears at, how strong it is and how wide */
export const ROAD_CLASSES = /** @type {const} */ ([
    { id: 'motorway', kinds: ['motorway'], minzoom: 4, opacity: 0.95, width: [5, 0.8, 10, 2, 14, 5, 18, 22] },
    { id: 'trunk', kinds: ['trunk', 'primary'], minzoom: 6, opacity: 0.8, width: [6, 0.5, 10, 1.4, 14, 4, 18, 18] },
    { id: 'secondary', kinds: ['secondary', 'tertiary'], minzoom: 9, opacity: 0.6, width: [9, 0.4, 12, 1, 14, 2.6, 18, 14] },
    { id: 'minor', kinds: ['residential', 'unclassified', 'living_street', 'pedestrian', 'busway'], minzoom: 12, opacity: 0.45, width: [12, 0.4, 14, 1.2, 18, 10] },
    { id: 'service', kinds: ['service', 'track', 'footway', 'path', 'cycleway', 'steps'], minzoom: 14, opacity: 0.3, width: [14, 0.4, 18, 4] }
]);

/**
 * The kinds of place that are named, with the zoom each appears at, the most important
 * first. Place names are not in the style: the card draws them as its own labels, so
 * they stay level and readable while the map turns and tilts under them (street names
 * are part of the map and turn with their streets).
 */
export const PLACE_KINDS = /** @type {const} */ ([
    { kinds: ['capital', 'state_capital', 'city'], minzoom: 3 },
    { kinds: ['town'], minzoom: 7 },
    { kinds: ['village', 'hamlet'], minzoom: 10 },
    { kinds: ['suburb'], minzoom: 11 },
    { kinds: ['quarter'], minzoom: 13 },
    { kinds: ['neighbourhood'], minzoom: 14.5 }
]);

/**
 * The places a street map names at a zoom: the kinds that show there, the most important
 * kind first and the largest place first within a kind, one label a name. What shows is
 * decided by kind and zoom, not by a small count, so a name does not come and go as the
 * map is moved: `count` is only a ceiling for a view with very many.
 * @template {{ name: string, kind: string, population: number }} P
 * @param {P[]} places
 * @param {number} zoom
 * @param {number} [count]
 * @returns {(P & { rank: number })[]} `rank`: 0 for a city, rising for smaller kinds
 */
export function streetPlaces(places, zoom, count = 80) {
    const rankOf = (/** @type {string} */ kind) => PLACE_KINDS.findIndex((k) => zoom >= k.minzoom && /** @type {readonly string[]} */ (k.kinds).includes(kind));
    const seen = new Set();
    return places
        .map((p) => ({ ...p, rank: rankOf(p.kind) }))
        .filter((p) => p.rank >= 0 && p.name)
        .sort((a, b) => a.rank - b.rank || b.population - a.population || a.name.localeCompare(b.name))
        .filter((p) => !seen.has(p.name) && seen.add(p.name))
        .slice(0, Math.max(0, count));
}

/**
 * @param {Object} o
 * @param {string} o.tiles - the tile address, absolute, with {z}, {x} and {y}
 * @param {StreetColors} o.colors - CSS colours
 * @param {string | string[]} [o.font] - the CSS font families the names are drawn in, the first the page has wins
 * @param {{ water?: boolean, rivers?: boolean, borders?: boolean, states?: boolean, roads?: boolean, names?: boolean }} [o.show] - a part set false is left out
 * @param {string} [o.attribution]
 * @returns {Record<string, any>} a MapLibre style
 */
export function streetStyle({ tiles, colors, font = 'sans-serif', show = {}, attribution = '' }) {
    const on = (/** @type {keyof NonNullable<typeof show>} */ part) => show[part] !== false;
    const layer = (/** @type {string} */ id, /** @type {string} */ type, /** @type {string} */ sourceLayer, /** @type {Record<string, any>} */ rest) => ({ id, type, source: STREET_SOURCE, 'source-layer': sourceLayer, ...rest });
    /** @type {Record<string, any>[]} */
    const layers = [{ id: 'ground', type: 'background', paint: { 'background-color': colors.ground } }];
    if (on('water')) {
        layers.push(
            layer('sea', 'fill', 'ocean', { paint: { 'fill-color': colors.water, 'fill-outline-color': colors.shore } }),
            layer('lakes', 'fill', 'water_polygons', { paint: { 'fill-color': colors.water, 'fill-outline-color': colors.shore } })
        );
    }
    if (on('rivers')) {
        layers.push(layer('rivers', 'line', 'water_lines', {
            filter: kindIn(['river', 'canal']),
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': colors.rivers, 'line-opacity': 0.6, 'line-width': widthAt(6, 0.5, 12, 1.5, 16, 5) }
        }), layer('streams', 'line', 'water_lines', {
            minzoom: 13, filter: kindIn(['stream', 'ditch', 'drain']),
            paint: { 'line-color': colors.rivers, 'line-opacity': 0.4, 'line-width': widthAt(13, 0.4, 18, 2.5) }
        }));
    }
    if (on('roads')) {
        layers.push(layer('buildings', 'fill', 'buildings', { minzoom: 14, paint: { 'fill-color': colors.roads, 'fill-opacity': 0.1, 'fill-outline-color': colors.roads } }));
        // the smallest roads first, so a motorway is drawn over the street it crosses
        for (const road of [...ROAD_CLASSES].reverse()) {
            layers.push(layer(`road-${road.id}`, 'line', 'streets', {
                minzoom: road.minzoom,
                filter: ['all', kindIn([...road.kinds]), ['!=', ['get', 'rail'], true]],
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: { 'line-color': colors.roads, 'line-opacity': road.opacity, 'line-width': widthAt(...road.width) }
            }));
        }
        layers.push(layer('rail', 'line', 'streets', {
            minzoom: 9, filter: kindIn(['rail', 'light_rail', 'subway', 'tram', 'narrow_gauge']),
            paint: { 'line-color': colors.states, 'line-opacity': 0.5, 'line-width': widthAt(9, 0.4, 14, 1.2, 18, 3), 'line-dasharray': [4, 3] }
        }));
    }
    const land = ['!=', ['get', 'maritime'], true];
    if (on('states')) {
        layers.push(layer('states', 'line', 'boundaries', {
            minzoom: 4, filter: ['all', ['==', ['get', 'admin_level'], 4], land],
            paint: { 'line-color': colors.states, 'line-opacity': 0.6, 'line-width': widthAt(4, 0.6, 12, 1.6), 'line-dasharray': [5, 3] }
        }));
    }
    if (on('borders')) {
        layers.push(layer('borders', 'line', 'boundaries', {
            filter: ['all', ['==', ['get', 'admin_level'], 2], land],
            paint: { 'line-color': colors.borders, 'line-width': widthAt(2, 0.8, 12, 2.4) }
        }));
    }
    if (on('names')) {
        const text = { 'text-color': colors.names, 'text-halo-color': colors.ground, 'text-halo-width': 1.5 };
        const lettering = { 'text-font': Array.isArray(font) ? font : [font], 'text-transform': 'uppercase', 'text-letter-spacing': 0.06 };
        const name = ['coalesce', ['get', 'name_en'], ['get', 'name']];
        if (on('roads')) {
            layers.push(layer('street-names', 'symbol', 'street_labels', {
                minzoom: 13,
                layout: { ...lettering, 'symbol-placement': 'line', 'text-field': name, 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10, 18, 15] },
                paint: { ...text, 'text-opacity': 0.75 }
            }));
        }
    }
    return {
        version: 8,
        // no glyphs: every letter is drawn with a font of the page
        sources: { [STREET_SOURCE]: { type: 'vector', tiles: [tiles], minzoom: 0, maxzoom: STREET_MAX_ZOOM, attribution } },
        layers
    };
}

/**
 * The centre and zoom that put a square of the Mercator map on a square canvas.
 * @param {number} cx @param {number} cy - the square's middle, world coordinates (0 to 1)
 * @param {number} side - its width, world units
 * @param {number} pixels - the canvas's width, CSS pixels
 * @returns {{ lon: number, lat: number, zoom: number }}
 */
export function streetView(cx, cy, side, pixels) {
    const lon = cx * 360 - 180;
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * Math.min(1, Math.max(0, cy))))) * 180) / Math.PI;
    // MapLibre's world is 512 pixels wide at zoom 0
    return { lon, lat, zoom: Math.log2(pixels / (512 * Math.max(side, 1e-12))) };
}
