/**
 * The regional map's tiles: the arithmetic (src/core/astrometrics/map/tile-math.js) and
 * the adapter for Home Assistant's map tiles integration (map-tiles.js). No tile server
 * is contacted: the adapter runs on a scripted connection and fetch.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lonLatToWorld, worldToLonLat, tileWidthKm, zoomForTileWidth, tilesForView, tileKey, MAX_LATITUDE } from '../../src/core/astrometrics/map/tile-math.js';
import { createMapTiles, TOKEN_REFRESH_MS, MAP_CREDIT, MAP_CREDIT_URL, MAP_TAG, retryDelay } from '../../src/core/astrometrics/map/map-tiles.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

test('a place in world coordinates, and back', () => {
    assert.deepEqual(lonLatToWorld(0, 0), [0.5, 0.5]);
    near(lonLatToWorld(-180, 0)[0], 0);
    near(lonLatToWorld(0, MAX_LATITUDE)[1], 0, 1e-9);
    near(lonLatToWorld(0, -90)[1], 1, 1e-9);
    // Toronto is in tile 6/17/23 (the spike's centre tile)
    const [x, y] = lonLatToWorld(-79.38, 43.65);
    assert.deepEqual([Math.floor(x * 64), Math.floor(y * 64)], [17, 23]);
    const [lon, lat] = worldToLonLat(x, y);
    near(lon, -79.38); near(lat, 43.65);
});

test('a tile\'s width on the ground shrinks toward the poles; the zoom for a width', () => {
    near(tileWidthKm(0, 0), 40075.016686);
    near(tileWidthKm(6, 43.65), 453.07, 0.1);
    assert.equal(zoomForTileWidth(450, 43.65), 6);
    assert.equal(zoomForTileWidth(450, 0), 6);
    assert.equal(zoomForTileWidth(450, 65), 5);
    // inside the zooms the source has
    assert.equal(zoomForTileWidth(0.001, 0), 14);
    assert.equal(zoomForTileWidth(1e9, 0), 0);
    assert.equal(zoomForTileWidth(2, 45, { max: 10 }), 10);
});

test('the tiles for a view: the ones it covers and a ring, nearest the centre first', () => {
    const tiles = tilesForView({ lon: -79.38, lat: 43.65, spanKm: 450, z: 6, ring: 1 });
    assert.equal(tileKey(tiles[0]), '6/17/23');
    // Toronto sits east and north in its tile, so a view one tile wide reaches into the next column
    // and the row above: two by two tiles, and a ring round them
    const xs0 = [...new Set(tiles.map((t) => t.x))].sort((a, b) => a - b), ys0 = [...new Set(tiles.map((t) => t.y))].sort((a, b) => a - b);
    assert.deepEqual([xs0, ys0, tiles.length], [[16, 17, 18, 19], [21, 22, 23, 24], 16]);
    // without the ring, only the ones the view covers
    assert.deepEqual(tilesForView({ lon: -79.38, lat: 43.65, spanKm: 450, z: 6, ring: 0 }).map(tileKey).sort(), ['6/17/22', '6/17/23', '6/18/22', '6/18/23']);
    assert.ok(tiles.every((t) => t.wrap === 0));
    // a wide view takes more columns than rows; the limit keeps the nearest
    const wide = tilesForView({ lon: -79.38, lat: 43.65, spanKm: 2000, aspect: 2, z: 6, ring: 0 });
    const xs = new Set(wide.map((t) => t.x)), ys = new Set(wide.map((t) => t.y));
    assert.ok(xs.size > ys.size);
    assert.equal(tilesForView({ lon: 0, lat: 0, spanKm: 20000, z: 6, limit: 12 }).length, 12);
});

test('east and west wrap round the antimeridian; north stops at the map\'s edge', () => {
    const fiji = tilesForView({ lon: 179.5, lat: -17, spanKm: 900, z: 5, ring: 0 });
    assert.ok(fiji.some((t) => t.x === 31 && t.wrap === 0));
    assert.ok(fiji.some((t) => t.x === 0 && t.wrap === 1), 'the tile past the antimeridian is drawn one world east');
    const pole = tilesForView({ lon: 0, lat: 84, spanKm: 3000, z: 4, ring: 1 });
    assert.ok(pole.every((t) => t.y >= 0 && t.y < 16));
});

/** An adapter on a scripted Home Assistant */
function make({ components = ['map_tiles'], tokens = ['t1', 't2', 't3'], status = () => 200 } = {}) {
    let clock = 0, asked = 0;
    /** @type {any[]} */
    const fetched = [];
    const hass = {
        config: { components },
        hassUrl: (path) => `http://ha.local:8123${path}`,
        connection: { sendMessagePromise: async (msg) => { assert.deepEqual(msg, { type: 'map_tiles/access_token' }); return { token: tokens[Math.min(asked++, tokens.length - 1)] }; } }
    };
    const tiles = createMapTiles({
        hass: () => hass,
        now: () => clock,
        fetch: async (url, init) => { const token = init?.headers?.['X-Map-Tiles-Token']; fetched.push({ url, token }); const code = status(token, url); return { ok: code === 200, status: code, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }; }
    });
    return { tiles, fetched, asked: () => asked, advance: (ms) => { clock += ms; } };
}

test('with no map tiles integration nothing is asked for', async () => {
    const { tiles, fetched, asked } = make({ components: ['weather'] });
    assert.equal(tiles.available(), false);
    assert.equal(await tiles.accessToken(), null);
    assert.equal(await tiles.vectorTile({ z: 6, x: 17, y: 23 }), null);
    assert.equal(await tiles.url('/tilejson.json'), null);
    assert.deepEqual([fetched.length, asked()], [0, 0]);
});

