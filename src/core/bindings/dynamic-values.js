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
import { isJsTemplate } from '../../utils/template-string.js';

export { isJsTemplate };
import { mapRangeOutput, linearMap } from '../../utils/linearMap.js';
import { resolveColor, interpolateColor } from '../themes/resolve-color.js';
import { classifyState } from '../../utils/entity-states.js';
import { readAttribute } from '../../utils/entity-attribute.js';

/**
 * A value in the `map_range` form: an object whose only key is `map_range`.
 * @param {any} v
 * @returns {boolean}
 */
/**
 * A value in the `when` form: an object whose only key is `when`.
 * @param {any} v
 * @returns {boolean}
 */
export function isWhenValue(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1
        && !!v.when && typeof v.when === 'object' && !Array.isArray(v.when);
}

/**
 * A `when` resolved against an entity's state: every comparison it gives must hold.
 * @param {Record<string, any>} when
 * @param {any} entity - the Home Assistant state object, or undefined
 * @returns {boolean | undefined} undefined when it cannot resolve (no entity, no comparison)
 */
export function resolveWhen(when, entity) {
    if (!entity || !when) return undefined;
    const raw = when.attribute ? readAttribute(entity, when.attribute) : entity.state;
    const text = raw === undefined || raw === null ? '' : String(raw);
    let asked = false;
    let ok = true;
    // a bare on or off in YAML arrives as true or false (Home Assistant's editor reads YAML 1.1)
    const word = (/** @type {any} */ v) => (v === true ? 'on' : v === false ? 'off' : String(v));
    if (when.state !== undefined) { asked = true; ok = ok && text === word(when.state); }
    if (when.not_state !== undefined) { asked = true; ok = ok && text !== word(when.not_state); }
    const bounds = /** @type {const} */ ([['above', (n, b) => n > b], ['at_least', (n, b) => n >= b], ['below', (n, b) => n < b], ['at_most', (n, b) => n <= b]]);
    for (const [key, holds] of bounds) {
        if (when[key] === undefined || when[key] === null) continue;
        asked = true;
        const n = text.trim() === '' ? NaN : Number(text);
        const bound = Number(when[key]);
        // no number (unavailable, a text state): a numeric comparison does not hold
        ok = ok && Number.isFinite(n) && Number.isFinite(bound) && holds(n, bound);
    }
    return asked ? ok : undefined;
}

/**
 * A template's result as an on/off setting takes it: true or false, or
 * undefined (the setting's own default applies).
 * @param {any} result
 * @returns {boolean | undefined}
 */
