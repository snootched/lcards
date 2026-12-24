/**
 * The Borg assault scene's layout (borg-assault-layout.js): which parts of the
 * dashboard become targets, when each is hit, the pieces that come loose, and
 * the ending once the whole screen is taken.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    assaultSections, dashboardSections, subtractRect, freeRects, perimeterPoint, buildBorgAssaultLayout,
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

    it('without cards (the config panel): sections like a dashboard\'s', () => {
        let seed = 1;
        const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        for (const rects of [[], undefined, [{ x: 0, y: 0, w: 100, h: 100 }]]) {
            const sections = assaultSections(/** @type {any} */ (rects), W, H, rand);
            assert.ok(sections.length >= 6, `${sections.length} sections`);
        }
        assert.ok(assaultSections([], 600, 1000, rand).length >= 6, 'portrait too');
    });
});

describe('the whole screen', () => {
    /** The share of the screen outside the cube's outline the targets cover (a 10 px grid) */
    const covered = (/** @type {any} */ l) => {
        const u = l.cube.unit;
        let hit = 0, tot = 0;
        for (let x = 5; x < l.width; x += 10) for (let y = 5; y < l.height; y += 10) {
            if (Math.abs(x - l.cube.x) < 1.5 * u && y > l.cube.y - 1.9 * u && y < l.cube.y + 1.1 * u) continue;
            tot++;
            if (l.targets.some((/** @type {any} */ t) => Math.abs(x - t.x) <= t.hw && Math.abs(y - t.y) <= t.hh)) hit++;
        }
        return hit / tot;
    };

    it('a page whose boxes leave room (the config panel: header, tab bar, margins) still goes nearly all', () => {
        const panel = [{ x: 48, y: 200, w: 1344, h: 340 }, { x: 48, y: 555, w: 1344, h: 185 }, { x: 48, y: 790, w: 1344, h: 100 }];
        const l = buildBorgAssaultLayout(W, H, panel, { seed: 4 });
        assert.ok(covered(l) > 0.9, `${Math.round(covered(l) * 100)}%`);
        assert.ok(covered(buildBorgAssaultLayout(W, H, panel, { seed: 4, extent: 'part' })) < 0.6, 'part of it leaves the rest');
    });

    it('a dashboard goes but for the gutters between the cards', () => {
        assert.ok(covered(buildBorgAssaultLayout(W, H, cards(), { seed: 2 })) > 0.78);
    });

    it('subtractRect and freeRects leave only what is outside, in pieces large enough to aim at', () => {
        assert.deepEqual(subtractRect({ x: 0, y: 0, w: 100, h: 100 }, { x: 200, y: 0, w: 10, h: 10 }), [{ x: 0, y: 0, w: 100, h: 100 }]);
        assert.deepEqual(subtractRect({ x: 0, y: 0, w: 300, h: 100 }, { x: 100, y: 0, w: 100, h: 100 }), [{ x: 0, y: 0, w: 100, h: 100 }, { x: 200, y: 0, w: 100, h: 100 }]);
        const free = freeRects(400, 300, [{ x: 10, y: 10, w: 380, h: 200 }]);
        assert.deepEqual(free, [{ x: 0, y: 210, w: 400, h: 90 }], 'the 10 px margins are too thin');
    });
});

describe('dashboardSections', () => {
    const rand = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    for (const [w, h] of [[1440, 900], [1340, 800], [800, 1280], [390, 844]]) {
        it(`${w}x${h}: rectangles of mixed sizes that tile the screen without overlapping`, () => {
            const list = dashboardSections(w, h, rand);
            assert.ok(list.length >= 6);
            assert.ok(list.every((r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= w + 0.01 && r.y + r.h <= h + 0.01 && r.w >= 44 && r.h >= 44));
            const sizes = new Set(list.map((r) => `${Math.round(r.w / 10)}x${Math.round(r.h / 10)}`));
            assert.ok(sizes.size >= list.length / 2, 'not all the same size');
            for (const a of list) for (const b of list) {
                if (a === b) continue;
                const overlap = a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
                assert.ok(!overlap, 'no two overlap');
            }
        });
    }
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

    it('by default takes the whole screen but what is behind the cube, then ends', () => {
        const layout = buildBorgAssaultLayout(W, H, cards(), { seed: 2 });
        const { cube } = layout;
        assert.equal(layout.targets.length, 14, 'eight cards clear of the cube, and the parts of the other four outside it');
        const u = cube.unit;
        const under = (/** @type {any} */ t) => Math.max(0, Math.min(t.x + t.hw, cube.x + u * 1.5) - Math.max(t.x - t.hw, cube.x - u * 1.5))
            * Math.max(0, Math.min(t.y + t.hh, cube.y + u * 1.1) - Math.max(t.y - t.hh, cube.y - u * 1.9));
        assert.ok(layout.targets.every((t) => under(t) <= 4 * t.hw * t.hh * 0.1), 'no hole over the cube');
        assert.ok(Number.isFinite(layout.endAt));
        assert.ok(layout.endAt > Math.max(...layout.targets.map((t) => t.openAt)));
        assert.ok(layout.settledAt >= layout.endAt + ASSAULT_END_MS);
    });

    it('extent: part takes that share of the sections and has no ending; ending: none never ends', () => {
        const some = buildBorgAssaultLayout(W, H, cards(), { seed: 2, extent: 'part', portion: 50 });
        assert.equal(some.targets.length, 7, 'half of fourteen');
        assert.equal(buildBorgAssaultLayout(W, H, cards(), { seed: 2, extent: 'part', portion: 90 }).targets.length, 13, 'never all of them');
        assert.equal(buildBorgAssaultLayout(W, H, cards(), { seed: 2, extent: 'part', portion: 10 }).targets.length, 1, 'at least one');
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
        const layout = buildBorgAssaultLayout(W, H, many, { seed: 1, attack: 'blast', interval: 1 });
        assert.equal(layout.targets.length, ASSAULT_MAX_TARGETS);
        assert.ok(layout.shards.length <= ASSAULT_MAX_SHARDS);
        assert.ok(Number.isFinite(layout.endAt), 'the whole screen: the ending sweeps away the sections past the limit');
    });

    it('every piece carries its section: the seed and size its LCARS face is drawn from', () => {
        const { targets, shards } = buildBorgAssaultLayout(W, H, cards(), { seed: 4, attack: 'mixed' });
        const seeds = new Set(targets.map((t) => t.seed));
        assert.ok(shards.length > 0 && shards.every((p) => seeds.has(p.sec) && p.sw > 0 && p.sh > 0));
        // the shards of one blast share one face
        const blast = targets.find((t) => t.mode === 1);
        const its = shards.filter((p) => p.kind === 1 && p.sec === blast?.seed);
        assert.ok(its.length > 1 && its.every((p) => p.sw === its[0].sw && p.sh === its[0].sh));
    });

    it('survives odd input', () => {
        const layout = buildBorgAssaultLayout(0, 0, /** @type {any} */ (null), /** @type {any} */ ({ extent: 7, portion: 'x', interval: NaN }));
        assert.ok(Number.isFinite(layout.settledAt));
    });
});
