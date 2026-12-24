#!/usr/bin/env node
/**
 * LCARdS tablet lab driver (K3, reports/kiosk-tablet-plan.md).
 *
 *   npm run lab:tablet -- [--host ks|chrome|local] [--only id,id] [--manual] [--list] [--no-push] [--headed] [--cool <°C>] [--tag <run>]
 *
 * Hosts:
 *   ks      Kiosk Satellite on the lab tablet, through its remote admin API
 *           (.kiosk-satellite: KS_HOST, KS_PORT, KS_PASSWORD; gitignored).
 *           --ks-host <ip[:port]> reaches another tablet with the same password.
 *   chrome  Chrome on the lab tablet over adb CDP (`adb forward tcp:9222
 *           localabstract:chrome_devtools_remote`, then open the lab dashboard).
 *           --cdp <url> overrides http://localhost:9222.
 *   local   Chromium on this machine against the dev Home Assistant (probe sanity).
 *
 * It pushes the lab dashboard (tests/tablet/dashboard.yaml) to the dev Home
 * Assistant (`.ha-token`), opens it on the host, injects tests/tablet/probe.js,
 * re-mounts the lab view (so WebGL contexts are made after the probe), then runs
 * each scenario (tests/tablet/scenarios.mjs). Effects are started with lcards.*
 * actions aimed at the host's own device id, the way users' automations reach a
 * tablet. Every Kiosk Satellite setting a scenario changes is put back.
 *
 * Results: tmp/tablet-lab/<date>[/<tag>]/<host>-<scenario>.json, plus summary.md there.
 * Copy findings into reports/kiosk/lab-results.md by hand.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline/promises';
import { HAClient, HA_URL, readToken, ensureTabletLabDashboard, TABLET_LAB_DASHBOARD } from '../ha/ha-client.mjs';
import { SCENARIOS } from './scenarios.mjs';
import { analyse, formatVerdicts } from './analyse.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PROBE = readFileSync(resolve(ROOT, 'tests/tablet/probe.js'), 'utf8');
const LAB_PATH = `/${TABLET_LAB_DASHBOARD}/lab`;
const OTHER_PATH = `/${TABLET_LAB_DASHBOARD}/other`;

const args = process.argv.slice(2);
const opt = (name, dflt = null) => { const i = args.indexOf(`--${name}`); return i >= 0 ? (args[i + 1] ?? true) : dflt; };
const flag = (name) => args.includes(`--${name}`);
const HOST = opt('host', 'ks');
const ONLY = opt('only') ? String(opt('only')).split(',') : null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(`[lab ${new Date().toISOString().slice(11, 19)}]`, ...a);

// ── Kiosk Satellite transport ────────────────────────────────────────────────
function readKsConfig() {
    const file = resolve(ROOT, '.kiosk-satellite');
    if (!existsSync(file)) throw new Error('.kiosk-satellite missing (KS_HOST, KS_PORT, KS_PASSWORD)');
    const env = Object.fromEntries(readFileSync(file, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
    const other = opt('ks-host');
    const host = other ? (String(other).includes(':') ? other : `${other}:${env.KS_PORT || 2324}`) : `${env.KS_HOST}:${env.KS_PORT || 2324}`;
    return { base: `http://${host}`, password: env.KS_PASSWORD };
}

class KsHost {
    name = 'ks';
    async open() {
        const { base, password } = readKsConfig();
        this.base = base;
        const r = await this._fetch('/api/login', { method: 'POST', body: { password } }, false);
        if (!r.token) throw new Error('Kiosk Satellite login failed: ' + JSON.stringify(r).slice(0, 100));
        this.token = r.token;
        this.changed = new Map();
    }
    async _fetch(path, { method = 'GET', body } = {}, auth = true, timeoutMs = 15000) {
        const res = await fetch(this.base + path, {
            method,
            headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${this.token}` } : {}) },
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: AbortSignal.timeout(timeoutMs),
        });
        const text = await res.text();
        try { return JSON.parse(text); } catch { return { raw: text, status: res.status }; }
    }
    async cmd(name, params = {}, timeoutMs = 15000) {
        const r = await this._fetch(`/api/commands/${name}`, { method: 'POST', body: params }, true, timeoutMs);
        if (r && r.ok === false) throw new Error(`${name}: ${JSON.stringify(r).slice(0, 200)}`);
        return r?.data ?? r;
    }
    /** Evaluate an expression in the page; returns its string result. */
    async eval(code, timeoutMs = 15000) {
        const r = await this.cmd('evalJs', { code }, timeoutMs);
        return typeof r === 'string' ? r : JSON.stringify(r);
    }
    async info() { return this._fetch('/api/info'); }
    /** App log entries since a wall time (ISO local time in the log), secrets filtered out. */
    async logsSince(wallMs) {
        const r = await this._fetch('/api/logs').catch(() => null);
        const from = new Date(wallMs - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 23);
        return (r?.logs ?? []).filter((l) => String(l.time) >= from && !/token|password|secret|key/i.test(l.message ?? '')).map((l) => `${String(l.time).slice(11, 23)} ${l.tag}: ${String(l.message).slice(0, 200)}`);
    }
    async setting(key, value) {
        if (!this.changed.has(key)) {
            const all = await this._fetch('/api/settings');
            const def = all.settings?.find((s) => s.key === key);
            this.changed.set(key, def?.value);
        }
        const r = await this._fetch('/api/settings', { method: 'PATCH', body: { [key]: value } });
        if (r?.rejected?.length || Object.keys(r?.errors ?? {}).length) throw new Error(`setting ${key}: ${JSON.stringify(r).slice(0, 200)}`);
    }
    async restoreSettings() {
        for (const [key, value] of this.changed) {
            await this._fetch('/api/settings', { method: 'PATCH', body: { [key]: value } }).catch(() => {});
        }
        this.changed.clear();
    }
    /**
     * The tablet must show the dev Home Assistant: the lab pushes its dashboard and
     * calls services there, and a tablet set up for another Home Assistant (a real
     * house) would be sent to pages that do not exist on it. Its `ha.url` has to
     * name this machine on the dev Home Assistant's port.
     */
    async checkHomeAssistant() {
        const all = await this._fetch('/api/settings');
        const url = all.settings?.find((s) => s.key === 'ha.url')?.value;
        const mine = new Set(['localhost', '127.0.0.1', ...Object.values(networkInterfaces()).flat().filter(Boolean).map((i) => i.address)]);
        let ok = false;
        try { const u = new URL(String(url)); ok = mine.has(u.hostname) && (u.port || '80') === (new URL(HA_URL).port || '80'); } catch { /* not a URL */ }
        if (!ok) throw new Error(`Kiosk Satellite at ${this.base} shows a Home Assistant other than the dev one (ha.url is not this machine on port ${new URL(HA_URL).port}); set it to the dev Home Assistant first`);
    }
    async load() {
        await this.checkHomeAssistant();
        // the app keeps the old main chunk across dev builds; clearing reloads the page
        await this.cmd('clearWebCache'); await sleep(15000);
        await this.cmd('loadDashboard', { dashboard: TABLET_LAB_DASHBOARD });
        await sleep(3000);
        await this.cmd('haNavigate', { path: LAB_PATH.slice(1) }).catch(() => {});
    }
    async close() { await this.restoreSettings(); }
}

