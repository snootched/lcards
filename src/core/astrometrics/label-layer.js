/**
 * DOM labels pinned to scene points, over the canvas, on the LCARdS text
 * system (`label-text.js`): each label is a 3 x 3 grid round the point (the
 * marker in the centre cell) holding its text fields, each styled by the
 * text-field keys (font, size, weight, transform, spacing, colour,
 * background). Colours are CSS values (CSS variables stay live, so alert
 * modes recolour them); one absolutely positioned element per label, moved
 * with `translate3d`.
 *
 * Per frame (`layoutLabels`, pure): project, hide what is behind a sphere
 * (an analytic ray test, no GPU readback), fade by distance, apply the
 * `min_distance` / `max_distance` range, then cull collisions (higher
 * priority first, then nearer). `LabelLayer.update` writes only the
 * transforms and opacities that changed; text and colour changes come
 * through `style()` and re-measure only that label. Positions are sub-pixel
 * by default (smoother for fast motion); `snap` rounds them to whole px.
 *
 * @module core/astrometrics/label-layer
 */
import { Vector3 } from 'three';
import { markerSvg } from './markers.js';
import { prefersReducedMotion } from '../../utils/reduced-motion.js';
import { viewDepth, depthNear } from './depth-occlusion.js';
import { distanceAlpha, easeAlpha, HIDDEN_ALPHA } from './distance-fade.js';
import { BUILTIN_LABEL_STYLES, LABEL_POSITIONS, fieldCss, POINTER_FIELD } from './label-text.js';

/** Built-in label styles: font size (px) and default priority */
export const LABEL_STYLES = /** @type {Record<'title' | 'major' | 'minor' | 'tiny', { size: number, priority: number }>} */ (
  Object.fromEntries(Object.entries(BUILTIN_LABEL_STYLES).map(([k, v]) => [k, { size: v.font_size, priority: v.priority }]))
);

/**
 * One text field of a label, as drawn.
 * @typedef {Object} LabelItemField
 * @property {string} [icon] - an icon in a cell of its own before the text
 * @property {string} name
 * @property {string} position - one of LABEL_POSITIONS
 * @property {string} css - fixed inline style (fieldCss)
 * @property {string} text
 * @property {string} color - CSS value
 * @property {string} selectedColor - CSS value, when the point is selected
 * @property {string} [background] - CSS value
 * @property {string} [selectedBackground] - its background while the point is selected (a background map's `selected` key); left out: the same
 */

/**
 * @typedef {Object} LabelItem
 * @property {string} id
 * @property {LabelItemField[]} fields
 * @property {string} style - the point's style name
 * @property {number} priority
 * @property {string} marker - the shape drawn: a built-in name, `image` for a file, `none`
 * @property {number | null} [markerSize] - its width and height, px (null: the shape's own)
 * @property {string | null} [markerSrc] - the file of an `image` marker
 * @property {boolean} [markerBorder] - a dark edge round the marker
 * @property {boolean} [textBorder] - a dark edge round its text (a map's place names)
 * @property {boolean} [markerTint] - an `image` marker is painted in the point's colour
 * @property {[number, number] | null} fade - distance where it starts fading, and where it is gone
 * @property {number} minDistance
 * @property {number} maxDistance
 * @property {number} [unit] - world units per unit of the point's frame (its ranges are in those units); default 1
 * @property {string | null} occluderSkip - the sphere this point belongs to (never hides it)
 * @property {string | null} host - the object the point stands on (`object:`): a depth occluder lets it sit a little inside, a box occluder never hides it
 * @property {boolean} pickable
 * @property {boolean} pickableWithObject - pickable while an object sits at the point (no tap_action of its own)
 * @property {number} clear - radius (world units) of the object sitting at the point (a model, a globe): the label stands off it; 0 for none
 * @property {boolean} leader - a line from the object's edge to a label that stands off it
 * @property {number} w - measured box, CSS px
 * @property {number} h
 * @property {number} ax - the point inside the box (the marker's centre, or the centre cell's), CSS px
 * @property {number} ay
 * @property {boolean} empty - no marker and no text to show
 * @property {boolean} anchor - laid out even when empty (a card is pinned to the point); an empty anchor takes no room from other labels
 * @property {boolean} overlap - never hidden by a collision (shown where it is when no side is free)
 * @property {boolean} spread - like overlap, but its text moves off what it would cover, on a line from its point; the marker stays
 * @property {number[]} [move] - spread: how far (CSS px) its text stands from where it is configured, this frame's target [x, y]
 * @property {boolean} [bare] - spread: it has no text now (a name that shows at times): its mark alone, nothing to move and no line
 * @property {boolean} [apart] - spread: the text left all four sides of its point (it has a line)
 * @property {number[] | null} [moved] - spread: `move` as drawn, eased toward the target [x, y]; null: not drawn yet
 * @property {string} group - labels of one group say the same: where they touch one stands for them, and a label of another group never hides one (empty for none)
 * @property {number} flip - placement this frame: 0 as configured, 1 mirrored left-right, 2 up-down, 3 both (to dodge another label)
 * @property {Vector3 | null} world - position this frame
 * @property {number} alphaScale - 0 to 1 (a sky point below the horizon dims, a rule's opacity)
 * @property {number} [shown] - the alpha as last laid out, eased toward its target (layoutLabels)
 * @property {boolean} selected
 * @property {number} [lead] - with a marker: how far (CSS px) the text stands off it, on a line from the marker (0: none)
 * @property {number[] | null} [textBox] - the text's box inside the label as configured, CSS px [x0, y0, x1, y1] (measured, with `lead`)
 * @property {number} [markRadius] - half the marker's size, CSS px (measured, with `lead`)
 * @property {boolean | null} [picked] - selected (or not) by the point's own `selected` setting, whatever was tapped; null: a tap decides
 * @property {number} sx - projected position, CSS px
 * @property {number} sy
 * @property {number} depth
 * @property {number} reach - the object's radius on screen this frame, CSS px (0 for none)
 * @property {number} gap - how far the label stands off the point this frame, CSS px
 * @property {number} alpha
 * @property {boolean} visible
 * @property {'ok' | 'off' | 'occluded' | 'range' | 'culled' | 'away'} reason - away: outside the frame, its pointer shows
 * @property {{ distance: boolean, label?: string } | null} [pointer] - while the point is outside the frame it has a pointer at the frame's edge, on the side it lies (`label`: its own words, for a point without a label)
 * @property {{ x: number, y: number, w: number, h: number, angle: number, more: number } | null} [edge] - its pointer this frame: the box (CSS px), the way it points (radians, 0 right, clockwise) and how many pointers it stands for besides its own; null: none
 * @property {number[]} [edgeDir] - the side it lies on this frame, a unit vector on the screen
 * @property {number} [pw] - its pointer's measured size, CSS px
 * @property {number} [ph]
 * @property {string} [away] - what its pointer says after the name (the scene writes how far the point is)
 */

/**
 * What hides labels behind it: a sphere (globes), an oriented box (`inverse`:
 * world to box space, the box centred there with half sizes `half`), or a
 * depth image of meshes (models; `bias(host, dist, id)`: how far, scene units, a
 * point may sit behind the image and still show, for points on that object or
 * that a model sits at).
 * @typedef {{ kind?: 'sphere', center: Vector3, radius: number, id: string }
 *   | { kind: 'box', inverse: import('three').Matrix4, half: number[], id: string }
 *   | { kind: 'depth', snapshot: import('./depth-occlusion.js').DepthSnapshot, bias: (host: string | null, dist: number, id: string) => number, id: string }} Occluder
 */

/**
 * A label item with defaults (the per-frame fields cleared).
 * @param {Partial<LabelItem> & { id: string }} o
 * @returns {LabelItem}
 */
export function labelItem(o) {
  const style = o.style ?? 'minor';
  return {
    fields: [],
    priority: (BUILTIN_LABEL_STYLES[style] ?? BUILTIN_LABEL_STYLES.minor).priority,
    marker: 'none',
    fade: null,
    minDistance: 0,
    maxDistance: Infinity,
    occluderSkip: null,
    host: null,
    pickable: false,
    pickableWithObject: false,
    clear: 0,
    leader: true,
    w: 0,
    h: 0,
    ax: NaN,
    ay: NaN,
    empty: false,
    anchor: false,
    overlap: false,
    spread: false,
    group: '',
    flip: 0,
    world: null,
    alphaScale: 1,
    selected: false,
    pointer: null,
    ...o,
    edge: null,
    style,
    sx: 0,
    sy: 0,
    depth: 0,
    reach: 0,
    gap: 0,
    alpha: 0,
    visible: false,
    reason: 'off'
  };
}

