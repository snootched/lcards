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
    assert.deepEqual(out.layers, ['air_quality', 'air_temperature', 'clouds', 'precipitation', 'pressure', 'radar_north_america', 'sea_temperature', 'true_colour', 'wind']);
    assert.deepEqual(out.problems, []);
    assert.deepEqual(out.aliases, { pollution: 'air_quality', rain: 'precipitation', true_color: 'true_colour' });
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
    assert.deepEqual(out.empty, { layers: {}, keys: {}, cache_max_mb: 500 });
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
    assert.deepEqual(out.reread, { layers: { precipitation: { enabled: true } }, keys: { eccc: 'k' }, cache_max_mb: 10 });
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
    // Every proving layer in use for two days, each checked every refresh seconds: a capabilities
    // request where the source lists its times, and one frame when one is missing.
    const out = py(`${CAT}
start = policy.parse_time("2026-12-24T00:00:00Z")
settings = policy.empty_settings()
sent, counts, refused = {}, {}, 0
state = {lid: {"next": start, "frames": []} for lid in cat["layers"]}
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
    peak = max(peak, max((sum(1 for t in times if now - t < 60) for times in sent.values()), default=0))
ok, kept = policy.budget_allows([100.0 + i for i in range(30)], 120.0)
day_ok, _ = policy.budget_allows([i * 40.0 for i in range(2000)], 2000 * 40.0)
out = {"counts": counts, "refused": refused, "peak": peak, "minute": ok, "day": day_ok, "after": policy.budget_allows([100.0 + i for i in range(30)], 200.0)[0]}`, { doc: catalogueDoc });
    const perDay = Object.fromEntries(Object.entries(out.counts).map(([host, n]) => [host, n / 2]));
    assert.equal(out.refused, 0, 'the schedule never reaches the budget');
    assert.ok(perDay['geo.weather.gc.ca'] < 1000, `Environment and Climate Change Canada: ${perDay['geo.weather.gc.ca']} requests a day, against its 86,400`);
    assert.ok(perDay['gibs.earthdata.nasa.gov'] <= 60, `NASA GIBS: ${perDay['gibs.earthdata.nasa.gov']} a day`);
    assert.ok(perDay['clouds.matteason.co.uk'] <= 9, `Live cloud maps: ${perDay['clouds.matteason.co.uk']} a day`);
    assert.equal(perDay['clouds.duotronic.dev'], undefined, 'an opt-in source is never contacted unless chosen');
    assert.ok(out.peak <= 12, `at most ${out.peak} requests to one host in any minute`);
    assert.equal(out.minute, false, 'the 31st request in a minute waits');
    assert.equal(out.day, false, 'the 2001st request in a day waits');
    assert.equal(out.after, true);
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
out = {"exact": pick(noon + 1800, 3600), "between": pick(noon + 2000, 3600), "empty": pick(noon + 5400, 3600), "late": pick(noon + 9000, 3600),
       "before": pick(noon - 60, 3600), "newest": pick(None, 3600), "none": policy.choose_frame([], None, None),
       "nearest": policy.nearest_frame(f, noon - 999)["time"],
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
    assert.deepEqual(out.gaps, [3600, null, 10800], 'a newest-only source has no gap limit');
    // 13:10 snaps to 13:00; 21:00 is newer than the source has (14:00, eight hours behind); four days back is past its reach
    assert.deepEqual(out.snap, ['2026-12-24T13:00:00Z', null, null]);
    assert.deepEqual(out.public, { time: '2026-12-24T12:00:00Z', run: null, basis: 'observed', fetched: '2026-12-24T12:01:00Z', bytes: 1234, empty: false });
    assert.equal(out.stale, 2 * 1800 + 8 * 3600);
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
        assert.equal(out.inspect[0][0], true);
        assert.deepEqual(out.bad, [null, null], 'a folder name is a plain id or nothing');
        assert.deepEqual(readdirSync(root), ['air_temperature']);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('the pure modules import nothing from Home Assistant', () => {
    for (const name of ['policy.py', 'cache.py', '__init__.py']) {
        const text = readFileSync(join(PKG, 'weather_layers', name), 'utf8');
        const top = text.split('\n').filter((line) => /^(from|import) /.test(line)).join('\n');
        assert.ok(!/homeassistant|aiohttp/.test(top), `${name} imports Home Assistant at the top`);
    }
});
