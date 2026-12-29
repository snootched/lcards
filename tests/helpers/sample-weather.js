/**
 * A stand-in for the weather layer service (src/core/services/WeatherLayerService.js)
 * with pictures drawn in the browser: for the browser tests, and for the docs site,
 * which has no integration and must never contact a weather provider.
 *
 * It answers as the integration's endpoint does: a frame at a time, or the nearest
 * earlier one within the layer's max_gap; "being fetched" for a time the source
 * offers and the cache lacks (the frame arrives a moment later); nothing outside
 * what the source offers.
 *
 * Browser-safe (no node imports). Controls for tests are on the returned object:
 * `calls` (every frame asked for), `paint` (the colour of a picture), `addFrame()`,
 * `setEnabled()`, `available`.
 */

const HOUR = 3600e3;
const iso = (ms) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace('.000Z', 'Z');
const floor = (ms, step) => Math.floor(ms / step) * step;
const duration = (text) => {
    const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(text ?? '');
    return m ? ((Number(m[1]) || 0) * 86400 + (Number(m[2]) || 0) * 3600 + (Number(m[3]) || 0) * 60) * 1000 : null;
};

const SOURCES = {
    sample_satellite: { name: 'Sample satellite', url: 'https://lcards.unimatrix01.ca', credit: 'Sample pictures drawn in the browser, standing in for a satellite source.', credit_short: 'Sample satellite', requires_key: false },
    sample_alerts: { name: 'Sample alerts', url: 'https://lcards.unimatrix01.ca', credit: 'Made-up alerts, standing in for a weather service.', credit_short: 'Sample alerts', requires_key: false },
    sample_model: { name: 'Sample forecast model', url: 'https://lcards.unimatrix01.ca', licence_url: 'https://lcards.unimatrix01.ca/credits', credit: 'Sample pictures drawn in the browser, standing in for a forecast model.', credit_short: 'Sample forecast model', requires_key: false },
};

/** The four proving layers of the real catalogue, in the same time shapes */
const LAYERS = {
    clouds: { name: 'Clouds', kind: 'overlay', default_opacity: 0.6, source: 'sample_satellite', colour: [255, 255, 255], time: { mode: 'latest', basis: 'fetched', from: 'fetched', step: 'PT3H' }, refresh: 10800 },
    precipitation: { name: 'Precipitation rate', kind: 'overlay', aliases: ['rain'], default_opacity: 1, source: 'sample_satellite', colour: [70, 150, 255], time: { mode: 'dated', basis: 'observed', step: 'PT30M', lag: 'PT1H', max_gap: 'PT1H' }, refresh: 1800 },
    radar_north_america: { name: 'Radar, North America', kind: 'overlay', default_opacity: 0.9, source: 'sample_model', colour: [90, 255, 130], extent: [-170.32, 16.93, -50, 67.19], time: { mode: 'dated', basis: 'observed', step: 'PT6M', lag: 'PT6M', max_gap: 'PT12M' }, refresh: 360 },
    air_temperature: { name: 'Air temperature', kind: 'field', unit: '°C', default_opacity: 0.7, source: 'sample_model', colour: [255, 120, 40], time: { mode: 'forecast', basis: 'valid', step: 'PT1H', max_gap: 'PT3H' }, refresh: 3600 },
    sea_temperature: { name: 'Sea temperature', kind: 'field', default_opacity: 0.6, source: 'sample_satellite', colour: [40, 200, 200], time: { mode: 'dated', basis: 'observed', step: 'P1D', max_gap: 'P1D' }, refresh: 21600, enabled: false },
};

/**
 * @param {{ now?: () => number, fetchDelay?: number, size?: number[] }} [opts] - `fetchDelay`: ms before a frame asked for on demand arrives
 */
