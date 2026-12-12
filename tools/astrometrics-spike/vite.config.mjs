// E1 spike only (throwaway): serves the experiment pages and lets them import
// the real src/ modules (the grid shader, the surface model, anime.js).
//   npx vite --config tools/astrometrics-spike/vite.config.mjs
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  root: here,
  server: { port: 4890, host: true, fs: { allow: [resolve(here, '../..')] } },
  define: { __LCARDS_VERSION__: '"spike"', __LCARDS_BUILD_DATE__: '"spike"' },
  // one three.js instance for the core and examples/jsm imports
  optimizeDeps: { exclude: ['three'] },
  logLevel: 'warn'
});
