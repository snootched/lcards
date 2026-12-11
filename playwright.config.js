import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests (Layers A and B) against the built bundle in custom_components/lcards/.
 * Run `npm run build` first. Uses the system Chromium; no browser download.
 *
 *   npm run test:browser   component tests (tests/browser/*.spec.js except visual)
 *   npm run test:visual    screenshot baselines (local only; --update-snapshots to refresh)
 */
const PORT = Number(process.env.LCARDS_TEST_PORT ?? 4870);

// Playwright checks WebKit's libraries against Ubuntu's package list before a launch
// and refuses on other distributions, where scripts/setup-webkit-libs.sh supplies
// them. CI (Ubuntu, --with-deps) keeps the check.
if (!process.env.CI) process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS ??= '1';

export default defineConfig({
    testDir: 'tests/browser',
    timeout: 30_000,
    fullyParallel: true,
    // CI runners are slower than a laptop: a test that fails once and then passes is
    // reported as flaky instead of failing the run. Locally a failure is a failure.
    retries: process.env.CI ? 2 : 0,
    reporter: process.env.CI ? 'line' : 'list',
    use: {
        baseURL: `http://127.0.0.1:${PORT}`,
        viewport: { width: 800, height: 600 },
        // System Chromium locally (no download); CI installs Playwright's own build.
        launchOptions: { executablePath: process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined) },
    },
    webServer: {
        command: `node tests/browser/serve.mjs ${PORT}`,
        url: `http://127.0.0.1:${PORT}/harness.html`,
        reuseExistingServer: !process.env.CI,
    },
    projects: [
        { name: 'component', testIgnore: /visual\.spec\.js/ },
        {
            // Safari / iOS / the Companion app's WKWebView engine (#435). Playwright's WebKit
            // build, not Safari itself: same engine, Linux port. Runs the tests tagged
            // @webkit; `npm run test:webkit:all` runs every component test on it.
            // launchOptions reset: the shared executablePath is the system Chromium.
            // On a Linux that is not Ubuntu or Debian: npm run test:webkit:setup once.
            name: 'webkit',
            testIgnore: /visual\.spec\.js/,
            grep: process.env.LCARDS_WEBKIT_ALL ? undefined : /@webkit/,
            use: {
                ...devices['iPad (gen 7) landscape'],
                viewport: { width: 800, height: 600 },
                launchOptions: {},
            },
        },
        {
            name: 'visual',
            testMatch: /visual\.spec\.js/,
            // An absolute pixel budget: a ratio (e.g. 1%) let a whole missing label (~0.7% of a
            // button) pass. threshold is the per-pixel colour tolerance (anti-aliasing).
            expect: { toHaveScreenshot: { maxDiffPixels: 40, threshold: 0.2, animations: 'disabled' } },
        },
    ],
});
