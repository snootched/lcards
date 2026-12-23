/**
 * The Borg assault scene's layout (borg-assault-layout.js): which parts of the
 * dashboard become targets, when each is hit, the pieces that come loose, and
 * the ending once the whole screen is taken.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    assaultSections, perimeterPoint, buildBorgAssaultLayout,
    ASSAULT_CUBE, ASSAULT_MAX_TARGETS, ASSAULT_MAX_SHARDS, ASSAULT_CUT_MS, ASSAULT_BOLT_MS, ASSAULT_END_MS,
} from '../../src/core/screen-effects/effects/borg-assault-layout.js';

const W = 1440, H = 900;
/** A dashboard of 4 x 3 cards with gaps */
const cards = () => {
    const out = [];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) out.push({ x: 20 + c * 355, y: 20 + r * 290, w: 335, h: 270 });
    return out;
};

describe('assaultSections', () => {
    it('keeps cards, drops containers that hold two or more of them', () => {
        const list = [...cards(), { x: 10, y: 10, w: 1420, h: 880 }];
        const sections = assaultSections(list, W, H);
        assert.equal(sections.length, 12);
        assert.ok(sections.every((s) => s.w < 400));
    });

    it('keeps one of a card and its wrapper of the same size', () => {
        const list = cards();
        const sections = assaultSections([...list, { ...list[0] }], W, H);
        assert.equal(sections.length, 12);
    });

    it('splits a large card and skips tiny ones', () => {
        const sections = assaultSections([{ x: 0, y: 0, w: 1440, h: 300 }, { x: 0, y: 320, w: 30, h: 30 },
            ...cards().slice(0, 5).map((c) => ({ ...c, y: c.y + 400 }))], W, H);
        const top = sections.filter((s) => s.y < 300);
        assert.ok(top.length >= 4, `the wide card is ${top.length} sections`);
        assert.ok(top.every((s) => s.w <= W * 0.26 + 1));
        assert.ok(!sections.some((s) => s.w === 30));
    });

    it('clips to the screen', () => {
        const sections = assaultSections(cards().map((c) => ({ ...c, x: c.x + 200 })), W, H);
        assert.ok(sections.every((s) => s.x >= 0 && s.x + s.w <= W + 0.01));
    });

    it('without cards: a grid over the screen', () => {
        for (const rects of [[], undefined, [{ x: 0, y: 0, w: 100, h: 100 }]]) {
            const sections = assaultSections(/** @type {any} */ (rects), W, H);
            assert.equal(sections.length, 15);
        }
        assert.equal(assaultSections([], 600, 1000).length, 15, 'portrait too');
    });
});

describe('perimeterPoint', () => {
    it('goes clockwise from the top left corner', () => {
        assert.deepEqual(perimeterPoint(100, 100, 40, 20, 0), [60, 80]);
        assert.deepEqual(perimeterPoint(100, 100, 40, 20, 80 / 240), [140, 80]);
        assert.deepEqual(perimeterPoint(100, 100, 40, 20, 120 / 240), [140, 120]);
        assert.deepEqual(perimeterPoint(100, 100, 40, 20, 200 / 240), [60, 120]);
        assert.deepEqual(perimeterPoint(100, 100, 40, 20, 1), [60, 80]);
        assert.deepEqual(perimeterPoint(100, 100, 40, 20, 5), [60, 80], 'clamped');
    });
});

