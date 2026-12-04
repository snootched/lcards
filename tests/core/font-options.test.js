/**
 * The font picker's order (src/utils/font-options.js): Core, the shipped
 * Standard and Alien fonts A to Z, the bring-your-own fonts the user has a
 * copy of, then the ones they don't. Before (2026-12-02) the list followed
 * core_fonts.json, which isn't sorted.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fontOptions, installedFontKeys } from '../../src/utils/font-options.js';

const pack = JSON.parse(readFileSync(new URL('../../src/core/packs/core_fonts.json', import.meta.url), 'utf8')).fonts;
const fonts = Object.entries(pack).map(([key, f]) => ({ key, ...f }));

test('Core first, then shipped Standard and Alien A to Z, then installed BYOF, then the rest', () => {
    const opts = fontOptions(fonts, new Set(['lcards_swiss_911', 'lcards_eurostile']));
    const values = opts.map((o) => o.value);
    assert.equal(values[0], 'Antonio');
    const group = (key) => {
        const f = pack[key];
        if (!f.byof) return ['Core', 'Standard', 'Alien'].indexOf(f.category);
        return ['lcards_swiss_911', 'lcards_eurostile'].includes(key) ? 3 : 4;
    };
    const groups = values.map(group);
    assert.deepEqual(groups, [...groups].sort((a, b) => a - b), 'groups in order');
    for (const g of [1, 2, 3, 4]) {
        const names = opts.filter((o) => group(o.value) === g).map((o) => o.label.replace(/^\[[^\]]*\]\s*/, '').toLowerCase());
        assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)), `group ${g} A to Z`);
    }
    assert.deepEqual(values.filter((v) => group(v) === 3), ['lcards_eurostile', 'lcards_swiss_911']);
    assert.equal(opts.find((o) => o.value === 'lcards_swiss_911').label, 'Swiss 911 (BYOF, installed)');
    assert.equal(opts.find((o) => o.value === 'lcards_galaxy').label, 'Galaxy (BYOF)');
    assert.equal(opts.find((o) => o.value === 'lcards_michroma').label, 'Michroma');
});

test('installed keys come from the My fonts listing: top-level font files, named after the key', () => {
    const keys = installedFontKeys({ children: [
        { media_content_id: 'media-source://lcards/my_fonts/lcards_handel_gothic.ttf' },
        { media_content_id: 'media-source://lcards/my_fonts/lcards_swiss_911.OTF' },
        { media_content_id: 'media-source://lcards/my_fonts/notes.txt' },
        { media_content_id: 'media-source://lcards/my_fonts/old', can_expand: true },
    ] });
    assert.deepEqual([...keys].sort(), ['lcards_handel_gothic', 'lcards_swiss_911']);
    assert.equal(installedFontKeys(undefined).size, 0);
});

test('each option has its picker section and a plain name', () => {
    const opts = fontOptions(fonts, new Set(['lcards_swiss_911']));
    const by = Object.fromEntries(opts.map((o) => [o.value, o]));
    assert.equal(by.Antonio.section, 'Default');
    assert.equal(by.Antonio.name, 'Antonio');
    assert.equal(by.lcards_michroma.section, 'Standard');
    assert.equal(by.lcards_borg.section, 'Alien scripts');
    assert.equal(by.lcards_borg.name, 'Borg');
    assert.equal(by.lcards_swiss_911.section, 'Bring your own: installed');
    assert.equal(by.lcards_klingon.section, 'Bring your own: not installed');
    assert.equal(by.lcards_klingon.name, 'Klingon');
    assert.equal(by.lcards_klingon.alien, true);
    // sections never repeat once left
    const seen = [];
    for (const o of opts) if (seen.at(-1) !== o.section) seen.push(o.section);
    assert.deepEqual(seen, ['Default', 'Standard', 'Alien scripts', 'Bring your own: installed', 'Bring your own: not installed']);
});

test('My fonts (LCARdS Config > Fonts) come after the shipped fonts, before bring your own; a missing file is labelled', () => {
    const mine = [
        { key: 'lcards_user_okuda', displayName: 'Okuda', category: 'User', user: true, installed: true, missingFiles: 0 },
        { key: 'lcards_user_lost', displayName: 'Lost Font', category: 'User', user: true, installed: false, missingFiles: 1 },
    ];
    const opts = fontOptions([...fonts, ...mine], new Set(['lcards_swiss_911']));
    const seen = [];
    for (const o of opts) if (seen.at(-1) !== o.section) seen.push(o.section);
    assert.deepEqual(seen, ['Default', 'Standard', 'Alien scripts', 'My fonts', 'Bring your own: installed', 'Bring your own: not installed']);
    const by = Object.fromEntries(opts.map((o) => [o.value, o]));
    assert.deepEqual(opts.filter((o) => o.section === 'My fonts').map((o) => o.value), ['lcards_user_lost', 'lcards_user_okuda']);
    assert.equal(by.lcards_user_okuda.label, 'Okuda');
    assert.equal(by.lcards_user_lost.label, 'Lost Font (file missing)');
    assert.equal(by.lcards_user_lost.missing, true);
    assert.equal(by.lcards_user_lost.name, 'Lost Font');
});
