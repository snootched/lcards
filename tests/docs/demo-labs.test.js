/**
 * The lab dashboards (demo/labs/*.yaml, pushed by scripts/lab-push.mjs): each is a
 * dashboard with views, its LCARdS cards pass the config checker, and it uses only
 * lcards_test_* entities plus the few the demo boards allow.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadLabs } from '../../scripts/lab-push.mjs';
import { validateTexts } from '../../scripts/lcards-validate.mjs';
import { disallowedEntities } from '../helpers/allowed-entities.js';

const labs = loadLabs();

test('there is at least one lab', () => assert.ok(labs.length > 0));

for (const lab of labs) {
    test(`${lab.name}: a dashboard with views, valid LCARdS config, test entities only`, async () => {
        assert.ok(Array.isArray(lab.config?.views) && lab.config.views.length, 'views');
        for (const v of lab.config.views) assert.ok(v.path, `${v.title}: a path`);
        const issues = (await validateTexts([{ name: lab.file, text: lab.text }])).filter((i) => i.severity !== 'info');
        assert.deepEqual(issues.map((i) => `${i.severity} ${i.path}: ${i.message}`), []);
        assert.deepEqual(disallowedEntities(lab.text, ['sensor.desk_sensor_temperature', 'sun.sun', 'zone.home']), []);
    });
}
