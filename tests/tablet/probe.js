/*
 * LCARdS tablet lab probe (K3, reports/kiosk-tablet-plan.md).
 *
 * A page script, not part of the product bundle. The lab driver
 * (tests/tablet/lab.mjs) injects it into the dashboard page through Kiosk
 * Satellite's remote `evalJs`, or through CDP for Chrome on the tablet. It can
 * also be pasted into a console. It is idempotent and lives until the next
 * page load.
 *
 * It only counts: frames per animation kind, timer gaps and the page and kiosk
 * state, sampled every 500 ms. The driver reads the samples back with
 * `__lcardsLab.since(ms)` (a JSON string; the kiosk console only shows text)
 * and works out the verdicts itself, so the probe stays simple.
 *
 * Kinds counted:
 *   page          the probe's own requestAnimationFrame loop
 *   canvas2d      Canvas2DRenderer loops (card backgrounds, textures, WebGL backgrounds drawn in them)
 *   astrometrics  the astrometrics scene's on-demand frame loop
 *   warp          astrometrics warp drive
 *   effect        screen effects (scanlines, glitch, static, pixelate): callbacks named `draw`
 *   alert         alert transition frames (no-name callbacks from runTransitionEffect)
 *   perfmon       the performance monitor
 *   uix           UIX (a third-party frontend plugin on the dev Home Assistant)
 *   other         anything else (`otherNames` says what)
 *   anime         a looping anime.js probe animation (anime.js keeps its own
 *                 requestAnimationFrame reference, so the wrap can't see it)
 *   glDraws       main-thread WebGL draw calls (backgrounds and astrometrics)
 *   css           running CSS animations and how far their clocks moved
 *   borg          Borg intro worker: rAF requested / fired, worker timer, errors,
 *                 and the canvas's own data-lcards-fps
 */
