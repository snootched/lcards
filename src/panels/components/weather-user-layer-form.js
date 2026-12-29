/**
 * @fileoverview A user's own weather layer as the Weather sources page edits it.
 *
 * The page's form holds a flat draft (name, address, what it covers, how often);
 * the integration keeps a catalogue entry (`fetch`, `time`, `coverage`, a source
 * with its credit). These pure functions go between the two and say what a
 * draft still lacks, so the form can be tested without a browser. The
 * integration checks everything again (policy.py `read_user_layer`): this is
 * only so the form can explain itself before it sends.
 *
 * @module panels/components/weather-user-layer-form
 */

export const USER_PREFIX = 'user_';
/** A user layer is checked no more often than this (minutes); the integration enforces it */
export const MIN_REFRESH_MINUTES = 5;

/** Spacing of frames, and how far back they are kept */
export const STEP_CHOICES = [['PT5M', '5 minutes'], ['PT10M', '10 minutes'], ['PT15M', '15 minutes'], ['PT30M', '30 minutes'], ['PT1H', '1 hour'], ['PT3H', '3 hours'], ['PT6H', '6 hours'], ['P1D', '1 day']];
export const HISTORY_CHOICES = [['PT0S', 'Only the newest'], ['PT3H', '3 hours'], ['PT12H', '12 hours'], ['P1D', '1 day'], ['P3D', '3 days'], ['P7D', '7 days']];

/** @param {string} iso @returns {number} seconds, 0 for anything else */
function seconds(iso) {
    const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso ?? '');
    return m ? (Number(m[1] ?? 0) * 86400) + (Number(m[2] ?? 0) * 3600) + (Number(m[3] ?? 0) * 60) + Number(m[4] ?? 0) : 0;
}

/** @param {number} s @returns {string} an ISO 8601 duration */
function iso(s) {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return `P${d ? `${d}D` : ''}${h || m ? `T${h ? `${h}H` : ''}${m ? `${m}M` : ''}` : ''}` || 'PT0S';
}

/**
 * A layer id from a name: `user_` and the name's letters and digits.
 * @param {string} name @returns {string} `user_` alone when the name has none
 */
export function userLayerId(name) {
    const slug = String(name ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40).replace(/_+$/, '');
    return `${USER_PREFIX}${slug}`;
}

/**
 * @typedef {Object} UserLayerDraft
 * @property {string} id - empty for a new layer (it comes from the name)
 * @property {string} name @property {'overlay' | 'field'} kind
 * @property {'xyz' | 'wms' | 'image'} type @property {string} url
 * @property {'1.3.0' | '1.1.1'} version - wms @property {string} wmsLayers - wms: the LAYERS value
 * @property {'equirectangular' | 'web_mercator'} projection - wms and image; tiles are always Web Mercator
 * @property {boolean} box - covers a box, not the globe
 * @property {number | null} west @property {number | null} south @property {number | null} east @property {number | null} north
 * @property {'latest' | 'dated'} mode @property {string} step @property {string} history
 * @property {number} refresh - minutes
 * @property {string} replaces - a built-in layer id, or empty for a layer of its own
 * @property {string} credit @property {string} creditUrl
 * @property {boolean} needsKey @property {'query' | 'header'} keyIn @property {string} keyName
 * @property {string} key - a key typed in the form: sent with a test, saved with the layer, never part of the layer itself
 * @property {boolean} rights - the user confirmed they may use the source
 */

/** @returns {UserLayerDraft} */
export function emptyDraft() {
    return {
        id: '', name: '', kind: 'overlay', type: 'xyz', url: '', version: '1.3.0', wmsLayers: '', projection: 'equirectangular',
        box: false, west: null, south: null, east: null, north: null,
        mode: 'latest', step: 'PT10M', history: 'PT3H', refresh: 10, replaces: '',
        credit: '', creditUrl: '', needsKey: false, keyIn: 'query', keyName: '', key: '', rights: false
    };
}

