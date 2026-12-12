// Temp (fire tablet item 3): websocket traffic by kind on a dashboard view, dev HA.
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const [dash, view] = (process.argv[2] || 'lcards-demo-public/dashboard-bridge').split('/');
const SECONDS = Number(process.env.SECONDS || 60);
const CHURN = !!process.env.CHURN;
async function call(domain, service, data) {
  await fetch(`${HA_URL}/api/services/${domain}/${service}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
const b = await launchChromium();
const ctx = await newHAContext(b, token);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable');
const stats = { state_changed: { n: 0, bytes: 0 }, entities: { n: 0, bytes: 0 }, other: { n: 0, bytes: 0 } };
let counting = false;
const entitiesInEvents = new Set();
const otherKinds = {};
const sentById = {};
let tplSent = 0; const tplKeys = new Set();
cdp.on('Network.webSocketFrameSent', ({ response }) => { try { const j = JSON.parse(response.payloadData); for (const m of (Array.isArray(j) ? j : [j])) if (m.type === 'render_template' && counting) { tplSent++; tplKeys.add(m.template); } if (m.id) sentById[m.id] = m.type + (m.event_type ? ':' + m.event_type : '') + (m.template ? ' tpl' : ''); } catch {} });
cdp.on('Network.webSocketFrameReceived', ({ response }) => {
  if (!counting) return;
  const text = response.payloadData || '';
  const len = Buffer.byteLength(text);
  let msgs;
  try { const j = JSON.parse(text); msgs = Array.isArray(j) ? j : [j]; } catch { stats.other.n++; stats.other.bytes += len; return; }
  for (const m of msgs) {
    const one = Buffer.byteLength(JSON.stringify(m));
    if (m?.event?.event_type === 'state_changed') { stats.state_changed.n++; stats.state_changed.bytes += one; entitiesInEvents.add(m.event.data?.entity_id); }
    else if (m?.event && (m.event.a || m.event.c || m.event.r)) { stats.entities.n++; stats.entities.bytes += one; }
    else { stats.other.n++; stats.other.bytes += one; const k = m?.type === 'event' ? 'event:' + Object.keys(m.event || {}).slice(0, 4).join(',') + ' id' + m.id : (m?.type || '?'); otherKinds[k] = (otherKinds[k] || 0) + 1; }
  }
});
await openDashboardView(page, dash, view, 4000);
const lcardsEntities = await page.evaluate(() => {
  const s = new Set();
  const walk = (r) => r.querySelectorAll('*').forEach((el) => { if (el.localName?.startsWith('lcards-') && el.config) { if (el.config.entity) s.add(el.config.entity); (el._trackedEntities || []).forEach((e) => s.add(e)); } if (el.shadowRoot) walk(el.shadowRoot); });
  walk(document);
  return { tracked: s.size, total: Object.keys(document.querySelector('home-assistant').hass.states).length };
});
counting = true;
const t0 = Date.now(); let i = 0;
while (Date.now() - t0 < SECONDS * 1000) {
  if (CHURN) { i++; await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 }); if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' }); }
  await page.waitForTimeout(250);
}
counting = false;
const per = (x) => ({ msgs_per_min: Math.round(x.n * 60 / SECONDS), kb_per_min: +(x.bytes * 60 / SECONDS / 1024).toFixed(1) });
console.log('OTHER', JSON.stringify(Object.entries(otherKinds).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => [k, n, sentById[k.replace(/.* id/, '')]])));
console.log(JSON.stringify({ view: `${dash}/${view}`, churn: CHURN, entities: lcardsEntities, distinct_entities_in_state_changed: entitiesInEvents.size, state_changed: per(stats.state_changed), frontend_entities: per(stats.entities), other: per(stats.other), render_template_subscribes_per_min: Math.round(tplSent * 60 / SECONDS), distinct_templates: tplKeys.size }));
await b.close();