/** The point's offset inside the box (centre when not measured) @param {LabelItem} it */
const anchorX = (it) => (Number.isFinite(it.ax) ? it.ax : it.w / 2);
/** @param {LabelItem} it */
const anchorY = (it) => (Number.isFinite(it.ay) ? it.ay : it.h / 2);

/** Placements tried before a label is culled: 0 as configured, 1 mirrored left-right, 2 up-down, 3 both */
const FLIPS = [0, 1, 2, 3];
/** Room (CSS px) a mirrored label needs round its configured place before it goes back */
const BACK_MARGIN = 8;

/**
 * Whether mirroring changes anything: the fields sit off the point that way.
 * @param {LabelItem} it
 * @param {number} flip
 */
function canFlip(it, flip) {
  // a label standing off an object goes to either side of it
  if (it.gap > 0 && flip === 1) return true;
  const off = (/** @type {number} */ i) => it.fields.some((f) => (LABEL_POSITIONS[f.position] ?? [2, 2])[i] !== 2);
  if (flip & 1 && !off(1)) return false;
  if (flip & 2 && !off(0)) return false;
  return true;
}

/**
 * The label's box in CSS px for a placement: a mirrored label keeps the
 * point where it was, so the box mirrors round the anchor.
 * @param {LabelItem} it
 * @param {number} flip
 * @returns {number[]}
 */
export function labelBox(it, flip = 0) {
  const ax = flip & 1 ? it.w - anchorX(it) : anchorX(it);
  const ay = flip & 2 ? it.h - anchorY(it) : anchorY(it);
  let x0 = it.sx - ax;
  let y0 = it.sy - ay;
  if (it.gap > 0) {
    // Standing off an object: the side the box lies on (a centred one to the
    // right, mirrored to the left), its near edge `gap` from the point
    let dx = Math.sign(it.w / 2 - ax);
    const dy = Math.sign(it.h / 2 - ay);
    if (dx === 0 && dy === 0) dx = flip & 1 ? -1 : 1;
    const g = dx !== 0 && dy !== 0 ? it.gap * Math.SQRT1_2 : it.gap;
    if (dx > 0) x0 = it.sx + g;
    else if (dx < 0) x0 = it.sx - g - it.w;
    if (dy > 0) y0 = it.sy + g;
    else if (dy < 0) y0 = it.sy - g - it.h;
  }
  return [x0, y0, x0 + it.w, y0 + it.h];
}

/**
 * The line from a point's marker to its text, when the text stands off the marker
 * (`lead`): from the marker's edge toward the nearest point of the text, in CSS px.
 * Null when there is none, or no room for one.
 * @param {LabelItem} it
 * @param {number[]} box - the label's box (labelBox)
 * @param {number} flip
 * @returns {[number, number, number, number] | null} x, y, length, angle (radians)
 */
export function leadLine(it, box, flip = 0) {
  const tb = it.textBox;
  if (!it.leader || !(Number(it.lead) > 0) || !tb) return null;
  // a mirrored label mirrors its text box round its own middle
  const x0 = box[0] + (flip & 1 ? it.w - tb[2] : tb[0]), x1 = box[0] + (flip & 1 ? it.w - tb[0] : tb[2]);
  const y0 = box[1] + (flip & 2 ? it.h - tb[3] : tb[1]), y1 = box[1] + (flip & 2 ? it.h - tb[1] : tb[3]);
  const ex = Math.min(Math.max(it.sx, x0), x1), ey = Math.min(Math.max(it.sy, y0), y1);
  const dx = ex - it.sx, dy = ey - it.sy;
  const d = Math.hypot(dx, dy);
  const from = (it.markRadius ?? 0) + 2;
  const len = d - from - 3;
  if (len < 4) return null;
  return [it.sx + (dx / d) * from, it.sy + (dy / d) * from, len, Math.atan2(dy, dx)];
}

/** A spread label's text: how fine and how far (CSS px) it looks for a free place up and down */
const SPREAD_STEP = 4, SPREAD_REACH = 260;
/** ... how far off its usual side it stands once it has left it, so its line shows, and the room between two texts */
const SPREAD_OUT = 14, SPREAD_ROOM = 3;
/** ... what going the other way than up or down, or to the other side, counts for, and how much nearer (px) a place must be to leave the one it has */
const SPREAD_TURN = 24, SPREAD_SIDE = 60, SPREAD_STAY = 40;

/**
 * The text's box of a label (its marker left out), CSS px, as configured or moved.
 * @param {LabelItem} it
 * @param {number[]} [move]
 * @returns {number[]}
 */
export function spreadBox(it, move = [0, 0]) {
  const [x, y] = labelBox(it, 0);
  const tb = it.textBox ?? [0, 0, it.w, it.h];
  return [x + tb[0] + move[0], y + tb[1] + move[1], x + tb[2] + move[0], y + tb[3] + move[1]];
}

/**
 * Where a spread label's text goes: as configured or on another side of its point when that is free,
 * else the nearest free place beside it, up or down; where it was last frame unless one is clearly nearer.
 * With no free place at all it stays as configured (shown over the others).
 * @param {LabelItem} it
 * @param {(box: number[], margin?: number) => boolean} free
 * @param {number} lean - below 0: rather up (the point lies above those it is piled with)
 * @returns {{ move: number[], apart: boolean }}
 */
export function spreadMove(it, free, lean = 0) {
  const b = spreadBox(it);
  const mx = 2 * it.sx - b[2] - b[0], my = 2 * it.sy - b[3] - b[1];
  const at = (/** @type {number[]} */ m) => spreadBox(it, m);
  const had = it.move && !it.apart ? it.move : null;
  // beside the point: its own side, the one it had, the others
  const sides = [[0, 0], [mx, 0], [0, my], [mx, my]];
  // (a side it had: the same one of the four, as the point moves with its text)
  if (had && free(at(had)) && (had[0] || had[1]) && !free(at([0, 0]), BACK_MARGIN)) return { move: had, apart: false };
  for (const m of sides) if (free(at(m), it.apart ? BACK_MARGIN : 0)) return { move: m, apart: false };
  // off it, on a line: level with the point, then further up and down
  const level = it.sy - (b[1] + b[3]) / 2;
  const right = (b[0] + b[2]) / 2 >= it.sx;
  /** @type {{ move: number[], cost: number } | null} */
  let best = null;
  for (const other of [false, true]) {
    const dx = (other ? mx : 0) + (right !== other ? SPREAD_OUT : -SPREAD_OUT);
    for (let k = 0; k * SPREAD_STEP <= SPREAD_REACH; k++) {
      for (const way of k ? [-1, 1] : [1]) {
        const dy = level + way * k * SPREAD_STEP;
        const cost = k * SPREAD_STEP + (other ? SPREAD_SIDE : 0) + (k && lean && Math.sign(lean) !== way ? SPREAD_TURN : 0);
        if ((best && cost >= best.cost) || !free(at([dx, dy]))) continue;
        best = { move: [dx, dy], cost };
      }
    }
  }
  if (it.apart && it.move && free(at(it.move))) {
    const cost = Math.abs(it.move[1] - level);
    if (!best || cost <= best.cost + SPREAD_STAY) return { move: it.move, apart: true };
  }
  return best ? { move: best.move, apart: true } : { move: [0, 0], apart: false };
}

/**
 * The line from a spread label's point to its text, while the text has left its point's sides.
 * @param {LabelItem} it
 * @param {number[]} box - the text's box as drawn
 * @returns {[number, number, number, number] | null} x, y, length, angle (radians)
 */
export function spreadLine(it, box) {
  if (!it.leader || !it.apart) return null;
  const ex = Math.min(Math.max(it.sx, box[0]), box[2]), ey = Math.min(Math.max(it.sy, box[1]), box[3]);
  const d = Math.hypot(ex - it.sx, ey - it.sy);
  const from = Math.max(4, it.reach);
  if (d - from < 4) return null;
  return [it.sx + ((ex - it.sx) / d) * from, it.sy + ((ey - it.sy) / d) * from, d - from, Math.atan2(ey - it.sy, ex - it.sx)];
}

/** Room (CSS px) between an object's edge and a label standing off it, the leader's length */
export const LEADER_PX = 14;
/** The most (CSS px) a label stands off its object: a close-up globe does not push it off the card */
const GAP_MAX = 160;

/**
 * The leader of a label standing off an object, in CSS px: from the object's
 * edge toward the nearest point of the box. Null when there is none.
 * @param {LabelItem} it
 * @param {number[]} box
 * @returns {[number, number, number, number] | null} x, y, length, angle (radians)
 */
