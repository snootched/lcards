/**
 * @fileoverview Layout of the Borg Queen intro (spike): where the Queen comes
 * to rest, the socket her spine docks into, the tendrils that spread from it
 * across the dashboard, and the sections that open onto alcoves. Pure (no
 * DOM), built once on the main thread and posted to the GL worker
 * (BorgQueenGLWorker.js) as plain data.
 *
 * Docking into the dashboard is our own invention (on screen she is lowered
 * into a body); it needs no body model.
 *
 * @module core/screen-effects/effects/borg-queen-layout
 */

import { presetRandom } from '../../../utils/lcards-anim-helpers.js';
import { assaultSections } from './borg-assault-layout.js';

/** How long the Queen takes to come down (ms) */
export const QUEEN_DESCEND_MS = 3400;
/** How long the tendrils from the socket grow (ms) */
export const QUEEN_GROW_MS = 3500;
/** How long an alcove's doors take to part (ms) */
export const QUEEN_DOOR_MS = 900;
export const QUEEN_MAX_ALCOVES = 16;

/** The Queen's place: centre as fractions of the screen, pixels per model unit as a fraction of the shorter side */
export const QUEEN_STAGE = Object.freeze({ at: [0.5, 0.4], unit: 0.2 });
/** How much of her spine goes into the socket by default, 0 to 0.8 of its length */
export const QUEEN_DOCK_DEPTH = 0.4;

/**
 * How much of the spine goes in, from the `dockDepth` option.
 * @param {unknown} value
 * @returns {number} 0 (the tip only touches) to 0.8
 */
export function queenDockDepth(value) {
    const n = Number(value);
    return value === undefined || value === null || !Number.isFinite(n) ? QUEEN_DOCK_DEPTH : Math.min(0.8, Math.max(0, n));
}

/**
 * The socket's centre under the Queen's, in model units: her spine is about
 * 0.9 units long and its tip hangs about 1.28 units under her centre.
 * @param {number} depth - queenDockDepth()
 */
export function queenSocketOffset(depth) {
    return 1.28 - depth * 0.9;
}

/**
 * @typedef {import('./borg-layout.js').BorgCurve} BorgCurve
 * @typedef {Object} BorgQueenLayout
 * @property {number} width
 * @property {number} height
 * @property {{ x: number, y: number, unit: number }} queen - where she rests (px) and pixels per model unit
 * @property {number} arriveAt - ms she starts to come down
 * @property {number} dockAt - ms her spine reaches the socket
 * @property {{ x: number, y: number, r: number }} socket
 * @property {BorgCurve[]} curves - tendrils from the socket, and their branches
 * @property {{ x: number, y: number, hw: number, hh: number, openAt: number, seed: number }[]} alcoves
 * @property {{ x: number, dx: number, seed: number }[]} cables - x at the top of the screen, offset from the Queen at her end
 * @property {number} settledAt - ms the picture is complete (the reduced-motion frame)
 */

function bz(t, p0, p1, p2, p3) {
    const q = 1 - t;
    return q * q * q * p0 + 3 * q * q * t * p1 + 3 * q * t * t * p2 + t * t * t * p3;
}

function curveFrom(sx, sy, angle, length, bend1, bend2) {
    return [
        sx, sy,
        sx + Math.cos(angle + bend1) * length * 0.4, sy + Math.sin(angle + bend1) * length * 0.4,
        sx + Math.cos(angle - bend2) * length * 0.7, sy + Math.sin(angle - bend2) * length * 0.7,
        sx + Math.cos(angle) * length, sy + Math.sin(angle) * length,
    ];
}

/**
 * @param {number} width
 * @param {number} height
 * @param {{ x: number, y: number, w: number, h: number }[]} rects - the cards on the screen
 * @param {Object} [params]
 * @param {number} [params.alcoveCount=8]
 * @param {number} [params.tendrilCount=12]
 * @param {number} [params.dockDepth=0.4] - how much of her spine goes into the socket, 0 to 0.8
 * @param {number} [params.seed]
 * @returns {BorgQueenLayout}
 */
