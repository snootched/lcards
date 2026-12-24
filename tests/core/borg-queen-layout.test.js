/**
 * The Borg Queen scene's layout (borg-queen-layout.js): the socket her spine
 * docks into, the tendrils from it, and the alcove bays sized to the screen.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    buildBorgQueenLayout, fitBays, queenDockDepth, queenSocketOffset, QUEEN_DOCK_DEPTH, QUEEN_DESCEND_MS, QUEEN_STAGE, QUEEN_MAX_ALCOVES,
} from '../../src/core/screen-effects/effects/borg-queen-layout.js';

const W = 1440, H = 900;

describe('dock depth', () => {
    it('clamps to 0-0.8, default when not a number', () => {
        assert.equal(queenDockDepth(undefined), QUEEN_DOCK_DEPTH);
        assert.equal(queenDockDepth('x'), QUEEN_DOCK_DEPTH);
        assert.equal(queenDockDepth(0), 0);
        assert.equal(queenDockDepth(2), 0.8);
        assert.equal(queenDockDepth(-1), 0);
    });

    it('a deeper dock puts the socket higher up her spine', () => {
        assert.ok(queenSocketOffset(0.8) < queenSocketOffset(0.4));
        const shallow = buildBorgQueenLayout(W, H, [], { seed: 1, dockDepth: 0 });
        const deep = buildBorgQueenLayout(W, H, [], { seed: 1, dockDepth: 0.8 });
        assert.ok(deep.socket.y < shallow.socket.y);
        assert.equal(shallow.socket.x, W * QUEEN_STAGE.at[0]);
    });
});

describe('buildBorgQueenLayout', () => {
    it('is the same for the same seed', () => {
        assert.deepEqual(buildBorgQueenLayout(W, H, [], { seed: 3 }), buildBorgQueenLayout(W, H, [], { seed: 3 }));
    });

    it('she docks when the descent ends, and the tendrils start from the socket after that', () => {
        const l = buildBorgQueenLayout(W, H, [], { seed: 3 });
        assert.equal(l.dockAt, l.arriveAt + QUEEN_DESCEND_MS);
        assert.equal(l.curves.length, 12 * 3, 'each tendril and its two branches');
        const trunks = l.curves.filter((c) => c.p[0] === l.socket.x && c.p[1] === l.socket.y);
        assert.equal(trunks.length, 12);
        assert.ok(l.curves.every((c) => c.start >= l.dockAt));
        assert.equal(buildBorgQueenLayout(W, H, [], { seed: 3, tendrilCount: 0 }).curves.length, 0);
    });

    it('with Locutus: drone bays on the left, his own bay on the right, opening last', () => {
        const l = buildBorgQueenLayout(W, H, [], { seed: 3 });
        const drones = l.alcoves.filter((a) => a.kind === 0), his = l.alcoves.filter((a) => a.kind === 3);
        assert.equal(his.length, 1);
        assert.ok(drones.length >= 2 && drones.every((a) => a.x < l.queen.x));
        assert.ok(his[0].x > l.queen.x);
        assert.ok(his[0].hh > drones[0].hh, 'his bay is the tall one');
        assert.ok(his[0].openAt > Math.max(...drones.map((a) => a.openAt)));
        assert.ok(l.locutus && l.locutus.x === his[0].x && l.locutus.height > 0 && l.locutus.at > his[0].openAt);
        assert.ok(l.settledAt >= his[0].openAt);
    });

    it('locutus: false gives drone bays on both sides and no model', () => {
        const l = buildBorgQueenLayout(W, H, [], { seed: 3, locutus: false });
        assert.equal(l.locutus, null);
        assert.ok(l.alcoves.every((a) => a.kind === 0));
        assert.ok(l.alcoves.some((a) => a.x < l.queen.x) && l.alcoves.some((a) => a.x > l.queen.x));
    });

    it('bays are sized to the screen, not to the cards, and stay on it', () => {
        const a = buildBorgQueenLayout(W, H, [], { seed: 3, locutus: false });
        const b = buildBorgQueenLayout(W, H, [{ x: 0, y: 0, w: 50, h: 50 }], { seed: 3, locutus: false });
        assert.deepEqual(a.alcoves, b.alcoves);
        assert.ok(a.alcoves.every((bay) => bay.x - bay.hw >= 0 && bay.x + bay.hw <= W && bay.y - bay.hh >= 0 && bay.y + bay.hh <= H));
        assert.ok(a.alcoves.every((bay) => bay.hh >= 150), 'tall enough for a drone to read');
    });

    // The count is what you get, on every screen (it was capped by a fixed grid: 8 gave 4)
    for (const [w, h] of [[1920, 1080], [1440, 900], [1340, 800], [1007, 602], [800, 1280], [390, 844]]) {
        it(`${w}x${h}: exactly alcoveCount drone bays, twice as tall as wide, on the screen and apart`, () => {
            for (const locutus of [true, false]) for (const n of [0, 1, 3, 8, QUEEN_MAX_ALCOVES, 40]) {
                const l = buildBorgQueenLayout(w, h, [], { seed: 3, locutus, alcoveCount: n });
                const drones = l.alcoves.filter((a) => a.kind === 0);
                assert.equal(drones.length, Math.min(n, QUEEN_MAX_ALCOVES), `locutus ${locutus}, ${n}`);
                assert.ok(drones.every((a) => Math.abs(a.hh - a.hw * 2) < 0.01 && a.hw * 2 >= 20));
                assert.ok(l.alcoves.every((a) => a.x - a.hw >= -0.01 && a.x + a.hw <= w + 0.01 && a.y - a.hh >= -0.01 && a.y + a.hh <= h + 0.01));
                for (const a of l.alcoves) for (const b of l.alcoves) {
                    if (a !== b) assert.ok(Math.abs(a.x - b.x) >= a.hw + b.hw - 0.01 || Math.abs(a.y - b.y) >= a.hh + b.hh - 0.01, 'no two overlap');
                }
            }
        });
    }

    it('more alcoves are smaller; 0 leaves only Locutus', () => {
        const few = buildBorgQueenLayout(W, H, [], { seed: 3, alcoveCount: 2 }).alcoves.find((a) => a.kind === 0);
        const many = buildBorgQueenLayout(W, H, [], { seed: 3, alcoveCount: 12 }).alcoves.find((a) => a.kind === 0);
        assert.ok(few && many && many.hw < few.hw);
        const none = buildBorgQueenLayout(W, H, [], { seed: 3, alcoveCount: 0 });
        assert.deepEqual(none.alcoves.map((a) => a.kind), [3]);
    });

    it('portrait: the bays go in a band under the socket, Locutus at its right end', () => {
        const l = buildBorgQueenLayout(800, 1280, [], { seed: 3 });
        const his = l.alcoves.find((a) => a.kind === 3);
        assert.ok(his && l.locutus);
        assert.ok(l.alcoves.every((a) => a.y - a.hh > l.socket.y), 'all under the socket');
        assert.ok(l.alcoves.filter((a) => a.kind === 0).every((a) => a.x < his.x));
    });

    it('a phone still has the Queen, her alcoves and Locutus', () => {
        const l = buildBorgQueenLayout(360, 640, [], { seed: 3 });
        assert.equal(l.alcoves.filter((a) => a.kind === 0).length, 8);
        assert.ok(Number.isFinite(l.settledAt) && l.cables.length === 6);
    });

    it('fitBays picks the grid that gives the largest bays', () => {
        assert.deepEqual(fitBays({ x: 0, y: 0, w: 300, h: 800 }, 2, 0), { rows: 2, cols: 1, bw: 200 });
        assert.deepEqual(fitBays({ x: 0, y: 0, w: 800, h: 400 }, 4, 0), { rows: 1, cols: 4, bw: 200 });
        assert.equal(fitBays({ x: 0, y: 0, w: 100, h: 100 }, 0, 0).rows, 1);
    });
});
