/**
 * @fileoverview The charts of the Weather sources page's Use section, as ECharts options
 * built from the integration's `lcards/weather/stats` answer: requests to a provider with
 * the limits as lines, downloads by layer, and the cache now against when full with its
 * size as a line. Pure (no DOM, no ECharts import), so they are tested in node; the page
 * hands each option to a chart host (`lcards-weather-use-chart`).
 *
 * @module panels/components/weather-use-charts
 */
import { PREVIEW_COLORS } from '../../core/data-sources/processor-preview-chart.js';
import { feedName } from './weather-use-view.js';

const HOUR = 3600, DAY = 86400, MB = 1024 * 1024;

/** @typedef {{ colors?: string[], textColor?: string, gridColor?: string, limitColor?: string, mutedColor?: string, mode?: 'dark' | 'light', timeZone?: string, fontFamily?: string }} ChartTheme */

/** What a chart can show per layer, by field of the counters */
export const METRICS = /** @type {const} */ ([['bytes', 'Megabytes'], ['requests', 'Requests'], ['stored', 'New pictures'], ['failed', 'Failed']]);
export const SPANS = /** @type {const} */ ([['hours', '48 hours'], ['days', '30 days']]);
/** Layers drawn on their own in the downloads chart; the rest are one "Other" */
const MOST_SERIES = 8;

/**
 * The time slots of a span, oldest first: the running hour and the 47 before it, or today and
 * the 29 days before it (UTC days, as the counters keep them).
 * @param {'hours' | 'days'} span @param {string} now - ISO, from the answer
 * @returns {(number | string)[]} hour starts in seconds, or `YYYY-MM-DD`
 */
export function slots(span, now) {
    const t = Math.floor(Date.parse(now) / 1000);
    if (span === 'hours') { const last = Math.floor(t / HOUR) * HOUR; return Array.from({ length: 48 }, (_, i) => last - (47 - i) * HOUR); }
    const today = Math.floor(t / DAY) * DAY;
    return Array.from({ length: 30 }, (_, i) => new Date((today - (29 - i) * DAY) * 1000).toISOString().slice(0, 10));
}

/** An entry's rows by slot @param {any} entry @param {'hours' | 'days'} span @returns {Map<number | string, number[]>} */
const bySlot = (entry, span) => new Map((entry?.[span] ?? []).map((/** @type {any[]} */ row) => [row[0], row.slice(1)]));

/**
 * A slot as an axis label: `14:00` (a day's first hour: `26 Dec`), or `26 Dec`.
 * @param {number | string} slot @param {string} [timeZone]
 */
