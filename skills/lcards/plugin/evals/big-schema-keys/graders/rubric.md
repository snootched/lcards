---
type: llm
focus: { source: file, path: desk.yaml }
---

PASS if the YAML uses `background_animation` as a list with `preset: starfield`, puts a rule under `rules:` with `when` (entity `sensor.cpu_temperature`, `above: 80`) and `apply.overlays` naming the button by its `id` (so the button has an `id`). Judge the file alone: whether the checker ran is graded separately.
FAIL if it invents keys anywhere in the file (for example `animation: starfield`, `background: starfield`, `condition:` instead of `when:`), or targets the rule at nothing.
