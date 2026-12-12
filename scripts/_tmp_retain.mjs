import { readFileSync } from 'node:fs';
const s = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const target = process.argv[3];
const m = s.snapshot.meta, nf = m.node_fields.length, ef = m.edge_fields.length;
const nTypes = m.node_types[0], eTypes = m.edge_types[0];
const iT = m.node_fields.indexOf('type'), iN = m.node_fields.indexOf('name'), iEC = m.node_fields.indexOf('edge_count');
const N = s.nodes.length / nf;
const firstEdge = new Uint32Array(N + 1);
for (let i = 0; i < N; i++) firstEdge[i + 1] = firstEdge[i] + s.nodes[i * nf + iEC] * ef;
const rev = Array.from({ length: N }, () => []);
for (let i = 0; i < N; i++) for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += ef) {
  const et = eTypes[s.edges[e]]; if (et === 'weak') continue;
  const to = s.edges[e + 2] / nf; const nm = (et === 'element' || et === 'hidden') ? s.edges[e + 1] : s.strings[s.edges[e + 1]];
  rev[to].push([i, `${et}:${nm}`]);
}
const name = (i) => `${nTypes[s.nodes[i * nf + iT]]}:${s.strings[s.nodes[i * nf + iN]].slice(0, 70)}`;
const starts = []; for (let i = 0; i < N; i++) if (s.strings[s.nodes[i * nf + iN]] === target && nTypes[s.nodes[i * nf + iT]] === 'object') starts.push(i);
console.log('instances', starts.length);
for (const start of starts.slice(-2)) {
  // BFS toward roots (node 0 is the synthetic root)
  const prev = new Map([[start, null]]); const q = [start]; let found = null;
  while (q.length && !found) { const x = q.shift(); for (const [p, en] of rev[x]) { if (prev.has(p)) continue; prev.set(p, [x, en]); if (p === 0) { found = p; break; } q.push(p); } }
  const chain = []; let c = found;
  while (c !== null && c !== undefined && prev.get(c)) { const [x, en] = prev.get(c); chain.push(`${name(c)} --${en}-->`); c = x; }
  chain.push(name(start));
  console.log('\n' + chain.slice(-14).join('\n'));
}
