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
 * (_requestFrame), 'ready' after the first drawn frame and the diag messages. A change to the
 * worker moves it on purpose; the split itself must never change the bytes.
 */
const BEFORE = '991fabc1504de19758686cec5dd392bbe7e691b3bd4ffdcdb1afb1bc3cbe00d2';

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
