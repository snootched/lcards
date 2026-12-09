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

- `anim-steps.mjs` mounts one button per registered animation preset (seed 7), pauses the
  running instances and moves them to 0, 10, 25, 50, 75, 90 and 100% of their duration, recording
  the card's DOM each time. Record before and after an anime.js upgrade or a preset change and
  compare. `chaos` and `text-scramble` do not repeat between runs; `march` and `morph` are skipped.

Counts (nodes added, renders) are deterministic and are what a CI guard should use
(`tests/browser/node-persistence.spec.js`); milliseconds are not.