/** An alert's words at the length real ones have: a warning runs to about 1,300 characters, a French one to 1,600 */
export const SQUALL_TEXT = `Snow squalls are expected. Visibility may be suddenly reduced to near zero.

What: snow squalls with total snowfall amounts of 20 to 40 cm. Peak snowfall rates of 3 to 6 cm per hour. Near zero visibility at times in heavy snow and local blowing snow.

When: beginning this evening and continuing through tomorrow afternoon.

Where: the highest amounts are expected inland from the lake, along a narrow band whose position will shift with the wind.

Additional information: snow squalls form when cold air crosses the open water of a lake. They are often only a few kilometres wide, so conditions can change from clear sky to heavy snow within minutes along the same road. Snowfall amounts will vary a great deal over short distances.

Roads and walkways will likely be difficult to navigate due to accumulating snow. Consider delaying non-essential travel. If you must travel, tell someone your route and when you expect to arrive, keep an emergency kit in the vehicle, and turn on your lights. If visibility is reduced while driving, slow down, watch for tail lights ahead and be prepared to stop.

This is a made-up alert for a sample feed. Its length and its paragraphs are those of a real one, so that a display built on it has room for the real thing. Continue to monitor alerts and forecasts issued by your official weather service.`;
export const SPECIAL_TEXT_FR = `Un changement de temps important est prévu. La visibilité sera soudainement réduite par endroits.

Quoi : une transition rapide de la pluie à la neige, suivie d'une baisse marquée de la température. Des accumulations de neige de 5 à 10 cm sont possibles, et des rafales atteignant 80 km/h pourraient causer de la poudrerie dans les secteurs exposés.

Quand : à partir de ce soir et jusqu'à demain en fin de journée.

Où : la vallée du fleuve, les Laurentides et les secteurs en altitude, où les quantités les plus importantes sont attendues.

Renseignements supplémentaires : le passage de la pluie à la neige se fera en moins d'une heure. L'eau présente sur les routes, les trottoirs et les stationnements gèlera rapidement et rendra les surfaces très glissantes. Les quantités varieront beaucoup sur de courtes distances selon l'altitude et la trajectoire exacte de la dépression, qui demeure incertaine au moment d'écrire ces lignes.

Les déplacements pourraient être difficiles. Envisagez de reporter les déplacements non essentiels jusqu'à ce que les conditions s'améliorent. Si vous devez prendre la route, prévoyez plus de temps qu'à l'habitude, gardez une bonne distance avec le véhicule qui vous précède et ayez une trousse d'urgence à bord. Des pannes de courant locales sont possibles; assurez-vous que vos appareils sont chargés.

Ceci est un avis inventé pour une source d'exemple. Sa longueur et ses paragraphes sont ceux d'un avis réel, afin qu'un affichage conçu à partir de cet exemple ait la place nécessaire. Continuez de surveiller les alertes et les prévisions émises par votre service météorologique officiel, et suivez les consignes des autorités locales.`;

/**
 * Made-up alert areas in the shape the integration serves (areas.py `public`): a warning
 * over southern Ontario, a watch over Lake Michigan's west shore, an orange warning north
 * of Lake Superior and a statement over Quebec, in force from an hour ago to six hours on.
 * @param {number} now - ms
 */
export function sampleAreas(now = Date.now()) {
    const from = new Date(now - HOUR * 1000).toISOString().replace(/\.\d+Z$/, 'Z'), until = new Date(now + 6 * HOUR * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
    const box = (w, s, e, n) => [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]];
    return [
        { id: 'ont.WDW', kind: 'warning', severity: 2, title: 'wind warning', short: 'wind warning', area: 'Northern Lake Superior', text: 'Strong winds that may cause damage are expected.', from, until, shape: box(-90, 48, -85, 50) },
        { id: 'tor.SSV', kind: 'warning', severity: 1, title: 'snow squall warning', short: 'snow squall warning', area: 'Southern Ontario', text: SQUALL_TEXT, from, until, shape: box(-82, 42.5, -78, 45) },
        { id: 'wis.BZW', kind: 'watch', severity: 1, title: 'blizzard watch', short: 'blizzard watch', area: 'West shore of Lake Michigan', text: 'Blizzard conditions are possible.', from, until, shape: box(-90, 42, -87.5, 45) },
        { id: 'que.SPS', kind: 'statement', severity: 0, title: 'special weather statement', short: 'special weather statement', area: 'Southern Quebec', text: SPECIAL_TEXT_FR, from, until, shape: box(-77, 45, -70, 48) },
    ];
}

