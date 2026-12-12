// Plugin commands on the lab tablet's Kiosk Satellite (credentials from .kiosk-satellite, never printed).
// node scripts/_tmp_ks_plugin.mjs <command> [json params]   |   install <zip>
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${env.KS_HOST}:${env.KS_PORT || 2324}`;
const call = async (path, body, token) => {
  const res = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  const t = await res.text(); try { return JSON.parse(t); } catch { return { status: res.status, raw: t.slice(0, 300) }; }
};
const { token } = await call('/api/login', { password: env.KS_PASSWORD });
if (!token) throw new Error('login failed');
const logs = await call('/api/logs', undefined, token);
process.stdout.write(JSON.stringify(logs));
