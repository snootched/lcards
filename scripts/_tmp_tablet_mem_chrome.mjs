// JavaScript heap of the Bridge dashboard in Chrome on a tablet (CDP), after a forced garbage collection.
//   node scripts/_tmp_tablet_mem_chrome.mjs <label> <cdp port> [url base]  -> appends to tmp/tablet-lab/memory.jsonl
import { readFileSync, appendFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [label, port, base = 'http://192.168.100.186:8123'] = process.argv.slice(2);
const token = readFileSync('.ha-token', 'utf8').trim();
const browser = await chromium.connectOverCDP(`http://localhost:${port}`);
const context = browser.contexts()[0];
for (let i = 0; i < 3; i++) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); await cdp.send('Network.setBypassServiceWorker', { bypass: true });
  await page.addInitScript(({ token, hassUrl }) => { try { localStorage.setItem('hassTokens', JSON.stringify({ access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl, clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '' })); localStorage.setItem('dockedSidebar', JSON.stringify('always_hidden')); } catch { /* not the Home Assistant origin */ } }, { token, hassUrl: base });
  await page.goto(`${base}/lcards-demo-public/dashboard-bridge`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(26000);
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(1000); await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('Performance.enable');
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const dom = await page.evaluate(() => { const o = { version: window.lcards?.version, alert: window.lcards?.getAlertMode?.(), cards: 0, themeCss: 0, w: innerWidth, h: innerHeight };
    const walk = (r) => { for (const e of r.querySelectorAll('*')) { if (/^lcards-(button|elbow|slider|chart|data-grid|select-menu)$/.test(e.localName)) { o.cards++; const u = e.shadowRoot?.querySelector('uix-node'); if (u) for (const s of [...(u.shadowRoot?.querySelectorAll('style') ?? []), ...u.querySelectorAll('style')]) o.themeCss += s.textContent.length; } if (e.shadowRoot) walk(e.shadowRoot); } }; walk(document); return o; });
  const row = { date: new Date().toISOString(), label, host: 'chrome', sample: i + 1, version: dom.version, alert: dom.alert, cards: dom.cards, w: dom.w, h: dom.h, themeCssKB: Math.round(dom.themeCss / 1024), gcHeapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), domNodes: m.Nodes };
  appendFileSync('tmp/tablet-lab/memory.jsonl', JSON.stringify(row) + '\n'); console.log(JSON.stringify(row));
  await page.close();
}
await browser.close();
