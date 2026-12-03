/**
 * The instructions Claude Code loads for this repo (CLAUDE.md, .claude/rules/*.md,
 * .claude/skills/**) point at real things: repo paths that exist, npm scripts that
 * are in package.json, rule `paths:` globs that match files, and no run-on lines.
 * Added 2026-12-02 after a review found renamed paths, a stale rule index and
 * 4,000-character paragraphs. It catches renames and deletions, not wrong names
 * for things that exist or contradictions between files: those still need a person.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.md') ? [join(dir, e.name)] : []);
const RULES = walk(join(ROOT, '.claude/rules'));
const SKILLS = walk(join(ROOT, '.claude/skills'));
const DOCS = [join(ROOT, 'CLAUDE.md'), ...RULES, ...SKILLS];
const text = (f) => readFileSync(f, 'utf8');
const scripts = JSON.parse(text(join(ROOT, 'package.json'))).scripts;

/** Repo-rooted prefixes worth checking; anything else in backticks is code or prose. */
const ROOTED = /^(src|scripts|tests|doc|custom_components|demo|skills|plugins|\.claude|reports|tools|\.github)\//;
/** Paths named on purpose that don't exist in the tree. */
const ALLOWED = [
    /mycard/,                 // the new-card checklist's placeholder names
    /^src\/common\b/,         // Home Assistant frontend's src/common (the ha-frontend skill)
];

/** Backticked repo paths in a file, as [path, line]. */
function repoPaths(file) {
    const out = [];
    text(file).split('\n').forEach((line, i) => {
        for (const m of line.matchAll(/`([^`\s]+)`/g)) {
            const p = m[1].replace(/[:#].*$/, '').replace(/[),.;]+$/, '');
            if (!ROOTED.test(p) || /[<>*{}$]/.test(p) || ALLOWED.some((r) => r.test(p))) continue;
            out.push([p, i + 1]);
        }
    });
    return out;
}

/** Which of these paths git ignores (generated or local-only files). */
function ignored(paths) {
    if (!paths.length) return new Set();
    try {
        const outp = execFileSync('git', ['check-ignore', '--no-index', '--stdin'], { cwd: ROOT, input: paths.join('\n'), encoding: 'utf8' });
        return new Set(outp.split('\n').filter(Boolean));
    } catch (e) {
        // exit 1: none ignored
        return new Set(String(e.stdout ?? '').split('\n').filter(Boolean));
    }
}

test('every repo path the agent docs name exists (gitignored local files only when present)', () => {
    const all = DOCS.flatMap((f) => repoPaths(f).map(([p, line]) => ({ f, p, line })));
    const skip = ignored([...new Set(all.map((x) => x.p))]);
    const reportsHere = existsSync(join(ROOT, 'reports'));
    const missing = all.filter(({ p }) => {
        if (existsSync(join(ROOT, p))) return false;
        // gitignored: generated output or a local-only file (reports/ is checked when the folder exists)
        if (skip.has(p)) return p.startsWith('reports/') && reportsHere;
        return true;
    }).map(({ f, p, line }) => `${relative(ROOT, f)}:${line} ${p}`);
    assert.deepEqual(missing, []);
});

test('paths inside a project skill that are relative to the skill exist in it', () => {
    const missing = [];
    for (const f of SKILLS) {
        const skillDir = join(ROOT, '.claude/skills', relative(join(ROOT, '.claude/skills'), f).split('/')[0]);
        text(f).split('\n').forEach((line, i) => {
            for (const m of line.matchAll(/`(references\/[^`\s<>*]+\.(?:md|js|mjs|json))`/g)) {
                if (!existsSync(join(skillDir, m[1])) && !existsSync(join(dirname(f), m[1]))) missing.push(`${relative(ROOT, f)}:${i + 1} ${m[1]}`);
            }
        });
    }
    assert.deepEqual(missing, []);
});

test('every `npm run X` in the agent docs is a package.json script', () => {
    const missing = [];
    for (const f of DOCS) {
        text(f).split('\n').forEach((line, i) => {
            for (const m of line.matchAll(/npm run ([\w:.-]+)/g)) {
                const name = m[1].replace(/[.:]+$/, '');
                if (!scripts[name]) missing.push(`${relative(ROOT, f)}:${i + 1} ${name}`);
            }
        });
    }
    assert.deepEqual(missing, []);
});

test('every rule `paths:` glob matches at least one tracked file', () => {
    const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
    const toRegex = (g) => new RegExp(`^${g.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\*\*\/?/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*')}$`);
    const dead = [];
    for (const f of RULES) {
        const front = text(f).match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
        const globs = [...front.matchAll(/^\s*-\s*"([^"]+)"/gm)].map((m) => m[1]);
        assert.ok(globs.length, `${relative(ROOT, f)} has no paths: (it would load everywhere)`);
        for (const g of globs) if (!tracked.some((t) => toRegex(g).test(t))) dead.push(`${relative(ROOT, f)}: ${g}`);
    }
    assert.deepEqual(dead, []);
});

test('CLAUDE.md lists every rule, and no line in CLAUDE.md or a rule runs past 1,000 characters', () => {
    const claude = text(join(ROOT, 'CLAUDE.md'));
    const index = claude.split('## Subsystem rules')[1]?.split('\n## ')[0] ?? '';
    const unlisted = RULES.map((f) => relative(join(ROOT, '.claude/rules'), f).replace(/\.md$/, '')).filter((n) => !index.includes(`\`${n}\``));
    assert.deepEqual(unlisted, [], 'add the rule to the index in CLAUDE.md');
    const long = [];
    for (const f of [join(ROOT, 'CLAUDE.md'), ...RULES]) {
        text(f).split('\n').forEach((line, i) => { if (line.length > 1000) long.push(`${relative(ROOT, f)}:${i + 1} (${line.length})`); });
    }
    assert.deepEqual(long, [], 'split run-on lines: rules load into every matching session');
});
