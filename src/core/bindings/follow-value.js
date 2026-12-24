/**
 * @fileoverview The one resolver for a setting that follows an entity (pure, no DOM
 * beyond colour resolution; tests/core/follow-value.test.js).
 *
 * Every card and Astrometrics read a followed value through this, in the shape the
 * editors write, `{ map_range: { ... } }`, whose keys are (the user, 2026-12-21,
 * reports/astro-follow-parity/plan.md):
 *
 *   entity, attribute       what to read (attribute `brightness_pct`: a light's brightness 0 to 100)
 *   key, console            or a console key in place of an entity (ConsoleStateService): the caller
 *                           hands its value over as consoleEntity(value)
 *   input: [low, high]      the entity's range; left out, its `min` / `max` attributes, else 0 to 100
 *   output: [low, high]     the setting's range: two numbers map, two colours blend; left out, the
 *                           entity's number as it is, or its colour (a light's `rgb_color`)
 *   clamp                   false lets a value outside input run past the ends of output
 *   smooth                  glide time, ms (read by the caller)
 *   default                 the value while nothing else gives one
 *   <state>: value          a value per state, matched first, in the state colours' order:
 *                           the state (or the attribute's value), zero, above:N / below:N /
 *                           between:A:B, non_zero, active / inactive / unavailable
 *
 * Order: a matching state key, then the range, then `default`. An entity that is on or
 * off (a switch, a door, a player) stands at the low end of the range while inactive and
 * at the high end while active.
 *
 * Astrometrics' flat form (`{ entity, input, output, ..., <state>: value }`, released in
 * 2026.11) has the same keys without the wrapper; it is read the same way.
 *
 * @module core/bindings/follow-value
 */
import { stateKeyFor } from '../../utils/state-color-resolver.js';
import { classifyState } from '../../utils/entity-states.js';
import { readAttribute } from '../../utils/entity-attribute.js';
import { isColorValue } from '../themes/color-syntax.js';
import { resolveColor, interpolateColor } from '../themes/resolve-color.js';

/** The keys of a followed value that are not states */
export const FOLLOW_WORDS = /** @type {const} */ (['entity', 'entity_id', 'key', 'console', 'attribute', 'input', 'output', 'clamp', 'smooth', 'default']);

/**
 * True when a followed value (or a `when`) reads a console key, not an entity.
 * @param {Record<string, any> | null | undefined} spec
 * @returns {boolean}
 */
export function followsKey(spec) {
    return typeof spec?.key === 'string' && spec.key !== '';
}

/**
 * A console value in the shape of an entity state, so the one resolver reads both:
 * a boolean is `on` or `off` (the state words `active` and `inactive` work), a number
 * is itself, a string is a state. No value (undefined or null) is no entity.
 * @param {any} value
 * @returns {{ state: string, attributes: Record<string, any> } | undefined}
 */
export function consoleEntity(value) {
    if (value === undefined || value === null) return undefined;
    if (typeof value === 'boolean') return { state: value ? 'on' : 'off', attributes: {} };
    if (typeof value === 'number') return Number.isFinite(value) ? { state: String(value), attributes: {} } : undefined;
    return typeof value === 'string' ? { state: value, attributes: {} } : undefined;
}

/**
 * The value-per-state keys of a followed value: every key that is not one of FOLLOW_WORDS.
 * @param {Record<string, any> | null | undefined} spec
 * @returns {Record<string, any>}
 */
export function followStates(spec) {
    /** @type {Record<string, any>} */
    const out = {};
    for (const [k, v] of Object.entries(spec ?? {})) {
        if (!(/** @type {readonly string[]} */ (FOLLOW_WORDS)).includes(k) && v !== undefined && v !== null) out[k] = v;
    }
    return out;
}

/** @param {any} v @returns {[number, number] | null} */
function numberPair(v) {
    if (!Array.isArray(v) || v.length < 2) return null;
    const a = Number(v[0]), b = Number(v[1]);
    return Number.isFinite(a) && Number.isFinite(b) ? [a, b] : null;
}

/**
 * The entity's range: the value's own `input`, else the entity's `min` and `max` (an
 * input_number), else 0 to 100.
 * @param {Record<string, any> | null | undefined} spec
 * @param {Record<string, any>} [attributes]
 * @returns {[number, number]}
 */
export function followInput(spec, attributes = {}) {
    const own = numberPair(spec?.input);
    if (own) return own;
    const min = Number(attributes?.min), max = Number(attributes?.max);
    return Number.isFinite(min) && Number.isFinite(max) && min !== max ? [min, max] : [0, 100];
}

/**
 * A colour an entity gives as it is: text that is a colour, or [r, g, b].
 * @param {any} v
 * @returns {string | null}
 */
export function colourOf(v) {
    if (Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every((x) => Number.isFinite(Number(x)))) return `rgb(${v.slice(0, 3).map(Number).join(', ')})`;
    return typeof v === 'string' && v.trim() !== '' && isColorValue(v.trim()) ? v.trim() : null;
}

/**
 * Two colours mixed, `t` of the way from `a` to `b`, as CSS (CSS variables stay live).
 * @param {string} a
 * @param {string} b
 * @param {number} t
 * @returns {string}
 */
export function blendColours(a, b, t) {
    if (t <= 0) return a;
    if (t >= 1) return b;
    return `color-mix(in srgb, ${a} ${Math.round((1 - t) * 1000) / 10}%, ${b})`;
}

