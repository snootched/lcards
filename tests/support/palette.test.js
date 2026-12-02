/**
 * Device palettes (custom_components/lcards/palette.py): what lcards/palette/get
 * returns for an LCARdS device name, and when a device write announces
 * palette_changed. Pure Python with no Home Assistant imports, run in python3
 * like device-access.test.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MODULE = fileURLToPath(new URL('../../custom_components/lcards/palette.py', import.meta.url));
const python = spawnSync('python3', ['--version']);
const skip = python.status !== 0 && 'python3 not available';

function run(expr, cases) {
    const script = [
        'import importlib.util, json, sys',
        'spec = importlib.util.spec_from_file_location("palette", sys.argv[1])',
        'm = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)',
        'cases = json.loads(sys.stdin.read())',
        `print(json.dumps([(lambda a: ${expr})(a) for a in cases]))`,
    ].join('\n');
    const r = spawnSync('python3', ['-I', '-c', script, MODULE], { input: JSON.stringify(cases), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

const P = (structure, extra = {}) => ({ colors: { structure, text: '#DFE1E8' }, alert_mode: 'green_alert', ...extra });

test('a palette keeps only known roles with #rrggbb values, and short text fields', { skip }, () => {
    const [cleaned, none, empty] = run('m.clean_palette(a)', [
        { colors: { structure: '#FF6753', bogus: '#000000', text: 'red', data: 'var(--x)' }, alert_mode: 'red_alert', owner_user_id: 'u1', theme: 'x'.repeat(100) },
        'not a palette',
        { colors: { text: 'white' } },
    ]);
    assert.deepEqual(cleaned, { colors: { structure: '#ff6753' }, alert_mode: 'red_alert', theme: 'x'.repeat(64) });
    assert.equal(none, null);
    assert.equal(empty, null);
});

test('palette/get finds the device by its LCARdS name; the most recently seen wins', { skip }, () => {
    const records = {
        a: { display_name: 'Kitchen Tablet', last_seen: '2026-11-01T00:00:00Z', palette: P('#111111'), owner_user_id: 'u1', user_agent: 'x' },
        b: { display_name: 'kitchen tablet', last_seen: '2026-12-01T00:00:00Z', palette: P('#222222') },
        c: { display_name: 'Kitchen Tablet', last_seen: '2026-12-02T00:00:00Z' }, // no palette: skipped
        d: { display_name: 'Hall', palette: P('#333333') },
    };
    const [kitchen, hall, missing, blank] = run('m.palette_for_name(a[0], a[1])', [[records, '  KITCHEN tablet '], [records, 'Hall'], [records, 'Garage'], [records, '']]);
    assert.equal(kitchen.palette.colors.structure, '#222222');
    assert.equal(kitchen.device_name, 'kitchen tablet');
    assert.equal(kitchen.last_seen, '2026-12-01T00:00:00Z');
    assert.deepEqual(Object.keys(kitchen).sort(), ['device_name', 'last_seen', 'palette']); // nothing else of the record
    assert.equal(hall.palette.colors.structure, '#333333');
    assert.equal(hall.last_seen, null);
    assert.deepEqual(missing, { device_name: 'Garage', palette: null, last_seen: null });
    assert.equal(blank.palette, null);
});

test('a write announces palette_changed when the palette or the name it is found by changes', { skip }, () => {
    const named = (palette, name = 'Kitchen') => ({ display_name: name, palette });
    const cases = [
        [{}, named(P('#111111')), 'Kitchen'],                              // first palette
        [named(P('#111111')), named(P('#222222')), 'Kitchen'],             // colours changed
        [named(P('#111111')), named(P('#111111', { updated: 'later' })), 'Kitchen'], // updated stamp is part of it
        [named(P('#111111')), named(P('#111111')), null],                  // heartbeat: same palette
        [named(P('#111111')), named(P('#111111'), 'Hall'), 'Hall'],        // renamed: readers by the new name
        [named(P('#111111')), named(P('#111111'), ' kitchen '), null],     // same name, other spelling
        [{ display_name: 'Kitchen' }, { display_name: 'Hall' }, null],     // rename without a palette
        [named(P('#111111')), { palette: P('#222222') }, null],            // no name: nobody can ask for it
        [named(P('#111111')), named(null), 'Kitchen'],                     // palette removed
    ];
    assert.deepEqual(run('m.palette_change(a[0], a[1])', cases), cases.map((c) => c[2]));
});
