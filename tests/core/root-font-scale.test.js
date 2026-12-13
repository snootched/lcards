/**
 * The HA-LCARS text size on the page's root element (LCARS Font Scale helper):
 * the scale a helper state gives, and what is written to the root.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fontScaleFromState, applyRootFontScale, haLcarsThemeActive, ROOT_FONT_PX } from '../../src/core/helpers/root-font-scale.js';
import * as registry from '../../src/core/helpers/lcards-helper-registry.js';

/** A stand-in for an element's inline style. */
const fakeRoot = () => {
    const props = new Map();
    return { props, style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k) } };
};

test('a missing or unusable helper state is a scale of 1; values are kept between 0.5 and 2', () => {
    for (const state of [null, undefined, '', 'unavailable', 'unknown', '0', '-1', 'abc']) assert.equal(fontScaleFromState(state), 1, String(state));
    assert.equal(fontScaleFromState('1.3'), 1.3);
    assert.equal(fontScaleFromState(0.8), 0.8);
    assert.equal(fontScaleFromState('0.2'), 0.5);
    assert.equal(fontScaleFromState('9'), 2);
});

test('the root gets its font size and Home Assistant\'s scale, and nothing at 1', () => {
    const root = fakeRoot();
    applyRootFontScale(1.5, /** @type {any} */ (root));
    assert.deepEqual([...root.props], [['font-size', `${ROOT_FONT_PX * 1.5}px`], ['--ha-font-size-scale', '1.5']]);
    applyRootFontScale(1, /** @type {any} */ (root));
    assert.equal(root.props.size, 0, 'back at 1: both removed, as HA-LCARS\'s lcars.js does');
    // no page (node): nothing to do, no error
    applyRootFontScale(1.2, undefined);
    assert.equal(haLcarsThemeActive(undefined), false);
});

test('the helper is registered with the HA-LCARS theme helpers, at the theme\'s default', () => {
    const defs = Object.values(registry).find((v) => v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some((d) => d?.yaml_config));
    const def = defs.lcars_font_scale;
    assert.equal(def.entity_id, 'input_number.lcars_font_scale');
    assert.equal(def.category, 'ha_lcars_theme');
    assert.equal(def.default_value, 1);
    assert.deepEqual([def.ws_create_params.min, def.ws_create_params.max, def.ws_create_params.step], [0.75, 1.5, 0.05]);
});
