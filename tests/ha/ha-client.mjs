/**
 * Minimal Home Assistant WebSocket client for the real-HA smoke tests (Layer C).
 *
 * Token: $HA_TOKEN, or the first line of .ha-token in the repo root (gitignored).
 * URL:   $HA_URL (default http://localhost:8123).
 *
 * Fixtures created here are all prefixed lcards_test / lcards-test and are created
 * only when missing, so running the suite repeatedly never touches anything else.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export const HA_URL = (process.env.HA_URL ?? 'http://localhost:8123').replace(/\/$/, '');
export const TEST_DASHBOARD = 'lcards-test';

/** @returns {string|null} */
export function readToken() {
    if (process.env.HA_TOKEN) return process.env.HA_TOKEN.trim();
    const file = resolve(root, '.ha-token');
    if (existsSync(file)) return readFileSync(file, 'utf8').split('\n')[0].trim() || null;
    return null;
}

export class HAClient {
    /** @param {string} token */
    static async connect(token) {
        const client = new HAClient();
        await client._open(token);
        return client;
    }

    constructor() {
        this._id = 0;
        this._pending = new Map();
        this._subs = new Map();
    }

    async _open(token) {
        this._token = token;
        const ws = new WebSocket(`${HA_URL.replace(/^http/, 'ws')}/api/websocket`);
        this._ws = ws;
        await new Promise((resolveAuth, rejectAuth) => {
            ws.addEventListener('error', () => rejectAuth(new Error(`cannot reach ${HA_URL}`)), { once: true });
            ws.addEventListener('message', (ev) => {
                const msg = JSON.parse(ev.data);
                if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
                else if (msg.type === 'auth_ok') resolveAuth();
                else if (msg.type === 'auth_invalid') rejectAuth(new Error(`HA rejected the token: ${msg.message}`));
                else this._dispatch(msg);
            });
        });
        // A dropped connection fails every waiting call instead of leaving it pending forever.
        ws.addEventListener('close', () => {
            for (const { reject } of this._pending.values()) reject(new Error('Home Assistant websocket closed'));
            this._pending.clear();
        });
    }

    _dispatch(msg) {
        if (msg.type === 'event') {
            this._subs.get(msg.id)?.(msg.event);
            return;
        }
        const pending = this._pending.get(msg.id);
        if (!pending) return;
        this._pending.delete(msg.id);
        if (msg.success === false) pending.reject(new Error(`${msg.error?.code}: ${msg.error?.message}`));
        else pending.resolve(msg.result);
    }

    /** Send a command and resolve with its result. */
    call(message) {
        const id = ++this._id;
        return new Promise((res, rej) => {
            if (this._ws.readyState !== WebSocket.OPEN) {
                rej(new Error('Home Assistant websocket closed'));
                return;
            }
            this._pending.set(id, { resolve: res, reject: rej });
            this._ws.send(JSON.stringify({ id, ...message }));
        });
    }

    /** Subscribe; resolves with an unsubscribe function. */
    async subscribe(message, onEvent) {
        const id = this._id + 1;
        this._subs.set(id, onEvent);
        await this.call(message);
        return () => this.call({ type: 'unsubscribe_events', subscription: id }).finally(() => this._subs.delete(id));
    }

    callService(domain, service, serviceData = {}) {
        return this.call({ type: 'call_service', domain, service, service_data: serviceData });
    }

    async getState(entityId) {
        const states = await this.call({ type: 'get_states' });
        return states.find(s => s.entity_id === entityId) ?? null;
    }

    /**
     * Write an entity's state in HA's state machine (REST POST /api/states), keeping its
     * attributes unless given. Nothing reaches the device or integration behind the
     * entity: its next real update replaces the value. The recorder does store it.
     */
    async setState(entityId, state, attributes) {
        const current = attributes ? null : await this.getState(entityId);
        const res = await fetch(`${HA_URL}/api/states/${entityId}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${this._token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ state: String(state), attributes: attributes ?? current?.attributes ?? {} }),
        });
        if (!res.ok) throw new Error(`setState ${entityId}: HTTP ${res.status}`);
        return res.json();
    }

    /**
     * Create or replace a script or an automation in the UI-managed config
     * (REST POST /api/config/<kind>/config/<id>), then reload that kind.
     * @param {'script' | 'automation'} kind
     * @param {string} id - the script's object id, or the automation's id
     * @param {Record<string, any>} config
     */
    async saveConfig(kind, id, config) {
        const res = await fetch(`${HA_URL}/api/config/${kind}/config/${id}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${this._token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(config),
        });
        if (!res.ok) throw new Error(`save ${kind} ${id}: HTTP ${res.status} ${await res.text()}`);
        return res.json();
    }

