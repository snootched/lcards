/**
 * Astrometrics label layout (layoutLabels in src/core/astrometrics/label-layer.js):
 * collision by priority then distance, the selected label first, level of
 * detail by min/max distance, distance fade, occlusion by spheres (and a
 * point never hidden by its own sphere), orthographic occlusion, oriented
 * boxes, the depth image of meshes (models), picking, labels standing off
 * the object at their point (with a leader line).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, OrthographicCamera, Vector3, Matrix4, Euler } from 'three';
import { layoutLabels, labelItem, pickLabel, labelBox, rayHitsBox, leaderLine, pointerBox, clearOf, LEADER_PX, spreadBox, spreadLine } from '../../src/core/astrometrics/label-layer.js';
import { decodeViewDepth, depthNear } from '../../src/core/astrometrics/depth-occlusion.js';

/** Camera at (0, 0, 100) looking at the origin, 800 x 600 */
function camera() {
  const c = new PerspectiveCamera(40, 800 / 600, 0.1, 5000);
  c.position.set(0, 0, 100);
  c.lookAt(0, 0, 0);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
}

const item = (id, world, extra = {}) => Object.assign(labelItem({ id, text: id, ...extra }), { world: new Vector3(...world), w: 60, h: 14 });

test('projects to CSS px: the target lands in the middle', () => {
  const a = item('a', [0, 0, 0]);
  layoutLabels([a], camera(), 800, 600);
  assert.ok(a.visible);
  assert.ok(Math.abs(a.sx - 400) < 1e-6 && Math.abs(a.sy - 300) < 1e-6);
});

test('collision: higher priority wins; equal priority, the nearer wins; the selected one beats both', () => {
  const lo = item('lo', [0, 0, 0], { priority: 1 });
  const hi = item('hi', [0.5, 0, 0], { priority: 9 });
  layoutLabels([lo, hi], camera(), 800, 600);
  assert.equal(hi.visible, true);
  assert.equal(lo.visible, false);
  assert.equal(lo.reason, 'culled');

  const far = item('far', [0, 0, -20], { priority: 5 });
  const nearer = item('near', [0.4, 0, 10], { priority: 5 });
  layoutLabels([far, nearer], camera(), 800, 600);
  assert.equal(nearer.visible, true);
  assert.equal(far.visible, false);

  lo.selected = true;
  layoutLabels([lo, hi], camera(), 800, 600);
  assert.equal(lo.visible, true);
  assert.equal(hi.visible, false);
});

test('apart, both show', () => {
  const a = item('a', [-20, 0, 0]);
  const b = item('b', [20, 0, 0]);
  const r = layoutLabels([a, b], camera(), 800, 600);
  assert.deepEqual([a.visible, b.visible, r.visible], [true, true, 2]);
});

test('level of detail: max_distance hides far labels, min_distance hides near ones (10 % soft edge)', () => {
  const zoomedOut = item('a', [0, 0, 0], { maxDistance: 50 });
  layoutLabels([zoomedOut], camera(), 800, 600);
  assert.equal(zoomedOut.visible, false);
  assert.equal(zoomedOut.reason, 'range');
  const inside = item('b', [0, 0, 0], { maxDistance: 200 });
  layoutLabels([inside], camera(), 800, 600);
  assert.equal(inside.visible, true);
  assert.equal(inside.alpha, 1);
  const edge = item('c', [0, 0, 0], { maxDistance: 95 });
  layoutLabels([edge], camera(), 800, 600);
  assert.ok(edge.visible && edge.alpha > 0.4 && edge.alpha < 0.6, `alpha ${edge.alpha}`);
  const tooClose = item('d', [0, 0, 0], { minDistance: 150 });
  layoutLabels([tooClose], camera(), 800, 600);
  assert.equal(tooClose.visible, false);
});

test('fade: [near, far] distances', () => {
  const a = item('a', [0, 0, 0], { fade: [50, 150] });
  layoutLabels([a], camera(), 800, 600);
  assert.ok(Math.abs(a.alpha - 0.5) < 1e-9);
  const gone = item('b', [0, 0, 0], { fade: [10, 60] });
  layoutLabels([gone], camera(), 800, 600);
  assert.equal(gone.visible, false);
});

