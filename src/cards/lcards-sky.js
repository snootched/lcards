/**
 * LCARdS Sky Card
 *
 * A day of the sky at a place, midnight to midnight: the way of the sun and the moon over one horizon,
 * night and twilight behind them, a strip of the hours for the cloud and the UV index (or other readings),
 * and beside it the daylight, the sun at its highest, the moon, and the hours that are dark and clear.
 *
 * The place is one of LCARdS Config, or where Home Assistant is; `cursor.offset` says which day (hours from
 * now) and where the line stands, so the card follows a timeline as a chart does.
 *
 * What it says is worked out in src/sky/sky-model.js (pure).
 *
 * @see doc/cards/weather-console/sky.md
 */
import { html, css, svg, nothing } from 'lit';
import { mdiWeatherSunsetDown as SUNSET, mdiWeatherSunsetUp as SUNRISE } from '@mdi/js';
import { LCARdSCard } from '../base/LCARdSCard.js';
import { uixThemeOptOut } from '../utils/uix-theme.js';
import { lcardsLog } from '../utils/lcards-logging.js';
import { loadChunk } from '../utils/update-notice.js';
import { haFormatNumber } from '../utils/ha-entity-display.js';
import { resolveColor } from '../core/themes/resolve-color.js';
import { moonPosition } from '../core/astrometrics/sky.js';
import { moonPhasePath } from '../core/astrometrics/markers.js';
import { sunElevation } from '../core/places/place-sun.js';
import { daysFromToday } from '../core/services/forecast-entries.js';
import { hoursFromNowLabel } from './slider-timeline.js';
import { getSkySchema } from './schemas/sky-schema.js';
import { clockText, figure, readingName, readingValueText } from '../forecast/forecast-model.js';
import { BRIGHT_MOON, FACTS, HORIZON, darkSky, dayOf, fullAt, hoursOf, lengthText, reachOf, skyDay } from '../sky/sky-model.js';

const HOUR = 3_600_000;
/** The card's colours while the config names none: the theme's own roles @type {Record<string, string>} */
const COLORS = {
    sun: 'var(--lcars-orange, var(--lcards-orange-medium))',
    moon: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))',
    night: 'theme:colors.card.buttonOn',
    twilight: 'theme:colors.card.buttonOn',
    fact: 'var(--lcars-ui-primary, var(--lcards-gray))',
    fact_text: 'var(--primary-text-color)',
    selected: 'theme:colors.card.buttonOn',
    selected_text: 'var(--primary-background-color, black)',
    hours: 'theme:colors.card.buttonOn',
    text: 'var(--primary-text-color)',
    label: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))',
};
const TEXT = 16;
/** The strips while the config names none */
const READINGS = [{ attribute: 'cloud_coverage' }, { attribute: 'uv_index' }];

export class LCARdSSky extends LCARdSCard {
    /** Card type identifier for CoreConfigManager */
    static CARD_TYPE = 'sky';
    /** The card's entity can come from a console key (`entity_key`) */
    static ENTITY_KEY = true;
    /** ...or be the weather of a place (`place`, `place_key`) */
    static PLACE = true;
    /** The line stands at the hour itself: no glide to it */
    static DYNAMIC_VALUES_SMOOTH = false;

