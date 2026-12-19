/**
 * @fileoverview `x-ui-hints.when`: the one rule for "this field only does
 * something while another setting has a value" (pure, no DOM;
 * tests/editor/applies-when.test.js).
 *
 * A schema property, a background or screen effect parameter spec, or a
 * hand-written editor field declares when it applies; every editor hides it
 * otherwise (the YAML keeps a value it already has):
 *
 * ```js
 * 'x-ui-hints': { when: { key: 'style', in: ['ribbon', 'ladder'] } }
 * 'x-ui-hints': { when: [{ key: 'view', equals: 'floor' }, { key: 'scan', set: true }] }  // all of them
 * 'x-ui-hints': { when: { any: [{ key: 'surface', not_in: ['plane'] }, { key: 'view', equals: 'floor' }] } }
 * ```
 *
 * A condition names one `key` and one test: `equals`, `in`, `not_in` or `set`
 * (`set: true` holds when the key has a value or a default, `set: false` when
 * it has neither). A list means all of them, `{ any: [...] }` one of them.
 * `key` is read next to the field (`border.style` from a field in the same
 * object); each leading `../` goes up one object (`../tick_marks.major.enabled`
 * from `scale.labels.font_size`); a key starting with `/` from the root of
 * the config (`/locked`).
 * The value read is the config's, else that key's schema default.
 *
 * @module editor/utils/applies-when
 */

/** The tests a condition can make. */
export const WHEN_TESTS = Object.freeze(['equals', 'in', 'not_in', 'set']);

/**
 * @typedef {{ key: string, equals?: any, in?: any[], not_in?: any[], set?: boolean }} WhenCondition
 * @typedef {WhenCondition | { any: readonly any[] } | readonly any[]} When
 */

/**
 * Whether `when` holds.
 * @param {When | undefined | null} when
 * @param {(key: string) => unknown} valueOf - the value of a condition's key (config, else default)
 * @returns {boolean} true when there is no `when`
 */
export function whenHolds(when, valueOf) {
    if (!when) return true;
    if (Array.isArray(when)) return when.every((w) => whenHolds(w, valueOf));
    if ('any' in when) return (when.any ?? []).some((w) => whenHolds(w, valueOf));
    const c = /** @type {WhenCondition} */ (when);
    const value = valueOf(c.key);
    if ('equals' in c) return value === c.equals;
    if ('in' in c) return (c.in ?? []).includes(value);
    if ('not_in' in c) return !(c.not_in ?? []).includes(value);
    if ('set' in c) return (value !== undefined && value !== null && value !== '') === !!c.set;
    return true;
}

/**
 * The config path a condition's key names, from the field at `path`.
 * @param {string} key - `border.style`; `../tick_marks.major.enabled` from the parent object; `/locked` from the root
 * @param {string} path - the field's own path (`style.border.width`)
 * @returns {string}
 */
export function whenKeyPath(key, path) {
    if (key.startsWith('/')) return key.slice(1);
    const parts = path.split('.').slice(0, -1);
    let rest = key;
    while (rest.startsWith('../')) { parts.pop(); rest = rest.slice(3); }
    return [...parts, rest].join('.');
}

/**
 * Whether the field at `path` applies, for an editor that reads config paths.
 * @param {When | undefined | null} when - the field's `x-ui-hints.when`
 * @param {string} path - the field's config path
 * @param {(path: string) => unknown} read - a config path's value, else its schema default
 * @returns {boolean}
 */
export function appliesAt(when, path, read) {
    return whenHolds(when, (key) => read(whenKeyPath(key, path)));
}

/**
 * Problems with a `when` against the properties next to the field (for the
 * guard test): unknown tests, keys that name no property, values outside an enum.
 * @param {any} when
 * @param {(key: string) => any} propertyOf - the schema of a condition's key, or undefined
 * @returns {string[]}
 */
export function whenIssues(when, propertyOf) {
    if (Array.isArray(when)) return when.flatMap((w) => whenIssues(w, propertyOf));
    if (!when || typeof when !== 'object') return [`not a condition: ${JSON.stringify(when)}`];
    if ('any' in when) {
        return Array.isArray(when.any) && when.any.length ? when.any.flatMap((/** @type {any} */ w) => whenIssues(w, propertyOf)) : ['any: needs a list'];
    }
    const tests = WHEN_TESTS.filter((t) => t in when);
    const extra = Object.keys(when).filter((k) => k !== 'key' && !WHEN_TESTS.includes(k));
    /** @type {string[]} */
    const issues = [];
    if (typeof when.key !== 'string' || !when.key) issues.push('no key');
    if (tests.length !== 1) issues.push(`needs exactly one of ${WHEN_TESTS.join(', ')}`);
    if (extra.length) issues.push(`unknown: ${extra.join(', ')}`);
    if (issues.length) return issues;
    const prop = propertyOf(when.key);
    if (!prop) return [`key "${when.key}" names no property`];
    const values = /** @type {any[]} */ ('equals' in when ? [when.equals] : (when.in ?? when.not_in ?? []));
    if (('in' in when || 'not_in' in when) && !Array.isArray(when.in ?? when.not_in)) return ['in / not_in: needs a list'];
    const allowed = enumOf(prop);
    if (allowed && !('set' in when)) {
        const bad = values.filter((v) => !allowed.includes(v));
        if (bad.length) issues.push(`"${when.key}" has no value ${bad.map((v) => JSON.stringify(v)).join(', ')}`);
    }
    return issues;
}

/**
 * The values a property allows, when it is a closed list.
 * @param {any} prop
 * @returns {any[] | null}
 */
function enumOf(prop) {
    if (Array.isArray(prop?.enum)) return prop.enum;
    if (prop?.type === 'boolean') return [true, false];
    if ('const' in (prop ?? {})) return [prop.const];
    const alts = prop?.oneOf ?? prop?.anyOf;
    if (Array.isArray(alts)) {
        const lists = alts.map(enumOf);
        return lists.every(Boolean) ? lists.flat() : null;
    }
    return null;
}

/**
 * A property's default next to its siblings: `x-ui-hints.default_by`
 * (`{ key, values }`: the default follows another key, as a fill effect's
 * type follows its preset), else the schema `default`.
 * @param {any} prop
 * @param {(key: string) => unknown} siblingValue - a sibling's value as configured
 * @returns {unknown}
 */
export function defaultFor(prop, siblingValue) {
    const by = prop?.['x-ui-hints']?.default_by;
    if (by) {
        const v = by.values?.[/** @type {any} */ (siblingValue(by.key))];
        if (v !== undefined) return v;
    }
    return prop?.default;
}

/**
 * Whether the field at `path` applies, checking the `when` of every object on
 * the way to it too (a `when` on `size` also hides `size.width`).
 * @param {string} path - `style.gauge.indicator.size.width`
 * @param {(path: string, onTheWay?: boolean) => any} schemaOf - the schema at a config path
 *   (`onTheWay`: an object above the field, not a field; tests that record field lookups skip these)
 * @param {(path: string) => unknown} read - a config path's value, else its schema default
 * @returns {boolean}
 */
export function appliesAlong(path, schemaOf, read) {
    const parts = path.split('.');
    for (let i = 1; i <= parts.length; i++) {
        const at = parts.slice(0, i).join('.');
        const when = schemaOf(at, i < parts.length)?.['x-ui-hints']?.when;
        if (when && !appliesAt(when, at, read)) return false;
    }
    return true;
}