test('occlusion: a point behind a sphere hides, in front shows, its own sphere never hides it', () => {
  const planet = { center: new Vector3(0, 0, 0), radius: 10, id: 'planet' };
  const behind = item('behind', [0, 0, -10.5]);
  const front = item('front', [0, 0, 10.5]);
  const own = item('own', [0, 0, -10.5], { occluderSkip: 'planet' });
  const r = layoutLabels([behind, front, own], camera(), 800, 600, [planet]);
  assert.equal(behind.reason, 'occluded');
  assert.equal(front.visible, true);
  assert.notEqual(own.reason, 'occluded');
  assert.equal(r.occluded, 1);
  // Beside the sphere's limb, still visible
  const beside = item('beside', [11, 0, -5]);
  layoutLabels([beside], camera(), 800, 600, [planet]);
  assert.equal(beside.visible, true);
});

test('occlusion with an orthographic camera (parallel rays)', () => {
  const c = new OrthographicCamera(-80, 80, 60, -60, 0.1, 1000);
  c.position.set(0, 0, 500);
  c.lookAt(0, 0, 0);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const behind = item('behind', [0, 0, -10.5]);
  layoutLabels([behind], c, 800, 600, [{ center: new Vector3(), radius: 10, id: 'p' }]);
  assert.equal(behind.reason, 'occluded');
});

test('off screen and behind the camera: not shown; alphaScale 0 hides', () => {
  const back = item('back', [0, 0, 200]);
  const side = item('side', [500, 0, 0]);
  const dim = item('dim', [0, 0, 0]);
  dim.alphaScale = 0;
  layoutLabels([back, side, dim], camera(), 800, 600);
  assert.deepEqual([back.visible, side.visible, dim.visible], [false, false, false]);
});

test('pickLabel: nearest visible pickable within 18 px', () => {
  const a = item('a', [0, 0, 0], { pickable: true });
  const b = item('b', [20, 0, 0], { pickable: true });
  const c = item('c', [-20, 0, 0]);
  layoutLabels([a, b, c], camera(), 800, 600);
  assert.equal(pickLabel([a, b, c], 405, 302)?.id, 'a');
  assert.equal(pickLabel([a, b, c], c.sx, c.sy), null, 'not pickable');
  assert.equal(pickLabel([a, b, c], 10, 10), null);
});

test('pickLabel: a tap anywhere on the label\'s box (text and marker) picks it; nearest point wins', () => {
  const a = item('a', [0, 0, 0], { pickable: true });
  const b = item('b', [60, 0, 0], { pickable: true });
  layoutLabels([a, b], camera(), 800, 600);
  // a measured box: 100 x 20 with the point at its left middle (a label to the right of its marker)
  for (const it of [a, b]) Object.assign(it, { w: 100, h: 20, ax: 0, ay: 10, flip: 0 });
  assert.equal(pickLabel([a, b], a.sx + 80, a.sy + 5)?.id, 'a', 'on the text, far from the point');
  assert.equal(pickLabel([a], a.sx + 103, a.sy)?.id, 'a', 'a few px past the box still counts');
  assert.equal(pickLabel([a], a.sx + 110, a.sy), null, 'further is not');
  assert.equal(pickLabel([a, b], a.sx + 80, a.sy + 40), null, 'below the box');
  // mirrored: the box is on the other side of the point
  a.flip = 1;
  assert.equal(pickLabel([a], a.sx - 80, a.sy)?.id, 'a');
  assert.equal(pickLabel([a], a.sx + 80, a.sy), null);
});

test('labelItem defaults: style priority, unknown style falls back to minor priority', () => {
  assert.equal(labelItem({ id: 't', style: 'title' }).priority, 100);
  assert.equal(labelItem({ id: 'm', marker: 'dot' }).style, 'minor');
  assert.equal(labelItem({ id: 'x', style: 'mine' }).priority, 40);
});

test('layoutLabels: the measured anchor (ax, ay) is the point inside the box', () => {
  const a = item('a', [0, 0, 0]);
  Object.assign(a, { w: 100, h: 20, ax: 10, ay: 10 });
  const b = item('b', [0, 0, 0]);
  Object.assign(b, { w: 100, h: 20, ax: 10, ay: 10, priority: 1 });
  layoutLabels([a, b], camera(), 800, 600);
  // both boxes start 10 px left of the point: they overlap, the lower priority is culled
  assert.equal(a.visible, true);
  assert.equal(b.reason, 'culled');
});

