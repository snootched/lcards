/**
 * The slider over a list of values, the pure part (`control.options`): the handle
 * moves between the options, one position each and evenly spaced, and the slider
 * writes the value of the one it rests on. The words are the select menu's
 * (`options`, `value`, `label`): a slider version of a select.
 *
 * Inside the card the slider's own value is the option's place in the list
 * (0, 1, 2 ...); `optionIndex` and `optionValue` are the only two places a value
 * crosses over.
 *
 * Tests: tests/core/slider-options.test.js.
 *
 * @module cards/slider-options
 */

/** @typedef {{ value: number | string, label: string }} SliderOption */

/**
 * The options as the card uses them: each a `value` (a number or a text) and the
 * `label` shown at its stop. A plain value is its own label. Entries without a
 * value are left out.
 * @param {any} options - `control.options`, else the entity's own `options` attribute
 * @returns {SliderOption[]} empty when there is no list (the slider is an ordinary one)
 */
export function sliderOptions(options) {
    if (!Array.isArray(options)) return [];
    /** @type {SliderOption[]} */
    const out = [];
    for (const item of options) {
        const value = item !== null && typeof item === 'object' ? item.value : item;
        if (typeof value !== 'number' && typeof value !== 'string') continue;
        if (typeof value === 'number' && !Number.isFinite(value)) continue;
        const label = item !== null && typeof item === 'object' && item.label !== undefined && item.label !== null && item.label !== '' ? String(item.label) : String(value);
        out.push({ value, label });
    }
    return out;
}

/**
 * The place in the list of a value read from a key or an entity: the option that
 * has it; for a number that no option has, the option nearest to it; else the first.
 * @param {SliderOption[]} options
 * @param {any} value
 * @returns {number}
 */
export function optionIndex(options, value) {
    if (!options.length) return 0;
    const exact = options.findIndex((o) => o.value === value || String(o.value) === String(value));
    if (exact >= 0) return exact;
    const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
    if (!Number.isFinite(n)) return 0;
    let best = -1, distance = Infinity;
    options.forEach((o, i) => {
        if (typeof o.value !== 'number') return;
        const d = Math.abs(o.value - n);
        if (d < distance) { best = i; distance = d; }
    });
    return best >= 0 ? best : 0;
}

/**
 * The value the slider writes at a place in the list (a handle between two options
 * belongs to the nearer one).
 * @param {SliderOption[]} options
 * @param {number} index
 * @returns {number | string | undefined} undefined without options
 */
export function optionValue(options, index) {
    if (!options.length) return undefined;
    const i = Math.min(options.length - 1, Math.max(0, Math.round(Number.isFinite(index) ? index : 0)));
    return options[i].value;
}

/**
 * The label at a place in the list ('' between two options).
 * @param {SliderOption[]} options
 * @param {number} index
 * @returns {string}
 */
export function optionLabel(options, index) {
    const i = Math.round(index);
    return Math.abs(index - i) < 1e-6 && i >= 0 && i < options.length ? options[i].label : '';
}
