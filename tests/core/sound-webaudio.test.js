/**
 * Short sounds through Web Audio (touch plan phase 4, 2026-12-12). On the A9+ a
 * tap's sound came 406 ms after the touch through an <audio> element and 190 ms
 * through Web Audio. Card and interface sounds play from decoded buffers once the
 * context runs; until then, and for alerts, Borg and media-source sounds, the
 * element plays them.
 */
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { BufferPlayer } from '../../src/core/sound/BufferPlayer.js';
import { SoundManager } from '../../src/core/sound/SoundManager.js';

/** A fake AudioContext: records sources started and stopped. */
function fakeAudio() {
    const log = { started: /** @type {string[]} */ ([]), stopped: /** @type {string[]} */ ([]), decoded: 0, gain: 1 };
    class Ctx {
        constructor() { this.state = 'suspended'; this.destination = {}; this.baseLatency = 0.004; }
        createGain() { return { gain: { set value(v) { log.gain = v; }, get value() { return log.gain; } }, connect() {} }; }
        async resume() { this.state = 'running'; }
        async close() { this.state = 'closed'; }
        async decodeAudioData(data) { log.decoded++; return { name: new TextDecoder().decode(data) }; }
        createBufferSource() {
            const src = {
                buffer: null, onended: null,
                connect() {},
                start() { log.started.push(src.buffer.name); },
                stop() { log.stopped.push(src.buffer.name); },
            };
            return src;
        }
    }
    let fetches = 0;
    const fetchImpl = async (url) => {
        fetches++;
        if (url.includes('missing')) return { ok: false };
        return { ok: true, arrayBuffer: async () => new TextEncoder().encode(url).buffer };
    };
    return { log, deps: { createContext: () => /** @type {any} */ (new Ctx()), fetch: /** @type {any} */ (fetchImpl) }, fetches: () => fetches };
}

describe('BufferPlayer', () => {
    it('decodes a sound once, even when asked twice at the same time', async () => {
        const { log, deps } = fakeAudio();
        const p = new BufferPlayer(deps);
        const [a, b] = await Promise.all([p.load('/s/tap.mp3'), p.load('/s/tap.mp3')]);
        assert.deepEqual([a, b, log.decoded, p.has('/s/tap.mp3')], [true, true, 1, true]);
    });

    it('plays only while the context runs (after a gesture unlocks it)', async () => {
        const { log, deps } = fakeAudio();
        const p = new BufferPlayer(deps);
        await p.load('/s/tap.mp3');
        assert.equal(p.play('/s/tap.mp3', 0.5), false, 'suspended: the caller falls back');
        await p.unlock();
        assert.equal(p.play('/s/tap.mp3', 0.5), true);
        assert.deepEqual(log.started, ['/s/tap.mp3']);
        assert.equal(log.gain, 0.5);
    });

    it('a sound not decoded yet does not play', async () => {
        const { deps } = fakeAudio();
        const p = new BufferPlayer(deps);
        await p.unlock();
        assert.equal(p.play('/s/tap.mp3', 1), false);
    });

    it('one voice per sound: playing it again stops the last play; other sounds overlap', async () => {
        const { log, deps } = fakeAudio();
        const p = new BufferPlayer(deps);
        await Promise.all([p.load('/s/tick.mp3'), p.load('/s/tap.mp3')]);
        await p.unlock();
        p.play('/s/tick.mp3', 1);
        p.play('/s/tap.mp3', 1);
        p.play('/s/tick.mp3', 1);
        assert.deepEqual(log.started, ['/s/tick.mp3', '/s/tap.mp3', '/s/tick.mp3']);
        assert.deepEqual(log.stopped, ['/s/tick.mp3']);
    });

    it('a failed download is not cached: the next load tries again', async () => {
        const { deps, fetches } = fakeAudio();
        const p = new BufferPlayer(deps);
        assert.equal(await p.load('/s/missing.mp3'), false);
        assert.equal(await p.load('/s/missing.mp3'), false);
        assert.equal(fetches(), 2);
    });

    it('no Web Audio: every call is a no-op that says so', async () => {
        const p = new BufferPlayer({ createContext: () => { throw new Error('no audio'); } });
        assert.equal(await p.load('/s/tap.mp3'), false);
        await p.unlock();
        assert.equal(p.play('/s/tap.mp3', 1), false);
        assert.equal(p.getDebugInfo().state, 'failed');
    });
});

