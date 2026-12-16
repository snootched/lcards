#!/usr/bin/env node
/**
 * make-schematic-warp-core.mjs: draws the warp core schematic (our own drawing
 * of the U.S.S. Enterprise NCC-1701-D warp core, after the design seen in Star
 * Trek: The Next Generation and the TNG Technical Manual's layout: matter
 * reactant injector on top, the reaction chamber in the middle, antimatter
 * reactant injector at the bottom, power transfer conduits from the chamber).
 * Star Trek is owned by CBS Studios Inc.; drawn by LCARdS for a non-commercial
 * fan production. Nothing is traced: every shape is placed by the numbers below.
 *
 *   node scripts/make-schematic-warp-core.mjs            # writes src/assets/svg/warp-core.svg (builtin:warp_core)
 *   node scripts/make-schematic-warp-core.mjs --preview file.png   # also a PNG with placeholder colours
 *
 * Every part a dashboard can colour, fill or tap is an element with an id (a
 * segment); hairline detail sits in the non-interactive `decorative-*` groups.
 * The file carries its own groups and colours in LCARdS markup (doc/cards/button/custom-svg.md):
 * data-lcards-fill (a part's default colour), data-lcards-group / -type / -order / -dim
 * (matter and antimatter light from the chamber out, hatch follows a state, pulse is the
 * glow running towards the chamber). --preview writes a PNG with placeholder colours.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };

/** The drawing's numbers (viewBox units). */
const G = {
    width: 400,
    cx: 200,
    segments: 8,            // constriction segments on each side of the chamber, numbered from the chamber out
    segHalf: 62,            // half-width of a segment (a pill: fully rounded ends)
    segH: 26, segGap: 5,
    posts: [-68, -21, 21, 68], postW: 5,   // tension members: dark posts over the glass (x from the centre)
    capHalf: 74, capH: 16,  // the upper and lower MCS caps
    injH: 70, injWide: 80, injNarrow: 40,  // the reactant injector cones
    collarHalf: 92, collarH: 16,           // the chamber's collars above and below the drum
    drumHalf: 124, drumH: 116, drumBevel: 18,
    hatchR: 25, hatchRing: 33,             // the dilithium housing hatch
    windows: 5, windowW: 11, windowH: 16, windowGap: 4,
    conduitH: 30, conduitInset: 6, conduitBands: 6,
};

const f = (n) => Number(n.toFixed(2));
const parts = [];
const deco = [];
/** dark shapes drawn over the parts (tension posts, the hatch bar), not segments */
const overlay = [];
/** a glow layer over each constriction segment, for the pulse (class glow-<stack>, in drawing order) */
const glow = [];
const pill = (id, x, y, w, h) => parts.push({ id, rect: [x, y, w, h, h / 2] });

const top = 10;
let y = top;
// matter reactant injector: a cone, wide end up
{
    const y0 = y, y1 = y + G.injH, w = G.injWide, n = G.injNarrow, r = 8;
    parts.push({ id: 'matter_injector', d: `M ${G.cx - w + r} ${y0} H ${G.cx + w - r} Q ${G.cx + w} ${y0} ${G.cx + w - 2} ${y0 + r} L ${G.cx + n} ${y1} H ${G.cx - n} L ${G.cx - w + 2} ${y0 + r} Q ${G.cx - w} ${y0} ${G.cx - w + r} ${y0} Z` });
    for (const t of [0.35, 0.65]) { const yy = y0 + t * G.injH, half = w - (w - n) * t; deco.push(`M ${f(G.cx - half + 3)} ${f(yy)} H ${f(G.cx + half - 3)}`); }
    y = y1 + 3;
}
const cap = (id) => { pill(id, G.cx - G.capHalf, y, G.capHalf * 2, G.capH); y += G.capH + 4; };
/** A stack of pills; `fromTop` numbers it from the top down (the lower stack), else from the bottom up. */
const stack = (prefix, outwardIsUp) => {
    const y0 = y;
    for (let i = 0; i < G.segments; i++) {
        const n = outwardIsUp ? G.segments - i : i + 1;
        pill(`${prefix}_${n}`, G.cx - G.segHalf, y, G.segHalf * 2, G.segH);
        parts[parts.length - 1].stack = prefix.replace('_constrictor', '');
        parts[parts.length - 1].order = n;
        // the pulse runs from the far ends towards the chamber: both outermost pills first
        glow.push({ order: G.segments + 1 - n, rect: [G.cx - G.segHalf, y, G.segHalf * 2, G.segH, G.segH / 2] });
        y += G.segH + G.segGap;
    }
    y -= G.segGap;
    for (const x of G.posts) overlay.push({ rect: [G.cx + x - G.postW / 2, y0 - 2, G.postW, y - y0 + 4, 1] });
    y += 4;
};

