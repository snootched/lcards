/**
 * A stand-in weather provider for the Home Assistant suite, which must never
 * contact a real one. It serves a newest-only picture and a WMS (observed
 * times, a list of times, and a forecast with model runs), counts every
 * request, and is what the development catalogue below points at.
 *
 * The dev Home Assistant runs in a container, so the server listens on every
 * interface and the catalogue names the Docker bridge address of the laptop.
 * Write the catalogue into the Home Assistant config folder once, then restart
 * Home Assistant (the catalogue is read at start):
 *
 *   node tests/ha/weather-fixture.mjs --write ~/code/homeassistant-core/config
 *
 * Every test layer is off until a spec enables it, so nothing asks this server
 * for anything while it is not running.
 */
import http from 'node:http';
import zlib from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FIXTURE_PORT = Number(process.env.LCARDS_WEATHER_FIXTURE_PORT ?? 8765);
/** How the Home Assistant container reaches the laptop. */
export const FIXTURE_HOST = process.env.LCARDS_WEATHER_FIXTURE_HOST ?? '172.17.0.1';
export const DEV_CATALOGUE_FILE = 'lcards_weather_dev.json';
export const SIZE = [512, 256];

const iso = (t) => new Date(t * 1000).toISOString().replace('.000Z', 'Z');
const parse = (text) => { const ms = Date.parse(text ?? ''); return Number.isFinite(ms) ? ms / 1000 : null; };

export function devCatalogue(base = `http://${FIXTURE_HOST}:${FIXTURE_PORT}`) {
    const wms = { type: 'wms', url: `${base}/wms`, projection: 'equirectangular' };
    const common = { refresh: 60, size: SIZE, coverage: 'global' };
    return {
        sources: {
            test_source: { name: 'LCARdS test source', url: 'https://lcards.unimatrix01.ca', credit: 'Test pictures made by the LCARdS test suite.', credit_short: 'LCARdS test source', requires_key: false },
        },
        layers: {
            test_clouds: {
                name: 'Test clouds', kind: 'overlay', default_opacity: 0.8, source: 'test_source',
                fetch: { type: 'image', url: `${base}/clouds.png`, projection: 'equirectangular' },
                time: { mode: 'latest', basis: 'fetched', from: 'fetched', step: 'PT3H' }, history: 'P1D', ...common,
            },
            test_rain: {
                name: 'Test rain', kind: 'overlay', aliases: ['test_wet'], default_opacity: 1, source: 'test_source',
                fetch: { ...wms, version: '1.1.1', params: { LAYERS: 'rain', TIME: '{time}' } },
                time: { mode: 'dated', basis: 'observed', step: 'PT30M', lag: 'PT1H', settle: 'PT3H', past: 'P1D', max_gap: 'PT1H' }, history: 'PT3H', ...common,
            },
            test_radar: {
                name: 'Test radar', kind: 'overlay', default_opacity: 0.9, source: 'test_source',
                fetch: { ...wms, version: '1.3.0', params: { LAYERS: 'radar', TIME: '{time}' } },
                time: { mode: 'dated', basis: 'observed', step: 'PT6M', discover: 'capabilities', lag: 'PT6M', past: 'PT1H', max_gap: 'PT12M' }, history: 'PT1H', ...common,
                coverage: [-170, 17, -50, 67],
            },
            test_air: {
                name: 'Test air temperature', kind: 'field', unit: '°C', legend: { image: `${base}/legend.png` }, default_opacity: 0.7, source: 'test_source',
                fetch: { ...wms, version: '1.3.0', params: { LAYERS: 'air', TIME: '{time}', DIM_REFERENCE_TIME: '{run}' } },
                time: { mode: 'forecast', basis: 'valid', step: 'PT1H', run_step: 'PT12H', discover: 'capabilities', future: 'P2D', max_gap: 'PT3H' }, history: 'P1D', ...common,
            },
        },
    };
}

// ── Pictures ────────────────────────────────────────────────────────────────

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
}
/** An RGBA PNG from a pixel function `(x, y, u, v) => [r, g, b, a]` (u, v in 0..1). */
export function png(paint, [w, h] = SIZE) {
    const raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) {
        const row = y * (w * 4 + 1);
        for (let x = 0; x < w; x++) {
            const [r, g, b, a] = paint(x, y, x / w, y / h);
            raw.set([r, g, b, a], row + 1 + x * 4);
        }
    }
    const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
