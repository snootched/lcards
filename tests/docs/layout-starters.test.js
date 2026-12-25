/**
 * Layout starters (src/core/layout-starters/): the weather console builds a layout of ordinary
 * cards for each arrangement, its controls and its globe meet on the same console keys with the
 * same defaults as its declaration, and everything it emits is clean in the config checker.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { getSchemaEntries, BUILTIN_OPTIONS } from '../../scripts/lib/card-schemas.js';
import { buildRegistries } from '../../scripts/lib/registries.js';
import { createConfigValidator } from '../../scripts/lib/config-validator.js';
import { LAYOUT_STARTERS, LAYOUT_STARTER_KINDS, layoutStarterById, layoutStarterParams, applyLayoutStarter } from '../../src/core/layout-starters/index.js';
import { consoleLayers, consoleDeclaration } from '../../src/core/layout-starters/console-weather.js';

const checker = createConfigValidator({ entries: getSchemaEntries(BUILTIN_OPTIONS), registries: await buildRegistries() });
const issues = (config) => checker.validateConfig(config).filter((i) => i.severity !== 'info').map((i) => `${i.severity} ${i.path}: ${i.message}`);
// the catalogue as the weather layer service gives it: every layer with a `sources` list and the source in use
const raw = JSON.parse(readFileSync(new URL('../../custom_components/lcards/weather_layers/catalogue.json', import.meta.url), 'utf8'));
const catalogue = { layers: Object.fromEntries(Object.entries(raw.layers).map(([id, l]) => [id, { ...l, sources: l.sources ?? [l], source: (l.sources ?? [l])[0].source }])) };
const starter = /** @type {any} */ (layoutStarterById('weather_console'));
const build = (typed = {}, ctx = { catalogue }) => starter.build(layoutStarterParams(starter, typed), ctx);
/** Every card in a layout, nested layout cards included */
const flat = (cards) => cards.flatMap((c) => [c, ...(Array.isArray(c.cards) ? flat(c.cards) : [])]);

test('the registry: every starter has what a gallery shows and a builder', () => {
    assert.ok(LAYOUT_STARTERS.length >= 1);
    for (const s of LAYOUT_STARTERS) {
        assert.match(s.id, /^[a-z0-9_]+$/);
        assert.ok(LAYOUT_STARTER_KINDS.some((k) => k.kind === s.kind), `${s.id}: a kind the gallery has a group for`);
        for (const p of s.params) assert.ok(['text', 'number', 'entity', 'layers'].includes(p.type), `${s.id}.${p.key}: a type the Studio has a field for`);
        for (const k of ['title', 'summary', 'description', 'icon']) assert.equal(typeof s[k], 'string', `${s.id}.${k}`);
        assert.ok(!/\u2014/.test(JSON.stringify(s)), 'no em dashes in what a user reads');
        assert.equal(typeof s.build, 'function');
    }
    assert.equal(layoutStarterById('nope'), null);
});