cap('upper_mcs_cap');
stack('matter_constrictor', true);

// reaction chamber: a collar, the drum (bevelled corners), a collar
let chamberMid;
{
    pill('upper_collar', G.cx - G.collarHalf, y, G.collarHalf * 2, G.collarH);
    y += G.collarH + 2;
    const y0 = y, y1 = y + G.drumH, w = G.drumHalf, b = G.drumBevel;
    chamberMid = (y0 + y1) / 2;
    // power transfer conduits from the drum to the drawing's sides, banded
    const ch = G.conduitH, cy = chamberMid - ch / 2;
    const lx0 = G.conduitInset, lx1 = G.cx - w + 2, rx0 = G.cx + w - 2, rx1 = G.width - G.conduitInset;
    pill('power_transfer_left', lx0, cy, lx1 - lx0 + ch / 2, ch);
    pill('power_transfer_right', rx0 - ch / 2, cy, rx1 - rx0 + ch / 2, ch);
    for (let i = 1; i <= G.conduitBands; i++) {
        const t = i / (G.conduitBands + 1);
        deco.push(`M ${f(lx0 + ch / 2 + t * (lx1 - lx0 - ch / 2))} ${f(cy + 3)} V ${f(cy + ch - 3)}`);
        deco.push(`M ${f(rx1 - ch / 2 - t * (rx1 - rx0 - ch / 2))} ${f(cy + 3)} V ${f(cy + ch - 3)}`);
    }
    parts.push({ id: 'reaction_chamber', d: `M ${G.cx - w + b} ${y0} H ${G.cx + w - b} L ${G.cx + w} ${y0 + b} V ${y1 - b} L ${G.cx + w - b} ${y1} H ${G.cx - w + b} L ${G.cx - w} ${y1 - b} V ${y0 + b} Z` });
    // bands round the drum
    deco.push(`M ${G.cx - w + 4} ${f(y0 + b)} H ${G.cx + w - 4}`, `M ${G.cx - w + 4} ${f(y1 - b)} H ${G.cx + w - 4}`);
    // the hatch: a ring, the round window, a bar down the middle
    parts.push({ id: 'dilithium_housing', circle: [G.cx, chamberMid, G.hatchRing] });
    parts.push({ id: 'dilithium_hatch', circle: [G.cx, chamberMid, G.hatchR] });
    overlay.push({ rect: [G.cx - 3, chamberMid - G.hatchR, 6, G.hatchR * 2, 1] });
    // a row of lit windows either side of the hatch: one part per side
    for (const side of ['left', 'right']) {
        const rects = [];
        for (let i = 0; i < G.windows; i++) {
            const off = G.hatchRing + 8 + i * (G.windowW + G.windowGap);
            const x = side === 'left' ? G.cx - off - G.windowW : G.cx + off;
            rects.push([x, chamberMid - G.windowH / 2, G.windowW, G.windowH, 2]);
        }
        parts.push({ id: `chamber_windows_${side}`, group: rects });
    }
    y = y1 + 2;
    pill('lower_collar', G.cx - G.collarHalf, y, G.collarHalf * 2, G.collarH);
    y += G.collarH + 4;
}

stack('antimatter_constrictor', false);
cap('lower_mcs_cap');
// antimatter reactant injector: the matter injector upside down
{
    y -= 1;
    const y0 = y, y1 = y + G.injH, w = G.injWide, n = G.injNarrow, r = 8;
    parts.push({ id: 'antimatter_injector', d: `M ${G.cx - n} ${y0} H ${G.cx + n} L ${G.cx + w - 2} ${y1 - r} Q ${G.cx + w} ${y1} ${G.cx + w - r} ${y1} H ${G.cx - w + r} Q ${G.cx - w} ${y1} ${G.cx - w + 2} ${y1 - r} Z` });
    for (const t of [0.35, 0.65]) { const yy = y1 - t * G.injH, half = w - (w - n) * t; deco.push(`M ${f(G.cx - half + 3)} ${f(yy)} H ${f(G.cx + half - 3)}`); }
    y = y1;
}
const height = Math.ceil(y + top);

/** Each part's default colour: LCARdS palette variables, so alert modes recolour it. */
const FILL = (id) => /constrictor/.test(id) ? 'var(--lcards-blue-light)' : /injector/.test(id) ? 'var(--lcards-gray-medium)'
    : /mcs_cap|collar/.test(id) ? 'var(--lcards-gray-medium-dark)' : id === 'reaction_chamber' ? 'var(--lcards-gray-dark)'
    : id === 'dilithium_housing' ? 'var(--lcards-gray-medium)' : id === 'dilithium_hatch' ? 'var(--lcards-moonlight)'
    : /windows/.test(id) ? 'var(--lcards-yellow-light)' : 'var(--lcards-orange)';
