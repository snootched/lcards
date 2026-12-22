/**
 * The showcase tour (doc/gallery/showcase/tour.yaml, scripts/showcase-tour.mjs): its acts
 * name views that exist, and it reads and changes only the test helpers, the showcase
 * rooms' meters and the few entities a take fakes and puts back.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';

const ROOT = new URL('../..', import.meta.url).pathname;
const TOUR_FILE = join(ROOT, 'doc/gallery/showcase/tour.yaml');
const tour = /** @type {any} */ (yaml.load(readFileSync(TOUR_FILE, 'utf8')));

/** Entities the tour may name: helpers and template sensors made by tests/ha/ha-client.mjs and scripts/showcase-rooms.mjs, the desk sensor, and the HA-LCARS helpers */
const ALLOWED = /^(input_number|input_boolean|input_select|sensor|light|automation)\.lcards_test_[a-z0-9_]+$|^sensor\.desk_sensor_temperature$|^input_number\.lcars_font_scale$|^sensor\.lcars_header$/;

test('showcase tour: every act has a path, a title and a view or cards', () => {
    const paths = new Set();
    for (const act of tour.acts) {
        assert.ok(act.path && act.title, JSON.stringify(act).slice(0, 80));
        assert.ok(!paths.has(act.path), `two acts named ${act.path}`);
        paths.add(act.path);
        assert.ok(act.cards || act.view, `${act.path}: neither cards nor view`);
        if (act.view) assert.ok(existsSync(join(ROOT, act.view)), `${act.path}: ${act.view} is missing`);
        for (const card of act.cards ?? []) assert.ok(Array.isArray(card.at) && card.at.length >= 2, `${act.path}: a card without at`);
    }
});

test('showcase tour: only the test helpers, the showcase rooms and the faked HA-LCARS header', () => {
    const texts = [readFileSync(TOUR_FILE, 'utf8'), ...tour.acts.filter((a) => a.view).map((a) => readFileSync(join(ROOT, a.view), 'utf8'))];
    const ids = new Set(texts.flatMap((t) => [...t.matchAll(/\b(?:input_number|input_boolean|input_select|sensor|light|switch|media_player|automation|person|device_tracker|weather|climate)\.[a-z0-9_]+/g)].map((m) => m[0])));
    // actions (input_number.set_value, ...) are not entities
    const SERVICES = /\.(set_value|increment|decrement|select_option|turn_on|turn_off|toggle)$/;
    const bad = [...ids].filter((id) => !SERVICES.test(id) && !ALLOWED.test(id));
    assert.deepEqual(bad, []);
});