export function sampleWeatherService({ now = () => Date.now(), fetchDelay = 600, size = [512, 256] } = {}) {
    const t0 = now();
    /** @type {Record<string, any[]>} */
    const areaSets = { alerts_canada: sampleAreas(t0) };
    /** @type {Map<string, Set<() => void>>} */
    const areaWatchers = new Map();
    /** @type {Record<string, any>} how each area feed's last fetch went, over what a good one says */
    const areaFeeds = {};
    /** @type {string[] | null} */
    let onFeeds = null;
    /** @type {Set<() => void>} */
    const feedListWatchers = new Set();
    const tellAreas = (/** @type {string} */ feed) => { for (const callback of [...areaWatchers.get(feed) ?? []]) callback(); };
    /** @type {Record<string, { time: string, run: string | null, basis: string }[]>} */
    const frames = {};
    /** @type {Record<string, { from: string | null, to: string | null, step: string }>} */
    const offered = {};
    const run = iso(floor(t0 - 3 * HOUR, 12 * HOUR));
    for (const [id, layer] of Object.entries(LAYERS)) {
        const step = duration(layer.time.step) ?? HOUR;
        const newest = floor(t0 - (duration(layer.time.lag) ?? 0), Math.min(step, HOUR));
        if (layer.time.mode === 'latest') {
            frames[id] = [newest - 3 * HOUR, newest].map((t) => ({ time: iso(t), run: null, basis: 'fetched' }));
            offered[id] = { from: null, to: null, step: layer.time.step };
        } else if (layer.time.mode === 'forecast') {
            const hour = floor(t0, HOUR);
            frames[id] = [3, 2, 1, 0].map((h) => ({ time: iso(hour - h * HOUR), run, basis: 'valid' }));
            offered[id] = { from: iso(hour - 24 * HOUR), to: iso(hour + 48 * HOUR), step: layer.time.step };
        } else {
            frames[id] = [5, 4, 3, 2, 1, 0].map((n) => ({ time: iso(newest - n * step), run: null, basis: 'observed' }));
            offered[id] = { from: iso(newest - 24 * step), to: iso(newest), step: layer.time.step };
        }
    }
    /** @type {Map<string, Set<() => void>>} */
    const watchers = new Map();
    /** Layers whose last fetch failed (setLayerFailing) */
    const failing = new Set();
    const clean = (id) => (typeof id === 'string' ? id.trim().toLowerCase().replace(/-/g, '_') : '');
    const resolve = (written) => {
        const id = clean(written);
        if (LAYERS[id]) return id;
        return Object.keys(LAYERS).find((lid) => LAYERS[lid].aliases?.includes(id)) ?? null;
    };
    const tell = (id) => { for (const callback of [...(watchers.get(id) ?? [])]) callback(); };
    const pending = new Set();

    const service = {
        available: true,
        /** Every frame asked for: `{ layer, time, width }` */
        calls: /** @type {{ layer: string, time: string | null, width: number | undefined }[]} */ ([]),
        fetchDelay,
        /**
         * The colour of a picture, `[r, g, b, a]` (0..255), or `{ north, south }` (a colour for each
         * half, to tell which way up a picture is drawn), or null for the drawn pattern.
         * @type {((layer: string, time: string, run?: string | null) => number[] | { north: number[], south: number[] } | null) | null}
         */
        paint: null,
        updateHass() {},
        get catalogueNow() {
            if (!service.available) return null;
            return { contract: 1, sources: SOURCES, layers: Object.fromEntries(Object.keys(LAYERS).map((id) => [id, service.layer(id)])) };
        },
        catalogue: async () => service.catalogueNow,
        resolve,
        layer(written) {
            const id = resolve(written);
            if (!id || !service.available) return null;
            const l = LAYERS[id];
            return { id, name: l.name, kind: l.kind, enabled: l.enabled !== false, available: true, source: l.source, credit: SOURCES[l.source], time: l.time, refresh: l.refresh, size: shape(l, size), extent: l.extent ?? null, default_opacity: l.default_opacity, legend: l.kind === 'field' && l.unit ? { image: 'sample' } : undefined, unit: l.unit };
        },
        frames(written) {
            const id = resolve(written);
            return id ? { contract: 1, layer: id, source: LAYERS[id].source, offered: offered[id], ...(failing.has(id) ? { failing: true } : {}), frames: frames[id].map((f) => ({ ...f, fetched: f.fetched ?? f.time, bytes: 1000, empty: false })) } : null;
        },
        /** A layer's last fetch failed (true), or went well again: its frame list says so, and its watchers hear */
        setLayerFailing(written, on) {
            const id = resolve(written) ?? clean(written);
            if (on) failing.add(id); else failing.delete(id);
            for (const callback of [...(watchers.get(id) ?? [])]) callback();
        },
        watch(written, callback) {
            const id = resolve(written) ?? clean(written);
            if (!watchers.has(id)) watchers.set(id, new Set());
            watchers.get(id).add(callback);
            queueMicrotask(() => { if (watchers.get(id)?.has(callback)) callback(); });
            return () => { watchers.get(id)?.delete(callback); if (!watchers.get(id)?.size) watchers.delete(id); };
        },
        listen: () => () => {},
        /** An area feed (alert areas): three made-up alerts round the Great Lakes for `alerts_canada`; `setAreas()` replaces them */
        watchAreas(feed, callback) {
            if (!areaWatchers.has(feed)) areaWatchers.set(feed, new Set());
            areaWatchers.get(feed).add(callback);
            queueMicrotask(() => { if (areaWatchers.get(feed)?.has(callback)) callback(); });
            return () => { areaWatchers.get(feed)?.delete(callback); if (!areaWatchers.get(feed)?.size) areaWatchers.delete(feed); };
        },
        areas(feed) {
            if (!areaSets[feed]) return { status: 'unknown', areas: [], tag: null };
            return { status: 'ok', areas: areaSets[feed], tag: null, fetched: iso(t0), error: null, language: 'en', name: 'Weather alerts, Canada', refresh: 600, credit: SOURCES.sample_alerts, ...areaFeeds[feed] };
        },
        setAreas(feed, list) {
            areaSets[feed] = list;
            tellAreas(feed);
        },
        /** How a feed's last fetch went: `{ fetched, error, status }`; null: well */
        setAreaFeed(feed, state) {
            areaFeeds[feed] = state;
            tellAreas(feed);
        },
        /** Every feed there is counts as switched on, until `switchFeeds()` says which are */
        onAreaFeeds: () => onFeeds ?? Object.keys(areaSets),
        watchAreaFeeds(callback) {
            feedListWatchers.add(callback);
            queueMicrotask(() => { if (feedListWatchers.has(callback)) callback(); });
            return () => { feedListWatchers.delete(callback); };
        },
        switchFeeds(ids) {
            onFeeds = ids;
            for (const callback of [...feedListWatchers]) callback();
        },
        areasWatched: () => [...areaWatchers.keys()].sort(),
        /** A drawn colour bar for a field layer that has a unit, as an object URL */
        async loadLegend(written) {
            const id = resolve(written);
            const l = id ? LAYERS[id] : null;
            if (!l || l.kind !== 'field' || !l.unit || l.enabled === false) return null;
            const canvas = document.createElement('canvas');
            canvas.width = 240; canvas.height = 28;
            const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
            const grad = g.createLinearGradient(0, 0, 240, 0);
            grad.addColorStop(0, 'rgb(60, 90, 255)');
            grad.addColorStop(1, `rgb(${l.colour[0]}, ${l.colour[1]}, ${l.colour[2]})`);
            g.fillStyle = grad;
            g.fillRect(0, 0, 240, 28);
            return new Promise((done) => canvas.toBlob((blob) => done(blob ? URL.createObjectURL(blob) : null), 'image/png'));
        },
        /** The layers a display is showing now */
        watched: () => [...watchers.keys()].sort(),
        /** A new frame arrived (as a `weather_frame` event would say) */
        addFrame(written, time, extra = {}) {
            const id = resolve(written);
            if (!id || frames[id].some((f) => f.time === time)) return;
            frames[id].push({ time, run: LAYERS[id].time.mode === 'forecast' ? run : null, basis: LAYERS[id].time.basis, ...extra });
            frames[id].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
            tell(id);
        },
        /** A frame fetched again from another model run (as the integration does when a newer run is out) */
        setRun(written, time, newRun) {
            const id = resolve(written);
            const f = id ? frames[id].find((x) => x.time === time) : null;
            if (!f) return;
            f.run = newRun;
            tell(id);
        },
        /** A frame received again at the same time (a day's picture that filled in): the list says when, and so does the picture */
        setFetched(written, time, when) {
            const id = resolve(written);
            const f = id ? frames[id].find((x) => x.time === time) : null;
            if (!f) return;
            f.fetched = when;
            tell(id);
        },
        setEnabled(written, enabled) {
            const id = resolve(written);
            if (!id) return;
            LAYERS[id].enabled = enabled;
            tell(id);
        },
        /** Every frame asked for without loading it: `{ layer, time }` */
        requests: /** @type {{ layer: string, time: string | null }[]} */ ([]),
        async requestFrame(written, time) {
            const id = resolve(written);
            service.requests.push({ layer: id ?? String(written), time });
            if (!service.available || !id) return 'error';
            const layer = LAYERS[id];
            if (layer.enabled === false) return 'disabled';
            const want = time ? Date.parse(time) : null;
            if (want === null) return frames[id].length ? 'cached' : 'fetching';
            const from = Date.parse(offered[id].from ?? '');
            const to = Date.parse(offered[id].to ?? '');
            if (!(want >= from && want <= to)) return 'none';
            const step = duration(layer.time.step) ?? HOUR;
            const at = iso(floor(want, step));
            if (frames[id].some((f) => f.time === at)) return 'cached';
            if (!pending.has(`${id}|${at}`)) {
                pending.add(`${id}|${at}`);
                setTimeout(() => { pending.delete(`${id}|${at}`); service.addFrame(id, at); }, service.fetchDelay);
            }
            return 'fetching';
        },
        async loadFrame(written, time, width, opts) {
            const id = resolve(written);
            service.calls.push({ layer: id ?? String(written), time, width, ...(opts?.fresh ? { fresh: true } : {}) });
            if (!service.available || !id) return { status: 'error' };
            const layer = LAYERS[id];
            if (layer.enabled === false) return { status: 'disabled' };
            const list = frames[id];
            const want = time ? Date.parse(time) : null;
            const gap = layer.time.mode === 'latest' ? null : duration(layer.time.max_gap) ?? duration(layer.time.step);
            let frame = null;
            if (want === null) frame = list[list.length - 1] ?? null;
            else for (const f of list) { if (Date.parse(f.time) <= want) frame = f; }
            if (frame && want !== null && gap !== null && want - Date.parse(frame.time) > gap) frame = null;
            if (!frame) {
                const from = Date.parse(offered[id].from ?? '');
                const to = Date.parse(offered[id].to ?? '');
                if (want !== null && want >= from && want <= to) {
                    const step = duration(layer.time.step) ?? HOUR;
                    const at = iso(floor(want, step));
                    if (!pending.has(`${id}|${at}`)) {
                        pending.add(`${id}|${at}`);
                        setTimeout(() => { pending.delete(`${id}|${at}`); service.addFrame(id, at); }, service.fetchDelay);
                    }
                    return { status: 'fetching', retryAfter: Math.max(0.05, service.fetchDelay / 1000) };
                }
                return { status: 'none', nearest: list[0]?.time ?? null };
            }
            return { status: 'ok', blob: await picture(id, layer, frame.time, service.paint && ((l, t) => service.paint(l, t, frame.run, frame.fetched ?? frame.time)), shape(layer, width ? [width, width / 2] : size)), dataTime: frame.time, basis: frame.basis, run: frame.run, fetched: frame.fetched ?? frame.time, source: layer.source, extent: layer.extent ?? null };
        },
    };
    return service;
}

