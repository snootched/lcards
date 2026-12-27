#!/usr/bin/env node
/**
 * weather-layer-pictures.mjs - draw the sample picture of every weather layer in the
 * catalogue, for the Weather sources page's tiles (a layer that is off has no picture in
 * the cache to show).
 *
 *   npm run weather:pictures [layer ...]
 *
 * The pictures are drawings of our own: seeded noise shaped and coloured the way each kind
 * of layer looks (clouds as white swirls, rain as green to red patches, a temperature field
 * as bands, fires as dots on land). No provider is contacted and no provider's data or
 * picture is used. The only input is the committed NASA Blue Marble ground map, read to tell
 * land from sea: none of its pixels are in a picture. The page marks each one "Sample".
 *
 * Each is 512 x 256, equirectangular, transparent where the layer shows nothing (the tile
 * lays it over its ground map). Output: src/assets/images/weather-layers/<id>.webp (the
 * build copies it to custom_components/lcards/images/, served at /lcards/images/weather-layers/;
 * written there too so no rebuild is needed). tests/editor/weather-layer-pictures.test.js
 * fails when a catalogue layer has none, or a picture has no layer.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/assets/images/weather-layers');
const SERVED = join(ROOT, 'custom_components/lcards/images/weather-layers');
const GROUND = join(ROOT, 'src/assets/images/nasa-blue-marble-earth-2048.webp');
const W = 512, H = 256;

/**
 * How each catalogue layer is drawn: a look, and the box it covers ([west, south, east,
 * north]; none: the globe). A layer the catalogue gains needs an entry here.
 */
export const LOOKS = {
    clouds: { look: 'clouds', seed: 11 },
    cloud_forecast: { look: 'clouds', seed: 23, soft: true },
    precipitation: { look: 'rain', seed: 5 },
    precipitation_forecast: { look: 'chance', seed: 31 },
    radar_north_america: { look: 'rain', seed: 7, box: [-170, 17, -50, 67], fine: true },
    radar_snow_north_america: { look: 'snowfall', seed: 9, box: [-170, 17, -50, 67], fine: true },
    air_temperature: { look: 'temperature', seed: 3 },
    sea_temperature: { look: 'temperature', seed: 4, sea: true },
    true_colour: { look: 'strips', seed: 2 },
    pressure: { look: 'pressure', seed: 13 },
    wind: { look: 'wind', seed: 17 },
    air_quality: { look: 'haze', seed: 19, box: [-170, 17, -50, 67] },
    lightning_canada: { look: 'strikes', seed: 21, box: [-141, 40, -52, 70] },
    wave_height: { look: 'waves', seed: 27 },
    fires: { look: 'fires', seed: 29 },
    sea_ice: { look: 'ice', seed: 33 },
    snow: { look: 'snow', seed: 35 },
    water_vapour: { look: 'vapour', seed: 37 },
    smoke: { look: 'plumes', seed: 39, colour: [150, 120, 95] },
    dust: { look: 'plumes', seed: 41, colour: [214, 178, 120], desert: true },
};

