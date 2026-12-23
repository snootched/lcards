/**
 * @fileoverview Layout of the Borg assault intro (spike): the cube's place on
 * the screen, which parts of the dashboard it fires at and when, and the
 * pieces that come loose. Pure (no DOM), built once on the main thread and
 * posted to the GL worker (BorgAssaultGLWorker.js) as plain data.
 *
 * Two ways a target goes:
 *   cut (0): a cutting beam traces the section's outline, then a tractor beam
 *     pulls the section into the cube and leaves a clean hole.
 *   blast (1): a bolt hits the section, a ragged hole burns outward from the
 *     hit and the section breaks into shards that drift off.
 *
 * @module core/screen-effects/effects/borg-assault-layout
 */

import { presetRandom } from '../../../utils/lcards-anim-helpers.js';

/** How long the cutting beam takes round a section (ms) */
export const ASSAULT_CUT_MS = 1150;
/** How long the tractor beam takes to pull a section in (ms) */
export const ASSAULT_PULL_MS = 1700;
/** How long a bolt travels to its target (ms) */
export const ASSAULT_BOLT_MS = 240;
/** How long the cube takes to arrive (ms; the model layer's emergence) */
export const ASSAULT_ARRIVE_MS = 3000;
/** Most targets and shards the worker's buffers are sized for */
export const ASSAULT_MAX_TARGETS = 64;
export const ASSAULT_MAX_SHARDS = 420;
/** How long the ending takes to sweep the rest of the screen away (ms) */
export const ASSAULT_END_MS = 2800;
/** What shows behind the holes, by the worker's number */
export const ASSAULT_BACKDROPS = Object.freeze({ mixed: 0, stars: 1, gas: 2, lattice: 3, black: 4 });

/**
 * The cube's pose for this scene: a vertical edge toward the screen, seen from
 * a little below, close to the camera so it looms.
 */
export const ASSAULT_CUBE = Object.freeze({
    /** centre, as fractions of the screen */
    at: [0.5, 0.36],
    /** pixels per cube unit, as a fraction of the screen's shorter side (the cube's edge is 2 units) */
    unit: 0.17,
    /** camera distance, cube units */
    camD: 3.3,
    /** the model canvas's side, cube units */
    boxUnits: 5.0,
});

/**
 * @typedef {{ x: number, y: number, w: number, h: number }} AssaultRect - left, top, size (px)
 * @typedef {Object} AssaultTarget
 * @property {number} x - centre
 * @property {number} y
 * @property {number} hw - half width
 * @property {number} hh
 * @property {0|1} mode - 0 cut, 1 blast
 * @property {number} fireAt - ms the beam or bolt starts
 * @property {number} openAt - ms the hole opens
 * @property {number} ex - where on the cube the shot comes from
 * @property {number} ey
 * @property {number} ix - where the bolt hits (blast)
 * @property {number} iy
 * @property {number} seed
 *
 * @typedef {Object} AssaultShard
 * @property {number} x - centre at rest
 * @property {number} y
 * @property {number[]} corners - 4 corners relative to the centre [x0, y0, ...], in the order -- +- -+ ++
 * @property {number[]} uv - the corners' place in their section, 0-1, same order
 * @property {0|1} kind - 0 a cut section pulled into the cube, 1 a drifting shard
 * @property {number} start - ms it comes loose
 * @property {number} vx - kind 0: where it is pulled to; kind 1: velocity (px/s)
 * @property {number} vy
 * @property {number} spin - rad/s (kind 0: total turn)
 * @property {number} depth - kind 1: toward (+) or away from (-) the viewer
 * @property {number} seed
 *
 * @typedef {Object} BorgAssaultLayout
 * @property {number} width
 * @property {number} height
 * @property {{ x: number, y: number, unit: number }} cube - centre (px) and pixels per cube unit
 * @property {number} cubeAt - ms the cube starts to arrive
 * @property {AssaultTarget[]} targets
 * @property {AssaultShard[]} shards
 * @property {number} endAt - ms the ending starts: what is left of the screen goes (Infinity: no ending)
 * @property {number} settledAt - ms the picture is complete (the reduced-motion frame)
 */

/**
 * The sections to aim at, from the rectangles of the cards on the screen:
 * containers dropped, large cards split, tiny ones skipped. With too few to
 * make a scene, a grid over the screen.
 * @param {AssaultRect[]} rects
 * @param {number} W
 * @param {number} H
 * @returns {AssaultRect[]}
 */