test('layoutLabels: an empty label (no marker, no text yet) is not laid out', () => {
  const a = item('a', [0, 0, 0], { empty: true });
  layoutLabels([a], camera(), 800, 600);
  assert.equal(a.visible, false);
  assert.equal(a.reason, 'off');
});

test('a label that would be culled is mirrored first: to the left of its point', () => {
  const right = (id, world, extra = {}) => Object.assign(item(id, world, extra), { w: 100, h: 20, ax: 5, ay: 10, fields: [{ name: 'label', position: 'center-right' }] });
  // px per scene unit along x for this camera
  const probe = right('p', [1, 0, 0]);
  const origin = right('o', [0, 0, 0]);
  layoutLabels([probe, origin], camera(), 800, 600);
  const pxPerUnit = probe.sx - origin.sx;
  const a = right('a', [0, 0, 0], { priority: 50 });
  // b's point 50 px left of a's: its text to the right runs into a, to the left it is free
  const b = right('b', [-50 / pxPerUnit, 0, 0], { priority: 10 });
  layoutLabels([a, b], camera(), 800, 600);
  assert.equal(a.flip, 0);
  assert.equal(b.visible, true, 'not culled');
  assert.equal(b.flip, 1, 'mirrored to the left of the point');
  assert.deepEqual(labelBox(b, 1).map(Math.round), [Math.round(b.sx - 95), Math.round(b.sy - 10), Math.round(b.sx + 5), Math.round(b.sy + 10)]);
  // a centred label cannot mirror: at a's point it is culled
  const c = Object.assign(item('c', [0, 0, 0], { priority: 1 }), { w: 40, h: 20, fields: [{ name: 'label', position: 'center' }] });
  layoutLabels([a, b, c], camera(), 800, 600);
  assert.equal(c.reason, 'culled');
});

test('a mirrored label goes back as configured once there is room to spare', () => {
  const lone = Object.assign(item('x', [0, 0, 0]), { w: 100, h: 20, ax: 5, ay: 10, flip: 1, fields: [{ name: 'label', position: 'center-right' }] });
  layoutLabels([lone], camera(), 800, 600);
  assert.equal(lone.flip, 0);
});

test('a label cut off by the card edge mirrors to stay on the card', () => {
  const at = (id, world) => Object.assign(item(id, world), { w: 100, h: 20, ax: 5, ay: 10, fields: [{ name: 'label', position: 'center-right' }] });
  const probe = at('p', [1, 0, 0]);
  const origin = at('o', [0, 0, 0]);
  layoutLabels([probe, origin], camera(), 800, 600);
  // the point 60 px from the right edge: its label (95 px right of it) would be cut off
  const near = at('n', [(800 - 60 - origin.sx) / (probe.sx - origin.sx), 0, 0]);
  layoutLabels([near], camera(), 800, 600);
  assert.equal(near.visible, true);
  assert.equal(near.flip, 1);
  assert.ok(labelBox(near, 1)[2] <= 800);
});

test('group: labels that say the same stand for each other where they touch; one that says something else always shows', () => {
  const near = (id, group, x) => Object.assign(item(id, [x, 0, 0], { group }), { w: 40, h: 20, fields: [{ name: 'label', position: 'center' }] });
  const a = near('a', 'SNOW SQUALL WATCH', 0), b = near('b', 'SNOW SQUALL WATCH', 0.01), c = near('c', 'WIND WARNING', 0.02), far = near('far', 'SNOW SQUALL WATCH', 20);
  layoutLabels([a, b, c, far], camera(), 800, 600);
  assert.equal([a, b].filter((it) => it.visible).length, 1, 'one name for the two');
  assert.equal(c.visible, true, 'another alert is not hidden by it');
  assert.equal(far.visible, true, 'the same alert further off has its own name');
});

test('overlap: a label with nowhere to go is shown anyway instead of hidden', () => {
  const at = (id, extra) => Object.assign(item(id, [0, 0, 0], extra), { w: 40, h: 20, fields: [{ name: 'label', position: 'center' }] });
  const a = at('a', { priority: 50 });
  const b = at('b', { priority: 10, overlap: true });
  const c = at('c', { priority: 5 });
  layoutLabels([a, b, c], camera(), 800, 600);
  assert.equal(b.visible, true);
  assert.equal(b.reason, 'ok');
  assert.equal(c.reason, 'culled', 'labels without overlap still hide');
});

