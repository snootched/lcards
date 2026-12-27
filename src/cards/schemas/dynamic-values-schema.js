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
 * core/bindings/dynamic-skip.js): animations, background animations, a shape texture's
 * config, rules, data sources, other cards' configs, actions, and lists.
 *
 * @module cards/schemas/dynamic-values-schema
 */
import { skipsDynamicValues, followsWhen } from '../../core/bindings/dynamic-skip.js';
import { COLOR_VALUE_PATTERN, FILL_VALUE_PATTERN } from '../../core/themes/color-syntax.js';

/**
 * The value of `map_range` on a card setting: the one shape for a value that follows an
 * entity, on every card and Astrometrics (core/bindings/follow-value.js; the user,
 * 2026-12-21). A value per state, then the range, then `default`.
 */
export const mapRangeValueSchema = {
    type: 'object',
    description: 'The setting follows an entity (or a console key): a value per state (the state colour words), else its number (or the attribute\'s) mapped from input onto output, else default.',
    properties: {
        entity: { type: 'string', description: 'The entity to follow. Default: the card\'s own entity.' },
        key: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', description: 'Follow a console key in place of an entity: a number is used as it is, true and false read as on and off, text as a state. Not together with entity.' },
        console: { type: 'string', pattern: '^[a-z0-9_-]{1,32}$', description: 'With key: the console the key belongs to. Default: the card\'s own console.' },
        attribute: { type: 'string', description: 'Follow this attribute instead of the state. brightness_pct reads a light\'s brightness as 0 to 100 (0 while it is off).' },
        input: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'number' }, description: 'The range the entity\'s number moves over: [low, high]. Default: the entity\'s min and max attributes, else 0 to 100.' },
        output: { type: 'array', minItems: 2, maxItems: 2, items: { type: ['number', 'string'] }, description: 'The setting\'s value at each end: [low, high]. Two numbers are mapped in between; two colours are blended. Left out: the entity\'s number as it is, or for a colour the entity\'s own colour (a light\'s rgb_color attribute).' },
        clamp: { type: 'boolean', default: true, description: 'Hold the value at the ends of output when the number leaves input. false lets it run on.' },
        smooth: { type: 'number', minimum: 0, default: 300, description: 'The value glides to its new one over this many ms (a colour along its blend). 0 steps.' },
        default: { type: ['number', 'string'], description: 'The value while nothing else gives one: no state matches, and the entity has no number (unavailable, a light that is off has no brightness).' }
    },
    // a value per state: a state ("playing"), active / inactive / unavailable, zero, non_zero,
    // or a range ("above:80", "below:20", "between:20:80"), as the state colours have them
    additionalProperties: { type: ['number', 'string'], description: 'The setting\'s value in a state ("playing", "heat", active, inactive, unavailable, zero, non_zero) or a range ("above:80", "below:20", "between:20:80").' }
};

/** The value of `when` on an on/off setting. */
export const whenValueSchema = {
    type: 'object',
    description: 'The setting is on while the entity (or the console key) meets every comparison given here.',
    additionalProperties: false,
    minProperties: 1,
    properties: {
        entity: { type: 'string', description: 'The entity to follow. Default: the card\'s own entity.' },
        key: { type: 'string', pattern: '^[a-z0-9_.-]{1,64}$', description: 'Compare a console key in place of an entity: true and false read as on and off. Not together with entity.' },
        console: { type: 'string', pattern: '^[a-z0-9_-]{1,32}$', description: 'With key: the console the key belongs to. Default: the card\'s own console.' },
        default: { type: 'boolean', description: 'On or off while nothing can be compared: the entity is missing, or the console key has no value yet. A console key with no value and no default is off.' },
        attribute: { type: 'string', description: 'Compare this attribute instead of the state. brightness_pct reads a light\'s brightness as 0 to 100 (0 while it is off).' },
        state: { type: ['string', 'number', 'boolean'], description: 'On while the state is this text (true and false are read as on and off).' },
        not_state: { type: ['string', 'number', 'boolean'], description: 'On while the state is not this text.' },
        above: { type: 'number', description: 'On while the number is above this.' },
        at_least: { type: 'number', description: 'On while the number is this or more.' },
        below: { type: 'number', description: 'On while the number is below this.' },
        at_most: { type: 'number', description: 'On while the number is this or less.' }
    }
};

/**
 * What `when` takes: one condition, or a list of them (on while every one holds, each on an
 * entity or a console key of its own; settled 2026-12-27).
 */
export const whenFormSchema = {
    description: 'One condition, or a list of conditions: the setting is on while every one of them holds.',
    anyOf: [whenValueSchema, { type: 'array', minItems: 1, items: whenValueSchema, description: 'On while every condition in the list holds, each on its own entity or console key.' }]
};

