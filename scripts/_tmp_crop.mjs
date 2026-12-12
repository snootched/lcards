import { chromium } from 'playwright';
const [inp, out, y, h] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: 1500, height: +h } });
await p.setContent(`<body style="margin:0;overflow:hidden"><img src="data:image/png;base64,${(await import('node:fs')).readFileSync(inp).toString('base64')}" style="display:block;margin-top:-${y}px"></body>`);
await p.screenshot({ path: out }); await b.close();
