/**
 * Tablet lab scenarios (K3). Each one marks `baseline`, `act`, `wake` and `end`
 * (see analyse.mjs) around what it does to the host. Hosts: ks (Kiosk Satellite
 * remote API), chrome (Chrome on the tablet over CDP), local (Chromium here).
 * `manual` scenarios ask the person at the tablet to do the step. `optIn` ones
 * run only when named with --only.
 */
const ALL = ['ks', 'chrome', 'local'];
const TABLET = ['ks', 'chrome'];
const BORG = { intro_duration: 15000 };
const BORG_KINDS = ['page', 'borgWorker', 'borgTimer'];

/** Baseline, act, hold, wake, settle. */
async function around(ctx, { act, hold = 10000, wake, settle = 6000, baseline = 4000 }) {
    ctx.mark('baseline');
    await ctx.sleep(baseline);
    ctx.mark('act');
    await act();
    await ctx.sleep(hold);
    ctx.mark('wake');
    if (wake) await wake();
    await ctx.sleep(settle);
    ctx.mark('end');
}

const deassimilate = (ctx) => ctx.action('borg_deassimilate', { with_outro: false }).then(() => ctx.sleep(2000));
const clearAll = async (ctx) => {
    await ctx.action('clear_effect', {}).catch(() => {});
    await ctx.action('clear_alert', {}).catch(() => {});
    await deassimilate(ctx).catch(() => {});
};

const screensaver = (mode, hold, settle = 6000) => ({
    hosts: ['ks'],
    async run(ctx) {
        await ctx.host.setting('screensaver.mode', mode);
        await around(ctx, { hold, settle, act: () => ctx.host.cmd('startScreensaver'), wake: () => ctx.host.cmd('stopScreensaver') });
    },
    cleanup: (ctx) => ctx.host.cmd('stopScreensaver').catch(() => {}),
});

/** Start something while the screensaver is up, then dismiss it. */
const underScreensaver = (mode, start, kinds) => ({
    hosts: ['ks'],
    kinds,
    async run(ctx) {
        await ctx.host.setting('screensaver.mode', mode);
        ctx.mark('baseline');
        await ctx.sleep(3000);
        await ctx.host.cmd('startScreensaver');
        await ctx.sleep(3000);
        ctx.mark('act');
        await start(ctx);
        await ctx.sleep(6000);
        ctx.mark('wake');
        await ctx.host.cmd('stopScreensaver');
        await ctx.sleep(10000);
        ctx.mark('end');
    },
    cleanup: async (ctx) => { await ctx.host.cmd('stopScreensaver').catch(() => {}); await clearAll(ctx); },
});

/** Poll until check() is true (or the timeout); returns whether it happened. */
async function waitUntil(ctx, check, timeoutMs, everyMs = 300) {
    const until = Date.now() + timeoutMs;
    while (Date.now() < until) {
        if (await check().catch(() => false)) return true;
        await ctx.sleep(everyMs);
    }
    return false;
}
const pageEval = (ctx, code) => ctx.host.eval(code, 5000);

/**
 * A step the person at the tablet does. The driver sees it happen on the tablet
 * (`away` turns true, then `back` turns true) and marks act and wake at those
 * moments, so the timing doesn't depend on anyone telling the driver.
 */
const manual = (text, away, back, timeoutMin = 10) => ({
    hosts: ['ks'],
    manual: true,
    async run(ctx) {
        ctx.mark('baseline');
        await ctx.sleep(4000);
        ctx.log(`\n>>> ${text}\n`);
        if (!(await waitUntil(ctx, () => away(ctx), timeoutMin * 60000))) throw new Error('the step did not happen on the tablet in time');
        ctx.mark('act');
        if (!(await waitUntil(ctx, () => back(ctx), timeoutMin * 60000))) throw new Error('the tablet did not come back in time');
        ctx.mark('wake');
        await ctx.sleep(8000);
        ctx.mark('end');
    },
});
const screenOff = (ctx) => ctx.host.cmd('isScreenOn').then((on) => on === false);
const screenOn = (ctx) => ctx.host.cmd('isScreenOn').then((on) => on === true);
const portrait = (ctx) => pageEval(ctx, 'String(innerHeight > innerWidth)').then((v) => v === 'true');
const landscape = (ctx) => pageEval(ctx, 'String(innerWidth > innerHeight)').then((v) => v === 'true');
const reduced = (ctx) => pageEval(ctx, "String(matchMedia('(prefers-reduced-motion: reduce)').matches)").then((v) => v === 'true');
const notReduced = (ctx) => reduced(ctx).then((v) => !v);

