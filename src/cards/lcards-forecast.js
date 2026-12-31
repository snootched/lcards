/**
 * LCARdS Forecast Card
 *
 * The days ahead, a column each: the day's name on a block, the sky, the high and the low, a bar
 * from low to high on one scale for every day, the chance and the amount of rain, and a line for
 * each of the readings it is given. The forecast is a weather entity's daily one, or a place's
 * of LCARdS Config (put together from every source it links).
 *
 * With `control.key` a tap on a day writes the hours from now to it to a console key, and the day
 * the key stands on is lit: the card is then a second way to move a timeline.
 *
 * What a day says is worked out in src/forecast/forecast-model.js (pure).
 *
 * @see doc/cards/forecast/
 */
import { html, css, svg, nothing } from 'lit';
import { LCARdSCard } from '../base/LCARdSCard.js';
import { uixThemeOptOut } from '../utils/uix-theme.js';
import { lcardsLog } from '../utils/lcards-logging.js';
import { loadChunk } from '../utils/update-notice.js';
import { haFormatNumber } from '../utils/ha-entity-display.js';
import { resolveColor } from '../core/themes/resolve-color.js';
import { resolveWhen, resolveWhenAll, whenItems } from '../core/bindings/dynamic-values.js';
import { followsKey, consoleEntity } from '../core/bindings/follow-value.js';
import { daysFromToday, entryOfDay, momentOfDay } from '../core/services/forecast-entries.js';
import { hoursFromNowLabel } from './slider-timeline.js';
import { skyIconPath } from '../core/places/sky-icons.js';
import { getForecastSchema } from './schemas/forecast-schema.js';
import { DAYS_DEFAULT, LINES_DEFAULT, barOf, figure, rainOf, readingName, readingValueText, scaleOf } from '../forecast/forecast-model.js';

/** The card's colours while the config names none: the theme's own roles @type {Record<string, string>} */
const COLORS = {
    day: 'var(--lcars-ui-primary, var(--lcards-gray))',
    selected: 'theme:colors.card.buttonOn',
    day_text: 'var(--primary-text-color)',
    selected_text: 'var(--primary-background-color, black)',
    text: 'var(--primary-text-color)',
    label: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))',
    rain: 'theme:colors.card.buttonOn',
    high: 'var(--lcars-orange, var(--lcards-orange-medium))',
    low: 'theme:colors.card.buttonOn',
};
/** Its text, px, and how much larger a day's name and its high are */
const TEXT = 16, SIZES = { day: 1.25, high: 2.25, text: 1 };

export class LCARdSForecast extends LCARdSCard {
    /** Card type identifier for CoreConfigManager */
    static CARD_TYPE = 'forecast';
    /** The card's entity can come from a console key (`entity_key`) */
    static ENTITY_KEY = true;
    /** ...or be the weather of a place (`place`, `place_key`) */
    static PLACE = true;