// Parameter names that mean a key (policy.py `key_problem` is the rule; this is so the form can say it first)
const KEY_NAMES = new Set(['key', 'apikey', 'appkey', 'appid', 'accesskey', 'licensekey', 'licencekey', 'subscriptionkey', 'xapikey', 'token', 'accesstoken', 'authtoken', 'apitoken', 'auth', 'authorization', 'secret', 'clientsecret', 'apisecret', 'password', 'passwd', 'pwd', 'sig', 'signature']);
const KEY_WORDS = ['key', 'token', 'secret', 'password'];

/**
 * The parameter of an address that holds a key, if any: a key goes in the key field, never in the address.
 * @param {string} url @returns {string | null} the parameter's name as written
 */
export function keyInAddress(url) {
    const query = String(url ?? '').split('#')[0].split('?').slice(1).join('?');
    for (const part of query.split('&')) {
        let name = part.split('=')[0];
        try { name = decodeURIComponent(name.replace(/\+/g, ' ')); } catch { /* as written */ }
        const words = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
        if (KEY_NAMES.has(words.join('')) || KEY_WORDS.includes(words[words.length - 1])) return name;
    }
    return null;
}

/**
 * A working example to start from: NASA's Earth at night as map tiles (a
 * picture that never changes, so a test always has something to show).
 * The user still confirms their right to use it.
 * @returns {UserLayerDraft}
 */
export function exampleDraft() {
    return {
        ...emptyDraft(),
        name: 'Earth at night', kind: 'field', type: 'xyz',
        url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png',
        mode: 'latest', step: 'P1D', history: 'PT0S', refresh: 1440,
        credit: 'We acknowledge the use of imagery provided by services from NASA\'s Global Imagery Browse Services (GIBS), part of NASA\'s Earth Science Data and Information System (ESDIS).',
        creditUrl: 'https://www.earthdata.nasa.gov/gibs'
    };
}

/**
 * The draft of a stored layer, to edit it.
 * @param {string} id @param {any} layer @param {any} source
 * @returns {UserLayerDraft}
 */
export function draftFromLayer(id, layer, source) {
    const fetch = layer?.fetch ?? {}, time = layer?.time ?? {};
    const box = Array.isArray(layer?.coverage) ? layer.coverage : null;
    return {
        ...emptyDraft(),
        id, name: layer?.name ?? '', kind: layer?.kind === 'field' ? 'field' : 'overlay',
        type: ['xyz', 'wms', 'image'].includes(fetch.type) ? fetch.type : 'xyz', url: fetch.url ?? '',
        version: fetch.version === '1.1.1' ? '1.1.1' : '1.3.0', wmsLayers: fetch.params?.LAYERS ?? '',
        // (tiles are always Web Mercator: the form's own choice is for the other types)
        projection: fetch.type !== 'xyz' && fetch.projection === 'web_mercator' ? 'web_mercator' : 'equirectangular',
        box: !!box, west: box?.[0] ?? null, south: box?.[1] ?? null, east: box?.[2] ?? null, north: box?.[3] ?? null,
        mode: time.mode === 'dated' ? 'dated' : 'latest', step: time.step ?? 'PT10M', history: layer?.history ?? 'PT3H',
        refresh: Math.max(MIN_REFRESH_MINUTES, Math.round((layer?.refresh ?? 600) / 60)), replaces: layer?.replaces ?? '',
        credit: source?.credit ?? '', creditUrl: source?.url ?? '',
        needsKey: !!source?.requires_key, keyIn: source?.auth?.in === 'header' ? 'header' : 'query', keyName: source?.auth?.name ?? '',
        // (a stored layer was confirmed when it was added; changing it asks again)
        rights: false
    };
}

/**
 * What a draft still lacks, in the form's words, by field.
 * @param {UserLayerDraft} d @param {{ taken?: string[], allowLocal?: boolean }} [o] - ids in use; whether local sources are allowed
 * @returns {Record<string, string>} empty when the draft can be sent
 */