export function leaderLine(it, box) {
  if (!it.leader || it.gap <= 0) return null;
  const ex = Math.min(Math.max(it.sx, box[0]), box[2]);
  const ey = Math.min(Math.max(it.sy, box[1]), box[3]);
  const dx = ex - it.sx;
  const dy = ey - it.sy;
  const d = Math.hypot(dx, dy);
  const len = d - it.reach;
  if (len < 2) return null;
  return [it.sx + (dx / d) * it.reach, it.sy + (dy / d) * it.reach, len, Math.atan2(dy, dx)];
}

const _o = new Vector3();
const _d = new Vector3();
const _e = new Vector3();
/**
 * Whether the segment from p along dir (unit, world) for `reach` passes
 * through an oriented box (slab test in box space; the box shrunk 2 % so a
 * point on its face is not hidden by it).
 * @param {Vector3} p
 * @param {Vector3} dir
 * @param {number} reach - Infinity for an orthographic camera
 * @param {import('three').Matrix4} inverse - world to box space
 * @param {number[]} half
 */
export function rayHitsBox(p, dir, reach, inverse, half) {
  _o.copy(p).applyMatrix4(inverse);
  // the direction in box space (no translation; scale kept so t stays in world units)
  _e.copy(p).add(dir).applyMatrix4(inverse);
  _d.copy(_e).sub(_o);
  let t0 = 1e-6;
  let t1 = reach;
  for (let a = 0; a < 3; a++) {
    const o = _o.getComponent(a);
    const d = _d.getComponent(a);
    const h = half[a] * 0.98;
    if (Math.abs(d) < 1e-12) {
      if (o < -h || o > h) return false;
      continue;
    }
    let ta = (-h - o) / d;
    let tb = (h - o) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
}

/**
 * Lay out the labels for one frame (in place): which show, where, how opaque.
 * @param {LabelItem[]} items
 * @param {import('three').Camera} camera - matrices up to date
 * @param {number} width - CSS px
 * @param {number} height
 * @param {Occluder[]} [occluders]
 * @param {number} [dt] - ms since the last layout: a label eases to its range's alpha over FADE_MS (none: at once)
 * @param {number[][]} [keepOut] - boxes of the frame a pointer stays clear of ([x0, y0, x1, y1], CSS px: the card's legend)
 * @returns {{ visible: number, culled: number, occluded: number, fading: number }}
 */
export function layoutLabels(items, camera, width, height, occluders = [], dt = Infinity, keepOut = []) {
  const v = new Vector3();
  const dir = new Vector3();
  const oc = new Vector3();
  const cam = new Vector3().setFromMatrixPosition(camera.matrixWorld);
  const ortho = /** @type {any} */ (camera).isOrthographicCamera === true;
  const back = ortho ? new Vector3(0, 0, 1).transformDirection(camera.matrixWorld) : null;
  // CSS px per world unit at a distance (projectionMatrix[5]: cot(fov/2), or 2/(top-bottom) times zoom)
  const p5 = camera.projectionMatrix.elements[5];
  const pxPerUnit = (/** @type {number} */ dist) => (p5 * height) / 2 / (ortho ? 1 : Math.max(dist, 1e-9));
  /** @type {LabelItem[]} */
  const live = [];
  /** Points outside the frame that have a pointer @type {LabelItem[]} */
  const away = [];
  const inView = new Vector3();
  let occluded = 0;
  let fading = 0;
  for (const it of items) {
    it.visible = false;
    it.reason = 'off';
    it.edge = null;
    const p = it.world;
    if (!p || (it.empty && !it.anchor)) { it.shown = undefined; continue; }
    // its range is in its own frame's units (a point inside a system: the system's); eased over time,
    // so a label the camera passes in one frame (a long fly-to) still fades
    const dist = cam.distanceTo(p);
    const target = it.alphaScale > 0 ? it.alphaScale * distanceAlpha(it, dist / (it.unit ?? 1)) : 0;
    it.shown = easeAlpha(it.shown, target, dt);
    if (it.shown !== target) fading++;
    if (it.shown <= HIDDEN_ALPHA) { if (it.alphaScale > 0) it.reason = 'range'; continue; }
    v.copy(p).project(camera);
    // Outside the frame with a pointer: the side it lies on, from the middle of the view. Read in the
    // camera's own space, so a point behind the camera (south of a tilted map's near edge) has a side too.
    if (it.pointer && (v.z > 1 || v.z < -1 || v.x < -1 || v.x > 1 || v.y < -1 || v.y > 1)) {
      inView.copy(p).applyMatrix4(camera.matrixWorldInverse);
      const dx = inView.x * camera.projectionMatrix.elements[0] * width, dy = -inView.y * p5 * height;
      const length = Math.hypot(dx, dy);
      if (length > 1e-9) { it.edgeDir = [dx / length, dy / length]; it.depth = dist; it.alpha = it.shown; away.push(it); }
      continue;
    }
    if (v.z > 1 || v.z < -1 || v.x < -1.2 || v.x > 1.2 || v.y < -1.2 || v.y > 1.2) continue;
    it.sx = (v.x * 0.5 + 0.5) * width;
    it.sy = (-v.y * 0.5 + 0.5) * height;
    it.depth = dist;
    // The object at the point, on screen: the label stands off its edge
    it.reach = it.clear > 0 ? Math.min(GAP_MAX, it.clear * pxPerUnit(dist)) : 0;
    it.gap = it.reach > 0 ? it.reach + LEADER_PX : 0;
    // Behind a sphere: the ray from the point toward the camera passes inside it
    if (back) dir.copy(back);
    else dir.copy(cam).sub(p).divideScalar(Math.max(dist, 1e-9));
    const reach = back ? Infinity : dist;
    let hidden = false;
    for (const s of occluders) {
      if (s.id === it.occluderSkip) continue;
      if (s.kind === 'depth') {
        const behind = viewDepth(p, camera, oc) - depthNear(s.snapshot, it.sx / width, it.sy / height, it.host === null ? 1 : 0);
        if (behind > s.bias(it.host, dist, it.id)) { hidden = true; break; }
        continue;
      }
      if (s.kind === 'box') {
        if (s.id === it.host) continue;
        if (rayHitsBox(p, dir, reach, s.inverse, s.half)) { hidden = true; break; }
        continue;
      }
      oc.copy(s.center).sub(p);
      const tc = oc.dot(dir);
      if (tc <= 0 || tc >= reach) continue;
      const r = s.radius * 0.98;
      if (oc.lengthSq() - tc * tc < r * r) { hidden = true; break; }
    }
    if (hidden) { occluded++; it.reason = 'occluded'; continue; }
    it.alpha = it.shown;
    // Nothing drawn (only a card on the point): placed, but no box to collide
    if (it.empty) { it.visible = true; it.reason = 'ok'; continue; }
    live.push(it);
  }
  // Collision: selected first, then priority, then nearer; boxes in CSS px
  live.sort((a, b) => Number(b.selected) - Number(a.selected) || b.priority - a.priority || a.depth - b.depth);
  /** @type {number[][]} */
  const placed = [];
  /** The boxes placed, by group @type {Map<string, number[][]>} */
  const groups = new Map();
  let culled = 0;
  // The marks of the spread labels: their texts stay clear of every one of them, theirs too once off its sides
  const spreads = live.filter((it) => it.spread);
  /** @type {Map<LabelItem, number[]>} */
  const marks = new Map(spreads.map((it) => { const r = it.markRadius ?? 0; return [it, [it.sx - r, it.sy - r, it.sx + r, it.sy + r]]; }));
  const meets = (/** @type {number[]} */ p, /** @type {number[]} */ b, m = 0) => b[0] - m < p[2] && b[2] + m > p[0] && b[1] - m < p[3] && b[3] + m > p[1];
  for (const it of live) {
    if (it.spread) {
      const own = /** @type {number[]} */ (marks.get(it));
      const others = spreads.filter((o) => o !== it).map((o) => /** @type {number[]} */ (marks.get(o)));
      const free = (/** @type {number[]} */ b, m = 0) => b[0] >= m && b[1] >= m && b[2] <= width - m && b[3] <= height - m
        && !placed.some((p) => meets(p, b, m + SPREAD_ROOM)) && !others.some((p) => meets(p, b, m)) && !keepOut.some((p) => meets(p, b, m));
      const piled = others.filter((p) => meets(p, own));
      const lean = piled.length ? it.sy - piled.reduce((sum, p) => sum + (p[1] + p[3]) / 2, 0) / piled.length : 0;
      const { move, apart } = it.bare ? { move: [0, 0], apart: false } : spreadMove(it, free, lean);
      it.move = move;
      it.apart = apart;
      it.flip = 0;
      if (!it.bare) placed.push(spreadBox(it, move));
      if (own[2] > own[0]) placed.push(own);
      it.visible = true;
      it.reason = 'ok';
      continue;
    }
    // As configured when it fits (a mirrored label goes back only with room to
    // spare, so it does not flicker at the edge), else where it was last frame,
    // else mirrored left-right, up-down, both
    // The card's edges count too: a placement that stays on the card wins
    // over one cut off by the edge (which is still better than none)
    const clashes = (/** @type {number[]} */ b, m = 0) => placed.some((p) => b[0] - m < p[2] && b[2] + m > p[0] && b[1] - m < p[3] && b[3] + m > p[1]);
    const inside = (/** @type {number[]} */ b, m = 0) => b[0] >= m && b[1] >= m && b[2] <= width - m && b[3] <= height - m;
    const order = [0, it.flip, ...FLIPS].filter((f, i, all) => all.indexOf(f) === i && (f === 0 || canFlip(it, f)));
    /** @type {[number, number[]] | null} */
    let pick = null;
    for (const strict of [true, false]) {
      for (const flip of order) {
        const b = labelBox(it, flip);
        // back to as configured only with room to spare (no flicker at the edge)
        const m = flip === 0 && it.flip !== 0 ? BACK_MARGIN : 0;
        if (clashes(b, m) || (strict && !inside(b, m))) continue;
        pick = [flip, b];
        break;
      }
      if (pick) break;
    }
    // overlap: shown anyway, where it was (or as configured)
    if (!pick && (it.overlap || it.group)) {
      const b = labelBox(it, it.flip);
      // (one of a group gives way only to a label that says the same)
      const alike = !it.overlap && (groups.get(it.group) ?? []).some((p) => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]);
      if (!alike) pick = [canFlip(it, it.flip) || it.flip === 0 ? it.flip : 0, b];
    }
    const box = pick ? pick[1] : null;
    if (pick) it.flip = pick[0];
    if (!box) { culled++; it.reason = 'culled'; continue; }
    placed.push(box);
    if (it.group) { const like = groups.get(it.group); if (like) like.push(box); else groups.set(it.group, [box]); }
    it.visible = true;
    it.reason = 'ok';
  }
  // Pointers: each stands where the line from the middle of the frame toward its point leaves the frame,
  // whole inside it. The nearer first: one that lies the same way as a nearer one (or would cover it) is
  // counted on that one and not drawn.
  away.sort((a, b) => a.depth - b.depth);
  /** @type {{ it: LabelItem, box: number[] }[]} */
  const edges = [];
  for (const it of away) {
    const w = it.pw || POINTER_SIZE[0], h = it.ph || POINTER_SIZE[1];
    const [dx, dy] = /** @type {number[]} */ (it.edgeDir);
    const box = clearOf(pointerBox(dx, dy, w, h, width, height), keepOut, width, height);
    // (the same way: over a nearer one's box, or within POINTER_SAME_WAY of its direction)
    const under = edges.find((e) => (box[0] < e.box[2] && box[2] > e.box[0] && box[1] < e.box[3] && box[3] > e.box[1])
      || /** @type {number[]} */ (e.it.edgeDir)[0] * dx + /** @type {number[]} */ (e.it.edgeDir)[1] * dy > POINTER_SAME_WAY);
    if (under) { /** @type {any} */ (under.it.edge).more++; it.reason = 'culled'; culled++; continue; }
    it.edge = { x: box[0], y: box[1], w, h, angle: Math.atan2(dy, dx), more: 0 };
    it.reason = 'away';
    edges.push({ it, box });
  }
  return { visible: live.filter((it) => it.visible).length, culled, occluded, fading };
}