/** A layer's picture size: 2 to 1 for the globe, the shape of its box for a layer that covers one */
function shape(layer, [w, h]) {
    if (!layer.extent) return [w, h];
    const [west, south, east, north] = layer.extent;
    return [w, Math.max(1, Math.round(w * (north - south) / (east - west)))];
}

/** One picture, as a PNG blob: a flat colour (tests), or drifting patches with the layer's name and time (the docs) */
async function picture(id, layer, time, paint, [w, h]) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    const flat = paint?.(id, time);
    const fill = (c, y0, y1) => { g.fillStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(c[3] ?? 255) / 255})`; g.fillRect(0, y0, w, y1 - y0); };
    if (Array.isArray(flat)) fill(flat, 0, h);
    else if (flat) { fill(flat.north, 0, h / 2); fill(flat.south, h / 2, h); }
    else {
        const seed = (Date.parse(time) / (duration(layer.time.step) ?? HOUR)) % 1000;
        const [r, gr, b] = layer.colour;
        if (layer.kind === 'field') {
            // a field covers the planet: bands by latitude, warm in the middle
            const grad = g.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, 'rgba(60, 90, 255, 0.9)');
            grad.addColorStop(0.5 + 0.1 * Math.sin(seed), `rgba(${r}, ${gr}, ${b}, 0.9)`);
            grad.addColorStop(1, 'rgba(60, 90, 255, 0.9)');
            g.fillStyle = grad;
            g.fillRect(0, 0, w, h);
        }
        // patches that drift a little from frame to frame
        for (let i = 0; i < 26; i++) {
            const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
            const y = ((Math.sin(i * 78.233) * 12543.123) % 1 + 1) % 1;
            const cx = ((x + seed * 0.013) % 1) * w;
            const cy = (0.12 + y * 0.76) * h;
            const rad = (0.03 + (i % 5) * 0.012) * w;
            const blob = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
            blob.addColorStop(0, `rgba(${r}, ${gr}, ${b}, ${layer.kind === 'field' ? 0.5 : 0.95})`);
            blob.addColorStop(1, `rgba(${r}, ${gr}, ${b}, 0)`);
            g.fillStyle = blob;
            g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        }
    }
    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}
