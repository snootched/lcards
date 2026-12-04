/**
 * Tablet lab verdicts (K3). Pure: samples from tests/tablet/probe.js plus the
 * driver's marks (tablet wall time) in, one verdict per animation kind out.
 *
 * Marks a scenario can set: `baseline` (normal running starts), `act` (the
 * thing under test starts: screensaver, screen off, effect started, ...),
 * `wake` (it ends), `end`. Rates are frames per second in each window:
 *   base   baseline → act
 *   during act → wake (or act → end without a wake)
 *   after  wake → end
 *   duringMin  the slowest 2 s stretch inside `during` (decides "stopped")
 * `resumeMs` is how long after `wake` the first new frame of that kind was seen,
 * `recoverMs` how long until it ran at half its baseline rate again (upper
 * bounds: the probe samples every 500 ms, and slower while throttled).
 * Levels: STOPPED (slowest 2 s under 5% of baseline), THROTTLED (under 25%).
 * Pass: the kind kept running, or recovered within RESUME_MS.
 */
export const RESUME_MS = 2000;

/** Counter value per kind for one sample. */
export function counters(s) {
    return {
        page: s.f.page,
        canvas2d: s.f.canvas2d,
        astrometrics: s.f.astrometrics,
        anime: s.f.anime,
        glDraws: s.f.glDraws,
        effect: s.f.effect,
        alert: s.f.alert,
        css: s.css?.clock ?? 0,
        borgWorker: s.borg?.rafFired ?? 0,
        borgTimer: s.borg?.workerT ?? 0,
    };
}
/** Kinds that run briefly by design (alert transitions). */
const TRANSIENT = new Set(['alert']);
export const KINDS = Object.keys(counters({ f: {}, css: {}, borg: {} }));

const ranBefore = (r) => (r.base ?? 0) > 0.5;
const markAt = (marks, label) => marks.find((m) => m.label === label)?.wall ?? null;

/** Frames of `kind` between two wall times (worker counters restart with each new worker). */
function delta(samples, kind, from, to) {
    let sum = 0;
    let prev = null;
    for (const s of samples) {
        if (s.wall < from) { prev = s; continue; }
        if (s.wall > to) break;
        if (prev) {
            const a = counters(prev)[kind] ?? 0;
            const b = counters(s)[kind] ?? 0;
            sum += b >= a ? b - a : b;
        }
        prev = s;
    }
    return sum;
}

/** Slowest rate over any 2 s stretch between two wall times (the freeze starts late). */
function minRate(samples, kind, from, to) {
    const win = samples.filter((s) => s.wall >= from && s.wall <= to);
    let min = null;
    for (let i = 0; i < win.length; i++) {
        const j = win.findIndex((s, k) => k > i && s.wall - win[i].wall >= 2000);
        if (j < 0) break;
        const r = delta(samples, kind, win[i].wall, win[j].wall) / ((win[j].wall - win[i].wall) / 1000);
        if (min === null || r < min) min = r;
    }
    return min;
}

/** ms after `from` until a 1 s stretch runs at `target` fps or more (null: never). */
function recoverAfter(samples, kind, from, target) {
    const win = samples.filter((s) => s.wall >= from);
    for (let i = 0; i < win.length; i++) {
        const j = win.findIndex((s, k) => k > i && s.wall - win[i].wall >= 1000);
        if (j < 0) break;
        const r = delta(samples, kind, win[i].wall, win[j].wall) / ((win[j].wall - win[i].wall) / 1000);
        if (r >= target) return win[j].wall - from;
    }
    return null;
}

function firstFrameAfter(samples, kind, from) {
    let prev = null;
    for (const s of samples) {
        if (s.wall < from) { prev = s; continue; }
        if (prev) {
            const a = counters(prev)[kind] ?? 0;
            const b = counters(s)[kind] ?? 0;
            if (b !== a && (b > a || b > 0)) return s.wall - from;
        }
        prev = s;
    }
    return null;
}

