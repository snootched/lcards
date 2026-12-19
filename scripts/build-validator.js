#!/usr/bin/env node
/**
 * build-validator.js - bundle scripts/lcards-validate.mjs into one standalone file.
 *
 * The result runs with plain Node 20+ and no install: schemas, the checker, ajv
 * and js-yaml are inlined, and the built-in registries and the LCARdS version are
 * baked in (so the heavy src/ modules that compute the registries stay out).
 *
 *   node scripts/build-validator.js [--out=<file>]   (default doc/public/tools/lcards-validate.mjs)
 *
 * Published at /tools/lcards-validate.mjs on the docs site (docs:build) and
 * attached to each GitHub release (the Release workflow). The licence notices of the
 * npm packages inlined into it (ajv, js-yaml, yaml and their dependencies) go into a
 * comment at the top of the file (scripts/lib/third-party.js noticesText).
 */
import { build } from 'vite';
import MagicString from 'magic-string';
import { mkdirSync, mkdtempSync, rmSync, statSync, chmodSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { buildRegistries } from './lib/registries.js';
import { packageFromPath, noticesText } from './lib/third-party.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outArg = process.argv.slice(2).find(a => a.startsWith('--out='));
// --entry=<script>: bundle another standalone tool the same way (the skill's lcards-starter.mjs)
const entryArg = process.argv.slice(2).find(a => a.startsWith('--entry='));
const ENTRY = entryArg ? resolve(entryArg.slice('--entry='.length)) : join(ROOT, 'scripts/lcards-validate.mjs');
const ENTRY_NAME = ENTRY.split('/').pop();
const OUT = outArg ? resolve(outArg.slice('--out='.length)) : join(ROOT, 'doc/public/tools/lcards-validate.mjs');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const REGISTRIES_MODULE = join(ROOT, 'scripts/lib/registries.js');

/** Object keys only the editors read, left out of the bundle */
const EDITOR_KEYS = new Set(['x-ui-hints', 'x-ui']);

/**
 * Remove every `'x-ui-hints': ...` / `'x-ui': ...` property (with its comma)
 * from a module's AST.
 * @param {any} ast @param {string} code @param {MagicString} out
 * @returns {number} properties removed
 */
function stripEditorHints(ast, code, out) {
  let removed = 0;
  /** @param {any} node */
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') return;
    /** @type {Set<any>} */
    const gone = new Set();
    if (node.type === 'ObjectExpression') {
      node.properties.forEach((/** @type {any} */ prop, /** @type {number} */ i) => {
        const key = prop.type === 'Property' && !prop.computed ? (prop.key.type === 'Identifier' ? prop.key.name : prop.key.value) : null;
        if (!EDITOR_KEYS.has(key)) return;
        const next = node.properties[i + 1];
        const prev = node.properties[i - 1];
        // up to the next property; the last one back to the previous one; the only one up to the brace
        const [start, end] = next ? [prop.start, next.start] : prev ? [prev.end, prop.end] : [prop.start, node.end - 1];
        out.remove(start, end);
        gone.add(prop);
        removed++;
      });
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.filter((v) => !gone.has(v)).forEach(walk);
      else if (value && typeof value === 'object' && typeof value.type === 'string') walk(value);
    }
  };
  walk(ast);
  return removed;
}

const registries = await buildRegistries();
const work = mkdtempSync(join(tmpdir(), 'lcards-validator-'));

const result = await build({
  configFile: false,
  logLevel: 'warn',
  root: ROOT,
  define: {
    __LCARDS_REGISTRIES__: JSON.stringify(registries),
    __LCARDS_VALIDATOR_VERSION__: JSON.stringify(pkg.version),
    // src/ modules reference the build-time version too.
    __LCARDS_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [{
    // The registries are baked in above; keep the modules that compute them out.
    name: 'lcards-validator-no-live-registries',
    enforce: 'pre',
    resolveId(id, importer) {
      if (importer && resolve(dirname(importer), id) === REGISTRIES_MODULE) return '\0lcards-registries-stub';
      return null;
    },
    load(id) {
      return id === '\0lcards-registries-stub'
        ? 'export async function buildRegistries() { throw new Error("registries are bundled"); }'
        : null;
    },
  }, {
    // Editor-only schema metadata: the checker never reads it (the published
    // schemas drop it too, scripts/lib/schema-publish.js).
    name: 'lcards-validator-no-editor-hints',
    transform(code, id) {
      if (!id.startsWith(join(ROOT, 'src')) || !/x-ui/.test(code)) return null;
      const out = new MagicString(code);
      const removed = stripEditorHints(this.parse(code), code, out);
      return removed ? { code: out.toString(), map: out.generateMap({ hires: true }) } : null;
    },
  }],
  ssr: { noExternal: true, target: 'node' },
  build: {
    ssr: ENTRY,
    outDir: work,
    emptyOutDir: true,
    minify: false,
    target: 'node20',
    // Wrap every CommonJS module (ajv has require cycles): with the default ('auto') Rollup
    // decides per run, so the same sources could bundle differently and the committed
    // plugin (plugins/lcards/) would look stale.
    commonjsOptions: { strictRequires: true },
    rollupOptions: { output: { format: 'es', entryFileNames: ENTRY_NAME, inlineDynamicImports: true } },
  },
});

// The npm packages Rollup inlined, from the modules of the output chunk.
const packages = new Set();
for (const output of [result].flat()) {
  for (const chunk of /** @type {any} */ (output).output ?? []) {
    for (const id of [...(chunk.moduleIds ?? []), ...Object.keys(chunk.modules ?? {})]) {
      const name = packageFromPath(id.replace(/\\/g, '/'));
      if (name) packages.add(name);
    }
  }
}
const notices = noticesText(packages, { title: `${ENTRY_NAME.replace(/\.mjs$/, '')} (LCARdS ${pkg.version}): third-party notices`, generator: 'scripts/build-validator.js', hand: false }).replaceAll('*/', '* /');
const code = readFileSync(join(work, ENTRY_NAME), 'utf8');
const shebang = code.startsWith('#!') ? code.slice(0, code.indexOf('\n') + 1) : '';

mkdirSync(dirname(OUT), { recursive: true });
// Write, not rename: the temp folder may be on another filesystem (EXDEV).
writeFileSync(OUT, `${shebang}/*\n${notices}*/\n${code.slice(shebang.length)}`);
rmSync(work, { recursive: true, force: true });
chmodSync(OUT, 0o755);
console.log(`✅ Wrote ${OUT.startsWith(ROOT) ? OUT.slice(ROOT.length + 1) : OUT} (${(statSync(OUT).size / 1024).toFixed(0)} KB, LCARdS ${pkg.version}, notices for ${packages.size} packages)`);
