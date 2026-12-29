/**
 * The config checker behind the docs validator and the lcards-validate CLI
 * (scripts/lib/config-validator.js, scripts/lib/registries.js,
 * scripts/lcards-validate.mjs, scripts/build-validator.js): it finds LCARdS nodes at
 * any depth, reports schema errors and unknown keys at their path, flags names
 * that don't exist (with suggestions), respects component presets, media-source
 * sounds, open theme namespaces and HA YAML tags, and the standalone bundle behaves
 * like the repo CLI.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getSchemaEntries, BUILTIN_OPTIONS } from '../../scripts/lib/card-schemas.js';
import { buildRegistries } from '../../scripts/lib/registries.js';
import { createConfigValidator, collectLcardsNodes } from '../../scripts/lib/config-validator.js';
import { validateTexts, parseConfig } from '../../scripts/lcards-validate.mjs';
import { ANIMATION_PRESET_PARAMS_SCHEMAS } from '../../src/cards/schemas/animation-preset-params-schemas.js';
import { BACKGROUND_ANIMATION_PARAMS_SCHEMAS } from '../../src/cards/schemas/background-animation-params-schemas.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const registries = await buildRegistries();
const checker = createConfigValidator({ entries: getSchemaEntries(), registries });
const check = (config) => checker.validateConfig(config);
const messages = (issues) => issues.map(i => `${i.severity} ${i.path}: ${i.message}`);

test('registries: lists match the runtime sources they come from', () => {
    assert.deepEqual(registries.button_presets, [...BUILTIN_OPTIONS.buttonPresets].sort());
    assert.deepEqual(registries.keypad_presets, ['blocks', 'outline', 'pills', 'tiles']);
    assert.deepEqual(registries.animation_presets, Object.keys(ANIMATION_PRESET_PARAMS_SCHEMAS).sort(), 'every registered animation preset has a params schema and vice versa');
    assert.deepEqual(registries.background_presets, Object.keys(BACKGROUND_ANIMATION_PARAMS_SCHEMAS).sort());
    assert.ok(registries.component_presets.alert.includes('condition_red'));
    assert.ok(registries.sound_assets.includes('lcards_default_tap'));
    assert.ok(registries.msd_backgrounds.includes('builtin:ncc-1701-a-blue'));
    assert.ok(registries.theme_tokens.length > 100);
});

test('a keypad: its preset is a keypad preset, the keys\' button preset is in button_template and roles', () => {
    assert.deepEqual(check({ type: 'custom:lcards-keypad', preset: 'pills', button_template: { preset: 'lozenge' }, roles: { arm_home: { preset: 'bullet' } } }), []);
    const issues = messages(check({ type: 'custom:lcards-keypad', preset: 'lozenge', button_template: { preset: 'lozange' }, roles: { clear: { preset: 'pils' } } }));
    assert.equal(issues.length, 3, issues.join('\n'));
    assert.match(issues[0], /preset.*keypad preset/);
    assert.match(issues.join('\n'), /button_template\.preset/);
    assert.match(issues.join('\n'), /roles\.clear\.preset/);
});

test('finds LCARdS nodes at any depth: views, stacks, conditional cards, MSD overlays, strategies', () => {
    const config = {
        strategy: { type: 'custom:lcars-shell' },
        views: [{ type: 'custom:lcards-layout-view', cards: [
            { type: 'vertical-stack', cards: [{ type: 'custom:lcards-button' }] },
            { type: 'conditional', card: { type: 'custom:lcards-elbow', elbow: { type: 'header-left' } } },
            { type: 'custom:lcards-msd-card', msd: { view_box: [0, 0, 1, 1], overlays: [{ id: 'c', type: 'control', card: { type: 'custom:lcards-slider' } }] } },
            { type: 'entities' },
        ] }],
    };
    assert.deepEqual(collectLcardsNodes(config).map(n => `${n.tag} @ ${n.path}`), [
        'lcars-shell @ strategy',
        'lcards-layout-view @ views[0]',
        'lcards-button @ views[0].cards[0].cards[0]',
        'lcards-elbow @ views[0].cards[1].card',
        'lcards-msd-card @ views[0].cards[2]',
        'lcards-slider @ views[0].cards[2].msd.overlays[0].card',
    ]);
    assert.deepEqual(check(config), []);
});

test('schema errors and unknown keys are reported at their full path', () => {
    const issues = check({ views: [{ cards: [{ type: 'custom:lcards-button', text: { name: { colour: 'red' } }, height: 'tall' }] }] });
    const m = messages(issues);
    assert.ok(m.includes('error views[0].cards[0].text.name.colour: unknown key (not in the schema) (did you mean "color"?)'), m.join('\n'));
    assert.ok(m.some(x => x.startsWith('error views[0].cards[0].height:')), m.join('\n'));
});

test('processor settings are checked against their own type (2026-11-02: one shared list before)', () => {
    const m = messages(check({ type: 'custom:lcards-button', data_sources: { t: { entity: 'sensor.temp', processing: {
        s: { type: 'smooth', method: 'wobbly', alpha: 7 },
        r: { type: 'round', alpha: 0.2, precision: 1 },
        d: { type: 'duration' },
        ok: { type: 'scale', curve: 'sigmoid' },
    } } } }));
    assert.ok(m.includes('error data_sources.t.processing.r.alpha: unknown key (not in the schema)'), m.join('\n'));
    assert.ok(m.some(x => x.startsWith('error data_sources.t.processing.s.method:')), m.join('\n'));
    assert.ok(m.some(x => x.startsWith('error data_sources.t.processing.s.alpha:')), m.join('\n'));
    assert.ok(m.some(x => x.startsWith("error data_sources.t.processing.d: must have required property 'condition'")), m.join('\n'));
    assert.ok(!m.some(x => x.includes('processing.ok')), 'scale with only a curve is valid (ranges default)');
});

test('an unknown custom:lcards-* type is an error, with the full type suggested', () => {
    // It used to pass silently: there is no schema to check it against
    const m = messages(check({ type: 'custom:lcards-msd', msd: { base_svg: { source: 'builtin:ncc-1701-kelvin' } } }));
    assert.ok(m.includes('error type: unknown LCARdS type "custom:lcards-msd" (did you mean "custom:lcards-msd-card"?)'), m.join('\n'));
    const typo = messages(check({ type: 'custom:lcards-buton' }));
    assert.ok(typo.some(x => x.includes('unknown LCARdS type "custom:lcards-buton" (did you mean "lcards-button"?)')), typo.join('\n'));
});

test('unknown names are warnings with a suggestion', () => {
    const m = messages(check({
        type: 'custom:lcards-button',
        preset: 'lozange',
        style: { card: { color: { background: { default: 'theme:colors.ui.primary', active: 'theme:colors.alrt.red' } } } },
        animations: [{ trigger: 'on_tap', preset: 'puls' }],
        background_animation: [{ preset: 'starfeild' }],
        filters: [{ mode: 'css', type: 'blurr', value: { blur: 1 } }],
        sounds: { card_tap: 'lcards_default_tapp', card_hold: null },
    }));
    for (const expected of [
        'warning preset: unknown button preset "lozange" (did you mean "lozenge"?)',
        'warning animations[0].preset: unknown animation preset "puls" (did you mean "pulse"?)',
        'warning background_animation[0].preset: unknown background animation preset "starfeild" (did you mean "starfield"?)',
        'warning filters[0].type: unknown filter "blurr" (did you mean "blur"?)',
        'warning sounds.card_tap: unknown sound asset "lcards_default_tapp" (did you mean "lcards_default_tap"?)',
    ]) assert.ok(m.includes(expected), `missing: ${expected}\n${m.join('\n')}`);
    assert.ok(m.some(x => x.includes('unknown theme token "theme:colors.alrt.red"')), m.join('\n'));
    assert.ok(!m.some(x => x.includes('colors.ui.primary')), 'colors.ui.* is an open namespace');
});

test('names that are valid are not flagged: component presets, media-source sounds, theme functions, templates, envelope effects, uix/card_mod styling', () => {
    const issues = check([
        { type: 'custom:lcards-button', component: 'alert', preset: 'condition_red' },
        { type: 'custom:lcards-button', component: 'dpad', preset: 'lozenge' },
        { type: 'custom:lcards-button', component: 'alert', ranges: [{ preset: 'condition_red', above: 80 }, { preset: 'mine', below: 10 }], alert: { custom_presets: { mine: {} } } },
        { type: 'custom:lcards-button', preset: '{{ states("input_select.preset") }}', sounds: { card_tap: 'media-source://media_source/local/beep.mp3' } },
        { type: 'custom:lcards-button', style: { card: { color: { background: { default: 'theme:alpha(colors.ui.primary, 0.5)' } } } } },
        { type: 'custom:lcards-elbow', elbow: { type: 'header-left' }, background_animation: { inset: 'auto', effects: [{ preset: 'grid' }] } },
        { type: 'custom:lcards-msd-card', msd: { base_svg: { source: '/local/my-ship.svg' } } },
        { type: 'custom:lcards-button', uix: { style: ':host { opacity: 0.5; }' }, card_mod: { class: 'header-left' } },
    ]);
    assert.deepEqual(messages(issues), []);
});

test('CSS variables: HA-LCARS and LCARdS palette near-misses and prefix mix-ups warn; real and user-theme names pass', () => {
    assert.ok(registries.ha_lcars_vars.includes('lcars-ui-primary'));
    assert.ok(registries.ha_lcars_vars.includes('lcars-card-top-color'));
    const m = messages(check({
        type: 'custom:lcards-button',
        style: { card: { color: { background: {
            default: 'var(--lcars-ui-primery)',
            active: 'alpha(var(--lcars-card-top-color), 0.5)',
            inactive: 'var(--lcars-my-own-theme-colour, #333)',
            unavailable: 'var(--lcards-moonlight)',
        } } } },
        text: { name: { color: { default: 'var(--lcars-moonlight)', active: 'var(--lcards-orange-meduim)' } } },
    }));
    assert.deepEqual(m, [
        'warning style.card.color.background.default: unknown HA-LCARS variable "--lcars-ui-primery" (did you mean "--lcars-ui-primary"?)',
        'warning text.name.color.default: unknown HA-LCARS variable "--lcars-moonlight" (did you mean "--lcards-moonlight"?)',
        'warning text.name.color.active: unknown LCARdS palette variable "--lcards-orange-meduim" (did you mean "--lcards-orange-medium"?)',
    ]);
});

test('range presets on a component must be that component\'s presets', () => {
    const m = messages(check({ type: 'custom:lcards-button', component: 'alert', ranges: [{ preset: 'red', above: 80 }] }));
    assert.ok(m.includes('warning ranges[0].preset: unknown alert component preset "red"'), m.join('\n'));
});

test('MSD without a canvas is an error; legacy chart format a warning', () => {
    const m = messages(check([
        { type: 'custom:lcards-msd-card', msd: { overlays: [] } },
        { type: 'custom:lcards-chart', source: 'sensor.temp' },
    ]));
    assert.ok(m.some(x => x.startsWith('error [0].msd: MSD has neither')), m.join('\n'));
    const none = messages(check({ type: 'custom:lcards-msd-card', msd: { base_svg: { source: 'none' } } }));
    assert.ok(none.includes('error msd.view_box: base_svg.source "none" needs a view_box [x, y, w, h]'), none.join('\n'));
    assert.deepEqual(messages(check({ type: 'custom:lcards-msd-card', msd: { base_svg: { source: 'none' }, view_box: [0, 0, 400, 200] } })), []);
    assert.ok(m.some(x => x.startsWith('warning [1]: legacy chart format')), m.join('\n'));
});

test('schema fixes found by checking real configs: CSS functions for sizes, 0 spacing, symbiont size/anchor, the frame elbow', () => {
    assert.deepEqual(messages(check([
        { type: 'custom:lcards-elbow', width: 'calc(50px + clamp(100px, 12vw, 180px))', height: 'var(--x)', elbow: { type: 'header-left' },
          symbiont: { enabled: true, size: { width: 200, height: '50%' }, anchor: 'center' } },
        { type: 'custom:lcards-layout-card', layout: { margin: 0, padding: '8px', card_margin: 0 } },
        { type: 'custom:lcards-elbow', elbow: { type: 'frame', style: 'segmented', frame: {
            bar_width: 40, left: { enabled: false }, top: { bar_height: '20px' },
            corners: { top_left: { outer_curve: 30 } }, segments: { gap: 6, inner_frame: { bar_width: 12, color: 'theme:colors.ui.primary', right: { enabled: false } } },
        } } },
    ])), []);
    assert.ok(messages(check({ type: 'custom:lcards-layout-card', layout: { margin: 10 } })).length > 0, 'a bare number other than 0 is not CSS');
    // Home Assistant sizes a sections cell to the card with rows: auto (2026-11-16)
    assert.deepEqual(messages(check({ type: 'custom:lcards-button', preset: 'bar-label-left', height: 28, grid_options: { columns: 'full', rows: 'auto' } })), []);
});

test('segmented elbow segments take what the card reads: entity, actions, outer_curve_clamp, diagonal_angle, theme bars; frame lengths take CSS', () => {
    assert.deepEqual(messages(check([
        { type: 'custom:lcards-elbow', elbow: { type: 'diagonal-cap-left', style: 'segmented', segments: {
            outer_segment: { bar_width: 'theme', bar_height: 'theme', outer_curve_clamp: 'none', diagonal_angle: 30, entity: 'light.desk',
                tap_action: { action: 'toggle' }, hold_action: { action: 'more-info' }, double_tap_action: { action: 'none' } },
            inner_segment: { bar_width: 30, outer_curve_clamp: 80, diagonal_angle: 'theme', color: { active: 'var(--lcars-orange)' } },
        } } },
        { type: 'custom:lcards-elbow', elbow: { type: 'frame', frame: { bar_width: 'clamp(20px, 2vw, 40px)', corners: { top_left: { outer_curve: 'calc(10px + 1vw)' } } } } },
    ])), []);
});

test('a deprecated key still validates, with a warning naming its replacement (elbow segment entity_id)', () => {
    const issues = check({ type: 'custom:lcards-elbow', elbow: { type: 'header-left', style: 'segmented', segments: {
        outer_segment: { bar_width: 90, entity_id: 'switch.coffee' }, inner_segment: { bar_width: 30 },
    } } });
    assert.deepEqual(issues.map((i) => [i.severity, i.code, i.path]), [['warning', 'deprecated', 'elbow.segments.outer_segment.entity_id']]);
    assert.match(issues[0].message, /use "entity"/);
});

test('an MSD shape fill takes none (plain or in a state map), as the renderer does; a stroke colour does not', () => {
    const msd = (style) => ({ type: 'custom:lcards-msd-card', msd: { base_svg: { source: 'none' }, view_box: [0, 0, 100, 100], overlays: [
        { id: 's', type: 'shape', kind: 'polyline', points: [[0, 0], [50, 50]], style },
    ] } });
    // an old config (2026-11-20): fill: { default: none } on an open polyline
    assert.deepEqual(messages(check(msd({ color: 'var(--lcars-pearl)', width: 12, fill: { default: 'none' } }))), []);
    assert.deepEqual(messages(check(msd({ fill: 'none' }))), []);
    assert.deepEqual(messages(check(msd({ fill: 'transparent' }))), []);
    assert.ok(messages(check(msd({ color: 'none' }))).length > 0, 'none is a fill value only');
});

test('a nebula takes color (the runtime reads it when colors is not set), like a belt', () => {
    assert.deepEqual(messages(check({ type: 'custom:lcards-astrometrics-card', objects: [
        { type: 'nebula', color: 'var(--lcars-blue)' },
        { type: 'nebula', colors: 'var(--lcars-blue)' },
    ] })), []);
});

test('an MSD control or shape can be an obstacle (RouterCore reads overlay.obstacle)', () => {
    assert.deepEqual(messages(check({ type: 'custom:lcards-msd-card', msd: { base_svg: { source: 'none' }, view_box: [0, 0, 600, 300], overlays: [
        { id: 'box', type: 'control', position: [300, 150], size: [140, 70], obstacle: true, card: { type: 'custom:lcards-button' } },
        { id: 'zone', type: 'shape', kind: 'rect', position: [100, 100], size: [50, 50], obstacle: true },
    ] } })), []);
});

test('the Voyager D-pad\'s segments live under dpad_voyager, as the button reads them', () => {
    assert.deepEqual(messages(check({ type: 'custom:lcards-button', component: 'dpad_voyager',
        dpad_voyager: { segments: { center: { entity: 'light.demo', tap_action: { action: 'toggle' } }, up_arrow: { style: { fill: 'var(--lcards-orange)' } } } } })), []);
});

test('discriminatedBy: animation params and background config are checked by their preset or type, like the runtime', () => {
    const issues = messages(check({
        type: 'custom:lcards-button',
        animations: [
            { trigger: 'on_load', preset: 'pulse', params: { scale: 'big' } },
            { trigger: 'on_load', preset: 'my-pack-preset', params: { anything: 'goes' } },
        ],
        background_animation: [{ preset: 'grid', config: { line_spacing: true } }], // any string is a template there
    }));
    assert.ok(issues.some(m => m.startsWith('error animations[0].params.scale')), issues.join('\n'));
    assert.ok(!issues.some(m => m.includes('animations[1].params')), 'an unknown preset (user pack) is not schema-checked');
    assert.ok(issues.some(m => m.startsWith('error background_animation[0].config.line_spacing')), issues.join('\n'));
    // Reactive values and overlapping oneOf branches pass, as at runtime (CoreValidationService reads oneOf as anyOf)
    assert.deepEqual(messages(check({
        type: 'custom:lcards-button',
        background_animation: [{ preset: 'grid', config: { color: 'var(--lcards-blue)', line_spacing: { map_range: { entity_id: 'input_number.x', input: [0, 1], output: [10, 40] } } } }],
    })), []);
});

test('grid_options.columns: any width up to the section (12 per section column, 48 in a column_span: 4 section)', () => {
    assert.deepEqual(messages(check({ type: 'custom:lcards-button', grid_options: { columns: 48, rows: 2 } })), []);
});

test('animation duration and delay have no upper limit (slow background loops)', () => {
    assert.deepEqual(messages(check({
        type: 'custom:lcards-elbow', elbow: { type: 'header-left' },
        animations: [
            { trigger: 'on_load', preset: 'custom', target: 'background', effect: 0, params: { surface_rotate_x: [0, 360], duration: 20000, loop: true } },
            { trigger: 'on_load', preset: 'pulse', duration: 60000, delay: 15000 },
        ],
    })), []);
});

test('CLI: HA YAML tags are placeholders, not errors; whole dashboards and JSON parse', async () => {
    const yamlText = 'views:\n  - cards:\n      - type: custom:lcards-elbow\n        elbow: !include elbow.yaml\n        text: !secret elbow_text\n';
    assert.equal(parseConfig(yamlText).views[0].cards[0].text, '!secret elbow_text');
    assert.deepEqual(await validateTexts([{ name: 'd.yaml', text: yamlText }]), []);
    const json = JSON.stringify({ data: { config: { views: [{ cards: [{ type: 'custom:lcards-button', preset: 'nope' }] }] } } });
    const issues = await validateTexts([{ name: 'lovelace', text: json }]);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].path, 'data.config.views[0].cards[0].preset');
});

function runCli(script, args, input) {
    return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', input });
}

test('CLI exit codes and output: errors 1, warnings 0 (1 with --strict), usage 2; the docs test dashboard is clean', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lcards-cli-'));
    writeFileSync(join(dir, 'err.yaml'), 'type: custom:lcards-button\ntext_fields: {}\n');
    writeFileSync(join(dir, 'warn.yaml'), 'type: custom:lcards-button\npreset: lozange\n');
    const cli = join(ROOT, 'scripts/lcards-validate.mjs');
    const err = runCli(cli, [join(dir, 'err.yaml')]);
    assert.equal(err.status, 1);
    assert.match(err.stdout, /error .*err\.yaml: text_fields \[lcards-button\] unknown key/);
    assert.equal(runCli(cli, [join(dir, 'warn.yaml')]).status, 0);
    assert.equal(runCli(cli, ['--strict', join(dir, 'warn.yaml')]).status, 1);
    assert.equal(runCli(cli, []).status, 2);
    const json = JSON.parse(runCli(cli, ['--json', join(dir, 'warn.yaml')]).stdout);
    assert.deepEqual(json.map(i => i.code), ['registry']);
    const ha = runCli(cli, [join(ROOT, 'tests/ha/dashboard.yaml')]);
    assert.equal(ha.status, 0, ha.stdout);
});

test('standalone bundle: one file, no node_modules, same results as the repo CLI', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lcards-bundle-'));
    const out = join(dir, 'lcards-validate.mjs');
    const b = spawnSync(process.execPath, [join(ROOT, 'scripts/build-validator.js'), `--out=${out}`], { encoding: 'utf8' });
    assert.equal(b.status, 0, b.stderr);
    assert.ok(existsSync(out));
    // the licence notices of the inlined packages ride along in a comment under the shebang
    const head = readFileSync(out, 'utf8');
    assert.ok(head.startsWith('#!/usr/bin/env node\n/*\n'), 'shebang, then the notices comment');
    for (const name of ['ajv', 'js-yaml']) assert.match(head, new RegExp(`^${name} \\d`, 'm'), `${name} notice`);
    writeFileSync(join(dir, 'd.yaml'), 'type: custom:lcards-slider\npreset: pills-basik\nanimations:\n  - preset: puls\n');
    const repoRun = runCli(join(ROOT, 'scripts/lcards-validate.mjs'), ['--json', join(dir, 'd.yaml')]);
    const repo = JSON.parse(repoRun.stdout);
    const bundled = runCli(out, ['--json', join(dir, 'd.yaml')]);
    assert.equal(bundled.stderr, '');
    assert.equal(bundled.status, repoRun.status);
    assert.deepEqual(JSON.parse(bundled.stdout), repo);
    assert.ok(repo.length >= 2);
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    assert.equal(runCli(out, ['--version']).stdout.trim(), pkg.version);
});

test('fly-to: another card needs card and a view or point; inside astrometrics a bare fly-to is fine', () => {
    const button = (tap_action) => ({ type: 'custom:lcards-button', preset: 'lozenge', tap_action });
    assert.deepEqual(messages(check(button({ action: 'fly-to', card: 'galaxy', point: 'earth', duration: 2000 }))), []);
    assert.deepEqual(messages(check(button({ action: 'fly-to', view: 'top' }))), ['warning tap_action: fly-to needs card: the id of the astrometrics card to fly']);
    assert.deepEqual(messages(check(button({ action: 'fly-to', card: 'galaxy' }))), ['warning tap_action: fly-to to another card needs a view or a point']);
    const astro = {
        type: 'custom:lcards-astrometrics-card',
        points: [
            { id: 'a', xyz: [0, 0, 0], tap_action: { action: 'fly-to' } },
            { id: 'b', xyz: [1, 0, 0], tap_action: { action: 'fly-to', card: 'other', point: 'x' } },
        ],
        camera: { buttons: { position: 'top-left', zoom: false }, drag: 'pan', pan: 'ground', zoom_to: 'target', zoom_step: 1.5, double_tap: 'none', limits: { target: { radius: 50 } } },
    };
    assert.deepEqual(messages(check(astro)), []);
    assert.deepEqual(messages(check({ ...astro, camera: { limits: { target: false } } })), []);
    assert.ok(messages(check({ ...astro, camera: { zoom_step: 1 } })).some(m => m.startsWith('error camera.zoom_step')));
});

test('astrometrics face: motion needs an object at a point (M3)', () => {
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const out = messages(check(astro({
        points: [{ id: 'ship', xyz: [10, 0, 0] }],
        objects: [{ type: 'sphere', at: 'ship', radius: 1, face: 'motion' }, { type: 'sphere', at: [0, 0, 0], radius: 1, face: 'motion' }, { type: 'sphere', radius: 1, face: 'motion' }]
    })));
    assert.deepEqual(out, [
        'warning objects[1].face: face: motion turns the object along its point\'s travel: give it at: a point id',
        'warning objects[2].face: face: motion turns the object along its point\'s travel: give it at: a point id'
    ]);
    assert.ok(messages(check(astro({ objects: [{ type: 'sphere', face: 'sideways' }] }))).some((m) => m.startsWith('error objects[0].face: no point "sideways"')));
    // hide_in_systems: a list names systems
    const sys = { type: 'system', id: 'sol_system', units: 'km', points: [], objects: [] };
    assert.deepEqual(messages(check(astro({ units: 'ly', objects: [sys, { type: 'ring', radius: 5, hide_in_systems: ['sol_system'] }] }))), []);
    assert.ok(messages(check(astro({ units: 'ly', objects: [sys, { type: 'ring', radius: 5, hide_in_systems: ['sol'] }] }))).some((m) => m.startsWith('error objects[1].hide_in_systems[0]: no system "sol"')));
    // face: a point id turns the object toward it
    assert.deepEqual(messages(check(astro({ points: [{ id: 'far', xyz: [10, 0, 0] }], objects: [{ type: 'grid', shape: 'well', face: 'far' }] }))), []);
});

test('astrometrics satellites: names, a sphere to go round, orbits of satellite points, shipped NORAD ids (F1)', () => {
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const earth = { type: 'sphere', id: 'earth', radius: 100, body: 'earth' };
    // a working Earth: a built-in, a shipped GPS satellite, a tracker's entity, a group and orbits
    assert.deepEqual(messages(check(astro({
        points: [
            { id: 'iss', satellite: 'iss', object: 'earth', heights: 'diagram', marker: 'dot' },
            { id: 'live', satellite: 99999, object: 'earth', entity: 'device_tracker.my_sat', marker: 'dot' }
        ],
        objects: [earth,
            { type: 'ring', satellite: 'iss' },
            { type: 'satellites', id: 'gps', group: 'gps', object: 'earth', orbits: true },
            { type: 'ring', satellite: 'gps.39166' }]
    }))), []);
    const out = messages(check(astro({
        points: [
            { id: 'a', satellite: 'iis', object: 'earth' },
            { id: 'b', satellite: 'hubble' },
            { id: 'c', satellite: 12345, object: 'earth' },
            { id: 'd', latlon: [0, 0], object: 'earth', heights: 'real' }
        ],
        objects: [earth,
            { type: 'ring', satellite: 'd' },
            { type: 'satellites', object: 'grid#1', satellites: ['hubbel'] },
            { type: 'grid' },
            { type: 'satellites', object: 'earth' }]
    })));
    assert.ok(out.some((m) => m.startsWith('error points[0].satellite: no built-in satellite "iis"') && m.includes('did you mean "iss"')), out.join('\n'));
    assert.ok(out.includes('error points[1]: satellite needs object: (the object it stands on)'), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('warning points[2].satellite: LCARdS ships no orbit for satellite 12345: give the point an entity')), out.join('\n'));
    assert.ok(out.includes('warning points[3].heights: heights is for a satellite point (satellite:)'), out.join('\n'));
    assert.ok(out.includes('error objects[1].satellite: point "d" is not a satellite (give it satellite:)'), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('error objects[2].satellites[0]: no built-in satellite "hubbel"')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('warning objects[2].object: satellites go round a sphere')), out.join('\n'));
    assert.ok(out.includes('error objects[4]: satellites draws a group or a list: give it group: or satellites:'), out.join('\n'));
});

test('astrometrics geo_locations: on a sphere or a map that exists, with the keys it takes', () => {
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const earth = { type: 'sphere', id: 'earth', radius: 30 };
    const map = { type: 'map', id: 'region', latlon: [40, -90] };
    assert.deepEqual(messages(check(astro({ objects: [earth, map,
        { type: 'geo_locations', object: 'earth', source: 'blitzortung', max: 300, max_age: 30, size: 5, color: 'var(--lcars-yellow)', flash: false, blend: 'add' },
        { type: 'geo_locations', object: 'region', source: ['usgs_earthquakes_feed', 'gdacs'], label: true, labels: 5, style: 'tiny' },
        { type: 'geo_locations', object: 'earth' }] }))), []);
    const out = messages(check(astro({ objects: [earth, { type: 'grid' },
        { type: 'geo_locations', object: 'erth' },
        { type: 'geo_locations', object: 'grid#1' },
        { type: 'geo_locations', object: 'earth', max: 5000 },
        { type: 'geo_locations', source: 'blitzortung' }] })));
    assert.ok(out.some((m) => m.startsWith('error objects[2].object: no object "erth"') && m.includes('did you mean "earth"')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('warning objects[3].object: geo_locations stand on a sphere or a map; "grid#1" is a grid')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('error objects[4].max')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('error objects[5]') && m.includes('object')), out.join('\n'));
});

test('astrometrics areas: a feed on a sphere or a map, with the keys it takes', () => {
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const map = { type: 'map', id: 'region', latlon: [45, -84] };
    assert.deepEqual(messages(check(astro({ objects: [map, { type: 'sphere', id: 'earth', radius: 30 },
        { type: 'areas', object: 'region', feed: 'alerts_canada', kinds: ['warning', 'statement'], min_severity: 1, fill: 0.3, label: true, labels: 4, colors: { yellow: 'var(--lcars-yellow)', orange: 'var(--lcars-orange)', red: 'var(--lcars-red)' } },
        { type: 'areas', object: 'earth', feed: 'user_my_alerts', color: 'var(--lcars-blue)' }] }))), []);
    const out = messages(check(astro({ objects: [map, { type: 'grid' },
        { type: 'areas', object: 'region' },
        { type: 'areas', object: 'grid#1', feed: 'alerts_canada' },
        { type: 'areas', object: 'region', feed: 'alerts_canada', kinds: ['storm'] },
        { type: 'areas', object: 'region', feed: 'Alerts Canada' },
        { type: 'areas', object: 'region', feed: 'alerts_canada', colors: { severe: 'var(--lcars-orange)' } }] })));
    assert.ok(out.some((m) => m.includes('objects[6].colors') && m.includes('severe')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('error objects[2]') && m.includes('feed')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('warning objects[3].object: areas are drawn on a sphere or a map; "grid#1" is a grid')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('error objects[4].kinds')), out.join('\n'));
    assert.ok(out.some((m) => m.startsWith('error objects[5].feed')), out.join('\n'));
});

test('astrometrics nebula: shapes and dust only with render: volume (NB1)', () => {
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const neb = { type: 'nebula', shape: 'shell', stretch: 0.5, dust: { count: 2 }, core: { color: 'var(--lcars-ice)' }, clouds: [{ xyz: [0, 0, 0], size: [40, 10, 20], rotation: [0, 30, 0] }, { radius: 5, dust: true }] };
    assert.deepEqual(messages(check(astro({ objects: [{ ...neb, render: 'volume' }] }))), []);
    assert.deepEqual(messages(check(astro({ objects: [neb] }))), [
        'warning objects[0].shape: shape applies only with render: volume (this nebula draws puffs)',
        'warning objects[0].dust: dust applies only with render: volume (this nebula draws puffs)',
        'warning objects[0].clouds[].dust: clouds[].dust applies only with render: volume (this nebula draws puffs)'
    ]);
    assert.deepEqual(messages(check(astro({ objects: [{ type: 'nebula', shape: 'clouds', stretch: 1 }] }))), [], 'clouds and stretch suit puffs');
    assert.ok(messages(check(astro({ objects: [{ type: 'nebula', render: 'volume', shape: 'ring' }] }))).some((m) => m.startsWith('error objects[0].shape')));
});

test('astrometrics Badlands: layers keys only with shape: layers, column keys by kind, lightning by mode (NB2c)', () => {
    const warns = (o) => messages(check({ type: 'custom:lcards-astrometrics-card', objects: [o] })).filter((m) => m.startsWith('warning'));
    assert.deepEqual(warns({ type: 'nebula', preset: 'badlands' }), [], 'a preset is volume and layers');
    assert.deepEqual(warns({ type: 'nebula', preset: 'badlands', columns: { kind: 'vortex', waist: 0.4 }, gap: 0.3 }), []);
    assert.deepEqual(warns({ type: 'nebula', render: 'volume', shape: 'shell', gap: 0.3, band: true, lightning: true }), [
        'warning objects[0].gap: gap applies only with shape: layers',
        'warning objects[0].band: band applies only with shape: layers'
    ]);
    assert.deepEqual(warns({ type: 'nebula', lightning: { rate: 1 } }), ['warning objects[0].lightning: lightning applies only with render: volume (this nebula draws puffs)']);
    assert.deepEqual(warns({ type: 'nebula', preset: 'badlands', columns: { waist: 0.4 } }), ['warning objects[0].columns.waist: waist shapes a vortex (this column kind is fire)']);
    assert.deepEqual(warns({ type: 'nebula', preset: 'badlands_voyager', columns: { width: 2 } }), ['warning objects[0].columns.width: width sets fire and vortex columns (lightning columns take the bolt width of their own)']);
    assert.deepEqual(warns({ type: 'lightning', mode: 'column', rate: 2 }), ['warning objects[0].rate: rate times strikes (mode: column holds its bolts)']);
    assert.deepEqual(warns({ type: 'lightning', count: 3 }), ['warning objects[0].count: count is how many columns (mode: column); strikes come one at a time']);
    // speed: held lightning columns only
    assert.deepEqual(warns({ type: 'lightning', mode: 'column', speed: 0.4 }), []);
    assert.deepEqual(warns({ type: 'nebula', preset: 'badlands_voyager', columns: { speed: 0.4 } }), []);
    assert.deepEqual(warns({ type: 'lightning', speed: 0.4 }), ['warning objects[0].speed: speed sets how fast held columns crawl (mode: column); strikes are timed by rate and flash']);
    assert.deepEqual(warns({ type: 'nebula', preset: 'badlands', columns: { speed: 0.4 } }), ['warning objects[0].columns.speed: speed is for lightning columns (this column kind is fire; fire and vortex move with drift)']);
});

test('astrometrics Nexus: ribbon and wake only with shape: wake, crawl only along a ribbon (NB3)', () => {
    const warns = (o) => messages(check({ type: 'custom:lcards-astrometrics-card', objects: [o] })).filter((m) => m.startsWith('warning'));
    assert.deepEqual(warns({ type: 'nebula', preset: 'nexus' }), [], 'the preset is volume and wake');
    assert.deepEqual(warns({ type: 'nebula', preset: 'nexus', ribbon: { speed: 10 }, wake: { lean: 0.3 }, lightning: { count: 4, reach: 0.2 } }), []);
    assert.deepEqual(warns({ type: 'nebula', render: 'volume', shape: 'layers', ribbon: { waves: 2 }, wake: { side: 'down' } }), [
        'warning objects[0].ribbon: ribbon applies only with shape: wake',
        'warning objects[0].wake: wake applies only with shape: wake'
    ]);
    assert.deepEqual(warns({ type: 'nebula', render: 'volume', lightning: { mode: 'crawl' } }), ['warning objects[0].lightning.mode: crawl runs along the ribbon of shape: wake (this nebula has none; it strikes instead)']);
    assert.deepEqual(warns({ type: 'nebula', render: 'volume', lightning: { count: 3 } }), ['warning objects[0].lightning.count: count is for mode: crawl (strikes come one at a time, timed by rate and flash)']);
    assert.deepEqual(warns({ type: 'nebula', preset: 'nexus', lightning: { rate: 2 } }), ['warning objects[0].lightning.rate: rate times strikes (mode: crawl keeps its discharges going)']);
});

test('astrometrics model file_units: needs units where the model is, and no size (UX1 P6c)', () => {
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const ship = (extra = {}) => ({ type: 'model', id: 'ship', src: 'builtin:constitution_class_refit', file_units: 'ft', ...extra });
    assert.deepEqual(messages(check(astro({ units: 'km', objects: [ship()] }))), []);
    assert.deepEqual(messages(check(astro({ objects: [ship()] }))), ['warning objects[0].file_units: file_units needs units for a real size: give the card units (km, au, ly); without them the model is drawn at 50']);
    assert.deepEqual(messages(check(astro({ units: 'km', objects: [ship({ size: 20 })] }))), ['warning objects[0].file_units: file_units sets the real size: size is set, so it does nothing (leave size out for the real size)']);
    // in a system: its units, or the card's when it names neither units nor scale
    assert.deepEqual(messages(check(astro({ units: 'ly', objects: [{ type: 'system', id: 's', units: 'km', objects: [ship()] }] }))), []);
    assert.deepEqual(messages(check(astro({ units: 'km', objects: [{ type: 'system', id: 's', objects: [ship()] }] }))), []);
    assert.equal(messages(check(astro({ units: 'km', objects: [{ type: 'system', id: 's', scale: 0.5, objects: [ship()] }] }))).length, 1);
    // no file_units: a model without size is fine with or without units
    assert.deepEqual(messages(check(astro({ objects: [{ type: 'model', id: 'ship', src: 'builtin:constitution_class_refit' }] }))), []);
    // length: the same, and file_units beside it does nothing
    const odyssey = (extra = {}) => ({ type: 'model', id: 'ship', src: '/local/odyssey.glb', length: 1061, ...extra });
    assert.deepEqual(messages(check(astro({ units: 'km', objects: [odyssey()] }))), []);
    assert.deepEqual(messages(check(astro({ objects: [odyssey()] }))), ['warning objects[0].length: length needs units for a real size: give the card units (km, au, ly); without them the model is drawn at 50']);
    assert.deepEqual(messages(check(astro({ units: 'km', objects: [odyssey({ size: 1 })] }))), ['warning objects[0].length: length sets the real size: size is set, so it does nothing (leave size out for the real size)']);
    assert.deepEqual(messages(check(astro({ units: 'km', objects: [odyssey({ file_units: 'cm' })] }))), ['warning objects[0].file_units: file_units sets the real size from what the file measures: length is set, so it does nothing']);
    assert.ok(messages(check(astro({ units: 'km', objects: [odyssey({ length: 0 })] }))).some((m) => m.startsWith('error')), 'length must be above 0');
});

test('astrometrics distance: a range that never shows warns, on points and objects (E9)', () => {
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const out = messages(check(astro({
        points: [{ id: 'a', xyz: [0, 0, 0], label: 'A', min_distance: 50, max_distance: 20 }],
        objects: [{ type: 'sphere', radius: 5, fade: [100, 10] }, { type: 'ring', radius: 9, min_distance: 10, max_distance: 90 }]
    })));
    assert.deepEqual(out, [
        'warning points[0].min_distance: min_distance (50) is not below max_distance (20): it never shows',
        'warning objects[0].fade: fade is [start, end]: start nearer than end'
    ]);
});

test('astrometrics whole-number settings follow an entity or a template; a plain number must still be whole', () => {
    const astro = (belt) => ({ type: 'custom:lcards-astrometrics-card', objects: [{ type: 'belt', id: 'b', ...belt }] });
    const errors = (c) => messages(check(c)).filter((m) => m.startsWith('error'));
    assert.deepEqual(errors(astro({ count: { entity: 'input_number.rocks', output: [100, 500] } })), []);
    assert.deepEqual(errors(astro({ count: '[[[ return 300 ]]]' })), []);
    assert.deepEqual(errors(astro({ count: 300 })), []);
    assert.ok(errors(astro({ count: 2.5 })).length > 0, 'a plain number must still be whole');
    assert.deepEqual(errors({ type: 'custom:lcards-astrometrics-card', objects: [{ type: 'grid', id: 'g', deform: [{ type: 'wobble', lobes: { entity: 'input_number.lobes' } }] }] }), []);
});

test('astrometrics pair settings: either side can follow an entity or a template', () => {
    const errors = (c) => messages(check(c)).filter((m) => m.startsWith('error'));
    const belt = (radius) => ({ type: 'custom:lcards-astrometrics-card', objects: [{ type: 'belt', id: 'b', radius }] });
    assert.deepEqual(errors(belt([{ entity: 'input_number.a', output: [40, 60] }, 100])), []);
    assert.deepEqual(errors(belt([50, '[[[ return 90 ]]]'])), []);
    assert.ok(errors(belt([50, { entity: 'input_number.a', to: [1, 2] }])).length > 0, 'the old words are unknown keys');
});

test('animation presets: a missing required param warns in every animations list; the top level and params both count', () => {
    const button = (animations, extra = {}) => ({ type: 'custom:lcards-button', preset: 'lozenge', animations, ...extra });
    assert.deepEqual(messages(check(button([{ trigger: 'on_tap', preset: 'color-shift', params: { property: 'fill' } }]))),
        ['warning animations[0]: the color-shift preset needs params.color_from and params.color_to; without them the animation does nothing']);
    assert.deepEqual(messages(check(button([{ trigger: 'on_tap', preset: 'physics-spring', params: { from: 0.9 } }]))),
        ['warning animations[0]: the physics-spring preset needs params.to; without it the animation does nothing']);
    const issue = (config) => check(config).filter(i => i.code === 'missing-param').map(i => i.path);
    assert.deepEqual(messages(check(button([
        { trigger: 'on_tap', preset: 'color-shift', params: { color_from: '#ffffff', color_to: 'var(--lcards-orange)', property: 'fill' } },
        { trigger: 'on_tap', preset: 'physics-spring', params: { from: 0.9, to: 1 } },
        { trigger: 'on_load', preset: 'sequence', params: { steps: [{ scale: 1.1 }] } },
        { trigger: 'on_load', preset: 'pulse' },
    ]))), []);
    // Top level (resolvePresetParams merges it with params) and a user pack preset: no missing-param warning
    assert.deepEqual(issue(button([
        { trigger: 'on_tap', preset: 'color-shift', color_from: '#ffffff', params: { color_to: '#000000' } },
        { trigger: 'on_load', preset: 'my-pack-preset' },
    ])), []);
    // A rule's apply.animations and an MSD overlay's animations
    assert.deepEqual(issue(button([], { rules: [{ id: 'r', when: { entity: 'light.x', state: 'on' }, apply: { animations: [{ preset: 'motionpath' }] } }] })), ['rules[0].apply.animations[0]']);
    assert.deepEqual(issue({ type: 'custom:lcards-msd-card', msd: { view_box: [0, 0, 100, 100], overlays: [
        { id: 'l', type: 'line', anchor: [0, 0], attach_to: [10, 10], animations: [{ trigger: 'on_load', preset: 'timeline-cascade' }, { trigger: 'on_load', preset: 'morph', params: { morph_to_selector: '#b' } }] },
    ] } }), ['msd.overlays[0].animations[0]']);
});

test('a value cut short by a # comment (unquoted var(--x, #cc0000)) warns; quoted values, commas inside text and templates pass', () => {
    const button = (style) => ({ type: 'custom:lcards-button', preset: 'lozenge', style });
    // What YAML makes of `default: var(--lcars-alert-red, #cc0000)` unquoted
    const cut = messages(check(button({ card: { color: { background: { default: 'var(--lcars-alert-red,' } } } })));
    assert.deepEqual(cut, ['warning style.card.color.background.default: "var(--lcars-alert-red," looks cut off: in YAML a # after a space starts a comment, so the rest of the value was dropped. Put the whole value in quotes, e.g. "var(--name, #cc0000)"']);
    // An unclosed CSS function without a trailing comma: `drop-shadow(0 0 4px #fff)` unquoted
    assert.ok(messages(check(button({ card: { filter: 'drop-shadow(0 0 4px' } }))).some(m => m.includes('looks cut off')));
    assert.deepEqual(messages(check(button({ card: { color: { background: { default: 'var(--lcars-alert-red, #cc0000)' } } } }))), []);
    assert.deepEqual(check({ type: 'custom:lcards-button', preset: 'lozenge', text: { name: { content: 'Warp core, deck 12', show: true } } }).filter(i => i.code === 'cut-value'), []);
    assert.deepEqual(check({ type: 'custom:lcards-button', preset: 'lozenge', text: { name: { content: '[[[ return "a,"; ]]]' } } }).filter(i => i.code === 'cut-value'), []);
});

test('actions with Home Assistant\'s older names (call-service, service, service_data) warn with the current name; the current form and fire-dom-event pass', () => {
    const button = (tap_action) => ({ type: 'custom:lcards-button', preset: 'lozenge', tap_action });
    const old = check(button({ action: 'call-service', service: 'light.turn_on', service_data: { brightness: 10 } }));
    assert.deepEqual(old.filter(i => i.code === 'legacy-action').map(i => `${i.path}: ${i.message}`), [
        "tap_action.action: call-service is Home Assistant's older name; use action: perform-action",
        "tap_action.service: service is Home Assistant's older name; use perform_action",
        "tap_action.service_data: service_data is Home Assistant's older name; use data",
    ]);
    // perform-action written with the old key (the gallery had this mix)
    assert.deepEqual(check(button({ action: 'perform-action', service: 'lcards.red_alert' })).filter(i => i.code === 'legacy-action').map(i => i.path), ['tap_action.service']);
    assert.deepEqual(messages(check(button({ action: 'perform-action', perform_action: 'light.turn_on', target: { entity_id: 'light.desk' }, data: { brightness: 10 } }))), []);
    assert.deepEqual(messages(check(button({ action: 'fire-dom-event', browser_mod: { service: 'browser_mod.popup', data: { title: 'Hi' } } }))), []);
    // #407: a fire-dom-event carries any integration's payload (Local Conditional Card)
    assert.deepEqual(messages(check(button({ action: 'fire-dom-event', local_conditional_card: { action: 'set', ids: [{ test_daily: 'hide' }] } }))), []);
    // ...but other actions still report unknown keys
    assert.deepEqual(check(button({ action: 'navigate', navigation_path: '/x', local_conditional_card: {} })).filter(i => i.code === 'unknown-key').map(i => i.path), ['tap_action.local_conditional_card']);
});

test('grid-template-areas: an area that is not one rectangle is an error (the browser drops the whole template)', () => {
    const view = (areas) => ({ type: 'custom:lcards-layout-view', layout: { 'grid-template-areas': areas }, cards: [] });
    // 2026-11-10: a classic data screen with an L-shaped "display" put every card in one cell
    const bad = messages(check(view('"side top top" "side display display" "foot display ."')).filter(i => i.code === 'grid-areas'));
    assert.equal(bad.length, 1);
    assert.match(bad[0], /^error layout\.grid-template-areas: area "display" is not a rectangle/);
    // Rectangles, '.' and short rows (padded with '.') pass
    assert.deepEqual(check(view('"a a b" "a a b" ". . b"')).filter(i => i.code === 'grid-areas'), []);
    assert.deepEqual(check(view('"head head" "side"')).filter(i => i.code === 'grid-areas'), []);
    // A layout card inside, with a split area
    const card = { type: 'custom:lcards-layout-card', layout: { 'grid-template-areas': '"x y x"' }, cards: [] };
    assert.match(messages(check(card).filter(i => i.code === 'grid-areas'))[0], /area "x" is not a rectangle/);
});

test('astrometrics whirlpool: arms and thickness only with shape: whirlpool (F2)', () => {
    const astro = (o) => ({ type: 'custom:lcards-astrometrics-card', objects: [o] });
    assert.deepEqual(messages(check(astro({ type: 'nebula', render: 'volume', shape: 'whirlpool', radius: 50, arms: { count: 3, pitch: 20 }, thickness: 0.1, spin: 20 }))), []);
    const out = messages(check(astro({ type: 'nebula', render: 'volume', shape: 'shell', arms: { count: 2 }, thickness: 0.1 })));
    assert.ok(out.includes('warning objects[0].arms: arms applies only with shape: whirlpool'), out.join('\n'));
    assert.ok(out.includes('warning objects[0].thickness: thickness applies only with shape: whirlpool'), out.join('\n'));
});

test("an MSD rule's non-style keys for its own line or shape are a warning (only style changes a drawn overlay)", () => {
    const m = messages(check({
        type: 'custom:lcards-msd-card',
        msd: {
            view_box: [0, 0, 400, 200],
            overlays: [
                { id: 'l1', type: 'line', anchor: [0, 0], attach_to: [100, 100] },
                { id: 'c1', type: 'control', position: [200, 50], size: [80, 40], card: { type: 'custom:lcards-button' } },
            ],
        },
        rules: [{
            id: 'r1',
            when: { entity: 'light.demo', state: 'on' },
            apply: { overlays: { l1: { attach_to: [300, 100], style: { width: 9 } }, c1: { text: { name: { content: 'X' } } } } },
        }],
    }));
    assert.ok(m.includes('warning rules[0].apply.overlays.l1: a rule changes only style on an MSD line; attach_to is ignored'), m.join('\n'));
    assert.ok(!m.some((x) => x.includes('overlays.c1')), 'a control passes its patch to the card inside it');
});

// Fonts (font manager step 5): font_family names are checked against the fonts LCARdS
// ships, the bring-your-own keys (an info note) and the user font key form.
test('font_family: included fonts pass, a BYOF key is a note, a user key passes, an unknown lcards_ name is a warning with a suggestion', () => {
    assert.ok(registries.fonts.included.includes('lcards_michroma') && registries.fonts.included.includes('Antonio'));
    assert.equal(registries.fonts.byof.length, 21);
    const issues = (font) => checker.validateConfig({
        type: 'custom:lcards-button',
        text: { name: { content: 'X', font_family: font } },
    }).filter((i) => /font/.test(i.message));
    assert.deepEqual(issues('lcards_michroma'), []);
    assert.deepEqual(issues('Antonio, sans-serif'), []);
    assert.deepEqual(issues("'My Theme Font', serif"), []);
    assert.deepEqual(issues('lcards_user_okuda'), []);
    assert.deepEqual(issues('cb-lcars_borg'), [], 'a legacy CB-LCARS name maps to its key');
    const byof = issues('lcards_swiss_911, Antonio');
    assert.equal(byof.length, 1);
    assert.equal(byof[0].severity, 'info');
    assert.match(byof[0].message, /bring-your-own font.*LCARdS Config > Fonts/);
    const typo = issues('lcards_michroms');
    assert.equal(typo[0].severity, 'warning');
    assert.match(typo[0].message, /unknown LCARdS font "lcards_michroms".*did you mean "lcards_michroma"/);
    assert.equal(issues('lcards_user_Bad-Key')[0].severity, 'warning');
    assert.deepEqual(issues('[[[ return "lcards_whatever" ]]]'), [], 'templates are not checked');
});

// the target filter (2026-12-05): chart sources and data grid rows take it; a wrong key fails
test('a target\'s filter: chart sources and data grid rows accept it; unknown filter keys are reported', () => {
    const chart = {
        type: 'custom:lcards-chart', chart_type: 'sankey',
        sources: [{ target: { area_id: ['kitchen', 'living_room'] }, filter: { device_class: 'power', unit_of_measurement: ['W', 'kW'] } }]
    };
    assert.deepEqual(messages(check(chart)), []);
    const grid = {
        type: 'custom:lcards-data-grid', data_mode: 'data',
        rows: [{ target: { area_id: 'kitchen' }, filter: { domain: 'sensor', integration: 'zha' }, values: ['{entity.name}', '{entity}'] }]
    };
    assert.deepEqual(messages(check(grid)), []);
    const wrong = check({ ...chart, sources: [{ target: { area_id: 'kitchen' }, filter: { unit: 'W' } }] });
    assert.ok(wrong.some(i => /filter/.test(i.path) && i.severity === 'error'), messages(wrong).join('\n'));
});

// the Chart Studio's type pictures are drawn from these samples (2026-12-05)
test('every chart type sample (the studio tile pictures) is a valid chart config', async () => {
    const { CHART_TYPE_SAMPLES, chartTypeSampleConfig } = await import('../../src/charts/chart-type-samples.js');
    for (const type of Object.keys(CHART_TYPE_SAMPLES)) {
        assert.deepEqual(messages(check(chartTypeSampleConfig(type))).filter(m => m.startsWith('error')), [], type);
    }
});

test('chart_variant: a variant the chart type does not have is a warning, not a schema error', () => {
    const variantIssues = (config) => check(config).filter((i) => i.code === 'chart-variant');
    const sources = [{ entity: 'sensor.a' }];
    assert.equal(variantIssues({ type: 'custom:lcards-chart', chart_type: 'polarBar', chart_variant: 'chord', sources }).length, 1);
    assert.equal(variantIssues({ type: 'custom:lcards-chart', chart_type: 'line', chart_variant: 'chord', sources }).length, 1);
    assert.equal(variantIssues({ type: 'custom:lcards-chart', chart_type: 'sankey', chart_variant: 'chord', sources }).length, 0);
    assert.equal(check({ type: 'custom:lcards-chart', chart_type: 'polarBar', chart_variant: 'chord', sources }).filter((i) => i.severity === 'error').length, 0);
});

test('style.bar.segments on stacked bars is a warning: they stay plain', () => {
    const segIssues = (config) => check(config).filter((i) => i.code === 'chart-segments');
    const style = { bar: { segments: { size: 6, gap: 2 } } };
    assert.equal(segIssues({ type: 'custom:lcards-chart', chart_type: 'column', style, sources: [{ entity: 'sensor.a', stack: 'total' }, { entity: 'sensor.b', stack: 'total' }] }).length, 1);
    assert.equal(segIssues({ type: 'custom:lcards-chart', chart_type: 'column', style, sources: [{ entity: 'sensor.a' }, { entity: 'sensor.b' }] }).length, 0);
    // a stacked line on a column chart doesn't stop the bars
    assert.equal(segIssues({ type: 'custom:lcards-chart', chart_type: 'column', style, sources: [{ entity: 'sensor.a' }, { entity: 'sensor.b', type: 'line', stack: 'x' }] }).length, 0);
});

test('split: a chart type that can\'t split, several y axes or stacks get a warning', () => {
    const splitIssues = (config) => check(config).filter((i) => i.code === 'chart-split');
    const sources = [{ entity: 'sensor.a' }, { entity: 'sensor.b' }];
    assert.equal(splitIssues({ type: 'custom:lcards-chart', chart_type: 'line', split: {}, sources }).length, 0);
    assert.equal(splitIssues({ type: 'custom:lcards-chart', chart_type: 'pie', split: {}, sources }).length, 1);
    assert.equal(splitIssues({ type: 'custom:lcards-chart', chart_type: 'line', split: {}, yaxis: [{ id: 'a' }, { id: 'b', opposite: true }], sources }).length, 1);
    assert.equal(splitIssues({ type: 'custom:lcards-chart', chart_type: 'column', split: {}, sources: sources.map((x) => ({ ...x, stack: 't' })) }).length, 1);
    // the action
    assert.equal(check({ type: 'custom:lcards-button', tap_action: { action: 'split-chart', card: 'deck', split: 'toggle' } }).filter((i) => i.severity === 'error').length, 0);
    assert.equal(check({ type: 'custom:lcards-button', tap_action: { action: 'split-chart' } }).filter((i) => i.message.includes('split-chart needs card')).length, 1);
});

test('long-history: entity history over more than 24 h suggests 5-minute statistics', () => {
    const longIssues = (config) => check(config).filter((i) => i.code === 'long-history');
    const chart = (extra) => ({ type: 'custom:lcards-chart', sources: [{ entity: 'sensor.a' }], ...extra });
    assert.equal(longIssues(chart({})).length, 0); // the default 24 h
    assert.equal(longIssues(chart({ graph_span: '24h' })).length, 0);
    const [issue] = longIssues(chart({ graph_span: '7d' }));
    assert.equal(issue.path, 'sources[0]');
    assert.match(issue.message, /168 h window: about 22 MB/);
    assert.match(issue.message, /Period 5 minutes/);
    assert.equal(issue.severity, 'info');
    // grouping still downloads every change
    assert.match(longIssues(chart({ graph_span: '7d', sources: [{ entity: 'sensor.a', group_by: { duration: '1h' } }] }))[0].message, /after the download/);
    // statistics, attributes, latest-value types and timelines: no hint
    assert.equal(longIssues(chart({ graph_span: '7d', sources: [{ entity: 'sensor.a', statistics: { period: '5minute' } }] })).length, 0);
    assert.equal(longIssues(chart({ graph_span: '7d', sources: [{ entity: 'climate.a', attribute: 'current_temperature' }] })).length, 0);
    assert.equal(longIssues(chart({ graph_span: '7d', chart_type: 'gauge' })).length, 0);
    assert.equal(longIssues(chart({ graph_span: '7d', chart_type: 'rangeBar' })).length, 0);
});

test('jinja-state: a plain {{ states() }} read in text suggests a token (info)', () => {
    const hints = (config) => check(config).filter((i) => i.code === 'jinja-state');
    const own = hints({ type: 'custom:lcards-button', entity: 'sensor.t', text: { name: { content: "Temp {{ states('sensor.t') }} °C" } } });
    assert.equal(own.length, 1);
    assert.equal(own[0].severity, 'info');
    assert.equal(own[0].path, 'text.name.content');
    assert.match(own[0].message, /\{entity\.state\}/);
    assert.match(own[0].message, /display_format: raw/);
    const other = hints({ type: 'custom:lcards-elbow', text: { label: { content: '{{ states("light.desk") }}' } } });
    assert.match(other[0].message, /\{states\.light\.desk\.state\}/);
    assert.match(other[0].message, /triggers_update/);
    assert.match(other[0].message, /display_format: raw/);
    // more than a plain read, or not a token place: no hint
    assert.equal(hints({ type: 'custom:lcards-button', text: { a: { content: "{{ states('sensor.t') | float | round(1) }}" } } }).length, 0);
    assert.equal(hints({ type: 'custom:lcards-button', text: { a: { content: "{{ states('sensor.t') }} / {{ states('sensor.u') }}" } } }).length, 0);
    assert.equal(hints({ type: 'custom:lcards-button', text: { a: { content: "{% if is_state('a.b', 'on') %}{{ states('sensor.t') }}{% endif %}" } } }).length, 0);
    assert.equal(hints({ type: 'custom:lcards-data-grid', text: { a: { content: "{{ states('sensor.t') }}" } } }).length, 0);
});

test('a Jinja2 or token template on a number setting warns (only a JavaScript template is taken there)', () => {
    const base = { type: 'custom:lcards-button', entity: 'light.x', preset: 'lozenge' };
    const codes = (config) => check(config).filter(i => i.code === 'number-template').map(i => i.path);
    assert.deepEqual(codes({ ...base, style: { border: { width: '{{ states("sensor.a") }}' } } }), ['style.border.width']);
    assert.deepEqual(codes({ ...base, icon_style: { rotation: '{entity.state}' } }), ['icon_style.rotation']);
    // a JavaScript template, a number and map_range are what the setting takes
    assert.deepEqual(codes({ ...base, style: { border: { width: '[[[ return 4 ]]]' } }, icon_style: { rotation: 90, size: { map_range: { input: [0, 1], output: [1, 2] } } } }), []);
    // text and colours take every kind of template
    assert.deepEqual(codes({ ...base, text: { name: { content: '{{ states("sensor.a") }}', color: '{{ "red" }}' } } }), []);
    assert.equal(check({ ...base, style: { border: { width: '[[[ return 4 ]]]' } }, icon_style: { rotation: '[[[ return 4 ]]]' } }).filter(i => i.severity === 'error').length, 0);
});

test('forecast: clean on a weather entity and with an entity from a key; a warning on another entity; a chart source takes forecast and entity_key', () => {
    const of = (config) => check(config).filter(i => i.code === 'forecast-entity').map(i => i.path);
    const card = { type: 'custom:lcards-button', preset: 'lozenge', forecast: { offset: 24, type: 'auto' } };
    assert.deepEqual(check({ ...card, entity: 'weather.home' }), []);
    assert.deepEqual(of({ ...card, entity: 'sensor.temperature' }), ['forecast']);
    assert.deepEqual(of({ ...card, console: 'weather', entity: 'sensor.temperature', entity_key: 'place.weather' }), []);
    assert.deepEqual(of(card), []);
    // the offset follows a console key, as any number setting does
    assert.deepEqual(check({ type: 'custom:lcards-slider', console: 'weather', entity: 'weather.home', forecast: { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } } }), []);
    assert.ok(check({ ...card, entity: 'weather.home', forecast: { offset: 1, type: 'weekly' } }).some(i => i.severity === 'error'));
    // a chart source: a forecast, and an entity from a key (with or without one of its own)
    const chart = { type: 'custom:lcards-chart', console: 'weather', graph_span: '48h', span: { start: 'hour' } };
    assert.deepEqual(check({ ...chart, sources: [{ entity: 'weather.home', forecast: { type: 'hourly' }, attribute: 'temperature' }] }), []);
    assert.deepEqual(check({ ...chart, sources: [{ entity_key: 'place.weather', forecast: { type: 'daily' }, attribute: 'templow', name: 'Low' }] }), []);
    assert.deepEqual(check({ ...chart, sources: [{ entity: 'weather.home', entity_key: 'place.weather', forecast: {} }] }), []);
    assert.deepEqual(check({ ...chart, sources: [{ place: 'home', attribute_key: 'reading.shown', forecast: { type: 'hourly', record: true } }] }), []);
    // (an entity's forecast has no record: the key belongs to a place)
    assert.deepEqual(check({ ...chart, sources: [{ entity: 'weather.home', forecast: { record: true } }] }).filter(i => i.code === 'unknown-key').map(i => i.path), ['sources[0].forecast.record']);
    const { console: _c, ...bare } = chart;
    assert.deepEqual(check({ ...bare, sources: [{ entity: 'weather.home', attribute_key: 'reading.shown' }] }).filter(i => i.code === 'console-key').map(i => i.path), ['sources[0].attribute_key']);
    assert.deepEqual(check({ ...bare, sources: [{ entity_key: 'place.weather', forecast: {} }] }).filter(i => i.code === 'console-key').map(i => i.path), ['sources[0].entity_key']);
});

test('a place: the button, elbow and slider show one, a chart source plots one; its key needs a console', () => {
    for (const type of ['button', 'elbow', 'slider']) {
        const card = { type: `custom:lcards-${type}`, place: 'toronto', forecast: { offset: -6 } };
        assert.deepEqual(check(card).filter(i => i.severity === 'error' || i.code === 'forecast-entity'), [], type);
        assert.deepEqual(check({ ...card, place_key: 'place' }).filter(i => i.code === 'console-key').map(i => i.path), ['place_key'], type);
        assert.ok(check({ ...card, place: 'Toronto Islands' }).some(i => i.severity === 'error' && i.path === 'place'), type);
    }
    const chart = { type: 'custom:lcards-chart', console: 'weather', sources: [{ place_key: 'place', place: 'home', attribute: 'wind_speed', name: 'WIND', color: 'var(--lcars-orange)' }, { place: 'home', entity: 'weather.home', forecast: { type: 'hourly' } }] };
    assert.deepEqual(check(chart), []);
    const { console: _c, ...bare } = chart;
    assert.deepEqual(check(bare).filter(i => i.code === 'console-key').map(i => i.path), ['sources[0].place_key']);
    // a band of a place that a key names, too
    const band = { type: 'custom:lcards-chart', sources: [{ entity: 'sensor.a' }], state_bands: [{ place_key: 'place' }], value_bands: [{ min: 1, max: 2 }, { place_key: 'place' }] };
    assert.deepEqual(check(band).map(i => i.path), ['state_bands[0].place_key', 'value_bands[1].place_key']);
    assert.deepEqual(check({ ...band, console: 'wx' }), []);
});

test('console keys: a card with console checks clean; a key, a set-state or a slider key with no console to belong to warns', () => {
    const keyed = {
        type: 'custom:lcards-button', preset: 'lozenge',
        style: { border: { width: { map_range: { key: 'level', input: [0, 100], output: [0, 16], default: 4 } } } },
        show_icon: { when: { key: 'layer.clouds.on', state: true } },
        tap_action: { action: 'set-state', key: 'level', step: 10, min: 0, max: 100 },
    };
    const of = (config) => check(config).filter(i => i.code === 'console-key').map(i => i.path).sort();
    // with a console the config is valid as a whole: the schema knows key, console and set-state
    assert.deepEqual(check({ ...keyed, console: 'weather' }), []);
    assert.deepEqual(of(keyed), ['show_icon.when.key', 'style.border.width.map_range.key', 'tap_action.action']);
    // a value or an action that names its own console needs none on the card
    assert.deepEqual(of({
        type: 'custom:lcards-button', preset: 'lozenge',
        style: { border: { width: { map_range: { key: 'level', console: 'energy', default: 4 } } } },
        tap_action: { action: 'set-state', console: 'energy', key: 'level', toggle: true },
    }), []);
    // a slider's key target
    assert.deepEqual(of({ type: 'custom:lcards-slider', control: { key: 'time.offset', min: 0, max: 10 } }), ['control.key']);
    // a card's entity from a key (entity_key): the five cards with a card entity take it
    for (const type of ['button', 'elbow', 'slider', 'select-menu', 'keypad']) {
        const followed = { type: `custom:lcards-${type}`, entity_key: 'place.weather' };
        assert.deepEqual(of(followed), ['entity_key'], type);
        assert.deepEqual(check({ ...followed, console: 'weather' }).filter(i => i.severity === 'error'), [], type);
    }
    // a {console:key} token in a text
    const worded = { type: 'custom:lcards-button', preset: 'lozenge', text: { name: { content: 'AT {console:place.name}', show: true } } };
    assert.deepEqual(of(worded), ['text.name.content']);
    assert.deepEqual(check({ ...worded, console: 'weather' }), []);
    // ...and a card without one does not know the key
    assert.ok(check({ type: 'custom:lcards-chart', console: 'weather', entity_key: 'place.weather', sources: [{ entity: 'sensor.a' }] }).some(i => i.path === 'entity_key'));
    assert.ok(check({ type: 'custom:lcards-button', console: 'weather', entity_key: 'Place Weather' }).some(i => i.severity === 'error' && i.path === 'entity_key'));
    assert.deepEqual(check({ type: 'custom:lcards-slider', console: 'weather', control: { key: 'time.offset', min: -24, max: 24, step: 1, default: 0, reset_after: 300 } }), []);
    // the astrometrics card, in the shape the editors write
    assert.deepEqual(check({
        type: 'custom:lcards-astrometrics-card', console: 'weather',
        objects: [{ type: 'sphere', id: 'shell', radius: 20, opacity: { map_range: { key: 'layer.clouds.opacity', default: 0.5 } } }],
    }), []);
    // a bad key or console name is a schema error
    assert.ok(check({ ...keyed, console: 'Weather Console' }).some(i => i.severity === 'error' && i.path === 'console'));
});

test('astrometrics: a sphere layer names a weather layer of the catalogue', () => {
    assert.deepEqual(registries.weather_layers.ids.filter((id) => ['clouds', 'precipitation', 'radar_north_america', 'air_temperature'].includes(id)).length, 4);
    assert.equal(registries.weather_layers.aliases.rain, 'precipitation');
    const astro = (extra) => ({ type: 'custom:lcards-astrometrics-card', ...extra });
    const out = messages(check(astro({
        objects: [{
            type: 'sphere', id: 'earth', radius: 15, image: 'builtin:earth_blue_marble',
            layers: [
                { layer: 'clouds', time: 'latest' },
                { layer: 'rain' },                       // an alias
                { layer: 'Radar-North-America' },        // the hyphen form
                { layer: 'user_local_radar' },           // an administrator's own layer: known only to their Home Assistant
                { layer: 'cluods' },
                { id: 'mine', src: '/local/my-layer.png' },
            ],
        }],
        source_tags: { position: 'top-left', max: 3 },
    })));
    assert.deepEqual(out.filter((m) => m.includes('layers[')), ['warning objects[0].layers[4].layer: unknown weather layer "cluods" (did you mean "clouds"?)'], out.join('\n'));
    assert.equal(out.filter((m) => m.startsWith('error')).length, 0, out.join('\n'));
});

test('astrometrics: a layer on a map is checked as one on a sphere is, and an areas object names a feed of the catalogue', () => {
    assert.ok(registries.weather_layers.area_feeds.includes('alerts_canada'));
    const out = messages(check({
        type: 'custom:lcards-astrometrics-card',
        objects: [
            { type: 'map', id: 'region', latlon: [43.65, -79.38], span: 1300, size: 60, layers: [{ layer: 'radar_north_america' }, { layer: 'rain' }, { layer: 'raddar' }, { layer: 'user_mine' }] },
            { type: 'areas', id: 'alerts', object: 'region', feed: 'alerts_canada' },
            { type: 'areas', id: 'typo', object: 'region', feed: 'alerts_canda' },
            { type: 'areas', id: 'own', object: 'region', feed: 'user_my_alerts' },
        ],
    }));
    assert.deepEqual(out.filter((m) => m.includes('layer') || m.includes('feed')), [
        'warning objects[0].layers[2].layer: unknown weather layer "raddar"',
        'warning objects[2].feed: unknown alert feed "alerts_canda" (did you mean "alerts_canada"?)',
    ], out.join('\n'));
    assert.equal(out.filter((m) => m.startsWith('error')).length, 0, out.join('\n'));
});

test('console keys: a key whose starting value is written differently in two places of one config warns', () => {
    const slider = (over = {}) => ({ type: 'custom:lcards-slider', console: 'weather', preset: 'shaped-horizontal', control: { key: 'layer.clouds.opacity', min: 0, max: 1, step: 0.05, default: 0.5, ...over } });
    const globe = (binding) => ({ type: 'custom:lcards-astrometrics-card', console: 'weather', objects: [{ type: 'sphere', id: 'earth', radius: 15, layers: [{ id: 'clouds', layer: 'clouds', opacity: binding }] }] });
    const step = (over = {}) => ({ type: 'custom:lcards-button', console: 'weather', preset: 'lozenge', tap_action: { action: 'set-state', key: 'layer.clouds.opacity', step: 0.1, min: 0, max: 1, default: 0.5, ...over } });
    const of = (cards) => check({ type: 'sections', cards }).filter((i) => i.code === 'console-default').map((i) => `${i.path}: ${i.message}`);
    // the same everywhere: clean
    assert.deepEqual(of([slider(), globe({ map_range: { key: 'layer.clouds.opacity', default: 0.5, smooth: 300 } }), step()]), []);
    // the display starts at another value than its slider shows
    assert.deepEqual(of([slider(), globe({ map_range: { key: 'layer.clouds.opacity', default: 0.8 } }), step({ default: 0.2 })]), [
        'cards[1].objects[0].layers[0].opacity.map_range.default: the console key "layer.clouds.opacity" starts at 0.8 here and at 0.5 in cards[0].control.default: while the key has no value the two disagree (a declared console gives every card its declared default)',
        'cards[2].tap_action.default: the console key "layer.clouds.opacity" starts at 0.2 here and at 0.5 in cards[0].control.default: while the key has no value the two disagree (a declared console gives every card its declared default)',
    ]);
    // a binding that turns the key's value into something else has a default of its own kind: not compared
    assert.deepEqual(of([slider(), globe({ map_range: { key: 'layer.clouds.opacity', input: [0, 1], output: [0.2, 1], default: 0.9 } })]), []);
    // another console's key of the same name is another key
    assert.deepEqual(of([slider(), { ...slider({ default: 1 }), console: 'other' }]), []);
});

test('astrometrics: day and night shading needs a body, and night needs the shading', () => {
    const astro = (sphere) => ({ type: 'custom:lcards-astrometrics-card', objects: [{ type: 'sphere', id: 'earth', radius: 15, image: 'builtin:earth_blue_marble', ...sphere }] });
    assert.deepEqual(messages(check(astro({ body: 'earth', lighting: 'sun', atmosphere: true, night: { image: 'builtin:earth_night_lights', shade: 0.8, terminator: 8 }, layers: [{ src: '/local/clouds.png', lit: true }] }))), []);
    assert.deepEqual(messages(check(astro({ atmosphere: { color: 'var(--lcars-blue)', thickness: 0.05, intensity: { map_range: { entity: 'input_number.lcards_test_shields', output: [0, 2] } } } }))), []);
    assert.deepEqual(messages(check(astro({ lighting: 'sun' }))), ['warning objects[0].lighting: lighting: sun needs body: (the real body whose Sun this is, such as earth); without it the sphere is evenly lit']);
    assert.deepEqual(messages(check(astro({ body: 'earth', night: { shade: 0.5 } }))), ['warning objects[0].night: night is for a sphere with lighting: sun']);
    assert.ok(messages(check(astro({ body: 'earth', lighting: 'sun', night: { image: 'builtin:earth_nite_lights' } }))).some((m) => m.includes('unknown built-in image')));
    assert.ok(messages(check(astro({ lighting: 'moon' }))).some((m) => m.startsWith('error objects[0].lighting')));
});

test('the Live Earth starter: a lit globe held still, its layers and satellites as asked, clean in the checker', async () => {
    const { default: liveEarth } = await import('../../src/core/astrometrics/starters/scene-live-earth.js');
    const card = (params) => {
        const f = liveEarth.build({ ...Object.fromEntries(liveEarth.params.map((p) => [p.key, p.default])), ...params });
        return { type: 'custom:lcards-astrometrics-card', clock: f.clock, camera: { ...f.camera, views: f.views }, backdrop: f.backdrop, points: f.points, objects: f.objects };
    };
    const plain = card({});
    assert.deepEqual(messages(check(plain)), []);
    const earth = plain.objects[0];
    assert.deepEqual([earth.body, earth.turn, earth.lighting, earth.night.image], ['earth', false, 'sun', 'builtin:earth_night_lights']);
    // clouds darken with the planet; the home reticle follows zone.home
    assert.deepEqual(earth.layers, [{ layer: 'clouds', blend: 'screen', lit: true }]);
    assert.deepEqual(plain.points.map((p) => [p.id, p.entity]), [['home', 'zone.home']]);
    // the view faces the longitude and looks down from the latitude given
    const toronto = card({ longitude: -79.4, latitude: 43.7, layers: 'Air-Temperature, rain,clouds , clouds', home: '', satellites: 'yes' });
    assert.deepEqual(messages(check(toronto)), []);
    assert.deepEqual([toronto.camera.views.earth.yaw, toronto.camera.views.earth.tilt], [-79.4, 43.7]);
    assert.deepEqual(toronto.objects[0].layers, [{ layer: 'air_temperature' }, { layer: 'rain' }, { layer: 'clouds', blend: 'screen', lit: true }]);
    assert.deepEqual(toronto.points.map((p) => p.id), ['iss', 'tiangong', 'hubble']);
    // no layers at all: still the lit Earth
    const bare = card({ layers: '' });
    assert.equal(bare.objects[0].layers, undefined);
    assert.deepEqual(messages(check(bare)), []);
});

test('a list of conditions: each one that reads a console key needs a console', async () => {
    const { consoleKeyIssues } = await import('../../scripts/lib/config-validator.js');
    const card = { type: 'custom:lcards-button', show_icon: { when: [{ key: 'place', state: 'toronto' }, { key: 'night', console: 'house' }, { entity: 'light.a', state: 'on' }] } };
    assert.deepEqual(consoleKeyIssues(card).map((i) => i.path), ['show_icon.when[0].key']);
    assert.deepEqual(consoleKeyIssues({ ...card, console: 'wx' }), []);
    // (a tile's scroll_into_view is read by the layout it sits in, with the layout's console)
    const tile = { type: 'custom:lcards-button', view_layout: { scroll_into_view: { when: { key: 'place', state: 'a' } } } };
    assert.deepEqual(consoleKeyIssues(tile), []);
    assert.deepEqual(consoleKeyIssues({ type: 'custom:lcards-layout-card', cards: [tile] }).map((i) => i.path), ['cards[0].view_layout.scroll_into_view.when']);
    assert.deepEqual(consoleKeyIssues({ type: 'custom:lcards-layout-card', console: 'wx', cards: [tile] }), []);
    // one condition, as before
    assert.deepEqual(consoleKeyIssues({ type: 'custom:lcards-button', show_icon: { when: { key: 'place', state: 'a' } } }).map((i) => i.path), ['show_icon.when.key']);
});

test('astrometrics: a point that stands where another stands, and a view that stands over a point', () => {
    const astro = (focus, view = { target: 'focus', distance: 80 }) => ({
        type: 'custom:lcards-astrometrics-card', console: 'c',
        camera: { view: 'v', views: { v: view } },
        points: [{ id: 'toronto', latlon: [43.65, -79.38], object: 'region' }, { id: 'focus', latlon: focus, object: 'region', marker: 'none' }],
        objects: [{ type: 'map', id: 'region', latlon: [43.65, -79.38], span: 1300 }]
    });
    // by id, by a console key, and both (the point beside the key is used while the key has no value)
    assert.deepEqual(messages(check(astro({ point: 'toronto' }))), []);
    assert.deepEqual(messages(check(astro({ point_key: 'place.point' }))), []);
    assert.deepEqual(messages(check(astro({ point_key: 'place.point', point: 'toronto', console: 'other' }))), []);
    // it is no entity binding: nothing asks for an entity
    assert.ok(!messages(check(astro({ point_key: 'place.point', point: 'toronto' }))).some((m) => m.includes('reads an entity')));
    // a point that is not there, and a point that names itself
    assert.ok(messages(check(astro({ point: 'toronot' }))).some((m) => m.startsWith('error points[1].latlon.point: no point "toronot"')));
    assert.ok(messages(check(astro({ point: 'focus' }))).some((m) => m.includes('cannot stand where it stands itself')));
    // neither a point nor a key is no form at all
    assert.ok(messages(check(astro({ console: 'other' }))).some((m) => m.startsWith('error points[1].latlon')));
    // a view stands over a point, which has to exist
    assert.deepEqual(messages(check(astro({ point: 'toronto' }, { target: [0, 0, 0], over: 'focus', distance: 90 }))), []);
    assert.ok(messages(check(astro({ point: 'toronto' }, { target: [0, 0, 0], over: 'nowhere', distance: 90 }))).some((m) => m.startsWith('error camera.views.v.over: no point "nowhere"')));
});