// placeholder colours for the preview only
const PREVIEW = (id) => /constrictor/.test(id) ? '#8fd0ff' : /windows/.test(id) ? '#ffe9b0' : id === 'dilithium_hatch' ? '#e8e2d0'
    : /power_transfer/.test(id) ? '#e06650' : /collar|housing/.test(id) ? '#3a3f66' : id === 'reaction_chamber' ? '#2b2f4a' : '#4a5080';

function svg(preview) {
    const attrs = (p) => {
        let a = preview ? ` fill="${PREVIEW(p.id)}"` : ` data-lcards-fill="${FILL(p.id)}"`;
        if (p.order) a += ` data-lcards-order="${p.order}"`;
        if (p.id === 'dilithium_hatch') a += ' data-lcards-group="hatch" data-lcards-type="state"';
        return a;
    };
    const rect = (r, extra = '') => `<rect x="${f(r[0])}" y="${f(r[1])}" width="${f(r[2])}" height="${f(r[3])}" rx="${f(r[4])}"${extra}/>`;
    const el = (p) => p.d ? `<path id="${p.id}" d="${p.d}"${attrs(p)}/>`
        : p.circle ? `<circle id="${p.id}" cx="${f(p.circle[0])}" cy="${f(p.circle[1])}" r="${p.circle[2]}"${attrs(p)}/>`
        : p.group ? `<g id="${p.id}"${attrs(p)}>${p.group.map((r) => rect(r)).join('')}</g>`
        : `<rect id="${p.id}" x="${f(p.rect[0])}" y="${f(p.rect[1])}" width="${f(p.rect[2])}" height="${f(p.rect[3])}" rx="${f(p.rect[4])}"${attrs(p)}/>`;
    // the two stacks sit in a group each: lit part by part from the chamber out
    const lines = [];
    let open = null;
    for (const p of parts) {
        if (p.stack !== open) {
            if (open) lines.push('  </g>');
            if (p.stack) lines.push(`  <g data-lcards-group="${p.stack}" data-lcards-type="level" data-lcards-dim="var(--lcards-blue-darkest)">`);
            open = p.stack;
        }
        lines.push(`${p.stack ? '    ' : '  '}${el(p)}`);
    }
    if (open) lines.push('  </g>');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G.width} ${height}">
  <!-- Warp core, U.S.S. Enterprise NCC-1701-D, after the design seen in Star Trek: The Next Generation.
       Star Trek is owned by CBS Studios Inc. Drawn by LCARdS (scripts/make-schematic-warp-core.mjs)
       as part of a non-commercial fan production. -->
${preview ? `  <rect width="${G.width}" height="${height}" fill="#000"/>\n` : ''}${lines.join('\n')}
  <g pointer-events="none" data-lcards-group="pulse" data-lcards-type="pulse">${glow.map((g) => rect(g.rect, ` data-lcards-order="${g.order}" fill="none"`)).join('')}</g>
  <g id="decorative-lines" fill="none" stroke-width="1.5" pointer-events="none" style="stroke: ${preview ? '#000' : 'var(--lcards-gray-darkest)'}; stroke-opacity: 0.45">
    <path d="${deco.join(' ')}"/>
  </g>
  <g id="decorative-overlay" pointer-events="none" style="fill: ${preview ? '#5a6090' : 'var(--lcards-gray-medium)'}">${overlay.map((o) => rect(o.rect)).join('')}</g>
  <g id="decorative-highlight" pointer-events="none" style="fill: #fff; fill-opacity: 0.22">${overlay.filter((o) => o.rect[3] > 60).map((o) => rect([o.rect[0], o.rect[1], 1.5, o.rect[3], 0])).join('')}</g>
</svg>
`;
}

const out = arg('--out') ?? new URL('../src/assets/svg/warp-core.svg', import.meta.url);
mkdirSync(new URL('.', out), { recursive: true });
writeFileSync(out, svg(false));
const preview = arg('--preview');
if (preview) {
    const tmp = preview.replace(/\.png$/, '.svg');
    writeFileSync(tmp, svg(true));
    execFileSync('magick', ['-density', '144', tmp, preview]);
}
console.log(`warp core: ${parts.length} segments, viewBox 0 0 ${G.width} ${height}`);
console.log(parts.map((p) => p.id).join(', '));
