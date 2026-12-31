/**
 * Weather layer rules (custom_components/lcards/weather_layers/policy.py) and the
 * frame cache (cache.py): pure Python with no Home Assistant imports, run in
 * python3 like console-rules.test.js. Covers what the fetcher asks for and how
 * (the provider rules: a meaningful User-Agent, no cache bypass, the run named
 * exactly), what a reply means, which frame is fetched next, when a layer is in
 * use, the request budget over a simulated 48 hours, eviction, and which frame
 * the endpoint serves. No test here contacts a provider.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG = fileURLToPath(new URL('../../custom_components/lcards/', import.meta.url));
const catalogueDoc = JSON.parse(readFileSync(join(PKG, 'weather_layers/catalogue.json'), 'utf8'));
const python = spawnSync('python3', ['--version']);
const skip = python.status !== 0 && 'python3 not available';
// (CI has no Pillow; Home Assistant ships it)
const pillow = !skip && spawnSync('python3', ['-c', 'import PIL']).status === 0;

/** Run Python with `policy` and `cache` loaded and `data` (JSON) at hand; the script sets `out`. */
function py(body, data = {}) {
    const script = [
        'import json, sys',
        'sys.dont_write_bytecode = True',
        'sys.path.insert(0, sys.argv[1])',
        'from weather_layers import policy, cache',
        'data = json.loads(sys.stdin.read())',
        'out = None',
        body,
        'print(json.dumps(out))',
    ].join('\n');
    const r = spawnSync('python3', ['-c', script, PKG], { input: JSON.stringify(data), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}
/** Call policy functions: steps are [name, ...args]. */
const call = (steps) => py('out = [getattr(policy, name)(*args) for name, *args in data["steps"]]', { steps });
const T = (text) => Date.parse(text) / 1000;

const CAT = 'cat, problems = policy.read_catalogue(data["doc"])';
const feedOf = (id) => `policy.feed_of(cat, policy.empty_settings(), "${id}")`;

test('durations and times', { skip }, () => {
    const out = call([
        ['duration', 'PT6H'], ['duration', 'P1D'], ['duration', 'PT30M'], ['duration', 'P1DT12H'], ['duration', 'P'], ['duration', '6h'], ['duration', null],
        ['parse_time', '2026-12-23T12:00Z'], ['parse_time', '2026-12-23T12:00:00Z'], ['parse_time', '2026-12-23'], ['parse_time', '20261223T1200Z'], ['parse_time', 'latest'], ['parse_time', '2026-13-01T00:00Z'],
        ['iso', T('2026-12-23T12:00:00Z')], ['stamp', T('2026-12-23T12:00:00Z')],
        ['frame_file', T('2026-12-25T12:00:00Z'), T('2026-12-24T00:00:00Z'), 'png', 1024],
        ['parse_frame_file', '20261225T1200Z_r20261224T0000Z@1024.png'], ['parse_frame_file', '../x.png'], ['parse_frame_file', 'index.json'],
    ]);
    assert.deepEqual(out.slice(0, 7), [21600, 86400, 1800, 129600, null, null, null]);
    const noon = T('2026-12-23T12:00:00Z');
    assert.deepEqual(out.slice(7, 13), [noon, noon, T('2026-12-23T00:00:00Z'), noon, null, null]);
    assert.equal(out[13], '2026-12-23T12:00:00Z');
    assert.equal(out[14], '20261223T1200Z');
    assert.equal(out[15], '20261225T1200Z_r20261224T0000Z@1024.png');
    assert.deepEqual(out[16], [T('2026-12-25T12:00:00Z'), T('2026-12-24T00:00:00Z'), 1024, 'png']);
    assert.equal(out[17], null);
    assert.equal(out[18], null);
});

test('the shipped catalogue loads whole; a bad entry is left out and the rest stay', { skip }, () => {
    const bad = structuredClone(catalogueDoc);
    bad.layers.frames = bad.layers.precipitation;                  // a route word
    bad.layers.broken = { name: 'Broken', kind: 'overlay', source: 'nowhere', fetch: {}, time: {} };
    bad.layers.tiles = { ...bad.layers.precipitation, fetch: { type: 'xyz', url: 'https://example.org/{z}/{x}/{y}.png' } };
    const out = py(`${CAT}
bad, bad_problems = policy.read_catalogue(data["bad"])
out = {"layers": sorted(cat["layers"]), "problems": problems, "aliases": cat["aliases"],
       "ids": [policy.layer_id(cat, x) for x in ["clouds", "rain", "radar-north-america", "Rain", "nope", "frames", "../x"]],
       "sources": [f["source"] for f in cat["layers"]["clouds"]["sources"]],
       "default": policy.feed_of(cat, policy.empty_settings(), "clouds")["source"],
       "chosen": policy.feed_of(cat, {"layers": {"clouds": {"source": "cloudy_marble"}}}, "clouds")["source"],
       "bad": sorted(bad["layers"]), "bad_problems": len(bad_problems)}`, { doc: catalogueDoc, bad });
    assert.deepEqual(out.layers, ['air_quality', 'air_temperature', 'cloud_forecast', 'clouds', 'dust', 'fires', 'lightning_canada', 'precipitation', 'precipitation_forecast', 'pressure', 'radar_north_america', 'radar_snow_north_america', 'sea_ice', 'sea_temperature', 'smoke', 'snow', 'true_colour', 'water_vapour', 'wave_height', 'wind']);
    assert.deepEqual(out.problems, []);
    assert.deepEqual(out.aliases, { pollution: 'air_quality', rain: 'precipitation', true_color: 'true_colour', water_vapor: 'water_vapour' });
    assert.deepEqual(out.ids, ['clouds', 'precipitation', 'radar_north_america', 'precipitation', null, null, null]);
    assert.deepEqual(out.sources, ['live_cloud_maps', 'cloudy_marble']);
    assert.equal(out.default, 'live_cloud_maps', 'an opt-in source is never chosen by itself');
    assert.equal(out.chosen, 'cloudy_marble');
    assert.deepEqual(out.bad, out.layers, 'the three bad layers are left out');
    assert.equal(out.bad_problems, 3);
});

test('settings: everything starts off, changes merge, and a key never comes back', { skip }, () => {
    const out = py(`${CAT}
s = policy.read_settings(None, cat)
steps = []
for change in data["changes"]:
    merged, error = policy.merge_settings(s, change, cat)
    steps.append(error)
    if merged is not None:
        s = merged
needs = {**cat, "sources": {**cat["sources"], "nasa_gibs": {**cat["sources"]["nasa_gibs"], "requires_key": True}}}
out = {"empty": policy.read_settings(None, cat), "steps": steps, "settings": s, "masked": policy.masked_settings(s),
       "state": policy.layer_state(cat, s, "precipitation"), "off": policy.layer_state(cat, s, "clouds"),
       "no_key": policy.layer_state(needs, s, "precipitation"),
       "public": policy.public_catalogue(cat, s)["layers"]["precipitation"]["enabled"],
       "redact": policy.redact("status 403 for ?appid=SECRET-123&x=1", ["SECRET-123"]),
       "reread": policy.read_settings({"layers": {"rain": {"enabled": True, "history": "bogus"}, "nope": {"enabled": True}}, "keys": {"eccc": "k", "nope": "k"}, "cache_max_mb": 5}, cat)}`, {
        doc: catalogueDoc,
        changes: [
            { layers: { rain: { enabled: true, history: 'P2D' } } },
            { layers: { clouds: { source: 'cloudy_marble' } } },
            { keys: { eccc: 'SECRET-123' }, cache_max_mb: 250 },
            { layers: { nope: { enabled: true } } },
            { layers: { clouds: { enabled: 'yes' } } },
            { layers: { clouds: { source: 'eccc' } } },
            { cache_max_mb: 1 },
            { other: 1 },
        ],
    });
    assert.deepEqual(out.empty, { layers: {}, keys: {}, cache_max_mb: 500, allow_user_layers: false, allow_local_sources: false, user: { sources: {}, layers: {} }, paused: {}, areas: { feeds: {}, user: { feeds: {}, sources: {} }, entities: {} } });
    assert.deepEqual(out.steps.slice(0, 3), [null, null, null]);
    for (const error of out.steps.slice(3)) assert.equal(typeof error, 'string');
    assert.deepEqual(out.settings.layers, { precipitation: { enabled: true, history: 'P2D' }, clouds: { enabled: false, source: 'cloudy_marble' } });
    assert.deepEqual(out.masked.keys, { eccc: { has_key: true } });
    assert.ok(!JSON.stringify(out.masked).includes('SECRET'), 'a key is never part of what a browser gets');
    assert.deepEqual(out.state, { enabled: true, available: true, source: 'nasa_gibs' });
    assert.equal(out.off.enabled, false);
    assert.equal(out.no_key.available, false, 'a source that needs a key and has none is not available');
    assert.equal(out.public, true);
    assert.equal(out.redact, 'status 403 for ?appid=***&x=1');
    assert.deepEqual(out.reread, { layers: { precipitation: { enabled: true } }, keys: { eccc: 'k' }, cache_max_mb: 10, allow_user_layers: false, allow_local_sources: false, user: { sources: {}, layers: {} }, paused: {}, areas: { feeds: {}, user: { feeds: {}, sources: {} }, entities: {} } });
});

const RADAR_CAPS = '<Layer><Dimension name="time" units="ISO8601" default="2026-12-24T17:36:00Z" nearestValue="0">2026-12-24T14:36:00Z/2026-12-24T17:36:00Z/PT6M</Dimension></Layer>';
/** Four runs kept, each hourly to hour 84 then three-hourly to 240, as the classic global model lists them. */
function gdpsCaps(newestRun, runs = 4) {
    const run = T(newestRun);
    const hours = [...Array(85).keys(), ...Array.from({ length: 52 }, (_, i) => 87 + i * 3)];
    const times = hours.map((h) => new Date((run + h * 3600) * 1000).toISOString().replace('.000Z', 'Z'));
    const first = new Date((run - (runs - 1) * 43200) * 1000).toISOString().replace('.000Z', 'Z');
    return `<Dimension name="time" units="ISO8601" default="${times[6]}" nearestValue="0">${times.join(',')}</Dimension>\n<Dimension name="reference_time" units="ISO8601" default="${newestRun}" multipleValues="1" nearestValue="0">${first}/${newestRun}/PT12H</Dimension>`;
}

test('capabilities: a range and a list of times, the runs kept, and the run that covers a time', { skip }, () => {
    const out = py(`${CAT}
radar = policy.read_capabilities(data["radar"])
gdps = policy.read_capabilities(data["gdps"])
air = ${feedOf('air_temperature')}
now = policy.parse_time("2026-12-24T18:42:00Z")
out = {"radar": [len(radar["times"]), policy.iso(radar["times"][0]), policy.iso(radar["times"][-1]), radar["runs"]],
       "gdps": [len(gdps["times"]), [policy.iso(r) for r in gdps["runs"]], policy.iso(gdps["run"])],
       "runs": [policy.iso(policy.run_for(gdps, policy.parse_time(t))) for t in data["asks"]],
       "newest": policy.iso(policy.newest_time(air, gdps, now)),
       "offered": policy.offered(air, gdps, now),
       "radar_offered": policy.offered(${feedOf('radar_north_america')}, radar, now),
       "junk": policy.read_capabilities("<html>busy</html>"),
       "huge": len(policy.read_dimension("2000-01-01T00:00:00Z/2026-01-01T00:00:00Z/PT1M"))}`, {
        doc: catalogueDoc, radar: RADAR_CAPS, gdps: gdpsCaps('2026-12-24T12:00:00Z'),
        asks: ['2026-12-25T00:00:00Z', '2026-12-24T11:00:00Z', '2026-12-23T01:00:00Z', '2027-01-03T12:00:00Z', '2026-12-28T02:00:00Z', '2026-12-22T00:00:00Z'],
    });
    assert.deepEqual(out.radar, [31, '2026-12-24T14:36:00Z', '2026-12-24T17:36:00Z', []]);
    assert.equal(out.gdps[0], 137);
    assert.deepEqual(out.gdps[1], ['2026-12-23T00:00:00Z', '2026-12-23T12:00:00Z', '2026-12-24T00:00:00Z', '2026-12-24T12:00:00Z']);
    assert.equal(out.gdps[2], '2026-12-24T12:00:00Z');
    assert.deepEqual(out.runs, [
        '2026-12-24T12:00:00Z',  // the newest run covers it
        '2026-12-24T00:00:00Z',  // before the newest run starts: the run before
        '2026-12-23T00:00:00Z',  // only the oldest run reaches back that far
        '2026-12-24T12:00:00Z',  // hour 240 of the newest
        null,                    // past hour 84 the model is three-hourly: 02:00 is in no run
        null,                    // before every run kept
    ]);
    assert.equal(out.newest, '2026-12-24T18:00:00Z', 'a forecast keeps the valid time now, not the end of the run');
    assert.deepEqual(out.offered, { from: '2026-12-23T00:00:00Z', to: '2027-01-03T12:00:00Z', step: 'PT1H' });
    assert.deepEqual(out.radar_offered, { from: '2026-12-24T14:36:00Z', to: '2026-12-24T17:36:00Z', step: 'PT6M' });
    assert.deepEqual(out.junk, { times: [], runs: [], run: null });
    assert.equal(out.huge, 5000, 'an over-long range is cut to its newest times');
});

test('requests: the provider rules hold for every request the fetcher builds', { skip }, () => {
    const out = py(`${CAT}
t, run = policy.parse_time("2026-12-25T00:00:00Z"), policy.parse_time("2026-12-24T12:00:00Z")
reqs = {
  "rain": policy.frame_request(${feedOf('precipitation')}, "2026.12.3", t),
  "air": policy.frame_request(${feedOf('air_temperature')}, "2026.12.3", t, run),
  "radar": policy.frame_request(${feedOf('radar_north_america')}, "2026.12.3", t),
  "clouds": policy.frame_request(${feedOf('clouds')}, "2026.12.3", None, None, '"abc"', "Wed, 23 Dec 2026 12:00:00 GMT"),
  "caps": policy.capabilities_request(${feedOf('air_temperature')}, "2026.12.3"),
  "side": policy.sidecar_request(policy.feed_of(cat, {"layers": {"clouds": {"source": "cloudy_marble"}}}, "clouds"), "2026.12.3"),
  "query_key": policy.frame_request(${feedOf('precipitation')}, "1", t, None, None, None, {"in": "query", "name": "appid"}, "SECRET"),
  "header_key": policy.frame_request(${feedOf('precipitation')}, "1", t, None, None, None, {"in": "header", "name": "X-Key"}, "SECRET"),
}
out = {"reqs": reqs, "no_caps": policy.capabilities_request(${feedOf('precipitation')}, "1"), "no_side": policy.sidecar_request(${feedOf('clouds')}, "1"),
       "host": policy.host_of(reqs["air"]["url"])}`, { doc: catalogueDoc });
    const { reqs } = out;
    for (const [name, r] of Object.entries(reqs)) {
        assert.match(r.headers['User-Agent'], /^LCARdS\/[\d.]+ \(\+https:\/\/lcards\.unimatrix01\.ca\)$/, `${name}: a meaningful User-Agent`);
        const sent = JSON.stringify(r).toLowerCase();
        assert.ok(!('cache-control' in Object.fromEntries(Object.keys(r.headers).map((k) => [k.toLowerCase(), 1]))), `${name}: no Cache-Control`);
        assert.ok(!sent.includes('no-cache') && !sent.includes('pragma'), `${name}: never bypasses a provider's cache`);
        for (const key of Object.keys(r.params)) assert.ok(!/^(_|t|ts|cb|rand|nocache|bust)$/i.test(key), `${name}: no cache-busting value (${key})`);
        assert.ok(![r.url, ...Object.values(r.params)].some((v) => String(v).includes('{')), `${name}: every token is filled`);
    }
    // WMS 1.1.1 and 1.3.0 name the reference system differently and order the box differently
    assert.equal(reqs.rain.params.VERSION, '1.1.1');
    assert.equal(reqs.rain.params.SRS, 'EPSG:4326');
    assert.equal(reqs.rain.params.BBOX, '-180,-90,180,90');
    assert.equal(reqs.rain.params.CRS, undefined);
    assert.equal(reqs.air.params.VERSION, '1.3.0');
    assert.equal(reqs.air.params.CRS, 'EPSG:4326');
    assert.equal(reqs.air.params.BBOX, '-90,-180,90,180');
    assert.equal(reqs.air.params.TIME, '2026-12-25T00:00:00Z');
    // the server ignores a misspelt run parameter without an error, so the name is asserted exactly
    assert.equal(reqs.air.params.DIM_REFERENCE_TIME, '2026-12-24T12:00:00Z');
    assert.deepEqual([reqs.air.params.WIDTH, reqs.air.params.HEIGHT, reqs.air.params.FORMAT, reqs.air.params.TRANSPARENT], ['2048', '1024', 'image/png', 'TRUE']);
    assert.equal(reqs.radar.params.LAYERS, 'RADAR_1KM_RRAI');
    // a feed with extent: coverage is asked for its box alone (1.3.0: south, west, north, east), at its own size
    assert.equal(reqs.radar.params.BBOX, '16.93,-170.32,67.19,-50');
    assert.deepEqual([reqs.radar.params.WIDTH, reqs.radar.params.HEIGHT], ['4096', '1711']);
    // a newest-only picture is asked for conditionally
    assert.deepEqual(reqs.clouds.params, {});
    assert.equal(reqs.clouds.headers['If-None-Match'], '"abc"');
    assert.equal(reqs.clouds.headers['If-Modified-Since'], 'Wed, 23 Dec 2026 12:00:00 GMT');
    // the per-layer capabilities request, which the provider asks for in place of the full document
    assert.deepEqual(reqs.caps.params, { service: 'WMS', version: '1.3.0', request: 'GetCapabilities', layer: 'GDPS_15km_AirTemp_2m' });
    assert.equal(reqs.side.url, 'https://clouds.duotronic.dev/images/layers.json');
    assert.equal(out.no_caps, null);
    assert.equal(out.no_side, null);
    // a key is placed when the request is built, never part of a template
    assert.equal(reqs.query_key.params.appid, 'SECRET');
    assert.equal(reqs.header_key.headers['X-Key'], 'SECRET');
    assert.ok(!reqs.header_key.url.includes('SECRET') && !JSON.stringify(reqs.header_key.params).includes('SECRET'));
    assert.equal(out.host, 'geo.weather.gc.ca');
});

test('a picture of a box: the extent is the coverage, kept with each frame and sent as a header', { skip }, () => {
    const out = py(`${CAT}
radar = ${feedOf('radar_north_america')}
old = dict(radar, fetch=dict(radar["fetch"], version="1.1.1"))
def problem(**over):
    doc = json.loads(json.dumps(data["doc"]))
    doc["layers"]["radar_north_america"].update(over)
    return [p for p in policy.read_catalogue(doc)[1]]
frame = policy.frame_record(100.0, None, "observed", 200.0, 5, "png", False, None, policy.extent_of(radar))
out = {"extent": policy.extent_of(radar), "global": policy.extent_of(${feedOf('clouds')}),
       "old_box": policy.frame_request(old, "1", 0.0)["params"]["BBOX"],
       "frame": frame, "public": policy.public_frame(frame), "plain": policy.public_frame(policy.frame_record(100.0, None, "observed", 200.0, 5, "png")),
       "header": policy.extent_text(frame["extent"]), "no_header": policy.extent_text(None),
       "no_box": problem(coverage="global"), "across": problem(coverage=[170, 0, -170, 10]), "word": problem(extent="box"),
       "sizes": list(policy.SIZES)}`, { doc: catalogueDoc });
    assert.deepEqual(out.extent, [-170.32, 16.93, -50, 67.19]);
    assert.equal(out.global, null, 'a layer of the globe has no extent');
    assert.equal(out.old_box, '-170.32,16.93,-50,67.19', 'WMS 1.1.1 orders the box west, south, east, north');
    assert.deepEqual(out.frame.extent, [-170.32, 16.93, -50, 67.19]);
    assert.deepEqual(out.public.extent, [-170.32, 16.93, -50, 67.19]);
    assert.ok(!('extent' in out.plain), 'a frame of the globe lists no extent');
    assert.equal(out.header, '-170.32,16.93,-50,67.19');
    assert.equal(out.no_header, null);
    assert.match(out.no_box.join(), /extent: coverage needs a coverage box/);
    assert.match(out.across.join(), /extent: coverage needs a coverage box/, 'a box across 180 degrees is refused');
    assert.match(out.word.join(), /extent must be global or coverage/);
    assert.ok(out.sizes.includes(2048), 'a 4096 picture can be asked for at 2048');
});

test('replies: only a picture is a frame, whatever the status says', { skip }, () => {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0];
    const xml = '<?xml version="1.0"?><ServiceExceptionReport><ServiceException code="NoMatch">msWMSLoadGetMapParams(): no match</ServiceException></ServiceExceptionReport>';
    const other = '<ServiceExceptionReport><ServiceException>Layer not available</ServiceException></ServiceExceptionReport>';
    const out = py(`
b = lambda v: bytes(v) if isinstance(v, list) else v.encode()
out = [policy.classify_reply(s, ct, b(body)) for s, ct, body in data["cases"]]
out.append([policy.max_age("public, max-age=7200"), policy.max_age("no-store"), policy.max_age(None)])`, {
        cases: [[200, 'image/png', png], [200, 'text/xml', xml], [200, 'text/xml', other], [304, null, ''], [503, 'text/html', '<html>'], [200, 'image/png', '<html>not really</html>'], [200, 'image/jpeg', [0xff, 0xd8, 0xff, 0xe0]]],
    });
    assert.deepEqual(out[0], ['frame', 'png']);
    assert.equal(out[1][0], 'nomatch', 'status 200 with an XML NoMatch is not a frame');
    assert.deepEqual(out[2], ['error', 'Layer not available']);
    assert.deepEqual(out[3], ['unchanged', '']);
    assert.deepEqual(out[4], ['error', 'status 503']);
    assert.equal(out[5][0], 'error', 'a reply that only claims to be a picture');
    assert.deepEqual(out[6], ['frame', 'jpg']);
    assert.deepEqual(out[7], [7200, null, null]);
});

test('which frame is fetched next: the newest first, then one older frame a cycle', { skip }, () => {
    const out = py(`${CAT}
now = policy.parse_time("2026-12-24T18:10:00Z")
rain = ${feedOf('precipitation')}
wanted = policy.wanted_times(rain, None, None, now)
coarse = policy.wanted_times(rain, {"history": "P1D", "history_step": "PT3H"}, None, now)
radar = ${feedOf('radar_north_america')}
rcaps = policy.read_capabilities(data["radar"])
rwanted = policy.wanted_times(radar, None, rcaps, now)
frames = []
order = []
for _ in range(4):
    t = policy.next_fetch(wanted, frames)
    order.append(policy.iso(t))
    frames.append({"time": t})
air = ${feedOf('air_temperature')}
out = {"newest": policy.iso(wanted[0]), "count": len(wanted), "oldest": policy.iso(wanted[-1]), "order": order,
       "coarse": [policy.iso(t) for t in coarse],
       "radar": [len(rwanted), policy.iso(rwanted[0]), policy.iso(rwanted[-1])],
       "skip": policy.iso(policy.next_fetch(wanted, [], {wanted[0]: 1})),
       "all": policy.next_fetch(wanted, [{"time": t} for t in wanted]),
       "air": [policy.iso(t) for t in policy.wanted_times(air, None, policy.read_capabilities(data["gdps"]), now)],
       "clouds": policy.wanted_times(${feedOf('clouds')}, None, None, now)}`, { doc: catalogueDoc, radar: RADAR_CAPS, gdps: gdpsCaps('2026-12-24T12:00:00Z') });
    // half-hourly, eight hours behind: 18:10 less 8 h is 10:10, so 10:00
    assert.equal(out.newest, '2026-12-24T10:00:00Z');
    assert.equal(out.count, 49, 'a day of half-hourly frames and the newest');
    assert.equal(out.oldest, '2026-12-23T10:00:00Z');
    assert.deepEqual(out.order, ['2026-12-24T10:00:00Z', '2026-12-24T09:30:00Z', '2026-12-24T09:00:00Z', '2026-12-24T08:30:00Z']);
    assert.deepEqual(out.coarse, ['2026-12-24T10:00:00Z', '2026-12-24T09:00:00Z', '2026-12-24T06:00:00Z', '2026-12-24T03:00:00Z', '2026-12-24T00:00:00Z', '2026-12-23T21:00:00Z', '2026-12-23T18:00:00Z', '2026-12-23T15:00:00Z', '2026-12-23T12:00:00Z']);
    assert.deepEqual(out.radar, [31, '2026-12-24T17:36:00Z', '2026-12-24T14:36:00Z'], 'the radar keeps what its source lists');
    assert.equal(out.skip, '2026-12-24T09:30:00Z', 'a time not published yet is passed over this cycle');
    assert.equal(out.all, null);
    assert.deepEqual(out.air, ['2026-12-24T18:00:00Z'], 'a forecast fetches the valid time now; the future only on demand');
    assert.deepEqual(out.clouds, []);
});

test('a day\'s picture fills in: an unfinished frame is fetched again, in turns with the history, until it was taken after its day', { skip }, () => {
    const out = py(`${CAT}
fires = ${feedOf('fires')}
H = 3600.0
day = policy.parse_time("2026-12-26T00:00:00Z")
def at(text): return policy.parse_time(text)
def rule(now): return policy.renew_rule(fires, now)
def have(*pairs): return [{"time": t, "fetched": f} for t, f in pairs]
early = at("2026-12-26T02:00:00Z")
noon = at("2026-12-26T12:10:00Z")
wanted = policy.wanted_times(fires, None, None, noon)
out = {
  "request": policy.frame_request(fires, "1", day)["params"]["LAYERS"],
  "rule": rule(noon),
  # the newest frame asked for: yesterday until three hours into the day, then today
  "newest": [policy.iso(policy.wanted_times(fires, None, None, early)[0]), policy.iso(wanted[0])],
  "none": policy.iso(policy.next_fetch(wanted, [], (), rule(noon))),
  # today was taken at 06:10; at 12:10 a refresh has passed
  "full": policy.iso(policy.next_fetch(wanted, have(*[(t, t + 30 * H) for t in wanted[1:]], (wanted[0], at("2026-12-26T06:10:00Z"))), (), rule(noon))),
  "fresh": policy.next_fetch(wanted, have(*[(t, t + 30 * H) for t in wanted[1:]], (wanted[0], at("2026-12-26T11:00:00Z"))), (), rule(noon)),
  # history to fill: an older frame goes first after one refresh, today again after two
  "turn_history": policy.iso(policy.next_fetch(wanted, have((wanted[0], at("2026-12-26T06:10:00Z"))), (), rule(noon))),
  "turn_today": policy.iso(policy.next_fetch(wanted, have((wanted[0], at("2026-12-26T00:30:00Z"))), (), rule(noon))),
  # yesterday, taken during its day, is renewed until it was taken six hours after its end; then it stands
  "yesterday": policy.iso(policy.next_fetch(wanted[1:], have(*[(t, t + 30 * H) for t in wanted[2:]], (wanted[1], wanted[1] + 20 * H)), (), rule(noon))),
  "settled": policy.next_fetch(wanted[1:], have(*[(t, t + 30 * H) for t in wanted[1:]]), (), rule(noon)),
  # a newer frame that is missing always goes before a renewal
  "newer_first": policy.iso(policy.next_fetch(wanted, have((wanted[1], wanted[1] + 2 * H)), (), rule(noon))),
  # a time that is skipped (empty, not published yet) is not renewed either
  "skipped": policy.next_fetch(wanted[:1], have((wanted[0], at("2026-12-26T00:30:00Z"))), {wanted[0]: 1}, rule(noon)),
  # a feed without renew, and one that is not dated: no rule, and frames it has are never asked for again
  "no_rule": [policy.renew_rule(${feedOf('precipitation')}, noon), policy.renew_rule(${feedOf('clouds')}, noon)],
  "plain": policy.next_fetch(wanted[:1], have((wanted[0], at("2026-12-26T00:30:00Z")))),
}`, { doc: catalogueDoc });
    // both satellites in one request
    assert.equal(out.request, 'VIIRS_NOAA20_Thermal_Anomalies_375m_All,VIIRS_NOAA21_Thermal_Anomalies_375m_All');
    assert.deepEqual(out.rule, { now: T('2026-12-26T12:10:00Z'), refresh: 21600, until: 86400 + 6 * 3600 });
    assert.deepEqual(out.newest, ['2026-12-25T00:00:00Z', '2026-12-26T00:00:00Z']);
    assert.equal(out.none, '2026-12-26T00:00:00Z');
    assert.equal(out.full, '2026-12-26T00:00:00Z');
    assert.equal(out.fresh, null, 'taken less than a refresh ago: it waits');
    assert.equal(out.turn_history, '2026-12-25T00:00:00Z');
    assert.equal(out.turn_today, '2026-12-26T00:00:00Z');
    assert.equal(out.yesterday, '2026-12-25T00:00:00Z');
    assert.equal(out.settled, null);
    assert.equal(out.newer_first, '2026-12-26T00:00:00Z');
    assert.equal(out.skipped, null);
    assert.deepEqual(out.no_rule, [null, null]);
    assert.equal(out.plain, null);
});

test('in use, the schedule and the back-off', { skip }, () => {
    const out = call([
        ['in_use', true, null, null, 1000, 1800],
        ['in_use', false, null, null, 1000, 1800],
        ['in_use', false, 500, null, 1000, 1800],          // released 500 s ago: still in the grace
        ['in_use', false, 300, null, 1000, 1800],          // released 700 s ago
        ['in_use', false, null, 1000, 1000 + 86399, 1800], // asked for through the endpoint within a day
        ['in_use', false, null, 1000, 1000 + 86401, 1800],
        ['in_use', false, null, 1000, 1000 + 86401, 43200], // or within three of its steps, if longer
        ['next_check', 1000, 3600, 0], ['next_check', 1000, 3600, 1], ['next_check', 1000, 3600, 7],
        ['retry_delay', 1], ['retry_delay', 2], ['retry_delay', 3], ['retry_delay', 7], ['retry_delay', 50],
    ]);
    assert.deepEqual(out.slice(0, 7), [true, false, true, false, true, false, true]);
    assert.deepEqual(out.slice(7, 10), [4600, 4960, 4960]);
    assert.deepEqual(out.slice(10), [60, 120, 240, 3600, 3600]);
});

test('the request budget over 48 hours: every host stays far inside its limit', { skip }, () => {
    // Every built-in layer in use for two days, each checked every refresh seconds: a capabilities
    // request where the source lists its times, and one frame when one is missing.
    const out = py(`${CAT}
start = policy.parse_time("2026-12-24T00:00:00Z")
settings = policy.empty_settings()
sent, counts, refused = {}, {}, 0
state = {lid: {"next": start, "frames": []} for lid in cat["layers"]}
alerts = {"next": start, "checks": [], "url": cat["areas"]["alerts_canada"]["url"]}
def spend(url, now):
    global refused
    host = policy.host_of(url)
    ok, kept = policy.budget_allows(sent.get(host, []), now)
    sent[host] = kept
    if ok:
        counts[host] = counts.get(host, 0) + 1
    else:
        refused += 1
    return ok
peak = 0
for tick in range(0, 48 * 3600, 15):
    now = start + tick
    for lid in cat["layers"]:
        st = state[lid]
        if st["next"] > now:
            continue
        feed = policy.feed_of(cat, settings, lid)
        st["next"] = policy.next_check(now, feed["refresh"], 0.5)
        caps = None
        creq = policy.capabilities_request(feed, "1")
        if creq is not None:
            if not spend(creq["url"], now):
                continue
            step = policy.duration(feed["time"]["step"])
            newest = policy.floor_to(now - 180, step)
            if feed["time"]["mode"] == "forecast":
                run = policy.floor_to(now - 6.5 * 3600, 43200)
                caps = {"times": [run + h * 3600 for h in range(0, 85)], "runs": [run - 43200 * i for i in range(3, -1, -1)], "run": run}
            else:
                caps = {"times": [newest - step * i for i in range(30, -1, -1)], "runs": [], "run": None}
        if feed["time"]["mode"] == "latest":
            spend(feed["fetch"]["url"], now)
            continue
        target = policy.next_fetch(policy.wanted_times(feed, None, caps, now), st["frames"])
        if target is not None and spend(feed["fetch"]["url"], now):
            st["frames"].append({"time": target})
    # the alerts feed beside them, checked as often as an administrator can choose
    if alerts["next"] <= now:
        alerts["next"] = policy.next_check(now, 300, 0.5)
        host = policy.host_of(alerts["url"])
        ok, alerts["checks"], sent[host] = policy.alert_allows(alerts["checks"], sent.get(host, []), now)
        if ok:
            counts[host] = counts.get(host, 0) + 1
        else:
            refused += 1
    peak = max(peak, max((sum(1 for t in times if now - t < 60) for times in sent.values()), default=0))
ok, kept = policy.budget_allows([100.0 + i for i in range(30)], 120.0)
day_ok, _ = policy.budget_allows([i * 40.0 for i in range(2000)], 2000 * 40.0)
out = {"counts": counts, "refused": refused, "peak": peak, "minute": ok, "day": day_ok, "after": policy.budget_allows([100.0 + i for i in range(30)], 200.0)[0]}`, { doc: catalogueDoc });
    const perDay = Object.fromEntries(Object.entries(out.counts).map(([host, n]) => [host, n / 2]));
    assert.equal(out.refused, 0, 'the schedule never reaches the budget');
    // (all ten Canadian layers shown all day, both radars and lightning included: under the integration's own 2,000 a day,
    // and about one sixtieth of the 86,400 the service asks to be told about)
    assert.ok(perDay['geo.weather.gc.ca'] < 1600, `Environment and Climate Change Canada: ${perDay['geo.weather.gc.ca']} requests a day, against its 86,400`);
    assert.ok(perDay['gibs.earthdata.nasa.gov'] <= 100, `NASA GIBS: ${perDay['gibs.earthdata.nasa.gov']} a day`);
    assert.ok(perDay['clouds.matteason.co.uk'] <= 9, `Live cloud maps: ${perDay['clouds.matteason.co.uk']} a day`);
    // (Cloudy Marble's four own layers: a picture and its times file at each check; its clouds stay a choice and are not asked for)
    assert.ok(perDay['clouds.duotronic.dev'] <= 48, `Cloudy Marble: ${perDay['clouds.duotronic.dev']} a day`);
    assert.ok(perDay['api.weather.gc.ca'] >= 270 && perDay['api.weather.gc.ca'] <= 290, `Canadian alerts, every 5 minutes: ${perDay['api.weather.gc.ca']} a day`);
    // (the busiest minute is the first, when every layer is switched on at once: a times list and a picture for each of the ten Canadian layers)
    assert.ok(out.peak <= 24, `at most ${out.peak} requests to one host in any minute, under the 30 allowed`);
    assert.equal(out.minute, false, 'the 31st request in a minute waits');
    assert.equal(out.day, false, 'the 2001st request in a day waits');
    assert.equal(out.after, true);
});

test('alert checks go first: a spent budget does not hold them back, pictures wait for them, and they have a ceiling', { skip }, () => {
    const out = py(`
now = 1000000.0
# pictures have used up the day at a host that serves alerts too
full = [now - 86000 + i * 40 for i in range(2000)]
picture = policy.budget_allows(full, now)[0]
ok, checks, sent = policy.alert_allows([], full, now)
# one place left: the alert takes it, and the picture waits
one_left = full[1:]
_, _, after = policy.alert_allows([], one_left, now)
beside = [policy.budget_allows(one_left, now)[0], policy.budget_allows(after, now)[0]]
# a feed that is asked for without end stops at the ceiling, and starts again a day later
checks, refused = [], 0
for i in range(1000):
    allowed, checks, _ = policy.alert_allows(checks, [], now + i)
    refused += not allowed
out = [picture, ok, len(sent), beside, len(checks), refused, policy.alert_allows(checks, [], now + 86400 + 999)[0]]`);
    assert.deepEqual(out, [false, true, 2001, [true, false], 600, 400, true]);
});

test('a development catalogue may raise the daily limits, and only it: the shipped one names none', { skip }, () => {
    const out = py(`
shipped = policy.limits({})
dev = policy.dev_limits({"alert_checks_per_day": 3000, "requests_per_day": "9000", "cache_max_mb": 5, "other": 1})
out = [dev, policy.dev_limits(None), policy.dev_limits({"requests_per_day": 0, "alert_checks_per_day": True}),
       [shipped["requests_per_day"], shipped["alert_checks_per_day"]], policy.limits({}, dev)["alert_checks_per_day"], policy.limits({}, dev)["requests_per_day"]]`);
    assert.deepEqual(out, [{ alert_checks_per_day: 3000 }, {}, {}, [2000, 600], 3000, 2000]);
    assert.equal(catalogueDoc.limits, undefined);
});

test('what a feed holds when full: its history by its step, a forecast\'s time ahead too; and the limits, as the page shows them', { skip }, () => {
    const out = py(`${CAT}
def need(lid, entry=None):
    return policy.frames_needed(policy.feed_of(cat, policy.empty_settings(), lid), entry)
feeds = {lid: policy.feed_of(cat, policy.empty_settings(), lid) for lid in ("clouds", "radar_north_america", "air_temperature")}
out = {"need": {lid: need(lid) for lid in feeds}, "longer": need("radar_north_america", {"history": "PT6H"}), "none": need("radar_north_america", {"history": "PT0S"}),
       "steps": {lid: [f["time"].get("step"), f.get("history"), f["time"].get("future"), f.get("history_step")] for lid, f in feeds.items()},
       "listed": policy.frames_needed(feeds["air_temperature"], None, 136),
       "limits": policy.limits({"cache_max_mb": 250}), "default": policy.limits({})["cache_max_mb"]}`, { doc: catalogueDoc });
    const seconds = (iso) => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(iso ?? '') ?? []; return (Number(m[1] ?? 0) * 86400) + (Number(m[2] ?? 0) * 3600) + (Number(m[3] ?? 0) * 60); };
    for (const [lid, [step, history, future, kept]] of Object.entries(out.steps)) {
        // (older pictures are kept at history_step where a feed has one)
        const expected = 1 + Math.floor(seconds(history) / Math.max(seconds(kept), seconds(step))) + (lid === 'air_temperature' ? Math.floor(seconds(future) / seconds(step)) : 0);
        assert.equal(out.need[lid], expected, `${lid}: ${step} over ${history}${future ? ` and ${future} ahead` : ''}`);
    }
    assert.ok(out.need.air_temperature > out.need.clouds);
    // a source that lists its times ahead is counted by them (hourly at first, then coarser), not by its step
    assert.equal(out.listed, out.need.air_temperature - Math.floor(seconds(out.steps.air_temperature[2]) / seconds(out.steps.air_temperature[0])) + 136);
    assert.equal(out.longer, out.need.radar_north_america, 'a longer history than the source keeps holds no more than the source has');
    assert.equal(out.none, 1, 'with no history: the newest picture');
    assert.deepEqual(out.limits, { requests_per_day: 2000, requests_per_minute: 30, alert_checks_per_day: 600, at_once: 2, user_frames_per_hour: 60, user_requests_per_hour: 1000, user_min_refresh: 300, tiles_per_frame: 64, picture_bytes: 20 * 1024 * 1024, cache_max_mb: 250 });
    assert.equal(out.default, 500);
});

