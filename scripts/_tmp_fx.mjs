import { launchChromium } from './lib/ha-browser.mjs';
const b = await launchChromium();
for (const throttle of [1, 4]) for (const fx of (process.argv[2] || 'static,pixelate,scanline').split(',')) {
  const page = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const cdp = await page.context().newCDPSession(page);
  await page.goto('http://127.0.0.1:4899/harness.html?case=button-lozenge');
  await page.waitForFunction(() => window.__ready === true);
  const ok = await page.evaluate((fx) => { const m = window.lcards.core.screenEffectManager; const p = m.catalog().find(c => c.name === fx || c.name?.includes(fx)); if (!p) return m.catalog().map(c => c.name).join(','); m.apply(p.name, fx === 'scanline' ? { scroll: 30 } : {}); return p.name; }, fx);
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await cdp.send('Performance.enable');
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  await cdp.send('HeapProfiler.enable');
  await page.waitForTimeout(1500);
  const a = await m(); await page.waitForTimeout(6000); const z = await m();
  const r = (k) => Math.round(1000 * (z[k] - a[k]) / 6);
  console.log(`cpu x${throttle} ${String(ok).padEnd(14)} main ${String(r('TaskDuration')).padStart(4)} ms/s  script ${r('ScriptDuration')}  gc-ish heap ${(z.JSHeapUsedSize/1e6).toFixed(1)}MB`);
  if (throttle === 1 && process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${fx}.png`, clip: { x: 0, y: 0, width: 400, height: 250 } });
  await page.close();
}
await b.close();
