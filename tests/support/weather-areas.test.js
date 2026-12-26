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

test('the catalogue has the Canadian alerts feed, and a bad feed is left out', { skip }, () => {
    const bad = structuredClone(catalogueDoc);
    bad.areas.latest = bad.areas.alerts_canada;                       // a route word
    bad.areas.nowhere = { ...bad.areas.alerts_canada, source: 'nobody' };
    bad.areas.odd = { ...bad.areas.alerts_canada, reader: 'xml' };
    const out = py('cat, problems = policy.read_catalogue(data["doc"])\nbad, bad_problems = policy.read_catalogue(data["bad"])\nout = [cat["areas"], problems, sorted(bad["areas"]), len(bad_problems)]', { doc: catalogueDoc, bad });
    assert.deepEqual(Object.keys(out[0]), ['alerts_canada']);
    assert.equal(out[0].alerts_canada.source, 'eccc');
    assert.equal(out[0].alerts_canada.reader, 'eccc_alerts');
    assert.equal(out[0].alerts_canada.refresh, 600, 'every 10 minutes until an administrator chooses');
    assert.deepEqual(out[1], []);
    assert.deepEqual(out[2], ['alerts_canada']);
    assert.equal(out[3], 3);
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
    assert.deepEqual(withOwn, ['alerts_canada', 'user_mine']);
    assert.deepEqual(source, { name: 'My alerts', url: 'https://example.org/terms', credit: 'Alerts: Example', credit_short: 'Alerts: Example', requires_key: false, user: true });
    assert.deepEqual(feed, { name: 'My alerts', source: 'user_mine', url: own.url, reader: 'geojson', refresh: 600, user: true });
    // the stored record reads back the same
    assert.deepEqual(again.feeds, { alerts_canada: { enabled: true, language: 'fr' }, user_mine: { enabled: true } });
    assert.deepEqual(Object.keys(again.user.feeds), ['user_mine']);
    // switched off, a feed of your own leaves the catalogue and is kept for later
    assert.deepEqual(without, ['alerts_canada']);
    assert.deepEqual(last, { feeds: { alerts_canada: { enabled: true, language: 'fr' } }, user: { feeds: {}, sources: {} } });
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
    assert.deepEqual(off, ['alerts_canada']);
    assert.deepEqual(back, { user_mine: { enabled: true, language: 'fr', refresh: 900 } }, 'off, a restart, and on again: as it was');
    assert.deepEqual(on, ['alerts_canada', 'user_mine']);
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
    assert.deepEqual(atFirst, { alerts_canada: 600, user_mine: 600 });
    assert.deepEqual(taken.map(([error, now]) => [error, now]), [[null, 300], [null, 600], [null, 900], [null, 1800]]);
    // the stored record reads back the same, and a feed of your own has the same choice
    assert.deepEqual(taken.map(([, , again]) => again), [300, 600, 900, 1800].map((r) => ({ alerts_canada: r, user_mine: 1800 })));
    for (const [merged, error] of refused) {
        assert.equal(merged, null);
        assert.match(error, /areas\.alerts_canada\.refresh/);
    }
    assert.deepEqual(odd, { enabled: true }, 'an odd stored value is dropped');
});