test('frames: every content area is in the grid, every frame is clean in the config checker and has no entity', () => {
    const frames = LAYOUT_STARTERS.filter((s) => s.kind === 'view');
    assert.ok(frames.length >= 10);
    for (const s of frames) {
        const { view, card } = /** @type {any} */ (s).build({}, {});
        for (const area of /** @type {any} */ (s).areas) assert.match(view.layout['grid-template-areas'], new RegExp(`\\b${area}\\b`), `${s.id}: area ${area}`);
        assert.deepEqual(issues(view), [], `${s.id} view`);
        assert.deepEqual(issues(card), [], `${s.id} card`);
        assert.ok(!/"entity":|_action"/.test(JSON.stringify(view.cards)), `${s.id}: no entity or action left`);
        assert.deepEqual(view.cards, card.cards);
        // the heading is a question: what is typed replaces the gallery's title, in capitals
        const heading = /** @type {any} */ (s).params.find((p) => p.key === 'heading');
        assert.ok(heading?.default, `${s.id}: a heading`);
        assert.ok(JSON.stringify(view.cards).includes(JSON.stringify(heading.default)));
        const mine = JSON.stringify(/** @type {any} */ (s).build({ heading: 'Deck four' }).view.cards);
        assert.ok(mine.includes('"DECK FOUR"') && !mine.includes(JSON.stringify(heading.default)), `${s.id}: heading replaced`);
        assert.notEqual(view.layout.height, card.layout.height);
    }
});

test('frames-data.js is what scripts/make-layout-frames.mjs generates from the gallery today', () => {
    execFileSync(process.execPath, ['scripts/make-layout-frames.mjs', '--check'], { cwd: new URL('../..', import.meta.url), stdio: 'pipe' });
});

test('every starter has its picture (npm run layout:pictures), and no picture is left over', () => {
    const dir = new URL('../../src/assets/images/layout-studio/', import.meta.url);
    const wanted = LAYOUT_STARTERS.map((s) => `starter-${s.id}.webp`);
    assert.deepEqual(wanted.filter((f) => !existsSync(new URL(f, dir))), [], 'run npm run layout:pictures for these');
    assert.deepEqual(readdirSync(dir).filter((f) => !wanted.includes(f)), []);
});

test('answers: a param default, then what the installation says, then what was typed', () => {
    const hass = { config: { longitude: -79.38 }, states: { 'sun.sun': {}, 'weather.home': {} } };
    const enabled = { layers: { clouds: { enabled: true }, precipitation: { enabled: false } } };
    assert.equal(layoutStarterParams(starter).longitude, 0);
    const found = layoutStarterParams(starter, {}, { hass, catalogue: enabled });
    assert.equal(found.longitude, -79.4);
    assert.equal(found.weather, 'weather.home');
    assert.deepEqual(found.layers, ['clouds'], 'only the enabled layers');
    const typed = layoutStarterParams(starter, { longitude: 10, weather: '' }, { hass, catalogue: enabled });
    assert.equal(typed.longitude, 10);
    assert.equal(typed.weather, '', 'an emptied field is an answer');
});

test('applying: the starter replaces the grid and the cards; what the card or view holds besides stays', () => {
    const built = build();
    const card = applyLayoutStarter({ type: 'custom:lcards-layout-card', view_layout: { 'grid-area': 'main' }, layout: { 'grid-gap': '1px' }, cards: [{ type: 'markdown' }] }, built, 'card');
    assert.deepEqual(card.view_layout, { 'grid-area': 'main' });
    assert.equal(card.id, built.card.id);
    assert.deepEqual(card.layout, built.card.layout);
    assert.deepEqual(card.cards, built.card.cards);
    const view = applyLayoutStarter({ type: 'custom:lcards-layout-view', title: 'Mine', path: 'mine', theme: 'LCARS Zeldaar', cards: [] }, built, 'view');
    assert.deepEqual([view.type, view.title, view.path, view.theme], ['custom:lcards-layout-view', 'Mine', 'mine', 'LCARS Zeldaar']);
    assert.equal(view.id, undefined);
    assert.deepEqual(view.layout, built.view.layout, 'the view takes the view\'s height');
    assert.deepEqual(applyLayoutStarter({ id: 'kept' }, built, 'card').id, 'kept');
});

test('layers: kind, name, opacity and reach from the catalogue; aliases and hyphens resolve; unknown ids are left out', () => {
    const layers = consoleLayers('Clouds, rain, radar-north-america, air_temperature, nope, clouds', catalogue);
    assert.deepEqual(layers.map((l) => [l.id, l.kind, l.opacity]), [['clouds', 'overlay', 0.5], ['precipitation', 'overlay', 1], ['radar_north_america', 'overlay', 0.9], ['air_temperature', 'field', 0.7]]);
    // the radar keeps three hours, the forecast reaches ten days ahead
    assert.deepEqual(layers.map((l) => [l.back, l.ahead]), [[24, 0], [24, 0], [3, 0], [72, 240]]);
    // with no catalogue (no integration) the ids are taken as written, as overlays
    assert.deepEqual(consoleLayers(['clouds', 'my_layer'], null).map((l) => [l.id, l.kind]), [['clouds', 'overlay'], ['my_layer', 'overlay']]);
    assert.deepEqual(consoleLayers('', catalogue), []);
});

test('the declaration: every key with its type and default; clouds on, the time offset never saved', () => {
    const d = consoleDeclaration(consoleLayers('clouds, precipitation, air_temperature', catalogue), 'shared');
    assert.equal(d.scope, 'shared');
    assert.deepEqual(d.keys, {
        field: { type: 'string', default: null },
        'layer.clouds.on': { type: 'boolean', default: true },
        'layer.clouds.opacity': { type: 'number', default: 0.5 },
        'layer.precipitation.on': { type: 'boolean', default: false },
        'layer.precipitation.opacity': { type: 'number', default: 1 },
        'layer.air_temperature.opacity': { type: 'number', default: 0.7 },
        'time.offset_h': { type: 'number', default: 0, saved: false },
    });
    assert.equal(consoleDeclaration([], 'everyone').scope, 'device', 'an unknown scope is device');
});

for (const arrangement of ['tablet', 'desktop', 'phone']) {
    test(`${arrangement}: the view and the card are clean in the config checker`, () => {
        const out = build({ arrangement, weather: 'weather.home', longitude: -79.4, latitude: 43.7 });
        assert.deepEqual(issues({ views: [out.view] }), []);
        assert.deepEqual(issues(out.card), []);
        assert.equal(out.view.type, 'custom:lcards-layout-view');
        // every area the cards name is in the grid
        const areas = new Set(out.view.layout['grid-template-areas'].match(/[a-z]+/g));
        for (const c of out.view.cards) assert.ok(areas.has(c.view_layout['grid-area']), c.view_layout['grid-area']);
    });
}

test('controls and the globe meet on the same keys, with the declared defaults in every binding', () => {
    const out = build({ console_id: 'wx', weather: 'weather.home', longitude: -79.4, latitude: 43.7 });
    assert.equal(out.console, 'wx');
    const cards = flat(out.view.cards);
    // every id is prefixed with the console id, so two consoles can share a dashboard
    for (const c of cards) assert.ok(String(c.id).startsWith('wx_'), c.id);
    assert.equal(new Set(cards.map((c) => c.id)).size, cards.length, 'ids are unique');
    for (const c of cards.filter((x) => x.console !== undefined)) assert.equal(c.console, 'wx');
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    const earth = globe.objects[0];
    // the Earth holds still over home, lit by the real Sun
    assert.deepEqual([earth.body, earth.turn, earth.lighting], ['earth', false, 'sun']);
    assert.deepEqual([globe.camera.views.orbit.yaw, globe.camera.views.orbit.tilt], [-79.4, 43.7]);
    assert.equal(globe.camera.buttons.time, false, 'the timeline is the time control');
    // the date glides to each new offset in the time one play step takes: an even sweep
    assert.deepEqual(globe.clock.offset, { map_range: { key: 'time.offset_h', default: 0, smooth: 250 } });
    assert.equal(flat(out.view.cards).find((c) => c.tap_action?.play).tap_action.interval, 250);
    // the field under the overlays, clouds on top
    assert.deepEqual(earth.layers.map((l) => l.id), ['air_temperature', 'precipitation', 'radar_north_america', 'clouds']);
    const written = new Set();
    for (const c of cards) {
        if (c.tap_action?.action === 'set-state') written.add(c.tap_action.key);
        if (c.control?.key) written.add(c.control.key);
    }
    for (const l of earth.layers) {
        const d = out.declaration.keys;
        // each layer's opacity follows its key, from the declared default
        assert.deepEqual(l.opacity, { map_range: { key: `layer.${l.id}.opacity`, default: d[`layer.${l.id}.opacity`].default } });
        assert.ok(written.has(`layer.${l.id}.opacity`), `a slider writes layer.${l.id}.opacity`);
        if (l.id === 'air_temperature') {
            assert.deepEqual(l.visible, { when: { key: 'field', state: 'air_temperature' } });
        } else {
            assert.deepEqual(l.visible, { when: { key: `layer.${l.id}.on`, state: true, default: d[`layer.${l.id}.on`].default } });
            assert.ok(written.has(`layer.${l.id}.on`), `a button writes layer.${l.id}.on`);
        }
    }
    assert.ok(written.has('field') && written.has('time.offset_h'));
    // every key a control writes or a display follows is declared (the play flag is the service's own)
    const followed = JSON.stringify(out.view).match(/"key":"([^"]+)"/g).map((m) => m.slice(7, -1));
    for (const key of new Set(followed)) assert.ok(key in out.declaration.keys || key === 'time.offset_h.playing', `${key} is declared`);
    // the timeline reaches as far as the layers do: three days back (the forecast's history), ten days ahead
    const timeline = cards.find((c) => c.preset === 'timeline');
    assert.deepEqual(timeline.control, { key: 'time.offset_h', min: -72, max: 240, step: 1, default: 0, detent: 0, reset_after: 300 });
    const play = cards.find((c) => c.tap_action?.play === 'toggle');
    assert.deepEqual([play.tap_action.min, play.tap_action.max], [-72, 240]);
    // local readouts follow the weather entity; with none the column is empty and the console still builds
    assert.equal(cards.filter((c) => c.entity === 'weather.home').length, 4);
    const bare = build({ weather: '', home: '', layers: '' });
    assert.deepEqual(issues({ views: [bare.view] }), []);
    assert.equal(flat(bare.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').objects[0].layers.length, 0);
});
