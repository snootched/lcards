/**
 * What a chart with a cursor says in the room after its hourly forecast: a timeline that looks ten days
 * ahead goes on for days after the last hour a weather service forecasts, and the empty plot said nothing.
 */
import { hoursFromNowText } from '../../core/templates/console-tokens.js';

/**
 * @param {{ config: any, series: any[], wallClock?: boolean }} ctx
 * @returns {{ ends?: (last: number) => string }} nothing for a chart that draws no hourly forecast
 */
export function forecastEnds(ctx) {
  const hourly = (/** @type {any} */ s) => !!s?.forecast && (s.forecast.type ?? 'hourly') === 'hourly';
  if (!ctx.config?.cursor || !(ctx.config.sources ?? []).some(hourly)) return {};
  return { ends: (last) => `HOURLY FORECAST ENDS ${hoursFromNowText(1, last - 3600000, !!ctx.wallClock).split(' ').slice(0, 2).join(' ')}` };
}
