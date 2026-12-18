// Rule Jinja2 templates stay subscribed (2026-12-17, history-load phase 3): rules
// rendered each template with a one-shot render_template (subscribe, first result,
// unsubscribe) on every evaluation, the pattern live-templates.js removed for cards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeConnection } from '../helpers/fake-hass.js';
import { RulesEngine } from '../../src/core/rules/RulesEngine.js';
import { liveTemplateCount } from '../../src/core/templates/live-templates.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));
const TEMPLATE = "{{ is_state('input_boolean.x', 'on') }}";

/** An engine with one Jinja rule on a fake connection answering `answer()`. */
function setup(answer) {
    const conn = createFakeConnection({
        onSubscribe: (/** @type {any} */ msg, /** @type {any} */ push) => {
            if (msg.type === 'render_template') push({ result: answer(), listeners: {} });
        },
    });
    const hass = { connection: conn, states: { 'input_boolean.x': { state: 'off', attributes: {} } } };
    const engine = new RulesEngine([{ id: 'r1', when: { jinja2: TEMPLATE }, apply: {} }], null);
    engine.systemsManager = { getHass: () => hass };
    const subs = () => conn.subs.filter((/** @type {any} */ s) => s.message?.type === 'render_template');
    const evaluate = async () => {
        engine.markAllDirty();
        const result = await engine.evaluateDirty({ getEntity: (/** @type {string} */ id) => hass.states[id] });
        await flush();
        return result;
    };
    return { conn, engine, subs, evaluate };
}

test('a Jinja rule renders on its first evaluation (hass reaches the template evaluator)', async () => {
    for (const [answer, matched] of [['True', true], ['False', false]]) {
        const { engine, subs, evaluate } = setup(() => answer);
        await evaluate();
        assert.equal(subs().length, 1, 'rendered by Home Assistant');
        assert.equal(engine.lastEvaluation.get('r1')?.matched, matched);
    }
});

test('repeated evaluations keep one subscription open: no subscribe/unsubscribe per evaluation', async () => {
    const { conn, subs, evaluate } = setup(() => 'False');
    for (let i = 0; i < 5; i++) await evaluate();
    assert.equal(subs().length, 1, 'subscribed once');
    assert.equal(subs().filter((/** @type {any} */ s) => s.active).length, 1, 'still open');
    assert.equal(liveTemplateCount(conn), 1);
});

test('a changed result marks the rule dirty and runs the re-evaluation callbacks once', async () => {
    const { engine, subs, evaluate } = setup(() => 'False');
    let calls = 0;
    engine.setReEvaluationCallback(() => calls++);
    await evaluate();
    assert.equal(engine.lastEvaluation.get('r1')?.matched, false);
    subs()[0].cb({ result: 'True' });
    subs()[0].cb({ result: 'False' });
    subs()[0].cb({ result: 'True' });
    await flush();
    assert.equal(calls, 1, 'several changes at once: one callback run');
    assert.ok(engine.dirtyRules.has('r1'));
    await engine.evaluateDirty({ getEntity: () => null });
    assert.equal(engine.lastEvaluation.get('r1')?.matched, true, 'reads the pushed result');
});

test('a Jinja condition that does not render is false, not a match (it came back as its own text)', async () => {
    const engine = new RulesEngine([{ id: 'r1', when: { jinja2: TEMPLATE }, apply: {} }], null);
    engine.systemsManager = { getHass: () => null }; // no connection to render with
    engine.markAllDirty();
    await engine.evaluateDirty({ getEntity: () => null });
    assert.equal(engine.lastEvaluation.get('r1')?.matched, false);
});

test('a removed rule and engine teardown let go of the templates', async () => {
    const { engine, evaluate } = setup(() => 'False');
    await evaluate();
    assert.equal(engine._ruleTemplateOwners.size, 1);
    assert.equal(engine._ruleTemplateOwners.get('r1').entries.size, 1, 'held');
    engine.rules = []; // r1 came from the constructor, not a card: remove it directly
    engine.buildRulesIndex();
    await evaluate();
    assert.equal(engine._ruleTemplateOwners.size, 0, 'a rule that is gone lets go');
    await engine.destroy();
    assert.equal(engine._ruleTemplateOwners.size, 0);
});
