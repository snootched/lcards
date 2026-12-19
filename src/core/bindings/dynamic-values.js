/**
 * @fileoverview Dynamic values: a card setting that follows an entity (pure, no
 * DOM; tests/core/dynamic-values.test.js).
 *
 * A setting written as `{ map_range: { entity, attribute, input, output, clamp } }`
 * (the form animations, background animations and shape textures already take)
 * is lifted out of the card's config when it loads; its mapped value comes back
 * as a config-shaped patch through the rule-patch path (LCARdSCard
 * `_applyRulePatches`), below every rule. So any setting a rule can change can
 * follow an entity, with no code per setting, and a config without such values
 * takes the same path as before.
 *
 * @module core/bindings/dynamic-values
 */
import { skipsDynamicValues } from './dynamic-skip.js';
import { mapRangeOutput, linearMap } from '../../utils/linearMap.js';
import { resolveColor, interpolateColor } from '../themes/resolve-color.js';

/**
 * A value in the `map_range` form: an object whose only key is `map_range`.
 * @param {any} v
 * @returns {boolean}
 */
const JS_TEMPLATE = /^\s*\[\[\[[\s\S]*\]\]\]\s*$/;

/**
 * A string that is one whole JavaScript template (`[[[ ... ]]]`).
 * @param {any} v
 * @returns {boolean}
 */
export function isJsTemplate(v) {
    return typeof v === 'string' && JS_TEMPLATE.test(v);
}

/**
 * A template's result as a number setting takes it: a number, or undefined
 * (the setting's own default applies).
 * @param {any} result
 * @returns {number | undefined}
 */
export function templateNumber(result) {
    if (typeof result === 'string' && result.trim() === '') return undefined;
    const n = typeof result === 'number' ? result : typeof result === 'string' ? Number(result) : NaN;
    return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : undefined;
}

export function isMapRangeValue(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1
        && !!v.map_range && typeof v.map_range === 'object' && !Array.isArray(v.map_range);
}

/**
 * @typedef {{ path: string[], mapRange?: Record<string, any>, template?: string }} DynamicSpec - one of mapRange, template
 */

/**
 * The dynamic values of a config, and the config without them (so a renderer
 * never reads the descriptor). Values inside lists are left as they are: a
 * patch cannot address one list item.
 * @param {any} config
 * @param {{ isNumberSetting?: (path: string[]) => boolean }} [options] - isNumberSetting: whether the setting at a path is a number that can follow (without it no template is lifted)
 * @returns {{ specs: DynamicSpec[], config: any } | null} null when there are none (the config is untouched)
 */
export function collectDynamicValues(config, { isNumberSetting } = {}) {
    /** @type {DynamicSpec[]} */
    const specs = [];
    /** @param {any} node @param {string[]} path */
    const find = (node, path) => {
        if (!node || typeof node !== 'object' || Array.isArray(node)) return;
        for (const [key, value] of Object.entries(node)) {
            if (skipsDynamicValues(key, path[path.length - 1])) continue;
            if (isMapRangeValue(value)) specs.push({ path: [...path, key], mapRange: value.map_range });
            // a JavaScript template on a number setting (the card's schema says which those are)
            else if (isJsTemplate(value)) { if (isNumberSetting?.([...path, key])) specs.push({ path: [...path, key], template: value }); }
            else find(value, [...path, key]);
        }
    };
    find(config, []);
    if (!specs.length) return null;
    const copy = JSON.parse(JSON.stringify(config));
    for (const { path } of specs) {
        let node = copy;
        for (const key of path.slice(0, -1)) node = node[key];
        delete node[path[path.length - 1]];
    }
    return { specs, config: copy };
}

/**
 * The entity a `map_range` reads: its own (`entity`, or the older `entity_id`),
 * else the card's.
 * @param {Record<string, any>} mapRange
 * @param {string | undefined | null} cardEntity
 * @returns {string | null}
 */
export function mapRangeEntity(mapRange, cardEntity) {
    const id = mapRange?.entity || mapRange?.entity_id || cardEntity;
    return typeof id === 'string' && id ? id : null;
}

/**
 * A `map_range` resolved against an entity's state: two numbers map linearly
 * (clamped unless `clamp: false`), two colours blend.
 * @param {Record<string, any>} mapRange
 * @param {any} entity - the Home Assistant state object, or undefined
 * @param {{ element?: Element | null }} [options]
 * @returns {number | string | undefined} undefined when it cannot resolve (no entity, no number, a bad range)
 */
export function resolveMapRange(mapRange, entity, { element = null } = {}) {
    if (!entity || !Array.isArray(mapRange?.input) || mapRange.input.length !== 2
        || !Array.isArray(mapRange?.output) || mapRange.output.length !== 2) return undefined;
    const raw = mapRange.attribute ? entity.attributes?.[mapRange.attribute] : entity.state;
    const value = Number(raw);
    if (raw === null || raw === undefined || raw === '' || !Number.isFinite(value)) return undefined;
    const [inMin, inMax] = mapRange.input.map(Number);
    if (!Number.isFinite(inMin) || !Number.isFinite(inMax)) return undefined;
    const [from, to] = mapRange.output;
    if (typeof from === 'string' && typeof to === 'string') {
        // Two colours: a CSS blend of the two as the card would write them, not a
        // fixed colour, so palette variables stay live (an alert mode recolours it
        // without the entity changing). Not colours: no value.
        const t = linearMap(value, inMin, inMax, 0, 1, true);
        if (interpolateColor(from, to, t, { element }) === null) return undefined;
        const [a, b] = [resolveColor(from), resolveColor(to)];
        if (t <= 0) return a;
        if (t >= 1) return b;
        return `color-mix(in srgb, ${a} ${Math.round((1 - t) * 1000) / 10}%, ${b})`;
    }
    const out = mapRangeOutput(value, inMin, inMax, /** @type {[any, any]} */ (mapRange.output), mapRange.clamp !== false, { element });
    // no floating-point tails in a config value (1.2000000000000002)
    return typeof out === 'number' && Number.isFinite(out) ? Math.round(out * 10000) / 10000 : out;
}

/**
 * The entities the specs read.
 * @param {DynamicSpec[]} specs
 * @param {string | undefined | null} cardEntity
 * @returns {string[]}
 */
export function dynamicEntities(specs, cardEntity) {
    return /** @type {string[]} */ ([...new Set(specs.filter((s) => s.mapRange).map((s) => mapRangeEntity(/** @type {any} */ (s.mapRange), cardEntity)).filter((id) => id !== null))]);
}

/**
 * The config-shaped patch of the specs' current values. A spec that cannot
 * resolve is left out, so the setting's own default applies.
 * @param {DynamicSpec[]} specs
 * @param {(entityId: string) => any} stateOf
 * @param {{ cardEntity?: string | null, element?: Element | null, evaluate?: (template: string) => any }} [options] - evaluate: runs a template spec
 * @returns {Record<string, any>}
 */
export function dynamicPatch(specs, stateOf, { cardEntity = null, element = null, evaluate } = {}) {
    /** @type {Record<string, any>} */
    const patch = {};
    for (const { path, mapRange, template } of specs) {
        const id = mapRange ? mapRangeEntity(mapRange, cardEntity) : null;
        const value = template !== undefined ? templateNumber(evaluate?.(template))
            : id && mapRange ? resolveMapRange(mapRange, stateOf(id), { element }) : undefined;
        if (value === undefined) continue;
        let node = patch;
        for (const key of path.slice(0, -1)) node = (node[key] ??= {});
        node[path[path.length - 1]] = value;
    }
    return patch;
}
