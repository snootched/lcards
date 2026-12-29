/**
 * A wind's bearing in degrees: some integrations give it as a compass point. Alone in its
 * file, so a chart can read one without the places' own code. Pure.
 *
 * @module core/places/bearing
 */

const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

/** @param {any} value - a number, or a compass point (NNW) @returns {number | null} */
export function bearingDegrees(value) {
    if (value === null || value === undefined || value === '') return null;
    if (Number.isFinite(Number(value))) return Number(value);
    const i = POINTS.indexOf(String(value).toUpperCase());
    return i >= 0 ? i * 22.5 : null;
}