/** Two points lie the same way when their directions from the middle of the frame are within 20 degrees (its cosine) */
const POINTER_SAME_WAY = Math.cos((20 * Math.PI) / 180);

/** How far (CSS px) a pointer stays from the frame's edge */
const POINTER_PAD = 6;

/**
 * A pointer's box: its middle on the line from the middle of the frame along (dx, dy), as far out
 * as it goes with the whole box inside the frame.
 * @param {number} dx @param {number} dy - a unit vector on the screen (y down)
 * @param {number} w @param {number} h - the box's size, CSS px
 * @param {number} width @param {number} height - the frame's
 * @returns {number[]} [x0, y0, x1, y1]
 */
export function pointerBox(dx, dy, w, h, width, height) {
  const halfW = Math.max(1, width / 2 - w / 2 - POINTER_PAD), halfH = Math.max(1, height / 2 - h / 2 - POINTER_PAD);
  const t = Math.min(Math.abs(dx) > 1e-9 ? halfW / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-9 ? halfH / Math.abs(dy) : Infinity);
  const cx = width / 2 + dx * t, cy = height / 2 + dy * t;
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
}
/** Room (CSS px) between a pointer and a box it stays clear of */
const KEEP_OUT_GAP = 4;

/**
 * A pointer's box moved clear of the boxes it must not cover (the card's legend): along the edge it
 * stands on, the shorter way that keeps it in the frame; with no room there, inward.
 * @param {number[]} box - [x0, y0, x1, y1]
 * @param {number[][]} keepOut
 * @param {number} width @param {number} height - the frame's
 * @returns {number[]}
 */
export function clearOf(box, keepOut, width, height) {
  let out = box;
  for (const r of keepOut) {
    if (!(out[0] < r[2] && out[2] > r[0] && out[1] < r[3] && out[3] > r[1])) continue;
    const w = out[2] - out[0], h = out[3] - out[1];
    // the edge it stands on: left or right (it slides up or down), else top or bottom (it slides sideways)
    const side = Math.min(out[0], width - out[2]) <= Math.min(out[1], height - out[3]);
    /** @type {number[][]} */
    const ways = side
      ? [[out[0], r[1] - KEEP_OUT_GAP - h], [out[0], r[3] + KEEP_OUT_GAP]]
      : [[r[0] - KEEP_OUT_GAP - w, out[1]], [r[2] + KEEP_OUT_GAP, out[1]]];
    // (and inward, when the box it avoids fills the edge)
    ways.push(side ? [out[0] < width / 2 ? r[2] + KEEP_OUT_GAP : r[0] - KEEP_OUT_GAP - w, out[1]] : [out[0], out[1] < height / 2 ? r[3] + KEEP_OUT_GAP : r[1] - KEEP_OUT_GAP - h]);
    const fits = ways.filter(([x, y]) => x >= POINTER_PAD && y >= POINTER_PAD && x + w <= width - POINTER_PAD && y + h <= height - POINTER_PAD);
    const inward = ways[2];
    const best = fits.filter((p) => p !== inward).sort((a, b) => Math.hypot(a[0] - out[0], a[1] - out[1]) - Math.hypot(b[0] - out[0], b[1] - out[1]))[0] ?? (fits.includes(inward) ? inward : null);
    if (best) out = [best[0], best[1], best[0] + w, best[1] + h];
  }
  return out;
}

/** A pointer's size before it is measured, CSS px */
const POINTER_SIZE = [120, 24];

/** A tap this close (CSS px) to a label's box is on the label */
const PICK_PAD = 4;

/**
 * The visible pickable label at (x, y): inside its box (text and marker,
 * as placed this frame, padded a little), else its point within r px (or
 * the object at it, on screen). Of
 * several, the one whose point is nearest.
 * @param {LabelItem[]} items
 * @param {number} x
 * @param {number} y
 * @param {number} [r]
 * @returns {LabelItem | null}
 */
export function pickLabel(items, x, y, r = 18) {
  let best = null;
  let bd = Infinity;
  // a pointer at the frame's edge is its point: a tap on it is a tap on the point
  for (const it of items) {
    const e = it.edge;
    if (e && it.pickable && x >= e.x - PICK_PAD && x <= e.x + e.w + PICK_PAD && y >= e.y - PICK_PAD && y <= e.y + e.h + PICK_PAD) return it;
  }
  // (a text that moved away from its point is its own: a tap on it is not a tap on a point beside it)
  for (const it of items) {
    if (!it.visible || !it.spread || !(it.pickable || (it.pickableWithObject && it.clear > 0))) continue;
    const [x0, y0, x1, y1] = spreadBox(it, it.moved ?? it.move);
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return it;
  }
  for (const it of items) {
    if (!it.visible || !(it.pickable || (it.pickableWithObject && it.clear > 0))) continue;
    const d = (it.sx - x) ** 2 + (it.sy - y) ** 2;
    // on the object at the point counts too
    const rr = Math.max(r, it.reach);
    let on = d < rr * rr;
    if (!on && it.w > 0 && it.h > 0) {
      const [x0, y0, x1, y1] = it.spread ? spreadBox(it, it.moved ?? it.move) : labelBox(it, it.flip);
      on = x >= x0 - PICK_PAD && x <= x1 + PICK_PAD && y >= y0 - PICK_PAD && y <= y1 + PICK_PAD;
    }
    if (on && d < bd) { bd = d; best = it; }
  }
  return best;
}

