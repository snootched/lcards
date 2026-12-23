/**
 * The Borg Queen scene's layout (borg-queen-layout.js): the socket her spine
 * docks into, the tendrils from it, and the alcove bays sized to the screen.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    buildBorgQueenLayout, queenDockDepth, queenSocketOffset, QUEEN_DOCK_DEPTH, QUEEN_DESCEND_MS, QUEEN_STAGE,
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

    it('alcoveCount caps the drone bays; 0 leaves only Locutus', () => {
        assert.equal(buildBorgQueenLayout(W, H, [], { seed: 3, locutus: false, alcoveCount: 2 }).alcoves.length, 2);
        const none = buildBorgQueenLayout(W, H, [], { seed: 3, alcoveCount: 0 });
        assert.deepEqual(none.alcoves.map((a) => a.kind), [3]);
    });

    it('a screen too narrow for bays has none, and still a Queen', () => {
        const l = buildBorgQueenLayout(360, 640, [], { seed: 3 });
        assert.ok(l.alcoves.every((a) => a.hw * 2 >= 40));
        assert.ok(Number.isFinite(l.settledAt) && l.cables.length === 6);
    });
});