    static get styles() {
        return [
            super.styles,
            uixThemeOptOut,
            css`
                :host { display: block; }
                .sky {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr) minmax(0, 25%);
                    gap: var(--ha-space-2) calc(var(--sky-text) * 1.4);
                    width: 100%;
                    height: 100%;
                    min-height: 0;
                    overflow: hidden;
                    font-family: var(--sky-font);
                    font-size: var(--sky-text);
                    line-height: 1.25;
                    text-transform: uppercase;
                    white-space: nowrap;
                    color: var(--sky-color-text);
                }
                .sky.alone { grid-template-columns: minmax(0, 1fr); }
                .plot { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
                .over { position: relative; flex: 1; min-height: 3em; border-bottom: var(--ha-border-width-md) solid color-mix(in srgb, var(--sky-color-label) 70%, transparent); }
                .over > svg.way { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
                .over path { fill: none; vector-effect: non-scaling-stroke; }
                .night { fill: color-mix(in srgb, var(--sky-color-night) 11%, transparent); }
                .twilight { fill: color-mix(in srgb, var(--sky-color-twilight) 26%, transparent); }
                .sun-way { stroke: var(--sky-color-sun); stroke-width: 4px; }
                .moon-way { stroke: var(--sky-color-moon); stroke-width: 2px; stroke-dasharray: 5 6; }
                .word { position: absolute; transform: translate(-50%, 0); line-height: 1.2; }
                .disc { position: absolute; width: calc(var(--sky-text) * 1.5); height: calc(var(--sky-text) * 1.5); transform: translate(-50%, 50%); }
                .disc circle.back { fill: var(--primary-background-color, black); }
                .turns { position: relative; flex: none; height: 1.7em; margin-top: var(--ha-space-1); }
                .turn { position: absolute; display: flex; align-items: center; gap: var(--ha-space-1); }
                .turn svg { width: 1.45em; height: 1.45em; fill: var(--sky-color-sun); }
                .strip { flex: none; color: var(--sky-color-label); }
                .cells { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 2px; height: 1.25em; margin-bottom: var(--ha-space-1); }
                .cell { box-sizing: border-box; }
                .cell.none { border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--sky-color-label) 22%, transparent); }
                .hours { position: relative; flex: none; height: 1.3em; color: var(--sky-color-hours); }
                .hours > span { position: absolute; }
                .hours > .zone { right: 0; }
                /* a reading nothing is known of by the hour has no strip: one line says so for all of them */
                .unknown { flex: none; line-height: 1.5; overflow: hidden; text-overflow: ellipsis; color: var(--sky-color-label); }
                .turns > .down { position: absolute; left: 0; top: var(--ha-space-1); color: var(--sky-color-label); }
                /* (the line ends over the hours: a time is not struck through) */
                .cursor { position: absolute; top: 0; bottom: 1.3em; width: 2px; margin-left: -1px; background: var(--sky-color-cursor); pointer-events: none; }
                /* (nor the sentence that says a reading is not known by the hour: the line ends over it, 1.5 em is its height) */
                .plot.says > .cursor { bottom: calc(1.3em + 1.5em); }
                .facts { display: grid; grid-auto-rows: minmax(0, 1fr); gap: var(--ha-space-1); min-width: 0; min-height: 0; }
                .fact { min-width: 0; min-height: 0; overflow: hidden; }
                /* in a card of a set height each fact keeps its three lines: smaller where they would not fit (4.45 em is what they take) */
                .sized > .facts { container-type: size; }
                .sized .fact { font-size: min(1em, calc((100cqh - (var(--sky-facts) - 1) * var(--ha-space-1)) / var(--sky-facts) / 4.45)); }
                .fact > .name { padding: 0 var(--ha-space-2); line-height: 1.35; overflow: hidden; text-overflow: ellipsis; background: var(--sky-color-fact); color: var(--sky-color-fact-text); }
                .fact.lit > .name { background: var(--sky-color-selected); color: var(--sky-color-selected-text); }
                .fact > .value { font-size: 1.6em; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; }
                .fact > .more { color: var(--sky-color-label); line-height: 1.15; overflow: hidden; text-overflow: ellipsis; }
                /* nothing to show: the horizon stays, and two lines say what is wrong */
                .message { grid-column: 1 / -1; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; height: 100%; min-height: 0; overflow: hidden; box-sizing: border-box; padding-bottom: 4em; text-align: center; }
                .message::after { content: ''; position: absolute; left: 0; right: 0; bottom: 4em; border-bottom: var(--ha-border-width-md) solid color-mix(in srgb, var(--sky-color-label) 40%, transparent); }
                .message > b { font-weight: inherit; font-size: 1.5em; line-height: 1.2; }
                .message > span { color: var(--sky-color-label); }
            `
        ];
    }

    constructor() {
        super();
        /** @type {ReturnType<typeof setInterval> | undefined} the line moves with the clock */
        this._minute = undefined;
        /** @type {{ key: string, day: ReturnType<typeof skyDay> } | null} */
        this._day = null;
        /** @type {{ key: string, dark: ReturnType<typeof darkSky> } | null} */
        this._dark = null;
    }

