import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
async function call(domain, service, data = {}) { await fetch(`${HA_URL}/api/services/${domain}/${service}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); }
const b = await launchChromium();
const ctx = await newHAContext(b, token);
const page = await ctx.newPage();
page.on('console', (m) => { const t = m.text(); if (/alert|overlay|portal|error/i.test(t) && !/register-service-worker/.test(t)) console.log('CONSOLE', m.type(), t.replace(/%c|background:[^;]*;|color:[^;]*;|padding:[^;]*;|border-radius:[^;]*;|font-weight:[^;]*;/g,'').slice(0, 220)); });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 6).join(' | ')));
await page.goto(`${HA_URL}/lcards-test/issue-410`);
await page.waitForTimeout(3000);
await page.reload();
await page.waitForFunction(() => !!(document.querySelector('home-assistant')?.hass?.states && window.lcards?.core?.portalOverlayManager), null, { timeout: 30000 });
await page.evaluate(() => customElements.whenDefined('lcards-alert-overlay'));
const t = await page.evaluate(() => performance.now() | 0);
console.log('ready at', t);
await page.evaluate(() => {
  const hm = window.lcards.core.helperManager;
  window.__hs = [];
  const orig = hm._handleStateChange.bind(hm);
  hm._handleStateChange = (key, id, ev) => { window.__hs.push([key, ev.data?.old_state?.state, ev.data?.new_state?.state]); return orig(key, id, ev); };
  window.__subs = [...(hm._subscriptions.get('alert_mode') || [])].length;
  window.__listen = hm.getDebugInfo?.();
});
await call('lcards', 'red_alert');
await page.waitForTimeout(4000);
console.log('helper events', JSON.stringify(await page.evaluate(() => window.__hs)), 'alert_mode subscribers', await page.evaluate(() => window.__subs), JSON.stringify(await page.evaluate(() => window.__listen)));
console.log('mode', await page.evaluate(() => window.lcards.core.themeManager.getAlertMode()), 'shown', await page.evaluate(() => !!window.lcards.core.portalOverlayManager?._slots?.has('alert-overlay')));

await call('lcards', 'clear_alert');
await page.waitForTimeout(1500);
await b.close();
