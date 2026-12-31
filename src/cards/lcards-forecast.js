/**
 * LCARdS Forecast Card
 *
 * The days ahead, a column each: the day's name on a block, the sky, the high and the low, a bar
 * from low to high on one scale for every day, the chance and the amount of rain, and a line for
 * each of the readings it is given (as many as the height has room for; the rest are named in one
 * line under the days). The forecast is a weather entity's daily one, or a place's of LCARdS Config
 * (put together from every source it links). Where the forecast has no entry left for today, the
 * first column is NOW: what the entity, or the place, says at this moment.
 *
 * With `control.key` a tap on a day writes the hours from now to it to a console key, and the day
 * the key stands on is lit: the card is then a second way to move a timeline.
 *
 * What a day says is worked out in src/forecast/forecast-model.js (pure).
 *
 * @see doc/cards/weather-console/forecast.md
 */
import { html, css, svg, nothing } from 'lit';
import { LCARdSCard } from '../base/LCARdSCard.js';
import { uixThemeOptOut } from '../utils/uix-theme.js';
import { lcardsLog } from '../utils/lcards-logging.js';
import { loadChunk } from '../utils/update-notice.js';
import { haFormatNumber, haFormatState } from '../utils/ha-entity-display.js';
import { resolveColor } from '../core/themes/resolve-color.js';
import { resolveWhen, resolveWhenAll, whenItems } from '../core/bindings/dynamic-values.js';
import { followsKey, consoleEntity } from '../core/bindings/follow-value.js';
import { daysFromToday, entryOfDay, forecastTypes, momentOfDay } from '../core/services/forecast-entries.js';
import { hoursFromNowLabel } from './slider-timeline.js';
import { skyIconPath } from '../core/places/sky-icons.js';
import { getForecastSchema } from './schemas/forecast-schema.js';
import { DAYS_EMPTY, DAYS_MOST, barOf, clockText, daysReached, figure, linesRoom, linesShown, rainOf, readingName, readingValueText, scaleOf, withNow } from '../forecast/forecast-model.js';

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
                .forecast {
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    width: 100%;
                    height: 100%;
                    min-height: 0;
                    font-family: var(--forecast-font);
                    font-size: var(--forecast-text);
                    line-height: 1.25;
                    color: var(--forecast-color-text);
                    text-transform: uppercase;
                }
                .days {
                    flex: 1;
                    display: grid;
                    grid-auto-flow: column;
                    grid-auto-columns: minmax(0, 1fr);
                    gap: var(--forecast-gap);
                    min-height: 0;
                }
                /* nothing to show: the blocks stay, unlit and without names, and two lines say what is wrong */
                .days.blank { flex: none; }
                .day-block { min-width: 0; overflow: hidden; }
                .blank .name, .day.empty .name { background: color-mix(in srgb, var(--forecast-color-day) 45%, transparent); color: var(--forecast-color-label); }
                .state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-height: 0; overflow: hidden; text-align: center; }
                .state > b { font-weight: inherit; font-size: 1.5em; line-height: 1.2; }
                .state > span { color: var(--forecast-color-label); }
                /* the readings that have no line for want of room */
                .left-out { flex: none; height: 1.4em; line-height: 1.4; padding: 0 var(--ha-space-1); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--forecast-color-label); }
                .day {
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                    min-height: 0;
                    overflow: hidden;
                    container-type: inline-size;
                    white-space: nowrap;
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
                .day.selected .name { background: var(--forecast-color-selected); color: var(--forecast-color-selected-text); }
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
                .line { flex: none; display: flex; justify-content: space-between; column-gap: var(--ha-space-1); line-height: 1.35; }
                .line > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
                .line > :last-child { flex: none; margin-left: auto; }
                /* in a day too narrow for both, a value stands under its name: every day's lines are then two rows high */
                @container (max-width: 6.75em) {
                    .line { flex-direction: column; line-height: 1.275; }
                }
                /* a narrow day: a smaller head, and the chance of rain without its amount */
                @container (max-width: 5.6em) {
                    .high { font-size: calc(var(--forecast-high) * 0.72); }
                    .sky { width: calc(var(--forecast-high) * 0.62); height: calc(var(--forecast-high) * 0.62); }
                    .name { padding: 0 var(--ha-space-1); font-size: calc(var(--forecast-day) * 0.85); line-height: 1.76; }
                    .more { display: none; }
                }
                .none { flex: none; color: var(--forecast-color-label); white-space: normal; line-height: 1.2; }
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
        /** @type {HTMLElement | null} the first day the taps were set up on */
        this._dayFirst = null;
        /** @type {ReturnType<typeof setTimeout> | undefined} the redraw at midnight */
        this._midnight = undefined;
        /** @type {{ all: number, some: number } | null} how many lines a day has room for (null: not measured yet) */
        this._room = null;
        /** How many lines are asked for, and whether the line under the days is drawn, in the last drawing */
        this._asked = 0;
        this._leftOutDrawn = false;
        /** @type {ResizeObserver | null} */
        this._sizeWatch = null;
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
        // (how many lines fit changes with the card's size)
        this._sizeWatch?.disconnect();
        this._sizeWatch = new ResizeObserver(() => this._fitLines());
        this._sizeWatch.observe(this);
    }

    _onDisconnected() {
        this._keysOff?.();
        this._keysOff = null;
        clearTimeout(this._midnight);
        this._sizeWatch?.disconnect();
        this._sizeWatch = null;
        this._dayActionsOff.splice(0).forEach((off) => off());
        this._dayActionsKey = '';
        this._dayFirst = null;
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

    /** How many days the card is told to show, or null: then as many as the forecast reaches @returns {number | null} @private */
    _daysTold() {
        const n = Number(this.config?.days);
        return Number.isInteger(n) && n > 0 ? Math.min(n, 14) : null;
    }

    /**
     * Each day's weather as a state, or null for a day the forecast does not reach. A card told how many days keeps
     * that many; else the days end with the last one the forecast has. Where the forecast has no entry left for
     * today (in the evening, with some services), today is the entity, or the place, as it is now (`now: true`).
     * @returns {any[]} @private
     */
    _states() {
        const place = this._placeShown(), told = this._daysTold(), count = told ?? DAYS_MOST, out = [];
        const entity = this.hass?.states?.[this.config?.entity], list = place ? null : window.lcards?.core?.forecastService?.get(this.config?.entity, 'daily');
        for (let day = 0; day < count; day++) {
            if (place) { const at = this._places.dayAt(place, day); out.push(at && at.kind !== 'none' ? at.state : null); continue; }
            const entry = entity ? entryOfDay(list, day) : null;
            out.push(entry ? { state: entry.condition, attributes: { ...Object.fromEntries(Object.entries(entity.attributes ?? {}).filter(([k]) => k.endsWith('_unit'))), ...entry } } : null);
        }
        // (today with no entry: what the entity, or the place, says at this moment)
        const days = withNow(out, place ? this._places.weatherAt(place)?.state : entity);
        return told ? days : days.slice(0, daysReached(days));
    }

    /**
     * What is wrong, where the card has no day to show: no weather named, a place or an entity that is not there, an
     * entity that is not available, a weather without a daily forecast; or that it is still being read (no text).
     * @param {any[]} states @returns {{ text: string, sub: string } | null} null while there are days to show @private
     */
    _trouble(states) {
        const config = this.config ?? {}, written = this._writtenConfig ?? config, place = this._placeShown(), service = window.lcards?.core?.forecastService;
        const reading = { text: '', sub: 'Reading the forecast' };
        if (place) {
            if (states.some(Boolean)) return null;
            const sources = (this._places.resolve(place)?.sources ?? []).map((/** @type {any} */ s) => s.weather).filter(Boolean);
            if (!sources.length) return { text: 'No weather', sub: 'This place has no weather source' };
            if (sources.some((/** @type {string} */ id) => forecastTypes(this.hass?.states?.[id]).includes('daily') && !service?.isLoaded(id, 'daily'))) return reading;
            return { text: 'No daily forecast', sub: 'For this place' };
        }
        const named = config.place || config.place_key;
        // (the list of places is not read yet)
        if (named && !this._places) return reading;
        const id = config.entity, wanted = named ? this._placeNamed() : null;
        if (!id && wanted) return { text: 'Place not found', sub: String(wanted) };
        if (!id) return { text: 'No weather', sub: written.place_key || written.entity_key ? 'Nothing is selected' : 'Choose a weather entity or a place' };
        const entity = this.hass?.states?.[id];
        if (!entity) return this.hass ? { text: String(id), sub: 'Not found in Home Assistant' } : reading;
        if (['unavailable', 'unknown'].includes(entity.state)) {
            const since = Date.parse(entity.last_changed);
            return { text: `${entity.attributes?.friendly_name ?? id} · not available`, sub: Number.isFinite(since) ? `Since ${clockText(since, this.hass?.locale)}` : '' };
        }
        if (states.some(Boolean)) return null;
        const kinds = forecastTypes(entity);
        if (kinds.includes('daily') && !service?.isLoaded(id, 'daily')) return reading;
        return { text: 'No daily forecast', sub: kinds.includes('daily') ? 'This weather has none now' : kinds.length ? 'This weather gives hours only' : 'This weather has no forecast' };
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

    /** The lines asked for: the readings that are shown and have a value on any day, no more than `max_readings` @param {any[]} states @returns {any[]} @private */
    _lines(states) {
        const most = Number(this.config?.max_readings);
        // (today as the entity has it now has every reading: only a forecast's day says what a line is worth)
        const lines = this._readings().filter((r) => this._lineShown(r) && states.some((s) => { const v = s?.now ? null : s?.attributes?.[r.attribute]; return v !== null && v !== undefined && v !== ''; }));
        return Number.isInteger(most) && most >= 0 ? lines.slice(0, most) : lines;
    }

    /**
     * How many lines a day's column has room for, read from the column as it stands; a change draws the card again.
     * (The bar gives its room first: it is counted at its smallest height.)
     * @private
     */
    _fitLines() {
        const root = this.renderRoot, body = /** @type {HTMLElement | null} */ (root?.querySelector('.day .rain')?.parentElement ?? root?.querySelector('.day .range')?.parentElement ?? null);
        if (!body || !this._asked || !body.clientHeight) return;
        const range = /** @type {HTMLElement} */ (body.querySelector('.range')), lines = body.querySelectorAll('.line');
        const text = parseFloat(getComputedStyle(body).fontSize) || TEXT, wide = /** @type {HTMLElement} */ (body.parentElement).clientWidth > text * 6.75;
        const room = linesRoom({
            content: body.scrollHeight, room: body.clientHeight + (this._leftOutDrawn ? text * 1.4 : 0), spare: range.offsetHeight - (parseFloat(getComputedStyle(range).minHeight) || 0),
            drawn: lines.length, line: lines.length ? lines[0].getBoundingClientRect().height : text * (wide ? 1.35 : 2.55), more: text * 1.4
        });
        if (this._room && room.all === this._room.all && room.some === this._room.some) return;
        const before = linesShown(this._asked, this._room), after = linesShown(this._asked, room);
        this._room = room;
        if (before.count !== after.count || before.more !== after.more) this.requestUpdate();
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
    }

    /**
     * After every drawing, also one a forecast or a console key asked for (the base's `_onUpdated` runs for a new
     * config or hass only): how many lines fit, and the taps of the days that are there now.
     * @param {any} changed
     */
    updated(changed) {
        super.updated(changed);
        this._fitLines();
        const days = /** @type {HTMLElement[]} */ ([...(this.renderRoot?.querySelectorAll('.day') ?? [])]);
        const key = JSON.stringify([days.length, days.map((_, n) => this._dayActions(n)), this.config?.entity]);
        // (the days are drawn anew after a message stood in their place: the taps go to the new ones)
        if ((key === this._dayActionsKey && days[0] === this._dayFirst) || !this.hass) return;
        this._dayActionsKey = key;
        this._dayFirst = days[0] ?? null;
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
        const states = this._states(), trouble = this._trouble(states);
        if (trouble) {
            this._asked = 0;
            this._leftOutDrawn = false;
            return html`<div class="forecast" style=${look}>
                <div class="days blank">${Array.from({ length: this._daysTold() ?? DAYS_EMPTY }, () => html`<div class="day-block"><div class="name">&nbsp;</div></div>`)}</div>
                <div class="state">${trouble.text ? html`<b>${trouble.text}</b>` : nothing}${trouble.sub ? html`<span>${trouble.sub}</span>` : nothing}</div>
            </div>`;
        }
        const write = (/** @type {number} */ v, /** @type {number} */ digits) => haFormatNumber(this.hass, (digits ? v : Math.round(v)) || 0, { minimumFractionDigits: 0, maximumFractionDigits: digits });
        const scale = scaleOf(states), asked = this._lines(states), selected = this._selectedDay(), now = Date.now();
        const { count, more } = linesShown(asked.length, this._room), lines = asked.slice(0, count), left = more ? asked.slice(count) : [];
        this._asked = asked.length;
        this._leftOutDrawn = left.length > 0;
        const taps = this._dayActions(0).tap_action?.action !== 'none';
        return html`<div class="forecast" style=${look}>
            <div class="days">
                ${states.map((state, day) => this._renderDay({ state, day, scale, lines, write, taps, lit: day === selected, name: state?.now ? 'NOW' : day ? hoursFromNowLabel((momentOfDay(day, 12, now) - now) / 3_600_000, now) : 'TODAY' }))}
            </div>
            ${left.length ? html`<div class="left-out">${left.length} more: ${left.map((r) => readingName(r)).join(', ')}</div>` : nothing}
        </div>`;
    }

    /** @param {{ state: any, day: number, scale: ReturnType<typeof scaleOf>, lines: any[], write: (value: number, digits: number) => string, taps: boolean, lit: boolean, name: string }} of @private */
    _renderDay({ state, day, scale, lines, write, taps, lit, name }) {
        const attrs = state?.attributes ?? {}, degrees = (/** @type {any} */ v) => (figure(v) === null ? '' : `${write(Number(v), 0)}°`);
        // (now: the entity's own state, which has no low, no bar and no chance of rain; its sky is said in a word)
        const now = state?.now === true, high = degrees(attrs.temperature), low = now ? '' : degrees(attrs.templow), bar = now ? null : barOf(state, scale), rain = rainOf(state, write), sky = skyIconPath(state?.state);
        // (the gradient is as high as the whole scale and moved up by where the bar starts)
        const paint = bar && bar.height > 0 ? `background-size: 100% ${10000 / bar.height}%; background-position: 0 ${bar.height < 100 ? (bar.top / (100 - bar.height)) * 100 : 0}%${scale?.freezing != null ? `; --forecast-middle: ${scale.freezing}%` : ''}` : '';
        return html`<div class="day ${lit ? 'selected' : ''} ${state ? '' : 'empty'}" data-day=${day} role=${taps ? 'button' : nothing} tabindex=${taps ? 0 : nothing} aria-pressed=${taps && this.config?.control?.key ? String(lit) : nothing} @keydown=${taps ? this._onDayKey : nothing}>
            <div class="name">${name}</div>
            <div class="body">
                ${state ? html`
                    <div class="top"><span class="high">${high || low}</span>${sky ? html`<svg class="sky" viewBox="0 0 24 24" aria-label=${state.state}>${svg`<path d=${sky}></path>`}</svg>` : nothing}</div>
                    <div class="low">${now ? haFormatState(this.hass, state.entity) : high && low ? `Low ${low}` : low ? 'Low' : html`&nbsp;`}</div>
                    <div class="range">
                        ${scale?.freezing !== null && scale?.freezing !== undefined ? html`<div class="freezing" style="top: ${scale.freezing}%"></div>` : nothing}
                        ${bar ? html`<div class="bar" style="top: ${bar.top}%; height: ${bar.height}%; ${paint}"></div>` : nothing}
                    </div>
                    ${now ? nothing : html`<div class="rain ${rain.wet ? 'wet' : ''}">${rain.text}${rain.more ? html`<span class="more">${rain.text ? ' · ' : ''}${rain.more}</span>` : nothing}</div>
                    <div class="chance"><span style="width: ${rain.share}%"></span></div>`}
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
