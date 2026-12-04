/**
 * @fileoverview LCARdS Fonts tab: the font manager (LCARdS Config > Fonts).
 *
 * Users work with fonts, not files; no file copying or YAML:
 * - HA-LCARS theme fonts: Antonio comes with LCARdS; "Add Tungsten" uploads the theme's
 *   preferred font and sets it up with HA-LCARS's own weights and size.
 * - Add fonts (admin): .ttf .otf .woff .woff2, up to 10 MB. Each file becomes a font by
 *   itself: named after a bring-your-own key, it is that font; the family of one of your
 *   fonts, it joins it (another weight); else a new font named after its family.
 * - Your fonts: every font the user has, their own (lcards_user_*) and the bring-your-own
 *   fonts given a file. Each: preview beside Antonio, key, name, "Stands in for" (the
 *   bring-your-own fonts it draws too, so one font can serve several), files (weight,
 *   style), other names (like Tungsten), size and spacing.
 * - Bring your own fonts: the checklist of the ones LCARdS can't include: its own file,
 *   one of your fonts standing in (Clear), or not set.
 * - Included fonts (read-only) and the files in the folder (housekeeping, Make a font).
 *
 * Every change saves at once (lcards/fonts/save); the backend makes the stylesheet every
 * page links (/api/lcards/fonts.css) and tells open dashboards (fonts_changed). The
 * record rules are src/utils/font-settings.js (the backend's fonts.py, mirrored).
 * Non-admins see it read-only.
 *
 * @element lcards-fonts-tab
 */

import { LitElement, html, css, nothing } from 'lit';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { surfaceStyles } from '../../editor/base/surface-styles.js';
import { docsUrl, DOCS } from '../../utils/docs-url.js';
import { copyTextToClipboard } from '../../utils/clipboard-utils.js';
// lcards-message renders HTML; errors can repeat what the user typed (an alias, a file name)
import { escapeHtml } from '../../utils/StringUtils.js';
import { showConfirmDeleteDialog } from '../../views/layout-edit-dialogs.js';
import { showConfirmDialog } from '../../utils/lcards-confirm-dialog.js';
import {
    checkFonts, filesUsed, placeFace, safeFileName, slugKey, FONT_EXTENSIONS, MAX_FONT_BYTES, METRICS, USER_KEY_PREFIX,
} from '../../utils/font-settings.js';
import fontsJson from '../../assets/fonts/fonts.json';
import '../../editor/components/shared/lcards-form-section.js';
import '../../editor/components/shared/lcards-message.js';

/** @typedef {import('../../utils/font-settings.js').FontEntry} FontEntry */
/** @typedef {{file: string, size: number, mtime: number, kind?: string|null, valid?: boolean, native?: boolean, family?: string|null, subfamily?: string|null, weight?: number|null, style?: string|null, error?: string, used_by?: string[]}} FontFileInfo */

const MANIFEST = /** @type {Record<string, {displayName?: string, status?: string}>} */ (fontsJson.fonts);
const FOLDER = '/config/www/lcards/fonts/';
const DEFAULT_SAMPLE = 'TRANSPORTER ROOM 3 · NCC-1701-D · 0123456789 · Warp core status';
/** HA-LCARS's own tungsten.css: Medium at 400, Bold at 700, drawn 20% larger. */
const TUNGSTEN = { key: 'lcards_tungsten', alias: 'Tungsten', metrics: { size_adjust: 120, ascent: 96, descent: 12.5 } };
const LICENSES = { 'OFL-1.1': 'SIL Open Font License', charityware: 'Charityware (notice in the font)' };
/** Font resources users added to their dashboards by hand, which LCARdS now covers. */
const HAND_MADE = {
    antonio: 'A dashboard resource loads Antonio from Google Fonts. LCARdS provides Antonio now, so you can remove that resource.',
    tungsten: 'A dashboard resource loads tungsten.css. Once Tungsten is added here you can remove it; the old files can stay.',
};
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const WEIGHT_NAMES = { 100: 'Thin', 200: 'Extra light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi bold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' };
const METRIC_LABELS = {
    size_adjust: ['Size', 'Scales the font, so it matches Antonio at the same font size'],
    ascent: ['Ascent', 'Space above the baseline, as a share of the font size'],
    descent: ['Descent', 'Space below the baseline, as a share of the font size'],
    line_gap: ['Line gap', 'Extra space between lines'],
};
const UPLOAD_ERRORS = {
    not_a_font: "isn't a font file",
    collection: "is a font collection (.ttc), which isn't supported: add the single font files",
    too_large: 'is larger than 10 MB',
    invalid_file: 'needs to be a .ttf, .otf, .woff or .woff2 file',
    not_admin: 'can only be added by an administrator',
};

