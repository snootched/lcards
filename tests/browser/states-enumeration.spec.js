/**
 * LCARdS never enumerates hass.states on a dashboard (K4, tablet lab long run,
 * 2026-11-29). Kiosk Satellite's "Filter dashboard updates" (on by default)
 * sends a view only the updates for the entities it uses, learned from the
 * page's reads of hass.states; one enumeration (for...in, Object.keys, a spread)
 * makes it pass every entity's update. The harness's trapEnumeration option
 * records each enumeration with its stack.
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

const CASES = [
    'button-rule',
    'button-rule-ha-label',
    'button-rule-target',
    'button-jinja-live',
    'button-webgl-plasma',
    'elbow-segment-entity',
    'elbow-entity-change',
    'slider-live-number',
    'slider-picard-gauge',
    'select-menu',
    'data-grid-data',
    'data-grid-target',
    'chart-live',
    'chart-target',
    'msd-two-rules',
    'msd-channel',
    'astro-bindings',
    'rule-anim-two-rules',
];

for (const name of CASES) {
    test(`${name}: hass.states is never enumerated`, async ({ page }) => {
        await mountCase(page, name, { trapEnumeration: '1' });
        // a few state changes go through the core, rules and data sources
        await page.evaluate(() => {
            window.__setState('input_number.lcards_test_power', '42');
            window.__setState('input_boolean.lcards_test_lights', 'on');
        });
        await page.waitForTimeout(1500);
        const stacks = await page.evaluate(() => window.__statesEnumerations);
        expect(stacks, 'enumerations of hass.states (stacks)').toEqual([]);
    });
}