describe('SoundManager: which sounds play through Web Audio', () => {
    /** @type {any} */
    let saved;
    beforeEach(() => {
        saved = { location: globalThis.location, Audio: globalThis.Audio };
        /** @type {any} */ (globalThis).location = new URL('http://ha.local:8123/lovelace/0');
        /** @type {any} */ (globalThis).Audio = class {
            constructor(url) { this.src = url; this.volume = 1; this.currentTime = 0; Audio.played ??= []; this.play = async () => { Audio.played.push(url); }; }
        };
        const Audio = /** @type {any} */ (globalThis).Audio;
        Audio.played = [];
    });
    afterEach(() => {
        Object.assign(globalThis, saved);
    });

    /** A manager with a running, injected player and fixed asset URLs. */
    async function manager(mapping) {
        const fake = fakeAudio();
        const sm = new SoundManager();
        const player = new BufferPlayer(fake.deps);
        await player.unlock();
        /** @type {any} */ (sm)._bufferPlayer = player;
        /** @type {any} */ (sm)._resolveEventAsset = (event) => mapping[event] ?? null;
        /** @type {any} */ (sm)._assetUrl = (key) => (key.startsWith('/') || key.startsWith('http') ? key : `/lcards/sounds/${key}.mp3`);
        /** @type {any} */ (sm)._getVolume = () => 0.7;
        /** @type {any} */ (sm)._warmInteractionSounds = () => {};
        return { sm, player, log: fake.log, played: () => /** @type {any} */ (globalThis).Audio.played };
    }

    it('a card sound: the element plays it the first time, the decoded buffer after that', async () => {
        const { sm, player, log, played } = await manager({ card_tap: 'tap' });
        sm.play('card_tap');
        assert.deepEqual(played(), ['/lcards/sounds/tap.mp3'], 'not decoded yet: the element');
        await player.load('/lcards/sounds/tap.mp3');
        sm.play('card_tap');
        assert.deepEqual(log.started, ['/lcards/sounds/tap.mp3']);
        assert.equal(played().length, 1, 'no element the second time');
        assert.equal(log.gain, 0.7, 'the volume setting');
    });

    it('interface sounds too; alerts and Borg stay on the element', async () => {
        const { sm, player, log, played } = await manager({ nav_page: 'nav', alert_red: 'red', borg_assimilate: 'borg' });
        await Promise.all(['nav', 'red', 'borg'].map((k) => player.load(`/lcards/sounds/${k}.mp3`)));
        sm.play('nav_page');
        sm.play('alert_red');
        sm.play('borg_assimilate');
        assert.deepEqual(log.started, ['/lcards/sounds/nav.mp3']);
        assert.deepEqual(played(), ['/lcards/sounds/red.mp3', '/lcards/sounds/borg.mp3']);
    });

    it('a sound on another server stays on the element (no cross-origin fetch)', async () => {
        const { sm, log, played } = await manager({ card_tap: 'https://sounds.example.com/beep.mp3' });
        sm.play('card_tap');
        await new Promise((r) => setTimeout(r, 10));
        sm.play('card_tap');
        assert.deepEqual(log.started, []);
        assert.equal(played().length, 2);
    });

    it('a /local/ sound of the user plays through Web Audio', async () => {
        const { sm, player, log } = await manager({ card_tap: '/local/sounds/beep.mp3' });
        await player.load('/local/sounds/beep.mp3');
        sm.play('card_tap');
        assert.deepEqual(log.started, ['/local/sounds/beep.mp3']);
    });

    it('the switch: localStorage lcards-sound-engine = element keeps every sound on elements', () => {
        const saved = globalThis.localStorage;
        /** @type {any} */ (globalThis).localStorage = { getItem: (k) => (k === 'lcards-sound-engine' ? 'element' : null) };
        try {
            const sm = new SoundManager();
            assert.equal(/** @type {any} */ (sm)._shortPlayer(), null);
            assert.equal(sm.getDebugInfo().webAudio, 'off');
        } finally {
            /** @type {any} */ (globalThis).localStorage = saved;
        }
    });

    it('the switch in the address: ?lcards_sound=element, read when the manager starts', () => {
        /** @type {any} */ (globalThis).location = new URL('http://ha.local:8123/lovelace/0?lcards_sound=element');
        const sm = new SoundManager();
        // Home Assistant rewrites the address afterwards: the switch holds
        /** @type {any} */ (globalThis).location = new URL('http://ha.local:8123/lovelace/0');
        assert.equal(/** @type {any} */ (sm)._shortPlayer(), null);
    });

    it('warming decodes the interaction sounds for Web Audio instead of making elements', async () => {
        const { sm, player } = await manager({ card_tap: 'tap', card_hold: 'hold', toggle_on: 'on' });
        sm.preloadSource = async () => { throw new Error('no element preload expected'); };
        delete /** @type {any} */ (sm)._warmInteractionSounds;
        sm.play('card_tap');
        await new Promise((r) => setTimeout(r, 700));
        assert.deepEqual(['tap', 'hold', 'on'].map((k) => player.has(`/lcards/sounds/${k}.mp3`)), [true, true, true]);
    });
});