    static get styles() {
        return [
            super.styles,
            uixThemeOptOut,
            css`
                :host { display: block; }
                .days {
                    display: grid;
                    grid-auto-flow: column;
                    grid-auto-columns: minmax(0, 1fr);
                    gap: var(--forecast-gap);
                    width: 100%;
                    height: 100%;
                    min-height: 0;
                    font-family: var(--forecast-font);
                    font-size: var(--forecast-text);
                    line-height: 1.25;
                    color: var(--forecast-color-text);
                }
                .day {
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                    min-height: 0;
                    overflow: hidden;
                    container-type: inline-size;
                    white-space: nowrap;
                    text-transform: uppercase;
                    outline: none;
                }
                .day[role='button'] { cursor: pointer; -webkit-tap-highlight-color: transparent; }
                .day[role='button']:hover .name, .day:focus-visible .name { filter: brightness(1.15); }
                .name {
                    flex: none;
                    padding: 0 var(--ha-space-2);
                    font-size: var(--forecast-day);
                    line-height: 1.5;
                    overflow: hidden;
                    background: var(--forecast-color-day);
                    color: var(--forecast-color-day-text);
                }
                .selected .name { background: var(--forecast-color-selected); color: var(--forecast-color-selected-text); }
                .body {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    min-height: 0;
                    margin-top: var(--ha-space-1);
                    padding: 0 var(--ha-space-1);
                    border-left: var(--ha-border-width-sm) solid color-mix(in srgb, var(--forecast-color-day) 60%, transparent);
                    border-bottom: var(--ha-border-width-lg) solid transparent;
                }
                .day:first-child .body { border-left-color: transparent; }
                .selected .body { border-bottom-color: var(--forecast-color-selected); }
                .top { flex: none; display: flex; align-items: center; justify-content: space-between; }
                .high { font-size: var(--forecast-high); line-height: 1.15; }
                .sky { width: calc(var(--forecast-high) * 0.95); height: calc(var(--forecast-high) * 0.95); fill: var(--forecast-color-label); flex: none; }
                .low, .label { color: var(--forecast-color-label); }
                .low { flex: none; }
                .range { flex: 1; position: relative; min-height: 3em; margin: var(--ha-space-2) 0; }
                .bar {
                    position: absolute;
                    left: calc(50% - 7px);
                    width: 14px;
                    min-height: 4px;
                    /* one gradient over the whole scale, of which a bar shows its own part: warm, pale where it freezes (else in the middle), cold */
                    background: linear-gradient(var(--forecast-color-high), color-mix(in srgb, var(--forecast-color-label) 70%, var(--forecast-color-text)) var(--forecast-middle, 50%), var(--forecast-color-low)) no-repeat;
                }
                .freezing { position: absolute; left: 0; right: 0; height: 1px; background: color-mix(in srgb, var(--forecast-color-label) 45%, transparent); }
                .rain { flex: none; color: var(--forecast-color-label); min-height: 1.25em; }
                .rain.wet { color: var(--forecast-color-rain); }
                .chance { flex: none; height: 4px; margin-bottom: var(--ha-space-1); background: color-mix(in srgb, var(--forecast-color-label) 25%, transparent); }
                .chance > span { display: block; height: 100%; background: var(--forecast-color-rain); }
                .line { flex: none; display: flex; flex-wrap: wrap; justify-content: space-between; column-gap: var(--ha-space-1); line-height: 1.35; }
                /* (a value that does not fit beside its name goes under it) */
                .line > :last-child { margin-left: auto; }
                .line .label { overflow: hidden; text-overflow: ellipsis; }
                /* a narrow day: a smaller head, and the chance of rain without its amount */
                @container (max-width: 5.6em) {
                    .high { font-size: calc(var(--forecast-high) * 0.72); }
                    .sky { width: calc(var(--forecast-high) * 0.62); height: calc(var(--forecast-high) * 0.62); }
                    .name { padding: 0 var(--ha-space-1); font-size: calc(var(--forecast-day) * 0.85); line-height: 1.76; }
                    .more { display: none; }
                }
                .none { flex: none; color: var(--forecast-color-label); white-space: normal; line-height: 1.2; }
                .message { display: flex; align-items: center; justify-content: center; height: 100%; color: var(--forecast-color-label); text-transform: uppercase; }
            `
        ];
    }

    constructor() {
        super();
        /** @type {(() => void) | null} the console keys the days and lines follow */
        this._keysOff = null;
        /** @type {(() => void)[]} */
        this._dayActionsOff = [];
        this._dayActionsKey = '';
        /** @type {ReturnType<typeof setTimeout> | undefined} the redraw at midnight */
        this._midnight = undefined;
    }

    static getStubConfig(/** @type {any} */ hass = undefined) {
        const entity = Object.keys(hass?.states ?? {}).find((id) => id.startsWith('weather.'));
        return { type: 'custom:lcards-forecast', ...(entity ? { entity } : {}), readings: [{ attribute: 'wind_speed' }, { attribute: 'humidity' }] };
    }

    static async getConfigElement() {
        await loadChunk(() => import('../editor/cards/lcards-forecast-editor.js'));
        return document.createElement('lcards-forecast-editor');
    }

