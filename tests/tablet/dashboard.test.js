/**
 * Tablet lab dashboard (tests/tablet/dashboard.yaml, K3): valid LCARdS config with
 * no warnings and only lcards_test_* helpers, so `npm run lab:tablet` can push it
 * to the dev Home Assistant as-is. The lab itself needs a tablet and runs by hand.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateTexts } from '../../scripts/lcards-validate.mjs';
import { disallowedEntities } from '../helpers/allowed-entities.js';

const FILE = fileURLToPath(new URL('./dashboard.yaml', import.meta.url));
const text = readFileSync(FILE, 'utf8');

test('tablet lab dashboard: valid config, no warnings', async () => {
    const issues = await validateTexts([{ name: 'dashboard.yaml', text }]);
    assert.deepEqual(issues.map(i => `${i.severity} ${i.path}: ${i.message}`), []);
});

test('tablet lab dashboard: only lcards_test_* helpers', () => {
    assert.deepEqual(disallowedEntities(text), []);
});

test('tablet lab dashboard: has the lab and other views', () => {
    assert.match(text, /path: lab\b/);
    assert.match(text, /path: other\b/);
});
