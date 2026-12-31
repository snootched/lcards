/**
 * @fileoverview The Layers sub-tab of the Weather page, worked out from the
 * integration's answers: which tiles show (search, filter), in which group (on first),
 * a tile's status word, and the labelled facts of the layer picked. Pure, so it is
 * tested without a browser (tests/editor/weather-layer-gallery.test.js).
 *
 * @module panels/components/weather-layer-gallery
 */
import { sizeText } from './weather-use-view.js';

/**
 * The catalogue layers with a committed sample picture (src/assets/images/weather-layers/<id>.webp,
 * drawn by scripts/weather-layer-pictures.mjs): what a tile shows while the cache holds no
 * picture of the layer. tests/editor/weather-layer-pictures.test.js holds it to the catalogue.
 */
export const SAMPLE_PICTURES = Object.freeze([
    'clouds', 'precipitation', 'radar_north_america', 'air_temperature', 'sea_temperature', 'true_colour', 'pressure', 'wind', 'air_quality',
    'radar_snow_north_america', 'lightning_canada', 'cloud_forecast', 'precipitation_forecast', 'wave_height', 'fires', 'sea_ice', 'snow',
    'water_vapour', 'smoke', 'dust'
]);

/** The filter chips of the gallery, in order */
export const LAYER_FILTERS = /** @type {const} */ ([['all', 'All'], ['used', 'In use'], ['idle', 'Not in use'], ['field', 'Fields'], ['overlay', 'Overlays'], ['forecast', 'Forecast'], ['own', 'Your own']]);

/** `PT3H` as words: `3 hours` @param {string | undefined | null} iso @returns {string} */
export function durationText(iso) {
    const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(iso ?? '');
    if (!m) return iso ?? '-';
    const parts = [[m[1], 'day'], [m[2], 'hour'], [m[3], 'minute']].filter(([n]) => n).map(([n, word]) => `${n} ${word}${n === '1' ? '' : 's'}`);
    return parts.join(' ') || '-';
}

/** The feed a layer uses now: its source's entry in the layer's own list @param {any} layer @returns {any} */
export function feedOf(layer) {
    const sources = layer?.sources ?? [];
    return sources.find((/** @type {any} */ f) => f.source === layer.source) ?? sources[0] ?? {};
}

/**
 * @typedef {Object} LayerTile
 * @property {string} id @property {any} layer
 * @property {string} name @property {string} provider - its source's name
 * @property {'field' | 'overlay'} kind @property {boolean} forecast @property {boolean} own - a layer of the user's
 * @property {boolean} on
 * @property {{ word: string, tone: 'ok' | 'idle' | 'warn', hint: string } | null} status - null for a layer that is off and has nothing to say; hint: the word in a sentence
 */

/**
 * A tile's status word. A layer that is off says nothing, unless it cannot be switched on as it is.
 * @param {any} layer - the catalogue's entry @param {any} [status] - `status.layers[id]`
 * @returns {{ word: string, tone: 'ok' | 'idle' | 'warn', hint: string } | null} hint: the word in a sentence (a tooltip, and under the layer's name in its detail)
 */
export function layerStatus(layer, status = {}) {
    if (layer.paused) return { word: 'Paused', tone: 'warn', hint: 'Its source failed for a day, so it is no longer asked.' };
    if (!layer.available) return { word: 'Needs a key', tone: 'warn', hint: 'Its source needs a key of your own before it can be fetched.' };
    if (!layer.enabled) return null;
    if (status.error) return { word: 'Fetch failed', tone: 'warn', hint: 'The last fetch failed. It is tried again by itself.' };
    if (status.in_use) return { word: 'In use', tone: 'ok', hint: 'A display shows this layer, so it is fetched on schedule.' };
    // (on, and nothing to fetch for: an enabled layer costs its provider nothing until a card shows it)
    return { word: 'Not in use', tone: 'idle', hint: 'The layer is on, but no display shows it, so nothing is fetched. It is fetched once a card shows it, or now with Refresh.' };
}

/**
 * The gallery's tiles: every layer that passes the search and the filter, the ones that are
 * on first, each group in the catalogue's order.
 * @param {any} catalogue - `lcards/weather/catalogue` @param {any} status - `lcards/weather/status`
 * @param {{ search?: string, filter?: string }} [choice]
 * @returns {{ on: LayerTile[], off: LayerTile[], counts: Record<string, number>, total: number, enabled: number }}
 *   counts: how many layers each filter holds (before the search); enabled: how many layers are on in all
 */