test('eviction: history first, then the oldest across layers, never the newest of a layer in use', { skip }, () => {
    const now = T('2026-12-24T12:00:00Z');
    const frames = (hours, bytes) => hours.map((h) => ({ time: now - h * 3600, run: null, bytes }));
    const out = py(`
drops = policy.evict(data["feeds"], data["cap"], data["now"])
out = sorted([[k, (data["now"] - t) / 3600] for k, t, r in drops])
`, {
        now, cap: 5_000_000,
        feeds: [
            // a day of history: the 30 hour old frame goes
            { key: 'rain', in_use: true, history: 86400, keep: 1800, step: 1800, frames: frames([0, 1, 2, 30], 1_000_000) },
            // kept three-hourly once not recent: 4.5 h is off the spacing, 1 h is within one kept step of the newest
            { key: 'coarse', in_use: true, history: 86400, keep: 10800, step: 1800, frames: frames([0, 1, 4.5, 6, 9], 100_000) },
            // not in use and big: over the cap its frames go, oldest first, even its newest
            { key: 'idle', in_use: false, history: 864000, keep: 3600, step: 3600, frames: frames([50, 60], 2_000_000) },
        ],
    });
    assert.deepEqual(out, [['coarse', 4.5], ['idle', 50], ['idle', 60], ['rain', 30]]);
    const pinned = py('out = policy.evict(data["feeds"], 1, data["now"])', { now, feeds: [{ key: 'a', in_use: true, history: 86400, keep: 60, step: 60, frames: frames([0, 1], 9_000_000) }] });
    assert.deepEqual(pinned.map((d) => (now - d[1]) / 3600), [1], 'the newest frame of a layer in use stays, even over the cap');
});

