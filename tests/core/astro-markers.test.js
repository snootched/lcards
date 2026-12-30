/**
 * Point markers (src/core/astrometrics/markers.js): the built-in shapes, a marker's size, and a
 * marker as an object (`{ shape, size }`, or `{ src, size, tint }` for a picture of the user's).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MARKERS, MARKER_SIZE, markerOf, markerSvg } from '../../src/core/astrometrics/markers.js';

test('every built-in marker has a shape and a size, in the point\'s colour', () => {
    for (const name of MARKERS) {
        assert.ok(name in MARKER_SIZE, name);
        if (name === 'none') { assert.equal(markerSvg(name), ''); continue; }
        const svg = markerSvg(name, { fraction: 0.5, waxing: true });
        assert.match(svg, new RegExp(`^<svg width="${MARKER_SIZE[name]}" height="${MARKER_SIZE[name]}" viewBox=`), name);
        assert.ok(svg.includes('currentColor'), name);
        assert.ok(!/#[0-9a-f]{3,8}|rgb\(/i.test(svg), `${name} has a colour of its own`);
    }
    assert.ok(MARKERS.includes('corners') && MARKERS.includes('brackets'));
});

test('a size scales the shape: the box changes, the drawing does not', () => {
    const plain = markerSvg('corners'), large = markerSvg('corners', undefined, 56);
    assert.match(large, /^<svg width="56" height="56" viewBox="-12 -12 24 24">/);
    assert.equal(large.replace('width="56" height="56"', 'width="24" height="24"'), plain);
    assert.equal(markerSvg('corners', undefined, 0), plain);
    assert.equal(markerSvg('corners', undefined, null), plain);
    assert.match(markerSvg('moon_phase', { fraction: 0.25, waxing: false }, 40), /^<svg width="40" height="40"/);
    assert.equal(markerSvg('nope', undefined, 40), '');
});

test('a marker as written: a name, a shape with a size, or a picture', () => {
    assert.deepEqual(markerOf('reticle'), { shape: 'reticle', size: null, src: null, tint: true, border: false });
    assert.deepEqual(markerOf({ shape: 'brackets', size: 48 }), { shape: 'brackets', size: 48, src: null, tint: true, border: false });
    assert.deepEqual(markerOf({ src: ' /local/reticle.svg ' }), { shape: 'image', size: 32, src: '/local/reticle.svg', tint: true, border: false });
    assert.deepEqual(markerOf({ src: 'media-source://media/r.png', size: 64, tint: false }), { shape: 'image', size: 64, src: 'media-source://media/r.png', tint: false, border: false });
    // sizes are held to 4 to 256 px
    assert.equal(markerOf({ shape: 'dot', size: 2000 }).size, 256);
    assert.equal(markerOf({ shape: 'dot', size: 1 }).size, 4);
    // nothing to draw
    for (const v of [undefined, null, 'none', 'nope', {}, { shape: 'nope', size: 40 }, { size: 40 }, [], 5]) assert.equal(markerOf(v).shape, 'none', JSON.stringify(v));
    assert.equal(markerOf({ shape: 'nope', size: 40 }).size, null);
});

test('marker.border: a dark edge, for a built-in or a picture; none without a marker', () => {
    assert.deepEqual([markerOf({ shape: 'corners', border: true }).border, markerOf({ src: '/local/a.svg', border: true }).border], [true, true]);
    assert.deepEqual([markerOf('corners').border, markerOf({ shape: 'corners' }).border, markerOf({ shape: 'none', border: true }).border], [false, false, false]);
});
