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

/** How long the Queen takes to come down (ms) */
export const QUEEN_DESCEND_MS = 3400;
/** How long the tendrils from the socket grow (ms) */
export const QUEEN_GROW_MS = 3500;
/** How long an alcove's doors take to part (ms) */
export const QUEEN_DOOR_MS = 900;
export const QUEEN_MAX_ALCOVES = 12;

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
 * @property {{ x: number, y: number, hw: number, hh: number, openAt: number, seed: number, kind: number }[]} alcoves - kind 0 with a drawn drone, 3 left empty for Locutus
 * @property {{ x: number, y: number, height: number, at: number } | null} locutus - where the Locutus model stands (its middle, px), how tall (px) and when it appears (ms)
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

/** @typedef {{ x: number, y: number, w: number, h: number }} Region */

/**
 * The grid that holds `n` bays, each twice as tall as wide, as large as `r` allows.
 * @param {Region} r
 * @param {number} n
 * @param {number} gap
 * @returns {{ rows: number, cols: number, bw: number }}
 */
export function fitBays(r, n, gap) {
    let best = { rows: 1, cols: Math.max(1, n), bw: Infinity };
    if (n < 1) return best;
    best.bw = 0;
    for (let rows = 1; rows <= n; rows++) {
        const cols = Math.ceil(n / rows);
        if (rows > 1 && Math.ceil(n / (rows - 1)) === cols) continue; // no empty row
        const bw = Math.min((r.w - gap * (cols - 1)) / cols, ((r.h - gap * (rows - 1)) / rows) / 2);
        if (bw > best.bw) best = { rows, cols, bw };
    }
    best.bw = Math.max(0, best.bw);
    return best;
}

/**
 * @param {number} width
 * @param {number} height
 * @param {{ x: number, y: number, w: number, h: number }[]} _rects - the cards on the screen (not used: the bays are sized to the screen)
 * @param {Object} [params]
 * @param {number} [params.alcoveCount=8] - drone alcoves, 0 to 12: exactly that many, sized to fit
 * @param {number} [params.tendrilCount=12]
 * @param {number} [params.dockDepth=0.4] - how much of her spine goes into the socket, 0 to 0.8
 * @param {boolean} [params.locutus=true] - Locutus stands in a large alcove of his own, on the right (in portrait, the right end of the band); left out where it would be under 40 px wide
 * @param {number} [params.seed]
 * @returns {BorgQueenLayout}
 */
export function buildBorgQueenLayout(width, height, _rects, params = {}) {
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

    // Alcoves: exactly `alcoveCount` drone bays, each twice as tall as wide (one drone in
    // each), as large as that many allow, in the room beside the Queen (landscape) or under
    // her socket (portrait). Locutus, when on, has a large bay of his own: the right side,
    // or the right end of the band in portrait. The nearest to her open first.
    const gap = Math.max(8, Math.min(W, H) * 0.014);
    const sideW = W / 2 - unit * 1.45 - gap * 2;
    const portrait = sideW < unit * 1.6;
    /** @type {Region[]} */
    let droneRegions;
    /** @type {Region | null} */
    let locutusRegion = null;
    if (!portrait) {
        const left = { x: gap, y: gap, w: sideW, h: H - gap * 2 };
        const right = { x: W - gap - sideW, y: gap, w: sideW, h: H - gap * 2 };
        if (params.locutus !== false) { droneRegions = [left]; locutusRegion = right; }
        else droneRegions = [left, right];
    } else {
        const y0 = Math.min(H - gap - 80, socket.y + unit * 0.7);
        const band = { x: gap, y: y0, w: W - gap * 2, h: H - gap - y0 };
        if (params.locutus !== false) {
            const lw = Math.min(band.h * 0.5, band.w * 0.34);
            locutusRegion = { x: band.x + band.w - lw, y: band.y, w: lw, h: band.h };
            droneRegions = [{ ...band, w: band.w - lw - gap }];
        } else droneRegions = [band];
    }
    if (locutusRegion && locutusRegion.w < 40) {
        // Too narrow for him to read: the drones take his room
        droneRegions = portrait ? [{ x: gap, y: droneRegions[0].y, w: W - gap * 2, h: droneRegions[0].h }] : [...droneRegions, locutusRegion];
        locutusRegion = null;
    }
    // The same bay size in every region: the count split between them, the first taking the odd one
    const per = droneRegions.map((_, i) => Math.floor(alcoveCount / droneRegions.length) + (i < alcoveCount % droneRegions.length ? 1 : 0));
    const fits = droneRegions.map((r, i) => fitBays(r, per[i], gap));
    const bw = Math.min(...fits.map((f) => f.bw)), bh = bw * 2;
    /** @type {{ x: number, y: number, hw: number, hh: number, d: number }[]} */
    const bays = [];
    droneRegions.forEach((r, i) => {
        const n = per[i];
        if (!n) return;
        const { rows, cols } = fits[i];
        // The block of bays, centred in its region; a short last row is centred too
        const blockH = rows * bh + (rows - 1) * gap;
        for (let k = 0; k < n; k++) {
            const row = Math.floor(k / cols), inRow = Math.min(cols, n - row * cols);
            const col = k - row * cols;
            const rowW = inRow * bw + (inRow - 1) * gap;
            const x = r.x + (r.w - rowW) / 2 + bw / 2 + col * (bw + gap);
            const y = r.y + (r.h - blockH) / 2 + bh / 2 + row * (bh + gap);
            bays.push({ x, y, hw: bw / 2, hh: bh / 2, d: Math.hypot(x - queen.x, (y - queen.y) * 0.5) + i });
        }
    });
    bays.sort((a, b) => a.d - b.d);
    const alcoves = bays.map((b, i) => ({
        x: b.x, y: b.y, hw: b.hw, hh: b.hh,
        openAt: dockAt + 1400 + i * 480 + rand() * 200, seed: rand(), kind: 0,
    }));
    /** @type {BorgQueenLayout['locutus']} */
    let locutus = null;
    if (locutusRegion) {
        const r = locutusRegion;
        const lh = Math.min(r.h, r.w * 2.1), lw = Math.min(r.w, lh * 0.5);
        const bay = { x: r.x + r.w / 2, y: r.y + r.h / 2, hw: lw / 2, hh: lh / 2 };
        // The worker draws a drone standing 1.5 s tall, centred 0.15 s under the bay's middle
        // (s as in its alcove shader): the model takes exactly that place
        const s = Math.min((lw / 2) / 0.55, lh / 2);
        const openAt = (alcoves.length ? alcoves[alcoves.length - 1].openAt : dockAt + 1400) + 900;
        alcoves.push({ ...bay, openAt, seed: rand(), kind: 3 });
        locutus = { x: bay.x, y: bay.y + 0.15 * s, height: 1.5 * s, at: openAt + QUEEN_DOOR_MS * 0.45 };
    }

    const cables = [];
    for (let i = 0; i < 6; i++) {
        const f = (i + 0.5) / 6 - 0.5;
        cables.push({ x: queen.x + f * unit * 5 + (rand() - 0.5) * unit * 0.6, dx: f * unit * 1.1, seed: rand() });
    }

    const lastOpen = alcoves.length ? alcoves[alcoves.length - 1].openAt + QUEEN_DOOR_MS : dockAt;
    return { width: W, height: H, queen, arriveAt, dockAt, socket, curves, alcoves, locutus, cables, settledAt: Math.max(lastOpen, dockAt + 600 + QUEEN_GROW_MS) + 800 };
}
