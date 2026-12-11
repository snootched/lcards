# Update-path benchmarks (local, by hand)

Scripts from the 2026-12-09 performance review. They mount real cards in the Layer A
harness (`tests/browser/www/harness.html`, fake hass) against the built bundle, so run
`npm run build` first. They are not part of `npm test` or CI: times depend on the machine.

```bash
export CHROMIUM_PATH=/usr/bin/chromium        # or google-chrome
node tests/perf/bench.mjs . 1,6 7             # trace breakdown at 1x and 6x CPU throttle, 7 runs each
node tests/perf/profile.mjs .                 # CPU profile of the 30-card burst, alert mode and idle hass traffic
node tests/perf/profile-families.mjs .        # CPU profile of data grid, select menu, chart and MSD
node tests/perf/equiv.mjs .                   # the button family's DOM with morphMarkup() on and off
LC_QUERY='?lcards_morph=0' node tests/perf/bench.mjs . 6 7   # the same bench through unsafeHTML()
LC_ONLY=anim node tests/perf/bench.mjs . 6 5  # only the running-animation scenarios
node tests/perf/anim-steps.mjs . before.json  # every animation preset at fixed points of its duration
node tests/perf/profile-open.mjs [dashboard/view] [rate] [runs]  # opening a view on the dev Home Assistant
node tests/perf/equiv-ab.mjs <beforeRepoDir> [afterRepoDir] [filter]  # pictures of every fixture, step by step, on two builds
node tests/perf/anim-steps.mjs . --compare before.json after.json
```

- `bench.mjs` reports main-thread milliseconds per scenario (scripting, Parse HTML, style,
  layout, paint), the longest task, nodes added and renders. The dashboard is 20 buttons,
  5 elbows and 5 sliders on 20 lights and 3 numbers. Results: `results-<rates>.json`.
- `profile.mjs` and `profile-families.mjs` print inclusive and self time per function, mapped
  through the build's source maps.
- `equiv.mjs` drives every button, elbow and select menu fixture through state changes, both
  alert modes, a hover and a resize, and compares the serialized shadow DOM between the two
  render paths. Fixtures with a running animation differ by timing only.

- `equiv-ab.mjs` is the regression net for changes to the render and lifecycle paths: it drives
  every fixture through entity states, both alert modes, a hover (and a state change while
  hovering), a resize and a detach and re-attach on two builds and compares the card's picture
  at each step. `<beforeRepoDir>` is a `git worktree` of the last commit with the bundle built
  from it copied into its `custom_components/lcards/`. Run it once with the same bundle on both
  sides first: fixtures with looping animations, live charts and value tweens differ by timing,
  and that list is the noise floor to read the real run against.

- `anim-steps.mjs` mounts one button per registered animation preset (seed 7), pauses the
  running instances and moves them to 0, 10, 25, 50, 75, 90 and 100% of their duration, recording
  the card's DOM each time. Record before and after an anime.js upgrade or a preset change and
  compare. `chaos` and `text-scramble` do not repeat between runs; `march` and `morph` are skipped.

## On a tablet

Chrome on an Android tablet, over adb (no CPU throttling on a device, so rate 1):

```bash
adb forward tcp:9222 localabstract:chrome_devtools_remote   # Chrome open on the tablet
adb reverse tcp:4871 tcp:4871                               # the tablet reaches this machine's harness
LC_CDP=http://localhost:9222 LC_OUT=a9plus-chrome-<label> node tests/perf/bench.mjs <repoDir> 1 7
```

`<repoDir>` is the checkout whose harness and built bundle are served: a worktree of the
last release (built with `npm run build:integration`) for "before", this repo for "after".
The results record the device's user agent.

Under Kiosk Satellite (no remote debugging) the tablet lab measures a burst on the real dev
Home Assistant: `npm run lab:tablet -- --host ks --only burst --tag <label>` (the lab
dashboard's `perf` view; the longest long task and frame gap per round go to
`tmp/tablet-lab/burst.jsonl`). `--only home` measures a typical dashboard instead: it opens
the gallery's Bridge dashboard from the demo board (`npm run demo:push` first) and plays a
scripted minute of household activity (readings, a light, a scene, a dimmer drag); opening
the view (cards created), the minute, and coming back to it from another view of the same
dashboard (cards connected again) are recorded separately in `tmp/tablet-lab/home.jsonl`, with the
card count (drop a session whose count is 0: the view had not rendered yet). The dev Home Assistant serves whatever is in
`custom_components/lcards/`: copy a release build there for "before", then `npm run build`,
and clear Kiosk Satellite's web cache after each swap. `--ks-host <ip>` reaches another tablet
with the same Remote Admin password (plain HTTP); the lab refuses a tablet whose Home Assistant
URL is not this machine's dev Home Assistant. Kiosk Satellite brings itself back to the front, so
stop it (`am force-stop`) while the Chrome bench runs on the same tablet, and start it again after.
`bench.mjs` refuses to start while port 4871 is taken: a server left by a crashed run would serve
its own checkout's bundle. Each result records the measured version in `meta.lcards`.

Counts (nodes added, renders) are deterministic and are what a CI guard should use
(`tests/browser/node-persistence.spec.js`); milliseconds are not.