/** @param {number} bytes */
const size = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export class LCARdSFontsTab extends LitElement {
    static properties = {
        hass: { type: Object },
        _files: { type: Array, state: true },
        _fonts: { type: Object, state: true },
        _loaded: { type: Boolean, state: true },
        _error: { type: String, state: true },
        _uploads: { type: Array, state: true },
        _sample: { type: String, state: true },
        _handMade: { type: Array, state: true },
        _dragging: { type: Boolean, state: true },
    };

    constructor() {
        super();
        /** @type {any} */
        this.hass = undefined;
        /** @type {FontFileInfo[]} */
        this._files = [];
        /** @type {Record<string, FontEntry>} */
        this._fonts = {};
        this._loaded = false;
        this._error = '';
        /** @type {{name: string, state: 'uploading'|'done'|'error', message?: string}[]} */
        this._uploads = [];
        this._sample = DEFAULT_SAMPLE;
        /** @type {{kind: 'antonio'|'tungsten', url: string}[]} */
        this._handMade = [];
        this._dragging = false;
        /** @type {((files: File[]) => void) | null} what the file picker's choice is for */
        this._pickFor = null;
        /** @type {ReturnType<typeof setTimeout> | undefined} */
        this._saveTimer = undefined;
        this._onFontsChanged = () => { if (!this._saving) this._load(); };
        this._saving = false;
    }

    connectedCallback() {
        super.connectedCallback();
        window.addEventListener('lcards-fonts-changed', this._onFontsChanged);
        this._load();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        window.removeEventListener('lcards-fonts-changed', this._onFontsChanged);
        clearTimeout(this._saveTimer);
    }

    get _admin() { return this.hass?.user?.is_admin === true; }

    // ── Data ────────────────────────────────────────────────────────────────

    async _load() {
        if (!this.hass?.callWS) return;
        try {
            if (this._admin) {
                const scan = await this.hass.callWS({ type: 'lcards/fonts/scan' });
                this._files = scan.files ?? [];
                this._fonts = scan.record?.fonts ?? {};
                this._findHandMadeResources();
            } else {
                const got = await this.hass.callWS({ type: 'lcards/fonts/get' });
                this._files = Object.entries(got.files ?? {}).map(([file, info]) => ({ file, ...info }));
                this._fonts = got.record?.fonts ?? {};
            }
            this._error = '';
        } catch (err) {
            lcardsLog.warn('[FontsTab] Could not read the fonts:', err);
            this._error = /unknown_command|not found/i.test(String(err?.code ?? err?.message))
                ? 'The LCARdS integration on this Home Assistant has no font manager yet: update it and restart Home Assistant.'
                : `Could not read the fonts: ${err?.message ?? err}`;
        }
        this._loaded = true;
    }

    /** Fonts users set up by hand before LCARdS could (Google Fonts Antonio, HA-LCARS's tungsten.css). */
    async _findHandMadeResources() {
        try {
            const resources = await this.hass.callWS({ type: 'lovelace/resources' });
            this._handMade = (resources ?? []).flatMap((/** @type {any} */ r) => {
                const url = String(r?.url ?? '');
                if (/fonts\.googleapis\.com\/css2?\?[^ ]*family=Antonio/i.test(url)) return [{ kind: 'antonio', url }];
                if (/tungsten\.css(\?|$)/i.test(url)) return [{ kind: 'tungsten', url }];
                return [];
            });
        } catch (err) {
            lcardsLog.debug('[FontsTab] Dashboard resources not listed:', err);
        }
    }

    /**
     * Check and save the fonts map now; the backend tells every page.
     * @param {Record<string, FontEntry>} fonts
     */
    async _save(fonts) {
        clearTimeout(this._saveTimer);
        try {
            checkFonts(fonts, MANIFEST);
        } catch (err) {
            this._error = /** @type {Error} */ (err).message;
            return false;
        }
        this._saving = true;
        try {
            const res = await this.hass.callWS({ type: 'lcards/fonts/save', fonts });
            this._fonts = res.record?.fonts ?? fonts;
            this._error = '';
            this._files = this._files.map((f) => ({ ...f, used_by: filesUsed({ fonts: this._fonts })[f.file] ?? [] }));
            return true;
        } catch (err) {
            this._error = `Not saved: ${/** @type {any} */ (err)?.message ?? err}`;
            return false;
        } finally {
            this._saving = false;
        }
    }

    /**
     * Change one font and save: at once, or after a pause while the user types.
     * @param {string} key
     * @param {Partial<FontEntry> | null} patch - null removes the font from the record
     * @param {{later?: boolean}} [opts]
     */
    _change(key, patch, { later = false } = {}) {
        const fonts = { ...this._fonts };
        if (patch === null) delete fonts[key];
        else fonts[key] = /** @type {FontEntry} */ (Object.assign({ aliases: [], faces: [] }, fonts[key], patch));
        this._fonts = fonts;
        clearTimeout(this._saveTimer);
        if (later) this._saveTimer = setTimeout(() => this._save(this._fonts), 700);
        else this._save(fonts);
    }

    // ── Files ───────────────────────────────────────────────────────────────

    /** @param {(files: File[]) => void} then */
    _pickFiles(then) {
        this._pickFor = then;
        const input = /** @type {HTMLInputElement | null} */ (this.renderRoot.querySelector('#file-input'));
        if (!input) return;
        input.value = '';
        input.click();
    }

    /** @param {Event} ev */
    _onPicked(ev) {
        const input = /** @type {HTMLInputElement} */ (ev.target);
        const files = [...(input.files ?? [])];
        const then = this._pickFor ?? ((/** @type {File[]} */ f) => this._upload(f));
        this._pickFor = null;
        if (files.length) then(files);
    }

    /** @param {DragEvent} ev */
    _onDrop(ev) {
        ev.preventDefault();
        this._dragging = false;
        const files = [...(ev.dataTransfer?.files ?? [])];
        if (files.length && this._admin) this._upload(files);
    }

    /**
     * Upload files to the fonts folder; returns the ones that arrived. With `assign`
     * (the Add fonts box) each becomes a font by itself (_autoAssign).
     * @param {File[]} files
     * @param {{assign?: boolean}} [opts]
     * @returns {Promise<FontFileInfo[]>}
     */
    async _upload(files, { assign = true } = {}) {
        /** @type {FontFileInfo[]} */
        const done = [];
        for (const file of files) {
            const name = safeFileName(file.name);
            const entry = { name: file.name, state: /** @type {'uploading'|'done'|'error'} */ ('uploading'), message: '' };
            this._uploads = [...this._uploads.filter((u) => u.name !== file.name), entry];
            const fail = (/** @type {string} */ message) => { entry.state = 'error'; entry.message = message; this._uploads = [...this._uploads]; };
            if (!name) { fail(`${file.name} ${UPLOAD_ERRORS.invalid_file}`); continue; }
            if (file.size > MAX_FONT_BYTES) { fail(`${file.name} ${UPLOAD_ERRORS.too_large}`); continue; }
            let res = await this._post(file, name, false);
            if (res.status === 409) {
                const users = this._files.find((f) => f.file === name)?.used_by ?? [];
                const ok = await showConfirmDialog({
                    title: `Replace ${name}?`,
                    message: users.length
                        ? `${name} is already in the fonts folder and is used by ${users.map((k) => this._fontName(k)).join(', ')}. Cards using it change to the new file.`
                        : `${name} is already in the fonts folder.`,
                    confirmText: 'Replace',
                    startEl: this,
                });
                if (!ok) { this._uploads = this._uploads.filter((u) => u !== entry); continue; }
                res = await this._post(file, name, true);
            }
            if (res.status !== 200) {
                fail(`${name} ${UPLOAD_ERRORS[/** @type {keyof typeof UPLOAD_ERRORS} */ (res.body?.code)] ?? `could not be added (${res.body?.message ?? res.status})`}`);
                continue;
            }
            entry.state = 'done';
            entry.message = `${name} added${res.body?.family ? ` (${res.body.family}${res.body.subfamily ? ` ${res.body.subfamily}` : ''})` : ''}`;
            this._uploads = [...this._uploads];
            done.push(res.body);
        }
        await this._load();
        if (assign && done.length) {
            const result = await this._autoAssign(done);
            for (const u of this._uploads) {
                const info = done.find((d) => d.file === safeFileName(u.name));
                if (u.state === 'done' && info && result[info.file]) u.message = `${info.file} ${result[info.file]}`;
            }
            this._uploads = [...this._uploads];
        }
        return done;
    }

    /**
     * @param {File} file
     * @param {string} name
     * @param {boolean} overwrite
     * @returns {Promise<{status: number, body: any}>}
     */
    async _post(file, name, overwrite) {
        const form = new FormData();
        form.append('file', file, name);
        try {
            const res = await this.hass.fetchWithAuth(`/api/lcards/fonts/upload${overwrite ? '?overwrite=1' : ''}`, { method: 'POST', body: form });
            return { status: res.status, body: await res.json().catch(() => null) };
        } catch (err) {
            return { status: 0, body: { message: String(/** @type {any} */ (err)?.message ?? err) } };
        }
    }

    /** @param {FontFileInfo} file */
    async _deleteFile(file) {
        const users = file.used_by ?? [];
        const usedBy = this._usedBy(file);
        const ok = await showConfirmDeleteDialog({
            title: `Delete ${file.file}?`,
            message: usedBy
                ? `Used by ${usedBy}: it shows Antonio until you give it another file. The file is deleted from ${FOLDER}.`
                : `The file is deleted from ${FOLDER}.`,
        });
        if (!ok) return;
        try {
            await this.hass.callWS({ type: 'lcards/fonts/delete', file: file.file, force: users.length > 0 });
        } catch (err) {
            this._error = `Not deleted: ${/** @type {any} */ (err)?.message ?? err}`;
        }
        await this._load();
    }

    // ── Fonts ───────────────────────────────────────────────────────────────

    /** @param {string} key */
    _fontName(key) {
        return this._fonts[key]?.name || MANIFEST[key]?.displayName || key;
    }

    /**
     * The fonts that use a file: from the record, or a bring-your-own key by its name.
     * @param {FontFileInfo} f
     */
    _usedBy(f) {
        const names = (f.used_by ?? []).map((k) => this._fontName(k));
        const stem = f.file.replace(/\.(woff2?|otf|ttf)$/i, '');
        if (MANIFEST[stem]?.status === 'byof' && !(this._fonts[stem]?.faces ?? []).length) names.push(`${this._fontName(stem)} (named after it)`);
        return names.join(', ');
    }

    /** @param {string} name */
    _present(name) { return this._files.some((f) => f.file === name); }

    /** A face for a newly picked file: its weight and style from the file, else regular. */
    /** @param {FontFileInfo | undefined} info */
    _faceFor(info) {
        const weight = info?.weight && info.weight >= 1 && info.weight <= 1000 ? Math.round(info.weight / 100) * 100 || 400 : 400;
        return { file: info?.file ?? '', weight, style: /** @type {'normal'|'italic'} */ (info?.style === 'italic' ? 'italic' : 'normal') };
    }

    /**
     * A bring-your-own key's file named after it (the old way: lcards_swiss_911.otf), if any.
     * @param {string} key
     */
    _ownFile(key) {
        if (MANIFEST[key]?.status !== 'byof') return undefined;
        return ['woff2', 'otf', 'ttf'].map((ext) => `${key}.${ext}`).find((f) => this._present(f));
    }

    /** @param {string | undefined} file */
    _familyOf(file) { return this._files.find((f) => f.file === file)?.family ?? undefined; }

    /**
     * Every font the user has: their own (lcards_user_*) and the bring-your-own fonts
     * given a file (in the record, or a file named after the key), by name.
     */
    _yourFontKeys() {
        const keys = new Set(Object.keys(this._fonts).filter((k) => {
            const e = this._fonts[k];
            return k.startsWith(USER_KEY_PREFIX) || (e.faces ?? []).length || (e.aliases ?? []).length || Object.keys(e.metrics ?? {}).length;
        }));
        for (const [k, f] of Object.entries(MANIFEST)) if (f.status === 'byof' && this._ownFile(k)) keys.add(k);
        return [...keys].sort((a, b) => this._fontName(a).localeCompare(this._fontName(b)));
    }

    /**
     * Uploaded files become fonts: a file named after a bring-your-own key is that font;
     * a file whose family one of your fonts has joins it (another weight); any other
     * starts a new font named after its family (key from the name, made once).
     * @param {FontFileInfo[]} added
     * @returns {Promise<Record<string, string>>} per file, what became of it
     */
    async _autoAssign(added) {
        const fonts = { ...this._fonts };
        /** @type {Record<string, string>} */
        const result = {};
        let changed = false;
        for (const a of added) {
            const stem = a.file.replace(/\.(woff2?|otf|ttf)$/i, '');
            if (MANIFEST[stem]?.status === 'byof') { result[a.file] = `is ${MANIFEST[stem].displayName} (a bring-your-own font, by its file name)`; continue; }
            const using = Object.keys(fonts).filter((k) => (fonts[k].faces ?? []).some((f) => f.file === a.file));
            if (using.length) { result[a.file] = `replaced the file of ${using.map((k) => nameIn(fonts, k)).join(', ')}`; continue; }
            const family = (a.family || stem.replace(/[-_ ]?(regular|bold|italic|medium|light|black|thin|semibold|extrabold|oblique)$/i, '').replace(/[-_]+/g, ' ')).trim().slice(0, 60) || stem.slice(0, 60);
            const lower = family.toLowerCase();
            const face = this._faceFor(a);
            const slot = `${face.weight} ${face.style}`;
            // join a font of the same family only where this weight and style are free: a
            // file is never replaced by one that merely shares its family
            let key = Object.keys(fonts).find((k) => ((fonts[k].name ?? '').toLowerCase() === lower
                || (fonts[k].faces ?? []).some((f) => (this._familyOf(f.file) ?? '').toLowerCase() === lower))
                && !(fonts[k].faces ?? []).some((f) => `${f.weight} ${f.style}` === slot));
            if (key) {
                fonts[key] = { ...fonts[key], faces: [...(fonts[key].faces ?? []), face] };
                result[a.file] = `added to your font ${nameIn(fonts, key)}`;
            } else {
                const names = new Set(Object.keys(fonts).map((k) => nameIn(fonts, k).toLowerCase()));
                let name = family;
                for (let n = 2; names.has(name.toLowerCase()); n++) name = `${family.slice(0, 54)} (${n})`;
                key = slugKey(name, Object.keys(fonts));
                fonts[key] = { name, aliases: [], faces: [face] };
                result[a.file] = `added as your font ${name} (${key})`;
            }
            changed = true;
        }
        if (changed && !(await this._save(fonts))) return {};
        return result;
    }

    /**
     * The user font standing in for a bring-your-own key, if any.
     * @param {string} target
     */
    _standIn(target) {
        return Object.keys(this._fonts).find((k) => (this._fonts[k].stands_in_for ?? []).includes(target));
    }

    /**
     * Let one of your fonts stand in for a bring-your-own font (or stop): cards using
     * that font draw yours. Your font stays as it is.
     * @param {string} key - a user font
     * @param {string[]} targets - the bring-your-own keys it stands in for
     */
    _setStandsIn(key, targets) {
        this._change(key, { stands_in_for: [...new Set(targets)] });
    }

    async _addTungsten() {
        this._pickFiles(async (files) => {
            const added = await this._upload(files, { assign: false });
            if (!added.length) return;
            const entry = this._fonts[TUNGSTEN.key] ?? { aliases: [], faces: [] };
            const faces = dedupeFaces([
                ...entry.faces.filter((f) => !added.some((a) => a.file === f.file)),
                ...added.map((a) => ({ file: a.file, weight: /bold/i.test(`${a.subfamily ?? ''} ${a.file}`) ? 700 : 400, style: /** @type {'normal'} */ ('normal') })),
            ]);
            const aliases = entry.aliases.some((a) => a.toLowerCase() === 'tungsten') ? entry.aliases : [...entry.aliases, TUNGSTEN.alias];
            await this._save({ ...this._fonts, [TUNGSTEN.key]: { ...entry, aliases, faces, metrics: entry.metrics ?? TUNGSTEN.metrics } });
        });
    }

    // ── Render ──────────────────────────────────────────────────────────────

    render() {
        if (!this._loaded) return html`<div class="studio-layout"><div class="scrollable-body"><ha-spinner size="small" aria-label="Loading fonts"></ha-spinner></div></div>`;
        const admin = this._admin;
        return html`
            <div class="studio-layout"><div class="scrollable-body">
                <input id="file-input" type="file" multiple hidden accept=${FONT_EXTENSIONS.join(',')} @change=${this._onPicked}>
                ${admin ? nothing : html`<lcards-message type="info" message="Only an administrator can change fonts."></lcards-message>`}
                ${this._error ? html`<lcards-message type="error" .message=${escapeHtml(this._error)}></lcards-message>` : nothing}
                ${this._renderHaLcars(admin)}
                ${admin ? this._renderAdd() : nothing}
                ${this._renderYourFonts(admin)}
                ${this._renderByofChecklist(admin)}
                ${this._renderIncluded()}
                ${this._renderFiles(admin)}
            </div></div>
        `;
    }

    /** @param {boolean} admin */
    _renderHaLcars(admin) {
        const tungstenKey = Object.keys(this._fonts).find((k) => (this._fonts[k].aliases ?? []).some((a) => a.toLowerCase() === 'tungsten'));
        const tungstenReady = tungstenKey && (this._fonts[tungstenKey].faces ?? []).some((f) => this._present(f.file));
        return html`
            <lcards-form-section header="HA-LCARS theme fonts" icon="mdi:palette-outline"
                description="The HA-LCARS theme draws Home Assistant in Tungsten when it's there, else Antonio."
                ?expanded=${true} ?outlined=${true}>
                <div class="status-row">
                    <ha-icon icon="mdi:check-circle-outline" class="ok"></ha-icon>
                    <span><b>Antonio</b>: comes with LCARdS, on every page, without internet.</span>
                </div>
                <div class="status-row">
                    <ha-icon icon=${tungstenReady ? 'mdi:check-circle-outline' : 'mdi:circle-outline'} class=${tungstenReady ? 'ok' : ''}></ha-icon>
                    <span>${tungstenReady
                        ? html`<b>Tungsten</b> (yours): the theme uses it on every page. Change it under ${this._fontName(/** @type {string} */ (tungstenKey))} below.`
                        : html`<b>Tungsten</b>: not added. LCARdS doesn't include it; add the Tungsten Medium and Bold files you have.`}</span>
                    ${admin && !tungstenReady ? html`<ha-button @click=${this._addTungsten}>Add Tungsten</ha-button>` : nothing}
                </div>
                ${this._handMade.map((r) => html`
                    <lcards-message type="info" .message=${HAND_MADE[r.kind]}></lcards-message>
                `)}
                ${this._handMade.length ? html`<div class="actions"><ha-button appearance="plain" href="/config/lovelace/resources">Open dashboard resources</ha-button></div>` : nothing}
            </lcards-form-section>
        `;
    }

    /** The fonts LCARdS ships: their keys for YAML, a sample and the license. Read-only. */
    _renderIncluded() {
        const fonts = Object.entries(MANIFEST).filter(([, f]) => f.status === 'shipped')
            // Antonio (the default) first, then A to Z
            .sort(([a, fa], [b, fb]) => Number(b === 'Antonio') - Number(a === 'Antonio') || String(fa.displayName).localeCompare(String(fb.displayName)));
        return html`
            <lcards-form-section header="Included fonts" icon="mdi:format-font" secondary=${String(fonts.length)}
                description="The fonts that come with LCARdS. Pick them in the card editors, or copy the key into YAML."
                ?outlined=${true}>
                <div class="included" role="table" aria-label="Included fonts">
                    ${fonts.map(([key, f]) => html`
                        <div class="included-row" role="row">
                            <div class="included-name" role="cell">
                                <span>${f.displayName}${key === 'Antonio' ? ' (default)' : ''}</span>
                                <span class="muted">${LICENSES[/** @type {keyof typeof LICENSES} */ (/** @type {any} */ (f).licence)] ?? /** @type {any} */ (f).licence ?? ''}</span>
                            </div>
                            <div class="included-sample" role="cell" style="font-family: '${key}', monospace">${this._sample}</div>
                            <div class="included-key" role="cell">
                                <code>${key}</code>
                                <ha-button appearance="plain" size="s" @click=${() => copyTextToClipboard(key)}>Copy</ha-button>
                            </div>
                        </div>`)}
                </div>
            </lcards-form-section>
        `;
    }

    /** Upload: the files become fonts by themselves (_autoAssign). Admins only. */
    _renderAdd() {
        return html`
            <lcards-form-section header="Add fonts" icon="mdi:upload-outline"
                description="Add font files: each becomes a font you can pick in the card editors, named after the font in the file. Several weights of one font join it."
                ?expanded=${true} ?outlined=${true}>
                <div class="drop-zone ${this._dragging ? 'dragging' : ''}"
                    @dragover=${(/** @type {DragEvent} */ e) => { e.preventDefault(); this._dragging = true; }}
                    @dragleave=${() => { this._dragging = false; }}
                    @drop=${this._onDrop}>
                    <ha-icon icon="mdi:tray-arrow-up"></ha-icon>
                    <span>Drop .ttf, .otf, .woff or .woff2 files here (up to 10 MB each), or</span>
                    <ha-button @click=${() => this._pickFiles((files) => this._upload(files))}>Add font files</ha-button>
                </div>
                ${this._uploads.map((u) => html`
                    <div class="upload ${u.state}">
                        ${u.state === 'uploading' ? html`<ha-spinner size="small" aria-label="Uploading"></ha-spinner>` : html`<ha-icon icon=${u.state === 'done' ? 'mdi:check' : 'mdi:alert-circle-outline'}></ha-icon>`}
                        <span>${u.state === 'uploading' ? `Adding ${u.name}` : u.message}</span>
                    </div>`)}
                <div class="hint">A .ttf or .otf also works in the voice skin and other Android apps; .woff and .woff2 work in browsers only.
                    The files go in <code>${FOLDER}</code>. <a href=${docsUrl(DOCS.fonts)} target="_blank" rel="noopener noreferrer">Fonts docs</a></div>
            </lcards-form-section>
        `;
    }

    /** @param {boolean} admin */
    _renderYourFonts(admin) {
        const keys = this._yourFontKeys();
        return html`
            <lcards-form-section header="Your fonts" icon="mdi:folder-star-outline" secondary=${String(keys.length)}
                description="Pick them in the card editors, or copy the key into YAML. A font can also stand in for a bring-your-own font."
                ?expanded=${true} ?outlined=${true}>
                <ha-selector class="sample"
                    .hass=${this.hass} .required=${false}
                    .label=${'Preview text'}
                    .selector=${{ text: {} }}
                    .value=${this._sample}
                    @value-changed=${(/** @type {CustomEvent} */ e) => { this._sample = e.detail.value || DEFAULT_SAMPLE; }}
                ></ha-selector>
                <div class="nested-sections">
                    ${keys.length ? keys.map((key) => this._renderFontCard(key, admin, keys.length <= 3))
                        : html`<div class="empty-hint">No fonts of your own yet.${admin ? ' Add a font file above.' : ''}</div>`}
                </div>
            </lcards-form-section>
        `;
    }

    /**
     * One of your fonts: preview, key, what it's used as, its files, other names, size.
     * @param {string} key
     * @param {boolean} admin
     * @param {boolean} open
     */
    _renderFontCard(key, admin, open) {
        const entry = this._fonts[key] ?? { aliases: [], faces: [] };
        const byof = MANIFEST[key]?.status === 'byof';
        const faces = entry.faces ?? [];
        const missing = faces.filter((f) => !this._present(f.file)).length;
        const present = faces.length - missing;
        // with none of its own files there, a bring-your-own font falls back to the file
        // named after it (as the stylesheet does), then Antonio
        const own = !present ? this._ownFile(key) : undefined;
        const noFile = !present && !own;
        const status = noFile ? (faces.length ? 'File missing: shows Antonio' : 'No file yet: shows Antonio')
            : own && missing ? `File missing: uses ${own} instead`
            : missing ? `${missing} file${missing > 1 ? 's' : ''} missing` : byof ? 'Bring-your-own font'
            : (entry.stands_in_for ?? []).length ? `Your font, also ${(entry.stands_in_for ?? []).map((k) => this._fontName(k)).join(', ')}` : 'Your font';
        const mine = key.startsWith(USER_KEY_PREFIX);
        const stands = entry.stands_in_for ?? [];
        const yours = this._yourFontKeys();
        // bring-your-own fonts this one could stand in for: not set otherwise, or already its own
        const standOptions = Object.keys(MANIFEST)
            .filter((k) => MANIFEST[k].status === 'byof' && (stands.includes(k) || (!yours.includes(k) && !this._standIn(k))))
            .map((k) => ({ value: k, label: String(MANIFEST[k].displayName) }))
            .sort((x, y) => x.label.localeCompare(y.label));
        return html`
            <lcards-form-section data-key=${key} header=${this._fontName(key)} secondary=${status}
                icon=${noFile || missing ? 'mdi:alert-outline' : 'mdi:check-circle-outline'}
                ?expanded=${open} ?outlined=${true}>
                <div class="preview" aria-label="Preview">
                    <div class="preview-line" style="font-family: '${key}', monospace"><span>${this._sample}</span></div>
                    <div class="preview-line antonio"><span>${this._sample}</span></div>
                    <div class="hint">Above: ${this._fontName(key)}. Below: Antonio at the same size, to compare. The shaded boxes show each line's height.</div>
                </div>
                <div class="key-row">
                    <span>YAML key <code>${key}</code></span>
                    <ha-button appearance="plain" size="s" @click=${() => copyTextToClipboard(key)}>Copy</ha-button>
                </div>
                ${mine && (admin || stands.length) ? html`
                    <ha-selector .hass=${this.hass} .required=${false}
                        .label=${'Stands in for'}
                        .helper=${'Fonts LCARdS no longer includes that this font draws too: cards using them show this font'}
                        .selector=${{ select: { multiple: true, mode: 'dropdown', options: standOptions } }}
                        .value=${stands}
                        ?disabled=${!admin}
                        @value-changed=${(/** @type {CustomEvent} */ e) => this._setStandsIn(key, Array.isArray(e.detail.value) ? e.detail.value : [])}></ha-selector>` : nothing}
                ${key.startsWith(USER_KEY_PREFIX) ? html`
                    <ha-selector .hass=${this.hass} .required=${false}
                        .label=${'Name'}
                        .helper=${'Shown in the font pickers. Renaming keeps the key.'}
                        .selector=${{ text: {} }}
                        .value=${entry.name ?? ''}
                        ?disabled=${!admin}
                        @value-changed=${(/** @type {CustomEvent} */ e) => this._change(key, { name: e.detail.value ?? '' }, { later: true })}
                    ></ha-selector>` : nothing}
                ${own ? html`<div class="hint">Uses <code>${own}</code>, named after the font${missing ? ', because its own file is missing' : ''}. Choose other files below to use them instead.</div>` : nothing}
                ${this._renderFontEditor(key, admin)}
                ${admin && this._fonts[key] ? html`<div class="actions"><ha-button appearance="plain" variant="danger" @click=${() => this._removeFont(key)}>Remove</ha-button></div>` : nothing}
            </lcards-form-section>
        `;
    }

    /** @param {string} key */
    async _removeFont(key) {
        const byof = MANIFEST[key]?.status === 'byof';
        const ok = await showConfirmDialog({
            title: `Remove ${this._fontName(key)}?`,
            message: byof
                ? `Cards using ${key} show Antonio again${this._ownFile(key) ? ` (or ${this._ownFile(key)}, named after it)` : ''}. The files stay in the fonts folder.`
                : `Cards using ${key} show Antonio afterwards. The files stay in the fonts folder.`,
            confirmText: 'Remove',
            destructive: true,
            startEl: this,
        });
        if (ok) this._change(key, null);
    }

    /**
     * The fonts LCARdS no longer includes, at a glance: which have a file, and one of
     * your fonts to stand in for each that hasn't.
     * @param {boolean} admin
     */
    _renderByofChecklist(admin) {
        const keys = Object.entries(MANIFEST).filter(([, f]) => f.status === 'byof').map(([k]) => k)
            .sort((a, b) => this._fontName(a).localeCompare(this._fontName(b)));
        const yours = this._yourFontKeys();
        const mine = yours.filter((k) => k.startsWith(USER_KEY_PREFIX));
        const set = keys.filter((k) => yours.includes(k) || this._standIn(k)).length;
        return html`
            <lcards-form-section header="Bring your own fonts" icon="mdi:format-font" secondary=${`${set} of ${keys.length} set`}
                description="Fonts LCARdS can't include. Cards using one show Antonio until it has a file: upload a file named after it, or let one of your fonts stand in for it."
                ?outlined=${true}>
                <div class="checklist" role="table" aria-label="Bring your own fonts">
                    ${keys.map((key) => {
                        const own = yours.includes(key);
                        const standIn = own ? undefined : this._standIn(key);
                        const isSet = own || !!standIn;
                        return html`
                            <div class="check-row" role="row">
                                <ha-icon role="cell" class=${isSet ? 'ok' : ''} icon=${isSet ? 'mdi:check-circle-outline' : 'mdi:circle-outline'}></ha-icon>
                                <div role="cell" class="check-name"><span>${this._fontName(key)}</span><code class="muted">${key}</code></div>
                                <div role="cell" class="check-status">${own
                                    ? html`<span>Its own file: see it under Your fonts</span>`
                                    : standIn ? html`<span>Uses ${this._fontName(standIn)}</span>
                                        ${admin ? html`<ha-button appearance="plain" size="s"
                                            @click=${() => this._setStandsIn(standIn, (this._fonts[standIn].stands_in_for ?? []).filter((k) => k !== key))}>Clear</ha-button>` : nothing}`
                                    : admin && mine.length ? html`
                                        <ha-selector .hass=${this.hass} .required=${false}
                                            .label=${'Use one of your fonts'}
                                            .selector=${{ select: { mode: 'dropdown', options: mine.map((k) => ({ value: k, label: this._fontName(k) })) } }}
                                            .value=${''}
                                            @value-changed=${(/** @type {CustomEvent} */ e) => e.detail.value
                                                && this._setStandsIn(e.detail.value, [...(this._fonts[e.detail.value].stands_in_for ?? []), key])}></ha-selector>`
                                    : html`<span class="muted">Not set: shows Antonio</span>`}</div>
                            </div>`;
                    })}
                </div>
            </lcards-form-section>
        `;
    }

    /** @param {boolean} admin */
    _renderFiles(admin) {
        return html`
            <lcards-form-section header="Files in your fonts folder" icon="mdi:folder-outline"
                secondary=${String(this._files.length)}
                description=${`Housekeeping: every file in ${FOLDER}, and the fonts that use it.`}
                ?outlined=${true}>
                ${this._files.length ? html`
                    <div class="file-table" role="table" aria-label="Font files">
                        ${this._files.map((f) => {
                            const usedBy = this._usedBy(f);
                            return html`
                            <div class="file-row ${f.valid === false ? 'invalid' : ''}" role="row">
                                <div class="file-name" role="cell">
                                    <span>${f.file}</span>
                                    <span class="muted">${f.valid === false
                                        ? (f.error === 'collection' ? 'Font collection: not supported' : f.error === 'too_large' ? 'Larger than 10 MB' : 'Not a font file')
                                        : [f.family, f.subfamily].filter(Boolean).join(' ') || ''}${f.size ? ` · ${size(f.size)}` : ''}${f.native === false ? ' · browsers only' : ''}</span>
                                </div>
                                <div class="file-used" role="cell">${usedBy ? `Font: ${usedBy}` : f.valid === false ? '' : html`<span class="muted">Not part of any font</span>
                                    ${admin ? html`<ha-button appearance="plain" size="s" @click=${() => this._autoAssign([f])}>Make a font</ha-button>` : nothing}`}</div>
                                ${admin ? html`<ha-button role="cell" appearance="plain" variant="danger" size="s" @click=${() => this._deleteFile(f)}>Delete</ha-button>` : nothing}
                            </div>`;
                        })}
                    </div>` : html`<div class="empty-hint">No font files yet.</div>`}
                ${admin ? html`<div class="actions"><ha-button appearance="plain" @click=${() => this._load()}>Rescan</ha-button></div>` : nothing}
            </lcards-form-section>
        `;
    }

    /**
     * Files, other names, size and spacing, and the preview of one font.
     * @param {string} key
     * @param {boolean} admin
     */
    _renderFontEditor(key, admin) {
        const entry = this._fonts[key] ?? { aliases: [], faces: [] };
        const faces = entry.faces ?? [];
        const fileOptions = this._files.filter((f) => f.valid !== false).map((f) => ({ value: f.file, label: f.file }));
        // files this font doesn't use yet, the ones no other font uses first
        const inFont = new Set(faces.map((f) => f.file));
        const others = this._files.filter((f) => f.valid !== false && !inFont.has(f.file))
            .sort((a, b) => Number(!!this._usedBy(a)) - Number(!!this._usedBy(b)));
        const setFace = (/** @type {number} */ i, /** @type {object} */ patch) => this._change(key, { faces: faces.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
        const metrics = entry.metrics ?? {};
        return html`
            <div class="faces">
                ${faces.map((face, i) => html`
                    <div class="face-row">
                        <ha-selector class="face-file" .hass=${this.hass} .required=${false} .label=${'File'}
                            .selector=${{ select: { mode: 'dropdown', options: this._present(face.file) ? fileOptions : [{ value: face.file, label: `${face.file} (missing)` }, ...fileOptions] } }}
                            .value=${face.file} ?disabled=${!admin}
                            @value-changed=${(/** @type {CustomEvent} */ e) => e.detail.value && setFace(i, { file: e.detail.value })}></ha-selector>
                        <ha-selector class="face-weight" .hass=${this.hass} .required=${false} .label=${'Weight'}
                            .selector=${{ select: { mode: 'dropdown', options: WEIGHTS.map((w) => ({ value: String(w), label: `${w} ${WEIGHT_NAMES[/** @type {keyof typeof WEIGHT_NAMES} */ (w)]}` })) } }}
                            .value=${String(face.weight)} ?disabled=${!admin}
                            @value-changed=${(/** @type {CustomEvent} */ e) => e.detail.value && setFace(i, { weight: Number(e.detail.value) })}></ha-selector>
                        <ha-selector class="face-style" .hass=${this.hass} .required=${false} .label=${'Style'}
                            .selector=${{ select: { mode: 'dropdown', options: [{ value: 'normal', label: 'Normal' }, { value: 'italic', label: 'Italic' }] } }}
                            .value=${face.style} ?disabled=${!admin}
                            @value-changed=${(/** @type {CustomEvent} */ e) => e.detail.value && setFace(i, { style: e.detail.value })}></ha-selector>
                        ${admin ? html`<ha-button appearance="plain" size="s" @click=${() => this._change(key, { faces: faces.filter((_, j) => j !== i) })}>Remove</ha-button>` : nothing}
                    </div>`)}
                ${admin ? html`
                    <div class="actions">
                        <ha-button appearance="plain" size="s" ?disabled=${!others.length}
                            title=${others.length ? '' : 'Every font file in the folder is already in this font: upload another first'}
                            @click=${() => this._change(key, { faces: placeFace(faces, this._faceFor(others[0])) })}>
                            ${faces.length ? 'Add a weight or style' : 'Use a file from the folder'}</ha-button>
                        <ha-button appearance="plain" size="s" @click=${() => this._pickFiles(async (files) => {
                            // into this font only (not also a font of their own), each in a free slot
                            const added = await this._upload(files, { assign: false });
                            let next = this._fonts[key]?.faces ?? faces;
                            for (const a of added) next = placeFace(next, this._faceFor(a));
                            if (added.length) this._change(key, { faces: next });
                        })}>Upload a file</ha-button>
                    </div>` : nothing}
            </div>
            <ha-selector .hass=${this.hass} .required=${false}
                .label=${'Also available as'}
                .helper=${'Other names for this font, separated by commas, so themes and other cards find it (like Tungsten for HA-LCARS)'}
                .selector=${{ text: {} }}
                .value=${(entry.aliases ?? []).join(', ')}
                ?disabled=${!admin}
                @value-changed=${(/** @type {CustomEvent} */ e) => this._change(key, { aliases: String(e.detail.value ?? '').split(',').map((a) => a.trim()).filter(Boolean) }, { later: true })}
            ></ha-selector>
            <lcards-form-section header="Size and spacing" icon="mdi:format-line-height"
                secondary=${Object.keys(metrics).length ? 'Adjusted' : "The font's own"} ?outlined=${true}>
                <div class="metrics">
                    ${Object.entries(METRICS).map(([m, [, lo, hi]]) => html`
                        <ha-selector .hass=${this.hass} .required=${false}
                            .label=${METRIC_LABELS[/** @type {keyof typeof METRIC_LABELS} */ (m)][0]}
                            .helper=${METRIC_LABELS[/** @type {keyof typeof METRIC_LABELS} */ (m)][1]}
                            .selector=${{ number: { min: lo, max: hi, step: 0.5, mode: 'box', unit_of_measurement: '%' } }}
                            .value=${metrics[m] ?? null}
                            ?disabled=${!admin}
                            @value-changed=${(/** @type {CustomEvent} */ e) => {
                                const next = { ...metrics };
                                const v = e.detail.value;
                                if (v === null || v === undefined || v === '') delete next[m];
                                else next[m] = Number(v);
                                this._change(key, { metrics: next }, { later: true });
                            }}></ha-selector>`)}
                </div>
                ${admin && Object.keys(metrics).length ? html`<div class="actions"><ha-button appearance="plain" size="s" @click=${() => this._change(key, { metrics: {} })}>Reset</ha-button></div>` : nothing}
            </lcards-form-section>

        `;
    }

    static styles = [surfaceStyles, css`
        :host {
            flex: 1;
            display: flex;
            flex-direction: column;
            min-height: 0;
            overflow: hidden;
        }
        .scrollable-body > * + * { margin-top: var(--ha-space-3); }
        .nested-sections { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-2); }
        lcards-form-section { display: block; min-width: 0; }
        .status-row, .folder-row, .key-row, .upload {
            display: flex;
            align-items: center;
            gap: var(--ha-space-2);
            padding: var(--ha-space-1) 0;
            flex-wrap: wrap;
        }
        .status-row {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) auto;
            flex-wrap: nowrap;
        }
        .status-row ha-button { justify-self: end; }
        @media (max-width: 600px) {
            .status-row { grid-template-columns: auto minmax(0, 1fr); }
            .status-row ha-button { grid-column: 2; justify-self: start; }
        }
        .ok { color: var(--success-color); }
        .upload.error { color: var(--error-color); }
        .actions { display: flex; gap: var(--ha-space-2); justify-content: flex-end; flex-wrap: wrap; padding-top: var(--ha-space-2); }
        .drop-zone {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--ha-space-3);
            flex-wrap: wrap;
            padding: var(--ha-space-5);
            margin-top: var(--ha-space-2);
            border: var(--ha-border-width-md) dashed var(--divider-color);
            border-radius: var(--ha-border-radius-lg);
            text-align: center;
        }
        .drop-zone.dragging { border-color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 8%, transparent); }
        .hint, .muted, .empty-hint { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        /* The browser's link blue is unreadable on dark themes (HA-LCARS): links take the theme's primary colour, as in Home Assistant. */
        .hint a { color: var(--primary-color); }
        .file-table { display: grid; }
        .file-row {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) auto;
            gap: var(--ha-space-3);
            align-items: center;
            padding: var(--ha-space-2) 0;
            border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
        }
        .file-row:last-child { border-bottom: none; }
        .file-row.invalid .file-name > span:first-child { color: var(--error-color); }
        .file-name { display: grid; min-width: 0; overflow-wrap: anywhere; }
        .file-used { overflow-wrap: anywhere; }
        .checklist { display: grid; }
        .check-row {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) minmax(0, 1.4fr);
            gap: var(--ha-space-3);
            align-items: center;
            padding: var(--ha-space-1) 0;
            border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
        }
        .check-row:last-child { border-bottom: none; }
        .check-name { display: grid; min-width: 0; }
        .check-name code { font-size: var(--ha-font-size-s); }
        .included { display: grid; }
        .included-row {
            display: grid;
            grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto;
            gap: var(--ha-space-3);
            align-items: center;
            padding: var(--ha-space-2) 0;
            border-bottom: var(--ha-border-width-sm) solid color-mix(in srgb, var(--divider-color) 50%, transparent);
        }
        .included-row:last-child { border-bottom: none; }
        .included-name { display: grid; min-width: 0; }
        .included-sample {
            font-size: var(--ha-font-size-l);
            color: var(--lcars-orange, var(--primary-color));
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .included-key { display: flex; align-items: center; gap: var(--ha-space-1); }
        .faces { display: grid; gap: var(--ha-space-2); margin: var(--ha-space-2) 0; }
        .face-row {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) auto;
            gap: var(--ha-space-2);
            align-items: center;
        }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--ha-space-2); }
        .preview {
            margin-top: var(--ha-space-3);
            padding: var(--ha-space-3);
            border-radius: var(--ha-border-radius-md);
            background: color-mix(in srgb, var(--secondary-background-color) 50%, color-mix(in srgb, var(--primary-background-color) 25%, transparent));
        }
        /* Normal line height and a tinted line box, so size, ascent, descent and line gap all show */
        .preview-line {
            font-size: var(--ha-font-size-2xl);
            line-height: normal;
            color: var(--lcars-orange, var(--primary-color));
            overflow-wrap: anywhere;
        }
        .preview-line span { background: color-mix(in srgb, currentColor 14%, transparent); }
        .preview-line.antonio { font-family: Antonio, sans-serif; color: var(--lcars-blue, var(--secondary-text-color)); }
        code { overflow-wrap: anywhere; }
        ha-selector.sample { display: block; }
        @media (max-width: 600px) {
            .face-row { grid-template-columns: 1fr 1fr; }
            .face-row .face-file { grid-column: 1 / -1; }
            .file-row { grid-template-columns: 1fr auto; }
            .file-used { grid-column: 1 / -1; grid-row: 2; }
            .included-row { grid-template-columns: minmax(0, 1fr) auto; }
            .preview-line { font-size: var(--ha-font-size-l); }
            .check-row { grid-template-columns: auto minmax(0, 1fr); }
            .check-status { grid-column: 2; }
            .included-sample { grid-column: 1 / -1; grid-row: 2; }
        }
    `];
}

/**
 * A font's name in a fonts map: its own name, else the bring-your-own display name.
 * @param {Record<string, FontEntry>} fonts
 * @param {string} key
 */
function nameIn(fonts, key) {
    return fonts[key]?.name || MANIFEST[key]?.displayName || key;
}

/**
 * One face per weight and style (the last wins), as the record rules require.
 * @param {{file: string, weight: number, style: 'normal'|'italic'}[]} faces
 */
function dedupeFaces(faces) {
    const out = new Map();
    for (const f of faces) out.set(`${f.weight} ${f.style}`, f);
    return [...out.values()];
}

if (!customElements.get('lcards-fonts-tab')) customElements.define('lcards-fonts-tab', LCARdSFontsTab);