test('eviction: a forecast\'s frames ahead of now are kept, and over the cap the frames furthest from now go first', { skip }, () => {
    const now = T('2026-12-25T02:30:00Z');
    const at = (iso, bytes = 1_800_000) => ({ time: T(iso), run: T('2026-12-24T12:00:00Z'), bytes });
    // hourly frames kept three-hourly once past: a display played the timeline ahead
    const air = { key: 'air', in_use: true, history: 3 * 86400, keep: 10800, step: 3600, frames: [
        at('2026-12-24T19:00:00Z'), at('2026-12-24T21:00:00Z'), at('2026-12-25T01:00:00Z'), at('2026-12-25T02:00:00Z'),
        at('2026-12-25T03:00:00Z'), at('2026-12-25T04:00:00Z'), at('2026-12-25T05:00:00Z'), at('2026-12-26T11:00:00Z'), at('2026-12-28T00:00:00Z'),
    ] };
    const hours = (drops) => drops.map(([, t]) => new Date(t * 1000).toISOString().slice(5, 13)).sort();
    const roomy = py('out = policy.evict(data["feeds"], data["cap"], data["now"])', { now, cap: 500_000_000, feeds: [air] });
    // only the frame off the three hour spacing and more than three hours in the past goes (19:00); 21:00 is on it,
    // 01:00 and 02:00 are recent, and nothing ahead of now is thinned
    assert.deepEqual(hours(roomy), ['12-24T19']);
    // over the cap (room for four frames): the furthest from now go, ahead and behind alike; the frame for now stays
    const tight = py('out = policy.evict(data["feeds"], data["cap"], data["now"])', { now, cap: 4 * 1_800_000, feeds: [air] });
    assert.deepEqual(hours(tight), ['12-24T19', '12-24T21', '12-25T01', '12-25T05', '12-26T11']);
    // (the newest of a feed in use is never dropped, so 28 December stays although it is the furthest)
    assert.ok(!hours(tight).includes('12-25T02'), 'the frame a display shows now');
});