    close() {
        this._ws?.close();
    }
}

// ── Temporary non-admin user ─────────────────────────────────────────────

export const NON_ADMIN_USERNAME = 'lcards_test_nonadmin';

/**
 * Create a temporary non-admin Home Assistant user, log it in for an access
 * token, run `fn(userClient, userId)`, then delete the user and the scoped
 * storage it wrote. A user left behind by an aborted run is deleted first.
 * @param {HAClient} admin
 * @param {(user: HAClient, userId: string) => Promise<void>} fn
 * @param {string} [username] - a second name gives a second user (for nesting)
 */
export async function withNonAdminUser(admin, fn, username = NON_ADMIN_USERNAME) {
    const removeUser = async (userId) => {
        await admin.call({ type: 'lcards/storage/users/clear', user_id: userId }).catch(() => {});
        await admin.call({ type: 'config/auth/delete', user_id: userId });
    };
    for (const u of await admin.call({ type: 'config/auth/list' })) {
        if (u.name === username) await removeUser(u.id);
    }
    const password = `lcards-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    const { user } = await admin.call({ type: 'config/auth/create', name: username, group_ids: ['system-users'] });
    let userClient;
    try {
        await admin.call({ type: 'config/auth_provider/homeassistant/create', user_id: user.id, username: username, password });
        const clientId = `${HA_URL}/`;
        const post = async (path, body, form = false) => {
            const res = await fetch(`${HA_URL}${path}`, {
                method: 'POST',
                headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
                body: form ? new URLSearchParams(body).toString() : JSON.stringify(body),
            });
            if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`);
            return res.json();
        };
        const flow = await post('/auth/login_flow', { client_id: clientId, handler: ['homeassistant', null], redirect_uri: clientId });
        const done = await post(`/auth/login_flow/${flow.flow_id}`, { client_id: clientId, username: username, password });
        if (done.type !== 'create_entry') throw new Error(`login flow did not finish: ${JSON.stringify(done)}`);
        const tokens = await post('/auth/token', { grant_type: 'authorization_code', code: done.result, client_id: clientId }, true);
        userClient = await HAClient.connect(tokens.access_token);
        await fn(userClient, user.id);
    } finally {
        userClient?.close();
        await removeUser(user.id);
    }
}

// ── Fixtures ─────────────────────────────────────────────────────────────

/**
 * Leave no alert behind: the dev Home Assistant's test automation raises yellow alert
 * when `input_select.lcards_test_mode` turns `beta`, and it can run after a test's own
 * `clear_alert`, so the next test started in yellow now and then. Sets the mode back,
 * clears the alert and returns once the alert helper has stayed green for `stableMs`.
 * @param {HAClient} client
 * @param {number} [timeoutMs]
 * @param {number} [stableMs]
 */
export async function ensureGreenAlert(client, timeoutMs = 10_000, stableMs = 350) {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const green = async () => (await client.getState('input_select.lcards_alert_mode'))?.state === 'green_alert';
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'alpha' });
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
        await client.callService('lcards', 'clear_alert');
        await pause(350);
        if (!(await green())) continue;
        // Green for `stableMs`: every other page on this Home Assistant (the lab
        // tablets) plays the alert transition too and writes the mode to the helper
        // when it ends, seconds later on a slow device, after the alert was cleared.
        let held = true;
        for (let waited = 0; waited < stableMs && held; waited += 350) {
            await pause(350);
            held = await green();
        }
        if (held) return;
    }
    throw new Error('the alert helper did not return to green_alert');
}

/** Helpers the test dashboard uses (entity id -> create command). */
export const TEST_HELPERS = {
    'input_boolean.lcards_test_toggle': { type: 'input_boolean/create', name: 'LCARdS Test Toggle' },
    'input_boolean.lcards_test_visible': { type: 'input_boolean/create', name: 'LCARdS Test Visible' },
    'input_number.lcards_test_value': {
        type: 'input_number/create', name: 'LCARdS Test Value', min: 0, max: 100, step: 1, mode: 'slider',
    },
    'input_select.lcards_test_mode': {
        type: 'input_select/create', name: 'LCARdS Test Mode', options: ['alpha', 'beta', 'gamma'],
    },
};

