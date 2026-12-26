/**
 * Sphere layers, the pure part: the layer list, a loop's place in time, the slots
 * and the texture budget (src/core/astrometrics/layers/layer-list.js), and the
 * live keys addressed by layer id (names.js, bindings.js).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLayers, loopAt, assignSlots, textureBytes, loadWidth, detailWidth, boxUv, WHOLE_BOX, TextureBudget, SLOTS, BUDGET_BYTES } from '../../src/core/astrometrics/layers/layer-list.js';
import { layerIds, layerLiveKey, parseLayerLiveKey, usesLayers } from '../../src/core/astrometrics/names.js';
import { parseExtent } from '../../src/core/services/WeatherLayerService.js';
import { collectBindings, settingConfig, bindingKey } from '../../src/core/astrometrics/bindings.js';

test('the layer list: ids, a still picture or a loop, defaults and limits', () => {
    const layers = normalizeLayers([
        { id: 'sst', src: '/local/sst.png', opacity: 0.6 },
        { src: '/local/b.png', blend: 'screen', visible: false },
        { id: 'radar', frames: ['/a.png', '/b.png', '/c.png'], interval: 300, crossfade: 800 },
        { id: 'none' },
        { id: 'sst', src: '/local/again.png' },
        null,
    ]);
    assert.deepEqual(layers.map((l) => l.id), ['sst', 'layer#2', 'radar']);
    assert.deepEqual(layers[0], { id: 'sst', frames: ['/local/sst.png'], layer: null, time: 'clock', interval: 400, crossfade: 800, opacity: 0.6, visible: true, blend: 0, lit: false });
    assert.equal(layers[1].blend, 2);
    assert.equal(layers[1].visible, false);
    // a loop's fade is never longer than its step
    assert.equal(layers[2].crossfade, 300);
    // a visible that still follows something (no value yet) is hidden
    assert.equal(normalizeLayers([{ src: '/a.png', visible: { when: { key: 'x', state: true } } }])[0].visible, false);
    assert.deepEqual(normalizeLayers(undefined), []);
});

test('live keys are addressed by layer id, dots and all', () => {
    assert.deepEqual(layerIds([{ id: 'a' }, {}, { id: '' }]), ['a', 'layer#2', 'layer#3']);
    assert.equal(layerLiveKey('clouds', 'opacity'), 'layers.clouds.opacity');
    assert.deepEqual(parseLayerLiveKey('layers.clouds.opacity'), { layer: 'clouds', key: 'opacity' });
    assert.deepEqual(parseLayerLiveKey('layers.sea.temp.visible'), { layer: 'sea.temp', key: 'visible' });
    assert.equal(parseLayerLiveKey('layers.clouds.blend'), null);
    assert.equal(parseLayerLiveKey('opacity'), null);
    assert.equal(usesLayers({ objects: [{ type: 'sphere', layers: [{ src: 'x' }] }] }), true);
    assert.equal(usesLayers({ objects: [{ type: 'sphere', layers: [] }, { type: 'glow' }] }), false);
    // the planet look is in the same chunk: an atmosphere, day and night, or a night map
    assert.equal(usesLayers({ objects: [{ type: 'sphere', atmosphere: true }] }), true);
    assert.equal(usesLayers({ objects: [{ type: 'sphere', atmosphere: { intensity: 0.5 } }] }), true);
    assert.equal(usesLayers({ objects: [{ type: 'sphere', lighting: 'sun', body: 'earth' }] }), true);
    assert.equal(usesLayers({ objects: [{ type: 'sphere', night: { image: 'builtin:earth_night_lights' } }] }), true);
    assert.equal(usesLayers({ objects: [{ type: 'sphere', lighting: 'none', atmosphere: false, night: { shade: 0.5 } }] }), false);
    assert.equal(usesLayers({ objects: [{ type: 'system', id: 's', objects: [{ type: 'sphere', layers: [{ src: 'x' }] }] }] }), true);
});

test('a loop rests on each picture, then fades to the next, and wraps', () => {
    assert.deepEqual(loopAt(1, 400, 400, 5000), { from: 0, to: 0, mix: 0 });
    assert.deepEqual(loopAt(8, 400, 200, 0), { from: 0, to: 1, mix: 0 });
    assert.deepEqual(loopAt(8, 400, 200, 199), { from: 0, to: 1, mix: 0 });
    assert.equal(loopAt(8, 400, 200, 300).mix, 0.5);
    assert.deepEqual(loopAt(8, 400, 200, 400), { from: 1, to: 2, mix: 0 });
    assert.deepEqual(loopAt(8, 400, 200, 7 * 400 + 300), { from: 7, to: 0, mix: 0.5 });
    assert.deepEqual(loopAt(8, 400, 0, 350), { from: 0, to: 1, mix: 0 });
    // a continuous crossfade (the spike's play mode)
    assert.equal(loopAt(8, 400, 400, 100).mix, 0.25);
});

test('slots: a still layer takes one, a crossfading layer two, hidden ones none', () => {
    const still = { weight: 0.5, blend: 0, from: 0, to: 0, mix: 0 };
    const hidden = { weight: 0, blend: 0, from: 0, to: 0, mix: 0 };
    const fading = { weight: 1, blend: 1, from: 2, to: 3, mix: 0.25 };
    const slots = assignSlots([still, hidden, fading], SLOTS);
    assert.deepEqual(slots.map((s) => [s.layer, s.frame]), [[0, 0], [2, 2], [2, 3]]);
    assert.equal(slots[0].weight, 0.5);
    assert.equal(slots[1].blend, 1);
});

test('slots: the two weights of a crossfade blend to the mixed picture', () => {
    for (const [weight, mix] of [[1, 0.25], [0.6, 0.5], [0.3, 0.9], [1, 0.999]]) {
        const [a, b] = assignSlots([{ weight, blend: 0, from: 0, to: 1, mix }], SLOTS);
        // base 0.2, old picture 0.9, new picture 0.4, blended in turn
        const inTurn = (0.2 * (1 - a.weight) + 0.9 * a.weight) * (1 - b.weight) + 0.4 * b.weight;
        const once = 0.2 * (1 - weight) + (0.9 * (1 - mix) + 0.4 * mix) * weight;
        assert.ok(Math.abs(inTurn - once) < 1e-9, `${weight} ${mix}: ${inTurn} against ${once}`);
    }
});

test('slots: when they run out the lowest crossfading layers cut, and no layer is dropped', () => {
    const fading = (/** @type {number} */ n) => ({ weight: 1, blend: 0, from: n, to: n + 1, mix: 0.5 });
    // five crossfading layers want ten slots: the two lowest cut to their new picture
    const slots = assignSlots([fading(0), fading(10), fading(20), fading(30), fading(40)], SLOTS);
    assert.equal(slots.length, 8);
    assert.deepEqual(slots.map((s) => [s.layer, s.frame]), [[0, 1], [1, 11], [2, 20], [2, 21], [3, 30], [3, 31], [4, 40], [4, 41]]);
    // nine still layers fit two passes
    const nine = Array.from({ length: 9 }, () => ({ weight: 1, blend: 0, from: 0, to: 0, mix: 0 }));
    assert.equal(assignSlots(nine, SLOTS * 2).length, 9);
    // eight crossfading layers in one pass: all cut, all still drawn
    const eight = assignSlots(Array.from({ length: 8 }, (_, i) => fading(i)), SLOTS);
    assert.deepEqual(eight.map((s) => s.layer), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('texture size and the width a loop loads at', () => {
    // the spike's figures: 10.7 MB at 2048 wide with mipmaps, 2.7 MB at 1024
    assert.equal(Math.round(textureBytes(2048, 1024) / 1e5) / 10, 11.2);
    assert.equal(Math.round(textureBytes(2048, 1024) / 1024 / 1024 * 10) / 10, 10.7);
    assert.equal(Math.round(textureBytes(1024, 512) / 1024 / 1024 * 10) / 10, 2.7);
    assert.equal(textureBytes(2048, 1024, false), 2048 * 1024 * 4);
    assert.equal(loadWidth(8, 0), 2048);
    assert.equal(loadWidth(24, 0), 2048);
    assert.equal(loadWidth(25, 0), 1024);
    assert.equal(loadWidth(8, BUDGET_BYTES - 5 * textureBytes(2048, 1024)), 1024);
});

test('a picture of a box: where it lies on the body, and the width it loads at on a map', () => {
    // the globe, and anything that is not a box, is the whole body
    assert.equal(boxUv(null), WHOLE_BOX);
    assert.equal(boxUv([10, 0, -10, 5]), WHOLE_BOX);
    assert.equal(boxUv([0, 0, 200, 5]), WHOLE_BOX);
    assert.deepEqual(boxUv([-180, -90, 180, 90]), [0, 0, 1, 1]);
    // a quarter of the globe, from the middle to the east and the north pole
    assert.deepEqual(boxUv([0, 0, 180, 90]), [0.5, 0.5, 2, 2]);
    const [u, v, su, sv] = boxUv([-170.32, 16.93, -50, 67.19]);
    const at = (lon, lat) => [((lon + 180) / 360 - u) * su, ((lat + 90) / 180 - v) * sv];
    assert.deepEqual(at(-170.32, 16.93).map((n) => +n.toFixed(6)), [0, 0], 'the south-west corner is the picture\'s corner');
    assert.deepEqual(at(-50, 67.19).map((n) => +n.toFixed(6)), [1, 1]);
    assert.ok(at(0, 50)[0] > 1 && at(-100, 0)[1] < 0, 'outside the box is outside the picture');
    // the endpoint's header
    assert.deepEqual(parseExtent('-170.32,16.93,-50,67.19'), [-170.32, 16.93, -50, 67.19]);
    assert.equal(parseExtent(null), null);
    assert.equal(parseExtent('1,2,3'), null);
    assert.equal(parseExtent('a,b,c,d'), null);
    assert.equal(parseExtent('170,0,-170,10'), null);
    // on a map a box loads at its own width while two fit in the budget; a small load stays small
    assert.equal(detailWidth(2048, [4096, 1711], 2, 0), 4096);
    assert.equal(detailWidth(2048, [2048, 1024], 2, 0), 2048, 'a picture no wider gains nothing');
    assert.equal(detailWidth(2048, [8192, 4096], 2, 0), 4096, 'never wider than 4096');
    assert.equal(detailWidth(2048, [4096, 1711], 2, BUDGET_BYTES - textureBytes(4096, 1711)), 2048, 'two do not fit: the usual width');
    assert.equal(detailWidth(1024, [4096, 1711], 2, 0), 1024, 'a page short of room stays small');
    assert.equal(detailWidth(2048, undefined, 2, 0), 2048);
});

test('the budget lets go of idle pictures, least recently used first, and never one in use', () => {
    const budget = new TextureBudget(100);
    /** @type {string[]} */
    const freed = [];
    const [a, b, c, d] = [{}, {}, {}, {}];
    budget.add(a, 40, () => freed.push('a'));
    budget.add(b, 40, () => freed.push('b'));
    assert.equal(budget.bytes, 80);
    budget.use(a, false);
    budget.use(b, false);
    budget.use(a, true);
    budget.use(a, false);
    // a was used after b: b goes first
    budget.add(c, 40, () => freed.push('c'));
    assert.deepEqual(freed, ['b']);
    assert.equal(budget.bytes, 80);
    // everything in use: over the limit, nothing is taken from under a layer
    budget.use(a, true);
    budget.add(d, 40, () => freed.push('d'));
    assert.deepEqual(freed, ['b']);
    assert.equal(budget.bytes, 120);
    assert.equal(budget.inUse, 120);
    // a layer hides: its picture goes at once while the page is over
    budget.use(c, false);
    assert.deepEqual(freed, ['b', 'c']);
    budget.remove(a);
    assert.equal(budget.bytes, 40);
});

test('a layer\'s opacity and visible are live bindings named by layer id; a followed visible builds hidden', () => {
    const config = {
        console: 'weather',
        objects: [{
            type: 'sphere', id: 'earth',
            layers: [
                { id: 'sst', src: '/a.png', opacity: { key: 'sst.opacity', default: 0.6 } },
                { id: 'clouds', src: '/b.png', visible: { when: { key: 'clouds.on', state: true } }, opacity: { map_range: { entity: 'input_number.x', output: [0, 1] } } },
                { src: '/c.png', visible: '[[[ return true ]]]', blend: 'screen' },
            ],
        }],
    };
    const bindings = collectBindings(config);
    assert.deepEqual(bindings.map((b) => [b.liveKey, b.live, b.kind]), [
        ['layers.sst.opacity', true, 'number'],
        ['layers.clouds.visible', true, 'bool'],
        ['layers.clouds.opacity', true, 'number'],
        ['layers.layer#3.visible', true, 'bool'],
    ]);
    assert.deepEqual(bindings[0].entities, ['console!weather!sst.opacity']);
    assert.equal(bindings[1].smooth, 600);
    // reordering the list moves no live key
    const moved = collectBindings({ ...config, objects: [{ ...config.objects[0], layers: [config.objects[0].layers[1], config.objects[0].layers[0]] }] });
    assert.deepEqual(moved.map((b) => b.liveKey), ['layers.clouds.visible', 'layers.clouds.opacity', 'layers.sst.opacity']);
    // built before any value: the opacity at its default, a followed visible hidden
    const built = settingConfig(config, bindings, new Map()).objects[0].layers;
    assert.equal(built[0].opacity, undefined);
    assert.equal(built[1].visible, false);
    assert.equal(built[2].visible, false);
    // values in: the opacity as it is (the layer set takes it live as well)
    const values = new Map([[bindingKey(bindings[0]), 0.3]]);
    assert.equal(settingConfig(config, bindings, values).objects[0].layers[0].opacity, 0.3);
    // a blend is not a setting that follows
    assert.equal(bindings.some((b) => b.path.includes('blend')), false);
});
