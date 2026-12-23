/**
 * @fileoverview The Borg assault intro's worker source and layout builder, in
 * their own lazy chunk: BorgAssaultEffect imports this when the effect starts.
 *
 * @module core/screen-effects/effects/borg-assault-sources
 */

// @ts-expect-error — Vite ?raw suffix is a build-time import; TypeScript cannot resolve relative ?raw paths
import glSource from './BorgAssaultGLWorker.js?raw';

/** @type {string} */
export const assaultWorkerSource = glSource;
export { buildBorgAssaultLayout, ASSAULT_CUBE, ASSAULT_CUT_MS, ASSAULT_PULL_MS, ASSAULT_BOLT_MS, ASSAULT_END_MS, ASSAULT_BACKDROPS } from './borg-assault-layout.js';
