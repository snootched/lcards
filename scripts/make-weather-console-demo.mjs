#!/usr/bin/env node
/**
 * make-weather-console-demo.mjs: writes demo/views/weather-console.yaml, the
 * weather console exactly as the layout starter generates it
 * (src/core/layout-starters/console-weather.js), so the demo stays in step
 * with the starter, facing North America (where the radar
 * layer has data), three places at typed coordinates with no weather entity
 * (demo views use only the test helpers): a tap on a reticle selects its place.
 * It also writes demo/consoles/weather_console.yaml, the console's declaration
 * (its scope and every key with its default): npm run demo:push sends it, as the
 * Layout Studio does when a starter is saved. Without it a display that opens the
 * view for the first time has no selected place's weather entity. A second view and
 * declaration (weather-console-next, weather_places) are the same console on the
 * places of LCARdS Config.
 *
 *   node scripts/make-weather-console-demo.mjs          # write the view
 *   node scripts/make-weather-console-demo.mjs --check  # exit 1 when the file is stale
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { layoutStarterById, layoutStarterParams, layoutMark } from '../src/core/layout-starters/index.js';

const file = (/** @type {string} */ path) => fileURLToPath(new URL(`../demo/${path}`, import.meta.url));
const raw = JSON.parse(readFileSync(new URL('../custom_components/lcards/weather_layers/catalogue.json', import.meta.url), 'utf8'));
// the catalogue as the weather layer service gives it
const catalogue = { layers: Object.fromEntries(Object.entries(raw.layers).map(([id, l]) => [id, { ...l, sources: l.sources ?? [l], source: (l.sources ?? [l])[0].source }])) };

// the area feeds as the integration lists them: Canada's switched on, any other built-in one off (its row shows once it is on)
const areas = Object.fromEntries(Object.entries(raw.areas).map(([id, f]) => [id, { ...f, credit: raw.sources?.[f.source], enabled: id === 'alerts_canada' || id === 'alerts_germany' }]));

const starter = /** @type {any} */ (layoutStarterById('weather_console'));
/** What both consoles ask for */
const COMMON = { longitude: -100, latitude: 40, zoom: 'area', alerts: 'enabled', lightning: 'lcards_demo_lightning, blitzortung', trackers: 'device_tracker.lcards_demo_shuttle, device_tracker.lcards_demo_away_team, device_tracker.lcards_demo_runabout' };
// (this one with the rows of its drawers coming on too, piece by piece, to look at beside the other two, which power up as a new console does: Q172, 2027-01-01)
const typed = starter.build(layoutStarterParams(starter, { console_id: 'weather_console', ...COMMON, entrances: 'own', entrance_pieces: { header: 'fade', rail: 'crt', map: 'fade', timeline: 'fade', timeline_buttons: 'crt', layers: 'crt', marks: 'crt', alerts: 'crt', deck_top: 'crt', deck_tiles: 'crt', deck_large: 'fade' },
    // (the local level: home's zone on the street map, and test helpers as two places' own instruments: three in Toronto, two in Vancouver, none in Halifax)
    // (every reading the starter offers, so the deck has its groups: temperature with feels like and dew point, wind with gusts, humidity with cloud)
    readings: 'temperature, feels_like, dew_point, precipitation_chance, precipitation, wind, gusts, humidity, cloud, pressure, uv',
    zones: 'zone.home', // (two places have a weather entity, so the readouts and the forecast chart with its cursor show; on an
    // instance without these entities they read as unavailable. Halifax has none: NO WEATHER ENTITY FOR THIS PLACE)
    places: [{ latitude: 43.7, longitude: -79.4, name: 'Toronto', weather: 'weather.toronto', instruments: ['input_number.lcards_test_temperature', 'input_number.lcards_test_humidity', 'input_number.lcards_test_power'] }, { latitude: 49.3, longitude: -123.1, name: 'Vancouver', weather: 'weather.engineering_vancouver_forecast', instruments: ['input_number.lcards_test_shields', 'input_number.lcards_test_warp_factor'] }, { latitude: 44.6, longitude: -63.6, name: 'Halifax' }] }), { catalogue, areas });
// The same console on the places of LCARdS Config > Weather > Places, as they are set up on the maintainer's
// Home Assistant: every reading, chart and instrument comes from what each place links (nothing is typed here
// but which places; a place that is not in the list there shows its weather entity alone)
const PLACES = [
    { id: 'vancouver', name: 'Vancouver', weather: 'weather.engineering_vancouver_forecast', sources: 1 },
    { id: 'ottawa', name: 'Ottawa', weather: 'weather.engineering_ottawa_forecast', sources: 1 },
    { id: 'toronto_islands', name: 'Toronto Islands', weather: 'weather.engineering_toronto_island_forecast', sources: 3 },
    { id: 'home', name: 'Home', weather: 'weather.forecast_home', sources: 1 },
];
const central = starter.build(layoutStarterParams(starter, { console_id: 'weather_places', ...COMMON,
    readings: 'temperature, feels_like, dew_point, precipitation_chance, precipitation, wind, gusts, humidity, cloud, pressure, visibility, uv, air_quality, rain_rate, snow_rate',
    places: PLACES.map((p) => ({ place: p.id })) }, { catalogue, areas, places: PLACES }), { catalogue, areas, places: PLACES });

