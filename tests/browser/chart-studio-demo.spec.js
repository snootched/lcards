/**
 * Every chart on the demo boards and in the dashboard gallery opens in the Chart
 * Studio and comes back whole: each control set to what it shows, then Save, keeps
 * every key (support-roundtrip.js sweepStudio). The demo charts cover every chart
 * type and most options, so this is the studio's smoke test against real configs
 * (2026-12-05, after the ECharts move).
 */
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import yaml from 'js-yaml';
import { mountCase } from './support.js';
import { sweepStudio } from './support-roundtrip.js';

/** Every lcards-chart config under the demo views and gallery dashboards */
const CHARTS = [];
for (const dir of ['demo/views', 'doc/gallery/dashboards']) {
    for (const file of readdirSync(new URL(`../../${dir}`, import.meta.url)).filter((f) => f.endsWith('.yaml'))) {
        let n = 0;
        const walk = (node) => {
            if (Array.isArray(node)) return node.forEach(walk);
            if (!node || typeof node !== 'object') return;
            if (node.type === 'custom:lcards-chart') CHARTS.push({ name: `${dir.split('/').pop()}/${file.replace(/\.yaml$/, '')} #${++n} (${node.chart_type ?? 'line'})`, config: node });
            Object.values(node).forEach(walk);
        };
        walk(yaml.load(readFileSync(new URL(`../../${dir}/${file}`, import.meta.url), 'utf8')));
    }
}

for (const { name, config } of CHARTS) {
    test(`${name}: the studio keeps every key`, async ({ page }) => {
        test.setTimeout(120_000);
        await mountCase(page, 'button-lozenge');
        await page.evaluate(async () => { await customElements.whenDefined('lcards-chart'); await customElements.get('lcards-chart').getConfigElement(); });
        const r = await page.evaluate(sweepStudio, { tag: 'lcards-chart-studio-dialog', config });
        const real = [...r.lost.map((l) => ({ ...l, kind: 'lost' })), ...r.changed.map((c) => ({ ...c, kind: 'changed' }))];
        expect(real, `${r.controls} controls on ${r.tabs.join(', ')}`).toEqual([]);
        expect(r.saved, 'Save sent the config').toBe(true);
        expect(r.errors).toEqual([]);
    });
}
