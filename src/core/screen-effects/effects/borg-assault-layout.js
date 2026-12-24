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
 * @property {number} sec - its section's seed: the pieces of one section share their drawing
 * @property {number} sw - its section's size (px): the drawing on it is laid out in pixels
 * @property {number} sh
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
 * make a scene, sections like a dashboard's (dashboardSections).
 * @param {AssaultRect[]} rects
 * @param {number} W
 * @param {number} H
 * @param {() => number} [rand]
 * @returns {AssaultRect[]}
 */
export function assaultSections(rects, W, H, rand = Math.random) {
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
    // A large card in uneven pieces, so it does not read as a grid
    for (const r of list) out.push(...cutUneven(r, maxW, maxH, 0, rand));
    if (out.length >= 6) return out;
    return dashboardSections(W, H, rand);
}

/**
 * A rectangle cut again and again across the side that is most over its
 * limit, at an uneven place (30 to 70% along), until every piece is within
 * `maxW` x `maxH`. No piece is cut below 44 px.
 * @param {AssaultRect} r
 * @param {number} maxW
 * @param {number} maxH
 * @param {number} gap - between the two pieces of a cut
 * @param {() => number} rand
 * @returns {AssaultRect[]}
 */
export function cutUneven(r, maxW, maxH, gap, rand) {
    const MIN = 44;
    /** @type {AssaultRect[]} */
    const out = [];
    const stack = [r];
    while (stack.length && out.length < 400) {
        const p = /** @type {AssaultRect} */ (stack.pop());
        const overW = p.w / maxW, overH = p.h / maxH;
        const across = overW >= overH ? 'w' : 'h';
        const len = p[across];
        if (Math.max(overW, overH) <= 1 || len < MIN * 2 + gap) { out.push(p); continue; }
        const lo = Math.max(MIN, len * 0.3), hi = Math.min(len - MIN - gap, len * 0.7);
        const at = lo + rand() * Math.max(0, hi - lo);
        const a = { ...p }, b = { ...p };
        if (across === 'w') { a.w = at; b.x = p.x + at + gap; b.w = p.w - at - gap; }
        else { a.h = at; b.y = p.y + at + gap; b.h = p.h - at - gap; }
        stack.push(a, b);
    }
    return out;
}

/**
 * What is left of `f` round `t`: the bands above and below it, then left and
 * right of it, those at least `min` px on each side.
 * @param {AssaultRect} f
 * @param {AssaultRect} t
 * @param {number} [min=44]
 * @returns {AssaultRect[]}
 */
export function subtractRect(f, t, min = 44) {
    const x0 = Math.max(f.x, t.x), y0 = Math.max(f.y, t.y);
    const x1 = Math.min(f.x + f.w, t.x + t.w), y1 = Math.min(f.y + f.h, t.y + t.h);
    if (x1 <= x0 || y1 <= y0) return [f];
    return [
        { x: f.x, y: f.y, w: f.w, h: y0 - f.y },
        { x: f.x, y: y1, w: f.w, h: f.y + f.h - y1 },
        { x: f.x, y: y0, w: x0 - f.x, h: y1 - y0 },
        { x: x1, y: y0, w: f.x + f.w - x1, h: y1 - y0 },
    ].filter((r) => r.w >= min && r.h >= min && r.w > 0 && r.h > 0);
}

/**
 * What of a W x H screen none of `taken` covers, as rectangles at least 44 px
 * on each side (the gutters between cards are left out).
 * @param {number} W
 * @param {number} H
 * @param {AssaultRect[]} taken
 * @returns {AssaultRect[]}
 */
export function freeRects(W, H, taken) {
    const MIN = 44;
    /** @type {AssaultRect[]} */
    let free = [{ x: 0, y: 0, w: W, h: H }];
    for (const t of taken) {
        /** @type {AssaultRect[]} */
        const next = [];
        for (const f of free) next.push(...subtractRect(f, t, 0));
        free = next.filter((r) => r.w >= MIN && r.h >= MIN);
        if (free.length > 300) free = free.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 300);
    }
    return free;
}

