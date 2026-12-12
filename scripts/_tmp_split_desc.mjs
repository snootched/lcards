// One-time: order.yaml descriptions from one string to a list of lines (sentences).
import { readFileSync, writeFileSync } from 'node:fs';
const p = 'demo/order.yaml';
const lines = readFileSync(p, 'utf8').split('\n');
const ABBR = /(?:\be\.g|\bi\.e|\bvs|\bNo|\bSt|\bDr|\bMr|\bapprox|\bincl)\.$/i;
function split(text) {
  const out = []; let cur = '';
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z0-9("'“\[])/);
  for (const part of parts) {
    cur = cur ? `${cur} ${part}` : part;
    if (ABBR.test(cur)) continue;
    out.push(cur); cur = '';
  }
  if (cur) out.push(cur);
  return out;
}
const result = []; let changed = 0;
for (const line of lines) {
  const m = /^(\s*)description: (".*")\s*$/.exec(line);
  if (!m) { result.push(line); continue; }
  const text = JSON.parse(m[2]);
  const parts = split(text);
  result.push(`${m[1]}description:`);
  for (const s of parts) result.push(`${m[1]}  - ${JSON.stringify(s)}`);
  changed++;
}
writeFileSync(p, result.join('\n'));
console.log('converted', changed);
