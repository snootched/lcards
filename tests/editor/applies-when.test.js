/**
 * `x-ui-hints.when` (src/editor/utils/applies-when.js): the conditions, how a
 * key is read next to the field or from the root, and the shape check the
 * schema guard (schema-when-guard.test.js) runs.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whenHolds, whenKeyPath, appliesAt, appliesAlong, whenIssues } from '../../src/editor/utils/applies-when.js';

const of = (values) => (key) => values[key];

test('each test', () => {
    const v = of({ style: 'lens', n: 0, empty: '' });
    assert.equal(whenHolds(undefined, v), true, 'no when: always');
    assert.equal(whenHolds({ key: 'style', equals: 'lens' }, v), true);
    assert.equal(whenHolds({ key: 'style', equals: 'ribbon' }, v), false);
    assert.equal(whenHolds({ key: 'style', in: ['ribbon', 'lens'] }, v), true);
    assert.equal(whenHolds({ key: 'style', not_in: ['lens'] }, v), false);
    assert.equal(whenHolds({ key: 'missing', not_in: ['lens'] }, v), true, 'unset is not in the list');
    assert.equal(whenHolds({ key: 'n', set: true }, v), true, '0 is a value');
    assert.equal(whenHolds({ key: 'empty', set: true }, v), false, 'an empty string is unset');
    assert.equal(whenHolds({ key: 'missing', set: false }, v), true);
});

test('a list is all of them, any is one of them', () => {
    const v = of({ a: 1, b: 2 });
    assert.equal(whenHolds([{ key: 'a', equals: 1 }, { key: 'b', equals: 2 }], v), true);
    assert.equal(whenHolds([{ key: 'a', equals: 1 }, { key: 'b', equals: 3 }], v), false);
    assert.equal(whenHolds({ any: [{ key: 'a', equals: 9 }, { key: 'b', equals: 2 }] }, v), true);
    assert.equal(whenHolds({ any: [{ key: 'a', equals: 9 }, { key: 'b', equals: 9 }] }, v), false);
});

test('keys are read next to the field, or from the root with /', () => {
    assert.equal(whenKeyPath('style', 'border.width'), 'border.style');
    assert.equal(whenKeyPath('style', 'width'), 'style');
    assert.equal(whenKeyPath('track.show', 'style.bar.color'), 'style.bar.track.show');
    assert.equal(whenKeyPath('/locked', 'control.step'), 'locked');
    assert.equal(whenKeyPath('../tick_marks.major.enabled', 'style.scale.labels.font_size'), 'style.scale.tick_marks.major.enabled');
    assert.equal(whenKeyPath('../../locked', 'a.b.c'), 'locked');
    const config = { locked: true, border: { style: 'solid' } };
    const read = (p) => p.split('.').reduce((o, k) => o?.[k], config);
    assert.equal(appliesAt({ key: 'style', set: true }, 'border.width', read), true);
    assert.equal(appliesAt({ key: '/locked', equals: false }, 'control.step', read), false);
});

test('the shape check', () => {
    const props = { style: { type: 'string', enum: ['ribbon', 'lens'] }, on: { type: 'boolean' }, n: { type: 'number' } };
    const p = (k) => props[k];
    assert.deepEqual(whenIssues({ key: 'style', in: ['lens'] }, p), []);
    assert.deepEqual(whenIssues([{ key: 'on', equals: true }, { any: [{ key: 'n', set: true }] }], p), []);
    assert.match(whenIssues({ key: 'style', equals: 'lenz' }, p)[0], /no value "lenz"/);
    assert.match(whenIssues({ key: 'nope', set: true }, p)[0], /names no property/);
    assert.match(whenIssues({ key: 'style', equals: 'lens', in: ['lens'] }, p)[0], /exactly one/);
    assert.match(whenIssues({ key: 'style', is: 'lens' }, p).join(), /unknown: is/);
    assert.match(whenIssues({ key: 'on', equals: 'yes' }, p)[0], /no value "yes"/);
});

test('appliesAlong: a when on an object hides the fields inside it', () => {
    const schemas = {
        indicator: { type: 'object' },
        'indicator.enabled': { type: 'boolean' },
        'indicator.size': { type: 'object', 'x-ui-hints': { when: { key: 'enabled', not_in: [false] } } },
        'indicator.size.width': { type: 'number' },
    };
    const run = (config) => appliesAlong('indicator.size.width', (p) => schemas[p], (p) => p.split('.').reduce((o, k) => o?.[k], config));
    assert.equal(run({}), true);
    assert.equal(run({ indicator: { enabled: false } }), false, 'the size object does not apply, so neither does its width');
});
