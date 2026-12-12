import { launchChromium } from './lib/ha-browser.mjs';
const b = await launchChromium();
for (const rm of [false, true]) {
  const page = await b.newPage({ viewport: { width: 1300, height: 700 } });
  if (rm) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:4899/harness.html?case=_tmp-picard-12&width=1200');
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  const r = [];
  for (let i = 0; i < 5; i++) { r.push(await page.evaluate(() => { const out = []; const w = (root) => { for (const e of root.querySelectorAll('rect')) if (e.style.animationName) out.push(e); for (const e of root.querySelectorAll('*')) if (e.shadowRoot) w(e.shadowRoot); }; w(document); return [out.length, out.slice(0, 3).map(e => (+getComputedStyle(e).opacity).toFixed(2)).join('/')]; })); await page.waitForTimeout(250); }
  console.log(rm ? 'reduced motion' : 'normal', JSON.stringify(r));
  if (!rm) await page.screenshot({ path: process.argv[2], clip: { x: 0, y: 0, width: 620, height: 330 } });
  await page.close();
}
await b.close();