/** Soft blobs that drift with `seed`, so two frames of a layer differ visibly. */
function blobs(seed, colour, strength = 1) {
    return (x, y, u, v) => {
        const a = Math.sin((u * 6 + seed * 0.7) * Math.PI) * Math.cos((v * 4 - seed * 0.3) * Math.PI) + Math.sin((u * 13 + v * 9 + seed) * Math.PI) * 0.5;
        const alpha = Math.max(0, Math.min(1, (a - 0.2) * 1.4)) * strength;
        return [...colour, Math.round(alpha * 255)];
    };
}
/** A field: opaque bands by latitude, shifted by `seed`. */
function bands(seed) {
    return (x, y, u, v) => {
        const t = Math.abs(v - 0.5) * 2 + Math.sin((u * 4 + seed * 0.2) * Math.PI) * 0.08;
        return [Math.round(255 * (1 - t)), Math.round(120 + 60 * Math.sin(seed)), Math.round(255 * t), 255];
    };
}

// ── The server ──────────────────────────────────────────────────────────────

/**
 * Start the provider. Returns its state, which a spec may change between steps:
 * `requests` (every request seen), `cloudVersion`, `radarTimes`, `newestRun`,
 * `fail` (answer 500), `missingTile`, and `count(kind, match)`.
 */
