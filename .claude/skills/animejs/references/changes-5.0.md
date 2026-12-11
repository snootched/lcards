# anime.js 5.0: what changed since 4.5

Written by LCARdS (not vendored) on 2026-12-09, from the upstream release notes (https://github.com/juliangarnier/anime/releases/tag/v5.0.0, 2026-12-01) and the changelog (https://animejs.com/changelog, 5.0.1 2026-12-08), checked against the LCARdS code and its tests on the upgrade. The API keeps the v4 shape (`animate()`, `createTimeline()`, `ease` without the `ease` prefix); everything the rest of this skill says about v4 still holds unless this page says otherwise. Ground truth stays `node_modules/animejs/dist/modules/**/*.d.ts`.

## Breaking (5.0.0)

| Change | Before (4.5) | Now | LCARdS impact |
|---|---|---|---|
| Read-only times | `duration`, `iterationDuration`, `deltaTime`, spring `settlingDuration`, draggable `velocity` writable | Read-only; change a length with `stretch()` | No LCARdS code writes them. |
| `computeDeltaTime()` | Exported | Removed; read `deltaTime` | Not used. |
| `currentTime` | Fractional ms | Whole ms (`seek(33.3)` reads `33`); `seek()`/`stretch()` times rounded to 7 decimals | Carry-over replay and stagger seek: a millisecond does not matter. The astrometrics camera rig seeks its own fly tween by elapsed time: unaffected. |
| A new animation replaces | Same-property animations already running | Also ones scheduled to start later (`animate(el,{x:200,delay:200}); animate(el,{x:300})` ends at 300) | A later trigger on the same property wins even over a delayed earlier one. Browser suite unchanged. |
| Stagger range `start` | `stagger([200, 800], { start: 100 })` 100 to 700 | 300 to 900 (`start` adds to the first value) | LCARdS passes no `start` with a range (`lcards-anim-helpers.js`). |
| String eases | `'steps(5)'` etc. warned and played linear | Play linear without a warning | LCARdS parses these strings itself (`resolveEasing()`). |
| `irregular()` | Random step sizes | Each step a random speed around a constant pace; `randomness` above 1 gives more slow steps | Only the user-selectable `irregular` ease. |
| Function-based `delay` | Ran after `to` | Runs before `to`, `from`, `ease`, `duration` of the same property | Presets' delay functions read only the index. |
| `.then()` | Resolved `undefined`; never settled on a throw | Resolves with the callback's result, waits for a returned promise, rejects on a throw | LCARdS's two `.then()` calls in `core/animation` are `Promise.resolve().then()`, not anime.js. |
| Transforms | Key order decided between `transform` and `x`/`rotate` | `x`, `rotate`... always win over `transform`; `transform` is written after other styles | No preset mixes `transform` with transform shorthands. The style attribute's declaration order changed (not visible). |
| `utils.get()` colours | `#ff0000` | `rgba(255,0,0,1)`; keyword colours read computed | LCARdS does not call `utils.get()`; user code on `window.lcards.anim.utils` sees the new format. |
| `muted` | A target property name | A parameter (see below) | No target has a `muted` property. The `custom` preset passes the user's `animejs:` block straight through, so `muted: true` there mutes that animation. |
| three.js adapter | `scale`/`opacity` above 0 showed a hidden mesh | Shows it only if a 0 had hidden it (`mesh.visible = false` stays hidden) | LCARdS scenes do not animate meshes with anime.js; the adapter is registered for user animations (`scene-helpers.js`). |
| Timelines | Children took properties at their position | At their start (after `delay`); `from` values apply when added; `svg.morphTo()` and `scrambleText()` in a delayed child start from the state at the end of the delay | Timeline presets passed unchanged. Text scramble presets show different random characters at time 0 (expected). |

## New API worth using (5.0.0)

| API | What it does | LCARdS use |
|---|---|---|
| `muted` (animation, timeline, timer, per property) | Keeps timing, callbacks off, values not written | Not used: reduced motion keeps its own rule (finite animations jump to their end, loops revert, `essential_motion` plays). |
| `.revert(false)` | Cancel and restore original values without seeking to the start | Planned: finished animations restoring their values now that card nodes persist (reports/perf-animejs5). |
| `spring({...}).stretch(ms)`, `minSettlingDuration` | A spring that settles in a given time | Candidate for `physics-spring` in sequences. |
| `irregular(steps, randomness, seed)` | Reproducible irregular steps | Candidate: pass the preset `seed`. |
| oklab / oklch / `color()` animation | Colour tweens in those spaces (clipped to sRGB) | Candidate: opt-in for `color-shift`, `cascade-color`. |
| `utils.parseColor()` | Hex, `rgb()`, `hsl()`, `oklab()`, `oklch()`, `color()` to `[r, g, b, a]`; named colours return black | Not used: `color-syntax.js` stays the one parser. |
| `version` export | The anime.js version string | `window.lcards.anim.version`. |
| `engine.update(time)`, `utils.random({...})`, `utils.createSeededRandom({...})` | Own main loop; option objects | Not used. |

## 5.0.1 fixes that touch LCARdS

- `utils.set()` applied relative values twice (`'+=2'` added 4) and threw on object-form values: fixed.
- three.js `InstancedMesh` instances lagging a frame and stale raycasts: fixed (user animations on astrometrics objects only).
