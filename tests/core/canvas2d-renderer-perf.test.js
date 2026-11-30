/**
 * K4 (2026-11-29, tablet lab bug 1): Canvas2DRenderer stopped on a low-FPS
 * verdict and came back only through a 5 to 30 minute recovery probe. A frozen
 * kiosk page reads exactly like a slow device, and users expect backgrounds at
 * full speed as soon as the dashboard is back. It degrades now, never stops.
 */
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installJsdom } from '../helpers/jsdom-env.js';

describe('Canvas2DRenderer performance reactions', async () => {
    const { Canvas2DRenderer } = await import('../../src/core/packs/backgrounds/renderers/Canvas2DRenderer.js');
    let env;
    let frames;
    let now;
    const saved = {};

    beforeEach(() => {
        env = installJsdom();
        frames = [];
        now = 0;
        saved.raf = globalThis.requestAnimationFrame;
        saved.caf = globalThis.cancelAnimationFrame;
        saved.now = performance.now;
        saved.mm = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
        Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), configurable: true, writable: true });
        globalThis.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
        globalThis.cancelAnimationFrame = () => {};
        performance.now = () => now;
    });
    afterEach(() => {
        globalThis.requestAnimationFrame = saved.raf;
        globalThis.cancelAnimationFrame = saved.caf;
        performance.now = saved.now;
        if (saved.mm) Object.defineProperty(globalThis, 'matchMedia', saved.mm); else delete globalThis.matchMedia;
        env.restore();
    });

    /** Run n frames, `step` ms apart. */
    const run = (n, step = 16) => {
        for (let i = 0; i < n && frames.length; i++) { now += step; frames.shift()(now); }
    };

    function makeRenderer(opts = {}) {
        const seen = { draws: 0, dts: [], work: 0 };
        const ctx = { clearRect() {} };
        const canvas = /** @type {any} */ ({ width: 100, height: 50, getContext: () => ctx });
        const renderer = new Canvas2DRenderer(canvas, { monitorPerformance: false, targetFps: 0, coldStartGraceFrames: 0, ...opts });
        renderer.addEffect({
            isActive: () => true,
            update(dt) { seen.dts.push(dt); now += seen.work; },
            draw() { seen.draws++; },
        });
        return { renderer, seen };
    }

    it('a disable verdict reduces quality and a normal reading restores it; the loop never stops', () => {
        const { renderer, seen } = makeRenderer();
        renderer.start();
        run(5);
        renderer._onPerfCheck({ fps: 5, shouldDisable3D: true, shouldReduceEffects: true });
        assert.equal(renderer._isRunning, true, 'still running');
        assert.equal(renderer._shouldReduceEffects, true, 'reduced');
        const before = seen.draws;
        run(20);
        assert.ok(seen.draws - before >= 9 && seen.draws - before <= 11, `every other frame drawn (${seen.draws - before} of 20)`);
        renderer._onPerfCheck({ fps: 60, shouldDisable3D: false, shouldReduceEffects: false });
        assert.equal(renderer._shouldReduceEffects, false, 'full quality again');
        const mid = seen.draws;
        run(10);
        assert.equal(seen.draws - mid, 10, 'every frame drawn');
        renderer.stop();
    });

    it('an over-budget frame throttles drawing, a frame under budget restores the rate', () => {
        const { renderer, seen } = makeRenderer({ hardFrameBudgetMs: 500 });
        renderer.start();
        run(2);
        seen.work = 600; // pathologically slow effect
        run(1);
        assert.equal(renderer._isRunning, true, 'never stops');
        assert.equal(renderer._budgetThrottleMs, 1000);
        seen.work = 0;
        const before = seen.draws;
        run(20); // 600 ms of work + 320 ms: still under the 1 s throttle
        assert.equal(seen.draws, before, 'throttled');
        run(40); // past 1 s: one frame drawn, under budget, rate restored
        assert.equal(renderer._budgetThrottleMs, 0, 'normal rate');
        assert.ok(seen.draws > before + 5, 'drawing every frame again');
        renderer.stop();
    });

    it('the first frame after a freeze steps at most 100 ms', () => {
        const { renderer, seen } = makeRenderer();
        renderer.start();
        run(3);
        run(1, 90_000); // a 90 s freeze
        assert.equal(seen.dts.at(-1), 100);
        renderer.stop();
    });
});
