import { chromium } from '@playwright/test';
const browser = await chromium.connectOverCDP('http://127.0.0.1:9223');
const page = browser.contexts()[0].pages().find((p) => p.url().includes(':8123'));
const cdp = await page.context().newCDPSession(page);
await cdp.send('Network.enable');
if (process.env.CLEAR) { await cdp.send('Network.clearBrowserCache'); console.log('cache cleared'); }
const sent = [];
cdp.on('Network.webSocketFrameSent', ({ response }) => { try { const j = JSON.parse(response.payloadData); for (const m of (Array.isArray(j) ? j : [j])) if (/subscribe/.test(m.type)) sent.push(`${m.id} ${m.type}${m.event_type ? ':' + m.event_type : ''}${m.entity_ids ? ' [' + m.entity_ids.length + ' entities]' : ''}`); } catch {} });
const scripts = [];
cdp.on('Network.responseReceived', ({ response }) => { if (/\/lcards\//.test(response.url)) scripts.push(`${response.status} ${response.fromDiskCache ? 'disk' : response.fromServiceWorker ? 'sw' : 'net'} ${response.url.replace(/^https?:\/\/[^/]+/, '')}`); });
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(8000);
console.log('SENT', sent.join('\n     '));
console.log('LCARDS SCRIPTS', scripts.join('\n     '));
console.log('VERSION', await page.evaluate(() => window.lcards?.version ?? window.__LCARDS_VERSION__ ?? null));
const tags = await page.evaluate(() => [...new Set([...document.querySelectorAll('*')].map((e) => e.localName))].length);
await browser.close().catch(() => {});
