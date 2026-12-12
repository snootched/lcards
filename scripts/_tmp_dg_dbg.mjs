import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
const repos = { before: '/tmp/claude-1000/s/800300229607/scratchpad/pre-open', after: '.' };
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
let port = 4890;
for (const [name, repo] of Object.entries(repos)) {
  const p = port++; const server = spawn('node', [`${repo}/tests/browser/serve.mjs`, String(p)], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800));
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.goto(`http://127.0.0.1:${p}/harness.html?case=data-grid-highlight&seed=7&now=2026-06-01T12:00:00&width=420&height=260`);
  await page.waitForFunction(() => window.__ready !== false, null, { timeout: 30000 });
  const cells = () => page.evaluate(() => [...window.__card.shadowRoot.querySelectorAll('.grid-cell')].map((c) => `${c.textContent.trim()}[${(c.getAttribute('style') || '').replace(/\s+/g, ' ').slice(0, 90)}|anims:${c.getAnimations().length}]`).join('  '));
  const flashes = []; await page.evaluate(() => { window.__fl = 0; const am = window.lcards.core.animationManager; const o = am.playAnimation.bind(am); am.playAnimation = (...a) => { window.__fl++; return o(...a); }; });
  await page.waitForTimeout(1500); console.log(name, 'initial     ', await cells());
  for (const [e, v] of [['input_number.demo_level', '12'], ['input_number.demo_level', '87'], ['switch.demo_switch', 'off'], ['switch.demo_switch', 'on'], ['switch.demo_switch', 'unavailable'], ['switch.demo_switch', 'on']]) { await page.evaluate(([e, v]) => window.__setState(e, v), [e, v]); await page.waitForTimeout(1200); }
  console.log(name, 'after states', await cells(), '| playAnimation calls', await page.evaluate(() => window.__fl));
  await page.close(); server.kill();
}
await browser.close();