    /** Register the schema with CoreConfigManager (called by src/lcards-main.js). */
    static registerSchema() {
        const configManager = window.lcards?.core?.configManager;
        if (!configManager) { lcardsLog.error('[LCARdSForecast] CoreConfigManager not available for schema registration'); return; }
        configManager.registerCardSchema('forecast', getForecastSchema());
    }

    // ── What it follows ─────────────────────────────────────────────────────

    /** @protected */
    _onConfigSet(/** @type {any} */ config) {
        super._onConfigSet(config);
        this._followKeys();
    }

    /** @protected */
    _onConfigUpdated() {
        super._onConfigUpdated();
        this._followKeys();
        this.requestUpdate();
    }

    /** @protected */
    _handleFirstUpdate() {
        // (rules, and settings that follow a console key or an entity, reach the card through this)
        this._registerOverlayForRules(this.config?.id || `lcards-forecast-${this._cardGuid}`, 'forecast', this.config?.tags || []);
    }

    /** @protected */
    _onRulePatchesChanged() {
        this.requestUpdate();
    }

    async _onConnected() {
        await super._onConnected();
        this._followKeys();
        this._followMidnight();
    }

    _onDisconnected() {
        this._keysOff?.();
        this._keysOff = null;
        clearTimeout(this._midnight);
        this._dayActionsOff.splice(0).forEach((off) => off());
        this._dayActionsKey = '';
        super._onDisconnected();
    }

    /** The daily forecast of the card's own weather entity (a place's is followed with the place) @override @protected */
    _followForecast() {
        this._forecastOff?.();
        this._forecastOff = null;
        const id = this.config?.entity, service = window.lcards?.core?.forecastService;
        // (an entity that is not there yet has no forecast to subscribe to: asked again on the update that brings it)
        if (!service || !this.isConnected || !String(id ?? '').startsWith('weather.') || !this.hass?.states?.[id] || this._placeShown()) return;
        this._forecastOff = service.subscribe(id, 'daily', () => this.requestUpdate());
    }

    /** The console key the days stand for, and those the lines' `visible` reads @private */
    _followKeys() {
        this._keysOff?.();
        this._keysOff = null;
        const service = window.lcards?.core?.consoleStateService, own = this.config?.console;
        if (!service || !this.isConnected) return;
        /** @type {Map<string, Set<string>>} */
        const keys = new Map();
        const add = (/** @type {any} */ id, /** @type {any} */ key) => { if (typeof id === 'string' && id && typeof key === 'string' && key) keys.set(id, (keys.get(id) ?? new Set()).add(key)); };
        add(own, this.config?.control?.key);
        for (const r of this._readings()) for (const w of whenItems(r.visible?.when)) if (followsKey(w)) add(w.console || own, w.key);
        const offs = [...keys].map(([id, set]) => service.subscribe(id, [...set], () => this.requestUpdate()));
        this._keysOff = () => offs.forEach((off) => off());
    }

    /** Today is another day at midnight @private */
    _followMidnight() {
        clearTimeout(this._midnight);
        this._midnight = setTimeout(() => { this.requestUpdate(); this._followMidnight(); }, momentOfDay(1, 0) - Date.now() + 1000);
    }

    // ── The days ────────────────────────────────────────────────────────────

    /** @returns {any[]} @private */
    _readings() {
        const list = this.config?.readings;
        return (Array.isArray(list) ? list : []).filter((r) => r && typeof r === 'object' && typeof r.attribute === 'string');
    }

    /** @returns {number} @private */
    _dayCount() {
        const n = Number(this.config?.days);
        return Number.isInteger(n) && n > 0 ? Math.min(n, 14) : DAYS_DEFAULT;
    }

    /** Each day's weather as a state, or null for a day the forecast does not reach @returns {any[]} @private */
    _states() {
        const place = this._placeShown(), count = this._dayCount(), out = [];
        const entity = this.hass?.states?.[this.config?.entity], list = place ? null : window.lcards?.core?.forecastService?.get(this.config?.entity, 'daily');
        for (let day = 0; day < count; day++) {
            if (place) { const at = this._places.dayAt(place, day); out.push(at && at.kind !== 'none' ? at.state : null); continue; }
            const entry = entity ? entryOfDay(list, day) : null;
            out.push(entry ? { state: entry.condition, attributes: { ...Object.fromEntries(Object.entries(entity.attributes ?? {}).filter(([k]) => k.endsWith('_unit'))), ...entry } } : null);
        }
        return out;
    }