/**
 * Extra lcards_test_* helpers the dashboard gallery (doc/gallery/) uses, so its
 * examples have something to show without touching the dev HA's real entities.
 */
export const GALLERY_HELPERS = {
    'input_number.lcards_test_power': { type: 'input_number/create', name: 'LCARdS Test Power', min: 0, max: 100, step: 1, mode: 'slider', unit_of_measurement: '%' },
    'input_number.lcards_test_shields': { type: 'input_number/create', name: 'LCARdS Test Shields', min: 0, max: 100, step: 1, mode: 'slider', unit_of_measurement: '%' },
    'input_number.lcards_test_temperature': { type: 'input_number/create', name: 'LCARdS Test Temperature', min: 10, max: 35, step: 0.5, mode: 'slider', unit_of_measurement: '°C' },
    'input_number.lcards_test_humidity': { type: 'input_number/create', name: 'LCARdS Test Humidity', min: 0, max: 100, step: 1, mode: 'slider', unit_of_measurement: '%' },
    'input_boolean.lcards_test_lights': { type: 'input_boolean/create', name: 'LCARdS Test Lights' },
    'input_boolean.lcards_test_doors': { type: 'input_boolean/create', name: 'LCARdS Test Doors' },
    // What a keypad types into (the demo board's keypad view; its alarm panel is in demo/package.yaml)
    'input_text.lcards_test_code': { type: 'input_text/create', name: 'LCARdS Test Code', max: 16 },
    // Staged reveals: cards with a visibility condition on it appear as it counts up.
    'input_number.lcards_test_stage': { type: 'input_number/create', name: 'LCARdS Test Stage', min: 0, max: 20, step: 1, mode: 'box' },
    // A date and time: the astrometrics showcase's scene date (R4d)
    'input_datetime.lcards_test_date': { type: 'input_datetime/create', name: 'LCARdS Test Date', has_date: true, has_time: true },
    // The astrometrics showcase's warp: engaged, and its factor
    'input_boolean.lcards_test_warp': { type: 'input_boolean/create', name: 'LCARdS Test Warp' },
    // warp streaks on the flights between stops
    'input_boolean.lcards_test_warp_travel': { type: 'input_boolean/create', name: 'LCARdS Test Warp Travel', initial: true },
    // the size of a nebula in the Live Demo (astro-nebula-volume): starts in the middle, to grow or shrink
    'input_number.lcards_test_size': { type: 'input_number/create', name: 'LCARdS Test Size', min: 0, max: 100, step: 1, initial: 50, mode: 'slider' },
    'input_number.lcards_test_warp_factor': { type: 'input_number/create', name: 'LCARdS Test Warp Factor', min: 1, max: 9.9, step: 0.1, mode: 'slider' },
    // The astrometrics showcase's date rate: the time slider's stops
    'input_select.lcards_test_rate': {
        type: 'input_select/create', name: 'LCARdS Test Rate', options: ['PAUSED', 'LIVE', '1 H/S', '1 D/S', '30 D/S', '1 Y/S'], initial: '1 H/S',
    },
    'input_select.lcards_test_look': { type: 'input_select/create', name: 'LCARdS Test Look', options: ['DIAGRAM', 'REALISTIC', 'MIXED'], initial: 'MIXED' },
    // picard-display's leader-line style (MSD leader lines): bracket labels angled, or level in columns
    'input_select.lcards_test_leaders': { type: 'input_select/create', name: 'LCARdS Test Leaders', options: ['ANGLED', 'LEVEL'], initial: 'ANGLED' },
    // The Crystalline Entity's colour (CE1); its own select, because lcards_test_mode sets the alert mode
    'input_select.lcards_test_color': { type: 'input_select/create', name: 'LCARdS Test Color', options: ['BLUE', 'LAVENDER', 'ORANGE'], initial: 'BLUE' },
};