test('box occluder: a point behind a turned box hides, beside it shows; a point on the box is never hidden by it', () => {
  // a 20 x 20 x 20 box at the origin, turned 45 degrees round y
  const world = new Matrix4().makeRotationFromEuler(new Euler(0, Math.PI / 4, 0));
  const box = { kind: /** @type {const} */ ('box'), inverse: world.clone().invert(), half: [10, 10, 10], id: 'cube' };
  const behind = item('behind', [0, 0, -30]);
  const beside = item('beside', [40, 0, -30]);
  const on = item('on', [0, 0, -9], { host: 'cube' });
  const r = layoutLabels([behind, beside, on], camera(), 800, 600, [box]);
  assert.equal(behind.reason, 'occluded');
  assert.notEqual(beside.reason, 'occluded');
  assert.notEqual(on.reason, 'occluded');
  assert.equal(r.occluded, 1);
  // the slab test itself: a turned box's corner sticks out past its half size
  assert.equal(rayHitsBox(new Vector3(13, 0, -30), new Vector3(0, 0, 1), 100, box.inverse, box.half), true);
  assert.equal(rayHitsBox(new Vector3(15, 0, -30), new Vector3(0, 0, 1), 100, box.inverse, box.half), false);
  // the segment stops at the camera: a box past it hides nothing
  assert.equal(rayHitsBox(new Vector3(0, 0, -30), new Vector3(0, 0, 1), 10, box.inverse, box.half), false);
});

/**
 * A fake depth image: 80 x 60 texels, a mesh covering the left half at view
 * depth `d` (nothing on the right).
 * @param {number} d
 * @param {number} far
 */
function depthImage(d, far) {
  const w = 80, h = 60;
  const data = new Uint8Array(w * h * 4);
  const x = Math.min(1 - 1 / 16777216, d / far);
  // the shader's packing, in JS
  let r = x, g = (x * 255) % 1, b = (x * 65025) % 1;
  r -= g / 255;
  g -= b / 255;
  for (let y = 0; y < h; y++) for (let i = 0; i < w / 2; i++) {
    const k = (y * w + i) * 4;
    data[k] = Math.round(r * 255);
    data[k + 1] = Math.round(g * 255);
    data[k + 2] = Math.round(b * 255);
    data[k + 3] = 255;
  }
  return { w, h, data, far };
}

test('depth occluder: decode round trip; behind the mesh hides, in front or where there is none shows; points on the model get its bias', () => {
  const snap = depthImage(90, 5000);
  assert.ok(Math.abs(decodeViewDepth(snap.data, 0, snap.far) - 90) < 0.01);
  assert.equal(decodeViewDepth(snap.data, (snap.w - 1) * 4, snap.far), Infinity);
  // the 3x3 window reaches over the edge; the texel alone does not
  assert.ok(Math.abs(depthNear(snap, 40.5 / 80, 0.5) - 90) < 0.01);
  assert.equal(depthNear(snap, 40.5 / 80, 0.5, 0), Infinity);

  const occ = { kind: /** @type {const} */ ('depth'), snapshot: snap, id: '', bias: (/** @type {string | null} */ host) => (host === 'ship' ? 4 : 0.1) };
  // the camera is at z = 100: view depth 90 is z = 10
  const behind = item('behind', [-10, 0, 0]);
  const front = item('front', [-10, 0, 20]);
  const right = item('right', [10, 0, 0]);
  const onShip = item('onShip', [-10, 0, 7], { host: 'ship' });
  const farSide = item('farSide', [-10, 0, 0], { host: 'ship' });
  layoutLabels([behind, front, right, onShip, farSide], camera(), 800, 600, [occ]);
  assert.equal(behind.reason, 'occluded');
  assert.notEqual(front.reason, 'occluded');
  assert.notEqual(right.reason, 'occluded');
  assert.notEqual(onShip.reason, 'occluded', '3 behind the surface, within its bias of 4');
  assert.equal(farSide.reason, 'occluded', '10 behind the surface');
});

