import { readFileSync } from 'node:fs';
function agg(file) {
  const s = JSON.parse(readFileSync(file, 'utf8'));
  const f = s.snapshot.meta.node_fields, n = f.length, types = s.snapshot.meta.node_types[0];
  const iT = f.indexOf('type'), iN = f.indexOf('name'), iS = f.indexOf('self_size');
  const m = new Map();
  for (let k = 0; k < s.nodes.length; k += n) {
    const t = types[s.nodes[k + iT]]; let name = s.strings[s.nodes[k + iN]];
    if (t === 'string' || t === 'concatenated string' || t === 'sliced string') name = '(string) ' + name.slice(0, 60).replace(/\s+/g, ' ');
    const key = `${t}:${name}`;
    const e = m.get(key) || [0, 0]; e[0]++; e[1] += s.nodes[k + iS]; m.set(key, e);
  }
  return m;
}
const a = agg(process.argv[2]), b = agg(process.argv[3]);
const rows = [];
for (const [k, [c, sz]] of b) { const [c0, s0] = a.get(k) || [0, 0]; rows.push([k, c - c0, sz - s0]); }
rows.sort((x, y) => y[2] - x[2]);
for (const r of rows.slice(0, 40)) console.log(String(r[2]).padStart(10), String(r[1]).padStart(7), r[0].slice(0, 120));
