// PATCH one Kiosk Satellite setting on the lab tablet: node scripts/_tmp_ks_set.mjs <key> <json value>
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${env.KS_HOST}:${env.KS_PORT || 2324}`;
const j = (r) => r.json();
const { token } = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: env.KS_PASSWORD }) }).then(j);
const [key, value] = process.argv.slice(2);
const r = await fetch(base + '/api/settings', { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ [key]: JSON.parse(value) }) }).then((x) => x.text());
console.log(r.slice(0, 300));
