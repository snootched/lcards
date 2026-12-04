/**
 * KioskSatelliteBridge (src/core/services/KioskSatelliteBridge.js): inside
 * Kiosk Satellite, with an integration that has kiosk_palette, it writes the
 * resolved palette into this device's record, once per change.
 */
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installJsdom } from '../helpers/jsdom-env.js';
import { KioskSatelliteBridge, buildPalette, samePalette, toHex, PALETTE_SOURCES } from '../../src/core/services/KioskSatelliteBridge.js';

let env = null;
afterEach(() => {
    delete globalThis.kioskSatellite;
    if (globalThis.window) delete globalThis.window.kioskSatellite;
    env?.restore();
    env = null;
});

test('colours become #rrggbb; anything else is left out', () => {
    assert.equal(toHex('#FF6753'), '#ff6753');
    assert.equal(toHex('rgb(16, 32, 48)'), '#102030');
    assert.equal(toHex('rgba(255, 0, 0, 0.5)'), '#ff0000');
    assert.equal(toHex('var(--x)'), null);
    assert.equal(toHex(null), null);
});

test('the palette has every role its source resolves for, plus the alert mode and theme', () => {
    const seen = [];
    const palette = buildPalette((source) => { seen.push(source); return source.includes('ui.primary') ? '#112233' : source.includes('alert.red') ? 'nonsense' : '#445566'; }, { alertMode: 'red_alert', theme: 'LCARS Picard' });
    assert.deepEqual(seen, Object.values(PALETTE_SOURCES));
    assert.equal(palette.colors.structure, '#112233');
    assert.equal(palette.colors.alert, undefined);
    assert.equal(Object.keys(palette.colors).length, Object.keys(PALETTE_SOURCES).length - 1);
    assert.equal(palette.alert_mode, 'red_alert');
    assert.equal(palette.theme, 'LCARS Picard');
    assert.equal(buildPalette(() => null), null);
    assert.equal(buildPalette(() => { throw new Error('no DOM'); }), null);
});

test('the updated stamp alone is not a change', () => {
    const a = { colors: { structure: '#111111' }, alert_mode: 'green_alert', updated: '1' };
    assert.ok(samePalette(a, { ...a, updated: '2' }));
    assert.ok(!samePalette(a, { ...a, alert_mode: 'red_alert' }));
    assert.ok(!samePalette(a, { ...a, colors: { structure: '#222222' } }));
    assert.ok(!samePalette(a, null));
});

/** A core with an integration, a device identity that records writes, and a theme manager. */
function fakeCore({ capabilities = ['kiosk_palette'], available = true } = {}) {
    const writes = [];
    const alertSubs = new Set();
    const core = {
        integrationService: { available, capabilities: new Set(capabilities), onReady: async () => {} },
        deviceIdentityManager: { writeDeviceData: async (data, opts) => { writes.push({ data, opts }); return true; } },
        themeManager: { resolver: null, getAlertMode: () => 'green_alert', subscribeToAlertMode: (cb) => { alertSubs.add(cb); return () => alertSubs.delete(cb); } },
    };
    globalThis.window.lcards = { ...(globalThis.window.lcards || {}), core };
    return { core, writes, alertSubs };
}

test('outside Kiosk Satellite, or without kiosk_palette, the bridge stays off', async () => {
    env = installJsdom();
    fakeCore();
    const off = new KioskSatelliteBridge();
    await off.start();
    assert.equal(off.active, false);

    globalThis.window.kioskSatellite = {};
    fakeCore({ capabilities: ['scoped_storage'] });
    const old = new KioskSatelliteBridge();
    await old.start();
    assert.equal(old.active, false);
});

test('in Kiosk Satellite it writes the palette once, replaces it, and writes again only on a change', async () => {
    env = installJsdom();
    globalThis.window.kioskSatellite = {};
    const { writes, alertSubs } = fakeCore();
    document.documentElement.style.setProperty('--lcars-orange', '#ff9900');
    const bridge = new KioskSatelliteBridge();
    await bridge.start();
    assert.equal(bridge.active, true);
    assert.equal(alertSubs.size, 1, 'follows alert mode changes');
    let colour = '#ff6753';
    bridge.resolve = () => buildPalette((s) => (s === PALETTE_SOURCES.structure ? colour : '#000000'), { alertMode: 'green_alert' });

    assert.equal(await bridge.publish(), true);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].data.palette.colors.structure, '#ff6753');
    assert.ok(writes[0].data.palette.updated);
    assert.deepEqual(writes[0].opts, { replace: true });

    assert.equal(await bridge.publish(), false, 'same colours: no write');
    colour = '#cc0000';
    assert.equal(await bridge.publish(), true);
    assert.equal(writes.length, 2);
    bridge.destroy();
    assert.equal(alertSubs.size, 0);
});

test('the real resolver path reads CSS variables from the page', async () => {
    env = installJsdom();
    globalThis.window.kioskSatellite = {};
    fakeCore();
    document.documentElement.style.setProperty('--lcars-orange', '#ff9900');
    const bridge = new KioskSatelliteBridge();
    await bridge.start();
    const palette = bridge.resolve();
    assert.equal(palette?.colors?.data2, '#ff9900');
    // A theme accent (the LCARdS Picard variants) wins over the plain orange.
    document.documentElement.style.setProperty('--lcars-ui-accent-color', '#2266ff');
    assert.equal(bridge.resolve()?.colors?.data2, '#2266ff');
    bridge.destroy();
});