/** How fast a spread label's text eases to its new place, ms */
const SPREAD_EASE_MS = 90;
/** How long a tapped point's flash lasts, ms */
const FLASH_MS = 400;

const CSS = `
.astro-labels { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.astro-label { position: absolute; left: 0; top: 0; white-space: nowrap; display: grid;
  grid-template-columns: auto auto auto; grid-template-rows: auto auto auto; column-gap: var(--ha-space-1); row-gap: 1px;
  line-height: 1; will-change: transform; opacity: 0; transition: opacity var(--ha-animation-duration-fast, 150ms); }
/* a tap was taken: the point's mark and its text flash once (not under reduced motion: flash()) */
@keyframes astro-tapped { from { filter: brightness(2.6) drop-shadow(0 0 6px currentColor); } to { filter: brightness(1) drop-shadow(0 0 0 transparent); } }
.astro-label.tapped > *, .astro-pointer.tapped > * { animation: astro-tapped ${FLASH_MS}ms ease-out; }
.astro-label .cell { display: flex; flex-direction: column; justify-content: center; gap: 1px; }
.astro-label .cell.c1 { align-items: flex-end; text-align: right; }
.astro-label .cell.c2 { align-items: center; text-align: center; }
.astro-label .cell.c3 { align-items: flex-start; text-align: left; }
.astro-label .cell.r1 { justify-content: flex-end; }
.astro-label .cell.r3 { justify-content: flex-start; }
.astro-label.fx .cell.c1 { grid-column: 3 !important; align-items: flex-start; text-align: left; }
.astro-label.fx .cell.c3 { grid-column: 1 !important; align-items: flex-end; text-align: right; }
.astro-label.fy .cell.r1 { grid-row: 3 !important; justify-content: flex-start; }
.astro-label.fy .cell.r3 { grid-row: 1 !important; justify-content: flex-end; }
.astro-label .mk { display: inline-flex; transition: transform var(--ha-animation-duration-fast, 150ms); }
/* a dark edge, so a mark or a name reads over bright cloud (a marker's border, a map's place names) */
.astro-label .mk.edge { filter: drop-shadow(0 0 1px var(--primary-background-color, black)) drop-shadow(0 0 1.5px var(--primary-background-color, black)) drop-shadow(0 0 2px var(--primary-background-color, black)); }
.astro-label.edge .f { text-shadow: 0 0 2px var(--primary-background-color, black), 0 0 3px var(--primary-background-color, black), 0 0 5px var(--primary-background-color, black); }
.astro-label.sel .mk { transform: scale(var(--astro-selected-scale, 1)); }
/* (a larger mark takes its room in the label too, so the text beside it moves out with it) */
.astro-labels.sel-larger .astro-label.sel .mk { margin: calc(var(--astro-mark, 0px) * (var(--astro-selected-scale, 1) - 1) / 2); }
.astro-label.lead .cell.c3 { padding-left: var(--astro-lead); }
.astro-label.lead .cell.c1 { padding-right: var(--astro-lead); }
.astro-label.lead.fx .cell.c3 { padding-left: 0; padding-right: var(--astro-lead); }
.astro-label.lead.fx .cell.c1 { padding-right: 0; padding-left: var(--astro-lead); }
.astro-label.lead .cell.r1 { padding-bottom: calc(var(--astro-lead) * 0.6); }
.astro-label.lead .cell.r3 { padding-top: calc(var(--astro-lead) * 0.6); }
.astro-label.lead.fy .cell.r1 { padding-bottom: 0; padding-top: calc(var(--astro-lead) * 0.6); }
.astro-label.lead.fy .cell.r3 { padding-top: 0; padding-bottom: calc(var(--astro-lead) * 0.6); }
.astro-hair { position: absolute; left: 0; top: 0; background: currentColor; opacity: 0; pointer-events: none;
  transition: opacity var(--ha-animation-duration-fast, 150ms); will-change: transform; }
.astro-hair.h { width: 100%; height: 1px; }
.astro-hair.v { width: 1px; height: 100%; }
.astro-label .mk-img { display: block; }
.astro-leader { position: absolute; left: 0; top: 0; height: 1px; transform-origin: 0 50%; background: currentColor;
  opacity: 0; transition: opacity var(--ha-animation-duration-fast, 150ms); will-change: transform; }
.astro-leader.spread { height: 2px; margin-top: -1px; }
.astro-label .f { display: inline-block; translate: var(--astro-move, none); }
/* a field with an icon: the icon in front of the text; with a box behind the text, in a cell of its own in the
   text's colour at the box's left side (the icon area of a button), the icon in the box's colour */
.astro-label .f.icon { display: inline-flex; align-items: center; gap: var(--ha-space-1); --mdc-icon-size: 1em; }
.astro-label .f.icon .ic { display: flex; align-items: center; }
/* (no icon in front of a text that is not there yet) */
.astro-label .f.icon:has(> .tx:empty) { display: none; }
.astro-label .f.icon.boxed { align-items: stretch; padding: 0 !important; gap: 0; }
.astro-label .f.icon.boxed .ic { background: currentColor; padding: 0 0.2em; }
.astro-label .f.icon.boxed .ic > ha-icon { color: var(--astro-box); }
.astro-label .f.icon.boxed .tx { padding: 1px var(--astro-box-padding, 8px); }
.astro-pointer { position: absolute; left: 0; top: 0; display: flex; align-items: center; gap: var(--ha-space-2); white-space: nowrap; line-height: 1;
  padding: var(--ha-space-1) var(--ha-space-2); border: var(--ha-border-width-sm) solid currentColor;
  background: var(--primary-background-color, black);
  opacity: 0; transition: opacity var(--ha-animation-duration-fast, 150ms); will-change: transform; }
/* the arrow turns inside its cell: the cell itself stands still */
.astro-pointer .arrow { display: flex; align-items: center; justify-content: center; }
/* a dart, notched at its tail, so that it says which end is the front at any turn */
.astro-pointer .arrow > span { display: block; width: 1.1em; height: 1.1em; background: currentColor; clip-path: polygon(0 8%, 100% 50%, 0 92%, 26% 50%); }
.astro-pointer .away, .astro-pointer .more { opacity: 0.75; font-size: 0.8em; }
/* labels.pointer.font_size: the name, the distance and "+n" in one size */
.astro-labels.pointer-size .astro-pointer .name, .astro-labels.pointer-size .astro-pointer .away, .astro-labels.pointer-size .astro-pointer .more { font-size: var(--astro-pointer-size) !important; }
.astro-pointer .away:empty, .astro-pointer .more:empty { display: none; }
/* labels.pointer.shape: block. The references' paired blocks: the arrow in a darker cell of its own at the left, the name and
   the distance on a block in the pointer's colour, with the page's colour for its text */
.astro-labels.pointer-block .astro-pointer { padding: 0; border: 0; gap: var(--ha-space-1); background: none; align-items: stretch; }
.astro-labels.pointer-block .astro-pointer .arrow { order: 0 !important; padding: 0 var(--ha-space-2); background: color-mix(in srgb, currentColor 52%, black); }
.astro-labels.pointer-block .astro-pointer .arrow > span { background: var(--primary-text-color, white); }
.astro-labels.pointer-block .astro-pointer .name, .astro-labels.pointer-block .astro-pointer .away, .astro-labels.pointer-block .astro-pointer .more {
  display: flex; align-items: center; background: currentColor !important; -webkit-text-fill-color: var(--primary-background-color, black);
  padding: var(--ha-space-1) var(--ha-space-2) !important; margin-left: calc(var(--ha-space-1) * -1); }
.astro-labels.pointer-block .astro-pointer .name { margin-left: 0; }
.astro-labels.pointer-block .astro-pointer .away:empty, .astro-labels.pointer-block .astro-pointer .more:empty { display: none; }
.astro-labels.pointer-block .astro-pointer .away, .astro-labels.pointer-block .astro-pointer .more { opacity: 1; }
`;

/**
 * Write the box behind a field's text; its icon's cell takes the box's colour for the icon.
 * @param {{ el: HTMLElement, background: string }} fe
 * @param {string} box
 */
function writeBox(fe, box) {
  fe.el.style.background = box;
  fe.background = box;
  if (!fe.el.classList.contains('icon')) return;
  fe.el.classList.toggle('boxed', !!box);
  if (box) fe.el.style.setProperty('--astro-box', box);
}

