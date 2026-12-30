/**
 * @fileoverview The icon of each sky a weather entity can report, as Home Assistant's own
 * weather cards show it. Material Design Icons (`@mdi/js`).
 *
 * @module core/places/sky-icons
 */
import {
    mdiWeatherNight, mdiWeatherCloudy, mdiAlertCircleOutline, mdiWeatherFog, mdiWeatherHail, mdiWeatherLightning, mdiWeatherLightningRainy,
    mdiWeatherPartlyCloudy, mdiWeatherPouring, mdiWeatherRainy, mdiWeatherSnowy, mdiWeatherSnowyRainy, mdiWeatherSunny, mdiWeatherWindy, mdiWeatherWindyVariant,
} from '@mdi/js';

/** The sky → the path of its icon, on a square of 24 */
const PATHS = /** @type {Record<string, string>} */ ({
    'clear-night': mdiWeatherNight, cloudy: mdiWeatherCloudy, exceptional: mdiAlertCircleOutline, fog: mdiWeatherFog, hail: mdiWeatherHail,
    lightning: mdiWeatherLightning, 'lightning-rainy': mdiWeatherLightningRainy, partlycloudy: mdiWeatherPartlyCloudy, pouring: mdiWeatherPouring,
    rainy: mdiWeatherRainy, snowy: mdiWeatherSnowy, 'snowy-rainy': mdiWeatherSnowyRainy, sunny: mdiWeatherSunny, windy: mdiWeatherWindy, 'windy-variant': mdiWeatherWindyVariant,
});

/** @param {any} condition - a weather entity's state @returns {string | null} the path, on a square of 24; null for a sky there is no icon for */
export const skyIconPath = (condition) => (typeof condition === 'string' && Object.prototype.hasOwnProperty.call(PATHS, condition) ? PATHS[condition] : null);