/** The published form of "on while a condition holds" (scripts/lib/schema-publish.js). */
export const whenSettingSchema = { type: 'object', title: 'Follows an entity', properties: { when: whenFormSchema }, required: ['when'], additionalProperties: false };
/** The same for a setting that follows one entity only (the astrometrics card's warp): no list. */
export const whenOneSettingSchema = { type: 'object', title: 'Follows an entity', properties: { when: whenValueSchema }, required: ['when'], additionalProperties: false };

/**
 * An on/off setting that also accepts `{ when: {...} }` and a JavaScript template.
 * @param {any} prop
 */
function widenedBoolean(prop) {
    return {
        ...prop,
        type: ['boolean', 'string', 'object'],
        pattern: TEMPLATE_PATTERN,
        properties: { when: whenFormSchema },
        additionalProperties: false,
        'x-ui-hints': { ...prop['x-ui-hints'], dynamic: true, template: true }
    };
}

/**
 * A plain on/off setting.
 * @param {any} prop
 */
function isBooleanSetting(prop) {
    return !!prop && typeof prop === 'object' && prop.type === 'boolean' && !prop.oneOf && !prop.anyOf && !prop.allOf && !prop.properties && !prop.deprecated;
}

/** Parts of a config that are not this card's own settings, or resolve map_range themselves (as in dynamic-values.js) */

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
    const types = typesOf(prop);
    // a number-only setting also takes a JavaScript template (a string that is one)
    const template = types.some((t) => NUMBER.has(t)) && !types.includes('string') && prop.pattern === undefined;
    return {
        ...prop,
        type: [...types, ...(template ? ['string'] : []), 'object'],
        ...(template ? { pattern: TEMPLATE_PATTERN } : {}),
        properties: { map_range: mapRangeValueSchema },
        additionalProperties: false,
        // marked, so an editor field gets the setting as it was (withoutDynamicBranch)
        'x-ui-hints': { ...prop['x-ui-hints'], dynamic: true, ...(template ? { template: true } : {}) }
    };
}

/**
 * A text setting that also accepts `{ map_range: {...} }`: a value per state of an entity or a
 * console key, else `default` (a chart's `graph_span` on the key a span control writes). Written
 * by hand on the few text settings that follow; marked `dynamic: 'text'`, so the walk leaves it as
 * it is and the editors show the plain text field (the link control maps numbers and colours).
 * @param {any} prop - a string property
 * @returns {any}
 */
export function followsText(prop) {
    return {
        ...prop,
        type: [...typesOf(prop), 'object'],
        properties: { map_range: mapRangeValueSchema },
        additionalProperties: false,
        'x-ui-hints': { ...prop['x-ui-hints'], dynamic: 'text' }
    };
}

/** @param {any} prop @returns {boolean} a text setting widened by followsText */
function isFollowedText(prop) {
    return prop?.['x-ui-hints']?.dynamic === 'text' && !!prop.properties?.map_range;
}

/** A string that is one whole JavaScript template. */
export const TEMPLATE_PATTERN = '^\\s*\\[\\[\\[[\\s\\S]*\\]\\]\\]\\s*$';

/** The published form of "a JavaScript template" (scripts/lib/schema-publish.js). */
export const templateValueSchema = { type: 'string', title: 'A JavaScript template', pattern: TEMPLATE_PATTERN };

/** The alternative added to a setting written as alternatives, none of them a string. */
const TEMPLATE_BRANCH = { ...templateValueSchema, 'x-ui-hints': { dynamic: 'branch' } };

/**
 * Alternatives plus the template string, when a number is among them and no string is.
 * @param {any[]} branches
 * @returns {any[]}
 */
function withTemplateBranch(branches) {
    const number = branches.some((b) => typesOf(b).some((t) => NUMBER.has(t)));
    const string = branches.some((b) => typesOf(b).includes('string'));
    return number && !string ? [...branches, TEMPLATE_BRANCH] : branches;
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
    return { ...prop, [key]: withTemplateBranch(branches.map((/** @type {any} */ b) => (b === form ? widenedForm : b))) };
}

/**
 * A schema as an editor field sees it: without the "follows an entity"
 * alternative (the link control offers that, not the list of choices).
 * @param {any} schema
 * @returns {any}
 */