    static getStubConfig(/** @type {any} */ hass = undefined) {
        const entity = Object.keys(hass?.states ?? {}).find((id) => id.startsWith('weather.'));
        return { type: 'custom:lcards-sky', ...(entity ? { entity } : {}) };
    }

    static async getConfigElement() {
        await loadChunk(() => import('../editor/cards/lcards-sky-editor.js'));
        return document.createElement('lcards-sky-editor');
    }

    /** Register the schema with CoreConfigManager (called by src/lcards-main.js). */
    static registerSchema() {
        const configManager = window.lcards?.core?.configManager;
        if (!configManager) { lcardsLog.error('[LCARdSSky] CoreConfigManager not available for schema registration'); return; }
        configManager.registerCardSchema('sky', getSkySchema());
    }

    // ── What it follows ─────────────────────────────────────────────────────

    /** @protected */
    _onConfigUpdated() {
        super._onConfigUpdated();
        this.requestUpdate();
    }

    /** @protected */
    _handleFirstUpdate() {
        // (rules, and settings that follow a console key or an entity, reach the card through this)
        this._registerOverlayForRules(this.config?.id || `lcards-sky-${this._cardGuid}`, 'sky', this.config?.tags || []);
    }

    /** @protected */
    _onRulePatchesChanged() {
        this.requestUpdate();
    }

    async _onConnected() {
        await super._onConnected();
        clearInterval(this._minute);
        this._minute = setInterval(() => this.requestUpdate(), 60_000);
    }

    _onDisconnected() {
        clearInterval(this._minute);
        this._minute = undefined;
        super._onDisconnected();
    }

    /** The hourly forecast of the card's own weather entity (a place's is followed with the place) @override @protected */
    _followForecast() {
        this._forecastOff?.();
        this._forecastOff = null;
        const id = this.config?.entity, service = window.lcards?.core?.forecastService;
        // (an entity that is not there yet has no forecast to subscribe to: asked again on the update that brings it)
        if (!service || !this.isConnected || !String(id ?? '').startsWith('weather.') || !this.hass?.states?.[id] || this._placeShown()) return;
        this._forecastOff = service.subscribe(id, 'hourly', () => this.requestUpdate());
    }

    /** The place's record back to the midnight the picture starts at @override @protected */
    _recordHours() {
        return (Date.now() - dayOf(this._time()).start) / HOUR;
    }

    /** @protected */
    _onUpdated(/** @type {any} */ changed) {
        super._onUpdated(changed);
        if (!this._forecastOff) this._followForecast();
    }