/**
 * @typedef {Object} LabelEls
 * @property {HTMLElement} el
 * @property {HTMLElement | null} mk
 * @property {HTMLElement} center - the centre cell
 * @property {Map<string, { el: HTMLElement, tx: HTMLElement, text: string, color: string, background: string }>} fields
 * @property {number} x
 * @property {number} y
 * @property {number} op
 * @property {number} flip - the placement classes on the element
 * @property {string} color
 * @property {string} svg
 * @property {string} [move] - a spread label's text as moved, written
 * @property {HTMLElement} ld - the leader line (a sibling: the label's own box is the text)
 * @property {string} ldKey - the leader as written (x, y, length, angle; '' hidden)
 * @property {{ el: HTMLElement, arrow: HTMLElement, name: HTMLElement, away: HTMLElement, more: HTMLElement, text: string, key: string } | null} pt - its pointer at the frame's edge (a point with `pointer`)
 */

/**
 * The DOM side: one element per item, measured in one batch (only labels
 * whose text, font or marker changed), written only when a value changes.
 */
export class LabelLayer {
  /**
   * @param {HTMLElement} host - positioned container over the canvas
   * @param {{ snap?: boolean }} [opts]
   */
  constructor(host, { snap = false } = {}) {
    this.root = document.createElement('div');
    this.root.className = 'astro-labels';
    /** The pointers' colour while their point is not selected (`labels.pointer.color`) @type {string | null} */
    this._pointerColor = null;
    const style = document.createElement('style');
    style.textContent = CSS;
    this.root.append(style);
    // the selected point's hairlines (setSelectedLook): one across and one down, through the point
    this._hairs = /** @type {const} */ (['h', 'v']).map((axis) => {
      const line = document.createElement('div');
      line.className = `astro-hair ${axis}`;
      this.root.append(line);
      return line;
    });
    this._hairlines = false;
    this._hairKey = '';
    /** @type {string | null} the point last tapped as selected */
    this._tapped = null;
    /** When each point last flashed for a tap (flash), ms @type {Map<string, number>} */
    this._flashed = new Map();
    host.append(this.root);
    this.snap = snap;
    /** @type {LabelItem[]} */
    this.items = [];
    /** Boxes of the frame a pointer stays clear of ([x0, y0, x1, y1], CSS px): the card says where its legend is @type {number[][]} */
    this.keepOut = [];
    /** The boxes of the points' cards that show (the scene says each frame): a pointer stays clear of them too @type {number[][]} */
    this.cardBoxes = [];
    /** @type {Map<string, LabelItem>} */
    this._byId = new Map();
    /** @type {Map<string, LabelEls>} */
    this._els = new Map();
    /** @type {Set<string>} */
    this._dirty = new Set();
    /** @private a selected point's mark is drawn larger than it is */
    this._selectedLarger = false;
    this._dirtyAll = true;
    this.stats = { visible: 0, culled: 0, occluded: 0, fading: 0, measured: 0 };
  }

  /**
   * Replace the labels.
   * @param {(LabelItem & { color?: string, selectedColor?: string })[]} items
   */
  setItems(items) {
    // (a label's leader and its pointer at the frame's edge go with it: a rebuild left the old pointers behind)
    for (const { el, ld, pt } of this._els.values()) { el.remove(); ld.remove(); pt?.el.remove(); }
    this._els.clear();
    this._byId.clear();
    this.items = items;
    for (const it of items) this._create(it);
    this._dirtyAll = true;
  }

  /**
   * Replace one label (a rule changed its fields or style).
   * @param {LabelItem & { color?: string, selectedColor?: string }} item
   */
  replaceItem(item) {
    const i = this.items.findIndex((x) => x.id === item.id);
    if (i < 0) return;
    const old = this.items[i];
    Object.assign(item, { world: old.world, selected: old.selected, alphaScale: old.alphaScale });
    const e = this._els.get(item.id);
    e?.el.remove();
    e?.ld.remove();
    e?.pt?.el.remove();
    this.items[i] = item;
    this._create(item);
    this._dirty.add(item.id);
  }

  /**
   * Add or replace one label.
   * @param {LabelItem & { color?: string, selectedColor?: string }} item
   */
  upsertItem(item) {
    if (this._byId.has(item.id)) this.replaceItem(item);
    else {
      this.items.push(item);
      this._create(item);
      this._dirty.add(item.id);
    }
  }

  /** @param {string} id */
  removeItem(id) {
    this._els.get(id)?.el.remove();
    this._els.get(id)?.ld.remove();
    this._els.get(id)?.pt?.el.remove();
    this._els.delete(id);
    this._byId.delete(id);
    this.items = this.items.filter((it) => it.id !== id);
  }

  /** @param {LabelItem & { color?: string, selectedColor?: string }} it */
  _create(it) {
    // (its own `selected` setting, else what was tapped)
    it.selected = it.picked ?? it.id === this._tapped;
    const el = document.createElement('div');
    el.className = it.textBorder ? 'astro-label edge' : 'astro-label';
    el.dataset.id = it.id;
    // (a label built again within its tap's flash: it flashes too)
    if (performance.now() - (this._flashed.get(it.id) ?? -Infinity) < FLASH_MS) el.classList.add('tapped');
    // the text stands off the marker, on a line from it (leadLine)
    if (Number(it.lead) > 0 && it.marker !== 'none') {
      el.classList.add('lead');
      el.style.setProperty('--astro-lead', `${it.lead}px`);
    }
    el.dataset.style = it.style;
    /** @type {Map<string, HTMLElement>} */
    const cells = new Map();
    const cell = (/** @type {string} */ pos) => {
      let c = cells.get(pos);
      if (c) return c;
      const [r, col] = LABEL_POSITIONS[pos] ?? LABEL_POSITIONS.center;
      c = document.createElement('div');
      c.className = `cell r${r} c${col}`;
      c.style.gridRow = String(r);
      c.style.gridColumn = String(col);
      el.append(c);
      cells.set(pos, c);
      return c;
    };
    const center = cell('center');
    const mk = it.marker !== 'none' ? document.createElement('span') : null;
    if (mk) {
      mk.className = it.markerBorder ? 'mk edge' : 'mk';
      center.append(mk);
    }
    /** @type {LabelEls['fields']} */
    const fields = new Map();
    for (const f of it.fields) {
      const span = document.createElement('span');
      span.className = 'f';
      span.dataset.field = f.name;
      span.style.cssText = f.css;
      // (what the text is written to: the field itself, or beside its icon a part of it)
      let text = span;
      if (f.icon) {
        const ic = document.createElement('span'), icon = document.createElement('ha-icon');
        ic.className = 'ic';
        icon.setAttribute('icon', f.icon);
        ic.append(icon);
        text = document.createElement('span');
        text.className = 'tx';
        span.classList.add('icon');
        span.append(ic, text);
      }
      text.textContent = f.text;
      const box = (it.selected && f.selectedBackground) || f.background || '';
      const fe = { el: span, tx: text, text: f.text, color: '', background: '' };
      writeBox(fe, box);
      cell(f.position).append(span);
      fields.set(f.name, fe);
    }
    const ld = document.createElement('div');
    ld.className = it.spread ? 'astro-leader spread' : 'astro-leader';
    ld.dataset.leader = it.id;
    this.root.append(ld, el);
    // its pointer, for when the point is outside the frame: an arrow on the side it lies, its name, how far, and "+n"
    /** @type {LabelEls['pt']} */
    let pt = null;
    if (it.pointer) {
      const box = document.createElement('div');
      box.className = 'astro-pointer';
      box.dataset.pointer = it.id;
      const part = (/** @type {string} */ name) => { const s = document.createElement('span'); s.className = name; box.append(s); return s; };
      pt = { el: box, arrow: part('arrow'), name: part('name'), away: part('away'), more: part('more'), text: '', key: '' };
      pt.arrow.append(document.createElement('span'));
      // (the name in the label's own type)
      const first = it.fields.find((f) => f.position !== 'center') ?? it.fields[0];
      if (first) pt.name.style.cssText = first.css;
      this.root.append(box);
    }
    this._byId.set(it.id, it);
    this._els.set(it.id, { el, mk, center, fields, x: NaN, y: NaN, op: -1, flip: 0, color: '', svg: '', ld, ldKey: '', pt });
    it.empty = !mk && it.fields.every((f) => !f.text);
    this._applyColors(it);
  }

  /**
   * Write the label's colours (selected or not) where they changed.
   * @param {LabelItem & { color?: string, selectedColor?: string }} it
   */
  _applyColors(it) {
    const e = this._els.get(it.id);
    if (!e) return;
    const sel = it.selected;
    // (a selected mark that is drawn larger takes more room: the label is measured again)
    if (this._selectedLarger && e.mk && e.el.classList.contains('sel') !== !!sel) this._dirty.add(it.id);
    e.el.classList.toggle('sel', sel);
    const main = (sel ? it.selectedColor : it.color) ?? '';
    if (main !== e.color) { e.el.style.color = main; e.ld.style.color = main; e.color = main; }
    for (const f of it.fields) {
      const fe = e.fields.get(f.name);
      if (!fe) continue;
      const c = sel ? f.selectedColor : f.color;
      if (c !== fe.color) { fe.el.style.color = c; fe.color = c; }
      // (its box: the selected one's own colour, when its background names one)
      const b = (sel && f.selectedBackground) || f.background || '';
      if (b !== fe.background) writeBox(fe, b);
    }
  }