test('an object at the point: the label stands off its edge on screen, with a leader from the edge; mirrored to the other side', () => {
  const cam = camera();
  // CSS px per world unit at distance 100 (fov 40, 600 px high)
  const ppu = 300 / (100 * Math.tan((20 * Math.PI) / 180));
  const ship = Object.assign(item('ship', [0, 0, 0], { clear: 5 }), { w: 80, h: 14, fields: [{ name: 'label', position: 'center' }] });
  layoutLabels([ship], cam, 800, 600);
  assert.ok(Math.abs(ship.reach - 5 * ppu) < 1e-6, `${ship.reach}`);
  assert.equal(ship.gap, ship.reach + LEADER_PX);
  // a centred label goes to the right of the object
  const [x0, y0, x1] = labelBox(ship, ship.flip);
  assert.ok(Math.abs(x0 - (400 + ship.gap)) < 1e-6);
  assert.ok(Math.abs(y0 - 293) < 1e-6, 'still centred on the point vertically');
  const line = leaderLine(ship, [x0, y0, x1, y0 + 14]);
  assert.ok(line);
  assert.ok(Math.abs(line[0] - (400 + ship.reach)) < 1e-6, 'starts at the edge');
  assert.ok(Math.abs(line[2] - LEADER_PX) < 1e-6);
  assert.ok(Math.abs(line[3]) < 1e-9, 'horizontal');
  // mirrored: the box to the left
  const [m0, , m1] = labelBox(ship, 1);
  assert.ok(Math.abs(m1 - (400 - ship.gap)) < 1e-6 && m0 < m1);
  // leader: false, or no object: no line, and no gap
  assert.equal(leaderLine({ ...ship, leader: false }, [x0, y0, x1, y0 + 14]), null);
  const bare = Object.assign(item('bare', [0, 0, 0]), { w: 80, h: 14 });
  layoutLabels([bare], cam, 800, 600);
  assert.equal(bare.gap, 0);
  assert.equal(labelBox(bare)[0], 360);
});

test('an object at the point: closer means a bigger gap, capped; a label beside the card edge mirrors to the other side of the object', () => {
  const near = Object.assign(item('near', [0, 0, 60], { clear: 5 }), { w: 80, h: 14, fields: [{ name: 'label', position: 'center' }] });
  const far = Object.assign(item('far', [0, 0, -100], { clear: 5 }), { w: 80, h: 14, fields: [{ name: 'label', position: 'center' }] });
  layoutLabels([near, far], camera(), 800, 600);
  assert.ok(near.reach > far.reach * 4);
  const huge = Object.assign(item('huge', [0, 0, 0], { clear: 500 }), { w: 80, h: 14, fields: [{ name: 'label', position: 'center' }] });
  layoutLabels([huge], camera(), 800, 600);
  assert.equal(huge.reach, 160);
  // near the right edge, a label to the right runs off: it goes left of the object
  const edge = Object.assign(item('edge', [40, 0, 0], { clear: 2 }), { w: 80, h: 14, fields: [{ name: 'label', position: 'center' }] });
  layoutLabels([edge], camera(), 800, 600);
  assert.equal(edge.flip, 1);
  assert.ok(labelBox(edge, edge.flip)[2] < edge.sx);
});

test('picking an object at the point: on the object or the label, pickable without a marker unless it has a tap_action of its own', () => {
  const ship = Object.assign(item('ship', [0, 0, 0], { clear: 5, pickableWithObject: true }), { w: 80, h: 14, fields: [{ name: 'label', position: 'center' }] });
  layoutLabels([ship], camera(), 800, 600);
  assert.ok(ship.reach > 30);
  assert.equal(pickLabel([ship], 400 + ship.reach - 2, 300)?.id, 'ship', 'on the hull, past the 18 px circle');
  assert.equal(pickLabel([ship], 400 + ship.gap + 40, 300)?.id, 'ship', 'on the label');
  assert.equal(pickLabel([ship], 400, 300 + ship.reach + 10), null);
  const own = { ...ship, pickableWithObject: false };
  assert.equal(pickLabel([own], 400, 300), null);
  const gone = { ...ship, clear: 0 };
  assert.equal(pickLabel([gone], 400, 300), null, 'no object at it: as before (no marker, not pickable)');
});

