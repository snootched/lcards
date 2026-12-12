import { launchChromium } from './lib/ha-browser.mjs';
const VARIANTS = ['smil'];
const b = await launchChromium();
for (const throttle of [1, 4]) {
  for (const variant of VARIANTS) {
    const page = await b.newPage({ viewport: { width: 1300, height: 900 } });
    const cdp = await page.context().newCDPSession(page);
    await page.goto('http://127.0.0.1:4899/harness.html?case=_tmp-picard-12&width=1200');
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 20000 });
    await page.waitForTimeout(1500);
    const count = await page.evaluate((variant) => {
      const anims = [];
      const walk = (root) => { for (const e of root.querySelectorAll('*')) { if (e.tagName === 'animate' && e.getAttribute('attributeName') === 'opacity') anims.push([e, root]); if (e.shadowRoot) walk(e.shadowRoot); } };
      walk(document);
      const sheets = new Map();
      const sheetFor = (root) => { if (!sheets.has(root)) { const s = new CSSStyleSheet(); s.replaceSync(`@keyframes lp { 0%, 100% { opacity: 1 } 50% { opacity: 0.3 } } .lp-smooth { animation: lp 2s linear infinite } .lp-steps { animation: lp 2s steps(16) infinite } .lp-var { opacity: var(--lcards-pulse, 1) }`); root.adoptedStyleSheets = [...root.adoptedStyleSheets, s]; sheets.set(root, s); } };
      if (variant === 'shared-var-steps') {
        try { CSS.registerProperty({ name: '--lcards-pulse', syntax: '<number>', inherits: true, initialValue: '1' }); } catch {}
        const s = new CSSStyleSheet(); s.replaceSync(`@keyframes lpv { 0%, 100% { --lcards-pulse: 1 } 50% { --lcards-pulse: 0.3 } } html { animation: lpv 2s steps(16) infinite }`);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
      }
      for (const [a, root] of anims) {
        const target = a.parentElement;
        if (variant === 'smil') continue;
        a.remove();
        if (variant === 'none') continue;
        sheetFor(root);
        target.classList.add(variant === 'css-smooth' ? 'lp-smooth' : variant === 'css-steps' ? 'lp-steps' : 'lp-var');
      }
      return anims.length;
    }, variant);
    if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    await cdp.send('Performance.enable');
    const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    await page.waitForTimeout(1500);
    const a = await m(); await page.waitForTimeout(8000); const z = await m();
    const r = (k) => Math.round(1000 * (z[k] - a[k]) / 8);
    console.log(`cpu x${throttle} ${variant.padEnd(18)} pulses ${count}  main thread ${String(r('TaskDuration')).padStart(4)} ms/s  (style ${r('RecalcStyleDuration')}, layout ${r('LayoutDuration')}, script ${r('ScriptDuration')})`);
    await page.close();
  }
}
await b.close();