    /** Whether a line's `visible` holds (none: yes) @param {any} reading @returns {boolean} @private */
    _lineShown(reading) {
        const visible = reading.visible;
        if (visible === undefined || visible === true) return true;
        if (!visible) return false;
        const service = window.lcards?.core?.consoleStateService;
        return resolveWhenAll(visible.when, (item) => {
            const id = item.console || this.config?.console;
            return resolveWhen(item, followsKey(item) ? consoleEntity(typeof id === 'string' && id ? service?.get(id, item.key) : undefined) : this.getEntityState(item.entity || this.config?.entity));
        }) !== false;
    }

    /** The lines of every day: what is asked for and shown, and has a value on any day, the first few @param {any[]} states @returns {any[]} @private */
    _lines(states) {
        const most = Number(this.config?.max_readings);
        return this._readings().filter((r) => this._lineShown(r) && states.some((s) => { const v = s?.attributes?.[r.attribute]; return v !== null && v !== undefined && v !== ''; }))
            .slice(0, Number.isInteger(most) && most >= 0 ? most : LINES_DEFAULT);
    }

    /** The day the card's key stands on (0 today), or null without a key @returns {number | null} @private */
    _selectedDay() {
        const key = this.config?.control?.key, id = this.config?.console;
        if (typeof key !== 'string' || !key || typeof id !== 'string' || !id) return null;
        const now = Date.now(), hours = figure(window.lcards?.core?.consoleStateService?.get(id, key)) ?? 0;
        return daysFromToday(now + hours * 3_600_000, now);
    }

    /** What a tap on a day does: with a key, the same hour of that day; else the card's own action @param {number} day @returns {Record<string, any>} @private */
    _dayActions(day) {
        const { key, values } = this.config?.control ?? {};
        const own = { tap_action: this.config?.tap_action, hold_action: this.config?.hold_action, double_tap_action: this.config?.double_tap_action };
        if (typeof key === 'string' && key && this.config?.console) return { ...own, tap_action: { action: 'set-state', console: this.config.console, values: { ...values, [key]: day * 24 } } };
        return { ...own, tap_action: own.tap_action ?? { action: this.config?.entity ? 'more-info' : 'none' } };
    }

    /** @protected */
    _onUpdated(/** @type {any} */ changed) {
        super._onUpdated(changed);
        if (!this._forecastOff) this._followForecast();
        const days = /** @type {HTMLElement[]} */ ([...(this.renderRoot?.querySelectorAll('.day') ?? [])]);
        const key = JSON.stringify([days.length, days.map((_, n) => this._dayActions(n)), this.config?.entity]);
        if (key === this._dayActionsKey || !this.hass) return;
        this._dayActionsKey = key;
        this._dayActionsOff.splice(0).forEach((off) => off());
        this._dayActionsOff = /** @type {(() => void)[]} */ (days.map((el, n) => this.setupActions(el, this._dayActions(n))));
    }

    /** @param {KeyboardEvent} event @private */
    _onDayKey(event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        const day = Number(/** @type {HTMLElement} */ (event.currentTarget).dataset.day);
        this._actionHandler?.runAction(this._dayActions(day).tap_action, this.hass, this, this.config?.entity ?? null);
    }

    // ── Drawing ─────────────────────────────────────────────────────────────

    /** Its colours and sizes, as CSS variables of its own @returns {string} @private */
    _look() {
        const { colors = {}, font_size, gap } = this.config?.style ?? {}, size = figure(font_size) ?? TEXT;
        return [
            ...Object.entries(COLORS).map(([name, fallback]) => `--forecast-color-${name.replace('_', '-')}: ${resolveColor(colors[name] ?? fallback)}`),
            ...Object.entries(SIZES).map(([name, times]) => `--forecast-${name}: ${Math.round(size * times)}px`),
            `--forecast-font: ${window.lcards?.core?.themeManager?.getToken?.('typography.fontFamily.primary') || 'Antonio, sans-serif'}`,
            `--forecast-gap: ${figure(gap) ?? 6}px`
        ].join('; ');
    }

