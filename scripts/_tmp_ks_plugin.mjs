// Plugin commands on the lab tablet's Kiosk Satellite (credentials from .kiosk-satellite, never printed).
// node scripts/_tmp_ks_plugin.mjs <command> [json params]   |   install <zip>
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${process.env.KS_HOST || env.KS_HOST}:${env.KS_PORT || 2324}`;
const call = async (path, body, token) => {
  const res = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  const t = await res.text(); try { return JSON.parse(t); } catch { return { status: res.status, raw: t.slice(0, 300) }; }
};
const { token } = await call('/api/login', { password: env.KS_PASSWORD });
if (!token) throw new Error('login failed');
const [cmd, arg] = process.argv.slice(2);
let params = {};
if (cmd === 'installPlugin') params = { data: readFileSync(arg).toString('base64'), trusted: true };
else if (arg) params = JSON.parse(arg);
const out = cmd.startsWith('/') ? await call(cmd, undefined, token) : await call(`/api/commands/${cmd}`, params, token);
const redact = (o) => JSON.stringify(o, (k, v) => (/password|token|secret/i.test(k) ? '[redacted]' : v), 1);
console.log(process.env.FULL ? redact(out) : redact(out).slice(0, 4000));
