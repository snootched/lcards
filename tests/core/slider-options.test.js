/**
 * The slider over a list of values (src/cards/slider-options.js, `control.options`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sliderOptions, optionIndex, optionValue, optionLabel } from '../../src/cards/slider-options.js';

test('options: values with labels, plain values, and entries without a value left out', () => {
    assert.deepEqual(sliderOptions([{ value: 0, label: 'ORBIT' }, { value: 1, label: 'REGION' }, { value: 2 }]),
        [{ value: 0, label: 'ORBIT' }, { value: 1, label: 'REGION' }, { value: 2, label: '2' }]);
    assert.deepEqual(sliderOptions(['low', 'high', 24]), [{ value: 'low', label: 'low' }, { value: 'high', label: 'high' }, { value: 24, label: '24' }]);
    assert.deepEqual(sliderOptions([{ label: 'x' }, null, { value: NaN }, { value: true }, { value: 3, label: '' }]), [{ value: 3, label: '3' }]);
    assert.deepEqual(sliderOptions(undefined), []);
    assert.deepEqual(sliderOptions({ value: 1 }), []);
});

test('a value read finds its place: the option that has it, the nearest number, else the first', () => {
    const spans = sliderOptions([{ value: 24, label: '24 H' }, { value: 72, label: '3 D' }, { value: 240, label: '10 D' }]);
    assert.equal(optionIndex(spans, 72), 1);
    assert.equal(optionIndex(spans, '240'), 2);
    assert.equal(optionIndex(spans, 100), 1);
    assert.equal(optionIndex(spans, 200), 2);
    assert.equal(optionIndex(spans, undefined), 0);
    assert.equal(optionIndex(spans, 'unavailable'), 0);
    const modes = sliderOptions(['eco', 'comfort', 'boost']);
    assert.equal(optionIndex(modes, 'boost'), 2);
    assert.equal(optionIndex(modes, 'gone'), 0);
    assert.equal(optionIndex([], 5), 0);
});

test('a place in the list gives the value to write and the label of its stop', () => {
    const spans = sliderOptions([{ value: 24, label: '24 H' }, { value: 72, label: '3 D' }, { value: 240, label: '10 D' }]);
    assert.equal(optionValue(spans, 0), 24);
    assert.equal(optionValue(spans, 1.4), 72);
    assert.equal(optionValue(spans, 1.6), 240);
    assert.equal(optionValue(spans, 9), 240);
    assert.equal(optionValue(spans, -3), 24);
    assert.equal(optionValue([], 1), undefined);
    assert.equal(optionLabel(spans, 2), '10 D');
    assert.equal(optionLabel(spans, 1.5), '');
    assert.equal(optionLabel(spans, 3), '');
});
