/**
 * Sample states for the demo views (demo/views/) outside Home Assistant: the docs
 * site's live demo (doc/.vitepress/theme/card-demo-runtime.js). The same sample
 * values the dashboard gallery shots use on the dev HA (GALLERY_STATES in
 * tests/ha/ha-client.mjs), plus the few non-personal entities the demos may use.
 * Browser-safe: no node imports.
 */
const number = (name, state, min, max, unit) => ({ state: String(state), attributes: { friendly_name: name, min, max, step: 1, ...(unit ? { unit_of_measurement: unit } : {}) } });
const toggle = (name, on) => ({ state: on ? 'on' : 'off', attributes: { friendly_name: name } });

export const DEMO_STATES = {
    'input_number.lcards_test_value': number('LCARdS Test Value', 40, 0, 100),
    'input_number.lcards_test_power': number('LCARdS Test Power', 82, 0, 100, '%'),
    'input_number.lcards_test_shields': number('LCARdS Test Shields', 64, 0, 100, '%'),
    'input_number.lcards_test_temperature': number('LCARdS Test Temperature', 21.5, 10, 35, '°C'),
    'input_number.lcards_test_humidity': number('LCARdS Test Humidity', 46, 0, 100, '%'),
    // 0 as in a fresh install: the showcase's tour starts at its first stop (the galaxy)
    'input_number.lcards_test_stage': number('LCARdS Test Stage', 0, 0, 20),
    'input_boolean.lcards_test_toggle': toggle('LCARdS Test Toggle', false),
    'input_boolean.lcards_test_visible': toggle('LCARdS Test Visible', true),
    'input_boolean.lcards_test_lights': toggle('LCARdS Test Lights', true),
    'input_boolean.lcards_test_doors': toggle('LCARdS Test Doors', false),
    // the keypad's samples, as on the dev Home Assistant (tests/ha/ha-client.mjs ensureTestKeypad): code 1234
    'alarm_control_panel.lcards_test_alarm': { state: 'armed_away', attributes: { friendly_name: 'LCARdS Test Alarm', code_format: 'number', code_arm_required: true } },
    // the demo board's manual alarm (the dev Home Assistant's configuration.yaml; code 1234, refuses a wrong one)
    'alarm_control_panel.lcards_test_security': { state: 'disarmed', attributes: { friendly_name: 'LCARdS Test Security', code_format: 'number', code_arm_required: true } },
    'input_text.lcards_test_code': { state: '', attributes: { friendly_name: 'LCARdS Test Code', min: 0, max: 20, mode: 'text' } },
    'input_select.lcards_test_mode': { state: 'beta', attributes: { friendly_name: 'LCARdS Test Mode', options: ['alpha', 'beta', 'gamma'] } },
    'sensor.desk_sensor_temperature': { state: '22.4', attributes: { friendly_name: 'Desk Temperature', unit_of_measurement: '°C', device_class: 'temperature' } },
    'zone.home': { state: '0', attributes: { friendly_name: 'Home', latitude: 51.4779, longitude: -0.0015, radius: 100 } },
    'sun.sun': { state: 'above_horizon', attributes: { friendly_name: 'Sun', elevation: 30, azimuth: 160 } },
    'input_select.lcards_alert_mode': {
        state: 'green_alert',
        attributes: { friendly_name: 'LCARdS Alert Mode', options: ['green_alert', 'red_alert', 'yellow_alert', 'blue_alert', 'gray_alert', 'black_alert'] },
    },
    // the alert overlay docs' "message from a helper" example
    'input_text.lcards_alert_message': { state: 'SECURITY LOCKDOWN IN PROGRESS', attributes: { friendly_name: 'LCARdS Alert Message', max: 255 } },
};

/** lcards.<service> alert actions -> the alert mode they set. */
export const ALERT_SERVICES = {
    red_alert: 'red_alert',
    yellow_alert: 'yellow_alert',
    blue_alert: 'blue_alert',
    gray_alert: 'gray_alert',
    black_alert: 'black_alert',
    clear_alert: 'green_alert',
};

/**
 * demo/package.yaml's automations as functions, for the docs (no Home Assistant to run
 * their Jinja): the same trigger entity and the same action. One per automation id
 * (tests/docs/demo-dashboard.test.js checks they match).
 * @type {{ id: string, entity: string, run: (state: { state: string }, call: (domain: string, service: string, data?: any) => any) => any }[]}
 */
export const DEMO_AUTOMATIONS = [
    {
        // the showcase's alert status from the mode select: alpha normal, beta yellow, gamma red
        id: 'lcards_test_alert',
        entity: 'input_select.lcards_test_mode',
        run: (s, call) => call('lcards', 'set_alert_mode', { mode: { alpha: 'green_alert', beta: 'yellow_alert', gamma: 'red_alert' }[s.state] ?? 'green_alert' }),
    },
    {
        // the showcase's scene date from the date helper
        id: 'lcards_test_date',
        entity: 'input_datetime.lcards_test_date',
        run: (s, call) => call('lcards', 'set_clock', { card_id: 'astro_showcase', date: s.state }),
    },
];
