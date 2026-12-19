/**
 * Dynamic values in the card schemas: every number setting a card's config
 * takes may also be written as `{ map_range: { entity, attribute, input,
 * output, clamp } }` and then follows the entity (the runtime:
 * src/core/bindings/dynamic-values.js; the card lifts it out of its config and
 * applies the mapped value as a patch).
 *
 * `withDynamicValues(schema)` widens a card schema to say so: a number property
 * keeps everything it has (type, limits, hints) and gains "or an object holding
 * map_range". Nothing else changes, so every config that validated still does.
 * The walk leaves alone what the runtime leaves alone (the same list as
 * SKIP_KEYS there): animations, background animations, a shape texture's
 * config, rules, data sources, other cards' configs, actions, and lists.
 *
 * @module cards/schemas/dynamic-values-schema
 */
import { COLOR_VALUE_PATTERN, FILL_VALUE_PATTERN } from '../../core/themes/color-syntax.js';

/** The value of `map_range` on a card setting. */
export const mapRangeValueSchema = {
    type: 'object',
    description: 'The setting follows an entity: its number (or the attribute\'s) is mapped from input onto output.',
    required: ['input', 'output'],
    additionalProperties: false,
    properties: {
        entity: { type: 'string', description: 'The entity to follow. Default: the card\'s own entity.' },
        attribute: { type: 'string', description: 'Follow this attribute instead of the state.' },
        input: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'number' }, description: 'The range the entity\'s number moves over: [low, high].' },
        output: { type: 'array', minItems: 2, maxItems: 2, items: { type: ['number', 'string'] }, description: 'The setting\'s value at each end: [low, high]. Two numbers are mapped in between; two colours are blended.' },
        clamp: { type: 'boolean', default: true, description: 'Hold the value at the ends of output when the number leaves input. false lets it run on.' }
    }
};

/** Parts of a config that are not this card's own settings, or resolve map_range themselves (as in dynamic-values.js) */
const SKIP_KEYS = new Set(['animations', 'background_animation', 'rules', 'data_sources', 'sources', 'card', 'cards', 'symbiont', 'msd', 'variables', 'custom_presets', 'triggers_update']);

const NUMBER = new Set(['number', 'integer']);

/**
 * Whether a property is a plain number setting: typed, a number among its
 * types, no object form of its own and no alternatives.
 * @param {any} prop
 */
function isNumberSetting(prop) {
    if (!prop || typeof prop !== 'object' || prop.oneOf || prop.anyOf || prop.allOf || prop.properties || prop.deprecated) return false;
    const types = typesOf(prop);
    return types.some((t) => NUMBER.has(t)) && !types.includes('object') && !types.includes('array');
}

/**
 * A plain colour setting (one colour string).
 * @param {any} prop
 */
function isColourSetting(prop) {
    if (!prop || typeof prop !== 'object' || prop.oneOf || prop.anyOf || prop.allOf || prop.properties || prop.deprecated) return false;
    return prop.type === 'string' && (prop.pattern === COLOR_VALUE_PATTERN || prop.pattern === FILL_VALUE_PATTERN);
}

/**
 * The same property, also accepting `{ map_range: {...} }`.
 * @param {any} prop
 */
function widened(prop) {
    return {
        ...prop,
        type: [...typesOf(prop), 'object'],
        properties: { map_range: mapRangeValueSchema },
        additionalProperties: false,
        // marked, so an editor field gets the setting as it was (withoutDynamicBranch)
        'x-ui-hints': { ...prop['x-ui-hints'], dynamic: true }
    };
}

/** @param {any} node @returns {string[]} */
function typesOf(node) {
    return node?.type === undefined ? [] : Array.isArray(node.type) ? node.type : [node.type];
}

/**
 * The alternative added to a setting written as alternatives (a number or a
 * CSS length: `oneOf` / `anyOf`). Marked, so the editors' field helper leaves it
 * out of its list of choices (`withoutDynamicBranch`).
 */
const DYNAMIC_BRANCH = {
    type: 'object',
    title: 'Follows an entity',
    // 'branch', not true: true marks a widened setting (its own type plus this form)
    'x-ui-hints': { dynamic: 'branch' },
    properties: { map_range: mapRangeValueSchema },
    additionalProperties: false
};