test('a tile is fetched from Home Assistant with the token in a header; the token is kept, then asked for again', async () => {
    const { tiles, fetched, asked, advance } = make();
    assert.equal(tiles.available(), true);
    const [a, b] = await Promise.all([tiles.vectorTile({ z: 6, x: 17, y: 23 }), tiles.vectorTile({ z: 6, x: 18, y: 23 })]);
    assert.equal(a.byteLength, 3);
    assert.equal(b.byteLength, 3);
    assert.deepEqual(fetched.map((f) => [f.url, f.token]), [
        ['http://ha.local:8123/api/map_tiles/vector/6/17/23.mvt', 't1'],
        ['http://ha.local:8123/api/map_tiles/vector/6/18/23.mvt', 't1'],
    ]);
    assert.equal(asked(), 1, 'two tiles at once share one token request');
    advance(TOKEN_REFRESH_MS - 1);
    await tiles.vectorTile({ z: 6, x: 17, y: 24 });
    assert.equal(asked(), 1);
    advance(2);
    await tiles.vectorTile({ z: 6, x: 17, y: 22 });
    assert.deepEqual([asked(), fetched.at(-1).token], [2, 't2']);
    // an address for code that cannot send a header
    assert.equal(await tiles.url('/tilejson.json'), 'http://ha.local:8123/api/map_tiles/tilejson.json?token=t2');
});

test('a refused tile is tried once more with a new token; another failure gives none', async () => {
    const lapsed = make({ status: (token) => (token === 't1' ? 403 : 200) });
    assert.equal((await lapsed.tiles.vectorTile({ z: 6, x: 17, y: 23 })).byteLength, 3);
    assert.deepEqual(lapsed.fetched.map((f) => f.token), ['t1', 't2']);
    const refused = make({ status: () => 403 });
    assert.equal(await refused.tiles.vectorTile({ z: 6, x: 17, y: 23 }), null);
    assert.equal(refused.fetched.length, 2);
    const missing = make({ status: () => 404 });
    assert.equal(await missing.tiles.vectorTile({ z: 6, x: 17, y: 23 }), null);
    assert.equal(missing.fetched.length, 1, 'a tile that is not there is not asked for again');
});

test('a request that breaks off names the connection only when Home Assistant\'s own is gone', async () => {
    let connected = true;
    const tiles = createMapTiles({
        hass: () => ({ connected, config: { components: ['map_tiles'] }, connection: { sendMessagePromise: async () => ({ token: 't' }) } }),
        store: { get: async () => null, put: async () => {} }, fetch: async () => { throw new TypeError('Failed to fetch'); }
    });
    await tiles.vectorTile({ z: 6, x: 17, y: 23 });
    assert.equal(tiles.failure(), 'The map tiles did not arrive');
    connected = false;
    await tiles.vectorTile({ z: 6, x: 17, y: 23 });
    assert.equal(tiles.failure(), 'No connection to Home Assistant');
});

test('the credit is OpenStreetMap\'s', () => {
    assert.equal(MAP_CREDIT, '© OpenStreetMap contributors');
    // the tag a map shows, and what the credits panel links: OpenStreetMap's copyright page
    assert.equal(MAP_CREDIT_URL, 'https://www.openstreetmap.org/copyright');
    assert.equal(MAP_TAG.line, '© OPENSTREETMAP CONTRIBUTORS · MAP');
    assert.deepEqual(MAP_TAG.source, { name: 'OpenStreetMap', credit: MAP_CREDIT, url: MAP_CREDIT_URL });
    assert.equal(MAP_TAG.first, true, 'it leads the tags, so a short list never leaves it out');
});

test('a failed tile is asked for again after 5 seconds, then three times as long each time, ten minutes at most', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 50].map(retryDelay), [5000, 15000, 45000, 135000, 405000, 600000, 600000, 600000]);
    assert.equal(retryDelay(0), 5000);
});

test('a tile kept in the browser is used for a week without asking, then whenever there is no newer one', async () => {
    const DAY = 24 * 3600 * 1000;
    let clock = 0, code = 200, hang = false, asked = 0;
    /** @type {Map<string, any>} */
    const kept = new Map();
    const tiles = createMapTiles({
        hass: () => ({ config: { components: ['map_tiles'] }, connection: { sendMessagePromise: async () => ({ token: 't' }) } }),
        now: () => clock, patience: 20,
        store: { get: async (key) => kept.get(key) ?? null, put: async (key, bytes) => { kept.set(key, { bytes, at: clock }); } },
        fetch: async () => { asked++; if (hang) return new Promise(() => {}); return /** @type {any} */ ({ ok: code === 200, status: code, arrayBuffer: async () => new Uint8Array([asked]).buffer }); }
    });
    const get = async () => { const b = await tiles.vectorTile({ z: 6, x: 17, y: 23 }); return b && new Uint8Array(b)[0]; };
    // the server is away and nothing is kept: no tile
    code = 502;
    assert.equal(await get(), null);
    code = 200;
    assert.equal(await get(), 2);
    assert.deepEqual([...kept.keys()], ['6/17/23']);
    clock = 6 * DAY;
    assert.equal(await get(), 2);
    assert.equal(asked, 2);
    // older than a week: asked for again; the kept one stands in when the server fails or is slow
    clock = 8 * DAY;
    code = 502;
    assert.equal(await get(), 2);
    assert.equal(asked, 3);
    hang = true;
    assert.equal(await get(), 2);
    hang = false; code = 200;
    assert.equal(await get(), 5);
    assert.equal(kept.get('6/17/23').at, 8 * DAY);
});
