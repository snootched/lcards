// Support info carries template counts (history-load phase 4), never template text:
// a template can name the user's entities.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeConnection } from '../helpers/fake-hass.js';
import { templateCounts } from '../../src/utils/support-info.js';
import { renderLive, createTemplateOwner } from '../../src/core/templates/live-templates.js';

test('support info: open, shared and variable-keyed templates and one-shot renders, as counts', async () => {
    const conn = createFakeConnection({
        onSubscribe: (msg, push) => { if (msg.type === 'render_template') push({ result: 'on', listeners: {} }); },
    });
    const owner = createTemplateOwner(() => {});
    await renderLive(conn, "{{ states('light.kitchen') }}", {}, owner);
    const t = templateCounts({ connection: conn });
    assert.equal(t.open, 1);
    assert.equal(t.shared, 0);
    assert.equal(t.keyedByVariables, 0);
    assert.equal(typeof t.oneShotRenders, 'number');
    assert.equal(JSON.stringify(t).includes('light.kitchen'), false, 'no template text');
    assert.equal(templateCounts(null).open, null, 'no connection yet');
});
