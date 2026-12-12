import { readFileSync, writeFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const view = process.argv[2], out = process.argv[3];
const call = (d, s, data) => fetch(`${HA_URL}/api/services/${d}/${s}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
const b = await launchChromium();
const ctx = await newHAContext(b, token);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await openDashboardView(page, 'lcards-demo-public', view, 3000);
let i = 0;
const churn = async (ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { i++; await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_power', value: (i * 7) % 100 }); await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 }); if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' }); await page.waitForTimeout(250); } };
async function snap(file) {
  await cdp.send('HeapProfiler.collectGarbage');
  const chunks = []; const h = (e) => chunks.push(e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', h);
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', h);
  writeFileSync(file, chunks.join(''));
}
await churn(15000); await snap(out + '-a.heapsnapshot');
await churn(45000); await snap(out + '-b.heapsnapshot');
console.log('updates', i);
await b.close();