test('depth occluder: a point a model sits at is never hidden by that model (the bias by id)', () => {
  const snap = depthImage(90, 5000);
  const occ = { kind: /** @type {const} */ ('depth'), snapshot: snap, id: '', bias: (/** @type {string | null} */ host, /** @type {number} */ d, /** @type {string} */ id) => (id === 'seat' ? 12 : 0.1) };
  const seat = item('seat', [-10, 0, 0]);
  const other = item('other', [-10, 0, 0]);
  layoutLabels([seat, other], camera(), 800, 600, [occ]);
  assert.notEqual(seat.reason, 'occluded');
  assert.equal(other.reason, 'occluded');
});

test('a label crossing its range in one frame fades over time, and reports itself fading', () => {
  // (the scene builder turns a point's max_distance into the item's maxDistance)
  const it = Object.assign(item('far', [0, 0, 0]), { maxDistance: 50 });
  const cam = (/** @type {number} */ z) => { const c = new PerspectiveCamera(50, 800 / 600, 0.1, 1e6); c.position.set(0, 0, z); c.lookAt(0, 0, 0); c.updateMatrixWorld(); return c; };
  layoutLabels([it], cam(20), 800, 600, [], 16);
  assert.equal(it.visible, true);
  const s = layoutLabels([it], cam(5000), 800, 600, [], 100);
  assert.equal(it.visible, true);
  assert.ok(it.alpha < 1 && it.alpha > 0.5, `${it.alpha}`);
  assert.equal(s.fading, 1);
  for (let i = 0; i < 5; i++) layoutLabels([it], cam(5000), 800, 600, [], 100);
  assert.equal(it.visible, false);
  assert.equal(it.reason, 'range');
});

test('a pointer: a point outside the frame stands at the frame\'s edge on the side it lies, whole inside the frame', () => {
  const size = { pw: 100, ph: 20 };
  const left = item('left', [-400, 0, 0], { pointer: { distance: true }, pickable: true, ...size });
  const up = item('up', [0, 300, 0], { pointer: { distance: true }, ...size });
  const corner = item('corner', [500, -375, 0], { pointer: { distance: true }, ...size });
  const inside = item('inside', [5, 0, 0], { pointer: { distance: true }, ...size });
  const plain = item('plain', [-400, 50, 0]);
  layoutLabels([left, up, corner, inside, plain], camera(), 800, 600);
  // on the left edge, at the frame's middle height, pointing left; its label does not show
  assert.equal(left.visible, false);
  assert.equal(left.reason, 'away');
  assert.ok(Math.abs(left.edge.x - 6) < 1e-6, `x: ${left.edge.x}`);
  assert.ok(Math.abs(left.edge.y + left.edge.h / 2 - 300) < 1e-6);
  assert.ok(Math.abs(Math.abs(left.edge.angle) - Math.PI) < 1e-6);
  // on the top edge, pointing up (screen y runs down)
  assert.ok(Math.abs(up.edge.y - 6) < 1e-6 && Math.abs(up.edge.x + up.edge.w / 2 - 400) < 1e-6);
  assert.ok(Math.abs(up.edge.angle + Math.PI / 2) < 1e-6);
  // toward the bottom right, near that corner and whole inside the frame
  assert.ok(corner.edge.x + corner.edge.w <= 800 - 6 + 1e-6 && corner.edge.y + corner.edge.h <= 600 - 6 + 1e-6);
  assert.ok(corner.edge.x > 500 && corner.edge.y > 400 && corner.edge.angle > 0 && corner.edge.angle < Math.PI / 2);
  // a point in the frame has its label and no pointer; a point without the option has neither
  assert.equal(inside.visible, true);
  assert.equal(inside.edge, null);
  assert.equal(plain.edge, null);
  assert.equal(plain.visible, false);
  // a tap on the pointer is a tap on the point
  assert.equal(pickLabel([left, up, corner, inside], 50, 300), left);
  assert.equal(pickLabel([left, up, corner, inside], 400, 12), null, 'a pointer of a point with nothing to tap takes no tap');
});