  /**
   * Change a label at run time; each value is written only when it differs.
   * `color` is the point's colour (the marker), `fields` the text, colour and
   * background per field name, `svg` the marker markup.
   * @param {string} id
   * @param {{ color?: string, selectedColor?: string, svg?: string, image?: { url: string, size: number, tint: boolean }, fields?: Record<string, { text?: string, color?: string, selectedColor?: string, background?: string }> }} v
   *   `image`: a marker from a file, painted in the point's colour through the file's own shape (`tint`), or as it is
   */
  style(id, { color, selectedColor, svg, image, fields }) {
    const e = this._els.get(id);
    const it = /** @type {(LabelItem & { color?: string, selectedColor?: string }) | undefined} */ (this._byId.get(id));
    if (!e || !it) return;
    if (color !== undefined) it.color = color;
    if (selectedColor !== undefined) it.selectedColor = selectedColor;
    // trusted-markup: marker SVG generated by markerSvg()
    if (svg !== undefined && e.mk && svg !== e.svg) { e.mk.innerHTML = svg; e.svg = svg; this._dirty.add(id); }
    if (image !== undefined && e.mk) {
      const key = `image:${JSON.stringify(image)}`;
      if (key !== e.svg) {
        // built as an element, never as markup: the address is the user's (quotes and backslashes cannot end the url())
        const box = document.createElement('span');
        box.className = 'mk-img';
        box.style.width = box.style.height = `${image.size}px`;
        const picture = `url("${String(image.url).replace(/["\\\n\r]/g, (c) => encodeURIComponent(c))}") center / contain no-repeat`;
        if (image.tint) {
          box.style.background = 'currentColor';
          box.style.setProperty('-webkit-mask', picture);
          box.style.setProperty('mask', picture);
        } else box.style.background = picture;
        e.mk.replaceChildren(box);
        e.svg = key;
        this._dirty.add(id);
      }
    }
    if (fields) {
      for (const [name, v] of Object.entries(fields)) {
        // (the pointer's own words, when they are a template)
        if (name === POINTER_FIELD) {
          if (it.pointer && v.text !== undefined) it.pointer = { ...it.pointer, label: v.text };
          continue;
        }
        const f = it.fields.find((x) => x.name === name);
        const fe = e.fields.get(name);
        if (!f || !fe) continue;
        if (v.color !== undefined) f.color = v.color;
        if (v.selectedColor !== undefined) f.selectedColor = v.selectedColor;
        if (v.text !== undefined && v.text !== fe.text) {
          f.text = v.text;
          fe.text = v.text;
          fe.tx.textContent = v.text;
          this._dirty.add(id);
        }
        // (written by _applyColors below: a selected point's field has its selected background)
        if (v.background !== undefined) f.background = v.background;
      }
      it.empty = !e.mk && it.fields.every((f) => !f.text);
    }
    this._applyColors(it);
  }

  /** Measure the boxes (one forced layout for the batch): all after fonts load or a resize, else the changed ones */
  measure() {
    const all = this._dirtyAll;
    let n = 0;
    for (const it of this.items) {
      if (!all && !this._dirty.has(it.id)) continue;
      const e = this._els.get(it.id);
      if (!e) continue;
      // (a selected mark's margin is worked out from its own size)
      if (this._selectedLarger && e.mk) e.el.style.setProperty('--astro-mark', `${e.mk.offsetWidth}px`);
      it.w = e.el.offsetWidth;
      it.h = e.el.offsetHeight;
      const a = e.mk ?? e.center;
      // offsets are relative to the label (the absolutely positioned offsetParent)
      let x = a.offsetLeft;
      let y = a.offsetTop;
      if (a !== e.center && a.offsetParent !== e.el) { x += e.center.offsetLeft; y += e.center.offsetTop; }
      // Anchors are kept for the configured layout; a mirrored element measures mirrored
      const mx = x + a.offsetWidth / 2;
      const my = y + a.offsetHeight / 2;
      it.ax = e.flip & 1 ? it.w - mx : mx;
      it.ay = e.flip & 2 ? it.h - my : my;
      // text that stands off its marker: where the text is in the label, for the line between them
      if (Number(it.lead) > 0 && e.mk && !it.spread) {
        let tb = null;
        for (const { el: f } of e.fields.values()) {
          if (!f.offsetWidth || f.parentElement === e.center) continue;
          const fx = f.offsetLeft, fy = f.offsetTop;
          tb = tb ? [Math.min(tb[0], fx), Math.min(tb[1], fy), Math.max(tb[2], fx + f.offsetWidth), Math.max(tb[3], fy + f.offsetHeight)] : [fx, fy, fx + f.offsetWidth, fy + f.offsetHeight];
        }
        // kept for the configured layout, as the anchor is
        it.textBox = tb && (e.flip & 1 || e.flip & 2)
          ? [e.flip & 1 ? it.w - tb[2] : tb[0], e.flip & 2 ? it.h - tb[3] : tb[1], e.flip & 1 ? it.w - tb[0] : tb[2], e.flip & 2 ? it.h - tb[1] : tb[3]]
          : tb;
        it.markRadius = Math.max(e.mk.offsetWidth, e.mk.offsetHeight) / 2;
      } else if (it.spread) {
        // (its text moves on its own: the box of all of it, the marker apart)
        let tb = null;
        for (const { el: f } of e.fields.values()) {
          if (!f.offsetWidth) continue;
          const fx = f.offsetLeft, fy = f.offsetTop;
          tb = tb ? [Math.min(tb[0], fx), Math.min(tb[1], fy), Math.max(tb[2], fx + f.offsetWidth), Math.max(tb[3], fy + f.offsetHeight)] : [fx, fy, fx + f.offsetWidth, fy + f.offsetHeight];
        }
        it.textBox = tb;
        it.bare = !tb;
        it.markRadius = e.mk ? Math.max(e.mk.offsetWidth, e.mk.offsetHeight) / 2 : 0;
      } else it.textBox = null;
      n++;
    }
    this._dirty.clear();
    // New sizes for every label (fonts loaded, a resize): placements start
    // again as configured, not from mirrors chosen with the old sizes
    if (all) for (const it of this.items) it.flip = 0;
    this._dirtyAll = false;
    this.stats.measured = n;
  }

  /** A font or size change needs every box measured again */
  invalidateSizes() {
    this._dirtyAll = true;
  }

  /**
   * @param {import('three').Camera} camera
   * @param {number} width - CSS px
   * @param {number} height
   * @param {Occluder[]} occluders
   * @param {number} [dt] - ms since the last update (labels fade over time)
   */
  update(camera, width, height, occluders, dt = Infinity) {
    if (this._dirtyAll || this._dirty.size) this.measure();
    const measured = this.stats.measured;
    this.stats = { ...layoutLabels(this.items, camera, width, height, occluders, dt, this.cardBoxes.length ? [...this.keepOut, ...this.cardBoxes] : this.keepOut), measured };
    for (const it of this.items) {
      const e = this._els.get(it.id);
      if (!e) continue;
      const op = it.visible ? Math.round(it.alpha * 100) / 100 : 0;
      if (op !== e.op) { e.el.style.opacity = String(op); e.op = op; }
      if (e.pt) this._placePointer(it, e.pt, e, width, height);
      if (!it.visible) {
        it.moved = null;
        if (e.ldKey) { e.ld.style.opacity = '0'; e.ldKey = ''; }
        continue;
      }
      if (it.flip !== e.flip) {
        e.el.classList.toggle('fx', (it.flip & 1) !== 0);
        e.el.classList.toggle('fy', (it.flip & 2) !== 0);
        e.flip = it.flip;
      }
      const [rx, ry] = labelBox(it, it.flip);
      const x = this.snap ? Math.round(rx) : Math.round(rx * 100) / 100;
      const y = this.snap ? Math.round(ry) : Math.round(ry * 100) / 100;
      if (x !== e.x || y !== e.y) { e.el.style.transform = `translate3d(${x}px, ${y}px, 0)`; e.x = x; e.y = y; }
      if (it.spread) this._moveText(it, e, prefersReducedMotion() ? Infinity : dt);
      const box = it.spread ? spreadBox(it, it.moved ?? it.move) : labelBox(it, it.flip);
      const line = it.spread ? spreadLine(it, box) : Number(it.lead) > 0 ? leadLine(it, box, it.flip) : leaderLine(it, box);
      const key = line ? `${line[0].toFixed(1)} ${line[1].toFixed(1)} ${line[2].toFixed(1)} ${line[3].toFixed(3)} ${op}` : '';
      if (key !== e.ldKey) {
        if (line) {
          e.ld.style.width = `${line[2].toFixed(1)}px`;
          e.ld.style.transform = `translate3d(${line[0].toFixed(1)}px, ${line[1].toFixed(1)}px, 0) rotate(${line[3].toFixed(3)}rad)`;
        }
        // a little fainter than its label
        // (a spread label's is all that says which point it belongs to: as strong as the label)
        e.ld.style.opacity = line ? String(it.spread ? op : Math.round(op * 60) / 100) : '0';
        e.ldKey = key;
      }
    }
    this._placeHairs();
  }

