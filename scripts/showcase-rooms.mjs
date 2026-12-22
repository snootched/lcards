#!/usr/bin/env node
/**
 * showcase-rooms.mjs - rooms and power meters on the dev Home Assistant's two test floors,
 * so a sankey built by floor and area (the showcase's editor act) has a ship's worth of
 * boxes. Template sensors over the clock (like tests/ha/ha-client.mjs TEST_POWER), all
 * with lcards_test_* ids and short display names (a sankey shows them as boxes), each in
 * its room on the Saucer Section or Drive Section floor.
 * Idempotent: existing areas and sensors are kept.
 *
 *   node scripts/showcase-rooms.mjs
 */
import { HAClient, HA_URL, readToken, ensureTestPower } from '../tests/ha/ha-client.mjs';

const PHASE = '(now().minute + now().second / 60) / 60 * 2 * pi';
/** floor id -> rooms; each room: its meters [key, base W, swing W, phase offset] */
const FLOORS = {
    saucer_section: {
        'Ten Forward': [['replicators', 320, 90, 0.4], ['lighting', 140, 40, 1.9]],
        'Sickbay': [['biobeds', 260, 50, 2.6], ['imaging', 180, 70, 0.9], ['stasis', 90, 15, 3.3]],
        'Astrometrics Lab': [['display', 410, 120, 1.2], ['sensors', 230, 60, 2.2]],
    },
    drive_section: {
        'Main Engineering': [['warp core', 1200, 300, 0.2], ['dilithium chamber', 540, 110, 1.5], ['consoles', 210, 50, 2.8]],
        'Shuttlebay': [['force field', 380, 80, 0.7], ['tractor beam', 260, 120, 2.4]],
        'Deflector Control': [['deflector', 690, 160, 1.1], ['shield grid', 450, 130, 3.0]],
    },
};

/** Display names where two rooms' meters would share one (a sankey keeps one box per name) */
const SHOWN = {
    'sensor.lcards_test_ten_forward_lighting_power': 'Ambient Lighting',
    'sensor.lcards_test_main_engineering_consoles_power': 'Engineering Consoles',
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const token = readToken();
if (!token) { console.error('No HA token: set $HA_TOKEN or put a long-lived token in .ha-token'); process.exit(2); }
const client = await HAClient.connect(token);
const rest = async (path, body) => {
    const res = await fetch(`${HA_URL}${path}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    return res.json();
};

// the bridge and cargo rooms and their meters first (they sit on the two floors already);
// rooms made before 2026-12-21 were named "LCARdS Test Bridge" / "LCARdS Test Cargo"
for (const [id, name] of [['lcards_test_bridge', 'Bridge'], ['lcards_test_cargo', 'Cargo Bay']]) {
    await client.call({ type: 'config/area_registry/update', area_id: id, name }).catch(() => {});
}
await ensureTestPower(client);
// short names on the meters a sankey shows as boxes
const SHORT = {
    'sensor.lcards_test_bridge_console_power': 'Helm Consoles', 'sensor.lcards_test_bridge_lighting_power': 'Bridge Lighting',
    'sensor.lcards_test_cargo_transporter_power': 'Transporter', 'sensor.lcards_test_cargo_climate_power': 'Climate',
    'sensor.lcards_test_solar_power': 'Solar', 'sensor.lcards_test_grid_power': 'Grid',
};
for (const [entityId, name] of Object.entries(SHORT)) await client.call({ type: 'config/entity_registry/update', entity_id: entityId, name });
const floors = new Set((await client.call({ type: 'config/floor_registry/list' })).map((f) => f.floor_id));
const areas = await client.call({ type: 'config/area_registry/list' });
const existing = new Set((await client.call({ type: 'get_states' })).map((s) => s.entity_id));
let made = 0;
for (const [floor, rooms] of Object.entries(FLOORS)) {
    if (!floors.has(floor)) throw new Error(`floor ${floor} is missing on the dev Home Assistant`);
    for (const [room, meters] of Object.entries(rooms)) {
        const name = room;
        let area = areas.find((a) => a.name === name || a.name === `LCARdS Test ${room}`);
        if (!area) area = await client.call({ type: 'config/area_registry/create', name, floor_id: floor });
        else await client.call({ type: 'config/area_registry/update', area_id: area.area_id, name, floor_id: floor });
        for (const [meter, base, swing, offset] of meters) {
            const entityId = `sensor.lcards_test_${slug(room)}_${slug(meter)}_power`;
            if (!existing.has(entityId)) {
                const flow = await rest('/api/config/config_entries/flow', { handler: 'template', show_advanced_options: false });
                const step = await rest(`/api/config/config_entries/flow/${flow.flow_id}`, { next_step_id: 'sensor' });
                await rest(`/api/config/config_entries/flow/${step.flow_id}`, {
                    name: `LCARdS Test ${room} ${meter.replace(/\b\w/g, (c) => c.toUpperCase())} Power`,
                    state: `{{ (${base} + ${swing} * sin(${PHASE} + ${offset})) | round(0) }}`,
                    state_class: 'measurement', device_class: 'power', unit_of_measurement: 'W',
                });
                made++;
            }
            await client.call({ type: 'config/entity_registry/update', entity_id: entityId, area_id: area.area_id, name: SHOWN[entityId] ?? meter.replace(/\b\w/g, (c) => c.toUpperCase()) });
        }
    }
}
console.log(`showcase rooms ready (${made} meters made)`);
client.close();
