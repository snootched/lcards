/**
 * Card environment for mounting real LCARdS cards outside Home Assistant.
 *
 * Shared by the browser test harness (tests/browser/www/harness.js) and the
 * docs site's live card demos (doc/.vitepress/theme/CardDemo.vue). Browser-safe:
 * no node: imports. Sample data functions are passed in (the harness and the
 * docs import chart-demo-data.js from different URLs).
 *
 *   defineHaStubs();
 *   const env = createDemoEnv({ sample: { SAMPLE_ENTITIES, samplePoints, sampleStatistics } });
 *   const card = await env.mount(container, config);
 *   env.setState('light.demo', 'off');          // HA-style update: new snapshot + state_changed
 */
import { createFakeHass, makeStates, compressState } from './fake-hass.js';
import { sampleGeoStates, isGeoTemplate, geoRows } from './sample-geo.js';
import { ALERT_SERVICES } from './demo-states.js';
import { sampleForecast } from './sample-forecast.js';

/** 'mdi:lightbulb-outline' -> 'mdiLightbulbOutline' (the @mdi/js export name) */
export const mdiExportName = (icon) => /^mdi:/.test(String(icon ?? ''))
    ? 'mdi' + String(icon).slice(4).split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')
    : null;

/**
 * Stub the HA elements cards use outside HA (they render nothing useful but must exist).
 * `loadIcons` (the docs site passes `() => import('@mdi/js')`) lets ha-icon draw mdi:*
 * icons as Home Assistant would; without it (the browser test harness) icons stay empty boxes.
 * `dialogs` (the docs site) adds a plain ha-dialog, ha-dialog-footer and ha-button, so an
 * action confirmation (src/utils/lcards-confirm-dialog.js) shows and answers; the browser
 * harness leaves them out (its studio tests style the bare elements themselves).
 * @param {{ loadIcons?: () => Promise<Record<string, string>>, dialogs?: boolean }} [options]
 */
export function defineHaStubs({ loadIcons, dialogs = false } = {}) {
    if (dialogs) defineDialogStubs();
    let icons = null;
    class StubIcon extends HTMLElement {
        static get observedAttributes() { return ['icon']; }
        connectedCallback() {
            this.style.display = 'inline-block'; this.style.width ||= '24px'; this.style.height ||= '24px';
            this._draw();
        }
        attributeChangedCallback() { this._draw(); }
        set icon(v) { this.setAttribute('icon', v ?? ''); }
        get icon() { return this.getAttribute('icon'); }
        async _draw() {
            const name = mdiExportName(this.getAttribute('icon'));
            if (!loadIcons || !name) { this.replaceChildren(); return; }
            icons ??= loadIcons();
            const d = (await icons)[name];
            if (mdiExportName(this.getAttribute('icon')) !== name) return; // changed meanwhile
            if (!d) { this.replaceChildren(); return; }
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('style', 'width:100%;height:100%;display:block');
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', d);
            path.setAttribute('fill', 'currentColor');
            svg.append(path);
            this.replaceChildren(svg);
        }
    }
    for (const tag of ['ha-icon', 'ha-svg-icon', 'ha-state-icon']) {
        if (!customElements.get(tag)) customElements.define(tag, class extends StubIcon {});
    }
    if (!customElements.get('ha-spinner')) customElements.define('ha-spinner', class extends HTMLElement {});
    if (!customElements.get('ha-card')) {
        customElements.define('ha-card', class extends HTMLElement {
            connectedCallback() { this.style.display = 'block'; }
        });
    }
}

/**
 * A modal box in place of Home Assistant's ha-dialog: its headerTitle, its content and
 * footer, a scrim; Esc or a click on the scrim closes it. Closing fires `closed`, as
 * ha-dialog does. Only what showConfirmDialog() uses.
 */
