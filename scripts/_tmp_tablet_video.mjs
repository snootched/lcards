// Record the same scripted sequence on the tablet's screen (Kiosk Satellite) for the bundle now served.
//   node scripts/_tmp_tablet_video.mjs <label> <adb serial> <out dir> [ks host]
// Sequence: open Bridge for the first time, leave and come back, a scene twice, leave and come back.
// Writes <out>/<label>.mp4 and <out>/<label>.json (when each step was triggered, ms from the recorder's start).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { HAClient, readToken } from '../tests/ha/ha-client.mjs';
const [label, serial, outDir, ksHost] = process.argv.slice(2);
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${ksHost || env.KS_HOST}:${env.KS_PORT || 2324}`;
const { token } = await (await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: env.KS_PASSWORD }) })).json();
const cmd = async (name, params = {}) => { const r = await (await fetch(`${base}/api/commands/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(params), signal: AbortSignal.timeout(30000) })).json(); return r?.data ?? r; };
const evalJs = (code) => cmd('evalJs', { code });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...a) => execFileSync('adb', ['-s', serial, ...a], { encoding: 'utf8' });
const nav = (path) => evalJs(`(history.pushState(null, '', ${JSON.stringify(path)}), window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })), 'ok')`);
mkdirSync(outDir, { recursive: true });
const ha = await HAClient.connect(readToken());
const alert = (await ha.getState('input_select.lcards_alert_mode'))?.state;
if (alert !== 'green_alert') throw new Error(`the dev Home Assistant is in ${alert}`);
const BOOLEANS = ['lights', 'doors', 'toggle'].map((b) => `input_boolean.lcards_test_${b}`);
const scene = (power, shields) => Promise.all([...BOOLEANS.map((entity_id) => ha.callService('input_boolean', 'toggle', { entity_id })), ha.callService('input_number', 'set_value', { entity_id: 'input_number.lcards_test_power', value: power }), ha.callService('input_number', 'set_value', { entity_id: 'input_number.lcards_test_shields', value: shields })]);

await cmd('clearWebCache'); await sleep(15000);
await cmd('loadDashboard', { dashboard: 'lcards-demo-public' }); await sleep(5000);
// the sidebar off (it lists the dev dashboards), then a fresh page so the view under test is not built yet
await evalJs(`(localStorage.setItem('dockedSidebar', JSON.stringify('always_hidden')), 'ok')`);
await cmd('reload'); await sleep(12000);
await nav('/lcards-demo-public/index'); await sleep(8000);
// No toasts in the picture: with the older bundle LCARdS offers a refresh (the integration reports the newer version)
await evalJs(`(() => { const ha = document.querySelector('home-assistant'); const nm = ha && ha.shadowRoot && ha.shadowRoot.querySelector('notification-manager'); if (nm) nm.style.display = 'none'; return nm ? 'hidden' : 'none'; })()`);
await sleep(500);
const info = JSON.parse(String(await evalJs(`JSON.stringify({ version: window.lcards && window.lcards.version, at: location.pathname, w: innerWidth, h: innerHeight })`)).replace(/^"|"$/g, '').replace(/\\"/g, '"'));

const remote = `/sdcard/lcards-${label}.mp4`;
const rec = spawn('adb', ['-s', serial, 'shell', 'screenrecord', '--bit-rate', '16000000', '--time-limit', '120', remote], { stdio: 'ignore' });
const t0 = Date.now(); const marks = [];
const mark = (name) => { marks.push({ name, ms: Date.now() - t0 }); };
await sleep(3000);
mark('open'); await nav('/lcards-demo-public/dashboard-bridge'); await sleep(8000);
mark('leave1'); await nav('/lcards-demo-public/index'); await sleep(5000);
mark('back'); await nav('/lcards-demo-public/dashboard-bridge'); await sleep(6000);
mark('scene1'); await scene(85, 90); await sleep(3500);
mark('scene2'); await scene(30, 40); await sleep(3500);
mark('leave2'); await nav('/lcards-demo-public/index'); await sleep(5000);
mark('back2'); await nav('/lcards-demo-public/dashboard-bridge'); await sleep(6000);
mark('end');
adb('shell', 'pkill', '-INT', 'screenrecord'); await sleep(3000); rec.kill();
adb('pull', remote, `${outDir}/${label}.mp4`); adb('shell', 'rm', remote);
writeFileSync(`${outDir}/${label}.json`, JSON.stringify({ label, ...info, marks }, null, 1));
console.log(JSON.stringify({ label, ...info, marks: marks.map((m) => `${m.name}@${m.ms}`).join(' ') }));
ha.close();
