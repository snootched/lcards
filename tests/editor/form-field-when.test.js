/**
 * FormField.renderField() leaves out a field whose x-ui-hints.when does not
 * hold (src/editor/utils/applies-when.js): keys read next to the field or from
 * the root, unset keys read their schema default.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { installJsdom } from '../helpers/jsdom-env.js';

const env = installJsdom();
// Lit reads Document at import (the same globals as condition-editor-roundtrip.test.js)
for (const key of ['Document', 'ShadowRoot', 'Element', 'Node', 'CSSStyleSheet', 'MutationObserver', 'DocumentFragment', 'Event', 'CustomEvent']) {
    if (/** @type {any} */ (globalThis)[key] === undefined && /** @type {any} */ (env.dom.window)[key] !== undefined) /** @type {any} */ (globalThis)[key] = /** @type {any} */ (env.dom.window)[key];
}

after(() => env.restore());

const { LCARdSFormFieldHelper: FormField } = await import('../../src/editor/components/shared/lcards-form-field.js');

/** A stand-in editor over a config and a flat map of schemas by path. */
const editorFor = (config, schemas) => ({
    hass: {},
    _getSchemaForPath: (/** @type {string} */ p) => schemas[p],
    _getConfigValue: (/** @type {string} */ p) => p.split('.').reduce((/** @type {any} */ o, k) => o?.[k], config),
    _setConfigValue: () => {},
});

const SCHEMAS = {
    'border.style': { type: 'string', enum: ['none', 'solid'], default: 'none' },
    'border.width': { type: 'number', 'x-ui-hints': { when: { key: 'style', not_in: ['none'] } } },
    locked: { type: 'boolean', default: false },
    'control.step': { type: 'number', 'x-ui-hints': { when: { key: '/locked', equals: false } } },
};
/** @param {any} r */
const empty = (r) => r.strings.join('').trim() === '';

test('a field is left out while its when does not hold', () => {
    assert.ok(empty(FormField.renderField(editorFor({}, SCHEMAS), 'border.width')), 'style defaults to none');
    assert.ok(!empty(FormField.renderField(editorFor({ border: { style: 'solid' } }, SCHEMAS), 'border.width')));
    assert.ok(empty(FormField.renderField(editorFor({ border: { style: 'none', width: 4 } }, SCHEMAS), 'border.width')), 'hidden even with a value');
});

test('a / key is read from the root', () => {
    assert.ok(!empty(FormField.renderField(editorFor({}, SCHEMAS), 'control.step')), 'locked defaults to false');
    assert.ok(empty(FormField.renderField(editorFor({ locked: true }, SCHEMAS), 'control.step')));
});
