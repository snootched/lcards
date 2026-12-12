import { readFileSync, writeFileSync } from 'node:fs';
import yaml from 'js-yaml';
const src = yaml.load(readFileSync('demo/labs/entrance-mixed.yaml', 'utf8'));
const base = src.views[0];
const RUNS = [
    ['crt', 'CRT', 'outward', 90],
    ['fade', 'FADE', 'reading', 45],
    ['slide', 'SLIDE', 'columns', 60],
    ['scale', 'GROW', 'outward', 70],
    ['flicker', 'FLICKER', 'random', 60],
    ['power-fluctuation', 'POWER SURGE', 'reading', 55],
    ['glitch', 'GLITCH', 'columns', 60],
];
const label = (text) => ({ type: 'custom:lcards-elbow', elbow: { type: 'header-left' }, text: { title: { content: text, zone: 'horizontal_bar', position: 'right', font_size: 34, color: 'var(--lcars-black)' } }, view_layout: { 'grid-area': 'head' } });
const views = [{
    title: 'Start', path: 'start', type: 'custom:lcards-layout-view',
    layout: { height: 'calc(100dvh - var(--header-height, 56px))', padding: '12px', 'grid-gap': '8px',
        'grid-template-columns': '100px minmax(0, 1fr)', 'grid-template-rows': '70px minmax(0, 1fr) 40px',
        'grid-template-areas': '"head head" "arm main" "foot foot"' },
    cards: [
        label('LCARDS LAYOUT ENTRANCE'),
        { type: 'custom:lcards-button', preset: 'panel-light', min_height: 0, interactive: false, text: { label: { content: '01-1701', position: 'bottom-right' } }, view_layout: { 'grid-area': 'arm' } },
        { type: 'custom:lcards-button', preset: 'text-only', interactive: false, text: { label: { content: 'STANDBY', show: true, position: 'center', font_size: 64, color: 'theme:colors.ui.tertiary' } }, view_layout: { 'grid-area': 'main' } },
        { type: 'custom:lcards-elbow', elbow: { type: 'footer-left' }, view_layout: { 'grid-area': 'foot' } },
    ],
}];
// the shared cards without the header (each view names its effect there)
const cards = base.cards.filter((c) => c.view_layout?.['grid-area'] !== 'head');
for (const [preset, name, order, step] of RUNS) {
    const layout = structuredClone(base.layout);
    layout.entrance = { preset, order, step };
    views.push({ title: name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), path: preset, type: 'custom:lcards-layout-view', layout,
        cards: [label(`${name} · ${order.toUpperCase()}`), ...cards] });
}
const head = `# Entrance video lab (2026-12-12): one view per entrance effect, each with another
# order, over the same mix of LCARdS and Home Assistant cards (HA-LCARS classes) as
# entrance-mixed.yaml, plus a quiet start view. For the A9+ video: cold (each view the
# first time after a cache clear), primed (each again), then back and forth.
# Generated from entrance-mixed.yaml's first view (the header names the effect).
`;
writeFileSync('demo/labs/entrance-video.yaml', head + yaml.dump({ title: 'LCARdS Entrance Video', views }, { lineWidth: -1, noRefs: false }));