    /** After every drawing: a time of sunrise or sunset the line would strike moves to the line's nearer side @param {any} changed */
    updated(changed) {
        super.updated(changed);
        const root = this.renderRoot, line = root?.querySelector('.cursor')?.getBoundingClientRect(), plot = root?.querySelector('.turns')?.getBoundingClientRect();
        if (!line || !plot?.width) return;
        for (const turn of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('.turn'))) {
            turn.style.transform = '';
            const box = turn.getBoundingClientRect(), gap = 4;
            if (box.right <= line.left - gap || box.left >= line.right + gap) continue;
            const toLeft = line.left - gap - box.right, toRight = line.right + gap - box.left;
            // (the shorter way, unless it leaves the picture)
            const left = box.left + toLeft >= plot.left && (-toLeft <= toRight || box.right + toRight > plot.right);
            turn.style.transform = `translateX(${Math.round(left ? toLeft : toRight)}px)`;
        }
    }

    // ── What it shows ───────────────────────────────────────────────────────

    /** The time its line stands at, ms @returns {number} @private */
    _time() {
        return Date.now() + (figure(this.config?.cursor?.offset) ?? 0) * HOUR;
    }

    /** Where it looks up from: its place, its weather entity's own position, or Home Assistant's @returns {{ latitude: number, longitude: number } | null} @private */
    _position() {
        const place = this._placeShown();
        // (a place without a position has no sky; it does not get another's, and neither does a place that is not there)
        const at = place ? this._places.resolve(place)?.position : this._placeMissing() ? null
            : [this.hass?.states?.[this.config?.entity]?.attributes, this.hass?.config].find((a) => figure(a?.latitude) !== null && figure(a?.longitude) !== null);
        return at ? { latitude: Number(at.latitude), longitude: Number(at.longitude) } : null;
    }

    /** The place the card names while it is not one of LCARdS Config (or the list is not read yet: an empty id) @returns {string | null} @private */
    _placeMissing() {
        if (this._placeShown() || (!this.config?.place && !this.config?.place_key)) return null;
        return this._places ? this._placeNamed() : '';
    }

    /** What is wrong, where there is no sky to draw @returns {{ text: string, sub: string }} @private */
    _trouble() {
        const missing = this._placeMissing();
        if (missing === '') return { text: '', sub: '' };
        if (missing) return { text: 'Place not found', sub: missing };
        return this._placeShown() ? { text: 'No position', sub: 'This place has no latitude and longitude' } : { text: 'No position', sub: 'Home Assistant has no latitude and longitude' };
    }

    /** A reading hour by hour @param {string} attribute @param {number} from - ms @param {number} to - ms @private */
    _hours(attribute, from, to) {
        const place = this._placeShown();
        if (place) return hoursOf(this._places.recorded(place, attribute), this._places.forecast(place, attribute, 'hourly'), attribute, from, to);
        return hoursOf([], window.lcards?.core?.forecastService?.get(this.config?.entity, 'hourly') ?? [], attribute, from, to);
    }

    /** A reading of a day's own forecast, or null @param {string} attribute @param {number} start - ms @returns {number | null} @private */
    _dayValue(attribute, start) {
        const place = this._placeShown();
        return place ? figure(this._places.dayAt(place, daysFromToday(start + 12 * HOUR))?.state?.attributes?.[attribute]) : null;
    }

    /** @returns {any[]} @private */
    _readings() {
        const list = this.config?.readings;
        return Array.isArray(list) ? list.filter((r) => r && typeof r === 'object' && typeof r.attribute === 'string') : READINGS;
    }

    /** @returns {string[]} @private */
    _facts() {
        const list = this.config?.facts;
        return Array.isArray(list) ? list.filter((f) => FACTS.includes(f)) : [...FACTS];
    }

    // ── Drawing ─────────────────────────────────────────────────────────────

    /** Its colours and sizes, as CSS variables of its own @returns {string} @private */
    _look() {
        const { colors = {}, font_size } = this.config?.style ?? {};
        return [
            ...Object.entries(COLORS).map(([name, fallback]) => `--sky-color-${name.replace('_', '-')}: ${resolveColor(colors[name] ?? fallback)}`),
            `--sky-color-cursor: ${resolveColor(this.config?.cursor?.color ?? 'var(--primary-text-color)')}`,
            `--sky-text: ${figure(font_size) ?? TEXT}px`,
            `--sky-font: ${window.lcards?.core?.themeManager?.getToken?.('typography.fontFamily.primary') || 'Antonio, sans-serif'}`
        ].join('; ');
    }

    /** A time of the day as Home Assistant writes it @param {number} t - ms @returns {string} @private */
    _clock(t) {
        return clockText(t, this.hass?.locale);
    }

    /** The zone those times are in, the display's own, as people write it (EST, CET), else as an offset @param {number} t - ms @returns {string} @private */
    _zone(t) {
        const names = ['en-US', 'en-GB', 'en-AU'].map((l) => new Intl.DateTimeFormat(l, { timeZoneName: 'short' }).formatToParts(new Date(t)).find((p) => p.type === 'timeZoneName')?.value ?? '');
        return names.find((n) => /^[A-Z]{2,5}$/.test(n)) ?? names[0];
    }

    /** @protected */
    _renderCard() {
        const look = this._look(), at = this._position(), facts = this._facts();
        if (!at) { const { text, sub } = this._trouble(); return html`<div class="sky alone" style=${look}><div class="message">${text ? html`<b>${text}</b>` : nothing}${sub ? html`<span>${sub}</span>` : nothing}</div></div>`; }
        const time = this._time(), { start, end } = dayOf(time), key = [at.latitude, at.longitude, start].join();
        const day = this._day?.key === key ? this._day.day : skyDay(at.latitude, at.longitude, start, end);
        this._day = { key, day };
        const x = (/** @type {number} */ t) => ((t - start) / (end - start)) * 100, line = x(time);
        const turn = (/** @type {number} */ t) => (x(t) > 82 ? `right: ${100 - x(t)}%` : `left: calc(${x(t)}% - 0.7em)`);
        const strips = this._readings().map((r) => this._strip(r, day)), unknown = strips.filter((s) => s.unknown).map((s) => readingName(s.reading));
        return html`<div class="sky ${facts.length ? '' : 'alone'} ${this.config?.height ? 'sized' : ''}" style=${look}>
            <div class="plot ${unknown.length ? 'says' : ''}">
                ${this._renderOver(day, at, time, x)}
                <div class="turns">${day.sunTurns.map(({ t, up }) => html`<div class="turn" style=${turn(t)}>
                    <svg viewBox="0 0 24 24" role="img" aria-label=${up ? 'Sunrise' : 'Sunset'}>${svg`<path d=${up ? SUNRISE : SUNSET}></path>`}</svg><span>${this._clock(t)}</span></div>`)}${day.sunTurns.length ? nothing : html`<span class="down">${day.daylight ? 'The sun stays up' : 'The sun stays down'}</span>`}</div>
                ${strips.map((s) => (s.unknown ? nothing : this._renderStrip(s)))}
                ${unknown.length ? html`<div class="unknown">No ${unknown.length > 1 ? `${unknown.slice(0, -1).join(', ')} or ${unknown[unknown.length - 1]}` : unknown[0]} by the hour${this._placeShown() ? ' for this place' : this.config?.entity ? ' from this weather' : ''}</div>` : nothing}
                <div class="hours">${[0, 6, 12, 18].map((h) => { const d = new Date(start), t = d.setHours(h); return html`<span style="left: ${x(t)}%">${h ? this._clock(t) : hoursFromNowLabel((t - Date.now()) / HOUR || 1e-9)}</span>`; })}<span class="zone">${this._zone(time)}</span></div>
                <div class="cursor" style="left: ${line}%"></div>
            </div>
            ${facts.length ? html`<div class="facts" style="--sky-facts: ${facts.length}">${facts.map((f) => this._renderFact(f, day, at, time))}</div>` : nothing}
        </div>`;
    }

    /** The picture over the horizon @param {ReturnType<typeof skyDay>} day @param {{ latitude: number, longitude: number }} at @param {number} time @param {(t: number) => number} x @private */
    _renderOver(day, at, time, x) {
        const reach = reachOf(day), y = (/** @type {number} */ altitude) => 100 - (altitude / reach) * 100;
        const line = (/** @type {'sun' | 'moon'} */ body) => day.way.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(2)} ${y(p[body]).toFixed(2)}`).join('');
        const box = (/** @type {string} */ name, /** @type {number} */ from, /** @type {number} */ to) => svg`<rect class=${name} x=${x(from)} y="0" width=${Math.max(0, x(to) - x(from))} height="100"></rect>`;
        /** What is left of the day outside some stretches @param {[number, number][]} list @returns {[number, number][]} */
        const outside = (list) => { let from = day.start; const out = /** @type {[number, number][]} */ ([]); for (const [a, b] of list) { if (a > from) out.push([from, a]); from = b; } if (from < day.end) out.push([from, day.end]); return out; };
        // (twilight: light, and the sun not up)
        const twilight = day.light.flatMap(([a, b]) => { let from = a; const out = []; for (const [c, d] of day.up.filter(([c, d]) => d > a && c < b)) { if (c > from) out.push([from, c]); from = Math.max(from, d); } if (from < b) out.push([from, b]); return out; });
        const sun = sunElevation(at.latitude, at.longitude, time), moon = moonPosition(time, at.latitude, at.longitude);
        const place = (/** @type {number} */ altitude) => `left: ${x(time)}%; bottom: ${(Math.max(0, altitude) / reach) * 100}%`;
        // a name stands under the top of the sun's way, and over the moon's; both stay inside
        const inside = (/** @type {number} */ t) => Math.min(94, Math.max(6, x(t)));
        /** Whether the line, and with it a disc, stands near a name */
        const beside = (/** @type {number} */ t) => Math.abs(inside(t) - x(time)) < 9;
        const noon = 100 - y(day.noon.altitude), moonTop = 100 - y(day.moonTop.altitude);
        // near the line NOON stands over the top of the sun's way (the sun's disc is under it there), else under it
        const noonOver = beside(day.noon.t) || noon <= 25;
        // (the two names at one hour and near one height: MOON moves aside, to where its way comes from or goes)
        const together = Math.abs(inside(day.moonTop.t) - inside(day.noon.t)) < 9 && Math.abs(moonTop - noon) < 30;
        const moonAt = together ? Math.min(94, Math.max(6, inside(day.moonTop.t) + (inside(day.moonTop.t) < 50 ? 11 : -11))) : inside(day.moonTop.t);
        return html`<div class="over">
            <svg class="way" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                ${outside(day.light).map(([a, b]) => box('night', a, b))}${twilight.map(([a, b]) => box('twilight', a, b))}
                ${svg`<path class="moon-way" d=${line('moon')}></path><path class="sun-way" d=${line('sun')}></path>`}
            </svg>
            ${day.moonTop.altitude > 3 ? html`<span class="word moon-word" style="left: ${moonAt}%; bottom: min(calc(${moonTop}% + ${beside(day.moonTop.t) && !together && moon.altitude > HORIZON ? 0.95 : 0.3}em), calc(100% - 1.25em)); color: var(--sky-color-moon)">Moon</span>` : nothing}
            ${day.noon.altitude > 0 ? html`<span class="word noon-word" style="left: ${inside(day.noon.t)}%; bottom: ${noonOver ? `min(calc(${noon}% + ${beside(day.noon.t) && sun > HORIZON ? 0.95 : 0.4}em), calc(100% - 1.25em))` : `calc(${noon}% - 1.7em)`}; color: var(--sky-color-sun)">Noon</span>` : nothing}
            ${moon.altitude > HORIZON ? html`<svg class="disc moon" viewBox="-8 -8 16 16" style=${place(moon.altitude)}>${svg`<circle class="back" r="7"></circle><circle r="6.6" style="fill: color-mix(in srgb, var(--sky-color-moon) 28%, transparent)"></circle><path style="fill: var(--sky-color-moon)" d=${moonPhasePath(moon.fraction, moon.waxing, 6.6)}></path>`}</svg>` : nothing}
            ${sun > HORIZON ? html`<svg class="disc sun" viewBox="-8 -8 16 16" style=${place(sun)}>${svg`<circle class="back" r="7.5"></circle><circle r="6.6" style="fill: var(--sky-color-sun)"></circle>`}</svg>` : nothing}
        </div>`;
    }

    /**
     * A reading's hours of the day, and whether nothing is known of them (then it has no strip).
     * @param {any} reading @param {ReturnType<typeof skyDay>} day @private
     */
    _strip(reading, day) {
        const { start, end } = day;
        const uv = reading.attribute === 'uv_index', known = this._hours(reading.attribute, start, end);
        // (a source can hold the day's index through the night: with the sun down there is none)
        const lit = (/** @type {{ t: number }} */ h) => day.up.some(([a, b]) => a < h.t + HOUR && b > h.t), none = known.every((h) => h.v === null);
        // (days ahead there is no forecast by the hour: then the day's own value, and the strip says so)
        const whole = none ? this._dayValue(reading.attribute, start) : null;
        const hours = known.map((h) => (uv && !lit(h) && (!none || whole !== null) ? { ...h, v: 0 } : none ? { ...h, v: whole } : h));
        return { reading, uv, hours, none, whole, unknown: none && whole === null };
    }

    /** A strip @param {ReturnType<LCARdSSky['_strip']>} strip @private */
    _renderStrip({ reading, uv, hours, none, whole }) {
        const full = fullAt(reading.attribute, hours), color = resolveColor(reading.color ?? (uv ? this.config?.style?.colors?.sun ?? COLORS.sun : this.config?.style?.colors?.label ?? COLORS.label));
        return html`<div class="strip" data-reading=${reading.attribute}>${readingName(reading)}${none ? ` · ${readingValueText({ attributes: { [reading.attribute]: whole } }, reading.attribute, (v, digits) => haFormatNumber(this.hass, v, { maximumFractionDigits: digits }))} for the day` : nothing}
            <div class="cells">${hours.map((h) => (h.v === null
        ? html`<span class="cell none"></span>`
        : html`<span class="cell" title="${this._clock(h.t)} ${haFormatNumber(this.hass, h.v, { maximumFractionDigits: 1 })}" style="background: color-mix(in srgb, ${color} ${Math.round(10 + 90 * Math.min(1, full ? Math.max(0, h.v) / full : 0))}%, transparent)"></span>`))}</div></div>`;
    }

    /** A block with a name, what it says, and a word under it @param {string} fact @param {ReturnType<typeof skyDay>} day @param {{ latitude: number, longitude: number }} at @param {number} time @private */
    _renderFact(fact, day, at, time) {
        const { name, value, more, lit } = fact === 'daylight' ? this._daylightFact(day) : fact === 'noon' ? { name: 'Sun at its highest', value: `${Math.round(day.noon.altitude) || 0}°`, more: this._clock(day.noon.t) }
            : fact === 'moon' ? this._moonFact(day, at, time) : this._darkFact(day, at);
        return html`<div class="fact ${lit ? 'lit' : ''}" data-fact=${fact}><div class="name">${name}</div><div class="value">${value}</div><div class="more">${more}</div></div>`;
    }

    /** @param {ReturnType<typeof skyDay>} day @returns {{ name: string, value: string, more: string, lit?: boolean }} @private */
    _daylightFact(day) {
        const whole = day.daylight >= day.end - day.start - 60_000, minutes = Math.round(Math.abs(day.change) / 60_000);
        if (!day.daylight) return { name: 'Daylight', value: 'None', more: 'The sun stays down' };
        if (whole) return { name: 'Daylight', value: 'All day', more: 'The sun stays up' };
        return { name: 'Daylight', value: lengthText(day.daylight), more: minutes ? `${minutes} min ${day.change > 0 ? 'more' : 'less'} than yesterday` : 'As long as yesterday' };
    }

    /** @param {ReturnType<typeof skyDay>} day @param {{ latitude: number, longitude: number }} at @param {number} time @returns {{ name: string, value: string, more: string, lit?: boolean }} @private */
    _moonFact(day, at, time) {
        const moon = moonPosition(time, at.latitude, at.longitude), next = day.moonTurns.find((m) => m.t > time) ?? day.moonTurns[day.moonTurns.length - 1];
        const phase = moon.fraction > 0.98 ? 'Full' : moon.fraction < 0.02 ? 'New' : moon.waxing ? 'Waxing' : 'Waning';
        const turn = next ? `${next.up ? (next.t > time ? 'rises' : 'rose') : next.t > time ? 'sets' : 'set'} ${this._clock(next.t)}` : moon.altitude > 0 ? 'up all day' : 'down all day';
        return { name: 'Moon', value: `${Math.round(moon.fraction * 100)}%`, more: `${phase} · ${turn}` };
    }

    /** @param {ReturnType<typeof skyDay>} day @param {{ latitude: number, longitude: number }} at @returns {{ name: string, value: string, more: string, lit?: boolean }} @private */
    _darkFact(day, at) {
        // (from the noon of the place: a night far away begins in another part of the reader's day)
        const noon = day.noon.t, clouds = this._hours('cloud_coverage', noon, noon + 24 * HOUR);
        const key = JSON.stringify([at, noon, clouds.map((c) => c.v)]);
        const dark = this._dark?.key === key ? this._dark.dark : darkSky(at.latitude, at.longitude, noon, (t) => clouds[Math.floor((t - noon) / HOUR)]?.v ?? null);
        this._dark = { key, dark };
        const range = dark.from && dark.to ? `${this._clock(dark.from)} to ${this._clock(dark.to)}` : 'None', bright = (dark.moon ?? 0) >= BRIGHT_MOON;
        if (dark.kind === 'light') return { name: 'Dark and clear', value: range, more: 'It does not get dark' };
        if (dark.kind === 'cloudy') return { name: 'Dark and clear', value: range, more: 'Cloud while it is dark' };
        if (dark.kind === 'dark') return { name: 'Dark', value: range, more: 'Cloud not known' };
        return { name: 'Dark and clear', value: range, more: bright ? 'With a bright moon' : 'Best for stars', lit: true };
    }

    /** @protected */
    _getCardSize() {
        return Math.ceil((this._configPx(this.config?.height) || 350) / 50);
    }

    /** @protected */
    _getGridOptions() {
        return { columns: 12, rows: 6, min_columns: 6, min_rows: 4 };
    }
}
