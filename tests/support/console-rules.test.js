/**
 * Console state rules (custom_components/lcards/console_rules.py): scopes,
 * declarations, what a write stores and delivers, the limits. Pure Python with
 * no Home Assistant imports, run in python3 like device-access.test.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MODULE = fileURLToPath(new URL('../../custom_components/lcards/console_rules.py', import.meta.url));
const python = spawnSync('python3', ['--version']);
const skip = python.status !== 0 && 'python3 not available';

/**
 * Run a list of steps against one store. A step is [function name, ...args];
 * the string "$store" stands for the store, and a ref is a two item list.
 * Returns each step's result, then the store as the last item.
 */
function run(steps, store = null) {
    const script = [
        'import importlib.util, json, sys',
        'spec = importlib.util.spec_from_file_location("console_rules", sys.argv[1])',
        'm = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)',
        'data = json.loads(sys.stdin.read())',
        'store = m.read_store(data["store"]) if data["store"] is not None else m.empty_store()',
        'out = []',
        'for name, *args in data["steps"]:',
        '    args = [store if a == "$store" else (tuple(a) if name in ("apply_set", "snapshot", "stored_values") and isinstance(a, list) and len(a) == 2 and all(isinstance(x, str) for x in a) else a) for a in args]',
        '    out.append(getattr(m, name)(*args))',
        'out.append(store)',
        'print(json.dumps(out))',
    ].join('\n');
    const r = spawnSync('python3', ['-I', '-c', script, MODULE], { input: JSON.stringify({ steps, store }), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

const WEATHER = {
    field: { type: 'string', default: null },
    'layer.clouds.on': { type: 'boolean', default: true },
    'layer.clouds.opacity': { type: 'number', default: 0.5 },
    'time.offset_h': { type: 'number', default: 0, saved: false },
};
const DEV_A = ['device', 'aaaa-1111'];
const DEV_B = ['device', 'bbbb-2222'];

test('names: console ids, keys and values', { skip }, () => {
    const out = run([
        ['valid_console', 'weather'], ['valid_console', 'Weather'], ['valid_console', ''], ['valid_console', 'a'.repeat(33)],
        ['valid_key', 'layer.clouds.on'], ['valid_key', 'Layer'], ['valid_key', 'a b'], ['valid_key', 'k'.repeat(65)],
        ['clean_value', 1.5], ['clean_value', true], ['clean_value', 'x'.repeat(256)], ['clean_value', 'x'.repeat(257)], ['clean_value', [1]], ['clean_value', null],
    ]);
    assert.deepEqual(out.slice(0, 8), [true, false, false, false, true, false, false, false]);
    assert.deepEqual(out.slice(8, 14).map((r) => r[0]), [true, true, true, false, false, true]);
});

test('an undeclared console is device scope and needs a device id', { skip }, () => {
    const out = run([
        ['scope_of', '$store', 'mine'],
        ['record_ref', '$store', 'mine', 'aaaa-1111', 'user1'],
        ['record_ref', '$store', 'mine', null, 'user1'],
        ['record_ref', '$store', 'mine', '../etc', 'user1'],
    ]);
    assert.equal(out[0], 'device');
    assert.deepEqual(out[1], [DEV_A, null]);
    assert.equal(out[2][0], null);
    assert.match(out[2][1], /device_id/);
    assert.equal(out[3][0], null);
});

test('the scope comes from the declaration, never from the caller', { skip }, () => {
    const out = run([
        ['apply_declare', '$store', 'weather', 'shared', WEATHER],
        ['apply_declare', '$store', 'mine', 'user', {}],
        ['record_ref', '$store', 'weather', 'aaaa-1111', 'user1'],
        ['record_ref', '$store', 'mine', 'aaaa-1111', 'user1'],
    ]);
    assert.deepEqual(out[0], [true, null]);
    assert.deepEqual(out[2], [['shared', ''], null]);
    assert.deepEqual(out[3], [['user', 'user1'], null]);
});

test('two devices stay apart; a null removes a key; the empty record goes', { skip }, () => {
    const out = run([
        ['apply_set', '$store', 'weather', DEV_A, { field: 'clouds', zoom: 2 }],
        ['apply_set', '$store', 'weather', DEV_B, { field: 'rain' }],
        ['stored_values', '$store', 'weather', DEV_A],
        ['stored_values', '$store', 'weather', DEV_B],
        ['apply_set', '$store', 'weather', DEV_A, { field: null }],
        ['apply_set', '$store', 'weather', DEV_A, { zoom: null }],
    ]);
    assert.deepEqual(out[0], [{ field: 'clouds', zoom: 2 }, true, null]);
    assert.deepEqual(out[2], { field: 'clouds', zoom: 2 });
    assert.deepEqual(out[3], { field: 'rain' });
    assert.deepEqual(out[4], [{ field: null }, true, null], 'the removal is delivered as null');
    const store = out.at(-1);
    assert.deepEqual(store.values.device, { 'bbbb-2222': { weather: { field: 'rain' } } }, 'no empty console or record is left behind');
});

test('a declared type is enforced, and an undeclared key in a declared console is free', { skip }, () => {
    const out = run([
        ['apply_declare', '$store', 'weather', 'device', WEATHER],
        ['check_values', '$store', 'weather', { 'layer.clouds.on': 'yes' }],
        ['check_values', '$store', 'weather', { 'layer.clouds.on': false, extra: 'anything', field: null }],
        ['check_values', '$store', 'weather', { 'Bad Key': 1 }],
        ['check_values', '$store', 'weather', {}],
        ['check_values', '$store', 'weather', { field: 'x'.repeat(300) }],
    ]);
    assert.match(out[1][1], /layer\.clouds\.on: declared as a boolean/);
    assert.deepEqual(out[2], [{ 'layer.clouds.on': false, extra: 'anything', field: null }, null]);
    assert.match(out[3][1], /Bad Key/);
    assert.match(out[4][1], /at least one key/);
    assert.match(out[5][1], /field/);
});

test('an unsaved key is delivered and never stored', { skip }, () => {
    const out = run([
        ['apply_declare', '$store', 'weather', 'device', WEATHER],
        ['apply_set', '$store', 'weather', DEV_A, { 'time.offset_h': -24 }],
        ['apply_set', '$store', 'weather', DEV_A, { 'time.offset_h': -12, field: 'clouds' }],
        ['stored_values', '$store', 'weather', DEV_A],
    ]);
    assert.deepEqual(out[1], [{ 'time.offset_h': -24 }, false, null], 'delivered, nothing to save');
    assert.deepEqual(out[2], [{ 'time.offset_h': -12, field: 'clouds' }, true, null]);
    assert.deepEqual(out[3], { field: 'clouds' });
});

test('the snapshot carries the declaration with its defaults', { skip }, () => {
    const out = run([
        ['apply_declare', '$store', 'weather', 'device', WEATHER],
        ['apply_set', '$store', 'weather', DEV_A, { field: 'clouds' }],
        ['snapshot', '$store', 'weather', DEV_A],
        ['snapshot', '$store', 'other', DEV_A],
    ]);
    assert.equal(out[2].scope, 'device');
    assert.deepEqual(out[2].values, { field: 'clouds' });
    assert.deepEqual(out[2].declaration.keys['time.offset_h'], { type: 'number', default: 0, saved: false });
    assert.deepEqual(out[2].declaration.keys['layer.clouds.on'], { type: 'boolean', default: true, saved: true });
    assert.deepEqual(out[3], { console: 'other', scope: 'device', declaration: null, values: {} });
});

test('declarations: bad ones are refused by field, a scope change drops the old values, null removes everything', { skip }, () => {
    const out = run([
        ['apply_declare', '$store', 'weather', 'everyone', {}],
        ['apply_declare', '$store', 'weather', 'device', { field: { type: 'text' } }],
        ['apply_declare', '$store', 'weather', 'device', { field: { type: 'number', default: 'x' } }],
        ['apply_declare', '$store', 'weather', 'device', { field: { type: 'string', saved: 'no' } }],
        ['apply_set', '$store', 'weather', DEV_A, { field: 'clouds' }],
        ['apply_declare', '$store', 'weather', 'device', WEATHER],
        ['stored_values', '$store', 'weather', DEV_A],
        ['apply_declare', '$store', 'weather', 'device', WEATHER],
        ['apply_declare', '$store', 'weather', 'shared', WEATHER],
        ['stored_values', '$store', 'weather', DEV_A],
        ['apply_set', '$store', 'weather', ['shared', ''], { field: 'rain' }],
        ['apply_declare', '$store', 'weather', null, null],
    ]);
    assert.match(out[0][1], /scope/);
    assert.match(out[1][1], /keys\.field\.type/);
    assert.match(out[2][1], /keys\.field\.default/);
    assert.match(out[3][1], /keys\.field\.saved/);
    assert.deepEqual(out[5], [true, null]);
    assert.deepEqual(out[6], { field: 'clouds' }, 'declaring an undeclared console in the same scope keeps its values');
    assert.deepEqual(out[7], [false, null], 'the same declaration again changes nothing');
    assert.deepEqual(out[9], {}, 'the device values went with the move to shared');
    assert.deepEqual(out[11], [true, null]);
    assert.deepEqual(out.at(-1), { declarations: {}, values: { shared: {}, device: {}, user: {} } });
});

test('a redeclared key loses a stored value of the old type', { skip }, () => {
    const out = run([
        ['apply_set', '$store', 'weather', DEV_A, { field: 3, zoom: 2, 'time.offset_h': 5 }],
        ['apply_declare', '$store', 'weather', 'device', WEATHER],
        ['stored_values', '$store', 'weather', DEV_A],
    ]);
    assert.deepEqual(out[2], { zoom: 2 }, 'field was a number and is now a string; the offset is now unsaved');
});

test('limits: 200 keys, 16 declared consoles, 16 undeclared consoles per record', { skip }, () => {
    const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`k${i}`, i]));
    const out = run([
        ['apply_set', '$store', 'big', DEV_A, many],
        ['apply_set', '$store', 'big', DEV_A, { one_more: 1 }],
        ['apply_set', '$store', 'big', DEV_A, { k0: null, one_more: 1 }],
        ...Array.from({ length: 15 }, (_, i) => ['apply_set', '$store', `c${i}`, DEV_A, { a: 1 }]),
        ['apply_set', '$store', 'c15', DEV_A, { a: 1 }],
        ['apply_set', '$store', 'c0', DEV_A, { b: 2 }],
        ['apply_set', '$store', 'c15', DEV_B, { a: 1 }],
        ...Array.from({ length: 16 }, (_, i) => ['apply_declare', '$store', `d${i}`, 'shared', {}]),
        ['apply_declare', '$store', 'd16', 'shared', {}],
        ['apply_declare', '$store', 'd0', 'user', {}],
    ]);
    assert.equal(out[0][2], null);
    assert.match(out[1][2], /at most 200 keys/);
    assert.equal(out[2][2], null, 'a swap inside one write stays at 200');
    assert.match(out[18][2], /at most 16 undeclared consoles per device/);
    assert.equal(out[19][2], null, 'an existing console still takes writes');
    assert.equal(out[20][2], null, 'another device has its own count');
    assert.match(out[37][1], /at most 16 declared consoles/);
    assert.deepEqual(out[38], [true, null], 'replacing one is not adding one');
});