describe('buildBorgAssaultLayout', () => {
    it('is the same for the same seed, different for another', () => {
        const a = buildBorgAssaultLayout(W, H, cards(), { seed: 5 });
        const b = buildBorgAssaultLayout(W, H, cards(), { seed: 5 });
        const c = buildBorgAssaultLayout(W, H, cards(), { seed: 6 });
        assert.deepEqual(a, b);
        assert.notDeepEqual(a.targets.map((t) => t.x), c.targets.map((t) => t.x));
    });

    it('puts the cube where the model layer draws it', () => {
        const { cube } = buildBorgAssaultLayout(W, H, cards(), { seed: 1 });
        assert.equal(cube.x, W * ASSAULT_CUBE.at[0]);
        assert.equal(cube.y, H * ASSAULT_CUBE.at[1]);
        assert.equal(cube.unit, H * ASSAULT_CUBE.unit);
    });

    it('by default takes every section the cube is not in front of, then ends', () => {
        const layout = buildBorgAssaultLayout(W, H, cards(), { seed: 2 });
        const { cube } = layout;
        assert.equal(layout.targets.length, 8, 'twelve cards, four of them behind the cube');
        assert.ok(layout.targets.every((t) => Math.abs(t.x - cube.x) > cube.unit * 1.5 || Math.abs(t.y - cube.y) > cube.unit * 1.6));
        assert.ok(Number.isFinite(layout.endAt));
        assert.ok(layout.endAt > Math.max(...layout.targets.map((t) => t.openAt)));
        assert.ok(layout.settledAt >= layout.endAt + ASSAULT_END_MS);
    });

    it('targetCount takes that many and has no ending; ending: none never ends', () => {
        const some = buildBorgAssaultLayout(W, H, cards(), { seed: 2, targetCount: 4 });
        assert.equal(some.targets.length, 4);
        assert.equal(some.endAt, Infinity);
        assert.ok(Number.isFinite(some.settledAt));
        assert.equal(buildBorgAssaultLayout(W, H, cards(), { seed: 2, ending: 'none' }).endAt, Infinity);
    });

    it('shots come one after another, faster as the attack goes on', () => {
        const { targets } = buildBorgAssaultLayout(W, H, [], { seed: 3, interval: 1000 });
        const gaps = targets.slice(1).map((t, i) => t.fireAt - targets[i].fireAt);
        assert.ok(gaps.every((g) => g > 0));
        assert.ok(gaps[gaps.length - 1] < gaps[0], 'the last gap is shorter than the first');
        assert.ok(Math.min(...gaps) >= 1000 * 0.33 * 0.75 - 1, 'never under a third of the interval');
    });

    it('attack: cut gives one piece per target, pulled to where the beam came from', () => {
        const { targets, shards } = buildBorgAssaultLayout(W, H, cards(), { seed: 4, attack: 'cut' });
        assert.ok(targets.every((t) => t.mode === 0 && t.openAt === t.fireAt + ASSAULT_CUT_MS + 120));
        assert.equal(shards.length, targets.length);
        shards.forEach((s, i) => { assert.equal(s.kind, 0); assert.equal(s.vx, targets[i].ex); assert.equal(s.vy, targets[i].ey); });
    });

    it('attack: blast breaks each target into shards that fly away from the hit', () => {
        const { targets, shards } = buildBorgAssaultLayout(W, H, cards(), { seed: 4, attack: 'blast' });
        assert.ok(targets.every((t) => t.mode === 1 && t.openAt === t.fireAt + ASSAULT_BOLT_MS));
        assert.ok(shards.length > targets.length * 3);
        assert.ok(shards.every((s) => s.kind === 1 && s.corners.length === 8 && s.uv.length === 8));
        assert.ok(shards.every((s) => Math.hypot(s.vx, s.vy) >= 69));
    });

    it('attack: mixed has both, and an unknown attack is cut', () => {
        const mixed = buildBorgAssaultLayout(W, H, cards(), { seed: 9, attack: 'mixed' });
        assert.ok(mixed.targets.some((t) => t.mode === 0) && mixed.targets.some((t) => t.mode === 1));
        assert.ok(buildBorgAssaultLayout(W, H, cards(), { seed: 9, attack: 'nonsense' }).targets.every((t) => t.mode === 0));
    });

    it('stays inside what the worker\'s buffers hold, whatever is asked', () => {
        const many = [];
        for (let c = 0; c < 16; c++) for (let r = 0; r < 10; r++) many.push({ x: c * 90, y: r * 90, w: 84, h: 84 });
        const layout = buildBorgAssaultLayout(W, H, many, { seed: 1, attack: 'blast', targetCount: 9999, interval: 1 });
        assert.ok(layout.targets.length <= ASSAULT_MAX_TARGETS);
        assert.ok(layout.shards.length <= ASSAULT_MAX_SHARDS);
        assert.equal(layout.endAt, Infinity, 'not every section was taken, so no ending');
    });

    it('survives odd input', () => {
        const layout = buildBorgAssaultLayout(0, 0, /** @type {any} */ (null), /** @type {any} */ ({ targetCount: 'x', interval: NaN }));
        assert.ok(Number.isFinite(layout.settledAt));
    });
});
