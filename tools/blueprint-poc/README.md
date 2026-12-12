# Blueprint Generator POC (raster photo → LCARS-style SVG)

**Status: explored and rejected as infeasible, 2026-07-16.** Kept for reference in case a fundamentally different technique makes this worth revisiting. See `../svg-enhancer-poc/` for the direction that replaced it.

## Goal

Take a raster photo/render of a ship exterior and algorithmically generate an original LCARS-style vector blueprint — a clean closed outer hull line, plus some internal surface detail (panel seams, greebles) at a tunable level — for use as an MSD `base_svg`.

## Architecture

Two independent stages, both operating on the same downscaled source `ImageData`:

1. **Outer hull** (`buildSilhouetteMask` in `poc.js`): sample the four image corners as "background color," build a foreground mask by color distance, blur the mask and re-threshold at 0.5 (kills pixel-level jaggedness), then keep only the *largest connected component* (guarantees exactly one closed contour, discards unrelated objects/artifacts elsewhere in frame). This stage worked reliably on every real test image, including full uncropped multi-ship composite frames — the connected-component step auto-selected the right silhouette with no manual cropping.
2. **Internal detail** (`detectInternalDetail`): Sobel edge-detection restricted to inside the hull mask, at a tunable gradient-magnitude threshold. Then `filterSmallComponents` discards any connected blob below a minimum pixel count before tracing — added after the first real-image test showed **254 raw connected blobs, only 45-65 of which were larger than noise-size** at a reasonable detail threshold. This was a real, measurable improvement, not just cosmetic.

Both stages trace through `vendor/vectortracer-init.js` → `BinaryImageConverter` (see below).

## Key technical findings

- **`vectortracer` (npm) is a wasm-pack "bundler target" build** — its own `vectortracer.js` does `import * as wasm from "./vectortracer_bg.wasm"`, a static import only a bundler with WASM-plugin support understands, not plain browsers. `vendor/vectortracer-init.js` is a hand-rolled replacement: fetches the raw `.wasm`, instantiates it manually (imports module name confirmed via Node's `WebAssembly.Module.imports()` — one module, `"./vectortracer_bg.js"`, satisfied by that file's own exports), wires it into the same `vectortracer_bg.js` glue the real build would use.
- **Only `BinaryImageConverter` ships**, despite the package's own README implying a `ColorImageConverter` exists — it isn't in the compiled output. Turned out not to matter: LCARS blueprints are monochrome linework anyway; color/state-reactivity was always meant to go through MSD shape overlays, not the tracer.
- **The WASM binary is small** — 126KB, not the "several hundred KB" originally estimated.
- **Root cause of "squiggly" output**: raw per-pixel edge detection on a real photo faithfully reproduces photographic noise (paint texture, compression artifacts, subtle shading) as jagged boundary wobble. This is upstream of any tracer smoothing parameter — fixing it required cleaning the *raster* input (segmentation + blur + connected-components for the hull; connected-component size filtering for detail), not tuning `cornerThreshold`/`filterSpeckle`/`pathPrecision` harder.

## Verdict

Outer hull: solid, reusable technique, works on any reasonably-plain-background photo/render. Internal detail: even after the noise-filtering improvement, the user's judgment (testing against two real Star Trek ship renders) was that it still requires too much hand-editing to be worth it as an automated feature — plain edge detection has no way to distinguish "deliberate design line" from "surface noise that happens to form a small loop." That's a ceiling of the technique itself.

## What might revive this

Not a tuning problem — would need a genuinely different technique for the internal-detail half specifically:
- An ML-based line-art/edge-aware model instead of Sobel gradient thresholding.
- Leaning fully into **`../svg-enhancer-poc/`** instead: start from already-clean vector art (existing MSD SVGs) and only *add* structure (anchors, shield-bubble, candidate overlay regions) rather than trying to extract detail from a noisy photo in the first place.

## Running it

```bash
cd /home/jweyermars/code/lcards
npx serve tools/blueprint-poc
# open the printed localhost URL - ES modules require http(s), not file://
```

`vectortracer` was removed from `package.json` after this was shelved; if reviving this, `npm install --save-dev vectortracer` again (or vendor a fresh `wasm-pack build --target web` of visioncortex/vtracer directly — see the Phase 0 discussion in the original plan for why the "web" target avoids needing the custom loader).
