/**
 * The Borg intro's scenes (borg-scenes.js): the scene key or preset picks the
 * canvas effect, the manager plays it with the right defaults, and the
 * connection overlay's warm-up loads what the scene needs for an offline intro.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BORG_SCENES, BORG_SCENE_PRESETS, borgScenePreset, borgSceneModels } from '../../src/core/borg/borg-scenes.js';
import { collectOverlayNeeds } from '../../src/core/services/connection-overlay-warmup.js';

// The manager skips the intro where it cannot draw (borgIntroSupported): give node the two things it checks
globalThis.HTMLCanvasElement ??= /** @type {any} */ (class {});
/** @type {any} */ (globalThis.HTMLCanvasElement.prototype).transferControlToOffscreen ??= () => ({});
globalThis.Worker ??= /** @type {any} */ (class {});

describe('borgScenePreset', () => {
    it('maps a scene key or its preset name, in any case', () => {
        assert.equal(borgScenePreset('assault'), 'borg-assault');
        assert.equal(borgScenePreset('Queen'), 'borg-queen');
        assert.equal(borgScenePreset('tendrils'), 'borg-assimilation');
        assert.equal(borgScenePreset('borg-assault'), 'borg-assault');
        assert.equal(borgScenePreset(' borg-queen '), 'borg-queen');
    });

    it('plays the tendrils for anything else (another preset, nothing, a number)', () => {
        for (const v of [undefined, null, '', 'glitch', 'toString', 7, {}]) assert.equal(borgScenePreset(v), 'borg-assimilation');
    });

    it('lists the presets with the default first', () => {
        assert.deepEqual([...BORG_SCENE_PRESETS], ['borg-assimilation', 'borg-assault', 'borg-queen']);
        assert.equal(BORG_SCENES.tendrils, BORG_SCENE_PRESETS[0]);
    });
});

describe('borgSceneModels', () => {
    it('tendrils: a model only with cubeStyle: model', () => {
        assert.deepEqual(borgSceneModels({}), []);
        assert.deepEqual(borgSceneModels({ cubeStyle: 'model' }), ['builtin:borg_cube']);
        assert.deepEqual(borgSceneModels({ cubeStyle: 'model', cube: false }), []);
    });

    it('assault: always its model, the cube unless src says otherwise', () => {
        assert.deepEqual(borgSceneModels({ scene: 'assault' }), ['builtin:borg_cube']);
        assert.deepEqual(borgSceneModels({ preset: 'borg-assault', src: ' builtin:borg_sphere ' }), ['builtin:borg_sphere']);
    });

    it('queen: the Queen, and Locutus unless he is turned off', () => {
        assert.deepEqual(borgSceneModels({ scene: 'queen' }), ['builtin:borg_queen', 'builtin:borg_locutus']);
        assert.deepEqual(borgSceneModels({ preset: 'borg-queen', locutus: false }), ['builtin:borg_queen']);
    });
});

describe('BorgAssimilationManager plays the scene', () => {
    /** @param {Record<string, any>} [intro] */
    async function play(intro) {
        const applied = [];
        const sem = {
            apply: (preset, params) => applied.push({ preset, params }),
            applySlot: () => {}, clearSlot: () => {}, clear: () => {},
            portal: { querySelector: () => null },
        };
        /** @type {any} */ (globalThis).window.lcards = { core: { screenEffectManager: sem, soundManager: { play() {}, playSource() {} } } };
        const { BorgAssimilationManager } = await import('../../src/core/borg/BorgAssimilationManager.js');
        const bam = new BorgAssimilationManager();
        await bam.assimilate({ fontSwap: false, duration: 20, sound: 'none', persistentLayers: {}, ...(intro ? { intro } : {}) });
        await bam.deassimilate({ withOutro: false, sound: 'none' });
        assert.equal(applied.length, 1);
        return applied[0];
    }

    it('no scene: the tendrils with their defaults', async () => {
        const { preset, params } = await play();
        assert.equal(preset, 'borg-assimilation');
        assert.equal(params.siteCount, 8);
        assert.ok(params.color && params.glowColor);
    });

    it('scene: assault plays borg-assault with the two colours and the caller\'s settings, no tendril settings', async () => {
        const { preset, params } = await play({ canvas: { scene: 'assault', attack: 'blast' } });
        assert.equal(preset, 'borg-assault');
        assert.equal(params.attack, 'blast');
        assert.ok(params.color && params.glowColor, 'the Borg colours');
        assert.ok(!('siteCount' in params) && !('scene' in params) && !('preset' in params));
    });

    it('preset: borg-queen (what the connection overlay stores) plays the Queen', async () => {
        const { preset, params } = await play({ canvas: { preset: 'borg-queen', locutus: false } });
        assert.equal(preset, 'borg-queen');
        assert.equal(params.locutus, false);
    });

    it('another preset on the canvas is ignored: the tendrils play', async () => {
        const { preset } = await play({ canvas: { preset: 'glitch' } });
        assert.equal(preset, 'borg-assimilation');
    });
});

describe('connection overlay warm-up for a scene', () => {
    const config = (/** @type {Record<string, any>} */ canvas) => ({ enabled: true, message: { mode: 'borg', borgLayers: { canvas } } });

    it('assault: its effect, the tendrils it falls back to, and the cube model', () => {
        const needs = collectOverlayNeeds(config({ preset: 'borg-assault' }));
        assert.ok(needs.presets.includes('borg-assault') && needs.presets.includes('borg-assimilation'));
        assert.deepEqual(needs.models, ['builtin:borg_cube']);
    });

    it('queen: its effect and both models', () => {
        const needs = collectOverlayNeeds(config({ preset: 'borg-queen' }));
        assert.ok(needs.presets.includes('borg-queen'));
        assert.deepEqual(needs.models.sort(), ['builtin:borg_locutus', 'builtin:borg_queen']);
    });
});
