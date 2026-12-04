// The integration's brand images (custom_components/lcards/brand/) against hassfest's rules
// (home-assistant/core packages/hassfest/hassfest/brand_images.py, 2026-12): allowed names,
// icons exactly 256 / 512 px square, a logo's shortest side 128-256 (@2x 256-512), an @2x only
// with its base, and no image identical to the one Home Assistant would fall back to.
// Hassfest only warns for custom integrations, but the Release gate shows them (2026-12-04:
// icon.png was 256x257 and logo.png 394 px tall).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(import.meta.dirname, '../../custom_components/lcards/brand');
const ALLOWED = ['icon.png', 'logo.png', 'icon@2x.png', 'logo@2x.png', 'dark_icon.png', 'dark_logo.png', 'dark_icon@2x.png', 'dark_logo@2x.png'];
const ICON = { 'icon.png': 256, 'icon@2x.png': 512 };
const LOGO = { 'logo.png': [128, 256], 'logo@2x.png': [256, 512] };
const FALLBACK = { 'logo.png': 'icon.png', 'icon@2x.png': 'icon.png', 'dark_icon.png': 'icon.png', 'dark_icon@2x.png': 'icon@2x.png' };

function pngSize(buf) {
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'a PNG');
    return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

test('brand images follow hassfest\'s rules', () => {
    const files = readdirSync(DIR);
    const problems = [];
    for (const name of files) {
        if (!ALLOWED.includes(name)) { problems.push(`${name} is not a brand image Home Assistant uses`); continue; }
        const [w, h] = pngSize(readFileSync(join(DIR, name)));
        const base = name.replace(/^dark_/, '');
        if (base in ICON && (w !== ICON[base] || h !== ICON[base])) problems.push(`${name} is ${w}x${h}, must be ${ICON[base]}x${ICON[base]}`);
        if (base in LOGO && (Math.min(w, h) < LOGO[base][0] || Math.min(w, h) > LOGO[base][1])) problems.push(`${name} is ${w}x${h}, shortest side must be ${LOGO[base].join('-')}`);
        if (name.includes('@2x') && !files.includes(name.replace('@2x', ''))) problems.push(`${name} without ${name.replace('@2x', '')}`);
        const fb = FALLBACK[name];
        if (fb && files.includes(fb) && readFileSync(join(DIR, fb)).equals(readFileSync(join(DIR, name)))) problems.push(`${name} is identical to ${fb}`);
    }
    assert.deepEqual(problems, []);
});