export function layerTiles(catalogue, status, choice = {}) {
    const words = String(choice.search ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const filter = choice.filter ?? 'all';
    /** @type {LayerTile[]} */
    const all = Object.entries(catalogue?.layers ?? {}).map(([id, layer]) => {
        const l = /** @type {any} */ (layer);
        return {
            id, layer: l, name: String(l.name ?? id), provider: String(catalogue?.sources?.[l.source]?.name ?? l.source ?? ''),
            kind: l.kind === 'field' ? 'field' : 'overlay', forecast: feedOf(l).time?.mode === 'forecast', own: !!l.user,
            on: !!l.enabled, status: layerStatus(l, status?.layers?.[id])
        };
    });
    // (in use: a display shows it; not in use: it is on and none does)
    const inFilter = (/** @type {LayerTile} */ t, /** @type {string} */ f) => f === 'all'
        || (f === 'used' ? t.on && t.status?.word === 'In use' : f === 'idle' ? t.on && t.status?.word === 'Not in use'
            : f === 'forecast' ? t.forecast : f === 'own' ? t.own : t.kind === f);
    const counts = Object.fromEntries(LAYER_FILTERS.map(([f]) => [f, all.filter((t) => inFilter(t, f)).length]));
    const shown = all.filter((t) => inFilter(t, filter) && words.every((w) => searchText(t, catalogue).includes(w)));
    return { on: shown.filter((t) => t.on), off: shown.filter((t) => !t.on), counts, total: all.length, enabled: all.filter((t) => t.on).length };
}

/** What people call a layer that its name does not say, by a word of its id */
const ALSO = { precipitation: 'rain snow', radar: 'rain snow precipitation', air: 'heat cold', wind: 'gust breeze', snow: 'winter', lightning: 'thunder storm' };

/**
 * What the search looks through: the layer's name and id, every source's id and names (a console names them by the
 * short one), and what people call it.
 * @param {LayerTile} tile @param {any} catalogue
 */
function searchText(tile, catalogue) {
    const l = tile.layer, sources = [...new Set([l.source, ...(l.sources ?? []).map((/** @type {any} */ s) => s.source)].filter(Boolean))];
    const names = sources.flatMap((id) => { const s = catalogue?.sources?.[id] ?? {}; return [id, s.name, s.credit_short]; });
    const also = Object.entries(ALSO).filter(([word]) => tile.id.split('_').includes(word)).map(([, more]) => more);
    return [tile.name, tile.id, tile.provider, ...names, ...also].filter(Boolean).join(' ').toLowerCase();
}

/**
 * What a layer covers, in words: the globe, or its box by its edges (`coverage` is `global` or
 * [west, south, east, north] in degrees).
 * @param {any} layer @returns {string}
 */
export function coverText(layer) {
    const box = feedOf(layer).coverage;
    if (!Array.isArray(box) || box.length !== 4) return 'The globe';
    const side = (/** @type {number} */ n, /** @type {string} */ plus, /** @type {string} */ minus) => `${Math.abs(Math.round(n))}°${n < 0 ? minus : plus}`;
    return `${side(box[1], 'N', 'S')} to ${side(box[3], 'N', 'S')}, ${side(box[0], 'E', 'W')} to ${side(box[2], 'E', 'W')}`;
}

/**
 * The line under a layer's name in the detail pane: what it is, whose it is, how often it changes.
 * @param {LayerTile} tile @returns {string}
 */
export function layerLine(tile) {
    const feed = feedOf(tile.layer);
    const step = durationText(feed.time?.step);
    return [tile.forecast ? `${tile.kind === 'field' ? 'Field' : 'Overlay'}, forecast` : tile.kind === 'field' ? 'Field' : 'Overlay', tile.provider, step === '-' ? '' : `every ${step}`].filter(Boolean).join(' · ');
}

/**
 * The labelled facts of the picked layer, for the detail pane.
 * @param {LayerTile} tile @param {any} status - `status.layers[id]` @param {any} stats - `lcards/weather/stats` (administrators), or null
 * @param {(iso: string | null | undefined) => string} when - a time as the page shows it
 * @returns {{ label: string, value: string }[]}
 */
export function layerFacts(tile, status = {}, stats = null, when = (iso) => String(iso ?? '-')) {
    // (whose pictures they are, said whether the layer has one source or a choice of them)
    const facts = [{ label: 'Source', value: tile.provider }, { label: 'Covers', value: coverText(tile.layer) }];
    if (!tile.on) return facts;
    facts.splice(1, 0,
        { label: 'Last fetched', value: when(status.last_fetch) },
        { label: 'Next fetch', value: status.in_use ? when(status.next_fetch) : 'When a display shows it' }
    );
    const key = `${tile.id}|${tile.layer.source}`;
    const held = (stats?.cache ?? []).find((/** @type {any} */ c) => `${c.layer}|${c.source}` === key);
    const frames = held?.frames ?? status.frames ?? 0, bytes = held?.bytes ?? status.bytes ?? 0;
    facts.push({ label: 'Pictures kept', value: `${frames.toLocaleString('en')}${held?.needs_frames ? ` of ${held.needs_frames.toLocaleString('en')}` : ''}` });
    facts.push({ label: 'Cache', value: `${sizeText(bytes)}${held?.needs_bytes ? ` of about ${sizeText(held.needs_bytes)}` : ''}` });
    if (stats) {
        const fields = stats.feed_fields ?? ['requests', 'bytes', 'stored', 'unchanged', 'failed'];
        const day = stats.feeds?.[key]?.last_day ?? [];
        const requests = day[fields.indexOf('requests')] ?? 0, failed = day[fields.indexOf('failed')] ?? 0;
        facts.push({ label: 'Requests, 24 hours', value: `${requests.toLocaleString('en')}${failed ? ` (${failed.toLocaleString('en')} failed)` : ''}` });
    }
    return facts;
}

/** The most points an area picture draws: a picture of a feed is a sketch, never the map */
const AREA_PICTURE_POINTS = 6000;

/**
 * A feed's picture: its areas over the ground it covers, as SVG paths in degrees.
 * The box is the feed's coverage (a feed without one: the areas' own bounds, then the world),
 * widened or heightened to the picture's shape so nothing is stretched.
 * @param {{ severity?: number, shape?: number[][][][] }[]} areas - each shape a list of polygons, each a list of rings of `[lon, lat]`
 * @param {any} coverage - `[west, south, east, north]`, or anything else for none
 * @param {number} [aspect] - the picture's width over its height
 * @returns {{ box: number[], viewBox: string, size: string, position: string, paths: string[] }} `paths` one per severity (0 to 3); `size` and `position` place a whole-world ground picture behind them
 */
export function areaPicture(areas, coverage, aspect = 2) {
    const list = Array.isArray(areas) ? areas : [];
    let box = Array.isArray(coverage) && coverage.length === 4 && coverage.every((n) => Number.isFinite(n)) && coverage[2] > coverage[0] && coverage[3] > coverage[1] ? coverage.map(Number) : null;
    if (!box) {
        let w = 180, s = 90, e = -180, n = -90;
        for (const a of list) for (const polygon of a.shape ?? []) for (const [lon, lat] of polygon[0] ?? []) { if (lon < w) w = lon; if (lon > e) e = lon; if (lat < s) s = lat; if (lat > n) n = lat; }
        box = e > w && n > s ? [w - 2, s - 2, e + 2, n + 2] : [-180, -90, 180, 90];
    }
    // (the poles add nothing to a flat picture and squeeze the rest)
    let [west, south, east, north] = [Math.max(-180, box[0]), Math.max(-85, box[1]), Math.min(180, box[2]), Math.min(85, box[3])];
    let width = east - west, height = north - south;
    if (width / height < aspect) { const more = Math.min(360, height * aspect) - width; west -= more / 2; east += more / 2; }
    else { const more = Math.min(180, width / aspect) - height; south -= more / 2; north += more / 2; }
    // (pushed back inside the world, keeping the size)
    if (west < -180) { east += -180 - west; west = -180; }
    if (east > 180) { west -= east - 180; east = 180; }
    if (south < -90) { north += -90 - south; south = -90; }
    if (north > 90) { south -= north - 90; north = 90; }
    west = Math.max(-180, west); south = Math.max(-90, south);
    width = east - west; height = north - south;

    let points = 0;
    for (const a of list) for (const polygon of a.shape ?? []) points += polygon[0]?.length ?? 0;
    const every = Math.max(1, Math.ceil(points / AREA_PICTURE_POINTS));
    const round = (/** @type {number} */ v) => Math.round(v * 100) / 100;
    const paths = ['', '', '', ''];
    for (const a of list) {
        const step = Math.max(0, Math.min(3, Math.round(Number(a.severity ?? 0)) || 0));
        for (const polygon of a.shape ?? []) {
            // (the outer ring only: a hole is too small to see at this size)
            const ring = polygon[0] ?? [];
            const kept = ring.filter((_, i) => i % every === 0 || i === ring.length - 1);
            if (kept.length < 3) continue;
            paths[step] += `M${kept.map(([lon, lat]) => `${round(lon)} ${round(-lat)}`).join('L')}Z`;
        }
    }
    const share = (/** @type {number} */ from, /** @type {number} */ span, /** @type {number} */ whole) => (whole - span > 1e-6 ? round(from / (whole - span) * 100) : 0);
    return {
        box: [west, south, east, north].map(round),
        viewBox: `${round(west)} ${round(-north)} ${round(width)} ${round(height)}`,
        size: `${round(360 / width * 100)}% ${round(180 / height * 100)}%`,
        position: `${share(west + 180, width, 360)}% ${share(90 - north, height, 180)}%`,
        paths
    };
}

/**
 * What the cache holds of a layer, over every source it has had: switching it off deletes all
 * of it, and the status counts only the source in use.
 * @param {string} id @param {any} status - the layer's status (the source in use)
 * @param {any} stats - the usage figures (administrators), or null
 * @returns {{ frames: number, bytes: number }}
 */
export function cachedOfLayer(id, status, stats) {
    const held = (stats?.cache ?? []).filter((/** @type {any} */ c) => c.layer === id);
    const sum = (/** @type {'frames' | 'bytes'} */ key) => held.reduce((/** @type {number} */ n, /** @type {any} */ c) => n + (Number(c[key]) || 0), 0);
    return { frames: Math.max(sum('frames'), Number(status?.frames) || 0), bytes: Math.max(sum('bytes'), Number(status?.bytes) || 0) };
}
