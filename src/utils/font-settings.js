/**
 * The font manager's record rules, for the Fonts tab to check before it saves. The
 * same rules as custom_components/lcards/fonts.py (clean_record, slug_key,
 * safe_file_name), which the backend applies on save; tests/support/fonts.test.js
 * runs both on the same cases. Pure: no DOM, no Home Assistant.
 *
 * @module utils/font-settings
 */

export const RECORD_VERSION = 1;
export const FONT_EXTENSIONS = Object.freeze(['.ttf', '.otf', '.woff', '.woff2']);
export const MAX_FONT_BYTES = 10 * 1024 * 1024;
export const MAX_FACES = 16;
export const MAX_ALIASES = 8;
export const USER_KEY_PREFIX = 'lcards_user_';
const USER_KEY_RE = /^lcards_user_[a-z0-9_]{1,40}$/;
const ALIAS_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{0,39}$/;
export const GENERIC_FAMILIES = Object.freeze(new Set([
    'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif',
    'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong',
    'inherit', 'initial', 'unset', 'revert', 'revert-layer', 'default',
]));
/** metrics key → [CSS descriptor, min %, max %] */
export const METRICS = Object.freeze({
    size_adjust: ['size-adjust', 50, 200],
    ascent: ['ascent-override', 0, 150],
    descent: ['descent-override', 0, 150],
    line_gap: ['line-gap-override', 0, 150],
});

/** @typedef {{file: string, weight: number, style: 'normal'|'italic'}} FontFaceEntry */
/** @typedef {{name?: string, aliases: string[], faces: FontFaceEntry[], metrics?: Record<string, number>, stands_in_for?: string[]}} FontEntry */
/** @typedef {{displayName?: string, status?: string}} ManifestFont */

/**
 * A file name safe for the fonts folder, or null (as fonts.py safe_file_name).
 * @param {unknown} name
 * @returns {string | null}
 */
export function safeFileName(name) {
    if (typeof name !== 'string') return null;
    const base = (name.split(/[\\/]/).pop() ?? '').trim().replace(/[^A-Za-z0-9 ._-]/g, '').replace(/^[. ]+/, '');
    if (!base || base.length > 100) return null;
    if (!FONT_EXTENSIONS.some((ext) => base.toLowerCase().endsWith(ext))) return null;
    return base;
}

/** @param {unknown} name */
export const isBareFileName = (name) => typeof name === 'string' && safeFileName(name) === name;

/**
 * A new user font key from a display name, unique among `taken` (as fonts.py slug_key).
 * @param {string} name
 * @param {Iterable<string>} [taken]
 */
export function slugKey(name, taken = []) {
    const used = new Set(taken);
    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40).replace(/^_+|_+$/g, '') || 'font';
    let key = `${USER_KEY_PREFIX}${slug}`;
    for (let n = 2; used.has(key); n++) {
        const suffix = `_${n}`;
        key = `${USER_KEY_PREFIX}${slug.slice(0, 40 - suffix.length)}${suffix}`;
    }
    return key;
}

/**
 * Lower-case names an alias may not take (as fonts.py reserved_family_names).
 * @param {Record<string, ManifestFont>} manifest
 */
export function reservedFamilyNames(manifest) {
    const names = new Set(Object.keys(manifest).map((k) => k.toLowerCase()));
    for (const f of Object.values(manifest)) if (f.status === 'shipped' && f.displayName) names.add(f.displayName.toLowerCase());
    return names;
}

/**
 * @param {unknown} value
 * @param {number} lo
 * @param {number} hi
 * @param {string} what
 */
