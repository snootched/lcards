import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
const repos = { before: '/tmp/claude-1000/s/800300229607/scratchpad/pre-open', after: '.' };
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
let port = 4880;
for (const [name, repo] of Object.entries(repos)) {
  const p = port++; const server = spawn('node', [`${repo}/tests/browser/serve.mjs`, String(p)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${p}/harness.html?case=${process.argv[2]}&seed=7&width=420&height=260`);
  await page.waitForFunction(() => window.__ready !== false, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  console.log(name, 'inline', JSON.stringify(await page.evaluate(() => { const c = window.__card; return [c, ...c.shadowRoot.querySelectorAll('*')].filter((e) => /shadow|filter/.test(e.getAttribute('style') || '')).map((e) => `${e.localName}.${e.className?.baseVal ?? e.className}: ${e.getAttribute('style').slice(0, 140)}`); })), JSON.stringify(await page.evaluate(() => { const am = window.lcards.core.animationManager; const out = {}; for (const k of Object.keys(am)) { const v = am[k]; if (v instanceof Map) out[k] = [...v.keys()].slice(0, 6); } return out; })));
  console.log(name, 'anims', JSON.stringify(await page.evaluate(async () => { const c = window.__card; const out = []; for (let i = 0; i < 3; i++) { const els = [c, ...c.shadowRoot.querySelectorAll('*')]; out.push(els.flatMap((e) => (e.getAnimations?.() ?? []).map((a) => `${e.localName}${e.className?.baseVal ? '.' + e.className.baseVal : ''}:${a.playState}:${JSON.stringify(a.effect?.getKeyframes?.().map((k) => k.filter || k.transform || k.opacity).slice(0, 2))}`)).join(' | ') + ' || svg filter=' + getComputedStyle(c.shadowRoot.querySelector('svg')).filter.slice(0, 60) + ' host filter=' + getComputedStyle(c).filter.slice(0, 50)); await new Promise((r) => setTimeout(r, 400)); } return out; })));
  console.log(name, JSON.stringify(await page.evaluate(() => { const c = window.__card; const host = c.shadowRoot.querySelector('#lcards-symbiont-host'); const s = c._symbiontElement; const anims = [...c.shadowRoot.querySelectorAll('*')].flatMap((e) => e.getAnimations?.() ?? []).length;
    return { symbiontAttached: !!(host && s && host.contains(s)), imprint: s?.shadowRoot?.querySelector('#lcards-symbiont-imprint')?.textContent.replace(/\s+/g, ' ').slice(0, 160) ?? null, lastImprint: c._lastImprintCss?.length ?? null, symUpdates: s?.hasUpdated, waapi: anims, scopes: Object.keys(window.lcards?.core?.animationManager?.scopes ? Object.fromEntries(window.lcards.core.animationManager.scopes) : {}), running: (window.lcards?.core?.animationManager?.getActiveAnimations?.() ?? []).length, filter: getComputedStyle(c.shadowRoot.querySelector('svg') ?? c).filter, errors: window.__errors }; })));
  await page.close(); server.kill();
}
await browser.close();
