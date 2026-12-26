/**
 * A user's own weather layer as the Weather sources page edits it
 * (src/panels/components/weather-user-layer-form.js): the form's draft, what it
 * lacks, and the catalogue entry it becomes. The integration's own checker
 * (policy.py read_user_layer) is then run on every entry the form builds, so the
 * form never sends what the server refuses.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { emptyDraft, exampleDraft, draftFromLayer, draftProblems, layerFromDraft, userLayerId, keyInAddress, emptyAreaDraft, areaDraftProblems } from '../../src/panels/components/weather-user-layer-form.js';

const PKG = fileURLToPath(new URL('../../custom_components/lcards/', import.meta.url));
const catalogue = JSON.parse(readFileSync(`${PKG}weather_layers/catalogue.json`, 'utf8'));
const skip = spawnSync('python3', ['--version']).status !== 0 && 'python3 not available';

const good = (over = {}) => ({ ...emptyDraft(), name: 'My radar', url: 'https://tiles.example.org/{z}/{x}/{y}.png', credit: 'Radar: Example', creditUrl: 'https://example.org/terms', rights: true, ...over });
const DRAFTS = {
    tiles: good(),
    tiles_box_dated: good({ url: 'https://tiles.example.org/{time}/{z}/{x}/{y}.png', mode: 'dated', box: true, west: -10.5, south: 49.5, east: 2.5, north: 61, replaces: 'radar_north_america', history: 'PT3H' }),
    wms_dated: good({ type: 'wms', url: 'https://maps.example.org/wms', wmsLayers: 'rain', mode: 'dated', step: 'PT30M' }),
    wms_mercator: good({ type: 'wms', url: 'https://maps.example.org/wms', wmsLayers: 'rain', projection: 'web_mercator', version: '1.1.1' }),
    picture: good({ type: 'image', url: 'https://example.org/latest.png', step: 'PT3H', history: 'PT0S', kind: 'field' }),
    keyed: good({ needsKey: true, keyIn: 'header', keyName: 'X-API-Key', refresh: 5 }),
    // the form's own "Fill in an example", once the user has confirmed
    example: { ...exampleDraft(), rights: true },
};

test('an id comes from the name', () => {
    assert.equal(userLayerId('My Radar'), 'user_my_radar');
    assert.equal(userLayerId('  Météo: pluie (1 h) '), 'user_meteo_pluie_1_h');
    assert.equal(userLayerId('!!!'), 'user_');
    assert.ok(userLayerId('x'.repeat(80)).length <= 45);
});

test('what a draft lacks is said by field, and a good draft lacks nothing', () => {
    assert.deepEqual(Object.keys(draftProblems(emptyDraft())).sort(), ['credit', 'creditUrl', 'name', 'rights', 'url']);
    for (const [name, draft] of Object.entries(DRAFTS)) assert.deepEqual(draftProblems(draft), {}, name);
    const lacks = (over, o) => draftProblems(good(over), o);
    assert.match(lacks({ url: 'http://tiles.example.org/{z}/{x}/{y}.png' }).url, /https/);
    assert.equal(lacks({ url: 'http://192.168.1.5/{z}/{x}/{y}.png' }, { allowLocal: true }).url, undefined);
    assert.match(lacks({ url: 'https://tiles.example.org/tile.png' }).url, /\{z\}, \{x\} and \{y\}/);
    assert.match(lacks({ type: 'image', url: 'https://example.org/a.png', mode: 'dated' }).url, /\{time\} or \{date\}/);
    assert.match(lacks({ url: 'https://tiles.example.org/{time}/{z}/{x}/{y}.png' }).url, /A picture for each time/);
    assert.match(lacks({ type: 'wms', url: 'https://maps.example.org/wms' }).wmsLayers, /layer name/);
    assert.match(lacks({ box: true, west: 1 }).box, /all four/);
    assert.match(lacks({ box: true, west: 170, south: 0, east: -170, north: 10 }).box, /cannot cross 180/);
    assert.match(lacks({ box: true, west: -190, south: 0, east: 10, north: 10 }).box, /-180 to 180/);
    assert.match(lacks({ refresh: 2 }).refresh, /5 minutes/);
    assert.match(lacks({ needsKey: true }).keyName, /name the key is sent under/);
    assert.match(lacks({ rights: false }).rights, /Confirm/);
    assert.match(lacks({ name: '???' }).name, /letter or a digit/);
    assert.match(lacks({}, { taken: ['user_my_radar'] }).name, /Another layer/);
    assert.equal(lacks({ id: 'user_my_radar' }, { taken: ['user_my_radar'] }).name, undefined, 'the layer being changed keeps its own id');
});

test('a draft becomes a catalogue entry, and a stored entry opens as the same draft', () => {
    const { id, entry } = layerFromDraft(DRAFTS.tiles_box_dated);
    assert.equal(id, 'user_my_radar');
    assert.deepEqual(entry.layer.fetch, { type: 'xyz', url: 'https://tiles.example.org/{time}/{z}/{x}/{y}.png', projection: 'web_mercator' });
    assert.deepEqual(entry.layer.time, { mode: 'dated', basis: 'observed', step: 'PT10M', lag: 'PT10M', max_gap: 'PT20M', past: 'PT3H' });
    assert.deepEqual([entry.layer.coverage, entry.layer.extent, entry.layer.replaces, entry.layer.refresh], [[-10.5, 49.5, 2.5, 61], 'coverage', 'radar_north_america', 600]);
    assert.equal(entry.confirm_rights, true);
    assert.deepEqual(layerFromDraft(DRAFTS.wms_dated).entry.layer.fetch.params, { LAYERS: 'rain', TIME: '{time}' });
    assert.deepEqual(layerFromDraft(DRAFTS.picture).entry.layer.time, { mode: 'latest', basis: 'published', from: 'last_modified', step: 'PT3H' });
    assert.deepEqual(layerFromDraft(DRAFTS.keyed).entry.source.auth, { in: 'header', name: 'X-API-Key' });
    assert.equal('auth' in layerFromDraft(DRAFTS.tiles).entry.source, false);
    // (a key is never part of an entry: it is saved apart, under Sources)
    assert.ok(!JSON.stringify(layerFromDraft(DRAFTS.keyed).entry).toLowerCase().includes('secret'));
    for (const [name, draft] of Object.entries(DRAFTS)) {
        const built = layerFromDraft(draft);
        const again = draftFromLayer(built.id, built.entry.layer, built.entry.source);
        // editing asks for the confirmation again, and the id is now the stored one
        assert.deepEqual({ ...again, rights: true, id: '' }, { ...draft, id: '' }, name);
        assert.equal(again.rights, false);
    }
});

test('the integration accepts every entry the form builds', { skip }, () => {
    const entries = Object.fromEntries(Object.entries(DRAFTS).map(([name, draft]) => [name, layerFromDraft({ ...draft, name: `${draft.name} ${name}` })]));
    const script = [
        'import json, sys',
        'sys.dont_write_bytecode = True',
        'sys.path.insert(0, sys.argv[1])',
        'from weather_layers import policy',
        'data = json.loads(sys.stdin.read())',
        'cat, _ = policy.read_catalogue(data["doc"])',
        'settings, _ = policy.merge_settings(policy.empty_settings(), {"allow_user_layers": True}, cat)',
        'out = {}',
        'for name, built in data["entries"].items():',
        '    settings2, err = policy.merge_settings(settings, {"user_layers": {built["id"]: built["entry"]}}, cat)',
        '    out[name] = err',
        'print(json.dumps(out))',
    ].join('\n');
    const r = spawnSync('python3', ['-c', script, PKG], { input: JSON.stringify({ doc: catalogue, entries }), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    for (const [name, error] of Object.entries(JSON.parse(r.stdout))) assert.equal(error, null, name);
});

test('a key in the address is refused in the form, by the same names as the integration; the key field is never part of the layer', { skip }, () => {
    const urls = [
        'https://t.example.org/{z}/{x}/{y}.png', 'https://t.example.org/{z}/{x}/{y}.png?style=dark&v=2', 'https://t.example.org/{z}/{x}/{y}.png?monkey=1&keyboard=2&tokens=3',
        ...['key', 'KEY', 'appid', 'apikey', 'api_key', 'api-key', 'token', 'access_token', 'auth', 'secret', 'client_secret', 'password', 'sig', 'signature', 'subscription-key', 'x-api-key', 'license_key', 'api%5Fkey']
            .map((n) => `https://t.example.org/{z}/{x}/{y}.png?a=1&${n}=abc`),
    ];
    const script = ['import json, sys', 'sys.dont_write_bytecode = True', 'sys.path.insert(0, sys.argv[1])', 'from weather_layers import policy',
        'print(json.dumps([policy.key_problem(u) is not None for u in json.loads(sys.stdin.read())]))'].join('\n');
    const r = spawnSync('python3', ['-c', script, PKG], { input: JSON.stringify(urls), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const server = JSON.parse(r.stdout);
    assert.deepEqual(urls.map((u) => keyInAddress(u) !== null), server, 'the form and the integration agree on every address');
    assert.deepEqual(server.slice(0, 3), [false, false, false]);
    assert.ok(server.slice(3).every(Boolean));
    assert.match(draftProblems(good({ url: urls[5] })).url, /holds a key \("appid"\).*The source needs a key/);
    assert.match(areaDraftProblems({ ...emptyAreaDraft(), name: 'A', url: 'https://a.example.org/x.geojson?token=1', credit: 'c', creditUrl: 'https://example.org', rights: true }).url, /holds a key \("token"\)/);
    // the key typed in the form goes beside the layer, never into it
    const { entry } = layerFromDraft(good({ needsKey: true, keyName: 'appid', key: 'S3CRET' }));
    assert.ok(!JSON.stringify(entry).includes('S3CRET'));
    assert.equal(draftFromLayer('user_x', entry.layer, entry.source).key, '');
});

test('the example lacks only the confirmation', () => {
    assert.deepEqual(draftProblems(exampleDraft()), { rights: 'Confirm that you may use this source.' });
    assert.equal(layerFromDraft(exampleDraft()).id, 'user_earth_at_night');
});