export function assaultSections(rects, W, H) {
    const MIN = 44;
    let list = (rects ?? [])
        .map((r) => {
            const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y);
            const x1 = Math.min(W, r.x + r.w), y1 = Math.min(H, r.y + r.h);
            return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
        })
        .filter((r) => r.w >= MIN && r.h >= MIN);
    const holds = (/** @type {AssaultRect} */ a, /** @type {AssaultRect} */ b) =>
        a !== b && b.x >= a.x - 2 && b.y >= a.y - 2 && b.x + b.w <= a.x + a.w + 2 && b.y + b.h <= a.y + a.h + 2;
    // A card that holds two or more others is a container (a stack, a layout card)
    list = list.filter((a) => list.filter((b) => holds(a, b)).length < 2);
    // A wrapper round a single card: keep the outer one
    list = list.filter((b) => !list.some((a) => holds(a, b) && !(holds(b, a) && list.indexOf(a) > list.indexOf(b))));

    const maxW = Math.max(240, W * 0.26), maxH = Math.max(200, H * 0.3);
    /** @type {AssaultRect[]} */
    const out = [];
    for (const r of list) {
        const cols = Math.max(1, Math.ceil(r.w / maxW)), rows = Math.max(1, Math.ceil(r.h / maxH));
        for (let c = 0; c < cols; c++) for (let q = 0; q < rows; q++) {
            out.push({ x: r.x + (r.w * c) / cols, y: r.y + (r.h * q) / rows, w: r.w / cols, h: r.h / rows });
        }
    }
    if (out.length >= 6) return out;

    // No cards to be found: a grid
    const cols = W >= H ? 5 : 3, rows = W >= H ? 3 : 5, gap = 12;
    const cw = (W - gap * (cols + 1)) / cols, ch = (H - gap * (rows + 1)) / rows;
    const grid = [];
    for (let c = 0; c < cols; c++) for (let q = 0; q < rows; q++) {
        grid.push({ x: gap + c * (cw + gap), y: gap + q * (ch + gap), w: cw, h: ch });
    }
    return grid;
}

/**
 * The point a fraction `f` (0-1) of the way round a rectangle, clockwise from
 * the top left corner. The worker's hole shader counts the same way.
 * @param {number} cx @param {number} cy @param {number} hw @param {number} hh @param {number} f
 * @returns {number[]}
 */
export function perimeterPoint(cx, cy, hw, hh, f) {
    let s = Math.min(1, Math.max(0, f)) * 4 * (hw + hh);
    if (s <= 2 * hw) return [cx - hw + s, cy - hh];
    s -= 2 * hw;
    if (s <= 2 * hh) return [cx + hw, cy - hh + s];
    s -= 2 * hh;
    if (s <= 2 * hw) return [cx + hw - s, cy + hh];
    s -= 2 * hw;
    return [cx - hw, cy + hh - s];
}

/**
 * Build the layout for a `width` x `height` screen.
 *
 * @param {number} width
 * @param {number} height
 * @param {AssaultRect[]} rects - the cards on the screen, relative to the effect's canvas
 * @param {Object} [params]
 * @param {string} [params.attack='cut'] - 'cut' | 'blast' | 'mixed'
 * @param {number} [params.targetCount=0] - how many sections; 0 for every section on the screen
 * @param {number} [params.interval=1000] - ms between the first shots; they come faster as the attack goes on
 * @param {string} [params.ending='space'] - 'space' | 'lattice' | 'none' (only with every section taken)
 * @param {number} [params.seed] - same layout every time when a number
 * @returns {BorgAssaultLayout}
 */
