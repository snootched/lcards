/**
 * `{console:key}` tokens (src/core/templates/console-tokens.js, LCARdSCardTemplateEvaluator):
 * a text shows a key of the card's console.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { consoleTokenKeys, consoleTokenText } from '../../src/core/templates/console-tokens.js';
import { LCARdSCardTemplateEvaluator } from '../../src/core/templates/LCARdSCardTemplateEvaluator.js';
import { UnifiedTemplateEvaluator } from '../../src/core/templates/UnifiedTemplateEvaluator.js';

test('the keys a text reads', () => {
    assert.deepEqual(consoleTokenKeys('AT {console:place.name}'), ['place.name']);
    assert.deepEqual(consoleTokenKeys('{console:a} {console: b_2.c-d } {console:a}'), ['a', 'b_2.c-d']);
    assert.deepEqual(consoleTokenKeys('{entity.state} {theme:colors.ui.primary} {{ console }}'), []);
    assert.deepEqual(consoleTokenKeys('{console:Bad Key}'), []);
    assert.deepEqual(consoleTokenKeys(5), []);
    assert.deepEqual(consoleTokenKeys(null), []);
});

test('a value as text: numbers and texts as they are, on and off, nothing for no value', () => {
    assert.equal(consoleTokenText('Cottage'), 'Cottage');
    assert.equal(consoleTokenText(0), '0');
    assert.equal(consoleTokenText(12.5), '12.5');
    assert.equal(consoleTokenText(true), 'on');
    assert.equal(consoleTokenText(false), 'off');
    assert.equal(consoleTokenText(undefined), '');
    assert.equal(consoleTokenText(null), '');
});

test('the evaluator reads the card\'s console, beside other tokens', () => {
    const values = { 'weather/place.name': 'Cottage', 'weather/level': 0, 'bridge/place.name': 'Bridge' };
    const before = globalThis.window.lcards;
    globalThis.window.lcards = { core: { consoleStateService: { get: (c, k) => values[`${c}/${k}`] } } };
    try {
        const evaluate = (config, text) => new LCARdSCardTemplateEvaluator({ config, entity: { state: 'on', attributes: {} }, displayFormat: 'raw' }).evaluate(text);
        assert.equal(evaluate({ console: 'weather' }, 'AT {console:place.name}'), 'AT Cottage');
        assert.equal(evaluate({ console: 'bridge' }, 'AT {console:place.name}'), 'AT Bridge');
        assert.equal(evaluate({ console: 'weather' }, '{console:level}/{console:missing}/{entity.state}'), '0//on');
        // no console on the card: nothing to read
        assert.equal(evaluate({}, 'AT {console:place.name}'), 'AT ');
        // the data source phase leaves it alone
        const unified = new UnifiedTemplateEvaluator({ hass: null, context: { config: { console: 'weather' } }, dataSourceManager: { getSource: () => null } });
        assert.equal(unified.evaluateSync('AT {console:place.name}'), 'AT Cottage');
    } finally {
        globalThis.window.lcards = before;
    }
});