test('the frame the endpoint serves: that time, or the nearest earlier one within max_gap', { skip }, () => {
    const noon = T('2026-12-24T12:00:00Z');
    const frames = [0, 1800, 3600].map((s) => ({ time: noon + s, empty: false })).concat([{ time: noon + 5400, empty: true }]);
    const out = py(`${CAT}
f = data["frames"]; noon = data["noon"]
pick = lambda t, gap: (policy.choose_frame(f, t, gap) or {}).get("time")
rain = ${feedOf('precipitation')}
now = policy.parse_time("2026-12-24T22:00:00Z")
policy._offsets = lambda _caps: [h * 3600 for h in range(48)]
caps = {"times": [noon], "runs": [noon]}
out = {"exact": pick(noon + 1800, 3600), "between": pick(noon + 2000, 3600), "empty": pick(noon + 5400, 3600), "late": pick(noon + 9000, 3600),
       "before": pick(noon - 60, 3600), "newest": pick(None, 3600), "none": policy.choose_frame([], None, None),
       "nearest": policy.nearest_frame(f, noon - 999)["time"],
       "nearer": [policy.iso(policy.nearer_hour(${feedOf('air_temperature')}, caps, [{"time": noon}] + extra, {"time": noon}, noon + ahead, now)) for ahead, extra in [(9200, []), (3000, []), (9200, [{"time": noon + 7200, "empty": True}])]],
       "nearer_past": policy.nearer_hour(rain, None, f, f[0], noon + 9000, now),
       "gaps": [policy.max_gap_of(rain), policy.max_gap_of(${feedOf('clouds')}), policy.max_gap_of(${feedOf('air_temperature')})],
       "snap": [policy.iso(policy.snap(rain, None, policy.parse_time(t), now)) for t in ["2026-12-24T13:10:00Z", "2026-12-24T21:00:00Z", "2026-12-20T00:00:00Z"]],
       "public": policy.public_frame(policy.frame_record(noon, None, "observed", noon + 60, 1234, "png")),
       "stale": policy.stale_after(rain)}`, { doc: catalogueDoc, frames, noon });
    assert.equal(out.exact, noon + 1800);
    assert.equal(out.between, noon + 1800);
    assert.equal(out.empty, noon + 3600, 'an empty frame is never chosen');
    assert.equal(out.late, null, 'nothing within max_gap');
    assert.equal(out.before, null);
    assert.equal(out.newest, noon + 3600);
    assert.equal(out.none, null);
    assert.equal(out.nearest, noon);
    // a forecast has every hour: with one two hours old in the cache the nearer one is fetched as well (once: an empty one counts), a radar's or a satellite's is not
    assert.deepEqual([out.nearer, out.nearer_past], [[new Date((noon + 7200) * 1000).toISOString().replace('.000', ''), null, null], null]);
    assert.deepEqual(out.gaps, [3600, null, 10800], 'a newest-only source has no gap limit');
    // 13:10 snaps to 13:00; 21:00 is newer than the source has (14:00, eight hours behind); four days back is past its reach
    assert.deepEqual(out.snap, ['2026-12-24T13:00:00Z', null, null]);
    assert.deepEqual(out.public, { time: '2026-12-24T12:00:00Z', run: null, basis: 'observed', fetched: '2026-12-24T12:01:00Z', bytes: 1234, empty: false });
    assert.equal(out.stale, 2 * 1800 + 8 * 3600);
});