/**
 * The published form of the "follows an entity" value (scripts/lib/schema-publish.js
 * shares it once): a widened number setting is published as its own schema or this.
 */
export const dynamicValueSchema = {
    type: 'object',
    title: 'Follows an entity',
    properties: { map_range: mapRangeValueSchema },
    additionalProperties: false
};

/**
 * Whether a property is alternatives with a number among them and no open object form.
 * @param {any} prop
 * @returns {'oneOf' | 'anyOf' | null}
 */
function numberAlternatives(prop) {
    if (!prop || typeof prop !== 'object' || prop.properties || prop.allOf || prop.deprecated) return null;
    const key = Array.isArray(prop.oneOf) ? 'oneOf' : Array.isArray(prop.anyOf) ? 'anyOf' : null;
    if (!key || prop.type !== undefined) return null;
    const branches = prop[key];
    if (!branches.every((/** @type {any} */ b) => b && typeof b === 'object' && b.type !== undefined && !b.oneOf && !b.anyOf)) return null;
    if (branches.some((/** @type {any} */ b) => typesOf(b).includes('array'))) return null;
    // an object form of its own (a width per side) must be closed: an open one (a
    // state map) would match { map_range } too, and then two alternatives match
    if (branches.some((/** @type {any} */ b) => typesOf(b).includes('object') && b.additionalProperties !== false)) return null;
    return branches.some((/** @type {any} */ b) => typesOf(b).some((t) => NUMBER.has(t)) || isColourSetting(b)) ? key : null;
}

/**
 * A setting that is a number or an open object of its own (a border width per
 * side, a padding per side): `map_range` becomes a known key of that object
 * form. No alternative is added: `{ map_range }` already matches the open
 * object, and a second matching alternative would break a `oneOf`.
 * @param {any} prop
 * @returns {any | null} the widened property, or null when it is not that shape
 */
function withMapRangeInObjectForm(prop) {
    if (!prop || typeof prop !== 'object' || prop.properties || prop.allOf || prop.deprecated || prop.type !== undefined) return null;
    const key = Array.isArray(prop.oneOf) ? 'oneOf' : Array.isArray(prop.anyOf) ? 'anyOf' : null;
    if (!key) return null;
    const branches = prop[key];
    if (!branches.some((/** @type {any} */ b) => typesOf(b).some((t) => NUMBER.has(t)) || isColourSetting(b))) return null;
    const objects = branches.filter((/** @type {any} */ b) => typesOf(b).includes('object'));
    if (objects.length !== 1) return null;
    const form = objects[0];
    if (!form.properties || form.properties.map_range || form.additionalProperties === false || (typeof form.additionalProperties === 'object' && !isColourSetting(form.additionalProperties))) return null;
    // a colour per state: each state's colour can follow an entity too
    const perState = (/** @type {any} */ v) => (isColourSetting(v) ? widened(v) : v);
    const properties = { ...Object.fromEntries(Object.entries(form.properties).map(([k, v]) => [k, perState(v)])), map_range: mapRangeValueSchema };
    const widenedForm = { ...form, properties };
    if (isColourSetting(form.additionalProperties)) widenedForm.additionalProperties = widened(form.additionalProperties);
    return { ...prop, [key]: branches.map((/** @type {any} */ b) => (b === form ? widenedForm : b)) };
}

/**
 * A schema as an editor field sees it: without the "follows an entity"
 * alternative (the link control offers that, not the list of choices).
 * @param {any} schema
 * @returns {any}
 */