// ── Chrome transports (tablet over adb CDP, or local Chromium) ──────────────
class ChromeHost {
    constructor(name) { this.name = name; }
    async open() {
        const { chromium } = await import('playwright');
        if (this.name === 'chrome') {
            this.browser = await chromium.connectOverCDP(String(opt('cdp', 'http://localhost:9222')));
            const pages = this.browser.contexts().flatMap((c) => c.pages());
            this.page = pages.find((p) => p.url().includes(TABLET_LAB_DASHBOARD)) ?? pages[0];
            if (!this.page) throw new Error('no tab open in Chrome on the tablet');
        } else {
            const exe = process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
            this.browser = await chromium.launch({ executablePath: exe, headless: !flag('headed'), args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'] });
            const context = await this.browser.newContext({ viewport: { width: 1280, height: 800 } });
            const token = readToken();
            await context.addInitScript(({ token, hassUrl }) => {
                localStorage.setItem('hassTokens', JSON.stringify({ access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl, clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '' }));
            }, { token, hassUrl: HA_URL });
            this.page = await context.newPage();
        }
        this.cdp = await this.page.context().newCDPSession(this.page);
    }
    async eval(code, timeoutMs = 15000) {
        const r = await Promise.race([
            this.page.evaluate((c) => { const v = (0, eval)(c); return typeof v === 'string' ? v : JSON.stringify(v ?? null); }, code),
            sleep(timeoutMs).then(() => { throw new Error('eval timed out'); }),
        ]);
        return r;
    }
    async cmd(name) { throw new Error(`${name}: not available on host ${this.name}`); }
    async info() { return null; }
    async setting() { throw new Error('Kiosk Satellite settings: host ks only'); }
    async load() {
        if (this.name === 'local') await this.page.goto(HA_URL + LAB_PATH);
        else {
            // the loader stub keeps its ?v= across dev builds, so a cached stub imports the old main chunk
            await this.cdp.send('Network.clearBrowserCache');
            await this.page.goto(new URL(LAB_PATH, this.page.url()).href);
        }
        await this.page.waitForFunction(() => customElements.get('lcards-button'), null, { timeout: 60000 });
    }
    async close() { if (this.name === 'local') await this.browser.close(); else await this.browser.close().catch(() => {}); }
}

// ── scenario context ─────────────────────────────────────────────────────────
async function main() {
    if (flag('list')) {
        for (const s of SCENARIOS) console.log(`${s.id.padEnd(22)} ${s.hosts.join(',').padEnd(16)} ${s.manual ? '(manual) ' : ''}${s.title}`);
        return;
    }
    const token = readToken();
    if (!token) throw new Error('no Home Assistant token (.ha-token or $HA_TOKEN)');
    const ha = await HAClient.connect(token);
    if (!flag('no-push')) { await ensureTabletLabDashboard(ha); log('lab dashboard pushed'); }

    const host = HOST === 'ks' ? new KsHost() : new ChromeHost(HOST);
    await host.open();
    const day = new Date().toISOString().slice(0, 10);
    const outDir = resolve(ROOT, 'tmp/tablet-lab', day, ...(opt('tag') ? [String(opt('tag'))] : []));
    mkdirSync(outDir, { recursive: true });
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

    let ids = null;
    let env = null;
    let clockOffset = 0; // tablet wall clock minus laptop clock
    const inject = async () => {
        for (let i = 0; i < 30; i++) {
            const ok = await host.eval('String(!!(window.lcards && window.lcards.core && window.lcards.core.borgAssimilationManager))').catch(() => 'false');
            if (ok === 'true') break;
            await sleep(1000);
        }
        log('probe:', await host.eval(PROBE));
        // re-mount the lab view so every WebGL context is made after the probe
        await navigate(OTHER_PATH); await sleep(1500); await navigate(LAB_PATH); await sleep(4000);
        const t0 = Date.now();
        const n = JSON.parse(await host.eval('window.__lcardsLab.now()'));
        clockOffset = n.wall - Math.round((t0 + Date.now()) / 2);
        env = JSON.parse(await host.eval('window.__lcardsLab.env()'));
        ids = JSON.parse(await host.eval('JSON.stringify(window.lcards.targeting.getMyIds())'));
        log('device', ids.deviceId, '| gl contexts', await host.eval('String(window.__lcardsLab.glContexts())'));
    };
    /** Screen on, no screensaver, and the page drawing at a normal rate again. */
    const preflight = async () => {
        if (host.name === 'ks') {
            if (!(await host.cmd('isScreenOn').catch(() => true))) { log('  preflight: screen off, waking it'); await host.cmd('screenOn').catch(() => {}); }
            if (await host.cmd('isScreensaverActive').catch(() => false)) await host.cmd('stopScreensaver').catch(() => {});
        }
        const cool = Number(opt('cool', 0));
        if (host.name === 'ks' && cool > 0) {
            for (let i = 0; i < 30; i++) {
                const t = (await host.info().catch(() => null))?.temp;
                if (!(t > cool)) break;
                if (i === 0) log(`  preflight: tablet at ${t} °C, cooling down (up to 5 min)`);
                await sleep(10000);
            }
        }
        const pageFrames = async () => Number(await host.eval('String(window.__lcardsLab.frames().page)').catch(() => 'NaN'));
        let fps = 0;
        for (let i = 0; i < 20; i++) {
            const a = await pageFrames();
            await sleep(1000);
            fps = (await pageFrames()) - a;
            if (fps >= 30) return;
            if (i === 0) log(`  preflight: page at ${fps} fps, waiting`);
            if (host.name === 'ks' && i % 5 === 4) await host.cmd('screenOn').catch(() => {});
        }
        log(`  preflight: page still at ${fps} fps, running anyway`);
    };
    const navigate = (path) => host.eval(`(history.pushState(null, '', ${JSON.stringify(path)}), window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })), 'ok')`);

    await host.load();
    await inject();
    log('bundle', await host.eval(`performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /lcards-main/.test(n)).map((n) => n.split('/').pop()).join(' ')`));
    log('env', JSON.stringify({ ua: env.ua, gpu: env.gpu, ks: env.kioskSatellite, lcards: env.lcards }));

    const ctx = {
        host, ha, sleep, log, navigate, LAB_PATH, OTHER_PATH,
        marks: [],
        collected: [],
        opt,
        /** A mark in tablet wall time (works while the page is frozen). */
        mark(label) { this.marks.push({ wall: Date.now() + clockOffset, label }); log('  mark', label); },
        action(service, data = {}) {
            return ha.callService('lcards', service, { ...data, target_device_ids: [ids.deviceId] });
        },
        async ask(text) { await rl.question(`\n>>> ${text}\n    press Enter when done `); },
        reinject: inject,
    };

    const summary = [];
    const list = SCENARIOS.filter((s) => s.hosts.includes(HOST) && (!ONLY || ONLY.includes(s.id)) && (ONLY || (!s.optIn && (!s.manual || flag('manual')))));
    for (const s of list) {
        log(`── ${s.id}: ${s.title}`);
        await preflight();
        ctx.marks = [];
        ctx.collected = [];
        const startWall = Date.now() + clockOffset;
        let error = null;
        try {
            await s.run(ctx);
        } catch (e) { error = String(e?.message ?? e); log('  error', error); }
        try { if (s.cleanup) await s.cleanup(ctx); } catch (e) { log('  cleanup error', String(e?.message ?? e)); }
        if (host.restoreSettings) await host.restoreSettings();
        let data = null;
        for (let i = 0; i < 10 && !data; i++) {
            data = await host.eval('window.__lcardsLab ? window.__lcardsLab.since(0) : "null"', 20000).then(JSON.parse).catch(() => null);
            if (data === null) {
                // page reloaded (or probe gone): re-inject and lose this run's samples
                await sleep(2000);
                if (i === 3) { log('  probe gone, re-injecting'); await inject().catch(() => {}); }
            }
        }
        // long runs: thinned pulls plus the probe's last buffer overlap, so sort and drop repeats
        const merged = ctx.collected.length ? [...ctx.collected, ...(data?.samples ?? [])] : (data?.samples ?? []);
        const samples = [...new Map(merged.map((x) => [x.wall, x])).values()].sort((a, b) => a.wall - b.wall).filter((x) => x.wall >= startWall - 1000);
        const verdicts = analyse(samples, ctx.marks, s);
        const ksInfo = await host.info().catch(() => null);
        const appLog = host.logsSince ? await host.logsSince(startWall - clockOffset).catch(() => null) : null;
        const record = { scenario: s.id, title: s.title, host: HOST, error, env, marks: ctx.marks, verdicts, events: data?.events, log: data?.log, appLog, otherNames: data?.otherNames, maxGap: data?.maxGap, ksInfo: ksInfo && { appVersion: ksInfo.appVersion, webviewVersion: ksInfo.webviewVersion, memFree: ksInfo.memFree, cpu: ksInfo.cpu, temp: ksInfo.temp }, samples };
        writeFileSync(resolve(outDir, `${HOST}-${s.id}.json`), JSON.stringify(record, null, 1));
        const line = `| ${HOST} | ${s.id} | ${error ? 'ERROR ' + error.slice(0, 60) : formatVerdicts(verdicts)} |`;
        summary.push(line);
        log('  ' + line);
    }
    appendFileSync(resolve(outDir, 'summary.md'), `\n## ${new Date().toISOString()} ${HOST}\n\n| Host | Scenario | Verdicts |\n|---|---|---|\n${summary.join('\n')}\n`);
    log('results in', outDir);
    rl.close();
    await host.close();
    ha._ws?.close?.();
    process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