test('a pointer: behind the camera has a side too, the nearer keeps a shared spot and counts the other, hidden points have none', () => {
  const size = { pw: 100, ph: 20 };
  // behind the camera (z beyond 100) and to the right: still the right edge
  const behind = item('behind', [300, 0, 400], { pointer: { distance: true }, ...size });
  layoutLabels([behind], camera(), 800, 600);
  assert.ok(behind.edge && Math.abs(behind.edge.angle) < 1e-6 && behind.edge.x + behind.edge.w > 700);
  // two the same way: the nearer one stands there and says how many more; the other is not drawn
  const near = item('near', [-400, 0, 0], { pointer: { distance: true }, ...size });
  const far = item('far', [-900, 10, -200], { pointer: { distance: true }, ...size });
  layoutLabels([far, near], camera(), 800, 600);
  assert.equal(near.edge.more, 1);
  assert.equal(far.edge, null);
  assert.equal(far.reason, 'culled');
  // the same way without touching (a few degrees apart on a wide frame): still one pointer, the nearer
  const beside = item('beside', [-900, -150, -100], { pointer: { distance: true }, ...size });
  layoutLabels([beside, near], camera(), 800, 600);
  assert.equal(near.edge.more, 1);
  assert.equal(beside.edge, null);
  // apart on the edge, both stand
  const lower = item('lower', [-400, -300, 0], { pointer: { distance: true }, ...size });
  layoutLabels([near, lower], camera(), 800, 600);
  assert.ok(near.edge && lower.edge && near.edge.more === 0);
  // a point that is hidden (its level does not show) has no pointer
  const hidden = item('hidden', [-400, 0, 0], { pointer: { distance: true }, alphaScale: 0, ...size });
  layoutLabels([hidden], camera(), 800, 600);
  assert.equal(hidden.edge, null);
});

test('a pointer\'s box: as far out as it goes whole inside the frame, for any size', () => {
  assert.deepEqual(pointerBox(1, 0, 100, 20, 800, 600), [694, 290, 794, 310]);
  assert.deepEqual(pointerBox(1, 0, 40, 20, 800, 600), [754, 290, 794, 310], 'a narrower box stands nearer the edge');
  assert.deepEqual(pointerBox(0, -1, 100, 20, 800, 600), [350, 6, 450, 26]);
  const [x0, y0, x1, y1] = pointerBox(Math.SQRT1_2, Math.SQRT1_2, 100, 20, 800, 600);
  assert.ok(x1 <= 794 + 1e-9 && y1 <= 594 + 1e-9 && x0 > 400 && y0 > 300);
});

test('a pointer stays clear of a box of the frame (the legend): it slides along its edge, the shorter way that fits', () => {
  // on the right edge, over a legend in the bottom right corner: up, clear of it
  const legend = [700, 380, 800, 600];
  const moved = clearOf([694, 420, 794, 440], [legend], 800, 600);
  assert.deepEqual(moved, [694, 356, 794, 376]);
  // not over it: as it was
  assert.deepEqual(clearOf([694, 100, 794, 120], [legend], 800, 600), [694, 100, 794, 120]);
  // on the bottom edge: sideways
  assert.deepEqual(clearOf([650, 574, 750, 594], [legend], 800, 600), [596, 574, 696, 594]);
  // through layoutLabels: a point to the right, a legend over the middle of the right edge
  const right = item('right', [400, 0, 0], { pointer: { distance: true }, pw: 100, ph: 20 });
  layoutLabels([right], camera(), 800, 600, [], Infinity, [[680, 250, 800, 350]]);
  assert.ok(right.edge.y + right.edge.h <= 250 - 4 + 1e-6 || right.edge.y >= 350 + 4 - 1e-6, JSON.stringify(right.edge));
  assert.ok(right.edge.x + right.edge.w > 700);
});