/** Runs in the page: draws one layer and returns it as a WebP data URL. */
function draw({ look, seed, box, fine, sea, soft, colour, desert }, W, H, groundUrl) {
    return new Promise((resolveDraw) => {
        const ground = new Image();
        ground.onload = () => {
            const mask = document.createElement('canvas');
            mask.width = W; mask.height = H;
            const mg = mask.getContext('2d');
            mg.drawImage(ground, 0, 0, W, H);
            const land = mg.getImageData(0, 0, W, H).data;
            /** Sea where the ground map is clearly blue (ice and land are not) */
            const isSea = (x, y) => { const i = (y * W + x) * 4; return land[i + 2] > land[i] * 1.25 && land[i + 2] > land[i + 1] * 1.02 && land[i] < 90; };
            // seeded value noise, wrapping from east to west
            let s = seed * 7919 + 1;
            const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
            const G = 64, grid = new Float32Array(G * G * 4);
            for (let i = 0; i < grid.length; i++) grid[i] = rand();
            const smooth = (t) => t * t * (3 - 2 * t);
            const value = (x, y, z) => {
                const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
                const at = (a, b) => grid[((((b % G) + G) % G) * G + (((a % G) + G) % G)) * 4 + z];
                return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy;
            };
            /** Fractal noise, 0 to 1; `scale` cells across the world (whole numbers wrap) */
            const fbm = (x, y, scale, z = 0, octaves = 5) => {
                let sum = 0, amp = 0.5, total = 0, f = scale;
                for (let o = 0; o < octaves; o++) { sum += value((x / W) * f, (y / W) * f, (z + o) % 4) * amp; total += amp; amp *= 0.5; f *= 2; }
                return sum / total;
            };
            const ramp = (stops, t) => {
                const u = Math.min(1, Math.max(0, t)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(u)), f = u - i;
                return stops[i].map((c, k) => c + (stops[i + 1][k] - c) * f);
            };
            const RAIN = [[40, 170, 90], [70, 200, 70], [230, 220, 60], [240, 140, 40], [220, 40, 40]];
            const HEAT = [[60, 40, 140], [50, 110, 220], [60, 190, 200], [90, 200, 110], [235, 220, 70], [240, 140, 50], [210, 50, 50]];
            const canvas = document.createElement('canvas');
            canvas.width = W; canvas.height = H;
            const g = canvas.getContext('2d');
            const img = g.createImageData(W, H), px = img.data;
            const inBox = (x, y) => {
                if (!box) return true;
                const lon = (x / W) * 360 - 180, lat = 90 - (y / H) * 180;
                return lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3];
            };
            /** 1 well inside the layer's box, falling to 0 at its edge (a radar's range ends softly) */
            const edge = (x, y) => {
                if (!box) return 1;
                const lon = (x / W) * 360 - 180, lat = 90 - (y / H) * 180;
                const near = Math.min(lon - box[0], box[2] - lon, lat - box[1], box[3] - lat);
                return Math.min(1, Math.max(0, near / 6));
            };
            const put = (x, y, c, a) => { const i = (y * W + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = Math.round(255 * Math.min(1, Math.max(0, a))); };
            for (let y = 0; y < H; y++) {
                const lat = 90 - (y / H) * 180, cold = Math.abs(lat) / 90;
                for (let x = 0; x < W; x++) {
                    if (!inBox(x, y)) continue;
                    // (a swirl: the noise is read where another noise points)
                    const wx = x + (fbm(x, y, 3, 2, 3) - 0.5) * 90, wy = y + (fbm(x, y, 3, 3, 3) - 0.5) * 60;
                    const n = fbm(wx, wy, fine ? 14 : 6, 0), m = fbm(wx, wy, 4, 1, 4);
                    if (look === 'clouds') {
                        // bands of storms in the middle latitudes and along the equator, clearer over the deserts' belt
                        const fine2 = fbm(wx, wy, 12, 0, 6);
                        const storm = 0.5 - 0.06 * Math.cos((lat * Math.PI) / 28);
                        put(x, y, [255, 255, 255], ((fine2 * 0.65 + m * 0.35 - storm) / (soft ? 0.3 : 0.24)) * (soft ? 0.75 : 0.9));
                    } else if (look === 'rain' || look === 'snowfall') {
                        const cell = fbm(wx, wy, fine ? 18 : 11, 0, 6);
                        const t = ((cell - 0.55) / 0.16) * edge(x, y);
                        if (t > 0 && m > 0.44) put(x, y, look === 'rain' ? ramp(RAIN, t) : ramp([[150, 190, 255], [200, 225, 255], [255, 255, 255], [255, 200, 240]], t), Math.min(0.92, 0.35 + t * 2));
                    } else if (look === 'chance') {
                        const t = (n - 0.45) / 0.35;
                        if (t > 0) put(x, y, ramp([[70, 120, 200], [60, 170, 200], [80, 200, 130], [220, 220, 80]], t), 0.25 + t * 0.6);
                    } else if (look === 'temperature') {
                        if (sea && !isSea(x, y)) continue;
                        const t = 1 - cold * 1.05 + (m - 0.5) * 0.35;
                        put(x, y, ramp(HEAT, t), sea ? 0.92 : 0.82);
                    } else if (look === 'strips') {
                        // a satellite's day: swaths that lean, with gaps between them near the equator
                        const across = ((x + (y - H / 2) * 0.22) / W) * 14;
                        const gap = Math.abs((across % 1) - 0.5) > 0.5 - 0.07 * (1 - cold);
                        if (gap) continue;
                        // (our own colours: the ground map only says where the land is. Ice at the poles, forest,
                        // the deserts' belt, the tropics; cloud over all of it)
                        const mix = (a, b, t) => a.map((c, k) => c + (b[k] - c) * Math.min(1, Math.max(0, t)));
                        const dry = Math.exp(-(((Math.abs(lat) - 23) / 10) ** 2)) * (0.3 + fbm(x, y, 7, 2, 4) * 1.5);
                        let ground = [50 + cold * 40 + m * 30, 96 + (1 - cold) * 30 + m * 20, 44 + cold * 20];
                        ground = mix(ground, [196, 170, 120], (dry - 0.72) / 0.25);
                        ground = mix(ground, [236, 240, 244], (cold + (fbm(x, y, 9, 3, 4) - 0.5) * 0.35 - 0.7) / 0.08);
                        if (isSea(x, y)) ground = [18, 42 + (1 - cold) * 30, 92 + (1 - cold) * 40];
                        const cloud = Math.max(0, (fbm(wx, wy, 12, 0, 6) - 0.52) / 0.2);
                        put(x, y, ground.map((c) => Math.min(255, c + (255 - c) * Math.min(1, cloud))), 1);
                    } else if (look === 'pressure') {
                        const p = m * 6 + (1 - cold) * 1.5;
                        const line = Math.abs((p % 1) - 0.5) < 0.035;
                        put(x, y, line ? [255, 255, 255] : ramp([[60, 90, 200], [110, 160, 220], [230, 230, 230], [230, 170, 110], [210, 80, 60]], m * 1.6 - 0.3), line ? 0.9 : 0.45);
                    } else if (look === 'wind') {
                        const jet = Math.exp(-(((Math.abs(lat) - 45) / 16) ** 2));
                        const t = n * 0.7 + jet * 0.45 - 0.1;
                        const streak = fbm(wx * 1.5, wy * 6, 10, 2, 3) > 0.55 ? 0.12 : 0;
                        put(x, y, ramp([[40, 60, 140], [60, 150, 200], [90, 200, 120], [230, 220, 80], [230, 110, 60], [200, 60, 160]], t + streak), 0.8);
                    } else if (look === 'haze') {
                        // (mostly clean air, with a few patches that reach the worse colours)
                        const t = ((fbm(wx, wy, 13, 0, 6) - 0.5) / 0.22) * edge(x, y);
                        if (t > -0.6) put(x, y, ramp([[70, 170, 120], [90, 190, 110], [220, 220, 80], [235, 150, 60], [210, 60, 60]], (t + 0.6) / 1.6), Math.min(0.8, 0.35 + Math.max(0, t) * 0.5) * edge(x, y));
                    } else if (look === 'waves') {
                        if (!isSea(x, y)) continue;
                        // (the highest seas run in the stormy belts, about 50 degrees north and south)
                        const t = n * 0.9 + 0.3 * Math.exp(-(((Math.abs(lat) - 50) / 13) ** 2)) - 0.15;
                        put(x, y, ramp([[40, 70, 160], [50, 140, 210], [80, 200, 190], [230, 220, 110], [220, 110, 150]], t), 0.9);
                    } else if (look === 'ice') {
                        if (!isSea(x, y)) continue;
                        const edge = lat > 0 ? 66 + (m - 0.5) * 22 : -60 + (m - 0.5) * 14;
                        if (lat > 0 ? lat > edge : lat < edge) put(x, y, [235, 245, 255], 0.55 + n * 0.45);
                    } else if (look === 'snow') {
                        if (isSea(x, y)) continue;
                        const i = (y * W + x) * 4;
                        const white = land[i] > 150 && land[i + 1] > 150;
                        if (white || lat > 48 + (m - 0.5) * 26 || lat < -62) put(x, y, [245, 250, 255], 0.85);
                    } else if (look === 'vapour') {
                        if (Math.abs(lat) > 70) continue;
                        // dry air dark and thin, moist air bright: swirls, moistest along the equator
                        const swirl = fbm(wx * 1.3, wy * 1.3, 9, 0, 6);
                        const t = (swirl - 0.4) / 0.28 + (1 - cold) * 0.25;
                        put(x, y, ramp([[90, 70, 50], [130, 125, 120], [200, 208, 216], [250, 252, 255]], t), Math.min(0.9, Math.max(0.12, t * 0.9)));
                    } else if (look === 'plumes') {
                        const lon = (x / W) * 360 - 180;
                        // (dust from the deserts' belt, smoke from the forests' and the savannas')
                        const bump = (v, at, wide) => Math.exp(-(((v - at) / wide) ** 2));
                        const home = desert ? bump(lat, 20, 13) * (0.25 + 0.75 * bump(lon, 25, 55))
                            : Math.max(bump(lat, 58, 10) * (0.5 + 0.5 * bump(lon, -110, 40) + 0.5 * bump(lon, 100, 40)), bump(lat, -8, 10) * (0.3 + 0.7 * bump(lon, -15, 50)));
                        const t = (fbm(wx, wy, 9, 0, 6) - 0.5) / 0.2 + home * 1.2 - 0.75;
                        if (t > 0) put(x, y, colour, Math.min(0.88, t * 0.8));
                    }
                }
            }
            g.putImageData(img, 0, 0);
            // points: fires on land where it burns, lightning in clusters
            if (look === 'fires' || look === 'strikes') {
                for (let i = 0; i < (look === 'fires' ? 12000 : 2600); i++) {
                    // (lightning: thrown inside its own box, or nearly every throw would miss it)
                    const x = Math.floor(box ? ((box[0] + 180 + rand() * (box[2] - box[0])) / 360) * W : rand() * W);
                    const y = Math.floor(box ? ((90 - box[3] + rand() * (box[3] - box[1])) / 180) * H : rand() * H);
                    if (!inBox(x, y) || (look === 'fires' && isSea(x, y))) continue;
                    const lat = 90 - (y / H) * 180;
                    const likely = look === 'fires' ? fbm(x, y, 9, 1, 4) - (Math.abs(lat) > 62 ? 0.25 : 0) - (Math.abs(lat - 5) < 28 ? -0.08 : 0) : fbm(x, y, 12, 1, 4);
                    if (likely < (look === 'fires' ? 0.56 : 0.6)) continue;
                    g.fillStyle = look === 'fires' ? `rgba(255, ${90 + Math.floor(rand() * 110)}, 30, 0.95)` : `rgba(255, ${210 + Math.floor(rand() * 45)}, ${80 + Math.floor(rand() * 120)}, 0.95)`;
                    g.beginPath();
                    g.arc(x + 0.5, y + 0.5, look === 'fires' ? 1.1 : 1, 0, Math.PI * 2);
                    g.fill();
                }
            }
            resolveDraw(canvas.toDataURL('image/webp', 0.82));
        };
        ground.src = groundUrl;
    });
}

