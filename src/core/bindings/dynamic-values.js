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
import { mapRangeOutput, linearMap } from '../../utils/linearMap.js';
import { resolveColor, interpolateColor } from '../themes/resolve-color.js';

/**
 * Parts of a config the walk leaves alone: they resolve `map_range` themselves
 * (animations, background animations, a shape texture's config), hold other
 * cards' configs, or are not settings of this card.
 */
const SKIP_KEYS = new Set(['animations', 'background_animation', 'rules', 'data_sources', 'sources', 'card', 'cards', 'symbiont', 'msd', 'variables', 'custom_presets', 'triggers_update']);

/**
 * A value in the `map_range` form: an object whose only key is `map_range`.
 * @param {any} v
 * @returns {boolean}
 */
export function isMapRangeValue(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1
        && !!v.map_range && typeof v.map_range === 'object' && !Array.isArray(v.map_range);
}

/**
 * @typedef {{ path: string[], mapRange: Record<string, any> }} DynamicSpec
 */

/**
 * The dynamic values of a config, and the config without them (so a renderer
 * never reads the descriptor). Values inside lists are left as they are: a
 * patch cannot address one list item.
 * @param {any} config
 * @returns {{ specs: DynamicSpec[], config: any } | null} null when there are none (the config is untouched)
 */
export function collectDynamicValues(config) {
    /** @type {DynamicSpec[]} */
    const specs = [];
    /** @param {any} node @param {string[]} path */
    const find = (node, path) => {
        if (!node || typeof node !== 'object' || Array.isArray(node)) return;
        for (const [key, value] of Object.entries(node)) {
            // style.card is this card's own surface; any other `card` is an embedded card's config
            const ownSurface = key === 'card' && path[path.length - 1] === 'style';
            if ((SKIP_KEYS.has(key) && !ownSurface) || key.endsWith('_action')) continue;
            // a shape texture resolves its own config (lcards-button.js)
            if (key === 'config' && path[path.length - 1] === 'shape_texture') continue;
            if (isMapRangeValue(value)) specs.push({ path: [...path, key], mapRange: value.map_range });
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
    return [...new Set(specs.map((s) => mapRangeEntity(s.mapRange, cardEntity)).filter((id) => id !== null))];
}

/**
 * The config-shaped patch of the specs' current values. A spec that cannot
 * resolve is left out, so the setting's own default applies.
 * @param {DynamicSpec[]} specs
 * @param {(entityId: string) => any} stateOf
 * @param {{ cardEntity?: string | null, element?: Element | null }} [options]
 * @returns {Record<string, any>}
 */
export function dynamicPatch(specs, stateOf, { cardEntity = null, element = null } = {}) {
    /** @type {Record<string, any>} */
    const patch = {};
    for (const { path, mapRange } of specs) {
        const id = mapRangeEntity(mapRange, cardEntity);
        const value = id ? resolveMapRange(mapRange, stateOf(id), { element }) : undefined;
        if (value === undefined) continue;
        let node = patch;
        for (const key of path.slice(0, -1)) node = (node[key] ??= {});
        node[path[path.length - 1]] = value;
    }
    return patch;
}