/** What the page looked like during the act → wake window (the host state). */
function contextDuring(samples, from, to) {
    const seen = (f) => [...new Set(samples.filter((s) => s.wall >= from && s.wall <= to).map(f).map((v) => JSON.stringify(v)))].map((v) => JSON.parse(v));
    const inWin = samples.filter((s) => s.wall >= from && s.wall <= to);
    return {
        samples: inWin.length,
        maxGap: inWin.reduce((m, s) => Math.max(m, s.gap), 0),
        vis: seen((s) => s.vis),
        focus: seen((s) => s.focus),
        masked: seen((s) => s.masked),
        kiosk: seen((s) => s.kiosk?.ss ?? null),
        ha: seen((s) => s.ha?.connected ?? null),
    };
}

export function analyse(samples, marks, scenario = {}) {
    if (!samples.length) return { error: 'no samples' };
    const last = samples[samples.length - 1].wall;
    const base = markAt(marks, 'baseline');
    const act = markAt(marks, 'act');
    const wake = markAt(marks, 'wake');
    const end = markAt(marks, 'end') ?? last;
    const rate = (kind, a, b) => (a != null && b != null && b > a ? delta(samples, kind, a, b) / ((b - a) / 1000) : null);
    /** @type {Record<string, any>} */
    const kinds = {};
    for (const kind of scenario.kinds ?? KINDS) {
        const r = {
            base: rate(kind, base, act),
            during: rate(kind, act, wake ?? end),
            after: wake != null ? rate(kind, wake, end) : null,
            duringMin: act != null ? minRate(samples, kind, act, wake ?? end) : null,
        };
        if (wake != null) {
            r.resumeMs = firstFrameAfter(samples, kind, wake);
            if (ranBefore(r)) r.recoverMs = recoverAfter(samples, kind, wake, r.base * 0.5);
        }
        const slowest = r.duringMin ?? r.during;
        const level = slowest == null || !ranBefore(r) ? null
            : slowest < Math.max(0.5, r.base * 0.05) ? 'STOPPED'
            : slowest < r.base * 0.25 ? 'THROTTLED' : null;
        if (TRANSIENT.has(kind)) {
            // one-off transitions: say how many frames, no stop/resume verdict
            const n = delta(samples, kind, base ?? act ?? 0, end);
            r.verdict = n ? `${n} frames` : 'idle';
            delete r.resumeMs;
        } else if (!ranBefore(r)) {
            // started during the scenario (Borg, effects): did frames come, and when
            if (!(r.during > 0.5) && !(r.after > 0.5)) r.verdict = 'idle';
            else if (wake == null) r.verdict = 'started';
            else r.verdict = (r.duringMin ?? 0) < 0.5 ? `stalled, ${r.resumeMs == null ? 'NO RESUME' : `resumed ${r.resumeMs}ms`}` : 'started';
        } else if (!level) r.verdict = 'ran';
        else if (wake == null) r.verdict = level;
        else if (r.recoverMs == null) r.verdict = `${level}, NO RECOVERY`;
        else r.verdict = `${level}, ${r.recoverMs <= RESUME_MS ? 'recovered' : 'SLOW RECOVERY'} ${r.recoverMs}ms`;
        kinds[kind] = r;
    }
    return { kinds, during: act != null ? contextDuring(samples, act, wake ?? end) : null };
}

const fmt = (v) => (v == null ? '-' : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);

/** One table cell: only kinds that ran, `kind verdict (base/during/after fps)`. */
export function formatVerdicts(v) {
    if (v.error) return v.error;
    const parts = Object.entries(v.kinds).filter(([, r]) => r.verdict !== 'idle').map(([k, r]) => `${k} ${r.verdict} (${fmt(r.base)}/${fmt(r.during)}↓${fmt(r.duringMin)}/${fmt(r.after)})`);
    const d = v.during;
    const ctx = d ? ` · during: vis ${d.vis.join('/')}, masked ${d.masked.join('/')}, ss ${d.kiosk.join('/')}, gap ${d.maxGap}ms` : '';
    return (parts.join('; ') || 'nothing ran') + ctx;
}