/** Sample states the gallery shots are taken with: [domain, service, data]. */
export const GALLERY_STATES = [
    ['input_number', 'set_value', { entity_id: 'input_number.lcards_test_power', value: 82 }],
    ['input_number', 'set_value', { entity_id: 'input_number.lcards_test_shields', value: 64 }],
    ['input_number', 'set_value', { entity_id: 'input_number.lcards_test_temperature', value: 21.5 }],
    ['input_number', 'set_value', { entity_id: 'input_number.lcards_test_humidity', value: 46 }],
    ['input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: 40 }],
    ['input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_lights' }],
    ['input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_doors' }],
    ['input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' }],
    ['input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'beta' }],
    ['input_number', 'set_value', { entity_id: 'input_number.lcards_test_stage', value: 20 }],
    ['input_select', 'select_option', { entity_id: 'input_select.lcards_test_leaders', option: 'ANGLED' }],
    // Last: the dev Home Assistant's test automation turns mode beta into yellow alert;
    // the shots (and the dev Home Assistant afterwards) want normal colours
    ['lcards', 'clear_alert', {}],
];

/** Create any missing lcards_test_* helpers. Returns the ids it created. */
export async function ensureHelpers(client, helpers = TEST_HELPERS) {
    const existing = new Set((await client.call({ type: 'get_states' })).map(s => s.entity_id));
    const created = [];
    for (const [entityId, command] of Object.entries(helpers)) {
        if (existing.has(entityId)) continue;
        await client.call(command);
        created.push(entityId);
    }
    return created;
}

/**
 * Home Assistant labels for the label tests (reports/ha-labels-plan.md), the same ids
 * as the sample registries in tests/helpers/card-env.js. Helpers have no device or
 * area, so the labels go on the entities themselves.
 */
export const TEST_LABELS = {
    lcards_test_crew: { name: 'LCARdS Test Crew', icon: 'mdi:account-group', color: 'orange', entities: ['input_boolean.lcards_test_lights', 'input_boolean.lcards_test_doors'] },
    lcards_test_engine: { name: 'LCARdS Test Engine', icon: 'mdi:engine', color: 'blue', entities: ['input_number.lcards_test_power', 'input_number.lcards_test_shields'] },
};

/**
 * Create the test labels if missing and put each on its entities (keeping their other labels).
 * @param {HAClient} client
 */
export async function ensureLabels(client) {
    const existing = new Set((await client.call({ type: 'config/label_registry/list' })).map((/** @type {any} */ l) => l.label_id));
    for (const [id, { name, icon, color }] of Object.entries(TEST_LABELS)) {
        if (existing.has(id)) continue;
        const created = await client.call({ type: 'config/label_registry/create', name, icon, color });
        if (created.label_id !== id) throw new Error(`label ${name} got the id ${created.label_id}, expected ${id}`);
    }
    for (const [id, { entities }] of Object.entries(TEST_LABELS)) {
        for (const entityId of entities) await setEntityLabel(client, entityId, id, true);
    }
}

/**
 * Add or remove one label on an entity, keeping its others.
 * @param {HAClient} client @param {string} entityId @param {string} labelId @param {boolean} on
 */
export async function setEntityLabel(client, entityId, labelId, on) {
    const entry = await client.call({ type: 'config/entity_registry/get', entity_id: entityId });
    const labels = new Set(entry.labels ?? []);
    if (on === labels.has(labelId)) return;
    if (on) labels.add(labelId); else labels.delete(labelId);
    await client.call({ type: 'config/entity_registry/update', entity_id: entityId, labels: [...labels] });
}

/** Create the lcards-test dashboard if missing and (re)write its config from dashboard.yaml. */
export async function ensureDashboard(client) {
    const dashboards = await client.call({ type: 'lovelace/dashboards/list' });
    if (!dashboards.some(d => d.url_path === TEST_DASHBOARD)) {
        await client.call({
            type: 'lovelace/dashboards/create',
            url_path: TEST_DASHBOARD,
            title: 'LCARdS Test',
            mode: 'storage',
            require_admin: false,
            show_in_sidebar: false,
        });
    }
    const config = yaml.load(readFileSync(resolve(root, 'tests/ha/dashboard.yaml'), 'utf8'));
    await client.call({ type: 'lovelace/config/save', url_path: TEST_DASHBOARD, config });
    return config;
}

export const TABLET_LAB_DASHBOARD = 'lcards-tablet-lab';