export function slotLabel(slot, timeZone) {
    if (typeof slot === 'string') return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${slot}T00:00:00Z`));
    const d = new Date(slot * 1000);
    const hour = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(d);
    return hour === '00:00' ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone }).format(d) : hour;
}

/** What every chart shares @param {ChartTheme} theme @param {string[]} labels @param {string[]} legend */
function frame(theme, labels, legend) {
    const text = theme.textColor ?? '#cfcfd8', grid = theme.gridColor ?? '#333';
    return {
        animation: false, backgroundColor: 'transparent', textStyle: { color: text, ...(theme.fontFamily ? { fontFamily: theme.fontFamily } : {}) },
        grid: { left: 8, right: 16, top: 40, bottom: 8, outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' },
        legend: { show: true, top: 0, left: 'left', type: 'scroll', textStyle: { color: text }, data: legend },
        tooltip: {
            trigger: 'axis', confine: true, axisPointer: { type: 'shadow' },
            backgroundColor: theme.mode === 'light' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.85)',
            textStyle: { color: theme.mode === 'light' ? '#000000' : text }
        },
        xAxis: { type: 'category', data: labels, axisLabel: { color: text, hideOverlap: true }, axisLine: { lineStyle: { color: grid } }, axisTick: { alignWithLabel: true } },
        _axis: (/** @type {Record<string, any>} */ more = {}) => ({ type: 'value', minInterval: 1, axisLabel: { color: text }, splitLine: { lineStyle: { color: grid } }, ...more })
    };
}

/** A limit as a line across a chart @param {number} value @param {string} label @param {string} color @param {'yAxis' | 'xAxis'} [axis] */
const limitLine = (value, label, color, axis = 'yAxis') => ({
    silent: true, symbol: 'none', animation: false,
    lineStyle: { color, type: [6, 4], width: 2 },
    label: { formatter: label, color, position: axis === 'yAxis' ? 'insideEndTop' : 'insideEndBottom' },
    data: [{ [axis]: value }]
});

/**
 * Requests to one provider, with the limits it is held to as lines.
 * 48 hours: bars of each hour (alert checks apart), and the total of the 24 hours up to each
 * hour as a line, which is what the limit is measured on, all on one scale. 30 days: bars of each day.
 * @param {any} stats @param {string} host @param {'hours' | 'days'} span @param {ChartTheme} [theme]
 * @returns {Record<string, any> | null} null when the host was asked nothing in the span
 */
export function requestChart(stats, host, span, theme = {}) {
    const entry = stats?.hosts?.[host];
    if (!entry) return null;
    const colors = theme.colors ?? PREVIEW_COLORS, limitColor = theme.limitColor ?? '#ff6666', muted = theme.mutedColor ?? '#8a8a99';
    const list = slots(span, stats.now), rows = bySlot(entry, span);
    const requests = list.map((s) => rows.get(s)?.[0] ?? 0), alerts = list.map((s) => Math.min(rows.get(s)?.[1] ?? 0, rows.get(s)?.[0] ?? 0));
    if (!requests.some(Boolean)) return null;
    const limit = stats.limits?.requests_per_day ?? 0, alertLimit = stats.limits?.alert_checks_per_day ?? 0;
    const { _axis, ...base } = frame(theme, list.map((s) => slotLabel(s, theme.timeZone)), []);
    const bar = (/** @type {string} */ name, /** @type {number[]} */ data, /** @type {string} */ color, /** @type {Record<string, any>} */ more = {}) => ({ id: name, name, type: 'bar', stack: 'requests', data, itemStyle: { color }, barMaxWidth: 18, ...more });
    const pictures = bar('Pictures and the rest', requests.map((n, i) => n - alerts[i]), colors[1]);
    const checks = bar('Alert checks', alerts, colors[2]);
    if (span === 'days') {
        // a day's bar stands against the day's limit itself
        const top = Math.max(limit, ...requests) * 1.08;
        return {
            ...base, color: [colors[1], colors[2]], legend: { ...base.legend, data: [pictures.name, checks.name] },
            yAxis: [_axis({ max: Math.ceil(top) })],
            series: [{ ...pictures, markLine: limitLine(limit, `Limit: ${limit.toLocaleString('en')} a day`, limitColor) }, { ...checks, markLine: limitLine(alertLimit, `Alert checks: ${alertLimit.toLocaleString('en')}`, muted) }]
        };
    }
    // the 24 hours up to and with each hour: known once 24 hours of counters stand before it
    const rolling = (/** @type {number[]} */ data) => data.map((_, i) => (i < 23 ? null : data.slice(i - 23, i + 1).reduce((a, b) => a + b, 0)));
    const total = rolling(requests), totalAlerts = rolling(alerts);
    const top = Math.max(limit, .../** @type {number[]} */ (total.filter((n) => n !== null))) * 1.08;
    const line = (/** @type {string} */ name, /** @type {(number | null)[]} */ data, /** @type {string} */ color, /** @type {any} */ mark, /** @type {any} */ dash) => ({
        id: name, name, type: 'line', data, showSymbol: false, connectNulls: false, lineStyle: { color, width: 2.5, type: dash }, itemStyle: { color }, markLine: mark
    });
    return {
        ...base, color: [colors[1], colors[2], colors[0], colors[3]],
        legend: { ...base.legend, data: [pictures.name, checks.name, 'Last 24 hours', 'Alert checks, last 24 hours'] },
        // (one scale for the bars and the lines: an hour's bar must not look as tall as the limit it is a small part of)
        yAxis: [_axis({ max: Math.ceil(top) })],
        series: [
            pictures, checks,
            line('Last 24 hours', total, colors[0], limitLine(limit, `Limit: ${limit.toLocaleString('en')} in 24 hours`, limitColor), 'solid'),
            line('Alert checks, last 24 hours', totalAlerts, colors[3], limitLine(alertLimit, `Alert checks: ${alertLimit.toLocaleString('en')}`, muted), [3, 3])
        ]
    };
}

/**
 * What each layer and feed was sent, stacked: megabytes, requests, new pictures or failures,
 * by the hour or by the day. The busiest layers have a colour each; the rest are one "Other".
 * @param {any} stats @param {'bytes' | 'requests' | 'stored' | 'failed'} metric @param {'hours' | 'days'} span
 * @param {{ catalogue?: any, areaFeeds?: Record<string, any> }} [names] @param {ChartTheme} [theme]
 * @returns {Record<string, any> | null} null when there is nothing of that kind in the span
 */
export function downloadChart(stats, metric, span, names = {}, theme = {}) {
    const at = (stats?.feed_fields ?? []).indexOf(metric);
    if (at < 0) return null;
    const colors = theme.colors ?? PREVIEW_COLORS, muted = theme.mutedColor ?? '#8a8a99';
    const list = slots(span, stats.now);
    const scale = metric === 'bytes' ? (/** @type {number} */ n) => Math.round((n / MB) * 100) / 100 : (/** @type {number} */ n) => n;
    const feeds = Object.entries(stats.feeds ?? {}).map(([key, entry]) => {
        const rows = bySlot(entry, span);
        const data = list.map((s) => rows.get(s)?.[at] ?? 0);
        return { key, name: feedName(key, names.catalogue, names.areaFeeds), data, total: data.reduce((a, b) => a + b, 0) };
    }).filter((f) => f.total > 0).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    if (!feeds.length) return null;
    const shown = feeds.slice(0, MOST_SERIES), rest = feeds.slice(MOST_SERIES);
    const series = shown.map((f, i) => ({ id: f.key, name: f.name, type: 'bar', stack: 'feeds', barMaxWidth: 18, data: f.data.map(scale), itemStyle: { color: colors[i % colors.length] } }));
    if (rest.length) series.push({ id: 'other', name: `Other (${rest.length})`, type: 'bar', stack: 'feeds', barMaxWidth: 18, data: list.map((_, i) => scale(rest.reduce((sum, f) => sum + f.data[i], 0))), itemStyle: { color: muted } });
    const { _axis, ...base } = frame(theme, list.map((s) => slotLabel(s, theme.timeZone)), series.map((s) => s.name));
    const unit = metric === 'bytes' ? ' MB' : '';
    return {
        ...base, color: series.map((s) => s.itemStyle.color),
        tooltip: { ...base.tooltip, valueFormatter: (/** @type {any} */ v) => (typeof v === 'number' ? `${v.toLocaleString('en')}${unit}` : '-') },
        yAxis: [_axis(metric === 'bytes' ? { minInterval: 0, axisLabel: { color: base.textStyle.color, formatter: '{value} MB' } } : {})],
        series
    };
}

/**
 * One layer's own use over 48 hours: the megabytes it was sent each hour as bars, and its
 * requests as a line on a scale of their own.
 * @param {any} stats @param {string} key - the feed's counter key, `layer|source` @param {ChartTheme} [theme]
 * @returns {Record<string, any> | null} null when the layer asked for nothing in that time
 */
export function layerChart(stats, key, theme = {}) {
    const fields = stats?.feed_fields ?? [];
    const bytesAt = fields.indexOf('bytes'), requestsAt = fields.indexOf('requests');
    const entry = stats?.feeds?.[key];
    if (!entry || bytesAt < 0 || requestsAt < 0) return null;
    const colors = theme.colors ?? PREVIEW_COLORS;
    const list = slots('hours', stats.now), rows = bySlot(entry, 'hours');
    const requests = list.map((s) => rows.get(s)?.[requestsAt] ?? 0);
    if (!requests.some(Boolean)) return null;
    const megabytes = list.map((s) => Math.round(((rows.get(s)?.[bytesAt] ?? 0) / MB) * 100) / 100);
    const { _axis, ...base } = frame(theme, list.map((s) => slotLabel(s, theme.timeZone)), ['Megabytes', 'Requests']);
    return {
        ...base, color: [colors[1], colors[0]],
        yAxis: [
            _axis({ minInterval: 0, axisLabel: { color: base.textStyle.color, formatter: '{value} MB' } }),
            _axis({ position: 'right', splitLine: { show: false } })
        ],
        series: [
            { id: 'bytes', name: 'Megabytes', type: 'bar', barMaxWidth: 14, data: megabytes, itemStyle: { color: colors[1] }, tooltip: { valueFormatter: (/** @type {any} */ v) => `${v} MB` } },
            { id: 'requests', name: 'Requests', type: 'line', yAxisIndex: 1, showSymbol: false, data: requests, lineStyle: { color: colors[0], width: 2 }, itemStyle: { color: colors[0] } }
        ]
    };
}

/**
 * One feed alone over a span: what it was sent, or its requests, as bars. No legend: the page names it.
 * @param {any} stats @param {string} key - the feed's counter key (`layer|source`, `areas|feed`)
 * @param {'bytes' | 'requests' | 'stored' | 'failed'} metric @param {'hours' | 'days'} span @param {ChartTheme} [theme]
 * @returns {Record<string, any> | null} null when the feed has nothing of that kind in the span
 */
export function feedChart(stats, key, metric, span, theme = {}) {
    const at = (stats?.feed_fields ?? []).indexOf(metric);
    const entry = stats?.feeds?.[key];
    if (!entry || at < 0) return null;
    const colors = theme.colors ?? PREVIEW_COLORS;
    const list = slots(span, stats.now), rows = bySlot(entry, span);
    const scale = metric === 'bytes' ? (/** @type {number} */ n) => Math.round((n / MB) * 100) / 100 : (/** @type {number} */ n) => n;
    const data = list.map((s) => scale(rows.get(s)?.[at] ?? 0));
    if (!data.some(Boolean)) return null;
    const name = METRICS.find(([value]) => value === metric)?.[1] ?? metric;
    const color = colors[metric === 'bytes' ? 1 : 0];
    const { _axis, legend, ...base } = frame(theme, list.map((s) => slotLabel(s, theme.timeZone)), [name]);
    const unit = metric === 'bytes' ? ' MB' : '';
    return {
        ...base, legend: { ...legend, show: false }, grid: { ...base.grid, top: 12 }, color: [color],
        tooltip: { ...base.tooltip, valueFormatter: (/** @type {any} */ v) => (typeof v === 'number' ? `${v.toLocaleString('en')}${unit}` : '-') },
        yAxis: [_axis(metric === 'bytes' ? { minInterval: 0, axisLabel: { color: base.textStyle.color, formatter: '{value} MB' } } : {})],
        series: [{ id: metric, name, type: 'bar', barMaxWidth: 14, data, itemStyle: { color } }]
    };
}

/**
 * The cache: what each layer holds now and about what it holds when full, and all of them
 * together against the cache's size.
 * @param {any} stats @param {{ catalogue?: any }} [names] @param {ChartTheme} [theme]
 * @returns {Record<string, any> | null} null while the cache is empty and no layer has a size to go by
 */
export function cacheChart(stats, names = {}, theme = {}) {
    const colors = theme.colors ?? PREVIEW_COLORS, limitColor = theme.limitColor ?? '#ff6666', text = theme.textColor ?? '#cfcfd8';
    const held = /** @type {any[]} */ (stats?.cache ?? []).filter((c) => c.bytes > 0 || c.needs_bytes > 0);
    if (!held.length) return null;
    const mb = (/** @type {number | null | undefined} */ n) => (typeof n === 'number' ? Math.round((n / MB) * 10) / 10 : null);
    const rows = held.map((c) => ({ name: feedName(`${c.layer}|${c.source}`, names.catalogue), now: c.bytes ?? 0, full: c.needs_bytes ?? null }))
        .sort((a, b) => Math.max(b.now, b.full ?? 0) - Math.max(a.now, a.full ?? 0) || a.name.localeCompare(b.name));
    // (a layer that has no pictures yet has no size to go by: it stands in the total at what it holds now)
    const all = { name: 'All layers', now: rows.reduce((sum, r) => sum + r.now, 0), full: rows.reduce((sum, r) => sum + Math.max(r.full ?? 0, r.now), 0) };
    // (a horizontal bar chart lists upward: the total goes last so it shows on top)
    const list = [...rows.reverse(), all];
    const size = stats.limits?.cache_max_mb ?? 0;
    const { _axis, xAxis, ...base } = frame(theme, [], ['Now', 'When full']);
    return {
        ...base, color: [colors[1], colors[0]],
        tooltip: { ...base.tooltip, valueFormatter: (/** @type {any} */ v) => (typeof v === 'number' ? `${v.toLocaleString('en')} MB` : 'not known yet') },
        xAxis: { ..._axis({ minInterval: 0, max: Math.ceil(Math.max(size, mb(all.full) ?? 0, mb(all.now) ?? 0) * 1.08), axisLabel: { color: text, formatter: '{value} MB' } }) },
        yAxis: { type: 'category', data: list.map((r) => r.name), axisLabel: { color: text, width: 150, overflow: 'truncate' }, axisLine: xAxis.axisLine },
        series: [
            { id: 'now', name: 'Now', type: 'bar', barMaxWidth: 12, data: list.map((r) => mb(r.now)), itemStyle: { color: colors[1] } },
            { id: 'full', name: 'When full', type: 'bar', barMaxWidth: 12, data: list.map((r) => mb(r.full)), itemStyle: { color: colors[0] }, markLine: limitLine(size, `Cache size: ${size.toLocaleString('en')} MB`, limitColor, 'xAxis') }
        ],
        // (the page sizes the chart by its rows)
        _rows: list.length
    };
}
