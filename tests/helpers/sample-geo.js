/**
 * @fileoverview geo_location entities for tests, docs demos and pictures: a storm's
 * lightning strikes and a few earthquakes, as integrations such as Blitzortung and the
 * USGS feed hold them, and the fake Home Assistant's answer to the astrometrics card's
 * list of them (src/core/astrometrics/overlays/geo-feed.js GEO_TEMPLATE). Made up: nothing here
 * contacts a provider.
 */

/** A small seeded generator, so the samples are the same every time */
function seeded(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

const QUAKES = [
    ['M 5.1 - Aleutian Islands, Alaska', 51.6, -175.2], ['M 4.7 - Honshu, Japan', 38.3, 142.1], ['M 6.0 - Central Chile', -33.1, -71.9],
    ['M 4.4 - Southern California', 33.9, -116.4], ['M 5.3 - Hindu Kush, Afghanistan', 36.5, 70.9], ['M 4.9 - Kermadec Islands', -30.2, -177.8],
    ['M 4.6 - Crete, Greece', 35.1, 25.3], ['M 5.5 - Papua New Guinea', -5.6, 151.4]
];

/**
 * States of `geo_location.sample_*`: 60 strikes of a storm over the middle of North America
 * (source `sample_lightning`, the newest seconds old, the oldest half an hour) and eight
 * earthquakes round the Pacific and the Mediterranean (source `sample_earthquakes`).
 * @param {number} [now] - ms
 * @returns {Record<string, object>}
 */
export function sampleGeoStates(now = Date.now()) {
    const rand = seeded(7);
    /** @type {Record<string, object>} */
    const out = {};
    for (let i = 0; i < 60; i++) {
        // a line of storms from Texas to the Great Lakes, with a few strays
        const along = rand(), off = (rand() - 0.5) * (rand() < 0.15 ? 9 : 2.4);
        const when = new Date(now - (5 + i * i * 0.5) * 1000).toISOString();
        out[`geo_location.sample_strike_${i + 1}`] = {
            state: String(Math.round(50 + rand() * 900)), last_changed: when, last_updated: when,
            attributes: { latitude: +(31 + along * 13 + off).toFixed(3), longitude: +(-99 + along * 14 - off).toFixed(3), source: 'sample_lightning', friendly_name: `Lightning strike ${i + 1}`, unit_of_measurement: 'km', publication_date: when }
        };
    }
    QUAKES.forEach(([name, latitude, longitude], i) => {
        const when = new Date(now - (20 + i * 95) * 60000).toISOString();
        out[`geo_location.sample_quake_${i + 1}`] = {
            state: String(Math.round(500 + rand() * 8000)), last_changed: when, last_updated: when,
            attributes: { latitude, longitude, source: 'sample_earthquakes', friendly_name: name, unit_of_measurement: 'km', time: when }
        };
    });
    return out;
}

/** Whether a render_template message is the card's list of geo_location entities */
export const isGeoTemplate = (/** @type {any} */ msg) => typeof msg?.template === 'string' && msg.template.includes('states.geo_location');

/**
 * What Home Assistant answers to GEO_TEMPLATE for these states: `geo:` and a row
 * `id|lat|lon|time|source|name` per entity, newest change first, at most `max`.
 * @param {Record<string, any>} states @param {{ sources?: string[], max?: number }} [variables]
 * @returns {string}
 */
export function geoRows(states, { sources = [], max = 200 } = {}) {
    const rows = [];
    for (const [id, s] of Object.entries(states)) {
        if (!id.startsWith('geo_location.')) continue;
        const a = s?.attributes ?? {};
        if (typeof a.latitude !== 'number' || typeof a.longitude !== 'number') continue;
        if (sources.length && !sources.includes(a.source)) continue;
        const changed = Date.parse(s.last_changed) || 0;
        const time = Date.parse(a.publication_date ?? a.time ?? a.from_date ?? '') || changed;
        rows.push({ changed, text: [id, a.latitude, a.longitude, time / 1000, a.source ?? '', String(a.friendly_name ?? id).replace(/\|/g, '/').replace(/\n/g, ' ')].join('|') });
    }
    rows.sort((x, y) => y.changed - x.changed);
    return `geo:${rows.slice(0, max).map((r) => r.text).join('\n')}`;
}
