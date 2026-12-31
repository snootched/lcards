/**
 * Weather layer counters (custom_components/lcards/weather_layers/stats.py): what each feed
 * asked for and got, by the hour for two days and by the day for thirty, and the requests
 * of the last day given back to the budget after a restart. Pure Python, run in python3.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PKG = fileURLToPath(new URL('../../custom_components/lcards/', import.meta.url));
const skip = spawnSync('python3', ['--version']).status !== 0 && 'python3 not available';
function py(body, data = {}) {
    const script = ['import json, sys', 'sys.dont_write_bytecode = True', 'sys.path.insert(0, sys.argv[1])', 'from weather_layers import stats, policy', 'data = json.loads(sys.stdin.read())', 'out = None', body, 'print(json.dumps(out))'].join('\n');
    const r = spawnSync('python3', ['-c', script, PKG], { input: JSON.stringify(data), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}
const T = (text) => Date.parse(text) / 1000;
const NOW = T('2026-12-26T14:30:00Z');

test('counting: a feed\'s five numbers and a host\'s two, by the hour', { skip }, () => {
    const out = py(`s = stats.empty()
k = stats.feed_key("clouds", "live_cloud_maps")
stats.add_feed(s, k, data["now"], requests=1, bytes=5000)
stats.add_feed(s, k, data["now"] + 60, requests=1, bytes=120, unchanged=1)
stats.add_feed(s, k, data["now"] + 3600, requests=1, failed=1)
stats.add_feed(s, stats.feed_key(stats.AREAS, "alerts_canada"), data["now"], requests=1, bytes=900, stored=1)
stats.add_host(s, "geo.weather.gc.ca", data["now"], requests=3, alerts=1)
stats.add_host(s, "", data["now"], requests=1)
out = [s, stats.public(s, data["now"] + 3700)]`, { now: NOW });
    const [s, pub] = out;
    const hour = String(T('2026-12-26T14:00:00Z')), next = String(T('2026-12-26T15:00:00Z'));
    assert.deepEqual(s.feeds['clouds|live_cloud_maps'].hours, { [hour]: [2, 5120, 0, 1, 0], [next]: [1, 0, 0, 0, 1] });
    assert.deepEqual(s.feeds['areas|alerts_canada'].hours[hour], [1, 900, 1, 0, 0]);
    assert.deepEqual(s.hosts, { 'geo.weather.gc.ca': { hours: { [hour]: [3, 1] }, days: {} } }, 'a request with no host is not counted against one');
    assert.deepEqual(pub.feed_fields, ['requests', 'bytes', 'stored', 'unchanged', 'failed']);
    assert.deepEqual(pub.feeds['clouds|live_cloud_maps'].last_day, [3, 5120, 0, 1, 1]);
    assert.deepEqual(pub.feeds['clouds|live_cloud_maps'].days, [['2026-12-26', 3, 5120, 0, 1, 1]], 'a day\'s total holds its hours that are still kept by the hour');
    assert.deepEqual(pub.hosts['geo.weather.gc.ca'].hours, [[Number(hour), 3, 1]]);
});

test('two days by the hour, then a total a day for thirty; what is older goes, and an emptied feed with it', { skip }, () => {
    const out = py(`s = stats.empty()
now = data["now"]
for h in range(0, 24 * 40):
    stats.add_feed(s, "radar|eccc", now - h * 3600, requests=1, bytes=10)
stats.add_feed(s, "old|gone", now - 45 * 86400, requests=7)
stats.roll(s, now)
e = s["feeds"]["radar|eccc"]
out = {"hours": len(e["hours"]), "oldest_hour": min(float(h) for h in e["hours"]), "days": sorted(e["days"]), "a_day": e["days"]["2026-12-20"],
       "total": sum(n[0] for n in e["hours"].values()) + sum(n[0] for n in e["days"].values()), "gone": "old|gone" in s["feeds"],
       "again": json.dumps(stats.roll(json.loads(json.dumps(s)), now), sort_keys=True) == json.dumps(s, sort_keys=True),
       "public_days": len(stats.public(s, now)["feeds"]["radar|eccc"]["days"])}`, { now: NOW });
    assert.equal(out.hours, 49, 'the running hour and the 48 before it');
    assert.equal(out.oldest_hour, T('2026-12-24T14:00:00Z'));
    assert.equal(out.days[0], '2026-11-26', 'thirty days back');
    assert.equal(out.days.at(-1), '2026-12-24', 'the day whose first hours are folded already');
    assert.deepEqual(out.a_day, [24, 240, 0, 0, 0]);
    assert.equal(out.gone, false);
    assert.equal(out.again, true, 'rolling twice changes nothing');
    assert.ok(out.total < 24 * 40 && out.total > 24 * 30);
    assert.equal(out.public_days, 31);
});

test('after a restart the budget has the last day\'s requests again, and lets go of them no sooner than it would have', { skip }, () => {
    const out = py(`s = stats.empty()
now = data["now"]
host = "geo.weather.gc.ca"
stats.add_host(s, host, now - 30 * 3600, requests=500)          # over a day ago: not the budget's any more
stats.add_host(s, host, now - 5 * 3600, requests=1900, alerts=100)
stats.add_host(s, host, now - 60, requests=99, alerts=4)
kept = stats.read(json.loads(json.dumps(s)))                    # written, and read at the next start
sent, alerts = stats.host_times(kept, host, now)
allowed, _ = policy.budget_allows(sent, now)
one_more, sent2 = policy.budget_allows(sent + [now], now)
later, _ = policy.budget_allows(sent, now + 19.5 * 3600)        # the 1,900 of five hours ago are let go after their hour's end plus a day
out = {"sent": len(sent), "alerts": len(alerts), "newest": max(sent) <= now, "allowed": allowed, "one_more": one_more, "later": later,
       "alert_allowed": policy.alert_allows(alerts, sent, now)[0], "none": stats.host_times(kept, "other.example.org", now),
       "bad": stats.read({"version": 1, "feeds": {"x": {"hours": {"abc": [1, 2, 3, 4, 5], "3600": [1, 2], "7200": [1, -2, 3, 4, 5], "10800": [1, 2, 3, 4, 5]}}}, "hosts": "nope"}),
       "old": stats.read({"version": 99, "feeds": {"x": {"hours": {"3600": [1, 2, 3, 4, 5]}}}})}`, { now: NOW });
    assert.equal(out.sent, 1999);
    assert.equal(out.alerts, 104);
    assert.equal(out.newest, true, 'no request is put in the future');
    assert.equal(out.allowed, true, 'one request is left of the day\'s 2,000');
    assert.equal(out.one_more, false, 'and after it, none');
    assert.equal(out.later, true);
    assert.equal(out.alert_allowed, true);
    assert.deepEqual(out.none, [[], []]);
    assert.deepEqual(out.bad, { version: 1, feeds: { x: { hours: { 10800: [1, 2, 3, 4, 5] }, days: {} } }, hosts: {} }, 'only whole counters are read');
    assert.deepEqual(out.old, { version: 1, feeds: {}, hosts: {} });
});

test('a feed\'s bytes are what came over the line: the declared length of a packed reply, else the body\'s', { skip }, () => {
    const got = py(`
body = b"x" * 3000
out = [
    stats.wire_bytes({"content-encoding": "gzip", "content-length": "250"}, body),
    stats.wire_bytes({"content-length": "3000"}, body),
    stats.wire_bytes({"content-encoding": "gzip"}, body),
    stats.wire_bytes({"content-encoding": "gzip", "content-length": "many"}, body),
    stats.wire_bytes({"content-encoding": "gzip", "content-length": "9000"}, body),
    stats.wire_bytes({}, b""),
]
`);
    // (packed: 250; not packed: the body; packed in pieces, an unreadable or an impossible length: the body)
    assert.deepEqual(got, [250, 3000, 3000, 3000, 3000, 0]);
});

test('the counters import nothing from Home Assistant', () => {
    const r = spawnSync('grep', ['-n', 'homeassistant', `${PKG}weather_layers/stats.py`], { encoding: 'utf8' });
    assert.equal(r.stdout.trim(), '');
});
