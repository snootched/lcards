/**
 * Layout starters (src/core/layout-starters/): the weather console builds a layout of ordinary
 * cards, its controls and its globe meet on the same console keys with the
 * same defaults as its declaration, and everything it emits is clean in the config checker.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { getSchemaEntries, BUILTIN_OPTIONS } from '../../scripts/lib/card-schemas.js';
import { buildRegistries } from '../../scripts/lib/registries.js';
import { createConfigValidator } from '../../scripts/lib/config-validator.js';
import { LAYOUT_STARTERS, LAYOUT_STARTER_KINDS, layoutStarterById, layoutStarterParams, applyLayoutStarter, layoutMadeWith, layoutMark, layoutChangedSince, knownPlaces } from '../../src/core/layout-starters/index.js';
import { consoleTokenKeys } from '../../src/core/templates/console-tokens.js';
import { AREA_COLORS } from '../../src/core/astrometrics/names.js';
import { consoleLayers, consoleDeclaration, consolePlaces, consoleFeed, consoleSources, consoleTrackers, consoleZones, consoleInstruments, consoleRings, feedCovering, readingText, eventLook, layerShort, consoleIdProblem, consoleViews, consoleDays, NO_WEATHER } from '../../src/core/layout-starters/console-weather.js';

const checker = createConfigValidator({ entries: getSchemaEntries(BUILTIN_OPTIONS), registries: await buildRegistries() });
// an alert's colour by its severity: the map's own (yellow, orange, red), the resting colour without a level
const severity = (key, none = AREA_COLORS[0]) => ({ map_range: { key, 'above:2.5': AREA_COLORS[3], 'between:1.5:2.5': AREA_COLORS[2], 'between:0.5:1.5': AREA_COLORS[1], 'below:0.5': AREA_COLORS[0], default: none } });
const issues = (config) => checker.validateConfig(config).filter((i) => i.severity !== 'info').map((i) => `${i.severity} ${i.path}: ${i.message}`);
// the catalogue as the weather layer service gives it: every layer with a `sources` list and the source in use
const raw = JSON.parse(readFileSync(new URL('../../custom_components/lcards/weather_layers/catalogue.json', import.meta.url), 'utf8'));
const catalogue = { layers: Object.fromEntries(Object.entries(raw.layers).map(([id, l]) => [id, { ...l, sources: l.sources ?? [l], source: (l.sources ?? [l])[0].source }])) };
const starter = /** @type {any} */ (layoutStarterById('weather_console'));
// (the chosen layers, unless a test asks for the console that follows the Weather page: every layer of the catalogue)
// (three levels unless a test asks for the area: the starter's own default is four, tested on its own)
// (built with nothing moving in, so these tests say what the console holds; how its pieces come on has a test of its own)
const build = (typed = {}, ctx = { catalogue }) => starter.build(layoutStarterParams(starter, { layer_set: 'chosen', zoom: 'local', entrances: 'none', ...typed }), ctx);
/** Every card in a layout, nested layout cards included */
/** A globe's reticles: its points without the ones that only carry a place's card */
// (a place's or a tracker's own marks: not a card's carrier, and not one of the points the camera looks at)
const reticles = (globe) => (globe['points'] ?? []).filter((p) => !p.card && p.marker !== 'none');
/** A text's script as a card runs it: with the console's keys, before the {console:key} tokens are filled in @param {string} text @param {Record<string, any>} keys */
const inScript = (text, keys) => new Function('config', 'window', text.slice(3, -3))({ console: 'wx' }, { lcards: { core: { consoleStateService: { get: (/** @type {string} */ id, /** @type {string} */ key) => (id === 'wx' ? keys[key] : undefined) } } } });
/** A text of a card: its script run with these keys, else as it is */
const says = (/** @type {any} */ text, /** @type {Record<string, any>} */ keys = {}) => (typeof text === 'string' && text.startsWith('[[[') ? inScript(text, keys) : text);
/** The name a reticle has, whatever the switches say @param {any} p */
const nameOf = (p) => says(p.label, { 'names.on': true, 'cards.on': false });
const flat = (cards) => cards.flatMap((c) => [c, ...(Array.isArray(c.cards) ? flat(c.cards) : [])]);
// the rail's deep blocks (a level that is not the selected one, a switch that is off)
const DEEP = 'color-mix(in srgb, var(--lcards-gray-medium-dark) 38%, var(--primary-background-color, black))';
const DARK = 'theme:colors.card.topColor';

