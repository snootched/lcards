# E1 astrometrics spike (throwaway)

Prototype for `reports/astrometrics-design.md`. Not shipped, not built, not tested by CI.

    npx vite --config tools/astrometrics-spike/vite.config.mjs   # http://localhost:4890/scene.html
    node tools/astrometrics-spike/measure.mjs scene "bench=1&spin=0"
    GPU_ARGS="--ignore-gpu-blocklist --enable-gpu --use-angle=vulkan --enable-features=Vulkan" node tools/astrometrics-spike/measure.mjs scene "bench=1&spin=0"

Pages: `astro.html` (E2a: the real runtime, `src/core/astrometrics/`, on the three references in
`tests/core/fixtures/astro-references.yaml`; `?ref=galaxy|sector|sky`, `view=`, `t=`), `grid.html` (mesh vs analytic grid diff), `scene.html` (full scene, HUD; keys in scene.js),
`sky.html` (sun/moon dome), `scale.html` (E10: true scale with nested frames, floating origin and depth slices; `?mode=naive|rtc|nested|logdepth`; `scale-measure.mjs` measures it; the faked dive is `astro.html?ref=fakedive`). `sky-check.mjs | python sky-check.py` compares the sky model with PyEphem.
