#!/usr/bin/env node
/**
 * lab-push.mjs - push the dev-only lab dashboards (demo/labs/<name>.yaml, each a whole
 * dashboard config) to the dev Home Assistant as `lcards-lab-<name>`, in the sidebar.
 * Labs may mix Home Assistant's own cards with LCARdS cards (the demo boards hold
 * LCARdS cards only, for the docs Live Demo), e.g. to see how an LCARdS feature
 * behaves beside tiles, history graphs and UIX-styled cards on the tablet.
 *
 *   npm run lab:push [-- --lab=<name>] [--check] [--dry-run] [--force]
 *
 *   1. Check each lab with the config checker (its LCARdS cards); errors stop the
 *      push unless --force.
 *   2. Make sure the lcards_test_* helpers, test lamps and power sensors exist
 *      (tests/ha/ha-client.mjs), create the dashboard if missing and save it.
 *
 * --lab=<name>  push one lab (default: all).
 * --check       open every view headless, logged in with the token, save
 *               tmp/labs/<name>/<path>.png and print LCARdS page errors.
 * --dry-run     validate only; no Home Assistant needed.
 *
 * tests/docs/demo-labs.test.js runs the same checks offline. Labs use only
 * lcards_test_* entities plus the few the demo boards allow.
 */
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { HAClient, HA_URL, readToken, ensureHelpers, ensureTestRooms, ensureTestPower, TEST_HELPERS, GALLERY_HELPERS } from '../tests/ha/ha-client.mjs';
import { validateTexts } from './lcards-validate.mjs';
import { launchChromium, newHAContext, openDashboardView, collectLcardsErrors } from './lib/ha-browser.mjs';

export const LABS_DIR = fileURLToPath(new URL('../demo/labs', import.meta.url));

/** Every lab: { name, file, text, config }. */
export function loadLabs(dir = LABS_DIR) {
    return readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort().map((f) => {
        const file = join(dir, f);
        const text = readFileSync(file, 'utf8');
        return { name: f.slice(0, -5), file, text, config: yaml.load(text) };
    });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
    const args = process.argv.slice(2);
    const opt = (name) => {
        const a = args.find(x => x === `--${name}` || x.startsWith(`--${name}=`));
        return a === undefined ? undefined : (a.split('=')[1] ?? true);
    };
    const only = typeof opt('lab') === 'string' ? opt('lab') : null;
    const labs = loadLabs().filter((l) => !only || l.name === only);
    if (!labs.length) { console.error(`no lab ${only ?? ''} in demo/labs/`); process.exit(2); }

    const issues = await validateTexts(labs.map((l) => ({ name: l.file, text: l.text })));
    for (const i of issues) console.log(`  ${i.severity} ${relative(process.cwd(), i.file)}: ${i.path}${i.tag ? ` [${i.tag}]` : ''} ${i.message}`);
    const errors = issues.filter(i => i.severity === 'error').length;
    if (errors && !opt('force')) {
        console.error(`${errors} problem(s), not pushed (--force to push anyway)`);
        process.exit(1);
    }
    for (const l of labs) console.log(`lcards-lab-${l.name}: ${l.config.views.length} views: ${l.config.views.map(v => v.path).join(', ')}`);
    if (opt('dry-run')) process.exit(0);

    const token = readToken();
    if (!token) {
        console.error('No Home Assistant token: set $HA_TOKEN or put a long-lived token in .ha-token');
        process.exit(2);
    }
    const client = await HAClient.connect(token);
    await ensureHelpers(client, { ...TEST_HELPERS, ...GALLERY_HELPERS });
    await ensureTestRooms(client);
    await ensureTestPower(client);
    const dashboards = await client.call({ type: 'lovelace/dashboards/list' });
    for (const l of labs) {
        const urlPath = `lcards-lab-${l.name}`;
        if (!dashboards.some(d => d.url_path === urlPath)) {
            await client.call({
                type: 'lovelace/dashboards/create', url_path: urlPath, title: l.config.title ?? urlPath,
                icon: 'mdi:test-tube', mode: 'storage', require_admin: false, show_in_sidebar: true,
            });
        }
        await client.call({ type: 'lovelace/config/save', url_path: urlPath, config: l.config });
        console.log(`Pushed: ${HA_URL}/${urlPath}/${l.config.views[0].path}`);
    }

    let failed = 0;
    if (opt('check')) {
        const browser = await launchChromium();
        for (const l of labs) {
            mkdirSync(`tmp/labs/${l.name}`, { recursive: true });
            for (const v of l.config.views) {
                const out = `tmp/labs/${l.name}/${v.path}.png`;
                const context = await newHAContext(browser, token, { width: 1600, height: 1200 });
                const page = await context.newPage();
                const pageErrors = collectLcardsErrors(page);
                try {
                    await openDashboardView(page, `lcards-lab-${l.name}`, v.path, 5000);
                    await page.screenshot({ path: out, fullPage: true });
                    console.log(`${out}${pageErrors.length ? `  (${pageErrors.length} page error(s))` : ''}`);
                    for (const e of pageErrors.slice(0, 5)) console.log(`  page error: ${e}`);
                    if (pageErrors.length) failed++;
                } catch (err) {
                    failed++;
                    console.error(`${out}: ${String(err.message).split('\n')[0]}`);
                } finally {
                    await context.close().catch(() => {});
                }
            }
        }
        await browser.close();
    }
    client.close();
    process.exit(failed ? 1 : 0);
}