export async function startWeatherFixture({ port = FIXTURE_PORT, now = () => Date.now() / 1000 } = {}) {
    const state = {
        requests: [], cloudVersion: 1, fail: false, port,
        /** A tile to answer 404 for, as [z, x, y] @type {number[] | null} */
        missingTile: null,
        /** The features `/alerts.geojson` answers with, null: its own two @type {any[] | null} */
        areas: null,
        /** Radar: the last hour, every six minutes, three minutes behind. */
        radarTimes() { const newest = Math.floor((now() - 180) / 360) * 360; return Array.from({ length: 11 }, (_, i) => newest - (10 - i) * 360); },
        /** The forecast's newest run: published about three hours after its time. */
        newestRun() { return Math.floor((now() - 3 * 3600) / 43200) * 43200; },
        count(kind, match = {}) {
            return state.requests.filter((r) => r.kind === kind && Object.entries(match).every(([k, v]) => r.query[k.toLowerCase()] === v)).length;
        },
        close: () => new Promise((resolve) => server.close(() => resolve(undefined))),
    };
    const server = http.createServer((req, res) => {
        const url = new URL(req.url ?? '/', 'http://x');
        const query = Object.fromEntries([...url.searchParams].map(([k, v]) => [k.toLowerCase(), v]));
        const send = (status, type, body, headers = {}) => { res.writeHead(status, { 'Content-Type': type, ...headers }); res.end(body); };
        if (url.pathname === '/clouds.png') {
            state.requests.push({ kind: 'clouds', query, headers: req.headers });
            const etag = `"v${state.cloudVersion}"`;
            if (state.fail) return send(500, 'text/plain', 'down');
            if (req.headers['if-none-match'] === etag) return send(304, 'image/png', '', { ETag: etag });
            return send(200, 'image/png', png(blobs(state.cloudVersion, [255, 255, 255])), { ETag: etag, 'Cache-Control': 'max-age=0' });
        }
        if (url.pathname === '/legend.png') {
            state.requests.push({ kind: 'legend', query, headers: req.headers });
            return send(200, 'image/png', png((x, y, u) => [Math.round(255 * u), 80, Math.round(255 * (1 - u)), 255], [240, 24]));
        }
        if (url.pathname === '/wms') {
            state.requests.push({ kind: 'wms', query, headers: req.headers });
            if (state.fail) return send(500, 'text/plain', 'down');
            if (query.request === 'GetCapabilities') {
                if (query.layer === 'radar') return send(200, 'text/xml', `<Dimension name="time" units="ISO8601" default="x">${state.radarTimes().map(iso).join(',')}</Dimension>`);
                const run = state.newestRun();
                const times = Array.from({ length: 49 }, (_, h) => iso(run + h * 3600)).join(',');
                return send(200, 'text/xml', `<Dimension name="time" units="ISO8601" default="x">${times}</Dimension><Dimension name="reference_time" units="ISO8601" default="${iso(run)}">${iso(run - 3 * 43200)}/${iso(run)}/PT12H</Dimension>`);
            }
            const when = parse(query.time);
            const size = [Number(query.width) || SIZE[0], Number(query.height) || SIZE[1]];
            if (query.layers === 'air') {
                const run = parse(query.dim_reference_time);
                const newest = state.newestRun();
                if (run === null || when === null || when - run < 0 || when - run > 48 * 3600 || run > newest || run < newest - 3 * 43200) {
                    return send(200, 'text/xml', '<ServiceExceptionReport><ServiceException code="NoMatch">no match</ServiceException></ServiceExceptionReport>', { 'X-GeoMet-Status': '400 Bad Request' });
                }
                return send(200, 'image/png', png(bands((when / 3600) % 24), size));
            }
            if (when === null) return send(200, 'text/xml', '<ServiceExceptionReport><ServiceException>bad time</ServiceException></ServiceExceptionReport>');
            const colour = query.layers === 'radar' ? [80, 255, 120] : [60, 140, 255];
            return send(200, 'image/png', png(blobs((when / 360) % 100, colour), size));
        }
        // Map tiles for a user layer (weather-user-layers.spec.js): the north half of the world red, the south blue;
        // a tile east of the date line's west half is missing, as a tile with nothing in it often is.
        const tile = /^\/tiles\/(\d+)\/(\d+)\/(\d+)\.png$/.exec(url.pathname);
        if (tile) {
            const [z, x, y] = tile.slice(1).map(Number);
            state.requests.push({ kind: 'tile', query: { ...query, z: String(z), x: String(x), y: String(y) }, headers: req.headers });
            if (state.fail) return send(500, 'text/plain', 'down');
            if (state.missingTile && state.missingTile.join() === [z, x, y].join()) return send(404, 'text/plain', 'no tile');
            const north = (y + 0.5) / 2 ** z < 0.5;
            return send(200, 'image/png', png(() => (north ? [255, 0, 0, 255] : [0, 0, 255, 255]), [256, 256]));
        }
        // An area feed of the user's own (weather-areas.spec.js): plain GeoJSON, two alerts round the
        // Great Lakes and a feature with no shape; `state.areas` replaces the features.
        if (url.pathname === '/alerts.geojson') {
            state.requests.push({ kind: 'alerts', query, headers: req.headers });
            if (state.fail) return send(500, 'text/plain', 'down');
            const later = new Date(now() * 1000 + 6 * 3600 * 1000).toISOString();
            const box = (w, s, e, n) => ({ type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] });
            const features = state.areas ?? [
                { type: 'Feature', id: 'squall', geometry: box(-82, 42.5, -78, 45), properties: { headline: 'Snow Squall Warning for Southern Ontario', event: 'Snow squall', severity: 'Severe', description: 'Snow squalls are expected.', areaDesc: 'Southern Ontario', expires: later } },
                { type: 'Feature', id: 'wind', geometry: box(-90, 42, -87.5, 45), properties: { headline: 'Wind Advisory for the west shore', event: 'Wind', severity: 'Moderate', description: 'Strong winds.', areaDesc: 'West shore of Lake Michigan', expires: later } },
                { type: 'Feature', id: 'zone', geometry: null, properties: { headline: 'No shape' } },
            ];
            return send(200, 'application/geo+json', JSON.stringify({ type: 'FeatureCollection', features }));
        }
        return send(404, 'text/plain', 'not found');
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '0.0.0.0', () => resolve(undefined)); });
    return state;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const at = process.argv.indexOf('--write');
    if (at > 0 && process.argv[at + 1]) {
        const file = join(process.argv[at + 1], DEV_CATALOGUE_FILE);
        writeFileSync(file, `${JSON.stringify(devCatalogue(), null, 2)}\n`);
        process.stdout.write(`wrote ${file}; restart Home Assistant to load it\n`);
    } else {
        await startWeatherFixture();
        process.stdout.write(`weather fixture on port ${FIXTURE_PORT} (Ctrl+C to stop)\n`);
    }
}