/**
 * Create (when missing) and save the tablet lab dashboard (tests/tablet/dashboard.yaml),
 * which `npm run lab:tablet` points the lab tablet at. Hidden from the sidebar.
 */
export async function ensureTabletLabDashboard(client) {
    const dashboards = await client.call({ type: 'lovelace/dashboards/list' });
    if (!dashboards.some(d => d.url_path === TABLET_LAB_DASHBOARD)) {
        await client.call({
            type: 'lovelace/dashboards/create',
            url_path: TABLET_LAB_DASHBOARD,
            title: 'LCARdS Tablet Lab',
            mode: 'storage',
            require_admin: false,
            show_in_sidebar: false,
        });
    }
    const config = yaml.load(readFileSync(resolve(root, 'tests/tablet/dashboard.yaml'), 'utf8'));
    await client.call({ type: 'lovelace/config/save', url_path: TABLET_LAB_DASHBOARD, config });
    return config;
}

/**
 * Change an lcards_test input_number's `max` attribute (drives the entity_attr rule test).
 * Uses the helper collection API, so the attribute change is a real state change.
 */
export async function setInputNumberMax(client, objectId, max) {
    const items = await client.call({ type: 'input_number/list' });
    const item = items.find(i => i.id === objectId || i.name?.toLowerCase().replace(/\s+/g, '_') === objectId);
    if (!item) throw new Error(`input_number ${objectId} not found`);
    await client.call({
        type: 'input_number/update', input_number_id: item.id,
        name: item.name, min: item.min, max, step: item.step, mode: item.mode,
    });
}

/**
 * Test rooms for the LCARS shell's room lights (tests/ha/shell-rooms.spec.js): two
 * areas and two template lights, so the shell's registry-built light lists have
 * something to show without touching the dev Home Assistant's real lights or areas.
 * Each lamp follows an lcards_test_* boolean (turn_on / turn_off switch it).
 * `light.lcards_test_lamp` sits in the bridge area; `light.lcards_test_lamp_2`
 * starts with no area (the spec moves it to show the dashboard regenerating).
 */
export const TEST_ROOMS = {
    // plain room names (2026-12-21): a sankey by area shows them as its boxes; the ids stay lcards_test_*
    areas: { bridge: 'Bridge', cargo: 'Cargo Bay' },
    lamps: {
        'light.lcards_test_lamp': {
            name: 'LCARdS Test Lamp', boolean: 'input_boolean.lcards_test_lamp_power',
            level: 'input_number.lcards_test_lamp_level', hue: 'input_number.lcards_test_lamp_hue',
        },
        'light.lcards_test_lamp_2': {
            name: 'LCARdS Test Lamp 2', boolean: 'input_boolean.lcards_test_lamp_2_power',
            level: 'input_number.lcards_test_lamp_2_level', hue: 'input_number.lcards_test_lamp_2_hue',
        },
    },
    // Template sensors over the gallery's input_numbers, in the bridge (room readings).
    sensors: {
        'sensor.lcards_test_bridge_temperature': { name: 'LCARdS Test Bridge Temperature', source: 'input_number.lcards_test_temperature', device_class: 'temperature', unit: '°C' },
        'sensor.lcards_test_bridge_humidity': { name: 'LCARdS Test Bridge Humidity', source: 'input_number.lcards_test_humidity', device_class: 'humidity', unit: '%' },
    },
};

/**
 * Create the TEST_ROOMS areas and lamps when missing, put the first lamp in the
 * bridge area and take the second out of any area. Each lamp is a template light
 * over three helpers (power, brightness level 0-255, hue 0-360 at 80 % saturation),
 * so sliders and match-light colours have something to show. A lamp made before
 * the level and hue helpers existed is deleted and made again. Two template sensors
 * (temperature, humidity) over the gallery's input_numbers sit in the bridge.
 * @param {HAClient} client
 * @returns {Promise<{ bridge: string, cargo: string }>} the two area ids
 */
