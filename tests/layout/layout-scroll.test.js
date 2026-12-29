/**
 * A layout card that scrolls (`layout.scroll`, src/views/layout-scroll.js): which cells count,
 * how many are past an edge, and where the grid goes for a selected card and a tap on a mark.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { scrollCells, scrollMarks, scrollTarget, scrollStep } from '../../src/views/layout-scroll.js';

const row = (n, size, gap = 4) => Array.from({ length: n }, (_, i) => ({ start: i * (size + gap), size }));

test('cells: cards that start together are one, a divider is not counted', () => {
    // a tile with a bar over its edge, a divider, a tile
    const cells = scrollCells([{ start: 0, size: 170 }, { start: 0, size: 6 }, { start: 174, size: 8 }, { start: 186, size: 140 }, { start: 400, size: 0 }]);
    assert.deepEqual(cells, [{ start: 0, end: 170, counted: true }, { start: 174, end: 182, counted: false }, { start: 186, end: 326, counted: true }]);
    // a bracket down two rows does not make the first row that high
    assert.deepEqual(scrollCells([{ start: 2, size: 140 }, { start: 0, size: 72 }, { start: 72, size: 72 }]).map((c) => [c.start, c.end]), [[0, 72], [72, 144]]);
});

test('marks: how many are past each edge, none where nothing is', () => {
    const cells = scrollCells(row(6, 100)); // 0..620
    assert.deepEqual(scrollMarks(cells, 0, 620, 34), { before: null, after: null });
    assert.deepEqual(scrollMarks(cells, 0, 320, 34), { before: null, after: 4 }, 'the third lies under the block');
    assert.deepEqual(scrollMarks(cells, 0, 320, 0), { before: null, after: 3 }, 'a tab covers no whole cell');
    assert.deepEqual(scrollMarks(cells, 300, 320, 34), { before: 4, after: null });
    // only cells that are not counted are past it: a mark without a number
    assert.deepEqual(scrollMarks(scrollCells(row(5, 20)), 0, 60, 0), { before: null, after: 0 });
    // a pixel over is not past it
    assert.deepEqual(scrollMarks(scrollCells([{ start: 0, size: 103 }]), 0, 100, 34), { before: null, after: null });
});

test('a selected card comes into view clear of the marks, and one in view moves nothing', () => {
    const at = (n) => ({ start: n * 104, size: 100 });
    assert.equal(scrollTarget(at(1), 0, 320, 620, 34), 0);
    assert.equal(scrollTarget(at(3), 0, 320, 620, 34), 312 + 100 - 320 + 34);
    assert.equal(scrollTarget(at(5), 0, 320, 620, 34), 300, 'the last one: the end');
    assert.equal(scrollTarget(at(1), 300, 320, 620, 34), 104 - 34);
    assert.equal(scrollTarget(at(0), 300, 320, 620, 34), 0);
    assert.equal(scrollTarget({ start: 100, size: 500 }, 0, 320, 620, 34), 66, 'larger than the view: its start');
});

test('a tap on a mark moves by what fits, and always moves', () => {
    const cells = scrollCells(row(6, 100));
    const first = scrollStep(cells, 0, 320, 620, 34, 1);
    assert.equal(first, 208 - 34, 'the first cut tile comes to the left edge');
    assert.equal(scrollStep(cells, first, 320, 620, 34, 1), 300);
    assert.equal(scrollStep(cells, 300, 320, 620, 34, -1), 3 * 104 + 100 - 320 + 34);
    const one = scrollCells([{ start: 0, size: 1000 }]);
    assert.equal(scrollStep(one, 0, 320, 1000, 34, 1), 252);
    assert.equal(scrollStep(one, 252, 320, 1000, 34, -1), 0);
});
