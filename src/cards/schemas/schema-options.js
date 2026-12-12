/**
 * Option lists shared by the card schema factories, the cards that register
 * those schemas at runtime, and the build scripts (scripts/lib/card-schemas.js),
 * so the published schema offers the same values the app accepts.
 *
 * @module cards/schemas/schema-options
 */

/** Text field `position` values (button, slider, elbow). */
export const TEXT_POSITIONS = Object.freeze([
    'top-left', 'top-center', 'top-right',
    'center-left', 'center', 'center-right',
    'bottom-left', 'bottom-center', 'bottom-right',
    'top', 'bottom', 'left', 'right',
    'left-center', 'right-center',              // accepted aliases (deprecated)
]);

/**
 * Every anime.js named easing that takes no extra params, for ease dropdowns
 * (the slider's value_tween, the layout entrance's effect options).
 */
export const NAMED_EASE_OPTIONS = Object.freeze([
    { value: 'linear', label: 'Linear' },
    { value: 'in', label: 'Power - In' },
    { value: 'out', label: 'Power - Out' },
    { value: 'inOut', label: 'Power - In/Out' },
    { value: 'outIn', label: 'Power - Out/In' },
    { value: 'inQuad', label: 'Quad - In' },
    { value: 'outQuad', label: 'Quad - Out (default)' },
    { value: 'inOutQuad', label: 'Quad - In/Out' },
    { value: 'outInQuad', label: 'Quad - Out/In' },
    { value: 'inCubic', label: 'Cubic - In' },
    { value: 'outCubic', label: 'Cubic - Out' },
    { value: 'inOutCubic', label: 'Cubic - In/Out' },
    { value: 'outInCubic', label: 'Cubic - Out/In' },
    { value: 'inQuart', label: 'Quart - In' },
    { value: 'outQuart', label: 'Quart - Out' },
    { value: 'inOutQuart', label: 'Quart - In/Out' },
    { value: 'outInQuart', label: 'Quart - Out/In' },
    { value: 'inQuint', label: 'Quint - In' },
    { value: 'outQuint', label: 'Quint - Out' },
    { value: 'inOutQuint', label: 'Quint - In/Out' },
    { value: 'outInQuint', label: 'Quint - Out/In' },
    { value: 'inSine', label: 'Sine - In' },
    { value: 'outSine', label: 'Sine - Out' },
    { value: 'inOutSine', label: 'Sine - In/Out' },
    { value: 'outInSine', label: 'Sine - Out/In' },
    { value: 'inExpo', label: 'Expo - In' },
    { value: 'outExpo', label: 'Expo - Out' },
    { value: 'inOutExpo', label: 'Expo - In/Out' },
    { value: 'outInExpo', label: 'Expo - Out/In' },
    { value: 'inCirc', label: 'Circ - In' },
    { value: 'outCirc', label: 'Circ - Out' },
    { value: 'inOutCirc', label: 'Circ - In/Out' },
    { value: 'outInCirc', label: 'Circ - Out/In' },
    { value: 'inBack', label: 'Back - In' },
    { value: 'outBack', label: 'Back - Out' },
    { value: 'inOutBack', label: 'Back - In/Out' },
    { value: 'outInBack', label: 'Back - Out/In' },
    { value: 'inElastic', label: 'Elastic - In' },
    { value: 'outElastic', label: 'Elastic - Out' },
    { value: 'inOutElastic', label: 'Elastic - In/Out' },
    { value: 'outInElastic', label: 'Elastic - Out/In' },
    { value: 'inBounce', label: 'Bounce - In' },
    { value: 'outBounce', label: 'Bounce - Out' },
    { value: 'inOutBounce', label: 'Bounce - In/Out' },
    { value: 'outInBounce', label: 'Bounce - Out/In' }
]);
