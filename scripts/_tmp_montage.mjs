// Contact sheet of PNGs (half size) via Playwright: node _tmp_montage.mjs out.png cols a.png b.png ...
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const [out, cols, ...files] = process.argv.slice(2);
const imgs = files.map((f) => `<figure><img src="data:image/png;base64,${readFileSync(f).toString('base64')}"><figcaption>${f.split('/').pop()}</figcaption></figure>`).join('');
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: 960 * +cols / 1.0, height: 600 } });
await p.setContent(`<style>body{margin:0;background:#222;color:#ccc;font:14px sans-serif;display:grid;grid-template-columns:repeat(${cols},960px)}figure{margin:0}img{width:960px;display:block}</style>${imgs}`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