async function main() {
    const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
    const catalogue = JSON.parse(readFileSync(join(ROOT, 'custom_components/lcards/weather_layers/catalogue.json'), 'utf8'));
    const ids = Object.keys(catalogue.layers);
    const missing = ids.filter((id) => !LOOKS[id]);
    if (missing.length) throw new Error(`no look for: ${missing.join(', ')} (add them to LOOKS)`);
    mkdirSync(OUT, { recursive: true });
    mkdirSync(SERVED, { recursive: true });
    const groundUrl = `data:image/webp;base64,${readFileSync(GROUND).toString('base64')}`;
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined) });
    try {
        const page = await browser.newPage();
        await page.addScriptTag({ content: `window.__draw = ${draw.toString()};` });
        for (const id of ids.filter((x) => !only.length || only.includes(x))) {
            const url = await page.evaluate(([look, w, h, ground]) => /** @type {any} */ (window).__draw(look, w, h, ground), [LOOKS[id], W, H, groundUrl]);
            const bytes = Buffer.from(String(url).split(',')[1], 'base64');
            writeFileSync(join(OUT, `${id}.webp`), bytes);
            writeFileSync(join(SERVED, `${id}.webp`), bytes);
            console.log(`${id}.webp: ${Math.round(bytes.length / 1024)} KB`);
        }
    } finally {
        await browser.close();
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error.message ?? error); process.exit(1); });