function number(value, lo, hi, what) {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${what} must be a number`);
    if (value < lo || value > hi) throw new Error(`${what} must be from ${lo} to ${hi}`);
    return value;
}

/**
 * Check the fonts map the tab is about to save; throws an Error with the same message
 * the backend would send (as fonts.py clean_record). Returns the cleaned map.
 * @param {Record<string, any>} fonts
 * @param {Record<string, ManifestFont>} manifest - src/assets/fonts/fonts.json `fonts`
 * @returns {Record<string, FontEntry>}
 */
export function checkFonts(fonts, manifest) {
    if (!fonts || typeof fonts !== 'object' || Array.isArray(fonts)) throw new Error('fonts must be a map of font keys');
    const byof = new Set(Object.entries(manifest).filter(([, f]) => f.status === 'byof').map(([k]) => k));
    const reserved = reservedFamilyNames(manifest);
    /** @type {Map<string, string>} */
    const seen = new Map();
    /** @type {Map<string, string>} bring-your-own key -> the user font standing in for it */
    const standing = new Map();
    /** @type {Record<string, FontEntry>} */
    const out = {};
    for (const [key, entry] of Object.entries(fonts)) {
        if (!(byof.has(key) || USER_KEY_RE.test(key))) throw new Error(`${key}: not a bring-your-own font key or a lcards_user_ key`);
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(`${key}: must be a map`);
        /** @type {FontEntry} */
        const clean = { aliases: [], faces: [] };
        if (key.startsWith(USER_KEY_PREFIX)) {
            const name = typeof entry.name === 'string' ? entry.name.trim() : '';
            if (!name || name.length > 60) throw new Error(`${key}: needs a name of 1 to 60 characters`);
            clean.name = name;
        }
        const aliases = entry.aliases ?? [];
        if (!Array.isArray(aliases) || aliases.length > MAX_ALIASES) throw new Error(`${key}: at most ${MAX_ALIASES} other names`);
        for (const raw of aliases) {
            if (typeof raw !== 'string' || !ALIAS_RE.test(raw.trim())) throw new Error(`${key}: "${raw}": other names use 1 to 40 letters, digits, spaces and hyphens`);
            const alias = raw.trim();
            const low = alias.toLowerCase();
            if (low.startsWith('lcards_')) throw new Error(`${key}: "${alias}": other names can't start with lcards_`);
            if (GENERIC_FAMILIES.has(low)) throw new Error(`${key}: "${alias}" is a CSS keyword`);
            if (reserved.has(low)) throw new Error(`${key}: "${alias}" is a font LCARdS includes`);
            if (seen.has(low)) throw new Error(`${key}: "${alias}" is already used by ${seen.get(low)}`);
            seen.set(low, key);
            clean.aliases.push(alias);
        }
        const faces = entry.faces ?? [];
        if (!Array.isArray(faces) || faces.length > MAX_FACES) throw new Error(`${key}: at most ${MAX_FACES} files`);
        const slots = new Set();
        for (const face of faces) {
            if (!face || typeof face !== 'object' || !isBareFileName(face.file)) throw new Error(`${key}: a file must be a font file name in the fonts folder`);
            const weight = Math.trunc(number(face.weight ?? 400, 1, 1000, `${key}: weight`));
            const style = face.style ?? 'normal';
            if (style !== 'normal' && style !== 'italic') throw new Error(`${key}: style must be normal or italic`);
            if (slots.has(`${weight} ${style}`)) throw new Error(`${key}: two files for weight ${weight} ${style}`);
            slots.add(`${weight} ${style}`);
            clean.faces.push({ file: face.file, weight, style });
        }
        const metrics = entry.metrics ?? {};
        if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) throw new Error(`${key}: metrics must be a map`);
        /** @type {Record<string, number>} */
        const cleanMetrics = {};
        for (const [m, value] of Object.entries(metrics)) {
            if (!(m in METRICS)) throw new Error(`${key}: unknown metric ${m}`);
            if (value === null || value === undefined) continue;
            const [, lo, hi] = /** @type {[string, number, number]} */ (METRICS[/** @type {keyof typeof METRICS} */ (m)]);
            cleanMetrics[m] = number(value, lo, hi, `${key}: ${m}`);
        }
        if (Object.keys(cleanMetrics).length) clean.metrics = cleanMetrics;
        if (key.startsWith(USER_KEY_PREFIX)) {
            const stands = entry.stands_in_for ?? [];
            if (!Array.isArray(stands)) throw new Error(`${key}: stands_in_for must be a list of bring-your-own font keys`);
            /** @type {string[]} */
            const cleanStands = [];
            for (const target of stands) {
                if (!byof.has(target)) throw new Error(`${key}: ${target} is not a bring-your-own font`);
                if (standing.has(target)) throw new Error(`${key}: ${target} already uses ${standing.get(target)}`);
                standing.set(target, key);
                cleanStands.push(target);
            }
            if (cleanStands.length) clean.stands_in_for = cleanStands;
        }
        out[key] = clean;
    }
    for (const [target, user] of standing) {
        if (out[target]?.faces?.length) throw new Error(`${user}: ${target} has files of its own; remove them first`);
    }
    return out;
}

/**
 * Which fonts use each file: `{file: [keys]}` (as fonts.py files_used).
 * @param {{fonts?: Record<string, FontEntry>}} record
 */
export function filesUsed(record) {
    /** @type {Record<string, string[]>} */
    const used = {};
    for (const [key, entry] of Object.entries(record?.fonts ?? {})) {
        for (const face of entry.faces ?? []) {
            (used[face.file] ??= []);
            if (!used[face.file].includes(key)) used[face.file].push(key);
        }
    }
    return used;
}

/** Free slots for another file of a font, in the order people add them. */
const SLOTS = [[400, 'normal'], [700, 'normal'], [400, 'italic'], [700, 'italic'], [300, 'normal'], [500, 'normal'],
    [600, 'normal'], [800, 'normal'], [900, 'normal'], [100, 'normal'], [200, 'normal']];

/**
 * Add a file to a font without replacing one: in its own weight and style when that
 * is free, else the next free slot (the user can change it in the row).
 * @param {{file: string, weight: number, style: 'normal'|'italic'}[]} faces
 * @param {{file: string, weight: number, style: 'normal'|'italic'}} face
 */
export function placeFace(faces, face) {
    const taken = new Set(faces.map((f) => `${f.weight} ${f.style}`));
    if (!taken.has(`${face.weight} ${face.style}`)) return [...faces, face];
    const slot = SLOTS.find(([w, st]) => !taken.has(`${w} ${st}`));
    return slot ? [...faces, { ...face, weight: /** @type {number} */ (slot[0]), style: /** @type {'normal'|'italic'} */ (slot[1]) }] : faces;
}