    /** @protected */
    _renderCard() {
        const look = this._look();
        const states = this._states();
        if (!this._placeShown() && !this.config?.entity) return html`<div class="days" style=${look}><div class="message">No weather entity</div></div>`;
        const write = (/** @type {number} */ v, /** @type {number} */ digits) => haFormatNumber(this.hass, (digits ? v : Math.round(v)) || 0, { minimumFractionDigits: 0, maximumFractionDigits: digits });
        const scale = scaleOf(states), lines = this._lines(states), selected = this._selectedDay(), now = Date.now();
        const taps = this._dayActions(0).tap_action?.action !== 'none';
        return html`<div class="days" style=${look}>
            ${states.map((state, day) => this._renderDay({ state, day, scale, lines, write, taps, lit: day === selected, name: day ? hoursFromNowLabel((momentOfDay(day, 12, now) - now) / 3_600_000, now) : 'TODAY' }))}
        </div>`;
    }

    /** @param {{ state: any, day: number, scale: ReturnType<typeof scaleOf>, lines: any[], write: (value: number, digits: number) => string, taps: boolean, lit: boolean, name: string }} of @private */
    _renderDay({ state, day, scale, lines, write, taps, lit, name }) {
        const attrs = state?.attributes ?? {}, degrees = (/** @type {any} */ v) => (figure(v) === null ? '' : `${write(Number(v), 0)}°`);
        const high = degrees(attrs.temperature), low = degrees(attrs.templow), bar = barOf(state, scale), rain = rainOf(state, write), sky = skyIconPath(state?.state);
        // (the gradient is as high as the whole scale and moved up by where the bar starts)
        const paint = bar && bar.height > 0 ? `background-size: 100% ${10000 / bar.height}%; background-position: 0 ${bar.height < 100 ? (bar.top / (100 - bar.height)) * 100 : 0}%${scale?.freezing != null ? `; --forecast-middle: ${scale.freezing}%` : ''}` : '';
        return html`<div class="day ${lit ? 'selected' : ''}" data-day=${day} role=${taps ? 'button' : nothing} tabindex=${taps ? 0 : nothing} aria-pressed=${taps && this.config?.control?.key ? String(lit) : nothing} @keydown=${taps ? this._onDayKey : nothing}>
            <div class="name">${name}</div>
            <div class="body">
                ${state ? html`
                    <div class="top"><span class="high">${high || low}</span>${sky ? html`<svg class="sky" viewBox="0 0 24 24" aria-label=${state.state}>${svg`<path d=${sky}></path>`}</svg>` : nothing}</div>
                    <div class="low">${high && low ? `Low ${low}` : low ? 'Low' : html`&nbsp;`}</div>
                    <div class="range">
                        ${scale?.freezing !== null && scale?.freezing !== undefined ? html`<div class="freezing" style="top: ${scale.freezing}%"></div>` : nothing}
                        ${bar ? html`<div class="bar" style="top: ${bar.top}%; height: ${bar.height}%; ${paint}"></div>` : nothing}
                    </div>
                    <div class="rain ${rain.wet ? 'wet' : ''}">${rain.text}${rain.more ? html`<span class="more">${rain.text ? ' · ' : ''}${rain.more}</span>` : nothing}</div>
                    <div class="chance"><span style="width: ${rain.share}%"></span></div>
                    ${lines.map((r) => html`<div class="line"><span class="label">${readingName(r)}</span><span>${readingValueText(state, r.attribute, write) || '-'}</span></div>`)}
                ` : html`<div class="none">No forecast</div>`}
            </div>
        </div>`;
    }

    /** @protected */
    _getCardSize() {
        return Math.ceil((this._configPx(this.config?.height) || 300) / 50);
    }

    /** @protected */
    _getGridOptions() {
        return { columns: 12, rows: 5, min_columns: 6, min_rows: 3 };
    }
}
