/**
 * 2026-12-11 review: a sound was downloaded on its first play, so the first tap,
 * hold or toggle of each kind beeped late. Once any sound has played, the other
 * interaction sounds are downloaded while the page is idle.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundManager } from '../../src/core/sound/SoundManager.js';

/** A SoundManager whose resolution, playback and downloads are recorded, not done. */
function manager(mapping) {
    const sm = new SoundManager();
    /** @type {string[]} */
    const preloaded = [];
    /** @type {any} */ (sm)._resolveEventAsset = (event) => mapping[event] ?? null;
    /** @type {any} */ (sm)._playAsset = (key) => { sm._audioCache.set(key, /** @type {any} */ ({})); };
    sm.preloadSource = async (key) => { preloaded.push(key); return true; };
    return { sm, preloaded };
}
const idle = () => new Promise((resolve) => setTimeout(resolve, 700));

describe('SoundManager: interaction sounds are downloaded after the first play', () => {
    it('downloads the other mapped interaction sounds, not the one just played or silent ones', async () => {
        const { sm, preloaded } = manager({ card_tap: 'tap', card_hold: 'hold', toggle_on: 'on', toggle_off: null, slider_change: 'tick', alert_red: 'red' });
        sm.play('card_tap');
        await idle();
        // slider_change plays on the first drag tick, so it is warmed too
        assert.deepEqual(preloaded.sort(), ['hold', 'on', 'tick']);
    });

    it('downloads nothing while no sound plays (sounds off)', async () => {
        const { sm, preloaded } = manager({});
        sm.play('card_tap');
        await idle();
        assert.deepEqual(preloaded, []);
    });

    it('looks again only after the interval', async () => {
        const { sm, preloaded } = manager({ card_tap: 'tap', card_hold: 'hold' });
        sm.play('card_tap');
        sm.play('card_tap');
        await idle();
        assert.deepEqual(preloaded, ['hold']);
    });
});
