/**
 * The Connectivity tab's picture tiles (src/panels/components/connectivity-tiles.js):
 * every tile has its picture (scripts/connectivity-pictures.mjs renders them), and the
 * tiles are the overlay's display styles and the Borg scenes, in order.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { MODE_TILES, SCENE_TILES, CONNECTIVITY_PICTURES } from '../../src/panels/components/connectivity-tiles.js';
import { BORG_SCENE_PRESETS } from '../../src/core/borg/borg-scenes.js';

describe('connectivity tiles', () => {
    it('every picture exists in src/assets/images/connectivity/ (npm run connectivity:pictures)', () => {
        for (const name of CONNECTIVITY_PICTURES) {
            const path = `src/assets/images/connectivity/${name}.webp`;
            assert.ok(existsSync(path), `${path} is missing`);
            assert.ok(statSync(path).size > 5000, `${path} looks empty`);
        }
    });

    it('the style tiles are the overlay\'s three display styles', () => {
        assert.deepEqual(MODE_TILES.map((t) => t.value), ['text', 'card', 'borg']);
    });

    it('the scene tiles are the Borg scenes, in their order', () => {
        assert.deepEqual(SCENE_TILES.map((t) => t.value), [...BORG_SCENE_PRESETS]);
    });

    it('each tile has a title, a line, a picture and an icon to fall back on', () => {
        for (const t of [...MODE_TILES, ...SCENE_TILES]) {
            assert.ok(t.label && t.desc && t.picture && t.icon.startsWith('mdi:'), t.value);
            assert.ok(!t.desc.includes('\u2014'), 'no em dash');
        }
    });
});
