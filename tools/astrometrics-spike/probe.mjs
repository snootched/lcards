import { chromium } from '@playwright/test';
const [query = ''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'] });
const p = await b.newPage({ viewport: { width: 1284, height: 760 } });
await p.goto(`http://localhost:4890/astro.html?${query}`);
await p.waitForFunction(() => window.__results !== undefined, null, { timeout: 60000 });
console.log(await p.evaluate(async () => {
  const d = window.__astro.debug();
  const { viewDepth, depthNear } = await import('/@fs/home/jweyermars/code/lcards/src/core/astrometrics/depth-occlusion.js');
  const cam = d.rig.camera;
  const snap = d.world && d.labelLayer && window.__astro.debug().world ? null : null;
  const snapInfo = d.depth.snapshot ? { w: d.depth.snapshot.w, h: d.depth.snapshot.h, far: d.depth.snapshot.far, covered: d.depth.snapshot.data.filter((v, i) => i % 4 === 3 && v > 128).length } : null;
  return JSON.stringify(snapInfo) + JSON.stringify(d.labelItems.map((it) => ({ id: it.id, reason: it.reason, sx: Math.round(it.sx), sy: Math.round(it.sy), host: it.host, depth: it.world ? viewDepth(it.world, cam).toFixed(2) : null, occ: d.depth.snapshot ? depthNear(d.depth.snapshot, it.sx / 1284, it.sy / 726, 0).toFixed(2) : 'none' })));
}));
await b.close();
