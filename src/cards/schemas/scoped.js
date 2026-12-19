/**
 * `scoped(when, schema)`: a property that only does something while `when`
 * holds. It adds `x-ui-hints.when` (keeping the property's other hints); every
 * editor hides the field otherwise. The conditions and how their keys are read:
 * src/editor/utils/applies-when.js. Published schemas drop x-ui-hints.
 *
 * @module cards/schemas/scoped
 */

/**
 * @template {Record<string, any>} T
 * @param {any} when - a condition, a list (all), or { any: [...] }
 * @param {T} schema
 * @returns {T}
 */
export const scoped = (when, schema) => ({ ...schema, 'x-ui-hints': { ...schema['x-ui-hints'], when } });

/**
 * Add a condition to a property's `x-ui-hints.when`: it must hold too
 * (a key it already has stays, as a list meaning all of them).
 * @template {Record<string, any>} T
 * @param {any} when
 * @param {T} schema
 * @returns {T}
 */
export const andScoped = (when, schema) => {
    const had = schema['x-ui-hints']?.when;
    return scoped(had ? [when, ...(Array.isArray(had) ? had : [had])] : when, schema);
};
