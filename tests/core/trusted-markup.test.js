/**
 * Every place in src/ that turns a string into DOM (unsafeHTML, unsafeSVG,
 * morphMarkup, innerHTML/outerHTML assignment, insertAdjacentHTML,
 * createContextualFragment) says why its string is safe with a
 * `trusted-markup: <reason>` comment on the same line or the line above.
 *
 * The rule (.claude/rules/security.md): only markup LCARdS generated, with user
 * and entity text escaped (escapeHtml / escapeXmlAttribute) and user SVG through
 * sanitizeSvg(). A new sink without the comment fails here, so it is reviewed
 * before it ships. Clearing an element (`innerHTML = ''`) is not a sink.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SRC = join(ROOT, 'src');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(join(dir, e.name)) : /\.js$/.test(e.name) ? [join(dir, e.name)] : []);

const SINK = /(?<!function )\b(unsafeHTML|unsafeSVG|morphMarkup)\((?!\))|\.(inner|outer)HTML\s*\+?=|\binsertAdjacentHTML\(|\bcreateContextualFragment\(/;
const CLEAR = /\.(inner|outer)HTML\s*=\s*(''|""|``)\s*;?\s*$/;
const COMMENT = /^\s*(\*|\/\/|\/\*)/;
const NOTE = /trusted-markup:\s*\S/;

/** Lines that write markup but say nothing about where it comes from. */
function unannotatedSinks() {
    const hits = [];
    for (const file of walk(SRC)) {
        const lines = readFileSync(file, 'utf8').split('\n');
        lines.forEach((line, i) => {
            if (COMMENT.test(line) || /^\s*import\b/.test(line)) return;
            if (!SINK.test(line) || CLEAR.test(line)) return;
            if (NOTE.test(line) || NOTE.test(lines[i - 1] ?? '')) return;
            hits.push(`${relative(ROOT, file)}:${i + 1}: ${line.trim().slice(0, 100)}`);
        });
    }
    return hits;
}

test('every markup sink in src/ says why its string is trusted', () => {
    assert.deepEqual(unannotatedSinks(), [],
        'add `// trusted-markup: <where the string comes from>` (or /* ... */ inside a template expression); ' +
        'escape user and entity text and sanitize user SVG first (.claude/rules/security.md)');
});

test('the guard sees the sinks it is meant to see', () => {
    for (const line of [
        'el.innerHTML = markup;',
        'el.innerHTML += more;',
        'el.insertAdjacentHTML("beforeend", s);',
        '${unsafeHTML(svg)}',
        '${unsafeSVG(svg)}',
        '${morphMarkup(svg, opts)}',
    ]) assert.ok(SINK.test(line) && !CLEAR.test(line), line);
    assert.ok(CLEAR.test("el.innerHTML = '';"));
});

test('lcards-message renders plain text unless marked as markup', () => {
    const src = readFileSync(join(SRC, 'editor/components/shared/lcards-message.js'), 'utf8');
    assert.match(src, /this\.markup\s*(?:\/\/[^\n]*\n\s*)*\?\s*unsafeHTML\(/, 'unsafeHTML only behind the markup flag');
    assert.equal(src.match(/unsafeHTML\(/g)?.length, 1, 'one unsafeHTML call, the flagged one');
});
