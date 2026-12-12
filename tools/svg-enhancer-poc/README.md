# MSD SVG Enhancer POC (existing SVG → anchors + shield-bubble)

**Status: prototyped and validated 2026-07-16, promising — not yet productionized.** Pivot from `../blueprint-poc/` after that direction was rejected: instead of extracting a blueprint from a noisy raster photo, *add* MSD-ready structure to an SVG that's already clean vector art. No noise to fight, so results are dramatically better.

## Goal

Given an existing MSD `base_svg` (e.g. `src/assets/msd/ncc-1701-a-new.svg`), automatically:
1. Detect candidate **anchors** at structurally meaningful landmark points (bow, stern, port/starboard nacelle tips, hull center), emitted as `<circle id>`/`<text id>` elements matching the exact convention `src/utils/lcards-anchor-helpers.js` already scans for.
2. Generate an invisible **"shield bubble"** path — the hull silhouette offset outward by a tunable margin — as a plain-`id` `<path>`, directly usable as an animation target (per the plain-id-only convention established for the earlier blueprint-generator plan) without any pipeline changes.
3. Splice both into the original SVG text and offer it as a download.

No raster tracer, no WASM dependency — pure canvas + geometry.

## Architecture (`poc.js`)

1. Rasterize the source SVG onto a canvas pre-filled with solid black (`buildMask`) — since we control the backdrop exactly, foreground detection is a trivial brightness threshold, not the color-distance/background-sampling dance the raster-photo POC needed.
2. **Anchor detection** (`detectAnchors`): for every column `x`, find contiguous vertical runs of foreground pixels (`columnRuns`). The two x-extremities are bow/stern candidates. Any x-range where a column splits into **2+ separate runs** is a "twin structure" (e.g. nacelles either side of a gap) — the outermost such column's two runs give the nacelle-tip anchors. Centroid gives a hull-center candidate. Near-duplicate anchors (e.g. a stern extremity that coincides exactly with a nacelle tip, common on designs where the nacelles are the aft-most structure) are merged.
3. **Shield bubble** (`dilate` + `traceBoundary`): binary-dilate the hull mask by a tunable radius, then trace its outer boundary via Moore-neighbor contour following (simpler to implement than marching squares; produces a slightly blocky polygon, which is fine since this path is invisible). `simplifyPolyline` does cheap distance-based point decimation.
4. Both are converted back from raster pixel coordinates to the SVG's own `viewBox` coordinate space and spliced in before `</svg>`.

## Validation

Tested against `src/assets/msd/ncc-1701-a-new.svg` (a real production asset — single compound path, `fill-rule="evenodd"`, no existing anchors). Cross-checked anchor placement against `ncc-1701-a-orig.svg`, an earlier hand-annotated revision of the same ship that already has real human-placed anchors (`warp_core`, `port_nacelle`, `starboard_nacelle`, `shuttlebay`, `bridge`, `saucer_1`) — useful ground truth for what kind of landmarks a human considers meaningful, even though the two files' path geometry isn't pixel-identical.

**Results** (see the gallery link in the conversation, or re-run locally):
- Bow and both nacelle-tip anchors landed exactly where a human would put them.
- Shield-bubble boundary is a clean, uniform-margin halo around the entire silhouette (including correctly wrapping both nacelles) — visually excellent, no manual cleanup implied.
- `hull_center` (area-weighted centroid) is biased toward the saucer side vs. where the human placed `warp_core` (geometric bounding-box center) — the saucer's larger pixel area pulls the centroid off the ship's structural midline. **Known fix, not yet applied**: use `(minX+maxX)/2` (bounding-box midpoint) instead of mass-weighted centroid for this specific anchor.
- Anchor IDs are generic (`extremity_bow`, `lateral_a`, `hull_center`, …) rather than semantic Trek names (`bridge`, `warp_core`) — the algorithm has no way to know "this is a bridge module," only geometry. Semantic naming would need either hand-authored per-topology heuristics or a separate labeling step.

## Known limitations / next steps

- Only tested on one ship topology (saucer + twin nacelles). Untested: single-nacelle designs, saucer-less designs, the big hand-illustrated `enterprise-d-shuttlecraft15-anomaly.svg` (much more complex path structure, 153 paths + gradients — this tool assumes essentially one silhouette blob).
- No hull-region overlay suggestions yet (the "color sections in reaction to rules" half of the original ask) — only anchors + one shield-bubble. Would need a *coarse* region-segmentation step (a handful of large functional zones, not many small ones — deliberately not reusing the rejected rectangle-subdivision idea from `blueprint-poc`).
- Boundary trace is blocky (Moore-neighbor, no curve fitting) — fine for an invisible path, would want smoothing if ever used for anything visible.
- `hull_center` centroid bias noted above is a quick, understood fix, just not applied yet.

## Running it

```bash
cd /home/jweyermars/code/lcards
npx serve tools/svg-enhancer-poc
# open the printed localhost URL, upload src/assets/msd/ncc-1701-a-new.svg (or any other clean base_svg)
```