export function buildBorgQueenLayout(width, height, rects, params = {}) {
    const rand = presetRandom(params.seed);
    const W = Math.max(1, width), H = Math.max(1, height);
    const int = (/** @type {unknown} */ v, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ d) => {
        const n = Math.round(Number(v));
        return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
    };
    const alcoveCount = int(params.alcoveCount, 0, QUEEN_MAX_ALCOVES, 8);
    const tendrilCount = int(params.tendrilCount, 0, 24, 12);

    const unit = Math.min(W, H) * QUEEN_STAGE.unit;
    const queen = { x: W * QUEEN_STAGE.at[0], y: H * QUEEN_STAGE.at[1], unit };
    // The socket sits above the spine's tip, so the last of the spine goes into it
    const socket = { x: queen.x, y: Math.min(H - unit * 0.4, queen.y + unit * queenSocketOffset(queenDockDepth(params.dockDepth))), r: unit * 0.3 };
    const arriveAt = 600;
    const dockAt = arriveAt + QUEEN_DESCEND_MS;

    /** @type {BorgCurve[]} */
    const curves = [];
    const reach = Math.hypot(W, H) * 0.5;
    for (let i = 0; i < tendrilCount; i++) {
        const angle = (i / tendrilCount) * Math.PI * 2 + (rand() - 0.5) * 0.5;
        const length = reach * (0.45 + rand() * 0.55);
        const hue = (rand() - 0.5) * 24;
        const w = 4 + rand() * 6;
        const p = curveFrom(socket.x, socket.y, angle, length, 0.65, 0.45);
        const start = dockAt + 150 + rand() * 400;
        curves.push({ p, start, dur: QUEEN_GROW_MS, width: w, hue, seed: rand(), kind: 0 });
        const ft = 0.6, dt = 0.01;
        const fx = bz(ft, p[0], p[2], p[4], p[6]), fy = bz(ft, p[1], p[3], p[5], p[7]);
        const tang = Math.atan2(
            bz(ft + dt, p[1], p[3], p[5], p[7]) - bz(ft - dt, p[1], p[3], p[5], p[7]),
            bz(ft + dt, p[0], p[2], p[4], p[6]) - bz(ft - dt, p[0], p[2], p[4], p[6]),
        );
        for (let b = 0; b < 2; b++) {
            const bp = curveFrom(fx, fy, tang + (rand() - 0.5) * 1.6, length * (0.2 + rand() * 0.2), 0.55, 0.35);
            curves.push({ p: bp, start: start + QUEEN_GROW_MS / 2, dur: QUEEN_GROW_MS / 2, width: w * 0.45, hue: hue + (rand() - 0.5) * 10, seed: rand(), kind: 0 });
        }
    }

    // Alcoves: sections clear of the Queen, the nearest first, so they open outward from her
    const clear = assaultSections(rects, W, H).filter((r) => {
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        const nearQueen = Math.abs(cx - queen.x) < unit * 1.3 + r.w / 2 && Math.abs(cy - (queen.y + unit * 0.3)) < unit * 2 + r.h / 2;
        return !nearQueen && r.h >= 70;
    });
    clear.sort((a, b) => Math.hypot(a.x + a.w / 2 - queen.x, a.y + a.h / 2 - queen.y) - Math.hypot(b.x + b.w / 2 - queen.x, b.y + b.h / 2 - queen.y));
    const alcoves = clear.slice(0, alcoveCount).map((r, i) => ({
        x: r.x + r.w / 2, y: r.y + r.h / 2, hw: r.w / 2, hh: r.h / 2,
        openAt: dockAt + 1400 + i * 480 + rand() * 200, seed: rand(),
    }));

    const cables = [];
    for (let i = 0; i < 6; i++) {
        const f = (i + 0.5) / 6 - 0.5;
        cables.push({ x: queen.x + f * unit * 5 + (rand() - 0.5) * unit * 0.6, dx: f * unit * 1.1, seed: rand() });
    }

    const lastOpen = alcoves.length ? alcoves[alcoves.length - 1].openAt + QUEEN_DOOR_MS : dockAt;
    return { width: W, height: H, queen, arriveAt, dockAt, socket, curves, alcoves, cables, settledAt: Math.max(lastOpen, dockAt + 600 + QUEEN_GROW_MS) + 800 };
}
