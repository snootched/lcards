import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const b = await launchChromium();
const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1600, height: 1000 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
const res = await page.evaluate(async () => {
  const hass = document.querySelector('home-assistant').hass;
  const mk = (css) => { const sh = new CSSStyleSheet(); sh.replaceSync(css); return sh; };
  const host = mk(':host { --uix-theme: lcards-no-uix-theme; }');
  const reset = mk('.lcards-symbiont-container { --uix-theme: initial; }');
  const config = { type: 'custom:lcards-elbow', elbow: { type: 'header-left', segment: { bar_width: 100, bar_height: 22 } }, symbiont: { enabled: true, card: { type: 'entities', title: 'Stock card', entities: ['input_boolean.lcards_test_toggle', 'input_number.lcards_test_power'] } } };
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:60px;display:flex;gap:20px;z-index:9999;background:#000;padding:10px'; document.body.appendChild(box);
  const out = {};
  for (const [name, sheets] of [['as today', []], ['elbow opted out', [host]], ['opted out + container reset', [host, reset]]]) {
    const wrap = document.createElement('div'); wrap.style.cssText = 'width:480px;height:320px;position:relative'; box.appendChild(wrap);
    const card = document.createElement('hui-card'); card.hass = hass; card.config = config; card.load(); wrap.appendChild(card);
    await new Promise((r) => setTimeout(r, 2500));
    const elbow = card.querySelector('lcards-elbow') || card._element;
    if (sheets.length) elbow.shadowRoot.adoptedStyleSheets = [...elbow.shadowRoot.adoptedStyleSheets, ...sheets];
    // the symbiont was styled before the sheets arrived: re-create it so UIX reads the variable fresh
    if (sheets.length) { elbow._unmountSymbiontCard?.(); await elbow._mountSymbiontCard?.(); }
    await new Promise((r) => setTimeout(r, 3500));
    const len = (root) => { const n = root?.querySelector?.(':scope > uix-node') ?? root?.querySelector?.('uix-node'); if (!n) return null; return [...(n.shadowRoot?.querySelectorAll('style') || []), ...n.querySelectorAll('style')].map((s) => s.textContent.length).reduce((a, x) => a + x, 0); };
    const cont = elbow.shadowRoot.querySelector('.lcards-symbiont-container');
    const inner = cont?.querySelector('hui-card')?._element ?? cont?.firstElementChild;
    const ha = inner?.shadowRoot?.querySelector('ha-card');
    out[name] = { elbowUixCss: len(elbow.shadowRoot), symbiont: inner?.tagName, symbiontUixTheme: inner ? getComputedStyle(inner).getPropertyValue('--uix-theme') : null, symbiontUixCss: len(inner?.shadowRoot), haCardRadius: ha ? getComputedStyle(ha).borderTopLeftRadius : null, haCardBg: ha ? getComputedStyle(ha).backgroundColor : null, haCardFont: ha ? getComputedStyle(ha).fontFamily.slice(0, 40) : null };
  }
  return out;
});
console.log(JSON.stringify(res, null, 1));
await page.screenshot({ path: '/tmp/claude-1000/s/800300229607/scratchpad/uix-symbiont.png', clip: { x: 0, y: 50, width: 1560, height: 360 } });
await b.close();
