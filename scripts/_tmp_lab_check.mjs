import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/preview/lab.html'); await p.waitForTimeout(2500);
console.log('lab errors:', errs.length ? errs.join(' | ') : 'none', '| undefined shown:', (await p.locator('body').innerText()).includes('undefined'));
await b.close();