export function draftProblems(d, { taken = [], allowLocal = false } = {}) {
    /** @type {Record<string, string>} */
    const out = {};
    const id = d.id || userLayerId(d.name);
    if (!d.name.trim()) out.name = 'Give the layer a name.';
    else if (id === USER_PREFIX) out.name = 'The name needs a letter or a digit.';
    else if (!d.id && taken.includes(id)) out.name = 'Another layer has this name.';
    const url = d.url.trim();
    if (!url) out.url = 'Enter the address.';
    else if (!(allowLocal ? /^https?:\/\//i : /^https:\/\//i).test(url)) out.url = 'The address must start with https://';
    else if (d.type === 'xyz' && !['{z}', '{x}', '{y}'].every((t) => url.includes(t))) out.url = 'A tile address holds {z}, {x} and {y}.';
    else if (d.mode === 'dated' && d.type !== 'wms' && !/\{(time|date)\}/.test(url)) out.url = 'A dated source holds {time} or {date} in its address.';
    else if (d.mode === 'latest' && /\{(time|date)\}/.test(url)) out.url = 'This address holds a time: choose "A picture for each time".';
    else if (keyInAddress(url)) out.url = `The address holds a key ("${keyInAddress(url)}"). Take it out, switch on "The source needs a key" and enter it there: a key in the address is not kept secret.`;
    if (d.type === 'wms' && !d.wmsLayers.trim()) out.wmsLayers = 'Enter the WMS layer name.';
    if (d.box) {
        const n = [d.west, d.south, d.east, d.north];
        if (!n.every((v) => typeof v === 'number' && Number.isFinite(v))) out.box = 'Enter all four edges of the box.';
        else if (!(/** @type {number} */ (d.east) > /** @type {number} */ (d.west) && /** @type {number} */ (d.north) > /** @type {number} */ (d.south))) out.box = 'East must be greater than west, and north greater than south (a box cannot cross 180 degrees).';
        else if (/** @type {number} */ (d.west) < -180 || /** @type {number} */ (d.east) > 180 || /** @type {number} */ (d.south) < -90 || /** @type {number} */ (d.north) > 90) out.box = 'Longitude runs -180 to 180 and latitude -90 to 90.';
    }
    if (!(d.refresh >= MIN_REFRESH_MINUTES)) out.refresh = `Check no more often than every ${MIN_REFRESH_MINUTES} minutes.`;
    if (!d.credit.trim()) out.credit = 'The credit text is required: the source tag shows it.';
    if (!/^https:\/\/\S+$/i.test(d.creditUrl.trim())) out.creditUrl = 'Link the source or its terms (an https:// address).';
    if (d.needsKey && !/^[A-Za-z0-9_-]{1,64}$/.test(d.keyName.trim())) out.keyName = 'Enter the name the key is sent under.';
    if (!d.rights) out.rights = 'Confirm that you may use this source.';
    return out;
}

/**
 * The catalogue entry a draft means, as `lcards/weather/settings/set` takes it.
 * @param {UserLayerDraft} d
 * @returns {{ id: string, entry: { layer: any, source: any, confirm_rights: boolean } }}
 */
export function layerFromDraft(d) {
    const id = d.id || userLayerId(d.name);
    const step = seconds(d.step) || 600;
    /** @type {any} */
    const fetch = { type: d.type, url: d.url.trim(), projection: d.type === 'xyz' ? 'web_mercator' : d.projection };
    if (d.type === 'wms') {
        fetch.version = d.version;
        fetch.params = { LAYERS: d.wmsLayers.trim(), ...(d.mode === 'dated' ? { TIME: '{time}' } : {}) };
    }
    const time = d.mode === 'dated'
        ? { mode: 'dated', basis: 'observed', step: iso(step), lag: iso(step), max_gap: iso(step * 2), ...(seconds(d.history) ? { past: d.history } : {}) }
        // (a single picture says when it changed; tiles and a WMS do not, so their time is when they were fetched)
        : (d.type === 'image' ? { mode: 'latest', basis: 'published', from: 'last_modified', step: iso(step) } : { mode: 'latest', basis: 'fetched', from: 'fetched', step: iso(step) });
    /** @type {any} */
    const layer = {
        name: d.name.trim(), kind: d.kind, source: id, fetch, time,
        refresh: Math.round(Math.max(MIN_REFRESH_MINUTES, d.refresh) * 60), history: d.history,
        coverage: d.box ? [d.west, d.south, d.east, d.north] : 'global',
        // a layer of a box is a picture of its box: every pixel where it has data
        ...(d.box ? { extent: 'coverage' } : {}),
        ...(d.replaces ? { replaces: d.replaces } : {})
    };
    /** @type {any} */
    const source = { name: d.name.trim(), url: d.creditUrl.trim(), credit: d.credit.trim(), credit_short: d.credit.trim().slice(0, 120), requires_key: d.needsKey };
    if (d.needsKey) source.auth = { in: d.keyIn, name: d.keyName.trim() };
    return { id, entry: { layer, source, confirm_rights: d.rights } };
}

/**
 * @typedef {Object} AreaFeedDraft - an area feed of the user's own (outlines on a map): a GeoJSON address
 * @property {string} name @property {string} url
 * @property {string} credit @property {string} creditUrl @property {boolean} rights
 */

/** @returns {AreaFeedDraft} */
export function emptyAreaDraft() {
    return { name: '', url: '', credit: '', creditUrl: '', rights: false };
}

/** The id of a feed made of an entity's alerts, from its name (areas.py ENTITY_PREFIX) @param {string} name */
export function entityFeedId(name) {
    return `entity_${userLayerId(name).slice(USER_PREFIX.length)}`.slice(0, 48).replace(/_+$/, name.trim() ? '' : '_');
}

/** A feed made of an entity's alerts that has nothing yet @returns {{ name: string, entity: string, place: string }} */
export function emptyEntityDraft() {
    return { name: '', entity: '', place: 'zone.home' };
}

/**
 * What a feed from an entity still lacks, by field (the integration checks again: areas.py read_entity_feed).
 * @param {{ name: string, entity: string, place: string }} d @param {string[]} [taken]
 * @returns {Record<string, string>}
 */
export function entityDraftProblems(d, taken = []) {
    /** @type {Record<string, string>} */
    const out = {};
    const id = entityFeedId(d.name);
    if (!d.name.trim()) out.name = 'Give the feed a name.';
    else if (!/^entity_[a-z0-9]/.test(id)) out.name = 'The name needs a letter or a digit.';
    else if (taken.includes(id)) out.name = 'Another feed has this name.';
    if (!/^(sensor|binary_sensor)\./.test(d.entity)) out.entity = 'Pick the sensor that holds the alerts.';
    if (!/^(zone|person|device_tracker)\./.test(d.place)) out.place = 'Pick the place its alerts are for.';
    return out;
}

/**
 * What an area feed draft still lacks, by field (the integration checks again: areas.py read_user_feed).
 * @param {AreaFeedDraft} d @param {{ taken?: string[], allowLocal?: boolean }} [o]
 * @returns {Record<string, string>}
 */
export function areaDraftProblems(d, { taken = [], allowLocal = false } = {}) {
    /** @type {Record<string, string>} */
    const out = {};
    const id = userLayerId(d.name);
    if (!d.name.trim()) out.name = 'Give the feed a name.';
    else if (id === USER_PREFIX) out.name = 'The name needs a letter or a digit.';
    else if (taken.includes(id)) out.name = 'Another feed has this name.';
    const url = d.url.trim();
    if (!url) out.url = 'Enter the address.';
    else if (!(allowLocal ? /^https?:\/\//i : /^https:\/\//i).test(url)) out.url = 'The address must start with https://';
    else if (keyInAddress(url)) out.url = `The address holds a key ("${keyInAddress(url)}"). A feed of your own cannot use a key: an address is not kept secret.`;
    if (!d.credit.trim()) out.credit = 'The credit text is required.';
    if (!/^https:\/\/\S+$/i.test(d.creditUrl.trim())) out.creditUrl = 'Link the source or its terms (an https:// address).';
    if (!d.rights) out.rights = 'Confirm that you may use this source.';
    return out;
}
