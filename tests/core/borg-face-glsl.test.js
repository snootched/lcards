/**
 * The Borg face GLSL is shared between the screen effect's WebGL worker and
 * the astrometrics cube (E8). The worker, assembled from its file and the
 * shared block, must stay byte-identical to the worker before the split.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { withBorgFace, BORG_FACE_GLSL } from '../../src/core/screen-effects/effects/borg-face-glsl.js';

/**
 * sha256 of the assembled worker: first pinned at 568855c1 (before the face GLSL
 * moved out, 968865cc...); moved 2026-11-29 for the K4 frame watchdog
 * (_requestFrame), 'ready' after the first drawn frame and the diag messages; moved
 * 2026-12-14 for `cubeStyle: model` (the darkening without a cube, the 'cube' message,
 * `cube` in the diag messages); moved 2026-12-23 for the detailed cube's pose (a vertical
 * edge toward the screen, seen from a little below, as the model's 'loom'). A change to the
 * worker moves it on purpose; the split itself must never change the bytes.
 */
const BEFORE = '12e27c278e7ea9b007c4e318dd7cdff8245148801e16fd8524f30e1fc962a3ca';

test('the assembled Borg worker is byte-identical to the worker before the split', () => {
  const src = readFileSync(new URL('../../src/core/screen-effects/effects/BorgAssimilationGLWorker.js', import.meta.url), 'utf8');
  const assembled = withBorgFace(src);
  assert.equal(createHash('sha256').update(assembled).digest('hex'), BEFORE);
  assert.ok(!src.includes('float reliefDepth('), 'the worker file no longer carries its own copy');
});

test('the shared block has the face functions the cube uses', () => {
  for (const fn of ['float boxHit(', 'float reliefDepth(', 'int outsideAxis(', 'float lattice(', 'vec4 greebleLayer(', 'const float DEPTH']) {
    assert.ok(BORG_FACE_GLSL.includes(fn), fn);
  }
});
