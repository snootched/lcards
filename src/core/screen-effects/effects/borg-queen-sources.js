/**
 * @fileoverview The Borg Queen intro's worker source and layout builder, in
 * their own lazy chunk: BorgQueenEffect imports this when the effect starts.
 *
 * @module core/screen-effects/effects/borg-queen-sources
 */

// @ts-expect-error — Vite ?raw suffix is a build-time import; TypeScript cannot resolve relative ?raw paths
import glSource from './BorgQueenGLWorker.js?raw';

/** @type {string} */
export const queenWorkerSource = glSource;
export { buildBorgQueenLayout, QUEEN_STAGE, queenDockDepth, queenSocketOffset, QUEEN_DESCEND_MS, QUEEN_DOOR_MS } from './borg-queen-layout.js';