// The console with places round the world and real events (no demo lightning), for trying everything at once and
// for showing it: zones of 1.5 to 25 km, both hemispheres, one place beside the date line. No home in it
const WORLD = [...PLACES.filter((p) => p.id !== 'home').map((p) => (p.id === 'toronto_islands' ? { ...p, name: 'Toronto' } : p)),
    ...[['tromso', 'Tromsø', '69_6496_18_9558585'], ['hamburg', 'Hamburg', '53_5501721_9_9937'], ['hamburg_mitte', 'Hamburg Mitte', '53_5501721_9_9937'], ['oklahoma_city', 'Oklahoma City', '35_4729886_97_5170536'], ['wellington', 'Wellington', '41_2235474_174_7756'], ['suva', 'Suva', '18_1415884_178_4421662']]
        .map(([id, name, at]) => ({ id, name, weather: `weather.engineering_met_no_${at}`, sources: 1 }))];
// (its answers are kept in the view, as the Layout Studio keeps them: the Studio opens on them, and Use again builds from them)
// (every console comes on with the Starter's own answer, "Powering up": the user, 2027-01-01)
const worldAnswers = layoutStarterParams(starter, { console_id: 'weather_world', ...COMMON, lightning: 'blitzortung, usgs_earthquakes_feed, gdacs',
    readings: 'temperature, feels_like, dew_point, precipitation_chance, precipitation, wind, gusts, humidity, cloud, pressure, visibility, uv, air_quality, rain_rate, snow_rate',
    places: WORLD.map((p) => ({ place: p.id })) }, { catalogue, areas, places: WORLD });
const world = starter.build(worldAnswers, { catalogue, areas, places: WORLD });

// A demo view is the console alone, as a weather dashboard's view would be: no demo board header over it
// (the maintainer, 2026-12-27). A least height, for a short window.
/**
 * @param {any} built @param {string} id - the console @param {string} path @param {string} title @param {string} places - what its places are
 * @param {Record<string, any> | null} [answers] - the starter's answers, to keep in the view as `starter`
 * @returns {[string, string][]} the view's file and the declaration's
 */
const files = ({ view, declaration }, id, path, title, places, answers = null) => {
    view.layout['min-height'] = '640px';
    // (the mark is of the view as it is written here, with its least height: the Studio then says nothing was changed by hand)
    if (answers) view.starter = { id: starter.id, version: starter.version, answers: JSON.parse(JSON.stringify(answers)), built: layoutMark(view) };
    return [[`views/${path}.yaml`, `# The weather console, as the layout starter generates it, ${places}.
# Generated by scripts/make-weather-console-demo.mjs from src/core/layout-starters/console-weather.js:
# do not edit by hand, run the script. (The view is the console alone, with a least height.) Enable the layers, and the Weather alerts, Canada
# area feed, in LCARdS Config > Weather first. The lightning dots are the demo's own geo_location entities
# (npm run demo:push makes them), and Blitzortung's where it is installed. The trackers are the demo's own
# device trackers (demo:push makes them too).
${yaml.dump({ ...view, title, path }, { lineWidth: 160, noRefs: true })}`], [`consoles/${id}.yaml`, `# The weather console's declaration: its scope and every key with its default.
# Generated by scripts/make-weather-console-demo.mjs: do not edit by hand. npm run demo:push sends it
# (lcards/console/declare), as the Layout Studio does when a starter is saved.
${yaml.dump({ console: id, ...declaration }, { lineWidth: 160, noRefs: true })}`]];
};
const all = [
    ...files(typed, 'weather_console', 'weather-console', 'Weather console', 'with places typed in it'),
    // (weather-console-places.yaml is the console as it was on 29 December 2026, kept to compare with this one: it is
    // no longer written here. Both share the console weather_places, so going from one to the other keeps what is selected)
    ...files(central, 'weather_places', 'weather-console-next', 'Weather console, new look', 'on the places of LCARdS Config'),
    ...files(world, 'weather_world', 'weather-console-world', 'Weather console, world', 'on places of LCARdS Config round the world', worldAnswers),
];

if (process.argv.includes('--check')) {
    const stale = all.filter(([path, text]) => !existsSync(file(path)) || readFileSync(file(path), 'utf8') !== text);
    if (stale.length) { console.error(`demo/${stale.map(([path]) => path).join(', demo/')} is stale: run node scripts/make-weather-console-demo.mjs`); process.exit(1); }
    console.log('the weather consoles of the demo are current');
} else {
    for (const [path, text] of all) {
        mkdirSync(dirname(file(path)), { recursive: true });
        writeFileSync(file(path), text);
        console.log(`wrote demo/${path}`);
    }
}