  /**
   * A spread label's text eases to its new place (at once when the label has just appeared, or under reduced motion).
   * @param {LabelItem} it @param {LabelEls} e @param {number} dt - ms
   */
  _moveText(it, e, dt) {
    // (no text: the next one appears at its place)
    if (it.bare) { it.moved = null; return; }
    const [tx, ty] = it.move ?? [0, 0];
    const at = it.moved;
    if (at && Number.isFinite(dt) && Math.hypot(tx - at[0], ty - at[1]) > 0.5) {
      const k = 1 - Math.exp(-dt / SPREAD_EASE_MS);
      it.moved = [at[0] + (tx - at[0]) * k, at[1] + (ty - at[1]) * k];
      this.stats.fading++;
    } else it.moved = [tx, ty];
    const css = it.moved[0] || it.moved[1] ? `${it.moved[0].toFixed(1)}px ${it.moved[1].toFixed(1)}px` : 'none';
    if (css !== e.move) { e.el.style.setProperty('--astro-move', css); e.move = css; }
  }

  /**
   * A point's pointer this frame: where the layout put it (hidden when the point is in the frame), with
   * its name, what the scene says of how far it is, and how many more it stands for. Its size is
   * read when its words change, for the next layout.
   * @param {LabelItem & { color?: string, selectedColor?: string }} it @param {NonNullable<LabelEls['pt']>} pt @param {LabelEls} e
   * @param {number} width @param {number} height - the frame's, CSS px
   */
  _placePointer(it, pt, e, width, height) {
    const edge = it.edge;
    if (!edge) {
      if (pt.key) { pt.el.style.opacity = '0'; pt.key = ''; }
      return;
    }
    // its own words (`pointer.label`), else the label's first text
    let name = it.pointer?.label ?? '';
    if (!name) for (const f of e.fields.values()) if (f.text) { name = f.text; break; }
    const more = edge.more > 0 ? `+${edge.more}` : '';
    const text = `${name}|${it.away ?? ''}|${more}`;
    if (text !== pt.text) {
      pt.name.textContent = name;
      pt.away.textContent = it.away ?? '';
      pt.more.textContent = more;
      pt.text = text;
      it.pw = pt.el.offsetWidth;
      it.ph = pt.el.offsetHeight;
      // (laid out with the size it had before: put where its real size belongs now, not a frame later.
      // A scene that stands still draws no later frame)
      if (it.pw > 0 && it.ph > 0 && it.edgeDir && (it.pw !== edge.w || it.ph !== edge.h)) {
        const box = clearOf(pointerBox(it.edgeDir[0], it.edgeDir[1], it.pw, it.ph, width, height), this.cardBoxes.length ? [...this.keepOut, ...this.cardBoxes] : this.keepOut, width, height);
        Object.assign(edge, { x: box[0], y: box[1], w: it.pw, h: it.ph });
      }
    }
    // (a pointer is a control: it is not dimmed with a point that is drawn fainter, an unselected place)
    const op = it.alphaScale > 0 ? Math.round(Math.min(1, it.alpha / it.alphaScale) * 100) / 100 : 0;
    const color = (it.selected ? it.selectedColor : this._pointerColor ?? it.color) ?? '';
    // the arrow on the side the point lies: before the name toward the left, after it toward the right (a block's stays at the left)
    const right = Math.cos(edge.angle) >= 0;
    const key = `${edge.x.toFixed(1)} ${edge.y.toFixed(1)} ${edge.angle.toFixed(2)} ${op} ${color}`;
    if (key === pt.key) return;
    pt.el.style.transform = `translate3d(${edge.x.toFixed(1)}px, ${edge.y.toFixed(1)}px, 0)`;
    pt.el.style.opacity = String(op);
    pt.el.style.color = color;
    pt.arrow.style.order = right ? '3' : '0';
    /** @type {HTMLElement} */ (pt.arrow.firstElementChild).style.transform = `rotate(${edge.angle.toFixed(3)}rad)`;
    pt.key = key;
  }

  /** @param {string} id */
  item(id) {
    return this._byId.get(id);
  }

  /** @param {number} x @param {number} y */
  pick(x, y) {
    return pickLabel(this.items, x, y);
  }

  /**
   * The point a tap selected (null: none). A point with a `selected` setting of its own
   * (`picked`) is selected or not by that, whatever was tapped.
   * @param {string | null} id
   */
  /**
   * A tap on a point was taken: its mark and its text (and its pointer at the frame's edge) flash once.
   * Nothing under reduced motion.
   * @param {string} id
   */
  flash(id) {
    if (prefersReducedMotion()) return;
    // (kept for a moment: a tap that selects the point builds its label again, and the new one flashes too)
    this._flashed.set(id, performance.now());
    const e = this._els.get(id);
    for (const el of [e?.el, /** @type {any} */ (e)?.pt?.el]) {
      if (!el) continue;
      el.classList.remove('tapped');
      // (read a size so the class's removal is applied: a second tap starts the flash again)
      void el.offsetWidth;
      el.classList.add('tapped');
    }
  }

  select(id) {
    this._tapped = id;
    for (const it of this.items) {
      const was = it.selected;
      it.selected = it.picked ?? it.id === id;
      if (was !== it.selected) this._applyColors(it);
    }
  }

  /**
   * How a selected point is drawn, beyond its selected colour (`labels.selected`).
   * @param {{ scale?: number, hairlines?: boolean }} [look] - scale: its marker's size, times this (1: as it is);
   *   hairlines: a thin line across and one down the card through the point
   */
  /**
   * How a pointer at the frame's edge is drawn (`labels.pointer.shape`): `plate`, an outlined plate with
   * the arrow, the name and the distance in it; or `block`, the arrow in a cell of its own beside a block.
   * `color`: their colour while the point is not selected (a CSS value; none: the point's own).
   * `font_size`: the name, the distance and "+n" in this size, px (none: the name in its label's type, the rest a step smaller).
   * @param {{ shape?: string, color?: string | null, font_size?: number }} [pointer]
   */
  setPointerLook({ shape = 'plate', color = null, font_size } = {}) {
    this._pointerColor = color;
    const size = Number(font_size) > 0 ? Number(font_size) : 0;
    this.root.classList.toggle('pointer-size', size > 0);
    if (size) this.root.style.setProperty('--astro-pointer-size', `${size}px`);
    this.root.classList.toggle('pointer-block', shape === 'block');
  }

  setSelectedLook({ scale = 1, hairlines = false } = {}) {
    const s = Number.isFinite(Number(scale)) ? Math.min(4, Math.max(0.25, Number(scale))) : 1;
    this.root.style.setProperty('--astro-selected-scale', String(s));
    this._selectedLarger = s > 1;
    this.root.classList.toggle('sel-larger', s > 1);
    this._hairlines = hairlines === true;
  }

  /** Put the hairlines on the selected point that shows (the first), or take them away. @private */
  _placeHairs() {
    const it = this._hairlines ? this.items.find((l) => l.selected && l.visible && l.alpha > 0.02 && Number.isFinite(l.sx)) : undefined;
    const key = it ? `${Math.round(it.sx)} ${Math.round(it.sy)} ${Math.round(it.alpha * 100)} ${(/** @type {any} */ (it)).selectedColor ?? ''}` : '';
    if (key === this._hairKey) return;
    this._hairKey = key;
    const [across, down] = this._hairs;
    if (!it) { across.style.opacity = down.style.opacity = '0'; return; }
    across.style.color = down.style.color = (/** @type {any} */ (it)).selectedColor ?? '';
    across.style.transform = `translate3d(0, ${Math.round(it.sy)}px, 0)`;
    down.style.transform = `translate3d(${Math.round(it.sx)}px, 0, 0)`;
    // fainter than the mark they run through
    across.style.opacity = down.style.opacity = String(Math.round(it.alpha * 45) / 100);
  }

  dispose() {
    this.root.remove();
    this._els.clear();
    this._byId.clear();
    this.items = [];
  }
}

export { markerSvg };