function defineDialogStubs() {
    if (!customElements.get('ha-dialog')) {
        customElements.define('ha-dialog', class extends HTMLElement {
            constructor() {
                super();
                this._open = false;
                this.headerTitle = '';
                this._onKey = (/** @type {KeyboardEvent} */ e) => { if (e.key === 'Escape') this.open = false; };
            }
            get open() { return this._open; }
            set open(value) {
                const was = this._open;
                this._open = Boolean(value);
                if (was && !this._open) {
                    this.style.display = 'none';
                    // after the button's own handler, as ha-dialog fires it after its close animation
                    setTimeout(() => this.dispatchEvent(new CustomEvent('closed', { bubbles: true, composed: true })));
                }
            }
            connectedCallback() {
                Object.assign(this.style, { position: 'fixed', inset: '0', zIndex: '1000', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0, 0, 0, 0.6)' });
                const box = document.createElement('div');
                Object.assign(box.style, { background: '#1c1c1c', color: '#e1e1e1', borderRadius: '24px', padding: '16px', minWidth: '280px', maxWidth: '420px', fontFamily: 'Roboto, sans-serif', boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)' });
                if (this.headerTitle) {
                    const title = document.createElement('div');
                    title.textContent = this.headerTitle;
                    Object.assign(title.style, { fontSize: '22px', padding: '8px 16px 0' });
                    box.append(title);
                }
                box.append(...this.childNodes);
                this.replaceChildren(box);
                this.addEventListener('click', (e) => { if (e.target === this) this.open = false; });
                document.addEventListener('keydown', this._onKey);
            }
            disconnectedCallback() { document.removeEventListener('keydown', this._onKey); }
        });
    }
    if (!customElements.get('ha-dialog-footer')) {
        customElements.define('ha-dialog-footer', class extends HTMLElement {
            connectedCallback() { Object.assign(this.style, { display: 'flex', justifyContent: 'flex-end', gap: '8px', padding: '8px 8px 0' }); }
        });
    }
    if (!customElements.get('ha-button')) {
        customElements.define('ha-button', class extends HTMLElement {
            connectedCallback() {
                const variant = this.getAttribute('variant');
                const plain = this.getAttribute('appearance') === 'plain';
                const fill = variant === 'danger' ? '#db4437' : '#03a9f4';
                Object.assign(this.style, { display: 'inline-block', cursor: 'pointer', padding: '8px 16px', borderRadius: '18px', fontSize: '14px', fontWeight: '500', userSelect: 'none', color: plain ? fill : '#fff', background: plain ? 'transparent' : fill });
                this.setAttribute('role', 'button');
                this.tabIndex = 0;
                if (this.autofocus) queueMicrotask(() => this.focus());
            }
        });
    }
}

/** HA deep-freezes lovelace card configs; do the same so in-place mutation fails outside HA too. */
export function deepFreeze(o) {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) {
        Object.freeze(o);
        Object.values(o).forEach(deepFreeze);
    }
    return o;
}

/**
 * The core injects its font stylesheets after load, so document.fonts.ready can
 * resolve before the LCARS faces even exist. Wait for the Antonio face, then load it.
 */
export async function fontsLoaded() {
    const deadline = performance.now() + 5000;
    while (![...document.fonts].some(f => /antonio/i.test(f.family)) && performance.now() < deadline) {
        await new Promise(r => setTimeout(r, 25));
    }
    await document.fonts.load('400 16px Antonio').catch(() => undefined);
    await document.fonts.ready;
}

const UNITS = [[/wind_(direction|bearing)|bearing/, '°'], [/wind/, 'km/h'], [/temp/, '°C'], [/humid|battery/, '%'], [/power/, 'W'], [/energy/, 'kWh']];
const ON_OFF_DOMAINS = new Set(['switch', 'binary_sensor', 'input_boolean', 'fan', 'automation', 'siren', 'remote']);
const ENTITY_ID = /^(light|switch|sensor|binary_sensor|input_boolean|input_number|input_select|input_text|select|number|climate|fan|cover|lock|media_player|person|device_tracker|sun|weather|automation|scene|script|button|siren|remote|vacuum|water_heater|humidifier|valve)\.[a-z0-9_]+$/;

/**
 * @param {object} opts
 * @param {{ SAMPLE_ENTITIES: string[], samplePoints: Function, sampleStatistics: Function, sampleStates?: Function }} opts.sample
 * @param {number} [opts.now] - pin the sample data (values follow the time of day)
 * @param {boolean} [opts.simulateServices] - toggle/turn_on/turn_off change the fake state; lcards.*_alert set the alert mode
 * @param {Record<string, object>} [opts.extraStates]
 * @param {Record<string, number>} [opts.historyDelay] - entity id -> ms before its history/stream answer
 * @param {((template: string, variables: any, states: Record<string, any>) => string) | null} [opts.renderTemplate] - answers render_template subscriptions (Jinja2; the docs pass tests/helpers/ha-jinja.js); without it they get no answer
 * @param {boolean} [opts.trapEnumeration] - cards get hass.states behind a Proxy that records every enumeration (ownKeys) with its stack in window.__statesEnumerations: a kiosk app filtering updates per view (Kiosk Satellite) switches its filter off on one (K4)
 */
/** Domains whose history is their current value (nothing changes them but the reader) */
const HELPER_DOMAINS = new Set(['input_number', 'input_boolean', 'input_select', 'number']);
/** Domains whose sample history is state words (sampleStates), when the sample module has them */
const TEXT_STATE_DOMAINS = new Set(['climate', 'media_player', 'cover', 'person']);
/**
 * Home Assistant labels in the sample registries (reports/ha-labels-plan.md): `lcards_test_crew`
 * on the lights helper itself and on the doors helper's device; `lcards_test_engine` on the
 * engineering area, where the power and shields helpers are. The temperature helper is in the
 * bridge area, without a label.
 */
export const SAMPLE_REGISTRIES = {
    entities: {
        'input_boolean.lcards_test_lights': { entity_id: 'input_boolean.lcards_test_lights', labels: ['lcards_test_crew'] },
        'input_boolean.lcards_test_doors': { entity_id: 'input_boolean.lcards_test_doors', device_id: 'lcards_test_door_panel', labels: [] },
        'input_number.lcards_test_power': { entity_id: 'input_number.lcards_test_power', area_id: 'lcards_test_engineering', labels: [] },
        'input_number.lcards_test_shields': { entity_id: 'input_number.lcards_test_shields', area_id: 'lcards_test_engineering', labels: [] },
        // a reading in another room, in degrees: what a target's filter on % leaves out
        'input_number.lcards_test_temperature': { entity_id: 'input_number.lcards_test_temperature', area_id: 'lcards_test_bridge', labels: [] },
    },
    devices: {
        lcards_test_door_panel: { id: 'lcards_test_door_panel', name: 'Door panel', area_id: null, labels: ['lcards_test_crew'] },
    },
    areas: {
        lcards_test_engineering: { area_id: 'lcards_test_engineering', name: 'Engineering', floor_id: null, labels: ['lcards_test_engine'] },
        lcards_test_bridge: { area_id: 'lcards_test_bridge', name: 'Bridge', floor_id: null, labels: [] },
    },
};

/** The label registry for the sample labels (names, icons, colours: what the editor shows). */
export const SAMPLE_LABELS = [
    { label_id: 'lcards_test_crew', name: 'LCARdS Test Crew', icon: 'mdi:account-group', color: 'orange', description: null },
    { label_id: 'lcards_test_engine', name: 'LCARdS Test Engine', icon: 'mdi:engine', color: 'blue', description: null },
];

/** Domains Home Assistant gives no toggle, turn_on or turn_off service: a tap's default toggle does nothing there */
const NO_ONOFF_DOMAINS = new Set(['input_number', 'number', 'input_select', 'select', 'input_text', 'text', 'sensor', 'binary_sensor', 'input_datetime']);
/** The code the sample alarm panel takes (alarm_control_panel.lcards_test_alarm), as on the dev Home Assistant */
export const DEMO_ALARM_CODE = '1234';

export function createDemoEnv({ sample, now = Date.now(), simulateServices = false, extraStates = {}, historyDelay = {}, renderTemplate = null, trapEnumeration = false }) {
    /** @type {WeakMap<object, any>} one wrapped hass per hass snapshot, so identity comparisons still hold */
    const trapped = new WeakMap();
    /** @type {string[]} */
    const enumerations = [];
    if (trapEnumeration) /** @type {any} */ (window).__statesEnumerations = enumerations;
    /** The hass a card is given (with trapEnumeration: states behind the recording Proxy) */
    const deliver = (/** @type {any} */ h) => {
        if (!trapEnumeration || !h?.states) return h;
        let w = trapped.get(h);
        if (!w) {
            const states = new Proxy(h.states, {
                ownKeys(target) {
                    enumerations.push(String(new Error('hass.states enumerated').stack));
                    return Reflect.ownKeys(target);
                },
            });
            w = { ...h, states };
            trapped.set(h, w);
        }
        return w;
    };
    const { SAMPLE_ENTITIES, samplePoints, sampleStatistics, sampleStates } = sample;
    // A helper (a slider, a toggle) holds the value it has until someone changes it:
    // its history is that value (sample sensor curves by name would put a 0 to 100
    // slider at 290 W). Other entities get the sample curves.
    // Entities whose states are words (a thermostat's modes, a player) get sample
    // state runs, so a timeline has something to draw.
    const historyRows = (id, start, end) => (HELPER_DOMAINS.has(id.split('.')[0]) && current?.states[id]
        ? [{ s: String(current.states[id].state), lu: start / 1000 }]
        : (sampleStates && TEXT_STATE_DOMAINS.has(id.split('.')[0]) ? sampleStates(id, start, end) : samplePoints(id, start, end))
            .map(p => ({ s: String(p.v), lu: p.t / 1000 })));

    const friendly = (entityId) => entityId.split('.')[1].replace(/^demo_/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

    function sampleState(entityId) {
        const domain = entityId.split('.')[0];
        if (domain === 'light') {
            return { state: 'on', attributes: { friendly_name: friendly(entityId), brightness: 200, rgb_color: [255, 153, 0], color_temp_kelvin: 3500, min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500 } };
        }
        if (ON_OFF_DOMAINS.has(domain)) return { state: 'on', attributes: { friendly_name: friendly(entityId) } };
        if (domain === 'input_select' || domain === 'select') {
            return { state: 'Auto', attributes: { friendly_name: friendly(entityId), options: ['Auto', 'Cool', 'Heat', 'Off'] } };
        }
        if (domain === 'input_number' || domain === 'number') {
            return { state: '40', attributes: { friendly_name: friendly(entityId), min: 0, max: 100, step: 1 } };
        }
        if (domain === 'climate') {
            return { state: 'heat', attributes: { friendly_name: friendly(entityId), temperature: 21, current_temperature: 20.5, hvac_action: 'heating', min_temp: 7, max_temp: 35 } };
        }
        const last = samplePoints(entityId, now - 3_600_000, now).at(-1)?.v;
        const unit = UNITS.find(([re]) => re.test(entityId))?.[1];
        return { state: String(last ?? 0), attributes: { friendly_name: entityId.split('.')[1], ...(unit ? { unit_of_measurement: unit } : {}) } };
    }

    const states = Object.fromEntries(SAMPLE_ENTITIES.map(id => [id, sampleState(id)]));
    // every entity in the sample registries has a state from the start, as in Home Assistant
    for (const id of Object.keys(SAMPLE_REGISTRIES.entities)) states[id] ??= sampleState(id);
    Object.assign(states, {
        'switch.demo_switch': { state: 'off', attributes: { friendly_name: 'Demo Switch' } },
        'input_boolean.demo_toggle': { state: 'on', attributes: { friendly_name: 'Demo Toggle' } },
        'input_number.demo_level': { state: '40', attributes: { friendly_name: 'Demo Level', min: 0, max: 100, step: 1 } },
        'input_select.demo_mode': { state: 'Auto', attributes: { friendly_name: 'Demo Mode', options: ['Auto', 'Cool', 'Heat', 'Off'] } },
        'sun.sun': { state: 'above_horizon', attributes: { friendly_name: 'Sun', elevation: 30 } },
        // every Home Assistant has it (utils/hass-states.js reads it to know the states are in)
        'zone.home': { state: '0', attributes: { friendly_name: 'Home', latitude: 52.37, longitude: 4.89, radius: 100 } },
        // a storm's lightning strikes and a few earthquakes (an astrometrics geo_locations object)
        ...sampleGeoStates(now),
        ...extraStates,
    });

    const base = createFakeHass({
        states,
        // Home Assistant labels on a few gallery helpers (rules and grids by ha_label);
        // Layer C creates the same ones in the dev Home Assistant (tests/ha/ha-client.mjs)
        registries: SAMPLE_REGISTRIES,
        labels: SAMPLE_LABELS,
        // a long-lived page (the docs Live Demo cycles through views): ended subscriptions go
        pruneEnded: true,
        replies: (msg) => {
            switch (msg.type) {
                // the page's own version: another one would show the "LCARdS was updated" toast
                case 'lcards/info': return { version: globalThis.window?.lcards?.version ?? 'demo', available: true };
                // the LCARdS media source (custom_components/lcards/media_source.py): a bundled
                // file is served from the bundle's folder (wherever lcards.js was loaded from)
                case 'media_source/resolve_media': {
                    const m = /^media-source:\/\/lcards\/((?:images|sounds|msd|models)\/.+)$/.exec(msg.media_content_id ?? '');
                    if (!m) throw new Error(`Unresolvable: ${msg.media_content_id}`);
                    const script = /** @type {HTMLScriptElement|null} */ (document.querySelector('script[src*="lcards/lcards.js"]'));
                    const folder = script ? new URL('.', script.src).pathname : '/lcards/';
                    return { url: `${folder}${m[1]}`, mime_type: m[1].endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream' };
                }
                case 'render_template': return { result: '' };
                // Home Assistant's map tiles integration (the astrometrics map object)
                case 'map_tiles/access_token': return { token: 'harness-token' };
                case 'recorder/statistics_during_period': {
                    const start = Date.parse(msg.start_time);
                    const end = Date.parse(msg.end_time);
                    const type = msg.types?.[0] ?? 'mean';
                    return Object.fromEntries(msg.statistic_ids.map(id => [id,
                        sampleStatistics(id, { type, period: msg.period }, start, end).map(p => ({ start: p.t, [type]: p.v }))]));
                }
                case 'history/history_during_period': {
                    const end = msg.end_time ? Date.parse(msg.end_time) : now;
                    return Object.fromEntries(msg.entity_ids.map(id => [id, historyRows(id, Date.parse(msg.start_time), end)]));
                }
                default: return undefined;
            }
        },
        onSubscribe: (msg, push) => {
            if (msg.type === 'render_template' && (renderTemplate || isGeoTemplate(msg))) {
                const result = render(msg);
                lastTemplateResult.set(msg, result);
                push({ result, listeners: { all: false, entities: [], domains: [], time: false } });
                return;
            }
            // a weather entity's forecast (ForecastService): made up from the entity's temperature
            if (msg.type === 'weather/subscribe_forecast') {
                const entity = current.states[msg.entity_id];
                push({ type: msg.forecast_type, forecast: entity ? sampleForecast(entity, msg.forecast_type) : null });
                return;
            }
            if (msg.type === 'history/stream') {
                const end = msg.end_time ? Date.parse(msg.end_time) : now;
                const answer = () => push({ states: Object.fromEntries(msg.entity_ids.map(id => [id, historyRows(id, Date.parse(msg.start_time), end)])) });
                const delay = Math.max(0, ...msg.entity_ids.map(id => historyDelay[id] ?? 0));
                if (delay) setTimeout(answer, delay); else answer();
            }
        },
    });

    // render_template subscriptions stay open (src/core/templates/live-templates.js):
    // like Home Assistant, render again on every state change, send only a changed result
    /** @type {WeakMap<object, string>} */
    const lastTemplateResult = new WeakMap();
    /** @param {any} msg */
    function render(msg) {
        // the astrometrics card's list of geo_location entities: answered from the states, with or without Jinja2
        if (isGeoTemplate(msg)) return geoRows(current.states, msg.variables ?? {});
        try {
            return String(renderTemplate?.(msg.template, msg.variables ?? {}, current.states) ?? '');
        } catch (error) {
            return `(template: ${/** @type {any} */ (error).message})`;
        }
    }

    const cards = new Set();
    let current = base;
    // a new subscribe_entities subscription starts from the current states (never
    // mutate base: it is the first hass the cards hold, and they diff against it)
    /** @type {any} */ (base).__currentStates = () => current.states;

    /** @type {Set<(hass: any, entityId: string) => void>} */
    const stateListeners = new Set();
    const env = {
        /** The latest hass snapshot (a new object after every setState). */
        get hass() { return deliver(current); },
        /** Every service call made by any mounted card. */
        serviceCalls: base.serviceCalls,
        cards,

        /**
         * Change an entity like HA does: an immutable new hass snapshot (old one untouched,
         * so cards can diff old vs new states) plus a state_changed event to subscribers.
         */
        setState(entityId, value) {
            const next = typeof value === 'string' ? { state: value } : value;
            const oldState = current.states[entityId] ?? null;
            const merged = { ...(oldState ?? {}), ...next, attributes: { ...(oldState?.attributes ?? {}), ...(next.attributes ?? {}) } };
            delete merged.last_changed;
            delete merged.last_updated;
            const newState = makeStates({ [entityId]: merged })[entityId];
            current = { ...current, states: { ...current.states, [entityId]: newState } };
            // a copy: a subscriber may end its subscription from inside its callback (pruneEnded splices)
            for (const sub of [...base.connection.subs]) {
                const m = sub.message;
                // the state-change hub's subscription, as Home Assistant sends a change
                if (sub.active && m?.type === 'subscribe_entities' && (!m.entity_ids || m.entity_ids.includes(entityId))) {
                    sub.cb(oldState
                        ? { c: { [entityId]: { '+': { s: newState.state, a: newState.attributes, lu: Date.now() / 1000 } } } }
                        : { a: { [entityId]: compressState(newState) } });
                }
                if (sub.active && m?.type === 'subscribe_events' && (!m.event_type || m.event_type === 'state_changed')) {
                    sub.cb({ event_type: 'state_changed', data: { entity_id: entityId, old_state: oldState, new_state: newState }, time_fired: new Date().toISOString() });
                }
                if (sub.active && m?.type === 'render_template' && (renderTemplate || isGeoTemplate(m)) && lastTemplateResult.has(m)) {
                    const result = render(m);
                    if (result !== lastTemplateResult.get(m)) {
                        lastTemplateResult.set(m, result);
                        sub.cb({ result, listeners: { all: false, entities: [], domains: [], time: false } });
                    }
                }
                // A live history stream (no end_time) gets the change too, as from Home Assistant: charts follow a slider
                if (sub.active && m?.type === 'history/stream' && !m.end_time && m.entity_ids?.includes(entityId)) {
                    sub.cb({ states: { [entityId]: [{ s: String(newState.state), lu: Date.now() / 1000 }] } });
                }
            }
            for (const card of cards) card.hass = deliver(current);
            for (const fn of stateListeners) fn(current, entityId);
            return current;
        },

        /**
         * Replace Home Assistant's entity, device or area registry, as Home Assistant does
         * when a label, area or device changes: a new hass snapshot with new registry objects.
         * @param {{ entities?: object, devices?: object, areas?: object }} next
         */
        setRegistries(next) {
            current = { ...current, ...next };
            for (const card of cards) card.hass = deliver(current);
            return current;
        },

        /**
         * Hear every state change (the docs' view mount re-checks `visibility:` with it).
         * @param {(hass: any, entityId: string) => void} fn
         * @returns {() => void} stop listening
         */
        onState(fn) {
            stateListeners.add(fn);
            return () => stateListeners.delete(fn);
        },

        /**
         * Create `lcards-<type>`, set the (frozen) config and hass, attach it and wait
         * until it has rendered with the LCARS fonts loaded.
         * @param {HTMLElement} container
         * @param {object} config - card config (deep-frozen here, like HA)
         * @param {{ connectFirst?: boolean }} [opts] - attach before setConfig (HA reconfiguring a live card)
         */
        async mount(container, config, { connectFirst = false } = {}) {
            const tag = String(config.type).replace(/^custom:/, '');
            await customElements.whenDefined(tag);
            const card = document.createElement(tag);
            cards.add(card);
            if (connectFirst) {
                card.hass = deliver(current);
                container.appendChild(card);
                await card.updateComplete;
            }
            let setConfigError = null;
            try {
                card.setConfig(deepFreeze(config));
            } catch (error) {
                setConfigError = error.message;
            }
            if (!connectFirst) {
                card.hass = deliver(current);
                container.appendChild(card);
            }
            await card.updateComplete;
            await fontsLoaded();
            // Two frames so first-render work scheduled with rAF settles.
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            card.__setConfigError = setConfigError;
            return card;
        },

        /**
         * Give every entity id mentioned in `config` a sample state if it has none,
         * so examples can use realistic ids (light.living_room) outside HA.
         */
        ensureEntities(config) {
            const missing = new Set();
            (function walk(v) {
                if (typeof v === 'string') { if (ENTITY_ID.test(v) && !current.states[v]) missing.add(v); }
                else if (Array.isArray(v)) v.forEach(walk);
                else if (v && typeof v === 'object') Object.values(v).forEach(walk);
            })(config);
            if (!missing.size) return;
            current = { ...current, states: { ...current.states, ...makeStates(Object.fromEntries([...missing].map(id => [id, sampleState(id)]))) } };
            for (const card of cards) card.hass = deliver(current);
        },

        /** Detach a card and stop pushing hass to it. */
        unmount(card) {
            cards.delete(card);
            card.remove();
        },
    };

    if (simulateServices) {
        // Docs demos: make taps visibly work. toggle / turn_on / turn_off flip the entity.
        const record = base.callService;
        const flip = (s) => (s === 'on' ? 'off' : 'on');
        // What each value-setting service changes, as HA would (sliders, number inputs, ...).
        const VALUE_SERVICES = {
            set_value: (d) => ({ state: String(d.value) }),
            set_cover_position: (d) => ({ state: d.position > 0 ? 'open' : 'closed', attributes: { current_position: d.position } }),
            set_valve_position: (d) => ({ state: d.position > 0 ? 'open' : 'closed', attributes: { current_position: d.position } }),
            set_percentage: (d) => ({ state: d.percentage > 0 ? 'on' : 'off', attributes: { percentage: d.percentage } }),
            set_cover_tilt_position: (d) => ({ attributes: { current_tilt_position: d.tilt_position } }),
            set_temperature: (d) => ({ attributes: Object.fromEntries(['temperature', 'target_temp_low', 'target_temp_high'].filter((k) => d[k] !== undefined).map((k) => [k, d[k]])) }),
            set_humidity: (d) => ({ attributes: { humidity: d.humidity } }),
            volume_set: (d) => ({ attributes: { volume_level: d.volume_level } }),
            select_option: (d) => ({ state: String(d.option) }),
        };
        // light.turn_on attributes that a slider or colour control may send.
        const LIGHT_ATTRS = ['brightness', 'color_temp', 'color_temp_kelvin', 'rgb_color', 'hs_color'];
        // Scripts (demo/package.yaml, added with env.addScripts): action, delay and repeat steps,
        // mode restart; the script is "on" while it runs. A run stops at its next step once replaced.
        /** @type {Map<string, any>} */
        const scripts = new Map();
        /** @type {Map<string, { stopped: boolean }>} */
        const runs = new Map();
        const stopScript = (id) => {
            const run = runs.get(id);
            if (run) run.stopped = true;
            runs.delete(id);
            if (current.states[id]) env.setState(id, 'off');
        };
        const runScript = async (id) => {
            const def = scripts.get(id);
            if (!def) return;
            stopScript(id);
            const run = { stopped: false };
            runs.set(id, run);
            env.setState(id, { state: 'on', attributes: { friendly_name: def.alias ?? id } });
            const delayMs = (d) => typeof d === 'object' ? ((d.hours ?? 0) * 3600 + (d.minutes ?? 0) * 60 + (d.seconds ?? 0)) * 1000 + (d.milliseconds ?? 0) : Number(d) * 1000;
            const steps = async (list) => {
                for (const step of list ?? []) {
                    if (run.stopped) return;
                    if (step.delay !== undefined) await new Promise(r => setTimeout(r, delayMs(step.delay)));
                    else if (step.repeat) {
                        for (let i = 0; i < (step.repeat.count ?? 0) && !run.stopped; i++) await steps(step.repeat.sequence);
                    } else if (step.action) {
                        const [d, srv] = String(step.action).split('.');
                        await simulated(d, srv, step.data ?? {}, step.target);
                    }
                }
            };
            await steps(def.sequence);
            if (runs.get(id) === run) stopScript(id);
        };
        // Automations as small functions (the docs cannot run their Jinja): { entity, run(newState, call) }
        /** @type {{ entity: string, run: (state: any, call: Function) => any }[]} */
        const automations = [];
        const setStateBase = env.setState.bind(env);
        env.setState = (entityId, value) => {
            const before = current.states[entityId]?.state;
            setStateBase(entityId, value);
            const after = current.states[entityId];
            if (after && after.state !== before) {
                for (const a of automations) if (a.entity === entityId) a.run(after, simulated);
            }
        };
        /** Add demo/package.yaml's scripts (their entities appear off). */
        env.addScripts = (defs = {}) => {
            for (const [key, def] of Object.entries(defs)) {
                const id = `script.${key}`;
                scripts.set(id, def);
                if (!current.states[id]) setStateBase(id, { state: 'off', attributes: { friendly_name: def.alias ?? key } });
            }
        };
        /** Add automations as functions (tests/helpers/demo-states.js DEMO_AUTOMATIONS). */
        env.addAutomations = (list = []) => { automations.push(...list); };
        const simulated = async (domain, service, data = {}, target) => {
            await record(domain, service, data, target);
            // lcards.red_alert ... clear_alert, set_alert_mode: the alert helper's state, and
            // the alert mode itself in this tab (no LCARdS integration here to do it)
            const alert = domain === 'lcards' ? (service === 'set_alert_mode' ? data.mode : ALERT_SERVICES[service]) : null;
            if (alert) {
                if (current.states['input_select.lcards_alert_mode']) env.setState('input_select.lcards_alert_mode', alert);
                await globalThis.window?.lcards?.setAlertMode?.(alert, { skipHelperSync: true });
                return { context: { id: 'demo' } };
            }
            // lcards.borg_assimilate / borg_deassimilate: run the sequence in this tab, as
            // IntegrationService does for the integration's event (the fields the demos use)
            const bam = domain === 'lcards' && service.startsWith('borg_') ? globalThis.window?.lcards?.core?.borgAssimilationManager : null;
            if (bam) {
                const opts = {};
                if (data.sound) opts.sound = data.sound;
                if (service === 'borg_assimilate') {
                    if (data.intro_duration) opts.duration = data.intro_duration;
                    /** @type {Record<string, any>} the flat fields, as services.py maps them */
                    const canvas = data.cube ? (data.cube === 'none' ? { cube: false } : { cube: true, cubeStyle: data.cube }) : {};
                    for (const key of ['scene', 'attack', 'extent', 'portion', 'interval', 'backdrop', 'ending', 'pieces', 'locutus', 'src']) if (data[key] !== undefined) canvas[key] = data[key];
                    for (const [key, js] of [['alcove_count', 'alcoveCount'], ['tendril_count', 'tendrilCount'], ['dock_depth', 'dockDepth'], ['dock_hold', 'dockHold']]) if (data[key] !== undefined) canvas[js] = data[key];
                    if (Object.keys(canvas).length) opts.intro = { canvas };
                    bam.assimilate(opts);
                } else if (service === 'borg_deassimilate') bam.deassimilate(opts);
                return { context: { id: 'demo' } };
            }
            // lcards.fly_to / set_clock: the astrometrics cards of this tab, as IntegrationService does
            const astro = domain === 'lcards' && (service === 'fly_to' || service === 'set_clock') ? globalThis.window?.lcards?.cards?.astrometrics : null;
            if (astro) {
                if (service === 'fly_to') astro.flyTo(data.card_id, data.point ? { point: data.point } : { view: data.view }, { duration: data.duration, warp: data.warp });
                else astro.setClock(data.card_id, { date: data.date, rate: data.rate });
                return { context: { id: 'demo' } };
            }
            // lcards.split_chart: the chart cards of this tab, as IntegrationService does
            const charts = domain === 'lcards' && service === 'split_chart' ? globalThis.window?.lcards?.cards?.chart : null;
            if (charts) {
                charts.split(data.card_id, data.split ?? 'toggle');
                return { context: { id: 'demo' } };
            }
            // a script: script.<id>, or script.turn_on with its entity
            if (domain === 'script') {
                const byEntity = ['turn_on', 'turn_off', 'toggle'].includes(service);
                const which = byEntity ? [data.entity_id ?? target?.entity_id].flat().filter(Boolean) : [`script.${service}`];
                for (const id of which) {
                    if (service === 'turn_off' || (service === 'toggle' && runs.has(id))) stopScript(id);
                    else runScript(id);
                }
                return { context: { id: 'demo' } };
            }
            const ids = [data.entity_id ?? target?.entity_id].flat().filter(Boolean);
            for (const id of ids) {
                const state = current.states[id]?.state;
                // an alarm panel takes the sample code (DEMO_ALARM_CODE) and refuses any other, as Home Assistant does
                if (domain === 'alarm_control_panel' && /^alarm_(disarm|arm_\w+)$/.test(service)) {
                    if (String(data.code ?? '') !== DEMO_ALARM_CODE) throw new Error('Invalid alarm code');
                    env.setState(id, service === 'alarm_disarm' ? 'disarmed' : `armed_${service.slice('alarm_arm_'.length)}`);
                    continue;
                }
                // a number set outside its range is refused, as Home Assistant does
                if (service === 'set_value' && (domain === 'input_number' || domain === 'number')) {
                    const a = current.states[id]?.attributes ?? {};
                    const v = Number(data.value);
                    if (!Number.isFinite(v) || (Number.isFinite(Number(a.min)) && v < Number(a.min)) || (Number.isFinite(Number(a.max)) && v > Number(a.max))) {
                        throw new Error(`Value ${data.value} for ${id} is out of range`);
                    }
                }
                if (service === 'increment' || service === 'decrement') {
                    // input_number / number / counter: one step, held inside min and max
                    const a = current.states[id]?.attributes ?? {};
                    const step = Number(a.step) || 1;
                    let v = Number(state) + (service === 'increment' ? step : -step);
                    if (Number.isFinite(Number(a.max))) v = Math.min(Number(a.max), v);
                    if (Number.isFinite(Number(a.min))) v = Math.max(Number(a.min), v);
                    if (Number.isFinite(v)) env.setState(id, String(Number(v.toFixed(6))));
                    continue;
                }
                // input_select/select: the next or previous option (cycle: true wraps, as in Home Assistant)
                if (service === 'select_next' || service === 'select_previous') {
                    const options = current.states[id]?.attributes?.options ?? [];
                    const i = options.indexOf(state);
                    if (!options.length) continue;
                    let j = i + (service === 'select_next' ? 1 : -1);
                    if (j < 0 || j >= options.length) j = data.cycle === false ? Math.max(0, Math.min(options.length - 1, j)) : (j + options.length) % options.length;
                    env.setState(id, String(options[j]));
                    continue;
                }
                // number, select and text helpers have no on/off services in Home Assistant
                if (['toggle', 'turn_on', 'turn_off'].includes(service) && NO_ONOFF_DOMAINS.has(id.split('.')[0])) continue;
                if (service === 'toggle') env.setState(id, flip(state));
                else if (service === 'turn_off') env.setState(id, 'off');
                else if (service === 'turn_on') {
                    const attributes = Object.fromEntries(LIGHT_ATTRS.filter(k => data[k] !== undefined).map(k => [k, data[k]]));
                    if (data.brightness_pct !== undefined) attributes.brightness = Math.round(data.brightness_pct * 2.55);
                    env.setState(id, { state: 'on', attributes });
                } else if (VALUE_SERVICES[service]) env.setState(id, VALUE_SERVICES[service](data));
            }
            return { context: { id: 'demo' } };
        };
        base.callService = simulated;
        current = { ...base };
    }

    return env;
}