test('delivery: a device change reaches that device only; a shared change reaches every subscriber', { skip }, () => {
    const out = run([
        ['delivers_to', DEV_A, DEV_A], ['delivers_to', DEV_A, DEV_B], ['delivers_to', DEV_A, ['user', 'aaaa-1111']],
        ['delivers_to', ['shared', ''], ['shared', '']], ['delivers_to', DEV_A, null],
    ]);
    assert.deepEqual(out.slice(0, 5), [true, false, false, true, false]);
});

test('rate: the 21st write inside ten seconds is refused, and the window moves', { skip }, () => {
    const times = Array.from({ length: 20 }, (_, i) => 100 + i * 0.1);
    const out = run([
        ['rate_allowed', times.slice(0, 19), 102],
        ['rate_allowed', times, 102],
        ['rate_allowed', times, 110.05],
    ]);
    assert.equal(out[0][0], true);
    assert.equal(out[1][0], false);
    assert.equal(out[2][0], true);
    assert.equal(out[2][1].length, 20, 'the oldest fell out and this one went in');
});

test('an automation needs a target for a device or user console, and none for a shared one', { skip }, () => {
    const out = run([
        ['apply_declare', '$store', 'wall', 'shared', {}],
        ['apply_declare', '$store', 'mine', 'user', {}],
        ['action_refs', '$store', 'weather', ['aaaa-1111', 'bbbb-2222'], []],
        ['action_refs', '$store', 'weather', [], ['user1']],
        ['action_refs', '$store', 'mine', ['aaaa-1111'], ['user1']],
        ['action_refs', '$store', 'wall', [], []],
    ]);
    assert.deepEqual(out[2], [[DEV_A, DEV_B], null]);
    assert.equal(out[3][0], null);
    assert.match(out[3][1], /kept per device/);
    assert.deepEqual(out[4], [[['user', 'user1']], null]);
    assert.deepEqual(out[5], [[['shared', '']], null]);
});

