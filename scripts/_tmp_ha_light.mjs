import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView, collectLcardsErrors } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const call = (d, s, data) => fetch(`${HA_URL}/api/services/${d}/${s}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
const b = await launchChromium();
const ctx = await newHAContext(b, token);
const page = await ctx.newPage();
const errors = collectLcardsErrors(page);
await openDashboardView(page, 'lcards-demo-public', 'button-states', 3000);
const res = await page.evaluate(async () => {
  const ha = document.querySelector('home-assistant');
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;top:60px;left:60px;width:300px;z-index:9999;display:grid;gap:8px;background:#000;padding:8px';
  document.body.appendChild(host);
  const make = (entity) => {
    const c = document.createElement('lcards-button');
    c.setConfig({ type: 'custom:lcards-button', entity, preset: 'lozenge', state_attribute: 'effect',
      text: { name: { content: entity, show: true, color: { default: 'var(--lcars-white)', fire: 'var(--lcars-yellow)' } },
              label: { content: 'LVL', show: true, position: 'top-left', color: { active: 'alpha(rgb(255, 255, 255), match-brightness)' } } },
      style: { card: { color: { background: { active: 'match-light', inactive: 'var(--lcards-gray)' } } } } });
    c.style.height = '56px';
    c.hass = ha.hass;
    host.appendChild(c);
    return c;
  };
  window.__lc = [make('light.bed'), make('light.bathroom')];
  // keep hass current, as Lovelace does
  window.__lcTimer = setInterval(() => { for (const c of window.__lc) if (c.hass !== ha.hass) c.hass = ha.hass; }, 50);
  await new Promise(r => setTimeout(r, 2500));
  for (const c of window.__lc) { c.__resolves = 0; const o = c._resolveButtonStyleSync.bind(c); c._resolveButtonStyleSync = (...a) => { c.__resolves++; return o(...a); }; }
  return true;
});
let i = 0; const t0 = Date.now();
while (Date.now() - t0 < 8000) { i++; await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 }); await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' }); await page.waitForTimeout(200); }
const out = await page.evaluate(() => window.__lc.map(c => { const r = c.shadowRoot; const fill = (e) => e ? (e.getAttribute('fill') || getComputedStyle(e).fill) : null; return { entity: c.config.entity, bg: fill(r.querySelector('.button-group')?.querySelector('path, rect')), level: fill(r.querySelector('text[data-field-id="label"]')), name: fill(r.querySelector('text[data-field-id="name"]')), resolvesDuringChurn: c.__resolves }; }));
console.log('helper updates pushed:', i * 2); console.log(JSON.stringify(out, null, 1));
await page.screenshot({ path: process.argv[2], clip: { x: 50, y: 50, width: 330, height: 150 } });
console.log('lcards errors:', errors.length ? errors : 'none');
await b.close();