/**
 * Sections like a dashboard's, for a screen with no cards to aim at: the
 * screen cut unevenly (cutUneven) into rectangles of mixed sizes, with a
 * gutter between them.
 * @param {number} W
 * @param {number} H
 * @param {() => number} [rand]
 * @returns {AssaultRect[]}
 */
export function dashboardSections(W, H, rand = Math.random) {
    const gap = Math.max(8, Math.min(W, H) * 0.012);
    return cutUneven({ x: gap, y: gap, w: W - gap * 2, h: H - gap * 2 }, Math.max(160, W * 0.36), Math.max(140, H * 0.4), gap, rand);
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
 * @param {string} [params.extent='whole'] - 'whole' (every section, then the ending) | 'part'
 * @param {number} [params.portion=50] - with extent 'part': the share of the sections taken, 10 to 90 (%)
 * @param {number} [params.interval=1000] - ms between the first shots; they come faster as the attack goes on
 * @param {string} [params.ending='space'] - 'space' | 'lattice' | 'none' (extent 'whole' only)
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
    const whole = params.extent !== 'part';
    const portion = num(params.portion, 10, 90, 50) / 100;
    const interval = num(params.interval, 250, 5000, 1000);
    const attack = params.attack === 'blast' || params.attack === 'mixed' ? params.attack : 'cut';

    const unit = Math.min(W, H) * ASSAULT_CUBE.unit;
    const cube = { x: W * ASSAULT_CUBE.at[0], y: H * ASSAULT_CUBE.at[1], unit };

    // Not the sections the cube sits in front of: more than a tenth of one under its outline
    // (seen edge on from below it spans about 1.5 units either side, 1.9 up and 1.1 down)
    const box = { x0: cube.x - unit * 1.5, x1: cube.x + unit * 1.5, y0: cube.y - unit * 1.9, y1: cube.y + unit * 1.1 };
    const clear = (/** @type {AssaultRect} */ r) => {
        const ox = Math.max(0, Math.min(r.x + r.w, box.x1) - Math.max(r.x, box.x0));
        const oy = Math.max(0, Math.min(r.y + r.h, box.y1) - Math.max(r.y, box.y0));
        return ox * oy <= r.w * r.h * 0.1;
    };
    const found = assaultSections(rects, W, H, rand);
    const cubeRect = { x: box.x0, y: box.y0, w: box.x1 - box.x0, h: box.y1 - box.y0 };
    /** @type {AssaultRect[]} */
    const sections = [];
    // A section partly behind the cube: the parts of it outside the cube's outline
    for (const r of found) sections.push(...(clear(r) ? [r] : subtractRect(r, cubeRect)));
    // The whole screen: the room no card covers (a header, a tab bar, margins) is taken too
    if (whole) {
        const maxW = Math.max(240, W * 0.26), maxH = Math.max(200, H * 0.3);
        for (const r of freeRects(W, H, [...found, cubeRect])) sections.push(...cutUneven(r, maxW, maxH, 0, rand));
    }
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
    // Part of the screen: that share of the sections, at least one, never all of them
    const count = whole ? sections.length : Math.max(1, Math.min(sections.length - 1, Math.round(sections.length * portion)));
    const taken = sections.slice(0, Math.min(ASSAULT_MAX_TARGETS, count));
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
                sec: seed, sw: r.w, sh: r.h,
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
                    sec: seed, sw: r.w, sh: r.h,
                });
            }
        }
        // Faster and faster, down to a third of the interval
        at += interval * Math.max(0.33, 1 - targets.length * 0.05) * (0.75 + rand() * 0.5);
    }

    // With every section gone, what is left of the screen goes too
    const endAt = whole && params.ending !== 'none' ? lastOpen + 400 : Infinity;
    const settledAt = Number.isFinite(endAt) ? endAt + ASSAULT_END_MS + 600 : lastOpen + 2500;
    return { width: W, height: H, cube, cubeAt, targets, shards, endAt, settledAt };
}
