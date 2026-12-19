/**
 * Guard for `x-ui-hints.when` (src/editor/utils/applies-when.js), the one rule
 * for fields that only do something under another setting. Every `when` in
 * every schema the editors read (the card, view and strategy schemas, the
 * background effect params, the screen effect params) must name a key that
 * exists next to the field (or from the config root with `/`), use one known
 * test, and compare against values that key can take. A typo would hide a
 * field for good.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchemaEntries } from '../../scripts/lib/card-schemas.js';
import { BACKGROUND_ANIMATION_PARAMS_SCHEMAS } from '../../src/cards/schemas/background-animation-params-schemas.js';
import { screenEffectPresetRegistry } from '../../src/core/screen-effects/ScreenEffectPresetRegistry.js';
import { whenIssues } from '../../src/editor/utils/applies-when.js';

/**
 * Every `when` under `root`, with the properties next to it (its own object's,
 * the allOf parts', and for an allOf part its parent's).
 * @param {any} root
 * @returns {{ path: string, key: string, when: any, siblings: Record<string, any>, up: Record<string, any>[] }[]}
 */
function collectWhens(root) {
    /** @type {{ path: string, key: string, when: any, siblings: Record<string, any>, up: Record<string, any>[] }[]} */
    const out = [];
    const seen = new Set();
    /** @param {any} node @param {string} path @param {Record<string, any>} outer @param {Record<string, any>[]} up - the sibling maps of the objects above */
    const walk = (node, path, outer, up) => {
        if (!node || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        const parts = Array.isArray(node.allOf) ? node.allOf : [];
        /** @type {Record<string, any>} */
        const siblings = { ...outer };
        for (const p of parts) Object.assign(siblings, p?.properties ?? {});
        Object.assign(siblings, node.properties ?? {});
        for (const [k, prop] of Object.entries(node.properties ?? {})) {
            const when = prop?.['x-ui-hints']?.when;
            if (when) out.push({ path: `${path}.${k}`, key: k, when, siblings, up });
        }
        const below = node.properties ? [...up, siblings] : up;
        for (const [k, v] of Object.entries(node)) {
            if (k === 'allOf') v.forEach((/** @type {any} */ p, /** @type {number} */ i) => walk(p, `${path}.allOf.${i}`, siblings, up));
            else if (k === 'properties') for (const [pk, pv] of Object.entries(v ?? {})) walk(pv, `${path}.${pk}`, {}, below);
            else if (v && typeof v === 'object') walk(v, `${path}.${k}`, {}, up);
        }
    };
    walk(root, '', {}, []);
    return out;
}

/**
 * The schema a condition key names: dotted keys go down from the siblings,
 * `../` up one object, `/a.b` from the root's properties.
 * @param {string} key @param {Record<string, any>} siblings @param {any} root @param {Record<string, any>[]} [up]
 */
function propertyOf(key, siblings, root, up = []) {
    let rest = key;
    let start = siblings;
    if (rest.startsWith('/')) { start = root?.properties ?? {}; rest = rest.slice(1); }
    let level = up.length;
    while (rest.startsWith('../')) { level--; start = up[level] ?? {}; rest = rest.slice(3); }
    /** @type {any} */
    let node = { properties: start };
    for (const part of rest.split('.')) {
        const props = node?.properties ?? node?.oneOf?.find((/** @type {any} */ b) => b?.properties)?.properties;
        node = props?.[part];
        if (!node) return undefined;
    }
    return node;
}

test('every x-ui-hints.when in the card, view and strategy schemas names a real key and value', () => {
    const problems = [];
    let count = 0;
    for (const { tag, schema } of getSchemaEntries()) {
        for (const w of collectWhens(schema)) {
            count++;
            for (const issue of whenIssues(w.when, (k) => propertyOf(k, w.siblings, schema, w.up))) problems.push(`${tag}${w.path}: ${issue}`);
        }
    }
    assert.deepEqual(problems, []);
    assert.ok(count >= 70, `found ${count} (the astrometrics scopes alone are over 70)`);
});

test('every x-ui-hints.when in the background effect params names a real key and value', () => {
    const problems = [];
    for (const [preset, schema] of Object.entries(BACKGROUND_ANIMATION_PARAMS_SCHEMAS)) {
        // inside its effect entry, so ../renderer reads the effect's key
        const effect = { properties: { renderer: { type: 'string', enum: ['auto', 'webgl', 'canvas'] }, config: schema } };
        for (const w of collectWhens(effect)) {
            for (const issue of whenIssues(w.when, (k) => propertyOf(k, w.siblings, effect, w.up))) problems.push(`${preset}${w.path}: ${issue}`);
        }
    }
    assert.deepEqual(problems, []);
});

test('every when on a screen effect parameter names a parameter of its preset', () => {
    const problems = [];
    for (const name of screenEffectPresetRegistry.list()) {
        const specs = screenEffectPresetRegistry.get(name)?.params_schema ?? [];
        /** @type {Record<string, any>} */
        const byKey = Object.fromEntries(specs.map((/** @type {any} */ s) => [s.key, s.type === 'boolean' ? { type: 'boolean' }
            : s.options ? { enum: s.options.map((/** @type {any} */ o) => o?.value ?? o) } : { type: s.type }]));
        for (const spec of specs) {
            if (!spec.when) continue;
            for (const issue of whenIssues(spec.when, (k) => byKey[k])) problems.push(`${name}.${spec.key}: ${issue}`);
        }
    }
    assert.deepEqual(problems, []);
});

test('the guard catches a bad when', () => {
    const schema = { properties: { shape: { type: 'string', enum: ['plane', 'disc'] }, radius: { type: 'number', 'x-ui-hints': { when: { key: 'shap', equals: 'disc' } } },
        nested: { type: 'object', properties: {
            size: { type: 'number', 'x-ui-hints': { when: { key: '/shape', equals: 'dsic' } } },
            up: { type: 'number', 'x-ui-hints': { when: { key: '../shape', equals: 'disc' } } },
            upTypo: { type: 'number', 'x-ui-hints': { when: { key: '../shape', equals: 'disk' } } } } } } };
    const issues = collectWhens(schema).flatMap((w) => whenIssues(w.when, (k) => propertyOf(k, w.siblings, schema, w.up)));
    assert.equal(issues.length, 3, issues.join('; '));
    assert.match(issues[0], /"shap" names no property/);
    assert.match(issues[1], /no value "dsic"/);
    assert.match(issues[2], /no value "disk"/, '../ reads the parent object');
});

test('every x-ui-hints.when sits on a schema node (scoped() wrapped a property, not a value inside it)', () => {
    const bad = [];
    const seen = new Set();
    /** @param {any} n @param {string} path */
    const walk = (n, path) => {
        if (!n || typeof n !== 'object' || seen.has(n)) return;
        seen.add(n);
        if (n['x-ui-hints']?.when !== undefined) {
            const isSchema = ['type', 'description', 'anyOf', 'oneOf', 'allOf', 'properties', 'enum', 'const', '$ref', 'items'].some((k) => k in n);
            if (!isSchema || '0' in n) bad.push(path);
        }
        for (const [k, v] of Object.entries(n)) if (v && typeof v === 'object' && k !== 'x-ui-hints') walk(v, `${path}.${k}`);
    };
    for (const { tag, schema } of getSchemaEntries()) walk(schema, tag);
    for (const [preset, schema] of Object.entries(BACKGROUND_ANIMATION_PARAMS_SCHEMAS)) walk(schema, preset);
    assert.deepEqual(bad, []);
});
