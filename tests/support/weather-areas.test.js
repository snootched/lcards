/**
 * Area feeds (custom_components/lcards/weather_layers/areas.py): reading a provider's GeoJSON
 * into the common shape, thinning its outlines, the limits, the language and the settings.
 * Pure Python, run in python3 as the other weather rules are. No provider is contacted:
 * the answers here are made up in the providers' formats.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG = fileURLToPath(new URL('../../custom_components/lcards/', import.meta.url));
const catalogueDoc = JSON.parse(readFileSync(join(PKG, 'weather_layers/catalogue.json'), 'utf8'));
const skip = spawnSync('python3', ['--version']).status !== 0 && 'python3 not available';

function py(body, data = {}) {
    const script = ['import json, sys', 'sys.dont_write_bytecode = True', 'sys.path.insert(0, sys.argv[1])', 'from weather_layers import areas, policy', 'data = json.loads(sys.stdin.read())', 'out = None', body, 'print(json.dumps(out))'].join('\n');
    const r = spawnSync('python3', ['-c', script, PKG], { input: JSON.stringify(data), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

const BUILT_IN = Object.keys(catalogueDoc.areas).sort();
const NOW = Date.parse('2026-12-26T12:00:00Z') / 1000;
const square = (w, s, e, n) => [[w, s], [e, s], [e, n], [w, n], [w, s]];
const canada = (code, over = {}, ring = square(-80, 43, -79, 44)) => ({
    type: 'Feature', id: `${code}-1`, geometry: { type: 'Polygon', coordinates: [ring] },
    properties: {
        alert_code: code, alert_type: 'warning', alert_name_en: 'wind warning', alert_name_fr: 'avertissement de vent', alert_short_name_en: 'Wind', alert_short_name_fr: 'Vent',
        alert_text_en: 'Strong winds.', alert_text_fr: 'Vents forts.', risk_colour_en: 'yellow', feature_name_en: 'Test County', feature_name_fr: 'Comté de test',
        validity_datetime: '2026-12-26T09:00:00.000Z', event_end_datetime: '2026-12-27T02:00:00.000Z', status_en: 'issued', feature_id: `fea-${code}`, ...over,
    },
});
const digest = (features, reader = 'eccc_alerts') => py('out = areas.digest(json.dumps(data["doc"]).encode(), data["reader"], data["now"])', { doc: { type: 'FeatureCollection', features }, reader, now: NOW });

test('the catalogue has the built-in alert feeds, and a bad feed is left out', { skip }, () => {
    const bad = structuredClone(catalogueDoc);
    bad.areas.latest = bad.areas.alerts_canada;                       // a route word
    bad.areas.nowhere = { ...bad.areas.alerts_canada, source: 'nobody' };
    bad.areas.odd = { ...bad.areas.alerts_canada, reader: 'xml' };
    const out = py('cat, problems = policy.read_catalogue(data["doc"])\nbad, bad_problems = policy.read_catalogue(data["bad"])\nout = [cat["areas"], problems, sorted(bad["areas"]), len(bad_problems)]', { doc: catalogueDoc, bad });
    assert.deepEqual(Object.keys(out[0]), ['alerts_canada', 'alerts_germany', 'alerts_norway', 'alerts_united_states']);
    assert.equal(out[0].alerts_canada.source, 'eccc');
    assert.equal(out[0].alerts_canada.reader, 'eccc_alerts');
    assert.equal(out[0].alerts_canada.refresh, 600, 'every 10 minutes until an administrator chooses');
    assert.deepEqual(out[1], []);
    assert.deepEqual(out[2], ['alerts_canada', 'alerts_germany', 'alerts_norway', 'alerts_united_states']);
    assert.equal(out[3], 3);
    // what each source allows: Norway no more than a check every ten minutes, and an answer of the United States is large
    assert.equal(out[0].alerts_norway.min_refresh, 600);
    assert.equal(out[0].alerts_united_states.max_mb, 10);
    assert.ok(Object.values(catalogueDoc.areas).every((f) => catalogueDoc.sources[f.source].acronym && catalogueDoc.sources[f.source].terms_url), 'each source has its short name and its terms');
});

test('a Canadian alert is read into the common shape; ended and expired ones are left out', { skip }, () => {
    const [areas, dropped, problem] = digest([
        canada('WDW'),
        canada('BZW', { status_en: 'ended' }),
        canada('SSV', { event_end_datetime: '2026-12-26T11:00:00.000Z' }),
        canada('SPS', { alert_type: 'statement', risk_colour_en: null, alert_name_en: 'special weather statement' }),
        canada('CFW', { risk_colour_en: 'orange' }),
        { type: 'Feature', geometry: null, properties: { alert_code: 'X' } },
    ]);
    assert.equal(problem, null);
    assert.equal(dropped, 0);
    // the most severe first
    assert.deepEqual(areas.map((a) => [a.id, a.kind, a.severity]), [['fea-CFW.CFW', 'warning', 2], ['fea-WDW.WDW', 'warning', 1], ['fea-SPS.SPS', 'statement', 0]]);
    const wind = areas[1];
    assert.deepEqual(wind.title, { en: 'wind warning', fr: 'avertissement de vent' });
    assert.deepEqual(wind.area, { en: 'Test County', fr: 'Comté de test' });
    assert.equal(wind.from, Date.parse('2026-12-26T09:00:00Z') / 1000);
    assert.equal(wind.until, Date.parse('2026-12-27T02:00:00Z') / 1000);
    assert.deepEqual(wind.shape, [[square(-80, 43, -79, 44)]]);
});

test('plain GeoJSON: the usual alert fields, a severity in words, a kind from the title, a MultiPolygon', { skip }, () => {
    const [areas] = digest([
        { type: 'Feature', id: 'a', geometry: { type: 'MultiPolygon', coordinates: [[square(0, 0, 1, 1)], [square(2, 2, 3, 3), square(2.2, 2.2, 2.8, 2.8)]] }, properties: { headline: 'Flood Watch for the valley', severity: 'Extreme', description: 'Rising water.', areaDesc: 'The valley', onset: '2026-12-26T10:00:00Z', expires: '2026-12-27T10:00:00Z' } },
        { type: 'Feature', geometry: { type: 'Polygon', coordinates: [square(5, 5, 6, 6)] }, properties: { name: 'A zone' } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [1, 2] }, properties: { headline: 'A point is no area' } },
        { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 1], [0, 0]]] }, properties: { headline: 'Too few points' } },
        { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[0, 0], [200, 1], [1, 1], [0, 0]]] }, properties: { headline: 'Off the world' } },
    ], 'geojson');
    assert.equal(areas.length, 2);
    const flood = areas[0];
    assert.deepEqual([flood.id, flood.kind, flood.severity, flood.title, flood.text, flood.area], ['a', 'watch', 3, 'Flood Watch for the valley', 'Rising water.', 'The valley']);
    assert.equal(flood.shape.length, 2);
    assert.equal(flood.shape[1].length, 2, 'a hole stays a ring of its polygon');
    // an outline that is no alert: only what it has
    assert.deepEqual([areas[1].id, areas[1].kind, areas[1].severity, areas[1].title, areas[1].until], ['area_1', null, 0, 'A zone', null]);
});

test('an outline is thinned: points that move the line by less than about 500 m go, corners stay', { skip }, () => {
    const side = Array.from({ length: 200 }, (_, i) => i / 200);
    const dense = [...side.map((t) => [-80 + t, 43]), ...side.map((t) => [-79, 43 + t]), ...side.map((t) => [-79 - t, 44]), ...side.map((t) => [-80, 44 - t]), [-80, 43]];
    // a wobble of 100 m is noise; a bump of 5 km is the coast
    const wobble = dense.map(([x, y], i) => (i > 0 && i < 199 ? [x, y + (i % 2 ? 0.001 : 0)] : [x, y]));
    const bump = dense.map(([x, y], i) => (i === 100 ? [x, y - 0.05] : [x, y]));
    const out = py('out = [areas.simplify(r) for r in data["rings"]]', { rings: [dense, wobble, bump, square(0, 0, 1, 1)] });
    assert.deepEqual(out[0], [[-80, 43], [-79, 43], [-79, 44], [-80, 44], [-80, 43]]);
    assert.equal(out[1].length, 5);
    // (the bump and the point on each side of it, where the straight edge turns)
    assert.equal(out[2].length, 8);
    assert.ok(out[2].some(([, y]) => y === 42.95), 'the bump is kept');
    assert.deepEqual(out[3], square(0, 0, 1, 1));
});

test('the limits: the least severe are left out, and an answer that is too large or not GeoJSON is refused', { skip }, () => {
    const many = Array.from({ length: 520 }, (_, i) => canada(`A${i}`, { feature_id: `f${i}`, risk_colour_en: i < 10 ? 'red' : 'yellow' }));
    const [areas, dropped] = digest(many);
    assert.equal(areas.length, 500);
    assert.equal(dropped, 20);
    assert.ok(areas.slice(0, 10).every((a) => a.severity === 3), 'the red ones are all kept, first');
    const out = py('out = [areas.digest(b"x" * 2000001, "geojson", 0), areas.digest(b"not json", "geojson", 0), areas.digest(b"{\\"type\\": \\"Feature\\"}", "geojson", 0)]');
    assert.deepEqual(out.map((o) => o[0]), [null, null, null]);
    assert.match(out[0][2], /larger than 2 MB/);
    assert.match(out[1][2], /not JSON/);
    assert.match(out[2][2], /feature collection/);
});

test('a text longer than the limit says it was cut; a source that has more areas than it sent counts them as left out', { skip }, () => {
    const long = 'Heavy snow. '.repeat(400).trim();                    // 4,799 characters
    const [areas] = digest([canada('LONG', { alert_text_en: long, alert_text_fr: 'Court.' }), canada('SHORT', { feature_id: 's', alert_text_en: 'x'.repeat(4000) })]);
    const cut = areas.find((a) => a.id.includes('LONG')).text, whole = areas.find((a) => a.id.includes('SHORT')).text;
    assert.equal(cut.en.length, 4000);
    assert.ok(cut.en.endsWith(' [...]') && long.startsWith(cut.en.slice(0, -6)), 'cut at the limit, and marked');
    assert.equal(cut.fr, 'Court.');
    assert.equal(whole.en, 'x'.repeat(4000), 'a text of exactly the limit is whole and has no mark');
    // the Canadian feed is asked with limit=1000: when it says it has more, that is said, not hidden
    const out = py('out = [areas.digest(json.dumps({**data["doc"], "numberMatched": n}).encode(), "eccc_alerts", data["now"])[1] for n in (None, 2, 1300, True)]', { doc: { type: 'FeatureCollection', features: [canada('A'), canada('B', { feature_id: 'b' })] }, now: NOW });
    assert.deepEqual(out, [0, 0, 1298, 0]);
    // the size message says the limit it means
    const sizes = py(`import asyncio
class Reply:
    class content:
        @staticmethod
        async def iter_chunked(n):
            yield b"x" * 3_000_000
try:
    from weather_layers import fetcher
    def said(limit):
        try:
            asyncio.run(fetcher._read(Reply, limit))
        except fetcher.FetchError as err:
            return str(err)
    out = [said(2_000_000), said(2 * 1024 * 1024), said(1_000_000)]
except ImportError:
    out = None`);
    if (sizes) assert.deepEqual(sizes, ['the reply is larger than 2 MB', 'the reply is larger than 2 MB', 'the reply is larger than 1 MB']);
});

test('what a page gets: one language, a text once, times as text, and a tag that follows the content', { skip }, () => {
    const out = py(`read, dropped, _ = areas.digest(json.dumps(data["doc"]).encode(), "eccc_alerts", data["now"])
en = areas.public("alerts_canada", read, "en", data["now"], dropped)
fr = areas.public("alerts_canada", read, "fr", data["now"], dropped)
later = areas.public("alerts_canada", read, "en", data["now"] + 300, dropped)
out = [en, fr, areas.etag(en), areas.etag(fr), areas.etag(later),
       [areas.language("auto", "fr-CA"), areas.language("auto", "de"), areas.language("fr", "en"), areas.language("auto", None), areas.language("auto", "fr", ("en",))]]`,
    { doc: { type: 'FeatureCollection', features: [canada('WDW'), canada('WDW2', { feature_id: 'fea-2' })] }, now: NOW });
    const [en, fr, tagEn, tagFr, tagLater, languages] = out;
    assert.deepEqual(en.texts, ['Strong winds.']);
    assert.deepEqual(en.areas.map((a) => a.text), [0, 0]);
    assert.equal(en.areas[0].title, 'wind warning');
    // the short name says what it is: a watch is not a warning (the provider's own short name is "Wind")
    assert.equal(en.areas[0].short, 'wind warning');
    assert.equal(fr.areas[0].short, 'avertissement de vent');
    assert.equal(en.areas[0].until, '2026-12-27T02:00:00Z');
    assert.equal(fr.areas[0].title, 'avertissement de vent');
    assert.deepEqual(fr.texts, ['Vents forts.']);
    assert.notEqual(tagEn, tagFr);
    assert.equal(tagEn, tagLater, 'fetching the same areas again changes nothing for the page');
    assert.deepEqual(languages, ['fr', 'en', 'fr', 'en', 'en']);
});

test('settings: off at first, a language per feed, and a feed of your own under the user layer switches', { skip }, () => {
    const own = { name: 'My alerts', url: 'https://alerts.example.org/active.geojson', credit: 'Alerts: Example', credit_url: 'https://example.org/terms', confirm_rights: true };
    const out = py(`cat, _ = policy.read_catalogue(data["doc"])
s = policy.empty_settings()
steps = []
def merge(changes):
    global s
    merged, error = policy.merge_settings(s, changes, cat)
    if merged is not None:
        s = merged
    steps.append(error)
merge({"areas": {"alerts_canada": {"enabled": True, "language": "fr"}}})
merge({"areas": {"nope": {"enabled": True}}})
merge({"areas": {"alerts_canada": {"language": "de"}}})
merge({"user_areas": {"user_mine": data["own"]}})
merge({"allow_user_layers": True})
merge({"user_areas": {"user_mine": {**data["own"], "confirm_rights": False}}})
merge({"user_areas": {"mine": data["own"]}})
merge({"user_areas": {"user_mine": {**data["own"], "url": "http://192.168.1.5/alerts.json"}}})
merge({"user_areas": {"user_mine": data["own"]}})
with_own = policy.effective_catalogue(cat, s)
again = policy.read_settings(json.loads(json.dumps(s)), cat)
merge({"allow_user_layers": False})
without = policy.effective_catalogue(cat, s)
merge({"user_areas": {"user_mine": None}})
out = [steps, sorted(with_own["areas"]), with_own["sources"]["user_mine"], with_own["areas"]["user_mine"], again["areas"], sorted(without["areas"]), s["areas"], policy.masked_settings(s)["areas"]]`, { doc: catalogueDoc, own });
    const [steps, withOwn, source, feed, again, without, last, masked] = out;
    assert.equal(steps[0], null);
    assert.match(steps[1], /areas\.nope: unknown feed/);
    assert.match(steps[2], /areas\.alerts_canada\.language/);
    assert.match(steps[3], /Allow user layers/);
    assert.equal(steps[4], null);
    assert.match(steps[5], /confirm_rights/);
    assert.match(steps[6], /must start with user_/);
    assert.match(steps[7], /user_areas\.user_mine: url/);
    assert.equal(steps[8], null);
    assert.deepEqual(withOwn, [...BUILT_IN, 'user_mine']);
    assert.deepEqual(source, { name: 'My alerts', url: 'https://example.org/terms', credit: 'Alerts: Example', credit_short: 'Alerts: Example', requires_key: false, user: true });
    assert.deepEqual(feed, { name: 'My alerts', source: 'user_mine', url: own.url, reader: 'geojson', refresh: 600, user: true });
    // the stored record reads back the same
    assert.deepEqual(again.feeds, { alerts_canada: { enabled: true, language: 'fr' }, user_mine: { enabled: true } });
    assert.deepEqual(Object.keys(again.user.feeds), ['user_mine']);
    // switched off, a feed of your own leaves the catalogue and is kept for later
    assert.deepEqual(without, BUILT_IN);
    assert.deepEqual(last, { feeds: { alerts_canada: { enabled: true, language: 'fr' } }, user: { feeds: {}, sources: {} }, entities: {} });
    assert.deepEqual(masked, last);
});

test('a feed of your own: no key in its address, no address for other users, and its state survives the switch', { skip }, () => {
    const own = { name: 'My alerts', url: 'https://alerts.example.org/active.geojson', credit: 'Alerts: Example', credit_url: 'https://example.org/terms', confirm_rights: true };
    const out = py(`cat, _ = policy.read_catalogue(data["doc"])
s, _ = policy.merge_settings(policy.empty_settings(), {"allow_user_layers": True}, cat)
keyed = policy.merge_settings(s, {"user_areas": {"user_mine": {**data["own"], "url": data["own"]["url"] + "?format=geojson&apikey=SECRET"}}}, cat)[1]
s, e1 = policy.merge_settings(s, {"user_areas": {"user_mine": {**data["own"], "url": data["own"]["url"] + "?format=geojson"}}}, cat)
s, e2 = policy.merge_settings(s, {"areas": {"user_mine": {"language": "fr", "refresh": 900}}}, cat)
eff = policy.effective_catalogue(cat, s)
listed = areas.public_feeds(eff["areas"], s["areas"], eff["sources"], {"user_mine": {"error": "boom"}})
off, e3 = policy.merge_settings(s, {"allow_user_layers": False}, cat)
restarted = policy.read_settings(json.loads(json.dumps(off)), cat)
back, e4 = policy.merge_settings(restarted, {"allow_user_layers": True}, cat)
out = [keyed, [e1, e2, e3, e4], json.dumps([listed, policy.public_catalogue(eff, s)]), sorted(policy.effective_catalogue(cat, restarted)["areas"]), back["areas"]["feeds"], sorted(policy.effective_catalogue(cat, back)["areas"])]`, { doc: catalogueDoc, own });
    const [keyed, errors, seen, off, back, on] = out;
    assert.match(keyed, /user_areas\.user_mine: url: the address holds a key \("apikey"\)/);
    assert.deepEqual(errors, [null, null, null, null]);
    assert.ok(!seen.includes('alerts.example.org'), 'what every signed-in user reads does not hold the feed\'s address');
    assert.deepEqual(off, BUILT_IN);
    assert.deepEqual(back, { user_mine: { enabled: true, language: 'fr', refresh: 900 } }, 'off, a restart, and on again: as it was');
    assert.deepEqual(on, [...BUILT_IN, 'user_mine']);
});

test('how often a feed is checked: 5, 10, 15 or 30 minutes per feed, 10 until chosen', { skip }, () => {
    const own = { name: 'My alerts', url: 'https://alerts.example.org/active.geojson', credit: 'Alerts: Example', credit_url: 'https://example.org/terms', confirm_rights: true };
    const out = py(`cat, _ = policy.read_catalogue(data["doc"])
s, error = policy.merge_settings(policy.empty_settings(), {"allow_user_layers": True, "user_areas": {"user_mine": data["own"]}}, cat)
cat_all = policy.effective_catalogue(cat, s)
def listed(settings):
    return {k: v["refresh"] for k, v in areas.public_feeds(cat_all["areas"], settings["areas"], cat_all["sources"], {}).items()}
at_first = listed(s)
taken, refused = [], []
for value in (300, 600, 900, 1800):
    merged, error = policy.merge_settings(s, {"areas": {"alerts_canada": {"refresh": value}, "user_mine": {"refresh": 1800}}}, cat)
    taken.append([error, listed(merged)["alerts_canada"], listed(policy.read_settings(json.loads(json.dumps(merged)), cat))])
for value in (60, 301, 3600, 300.0, "300", True, None):
    merged, error = policy.merge_settings(s, {"areas": {"alerts_canada": {"refresh": value}}}, cat)
    refused.append([merged, error])
odd = json.loads(json.dumps(s))
odd["areas"]["feeds"]["alerts_canada"] = {"enabled": True, "refresh": 5}
out = [at_first, taken, refused, policy.read_settings(odd, cat)["areas"]["feeds"]["alerts_canada"]]`, { doc: catalogueDoc, own });
    const [atFirst, taken, refused, odd] = out;
    assert.deepEqual(atFirst, { alerts_canada: 600, alerts_germany: 600, alerts_norway: 600, alerts_united_states: 600, user_mine: 600 });
    assert.deepEqual(taken.map(([error, now]) => [error, now]), [[null, 300], [null, 600], [null, 900], [null, 1800]]);
    // the stored record reads back the same, and a feed of your own has the same choice
    assert.deepEqual(taken.map(([, , again]) => again), [300, 600, 900, 1800].map((r) => ({ alerts_canada: r, alerts_germany: 600, alerts_norway: 600, alerts_united_states: 600, user_mine: 1800 })));
    for (const [merged, error] of refused) {
        assert.equal(merged, null);
        assert.match(error, /areas\.alerts_canada\.refresh/);
    }
    assert.deepEqual(odd, { enabled: true }, 'an odd stored value is dropped');
});

const feature = (properties, ring = square(8, 50, 9, 51), more = {}) => ({ type: 'Feature', id: 'f1', geometry: ring && { type: 'Polygon', coordinates: [ring] }, properties, ...more });

test('names in capitals read as the same names; a test and a message that takes an alert back are no alert', { skip }, () => {
    const props = { IDENTIFIER: 'x1', EVENT: 'Storm', HEADLINE: 'Storm warning', SEVERITY: 'Severe', DESCRIPTION: 'Wind.', INSTRUCTION: 'Stay in.', ONSET: '2026-12-26T10:00:00Z', EXPIRES: '2026-12-27T10:00:00Z', AreaDesc: 'The coast' };
    const [[a], , ] = digest([feature(props)], 'geojson');
    assert.deepEqual([a.id, a.title, a.short, a.severity, a.kind, a.text, a.area, a.from, a.until], ['x1', 'Storm warning', 'Storm', 2, 'warning', 'Wind.\n\nStay in.', 'The coast', NOW - 7200, NOW + 79200]);
    assert.deepEqual(digest([feature({ ...props, STATUS: 'Test' }), feature({ ...props, MSGTYPE: 'Cancel' })], 'geojson')[0], []);
    // a message that expires before what it warns of begins: the end is not known, and the alert is not lost
    const [[late]] = digest([feature({ ...props, ONSET: '2026-12-28T00:00:00Z' })], 'geojson');
    assert.equal(late.until, null);
});

test('Germany: four levels in the colours its own maps give them, a warning or its early notice', { skip }, () => {
    const one = (SEVERITY, HEADLINE, id) => feature({ IDENTIFIER: id, EVENT: 'STURMB\u00d6EN', SEVERITY, HEADLINE, STATUS: 'Actual', MSGTYPE: 'Alert', EFFECTIVE: '2026-12-26T08:00:00Z', ONSET: '2026-12-26T10:00:00Z', EXPIRES: '2026-12-27T10:00:00Z' });
    const [areas] = digest([one('Minor', 'Amtliche WARNUNG', 'a'), one('Moderate', 'Amtliche WARNUNG', 'b'), one('Severe', 'Amtliche UNWETTERWARNUNG', 'c'), one('Extreme', 'Amtliche WARNUNG', 'd'), one('Severe', 'VORABINFORMATION UNWETTER', 'e')], 'dwd');
    assert.deepEqual(Object.fromEntries(areas.map((a) => [a.id, [a.severity, a.kind]])), { a: [1, 'warning'], b: [2, 'warning'], c: [3, 'warning'], d: [3, 'warning'], e: [3, 'watch'] });
    assert.equal(areas[0].from, NOW - 7200);
});

test('one alert sent in several features is one area of all their parts', { skip }, () => {
    const at = (x) => ({ type: 'Polygon', coordinates: [[[x, 50], [x + 1, 50], [x + 1, 51], [x, 51], [x, 50]]] });
    const one = (x, more = {}) => ({ ...feature({ IDENTIFIER: 'a', EVENT: 'STURMB\u00d6EN', HEADLINE: 'Amtliche WARNUNG', SEVERITY: 'Moderate', ONSET: '2026-12-26T10:00:00Z', EXPIRES: '2026-12-27T10:00:00Z', ...more }), geometry: at(x) });
    // (the third says the same part again)
    const [areas] = digest([one(6), one(8), one(8), one(10)], 'dwd');
    assert.deepEqual(areas.map((a) => [a.id, a.shape.map((polygon) => polygon[0][0][0])]), [['a', [6, 8, 10]]]);
    // the same id on another alert is not a part of it
    assert.equal(digest([one(6), one(8, { SEVERITY: 'Severe' })], 'dwd')[0][0].shape.length, 1);
});

test('the United States: two zones of one name are named once', { skip }, () => {
    assert.equal(digest([feature({ id: 'u', event: 'Flood Warning', severity: 'Severe', areaDesc: 'Lake, CA; Lake, CA; Placer, CA' })], 'nws')[0][0].area, 'Lake, CA; Placer, CA');
});

test('Norway: the name of the event is the title, and the hours beside the properties are read', { skip }, () => {
    const [[a]] = digest([feature({ id: 'n1', title: 'Kuling, Indre Skagerrak, 29 desember 03:00 UTC', event: 'gale', eventAwarenessName: 'Kuling', severity: 'Severe', area: 'Indre Skagerrak', description: 'Vind.', consequences: 'B\u00f8lger.', instruction: 'Bli inne.', status: 'Actual', type: 'Update' }, undefined, { when: { interval: ['2026-12-26T10:00:00+00:00', '2026-12-27T10:00:00+00:00'] } })], 'metno');
    assert.deepEqual([a.id, a.title, a.short, a.kind, a.severity, a.area, a.text, a.from, a.until], ['n1', 'Kuling', 'Kuling', 'warning', 2, 'Indre Skagerrak', 'Vind.\n\nB\u00f8lger.\n\nBli inne.', NOW - 7200, NOW + 79200]);
});

test('the United States: an alert that names zones waits for all their outlines, each fetched once and kept', { skip }, () => {
    const zoned = (id, zones, severity = 'Moderate') => feature({ id, event: 'Wind Advisory', severity, status: 'Actual', messageType: 'Alert', areaDesc: 'Two zones', affectedZones: zones.map((z) => `https://api.weather.gov/zones/${z}`), onset: '2026-12-26T10:00:00Z', ends: '2026-12-27T10:00:00Z' }, null);
    const doc = { type: 'FeatureCollection', features: [zoned('two', ['forecast/OHZ001', 'forecast/OHZ002']), zoned('one', ['forecast/OHZ001'], 'Severe'), zoned('gone', ['forecast/TXZ009']), feature({ id: 'storm', event: 'Tornado Warning', severity: 'Extreme', status: 'Actual' }), feature({ id: 'odd', event: 'Odd', affectedZones: ['https://elsewhere.example.org/zones/forecast/OHZ001', 'https://api.weather.gov/zones/../alerts'] }, null)] };
    const zone = (geometry) => ({ type: 'Feature', geometry, properties: {} });
    const out = py(`read, unsent, bare, problem = areas.read_answer(json.dumps(data["doc"]).encode(), "nws", data["now"])
zones = {}
steps = [[len(read), areas.zones_wanted(read, zones, data["now"])]]
def settled():
    kept, dropped, waiting = areas.settle(read, zones)
    steps.append([{a["id"]: len(a["shape"]) for a in kept}, dropped, waiting])
settled()
zones["forecast/OHZ001"] = {**areas.read_zone(json.dumps(data["a"]).encode()), "fetched": data["now"]}
settled()
zones["forecast/OHZ002"] = {**areas.read_zone(json.dumps(data["b"]).encode()), "fetched": data["now"]}
zones["forecast/TXZ009"] = {"shape": [], "fetched": data["now"]}
settled()
later = [sorted(areas.zones_wanted([{**a, "until": None} for a in read], zones, data["now"] + d * 86400)) for d in (1, 8, 121)]
out = [steps, later, zones["forecast/OHZ002"], areas.read_zone(b'{"geometry": null}'), areas.read_zone(b"x"), areas.zone_url("forecast/OHZ001")]`,
    { doc, now: NOW, a: zone({ type: 'Polygon', coordinates: [square(-84, 40, -83, 41)] }), b: zone({ type: 'GeometryCollection', geometries: [{ type: 'Polygon', coordinates: [square(-83, 40, -82, 41)] }, { type: 'MultiPolygon', coordinates: [[square(-83, 42, -82.9, 42.1)]] }] }) });
    const [steps, later, held, none, bad, url] = out;
    assert.deepEqual(steps[0], [4, { 'forecast/OHZ001': 2, 'forecast/OHZ002': 1, 'forecast/TXZ009': 1 }], 'an address that is no zone of the service is never asked for');
    assert.deepEqual(steps[1], [{ storm: 1 }, 0, 3]);
    assert.deepEqual(steps[2], [{ storm: 1, one: 1 }, 0, 2], 'an alert with a part of its outline would be a wrong one');
    assert.deepEqual(steps[3], [{ storm: 1, one: 1, two: 3 }, 1, 0], 'one whose zones have no outline is counted as left out');
    assert.deepEqual(later, [[], ['forecast/TXZ009'], ['forecast/OHZ001', 'forecast/OHZ002', 'forecast/TXZ009']]);
    assert.deepEqual(held.at, [-82.5, 40.5]);
    assert.deepEqual([none, bad, url], [null, null, 'https://api.weather.gov/zones/forecast/OHZ001']);
});

test('zones are asked for near home first: one of each state, then the nearest states, the most severe in each', { skip }, () => {
    const wanted = { 'forecast/TXZ001': 2, 'forecast/TXZ002': 3, 'forecast/OHZ001': 1, 'forecast/OHZ002': 1, 'forecast/OHZ003': 3 };
    const zones = { 'forecast/TXZ000': { at: [-99, 31] }, 'forecast/OHZ000': { at: [-83, 40] } };
    const out = py('out = [areas.zone_order(data["wanted"], {}, (41, -82)), areas.zone_order(data["wanted"], data["zones"], (41, -82)), areas.zone_order(data["wanted"], data["zones"], None)]', { wanted, zones });
    assert.deepEqual(out[0].slice(0, 2).map((k) => k.slice(9, 11)).sort(), ['OH', 'TX']);
    assert.deepEqual(out[1].map((k) => k.slice(9)), ['OHZ003', 'OHZ001', 'OHZ002', 'TXZ002', 'TXZ001']);
    assert.deepEqual(out[2].map((k) => k.slice(9)), ['OHZ003', 'TXZ002', 'TXZ001', 'OHZ001', 'OHZ002']);
});

test('a zone with a long coast is thinned to a few hundred points and its largest parts', { skip }, () => {
    const wavy = Array.from({ length: 2000 }, (_, i) => { const t = (i / 2000) * 2 * Math.PI, r = 1 + 0.06 * Math.sin(t * 90); return [-150 + r * Math.cos(t), 60 + r * Math.sin(t)]; });
    const islands = Array.from({ length: 60 }, (_, i) => [square(-140 + i / 10, 55, -139.95 + i / 10, 55.05)]);
    const out = py(`z = areas.read_zone(json.dumps(data).encode())
out = [len(z["shape"]), sum(len(r) for p in z["shape"] for r in p)]`, { geometry: { type: 'MultiPolygon', coordinates: [...islands, [[...wavy, wavy[0]]]] } });
    assert.equal(out[0], 8);
    assert.ok(out[1] <= 160, `${out[1]} points`);
});

test('alerts from an entity: read by the form of its attributes, each at the place it speaks for', { skip }, () => {
    const read = (state, attributes) => py('out = areas.entity_areas("sensor.alerts", data["state"], data["attributes"], [-79.4, 43.6], "Home", data["now"])', { state, attributes, now: NOW });
    const said = (list) => list.map((a) => [a.title ?? a.short, a.severity, a.kind, a.from, a.until]);
    // a list (NWS Alerts)
    const list = read('2', { Alerts: [{ Event: 'Wind Advisory', ID: 'w', Headline: 'Wind Advisory until noon', Severity: 'Moderate', Onset: '2026-12-26T10:00:00Z', Ends: '2026-12-27T10:00:00Z', AreasAffected: 'Erie' }, { Event: 'Flood Watch', ID: 'o', Ends: '2026-12-26T11:00:00Z' }] });
    assert.deepEqual(said(list), [['Wind Advisory until noon', 1, 'advisory', NOW - 7200, NOW + 79200]], 'one that has ended is left out');
    assert.deepEqual([list[0].at, list[0].shape, list[0].area, list[0].id], [[-79.4, 43.6], [], 'Erie', 'sensor.alerts.w']);
    // numbered attributes (Deutscher Wetterdienst; Environment Canada, whose title names the colour)
    assert.deepEqual(said(read('2', { warning_count: 1, warning_1: { x: 1 }, warning_1_name: 'FROST', warning_1_headline: 'Amtliche WARNUNG vor FROST', warning_1_level: 2, warning_1_start: '2026-12-26T10:00:00Z', warning_1_end: '2026-12-27T10:00:00Z' })), [['Amtliche WARNUNG vor FROST', 2, null, NOW - 7200, NOW + 79200]]);
    assert.deepEqual(said(read('1', { alert_1: 'Orange Warning - Snow Squall', alert_time_1: '2026-12-26T10:00:00Z', station: 's' })), [['Orange Warning - Snow Squall', 2, 'warning', NOW - 7200, null]]);
    // a colour for each hazard (M\u00e9t\u00e9o-France)
    assert.deepEqual(said(read('orange', { Orages: 'Orange', Inondation: 'Jaune', Canicule: 'Vert', attribution: 'x' })), [['Orages', 2, null, null, null], ['Inondation', 1, null, null, null]]);
    // one alert (MeteoAlarm; GeoSphere Austria), or only that there is one
    assert.deepEqual(said(read('on', { headline: 'Orange wind', event: 'Wind', severity: 'Severe', onset: '2026-12-26T10:00:00Z', expires: '2026-12-27T10:00:00Z' })), [['Orange wind', 2, null, NOW - 7200, NOW + 79200]]);
    assert.deepEqual(said(read('red', { type: 'black_ice', level: 'red', start: '2026-12-26T10:00:00Z', end: '2026-12-27T10:00:00Z' })), [['black ice', 3, null, NOW - 7200, NOW + 79200]]);
    assert.deepEqual(said(read('on', { friendly_name: 'Warning 1' })), [['Warning 1', 0, 'warning', null, null]]);
    for (const nothing of ['off', '0', 'unknown', 'unavailable', 'green', '']) assert.deepEqual(read(nothing, { friendly_name: 'Warning 1' }), [], nothing);
});

test('a feed from an entity: an entity and the place it speaks for, on at once, and no address to guard', { skip }, () => {
    const out = py(`cat, _ = policy.read_catalogue(data["doc"])
s = policy.empty_settings()
steps = []
def merge(changes):
    global s
    merged, error = policy.merge_settings(s, changes, cat)
    if merged is not None:
        s = merged
    steps.append(error)
good = {"name": "NWS Alerts", "entity": "sensor.nws_alerts", "place": "zone.home"}
merge({"entity_areas": {"entity_nws": good}})
merge({"entity_areas": {"nws": good}})
merge({"entity_areas": {"entity_b": {**good, "entity": "light.kitchen"}}})
merge({"entity_areas": {"entity_b": {**good, "place": "home"}}})
eff = policy.effective_catalogue(cat, s)
again = policy.read_settings(json.loads(json.dumps(s)), cat)
listed = areas.public_feeds(eff["areas"], s["areas"], eff["sources"], {})["entity_nws"]
merge({"areas": {"entity_nws": {"enabled": False}}})
off = s["areas"]["feeds"]
merge({"entity_areas": {"entity_nws": None}})
out = [steps, eff["sources"]["entity_nws"], again["areas"] == policy.merge_settings(policy.empty_settings(), {"entity_areas": {"entity_nws": good}}, cat)[0]["areas"], listed, off, s["areas"]]`, { doc: catalogueDoc });
    const [steps, source, same, listed, off, last] = out;
    assert.equal(steps[0], null);
    assert.match(steps[1], /must start with entity_/);
    assert.match(steps[2], /entity: a sensor/);
    assert.match(steps[3], /place: a zone/);
    assert.deepEqual([steps[4], steps[5]], [null, null]);
    assert.deepEqual(source, { name: 'NWS Alerts', credit: 'NWS Alerts', credit_short: 'NWS Alerts', requires_key: false, entity: true });
    assert.ok(same, 'the stored record reads back the same');
    assert.deepEqual([listed.enabled, listed.entity, listed.place, listed.user], [true, 'sensor.nws_alerts', 'zone.home', false]);
    assert.deepEqual(off, { entity_nws: { enabled: false } });
    assert.deepEqual(last, { feeds: {}, user: { feeds: {}, sources: {} }, entities: {} });
});

test('when a feed is checked next: not before its answer expires, and never more often than its source allows', { skip }, () => {
    const out = py(`cat, _ = policy.read_catalogue(data["doc"])
s, _ = policy.merge_settings(policy.empty_settings(), {"areas": {"alerts_norway": {"refresh": 300}, "alerts_canada": {"refresh": 300}}}, cat)
out = [[areas.next_after(1000, 1600, e) for e in (None, 1200, 2000, 99999999)],
       [areas.refresh_of(f, cat["areas"][f], s["areas"]) for f in ("alerts_norway", "alerts_canada")],
       [areas.language("auto", "nb-NO", ("en", "no")), areas.language("auto", "nn", ("en", "no")), areas.language("auto", "fr", ("en", "no")), areas.language("no", "en", ("en", "no"))]]`, { doc: catalogueDoc });
    assert.deepEqual(out, [[1600, 1600, 2001, 4600], [600, 300], ['no', 'no', 'en', 'no']]);
});

test('a feed of points: nothing to draw, and the feed list says how many entries had no outline', { skip }, () => {
    const point = (id) => feature({ id, title: 'M 4.5 quake' }, null, { geometry: { type: 'Point', coordinates: [1, 2, 3] } });
    const out = py(`read, unsent, bare, problem = areas.read_answer(json.dumps(data["doc"]).encode(), "geojson", data["now"])
feeds = {"user_quakes": {"name": "Quakes", "source": "user_quakes", "url": "https://x.example", "reader": "geojson", "refresh": 600, "user": True}}
listed = areas.public_feeds(feeds, {"feeds": {"user_quakes": {"enabled": True}}}, {}, {"user_quakes": {"areas": read, "bare": bare, "fetched": data["now"]}})
out = [len(read), bare, problem, listed["user_quakes"]["count"], listed["user_quakes"]["no_outline"]]`, { doc: { type: 'FeatureCollection', features: [point('a'), point('b'), point('c')] }, now: NOW });
    assert.deepEqual(out, [0, 3, null, 0, 3]);
});

test('an alert keeps its source\'s own word for its level, in the page\'s language', () => {
    const shape = { type: 'Polygon', coordinates: [square(0, 0, 1, 1)] };
    const read = (properties, reader, lang = 'en') => {
        const [areas] = digest([{ type: 'Feature', id: 'a', properties, geometry: shape }], reader);
        return py('out = areas.public("f", data["areas"], data["lang"])["areas"][0].get("level")', { areas, lang });
    };
    const canada = { alert_name_en: 'flood warning', alert_type: 'warning', risk_colour_en: 'orange', risk_colour_fr: 'orang\u00e9' };
    assert.deepEqual([read(canada, 'eccc_alerts'), read(canada, 'eccc_alerts', 'fr')], ['orange', 'orang\u00e9']);
    assert.equal(read({ event: 'Flood Warning', severity: 'Severe' }, 'nws'), 'Severe');
    assert.equal(read({ EVENT: 'STURMB\u00d6EN', SEVERITY: 'Moderate' }, 'dwd'), 'Moderate');
    assert.equal(read({ event: 'gale', severity: 'Moderate', riskMatrixColor: 'Yellow' }, 'metno'), 'Yellow', 'Norway names a colour');
    assert.equal(read({ title: 'A', level: 3 }, 'geojson'), null, 'a number is no word');
    assert.equal(read({ title: 'A', severity: 'Unknown' }, 'nws'), null);
});

/** The manager's own code, with stand-ins for Home Assistant and aiohttp: nothing is sent anywhere */
function manager(body, data = {}) {
    const script = `
import asyncio, json, sys, types
from importlib.machinery import ModuleSpec
from unittest.mock import MagicMock
sys.dont_write_bytecode = True
class Stand(types.ModuleType):
    def __getattr__(self, name):
        if name.startswith("__"): raise AttributeError(name)
        made = type(name, (Exception,), {}) if name.endswith("Error") else (lambda f: f) if name == "callback" else type(name, (), {"__init__": lambda self, *a, **k: None, "__class_getitem__": classmethod(lambda c, k: c)}) if name in ("Store", "HomeAssistant") else MagicMock()
        setattr(self, name, made); return made
class Find:
    def find_spec(self, name, path=None, target=None):
        return ModuleSpec(name, self, is_package=True) if name.split(".")[0] in ("homeassistant", "aiohttp", "voluptuous", "yarl") else None
    def create_module(self, spec): m = Stand(spec.name); m.__path__ = []; return m
    def exec_module(self, module): pass
sys.meta_path.insert(0, Find())
root = types.ModuleType("lcards_test"); root.__path__ = [sys.argv[1]]; sys.modules["lcards_test"] = root
from lcards_test.weather_layers import areas, manager, policy, stats
data = json.loads(sys.stdin.read())
manager.ZONE_APART = 0
asked, told, warned = [], [], []
manager._LOGGER = types.SimpleNamespace(warning=lambda *a: warned.append(a[0] % a[1:]), debug=lambda *a, **k: None, exception=lambda *a: warned.append(repr(a)))
manager._write_zones = lambda *a: None
class Hass:
    config = types.SimpleNamespace(latitude=41.0, longitude=-82.0)
    bus = types.SimpleNamespace(async_fire=lambda kind, what: told.append(what["feed"]))
    async def async_add_executor_job(self, fn, *args): return fn(*args)
def make(read, answer):
    m = manager.WeatherManager(Hass(), {"layers": {}, "sources": {}, "areas": {}}, "/nowhere")
    m._slots = asyncio.Semaphore(2)
    m.__class__ = type("Tested", (manager.WeatherManager,), {"feeds": {"us": {"source": "nws", "reader": "nws"}}})
    m._ast("us")["read"] = read
    m._keys = lambda: []
    async def settle(fid): pass
    m._settle = settle
    async def get(session, request, limit):
        key = request["url"].split("/zones/")[1]; asked.append(key)
        return answer(key)
    manager.async_get = get
    return m
out = None
${body}
print(json.dumps(out))`;
    const r = spawnSync('python3', ['-c', script, PKG], { input: JSON.stringify(data), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

test('a zone the source cannot give is set aside: the outlines behind it still come, and none of them counts as an alert check', { skip }, () => {
    const read = Array.from({ length: 14 }, (_, i) => ({ id: `a${i}`, severity: 2, zones: [`county/OHC${String(i).padStart(3, '0')}`] }));
    const zone = JSON.stringify({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [square(-83, 40, -82, 41)] }, properties: { name: 'X' } });
    const run = (/** @type {string} */ answer) => manager(`
m = make(data["read"], lambda key: (${answer}))
for _ in range(3):
    m._zones_busy = True; m._zones_next = 0
    asyncio.run(m._fetch_zones("us", m.feeds["us"]))
host = m.stats["hosts"]["api.weather.gov"]["hours"]
out = {"asked": asked, "held": sorted(m._zones), "aside": sorted(m._zones_aside), "warned": warned, "counts": [sum(c) for c in zip(*host.values())], "busy": m._zones_busy, "paused": m._zones_next > 0}`, { read, zone });
    // one bad zone at the front: asked once, the other thirteen are here after two rounds
    const one = run('500, {}, b"") if key.endswith("000") else (200, {}, data["zone"].encode()');
    assert.equal(one.asked.filter((/** @type {string} */ k) => k.endsWith('000')).length, 1);
    assert.equal(one.held.length, 13);
    assert.deepEqual([one.aside, one.warned, one.busy], [['county/OHC000'], [], false]);
    // (requests, alert checks): outlines are requests of the feed and no checks of it
    assert.deepEqual(one.counts, [14, 0]);
    // the source refuses: one question a round and one warning in the log
    const refused = run('429, {}, b""');
    assert.deepEqual([refused.asked.length, refused.held.length, refused.paused], [3, 0, true]);
    assert.equal(refused.warned.length, 1);
    assert.match(refused.warned[0], /outlines of weather areas us are paused, the source answers: status 429/);
    // everything fails: three in a row and the round ends
    assert.equal(run('500, {}, b""').asked.length, 9);
});