export function withoutDynamicBranch(schema) {
    // a widened number setting: its own type again, without the map_range object form
    if (isFollowedText(schema) || (schema?.['x-ui-hints']?.dynamic === true && (schema.properties?.map_range || schema.properties?.when === whenFormSchema))) {
        const { properties: _p, additionalProperties: _a, ...rest } = schema;
        const template = schema['x-ui-hints'].template === true;
        const types = typesOf(schema).filter((t) => t !== 'object' && !(template && t === 'string'));
        const { dynamic: _d, template: _t, ...hints } = schema['x-ui-hints'];
        const out = { ...rest, type: types.length === 1 ? types[0] : types };
        if (template) delete out.pattern;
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
            return { ...schema, [key]: branches.filter((b) => !b?.['x-ui-hints']?.dynamic).map((b) => {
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
 * Whether an on/off setting (after withDynamicValues) takes `{ when }`.
 * @param {any} schema
 * @returns {boolean}
 */
export function takesWhen(schema) {
    return !!schema && typeof schema === 'object' && schema['x-ui-hints']?.dynamic === true && schema.properties?.when === whenFormSchema;
}

/**
 * Whether a setting (after withDynamicValues) takes a JavaScript template as a
 * dynamic value: a number that can follow, or an on/off setting that can (what
 * the card lifts: isFollowedNumber, isFollowedBoolean).
 * @param {any} schema
 * @returns {boolean}
 */
export function takesTemplate(schema) {
    return takesWhen(schema) || (takesMapRange(schema) && followKind(schema) === 'number');
}

/**
 * What a setting that takes `{ map_range }` maps onto: numbers or colours.
 * @param {any} schema
 * @returns {'number' | 'color' | 'boolean'}
 */
export function followKind(schema) {
    if (takesWhen(schema)) return 'boolean';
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
    /** @param {any} node @param {string | null} parentKey @param {string[]} path */
    const walk = (node, parentKey, path) => {
        if (!node || typeof node !== 'object' || Array.isArray(node)) return node;
        let out = node;
        const set = (/** @type {string} */ k, /** @type {any} */ v) => { if (v !== node[k]) { if (out === node) out = { ...node }; out[k] = v; } };
        if (node.properties && typeof node.properties === 'object') {
            /** @type {Record<string, any>} */
            const props = {};
            let changed = false;
            for (const [key, prop] of Object.entries(node.properties)) {
                const skip = skipsDynamicValues(key, parentKey);
                const alternatives = skip ? null : numberAlternatives(prop);
                const next = (skip || isFollowedText(prop)) ? prop
                    : (isNumberSetting(prop) || isColourSetting(prop)) ? widened(prop)
                    : alternatives ? { ...prop, [alternatives]: [...withTemplateBranch(prop[alternatives]), DYNAMIC_BRANCH] }
                    : isBooleanSetting(prop) ? (followsWhen([...path, key]) ? widenedBoolean(prop) : prop)
                    : (withMapRangeInObjectForm(prop) ?? walk(prop, key, [...path, key]));
                props[key] = next;
                if (next !== prop) changed = true;
            }
            if (changed) set('properties', props);
        }
        // a map of named parts (text fields, zones): each part's settings
        if (node.additionalProperties && typeof node.additionalProperties === 'object') {
            set('additionalProperties', walk(node.additionalProperties, parentKey, [...path, '*']));
        }
        return out;
    };
    return walk(schema, null, []);
}

/**
 * The schema of the setting at a config path (through properties, named parts
 * and alternatives), or null.
 * @param {any} schema @param {string[]} path
 * @returns {any}
 */
export function settingAt(schema, path) {
    let node = schema;
    for (const key of path) {
        if (!node || typeof node !== 'object') return null;
        const forms = [node, ...(node.oneOf ?? []), ...(node.anyOf ?? [])];
        const next = forms.map((f) => f?.properties?.[key]).find((v) => v)
            ?? forms.map((f) => f?.additionalProperties).find((v) => v && typeof v === 'object');
        if (!next) return null;
        node = next;
    }
    return node;
}

/**
 * Whether the setting at a path is a number that can follow (so a JavaScript
 * template written on it is a dynamic value).
 * @param {any} schema - a card schema after withDynamicValues @param {string[]} path
 * @returns {boolean}
 */
export function isFollowedNumber(schema, path) {
    const node = settingAt(schema, path);
    return !takesWhen(node) && takesTemplate(node);
}

/**
 * Whether the setting at a path is an on/off setting that can follow (`{ when }`
 * or a JavaScript template on it is a dynamic value).
 * @param {any} schema - a card schema after withDynamicValues @param {string[]} path
 * @returns {boolean}
 */
export function isFollowedBoolean(schema, path) {
    return takesWhen(settingAt(schema, path));
}

/** Published once (scripts/lib/schema-publish.js): what a followed number takes besides its own value. */
export const numberFollowsSchema = { anyOf: [dynamicValueSchema, templateValueSchema] };
/** Published once: what a followed on/off setting takes besides true and false. */
export const onOffFollowsSchema = { anyOf: [whenSettingSchema, templateValueSchema] };
