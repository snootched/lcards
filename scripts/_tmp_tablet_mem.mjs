// Memory of the Bridge dashboard in Kiosk Satellite on a tablet, for the bundle now in custom_components/lcards.
//   node scripts/_tmp_tablet_mem.mjs <label> <adb serial> [ks host]   -> appends to tmp/tablet-lab/memory.jsonl
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [label, serial, ksHost] = process.argv.slice(2);
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${ksHost || env.KS_HOST}:${env.KS_PORT || 2324}`;
const { token } = await (await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: env.KS_PASSWORD }) })).json();
const cmd = async (name, params = {}) => { const r = await (await fetch(`${base}/api/commands/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(params), signal: AbortSignal.timeout(30000) })).json(); return r?.data ?? r; };
const evalJs = async (code) => { let v = await cmd('evalJs', { code }); for (let i = 0; i < 2 && typeof v === 'string'; i++) { try { v = JSON.parse(v); } catch { break; } } return v; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...a) => execFileSync('adb', ['-s', serial, ...a], { encoding: 'utf8' });
const pss = (pid) => { const out = adb('shell', 'dumpsys', 'meminfo', String(pid)); const m = out.match(/TOTAL PSS:\s+(\d+)/) || out.match(/^\s*TOTAL\s+(\d+)/m); return m ? Math.round(Number(m[1]) / 1024) : null; };
const pids = () => { const ps = adb('shell', 'ps', '-A', '-o', 'PID,NAME'); const find = (re) => ps.split('\n').map((l) => l.trim().split(/\s+/)).filter(([, n]) => n && re.test(n)).map(([p]) => Number(p)); return { app: find(/^me\.jxl\.kiosk_satellite$/)[0], renderers: find(/^com\.google\.android\.webview:sandboxed_process/) }; };
const PAGE = `(() => { const o = { version: window.lcards && window.lcards.version, alert: window.lcards && window.lcards.getAlertMode && window.lcards.getAlertMode(), cards: 0, themeCss: 0, heap: performance.memory ? performance.memory.usedJSHeapSize : null, w: innerWidth, h: innerHeight, at: location.pathname };
  const walk = (r) => { for (const e of r.querySelectorAll('*')) { if (/^lcards-(button|elbow|slider|chart|data-grid|select-menu)$/.test(e.localName)) { o.cards++; const u = e.shadowRoot && e.shadowRoot.querySelector('uix-node'); if (u) for (const s of [...(u.shadowRoot ? u.shadowRoot.querySelectorAll('style') : []), ...u.querySelectorAll('style')]) o.themeCss += s.textContent.length; } if (e.shadowRoot) walk(e.shadowRoot); } }; walk(document); return JSON.stringify(o); })()`;
mkdirSync('tmp/tablet-lab', { recursive: true });
await cmd('clearWebCache'); await sleep(15000);
const rows = [];
for (let i = 0; i < 3; i++) {
  await cmd('loadDashboard', { dashboard: 'lcards-demo-public' }); await sleep(4000);
  await cmd('haNavigate', { path: 'lcards-demo-public/dashboard-bridge' }).catch(() => {});
  await sleep(26000);
  const page = await evalJs(PAGE); const p = pids();
  const row = { date: new Date().toISOString(), label, serial: serial.slice(0, 16), sample: i + 1, ...page, heapMB: page.heap ? +(page.heap / 1048576).toFixed(1) : null, themeCssKB: Math.round(page.themeCss / 1024), appPssMB: pss(p.app), rendererPssMB: p.renderers.map(pss).reduce((a, x) => a + (x || 0), 0) };
  delete row.heap; delete row.themeCss;
  rows.push(row); appendFileSync('tmp/tablet-lab/memory.jsonl', JSON.stringify(row) + '\n');
  console.log(JSON.stringify(row));
}
