/**
 * The HA-LCARS helpers LCARdS creates start at the theme's own fallbacks, so
 * creating one from the config panel does not change how the theme looks
 * (they were 40 / 30 / 14 against the theme's 35 / 10 / 24 until 2026-12-12).
 * The fallbacks are read from the committed HA-LCARS snapshot
 * (scripts/data/ha-lcars/guide.md, "If not created: 35px").
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as registry from '../../src/core/helpers/lcards-helper-registry.js';

const defs = Object.values(registry).find((v) => v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some((d) => d?.yaml_config));
const guide = readFileSync(new URL('../../scripts/data/ha-lcars/guide.md', import.meta.url), 'utf8');

/** The theme's fallback for a helper: the "If not created: Npx" line of its entry in the guide. */
function themeFallback(entityId) {
    const at = guide.indexOf(`\`${entityId}\``);
    assert.ok(at > 0, `${entityId} is in the HA-LCARS guide`);
    const next = guide.indexOf('\n- **', at);
    const m = /If not created: (\d+(?:\.\d+)?)px/.exec(guide.slice(at, next > 0 ? next : undefined));
    assert.ok(m, `${entityId} has an "If not created" size in the guide`);
    return Number(m[1]);
}

test('HA-LCARS number helpers are created at the theme\'s fallbacks', () => {
    for (const key of ['lcars_vertical', 'lcars_horizontal', 'lcars_menu_font']) {
        const def = defs[key];
        const fallback = themeFallback(def.entity_id);
        assert.equal(def.default_value, fallback, `${key}: default ${def.default_value}, the theme falls back to ${fallback}`);
        assert.ok(def.ws_create_params.min <= fallback && fallback <= def.ws_create_params.max, `${key}: ${fallback} is inside its range`);
    }
});
