/**
 * Every action's fields are listed twice in the integration: services.yaml
 * (what Home Assistant shows and documents) and the voluptuous schema in
 * services.py (what it accepts). A field in the YAML only is refused with "not
 * a valid option" (the Borg `scene` fields, 2026-12-22); a field in the schema
 * only is accepted but invisible. This reads both and compares them.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import yaml from 'js-yaml';

const py = readFileSync(new URL('../../custom_components/lcards/services.py', import.meta.url), 'utf8');
const services = /** @type {Record<string, any>} */ (yaml.load(readFileSync(new URL('../../custom_components/lcards/services.yaml', import.meta.url), 'utf8')));

/** SERVICE_X = "name" */
const names = Object.fromEntries([...py.matchAll(/^(SERVICE_\w+)\s*=\s*"(\w+)"/gm)].map((m) => [m[1], m[2]]));
/** The keys of a `{ vol.Optional("a"): ..., }` block assigned to a name (`_TARGET_FIELDS = { ... }`) */
function dictKeys(/** @type {string} */ name) {
    const m = py.match(new RegExp(`^${name}[^=\\n]*=\\s*\\{([\\s\\S]*?)^\\}`, 'm'));
    return m ? [...m[1].matchAll(/vol\.(?:Optional|Required)\("(\w+)"/g)].map((k) => k[1]) : [];
}

/** service name -> the fields its schema accepts (null: registered without a schema) */
const accepted = new Map();
for (const m of py.matchAll(/async_register\(\s*DOMAIN,\s*(SERVICE_\w+),[^)]*?(?:schema=vol\.Schema\(([\s\S]*?)\),\s*\)|\))/g)) {
    const body = m[2];
    if (body === undefined) { accepted.set(names[m[1]], null); continue; }
    const keys = [...body.matchAll(/vol\.(?:Optional|Required)\("(\w+)"/g)].map((k) => k[1]);
    for (const spread of body.matchAll(/\*\*(\w+)/g)) keys.push(...dictKeys(spread[1]));
    const whole = body.trim().match(/^(_\w+)$/);
    if (whole) keys.push(...dictKeys(whole[1]));
    accepted.set(names[m[1]], keys);
}

test('the schema reader finds the actions and their fields', () => {
    assert.ok(accepted.size >= 10, `${accepted.size} registered actions found`);
    assert.ok(accepted.get('borg_assimilate')?.includes('intro_duration'));
    assert.ok(accepted.get('borg_assimilate')?.includes('target_device_ids'), 'spread fields are read');
});

for (const [name, def] of Object.entries(services)) {
    test(`lcards.${name}: services.yaml and the schema list the same fields`, () => {
        const fields = accepted.get(name);
        assert.notEqual(fields, undefined, 'registered in services.py');
        if (fields === null) return;
        const shown = Object.keys(def?.fields ?? {});
        assert.deepEqual(shown.filter((f) => !fields.includes(f)), [], 'in services.yaml but refused by the schema');
        assert.deepEqual(fields.filter((f) => !shown.includes(f)), [], 'accepted by the schema but not in services.yaml');
    });
}