test('a saved store with junk in it is read without the junk', { skip }, () => {
    const saved = {
        declarations: { weather: { scope: 'device', keys: WEATHER }, 'Bad Id': { scope: 'device', keys: {} }, broken: { scope: 'nowhere' } },
        values: {
            shared: { wall: { mode: 'night', 'bad key': 1, list: [1, 2] } },
            device: { 'aaaa-1111': { weather: { field: 'clouds' }, empty: {} }, '../x': { weather: { field: 'x' } } },
            user: 'oops',
        },
    };
    const out = run([['scope_of', '$store', 'weather']], saved);
    const store = out.at(-1);
    assert.deepEqual(Object.keys(store.declarations), ['weather']);
    assert.deepEqual(store.values, { shared: { wall: { mode: 'night' } }, device: { 'aaaa-1111': { weather: { field: 'clouds' } } }, user: {} });
});

test('the list of consoles: declared or not, where each is kept, and how many places hold its values', { skip }, () => {
    const out = run([
        ['apply_declare', '$store', 'weather', 'device', WEATHER],
        ['apply_declare', '$store', 'wall', 'shared', {}],
        ['apply_set', '$store', 'weather', DEV_A, { field: 'clouds' }],
        ['apply_set', '$store', 'weather', DEV_B, { field: 'radar' }],
        ['apply_set', '$store', 'mine', DEV_A, { a: 1 }],
        ['overview', '$store'],
        // a deleted one is gone, with its values on every device
        ['apply_declare', '$store', 'weather', null, null],
        ['overview', '$store'],
    ]);
    assert.deepEqual(out[5], { limit: 16, consoles: [
        { console: 'mine', scope: 'device', keys: null, held: 1 },
        { console: 'wall', scope: 'shared', keys: 0, held: 0 },
        { console: 'weather', scope: 'device', keys: 4, held: 2 },
    ] });
    assert.deepEqual(out[7].consoles.map((c) => c.console), ['mine', 'wall']);
});