(() => {
    if (window.__lcardsLab) return 'lcards-lab: already installed';
    const T0 = performance.now();
    const now = () => Math.round(performance.now() - T0);

    // GPU name first, before the WebGL hooks below see this throwaway context.
    const gpu = (() => {
        try {
            const gl = document.createElement('canvas').getContext('webgl2');
            if (!gl) return 'no webgl2';
            const ext = gl.getExtension('WEBGL_debug_renderer_info');
            const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            return r;
        } catch (e) { return String(e); }
    })();

    /** @type {Record<string, number>} */
    const frames = { page: 0, canvas2d: 0, astrometrics: 0, warp: 0, effect: 0, alert: 0, perfmon: 0, uix: 0, other: 0, anime: 0, glDraws: 0 };
    /** Main-thread ms spent in each kind's frame callbacks. */
    /** @type {Record<string, number>} */
    const cost = {};
    /** @type {Record<string, number>} */
    const otherNames = {};

    // ── requestAnimationFrame wrap: attribute each callback to its loop ───────
    const realRaf = window.requestAnimationFrame.bind(window);
    const classify = (cb) => {
        const n = cb && cb.name;
        if (n === 'frame') return 'astrometrics';
        if (n === 'step') return 'warp';
        if (n === 'draw') return 'effect';
        if (n === '__lcardsLabPage') return 'page';
        const stack = new Error().stack || '';
        if (stack.includes('_animate')) return 'canvas2d';
        if (stack.includes('_measure')) return 'perfmon';
        if (/effect_|runTransitionEffect|colorApplyFn/.test(stack)) return 'alert';
        if (stack.includes('/uix/')) return 'uix';
        const key = n || (stack.split('\n')[3] || '').trim().slice(0, 80);
        otherNames[key] = (otherNames[key] || 0) + 1;
        return 'other';
    };
    window.requestAnimationFrame = function (cb) {
        const kind = classify(cb);
        return realRaf((t) => {
            frames[kind]++;
            const a = performance.now();
            try { return cb(t); } finally { cost[kind] = (cost[kind] || 0) + performance.now() - a; }
        });
    };

    // ── page loop ─────────────────────────────────────────────────────────────
    const pageLoop = function __lcardsLabPage() { window.requestAnimationFrame(pageLoop); };
    window.requestAnimationFrame(pageLoop);

    // ── anime.js probe animation ──────────────────────────────────────────────
    let animeNote = null;
    try {
        const el = document.createElement('div');
        el.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.99;pointer-events:none';
        document.body.appendChild(el);
        const anime = window.lcards?.animejs;
        if (anime?.animate) anime.animate(el, { opacity: [0.99, 1], duration: 1000, loop: true, alternate: true, onUpdate: () => { frames.anime++; } });
        else animeNote = 'window.lcards.animejs not available';
    } catch (e) { animeNote = String(e); }

    // ── main-thread WebGL draw calls ──────────────────────────────────────────
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
        if (!C) continue;
        for (const m of ['drawElements', 'drawArrays']) {
            const orig = C.prototype[m];
            C.prototype[m] = function (...a) { frames.glDraws++; return orig.apply(this, a); };
        }
    }
    // WebGL contexts made after injection (the shared three.js context sits on an
    // OffscreenCanvas outside the DOM; the driver re-mounts the view so it is remade).
    let glLost = 0;
    /** @type {Set<any>} */
    const glContexts = new Set();
    for (const C of [window.HTMLCanvasElement, window.OffscreenCanvas]) {
        if (!C) continue;
        const gc = C.prototype.getContext;
        C.prototype.getContext = function (type, ...rest) {
            const ctx = gc.call(this, type, ...rest);
            if (ctx && String(type).startsWith('webgl') && !glContexts.has(ctx)) {
                glContexts.add(ctx);
                this.addEventListener('webglcontextlost', () => { glLost++; });
            }
            return ctx;
        };
    }

    // ── Borg worker instrumentation (from reports/kiosk/borg-diag.js) ────────
    const borg = { workers: 0, last: null, messages: {}, errors: [], canvas: null };
    const prelude = (url) => `(() => {
        const c = { rafRequested: 0, rafFired: 0, firstFrameMs: null, context: null, contextLost: 0, errors: [] };
        const t0 = performance.now();
        const raf = self.requestAnimationFrame && self.requestAnimationFrame.bind(self);
        if (raf) self.requestAnimationFrame = (cb) => { c.rafRequested++; return raf((t) => {
            c.rafFired++; if (c.firstFrameMs === null) c.firstFrameMs = Math.round(performance.now() - t0); cb(t); }); };
        else c.errors.push('no requestAnimationFrame in worker');
        self.addEventListener('error', (e) => c.errors.push(String(e.message)));
        if (typeof OffscreenCanvas !== 'undefined') {
            const gc = OffscreenCanvas.prototype.getContext;
            OffscreenCanvas.prototype.getContext = function (type, o) {
                const r = gc.call(this, type, o); c.context = type + (r ? '' : ' (failed)');
                if (r && String(type).startsWith('webgl')) this.addEventListener('webglcontextlost', () => c.contextLost++);
                return r; };
        }
        const post = self.postMessage.bind(self);
        setInterval(() => post({ type: '__labBorg', t: Math.round(performance.now() - t0), ...c, errors: c.errors.slice(-5) }), 500);
    })();
    importScripts(${JSON.stringify(url)});`;
    const RealWorker = window.Worker;
    function LabWorker(url, opts) {
        const u = String(url);
        if (u.startsWith('blob:') && !(opts && opts.type === 'module')) {
            try {
                const wrapped = URL.createObjectURL(new Blob([prelude(u)], { type: 'application/javascript' }));
                const w = new RealWorker(wrapped, opts);
                setTimeout(() => URL.revokeObjectURL(wrapped), 30000);
                borg.workers++;
                borg.last = null;
                borg.messages = {};
                w.addEventListener('message', (e) => {
                    const m = e.data || {};
                    if (m.type === '__labBorg') { borg.last = m; return; }
                    borg.messages[m.type] = (borg.messages[m.type] || 0) + 1;
                });
                w.addEventListener('error', (e) => { borg.errors.push(String(e.message || e)); });
                return w;
            } catch (e) { borg.errors.push('could not instrument worker: ' + e); }
        }
        return new RealWorker(url, opts);
    }
    LabWorker.prototype = RealWorker.prototype;
    window.Worker = /** @type {any} */ (LabWorker);
    const transfer = HTMLCanvasElement.prototype.transferControlToOffscreen;
    HTMLCanvasElement.prototype.transferControlToOffscreen = function () {
        if (this.dataset.lcardsRenderer) borg.canvas = this;
        return transfer.call(this);
    };

    // ── LCARdS warnings and errors ────────────────────────────────────────────
    const log = [];
    for (const level of ['warn', 'error']) {
        const orig = console[level].bind(console);
        console[level] = (...args) => {
            log.push(`${now()} ${level}: ` + args.map((a) => (a instanceof Error ? a.message : typeof a === 'object' ? (() => { try { return JSON.stringify(a); } catch { return String(a); } })() : String(a))).join(' ').slice(0, 300));
            if (log.length > 200) log.shift();
            orig(...args);
        };
    }

    // ── kiosk state (async API: keep the latest value) ────────────────────────
    let kiosk = null;
    const ks = window.kioskSatellite;
    const refreshKiosk = () => { try { ks?.getKioskState?.().then((s) => { kiosk = s; }, () => {}); } catch { /* none */ } };
    window.addEventListener('kiosksatellite:kiosk-state', (e) => { kiosk = /** @type {any} */ (e).detail ?? kiosk; refreshKiosk(); });
    refreshKiosk();
    setInterval(refreshKiosk, 2000);

    // ── page events ───────────────────────────────────────────────────────────
    const events = [];
    const ev = (name) => { events.push(`${now()} ${name}`); if (events.length > 200) events.shift(); };
    for (const name of ['visibilitychange', 'pagehide', 'pageshow', 'freeze', 'resume']) document.addEventListener(name, () => ev(name + (name === 'visibilitychange' ? ':' + document.visibilityState : '')));
    for (const name of ['focus', 'blur', 'online', 'offline']) window.addEventListener(name, () => ev(name));

    // ── cards: Canvas2D renderer states ───────────────────────────────────────
    const findCards = () => {
        const out = [];
        const walk = (root, depth) => {
            if (!root || depth > 30) return;
            for (const el of root.querySelectorAll('*')) {
                if (el.tagName.startsWith('LCARDS-') && el._backgroundRenderer !== undefined) out.push(el);
                if (el.shadowRoot) walk(el.shadowRoot, depth + 1);
            }
        };
        walk(document, 0);
        return out;
    };
    let cardCache = [];
    let cardCacheAt = -1e9;
    const rendererStates = () => {
        if (now() - cardCacheAt > 5000) { cardCache = findCards(); cardCacheAt = now(); }
        let running = 0, suspended = 0, total = 0;
        for (const c of cardCache) {
            const r = c._backgroundRenderer?.renderer;
            if (!r) continue;
            total++;
            if (r._isRunning) running++;
            if (r._isSuspended) suspended++;
        }
        return { total, running, suspended };
    };

    // CSS animations live in the cards' shadow roots, which document.getAnimations()
    // does not reach in Chromium: ask each shadow root (list refreshed every 5 s, every 1 s while none run).
    let roots = [];
    let rootsAt = -1e9;
    let lastCss = 0;
    const shadowRoots = () => {
        if (now() - rootsAt < (lastCss ? 5000 : 1000)) return roots;
        roots = [];
        const walk = (root, depth) => {
            if (!root || depth > 30) return;
            for (const el of root.querySelectorAll('*')) if (el.shadowRoot) { roots.push(el.shadowRoot); walk(el.shadowRoot, depth + 1); }
        };
        walk(document, 0);
        rootsAt = now();
        return roots;
    };
    const cssState = () => {
        let running = 0, clock = 0;
        try {
            for (const root of [document, ...shadowRoots()]) {
                for (const a of root.getAnimations()) {
                    if (a.playState !== 'running' || !(a instanceof CSSAnimation)) continue;
                    running++;
                    clock += Number(a.currentTime) || 0;
                }
            }
        } catch { /* not supported */ }
        lastCss = running;
        return { running, clock: Math.round(clock) };
    };

    const haConn = () => {
        const c = document.querySelector('home-assistant')?.hass?.connection;
        return c ? { connected: !!c.connected, suspended: !!c.suspendReconnectPromise } : null;
    };

    const screenEffects = () => {
        const m = window.lcards?.core?.screenEffectManager;
        if (!m?._slots) return null;
        return [...m._slots.entries()].filter(([, s]) => s.active).map(([k]) => k);
    };

    // ── samples ───────────────────────────────────────────────────────────────
    const samples = [];
    const marks = [];
    let lastTick = now();
    let maxGap = 0;
    const sample = () => {
        const t = now();
        const gap = t - lastTick;
        lastTick = t;
        if (gap > maxGap) maxGap = gap;
        const bc = borg.canvas;
        samples.push({
            t, wall: Date.now(), gap,
            f: { ...frames },
            ms: Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, Math.round(v)])),
            vis: document.visibilityState, focus: document.hasFocus(),
            masked: window.__ksVisibilityMasked ?? null,
            kiosk: kiosk ? { ss: kiosk.screensaver?.active ? (kiosk.screensaver.view || 'on') : null, screenOn: kiosk.screenOn ?? null } : null,
            ha: haConn(),
            renderers: rendererStates(),
            css: cssState(),
            effects: screenEffects(),
            alert: window.lcards?.getAlertMode?.() ?? null,
            borg: {
                assimilated: !!window.lcards?.core?.borgAssimilationManager?.isAssimilated,
                workers: borg.workers,
                rafRequested: borg.last?.rafRequested ?? null,
                rafFired: borg.last?.rafFired ?? null,
                workerT: borg.last?.t ?? null,
                context: borg.last?.context ?? null,
                errors: [...borg.errors, ...(borg.last?.errors ?? [])].slice(-3),
                canvas: bc ? { inPage: bc.isConnected, ready: bc.dataset.lcardsReady ?? null, fps: bc.dataset.lcardsFps ?? null, renderer: bc.dataset.lcardsRenderer ?? null } : null,
            },
            glLost,
            mem: /** @type {any} */ (performance).memory?.usedJSHeapSize ?? null,
        });
        if (samples.length > 7200) samples.shift();
    };
    setInterval(sample, 500);
    sample();

    const env = (() => {
        return {
            lcards: window.lcards?.version ?? null,
            ua: navigator.userAgent,
            webview: / wv\)/.test(navigator.userAgent),
            kioskSatellite: ks ? { version: ks.version ?? null, os: ks.os ?? null } : null,
            gpu,
            offscreenCanvas: typeof OffscreenCanvas !== 'undefined',
            reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
            dpr: devicePixelRatio, w: innerWidth, h: innerHeight,
            url: location.href,
            animeNote,
        };
    })();

    window.__lcardsLab = {
        version: 1,
        env: () => JSON.stringify(env),
        /** Samples with t >= fromMs (probe clock), plus the probe clock now. */
        since: (fromMs = 0) => JSON.stringify({ now: now(), wall: Date.now(), maxGap, samples: samples.filter((s) => s.t >= fromMs), marks, events, log: log.slice(-50), otherNames }),
        now: () => JSON.stringify({ now: now(), wall: Date.now() }),
        frames: () => ({ ...frames }),
        cost: () => Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, Math.round(v)])),
        /** Every canvas in the page (shadow roots too): buffer size against its box. */
        canvases: () => {
            const out = [];
            const walk = (root, depth) => {
                if (!root || depth > 30) return;
                for (const el of root.querySelectorAll('canvas')) {
                    const r = el.getBoundingClientRect();
                    out.push(`${el.width}x${el.height} in ${Math.round(r.width)}x${Math.round(r.height)} (${(el.getRootNode().host?.tagName || 'doc').toLowerCase()})`);
                }
                for (const el of root.querySelectorAll('*')) if (el.shadowRoot) walk(el.shadowRoot, depth + 1);
            };
            walk(document, 0);
            return out;
        },
        mark: (label) => { marks.push({ t: now(), wall: Date.now(), label }); return now(); },
        /** Lose and later restore the WebGL contexts the page holds (scenario helper). */
        loseContexts: (restoreMs = 3000) => {
            let n = 0;
            for (const gl of glContexts) {
                if (gl.isContextLost?.()) continue;
                const ext = gl.getExtension('WEBGL_lose_context');
                if (ext) { ext.loseContext(); n++; setTimeout(() => { try { ext.restoreContext(); } catch { /* gone */ } }, restoreMs); }
            }
            return n;
        },
        glContexts: () => glContexts.size,
    };
    return 'lcards-lab: installed';
})();
