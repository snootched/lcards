import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${env.KS_HOST}:${env.KS_PORT || 2324}`;
const { token } = await (await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: env.KS_PASSWORD }) })).json();
const r = await (await fetch(base + '/api/settings', { headers: { authorization: `Bearer ${token}` } })).json();
const out = [];
const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.key === 'string' && /skin|overlayMode/i.test(o.key) && 'value' in o) out.push([o.key, o.value]); Object.values(o).forEach(walk); } };
walk(r);
console.log(JSON.stringify(out));
