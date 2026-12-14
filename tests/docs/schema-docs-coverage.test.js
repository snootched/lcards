/**
 * Every key a card, view or strategy schema declares is described somewhere in
 * the user docs (doc/cards, doc/core, doc/configuration, doc/getting-started):
 * its name appears in code (`key`, a table row) or as a YAML key in an example.
 * A coarse net by key name: it catches a key nobody wrote up, not a key written
 * up on the wrong page. Deprecated and renamed keys are skipped (the upgrade
 * pages and the checker cover them). When it fails, add the key's row to the
 * page that describes its block (lcards-docs-writer, doc/development/adding-a-card-option.md).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { getSchemaEntries } from '../../scripts/lib/card-schemas.js';

const DOC = new URL('../../doc/', import.meta.url).pathname;
const USER_DIRS = ['cards', 'core', 'configuration', 'getting-started'];

/** @param {string} dir @param {string[]} [out] */
function mdFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) mdFiles(p, out);
    else if (name.endsWith('.md')) out.push(p);
  }
  return out;
}

const TEXT = USER_DIRS.flatMap((d) => mdFiles(join(DOC, d))).map((f) => readFileSync(f, 'utf8')).join('\n');

/** A description that marks a key as retired (its replacement is documented instead) */
const RETIRED = /\b(renamed|moved to|legacy|deprecated|no longer|never had|older name|older home assistant name)\b/i;

/**
 * Every key name a schema declares, with one path where it sits.
 * @param {any} schema
 * @returns {Map<string, string>}
 */
function keyNames(schema) {
  /** @type {Map<string, string>} */
  const out = new Map();
  const seen = new Set();
  /** @param {any} node @param {string} path */
  const walk = (node, path) => {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) return node.forEach((n) => walk(n, path));
    for (const k of ['oneOf', 'anyOf', 'allOf']) if (Array.isArray(node[k])) node[k].forEach((n) => walk(n, path));
    if (node.items) walk(node.items, `${path}[]`);
    if (node.additionalProperties && typeof node.additionalProperties === 'object') walk(node.additionalProperties, `${path}.<key>`);
    if (node.patternProperties) for (const v of Object.values(node.patternProperties)) walk(v, `${path}.<key>`);
    if (!node.properties) return;
    for (const [key, child] of Object.entries(node.properties)) {
      if (child?.deprecated || child?.['x-deprecated'] || child?.['x-replacement'] || RETIRED.test(child?.description ?? '')) continue;
      if (!out.has(key)) out.set(key, path ? `${path}.${key}` : key);
      walk(child, path ? `${path}.${key}` : key);
    }
  };
  walk(schema, '');
  return out;
}

/** @param {string} key */
function described(key) {
  const k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('`[^`\\n]*(?<![\\w-])' + k + '(?![\\w-])[^`\\n]*`').test(TEXT)
    || new RegExp('^\\s*-?\\s*["\']?' + k + '["\']?\\s*:', 'm').test(TEXT);
}

test('every schema key is described somewhere in the user docs', () => {
  const missing = [];
  for (const { tag, schema } of getSchemaEntries()) {
    for (const [key, path] of keyNames(schema)) {
      if (!described(key)) missing.push(`${tag}: ${path}`);
    }
  }
  assert.deepEqual(missing, [], 'document these keys on the page for their block');
});
