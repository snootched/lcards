/**
 * @fileoverview What the Weather sources page shows under Use, worked out from the
 * integration's `lcards/weather/stats` answer: a line per feed (its cache now, what it
 * needs when full, what it asked for in the last 24 hours), a line per provider host
 * against the limits, and the limits in words. Pure, so it is tested without a browser.
 *
 * @module panels/components/weather-use-view
 */

const MB = 1024 * 1024;
/** @param {number} bytes */
export const sizeText = (bytes) => (bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : bytes > 0 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : '0 KB');
/** @param {number} n @param {string} one @param {string} [many] */
const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

/**
 * A feed's name from its counter's key: the layer's (with its source where the layer has several, or is
 * no longer in the catalogue), or the area feed's.
 * @param {string} key - `layer|source`, or `areas|feed` @param {any} [catalogue] @param {Record<string, any>} [areaFeeds]
 * @returns {string}
 */
export function feedName(key, catalogue, areaFeeds = {}) {
    const [layer, source] = key.split('|');
    if (layer === 'areas') return areaFeeds?.[source]?.name ?? source;
    const entry = catalogue?.layers?.[layer];
    const several = (entry?.sources ?? []).length > 1;
    return `${entry?.name ?? layer}${several || !entry ? ` (${catalogue?.sources?.[source]?.name ?? source})` : ''}`;
}

/**
 * @typedef {Object} UseRow
 * @property {string} key - the counter's key (`layer|source`, or `areas|feed`)
 * @property {string} layer @property {string} source @property {boolean} area
 * @property {string} name @property {boolean} inUse - the source its layer uses now
 * @property {string} held - its cache now, in words ('' for an area feed)
 * @property {string} needs - what it needs when full ('' when not known)
 * @property {string} day - the last 24 hours, in words
 * @property {number} frames @property {number} failed
 */

/**
 * A line per feed that holds pictures or was asked for anything, layers in the catalogue's
 * order, then area feeds.
 * @param {any} stats - the `lcards/weather/stats` answer @param {any} catalogue @param {Record<string, any>} areaFeeds
 * @returns {UseRow[]}
 */
export function useRows(stats, catalogue, areaFeeds = {}) {
    if (!stats) return [];
    const fields = stats.feed_fields ?? ['requests', 'bytes', 'stored', 'unchanged', 'failed'];
    const at = (/** @type {string} */ name) => fields.indexOf(name);
    const layers = catalogue?.layers ?? {};
    /** @param {number[] | undefined} day */
    const dayText = (day) => {
        if (!day || !day[at('requests')]) return 'nothing asked for in the last 24 hours';
        const parts = [`${count(day[at('requests')], 'request')}, ${sizeText(day[at('bytes')])}`, `${day[at('stored')].toLocaleString('en')} new`];
        if (day[at('unchanged')]) parts.push(`${day[at('unchanged')].toLocaleString('en')} with nothing new`);
        if (day[at('failed')]) parts.push(`${day[at('failed')].toLocaleString('en')} failed`);
        return `last 24 hours: ${parts.join(' · ')}`;
    };
    /** @type {UseRow[]} */
    const rows = [];
    const held = new Map((stats.cache ?? []).map((/** @type {any} */ c) => [`${c.layer}|${c.source}`, c]));
    const keys = new Set([...held.keys(), ...Object.keys(stats.feeds ?? {}).filter((k) => !k.startsWith('areas|'))]);
    const order = Object.keys(layers);
    const sorted = [...keys].sort((a, b) => {
        const [la] = a.split('|'), [lb] = b.split('|');
        const ia = order.indexOf(la), ib = order.indexOf(lb);
        return (ia < 0 ? 1e6 : ia) - (ib < 0 ? 1e6 : ib) || a.localeCompare(b);
    });
    for (const key of sorted) {
        const [layer, source] = key.split('|');
        const c = held.get(key);
        const day = stats.feeds?.[key]?.last_day;
        if (!c?.frames && !day?.[at('requests')]) continue;
        rows.push({
            key, layer, source, area: false, inUse: c ? !!c.in_use : layers[layer]?.source === source,
            name: feedName(key, catalogue),
            held: `${count(c?.frames ?? 0, 'picture')}, ${sizeText(c?.bytes ?? 0)} now`,
            needs: c?.needs_bytes ? `about ${sizeText(c.needs_bytes)} when full (${count(c.needs_frames, 'picture')})` : c?.needs_frames ? `${count(c.needs_frames, 'picture')} when full` : '',
            day: dayText(day), frames: c?.frames ?? 0, failed: day?.[at('failed')] ?? 0
        });
    }
    for (const key of Object.keys(stats.feeds ?? {}).filter((k) => k.startsWith('areas|')).sort()) {
        const feed = key.slice('areas|'.length);
        const day = stats.feeds[key].last_day;
        if (!day?.[at('requests')]) continue;
        rows.push({ key, layer: '', source: feed, area: true, inUse: true, name: feedName(key, catalogue, areaFeeds), held: '', needs: '', day: dayText(day), frames: 0, failed: day[at('failed')] ?? 0 });
    }
    return rows;
}

/**
 * A line per provider host: what it was asked in the last 24 hours, against the limit.
 * @param {any} stats
 * @returns {{ host: string, requests: number, alerts: number, text: string, near: boolean }[]}
 */
export function hostRows(stats) {
    const limit = stats?.limits?.requests_per_day ?? 0, alertLimit = stats?.limits?.alert_checks_per_day ?? 0;
    return Object.entries(stats?.hosts ?? {}).map(([host, entry]) => {
        const [requests = 0, alerts = 0] = /** @type {any} */ (entry).last_day ?? [];
        return {
            host, requests, alerts, near: limit > 0 && requests >= limit * 0.9,
            text: `${requests.toLocaleString('en')} of ${limit.toLocaleString('en')} requests in the last 24 hours${alerts ? ` · ${alerts.toLocaleString('en')} of ${alertLimit.toLocaleString('en')} alert checks` : ''}`
        };
    }).filter((r) => r.requests > 0).sort((a, b) => b.requests - a.requests);
}

/**
 * The limits LCARdS holds itself to, in words.
 * @param {any} limits - `stats.limits`
 * @returns {string[]}
 */
export function limitLines(limits) {
    if (!limits) return [];
    const n = (/** @type {number} */ v) => Number(v).toLocaleString('en');
    return [
        `To one provider: at most ${n(limits.requests_per_day)} requests in 24 hours and ${n(limits.requests_per_minute)} in a minute, ${n(limits.at_once)} at a time.`,
        `Alert checks go ahead of pictures at that limit, up to ${n(limits.alert_checks_per_day)} in 24 hours.`,
        `Your own layers, to one host: at most ${n(limits.user_frames_per_hour)} pictures and ${n(limits.user_requests_per_hour)} requests an hour, each checked every ${Math.round(limits.user_min_refresh / 60)} minutes at the most, up to ${n(limits.tiles_per_frame)} tiles a picture.`,
        `A picture is at most ${sizeText(limits.picture_bytes)}; the cache holds ${n(limits.cache_max_mb)} MB.`
    ];
}