export function templateBoolean(result) {
    if (typeof result === 'boolean') return result;
    const text = typeof result === 'string' ? result.trim().toLowerCase() : '';
    return text === 'true' ? true : text === 'false' ? false : undefined;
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
 * @typedef {{ path: string[], mapRange?: Record<string, any>, when?: Record<string, any>, template?: string, boolean?: boolean, merged?: boolean }} DynamicSpec - one of mapRange, when, template (boolean: the template gives on/off)
 */

/**
 * A `map_range` beside other keys: a setting written as `{ map_range }` over a
 * preset that has an object there (a colour per state, a padding per side).
 * The config merge keeps the preset's keys, so the value is no longer only
 * `map_range`; the setting still follows as a whole.
 * @param {any} v
 * @returns {boolean}
 */
function isMergedMapRange(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 1
        && !!v.map_range && typeof v.map_range === 'object' && Array.isArray(v.map_range.input) && Array.isArray(v.map_range.output);
}

/**
 * The dynamic values of a config, and the config without them (so a renderer
 * never reads the descriptor). Values inside lists are left as they are: a
 * patch cannot address one list item.
 * @param {any} config
 * @param {{ isNumberSetting?: (path: string[]) => boolean, isBooleanSetting?: (path: string[]) => boolean }} [options] - whether the setting at a path is a number, or an on/off setting, that can follow (without them no template and no `when` is lifted)
 * @returns {{ specs: DynamicSpec[], config: any } | null} null when there are none (the config is untouched)
 */
export function collectDynamicValues(config, { isNumberSetting, isBooleanSetting } = {}) {
    /** @type {DynamicSpec[]} */
    const specs = [];
    /** @param {any} node @param {string[]} path */
    const find = (node, path) => {
        if (!node || typeof node !== 'object' || Array.isArray(node)) return;
        for (const [key, value] of Object.entries(node)) {
            if (skipsDynamicValues(key, path[path.length - 1])) continue;
            if (isMapRangeValue(value)) specs.push({ path: [...path, key], mapRange: value.map_range });
            // the same, merged into what a preset has for the setting (a colour per state, a padding per side)
            else if (isMergedMapRange(value)) specs.push({ path: [...path, key], mapRange: value.map_range, merged: true });
            // an on/off setting written as a condition (the card's schema says which settings take one)
            else if (isWhenValue(value) && isBooleanSetting?.([...path, key])) specs.push({ path: [...path, key], when: value.when });
            // a JavaScript template on a number or on/off setting
            else if (isJsTemplate(value)) {
                if (isNumberSetting?.([...path, key])) specs.push({ path: [...path, key], template: value });
                else if (isBooleanSetting?.([...path, key])) specs.push({ path: [...path, key], template: value, boolean: true });
            }
            else find(value, [...path, key]);
        }
    };
    find(config, []);
    if (!specs.length) return null;
    const copy = JSON.parse(JSON.stringify(config));
    for (const { path, merged } of specs) {
        let node = copy;
        for (const key of path.slice(0, -1)) node = node[key];
        // the preset's own value stays as the setting's default
        if (merged) delete node[path[path.length - 1]].map_range;
        else delete node[path[path.length - 1]];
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
 * Two colours as CSS, blended at t (0: all a, 1: all b). A CSS blend of the two
 * as the card would write them, not a fixed colour, so palette variables stay
 * live (an alert mode recolours it without the entity changing).
 * @param {string} a @param {string} b @param {number} t
 * @returns {string}
 */
export function blendColours(a, b, t) {
    if (t <= 0) return a;
    if (t >= 1) return b;
    return `color-mix(in srgb, ${a} ${Math.round((1 - t) * 1000) / 10}%, ${b})`;
}

/**
 * The number a `map_range` reads from its entity: the state's (or the
 * attribute's) number, or for an entity that is on or off, 1 while it is
 * active and 0 while it is inactive (so `input: [0, 1]` gives the first value
 * of `output` when off and the second when on). Undefined when there is
 * neither (unavailable, unknown, no such attribute).
 * @param {Record<string, any>} mapRange
 * @param {any} entity
 * @param {(entity: any) => string} [classify] - the card's state classification (its `state_classification` included)
 * @returns {{ value: number, onOff: boolean } | undefined}
 */
export function entityNumber(mapRange, entity, classify) {
    if (!entity) return undefined;
    const raw = mapRange?.attribute ? readAttribute(entity, mapRange.attribute) : entity.state;
    if (raw === null || raw === undefined || raw === '') return undefined;
    if (typeof raw === 'boolean') return { value: raw ? 1 : 0, onOff: true };
    const value = Number(raw);
    if (Number.isFinite(value)) return { value, onOff: false };
    if (typeof raw !== 'string') return undefined;
    // text: on or off by the active states (an attribute's text by the plain list)
    const kind = mapRange?.attribute ? classifyState(raw) : (classify ? classify(entity) : classifyState(raw));
    return kind === 'active' ? { value: 1, onOff: true } : kind === 'inactive' ? { value: 0, onOff: true } : undefined;
}

/**
 * Where a `map_range` with two colours stands: the two colours as CSS and how
 * far between them (0 to 1) the entity's number is.
 * @param {Record<string, any>} mapRange
 * @param {any} entity
 * @param {{ element?: Element | null, classify?: (entity: any) => string }} [options] - classify: the card's state classification, for an on/off entity
 * @returns {{ a: string, b: string, t: number } | undefined} undefined when it cannot resolve, or they are not colours
 */
export function colourMix(mapRange, entity, { element = null, classify } = {}) {
    if (!entity || !Array.isArray(mapRange?.input) || mapRange.input.length !== 2
        || !Array.isArray(mapRange?.output) || mapRange.output.length !== 2) return undefined;
    const [from, to] = mapRange.output;
    if (typeof from !== 'string' || typeof to !== 'string') return undefined;
    const read = entityNumber(mapRange, entity, classify);
    if (!read) return undefined;
    const value = read.value;
    const [inMin, inMax] = mapRange.input.map(Number);
    if (!Number.isFinite(inMin) || !Number.isFinite(inMax)) return undefined;
    const t = linearMap(value, inMin, inMax, 0, 1, true);
    if (interpolateColor(from, to, t, { element }) === null) return undefined;
    return { a: resolveColor(from), b: resolveColor(to), t };
}

/**
 * A `map_range` resolved against an entity's state: two numbers map linearly
 * (clamped unless `clamp: false`), two colours blend.
 * @param {Record<string, any>} mapRange
 * @param {any} entity - the Home Assistant state object, or undefined
 * @param {{ element?: Element | null, classify?: (entity: any) => string }} [options] - classify: the card's state classification, for an on/off entity
 * @returns {number | string | undefined} undefined when it cannot resolve (no entity, no number, a bad range)
 */
export function resolveMapRange(mapRange, entity, { element = null, classify } = {}) {
    if (!entity || !Array.isArray(mapRange?.input) || mapRange.input.length !== 2
        || !Array.isArray(mapRange?.output) || mapRange.output.length !== 2) return undefined;
    const read = entityNumber(mapRange, entity, classify);
    if (!read) return undefined;
    const value = read.value;
    const [inMin, inMax] = mapRange.input.map(Number);
    if (!Number.isFinite(inMin) || !Number.isFinite(inMax)) return undefined;
    const [from, to] = mapRange.output;
    if (typeof from === 'string' && typeof to === 'string') {
        const mix = colourMix(mapRange, entity, { element, classify });
        return mix ? blendColours(mix.a, mix.b, mix.t) : undefined;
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
    return /** @type {string[]} */ ([...new Set(specs.filter((s) => s.mapRange || s.when).map((s) => mapRangeEntity(/** @type {any} */ (s.mapRange ?? s.when), cardEntity)).filter((id) => id !== null))]);
}

/** How long a followed number glides to a new value when `map_range.smooth` is not set, in ms. */
export const DEFAULT_SMOOTH = 300;

/**
 * The specs' current values. A spec that cannot resolve is left out, so the
 * setting's own default applies. `smooth` is the glide time of a number or a
 * colour that follows through `map_range` (0: it steps; templates and `when`
 * step). A colour carries `mix`: its two colours and where it stands between them.
 * @param {DynamicSpec[]} specs
 * @param {(entityId: string) => any} stateOf
 * @param {{ cardEntity?: string | null, element?: Element | null, evaluate?: (template: string) => any, classify?: (entity: any) => string }} [options] - evaluate: runs a template spec
 * @returns {{ path: string[], value: number | string | boolean, smooth: number, mix?: { a: string, b: string, t: number } }[]}
 */
export function dynamicValues(specs, stateOf, { cardEntity = null, element = null, evaluate, classify } = {}) {
    const out = [];
    for (const { path, mapRange, when, template, boolean } of specs) {
        const id = mapRange || when ? mapRangeEntity(/** @type {any} */ (mapRange ?? when), cardEntity) : null;
        const value = template !== undefined ? (boolean ? templateBoolean(evaluate?.(template)) : templateNumber(evaluate?.(template)))
            : id && when ? resolveWhen(when, stateOf(id))
            : id && mapRange ? resolveMapRange(mapRange, stateOf(id), { element, classify }) : undefined;
        if (value === undefined) continue;
        const ms = Number(mapRange?.smooth ?? DEFAULT_SMOOTH);
        // a colour glides along its blend: where it stands between its two colours
        const mix = mapRange && typeof value === 'string' ? colourMix(mapRange, stateOf(/** @type {string} */ (id)), { element, classify }) : undefined;
        const glides = mapRange && (typeof value === 'number' || mix) && Number.isFinite(ms) && ms > 0;
        out.push({ path, value, smooth: glides ? ms : 0, ...(mix ? { mix } : {}) });
    }
    return out;
}

/**
 * A config-shaped patch of values at their paths.
 * @param {{ path: string[], value: any }[]} values
 * @returns {Record<string, any>}
 */
export function patchOf(values) {
    /** @type {Record<string, any>} */
    const patch = {};
    for (const { path, value } of values) {
        let node = patch;
        for (const key of path.slice(0, -1)) node = (node[key] ??= {});
        node[path[path.length - 1]] = value;
    }
    return patch;
}

/**
 * A number on its way from one value to another: eased out, so it settles.
 * @param {number} from @param {number} to @param {number} t - 0 to 1
 * @returns {number}
 */
export function glide(from, to, t) {
    const k = t >= 1 ? 1 : t <= 0 ? 0 : 1 - (1 - t) ** 3;
    return Math.round((from + (to - from) * k) * 10000) / 10000;
}

/**
 * The config-shaped patch of the specs' current values.
 * @param {DynamicSpec[]} specs
 * @param {(entityId: string) => any} stateOf
 * @param {{ cardEntity?: string | null, element?: Element | null, evaluate?: (template: string) => any, classify?: (entity: any) => string }} [options]
 * @returns {Record<string, any>}
 */
export function dynamicPatch(specs, stateOf, options = {}) {
    return patchOf(dynamicValues(specs, stateOf, options));
}