export async function ensureTestRooms(client) {
    const token = /** @type {any} */ (client)._token;
    const rest = async (/** @type {string} */ path, /** @type {any} */ body) => {
        const res = await fetch(`${HA_URL}${path}`, {
            method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
        return res.json();
    };
    await ensureHelpers(client, Object.fromEntries(Object.values(TEST_ROOMS.lamps).flatMap(l => [
        [l.boolean, { type: 'input_boolean/create', name: `${l.name} Power` }],
        [l.level, { type: 'input_number/create', name: `${l.name} Level`, min: 0, max: 255, step: 1, initial: 180, mode: 'slider' }],
        [l.hue, { type: 'input_number/create', name: `${l.name} Hue`, min: 0, max: 360, step: 1, initial: 30, mode: 'slider' }],
    ])));
    const states = await client.call({ type: 'get_states' });
    const byId = new Map(states.map((/** @type {any} */ s) => [s.entity_id, s]));
    for (const [entityId, lamp] of Object.entries(TEST_ROOMS.lamps)) {
        const current = byId.get(entityId);
        if (current?.attributes?.supported_color_modes?.includes('hs')) continue;
        if (current) {
            const entry = await client.call({ type: 'config/entity_registry/get', entity_id: entityId });
            const res = await fetch(`${HA_URL}/api/config/config_entries/entry/${entry.config_entry_id}`, {
                method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error(`delete ${entityId}: ${res.status}`);
        }
        const { boolean, level, hue } = lamp;
        const on = { action: 'input_boolean.turn_on', target: { entity_id: boolean } };
        const flow = await rest('/api/config/config_entries/flow', { handler: 'template', show_advanced_options: false });
        const step = await rest(`/api/config/config_entries/flow/${flow.flow_id}`, { next_step_id: 'light' });
        await rest(`/api/config/config_entries/flow/${step.flow_id}`, {
            name: lamp.name,
            state: `{{ is_state('${boolean}', 'on') }}`,
            turn_on: [on],
            turn_off: [{ action: 'input_boolean.turn_off', target: { entity_id: boolean } }],
            level: `{{ states('${level}') | int(0) }}`,
            set_level: [{ action: 'input_number.set_value', target: { entity_id: level }, data: { value: '{{ brightness }}' } }, on],
            hs: `{{ (states('${hue}') | float(0), 80) }}`,
            set_hs: [{ action: 'input_number.set_value', target: { entity_id: hue }, data: { value: '{{ h }}' } }, on],
        });
    }
    for (const [entityId, sensor] of Object.entries(TEST_ROOMS.sensors)) {
        if (byId.has(entityId)) continue;
        const flow = await rest('/api/config/config_entries/flow', { handler: 'template', show_advanced_options: false });
        const step = await rest(`/api/config/config_entries/flow/${flow.flow_id}`, { next_step_id: 'sensor' });
        await rest(`/api/config/config_entries/flow/${step.flow_id}`, {
            name: sensor.name,
            state: `{{ states('${sensor.source}') | float(0) }}`,
            device_class: sensor.device_class,
            state_class: 'measurement',
            unit_of_measurement: sensor.unit,
        });
    }
    const areas = await client.call({ type: 'config/area_registry/list' });
    /** @type {Record<string, string>} */
    const areaIds = {};
    for (const [key, name] of Object.entries(TEST_ROOMS.areas)) {
        const found = areas.find((/** @type {any} */ a) => a.name === name);
        areaIds[key] = found ? found.area_id : (await client.call({ type: 'config/area_registry/create', name })).area_id;
    }
    await client.call({ type: 'config/entity_registry/update', entity_id: 'light.lcards_test_lamp', area_id: areaIds.bridge });
    await client.call({ type: 'config/entity_registry/update', entity_id: 'light.lcards_test_lamp_2', area_id: null });
    for (const entityId of Object.keys(TEST_ROOMS.sensors)) {
        await client.call({ type: 'config/entity_registry/update', entity_id: entityId, area_id: areaIds.bridge });
    }
    return /** @type {{ bridge: string, cargo: string }} */ (areaIds);
}

/** The keypad's test code (the spike, 2026-12-22): the template alarm accepts only this */
export const TEST_KEYPAD_CODE = '1234';

/**
 * A code helper and an alarm panel for the keypad (2026-12-22): input_text.lcards_test_code,
 * and alarm_control_panel.lcards_test_alarm, a template alarm whose state is
 * input_select.lcards_test_alarm_state. Its arm and disarm actions change the state only
 * for TEST_KEYPAD_CODE. Home Assistant still accepts the call with any other code (a
 * template alarm can't refuse one, as Alarmo or the manual alarm do): the state just stays.
 * @param {HAClient} client
 */
export async function ensureTestKeypad(client) {
    const token = /** @type {any} */ (client)._token;
    const rest = async (/** @type {string} */ path, /** @type {any} */ body) => {
        const res = await fetch(`${HA_URL}${path}`, {
            method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
        return res.json();
    };
    const select = 'input_select.lcards_test_alarm_state';
    await ensureHelpers(client, {
        'input_text.lcards_test_code': { type: 'input_text/create', name: 'LCARdS Test Code', max: 16 },
        [select]: { type: 'input_select/create', name: 'LCARdS Test Alarm State', options: ['disarmed', 'armed_home', 'armed_away', 'armed_night'], initial: 'armed_away' },
    });
    const states = await client.call({ type: 'get_states' });
    if (states.some((/** @type {any} */ st) => st.entity_id === 'alarm_control_panel.lcards_test_alarm')) return;
    const to = (/** @type {string} */ option) => [
        { if: [{ condition: 'template', value_template: `{{ code != '${TEST_KEYPAD_CODE}' }}` }], then: [{ stop: 'Wrong code', error: true }] },
        { action: 'input_select.select_option', target: { entity_id: select }, data: { option } },
    ];
    const flow = await rest('/api/config/config_entries/flow', { handler: 'template', show_advanced_options: false });
    const step = await rest(`/api/config/config_entries/flow/${flow.flow_id}`, { next_step_id: 'alarm_control_panel' });
    await rest(`/api/config/config_entries/flow/${step.flow_id}`, {
        name: 'LCARdS Test Alarm',
        value_template: `{{ states('${select}') }}`,
        disarm: to('disarmed'),
        arm_home: to('armed_home'),
        arm_away: to('armed_away'),
        arm_night: to('armed_night'),
        code_arm_required: true,
        code_format: 'number',
    });
}

/**
 * Power meters for the sankey and the target filter (2026-12-05): template sensors in
 * watts (device class power) that follow the clock, so their history moves on its own.
 * Loads sit in the TEST_ROOMS areas next to the bridge's lamp and climate sensors (what
 * a filter leaves out); solar and grid supply them, grid being the loads plus a little
 * untracked use, less solar. `phase` turns once an hour.
 */
const PHASE = '(now().minute + now().second / 60) / 60 * 2 * pi';
export const TEST_POWER = {
    'sensor.lcards_test_bridge_console_power': { name: 'LCARdS Test Bridge Console Power', area: 'bridge', state: `{{ (180 + 60 * sin(${PHASE})) | round(0) }}` },
    'sensor.lcards_test_bridge_lighting_power': { name: 'LCARdS Test Bridge Lighting Power', area: 'bridge', state: `{{ (90 + 30 * cos(${PHASE})) | round(0) }}` },
    'sensor.lcards_test_cargo_transporter_power': { name: 'LCARdS Test Cargo Transporter Power', area: 'cargo', state: `{{ (400 + 200 * sin(2 * ${PHASE})) | round(0) }}` },
    'sensor.lcards_test_cargo_climate_power': { name: 'LCARdS Test Cargo Climate Power', area: 'cargo', state: `{{ (650 + 150 * cos(${PHASE})) | round(0) }}` },
    'sensor.lcards_test_solar_power': { name: 'LCARdS Test Solar Power', area: null, state: `{{ (500 + 250 * sin(${PHASE} + 1)) | round(0) }}` },
    'sensor.lcards_test_grid_power': {
        name: 'LCARdS Test Grid Power', area: null,
        state: "{{ (states('sensor.lcards_test_bridge_console_power') | float(0) + states('sensor.lcards_test_bridge_lighting_power') | float(0) + states('sensor.lcards_test_cargo_transporter_power') | float(0) + states('sensor.lcards_test_cargo_climate_power') | float(0) + 120 - states('sensor.lcards_test_solar_power') | float(0)) | round(0) }}",
    },
};

/**
 * Wind for the wind rose (chart_variant: wind_rose, 2026-12-13): template sensors that
 * follow the clock, a direction in degrees (mostly south-west, swinging between
 * south-east and north-north-west) and a speed in km/h. Made with the TEST_POWER
 * sensors (ensureTestPower).
 */
export const TEST_WIND = {
    'sensor.lcards_test_wind_direction': {
        name: 'LCARdS Test Wind Direction', area: null, unit_of_measurement: '°',
        state: `{{ ((225 + 70 * sin(${PHASE}) + 50 * sin(3 * ${PHASE} + 2)) % 360) | round(0) }}`,
    },
    'sensor.lcards_test_wind_speed': {
        name: 'LCARdS Test Wind Speed', area: null, device_class: 'wind_speed', unit_of_measurement: 'km/h',
        state: `{{ (11 + 6 * sin(2 * ${PHASE} + 1) + 3 * cos(5 * ${PHASE})) | round(1) }}`,
    },
};

/**
 * Create the TEST_POWER (and TEST_WIND) sensors when missing and put each in its TEST_ROOMS area.
 * @param {HAClient} client
 */
export async function ensureTestPower(client) {
    const areaIds = await ensureTestRooms(client);
    const token = /** @type {any} */ (client)._token;
    const rest = async (/** @type {string} */ path, /** @type {any} */ body) => {
        const res = await fetch(`${HA_URL}${path}`, {
            method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
        return res.json();
    };
    const existing = new Set((await client.call({ type: 'get_states' })).map((/** @type {any} */ s) => s.entity_id));
    /** @type {Record<string, {name: string, area: string|null, state: string, device_class?: string, unit_of_measurement?: string}>} */
    const sensors = { ...TEST_POWER, ...TEST_WIND };
    for (const [entityId, sensor] of Object.entries(sensors)) {
        if (!existing.has(entityId)) {
            const flow = await rest('/api/config/config_entries/flow', { handler: 'template', show_advanced_options: false });
            const step = await rest(`/api/config/config_entries/flow/${flow.flow_id}`, { next_step_id: 'sensor' });
            const power = entityId in TEST_POWER;
            await rest(`/api/config/config_entries/flow/${step.flow_id}`, {
                name: sensor.name, state: sensor.state, state_class: 'measurement',
                ...(power ? { device_class: 'power', unit_of_measurement: 'W' } : {
                    ...(sensor.device_class && { device_class: sensor.device_class }),
                    unit_of_measurement: sensor.unit_of_measurement,
                }),
            });
        }
        await client.call({ type: 'config/entity_registry/update', entity_id: entityId, area_id: sensor.area ? areaIds[/** @type {'bridge'|'cargo'} */ (sensor.area)] : null });
    }
}


/**
 * Write the demo's geo_location entities into Home Assistant's state machine (an
 * astrometrics geo_locations object draws them): a storm's lightning strikes (source
 * `lcards_demo_lightning`) and a few earthquakes (`lcards_demo_earthquakes`), from
 * tests/helpers/sample-geo.js. State-only entities: no integration is behind them, and a
 * Home Assistant restart drops them (run `npm run demo:push` again).
 * @param {HAClient} client
 * @returns {Promise<number>} how many were written
 */
/**
 * The demo's own device trackers (the weather console view: people and devices): state-only, as the
 * geo_location entities are, so a Home Assistant restart drops them. One at home, one near it, one far.
 * @param {HAClient} client
 * @returns {Promise<number>}
 */
export async function ensureDemoTrackers(client) {
    const trackers = {
        'device_tracker.lcards_demo_shuttle': ['home', 43.7, -79.4, 'Shuttle'],
        'device_tracker.lcards_demo_away_team': ['not_home', 43.9, -78.86, 'Away team'],
        'device_tracker.lcards_demo_runabout': ['not_home', 45.5, -73.57, 'Runabout']
    };
    for (const [id, [state, latitude, longitude, name]] of Object.entries(trackers)) {
        await client.setState(id, /** @type {string} */ (state), { latitude, longitude, gps_accuracy: 20, source_type: 'gps', friendly_name: name });
    }
    return Object.keys(trackers).length;
}

export async function ensureDemoGeo(client) {
    const { sampleGeoStates } = await import('../helpers/sample-geo.js');
    const states = Object.entries(sampleGeoStates(Date.now()));
    for (const [id, s] of states) {
        const a = /** @type {any} */ (s).attributes;
        await client.setState(id.replace('geo_location.sample_', 'geo_location.lcards_demo_'), /** @type {any} */ (s).state, { ...a, source: a.source.replace('sample_', 'lcards_demo_') });
    }
    return states.length;
}
