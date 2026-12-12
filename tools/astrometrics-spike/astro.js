/**
 * E2a dev page: the three design references (tests/core/fixtures/astro-references.yaml)
 * on the real runtime, src/core/astrometrics/. Query: ref=galaxy|sector|sky,
 * view=<name>, t=<ISO time for the sky>, shot=1 (sets window.__results for measure.mjs).
 */
import yaml from 'js-yaml';
import refsText from '../../tests/core/fixtures/astro-references.yaml?raw';
import effectsText from './effects.yaml?raw';
import { ThemeTokenResolver } from '../../src/core/themes/ThemeTokenResolver.js';
import { lcardsDefaultTokens } from '../../src/core/packs/themes/tokens/lcardsDefaultTokens.js';
import { injectPalette } from '../../src/core/themes/paletteInjector.js';
import { createAstroScene } from '../../src/core/astrometrics/index.js';

injectPalette();
window.lcards = { core: { themeManager: { resolver: new ThemeTokenResolver(lcardsDefaultTokens, document.documentElement) } } };

const q = new URLSearchParams(location.search);
const refs = { ...yaml.load(refsText), ...yaml.load(effectsText) };
const name = refs[q.get('ref')] ? q.get('ref') : 'galaxy';
const config = structuredClone(refs[name]);
if (q.get('view')) config.camera.view = q.get('view');
const hass = { config: { latitude: 43.6535, longitude: -79.3839 }, states: {} };
if (q.get('t')) {
  // pin the clock for the sky reference
  const t = new Date(q.get('t')).valueOf();
  const RealDate = Date;
  globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } };
}

await document.fonts.ready;
const host = document.getElementById('card');
const scene = createAstroScene(host, config, {
  hass,
  onTap: (hit) => { info.textContent = `${hit.kind} ${hit.id}`; return false; }
});
window.__astro = scene;

const bar = document.getElementById('bar');
for (const v of Object.keys(config.camera.views)) {
  const b = document.createElement('button');
  b.textContent = v.toUpperCase();
  b.onclick = () => scene.flyTo(v);
  bar.append(b);
}
for (const r of Object.keys(refs)) {
  const a = document.createElement('a');
  a.href = `?ref=${r}`;
  a.textContent = r;
  bar.append(a);
}
const info = document.createElement('span');
bar.append(info);
const hud = document.getElementById('hud');
setInterval(() => {
  const d = scene.debug();
  hud.textContent = `frames ${d.frames}\nlabels shown ${d.labels.visible}  culled ${d.labels.culled}  occluded ${d.labels.occluded}\nyaw ${d.keys.yaw.toFixed(1)} tilt ${d.keys.tilt.toFixed(1)} dist ${d.keys.distance.toFixed(0)} ${d.projection}`;
}, 250);
const report = () => { const d = scene.debug(); window.__results = { ref: name, frames: d.frames, ready: d.ready, failed: d.failed, labels: d.labels }; };
// strike=1 (NB2c S3): shoot when a lightning strike is near its peak (strike=<n>: the n-th strike)
const atStrike = () => {
  let seen = 0;
  let was = false;
  const want = Math.max(1, Number(q.get('strike')) || 1);
  const poll = () => {
    const list = scene.debug().world?.list ?? [];
    const lit = list.some((b) => b.type === 'lightning' && b.node.visible && b.lines[2]?.material.opacity > 0.75);
    if (lit && !was && ++seen >= want) return report();
    was = lit;
    requestAnimationFrame(poll);
  };
  poll();
};
if (q.get('shot') === '1' && q.get('bench') !== '1' && !q.get('fly')) setTimeout(q.get('strike') ? atStrike : report, 2500);

// rm=<steps>: add the raymarched gas box (E6 step 6 spike) to the live scene
if (q.get('rm')) {
  const { raymarchBox } = await import('./raymarch.js');
  const add = () => {
    const d = scene.debug();
    if (!d.world || !d.ready) return setTimeout(add, 100);
    d.world.scene.add(raymarchBox({ steps: +q.get('rm'), tex: q.get('tex') === '1' }));
    scene.requestFrame();
  };
  add();
}

// bench=1: GPU-inclusive render cost (render + a 1 px readback forces the GPU to finish), orbiting
if (q.get('bench') === '1') {
  const { acquire, render } = await import('../../src/core/packs/backgrounds/webgl/three-runtime.js');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(1500);
  const r = acquire({ onContextLost() {} });
  const gl = r.getContext();
  const px = new Uint8Array(4);
  const d = scene.debug();
  const W = Math.round(host.clientWidth), H = Math.round(host.clientHeight);
  const times = [];
  for (let i = 0; i < 160; i++) {
    d.rig.keys.yaw += 2.25;
    d.rig.apply();
    d.world.layout();
    const t0 = performance.now();
    if (q.get('depth') === '1' && d.depth) {
      d.depth.pending = false;
      d.depth.capture(r, d.world.scene, d.rig.camera, W, H, String(i));
    }
    // as the runtime draws: what an object needs first (a volume nebula's solid depth), then the scene
    const out = render(d.world.scene, d.rig.camera, W, H, (rr) => {
      if (q.get('prepass') !== '0') for (const b of d.world.list) b.prerender?.(rr, d.world.scene, d.rig.camera, W, H, i);
      rr.render(d.world.scene, d.rig.camera);
    });
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    times.push(performance.now() - t0);
    out?.done?.();
    if (i % 8 === 0) await wait(0);
  }
  const s = times.slice(20).sort((a, b) => a - b);
  window.__results = { ref: name, depth: q.get('depth') === '1', size: [W, H], p50: +s[Math.floor(s.length * 0.5)].toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2) };
}

// fly=<view>&at=<ms>: start a fly-to after the first frames, report (and so screenshot) at ms into it
if (q.get('fly')) {
  setTimeout(() => {
    scene.flyTo(q.get('fly'));
    setTimeout(() => { const d = scene.debug(); window.__results = { fly: q.get('fly'), at: +q.get('at'), keys: d.keys }; }, +(q.get('at') ?? 800));
  }, 1500);
}