test('the registry: every starter has what a gallery shows and a builder', () => {
    assert.ok(LAYOUT_STARTERS.length >= 1);
    for (const s of LAYOUT_STARTERS) {
        assert.match(s.id, /^[a-z0-9_]+$/);
        assert.ok(LAYOUT_STARTER_KINDS.some((k) => k.kind === s.kind), `${s.id}: a kind the gallery has a group for`);
        for (const p of s.params) assert.ok(['text', 'number', 'entity', 'entities', 'choices', 'layers', 'places', 'area_feed', 'sources', 'entrances'].includes(p.type), `${s.id}.${p.key}: a type the Studio has a field for`);
        // (questions in groups: every one is in a group the starter names, and one that hangs on another's answer names a real question)
        if (s.groups) for (const p of s.params) assert.ok(s.groups.some((g) => g.id === p.group), `${s.id}.${p.key}: in a group`);
        // (or it is a function of the answers)
        for (const p of s.params) if (p.when && typeof p.when !== 'function') assert.ok(s.params.some((o) => o.key === p.when.key && [p.when.not ?? p.when.equals, ...(p.when.in ?? [])].filter((v) => v !== undefined).every((v) => (o.options ?? []).some((opt) => opt.value === v))), `${s.id}.${p.key}: its condition names a question and its answers`);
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
    const hass = { config: { longitude: -79.38 }, states: { 'sun.sun': {}, 'weather.home': {}, 'zone.home': { attributes: { friendly_name: 'Our House' } } } };
    const enabled = { layers: { clouds: { enabled: true }, precipitation: { enabled: false } } };
    assert.equal(layoutStarterParams(starter).longitude, 0);
    const found = layoutStarterParams(starter, {}, { hass, catalogue: enabled });
    assert.equal(found.longitude, -79.4);
    assert.deepEqual(found.places, [{ entity: 'zone.home', name: 'Our House', weather: 'weather.home' }], 'home with the first weather entity');
    assert.deepEqual(found.layers, ['clouds'], 'only the enabled layers');
    const typed = layoutStarterParams(starter, { longitude: 10, places: [] }, { hass, catalogue: enabled });
    assert.equal(typed.longitude, 10);
    assert.deepEqual(typed.places, [], 'an emptied list is an answer');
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
    // the console the grid's own settings read (the drawers) comes with the grid, on a card and on a view;
    // a frame, which has none, takes the old one away
    assert.deepEqual([card.console, view.console], [built.console, built.console]);
    assert.deepEqual([card.reset_after, view.reset_after], [300, 300]);
    // with the keys that return (without them every key the layout's areas follow would: one key of a selection
    // alone); a starter with none takes the old ones away with the old time
    assert.deepEqual([card.reset_keys, view.reset_keys], [built.card.reset_keys, built.view.reset_keys]);
    assert.ok(card.reset_keys.length > 0 && card.reset_keys.every((k) => k.startsWith('drawer.')));
    const frame = applyLayoutStarter({ type: 'custom:lcards-layout-card', reset_after: 60, reset_keys: ['old'] }, { view: { layout: {}, cards: [] }, card: { layout: {}, cards: [] } }, 'card');
    assert.deepEqual([frame.reset_after, frame.reset_keys], [undefined, undefined]);
    assert.equal(applyLayoutStarter({ type: 'custom:lcards-layout-card', console: 'old' }, { view: { layout: {}, cards: [] }, card: { layout: {}, cards: [] } }, 'card').console, undefined);
    assert.deepEqual(applyLayoutStarter({ id: 'kept' }, built, 'card').id, 'kept');
});

test('layers: kind, name, opacity and reach from the catalogue; aliases and hyphens resolve; unknown ids are left out', () => {
    const layers = consoleLayers('Clouds, rain, radar-north-america, air_temperature, nope, clouds', catalogue);
    assert.deepEqual(layers.map((l) => [l.id, l.kind, l.opacity]), [['clouds', 'overlay', 0.5], ['precipitation', 'overlay', 1], ['radar_north_america', 'overlay', 0.9], ['air_temperature', 'field', 0.7]]);
    // the radar keeps three hours, the forecast reaches ten days ahead
    assert.deepEqual(layers.map((l) => [l.back, l.ahead]), [[24, 0], [24, 0], [3, 0], [72, 240]]);
    // and the source each is built for: its short name stands on the layer's row
    assert.deepEqual(layers.map((l) => l.source), ['live_cloud_maps', 'nasa_gibs', 'eccc', 'eccc']);
    // with no catalogue (no integration) the ids are taken as written, as overlays
    assert.deepEqual(consoleLayers(['clouds', 'my_layer'], null).map((l) => [l.id, l.kind]), [['clouds', 'overlay'], ['my_layer', 'overlay']]);
    assert.deepEqual(consoleLayers('', catalogue), []);
});

test('the declaration: every key with its type and default; clouds on, the time offset never saved', () => {
    const d = consoleDeclaration(consoleLayers('clouds, precipitation, air_temperature', catalogue), 'shared');
    assert.equal(d.scope, 'shared');
    assert.deepEqual(d.keys, {
        'layer.clouds.on': { type: 'boolean', default: true },
        'layer.clouds.opacity': { type: 'number', default: 0.5 },
        'layer.precipitation.on': { type: 'boolean', default: false },
        'layer.precipitation.opacity': { type: 'number', default: 1 },
        // (a field is a switch like an overlay: several can show, each at its own level)
        'layer.air_temperature.on': { type: 'boolean', default: false },
        'layer.air_temperature.opacity': { type: 'number', default: 0.7 },
        'time.offset_h': { type: 'number', default: 0, saved: false },
        // how PLAY runs: four hours a second, no loop
        'time.offset_h.rate': { type: 'number', default: 4 },
        'time.offset_h.loop': { type: 'boolean', default: false },
    });
    assert.equal(consoleDeclaration([], 'everyone').scope, 'device', 'an unknown scope is device');
});

/** Three places: an entity with weather, typed coordinates with weather, an entity without */
const PLACES = [
    { entity: 'zone.home', name: 'Home', weather: 'weather.home' },
    { latitude: 45.3, longitude: -79.9, name: 'The Cottage', weather: 'weather.cottage' },
    { entity: 'person.jay', name: '', weather: '' },
];

test('places: an entity or typed coordinates, a name, a weather entity; ids from the names, unique', () => {
    assert.deepEqual(consolePlaces(PLACES), [
        { id: 'home', name: 'Home', entity: 'zone.home', latitude: null, longitude: null, weather: 'weather.home', instruments: [] },
        { id: 'the_cottage', name: 'The Cottage', entity: '', latitude: 45.3, longitude: -79.9, weather: 'weather.cottage', instruments: [] },
        { id: 'jay', name: 'jay', entity: 'person.jay', latitude: null, longitude: null, weather: '', instruments: [] },
    ]);
    // the same list as JSON text (the skill's starter tool)
    assert.deepEqual(consolePlaces(JSON.stringify(PLACES)), consolePlaces(PLACES));
    // rows with nowhere to stand are left out; a weather entity must be one; names repeat safely
    assert.deepEqual(consolePlaces([{ name: 'Nowhere' }, { latitude: 95, longitude: 0 }, { latitude: '', longitude: '' }, null, 'x']), []);
    assert.deepEqual(consolePlaces([{ entity: 'zone.a', name: 'Lake', weather: 'sensor.temp' }, { latitude: 1, longitude: 2, name: 'Lake' }, { latitude: 0, longitude: 0 }]).map((p) => [p.id, p.weather, p.name]),
        [['lake', '', 'Lake'], ['lake_2', '', 'Lake'], ['place_3', '', 'Place 3']]);
    assert.deepEqual(consolePlaces('not json'), []);
    assert.deepEqual(consolePlaces(undefined), []);
});

test('a reticle for each place: a tap selects it in one write, the selected one is marked, and the readouts follow the key', () => {
    // (the globe alone: zoom levels have a test of their own)
    const out = build({ console_id: 'wx', places: PLACES, zoom: 'none' });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // corner brackets at the size of the text tier, the name up and to the right against them (no line between)
    assert.deepEqual(reticles(globe).map((p) => [p.id, nameOf(p), p.marker, p.leader, p.text.label.position, p.style]), [
        ['wx_place_home', 'HOME', { shape: 'corners', size: 40, border: true }, undefined, 'top-right', 'place'],
        ['wx_place_the_cottage', 'THE COTTAGE', { shape: 'corners', size: 40, border: true }, undefined, 'top-right', 'place'],
        ['wx_place_jay', 'JAY', { shape: 'corners', size: 40, border: true }, undefined, 'top-right', 'place']
    ]);
    // a name is on a plate, so it reads over any map: dark with light text, and the selected one's in the selected
    // orange with dark text (the page's own background, with black beside it: the variable alone is see-through there)
    const page = 'var(--primary-background-color, black)', mark = 'base(var(--lcars-orange, var(--lcards-orange-medium)))';
    // (on the globe only the selected place has its name, and not beside its card, which says it; PLACE NAMES shows every one)
    const REST = { place: 'home', 'cards.on': true, 'drawer.place': false, 'names.on': false };
    const named = (keys) => reticles(globe).map((p) => inScript(p.label, { ...REST, ...keys }));
    assert.deepEqual(named({}), ['', '', '']);
    assert.deepEqual([named({ 'cards.on': false }), named({ 'drawer.place': true })], [['HOME', '', ''], ['HOME', '', '']]);
    assert.deepEqual(named({ 'names.on': true }), ['HOME', 'THE COTTAGE', 'JAY']);
    // (its pointer at the frame's edge says the name either way)
    assert.deepEqual(reticles(globe).map((p) => p.pointer), [{ label: 'HOME' }, { label: 'THE COTTAGE' }, { label: 'JAY' }]);
    for (const p of reticles(globe)) {
        assert.deepEqual([p.text.label.background, p.text.label.color, p.text.label.background_radius], [{ default: page, selected: mark }, { default: 'var(--primary-text-color)', selected: page }, 0]);
        // (and none is dimmed: the others are at full strength)
        assert.equal(p.opacity, undefined);
    }
    // the selected one's brackets are half as large again
    // (a pointer at the map's edge is the references' paired blocks: an arrow cell beside a block)
    assert.deepEqual(globe.labels, { selected: { scale: 1.5, hairlines: true }, pointer: { shape: 'block', color: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', font_size: 20 }, styles: { place: { font_size: 24 } } });
    // an entity's reticle follows the entity; typed coordinates stand still
    assert.deepEqual([reticles(globe)[0].latlon, reticles(globe)[0].entity], [{ entity: 'zone.home' }, 'zone.home']);
    assert.deepEqual([reticles(globe)[1].latlon, reticles(globe)[1].entity], [[45.3, -79.9], undefined]);
    assert.deepEqual(reticles(globe).map((p) => p.tap_action), [
        { action: 'set-state', values: { place: 'home', 'place.weather': 'weather.home', 'place.name': 'HOME', 'place.point': 'wx_place_home' } },
        { action: 'set-state', values: { place: 'the_cottage', 'place.weather': 'weather.cottage', 'place.name': 'THE COTTAGE', 'place.point': 'wx_place_the_cottage' } },
        // no weather entity: a word that is not an entity id (null would return the key to the first place's)
        { action: 'set-state', values: { place: 'jay', 'place.weather': NO_WEATHER, 'place.name': 'JAY', 'place.point': 'wx_place_jay' } },
    ]);
    // (the point is written with or without zoom levels: the alert areas report on the place it names)
    assert.deepEqual(out.declaration.keys['place.point'], { type: 'string', default: 'wx_place_home' });
    // the place the key names is the selected one (its colour, a larger mark, hairlines): the first on a fresh display
    assert.deepEqual(reticles(globe).map((p) => p.selected), [
        { when: { key: 'place', state: 'home', default: true } },
        { when: { key: 'place', state: 'the_cottage', default: false } },
        { when: { key: 'place', state: 'jay', default: false } },
    ]);
    // (the selected one in an orange that stands off the map's lines)
    for (const p of reticles(globe)) assert.deepEqual(p.color, { default: 'var(--primary-text-color)', selected: 'base(var(--lcars-orange, var(--lcards-orange-medium)))' });
    // (no levels: a hold has nowhere to go)
    for (const p of reticles(globe)) assert.equal(p.hold_action, undefined);
    assert.deepEqual([out.declaration.keys.place, out.declaration.keys['place.weather'], out.declaration.keys['place.name']],
        [{ type: 'string', default: 'home' }, { type: 'string', default: 'weather.home' }, { type: 'string', default: 'HOME' }]);
    // the deck: a readout for each reading asked for, on the key. One of these places has no weather entity, so the
    // readouts stay on the first place's weather while the key has no value (a console pasted with no declaration,
    // a display that opens it for the first time), which is the key's declared default too; the place with no
    // weather writes "none", which is no entity id: its readouts are empty, not the first place's
    const deck = out.view.cards.find((c) => c.id === 'wx_deck');
    // (each has a second tile for the days ahead, and a third for the views that show one reading at a time)
    const tiles = flat(deck.cards).filter((c) => c.entity_key && c.preset === 'toggle-tab'), readouts = tiles.filter((c) => !/^wx_(day|now|pick|sky)_/.test(c.id));
    for (const kind of ['day_', 'pick_']) assert.deepEqual(tiles.filter((c) => c.id.startsWith(`wx_${kind}`)).map((c) => c.id.replace(kind, '')), readouts.map((c) => c.id));
    assert.deepEqual(readouts.map((c) => c.id), ['wx_temperature', 'wx_feels_like', 'wx_precipitation_chance', 'wx_precipitation', 'wx_wind', 'wx_humidity', 'wx_pressure', 'wx_cloud']);
    assert.deepEqual(readouts.map((c) => [c.entity_key, c.entity, c.console]), Array(8).fill(['place.weather', 'weather.home', 'wx']));
    const allWeather = flat(build({ console_id: 'wx', places: PLACES.slice(0, 2), zoom: 'none' }).view.cards).filter((c) => c.entity_key && c.preset === 'toggle-tab');
    assert.deepEqual(allWeather.map((c) => c.entity), Array(32).fill('weather.home'));
    // their values in the size read at the console (shrunk to the tile when long), their names in the fine print
    for (const c of readouts) assert.deepEqual([c.text.value.font_size, c.text.value.fit, c.text.label.font_size, c.text.name], [20, { max_lines: 1 }, 16, { show: false }]);
    // (the way the wind blows from stands across from the name, not in the value: the two broke over the name, 2026-12-28)
    assert.deepEqual(readouts.filter((c) => c.text.from).map((c) => [c.id, c.text.from.position]), [['wx_wind', 'top-right'], ['wx_pressure', 'top-right']]);
    assert.ok(!readouts.find((c) => c.id === 'wx_wind').text.value.content.includes('wind_bearing'));
    // (more than three rows of tiles are lower, and their values smaller)
    assert.equal(flat(build({ console_id: 'wx', places: PLACES, readings: 'temperature, dew_point, precipitation, wind, gusts, humidity' }).view.cards).find((c) => c.id === 'wx_wind').text.value.font_size, 28);
    // each is a switch for its chart: a tap toggles its key, the bar at its left says on or off; three are on to begin with
    assert.deepEqual(readouts.map((c) => [c.tap_action.key, c.tap_action.toggle, c.tap_action.default]), [
        ['deck.temperature', true, true], ['deck.feels_like', true, false], ['deck.precipitation_chance', true, true], ['deck.precipitation', true, false], ['deck.wind', true, true], ['deck.humidity', true, false], ['deck.pressure', true, false], ['deck.cloud', true, false]
    ]);
    // (on the page itself, with a bar at its left: the bar and its name lit while its chart draws something, on and with data)
    assert.deepEqual(readouts[5].style.border.color, { map_range: { key: 'deck.data.humidity', 'above:0': 'theme:colors.card.buttonOn', zero: 'theme:colors.card.topColor', default: 'theme:colors.card.topColor' } });
    assert.deepEqual(readouts[0].text.label.color, { map_range: { key: 'deck.data.temperature', 'above:0': 'theme:colors.card.buttonOn', zero: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', default: 'theme:colors.card.buttonOn' } });
    // (its values on the black of the page; a reading with no value says so, no dash)
    assert.equal(readouts[0].style.card.color.background, 'var(--primary-background-color, black)');
    assert.match(readouts[0].text.none.content, /NOT RECORDED.*NOT REPORTED.*NO FORECAST/);
    assert.ok(!readouts[0].text.value.content.includes("return '-'"));
    assert.deepEqual([out.declaration.keys['deck.wind'], out.declaration.keys['deck.cloud']], [{ type: 'boolean', default: true }, { type: 'boolean', default: false }]);
    // (their block scrolls when they do not fit; the starter's `readings` picks them and their order)
    assert.equal(flat(deck.cards).find((c) => c.id === 'wx_readings').layout.scroll, true);
    assert.deepEqual(flat(build({ console_id: 'wx', places: PLACES, readings: 'Wind, dew-point, nonsense, wind' }).view.cards).filter((c) => c.entity_key && c.preset === 'toggle-tab' && !/_(day|now|pick|sky)_/.test(c.id)).map((c) => c.id), ['wx_wind', 'wx_dew_point']);
    // the strip of places over them: a tile each, lit while it is the selected place, a tap selects it as its reticle does
    const strip = flat(deck.cards).find((c) => c.id === 'wx_strip');
    // (more than fit: it scrolls, with a mark at each edge, and moves to the tile of the selected place)
    assert.equal(strip.layout.scroll, true);
    // (a tile, and a line under it that is lit under the selected one)
    const stripTiles = strip.cards.filter((c) => !/_strip_line_/.test(c.id));
    assert.equal(strip.cards.length - stripTiles.length, 3);
    assert.deepEqual(stripTiles.map((c) => c.view_layout.scroll_into_view.when), ['home', 'the_cottage', 'jay'].map((state, n) => ({ key: 'place', state, default: n === 0 })));
    assert.deepEqual(stripTiles.map((c) => [c.id, c.text.label.content, c.entity, c.tap_action]), reticles(globe).map((p, n) => [`wx_strip_${['home', 'the_cottage', 'jay'][n]}`, nameOf(p), [`weather.home`, 'weather.cottage', undefined][n], p.tap_action]));
    // (on the page's black, each with a bar at its left: the selected one's lit)
    assert.deepEqual(stripTiles.map((c) => c.preset), ['outline', 'outline', 'outline']);
    assert.deepEqual(stripTiles[1].style.border.color.map_range, { key: 'place', home: DARK, the_cottage: 'theme:colors.card.buttonOn', jay: DARK, default: DARK });
    assert.equal(stripTiles[0].style.border.color.map_range.default, 'theme:colors.card.buttonOn', 'the first place is the selected one on a fresh display');
    assert.equal(stripTiles[1].style.card.color.background, 'var(--primary-background-color, black)');
    // a first place with no weather entity gives the cards none (NO WEATHER ENTITY FOR THIS PLACE)
    const dryFirst = flat(build({ console_id: 'wx', places: [PLACES[2], PLACES[0]] }).view.cards).filter((c) => c.entity_key);
    assert.ok(dryFirst.length > 0 && dryFirst.every((c) => c.entity === undefined));
    // away from now they read the forecast for the timeline's hour (whole hours, no glide)
    for (const c of readouts) assert.deepEqual(c.forecast, { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } });
    // the place's card: on a point of its own at each place (the reticle never hides), shown while that place
    // is the selected one and the deck is closed; its name, its reading in large text, a line of conditions
    const carriers = globe.points.filter((p) => p.card);
    assert.deepEqual(carriers.map((p) => [p.id, p.object, p.marker, p.latlon]), [
        ['wx_card_0_home', 'wx_earth', 'none', { entity: 'zone.home' }], ['wx_card_0_the_cottage', 'wx_earth', 'none', [45.3, -79.9]], ['wx_card_0_jay', 'wx_earth', 'none', carriers[2].latlon]
    ]);
    // (while it is the selected place, the place deck is closed and the rail's CARDS switch is on)
    const MASTER = { key: 'marks.on', state: true, default: true };
    assert.deepEqual(carriers[0].visible, { when: [{ key: 'place', state: 'home', default: true }, { key: 'drawer.place', state: false, default: true }, { key: 'cards.on', state: true, default: true }, { key: 'places.on', state: true, default: true }, MASTER] });
    assert.deepEqual(carriers[1].visible.when[0], { key: 'place', state: 'the_cottage', default: false });
    const pinned = carriers[0].card;
    assert.deepEqual([pinned.show, pinned.position, pinned.leader, pinned.width], ['always', 'bottom-right', { width: 5 }, 202]);
    // A panel of the console: the place's name on a lit bar (a mark says it opens the place), and under it the
    // reading and a line of conditions, framed in the same colour
    const [head, body] = pinned.card.cards;
    assert.deepEqual([pinned.card.type, pinned.card.layout.height, pinned.card.layout['grid-template-rows']], ['custom:lcards-layout-card', '117px', '28px minmax(0, 1fr)']);
    assert.deepEqual([head.text.label.content, head.text.open.content, head.style.card.color.background], ['HOME', 'PLACE ▸', 'theme:colors.card.buttonOn']);
    assert.deepEqual([body.entity, body.text.value.content, body.text.value.font_size, body.style.border.color], ['weather.home', readingText('temperature'), 56, 'theme:colors.card.buttonOn']);
    // (its line: the sky, the wind rounded with the way it blows from, the humidity)
    // (Home Assistant's state words can be missing for a whole page load: the bare state is then written as words)
    const say = (/** @type {any} */ hass) => new Function('entity', 'config', 'hass', body.text.more.content.slice(3, -3))({ entity_id: 'weather.home', state: 'partlycloudy', attributes: {} }, {}, hass);
    assert.deepEqual([say({ formatEntityState: (/** @type {any} */ e) => e.state }), say({ formatEntityState: () => 'Teilweise bewölkt' })], ['PARTLY CLOUDY', 'TEILWEISE BEWÖLKT']);
    assert.match(body.text.more.content, /^\[\[\[ .*formatEntityState.*'WIND ' \+ Math\.round\(w\).*wind_bearing.*'NW'.*humidity.* \]\]\]$/);
    // (away from now it reads the forecast, like the deck)
    assert.deepEqual(body.forecast, { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } });
    // (a tap on either opens the place deck, and closes the layers and the marks drawers: one at a time; a hold opens more info)
    for (const part of [head, body]) assert.deepEqual(part.tap_action, { action: 'set-state', values: { 'drawer.place': true, 'drawer.layers': false, 'drawer.marks': false, 'drawer.times': false } });
    assert.deepEqual([head.hold_action, body.hold_action], [{ action: 'more-info', entity: 'weather.home' }, { action: 'more-info' }]);
    // a place with no weather entity: its name, and that it has none
    assert.deepEqual(carriers[2].card.card.cards.map((c) => Object.keys(c.text)), [['name', 'label', 'open'], ['name', 'none']]);
    assert.equal(carriers[2].card.card.cards[1].text.none.content, 'NO WEATHER ENTITY');
    // (the line to it is in the lit colour)
    assert.equal(carriers[0].color, 'theme:colors.card.buttonOn');
    assert.equal(out.view.cards.find((c) => c.id === 'wx_glance'), undefined, 'no glance in the map\'s corner');
    // a chart for each reading, on the selected place too: what was recorded and the forecast, on the timeline's own
    // hours, each in a row that is open while its reading is switched on. Readings of one unit (humidity and cloud
    // here) are a group: one chart of them all, and a chart each for when the group is split
    const panes = cards.filter((c) => c.type === 'custom:lcards-chart' && !/^wx_chart_(places|days_|history_)/.test(c.id));
    assert.deepEqual(panes.map((c) => [c.id, c.chart_type, c.sources.length]), [
        ['wx_chart_join_temperature', 'line', 4], ['wx_chart_temperature', 'line', 2], ['wx_chart_feels_like', 'line', 2], ['wx_chart_precipitation_chance', 'column', 1], ['wx_chart_precipitation', 'column', 1], ['wx_chart_wind', 'line', 4], ['wx_chart_join_humidity', 'line', 4], ['wx_chart_humidity', 'line', 2], ['wx_chart_cloud', 'line', 2], ['wx_chart_pressure', 'line', 2]
    ]);
    const chart = panes[1];
    const whileOn = (/** @type {string} */ name, on = true) => ({ visible: { when: { key: `deck.${name}`, state: true, default: on } } });
    assert.deepEqual(chart.sources, [
        // (what was recorded in the resting grey, the forecast lit, as the timeline's lanes)
        // (no entity of their own here either: one of these places has no weather)
        { entity: 'weather.home', entity_key: 'place.weather', attribute: 'temperature', name: 'TEMPERATURE', color: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', ...whileOn('temperature') },
        { entity: 'weather.home', entity_key: 'place.weather', attribute: 'temperature', forecast: { type: 'hourly' }, name: 'TEMPERATURE', color: 'theme:colors.card.buttonOn', ...whileOn('temperature') }
    ]);
    // the wind's line has its direction as arrows under it, recorded and ahead
    assert.deepEqual(cards.find((c) => c.id === 'wx_chart_wind').sources.map((x) => [x.attribute, x.type, !!x.forecast]), [['wind_speed', undefined, false], ['wind_speed', undefined, true], ['wind_bearing', 'arrows', false], ['wind_bearing', 'arrows', true]]);
    // (typed places are not in LCARdS Config: no nights, no normals)
    assert.ok(panes.every((c) => !c.state_bands && !c.value_bands));
    // (it counts what it draws: with no data for the place the row stays closed)
    assert.equal(chart.count_key, 'deck.data.temperature');
    const chance = cards.find((c) => c.id === 'wx_chart_precipitation_chance');
    assert.deepEqual([chance.yaxis, chance.sources[0].name], [[{ id: 'precipitation_chance', min: 0, max: 100 }], 'CHANCE OF PRECIPITATION']);
    // (Home Assistant keeps no record of precipitation: its chart is the forecast alone, as columns)
    assert.deepEqual(panes[4].sources, [{ entity: 'weather.home', entity_key: 'place.weather', attribute: 'precipitation', forecast: { type: 'hourly' }, name: 'PRECIPITATION', color: 'theme:colors.card.buttonOn', ...whileOn('precipitation', false) }]);
    // (a chart's row is open while its reading is on and the place has a weather entity: without one there are no
    // charts, and the line over the readings says why)
    const withWeather = { key: 'place.weather', not_state: 'none', default: true };
    const paneBlock = cards.find((c) => c.id === 'wx_panes');
    assert.deepEqual(paneBlock.layout.areas.p_wind, { visible: { when: [{ key: 'deck.wind', state: true, default: true }, { key: 'deck.data.wind', above: 0, default: true }, withWeather] } });
    // A group. Joined (as it opens): one pane, there while one of its readings is on (the chart counts the lines it
    // draws into deck.shown.<group>), with a tab at its left that splits it. Split: a pane a reading, and a bracket
    // down their left side that joins them again
    const joined = { key: 'deck.split.humidity', state: false, default: true }, split = { key: 'deck.split.humidity', state: true, default: false };
    assert.deepEqual(paneBlock.layout.areas.j_humidity, { visible: { when: [joined, { key: 'deck.shown.humidity', above: 0, default: false }, withWeather] } });
    // (the tab and the bracket only with two readings in it: with one there is nothing to split or to join, review 2026-12-29)
    const several = { key: 'deck.shown.humidity', above: 1, default: false };
    assert.deepEqual(paneBlock.layout.areas.t_humidity, { visible: { when: [joined, several, withWeather] } });
    assert.deepEqual(paneBlock.layout.areas.p_cloud, { visible: { when: [split, { key: 'deck.cloud', state: true, default: false }, { key: 'deck.data.cloud', above: 0, default: true }, withWeather] } });
    assert.deepEqual(out.declaration.keys['deck.split.humidity'], { type: 'boolean', default: false });
    const group = panes.find((c) => c.id === 'wx_chart_join_humidity');
    // (the only one of the group that shows: grey as it was recorded, lit as it is forecast, like any reading alone)
    const alone = (/** @type {string} */ colour) => ({ map_range: { key: 'deck.shown.humidity', 'below:2': colour, default: 'var(--primary-text-color)' } });
    assert.equal(group.count_key, 'deck.shown.humidity');
    // (each reading's lines in a colour of its own, there while its tile is on)
    assert.deepEqual(group.sources.map((x) => [x.name, x.color, x.visible.when.key, !!x.forecast]), [
        ['HUMIDITY', 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', 'deck.humidity', false], ['HUMIDITY', 'theme:colors.card.buttonOn', 'deck.humidity', true],
        ['CLOUD', alone('var(--lcars-ui-secondary, var(--lcards-gray-medium-light))'), 'deck.cloud', false], ['CLOUD', alone('theme:colors.card.buttonOn'), 'deck.cloud', true]
    ]);
    assert.deepEqual([cards.find((c) => c.id === 'wx_split_humidity').tap_action, cards.find((c) => c.id === 'wx_join_humidity').tap_action], [{ action: 'set-state', key: 'deck.split.humidity', value: true }, { action: 'set-state', key: 'deck.split.humidity', value: false }]);
    assert.deepEqual(cards.find((c) => c.id === 'wx_join_humidity_states').layout.areas, { bracket: { visible: { when: [split, several] } } });
    // (the bracket is a named area with no condition: placed by lines it did not count, and with every group split its column closed, 2026-12-28)
    assert.equal(cards.find((c) => c.id === 'wx_join_humidity_states').view_layout['grid-area'], 'b_humidity');
    assert.equal(paneBlock.layout.areas.b_humidity, undefined);
    // (the panes: none lower than 72 px, and the block scrolls; a tab's width at each pane's left)
    assert.deepEqual([paneBlock.layout.scroll, paneBlock.layout['grid-template-columns']], [true, '22px minmax(0, 1fr)']);
    assert.match(paneBlock.layout['grid-template-rows'], /^minmax\(72px, 1fr\)( minmax\(72px, 1fr\))+$/);
    // A pane is clean: its name over the plot in its line's colour with no mark beside it, the scale's range
    // at the other end (in the plot both lay on the lines, 2026-12-28), no axis numbers (the room they had less the tab, so every plot keeps the timeline's edge)
    assert.deepEqual([chart.style.legend, chart.style.xaxis, chart.style.yaxis], [{ show: true, position: 'top', align: 'left', show_icon: false, font_size: 16, text_transform: 'uppercase' }, { labels: { show: false } }, { labels: { show: false, width: 18 }, show_range: true }]);
    // the days: the timeline's own day names carry the selected place's sky, high and low
    assert.deepEqual(cards.find((c) => c.id === 'wx_timeline').style.gauge.scale.labels.forecast, { entity: 'weather.home', entity_key: 'place.weather', color: 'var(--primary-text-color)' });
    assert.equal(cards.find((c) => c.id === 'wx_charts').layout['grid-template-areas'], '"forecast"\n"panes"\n"shown"\n"compare"\n"history"\n"sky"');
    assert.match(paneBlock.layout['grid-template-areas'], /^"t_temperature j_temperature"\n"b_temperature p_temperature"\n"b_temperature p_feels_like"\n"\. p_precipitation_chance"\n"\. p_precipitation"\n"\. p_wind"\n"t_humidity j_humidity"\n"b_humidity p_humidity"\n"b_humidity p_cloud"\n"\. p_pressure"\n"\. none"$/);
    // (every tile off: a line, not a black block)
    assert.equal(cards.find((c) => c.id === 'wx_panes_none').text.label.content, 'PICK A READING');
    const off = paneBlock.layout.areas.none.visible.when;
    assert.deepEqual(off.map((w) => [w.key, w.state, w.default]).slice(0, 2), [['deck.temperature', false, false], ['deck.feels_like', false, true]]);
    assert.ok(off.length >= 8);
    for (const c of panes) assert.deepEqual([c.sync_group, c.graph_span, c.cursor], [chart.sync_group, chart.graph_span, chart.cursor]);
    // (a wide console has a span control: the chart's window follows the span's name, a time span for each)
    assert.equal(chart.console, 'wx');
    assert.deepEqual(chart.graph_span, { map_range: { key: 'time.span', '24h': '24h', '3d': '72h', '10d': '240h', default: '72h', smooth: 0 } });
    assert.deepEqual(chart.span, { offset: { map_range: { key: 'time.span', '24h': '+18h', '3d': '+48h', '10d': '+192h', default: '+48h', smooth: 0 } } });
    // a line at the timeline's hour: the cursor follows the key the timeline writes
    assert.deepEqual(chart.cursor, { offset: { map_range: { key: 'time.offset_h', default: 0 } } });
    // the shared axis: the chart's plot has fixed edges (a sync_group, 44 + 8 px and 16 px), the timeline the same margins
    // (a pane's axis room is 44 px less the tab at its left and the gap: the plot starts where the timeline does)
    assert.deepEqual([chart.sync_group, chart.style.yaxis.labels.width, paneBlock.layout['grid-template-columns'], paneBlock.layout['grid-gap']], ['wx_time', 18, '22px minmax(0, 1fr)', '0px 4px']);
    const timeline = cards.find((c) => c.id === 'wx_timeline' || c.id === 'weather_timeline');
    // (and room over it for the cursor's callout)
    assert.deepEqual(timeline.view_layout, { margin: '34px 16px 0 52px' });
    assert.deepEqual([timeline.control.min.map_range['3d'], timeline.control.max.map_range['3d']], [-24, 48]);
    // ...and the deck is as wide as the timeline, its readings in the column the timeline's buttons stand in
    const time = out.view.cards.find((c) => c.id === 'wx_time');
    assert.equal(deck.layout['grid-template-columns'].split(' minmax')[0], time.layout['grid-template-columns'].split(' minmax')[0]);
    assert.match(out.view.layout['grid-template-areas'], /"rail deck( deck)+"\n"rail time( time)+"/);
    const status = cards.find((c) => c.id === 'wx_place_status');
    assert.deepEqual(status.text.none.show, { when: { key: 'place.weather', state: NO_WEATHER, default: false } });
    assert.match(status.text.forecast.content, /NO FORECAST FOR THIS TIME/);
    assert.deepEqual([status.entity_key, !!status.forecast], ['place.weather', true]);
    // (only read: a tap does nothing)
    assert.deepEqual(status.tap_action, { action: 'none' });
    // the title row says what the map shows: the place, the level and the time
    const showing = cards.find((c) => c.id === 'wx_showing');
    assert.equal(showing.text.place.content, '{console:place.name}');
    const when = cards.find((c) => c.id === 'wx_when');
    // (NOW, or the day and hour the timeline is at)
    assert.equal(when.text.shown.content, '{console:time.offset_h:hours_from_now}');
    assert.deepEqual(issues({ views: [out.view] }), []);
});

test('zoom levels: a slider over the named levels with a step either side, a regional map and a street map of the selected place on one key', () => {
    const out = build({ console_id: 'wx', places: PLACES });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // the level in the rail: a block for each stop, lit while the view is on it, the highest on top, and a step either side
    const stops = ['orbit', 'region', 'local'].map((name) => cards.find((c) => c.id === `wx_level_${name}`));
    assert.deepEqual(stops.map((c) => [c.text.label.content, c.tap_action, c.view_layout['grid-area']]), [
        ['ORBIT', { action: 'set-state', key: 'view.level', value: 0 }, 'l_0'],
        ['REGION', { action: 'set-state', key: 'view.level', value: 1 }, 'l_1'],
        ['LOCAL', { action: 'set-state', key: 'view.level', value: 2 }, 'l_2']
    ]);
    // A level's block is dark and the selected one is outlined in the lit colour: its border and its name follow the key
    assert.deepEqual(stops.map((c) => [c.preset, c.style.card.color.background.map_range.key, c.text.label.color.map_range.key]), Array(3).fill(['outline', 'view.level', 'view.level']));
    assert.deepEqual(stops.map((c) => c.style.border.color.map_range), [
        // (every level is named, its own lit: only a key with no value takes the default, the resting level's, the globe here)
        { key: 'view.level', zero: 'theme:colors.card.buttonOn', non_zero: DEEP, default: 'theme:colors.card.buttonOn' },
        { key: 'view.level', 1: 'theme:colors.card.buttonOn', zero: DEEP, non_zero: DEEP, default: DEEP },
        { key: 'view.level', 2: 'theme:colors.card.buttonOn', zero: DEEP, non_zero: DEEP, default: DEEP }
    ]);
    assert.equal(cards.find((c) => c.id === 'wx_zoom'), undefined, 'no slider for the level');
    assert.deepEqual([cards.find((c) => c.id === 'wx_zoom_in').tap_action, cards.find((c) => c.id === 'wx_zoom_out').tap_action], [
        { action: 'set-state', key: 'view.level', step: 1, min: 0, max: 2, default: 0 },
        { action: 'set-state', key: 'view.level', step: -1, min: 0, max: 2, default: 0 }
    ]);
    const rail = out.view.cards.find((c) => c.id === 'wx_rail');
    assert.equal(rail.view_layout['grid-area'], 'rail');
    // (the rail is the first column, the whole height of the console)
    assert.ok(out.view.layout['grid-template-areas'].split('\n').every((row) => row.startsWith('"rail ')));
    // Twelve columns. The drawers in pairs (a count or a switch, five columns, and the name, seven), a gap between
    // groups and no caption; the levels, the highest on top; the two steps; north up; what is left; the foot
    const railRows = rail.layout['grid-template-areas'].split('\n').map((r) => r.replace(/"/g, '').split(' '));
    assert.ok(railRows.every((r) => r.length === 12));
    assert.deepEqual(railRows.map((r) => [...new Set(r)].join(' ')), ['cap_t', 'c_layers d_layers', 'c_marks d_marks', '.', 'c_place d_place', '.', 'l_2', 'l_1', 'l_0', 'zin zout', '.', 'north', 'fill', 'cap_b']);
    assert.deepEqual([railRows[1].filter((a) => a === 'c_layers').length, railRows[9].filter((a) => a === 'zin').length], [5, 6]);
    // (a cap at its top and its foot, and a filler for what is left)
    assert.match(rail.layout['grid-template-areas'], /^"cap_t( cap_t){11}"/);
    // (the head is an elbow that reaches into the header's bar, its arm as wide as the rail)
    const corner = out.view.cards.find((c) => c.id === 'wx_corner');
    // (one whose bar grows with the rail, turned as the dashboard's frame is, then one of a fixed size for the bend)
    assert.deepEqual([corner.view_layout['grid-area'], corner.view_layout.margin, corner.layout['grid-template-columns']], ['rail', '0 -75px 0 0', 'minmax(0, 1fr) 83px']);
    assert.deepEqual(corner.cards.map((c) => [c.type, c.view_layout['grid-area'], c.elbow?.segment.bar_width]), [['custom:lcards-elbow', 'arm', 40], ['custom:lcards-elbow', 'bend', 10]]);
    assert.deepEqual([corner.cards[0].elbow.segment.outer_curve, corner.cards[0].elbow.segment.bar_height], [32, 48]);
    // (its foot is square)
    assert.equal(rail.cards.find((c) => c.id === 'wx_rail_cap_b').style.border.radius, 0);
    // no camera pad on the map: the rail and the fingers are the controls
    assert.equal(globe.camera.buttons, undefined);
    // a hold on a place selects it and goes one level down at it (and back to orbit from the last): the map never
    // goes to what was tapped before
    const selects = { place: 'home', 'place.weather': 'weather.home', 'place.name': 'HOME', 'place.point': 'wx_place_home' };
    assert.deepEqual(reticles(globe).filter((p) => /_home$/.test(p.id)).map((p) => p.hold_action), [1, 2, 0].map((level) => ({ action: 'set-state', values: { ...selects, 'view.level': level } })));
    assert.deepEqual(globe.camera.view, { key: 'view.level', default: 0, views: ['orbit', 'region', 'local'] });
    assert.deepEqual(Object.keys(globe.camera.views), ['orbit', 'region', 'local', 'north', 'close']);
    // the level opens on the globe and is not saved; the maps centre on the first place's point
    assert.deepEqual(out.declaration.keys['view.level'], { type: 'number', default: 0, saved: false });
    assert.deepEqual(out.declaration.keys['place.point'], { type: 'string', default: 'wx_place_home' });
    // the globe fades out as the regional map fades in; the street map takes over from that
    const [earth, region, streets] = globe.objects;
    assert.deepEqual(earth.opacity, { map_range: { key: 'view.level', input: [0, 1], output: [1, 0], default: 1 } });
    // (the regional map keeps the first place as its centre: the camera flies across it to what is selected)
    assert.deepEqual([region.type, region.latlon, region.endless, region.detail], ['map', { point: 'wx_place_home' }, true, 'medium']);
    assert.deepEqual(region.opacity, { map_range: { key: 'view.level', input: [1, 2], output: [1, 0], zero: 0, default: 0 } });
    // (the street map is of what the camera looks at, and stands at that spot of the regional map)
    assert.deepEqual([streets.type, streets.render, streets.latlon, streets.at], ['map', 'streets', { point: 'wx_focus_place' }, 'wx_focus_place']);
    // where the camera looks: a point that stands where the selected place stands, on the regional map and on the globe
    const focus = globe.points.filter((p) => /_focus_/.test(p.id));
    assert.deepEqual(focus.map((p) => [p.id, p.object, p.latlon, p.marker]), [
        ['wx_focus_place', 'wx_region', { point_key: 'place.point', point: 'wx_place_home' }, 'none'],
        ['wx_focus_earth', 'wx_earth', { point: 'wx_focus_place' }, 'none']
    ]);
    // a place outside the frame has a pointer at the frame's edge, on every level (the globe turns to the selected
    // place, so on a short card another one can leave the frame)
    assert.deepEqual(['wx_place_the_cottage', 'wx_region_the_cottage', 'wx_street_the_cottage'].map((id) => globe.points.find((p) => p.id === id).pointer), Array(3).fill({ label: 'THE COTTAGE' }));
    // the map views target it (a place change is a flight across the map); the globe views stand over it (the globe turns)
    assert.deepEqual([globe.camera.views.region.target, globe.camera.views.local.target], ['wx_focus_place', 'wx_focus_place']);
    assert.deepEqual([globe.camera.views.orbit.target, globe.camera.views.orbit.over, globe.camera.views.close.over], [[0, 0, 0], 'wx_focus_earth', 'wx_focus_earth']);
    assert.deepEqual(streets.opacity, { map_range: { key: 'view.level', input: [1, 2], output: [0, 1], default: 0 } });
    // the weather is on the regional map too, on the same keys as the globe's (clouds are not lit there: a map has no night side)
    assert.deepEqual(region.layers.map((l) => [l.id, l.opacity, l.visible]), earth.layers.map((l) => [l.id, l.opacity, l.visible]));
    assert.ok(earth.layers.some((l) => l.lit) && !region.layers.some((l) => l.lit));
    assert.equal(streets.layers, undefined);
    // each place stands on the globe and on both maps, each while its own level shows; a tap also names the point.
    // On the globe and the regional map it is a named reticle; on the street map a position mark with no name
    // (the map names the town itself) and, for a zone, its radius
    assert.deepEqual(reticles(globe).filter((p) => /_home$/.test(p.id)).map((p) => [p.id, p.object, p.marker, nameOf(p), p.visible.when[0], p.zone_radius]), [
        ['wx_place_home', 'wx_earth', { shape: 'corners', size: 40, border: true }, 'HOME', { key: 'view.level', below: 0.5, default: true }, undefined],
        ['wx_region_home', 'wx_region', { shape: 'corners', size: 40, border: true }, 'HOME', { key: 'view.level', above: 0.5, below: 1.5, default: false }, undefined],
        ['wx_street_home', 'wx_streets', { shape: 'dot', size: 13, border: true }, undefined, { key: 'view.level', above: 1.5, default: false }, true]
    ]);
    assert.equal(reticles(globe).find((p) => p.id === 'wx_street_the_cottage').zone_radius, undefined);
    for (const p of reticles(globe).filter((x) => nameOf(x) === 'THE COTTAGE')) assert.equal(p.tap_action.values['place.point'], 'wx_place_the_cottage');
    assert.deepEqual(issues({ views: [out.view] }), []);

    // orbit and region only: two buttons, no street map, the regional map simply fades in
    const two = build({ console_id: 'wx', places: PLACES, zoom: 'region', detail: 'high' });
    // the regional map's width is a question: the frame it shows of the selected place (1,500 km unless asked)
    const mapOf = (/** @type {any} */ out) => flat(out.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').objects.find((o) => o.type === 'map' && o.render !== 'streets');
    assert.equal(mapOf(two).span, 1500);
    assert.equal(mapOf(build({ console_id: 'wx', places: PLACES, zoom: 'region', region_width: '500' })).span, 500);
    assert.equal(mapOf(build({ console_id: 'wx', places: PLACES, zoom: 'region', region_width: 2500 })).span, 2500);
    assert.equal(mapOf(build({ console_id: 'wx', places: PLACES, zoom: 'region', region_width: 'wide' })).span, 1500, 'an answer that is not one of the widths: the default');
    const twoGlobe = flat(two.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.deepEqual(flat(two.view.cards).filter((c) => /^wx_level_/.test(c.id)).map((c) => c.text.label.content), ['ORBIT', 'REGION']);
    assert.deepEqual(twoGlobe.objects.map((o) => [o.type, o.render]), [['sphere', undefined], ['map', undefined]]);
    assert.equal(twoGlobe.objects[1].detail, 'high');
    assert.deepEqual(twoGlobe.objects[1].opacity, { map_range: { key: 'view.level', input: [0, 1], output: [0, 1], default: 0 } });
    assert.deepEqual(twoGlobe.camera.view.views, ['orbit', 'region']);
    assert.deepEqual(issues({ views: [two.view] }), []);

    // the globe alone: no zoom control, no maps, no level key
    const none = build({ console_id: 'wx', places: PLACES, zoom: 'none' });
    const noneGlobe = flat(none.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.equal(flat(none.view.cards).find((c) => c.id === 'wx_zoom'), undefined);
    assert.doesNotMatch(none.view.cards.find((c) => c.id === 'wx_rail').layout['grid-template-areas'], /zoom/);
    assert.deepEqual(noneGlobe.objects.map((o) => o.type), ['sphere']);
    assert.equal(noneGlobe.camera.view, 'orbit');
    assert.equal(none.declaration.keys['view.level'], undefined);

    // an installation without the map tiles integration answers the globe alone; one with it, all three
    assert.equal(starter.defaults({ hass: { config: { components: ['weather'] }, states: {} } }).zoom, 'none');
    assert.equal(starter.defaults({ hass: { config: { components: ['map_tiles'] }, states: {} } }).zoom, undefined);
    // one arrangement, for a tablet or larger: a phone is not asked about, and an answer kept from before is let go
    assert.ok(!starter.params.some((p) => /phone/i.test(JSON.stringify(p)) || ['arrangement', 'title'].includes(p.key)));
    assert.deepEqual(build({ console_id: 'wx', arrangement: 'phone', places: PLACES }), build({ console_id: 'wx', places: PLACES }));
});

test('no card with an entity is left to a button\'s default tap, which toggles: a weather entity cannot be switched', () => {
    // (the line under the strip asked Home Assistant for weather.turn_off on every tap, hold and double tap, 2026-12-28)
    const every = (cards) => (cards ?? []).flatMap((c) => [c, ...every(c.cards), ...every((c.points ?? []).map((p) => p.card?.card).filter(Boolean))]);
    const three = [{ entity: 'zone.home', name: 'Home', weather: 'weather.home' }, { latitude: 45.3, longitude: -79.9, name: 'The Cottage', weather: 'weather.cottage' }, { entity: 'person.jay', name: '', weather: '' }];
    const consoles = {
        wide: { places: three, trackers: 'person.jay, device_tracker.car', lightning: 'blitzortung', zoom: 'area' },
        one: { places: three.slice(0, 1) }
    };
    for (const [name, typed] of Object.entries(consoles)) {
        const cards = every(build(typed).view.cards);
        const buttons = cards.filter((c) => /^custom:lcards-(button|elbow)$/.test(c.type) && (c.entity || c.entity_key));
        assert.ok(buttons.length > 3, `${name}: the console has cards with an entity`);
        assert.deepEqual(buttons.filter((c) => !c.tap_action).map((c) => c.id), [], `${name}: each has an action of its own`);
        assert.deepEqual(buttons.filter((c) => c.tap_action.action === 'toggle').map((c) => c.id), [], `${name}: none toggles`);
        // a hold on each opens Home Assistant's own dialog for its entity; the line under the strip is only read
        assert.deepEqual(buttons.filter((c) => c.hold_action?.action !== 'more-info').map((c) => c.id.replace(/^weather_/, '')).filter((i) => !/^instrument_/.test(i)), buttons.some((c) => /_picks_status$/.test(c.id)) ? ['place_status', 'days_status', 'picks_status', 'sky_status'] : ['place_status'], `${name}: a hold opens more info`);
    }
});

test('the header: a bar, how old the map is, and three words that are taps; a list of places drops from the place, the title by the end cap', () => {
    const out = build({ console_id: 'wx', places: PLACES, zoom: 'area' });
    const cards = flat(out.view.cards);
    const header = cards.find((c) => c.id === 'wx_header');
    // a cap, a bar that takes what the words leave, a thin rule under it and how old the map is under that; a square cap at the end
    const rows = header.layout['grid-template-areas'].split('\n').map((r) => r.replace(/"/g, '').split(' '));
    // (the time, the level, then the place by the end cap: the time's width changes, and before the others it moves only the bar's end. Q184, 2027-01-01)
    const ids = header.layout['grid-template-areas'].split('\n')[0].match(/showing_\w+/g);
    assert.deepEqual(rows, [['cap', 'bar'], ['.', 'rule'], ['.', 'late']].map((left) => [...left, 'when_now', 'when_moved', 'level_0', 'level_1', 'level_2', 'level_3', ...ids, 'end']));
    // (a cell as wide as each place's name, of which the selected place's is open; the title's one card lies across them)
    assert.equal(ids.length, PLACES.length);
    assert.deepEqual(ids.map((a) => header.layout.areas[a].visible.when.key), ids.map(() => 'place'));
    assert.equal(ids.filter((a) => header.layout.areas[a].visible.when.default).length, 1);
    assert.deepEqual(cards.find((c) => c.id === 'wx_showing').view_layout, { 'grid-row': '1 / -1', 'grid-column': `9 / ${9 + PLACES.length}` });
    assert.equal(header.layout['grid-template-columns'].split(' ').filter((t) => t === 'minmax(0,' ).length, 1, 'one track takes the rest: the bar');
    // no title, day or clock: nothing while all is well, and a yellow plate for each layer or feed that is late
    assert.equal(cards.some((c) => /_chip_/.test(c.id ?? '')), false);
    const late = cards.find((c) => c.id === 'wx_late');
    assert.deepEqual(late.layout.areas, { ...Object.fromEntries([1, 2, 3].map((n) => [`late_${n}`, { visible: { when: { key: `layer.late.${n}.name`, not_state: '', default: false } } }])), late_more: { visible: { when: { key: 'layer.late.count', above: 3, default: false } } } });
    const plate = (/** @type {string} */ name, /** @type {string} */ status, state = 'stale') => inScript(late.cards[0].text.label.content, { 'layer.late.1.name': name, 'layer.late.1.status': status, 'layer.late.1.state': state });
    assert.deepEqual(consoleTokenKeys(late.cards[0].text.label.content).sort(), ['layer.late.1.name', 'layer.late.1.state', 'layer.late.1.status'], 'the plate follows its keys');
    assert.deepEqual([plate('Clouds', '30 DEC 03:00 · STALE'), plate('Wind', 'UPDATE FAILED', 'failing'), plate('Radar, snow, North America', '30 DEC 03:00 · STALE')],
        ['CLOUDS: LAST PICTURE 30 DEC 03:00', 'WIND: UPDATE FAILED', 'RADAR, SNOW: LAST PICTURE 30 DEC 03:00']);
    // (a feed says which it is: whose country's alerts, or an entity's whole name)
    assert.deepEqual([plate('Weather alerts, Canada', 'RECEIVED 30 DEC 03:10 · UPDATE FAILED', 'failing'), plate('Weather alerts, Norway', 'UPDATE FAILED', 'failing'), plate('Environment Canada, Vancouver', 'RECEIVED 30 DEC 03:10', 'stale')],
        ['CANADA ALERTS: NOT RECEIVED SINCE 30 DEC 03:10', 'NORWAY ALERTS: UPDATE FAILED', 'ENVIRONMENT CANADA, VANCOUVER: NOT RECEIVED SINCE 30 DEC 03:10']);
    // (a layer with nothing for the timeline's time; and how many more are late than there are plates)
    assert.deepEqual(['held', 'nodata'].map((state) => plate('Sea surface temperature', '29 DEC 00:00 · HELD', state)), Array(2).fill('SEA SURFACE TEMPERATURE: NO PICTURE FOR THIS TIME'));
    assert.equal(inScript(late.cards[3].text.label.content, { 'layer.late.count': 6 }), '+3 MORE');
    // (the time is the display's own, and says its zone)
    assert.match(says(cards.find((c) => c.id === 'wx_when_moved').text.zone.content), /^[A-Z]{2,5}([+-][0-9:]+)?$/);
    assert.equal(cards.find((c) => c.id === 'wx_when').text.zone, undefined);
    // the place: a tap opens the list of places (a key of this display, never saved, that returns with the drawers)
    assert.deepEqual(cards.find((c) => c.id === 'wx_showing').tap_action, { action: 'set-state', key: 'list.places', toggle: true, default: false });
    assert.deepEqual(out.declaration.keys['list.places'], { type: 'boolean', default: false, saved: false });
    assert.ok(out.view.reset_keys.includes('list.places'));
    // the level: a word a level, of which the level shows its own; a tap goes to the next and from the last to the first
    assert.deepEqual(cards.filter((c) => /^wx_word_level_\d$/.test(c.id)).map((c) => [c.text.label.content, c.tap_action.value, c.console]), [['· ORBIT ·', 1, 'wx'], ['· REGION ·', 2, 'wx'], ['· AREA ·', 3, 'wx'], ['· LOCAL ·', 0, 'wx']]);
    // (each word in a cell as wide as it is, of which the level shows one: the words stand evenly, 2026-12-28)
    assert.deepEqual([0, 1].map((n) => header.layout.areas[`level_${n}`].visible.when), [{ key: 'view.level', state: 0, default: true }, { key: 'view.level', state: 1, default: false }]);
    const px = header.layout['grid-template-columns'].match(/\d+(?=px)/g).map(Number).slice(1);
    // (now, moved, orbit, region, area, local, a place each, end)
    assert.ok(px[2] < px[3] && px[4] < px[3] && px[0] < px[2] && px[1] < 6 * 48, `the words' cells ${px}`);
    // the place is the one title, in the theme's text colour; the level and NOW are its state, in the quiet grey (Q185)
    assert.deepEqual([cards.find((c) => c.id === 'wx_showing').text.place.color, cards.find((c) => c.id === 'wx_word_level_0').text.label.color], ['var(--primary-text-color)', 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))']);
    // (the list of places drops under the place: its right edge is the word's, by the end cap)
    assert.match(cards.find((c) => c.id === 'wx_places_list').view_layout.margin, new RegExp(`^0 ${px[px.length - 1]}px 0 `));
    // (a tap with no block behind the word, on hover either)
    for (const i of ['wx_showing', 'wx_word_level_0', 'wx_when', 'wx_when_moved']) assert.deepEqual(cards.find((c) => c.id === i).style.card.color.background, { default: 'transparent', hover: 'transparent', pressed: 'transparent' });
    // the time: NOW in a narrow cell and the day and hour in a wide one, in the map's orange; the time shows one of
    // the two and a tap on either returns the timeline to now
    assert.deepEqual(Object.fromEntries(Object.entries(header.layout.areas).filter(([name]) => /^when/.test(name))), { when_now: { visible: { when: { key: 'time.offset_h', state: 0, default: true } } }, when_moved: { visible: { when: { key: 'time.offset_h', not_state: 0, default: false } } } });
    assert.deepEqual(['wx_when', 'wx_when_moved'].map((i) => { const c = cards.find((x) => x.id === i); return [c.text.shown.content, c.text.shown.color, c.tap_action]; }), [
        ['{console:time.offset_h:hours_from_now}', 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', { action: 'set-state', key: 'time.offset_h', value: 0 }],
        ['{console:time.offset_h:hours_from_now}', 'base(var(--lcars-orange, var(--lcards-orange-medium)))', { action: 'set-state', key: 'time.offset_h', value: 0 }]
    ]);
    // The list: in the map's own cell, over its corner. A row for each place (its reading now, the selected one
    // outlined), which selects the place and closes the list; a last row opens the place deck. Each row is an area
    // that closes with the key, so the shut list has no height and the map takes every tap
    const list = cards.find((c) => c.id === 'wx_places_list');
    assert.deepEqual([list.view_layout['grid-area'], list.view_layout['align-self'], list.layout.height], ['globe', 'start', 'auto']);
    const shown = { visible: { when: { key: 'list.places', state: true, default: false } } };
    assert.deepEqual(list.layout.areas, { pl_home: shown, pl_the_cottage: shown, pl_jay: shown, pl_deck: shown, pl_ground: shown });
    const cottage = list.cards.find((c) => c.id === 'wx_list_the_cottage');
    assert.deepEqual(cottage.tap_action.values, { place: 'the_cottage', 'place.weather': 'weather.cottage', 'place.name': 'THE COTTAGE', 'place.point': 'wx_place_the_cottage', 'list.places': false });
    assert.deepEqual([cottage.entity, cottage.text.value.content, cottage.hold_action], ['weather.cottage', readingText('temperature'), { action: 'more-info' }]);
    // (a place with no weather entity has its name and no reading)
    assert.deepEqual([list.cards.find((c) => c.id === 'wx_list_jay').entity, list.cards.find((c) => c.id === 'wx_list_jay').text.value], [undefined, undefined]);
    assert.deepEqual(list.cards.at(-1).tap_action, { action: 'set-state', values: { 'drawer.place': true, 'list.places': false, 'drawer.layers': false, 'drawer.marks': false, 'drawer.times': false } });
    // one place: nothing to list, the word opens the deck
    const one = build({ console_id: 'wx', places: PLACES.slice(0, 1) });
    assert.equal(flat(one.view.cards).find((c) => c.id === 'wx_places_list'), undefined);
    assert.deepEqual(flat(one.view.cards).find((c) => c.id === 'wx_showing').tap_action, { action: 'set-state', values: { 'drawer.place': true, 'drawer.layers': false, 'drawer.marks': false, 'drawer.times': false } });
    assert.equal(one.declaration.keys['list.places'], undefined);
    assert.deepEqual(issues({ views: [out.view] }), []);
});

test('text sizes: one table, on Home Assistant\'s steps where one fits, and every size and row times the text scale', () => {
    const sizes = (typed) => { const cards = flat(build({ console_id: 'wx', places: PLACES, ...typed }).view.cards); const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card'); return { name: globe.labels.styles.place.font_size, reading: globe.points.find((p) => p.card).card.card.cards[1].text.value.font_size, control: cards.find((c) => c.id === 'wx_drawer_layers').text.label.font_size, rail: cards.find((c) => c.id === 'wx_rail').layout['grid-template-rows'].split(' ')[0] }; };
    // (a name on the map 24, 2xl; the card's reading 56; controls 20, xl)
    assert.deepEqual(sizes({}), { name: 24, reading: 56, control: 20, rail: '48px' });
    // the scale multiplies the texts and the rows that hold them, between a half and double
    assert.deepEqual(sizes({ text_scale: 1.25 }), { name: 30, reading: 70, control: 25, rail: '60px' });
    assert.deepEqual([sizes({ text_scale: 9 }).control, sizes({ text_scale: 'x' }).control, sizes({ text_scale: 0 }).control], [40, 20, 20]);
    // it is filled in from the HA-LCARS font scale helper, when that is set
    const helper = (state) => starter.defaults({ hass: { config: {}, states: { 'input_number.lcars_font_scale': { state } } } }).text_scale;
    assert.deepEqual([helper('1.2'), helper('1'), helper('unknown'), helper('5')], [1.2, undefined, undefined, 2]);
    assert.deepEqual(issues({ views: [build({ console_id: 'wx', places: PLACES, text_scale: 1.25 }).view] }), []);
});

test('the questions in sections: the places open first, and every section says its answers', () => {
    // (one section is open at a time in the Studio, and a closed one shows its summary: the console is read in eight lines)
    assert.deepEqual(starter.groups.map((g) => [g.id, g.expanded === true]), [['places', true], ['map', false], ['layers', false], ['marks', false], ['deck', false], ['movement', false], ['rest', false], ['advanced', false]]);
    assert.deepEqual(['none', 'quiet', 'powering_up', 'own'].map((entrances) => starter.groups.find((g) => g.id === 'movement').summary({ entrances })), ['nothing moves in', 'quiet', 'powering up', 'your own']);
    for (const p of starter.params) assert.ok(starter.groups.some((g) => g.id === p.group), `${p.key} is in a section`);
    // what nobody needs for a first console is under Advanced; the places have a section to themselves
    const of = (group) => starter.params.filter((p) => p.group === group).map((p) => p.key);
    assert.deepEqual(of('advanced'), ['console_id', 'scope', 'text_size', 'text_scale']);
    assert.deepEqual([of('places'), of('rest')], [['places'], ['rest_level', 'rest_place', 'rest', 'rest_after']]);
    assert.deepEqual(of('map').slice(0, 3), ['zoom', 'region_width', 'detail']);
    const values = layoutStarterParams(starter, { places: PLACES, trackers: 'person.anna', lightning: 'blitzortung, usgs_earthquakes_feed', alerts: 'alerts_canada' });
    const says = Object.fromEntries(starter.groups.map((g) => [g.id, g.summary(values, { catalogue })]));
    assert.equal(says.places, '3 places');
    assert.equal(says.map, 'orbit, region, area, local · 1500 km');
    assert.match(says.layers, /^follows LCARdS Config · \d+ on$/);
    assert.equal(says.marks, 'alert areas · 2 event sources · 1 tracker');
    assert.equal(says.deck, '5 views · 8 days ahead · 8 readings');
    assert.equal(says.rest, 'the drawers close after 5 min');
    assert.equal(says.advanced, 'id weather · per device · standard text');
    // other answers, other words
    const other = layoutStarterParams(starter, { places: PLACES.slice(0, 1), zoom: 'none', layer_set: 'chosen', layers: 'clouds, air_temperature', rest: 'none', text_size: 'large', scope: 'shared', console_id: 'wx' });
    const then = Object.fromEntries(starter.groups.map((g) => [g.id, g.summary(other, { catalogue })]));
    assert.deepEqual([then.places, then.map, then.layers, then.marks, then.rest, then.advanced], ['1 place', 'orbit', '2 chosen', 'no alert areas · 0 event sources · 0 trackers', 'nothing returns', 'id wx · shared · large text']);
    // the sources of events are ticked from the ones found (the answer stays a typed list)
    assert.equal(starter.params.find((p) => p.key === 'lightning').type, 'sources');
    for (const g of starter.groups) assert.ok(!/\u2014/.test(String(g.summary(values, { catalogue }))));
});

test('the transport: two rows of the rail\'s blocks: PLAY, NOW, LOOP and the rate, over the span', () => {
    // (sheet 18, T1: two ovals over small blocks looked odd, and a span was 31 px wide, 2026-12-28)
    const view = build({ console_id: 'wx', places: PLACES, layers: 'clouds, air_temperature' }).view;
    const cards = flat(view.cards);
    const transport = cards.find((c) => c.id === 'wx_transport');
    const rows = transport.layout['grid-template-areas'].split('\n').map((r) => r.replace(/"/g, '').split(' '));
    const spans = [...new Set(rows[1])];
    assert.equal(rows.length, 2);
    assert.deepEqual([...new Set(rows[0])], ['play', 'now', 'loop', 'rate']);
    assert.ok(spans.length >= 2 && spans.every((n) => /^span_/.test(n) && rows[1].filter((x) => x === n).length === 12 / spans.length));
    // PLAY: one block with an icon, a pause while it plays; one for each span, to the end of which it runs
    const states = cards.find((c) => c.id === 'wx_play_states').layout.areas;
    for (const n of spans.map((x) => x.replace('span_', ''))) {
        const go = cards.find((c) => c.id === `wx_play_${n}`), pause = cards.find((c) => c.id === `wx_pause_${n}`);
        assert.deepEqual(pause.tap_action, go.tap_action);
        assert.deepEqual([go.icon, pause.icon, go.show_icon, pause.show_icon], ['mdi:play', 'mdi:pause', true, true]);
        assert.deepEqual([states[`go_${n}`], states[`stop_${n}`]].map((a) => a.visible.when.map((w) => [w.key, w.state])), [false, true].map((playing) => [['time.span', n], ['time.offset_h.playing', playing]]));
        // the span: the chosen one outlined, as the level on the rail
        const span = cards.find((c) => c.id === `wx_span_${n}`);
        assert.deepEqual([span.preset, span.tap_action, span.style.border.color.map_range[n]], ['outline', { action: 'set-state', key: 'time.span', value: n }, 'theme:colors.card.buttonOn']);
    }
    // the rate: a tap steps it (1, 4, 12 hours a second and round again)
    assert.deepEqual(cards.filter((c) => /^wx_rate_\d+$/.test(c.id)).map((c) => [c.text.label.content, c.tap_action.value]), [['1 H/S', 4], ['4 H/S', 12], ['12 H/S', 1]]);
    for (const on of ['off', 'on']) assert.deepEqual([cards.find((c) => c.id === `wx_loop_${on}`).icon, cards.find((c) => c.id === `wx_loop_${on}`).tap_action], ['mdi:repeat', { action: 'set-state', key: 'time.offset_h.loop', toggle: true, default: false }]);
    // the rail's long block with no feed and no events: one dark block that only fills, with no tap
    const rest = cards.find((c) => c.id === 'wx_rail_fill');
    assert.deepEqual([rest.type, rest.tap_action, rest.text], ['custom:lcards-button', undefined, undefined]);
    assert.deepEqual(issues({ views: [view] }), []);
});

test('the console id: the one the installation says is free, or the layout\'s own', () => {
    assert.equal(layoutStarterParams(starter, {}, { consoleId: 'weather_2' }).console_id, 'weather_2');
    assert.equal(layoutStarterParams(starter, {}, { consoleId: '' }).console_id, 'weather');
    assert.equal(layoutStarterParams(starter, { console_id: 'mine' }, { consoleId: 'weather_2' }).console_id, 'mine');
});

test('one place: a reticle with nothing to choose; no place has weather: no readouts, no glance reading', () => {
    const one = build({ places: [{ entity: 'zone.home', name: 'Home', weather: 'weather.home' }] });
    const point = flat(one.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').points[0];
    assert.equal(point.tap_action, undefined);
    assert.equal(point.opacity, undefined);
    // (the one place is the selected one)
    assert.equal(point.selected, true);
    assert.equal(flat(one.view.cards.find((c) => c.id === 'weather_deck').cards).filter((c) => c.entity_key && c.preset === 'toggle-tab' && !/_(day|now|pick|sky)_/.test(c.id)).length, 8);
    // (one place: its tile in the strip has nothing to select, and says so: with no action a button toggles its entity)
    assert.deepEqual(flat(one.view.cards).find((c) => c.id === 'weather_strip_home').tap_action, { action: 'none' });
    const dry = build({ places: [{ latitude: 10, longitude: 20, name: 'Buoy' }] });
    assert.deepEqual(flat(dry.view.cards).filter((c) => c.entity_key).map((c) => c.id), ['weather_place_status']);
    assert.equal(flat(dry.view.cards).some((c) => c.type === 'custom:lcards-chart'), false);
    assert.equal(dry.declaration.keys['place.weather'].default, NO_WEATHER);
    assert.equal(flat(dry.view.cards).find((c) => /_place_status$/.test(c.id)).text.none.show.when.default, true);
    // (no chart: the timeline keeps the whole width)
    assert.deepEqual(flat(dry.view.cards).find((c) => c.id.endsWith('_timeline')).view_layout, { margin: '34px 0px 0 0px' });
    assert.deepEqual(issues({ views: [dry.view] }), []);
});

for (const text_size of ['standard', 'large']) {
    test(`${text_size} text: the view and the card are clean in the config checker`, () => {
        const out = build({ text_size, places: PLACES, longitude: -79.4, latitude: 43.7 });
        assert.deepEqual(issues({ views: [out.view] }), []);
        assert.deepEqual(issues(out.card), []);
        assert.equal(out.view.type, 'custom:lcards-layout-view');
        // every area the cards name is in the grid
        const areas = new Set(out.view.layout['grid-template-areas'].match(/[a-z]+/g));
        for (const area of out.view.cards.flatMap(({ view_layout: v }) => v['grid-area'] ?? [v['grid-row'], v['grid-column']])) assert.ok(areas.has(area), area);
    });
}

test('controls and the globe meet on the same keys, with the declared defaults in every binding', () => {
    const out = build({ console_id: 'wx', places: PLACES, longitude: -79.4, latitude: 43.7 });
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
    // the date glides to each new offset in the time one play step takes: an even sweep
    assert.deepEqual(globe.clock.offset, { map_range: { key: 'time.offset_h', default: 0, smooth: 250 } });
    assert.equal(flat(out.view.cards).find((c) => c.tap_action?.play).tap_action.interval, 250);
    // the field under the overlays, clouds on top
    assert.deepEqual(earth.layers.map((l) => l.id), ['air_temperature', 'precipitation', 'radar_north_america', 'clouds']);
    const written = new Set();
    for (const c of cards) {
        if (c.tap_action?.action === 'set-state' && c.tap_action.key) written.add(c.tap_action.key);
        if (c.control?.key) written.add(c.control.key);
    }
    for (const l of earth.layers) {
        const d = out.declaration.keys;
        // each layer's opacity follows its key, from the declared default
        assert.deepEqual(l.opacity, { map_range: { key: `layer.${l.id}.opacity`, default: d[`layer.${l.id}.opacity`].default } });
        assert.ok(written.has(`layer.${l.id}.opacity`), `a slider writes layer.${l.id}.opacity`);
        // (fields and overlays alike: a switch each)
        // (and, on a wide console, while the rail's switch over every layer is on)
        assert.deepEqual(l.visible, { when: [{ key: `layer.${l.id}.on`, state: true, default: d[`layer.${l.id}.on`].default }, { key: 'layers.on', state: true, default: true }] });
        assert.ok(written.has(`layer.${l.id}.on`), `a button writes layer.${l.id}.on`);
    }
    assert.ok(!written.has('field') && written.has('time.offset_h'));
    // every key a control writes or a display follows is declared (the play flag is the service's own)
    const followed = JSON.stringify(out.view).match(/"key":"([^"]+)"/g).map((m) => m.slice(7, -1));
    // (and how many lines a group's chart draws, and what is late: the chart and the map write them, on this page only)
    for (const key of new Set(followed)) assert.ok(key in out.declaration.keys || key === 'time.offset_h.playing' || /^(deck\.(shown|data)|layer\.late)\.|^layer\.(count|[a-z_]+\.state)$/.test(key), `${key} is declared`);
    // the span control: three blocks write the span's name, lit while it is the one in use; a display opens on three days
    assert.deepEqual(out.declaration.keys['time.span'], { type: 'string', default: '3d', saved: false });
    assert.deepEqual(['24h', '3d', '10d'].map((n) => cards.find((c) => c.id === `wx_span_${n}`)).map((c) => [c.text.label.content, c.tap_action]), [
        ['24 H', { action: 'set-state', key: 'time.span', value: '24h' }], ['3 D', { action: 'set-state', key: 'time.span', value: '3d' }], ['10 D', { action: 'set-state', key: 'time.span', value: '10d' }]
    ]);
    // the timeline's ends follow the span (they glide); its marks are every three hours on the day's span, a day on the others
    const timeline = cards.find((c) => c.id === 'wx_timeline');
    assert.deepEqual(timeline.control, {
        key: 'time.offset_h',
        min: { map_range: { key: 'time.span', '24h': -6, '3d': -24, '10d': -48, default: -24 } },
        max: { map_range: { key: 'time.span', '24h': 18, '3d': 48, '10d': 192, default: 48 } },
        step: 1, default: 0, detent: 0, reset_after: 300
    });
    assert.deepEqual(timeline.style.gauge.scale.tick_marks, {
        major: { color: 'theme:colors.card.buttonOn', interval: { map_range: { key: 'time.span', '24h': 3, '3d': 24, '10d': 24, default: 24, smooth: 0 } } },
        minor: { color: 'theme:colors.card.buttonOn', interval: { map_range: { key: 'time.span', '24h': 1, '3d': 6, '10d': 12, default: 6, smooth: 0 } } }
    });
    // the cursor says its time, over the track
    assert.deepEqual(timeline.drag_badge, { enabled: true, always: true, position: 'above', font_size: 16, border: { color: 'theme:colors.card.buttonOn' } });
    // PLAY runs to the end of the span in use: a play and a pause for each span, of which one shows
    const plays = cards.filter((c) => c.tap_action?.play === 'toggle');
    assert.deepEqual(plays.map((c) => [c.id, c.tap_action.min, c.tap_action.max, c.view_layout['grid-area']]), [['24h', -6, 18], ['3d', -24, 48], ['10d', -48, 192]].flatMap(([span, min, max]) => [[`wx_play_${span}`, min, max, `go_${span}`], [`wx_pause_${span}`, min, max, `stop_${span}`]]));
    const playStates = cards.find((c) => c.id === 'wx_play_states').layout.areas;
    assert.deepEqual(Object.entries(playStates).filter(([, a]) => a.visible.when.every((w) => w.default)).map(([n]) => n), ['go_3d']);
    // how PLAY runs, beside it: LOOP is a switch on the key the player reads, and the rate steps on a tap (1, 4, 12 hours a second)
    for (const on of ['off', 'on']) assert.deepEqual([cards.find((c) => c.id === `wx_loop_${on}`).icon, cards.find((c) => c.id === `wx_loop_${on}`).tap_action], ['mdi:repeat', { action: 'set-state', key: 'time.offset_h.loop', toggle: true, default: false }]);
    assert.deepEqual([1, 4, 12].map((r) => cards.find((c) => c.id === `wx_rate_${r}`)).map((c) => [c.text.label.content, c.tap_action.value]), [['1 H/S', 4], ['4 H/S', 12], ['12 H/S', 1]]);
    assert.equal(cards.find((c) => c.id === 'wx_rates').layout.areas.s_4.visible.when.default, true);
    // its lanes, thin and named: what was recorded and the forecast, each as far as the layers reach (a band stops at the track's ends)
    assert.deepEqual(timeline.style.gauge.lanes, { height: 16, gap: 2 });
    assert.deepEqual(timeline.style.ranges.map((r) => [r.min, r.max, r.lane, r.label.text, r.hatch]), [[-72, 0, 1, 'OBSERVED', undefined], [0, 240, 1, 'FORECAST', true]]);
    // the drawers: an area of the layout each, on a key the rail's buttons toggle; all closed on a fresh display, never saved
    const open = (name) => ({ visible: { when: { key: `drawer.${name}`, state: true, default: false } } });
    // (the layers' lanes under the timeline open with the layers drawer)
    assert.deepEqual(out.view.layout.areas, { layers: open('layers'), marks: open('marks'), deck: open('place') });
    assert.deepEqual([out.view.console, out.card.console], ['wx', 'wx']);
    // left alone for five minutes the drawers close (the timeline has the same wait for now)
    assert.deepEqual([out.view.reset_after, out.card.reset_after, timeline.control.reset_after], [300, 300, 300]);
    for (const name of ['layers', 'marks', 'place']) {
        assert.deepEqual(out.declaration.keys[`drawer.${name}`], { type: 'boolean', default: false, saved: false });
        // LAYERS, MARKS and PLACE are one at a time: the shut block opens its drawer and closes the others, the open one closes its own
        const opens = { action: 'set-state', values: { [`drawer.${name}`]: true, ...Object.fromEntries(['layers', 'marks', 'place'].filter((d) => d !== name).map((d) => [`drawer.${d}`, false])), ...(name === 'place' ? { 'drawer.times': false } : {}) } };
        assert.deepEqual(cards.find((c) => c.id === `wx_drawer_${name}`).tap_action, opens);
        assert.deepEqual(cards.find((c) => c.id === `wx_drawer_${name}_close`).tap_action, { action: 'set-state', key: `drawer.${name}`, value: false });
        const states = cards.find((c) => c.id === `wx_drawer_${name}_states`);
        assert.deepEqual(states.layout.areas, { s_shut: { visible: { when: { key: `drawer.${name}`, state: false, default: true } } }, s_open: { visible: { when: { key: `drawer.${name}`, state: true, default: false } } } });
    }
    // (PLACE has its count in a cell of its own, which opens the drawer too)
    assert.deepEqual(cards.find((c) => c.id === 'wx_drawer_place_count').tap_action, cards.find((c) => c.id === 'wx_drawer_place').tap_action);
    assert.equal(cards.find((c) => c.id === 'wx_drawer_place_count').text.label.content, String(PLACES.length));
    // LAYERS and MARKS have their own switch in that cell: the switch over everything the drawer lists, lit with the
    // count while it is on (LAYERS counts the layers that show: the globe writes it beside each layer's state)
    for (const [name, key, count] of [['layers', 'layers.on', '{console:layer.count}'], ['marks', 'marks.on', '2']]) {
        const all = cards.find((c) => c.id === `wx_${name}_all`);
        assert.deepEqual([all.view_layout['grid-area'], String(says(all.text.label.content, { 'view.level': 1 })), all.tap_action], [`c_${name}`, count, { action: 'set-state', key, toggle: true, default: true }]);
        assert.deepEqual(all.style.card.color.background, { map_range: { key, active: 'theme:colors.card.buttonOn', inactive: DEEP, default: 'theme:colors.card.buttonOn' } });
        assert.deepEqual(out.declaration.keys[key], { type: 'boolean', default: true });
        assert.equal(cards.find((c) => c.id === `wx_drawer_${name}_count`), undefined);
    }
    assert.equal(out.declaration.keys['drawer.alert'], undefined, 'no alert feed: no alert drawer');
    // every track is sized by the room there is, not for one screen
    assert.doesNotMatch(`${out.view.layout['grid-template-columns']} `, /(^| )\d+px /);
    assert.match(out.view.layout['grid-template-columns'], /^clamp\(.+\) clamp\(.+\) clamp\(.+\) minmax\(0, 1fr\)$/);
    // the layers drawer: a row for each layer, a block with its name and its source's short name in a cell at its
    // end. A layer's row is one of two, of which its switch shows one: off, the block alone; on, a taller lit block
    // with what its source tag says under the name, and under it the layer's level, as wide as the row.
    // Fields and overlays are groups
    const column = out.view.cards.find((c) => c.id === 'wx_layers');
    const shows = {
        air_temperature: { visible: { when: { key: 'layer.air_temperature.on', state: true, default: false } } },
        clouds: { visible: { when: { key: 'layer.clouds.on', state: true, default: true } } },
        precipitation: { visible: { when: { key: 'layer.precipitation.on', state: true, default: false } } },
        radar_north_america: { visible: { when: { key: 'layer.radar_north_america.on', state: true, default: false } } }
    };
    const hides = (layer) => ({ visible: { when: { ...shows[layer].visible.when, state: false, default: !shows[layer].visible.when.default } } });
    assert.deepEqual(column.layout.areas, Object.fromEntries(Object.entries(shows).flatMap(([layer, v]) => [[`b_${layer}`, hides(layer)], [`c_${layer}`, hides(layer)], [`B_${layer}`, v], [`C_${layer}`, v], [`o_${layer}`, v]])));
    assert.equal(column.console, 'wx');
    assert.deepEqual(column.layout['grid-template-areas'].split('\n').slice(0, 8), [
        '"h_fields h_fields h_fields"', '"b_air_temperature b_air_temperature c_air_temperature"', '"B_air_temperature B_air_temperature C_air_temperature"', '"o_air_temperature o_air_temperature o_air_temperature"',
        '"h_overlays h_overlays h_overlays"', '"b_clouds b_clouds c_clouds"', '"B_clouds B_clouds C_clouds"', '"o_clouds o_clouds o_clouds"'
    ]);
    // (the alert areas' switch is in the marks drawer)
    assert.equal(column.cards.find((c) => c.id === 'wx_layers_marks'), undefined);
    assert.deepEqual(['fields', 'overlays'].map((g) => column.cards.find((c) => c.id === `wx_layers_${g}`).text.label.content), ['FIELDS', 'OVERLAYS']);
    // (a layer's block and its source's cell both switch it)
    const cloudsRow = ['wx_layer_clouds', 'wx_source_clouds'].map((cardId) => column.cards.find((c) => c.id === cardId));
    assert.deepEqual(cloudsRow.map((c) => [says(c.text.label.content), c.tap_action]), [
        ['CLOUDS', { action: 'set-state', key: 'layer.clouds.on', toggle: true, default: true }], ['EUMETSAT', { action: 'set-state', key: 'layer.clouds.on', toggle: true, default: true }]
    ]);
    assert.deepEqual(['air_temperature', 'precipitation', 'radar_north_america'].map((l) => column.cards.find((c) => c.id === `wx_source_${l}`).text.label.content).map((t) => says(t)), ['ECCC', 'NASA', 'ECCC']);
    // (the source chosen in LCARdS Config now, which the map card says, and not the one this console was made with)
    assert.deepEqual(['cloudy_marble', 'my_own'].map((source) => says(cloudsRow[1].text.label.content, { 'layer.clouds.source': source })), ['MARBLE', 'MY OWN']);
    // (two radar layers are told apart, and a name's area or detail is left out)
    assert.deepEqual(['Radar, North America', 'Radar, snow, North America', 'Lightning, Canada', 'Clouds'].map(layerShort), ['Radar', 'Radar, snow', 'Lightning', 'Clouds']);
    // (at the local level the street map shows no layers: the cell says so)
    assert.deepEqual(cloudsRow[1].text.local, { content: 'NOT AT LOCAL', position: 'center', font_size: 16, fit: true, color: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', show: { when: { key: 'view.level', above: 1.5, default: false } } });
    // (a field is switched on and off on its own row: there is no row to clear the fields)
    assert.equal(column.cards.find((c) => c.id === 'wx_field_none'), undefined);
    assert.deepEqual(column.cards.find((c) => c.id === 'wx_layer_air_temperature').tap_action, { action: 'set-state', key: 'layer.air_temperature.on', toggle: true, default: false });
    // (the lit block says what its source says, under the name; the level is in the structure's light grey, not the block's own colour)
    const lit = column.cards.find((c) => c.id === 'wx_layer_on_clouds');
    assert.deepEqual([lit.view_layout['grid-area'], lit.text.label.position, lit.style.card.color.background, lit.tap_action], ['B_clouds', 'top-left', 'transparent', cloudsRow[0].tap_action]);
    // (its ground is a card under it: lit, and half lit while the layer has no picture for the timeline's time)
    const ground = column.cards.find((c) => c.id === 'wx_layer_lit_clouds');
    const half = ground.style.card.color.background.map_range;
    assert.deepEqual([ground.view_layout['grid-area'], half.key, half.default, half.held === half.nodata && half.held !== half.default], ['B_clouds', 'layer.clouds.state', 'theme:colors.card.buttonOn', true]);
    assert.ok(column.cards.indexOf(ground) < column.cards.indexOf(lit));
    assert.deepEqual(lit.text.status, { color: { map_range: { key: 'layer.clouds.state', held: 'var(--primary-text-color)', nodata: 'var(--primary-text-color)', default: 'var(--lcars-ui-tertiary-text, black)' } }, content: '{console:layer.clouds.status}', show: true, position: 'bottom-left', font_size: 16, padding: { bottom: 20 }, fit: { min_font_size: 11 } });
    // (a strip at the lit row's foot: solid to now, hatched after it where the layer has a forecast)
    const slashes = (id) => (column.cards.find((c) => c.id === `wx_layer_on_${id}`).svg.content.match(/<path /g) ?? []).length;
    assert.deepEqual([slashes('clouds'), slashes('air_temperature')], [0, 11]);
    assert.deepEqual(column.cards.find((c) => c.id === 'wx_opacity_clouds').style.track.segments.gradient, { start: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', end: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))' });
    assert.equal(column.cards.find((c) => c.id === 'wx_status_clouds'), undefined);
    // what each layer has: a pane over the lower map, behind a button, on the timeline's columns and hours: a
    // timeline that is only read, in a row that is open while its layer is on; solid as far back as its pictures, hatched as far ahead
    const lanes = out.view.cards.find((c) => c.id === 'wx_times');
    assert.deepEqual([lanes.view_layout['grid-row'], lanes.view_layout['grid-column'], lanes.view_layout['align-self']], ['globe', 'time', 'end']);
    assert.match(out.view.layout['grid-template-areas'], /"rail time( time)+"$/, 'the timeline is the last row and does not move');
    // (while a layer is on, the deck is closed (and the alerts, on a console with a feed: this one has none), and the level is one that shows layers: the street map shows none)
    const room = [{ key: 'layer.count', above: 0, default: true }, { key: 'drawer.place', state: false, default: true }, { key: 'view.level', below: 1.5, default: true }];
    const opened = { key: 'drawer.times', state: true, default: false };
    assert.deepEqual(lanes.layout.areas.times_head, { visible: { when: [...room, opened] } });
    assert.deepEqual(lanes.layout.areas.n_clouds, { visible: { when: [shows.clouds.visible.when, ...room, opened] } });
    assert.deepEqual(lanes.layout.areas.n_air_temperature, { visible: { when: [shows.air_temperature.visible.when, ...room, opened] } });
    assert.deepEqual(out.view.cards.find((c) => c.id === 'wx_times_button').layout.areas.times_open, { visible: { when: [...room, { ...opened, state: false, default: true }] } });
    // (opening the place's deck shuts it for good, closing the layers drawer does not)
    assert.equal(flat(out.view.cards).find((c) => c.id === 'wx_drawer_place').tap_action.values['drawer.times'], false);
    assert.equal(flat(out.view.cards).find((c) => c.id === 'wx_drawer_layers').tap_action.values['drawer.times'], undefined);
    const airLane = lanes.cards.find((c) => c.id === 'wx_lane_air_temperature');
    assert.deepEqual([airLane.control.key, airLane.control.locked, airLane.control.min, airLane.view_layout.margin], ['time.offset_h', true, timeline.control.min, '0 16px 0 52px']);
    assert.deepEqual(airLane.style.ranges.map((r) => [r.min, r.max, r.hatch, r.label?.text]), [[-72, 0, undefined, 'AIR TEMPERATURE'], [0, 240, true, undefined]]);
    assert.deepEqual(lanes.cards.find((c) => c.id === 'wx_lane_radar_north_america').style.ranges.map((r) => [r.min, r.max]), [[-3, 0]]);
    // the globe's credits: one line of the sources' own words, a panel in the size of a control, each layer's state on the console
    assert.deepEqual(out.view.cards.find((c) => c.id === 'wx_globe').source_tags, { mode: 'sources', font_size: 16, credits: { font_size: 20 }, state_key: 'layer' });
    // large text: taller rows, larger marks and readings
    const large = flat(build({ console_id: 'wx', places: PLACES, text_size: 'large' }).view.cards);
    assert.equal(large.find((c) => c.id === 'wx_layers').layout['grid-template-rows'].split(' ')[1], '56px');
    assert.deepEqual(large.find((c) => c.type === 'custom:lcards-astrometrics-card').points[0].marker, { shape: 'corners', size: 48, border: true });
    assert.equal(large.find((c) => c.type === 'custom:lcards-astrometrics-card').points.find((p) => p.card).card.card.cards[1].text.value.font_size, 60);
    // with no place there is no deck and no glance, and the console still builds
    const bare = build({ places: [], layers: '' });
    assert.equal(flat(bare.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').points, undefined);
    assert.deepEqual(flat(bare.view.cards).filter((c) => c.entity_key), []);
    assert.deepEqual(issues({ views: [bare.view] }), []);
    assert.equal(flat(bare.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').objects[0].layers.length, 0);
});

test('alert areas and lightning: a toggle each, the feed on the globe and on the regional map as one selection, a panel on the tapped alert', () => {
    const out = build({ console_id: 'wx', places: PLACES, alerts: 'alerts_canada', lightning: 'Blitzortung, usgs_earthquakes_feed, blitzortung' });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // both toggles start on, and are declared (what is tapped is not: it belongs to the display)
    assert.deepEqual([out.declaration.keys['alerts.on'], out.declaration.keys['alerts.alerts_canada.on']], [undefined, { type: 'boolean', default: true }]);
    // (a wide console: a switch for each source of events)
    assert.deepEqual([out.declaration.keys['lightning.on'], out.declaration.keys['events.blitzortung.on'], out.declaration.keys['events.usgs_earthquakes_feed.on']], [undefined, { type: 'boolean', default: true }, { type: 'boolean', default: true }]);
    // (but the selected alert's point, which the camera goes to: declared and never saved, so a tap on a place can let go of it)
    assert.deepEqual(Object.keys(out.declaration.keys).filter((k) => k.startsWith('alert.')), ['alert.order', 'alert.feed', 'alert.point']);
    assert.deepEqual(out.declaration.keys['alert.point'], { type: 'string', default: null, saved: false });
    // the map goes to what was tapped last: a tap on a place (its reticle, its pointer, its tile) lets go of the alert's point
    const letGo = { action: 'set-state', values: { place: 'the_cottage', 'place.weather': 'weather.cottage', 'place.name': 'THE COTTAGE', 'place.point': 'wx_place_the_cottage', 'alert.point': null } };
    assert.deepEqual(globe.points.find((p) => p.id === 'wx_region_the_cottage').tap_action, letGo);
    assert.deepEqual(cards.find((c) => c.id === 'wx_strip_the_cottage').tap_action, letGo);
    // every place is counted for: the areas over it, whichever place is selected
    const counted = globe.objects.filter((o) => o.type === 'areas' && o.select_key).map((o) => o.places);
    assert.deepEqual(counted, [1, 2].map(() => Object.fromEntries(consolePlaces(PLACES).map((pl) => [pl.id, `wx_place_${pl.id}`]))));
    // the street map has the areas too, as a tint (at its scale the frame lies inside an area) that takes no tap:
    // a tap anywhere would select it and take the map to its middle
    const onStreets = globe.objects.find((o) => o.id === 'wx_alerts_streets');
    assert.deepEqual([onStreets.type, onStreets.object, onStreets.feed, onStreets.select_key, onStreets.places], ['areas', 'wx_streets', 'alerts_canada', undefined, undefined]);
    assert.deepEqual(onStreets.opacity, { map_range: { key: 'view.level', input: [1, 2], output: [0, 1], default: 0 } });
    // and its tile has a bar along its left edge in the most severe one's colour, in the tile's own cell (clear without an alert)
    const tile = cards.find((c) => c.id === 'wx_strip_the_cottage'), bar = cards.find((c) => c.id === 'wx_strip_alert_the_cottage');
    assert.deepEqual([bar.view_layout['grid-column'], bar.view_layout['grid-row']], [tile.view_layout['grid-column'], tile.view_layout['grid-row']]);
    assert.deepEqual([bar.view_layout.margin, bar.view_layout['z-index']], ['0 calc(100% - 6px) 0 0', '1']);
    assert.deepEqual(bar.style.card.color.background, severity('alert.places.the_cottage.severity', 'transparent'));
    assert.deepEqual(bar.tap_action, tile.tap_action);
    // The marks drawer, a column beside the layers': a switch for each thing that stands on the map, under a heading
    // a kind. The alert areas with how many are in force and the feed's short name; each source of events with the
    // colour of its dots, its name, how many there are and whose they are; the places and their cards
    const marks = cards.find((c) => c.id === 'wx_marks');
    assert.equal(marks.view_layout['grid-area'], 'marks');
    const toggles = (key) => ({ action: 'set-state', key, toggle: true, default: true });
    const markRows = marks.cards.filter((c) => /^wx_mark_/.test(c.id)).map((c) => [c.id, says(c.text.label?.content, { 'alert.feeds.alerts_canada.count': 0 }), c.tap_action.key]);
    assert.deepEqual(markRows, [
        ['wx_mark_areas_alerts_canada', 'CANADA · 0', 'alerts.alerts_canada.on'], ['wx_mark_areas_alerts_canada_c', 'ECCC', 'alerts.alerts_canada.on'],
        ['wx_mark_events_blitzortung_g', undefined, 'events.blitzortung.on'], ['wx_mark_events_blitzortung', 'LIGHTNING · {console:events.blitzortung.count}', 'events.blitzortung.on'], ['wx_mark_events_blitzortung_c', 'BLITZ', 'events.blitzortung.on'],
        ['wx_mark_events_usgs_earthquakes_feed_g', undefined, 'events.usgs_earthquakes_feed.on'], ['wx_mark_events_usgs_earthquakes_feed', 'EARTHQUAKES · {console:events.usgs_earthquakes_feed.count}', 'events.usgs_earthquakes_feed.on'], ['wx_mark_events_usgs_earthquakes_feed_c', 'USGS', 'events.usgs_earthquakes_feed.on'],
        ['wx_mark_places', 'PLACES · 3', 'places.on'], ['wx_mark_names', 'PLACE NAMES', 'names.on'], ['wx_mark_cards', 'PLACE CARDS', 'cards.on']
    ]);
    // (a row is a plain block, lit or not: no outline round it, the maintainer, 2026-12-30)
    for (const c of marks.cards.filter((b) => /^wx_mark_/.test(b.id))) assert.equal(c.style.border, undefined);
    assert.deepEqual(marks.cards.find((c) => c.id === 'wx_mark_areas_alerts_canada').tap_action, toggles('alerts.alerts_canada.on'));
    assert.deepEqual(marks.cards.filter((c) => /^wx_marks_/.test(c.id)).map((c) => c.text.label.content), ['ALERT AREAS', 'EVENTS', 'ON THE MAP']);
    // (a source's mark is in the colour its dots have on the map: theme colours, the first the map's orange)
    // (and it is the glyph the map draws for the source: a bolt for lightning, rings for an earthquake)
    const mark = (source) => marks.cards.find((c) => c.id === `wx_mark_events_${source}_g`);
    assert.deepEqual([mark('blitzortung').icon, mark('usgs_earthquakes_feed').icon, mark('blitzortung').show_icon, mark('blitzortung').icon_area], ['mdi:flash', 'mdi:record-circle-outline', true, 'none']);
    const dotColour = (source) => mark(source).icon_style.color;
    assert.deepEqual([dotColour('blitzortung'), dotColour('usgs_earthquakes_feed')], ['base(var(--lcars-orange, var(--lcards-orange-medium)))', 'var(--lcars-yellow, var(--lcards-yellow-medium))']);
    // (a source the starter does not know is named by its id)
    assert.deepEqual([eventLook('gdacs'), eventLook('my_own_feed')], [{ name: 'DISASTERS', short: 'GDACS', shape: 'triangle' }, { name: 'MY OWN FEED', short: 'MY', shape: 'dot' }]);
    // (...with a glyph when its id says what it is)
    assert.deepEqual(['demo_lightning', 'some_quakes', 'bushfire_feed'].map((i) => eventLook(i).shape), ['bolt', 'rings', 'flame']);
    // (the rail has no switch of its own for them any more, and the layers drawer no row for the alert areas)
    assert.deepEqual(['wx_events', 'wx_lightning', 'wx_alerts', 'wx_areas', 'wx_trackers'].map((i) => cards.find((c) => c.id === i)), Array(5).fill(undefined));
    // the alert drawer: a column of the layout at the map's right, on its own key and button; the band over the map
    assert.match(out.view.layout['grid-template-areas'], /"rail layers marks band alert"\n"rail layers marks globe alert"/);
    assert.deepEqual(out.view.layout.areas.alert, { visible: { when: { key: 'drawer.alert', state: true, default: false } } });
    assert.deepEqual(out.declaration.keys['drawer.alert'], { type: 'boolean', default: false, saved: false });
    assert.equal(cards.find((c) => c.id === 'wx_drawer_alert').text.label.content, 'ALERTS');
    // (its block opens the drawer; while it is open another block stands in its place, which closes it and
    // puts the alert being read away, so no band or mark stays behind)
    assert.deepEqual(cards.find((c) => c.id === 'wx_drawer_alert').tap_action, { action: 'set-state', values: { 'drawer.alert': true, 'alert.feed': null } });
    assert.deepEqual(cards.find((c) => c.id === 'wx_drawer_alert_close').tap_action, { action: 'set-state', values: { 'drawer.alert': false, 'alert.index': null, 'alert.feed': null } });
    assert.deepEqual(cards.find((c) => c.id === 'wx_drawer_alert_states').layout.areas, {
        s_shut: { visible: { when: { key: 'drawer.alert', state: false, default: true } } }, s_open: { visible: { when: { key: 'drawer.alert', state: true, default: false } } }
    });
    // (with the number of alerts in force in its own cell, as the areas object counts them, in the alert colour while there is one)
    const count = cards.find((c) => c.id === 'wx_drawer_alert_count');
    // (a 0 is a count; - is not known: a feed that never answered, or before now)
    assert.deepEqual([{}, { 'alert.count': 0 }, { 'alert.count': 12 }].map((keys) => says(count.text.label.content, keys)), ['-', '0', '12']);
    assert.deepEqual(count.style.card.color.background, { map_range: { key: 'alert.count', non_zero: 'base(colors.status.error)', default: 'theme:colors.card.topColor' } });
    // the feed is drawn on the globe and on the regional map, where a tap on either writes the same keys, and on
    // the street map, where it takes no tap
    const areas = globe.objects.filter((o) => o.type === 'areas');
    assert.deepEqual(areas.map((o) => [o.id, o.object, o.feed, o.select_key]), [['wx_alerts_earth', 'wx_earth', 'alerts_canada', 'alert'], ['wx_alerts_region', 'wx_region', 'alerts_canada', 'alert'], ['wx_alerts_streets', 'wx_streets', 'alerts_canada', undefined]]);
    // (each shows while its own switch and the rail's master switch are on)
    for (const o of areas) assert.deepEqual(o.visible, { when: [{ key: 'alerts.alerts_canada.on', state: true, default: true }, { key: 'marks.on', state: true, default: true }] });
    // the globe's areas also report on the selected place, and a band over the map says the most severe alert over
    // it, in its severity's colour, while there is one; a tap opens the alert drawer
    // (both watch the place: their lists start with the alerts over it, in one order)
    assert.deepEqual(areas.filter((o) => o.select_key).map((o) => o.place), [{ point_key: 'place.point', point: 'wx_place_home' }, { point_key: 'place.point', point: 'wx_place_home' }]);
    // (and closed while the place deck is open: the deck is about the place already)
    assert.deepEqual(out.view.layout.areas.band, { visible: { when: [{ key: 'alert.place.title', not_state: '', default: false }, { key: 'drawer.place', state: false, default: true }] } });
    const band = out.view.cards.find((c) => c.id === 'wx_band');
    assert.deepEqual([band.view_layout['grid-area'], band.text.label.content, band.text.label.font_size], ['band', '{console:alert.place.title}', 28]);
    // (and quiet while it only says that alerts are not recorded)
    assert.deepEqual(band.style.card.color.background, severity('alert.place.severity', 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))'));
    // (until when, while that is known)
    assert.deepEqual([{ 'alert.place.count': 2 }, { 'alert.place.count': 2, 'alert.place.until': 'WED 18:00' }, {}].map((keys) => inScript(band.text.more.content, keys)), ['2 OVER {console:place.name} ▸', '2 OVER {console:place.name} · UNTIL WED 18:00 ▸', '{console:place.name} ▸']);
    // (a tap opens the alerts on the place's own alert: the list's first row)
    assert.deepEqual(band.tap_action, { action: 'set-state', values: { 'drawer.alert': true, 'alert.feed': null, 'alert.index': 'place' } });
    // each shows with what it stands on: the same opacity on the level as the globe and the map have
    const [earth] = globe.objects, region = globe.objects.find((o) => o.id === 'wx_region');
    assert.deepEqual(areas[0].opacity, earth.opacity);
    assert.deepEqual(areas[1].opacity, region.opacity);
    // events: a set of dots a source on each map, from the sources named (once each, lowercase), each in its colour
    const dots = globe.objects.filter((o) => o.type === 'geo_locations');
    assert.deepEqual(dots.map((o) => [o.id, o.object, o.source]), ['earth', 'region', 'streets'].flatMap((host) => ['blitzortung', 'usgs_earthquakes_feed'].map((source) => [`wx_events_${source}_${host}`, `wx_${host}`, source])));
    assert.deepEqual(dots.slice(0, 2).map((o) => [o.color, o.shape]), [[dotColour('blitzortung'), 'bolt'], [dotColour('usgs_earthquakes_feed'), 'rings']]);
    // (the globe's dots count the events of each source, for its row in the marks drawer)
    assert.deepEqual(dots.map((o) => o.count_key), ['events.blitzortung.count', 'events.usgs_earthquakes_feed.count', undefined, undefined, undefined, undefined]);
    for (const o of dots) assert.deepEqual(o.visible, { when: [{ key: `events.${o.source}.on`, state: true, default: true }, { key: 'marks.on', state: true, default: true }] });
    // each stands after what it is drawn on
    const order = globe.objects.map((o) => o.id);
    assert.ok(order.indexOf('wx_alerts_earth') > order.indexOf('wx_earth') && order.indexOf('wx_alerts_region') > order.indexOf('wx_region'));
    // the alert drawer opens on a list: a row for each alert the areas objects list (those over the place first, then
    // the most severe), each a deep tile with its severity's colour at its left edge; a tap on a row reads that alert
    const drawer = out.view.cards.find((c) => c.id === 'wx_alert');
    assert.equal(drawer.view_layout['grid-area'], 'alert');
    assert.deepEqual(drawer.layout.areas, { list: { visible: { when: { key: 'alert.id', state: '', default: true } } }, detail: { visible: { when: { key: 'alert.id', not_state: '', default: false } } } });
    const [list, detail] = drawer.cards;
    assert.equal(list.layout.scroll, true);
    const rows = list.cards.filter((c) => /^wx_alert_row_\d+$/.test(c.id));
    assert.equal(rows.length, 24);
    assert.deepEqual([rows[2].text.label.content, rows[2].text.where.content, rows[2].tap_action], ['{console:alert.list.3.title}', '{console:alert.list.3.where}', { action: 'set-state', key: 'alert.index', value: 3 }]);
    assert.deepEqual(rows[2].style.border.color, severity('alert.list.3.severity'));
    // (its area's line is lit while it covers the selected place; a row is there while the list has that many)
    assert.deepEqual(rows[2].text.where.color, { map_range: { key: 'alert.list.3.over', active: 'theme:colors.card.buttonOn', inactive: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))', default: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))' } });
    assert.deepEqual(list.layout.areas.r_3, { visible: { when: { key: 'alert.list.3.title', not_state: '', default: false } } });
    // one alert: its title on its severity's colour, its area and end, its own words, and LIST, BACK and NEXT
    assert.deepEqual(detail.cards.map((c) => c.id), ['wx_alert_title', 'wx_alert_where', 'wx_alert_text', 'wx_alert_steps']);
    assert.deepEqual([detail.cards[0].text.label.content, detail.cards[1].text.area.content, detail.cards[1].text.until.content], ['{console:alert.title}', '{console:alert.area}', 'UNTIL {console:alert.until} · {console:alert.source}']);
    const words = detail.cards[2];
    const steps = detail.cards[3];
    assert.deepEqual(steps.cards.map((c) => [c.id, c.tap_action ?? null]), [
        // (LIST removes the index: the alert is put away and the list shows again)
        ['wx_alert_to_list', { action: 'set-state', key: 'alert.index', value: null }],
        ['wx_alert_back', { action: 'set-state', key: 'alert.index', step: -1, min: 0, default: 0 }],
        ['wx_alert_which', null],
        ['wx_alert_next', { action: 'set-state', key: 'alert.index', step: 1, min: 0, default: 0 }]
    ]);
    assert.equal(steps.cards[2].text.value.content, '{console:alert.index} / {console:alert.list.total}');

    // (every id is its own, with the alerts too)
    assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
    assert.deepEqual([words.id, words.type, words.console, words.data_mode], ['wx_alert_text', 'custom:lcards-data-grid', 'wx', 'data']);
    assert.deepEqual(words.rows, [[{ value: '{console:alert.text}', style: { display: 'block', height: '100%', font_size: 20, line_height: 1.3, white_space: 'pre-wrap', text_align: 'left', color: 'var(--primary-text-color)', overflow_y: 'auto' } }]]);
    // the alert lane of the timeline is about the selected place (a bar for each of its alerts), and the alert being read has an outline over them
    assert.deepEqual(cards.find((c) => c.preset === 'timeline' && c.id === 'wx_timeline').style.ranges.slice(-2), [
        // (each band in the colour of its own alert's severity, as the alert has everywhere; the theme's red while nothing says)
        { min: '{console:alert.place.list.1.from_h}', max: '{console:alert.place.list.1.until_h}', lane: 2, color: severity('alert.place.list.1.severity', 'base(colors.status.error)'), opacity: 1, label: { text: '{console:alert.place.list.1.title}' } },
        { min: '{console:alert.from_h}', max: '{console:alert.until_h}', lane: 2, color: 'var(--primary-text-color)', opacity: 0, border: { color: 'var(--primary-text-color)', width: 2 } }
    ]);
    // every other key a control writes or a display follows is declared
    const followed = JSON.stringify(out.view).match(/"key":"([^"]+)"/g).map((m) => m.slice(7, -1));
    for (const key of new Set(followed)) assert.ok(key in out.declaration.keys || key === 'time.offset_h.playing' || key.startsWith('alert.') || /^(deck\.(shown|data)|layer\.late)\.|^layer\.(count|[a-z_]+\.state)$/.test(key), `${key} is declared`);
    // clean in the config checker, and with the globe alone
    assert.deepEqual(issues({ views: [build({ places: PLACES, alerts: 'alerts_canada', lightning: 'blitzortung' }).view] }), []);
    const orbit = build({ console_id: 'wx', places: PLACES, alerts: 'alerts_canada', lightning: 'blitzortung', zoom: 'none' });
    assert.deepEqual(issues({ views: [orbit.view] }), []);
    const alone = flat(orbit.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').objects;
    assert.deepEqual(alone.map((o) => [o.type, o.opacity]), [['sphere', undefined], ['areas', undefined], ['geo_locations', undefined]], 'with no map there is one of each, always shown');
    // with no place there is still a drawer for the tapped alert (and no deck)
    const bare = build({ console_id: 'wx', places: [], alerts: 'alerts_canada' });
    assert.deepEqual(flat(bare.view.cards).find((c) => c.id === 'wx_alert').cards.map((c) => c.id), ['wx_alert_list', 'wx_alert_detail']);
    // (with no place the timeline's alert lane is the alert being read, and the list is the most severe first)
    assert.deepEqual(flat(bare.view.cards).find((c) => c.id === 'wx_timeline').style.ranges.find((r) => r.min === '{console:alert.from_h}').label, { text: '{console:alert.title}' });
    assert.match(flat(bare.view.cards).find((c) => c.id === 'wx_alert_list_head').text.label.content, /IN FORCE/);
    assert.deepEqual(Object.keys(bare.view.layout.areas), ['layers', 'marks', 'alert', 'band']);
    assert.doesNotMatch(bare.view.layout['grid-template-areas'], /deck/);
    assert.deepEqual(issues({ views: [bare.view] }), []);
});

test('people and devices: a switch on the rail, a dot on each level, a card on a tap, and a second group in the strip', () => {
    assert.deepEqual(consoleTrackers('person.anna, device_tracker.Car_2, sensor.x, person.anna, light'), [
        { id: 'anna', entity: 'person.anna', name: 'ANNA' }, { id: 'car_2', entity: 'device_tracker.car_2', name: 'CAR 2' }
    ]);
    const out = build({ console_id: 'wx', places: PLACES, trackers: 'person.anna, device_tracker.car' });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // their switch (they start on), and the one whose card is open (never saved)
    assert.deepEqual([out.declaration.keys['trackers.on'], out.declaration.keys.tracker], [{ type: 'boolean', default: true }, { type: 'string', default: null, saved: false }]);
    // (the switch is a row of the marks drawer, with how many there are)
    const tab = cards.find((c) => c.id === 'wx_mark_trackers');
    assert.deepEqual([tab.text.label.content, tab.tap_action, tab.view_layout['grid-area']], ['TRACKERS · 2', { action: 'set-state', key: 'trackers.on', toggle: true, default: true }, 'm_trackers']);
    // a dot with its name on each level's map (not a place's brackets), while TRACKERS is on; a tap selects it.
    // The name is the one Home Assistant gives it, in capitals; from its entity id while the entity is not there
    const dots = globe.points.filter((p) => /^wx_tracker_\d_anna$/.test(p.id));
    const onMap = "[[[ return String(entity && entity.attributes && entity.attributes.friendly_name ? entity.attributes.friendly_name : 'ANNA').toUpperCase(); ]]]";
    assert.deepEqual(dots.map((p) => [p.object, p.marker, p.label.includes(onMap.slice(3, -3)), p.latlon, p.tap_action]), ['wx_earth', 'wx_region', 'wx_streets'].map((object) => [object, { shape: 'dot', size: 17, border: true }, true, { entity: 'person.anna' }, { action: 'set-state', values: { tracker: 'anna', 'tracker.point': 'wx_tracker_0_anna' } }]));
    assert.deepEqual(dots[1].visible, { when: [{ key: 'trackers.on', state: true, default: true }, { key: 'marks.on', state: true, default: true }, { key: 'view.level', above: 0.5, below: 1.5, default: false }] });
    assert.deepEqual(dots[1].selected, { when: { key: 'tracker', state: 'anna', default: false } });
    // (not beside its card, which says it; on the globe only while it is the one selected, or with PLACE NAMES on; its pointer always says it)
    const named = (/** @type {Record<string, any>} */ keys) => dots.slice(0, 2).map((p) => inScript(p.label.replaceAll('entity', '(null)'), { 'cards.on': true, 'names.on': false, ...keys }));
    assert.deepEqual([named({}), named({ tracker: 'anna' }), named({ tracker: 'anna', 'cards.on': false }), named({ tracker: 'anna', 'names.on': true })], [['', 'ANNA'], ['', ''], ['ANNA', 'ANNA'], ['ANNA', '']]);
    assert.deepEqual(dots.map((p) => p.pointer), [undefined, { label: onMap }, { label: onMap }]);
    // its card, on a point of its own, while it is the selected one: who, where, how far and how old; a tap puts it away
    const pinned = globe.points.find((p) => p.id === 'wx_tcard_1_anna');
    assert.deepEqual(pinned.visible.when[0], { key: 'tracker', state: 'anna', default: false });
    // (and while the trackers show and the rail's CARDS switch is on: a tracker's card goes with the places' cards)
    assert.deepEqual(pinned.visible.when.slice(1, 4), [{ key: 'trackers.on', state: true, default: true }, { key: 'marks.on', state: true, default: true }, { key: 'cards.on', state: true, default: true }]);
    // (the card goes and the camera lets go of the tracker: it looks at what is marked, the selected place)
    assert.deepEqual([pinned.card.show, pinned.card.leader, pinned.card.card.entity, pinned.card.card.tap_action], ['always', { width: 5 }, 'person.anna', { action: 'set-state', values: { tracker: null, 'tracker.point': null } }]);
    // (a hold opens Home Assistant's own dialog for the person or device)
    assert.deepEqual(pinned.card.card.hold_action, { action: 'more-info' });
    // a tap on a place puts the tracker's card away and lets go of its point: the map goes to the place
    assert.deepEqual(globe.points.find((p) => p.id === 'wx_region_the_cottage').tap_action.values, { place: 'the_cottage', 'place.weather': 'weather.cottage', 'place.name': 'THE COTTAGE', 'place.point': 'wx_place_the_cottage', tracker: null, 'tracker.point': null });
    // the camera goes to it: its point is named in a key of this display's own, and a point stands where it stands,
    // with the selected place's beside it for when no card is open
    assert.deepEqual(out.declaration.keys['tracker.point'], { type: 'string', default: null, saved: false });
    assert.deepEqual(globe.points.find((p) => p.id === 'wx_focus_tracker').latlon, { point_key: 'tracker.point', point: 'wx_focus_place' });
    assert.match(pinned.card.card.text.label.content, /^\[\[\[ return '● ' \+ \(entity && entity\.attributes && entity\.attributes\.friendly_name \? entity\.attributes\.friendly_name : 'ANNA'\); \]\]\]$/);
    assert.match(pinned.card.card.text.value.content, /AWAY/);
    assert.match(pinned.card.card.text.more.content, /km FROM HOME/);
    // the reticles are as they were (a tracker is not a place)
    assert.equal(reticles(globe).filter((p) => /^wx_(place|region|street)_/.test(p.id)).length, PLACES.length * 3);
    // the strip: the places, a gap, then a tile for each tracker
    const strip = cards.find((c) => c.id === 'wx_strip');
    assert.deepEqual(strip.cards.slice(-3).map((c) => c.id), ['wx_strip_gap', 'wx_strip_tracker_states_anna', 'wx_strip_tracker_states_car']);
    assert.deepEqual(strip.cards.at(-1).view_layout.scroll_into_view, { when: { key: 'tracker', state: 'car', default: false } });
    // a tracker's tile is two, of which the selection shows one: a tap opens its card, a tap on the selected one's closes it
    const car = strip.cards.at(-1);
    assert.deepEqual(car.layout.areas, { t_rest: { visible: { when: { key: 'tracker', not_state: 'car', default: true } } }, t_open: { visible: { when: { key: 'tracker', state: 'car', default: false } } } });
    assert.deepEqual(car.cards.map((c) => [c.id, c.view_layout['grid-area'], c.entity, c.tap_action, c.hold_action]), [
        ['wx_strip_tracker_car', 't_rest', 'device_tracker.car', { action: 'set-state', values: { tracker: 'car', 'tracker.point': 'wx_tracker_0_car' } }, { action: 'more-info' }],
        ['wx_strip_tracker_close_car', 't_open', 'device_tracker.car', { action: 'set-state', values: { tracker: null, 'tracker.point': null } }, { action: 'more-info' }]
    ]);
    assert.equal(strip.layout['grid-template-columns'].split(' ').filter((t) => t === '8px').length, 1);
    assert.deepEqual(issues({ views: [out.view] }), []);
    // none asked for: no switch, no key, no dots
    const plain = build({ console_id: 'wx', places: PLACES });
    assert.equal(flat(plain.view.cards).find((c) => c.id === 'wx_trackers'), undefined);
    assert.equal(plain.declaration.keys['trackers.on'], undefined);
    // with alerts as well the camera looks at: the alert being read, else the tracker whose card is open, else the selected place
    const all = flat(build({ console_id: 'wx', places: PLACES, trackers: 'person.anna', alerts: 'alerts_canada' }).view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.deepEqual(all.points.filter((p) => /_focus_/.test(p.id)).map((p) => [p.id, p.object, p.latlon]), [
        ['wx_focus_place', 'wx_region', { point_key: 'place.point', point: 'wx_place_home' }],
        ['wx_focus_tracker', 'wx_region', { point_key: 'tracker.point', point: 'wx_focus_place' }],
        ['wx_focus_alert', 'wx_region', { point_key: 'alert.point', point: 'wx_focus_tracker' }],
        ['wx_focus_earth', 'wx_earth', { point: 'wx_focus_alert' }]
    ]);
    assert.deepEqual([all.camera.views.region.target, all.camera.views.orbit.over, all.objects.find((o) => o.id === 'wx_streets').at], ['wx_focus_alert', 'wx_focus_earth', 'wx_focus_alert']);
    // the globe alone (no zoom levels): the chain stands on the globe, and the globe view stands over its last point
    const alone = flat(build({ console_id: 'wx', places: PLACES, alerts: 'alerts_canada', zoom: 'none' }).view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.deepEqual(alone.points.filter((p) => /_focus_/.test(p.id)).map((p) => [p.id, p.object]), [['wx_focus_place', 'wx_earth'], ['wx_focus_alert', 'wx_earth']]);
    assert.equal(alone.camera.views.orbit.over, 'wx_focus_alert');
});

test('several alert feeds: every feed the integration lists, one list, a switch and a count each while it is switched on', () => {
    const areas = { alerts_canada: { name: 'Weather alerts, Canada', enabled: true, credit: { credit_short: 'ECCC' } }, alerts_germany: { name: 'Weather alerts, Germany', enabled: false, credit: { credit_short: 'DWD' } }, user_mine: { name: 'My alerts', enabled: true } };
    const starter = layoutStarterById('weather_console');
    const make = (/** @type {Record<string, any>} */ more) => starter.build(layoutStarterParams(starter, { console_id: 'wx', places: PLACES, alerts: 'enabled', ...more }), { areas });
    const out = make({});
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // an object for each feed on each host, all with one select_key: the card makes them one list
    const on = (/** @type {string} */ host) => globe.objects.filter((o) => o.type === 'areas' && o.object === `wx_${host}`).map((o) => [o.id, o.feed, o.select_key, o.visible.when[0].key]);
    assert.deepEqual(on('earth'), [['wx_alerts_earth', 'alerts_canada', 'alert', 'alerts.alerts_canada.on'], ['wx_alerts_earth_alerts_germany', 'alerts_germany', 'alert', 'alerts.alerts_germany.on'], ['wx_alerts_earth_user_mine', 'user_mine', 'alert', 'alerts.user_mine.on'], ['wx_alerts_earth_enabled', 'enabled', 'alert', 'alerts.enabled.on']]);
    // (and one for the feeds added after the console was made, whose row opens when there is one)
    assert.deepEqual(globe.objects.find((o) => o.id === 'wx_alerts_earth_enabled').exclude, ['alerts_canada', 'alerts_germany', 'user_mine']);
    assert.equal(new Set(globe.objects.map((o) => o.id)).size, globe.objects.length, 'no id twice');
    // a row for each in the marks drawer, open while its feed is switched on on the Weather page
    const marks = cards.find((c) => c.id === 'wx_marks');
    assert.deepEqual(marks.cards.filter((c) => /^wx_mark_areas_.*_c$/.test(c.id)).map((c) => c.text.label.content), ['ECCC', 'DWD', 'OWN', 'MORE']);
    assert.deepEqual(marks.layout.areas.m_areas_enabled, { visible: { when: { key: 'alert.feeds.enabled.enabled', state: true, default: false } } });
    assert.ok(!flat(make({ alerts: 'alerts_canada' }).view.cards).some((c) => /areas_enabled/.test(String(c.id))), 'a console of one named feed stays with it');
    assert.deepEqual(marks.layout.areas.m_areas_alerts_germany, { visible: { when: { key: 'alert.feeds.alerts_germany.enabled', state: true, default: false } } });
    assert.deepEqual(marks.layout.areas.m_areas_user_mine_c, { visible: { when: { key: 'alert.feeds.user_mine.enabled', state: true, default: true } } });
    // (the rail counts the rows that show: two feeds, the places and their cards)
    assert.equal(says(cards.find((c) => c.id === 'wx_marks_all').text.label.content, { 'view.level': 1 }), 4);
    // (and on the globe PLACE NAMES, which has no row on the maps: they show their names)
    assert.equal(says(cards.find((c) => c.id === 'wx_marks_all').text.label.content, { 'view.level': 0 }), 5);
    assert.deepEqual(marks.layout.areas.m_names, { visible: { when: { key: 'view.level', below: 0.5, default: true } } });
    assert.deepEqual(['alerts_canada', 'alerts_germany', 'user_mine'].map((f) => out.declaration.keys[`alerts.${f}.on`]), Array(3).fill({ type: 'boolean', default: true }));
    // a row of the list says whose alert it is, and so does the open one
    assert.equal(cards.find((c) => c.id === 'wx_alert_row_1').text.source.content, '{console:alert.list.1.source}');
    assert.match(cards.find((c) => c.id === 'wx_alert_where').text.until.content, /\{console:alert\.source\}$/);
    // the lane: a bar for every alert over the place, the most severe drawn last; the one being read is under them, and its outline alone over them
    const bars = cards.find((c) => c.id === 'wx_timeline').style.ranges.filter((r) => String(r.min).includes('alert'));
    assert.deepEqual(bars.map((r) => r.min), ['{console:alert.from_h}', ...[8, 7, 6, 5, 4, 3, 2, 1].map((n) => `{console:alert.place.list.${n}.from_h}`), '{console:alert.from_h}']);
    assert.deepEqual(bars.map((r) => !!r.border), [...Array(9).fill(false), true]);
    assert.deepEqual(issues({ views: [out.view] }), []);
    // the alerts of an entity are a feed as any other: its row says ENTITY
    const own = starter.build(layoutStarterParams(starter, { console_id: 'wx', places: PLACES, alerts: 'enabled' }), { areas: { ...areas, entity_nws: { name: 'NWS Alerts', entity: 'sensor.nws_alerts', enabled: true, credit: { credit_short: 'NWS Alerts' } } } });
    assert.equal(flat(own.view.cards).find((c) => c.id === 'wx_mark_areas_entity_nws_c').text.label.content, 'ENTITY');
    assert.deepEqual(issues(own.view), []);
});

test('alert areas and lightning are asked for: none unless a feed covers home, or this Home Assistant has lightning', () => {
    // nothing asked, nothing built
    const plain = build({ console_id: 'wx', places: PLACES });
    assert.ok(!flat(plain.view.cards).some((c) => /alert|lightning/.test(String(c.id))));
    assert.ok(!('alerts.on' in plain.declaration.keys) && !('lightning.on' in plain.declaration.keys));
    assert.deepEqual([consoleFeed('alerts_canada'), consoleFeed('user_my_alerts'), consoleFeed('none'), consoleFeed(''), consoleFeed('Not A Feed'), consoleFeed(null)], ['alerts_canada', 'user_my_alerts', '', '', '', '']);
    assert.deepEqual(consoleSources(' blitzortung,  USGS_earthquakes_feed\nblitzortung, bad name! '), ['blitzortung', 'usgs_earthquakes_feed']);
    assert.deepEqual(consoleSources(['gdacs']), ['gdacs']);
    assert.deepEqual(consoleSources(''), []);
    // a feed is the answer where its coverage holds home
    const feeds = { alerts_canada: { name: 'Weather alerts, Canada', coverage: [-145.27, 37.3, -48.11, 87.61] }, user_no_box: { name: 'Mine', coverage: null } };
    assert.equal(feedCovering(feeds, 43.65, -79.38), 'alerts_canada');
    assert.equal(feedCovering(feeds, 51.5, -0.12), '', 'London is not covered');
    assert.equal(feedCovering(feeds, 0, 0), '', 'a Home Assistant with no home set is nowhere');
    assert.equal(feedCovering(null, 43.65, -79.38), '');
    const home = (lat, lon, more = {}) => ({ config: { latitude: lat, longitude: lon, components: ['map_tiles'] }, states: { 'zone.home': { attributes: { latitude: lat, longitude: lon, friendly_name: 'Home' } }, ...more } });
    assert.equal(starter.defaults({ hass: home(43.65, -79.38), catalogue, areas: feeds }).alerts, 'enabled', 'the console follows the Weather page');
    assert.equal(starter.defaults({ hass: home(51.5, -0.12), catalogue, areas: { ...feeds, user_mine: { name: 'Mine', enabled: true } } }).alerts, 'enabled', 'a feed that is switched on, wherever home is');
    assert.equal(starter.defaults({ hass: home(51.5, -0.12), catalogue, areas: feeds }).alerts, undefined);
    assert.equal(starter.defaults({ hass: home(43.65, -79.38), catalogue }).alerts, undefined, 'an integration without area feeds');
    // lightning where this Home Assistant has such entities; other geo_location sources are for the user to name
    const strikes = { 'geo_location.lightning_strike_1': { attributes: { source: 'blitzortung' } }, 'geo_location.quake': { attributes: { source: 'usgs_earthquakes_feed' } } };
    assert.equal(starter.defaults({ hass: home(43.65, -79.38, strikes), catalogue }).lightning, 'blitzortung');
    assert.equal(starter.defaults({ hass: home(43.65, -79.38), catalogue }).lightning, undefined);
    // the questions are there, with None first for the feed
    assert.deepEqual(starter.params.filter((p) => ['alerts', 'lightning'].includes(p.key)).map((p) => [p.key, p.type, p.default]), [['alerts', 'area_feed', ''], ['lightning', 'sources', '']]);
});

test('which layers: following the Weather page, a row for every layer of the catalogue, there while the layer is switched on; or the chosen ones', () => {
    // (the catalogue as an installation gives it: two layers switched on)
    const live = { layers: Object.fromEntries(Object.entries(catalogue.layers).map(([id, l]) => [id, { ...l, enabled: id === 'clouds' || id === 'air_temperature' }])) };
    const out = starter.build(layoutStarterParams(starter, { console_id: 'wx', zoom: 'local', places: [{ entity: 'zone.home', name: 'Home', weather: 'weather.home' }] }), { catalogue: live });
    const ids = Object.keys(catalogue.layers);
    // the question's default follows the Weather page: every layer has a row, a globe layer and its keys
    assert.equal(starter.params.find((p) => p.key === 'layer_set').default, 'enabled');
    assert.deepEqual(out.layers.map((l) => l.id).sort(), [...ids].sort());
    const cards = [];
    const walk = (list) => { for (const c of list ?? []) { cards.push(c); walk(c.cards); } };
    walk(out.view.cards);
    const column = cards.find((c) => c.id === 'wx_layers');
    // a layer's row is there while the integration has it switched on (the globe says so: layer.<id>.enabled),
    // from what the catalogue said when the console was built; its level and state while it is also on
    const enabled = (id, now) => ({ key: `layer.${id}.enabled`, state: true, default: now });
    assert.deepEqual(column.layout.areas.b_clouds, { visible: { when: [enabled('clouds', true), { key: 'layer.clouds.on', state: false, default: false }] } });
    assert.deepEqual(column.layout.areas.c_pressure, { visible: { when: [enabled('pressure', false), { key: 'layer.pressure.on', state: false, default: true }] } });
    assert.deepEqual(column.layout.areas.B_clouds, { visible: { when: [enabled('clouds', true), { key: 'layer.clouds.on', state: true, default: true }] } });
    assert.deepEqual(column.layout.areas.o_air_temperature, { visible: { when: [enabled('air_temperature', true), { key: 'layer.air_temperature.on', state: true, default: false }] } });
    // (the pane of the layers' times: the same)
    const lanes = cards.find((c) => c.id === 'wx_times');
    // (a lane also closes at the local level, where the street map shows no layers)
    assert.deepEqual(lanes.layout.areas.n_pressure, { visible: { when: [enabled('pressure', false), { key: 'layer.pressure.on', state: true, default: false }, { key: 'layer.count', above: 0, default: true }, { key: 'drawer.place', state: false, default: true }, { key: 'view.level', below: 1.5, default: true }, { key: 'drawer.times', state: true, default: false }] } });
    // the globe tells the console which layers are switched on
    assert.equal(cards.find((c) => c.id === 'wx_globe').source_tags.state_key, 'layer');
    // the chosen ones: only those, and their rows are always there
    const chosen = build({ console_id: 'wx', layers: 'clouds, air_temperature', places: [{ entity: 'zone.home', name: 'Home', weather: 'weather.home' }] }, { catalogue: live });
    assert.deepEqual(chosen.layers.map((l) => l.id), ['clouds', 'air_temperature']);
    const chosenColumn = chosen.view.cards.find((c) => c.id === 'wx_layers');
    assert.deepEqual(chosenColumn.layout.areas.b_clouds, { visible: { when: { key: 'layer.clouds.on', state: false, default: false } } });
    // without a catalogue (no integration when the console is built) the chosen ones too
    assert.deepEqual(starter.build(layoutStarterParams(starter, { layers: 'clouds' }), {}).layers.map((l) => l.id), ['clouds']);
});


test('the local level: rings round the selected place, zones, events and the alert on the street map, and your own instruments beside it', () => {
    assert.deepEqual(consoleZones('zone.work, zone.home, person.anna, zone.work', ['zone.home']), [{ id: 'work', entity: 'zone.work', name: 'WORK' }], 'zones only, each once, not a place\'s own');
    assert.deepEqual(consoleInstruments(['sensor.outside_temperature', 'nonsense', 'sensor.outside_temperature']), [{ id: 'sensor_outside_temperature', entity: 'sensor.outside_temperature', name: 'OUTSIDE TEMPERATURE' }]);
    // (instruments are a place's own: the house has two, the cottage one, the third place none)
    const OWN = [{ ...PLACES[0], instruments: 'sensor.outside_temperature, sensor.rain_gauge' }, { ...PLACES[1], instruments: ['sensor.lake_temperature'] }, PLACES[2]];
    assert.deepEqual(consolePlaces(OWN).map((p) => p.instruments.map((e) => e.entity)), [['sensor.outside_temperature', 'sensor.rain_gauge'], ['sensor.lake_temperature'], []]);
    const out = build({ console_id: 'wx', places: OWN, alerts: 'alerts_canada', lightning: 'blitzortung', zones: ['zone.work', 'zone.home'] });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    const local = { map_range: { key: 'view.level', input: [1, 2], output: [0, 1], default: 0 } };
    // the selected place on the street map: a point that stands where the place the key names stands
    assert.deepEqual(globe.points.find((p) => p.id === 'wx_street_selected'), { id: 'wx_street_selected', object: 'wx_streets', latlon: { point_key: 'place.point', point: 'wx_place_home' }, marker: 'none' });
    // rings round it (the street map is 8 km across 60 units): a solid one at a kilometre and a dashed one at three,
    // each named on it, with the compass points just outside the outer one
    const rings = globe.objects.filter((o) => o.type === 'ring');
    // (each on a wider ring of the page's colour, a casing, so it reads over busy streets)
    assert.deepEqual(rings.map((o) => [o.id, o.at, o.radius, o.dash, o.width, o.color]), [
        ['wx_ring_near_case', 'wx_street_selected', 7.5, undefined, 5, 'var(--primary-background-color, black)'], ['wx_ring_near', 'wx_street_selected', 7.5, undefined, 2, 'var(--primary-text-color)'],
        ['wx_ring_far_case', 'wx_street_selected', 22.5, undefined, 5, 'var(--primary-background-color, black)'], ['wx_ring_far', 'wx_street_selected', 22.5, [3, 6], 2, 'var(--primary-text-color)']
    ]);
    for (const o of rings) assert.deepEqual(o.opacity, { map_range: { key: 'view.level', input: [1, 2], output: [0, 0.8], default: 0 } });
    const words = globe.points.filter((p) => /^wx_ring_/.test(p.id));
    assert.deepEqual(words.map((p) => [p.label, p.object, p.polar]), [
        ['N', 'wx_ring_far', [25.5, 0]], ['E', 'wx_ring_far', [25.5, 90]], ['S', 'wx_ring_far', [25.5, 180]], ['W', 'wx_ring_far', [25.5, 270]],
        ['1 km', 'wx_ring_near', [7.5, 45]], ['3 km', 'wx_ring_far', [22.5, 45]]
    ]);
    // (each word on a plate of the page's colour, in the controls' size)
    for (const p of words) assert.deepEqual(p.text.label, { position: 'center', font_size: 20, background: 'var(--primary-background-color, black)', background_padding: 4, background_radius: 0 });
    // The distances are asked, in kilometres or miles (from Home Assistant's unit system); a ring stays inside the
    // street map, and its name says where it is drawn
    assert.deepEqual(consoleRings('1, 3', 'km'), { near: 1, far: 3, words: ['1 km', '3 km'] });
    assert.deepEqual(consoleRings('2 0.5', 'km').words, ['0.5 km', '2 km']);
    assert.deepEqual(consoleRings('', 'mi').words, ['1 mi', '2 mi']);
    assert.deepEqual(consoleRings('1, 9', 'km'), { near: 1, far: 3.6, words: ['1 km', '3.6 km'] });
    assert.deepEqual([Math.round(consoleRings('1, 2', 'mi').far * 1000) / 1000, consoleRings('1, 3', 'mi').words[1]], [3.219, '2.24 mi']);
    assert.deepEqual(consoleRings('x', 'km').words, ['1 km', '3 km']);
    const miles = starter.defaults({ hass: { config: { unit_system: { length: 'mi' } }, states: {} } });
    assert.deepEqual([miles.ring_unit, miles.rings], ['mi', '1, 2']);
    const inMiles = flat(build({ console_id: 'wx', places: PLACES, zoom: 'local', rings: '1, 2', ring_unit: 'mi' }).view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.deepEqual(inMiles.points.filter((p) => /^wx_ring_word_(near|far)$/.test(p.id)).map((p) => p.label), ['1 mi', '2 mi']);
    // (with the places' marks: the rings are part of what stands round the place)
    const withPlaces = [{ key: 'places.on', state: true, default: true }, { key: 'marks.on', state: true, default: true }];
    for (const p of words) assert.deepEqual([p.marker, p.visible], ['none', { when: [{ key: 'view.level', above: 1.5, default: false }, ...withPlaces] }]);
    for (const o of rings) assert.deepEqual(o.visible, { when: withPlaces });
    // the events' dots on the street map too, as many as the object takes; the globe's count them
    const dots = globe.objects.filter((o) => o.type === 'geo_locations');
    assert.deepEqual(dots.map((o) => [o.object, o.max, o.count_key]), [['wx_earth', 1000, 'events.blitzortung.count'], ['wx_region', 1000, undefined], ['wx_streets', 1000, undefined]]);
    assert.deepEqual(dots[2].opacity, local);
    // the other zone (home is a place already): a dot with its radius and its name, at the local level
    const zone = globe.points.find((p) => p.id === 'wx_zone_work');
    assert.deepEqual([zone.entity, zone.latlon, zone.object, zone.zone_radius, zone.label, zone.visible], ['zone.work', { entity: 'zone.work' }, 'wx_streets', true, 'WORK', { when: [{ key: 'view.level', above: 1.5, default: false }, { key: 'places.on', state: true, default: true }, { key: 'marks.on', state: true, default: true }] }]);
    assert.equal(globe.points.find((p) => p.id === 'wx_zone_home'), undefined);
    // a place's own instruments: a column between the layers drawer and the map, open at the local level while the
    // selected place has any (here: not while it is the third place)
    assert.match(out.view.layout['grid-template-areas'], /"rail layers marks band band alert"\n"rail layers marks inst globe alert"/);
    assert.equal(out.view.layout['grid-template-columns'].split(') ').length, 6);
    assert.deepEqual(out.view.layout.areas.inst, { visible: { when: [{ key: 'view.level', above: 1.5, default: false }, { key: 'place', not_state: 'jay', default: true }] } });
    // in it a column for each place that has some, of which the selected place's shows
    const column = out.view.cards.find((c) => c.id === 'wx_inst');
    assert.deepEqual(column.layout.areas, { s_home: { visible: { when: { key: 'place', state: 'home', default: true } } }, s_the_cottage: { visible: { when: { key: 'place', state: 'the_cottage', default: false } } } });
    assert.deepEqual(column.cards.map((c) => [c.id, c.view_layout['grid-area'], c.cards.map((t) => [t.id, t.entity])]), [
        ['wx_inst_home', 's_home', [['wx_inst_home_head', undefined], ['wx_inst_home_sensor_outside_temperature', 'sensor.outside_temperature'], ['wx_inst_home_sensor_rain_gauge', 'sensor.rain_gauge']]],
        ['wx_inst_the_cottage', 's_the_cottage', [['wx_inst_the_cottage_head', undefined], ['wx_inst_the_cottage_sensor_lake_temperature', 'sensor.lake_temperature']]]
    ]);
    assert.deepEqual(column.cards.map((c) => c.cards[0].text.label.content), ['AT HOME', 'AT THE COTTAGE']);
    const tile = column.cards[0].cards[1];
    assert.deepEqual(tile.tap_action, { action: 'more-info' });
    assert.match(tile.text.value.content, /formatEntityState/);
    // every place has some: the column is open at the local level whatever is selected
    assert.deepEqual(build({ console_id: 'wx', places: OWN.slice(0, 2) }).view.layout.areas.inst, { visible: { when: [{ key: 'view.level', above: 1.5, default: false }] } });
    // no place has any: no column
    assert.equal(build({ console_id: 'wx', places: PLACES }).view.cards.find((c) => c.id === 'wx_inst'), undefined);
    // without them, and without the local level, none of it
    const plain = build({ console_id: 'wx', places: OWN, zoom: 'region' });
    assert.equal(plain.view.cards.find((c) => c.id === 'wx_inst'), undefined);
    assert.equal(flat(plain.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').objects.find((o) => o.type === 'ring'), undefined);
    assert.deepEqual(issues({ views: [out.view] }), []);
});

test('four levels: an area map of 150 km between the region and the streets, with its own reticles, cards, alerts, events and weather layers', () => {
    const out = build({ console_id: 'wx', places: PLACES, zoom: 'area', alerts: 'alerts_canada', lightning: 'blitzortung', trackers: 'person.anna' });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // the view follows the level through four views, and the maps pan under a drag
    assert.deepEqual(globe.camera.view, { key: 'view.level', default: 0, views: ['orbit', 'region', 'area', 'local'] });
    assert.deepEqual(['region', 'area', 'local'].map((v) => globe.camera.views[v].drag), ['pan', 'pan', 'pan']);
    // the maps: the region keeps its centre, the area and the streets stand where the camera looks
    const maps = globe.objects.filter((o) => o.type === 'map');
    assert.deepEqual(maps.map((o) => [o.id, o.span, o.render ?? 'lines', o.at]), [['wx_region', 1500, 'lines', undefined], ['wx_area', 150, 'lines', 'wx_focus_alert'], ['wx_streets', 8, 'streets', 'wx_focus_alert']]);
    // each shows at its own level: the region at 1, the area at 2, the streets at 3
    assert.deepEqual(maps.map((o) => o.opacity.map_range), [
        { key: 'view.level', input: [1, 2], output: [1, 0], zero: 0, default: 0 },
        { key: 'view.level', 'between:1.5:2.5': 1, input: [0, 1], output: [0, 0], default: 0 },
        { key: 'view.level', input: [2, 3], output: [0, 1], default: 0 }
    ]);
    // the area's map has the weather layers on the console's keys, as the regional map has
    assert.deepEqual(maps[1].layers, maps[0].layers);
    assert.equal(maps[2].layers, undefined);
    // a place has a reticle on the globe, the region and the area, and a dot on the streets, each while its level shows
    const home = globe.points.filter((p) => /^wx_(place|region|area|street)_home$/.test(p.id));
    assert.deepEqual(home.map((p) => [p.object, p.marker.shape, p.visible.when[0]]), [
        ['wx_earth', 'corners', { key: 'view.level', below: 0.5, default: true }],
        ['wx_region', 'corners', { key: 'view.level', above: 0.5, below: 1.5, default: false }],
        ['wx_area', 'corners', { key: 'view.level', above: 1.5, below: 2.5, default: false }],
        ['wx_streets', 'dot', { key: 'view.level', above: 2.5, default: false }]
    ]);
    // (and while the rail's PLACES switch and its master are on)
    for (const p of home) assert.deepEqual(p.visible.when.slice(1), [{ key: 'places.on', state: true, default: true }, { key: 'marks.on', state: true, default: true }]);
    // a hold goes one level closer, and back to the globe from the last
    assert.deepEqual(home.map((p) => p.hold_action.values['view.level']), [1, 2, 3, 0]);
    assert.deepEqual(home.map((p) => p.hold_action.values.place), ['home', 'home', 'home', 'home']);
    // its card on each level's map; a tracker's dot on each too
    assert.deepEqual(globe.points.filter((p) => /^wx_card_\d_home$/.test(p.id)).map((p) => p.object), ['wx_earth', 'wx_region', 'wx_area', 'wx_streets']);
    assert.deepEqual(globe.points.filter((p) => /^wx_tracker_\d_anna$/.test(p.id)).map((p) => p.object), ['wx_earth', 'wx_region', 'wx_area', 'wx_streets']);
    // the alert areas take a tap on the globe, the region and the area; on the streets they are a tint
    assert.deepEqual(globe.objects.filter((o) => o.type === 'areas').map((o) => [o.object, o.select_key]), [['wx_earth', 'alert'], ['wx_region', 'alert'], ['wx_area', 'alert'], ['wx_streets', undefined]]);
    assert.deepEqual(globe.objects.filter((o) => o.type === 'geo_locations').map((o) => o.object), ['wx_earth', 'wx_region', 'wx_area', 'wx_streets']);
    // the rail: a block for each level, the nearest lowest; the steps stop at 3
    assert.deepEqual(cards.filter((c) => /^wx_level_/.test(c.id ?? '')).map((c) => [c.text.label.content, c.tap_action.value]), [['ORBIT', 0], ['REGION', 1], ['AREA', 2], ['LOCAL', 3]]);
    assert.equal(cards.find((c) => c.id === 'wx_zoom_in').tap_action.max, 3);
    // what belongs to the street map waits for the last level: the rings, a layer's lane closes there
    assert.deepEqual(globe.objects.find((o) => o.id === 'wx_ring_near').opacity, { map_range: { key: 'view.level', input: [2, 3], output: [0, 0.8], default: 0 } });
    assert.deepEqual(cards.find((c) => c.id === 'wx_times').layout.areas.n_clouds.visible.when.at(-2), { key: 'view.level', below: 2.5, default: true });
    assert.deepEqual(issues({ views: [out.view] }), []);
});

test('the starter\'s own defaults: four levels, and at rest only the drawers return', () => {
    assert.equal(starter.params.find((p) => p.key === 'zoom').default, 'area');
    const out = starter.build(layoutStarterParams(starter, { console_id: 'wx', places: PLACES, alerts: 'alerts_canada', lightning: 'blitzortung', trackers: 'person.anna' }), { catalogue });
    const cards = flat(out.view.cards);
    assert.deepEqual(cards.find((c) => c.type === 'custom:lcards-astrometrics-card').camera.view.views, ['orbit', 'region', 'area', 'local']);
    // left alone, the drawers close and nothing else returns: the layout's areas also follow the selected place and
    // the level, and returning one key of a selection without the others left the highlight on one place and the map on another
    assert.deepEqual([out.view.reset_after, out.view.reset_keys], [300, ['drawer.layers', 'drawer.marks', 'drawer.place', 'drawer.alert', 'drawer.times', 'list.places']]);
    assert.deepEqual([out.card.reset_after, out.card.reset_keys], [300, ['drawer.layers', 'drawer.marks', 'drawer.place', 'drawer.alert', 'drawer.times', 'list.places']]);
    // the switches for what stands on the map are the marks drawer's rows; the rail has the two switches over all
    // (the layers, the marks), each in its drawer's own pair, and the alerts' pair at its foot
    const rail = out.view.cards.find((c) => c.id === 'wx_rail');
    assert.deepEqual(rail.cards.filter((c) => c.preset === 'toggle-tab'), []);
    assert.deepEqual(rail.cards.filter((c) => /_all$/.test(c.id)).map((c) => [c.id, c.tap_action.key]), [['wx_layers_all', 'layers.on'], ['wx_marks_all', 'marks.on']]);
    const railAreas = rail.layout['grid-template-areas'].split('\n').map((r) => [...new Set(r.replace(/"/g, '').split(' '))].join(' '));
    assert.deepEqual(railAreas.slice(-4), ['fill', '.', 'c_alert d_alert', 'cap_b']);
    // (no small squares in the blocks' corners: the maintainer, 2026-12-28)
    assert.ok(flat(out.view.cards).every((c) => !Object.values(c.text ?? {}).some((f) => /^■$/.test(f?.content ?? '') && f.position !== 'center')));
    assert.deepEqual(flat(out.view.cards).filter((c) => /^wx_mark_[a-z_]+$/.test(c.id) && !/_[cg]$|_events_/.test(c.id)).map((c) => [c.id, says(c.text.label.content), c.tap_action.key]), [
        ['wx_mark_areas_alerts_canada', 'CANADA · -', 'alerts.alerts_canada.on'], ['wx_mark_trackers', 'TRACKERS · 1', 'trackers.on'], ['wx_mark_places', 'PLACES · 3', 'places.on'], ['wx_mark_names', 'PLACE NAMES', 'names.on'], ['wx_mark_cards', 'PLACE CARDS', 'cards.on']
    ]);
    // (the master and the places' switch are keys of their own: off, the master hides every mark and leaves each switch as it was)
    assert.deepEqual([out.declaration.keys['marks.on'], out.declaration.keys['places.on']], [{ type: 'boolean', default: true }, { type: 'boolean', default: true }]);
    assert.deepEqual([out.declaration.keys['cards.on'], out.declaration.keys['names.on']], [{ type: 'boolean', default: true }, { type: 'boolean', default: false }]);
    // a place's card shows while CARDS is on
    const card = cards.find((c) => c.type === 'custom:lcards-astrometrics-card').points.find((p) => p.id === 'wx_card_0_home');
    assert.ok(card.visible.when.some((w) => w.key === 'cards.on' && w.state === true && w.default === true));
    assert.equal(card.card.outward, true);
    // closing a tracker's card lets go of its point: the camera looks at what is marked
    assert.deepEqual(cards.find((c) => c.type === 'custom:lcards-astrometrics-card').points.find((p) => p.id === 'wx_tcard_1_anna').card.card.tap_action, { action: 'set-state', values: { tracker: null, 'tracker.point': null } });
    assert.deepEqual(issues({ views: [out.view] }), []);
});

test('the resting level and what returns when the console is left alone are asked', () => {
    const globeOf = (out) => flat(out.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    // as asked by default: the drawers close after five minutes, the timeline returns to now, a display opens on the globe
    const plain = build({ console_id: 'wx', places: PLACES, zoom: 'area', alerts: 'alerts_canada', trackers: 'person.anna' });
    assert.deepEqual([plain.view.reset_after, plain.view.reset_keys], [300, ['drawer.layers', 'drawer.marks', 'drawer.place', 'drawer.alert', 'drawer.times', 'list.places']]);
    assert.equal(flat(plain.view.cards).find((c) => c.id === 'wx_timeline').control.reset_after, 300);
    assert.equal(plain.declaration.keys['view.level'].default, 0);
    // nothing returns: no reset on the layout, none on the timeline
    const never = build({ console_id: 'wx', places: PLACES, rest: 'none' });
    assert.deepEqual([never.view.reset_after, never.view.reset_keys, never.card.reset_after], [undefined, undefined, undefined]);
    assert.equal(flat(never.view.cards).find((c) => c.id === 'wx_timeline').control.reset_after, undefined);
    // the map returns too, after ten minutes, to the local level: the level, the whole selection (never one key of it),
    // no tracker and no alert
    const home = build({ console_id: 'wx', places: PLACES, zoom: 'area', alerts: 'alerts_canada', trackers: 'person.anna', rest: 'view', rest_after: 10, rest_level: 'local' });
    assert.equal(home.view.reset_after, 600);
    assert.deepEqual(home.view.reset_keys, ['drawer.layers', 'drawer.marks', 'drawer.place', 'drawer.alert', 'drawer.times', 'list.places', 'view.level', 'place', 'place.weather', 'place.name', 'place.point', 'tracker', 'tracker.point', 'alert.index']);
    // the resting level is the level key's default everywhere: in the declaration (a display opens there), and in
    // every setting that reads the key (what it shows while the key has no value)
    assert.deepEqual(home.declaration.keys['view.level'], { type: 'number', default: 3, saved: false });
    const g = globeOf(home);
    const maps = g.objects.filter((o) => o.type === 'sphere' || o.type === 'map');
    assert.deepEqual(maps.map((o) => [o.id, o.opacity.map_range.default]), [['wx_earth', 0], ['wx_region', 0], ['wx_area', 0], ['wx_streets', 1]]);
    assert.deepEqual(g.points.filter((p) => /^wx_(place|region|area|street)_home$/.test(p.id)).map((p) => p.visible.when[0].default), [false, false, false, true]);
    // (the resting level's block is the outlined one on a fresh display)
    const blocks = flat(home.view.cards).filter((c) => /^wx_level_/.test(c.id ?? '')).map((c) => [c.text.label.content, c.style.border.color.map_range.default]);
    assert.deepEqual(blocks, [['ORBIT', DEEP], ['REGION', DEEP], ['AREA', DEEP], ['LOCAL', 'theme:colors.card.buttonOn']]);
    // a level the console does not have is the globe
    assert.equal(build({ console_id: 'wx', places: PLACES, zoom: 'region', rest_level: 'local' }).declaration.keys['view.level'].default, 0);
    // (the camera opens there too when the console is not registered: it stayed over the globe, turned, with the street map under it)
    assert.equal(flat(home.view.cards).find((c) => c.id === 'wx_globe').camera.view.default, 3);
    assert.deepEqual(issues({ views: [home.view] }), []);
});

test('the alert list: a row is tall enough for its title over two lines of where and until when', () => {
    for (const [text_size, row, title, where] of [['standard', 48, 20, 11], ['large', 56, 24, 11]]) {
        const out = build({ console_id: 'wx', places: PLACES, alerts: 'alerts_canada', text_size });
        const list = flat(out.view.cards).find((c) => c.id === 'wx_alert_list');
        const rows = list.layout['grid-template-rows'].split(' ');
        const height = parseInt(rows[1], 10);
        assert.equal(height, Math.round(row * 1.5));
        const first = list.cards.find((c) => c.id === 'wx_alert_row_1');
        assert.deepEqual([first.text.label.font_size, first.text.where.fit], [title, { min_font_size: where }]);
        // its level beside the title: the source's own word, in the level's colour, in a part of the row of its own
        assert.deepEqual([first.text.level.content, first.text.level.zone, first.text.label.zone], ['{console:alert.list.1.level}', 'level', 'title']);
        assert.ok(first.zones.title.width_percent + 2 <= first.zones.level.x_percent, 'the title stops before it');
        // the title's line, two lines of the smallest where, and the text's padding top and bottom
        assert.ok(height >= title * 1.2 + 2 * where * 1.2 + 16, `${text_size}: ${height}px`);
        // a line at the list's foot while more alerts are in force than it holds
        const more = list.cards.find((c) => c.id === 'wx_alert_list_more');
        assert.equal(more.text.label.content, '{console:alert.list.more} MORE ON THE MAP');
        assert.deepEqual(list.layout.areas.more, { visible: { when: { key: 'alert.list.more', above: 0, default: false } } });
        assert.match(list.layout['grid-template-areas'], /"r_24"\n"more"\n"\."$/);
        // the head: how many, and before now that nothing says what was in force then
        const head = list.cards.find((c) => c.id === 'wx_alert_list_head').text;
        assert.match(says(head.label.content, { 'alert.count': 4 }), /^4 IN FORCE((?!NOT PLACED).)*$/);
        // (and how many have no outline yet: those are in no count)
        assert.match(says(head.label.content, { 'alert.count': 4, 'alert.waiting': 610 }), /^4 IN FORCE.* · 610 NOT PLACED YET$/);
        assert.equal(says(head.label.content, { 'time.offset_h': -5 }), 'NOT RECORDED · THESE HAD BEGUN');
    }
});

test('north up: a block on the rail turns a twisted map back, on the maps only', () => {
    const out = build({ console_id: 'wx', places: PLACES, zoom: 'area' });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // a view of the heading alone (the target, the tilt and the distance stay as they are), still a map to drag
    assert.deepEqual(globe.camera.views.north, { yaw: 0, drag: 'pan' });
    const north = cards.find((c) => c.id === 'wx_north');
    assert.deepEqual(north.tap_action, { action: 'fly-to', card: globe.id, view: 'north', duration: 600 });
    assert.equal(north.text.label.content, 'NORTH UP');
    // its row is under the level's steps, and closed over the globe
    const rail = out.view.cards.find((c) => c.id === 'wx_rail');
    const rows = rail.layout['grid-template-areas'].split('\n');
    assert.match(rows[rows.findIndex((r) => r.includes('zin')) + 2], /^"north( north){11}"$/);
    assert.deepEqual(rail.layout.areas, { north: { visible: { when: { key: 'view.level', above: 0.5, default: false } } } });
    // a display that rests on a map opens with it
    assert.equal(build({ console_id: 'wx', places: PLACES, zoom: 'area', rest_level: 'region' }).view.cards.find((c) => c.id === 'wx_rail').layout.areas.north.visible.when.default, true);
    // the globe alone: nothing to turn back
    const orbit = build({ console_id: 'wx', places: PLACES, zoom: 'none' });
    assert.equal(flat(orbit.view.cards).find((c) => c.id === 'wx_north'), undefined);
    assert.equal(flat(orbit.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').camera.views.north, undefined);
    assert.deepEqual(issues({ views: [out.view] }), []);
});

test('a resting level below orbit asks its place: the one a fresh display has selected, and the one the map returns to', () => {
    const globeOf = (out) => flat(out.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    const selected = (out) => ['place', 'place.weather', 'place.name', 'place.point'].map((k) => out.declaration.keys[k].default);
    // (the first place has instruments of its own, the others none)
    const ask = (more) => build({ console_id: 'wx', places: [{ ...PLACES[0], instruments: 'sensor.rain' }, PLACES[1], PLACES[2]], zoom: 'area', rest: 'view', ...more });
    // the question: asked with a resting level below orbit, its answers the places' own names
    const q = starter.params.find((p) => p.key === 'rest_place');
    assert.deepEqual(q.when, { key: 'rest_level', not: 'orbit' });
    assert.deepEqual(q.choicesOf({ places: PLACES }), [{ value: 'home', label: 'Home' }, { value: 'the_cottage', label: 'The Cottage' }, { value: 'jay', label: 'jay' }]);
    // not answered: the first place, as before
    assert.deepEqual(selected(ask({ rest_level: 'local' })), ['home', 'weather.home', 'HOME', 'wx_place_home']);
    // answered by its id, or by its name as written: every key of the selection has that place as its default, so
    // a fresh display opens on it and the keys that return at rest return to it
    const cottage = ask({ rest_level: 'local', rest_place: 'the_cottage' });
    assert.deepEqual(selected(cottage), ['the_cottage', 'weather.cottage', 'THE COTTAGE', 'wx_place_the_cottage']);
    assert.deepEqual(selected(ask({ rest_level: 'region', rest_place: ' The cottage ' })), selected(cottage));
    assert.ok(['place', 'place.weather', 'place.name', 'place.point', 'view.level'].every((k) => cottage.view.reset_keys.includes(k)));
    // and every setting that reads the selection shows that place while the key has no value: its reticle is the
    // selected one, the maps stand on its point, the cards take its weather entity, its tile is the lit one
    const g = globeOf(cottage);
    const reticles = g.points.filter((p) => /^wx_place_/.test(p.id) && p.selected);
    assert.deepEqual(reticles.map((p) => [p.id, p.selected.when.default]), [['wx_place_home', false], ['wx_place_the_cottage', true], ['wx_place_jay', false]]);
    assert.deepEqual(g.objects.find((o) => o.id === 'wx_region').latlon, { point: 'wx_place_the_cottage' });
    assert.deepEqual(g.points.find((p) => p.id === 'wx_focus_place').latlon, { point_key: 'place.point', point: 'wx_place_the_cottage' });
    const cards = flat(cottage.view.cards);
    assert.ok(cards.filter((c) => c.entity_key === 'place.weather').every((c) => c.entity === 'weather.cottage'));
    // the instruments are the first place's own here, so their column is closed on a fresh display at the cottage
    assert.deepEqual(cottage.view.layout.areas.inst.visible.when.filter((w) => w.key === 'place'), [{ key: 'place', not_state: 'the_cottage', default: false }, { key: 'place', not_state: 'jay', default: true }]);
    assert.deepEqual(ask({ rest_level: 'local' }).view.layout.areas.inst.visible.when.filter((w) => w.key === 'place').map((w) => w.default), [true, true]);
    // from orbit there is no place to go to: an answer left over from another resting level is not used
    assert.deepEqual(selected(ask({ rest_level: 'orbit', rest_place: 'the_cottage' })), ['home', 'weather.home', 'HOME', 'wx_place_home']);
    // a name no place has (renamed since) is the first place
    assert.deepEqual(selected(ask({ rest_level: 'local', rest_place: 'cabin' })), ['home', 'weather.home', 'HOME', 'wx_place_home']);
    assert.deepEqual(issues({ views: [cottage.view] }), []);
});

test('places of LCARdS Config: ticked by their id, read by it on every card and chart, and named as they are called there now', () => {
    const known = [{ id: 'toronto', name: 'Toronto', weather: 'weather.toronto', sources: 2 }, { id: 'yard', name: 'The "Yard"', weather: '', sources: 1 }, { id: 'jay', name: 'Jay', weather: '', sources: 0 }];
    // the ones with something linked are ticked on a first try; without a list, home as before
    assert.deepEqual(starter.defaults({ hass: { states: {} }, places: known }).places, [{ place: 'toronto' }, { place: 'yard' }]);
    assert.equal(starter.defaults({ hass: { states: { 'zone.home': { attributes: {} } } }, places: [] }).places[0].entity, 'zone.home');
    // beside them a place of the console's own has an id no place of LCARdS Config can take by its name; a place once
    const rows = [{ place: 'toronto' }, { place: 'yard' }, { place: 'toronto' }, { latitude: 1, longitude: 2, name: 'Toronto', weather: 'weather.x' }];
    const places = consolePlaces(rows, known);
    assert.deepEqual(places.map((p) => [p.id, p.name, !!p.central, p.weather]), [['toronto', 'Toronto', true, 'weather.toronto'], ['yard', 'The "Yard"', true, ''], ['own_toronto', 'Toronto', false, 'weather.x']]);
    // (a tool with no Home Assistant: the id stands in for the name)
    assert.deepEqual(consolePlaces([{ place: 'toronto_islands' }]).map((p) => p.name), ['Toronto Islands']);
    const context = { catalogue, places: known };
    const out = starter.build(layoutStarterParams(starter, { console_id: 'wx', places: rows, alerts: 'alerts_canada' }, context), context);
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // the reticles stand at the place, with its name now; the street map has its zones
    const at = (/** @type {string} */ id) => globe.points.find((/** @type {any} */ p) => p.id === id);
    assert.deepEqual([at('wx_place_toronto').place, at('wx_place_toronto').latlon, at('wx_place_own_toronto').latlon], ['toronto', undefined, [1, 2]]);
    assert.match(at('wx_place_yard').label, /'weather\.place_yard'.*friendly_name.*"The \\"Yard\\""/);
    assert.deepEqual([at('wx_street_toronto').zone_radius, at('wx_street_toronto').pointer, at('wx_street_own_toronto').zone_radius], [true, true, undefined]);
    // a tap writes the place; `place.weather` never says "none" for one of these (its cards read the place)
    assert.deepEqual(['toronto', 'yard', 'own_toronto'].map((id) => at(`wx_place_${id}`).tap_action.values['place.weather']), ['weather.toronto', 'place', 'weather.x']);
    // every card and chart that follows the selected place follows the place's key too
    const follows = cards.filter((c) => c.entity_key === 'place.weather');
    assert.ok(follows.length > 8 && follows.every((c) => c.place_key === 'place' && c.place === 'toronto' && c.entity === 'weather.toronto'));
    for (const c of cards.filter((c) => c.type === 'custom:lcards-chart' && !/^wx_chart_(places|own_)/.test(c.id))) for (const s of c.sources) assert.deepEqual([s.place_key, s.place, s.entity_key], ['place', 'toronto', 'place.weather'], c.id);
    // their charts: the nights there, the normals behind the temperatures, and where the next source carries on
    const drawn = cards.filter((c) => c.type === 'custom:lcards-chart' && !/^wx_(station_|chart_(days_|places|history_|own_))/.test(c.id));
    assert.ok(drawn.every((c) => c.state_bands.length === 1 && c.state_bands[0].place_key === 'place' && c.state_bands[0].place === 'toronto'));
    assert.deepEqual(drawn.filter((c) => c.value_bands).map((c) => [c.id, c.value_bands[0].label]), [['wx_chart_compare_temperature', 'NORMAL'], ['wx_chart_join_temperature', 'NORMAL'], ['wx_chart_temperature', 'NORMAL']]);
    assert.deepEqual(drawn.find((c) => c.id === 'wx_chart_pressure').sources.map((x) => x.marks), [undefined, ['source']]);
    // CHARTS, HISTORY, COMPARE: every place in a row of its own on the timeline's hours (the ones of LCARdS Config on into
    // their forecast), and a week that is read only while it is open; a tile then picks the one reading shown
    const rows3 = drawn.length && cards.find((c) => c.id === 'wx_chart_places'), days7 = cards.filter((c) => /^wx_chart_history_/.test(c.id));
    assert.deepEqual([rows3.chart_type, rows3.sync_group, rows3.style.heatmap.same_scale, rows3.sources.map((x) => [x.place ?? x.entity, x.attribute_key, x.forecast?.record])],
        ['heatmap', 'wx_time', true, [['toronto', 'deck.reading', true], ['yard', 'deck.reading', true], ['weather.x', 'deck.reading', undefined]]]);
    assert.deepEqual(days7.map((c) => [c.chart_type, c.graph_span.map_range.history, c.graph_span.map_range.default, c.sources[0].place_key]), [['surface', '168h', '1h', 'place'], ['bar3D', '168h', '1h', 'place']]);
    assert.deepEqual(['forecast', 'charts', 'history', 'compare', 'sky'].map((view) => cards.find((c) => c.id === `wx_view_${view}`).tap_action), ['forecast', 'charts', 'history', 'compare', 'sky'].map((value) => ({ action: 'set-state', key: 'deck.view', value })));
    assert.deepEqual(cards.find((c) => c.id === 'wx_pick_wind').tap_action, { action: 'set-state', values: { 'deck.reading': 'wind_speed', 'deck.reading.name': 'WIND', 'deck.reading.form': 'skyline', 'deck.reading.days': 'range' } });
    assert.deepEqual(['deck.view', 'deck.reading', 'deck.reading.form', 'deck.reading.days'].map((k) => out.declaration.keys[k]), ['forecast', 'temperature', 'landscape', 'range'].map((value) => ({ type: 'string', default: value, saved: false })));
    // HISTORY, beside the week: each of its days from low to high, or for what falls the most of it, which also counts
    // whether the place has a record of the reading at all
    const eachDay = cards.filter((c) => /^wx_chart_days_/.test(c.id));
    assert.deepEqual(eachDay.map((c) => [c.chart_type, c.sources[0].group_by, c.sources[0].marks, c.count_key, c.span, c.graph_span.map_range.history]), [
        ['candlestick', { func: 'ohlc', duration: '1d', fill: 'null' }, ['average'], undefined, { end: 'day', offset: '-1min' }, '10079min'],
        ['column', { func: 'max', duration: '1d', fill: 'null' }, undefined, 'deck.data.days', { end: 'day', offset: '-1min' }, '10079min']]);
    assert.equal(cards.find((c) => c.id === 'wx_pick_precipitation')?.tap_action.values['deck.reading.days'] ?? 'highest', 'highest');
    assert.deepEqual(cards.find((c) => c.id === 'wx_history_forms').layout.areas.unrecorded, { visible: { when: { key: 'deck.data.days', below: 0.5, default: false } } });
    // (a record of one or two days: when it began and what a week needs, in place of a landscape that is axes alone)
    const forms = cards.find((c) => c.id === 'wx_history_forms').layout.areas;
    assert.deepEqual([forms.short.visible.when[1], forms.landscape.visible.when[2]], [{ key: 'deck.data.days.from_h', at_least: -48, default: false }, { key: 'deck.data.days.from_h', below: -48, default: true }]);
    assert.match(says(cards.find((c) => c.id === 'wx_short').text.label.content, { 'deck.data.days.from_h': -30 }), /^RECORD BEGAN [A-Z]{3} \d+: A WEEK NEEDS THREE DAYS$/);
    // (both pictures of a reading leave out what was not recorded)
    assert.deepEqual([...days7, ...cards.filter((c) => /^wx_chart_days_/.test(c.id))].map((c) => c.sources[0].group_by.fill), Array(4).fill('null'));
    // SKY: the place's own sky at the timeline's hour; a tap on a reading there opens its chart
    const sky = cards.find((c) => c.type === 'custom:lcards-sky');
    assert.deepEqual([sky.place_key, sky.place, sky.cursor.offset], ['place', 'toronto', { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } }]);
    assert.deepEqual(cards.find((c) => c.id === 'wx_sky_wind').tap_action, { action: 'set-state', values: { 'deck.wind': true, 'deck.view': 'charts' } });
    // FORECAST, what a display opens on: a column for each day over the timeline's hours, a tap moves the timeline there, and
    // the readings that are switched on for CHARTS have a line under every day
    const ahead = cards.find((c) => c.id === 'wx_days');
    assert.deepEqual([ahead.type, ahead.place_key, ahead.days, ahead.control.key], ['custom:lcards-forecast', 'place', 8, 'time.offset_h']);
    assert.equal(ahead.view_layout.margin, '0 16px 0 52px', 'where the timeline\'s hours are');
    // the deck and the timeline stand off the rail alike, where the instruments at LOCAL start
    assert.deepEqual(['wx_deck', 'wx_time'].map((id) => cards.find((c) => c.id === id).view_layout.margin), ['0 0 0 16px', '0 0 0 16px']);
    assert.ok(ahead.readings.length && !ahead.readings.some((r) => ['temperature', 'precipitation', 'precipitation_probability'].includes(r.attribute)), 'what every day shows anyway has no line of its own');
    assert.deepEqual(ahead.readings.find((r) => r.attribute === 'wind_speed'), { attribute: 'wind_speed', name: 'Wind', visible: { when: { key: 'deck.wind', state: true, default: true } } });
    // its tiles are the same switches; one that is always there opens its chart, one the daily forecast does not have is dim
    const dayTile = (name) => cards.find((c) => c.id === `wx_day_${name}`);
    assert.deepEqual(dayTile('wind').tap_action, cards.find((c) => c.id === 'wx_wind').tap_action);
    assert.deepEqual(dayTile('temperature').tap_action, { action: 'set-state', values: { 'deck.temperature': true, 'deck.view': 'charts' } });
    // (several sources of a place) the number on the tile compares them, in a pane of the reading's own; the group goes on without it
    const block = cards.find((c) => c.id === 'wx_sources_temperature');
    assert.deepEqual([block.text.label.content, block.tap_action], ['{console:deck.sources.temperature}', { action: 'set-state', key: 'deck.compare.temperature', toggle: true, default: false }]);
    assert.deepEqual(out.declaration.keys['deck.compare.temperature'], { type: 'boolean', default: false, saved: false });
    assert.deepEqual(drawn.find((c) => c.id === 'wx_chart_temperature').sources.map((x) => x.compare), Array(2).fill(undefined));
    assert.deepEqual(drawn.find((c) => c.id === 'wx_chart_compare_temperature').sources.map((x) => x.compare), Array(2).fill({ count_key: 'deck.sources.temperature' }));
    assert.deepEqual(drawn.find((c) => c.id === 'wx_chart_pressure').sources.map((x) => x.compare), Array(2).fill({ when: { key: 'deck.compare.pressure', state: true, default: false }, count_key: 'deck.sources.pressure' }));
    // compared, they split into a row for each: the pane has two rows more for it, a tab that splits and a bracket that joins
    for (const [name, chart, area] of [['temperature', 'wx_chart_compare_temperature', 'x_temperature'], ['pressure', 'wx_chart_pressure', 'p_pressure']]) {
        const key = `deck.split.sources.${name}`, on = { key, state: true, default: false }, more = (/** @type {number} */ above) => ({ key: `deck.sources.${name}`, above, default: false });
        assert.deepEqual(drawn.find((c) => c.id === chart).split, { start: { when: on }, chip: false, columns: 1 });
        const panes = cards.find((c) => c.id === 'wx_panes').layout;
        assert.ok(panes['grid-template-areas'].includes(`"s_${name} ${area}"\n"s_${name}_2 ${area}"\n"s_${name}_3 ${area}"`), name);
        assert.deepEqual([2, 3].map((n) => panes.areas[`s_${name}_${n}`].visible.when.slice(-2)), [[on, more(1)], [on, more(2)]]);
        assert.ok(!panes.areas[area].visible.when.some((/** @type {any} */ w) => w.key === key), 'the chart itself stays while they split');
        assert.deepEqual([cards.find((c) => c.id === `wx_split_sources_${name}`).tap_action.value, cards.find((c) => c.id === `wx_join_sources_${name}`).tap_action], [true, { action: 'set-state', key, value: false }]);
        assert.deepEqual(out.declaration.keys[key], { type: 'boolean', default: false });
    }
    assert.ok(drawn.find((c) => c.id === 'wx_chart_join_temperature').sources.filter((x) => x.attribute === 'temperature').every((x) => x.visible.when.some((w) => w.key === 'deck.compare.temperature' && w.state === false)));
    assert.ok(cards.filter((c) => c.type === 'custom:lcards-chart').flatMap((c) => c.sources).filter((x) => x.type === 'arrows' || x.type === 'blocks').every((x) => !x.compare));
    assert.deepEqual(['toronto', 'yard', 'own_toronto'].map((id) => cards.find((c) => c.id === `wx_strip_${id}`)).map((c) => [c.place, c.entity]), [['toronto', 'weather.toronto'], ['yard', undefined], [undefined, 'weather.x']]);
    assert.equal(cards.find((c) => c.id === 'wx_showing').place_key, 'place');
    // the zones question is for a console with places of its own
    const zones = starter.params.find((p) => p.key === 'zones');
    assert.deepEqual([[{ place: 'toronto' }], rows, []].map((list) => zones.when({ places: list })), [false, true, true]);
    // clean in the config checker; a console without them has no such key
    assert.deepEqual(issues({ views: [starter.build(layoutStarterParams(starter, { places: rows }, context), context).view] }), []);
    assert.ok(!/"place_key"/.test(JSON.stringify(build({ places: PLACES, zoom: 'none' }).view)));
});

test('LOCAL at a place of LCARdS Config: instruments for what it has, its own entities under them with a pane each in the deck, the forecast in words on its card', () => {
    const known = [{ id: 'toronto', name: 'Toronto', weather: 'weather.toronto', sources: 2 }, { id: 'yard', name: 'Yard', weather: '', sources: 1 }];
    const context = { catalogue, places: known };
    const make = (/** @type {any} */ more = {}) => starter.build(layoutStarterParams(starter, { console_id: 'wx', places: [{ place: 'toronto' }, { place: 'yard' }], zoom: 'area', ...more }, context), context);
    const out = make(), cards = flat(out.view.cards);
    const card = (/** @type {string} */ id) => cards.find((c) => c.id === id);
    // one card says what the selected place has, in the tiles; its copy beside the pick tiles does not
    assert.deepEqual(cards.filter((c) => c.state_key).map((c) => [c.id, c.state_key, c.place_key]), [['wx_place_status', 'local', 'place']]);
    // a reading the place's days do not have: a tile that is as readable as the others, not lit, and a tap opens its chart
    const windNow = cards.find((c) => c.id === 'wx_now_wind'), windTiles = cards.find((c) => c.id === 'wx_day_wind_states');
    assert.deepEqual(Object.values(windTiles.layout.areas).map((a) => a.visible.when), [{ key: 'local.daily.wind_speed', state: true, default: false }, { key: 'local.daily.wind_speed', not_state: true, default: true }]);
    assert.deepEqual([windNow.tap_action, windNow.text.value.color, windNow.text.label.color], [{ action: 'set-state', values: { 'deck.wind': true, 'deck.view': 'charts' } }, cards.find((c) => c.id === 'wx_wind').text.value.color, cards.find((c) => c.id === 'wx_sky_wind').text.label.color]);
    // the column is open at LOCAL for any of these places; a row of it only for a place that has the reading
    assert.deepEqual(out.view.layout.areas.inst.visible.when.map((/** @type {any} */ w) => w.key), ['view.level']);
    const areas = card('wx_station').layout.areas;
    assert.deepEqual(Object.keys(areas).slice(0, 7), ['wind_head', 'rose', 'wind', 'pressure', 'air', 'daylight', 'own_head']);
    assert.deepEqual(areas.rose.visible.when.map((/** @type {any} */ w) => [w.key, w.state, w.default]), [['local.wind_speed', true, false], ['local.wind_bearing', true, false]]);
    assert.deepEqual([areas.own_1, areas.own_8].map((a) => a.visible.when), [0, 7].map((above) => ({ key: 'local.entity.count', above, default: false })));
    // the rose: a week, read only while LOCAL shows, with a mark at the timeline's time
    const rose = card('wx_station_rose');
    assert.deepEqual([rose.chart_variant, rose.graph_span.map_range['3'], rose.graph_span.map_range.default, rose.cursor.offset.map_range.key], ['wind_rose', '168h', '1h', 'time.offset_h']);
    assert.deepEqual([card('wx_station_daylight_bar').chart_type, card('wx_station_daylight_bar').sources[0].attribute], ['rangeBar', 'sun']);
    // an entity of its own: a tap opens the deck with its line, the lit tile over it takes it out again, a hold opens the dialog
    const values = card('wx_station_own_2').tap_action.values;
    assert.deepEqual([values['deck.own.2'], values['drawer.place'], values['deck.view'], values['drawer.layers']], [true, true, 'charts', false]);
    assert.deepEqual([card('wx_station_own_2_on').tap_action, card('wx_station_own_2').hold_action], [{ action: 'set-state', key: 'deck.own.2', value: false }, { action: 'more-info' }]);
    // a reading's instrument does the same with its chart; the line on top is lit only on the tile whose chart shows
    // (review 2026-12-29: every tile was lit, and a tap on PRESSURE did nothing)
    assert.deepEqual([card('wx_station_pressure').tap_action.values['deck.pressure'], card('wx_station_pressure').tap_action.values['drawer.place'], card('wx_station_pressure_on').tap_action], [true, true, { action: 'set-state', key: 'deck.pressure', value: false }]);
    assert.deepEqual(card('wx_station_pressure_on_states').layout.areas.on.visible.when.map((/** @type {any} */ w) => w.key), ['deck.pressure', 'drawer.place', 'deck.view']);
    assert.deepEqual(card('wx_chart_pressure').view_layout.scroll_into_view.when.map((/** @type {any} */ w) => w.key).slice(0, 2), ['deck.focus', 'deck.pressure']);
    assert.deepEqual([card('wx_station_daylight').tap_action, card('wx_station_daylight_on')], [{ action: 'none' }, undefined]);
    const lines = ['wind', 'pressure', 'air', 'daylight', 'own_2'].map((name) => card(`wx_station_${name}`).style.border.color);
    assert.deepEqual([new Set(lines).size, lines.includes(card('wx_station_pressure_on').style.border.color)], [1, false]);
    const pane = card('wx_chart_own_2');
    assert.deepEqual([pane.sources.map((/** @type {any} */ x) => [x.entity_key, x.type]), pane.sync_group], [[['local.entity.2', 'auto']], 'wx_time']);
    assert.deepEqual(out.declaration.keys['deck.own.8'], { type: 'boolean', default: false, saved: false });
    // the sentence: at LOCAL alone, at now alone, where the place has one
    assert.deepEqual(cards.filter((c) => /_pcard_words_/.test(c.id ?? '')).length, 0, 'the cards on the map are in the globe card');
    const onMap = flat(card('wx_globe')?.points?.map((/** @type {any} */ p) => p.card?.card).filter(Boolean) ?? []);
    assert.deepEqual(onMap.filter((c) => /_pcard_words_/.test(c.id ?? '')).map((c) => c.id), ['wx_pcard_words_3_toronto', 'wx_pcard_words_3_yard']);
    assert.deepEqual(onMap.find((c) => c.id === 'wx_pcard_3_toronto').layout.areas.words.visible.when, [{ key: 'local.summary', state: true, default: false }, { key: 'time.offset_h', state: 0, default: true }]);
    assert.deepEqual(issues({ views: [out.view] }), []);
    // with a place typed in the console: its list stays as it was, and each kind has its own column
    const mixed = make({ places: [{ place: 'toronto' }, { ...PLACES[0], instruments: 'sensor.rain' }, PLACES[1]] });
    const inst = flat(mixed.view.cards).find((c) => c.id === 'wx_inst');
    assert.deepEqual(Object.keys(inst.layout.areas).sort(), ['s_own_home', 's_station']);
    assert.deepEqual(inst.layout.areas.s_station.visible.when.map((/** @type {any} */ w) => w.not_state), ['own_home', 'own_the_cottage']);
    assert.deepEqual(mixed.view.layout.areas.inst.visible.when.slice(1).map((/** @type {any} */ w) => w.not_state), ['own_the_cottage']);
    assert.deepEqual(issues({ views: [mixed.view] }), []);
    // no LOCAL level, no column (its own entities are still in the deck); a console of typed places has none of these keys
    assert.ok(!/_station|local\.sun/.test(JSON.stringify(make({ zoom: 'region' }).view)));
    assert.ok(!/_station|local\./.test(JSON.stringify(build({ places: PLACES, zoom: 'area' }).view)));
});

test('the rail counts the alerts in force: a row for each feed, over ALERTS; the events count in the marks drawer', () => {
    const areas = { alerts_canada: { name: 'Weather alerts, Canada', enabled: true }, alerts_norway: { name: 'Weather alerts, Norway', enabled: false } };
    const params = { console_id: 'wx', places: PLACES, zoom: 'area', alerts: 'enabled', lightning: 'blitzortung' };
    const { view } = starter.build(layoutStarterParams(starter, params), { areas });
    const cards = flat(view.cards), fill = cards.find((c) => c.id === 'wx_rail_fill');
    const rows = fill.cards.filter((c) => c.text?.count);
    assert.deepEqual(rows.map((c) => [c.text.label.content, says(c.text.count.content, { 'alert.feeds.alerts_canada.count': 3 })]), [
        ['CANADA', '3'], ['NORWAY', '-'], ['OTHER FEEDS', '-']]);
    // (the number is quiet while the feed's outlines are hidden, by its own switch or the one over every mark: one of the three texts shows)
    assert.deepEqual([rows[0].text.count.show.when, rows[0].text.count_hidden.show.when.map((w) => [w.key, w.state]), rows[0].text.count_unmarked.show.when.map((w) => [w.key, w.state])], [
        [{ key: 'alerts.alerts_canada.on', state: true, default: true }, { key: 'marks.on', state: true, default: true }],
        [['alerts.alerts_canada.on', false]], [['alerts.alerts_canada.on', true], ['marks.on', false]]]);
    assert.equal(cards.find((c) => c.id === 'wx_mark_events_blitzortung').text.label.content, 'LIGHTNING · {console:events.blitzortung.count}');
    // (a feed's row while it is switched on in LCARdS Config; the one for the others while any of theirs is in force)
    assert.deepEqual(fill.layout.areas, {
        n_alerts_canada: { visible: { when: { key: 'alert.feeds.alerts_canada.enabled', state: true, default: true } } },
        n_alerts_norway: { visible: { when: { key: 'alert.feeds.alerts_norway.enabled', state: true, default: false } } },
        n_enabled: { visible: { when: { key: 'alert.feeds.enabled.count', above: 0, default: false } } }
    });
    // a tap on a feed opens the list of that feed's alerts alone, and its row is outlined
    assert.deepEqual(rows[0].tap_action, { action: 'set-state', values: { 'drawer.alert': true, 'alert.feed': 'alerts_canada', 'alert.index': null } });
    assert.equal(rows[0].style.border.color.map_range.alerts_canada, 'theme:colors.card.buttonOn');
    assert.equal(rows[0].preset, 'outline');
    // ALERTS is every feed again, and so is the drawer closed; in the list ALL FEEDS is
    const tap = (id) => cards.find((c) => c.id === id).tap_action;
    assert.deepEqual([tap('wx_drawer_alert').values['alert.feed'], tap('wx_drawer_alert_close').values['alert.feed'], tap('wx_alert_feed_all').key], [null, null, 'alert.feed']);
    assert.deepEqual(Object.values(cards.find((c) => c.id === 'wx_alert_feed_name').text).slice(1).map((t) => [t.content, t.show.when.state]), [['CANADA', 'alerts_canada'], ['NORWAY', 'alerts_norway'], ['OTHER FEEDS', 'enabled']]);
    // the rail's buttons share its height: no block that only fills it
    const rail = cards.find((c) => c.id === 'wx_rail');
    assert.equal(cards.find((c) => c.id === 'wx_rail_rest'), undefined);
    assert.match(rail.layout['grid-template-rows'], /minmax\(48px, 1fr\).* minmax\(0, 2\.5fr\) /);
    assert.deepEqual(issues({ views: [view] }), []);
});

test('names on the map move apart; a map shows every name but that of the selected place while its card says it', () => {
    const { view } = build({ console_id: 'wx', places: PLACES, zoom: 'area' });
    const globe = flat(view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    const at = (id) => globe.points.find((p) => p.id === id);
    assert.deepEqual(['wx_place_home', 'wx_region_home', 'wx_area_home'].map((id) => at(id).overlap), ['spread', 'spread', 'spread']);
    const shown = (keys) => ['wx_region_home', 'wx_region_the_cottage'].map((id) => inScript(at(id).label, { 'cards.on': true, 'drawer.place': false, 'names.on': false, ...keys }));
    // (a fresh display has no selected place yet: the resting one)
    assert.deepEqual([shown({}), shown({ place: 'the_cottage' }), shown({ 'cards.on': false })], [['', 'THE COTTAGE'], ['HOME', ''], ['HOME', 'THE COTTAGE']]);
});

test('the words on a block take the text colour the theme gives with the block\'s, in every state of it', () => {
  const made = build({ lat: 48, lon: 11, layers: ['clouds'], place_cards: true, alerts: 'canada', layout: 'wide' });
  const text = JSON.stringify(made.view);
  for (const partner of ['--lcars-ui-secondary-text', '--lcars-ui-tertiary-text', '--lcars-card-top-text']) assert.ok(text.includes(partner), partner);
  assert.ok(!text.includes('card-button-off') && !text.includes('buttonOff'), 'no colour only some themes have');
});

test('no unseen pane takes a tap: where every area of a layout opens and closes, each of its cards stands in one that does', () => {
  const made = build({ console_id: 'wx', places: PLACES, layers: ['clouds', 'radar_north_america'], alerts: 'canada' });
  let looked = 0;
  for (const layout of flat(made.view.cards).filter((c) => c.type === 'custom:lcards-layout-card')) {
    const named = [...new Set(String(layout.layout?.['grid-template-areas'] ?? '').match(/[a-z_][\w-]*/gi) ?? [])];
    const areas = layout.layout?.areas ?? {};
    if (!named.length || !named.every((a) => areas[a]?.visible)) continue;
    looked++;
    for (const card of layout.cards) assert.ok(areas[card.view_layout?.['grid-area']]?.visible, `${layout.id}: ${card.id} never closes`);
  }
  assert.ok(looked >= 3, `only ${looked} layouts looked at`);
});

test('the globe holds the camera outside itself and near; the maps are not held by it', () => {
  const { views, limits } = flat(build({ console_id: 'wx', places: PLACES, zoom: 'local' }).view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').camera;
  assert.equal(limits, undefined);
  for (const view of [views.orbit, views.close]) {
    // (the globe's radius is 20: the camera is never inside it, wherever its target is moved to)
    assert.ok(view.limits.distance[0] - view.limits.target.radius > 20 && view.distance > view.limits.distance[0] && view.distance < view.limits.distance[1]);
    // (the globe is not moved aside: it turns round its centre)
    assert.deepEqual(view.limits.target, { center: [0, 0, 0], radius: 0 });
  }
  const maps = Object.keys(views).filter((v) => views[v].drag === 'pan' && v !== 'north');
  assert.ok(maps.length >= 2, `maps: ${maps}`);
  for (const view of maps) assert.equal(views[view].limits, undefined, view);
});

test('a console id that is not one builds nothing: it never becomes the console `weather`', () => {
    for (const bad of ['Walk C!', 'Weather', 'a b', 'x'.repeat(33)]) {
        assert.match(consoleIdProblem(bad), /cannot be a console id/);
        assert.throws(() => build({ console_id: bad, places: PLACES }), /cannot be a console id/, bad);
    }
    for (const good of ['weather', 'walk_c', 'a-1', '', undefined]) assert.equal(consoleIdProblem(good), '');
    assert.equal(build({ console_id: '', places: PLACES }).console, 'weather');
    assert.equal(starter.params.find((p) => p.key === 'console_id').problem, consoleIdProblem, 'the Studio asks the same rule');
});

test('the deck lists a place\'s own entities under its readings, at every level: a tap puts one in the charts', () => {
    const context = { catalogue, places: [{ id: 'toronto', name: 'Toronto', weather: 'weather.toronto', sources: 2 }] };
    const make = (typed = {}) => starter.build(layoutStarterParams(starter, { console_id: 'wx', places: [{ place: 'toronto' }], readings: 'temperature, wind, humidity', ...typed }, context), context);
    for (const zoom of ['area', 'none']) {
        const out = make({ zoom });
        const cards = flat(out.view.cards), views = cards.find((c) => c.id === 'wx_reading_views');
        const charts = views.cards.find((c) => c.id === 'wx_readings');
        assert.deepEqual(charts.layout['grid-template-areas'].split('\n').at(-1), '"own own"', 'the last row, under the readings');
        assert.match(charts.layout['grid-template-rows'], / auto$/);
        const tiles = charts.cards.at(-1);
        assert.equal(tiles.id, 'wx_own_tiles');
        assert.equal(tiles.cards.length, 8);
        assert.deepEqual(tiles.layout.areas.own_3, { visible: { when: { key: 'local.entity.count', above: 2, default: false } } });
        assert.deepEqual([tiles.cards[2].entity_key, tiles.cards[2].tap_action, tiles.cards[2].hold_action], ['local.entity.3', { action: 'set-state', key: 'deck.own.3', toggle: true, default: false }, { action: 'more-info' }]);
        // the key it writes is declared, and is the one its pane opens on
        assert.deepEqual(out.declaration.keys['deck.own.3'], { type: 'boolean', default: false, saved: false });
        assert.equal(cards.find((c) => c.id === 'wx_panes').layout.areas.own_3.visible.when[0].key, 'deck.own.3');
        // the other views have no charts to put them in
        for (const c of views.cards) if (c !== charts) assert.ok(!/own_tiles|"own own"/.test(JSON.stringify(c)), c.id);
        assert.deepEqual(issues({ views: [out.view] }), []);
    }
    // a console of typed places has none
    assert.ok(!/own_tiles|deck\.own/.test(JSON.stringify(build({ places: PLACES }))));
});

test('the places a starter offers: how many sources, and whose weather a place without any shows', () => {
    const service = {
        places: [{ id: 'home', name: 'Home' }, { id: 'jay', name: 'Jay' }],
        resolve: (id) => (id === 'home' ? { sources: [{ weather: 'weather.home' }, { weather: '' }] } : { sources: [] }),
        near: (id) => (id === 'jay' ? { id: 'home', name: 'Home', distance: 3 } : null),
    };
    assert.deepEqual(knownPlaces(service), [{ id: 'home', name: 'Home', weather: 'weather.home', sources: 2 }, { id: 'jay', name: 'Jay', weather: '', sources: 0, near: 'Home' }]);
});

test('the place deck asks which views, in which order, and how many days ahead', () => {
    const known = [{ id: 'toronto', name: 'Toronto', weather: 'weather.toronto', sources: 2 }];
    const context = { catalogue, places: known };
    const made = (typed = {}) => { const out = starter.build(layoutStarterParams(starter, { console_id: 'wx', places: [{ place: 'toronto' }], ...typed }, context), context); return { out, cards: flat(out.view.cards) }; };
    assert.deepEqual([consoleViews(undefined), consoleViews('sky, forecast, nonsense, sky'), consoleViews([]), consoleViews(['charts'])], [['forecast', 'charts', 'history', 'compare', 'sky'], ['sky', 'forecast'], ['forecast', 'charts', 'history', 'compare', 'sky'], ['charts']]);
    assert.deepEqual([undefined, '', 5, '3', 0, 40, 'x'].map(consoleDays), [8, 8, 5, 3, 8, 14, 8]);
    // as it was: five views, FORECAST first, eight days
    const all = made();
    assert.deepEqual(all.cards.filter((c) => /^wx_view_/.test(c.id)).map((c) => c.id), ['forecast', 'charts', 'history', 'compare', 'sky'].map((v) => `wx_view_${v}`));
    assert.deepEqual([all.out.declaration.keys['deck.view'].default, all.cards.find((c) => c.id === 'wx_days').days], ['forecast', 8]);
    // two views, SKY first: it is the one a display opens on, in the buttons, the declaration and every area that follows the view
    const two = made({ views: ['sky', 'forecast'], forecast_days: 5 });
    assert.deepEqual(two.cards.filter((c) => /^wx_view_/.test(c.id)).map((c) => c.id), ['wx_view_sky', 'wx_view_forecast']);
    assert.deepEqual([two.out.declaration.keys['deck.view'].default, two.cards.find((c) => c.id === 'wx_days').days], ['sky', 5]);
    assert.equal(two.cards.find((c) => c.id === 'wx_views').layout['grid-template-columns'], 'repeat(2, minmax(0, 1fr))');
    const lit = two.cards.find((c) => c.id === 'wx_view_sky').style.border.color.map_range;
    assert.deepEqual([Object.keys(lit).filter((k) => !['key', 'default'].includes(k)), lit.default === lit.sky], [['sky', 'forecast'], true]);
    // (no CHARTS among them: a reading's tile opens the first view, not one without a button)
    assert.equal(two.cards.find((c) => c.id === 'wx_sky_wind').tap_action.values['deck.view'], 'sky');
    assert.deepEqual(issues({ views: [two.out.view] }), []);
    // the questions are in the deck's section, which says where the cards' own settings are
    assert.deepEqual(starter.params.filter((p) => p.group === 'deck').map((p) => [p.key, p.type]), [['views', 'choices'], ['forecast_days', 'number'], ['readings', 'choices']]);
    assert.match(starter.groups.find((g) => g.id === 'deck').note, /FORECAST and SKY/);
});

test('how the pieces come on: a set in one answer, or piece by piece, each piece in a layout of its own', () => {
    const flat = (/** @type {any[]} */ cards) => cards.flatMap((/** @type {any} */ c) => [c, ...(Array.isArray(c.cards) ? flat(c.cards) : [])]);
    const made = (typed = {}) => { const out = starter.build(layoutStarterParams(starter, { console_id: 'wx', ...typed }), { catalogue }); return { out, cards: flat(out.view.cards) }; };
    const layoutOf = (/** @type {any} */ m, /** @type {string} */ cardId) => m.cards.find((c) => c.id === cardId).layout;
    const cell = (/** @type {any} */ m, /** @type {string} */ cardId) => m.cards.find((c) => c.id === cardId).view_layout?.entrance;
    const place = { places: [{ latitude: 43.7, longitude: -79.4, name: 'Toronto', weather: 'weather.toronto' }], alerts: 'alerts_canada' };
    assert.deepEqual(starter.params.filter((p) => p.group === 'movement').map((p) => [p.key, p.type, p.default]), [['entrances', 'text', 'powering_up'], ['entrance_pieces', 'entrances', {}]]);
    assert.deepEqual(starter.params.find((p) => p.key === 'entrance_pieces').when, { key: 'entrances', equals: 'own' });
    // (the effects by the names the Layout Studio's own Entrance section has for them)
    assert.deepEqual(starter.params.find((p) => p.key === 'entrance_pieces').effects.map((e) => e.label), ['None', 'Fade', 'Slide', 'Grow', 'Flicker', 'Power surge', 'Glitch', 'CRT power on']);
    // Powering up, a new console's answer: the large parts fade in one piece, the buttons come on one after another
    const up = made(place);
    assert.deepEqual(layoutOf(up, 'wx_header').entrance, { preset: 'fade', order: 'reading', step: 0 });
    assert.equal(layoutOf(up, 'wx_rail').entrance.preset, 'crt');
    assert.ok(layoutOf(up, 'wx_rail').entrance.step >= 4 && layoutOf(up, 'wx_rail').entrance.step <= 30);
    assert.deepEqual([layoutOf(up, 'wx_transport').entrance.preset, cell(up, 'wx_transport'), cell(up, 'wx_timeline')], ['crt', { order: 2 }, { order: 1 }]);
    assert.equal(layoutOf(up, 'wx_time').entrance.preset, 'fade');
    for (const tiles of ['wx_readings', 'wx_day_tiles', 'wx_picks', 'wx_sky_tiles', 'wx_strip', 'wx_views']) assert.equal(layoutOf(up, tiles).entrance.preset, 'crt', tiles);
    // (a view of the deck is there at once and its large part comes on in one piece; a layout that does not glide plays for its own areas)
    assert.deepEqual([layoutOf(up, 'wx_charts').glide_changes, layoutOf(up, 'wx_reading_views').glide_changes, layoutOf(up, 'wx_charts').entrance], [false, false, { preset: 'fade', order: 'reading', step: 0 }]);
    // (a drawer slides open and its rows switch on; in Quiet they are simply there)
    for (const drawer of ['wx_layers', 'wx_marks', 'wx_alert_list']) assert.equal(layoutOf(up, drawer).entrance.preset, 'crt', drawer);
    // the console opening: the view's own entrance gives the pieces their turn, the large parts first; every other cell is simply there
    const view = up.out.view.layout;
    assert.deepEqual(view.entrance, { preset: 'fade', order: 'reading', step: 90 });
    assert.deepEqual(['header', 'globe', 'time', 'rail'].map((a) => view.areas[a].entrance), [{ order: 1 }, { order: 2 }, { order: 3 }, { order: 4 }]);
    for (const a of ['layers', 'marks', 'deck', 'alert']) assert.deepEqual(view.areas[a].entrance, { skip: true }, a);
    assert.equal(view.areas.layers.visible.when.key, 'drawer.layers');
    assert.deepEqual(up.out.card.layout.entrance, view.entrance);
    // None: nothing moves in, and a view of the deck glides open as the drawers do
    const none = made({ ...place, entrances: 'none' });
    assert.deepEqual([none.out.view.layout.entrance, layoutOf(none, 'wx_rail').entrance, layoutOf(none, 'wx_charts').entrance, layoutOf(none, 'wx_charts').glide_changes, none.out.view.layout.areas.layers.entrance], [undefined, undefined, undefined, undefined, undefined]);
    // Quiet: everything fades, each piece in one
    const quiet = made({ ...place, entrances: 'quiet' });
    for (const piece of ['wx_header', 'wx_rail', 'wx_transport', 'wx_strip', 'wx_day_tiles', 'wx_charts']) assert.deepEqual(layoutOf(quiet, piece).entrance, { preset: 'fade', order: 'reading', step: 0 }, piece);
    for (const drawer of ['wx_layers', 'wx_marks', 'wx_alert_list']) assert.equal(layoutOf(quiet, drawer).entrance, undefined, drawer);
    // Your own: piece by piece; a piece that is not named is simply there, and an effect the layout does not have is none
    const own = made({ ...place, entrances: 'own', entrance_pieces: { map: 'scale', layers: 'crt', alerts: 'glitch', deck_large: 'sparkle' } });
    assert.deepEqual([own.out.view.layout.entrance.preset, own.out.view.layout.areas.globe.entrance, own.out.view.layout.areas.header.entrance, own.out.view.layout.areas.rail.entrance], ['scale', { order: 2 }, { skip: true }, { skip: true }]);
    assert.deepEqual([layoutOf(own, 'wx_layers').entrance.preset, layoutOf(own, 'wx_alert_list').entrance.preset, layoutOf(own, 'wx_rail').entrance, layoutOf(own, 'wx_charts').entrance], ['crt', 'glitch', undefined, undefined]);
    // (a drawer with many rows has them all started within half a second)
    assert.ok(layoutOf(own, 'wx_layers').entrance.step * new Set(own.cards.find((c) => c.id === 'wx_layers').cards.map((c) => c.view_layout['grid-area'])).size <= 700);
    // "Your own" starts from the set the console had; answers of its own stay
    assert.deepEqual(starter.answered('entrances', 'own', { entrances: 'quiet' }).entrance_pieces.rail, 'fade');
    assert.deepEqual(starter.answered('entrances', 'own', { entrances: 'powering_up', entrance_pieces: {} }).entrance_pieces.rail, 'crt');
    assert.deepEqual(starter.answered('entrances', 'own', { entrances: 'quiet', entrance_pieces: { rail: 'slide' } }), {});
    assert.deepEqual(starter.answered('entrances', 'quiet', { entrances: 'own' }), {});
    // the pieces a console has: all eleven here; none of the deck's without a place
    assert.deepEqual(starter.pieces(up.out.view).map((p) => p.id), ['header', 'rail', 'map', 'timeline', 'timeline_buttons', 'layers', 'marks', 'alerts', 'deck_top', 'deck_tiles', 'deck_large']);
    assert.ok(!starter.pieces(made({ places: [] }).out.view).some((p) => p.group === 'deck'));
    for (const m of [up, none, quiet, own]) assert.deepEqual(issues({ views: [m.out.view] }), []);
});

test('a layout remembers the starter it was made with and its answers', () => {
    const known = [{ id: 'toronto', name: 'Toronto', weather: 'weather.toronto', sources: 2 }];
    const context = { catalogue, places: known };
    const answers = layoutStarterParams(starter, { console_id: 'wx', places: [{ place: 'toronto' }], forecast_days: 5 }, context);
    const built = starter.build(answers, context);
    for (const target of /** @type {const} */ (['card', 'view'])) {
        const config = applyLayoutStarter({ type: `custom:lcards-layout-${target}`, title: 'Weather', starter: { id: 'old' } }, built, target, { id: starter.id, version: starter.version, answers });
        assert.deepEqual([config.starter.id, config.starter.version, config.starter.answers.forecast_days, config.title], ['weather_console', 1, 5, 'Weather']);
        // (a copy: a later answer does not change what the layout holds)
        assert.notEqual(config.starter.answers, answers);
        assert.deepEqual(issues(target === 'view' ? { views: [config] } : config), [], `${target}: the checker knows the key`);
        // opened again: the starter, and the answers as they were given
        const made = layoutMadeWith(JSON.parse(JSON.stringify(config)));
        assert.deepEqual([made?.starter.id, made?.answers], ['weather_console', JSON.parse(JSON.stringify(answers))]);
    }
    // a layout no starter made, or one whose starter is gone, has nothing to show again
    assert.deepEqual([layoutMadeWith({ cards: [] }), layoutMadeWith({ starter: { id: 'gone', answers: {} } }), layoutMadeWith(null)], [null, null, null]);
    assert.deepEqual(layoutMadeWith({ starter: { id: 'weather_console' } })?.answers, {});
    // a card built without the starter's name keeps no `starter`
    assert.equal('starter' in applyLayoutStarter({ starter: { id: 'weather_console' } }, built, 'card'), false);
});

test('a layout a starter made says whether it was changed since (starter.built)', () => {
    const context = { catalogue, places: [{ id: 'toronto', name: 'Toronto', weather: 'weather.toronto', sources: 2 }] };
    const answers = layoutStarterParams(starter, { console_id: 'wx', places: [{ place: 'toronto' }] }, context);
    const built = starter.build(answers, context);
    for (const target of /** @type {const} */ (['card', 'view'])) {
        const config = applyLayoutStarter({ type: `custom:lcards-layout-${target}`, title: 'Weather' }, built, target, { id: starter.id, version: starter.version, answers });
        // one short mark, and the checker knows it
        assert.match(config.starter.built, /^[a-z0-9]{1,16}$/);
        assert.deepEqual(issues(target === 'view' ? { views: [config] } : config), []);
        // as built, and as a dashboard gives it back: saved and read again, its keys in another order
        const saved = JSON.parse(JSON.stringify(config));
        const turned = (/** @type {any} */ v) => (Array.isArray(v) ? v.map(turned) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, turned(x)])) : v);
        assert.deepEqual([layoutChangedSince(config), layoutChangedSince(saved), layoutChangedSince(turned(saved))], [false, false, false], target);
        // what the starter does not write is not in the mark: the title, the path, the answers themselves
        assert.equal(layoutChangedSince({ ...saved, title: 'Other', path: 'wx', starter: { ...saved.starter, answers: {} } }), false);
        // a card changed, a card added, a card taken out, the grid changed, the cards in another order: each is a change
        const firstChanged = { ...saved, cards: [{ ...saved.cards[0], id: 'mine' }, ...saved.cards.slice(1)] };
        const changes = [firstChanged, { ...saved, cards: [...saved.cards, { type: 'custom:lcards-button' }] }, { ...saved, cards: saved.cards.slice(1) },
            { ...saved, layout: { ...saved.layout, 'grid-gap': '31px' } }, { ...saved, cards: [...saved.cards].reverse() }];
        assert.deepEqual(changes.map(layoutChangedSince), changes.map(() => true), target);
        // a change deep in a card of a card
        const deep = JSON.parse(JSON.stringify(saved)), inner = flat(deep.cards).find((c) => c.type === 'custom:lcards-button' && c.text);
        inner.text = { ...inner.text, mine: { content: 'X' } };
        assert.equal(layoutChangedSince(deep), true);
        // built again from the same answers: the same mark; from another answer: another
        const again = applyLayoutStarter(deep, built, target, { id: starter.id, version: starter.version, answers });
        assert.deepEqual([again.starter.built, layoutChangedSince(again)], [config.starter.built, false]);
        const other = layoutStarterParams(starter, { console_id: 'wx', places: [{ place: 'toronto' }], forecast_days: 5 }, context);
        assert.notEqual(applyLayoutStarter(deep, starter.build(other, context), target, { id: starter.id, answers: other }).starter.built, config.starter.built);
    }
    // without a mark nothing can be said: a layout no starter made, one made before the mark, a mark that is no text
    assert.deepEqual([layoutChangedSince(null), layoutChangedSince({ cards: [] }), layoutChangedSince({ starter: { id: 'weather_console', answers: {} }, cards: [] }), layoutChangedSince({ starter: { built: 7 } })], [null, null, null, null]);
    assert.equal(layoutMark({ cards: [], layout: {} }), layoutMark({ layout: {}, cards: [], title: 'x' }));
});
