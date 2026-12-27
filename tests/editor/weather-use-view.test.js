/**
 * The Use section of the Weather sources page (src/panels/components/weather-use-view.js):
 * the integration's counters as lines of text.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useRows, hostRows, limitLines, useTotals, hostTiles, useTiles, USE_SORTS } from '../../src/panels/components/weather-use-view.js';

const catalogue = {
    sources: { eccc: { name: 'Environment Canada' }, live: { name: 'Live cloud maps' }, cm: { name: 'Cloudy Marble' } },
    layers: {
        clouds: { name: 'Clouds', source: 'live', sources: [{ source: 'live' }, { source: 'cm' }] },
        radar: { name: 'Radar', source: 'eccc', sources: [{ source: 'eccc' }] },
        wind: { name: 'Wind', source: 'eccc', sources: [{ source: 'eccc' }] },
    },
};
const stats = {
    feed_fields: ['requests', 'bytes', 'stored', 'unchanged', 'failed'],
    limits: { requests_per_day: 2000, requests_per_minute: 30, alert_checks_per_day: 600, at_once: 2, user_frames_per_hour: 60, user_requests_per_hour: 1000, user_min_refresh: 300, tiles_per_frame: 64, picture_bytes: 20 * 1024 * 1024, cache_max_mb: 500 },
    feeds: {
        'radar|eccc': { last_day: [240, 40 * 1024 * 1024, 230, 8, 2] },
        'clouds|live': { last_day: [8, 3 * 1024 * 1024, 3, 5, 0] },
        'areas|alerts_canada': { last_day: [144, 30 * 1024 * 1024, 12, 132, 0] },
        'wind|eccc': { last_day: [0, 0, 0, 0, 0] },
    },
    hosts: { 'geo.weather.gc.ca': { last_day: [1850, 144] }, 'clouds.example.org': { last_day: [8, 0] }, 'idle.example.org': { last_day: [0, 0] } },
    cache: [
        { layer: 'radar', source: 'eccc', in_use: true, frames: 32, bytes: 7 * 1024 * 1024, needs_frames: 31, needs_bytes: 6.8 * 1024 * 1024 },
        { layer: 'clouds', source: 'live', in_use: true, frames: 2, bytes: 1.8 * 1024 * 1024, needs_frames: 9, needs_bytes: 8.1 * 1024 * 1024 },
        { layer: 'clouds', source: 'cm', in_use: false, frames: 1, bytes: 900 * 1024, needs_frames: 9, needs_bytes: null },
        { layer: 'wind', source: 'eccc', in_use: true, frames: 0, bytes: 0, needs_frames: 82, needs_bytes: null },
    ],
};

test('a line per feed that holds or asked for something: layers in the catalogue\'s order, then area feeds', () => {
    const rows = useRows(stats, catalogue, { alerts_canada: { name: 'Weather alerts, Canada' } });
    assert.deepEqual(rows.map((r) => r.key), ['clouds|cm', 'clouds|live', 'radar|eccc', 'areas|alerts_canada'], 'a feed with nothing held and nothing asked has no line');
    const [cm, live, radar, alerts] = rows;
    assert.equal(live.name, 'Clouds (Live cloud maps)', 'a layer with several sources says which');
    assert.equal(radar.name, 'Radar');
    assert.equal(radar.held, '32 pictures, 7.0 MB now');
    assert.equal(radar.needs, 'about 6.8 MB when full (31 pictures)');
    assert.equal(radar.day, 'last 24 hours: 240 requests, 40.0 MB · 230 new · 8 with nothing new · 2 failed');
    assert.equal(radar.failed, 2);
    assert.equal(cm.inUse, false);
    assert.equal(cm.held, '1 picture, 900 KB now');
    assert.equal(cm.needs, '9 pictures when full', 'no size until it has pictures of its own to go by... or none stored with a size');
    assert.equal(cm.day, 'nothing asked for in the last 24 hours');
    assert.deepEqual([alerts.area, alerts.name, alerts.held, alerts.source], [true, 'Weather alerts, Canada', '', 'alerts_canada']);
    assert.equal(alerts.day, 'last 24 hours: 144 requests, 30.0 MB · 12 new · 132 with nothing new');
    assert.deepEqual(useRows(null, catalogue), []);
});

test('a provider\'s requests stand against the limit, and the limits are said in words', () => {
    const hosts = hostRows(stats);
    assert.deepEqual(hosts.map((h) => h.host), ['geo.weather.gc.ca', 'clouds.example.org'], 'the busiest first; one that was asked nothing is left out');
    assert.equal(hosts[0].text, '1,850 of 2,000 requests in the last 24 hours · 144 of 600 alert checks');
    assert.equal(hosts[0].near, true, 'within a tenth of the limit');
    assert.equal(hosts[1].text, '8 of 2,000 requests in the last 24 hours');
    assert.equal(hosts[1].near, false);
    const lines = limitLines(stats.limits);
    assert.equal(lines.length, 4);
    assert.match(lines[0], /at most 2,000 requests in 24 hours and 30 in a minute, 2 at a time/);
    assert.match(lines[1], /up to 600 in 24 hours/);
    assert.match(lines[2], /60 pictures and 1,000 requests an hour, each checked every 5 minutes at the most, up to 64 tiles/);
    assert.match(lines[3], /at most 20\.0 MB; the cache holds 500 MB/);
    assert.deepEqual(limitLines(null), []);
    for (const line of lines) assert.ok(!line.includes('\u2014'));
});

test('Usage, the totals: the hosts\' requests, what the feeds were sent, and the host closest to a limit', () => {
    const totals = useTotals({ ...stats, host_sources: { 'geo.weather.gc.ca': 'eccc' } }, catalogue);
    assert.equal(totals.requests, 1858, 'the hosts\' own count: a host is asked for more than pictures');
    assert.equal(totals.bytes, 73 * 1024 * 1024);
    assert.equal(totals.stored, 245);
    assert.equal(totals.failed, 2);
    assert.deepEqual(totals.closest, { host: 'geo.weather.gc.ca', name: 'Environment Canada', requests: 1850, limit: 2000 });
    assert.equal(useTotals(null).closest, null);
    assert.equal(useTotals({ hosts: { a: { last_day: [0, 0] } } }).closest, null, 'nothing asked: no host is close to anything');
});

test('Usage, a tile per host: the most asked first, named after its source when the server says whose it is', () => {
    const tiles = hostTiles({ ...stats, host_sources: { 'geo.weather.gc.ca': 'eccc', 'gone.example.org': 'removed' } }, catalogue);
    assert.deepEqual(tiles.map((t) => t.host), ['geo.weather.gc.ca', 'clouds.example.org', 'idle.example.org'], 'a host asked nothing still has its tile');
    assert.equal(tiles[0].name, 'Environment Canada');
    assert.equal(tiles[0].line, '1,850 of 2,000 requests');
    assert.equal(tiles[0].alertLine, 'Alert checks 144 of 600');
    assert.equal(tiles[0].near, true);
    assert.ok(Math.abs(tiles[0].share - 0.925) < 1e-9);
    assert.equal(tiles[1].name, 'clouds.example.org', 'a server that does not say whose a host is: its address');
    assert.equal(tiles[1].alertLine, '');
    assert.equal(tiles[2].line, 'None');
    assert.equal(tiles[2].share, 0);
});

test('Usage, a tile per feed, sorted by the chip picked', () => {
    const feeds = { alerts_canada: { name: 'Weather alerts, Canada' } };
    assert.deepEqual(USE_SORTS.map(([value]) => value), ['bytes', 'requests', 'cache', 'failed']);
    const byBytes = useTiles(stats, catalogue, feeds);
    assert.deepEqual(byBytes.map((t) => t.key), ['radar|eccc', 'areas|alerts_canada', 'clouds|live', 'clouds|cm']);
    assert.equal(byBytes[0].line, '40.0 MB · 240 requests');
    assert.equal(byBytes[0].now, 7 * 1024 * 1024);
    assert.equal(byBytes[0].full, 6.8 * 1024 * 1024);
    assert.equal(byBytes[1].area, true);
    assert.equal(byBytes[3].full, null, 'a feed with no size to go by');
    assert.deepEqual(useTiles(stats, catalogue, feeds, 'requests').map((t) => t.key).slice(0, 2), ['radar|eccc', 'areas|alerts_canada']);
    assert.deepEqual(useTiles(stats, catalogue, feeds, 'cache').map((t) => t.key), ['clouds|live', 'radar|eccc', 'clouds|cm', 'areas|alerts_canada'], 'by the larger of now and when full');
    assert.equal(useTiles(stats, catalogue, feeds, 'failed')[0].key, 'radar|eccc');
    assert.deepEqual(useTiles(null, catalogue), []);
});
