// Temp: frame rates of the spike view on the lab tablet (Kiosk Satellite remote API + tests/tablet/probe.js)
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${env.KS_HOST}:${env.KS_PORT || 2324}`;
const token = readFileSync('.ha-token', 'utf8').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let auth;
const f = async (path, method = 'GET', body) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  const t = await r.text(); try { return JSON.parse(t); } catch { return { raw: t }; }
};
const cmd = async (name, params = {}) => { const r = await f(`/api/commands/${name}`, 'POST', params); if (r?.ok === false) throw new Error(name + ' ' + JSON.stringify(r).slice(0, 200)); return r?.data ?? r; };
const ev = async (code) => { const r = await cmd('evalJs', { code }); return typeof r === 'string' ? r : JSON.stringify(r); };
const ha = (service, entity) => fetch(`http://localhost:8123/api/services/${service}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ entity_id: entity }) });
auth = (await f('/api/login', 'POST', { password: env.KS_PASSWORD })).token;
if (!auth) throw new Error('login failed');
const view = process.argv[2] || 'lcards-demo/spike-backgrounds';
if (!process.argv.includes('--stay')) {
  await cmd('clearWebCache').catch((e) => console.log('clearWebCache:', e.message));
  await cmd('loadDashboard', { dashboard: view.split('/')[0] }); await sleep(4000);
  await cmd('haNavigate', { path: view }).catch(() => {});
  await sleep(9000);
}
console.log('version', await ev('String(window.lcards && window.lcards.version)'));
console.log('probe', await ev(readFileSync('tests/tablet/probe.js', 'utf8')));
const frames = async () => JSON.parse(await ev('JSON.stringify(window.__lcardsLab.frames())'));
const measure = async (label, secs = 8) => {
  const cost = async () => JSON.parse(await ev('JSON.stringify(window.__lcardsLab.cost())'));
  const a = await frames(), ca = await cost(); await sleep(secs * 1000); const b = await frames(), cb = await cost();
  const pageFrames = (b.page - a.page) || 1;
  console.log(label.padEnd(18), 'main-thread ms per page frame', JSON.stringify(Object.fromEntries(Object.keys(cb).map((k) => [k, +((cb[k] - (ca[k] ?? 0)) / pageFrames).toFixed(2)]).filter(([, v]) => v > 0))));
  const rate = Object.fromEntries(Object.keys(b).filter((k) => typeof b[k] === 'number').map((k) => [k, +((b[k] - (a[k] ?? 0)) / secs).toFixed(1)]).filter(([, v]) => v > 0));
  console.log(label.padEnd(18), JSON.stringify(rate));
};
await ha('input_boolean/turn_off', 'input_boolean.lcards_test_toggle'); await sleep(2500);
await measure('idle');
await ha('input_boolean/turn_on', 'input_boolean.lcards_test_toggle'); await sleep(2500);
await measure('busy');
await ha('input_boolean/turn_off', 'input_boolean.lcards_test_toggle');
console.log('effects', await ev(`JSON.stringify([...document.querySelectorAll('*')].length)`));