export function buildBorgAssaultLayout(width, height, rects, params = {}) {
    const rand = presetRandom(params.seed);
    const W = Math.max(1, width), H = Math.max(1, height);
    const num = (/** @type {unknown} */ v, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ d) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
    };
    const targetCount = Math.round(num(params.targetCount, 0, ASSAULT_MAX_TARGETS, 0)) || ASSAULT_MAX_TARGETS;
    const interval = num(params.interval, 250, 5000, 1000);
    const attack = params.attack === 'blast' || params.attack === 'mixed' ? params.attack : 'cut';

    const unit = Math.min(W, H) * ASSAULT_CUBE.unit;
    const cube = { x: W * ASSAULT_CUBE.at[0], y: H * ASSAULT_CUBE.at[1], unit };

    // Not the sections the cube sits in front of
    const sections = assaultSections(rects, W, H).filter((r) => {
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        return Math.abs(cx - cube.x) > unit * 1.5 || Math.abs(cy - cube.y) > unit * 1.6;
    });
    for (let i = sections.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [sections[i], sections[j]] = [sections[j], sections[i]];
    }

    const cubeAt = 500;
    /** @type {AssaultTarget[]} */
    const targets = [];
    /** @type {AssaultShard[]} */
    const shards = [];
    let at = cubeAt + ASSAULT_ARRIVE_MS * 0.8;
    let lastOpen = at;
    const taken = sections.slice(0, targetCount);
    for (const r of taken) {
        const m = attack === 'mixed' ? (rand() < 0.5 ? 0 : 1) : attack === 'blast' ? 1 : 0;
        const hw = r.w / 2, hh = r.h / 2, x = r.x + hw, y = r.y + hh;
        // From somewhere on the cube's faces, on the target's side
        const side = Math.sign(x - cube.x) || 1;
        const ex = cube.x + side * unit * (0.15 + rand() * 0.75);
        const ey = cube.y + unit * (-0.35 + rand() * 1.0);
        const ix = x + (rand() - 0.5) * hw * 0.8, iy = y + (rand() - 0.5) * hh * 0.8;
        const fireAt = at;
        const openAt = m === 0 ? fireAt + ASSAULT_CUT_MS + 120 : fireAt + ASSAULT_BOLT_MS;
        const seed = rand();
        targets.push({ x, y, hw, hh, mode: /** @type {0|1} */ (m), fireAt, openAt, ex, ey, ix, iy, seed });
        lastOpen = Math.max(lastOpen, openAt + (m === 0 ? ASSAULT_PULL_MS : 1500));

        if (m === 0) {
            shards.push({
                x, y, corners: [-hw, -hh, hw, -hh, -hw, hh, hw, hh], uv: [0, 0, 1, 0, 0, 1, 1, 1],
                kind: 0, start: openAt, vx: ex, vy: ey, spin: (rand() - 0.5) * 1.6, depth: 0, seed: rand(),
            });
        } else if (shards.length < ASSAULT_MAX_SHARDS - 16) {
            // A jittered grid: neighbours share their corners, so the pieces fit until they part
            const nx = Math.min(4, Math.max(2, Math.round(r.w / 90))), ny = Math.min(4, Math.max(2, Math.round(r.h / 80)));
            /** @type {number[][][]} */
            const pts = [];
            for (let i = 0; i <= nx; i++) {
                pts.push([]);
                for (let j = 0; j <= ny; j++) {
                    const jx = i > 0 && i < nx ? (rand() - 0.5) * (r.w / nx) * 0.55 : 0;
                    const jy = j > 0 && j < ny ? (rand() - 0.5) * (r.h / ny) * 0.55 : 0;
                    pts[i].push([r.x + (r.w * i) / nx + jx, r.y + (r.h * j) / ny + jy]);
                }
            }
            for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
                const q = [pts[i][j], pts[i + 1][j], pts[i][j + 1], pts[i + 1][j + 1]];
                const sx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, sy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
                const dx = sx - ix, dy = sy - iy;
                const dist = Math.hypot(dx, dy) || 1;
                const speed = 70 + rand() * 190;
                const jitter = (rand() - 0.5) * 0.9;
                const ca = Math.cos(jitter), sa = Math.sin(jitter);
                shards.push({
                    x: sx, y: sy,
                    corners: q.flatMap((p) => [p[0] - sx, p[1] - sy]),
                    uv: q.flatMap((p) => [(p[0] - r.x) / r.w, (p[1] - r.y) / r.h]),
                    kind: 1, start: openAt + Math.min(220, dist * 0.5),
                    vx: ((dx / dist) * ca - (dy / dist) * sa) * speed, vy: ((dx / dist) * sa + (dy / dist) * ca) * speed,
                    spin: (rand() - 0.5) * 2.4, depth: rand() * 0.95 - 0.45, seed: rand(),
                });
            }
        }
        // Faster and faster, down to a third of the interval
        at += interval * Math.max(0.33, 1 - targets.length * 0.05) * (0.75 + rand() * 0.5);
    }

    // With every section gone, what is left of the screen goes too
    const all = taken.length === sections.length;
    const endAt = all && params.ending !== 'none' ? lastOpen + 400 : Infinity;
    const settledAt = Number.isFinite(endAt) ? endAt + ASSAULT_END_MS + 600 : lastOpen + 2500;
    return { width: W, height: H, cube, cubeAt, targets, shards, endAt, settledAt };
}