/**
 * @typedef {Object} FollowOptions
 * @property {string | null} [classified] - the entity's class (active / inactive / unavailable), as the card classifies it
 * @property {(entity: any) => string} [classify] - or a function that gives it (a card's state_classification)
 * @property {Element | null} [element] - where CSS variables resolve, for colour checks
 * @property {boolean} [colour] - the setting is a colour (else told by a colour `default`, state value or output)
 * @property {boolean} [concrete] - colours as concrete values (#rrggbb / rgba()) for canvas, SVG attributes and
 *   anime.js: a blend is computed, not `color-mix()`, and CSS variables are read now
 */

/**
 * What a followed value gives now.
 * @param {Record<string, any> | null | undefined} spec - the keys inside `map_range` (or Astrometrics' flat form)
 * @param {any} entity - the Home Assistant state object, or undefined
 * @param {FollowOptions} [options]
 * @returns {{ value: number | string, mix?: { a: string, b: string, t: number } } | undefined} undefined: nothing
 *   gives a value, so the setting keeps its own default
 */
export function resolveFollow(spec, entity, { classified, classify, element = null, colour, concrete = false } = {}) {
    const out = resolveFollowRaw(spec, entity, { classified, classify, element, colour, concrete });
    if (!out || !concrete || typeof out.value !== 'string' || out.mix) return out;
    // a colour picked as it is (a state's, default, the entity's own), read now
    return isColorValue(out.value) ? { value: resolveColor(out.value, { concrete: true, element, fallback: out.value }) } : out;
}

/** @param {Record<string, any> | null | undefined} spec @param {any} entity @param {FollowOptions} options */
function resolveFollowRaw(spec, entity, { classified, classify, element = null, colour, concrete = false }) {
    if (!spec || typeof spec !== 'object') return undefined;
    const fallback = spec.default !== undefined && spec.default !== null && spec.default !== '' ? { value: spec.default } : undefined;
    const states = followStates(spec);
    const hasStates = Object.keys(states).length > 0;
    if (!entity) {
        // no entity: only its class can match (unavailable, as the card gives it)
        const key = hasStates && classified ? stateKeyFor({ actualState: null, classifiedState: classified, colorConfig: states }) : null;
        return key !== null ? { value: states[key] } : fallback;
    }
    const named = typeof spec.attribute === 'string' && spec.attribute !== '';
    const raw = named ? readAttribute(entity, spec.attribute) : entity.state;
    const kind = classified ?? (classify ? classify(entity) : classifyState(entity.state));

    // 1. a value per state
    if (hasStates) {
        const numeric = named ? parseFloat(raw) : undefined;
        const key = stateKeyFor({
            actualState: entity.state ?? null,
            classifiedState: kind,
            colorConfig: states,
            ...(named ? { attributeState: raw === null || raw === undefined ? undefined : String(raw), numericState: numeric } : {})
        });
        if (key !== null) return { value: states[key] };
    }

    // 2. the range (a range that is written but is not two numbers gives nothing)
    if (spec.input !== undefined && !numberPair(spec.input)) return fallback;
    const input = followInput(spec, entity.attributes);
    /** @type {number | undefined} */
    let t;
    /** @type {number | undefined} */
    let n;
    if (raw !== null && raw !== undefined && raw !== '' && typeof raw !== 'boolean' && Number.isFinite(Number(raw))) {
        n = Number(raw);
        const span = input[1] - input[0];
        const t0 = span === 0 ? 0 : (n - input[0]) / span;
        t = spec.clamp === false ? t0 : Math.min(1, Math.max(0, t0));
    } else if (typeof raw === 'boolean') {
        t = raw ? 1 : 0;
    } else if (typeof raw === 'string' && !colourOf(raw) && !hasStates) {
        // an entity that is on or off: the low end while inactive, the high end while active
        // (with values per state, a state none of them names gives `default`, not an end)
        const k = named ? classifyState(raw) : kind;
        if (k === 'active') t = 1;
        else if (k === 'inactive') t = 0;
    }
    const output = Array.isArray(spec.output) && spec.output.length >= 2 ? spec.output : null;
    if (output && t !== undefined) {
        const [from, to] = output;
        if (typeof from === 'string' || typeof to === 'string') {
            if (typeof from !== 'string' || typeof to !== 'string') return fallback;
            const tt = Math.min(1, Math.max(0, t));
            const mixed = interpolateColor(from, to, tt, { element });
            if (mixed === null) return fallback;
            if (concrete) return { value: mixed };
            const a = resolveColor(from), b = resolveColor(to);
            return { value: blendColours(a, b, tt), mix: { a, b, t: tt } };
        }
        const pair = numberPair(output);
        if (!pair) return fallback;
        const v = pair[0] + t * (pair[1] - pair[0]);
        // no floating-point tails in a config value (1.2000000000000002)
        return { value: Math.round(v * 10000) / 10000 };
    }
    if (!output) {
        // no output: a colour setting takes the entity's own colour (a light's rgb_color); a
        // number, the entity's number as it is, or an on/off entity's end of input
        const wantsColour = colour ?? (typeof spec.default === 'string' || Object.values(states).some((v) => typeof v === 'string'));
        if (wantsColour) {
            const own = colourOf(raw);
            return own ? { value: own } : fallback;
        }
        if (n !== undefined) return { value: n };
        if (t !== undefined) return { value: input[t >= 1 ? 1 : 0] };
        const ownColour = colourOf(raw);
        if (ownColour) return { value: ownColour };
    }
    return fallback;
}
