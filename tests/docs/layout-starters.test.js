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
import { consoleLayers, consoleDeclaration, consolePlaces, NO_WEATHER } from '../../src/core/layout-starters/console-weather.js';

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
        for (const p of s.params) assert.ok(['text', 'number', 'entity', 'layers', 'places'].includes(p.type), `${s.id}.${p.key}: a type the Studio has a field for`);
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

/** Three places: an entity with weather, typed coordinates with weather, an entity without */
const PLACES = [
    { entity: 'zone.home', name: 'Home', weather: 'weather.home' },
    { latitude: 45.3, longitude: -79.9, name: 'The Cottage', weather: 'weather.cottage' },
    { entity: 'person.jay', name: '', weather: '' },
];

test('places: an entity or typed coordinates, a name, a weather entity; ids from the names, unique', () => {
    assert.deepEqual(consolePlaces(PLACES), [
        { id: 'home', name: 'Home', entity: 'zone.home', latitude: null, longitude: null, weather: 'weather.home' },
        { id: 'the_cottage', name: 'The Cottage', entity: '', latitude: 45.3, longitude: -79.9, weather: 'weather.cottage' },
        { id: 'jay', name: 'jay', entity: 'person.jay', latitude: null, longitude: null, weather: '' },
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

test('a reticle for each place: a tap selects it in one write, and the panel follows the key', () => {
    // (the globe alone: zoom levels have a test of their own)
    const out = build({ console_id: 'wx', places: PLACES, zoom: 'none' });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.deepEqual(globe.points.map((p) => [p.id, p.label, p.marker]), [['wx_place_home', 'HOME', 'reticle'], ['wx_place_the_cottage', 'THE COTTAGE', 'reticle'], ['wx_place_jay', 'JAY', 'reticle']]);
    // an entity's reticle follows the entity; typed coordinates stand still
    assert.deepEqual([globe.points[0].latlon, globe.points[0].entity], [{ entity: 'zone.home' }, 'zone.home']);
    assert.deepEqual([globe.points[1].latlon, globe.points[1].entity], [[45.3, -79.9], undefined]);
    assert.deepEqual(globe.points.map((p) => p.tap_action), [
        { action: 'set-state', values: { place: 'home', 'place.weather': 'weather.home', 'place.name': 'HOME' } },
        { action: 'set-state', values: { place: 'the_cottage', 'place.weather': 'weather.cottage', 'place.name': 'THE COTTAGE' } },
        // no weather entity: a word that is not an entity id (null would return the key to the first place's)
        { action: 'set-state', values: { place: 'jay', 'place.weather': NO_WEATHER, 'place.name': 'JAY' } },
    ]);
    // the selected one stands out (the declaration selects the first on a fresh display)
    assert.deepEqual(globe.points.map((p) => p.opacity), [
        { map_range: { key: 'place', home: 1, default: 0.45 } },
        { map_range: { key: 'place', the_cottage: 1, default: 0.45 } },
        { map_range: { key: 'place', jay: 1, default: 0.45 } },
    ]);
    assert.deepEqual([out.declaration.keys.place, out.declaration.keys['place.weather'], out.declaration.keys['place.name']],
        [{ type: 'string', default: 'home' }, { type: 'string', default: 'weather.home' }, { type: 'string', default: 'HOME' }]);
    // the panel: four readouts on the key, none with an entity of its own; the title reads the name
    const readouts = cards.filter((c) => c.entity_key);
    assert.deepEqual(readouts.filter((c) => c.preset === 'text-only' && c.id !== 'wx_place_status').map((c) => [c.entity_key, c.entity, c.console]), Array(4).fill(['place.weather', undefined, 'wx']));
    // away from now they read the forecast for the timeline's hour (whole hours, no glide)
    for (const c of readouts) assert.deepEqual(c.forecast, { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } });
    // the forecast chart follows the selected place too
    const chart = cards.find((c) => c.type === 'custom:lcards-chart');
    assert.deepEqual(chart.sources, [{ entity_key: 'place.weather', forecast: { type: 'hourly' }, attribute: 'temperature', name: 'Temperature' }]);
    assert.deepEqual([chart.console, chart.graph_span, chart.span], ['wx', '48h', { start: 'hour' }]);
    assert.equal(cards.find((c) => c.id === 'wx_place').text.value.content, '{console:place.name}');
    const status = cards.find((c) => c.id === 'wx_place_status');
    assert.deepEqual(status.text.none.show, { when: { key: 'place.weather', state: NO_WEATHER, default: false } });
    assert.match(status.text.forecast.content, /NO FORECAST FOR THIS TIME/);
    assert.deepEqual([status.entity_key, !!status.forecast], ['place.weather', true]);
    assert.deepEqual(issues({ views: [out.view] }), []);
});

test('zoom levels: buttons under the globe, a regional map and a street map of the selected place on one key', () => {
    const out = build({ console_id: 'wx', places: PLACES });
    const cards = flat(out.view.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // three buttons write the level; the camera's view follows it
    const row = out.view.cards.find((c) => c.id === 'wx_levels');
    assert.deepEqual(row.cards.map((c) => [c.text.label.content, c.tap_action]), [
        ['ORBIT', { action: 'set-state', key: 'view.level', value: 0 }],
        ['REGION', { action: 'set-state', key: 'view.level', value: 1 }],
        ['LOCAL', { action: 'set-state', key: 'view.level', value: 2 }]
    ]);
    assert.equal(row.view_layout['grid-area'], 'levels');
    assert.match(out.view.layout['grid-template-areas'], /"layers levels local"/);
    assert.deepEqual(globe.camera.view, { key: 'view.level', views: ['orbit', 'region', 'local'] });
    assert.deepEqual(Object.keys(globe.camera.views), ['orbit', 'region', 'local', 'close']);
    // the level opens on the globe and is not saved; the maps centre on the first place's point
    assert.deepEqual(out.declaration.keys['view.level'], { type: 'number', default: 0, saved: false });
    assert.deepEqual(out.declaration.keys['place.point'], { type: 'string', default: 'wx_place_home' });
    // the globe fades out as the regional map fades in; the street map takes over from that
    const [earth, region, streets] = globe.objects;
    assert.deepEqual(earth.opacity, { map_range: { key: 'view.level', input: [0, 1], output: [1, 0], default: 1 } });
    assert.deepEqual([region.type, region.latlon, region.endless, region.detail], ['map', { point_key: 'place.point', point: 'wx_place_home' }, true, 'medium']);
    assert.deepEqual(region.opacity, { map_range: { key: 'view.level', input: [1, 2], output: [1, 0], zero: 0, default: 0 } });
    assert.deepEqual([streets.type, streets.render, streets.latlon], ['map', 'streets', { point_key: 'place.point', point: 'wx_place_home' }]);
    assert.deepEqual(streets.opacity, { map_range: { key: 'view.level', input: [1, 2], output: [0, 1], default: 0 } });
    // the weather is on the regional map too, on the same keys as the globe's (clouds are not lit there: a map has no night side)
    assert.deepEqual(region.layers.map((l) => [l.id, l.opacity, l.visible]), earth.layers.map((l) => [l.id, l.opacity, l.visible]));
    assert.ok(earth.layers.some((l) => l.lit) && !region.layers.some((l) => l.lit));
    assert.equal(streets.layers, undefined);
    // each place stands on the globe and on both maps, each reticle while its own level shows; a tap also names the point
    assert.deepEqual(globe.points.filter((p) => p.label === 'HOME').map((p) => [p.id, p.object, p.visible.when, p.zone_radius]), [
        ['wx_place_home', 'wx_earth', { key: 'view.level', below: 0.5, default: true }, undefined],
        ['wx_region_home', 'wx_region', { key: 'view.level', above: 0.5, below: 1.5, default: false }, undefined],
        // (home is a zone: its radius is drawn on the street map)
        ['wx_street_home', 'wx_streets', { key: 'view.level', above: 1.5, default: false }, true]
    ]);
    assert.equal(globe.points.find((p) => p.id === 'wx_street_the_cottage').zone_radius, undefined);
    for (const p of globe.points.filter((x) => x.label === 'THE COTTAGE')) assert.equal(p.tap_action.values['place.point'], 'wx_place_the_cottage');
    assert.deepEqual(issues({ views: [out.view] }), []);

    // orbit and region only: two buttons, no street map, the regional map simply fades in
    const two = build({ console_id: 'wx', places: PLACES, zoom: 'region', detail: 'high' });
    const twoGlobe = flat(two.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.deepEqual(two.view.cards.find((c) => c.id === 'wx_levels').cards.map((c) => c.text.label.content), ['ORBIT', 'REGION']);
    assert.deepEqual(twoGlobe.objects.map((o) => [o.type, o.render]), [['sphere', undefined], ['map', undefined]]);
    assert.equal(twoGlobe.objects[1].detail, 'high');
    assert.deepEqual(twoGlobe.objects[1].opacity, { map_range: { key: 'view.level', input: [0, 1], output: [0, 1], default: 0 } });
    assert.deepEqual(twoGlobe.camera.view.views, ['orbit', 'region']);
    assert.deepEqual(issues({ views: [two.view] }), []);

    // the globe alone: no buttons, no maps, no level key, the layout as it was
    const none = build({ console_id: 'wx', places: PLACES, zoom: 'none' });
    const noneGlobe = flat(none.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card');
    assert.equal(none.view.cards.find((c) => c.id === 'wx_levels'), undefined);
    assert.deepEqual(noneGlobe.objects.map((o) => o.type), ['sphere']);
    assert.equal(noneGlobe.camera.view, 'orbit');
    assert.equal(none.declaration.keys['view.level'], undefined);
    assert.doesNotMatch(none.view.layout['grid-template-areas'], /levels/);

    // an installation without the map tiles integration answers the globe alone; one with it, all three
    assert.equal(starter.defaults({ hass: { config: { components: ['weather'] }, states: {} } }).zoom, 'none');
    assert.equal(starter.defaults({ hass: { config: { components: ['map_tiles'] }, states: {} } }).zoom, undefined);
    // the phone arrangement has the buttons under the globe as well
    assert.match(build({ arrangement: 'phone', places: PLACES }).view.layout['grid-template-areas'], /"globe"\n"levels"\n"time"/);
});

test('one place: a reticle with nothing to choose; no place has weather: no readouts', () => {
    const one = build({ places: [{ entity: 'zone.home', name: 'Home', weather: 'weather.home' }] });
    const point = flat(one.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').points[0];
    assert.equal(point.tap_action, undefined);
    assert.equal(point.opacity, undefined);
    assert.equal(flat(one.view.cards).filter((c) => c.entity_key && c.preset === 'text-only' && !/_status$/.test(c.id)).length, 4);
    const dry = build({ places: [{ latitude: 10, longitude: 20, name: 'Buoy' }] });
    assert.deepEqual(flat(dry.view.cards).filter((c) => c.entity_key).map((c) => c.id), ['weather_place_status']);
    assert.equal(flat(dry.view.cards).some((c) => c.type === 'custom:lcards-chart'), false);
    assert.equal(dry.declaration.keys['place.weather'].default, NO_WEATHER);
    assert.equal(flat(dry.view.cards).find((c) => /_place_status$/.test(c.id)).text.none.show.when.default, true);
    assert.deepEqual(issues({ views: [dry.view] }), []);
});

for (const arrangement of ['tablet', 'desktop', 'phone']) {
    test(`${arrangement}: the view and the card are clean in the config checker`, () => {
        const out = build({ arrangement, places: PLACES, longitude: -79.4, latitude: 43.7 });
        assert.deepEqual(issues({ views: [out.view] }), []);
        assert.deepEqual(issues(out.card), []);
        assert.equal(out.view.type, 'custom:lcards-layout-view');
        // every area the cards name is in the grid
        const areas = new Set(out.view.layout['grid-template-areas'].match(/[a-z]+/g));
        for (const c of out.view.cards) assert.ok(areas.has(c.view_layout['grid-area']), c.view_layout['grid-area']);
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
    assert.equal(globe.camera.buttons.time, false, 'the timeline is the time control');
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
    // with no place the local column is empty and the console still builds
    const bare = build({ places: [], layers: '' });
    assert.equal(flat(bare.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').points, undefined);
    assert.deepEqual(flat(bare.view.cards).filter((c) => c.entity_key), []);
    assert.deepEqual(issues({ views: [bare.view] }), []);
    assert.equal(flat(bare.view.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').objects[0].layers.length, 0);
});