test('overlap: spread: names at one spot each find a free place on a line, the marks stay, and a tap is on its own name', () => {
  // six marks of 40 px within a few px of each other, the text above right of each
  const at = (id, x, y, extra = {}) => Object.assign(item(id, [x, y, 0], { overlap: true, spread: true, pickable: true, ...extra }), { w: 160, h: 90, ax: 45, ay: 45, textBox: [66, 0, 160, 26], markRadius: 20 });
  const items = [at('a', 0, 0), at('b', 0.3, 0.2), at('c', 0.1, -0.4), at('d', 0, 0), at('e', 0.2, 0), at('f', -0.2, 0.1)];
  const cam = camera();
  layoutLabels(items, cam, 800, 600);
  const boxes = items.map((it) => spreadBox(it, it.move));
  assert.ok(items.every((it) => it.visible && it.reason === 'ok'));
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
    const [p, q] = [boxes[i], boxes[j]];
    assert.ok(p[0] >= q[2] || p[2] <= q[0] || p[1] >= q[3] || p[3] <= q[1], `${items[i].id} stands clear of ${items[j].id}`);
  }
  for (const it of items) for (const o of items) {
    const [p, m] = [spreadBox(it, it.move), [o.sx - 20, o.sy - 20, o.sx + 20, o.sy + 20]];
    if (it !== o) assert.ok(p[0] >= m[2] || p[2] <= m[0] || p[1] >= m[3] || p[3] <= m[1], `${it.id} covers no mark`);
  }
  // a line for each that has left its point's sides, which ends at its text
  const apart = items.filter((it) => it.apart);
  assert.ok(apart.length >= 2);
  for (const it of apart) {
    const [x, y, len, a] = spreadLine(it, spreadBox(it, it.move)), box = spreadBox(it, it.move);
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    assert.ok(ex >= box[0] - 0.01 && ex <= box[2] + 0.01 && ey >= box[1] - 0.01 && ey <= box[3] + 0.01);
  }
  for (const it of items) { const b = spreadBox(it, it.move); assert.equal(pickLabel(items, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2), it); }
  // the next frames change nothing, also when the scene drifts by a px or two
  const before = items.map((it) => it.move.map(Math.round));
  layoutLabels(items, cam, 800, 600);
  assert.deepEqual(items.map((it) => it.move.map(Math.round)), before);
  for (const it of items) it.world.x += 0.05;
  layoutLabels(items, cam, 800, 600);
  assert.deepEqual(items.map((it) => it.move.map(Math.round)), before);
});

test('overlap: spread: alone a text stands as configured, at the card\'s edge on the other side, with no line', () => {
  const at = (x) => Object.assign(item('a', [x, 0, 0], { overlap: true, spread: true }), { w: 160, h: 90, ax: 45, ay: 45, textBox: [66, 0, 160, 26], markRadius: 20 });
  const a = at(0);
  layoutLabels([a], camera(), 800, 600);
  assert.deepEqual([a.move, a.apart], [[0, 0], false]);
  assert.equal(spreadLine(a, spreadBox(a)), null);
  const edge = at(44);
  layoutLabels([edge], camera(), 800, 600);
  assert.ok(edge.sx > 700 && edge.sx < 800 && !edge.apart, `${edge.sx}`);
  const b = spreadBox(edge, edge.move);
  assert.ok(b[2] <= edge.sx && b[0] >= 0);
});

test('overlap: spread: a mark whose name does not show has no line and its name takes no room', () => {
  const at = (/** @type {string} */ id, /** @type {number} */ x, /** @type {Record<string, any>} */ extra) => Object.assign(item(id, [x, 0, 0], { overlap: true, spread: true }), { w: 160, h: 90, ax: 45, ay: 45, textBox: [66, 0, 160, 26], markRadius: 20 }, extra);
  // a mark at the left of another, whose name would stand where the other's does
  const both = [at('a', -7, {}), at('b', 0, {})];
  layoutLabels(both, camera(), 800, 600);
  assert.notDeepEqual(both.map((it) => it.move), [[0, 0], [0, 0]], 'with both names one of them moves');
  // (hidden while its text stood on a line)
  const hidden = at('a', -7, { w: 40, h: 40, ax: 20, ay: 20, textBox: null, bare: true, move: [90, -60], apart: true }), other = at('b', 0, {});
  layoutLabels([hidden, other], camera(), 800, 600);
  assert.deepEqual([hidden.move, hidden.apart, hidden.visible, spreadLine(hidden, spreadBox(hidden, hidden.move))], [[0, 0], false, true, null]);
  assert.deepEqual([other.move, other.apart], [[0, 0], false]);
});

test('overlap: spread: with no free place the text stays as configured and is shown', () => {
  const at = (id) => Object.assign(item(id, [0, 0, 0], { overlap: true, spread: true }), { w: 160, h: 90, ax: 45, ay: 45, textBox: [66, 0, 160, 26], markRadius: 20 });
  const items = [at('a'), at('b')];
  layoutLabels(items, camera(), 100, 60);
  assert.ok(items.every((it) => it.visible));
  assert.deepEqual(items[1].move, [0, 0]);
});