test('a restart loses nothing of a frame: every field stored is read back, its box included', { skip }, () => {
    const root = mkdtempSync(join(tmpdir(), 'lcards-weather-'));
    try {
        const out = py(`
folder = cache.feed_dir(data["root"], "radar_north_america", "eccc")
index = cache.empty_index()
box = [-170.32, 16.93, -50.0, 67.19]
png = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
t = policy.parse_time("2026-12-26T12:00:00Z")
cache.store_frame(folder, index, policy.frame_record(t, t - 43200, "observed", 5.0, len(png), "png", False, '"tag"', box), png)
cache.store_frame(folder, index, policy.frame_record(t + 360, None, "observed", 6.0, len(png), "png"), png)
again = cache.read_all(data["root"])[("radar_north_america", "eccc")]
# (a box that is not one, in a damaged index, is left out)
raw = json.load(open(folder + "/index.json"))
raw["frames"][0]["extent"] = [1, "x", 3]
json.dump(raw, open(folder + "/index.json", "w"))
out = {"stored": index["frames"], "read": again["frames"], "bad": cache.read_index(folder)["frames"][0].get("extent"), "header": policy.extent_text(again["frames"][0].get("extent"))}`, { root });
        // the whole record: the next field added to a frame cannot be lost the same way
        assert.deepEqual(out.read, out.stored);
        assert.equal(out.header, '-170.32,16.93,-50,67.19');
        assert.equal(out.bad, null);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('a frame ahead of now from an older run is replaced by the newest run that covers it; the past keeps its own', { skip }, () => {
    const out = py(`${CAT}
air, rain = ${feedOf('air_temperature')}, ${feedOf('precipitation')}
H = 3600
new = policy.parse_time("2026-12-26T00:00:00Z")
old = new - 12 * H
now = new + 6 * H
caps = {"times": [new + h * H for h in range(0, 49)], "runs": [old - 12 * H, old, new], "run": new}
frame = lambda h, run: {"time": now + h * H, "run": run}
out = [policy.newer_run(air, caps, frame(24, old), now), policy.newer_run(air, caps, frame(24, new), now), policy.newer_run(air, caps, frame(-3, old), now),
       policy.newer_run(air, caps, frame(60, old), now), policy.newer_run(air, None, frame(24, old), now), policy.newer_run(rain, caps, frame(24, None), now), policy.newer_run(air, caps, frame(24, new + 12 * H), now)]
out = [out, new]`, { doc: catalogueDoc });
    const [runs, newest] = out;
    assert.deepEqual(runs, [newest, null, null, null, null, null, null]);
});

test('a newest-only picture takes its time as the catalogue says', { skip }, () => {
    const out = py(`${CAT}
now = policy.parse_time("2026-12-24T12:00:30Z")
live = ${feedOf('clouds')}
marble = policy.feed_of(cat, {"layers": {"clouds": {"source": "cloudy_marble"}}}, "clouds")
out = [policy.frame_time(live, now), policy.frame_time(marble, now, None, {"time": "2026-12-24T09:00:00Z"}), policy.frame_time(marble, now, None, {"other": 1})]`, { doc: catalogueDoc });
    assert.deepEqual(out[0], [T('2026-12-24T12:00:00Z'), 'fetched'], 'no time from the source: the fetch time, shown as RECEIVED');
    assert.deepEqual(out[1], [T('2026-12-24T09:00:00Z'), 'observed']);
    assert.deepEqual(out[2], [T('2026-12-24T12:00:00Z'), 'fetched'], 'a time file without the field falls back to the fetch time');
});

test('the cache: frames and an index on disk, rebuilt from the file names, cleared whole', { skip }, () => {
    const root = mkdtempSync(join(tmpdir(), 'lcards-weather-'));
    try {
        const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3];
        const out = py(`
import os
root = data["root"]
folder = cache.feed_dir(root, "air_temperature", "eccc")
t, run = policy.parse_time("2026-12-25T12:00:00Z"), policy.parse_time("2026-12-24T00:00:00Z")
index = cache.empty_index()
png = bytes(data["png"])
cache.store_frame(folder, index, policy.frame_record(t, run, "valid", 1.0, len(png), "png"), png)
cache.store_frame(folder, index, policy.frame_record(t + 3600, run, "valid", 2.0, 0, "png", True), None)
names = sorted(os.listdir(folder))
# a newer run replaces the frame of the same valid time
cache.store_frame(folder, index, policy.frame_record(t, run + 43200, "valid", 3.0, len(png), "png"), png)
replaced = sorted(os.listdir(folder))
reread = cache.read_index(folder)
seen = [[f["time"] == t, f["run"], f["empty"]] for f in reread["frames"]]
os.remove(os.path.join(folder, "index.json"))
rebuilt = cache.read_index(folder)
body = cache.read_frame(folder, reread["frames"][0])
all_ = cache.read_all(root)
cache.drop_frames(folder, reread, [(t, run + 43200)])
after_drop = sorted(os.listdir(folder))
cache.store_frame(folder, reread, policy.frame_record(t, None, "valid", 1.0, len(png), "png"), png)
cache.clear(folder)
out = {"names": names, "replaced": replaced, "frames": seen,
       "rebuilt": [[f["time"], f["run"], f["bytes"]] for f in rebuilt["frames"]], "body": list(body), "keys": [list(k) for k in all_],
       "after_drop": after_drop, "cleared": sorted(os.listdir(folder)), "inspect": [cache.inspect(png), cache.inspect(b"<xml/>")],
       "bad": [cache.feed_dir(root, "../etc", "x"), cache.feed_dir(root, "clouds", "a/b")], "t": t, "run": run}`, { root, png });
        assert.deepEqual(out.names, ['20261225T1200Z_r20261224T0000Z.png', 'index.json'], 'an empty frame is recorded without a file');
        assert.deepEqual(out.replaced, ['20261225T1200Z_r20261224T1200Z.png', 'index.json']);
        assert.deepEqual(out.frames, [[true, out.run + 43200, false], [false, out.run, true]]);
        assert.deepEqual(out.rebuilt, [[out.t, out.run + 43200, 11]], 'a lost index is rebuilt from the file names');
        assert.deepEqual(out.body, png);
        assert.deepEqual(out.keys, [['air_temperature', 'eccc']]);
        assert.deepEqual(out.after_drop, ['index.json']);
        assert.deepEqual(out.cleared, ['index.json']);
        assert.deepEqual(out.inspect[1], [false, false]);
        // (the test's picture is only a PNG signature: the first bytes decide without Pillow, and Pillow refuses it)
        assert.equal(out.inspect[0][0], !pillow);
        assert.deepEqual(out.bad, [null, null], 'a folder name is a plain id or nothing');
        assert.deepEqual(readdirSync(root), ['air_temperature']);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

// ── User layers ──────────────────────────────────────────────────────────────

const userDoc = JSON.parse(readFileSync(fileURLToPath(new URL('./fixtures/weather-user-layer.json', import.meta.url)), 'utf8'));
const USER = 'user_local_radar';
const USER_SETUP = `${CAT}
u = data["user"]
lid = "${USER}"
def entry(layer=None, source=None, **more):
    return {"layer": {**u["layers"][lid], **(layer or {})}, "source": {**u["sources"][lid], **(source or {})}, "confirm_rights": True, **more}
on, _ = policy.merge_settings(policy.empty_settings(), {"allow_user_layers": True}, cat)
def add(settings=None, id=lid, **kw):
    return policy.merge_settings(settings or on, {"user_layers": {id: entry(**kw)}}, cat)
`;

test('user layers: off until allowed, a credit and a confirmation required, an id of the user\'s own', { skip }, () => {
    const out = py(`${USER_SETUP}
added, err = add()
out = {
  "off": policy.merge_settings(policy.empty_settings(), {"user_layers": {lid: entry()}}, cat)[1],
  "unconfirmed": policy.merge_settings(on, {"user_layers": {lid: {**entry(), "confirm_rights": False}}}, cat)[1],
  "id": policy.merge_settings(on, {"user_layers": {"clouds": entry()}}, cat)[1],
  "no_credit": add(source={"credit": ""})[1],
  "no_link": add(source={"url": "http://example.org"})[1],
  "fast": add(layer={"refresh": 60})[1],
  "key_place": add(source={"auth": None})[1],
  "replaces": add(layer={"replaces": "nope"})[1],
  "err": err,
  "stored": added["user"],
  "enabled": added["layers"],
  "masked": policy.masked_settings(policy.merge_settings(added, {"keys": {lid: "SECRET"}}, cat)[0]),
  "bad_switch": policy.merge_settings(on, {"allow_local_sources": "yes"}, cat)[1],
}
many = on
for i in range(policy.MAX_USER_LAYERS):
    many, _e = add(many, id=f"user_layer_{i}", layer={"replaces": None})
out["too_many"] = add(many, id="user_one_more")[1]
`, { doc: catalogueDoc, user: userDoc });
    assert.match(out.off, /turn on Allow user layers first/);
    assert.match(out.unconfirmed, /confirm that you have the right to use this source/);
    assert.match(out.id, /starts with user_/);
    assert.match(out.no_credit, /credit text is required/);
    assert.match(out.no_link, /credit link/);
    assert.match(out.fast, /refresh: at least 300 seconds/);
    assert.match(out.key_place, /says where the key goes/);
    assert.match(out.replaces, /not a built-in layer/);
    assert.equal(out.err, null);
    assert.equal(out.stored.layers[USER].fetch.type, 'xyz');
    assert.equal(out.stored.sources[USER].credit, 'Radar data: Example Weather Service');
    // a layer that replaces a built-in follows that layer's switch; it has none of its own
    assert.deepEqual(out.enabled, {});
    assert.deepEqual(out.masked.keys, { [USER]: { has_key: true } });
    assert.ok(!JSON.stringify(out.masked).includes('SECRET'), 'a key never comes back');
    assert.equal(out.masked.allow_user_layers, true);
    assert.match(out.bad_switch, /true or false/);
    assert.match(out.too_many, /at most 24 layers/);
});

test('user layers: where an address may point, by name, by address and on every redirect', { skip }, () => {
    const out = py(`
urls = ["https://tiles.example.org/a.png", "http://tiles.example.org/a.png", "ftp://example.org/a", "https://user:pw@example.org/a", "https:///a",
        "https://localhost/a", "https://supervisor/core/api", "https://homeassistant.local:8123/a", "https://nas.lan/a", "https://printer.home.arpa/a",
        "https://127.0.0.1/a", "https://10.1.2.3/a", "https://192.168.1.10/a", "https://172.16.0.1/a", "https://169.254.169.254/latest/meta-data", "https://100.64.0.1/a",
        "https://[::1]/a", "https://[fe80::1]/a", "https://[fd00::1]/a", "https://[::ffff:192.168.1.1]/a", "https://0.0.0.0/a", "https://8.8.8.8/a", "https://[2606:4700::1111]/a"]
out = {
  "problems": [policy.url_problem(u) for u in urls],
  "local": [policy.url_problem(u, True) for u in ["http://192.168.1.10:8080/a", "https://nas.lan/a", "ftp://nas.lan/a", "http://user:pw@nas.lan/a"]],
  "addresses": [policy.address_is_local(a) for a in ["8.8.8.8", "10.0.0.1", "127.0.0.1", "169.254.1.1", "::1", "fe80::1%eth0", "::ffff:10.0.0.1", "64:ff9b::a00:1", "2002:c0a8:101::1", "2606:4700::1111", "example.org", ""]],
  "hops": [policy.next_hop("https://a.example.org/x", loc, n) for loc, n in [("/y", 0), ("https://b.example.org/z", 1), ("http://b.example.org/z", 0), ("https://192.168.1.1/z", 0), ("https://localhost/z", 0), (None, 0), ("/y", policy.MAX_REDIRECTS)]],
  "local_hop": policy.next_hop("http://nas.lan/x", "http://192.168.1.2/y", 0, True),
  "same": [policy.same_host("https://a.example.org/x", "https://a.example.org/y?z=1"), policy.same_host("https://a.example.org/x", "https://b.example.org/x"), policy.same_host("https://a.example.org/x", "http://a.example.org/x"), policy.same_host("https://a.example.org/x", "https://a.example.org:8443/x")],
}`);
    const [ok, plain, ftp, signin, nohost, ...rest] = out.problems;
    assert.equal(ok, null);
    assert.match(plain, /https/);
    assert.match(ftp, /https/);
    assert.match(signin, /user name or password/);
    assert.match(nohost, /no host/);
    const local = rest.slice(0, 16), open = rest.slice(16);
    for (const [i, why] of local.entries()) assert.match(String(why), /local network/, `address ${i} is refused`);
    assert.deepEqual(open, [null, null], 'public addresses pass');
    // "Allow local sources": plain http and local hosts pass; other schemes and sign-ins still do not
    assert.equal(out.local[0], null);
    assert.equal(out.local[1], null);
    assert.match(out.local[2], /https/);
    assert.match(out.local[3], /user name or password/);
    assert.deepEqual(out.addresses, [false, true, true, true, true, true, true, true, true, false, true, true]);
    assert.deepEqual(out.hops[0], ['https://a.example.org/y', null]);
    assert.deepEqual(out.hops[1], ['https://b.example.org/z', null]);
    for (const hop of out.hops.slice(2, 5)) { assert.equal(hop[0], null); assert.match(hop[1], /refused/); }
    assert.match(out.hops[5][1], /no address/);
    assert.match(out.hops[6][1], /too many redirects/);
    assert.deepEqual(out.local_hop, ['http://192.168.1.2/y', null]);
    assert.deepEqual(out.same, [true, false, false, false]);
});

test('user layers: a local address in a layer is refused, and switching local sources off refuses the layer it was for', { skip }, () => {
    const out = py(`${USER_SETUP}
local_url = {"fetch": {"type": "xyz", "url": "http://192.168.1.10:8080/{z}/{x}/{y}.png", "projection": "web_mercator"}, "replaces": None}
both, _ = policy.merge_settings(on, {"allow_local_sources": True}, cat)
kept, err = add(both, layer=local_url)
out = {"refused": add(layer=local_url)[1], "allowed": err,
       "switch_off": policy.merge_settings(kept, {"allow_local_sources": False}, cat)[1],
       "token_host": add(layer={"fetch": {"type": "xyz", "url": "https://{time}.example.org/{z}/{x}/{y}.png", "projection": "web_mercator"}})[1],
       "sidecar": add(layer={"time": {"mode": "latest", "basis": "published", "from": "sidecar", "step": "PT1H", "sidecar": {"url": "https://10.0.0.5/time.json", "field": "t"}}, "fetch": {"type": "image", "url": "https://example.org/a.png", "projection": "equirectangular"}}, source={"requires_key": False, "auth": None})[1],
       "legend": add(layer={"legend": {"image": "https://localhost/legend.png"}})[1]}`, { doc: catalogueDoc, user: userDoc });
    assert.match(out.refused, /fetch\.url: the address must start with https/);
    assert.equal(out.allowed, null);
    assert.match(out.switch_off, /user_layers\.user_local_radar: fetch\.url/, 'the switch cannot be turned off under a layer that needs it');
    assert.match(out.token_host, /fetch\.url: the address is not valid/, 'a host is written out, never a token');
    assert.match(out.sidecar, /time\.sidecar\.url: the address is on the local network/);
    assert.match(out.legend, /legend\.image: the address is on the local network/);
});

test('user layers: one more source of a built-in layer (used once it is chosen), or a layer of their own; removed and paused cleanly', { skip }, () => {
    const out = py(`${USER_SETUP}
added, _ = add()
picked, _ = policy.merge_settings(added, {"layers": {"radar_north_america": {"source": lid}}}, cat)
own, _ = add(on, id="user_snow", layer={"replaces": None, "name": "Snow"})
eff = policy.effective_catalogue(cat, added)
eff_own = policy.effective_catalogue(cat, own)
feed = policy.feed_of(eff, picked, "radar_north_america")
chosen, _ = policy.merge_settings(picked, {"layers": {"radar_north_america": {"source": "eccc"}}}, cat)
paused = {**picked, "paused": {lid: 1000.0}}
removed, err = policy.merge_settings(policy.merge_settings(added, {"keys": {lid: "K"}, "layers": {"radar_north_america": {"source": lid}}}, cat)[0], {"user_layers": {lid: None}}, cat)
off, _ = policy.merge_settings(added, {"allow_user_layers": False}, cat)
out = {
  "sources": [f["source"] for f in eff["layers"]["radar_north_america"]["sources"]],
  "feed": [feed["source"], feed.get("user"), feed["fetch"]["type"]],
  "not_picked": policy.feed_of(eff, added, "radar_north_america")["source"],
  "one_call": policy.feed_of(eff, policy.merge_settings(on, {"user_layers": {lid: entry()}, "layers": {"radar_north_america": {"source": lid}}}, cat)[0], "radar_north_america")["source"],
  "no_own_layer": lid in eff["layers"],
  "base_untouched": [f["source"] for f in cat["layers"]["radar_north_america"]["sources"]],
  "chosen": policy.feed_of(policy.effective_catalogue(cat, chosen), chosen, "radar_north_america")["source"],
  "needs_key": policy.layer_state(eff, picked, "radar_north_america"),
  "with_key": policy.layer_state(eff, {**picked, "keys": {lid: "K"}}, "radar_north_america")["available"],
  "paused_feed": policy.feed_of(eff, paused, "radar_north_america")["source"],
  "own": [eff_own["layers"]["user_snow"]["name"], eff_own["layers"]["user_snow"].get("user"), own["layers"]["user_snow"], policy.layer_id(eff_own, "user-snow")],
  "own_paused": policy.layer_state(eff_own, {**own, "paused": {"user_snow": 5.0}, "keys": {"user_snow": "K"}}, "user_snow"),
  "public_user": policy.public_catalogue(eff_own, own)["sources"]["user_snow"].get("user"),
  "removed": [err, removed["user"], removed["keys"], removed["layers"].get("radar_north_america")],
  "off": [f["source"] for f in policy.effective_catalogue(cat, off)["layers"]["radar_north_america"]["sources"]],
  "resume": policy.merge_settings(paused, {"resume": [lid]}, cat)[0]["paused"],
  "reread": policy.read_settings(json.loads(json.dumps({**added, "paused": {lid: 1000.0, "ghost": 1.0}})), cat)["user"]["layers"][lid]["fetch"]["type"],
  "pause": [policy.should_pause(None, 1e6), policy.should_pause(0.0, 86399.0), policy.should_pause(0.0, 86400.0)],
}`, { doc: catalogueDoc, user: userDoc });
    assert.deepEqual(out.sources, ['eccc', USER]);
    assert.deepEqual(out.feed, [USER, true, 'xyz'], 'chosen, the user\'s source is the source in use');
    assert.equal(out.not_picked, 'eccc', 'adding a source never switches the layer over by itself');
    assert.equal(out.one_call, USER, 'added and chosen in one change');
    assert.equal(out.no_own_layer, false);
    assert.deepEqual(out.base_untouched, ['eccc'], 'the built-in catalogue is never changed');
    assert.equal(out.chosen, 'eccc', 'the administrator may still choose the built-in source');
    assert.equal(out.needs_key.available, false, 'a source that needs a key is not available without one');
    assert.equal(out.with_key, true);
    assert.equal(out.paused_feed, 'eccc', 'a paused source steps aside for the built-in one, though it is still the chosen one');
    assert.deepEqual(out.own, ['Snow', true, { enabled: true }, 'user_snow']);
    assert.deepEqual(out.own_paused, { enabled: true, available: false, source: 'user_snow', paused: true });
    assert.equal(out.public_user, true);
    assert.deepEqual(out.removed, [null, { sources: {}, layers: {} }, {}, { enabled: false }], 'removing a layer removes its key and the choice of it');
    assert.deepEqual(out.off, ['eccc']);
    assert.deepEqual(out.resume, {});
    assert.equal(out.reread, 'xyz');
    assert.deepEqual(out.pause, [false, false, true]);
});

test('user layers: a signed-in user who is no administrator reads no address and no key of one', { skip }, () => {
    const out = py(`${USER_SETUP}
swap, _ = add()
both, err = add(swap, id="user_snow", layer={"replaces": None, "name": "Snow", "legend": {"image": "https://legend.example.net/snow.png"},
    "fetch": {"type": "image", "url": "https://pictures.example.net/snow.png", "projection": "equirectangular"},
    "time": {"mode": "latest", "basis": "published", "from": "sidecar", "step": "PT1H", "sidecar": {"url": "https://side.example.net/time.json", "field": "t"}}})
both, err2 = policy.merge_settings(both, {"keys": {lid: "SECRETKEY", "user_snow": "OTHERKEY"}}, cat)
eff = policy.effective_catalogue(cat, both)
seen = policy.public_catalogue(eff, both)
snow = seen["layers"]["user_snow"]
radar = seen["layers"]["radar_north_america"]
out = {
  "err": [err, err2],
  "text": json.dumps(seen),
  "snow_feed": sorted(snow["sources"][0]), "snow_time": snow["sources"][0]["time"], "legend": snow.get("legend"),
  "radar_feeds": [[f["source"], "fetch" in f, f.get("user")] for f in radar["sources"]],
  "radar_kept": [radar["sources"][1].get(k) for k in ("refresh", "size", "coverage", "extent", "history", "replaces")],
  "source": seen["sources"]["user_snow"], "built_in_fetch": "fetch" in seen["layers"]["clouds"]["sources"][0],
  "internal": [eff["layers"]["user_snow"]["sources"][0]["fetch"]["url"], eff["layers"]["user_snow"]["legend"]["image"], eff["sources"][lid]["auth"]],
  "admin": policy.masked_settings(both)["user"]["layers"]["user_snow"]["fetch"]["url"],
}`, { doc: catalogueDoc, user: userDoc });
    assert.deepEqual(out.err, [null, null]);
    for (const secret of ['radar.example.org/tiles', 'pictures.example.net', 'side.example.net', 'legend.example.net', 'SECRETKEY', 'OTHERKEY', 'apikey']) {
        assert.ok(!out.text.includes(secret), `the catalogue every user reads does not hold ${secret}`);
    }
    assert.ok(!out.snow_feed.includes('fetch'), 'a user layer\'s feed has no fetch');
    assert.deepEqual(out.snow_time, { mode: 'latest', basis: 'published', from: 'sidecar', step: 'PT1H' }, 'its time keeps what a card needs, without the time file\'s address');
    assert.deepEqual(out.legend, { image: true }, 'a card still learns there is a legend picture (it asks the integration for it)');
    assert.deepEqual(out.radar_feeds, [['eccc', true, null], [USER, false, true]], 'a user source of a built-in layer has no fetch either; the built-in one keeps its own');
    assert.deepEqual(out.radar_kept, [600, [1024, 906], [-10.5, 49.5, 2.5, 61.0], 'coverage', 'PT2H', true], 'what a card and the page use is still there');
    assert.deepEqual(out.source, { name: 'My regional radar', url: 'https://radar.example.org/about', credit: 'Radar data: Example Weather Service', credit_short: 'Example Weather Service', requires_key: true, user: true }, 'the credit and its link are public; where the key goes is not');
    assert.equal(out.built_in_fetch, true);
    // the integration itself, and the administrator's settings, still have everything
    assert.deepEqual(out.internal, ['https://pictures.example.net/snow.png', 'https://legend.example.net/snow.png', { in: 'query', name: 'apikey' }]);
    assert.equal(out.admin, 'https://pictures.example.net/snow.png');
});

test('user layers: an address that names a key is refused, and says to use the key field', { skip }, () => {
    const out = py(`${USER_SETUP}
def url(u, **more):
    return add(layer={"replaces": None, "fetch": {"type": "xyz", "url": u, "projection": "web_mercator", **more}})[1]
base = "https://tiles.example.org/{time}/{z}/{x}/{y}.png"
names = ["key", "KEY", "appid", "apikey", "api_key", "api-key", "APPID", "token", "access_token", "auth", "secret", "client_secret", "password", "sig", "signature", "subscription-key", "x-api-key", "license_key"]
out = {
  "names": [url(base + "?" + n + "=abc") for n in names],
  "second": url(base + "?style=dark&appid=abc"),
  "fine": [url(base + "?style=dark&v=2"), url(base + "?monkey=1&keyboard=2&tokens=3")],
  "params": add(layer={"replaces": None, "fetch": {"type": "wms", "version": "1.3.0", "url": "https://maps.example.org/wms", "params": {"LAYERS": "x", "TIME": "{time}", "apikey": "abc"}, "projection": "equirectangular"}})[1],
  "sidecar": add(layer={"time": {"mode": "latest", "basis": "published", "from": "sidecar", "step": "PT1H", "sidecar": {"url": "https://example.org/time.json?token=abc", "field": "t"}}, "fetch": {"type": "image", "url": "https://example.org/a.png", "projection": "equirectangular"}}, source={"requires_key": False, "auth": None})[1],
  "legend": add(layer={"legend": {"image": "https://example.org/legend.png?key=abc"}})[1],
  "problem": [policy.key_problem("https://a.example.org/x?appid=1"), policy.key_problem("https://a.example.org/x?a=1"), policy.key_problem("https://a.example.org/x"), policy.key_problem("https://a.example.org/x", {"Token": "1"})],
  # (a redirect is the provider's own doing: a signed address there is not the user's key)
  "hop": policy.next_hop("https://a.example.org/x", "https://cdn.example.org/y?X-Amz-Signature=abc&token=1", 0),
}`, { doc: catalogueDoc, user: userDoc });
    for (const [i, why] of out.names.entries()) assert.match(String(why), /fetch\.url: the address holds a key \("[^"]+"\): leave it out and enter the key in the key field/, `name ${i}`);
    assert.match(out.second, /holds a key \("appid"\)/);
    assert.deepEqual(out.fine, [null, null], 'ordinary parameters pass, and so do names that only contain such a word');
    assert.match(out.params, /fetch\.params: the address holds a key \("apikey"\)/);
    assert.match(out.sidecar, /time\.sidecar\.url: the address holds a key \("token"\)/);
    assert.match(out.legend, /legend\.image: the address holds a key \("key"\)/);
    assert.equal(out.problem[1], null);
    assert.equal(out.problem[2], null);
    assert.match(out.problem[0], /"appid"/);
    assert.match(out.problem[3], /"Token"/);
    assert.equal(out.hop[1], null);
});

test('user layers: short and odd forms of a numeric address are refused by the first check too', { skip }, () => {
    const out = py(`
urls = ["https://127.1/a", "https://0177.0.0.1/a", "https://0x7f.1/a", "https://0x7f000001/a", "https://2130706433/a", "https://127.0.1/a", "https://10.1/a", "https://1.2.3.4.5/a", "https://example.123/a", "https://0x7F.0.0.1/a", "https://127.0.0.1./a"]
out = {"refused": [policy.url_problem(u) for u in urls],
       "names": [policy.url_problem(u) for u in ["https://1.example.org/a", "https://123.example.org/a", "https://tiles.example.org:8443/a", "https://8.8.8.8/a", "https://0x.example.org/a"]],
       "hop": policy.next_hop("https://a.example.org/x", "https://127.1/y", 0),
       "local": policy.url_problem("http://127.1/a", True)}`);
    for (const [i, why] of out.refused.entries()) assert.match(String(why), /local network|not a host name/, `address ${i} is refused`);
    assert.deepEqual(out.names, [null, null, null, null, null], 'a name with digits in it, and a plain public address, still pass');
    assert.equal(out.hop[0], null);
    assert.equal(out.local, null, 'with local sources allowed nothing is judged by where it points');
});

test('user layers: switching them off and on, or a restart while off, loses no layer\'s state and no key', { skip }, () => {
    const out = py(`${USER_SETUP}
s, _ = add()
s, _ = add(s, id="user_snow", layer={"replaces": None, "name": "Snow"})
s, e1 = policy.merge_settings(s, {"keys": {lid: "K1", "user_snow": "K2"}, "layers": {"radar_north_america": {"enabled": True, "source": lid}, "user_snow": {"history": "PT3H"}}}, cat)
s = {**s, "paused": {"user_snow": 5.0}}
off, e2 = policy.merge_settings(s, {"allow_user_layers": False}, cat)
restarted = policy.read_settings(json.loads(json.dumps(off)), cat)
eff_off = policy.effective_catalogue(cat, restarted)
other, e3 = policy.merge_settings(restarted, {"layers": {"clouds": {"enabled": True}}, "cache_max_mb": 200}, cat)
back, e4 = policy.merge_settings(other, {"allow_user_layers": True}, cat)
eff = policy.effective_catalogue(cat, back)
out = {
  "errors": [e1, e2, e3, e4],
  "off_ignored": [lid in eff_off["sources"], "user_snow" in eff_off["layers"], policy.feed_of(eff_off, restarted, "radar_north_america")["source"], policy.layer_state(eff_off, restarted, "radar_north_america")],
  "off_unknown": policy.merge_settings(off, {"layers": {"user_snow": {"enabled": False}}}, cat)[1],
  "off_key": policy.merge_settings(off, {"keys": {"user_snow": "X"}}, cat)[1],
  "back": [back["layers"].get("user_snow"), back["layers"].get("radar_north_america"), back["keys"], back["paused"], sorted(back["user"]["layers"])],
  "in_use": policy.feed_of(eff, back, "radar_north_america")["source"],
  "ghost": policy.read_settings({**json.loads(json.dumps(off)), "layers": {"user_ghost": {"enabled": True}, "nope": {"enabled": True}}, "keys": {"user_ghost": "K", "nope": "K"}}, cat),
  "removed_while_off": policy.merge_settings(off, {"user_layers": {"user_snow": None}}, cat)[0],
}`, { doc: catalogueDoc, user: userDoc });
    assert.deepEqual(out.errors, [null, null, null, null]);
    // off: nothing of a user layer is in use, and a built-in layer is back on its own source
    assert.deepEqual(out.off_ignored.slice(0, 3), [false, false, 'eccc']);
    assert.deepEqual(out.off_ignored[3], { enabled: true, available: true, source: 'eccc' });
    assert.match(out.off_unknown, /layers\.user_snow: unknown layer/);
    assert.match(out.off_key, /keys\.user_snow: unknown source/);
    // on again, after a restart and other changes in between: as it was
    assert.deepEqual(out.back, [{ enabled: true, history: 'PT3H' }, { enabled: true, source: USER }, { [USER]: 'K1', user_snow: 'K2' }, { user_snow: 5.0 }, [USER, 'user_snow']]);
    assert.equal(out.in_use, USER);
    // what belongs to no layer at all is still dropped
    assert.deepEqual(Object.keys(out.ghost.layers), []);
    assert.deepEqual(out.ghost.keys, {});
    // removing a layer while they are off still takes its state and key
    assert.deepEqual([out.removed_while_off.layers.user_snow, out.removed_while_off.keys.user_snow, out.removed_while_off.paused.user_snow], [undefined, undefined, undefined]);
});

test('user layers: a test sends the typed key, or the stored one only to the host it was stored for', { skip }, () => {
    const out = py(`${USER_SETUP}
s, _ = add()
s, _ = policy.merge_settings(s, {"keys": {lid: "STORED"}}, cat)
layer = s["user"]["layers"][lid]
moved = {**layer, "fetch": {**layer["fetch"], "url": "https://elsewhere.example.net/{time}/{z}/{x}/{y}.png"}}
path = {**layer, "fetch": {**layer["fetch"], "url": "https://radar.example.org/v2/{time}/{z}/{x}/{y}.png"}}
port = {**layer, "fetch": {**layer["fetch"], "url": "https://radar.example.org:8443/tiles/{time}/{z}/{x}/{y}.png"}}
out = {
  "same": policy.trial_key(s, lid, layer, None), "path": policy.trial_key(s, lid, path, None),
  "moved": policy.trial_key(s, lid, moved, None), "port": policy.trial_key(s, lid, port, None),
  "typed": [policy.trial_key(s, lid, moved, "TYPED"), policy.trial_key(s, lid, layer, "TYPED"), policy.trial_key(s, "user_new", layer, "TYPED")],
  "new": policy.trial_key(s, "user_new", layer, None), "blank": policy.trial_key(s, lid, layer, ""),
  "redact": [policy.redact("GET https://a.example.org/x?appid=S3CRET failed", ["S3CRET"]), policy.redact("bad https://a.example.org/x?k=a%2Bb%2Fc%3D and a+b/c=", ["a+b/c="]), policy.redact("nothing here", ["", None])],
}`, { doc: catalogueDoc, user: userDoc });
    assert.equal(out.same, 'STORED');
    assert.equal(out.path, 'STORED', 'another path on the same host is the same source');
    assert.equal(out.moved, null, 'a stored key is never sent to another host');
    assert.equal(out.port, null);
    assert.deepEqual(out.typed, ['TYPED', 'TYPED', 'TYPED'], 'a key typed for the test is the one sent');
    assert.equal(out.new, null);
    assert.equal(out.blank, 'STORED');
    assert.deepEqual(out.redact, ['GET https://a.example.org/x?appid=*** failed', 'bad https://a.example.org/x?k=*** and ***', 'nothing here'], 'a key is taken out of a text as written and as an address carries it');
});

test('tiles: a picture with tiles that failed is not a picture; tiles that are simply not there are', { skip }, () => {
    const out = call([
        ['tiles_problem', 16, 16, []], ['tiles_problem', 16, 12, []], ['tiles_problem', 16, 0, []],
        ['tiles_problem', 16, 15, ['status 500']], ['tiles_problem', 16, 10, ['the source did not answer in 30 seconds', 'status 502']], ['tiles_problem', 16, 0, ['status 500']],
    ]);
    assert.deepEqual(out.slice(0, 2), [null, null], 'every tile there, or some missing as a tile with nothing in it is (204, 404): a good picture');
    assert.equal(out[2], 'the source has no tiles for that time');
    assert.equal(out[3], '1 of 16 tiles failed: status 500', 'one real error and the picture is not stored: it is fetched again');
    assert.equal(out[4], '2 of 16 tiles failed: the source did not answer in 30 seconds');
    assert.equal(out[5], '1 of 16 tiles failed: status 500');
});

test('user layers: the hourly budget to one host counts frames and requests', { skip }, () => {
    const out = py(`
frames, requests = [], []
ok = 0
for i in range(100):
    allowed, frames, requests = policy.user_budget_allows(frames, requests, 1000.0 + i)
    ok += allowed
tiles_f, tiles_r, tiled = [], [], 0
for i in range(30):
    allowed, tiles_f, tiles_r = policy.user_budget_allows(tiles_f, tiles_r, 1000.0 + i, 64)
    tiled += allowed
later = policy.user_budget_allows(frames, requests, 1000.0 + 3700.0)
out = {"single": ok, "tiled": tiled, "requests": len(tiles_r), "later": later[0]}`);
    assert.equal(out.single, 60, 'at most 60 frames an hour to one host');
    assert.equal(out.tiled, 15, 'frames of 64 tiles stop at 1,000 requests an hour');
    assert.equal(out.requests, 960);
    assert.equal(out.later, true, 'an hour on, the budget is free again');
});

test('tiles: the plan for a frame, its requests, and the rows a Mercator picture moves to', { skip }, () => {
    const out = py(`${USER_SETUP}
added, _ = add()
eff = policy.effective_catalogue(cat, added)
feed = policy.feed_of(eff, policy.merge_settings(added, {"layers": {"radar_north_america": {"source": lid}}}, cat)[0], "radar_north_america")
plan = policy.tile_plan(feed)
world = {"fetch": {"type": "xyz", "url": "https://t.example.org/{z}/{x}/{y}.png?v={time}", "projection": "web_mercator"}, "size": [2048, 1024], "coverage": "global"}
wplan = policy.tile_plan(world)
reqs = policy.tile_requests(feed, "2026.12.3", plan, policy.parse_time("2026-12-25T00:00:00Z"), None, {"in": "query", "name": "apikey"}, "SECRET")
edges = policy.row_edges(1024, -90.0, 90.0, 0.0, 1.0, 2048)
inner = [e for e in edges if e is not None]
wms = dict(world, fetch={"type": "wms", "version": "1.3.0", "url": "https://w.example.org/wms", "params": {"LAYERS": "a"}, "projection": "web_mercator"})
out = {
  "plan": plan, "world": wplan,
  "big": policy.tile_plan(dict(world, fetch=dict(world["fetch"], zoom=5))),
  "deep": policy._feed_problem(dict(world, source="s", time={"mode": "latest", "step": "PT1H"}, refresh=600, fetch=dict(world["fetch"], zoom=5)), {"s": {}}),
  "count": len(reqs), "first": reqs[0], "last": [reqs[-1]["x"], reqs[-1]["y"]],
  "lat": [policy.merc_lat(policy.merc_y(v)) for v in (0.0, 45.0, -60.0)],
  "edges": [edges[0], edges[512], edges[-1], len(edges), inner[0], inner[-1], all(b > a for a, b in zip(inner, inner[1:]))],
  "polar_rows": sum(1 for e in edges if e is None),
  "columns": policy.column_span(-10.5, 2.5, plan["west"], plan["east"], plan["width"]),
  "wms": policy.frame_request(wms, "1")["params"],
  "wms_plan": policy.picture_plan(wms),
  "size": [policy.default_size("global", None), policy.default_size([-10.5, 49.5, 2.5, 61.0], "coverage"), policy.default_size([0, 0, 10, 80], "coverage")],
}`, { doc: catalogueDoc, user: userDoc });
    // the British Isles box: the deepest zoom whose tiles are at most 64 and at most 4096 pixels a side
    assert.equal(out.plan.z, 7);
    assert.equal(out.plan.count, 40);
    assert.ok(out.plan.west <= -10.5 && out.plan.east >= 2.5, 'the tiles cover the box');
    assert.deepEqual([out.world.z, out.world.count, out.world.width, out.world.top, out.world.bottom], [3, 64, 2048, 0, 1]);
    assert.equal(out.big, null, 'a zoom that needs more than 64 tiles has no plan');
    assert.match(out.deep, /more than 64/);
    assert.equal(out.count, 40);
    assert.equal(out.first.url, 'https://radar.example.org/tiles/2026-12-25T00:00:00Z/7/60/36.png');
    assert.equal(out.first.params.apikey, 'SECRET', 'the key is placed per request, never in the template');
    assert.match(out.first.headers['User-Agent'], /^LCARdS\//);
    assert.deepEqual(out.last, [64, 43]);
    out.lat.forEach((v, i) => assert.ok(Math.abs(v - [0, 45, -60][i]) < 1e-9));
    // the poles have no Mercator rows; the equator is the middle row; rows only ever go down
    assert.equal(out.edges[0], null);
    assert.ok(Math.abs(out.edges[1] - 1024) < 1e-6);
    assert.equal(out.edges[2], null);
    assert.equal(out.edges[3], 1025);
    assert.ok(out.edges[4] >= 0 && out.edges[4] < 12 && out.edges[5] <= 2048 && out.edges[5] > 2036, 'the first and last Mercator rows are within a row of the edge of the picture');
    assert.equal(out.edges[6], true);
    assert.ok(out.polar_rows >= 54 && out.polar_rows <= 58, 'about 5 degrees at each pole are beyond Mercator');
    assert.ok(out.columns[0] > 0 && out.columns[1] < out.plan.width);
    // a Web Mercator WMS is asked in EPSG:3857, in metres, the whole square for the globe
    assert.equal(out.wms.CRS, 'EPSG:3857');
    assert.equal(out.wms.BBOX, '-20037508.34,-20037508.34,20037508.34,20037508.34');
    assert.deepEqual([out.wms.WIDTH, out.wms.HEIGHT], ['2048', '2048']);
    assert.deepEqual(out.size, [[2048, 1024], [2048, 1812], [256, 2048]]);
});

test('re-projection: stitched tiles land on the right rows, and the poles are clear (needs Pillow)', { skip: skip || (!pillow && 'Pillow is not installed') }, () => {
    const out = py(`
import io
from PIL import Image
from weather_layers import reproject
world = {"fetch": {"type": "xyz", "url": "https://t.example.org/{z}/{x}/{y}.png", "projection": "web_mercator", "zoom": 1}, "size": [512, 256], "coverage": "global"}
plan = policy.tile_plan(world)
def tile(colour):
    held = io.BytesIO()
    Image.new("RGBA", (256, 256), colour).save(held, format="PNG")
    return held.getvalue()
# north half red, south half blue; one tile missing (south-east) and one that is not a picture
tiles = {(0, 0): tile((255, 0, 0, 255)), (1, 0): tile((255, 0, 0, 255)), (0, 1): tile((0, 0, 255, 255)), (1, 1): b"not a picture"}
made, placed = reproject.tiles_to_frame(tiles, plan, [-180.0, -90.0, 180.0, 90.0], [512, 256])
img = Image.open(io.BytesIO(made))
px = lambda x, y: list(img.getpixel((x, y)))
box_made = reproject.picture_to_frame(tile((0, 255, 0, 255)), {"west": -20.0, "east": 20.0, "top": policy.merc_y(60.0), "bottom": policy.merc_y(20.0)}, [-10.0, 30.0, 10.0, 50.0], [64, 64])
box = Image.open(io.BytesIO(box_made))
out = {"placed": placed, "size": list(img.size), "mode": img.mode,
       "pole": px(100, 0), "north": px(100, 60), "above": px(100, 126), "below": px(100, 130), "south_east": px(400, 200), "south_pole": px(100, 255),
       "none": reproject.tiles_to_frame({(0, 0): b"x"}, plan, [-180.0, -90.0, 180.0, 90.0], [512, 256])[0],
       "box": [list(box.size), list(box.getpixel((32, 32))), list(box.getpixel((1, 1)))], "bad": reproject.picture_to_frame(b"nope", plan, [-180.0, -90.0, 180.0, 90.0], [8, 4])}`);
    assert.equal(out.placed, 3);
    assert.deepEqual(out.size, [512, 256]);
    assert.equal(out.pole[3], 0, 'beyond 85 degrees is transparent');
    assert.equal(out.south_pole[3], 0);
    assert.deepEqual(out.north, [255, 0, 0, 255]);
    assert.deepEqual(out.above, [255, 0, 0, 255], 'just north of the equator is the north tile');
    assert.deepEqual(out.below, [0, 0, 255, 255], 'just south of it is the south tile');
    assert.equal(out.south_east[3], 0, 'a missing tile stays transparent');
    assert.equal(out.none, null);
    assert.deepEqual(out.box, [[64, 64], [0, 255, 0, 255], [0, 255, 0, 255]]);
    assert.equal(out.bad, null);
});

test('the pure modules import nothing from Home Assistant', () => {
    for (const name of ['policy.py', 'cache.py', '__init__.py']) {
        const text = readFileSync(join(PKG, 'weather_layers', name), 'utf8');
        const top = text.split('\n').filter((line) => /^(from|import) /.test(line)).join('\n');
        assert.ok(!/homeassistant|aiohttp/.test(top), `${name} imports Home Assistant at the top`);
    }
});
