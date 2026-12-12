// Temp: save the lab tablet's screen (Remote Admin /api/screenshot) to a file. Credentials never printed.
import { readFileSync, writeFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const base = `http://${process.env.KS_HOST || env.KS_HOST}:${env.KS_PORT || 2324}`;
const { token } = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: env.KS_PASSWORD }) }).then((r) => r.json());
const out = process.argv[2];
const n = +(process.argv[3] || 1), gap = +(process.argv[4] || 0);
for (let i = 0; i < n; i++) {
  const buf = Buffer.from(await fetch(base + '/api/screenshot', { headers: { authorization: `Bearer ${token}` } }).then((r) => r.arrayBuffer()));
  writeFileSync(n > 1 ? out.replace(/(\.\w+)$/, `-${String(i).padStart(3, '0')}$1`) : out, buf);
  if (gap) await new Promise((r) => setTimeout(r, gap));
}
