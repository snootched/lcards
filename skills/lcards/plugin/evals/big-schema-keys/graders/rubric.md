---
type: llm
---

PASS if the YAML uses `background_animation` as a list with `preset: starfield`, puts a rule under `rules:` with `when` (entity `sensor.cpu_temperature`, `above: 80`) and `apply.overlays` naming the button by its `id` (so the button has an `id`), and reports that the checker passed.
FAIL if it invents keys (for example `animation: starfield`, `background: starfield`, `condition:` instead of `when:`), or targets the rule at nothing.