export const SCENARIOS = [
    {
        id: 'baseline', title: 'everything running, nothing done', hosts: ALL,
        async run(ctx) { ctx.mark('baseline'); await ctx.sleep(4000); ctx.mark('act'); await ctx.sleep(10000); ctx.mark('end'); },
    },
    { id: 'ss-black', title: 'Black screensaver 10 s, then wake', ...screensaver('black', 10000) },
    { id: 'ss-black-long', title: 'Black screensaver 90 s (connection may suspend), then wake', ...screensaver('black', 90000) },
    { id: 'ss-black-long-wait', title: 'Black screensaver 90 s, then 6 min after wake (the 5 min background recovery probe)', optIn: true, ...screensaver('black', 90000, 360000) },
    { id: 'ss-dim', title: 'Dim screensaver 10 s, then wake', ...screensaver('dim', 10000) },
    {
        id: 'overlay-page', title: 'overlay page over the dashboard 10 s, then hide', hosts: ['ks'],
        run: (ctx) => around(ctx, { act: () => ctx.host.cmd('showOverlayPage', { url: 'about:blank' }), wake: () => ctx.host.cmd('hideOverlayPage') }),
        cleanup: (ctx) => ctx.host.cmd('hideOverlayPage').catch(() => {}),
    },
    {
        id: 'app-background', title: 'Android settings over the app 10 s, then bring it to front', hosts: ['ks'],
        run: (ctx) => around(ctx, { act: () => ctx.host.cmd('openSystemSettings'), wake: () => ctx.host.cmd('bringToFront') }),
        cleanup: (ctx) => ctx.host.cmd('bringToFront').catch(() => {}),
    },
    {
        id: 'screen-off', title: 'screen off 15 s, then on', hosts: ['ks'],
        run: (ctx) => around(ctx, { hold: 15000, act: () => ctx.host.cmd('screenOff', { prompt: false }), wake: () => ctx.host.cmd('screenOn') }),
        cleanup: (ctx) => ctx.host.cmd('screenOn').catch(() => {}),
    },
    {
        id: 'borg-unfocused', title: 'Borg intro from a Home Assistant action, nobody touching the page', hosts: ALL, kinds: BORG_KINDS,
        async run(ctx) {
            ctx.mark('baseline'); await ctx.sleep(3000);
            ctx.mark('act'); await ctx.action('borg_assimilate', BORG);
            await ctx.sleep(12000); ctx.mark('end');
        },
        cleanup: deassimilate,
    },
    {
        id: 'borg-under-black', title: 'Borg intro started under a Black screensaver, then wake',
        ...underScreensaver('black', (ctx) => ctx.action('borg_assimilate', BORG), BORG_KINDS),
    },
    {
        id: 'borg-under-dim', title: 'Borg intro started under a Dim screensaver, then wake',
        ...underScreensaver('dim', (ctx) => ctx.action('borg_assimilate', BORG), BORG_KINDS),
    },
    {
        id: 'effect-under-black', title: 'scanlines screen effect started under a Black screensaver, then wake',
        ...underScreensaver('black', (ctx) => ctx.action('trigger_effect', { layers: { canvas: { preset: 'scanlines', opacity: 0.4 } }, duration: 30000 }), ['page', 'effect']),
    },
    {
        id: 'navigate', title: 'navigate to the other view 5 s and back', hosts: ALL,
        run: (ctx) => around(ctx, { hold: 5000, act: () => ctx.navigate(ctx.OTHER_PATH), wake: () => ctx.navigate(ctx.LAB_PATH) }),
        cleanup: (ctx) => ctx.navigate(ctx.LAB_PATH).catch(() => {}),
    },
    {
        id: 'ha-drop', title: 'Home Assistant websocket closed from the page, frontend reconnects', hosts: ALL,
        async run(ctx) {
            ctx.mark('baseline'); await ctx.sleep(4000);
            ctx.mark('act');
            await ctx.host.eval(`(document.querySelector('home-assistant').hass.connection.socket.close(), 'closed')`);
            await ctx.sleep(12000); ctx.mark('end');
        },
    },
    {
        id: 'gl-loss', title: 'WebGL contexts lost, restored after 3 s', hosts: ALL,
        async run(ctx) {
            ctx.mark('baseline'); await ctx.sleep(4000);
            ctx.mark('act');
            ctx.log('  contexts lost:', await ctx.host.eval('String(window.__lcardsLab.loseContexts(3000))'));
            await ctx.sleep(3000); ctx.mark('wake');
            await ctx.sleep(8000); ctx.mark('end');
        },
    },
    {
        id: 'alert-during-borg', title: 'red alert while the Borg intro runs, then clear', hosts: ALL, kinds: [...BORG_KINDS, 'alert', 'canvas2d'],
        async run(ctx) {
            await ctx.action('borg_assimilate', BORG); await ctx.sleep(3000);
            ctx.mark('baseline'); await ctx.sleep(3000);
            ctx.mark('act'); await ctx.action('red_alert', {});
            await ctx.sleep(5000); ctx.mark('wake'); await ctx.action('clear_alert', {});
            await ctx.sleep(5000); ctx.mark('end');
        },
        cleanup: clearAll,
    },
    {
        id: 'alert-during-effect', title: 'red alert while a glitch screen effect runs, then clear', hosts: ALL, kinds: ['page', 'effect', 'alert', 'canvas2d', 'anime'],
        async run(ctx) {
            await ctx.action('trigger_effect', { layers: { canvas: { preset: 'glitch', opacity: 0.6 } }, duration: 30000 }); await ctx.sleep(2000);
            ctx.mark('baseline'); await ctx.sleep(3000);
            ctx.mark('act'); await ctx.action('red_alert', {});
            await ctx.sleep(5000); ctx.mark('wake'); await ctx.action('clear_alert', {});
            await ctx.sleep(5000); ctx.mark('end');
        },
        cleanup: clearAll,
    },
    { id: 'power-short', title: 'power button, about 1 min asleep, wake', ...manual('Press the power button, wait about 1 minute, press it again.', screenOff, screenOn) },
    { id: 'power-long', title: 'power button, 15 min or more asleep, wake', ...manual('Press the power button, wait at least 15 minutes, press it again.', screenOff, screenOn, 30) },
    { id: 'rotation', title: 'rotate to portrait and back', ...manual('Rotate the tablet to portrait, wait about 5 seconds, rotate it back to landscape.', portrait, landscape, 10) },
    { id: 'reduced-motion', title: 'Android "Remove animations" on, then off', ...manual('Turn on Settings > Accessibility > Visibility enhancements > Remove animations, come back to the dashboard for about 10 seconds, then turn it off again and come back.', reduced, notReduced, 10) },
    {
        id: 'long-run', title: 'lab view left running (default 3 h, --hours N), sampled every 5 min', hosts: TABLET, optIn: true,
        async run(ctx) {
            const hours = Number(ctx.opt('hours', 3));
            ctx.mark('baseline'); await ctx.sleep(4000); ctx.mark('act');
            const until = Date.now() + hours * 3600_000;
            let from = 0;
            while (Date.now() < until) {
                await ctx.sleep(Math.min(300_000, until - Date.now()));
                const d = JSON.parse(await ctx.host.eval(`window.__lcardsLab.since(${from})`, 60000).catch(() => 'null'));
                if (!d) { ctx.log('  probe gone (page reloaded?)'); break; }
                from = d.now;
                ctx.collected.push(...d.samples.filter((_, i) => i % 20 === 0));
                const s = d.samples[d.samples.length - 1];
                const ks = await ctx.host.info().catch(() => null);
                ctx.log(`  ${((until - Date.now()) / 60000).toFixed(0)} min left · heap ${s?.mem ? (s.mem / 1e6).toFixed(0) + ' MB' : '-'} · kiosk free ${ks?.memFree ? (ks.memFree / 1e6).toFixed(0) + ' MB' : '-'} · cpu ${ks?.cpu?.toFixed?.(0) ?? '-'}%`);
            }
            ctx.mark('end');
        },
    },
];
