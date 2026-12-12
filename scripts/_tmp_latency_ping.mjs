import { chromium } from '@playwright/test';
console.log('connecting');
const browser = await chromium.connectOverCDP('http://localhost:9222', { timeout: 20000 });
console.log('connected', browser.contexts()[0].pages().map((p) => p.url()));
process.exit(0);