export function withoutDynamicBranch(schema) {
    // a widened number setting: its own type again, without the map_range object form
    if (schema?.['x-ui-hints']?.dynamic === true && schema.properties?.map_range) {
        const { properties: _p, additionalProperties: _a, ...rest } = schema;
        const types = typesOf(schema).filter((t) => t !== 'object');
        const { dynamic: _d, ...hints } = schema['x-ui-hints'];
        const out = { ...rest, type: types.length === 1 ? types[0] : types };
        if (Object.keys(hints).length) out['x-ui-hints'] = hints;
        else delete out['x-ui-hints'];
        return out;
    }
    for (const key of ['oneOf', 'anyOf']) {
        const branches = schema?.[key];
        if (Array.isArray(branches) && branches.some((b) => b?.['x-ui-hints']?.dynamic)) {
            return { ...schema, [key]: branches.filter((b) => !b?.['x-ui-hints']?.dynamic) };
        }
        // a per-side object form that took map_range as one more key
        if (Array.isArray(branches) && branches.some((b) => b?.properties?.map_range === mapRangeValueSchema)) {
            return { ...schema, [key]: branches.map((b) => {
                if (b?.properties?.map_range !== mapRangeValueSchema) return b;
                const { map_range: _m, ...rest } = b.properties;
                // and each state's colour as it was
                const properties = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, withoutDynamicBranch(v)]));
                const plain = { ...b, properties };
                if (b.additionalProperties && typeof b.additionalProperties === 'object') plain.additionalProperties = withoutDynamicBranch(b.additionalProperties);
                return plain;
            }) };
        }
    }
    return schema;
}

/**
 * Whether a setting (as a card schema has it after withDynamicValues) takes the
 * `{ map_range }` form.
 * @param {any} schema
 * @returns {boolean}
 */
export function takesMapRange(schema) {
    if (!schema || typeof schema !== 'object') return false;
    if (schema['x-ui-hints']?.dynamic === true && schema.properties?.map_range) return true;
    const branches = schema.oneOf ?? schema.anyOf;
    return Array.isArray(branches) && branches.some((/** @type {any} */ b) => b?.['x-ui-hints']?.dynamic === 'branch' || b?.properties?.map_range === mapRangeValueSchema);
}

/**
 * What a setting that takes `{ map_range }` maps onto: numbers or colours.
 * @param {any} schema
 * @returns {'number' | 'color'}
 */
export function followKind(schema) {
    const plain = withoutDynamicBranch(schema);
    if (isColourSetting(plain) || plain?.['x-ui-hints']?.widget === 'lcards-color-picker') return 'color';
    const branches = plain?.oneOf ?? plain?.anyOf;
    if (Array.isArray(branches) && branches.some(isColourSetting) && !branches.some((/** @type {any} */ b) => typesOf(b).some((t) => NUMBER.has(t)))) return 'color';
    return 'number';
}

/**
 * A card schema whose number settings also accept `{ map_range }`. Returns new
 * objects along the way (shared sub-schemas are not changed).
 * @template T
 * @param {T} schema
 * @returns {T}
 */
export function withDynamicValues(schema) {
    /** @param {any} node @param {string | null} parentKey */
    const walk = (node, parentKey) => {
        if (!node || typeof node !== 'object' || Array.isArray(node)) return node;
        let out = node;
        const set = (/** @type {string} */ k, /** @type {any} */ v) => { if (v !== node[k]) { if (out === node) out = { ...node }; out[k] = v; } };
        if (node.properties && typeof node.properties === 'object') {
            /** @type {Record<string, any>} */
            const props = {};
            let changed = false;
            for (const [key, prop] of Object.entries(node.properties)) {
                // style.card is the card's own surface; any other `card` is an embedded card's config
                const ownSurface = key === 'card' && parentKey === 'style';
                const skip = (SKIP_KEYS.has(key) && !ownSurface) || key.endsWith('_action') || (key === 'config' && parentKey === 'shape_texture');
                const alternatives = skip ? null : numberAlternatives(prop);
                const next = skip ? prop
                    : (isNumberSetting(prop) || isColourSetting(prop)) ? widened(prop)
                    : alternatives ? { ...prop, [alternatives]: [...prop[alternatives], DYNAMIC_BRANCH] }
                    : (withMapRangeInObjectForm(prop) ?? walk(prop, key));
                props[key] = next;
                if (next !== prop) changed = true;
            }
            if (changed) set('properties', props);
        }
        // a map of named parts (text fields, zones): each part's settings
        if (node.additionalProperties && typeof node.additionalProperties === 'object') {
            set('additionalProperties', walk(node.additionalProperties, parentKey));
        }
        return out;
    };
    return walk(schema, null);
}
