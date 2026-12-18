/**
 * Calendar: a grid of days, weeks running across like a wall calendar, each
 * day shaded by its value (low faint, high full) in the series colour. For
 * one value per day: daily statistics, or a series grouped by day. Days with
 * several points show their average. Pure.
 *
 * @module charts/echarts/families/calendar
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue, formatDate } from '../../chart-format.js';
import { zonedParts } from '../../chart-span.js';
import { firstWeekdayIndex } from '../../../utils/ha-locale.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');

/**
 * Short day (Sunday first) or month names in Home Assistant's language.
 * @param {any} hass
 * @param {'weekday'|'month'} kind
 * @returns {string[]}
 */
export function localNames(hass, kind) {
  const lang = hass?.locale?.language || 'en';
  const format = (/** @type {Date} */ date) => {
    try {
      return new Intl.DateTimeFormat(lang, { [kind]: 'short', timeZone: 'UTC' }).format(date);
    } catch {
      return new Intl.DateTimeFormat('en', { [kind]: 'short', timeZone: 'UTC' }).format(date);
    }
  };
  // 3 Jan 2021 is a Sunday
  return kind === 'weekday'
    ? Array.from({ length: 7 }, (_, d) => format(new Date(Date.UTC(2021, 0, 3 + d))))
    : Array.from({ length: 12 }, (_, m) => format(new Date(Date.UTC(2021, m, 1))));
}

/**
 * A time as its calendar day (YYYY-MM-DD) in a zone (the browser's without one).
 * @param {number} t
 * @param {string|undefined} timeZone
 */
export function dayKey(t, timeZone) {
  const d = timeZone ? zonedParts(t, timeZone) : (() => {
    const date = new Date(t);
    return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  })();
  return `${d.year}-${pad(d.month)}-${pad(d.day)}`;
}

/**
 * Each day's average of the series' numbers.
 * @param {Array<{t: number, v: any}>} points
 * @param {string|undefined} timeZone
 * @returns {Array<[string, number]>}
 */
export function dailyValues(points, timeZone) {
  /** @type {Map<string, {sum: number, n: number}>} */
  const days = new Map();
  for (const p of points) {
    if (typeof p.v !== 'number' || !Number.isFinite(p.v)) continue;
    const key = dayKey(p.t, timeZone);
    const day = days.get(key) ?? { sum: 0, n: 0 };
    day.sum += p.v;
    day.n += 1;
    days.set(key, day);
  }
  return [...days.entries()].map(([key, { sum, n }]) => [key, sum / n]);
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildCalendar(ctx) {
  const { style, series, points, hass, color, span } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const s = series[0] ?? {};
  const base = seriesColor(ctx, palette(ctx, 1), 0);
  // days in Home Assistant's zone
  const zone = ctx.timeZone;
  const data = dailyValues(points[0] ?? [], zone);
  const values = data.map(([, v]) => v);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const end = span?.end ?? Date.now();
  const start = span?.start ?? end - 90 * 86_400_000;
  const range = [dayKey(start, zone), dayKey(end, zone)];
  const decimals = s.float_precision ?? style.yaxis?.decimals ?? null;
  const gap = color(style.colors?.background && style.colors.background !== 'transparent' ? style.colors.background : undefined, '#000000');
  const label = { color: color(style.colors?.axis?.x, text.axisColor), fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1) };
  const scale = style.legend?.show ?? true;

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => {
        const [day, value] = p.value ?? [];
        const [y, m, d] = String(day).split('-').map(Number);
        return tooltipHeader(formatDate(Date.UTC(y, m - 1, d, 12), 'ddd D MMM YYYY', hass, 'UTC'))
          + tooltipRow(p.marker, s.name, formatValue(hass, value, { decimals, unit: s.unit }));
      }
    },
    // the colour scale under the grid (style.legend.show: false hides it)
    visualMap: {
      type: 'continuous',
      show: scale,
      min,
      max: max > min ? max : min + 1,
      inRange: { color: [ColorUtils.alpha(base, 0.12), base] },
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemHeight: 120,
      itemWidth: 10,
      calculable: false,
      textStyle: label,
      // the lowest and the highest value at its ends
      text: [formatValue(hass, max, { decimals: decimals ?? 0, unit: s.unit }), formatValue(hass, min, { decimals: decimals ?? 0, unit: s.unit })]
    },
    calendar: {
      range,
      // style.calendar.orient (2026-12-18, the sankey's word): vertical runs the weeks down
      // the card, the weekdays along the top and the months down the left
      ...(style.calendar?.orient === 'vertical'
        ? { orient: 'vertical', left: 40, right: 8, top: 28, bottom: scale ? 40 : 8 }
        : { left: 36, right: 8, top: 24, bottom: scale ? 40 : 8 }),
      cellSize: ['auto', 'auto'],
      firstDay: firstWeekdayIndex(hass),
      splitLine: { show: false },
      itemStyle: { color: ColorUtils.alpha(text.gridColor, 0.08), borderColor: gap, borderWidth: 2 },
      dayLabel: { ...label, nameMap: localNames(hass, 'weekday'), margin: 6 },
      monthLabel: { ...label, nameMap: localNames(hass, 'month') },
      yearLabel: { show: false }
    },
    series: [{
      id: 's0',
      name: s.name ?? '',
      type: 'heatmap',
      coordinateSystem: 'calendar',
      data
    }]
  };
}
